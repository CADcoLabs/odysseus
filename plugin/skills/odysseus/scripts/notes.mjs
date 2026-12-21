#!/usr/bin/env node
// Review notes at exact times: what the maker, a client or a teammate says about a cut ("0:42 the map moves too fast"),
// kept as a to-do list in the project. A stop is not approved while a note is still open.
//   node scripts/notes.mjs <project> add "0:42 the map moves too fast" [--by client]
//   node scripts/notes.mjs <project>                 the open notes, in time order (the editor's to-do list)
//   node scripts/notes.mjs <project> done 3 [--how "slowed the push to 2 s"]
//   node scripts/notes.mjs <project> --all           every note, done ones too
//   node scripts/notes.mjs test
import './oops.js'; // plain-English errors
import fs from 'node:fs';
import path from 'node:path';

// "0:42", "1:02:05" or "42s" at the start of a note, in seconds; null when the note has no time
export const timeOf = s => { const m = s.match(/^\s*(?:(\d+):)?(\d+):(\d{2})(?:\.\d+)?\b|^\s*(\d+(?:\.\d+)?)\s*s\b/); return !m ? null : m[4] ? +m[4] : (+(m[1] || 0)) * 3600 + +m[2] * 60 + +m[3]; };
export const open = p => (p.notes || []).filter(n => !n.done);
const clock = s => s === null ? '--:--' : `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

const argv = process.argv.slice(2), o = {}, pos = [];
for (let i = 0; i < argv.length; i++) if (argv[i].startsWith('--')) o[argv[i].slice(2)] = argv[i + 1] === undefined || argv[i + 1].startsWith('--') ? true : argv[++i]; else pos.push(argv[i]);
if (pos[0] === 'test') {
  const ok = (c, t) => { if (!c) { console.error('FAIL ' + t); process.exit(1); } };
  ok(timeOf('0:42 too fast') === 42 && timeOf('1:02:05 x') === 3725 && timeOf('42s x') === 42 && timeOf('the music is loud') === null, 'reads times');
  ok(open({ notes: [{ done: '2026-12-07' }, {}] }).length === 1, 'counts open notes');
  console.log('notes self-test: ok'); process.exit(0);
}
const d = pos[0], f = d && path.join(d, 'project.json');
if (!f || !fs.existsSync(f)) { console.error('node scripts/notes.mjs <project folder> [add "0:42 note" | done N | --all]'); process.exit(1); }
const p = JSON.parse(fs.readFileSync(f, 'utf8')), save = () => fs.writeFileSync(f, JSON.stringify(p, null, 2) + '\n'), today = new Date().toISOString().slice(0, 10);
if (pos[1] === 'add') {
  const text = pos.slice(2).join(' ').trim(); if (!text) { console.error('Say the note: add "0:42 the map moves too fast"'); process.exit(1); }
  const n = (p.notes || []).length + 1; p.notes = [...(p.notes || []), { n, at: timeOf(text), note: text, by: o.by && o.by !== true ? String(o.by) : 'maker', date: today }]; save();
  console.log(`Note ${n} added${timeOf(text) === null ? ' (no time given: ask where in the film, if it is about one moment)' : ' at ' + clock(timeOf(text))}. ${open(p).length} open.`); process.exit(0);
}
if (pos[1] === 'done') {
  const x = (p.notes || []).find(n => n.n === +pos[2]); if (!x) { console.error(`No note ${pos[2]}.`); process.exit(1); }
  x.done = today; if (o.how && o.how !== true) x.how = String(o.how); save(); console.log(`Note ${x.n} done. ${open(p).length} open.`); process.exit(0);
}
const L = (o.all ? p.notes || [] : open(p)).slice().sort((a, b) => (a.at ?? 1e9) - (b.at ?? 1e9));
console.log(L.length ? L.map(n => `${String(n.n).padStart(3)}. ${clock(n.at)}  ${n.note.replace(/^\s*(\d+:)?\d+:\d{2}(\.\d+)?\s*|^\s*\d+(\.\d+)?\s*s\s+/, '')}  (${n.by})${n.done ? `  DONE ${n.done}${n.how ? ': ' + n.how : ''}` : ''}`).join('\n') + (o.all ? '' : `\n\nFix each, then: notes.mjs ${d} done <number> --how "what changed". The next stop waits for all of them.`) : 'No open notes.');
