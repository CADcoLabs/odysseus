#!/usr/bin/env node
// Dailies: every clip made since the last dailies, on one sheet, audited, watched the same day. A drifting face or a broken
// clip is caught days before the edit, where it is cheap.
//   node scripts/dailies.mjs <project> [--ref face.jpg] [--all]   new clips in make/ (first, middle and last frame each), the frame audit on
//       each, the reference face in the first column when given. Writes dailies/<date>.jpg and .md, remembers what it saw in dailies.json.
//       Exit 2 when any new clip has an unplanned flag: it does not go to the edit.
import './oops.js'; // plain-English errors
import { label } from './drawtext.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const argv = process.argv.slice(2), o = {}, pos = [];
for (let i = 0; i < argv.length; i++) if (argv[i].startsWith('--')) o[argv[i].slice(2)] = argv[i + 1] === undefined || argv[i + 1].startsWith('--') ? true : argv[++i]; else pos.push(argv[i]);
const d = path.resolve(pos[0] || '.'); if (!fs.existsSync(path.join(d, 'project.json'))) { console.error('No project.json in ' + d + '. node scripts/dailies.mjs <project folder>'); process.exit(1); }
const mk = path.join(d, 'make'), VIDEO = /\.(mp4|mov|mkv|webm)$/i, dd = path.join(d, 'dailies'), seenFile = path.join(dd, 'dailies.json');
fs.mkdirSync(dd, { recursive: true });
const seen = fs.existsSync(seenFile) && !o.all ? JSON.parse(fs.readFileSync(seenFile, 'utf8')) : {};
const clips = fs.existsSync(mk) ? fs.readdirSync(mk).filter(f => VIDEO.test(f)).map(f => path.join(mk, f)).filter(f => { const m = fs.statSync(f).mtimeMs; return !seen[path.basename(f)] || seen[path.basename(f)] < m; }).sort() : [];
if (!clips.length) { console.log('Dailies: nothing new in make/ since the last dailies.'); process.exit(0); }
const date = new Date().toISOString().slice(0, 10), sheet = path.join(dd, date + '.jpg'), rows = [], flagged = [], tmp = [];
const dur = f => +(spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f], { encoding: 'utf8' }).stdout || 0) || 1;
clips.forEach((f, i) => {
  const a = spawnSync(process.execPath, [path.join(here, 'framegate.mjs'), 'audit', f], { encoding: 'utf8' }), line = (a.stdout.match(/^Frame audit:.*$/m) || ['frame audit could not run'])[0].replace(/ Written:.*$/, '');
  const n = (a.stdout.match(/(\d+) unplanned flag/) || [])[1]; if (a.status) flagged.push(path.basename(f));
  const D = dur(f), ins = [0.05, 0.5, 0.95].map(x => (D * x).toFixed(2)), row = path.join(dd, `.row${i}.jpg`); tmp.push(row);
  const fc = (o.ref ? '[0:v]scale=-2:240[r];' : '') + ins.map((_, j) => `[${j + (o.ref ? 1 : 0)}:v]scale=-2:240[f${j}]`).join(';') + ';' + (o.ref ? '[r]' : '') + ins.map((_, j) => `[f${j}]`).join('') + `hstack=inputs=${ins.length + (o.ref ? 1 : 0)}${label(`drawtext=text='${path.basename(f).replace(/[':]/g, ' ')}  ${(n || '?')} flags':x=8:y=8:fontsize=18:fontcolor=white:box=1:boxcolor=black@0.5`)}`;
  const r = spawnSync('ffmpeg', ['-v', 'error', '-y', ...(o.ref ? ['-i', String(o.ref)] : []), ...ins.flatMap(t => ['-ss', t, '-i', f]), '-filter_complex', fc, '-frames:v', '1', '-q:v', '3', row]);
  if (r.status) spawnSync('ffmpeg', ['-v', 'error', '-y', ...(o.ref ? ['-i', String(o.ref)] : []), ...ins.flatMap(t => ['-ss', t, '-i', f]), '-filter_complex', fc.replace(/,drawtext=[^;]*$/, ''), '-frames:v', '1', '-q:v', '3', row]); // no font for drawtext: the row without its label
  rows.push(`- ${path.basename(f)}: ${line}${a.status ? '  FLAGGED' : ''}`);
  seen[path.basename(f)] = Date.now();
});
const ok = tmp.filter(fs.existsSync);
if (ok.length) { const r = spawnSync('ffmpeg', ['-v', 'error', '-y', ...ok.flatMap(x => ['-i', x]), '-filter_complex', ok.length > 1 ? ok.map((_, j) => `[${j}:v]`).join('') + `vstack=inputs=${ok.length}` : 'null', '-frames:v', '1', '-q:v', '3', sheet]); if (r.status) console.error('could not stack the rows'); }
tmp.forEach(x => fs.rmSync(x, { force: true }));
const md = [`# Dailies ${date}`, '', `${clips.length} new clip${clips.length > 1 ? 's' : ''} in make/${o.ref ? ', the reference face in the first column' : ''}. Sheet: ${sheet}`, '', ...rows, '', flagged.length ? `FLAGGED: ${flagged.join(', ')}. These do not go to the edit: retake or trim, then dailies again.` : 'No flags. Now look: same face, hair, outfit and room in every row? Anything that could be from any other AI video?'];
fs.writeFileSync(path.join(dd, date + '.md'), md.join('\n') + '\n'); fs.writeFileSync(seenFile, JSON.stringify(seen, null, 2) + '\n');
console.log(md.join('\n'));
process.exit(flagged.length ? 2 : 0);
