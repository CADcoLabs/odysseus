#!/usr/bin/env node
// Free real footage and photos for a script line, with the right to use them written down as they are picked.
//   node scripts/stock.mjs search "<words from the line>" [--project <folder>] [--kind video|image|audio] [--n 6] [--money yes] [--sources commons,archive,nasa,openverse,pexels,pixabay]
//        no key: Wikimedia Commons, the Internet Archive, NASA, Openverse. Free keys: PEXELS_API_KEY, PIXABAY_API_KEY.
//        --kind audio searches sounds (Openverse: Freesound, Jamendo, ccMixter and more, each with its licence); a take saves the
//        sound's own preview, and sounddesign.mjs find runs this search for every cue that has no file yet.
//        Each result: title, author, licence, page. With --money yes a non-commercial (NC) licence is marked; an archive item that
//        states no licence is left out. With --project the list is saved for take.
//   node scripts/stock.mjs take <project> <number> [--line "the script line it covers"]
//        saves a small preview in assets/stock/, adds the row to rights.md (made if missing) and logs the pick in stock/picks.md.
//        The full file comes from the page link, at the size the edit needs, after the maker has seen the preview.
// Only the search words leave the machine. guides/editing.md, "Documentary montage"; guides/rights.md for the licence ladder.
// Built from: OpenMontageInc/OpenMontage (AGPL-3.0; the idea only, in our own words: a real-footage route that searches open
// archives for each line and keeps the source with every pick).
import './oops.js'; // plain-English errors
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const FX = process.env.ODYSSEUS_STOCK_FIXTURES; // tests: canned replies in <dir>/<source>.json, nothing fetched
const strip = s => String(s || '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
async function get(src, url, headers = {}) {
  if (FX) { const f = path.join(FX, src + '.json'); return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : null }
  const r = await fetch(url, { headers: { 'user-agent': 'odysseus-stock/1.0 (open-source film tool)', ...headers }, signal: AbortSignal.timeout(20000) });
  if (!r.ok) throw Error(`${src} answered ${r.status}`); return r.json();
}
const q = encodeURIComponent;
const SOURCES = {
  async commons(words, kind, n) {
    const ft = kind === 'image' ? 'filetype:bitmap' : kind === 'video' ? 'filetype:video' : '';
    const j = await get('commons', `https://commons.wikimedia.org/w/api.php?action=query&format=json&generator=search&gsrnamespace=6&gsrlimit=${n}&gsrsearch=${q(words + ' ' + ft)}&prop=imageinfo&iiprop=url|extmetadata|mime&iiurlwidth=640`);
    return Object.values(j?.query?.pages || {}).map(p => { const i = (p.imageinfo || [])[0] || {}, m = i.extmetadata || {};
      return { source: 'Wikimedia Commons', title: p.title.replace(/^File:/, '').replace(/\.[a-z0-9]+$/i, ''), author: strip(m.Artist?.value) || 'see page', licence: strip(m.LicenseShortName?.value) || '', page: i.descriptionurl, preview: i.thumburl || i.url, kind: /^video/.test(i.mime) ? 'footage' : 'image' } });
  },
  async archive(words, kind, n) {
    const mt = kind === 'image' ? 'image' : 'movies';
    const j = await get('archive', `https://archive.org/advancedsearch.php?q=${q(`(${words}) AND mediatype:${mt}`)}&fl[]=identifier&fl[]=title&fl[]=creator&fl[]=licenseurl&rows=${n}&output=json`);
    return (j?.response?.docs || []).map(d => ({ source: 'Internet Archive', title: strip(d.title), author: strip([].concat(d.creator || 'see page')[0]), licence: d.licenseurl ? licOf(d.licenseurl) : '', page: `https://archive.org/details/${d.identifier}`, preview: `https://archive.org/services/img/${d.identifier}`, kind: mt === 'image' ? 'image' : 'footage' }))
      .map(r => (FX && r.preview.startsWith('https://archive.org/services/img/') ? { ...r, preview: null } : r));
  },
  async nasa(words, kind, n) {
    const j = await get('nasa', `https://images-api.nasa.gov/search?q=${q(words)}&media_type=${kind === 'image' ? 'image' : 'video'}`);
    return (j?.collection?.items || []).slice(0, n).map(it => { const d = (it.data || [])[0] || {};
      return { source: 'NASA', title: strip(d.title), author: `NASA${d.center ? ' ' + d.center : ''}`, licence: 'NASA media (not copyrighted; no NASA logo, no endorsement implied)', page: `https://images.nasa.gov/details/${d.nasa_id}`, preview: (it.links || [])[0]?.href, kind: kind === 'image' ? 'image' : 'footage' } });
  },
  async openverse(words, kind, n) {
    if (kind === 'video') return [];
    const au = kind === 'audio', j = await get('openverse', `https://api.openverse.org/v1/${au ? 'audio' : 'images'}/?q=${q(words)}&page_size=${n}`);
    return (j?.results || []).map(r => ({ source: 'Openverse', title: strip(r.title), author: strip(r.creator) || 'see page', licence: ovLic(r.license, r.license_version), page: r.foreign_landing_url || r.url, preview: au ? r.url : (r.thumbnail || r.url), kind: au ? 'sound' : 'image', ...(au && r.duration ? { seconds: Math.round(r.duration / 100) / 10 } : {}), ...(r.provider || r.source ? { via: r.provider || r.source } : {}) }));
  },
  async pexels(words, kind, n) {
    const key = process.env.PEXELS_API_KEY; if (!key) return { need: 'PEXELS_API_KEY (free at pexels.com/api)' };
    const img = kind === 'image', j = await get('pexels', img ? `https://api.pexels.com/v1/search?query=${q(words)}&per_page=${n}` : `https://api.pexels.com/videos/search?query=${q(words)}&per_page=${n}`, { Authorization: key });
    return (img ? j?.photos : j?.videos || []).map(v => ({ source: 'Pexels', title: strip(v.alt || v.url?.split('/').filter(Boolean).pop()), author: img ? v.photographer : v.user?.name, licence: 'Pexels License', page: v.url, preview: img ? v.src?.medium : v.image, kind: img ? 'image' : 'footage' }));
  },
  async pixabay(words, kind, n) {
    const key = process.env.PIXABAY_API_KEY; if (!key) return { need: 'PIXABAY_API_KEY (free at pixabay.com/api/docs)' };
    const img = kind === 'image', j = await get('pixabay', `https://pixabay.com/api/${img ? '' : 'videos/'}?key=${q(key)}&q=${q(words)}&per_page=${Math.max(3, n)}`);
    return (j?.hits || []).map(h => ({ source: 'Pixabay', title: strip(h.tags), author: h.user, licence: 'Pixabay Content License', page: h.pageURL, preview: img ? h.webformatURL : h.videos?.tiny?.thumbnail, kind: img ? 'image' : 'footage' }));
  },
};
// Openverse gives the licence as a code ('by-nc', 'cc0', 'pdm') and a version
export function ovLic(l, v) { const L = String(l || '').toLowerCase(); if (!L) return ''; if (L === 'cc0') return 'CC0'; if (L === 'pdm') return 'Public domain'; if (L === 'sampling+') return `CC Sampling+${v ? ' ' + v : ''}`; if (/^(by|sa|nc|nd)/.test(L)) return `CC ${L.toUpperCase()}${v ? ' ' + v : ''}`; return L }
function licOf(u) { const m = /creativecommons\.org\/(licenses|publicdomain)\/([a-z-]+)\/?([\d.]+)?/i.exec(u); if (!m) return u; if (m[1] === 'publicdomain') return m[2] === 'zero' ? 'CC0' : 'Public domain'; return `CC ${m[2].toUpperCase()}${m[3] ? ' ' + m[3] : ''}` }
// the licence ladder for one pick: ok, a note, or a stop
export function judge(lic, money) {
  const L = String(lic || '');
  if (!L) return { stop: 'no licence stated: not usable' };
  if (/\bNC\b|non-?commercial/i.test(L) && money) return { stop: `${L} is non-commercial (NC): not for a film that makes money` };
  if (/sampling\+/i.test(L) && money) return { stop: `${L} forbids advertising use: not for a film that makes money` };
  const notes = [];
  if (/sampling\+/i.test(L)) notes.push('credit needed; sampled or remixed only, never used whole, and not in an ad');
  if (/\bND\b|no-?deriv/i.test(L)) notes.push('ND: no edits allowed (no crop, grade or cut inside it)');
  if (/\bBY\b/i.test(L)) notes.push('credit needed');
  if (/\bSA\b/i.test(L)) notes.push('share-alike: the film may have to carry the same licence for that part');
  return { note: notes.join('; ') };
}

export async function search(words, o) {
  const kind = o.kind || 'video', n = Math.min(20, +o.n || 6), money = /^y/i.test(o.money || ''), want = String(o.sources || (o.kind === 'audio' ? 'openverse' : 'commons,archive,nasa,openverse,pexels,pixabay')).split(',').map(s => s.trim()).filter(s => SOURCES[s]);
  const out = [], needs = [];
  for (const s of want) { if (kind === 'audio' && s !== 'openverse') continue; try { const r = await SOURCES[s](words, kind, n); if (r && r.need) needs.push(r.need); else out.push(...(r || []).filter(x => x.licence && x.title)) } catch (e) { needs.push(`${s}: ${String(e.message || e).slice(0, 80)}`) } }
  return { list: out.map((r, i) => ({ n: i + 1, ...r, ...judge(r.licence, money) })), needs, money };
}

if (process.argv[1] && ((a, b) => { try { return fs.realpathSync(path.resolve(a)) === fs.realpathSync(b) } catch { return path.resolve(a) === b } })(process.argv[1], fileURLToPath(import.meta.url))) {
  try {
    const a = process.argv.slice(2), o = {}, pos = [];
    for (let i = 0; i < a.length; i++) if (a[i].startsWith('--')) o[a[i].slice(2)] = a[i + 1] === undefined || a[i + 1].startsWith('--') ? true : a[++i]; else pos.push(a[i]);
    const cmd = pos.shift();
    if (cmd === 'search') {
      const words = pos.join(' ').trim(); if (!words) throw Error('node scripts/stock.mjs search "<words from the line>" [--project <folder>] [--kind video|image] [--money yes]');
      const r = await search(words, o);
      console.log(r.list.length ? r.list.map(x => `${String(x.n).padStart(2)}. ${x.title} (${x.source}${x.via ? ', ' + x.via : ''}${x.seconds ? ', ' + x.seconds + ' s' : ''})\n    ${x.licence}, by ${x.author}${x.stop ? `\n    STOP ${x.stop}` : x.note ? `\n    ${x.note}` : ''}\n    ${x.page}`).join('\n') : `Nothing with a stated licence for "${words}". Try fewer, plainer words (the thing seen, not the idea).`);
      if (r.needs.length) console.log(`\nNot searched: ${r.needs.join('; ')}`);
      if (o.project) { const d = path.join(o.project, 'stock'); fs.mkdirSync(d, { recursive: true }); fs.writeFileSync(path.join(d, 'search.json'), JSON.stringify({ words, money: r.money, at: new Date().toISOString(), list: r.list }, null, 2)); console.log(`\nSaved. Take one: node scripts/stock.mjs take ${o.project} <number> --line "the script line it covers"`) }
      process.exit(0);
    }
    if (cmd === 'take') {
      const [proj, num] = pos; if (!proj || !num) throw Error('node scripts/stock.mjs take <project> <number> [--line "..."]');
      const sf = path.join(proj, 'stock', 'search.json'); if (!fs.existsSync(sf)) throw Error(`no search saved in ${proj}: run stock.mjs search "<words>" --project ${proj} first`);
      const S = JSON.parse(fs.readFileSync(sf, 'utf8')), x = S.list.find(r => r.n === +num); if (!x) throw Error(`no result ${num} in the last search (1 to ${S.list.length})`);
      if (x.stop) { console.error(`Refused: ${x.title}: ${x.stop}. Pick another result.`); process.exit(2) }
      const base = (x.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50) || 'pick') + '-' + x.source.split(' ').pop().toLowerCase();
      const dir = path.join(proj, 'assets', 'stock'); fs.mkdirSync(dir, { recursive: true });
      let saved = '';
      saved = await savePreview(x, dir, base, proj);
      addRights(proj, base, x);
      fs.mkdirSync(path.join(proj, 'stock'), { recursive: true });
      fs.appendFileSync(path.join(proj, 'stock', 'picks.md'), `- ${base}: ${x.title} (${x.source}, ${x.licence}, ${x.author}) ${x.page}${o.line && o.line !== true ? `\n  for: "${o.line}"` : ''}${x.note ? `\n  ${x.note}` : ''}\n`);
      console.log(`Taken: ${x.title}\n  preview: ${saved || 'none (open the page)'}\n  rights.md: row added (${x.licence}${x.note ? '; ' + x.note : ''})\n  Get the full file from ${x.page} at the size the edit needs; it must add what the words do not (guides/editing.md).`);
      process.exit(0);
    }
    throw Error('node scripts/stock.mjs search "<words>" [--project <folder>] | take <project> <number> [--line "..."]');
  } catch (e) { if (e?.code) throw e; throw Error(String(e?.message || e).trim().split(/\r?\n/).map(s => s.replace(/\.$/, '')).join('; ')) }
}
// shared with sounddesign.mjs find: the preview saved beside the project, and its row on rights.md
export async function savePreview(x, dir, base, proj) {
      if (x.preview) {
        const ext = (/\.(jpe?g|png|webp|gif|mp3|ogg|wav|flac)(\?|$)/i.exec(x.preview) || [, x.kind === 'sound' ? 'mp3' : 'jpg'])[1].toLowerCase(), f = path.join(dir, `${base}-preview.${ext}`);
        if (/^file:/.test(x.preview)) fs.copyFileSync(fileURLToPath(x.preview), f);
        else { const r = await fetch(x.preview, { signal: AbortSignal.timeout(30000) }); if (!r.ok) throw Error(`the preview did not download (${r.status}); open ${x.page}`); fs.writeFileSync(f, Buffer.from(await r.arrayBuffer())) }
        return path.relative(proj, f).replace(/\\/g, '/');
      }
      return '';
}
export function addRights(proj, base, x) {
      const rf = path.join(proj, 'rights.md');
      if (!fs.existsSync(rf)) fs.writeFileSync(rf, `# Rights: ${(() => { try { return JSON.parse(fs.readFileSync(path.join(proj, 'project.json'), 'utf8')).title } catch { return path.basename(path.resolve(proj)) } })()}\n\n| Asset | Kind | Source | Licence | Proof | Credit |\n|---|---|---|---|---|---|\n\n## Labels\n\n**AI made or changed something that looks real:** no\n\n**Paid promotion, free product or affiliate links:** no\n\n**Made for kids:** no\n`);
      const cell = s => String(s).replace(/\|/g, '/').replace(/\n/g, ' ');
      const row = `| ${cell(base)} | ${x.kind} | ${cell(x.page)} | ${cell(x.licence)} | licence on the source page, saved ${new Date().toISOString().slice(0, 10)} | ${cell(/\bBY\b/.test(x.licence) || x.source === 'NASA' ? `${x.title}, ${x.author}, ${x.licence}, ${x.via || x.source}` : '-')} |`;
      let t = fs.readFileSync(rf, 'utf8'); const L = t.split('\n'), h = L.findIndex(l => /^\| Asset/.test(l));
      if (h < 0) t = t.trimEnd() + `\n\n| Asset | Kind | Source | Licence | Proof | Credit |\n|---|---|---|---|---|---|\n${row}\n`;
      else { let e = h + 2; while (e < L.length && /^\|/.test(L[e])) e++; L.splice(e, 0, row); t = L.join('\n') }
      fs.writeFileSync(rf, t);
}
