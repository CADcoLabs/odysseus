#!/usr/bin/env node
// A product film from the real page: the whole page as one sharp picture, its cards and buttons cut out, the same page with those places
// empty (so a card can fly into its own slot), and a map of where everything sits. The camera then moves over the page in code.
//   node scripts/pageshots.mjs <url or page.html> --out <folder> [--pick ".card,#cta"] [--size 1920x1080] [--scale 2] [--wait 600]
//        page.png, empty.png (with --pick), cut/01.png ..., layout.json: { page: {w, h, scale}, items: [{ pick, file, x, y, w, h, text }] } in page pixels
//   node scripts/pageshots.mjs test
// Only pages the maker owns or may film, showing made-up data: a real customer's name, email or numbers never reach a picture.
// The camera over it: guides/code-film.md, "A film from a real page". Text soft in a close-up: capture again with --scale 4.
// Built from: Vincentwei1021/video-shotcraft (Apache-2.0), its capture method and page camera; written again for our own browser driver.
import './oops.js'; // plain-English errors
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { openPage, findBrowser } from './browser.mjs';

const MAX = 16000; // the tallest picture a browser draws in one go, in real pixels
export async function pageshots(target, out, { pick = '', size = '1920x1080', scale = 2, wait = 600 } = {}) {
  const [W, H] = size.split('x').map(Number); if (!(W > 0 && H > 0)) throw Error('--size is WIDTHxHEIGHT, as in 1920x1080'); if (!(scale >= 1 && scale <= 4)) throw Error('--scale is 1 to 4');
  const url = /^(https?|file):/.test(target) ? target : pathToFileURL(path.resolve(target)).href; if (url.startsWith('file:') && !fs.existsSync(fileURLToPath(url.split(/[?#]/)[0]))) throw Error('no such page: ' + target);
  const b = await openPage(url, W, H); fs.mkdirSync(path.join(out, 'cut'), { recursive: true });
  const snap = async (clip, clear) => { if (clear) await b.send('Emulation.setDefaultBackgroundColorOverride', { color: { r: 0, g: 0, b: 0, a: 0 } });
    const d = await b.send('Page.captureScreenshot', { format: 'png', clip: { ...clip, scale }, captureBeyondViewport: true }); if (clear) await b.send('Emulation.setDefaultBackgroundColorOverride', {}); return Buffer.from(d.data, 'base64'); };
  try {
    for (let i = 0; b.busy() && i < 100; i++) await new Promise(r => setTimeout(r, 100)); // quiet network, 10 s at most
    await new Promise(r => setTimeout(r, +wait));
    const page = await b.run('({w:document.documentElement.clientWidth,h:Math.max(document.documentElement.scrollHeight,document.body.scrollHeight)})');
    const h = Math.min(page.h, Math.floor(MAX / scale)), items = [], picks = String(pick).split(',').map(s => s.trim()).filter(Boolean);
    fs.writeFileSync(path.join(out, 'page.png'), await snap({ x: 0, y: 0, width: page.w, height: h }));
    // one piece at a time with everything round it unpainted, so a cut-out has nothing behind it (what the page itself hides stays hidden)
    if (picks.length) await b.run(`(()=>{const s=document.createElement('style');s.id='ody-cut';s.media='not all';s.textContent='html,body{background:none!important}body::before,body::after,body *:not([data-ody-cut]):not([data-ody-cut] *){visibility:hidden!important}[data-ody-cut]{visibility:visible!important}';document.head.append(s);return 1})()`);
    for (const p of picks) {
      const found = await b.run(`document.getElementById('ody-cut').media='not all',[...document.querySelectorAll(${JSON.stringify(p)})].map(e=>{const r=e.getBoundingClientRect();return{x:r.x+scrollX,y:r.y+scrollY,w:r.width,h:r.height,text:(e.innerText||'').trim().replace(/\\s+/g,' ').slice(0,80)}}).filter(r=>r.w>1&&r.h>1)`);
      if (!found.length) throw Error(`nothing on the page matches "${p}"`);
      for (const r of found) { await b.run(`document.getElementById('ody-cut').media='all',document.querySelectorAll('[data-ody-cut]').forEach(e=>e.removeAttribute('data-ody-cut')),[...document.querySelectorAll(${JSON.stringify(p)})].filter(e=>{const r=e.getBoundingClientRect();return r.width>1&&r.height>1})[${found.indexOf(r)}].setAttribute('data-ody-cut',''),1`); const file = `cut/${String(items.length + 1).padStart(2, '0')}.png`; fs.writeFileSync(path.join(out, file), await snap({ x: r.x, y: r.y, width: r.w, height: r.h }, true)); items.push({ pick: p, file, ...Object.fromEntries(['x', 'y', 'w', 'h'].map(k => [k, +r[k].toFixed(2)])), text: r.text }); }
    }
    if (picks.length) { await b.run(`document.getElementById('ody-cut').remove(),document.querySelectorAll(${JSON.stringify(picks.join(','))}).forEach(e=>e.style.setProperty('visibility','hidden','important')),1`); fs.writeFileSync(path.join(out, 'empty.png'), await snap({ x: 0, y: 0, width: page.w, height: h })); }
    const map = { url: url.startsWith('file:') ? path.basename(target) : url.split('?')[0], page: { w: page.w, h, scale, cut: h < page.h ? page.h : undefined }, items }; fs.writeFileSync(path.join(out, 'layout.json'), JSON.stringify(map, null, 1)); return map;
  } finally { await b.close(); }
}

if (process.argv[1] && ((a, b) => { try { return fs.realpathSync(path.resolve(a)) === fs.realpathSync(b) } catch { return path.resolve(a) === b } })(process.argv[1], fileURLToPath(import.meta.url))) {
  const a = process.argv.slice(2), o = {}, pos = []; for (let i = 0; i < a.length; i++) a[i].startsWith('--') ? o[a[i].slice(2)] = a[++i] : pos.push(a[i]);
  if (pos[0] === 'test') {
    if (!findBrowser()) { console.log('ok (no browser here: nothing captured)'); process.exit(0); }
    const d = fs.mkdtempSync(path.join(os.tmpdir(), 'pageshots-')), f = path.join(d, 'p.html'), ok = (c, t) => { if (!c) { console.error('FAIL ' + t); process.exitCode = 1; } }, px = p => { const b = fs.readFileSync(path.join(d, 'o', p)); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };
    fs.writeFileSync(f, '<!doctype html><style>body{margin:0;height:3000px;background:#fff}.c{position:absolute;left:100px;top:2000px;width:300px;height:120px;background:#06c;border-radius:60px}main{background:#eda;height:2900px}</style><main><div class=c>Plan A</div></main>');
    const m = await pageshots(f, path.join(d, 'o'), { pick: '.c', size: '800x600', wait: 50 }), i = m.items[0];
    ok(px('page.png').join() === '1600,6000', 'the whole page, twice as sharp: ' + px('page.png')); ok(i.x === 100 && i.y === 2000 && i.w === 300 && i.text === 'Plan A', 'the map has the card where it sits'); ok(px('cut/01.png').join() === '600,240', 'the card cut out');
    const r = spawnSync('ffmpeg', ['-v', 'error', '-i', path.join(d, 'o', 'cut/01.png'), '-f', 'rawvideo', '-pix_fmt', 'rgba', '-']); if (!r.error) ok(r.stdout[3] === 0 && r.stdout[(120 * 600 + 20) * 4 + 3] === 255, 'nothing behind its round corner, and the card itself is solid');
    ok(fs.statSync(path.join(d, 'o', 'empty.png')).size < fs.statSync(path.join(d, 'o', 'page.png')).size, 'its slot is empty');
    let no = ''; try { await pageshots(f, path.join(d, 'o'), { pick: '.nope', wait: 0 }); } catch (e) { no = e.message; } ok(/nothing on the page/.test(no), 'a pick that matches nothing is refused');
    fs.rmSync(d, { recursive: true, force: true }); if (!process.exitCode) console.log('ok'); process.exit();
  }
  if (!pos[0] || !o.out) { console.error('node scripts/pageshots.mjs <url or page.html> --out <folder> [--pick ".card,#cta"] [--size 1920x1080] [--scale 2] [--wait 600]'); process.exit(1); }
  const m = await pageshots(pos[0], o.out, { ...o, scale: +(o.scale || 2) });
  console.log(`Page ${m.page.w}x${m.page.h} at ${m.page.scale}x${m.page.cut ? ` (cut off: the page is ${m.page.cut} tall${m.page.scale > 1 ? '; a lower --scale shows more of it' : '; the cut-outs below that are still whole'})` : ''}, ${m.items.length} piece${m.items.length === 1 ? '' : 's'}: ${o.out}\n${m.items.map(i => `  ${i.file}  ${i.pick}  at ${Math.round(i.x)},${Math.round(i.y)}  ${Math.round(i.w)}x${Math.round(i.h)}  ${i.text}`).join('\n')}\nLook at page.png first: no real person's name, email or numbers may be in it.`);
}
