#!/usr/bin/env node
// The taste check: a blind critic judges whether the script is GOOD, not only whether it is understood (that is coldread.mjs)
// or whether it breaks a rule (that is script.mjs --check). Counting adverbs cannot tell a good script from a bad one; a reader can.
// Every score must quote the line that earned it, and the check confirms each quote is really in the script, so a lazy or
// invented review fails as surely as a weak script.
//   node scripts/taste.mjs brief script.txt [--against draft.txt] [--out taste/brief.md]
//       the brief for a fresh critic (a subagent with nothing else loaded, another model, or a person who has not seen it).
//       --against: a blind A/B with an earlier draft or a script you admire; the order is shuffled and kept in taste/key.json
//   node scripts/taste.mjs check script.txt [--answers taste/answers.md]
//       refuses: no review, a review older than the script, a quality under 3, an average under 3.5, a score with no quote
//       or a quote not in the script, a viewer who stops in the first fifth, a REWRITE verdict; in A/B mode, a new draft
//       that loses the hook or wins fewer than four of the six qualities (when both open with the same two lines,
//       the hook is a tie and the new draft needs three of the other five)
import './oops.js'; // plain-English errors
import fs from 'node:fs';
import path from 'node:path';

const [cmd, file, ...rest] = process.argv.slice(2), opt = k => { const i = rest.indexOf('--' + k); return i < 0 ? null : rest[i + 1]; };
const usage = () => { console.log('node scripts/taste.mjs brief script.txt [--against draft.txt] [--out taste/brief.md] | check script.txt [--answers taste/answers.md]'); process.exit(1); };
if (!cmd || !file || !fs.existsSync(file)) usage();

// what is said: HEAR lines, or every non-empty line of a plain script; SHOT/AT notes dropped
const spokenLines = f => {
  const all = fs.readFileSync(f, 'utf8').split(/\r?\n/), hear = all.filter(l => /^\s*HEAR:/i.test(l));
  return (hear.length ? hear.map(l => l.replace(/^\s*HEAR:\s*/i, '')) : all.filter(l => l.trim() && !/^\s*(SEE|SHOT|AT|#)\b/i.test(l)))
    .map(l => l.replace(/\bSHOT:.*$/i, '').replace(/\bAT:.*$/i, '').replace(/\[(plant|payoff):[^\]]*\]/gi, '').trim()).filter(Boolean)
    .flatMap(l => l.split(/(?<=[.!?])\s+(?=["“'‘]?[A-Z0-9])/)).map(l => l.trim()).filter(Boolean); // one sentence per numbered line, so a paragraph script still has a swipe point
};
const Q = [
  ['HOOK', 'Would you keep watching after the first line? Quote the line that decided it.'],
  ['SPECIFIC', 'Exact, concrete detail (a name, a number, a thing you can picture) rather than general talk. Quote the most specific line.'],
  ['SURPRISE', 'A turn you did not see coming. Quote it; score 1 if nothing surprised you.'],
  ['VOICE', 'It sounds like one real person talking, not a template or a chatbot. Quote the line that sounds most (or least) like a person.'],
  ['EARNED', 'The ending pays off what the start set up, without explaining itself. Quote the last line that matters.'],
  ['TIGHT', 'Nothing could be cut without loss. Quote the line you would cut first (score 5 only if none).'],
];
const dir = path.dirname(file), tdir = path.join(dir, 'taste');
const numbered = ls => ls.map((l, i) => `L${i + 1}  ${l}`).join('\n');

if (cmd === 'brief') {
  const out = opt('out') || path.join(tdir, 'brief.md'), against = opt('against'); fs.mkdirSync(path.dirname(out), { recursive: true });
  const mine = spokenLines(file), L = ['# Taste check', '', 'You are a critic who has read thousands of scripts for short videos and is paid to be honest, not kind. You know nothing about the maker, the channel or the brief; read nothing else. Judge the writing as a viewer with a thumb over the swipe button would feel it.', ''];
  if (against) {
    if (!fs.existsSync(against)) { console.error('No such file: ' + against); process.exit(1); }
    const newIsA = Math.random() < 0.5, A = newIsA ? mine : spokenLines(against), B = newIsA ? spokenLines(against) : mine;
    const n2 = s => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim(), sameOpen = A.length > 1 && B.length > 1 && n2(A.slice(0, 2).join(' ')) === n2(B.slice(0, 2).join(' ')); // a rewrite that keeps the opening: the hook is a tie, not a vote
    fs.writeFileSync(path.join(path.dirname(out), 'key.json'), JSON.stringify({ A: newIsA ? 'new' : 'other', B: newIsA ? 'other' : 'new', sameOpen, script: path.resolve(file), other: path.resolve(against) }, null, 1) + '\n');
    L.push('Two scripts, A and B, for the same kind of video. Read both once at speaking pace (about 2.5 words a second).', '', '## Script A', '', '```', numbered(A), '```', '', '## Script B', '', '```', numbered(B), '```', '',
      '## For each quality, name the better script and quote the line that decided it', ...Q.map(([k, q]) => k === 'HOOK' && sameOpen ? '- HOOK: tie (both open with the same lines; write "HOOK: tie")' : `- ${k}: A or B | "the deciding line, copied exactly" | why, in one line. (${q})`),
      '- VERDICT: A or B, the one you would post, and why in one line', '', `Write the answers to ${path.join(path.dirname(out), 'answers.md')}, one line per item, starting with its word (HOOK:, SPECIFIC:, ...).`);
  } else {
    fs.rmSync(path.join(path.dirname(out), 'key.json'), { force: true }); // a plain review is not an A/B
    L.push('Read the script once at speaking pace (about 2.5 words a second).', '', '## The script', '', '```', numbered(mine), '```', '',
      '## Score each quality from 1 (weak) to 5 (excellent), and quote the line that earned the score', ...Q.map(([k, q]) => `- ${k}: 1-5 | "the line, copied exactly" | why, in one line. (${q})`),
      '- STOP: the line number (L1, L2, ...) where you would swipe away, or "none"', '- BEST: the best line, copied exactly', '- WORST: the weakest line, copied exactly, then -> your rewrite of it', '- VERDICT: SHIP or REWRITE, and the one change that would most improve it', '',
      'A 3 is a script that works; a 5 is one you would send to a friend. Do not average upward to be polite.', '', `Write the answers to ${path.join(path.dirname(out), 'answers.md')}, one line per item, starting with its word (HOOK:, SPECIFIC:, ...).`);
  }
  fs.writeFileSync(out, L.join('\n') + '\n');
  console.log(`Wrote ${out}. Give it to a fresh critic with nothing else loaded (a subagent with no project, another model, or a person who has not seen the script): the point is unbiased eyes. Then: node scripts/taste.mjs check ${file}`);
  process.exit(0);
}

if (cmd === 'check') {
  const af = opt('answers') || path.join(tdir, 'answers.md'), kf = path.join(path.dirname(af), 'key.json'), P = [];
  if (!fs.existsSync(af)) { console.log(`REFUSED no taste check yet: ${af} is missing. node scripts/taste.mjs brief ${file}`); process.exit(2); }
  if (fs.statSync(af).mtimeMs < fs.statSync(file).mtimeMs - 1000) P.push('the script changed after the taste check: a fresh critic reads it again');
  const a = fs.readFileSync(af, 'utf8'), get = k => ((a.match(new RegExp('^\\s*[-*]?\\s*' + k + ':[ \\t]*(.*)$', 'mi')) || [])[1] || '').trim();
  const norm = s => s.toLowerCase().replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[^a-z0-9' ]+/g, ' ').replace(/\s+/g, ' ').trim();
  const quoteOf = v => ((v.match(/"([^"]{3,})"|“([^”]{3,})”/) || [])[1] || (v.match(/“([^”]{3,})”/) || [])[1] || '').trim();
  const ab = fs.existsSync(kf) && fs.statSync(kf).mtimeMs >= fs.statSync(af).mtimeMs - 600000 ? JSON.parse(fs.readFileSync(kf, 'utf8')) : null;
  const inText = (q, f) => norm(spokenLines(f).join(' ')).includes(norm(q));
  if (ab) {
    const newL = ab.A === 'new' ? 'A' : 'B', wins = [];
    for (const [k] of Q) {
      if (k === 'HOOK' && ab.sameOpen) continue; // same opening: nothing to choose
      const v = get(k), pick = (v.match(/^\s*([AB])\b/i) || [])[1], q = quoteOf(v);
      if (!pick) { P.push(`${k}: no A or B named`); continue; }
      if (!q) P.push(`${k}: no line quoted for the choice`);
      else if (!inText(q, ab[pick.toUpperCase()] === 'new' ? file : ab.other)) P.push(`${k}: the quoted line is not in script ${pick.toUpperCase()} ("${q.slice(0, 60)}"): the critic did not read closely`);
      if (pick.toUpperCase() === newL) wins.push(k);
    }
    const voted = ab.sameOpen ? Q.length - 1 : Q.length, need = ab.sameOpen ? 3 : 4;
    if (!ab.sameOpen && !wins.includes('HOOK')) P.push('the other script has the better hook: the new draft loses the first line');
    if (wins.length < need) P.push(`the new draft wins only ${wins.length} of ${voted} qualities (${wins.join(', ') || 'none'}): at least ${need}${ab.sameOpen ? ' (the hook is a tie: same opening)' : ''}`);
    for (const p of P) console.log('REFUSED ' + p);
    console.log(P.length ? `Taste (A/B): ${P.length} problem${P.length > 1 ? 's' : ''}. Keep the better draft or rewrite where it lost, then a fresh blind read.` : `Taste (A/B): the new draft wins ${wins.length} of ${voted} (${wins.join(', ')})${ab.sameOpen ? ', the hook a tie (same opening)' : ''}. Verdict: ${get('VERDICT')}`);
    process.exit(P.length ? 2 : 0);
  }
  const lines = spokenLines(file), scores = {};
  for (const [k] of Q) {
    const v = get(k), n = +((v.match(/^\s*([1-5])\b/) || [])[1] || 0), q = quoteOf(v);
    if (!n) { P.push(`${k}: no score from 1 to 5`); continue; }
    scores[k] = n;
    if (!q) P.push(`${k} ${n}: no line quoted, so the score has no evidence`);
    else if (!inText(q, file)) P.push(`${k} ${n}: the quoted line is not in the script ("${q.slice(0, 60)}"): the critic did not read closely`);
    if (n < 3) P.push(`${k} scored ${n}: ${v.replace(/^\s*\d\s*\|?\s*/, '').slice(0, 120)}`);
  }
  const vals = Object.values(scores), mean = vals.length ? vals.reduce((x, y) => x + y, 0) / vals.length : 0;
  if (vals.length === Q.length && mean < 3.5) P.push(`average ${mean.toFixed(1)} of 5: at least 3.5`);
  const stop = get('STOP'), sl = +((stop.match(/L?(\d+)/i) || [])[1] || 0);
  if (!stop) P.push('STOP left blank');
  else if (!/^none\b/i.test(stop) && sl && sl <= Math.max(1, Math.ceil(lines.length / 5))) P.push(`the critic would swipe at L${sl} of ${lines.length}, inside the first fifth: "${(lines[sl - 1] || '').slice(0, 70)}"`);
  for (const k of ['BEST', 'WORST', 'VERDICT']) if (!get(k)) P.push(`${k} left blank`);
  if (/^\s*rewrite\b/i.test(get('VERDICT'))) P.push(`the critic says REWRITE: ${get('VERDICT').replace(/^\s*rewrite\W*/i, '').slice(0, 120)}`);
  for (const p of P) console.log('REFUSED ' + p);
  const sum = Q.map(([k]) => `${k} ${scores[k] || '-'}`).join(', ');
  console.log(P.length ? `Taste: ${P.length} problem${P.length > 1 ? 's' : ''} (${sum}). Rewrite where the critic fell off; the weakest line and its rewrite: ${get('WORST').slice(0, 140)}` : `Taste: the critic would post it (${sum}; average ${mean.toFixed(1)}). Best line: ${get('BEST').slice(0, 100)}`);
  process.exit(P.length ? 2 : 0);
}
usage();
