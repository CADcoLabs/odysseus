#!/usr/bin/env node
// Music you can see: a song's loudness, frequency bands and hits for each frame, as data for code films and Blender, and ready visualiser videos. guides/vfx.md, "Music you can see".
//   node scripts/viz.mjs data song.wav [--fps 30] [--bands 8] [--out energy.json]     level, bands and hit for each frame, plus the list of hits (onsets)
//   node scripts/viz.mjs video song.wav [--style bars|wave|spectrum|circle] [--size 1080x1920] [--colour #ffcc33] [--out viz.mp4]
//   node scripts/viz.mjs piano song.mid [--size 1280x720] [--fps 30] [--audio song.wav] [--out piano.mp4]   falling notes onto a keyboard, drawn in code
//   node scripts/viz.mjs keys song.mid [--fps 24] [--out keys.json]                    every note with its start and end frame, to keyframe a Blender scene
import './oops.js'; // plain-English errors
import fs from 'node:fs';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { readMidi, nameOf } from './compose.mjs';

// max and min by reduce: a spread of a long song's values overflows the call stack
const maxOf = (a, f = x => x) => a.reduce((m, x) => Math.max(m, f(x)), -Infinity), minOf = (a, f = x => x) => a.reduce((m, x) => Math.min(m, f(x)), Infinity);
const opts = list => { const o = { _: [] }; for (let i = 0; i < list.length; i++) { const k = list[i]; if (!k.startsWith('--')) { o._.push(k); continue } const v = list[++i]; if (v === undefined) throw Error(`${k} needs a value after it`); o[k.slice(2)] = v } return o };
const need = (f, use) => { if (!f || !fs.existsSync(f)) throw Error(use); return f };
const size = s => { const m = /^(\d+)x(\d+)$/.exec(s || ''); if (!m) throw Error(`${s} is not a size: write it like 1080x1920`); return [Number(m[1]) & ~1, Number(m[2]) & ~1] };
const hex = c => { const m = /^#?([0-9a-f]{6})$/i.exec(c || ''); if (!m) throw Error(`${c} is not a colour: write it like #ffcc33`); return m[1] };

// a plain radix-2 FFT, in place
function fft(re, im) {
  const n = re.length; for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]] } }
  for (let len = 2; len <= n; len <<= 1) { const a = -2 * Math.PI / len, wr = Math.cos(a), wi = Math.sin(a); for (let i = 0; i < n; i += len) { let cr = 1, ci = 0; for (let k = 0; k < len / 2; k++) { const p = i + k, q = p + len / 2, tr = re[q] * cr - im[q] * ci, ti = re[q] * ci + im[q] * cr; re[q] = re[p] - tr; im[q] = im[p] - ti; re[p] += tr; im[p] += ti; const nr = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = nr } } }
}
export function analyse(file, fps = 30, nb = 8) {
  const SR = 22050, r = spawnSync('ffmpeg', ['-v', 'error', '-i', file, '-ac', '1', '-ar', String(SR), '-f', 'f32le', '-'], { maxBuffer: 1 << 30 });
  if (r.error || r.status) throw Error('ffmpeg could not read ' + file);
  const x = new Float32Array(r.stdout.buffer, r.stdout.byteOffset, r.stdout.length >> 2), seconds = x.length / SR, N = 2048, frames = Math.round(seconds * fps);
  const edges = Array.from({ length: nb + 1 }, (_, i) => 40 * (10000 / 40) ** (i / nb)), win = Float32Array.from({ length: N }, (_, i) => 0.5 - 0.5 * Math.cos(2 * Math.PI * i / (N - 1)));
  const raw = [];
  for (let f = 0; f < frames; f++) {
    const c = Math.round((f + 0.5) / fps * SR), re = new Float64Array(N), im = new Float64Array(N); let e = 0, n = 0;
    for (let i = 0; i < N; i++) { const v = x[c - N / 2 + i] || 0; re[i] = v * win[i] } const h = Math.round(SR / fps / 2); for (let i = c - h; i < c + h; i++) if (i >= 0 && i < x.length) { e += x[i] ** 2; n++ }
    fft(re, im); const bands = new Array(nb).fill(0);
    for (let k = 1; k < N / 2; k++) { const hz = k * SR / N, b = edges.findIndex((lo, i) => i < nb && hz >= lo && hz < edges[i + 1]); if (b >= 0) bands[b] += re[k] ** 2 + im[k] ** 2 }
    raw.push({ rms: Math.sqrt(e / (n || 1)), bands: bands.map(v => 10 * Math.log10(v + 1e-9)) });
  }
  // level and bands scaled 0-1 over the song (the loudest moment is 1), so a code film can use them as they are
  const peak = Math.max(1e-6, maxOf(raw, f => f.rms)), bmax = maxOf(raw, f => maxOf(f.bands)), bmin = bmax - 60;
  const level = raw.map(f => f.rms / peak), flux = level.map((v, i) => Math.max(0, v - maxOf(level.slice(Math.max(0, i - 4), i).concat(0))));
  const mean = flux.reduce((a, b) => a + b, 0) / (flux.length || 1), sd = Math.sqrt(flux.reduce((a, b) => a + (b - mean) ** 2, 0) / (flux.length || 1)), onsets = [];
  flux.forEach((v, i) => { if (v > mean + 2 * sd && v > 0.1 && (!onsets.length || i - onsets.at(-1) > fps / 8)) onsets.push(i) });
  return { file: path.basename(file), seconds: +seconds.toFixed(3), fps, bands: edges.slice(0, nb).map((lo, i) => `${Math.round(lo)}-${Math.round(edges[i + 1])} Hz`), onsets: onsets.map(i => +(i / fps).toFixed(3)),
    frames: raw.map((f, i) => ({ t: +(i / fps).toFixed(3), level: +level[i].toFixed(3), bands: f.bands.map(v => +Math.max(0, Math.min(1, (v - bmin) / 60)).toFixed(3)), hit: onsets.includes(i) })) };
}
function data(o) {
  const f = need(o._[1], 'node scripts/viz.mjs data song.wav [--fps 30] [--bands 8] [--out energy.json]'), fps = Number(o.fps || 30), nb = Number(o.bands || 8);
  if (!(fps > 0 && fps <= 120) || !(nb >= 1 && nb <= 64)) throw Error('--fps is 1 to 120 and --bands is 1 to 64');
  const a = analyse(f, fps, nb), out = o.out || f.replace(/\.\w+$/, '') + '.energy.json'; fs.writeFileSync(out, JSON.stringify(a));
  const loud = a.frames.reduce((m, x, i) => x.level > a.frames[m].level ? i : m, 0);
  console.log(`${a.frames.length} frames at ${fps} fps, ${nb} bands, ${a.onsets.length} hits\nloudest at ${a.frames[loud].t} s; first hits: ${a.onsets.slice(0, 8).join(' ')}\n${path.resolve(out)} (frames[i].level and .bands are 0-1; .hit marks a hit for drops and flashes)`);
}
function video(o) {
  const f = need(o._[1], 'node scripts/viz.mjs video song.wav [--style bars|wave|spectrum|circle] [--size 1080x1920] [--out viz.mp4]'), [W, H] = size(o.size || '1080x1920'), c = hex(o.colour || '#ffcc33'), style = o.style || 'bars', out = o.out || f.replace(/\.\w+$/, '') + `.${style}.mp4`;
  const h = Math.round(H / 3) & ~1, FL = {
    bars: `[0:a]showfreqs=s=${W}x${h}:mode=bar:ascale=log:fscale=log:colors=0x${c}:win_size=2048,format=yuv420p[v]`,
    wave: `[0:a]showwaves=s=${W}x${h}:mode=cline:colors=0x${c}:rate=30,format=yuv420p[v]`,
    spectrum: `[0:a]showspectrum=s=${W}x${h}:slide=scroll:color=intensity:scale=log,format=yuv420p[v]`,
    circle: `[0:a]avectorscope=s=${Math.min(W, H)}x${Math.min(W, H)}:mode=lissajous_xy:zoom=1.5:draw=line:rc=255:gc=200:bc=50,format=yuv420p[v]`,
  }[style];
  if (!FL) throw Error(`${style} is not a style: use bars, wave, spectrum or circle`);
  const r = spawnSync('ffmpeg', ['-v', 'error', '-y', '-i', f, '-filter_complex', `${FL};color=c=black:s=${W}x${H}:r=30[bg];[bg][v]overlay=(W-w)/2:(H-h)/2:shortest=1[o]`, '-map', '[o]', '-map', '0:a', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-shortest', out], { encoding: 'utf8' });
  if (r.status) throw Error('ffmpeg could not draw it: ' + (r.stderr || '').trim().split('\n').pop());
  console.log(`${style} visualiser, ${W}x${H}: ${path.resolve(out)}\nFor your own look, draw it in code from: node scripts/viz.mjs data ${path.basename(f)}`);
}
const WHITE = [0, 2, 4, 5, 7, 9, 11];
// a falling-notes keyboard: notes fall for 2 s and land on their key as they sound; drawn frame by frame and sent to ffmpeg
async function piano(o) {
  const f = need(o._[1], 'node scripts/viz.mjs piano song.mid [--size 1280x720] [--fps 30] [--audio song.wav] [--out piano.mp4]'), [W, H] = size(o.size || '1280x720'), fps = Number(o.fps || 30), out = o.out || f.replace(/\.\w+$/, '') + '.piano.mp4';
  const { tempo, notes: all } = readMidi(fs.readFileSync(f)), notes = all.filter(n => !n.drum);
  if (!notes.length) throw Error(`${f} has no pitched notes`);
  const lo = Math.max(21, minOf(notes, n => n.pitch) - 2), hi = Math.min(108, maxOf(notes, n => n.pitch) + 2), whites = []; for (let p = lo; p <= hi; p++) if (WHITE.includes(p % 12)) whites.push(p);
  const kw = W / whites.length, kh = Math.round(H * 0.18), fall = 2, ky = H - kh, keyX = p => { const wi = whites.findIndex(w => w >= p); return WHITE.includes(p % 12) ? { x: wi * kw, w: kw } : { x: wi * kw - kw * 0.3, w: kw * 0.6 } };
  const adur = o.audio ? Number(spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', need(o.audio, `${o.audio} is missing`)], { encoding: 'utf8' }).stdout) || 0 : 0, end = adur || maxOf(notes, n => n.e) + 1, n = Math.ceil(end * fps), buf = Buffer.alloc(W * H * 3), rect = (x0, y0, w, h, r, g, b) => { const x1 = Math.min(W, Math.round(x0 + w)), y1 = Math.min(H, Math.round(y0 + h)); for (let y = Math.max(0, Math.round(y0)); y < y1; y++) for (let x = Math.max(0, Math.round(x0)); x < x1; x++) { const i = (y * W + x) * 3; buf[i] = r; buf[i + 1] = g; buf[i + 2] = b } };
  const args = ['-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${W}x${H}`, '-r', String(fps), '-i', '-', ...(o.audio ? ['-i', o.audio, '-map', '0:v', '-map', '1:a', '-c:a', 'aac'] : []), '-c:v', 'libx264', '-pix_fmt', 'yuv420p', out];
  const ff = spawn('ffmpeg', args, { stdio: ['pipe', 'ignore', 'pipe'] }); let err = ''; ff.stderr.on('data', d => err += d); ff.stdin.on('error', () => {}); // ffmpeg may finish first; its exit code says if it failed
  const done = new Promise(res => ff.on('close', res));
  for (let i = 0; i < n; i++) {
    const t = i / fps; buf.fill(14);
    for (const m of notes) { if (m.e < t || m.s > t + fall) continue; const k = keyX(m.pitch), yTop = ky - (m.e - t) / fall * ky, yBot = ky - (m.s - t) / fall * ky; rect(k.x + 1, yTop, k.w - 2, yBot - yTop, 90, 170, 255) }
    for (const p of whites) { const k = keyX(p), on = notes.some(m => m.pitch === p && m.s <= t && m.e > t); rect(k.x + 1, ky, k.w - 2, kh, on ? 120 : 235, on ? 190 : 235, on ? 255 : 235) }
    for (let p = lo; p <= hi; p++) if (!WHITE.includes(p % 12)) { const k = keyX(p), on = notes.some(m => m.pitch === p && m.s <= t && m.e > t); rect(k.x, ky, k.w, kh * 0.62, on ? 60 : 20, on ? 120 : 20, on ? 220 : 20) }
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
  }
  ff.stdin.end(); if (await done) throw Error('ffmpeg could not write the piano video: ' + err.trim().split('\n').pop());
  console.log(`${notes.length} notes, ${nameOf(lo)} to ${nameOf(hi)}, ${end.toFixed(1)} s at ${fps} fps: ${path.resolve(out)}`);
}
function keys(o) {
  const f = need(o._[1], 'node scripts/viz.mjs keys song.mid [--fps 24] [--out keys.json]'), fps = Number(o.fps || 24), out = o.out || f.replace(/\.\w+$/, '') + '.keys.json';
  const { tempo, notes } = readMidi(fs.readFileSync(f)), list = notes.map(n => { const { s, e } = n; return { note: n.pitch, name: n.drum ? ({ 36: 'kick', 38: 'snare', 42: 'hat' }[n.pitch] || `drum ${n.pitch}`) : nameOf(n.pitch), start: +s.toFixed(3), end: +e.toFixed(3), frame_on: Math.round(s * fps), frame_off: Math.max(Math.round(s * fps) + 1, Math.round(e * fps)), velocity: n.vel, drum: n.drum } });
  fs.writeFileSync(out, JSON.stringify({ fps, tempo, notes: list }, null, 1));
  console.log(`${list.length} notes at ${fps} fps, ${tempo} bpm: ${path.resolve(out)}\nIn Blender: key each object named after its note (C4, kick) down at frame_on and up at frame_off (guides/vfx.md, "Music you can see")`);
}

if (process.argv[1] && ((a, b) => { try { return fs.realpathSync(path.resolve(a)) === fs.realpathSync(b) } catch { return path.resolve(a) === b } })(process.argv[1], fileURLToPath(import.meta.url))) {
  try {
    const o = opts(process.argv.slice(2)), c = o._[0];
    if (c === 'data') data(o); else if (c === 'video') video(o); else if (c === 'piano') await piano(o); else if (c === 'keys') keys(o);
    else throw Error('Use data, video, piano or keys (node scripts/viz.mjs data song.wav)');
  } catch (e) { if (e?.code) throw e; throw Error(String(e?.message || e).trim().split(/\r?\n/).map(s => s.replace(/\.$/, '')).join('; ')) }
}
