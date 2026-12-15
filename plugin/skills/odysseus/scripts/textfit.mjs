#!/usr/bin/env node
// Can a viewer read every word? Steps through a film made as a page (film.html) and measures each piece of text where it really sits:
// is it on screen long enough to read, and is it ever cut off by the frame or by its own box?
//   node scripts/textfit.mjs film.html [--size 1080x1920] [--ignore ".caption,#counter"] [--allow 3.2-4.1,9-10]
//        too short   fully visible, longest stretch, for less than max(1.2 s, 0.6 + letters/14 + Chinese, Japanese and Korean characters/5)
//        cut off     over 3 px outside the frame during its longest rest, or over 2 px of it hidden by its own box
//        exit 2 on any; --ignore for captions and counters (captions have their own check), --allow for a meant moment
//   node scripts/textfit.mjs test
// Reads text that is on the page (HTML and SVG). Text painted into a canvas cannot be read here: use ocr.mjs on the finished film.
// Built from: the motionforge skill (MIT), its readcheck and textcheck tools; written again for our page contract, window.film.draw(t).
import './oops.js'; // plain-English errors
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { open, findBrowser, fileUrl } from './browser.mjs';

const CJK = /[぀-ヿ㐀-鿿가-힯]/g;
export const needs = t => { const c = (t.match(CJK) || []).length, l = t.replace(CJK, '').replace(/\s+/g, '').length; return Math.max(1.2, 0.6 + l / 14 + c / 5); };
// every text on the page now: what it says, how visible, whether it is inside the frame and its own box
const LOOK = ignore => `(()=>{const W=innerWidth,H=innerHeight,out=[],skip=${JSON.stringify(ignore)};const ids=window.__tf||(window.__tf=new Map());
for(const e of document.querySelectorAll('body *')){if(/^(SCRIPT|STYLE|NOSCRIPT|TITLE|CANVAS)$/i.test(e.tagName)||(skip&&e.closest(skip)))continue;
const own=[...e.childNodes].filter(n=>n.nodeType===3&&n.textContent.trim());if(!own.length)continue;const text=own.map(n=>n.textContent.trim()).join(' ').replace(/\\s+/g,' ');
const r=document.createRange();r.selectNodeContents(e);const b=r.getBoundingClientRect();if(b.width<1||b.height<1)continue;
let o=1,hid=0;for(let p=e;p&&p!==document.documentElement;p=p.parentElement){const s=getComputedStyle(p);if(s.display==='none'||s.visibility==='hidden'){o=0;break}o*=+s.opacity;
if(/hidden|clip/.test(s.overflowX+s.overflowY)){const q=p.getBoundingClientRect();hid=Math.max(hid,q.left-b.left,b.right-q.right,q.top-b.top,b.bottom-q.bottom)}}
if(o<.5)continue;if(!ids.has(e))ids.set(e,ids.size);out.push({id:ids.get(e),text,out:Math.max(-b.left,b.right-W,-b.top,b.bottom-H),hid,x:Math.round(b.x),y:Math.round(b.y)})}return JSON.stringify(out)})()`;

// samples: [{ t, texts: [{ id, text, out, hid, x, y }] }] every step seconds, to a list of faults
export function judge(samples, step, allow = []) {
  const by = new Map(); samples.forEach((s, i) => s.texts.forEach(x => { const k = x.id + '|' + x.text; (by.get(k) || by.set(k, []).get(k)).push({ i, t: s.t, ...x }); }));
  const runs = l => l.reduce((r, x) => { const last = r.at(-1); last && x.i === last.at(-1).i + 1 ? last.push(x) : r.push([x]); return r; }, []), long = r => r.reduce((a, b) => b.length > a.length ? b : a, []);
  const bad = [];
  for (const l of by.values()) {
    const text = l[0].text, seen = long(runs(l)), whole = long(runs(l.filter(x => x.out <= 3 && x.hid <= 2))), had = whole.length * step, at = (whole[0] || seen[0]).t;
    if (!/[\p{L}\p{N}]/u.test(text) || allow.some(([a, b]) => at >= a && at <= b)) continue;
    // where it rests: the spot it stays at longest. A text that never rests (a marquee) is judged on reading time alone
    const rest = long(seen.reduce((r, x) => { const p = r.at(-1)?.at(-1); p && Math.hypot(p.x - x.x, p.y - x.y) <= 1 ? r.at(-1).push(x) : r.push([x]); return r; }, [])), m = rest[rest.length >> 1];
    if (rest.length * step >= 0.3 && (m.out > 3 || m.hid > 2)) bad.push({ kind: 'cut off', at: m.t, text, why: m.out > 3 ? `${Math.round(m.out)} px outside the frame` : `${Math.round(m.hid)} px hidden by its own box` });
    else if (had < needs(text) - step) bad.push({ kind: 'too short', at, text, why: `readable for ${had.toFixed(1)} s, needs ${needs(text).toFixed(1)} s` });
  }
  return { texts: by.size, bad: bad.sort((a, b) => a.at - b.at) };
}
export async function textfit(file, { size = '1080x1920', ignore = '', allow = [], step = 0.1 } = {}) {
  const [w, h] = size.split('x').map(Number), b = await open(fileUrl(file), w, h), samples = [];
  try {
    const secs = await b.run('window.film.seconds'); if (!(secs > 0)) throw Error('the page has no window.film.seconds');
    for (let t = 0; t < secs - 1e-6; t += step) { await b.run(`Promise.resolve(window.film.draw(${t.toFixed(3)})).then(()=>1)`); samples.push({ t: +t.toFixed(2), texts: JSON.parse(await b.run(LOOK(ignore))) }); }
    return judge(samples, step, allow);
  } finally { await b.close(); }
}

if (process.argv[1] && ((a, b) => { try { return fs.realpathSync(path.resolve(a)) === fs.realpathSync(b) } catch { return path.resolve(a) === b } })(process.argv[1], fileURLToPath(import.meta.url))) {
  const a = process.argv.slice(2), o = {}, pos = []; for (let i = 0; i < a.length; i++) a[i].startsWith('--') ? o[a[i].slice(2)] = a[++i] : pos.push(a[i]);
  if (pos[0] === 'test') {
    const ok = (c, t) => { if (!c) { console.error('FAIL ' + t); process.exitCode = 1; } };
    ok(needs('Hi') === 1.2 && Math.abs(needs('a'.repeat(28)) - 2.6) < 1e-9 && Math.abs(needs('漢'.repeat(10)) - 2.6) < 1e-9, 'reading time');
    if (findBrowser()) {
      const d = fs.mkdtempSync(path.join(os.tmpdir(), 'textfit-')), f = path.join(d, 'film.html');
      fs.writeFileSync(f, `<!doctype html><style>body{margin:0}div{position:absolute;white-space:nowrap;font:30px sans-serif}</style><div id=a style="left:20px;top:20px">A title held for long</div><div id=b style="left:20px;top:90px;font-size:12px">This long sentence flashes past far too quickly to read</div><div id=c style="left:330px;top:200px">Runs off the side</div><div style="left:20px;top:300px;width:60px;overflow:hidden">Hidden by its box</div><script>window.film={seconds:4,ready:Promise.resolve(),draw(t){b.style.opacity=t>1&&t<1.8?1:0}}</script>`);
      const r = await textfit(f, { size: '400x700' }), has = (k, t) => r.bad.some(x => x.kind === k && x.text.startsWith(t));
      ok(r.texts === 4, 'four texts read, got ' + r.texts); ok(!r.bad.some(x => x.text.startsWith('A title')), 'a held title passes'); ok(has('too short', 'This long'), 'a flash of text is refused'); ok(has('cut off', 'Runs off'), 'text off the frame is refused'); ok(has('cut off', 'Hidden by'), 'text cut by its box is refused');
      fs.rmSync(d, { recursive: true, force: true });
    }
    if (!process.exitCode) console.log('ok'); process.exit();
  }
  if (!pos[0]) { console.error('node scripts/textfit.mjs film.html [--size 1080x1920] [--ignore ".caption"] [--allow 3.2-4.1]'); process.exit(1); }
  const r = await textfit(pos[0], { size: o.size, ignore: o.ignore, allow: String(o.allow || '').split(',').filter(Boolean).map(x => x.split('-').map(Number)) });
  for (const x of r.bad) console.log(`REFUSED ${x.at.toFixed(1)} s, ${x.kind}: "${x.text.slice(0, 60)}" (${x.why})`);
  console.log(r.texts ? `${r.texts} texts read, ${r.bad.length} to fix.` : 'No text on this page to read: if its words are painted into a canvas, run ocr.mjs on the finished film.'); process.exit(r.bad.length ? 2 : 0);
}
