#!/usr/bin/env node
// Camera planning and checks. See guides/camera.md.
//   node scripts/camera.mjs --pick <feeling|job>        a camera recipe (size, angle, lens, move, rig) with styles to read
//   node scripts/camera.mjs --pick list                 every feeling and job it knows
//   node scripts/camera.mjs --say "MCU, low, slow push in, 35mm"   the shorthand as a plain sentence for an AI video model
//   node scripts/camera.mjs --check script.txt          camera grammar of a board script (SHOT: lines, see guides/storyboard.md)
//   node scripts/camera.mjs --card                      a blank camera card for one scene
//   node scripts/camera.mjs --shot <name|list|a,b>      a signature shot's full recipe (scripts/shots.json): framing, fps, lens, light, move, how we make it, who does what, reject if
//   node scripts/camera.mjs --shot dolly-zoom --from 24mm@2m --to 70mm   the dolly-zoom end distance (or --to 5m for the end focal)
//   node scripts/camera.mjs --test                      self-test
import './oops.js'; // plain-English errors
import fs from 'node:fs';
import { SHOTS, findShot, plannedShots } from './shots.js';

const argv = process.argv.slice(2), o = {};
for (let i = 0; i < argv.length; i++) if (argv[i].startsWith('--')) o[argv[i].slice(2)] = argv[i + 1] === undefined || argv[i + 1].startsWith('--') ? true : argv[++i];

// ---- dolly zoom: subject height in frame goes with focal / distance, so keep f/d constant
function dollyZoom(from, to) {
  const m = String(from).match(/^\s*(\d+(?:\.\d+)?)\s*mm\s*@\s*(\d+(?:\.\d+)?)\s*m\s*$/i); if (!m) return { err: `--from wants focal@distance, e.g. 24mm@2m (got "${from}")` };
  const f0 = +m[1], d0 = +m[2], t = String(to).trim(), fm = t.match(/^(\d+(?:\.\d+)?)\s*mm$/i), dm = t.match(/^(\d+(?:\.\d+)?)\s*m$/i);
  if (!f0 || !d0) return { err: 'Focal and distance must be above zero.' };
  if (fm) return { f0, d0, f1: +fm[1], d1: d0 * +fm[1] / f0 };
  if (dm) return { f0, d0, d1: +dm[1], f1: f0 * +dm[1] / d0 };
  return { err: `--to wants a focal (70mm) or a distance (5m) (got "${to}")` };
}
const r2 = x => Math.round(x * 100) / 100, fovV = f => r2(2 * Math.atan(12 / f) * 180 / Math.PI); // vertical view on a 36x24 frame
const dzText = z => `Dolly zoom: start ${z.f0} mm at ${z.d0} m, end ${r2(z.f1)} mm at ${r2(z.d1)} m (f/d stays ${r2(z.f0 / z.d0)} mm per m, so the subject keeps its size).
  The camera ${z.d1 > z.d0 ? 'moves back' : 'moves in'} ${r2(Math.abs(z.d1 - z.d0))} m while the lens goes ${z.f1 > z.f0 ? 'longer (zooms in)' : 'wider (zooms out)'}; the view goes from ${fovV(z.f0)} to ${fovV(z.f1)} degrees tall: the background ${z.f1 > z.f0 ? 'grows and closes in (dread)' : 'stretches away (shock)'}.
  Blender: driver on lens = ${z.f0} * d / ${z.d0} (d = camera to subject). three.js: camera.setFocalLength(${z.f0} * d / ${z.d0}). Check the subject height on the first, middle and last frame: within 3 percent.`;

if (o.test) {
  const bad = [], z = dollyZoom('24mm@2m', '70mm'), y = dollyZoom('70mm@5.833m', '2m');
  if (r2(z.d1) !== 5.83) bad.push('24mm@2m to 70mm should end at 5.83 m, got ' + z.d1);
  if (Math.round(y.f1) !== 24) bad.push('70mm@5.833m to 2m should end near 24 mm, got ' + y.f1);
  if (!dollyZoom('24@2', '70mm').err || !dollyZoom('24mm@2m', 'far').err) bad.push('bad dolly-zoom input was not refused');
  if (findShot('vertigo') !== 'dolly-zoom' || findShot('Bullet Time') !== 'bullet-time' || findShot('nonsense-shot')) bad.push('shot names or aliases not found right');
  for (const [k, e] of Object.entries(SHOTS)) for (const f of ['group', 'says', 'use', 'not', 'frame', 'fps', 'lens', 'light', 'move', 'reject', 'dept']) if (e[f] === undefined) bad.push(`${k}: no ${f}`);
  const p = plannedShots('[1] SHOT: MCU, dolly zoom, sig: vertigo\n[2] SHOT: WS, sig: bullet time SEE: x\n[3] SHOT: CU, sig: moonwalk-cam');
  if (p.map(x => x.key).join() !== 'dolly-zoom,bullet-time,' || p[2].n !== 3) bad.push('plannedShots misread: ' + JSON.stringify(p));
  console.log(bad.length ? 'camera self-test FAILED:\n- ' + bad.join('\n- ') : `camera self-test: ok (${Object.keys(SHOTS).length} signature shots)`); process.exit(bad.length ? 1 : 0);
}

if (o.shot) {
  const q = String(o.shot).toLowerCase();
  if (q === 'list' || q === true || q === 'true') {
    const G = { time: 'Time', optical: 'Optical and lens', movement: 'Movement', framing: 'Framing and angle', edit: 'Edit', light: 'Light' };
    for (const [g, t] of Object.entries(G)) { const ks = Object.keys(SHOTS).filter(k => SHOTS[k].group === g); if (ks.length) console.log(`${t}:\n` + ks.map(k => `  ${k}${SHOTS[k].big ? ' (big)' : ''}: ${SHOTS[k].says}`).join('\n')); }
    console.log(`\n${Object.keys(SHOTS).length} shots. (big) = a trick the viewer notices: one per video unless the style is built on it. Name one in a SHOT line with sig: <name>.`); process.exit(0);
  }
  const names = q.split(',').map(s => s.trim()).filter(Boolean), miss = names.filter(n => !findShot(n));
  if (miss.length) { console.error(`No signature shot "${miss.join('", "')}". See: node scripts/camera.mjs --shot list`); process.exit(1); }
  for (const n of names) {
    const k = findShot(n), e = SHOTS[k], v = x => x && x !== '-' ? x : '';
    const L = [`${k}${e.big ? ' (big: one per video unless the style is built on it)' : ''}${(e.aka || []).length ? '  also: ' + e.aka.join(', ') : ''}`, `  Says:    ${e.says}`, `  Use:     ${e.use}`, `  Not:     ${e.not}`];
    for (const [lab, f] of [['Framing', 'frame'], ['Fps', 'fps'], ['Lens', 'lens'], ['Light', 'light'], ['Move', 'move']]) if (v(e[f])) L.push(`  ${(lab + ':').padEnd(9)}${e[f]}`);
    L.push('  How we make it:'); for (const [lab, f] of [['Blender', 'blender'], ['Code film', 'code'], ['ffmpeg', 'ffmpeg'], ['AI video', 'ai'], ['Real place', 'real']]) if (v(e[f])) L.push(`    ${(lab + ':').padEnd(12)}${e[f]}`);
    L.push('  Who does what:', ...Object.entries(e.dept || {}).map(([d, t]) => `    ${(d + ':').padEnd(11)}${t}`), `  Reject if: ${e.reject}`);
    if (e.fits) L.push(`  Fits: ${e.fits.join(', ')}`);
    if (e.styles) L.push(`  Read: ${e.styles.split(' ').map(s => 'node scripts/find.mjs --prompt ' + s).join('\n        ')}`);
    console.log(L.join('\n'));
    if (k === 'dolly-zoom' && o.from) { const z = dollyZoom(o.from, o.to || ''); if (z.err) { console.error(z.err); process.exit(1); } console.log('\n' + dzText(z)); }
    if (names.length > 1) console.log('');
  }
  process.exit(0);
}

// ---- recipes: size, angle, lens, move, rig, why, styles
const R = {
  // feelings
  calm: ['WS and MS', 'eye level', '35 to 50 mm', 'still, or a slow slide', 'tripod or slider', 'Nothing pushes the viewer; the frame lets them look.', 'static-lock-off slider-shot rule-of-thirds negative-space'],
  tension: ['MCU getting closer each shot', 'eye level, then slightly low', '50 to 85 mm', 'very slow push in', 'dolly or slider', 'The frame closes in as the danger grows.', 'push-in closed-frame short-sided-framing slow-zoom'],
  fear: ['CU with space behind', 'slightly high or dutch only at the peak', '24 to 35 mm close to the face', 'still, then one sudden move', 'tripod, then handheld', 'Empty space behind someone makes us watch it.', 'negative-space headroom-crush dutch-angle hidden-foreground-shot'],
  power: ['MS to full', 'low angle', '24 to 35 mm', 'slow pedestal up or push in', 'dolly or crane', 'Looking up makes a person or thing stronger.', 'low-angle-shot worm-s-eye-view pedestal-up centre-framing'],
  small: ['EWS', 'high or top down', '14 to 24 mm, or very long from far away', 'slow pull out or rise', 'drone or crane', 'A person tiny in a big place feels lost or alone.', 'extreme-wide-shot bird-s-eye-view drone-pull-away scale-contrast'],
  lonely: ['WS, subject off centre', 'eye level', '35 to 50 mm', 'still', 'tripod', 'Space beside the person is the loneliness.', 'negative-space wide-shot low-horizon-frame static-lock-off'],
  love: ['MCU and two-shot', 'eye level', '85 mm and up, shallow focus', 'slow arc', 'gimbal or dolly', 'Long lens and soft background leave only the two of them.', 'portrait-lens shallow-focus arc-shot two-shot'],
  energy: ['every size, changing fast', 'mixed, low', '16 to 24 mm close to the action', 'whips, follows, speed ramps', 'gimbal, handheld, action cam', 'Wide lens close to the action exaggerates speed.', 'follow-shot speed-ramp wide-angle-lens handheld-shot'],
  chaos: ['MCU and CU', 'off level', '24 to 35 mm', 'handheld, reframing late', 'shoulder', 'The camera reacts instead of knowing, so we feel unsafe.', 'shaky-cam handheld-shot dutch-angle snap-zoom'],
  wonder: ['EWS then CU of the face seeing it', 'low, looking up', '18 to 24 mm', 'slow crane up or push through', 'crane or drone', 'Show the face, then what it sees, then both.', 'crane-up reveal-from-behind drone-reveal walk-into-close-up'],
  truth: ['MCU, face centred', 'eye level', '50 mm', 'still', 'tripod', 'Nothing between the viewer and the face.', 'centre-framing clean-single static-lock-off medium-close-up'],
  mystery: ['parts: insert, back of head, silhouette', 'any, often from behind', '50 to 100 mm', 'slow track along', 'slider', 'Hide the whole; show pieces.', 'back-of-head-shot insert-shot silhouette-exposure foreground-framing'],
  memory: ['MS and inserts', 'eye level', 'vintage soft lens', 'slow drift', 'handheld held gently', 'Softness and drift feel like remembering.', 'vintage-soft-lens diffusion-filter slow-motion shallow-focus'],
  comedy: ['WS and full, so the body is seen', 'eye level', '24 to 35 mm', 'still; snap zoom for the joke', 'tripod', 'Comedy lives in the whole body and in timing; hold still.', 'flat-planimetric-frame centre-framing snap-zoom static-lock-off'],
  // jobs
  'talking-head': ['MCU (16:9) or MS (9:16), eyes on the upper third', 'eye level, lens at eye height', '35 to 50 mm, never wide close up', 'still; cut size between points (MS to MCU)', 'tripod', 'The face is the content; a still frame and a size change per point keep it fresh.', 'medium-close-up eye-level-shot static-lock-off cut-in-shot'],
  podcast: ['wide two-shot plus a single per person', 'eye level', '35 mm wide, 50 to 85 mm singles', 'still', 'tripods, three cameras', 'The wide keeps us in the room; singles carry the talk.', 'two-shot clean-single master-shot shot-reverse-shot'],
  interview: ['MCU, subject off centre looking across the frame', 'eye level', '50 to 85 mm', 'still, a slow push at the key answer', 'tripod and slider', 'Looking just past the lens into the open side feels honest.', 'lead-room medium-close-up push-in shallow-focus'],
  tutorial: ['overhead or over the shoulder on the hands, MCU for talk', 'top down or shoulder level', '35 to 50 mm', 'still', 'tripod or arm', 'The viewer needs to see the hands do it from their own side.', 'overhead-shot over-the-shoulder-shot insert-shot static-lock-off'],
  product: ['CU and inserts, one hero full shot', 'slightly low, three-quarter', '85 to 100 mm and macro', 'slow orbit, slide, or turntable', 'slider, motion control, turntable', 'Slow, exact moves read as expensive.', 'macro-lens slider-shot lazy-susan-table-spin motion-control-shot'],
  food: ['top down and 45 degrees, macro for texture', 'top down or table height', '50 to 100 mm macro', 'slow slide or push', 'slider', 'Top down shows the plate; table height shows height and steam.', 'overhead-shot macro-lens slider-shot shallow-focus'],
  vlog: ['MS selfie, cutaways', 'arm length, slightly high', 'wide (phone main lens)', 'walking with the person', 'phone on a stick or gimbal', 'The viewer is the friend walking beside you.', 'selfie-stick-shot phone-vertical-shot follow-shot gimbal-glide'],
  explainer: ['WS to set the idea, inserts to show it', 'eye level or top down for maps and diagrams', 'standard', 'slow push to the detail being named', 'virtual camera', 'Move only to point at what the voice names.', 'push-in insert-shot overhead-shot parallax-slide'],
  documentary: ['WS of place, MCU of people, inserts of hands and objects', 'eye level', '24 to 70 mm zoom', 'handheld, following', 'shoulder', 'Follow life as it happens; never stage what you can wait for.', 'handheld-shot follow-shot shoulder-rig-news-shot reaction-shot'],
  action: ['WS for geography, CU for impact', 'low', '18 to 35 mm', 'follows and tracks, short and fast', 'gimbal, car mount', 'A wide first so we know where everyone is; then closer.', 'side-tracking-shot follow-shot car-mount-shot speed-ramp'],
  horror: ['CU with dead space; WS of empty rooms', 'slightly high, or low on the threat', '24 to 35 mm', 'very slow push or perfectly still', 'tripod, dolly', 'Stillness lets the audience search the frame for the threat.', 'negative-space static-lock-off slow-zoom hidden-foreground-shot'],
  'music-video': ['every size; one signature move', 'low and moving', '14 to 24 mm or long lens for the performer', 'moves on the beat', 'gimbal, crane, handheld', 'One repeated move on the beat becomes the look.', 'arc-shot speed-ramp whip-focus-montage-hit dolly-zoom'],
  short: ['MS to CU, the subject big in a 9:16 frame', 'eye level', 'phone main lens, not ultra-wide on faces', 'a punch-in or push every few seconds, on the words', 'phone on tripod or gimbal', 'Small screen: get closer than feels normal, and change size on new ideas.', 'vertical-9-16-frame phone-vertical-shot cut-in-shot push-in'],
  ad: ['a hero shot plus CU details', 'slightly low', '35 mm and macro', 'one clean move per shot', 'slider, gimbal', 'Every shot sells one thing; the move points at it.', 'slider-shot macro-lens push-in product-silhouette-to-light'],
};
const ALIAS = { scared: 'fear', horrorfeel: 'fear', strong: 'power', sad: 'lonely', grief: 'lonely', romance: 'love', romantic: 'love', fast: 'energy', hype: 'energy', calmness: 'calm', peace: 'calm', suspense: 'tension', awe: 'wonder', honest: 'truth', secret: 'mystery', nostalgia: 'memory', funny: 'comedy', interviewing: 'interview', 'talking': 'talking-head', reel: 'short', reels: 'short', shorts: 'short', tiktok: 'short', commercial: 'ad', 'how-to': 'tutorial', cooking: 'food', doc: 'documentary', fight: 'action', music: 'music-video' };

if (o.pick) {
  const k = String(o.pick).toLowerCase().replace(/\s+/g, '-');
  if (k === 'list') { console.log('Feelings: ' + Object.keys(R).slice(0, 14).join(', ') + '\nJobs: ' + Object.keys(R).slice(14).join(', ')); process.exit(0); }
  const r = R[k] || R[ALIAS[k]];
  if (!r) { console.error(`No recipe for "${o.pick}". Try: node scripts/camera.mjs --pick list`); process.exit(1); }
  const [size, angle, lens, move, rig, why, styles] = r;
  const key = R[k] ? k : ALIAS[k], sig = Object.keys(SHOTS).filter(s => (SHOTS[s].fits || []).includes(key));
  console.log(`Camera for ${key}\n  Size:  ${size}\n  Angle: ${angle}\n  Lens:  ${lens}\n  Move:  ${move}\n  Rig:   ${rig}\n  Why:   ${why}\n  Read:  ${styles.split(' ').map(s => 'node scripts/find.mjs --prompt ' + s).join('\n         ')}${sig.length ? `\n  Signature shots that fit (at most one big one per video): ${sig.map(s => s + (SHOTS[s].big ? ' (big)' : '')).join(', ')}\n         node scripts/camera.mjs --shot <name> for the full recipe` : ''}`);
  process.exit(0);
}

if (o.card) {
  console.log(`CAMERA CARD, scene: ______
SHAPE: 16:9 / 9:16 / 1:1, and what must stay inside the vertical crop
LENS: one family for the scene (e.g. 35 mm for people, 85 mm for faces), lens height: ______
LINE: which side of the two people the camera stays on: ______
WIDEST SHOT: ______ (make it first; it sets the geography and the light)
SIZES: start ___, peak ___, end ___
MOVE RULE: still unless ______ ; the one move of the scene: ______
RIG: tripod / slider / gimbal / handheld / virtual, and why
FOCUS: deep / shallow, what the focus moves to and when
NEVER: ______ (e.g. orbit, drone, dutch, zoom)`);
  process.exit(0);
}

// ---- shorthand to a sentence
const SIZES = [[/\b(ews|extreme wide)\b/, 'an extreme wide shot, the subject small in a large place'], [/\b(est|establishing)\b/, 'an establishing wide shot of the whole place'], [/\b(ws|wide)\b/, 'a wide shot of the whole scene'], [/\b(fs|full)\b/, 'a full shot, the whole subject in frame'], [/\b(mfs|medium full|cowboy)\b/, 'a medium full shot (a person from the knees up)'], [/\b(mcu|medium close)\b/, 'a medium close-up (a person from the chest up)'], [/\b(ms|medium|mid)\b/, 'a medium shot (a person from the waist up)'], [/\b(ecu|extreme close)\b/, 'an extreme close-up on one detail'], [/\b(bcu|big close)\b/, 'a big close-up, the face filling the frame'], [/\b(cu|close)\b/, 'a close-up (a face fills most of the frame)'], [/\b(ins|insert)\b/, 'an insert close-up of one detail'], [/\b(ots|over the shoulder|over-the-shoulder)\b/, 'an over-the-shoulder shot'], [/\b(pov)\b/, 'a point-of-view shot, seen through their eyes'], [/\b(2s|two shot|two-shot)\b/, 'a two-shot of both people']];
const ANG = [[/\b(worm|ground)\b/, 'from ground level looking up'], [/\blow\b/, 'from a low angle looking up'], [/\bhigh\b/, 'from a high angle looking down'], [/\b(top|overhead|bird)\b/, 'from straight above'], [/\b(dutch|tilted)\b/, 'with the horizon tilted'], [/\b(eye|level)\b/, 'at eye level'], [/\bprofile\b/, 'in profile']];
const MOV = [[/\b(still|static|locked|lock)\b/, 'The camera does not move.'], [/\bslow push\b|\bslow push in\b/, 'The camera pushes in slowly and steadily.'], [/\bpush\b|\bdolly in\b/, 'The camera pushes in.'], [/\bpull\b|\bdolly out\b/, 'The camera pulls back.'], [/\bpan left\b/, 'The camera pans left, staying in place.'], [/\bpan right\b/, 'The camera pans right, staying in place.'], [/\btilt up\b/, 'The camera tilts up.'], [/\btilt down\b/, 'The camera tilts down.'], [/\btrack left\b/, 'The camera slides sideways to the left.'], [/\btrack right\b/, 'The camera slides sideways to the right.'], [/\b(track|follow)\b/, 'The camera follows the subject at the same distance.'], [/\b(lead|leading)\b/, 'The camera moves backwards in front of the subject as they walk toward it.'], [/\b(orbit|arc)\b/, 'The camera arcs slowly around the subject.'], [/\bcrane up|pedestal up|rise\b/, 'The camera rises straight up.'], [/\bcrane down|pedestal down\b/, 'The camera lowers straight down.'], [/\bdolly zoom|vertigo\b/, 'The camera moves back while zooming in, so the background stretches behind a subject who stays the same size.'], [/\bsnap zoom|crash zoom\b/, 'A sudden fast zoom in.'], [/\bzoom in\b/, 'A slow zoom in.'], [/\bzoom out\b/, 'A slow zoom out.'], [/\b(handheld|hand-held)\b/, 'Handheld, with small natural sway, no shake.'], [/\bshaky\b/, 'Shaky handheld, reacting late.'], [/\b(drone)\b/, 'A smooth drone move.'], [/\bwhip\b/, 'A whip pan.']];
if (o.say) {
  const s = ' ' + String(o.say).toLowerCase().replace(/[,;]/g, ' ') + ' ';
  const size = (SIZES.find(([r]) => r.test(s)) || [0, 'a medium shot'])[1];
  const ang = (ANG.find(([r]) => r.test(s)) || [0, 'at eye level'])[1];
  const mm = s.match(/(\d{2,3})\s?mm/);
  const lens = mm ? (+mm[1] <= 24 ? `wide ${mm[1]}mm lens, slight stretch at the edges` : +mm[1] <= 40 ? `${mm[1]}mm lens, natural perspective` : +mm[1] <= 60 ? `${mm[1]}mm standard lens` : `${mm[1]}mm long lens, compressed background`) : '';
  const shallow = /\bshallow|soft background|bokeh\b/.test(s) ? 'shallow depth of field, background soft' : /\bdeep\b/.test(s) ? 'deep focus, everything sharp' : '';
  const mv = (MOV.find(([r]) => r.test(s)) || [0, 'The camera does not move.'])[1];
  const speed = /\bslow\b/.test(s) && !/slowly|slow/.test(mv) ? ' Slow and smooth.' : /\bfast\b/.test(s) ? ' Fast.' : '';
  const head = `${size[0].toUpperCase() + size.slice(1)}, ${ang}${lens ? ', ' + lens : ''}${shallow ? ', ' + shallow : ''}.`;
  console.log(`${head} ${mv}${speed} One continuous shot, no cuts, the camera moves only as described.`);
  process.exit(0);
}

// ---- check a board script
if (o.check) {
  const f = o.check;
  if (!fs.existsSync(f)) { console.error('No file ' + f); process.exit(1); }
  const shots = [];
  let cur = null;
  for (let line of fs.readFileSync(f, 'utf8').split(/\r?\n/)) {
    line = line.trim();
    if (!line || line.startsWith('#')) continue;
    if (/^\[/.test(line) || !cur || (/^SEE:/i.test(line) && cur.see)) shots.push(cur = { shot: '', see: '' });
    const m = line.match(/\bSHOT:\s*(.*?)(?=\b(?:SEE|HEAR|TEXT|SOUND|CUT):|$)/i); if (m) cur.shot = m[1].trim();
    const v = line.match(/\bSEE:\s*(.*?)(?=\b(?:SHOT|HEAR|TEXT|SOUND|CUT):|$)/i); if (v) cur.see = v[1].trim();
  }
  const n = shots.length, num = i => String(i + 1).padStart(2, '0');
  const SZ = [['ews', /\b(ews|extreme wide|establishing)\b/], ['ws', /\b(ws|wide)\b/], ['fs', /\b(fs|full)\b/], ['ms', /\b(ms|medium|mid|mcu|medium close)\b/], ['cu', /\b(cu|close|bcu)\b/], ['ecu', /\b(ecu|extreme close|ins|insert|macro)\b/]];
  const sizeOf = s => { const w = ' ' + s.toLowerCase().replace(/[,;]/g, ' ') + ' '; for (const [k, r] of [...SZ].sort((a, b) => (b[0] === 'ecu') - (a[0] === 'ecu') || (b[0] === 'ews') - (a[0] === 'ews'))) if (r.test(w)) return k; return ''; };
  const moveOf = s => { const w = ' ' + s.toLowerCase() + ' '; for (const [k, r] of [['push', /push|dolly in/], ['pull', /pull|dolly out/], ['pan-l', /pan left/], ['pan-r', /pan right/], ['pan', /\bpan\b/], ['tilt', /tilt/], ['track', /track|follow|lead/], ['orbit', /orbit|arc/], ['crane', /crane|pedestal|rise|jib/], ['drone', /drone/], ['zoom', /zoom/], ['hand', /handheld|shaky/], ['still', /still|static|lock/]]) if (r.test(w)) return k; return ''; };
  shots.forEach(s => { s.size = sizeOf(s.shot); s.move = moveOf(s.shot); s.dutch = /dutch|tilted/i.test(s.shot); s.low = /\blow\b|worm/i.test(s.shot); });
  const warn = [], note = [];
  const noShot = shots.filter(s => !s.shot).length;
  if (noShot) warn.push(`${noShot} of ${n} shots have no SHOT: line. Write size, angle and move for each.`);
  const first = shots.slice(0, 3).map(s => s.size);
  if (n > 5 && !first.some(s => ['ews', 'ws', 'fs'].includes(s)) && !shots.slice(0, 6).some(s => ['ews', 'ws'].includes(s.size))) warn.push('No wide shot in the first six shots: the viewer never learns where they are. Fine for a close hook, but show the place soon after.');
  shots.forEach((s, i) => {
    const p = shots[i - 1];
    if (p && s.size && s.size === p.size && (!s.move || s.move === 'still') && (!p.move || p.move === 'still')) warn.push(`Shots ${num(i - 1)} and ${num(i)}: same size (${s.size.toUpperCase()}) and both still. Change size by two steps, or the angle by 30 degrees, or it reads as a jump cut.`);
    if (p && ((p.move === 'push' && s.move === 'pull') || (p.move === 'pull' && s.move === 'push') || (p.move === 'pan-l' && s.move === 'pan-r') || (p.move === 'pan-r' && s.move === 'pan-l'))) warn.push(`Shots ${num(i - 1)} and ${num(i)}: the moves fight (${p.move} then ${s.move}). Cut from a move to a still, or keep the direction.`);
  });
  // a camera flying through or past repeated objects strobes: each one fills the lens for a frame
  shots.forEach((s, i) => { const t = (s.shot + ' ' + s.see).toLowerCase(); if (/\b(through|past|along|between|down the row|weav)/.test(t) && /\b(rings|hoops|columns|pillars|posts|poles|arches|gates|pylons|beams|rails|lamps|trees|windows|doors|frames|axe heads|fence)\b/.test(t) && !/\b(hold|held|locked|still|slow|static)\b/.test(t)) warn.push(`Shot ${num(i)}: the camera moves through or past repeated objects; at normal speed each fills the lens for one frame and strobes. Hold the camera and let the object move, or slow the move so each passes in 4 frames or more (write "hold" or "slow").`); });
  const moving = shots.filter(s => s.move && s.move !== 'still').length;
  if (n > 4 && moving / n > 0.7) warn.push(`${moving} of ${n} shots move. Keep the camera still unless there is a reason; a still shot makes the next move mean something.`);
  for (const k of ['orbit', 'drone']) { const c = shots.filter(s => s.move === k).length; if (c > 2) warn.push(`${c} ${k} shots. Use the big moves once or twice, at the moments that earn them.`); }
  const d = shots.filter(s => s.dutch).length; if (d > 1) warn.push(`${d} dutch angles. Tilt only at the one moment the world goes wrong.`);
  const z = shots.filter(s => s.move === 'zoom').length; if (n > 4 && z / n > 0.3) warn.push(`${z} zooms. Zooms flatten; a push in with a real or virtual dolly feels like moving into the scene.`);
  const sizes = {}; shots.forEach(s => s.size && (sizes[s.size] = (sizes[s.size] || 0) + 1));
  const used = Object.keys(sizes).length;
  if (n > 6 && used < 3) warn.push(`Only ${used} shot size${used === 1 ? '' : 's'} used. Use at least a wide, a medium and a close.`);
  const close = (sizes.cu || 0) + (sizes.ecu || 0);
  if (n > 6 && !close) warn.push('No close-up. The feeling lives in the face or a detail; give the peak a close shot.');
  // signature shots named with sig: <name>: unknown names refused, more than one big trick needs a reason (# signature: why)
  const raw = fs.readFileSync(f, 'utf8'), sigs = plannedShots(raw);
  for (const p of sigs.filter(x => !x.key)) warn.push(`Shot ${num(p.n - 1)}: no signature shot called "${p.name}". Use a name from node scripts/camera.mjs --shot list, or describe the move in plain words without sig:.`);
  const bigs = [...new Set(sigs.filter(x => x.key && SHOTS[x.key].big).map(x => x.key))];
  if (bigs.length > 1 && !/^#\s*signature:\s*\S/mi.test(raw)) warn.push(`${bigs.length} big signature shots planned (${bigs.join(', ')}). Keep one per video, or add a line "# signature: <why this film needs more>" (for a style built on the trick).`);
  if (sigs.some(x => x.key)) note.push(`Signature shots: ${sigs.filter(x => x.key).map(x => `${x.key} (shot ${num(x.n - 1)})`).join(', ')}. Recipes: node scripts/camera.mjs --shot ${[...new Set(sigs.filter(x => x.key).map(x => x.key))].join(',')}`);
  note.push(`Shots ${n}. Sizes: ${SZ.map(([k]) => sizes[k] ? `${k.toUpperCase()} ${sizes[k]}` : '').filter(Boolean).join(', ') || 'none written'}. Moving: ${moving}. Still: ${n - moving}.`);
  console.log(note.join('\n'));
  if (warn.length) { console.log('\nCamera checks:\n- ' + warn.join('\n- ')); process.exit(2); }
  console.log('Camera checks: no problems found.');
  process.exit(0);
}

console.log(`node scripts/camera.mjs --pick <feeling|job|list>
node scripts/camera.mjs --say "MCU, low, slow push in, 35mm"
node scripts/camera.mjs --check script.txt
node scripts/camera.mjs --card
node scripts/camera.mjs --shot <name|list>
node scripts/camera.mjs --shot dolly-zoom --from 24mm@2m --to 70mm`);
