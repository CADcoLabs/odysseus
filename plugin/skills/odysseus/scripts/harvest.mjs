#!/usr/bin/env node
// Harvest: what the maker said outside the gates ("no, slower", "use the Fish voice, not Kokoro", "never a whoosh on every
// cut") read from a chat log and proposed as lessons. Nothing is used until the maker says yes (brain.mjs status, approve).
//   node scripts/harvest.mjs <session.jsonl> [--propose]   list the corrections and decisions; --propose adds them as proposed lessons
//   node scripts/harvest.mjs --hook                        the plugin's Stop hook: reads {transcript_path} from stdin, only the part
//        that is new since the last run, only in a chat that worked on Odysseus; proposes quietly, prints nothing, never blocks.
//        ODYSSEUS_HARVEST=off turns it off.
// Pattern pick-out only: no model, no tokens, nothing leaves the machine. Chat logs: ~/.claude/projects/<folder>/<session>.jsonl.
// Built from: thedotmack/claude-mem (Apache-2.0, a hook that turns a session into memory) and zhayujie/CowAgent (MIT, the
// maker's corrections harvested from a finished job into proposed lessons).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const BRAIN = process.env.ODYSSEUS_BRAIN || path.join(os.homedir(), '.odysseus');
// what a correction or a decision sounds like
const SAYS = [/^(no|nope|not that|wrong)\b[,.!:\s]/i, /\b(don'?t|do not|never|always|stop|avoid)\b/i, /\buse\b[^.]{1,60}\b(not|instead of|rather than)\b/i, /\btoo (fast|slow|loud|quiet|long|short|dark|bright|big|small|busy|much|many|chubby|skinny|thin|generic|glossy|ai|stiff)\b/i,
  /\b(slower|faster|louder|quieter|darker|brighter|bigger|smaller|shorter|longer)\b/i, /\bfrom now on\b/i, /\bi (love|loved|hate|hated|like|liked|don'?t like|prefer)\b/i, /\b(approved?|that's it|perfect, keep)\b/i, /\binstead\b/i, /\bmust (look|be|sound|stay)\b/i];
const ODY = /odysseus/i; // every Odysseus chat runs the skill's own scripts by their path, which names it; "project.json" alone is any Node repo
const clean = s => s.replace(/<(system-reminder|command-[\w-]+|local-command-stdout)>[\s\S]*?<\/\1>/g, '').replace(/\s+/g, ' ').trim();
export function said(jsonl) {
  const out = [];
  for (const line of jsonl.split('\n')) {
    let e; try { e = JSON.parse(line) } catch { continue }
    if (e.type !== 'user' || e.isMeta || e.toolUseResult) continue;
    const c = e.message?.content, text = clean(typeof c === 'string' ? c : Array.isArray(c) ? c.filter(p => p.type === 'text').map(p => p.text).join(' ') : '');
    if (!text || text.length > 400 || text.length < 6) continue;
    if (SAYS.some(r => r.test(text))) out.push(text);
  }
  return [...new Set(out)];
}
async function propose(list, source) {
  const B = await import('./brain-store.js'), d = await B.open(); let n = 0;
  for (const t of list) { const text = `The maker said: "${t}"`.replace(/\s+/g, ' ').trim(); if (!d.prepare('SELECT 1 FROM lessons WHERE text = ?').get(text)) { B.propose(d, text, source); n++ } }
  return n;
}

if (process.argv[1] && ((a, b) => { try { return fs.realpathSync(path.resolve(a)) === fs.realpathSync(b) } catch { return path.resolve(a) === b } })(process.argv[1], fileURLToPath(import.meta.url))) {
  const a = process.argv.slice(2);
  if (a[0] === '--hook') {
    // never stops the chat: any fault is swallowed and the exit is 0
    try {
      if (String(process.env.ODYSSEUS_HARVEST || '').toLowerCase() !== 'off') {
        const inp = JSON.parse(fs.readFileSync(0, 'utf8')), f = inp.transcript_path;
        if (f && fs.existsSync(f)) {
          const sf = path.join(BRAIN, 'harvest.json'); let st = {}; try { st = JSON.parse(fs.readFileSync(sf, 'utf8')) } catch {}
          const seen = st[f] || { at: 0, ody: false }, size = fs.statSync(f).size;
          if (size > seen.at) {
            // the place is saved first, so a failure never makes the next run read the whole log again
            const save = ody => { st[f] = { at: size, ody }; fs.mkdirSync(BRAIN, { recursive: true }); fs.writeFileSync(sf, JSON.stringify(st)) };
            const MAX = +process.env.ODYSSEUS_HARVEST_MAX || 4e6, fd = fs.openSync(f, 'r');
            try {
              // did this chat touch Odysseus? read in 1 MB pieces, never the whole log as one string
              let ody = seen.ody; for (let p = seen.at, b = Buffer.alloc(1 << 20); !ody && p < size; p += b.length - 256) { const n = fs.readSync(fd, b, 0, b.length, p); ody = ODY.test(b.toString('utf8', 0, n)); if (n < b.length) break }
              save(ody);
              if (ody) { const from = Math.max(seen.at, size - MAX), buf = Buffer.alloc(size - from); fs.readSync(fd, buf, 0, buf.length, from); await propose(said(buf.toString('utf8')), 'harvest ' + path.basename(f)) } // only the newest MAX bytes
            } finally { fs.closeSync(fd) }
          }
        }
      }
    } catch {}
    process.exit(0);
  }
  try {
    const f = a.find(x => !x.startsWith('--')); if (!f || !fs.existsSync(f)) throw Error('node scripts/harvest.mjs <session.jsonl> [--propose]  |  --hook');
    const list = said(fs.readFileSync(f, 'utf8'));
    console.log(list.length ? `${list.length} correction(s) or decision(s):\n${list.map(t => '  - ' + t).join('\n')}` : 'Nothing that reads as a correction or a decision.');
    if (a.includes('--propose')) { const n = await propose(list, 'harvest ' + path.basename(f)); console.log(`${n} proposed as new lessons (the rest were already in the brain). The maker approves or drops each: node scripts/brain.mjs status`) }
  } catch (e) { console.error(String(e?.message || e).replace(/\.$/, '')); process.exit(1) }
}
