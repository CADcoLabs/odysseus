// node tools/portable.mjs   the platform traps that only CI used to find, caught on any machine in a few seconds.
// Each rule is a lesson from a red check (LESSONS.md): it names the file, the line and the fix. A line that is
// fine on purpose ends with the comment  // portable-ok: <why>
// Runs inside tools/ready.mjs, so it runs before every push.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const SCRIPTS = path.join(root, 'plugin', 'skills', 'odysseus', 'scripts');
const files = [...fs.readdirSync(SCRIPTS).filter(f => /\.(mjs|js)$/.test(f)).map(f => path.join(SCRIPTS, f)),
  ...fs.readdirSync(path.join(root, 'tools')).filter(f => /\.mjs$/.test(f) && f !== 'harness-test.mjs' && f !== 'portable.mjs').map(f => path.join(root, 'tools', f))];

export const RULES = [
  { id: 'optional-filter', lesson: 'Homebrew\'s ffmpeg (the Mac check) has no drawtext, subtitles/ass or zscale: carousel failed only on the Mac',
    file: t => /drawtext=|[\s,;'"`\]]subtitles=|[\s,;'"`\]]ass=|zscale=/.test(t) && !/ffmpegHas\(|hasDrawtext\(|\blabel\(|hasZscale\(/.test(t),
    line: l => /drawtext=|subtitles=|[\s,;'"`\]]ass=|zscale=/.test(l),
    fix: "ask first with ffmpegHas('drawtext' | 'subtitles' | 'zscale') from ./drawtext.mjs, and have a way without it (or a plain refusal)" },
  { id: 'filter-probe', lesson: 'a script that reads ffmpeg -filters itself cannot be tested in Mac mode (ODYSSEUS_FFMPEG_AS=mac)',
    file: (t, f) => !/drawtext\.mjs$/.test(f), line: l => /['"]-filters['"]/.test(l),
    fix: "use ffmpegHas('<filter>') from ./drawtext.mjs" },
  { id: 'one-separator', lesson: 'a path written on Windows (C:\\Users\\...) split on "/" keeps the whole path on Linux and the Mac: wiki failed only on Ubuntu',
    file: () => true, line: l => /\.split\(\s*(['"])(\/|\\\\)\1\s*\)\s*\.pop\(\)/.test(l),
    fix: 'split on both: .split(/[\\\\/]/).pop()' },
  { id: 'foreign-basename', lesson: 'path.basename only splits on this computer\'s separator: a Zotero path from Windows kept its folders on Linux',
    file: () => true, line: l => /path\.basename\(\s*[\w.]*(pdf|zotero|bib|ref\b|refs\[)/i.test(l),
    fix: 'for a path that came from a file or another computer, split on both separators (.split(/[\\\\/]/).pop()) or use path.win32.basename' },
  { id: 'shell-splits-paths', lesson: 'with shell: true, Windows joins the arguments with spaces, so "E:\\YouTube Channel\\build.ps1" arrived as E:\\YouTube: watch.mjs failed for every maker with a space in a folder name',
    file: (t, f) => !/spawnargs\.mjs$/.test(f), line: l => /[{,]\s*shell:\s*(?!false\b)[^,}\s]/.test(l) || /spawn(Sync)?\(\s*\[[^\]]*\]\.join\(\s*' '\s*\)/.test(l),
    fix: "use spawnArgs / spawnArgsSync from ./spawnargs.mjs (quotes each argument when Windows needs its shell); a whole command line the maker wrote can stay a string: mark it // portable-ok" },
  { id: 'lazy-fetch', lesson: 'CI checks out part of the repo without file contents; a git call that reads contents (ls-files --eol, cat-file, grep) fetched every missing file one by one and hung the harness for 30 min',
    file: () => true, line: l => /['"]git['"][\s\S]*['"](--eol|cat-file|grep)['"]/.test(l) && !/GIT_NO_LAZY_FETCH/.test(l),
    fix: "limit it to folders that are checked out and pass env: { ...process.env, GIT_NO_LAZY_FETCH: '1' }" },
  { id: 'windows-only-command', lesson: 'where, cmd, powershell and reg exist only on Windows',
    file: t => !/process\.platform|win32/.test(t), line: l => /spawn(Sync)?\(\s*['"](where|cmd|powershell|reg)(\.exe)?['"]/.test(l),
    fix: 'check process.platform first, or use a command every system has' },
];

export function scan(list = files, eolCheck = list === files) {
  const out = [];
  for (const f of list) {
    const t = fs.readFileSync(f, 'utf8'), rel = path.relative(root, f).replace(/\\/g, '/');
    for (const r of RULES) {
      if (!r.file(t, f)) continue;
      t.split('\n').forEach((l, i) => { if (r.line(l) && !/portable-ok:/.test(l) && !/^\s*\/\//.test(l)) out.push({ rule: r.id, at: `${rel}:${i + 1}`, fix: r.fix, lesson: r.lesson }); });
    }
  }
  // line endings: a file committed with CRLF changes on every checkout and breaks text matches on Linux and the Mac
  // only the folders scanned here: CI checks out part of the repo, and asking git about the rest fetched every missing file one by one (30 min)
  const eol = eolCheck ? spawnSync('git', ['ls-files', '--eol', '--', 'plugin/skills/odysseus/scripts', 'tools'], { cwd: root, encoding: 'utf8', maxBuffer: 1 << 26, timeout: 60000, env: { ...process.env, GIT_NO_LAZY_FETCH: '1' } }).stdout || '' : '';
  for (const l of eol.split('\n')) { const m = l.match(/^i\/crlf\s+\S+\s+\S.*?\t(.+)$/); if (m && /\.(mjs|js|json|md|yml|txt|html|css)$/.test(m[1])) out.push({ rule: 'crlf', at: m[1], fix: 'save it with LF line endings (git add --renormalize)', lesson: 'Windows line endings committed into a text file' }); }
  return out;
}

function selfTest() {
  const tmp = fs.mkdtempSync(path.join(fs.realpathSync(process.env.TEMP || process.env.TMPDIR || '/tmp'), 'portable-'));
  const w = (n, t) => { const p = path.join(tmp, n); fs.writeFileSync(p, t); return p; };
  const bad = [w('a.mjs', "run('ffmpeg', ['-vf', `drawtext=text=x`]);\n"), w('b.mjs', "const n = ref.pdf.split('/').pop();\n"), w('c.mjs', "spawnSync('where', ['ffmpeg']);\n"), w('d.mjs', "spawnSync('ffmpeg', ['-hide_banner', '-filters']);\n"), w('e.mjs', "const n = path.basename(r.pdf);\n"), w('i.mjs', "spawn(cmd, args, { stdio: 'inherit', shell: WIN });\n"), w('k.mjs', "spawnSync('git', ['ls-files', '--eol'], { cwd: root });\n")];
  const good = [w('f.mjs', "import { ffmpegHas } from './drawtext.mjs'; if (ffmpegHas('drawtext')) run('ffmpeg', ['-vf', 'drawtext=text=x']);\n"), w('g.mjs', "const n = ref.pdf.split(/[\\\\/]/).pop();\nconst m = x.split('/').pop(); // portable-ok: a URL path\n"), w('h.mjs', "if (process.platform === 'win32') spawnSync('where', ['ffmpeg']);\n"), w('j.mjs', "spawnSync(cmd, args, { shell: false }); ok('it suits the shell: ' + x);\n")];
  const hit = f => scan([f]).filter(x => x.rule !== 'crlf');
  const want = ['optional-filter', 'one-separator', 'windows-only-command', 'filter-probe', 'foreign-basename', 'shell-splits-paths', 'lazy-fetch'];
  bad.forEach((f, i) => { if (!hit(f).some(x => x.rule === want[i])) { console.error('FAIL portable: missed ' + want[i]); process.exit(1); } });
  good.forEach(f => { const h = hit(f); if (h.length) { console.error('FAIL portable: false alarm ' + JSON.stringify(h)); process.exit(1); } });
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log('portable self-test: ok');
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (process.argv[2] === 'test') { selfTest(); process.exit(0); }
  const found = scan();
  if (!found.length) { console.log(`Portable: ${files.length} scripts, no Windows-only, Mac-only or Linux-only traps.`); process.exit(0); }
  console.log(`${found.length} platform trap${found.length > 1 ? 's' : ''} (each failed a check on another system once; see LESSONS.md):`);
  for (const x of found) console.log(`  ${x.at}  [${x.rule}] ${x.fix}`);
  process.exit(1);
}
