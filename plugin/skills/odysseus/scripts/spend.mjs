#!/usr/bin/env node
// What a project has spent on paid tools, against a cap the maker set. Run --check before every paid call: it says the total
// so far and stops the call when it would go over the cap. Each unit (credits, dollars, Fish credits...) has its own total.
//   node scripts/spend.mjs <project> --cap 2000 [--unit credits]          the maker's limit for this project
//   node scripts/spend.mjs <project> --check 140 [--unit credits]         before a paid call: ok, or over the cap (exit 2)
//   node scripts/spend.mjs <project> --add 140 --tool "Kling 720p" --what "shot 3" [--unit credits] [--quoted 120]   after it, log it
//                                      (--quoted: the price told to the maker; a miss over 20% is said out loud)
//   node scripts/spend.mjs <project>                                      every spend, totals and what is left
//   node scripts/spend.mjs --price "seedance 720p"                        what that tool really cost before, across every project
//   node scripts/spend.mjs test
// Every --add also goes into the brain folder's prices.jsonl (ODYSSEUS_BRAIN, default ~/.odysseus), so the next quote starts from
// real prices, not a guess: a video reference once doubled a Seedance clip that had been quoted from the price table.
import './oops.js'; // plain-English errors
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const argv = process.argv.slice(2), o = {}, pos = [];
for (let i = 0; i < argv.length; i++) if (argv[i].startsWith('--')) o[argv[i].slice(2)] = argv[i + 1] === undefined || argv[i + 1].startsWith('--') ? true : argv[++i]; else pos.push(argv[i]);
const str = k => (o[k] && o[k] !== true ? String(o[k]) : ''), num = k => +str(k).replace(/[,$£€]/g, '');
const pj = d => path.join(path.resolve(d), 'project.json');
export const totals = p => (p.spend || []).reduce((t, x) => ({ ...t, [x.unit]: (t[x.unit] || 0) + x.amount }), {});
// the verdict for one more spend: [ok, sentence]
export function verdict(p, amount, unit) {
  const spent = totals(p)[unit] || 0, cap = (p.caps || {})[unit];
  if (cap === undefined) return [false, `No cap set for ${unit} on this project. Ask the maker for one (how many ${unit} at most) before spending.`];
  return spent + amount > cap ? [false, `Over the cap: ${spent} ${unit} spent, this needs ${amount}, the cap is ${cap}. Do not spend. Ask the maker to raise the cap or choose a cheaper way.`]
    : [true, `OK: ${spent} ${unit} spent so far, this ${amount} brings it to ${spent + amount} of ${cap} (${cap - spent - amount} left). Still quote it to the maker and wait for a yes.`];
}

// a quote that missed: the sentence to say, or '' when it was within 20%
export const miss = (quoted, actual) => !(quoted > 0) || Math.abs(actual - quoted) / quoted <= 0.2 ? ''
  : `The quote was ${quoted}, the real price ${actual} (${actual > quoted ? '+' : ''}${Math.round((actual - quoted) / quoted * 100)}%). Tell the maker, and quote from spend.mjs --price next time.`;
// past prices for the tools whose name has every word asked for: [tool, unit, times, lowest, typical, highest]
export function prices(rows, ask) {
  const want = ask.toLowerCase().split(/\s+/).filter(Boolean), by = {};
  for (const r of rows) { const name = `${r.tool} ${r.what || ''}`.toLowerCase(); if (!r.tool || !want.every(w => name.includes(w))) continue; (by[r.tool + '\t' + r.unit] ||= []).push(r.amount) }
  return Object.entries(by).map(([k, a]) => { const s = [...a].sort((x, y) => x - y); return [...k.split('\t'), s.length, s[0], s[Math.floor((s.length - 1) / 2)], s.at(-1)] });
}
const LEDGER = path.join(process.env.ODYSSEUS_BRAIN || path.join(os.homedir(), '.odysseus'), 'prices.jsonl');
const ledger = () => { try { return fs.readFileSync(LEDGER, 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l)) } catch { return [] } };

if (pos[0] === 'test') {
  const ok = (c, t) => { if (!c) { console.error('FAIL ' + t); process.exit(1); } }, p = { caps: { credits: 300 }, spend: [{ amount: 140, unit: 'credits' }, { amount: 5, unit: 'dollars' }] };
  ok(verdict(p, 140, 'credits')[0] === true, 'under the cap'); ok(verdict(p, 200, 'credits')[0] === false, 'over the cap stops');
  ok(verdict(p, 1, 'dollars')[0] === false, 'no cap for a unit stops'); ok(totals(p).credits === 140 && totals(p).dollars === 5, 'totals per unit');
  ok(miss(4300, 8640).includes('+101%') && miss(4300, 4160) === '' && miss(0, 50) === '', 'a quote that missed by more than 20% is said');
  const rows = [{ tool: 'Magnific Seedance 2.5 720p', unit: 'credits', amount: 4160 }, { tool: 'Magnific Seedance 2.5 720p', unit: 'credits', amount: 4160 }, { tool: 'Magnific Seedance 2.5 1080p', unit: 'credits', amount: 8640 }, { tool: 'Kling 720p', unit: 'credits', amount: 140 }];
  const pr = prices(rows, 'seedance 720p'); ok(pr.length === 1 && pr[0][2] === 2 && pr[0][4] === 4160, 'past prices match every word asked');
  console.log('spend self-test: ok'); process.exit(0);
}
if (str('price')) {
  const pr = prices(ledger(), str('price'));
  console.log(pr.length ? `Paid before (${LEDGER}):\n` + pr.map(([t, u, n, lo, mid, hi]) => `  ${t}: ${n === 1 ? `${mid} ${u}, once` : `typically ${mid} ${u} (${lo} to ${hi}, ${n} times)`}`).join('\n') + '\nA real price beats a table; still run the tool\'s own estimate before spending.'
    : `Nothing paid yet for "${str('price')}". Quote from the tool's own estimate (or guides/models.md, said to be rough), then log it with --quoted.`);
  process.exit(0);
}
const d = pos[0]; if (!d || !fs.existsSync(pj(d))) { console.error('spend.mjs <project folder> --cap | --check | --add  (a folder with project.json)'); process.exit(1); }
const p = JSON.parse(fs.readFileSync(pj(d), 'utf8')), unit = str('unit') || 'credits', save = () => fs.writeFileSync(pj(d), JSON.stringify(p, null, 2) + '\n');
if (str('cap')) { p.caps = { ...(p.caps || {}), [unit]: num('cap') }; save(); console.log(`Cap set: ${num('cap')} ${unit} for this project.`); process.exit(0); }
// a check that passed is noted for the guard hook (toolguard.mjs), which lets the paid call through for ten minutes
if (str('check')) { const [ok, s] = verdict(p, num('check'), unit); console.log(s); if (ok) { try { const st = path.join(process.env.ODYSSEUS_BRAIN || path.join(os.homedir(), '.odysseus'), 'spend-checked.json'); fs.mkdirSync(path.dirname(st), { recursive: true }); fs.writeFileSync(st, JSON.stringify({ at: Date.now(), project: path.resolve(d), amount: num('check'), unit, session: process.env.CLAUDE_CODE_SESSION_ID || '' })); } catch {} } process.exit(ok ? 0 : 2); }
if (str('add')) { const row = { amount: num('add'), unit, tool: str('tool'), what: str('what'), date: new Date().toISOString().slice(0, 10), ...(str('quoted') ? { quoted: num('quoted') } : {}) };
  p.spend = [...(p.spend || []), row]; save();
  if (row.tool) try { fs.mkdirSync(path.dirname(LEDGER), { recursive: true }); fs.appendFileSync(LEDGER, JSON.stringify({ ...row, project: path.basename(path.resolve(d)) }) + '\n') } catch { }   // the price memory; a read-only brain only loses the memory
  const t = totals(p)[unit], cap = (p.caps || {})[unit], m = miss(row.quoted, row.amount);
  console.log(`Logged ${num('add')} ${unit}${str('tool') ? ' on ' + str('tool') : ''}. Total ${t}${cap !== undefined ? ` of ${cap} (${cap - t} left)` : ''} ${unit}.${cap !== undefined && t > cap ? ' OVER THE CAP: tell the maker now.' : ''}${m ? '\n' + m : ''}`); process.exit(0); }
const T = totals(p);
console.log((p.spend || []).length ? (p.spend.map(x => `${x.date}  ${x.amount} ${x.unit}  ${x.tool || ''}${x.what ? ': ' + x.what : ''}`).join('\n') + '\n\n') + Object.entries(T).map(([u, t]) => `${u}: ${t} spent${(p.caps || {})[u] !== undefined ? ` of ${p.caps[u]} (${p.caps[u] - t} left)` : ', no cap set'}`).join('\n') : `Nothing spent yet.${Object.keys(p.caps || {}).length ? ' Caps: ' + Object.entries(p.caps).map(([u, c]) => `${c} ${u}`).join(', ') + '.' : ' No cap set.'}`);
