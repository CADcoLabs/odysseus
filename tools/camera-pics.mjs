// Makes the labelled sheets in the camera guide from the camera styles' own pictures (same character, same street),
// so sizes, angles and lenses can be compared side by side. Run: node tools/camera-pics.mjs
import fs from 'fs'; import path from 'path'; import { spawnSync } from 'child_process'; import { fileURLToPath } from 'url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), img = path.join(root, 'docs/img'), out = path.join(img, 'camera');
fs.mkdirSync(out, { recursive: true });
const font = fs.existsSync('C:/Windows/Fonts/arialbd.ttf') ? "fontfile='C\\:/Windows/Fonts/arialbd.ttf':" : '';
const SHEETS = {
  sizes: [['extreme-wide-shot', 'EWS extreme wide'], ['wide-shot', 'WS wide'], ['full-shot', 'FS full'], ['medium-full-shot', 'MFS medium full'], ['medium-shot', 'MS medium'], ['medium-close-up', 'MCU medium close-up'], ['close-up-shot', 'CU close-up'], ['extreme-close-up', 'ECU extreme close-up']],
  angles: [['eye-level-shot', 'eye level'], ['low-angle-shot', 'low angle'], ['worm-s-eye-view', 'worm\'s eye'], ['high-angle-shot', 'high angle'], ['overhead-shot', 'overhead'], ['dutch-angle', 'dutch'], ['three-quarter-angle', 'three-quarter'], ['profile-shot', 'profile']],
  lenses: [['ultra-wide-lens', 'ultra-wide 14mm'], ['wide-angle-lens', 'wide 24mm'], ['standard-lens', 'standard 50mm'], ['portrait-lens', 'portrait 85mm'], ['super-telephoto', 'telephoto 400mm'], ['fisheye-lens', 'fisheye'], ['macro-lens', 'macro'], ['anamorphic-lens', 'anamorphic']],
};
for (const [name, list] of Object.entries(SHEETS)) {
  const args = ['-v', 'error', '-y'], f = [];
  list.forEach(([slug, label], i) => {
    const p = path.join(img, slug + '.jpg');
    if (!fs.existsSync(p)) { console.error('missing picture ' + slug); process.exit(1); }
    args.push('-i', p);
    f.push(`[${i}]scale=480:270,drawtext=${font}text='${label.replace(/'/g, "\u2019")}':x=12:y=h-th-12:fontsize=22:fontcolor=white:box=1:boxcolor=black@0.72:boxborderw=7[v${i}]`); // portable-ok: a maintainer tool for the gallery pictures, run on a machine whose ffmpeg has drawtext
  });
  const lay = list.map((_, i) => `${(i % 4) * 484}_${Math.floor(i / 4) * 274}`).join('|');
  f.push(list.map((_, i) => `[v${i}]`).join('') + `xstack=inputs=${list.length}:layout=${lay}:fill=0x111111`);
  args.push('-filter_complex', f.join(';'), '-frames:v', '1', '-q:v', '3', path.join(out, name + '.jpg'));
  const r = spawnSync('ffmpeg', args, { encoding: 'utf8' });
  if (r.status) { console.error(r.stderr); process.exit(1); }
  console.log('docs/img/camera/' + name + '.jpg', Math.round(fs.statSync(path.join(out, name + '.jpg')).size / 1024) + ' KB');
}
