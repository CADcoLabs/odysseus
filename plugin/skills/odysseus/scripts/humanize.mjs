#!/usr/bin/env node
// Finds the signs of AI-written text in anything Odysseus writes: a script's voiceover and dialogue, captions, titles,
// descriptions, posts and replies. The 23 patterns come from blader/humanizer (MIT, scripts/humanizer/SOURCE.md); the
// rewrite method is guides/humanize.md. This finds them; the writer rewrites, then runs it again.
//   node scripts/humanize.mjs check <file> [--kind script|dialogue|caption|title|description|post|reply|prose]
//        [--voice voice.md] [--json]       every tell with its line and the fix; exit 2 while one needs a rewrite
//   node scripts/humanize.mjs check - --kind title < titles.txt      text from stdin
//   node scripts/humanize.mjs list         the 23 patterns
//   node scripts/humanize.mjs test         self-check: each "before" example caught, each "after" passes
// --kind is guessed from the file name when left out (script.txt is a script, .srt and .vtt are captions).
// --voice: the maker's own writing (voice.md, or any sample); a habit their sample has, such as dashes, is not a tell.
// Verdict, as the humanizer rules it: patterns 1 to 5 need a rewrite on one sighting; a pattern marked weak counts only
// beside another tell; dialogue and replies are informal, so one tell there is left alone (chatbot residue excepted)
// and two make the line a rewrite. A contrast or a staged reveal is allowed in the hook, a snapback, a headfake or a
// rehook (guides/script.md, step 1): there it corrects what the viewer was just led to believe.
import './oops.js'; // plain-English errors
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const words = a => new RegExp('\\b(' + a.join('|') + ')\\b', 'i');
// [number, name, weak alone, kinds it applies to ('spoken' = script, dialogue, caption), test, fix]
export const PATTERNS = [
  [1, 'Not X but Y', false, 'all', null, 'Say Y directly. Keep a contrast only when the "not" half corrects something the viewer really believes, or both halves add a fact.'],
  [2, 'One-line closer or dramatic fragments', false, 'all', null, 'Cut a closer that repeats the point; merge a row of fragments into one sentence with a specific claim.'],
  [3, 'A saying that sounds deep', false, 'all', words(['the real question is', 'at its core', 'in reality', 'what really matters', 'fundamentally', 'the deeper issue', 'the heart of the matter', 'is the language of', 'the currency of', 'the architecture of', 'becomes a trap', 'not a tool but a mirror']), 'Replace the saying with the specific claim.'],
  [4, 'A staged run-up before the point', false, 'all', null, 'Remove the run-up and make the point; name "the part" instead of pointing at it.'],
  [5, 'Arguing with no one', false, 'all', words(["this isn'?t (mainly |really |just )?about", "i'?m not saying", 'to be clear', "don'?t get me wrong", 'this is not to say', 'some (might|would|will) say', 'a tempting approach', 'one might be tempted', 'it would be easy to just', 'an obvious approach would be']), 'Drop the defence against an objection nobody raised; keep a real claim inside it.'],
  [6, 'A forced triad', false, 'all', null, 'Check each of the three adds its own idea; merge them or keep the strongest.'],
  [7, 'The same opening word, sentence after sentence', false, 'all', null, 'Merge the sentences, change the subject, or start with the action (unless the repeat is a deliberate rhythm).'],
  [8, 'Dashes as the connector', true, 'all', null, 'Use a full stop, a comma, a colon or brackets. Spoken lines read best with full stops.'],
  [9, 'Stacked qualifiers', true, 'all', words(['could potentially', 'might arguably', 'could possibly', "it'?s also possible", 'to be fair', 'in some cases it may', 'this is an inference']), 'Keep one qualifier, and only where the source supports the doubt.'],
  [10, 'A hyphenated pair after its noun', true, 'written', /\b(is|are|was|were|be|been|seems?|looks?)\s+(high-quality|well-known|well-documented|long-term|real-time|short-term|full-time|up-to-date|world-class|state-of-the-art)\b/i, 'Drop the hyphen after the noun: "the plan is long term".'],
  [11, 'A missing subject', true, 'all', /(^|[.!?]\s+)no \w+ (needed|required)\b/i, 'Say who does it: "You don\'t need a..."'],
  [12, 'A stock AI word', false, 'all', null, 'Use the plain word, or cut it.'],
  [13, 'Inflated significance', false, 'all', words(['stands as a testament', 'a testament to', 'a (pivotal|crucial) (moment|role|step)', 'plays? a (key|crucial|pivotal|vital) role', 'underscores? (its|the) importance', 'reflects a broader', '(enduring|lasting) legacy', 'setting the stage for', 'evolving landscape', 'indelible mark', 'continues to thrive', 'the future looks bright', 'exciting times (lie )?ahead', 'a step in the right direction', 'marking a (new|turning|pivotal)']), 'Keep the fact and drop the significance; end on the last concrete fact.'],
  [14, 'A vague connection', true, 'all', words(['associated with', 'in association with', 'in connection with']), 'Name how they are connected (founded, ran, caused). If you do not know, keep it vague.'],
  [15, 'A shallow -ing phrase', false, 'all', /,\s*(highlighting|underscoring|emphasizing|emphasising|ensuring|reflecting|symbolizing|symbolising|contributing to|cultivating|fostering|encompassing|showcasing)\b/i, 'Keep the fact; cut the -ing phrase unless a source says it.'],
  [16, 'Sales language', false, 'all', words(['nestled', 'in the heart of', 'breathtaking', 'must-visit', 'stunning', 'renowned', 'diverse array', 'rich (cultural )?(heritage|history|tapestry)', 'natural beauty', 'groundbreaking', 'commitment to', 'exemplifies', 'profound']), 'Say what the thing is.'],
  [17, 'Borrowed authority', false, 'all', null, 'Name who said it and what they found, or cut the claim.'],
  [18, 'Avoiding is, are and has', false, 'all', words(['serves as', 'stands as', 'functions as', 'operates as', 'boasts']), 'Use is, are or has.'],
  [19, 'Bold as decoration', false, 'written', null, 'Remove the bold; turn a list of bold labels into a sentence.'],
  [20, 'Decorative headings and emoji', false, 'written', null, 'Sentence case, no emoji or arrows as decoration.'],
  [21, 'Curly quotes', true, 'written', /[“”]/, 'Straight quotes, as typed.'],
  [22, 'Chatbot residue', false, 'all', words(['i hope this helps', 'of course!', 'certainly!', 'great question', "you'?re absolutely right", 'would you like me to', 'want me to', 'should i continue', 'let me know if', 'here is an? (overview|summary|breakdown)', 'as an ai']), 'Remove the wrapper, keep the content.'],
  [23, 'A knowledge-limit disclaimer', false, 'all', words(['as of my last', 'my last training', 'while specific details are limited', 'based on available information', 'not publicly available', 'not widely documented', 'in the (provided|available) sources', 'maintains a low profile', 'it is believed that']), 'Say what is known, or leave it out.'],
];
const AIWORDS = ['additionally', 'align with', 'bolstered', 'crucial', 'deep dive', 'delves?', 'delving', 'enduring', 'enhances?', 'garner(s|ed)?', 'interplay', 'intricate', 'intricacies', 'landscape of', 'meticulous(ly)?', 'pivotal', 'showcas(e|es|ed|ing)', 'tapestry', 'testament', 'underscores?', 'underscored', 'vibrant', 'key (role|factor|takeaway|insight|moment|component)', 'valuable insights?', 'robust (framework|approach|solution)'];
const INFORMAL = new Set(['dialogue', 'reply']);
const SPOKEN = new Set(['script', 'dialogue', 'caption']);
const BEAT = /\[(hook|lean|context|snapback|headfake|head-fake|rehook|re-hook|twist|reveal)\b/i;

function guessKind(f) {
  const b = path.basename(f || '').toLowerCase();
  if (/\.(srt|vtt)$/.test(b)) return 'caption';
  if (/title/.test(b)) return 'title';
  if (/desc/.test(b)) return 'description';
  if (/script|\bvo\b|voice/.test(b)) return 'script';
  if (/post|share|caption/.test(b)) return 'post';
  if (/repl|comment/.test(b)) return 'reply';
  if (/dialog/.test(b)) return 'dialogue';
  return 'prose';
}

// the lines to read, each with its number, the kind it is read as, and whether it sits in a beat where a contrast is allowed
export function units(text, kind) {
  const L = text.split(/\r?\n/), out = [];
  let beat = false, spokenN = 0, see = '', speaker = null, action = false, beatId = 0;
  const screenplay = kind === 'script' && L.some((l, i) => /^\s*[A-Z][A-Z .'-]{1,30}(\s*\([^)]*\))?\s*$/.test(l) && !/^\s*(SEE|HEAR|TEXT)\b/.test(l) && (L[i + 1] || '').trim() && !/^\s*[A-Z][A-Z ,.'-]+$/.test(L[i + 1]));
  L.forEach((raw, i) => {
    let t = raw;
    if (kind === 'caption') { if (/^\s*(\d+|WEBVTT.*|[\d:.,]+\s*-->\s*[\d:.,]+.*)\s*$/.test(t)) return; }
    if (kind === 'script') {
      if (/^\s*#/.test(t)) return;
      if (screenplay && !/\b(HEAR|SEE):/i.test(t)) { // screenplay layout (guides/script.md, step 4): heading, action, NAME, lines
        if (!t.trim()) { speaker = null; return; }
        if (/^\s*(INT\.|EXT\.|[A-Z][A-Z0-9 ]+,\s*[A-Z]+)/.test(t)) { speaker = null; action = true; return; }
        const nm = t.match(/^\s*([A-Z][A-Z .'-]{1,30})(\s*\([^)]*\))?\s*$/);
        if (nm) { speaker = nm[1].trim(); action = false; return; }
        if (/^\s*\(.*\)\s*$/.test(t)) return;
        if (!speaker) { if (action) return; } else {
          const nar = /^(VO|V\.O\.|NARRATOR)$/.test(speaker), txt = t.trim();
          spokenN++; out.push({ line: i + 1, text: txt, kind: nar ? 'script' : 'dialogue', beat: beat || spokenN <= 3, see: '' }); return;
        }
      }
      if (BEAT.test(t)) { beat = true; beatId++; } else if (/^\s*\[[^\]]+\]/.test(t) && !/^\s*\[\d/.test(t)) beat = false;
      const sm = t.match(/\bSEE:\s*(.*?)(\bSHOT:|$)/i); if (sm) see = sm[1];
      const hear = t.match(/\bHEAR:\s*(.*)$/i);
      let k = 'script';
      if (hear) t = hear[1];
      else if (/^\s*(SEE|TEXT|SHOT|AT|WHO)\b/i.test(t) || /^\s*\[\d+:\d+\]\s*SEE:/i.test(t)) return;
      const who = t.match(/^\s*([A-Z][A-Za-z .'-]{1,30}):\s+(.*)$/);
      if (who && !/^(VO|NARRATOR|V\.O\.|HEAR)$/i.test(who[1].trim())) { k = 'dialogue'; t = who[2]; }
      t = t.replace(/\[[^\]]*\]/g, '').replace(/^["“]|["”]$/g, '').trim();
      if (!t) return;
      spokenN++;
      out.push({ line: i + 1, text: t, kind: k, beat: beat || spokenN <= 3 || BEAT.test(raw), beatId: beat || BEAT.test(raw) ? beatId : 0, see: lc(see) });
      return;
    }
    if (t.trim()) out.push({ line: i + 1, text: t, kind, beat: false });
  });
  return out;
}

const sentencesOf = s => s.split(/(?<=[.!?])\s+/).map(x => x.trim()).filter(x => /[a-z0-9]/i.test(x));
const lc = s => s.toLowerCase().replace(/[’]/g, "'").replace(/(\*\*?|__?)([^*_]+)\1/g, '$2'); // *emphasis* marks read as plain words

// every tell in a text: [{n, name, weak, line, quote, fix, note}]
export function tells(text, o = {}) {
  const kind = o.kind || 'prose', U = units(text, kind), found = [], sample = o.sample || '';
  const P = Object.fromEntries(PATTERNS.map(p => [p[0], p]));
  const applies = (n, k) => { const w = P[n][3]; return w === 'all' || (w === 'written' && !SPOKEN.has(k)); };
  const hit = (n, u, quote, note) => found.push({ n, name: P[n][1], weak: P[n][2], line: u.line, kind: u.kind, quote: String(quote).trim().slice(0, 110), fix: P[n][5], beatId: u.beatId, ...(note ? { note } : {}) });
  for (const u of U) {
    const s = lc(u.text), k = u.kind;
    // 1. not X but Y (a contrast in a hook, snapback, headfake or rehook is the device itself: a note there)
    let c = s.match(/\bnot (just |only |merely |simply )?[^.!?;:]{1,60}?,? but\b|\bdoes(n'?t| not) mean [^.!?]{1,80}[.!?]\s+it means\b|, no (guessing|fuss|catch|tricks|strings attached|excuses|filler|fluff)\b/);
    // "X is not A, it is B" / "That's not A. That's B." (across a full stop only when the second sentence repeats the first's opening)
    const c2 = c ? null : [...s.matchAll(/\b([a-z]+)('s|'re| is| are| was| were) not (?:just |only |merely |simply )?[^.!?;]{1,50}?([,;.])\s*(it|that|this|they|he|she)('s|'re| is| are| was| were)\b/g)].find(m => m[3] !== '.' || (m[1] === m[4] && m[2] === m[5]));
    if (c2 && !c) c = c2;
    if (c) { if (u.beat && k !== 'dialogue' && !found.some(x => x.n === 1 && x.note && x.beatId === u.beatId)) hit(1, u, c[0], 'allowed here: a hook, snapback or headfake beat, where the "not" half corrects what the viewer was just led to believe. Once per beat.'); else hit(1, u, c[0]); }
    // 2. closers and fragment rows
    const cl = s.match(/\b(that is the real win|that'?s the real (win|story|point)|that distinction matters|read that again|let that sink in|and that changes everything|and that'?s the (whole )?point|this shows the importance|the message was clear|it was a lesson in|make no mistake)\b/);
    if (cl) hit(2, u, cl[0]);
    // 3
    if (applies(3, k)) { const m = s.match(P[3][4]); if (m) hit(3, u, m[0]); }
    // 4. run-up and "the part"
    const r = s.match(/\b(let'?s (dive|jump) in(to)?|let'?s explore|let'?s break (this|it) down|here'?s what you need to know|here'?s the (catch|kicker|twist|crazy part|wild part)|now let'?s look at|without further ado|heads up|quick note|here'?s the thing|the thing is|let'?s be honest|real talk)\b|^(honestly\?|look,)/) || s.match(/\bthe (hard|slow|easy|new|tricky|best|crazy|wild|scary|weird|strange|real|interesting|funny|surprising|wildest|craziest) part (is|was)\b|\bthe part (that matters|worth)\b/);
    if (r) { if (u.beat && /\bpart\b/.test(r[0]) && k !== 'dialogue') hit(4, u, r[0], 'allowed here: a snapback that turns the viewer (guides/script.md, step 1). Outside the hook, name the thing.'); else hit(4, u, r[0]); }
    // 5
    const a = s.match(P[5][4]) || (u.beat ? null : s.match(/\byou (might|may) (think|be thinking)\b/));
    if (a) hit(5, u, a[0]);
    // 6. forced triad of abstract nouns
    const t3 = s.match(/\b([a-z]+(ion|ity|ness|ment|ship|ance|ence|ights?|ure|ism))s?, ([a-z]+(ion|ity|ness|ment|ship|ance|ence|ights?|ure|ism|th|ose))s?,? and ([a-z-]+ )?([a-z]+(ion|ity|ness|ment|ship|ance|ence|ights?|ure|ism|th|ose))s?\b/);
    if (t3) hit(6, u, t3[0]);
    // 8. dashes (the maker's own sample may use them)
    if (!/[—–]| -- /.test(sample)) { const d = u.text.match(/[—–]| -- /g); if (d) hit(8, u, u.text.slice(Math.max(0, u.text.search(/[—–]| -- /) - 30), u.text.search(/[—–]| -- /) + 30)); }
    for (const n of [9, 10, 11, 13, 14, 15, 16, 18, 21, 22, 23]) { if (!applies(n, k)) continue; const m = (n === 21 ? u.text : s).match(P[n][4]); if (m) hit(n, u, m[0]); }
    // 12. stock AI words; "actually" only as an opener
    const w = s.match(words(AIWORDS)) || s.match(/(^|[.!?]\s+)actually,/);
    if (w) hit(12, u, w[0]);
    // 17. unnamed authority: no name, year or "according to" in the sentence
    for (const se of sentencesOf(u.text)) {
      const m = lc(se).match(/\b(experts (say|argue|believe|agree|warn)|observers have|industry reports|some critics|several publications|studies (show|suggest|have shown)|research (shows|suggests|has shown)|scientists (say|believe|think)|many believe)\b/);
      if (m && !/\b(1[5-9]|20)\d\d\b|according to [A-Z]|\b(University|Institute|Journal|Lancet|Nature|NASA)\b/.test(se)) hit(17, u, m[0]);
    }
    // 19, 20: written kinds only
    if (applies(19, k)) { const b = u.text.match(/\*\*[^*]+\*\*/g); if (b && (b.length >= 2 || /^\s*[-*]\s+\*\*[^*]+:\*\*/.test(u.text))) hit(19, u, b.join(' ')); }
    if (applies(20, k)) { if (/^\s*#{1,6}\s+(\S+\s+){2,}/.test(u.text) && u.text.replace(/^\s*#+\s+/, '').split(/\s+/).filter(x => x.length > 3).every(x => /^[A-Z]/.test(x))) hit(20, u, u.text); else if (/^\s*(\p{Extended_Pictographic}|→)/u.test(u.text)) hit(20, u, u.text); }
  }
  // 7. three sentences in a row opening with the same word (across lines)
  const flat = U.filter(u => !INFORMAL.has(u.kind)).flatMap(u => sentencesOf(u.text).map(x => ({ u, x })));
  for (let i = 2; i < flat.length; i++) {
    const f = j => lc(flat[j].x).match(/^[a-z']+/)?.[0];
    if (f(i) && f(i) === f(i - 1) && f(i) === f(i - 2) && !['the', 'and', 'a', 'in'].includes(f(i)) && !found.some(x => x.n === 7 && x.line === flat[i - 2].u.line)) hit(7, flat[i - 2].u, flat.slice(i - 2, i + 1).map(z => z.x.split(/\s+/).slice(0, 3).join(' ') + '...').join(' / '));
  }
  // 2. a row of three or more fragments (each three words or fewer) in written or narrated text
  for (let i = 2; i < flat.length; i++) {
    // a fragment has no verb: "No nostalgia." is one, "He lets them." is a sentence
    const sh = j => { const w = flat[j].x.replace(/[*_"]/g, '').split(/\s+/); return w.length <= 3 && /[.!]$/.test(flat[j].x) && !/\b(i|you|he|she|it|we|they|is|are|was|were|has|have|had|do|does|did|can|will|won'?t|doesn'?t|don'?t|didn'?t|isn'?t|wasn'?t)\b/i.test(w.join(' ')) && !w.slice(1).some(x => /^[a-z]+(s|ed)[.!]?$/.test(x)); };
    if (!(sh(i) && sh(i - 1) && sh(i - 2)) || found.some(x => x.n === 2 && x.line === flat[i - 2].u.line)) continue;
    const row = flat.slice(i - 2, i + 1);
    if (row.every(z => z.x.replace(/[*_".!]/g, '').split(/\s+/).every(w => /^[A-Z0-9]/.test(w) || /^(the|of|and|a)$/.test(w)))) continue; // a list of names or titles
    const seen = row.filter(z => z.u.see && z.u.see.includes(lc(z.x).replace(/[^a-z' ]/g, '').trim())).length;
    hit(2, row[0].u, row.map(z => z.x).join(' '), seen >= 2 ? 'allowed here: each word lands on its own picture (the SEE line shows them), so the row is cut to the shots.' : row[0].u.beat && row[0].u.kind === 'script' ? 'allowed in the hook: the first lines may punch. Anywhere else, merge them into one sentence.' : undefined);
  }
  // 8. one dash is weak alone; a text with several is not
  const dashes = (text.match(/[\u2014\u2013]| -- /g) || []).length;
  if (dashes >= 2) for (const t of found) if (t.n === 8) t.weak = false;
  return found;
}

// the humanizer's verdict: which tells need a rewrite
export function verdict(list, kind) {
  const real = list.filter(t => !t.note);
  if (INFORMAL.has(kind)) {
    const kinds = new Set(real.map(t => t.n));
    return { rewrite: real.some(t => t.n === 22) || kinds.size >= 2, act: kinds.size >= 2 ? real : real.filter(t => t.n === 22) };
  }
  // per dialogue line inside a script: informal rules; elsewhere a strong tell acts alone, a weak one only beside another
  const dlg = real.filter(t => t.kind === 'dialogue'), rest = real.filter(t => t.kind !== 'dialogue');
  const dKinds = new Set(dlg.map(t => t.n)), dAct = dlg.filter(t => t.n === 22 || dKinds.size >= 2);
  const strong = rest.filter(t => !t.weak), act = strong.length || rest.length >= 2 ? rest : [];
  return { rewrite: act.length + dAct.length > 0, act: [...act, ...dAct] };
}

const TESTS = [
  // [kind, text, pattern it must find (0 = must pass clean)]
  ['prose', "It's not just about the beat; it's part of the aggression. It's not merely a song, it's a statement.", 1],
  ['prose', 'This does not mean every choice is equal. It means no outside system confirms which choice is right.', 1],
  ['prose', 'The options come from the selected item, no guessing.', 1],
  ['post', 'Our new video is not just a story, it is a journey.', 1],
  ['prose', 'He was not there. It was raining.', 0],
  ['prose', 'The heavy beat makes the song sound more aggressive.', 0],
  ['prose', 'Caching cuts repeat work. That is the real win.', 2],
  ['prose', 'It had no preference for symmetry. No aesthetic prior. No nostalgia. Gone.', 2],
  ['prose', 'The real question is whether teams can adapt. At its core, it is about readiness.', 3],
  ['prose', "Let's dive into how caching works. Here's what you need to know.", 4],
  ['prose', 'The slow part is the dependencies.', 4],
  ['prose', "This isn't mainly about prompt length, and I'm not saying documentation doesn't matter.", 5],
  ['prose', 'Attendees can expect innovation, inspiration, and industry insights.', 6],
  ['prose', 'She noted the door. She noted the lock on it. She filed both away.', 7],
  ['prose', 'The new policy — announced without warning — affects thousands. The changes — long overdue — start now.', 8],
  ['prose', 'Additionally, an enduring testament to the colonial era is pasta, showcasing how dishes integrate.', 12],
  ['prose', 'The institute was established in 1989, marking a pivotal moment in regional statistics.', 13],
  ['prose', 'The temple is painted blue and gold, symbolizing the bluebonnets of Texas.', 15],
  ['prose', 'Nestled within the breathtaking region of Gonder, the town has a rich cultural heritage.', 16],
  ['prose', 'Experts believe it plays a crucial role in the regional ecosystem.', 17],
  ['prose', 'Gallery 825 serves as the exhibition space and boasts over 3,000 square feet.', 18],
  ['post', 'It blends **OKRs**, **KPIs** and the **Business Model Canvas**.', 19],
  ['post', '## Strategic Negotiations And Global Partnerships', 20],
  ['prose', 'Great question! The revolution began in 1789. I hope this helps!', 22],
  ['prose', 'While specific details are limited, he likely studied in Paris.', 23],
  ['prose', 'Gallery 825 is the exhibition space for contemporary art. It has four rooms and more than 3,000 square feet.', 0],
  ['prose', 'The French Revolution began in 1789 when a financial crisis and food shortages led to unrest.', 0],
  // spoken video: a snapback contrast in the hook is allowed; the same contrast mid-script is not
  ['script', '[0:00] SEE: a boat on a roof\nHEAR: This boat has sat on a roof for fifty years.\nHEAR: Nobody put it there.\nHEAR: But the boat is not the strange part.\nHEAR: In 1952 a flood lifted it off the river.', 0],
  ['script', 'HEAR: In 1919 a tank burst in Boston.\nHEAR: The wave stood 25 feet high.\nHEAR: It moved at 35 miles an hour.\nHEAR: It was not a flood of water, it was molasses.', 1],
  ['script', 'HEAR: In 1919 a tank burst in Boston.\nHEAR: The wave stood 25 feet high.\nHEAR: Twenty one people died.\nHEAR: Let that sink in.', 2],
  // dialogue is informal: one tell is left alone, two unrelated ones need a rewrite
  ['dialogue', 'Honestly? I hate this town.', 0],
  ['script', "HEAR: This boat sat on a roof for fifty years.\nHEAR: It's not a boat, it's a house.\nHEAR: It's not a house, it's a church.", 1],
  ['script', 'KITCHEN, NIGHT\nRain on the window. Gone. Lost. Over.\n\nMARA\nYour coffee is cold.\n\nTEO\nI was at the harbour.\n\nMARA\nTill two?', 0],
  ['script', 'KITCHEN, NIGHT\nRain on the window.\n\nMARA\nGreat question! I hope this helps.', 22],
  ['dialogue', "Honestly? It's not just a town, it's a trap.", 1],
];

const main = !!process.argv[1] && ((a, b) => { try { return fs.realpathSync(path.resolve(a)) === fs.realpathSync(b); } catch { return path.resolve(a) === b; } })(process.argv[1], fileURLToPath(import.meta.url));
if (main) {
  const [cmd, ...rest] = process.argv.slice(2), o = { _: [] };
  for (let i = 0; i < rest.length; i++) if (rest[i].startsWith('--')) o[rest[i].slice(2)] = rest[i + 1] === undefined || rest[i + 1].startsWith('--') ? true : rest[++i]; else o._.push(rest[i]);
  if (cmd === 'list') {
    for (const p of PATTERNS) console.log(`${String(p[0]).padStart(2)}. ${p[1]}${p[2] ? ' (weak alone)' : ''}${p[3] === 'written' ? ' [written text only]' : ''}\n    ${p[5]}`);
    console.log('\nFrom blader/humanizer (MIT): scripts/humanizer/SOURCE.md. How to rewrite: guides/humanize.md.');
  } else if (cmd === 'check') {
    const f = o._[0];
    if (!f) throw new Error('Which file? node scripts/humanize.mjs check script.txt (or - to read stdin, with --kind)');
    if (f !== '-' && !fs.existsSync(f)) throw new Error(`${f} does not exist.`);
    const text = f === '-' ? fs.readFileSync(0, 'utf8') : fs.readFileSync(f, 'utf8');
    const kind = typeof o.kind === 'string' ? o.kind : guessKind(f);
    const vf = typeof o.voice === 'string' ? o.voice : (f !== '-' ? path.join(path.dirname(f), 'voice.md') : '');
    const sample = vf && fs.existsSync(vf) ? fs.readFileSync(vf, 'utf8') : '';
    const list = tells(text, { kind, sample }), v = verdict(list, kind);
    if (o.json) { console.log(JSON.stringify({ kind, rewrite: v.rewrite, tells: list }, null, 1)); if (v.rewrite) process.exit(2); process.exit(0); }
    const acting = new Set(v.act);
    for (const t of list) console.log(`${acting.has(t) ? '!' : ' '} line ${t.line}  ${t.n}. ${t.name}${t.weak ? ' (weak alone)' : ''}: "${t.quote}"\n      ${t.note || t.fix}`);
    const n = list.filter(t => !t.note).length;
    console.log(v.rewrite
      ? `\nHumanize: REWRITE. ${v.act.length} tell${v.act.length === 1 ? '' : 's'} marked ! need it (${kind}). Rewrite the passage around its point, not phrase by phrase (guides/humanize.md), check no fact, name or number changed, then run this again.`
      : `\nHumanize: clean (${kind}${n ? `; ${n} weak or informal tell${n === 1 ? '' : 's'} left alone, as the rules allow` : ''}).`);
    if (v.rewrite) process.exit(2);
  } else if (cmd === 'test') {
    const fail = [];
    for (const [kind, text, want] of TESTS) {
      const list = tells(text, { kind }), v = verdict(list, kind);
      if (want === 0 ? v.rewrite : !list.some(t => t.n === want && !t.note) || !v.rewrite) fail.push(`${want ? 'missed ' + want : 'flagged clean text'} (${kind}): ${text.slice(0, 70)}  -> ${list.map(t => t.n + (t.note ? 'n' : '')).join(',') || 'nothing'}`);
    }
    if (fail.length) { console.log('humanize self-test: FAIL\n- ' + fail.join('\n- ')); process.exit(1); }
    console.log(`humanize self-test: ok (${TESTS.length} examples: every tell caught, every clean line passed, hook contrast allowed, dialogue read as informal)`);
  } else console.log(fs.readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n').filter(l => l.startsWith('//')).map(l => l.slice(3)).join('\n'));
}
