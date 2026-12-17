#!/usr/bin/env node
// Export one finished film for each platform, and check an export. See guides/captions.md (Export). Needs ffmpeg and ffprobe.
//   node scripts/export.mjs film.mp4 out --for youtube,shorts,reels,tiktok,facebook [--fit crop|pad|bars] [--focus 0.5] [--subs words.srt --style bold]
//     --subs with an .srt or whisper .json makes captions for each shape (style from captions.mjs); an .ass is burned as it is
//   node scripts/export.mjs --check out/reels.mp4 --for reels
//   node scripts/export.mjs --specs
// Each file gets the platform's shape, H.264 high profile, yuv420p, Rec. 709 tags, a sensible bitrate, AAC 48 kHz,
// -14 LUFS loudness and the index at the front (fast start). For a better mix, set loudness first with mix.mjs.
import './oops.js'; // plain-English errors
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { readCues, buildAss } from './captions.mjs';
import { ffmpegHas } from './drawtext.mjs'; // optional ffmpeg filters, asked before use (Homebrew's ffmpeg has none)

const argv = process.argv.slice(2), a = { _: [] };
for (let i = 0; i < argv.length; i++) argv[i].startsWith('--') ? a[argv[i].slice(2)] = argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[++i] : true : a._.push(argv[i]);
const need = f => { if (!f || f === true || !fs.existsSync(f)) { console.error('File not found: ' + f); process.exit(1); } };

// w, h, the longest a post can be in seconds (0 = no limit worth checking), video Mbps at 30 and 60 fps, audio kbps, a note
export const SPECS = {
  youtube: { w: 1920, h: 1080, max: 0, mbps: [8, 12], k4: [40, 60], audio: 384, note: '16:9. Upload 4K (export from a 4K master with --size 4k) for a sharper stream even on 1080p screens. Add chapters, an SRT and an end screen.' },
  shorts: { w: 1080, h: 1920, max: 180, mbps: [8, 12], audio: 384, note: 'Up to 3 minutes. Keep words out of the bottom third and the right edge. The first frame should already show the hook.' },
  reels: { w: 1080, h: 1920, max: 180, mbps: [8, 12], audio: 256, note: 'Shown cropped to 4:5 in the feed and 3:4 on the grid: keep the subject in the middle. Upload from the phone app or Meta Business Suite at full quality.' },
  tiktok: { w: 1080, h: 1920, max: 600, mbps: [8, 12], audio: 256, note: 'The app takes up to 10 minutes. Keep words out of the right-hand buttons and the bottom caption area.' },
  facebook: { w: 1080, h: 1920, max: 0, mbps: [8, 12], audio: 256, note: 'Vertical posts play as reels; most people watch muted, so burn the captions in or upload an SRT.' },
  square: { w: 1080, h: 1080, max: 0, mbps: [8, 12], audio: 256, note: '1:1 for feeds and adverts.' },
  feed: { w: 1080, h: 1350, max: 0, mbps: [8, 12], audio: 256, note: '4:5 for Instagram and Facebook feed posts.' }
};
if (a.specs) {
  console.log('platform   size        longest   video Mbps (30/60 fps)   audio');
  for (const [k, s] of Object.entries(SPECS)) console.log(`${k.padEnd(10)} ${(s.w + 'x' + s.h).padEnd(11)} ${(s.max ? s.max + ' s' : '-').padEnd(9)} ${(s.mbps.join(' / ')).padEnd(24)} ${s.audio} kbps\n           ${s.note}`);
  console.log('\nLimits change: check the platform\'s own help page before a big launch.');
  process.exit(0);
}

const probe = f => {
  const r = spawnSync('ffprobe', ['-v', 'error', '-show_streams', '-show_format', '-of', 'json', f], { encoding: 'utf8' });
  if (r.status) { console.error('ffprobe could not read ' + f); process.exit(1); }
  const j = JSON.parse(r.stdout), v = j.streams.find(s => s.codec_type === 'video'), au = j.streams.find(s => s.codec_type === 'audio');
  const fr = v ? v.avg_frame_rate.split('/').map(Number) : [0, 1];
  return { j, v, a: au, fps: fr[1] ? fr[0] / fr[1] : 0, dur: +j.format.duration, size: +j.format.size, rate: +j.format.bit_rate };
};

if (a.check) {
  const f = a.check === true ? a._[0] : a.check; need(f);
  const plat = (a.for || '').toLowerCase(), S = SPECS[plat], p = probe(f), bad = [], ok = [];
  if (!p.v) { console.error('No video stream.'); process.exit(1); }
  const w = p.v.width, h = p.v.height;
  ok.push(`${w}x${h}, ${p.fps.toFixed(2)} fps, ${p.dur.toFixed(1)} s, ${(p.size / 1e6).toFixed(1)} MB, ${(p.rate / 1e6).toFixed(1)} Mbps, ${p.v.codec_name} ${p.v.profile || ''} ${p.v.pix_fmt}`);
  if (p.v.codec_name !== 'h264' && p.v.codec_name !== 'hevc') bad.push(`video codec ${p.v.codec_name}: use H.264 (or HEVC) so every platform takes it`);
  if (p.v.pix_fmt !== 'yuv420p') bad.push(`pixel format ${p.v.pix_fmt}: use yuv420p, others can play wrong or be refused`);
  if (p.v.color_primaries !== 'bt709' && p.v.color_space !== 'bt709') bad.push('no Rec. 709 colour tags: some players will guess and shift the colours');
  if (p.fps > 60.5) bad.push(`${p.fps.toFixed(0)} fps: platforms cap at 60`);
  if (p.v.field_order && !/progressive|unknown/.test(p.v.field_order)) bad.push('interlaced: deinterlace before upload');
  if (!p.a) bad.push('no sound track: platforms can show a muted icon, and many people will skip it');
  else { if (p.a.codec_name !== 'aac') bad.push(`audio codec ${p.a.codec_name}: use AAC`); if (+p.a.sample_rate < 44100) bad.push(`audio at ${p.a.sample_rate} Hz: use 48000`); }
  if (S) {
    const want = S.w / S.h, got = w / h;
    if (Math.abs(want - got) > 0.01) bad.push(`shape ${w}x${h} is not ${S.w}x${S.h} for ${plat}: it will be cropped or shown with bars`);
    else if (Math.min(w, h) < Math.min(S.w, S.h)) bad.push(`only ${w}x${h}: export at ${S.w}x${S.h} or it will look soft`);
    if (S.max && p.dur > S.max) bad.push(`${p.dur.toFixed(0)} s is longer than ${S.max} s allowed for ${plat}`);
    ok.push(S.note);
  } else if (plat) bad.push('unknown --for; use ' + Object.keys(SPECS).join(', '));
  const head = fs.readFileSync(f).subarray(0, 4096).toString('latin1');
  if (head.indexOf('moov') < 0) bad.push('the index (moov) is at the end: export with fast start so it starts playing before it has all downloaded');
  console.log(ok.join('\n'));
  console.log(bad.length ? '\nTo fix:\n- ' + bad.join('\n- ') : '\nReady to upload.');
  process.exit(bad.length ? 2 : 0);
}

const [src, outDir] = a._;
if (!src || !outDir) { console.error('node scripts/export.mjs film.mp4 out --for youtube,shorts,reels,tiktok,facebook [--fit crop|pad|bars] [--focus 0.5] [--subs captions.ass]\n       node scripts/export.mjs --check file.mp4 --for reels | --specs'); process.exit(1); }
need(src); if (a.subs) need(a.subs);
const list = String(a.for || 'youtube').toLowerCase().split(',').map(s => s.trim()).filter(Boolean);
for (const k of list) if (!SPECS[k]) { console.error('Unknown platform ' + k + '. Use: ' + Object.keys(SPECS).join(', ')); process.exit(1); }
fs.mkdirSync(outDir, { recursive: true });
const p = probe(src), sw = p.v.width, sh = p.v.height, fps = Math.min(60, Math.round(p.fps * 1000) / 1000 || 30), hi = fps > 31;
const focus = Math.min(1, Math.max(0, a.focus ? +a.focus : 0.5));

for (const k of list) {
  const S = SPECS[k], big = k === 'youtube' && a.size === '4k', W = big ? 3840 : S.w, H = big ? 2160 : S.h;
  const fit = a.fit || ((sw / sh > 1.2 && H > W) ? 'crop' : 'pad');
  let vf;
  if (Math.abs(sw / sh - W / H) < 0.01) vf = `scale=${W}:${H}:flags=lanczos`;
  else if (fit === 'crop') { // fill the frame and keep the part around the focus point
    vf = `scale=${W}:${H}:force_original_aspect_ratio=increase:flags=lanczos,crop=${W}:${H}:(iw-${W})*${focus}:(ih-${H})/2`;
  } else if (fit === 'bars') vf = `scale=${W}:${H}:force_original_aspect_ratio=decrease:flags=lanczos,pad=${W}:${H}:(ow-iw)/2:(oh-ih)/2:black`;
  else vf = `split[a][b];[b]scale=${W}:${H}:force_original_aspect_ratio=increase,crop=${W}:${H},gblur=sigma=40,eq=brightness=-0.08[bg];[a]scale=${W}:${H}:force_original_aspect_ratio=decrease:flags=lanczos[fg];[bg][fg]overlay=(W-w)/2:(H-h)/2`;
  let dir = null, subsArg = '';
  if (a.subs) {
    if (!ffmpegHas('subtitles')) throw new Error('captions cannot be burned in: this ffmpeg has no subtitles filter (libass). Leave out --subs and upload the captions file beside the video, or install an ffmpeg built with libass (on a Mac: brew install ffmpeg-full)');
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'exp-'));
    if (/.ass$/i.test(a.subs)) { const t = fs.readFileSync(a.subs, 'utf8'), m = t.match(/PlayResX:s*(d+)[sS]*?PlayResY:s*(d+)/); if (m && Math.abs(m[1] / m[2] - W / H) > 0.01) console.log(`${k}: ${a.subs} was made for ${m[1]}x${m[2]}, so it will stretch. Give an .srt instead and the captions are made for each shape.`); fs.writeFileSync(path.join(dir, 'c.ass'), t); }
    else fs.writeFileSync(path.join(dir, 'c.ass'), buildAss(readCues(a.subs), { style: a.style || (H > W ? 'bold' : 'film'), shape: H > W ? '9:16' : W === H ? '1:1' : '16:9', font: a.font, accent: a.accent }).ass);
    subsArg = ',subtitles=c.ass';
  }
  const mb = big ? S.k4[hi ? 1 : 0] : S.mbps[hi ? 1 : 0], out = path.resolve(outDir, k + '.mp4');
  const args = ['-v', 'error', '-y', '-i', path.resolve(src), '-filter_complex', `[0:v]${vf}${subsArg},fps=${fps},scale=out_range=tv,format=yuv420p,setsar=1[v]`, '-map', '[v]', '-map', '0:a?',
    '-c:v', 'libx264', '-profile:v', 'high', '-preset', 'slow', '-crf', '18', '-maxrate', mb + 'M', '-bufsize', mb * 2 + 'M', '-g', String(Math.round(fps / 2)), '-bf', '2',
    '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-color_range', 'tv',
    '-af', 'loudnorm=I=-14:TP=-1:LRA=11', '-c:a', 'aac', '-b:a', S.audio + 'k', '-ar', '48000', '-ac', '2', '-movflags', '+faststart'];
  if (S.max && p.dur > S.max) { args.push('-t', String(S.max)); console.log(`${k}: the film is ${p.dur.toFixed(0)} s, cut to the ${S.max} s limit. Better: make a shorter edit.`); }
  args.push(out);
  const r = spawnSync('ffmpeg', args, { encoding: 'utf8', cwd: dir || process.cwd() });
  if (dir) fs.rmSync(dir, { recursive: true, force: true });
  if (r.error || r.status) { console.error(k + ' failed\n' + (r.stderr || '').slice(-600)); process.exit(1); }
  const q = probe(out);
  // the build record (provenance.mjs check refuses an export whose source changed since, or that was patched after)
  spawnSync(process.execPath, [decodeURIComponent(new URL('./provenance.mjs', import.meta.url).pathname).replace(/^\/(\w:)/, '$1'), 'record', out, '--from', [path.resolve(src), ...(a.subs && a.subs !== true ? [path.resolve(a.subs)] : [])].join(','), '--by', 'export.mjs'], { stdio: 'ignore' });
  console.log(`${k.padEnd(9)} ${path.relative(process.cwd(), out)}  ${W}x${H} ${fps} fps  ${(q.size / 1e6).toFixed(1)} MB  ${Math.abs(sw / sh - W / H) < 0.01 ? '' : fit === 'crop' ? `cropped around ${focus}` : fit === 'bars' ? 'with bars' : 'on a blurred fill'}`);
}
console.log('\nCheck each one: node scripts/export.mjs --check <file> --for <platform>. Watch the cropped ones: the subject must stay in frame.');
