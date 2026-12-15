#!/usr/bin/env node
// Paid ads, read and planned, never run: what an ad account's export says (what to cut, what is tired, what wins), whether two
// variants really differ, and a campaign plan the maker launches themself. Nothing here logs in, spends, posts or changes an account.
//   node scripts/adspend.mjs audit <export.csv> [--min 1000]     a Meta, Google or TikTok Ads export: cut, tired, keep, too early
//   node scripts/adspend.mjs compare --a 12/400 --b 17/410        clicks/views (or results/clicks) of two variants: a winner, or how many more views
//   node scripts/adspend.mjs plan --budget 300 --days 10 --goal calls --ads 3 [--platform meta] [--area "..."] [--finance yes] [--out plan.md]
//   node scripts/adspend.mjs test
// A connector that can act on an ad account (a Meta, Google or TikTok Ads tool) is a plug-in: it is used only after the maker says
// yes to that exact action at run time, with the amount stated, and never to raise a budget, launch or pause on its own.
// Guide: guides/ads.md, "Paid ads: read, plan, never run".
// Built from: AgriciDaniel/claude-ads (MIT), nowork-studio/notfair-plugin (MIT), thatrebeccarae/claude-marketing (MIT), logly/mureo
// (Apache-2.0) and Ryze-AI-Adgent/marketing-engineering-skills, the audit questions; Yuzzyuk/marketing-os (MIT), ad fatigue;
// ianarawjo/evalstats and dolev31/lasagna (Apache-2.0), an interval before calling a winner; adkit/ads-skills (MIT), kLOsk/adloop
// (MIT), fourteenwm/ppc-ai-skills (MIT), XuHo-IT/Content-Agent-Kit (MIT) and ProjectDXAI/labrat (MIT), the plan with a spend preview.
// The code is our own.
import './oops.js'; // plain-English errors
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { csv } from './ads.mjs';

// ---------- reading an export from any of the three ad managers ----------
const COLS = {
  ad: /^(ad name|ad|ad_name|creative name|campaign name|campaign)$/,
  day: /^(day|date|reporting starts|date start|stat_time_day|by day)$/,
  spend: /^(amount spent.*|cost|spend|total cost|cost \(.*\))$/,
  impr: /^(impressions|impr\.?|impression)$/,
  clicks: /^(link clicks|clicks( \(all\))?|clicks)$/,
  results: /^(results|conversions|conv\.?|leads|calls|purchases|website purchases)$/,
  freq: /^(frequency)$/,
};
const num = s => { const n = Number(String(s ?? '').replace(/[^0-9.\-]/g, '')); return Number.isFinite(n) ? n : 0 };
export function readExport(text) {
  const rows = csv(text); if (!rows.length) throw Error('The export has no rows under its header');
  const keys = Object.keys(rows[0]), pick = re => keys.find(k => re.test(k));
  const c = Object.fromEntries(Object.entries(COLS).map(([k, re]) => [k, pick(re)]));
  const miss = ['ad', 'spend', 'impr'].filter(k => !c[k]); if (miss.length) throw Error(`This export has no ${miss.map(k => ({ ad: 'ad or campaign name', spend: 'amount spent / cost', impr: 'impressions' }[k])).join(', ')} column. Export by ad with spend, impressions, clicks and results (by day, to see tired ads)`);
  return rows.filter(r => r[c.ad] && !/^total/i.test(r[c.ad])).map(r => ({ ad: r[c.ad], day: c.day ? r[c.day] : '', spend: num(r[c.spend]), impr: num(r[c.impr]), clicks: c.clicks ? num(r[c.clicks]) : 0, results: c.results ? num(r[c.results]) : 0, freq: c.freq ? num(r[c.freq]) : 0 }));
}
export function auditRows(rows, min = 1000) {
  const by = new Map(); for (const r of rows) (by.get(r.ad) || by.set(r.ad, []).get(r.ad)).push(r);
  const ads = [...by].map(([ad, d]) => { const s = k => d.reduce((a, r) => a + r[k], 0); return { ad, days: d, spend: s('spend'), impr: s('impr'), clicks: s('clicks'), results: s('results') } });
  const total = ads.reduce((a, x) => a + x.spend, 0), done = ads.filter(x => x.results > 0), cpa = done.length ? done.reduce((a, x) => a + x.spend, 0) / done.reduce((a, x) => a + x.results, 0) : null;
  for (const x of ads) {
    x.ctr = x.impr ? x.clicks / x.impr : 0; x.cpa = x.results ? x.spend / x.results : null;
    const d = x.days.filter(r => r.day).sort((a, b) => String(a.day).localeCompare(String(b.day))), h = Math.floor(d.length / 2);
    if (d.length >= 4) { const ctr = p => { const i = p.reduce((a, r) => a + r.impr, 0); return i ? p.reduce((a, r) => a + r.clicks, 0) / i : 0 }, a = ctr(d.slice(0, h)), b = ctr(d.slice(h)); x.drop = a ? 1 - b / a : 0; x.freqUp = d[d.length - 1].freq > d[0].freq }
    if (x.impr < min) x.call = 'too early', x.why = `${x.impr} views; judge it after ${min}`;
    else if (!x.results && cpa && x.spend >= 2 * cpa) x.call = 'cut', x.why = `spent ${x.spend.toFixed(2)} with no result, twice what a result costs elsewhere (${cpa.toFixed(2)})`;
    else if (x.cpa && cpa && x.cpa > 2 * cpa) x.call = 'cut', x.why = `a result costs ${x.cpa.toFixed(2)}, over twice the account's ${cpa.toFixed(2)}`;
    else if (x.drop >= 0.3) x.call = 'tired', x.why = `clicks per view fell ${Math.round(x.drop * 100)}% from the first half of its days to the second${x.freqUp ? ', as the same people saw it more often' : ''}: make a new version, same offer`;
    else if (!x.results && !cpa) x.call = 'no results yet', x.why = 'nothing in the account has a result yet: check the goal and tracking before judging ads';
    else x.call = 'keep', x.why = x.cpa ? `a result costs ${x.cpa.toFixed(2)}` : 'within the account\'s range';
  }
  const wasted = ads.filter(x => x.call === 'cut').reduce((a, x) => a + x.spend, 0);
  return { ads: ads.sort((a, b) => b.spend - a.spend), total, cpa, wasted };
}
function audit(o) {
  const f = o._[1]; if (!f) throw Error('node scripts/adspend.mjs audit <export.csv>   (exported from the ad manager by ad, ideally by day)');
  const r = auditRows(readExport(fs.readFileSync(f, 'utf8')), Number(o.min) || 1000);
  console.log(`${r.ads.length} ads, ${r.total.toFixed(2)} spent${r.cpa ? `, ${r.cpa.toFixed(2)} per result across the account` : ''}${r.wasted ? `; ${r.wasted.toFixed(2)} (${Math.round(100 * r.wasted / r.total)}%) on ads to cut` : ''}.`);
  for (const x of r.ads) console.log(`  ${x.call.toUpperCase().padEnd(14)} ${x.ad}: ${x.why}`);
  console.log('Nothing was changed in the account. The maker pauses or edits ads themself; a new version of a tired ad changes one thing (guides/ads.md).');
}

// ---------- did the variant really win ----------
export function compareRates(a, b) {
  const [x1, n1] = a, [x2, n2] = b; if (!(n1 > 0 && n2 > 0) || x1 > n1 || x2 > n2 || x1 < 0 || x2 < 0) throw Error('Give each as successes/trials, like 12/400 (clicks out of views)');
  const p1 = x1 / n1, p2 = x2 / n2, se = Math.sqrt(p1 * (1 - p1) / n1 + p2 * (1 - p2) / n2), d = p2 - p1, lo = d - 1.96 * se, hi = d + 1.96 * se;
  const sure = lo > 0 || hi < 0, gap = Math.abs(d) || 0.001, need = Math.ceil(7.84 * (p1 * (1 - p1) + p2 * (1 - p2) || 0.0001) / gap ** 2);
  return { p1, p2, d, lo, hi, winner: sure ? (d > 0 ? 'B' : 'A') : null, need: sure ? 0 : Math.max(0, need - Math.min(n1, n2)) };
}
function compare(o) {
  const parse = s => String(s || '').split('/').map(Number); if (!o.a || !o.b) throw Error('node scripts/adspend.mjs compare --a 12/400 --b 17/410');
  const r = compareRates(parse(o.a), parse(o.b)), pc = v => (100 * v).toFixed(2) + '%';
  console.log(`A ${pc(r.p1)}, B ${pc(r.p2)}; B minus A is ${pc(r.d)} (95% sure it lies between ${pc(r.lo)} and ${pc(r.hi)}).\n${r.winner ? `${r.winner} wins: the range does not cross zero.` : `No winner yet: the range crosses zero. About ${r.need} more views each would show a gap this size, if it is real.`}`);
}

// ---------- a campaign plan, run by the maker ----------
function plan(o) {
  const budget = Number(o.budget), days = Number(o.days), ads = Math.max(1, Math.min(6, Number(o.ads) || 2)), plat = String(o.platform || 'meta').toLowerCase();
  if (!(budget > 0) || !(days > 0)) throw Error('node scripts/adspend.mjs plan --budget 300 --days 10 --goal calls --ads 3   (the whole budget, in the account\'s currency)');
  if (!['meta', 'google', 'tiktok', 'youtube'].includes(plat)) throw Error('--platform is meta, google, tiktok or youtube');
  const goal = o.goal && o.goal !== true ? o.goal : 'leads', daily = budget / days, perAd = daily / ads, out = o.out && o.out !== true ? o.out : 'campaign-plan.md';
  const thin = perAd < 5 ? `\n- **The budget is thin:** ${perAd.toFixed(2)} a day per ad. Fewer ads (${Math.max(1, Math.floor(daily / 5))}) or more days give each enough views to judge.` : '';
  const fin = o.finance === 'yes' ? `\n- **Finance in the ad** ("$0 down", monthly payments, credit approval): on Meta this is a Special Ad Category (credit), which narrows who it can reach; the small print (APR, terms) goes in the ad. The client signs off the exact wording.` : '';
  fs.writeFileSync(out, `# Campaign plan (DRY RUN, ${new Date().toISOString().slice(0, 10)})

Nothing has been launched or paid for. The maker sets this up in their own ${plat} ad account; the agent never logs in, spends or changes an account.

| | |
|---|---|
| Platform | ${plat} |
| Goal | ${goal} (one goal per campaign) |
| Whole budget | ${budget.toFixed(2)} over ${days} days, a cap, never raised without the maker's yes |
| Each day | ${daily.toFixed(2)} (${perAd.toFixed(2)} per ad) |
| Ads | ${ads}, each one change from the control (ads.mjs variants) |
| Area | ${o.area && o.area !== true ? o.area : '(where the buyers are: ask the client)'} |

## Structure
- One campaign, one ad set with the area and goal, ${ads} ads in it. Let the platform share the money between the ads.
- Do not edit the ads for the first 3 days: each edit restarts the platform's learning.

## Check-ins
- Day 3: is every ad being shown? Export by ad and day, then: node scripts/adspend.mjs audit <export.csv>
- Day ${Math.max(4, Math.round(days / 2))}: cut what the audit says to cut; a tired ad gets a new version.
- Day ${days}: compare the best two (adspend.mjs compare), log what it cost and earned (loop.mjs result --spent --earned).${thin}${fin}

## Before it goes live
- Every claim in the ad is true and provable; the price and offer match the client's own listing.
- The AI parts are labelled where the platform asks (rights.mjs --disclose --for ${plat}).
- The maker presses the button.
`);
  console.log(`DRY RUN: ${out} written (${budget.toFixed(2)} over ${days} days, ${daily.toFixed(2)} a day, ${ads} ads). Nothing launched, nothing spent.`);
}

// ---------- self-test ----------
function test() {
  let bad = 0; const T = (t, f) => { let ok = false; try { ok = !!f() } catch { } if (!ok) bad++; console.log((ok ? 'ok  ' : 'FAIL') + ' ' + t) };
  const D = fs.mkdtempSync(path.join(os.tmpdir(), 'adspend test ')), days = ['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04'];
  const meta = 'Ad name,Day,Amount spent (USD),Impressions,Link clicks,Results,Frequency\n' + [
    ...days.map((d, i) => `Civic hook A,${d},10,2000,${[60, 58, 30, 25][i]},${[2, 2, 1, 1][i]},${1 + i * 0.4}`),
    ...days.map(d => `Truck lot,${d},20,1500,10,0,1.1`),
    ...days.map(d => `Rio steady,${d},8,1800,40,2,1.2`),
    'New one,2026-12-04,2,300,4,0,1', 'Total,,,,,,'].join('\n');
  const r = auditRows(readExport(meta)), get = n => r.ads.find(x => x.ad === n);
  T('audit: an ad that spends with no result is cut', () => get('Truck lot').call === 'cut' && r.wasted === 80);
  T('audit: clicks per view falling by half marks an ad tired', () => get('Civic hook A').call === 'tired' && /fell \d+%[\s\S]*more often/.test(get('Civic hook A').why));
  T('audit: a steady ad is kept, a new one is too early, the total row ignored', () => get('Rio steady').call === 'keep' && get('New one').call === 'too early' && r.ads.length === 4);
  const google = 'Campaign,Day,Cost,Impr.,Clicks,Conversions\nSpring,2026-12-01,"$1,200.50","12,000",300,10\n';
  T('audit: a Google export with its own column names is read', () => { const g = readExport(google)[0]; return g.spend === 1200.5 && g.impr === 12000 && g.results === 10 });
  let e = ''; try { readExport('Name,Views\nx,1\n') } catch (x) { e = x.message } T('audit: an export missing spend is refused with what to export', () => /amount spent[\s\S]*Export by ad/.test(e));
  const a = compareRates([12, 400], [17, 410]), b = compareRates([40, 2000], [80, 2000]);
  T('compare: a small sample is not a winner and says how many more views', () => !a.winner && a.need > 0);
  T('compare: a clear gap on enough views is a winner', () => b.winner === 'B' && b.lo > 0);
  e = ''; try { compareRates([5, 3], [1, 10]) } catch (x) { e = x.message } T('compare: more clicks than views is refused', () => /successes\/trials/.test(e));
  const out = path.join(D, 'plan.md'); plan({ _: ['plan'], budget: '100', days: '10', ads: '3', goal: 'calls', finance: 'yes', out });
  const p = fs.readFileSync(out, 'utf8');
  T('plan: a dry run with the daily cap, nothing launched', () => /DRY RUN/.test(p) && /10\.00 \(3\.33 per ad\)/.test(p) && /never logs in, spends or changes/.test(p));
  T('plan: a thin budget and finance wording are flagged', () => /budget is thin/.test(p) && /Special Ad Category \(credit\)/.test(p));
  e = ''; try { plan({ _: ['plan'], budget: '0', days: '5' }) } catch (x) { e = x.message } T('plan: no budget, no plan', () => /--budget/.test(e));
  const src = fs.readFileSync(fileURLToPath(import.meta.url), 'utf8').replace(/\/\/[^\n]*/g, '');
  T('nothing here can reach an ad account: no network call in the code', () => !/\bfetch\(|https?\.request|node:https?'/.test(src));
  fs.rmSync(D, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  console.log(bad ? `adspend self-test: ${bad} failed` : 'adspend self-test: ok'); process.exit(bad ? 1 : 0);
}

if (process.argv[1] && ((a, b) => { try { return fs.realpathSync(path.resolve(a)) === fs.realpathSync(b) } catch { return path.resolve(a) === b } })(process.argv[1], fileURLToPath(import.meta.url))) {
  const a = process.argv.slice(2), o = { _: [] };
  for (let i = 0; i < a.length; i++) if (a[i].startsWith('--')) o[a[i].slice(2)] = a[i + 1] === undefined || a[i + 1].startsWith('--') ? true : a[++i]; else o._.push(a[i]);
  const C = { audit, compare, plan, test }[o._[0]], KNOWN = { audit: ['min'], compare: ['a', 'b'], plan: ['budget', 'days', 'goal', 'ads', 'platform', 'area', 'finance', 'out'], test: [] }[o._[0]] || [];
  const extra = Object.keys(o).filter(k => k !== '_' && !KNOWN.includes(k));
  if (!C) { console.error('node scripts/adspend.mjs audit <export.csv> | compare --a 12/400 --b 17/410 | plan --budget 300 --days 10 --goal calls --ads 3 | test'); process.exit(1) }
  if (extra.length) { console.error(`adspend.mjs ${o._[0]} does not take --${extra.join(', --')}`); process.exit(1) }
  C(o);
}
