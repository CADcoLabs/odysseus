// Clipping: the best short clips inside a long video (a podcast, a talk, a stream, a long explainer), found from what is said and
// how, each starting on its own first sentence and ending on a full stop, then cut with real frames and reframed for a phone.
//   node scripts/clips.mjs long.mp4 --words long.mp4.transcript.json [--min 20] [--max 60] [--top 5] [--json clips.json]
//       ranks every window that starts at a sentence and ends at a sentence by numbers: the hook (the first sentence asks, names a
//       number, contradicts, or promises: why, how, never, the secret, but), pace (2.4 to 3.8 words a second), energy (how much the
//       loudness moves), a payoff (the last sentence is short and lands), and it marks down a start that leans on something earlier
//       (it, this, that, so, and, he, she, they as the first word). Overlapping windows: the best one wins.
//   node scripts/clips.mjs long.mp4 --words <file> --cut 2 [--vertical] [--center 0.5] [--out clip2.mp4]
//       cuts clip 2 frame-accurately (re-encoded, no blended frames), and with --vertical crops 9:16 around --center (0 left, 1 right).
//       Then: captions, soundcheck.mjs, score.mjs, as for any film.
// Words: transcript.mjs JSON, whisper.cpp -oj JSON, [{word,start,end}] or a words.js. Make them free with transcript.mjs or whisper-cli.
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';

const argv = process.argv.slice(2), film = argv[0];
const opt = k => { const i = argv.indexOf('--' + k); return i >= 0 ? argv[i + 1] : undefined; };
if (!film || !fs.existsSync(film) || !opt('words') || !fs.existsSync(opt('words'))) { console.log('Usage: node scripts/clips.mjs long.mp4 --words transcript.json [--min 20] [--max 60] [--top 5] | --cut N [--vertical] [--center 0.5]'); process.exit(1); }
const t = fs.readFileSync(opt('words'), 'utf8'); let j = JSON.parse(t.slice(t.search(/[[{]/)).replace(/;\s*$/, ''));
let W = [];
if (j.transcription) for (const seg of j.transcription) for (const tk of seg.tokens || []) { if (/^\s*\[/.test(tk.text)) continue; W.push({ w: tk.text, a: tk.offsets.from / 1000, b: tk.offsets.to / 1000 }); }
else W = (j.words || j.WORDS || j).map(x => ({ w: String(x.word ?? x.w ?? x.text ?? ''), a: +(x.start ?? x.s), b: +(x.end ?? x.e) }));
// whisper tokens: join pieces without a leading space onto the word before
const words = []; for (const x of W) { if (!isFinite(x.a)) continue; if (words.length && x.w && !/^\s/.test(x.w) && j.transcription) { words.at(-1).w += x.w; words.at(-1).b = x.b; } else words.push({ w: x.w.trim(), a: x.a, b: x.b }); }
if (words.length < 20) { console.log('Too few words to find clips in.'); process.exit(1); }
// sentences
const S = []; let cur = [];
// a sentence ends on a full stop, or (words with no punctuation) on a pause of 0.45 s or more
words.forEach((w, i) => { cur.push(w); const next = words[i + 1]; if (/[.!?]["')\]]?$/.test(w.w) || (next && next.a - w.b >= 0.45)) { S.push(cur); cur = []; } });
if (cur.length) S.push(cur);
const text = s => s.map(w => w.w).join(' ');
// loudness every 100 ms for energy
const raw = spawnSync('ffmpeg', ['-v', 'error', '-i', film, '-vn', '-af', 'aresample=async=1:first_pts=0', '-ac', '1', '-ar', '8000', '-f', 'f32le', '-'], { maxBuffer: 1 << 30 }).stdout;
const A = new Float32Array(raw.buffer, raw.byteOffset, Math.floor(raw.length / 4)); const L = [];
for (let i = 0; i + 800 <= A.length; i += 800) { let s = 0; for (let k = 0; k < 800; k++) s += A[i + k] * A[i + k]; L.push(10 * Math.log10(s / 800 + 1e-10)); }
const sd = (a, b) => { const x = L.slice(Math.floor(a * 10), Math.floor(b * 10)).filter(v => v > -50); if (x.length < 5) return 0; const m = x.reduce((p, q) => p + q, 0) / x.length; return Math.sqrt(x.reduce((p, q) => p + (q - m) ** 2, 0) / x.length); };
const minS = +(opt('min') || 20), maxS = +(opt('max') || 60);
const HOOK = /\b(why|how|never|nobody|no one|secret|wrong|mistake|actually|but|instead|truth|the reason|most people|worst|best|\d[\d,.]*\s*(%|percent|million|billion|thousand|dollars|years|times)|\$\d)/i;
const LEAN = /^(it|it's|this|that|these|those|so|and|but|because|he|she|they|which|then|also|yeah|right|um|uh)\b/i;
const cands = [];
for (let i = 0; i < S.length; i++) {
  for (let k = i; k < S.length; k++) {
    const a = S[i][0].a, b = S[k].at(-1).b, d = b - a; if (d > maxS) break; if (d < minS) continue;
    const span = S.slice(i, k + 1), first = text(S[i]), last = text(S[k]), nw = span.reduce((p, s) => p + s.length, 0), wps = nw / d;
    let score = 0; const why = [];
    if (HOOK.test(first)) { score += 3; why.push('hook'); }
    if (/\?$/.test(first)) { score += 1.5; why.push('opens on a question'); }
    if (S[i].length <= 16) { score += 1; why.push('short first line'); }
    if (LEAN.test(first)) { score -= 3; why.push('starts leaning on what came before'); }
    if (wps >= 2.4 && wps <= 3.8) { score += 2; why.push(`pace ${wps.toFixed(1)} w/s`); } else score -= Math.min(3, Math.abs(wps - 3.1));
    const e = sd(a, b); score += Math.min(3, e / 2); if (e > 4) why.push('lively');
    if (S[k].length <= 14 && /[.!]$/.test(last)) { score += 1.5; why.push('lands on a short line'); }
    const gapMax = Math.max(0, ...span.flat().slice(1).map((w, q) => w.a - span.flat()[q].b)); if (gapMax > 1.2) { score -= 2; why.push(`a ${gapMax.toFixed(1)} s pause inside`); }
    score += Math.min(1.5, (d - minS) / 40);
    cands.push({ a, b, d, score: +score.toFixed(2), first, last, why });
  }
}
cands.sort((x, y) => y.score - x.score);
const pick = []; for (const c of cands) { if (pick.some(p => c.a < p.b && c.b > p.a)) continue; pick.push(c); if (pick.length >= +(opt('top') || 5)) break; }
if (opt('cut')) {
  const c = pick[+opt('cut') - 1]; if (!c) { console.log('No clip ' + opt('cut')); process.exit(1); }
  const out = opt('out') || film.replace(/\.[^.]+$/, '') + `.clip${opt('cut')}.mp4`, pad = 0.15;
  const vf = argv.includes('--vertical') ? [`crop='min(iw,ih*9/16)':ih:'(iw-min(iw,ih*9/16))*${+(opt('center') ?? 0.5)}':0`, 'scale=1080:1920:flags=lanczos'] : [];
  const r = spawnSync('ffmpeg', ['-v', 'error', '-y', '-ss', String(Math.max(0, c.a - pad)), '-i', film, '-t', String(c.d + 2 * pad), ...(vf.length ? ['-vf', vf.join(',')] : []), '-c:v', 'libx264', '-crf', '16', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', out]);
  if (r.status) { console.log('ffmpeg failed: ' + r.stderr); process.exit(1); }
  console.log(`Wrote ${out}: ${c.a.toFixed(2)}-${c.b.toFixed(2)} s (${c.d.toFixed(1)} s). Next: captions, then soundcheck.mjs and score.mjs on it.`); process.exit(0);
}
console.log(`${film}: ${words.length} words, ${S.length} sentences. Best ${pick.length} clip(s) of ${minS}-${maxS} s:`);
pick.forEach((c, i) => console.log(`\n${i + 1}. ${fmt(c.a)}-${fmt(c.b)} (${c.d.toFixed(1)} s)  score ${c.score}  [${c.why.join(', ')}]\n   starts: "${c.first.slice(0, 110)}"\n   ends:   "${c.last.slice(0, 110)}"`));
console.log(`\nCut one: node scripts/clips.mjs ${film} --words ${opt('words')} --cut 1 --vertical`);
if (opt('json')) fs.writeFileSync(opt('json'), JSON.stringify(pick, null, 1));
function fmt(s) { return `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}`; }
