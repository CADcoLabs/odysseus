// node tools/installed-copy.mjs : the new tools in a copy of the skill as the plugin host installs it.
// The host leaves out every file over 256 KiB (262144 bytes) and brings no node_modules, so three.js, the big data files
// and the big vendored pages are missing there. Each tool must still work, or stop with one plain line that says what is
// missing and how to get it (npm install three, the full repo from GitHub, or its own flag such as heart's --model),
// with no stack trace. Then three.js is put where "npm install three@0.170.0" puts it, and the same runs show the
// tools find it there. Prints ok/FAIL lines; exits 1 on any FAIL.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const LIMIT = 262144;
const repoSkill = fileURLToPath(new URL('../plugin/skills/odysseus', import.meta.url));
const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ody installed ')), skill = path.join(root, 'odysseus'), S = f => path.join(skill, 'scripts', f);
let left = 0;
fs.cpSync(repoSkill, skill, { recursive: true, filter: src => {
  const st = fs.statSync(src);
  if (st.isDirectory()) return path.basename(src) !== 'node_modules';
  if (st.size > LIMIT) { left++; return false }
  return true;
} });
for (const big of ['vendor/anidoodle/engine/vendor/three/three.module.js', 'data/land-50m.json', 'vendor/triptrail/marnet.json'])
  if (fs.existsSync(path.join(skill, big))) { console.log(`FAIL the copy still has ${big}`); process.exit(1) }
console.log(`installed copy at ${skill}: ${left} files over 256 KiB left out, no node_modules`);

const env = { ...process.env, ODYSSEUS_BRAIN: path.join(root, 'brain') };
delete env.STYLE_DEBUG;
const out = n => path.join(root, 'out', n);
const HINT = /npm install three|git clone https:\/\/github\.com\/shihaanhussain\/odysseus|--model </;
let bad = 0;
const exec = a => { const q = spawnSync(process.execPath, a, { cwd: root, env, encoding: 'utf8', timeout: 180000 }); return { code: q.status, so: q.stdout || '', se: q.stderr || '', t: (q.stdout || '') + (q.stderr || '') } };
// exit 0, or a non-zero exit whose error is one plain line naming the fix, with no stack trace
function check(name, a, { want = null } = {}) {
  const q = exec(a), stack = /\n\s+at /.test(q.t) || /^\s+at .*:\d+:\d+\)?$/m.test(q.t);
  const err = q.se.trim(), lines = err ? err.split('\n') : [], last = (err || q.so.trim()).split('\n').pop() || '';
  let ok, why = '';
  if (stack) { ok = false; why = 'stack trace' }
  else if (q.code === 0) { ok = !want || want.test(q.t); if (!ok) why = `exit 0 but no ${want}` }
  else if (q.code === null) { ok = false; why = 'timed out' }
  else { ok = lines.length <= 1 && HINT.test(last); if (!ok) why = lines.length > 1 ? 'more than one error line' : 'the line does not say how to get what is missing' }
  if (!ok) bad++;
  const said = q.code === 0 ? 'works' : 'refuses: ' + last.slice(0, 220);
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}: ${said}${ok ? '' : '\n     (' + why + ', exit ' + q.code + ')\n' + q.t.slice(-1200)}`);
  return q;
}

// inputs some tools need, made without the big files
const fx = path.join(root, 'in'); fs.mkdirSync(fx, { recursive: true });
const song = path.join(fx, 'song.wav'); {
  const n = 2 * 22050, b = Buffer.alloc(44 + n * 2); b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
  b.writeUInt32LE(22050, 24); b.writeUInt32LE(44100, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) b.writeInt16LE(Math.round(8000 * Math.sin(2 * Math.PI * 110 * i / 22050) * (i % 11025 < 800 ? 1 : 0.2)), 44 + i * 2);
  fs.writeFileSync(song, b);
}
const osmFx = path.join(fx, 'overpass.json'), osmDir = path.join(fx, 'osm place'); {
  const mx = 6371008.8 * Math.PI / 180, ll = (x, z) => [51.5 - z / mx, -0.12 + x / (mx * Math.cos(51.5 * Math.PI / 180))], els = []; let id = 0;
  const ids = [[-20, -20], [20, -20], [20, 20], [-20, 20]].map(([x, z]) => { const [lat, lon] = ll(x, z); els.push({ type: 'node', id: ++id, lat, lon }); return id });
  els.push({ type: 'way', id: 100, nodes: [...ids, ids[0]], tags: { building: 'yes', 'building:levels': '3' } });
  fs.writeFileSync(osmFx, JSON.stringify({ version: 0.6, generator: 'fixture', elements: els }));
}
{ const q = spawnSync(process.execPath, [S('osm.mjs'), 'fetch', '51.5,-0.12', '--m', '100', '--out', osmDir], { cwd: root, env: { ...env, ODYSSEUS_OSM_FIXTURE: osmFx }, encoding: 'utf8' }); if (q.status !== 0) { bad++; console.log('FAIL osm fetch (fixture): ' + (q.stdout + q.stderr).slice(-600)) } }
const features = path.join(fx, 'song.features.json'), battleJson = path.join(fx, 'battle.json'), airTrip = path.join(fx, 'air.geojson');
check('audioviz analyse', [S('audioviz.mjs'), 'analyse', song, '--fps', '24', '--out', features]);
check('battle example', [S('battle.mjs'), 'example', 'hk1941', '--out', battleJson]);
check('route line --by air', [S('route.mjs'), 'line', 'Piraeus:37.94,23.63 > Naples:40.84,14.27', '--by', 'air', '--out', airTrip]);
check('route line --by sea (needs marnet.json)', [S('route.mjs'), 'line', 'Piraeus:37.94,23.63 > Naples:40.84,14.27', '--by', 'sea', '--out', path.join(fx, 'sea.geojson')]);
const roomPlan = path.join(fx, 'plan.json'), cwDir = path.join(fx, 'cutaway');
check('room example', [S('room.mjs'), 'example', '--out', roomPlan]);
check('cutaway example', [S('cutaway.mjs'), 'example', 'heart-pump', '--out', cwDir]);

const mouthFx = path.join(fx, 'mouth.json'); fs.writeFileSync(mouthFx, JSON.stringify({ version: 1, seconds: 1, source: 'words', cues: [{ start: 0, end: 0.3, shape: 'X' }, { start: 0.3, end: 0.6, shape: 'D' }, { start: 0.6, end: 1, shape: 'X' }], loud: { fps: 60, values: Array.from({ length: 60 }, (_, i) => i > 17 && i < 36 ? 0.8 : 0) }, words: [{ word: 'ah', start: 0.3, end: 0.6 }] }));
const tiny = ['--seconds', '1', '--size', '64x64'];
const runs = p => [
  ['airliner', [S('airliner.mjs'), 'make', '--out', out(p + 'airliner'), ...tiny]],
  ['ascii', [S('ascii.mjs'), 'test']],
  ['audioviz', [S('audioviz.mjs'), 'make', features, '--out', out(p + 'audioviz'), '--size', '64x64']],
  ['battle', [S('battle.mjs'), 'make', battleJson, '--out', out(p + 'battle'), '--seconds', '5', '--size', '64x64', '--flat', 'yes']],
  ['blinkreveal', [S('blinkreveal.mjs'), 'make', '--text', 'HI', '--out', out(p + 'blink'), ...tiny]],
  ['clouds', [S('clouds.mjs'), 'make', '--out', out(p + 'clouds'), ...tiny]],
  ['cutaway', [S('cutaway.mjs'), 'make', path.join(cwDir, 'heart-pump.json'), '--out', out(p + 'cutaway'), '--seconds', '1', '--size', '640x360']],
  ['earthdata', [S('earthdata.mjs'), 'test']],
  ['foley', [S('foley.mjs'), 'list']],
  ['glacier', [S('glacier.mjs'), 'make', '--out', out(p + 'glacier'), ...tiny]],
  ['heart', [S('heart.mjs'), 'make', '--out', out(p + 'heart'), '--sound', 'no', ...tiny]],
  ['host3d', [S('host3d.mjs'), 'make', '--out', out(p + 'host3d'), '--size', '64x64']],
  ['kingdom', [S('kingdom.mjs'), 'make', '--out', out(p + 'kingdom'), ...tiny]],
  ['kit', [S('kit.mjs'), 'list']],
  ['llmatlas', [S('llmatlas.mjs'), 'make', '--out', out(p + 'llmatlas'), ...tiny]],
  ['losslands', [S('losslands.mjs'), 'list']],
  ['mie', [S('mie.mjs'), 'test']],
  ['mouth', [S('mouth.mjs'), 'test']],
  ['ocean', [S('ocean.mjs'), 'make', '--out', out(p + 'ocean'), '--ui', 'no', ...tiny]],
  ['planet', [S('planet.mjs'), 'make', 'earth', '--out', out(p + 'planet'), ...tiny]],
  ['room', [S('room.mjs'), 'make', roomPlan, '--out', out(p + 'room'), '--camera', 'orbit', ...tiny]],
  ['pathtrace wrap', [S('pathtrace.mjs'), 'wrap', path.join(out(p + 'clouds'), 'film.html'), '--samples', '4']],
  ['puppet', [S('puppet.mjs'), 'make', '--who', 'moss', '--mouth', mouthFx, '--out', out(p + 'puppet'), '--size', '64x64']],
  ['route', [S('route.mjs'), 'film', airTrip, '--out', out(p + 'route'), '--size', '64x64']],
  ['scale', [S('scale.mjs'), 'make', '--out', out(p + 'scale'), '--pick', 'earth,jupiter', '--size', '64x64']],
  ['scene', [S('scene.mjs'), 'wrap', 'koi', '--out', out(p + 'scene'), ...tiny]],
  ['sun', [S('sun.mjs'), 'test']],
  ['terrainviewer', [S('terrainviewer.mjs'), 'make', '--out', out(p + 'terrainviewer'), ...tiny]],
  ['worldcheck presets', [S('worldcheck.mjs'), 'presets']],
  ['tidepool', [S('tidepool.mjs'), 'make', '--out', out(p + 'tidepool'), ...tiny]],
  ['typewriter', [S('typewriter.mjs'), 'make', 'HI', '--out', out(p + 'typewriter'), '--sound', 'no', '--size', '64x64']],
  ['yarn', [S('yarn.mjs'), 'make', '--out', out(p + 'yarn'), ...tiny]],
  ['yarn --interactive yes', [S('yarn.mjs'), 'make', '--out', out(p + 'yarnlive'), '--interactive', 'yes', '--size', '64x64']],
  ['osm voxel', [S('osm.mjs'), 'voxel', osmDir, '--size', '2']],
  ['osm flyover', [S('osm.mjs'), 'flyover', osmDir, '--out', out(p + 'flyover'), ...tiny]],
  ['terrain rivers', [S('terrain.mjs'), 'rivers', '--size', '16', '--years', '1e4', '--dt', '2000', '--out', out(p + 'rivers')]],
];

console.log('\n-- as installed: no three.js, no big files');
const first = {};
for (const [n, a] of runs('a-')) first[n] = check(n, a);
// the plain lines say what they should
const said = n => first[n] ? first[n].t : '';
for (const [n, re] of [['ocean', /npm install three@0\.170\.0/], ['route', /land-110m|1:110m/], ['yarn --interactive yes', /npm install three|ambience/]]) {
  const ok = re.test(said(n)); if (!ok) bad++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${n} says ${re}`);
}

// three.js where npm install puts it; the other big files stay missing
const nm = path.join(skill, 'node_modules', 'three', 'build'); fs.mkdirSync(nm, { recursive: true });
fs.copyFileSync(path.join(repoSkill, 'vendor', 'anidoodle', 'engine', 'vendor', 'three', 'three.module.js'), path.join(nm, 'three.module.js'));
console.log('\n-- with three.js in node_modules (after npm install three@0.170.0)');
const second = {};
for (const [n, a] of runs('b-')) second[n] = check(n, a);
const pages = d => fs.readdirSync(d, { recursive: true }).filter(f => /\.(html|js|mjs)$/.test(f)).map(f => fs.readFileSync(path.join(d, f), 'utf8')).join('').replace(/\\\//g, '/');
for (const [n, d] of [['audioviz', 'audioviz'], ['battle', 'battle'], ['ocean', 'ocean'], ['planet', 'planet'], ['room', 'room'], ['terrainviewer', 'terrainviewer'], ['yarn', 'yarn'], ['osm flyover', 'flyover']]) {
  const ok = !!second[n] && second[n].code === 0 && /node_modules\/three\/build\/three\.module\.js/.test(pages(out('b-' + d)));
  if (!ok) bad++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${n} loads three.js from node_modules${ok ? '' : ` (exit ${second[n] && second[n].code}: ${second[n] ? second[n].t.trim().split('\n').pop().slice(0, 200) : 'not run'})`}`);
}
{ const ok = /ambience[^\n]*not in this copy/.test(second['yarn --interactive yes'].t); if (!ok) bad++; console.log(`${ok ? 'ok  ' : 'FAIL'} yarn --interactive yes says the ambience is missing`) }
const glb = path.join(repoSkill, 'vendor', 'cardia-survey', 'assets', 'heart.glb');
if (fs.existsSync(glb)) check('heart --model <own.glb> (the escape hatch)', [S('heart.mjs'), 'make', '--out', out('b-heart-own'), '--sound', 'no', '--model', glb, ...tiny], { want: /wrote/ });

fs.rmSync(root, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 });
console.log(bad ? `\ninstalled copy: ${bad} failed` : '\ninstalled copy: all passed'); process.exit(bad ? 1 : 0);
