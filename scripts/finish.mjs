// node finish.mjs picture.mp4 film.mp4 --style stick-figure [--audio sound.wav]
import './oops.js'; // plain-English errors
import { spawnSync } from 'child_process'; import fs from 'fs'; import { args, need } from './browser.mjs';
const a = args(process.argv.slice(2)), [src, out] = a._, here = f => JSON.parse(fs.readFileSync(new URL(f, import.meta.url)));
const P = here('../plans.json'), F = here('./finishes.json');
if (!src || !out || (a.style && !P.styles[a.style])) { console.error('node finish.mjs in.mp4 out.mp4 --style <slug> [--audio sound.wav]'); process.exit(1) }
need(src, a.audio);
const r = a.style ? P.recipes[P.styles[a.style][0]] : { fps: 24, hold: 1, finish: a.finish || 'clean' };
// clips from a video model come in smooth: step them down to the style's own rate first
const step = Math.max(1, Math.round(r.fps / r.hold)), base = a.keepmotion ? '' : `fps=${step},`;
const vf = base + (F[r.finish] ? F[r.finish] + ',' : '') + `fps=${Math.max(24, r.fps)},format=yuv420p`;
const cmd = ['-v', 'error', '-y', '-i', src, ...(a.audio ? ['-i', a.audio] : []), '-filter_complex', `[0:v]${vf}[v]`, '-map', '[v]', ...(a.audio ? ['-map', '1:a', '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11', '-ar', '48000', '-c:a', 'aac', '-b:a', '192k', '-shortest'] : ['-map', '0:a?']), '-c:v', 'libx264', '-crf', '17', '-preset', 'medium', '-movflags', '+faststart', out];
const q = spawnSync('ffmpeg', cmd, { stdio: ['ignore', 'inherit', 'inherit'] }); if (q.error) throw q.error; if (q.status) process.exit(1);
console.log('wrote', out, '| finish', r.finish, '|', step, 'drawings a second');
