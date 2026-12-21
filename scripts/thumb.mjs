#!/usr/bin/env node
// Thumbnails and covers from one picture. See guides/publishing.md.
//   node scripts/thumb.mjs --pic frame.jpg --text "Most people|rinse rice|*WRONG*" --look yellow-box <folder>
//   [--for youtube,vertical] [--pic2 b.jpg] [--focus 70,40] [--point 62,40] [--accent "#FFD400"] [--font brand.ttf] [--title "the video title"]
// Lines are split by |. *words* are the accent: a box, a colour or the big number, by look.
// Writes youtube.jpg (1280x720), vertical.jpg (1080x1920, for Shorts, Reels, TikTok and Facebook) and check.jpg.
import './oops.js'; // plain-English errors
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { open, temp } from './browser.mjs';

const argv = process.argv.slice(2), a = { _: [] };
for (let i = 0; i < argv.length; i++) argv[i].startsWith('--') ? a[argv[i].slice(2)] = argv[++i] : a._.push(argv[i]);
const LOOKS = ['yellow-box', 'big-word', 'number', 'versus', 'before-after', 'question', 'top-hook', 'quote', 'clean', 'circle'];
const out = a._[0];
if (!out || !a.pic || a.list) {
  console.log('node scripts/thumb.mjs --pic frame.jpg --text "Line one|line two|*ACCENT*" --look yellow-box <folder>\nLooks: ' + LOOKS.join(', ') + '\nOptions: --for youtube,vertical  --pic2 b.jpg (versus)  --focus x,y (percent)  --point x,y (circle)  --accent "#FFD400"  --font brand.ttf  --badge "EP 3"  --title "video title"');
  process.exit(a.list ? 0 : 1);
}
const look = a.look || 'yellow-box';
if (!LOOKS.includes(look)) { console.error(`No look "${look}". Looks: ${LOOKS.join(', ')}`); process.exit(1); }
for (const f of [a.pic, a.pic2, a.font]) if (f && !fs.existsSync(f)) { console.error('File not found: ' + f); process.exit(1); }
if ((look === 'versus' || look === 'before-after') && !a.pic2) { console.error(look + ' needs --pic2'); process.exit(1); }
fs.mkdirSync(out, { recursive: true });
// The accent is the one colour that must be the brightest, most different patch. Yellow is only one answer:
// with no --accent (or --accent auto) it is picked from the picture, as the bright colour furthest from the picture's own colours.
function autoAccent(file) {
  const r = spawnSync('ffmpeg', ['-v', 'error', '-i', file, '-vf', 'scale=8:8', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], { maxBuffer: 1 << 20 });
  if (r.status || !r.stdout?.length) return '#FFD400';
  const px = []; for (let i = 0; i + 2 < r.stdout.length; i += 3) px.push([r.stdout[i], r.stdout[i + 1], r.stdout[i + 2]]);
  const hue = ([R, G, B]) => { const mx = Math.max(R, G, B), mn = Math.min(R, G, B), d = mx - mn; if (!d) return [0, 0]; const h = mx === R ? ((G - B) / d) % 6 : mx === G ? (B - R) / d + 2 : (R - G) / d + 4; return [(h * 60 + 360) % 360, d / 255]; };
  const H = px.map(hue);
  const CHOICES = { '#FFD400': 51, '#00E5FF': 187, '#B6FF00': 77, '#FF7A00': 29, '#FF3D8B': 335, '#FFFFFF': -1 };
  let best = '#FFD400', score = -1;
  for (const [c, h] of Object.entries(CHOICES)) {
    // distance from every coloured pixel's hue, weighted by how coloured it is; white wins only on very colourful pictures
    const d = h < 0 ? 40 + 60 * (H.reduce((s, [, sat]) => s + sat, 0) / H.length) : H.reduce((s, [ph, sat]) => s + Math.min(Math.abs(ph - h), 360 - Math.abs(ph - h)) * (0.3 + sat), 0) / H.length;
    if (d > score) { score = d; best = c; }
  }
  return best;
}
const accent = a.accent && a.accent !== 'auto' ? a.accent : look === 'yellow-box' && !a.accent ? '#FFD400' : look === 'circle' && !a.accent ? '#FF2A2A' : autoAccent(a.pic);
const url = f => pathToFileURL(path.resolve(f)).href;
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const lines = (a.text || '').split('|').map(s => s.trim()).filter(Boolean);
const accented = s => esc(s).replace(/\*([^*]+)\*/g, '<b class="ac">$1</b>');
const isAcc = s => /^\*[^*]+\*$/.test(s);
const plain = s => s.replace(/\*/g, '');
const [fx, fy] = (a.focus || (look === 'yellow-box' ? '72,45' : '50,45')).split(',').map(Number);
const [px, py] = (a.point || '65,45').split(',').map(Number);

// text zones (left, top, width, height in percent): out of each platform's buttons and corners
const ZONE = { youtube: [5, 9, 52, 72], vertical: [8, 17, 84, 40] };
function page(kind, W, H) {
  const v = kind === 'vertical', [zl, zt, zw, zh] = look === 'yellow-box' && v ? [8, 14, 84, 26] : ZONE[kind], m = Math.min(W, H);
  let shade = '', body = '', css = '', align = v ? 'center' : 'left', move = '';
  const block = (inner, extra = '') => `<div class="fit" style="left:${zl}%;top:${zt}%;width:${zw}%;height:${zh}%;text-align:${align};${extra}"><div class="in">${inner}</div></div>`;
  if (look === 'yellow-box') {
    shade = v ? 'linear-gradient(180deg,rgba(0,0,0,.78) 0,rgba(0,0,0,.45) 45%,rgba(0,0,0,0) 70%)' : 'linear-gradient(90deg,rgba(0,0,0,.88) 0,rgba(0,0,0,.55) 42%,rgba(0,0,0,0) 68%)';
    body = block(lines.map(l => isAcc(l) ? `<div><span class="box">${esc(plain(l))}</span></div>` : `<div>${accented(l)}</div>`).join(''));
    move = v ? 'transform:translateY(16%)' : 'transform:translateX(16%)';
    css = `.in{text-shadow:0 ${m * .006}px ${m * .02}px rgba(0,0,0,.55)}.box{background:${accent};color:#111;padding:.02em .18em .06em;display:inline-block;margin-top:.12em;text-shadow:none;box-shadow:0 ${m * .008}px ${m * .03}px rgba(0,0,0,.5)}.ac{color:${accent}}`;
  } else if (look === 'big-word') {
    shade = 'linear-gradient(0deg,rgba(0,0,0,.7) 0,rgba(0,0,0,0) 55%)';
    body = block(lines.map(l => `<div>${isAcc(l) ? `<b class="ac">${esc(plain(l))}</b>` : accented(l)}</div>`).join(''), v ? '' : `top:${zt + 10}%;height:${zh}%`);
    css = `.in{-webkit-text-stroke:${(m * .008).toFixed(1)}px #000;paint-order:stroke fill;text-shadow:0 ${m * .01}px ${m * .03}px rgba(0,0,0,.6)}.ac{color:${accent}}`;
  } else if (look === 'number') {
    shade = v ? 'linear-gradient(180deg,rgba(0,0,0,.8) 0,rgba(0,0,0,0) 65%)' : 'linear-gradient(90deg,rgba(0,0,0,.85) 0,rgba(0,0,0,0) 62%)';
    body = block(lines.map(l => isAcc(l) ? `<div class="num">${esc(plain(l))}</div>` : `<div class="sm">${accented(l)}</div>`).join(''));
    css = `.num{color:${accent};font-size:2.6em;line-height:.9;letter-spacing:-.03em}.sm{font-size:.8em}.ac{color:${accent}}`;
  } else if (look === 'versus') {
    const half = (src, pos, lab) => `<div class="half" style="${pos}"><img src="${src}"><span class="lab">${esc(plain(lab || ''))}</span></div>`;
    body = (v ? half(url(a.pic), 'left:0;top:0;width:100%;height:50%', lines[0]) + half(url(a.pic2), 'left:0;top:50%;width:100%;height:50%', lines[1])
      : half(url(a.pic), 'left:0;top:0;width:50%;height:100%', lines[0]) + half(url(a.pic2), 'left:50%;top:0;width:50%;height:100%', lines[1]))
      + `<div class="bar"></div><div class="vs">${esc(plain(lines[2] || 'VS'))}</div>`;
    css = `.half{position:absolute;overflow:hidden}.half img{width:100%;height:100%;object-fit:cover}.lab{position:absolute;${v ? 'left:50%;transform:translateX(-50%);bottom:12%' : 'left:6%;top:8%'};background:#000c;color:#fff;font-size:${m * .085}px;padding:.05em .3em;white-space:nowrap}
.bar{position:absolute;background:#fff;${v ? `left:0;right:0;top:calc(50% - ${m * .008}px);height:${m * .016}px` : `top:0;bottom:0;left:calc(50% - ${m * .008}px);width:${m * .016}px`}}
.vs{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);background:${accent};color:#111;border-radius:50%;width:${m * .24}px;height:${m * .24}px;display:flex;align-items:center;justify-content:center;font-size:${m * .09}px;border:${m * .012}px solid #fff}`;
  } else if (look === 'before-after') {
    // one picture, then the other, joined by a big arrow: the change is the story
    const L = lines.length ? lines : ['BEFORE', 'AFTER'];
    const pane = (src, pos, lab) => `<div class="half" style="${pos}"><img src="${src}"><span class="lab">${esc(plain(lab || ''))}</span></div>`;
    body = (v ? pane(url(a.pic), 'left:0;top:0;width:100%;height:50%', L[0]) + pane(url(a.pic2), 'left:0;top:50%;width:100%;height:50%', L[1])
      : pane(url(a.pic), 'left:0;top:0;width:50%;height:100%', L[0]) + pane(url(a.pic2), 'left:50%;top:0;width:50%;height:100%', L[1]))
      + `<svg class="arr" viewBox="0 0 100 60"><path d="M4 22 H60 V6 L96 30 L60 54 V38 H4 Z" fill="${accent}" stroke="#111" stroke-width="3" stroke-linejoin="round"/></svg>`;
    css = `.half{position:absolute;overflow:hidden}.half img{width:100%;height:100%;object-fit:cover}.half:first-child img{filter:saturate(.55) brightness(.8)}.lab{position:absolute;${v ? 'left:50%;transform:translateX(-50%);top:8%' : 'left:50%;transform:translateX(-50%);bottom:7%'};background:#000c;color:#fff;font-size:${m * .08}px;padding:.05em .3em;white-space:nowrap}
.arr{position:absolute;left:50%;top:50%;width:${m * .32}px;transform:translate(-50%,-50%)${v ? ' rotate(90deg)' : ''};filter:drop-shadow(0 ${m * .01}px ${m * .02}px rgba(0,0,0,.6))}`;
  } else if (look === 'top-hook') {
    // the first frame of a reel or TikTok: the hook in capitals at the top, the picture below
    shade = 'linear-gradient(180deg,rgba(0,0,0,.55) 0,rgba(0,0,0,0) 45%)';
    body = `<div class="fit" style="left:${v ? 7 : 4}%;top:${v ? 14 : 6}%;width:${v ? 86 : 92}%;height:${v ? 20 : 30}%;text-align:center"><div class="in">${lines.map(l => `<div>${accented(l.toUpperCase())}</div>`).join('')}</div></div>`;
    css = `.in{-webkit-text-stroke:${(m * .012).toFixed(1)}px #000;paint-order:stroke fill;line-height:1.08}.ac{color:${accent}}`;
  } else if (look === 'quote') {
    // a quote card: big words in a serif, who said it in small type
    const said = lines.filter(l => !isAcc(l)), who = lines.filter(isAcc).map(plain);
    shade = v ? 'linear-gradient(180deg,rgba(0,0,0,.82) 0,rgba(0,0,0,.55) 55%,rgba(0,0,0,.2) 80%)' : 'linear-gradient(90deg,rgba(0,0,0,.88) 0,rgba(0,0,0,.6) 50%,rgba(0,0,0,.1) 75%)';
    body = block(`<div class="q">&ldquo;${said.map(esc).join('<br>')}&rdquo;</div>${who.length ? `<div class="who">${esc(who.join(' '))}</div>` : ''}`);
    move = v ? '' : 'transform:translateX(14%)';
    css = `.q{font-family:Georgia,"Times New Roman",serif;font-weight:700;font-style:italic;letter-spacing:0}.who{font-size:.36em;margin-top:.5em;color:${accent};font-weight:800;letter-spacing:.06em;text-transform:uppercase}`;
  } else if (look === 'question') {
    shade = 'linear-gradient(0deg,rgba(0,0,0,.35),rgba(0,0,0,.35))';
    body = `<div class="band" style="${v ? `top:${zt + 6}%` : 'top:7%'}"><div class="fit" style="position:relative;left:4%;width:92%;height:100%;text-align:center"><div class="in">${lines.map(l => `<div>${esc(plain(l))}</div>`).join('')}</div></div></div>`;
    css = `.band{position:absolute;left:0;right:0;height:${v ? 20 : 30}%;background:${accent}}.band .in{color:#111}`;
  } else if (look === 'clean') {
    shade = 'linear-gradient(0deg,rgba(0,0,0,.55) 0,rgba(0,0,0,0) 40%)';
    body = lines.length ? `<div class="fit" style="left:${v ? 8 : 5}%;top:${v ? 50 : 72}%;width:${v ? 84 : 50}%;height:${v ? 9 : 14}%;text-align:${v ? 'center' : 'left'}"><div class="in">${lines.map(l => `<div>${accented(l)}</div>`).join('')}</div></div>` : '';
    css = `.in{font-weight:600;letter-spacing:.04em;text-transform:uppercase}.ac{color:${accent}}`;
  } else if (look === 'circle') {
    const r = m * .13, cx = px / 100 * W, cy = py / 100 * H, left = px > 50;
    const tx = v ? W * .5 : (left ? W * .27 : W * .73), ty = v ? H * .27 : H * .2;
    const ang = Math.atan2(cy - ty, cx - tx), ex = cx - Math.cos(ang) * r * 1.15, ey = cy - Math.sin(ang) * r * 1.15, sx = tx + Math.cos(ang) * m * .12, sy = ty + Math.sin(ang) * m * .12;
    const lw = m * .022, hl = m * .07;
    body = `<svg width="${W}" height="${H}" style="position:absolute;inset:0"><circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${accent}" stroke-width="${lw}"/><line x1="${sx}" y1="${sy}" x2="${ex}" y2="${ey}" stroke="${accent}" stroke-width="${lw}" stroke-linecap="round"/><path d="M${ex},${ey} l${-Math.cos(ang - .5) * hl},${-Math.sin(ang - .5) * hl} M${ex},${ey} l${-Math.cos(ang + .5) * hl},${-Math.sin(ang + .5) * hl}" stroke="${accent}" stroke-width="${lw}" stroke-linecap="round"/></svg>`
      + `<div class="fit" style="left:${(tx / W * 100 - (v ? 42 : 24)).toFixed(1)}%;top:${(ty / H * 100 - (v ? 8 : 12)).toFixed(1)}%;width:${v ? 84 : 48}%;height:${v ? 12 : 18}%;text-align:center"><div class="in">${lines.map(l => `<div>${accented(l)}</div>`).join('')}</div></div>`;
    shade = 'linear-gradient(0deg,rgba(0,0,0,.2),rgba(0,0,0,.2))';
    css = `.in{-webkit-text-stroke:${(m * .007).toFixed(1)}px #000;paint-order:stroke fill}.ac{color:${accent}}`;
  }
  // a small series or length badge, top right, out of the time stamp's corner
  if (a.badge) { body += `<div class="badge">${esc(a.badge)}</div>`; css += `.badge{position:absolute;right:${v ? 6 : 3}%;top:${v ? 12 : 5}%;background:${accent};color:#111;font-size:${m * .06}px;padding:.08em .35em;border-radius:.2em;box-shadow:0 ${m * .006}px ${m * .02}px rgba(0,0,0,.5)}`; }
  const bg = look === 'versus' || look === 'before-after' ? '' : (move ? `<img class="bg" src="${url(a.pic)}" style="object-position:${fx}% ${fy}%;filter:blur(${(m * .03).toFixed(0)}px) brightness(.55);transform:scale(1.15)">` : '') + `<img class="bg" src="${url(a.pic)}" style="object-position:${fx}% ${fy}%;${move}">`;  // the shifted picture leaves a strip: fill it with a blurred copy, never bare black
  return `<!DOCTYPE html><meta charset="utf-8"><style>
${a.font ? `@font-face{font-family:Brand;src:url("${url(a.font)}")}` : ''}
html,body{margin:0;width:${W}px;height:${H}px;overflow:hidden;background:#111}
.bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}.shade{position:absolute;inset:0;background:${shade || 'none'}}
.fit{position:absolute;display:flex;flex-direction:column;justify-content:center}
html{font-family:${a.font ? 'Brand,' : ''}"Arial Black","Segoe UI Black","Helvetica Neue",Impact,sans-serif;font-weight:900}
.in{color:#fff;line-height:1.02;white-space:nowrap;letter-spacing:-.01em}
${css}</style><body>${bg}<div class="shade"></div>${body}
<script>
const fit=()=>{for(const f of document.querySelectorAll('.fit')){const i=f.firstElementChild;let s=f.clientHeight*.9;i.style.fontSize=s+'px';while(s>8&&(i.scrollWidth>f.clientWidth||i.scrollHeight>f.clientHeight)){s*=.95;i.style.fontSize=s+'px'}f.dataset.size=Math.round(s)}};
window.film={seconds:1,ready:document.fonts.ready.then(()=>Promise.all([...document.images].map(i=>i.decode().catch(()=>0)))).then(()=>{fit();return 1}),draw(){}};
</script>`;
}

const kinds = (a.for || 'youtube,vertical').split(',').map(s => s.trim()).filter(k => ZONE[k]);
const SZ = { youtube: [1280, 720], vertical: [1080, 1920] };
const made = {}, sizes = {};
for (const k of kinds) {
  const [W, H] = SZ[k], dir = temp(), f = path.join(dir, 'thumb.html');
  fs.writeFileSync(f, page(k, W, H));
  const b = await open(pathToFileURL(f).href, W, H);
  try {
    await b.run('paint()');
    sizes[k] = await b.run('[...document.querySelectorAll(".fit")].map(f=>+f.dataset.size)');
    made[k] = path.join(out, k + '.jpg');
    fs.writeFileSync(made[k], await b.shot());
    fs.writeFileSync(path.join(out, k + '.html'), fs.readFileSync(f, 'utf8'));
  } finally { await b.close(); fs.rmSync(dir, { recursive: true, force: true }); }
}

// the test sheet: how people really see it
const ins = [], parts = [];
if (made.youtube) { ins.push('-i', made.youtube); const n = ins.length / 2 - 1; parts.push(`[${n}:v]scale=420:-2[a]`, `[${n}:v]scale=168:-2[b]`, `[${n}:v]scale=168:-2,format=gray,format=yuv420p[c]`); }
if (made.vertical) { ins.push('-i', made.vertical); const n = ins.length / 2 - 1; parts.push(`[${n}:v]crop=iw:iw*4/3,scale=180:240[d]`, `[${n}:v]scale=135:240[e]`); }
const tiles = (made.youtube ? ['a', 'b', 'c'] : []).concat(made.vertical ? ['d', 'e'] : []);
if (tiles.length) {
  const pad = tiles.map(t => `[${t}]pad=iw+24:250:12:(250-ih)/2:color=0x262626[p${t}]`);
  const fc = [...parts, ...pad, `${tiles.map(t => `[p${t}]`).join('')}${tiles.length > 1 ? `hstack=inputs=${tiles.length}` : 'null'}[o]`].join(';');
  const r = spawnSync('ffmpeg', ['-v', 'error', '-y', ...ins, '-filter_complex', fc, '-map', '[o]', '-frames:v', '1', '-q:v', '3', path.join(out, 'check.jpg')], { encoding: 'utf8' });
  if (r.status) console.error(r.stderr || 'ffmpeg failed');
}

// checks
const warn = [];
const words = plain(lines.join(' ')).split(/\s+/).filter(Boolean);
if (words.length > 6) warn.push(`${words.length} words. Three or four read best; the title carries the rest.`);
if (lines.filter(isAcc).length > 1 && look !== 'versus') warn.push('More than one accent line. One accent is read first; two compete.');
for (const [k, s] of Object.entries(sizes)) { const min = k === 'youtube' ? 60 : 70; if (s.some(x => x < min)) warn.push(`${k}: text shrank to ${Math.min(...s)} px to fit. Use fewer or shorter words.`); }
if (a.title) {
  const tw = new Set(plain(a.title).toLowerCase().match(/[a-z0-9$]+/g) || []), mine = words.map(w => w.toLowerCase().replace(/[^a-z0-9$]/g, '')).filter(w => w.length > 2);
  const same = mine.filter(w => tw.has(w));
  if (mine.length && same.length / mine.length > .5) warn.push(`The thumbnail repeats the title (${same.join(', ')}). Say the other half of the idea.`);
}
for (const k of Object.keys(made)) console.log('wrote ' + made[k]);
if (tiles.length) console.log('wrote ' + path.join(out, 'check.jpg') + '  (YouTube at home and sidebar size, sidebar in grey, the reel grid crop, the vertical cover small)');
console.log(warn.length ? '\nTo fix:\n' + warn.map(w => '- ' + w).join('\n') : '\nNo problems found. Now look at check.jpg: can you read it and feel it at the smallest size?');
