#!/usr/bin/env node
// Physics, measured where physics applies: optical flow (OpenCV, free and local) over every clip gives two signals an eye catches
// late on a dailies sheet. Melting: a surface that stretches or squeezes unevenly between two frames (the flow field's divergence
// spikes inside the picture, not at a cut). Pop-ins: pixels that change a lot while nothing moved there (a tool or a mark that
// appears from nowhere). Both are judged against the clip's own normal, so a steady zoom or a walking shot passes.
//   node scripts/physics.mjs clip.mp4|folder [--project <folder>] [--world camera|drawn] [--py <python>] [--fps 8] [--width 320]
//                           [--melt 3] [--pop 3] [--out file.json]
//       exit 2 on a pop-in over 4% of the frame; smaller unexplained changes and the worst stretching are pointed at with their times;
//       exit 1 when OpenCV is not installed (prints the install command, installs nothing).
// What is physics depends on what is being made: a wavy wall is a fault in a photoreal clip and the style in a painted or morphing
// one, a thing appearing on a cut is a cutout animation working. So the check judges only a world meant to behave like a camera's:
// --world camera, or --project whose project.json pipeline is ai, talk, film or footage, or whose Look line says photoreal, live
// action, footage or a video model, and does not name a drawn style. Anything else prints "not judged" and exits 0.
// Floating and a tool that never touches the surface are not measured here: no free model does that honestly yet. The dailies
// sheet stands for those. --melt and --pop are how many times the clip's own median a frame may spike (default 3).
import './oops.js';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const argv = process.argv.slice(2), o = {}, pos = [];
for (let i = 0; i < argv.length; i++) if (argv[i].startsWith('--')) o[argv[i].slice(2)] = argv[i + 1] === undefined || argv[i + 1].startsWith('--') ? true : argv[++i]; else pos.push(argv[i]);
const [target] = pos; if (!target || !fs.existsSync(target)) { console.log('node scripts/physics.mjs clip.mp4|folder [--project folder] [--world camera|drawn] [--py python] [--fps 8] [--melt 3] [--pop 3]'); process.exit(1); }

// does physics apply to this world?
const DRAWN = /\b(drawn|drawing|cutouts?|stick[- ]figure|claymation|clay|pixel|painted|painting|animation|animated|cartoon|cel|flat|collage|sketch|ink|woodblock|print|diagram|motion graphics|kinetic|3d toon|low[- ]poly|stop[- ]motion|puppet)\b/i;
const CAMERA = /\b(photoreal(istic)?|realistic|live[- ]action|footage|filmed|video model|camera|phone|handheld|documentary|cinematic|film look)\b/i;
let world = o.world && o.world !== true ? String(o.world) : null, why = world ? `--world ${world}` : '';
if (!world && o.project && o.project !== true) {
  const d = String(o.project), read = f => { try { return fs.readFileSync(path.join(d, f), 'utf8'); } catch { return ''; } };
  let pipeline = ''; try { pipeline = JSON.parse(read('project.json')).pipeline || ''; } catch { }
  const look = (read('brief.md').match(/^\**Look:?\**:?\s*(.+)$/mi) || [])[1] || '';
  if (['ai', 'talk', 'film', 'footage'].includes(pipeline)) { world = 'camera'; why = `pipeline ${pipeline}`; }
  else if (CAMERA.test(look) && !DRAWN.test(look)) { world = 'camera'; why = 'the Look line: ' + look.slice(0, 60); }
  else if (DRAWN.test(look) || pipeline) { world = 'drawn'; why = pipeline ? `pipeline ${pipeline}` : 'the Look line: ' + look.slice(0, 60); }
}
if (!world) { world = 'camera'; why = 'no project or Look line given, so judged as a camera\'s world'; }
if (world !== 'camera') { console.log(`Physics: not judged, this style's motion is its own (${why}). The dailies sheet stands.`); process.exit(0); }

const py = (o.py && o.py !== true && String(o.py)) || process.env.ODYSSEUS_PY || 'python3';
const probe = spawnSync(py, ['-c', 'import cv2, numpy; print("ok")'], { encoding: 'utf8' });
if (probe.error || probe.status || !/ok/.test(probe.stdout)) { console.error(`OpenCV is not installed for ${py}. Free and local: ${py} -m pip install opencv-python-headless numpy\nAsk the maker before installing anything; --py names another Python, or set ODYSSEUS_PY.`); process.exit(1); }

const HELPER = `
import sys, json, cv2, numpy as np
path, fps, width = sys.argv[1], float(sys.argv[2]), int(sys.argv[3])
cap = cv2.VideoCapture(path); src = cap.get(cv2.CAP_PROP_FPS) or 25; n = int(cap.get(cv2.CAP_PROP_FRAME_COUNT) or 0)
step = max(1, int(round(src / fps))); prev = None; lastmoving = None; rows = []; i = 0
while True:
    ok = cap.grab()
    if not ok: break
    if i % step == 0:
        ok, f = cap.retrieve()
        if not ok: break
        h0, w0 = f.shape[:2]; g = cv2.cvtColor(cv2.resize(f, (width, int(h0 * width / w0))), cv2.COLOR_BGR2GRAY)
        if prev is not None:
            diff = cv2.absdiff(g, prev).astype(np.float32); md = float(diff.mean())
            cut = md > 45  # a hard cut, not physics
            dissolve = (not cut) and md > 6 and float((diff > 10).mean()) > 0.6  # the whole picture fading: an edit, not physics
            flow = cv2.calcOpticalFlowFarneback(prev, g, None, 0.5, 3, 15, 3, 5, 1.2, 0)
            mag = np.hypot(flow[..., 0], flow[..., 1]); motion = float(mag.mean())
            fast = motion > 6  # a whip or a shove: the flow cannot be trusted at this speed on a small frame
            fx, fy = cv2.GaussianBlur(flow[..., 0], (0, 0), 3), cv2.GaussianBlur(flow[..., 1], (0, 0), 3)
            exx, exy1 = np.gradient(fx, axis=1), np.gradient(fx, axis=0); eyx, eyy = np.gradient(fy, axis=1), np.gradient(fy, axis=0)
            shear = exy1 + eyx  # symmetric strain only: a rotation (antisymmetric) is rigid and passes
            strain = np.sqrt((exx - np.median(exx)) ** 2 + (eyy - np.median(eyy)) ** 2 + 0.5 * (shear - np.median(shear)) ** 2)  # a steady zoom is uniform: taken out
            strain = cv2.medianBlur(np.clip(strain * 64, 0, 255).astype(np.uint8), 7).astype(np.float32) / 64  # thin lines at object edges go, area-wide warping stays
            # the quiet part of the frame: away from the hand, the tool, the person. An arm bends and mud spreads under a knife; a wall
            # or a dresser far from them has no business warping or changing, so both signals are judged there only.
            medmag = float(np.median(mag)); moving = (mag > max(3.0, 2.5 * medmag)).astype(np.uint8)
            moving = cv2.dilate(moving, np.ones((31, 31), np.uint8)); m = 8  # the frame edge is where new picture enters, not a melt
            both = np.maximum(moving, lastmoving) if lastmoving is not None else moving  # where the tool was a frame ago still counts: the patch it just left changes
            quiet = (both[m:-m, m:-m] == 0); qfrac = float(quiet.mean())
            melt = float(np.percentile(strain[m:-m, m:-m][quiet], 99)) if qfrac > 0.15 else 0.0
            # a pop-in is a change the flow cannot explain: warp the last frame by the flow and look at what is left over. Real motion
            # (a hand, a pan) leaves little; a thing that appeared from nowhere leaves itself. Judged away from where the tool was a frame ago.
            hh, ww = g.shape; ys, xs = np.mgrid[0:hh, 0:ww].astype(np.float32)
            warped = cv2.remap(prev, xs + flow[..., 0], ys + flow[..., 1], cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
            left = cv2.absdiff(g, warped).astype(np.float32)
            wasquiet = (lastmoving[m:-m, m:-m] == 0) if lastmoving is not None else np.ones_like(quiet)
            mask = ((left[m:-m, m:-m] > 40) & wasquiet).astype(np.uint8)
            mask = cv2.morphologyEx(mask, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))  # thin occlusion edges go, a patch stays
            n_, _, stats, _ = cv2.connectedComponentsWithStats(mask, 8)
            pop = float(stats[1:, cv2.CC_STAT_AREA].max() / mask.size) if n_ > 1 else 0.0  # the biggest such blob: a thing, not flicker
            lastmoving = moving
            rows.append({'t': round(i / src, 2), 'melt': round(melt, 4), 'pop': round(pop, 4), 'cut': cut, 'dissolve': dissolve, 'fast': fast, 'motion': round(motion, 3), 'quiet': round(qfrac, 2)})
        prev = g
    i += 1
print(json.dumps({'fps': src, 'frames': n, 'rows': rows}))
`;
const clips = fs.statSync(target).isDirectory() ? fs.readdirSync(target).filter(f => /\.(mp4|mov|mkv|webm)$/i.test(f)).sort().map(f => path.join(target, f)) : [target];
const meltK = +(o.melt || 3), popK = +(o.pop || 3), fmt = t => `${Math.floor(t / 60)}:${String(t % 60 < 10 ? '0' : '')}${(t % 60).toFixed(1)}`;
const res = [], bad = [];
for (const c of clips) {
  const r = spawnSync(py, ['-c', HELPER, c, String(o.fps || 8), String(o.width || 320)], { encoding: 'utf8', maxBuffer: 1 << 28 });
  if (r.status || !r.stdout.trim()) { console.error(`${path.basename(c)}: ${(r.stderr || '').trim().split('\n').pop()}`); process.exit(1); }
  const J = JSON.parse(r.stdout), rows = J.rows.filter(x => !x.cut && !x.dissolve && !x.fast);
  const med = a => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : 0; };
  const mMed = Math.max(med(rows.map(x => x.melt)), 0.03), pMed = Math.max(med(rows.map(x => x.pop)), 0.001); // floors: a still clip has no normal to compare with
  // melt is pointed at, never refused: hair and a face moving slowly stretch the flow as much as a wall reshaping does (checked on three
  // real reels). A pop-in is refused only when the unexplained patch is big (over 4% of the frame: a thing, not a flow slip; real reels
  // with no pop-in stayed under 3.5%); smaller ones are pointed at, as the first places to look on the dailies sheet.
  const melts = rows.filter(x => x.melt > meltK * mMed && x.melt > 0.12).sort((a, b) => b.melt - a.melt).slice(0, 3);
  const pops = rows.filter(x => x.pop > 0.04), small = rows.filter(x => x.pop <= 0.04 && x.pop > popK * pMed && x.pop > 0.01).sort((a, b) => b.pop - a.pop).slice(0, 3);
  const skipped = { dissolves: J.rows.filter(x => x.dissolve).map(x => x.t), fast: J.rows.filter(x => x.fast).map(x => x.t) };
  const one = { clip: path.basename(c), frames: J.rows.length, cuts: J.rows.filter(x => x.cut).length, ...skipped, meltMedian: +mMed.toFixed(4), popMedian: +pMed.toFixed(4), melts: melts.map(x => ({ t: x.t, melt: x.melt })), pops: pops.map(x => ({ t: x.t, pop: x.pop })), look: small.map(x => ({ t: x.t, pop: x.pop })) };
  res.push(one);
  if (skipped.dissolves.length) console.log(`note ${one.clip}: a dissolve at ${fmt(skipped.dissolves[0])}${skipped.dissolves.length > 1 ? ' and ' + (skipped.dissolves.length - 1) + ' more' : ''}: not physics, but the edit is hard cuts only`);
  if (skipped.fast.length) console.log(`note ${one.clip}: ${skipped.fast.length} frames too fast to judge (${fmt(skipped.fast[0])}${skipped.fast.length > 1 ? '…' : ''}): the dailies sheet stands there`);
  if (melts.length) console.log(`look ${one.clip}: the quiet part of the frame stretches most at ${melts.map(x => fmt(x.t)).join(', ')} (${(melts[0].melt / mMed).toFixed(1)}x this clip's normal): check those frames first for melting or warping`);
  if (small.length) console.log(`look ${one.clip}: something changed that the motion does not explain at ${small.map(x => fmt(x.t)).join(', ')} (up to ${(small[0].pop * 100).toFixed(1)}% of the frame): check those for a pop-in, a vanish or a surface changing on its own`);
  for (const x of pops) bad.push(`${one.clip} ${fmt(x.t)}: ${(x.pop * 100).toFixed(1)}% of the picture appeared or vanished with no motion to explain it, away from any tool or hand: a pop-in`);
}
for (const b of bad) console.log('REFUSED ' + b);
const out = o.out && o.out !== true ? String(o.out) : (clips.length > 1 || fs.statSync(target).isDirectory() ? path.join(target, 'physics.json') : target + '.physics.json');
fs.writeFileSync(out, JSON.stringify({ world, why, meltK, popK, clips: res, ran: new Date().toISOString() }, null, 1));
console.log(`Physics: ${clips.length} clips judged as a camera's world (${why}), ${bad.length ? bad.length + ' refused' : 'no melt and no pop-in found'}; floating and fake contact stay on the dailies sheet. Written: ${out}`);
process.exit(bad.length ? 2 : 0);
