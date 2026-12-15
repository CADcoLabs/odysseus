import './oops.js'; // plain-English errors
// Free interface sounds made in code: clicks, toggles, errors, chimes, whooshes. 28 cues, no sound files, nothing to clear.
// Each cue is rendered offline to a WAV in the headless browser Odysseus already drives (an OfflineAudioContext, no speakers),
// one cue at a time or a whole effects track for mix.mjs --sfx. Fits screen recordings, app demos, UI explainers, captions popping in.
//   node scripts/foley.mjs list
//       the cues, one line each: what it sounds like and what it fits
//   node scripts/foley.mjs make <cue> --out cue.wav [--seed 1] [--pitch 0] [--gain 0]
//       one cue to a 44.1 kHz stereo WAV, peak about -1 dBFS before --gain (dB). --pitch is in semitones. The same seed gives the same file.
//   node scripts/foley.mjs track --at "1.20=tap,3.05=success,4.00=whoosh" [--seconds 6] --out effects.wav [--seed 1] [--gain 0] [--plan]
//   node scripts/foley.mjs track --spots spots.json [--seconds 6] --out effects.wav [--plan]
//       one WAV with each cue's hit placed on its time, ready for: node scripts/mix.mjs --voice voice.wav --sfx effects.wav mix.wav
//       --spots reads a sounddesign.mjs spotting sheet and takes the hits whose words name a cue (a click, a whoosh, a success...).
//       A cue that comes back is pitched, levelled and seeded a little differently each time, so sounddesign's sameness check
//       (one sample repeated unchanged no more than 3 times) passes. --plan prints the placements without rendering.
//   node scripts/foley.mjs test
//       self-test: the cue list, the refusals, and (when a browser is found) a render and a two-cue track measured for timing.
// How it renders: vendor/foley/foley.js is loaded unchanged into a blank headless page; its own toWav() renders offline.
// Its noise and reverb use Math.random, so Math.random is swapped for a seeded one for the length of each render.
// Built from: eakbulut/foley (MIT), bundled at vendor/foley
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url)), ENGINE = path.join(here, '..', 'vendor', 'foley', 'foley.js');
const SR = 44100;
const die = m => { console.error(m); process.exit(1); };

// the cues, read from foley.js itself
const src = () => fs.readFileSync(ENGINE, 'utf8');
export function readCues(text = src()) {
  const out = {}; for (const m of text.matchAll(/^\s+(\w+):\s*\{\s*cat:\s*"(\w+)",\s*key:\s*"[^"]*",\s*ds:\s*"([^"]*)"/gm)) out[m[1]] = { family: m[2], ds: m[3] };
  return out;
}
const version = () => (/version = "([^"]+)"/.exec(src()) || [])[1] || '?';
// what each sounds like and what it fits, in plain words
const PLAIN = {
  tick: ['a tiny dry grain', 'the pointer crossing list items, focus moving'],
  hover: ['a faint rising breath', 'hovering a button'],
  glide: ['a longer soft upward sweep', 'hovering a big card or panel'],
  pop: ['a bubble popping', 'a badge, tooltip or like appearing'],
  press: ['a weighted low click', 'a button pressed down'],
  release: ['a lighter, higher click', 'a button let go'],
  tap: ['a neutral single click', 'any click or tap'],
  thock: ['a deep keyboard key', 'typing'],
  on: ['two notes stepping up', 'a switch turned on'],
  off: ['two notes stepping down', 'a switch turned off'],
  switch: ['a hard snap', 'changing mode or tab'],
  latch: ['a low clunk', 'something locking or docking into place'],
  success: ['three notes lifting, major', 'saved, sent, done'],
  error: ['two flat buzzes', 'failed, wrong input'],
  warning: ['the same note twice', 'caution, check this'],
  denied: ['a dull thud', 'not allowed, at the limit'],
  chime: ['a struck bell bar', 'a notification'],
  ping: ['one bright ringing note', 'a new message or a mention'],
  bell: ['a rounder, further bell', 'a reminder, a gentle alert'],
  bubble: ['a rising blip', 'a chat message arriving'],
  swoosh: ['air sweeping up', 'a panel sliding in, something opening'],
  whoosh: ['air sweeping down', 'a slide out, a transition, a fast camera move'],
  drop: ['a falling note, then a soft landing', 'something set down or dismissed'],
  rise: ['a lift with a hiss on top', 'lift-off, an upload, a level up'],
  loading: ['three patient rising ticks', 'loading, waiting'],
  ready: ['a warm two-note chord', 'ready, connected'],
  complete: ['a rising arpeggio, then a shimmer', 'a task finished'],
  sparkle: ['a handful of glitter', 'magic, a reward, a celebration'],
};
// words in a spotting sheet that name a cue (bare "on" and "off" are too common to count)
const ALIAS = {
  click: 'tap', clicks: 'tap', clicking: 'tap', clicked: 'tap', tap: 'tap', taps: 'tap',
  type: 'thock', types: 'thock', typing: 'thock', typed: 'thock', keystroke: 'thock', keystrokes: 'thock', keyboard: 'thock',
  hover: 'hover', hovers: 'hover', tick: 'tick', pop: 'pop', pops: 'pop', press: 'press', presses: 'press', pressed: 'press',
  toggle: 'switch', switch: 'switch', snap: 'switch', lock: 'latch', locks: 'latch', latch: 'latch', dock: 'latch', docks: 'latch',
  success: 'success', saved: 'success', sent: 'success', done: 'success', confirm: 'success', confirmed: 'success', correct: 'success',
  error: 'error', errors: 'error', fail: 'error', fails: 'error', failed: 'error', wrong: 'error', invalid: 'error',
  warning: 'warning', warn: 'warning', caution: 'warning', denied: 'denied', blocked: 'denied', locked: 'denied', nope: 'denied',
  chime: 'chime', ding: 'chime', notification: 'chime', notify: 'chime', ping: 'ping', mention: 'ping', bell: 'bell', reminder: 'bell',
  bubble: 'bubble', message: 'bubble', chat: 'bubble',
  swoosh: 'swoosh', swish: 'swoosh', whoosh: 'whoosh', whip: 'whoosh', zip: 'whoosh',
  drop: 'drop', drops: 'drop', dismiss: 'drop', dismissed: 'drop', rise: 'rise', rises: 'rise', lift: 'rise', upload: 'rise', uploads: 'rise',
  loading: 'loading', spinner: 'loading', ready: 'ready', connected: 'ready', complete: 'complete', completed: 'complete', finished: 'complete',
  sparkle: 'sparkle', sparkles: 'sparkle', glitter: 'sparkle', magic: 'sparkle', reward: 'sparkle', glide: 'glide', release: 'release',
};
const PHRASE = [[/\b(toggle[sd]?|switch(es|ed)?|turn(s|ed)?) on\b/i, 'on'], [/\b(toggle[sd]?|switch(es|ed)?|turn(s|ed)?) off\b/i, 'off']];
export function cueFor(text) {
  for (const [re, c] of PHRASE) if (re.test(text)) return c;
  for (const w of String(text).toLowerCase().match(/[a-z]+/g) || []) if (ALIAS[w]) return ALIAS[w];
  return null;
}

// flags
function parse(list, allowed, bools = []) {
  const o = { _: [] };
  for (let i = 0; i < list.length; i++) {
    const a = list[i];
    if (!a.startsWith('--')) { o._.push(a); continue; }
    const k = a.slice(2);
    if (!allowed.includes(k) && !bools.includes(k)) die(`Unknown flag --${k}. This command takes: ${[...allowed, ...bools].map(x => '--' + x).join(', ')}.`);
    if (bools.includes(k)) { o[k] = true; continue; }
    if (list[i + 1] === undefined || list[i + 1].startsWith('--')) die(`--${k} needs a value.`);
    o[k] = list[++i];
  }
  return o;
}
const num = (o, k, def, lo, hi, unit) => {
  if (o[k] === undefined) return def;
  const n = Number(o[k]); if (!isFinite(n) || o[k] === '') die(`--${k} must be a number${unit ? ' of ' + unit : ''}, not "${o[k]}".`);
  if (n < lo || n > hi) die(`--${k} ${n} is out of range: use ${lo} to ${hi}${unit ? ' ' + unit : ''}.`);
  return n;
};
const known = (cues, name) => { if (!cues[name]) die(`There is no cue called "${name}". Run node scripts/foley.mjs list for the ${Object.keys(cues).length} cues.`); return name; };

// a small fixed sequence per repeat: the first time is plain, later times move pitch, level and seed
function mulberry(s) { s >>>= 0; return () => { s |= 0; s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function vary(cue, k, seed, pitch, gain) {
  if (!k) return { pitch, gain, seed };
  const r = mulberry(seed * 7919 + k * 104729 + cue.length), sign = k % 2 ? 1 : -1;
  return { pitch: +(pitch + sign * (0.25 + r() * 0.4)).toFixed(2), gain: +(gain - r() * 2.5).toFixed(1), seed: seed + k };
}
export function plan(hits, seed = 1, pitch = 0, gain = 0) {
  const seen = {};
  return hits.slice().sort((a, b) => a.t - b.t).map(h => { const k = seen[h.cue] = (seen[h.cue] ?? -1) + 1; return { ...h, ...vary(h.cue, k, seed, pitch, gain) }; });
}

// WAV in and out (16-bit stereo, as foley.js writes it)
function readWav(buf) {
  let o = 12, data = null, ch = 2;
  while (o + 8 <= buf.length) { const id = buf.toString('ascii', o, o + 4), n = buf.readUInt32LE(o + 4); if (id === 'fmt ') ch = buf.readUInt16LE(o + 10); if (id === 'data') { data = buf.subarray(o + 8, o + 8 + n); break; } o += 8 + n + (n & 1); }
  if (!data) throw Error('the browser sent back a sound file with no sound in it');
  const n = Math.floor(data.length / (2 * ch)), L = new Float32Array(n), R = new Float32Array(n);
  for (let i = 0; i < n; i++) { L[i] = data.readInt16LE(i * 2 * ch) / 32767; R[i] = data.readInt16LE(i * 2 * ch + (ch > 1 ? 2 : 0)) / 32767; }
  return { L, R };
}
function writeWav(file, L, R) {
  const n = L.length, b = Buffer.alloc(44 + n * 4);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n * 4, 4); b.write('WAVE', 8); b.write('fmt ', 12); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(2, 22);
  b.writeUInt32LE(SR, 24); b.writeUInt32LE(SR * 4, 28); b.writeUInt16LE(4, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 4, 40);
  for (let i = 0; i < n; i++) { b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, L[i])) * 32767), 44 + i * 4); b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, R[i])) * 32767), 46 + i * 4); }
  fs.mkdirSync(path.dirname(path.resolve(file)), { recursive: true }); fs.writeFileSync(file, b);
}
const peakOf = (L, R) => { let p = 0; for (let i = 0; i < L.length; i++) p = Math.max(p, Math.abs(L[i]), Math.abs(R[i])); return p; };

// the renderer: one headless page, foley.js loaded as a module, Math.random seeded per render
async function engine() {
  const { findBrowser, openPage } = await import('./browser.mjs');
  if (!findBrowser()) die('No browser found to render the sounds. It needs Chrome, Edge or Chromium: set CHROME to its path, or run: npx playwright install chromium');
  const page = await openPage('about:blank', 64, 64);
  try {
    await page.run(`(async () => { const s = ${JSON.stringify(src())};
      window.F = await import(URL.createObjectURL(new Blob([s], { type: 'text/javascript' })));
      const m = s => { s >>>= 0; return () => { s |= 0; s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
      window.R = async (name, seed, pitch) => { const keep = Math.random; Math.random = m(seed);
        try { F.set({ transpose: pitch }); const u = new Uint8Array(await (await F.toWav(name)).arrayBuffer()); let b = ''; for (let i = 0; i < u.length; i += 0x8000) b += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(b); }
        finally { Math.random = keep; F.set({ transpose: 0 }); } };
      return 1; })()`);
  } catch (e) { await page.close(); throw e; }
  const cache = new Map();
  return {
    render: async (cue, seed, pitch) => { const k = `${cue}|${seed}|${pitch}`; if (!cache.has(k)) cache.set(k, readWav(Buffer.from(await page.run(`R(${JSON.stringify(cue)}, ${seed}, ${pitch})`), 'base64'))); return cache.get(k); },
    close: () => page.close(),
  };
}
const dbGain = db => Math.pow(10, db / 20);
const onsetOf = (L, R) => { for (let i = 0; i < L.length; i++) if (Math.max(Math.abs(L[i]), Math.abs(R[i])) > 0.05) return i; return 0; };

async function make(list) {
  const o = parse(list, ['out', 'seed', 'pitch', 'gain']), cues = readCues();
  const cue = o._[0]; if (!cue) die('Name a cue: node scripts/foley.mjs make tap --out tap.wav (list shows them all).');
  known(cues, cue);
  if (!o.out) die('Say where to write it: --out cue.wav');
  const seed = Math.round(num(o, 'seed', 1, 1, 1e9)), pitch = num(o, 'pitch', 0, -24, 24, 'semitones'), gain = num(o, 'gain', 0, -60, 12, 'dB');
  const e = await engine();
  try { const { L, R } = await e.render(cue, seed, pitch), g = dbGain(gain); writeWav(o.out, L.map(v => v * g), R.map(v => v * g)); console.log(`wrote ${o.out}: ${cue}, ${(L.length / SR).toFixed(2)} s, peak ${(20 * Math.log10(peakOf(L, R) * g)).toFixed(1)} dBFS, seed ${seed}, pitch ${pitch}`); }
  finally { await e.close(); }
}

async function track(list) {
  const o = parse(list, ['at', 'spots', 'seconds', 'out', 'seed', 'pitch', 'gain'], ['plan']), cues = readCues();
  if (!o.at && !o.spots) die('Give the hits: --at "1.20=tap,3.05=success" or --spots spots.json');
  if (!o.out) die('Say where to write it: --out effects.wav');
  const hits = [], skipped = [];
  if (o.at) for (const part of o.at.split(',').map(s => s.trim()).filter(Boolean)) {
    const m = /^(\d+(?:\.\d+)?)\s*=\s*([A-Za-z]+)$/.exec(part);
    if (!m) die(`Cannot read the hit "${part}": write time=cue in seconds, like 1.20=tap.`);
    hits.push({ t: +m[1], cue: known(cues, m[2].toLowerCase()), why: 'from --at' });
  }
  if (o.spots) {
    if (!fs.existsSync(o.spots)) die('File not found: ' + path.resolve(o.spots));
    const J = JSON.parse(fs.readFileSync(o.spots, 'utf8')), spots = Array.isArray(J) ? J : J.spots || [];
    for (const s of spots) { const words = [s.what, s.name, s.cue].filter(Boolean).join(' '), c = cueFor(words); if (c && cues[c] && isFinite(+s.t)) hits.push({ t: +s.t, cue: c, why: words }); else skipped.push(s); }
  }
  if (!hits.length) die('No hit names a cue' + (skipped.length ? ` (${skipped.length} spots read, none says click, whoosh, success, error...)` : '') + '. Run node scripts/foley.mjs list for the cue words.');
  const last = Math.max(...hits.map(h => h.t)), seconds = num(o, 'seconds', +(last + 1.5).toFixed(2), 0.1, 3600, 'seconds');
  const late = hits.find(h => h.t >= seconds); if (late) die(`The hit at ${late.t} s (${late.cue}) is after the end of the track (${seconds} s). Make --seconds longer or move the hit.`);
  const P = plan(hits, Math.round(num(o, 'seed', 1, 1, 1e9)), num(o, 'pitch', 0, -24, 24, 'semitones'), num(o, 'gain', 0, -60, 12, 'dB'));
  for (const h of P) console.log(`  ${h.t.toFixed(2)} s  ${h.cue.padEnd(9)} pitch ${(h.pitch >= 0 ? '+' : '') + h.pitch.toFixed(2)}  level ${(h.gain >= 0 ? '+' : '') + h.gain.toFixed(1)} dB  seed ${h.seed}`);
  if (skipped.length) console.log(`skipped ${skipped.length} (no cue in their words): ` + skipped.slice(0, 8).map(s => `${(+s.t || 0).toFixed(2)} s "${String(s.what || s.name || '').slice(0, 40)}"`).join(', ') + (skipped.length > 8 ? ' ...' : ''));
  if (o.plan) { console.log(`plan only: ${P.length} hits in ${seconds} s, nothing rendered`); return; }
  const n = Math.ceil(seconds * SR), L = new Float32Array(n), R = new Float32Array(n), e = await engine();
  try {
    for (const h of P) {
      const s = await e.render(h.cue, h.seed, h.pitch), g = dbGain(h.gain), at = Math.round(h.t * SR) - onsetOf(s.L, s.R);
      for (let i = Math.max(0, -at); i < s.L.length && at + i < n; i++) { L[at + i] += s.L[i] * g; R[at + i] += s.R[i] * g; }
    }
  } finally { await e.close(); }
  let p = peakOf(L, R), note = '';
  if (p > 0.95) { const k = 0.891 / p; for (let i = 0; i < n; i++) { L[i] *= k; R[i] *= k; } note = ` (overlapping hits were turned down ${(-20 * Math.log10(k)).toFixed(1)} dB so nothing clips)`; p = 0.891; }
  writeWav(o.out, L, R);
  console.log(`wrote ${o.out}: ${seconds} s, ${P.length} hits, peak ${(20 * Math.log10(p)).toFixed(1)} dBFS${note}\nNext: node scripts/mix.mjs --voice voice.wav --sfx ${path.basename(o.out)} mix.wav`);
}

function list() {
  const cues = readCues();
  console.log(`${Object.keys(cues).length} cues in vendor/foley/foley.js ${version()} (made in code, free to use; render with make or track):`);
  let fam = null;
  for (const [name, c] of Object.entries(cues)) {
    if (c.family !== fam) { fam = c.family; console.log(fam); }
    const [sounds, fits] = PLAIN[name] || [c.ds, '-'];
    console.log(`  ${name.padEnd(9)} ${sounds}. Fits: ${fits}.`);
  }
}

async function test() {
  const fails = [], ok = (name, cond) => { if (!cond) fails.push(name); console.log((cond ? 'ok   ' : 'FAIL ') + name); };
  const cues = readCues(), names = Object.keys(cues);
  ok(`the cue list is read from foley.js (${names.length} cues)`, names.length === 28 && ['tap', 'success', 'whoosh', 'error'].every(n => names.includes(n)));
  ok('every cue has a plain line, and no plain line is for a cue that is gone', names.every(n => PLAIN[n]) && Object.keys(PLAIN).every(n => cues[n]));
  ok('every word in the spotting list points at a real cue', Object.values(ALIAS).every(c => cues[c]));
  ok('spot words: "a click on Save" is tap, "toggle off" is off, "the office" is nothing', cueFor('a click on Save') === 'tap' && cueFor('toggle off the wifi') === 'off' && cueFor('the sound of the office') === null);
  const me = fileURLToPath(import.meta.url), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'foley test ')), W = f => path.join(tmp, f);
  const self = (...a) => { const q = spawnSync(process.execPath, [me, ...a], { encoding: 'utf8', timeout: 120000 }); return { status: q.status, out: (q.stdout + q.stderr).trim() }; };
  for (const [what, args, want] of [
    ['an unknown cue', ['make', 'boing', '--out', W('x.wav')], /no cue called "boing"/],
    ['a pitch that is not a number', ['make', 'tap', '--pitch', 'high', '--out', W('x.wav')], /--pitch must be a number/],
    ['an unknown flag', ['make', 'tap', '--colour', 'red', '--out', W('x.wav')], /Unknown flag --colour/],
    ['a hit with no time', ['track', '--at', 'soon=tap', '--out', W('t.wav')], /Cannot read the hit "soon=tap"/],
    ['a hit after the end', ['track', '--at', '5=tap', '--seconds', '3', '--out', W('t.wav')], /after the end/],
    ['a track with no --out', ['track', '--at', '1=tap'], /--out/],
  ]) { const r = self(...args); ok(`refuses ${what} in one line`, r.status === 1 && want.test(r.out) && r.out.split('\n').length === 1); }
  const pl = plan([0.5, 1, 1.5, 2, 2.5].map(t => ({ t, cue: 'tap' })));
  ok('five taps in a row get five different pitch/seed pairs', new Set(pl.map(h => h.pitch + '|' + h.seed)).size === 5 && pl.every((h, i) => !i || Math.abs(h.pitch) >= 0.25));
  const { findBrowser } = await import('./browser.mjs');
  if (!findBrowser()) console.log('skip renders: no browser found (set CHROME, or run: npx playwright install chromium)');
  else {
    let r = self('make', 'tap', '--out', W('a.wav'), '--seed', '3'); ok('make renders tap', r.status === 0);
    r = self('make', 'tap', '--out', W('b.wav'), '--seed', '3'); self('make', 'tap', '--out', W('c.wav'), '--seed', '4');
    const A = fs.existsSync(W('a.wav')) ? fs.readFileSync(W('a.wav')) : Buffer.alloc(0);
    ok('the same seed gives the same file, another seed a different one', A.length > 44 && A.equals(fs.readFileSync(W('b.wav'))) && !A.equals(fs.readFileSync(W('c.wav'))));
    if (A.length > 44) { const { L, R } = readWav(A), sec = L.length / SR, pk = peakOf(L, R); ok(`the tap is not silent and is a plausible length (${sec.toFixed(2)} s, peak ${(20 * Math.log10(pk)).toFixed(1)} dBFS)`, sec > 0.05 && sec < 1.5 && pk > 0.5 && pk < 0.99); }
    r = self('track', '--at', '0.50=tap,1.50=success', '--seconds', '2.5', '--out', W('t.wav')); ok('track renders two cues', r.status === 0);
    if (fs.existsSync(W('t.wav'))) {
      const { L, R } = readWav(fs.readFileSync(W('t.wav'))), h = Math.round(SR / 100), db = [];
      for (let i = 0; i + h <= L.length; i += h) { let s = 0; for (let k = 0; k < h; k++) s += L[i + k] ** 2 + R[i + k] ** 2; db.push(10 * Math.log10(s / (2 * h) + 1e-12)); }
      const first = from => { for (let i = Math.round(from * 100); i < db.length; i++) if (db[i] > -30) return i / 100; return -1; }, max = (a, b) => Math.max(...db.slice(Math.round(a * 100), Math.round(b * 100)));
      ok(`track length is 2.5 s (${(L.length / SR).toFixed(2)})`, Math.abs(L.length / SR - 2.5) < 0.01);
      ok(`the tap starts at 0.50 s (${first(0)} s) and the success at 1.50 s (${first(1)} s)`, Math.abs(first(0) - 0.5) <= 0.02 && Math.abs(first(1) - 1.5) <= 0.02);
      ok(`quiet before, between and after the hits (${max(0, 0.45).toFixed(0)}, ${max(0.9, 1.45).toFixed(0)}, ${max(2.4, 2.5).toFixed(0)} dB)`, max(0, 0.45) < -60 && max(0.9, 1.45) < -40 && max(2.4, 2.5) < -40);
    }
  }
  fs.rmSync(tmp, { recursive: true, force: true });
  if (fails.length) { console.log(`foley self-test: ${fails.length} failed`); process.exit(1); }
  console.log('foley self-test: ok');
}

const [cmd, ...rest] = process.argv.slice(2);
if (cmd === 'list') list();
else if (cmd === 'make') await make(rest);
else if (cmd === 'track') await track(rest);
else if (cmd === 'test') await test();
else die('node scripts/foley.mjs list | make <cue> --out cue.wav [--seed 1] [--pitch 0] [--gain 0] | track --at "1.20=tap,3.05=success" | --spots spots.json [--seconds 6] --out effects.wav [--plan] | test');
