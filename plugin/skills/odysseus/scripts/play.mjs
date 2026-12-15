#!/usr/bin/env node
// The playable route: a game made as one browser page, every promise in its brief checked by pressing keys in a headless
// browser, and real play recorded so the trailer is cut from the game itself, not from mock-ups.
//   node scripts/play.mjs brief <project> --title "..." --genre "..." --goal "..." --controls "..." --lose "..."
//        writes game/brief.md: one line per promise, each to get its check:  - [ ] what | keys: ArrowRight x20, Space | expect: s.x > s0.x
//   node scripts/play.mjs test <project>      opens game/index.html fresh for each line, presses its keys, compares the state
//        before (s0) and after (s), saves a screenshot, marks the line BUILT, BROKEN or MISSING (no check yet), ticks the brief
//        and writes game/playtest.md; exit 2 while any line is not built. A page error is never BUILT. Then the page once more at phone size
//        (390x844): nothing off the side, buttons 48 px or more, nothing loaded from outside. Frame speed here says nothing about a phone's
//   node scripts/play.mjs record <project> --keys "ArrowRight x60, Space, ArrowRight x30" [--out game/play.mp4] [--size 1280x720]
// The game's contract (guides/game.md, "Make the game"): it sets window.play = { state() { return {...} } } with the numbers the
// checks read, and window.film = { ready: Promise.resolve() } so Odysseus's browser knows it has loaded. Keys: "Name xN" holds
// the key for N frames; a bare name taps it. Space, Enter, Escape, ArrowLeft..., or a letter.
// Built from: Donchitos/Claude-Code-Game-Studios (MIT): a game brief whose lines are checked off by playing the build.
import './oops.js'; // plain-English errors
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { open } from './browser.mjs';

const KEY = { Space: [' ', 'Space'], Enter: ['Enter', 'Enter'], Escape: ['Escape', 'Escape'], Shift: ['Shift', 'ShiftLeft'] };
const keyOf = n => KEY[n] || (/^[a-z]$/i.test(n) ? [n.toLowerCase(), 'Key' + n.toUpperCase()] : [n, n]);
const seq = s => String(s || '').split(',').map(x => x.trim()).filter(Boolean).map(x => { const m = /^(\S+)(?:\s*x\s*(\d+))?$/i.exec(x); if (!m) throw Error(`cannot read the keys "${x}": write Name or Name xN`); return { name: m[1], frames: m[2] ? +m[2] : 2 } });
const ev = (type, name) => { const [key, code] = keyOf(name); return `(()=>{const e=new KeyboardEvent(${JSON.stringify(type)},{key:${JSON.stringify(key)},code:${JSON.stringify(code)},bubbles:true});(document.activeElement||document.body).dispatchEvent(e);return 1})()` };
async function press(b, steps, each) { for (const k of steps) { await b.run(ev('keydown', k.name)); for (let i = 0; i < k.frames; i++) { await b.run('paint()'); if (each) await each() } await b.run(ev('keyup', k.name)); await b.run('paint()') } }
const state = b => b.run('JSON.stringify(window.play&&typeof window.play.state==="function"?window.play.state():null)').then(JSON.parse);
const lines = t => t.split('\n').map((l, i) => { const m = /^- \[[ x!]\]\s+(.*)$/.exec(l); if (!m) return null; const [what, ...parts] = m[1].split(' | '), f = Object.fromEntries(parts.map(p => { const i = p.indexOf(':'); return [p.slice(0, i).trim(), p.slice(i + 1).trim()] })); return { i, what: what.trim(), keys: f.keys || '', expect: f.expect || '' } }).filter(Boolean);
const size = o => String(o.size || '1280x720').split('x').map(Number);

if (process.argv[1] && ((a, b) => { try { return fs.realpathSync(path.resolve(a)) === fs.realpathSync(b) } catch { return path.resolve(a) === b } })(process.argv[1], fileURLToPath(import.meta.url))) {
  try {
    const a = process.argv.slice(2), o = {}, pos = [];
    for (let i = 0; i < a.length; i++) if (a[i].startsWith('--')) o[a[i].slice(2)] = a[i + 1] === undefined || a[i + 1].startsWith('--') ? true : a[++i]; else pos.push(a[i]);
    const [cmd, proj] = pos; if (!['brief', 'test', 'record'].includes(cmd) || !proj || !fs.existsSync(proj)) throw Error('node scripts/play.mjs brief <project> --title --genre --goal --controls --lose | test <project> | record <project> --keys "..."');
    const G = path.join(proj, 'game'), B = path.join(G, 'brief.md'), page = path.join(G, 'index.html'); fs.mkdirSync(G, { recursive: true });
    if (cmd === 'brief') {
      const need = ['title', 'genre', 'goal', 'controls', 'lose'].filter(k => !o[k] || o[k] === true); if (need.length) throw Error(`the brief needs --${need.join(', --')}: ask the maker, all at once`);
      if (fs.existsSync(B) && !o.force) throw Error(`${B} exists (--force rewrites it)`);
      fs.writeFileSync(B, `# Game brief: ${o.title}\n\nGenre: ${o.genre}\nGoal: ${o.goal}\nControls: ${o.controls}\nLosing: ${o.lose}\n\n<!-- One line per promise. Give each its check before testing: keys pressed, then expect: a test on s (state after) and s0 (before),\n     both from window.play.state(). A line with no check is MISSING; it counts as not built. -->\n- [ ] The controls work as promised (${o.controls}) | keys:  | expect: \n- [ ] The goal can be reached: ${o.goal} | keys:  | expect: \n- [ ] Losing happens: ${o.lose} | keys:  | expect: \n- [ ] The look is the film's (palette and prompts from the chosen style) | keys:  | expect: \n`);
      console.log(`Wrote ${B}. Build game/index.html as one page in the film's look (guides/game.md, "Make the game"), give each line its keys and expect, then: node scripts/play.mjs test ${proj}`); process.exit(0);
    }
    if (!fs.existsSync(page)) throw Error(`no ${page}: the game is one page, game/index.html`);
    const url = pathToFileURL(path.resolve(page)).href, [W, H] = size(o);
    if (cmd === 'test') {
      if (!fs.existsSync(B)) throw Error(`no ${B}: node scripts/play.mjs brief ${proj} ... first`);
      const text = fs.readFileSync(B, 'utf8'), L = lines(text), out = [], shots = path.join(G, 'playtest'); fs.rmSync(shots, { recursive: true, force: true }); fs.mkdirSync(shots, { recursive: true });
      for (const [n, l] of L.entries()) {
        let mark = 'MISSING', why = 'no check yet: give it keys and expect';
        if (l.keys && l.expect) {
          const b = await open(url, W, H);
          try { const s0 = await state(b); if (s0 === null) { why = 'the game has no window.play.state()'; } else { await press(b, seq(l.keys)); const s = await state(b); fs.writeFileSync(path.join(shots, String(n + 1).padStart(2, '0') + '.jpg'), await b.shot());
              let ok; try { ok = !!new Function('s', 's0', `return (${l.expect})`)(s, s0) } catch (e) { ok = null; why = 'the expect line fails: ' + e.message }
              if (ok === true) { mark = 'BUILT'; why = '' } else if (ok === false) { mark = 'BROKEN'; why = `after ${l.keys}: ${JSON.stringify(s).slice(0, 120)} (before ${JSON.stringify(s0).slice(0, 120)})` } }
            if (b.errors.length) { if (mark === 'BUILT') mark = 'BROKEN'; why += (why ? '; ' : '') + 'page error: ' + b.errors[0]; } // a page that throws is not built, whatever the check says
          } finally { await b.close() }
        }
        out.push({ ...l, mark, why });
      }
      { // the same page at phone size: nothing off the side, every button big enough for a thumb, nothing loaded from outside, no error
        const b = await open(url, 390, 844); try { const p = JSON.parse(await b.run(`JSON.stringify({w:document.documentElement.scrollWidth,small:[...document.querySelectorAll('button,a[href],input,select,[role=button]')].map(e=>({r:e.getBoundingClientRect(),n:(e.innerText||e.id||e.tagName).trim().slice(0,24)})).filter(x=>x.r.width&&x.r.height&&(x.r.width<48||x.r.height<48)).map(x=>x.n+' '+Math.round(x.r.width)+'x'+Math.round(x.r.height)),out:performance.getEntriesByType('resource').map(x=>x.name).filter(x=>/^https?:/.test(x)&&!/^https?:\\/\\/(localhost|127\\.)/.test(x))})`));
          const wrong = [p.w > 391 && `${p.w} px wide on a 390 px phone`, p.small.length && `too small for a thumb (48 px): ${p.small.slice(0, 4).join(', ')}`, p.out.length && `loads from outside: ${p.out[0].slice(0, 80)}`, b.errors.length && 'page error: ' + b.errors[0]].filter(Boolean);
          fs.writeFileSync(path.join(shots, 'phone.jpg'), await b.shot()); out.push({ what: 'It fits a phone (390x844), with buttons a thumb can hit', mark: wrong.length ? 'BROKEN' : 'BUILT', why: wrong.join('; ') });
        } finally { await b.close() }
      }
      const T = text.split('\n'); for (const r of out) if (r.i !== undefined) T[r.i] = T[r.i].replace(/^- \[[ x!]\]/, r.mark === 'BUILT' ? '- [x]' : r.mark === 'BROKEN' ? '- [!]' : '- [ ]');
      fs.writeFileSync(B, T.join('\n'));
      const rep = out.map(r => `${r.mark.padEnd(8)}${r.what}${r.why ? '\n          ' + r.why : ''}`), built = out.filter(r => r.mark === 'BUILT').length;
      fs.writeFileSync(path.join(G, 'playtest.md'), `# Playtest ${new Date().toISOString().slice(0, 16).replace('T', ' ')}\n\n${built}/${out.length} built. Screenshots in game/playtest/.\n\n\`\`\`\n${rep.join('\n')}\n\`\`\`\n`);
      console.log(`${rep.join('\n')}\n\n${built}/${out.length} built. Report: ${path.join(G, 'playtest.md')}`); process.exit(built === out.length && out.length ? 0 : 2);
    }
    // record: real play for the trailer, one screenshot a frame at 30 fps
    const steps = seq(o.keys); if (!steps.length) throw Error('record needs --keys "ArrowRight x60, Space, ..."');
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ody-play-')), outF = o.out && o.out !== true ? o.out : path.join(G, 'play.mp4'); let f = 0;
    const b = await open(url, W, H);
    try { const grab = async () => fs.writeFileSync(path.join(tmp, String(f++).padStart(5, '0') + '.jpg'), await b.shot()); await grab(); await press(b, steps, grab); await grab() } finally { await b.close() }
    const q = spawnSync(process.env.ODYSSEUS_FFMPEG || 'ffmpeg', ['-v', 'error', '-y', '-framerate', '30', '-i', path.join(tmp, '%05d.jpg'), '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-vf', 'pad=ceil(iw/2)*2:ceil(ih/2)*2', outF], { encoding: 'utf8' });
    fs.rmSync(tmp, { recursive: true, force: true });
    if (q.error) throw Error('ffmpeg was not found, so no video was made: install ffmpeg (guides/tools/ffmpeg.md) and run it again');
    if (q.status) throw Error('ffmpeg could not make the video: ' + (q.stderr || '').trim().split('\n').pop());
    console.log(`Recorded ${f} frames of real play (${(f / 30).toFixed(1)} s) to ${outF}. The trailer is cut from this, not from mock-ups.`);
  } catch (e) { if (e?.code) throw e; throw Error(String(e?.message || e).trim().split(/\r?\n/).map(s => s.replace(/\.$/, '')).join('; ')) }
}
