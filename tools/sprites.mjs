// node tools/sprites.mjs : gives every new style (no slot yet) the next free slot, then builds any missing grid picture in docs/sprites (24 cells, 4x6, 480x270) from docs/img. Run it after adding styles and pictures, before tools/build.mjs.
import fs from 'node:fs'; import { execFileSync } from 'node:child_process';
const R = process.argv[2] || '.', F = R + '/data/styles.json', S = JSON.parse(fs.readFileSync(F, 'utf8'));
let top = Math.max(...S.map(o => o.slot ?? -1));
for (const o of S) if (o.slot == null) o.slot = ++top;
fs.writeFileSync(F, '[\n' + S.map(o => JSON.stringify(o)).join(',\n') + '\n]\n');
let sp = 0; const at = {}; S.forEach(o => { at[o.slot ?? sp++] = o.slug });
const max = Math.max(...Object.keys(at).map(Number));
for (let k = 0; k <= Math.floor(max / 24); k++) {
  const out = R + '/docs/sprites/s' + String(k).padStart(2, '0') + '.jpg';
  if (fs.existsSync(out)) continue;
  const args = ['-v', 'error', '-y'], f = [];
  for (let c = 0; c < 24; c++) {
    const s = at[k * 24 + c], img = s && R + '/docs/img/' + s + '.jpg';
    if (img && fs.existsSync(img)) args.push('-i', img); else args.push('-f', 'lavfi', '-i', 'color=c=0x141414:s=480x270');
    f.push(`[${c}]scale=480:270:force_original_aspect_ratio=increase,crop=480:270,setsar=1[c${c}]`);
  }
  const rows = [0, 1, 2, 3, 4, 5].map(r => `[c${r * 4}][c${r * 4 + 1}][c${r * 4 + 2}][c${r * 4 + 3}]hstack=4[r${r}]`);
  args.push('-filter_complex', [...f, ...rows, '[r0][r1][r2][r3][r4][r5]vstack=6'].join(';'), '-frames:v', '1', '-q:v', '4', out);
  execFileSync('ffmpeg', args); console.log('built', out.split(/[\\/]/).pop(), 'slots', k * 24, '-', k * 24 + 23);
}
