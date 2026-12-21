#!/usr/bin/env node
// The maker's own art (SVG drawings, logos, characters) put into a style (parts/make.md, "Bring your own art").
//   node scripts/art.mjs list <folder>                                     every SVG: size, named parts, colours
//   node scripts/art.mjs keep <folder> --style <slug> [--out <folder>]     keep my drawing: the style's palette, texture and paper on top
//   node scripts/art.mjs redraw <folder> --style <slug> --subject "..."    redraw in the style: an image prompt that uses the art as the reference (costs credits)
import './oops.js'; // plain-English errors
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const [cmd, dir, ...rest] = process.argv.slice(2);
const opt = k => { const i = rest.indexOf('--' + k); return i < 0 ? null : rest[i + 1] };
const usage = () => { console.log('node scripts/art.mjs list <folder> | keep <folder> --style <slug> | redraw <folder> --style <slug> --subject "..."'); process.exit(1) };
if (!cmd || !dir) usage();
if (!fs.existsSync(dir)) { console.error('No folder ' + dir + '. Put the SVG files in one folder and give its path.'); process.exit(1) }
const files = fs.readdirSync(dir).filter(f => /\.svg$/i.test(f)).sort();
if (!files.length) { console.error('No .svg files in ' + dir + '. PNG or JPG art works with "redraw"; for "keep", export SVG from the drawing app (Illustrator, Inkscape, Figma, Affinity).'); process.exit(1) }
const S = JSON.parse(fs.readFileSync(new URL('../styles.json', import.meta.url), 'utf8'));
const style = () => {
  const slug = opt('style'); if (!slug) { console.error('Say which style: --style <slug> (node scripts/find.mjs "<words>" lists them).'); process.exit(1) }
  const o = S.find(s => s.slug === slug); if (!o) { console.error('No style ' + slug + '. node scripts/find.mjs "' + slug.replace(/-/g, ' ') + '" lists the closest.'); process.exit(1) }
  return o;
};

// colours
const NAMED = { black: '#151515', white: '#f7f5f0', cream: '#f3e8cf', ivory: '#f4efe1', paper: '#efe6d2', red: '#d23a2f', crimson: '#a51d2d', pink: '#ff5fa2', magenta: '#d6247c', orange: '#f28c28', yellow: '#f6d02f', gold: '#d4a537', ochre: '#c98e2b', green: '#3f9a4a', olive: '#7b7a33', teal: '#1f9e9a', cyan: '#27c3d9', turquoise: '#2bb5a6', blue: '#2f5fd0', navy: '#1c2a52', indigo: '#3b3a8f', purple: '#7a3fa0', violet: '#8a5cd1', brown: '#7a4b2a', sepia: '#8a6a45', tan: '#c9a77c', beige: '#e3d3b2', grey: '#8a8a8a', gray: '#8a8a8a', silver: '#c0c4c8', charcoal: '#36383b', rust: '#b0502a', coral: '#f2705e', mint: '#9fdcc0', lavender: '#b9a7e0', peach: '#f6b99a', sky: '#8cc8f0', burgundy: '#6d1f2c', lime: '#a6d43a', amber: '#f0a63a' };
const hexes = s => [...new Set((s.match(/#[0-9a-f]{6}\b|#[0-9a-f]{3}\b/gi) || []).map(h => h.length === 4 ? '#' + [...h.slice(1)].map(c => c + c).join('') : h.toLowerCase()))];
const light = h => { const n = parseInt(h.slice(1), 16); return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255 };
const palette = o => { const w = (o.palette || '').toLowerCase(); return [...new Set(Object.keys(NAMED).filter(k => new RegExp('\\b' + k + '\\b').test(w)).map(k => NAMED[k]))] };
// shortcut: colours are matched by lightness rank, not hue; good enough for flat art, a maker's own palette.md beats it
const recolour = (src, pal) => {
  const mids = src.filter(h => light(h) > 0.08 && light(h) < 0.94).sort((a, b) => light(a) - light(b)), p = [...pal].sort((a, b) => light(a) - light(b)), map = {};
  mids.forEach((h, i) => { map[h] = p[Math.min(p.length - 1, Math.floor(i * p.length / mids.length))] });
  return map;
};
const has = (o, re) => re.test((o.name + ' ' + o.look + ' ' + (o.group || '')).toLowerCase());
const treatment = o => ({
  wobble: has(o, /ink|crayon|chalk|hand|sketch|brush|watercolou?r|pencil|marker|doodle|scribble|paper|cut ?out|clay|felt|woodblock|linocut/),
  grain: has(o, /grain|halftone|print|riso|paper|film|noise|texture|vintage|retro|screen ?print|woodblock|chalk|crayon/),
  glow: has(o, /neon|glow|light ?trail|synthwave|cyber/),
  ground: has(o, /chalk ?board|blackboard|neon|noir|night|space|dark/) ? '#16181b' : has(o, /paper|print|riso|ink|woodblock|watercolou?r|crayon|pencil|sketch|vintage/) ? '#f1e8d4' : null,
});

if (cmd === 'list') {
  for (const f of files) {
    const s = fs.readFileSync(path.join(dir, f), 'utf8'), vb = (s.match(/viewBox="([^"]+)"/) || [])[1] || 'none';
    const ids = [...s.matchAll(/<(g|path|circle|ellipse|rect|polygon)\b[^>]*\bid="([^"]+)"/g)].map(m => m[2]);
    console.log(`${f}: viewBox ${vb}, ${(s.match(/<path\b/g) || []).length} paths, colours ${hexes(s).join(' ') || 'none named'}`);
    console.log('  parts: ' + (ids.length ? ids.join(', ') : 'none named (name the groups that move, like arm-left, head, mouth, in the drawing app before animating)'));
    if (/<image\b/.test(s)) console.log('  holds a pasted picture: "keep" leaves it as it is; trace it or use "redraw"');
    if (/<text\b/.test(s)) console.log('  holds live text: the font must be installed, or convert text to outlines');
  }
  console.log(`\n${files.length} drawings. Next: node scripts/find.mjs "<topic> <mood>" for three styles, then "art.mjs keep" (free) or "art.mjs redraw" (credits) on each.`);
} else if (cmd === 'keep') {
  const o = style(), t = treatment(o), out = opt('out') || path.join(dir, 'styled-' + o.slug), pal = palette(o);
  fs.mkdirSync(out, { recursive: true });
  const defs = `<defs><filter id="ody-style" x="-5%" y="-5%" width="110%" height="110%">`
    + (t.wobble ? '<feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="3" result="w"/><feDisplacementMap in="SourceGraphic" in2="w" scale="5" xChannelSelector="R" yChannelSelector="G" result="a"/>' : '<feOffset in="SourceGraphic" result="a"/>')
    + (t.glow ? '<feGaussianBlur in="a" stdDeviation="6" result="g"/><feMerge result="a2"><feMergeNode in="g"/><feMergeNode in="g"/><feMergeNode in="a"/></feMerge>' : '<feOffset in="a" result="a2"/>')
    + (t.grain ? '<feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="1" seed="7" result="n"/><feColorMatrix in="n" type="saturate" values="0" result="ng"/><feComposite in="ng" in2="a2" operator="in" result="nm"/><feBlend in="a2" in2="nm" mode="multiply"/>' : '<feOffset in="a2"/>')
    + '</filter></defs>';
  const tiles = [];
  for (const f of files) {
    let s = fs.readFileSync(path.join(dir, f), 'utf8');
    const map = pal.length ? recolour(hexes(s), pal) : {};
    // one pass, so a colour moved to the palette is never moved again; short #abc forms are matched too
    const short = h => h[1] === h[2] && h[3] === h[4] && h[5] === h[6] ? '|#' + h[1] + h[3] + h[5] + '(?![0-9a-f])' : '';
    const keys = Object.keys(map); if (keys.length) s = s.replace(new RegExp(keys.map(k => k + short(k)).join('|'), 'gi'), m => map[(m.length === 4 ? '#' + [...m.slice(1)].map(c => c + c).join('') : m).toLowerCase()]);
    const vb = ((s.match(/viewBox="([^"]+)"/) || [])[1] || '0 0 1000 1000').split(/[\s,]+/).map(Number);
    s = s.replace(/(<svg\b[^>]*>)([\s\S]*)(<\/svg>)/i, (_, a, body, z) => a + defs + (t.ground ? `<rect x="${vb[0]}" y="${vb[1]}" width="${vb[2]}" height="${vb[3]}" fill="${t.ground}"/>` : '') + `<g filter="url(#ody-style)">${body}</g>` + z);
    fs.writeFileSync(path.join(out, f), s);
    tiles.push(`<figure><img src="${f}"><figcaption>${f}</figcaption></figure>`);
    console.log(`${f}: ${Object.keys(map).length} colours moved to the palette, ${[t.wobble && 'hand wobble', t.grain && 'grain', t.glow && 'glow', t.ground && 'ground ' + t.ground].filter(Boolean).join(', ') || 'lines kept clean'}`);
  }
  fs.writeFileSync(path.join(out, 'sheet.html'), `<!DOCTYPE html><meta charset="utf-8"><style>body{margin:0;background:${t.ground || '#e9e6df'};display:grid;grid-template-columns:repeat(${Math.min(3, files.length)},1fr);gap:24px;padding:24px;font:14px sans-serif;color:#777}figure{margin:0}img{width:100%;height:auto;max-height:${files.length > 3 ? 46 : 92}vh;object-fit:contain}</style>${tiles.join('')}<script>window.film={seconds:1,draw(){}}</script>`);
  console.log(`\nWrote ${out} (${files.length} drawings in ${o.name}${pal.length ? ', palette ' + o.palette : ', the drawing\'s own colours: this style names no palette'}).`);
  console.log(`Test frame: node scripts/render.mjs "${path.join(out, 'sheet.html')}" "${path.join(out, 'sheet.jpg')}" --still 0`);
  console.log('Show the sheet to the maker before anything moves. The lines are theirs; only paper, palette, texture and motion come from the style. Animate the named parts in film.html (each SVG loads as an <img> or inline, moved by draw(t)).');
} else if (cmd === 'redraw') {
  const o = style(), subject = opt('subject') || 'the drawing in the reference image';
  const r = spawnSync(process.execPath, [fileURLToPath(new URL('./find.mjs', import.meta.url)), '--prompt', o.slug, '--subject', subject, '--shape', opt('shape') || '16:9'], { encoding: 'utf8' });
  if (r.status) { console.error(r.stderr); process.exit(1) }
  console.log(`Attach these as reference images: ${files.map(f => path.join(dir, f)).join(', ')} (export PNG first if the tool takes no SVG).\n`);
  console.log(`Use the attached drawing as the reference. Keep its characters, shapes, proportions, poses, layout and every named part; redraw only the medium, marks, light and texture in the style below. Do not add people, props or text that are not in the drawing.\n`);
  console.log(r.stdout.trim());
  console.log('\nThis costs credits: say the price first (spend.mjs --check), make one drawing, and get the maker\'s yes that it is still their character before the rest.');
} else usage();
