#!/usr/bin/env node
// The master spec: one project makes a Short and a long form as equals, each cut built clean from its own voice, never derived from
// the other (guides/master.md). Found on the Odyssey and Dune long forms (2026-12-17): stretching the Short's camera to long lines gave
// cadence judder and dead scenes, stream-copy joins gave timestamp gaps, a spliced voice and stems levelled one by one gave squashed,
// distorted sound, and every fault was waived film by film. This check measures the delivered file and reads no waiver.
//   node scripts/master.mjs check film.mp4 [--cut short|long] [--fps 30]   exit 2 on any fault, with the time of each
//   node scripts/master.mjs spec        the spec, in plain words
//   node scripts/master.mjs test        self-test on made files
// The spec: 30 fps constant, one timebase, 48 kHz sound. Each cut has its own voice take (made whole, never spliced) and its own
// shot list timed from that voice; a shot is never stretched or borrowed from another cut. One render per cut, no stream-copy joins.
// Loudness once, on the final mix (-14 LUFS, peak -1 dBTP), with a living loudness range.
import './oops.js'; // plain-English errors
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

export const SPEC = { rates: [24, 25, 30, 60], rate: 48000, lufs: [-15, -13], tp: -1.0, lra: 3, flash: 0.4, dead: { short: 2.5, long: 4 }, stutter: 0.005 };
const run = (c, a) => spawnSync(c, a, { encoding: 'utf8', maxBuffer: 1 << 28 });

// per-frame change (YDIF: mean absolute difference from the frame before, on a small copy) and the frame times
export function frameChange(file) {
  const r = run('ffmpeg', ['-hide_banner', '-nostats', '-i', file, '-map', '0:v:0', '-vf', 'scale=320:-2,signalstats,metadata=print:key=lavfi.signalstats.YDIF:file=-', '-f', 'null', '-']);
  const T = [], Y = []; let t = null;
  for (const l of (r.stdout || '').split('\n')) { const a = l.match(/pts_time:([\d.]+)/); if (a) t = +a[1]; const b = l.match(/YDIF=([\d.]+)/); if (b && t !== null) { T.push(t); Y.push(+b[1]) } }
  return { T, Y };
}

// the picture faults, from the change series alone (pure, so the self-test can feed it)
export function pictureFaults(T, Y, cut = 'long', fps = 30) {
  const bad = [], n = Y.length, med = a => { const s = [...a].sort((x, y) => x - y); return s[s.length >> 1] || 0 };
  // cuts: a change far above the frames before it
  // a frame far above the frames before it is high; one high frame is a cut, two in a row a one-frame shot between two cuts (a flash),
  // three or more a fast move or an animation (a whip, a fade, an end card), not cuts
  const hi = Y.map((y, i) => i > 0 && y > 12 && y > 3 * med(Y.slice(Math.max(1, i - 8), Math.max(2, i - 2))) + 4), cuts = [];
  for (let i = 1; i < n;) { if (!hi[i]) { i++; continue } let j = i; while (j < n && hi[j]) j++; if (j - i <= 2) for (let k = i; k < j; k++) cuts.push(k); i = j }
  // a flash cut: a shot shorter than 0.4 s between two cuts
  for (let k = 1; k < cuts.length; k++) { const d = (cuts[k] - cuts[k - 1]) / fps; if (d < SPEC.flash) bad.push(`a flash cut at ${T[cuts[k - 1]].toFixed(2)} s: a shot of ${(d * fps).toFixed(0)} frames (${d.toFixed(2)} s), too short to read`) }
  // stutter and cadence: inside a moving stretch, a frame that barely changes (a held or repeated frame, or a layer stepping on 3s)
  const isCut = new Set(cuts); let st = 0; const stAt = [];
  for (let i = 4; i < n - 4; i++) { if (isCut.has(i) || isCut.has(i + 1)) continue;
    const win = [...Y.slice(i - 4, i), ...Y.slice(i + 1, i + 5)].filter((_, j) => !isCut.has(i - 4 + j)), m = med(win);
    if (m > 0.8 && Y[i] < 0.2 * m) { st++; if (stAt.length < 6) stAt.push(T[i].toFixed(2)) } }
  // cadence: a layer stepping on 2s, 3s or 4s inside a 30 fps shot (a Short's motion stretched to a longer line): the change per frame
  // repeats with the step's period. Measured a second at a time inside one shot; noise and natural motion do not keep a period.
  const B = [0, ...cuts, n]; let cad = 0, win = 0; const cadAt = [];
  for (let k = 1; k < B.length; k++) for (let a0 = B[k - 1] + 2; a0 + fps <= B[k] - 1; a0 += fps) {
    const w = Y.slice(a0, a0 + fps), mean = med(w); if (mean < 0.8) continue; win++;
    let hit = 0; for (const p of [2, 3, 4]) { const ph = Array.from({ length: p }, (_, q) => med(w.filter((_, i) => i % p === q))); if (Math.max(...ph) > 1.45 * Math.min(...ph)) hit = p }
    if (hit) { cad++; if (cadAt.length < 6) cadAt.push(`${T[a0].toFixed(1)} s (every ${hit}${hit === 2 ? 'nd' : hit === 3 ? 'rd' : 'th'} frame)`) } }
  if (cad > Math.max(1, 0.02 * win)) bad.push(`${cad} seconds of cadence judder (a layer steps instead of moving every frame), at ${cadAt.join(', ')}`);
  if (st > Math.max(2, SPEC.stutter * n)) bad.push(`${st} stuttering frames (a frame that does not move inside a moving shot: held, repeated or a layer stepping), first at ${stAt.join(', ')} s`);
  // a dead stretch: nothing moves for longer than the cut allows
  const lim = SPEC.dead[cut] || SPEC.dead.long; let a = 0, worst = [0, 0];
  for (let i = 1; i <= n; i++) { if (i < n && Y[i] < 0.05 && !isCut.has(i)) continue; const d = (i - 1 - a) / fps; if (d > worst[0]) worst = [d, a]; a = i }
  if (worst[0] > lim) bad.push(`a dead stretch of ${worst[0].toFixed(1)} s at ${(T[worst[1]] || 0).toFixed(1)} s: nothing moves (the limit for a ${cut} is ${lim} s)`);
  return { bad, cuts: cuts.length, stutter: st, cadence: cad, dead: +worst[0].toFixed(2) };
}

export function check(file, o = {}) {
  const cut = o.cut || 'long', bad = [], L = [];
  const j = JSON.parse(run('ffprobe', ['-v', 'error', '-show_streams', '-show_format', '-of', 'json', file]).stdout || '{}');
  const v = (j.streams || []).find(s => s.codec_type === 'video'), au = (j.streams || []).find(s => s.codec_type === 'audio');
  if (!v) return { bad: ['no picture in the file'], L };
  const frac = s => { const [x, y] = String(s).split('/').map(Number); return y ? x / y : x };
  // 1. one frame rate for the whole project (both cuts), constant, no gaps or doubles
  const fps = +o.fps || Math.round(frac(v.r_frame_rate));
  if (!SPEC.rates.includes(fps)) bad.push(`the frame rate is ${v.r_frame_rate}, not one of ${SPEC.rates.join(', ')}`);
  if (Math.abs(frac(v.r_frame_rate) - fps) > 0.01 || Math.abs(frac(v.avg_frame_rate) - fps) > 0.01) bad.push(`the frame rate is ${v.r_frame_rate} (average ${v.avg_frame_rate}), not a steady ${fps}${o.fps ? ' (the project\'s rate)' : ''}: pieces at other rates or a stream-copy join`);
  const pts = run('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'frame=pts_time', '-of', 'csv=p=0', file]).stdout.trim().split('\n').map(Number).filter(Number.isFinite).sort((x, y) => x - y);
  const gaps = []; for (let i = 1; i < pts.length; i++) { const d = pts[i] - pts[i - 1]; if (d > 1.5 / fps || d < 0.5 / fps) gaps.push(`${pts[i - 1].toFixed(3)} s (${(d * 1000).toFixed(0)} ms)`) }
  if (gaps.length) bad.push(`${gaps.length} frame-time gaps or doubles, first at ${gaps.slice(0, 4).join(', ')}: a join that was not re-made at one timebase`);
  const vd = pts.length / fps;
  L.push(`Picture: ${v.width}x${v.height}, ${pts.length} frames at ${v.r_frame_rate} (average ${v.avg_frame_rate}), timebase ${v.time_base}, ${gaps.length} gaps`);
  // 2. sound: 48 kHz, no gaps, as long as the picture, levelled once
  if (!au) bad.push('no sound in the file');
  else {
    if (+au.sample_rate !== SPEC.rate) bad.push(`the sound is ${au.sample_rate} Hz, not ${SPEC.rate}`);
    const P = run('ffprobe', ['-v', 'error', '-select_streams', 'a:0', '-show_entries', 'packet=pts_time,duration_time', '-of', 'csv=p=0', file]).stdout.trim().split('\n').map(l => l.split(',').map(Number)).filter(p => p.length === 2 && p.every(Number.isFinite)).sort((x, y) => x[0] - y[0]);
    let ag = 0; for (let i = 1; i < P.length; i++) if (P[i][0] - (P[i - 1][0] + P[i - 1][1]) > 0.005) ag++;
    if (ag) bad.push(`${ag} gaps in the sound: pieces joined without being re-made as one`);
    const ad = P.length ? P[P.length - 1][0] + P[P.length - 1][1] - P[0][0] : 0;
    if (Math.abs(ad - vd) > 1.5 / fps) bad.push(`the sound lasts ${ad.toFixed(2)} s and the picture ${vd.toFixed(2)} s: one is cut short or padded`);
    const eb = run('ffmpeg', ['-hide_banner', '-nostats', '-i', file, '-map', '0:a:0', '-af', 'ebur128=peak=true', '-f', 'null', '-']).stderr || '';
    const num = re => { const m = [...eb.matchAll(re)].pop(); return m ? +m[1] : NaN }, I = num(/I:\s+(-?[\d.]+) LUFS/g), LRA = num(/LRA:\s+([\d.]+) LU/g), TP = num(/Peak:\s+(-?[\d.]+) dBFS/g);
    if (!(I >= SPEC.lufs[0] && I <= SPEC.lufs[1])) bad.push(`the sound level is ${I} LUFS, not -14 (levelled once, on the final mix)`);
    if (TP > SPEC.tp + 0.05) bad.push(`the loudest peak is ${TP} dB, over ${SPEC.tp}: it can distort on phones and YouTube`);
    if (LRA < SPEC.lra) bad.push(`the loudness range is ${LRA} LU, under ${SPEC.lra}: the sound is squashed (limiters or levelling stacked on each piece)`);
    L.push(`Sound: ${au.sample_rate} Hz, ${au.channels} ch, ${ad.toFixed(2)} s, ${ag} gaps, ${I} LUFS, range ${LRA} LU, peak ${TP} dB`);
  }
  // 3. the picture's own faults: flash cuts, stutter and cadence, dead stretches
  const { T, Y } = frameChange(file), pf = pictureFaults(T, Y, cut, fps); bad.push(...pf.bad);
  L.push(`Motion (${cut}): ${pf.cuts} cuts, ${pf.stutter} stuttering frames, ${pf.cadence} seconds of cadence judder, longest still stretch ${pf.dead} s`);
  return { bad, L };
}

function selfTest() {
  const fail = [], ok = (c, m) => { if (!c) fail.push(m) }, fps = 30;
  { const d0 = fs.mkdtempSync(path.join(os.tmpdir(), 'master rate ')), p = path.join(d0, 'r.mp4'); run('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', 'testsrc2=size=160x90:rate=24:duration=2', '-f', 'lavfi', '-i', 'sine=sample_rate=48000:duration=2', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-shortest', p]);
    if (fs.existsSync(p)) { ok(!check(p).bad.some(b => /frame rate|sound lasts/.test(b)), 'a steady 24 fps file is one rate, its length read at 24'); ok(check(p, { fps: 30 }).bad.some(b => /project's rate/.test(b)), 'a 24 fps cut in a 30 fps project fails') } fs.rmSync(d0, { recursive: true, force: true }) }
  const T = n => Array.from({ length: n }, (_, i) => i / fps);
  const moving = n => Array.from({ length: n }, () => 2 + Math.random());
  { const Y = moving(300); Y[100] = 40; Y[200] = 40; const r = pictureFaults(T(300), Y, 'short'); ok(!r.bad.length && r.cuts === 2, 'a clean moving film with two cuts passes: ' + r.bad.join('; ')); }
  { const Y = moving(300); Y[100] = 40; Y[106] = 40; const r = pictureFaults(T(300), Y, 'short'); ok(r.bad.some(b => /flash cut/.test(b)), 'a 6-frame shot is a flash cut'); }
  { const Y = moving(300); for (let i = 10; i < 290; i += 3) Y[i] = 0.05; const r = pictureFaults(T(300), Y, 'long'); ok(r.bad.some(b => /stuttering/.test(b)), 'a layer stepping on 3s is stutter'); }
  { const Y = moving(300).map((y, i) => i % 3 ? y * 0.5 : y * 1.6); const r = pictureFaults(T(300), Y, 'long'); ok(r.bad.some(b => /cadence judder/.test(b)), 'a layer stepping on 3s inside moving shots is cadence judder'); }
  { const Y = moving(400); for (let i = 50; i < 200; i++) Y[i] = 0.01; const r = pictureFaults(T(400), Y, 'short'); ok(r.bad.some(b => /dead stretch of 5\.0/.test(b)), 'five still seconds are a dead stretch in a Short'); }
  { const Y = moving(400); for (let i = 50; i < 140; i++) Y[i] = 0.01; ok(!pictureFaults(T(400), Y, 'long').bad.length && pictureFaults(T(400), Y, 'short').bad.length, 'three still seconds pass a long form and fail a Short'); }
  // a real file: a clean 3 s render passes the container and sound checks; a stream-copy join of two parts at different rates fails
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'master test ')), f = (n, a) => run('ffmpeg', ['-v', 'error', '-y', ...a, path.join(d, n)]);
  f('a.mp4', ['-f', 'lavfi', '-i', 'testsrc2=size=320x180:rate=30:duration=3', '-f', 'lavfi', '-i', 'sine=frequency=300:sample_rate=48000:duration=3', '-af', 'volume=enable=\'lt(t,1.5)\':volume=0.2', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-shortest']);
  if (fs.existsSync(path.join(d, 'a.mp4'))) {
    const r = check(path.join(d, 'a.mp4'), { cut: 'short' }); ok(!r.bad.some(b => /frame rate|gaps|sound lasts|Hz/.test(b)), 'a clean render has one rate, no gaps, picture and sound the same length: ' + r.bad.join('; '));
    f('b.mp4', ['-f', 'lavfi', '-i', 'testsrc2=size=320x180:rate=25:duration=2', '-f', 'lavfi', '-i', 'sine=frequency=300:sample_rate=44100:duration=2', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-shortest']);
    fs.writeFileSync(path.join(d, 'l.txt'), "file 'a.mp4'\nfile 'b.mp4'\n"); f('j.mp4', ['-f', 'concat', '-safe', '0', '-i', path.join(d, 'l.txt'), '-c', 'copy']);
    const j = check(path.join(d, 'j.mp4'), { cut: 'short' }); ok(j.bad.some(b => /frame rate|gaps|Hz/.test(b)), 'a stream-copy join of a 30 and a 25 fps part fails: ' + j.bad.join('; '));
  } else fail.push('ffmpeg could not make the test files');
  fs.rmSync(d, { recursive: true, force: true });
  if (fail.length) { console.log('master self-test: FAIL\n- ' + fail.join('\n- ')); process.exit(1) }
  console.log('master self-test: ok (flash cuts, stutter, dead stretches by cut, one frame rate, sound as long as the picture, stream-copy joins refused)');
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(decodeURIComponent(new URL(import.meta.url).pathname).replace(/^\/(\w:)/, '$1'))) {
  const [cmd, file, ...rest] = process.argv.slice(2), o = {}; for (let i = 0; i < rest.length; i++) if (rest[i].startsWith('--')) o[rest[i].slice(2)] = rest[i + 1] && !rest[i + 1].startsWith('--') ? rest[++i] : true;
  if (cmd === 'test') selfTest();
  else if (cmd === 'spec') console.log(`One project, two equal cuts (a Short and a long form), each built clean:\n- one frame rate for the whole project (${SPEC.rates.join(', ')}), constant, one timebase, the same for both cuts; sound at ${SPEC.rate} Hz.\n- Each cut has its own voice take, made whole (never spliced), and its own shots timed from that voice. A shot is never stretched or borrowed from the other cut.\n- One render per cut. No stream-copy joins.\n- The sound is levelled once, on the final mix: -14 LUFS, peak ${SPEC.tp} dB, a loudness range of at least ${SPEC.lra} LU.\n- Checked on the delivered file: no flash cut under ${SPEC.flash} s, no stuttering frames, no still stretch over ${SPEC.dead.short} s in a Short or ${SPEC.dead.long} s in a long form. No waiver file is read.`);
  else if (cmd === 'check' && file) { if (!fs.existsSync(file)) throw Error('No file at ' + file); const r = check(file, o); console.log(r.L.join('\n')); if (r.bad.length) { console.log(`MASTER FAIL (${o.cut || 'long'}): ${r.bad.length} fault${r.bad.length > 1 ? 's' : ''}\n- ` + r.bad.join('\n- ')); process.exit(2) } console.log(`MASTER PASS (${o.cut || 'long'}): ${path.basename(file)}`) }
  else { console.log('node scripts/master.mjs check film.mp4 [--cut short|long] [--fps 30] | spec | test'); process.exit(1) }
}
