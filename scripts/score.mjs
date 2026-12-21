// Measure, don't ask: a film graded in numbers, every one against a threshold, so a fix is aimed at a number and not an opinion.
//   node scripts/score.mjs film.mp4 [--order order.json] [--planned film.planned.json] [--max-shot 4] [--json out.json]
//   sharpness   every shot's median sharpness (variance of the Laplacian) against the film's own: a shot under 45 % of it is soft
//   jitter      a frame that jumps away from both neighbours and back (a pop, a flicker, a wobble): 0 allowed
//   stutter     an exact repeat of a frame in the middle of movement: 0 allowed (a frame held by fit.mjs is counted apart)
//   ghosts      blended frames (a crossfade or interpolation; see fit.mjs ghosts): 0 unless the order plans a dissolve there
//   dead        the longest stretch with nothing changing: 0.7 s or less
//   shots       the longest shot (--max-shot, default 4 s; the pins' own limits when --order is given) and a cut back to the
//               same angle (the frames each side of a cut nearly the same picture): 0 jump cuts
//   timing      with --order: every planned cut within 2 frames (pins.mjs verify does the full check)
//   position    with --order: where the movement is at each pin whose Cast says left, centre or right, in the right third
// Prints each number, its threshold and PASS or FAIL, then a grade out of 100. Exit 2 on any FAIL. Needs ffmpeg.
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';

const argv = process.argv.slice(2), film = argv[0];
const opt = k => { const i = argv.indexOf('--' + k); return i >= 0 ? argv[i + 1] : undefined; };
if (!film || !fs.existsSync(film)) { console.log('Usage: node scripts/score.mjs film.mp4 [--order order.json] [--max-shot 4]'); process.exit(1); }
const order = opt('order') && fs.existsSync(opt('order')) ? JSON.parse(fs.readFileSync(opt('order'), 'utf8')) : null;
const pr = spawnSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=r_frame_rate', '-of', 'csv=p=0', film], { encoding: 'utf8' }).stdout.trim().split('/').map(Number);
const fps = order?.fps || Math.round(pr[0] / (pr[1] || 1)) || 30;
const W = 135, H = 240;
const raw = spawnSync('ffmpeg', ['-v', 'error', '-i', film, '-vf', `fps=${fps},scale=${W}:${H}:flags=area`, '-pix_fmt', 'gray', '-f', 'rawvideo', '-'], { maxBuffer: 1 << 30 }).stdout;
const n = Math.floor(raw.length / (W * H)), F = i => raw.subarray(i * W * H, (i + 1) * W * H);
const diff = (a, b) => { let s = 0; for (let k = 0; k < a.length; k++) s += Math.abs(a[k] - b[k]); return s / a.length; };
const sharp = f => { let s = 0, s2 = 0, c = 0; for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const i = y * W + x, l = 4 * f[i] - f[i - 1] - f[i + 1] - f[i - W] - f[i + W]; s += l; s2 += l * l; c++; } return s2 / c - (s / c) ** 2; };
const D = [0], SH = [];
for (let i = 0; i < n; i++) { SH.push(sharp(F(i))); if (i) D.push(diff(F(i), F(i - 1))); }
const med = a => { const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)] ?? 0; };
const md = med(D.slice(1));
// cuts: a frame change far above the film's usual, and a peak
const cuts = []; for (let i = 1; i < n; i++) if (D[i] > Math.max(18, md * 8) && D[i] >= (D[i - 1] || 0) && D[i] >= (D[i + 1] || 0)) cuts.push(i);
const bounds = [0, ...cuts, n];
const res = []; const add = (name, val, ok, want, w = 1) => res.push({ name, val, ok, want, w });

// sharpness per shot
const filmSharp = med(SH); const soft = [];
for (let k = 1; k < bounds.length; k++) { const m = med(SH.slice(bounds[k - 1], bounds[k])); if (m < 0.45 * filmSharp) soft.push(`${(bounds[k - 1] / fps).toFixed(1)} s`); }
add('soft shots', soft.length, soft.length === 0, `0 under 45 % of the film's sharpness${soft.length ? ' (at ' + soft.slice(0, 5).join(', ') + ')' : ''}`, 2);
// jitter: a one-frame excursion. Frame i differs from both neighbours, while they are close to each other
const jit = [];
for (let i = 1; i < n - 1; i++) { if (cuts.includes(i) || cuts.includes(i + 1)) continue; const ac = diff(F(i - 1), F(i + 1)); if (D[i] > 3 + 3 * ac && D[i + 1] > 3 + 3 * ac) jit.push(i); }
add('jitter frames', jit.length, jit.length === 0, `0${jit.length ? ' (at ' + jit.slice(0, 6).map(i => (i / fps).toFixed(2) + ' s').join(', ') + ')' : ''}`, 2);
// stutter: an exact repeat between two moving frames
const stut = []; for (let i = 2; i < n - 1; i++) if (D[i] < 0.05 && D[i - 1] > 1.5 && D[i + 1] > 1.5) stut.push(i);
add('stutter frames', stut.length, stut.length <= Math.round(n * 0.01), `<= 1 % of frames (${Math.round(n * 0.01)})${stut.length ? ', first at ' + (stut[0] / fps).toFixed(2) + ' s' : ''}`);
// ghosts
// a planned.json (each moment with its reason, as framegate and the motion checks read it) also covers a blend: a flash fading
// out or a light change is a linear mix of two pictures on purpose (Ramayana Part 1, 2026-12-10: 43 "blended" frames, all strike
// flashes and mood fades). A bare time or a moment with no reason is ignored here, as everywhere.
const pj = opt('planned') && fs.existsSync(opt('planned')) ? JSON.parse(fs.readFileSync(opt('planned'), 'utf8').replace(/^﻿/, '')) : [];
const pt = pj.flatMap(p => !p || typeof p !== 'object' || !String(p.why || '').trim() ? [] : p.from != null ? Array.from({ length: Math.round((p.to - p.from) * fps) + 1 }, (_, k) => +p.from + k / fps) : [+p.t]);
const planned = (order?.shots || []).filter(s => /dissolve/i.test(s.move || '')).map(s => s.a);
const gh = []; for (let i = 1; i < n - 1; i++) { const a = F(i - 1), f = F(i), b = F(i + 1), ab = diff(a, b); if (ab < 6) continue; let mid = 0; for (let k = 0; k < f.length; k++) mid += Math.abs(f[k] - (a[k] + b[k]) / 2); mid /= f.length; const m2 = Math.min(D[i], D[i + 1]); if (mid < 0.35 * m2 && m2 > 0.25 * ab && !planned.some(p => Math.abs(p - i / fps) < 0.5) && !pt.some(p => Math.abs(p - i / fps) <= 0.15)) gh.push(i); }
add('blended frames', gh.length, gh.length === 0, `0${gh.length ? ' (at ' + gh.slice(0, 5).map(i => (i / fps).toFixed(2) + ' s').join(', ') + ')' : ''}`, 2);
// dead stretch
let run = 0, dead = 0; for (let i = 1; i < n; i++) { run = D[i] < 0.3 ? run + 1 : 0; dead = Math.max(dead, run); }
add('longest dead stretch s', +(dead / fps).toFixed(2), dead / fps <= 0.7, '<= 0.7');
// shots
const lens = bounds.slice(1).map((b, k) => (b - bounds[k]) / fps); const longest = Math.max(...lens);
const maxShot = +(opt('max-shot') || (order ? Math.max(...order.shots.map(s => s.b - s.a)) + 2 / fps : 4));
add('longest shot s', +longest.toFixed(2), longest <= maxShot, `<= ${maxShot.toFixed(2)}${order ? ' (the plan\'s longest)' : ''}: a long take lets the eye find what is wrong`);
const jumps = cuts.filter(c => c > 1 && c < n - 1 && diff(F(c - 1), F(c)) < 0.6 * D[c] && (() => { let a = 0, b = 0, ab = 0; const x = F(c - 1), y = F(c); let mx = 0, my = 0; for (let k = 0; k < x.length; k++) { mx += x[k]; my += y[k]; } mx /= x.length; my /= y.length; for (let k = 0; k < x.length; k++) { const p = x[k] - mx, q = y[k] - my; ab += p * q; a += p * p; b += q * q; } return ab / Math.sqrt(a * b + 1e-9) > 0.85; })());
add('jump cuts (same angle)', jumps.length, jumps.length === 0, `0${jumps.length ? ' (at ' + jumps.map(c => (c / fps).toFixed(2) + ' s').join(', ') + ')' : ''}: cut to a new size or angle`);
// timing and position against the order
if (order) {
  const errs = order.shots.slice(1).filter(s => !/dissolve|continuous|match|wipe|no cut/i.test(s.move || '')).map(s => cuts.length ? Math.min(...cuts.map(c => Math.abs(c - s.fa))) : 999);
  const worst = errs.length ? Math.max(...errs) : 0;
  add('worst cut off plan (frames)', worst, worst <= 2, '<= 2', 2);
  const posBad = []; let posN = 0;
  for (const s of order.shots) for (const p of s.pins) {
    const where = ((p.Cast || '').split(';')[0].split('@')[1] || '').toLowerCase(); const want = /left/.test(where) ? 0 : /right/.test(where) ? 2 : /cent(re|er)|middle/.test(where) ? 1 : -1;
    if (want < 0 || p.frame < 2 || p.frame >= n - 2) continue; posN++;
    let sx = 0, sw = 0; for (let i = p.frame - 2; i <= p.frame + 2; i++) { const a = F(i - 1), b = F(i); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const e = Math.abs(a[y * W + x] - b[y * W + x]); if (e > 8) { sx += x * e; sw += e; } } }
    if (!sw) continue; const got = Math.min(2, Math.floor(sx / sw / (W / 3)));
    if (got !== want) posBad.push(`${p.id} wants ${['left', 'centre', 'right'][want]}, movement is ${['left', 'centre', 'right'][got]}`);
  }
  if (posN) add('pins off position', posBad.length, posBad.length <= Math.floor(posN * 0.2), `<= 20 % of ${posN} pins${posBad.length ? ' (' + posBad.slice(0, 3).join('; ') + ')' : ''} (movement centre, a rough measure)`);
}
const total = res.reduce((a, r) => a + r.w, 0), got = res.reduce((a, r) => a + (r.ok ? r.w : 0), 0), grade = Math.round(100 * got / total);
console.log(`${film}: ${(n / fps).toFixed(2)} s, ${n} frames, ${cuts.length + 1} shots (median ${med(lens).toFixed(2)} s).`);
for (const r of res) console.log(`${r.ok ? 'PASS' : 'FAIL'}  ${r.name.padEnd(28)} ${String(r.val).padStart(7)}   (target ${r.want})`);
console.log(`Grade: ${grade}/100${grade === 100 ? '' : '. Fix the FAILs and measure again; a number moves, an opinion does not.'}`);
if (opt('json')) fs.writeFileSync(opt('json'), JSON.stringify({ film, grade, results: res, cuts: cuts.map(c => +(c / fps).toFixed(3)) }, null, 1));
process.exit(res.every(r => r.ok) ? 0 : 2);
