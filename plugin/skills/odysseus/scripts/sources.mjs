#!/usr/bin/env node
// The source says it, checked: facts.mjs makes sure every claim has a source; this opens each web source and looks for the claim's
// own numbers, years and names in the page's text. A source that does not contain them is a citation that does not back the claim.
//   node scripts/sources.mjs facts.md [--timeout 15] [--out facts.md.sources.json]
//       exit 2 when a claim's numbers or names are missing from every source given for it; exit 1 when offline or the page cannot be fetched
//       (it says so, and the research agent checks that source by hand). Sources that are books or records with no link are listed as "by hand".
//   A source with a DOI (10.xxxx/..., or a doi.org link) is looked up in CrossRef (free, no key): a DOI that does not exist is refused as a
//   made-up citation, a real one prints its title and year to compare with the claim. --papers also searches CrossRef for sources written
//   as "Author, Title, Year" and says when no paper matches that title (check by hand: it may be a book or an old record).
//   Only the DOI or the title is sent. Ideas from Anti-Autoresearch, lit-review-skill, nature-academic-search and paper-fetch.
import './oops.js';
import fs from 'node:fs';

const argv = process.argv.slice(2), o = {}, pos = [];
for (let i = 0; i < argv.length; i++) if (argv[i].startsWith('--')) o[argv[i].slice(2)] = argv[i + 1] === undefined || argv[i + 1].startsWith('--') ? true : argv[++i]; else pos.push(argv[i]);
const [file] = pos; if (!file || !fs.existsSync(file)) { console.log('node scripts/sources.mjs facts.md [--timeout 15]'); process.exit(1); }
const rows = fs.readFileSync(file, 'utf8').split(/\r?\n/).filter(l => /^\|/.test(l) && !/^\|\s*-/.test(l) && !/^\|\s*claim\s*\|/i.test(l)).map(l => l.split('|').slice(1, -1).map(c => c.trim())).filter(c => c.length >= 2 && c[0] && !/^e\.g\./i.test(c[0]));
if (!rows.length) { console.error('No claim rows in ' + file + ' (a table: | claim | source | ...)'); process.exit(1); }
// what the page must contain: numbers (digits), years, and capitalised names from the claim
const keys = claim => { const nums = (claim.match(/\d[\d,.]*/g) || []).map(n => n.replace(/[,.]$/, '')); const names = (claim.match(/\b[A-Z][a-z]{2,}(?:\s[A-Z][a-z]{2,})*/g) || []).filter(n => !/^(The|This|That|When|After|Before|During|Then|They|There|Most|Some|Many|About)$/.test(n)); return [...new Set([...nums, ...names])]; };
const norm = s => s.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;|&#160;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').toLowerCase();
const timeout = +(o.timeout || 15) * 1000;
// ---- papers: CrossRef. ODYSSEUS_CROSSREF_FIXTURE (a JSON file: {"dois": {doi: {title, year} | null}, "search": {title: [{title, year, doi, score}]}}) runs it offline
const FIX = process.env.ODYSSEUS_CROSSREF_FIXTURE ? JSON.parse(fs.readFileSync(process.env.ODYSSEUS_CROSSREF_FIXTURE, 'utf8')) : null;
export const doisIn = text => [...new Set((String(text).match(/\b10\.\d{4,9}\/[^\s|"<>]+/g) || []).map(d => d.replace(/[.,;)\]]+$/, '').toLowerCase()))];
const cr = async u => { const r = await fetch(u, { signal: AbortSignal.timeout(timeout), headers: { 'user-agent': 'odysseus-sources/1.0 (citation check)' } }); if (r.status === 404) return null; if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); };
const lookDoi = async d => { if (FIX) { if (!(d in (FIX.dois || {}))) throw new Error('offline'); return FIX.dois[d]; } const j = await cr('https://api.crossref.org/works/' + encodeURIComponent(d)); return j && { title: (j.message.title || [''])[0], year: ((j.message.issued || {})['date-parts'] || [[null]])[0][0] }; };
const lookTitle = async t => { if (FIX) return (FIX.search || {})[t] || []; const j = await cr('https://api.crossref.org/works?rows=3&query.bibliographic=' + encodeURIComponent(t)); return ((j && j.message.items) || []).map(i => ({ title: (i.title || [''])[0], year: ((i.issued || {})['date-parts'] || [[null]])[0][0], doi: i.DOI, score: i.score })); };
const words = t => String(t).toLowerCase().replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(w => w.length > 3);
export const titleMatch = (want, got) => { const a = new Set(words(want)), b = words(got); return a.size ? b.filter(w => a.has(w)).length / a.size : 0; };
const fetchText = async u => { const r = await fetch(u, { signal: AbortSignal.timeout(timeout), headers: { 'user-agent': 'Mozilla/5.0 (odysseus sources check)' }, redirect: 'follow' }); if (!r.ok) throw new Error('HTTP ' + r.status); return norm(await r.text()); };
const results = []; let bad = 0, offline = 0;
for (const row of rows) {
  const cells = row.slice(1), dois = doisIn(cells.join(' '));
  const claim = row[0], urls = (cells.join(' ').match(/https?:\/\/[^\s)|]+/g) || []).filter(u => !/^https?:\/\/(dx\.)?doi\.org\//i.test(u)), ks = keys(claim);
  const res = { claim, urls, keys: ks, found: [], missing: [], note: '', papers: [] };
  for (const d of dois) { try { const m = await lookDoi(d); if (!m) { bad++; res.papers.push({ doi: d, exists: false }); console.log(`REFUSED "${claim.slice(0, 60)}": DOI ${d} does not exist in CrossRef (a made-up or mistyped citation)`); } else { res.papers.push({ doi: d, exists: true, ...m }); console.log(`paper "${claim.slice(0, 50)}": ${d} is "${String(m.title).slice(0, 80)}" (${m.year || 'no year'}): does it say this?`); } } catch (e) { offline++; res.papers.push({ doi: d, error: String(e.message || e) }); console.log(`check "${claim.slice(0, 60)}": could not look up DOI ${d} (${String(e.message || e).slice(0, 40)})`); } }
  if (o.papers) for (const c of cells.filter(c => !/https?:|\b10\.\d{4,9}\//.test(c) && /,\s*[^,]{6,},\s*(1[5-9]|20)\d\d\b/.test(c))) { const t = c.split(',').slice(1, -1).join(',').trim(); try { const hits = await lookTitle(t), best = hits.map(h => ({ ...h, m: titleMatch(t, h.title) })).sort((a, b) => b.m - a.m)[0]; if (best && best.m >= 0.7) { res.papers.push({ title: t, match: best }); console.log(`paper "${t.slice(0, 50)}": CrossRef has "${best.title.slice(0, 70)}" (${best.year}, doi ${best.doi})`); } else { res.papers.push({ title: t, match: null }); console.log(`check "${t.slice(0, 60)}": no paper with this title in CrossRef (a book or record? check by hand)`); } } catch (e) { offline++; console.log(`check "${t.slice(0, 60)}": CrossRef could not be reached`); } }
  if (dois.length && !urls.length) { results.push(res); continue; }
  if (!urls.length) res.note = 'by hand: no link (a book, a record, a person)';
  else if (!ks.length) res.note = 'nothing to look for: the claim has no number, year or name';
  else {
    const pages = [];
    for (const u of urls) { try { pages.push(await fetchText(u)); } catch (e) { res.note += `${u}: ${String(e.message || e).slice(0, 60)}; `; } }
    if (!pages.length) { offline++; res.note = 'could not open any source (offline, blocked or gone): check it by hand. ' + res.note; }
    else { for (const k of ks) (pages.some(p => p.includes(k.toLowerCase().replace(/,/g, '')) || p.includes(k.toLowerCase())) ? res.found : res.missing).push(k); if (res.missing.length && !res.found.length) { bad++; console.log(`REFUSED "${claim.slice(0, 60)}": none of ${ks.join(', ')} appears in ${urls.map(u => u.replace(/^https?:\/\/(www\.)?/, '').slice(0, 40)).join(', ')}`); } else if (res.missing.length) console.log(`check "${claim.slice(0, 60)}": ${res.missing.join(', ')} not found in the source (${res.found.join(', ')} found)`); }
  }
  results.push(res);
}
const out = o.out && o.out !== true ? String(o.out) : file + '.sources.json';
fs.writeFileSync(out, JSON.stringify({ file, results, ran: new Date().toISOString() }, null, 1));
const byHand = results.filter(r => /by hand/.test(r.note)).length;
console.log(`Sources: ${rows.length} claims, ${results.filter(r => r.found.length && !r.missing.length).length} fully found in their source, ${bad} with nothing found, ${byHand} to check by hand${offline ? ', ' + offline + ' could not be opened' : ''}. Written: ${out}`);
process.exit(bad ? 2 : offline ? 1 : 0);
