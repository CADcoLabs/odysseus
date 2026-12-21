#!/usr/bin/env node
// Long runs that survive a closed chat: leases (one worker per stage or loop at a time), a guarded heartbeat (work only when
// something changed and nobody is waiting on the maker) and a recovery card (where the work stands, in one short read).
// Ideas from LoopX (loopx-project/loopx, Apache-2.0), written in our own words. See guides/long-runs.md.
//   node scripts/guard.mjs lease take <folder> <name> [--ttl 2h] [--holder <id>] [--force]   take a lease; a live one held by another is refused (exit 2)
//   node scripts/guard.mjs lease release <folder> <name> [--holder <id>] [--force]           give it back (another holder's live lease needs --force)
//   node scripts/guard.mjs lease list <folder>                                                every lease in the folder, live or expired
//   node scripts/guard.mjs card <folder> [--loop <name>]                                      the recovery card, with the lease line read live
//   node scripts/guard.mjs fingerprint <folder>                                               what the heartbeat compares (files and project.json)
//   node scripts/guard.mjs --test
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

export const DEFAULT_TTL = 2 * 3600000, BEAT = '.heartbeat.json', CARD = 'card.md';
const J = f => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };
const iso = t => new Date(t).toISOString();
export const local = t => { if (!t) return '-'; const d = new Date(t), z = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())} ${z(d.getHours())}:${z(d.getMinutes())}`; };
export function ttlMs(s) { if (typeof s === 'number') return s; const m = String(s || '').trim().match(/^(\d+(?:\.\d+)?)\s*(s|m|h|d)$/i); if (!m) throw new Error(`"${s}" is not a lease time: write 90s, 30m, 2h or 1d`); return +m[1] * { s: 1e3, m: 6e4, h: 36e5, d: 864e5 }[m[2].toLowerCase()]; }

// ---- who is asking: --holder, then ODYSSEUS_HOLDER, then the chat's id, then user@machine (two chats on one machine
// with no id look the same; give each its own ODYSSEUS_HOLDER when that matters)
export const holderId = h => (h && h !== true ? String(h) : '') || process.env.ODYSSEUS_HOLDER || process.env.CLAUDE_CODE_SESSION_ID || `${(() => { try { return os.userInfo().username; } catch { return 'someone'; } })()}@${os.hostname()}`;

// ---- leases: <folder>/.leases/<name>.json, one per stage or loop
const safe = n => String(n).replace(/[^a-z0-9._-]+/gi, '-');
export const leaseFile = (dir, name) => path.join(dir, '.leases', safe(name) + '.json');
export const readLease = (dir, name) => J(leaseFile(dir, name));
export const isLive = (L, now = Date.now()) => !!L && Date.parse(L.expires) > now;
const logTo = (dir, line) => { fs.mkdirSync(path.join(dir, '.leases'), { recursive: true }); fs.appendFileSync(path.join(dir, '.leases', 'log.txt'), line + '\n'); };
export const refusal = (L, name) => `${L.holder} holds ${name} until ${local(L.expires)} (since ${local(L.started)}, ${L.host || 'this machine'}). Wait for it to finish or expire; only when that holder is surely gone: guard.mjs lease release <folder> ${name} --force.`;

export function take(dir, name, { holder, ttl = DEFAULT_TTL, now = Date.now(), force = false } = {}) {
  holder = holderId(holder); const f = leaseFile(dir, name), cur = readLease(dir, name), live = isLive(cur, now);
  if (live && cur.holder !== holder && !force) return { ok: false, lease: cur, say: refusal(cur, name) };
  const took = !cur ? 'new' : cur.holder === holder ? 'renewed' : live ? 'forced' : 'expired';
  const L = { name: String(name), holder, started: took === 'renewed' && live ? cur.started : iso(now), expires: iso(now + ttlMs(ttl)), pid: process.pid, host: os.hostname() };
  fs.mkdirSync(path.dirname(f), { recursive: true });
  if (took === 'new') { try { fs.writeFileSync(f, JSON.stringify(L, null, 2) + '\n', { flag: 'wx' }); } catch (e) { if (e.code === 'EEXIST') return take(dir, name, { holder, ttl, now, force }); throw e; } } // two takers at once: the second reads the first's lease
  else { const tmp = f + '.' + process.pid; fs.writeFileSync(tmp, JSON.stringify(L, null, 2) + '\n'); fs.renameSync(tmp, f); }
  if (took === 'expired' || took === 'forced') logTo(dir, `${iso(now)} ${holder} took over ${name} from ${cur.holder} (${took === 'expired' ? 'its lease expired ' + cur.expires : 'forced while it ran until ' + cur.expires})`);
  return { ok: true, lease: L, took, from: cur };
}
export function release(dir, name, { holder, force = false, now = Date.now() } = {}) {
  holder = holderId(holder); const cur = readLease(dir, name);
  if (!cur) return { ok: true, say: `No lease on ${name}.` };
  if (isLive(cur, now) && cur.holder !== holder && !force) return { ok: false, say: refusal(cur, name) };
  fs.rmSync(leaseFile(dir, name), { force: true });
  if (cur.holder !== holder) logTo(dir, `${iso(now)} ${holder} released ${name}, held by ${cur.holder}${isLive(cur, now) ? ' (forced)' : ' (expired)'}`);
  return { ok: true, say: `Released ${name} (held by ${cur.holder}).` };
}
export function list(dir, now = Date.now()) {
  const d = path.join(dir, '.leases'); if (!fs.existsSync(d)) return [];
  return fs.readdirSync(d).filter(x => x.endsWith('.json')).map(x => J(path.join(d, x))).filter(Boolean).map(L => ({ ...L, live: isLive(L, now) }));
}
// one line for a card: the live leases, or none
export const leaseLine = (dir, names) => { const L = list(dir).filter(x => x.live && (!names || names.includes(x.name))); return L.length ? L.map(x => `${x.name} by ${x.holder} until ${local(x.expires)}`).join('; ') : 'none'; };

// ---- the heartbeat: a fingerprint of what a run reads. Text files by their content (an unchanged rewrite is no change),
// everything else by size and time. Dot files, the card, the progress page and the loop's own files are never inputs.
const TEXT = /\.(json|md|txt|csv|srt|vtt|ya?ml|html?)$/i, SKIP = /^(\.|node_modules$|card\.md$|progress\.html$|loops\.json$|loops$)/;
export function fingerprint(dir, { watch } = {}) {
  const h = crypto.createHash('sha1'), pj = crypto.createHash('sha1'); let n = 0;
  const add = (f, rel) => { let st; try { st = fs.statSync(f); } catch { h.update(rel + ':gone\n'); return; }
    if (st.isDirectory()) { for (const e of fs.readdirSync(f).sort()) if (!SKIP.test(e) && n < 20000) add(path.join(f, e), rel + '/' + e); return; }
    n++; if (TEXT.test(f) && st.size < 262144) { const b = fs.readFileSync(f); h.update(rel + ':' + crypto.createHash('sha1').update(b).digest('hex') + '\n'); if (rel === '/project.json') pj.update(b); }
    else h.update(`${rel}:${st.size}:${Math.round(st.mtimeMs)}\n`); };
  if (watch && watch.length) for (const w of watch) add(path.join(dir, w), '/' + w.replace(/\\/g, '/'));
  else add(dir, '');
  return { all: h.digest('hex').slice(0, 16), pj: pj.digest('hex').slice(0, 16), files: n };
}
export const readBeat = dir => J(path.join(dir, BEAT)) || {};
export const writeBeat = (dir, b) => fs.writeFileSync(path.join(dir, BEAT), JSON.stringify({ ...b, at: new Date().toISOString() }, null, 2) + '\n');
// the decision, in order: --force runs; someone else holds the work; the maker owes an answer; nothing changed; else run
export function decide({ force, held, waiting, same }) {
  if (force) return { run: true };
  if (held) return { run: false, say: `skip: ${held}` };
  if (waiting) return { run: false, say: `skip: waiting on the maker for ${waiting}` };
  if (same) return { run: false, say: 'skip: nothing changed' };
  return { run: true };
}

// ---- the recovery card: under 15 lines, rewritten by every run, read first by a fresh session
export const FIELDS = [['goal', 'Goal'], ['done', 'Done when'], ['evidence', 'Last evidence'], ['next', 'Next step'], ['waiting', 'Waiting on'], ['lease', 'Lease']];
export function writeCard(file, title, f) {
  const one = x => String(x ?? '-').replace(/\s+/g, ' ').trim().slice(0, 240) || '-';
  const L = [`# ${title}`, `Rewritten ${local(Date.now())} by ${f.by || 'a run'}; read this first to pick the work up.`, '', ...FIELDS.map(([k, n]) => `- **${n}:** ${one(f[k])}`)];
  fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, L.join('\n') + '\n'); return L.length;
}
// the card as saved, with its lease line read live (a lease taken or released since the card was written shows as it is now)
export function cardText(file, dir, names) {
  if (!fs.existsSync(file)) return '';
  return fs.readFileSync(file, 'utf8').trim().replace(/^- \*\*Lease:\*\* .*$/m, `- **Lease:** ${leaseLine(dir, names)}`);
}

// ---- the self-test and the command line
const me = fileURLToPath(import.meta.url);
if (process.argv[1] && ((a, b) => { try { return fs.realpathSync(path.resolve(a)) === fs.realpathSync(b); } catch { return path.resolve(a) === b; } })(process.argv[1], me)) {
  const argv = process.argv.slice(2), o = {}, pos = [];
  for (let i = 0; i < argv.length; i++) if (argv[i].startsWith('--')) o[argv[i].slice(2)] = argv[i + 1] === undefined || argv[i + 1].startsWith('--') ? true : argv[++i]; else pos.push(argv[i]);
  const die = (m, c = 1) => { console.error(m); process.exit(c); };
  if (o.test || pos[0] === 'test') {
    const t = fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()), 'guard-')), ok = (c, m) => { if (!c) { fs.rmSync(t, { recursive: true, force: true }); die('FAIL ' + m); } };
    const T = Date.parse('2027-01-04T08:00:00Z');
    // leases: a second holder is refused, the same holder renews, an expired lease is taken over and logged, release
    ok(take(t, 'script', { holder: 'a', now: T }).took === 'new', 'a new lease is taken');
    const r2 = take(t, 'script', { holder: 'b', now: T + 6e4 }); ok(!r2.ok && /a holds script until/.test(r2.say), 'a second holder is refused with who and until when');
    ok(take(t, 'script', { holder: 'a', now: T + 6e4 }).took === 'renewed', 'the same holder renews');
    const r3 = take(t, 'script', { holder: 'b', now: T + 3 * 36e5 }); ok(r3.ok && r3.took === 'expired' && /b took over script from a/.test(fs.readFileSync(path.join(t, '.leases', 'log.txt'), 'utf8')), 'an expired lease is taken over and the takeover logged');
    ok(!release(t, 'script', { holder: 'a', now: T + 3 * 36e5 }).ok && release(t, 'script', { holder: 'b' }).ok && !readLease(t, 'script'), 'only the holder releases a live lease');
    ok(take(t, 'x', { holder: 'a', ttl: '1s', now: Date.now() - 5000 }).ok && !list(t)[0].live && leaseLine(t) === 'none','list shows an expired lease as not live');
    ok((() => { try { ttlMs('soon'); return false; } catch (e) { return /lease time/.test(e.message); } })(), 'a bad lease time is refused in plain words');
    // the heartbeat: unchanged is a skip, a changed watched file runs, an identical rewrite is no change, the maker's wait skips, --force runs
    fs.writeFileSync(path.join(t, 'project.json'), '{"a":1}'); fs.writeFileSync(path.join(t, 'notes.txt'), 'one');
    const f1 = fingerprint(t); fs.writeFileSync(path.join(t, CARD), 'card'); fs.writeFileSync(path.join(t, 'progress.html'), 'x'); writeBeat(t, { fp: f1.all });
    ok(fingerprint(t).all === f1.all, 'the card, the progress page and dot files are not inputs');
    fs.writeFileSync(path.join(t, 'notes.txt'), 'one'); ok(fingerprint(t).all === f1.all, 'rewriting a text file with the same words is no change');
    fs.writeFileSync(path.join(t, 'notes.txt'), 'two!'); const f2 = fingerprint(t); ok(f2.all !== f1.all && f2.pj === f1.pj, 'a changed file changes the fingerprint, project.json is tracked on its own');
    ok(fingerprint(t, { watch: ['project.json'] }).all !== f2.all, 'a watch list narrows the inputs');
    ok(decide({ same: true }).say === 'skip: nothing changed' && decide({ same: false }).run && /waiting on the maker for their OK/.test(decide({ waiting: 'their OK', same: false }).say) && decide({ force: true, same: true, waiting: 'x' }).run && /^skip: b holds/.test(decide({ held: 'b holds it' }).say), 'decide: unchanged skips, changed runs, the maker\'s wait skips, --force runs');
    // the card: every field, under 15 lines, the lease line read live
    const cf = path.join(t, CARD), n = writeCard(cf, 'Card: test', { by: 'guard --test', goal: 'g', done: 'd', evidence: 'e', next: 'n', waiting: 'nothing', lease: 'stale' });
    take(t, 'idea', { holder: 'chat-1' }); const txt = cardText(cf, t);
    ok(n <= 15 && FIELDS.every(([, f]) => txt.includes(`**${f}:**`)) && /Lease:\*\* idea by chat-1/.test(txt), 'the card has every field, stays short and shows the live lease');
    fs.rmSync(t, { recursive: true, force: true }); console.log('guard self-test: ok'); process.exit(0);
  }
  const [cmd, sub, ...rest] = pos;
  if (cmd === 'lease') {
    const dir = path.resolve(rest[0] || (sub === 'list' ? '.' : die('guard.mjs lease take|release <folder> <name> | list <folder>'))); if (sub === 'list') { const L = list(path.resolve(rest[0] || '.')); console.log(L.length ? L.map(x => `${x.name}: ${x.holder}, ${x.live ? 'until' : 'expired'} ${local(x.expires)} (since ${local(x.started)}, ${x.host})`).join('\n') : 'No leases.'); process.exit(0); }
    const name = rest[1] || die(`guard.mjs lease ${sub} <folder> <name>`);
    if (sub === 'take') { let r; try { r = take(dir, name, { holder: o.holder, ttl: o.ttl && o.ttl !== true ? o.ttl : DEFAULT_TTL, force: !!o.force }); } catch (e) { die(e.message); } if (!r.ok) die('Refused: ' + r.say, 2); console.log(`${r.took === 'new' ? 'Took' : r.took === 'renewed' ? 'Renewed' : 'Took over'} ${name} for ${r.lease.holder} until ${local(r.lease.expires)}${r.from && r.took !== 'renewed' ? ` (from ${r.from.holder}; logged in .leases/log.txt)` : ''}.`); process.exit(0); }
    if (sub === 'release') { const r = release(dir, name, { holder: o.holder, force: !!o.force }); if (!r.ok) die('Refused: ' + r.say, 2); console.log(r.say); process.exit(0); }
    die('guard.mjs lease take|release|list');
  }
  if (cmd === 'card') { const dir = path.resolve(sub || '.'), f = o.loop && o.loop !== true ? path.join(dir, 'loops', String(o.loop), CARD) : path.join(dir, CARD); console.log(cardText(f, dir, o.loop && o.loop !== true ? ['loop-' + o.loop] : undefined) || `No card yet in ${f}: agents.mjs go (a project) or loops.mjs run (a loop) writes it.`); process.exit(0); }
  if (cmd === 'fingerprint') { const dir = path.resolve(sub || '.'), f = fingerprint(dir), b = readBeat(dir); console.log(`${f.files} files, fingerprint ${f.all}, project.json ${f.pj}. Last run: ${b.fp ? (b.fp === f.all ? 'the same (a heartbeat would skip)' : 'different (a heartbeat would run)') : 'none recorded'}.`); process.exit(0); }
  console.log(fs.readFileSync(me, 'utf8').split('\n').filter(l => l.startsWith('//   node')).map(l => l.slice(3)).join('\n'));
}
