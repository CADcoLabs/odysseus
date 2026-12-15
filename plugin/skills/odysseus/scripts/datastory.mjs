#!/usr/bin/env node
// A CSV becomes a checked data story for an explainer: the findings plain maths can prove, each with its exact number and the
// rows it came from, one flat editorial chart per finding, and a check of every number the script means to say out loud.
//   node scripts/datastory.mjs <data.csv> [--out <folder>] [--look <palette json or "ink">] [--size 1920x1080] [--claims claims.txt]
//        reads the CSV (header row first; quotes, commas and "" inside quotes are fine) and works out each column's type
//        (number, date, category). Writes <out>/story.md (default folder: <csv name>-story) with the findings: the biggest
//        and smallest category, the top category's share of the total, the biggest change from the first to the last date,
//        and any value more than 3 standard deviations from the mean; and one SVG per finding (chart-01.svg ...): bars for
//        categories (axis from zero), a line for dates. Flat: one bar or point in the accent colour, the rest in ink, no 3D,
//        no gradients, no shadows; the title states the finding; "Source: <csv name>" at the bottom.
//        --look: "ink" (default) or a JSON file with { "paper", "ink", "accent" } colours (#rrggbb). --size: the chart size.
//        --claims: one claim per line with a number in it ("Sales doubled from 2019 to 2023", "Asia is 41% of the total").
//        Each is marked ok, off (data says X) or can't check, by finding the column, category and date names in the claim and
//        working out what it states (a share in %, doubled/tripled/halved, a % change, a difference, a total), allowing 1 %
//        for rounding. Any claim off: exit 2 with the list, so a wrong number never reaches the script.
//   node scripts/datastory.mjs test                                       self-check
// Built from: ideas only, code is our own. QinghongLin/data2story-skill (MIT) for the idea of turning a table into a story
// whose every finding is computed and every claim is checked against the data.
import './oops.js'; // plain-English errors
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// ---------- CSV ----------
export function parseCsv(text) {
  const s = String(text).replace(/^﻿/, ''), rows = []; let row = [], f = '', q = false, i = 0, any = false;
  for (; i < s.length; i++) {
    const c = s[i];
    if (q) { if (c === '"') { if (s[i + 1] === '"') { f += '"'; i++ } else q = false } else f += c; continue }
    if (c === '"' && f === '') { q = true; any = true }
    else if (c === ',') { row.push(f); f = ''; any = true }
    else if (c === '\n' || c === '\r') { if (c === '\r' && s[i + 1] === '\n') i++; row.push(f); if (any || f !== '' || row.length > 1) rows.push(row); row = []; f = ''; any = false }
    else { f += c; any = true }
  }
  if (q) throw plain('a quote is never closed in the CSV: check the quotes', 2);
  if (any || f !== '') { row.push(f); rows.push(row) }
  if (!rows.length) throw plain('the CSV is empty', 2);
  const header = rows[0].map(h => h.trim()), body = rows.slice(1).filter(r => r.some(x => x.trim() !== ''));
  return { header, rows: body.map(r => header.map((_, j) => (r[j] ?? '').trim())) };
}
export const toNum = v => { const t = String(v).replace(/[\s$€£,%]/g, ''); return t !== '' && /^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(t) ? Number(t) : NaN };
const isDate = v => /^\d{4}(-\d{2}(-\d{2})?)?$/.test(v) || /^\d{4}\/\d{1,2}(\/\d{1,2})?$/.test(v);
export function types({ header, rows }) {
  return header.map((h, j) => {
    const v = rows.map(r => r[j]).filter(x => x !== '');
    if (!v.length) return 'category';
    const years = v.every(x => /^\d{4}$/.test(x) && +x >= 1000 && +x <= 2999);
    if (v.every(isDate) && (!years || /year|date|month|time|period|yr/i.test(h) || new Set(v).size < v.length)) return 'date';
    if (v.every(x => !isNaN(toNum(x)))) return 'number';
    return 'category';
  });
}

// ---------- maths ----------
const fmt = n => { const r = Math.round(n * 100) / 100; return r.toLocaleString('en-US', { maximumFractionDigits: 2 }) };
const pct = n => (Math.round(n * 10) / 10).toFixed(1) + '%';
const sum = a => a.reduce((x, y) => x + y, 0);
const lineNo = i => i + 2; // the CSV line of data row i (the header is line 1)
const rowsText = ix => { const l = ix.map(lineNo); return (l.length === 1 ? 'row ' : 'rows ') + (l.length > 12 ? l.slice(0, 12).join(', ') + ` and ${l.length - 12} more` : l.join(', ')) };
export function shape(d) {
  const t = d.types || types(d), col = k => t.indexOf(k);
  const measure = t.findIndex(x => x === 'number'), cat = col('category'), date = col('date');
  return { t, measure, cat, date };
}
const group = (d, key, measure, filter = () => true) => {
  const m = new Map();
  d.rows.forEach((r, i) => { if (!filter(r)) return; const k = r[key], v = toNum(r[measure]); if (isNaN(v)) return; const g = m.get(k) || { key: k, total: 0, rows: [] }; g.total += v; g.rows.push(i); m.set(k, g) });
  return [...m.values()];
};
const sortDates = a => [...a].sort((x, y) => x < y ? -1 : x > y ? 1 : 0);

export function findings(d) {
  const { measure, cat, date } = shape(d), out = [];
  if (measure < 0) return out;
  const mName = d.header[measure], all = d.rows.map((r, i) => [toNum(r[measure]), i]).filter(x => !isNaN(x[0]));
  const total = sum(all.map(x => x[0]));
  if (cat >= 0) {
    const g = group(d, cat, measure).sort((a, b) => b.total - a.total), cName = d.header[cat];
    if (g.length >= 2) {
      const top = g[0], low = g[g.length - 1], bars = g.map(x => ({ label: x.key, value: x.total }));
      out.push({ kind: 'bar', title: `${top.key} has the most ${mName}: ${fmt(top.total)}`, text: `${top.key} is the biggest ${cName} by ${mName}: ${fmt(top.total)}.`, number: top.total, rows: top.rows, bars, hi: 0 });
      out.push({ kind: 'bar', title: `${top.key} is ${pct(top.total / total * 100)} of all ${mName}`, text: `${top.key} is ${pct(top.total / total * 100)} of the total ${mName} (${fmt(top.total)} of ${fmt(total)}).`, number: top.total / total * 100, rows: all.map(x => x[1]), bars, hi: 0 });
      out.push({ kind: 'bar', title: `${low.key} has the least ${mName}: ${fmt(low.total)}`, text: `${low.key} is the smallest ${cName} by ${mName}: ${fmt(low.total)}.`, number: low.total, rows: low.rows, bars, hi: g.length - 1 });
    }
  } else if (all.length >= 2) {
    const s = [...all].sort((a, b) => b[0] - a[0]), lab = i => date >= 0 ? d.rows[i][date] : `row ${lineNo(i)}`, bars = s.slice(0, 20).map(x => ({ label: lab(x[1]), value: x[0] }));
    out.push({ kind: 'bar', title: `The biggest ${mName} is ${fmt(s[0][0])}`, text: `The biggest ${mName} is ${fmt(s[0][0])}.`, number: s[0][0], rows: [s[0][1]], bars, hi: 0 });
    out.push({ kind: 'bar', title: `The smallest ${mName} is ${fmt(s[s.length - 1][0])}`, text: `The smallest ${mName} is ${fmt(s[s.length - 1][0])}.`, number: s[s.length - 1][0], rows: [s[s.length - 1][1]], bars: s.slice(-20).map(x => ({ label: lab(x[1]), value: x[0] })), hi: Math.min(20, s.length) - 1 });
  }
  if (date >= 0) {
    const dates = sortDates([...new Set(d.rows.map(r => r[date]).filter(Boolean))]);
    if (dates.length >= 2) {
      const first = dates[0], last = dates[dates.length - 1], series = [];
      const cats = cat >= 0 ? [...new Set(d.rows.map(r => r[cat]))] : [null];
      for (const c of cats) {
        const pts = group(d, date, measure, r => c === null || r[cat] === c), at = k => pts.find(p => p.key === k);
        const a = at(first), b = at(last); if (!a || !b) continue;
        series.push({ c, a, b, change: b.total - a.total, rel: a.total ? (b.total - a.total) / Math.abs(a.total) : Infinity, pts: sortDates(pts.map(p => p.key)).map(k => ({ label: k, value: at(k).total })) });
      }
      series.sort((x, y) => Math.abs(y.rel) - Math.abs(x.rel) || Math.abs(y.change) - Math.abs(x.change));
      const s = series[0];
      if (s) {
        const who = s.c === null ? mName : `${s.c} ${mName}`, how = s.change >= 0 ? 'rose' : 'fell', p = isFinite(s.rel) ? ` (${s.rel >= 0 ? '+' : ''}${pct(s.rel * 100)})` : '';
        out.push({ kind: 'line', title: `${who} ${how} from ${fmt(s.a.total)} in ${first} to ${fmt(s.b.total)} in ${last}`, text: `The biggest change from ${first} to ${last}: ${who} ${how} from ${fmt(s.a.total)} to ${fmt(s.b.total)}${p}.`, number: s.change, rows: [...s.a.rows, ...s.b.rows], points: s.pts, hi: s.pts.length - 1 });
      }
    }
  }
  if (all.length >= 3) {
    const mean = total / all.length, sd = Math.sqrt(sum(all.map(x => (x[0] - mean) ** 2)) / all.length);
    for (const [v, i] of all) if (sd > 0 && Math.abs(v - mean) > 3 * sd) {
      const s = [...all].sort((a, b) => b[0] - a[0]).slice(0, 20), lab = k => cat >= 0 ? `${d.rows[k][cat]} (${lineNo(k)})` : `row ${lineNo(k)}`;
      out.push({ kind: 'bar', title: `${fmt(v)} is far outside the rest`, text: `${mName} ${fmt(v)} is more than 3 standard deviations from the mean (${fmt(mean)}, sd ${fmt(sd)}).`, number: v, rows: [i], bars: s.map(x => ({ label: lab(x[1]), value: x[0] })), hi: Math.max(0, s.findIndex(x => x[1] === i)) });
    }
  }
  return out;
}

// ---------- charts ----------
export const INK = { paper: '#f4efe6', ink: '#1d1d1b', accent: '#c8102e', soft: '#8a857c' };
const x = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const nice = m => { if (m <= 0) return 1; const p = 10 ** Math.floor(Math.log10(m)), f = m / p; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * p };
const frame = (W, H, look, title, source, inner, extra = '') => `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" data-accent="${look.accent}"${extra}>
<rect width="${W}" height="${H}" fill="${look.paper}"/>
<text x="${W * 0.06}" y="${H * 0.12}" font-family="Georgia, serif" font-size="${Math.round(H * 0.05)}" font-weight="bold" fill="${look.ink}">${x(title)}</text>
${inner}
<text x="${W * 0.06}" y="${H * 0.95}" font-family="Georgia, serif" font-size="${Math.round(H * 0.022)}" fill="${look.soft || look.ink}">Source: ${x(source)}</text>
</svg>
`;
export function barSvg({ title, bars, hi = 0, source = 'data', W = 1920, H = 1080, look = INK }) {
  const L = W * 0.08, R = W * 0.94, T = H * 0.2, B = H * 0.8, max = nice(Math.max(...bars.map(b => b.value), 0)), min = Math.min(0, ...bars.map(b => b.value));
  const lo = min < 0 ? -nice(-min) : 0, y = v => B - (v - lo) / (max - lo) * (B - T), slot = (R - L) / bars.length, bw = slot * 0.62, fs = Math.round(H * 0.024);
  let g = `<g class="axis" data-min="${lo}">`;
  for (let k = 0; k <= 4; k++) { const v = lo + (max - lo) * k / 4; g += `<line x1="${L}" x2="${R}" y1="${y(v)}" y2="${y(v)}" stroke="${look.ink}" stroke-opacity="${v === 0 ? 1 : 0.15}" stroke-width="${v === 0 ? 2 : 1}"/><text x="${L - 12}" y="${y(v) + fs * 0.35}" text-anchor="end" font-family="Georgia, serif" font-size="${fs}" fill="${look.ink}">${fmt(v)}</text>` }
  g += '</g>';
  bars.forEach((b, i) => {
    const cx = L + slot * i + slot / 2, top = y(Math.max(0, b.value)), h = Math.abs(y(b.value) - y(0)), c = i === hi ? look.accent : look.ink;
    g += `<rect class="bar" x="${(cx - bw / 2).toFixed(1)}" y="${top.toFixed(1)}" width="${bw.toFixed(1)}" height="${h.toFixed(1)}" fill="${c}"/>`;
    g += `<text x="${cx.toFixed(1)}" y="${(top - 10).toFixed(1)}" text-anchor="middle" font-family="Georgia, serif" font-size="${fs}" fill="${c}">${fmt(b.value)}</text>`;
    g += `<text x="${cx.toFixed(1)}" y="${(y(lo) + fs * 1.5).toFixed(1)}" text-anchor="middle" font-family="Georgia, serif" font-size="${fs}" fill="${look.ink}">${x(b.label)}</text>`;
  });
  return frame(W, H, look, title, source, g);
}
export function lineSvg({ title, points, hi, source = 'data', W = 1920, H = 1080, look = INK }) {
  const L = W * 0.08, R = W * 0.94, T = H * 0.2, B = H * 0.8, vs = points.map(p => p.value), fs = Math.round(H * 0.024);
  let lo = Math.min(...vs), top = Math.max(...vs); if (lo >= 0 && lo < top * 0.5) lo = 0; const pad = (top - lo) * 0.1 || 1; if (lo !== 0) lo -= pad; top += pad;
  const y = v => B - (v - lo) / (top - lo) * (B - T), xx = i => points.length === 1 ? (L + R) / 2 : L + (R - L) * i / (points.length - 1), h = hi ?? points.length - 1;
  let g = `<g class="axis" data-min="${fmt(lo)}">`;
  for (let k = 0; k <= 4; k++) { const v = lo + (top - lo) * k / 4; g += `<line x1="${L}" x2="${R}" y1="${y(v)}" y2="${y(v)}" stroke="${look.ink}" stroke-opacity="${k === 0 ? 1 : 0.15}" stroke-width="${k === 0 ? 2 : 1}"/><text x="${L - 12}" y="${y(v) + fs * 0.35}" text-anchor="end" font-family="Georgia, serif" font-size="${fs}" fill="${look.ink}">${fmt(v)}</text>` }
  g += '</g>';
  g += `<polyline fill="none" stroke="${look.ink}" stroke-width="4" points="${points.map((p, i) => `${xx(i).toFixed(1)},${y(p.value).toFixed(1)}`).join(' ')}"/>`;
  points.forEach((p, i) => {
    const c = i === h ? look.accent : look.ink;
    g += `<circle class="point" cx="${xx(i).toFixed(1)}" cy="${y(p.value).toFixed(1)}" r="${i === h ? 12 : 6}" fill="${c}"/>`;
    if (i === h || i === 0) g += `<text x="${xx(i).toFixed(1)}" y="${(y(p.value) - 20).toFixed(1)}" text-anchor="middle" font-family="Georgia, serif" font-size="${fs}" fill="${c}">${fmt(p.value)}</text>`;
    g += `<text x="${xx(i).toFixed(1)}" y="${(B + fs * 1.5).toFixed(1)}" text-anchor="middle" font-family="Georgia, serif" font-size="${fs}" fill="${look.ink}">${x(p.label)}</text>`;
  });
  return frame(W, H, look, title, source, g);
}

// ---------- claims ----------
const WORDS = { doubled: 2, double: 2, twice: 2, tripled: 3, triple: 3, quadrupled: 4, halved: 0.5, half: 0.5 };
const escRe = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const mentions = (claim, name) => new RegExp(`(^|[^\\w])${escRe(name)}([^\\w]|$)`, 'i').test(claim);
export function checkClaim(claim, d) {
  const { t } = shape(d), c = String(claim);
  const nums = t.map((k, j) => k === 'number' ? j : -1).filter(j => j >= 0);
  const measure = nums.find(j => mentions(c, d.header[j])) ?? nums[0];
  if (measure === undefined) return { status: 'cant', why: 'no number column' };
  const cat = t.indexOf('category'), date = t.indexOf('date');
  const catVals = cat >= 0 ? [...new Set(d.rows.map(r => r[cat]))].filter(Boolean).sort((a, b) => b.length - a.length) : [];
  const cats = []; let rest = c;
  for (const v of catVals) if (mentions(rest, v)) { cats.push([rest.search(new RegExp(escRe(v), 'i')), v]); rest = rest.replace(new RegExp(escRe(v), 'ig'), ' ') }
  cats.sort((a, b) => a[0] - b[0]);
  const dateVals = date >= 0 ? [...new Set(d.rows.map(r => r[date]))] : [];
  const dates = [];
  for (const m of c.matchAll(/\b\d{4}(?:[-/]\d{1,2}(?:[-/]\d{1,2})?)?\b/g)) if (dateVals.some(v => v === m[0] || v.startsWith(m[0]))) dates.push(m[0]);
  let stripped = c; for (const v of dates) stripped = stripped.replace(v, ' ');
  for (const [, v] of cats) stripped = stripped.replace(new RegExp(escRe(v), 'ig'), ' ');
  const pm = /(-?\d[\d,]*(?:\.\d+)?)\s*(%|percent|per cent)/i.exec(stripped);
  const nm = [...stripped.matchAll(/(-?\d[\d,]*(?:\.\d+)?)\s*(k|thousand|m|million|bn|billion)?\b/gi)];
  const word = Object.keys(WORDS).find(w => new RegExp(`\\b${w}\\b`, 'i').test(c)), timesM = /(\d+(?:\.\d+)?)\s*(x|times)\b/i.exec(stripped);
  const ratio = word ? WORDS[word] : timesM ? +timesM[1] : null;
  const scale = s => ({ k: 1e3, thousand: 1e3, m: 1e6, million: 1e6, bn: 1e9, billion: 1e9 }[String(s || '').toLowerCase()] || 1);
  const tot = (cv, dv) => sum(d.rows.filter(r => (cv == null || r[cat] === cv) && (dv == null || r[date] === dv || r[date].startsWith(dv))).map(r => toNum(r[measure])).filter(v => !isNaN(v)));
  const cv = cats[0] ? cats[0][1] : null, within = (said, real, pts) => pts ? Math.abs(said - real) <= 1 : Math.abs(said - real) <= Math.max(Math.abs(real) * 0.01, 1e-9);
  const res = (said, real, kind, unit = '') => ({ status: within(said, real, unit === '%') ? 'ok' : 'off', says: unit === '%' ? pct(real) : unit === 'x' ? fmt(real) + 'x' : fmt(real), kind });
  if (dates.length >= 2 && (ratio || pm || /\b(rose|grew|fell|dropped|increased|decreased|up|down|more|less|change)\b/i.test(c))) {
    const a = tot(cv, dates[0]), b = tot(cv, dates[dates.length - 1]);
    if (ratio) return a ? res(ratio, b / a, 'ratio', 'x') : { status: 'cant', why: 'the first value is zero' };
    const down = /\b(fell|dropped|decreased|down|less|shrank)\b/i.test(c);
    if (pm) { const said = +pm[1].replace(/,/g, '') * (down ? -1 : 1); return a ? res(said, (b - a) / Math.abs(a) * 100, 'change', '%') : { status: 'cant', why: 'the first value is zero' } }
    if (nm.length) { const said = +nm[0][1].replace(/,/g, '') * scale(nm[0][2]) * (down ? -1 : 1); return res(said, b - a, 'difference') }
  }
  if (cats.length >= 2 && dates.length <= 1) {
    const a = tot(cats[0][1], dates[0]), b = tot(cats[1][1], dates[0]);
    if (ratio) return b ? res(ratio, a / b, 'ratio', 'x') : { status: 'cant', why: 'divides by zero' };
    if (pm && /\b(more|less|bigger|smaller|higher|lower)\b/i.test(c)) return b ? res(+pm[1].replace(/,/g, '') * (/\b(less|smaller|lower)\b/i.test(c) ? -1 : 1), (a - b) / Math.abs(b) * 100, 'change', '%') : { status: 'cant' };
    if (nm.length && /\b(more|less|bigger|smaller|higher|lower|than)\b/i.test(c)) return res(+nm[0][1].replace(/,/g, '') * scale(nm[0][2]), Math.abs(a - b), 'difference');
  }
  if (pm && cv != null && dates.length <= 1) return res(+pm[1].replace(/,/g, ''), tot(cv, dates[0]) / tot(null, dates[0]) * 100, 'share', '%');
  if (!pm && !ratio && nm.length && (cv != null || dates.length === 1 || /\b(total|sum|all|in all|altogether)\b/i.test(c))) return res(+nm[0][1].replace(/,/g, '') * scale(nm[0][2]), tot(cv, dates[0]), 'total');
  return { status: 'cant', why: 'no column, category or date it names, or no number to check' };
}

// ---------- the story ----------
const plain = (m, code = 1) => Object.assign(Error(m), { plain: true, code });
const fail = (m, code = 1) => { console.error(m); process.exit(code) };
function flags(a) { const o = { _: [] }; for (let i = 0; i < a.length; i++) { const k = a[i]; if (k.startsWith('--')) o[k.slice(2)] = a[++i]; else o._.push(k) } return o }
function readLook(v) {
  if (!v || v === 'ink') return INK;
  if (!fs.existsSync(v)) throw plain(`--look: not found: ${v} (use "ink" or a JSON file with paper, ink and accent colours)`);
  const j = JSON.parse(fs.readFileSync(v, 'utf8')), hex = s => /^#[0-9a-f]{6}$/i.test(s || '');
  if (!hex(j.ink) || !hex(j.accent) || !hex(j.paper)) throw plain('--look: the JSON needs "paper", "ink" and "accent" as #rrggbb colours');
  return { ...INK, ...j };
}
export function story(csvFile, { out, look = INK, W = 1920, H = 1080, claims = [] } = {}) {
  const d = parseCsv(fs.readFileSync(csvFile, 'utf8')); d.types = types(d);
  if (!d.rows.length) throw plain('the CSV has a header but no rows', 2);
  const src = path.basename(csvFile), f = findings(d);
  fs.mkdirSync(out, { recursive: true });
  const md = [`# Data story: ${src}`, '', `${d.rows.length} rows. Columns: ${d.header.map((h, j) => `${h} (${d.types[j]})`).join(', ')}.`, '', '## Findings', ''];
  if (!f.length) md.push('No findings: the CSV needs a number column.');
  f.forEach((x, i) => {
    const name = `chart-${String(i + 1).padStart(2, '0')}.svg`;
    fs.writeFileSync(path.join(out, name), x.kind === 'line' ? lineSvg({ title: x.title, points: x.points, hi: x.hi, source: src, W, H, look }) : barSvg({ title: x.title, bars: x.bars, hi: x.hi, source: src, W, H, look }));
    md.push(`${i + 1}. ${x.text} From ${rowsText(x.rows)} of ${src}. Chart: ${name}`);
  });
  const checked = claims.map(c => ({ claim: c, ...checkClaim(c, d) }));
  if (checked.length) { md.push('', '## Claims', ''); for (const c of checked) md.push(`- ${mark(c)}: ${c.claim}`) }
  fs.writeFileSync(path.join(out, 'story.md'), md.join('\n') + '\n');
  return { findings: f, checked, d };
}
const mark = c => c.status === 'ok' ? 'ok' : c.status === 'off' ? `off (data says ${c.says})` : "can't check";

function selfTest() {
  const r = [], t = (n, f) => { let ok = false; try { ok = !!f() } catch {} r.push([n, ok]) };
  const d = parseCsv('year,region,sales\r\n2019,Asia,100\n2019,"Euro, pe",80\n2023,Asia,200\n2023,"Euro, pe",""\n2023,"He said ""hi""",5\n');
  t('the CSV parser keeps quoted commas and "" quotes', () => d.rows[1][1] === 'Euro, pe' && d.rows[4][1] === 'He said "hi"' && d.rows.length === 5 && d.rows[3][2] === '');
  d.types = types(d);
  t('column types: date, category, number', () => d.types.join() === 'date,category,number');
  const f = findings(d);
  t('findings: biggest, share, smallest, change', () => f[0].number === 300 && Math.abs(f[1].number - 300 / 385 * 100) < 1e-9 && f[2].number === 5 && f.some(x => x.kind === 'line' && x.number === 100));
  const ck = s => checkClaim(s, d);
  t('a true ratio claim is ok', () => ck('Asia sales doubled from 2019 to 2023').status === 'ok');
  t('a wrong ratio claim is off', () => { const c = ck('Asia sales tripled from 2019 to 2023'); return c.status === 'off' && c.says === '2x' });
  t('a share within 1 point is ok, beyond it off', () => ck('Asia is 78% of the total').status === 'ok' && ck('Asia is 70% of the total').says === '77.9%');
  t('a % change and a total', () => ck('Asia grew 100% from 2019 to 2023').status === 'ok' && ck('Asia sales were 300 in all').status === 'ok' && ck('Asia sales were 310 in all').status === 'off');
  t("a claim it cannot place is can't check", () => ck('The moon is 4 km away').status === 'cant');
  const b = barSvg({ title: 'T', bars: [{ label: 'a', value: 3 }, { label: 'b', value: 5 }], hi: 1, source: 'x.csv' });
  t('a bar chart: accent on one bar, axis from zero, flat, source', () => (b.match(/class="bar"[^>]*fill="#c8102e"/g) || []).length === 1 && /data-min="0"/.test(b) && !/gradient|filter|shadow/i.test(b) && /Source: x\.csv/.test(b));
  const l = lineSvg({ title: 'T', points: [{ label: '2019', value: 1 }, { label: '2023', value: 2 }], source: 'x.csv' });
  t('a line chart: a polyline and one accent point', () => /<polyline/.test(l) && (l.match(/class="point"[^>]*fill="#c8102e"/g) || []).length === 1);
  t('an unclosed quote is refused', () => { try { parseCsv('a,b\n"x,1\n'); return false } catch (e) { return e.plain } });
  return r;
}

const USE = 'use: node scripts/datastory.mjs <data.csv> [--out <folder>] [--look <palette json or "ink">] [--size 1920x1080] [--claims claims.txt] | test';

if (process.argv[1] && ((a, b) => { try { return fs.realpathSync(path.resolve(a)) === fs.realpathSync(b) } catch { return path.resolve(a) === b } })(process.argv[1], fileURLToPath(import.meta.url))) {
  const o = flags(process.argv.slice(2));
  try {
    if (o._[0] === 'test' && o._.length === 1) {
      const r = selfTest(); for (const [t, ok] of r) console.log((ok ? 'ok   ' : 'FAIL ') + t);
      const n = r.filter(x => !x[1]).length; console.log(n ? `${n} failed` : 'all passed'); process.exit(n ? 1 : 0);
    }
    const csv = o._[0]; if (!csv) fail(USE);
    if (!fs.existsSync(csv) || !fs.statSync(csv).isFile()) fail(`not found: ${csv}`);
    const m = /^(\d{2,5})x(\d{2,5})$/i.exec(o.size || '1920x1080'); if (!m) fail('--size must look like 1920x1080');
    let claims = [];
    if (o.claims) { if (!fs.existsSync(o.claims)) fail(`--claims: not found: ${o.claims}`); claims = fs.readFileSync(o.claims, 'utf8').split(/\r?\n/).map(s => s.trim()).filter(s => s && !s.startsWith('#')) }
    const out = path.resolve(o.out || path.parse(csv).name + '-story');
    const { findings: f, checked } = story(csv, { out, look: readLook(o.look), W: +m[1], H: +m[2], claims });
    console.log(`${f.length} findings and ${f.length} charts -> ${path.join(out, 'story.md')}`);
    for (const c of checked) console.log(`  ${mark(c)}: ${c.claim}`);
    const off = checked.filter(c => c.status === 'off').length;
    if (off) fail(`${off} claim${off > 1 ? 's are' : ' is'} off: fix the number${off > 1 ? 's' : ''} before it reaches the script`, 2);
  } catch (e) {
    if (e && e.plain) fail(e.message, e.code || 1);
    throw e;
  }
}
