// node tools/checkmap.mjs : does every kind of media have a route and a check at every step?
// The map is data/media-map.csv (media x step, from the research chat). Rules:
//   core   core6 rows (Short, Reel, long form, ad, picture, 3D) not ok or na may not rise above the baseline's core count;
//          lower it (--lower) in the commit that closes one, until it is 0
//   named  a route or check file the map names (guides/x.md, x.mjs) exists in the repo
//   both   a row marked ok has a route and a check
//   ratchet  open rows (gap, route-only, check-only, outside without a handoff) may not rise above
//          data/media-map-baseline.json; rows the brain loop added (added_by=loop) do not count
//   node tools/checkmap.mjs            all rules; exit 1 on any FAIL
//   node tools/checkmap.mjs --gaps     list the open core rows
//   node tools/checkmap.mjs --lower    after closing gaps, write the new, lower baseline
//   node tools/checkmap.mjs test       self-test
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const SKILL = path.join(root, 'plugin', 'skills', 'odysseus');
const OPEN = new Set(['gap', 'route', 'route-only', 'check', 'check-only', 'outside']);

export function parse(text) {
  const rows = [], lines = text.replace(/^﻿/, '').split(/\r?\n/).filter(Boolean);
  const cells = l => { const out = []; let cur = '', q = false; for (let i = 0; i < l.length; i++) { const ch = l[i]; if (q) { if (ch === '"' && l[i + 1] === '"') { cur += '"'; i++ } else if (ch === '"') q = false; else cur += ch } else if (ch === '"') q = true; else if (ch === ',') { out.push(cur); cur = '' } else cur += ch } out.push(cur); return out };
  const head = cells(lines[0]);
  for (const l of lines.slice(1)) { const c = cells(l), r = {}; head.forEach((h, i) => r[h] = (c[i] || '').trim()); rows.push(r) }
  return rows;
}

// the repo files a route or check names; "stage light (lights.md cards)" names a project file, not a repo file
export function named(field) {
  return field.split(/[;]/).map(s => s.trim()).filter(s => s && !/^stage\b/i.test(s))
    .flatMap(s => [...s.matchAll(/[\w./-]+\.(?:md|mjs)\b/g)].map(m => m[0]));
}
const exists = (t, base = root) => [path.join(base, 'plugin/skills/odysseus', t), path.join(base, 'plugin/skills/odysseus/scripts', t), path.join(base, 'tools', t), path.join(base, t)].some(p => fs.existsSync(p));
const open = r => OPEN.has(r.status) && r.added_by !== 'loop';

export function judge(rows, baseline, base = root, coreCap = 0) {
  const fails = [], core = rows.filter(r => r.tier === 'core6' && !['ok', 'na'].includes(r.status));
  if (core.length > coreCap) fails.push(`${core.length} core rows are not covered, the cap is ${coreCap} (node tools/checkmap.mjs --gaps lists them)`);
  for (const r of rows) {
    const at = `${r.media_id}/${r.step_id}`;
    for (const t of [...named(r.route), ...named(r.check)]) if (!exists(t, base)) fails.push(`${at} names ${t}, which is not in the repo`);
    if (r.status === 'ok' && (!r.route || !r.check)) fails.push(`${at} is marked ok without both a route and a check`);
  }
  const n = rows.filter(open).length;
  if (baseline != null && n > baseline) fails.push(`open rows rose from ${baseline} to ${n}: close one, or have the brain loop add it (added_by=loop)`);
  return { fails, core, open: n };
}

function selfTest() {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'checkmap-'));
  fs.mkdirSync(path.join(tmp, 'plugin/skills/odysseus/guides'), { recursive: true }); fs.mkdirSync(path.join(tmp, 'plugin/skills/odysseus/scripts'));
  fs.writeFileSync(path.join(tmp, 'plugin/skills/odysseus/guides/script.md'), ''); fs.writeFileSync(path.join(tmp, 'plugin/skills/odysseus/scripts/facts.mjs'), '');
  const H = 'media_id,tier,step_id,status,route,check,added_by\n';
  const fail = m => { console.error('FAIL checkmap: ' + m); process.exit(1) };
  let r = judge(parse(H + 'short,core6,script,ok,guides/script.md,"facts.mjs --check; stage idea: brief.md fields",seed\n'), 0, tmp);
  if (r.fails.length) fail('a covered core row failed: ' + r.fails.join('; '));
  r = judge(parse(H + 'short,core6,vfx,outside,,,seed\n'), 5, tmp); if (!r.fails.some(f => /1 core rows/.test(f))) fail('a core gap passed');
  r = judge(parse(H + 'short,core6,vfx,outside,,,seed\n'), 5, tmp, 1); if (r.fails.length) fail('a core gap within the cap failed');
  r = judge(parse(H + 'zine,wide,script,ok,guides/gone.md,facts.mjs,seed\n'), 5, tmp); if (!r.fails.some(f => /gone\.md/.test(f))) fail('a missing route file passed');
  r = judge(parse(H + 'zine,wide,script,ok,guides/script.md,,seed\n'), 5, tmp); if (!r.fails.some(f => /without both/.test(f))) fail('ok without a check passed');
  r = judge(parse(H + 'zine,wide,vfx,gap,,,seed\nzine,wide,music,gap,,,seed\n'), 1, tmp); if (!r.fails.some(f => /rose from 1 to 2/.test(f))) fail('more open rows passed');
  r = judge(parse(H + 'zine,wide,vfx,gap,,,seed\nzine,wide,music,gap,,,loop\n'), 1, tmp); if (r.fails.length) fail('a row the loop added counted: ' + r.fails.join('; '));
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log('checkmap self-test: ok');
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (process.argv[2] === 'test') { selfTest(); process.exit(0); }
  const rows = parse(fs.readFileSync(path.join(root, 'data', 'media-map.csv'), 'utf8'));
  const bf = path.join(root, 'data', 'media-map-baseline.json');
  const B = fs.existsSync(bf) ? JSON.parse(fs.readFileSync(bf, 'utf8')) : {}, baseline = B.open ?? null;
  const r = judge(rows, baseline, root, B.core ?? 0);
  if (process.argv.includes('--gaps')) { for (const x of r.core) console.log(`  ${x.media_id}/${x.step_id} [${x.status}] ${x.outside_tool || x.route || x.check || ''}`); process.exit(0); }
  if (process.argv.includes('--lower')) {
    if ((baseline != null && r.open > baseline) || r.core.length > (B.core ?? Infinity)) { console.log(`FAIL open rows ${r.open} (cap ${baseline}) or core gaps ${r.core.length} (cap ${B.core}) rose: the baseline only goes down`); process.exit(1); }
    fs.writeFileSync(bf, JSON.stringify({ about: 'open rows and open core rows in data/media-map.csv; tools/checkmap.mjs fails if either rises', open: r.open, core: r.core.length }, null, 2) + '\n'); console.log(`baseline: ${r.open} open rows, ${r.core.length} core`); process.exit(0);
  }
  for (const f of r.fails) console.log('FAIL ' + f);
  console.log(r.fails.length ? `${r.fails.length} failed (${rows.length} rows, ${r.open} open)` : `checkmap: ok (${rows.length} rows, ${r.open} open, core gaps ${r.core.length}, cap ${B.core ?? 0})`);
  process.exit(r.fails.length ? 1 : 0);
}
