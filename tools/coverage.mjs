#!/usr/bin/env node
// The summit check: every gap-report find (show stoppers, gaps, old but valuable, partly covered) and the Odysseus
// ability that covers it, in data/coverage.json. A find is built when its own "missing" line works.
//   node tools/coverage.mjs                  counts by tier and status; fails on any invalid row
//   node tools/coverage.mjs --summit         also fails while any find is still open (the summit lock)
//   node tools/coverage.mjs --theme music    lists that theme's open finds, for the theme's plan
//   --file <coverage.json> --skill <skill folder>   check another copy (the harness test does)
// Row: { repo, stars, licence, tier, theme, missing, status: open|built|untried|skipped, abilities: [{ name, where }],
//        use: code|ideas|plugin, reason?, signoff? }. where = "scripts/x.mjs" or "guides/x.md#Heading", inside the skill.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
export const PERMISSIVE = /^(MIT|MIT-0|Apache|BSD|0BSD|ISC|CC0|CC-BY-[34]\.0$|Unlicense|Zlib)/i;
const STATUS = ['open', 'built', 'untried', 'skipped'], USE = ['code', 'ideas', 'plugin'], TIERS = ['stop', 'gap', 'old', 'part'];

const headings = new Map();
function hasHeading(file, h) {
  if (!headings.has(file)) headings.set(file, fs.readFileSync(file, 'utf8').split(/\r?\n/).filter(l => /^#{2,3} /.test(l)).map(l => l.replace(/^#+ /, '').trim().toLowerCase()));
  return headings.get(file).includes(h.trim().toLowerCase());
}

// every problem in the rows, as plain lines; root is the skill folder (plugin/skills/odysseus)
export function validate(rows, root) {
  const bad = [], seen = new Set();
  for (const r of rows) {
    const id = r.repo || '(a row with no repo)';
    if (seen.has(r.repo)) bad.push(`${id}: listed twice`); seen.add(r.repo);
    if (!TIERS.includes(r.tier)) bad.push(`${id}: tier "${r.tier}" is not one of ${TIERS.join(', ')}`);
    if (!STATUS.includes(r.status)) bad.push(`${id}: status "${r.status}" is not one of ${STATUS.join(', ')}`);
    if (!USE.includes(r.use)) bad.push(`${id}: use "${r.use}" is not one of ${USE.join(', ')}`);
    if (r.use === 'code' && r.status !== 'open' && !PERMISSIVE.test(r.licence || '')) bad.push(`${id}: code taken from a ${r.licence || 'no'} licence; only ideas may come from it (GPL, AGPL, LGPL, MPL or none)`);
    if (r.status === 'skipped') { if (!r.reason) bad.push(`${id}: skipped with no reason`); if (!r.signoff) bad.push(`${id}: skipped with no signoff from the maker`); continue }
    if (r.status === 'open') continue;
    if (!Array.isArray(r.abilities) || !r.abilities.length) { bad.push(`${id}: ${r.status} but no ability named`); continue }
    for (const a of r.abilities) {
      const [f, h] = String(a.where || '').split('#'), file = path.join(root, f);
      if (!a.where || !fs.existsSync(file)) bad.push(`${id}: ${a.name || 'ability'} points at ${a.where || 'nothing'}, which does not exist`);
      else if (h && !hasHeading(file, h)) bad.push(`${id}: ${a.name || 'ability'} points at ${f}#${h}, but ${f} has no heading "${h}"`);
    }
  }
  return bad;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const a = process.argv.slice(2), opt = k => { const i = a.indexOf(k); return i < 0 ? undefined : a[i + 1] };
  const file = opt('--file') || path.join(here, 'data', 'coverage.json'), skill = opt('--skill') || path.join(here, 'plugin', 'skills', 'odysseus');
  let rows; try { rows = JSON.parse(fs.readFileSync(file, 'utf8')).rows } catch (e) { console.error(`The coverage file could not be read (${file}): ${e.message.split('\n')[0]}`); process.exit(1) }
  const theme = opt('--theme');
  if (theme) {
    const t = rows.filter(r => r.theme === theme), open = t.filter(r => r.status === 'open');
    console.log(`${theme}: ${t.length} finds, ${open.length} open`);
    for (const r of open) console.log(`${r.tier.padEnd(4)} ${r.repo} [${r.licence}, ${r.use}] ${r.missing}`);
    process.exit(0);
  }
  const count = {}; for (const r of rows) { count[r.tier] ??= {}; count[r.tier][r.status] = (count[r.tier][r.status] || 0) + 1 }
  const open = rows.filter(r => r.status === 'open').length;
  console.log(`${rows.length} finds: ${open} open, ${rows.filter(r => r.status === 'built').length} built, ${rows.filter(r => r.status === 'untried').length} built but not yet tried, ${rows.filter(r => r.status === 'skipped').length} skipped`);
  for (const t of TIERS) if (count[t]) console.log(`  ${t}: ${Object.entries(count[t]).map(([s, n]) => `${n} ${s}`).join(', ')}`);
  const bad = validate(rows, skill);
  if (bad.length) { console.error(`\n${bad.length} problem${bad.length > 1 ? 's' : ''}:\n` + bad.slice(0, 40).join('\n')); process.exit(1) }
  if (a.includes('--summit') && open) { console.error(`\nNot at the summit: ${open} finds are still open (node tools/coverage.mjs --theme <name> lists them).`); process.exit(1) }
}
