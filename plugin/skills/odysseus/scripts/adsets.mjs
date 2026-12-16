#!/usr/bin/env node
// Sets that go around an ad: a shop listing's pictures (main image checked against the shop's rule), a swipe carousel cut from a
// video's script, and app-store screenshot and preview sizes checked before upload.
//   node scripts/adsets.mjs listing "<product>" --shop amazon|shopee|tiktok|etsy [--out listing.md]   the picture set, one job each
//   node scripts/adsets.mjs main <picture> [--shop amazon]       exit 2 when the main picture breaks the rule (background, fill, size)
//   node scripts/adsets.mjs carousel <script.txt> [--out cards] [--brand <folder>]   1080x1350 cards: cover, one point each, the call
//   node scripts/adsets.mjs store <file...>                    each screenshot or preview: which store slot it fits, or why none
//   node scripts/adsets.mjs test
// Guide: guides/ads.md ("Shop listings", "Carousels", "App and software ads"). Sizes change: each table says when it was read.
// Built from: feichanggege/ecommerce-visual-copywriting-skill (MIT), xianyu110/ecommerce-image-skills (MIT), motiful/product-shots (MIT),
// dlazy-ai/ecommerce-skills (MIT) and forest-USTC/ecommerce-visual-planning-skill (MIT), a listing as a set of pictures each with one job;
// AlephAITech/moyuxl-ecom-image-prompt, the idea only; helloianneo/ian-xhs-carousel (MIT), ythx-101/huatu-skill (MIT) and
// social-media-skills/instagram-carousel-skill (MIT), the carousel cut from a script; trunghaiy/appshot (MIT) and
// zaferayan/store-screenshots-panorama-skill (MIT), the store sizes. The code is our own.
import './oops.js';
import { writeNew } from './ads.mjs'; // plain-English errors
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const READ = '2026-12-15';
// ---------- shop listings ----------
export const SHOPS = {
  amazon: { name: 'Amazon', main: 'pure white background (255,255,255), the product fills at least 85% of the frame, no text, logo, badge or watermark, the product only', size: 1000, square: false, slots: ['Main: the product alone on white', 'In use: a real person or place using it', 'The one feature that sells it, close up', 'Size and what is in the box, with a known object for scale', 'Before and after, or the problem it solves', 'Detail of the material or build', 'A comparison chart (A+ content), every number from the maker'] },
  shopee: { name: 'Shopee', main: 'square, a plain light background, the product centred and large; the shop\'s own seller page gives today\'s minimum size', size: 800, square: true, slots: ['Main: the product, square, plain background', 'In use', 'Key feature close up', 'Sizes or variants side by side', 'What is in the box', 'A trust picture: the real shop, packing, a guarantee the maker offers'] },
  tiktok: { name: 'TikTok Shop', main: 'square, the product clear on a plain background, no added text or price on the main picture; the shop\'s own seller page gives today\'s minimum size', size: 800, square: true, slots: ['Main: the product, square, plain background', 'In use, filmed look', 'Key feature close up', 'Variants', 'What is in the box'] },
  etsy: { name: 'Etsy', main: 'the item clear and well lit, a natural setting allowed; landscape or square works best in search', size: 2000, square: false, slots: ['Main: the item, well lit', 'Detail of the making', 'Scale: in a hand or a room', 'Variants or colours', 'The maker at work or the packaging'] },
};
function listing(o) {
  const p = o._[1], s = SHOPS[String(o.shop || 'amazon').toLowerCase()]; if (!p) throw Error('node scripts/adsets.mjs listing "<product>" --shop amazon|shopee|tiktok|etsy'); if (!s) throw Error(`--shop is one of ${Object.keys(SHOPS).join(', ')}`);
  const out = o.out && o.out !== true ? o.out : 'listing.md';
  writeNew(out, `# ${s.name} listing pictures: ${p}\n\nRules read ${READ}; check the shop's seller help once before upload. Main picture: ${s.main}. Longest side at least ${s.size} px.\n\n| # | Job of the picture | Shot | Words on it (added in the edit, every fact from the maker) | Done |\n|---|---|---|---|---|\n${s.slots.map((j, i) => `| ${i + 1} | ${j} |  | ${i === 0 ? 'none' : ''} |  |`).join('\n')}\n\nEvery picture starts from a real photo of the real product; a model may place it in a scene, never change its shape, colour, label or what comes in the box.\nNo claim without its proof (a test, a certificate, a measurement): write [NEEDS FACT] and ask.\nCheck the main one: node scripts/adsets.mjs main <picture> --shop ${Object.keys(SHOPS).find(k => SHOPS[k] === s)}\n`);
  console.log(`${s.slots.length} pictures planned for ${s.name}: ${out}`);
}
const probe = f => { const q = spawnSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height:format=duration', '-of', 'json', f], { encoding: 'utf8' }); if (q.error) throw q.error; if (q.status) throw Error(`${path.basename(f)} is not a picture or video ffprobe can read`); const j = JSON.parse(q.stdout); return { w: j.streams?.[0]?.width, h: j.streams?.[0]?.height, dur: Number(j.format?.duration) || 0 } };
export function mainCheck(file, shop = 'amazon') {
  const s = SHOPS[shop]; if (!s) throw Error(`--shop is one of ${Object.keys(SHOPS).join(', ')}`);
  const { w, h } = probe(file), N = 200, q = spawnSync('ffmpeg', ['-v', 'error', '-i', file, '-frames:v', '1', '-vf', `scale=${N}:${N}:flags=area`, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], { maxBuffer: 1 << 24 });
  if (q.status || !q.stdout || q.stdout.length < N * N * 3) throw Error(`${path.basename(file)} could not be read as a picture`);
  const px = q.stdout, white = i => px[i] >= 250 && px[i + 1] >= 250 && px[i + 2] >= 250, bad = [];
  let edge = 0, n = 0, x0 = N, y0 = N, x1 = -1, y1 = -1;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = (y * N + x) * 3, wh = white(i); if (x < 2 || y < 2 || x > N - 3 || y > N - 3) { n++; if (wh) edge++ } if (!wh) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y) } }
  const fill = x1 < 0 ? 0 : Math.max(x1 - x0 + 1, y1 - y0 + 1) / N;
  if (Math.max(w, h) < s.size) bad.push(`${w}x${h}: the longest side is under ${s.size} px`);
  if (s.square && w !== h) bad.push(`${w}x${h}: ${s.name} wants a square main picture`);
  if (shop === 'amazon') { if (edge / n < 0.97) bad.push(`the background is not pure white at the edges (${Math.round(100 * edge / n)}% white): Amazon wants 255,255,255`); if (fill < 0.85) bad.push(`the product fills ${Math.round(fill * 100)}% of the frame: Amazon wants at least 85%`) }
  if (x1 < 0) bad.push('nothing but background in the picture');
  return { w, h, fill, edge: edge / n, bad };
}

// ---------- a carousel from a script ----------
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export function cards(text) {
  const lines = String(text).split(/\r?\n/).map(s => s.trim()).filter(s => s && !/^#{1,6}\s|^\[[^\]]*\]$|^\([^)]*\)$/.test(s)); // a heading or a whole-line stage note goes; "#1 tip" stays
  if (lines.length < 3) throw Error('A carousel needs a script of at least 3 lines: the hook, the points, the call to act');
  const words = s => s.split(/\s+/).length, body = [], cut = [];
  let cur = '';
  for (const l of lines.slice(1, -1)) { if (cur && words(cur + ' ' + l) > 25) { body.push(cur); cur = l } else cur = cur ? cur + ' ' + l : l; if (words(cur) > 25) { cut.push(cur); body.push(cur.split(/\s+/).slice(0, 25).join(' ') + ' …'); cur = '' } }
  if (cur) body.push(cur);
  const all = [{ role: 'cover', text: lines[0] }, ...body.slice(0, 8).map(t => ({ role: 'point', text: t })), { role: 'call', text: lines[lines.length - 1] }];
  return { cards: all, dropped: Math.max(0, body.length - 8), cut };
}
function carousel(o) {
  const f = o._[1]; if (!f) throw Error('node scripts/adsets.mjs carousel <script.txt> [--out cards] [--brand <folder>]');
  const { cards: c, dropped, cut } = cards(fs.readFileSync(f, 'utf8')), dir = o.out && o.out !== true ? o.out : path.join(path.dirname(f), 'cards');
  let base = '#ffffff', ink = '#111111', accent = '#e63946'; const bf = o.brand && o.brand !== true && path.join(o.brand, '.agents', 'brand.md');
  if (bf && fs.existsSync(bf)) { const t = fs.readFileSync(bf, 'utf8'), g = re => (t.match(re) || [])[1]; base = g(/Base (#[0-9a-f]{6})/i) || base; ink = g(/Ink (#[0-9a-f]{6})/i) || ink; accent = g(/Accent (#[0-9a-f]{6})/i) || accent }
  fs.mkdirSync(dir, { recursive: true });
  for (const x of ['cards.html', 'cards.md']) if (fs.existsSync(path.join(dir, x))) throw Error(`${path.join(dir, x)} is already there and is kept: give another --out, or move it to an Old folder first`);
  fs.writeFileSync(path.join(dir, 'cards.html'), `<!doctype html><meta charset="utf-8"><title>Carousel</title><style>body{margin:0;background:#888;font-family:Inter,Arial,sans-serif}.c{width:1080px;height:1350px;box-sizing:border-box;padding:120px 96px;background:${base};color:${ink};display:flex;flex-direction:column;justify-content:center;margin:0 0 40px;position:relative}.c p{font-size:64px;line-height:1.2;margin:0;font-weight:700}.cover p{font-size:96px}.call{background:${accent};color:${base}}.n{position:absolute;bottom:64px;right:96px;font-size:32px;opacity:.6}</style>\n${c.map((x, i) => `<section class="c ${x.role}" id="card${i + 1}"><p>${esc(x.text)}</p><span class="n">${i + 1}/${c.length}</span></section>`).join('\n')}\n`);
  fs.writeFileSync(path.join(dir, 'cards.md'), `# Carousel from ${path.basename(f)}: ${c.length} cards, 1080x1350\n\n${c.map((x, i) => `${i + 1}. (${x.role}) ${x.text}`).join('\n')}\n\nThe cover makes the swipe; each card says one thing; the last card asks for one action. Run the words through humanize.mjs check before posting.\nSave each card as a picture: open cards.html in the browser and screenshot each 1080x1350 section (or render.mjs if the project has one).\n`);
  console.log(`${c.length} cards: ${path.join(dir, 'cards.html')}${dropped ? `\n${dropped} more point${dropped === 1 ? '' : 's'} did not fit in ten cards: make a second carousel or cut` : ''}${cut.length ? `\n${cut.length} line${cut.length === 1 ? ' was' : 's were'} over 25 words and shortened with "…": rewrite ${cut.length === 1 ? 'it' : 'them'} shorter` : ''}`);
}

// ---------- app stores ----------
export const STORE = [ // read 2026-12-15 from Apple's and Google's own help pages; confirm before upload
  { slot: 'App Store iPhone 6.9" screenshot', sizes: [[1320, 2868], [1290, 2796], [1260, 2736]], kind: 'pic' },
  { slot: 'App Store iPhone 6.5" screenshot', sizes: [[1242, 2688], [1284, 2778]], kind: 'pic' },
  { slot: 'App Store iPad 13" screenshot', sizes: [[2064, 2752], [2048, 2732]], kind: 'pic' },
  { slot: 'App Store iPhone app preview (15 to 30 s)', sizes: [[886, 1920]], kind: 'video', min: 15, max: 30 },
  { slot: 'Google Play feature graphic', sizes: [[1024, 500]], kind: 'pic', exact: true },
  { slot: 'Google Play phone screenshot (320 to 3840 px a side, at most 2:1)', kind: 'pic', test: (w, h) => Math.min(w, h) >= 320 && Math.max(w, h) <= 3840 && Math.max(w, h) / Math.min(w, h) <= 2 },
];
export function storeFit(w, h, kind, dur) {
  return STORE.filter(s => s.kind === kind).filter(s => (s.test ? s.test(w, h) : s.sizes.some(([a, b]) => (w === a && h === b) || (!s.exact && w === b && h === a))) && (!s.min || (dur >= s.min && dur <= s.max))).map(s => s.slot);
}
function store(o) {
  const files = o._.slice(1); if (!files.length) throw Error('node scripts/adsets.mjs store <screenshot or preview files...>'); let bad = 0;
  for (const f of files) { const { w, h, dur } = probe(f), kind = /\.(mp4|mov|m4v)$/i.test(f) ? 'video' : 'pic', fit = storeFit(w, h, kind, dur); if (!fit.length) bad++; console.log(`${fit.length ? 'fits ' : 'NONE '} ${path.basename(f)} ${w}x${h}${kind === 'video' ? ` ${dur.toFixed(1)} s` : ''}: ${fit.length ? fit.join('; ') : 'no store slot; ' + (kind === 'video' ? 'an iPhone preview is 886x1920, 15 to 30 s' : 'see guides/ads.md, "App and software ads"')}`) }
  console.log(`Sizes read ${READ}: confirm on the store's own page before upload.`); if (bad) process.exit(2);
}

// ---------- self-test ----------
function test() {
  let bad = 0; const T = (t, f) => { let ok = false; try { ok = !!f() } catch { } if (!ok) bad++; console.log((ok ? 'ok  ' : 'FAIL') + ' ' + t) };
  const D = fs.mkdtempSync(path.join(os.tmpdir(), 'adsets test ')), ff = (...a) => spawnSync('ffmpeg', ['-v', 'error', '-y', ...a], { cwd: D });
  ff('-f', 'lavfi', '-i', 'color=c=white:s=1600x1600', '-vf', 'drawbox=x=80:y=80:w=1440:h=1440:c=0x2a4d8f:t=fill', '-frames:v', '1', 'good.png');
  ff('-f', 'lavfi', '-i', 'color=c=white:s=1600x1600', '-vf', 'drawbox=x=500:y=500:w=600:h=600:c=0x2a4d8f:t=fill', '-frames:v', '1', 'small.png');
  ff('-f', 'lavfi', '-i', 'color=c=0xf0f0f0:s=1600x1600', '-vf', 'drawbox=x=80:y=80:w=1440:h=1440:c=0x2a4d8f:t=fill', '-frames:v', '1', 'grey.png');
  ff('-f', 'lavfi', '-i', 'color=c=white:s=800x800', '-vf', 'drawbox=x=40:y=40:w=720:h=720:c=red:t=fill', '-frames:v', '1', 'tiny.png');
  const g = mainCheck(path.join(D, 'good.png'));
  T('main: white background, product filling the frame, big enough: passes', () => !g.bad.length && g.fill >= 0.85);
  T('main: a small product in the frame is refused with its share', () => /fills \d+% of the frame/.test(mainCheck(path.join(D, 'small.png')).bad.join()));
  T('main: an off-white background is refused for Amazon', () => /not pure white/.test(mainCheck(path.join(D, 'grey.png')).bad.join()));
  T('main: under the shop\'s size is refused', () => /under 1000 px/.test(mainCheck(path.join(D, 'tiny.png')).bad.join()) && !mainCheck(path.join(D, 'tiny.png'), 'shopee').bad.length);
  listing({ _: ['listing', 'steel water bottle'], shop: 'amazon', out: path.join(D, 'l.md') }); T('listing: one picture per job, the main one with no words', () => /\| 1 \| Main: the product alone on white \|  \| none/.test(fs.readFileSync(path.join(D, 'l.md'), 'utf8')));
  const c = cards('Why this Civic sold twice in a week\n[music]\nIt had heated seats.\nIt had one owner and every service stamped in the book.\nThe price was under twenty.\nCall Rossi Motors today.\n');
  T('carousel: cover from the hook, the call last, stage notes dropped', () => c.cards[0].role === 'cover' && c.cards.at(-1).text === 'Call Rossi Motors today.' && !c.cards.some(x => /music/.test(x.text)));
  T('carousel: points packed into cards of at most 25 words', () => c.cards.slice(1, -1).every(x => x.text.split(/\s+/).length <= 26));
  fs.writeFileSync(path.join(D, 's.txt'), 'Hook line\nPoint <b>one</b>\nCall now\n'); fs.mkdirSync(path.join(D, 'b', '.agents'), { recursive: true }); fs.writeFileSync(path.join(D, 'b', '.agents', 'brand.md'), '- Base #fafafa: x\n- Ink #101010: y\n- Accent #c8102e: z\n');
  carousel({ _: ['carousel', path.join(D, 's.txt')], brand: path.join(D, 'b') }); const html = fs.readFileSync(path.join(D, 'cards', 'cards.html'), 'utf8');
  T('carousel: brand colours used, words escaped, 1080x1350 cards', () => /#c8102e/.test(html) && /&lt;b&gt;one/.test(html) && /width:1080px;height:1350px/.test(html));
  T('carousel: a line starting "#1 tip" is a point, a heading is not', () => { const k = cards('# Title\nHook\n#1 tip: buy early\nCall now\n'); return k.cards.some(x => /#1 tip/.test(x.text)) && !k.cards.some(x => /Title/.test(x.text)) });
  let e = ''; try { cards('one\ntwo') } catch (x) { e = x.message } T('carousel: too short a script is refused', () => /at least 3 lines/.test(e));
  T('store: an App Store 6.9" screenshot and a Play feature graphic are placed', () => storeFit(1320, 2868, 'pic').some(s => /6\.9/.test(s)) && storeFit(1024, 500, 'pic').some(s => /feature graphic/.test(s)));
  T('store: a 40 s preview or a 3:1 picture fits nothing', () => !storeFit(886, 1920, 'video', 40).length && !storeFit(3000, 1000, 'pic').length);
  fs.rmSync(D, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  console.log(bad ? `adsets self-test: ${bad} failed` : 'adsets self-test: ok'); process.exit(bad ? 1 : 0);
}

if (process.argv[1] && ((a, b) => { try { return fs.realpathSync(path.resolve(a)) === fs.realpathSync(b) } catch { return path.resolve(a) === b } })(process.argv[1], fileURLToPath(import.meta.url))) {
  const a = process.argv.slice(2), o = { _: [] };
  for (let i = 0; i < a.length; i++) if (a[i].startsWith('--')) o[a[i].slice(2)] = a[i + 1] === undefined || a[i + 1].startsWith('--') ? true : a[++i]; else o._.push(a[i]);
  const main = o2 => { const f = o2._[1]; if (!f) throw Error('node scripts/adsets.mjs main <picture> [--shop amazon]'); const shop = String(o2.shop || 'amazon').toLowerCase(), r = mainCheck(f, shop); console.log(r.bad.length ? `REFUSED ${path.basename(f)} for ${SHOPS[shop].name}:\n  ${r.bad.join('\n  ')}` : `${path.basename(f)} passes ${SHOPS[shop].name}'s main-picture rule (${r.w}x${r.h}, product ${Math.round(r.fill * 100)}% of the frame). A person still checks it is the real product.`); if (r.bad.length) process.exit(2) };
  const C = { listing, main, carousel, store, test }[o._[0]], KNOWN = { listing: ['shop', 'out'], main: ['shop'], carousel: ['out', 'brand'], store: [], test: [] }[o._[0]] || [];
  const extra = Object.keys(o).filter(k => k !== '_' && !KNOWN.includes(k));
  if (!C) { console.error('node scripts/adsets.mjs listing "<product>" --shop amazon | main <picture> | carousel <script.txt> | store <files...> | test'); process.exit(1) }
  if (extra.length) { console.error(`adsets.mjs ${o._[0]} does not take --${extra.join(', --')}`); process.exit(1) }
  C(o);
}
