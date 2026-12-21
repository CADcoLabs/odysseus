#!/usr/bin/env node
// Diagrams as frames: a small spec becomes an editorial SVG in the film's palette, checked before render, then built up
// node by node on the words of the voice.
//   node scripts/diagram.mjs draw spec.json --out frame.svg [--size 1920x1080] [--hand yes]
//        --hand yes: a hand-drawn look (each line and box edge drawn as two slightly wobbly, seeded strokes, the way
//        Excalidraw and rough.js look; labels unchanged). The default stays flat.
//   node scripts/diagram.mjs excalidraw spec.json --out diagram.excalidraw [--size 1920x1080]
//        the same layout as an editable Excalidraw file: a shape per node with its label inside, a bound arrow per link
//        (its label on the arrow), the title as free text, the highlight filled with the accent, the paper as background.
//        Ids and seeds come from a hash of the spec, so the same spec writes the same file.
//   node scripts/diagram.mjs reveal spec.json --words words.json --out <folder> [--size 1920x1080] [--hand yes]
//        words.json: [{ w, s, e }] (captime.mjs or whisper word times). Each node appears on the first word that names it;
//        writes step-01.svg... (one per node) and reveal.json with each step's time, for the edit list.
//   node scripts/diagram.mjs test      checks the Excalidraw file and the hand look end to end
// A whiteboard film: write the .excalidraw, open it at excalidraw.com (free, no account) to adjust, export a PNG, then
// `drawon.mjs render` draws it on stroke by stroke.
// spec.json: { "type": "flow" | "tree" | "cycle", "title": "...", "nodes": [{ "id", "label" }], "links": [["from", "to", "label?"]],
//              "highlight": "<one node id>", "palette": { "ink", "paper", "accent" } }  (palette: the chosen style's colours)
// The rules (guides/vfx.md, "Diagrams"): one highlighted node, flat ink lines, no shadows or gradients, every label fits its
// box, no box overlaps another or leaves the frame. A spec that breaks one is refused with the reason before anything is drawn.
// Built from: cathrynlavery/diagram-design (MIT), its editorial diagram rules (one focal node, flat marks, a check before render);
// excalidraw/excalidraw (MIT), its .excalidraw file format and its hand-drawn look.
import './oops.js'; // plain-English errors
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const FS = 34, CH = FS * 0.56, BW = 340, LINES = 3; // font size, average glyph width, box width, most lines a label may take
function wrap(label) { const words = String(label).split(/\s+/), max = Math.floor((BW - 40) / CH), out = []; let l = '';
  for (const w of words) { if (w.length > max) return null; if ((l + ' ' + w).trim().length > max) { out.push(l); l = w } else l = (l + ' ' + w).trim() }
  if (l) out.push(l); return out.length > LINES ? null : out }

export function check(spec) {
  const probs = [], ids = new Set((spec.nodes || []).map(n => n.id));
  if (!['flow', 'tree', 'cycle'].includes(spec.type)) probs.push(`type "${spec.type}" is not flow, tree or cycle`);
  if (!(spec.nodes || []).length) probs.push('no nodes');
  if ((spec.nodes || []).length > 9) probs.push(`${spec.nodes.length} nodes: a frame reads at most 9; split it into two frames`);
  for (const n of spec.nodes || []) { if (!n.id) probs.push('a node has no id'); if (!wrap(n.label ?? n.id)) probs.push(`"${String(n.label).slice(0, 40)}..." is too long: it does not fit its box in ${LINES} lines; shorten it`) }
  for (const l of spec.links || []) for (const e of l.slice(0, 2)) if (!ids.has(e)) probs.push(`a link goes to "${e}", which is not a node`);
  const h = [].concat(spec.highlight || []); if (h.length !== 1) probs.push(`one highlight, not ${h.length}: the eye needs one place to land`); else if (!ids.has(h[0])) probs.push(`the highlight "${h[0]}" is not a node`);
  return probs;
}
function layout(spec, W, H) {
  const N = spec.nodes, top = spec.title ? 200 : 90, pos = {};
  const bh = n => 40 + wrap(n.label ?? n.id).length * FS * 1.2;
  if (spec.type === 'cycle') { const r = Math.min(W, H - top) / 2 - 140, cx = W / 2, cy = top + (H - top) / 2; N.forEach((n, i) => { const a = -Math.PI / 2 + i * 2 * Math.PI / N.length; pos[n.id] = { x: cx + r * Math.cos(a) - BW / 2, y: cy + r * Math.sin(a) - bh(n) / 2 } }) }
  else if (spec.type === 'tree') {
    const kids = {}, has = new Set(); for (const [a, b] of spec.links || []) { (kids[a] ||= []).push(b); has.add(b) }
    const lv = {}, q = N.filter(n => !has.has(n.id)).map(n => [n.id, 0]); for (const n of N) if (!q.length) q.push([n.id, 0]);
    while (q.length) { const [id, d] = q.shift(); if (lv[id] !== undefined) continue; lv[id] = d; for (const k of kids[id] || []) q.push([k, d + 1]) }
    for (const n of N) if (lv[n.id] === undefined) lv[n.id] = 0;
    const rows = Math.max(...Object.values(lv)) + 1, byLv = {}; for (const n of N) (byLv[lv[n.id]] ||= []).push(n);
    for (const [d, ns] of Object.entries(byLv)) ns.forEach((n, i) => { pos[n.id] = { x: (W / (ns.length + 1)) * (i + 1) - BW / 2, y: top + (H - top - 60) / rows * (+d + .5) - bh(n) / 2 } });
  } else { const per = Math.max(1, Math.floor((W - 80) / (BW + 90))), rows = Math.ceil(N.length / per);
    N.forEach((n, i) => { const r = Math.floor(i / per), c = i % per, inRow = Math.min(per, N.length - r * per), gap = (W - inRow * BW) / (inRow + 1); pos[n.id] = { x: gap + c * (BW + gap), y: top + (H - top - 60) / rows * (r + .5) - bh(n) / 2 } }) }
  for (const n of N) { pos[n.id].w = BW; pos[n.id].h = bh(n) }
  return pos;
}
function overlaps(pos, W, H) {
  const p = [], v = Object.entries(pos);
  for (const [id, b] of v) if (b.x < 0 || b.y < 0 || b.x + b.w > W || b.y + b.h > H) p.push(`"${id}" leaves the frame`);
  for (let i = 0; i < v.length; i++) for (let j = i + 1; j < v.length; j++) { const [a, A] = v[i], [b, B] = v[j]; if (A.x < B.x + B.w + 20 && B.x < A.x + A.w + 20 && A.y < B.y + B.h + 20 && B.y < A.y + A.h + 20) p.push(`"${a}" and "${b}" overlap`) }
  return p;
}
// where a link's line starts and ends: on the line between the two box centres, GAP px outside each box
const GAP = 8;
function ends(pos, a, b) { const c = id => ({ x: pos[id].x + pos[id].w / 2, y: pos[id].y + pos[id].h / 2 });
  const A = c(a), B = c(b), dx = B.x - A.x, dy = B.y - A.y, cut = (bx, t) => { const s = Math.min(Math.abs((bx.w / 2 + GAP) / (dx || 1e-9)), Math.abs((bx.h / 2 + GAP) / (dy || 1e-9))); return t ? { x: B.x - dx * s, y: B.y - dy * s } : { x: A.x + dx * s, y: A.y + dy * s } }; return [cut(pos[a], 0), cut(pos[b], 1)] }
// seeded randomness, so the same spec always gives the same wobble, ids and seeds (FNV-1a hash, mulberry32 generator)
function hash(s) { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) } return h >>> 0 }
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }
const f1 = v => v.toFixed(1);
// one edge as two slightly different wobbly strokes, the way rough.js (Excalidraw's renderer) draws a line: ends nudged,
// the middle bowed a little to one side, the second pass a touch off the first
function rough(x1, y1, x2, y2, r, ink, sw) {
  const len = Math.hypot(x2 - x1, y2 - y1) || 1, ux = (x2 - x1) / len, uy = (y2 - y1) / len, nx = -uy, ny = ux, j = m => (r() * 2 - 1) * m, out = [];
  for (let k = 0; k < 2; k++) { const bow = j(Math.min(len / 60, 7)), at = t => [x1 + (x2 - x1) * t + nx * bow + j(2), y1 + (y2 - y1) * t + ny * bow + j(2)], [ax, ay] = at(0.3 + j(0.05)), [bx, by] = at(0.7 + j(0.05)), e = k ? 2.5 : 3.2;
    const o1 = len > 60 ? r() * 5 : 0, o2 = len > 60 ? r() * 5 : 0; // a slight overshoot past the corners, as a quick hand does
    out.push(`<path d="M${f1(x1 - ux * o1 + j(e))} ${f1(y1 - uy * o1 + j(e))}C${f1(ax)} ${f1(ay)} ${f1(bx)} ${f1(by)} ${f1(x2 + ux * o2 + j(e))} ${f1(y2 + uy * o2 + j(e))}" fill="none" stroke="${ink}" stroke-width="${(sw * (k ? 0.6 : 0.8)).toFixed(1)}" stroke-linecap="round"/>`) }
  return out.join('');
}
function svg(spec, pos, W, H, show, hand) {
  const P = { ink: '#1f1a14', paper: '#f2ede2', accent: '#c0392b', ...(spec.palette || {}) }, h = [].concat(spec.highlight)[0], on = id => !show || show.has(id);
  const edge = (a, b) => ends(pos, a, b), key = JSON.stringify(spec), R = k => rng(hash(key + '|' + k));
  if (hand) return handSvg(spec, pos, W, H, on, h, P, edge, R);
  const L = [`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">`, `<defs><marker id="arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="9" markerHeight="9" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="${P.ink}"/></marker></defs>`, `<rect width="${W}" height="${H}" fill="${P.paper}"/>`];
  if (spec.title) L.push(`<text x="${W / 2}" y="120" text-anchor="middle" font-family="Georgia, serif" font-size="54" fill="${P.ink}">${esc(spec.title)}</text>`);
  for (const [a, b, lab] of spec.links || []) { if (!on(a) || !on(b)) continue; const [s, e] = edge(a, b); L.push(`<line x1="${s.x.toFixed(1)}" y1="${s.y.toFixed(1)}" x2="${e.x.toFixed(1)}" y2="${e.y.toFixed(1)}" stroke="${P.ink}" stroke-width="3" marker-end="url(#arr)"/>`); if (lab) L.push(`<text x="${((s.x + e.x) / 2).toFixed(1)}" y="${((s.y + e.y) / 2 - 14).toFixed(1)}" text-anchor="middle" font-family="Georgia, serif" font-style="italic" font-size="28" fill="${P.ink}">${esc(lab)}</text>`) }
  for (const n of spec.nodes) { if (!on(n.id)) continue; const b = pos[n.id], hi = n.id === h, lines = wrap(n.label ?? n.id);
    L.push(`<rect x="${b.x.toFixed(1)}" y="${b.y.toFixed(1)}" width="${b.w}" height="${b.h.toFixed(1)}" fill="${hi ? P.accent : P.paper}" stroke="${P.ink}" stroke-width="${hi ? 4 : 3}"/>`);
    lines.forEach((t, i) => L.push(`<text x="${(b.x + b.w / 2).toFixed(1)}" y="${(b.y + 20 + FS * 1.2 * (i + .8)).toFixed(1)}" text-anchor="middle" font-family="Georgia, serif" font-size="${FS}" fill="${hi ? P.paper : P.ink}">${esc(t)}</text>`)) }
  return L.concat('</svg>').join('\n') + '\n';
}
// the hand-drawn look: the same layout and labels, every line and box edge drawn twice with a seeded wobble, the arrowhead as
// two short strokes; each node in its own <g data-node> group
function handSvg(spec, pos, W, H, on, h, P, edge, R) {
  const L = [`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">`, `<rect width="${W}" height="${H}" fill="${P.paper}"/>`];
  if (spec.title) L.push(`<text x="${W / 2}" y="120" text-anchor="middle" font-family="Georgia, serif" font-size="54" fill="${P.ink}">${esc(spec.title)}</text>`);
  for (const [a, b, lab] of spec.links || []) { if (!on(a) || !on(b)) continue; const [s, e] = edge(a, b), r = R(`link:${a}>${b}`), ang = Math.atan2(e.y - s.y, e.x - s.x);
    L.push(`<g data-link="${esc(a)}>${esc(b)}">` + rough(s.x, s.y, e.x, e.y, r, P.ink, 3) + [-1, 1].map(sd => rough(e.x, e.y, e.x - 22 * Math.cos(ang + sd * 0.45), e.y - 22 * Math.sin(ang + sd * 0.45), r, P.ink, 3)).join('') + '</g>');
    if (lab) L.push(`<text x="${((s.x + e.x) / 2).toFixed(1)}" y="${((s.y + e.y) / 2 - 14).toFixed(1)}" text-anchor="middle" font-family="Georgia, serif" font-style="italic" font-size="28" fill="${P.ink}">${esc(lab)}</text>`) }
  for (const n of spec.nodes) { if (!on(n.id)) continue; const b = pos[n.id], hi = n.id === h, lines = wrap(n.label ?? n.id), r = R(`node:${n.id}`), sw = hi ? 4 : 3, x2 = b.x + b.w, y2 = b.y + b.h;
    L.push(`<g data-node="${esc(n.id)}">`, `<rect x="${b.x.toFixed(1)}" y="${b.y.toFixed(1)}" width="${b.w}" height="${b.h.toFixed(1)}" fill="${hi ? P.accent : P.paper}"/>`,
      rough(b.x, b.y, x2, b.y, r, P.ink, sw) + rough(x2, b.y, x2, y2, r, P.ink, sw) + rough(x2, y2, b.x, y2, r, P.ink, sw) + rough(b.x, y2, b.x, b.y, r, P.ink, sw));
    lines.forEach((t, i) => L.push(`<text x="${(b.x + b.w / 2).toFixed(1)}" y="${(b.y + 20 + FS * 1.2 * (i + .8)).toFixed(1)}" text-anchor="middle" font-family="Georgia, serif" font-size="${FS}" fill="${hi ? P.paper : P.ink}">${esc(t)}</text>`));
    L.push('</g>') }
  return L.concat('</svg>').join('\n') + '\n';
}
// the same layout as an editable Excalidraw file (excalidraw/excalidraw, MIT): a rectangle per node with its label bound
// inside, a bound arrow per link with its label bound to the arrow, the title as free text. Ids and seeds come from a hash of
// the spec, so the same spec writes the same file. Bindings use the long-standing { elementId, focus, gap } form, which
// current Excalidraw migrates on load.
export function excalidraw(spec, pos, W, H) {
  const P = { ink: '#1f1a14', paper: '#f2ede2', accent: '#c0392b', ...(spec.palette || {}) }, hi = [].concat(spec.highlight)[0], key = JSON.stringify(spec);
  const r2 = v => Math.round(v * 100) / 100, hk = k => hash(key + '|' + k); let n = 0;
  const base = (k, type, x, y, w, h, extra) => ({ id: hk(k).toString(36) + (n++).toString(36).padStart(2, '0'), type, x: r2(x), y: r2(y), width: r2(w), height: r2(h), angle: 0,
    strokeColor: P.ink, backgroundColor: 'transparent', fillStyle: 'solid', strokeWidth: 2, strokeStyle: 'solid', roughness: 1, opacity: 100, groupIds: [], frameId: null, roundness: null,
    seed: hk(k + ':seed') % 2147483646 + 1, version: 1, versionNonce: hk(k + ':nonce') % 2147483646 + 1, isDeleted: false, boundElements: [], updated: 1, link: null, locked: false, ...extra });
  const text = (k, str, lines, cx, cy, fs, color, containerId) => { const w = Math.max(...lines.map(l => l.length)) * fs * 0.6, h = lines.length * fs * 1.25;
    return base(k, 'text', cx - w / 2, cy - h / 2, w, h, { strokeColor: color, text: lines.join('\n'), fontSize: fs, fontFamily: 1, textAlign: 'center', verticalAlign: 'middle', containerId, originalText: str, autoResize: true, lineHeight: 1.25 }) };
  const els = [], shape = {}, shapeEls = [];
  for (const nd of spec.nodes) { const b = pos[nd.id], on = nd.id === hi, label = String(nd.label ?? nd.id);
    const s = base(`node:${nd.id}`, 'rectangle', b.x, b.y, b.w, b.h, { backgroundColor: on ? P.accent : P.paper, strokeWidth: on ? 4 : 2 });
    const t = text(`label:${nd.id}`, label, wrap(label), b.x + b.w / 2, b.y + b.h / 2, 28, on ? P.paper : P.ink, s.id);
    s.boundElements.push({ id: t.id, type: 'text' }); shape[nd.id] = s; shapeEls.push(s, t) }
  if (spec.title) els.push(text('title', String(spec.title), [String(spec.title)], W / 2, 100, 54, P.ink, null));
  for (const [a, b, lab] of spec.links || []) { const [s, e] = ends(pos, a, b), dx = r2(e.x - s.x), dy = r2(e.y - s.y);
    const ar = base(`link:${a}>${b}`, 'arrow', s.x, s.y, Math.abs(dx), Math.abs(dy), { backgroundColor: 'transparent', roundness: { type: 2 }, points: [[0, 0], [dx, dy]], lastCommittedPoint: null,
      startBinding: { elementId: shape[a].id, focus: 0, gap: GAP }, endBinding: { elementId: shape[b].id, focus: 0, gap: GAP }, startArrowhead: null, endArrowhead: 'arrow', elbowed: false });
    shape[a].boundElements.push({ id: ar.id, type: 'arrow' }); shape[b].boundElements.push({ id: ar.id, type: 'arrow' }); els.push(ar);
    if (lab) { const t = text(`linklabel:${a}>${b}`, String(lab), [String(lab)], (s.x + e.x) / 2, (s.y + e.y) / 2, 24, P.ink, ar.id); ar.boundElements.push({ id: t.id, type: 'text' }); els.push(t) } }
  return { type: 'excalidraw', version: 2, source: 'odysseus diagram.mjs', elements: [...els, ...shapeEls], appState: { viewBackgroundColor: P.paper, gridSize: null }, files: {} };
}
const norm = s => String(s).toLowerCase().replace(/[^a-z0-9']+/g, ' ').trim();
export function times(spec, words) {
  const ws = words.map(w => ({ t: norm(w.w ?? w.word ?? w.text), s: +(w.s ?? w.start) })).filter(w => w.t);
  return spec.nodes.map(n => { const want = norm(n.label ?? n.id).split(' ');
    for (let i = 0; i + want.length <= ws.length; i++) if (want.every((x, k) => ws[i + k].t.replace(/'s$/, '') === x || ws[i + k].t === x + 's')) return { id: n.id, label: n.label ?? n.id, t: ws[i].s };
    return { id: n.id, label: n.label ?? n.id, t: null } });
}

// node scripts/diagram.mjs test: the Excalidraw file and the hand look checked end to end in a throwaway folder
function selfTest() {
  const me = fileURLToPath(import.meta.url), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'diagram-test-')), f = n => path.join(dir, n), read = n => { try { return fs.readFileSync(f(n), 'utf8') } catch { return '' } };
  const go = (...a) => spawnSync(process.execPath, [me, ...a], { encoding: 'utf8' }); let fails = 0; const T = (name, ok) => { if (!ok) fails++; console.log((ok ? 'ok   ' : 'FAIL ') + name) };
  const spec = { type: 'flow', title: 'How a letter crossed the sea', nodes: [{ id: 'w', label: 'Writer' }, { id: 'p', label: 'Port office' }, { id: 's', label: 'Ship' }, { id: 'r', label: 'Reader' }], links: [['w', 'p'], ['p', 's', 'six weeks'], ['s', 'r']], highlight: 's', palette: { ink: '#2b2118', paper: '#efe6d2', accent: '#b3341f' } };
  try {
    fs.writeFileSync(f('spec.json'), JSON.stringify(spec)); fs.writeFileSync(f('bad.json'), JSON.stringify({ ...spec, highlight: ['w', 's'] }));
    const a = go('excalidraw', f('spec.json'), '--out', f('a.excalidraw')), b = go('excalidraw', f('spec.json'), '--out', f('b.excalidraw'));
    let X = null; try { X = JSON.parse(read('a.excalidraw')) } catch { }
    const els = X?.elements || [], ids = new Map(els.map(e => [e.id, e])), of = t => els.filter(e => e.type === t), shapes = of('rectangle'), arrows = of('arrow'), texts = of('text');
    T('excalidraw: the file parses, paper as background', a.status === 0 && X?.type === 'excalidraw' && X.appState?.viewBackgroundColor === '#efe6d2');
    T('excalidraw: 4 shapes, 3 arrows, 4 node labels, 1 link label, 1 title', shapes.length === 4 && arrows.length === 3 && texts.filter(t => ids.get(t.containerId)?.type === 'rectangle').length === 4 && texts.filter(t => ids.get(t.containerId)?.type === 'arrow').length === 1 && texts.filter(t => !t.containerId).length === 1);
    T('excalidraw: arrows bind to shapes that list them back, bound texts are listed by their container', arrows.every(ar => [ar.startBinding, ar.endBinding].every(bd => (ids.get(bd?.elementId)?.boundElements || []).some(x => x.id === ar.id))) && texts.filter(t => t.containerId).every(t => (ids.get(t.containerId)?.boundElements || []).some(x => x.id === t.id)) && shapes.every(s => s.boundElements.every(x => ids.has(x.id))));
    T('excalidraw: the same spec writes the same bytes', b.status === 0 && read('a.excalidraw') !== '' && read('a.excalidraw') === read('b.excalidraw'));
    const r = go('excalidraw', f('bad.json'), '--out', f('bad.excalidraw')); T('excalidraw: a refused spec exits 2 and writes nothing', r.status === 2 && !fs.existsSync(f('bad.excalidraw')));
    go('draw', f('spec.json'), '--out', f('flat.svg')); go('draw', f('spec.json'), '--out', f('hand.svg'), '--hand', 'yes'); const h = read('hand.svg'), fl = read('flat.svg');
    T('hand: one group per node, balanced groups, differs from flat', (h.match(/<g data-node=/g) || []).length === 4 && (h.match(/<g[\s>]/g) || []).length === (h.match(/<\/g>/g) || []).length && h !== fl && h.trim().endsWith('</svg>'));
    T('hand: the flat default is unchanged byte for byte', crypto.createHash('sha1').update(fl).digest('hex') === '4750c3f5b1e352bbe0ad8a408e44105a50f53271');
  } finally { fs.rmSync(dir, { recursive: true, force: true }) }
  console.log(fails ? `${fails} failed` : 'all passed'); return fails ? 1 : 0;
}

if (process.argv[1] &&((a, b) => { try { return fs.realpathSync(path.resolve(a)) === fs.realpathSync(b) } catch { return path.resolve(a) === b } })(process.argv[1], fileURLToPath(import.meta.url))) {
  try {
    const a = process.argv.slice(2), o = {}, pos = [];
    for (let i = 0; i < a.length; i++) if (a[i].startsWith('--')) o[a[i].slice(2)] = a[i + 1] === undefined || a[i + 1].startsWith('--') ? true : a[++i]; else pos.push(a[i]);
    const [cmd, file] = pos; if (cmd === 'test') process.exit(selfTest());
    if (!['draw', 'reveal', 'excalidraw'].includes(cmd) || !file || !o.out) throw Error('node scripts/diagram.mjs draw spec.json --out frame.svg [--hand yes] | excalidraw spec.json --out diagram.excalidraw | reveal spec.json --words words.json --out <folder> | test');
    const spec = JSON.parse(fs.readFileSync(file, 'utf8')), [W, H] = String(o.size || '1920x1080').split('x').map(Number), hand = /^(yes|true|1)$/i.test(String(o.hand ?? 'no'));
    const probs = check(spec); let P = null; if (!probs.length) { P = layout(spec, W, H); probs.push(...overlaps(P, W, H)) }
    if (probs.length) { console.error(`Not drawn: ${probs.length} problem(s)\n${probs.map(p => '  - ' + p).join('\n')}`); process.exit(2) }
    if (cmd === 'excalidraw') { const X = excalidraw(spec, P, W, H), k = t => X.elements.filter(e => e.type === t).length; fs.mkdirSync(path.dirname(path.resolve(o.out)), { recursive: true }); fs.writeFileSync(o.out, JSON.stringify(X, null, 2) + '\n');
      console.log(`Wrote ${o.out}: ${k('rectangle')} shapes, ${k('arrow')} arrows, ${k('text')} texts. Open it at excalidraw.com (free, no account) to adjust, export a PNG, then drawon.mjs render draws it on.`); process.exit(0) }
    if (cmd === 'draw') { fs.mkdirSync(path.dirname(path.resolve(o.out)), { recursive: true }); fs.writeFileSync(o.out, svg(spec, P, W, H, null, hand)); console.log(`Drew ${o.out}${hand ? ' (hand-drawn)' : ''}: ${spec.nodes.length} nodes, ${(spec.links || []).length} links, highlight "${[].concat(spec.highlight)[0]}". Look at it at the size it will play before it goes in the edit.`); process.exit(0) }
    if (!o.words) throw Error('reveal needs --words words.json (captime.mjs or whisper word times)');
    const T = times(spec, JSON.parse(fs.readFileSync(o.words, 'utf8'))), last = Math.max(0, ...T.map(x => x.t ?? 0));
    const order = T.map((x, i) => ({ ...x, t: x.t ?? last, named: x.t !== null, i })).sort((p, q) => p.t - q.t || p.i - q.i);
    fs.mkdirSync(o.out, { recursive: true }); const shown = new Set(), steps = [];
    order.forEach((x, k) => { shown.add(x.id); const f = `step-${String(k + 1).padStart(2, '0')}.svg`; fs.writeFileSync(path.join(o.out, f), svg(spec, P, W, H, new Set(shown), hand)); steps.push({ step: k + 1, node: x.id, label: x.label, at: +x.t.toFixed(2), file: f, named: x.named }) });
    fs.writeFileSync(path.join(o.out, 'reveal.json'), JSON.stringify({ size: [W, H], steps }, null, 2));
    console.log(steps.map(s => `${s.label.toLowerCase()} ${s.at.toFixed(2)}${s.named ? '' : '  (never named in the voice: shown with the last one; name it or cut it)'}`).join('\n') + `\nWrote ${steps.length} steps and reveal.json in ${o.out}. Each step holds until the next; render them as one shot (render.mjs) or cut them in the edit list.`);
  } catch (e) { if (e?.code) throw e; throw Error(String(e?.message || e).trim().split(/\r?\n/).map(s => s.replace(/\.$/, '')).join('; ')) }
}
