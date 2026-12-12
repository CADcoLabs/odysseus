import './oops.js'; // plain-English errors
// A drawn 2D character that talks: five ready characters drawn in code, your own layers, or one flat drawing. The mouth
// follows mouth.json (from mouth.mjs), and the rest is acted: blinks, breath, a head that turns in depth, hair, ears and
// cloth on springs, brows and nods on the stressed words, hands, poses and feelings on cue. Free: no AI, no network.
//   node scripts/puppet.mjs cast                     the ready characters, one line each, with the looks and poses
//   node scripts/puppet.mjs make --who <character|rig folder> --mouth mouth.json --out <folder> [--voice voice.wav]
//        [--performance performance.json] [--look ink|flat|paper|grain|soft] [--background studio|<#colour>|<picture>|transparent]
//        [--size 1080x1920] [--fps 24] [--twos yes|no] [--energy 1] [--emotion neutral] [--seed 1] [--interactive yes|no]
//        writes <folder>/film.html (window.film = { seconds, ready, draw(t), params, set }) and prints the render command,
//        and the one that adds the voice. Every ready character works in every look; its own look is the default.
//        --background studio (default): the character's own wall; transparent: nothing behind it (see alpha).
//        --twos yes: the drawing is held for two film frames, like hand-drawn film. --energy 0 (still) to 2 (big).
//        --interactive yes: a page to watch by hand, with the voice, a play button and live sliders.
//   node scripts/puppet.mjs talk --left <who> --right <who> --left-mouth a.json --right-mouth b.json --out <folder>
//        [--left-voice a.wav] [--right-voice b.wav] [--left-performance p.json] [--right-performance q.json] [--look ...]
//        [--background ...] [--size ...] [--fps 24] [--twos yes|no] [--energy 1] [--seed 1] [--interactive yes|no]
//        two hosts in one frame. Both mouth files run on the film's own clock (silence while the other talks). The one who
//        listens looks at the one who talks, nods on their stressed words, lifts its brows and answers with the face.
//   node scripts/puppet.mjs rig <folder of layers> --out <rig folder> [--name Ann]
//        PNG or SVG layers, all the same canvas size, named by part: face, body, neck, hair_front, hair_back, hat, glasses,
//        beard, nose, ear_l, ear_r, eye_l, eye_r, pupil_l, pupil_r, lid_l, lid_r (the closed eyes), brow_l, brow_r, arm_l,
//        arm_r, hand_l, hand_r, tail, mouth_A to mouth_H, mouth_X (or one mouth). _l is the left of the picture. It says what
//        is missing and what it does instead.
//   node scripts/puppet.mjs rig <one drawing.png> --out <rig folder> [--boxes boxes.json]
//        one flat drawing, facing us. boxes.json: { "head": [x, y, w, h], "eyes": [[x, y, w, h], [x, y, w, h]], "mouth":
//        [x, y, w, h] } in pixels of the picture, optional "line" (where the lips meet, 0 top to 1 bottom of the mouth box)
//        and "skin" (#colour of the lids). Without it the tool proposes boxes and writes boxes.svg to check by eye.
//        What one flat drawing can do: open and shape the mouth, blink, lift the brows, tilt, turn a little (about 15
//        degrees), breathe, trail loose hair. What it cannot: look sideways with the eyes, raise a hand, show the other side
//        of the head, or hide a mouth that is drawn open (draw it shut). A beard, hand or microphone over the mouth tears.
//   node scripts/puppet.mjs alpha <film.html> --out over.webm|over.mov [--fps 24] [--size 1080x1920]
//        films a page made with --background transparent with its see-through background kept, to lay over another film:
//        .webm (VP9, small) or .mov (ProRes 4444, for editors). render.mjs alone has no transparency.
//   node scripts/puppet.mjs check <film.html | rig folder | performance.json> [--mouth mouth.json]
//        a film: the mouth shuts on every M, B and P, opens in between, rests in silence, and blinks and hands behave; a rig:
//        the files and boxes; a performance: known poses and feelings, and every cue word is spoken. One plain line a fault
//   node scripts/puppet.mjs test                     self-check (the browser part runs if a browser starts)
// performance.json: { version: 1, fps: 30, cues: [{ t: 1.2 (or word: "never"), pose: "point", emotion: "happy", look: [x, y] }],
// face: { names: ["jawOpen", ...], frames: [[...]] } }. look: x -1 left to 1 right of the picture, y -1 down to 1 up. A pose
// lasts to the end of the phrase, a feeling until the next one. face (ARKit names, plus headYaw, headPitch, headRoll in
// radians) drives the character from a recording. Poses and feelings have the same names as in host3d.mjs.
// film.params: energy, emotion, look (ready cast), background, twos, seed; film.set({ name: value }) draws the same t again.
// The acting is worked out once from the start, so draw(t) is the same picture in any order, also after a jump back.
// All code and art here are our own; no code was taken. Ideas, with thanks: shinshin86/mesh-avatar-studio (MIT: soft
// influence regions, a mouth line with length and bow, one illustration as a mesh), zeikar/iki (MIT), RevStudio/Rev2D (MIT: a rig is one
// JSON file, seekable), jaisurya-dev-art/rigby2d (Apache-2.0: meshes with physics), bellisji233/live2d-halfbody-skill (MIT:
// half-body part list), JohnHeibel/ClaudeAnimationBase (MIT: acted feelings), livliv-dev/player (Apache-2.0: 2.5D turns),
// HRuiCcc/RuiC-2D (MIT), Inochi2D/inochi2d (BSD-2-Clause), DominikScholz/open-bot-avatar (MIT: springs, states),
// EasyLive2D/live2d-py (MIT). Looked at for ideas only, as their licences do not allow more: Misakago/langcore-live2d-studio
// (AGPL-3.0), Automate-Animation/synctoon (GPL-3.0), SCPgamerscp/ymm4MCP, brewed-ops/talking-explainer,
// MudkipWorld/PNGTuber-Remix, ArvinYin1/grokbot-animation-anatomy, GML-MMGroup/Blabber. Mouth letters: rhubarb-lip-sync (MIT).
// The way neighbouring mouth shapes blend by dominance follows Cohen and Massaro (1993).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { Refuse, fail, parseFlags, num, oneOf, sizeOf, validParams } from './livefilm.js';
import { puppetMotion } from './puppet-motion.js';
import { puppetDraw } from './puppet-draw.js';
import { puppetRig } from './puppet-rig.js';

const here = path.dirname(fileURLToPath(import.meta.url)), posix = p => p.replace(/\\/g, '/'), script = n => { const p = `${posix(path.relative(process.cwd(), here) || '.')}/${n}`; return /\s/.test(p) ? `"${p}"` : p };
export const M = puppetMotion(), D = puppetDraw(M);
const ASK = { who: Object.keys(D.CAST), looks: D.LOOKS, emotions: Object.keys(M.EMOTIONS), poses: Object.keys(M.POSES) };
const list = a => a.join(', ').replace(/, ([^,]*)$/, ' or $1');

// ---------- reading what the maker gives ----------
const readJson = (file, what) => { if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) fail(`${what}: file not found: ${file}`); try { return JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '')) } catch (e) { fail(`${what}: ${path.basename(file)} is not readable JSON (${e.message.split('\n')[0]})`) } };
export function readMouth(file, what = '--mouth') {
  const m = typeof file === 'string' ? readJson(file, what) : file, name = typeof file === 'string' ? path.basename(file) : 'mouth';
  if (!m || !Array.isArray(m.cues) || !(m.seconds > 0)) fail(`${what}: ${name} is not a mouth file (it needs seconds and cues); make one with node scripts/mouth.mjs make voice.wav --out mouth.json`);
  let at = 0; for (const [i, c] of m.cues.entries()) { if (!(c.end > c.start) || !M.SHAPES[c.shape]) fail(`${what}: ${name}: cue ${i + 1} is broken (start ${c.start}, end ${c.end}, shape ${c.shape}); shapes are A to H and X`); if (Math.abs(c.start - at) > 0.02) fail(`${what}: ${name}: cue ${i + 1} starts at ${c.start} s but the one before ends at ${at} s`); at = c.end }
  if (!m.cues.length || Math.abs(at - m.seconds) > 0.05) fail(`${what}: ${name}: the cues end at ${at} s but seconds says ${m.seconds}`);
  if (m.loud && (!(m.loud.fps > 0) || !Array.isArray(m.loud.values))) fail(`${what}: ${name}: loud needs fps and values`); return m;
}
export function perfFaults(p, m) {
  const out = []; if (!p || typeof p !== 'object' || (!Array.isArray(p.cues) && !p.face)) return ['a performance needs cues or face'];
  const t = M.cueTimes(p, m || { words: [] }); for (const [i, c] of (p.cues || []).entries()) {
    const at = `cue ${i + 1}`; if (c.t === undefined && c.word === undefined) out.push(`${at} has no t and no word`); else if (c.t !== undefined && !(Number.isFinite(c.t) && c.t >= 0)) out.push(`${at}: t must be seconds from 0, not "${c.t}"`); else if (m && c.t === undefined && t[i].t === undefined) out.push(`${at}: the word "${c.word}" is not spoken${(m.words || []).length ? ' after the cue before it' : ' (the mouth file has no words)'}`); else if (m && c.t > m.seconds) out.push(`${at}: t ${c.t} is after the end (${m.seconds} s)`);
    if (c.pose !== undefined && !M.poseOf(c.pose)) out.push(`${at}: unknown pose "${c.pose}" (${list(ASK.poses)})`); if (c.emotion !== undefined && !M.emotionOf(c.emotion)) out.push(`${at}: unknown emotion "${c.emotion}" (${list(ASK.emotions)})`);
    if (c.look !== undefined && !(Array.isArray(c.look) && c.look.length === 2 && c.look.every(Number.isFinite))) out.push(`${at}: look must be [x, y], each -1 to 1`);
  }
  if (p.face) { const f = p.face; if (!Array.isArray(f.names) || !Array.isArray(f.frames) || !f.frames.length) out.push('face needs names and frames'); else if (f.frames.some(r => !Array.isArray(r) || r.length !== f.names.length)) out.push(`face: every frame must have ${f.names.length} numbers, one a name`); if (!(p.fps > 0)) out.push('face needs fps') }
  return out;
}
const readPerf = (file, m, flag) => { if (!file) return null; const p = readJson(file, flag), bad = perfFaults(p, m); if (bad.length) fail(`${flag}: ${bad[0]}${bad.length > 1 ? ` (and ${bad.length - 1} more: node scripts/puppet.mjs check)` : ''}`); return p };
const MIME = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const dataUri = (file, size) => { const ext = path.extname(file).toLowerCase(); let b = fs.readFileSync(file); if (ext === '.svg' && size) { let t = b.toString('utf8').replace(/^\uFEFF/, ''); t = t.replace(/<svg\b([^>]*)>/i, (_, a) => `<svg${a.replace(/\s(width|height)\s*=\s*("[^"]*"|'[^']*')/gi, '')} width="${size[0]}" height="${size[1]}">`); b = Buffer.from(t) } return `data:${MIME[ext]};base64,${b.toString('base64')}` };
// width and height of a PNG, JPEG or SVG without decoding it
export function imageSize(file) {
  const b = fs.readFileSync(file), ext = path.extname(file).toLowerCase();
  if (ext === '.svg') { const t = b.toString('utf8'), tag = (/<svg\b[^>]*>/i.exec(t) || [''])[0], vb = /viewBox\s*=\s*["']([^"']+)/i.exec(tag), n = vb && vb[1].trim().split(/[\s,]+/).map(Number), g = k => parseFloat((new RegExp('\\s' + k + '\\s*=\\s*["\']([\\d.]+)(?:px)?["\']', 'i').exec(tag) || [])[1]); if (n && n[2] > 0 && n[3] > 0) return [n[2], n[3]]; if (g('width') && g('height')) return [g('width'), g('height')]; fail(`${path.basename(file)} has no size: give its <svg> a viewBox`) }
  if (b.length > 24 && b.readUInt32BE(0) === 0x89504e47) return [b.readUInt32BE(16), b.readUInt32BE(20)];
  if (b[0] === 0xff && b[1] === 0xd8) for (let i = 2; i < b.length - 9;) { if (b[i] !== 0xff) { i++; continue } const k = b[i + 1]; if (k >= 0xc0 && k <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(k)) return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)]; i += 2 + b.readUInt16BE(i + 2) }
  fail(`${path.basename(file)} is not a readable PNG, JPEG or SVG`);
}

// ---------- rig ----------
const PARTS = ['face', 'body', 'neck', 'hair_front', 'hair_back', 'hat', 'glasses', 'beard', 'nose', 'cheek', 'tail', 'mouth', ...['ear', 'eye', 'pupil', 'lid', 'brow', 'arm', 'hand'].flatMap(p => [p + '_l', p + '_r']), 'arm_back', ...'ABCDEFGHX'.split('').map(c => 'mouth_' + c)];
// "Left Eye.png", "eye-L", "eyebrow_left", "Mouth A" and the like, to one of the part names
export function partName(file) {
  let n = path.basename(file, path.extname(file)).replace(/([a-z])([A-Z])/g, '$1_$2').toLowerCase().replace(/[\s.\-]+/g, '_').replace(/^\d+_/, '').replace(/_+/g, '_');
  const side = /(^|_)(l|left)(_|$)/.test(n) ? '_l' : /(^|_)(r|right)(_|$)/.test(n) ? '_r' : ''; const core = n.replace(/(^|_)(l|left|r|right)(?=_|$)/g, '').replace(/^_+|_+$/g, '');
  const mouth = /^(mouth|lips|viseme)_?([a-h]|x|rest|closed|shut)$/.exec(core); if (mouth) return 'mouth_' + (mouth[2].length > 1 ? 'X' : mouth[2].toUpperCase());
  const same = { head: 'face', skin: 'face', torso: 'body', chest: 'body', clothes: 'body', hair: 'hair_front', bangs: 'hair_front', fringe: 'hair_front', fronthair: 'hair_front', front_hair: 'hair_front', backhair: 'hair_back', back_hair: 'hair_back', cap: 'hat', eyebrow: 'brow', eyelid: 'lid', eye_closed: 'lid', closed_eye: 'lid', iris: 'pupil', lips: 'mouth', moustache: 'beard' }[core] || core;
  return PARTS.includes(same + side) ? same + side : PARTS.includes(same) ? same : null;
}
function rigLayers(dir, out, flags) {
  const files = fs.readdirSync(dir).filter(f => /\.(png|svg|webp)$/i.test(f)); if (!files.length) fail(`no PNG or SVG layers in ${dir}`);
  const layers = [], notes = [], seen = {}; let size = null;
  for (const f of files) { const part = partName(f); if (!part) { notes.push(`${f}: not a part this knows, left out (parts: face, body, eye_l, mouth_A ...)`); continue } if (seen[part]) { notes.push(`${f}: ${part} is already ${seen[part]}, left out`); continue } const sz = imageSize(path.join(dir, f)); if (!size) size = [sz, f]; else if (Math.abs(sz[0] - size[0][0]) > 0.5 || Math.abs(sz[1] - size[0][1]) > 0.5) fail(`every layer must be the same canvas size, so the parts line up: ${f} is ${sz.join('x')}, ${size[1]} is ${size[0].join('x')}`); seen[part] = f; layers.push({ part, file: f }) }
  if (!layers.length) fail(`none of the ${files.length} pictures in ${dir} is named after a part; name them face.png, body.png, eye_l.png, mouth_A.png and so on`);
  if (!seen.face && !(seen.eye_l && seen.eye_r)) fail('no face layer: name the head face.png (or head.png); it is what everything else is placed on');
  const has = p => seen[p], shapes = 'ABCDEFGHX'.split(''), got = shapes.filter(c => has('mouth_' + c));
  if (!got.length) notes.push(has('mouth') ? 'one mouth picture: it is stretched open and shut (mouth_A to mouth_H and mouth_X look much better)' : 'no mouth layers: a plain mouth is drawn on the face (add mouth_A to mouth_H and mouth_X for your own)'); else if (got.length < 9) notes.push(`mouths missing: ${shapes.filter(c => !has('mouth_' + c)).join(' ')}; each uses the nearest one you gave`);
  for (const s of ['l', 'r']) { if (!has('eye_' + s)) notes.push(`no eye_${s}: no blink on that side`); else if (!has('lid_' + s)) notes.push(`no lid_${s}: the eye is squeezed shut to blink`) } if (has('eye_l') && !has('pupil_l')) notes.push('no pupil_l and pupil_r: the eyes cannot look around on their own, only the head turns'); if (!has('brow_l') || !has('brow_r')) notes.push('no brows: feelings show less'); if (!has('arm_l') && !has('arm_r')) notes.push('no arms: no gestures'); if (!has('hair_front') && !has('hair_back')) notes.push('no hair layers: nothing trails the head');
  fs.mkdirSync(out, { recursive: true }); for (const L of layers) if (path.resolve(dir) !== path.resolve(out)) fs.copyFileSync(path.join(dir, L.file), path.join(out, L.file));
  const rig = { version: 1, kind: 'layers', name: flags.name || path.basename(path.resolve(dir)), size: size[0], layers }; fs.writeFileSync(path.join(out, 'rig.json'), JSON.stringify(rig, null, 1));
  return [`wrote ${path.join(out, 'rig.json')} (${layers.length} layers, ${size[0].join('x')}: ${layers.map(l => l.part).join(' ')})`, ...notes.map(n => 'note: ' + n), `next: node ${script('puppet.mjs')} make --who "${posix(out)}" --mouth mouth.json --out <folder>`].join('\n');
}
const isBox = b => Array.isArray(b) && b.length === 4 && b.every(Number.isFinite) && b[2] > 1 && b[3] > 1;
export function boxFaults(b, [w, h]) {
  const out = [], inIt = (q, n) => { if (!isBox(q)) out.push(`${n} must be [x, y, width, height]`); else if (q[0] < -1 || q[1] < -1 || q[0] + q[2] > w + 1 || q[1] + q[3] > h + 1) out.push(`${n} goes outside the picture (${w}x${h})`) }; inIt(b.head, 'head'); if (!Array.isArray(b.eyes) || b.eyes.length !== 2) out.push('eyes must be two boxes, left then right'); else b.eyes.forEach((e, i) => inIt(e, `eyes[${i}]`)); inIt(b.mouth, 'mouth');
  if (!out.length) { const my = b.mouth[1] + b.mouth[3] / 2; if (b.eyes[0][0] >= b.eyes[1][0]) out.push('eyes: the left one of the picture comes first'); if (b.eyes.some(e => e[1] + e[3] / 2 >= my)) out.push('the mouth must be below the eyes'); if (my > b.head[1] + b.head[3]) out.push('the mouth must be inside the head: the head box ends at the chin') } if (b.skin !== undefined && !/^#[0-9a-f]{6}$/i.test(b.skin)) out.push('skin must be a #rrggbb colour'); if (b.line !== undefined && !(b.line >= 0 && b.line <= 1)) out.push('line must be from 0 to 1'); return out;
}
// a guess at the boxes: the head is above the narrowest row (the neck), the eyes are the best dark pair in it, the mouth the strongest wide mark under them
export function proposeBoxes(px, w, h) {
  const at = (x, y) => { const i = (y * w + x) * 4; return [px[i], px[i + 1], px[i + 2], px[i + 3]] }, df = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]), cn = [at(1, 1), at(w - 2, 1)], clear = cn.some(c => c[3] < 128), ink = new Uint8Array(w * h);
  if (clear) for (let i = 0; i < w * h; i++) ink[i] = px[i * 4 + 3] > 60 ? 1 : 0; else { ink.fill(1); const q = [], go = (x, y, c) => { const i = y * w + x; if (ink[i] && df(at(x, y), c) < 60) { ink[i] = 0; q.push([x, y]) } }; for (let x = 0; x < w; x++) go(x, 0, cn[x < w / 2 ? 0 : 1]); for (let y = 0; y < h; y++) { go(0, y, cn[0]); go(w - 1, y, cn[1]) } while (q.length) { const [x, y] = q.pop(), c = at(x, y); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + a, Y = y + b; if (X >= 0 && Y >= 0 && X < w && Y < h) { const i = Y * w + X; if (ink[i] && df(at(X, Y), c) < 22) { ink[i] = 0; q.push([X, Y]) } } } } }
  const rows = []; for (let y = 0; y < h; y++) { let a = -1, b = -1; for (let x = 0; x < w; x++) if (ink[y * w + x]) { if (a < 0) a = x; b = x } rows.push(a < 0 ? null : [a, b]) } const top = rows.findIndex(r => r && r[1] - r[0] > w * 0.03); if (top < 0) return null; let bot = h - 1; while (bot > top && !rows[bot]) bot--; const tall = bot - top, wid = y => rows[y] ? rows[y][1] - rows[y][0] : 0;
  let best = null, mx = 0; for (let y = top; y < bot; y++) { mx = Math.max(mx, wid(y)); if (y > top + tall * 0.16 && y < top + tall * 0.75) { let aft = 0; for (let k = y; k < Math.min(bot, y + tall * 0.25); k += 2) aft = Math.max(aft, wid(k)); const s = wid(y) / Math.min(mx, aft || 1); if (aft > wid(y) * 1.12 && (!best || s < best[0])) best = [s, y] } }
  const chin = best && best[0] < 0.86 ? best[1] - Math.round(tall * 0.01) : Math.round(top + tall * (tall > w * 1.15 ? 0.45 : 0.86)); let x0 = w, x1 = 0; for (let y = top; y < chin; y++) if (rows[y]) { x0 = Math.min(x0, rows[y][0]); x1 = Math.max(x1, rows[y][1]) } const hw = x1 - x0, hh = chin - top, cx0 = (x0 + x1) / 2;
  const lum = (x, y) => { x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= w || y >= h || !ink[y * w + x]) return null; const c = at(x, y); return c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11 }, avg = (x, y, rx, ry) => { let s = 0, n = 0; for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) { const v = lum(x + i / 3 * rx, y + j / 3 * ry); if (v !== null) { s += v; n++ } } return n > 20 ? s / n : null };
  // eyes: two dark spots on one level with something lighter on both sides of each (the white), and a face that mirrors about the middle; the mouth is the widest dark line under them
  const L = (x, y, r) => { const v = avg(x, y, r, r); return v === null ? -1 : v }, all = [], st = Math.max(1, hw / 90), spot = (x, y, d) => { const c = L(x, y, Math.max(1, d * 0.09)); if (c < 0 || c > 120) return 0; let b = 0; for (const o of [0.25, 0.32, 0.4, 0.5]) { const l = L(x - d * o, y, Math.max(0.7, d * 0.04)), r = L(x + d * o, y, Math.max(0.7, d * 0.04)); if (l >= 0 && r >= 0) b = Math.max(b, Math.min(l, r) - c) } return b };
  for (let y = top + hh * 0.12; y < top + hh * 0.85; y += st) for (let cx = cx0 - hw * 0.16; cx <= cx0 + hw * 0.16; cx += st) for (let d = hw * 0.06; d < hw * 0.28; d += st) { const a = spot(cx - d, y, d); if (a < 35) continue; const b = spot(cx + d, y, d); if (b < 35) continue; const m = L(cx, y, d * 0.15); if (m < 0) continue; all.push([Math.min(a, b) * 1.4 - Math.abs(a - b) * 0.5, cx, y, d]) }
  const mirror = (cx, y, d) => { let e = 0, n = 0; for (let v = -0.8; v < 2.6; v += 0.17) for (let u = 0.15; u < 1.5; u += 0.15) { const a = lum(cx - u * d, y + v * d), b = lum(cx + u * d, y + v * d); if (a === null && b === null) continue; e += a === null || b === null ? 90 : Math.min(90, Math.abs(a - b)); n++ } return n ? e / n : 90 };
  const mouthOf = (cx, ey, d) => { let mo = null; for (let y = ey + d * 1.05; y < ey + d * 2.7 && y < h - 2; y += 1) { let s = 0, n = 0; for (let u = -0.45; u <= 0.46; u += 0.09) { const l = avg(cx + u * d, y, 0.8, 0.8); let best = null; for (const g of [0.14, 0.22]) { const a = avg(cx + u * d, y - g * d, 1, 1), b = avg(cx + u * d, y + g * d, 1, 1); if (l !== null && a !== null && b !== null) best = Math.max(best === null ? -99 : best, Math.min(a, b) - l) } if (best !== null) { s += Math.max(-10, Math.min(60, best)); n++ } } if (n < 7) continue; s = s / n - Math.abs(y - (ey + d * 1.9)) / d * 6; if (!mo || s > mo[0]) mo = [s, y] } return mo };
  let eye = null, mo = null, sum = -1e9, sym = 90; for (const e of all.sort((p, q) => q[0] - p[0]).slice(0, 500)) { const k = mirror(e[1], e[2], e[3]), u = mouthOf(e[1], e[2], e[3]), v = e[0] - k * 2.2 + (u ? u[0] * 1.2 : -40); if (v > sum) { sum = v; eye = e; mo = u; sym = k } }
  if (!eye) return null; const [, cx, ey, d] = eye, ew = d * 0.95, eh = d * 0.66, my = mo ? mo[1] : ey + d * 1.8, r = v => Math.round(v), neck = best && best[0] < 0.86 && chin > my + d * 0.25 && chin < my + d * 2.6, end = neck ? chin : Math.min(h - 1, my + d * 0.95), hx0 = neck ? x0 : Math.max(0, cx - d * 2.4), hx1 = neck ? x1 : Math.min(w, cx + d * 2.4);
  return { head: [r(hx0), r(top), r(hx1 - hx0), r(end - top)], eyes: [[r(cx - d - ew / 2), r(ey - eh / 2), r(ew), r(eh)], [r(cx + d - ew / 2), r(ey - eh / 2), r(ew), r(eh)]], mouth: [r(cx - d * 0.62), r(my - d * 0.16), r(d * 1.24), r(d * 0.32)], line: 0.5, sure: !!(neck && sym < 24 && eye[0] > 60 && mo && mo[0] > 8) };
}
async function pixels(file, w, h) {
  if (path.extname(file).toLowerCase() !== '.svg') { const q = spawnSync('ffmpeg', ['-v', 'error', '-i', file, '-frames:v', '1', '-vf', `scale=${w}:${h}`, '-f', 'rawvideo', '-pix_fmt', 'rgba', '-'], { maxBuffer: 1 << 26 }); if (!q.error && !q.status && q.stdout.length >= w * h * 4) return q.stdout }
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'puppet-')); try { // the picture's own data, drawn small on a canvas
    const p = path.join(dir, 'p.html'); fs.writeFileSync(p, `<canvas id="c" width="${w}" height="${h}"></canvas><img id="i" src="${dataUri(file, imageSize(file))}">`); const { openPage, fileUrl } = await import('./browser.mjs'), b = await openPage(fileUrl(p), 400, 400);
    try { return Buffer.from(await b.run(`document.getElementById('i').decode().then(()=>{const g=document.getElementById('c').getContext('2d');g.drawImage(document.getElementById('i'),0,0,${w},${h});const d=g.getImageData(0,0,${w},${h}).data;let s='';for(let i=0;i<d.length;i+=8192)s+=String.fromCharCode(...d.subarray(i,i+8192));return btoa(s)})`), 'base64') } finally { await b.close() }
  } catch { return null } finally { fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }) }
}
async function rigDrawing(file, out, flags) {
  const [w, h] = imageSize(file), notes = []; if (w < 200 || h < 200) fail(`${path.basename(file)} is ${w}x${h}; a drawing needs at least 200 pixels a side (1000 or more for a 1080p film)`); if (h < 1000) notes.push(`the drawing is ${w}x${h}: it will look soft in a 1080p film`); let b;
  if (flags.boxes) { b = readJson(flags.boxes, '--boxes'); const bad = boxFaults(b, [w, h]); if (bad.length) fail(`--boxes: ${bad[0]}`) }
  else { const k = Math.min(1, 420 / Math.max(w, h)), sw = Math.max(2, Math.round(w * k)), sh = Math.max(2, Math.round(h * k)), px = await pixels(file, sw, sh); if (!px) fail('the picture could not be read to propose boxes (it needs ffmpeg or a browser); give them yourself with --boxes boxes.json'); const g = proposeBoxes(px, sw, sh); if (!g || boxFaults(g, [sw, sh]).length) fail('no clear face found in the drawing (a guess needs one figure, facing us, on a plain or see-through background); give the boxes yourself with --boxes boxes.json ({ "head": [x, y, w, h], "eyes": [[...], [...]], "mouth": [...] })'); const up = a => a.map(v => Math.round(v / k)), fit = a => { const x = Math.max(0, a[0]), y = Math.max(0, a[1]); return [x, y, Math.min(w - x, a[2]), Math.min(h - y, a[3])] }; b = { head: fit(up(g.head)), eyes: g.eyes.map(e => fit(up(e))), mouth: fit(up(g.mouth)), line: g.line }; notes.push(`the boxes are a guess${g.sure ? '' : ' and an unsure one'}: open ${path.join(out, 'boxes.svg')} and look; move any that is off in rig.json, or run again with --boxes`) }
  fs.mkdirSync(out, { recursive: true }); const name = 'drawing' + path.extname(file).toLowerCase(); fs.copyFileSync(file, path.join(out, name)); const rig = { version: 1, kind: 'drawing', name: flags.name || path.basename(file, path.extname(file)), size: [w, h], file: name, head: b.head, eyes: b.eyes, mouth: b.mouth, ...(b.line !== undefined ? { line: b.line } : {}), ...(b.skin ? { skin: b.skin } : {}) }; fs.writeFileSync(path.join(out, 'rig.json'), JSON.stringify(rig, null, 1));
  const R = ([x, y, a, c], col, t) => `<rect x="${x}" y="${y}" width="${a}" height="${c}" fill="none" stroke="${col}" stroke-width="${w / 250}"/><text x="${x}" y="${y - w / 150}" font-size="${w / 40}" font-family="sans-serif" fill="${col}">${t}</text>`; fs.writeFileSync(path.join(out, 'boxes.svg'), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}"><image href="${name}" width="${w}" height="${h}"/>${R(b.head, '#e0362c', 'head: down to the chin')}${R(b.eyes[0], '#1565d8', 'eye')}${R(b.eyes[1], '#1565d8', 'eye')}${R(b.mouth, '#0b8f4d', 'mouth')}</svg>`);
  return [`wrote ${path.join(out, 'rig.json')} (one drawing, ${w}x${h}) and boxes.svg`, ...notes.map(n => 'note: ' + n), 'one flat drawing can: talk, blink, lift its brows, tilt, turn a little, breathe', 'it cannot: look sideways with the eyes, raise a hand, or show the other side of the head (use layers for that)', `next: node ${script('puppet.mjs')} make --who "${posix(out)}" --mouth mouth.json --out <folder>`].join('\n');
}
// a character id, or a rig folder read into one object with its pictures inside
export function whoOf(id, flag = '--who') {
  if (!id) fail(`${flag} is needed: ${list(ASK.who)}, or a rig folder`); const k = String(id).toLowerCase(); if (D.CAST[k]) return { cast: k, name: D.CAST[k].name }; const f = /rig\.json$/i.test(id) ? id : path.join(id, 'rig.json');
  if (!fs.existsSync(f)) fail(`${flag}: "${id}" is not a ready character (${list(ASK.who)}) and not a rig folder (no rig.json in it; make one with node scripts/puppet.mjs rig)`);
  const rig = readJson(f, flag), dir = path.dirname(f), bad = rigFaults(rig, dir); if (bad.length) fail(`${flag}: ${path.join(path.basename(path.resolve(dir)), 'rig.json')}: ${bad[0]}`); const src = n => dataUri(path.join(dir, n), rig.size); return { rig: rig.kind === 'drawing' ? { ...rig, src: src(rig.file) } : { ...rig, layers: rig.layers.map(L => ({ ...L, src: src(L.file) })) }, name: rig.name || 'rig' };
}
function rigFaults(r, dir) { const out = []; if (!r || !['layers', 'drawing'].includes(r.kind) || !Array.isArray(r.size)) return ['not a puppet rig (kind must be layers or drawing)']; for (const f of r.kind === 'drawing' ? [r.file] : (r.layers || []).map(l => l.file)) if (!f || !fs.existsSync(path.join(dir, f))) out.push(`picture missing: ${f}`); if (r.kind === 'drawing') out.push(...boxFaults(r, r.size)); else for (const l of r.layers || []) if (!PARTS.includes(l.part)) out.push(`unknown part "${l.part}"`); return out }

// ---------- the settings: the same functions run in Node and in the page ----------
export function applySet(o, p) {
  const s = Object.assign({}, o); for (const [k, v] of Object.entries(p || {})) {
    if (k === 'energy') { const n = +v; if (v === '' || !(n >= 0 && n <= 2)) throw Error('energy must be a number from 0 to 2, not "' + v + '"'); s.energy = n }
    else if (k === 'emotion') { if (!o.emotions.includes(v)) throw Error('emotion must be one of ' + o.emotions.join(', ') + ', not "' + v + '"'); s.emotion = v }
    else if (k === 'look' && o.looks) { if (!['own', ...o.looks].includes(v)) throw Error('look must be own, ' + o.looks.join(', ') + ', not "' + v + '"'); s.look = v }
    else if (k === 'background') { if (!/^(studio|transparent|picture|#[0-9a-fA-F]{6})$/.test(v) || (v === 'picture' && !o.picture)) throw Error('background must be studio, transparent or a #rrggbb colour, not "' + v + '"'); s.background = v }
    else if (k === 'twos') { if (![true, false, 'yes', 'no'].includes(v)) throw Error('twos must be yes or no, not "' + v + '"'); s.twos = v === true || v === 'yes' }
    else if (k === 'seed') { const n = +v; if (!Number.isInteger(n) || n < 0 || n > 4294967295) throw Error('seed must be a whole number from 0 to 4294967295'); s.seed = n }
    else throw Error('unknown setting "' + k + '"; the settings are energy, emotion, ' + (o.looks ? 'look, ' : '') + 'background, twos, seed');
  } return s;
}
export function paramsOf(o) {
  return [
    { name: 'energy', label: 'How lively: 0 still, 1 natural, 2 big', type: 'number', min: 0, max: 2, step: 0.1, value: o.energy, live: true },
    { name: 'emotion', label: 'The feeling it starts in (cues change it)', type: 'choice', options: o.emotions, value: o.emotion, live: true },
    ...(o.looks ? [{ name: 'look', label: 'How it is drawn (own: the character\'s usual look)', type: 'choice', options: ['own', ...o.looks], value: o.look, live: true }] : []),
    { name: 'background', label: 'Behind it: studio, transparent or a #rrggbb colour', type: 'text', value: o.background, live: true },
    { name: 'twos', label: 'Hold each drawing for two film frames', type: 'bool', value: o.twos, live: true },
    { name: 'seed', label: 'Seed: another take of the same acting', type: 'number', min: 0, max: 4294967295, step: 1, value: o.seed, live: true },
  ];
}

// ---------- the page (this function's source goes into film.html) ----------
function pageMain(DATA, M, D, rigLib, applySet, paramsOf) {
  const cv = document.getElementById('c'), ctx = cv.getContext('2d'), W = cv.width, H = cv.height, mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c }, n = DATA.actors.length; let opt = DATA.options, acts = [], bg = null, pic = null, lastT = 0; const rigs = [];
  const build = () => { acts = DATA.actors.map((a, i) => M.build({ mouth: a.mouth, perf: a.perf, seconds: DATA.seconds, seed: opt.seed + i * 101, energy: opt.energy, emotion: a.emotion || opt.emotion, side: n === 2 ? (i ? -1 : 1) : 0, other: n === 2 ? DATA.actors[1 - i].mouth : null, small: n === 2 ? 0.86 : 1 })); bg = null };
  const spots = DATA.actors.map((a, i) => D.place(W, H, n, i, a.cast ? D.CAST[a.cast].fit : 1));
  const wall = () => { // the still background, painted once
    if (bg || opt.background === 'transparent') return bg; bg = mk(W, H); const g = bg.getContext('2d');
    if (opt.background === 'picture' && pic) { const k = Math.max(W / pic.width, H / pic.height); g.drawImage(pic, (W - pic.width * k) / 2, (H - pic.height * k) / 2, pic.width * k, pic.height * k) } else if (opt.background[0] === '#') { g.fillStyle = opt.background; g.fillRect(0, 0, W, H) }
    else { const a = DATA.actors[0], c = a.cast ? D.CAST[a.cast].pal.back : ['#d9cdb8', '#efe6d3']; if (rigs[0] && rigs[0].opaque) { g.fillStyle = rigs[0].corner; g.fillRect(0, 0, W, H) } else D.backdrop(g, W, H, c, mk, n === 1 ? spots : [{ x: W / 2, y: spots[0].y, k: spots[0].k * 1.5 }]) } return bg };
  const shapeAt = (m, t) => { for (const c of m.cues) if (t < c.end) return c.shape; return 'X' };
  const draw = t => {
    lastT = t; const T = Math.max(0, Math.min(DATA.seconds, opt.twos ? Math.floor(t * 12 + 1e-6) / 12 : t)); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, W, H); const w = wall(); if (w) ctx.drawImage(w, 0, 0);
    DATA.actors.forEach((a, i) => { const s = acts[i].sample(T, {}); if (a.cast) D.drawCast(ctx, a.cast, s, opt.look === 'own' ? null : opt.look, spots[i], mk); else if (n === 1) rigLib.draw(ctx, rigs[i], s, shapeAt(a.mouth, T + 0.03)); else { const c = rigs[i].stage; c.getContext('2d').clearRect(0, 0, c.width, c.height); rigLib.draw(c.getContext('2d'), rigs[i], s, shapeAt(a.mouth, T + 0.03)); ctx.drawImage(c, i ? W / 2 - W * 0.04 : -W * 0.06, 0) } });
  };
  const load = async () => { if (DATA.picture) { pic = new Image(); await new Promise((ok, no) => { pic.onload = ok; pic.onerror = () => no(Error('the background picture could not be read')); pic.src = DATA.picture }) } for (const [i, a] of DATA.actors.entries()) if (a.rig) { const w = n === 2 ? Math.round(W * 0.6) : W; rigs[i] = await rigLib.load(a.rig, w, H); rigs[i].stage = mk(w, H); rigs[i].lim = n === 1 ? [0.03 * W, 0.97 * W] : i ? [0.01 * W, 0.51 * W] : [0.09 * W, 0.59 * W] } build(); draw(0) };
  const film = window.film = { seconds: DATA.seconds, fps: DATA.fps, params: paramsOf(opt), draw, set(p = {}) { opt = applySet(opt, p); film.params = paramsOf(opt); build(); draw(lastT) }, sample: (t, i = 0) => acts[i].sample(t, {}) }; film.ready = load();
  if (DATA.live) film.ready.then(() => { // a page to watch by hand
    const $ = (t, p = {}) => Object.assign(document.createElement(t), p), bar = $('div', { id: 'bar' }), btn = $('button', { textContent: 'Play' }), scrub = $('input', { type: 'range', min: 0, max: DATA.seconds, step: 0.01, value: 0 }); scrub.setAttribute('aria-label', 'Time'); document.body.appendChild(bar); bar.append(btn, scrub); const au = DATA.voices.map(v => new Audio(v)); let on = false, t0 = 0, from = 0; const now = () => Math.min(DATA.seconds, au[0] && !au[0].paused ? au[0].currentTime : from + (performance.now() - t0) / 1000);
    const stop = () => { on = false; from = now(); au.forEach(a => a.pause()); btn.textContent = 'Play' }, play = () => { if (from >= DATA.seconds - 0.05) from = 0; on = true; t0 = performance.now(); au.forEach(a => { a.currentTime = from; a.play().catch(() => { }) }); btn.textContent = 'Pause' }; btn.onclick = () => on ? stop() : play(); scrub.oninput = () => { const w = on; if (on) stop(); from = +scrub.value; draw(from); if (w) play() };
    for (const p of film.params) { const l = $('label', { textContent: p.name + ' ', title: p.label }), i = p.type === 'choice' ? $('select') : $('input', { type: { number: p.name === 'seed' ? 'number' : 'range', bool: 'checkbox', text: 'text' }[p.type] }); if (p.options) for (const o of p.options) i.append($('option', { textContent: o, value: o })); if (p.type === 'number') Object.assign(i, { min: p.min, max: p.max, step: p.step }); if (p.type === 'bool') i.checked = p.value; else i.value = p.value; i.onchange = () => { try { film.set({ [p.name]: p.type === 'bool' ? i.checked : i.value }); l.style.color = '' } catch (e) { l.style.color = '#ff8a7a'; l.title = e.message } }; l.append(i); bar.append(l) }
    (function tick() { requestAnimationFrame(tick); if (!on) return; const t = now(); draw(t); scrub.value = t; if (t >= DATA.seconds - 0.02) stop() })();
  });
}

const FLAGS = ['out', 'look', 'background', 'size', 'fps', 'twos', 'energy', 'emotion', 'seed', 'interactive'], yn = (v, n, d) => oneOf(v, n, ['yes', 'no'], d ? 'yes' : 'no') === 'yes';
function settings(f, actors) {
  if (!f.out) fail('--out <folder> is needed'); const [w, h] = sizeOf(f.size, '1080x1920'), cast = actors.every(a => a.cast); if (f.look !== undefined && !cast) fail('--look is for the ready cast; a rig keeps the look of its own art');
  const o = { energy: num(f.energy, '--energy', 0, 2, 1), emotion: f.emotion === undefined ? 'neutral' : M.emotionOf(f.emotion) || fail(`--emotion must be ${list(ASK.emotions)}, not "${f.emotion}"`), emotions: ASK.emotions, looks: cast ? ASK.looks : null, look: oneOf(f.look, '--look', ['own', ...ASK.looks], 'own'), background: 'studio', twos: yn(f.twos, '--twos', false), seed: num(f.seed, '--seed', 0, 4294967295, 1, true) }; let picture = null; const b = f.background;
  if (b !== undefined && !/^(studio|transparent)$/.test(b)) { if (/^#[0-9a-f]{6}$/i.test(b)) o.background = b.toLowerCase(); else if (/^#?[0-9a-f]{3}$/i.test(b)) o.background = '#' + b.replace('#', '').split('').map(c => c + c).join('').toLowerCase(); else if (MIME[path.extname(b).toLowerCase()]) { if (!fs.existsSync(b)) fail(`--background: file not found: ${b}`); picture = dataUri(b, path.extname(b).toLowerCase() === '.svg' ? imageSize(b) : null); o.background = 'picture'; o.picture = true } else fail(`--background must be studio, transparent, a #rrggbb colour or a picture file, not "${b}"`) } else if (b) o.background = b;
  return { w, h, fps: num(f.fps, '--fps', 1, 120, 24), o, picture, live: yn(f.interactive, '--interactive', false) };
}
const js = v => JSON.stringify(v).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
function page(c, actors, seconds, voices) {
  const data = { seconds, fps: c.fps, options: c.o, picture: c.picture, live: c.live, voices, actors }, clear = c.o.background === 'transparent';
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${actors.map(a => a.name).join(' and ').replace(/[<&]/g, '')}</title>
<style>html,body{margin:0;background:${c.live ? '#17141c' : 'transparent'};overflow:hidden}canvas{display:block${c.live ? ';height:calc(100vh - 92px);max-width:100vw;object-fit:contain;margin:0 auto' + (clear ? ';background:repeating-conic-gradient(#bbb 0 25%,#ddd 0 50%) 0 0/28px 28px' : '') : ''}}#bar{position:fixed;left:0;right:0;bottom:0;display:flex;flex-wrap:wrap;gap:8px 14px;align-items:center;padding:10px 14px;background:#211c29;color:#efe9f5;font:14px system-ui,sans-serif}#bar button{font:inherit;padding:6px 18px;border:0;border-radius:6px;background:#f2b632;color:#231a2b;cursor:pointer}#bar>input{flex:1 1 220px}#bar select,#bar input[type=number],#bar input[type=text]{font:inherit;width:96px}</style></head><body><canvas id="c" width="${c.w}" height="${c.h}"></canvas>
<script>
// made by Odysseus scripts/puppet.mjs: the acting (puppetMotion), the drawing (puppetDraw) and, for picture rigs, the meshes (puppetRig)
${puppetMotion.toString()}
${puppetDraw.toString()}
${actors.some(a => a.rig) ? puppetRig.toString() : 'const puppetRig = null;'}
${applySet.toString()}
${paramsOf.toString()}
${pageMain.toString()}
const DATA = ${js(data)};
const M = puppetMotion(), D = puppetDraw(M);
pageMain(DATA, M, D, puppetRig && puppetRig(M, D), applySet, paramsOf);
</script></body></html>`;
}
const trim = m => ({ version: 1, seconds: m.seconds, cues: m.cues.map(c => ({ start: c.start, end: c.end, shape: c.shape })), ...(m.loud ? { loud: { fps: m.loud.fps, values: m.loud.values.map(v => Math.round(v * 1000) / 1000) } } : {}), words: (m.words || []).map(w => ({ word: w.word, start: w.start, end: w.end })) });
const strip = p => p && { version: 1, fps: p.fps, cues: p.cues || [], ...(p.face ? { face: { names: p.face.names, frames: p.face.frames.map(r => r.map(v => Math.round(v * 1e4) / 1e4)) } } : {}) };
function finish(c, actors, seconds, voices, out, name) {
  fs.mkdirSync(out, { recursive: true }); const kept = c.live ? voices.map((v, i) => { const n = `voice${voices.length > 1 ? i + 1 : ''}${path.extname(v)}`; fs.copyFileSync(v, path.join(out, n)); return n }) : []; const file = path.join(out, 'film.html'); fs.writeFileSync(file, page(c, actors, seconds, kept));
  const q = p => `"${posix(p)}"`, mp4 = path.join(out, name + '.mp4'), lines = [`wrote ${file} (${c.w}x${c.h}, ${seconds} s at ${c.fps} fps, ${actors.map(a => a.name).join(' and ')}, look ${c.o.looks ? c.o.look : 'own art'}, background ${c.o.background}, seed ${c.o.seed}${c.live ? ', interactive: open it in a browser' : ''})`];
  if (c.live) return lines.join('\n'); if (c.o.background === 'transparent') lines.push(`over another film: node ${script('puppet.mjs')} alpha ${q(file)} --out ${q(path.join(out, name + '.webm'))} --fps ${c.fps}`); else lines.push(`render: node ${script('render.mjs')} ${q(file)} ${q(mp4)} --fps ${c.fps} --shape ${c.w}x${c.h}`);
  if (voices.length && c.o.background !== 'transparent') lines.push(`then the voice: ffmpeg -i ${q(mp4)} ${voices.map(v => '-i ' + q(v)).join(' ')} ${voices.length > 1 ? '-filter_complex "[1:a][2:a]amix=inputs=2:normalize=0[a]" -map 0:v -map "[a]"' : '-map 0:v -map 1:a'} -c:v copy -c:a aac ${q(path.join(out, name + '-voice.mp4'))}`); return lines.join('\n');
}
const voiceFile = (v, flag) => { if (v !== undefined && (!fs.existsSync(v) || fs.statSync(v).isDirectory())) fail(`${flag}: file not found: ${v}`); return v };
export function make(argv) {
  const f = parseFlags(argv, ['who', 'mouth', 'voice', 'performance', ...FLAGS]); if (f._.length) fail(`make does not take "${f._[0]}"; use --who`); const who = whoOf(f.who); if (!f.mouth) fail('--mouth mouth.json is needed; make it with node scripts/mouth.mjs make voice.wav --out mouth.json'); const m = readMouth(f.mouth), perf = readPerf(f.performance, m, '--performance'), v = voiceFile(f.voice, '--voice'), c = settings(f, [who]);
  return finish(c, [{ ...who, mouth: trim(m), perf: strip(perf) }], m.seconds, v ? [v] : [], f.out, who.cast || 'puppet');
}
export function talk(argv) {
  const f = parseFlags(argv, ['left', 'right', 'left-mouth', 'right-mouth', 'left-voice', 'right-voice', 'left-performance', 'right-performance', ...FLAGS]); if (f._.length) fail(`talk does not take "${f._[0]}"; use --left and --right`);
  const actors = ['left', 'right'].map(s => { const who = whoOf(f[s], '--' + s); if (!f[s + '-mouth']) fail(`--${s}-mouth mouth.json is needed`); const m = readMouth(f[s + '-mouth'], `--${s}-mouth`); return { ...who, mouth: trim(m), perf: strip(readPerf(f[s + '-performance'], m, `--${s}-performance`)) } }), vs = ['left', 'right'].map(s => voiceFile(f[s + '-voice'], `--${s}-voice`)).filter(Boolean), c = settings(f, actors), seconds = Math.max(...actors.map(a => a.mouth.seconds));
  for (const a of actors) if (a.mouth.seconds < seconds) { const l = a.mouth.cues[a.mouth.cues.length - 1]; if (l.shape === 'X') l.end = seconds; else a.mouth.cues.push({ start: a.mouth.seconds, end: seconds, shape: 'X' }); a.mouth.seconds = seconds }
  const both = actors[0].mouth.cues.filter(x => x.shape !== 'X' && actors[1].mouth.cues.some(y => y.shape !== 'X' && y.start < x.end && y.end > x.start)).reduce((s, x) => s + x.end - x.start, 0); return finish(c, actors, seconds, vs, f.out, 'talk') + (both > seconds * 0.25 ? `\nnote: both talk at once for ${both.toFixed(1)} s; each mouth file must run on the film's clock, silent while the other talks` : '');
}

// a page filmed with its transparency: PNG frames into VP9 or ProRes 4444
async function alpha(argv) {
  const f = parseFlags(argv, ['out', 'fps', 'size']), src = f._[0]; if (!src || f._.length > 1) fail('use: node scripts/puppet.mjs alpha <film.html> --out over.webm|over.mov'); const file = fs.existsSync(src) && fs.statSync(src).isDirectory() ? path.join(src, 'film.html') : src; if (!fs.existsSync(file)) fail(`file not found: ${file}`); if (!f.out || !/\.(webm|mov)$/i.test(f.out)) fail('--out must end in .webm or .mov (an .mp4 has no transparency)');
  const html = fs.readFileSync(file, 'utf8'), own = /<canvas id="c" width="(\d+)" height="(\d+)"/.exec(html); if (!/"background":"transparent"/.test(html)) fail('this page has a background: make it again with --background transparent'); const [w, h] = f.size ? sizeOf(f.size) : own ? [+own[1], +own[2]] : fail('--size is needed for this page'), { openPage, fileUrl } = await import('./browser.mjs'), b = await openPage(fileUrl(file), w, h);
  try {
    await b.run('film.ready.then(()=>1)'); await b.send('Emulation.setDefaultBackgroundColorOverride', { color: { r: 0, g: 0, b: 0, a: 0 } }); const secs = await b.run('film.seconds'), fps = num(f.fps, '--fps', 1, 120, 24), n = Math.round(secs * fps); fs.mkdirSync(path.dirname(path.resolve(f.out)), { recursive: true });
    const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-c:v', 'png', '-framerate', String(fps), '-i', '-', ...(/\.mov$/i.test(f.out) ? ['-c:v', 'prores_ks', '-profile:v', '4444', '-pix_fmt', 'yuva444p10le'] : ['-c:v', 'libvpx-vp9', '-pix_fmt', 'yuva420p', '-crf', '18', '-b:v', '0', '-row-mt', '1', '-cpu-used', '3', '-auto-alt-ref', '0']), f.out], { stdio: ['pipe', 'inherit', 'inherit'] }), done = new Promise((ok, no) => { ff.once('exit', c => c ? no(Error('ffmpeg could not write the film')) : ok()); ff.once('error', no) });
    for (let i = 0; i < n; i++) { await b.run(`film.draw(${i / fps});new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(1))))`); if (!ff.stdin.write(await b.shot())) await Promise.race([new Promise(r => ff.stdin.once('drain', r)), done]) } ff.stdin.end(); await done; if (b.errors.length) fail('page errors: ' + b.errors[0].split('\n')[0]);
    return `wrote ${f.out} (${w}x${h}, ${secs} s, see-through background)\nlay it over: ffmpeg -i under.mp4 ${/\.webm$/i.test(f.out) ? '-c:v libvpx-vp9 ' : ''}-i "${posix(f.out)}" -filter_complex "[0][1]overlay=0:0:shortest=1" over.mp4`;
  } finally { await b.close() }
}

// ---------- check ----------
// what a viewer would notice in the acting, measured on the same samples the film draws
export function actingFaults(m, opts = {}) {
  const A = M.build({ mouth: m, perf: opts.perf, seed: opts.seed || 1, energy: opts.energy, emotion: opts.emotion }), out = [], S = t => A.sample(t, {}), at = t => t.toFixed(2) + ' s', face = opts.perf && opts.perf.face && opts.perf.face.names.includes('jawOpen');
  if (!face) for (const c of m.cues) if (c.shape === 'A' && c.end - c.start >= 0.05) { let pr = 0; for (let t = c.start - 0.03; t <= c.end; t += 1 / 120) pr = Math.max(pr, S(t).pr); if (pr < 0.72) out.push(`the lips do not close on the M, B or P at ${at(c.start)}`) } else if (c.shape === 'D' && c.end - c.start >= 0.1) { let o = 0; for (let t = c.start; t <= c.end; t += 1 / 120) o = Math.max(o, S(t).o); if (o < 0.3) out.push(`the mouth hardly opens on the wide sound at ${at(c.start)}`) } else if (c.shape === 'X' && c.end - c.start > 0.4) { const s = S((c.start + c.end) / 2); if (s.o > 0.06) out.push(`the mouth is open in the silence at ${at(c.start)}`) }
  if (m.seconds > 8 && !A.blinks.some(b => b < m.seconds)) out.push('it never blinks'); let jump = 0, ja = 0, p = S(0); for (let t = 1 / 24; t < m.seconds; t += 1 / 24) { const s = S(t), d = Math.abs(s.o - p.o); if (d > jump) { jump = d; ja = t } p = s } if (jump > 0.85) out.push(`the mouth jumps in one frame at ${at(ja)}`); return out;
}
function check(argv) {
  const f = parseFlags(argv, ['mouth']), src = f._[0]; if (!src || f._.length > 1) fail('use: node scripts/puppet.mjs check <film.html | rig folder | performance.json> [--mouth mouth.json]'); if (!fs.existsSync(src)) fail(`file not found: ${src}`); const bad = []; let what = '';
  const film = fs.statSync(src).isDirectory() && fs.existsSync(path.join(src, 'film.html')) ? path.join(src, 'film.html') : src;
  if (/\.html?$/i.test(film)) { const d = /^const DATA = (\{.*\});$/m.exec(fs.readFileSync(film, 'utf8')); if (!d) fail('not a page made by puppet.mjs'); const D0 = JSON.parse(d[1]); for (const a of D0.actors) bad.push(...actingFaults(a.mouth, { perf: a.perf, seed: D0.options.seed, energy: D0.options.energy, emotion: D0.options.emotion }).map(x => `${a.name}: ${x}`)); what = `${D0.seconds} s, ${D0.actors.map(a => a.name).join(' and ')}` }
  else if (fs.statSync(src).isDirectory() || /rig\.json$/i.test(src)) { const r = /rig\.json$/i.test(src) ? src : path.join(src, 'rig.json'); if (!fs.existsSync(r)) fail(`no film.html and no rig.json in ${src}`); const rig = readJson(r, 'rig'); bad.push(...rigFaults(rig, path.dirname(r))); what = `rig, ${rig.kind === 'drawing' ? 'one drawing' : (rig.layers || []).length + ' layers'}` }
  else { const p = readJson(src, 'performance'); bad.push(...perfFaults(p, f.mouth ? readMouth(f.mouth) : null)); what = `performance, ${(p.cues || []).length} cues${p.face ? ', ' + p.face.frames.length + ' face frames' : ''}` }
  if (bad.length) { console.log(bad.join('\n')); throw Object.assign(new Refuse(`${bad.length} fault${bad.length > 1 ? 's' : ''} in ${path.basename(src)}`), { exit: 2 }) } return `ok: ${what}`;
}
const castList = () => [...Object.entries(D.CAST).map(([id, c]) => `${id.padEnd(8)} ${c.look.padEnd(6)} ${c.line}`), '', `looks: ${ASK.looks.join(' ')} (--look; every character works in each)`, `feelings: ${ASK.emotions.join(' ')}`, `poses: ${ASK.poses.join(' ')}`].join('\n');

// ---------- self-check ----------
// a small spoken line without a voice file: "Never map a moon alone", with every shape in it
export const DEMO = () => { const c = [['X', 0.4], ['B', 0.1], ['C', 0.16], ['G', 0.1], ['E', 0.18], ['A', 0.1], ['C', 0.2], ['A', 0.09], ['B', 0.08], ['A', 0.09], ['F', 0.26], ['B', 0.1], ['D', 0.16], ['H', 0.1], ['E', 0.22], ['B', 0.12], ['X', 1.0], ['A', 0.1], ['D', 0.34], ['G', 0.12], ['B', 0.16], ['H', 0.14], ['C', 0.2], ['X', 0.6]]; let t = 0; const cues = c.map(([shape, d]) => { const q = { start: +t.toFixed(3), end: +(t + d).toFixed(3), shape }; t += d; return q }), seconds = +t.toFixed(3), values = Array.from({ length: Math.ceil(seconds * 60) }, (_, i) => { const q = cues.find(x => i / 60 < x.end) || cues[cues.length - 1]; return { X: 0, A: 0.25, B: 0.4, C: 0.7, D: 0.95, E: 0.75, F: 0.5, G: 0.3, H: 0.6 }[q.shape] }); return { version: 1, seconds, source: 'sound', cues, loud: { fps: 60, values }, words: [{ word: 'Never', start: 0.4, end: 0.94 }, { word: 'map', start: 0.94, end: 1.33 }, { word: 'a', start: 1.33, end: 1.41 }, { word: 'moon', start: 1.41, end: 1.86 }, { word: 'alone', start: 1.86, end: 2.46 }, { word: 'My', start: 3.36, end: 3.8 }, { word: 'fellow', start: 3.8, end: 4.42 }] } };
// a small layered character and the flat drawing it makes, for the tests
export function demoLayers(dir) { fs.mkdirSync(dir, { recursive: true }); const w = (n, b) => fs.writeFileSync(path.join(dir, n + '.svg'), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 800">${b}</svg>`), P = { hair_back: '<path d="M150 260Q140 70 300 70T450 260Q470 420 420 470H180Q130 420 150 260" fill="#3b2a55"/>', body: '<path d="M120 800Q110 560 258 520V390H342V520Q490 560 480 800Z" fill="#c8553d"/>', face: '<path d="M185 240Q190 110 300 110T415 240Q415 380 300 420Q185 380 185 240" fill="#e9b48f"/>', eye_l: '<ellipse cx="250" cy="250" rx="26" ry="20" fill="#fff"/>', eye_r: '<ellipse cx="350" cy="250" rx="26" ry="20" fill="#fff"/>', pupil_l: '<circle cx="250" cy="250" r="11" fill="#221a2c"/>', pupil_r: '<circle cx="350" cy="250" r="11" fill="#221a2c"/>', brow_l: '<path d="M222 212Q250 196 280 210" stroke="#3b2a55" stroke-width="9" fill="none"/>', brow_r: '<path d="M320 210Q350 196 378 212" stroke="#3b2a55" stroke-width="9" fill="none"/>', hair_front: '<path d="M180 240Q170 90 300 90T420 240Q380 150 300 160T180 240" fill="#4b3768"/>', mouth_X: '<path d="M265 345Q300 360 335 345" stroke="#6b2a2a" stroke-width="7" fill="none"/>', mouth_C: '<ellipse cx="300" cy="352" rx="32" ry="17" fill="#5a1626"/>', mouth_D: '<ellipse cx="300" cy="358" rx="34" ry="29" fill="#5a1626"/>', mouth_F: '<ellipse cx="300" cy="352" rx="14" ry="13" fill="#5a1626"/>' }; for (const [n, b] of Object.entries(P)) w(n, b); return { P, flat: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 800">${['hair_back', 'body', 'face', 'eye_l', 'eye_r', 'pupil_l', 'pupil_r', 'brow_l', 'brow_r', 'hair_front', 'mouth_X'].map(k => P[k]).join('')}</svg>`, boxes: { head: [145, 70, 310, 350], eyes: [[224, 230, 52, 40], [324, 230, 52, 40]], mouth: [263, 338, 74, 20], line: 0.6 } } }

// a canvas that draws nothing, to measure the drawing without a browser
const noCanvas = () => { const g = new Proxy({}, { get: (o, k) => k in o ? o[k] : k === 'createPattern' || /Gradient$/.test(String(k)) ? () => ({ addColorStop() { }, setTransform() { } }) : () => { }, set: (o, k, v) => (o[k] = v, true) }); return { getContext: () => g } };
// every pose, in every frame shape, alone and in both seats of talk: the poses whose hand comes nearer than 3% to the frame
export function handFaults(whos = ASK.who, poses = ASK.poses) {
  const mouth = { ...DEMO(), words: [] }, out = [], ctx = noCanvas().getContext();
  for (const pose of poses) for (const n of [1, 2]) for (const i of n === 1 ? [0] : [0, 1]) {
    const A = M.build({ mouth, perf: { cues: [{ t: 1, pose, emotion: 'excited' }] }, seed: 2, energy: 2, side: n === 2 ? (i ? -1 : 1) : 0, other: n === 2 ? mouth : null, small: n === 2 ? 0.86 : 1 });
    for (const who of whos) for (const [W, H] of [[1080, 1920], [1080, 1080], [1920, 1080]]) {
      const at = D.place(W, H, n, i, D.CAST[who].fit); let far = 0;
      for (let t = 0.8; t < 3.4; t += 0.2) D.drawCast(ctx, who, A.sample(t, {}), 'flat', at, noCanvas, { probe: (kind, polys, q) => { if (kind === 'hand') for (const g of polys) for (const [x, y] of g) { const X = (at.x + x * at.k) / W, Y = (at.y + y * at.k) / H; far = Math.max(far, 0.03 - X, X - 0.97, 0.03 - Y, q.on > 0.9 ? Y - 0.97 : 0) } } });
      if (far > 1e-6) out.push(`${who} ${pose}, ${W}x${H}${n === 2 ? ', talk ' + (i ? 'right' : 'left') : ''}: a hand is ${(far * 100).toFixed(1)}% too near the edge`);
    }
  }
  return out;
}
// one pose after another: a hand must travel, not leap past its elbow in one frame
export function leapFaults(whos = ASK.who) {
  const ctx = noCanvas().getContext(), out = [], n = ASK.poses.length, sec = n * 1.2 + 2, A = M.build({ mouth: { version: 1, seconds: sec, cues: [{ start: 0, end: sec, shape: 'X' }], words: [] }, seed: 2, perf: { cues: ASK.poses.map((pose, i) => ({ t: 1 + i * 1.2, pose })) } });
  for (const who of whos) { const at = D.place(1080, 1920, 1, 0, D.CAST[who].fit), last = {}; for (let f = 0; f < sec * 24; f++) D.drawCast(ctx, who, A.sample(f / 24, {}), 'flat', at, noCanvas, { probe: (k, polys, q) => { if (k !== 'hand') return; const P = polys.flat(), x = P.reduce((a, p) => a + p[0], 0) / P.length, y = P.reduce((a, p) => a + p[1], 0) / P.length, o = last[q.side], d = o ? Math.hypot(x - o[0], y - o[1]) : 0; last[q.side] = [x, y]; if (d > 330) out.push(`${who}: a hand leaps at ${(f / 24).toFixed(2)} s (${ASK.poses[Math.max(0, Math.min(n - 1, Math.floor((f / 24 - 0.7) / 1.2)))]})`) } }) }
  return out;
}
// every mouth shape at the strongest head turn: the lips must lie inside the outline of the face
export function lipFaults(whos = ASK.who.filter(w => w !== 'fennel')) {
  const ctx = noCanvas().getContext(), out = [], rest = M.build({ mouth: DEMO(), energy: 0 }).sample(0, {}), inside = (F, [x, y]) => { let c = false; for (let i = 0, j = F.length - 1; i < F.length; j = i++) if ((F[i][1] > y) !== (F[j][1] > y) && x < (F[j][0] - F[i][0]) * (y - F[i][1]) / (F[j][1] - F[i][1]) + F[i][0]) c = !c; return c };
  for (const who of whos) for (const [shape, S] of Object.entries(M.SHAPES)) for (const yaw of [-0.6, 0.6]) for (const [roll, smile] of [[0, 0], [0.12, 1.2], [-0.12, -1]]) { let bad = 0; D.drawCast(ctx, who, { ...rest, ...S, yaw, roll, smile, say: 1 }, 'flat', D.place(1080, 1920, 1, 0, 1), noCanvas, { probe: (k, polys, F) => { if (k === 'mouth') for (const g of polys) for (const q of g) if (!inside(F, q)) bad++ } }); if (bad) out.push(`${who} ${shape}, turned ${yaw}: ${bad} points of the mouth lie outside the face`) }
  return out;
}

async function selfTest() {
  let pass = 0, bad = 0; const ok = (name, c) => { let v; try { v = typeof c === 'function' ? c() : c } catch (e) { v = false; name += ' (' + e.message.split('\n')[0] + ')' } v ? pass++ : bad++; console.log((v ? 'ok   ' : 'FAIL ') + name) }, dir = fs.mkdtempSync(path.join(os.tmpdir(), 'puppet test ')), me = fileURLToPath(import.meta.url), cli = (...a) => { const q = spawnSync(process.execPath, [me, ...a], { encoding: 'utf8', timeout: 600000 }); return { code: q.status, out: (q.stdout + q.stderr).trim() } }, J = (n, v) => { const p = path.join(dir, n); fs.writeFileSync(p, JSON.stringify(v)); return p }, one = (re, ...a) => { const q = cli(...a); return q.code !== 0 && re.test(q.out) && !q.out.includes('\n') && !q.out.endsWith('.') };
  try {
    const m = DEMO(), mf = J('mouth.json', m), a = M.build({ mouth: m, seed: 3 });
    ok('the lips close on every M, B and P, open on wide sounds and rest in silence', () => actingFaults(m).length === 0);
    ok('the same seed acts the same, another seed differently, and jumping back changes nothing', () => { const b = M.build({ mouth: m, seed: 3 }), c = M.build({ mouth: m, seed: 4 }), x = JSON.stringify(a.sample(2.2, {})); a.sample(4, {}); a.sample(0, {}); return x === JSON.stringify(a.sample(2.2, {})) && x === JSON.stringify(b.sample(2.2, {})) && x !== JSON.stringify(c.sample(2.2, {})) });
    ok('the mouth eases: no frame at 24 fps jumps from shut to wide', () => { let mx = 0, p = a.sample(0, {}).o; for (let t = 1 / 24; t < m.seconds; t += 1 / 24) { const o = a.sample(t, {}).o; mx = Math.max(mx, Math.abs(o - p)); p = o } return mx < 0.8 });
    ok('a face recording drives jaw, smile, blink and head turn', () => { const f = Array.from({ length: 150 }, (_, i) => [i > 60 ? 0.6 : 0, 0.8, i > 100 ? 1 : 0, 0.25]), q = M.build({ mouth: m, perf: { fps: 30, face: { names: ['jawOpen', 'mouthSmileLeft', 'eyeBlinkLeft', 'headYaw'], frames: f } } }), x = q.sample(1, {}), y = q.sample(3, {}); return x.o < 0.05 && y.o > 0.6 && x.blink === 0 && q.sample(4.5, {}).blink > 0.5 && y.yaw > 0.18 });
    ok('a cue on a word fires there: the pose is up, the feeling is on', () => { const q = M.build({ mouth: m, energy: 0, perf: { cues: [{ word: 'moon', pose: 'point', emotion: 'surprised' }] } }); return q.sample(0.9, {}).onR < 0.1 && q.sample(1.9, {}).onR > 0.75 && q.sample(1.9, {}).raiseL > 0.7 });
    ok('a pose winds up, overshoots and settles', () => { const q = M.build({ mouth: { ...m, words: [], loud: undefined }, energy: 0, perf: { cues: [{ t: 1, look: [1, 0] }] } }); let lo = 1, hi = 0; for (let t = 0.6; t < 2.5; t += 0.02) { const y = q.sample(t, {}).yaw; lo = Math.min(lo, y); hi = Math.max(hi, y) } return lo < -0.01 && hi > 0.365 });
    ok('a still character holds still: energy 0 moves the head less than 0.02 between cues', () => { const q = M.build({ mouth: m, energy: 0 }); let lo = 9, hi = -9; for (let t = 0.5; t < 4; t += 0.05) { const y = q.sample(t, {}).yaw; lo = Math.min(lo, y); hi = Math.max(hi, y) } return hi - lo < 0.02 });
    ok('the listener turns to the one who talks and nods', () => { const quiet = { version: 1, seconds: m.seconds, cues: [{ start: 0, end: m.seconds, shape: 'X' }], words: [] }, q = M.build({ mouth: quiet, other: m, side: 1, seed: 2 }); let hi = 0; for (let t = 0.5; t < 4.5; t += 0.03) hi = Math.max(hi, q.sample(t, {}).pitch); return q.sample(1.5, {}).yaw > 0.3 && q.sample(1.5, {}).gx > 0.5 && hi > 0.04 });
    { const f = handFaults(); ok('every hand stays 3% inside the frame: all poses, five characters, 9:16, 1:1 and 16:9, alone and in both seats' + (f.length ? ': ' + f.slice(0, 6).join('; ') : ''), !f.length); const v = leapFaults(); ok('a hand travels from pose to pose and never leaps' + (v.length ? ': ' + v.slice(0, 6).join('; ') : ''), !v.length); const g = lipFaults(); ok('the mouth lies inside the face at the strongest turn, in every shape' + (g.length ? ': ' + g.slice(0, 6).join('; ') : ''), !g.length) }
    ok('a rig with arms: a wide wave stops 3% from the frame, a small one is left alone', () => { const r = puppetRig(M, D), R = { k: 1, ox: 0, lim: [30, 970], parts: { arm_r: { box: [700, 500, 90, 300] }, hand_r: { box: [700, 780, 110, 120] } } }, pv = [720, 520], far = a => Math.max(...[[700, 900], [810, 900], [810, 780], [790, 800]].map(([x, y]) => pv[0] + (x - pv[0]) * Math.cos(a) - (y - pv[1]) * Math.sin(a))), k = r.armRoom(R, 'r', pv, pv, -1.2); return far(-1.2) > 970 && k < 1 && k > 0.2 && far(-1.2 * k) <= 970.5 && r.armRoom(R, 'r', pv, pv, -0.1) === 1 });
    ok('file names are read as parts', () => [['Left Eye.png', 'eye_l'], ['eyeR.png', 'eye_r'], ['01_mouth-a.png', 'mouth_A'], ['Mouth Closed.svg', 'mouth_X'], ['head.png', 'face'], ['back-hair.png', 'hair_back'], ['eyebrow_right.png', 'brow_r'], ['eye_closed_l.png', 'lid_l'], ['logo.png', null]].every(([f, p]) => partName(f) === p));
    ok('params: five or six valid settings, each live one changes the options, others are refused', () => { const o = { energy: 1, emotion: 'neutral', emotions: ASK.emotions, looks: ASK.looks, look: 'own', background: 'studio', twos: false, seed: 1 }, ps = paramsOf(o), to = { energy: 0.4, emotion: 'happy', look: 'ink', background: '#112233', twos: true, seed: 9 }; return validParams(ps) && ps.length === 6 && paramsOf({ ...o, looks: null }).length === 5 && ps.every(p => JSON.stringify(applySet(o, { [p.name]: to[p.name] })) !== JSON.stringify(o)) && [{ energy: 3 }, { look: 'oil' }, { colour: 1 }, { background: 'red' }].every(x => { try { applySet(o, x); return false } catch { return true } }) });
    ok('cast: at least five characters, each with its own look line', () => { const r = cli('cast'); return r.code === 0 && ASK.who.length >= 5 && ASK.who.every(w => r.out.includes(w)) && /poses: rest/.test(r.out) });
    const A = path.join(dir, 'a'), r = cli('make', '--who', 'fennel', '--mouth', mf, '--out', A, '--size', '270x480', '--seed', '5'), h = r.code === 0 ? fs.readFileSync(path.join(A, 'film.html'), 'utf8') : ''; ok('make writes a film page with the contract, nothing from the network, and prints the render command', /window\.film = \{ seconds/.test(h) && !/https?:\/\//.test(h.replace(/http:\/\/www\.w3\.org/g, '')) && /render: node .*render\.mjs/.test(r.out) && Buffer.byteLength(h) < 400000); ok('check passes the film', () => cli('check', A).code === 0);
    const T = cli('talk', '--left', 'bram', '--right', 'wren', '--left-mouth', mf, '--right-mouth', J('b.json', { version: 1, seconds: 6, cues: [{ start: 0, end: 4.8, shape: 'X' }, { start: 4.8, end: 5.4, shape: 'D' }, { start: 5.4, end: 6, shape: 'X' }] }), '--out', path.join(dir, 't'), '--size', '480x270'); ok('talk writes two hosts, as long as the longer mouth file', T.code === 0 && /6 s at 24 fps, Bram and Wren/.test(T.out));
    const L = path.join(dir, 'my layers'), demo = demoLayers(L), R = cli('rig', L, '--out', path.join(dir, 'rig l')); ok('rig: layers are named, and what is missing is said plainly', R.code === 0 && /14 layers/.test(R.out) && /mouths missing: A B E G H/.test(R.out) && /no lid_l/.test(R.out) && /no arms/.test(R.out)); fs.writeFileSync(path.join(dir, 'flat.svg'), demo.flat); const F = cli('rig', path.join(dir, 'flat.svg'), '--boxes', J('boxes.json', demo.boxes), '--out', path.join(dir, 'rig f')); ok('rig: one drawing with boxes, and what it cannot do', F.code === 0 && /cannot: look sideways/.test(F.out) && fs.existsSync(path.join(dir, 'rig f', 'boxes.svg'))); ok('check passes a rig and refuses one with a missing picture', () => { if (cli('check', path.join(dir, 'rig l')).code !== 0) return false; const d = path.join(dir, 'broken'); fs.cpSync(path.join(dir, 'rig l'), d, { recursive: true }); fs.rmSync(path.join(d, 'face.svg')); const q = cli('check', d); return q.code === 2 && /picture missing: face\.svg/.test(q.out) });
    ok('boxes are proposed from pixels: a pale head with two eyes and a mouth', () => { const w = 300, hh = 400, px = Buffer.alloc(w * hh * 4), put = (x0, y0, x1, y1, c, e) => { for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { if (e && ((x - (x0 + x1) / 2) / ((x1 - x0) / 2)) ** 2 + ((y - (y0 + y1) / 2) / ((y1 - y0) / 2)) ** 2 > 1) continue; const i = (y * w + x) * 4; px[i] = c[0]; px[i + 1] = c[1]; px[i + 2] = c[2]; px[i + 3] = 255 } }; put(90, 30, 210, 200, [235, 190, 160], 1); put(130, 190, 170, 240, [235, 190, 160]); put(60, 230, 240, 400, [60, 90, 160]); put(118, 100, 136, 112, [30, 20, 30], 1); put(164, 100, 182, 112, [30, 20, 30], 1); put(134, 150, 166, 156, [130, 40, 40]); const b = proposeBoxes(px, w, hh); return b && Math.abs(b.eyes[0][0] + b.eyes[0][2] / 2 - 127) < 8 && Math.abs(b.eyes[1][0] + b.eyes[1][2] / 2 - 173) < 8 && Math.abs(b.mouth[1] + b.mouth[3] / 2 - 153) < 8 && b.head[1] + b.head[3] > 170 && b.head[1] + b.head[3] < 240 });
    ok('refused in one line: an unknown character', () => one(/not a ready character/, 'make', '--who', 'bob', '--mouth', mf, '--out', dir)); ok('refused in one line: no mouth file', () => one(/--mouth mouth\.json is needed/, 'make', '--who', 'moss', '--out', dir)); ok('refused in one line: a mouth file with a gap', () => one(/cue 2 starts at/, 'make', '--who', 'moss', '--out', dir, '--mouth', J('gap.json', { seconds: 1, cues: [{ start: 0, end: 0.3, shape: 'X' }, { start: 0.5, end: 1, shape: 'A' }] }))); ok('refused in one line: an unknown flag', () => one(/unknown flag --colour/, 'make', '--who', 'moss', '--mouth', mf, '--out', dir, '--colour', 'red')); ok('refused in one line: a bad look and a bad size', () => one(/--look must be/, 'make', '--who', 'moss', '--mouth', mf, '--out', dir, '--look', 'oil') && one(/--size must look like/, 'make', '--who', 'moss', '--mouth', mf, '--out', dir, '--size', 'big')); ok('refused in one line: an unknown pose and a word nobody says', () => one(/unknown pose "fly"/, 'make', '--who', 'moss', '--mouth', mf, '--out', dir, '--performance', J('p1.json', { cues: [{ t: 1, pose: 'fly' }] })) && one(/"dragon" is not spoken/, 'make', '--who', 'moss', '--mouth', mf, '--out', dir, '--performance', J('p2.json', { cues: [{ word: 'dragon', pose: 'point' }] }))); ok('refused in one line: boxes outside the picture', () => one(/goes outside the picture/, 'rig', path.join(dir, 'flat.svg'), '--out', dir, '--boxes', J('bb.json', { ...demo.boxes, head: [0, 0, 9000, 10] }))); ok('refused in one line: layers of two sizes', () => { const d = path.join(dir, 'two'); fs.mkdirSync(d); fs.writeFileSync(path.join(d, 'face.svg'), '<svg viewBox="0 0 10 10"/>'); fs.writeFileSync(path.join(d, 'body.svg'), '<svg viewBox="0 0 20 10"/>'); return one(/same canvas size/, 'rig', d, '--out', path.join(dir, 'x')) });
    const { findBrowser, open, openPage, fileUrl } = await import('./browser.mjs');
    if (!findBrowser()) console.log('skip  browser checks (no browser found)'); else {
      const twice = async (name, file, w, hh) => { let b; try { b = await open(fileUrl(file), w, hh) } catch (e) { return ok(`browser: ${name} (${e.message.split('\n')[0].slice(0, 140)})`, false) } try { const shot = async t => { await b.run(`Promise.resolve(film.draw(${t})).then(paint)`); return b.shot() }, x = await shot(1.3), y = await shot(2.9), z = await shot(1.3); ok(`browser: ${name}: draws, moves, and a jump back gives the same picture`, x.equals(z) && !x.equals(y) && !b.errors.length); if (name === 'fennel') { await b.run('film.set({ look: "ink", emotion: "angry" });paint()'); ok('browser: film.set redraws in another look and feeling', !(await b.shot()).equals(z) && await b.run('film.params.find(p=>p.name==="look").value') === 'ink') } } finally { await b.close() } };
      await twice('fennel', path.join(A, 'film.html'), 270, 480); await twice('two hosts', path.join(dir, 't', 'film.html'), 480, 270);
      for (const w of ASK.who.filter(x => x !== 'fennel')) { cli('make', '--who', w, '--mouth', mf, '--out', path.join(dir, w), '--size', '270x480'); await twice(w, path.join(dir, w, 'film.html'), 270, 480) }
      for (const w of ['rig l', 'rig f']) { cli('make', '--who', path.join(dir, w), '--mouth', mf, '--out', path.join(dir, 'f ' + w), '--size', '270x480'); await twice(w === 'rig l' ? 'a rig of layers' : 'a rig from one drawing', path.join(dir, 'f ' + w, 'film.html'), 270, 480) }
      cli('make', '--who', 'moss', '--mouth', mf, '--out', path.join(dir, 'clear'), '--size', '270x480', '--background', 'transparent'); const b = await openPage(fileUrl(path.join(dir, 'clear', 'film.html')), 270, 480); try { ok('browser: transparent means a clear corner and a solid body', await b.run(`film.ready.then(()=>{film.draw(1);const g=document.getElementById('c').getContext('2d');return g.getImageData(3,3,1,1).data[3]===0&&g.getImageData(135,400,1,1).data[3]===255})`)) } finally { await b.close() }
    }
  } finally { fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }) }
  console.log(`puppet self-test: ${pass} passed` + (bad ? `, ${bad} failed` : '')); return bad;
}

if (process.argv[1] && ((a, b) => { try { return fs.realpathSync(path.resolve(a)) === fs.realpathSync(b) } catch { return path.resolve(a) === b } })(process.argv[1], fileURLToPath(import.meta.url))) {
  const [cmd, ...rest] = process.argv.slice(2);
  try {
    if (cmd === 'cast') { if (rest.length) fail('cast takes nothing more'); console.log(castList()) }
    else if (cmd === 'make') console.log(make(rest)); else if (cmd === 'talk') console.log(talk(rest));
    else if (cmd === 'rig') { const f = parseFlags(rest, ['out', 'boxes', 'name']), src = f._[0]; if (!src || f._.length > 1 || !f.out) fail('use: node scripts/puppet.mjs rig <folder of layers | drawing.png> --out <rig folder> [--boxes boxes.json] [--name Ann]'); if (!fs.existsSync(src)) fail(`file not found: ${src}`); const isDir = fs.statSync(src).isDirectory(); if (isDir && f.boxes) fail('--boxes is for one flat drawing, not a folder of layers'); if (!isDir && !MIME[path.extname(src).toLowerCase()]) fail(`${path.basename(src)} is not a PNG, JPEG or SVG`); console.log(isDir ? rigLayers(src, f.out, f) : await rigDrawing(src, f.out, f)) }
    else if (cmd === 'alpha') console.log(await alpha(rest)); else if (cmd === 'check') console.log(check(rest)); else if (cmd === 'test') { if (rest.length) fail('test takes nothing more'); process.exit((await selfTest()) ? 1 : 0) }
    else fail(`${cmd ? 'unknown command ' + cmd : 'no command'}: use node scripts/puppet.mjs cast | make --who <character> --mouth mouth.json --out <folder> | talk | rig | alpha | check | test`);
  } catch (e) { if (e instanceof Refuse) { console.error('puppet: ' + e.message); process.exit(e.exit || 1) } throw e }
}
