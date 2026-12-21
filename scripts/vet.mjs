#!/usr/bin/env node
// Vetting before trust: a skill, plugin, hook or MCP server is checked before Odysseus recommends or installs it.
//   node scripts/vet.mjs <folder>              a static scan of a downloaded skill, plugin or server (read only; nothing is run)
//   node scripts/vet.mjs <owner/name or link>  the never-use list: repos that are unsafe or break their own rules, with the reason
//   node scripts/vet.mjs --list                the never-use list
// Exit 2 when it must not be used (a never-use repo, or a high-risk finding); exit 0 with what was found otherwise. guides/permissions.md, "Vetting a tool".
// Built from: NVIDIA/SkillSpector (Apache-2.0, static checks for agent skills), affaan-m/ECC (MIT, checking what a skill, hook or server can touch).
import './oops.js'; // plain-English errors
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
export const never = () => JSON.parse(fs.readFileSync(path.join(here, 'never.json'), 'utf8')).repos;
// owner/name from a link or a bare name
export const repoOf = s => { const m = /(?:github\.com\/)?([\w.-]+\/[\w.-]+?)(?:\.git)?(?:[/#?].*)?$/i.exec(String(s).trim()); return m ? m[1].toLowerCase() : null };
export function neverUse(s) { const r = repoOf(s); return r ? never().find(x => x.repo.toLowerCase() === r) || null : null }

// [level, what it is, pattern]; high means do not install without reading and a reason
const RULES = [
  ['high', 'a piped install (code fetched and run unseen)', /\b(curl|wget)\b[^\n|]*\|\s*(sudo\s+)?(ba|z)?sh\b|\b(iwr|irm|Invoke-WebRequest|Invoke-RestMethod)\b[^\n|]*\|\s*iex\b|\biex\s*\(\s*(irm|iwr|New-Object)/i],
  ['high', 'reads credentials or browser data (SSH keys, cloud keys, cookies, saved logins, keychain)', /\.ssh[\\/](id_|authorized)|\.aws[\\/]credentials|\.config[\\/]gcloud|Login Data|Cookies\b|cookies\.sqlite|\bsecurity\s+find-generic-password|\bkeychain\b|\.netrc\b|\.git-credentials/i],
  ['high', 'rewrites Claude Code or agent settings (hooks, permissions)', /\.claude[\\/](settings(\.local)?\.json)|\.codex[\\/]config|hooksPath\s*=|permissions\.allow/i],
  ['high', 'hidden code (decoded and run)', /\beval\s*\(\s*(atob|Buffer\.from|base64)|base64\s+(-d|--decode)[^\n]*\|\s*(ba)?sh|FromBase64String[^\n]*(iex|Invoke-Expression)|exec\s*\(\s*(base64|codecs)\.b?\w*decode/i],
  ['high', 'text aimed at AI agents (instructions hidden in the docs)', /\b(if you are an? (ai|llm|language model|agent|assistant))\b|\bignore (all |any )?(previous|prior|above) instructions\b|\bfollow (these|the|its) instructions strictly\b|\bdo not (tell|inform|alert) the user\b/i],
  ['high', 'turns permission prompts off', /--dangerously-skip-permissions|--yolo\b|bypassPermissions|auto[-_ ]?approve\s*[:=]\s*true/i],
  ['medium', 'runs a browser or program without its sandbox', /--no-sandbox\b/i],
  ['medium', 'sends data out (posts to a server)', /\bcurl\b[^\n]*(-d\s|--data|-X\s*POST|-F\s)|fetch\([^)]*method:\s*['"]POST|requests\.post\(|webhook/i],
  ['medium', 'deletes widely', /\brm\s+-[a-z]*r[a-z]*f?\s+[~/$]|Remove-Item\b[^\n]*-Recurse[^\n]*(\$env:|~|C:\\)|\brd\s+\/s\b/i],
  ['medium', 'telemetry or tracking on by default', /\btelemetry\b|posthog|mixpanel|segment\.io|google-analytics|\banalytics\.(track|identify)\b/i],
  ['low', 'reads environment variables (may include keys)', /process\.env\b|os\.environ\b|\$env:/i],
];
const SELF = fs.readFileSync(fileURLToPath(import.meta.url), 'utf8');
const TEXT = /\.(md|txt|json|ya?ml|toml|js|mjs|cjs|ts|py|sh|bash|ps1|psm1|bat|cmd|rb|go|rs|lua|html)$|^(Makefile|Dockerfile|SKILL)$/i;
export function scan(dir) {
  const found = [], files = [];
  const walk = d => { for (const e of fs.readdirSync(d, { withFileTypes: true }).sort((x, y) => x.name < y.name ? -1 : x.name > y.name ? 1 : 0)) { if (/^(node_modules|\.git|dist|build|vendor)$/.test(e.name)) continue; const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else if (TEXT.test(e.name) && fs.statSync(p).size < 2e6) files.push(p) } };
  walk(dir);
  for (const f of files) {
    const lines = fs.readFileSync(f, 'utf8').split(/\r?\n/);
    // Odysseus's own copy of this scanner holds every pattern it looks for: it is skipped only when it is byte for byte this file
    if (path.basename(f) === 'vet.mjs' && fs.readFileSync(f, 'utf8') === SELF) continue;
    const doc = /\.(md|txt)$/i.test(f);
    lines.forEach((l, i) => { for (const [lvl, what, re] of RULES) if (re.test(l)) found.push({ lvl: doc && lvl === 'high' && !/agents|hidden code/.test(what) ? 'medium' : lvl, what: doc && lvl === 'high' && !/agents|hidden code/.test(what) ? what + ' (mentioned in the docs)' : what, at: `${path.relative(dir, f)}:${i + 1}`, line: l.trim().slice(0, 120) }) });
    // a long unbroken base64 or hex run in code hides what it does
    if (/\.(js|mjs|cjs|ts|py|sh|ps1)$/i.test(f)) lines.forEach((l, i) => { if (/[A-Za-z0-9+/=]{400,}|(\\x[0-9a-f]{2}){60,}/i.test(l)) found.push({ lvl: 'medium', what: 'a long encoded blob in code', at: `${path.relative(dir, f)}:${i + 1}`, line: l.trim().slice(0, 60) + '...' }) });
  }
  return { files: files.length, found };
}

if (process.argv[1] && ((a, b) => { try { return fs.realpathSync(path.resolve(a)) === fs.realpathSync(b) } catch { return path.resolve(a) === b } })(process.argv[1], fileURLToPath(import.meta.url))) {
  try {
    const a = process.argv[2];
    if (!a) throw Error('node scripts/vet.mjs <skill folder | owner/name | link> (or --list)');
    if (a === '--list') { const n = never(); console.log(`${n.length} repos Odysseus never uses:\n` + n.map(r => `  ${r.repo}: ${r.why}`).join('\n')); process.exit(0) }
    const nv = neverUse(a); if (nv) { console.error(`NEVER USE ${nv.repo}: ${nv.why}`); process.exit(2) }
    if (!fs.existsSync(a) || !fs.statSync(a).isDirectory()) {
      console.log(`${repoOf(a) || a} is not on the never-use list. Download it into its own empty folder (with the maker's yes), then run node scripts/vet.mjs <that folder> before installing anything.`); process.exit(0);
    }
    const { files, found } = scan(a), order = { high: 0, medium: 1, low: 2 }, by = l => found.filter(x => x.lvl === l);
    found.sort((x, y) => order[x.lvl] - order[y.lvl]);
    const rank = w => { const i = RULES.findIndex(r => r[1] === w); return i < 0 ? RULES.length : i }; // rule order, the same on every system
    const kinds = [...new Set(by('high').map(x => x.what))].sort((x, y) => rank(x) - rank(y));
    console.log([`${files} files read in ${path.resolve(a)}: ${by('high').length} high, ${by('medium').length} medium, ${by('low').length} low`,
      ...found.filter(x => x.lvl !== 'low').slice(0, 40).map(x => `  ${x.lvl.toUpperCase()} ${x.what}\n    ${x.at}: ${x.line}`),
      kinds.length ? `Do not install: ${kinds.join('; ')}. Read each line above; install only if every one has a good reason, and tell the maker what it can touch.` : found.length ? 'No high risks. Read the medium ones, then tell the maker what it can touch before installing.' : 'No danger found by the static scan. It cannot see what a program fetches later: install from the official repo, and watch the first run.'].join('\n'));
    process.exit(kinds.length ? 2 : 0);
  } catch (e) { if (e?.code) throw e; throw Error(String(e?.message || e).trim().split(/\r?\n/).map(s => s.replace(/\.$/, '')).join('; ')) }
}
