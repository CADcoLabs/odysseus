// node tools/ready.mjs           rebuild every generated file (docs/, plugin files, README, the home page) and run the checks
// node tools/ready.mjs --hook    the same, then refuse (exit 1) if a rebuilt file differs from what is committed (the pre-push hook)
// node tools/ready.mjs --changed self-tests of the scripts this branch changed, also in Mac mode: fast rounds while fixing
// node tools/ready.mjs --full    also run the harness test, as the pull request checks do, and every self-test that uses an
//                                optional ffmpeg filter again in Mac mode (ODYSSEUS_FFMPEG_AS=mac: no drawtext, libass or zscale)
// Every run checks for platform traps first (tools/portable.mjs): the reds only CI used to find. LESSONS.md has why.
// One command so a branch never reaches main with stale generated files: that was most of the red checks in December 2026.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnArgsSync } from '../plugin/skills/odysseus/scripts/spawnargs.mjs';
const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const hook = process.argv.includes('--hook'), full = process.argv.includes('--full'), changedOnly = process.argv.includes('--changed');
const run = (what, cmd, args, cwd = root) => {
  process.stdout.write(what + '... ');
  const r = spawnArgsSync(cmd, args, { cwd, encoding: 'utf8' }); // npm is a .cmd on Windows: quoted, never split
  if (r.status !== 0) { console.log('FAILED\n' + (r.stdout || '') + (r.stderr || '')); process.exit(1); }
  console.log('ok');
};
run('Building the gallery, guides and plugin files', process.execPath, ['tools/build.mjs']);
if (fs.existsSync(path.join(root, 'site/node_modules'))) run('Building the home page', 'npm', ['run', 'build'], path.join(root, 'site'));
else console.log('Home page not rebuilt: run "npm ci" in site/ once, then this again. (The site check on the pull request will catch it otherwise.)');
run('Checking the styles and links', process.execPath, ['tools/check.mjs']);
run('Checking the summit coverage', process.execPath, ['tools/coverage.mjs']);
run('Checking for platform traps (Linux, Mac, Windows)', process.execPath, ['tools/portable.mjs']);
run('Checking the media map (core gaps and open rows only go down)', process.execPath, ['tools/checkmap.mjs']);
// the self-tests worth a second run in Mac mode: scripts that ask for an optional ffmpeg filter
const SCRIPTS = 'plugin/skills/odysseus/scripts', selfTested = f => { try { return /=== 'test'|case 'test'/.test(fs.readFileSync(path.join(root, f), 'utf8')) } catch { return false } };
const usesOptional = f => { try { return /from '\.\/drawtext\.mjs'/.test(fs.readFileSync(path.join(root, f), 'utf8')) } catch { return false } };
const selfTest = (f, mac) => { process.stdout.write(`  ${path.basename(f)} self-test${mac ? ' (Mac mode)' : ''}... `); const r = spawnSync(process.execPath, [f, 'test'], { cwd: root, encoding: 'utf8', timeout: 900000, env: { ...process.env, ...(mac ? { ODYSSEUS_FFMPEG_AS: 'mac' } : {}) } }); if (r.status !== 0) { console.log('FAILED\n' + ((r.stdout || '') + (r.stderr || '')).slice(-1500)); process.exit(1); } console.log('ok'); };
if (changedOnly) {
  const base = spawnSync('git', ['merge-base', 'HEAD', 'origin/main'], { cwd: root, encoding: 'utf8' }).stdout.trim();
  const names = [...new Set([...spawnSync('git', ['diff', '--name-only', base], { cwd: root, encoding: 'utf8' }).stdout.split('\n'), ...spawnSync('git', ['ls-files', '--others', '--exclude-standard', SCRIPTS], { cwd: root, encoding: 'utf8' }).stdout.split('\n')])].filter(f => f.startsWith(SCRIPTS + '/') && /\.mjs$/.test(f) && fs.existsSync(path.join(root, f)));
  const tests = names.filter(selfTested);
  console.log(`Self-tests of the ${tests.length} changed script${tests.length === 1 ? '' : 's'} with one (${names.length} changed):`);
  for (const f of tests) { selfTest(f, false); if (usesOptional(f)) selfTest(f, true); }
  console.log('Fast round done. Before the push: node tools/ready.mjs --full');
}
if (full) {
  run('Running the harness test', process.execPath, ['tools/harness-test.mjs']);
  const macs = fs.readdirSync(path.join(root, SCRIPTS)).map(f => SCRIPTS + '/' + f).filter(f => /\.mjs$/.test(f) && usesOptional(f) && selfTested(f));
  console.log(`Mac mode: ${macs.length} self-tests that use an optional ffmpeg filter, again as Homebrew's ffmpeg would run them:`);
  for (const f of macs) selfTest(f, true);
}
const changed = spawnSync('git', ['status', '--porcelain', '--', 'docs', 'plugin', 'README.md', '.claude-plugin'], { cwd: root, encoding: 'utf8' }).stdout.trimEnd();
if (!changed) { console.log('\nReady: every generated file matches what is committed.'); process.exit(0); }
console.log('\nThese generated files changed when rebuilt:\n' + changed.split('\n').slice(0, 15).join('\n') + (changed.split('\n').length > 15 ? '\n...' : ''));
if (hook) { console.log('\nPush stopped: commit the rebuilt files, then push again. (The checks on GitHub would fail on them.)'); process.exit(1); }
console.log('\nCommit them with your change.');
