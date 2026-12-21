#!/usr/bin/env node
// The series bible as one file: series.json in the series folder holds the style prompt, every character card and location card
// (word for word, as pasted into every prompt), the approved reference pictures, the price of a clip, and every episode's shot
// list. Every episode reads it, so episode 8 has the same face, room and look as episode 1. See guides/kits.md, "Series".
// Nothing here spends credits; the budget is an estimate to show the maker before episode 1.
//   node scripts/series.mjs new <series folder> --name "The Clockmaker" [--episodes 8]   write series.json to fill in
//   node scripts/series.mjs check <series folder>             refuses (exit 2): a blank card, a character or place with no approved
//                                                             picture, a picture file missing, a shot naming someone not in the bible
//   node scripts/series.mjs approve <series folder> <character or location id> <picture>   the maker said yes to this picture
//   node scripts/series.mjs budget <series folder> [--have 30000]   clips x price x expected retakes, per episode and in all
//   node scripts/series.mjs budget-ok <series folder>         record the maker's yes to the budget shown (needed before episode 1)
//   node scripts/series.mjs episode <series folder> <n> [--out <episode project>]   episode.md: the cards word for word, the
//                                                             pictures to attach, the shot list with its prompts, this episode's cost
//   node scripts/series.mjs test
import './oops.js';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';

const FILE = 'series.json', BLANK = /^\s*$|^<.*>$|^\(fill/i;
const today = () => new Date().toISOString().slice(0, 10);

export function template(name, episodes = 8) {
  return {
    name, made: today(),
    look: { style: '<style slug from find.mjs, or none>', prompt: '<the style prompt, pasted word for word into every still>', negative: '<what never appears: gloss, 3D render look, text...>' },
    characters: [{ id: 'C1', name: '<name>', card: '<one fixed paragraph: age, build, face, hair, clothes, one detail. Word for word in every still they are in>', refs: [] }],
    locations: [{ id: 'L1', name: '<place>', card: '<walls, floor, fixtures, the window and where the light comes from. Word for word in every still there>', refs: [] }],
    price: { unit: 'credits', model: 'Seedance 2.5 720p with one video reference (Magnific)', clip: 4160, clip_seconds: 8, retakes: 2, still: 75, stills_per_shot: 1, still_tries: 2, per_episode_extra: 0, checked: '2026-12-09' },
    plan: { episodes, seconds_per_episode: 60 },
    episodes: Array.from({ length: episodes }, (_, i) => ({ n: i + 1, title: '', shots: [] })),
    shot_example: { id: 'e01s01', seconds: 8, characters: ['C1'], location: 'L1', action: 'one action, in plain words', camera: 'orbit', blockout: 'e01s01.blockout.json', join: 'cut | pillar wipe | match cut' },
    budget_ok: null
  };
}

export const load = dir => { const f = path.join(dir, FILE); if (!fs.existsSync(f)) throw new Error(`No ${FILE} in ${dir}. Start one: node scripts/series.mjs new "${dir}" --name "..."`); return JSON.parse(fs.readFileSync(f, 'utf8')) };
const save = (dir, S) => fs.writeFileSync(path.join(dir, FILE), JSON.stringify(S, null, 2) + '\n');

// everything that must be true before an episode is made
export function check(S, dir) {
  const bad = [], blank = x => typeof x !== 'string' || BLANK.test(x.trim());
  if (blank(S.look && S.look.prompt)) bad.push('look.prompt: the style prompt is blank');
  for (const [kind, list] of [['character', S.characters || []], ['location', S.locations || []]]) {
    if (!list.length) bad.push(`no ${kind}s in the bible`);
    for (const c of list) {
      if (blank(c.card)) bad.push(`${kind} ${c.id}: the card is blank`);
      else if (c.card.split(/\s+/).length < 15) bad.push(`${kind} ${c.id}: the card is under 15 words (say the face, hair, clothes and one detail, or the walls, floor and light)`);
      const ok = (c.refs || []).filter(r => r.approved);
      if (!ok.length) bad.push(`${kind} ${c.id}: no approved reference picture (series.mjs approve after the maker's yes)`);
      for (const r of c.refs || []) if (dir && !fs.existsSync(path.resolve(dir, r.file))) bad.push(`${kind} ${c.id}: picture ${r.file} is missing`);
    }
  }
  const ids = new Set((S.characters || []).map(c => c.id)), places = new Set((S.locations || []).map(l => l.id));
  for (const e of S.episodes || []) for (const s of e.shots || []) {
    for (const c of s.characters || []) if (!ids.has(c)) bad.push(`episode ${e.n} shot ${s.id}: character ${c} is not in the bible`);
    if (s.location && !places.has(s.location)) bad.push(`episode ${e.n} shot ${s.id}: location ${s.location} is not in the bible`);
    if (blank(s.action)) bad.push(`episode ${e.n} shot ${s.id}: no action`);
  }
  const p = S.price || {};
  for (const k of ['clip', 'clip_seconds', 'retakes']) if (!(p[k] > 0)) bad.push(`price.${k} is not set`);
  return bad;
}

// clips x price x expected retakes; an episode with no shot list yet is estimated from its planned length
export function budget(S) {
  const p = S.price, rows = [];
  const planned = (S.episodes || []).filter(e => (e.shots || []).length), clipsOf = e => e.shots.reduce((a, s) => a + Math.max(1, Math.ceil((s.seconds || p.clip_seconds) / p.clip_seconds)), 0);
  const per = planned.length ? planned.reduce((a, e) => a + clipsOf(e), 0) / planned.length : Math.ceil(((S.plan && S.plan.seconds_per_episode) || 60) / p.clip_seconds);
  const N = Math.max((S.plan && S.plan.episodes) || 0, (S.episodes || []).length);
  for (let n = 1; n <= N; n++) {
    const e = (S.episodes || []).find(x => x.n === n), known = e && (e.shots || []).length, clips = known ? clipsOf(e) : Math.round(per), shots = known ? e.shots.length : clips;
    const video = clips * p.clip * p.retakes, stills = Math.ceil(shots * (p.stills_per_shot ?? 1)) * (p.still || 0) * (p.still_tries || 2), cost = Math.round(video + stills + (p.per_episode_extra || 0));
    rows.push({ n, title: (e && e.title) || '', clips, estimated: !known, video: Math.round(video), stills: Math.round(stills), cost });
  }
  const total = rows.reduce((a, r) => a + r.cost, 0), bible = ((S.characters || []).length + (S.locations || []).length) * 4 * (p.still || 0);
  return { rows, total: total + bible, bible, unit: p.unit || 'credits' };
}

export function budgetText(S, have) {
  const B = budget(S), f = x => x.toLocaleString('en-US'), p = S.price;
  const L = [`Budget for "${S.name}": ${p.model}, ${f(p.clip)} ${B.unit} per ${p.clip_seconds} s clip, ${p.retakes} tries per usable clip, stills at ${f(p.still || 0)} x ${p.still_tries || 2} tries (prices checked ${p.checked || 'never'}: run the tool's own estimate before spending).`, '',
    '| Episode | Clips | Video | Stills | Total |', '|---|---|---|---|---|',
    ...B.rows.map(r => `| ${r.n}${r.title ? ' ' + r.title : ''}${r.estimated ? ' (no shot list yet: estimated)' : ''} | ${r.clips} | ${f(r.video)} | ${f(r.stills)} | ${f(r.cost)} |`),
    `| Bible pictures (sheets and location refs, about 4 tries each) | | | ${f(B.bible)} | ${f(B.bible)} |`, '',
    `Series total: about ${f(B.total)} ${B.unit}.` + (have ? ` You have ${f(have)}: ${have >= B.total ? `it fits, with ${f(have - B.total)} left.` : `short by ${f(B.total - have)}. Fewer or shorter shots, a cheaper draft model, or 720p before 1080p.`}` : ''),
    'Each retake beyond the plan adds ' + f(p.clip) + ' ' + B.unit + '. Show this to the maker and get a yes before episode 1 (series.mjs budget-ok).'];
  return { text: L.join('\n'), B };
}

// the episode brief: everything a maker needs for one episode, copied out of the bible, never retyped
export function episodeText(S, n) {
  const e = (S.episodes || []).find(x => x.n === n); if (!e) throw new Error(`Episode ${n} is not in ${FILE}`);
  const cs = new Map((S.characters || []).map(c => [c.id, c])), ls = new Map((S.locations || []).map(l => [l.id, l]));
  const who = [...new Set(e.shots.flatMap(s => s.characters || []))], where = [...new Set(e.shots.map(s => s.location).filter(Boolean))];
  const refs = x => (x.refs || []).filter(r => r.approved).map(r => r.file).join(', ') || 'none approved';
  const B = budget(S).rows.find(r => r.n === n);
  const L = [`# ${S.name}, episode ${n}${e.title ? ': ' + e.title : ''}`, '', `Read from ${FILE} on ${today()}. Change a card in the bible, never here: every episode must read the same words.`, '',
    '## Style prompt (word for word in every still)', '', S.look.prompt, '', S.look.negative && !BLANK.test(S.look.negative) ? `Negative: ${S.look.negative}` : '', '',
    '## Characters in this episode (each card word for word in every still they are in; attach the pictures as references)', '',
    ...who.flatMap(id => { const c = cs.get(id); return [`### ${c.name} (${c.id})`, '', c.card, '', `Pictures: ${refs(c)}`, ''] }),
    '## Places', '', ...where.flatMap(id => { const l = ls.get(id); return [`### ${l.name} (${l.id})`, '', l.card, '', `Pictures: ${refs(l)}`, ''] }),
    '## Shots', '', e.shots.length ? '' : 'No shot list yet: write it into the bible first (episodes[].shots), then run this again.',
    ...e.shots.flatMap(s => [`### ${s.id} (${s.seconds || S.price.clip_seconds} s${s.camera ? ', ' + s.camera : ''}${s.join ? ', then ' + s.join : ''})`, '',
      `- Action: ${s.action}`, s.blockout ? `- Camera reference: node scripts/blockout.mjs ${s.blockout} (guides/ai-video.md, "Camera reference")` : '',
      `- Still prompt: ${[S.look.prompt, ...(s.characters || []).map(id => cs.get(id).card), s.location ? ls.get(s.location).card : '', s.action].filter(Boolean).join(' ')}`,
      `- Motion prompt: ${s.camera ? 'The camera ' + s.camera + '. ' : ''}${s.action} Keep the same face, hair, clothes, room and light as the start frame.`,
      '- Reject if: the face drifts from the sheet, extra fingers, a tool or prop from nowhere, the look turns glossy or 3D, the camera ignores the reference move.', '']),
    '## Cost', '', B ? `About ${B.cost.toLocaleString('en-US')} ${S.price.unit} for ${B.clips} clips at ${S.price.retakes} tries each, with stills. State the price and run spend.mjs --check before each paid call.` : '',
    '', 'Gates, in order: the face gate on the first start frame (side by side with the character sheet), one test clip, then the rest one at a time, each audited at 4 frames a second.'];
  return L.filter((x, i, a) => !(x === '' && a[i - 1] === '')).join('\n');
}

const a = process.argv.slice(2), arg = k => { const i = a.indexOf(k); return i < 0 ? null : a.splice(i, 2)[1] };
const main = !!process.argv[1] && ((a, b) => { try { return fs.realpathSync(path.resolve(a)) === fs.realpathSync(b) } catch { return path.resolve(a) === b } })(process.argv[1], fileURLToPath(import.meta.url));
if (main) {
  const [cmd, dir] = a;
  if (cmd === 'test') selfTest();
  else if (cmd === 'new' && dir) {
    const name = arg('--name') || path.basename(path.resolve(dir)), eps = +(arg('--episodes') || 8), f = path.join(dir, FILE);
    if (fs.existsSync(f)) { console.error(`${f} already exists; nothing changed.`); process.exit(1) }
    fs.mkdirSync(path.join(dir, 'refs'), { recursive: true }); save(dir, template(name, eps));
    console.log(`Made ${f} for ${eps} episodes, and refs/ for the approved pictures.\nFill the style prompt, the character and location cards, the price, then the shot lists; then: node scripts/series.mjs check "${dir}"`);
  } else if (cmd === 'check' && dir) {
    const bad = check(load(dir), dir);
    if (bad.length) { console.log(`Not ready: ${bad.length} to fix\n  ` + bad.join('\n  ')); process.exit(2) }
    console.log('Ready: every card filled, every character and place has an approved picture, every shot points at the bible.');
  } else if (cmd === 'approve' && dir && a[2] && a[3]) {
    const S = load(dir), it = [...S.characters, ...S.locations].find(x => x.id === a[2]); if (!it) throw new Error(`No character or location ${a[2]} in ${FILE}`);
    if (!fs.existsSync(path.resolve(dir, a[3]))) throw new Error(`No picture ${a[3]} (give it relative to the series folder, e.g. refs/clockmaker-sheet.png)`);
    const r = (it.refs = it.refs || []).find(x => x.file === a[3]); if (r) r.approved = today(); else it.refs.push({ file: a[3], approved: today() });
    save(dir, S); console.log(`${a[2]}: ${a[3]} approved ${today()}. Every episode attaches it from now on.`);
  } else if (cmd === 'budget' && dir) {
    console.log(budgetText(load(dir), +(arg('--have') || 0)).text);
  } else if (cmd === 'budget-ok' && dir) {
    const S = load(dir), B = budget(S); S.budget_ok = { on: today(), total: B.total, unit: B.unit }; save(dir, S);
    console.log(`Recorded: the maker said yes to about ${B.total.toLocaleString('en-US')} ${B.unit} for the series. If the bible grows past that, show the new budget again.`);
  } else if (cmd === 'episode' && dir && a[2]) {
    const S = load(dir), n = +a[2], bad = check(S, dir), out = arg('--out') || path.join(dir, 'episodes', 'ep' + String(n).padStart(2, '0'));
    if (bad.length) { console.log(`The bible is not ready, so no episode yet (${bad.length} to fix):\n  ` + bad.join('\n  ')); process.exit(2) }
    if (!S.budget_ok) { console.log(budgetText(S).text + '\n\nNo episode until the maker has seen this and said yes: then node scripts/series.mjs budget-ok "' + dir + '"'); process.exit(2) }
    const now = budget(S).total; if (now > S.budget_ok.total * 1.1) { console.log(budgetText(S).text + `\n\nThe budget grew from ${S.budget_ok.total} to ${now} since the yes: show it again, then budget-ok.`); process.exit(2) }
    fs.mkdirSync(out, { recursive: true }); fs.writeFileSync(path.join(out, 'episode.md'), episodeText(S, n));
    console.log(`Wrote ${path.join(out, 'episode.md')}: the cards word for word, the pictures to attach, the shots and their prompts, the cost.`);
  } else { console.error('Use: node scripts/series.mjs new|check|approve|budget|budget-ok|episode <series folder> ... | test'); process.exit(1) }
}

function selfTest() {
  const ok = (c, m) => { if (!c) { console.error('FAIL ' + m); process.exit(1) } };
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'series-test-')), S = template('Test', 8);
  ok(check(S, dir).length >= 5, 'a fresh template is not ready');
  fs.mkdirSync(path.join(dir, 'refs')); fs.writeFileSync(path.join(dir, 'refs', 'c1.png'), 'x'); fs.writeFileSync(path.join(dir, 'refs', 'l1.png'), 'x');
  S.look.prompt = 'Hand-painted 2D storybook illustration, dry brush on textured paper.';
  S.characters[0] = { id: 'C1', name: 'Tomas', card: 'Old clockmaker in his seventies, short and round-shouldered, bald on top with two white tufts, small brass spectacles, green leather apron.', refs: [{ file: 'refs/c1.png', approved: '2026-12-09' }] };
  S.locations[0] = { id: 'L1', name: 'Attic', card: 'Small attic clock workshop with sloped beams, plastered walls hung with clock faces, one tall leaded window as the only light.', refs: [{ file: 'refs/l1.png', approved: '2026-12-09' }] };
  S.episodes[0].title = 'The gear'; S.episodes[0].shots = [{ id: 'e01s01', seconds: 8, characters: ['C1'], location: 'L1', action: 'He sets a tiny gear into the movement.', camera: 'orbits slowly left to right', blockout: 'e01s01.blockout.json', join: 'pillar wipe' }, { id: 'e01s02', seconds: 12, characters: ['C1'], location: 'L1', action: 'He winds the clock.' }];
  ok(check(S, dir).length === 0, 'a filled bible passes: ' + check(S, dir).join('; '));
  const B = budget(S);
  ok(B.rows[0].clips === 3 && !B.rows[0].estimated, 'a 12 s shot needs two 8 s clips: three clips in episode 1');
  ok(B.rows[0].video === 3 * 4160 * 2, 'video cost is clips x price x retakes');
  ok(B.rows[0].stills === 2 * 75 * 2, 'stills cost is shots x still price x tries');
  ok(B.rows.length === 8 && B.rows[7].estimated && B.rows[7].clips === 3, 'unplanned episodes are estimated from the planned ones');
  ok(B.total === B.rows.reduce((a, r) => a + r.cost, 0) + B.bible, 'the total adds up');
  ok(/short by/.test(budgetText(S, 1000).text) && /it fits/.test(budgetText(S, 10 ** 7).text), 'the budget says whether it fits');
  const E = episodeText(S, 1);
  ok(E.includes(S.characters[0].card) && E.includes(S.locations[0].card) && E.includes('refs/c1.png') && E.includes('blockout.mjs e01s01.blockout.json'), 'the episode carries the cards word for word, the pictures and the blockout');
  ok((E.match(/Keep the same face/g) || []).length === 2, 'every shot gets a motion prompt');
  S.episodes[1].shots = [{ id: 'e02s01', characters: ['C9'], location: 'L1', action: 'x' }];
  ok(check(S, dir).some(b => /C9 is not in the bible/.test(b)), 'a shot naming an unknown character is refused');
  S.episodes[1].shots = []; S.characters[0].refs[0].approved = null;
  ok(check(S, dir).some(b => /no approved reference/.test(b)), 'a character with no approved picture is refused');
  S.characters[0].refs[0] = { file: 'refs/gone.png', approved: '2026-12-09' };
  ok(check(S, dir).some(b => /gone.png is missing/.test(b)), 'a missing picture file is refused');
  fs.rmSync(dir, { recursive: true, force: true });
  console.log('series self-test: ok');
}
