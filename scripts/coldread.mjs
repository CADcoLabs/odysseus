#!/usr/bin/env node
// The cold read: a stranger reads the script with no context before anything is built, and says where they got lost or bored.
// The cheapest test there is, and it catches the most expensive mistakes.
//   node scripts/coldread.mjs brief script.txt [--out coldread/brief.md]     the brief for a fresh reader (a subagent with nothing else loaded)
//   node scripts/coldread.mjs check script.txt [--answers coldread/answers.md] [--promise "..."]
//       refuses: no answers, answers older than the script, a reader lost in the first 15 seconds, more than two lost moments,
//       a retell that misses the promise, or a question left blank
import './oops.js'; // plain-English errors
import fs from 'node:fs';
import path from 'node:path';

const [cmd, file, ...rest] = process.argv.slice(2), opt = k => { const i = rest.indexOf('--' + k); return i < 0 ? null : rest[i + 1]; };
const usage = () => { console.log('node scripts/coldread.mjs brief script.txt [--out coldread/brief.md] | check script.txt [--answers coldread/answers.md] [--promise "..."]'); process.exit(1); };
if (!cmd || !file || !fs.existsSync(file)) usage();
const Q = ['LOST: the seconds where you did not know what was going on, or why (timestamps from the [m:ss] marks; "none" if none)', 'BORED: the seconds where you would have swiped away, and why', 'PROMISE: what the first ten seconds promised you, in your words', 'PAID: did the ending pay that promise? yes or no, and what you got', 'RETELL: the whole video in three lines, as you would tell a friend', 'LEARNED: one thing you did not know before', 'DOUBT: one claim you did not believe', 'ASK: the question you still have at the end'];
const dir = path.dirname(file), words = fs.readFileSync(file, 'utf8').split(/\r?\n/).filter(l => /^\s*HEAR:|^\[/.test(l)).map(l => l.replace(/\bSHOT:.*$/i, '').replace(/\bAT:.*$/i, '')).join('\n');

if (cmd === 'brief') {
  const out = opt('out') || path.join(dir, 'coldread', 'brief.md'); fs.mkdirSync(path.dirname(out), { recursive: true });
  const L = ['# Cold read', '', 'You are a viewer who has never heard of this channel or this subject. You know nothing about the maker, the brief or the style; read nothing else. Read the script once, at the speed it would play (about 2.5 words a second), then answer every question below in one or two lines each. Be blunt: you are the viewer who swipes, not a colleague.', '', '## The script', '', '```', words, '```', '', '## Answer these, every one', ...Q.map(q => '- ' + q), '', `Write the answers to ${path.join(path.dirname(out), 'answers.md')}, one line per question starting with its word (LOST:, BORED:, ...).`];
  fs.writeFileSync(out, L.join('\n') + '\n');
  console.log(`Wrote ${out}. Give it to a fresh subagent with nothing else loaded (no brief, no project): the point is the stranger's eyes. Then: node scripts/coldread.mjs check ${file}`);
  process.exit(0);
}

if (cmd === 'check') {
  const af = opt('answers') || path.join(dir, 'coldread', 'answers.md'), P = [];
  if (!fs.existsSync(af)) { console.log(`REFUSED no cold read yet: ${af} is missing. node scripts/coldread.mjs brief ${file}`); process.exit(2); }
  if (fs.statSync(af).mtimeMs < fs.statSync(file).mtimeMs - 1000) P.push('the script changed after the cold read: a fresh reader reads it again');
  const a = fs.readFileSync(af, 'utf8'), get = k => ((a.match(new RegExp('^' + k + ':[ \\t]*(.*)$', 'mi')) || [])[1] || '').trim();
  for (const k of Q.map(q => q.split(':')[0])) if (!get(k)) P.push(`${k} left blank`);
  // a range "0:20-0:26" is one moment (its start), not two
  const secs = s => [...s.matchAll(/(\d+):(\d\d)(?:\s*[-–]\s*\d+:\d\d)?/g)].map(m => +m[1] * 60 + +m[2]).concat([...s.replace(/\d+:\d\d/g, '').matchAll(/(\d+)\s*s\b/g)].map(m => +m[1]));
  const lost = /^none\b/i.test(get('LOST')) ? [] : secs(get('LOST')), bored = /^none\b/i.test(get('BORED')) ? [] : secs(get('BORED'));
  if (lost.some(t => t <= 15)) P.push(`the reader was lost in the first 15 seconds (${get('LOST').slice(0, 80)}): the opening does not set the scene`);
  if (lost.length > 2) P.push(`lost ${lost.length} times (${get('LOST').slice(0, 80)}): at most two`);
  if (bored.some(t => t <= 10)) P.push(`bored inside the first 10 seconds: the hook does not hold`);
  if (/^no\b/i.test(get('PAID'))) P.push(`the ending did not pay the promise: ${get('PAID').slice(0, 100)}`);
  const promise = opt('promise'); if (promise) { const keys = promise.toLowerCase().split(/\W+/).filter(w => w.length > 3), hit = keys.filter(w => get('RETELL').toLowerCase().includes(w) || get('PROMISE').toLowerCase().includes(w)); if (keys.length && hit.length < Math.ceil(keys.length / 2)) P.push(`the reader's retell and promise do not carry the promise "${promise}" (matched ${hit.length} of ${keys.length} words): the video is not saying what the brief thinks it says`); }
  for (const p of P) console.log('REFUSED ' + p);
  console.log(P.length ? `Cold read: ${P.length} problem${P.length > 1 ? 's' : ''}. Fix the script where the reader fell off, then a fresh read.` : `Cold read: the stranger followed it, was not bored early, and the ending paid. Lost at: ${get('LOST')}. Doubt: ${get('DOUBT')}. Ask: ${get('ASK')}`);
  process.exit(P.length ? 2 : 0);
}
usage();
