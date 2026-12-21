#!/usr/bin/env node
// Colour matched to one hero clip, measured: ffmpeg's signalstats gives every clip's average brightness, contrast and the two colour
// axes; a clip that sits far from the hero's is a clip the eye reads as a different film (a warmer shot, a washed one).
//   node scripts/colourmatch.mjs hero.mp4 clip.mp4 [clip2.mp4 ...] | hero.mp4 --folder make/ [--max 12] [--out colourmatch.json]
//       the distance is in 8-bit levels across brightness (Y), the colour axes (U, V) and contrast (Y spread); exit 2 over --max.
import './oops.js';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const argv = process.argv.slice(2), o = {}, pos = [];
for (let i = 0; i < argv.length; i++) if (argv[i].startsWith('--')) o[argv[i].slice(2)] = argv[i + 1] === undefined || argv[i + 1].startsWith('--') ? true : argv[++i]; else pos.push(argv[i]);
const [hero, ...rest] = pos;
const clips = o.folder && o.folder !== true ? fs.readdirSync(String(o.folder)).filter(f => /\.(mp4|mov|mkv|webm)$/i.test(f)).map(f => path.join(String(o.folder), f)) : rest;
if (!hero || !fs.existsSync(hero) || !clips.length) { console.log('node scripts/colourmatch.mjs hero.mp4 clip.mp4 [...] | hero.mp4 --folder make/ [--max 12]'); process.exit(1); }
const stats = f => { const r = spawnSync('ffmpeg', ['-nostats', '-i', f, '-vf', 'fps=2,signalstats,metadata=print:file=-', '-f', 'null', '-'], { encoding: 'utf8', maxBuffer: 1 << 28 }); const take = k => { const xs = [...r.stdout.matchAll(new RegExp('signalstats\\.' + k + '=(-?[\\d.]+)', 'g'))].map(m => +m[1]); return xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null; }; const s = { Y: take('YAVG'), U: take('UAVG'), V: take('VAVG'), spread: (take('YHIGH') ?? 0) - (take('YLOW') ?? 0) }; if (s.Y === null) { console.error('ffmpeg signalstats gave nothing for ' + f); process.exit(1); } return s; };
const H = stats(hero), max = +(o.max || 12), rows = [], bad = [];
for (const c of clips) { if (path.resolve(c) === path.resolve(hero)) continue; const s = stats(c), d = { Y: s.Y - H.Y, U: s.U - H.U, V: s.V - H.V, spread: s.spread - H.spread }, dist = +Math.sqrt(d.Y * d.Y + d.U * d.U + d.V * d.V + (d.spread * d.spread) / 4).toFixed(1); rows.push({ clip: path.basename(c), ...s, dist, delta: d }); if (dist > max) bad.push(rows[rows.length - 1]); }
const say = d => [d.Y > 4 ? 'brighter' : d.Y < -4 ? 'darker' : '', d.V > 3 ? 'warmer' : d.V < -3 ? 'cooler' : '', d.U > 3 ? 'bluer' : d.U < -3 ? 'yellower' : '', d.spread > 8 ? 'more contrast' : d.spread < -8 ? 'flatter' : ''].filter(Boolean).join(', ') || 'off in several ways';
for (const b of bad) console.log(`REFUSED ${b.clip}: ${b.dist} levels from the hero (${say(b.delta)}); grade it to the hero (grade.mjs) before the cut.`);
const out = o.out && o.out !== true ? String(o.out) : (o.folder && o.folder !== true ? path.join(String(o.folder), 'colourmatch.json') : hero + '.colourmatch.json');
fs.writeFileSync(out, JSON.stringify({ hero: path.resolve(hero), heroStats: H, max, clips: rows, ran: new Date().toISOString() }, null, 1));
console.log(`Colour match: ${rows.length} clips against ${path.basename(hero)}, farthest ${rows.length ? Math.max(...rows.map(r => r.dist)) : 0} levels (limit ${max}), ${bad.length ? bad.length + ' refused' : 'one film'}. Written: ${out}`);
process.exit(bad.length ? 2 : 0);
