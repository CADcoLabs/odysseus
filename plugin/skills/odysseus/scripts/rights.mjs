#!/usr/bin/env node
// Rights and safety: a sheet for every asset, and checks for licences, consent, AI labels and paid promotion. See guides/rights.md.
//   node scripts/rights.mjs --sheet rights.md
//   node scripts/rights.mjs --scan <project folder>            files in assets/ make/ sound/ the sheet does not list
//   node scripts/rights.mjs --check rights.md [--money yes]    exit 0 passes, 2 has problems
//   node scripts/rights.mjs --disclose --for youtube|tiktok|instagram|facebook
//   node scripts/rights.mjs --credits rights.md [--out out/credits.md]   ready-to-paste credit lines for every CC BY or
//        credit-required asset (and every bound cue in sound/spots.json with a credit), with the edit notice CC BY asks for
// An optional last column, Decision, says what happened to each asset: cleared, rejected, unresolved or not used.
// Unresolved fails --check (and so the rights and publish stages); rejected and not used are out of the film.
import './oops.js'; // plain-English errors
import fs from 'node:fs';
import path from 'node:path';
import { peopleIn, readAnswer, WRITE } from './lora.mjs'; // the one reader of the People table and its Consent cell, the same one the face and voice gates use

const argv = process.argv.slice(2), o = {};
for (let i = 0; i < argv.length; i++) if (argv[i].startsWith('--')) o[argv[i].slice(2)] = argv[i + 1] === undefined || argv[i + 1].startsWith('--') ? true : argv[++i];
const KINDS = ['music', 'sound', 'footage', 'image', 'font', 'voice', 'person', 'brand', 'ai', 'code', 'data'];
const DECISIONS = ['cleared', 'rejected', 'unresolved', 'not used'];

const SHEET = `# Rights: ______

Every thing in the video you did not make yourself, and everything made with a tool whose terms matter. See guides/rights.md.
Kinds: ${KINDS.join(', ')}.

| Asset | Kind | Source | Licence | Proof | Credit |
|---|---|---|---|---|---|
| voice.wav | voice | my own recording | my own | - | - |

## People and voices

<!-- Everyone recognisable, and every cloned voice or face. Consent, for a real person who said yes: yes, 2026-12-01 (the day they did). For a made-up one: invented. -->
| Who | In which shot | Consent | Where it is kept |
|---|---|---|---|

## Labels

**AI made or changed something that looks real:** no
<!-- yes / no. If yes, set the platform's AI label: rights.mjs --disclose --for youtube -->

**Paid promotion, free product or affiliate links:** no
<!-- yes / no. If yes: said in the video, the platform's paid box ticked, links marked -->

**Made for kids:** no
`;

const DISCLOSE = {
  youtube: ['AI: tick "altered or synthetic content" when realistic people, places or events were made or changed by AI (a real person saying what they did not, a real place changed, a made-up real-looking event). Not needed for clearly unreal, animated or stylised work, colour, captions or script help.', 'Paid promotion: tick "includes paid promotion" in Details for any sponsor, free product or paid mention, and say it in the video.', 'Made for kids: answer truthfully in Audience; it turns off comments and personalised ads.', 'Music: use YouTube Audio Library or a licence you can prove; Content ID claims can take the ad money.'],
  tiktok: ['AI: turn on "AI-generated content" for realistic AI pictures, video or voices; TikTok may also add the label itself from content credentials.', 'Paid promotion: turn on the "branded content" or "your brand" switch, and say it.', 'Music: TikTok\'s Commercial Music Library for business accounts and branded posts; the full sound library is for personal, non-commercial posts.'],
  instagram: ['AI: Meta adds "AI info" labels and asks you to label realistic AI video and audio yourself.', 'Paid promotion: use the "paid partnership" label and tag the brand.', 'Music: in-app music is licensed for use inside Instagram only.'],
  facebook: ['AI: Meta adds "AI info" labels and asks you to label realistic AI video and audio yourself.', 'Paid promotion: use the "paid partnership" label and tag the brand.', 'Music: in-app music is licensed for use inside Facebook only; Rights Manager claims block or take earnings.'],
};

const rows = t => t.split(/\r?\n/).filter(l => /^\|/.test(l) && !/^\|\s*-/.test(l)).map(l => l.split('|').slice(1, -1).map(c => c.trim()));
function table(t, head) { const i = t.indexOf(head); if (i < 0) return []; const after = t.slice(i); const end = after.slice(1).search(/\n## /); return rows(end < 0 ? after : after.slice(0, end + 1)).slice(1); }
const label = (t, k) => { const m = t.replace(/<!--[\s\S]*?-->/g, '').match(new RegExp(`\\*\\*${k}[^*]*:\\*\\*\\s*([^\\n]*)`, 'i')); return m ? m[1].trim().toLowerCase() : ''; };

function check(t, money) {
  const probs = [], ok = [];
  const assets = table(t, '| Asset').filter(r => r[0] && r[0] !== '-');
  if (!assets.length) probs.push('no assets listed: list every file you did not make from nothing (even "my own" ones that use a tool)');
  for (const [a, kind = '', src = '', lic = '', proof = '', credit = '', decision = ''] of assets) {
    const L = lic.toLowerCase(), K = kind.toLowerCase(), own = /^(my own|own|mine)\b/.test(L), D = decision.toLowerCase();
    if (D && D !== '-' && !DECISIONS.includes(D)) probs.push(`${a}: decision "${decision}" is not one of ${DECISIONS.join(', ')}`);
    if (D === 'unresolved') { probs.push(`${a}: unresolved: clear it (licence and proof) or replace it before publishing`); continue; }
    if (D === 'rejected' || D === 'not used') continue; // out of the film: nothing to clear
    if (K && !KINDS.includes(K)) probs.push(`${a}: kind "${kind}" is not one of ${KINDS.join(', ')}`);
    if (!L || L === '-') { probs.push(`${a}: no licence`); continue; }
    if (/google|no copyright intended|credit to|found (it )?online|unknown|not sure|\?/.test(L)) probs.push(`${a}: "${lic}" is not a permission. Replace it with something you can prove (guides/rights.md, the licence ladder)`);
    else if (/fair use|fair dealing/.test(L) && !/comment|critic|teach|review|parod|news/.test((L + ' ' + credit + ' ' + src).toLowerCase())) probs.push(`${a}: fair use is a defence, not a licence. Write the reason (commentary, criticism, teaching) and keep the clip short and transformed`);
    if (money && /\bnc\b|non-?commercial/.test(L)) probs.push(`${a}: ${lic} forbids commercial use, and this video earns money`);
    if (/\bnd\b|no-?deriv/.test(L)) probs.push(`${a}: ${lic} forbids changes: no cutting, cropping, grading or remixing`);
    if (!own && /public domain/.test(L) && !/\d{4}|nasa|government|cc0|expired|before/.test(L + ' ' + proof)) probs.push(`${a}: public domain, but why? Add the year or the reason`);
    if (!own && (!proof || proof === '-')) probs.push(`${a}: no proof (link, dated screenshot, invoice or email)`);
    if (!own && /\bby\b/.test(L) && /cc/.test(L) && (!credit || credit === '-')) probs.push(`${a}: ${lic} needs a credit line`);
    if (K === 'brand' && /thumb|title|sponsor/.test((src + ' ' + credit).toLowerCase()) && !/permission|licen/.test(L)) probs.push(`${a}: a brand used to sell the video needs written permission`);
  }
  const persons = peopleIn(t).filter(r => r.name && r.name !== '-');
  for (const r of persons) {
    const says = readAnswer(r.answer, r.name), who = `${r.name}${r.shot ? ' (' + r.shot + ')' : ''}`;
    if (says === 'no') probs.push(`${who}: the Consent cell says no, not yet or no longer ("${r.answer}"). Take them out of the film, or get their yes first`);
    if (says === 'none') probs.push(`${who}: ${r.answer ? `the Consent cell is unclear ("${r.answer}")` : 'the Consent cell is empty'}. If they said yes, write it like this: ${WRITE}. For a made-up person: invented`);
  }
  // a person on screen, or a voice cloned from a real person, needs consent; a stock voice from a tool's library is covered by its licence row
  const needsPeople = assets.filter(r => !/^(my own|own|mine)/i.test(r[3] || '') && (/^person$/i.test(r[1] || '') || (/^voice$/i.test(r[1] || '') && /clon|real person|likeness/i.test(r.join(' ')))));
  for (const r of needsPeople) if (!persons.some(p => r[0].toLowerCase().includes(p.name.toLowerCase()) || p.shot.toLowerCase().includes(r[0].toLowerCase()))) probs.push(`${r[0]}: a ${r[1]} that is not yours needs a row under People and voices with consent`);
  const ai = label(t, 'AI made'), paid = label(t, 'Paid promotion');
  if (!/^(yes|no)/.test(ai)) probs.push('Labels: answer "AI made or changed something that looks real" with yes or no');
  if (!/^(yes|no)/.test(paid)) probs.push('Labels: answer "Paid promotion" with yes or no');
  if (assets.some(r => /^ai$/i.test(r[1] || '')) && /^no/.test(ai)) ok.push('AI assets listed and labelled "no": fine only if nothing looks like a real person, place or event');
  if (/^yes/.test(paid)) ok.push('Paid promotion: say it in the video, tick the platform box, mark affiliate links');
  return { probs, ok, n: assets.length };
}

const walk = d => fs.existsSync(d) ? fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.name.startsWith('.') ? [] : e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]) : [];

if (o.sheet) {
  const f = o.sheet === true ? 'rights.md' : o.sheet;
  if (fs.existsSync(f)) { console.error(`${f} already exists.`); process.exit(1); }
  fs.writeFileSync(f, SHEET); console.log(`wrote ${f}: one row per asset, then rights.mjs --check ${f}`);
} else if (o.scan) {
  const d = o.scan === true ? '.' : o.scan, sheet = path.join(d, 'rights.md'), t = fs.existsSync(sheet) ? fs.readFileSync(sheet, 'utf8').toLowerCase() : '';
  const fl = ['assets', 'make', 'sound'].flatMap(s => walk(path.join(d, s))).map(f => path.relative(d, f));
  const missing = fl.filter(f => !t.includes(path.basename(f).toLowerCase()));
  if (!fs.existsSync(sheet)) console.log(`No rights.md yet: rights.mjs --sheet ${path.join(d, 'rights.md')}`);
  console.log(missing.length ? `${missing.length} of ${fl.length} files are not on the rights sheet:\n${missing.map(f => '  ' + f).join('\n')}` : `All ${fl.length} files are on the rights sheet.`);
  process.exit(missing.length ? 2 : 0);
} else if (o.check) {
  const f = o.check; if (!fs.existsSync(f)) { console.error(`No ${f}. Start one: rights.mjs --sheet ${f}`); process.exit(1); }
  const r = check(fs.readFileSync(f, 'utf8'), /^(y|yes|true)$/i.test(String(o.money || '')));
  console.log(`${r.n} assets, ${r.probs.length} problems`);
  for (const p of r.probs) console.log('  FIX  ' + p);
  for (const p of r.ok) console.log('  NOTE ' + p);
  console.log(r.probs.length ? 'Fix these before publishing. guides/rights.md has the licence ladder.' : 'Passes. Check it again the day before posting: licences and platform rules change.');
  process.exit(r.probs.length ? 2 : 0);
} else if (o.credits) {
  const f = o.credits === true ? 'rights.md' : o.credits; if (!fs.existsSync(f)) { console.error(`No ${f}. Start one: rights.mjs --sheet ${f}`); process.exit(1); }
  const t = fs.readFileSync(f, 'utf8'), lines = [], seen = new Set();
  for (const [a, kind = '', src = '', lic = '', , credit = '', decision = ''] of table(t, '| Asset').filter(r => r[0] && r[0] !== '-')) {
    if (/^(rejected|not used)$/i.test(decision)) continue;
    const needs = (/\bby\b|attribution/i.test(lic) && /cc|creative commons|attribution/i.test(lic)) || (credit && credit !== '-');
    if (!needs || /^(my own|own|mine)\b/i.test(lic)) continue;
    const line = `- ${credit && credit !== '-' ? credit : a + ' (credit line missing: write it from the licence page)'}. ${lic}${src && src !== '-' ? ', ' + src : ''}.`; if (!seen.has(line)) { seen.add(line); lines.push(line); }
  }
  const sj = path.join(path.dirname(f), 'sound', 'spots.json');
  if (fs.existsSync(sj)) for (const s of (JSON.parse(fs.readFileSync(sj, 'utf8')).spots || []).filter(s => s.asset && s.credit)) { const line = `- ${s.credit}${s.licence ? '. ' + s.licence : ''}.`; if (!seen.has(line)) { seen.add(line); lines.push(line); } }
  const out = o.out && o.out !== true ? o.out : path.join(path.dirname(f), 'out', 'credits.md');
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, ['# Credits', '', 'Paste into the description (or the end card).', '', ...(lines.length ? lines : ['- Nothing here needs a credit line.']), '', lines.length ? 'Changes: cut to length, faded, levels changed and timed to the picture. (Say any other change you made: pitch, speed, layering, remix.)' : '', ''].join('\n'));
  console.log(`Wrote ${out}: ${lines.length} credit line(s).${lines.some(l => /credit line missing/.test(l)) ? ' Some need their credit written: see the lines marked.' : ''}`);
} else if (o.disclose) {
  const p = String(o.for || 'youtube').toLowerCase().replace(/shorts?|long/, 'youtube').replace(/reels?/, 'instagram');
  const L = DISCLOSE[p]; if (!L) { console.error('Platforms: ' + Object.keys(DISCLOSE).join(', ')); process.exit(1); }
  console.log(`${p}: what to label (checked 2026-12; read the platform's help page before each upload)\n` + L.map(l => '  - ' + l).join('\n'));
} else {
  console.log(fs.readFileSync(new URL(import.meta.url), 'utf8').split('\n').filter(l => l.startsWith('//')).map(l => l.slice(3)).join('\n'));
}
