#!/usr/bin/env node
// The game look: pixel and game art made into film parts. guides/game.md, "Game art in a film". Needs ffmpeg.
//   node scripts/sprites.mjs sheet <frames folder> --cols 8 --out sheet.png     frames packed in a grid, plus sheet.json (each frame's place)
//   node scripts/sprites.mjs slice sheet.png --size 32x32 --out frames/          a sheet cut back into frames, to animate in a film
//   node scripts/sprites.mjs voxel art.png --out art.obj [--depth 1]             pixel art raised into blocks, one cube per solid pixel, with its colours
//   node scripts/sprites.mjs iso tile.png --out tile-iso.png                     a square top-down tile turned into an isometric (2:1) diamond
import './oops.js'; // plain-English errors
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const opts = list => { const o = { _: [] }; for (let i = 0; i < list.length; i++) { const k = list[i]; if (!k.startsWith('--')) { o._.push(k); continue } const v = list[++i]; if (v === undefined) throw Error(`${k} needs a value after it`); o[k.slice(2)] = v } return o };
const ff = (...a) => { const r = spawnSync('ffmpeg', ['-v', 'error', '-y', ...a], { encoding: 'utf8', maxBuffer: 1 << 28 }); if (r.error) throw Error('ffmpeg is needed and was not found'); if (r.status) throw Error('ffmpeg stopped: ' + (r.stderr || '').trim().split('\n').pop()); return r };
const size = f => { const r = spawnSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', f], { encoding: 'utf8' }).stdout.trim().split(',').map(Number); if (!r[0]) throw Error('Not a picture ffprobe can read: ' + f); return { w: r[0], h: r[1] } };
const natural = (a, b) => a.localeCompare(b, undefined, { numeric: true });

function sheet(o) {
  const dir = o._[1]; if (!dir || !fs.existsSync(dir)) throw Error('node scripts/sprites.mjs sheet <frames folder> --cols 8 --out sheet.png');
  const files = fs.readdirSync(dir).filter(f => /\.(png|webp|jpe?g)$/i.test(f)).sort(natural); if (!files.length) throw Error(`No pictures in ${dir}`);
  const { w, h } = size(path.join(dir, files[0])), cols = Math.min(Number(o.cols || 8), files.length), rows = Math.ceil(files.length / cols), out = o.out || path.join(dir, '..', 'sheet.png');
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ody-sheet-'));
  try {
    files.forEach((f, i) => fs.copyFileSync(path.join(dir, f), path.join(tmp, `f${String(i).padStart(5, '0')}${path.extname(f).toLowerCase()}`)));
    ff('-framerate', '1', '-i', path.join(tmp, `f%05d${path.extname(files[0]).toLowerCase()}`), '-vf', `scale=${w}:${h}:flags=neighbor,format=rgba,tile=${cols}x${rows}:nb_frames=${files.length}:color=0x00000000`, '-frames:v', '1', out);
  } finally { fs.rmSync(tmp, { recursive: true, force: true }) }
  const map = { image: path.basename(out), frameWidth: w, frameHeight: h, cols, rows, frames: files.map((f, i) => ({ name: f, x: (i % cols) * w, y: Math.floor(i / cols) * h, w, h })) };
  fs.writeFileSync(out.replace(/\.\w+$/, '.json'), JSON.stringify(map, null, 1));
  console.log(`sprite sheet: ${cols * w}x${rows * h}, ${files.length} frames of ${w}x${h}: ${path.resolve(out)} (and its map, ${path.basename(out).replace(/\.\w+$/, '.json')})`);
}
function slice(o) {
  const pic = o._[1]; if (!pic || !fs.existsSync(pic) || !/^\d+x\d+$/.test(o.size || '')) throw Error('node scripts/sprites.mjs slice sheet.png --size 32x32 --out frames/');
  const { w, h } = size(pic), [fw, fh] = o.size.split('x').map(Number), cols = Math.floor(w / fw), rows = Math.floor(h / fh); if (!cols || !rows) throw Error(`A ${fw}x${fh} frame does not fit in a ${w}x${h} sheet`);
  const out = o.out || pic.replace(/\.\w+$/, '-frames'); fs.mkdirSync(out, { recursive: true });
  ff('-i', pic, '-vf', `crop=${cols * fw}:${rows * fh}:0:0,untile=${cols}x${rows}`, '-start_number', '1', path.join(out, 'frame%03d.png'));
  console.log(`${cols * rows} frames of ${fw}x${fh} cut from ${path.basename(pic)}: ${path.resolve(out)}\nAnimate them: ffmpeg -framerate 12 -i ${path.join(out, 'frame%03d.png')} -vf scale=iw*8:ih*8:flags=neighbor sprite.mp4 (keep the pixels sharp)`);
}
function voxel(o) {
  const pic = o._[1]; if (!pic || !fs.existsSync(pic)) throw Error('node scripts/sprites.mjs voxel art.png --out art.obj [--depth 1]');
  const { w, h } = size(pic); if (w * h > 512 * 512) throw Error(`${w}x${h} is too big for one cube per pixel: shrink it to pixel-art size first (under 512x512)`);
  const px = spawnSync('ffmpeg', ['-v', 'error', '-i', pic, '-f', 'rawvideo', '-pix_fmt', 'rgba', '-'], { maxBuffer: 1 << 28 }).stdout, d = Number(o.depth || 1), out = o.out || pic.replace(/\.\w+$/, '.obj');
  const v = [], f = []; let n = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4; if (px[i + 3] < 128) continue;
    const c = [px[i], px[i + 1], px[i + 2]].map(k => (k / 255).toFixed(3)).join(' '), X = x, Y = h - 1 - y, b = n * 8;
    for (const [dx, dy, dz] of [[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0], [0, 0, d], [1, 0, d], [1, 1, d], [0, 1, d]]) v.push(`v ${X + dx} ${Y + dy} ${dz} ${c}`);
    for (const q of [[1, 4, 3, 2], [5, 6, 7, 8], [1, 2, 6, 5], [2, 3, 7, 6], [3, 4, 8, 7], [4, 1, 5, 8]]) f.push('f ' + q.map(k => k + b).join(' '));
    n++;
  }
  if (!n) throw Error(`${path.basename(pic)} has no solid pixels: voxels are made from pixels that are not see-through`);
  fs.writeFileSync(out, `# ${n} cubes from ${path.basename(pic)} (sprites.mjs voxel); colours are vertex colours, 1 unit = 1 pixel\n${v.join('\n')}\n${f.join('\n')}\n`);
  console.log(`${n} cubes, ${w}x${h}x${d}: ${path.resolve(out)}\nIn Blender: import the OBJ, then use its colour attribute in the material (guides/blender.md). Merge by distance to drop the inner faces.`);
}
function iso(o) {
  const pic = o._[1]; if (!pic || !fs.existsSync(pic)) throw Error('node scripts/sprites.mjs iso tile.png --out tile-iso.png');
  const out = o.out || pic.replace(/\.\w+$/, '-iso.png');
  ff('-i', pic, '-vf', 'format=rgba,rotate=PI/4:ow=hypot(iw\\,ih):oh=ow:c=none,scale=iw:ih/2:flags=neighbor', '-frames:v', '1', out);
  const { w, h } = size(out); console.log(`isometric tile: ${w}x${h} (2:1 diamond): ${path.resolve(out)}`);
}

if (process.argv[1] && ((a, b) => { try { return fs.realpathSync(path.resolve(a)) === fs.realpathSync(b) } catch { return path.resolve(a) === b } })(process.argv[1], fileURLToPath(import.meta.url))) {
  try {
    const o = opts(process.argv.slice(2)), c = o._[0];
    if (c === 'sheet') sheet(o); else if (c === 'slice') slice(o); else if (c === 'voxel') voxel(o); else if (c === 'iso') iso(o);
    else throw Error('Use sheet, slice, voxel or iso (node scripts/sprites.mjs sheet <frames folder> --cols 8)');
  } catch (e) { if (e?.code) throw e; throw Error(String(e?.message || e).trim().split(/\r?\n/).map(s => s.replace(/\.$/, '')).join('; ')) }
}
