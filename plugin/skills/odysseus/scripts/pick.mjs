#!/usr/bin/env node
// The maker picks between drawn options, and the answer comes back to the agent. board.mjs makes boards to look at; this is
// the way back: a small page on this computer only, one card per option, a pick button (or ticks), a comment box per option,
// one overall note and a Send button. The answer lands in answer.json, where the agent reads it.
//   node scripts/pick.mjs <folder or files...> [--question "Which hook frame?"] [--many] [--port 0] [--timeout 900]
//                         [--out answer.json] [--open yes]
//        options: pictures (png, jpg, webp), short videos (mp4, webm) and text files (txt, md, shown as cards). A folder gives
//        every such file in it (not its subfolders). Serves on 127.0.0.1 only (--port 0 = any free port) and prints the
//        address; --open yes also opens it in the default browser. --many lets the maker tick several. On Send it writes
//        answer.json ({ question, picked, comments, note, at }) into the options' folder (or --out), prints the pick in one
//        line and exits 0. No answer within --timeout seconds: one line, exit 2.
//        Only the listed files are served: "..", absolute paths and anything not in the list are refused. The page has no
//        outside links or scripts and works offline. Answers posted from another website are refused.
//   node scripts/pick.mjs test                                                       self-check (no network)
// Built from: ideas only, code is our own. Innei/artideck (licence not stated) for the idea of handing an agent's drawn
// options to a person in the browser and sending their choice straight back.
import './oops.js'; // plain-English errors
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const KINDS = { png: 'image', jpg: 'image', jpeg: 'image', webp: 'image', mp4: 'video', webm: 'video', txt: 'text', md: 'text' };
const TYPES = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', mp4: 'video/mp4', webm: 'video/webm', txt: 'text/plain; charset=utf-8', md: 'text/plain; charset=utf-8' };
const ext = f => path.extname(f).slice(1).toLowerCase();
export const kindOf = f => KINDS[ext(f)] || null;
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// The one safe way from a request path to an option: /f/<name>, where the decoded name is exactly one of the listed names
export function safeName(url, names) {
  const raw = String(url || '').split('?')[0];
  if (!raw.startsWith('/f/')) return null;
  let n; try { n = decodeURIComponent(raw.slice(3)) } catch { return null }
  if (!n || /\.\.|[\\/]|^[a-z]:/i.test(n) || n.includes('\0')) return null;
  return names.includes(n) ? n : null;
}

// The page: options in a grid, a pick per option, comments, a note and Send; no outside links, works offline
export function buildPage({ question = 'Which one?', options = [], many = false }) {
  const card = (o, i) => {
    const src = '/f/' + encodeURIComponent(o.name);
    const show = o.kind === 'image' ? `<img src="${esc(src)}" alt="${esc(o.name)}">` : o.kind === 'video' ? `<video src="${esc(src)}" controls muted loop playsinline></video>` : `<pre>${esc(String(o.text || '').slice(0, 2000))}</pre>`;
    return `<figure class="opt"><div class="show">${show}</div><figcaption><label><input type="${many ? 'checkbox' : 'radio'}" name="pick" value="${esc(o.name)}" id="o${i}"> ${many ? 'Tick' : 'Pick'} <b>${esc(o.name)}</b></label><textarea data-name="${esc(o.name)}" placeholder="A note on this one (optional)"></textarea></figcaption></figure>`;
  };
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(question)}</title><style>
body{margin:0;font:16px/1.4 system-ui,sans-serif;background:#f4efe6;color:#1d1d1b}main{max-width:1200px;margin:auto;padding:24px}
h1{font-size:24px;margin:0 0 4px}p{margin:0 0 18px;color:#555}.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:18px}
.opt{margin:0;background:#fff;border:1px solid #ddd;border-radius:8px;overflow:hidden}.show{background:#222;display:flex;align-items:center;justify-content:center;min-height:180px}
.show img,.show video{max-width:100%;max-height:420px;display:block}pre{white-space:pre-wrap;margin:0;padding:14px;background:#fff;color:#1d1d1b;width:100%;box-sizing:border-box;font:15px/1.5 Georgia,serif}
figcaption{padding:10px}textarea{width:100%;box-sizing:border-box;margin-top:8px;min-height:48px;font:inherit}
#note{min-height:70px;margin:18px 0 10px}button{font:inherit;padding:10px 26px;background:#1d1d1b;color:#fff;border:0;border-radius:6px;cursor:pointer}#msg{margin-left:12px}
</style></head><body><main><h1>${esc(question)}</h1><p>${many ? 'Tick every one you want' : 'Pick one'}, add notes if you like, then Send.</p>
<div class="grid">${options.map(card).join('')}</div><textarea id="note" placeholder="Anything else (optional)"></textarea><button id="send">Send</button><span id="msg"></span></main>
<script>
document.getElementById('send').onclick=async()=>{const picked=[...document.querySelectorAll('input[name=pick]:checked')].map(x=>x.value),msg=document.getElementById('msg');
if(!picked.length){msg.textContent='Pick one first.';return}const comments={};document.querySelectorAll('textarea[data-name]').forEach(t=>{if(t.value.trim())comments[t.dataset.name]=t.value.trim()});
try{const r=await fetch('/answer',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({picked,comments,note:document.getElementById('note').value.trim()})});
msg.textContent=r.ok?'Sent. You can close this page.':'Not sent: '+await r.text();if(r.ok)document.getElementById('send').disabled=true}catch(e){msg.textContent='Not sent: the picker has stopped.'}};
</script></body></html>`;
}

// Options from folders and files: [{ name, file, kind, text }]
export function collect(args) {
  const files = [];
  for (const a of args) {
    const p = path.resolve(a);
    if (!fs.existsSync(p)) throw plain(`not found: ${a}`);
    if (fs.statSync(p).isDirectory()) { for (const f of fs.readdirSync(p).sort()) { const q = path.join(p, f); if (kindOf(f) && fs.statSync(q).isFile()) files.push(q) } }
    else if (kindOf(p)) files.push(p); else throw plain(`${path.basename(p)} is not a picture, video or text file (png, jpg, webp, mp4, webm, txt, md)`, 2);
  }
  const seen = new Set();
  return files.map(f => {
    let name = path.basename(f), i = 2; while (seen.has(name)) name = `${path.parse(f).name} (${i++})${path.extname(f)}`; seen.add(name);
    return { name, file: f, kind: kindOf(f), text: kindOf(f) === 'text' ? fs.readFileSync(f, 'utf8') : undefined };
  });
}

const plain = (m, code = 1) => Object.assign(Error(m), { plain: true, code });
const fail = (m, code = 1) => { console.error(m); process.exit(code) };
function flags(a) {
  const o = { _: [] };
  for (let i = 0; i < a.length; i++) { const k = a[i]; if (k === '--many') o.many = true; else if (k.startsWith('--')) o[k.slice(2)] = a[++i]; else o._.push(k) }
  return o;
}
const opener = url => process.platform === 'win32' ? ['cmd', ['/c', 'start', '""', url]] : process.platform === 'darwin' ? ['open', [url]] : ['xdg-open', [url]];

function serve({ options, question, many, port, timeout, out, open }) {
  const names = options.map(o => o.name), byName = Object.fromEntries(options.map(o => [o.name, o]));
  const page = buildPage({ question, options, many });
  let done = false;
  const srv = http.createServer((req, res) => {
    const send = (code, body, type = 'text/plain; charset=utf-8') => { res.writeHead(code, { 'content-type': type, 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' }); res.end(body) };
    const url = req.url || '/', local = `http://127.0.0.1:${srv.address().port}`;
    if (/\.\.|\\|%2e%2e|%5c/i.test(url)) return send(403, 'refused');
    if (req.method === 'GET' && (url === '/' || url === '/index.html')) return send(200, page, 'text/html; charset=utf-8');
    if (req.method === 'GET' && url.startsWith('/f/')) {
      const n = safeName(url, names); if (!n) return send(404, 'not an option');
      res.writeHead(200, { 'content-type': TYPES[ext(n)], 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' });
      return fs.createReadStream(byName[n].file).pipe(res);
    }
    if (req.method === 'POST' && url === '/answer') {
      const origin = req.headers.origin; if (origin && origin !== local && origin !== `http://localhost:${srv.address().port}`) return send(403, 'refused: from another site');
      if (!/application\/json/.test(req.headers['content-type'] || '')) return send(415, 'send JSON');
      let body = '';
      req.on('data', c => { body += c; if (body.length > 1e6) req.destroy() });
      req.on('end', () => {
        let a; try { a = JSON.parse(body) } catch { return send(400, 'not JSON') }
        const picked = Array.isArray(a.picked) ? a.picked.filter(x => names.includes(x)) : [];
        if (!picked.length || picked.length !== a.picked.length) return send(400, 'pick one of the options');
        if (!many && picked.length > 1) return send(400, 'pick only one');
        const comments = {}; for (const [k, v] of Object.entries(a.comments || {})) if (names.includes(k) && String(v).trim()) comments[k] = String(v).trim().slice(0, 4000);
        const answer = { question, picked, comments, note: String(a.note || '').trim().slice(0, 8000), at: new Date().toISOString() };
        fs.writeFileSync(out, JSON.stringify(answer, null, 2));
        done = true; send(200, 'ok');
        const c = picked.map(p => comments[p] ? `${p} ("${comments[p]}")` : p).join(', ');
        console.log(`picked: ${c}${answer.note ? ` | note: ${answer.note}` : ''} -> ${out}`);
        srv.close(); setTimeout(() => process.exit(0), 100);
      });
      return;
    }
    send(404, 'not found');
  });
  srv.on('error', e => fail(e.code === 'EADDRINUSE' ? `port ${port} is in use: use --port 0 for any free port` : `the picker could not start: ${e.message}`, 2));
  srv.listen(port, '127.0.0.1', () => {
    const url = `http://127.0.0.1:${srv.address().port}/`;
    console.log(`open ${url} to pick from ${options.length} options (waiting up to ${timeout} s)`);
    if (open) { const [c, a] = opener(url); try { spawn(c, a, { detached: true, stdio: 'ignore', windowsVerbatimArguments: process.platform === 'win32' }).unref() } catch {} }
  });
  setTimeout(() => { if (!done) { console.error(`no answer within ${timeout} s: nothing was written`); process.exit(2) } }, timeout * 1000);
}

function selfTest() {
  const names = ['a.png', 'b frame.jpg'], r = [];
  const t = (n, f) => { let ok = false; try { ok = !!f() } catch {} r.push([n, ok]) };
  t('a listed name is served', () => safeName('/f/a.png', names) === 'a.png' && safeName('/f/b%20frame.jpg', names) === 'b frame.jpg');
  t('".." is refused', () => safeName('/f/../a.png', names) === null && safeName('/f/..%2Fa.png', names) === null);
  t('absolute paths are refused', () => safeName('/f/%2Fetc%2Fpasswd', names) === null && safeName('/f/C%3A%5Cx.png', names) === null);
  t('an unlisted file is refused', () => safeName('/f/c.png', names) === null && safeName('/x/a.png', names) === null);
  t('bad escapes are refused', () => safeName('/f/%E0%A4%A', names) === null);
  const p = buildPage({ question: 'Pick <one>', options: [{ name: 'a.png', kind: 'image' }, { name: 'n.txt', kind: 'text', text: '<script>x</script>' }, { name: 'v.mp4', kind: 'video' }] });
  t('the page escapes text and the question', () => !/<script>x/.test(p) && /&lt;script&gt;x/.test(p) && /Pick &lt;one&gt;/.test(p));
  t('the page has no outside links or scripts', () => !/https?:\/\//i.test(p) && !/<script[^>]+src=/i.test(p) && !/<link/i.test(p));
  t('one pick by default, ticks with --many', () => /type="radio"/.test(p) && /type="checkbox"/.test(buildPage({ options: [{ name: 'a.png', kind: 'image' }], many: true })));
  t('kinds', () => kindOf('x.WEBP') === 'image' && kindOf('x.webm') === 'video' && kindOf('x.md') === 'text' && kindOf('x.exe') === null);
  return r;
}

const USE = 'use: node scripts/pick.mjs <folder or files...> [--question "..."] [--many] [--port 0] [--timeout 900] [--out answer.json] [--open yes] | test';

if (process.argv[1] && ((a, b) => { try { return fs.realpathSync(path.resolve(a)) === fs.realpathSync(b) } catch { return path.resolve(a) === b } })(process.argv[1], fileURLToPath(import.meta.url))) {
  const o = flags(process.argv.slice(2));
  try {
    if (o._[0] === 'test' && o._.length === 1) {
      const r = selfTest(); for (const [t, ok] of r) console.log((ok ? 'ok   ' : 'FAIL ') + t);
      const n = r.filter(x => !x[1]).length; console.log(n ? `${n} failed` : 'all passed'); process.exit(n ? 1 : 0);
    }
    if (!o._.length) fail(USE);
    const options = collect(o._);
    if (!options.length) fail('no pictures, videos or text files to pick from (png, jpg, webp, mp4, webm, txt, md)', 2);
    const port = Number(o.port ?? 0), timeout = Number(o.timeout ?? 900);
    if (!Number.isInteger(port) || port < 0 || port > 65535) fail('--port must be a whole number from 0 to 65535');
    if (!(timeout > 0)) fail('--timeout must be a number of seconds above 0');
    const first = path.resolve(o._[0]), dir = fs.statSync(first).isDirectory() ? first : path.dirname(first);
    const out = path.resolve(o.out || path.join(dir, 'answer.json'));
    serve({ options, question: o.question || 'Which one?', many: !!o.many, port, timeout, out, open: /^(yes|true|1)$/i.test(o.open || '') });
  } catch (e) {
    if (e && e.plain) fail(e.message, e.code || 1);
    throw e;
  }
}
