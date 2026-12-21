#!/usr/bin/env node
// The transcript diff: what the delivered file actually says, against what the script says it should. A dropped line, a word the
// voice got wrong, a name said wrong or a caption that does not match is found here, by listening, not by trusting.
//   node scripts/transcript.mjs film.mp4 script.txt [--whisper <whisper-cli.exe>] [--model <ggml-*.bin>] [--max 8] [--names say.md]
//       transcribes the film with whisper.cpp (free, local), aligns the words to the script's HEAR lines, and refuses (exit 2) when
//       more than --max percent of the words differ, when a whole line is missing, or when a name from say.md is not heard.
//       Writes film.mp4.transcript.json (the words heard, with times) and prints the differences with timecodes.
//       Names: say.md beside the script (or --names) is read; each name the HEAR lines use must be heard near its place in the film
//       (fuzzy, --name-match 0.7, on the spelling or the sound), else NAME "<name>" not heard (heard "<word>" at t s), exit 2.
//       --reuse keeps a transcript.json newer than the film instead of listening again.
// whisper-cli: --whisper, else $ODYSSEUS_WHISPER, else $HYPERFRAMES_WHISPER_PATH, else whisper-cli on the PATH. The model: --model, else the
// largest ggml-*.bin in ~/.cache/hyperframes/whisper/models or beside the binary. Without either it says what to install, and exits 1 (ask the maker).
import './oops.js'; // plain-English errors
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const argv = process.argv.slice(2), o = {}, pos = [];
for (let i = 0; i < argv.length; i++) if (argv[i].startsWith('--')) o[argv[i].slice(2)] = argv[i + 1] === undefined || argv[i + 1].startsWith('--') ? true : argv[++i]; else pos.push(argv[i]);
const [film, script] = pos; if (!film || !script || !fs.existsSync(film) || !fs.existsSync(script)) { console.log('node scripts/transcript.mjs film.mp4 script.txt [--whisper exe] [--model ggml.bin] [--max 8] [--names say.md]'); process.exit(1); }
const has = c => spawnSync(process.platform === 'win32' ? 'where' : 'which', [c], { encoding: 'utf8' }).status === 0;
const whisper = (o.whisper && o.whisper !== true && o.whisper) || process.env.ODYSSEUS_WHISPER || process.env.HYPERFRAMES_WHISPER_PATH || (has('whisper-cli') ? 'whisper-cli' : null);
if (!whisper || (whisper !== 'whisper-cli' && !fs.existsSync(whisper))) { console.error('No whisper.cpp here. Free and local: build or download whisper.cpp (github.com/ggml-org/whisper.cpp), then --whisper <path to whisper-cli> or set ODYSSEUS_WHISPER. Ask the maker before installing anything.'); process.exit(1); }
const modelDirs = [path.join(os.homedir(), '.cache', 'hyperframes', 'whisper', 'models'), path.dirname(whisper), path.join(path.dirname(whisper), 'models')];
const model = o.model && o.model !== true ? String(o.model) : modelDirs.filter(fs.existsSync).flatMap(dd => fs.readdirSync(dd).filter(f => /^ggml-.*\.bin$/.test(f)).map(f => path.join(dd, f))).sort((a, b) => fs.statSync(b).size - fs.statSync(a).size)[0];
if (!model || !fs.existsSync(model)) { console.error('No whisper model (ggml-*.bin) found. Download one (ggml-small.en.bin is 466 MB, free) into ~/.cache/hyperframes/whisper/models or give --model. Ask the maker before downloading.'); process.exit(1); }

// 1. the sound, 16 kHz mono, then whisper with word timestamps
// --reuse: keep a film.mp4.transcript.json that is newer than the film (re-checking a script or say.md without listening again)
const wav = film + '.transcript.wav', jf = film + '.transcript.json';
if (!(o.reuse && fs.existsSync(jf) && fs.statSync(jf).mtimeMs > fs.statSync(film).mtimeMs)) {
  const fx = spawnSync('ffmpeg', ['-v', 'error', '-y', '-i', film, '-vn', '-ac', '1', '-ar', '16000', wav]); if (fx.status) { console.error('ffmpeg could not read the sound of ' + film); process.exit(1); }
  const w = spawnSync(whisper, ['-m', model, '-f', wav, '-ml', '1', '-sow', '-oj', '-of', film + '.transcript', '-np'], { encoding: 'utf8', timeout: 900000 });
  fs.rmSync(wav, { force: true });
  if (w.status || !fs.existsSync(jf)) { console.error('whisper did not finish: ' + ((w.stderr || w.stdout || '').trim().slice(-300))); process.exit(1); }
}
const J = JSON.parse(fs.readFileSync(jf, 'utf8')), toS = t => { const m = String(t).match(/(\d+):(\d\d):(\d\d)[.,](\d+)/); return m ? +m[1] * 3600 + +m[2] * 60 + +m[3] + +('0.' + m[4]) : 0; };
const heard = (J.transcription || []).map(x => ({ w: x.text.trim(), t: toS(x.timestamps && x.timestamps.from) })).filter(x => /\w/.test(x.w));
const norm = s => s.toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(Boolean);
const H = heard.flatMap(x => norm(x.w).map(w => ({ w, t: x.t })));
// 2. the script's spoken lines
const lines = fs.readFileSync(script, 'utf8').split(/\r?\n/).map(l => (l.match(/\bHEAR:\s*(.*)$/i) || [])[1]).filter(Boolean).map(s => s.replace(/\[YOU:[^\]]*\]/g, '').trim()).filter(Boolean);
const S = lines.flatMap((l, i) => norm(l).map(w => ({ w, line: i })));
if (!S.length) { console.error('No HEAR: lines in ' + script); process.exit(1); }
// 3. align (longest common subsequence on words), then what the script has that was never heard, and what was heard instead
const n = S.length, m = H.length, L = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = S[i].w === H[j].w ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
const missed = [], extra = []; let i = 0, j = 0;
while (i < n && j < m) { if (S[i].w === H[j].w) { S[i].t = H[j].t; i++; j++; } else if (L[i + 1][j] >= L[i][j + 1]) missed.push(S[i++]); else extra.push(H[j++]); }
while (i < n) missed.push(S[i++]); while (j < m) extra.push(H[j++]);
const pct = Math.round(100 * missed.length / n), P = [];
const byLine = lines.map((_, li) => ({ total: S.filter(x => x.line === li).length, missed: missed.filter(x => x.line === li).length }));
byLine.forEach((b, li) => { if (b.total >= 3 && b.missed === b.total) P.push(`line ${li + 1} never heard: "${lines[li].slice(0, 70)}"`); });
if (pct > +(o.max || 8)) P.push(`${pct}% of the script's words were not heard as written (${missed.length} of ${n}); over ${o.max || 8}%. Missed, with where the voice was: ${missed.slice(0, 15).map(x => x.w).join(', ')}`);
// 4. names: every name on say.md ("Name = how it sounds", as say.mjs writes it) that the HEAR lines use must be heard AT ITS PLACE:
// fuzzy (normalised Levenshtein >= --name-match, default 0.7) against the spelling or the sound, on the words heard near where the script puts it
const sayFile = o.names && o.names !== true ? String(o.names) : path.join(path.dirname(script), 'say.md'), NAMES = [];
if (fs.existsSync(sayFile)) {
  const lev = (a, b) => { const d = Array.from({ length: b.length + 1 }, (_, k) => k); for (let x = 1; x <= a.length; x++) { let p = d[0]; d[0] = x; for (let y = 1; y <= b.length; y++) { const t = d[y]; d[y] = Math.min(d[y] + 1, d[y - 1] + 1, p + (a[x - 1] === b[y - 1] ? 0 : 1)); p = t; } } return d[b.length]; };
  const sim = (a, b) => a && b ? 1 - lev(a, b) / Math.max(a.length, b.length) : 0, flat = s => norm(s).join(''), need = +(o['name-match'] || 0.7);
  const sheet = fs.readFileSync(sayFile, 'utf8').split(/\r?\n/).filter(l => !/^\s*#/.test(l)).map(l => l.match(/^\s*[-*]?\s*\**([A-Z0-9][^=:|*]{0,40}?)\**\s*[=:|]\s*(.+?)\s*$/)).filter(Boolean).map(m => ({ name: m[1].trim(), sound: m[2].replace(/\([^)]*\)/g, ' ') }));
  for (const { name, sound } of sheet) {
    const ws = norm(name), forms = [flat(name), flat(sound)].filter(Boolean); if (!ws.length) continue;
    for (let k = 0; k + ws.length <= n; k++) {
      if (!ws.every((x, q) => S[k + q].w === x)) continue;
      // where the script puts it: between the nearest script words the voice was heard saying, before and after
      let a = k - 1, b = k + ws.length; while (a >= 0 && S[a].t === undefined) a--; while (b < n && S[b].t === undefined) b++;
      const t0 = a >= 0 ? S[a].t - 2 : (b < n ? S[b].t - 8 : 0), t1 = b < n ? S[b].t + 2 : (a >= 0 ? S[a].t + 8 : Infinity);
      const near = H.filter(x => x.t >= t0 && x.t <= t1); let best = { s: 0, w: '(nothing)', t: t0 };
      for (let i2 = 0; i2 < near.length; i2++) for (let len = 1; len <= ws.length + 2 && i2 + len <= near.length; len++) {
        const said = near.slice(i2, i2 + len).map(x => x.w).join(''), s = Math.max(...forms.map(f => sim(f, said)));
        if (s > best.s) best = { s, w: near.slice(i2, i2 + len).map(x => x.w).join(' '), t: near[i2].t };
      }
      NAMES.push({ name, ok: best.s >= need, score: +best.s.toFixed(2), heard: best.w, t: best.t });
      if (best.s < need) P.push(`NAME "${name}" not heard (heard "${best.w}" at ${best.t.toFixed(1)} s, match ${best.s.toFixed(2)} < ${need}); said wrong, or the voice skipped it. Re-voice that line from say.md`);
    }
  }
  console.log(`Names: ${NAMES.length} use(s) of ${new Set(NAMES.map(x => x.name)).size} say.md name(s) in the script, ${NAMES.filter(x => x.ok).length} heard at their place.`);
}
const res = { file: path.resolve(film), words: H.length, scriptWords: n, missed: missed.length, pct, extra: extra.slice(0, 40), names: NAMES, ran: new Date().toISOString() };
fs.writeFileSync(jf, JSON.stringify({ ...J, odysseus: res }, null, 1));
for (const p of P) console.log('REFUSED ' + p);
const lastT = x => x.t !== undefined ? x.t.toFixed(1) + ' s' : '?';
console.log(`Transcript: ${H.length} words heard, ${n} in the script, ${missed.length} not heard as written (${pct}%)${extra.length ? `; heard but not in the script: ${extra.slice(0, 12).map(x => x.w + ' at ' + x.t.toFixed(1)).join(', ')}` : ''}. Written: ${jf}`);
process.exit(P.length ? 2 : 0);
