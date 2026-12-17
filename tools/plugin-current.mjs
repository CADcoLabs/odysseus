// node tools/plugin-current.mjs : is the Odysseus a chat loads the one on main?
// A chat loads the plugin copy named in ~/.claude/plugins/installed_plugins.json (odysseus@odysseus), not this repo.
// That copy only moves when the maker (or the release chat, after a merge) runs the two update commands below,
// so it falls behind main without anyone noticing. This prints one line and exits 1 when it is behind.
//   node tools/plugin-current.mjs           check: ok, or FAIL with the two commands that fix it
//   node tools/plugin-current.mjs --update  run those two commands, then check again
//   node tools/plugin-current.mjs --copy <folder>  refresh one project copy (only with its owner's yes)
//   node tools/plugin-current.mjs test      self-test
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const ID = 'odysseus@odysseus';
const FIX = 'claude plugin marketplace update odysseus, then claude plugin update odysseus@odysseus, then start a new chat';
const plugins = () => process.env.ODYSSEUS_PLUGINS_FILE || path.join(os.homedir(), '.claude', 'plugins', 'installed_plugins.json');

export function installed(file = plugins()) {
  if (!fs.existsSync(file)) return null;
  const j = JSON.parse(fs.readFileSync(file, 'utf8')), e = (j.plugins || j)[ID];
  const one = Array.isArray(e) ? e[0] : e;
  return one ? { version: one.version, path: one.installPath } : null;
}

export function mainVersion() {
  if (process.env.ODYSSEUS_MAIN_VERSION) return process.env.ODYSSEUS_MAIN_VERSION;
  const q = spawnSync('git', ['show', 'origin/main:plugin/skills/odysseus/VERSION'], { cwd: root, encoding: 'utf8', timeout: 30000 });
  if (q.status === 0 && q.stdout.trim()) return q.stdout.trim();
  return fs.readFileSync(path.join(root, 'plugin', 'skills', 'odysseus', 'VERSION'), 'utf8').trim();
}

// Other copies: a project's .claude/skills/odysseus (a chat run from that folder loads it, not the plugin)
// and the one under Downloads\Claude Skills. They are plain folders a chat may be using mid-film, so this
// never changes them by itself: it warns, and --copy <folder> refreshes one when its owner says yes.
export function copies(start = [root, process.cwd()], home = os.homedir()) {
  const found = new Map(), add = d => { const v = path.join(d, 'VERSION'); if (fs.existsSync(v)) { const r = fs.realpathSync(d); found.set(r.toLowerCase(), { path: r, version: fs.readFileSync(v, 'utf8').trim() }); } }; // a junction (Downloads\Claude Skills) is the same copy, listed once by its real folder
  for (let d of start) for (; ; d = path.dirname(d)) { add(path.join(d, '.claude', 'skills', 'odysseus')); if (path.dirname(d) === d) break; }
  for (const d of [path.join(home, 'Downloads', 'Claude Skills'), path.join(home, '.claude')]) add(path.join(d, d.endsWith('.claude') ? '' : '.claude', 'skills', 'odysseus'));
  for (const d of (process.env.ODYSSEUS_COPIES || '').split(path.delimiter).filter(Boolean)) add(d);
  return [...found.values()];
}

export function copyLines(list, main) {
  return list.map(c => behind(c.version, main)
    ? `WARN ${c.path} is Odysseus ${c.version}, main is ${main}: chats started in that folder load it. When no film is running there: node tools/plugin-current.mjs --copy "${c.path}"`
    : `ok   ${c.path} is Odysseus ${c.version}`);
}

const num = v => String(v).split('.').map(n => +n || 0);
export function behind(a, b) { const x = num(a), y = num(b); for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] < y[i]; return false; }

export function verdict(inst, main) {
  if (!inst) return { code: 0, line: `ok   Odysseus is not installed as a plugin here (nothing to keep current)` };
  if (behind(inst.version, main)) return { code: 1, line: `FAIL chats load Odysseus ${inst.version}, main is ${main}: run ${FIX}` };
  return { code: 0, line: `ok   chats load Odysseus ${inst.version}, main is ${main}` };
}

function selfTest() {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'plugin-current-')), f = path.join(tmp, 'installed_plugins.json');
  const put = v => fs.writeFileSync(f, JSON.stringify({ version: 2, plugins: { [ID]: [{ scope: 'user', installPath: '/x/' + v, version: v }] } }));
  const fail = m => { console.error('FAIL plugin-current: ' + m); process.exit(1) };
  put('3.110.0'); let r = verdict(installed(f), '3.120.0'); if (r.code !== 1 || !/3\.110\.0.*3\.120\.0.*plugin update/.test(r.line)) fail('a copy behind main passed: ' + r.line);
  put('3.120.0'); r = verdict(installed(f), '3.120.0'); if (r.code !== 0) fail('a current copy failed: ' + r.line);
  put('3.9.0'); if (verdict(installed(f), '3.10.0').code !== 1) fail('3.9.0 was read as newer than 3.10.0');
  if (verdict(installed(path.join(tmp, 'none.json')), '3.120.0').code !== 0) fail('no install should not fail');
  // a stale project copy (Jett's folder was 3.112.0 while the plugin was 3.120.0) is found and warned, never changed
  const proj = path.join(tmp, 'film', '.claude', 'skills', 'odysseus'), deep = path.join(tmp, 'film', 'shots', 'a');
  fs.mkdirSync(proj, { recursive: true }); fs.mkdirSync(deep, { recursive: true }); fs.writeFileSync(path.join(proj, 'VERSION'), '3.112.0\n');
  const got = copies([deep], path.join(tmp, 'nohome'));
  if (got.length !== 1 || got[0].version !== '3.112.0') fail('a project copy above the folder was not found: ' + JSON.stringify(got));
  const w = copyLines(got, '3.120.0')[0];
  if (!/^WARN .*3\.112\.0.*3\.120\.0.*--copy/.test(w)) fail('a stale project copy was not warned: ' + w);
  if (fs.readFileSync(path.join(proj, 'VERSION'), 'utf8').trim() !== '3.112.0') fail('the check changed a project copy');
  fs.writeFileSync(path.join(proj, 'VERSION'), '3.120.0\n');
  if (!/^ok /.test(copyLines(copies([deep], path.join(tmp, 'nohome')), '3.120.0')[0])) fail('a current project copy was warned');
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log('plugin-current self-test: ok');
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (process.argv[2] === 'test') { selfTest(); process.exit(0); }
  if (process.argv.includes('--update')) {
    for (const a of [['plugin', 'marketplace', 'update', 'odysseus'], ['plugin', 'update', ID]]) {
      const q = spawnSync('claude', a, { stdio: 'inherit', timeout: 300000, shell: process.platform === 'win32' }); // portable-ok: fixed words, no paths
      if (q.status !== 0) { console.log(`FAIL claude ${a.join(' ')} did not finish (exit ${q.status}); run it by hand`); process.exit(1); }
    }
  }
  const main = mainVersion(), ci = process.argv.indexOf('--copy');
  if (ci > 0) { // refresh one copy from the installed plugin; files are overwritten, nothing is deleted
    const dest = process.argv[ci + 1], inst = installed(), src = inst && path.join(inst.path, 'skills', 'odysseus');
    if (!dest || !fs.existsSync(path.join(dest, 'VERSION'))) { console.log(`FAIL --copy needs an Odysseus folder (one with a VERSION file)`); process.exit(1); }
    if (!src || !fs.existsSync(src) || behind(inst.version, main)) { console.log(`FAIL the installed plugin is not current; run --update first`); process.exit(1); }
    fs.cpSync(src, dest, { recursive: true, force: true });
  }
  const r = verdict(installed(), main);
  console.log(r.line);
  for (const l of copyLines(copies(), main)) console.log(l);
  process.exit(r.code);
}
