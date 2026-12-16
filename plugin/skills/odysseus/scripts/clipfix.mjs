#!/usr/bin/env node
// Fixes for raw footage that the rest of Odysseus did not have: shaky, interlaced, grainy, tilted, letterboxed clips, a face or
// plate to blur, a light proxy to edit with, and a clip played backwards. Each command re-encodes once (H.264, CRF 18, sound copied
// where it can be), never touches the source, and prints what it wrote and how long it is.
//   node scripts/clipfix.mjs steady <in> [--strength 16]          smooths hand shake (ffmpeg deshake; a tripod shot needs none)
//   node scripts/clipfix.mjs deinterlace <in>                     removes the comb lines of old camcorder or TV footage (bwdif)
//   node scripts/clipfix.mjs denoise <in> [--amount 4]            calms low-light grain (hqdn3d; 2 light .. 8 heavy, soft past that)
//   node scripts/clipfix.mjs straighten <in> --deg -1.5           levels a tilted horizon, zoomed just enough to hide the corners
//   node scripts/clipfix.mjs bars <in>                            finds black bars and crops them off (cropdetect, then crop)
//   node scripts/clipfix.mjs blur <in> --box x,y,w,h [--from 2 --to 5]   blurs one area (a face, a number plate) for that span
//   node scripts/clipfix.mjs proxy <in> [--height 540]            a small, fast-to-scrub copy to cut with (never larger than the source); relink to the original
//   node scripts/clipfix.mjs reverse <in>                         plays it backwards, sound too (held in memory: keep it under a minute)
// Every command takes --out. Times are seconds. Trims, joins and quality-free cuts: scripts/lossless.mjs; resizing and speed: fit.mjs.
// Built from: kajisho5/ffmpeg-skill (MIT, ideas only, our own code): stabilize, deinterlace, denoise, straighten, cropdetect, redact,
// proxy and reverse, the jobs that suite had and Odysseus did not.
import './oops.js'; // plain-English errors
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const FF = process.env.ODYSSEUS_FFMPEG || 'ffmpeg', FP = process.env.ODYSSEUS_FFPROBE || 'ffprobe';
const run = (bin, a) => { const r = spawnSync(bin, a, { encoding: 'utf8', maxBuffer: 1 << 28 }); if (r.error) throw Error(`${bin} was not found: install ffmpeg (guides/tools/ffmpeg.md) and run this again`); return r; };
const ENC = ['-c:v', 'libx264', '-crf', '18', '-preset', 'medium', '-pix_fmt', 'yuv420p'];

// the zoom that hides the empty corners after turning a w x h picture by deg degrees
export function rotZoom(w, h, deg) { const a = Math.abs(deg) * Math.PI / 180; return +Math.max((w * Math.cos(a) + h * Math.sin(a)) / w, (w * Math.sin(a) + h * Math.cos(a)) / h).toFixed(4); }
// "x,y,w,h" -> numbers, or null
export function box(s) { const p = String(s ?? '').split(',').map(Number); return p.length === 4 && p.every(n => Number.isInteger(n) && n >= 0) && p[2] > 0 && p[3] > 0 ? p : null; }
// the crop most frames agree on, from cropdetect's lines
export function commonCrop(text) { const n = {}; for (const m of String(text).matchAll(/crop=(\d+:\d+:\d+:\d+)/g)) n[m[1]] = (n[m[1]] || 0) + 1; const best = Object.entries(n).sort((a, b) => b[1] - a[1])[0]; return best ? best[0] : null; }
// the filter each command runs (pure, so the self-test can check it)
export function filter(cmd, o, info) {
  if (cmd === 'steady') return `deshake=rx=${o.strength}:ry=${o.strength}`;
  if (cmd === 'deinterlace') return 'bwdif=mode=send_frame';
  if (cmd === 'denoise') return `hqdn3d=${o.amount}:${o.amount}:${o.amount * 1.5}:${o.amount * 1.5}`;
  if (cmd === 'straighten') { const z = rotZoom(info.w, info.h, o.deg); return `rotate=${o.deg}*PI/180,scale=iw*${z}:-2,crop=${info.w}:${info.h}`; }
  if (cmd === 'proxy') return `scale=-2:'min(ih,${o.height})'`;
  if (cmd === 'reverse') return 'reverse';
  if (cmd === 'blur') { const [x, y, w, h] = o.box, en = o.to > o.from ? `:enable='between(t,${o.from},${o.to})'` : ''; return `[0:v]split[a][b];[b]crop=${w}:${h}:${x}:${y},boxblur=lr='min(w,h)/5':lp=3:cr='min(cw,ch)/5':cp=3[c];[a][c]overlay=${x}:${y}${en}[v]`; }
  return null;
}

function probe(f) {
  const q = run(FP, ['-v', 'error', '-show_entries', 'stream=codec_type,width,height:format=duration', '-of', 'json', f]);
  if (q.status) throw Error(`ffprobe could not read ${f}: ${String(q.stderr).trim().split('\n').pop()}`);
  const j = JSON.parse(q.stdout), v = j.streams.find(s => s.codec_type === 'video');
  if (!v) throw Error(`${f} has no picture`);
  return { w: v.width, h: v.height, secs: +j.format.duration || 0, sound: j.streams.some(s => s.codec_type === 'audio') };
}

if (process.argv[1] && ((a, b) => { try { return fs.realpathSync(path.resolve(a)) === fs.realpathSync(b) } catch { return path.resolve(a) === b } })(process.argv[1], fileURLToPath(import.meta.url))) {
  const argv = process.argv.slice(2), o = {}, pos = [];
  for (let i = 0; i < argv.length; i++) if (argv[i].startsWith('--')) o[argv[i].slice(2)] = argv[++i]; else pos.push(argv[i]);
  const CMDS = ['steady', 'deinterlace', 'denoise', 'straighten', 'bars', 'blur', 'proxy', 'reverse'];
  const USE = `node scripts/clipfix.mjs <${CMDS.join('|')}> <in> [options] [--out x.mp4]   (top of the file lists each command's options)`;
  const [cmd, f] = pos, fail = m => { console.error(m); process.exit(1); };
  if (cmd === 'test') {
    const ok = (c, t) => { if (!c) fail('FAIL ' + t); };
    ok(rotZoom(1920, 1080, 0) === 1 && rotZoom(1920, 1080, 2) > 1.03 && rotZoom(1920, 1080, -2) === rotZoom(1920, 1080, 2), 'straighten zoom');
    ok(box('10,20,100,50').join() === '10,20,100,50' && box('1,2,3') === null && box('1,2,0,4') === null && box('a,b,c,d') === null, 'box');
    ok(commonCrop('x crop=1920:800:0:140 y crop=1920:800:0:140 crop=1920:1080:0:0') === '1920:800:0:140' && commonCrop('nothing') === null, 'common crop');
    ok(/between\(t,2,5\)/.test(filter('blur', { box: [1, 2, 3, 4], from: 2, to: 5 })) && !/enable/.test(filter('blur', { box: [1, 2, 3, 4], from: 0, to: 0 })), 'blur span');
    console.log('clipfix self-test: ok'); process.exit(0);
  }
  if (!CMDS.includes(cmd)) fail(USE);
  if (!f || !fs.existsSync(f)) fail(f ? `No file ${f}` : USE);
  const info = probe(f), out = o.out || f.replace(/(\.\w+)?$/, `-${cmd}.mp4`);
  if (path.resolve(out) === path.resolve(f)) fail('--out is the source: clipfix never writes over the original');
  const num = (k, d, lo, hi) => { const v = o[k] === undefined ? d : Number(o[k]); if (!Number.isFinite(v) || v < lo || v > hi) fail(`--${k} is a number from ${lo} to ${hi}`); return v; };
  const opt = { strength: num('strength', 16, 1, 64), amount: num('amount', 4, 0.5, 20), height: num('height', 540, 144, 2160), from: num('from', 0, 0, 1e6), to: num('to', 0, 0, 1e6) };
  if (cmd === 'straighten') { if (o.deg === undefined) fail('straighten needs --deg, the tilt to undo (negative turns it clockwise), e.g. --deg -1.5'); opt.deg = num('deg', 0, -45, 45); }
  if (cmd === 'blur') { opt.box = box(o.box); if (!opt.box) fail('blur needs --box x,y,w,h in pixels of the picture, e.g. --box 820,300,160,160 (frames.mjs or a still shows where)'); const [x, y, w, h] = opt.box; if (x + w > info.w || y + h > info.h) fail(`--box runs off the ${info.w}x${info.h} picture`); if (o.to !== undefined && opt.to <= opt.from) fail('--to must be after --from'); }
  if (cmd === 'reverse' && info.secs > 60) fail(`${f} is ${info.secs.toFixed(0)} s long: reverse holds every frame in memory, so trim it under a minute first (scripts/lossless.mjs trim)`);
  let vf = filter(cmd, opt, info);
  if (cmd === 'bars') {
    const d = run(FF, ['-hide_banner', '-i', f, '-t', String(Math.min(info.secs || 10, 60)), '-vf', 'cropdetect=24:2:0', '-f', 'null', '-']);
    const c = commonCrop(d.stderr); if (!c) fail(`ffmpeg found no crop in ${f}`);
    const [cw, ch] = c.split(':').map(Number); if (cw === info.w && ch === info.h) { console.log(`no black bars in ${f}: nothing to crop`); process.exit(0); }
    vf = `crop=${c}`; console.log(`black bars found: keeping ${cw}x${ch} of ${info.w}x${info.h}`);
  }
  const a = ['-v', 'error', '-y', '-i', f, ...(cmd === 'blur' ? ['-filter_complex', vf, '-map', '[v]', '-map', '0:a?'] : ['-vf', vf]), ...ENC];
  if (info.sound) a.push(...(cmd === 'reverse' ? ['-af', 'areverse', '-c:a', 'aac', '-b:a', '192k'] : cmd === 'proxy' ? ['-c:a', 'aac', '-b:a', '128k'] : ['-c:a', 'copy']));
  if (cmd === 'proxy') a.splice(a.indexOf('-crf') + 1, 1, '26');
  const r = run(FF, [...a, out]); if (r.status) fail('ffmpeg: ' + String(r.stderr).trim().split('\n').pop());
  const g = probe(out); console.log(`wrote ${out}: ${cmd}, ${g.w}x${g.h}, ${g.secs.toFixed(2)} s (source ${info.w}x${info.h}, ${info.secs.toFixed(2)} s, untouched)`);
}
