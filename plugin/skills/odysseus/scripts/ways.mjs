#!/usr/bin/env node
// The ways to make this video with what you have: a connected tool, or locally with Remotion, Blender or the
// built-in browser kit, plus the voice options. Says what each needs, what happens, how fast, what it costs.
//   node scripts/ways.mjs [--look 2d|3d|real] [--connected "higgsfield, fish audio"] [--job voice]
//   node scripts/ways.mjs --say script.txt vo.wav       free computer voice (Windows, Mac or Linux)
//   node scripts/ways.mjs --ask "make my talking head look multicam"   which named method a request means (multicam, supers, collage, lookbook)
// --connected: the agent passes the names of the connectors it can see in its own tool list.
import './oops.js'; // plain-English errors
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { args, findBrowser } from './browser.mjs';
import { gpu, comfyDirs, tier } from './local.mjs';
import { routeJob, suggestLines, machine } from './engines.mjs';

const run = (c, a) => spawnSync(c, a, { encoding: 'utf8', timeout: 20000 });
const ok = (c, a = ['--version']) => { const r = run(c, a); return !r.error && r.status === 0 };
const win = process.platform === 'win32', mac = process.platform === 'darwin';

// what connected tools are good for, by name
export const KNOWN = [
  [/higgsfield/i, 'video', 'AI video and images from many models (credits)'],
  [/magnific|freepik/i, 'video', 'AI images and video, upscaling (credits)'],
  [/kling|runway|luma|pika|veo|sora|seedance|vidiq|grok/i, 'video', 'AI video clips (credits)'],
  [/fish/i, 'voice', 'natural voices and cloning (credits)'],
  [/elevenlabs|eleven/i, 'voice', 'natural voices, sound effects and music (credits)'],
  [/heygen/i, 'voice', 'avatars and voices (credits)'],
  [/canva/i, 'picture', 'thumbnails and covers from templates'],
  [/blender/i, 'local3d', 'drives your local Blender'],
  [/unreal/i, 'local3d', 'drives your local Unreal Engine'],
];

export function blender() {
  if (ok('blender')) return 'blender';
  const c = win ? (() => { const d = 'C:/Program Files/Blender Foundation'; try { return fs.readdirSync(d).sort().reverse().map(v => path.join(d, v, 'blender.exe')).find(f => fs.existsSync(f)) } catch { return null } })()
    : mac ? '/Applications/Blender.app/Contents/MacOS/Blender' : null;
  return c && fs.existsSync(c) ? c : null;
}
function unreal() {
  if (!win) return null; // shortcut: looks only in the Epic default folder on Windows; elsewhere the maker says if they have it
  const d = 'C:/Program Files/Epic Games'; try { return fs.readdirSync(d).filter(v => /^UE_/.test(v)).sort().reverse().map(v => path.join(d, v, 'Engine/Binaries/Win64/UnrealEditor.exe')).find(f => fs.existsSync(f)) || null } catch { return null }
}
function remotion() {
  for (let d = process.cwd(); ; d = path.dirname(d)) { if (fs.existsSync(path.join(d, 'node_modules', 'remotion'))) return d; if (path.dirname(d) === d) break }
  return process.env.REMOTION_DIR && fs.existsSync(process.env.REMOTION_DIR) ? process.env.REMOTION_DIR : null;
}
function computerVoices() {
  if (win) { const r = run('powershell', ['-NoProfile', '-Command', 'Add-Type -AssemblyName System.Speech; (New-Object System.Speech.Synthesis.SpeechSynthesizer).GetInstalledVoices() | % { $_.VoiceInfo.Name }']); return r.status === 0 ? r.stdout.trim().split(/\r?\n/).filter(Boolean) : [] }
  if (mac) { const r = run('say', ['-v', '?']); return r.status === 0 ? r.stdout.trim().split('\n').map(l => l.split(/\s{2,}/)[0]).slice(0, 8) : [] }
  return ok('espeak-ng') ? ['espeak-ng'] : [];
}
export function say(textFile, out) {
  const text = fs.readFileSync(textFile, 'utf8').replace(/\s+/g, ' ').trim(), o = path.resolve(out);
  if (win) {
    const tmp = path.join(os.tmpdir(), 'ways-say.txt'); fs.writeFileSync(tmp, text);
    const r = run('powershell', ['-NoProfile', '-Command', `Add-Type -AssemblyName System.Speech; $s = New-Object System.Speech.Synthesis.SpeechSynthesizer; $s.Rate = -1; $s.SetOutputToWaveFile('${o.replace(/'/g, "''")}'); $s.Speak([IO.File]::ReadAllText('${tmp.replace(/'/g, "''")}')); $s.Dispose()`]);
    if (r.status) throw Error(r.stderr);
  } else if (mac) { const r = run('say', ['-o', o, '--data-format=LEI16@44100', '-f', textFile]); if (r.status) throw Error(r.stderr) }
  else { const r = run('espeak-ng', ['-w', o, text]); if (r.error || r.status) throw Error('Install espeak-ng (apt-get install espeak-ng), or use a connected voice tool.') }
  return o;
}

// every job in a video: the free way (open source, run in code by the assistant) and the paid way (a connected tool)
// shortcut: install sizes and names are from 2026-12; re-check with toolbox.mjs refresh when a route fails
export const JOBS = [
  ['voice', 'your own recording; the computer voice (--say); Kokoro or Piper (Python, free, natural enough, a few hundred MB); an open voice model in ComfyUI on your graphics card (OmniVoice, VoxCPM: designed voices, a clone only with consent; guides/sound.md, Local voices)', 'Fish Audio, ElevenLabs, HeyGen'],
  ['visuals that move with the music', 'viz.mjs: per-frame loudness, bands and hits for code films and Blender, ready visualiser videos, falling notes from MIDI, notes as keyframes (guides/vfx.md)', 'TouchDesigner, a paid visualiser app'],
  ['a score in a DAW', 'LMMS (open source: piano roll, built-in instruments, renders without a window; guides/tools/lmms.md), REAPER (free trial, reaper-mcp), openwig or MuseScore, fed score.mid and stems from compose.mjs (guides/sound.md, Driving a DAW)', 'Ableton Live, Logic Pro, Serum (paid, opt-in, each with an MCP server)'],
  ['sung lyric captions', 'lyrics.mjs time: your lyric words on the sung vocal, karaoke .ass and .srt (guides/captions.md)', 'a paid lyric-sync service'],
  ['a diagram that builds on the words', 'diagram.mjs: a small spec drawn as an SVG in the style\'s palette, checked for overlaps and one highlight, revealed node by node on the voice words (guides/vfx.md, Diagrams)', 'Figma or Illustrator, by hand'],
  ['a small playable game', 'play.mjs: a one-page browser game in the film\'s look, every brief line checked by pressing keys headless, real play recorded for the trailer (guides/game.md, Make the game)', 'Godot or Unity, by hand'],
  ['real footage for each line', 'stock.mjs: search Wikimedia Commons, the Internet Archive and NASA (free keys add Pexels and Pixabay), take a pick with its rights row written (guides/editing.md, Documentary montage)', 'Storyblocks or Artgrid (paid subscriptions)'],
  ['cutting to the music', 'beats.mjs: the beats, the song sections (--sections) and a first cut on the beats (beats.mjs cut), free and offline', 'an editor with auto beat sync (CapCut, Premiere)'],
  ['word times and captions', 'whisper.cpp or faster-whisper (free, offline), captions drawn in code (captions.mjs, Remotion, HyperFrames)', 'none needed'],
  ['sound effects', 'free libraries (guides/sound.md), or made in code with sound.mjs', 'ElevenLabs sound effects'],
  ['music', 'free libraries (YouTube Audio Library, Pixabay), a simple bed made in code with sound.mjs, or a score written as notes with compose.mjs (MIDI, WAV and stems, chiptune too)', 'a music generator (ElevenLabs, Suno)'],
  ['music on your own graphics card', 'music.mjs make: ACE-Step, YuE or HeartMuLa through ComfyUI, or acestep.cpp with no Python; takes ranked, stems split, a song card (guides/sound.md): songs and beds, free, nothing uploaded', 'a music generator (ElevenLabs, Suno)'],
  ['pictures and stills', 'drawn in code (kit.js, SVG, canvas), Blender renders, your own photos, or open image models on your own graphics card (FLUX.1 schnell, Qwen-Image, SDXL through ComfyUI or stable-diffusion.cpp: local.mjs)', 'image models (Higgsfield, Magnific, ChatGPT or Grok images)'],
  ['sound design and mixing by hand', 'Ardour (open source: every layer, voice, room tone, footsteps, hits and music, placed against the picture and mixed on faders; guides/tools/ardour.md), then soundcheck.mjs; Audacity to hand-edit one recording (optional)', 'Resolve Fairlight (free), Pro Tools, Logic Pro'],
  ['props and set pieces', 'Blockbench for quick low-poly props (open source, glTF out; guides/tools/blockbench.md), Blender for detailed ones', 'Meshy, Tripo, other 3D generators'],
  ['storyboard pictures', 'the image maker in a chat app you already pay for (ChatGPT, Grok); with none, Storyboarder, Krita or Blender Grease Pencil, an open image model on your graphics card, or boards drawn in code (guides/tools/storyboarder.md)', 'image models (Higgsfield, Magnific)'],
  ['real photos and thumbnails by hand', 'darktable for camera photos, GIMP for cut-outs, text and retouching (both open source; guides/tools/gimp-darktable.md)', 'Photoshop, Lightroom, Canva'],
  ['cutouts (background removal)', 'rembg (Python, free): node scripts/cutout.mjs', 'Magnific, Canva'],
  ['upscaling', 'Real-ESRGAN (free, runs on the graphics card)', 'Magnific, Topaz'],
  ['motion graphics, text, maps', 'HyperFrames or Remotion (HTML or React to video), kit.js; Motion Canvas or Revideo (TypeScript, timed to a voice); Manim for maths', 'Canva, an AI video tool'],
  ['icons and UI motion', 'Lottie or dotLottie played frame-exact in a code film; Rive for an interactive or rigged vector character (runtime MIT, editor paid)', 'Canva, an AI video tool'],
  ['3D scenes and characters', 'Blender (free, open source), the hybrid route (model in Blender, animate and render in three.js: many times faster per frame for toon and explainer looks), Unreal Engine or O3DE (near-real, real-time), Godot, Babylon.js, PlayCanvas or Bevy in Rust, three.js in the browser (film.mjs, zach-d-films); which suits this machine: engines.mjs pick; which suits what: guides/engines.md', 'an AI video tool, 3D model generators'],
  ['real places (scan a place, fly through it)', 'Gaussian splat: nerfstudio splatfacto trains it (NVIDIA 8 GB or more), SuperSplat cleans it, Spark renders it in a three.js film (guides/tools/gaussian-splat.md)', 'a scanning app or service'],
  ['human motion (act it yourself)', 'MediaPipe Pose (one webcam) or FreeMoCap (two or more webcams) onto a Blender or three.js character; Cascadeur for physics-weighted keyframes (free tier non-commercial) (guides/tools/mocap.md)', 'AI motion from video'],
  ['hand-drawn frames', 'OpenToonz, Krita, Pencil2D, or Synfig for cut-out rigs (the maker draws; PNG sequences cut with ffmpeg)', 'none needed'],
  ['glass, caustics, exact light', 'LuxCoreRender inside Blender, or Mitsuba 3 (slow: only the shots that need it)', 'an AI video tool'],
  ['textures', 'Material Maker (procedural PBR maps for Blender or three.js)', 'texture sites, image models'],
  ['moving footage', 'stills moved in code (pans, parallax, layers); archive footage you may use; open video models on your own graphics card (Wan 2.2, LTX through ComfyUI: local.mjs, guides/local-ai.md)', 'AI video (Higgsfield, Kling, Seedance, Veo)'],
  ['cutting and finishing', 'ffmpeg (free), finish.mjs, mix.mjs', 'none needed'],
  ['thumbnail or cover', 'thumb.mjs from your best frame', 'an image tool, Canva'],
  ['talking-head edits (multicam, kinetic supers, collage reel)', 'multicam.mjs: virtual angles cropped from the real take with ffmpeg, supers cut from the spoken words, beats planned from the word times (guides/talking-head-ai.md)', 'a video-to-video model that invents new angles or restyles the take (Google Omni, Seedance)'],
  ['a character that talks', 'mouth.mjs for the mouth shapes, then puppet.mjs (drawn) or host3d.mjs (3D, or your own VRM) (guides/talking-characters.md)', 'HeyGen and other avatar services; local.mjs talk for one still on your own card'],
  ['a tips or list reel as cards ("5 money mistakes")', 'cardreel.mjs --points: one card a point, the asked length within 10 %, the free computer voice fitted to it, a source asked for every fact (guides/card-reel.md)', 'none needed (any voice tool for the voice)'],
  ['a true story as photo cards (card reel)', 'cardreel.mjs: Commons photos with a licence row each, cards timed to the voice, word captions, a coded score and CC0 sounds, one locked look (guides/card-reel.md)', 'none needed (any voice tool for the voice)'],
  ['lookbook ad from one product photo', 'lookbook.mjs: the frozen 10 s timeline, the fact gate and the prompt plan (the film itself needs a video model)', 'Google Omni or Flow, Seedance'],
];

// Methods a request names in plain words. ways.mjs --ask "<request>" says which one it is, what runs, and where the guide is.
export const METHODS = [
  { id: 'multicam', re: /multi[\s-]?cam|multi[\s-]?angle|more (camera )?angles|camera angles|virtual (camera|angle)s?|cuts? between angles|punch[\s-]?ins?/i, name: 'Multicam from one talking-head take', run: 'node scripts/multicam.mjs plan <words.json>, then check, then angles (free, ffmpeg crops) or prompt (AI, price and yes first) and measure', guide: 'guides/talking-head-ai.md, "Multicam from one take"' },
  { id: 'supers', re: /kinetic|\bsupers\b|call[\s-]?outs?|(animated|moving|bold) (text|words|type)|motion[\s-]?graphics? text/i, name: 'Kinetic supers (and optional whips)', run: 'node scripts/multicam.mjs plan <words.json> --kinetic, then supers, then supers --check (blocked words scanned before anything is generated)', guide: 'guides/talking-head-ai.md, "Kinetic supers"' },
  { id: 'collage', re: /collage|cut[\s-]?paper|motion[\s-]?hack|(motion[\s-]?graphics?|animated|stylised|stylized) reel|reel from my (video|take|talking)/i, name: 'Collage reel from a talking head (motion hack)', run: 'node scripts/multicam.mjs anchor <take>, collage <words.json>, collage --check', guide: 'guides/talking-head-ai.md, "Collage reel"' },
  { id: 'clipfix', re: /\b(stabili[sz]e|steady (it|this|the (clip|shot|footage|video))|shaky (footage|clip|video|shot)|de-?interlace|interlac(ed|ing)|comb(ing)? lines|denoise|(grainy|noisy) (footage|clip|video|shot)|straighten (it|this|the (clip|shot|footage|video|horizon))|(tilted|crooked|wonky) (horizon|shot|footage|clip)|(crop|remove|cut|get rid of) (off )?(the )?(black|letterbox) bars|black bars off|letterboxed (footage|clip|video)|blur (out )?(a |the |his |her |their )?(face|plate|number plate|licen[cs]e plate)|proxy (file|clip|copy|for editing)|(make|edit with) proxies|play (it |this |the clip )?backwards|reverse (the |this )?(clip|video|footage))\b/i, name: 'Fix raw footage (shake, interlacing, grain, tilt, black bars, a face to blur, proxy, backwards)', run: 'node scripts/clipfix.mjs <steady|deinterlace|denoise|straighten|bars|blur|proxy|reverse> <file>', guide: 'guides/tools/ffmpeg.md, "Fix raw footage"' },
  { id: 'lossless', re: /lossless|without (losing (any )?quality|any loss of quality|re-?encod)|(no|zero) quality loss|keep (the )?(full |original )?quality|stream[\s-]?copy/i, name: 'Trim or join without losing quality', run: 'node scripts/lossless.mjs trim <file> --from <s> --to <s> (warns off a keyframe), or lossless.mjs join <a> <b> ...', guide: 'guides/tools/ffmpeg.md, "Trim without losing quality"' },
  { id: 'opencut', re: /open\s?cut|capcut[\s-]?like|capcut alternative|free capcut|edit (it|the cut|this) (by hand|myself)|hand (pass|edit)/i, name: 'Hand the cut to OpenCut (free CapCut-like editor)', run: 'node scripts/handoff.mjs <project> --format opencut', guide: 'guides/tools/opencut.md' },
  { id: 'shotcut', re: /\bshotcut\b|kdenlive|\bmlt\b/i, name: 'Hand the cut to Shotcut or Kdenlive as an editable timeline', run: 'node scripts/handoff.mjs <project> --format mlt (Shotcut) or --format otio (Kdenlive)', guide: 'guides/tools/editors.md, "Shotcut and Kdenlive timeline"' },
  { id: 'capcut', re: /cap\s?cut(?![\s-]?(like|style|alternative|caption))|jian\s?ying/i, name: 'Hand the cut to CapCut as an editable draft (capcut-cli)', run: 'npm install -g capcut-cli (a download: the maker says yes first), then capcut quickstart <folder> --video film.mp4 --srt film.srt', guide: 'guides/tools/editors.md, "CapCut and JianYing drafts"' },
  { id: 'appplugin', re: /premiere pro|\bin premiere\b|after ?effects|photoshop|illustrator|photopea|final ?cut pro|\bfcpx\b|resolve (mcp|live)|inside (resolve|premiere)/i, name: 'Work inside the maker\'s own editing app (optional plug-in)', run: 'handoff.mjs --format edl|otio|fcpxml first; an app MCP server only with the maker\'s yes, backup first', guide: 'guides/tools/editors.md, "Adobe apps and Final Cut (optional plug-ins)" and "DaVinci Resolve live control"' },
  { id: 'vlog', re: /vlog from (my |raw |these )?clips|(raw|phone) clips|vlog.*no (script|voice ?over)|unscripted (clips|footage|vlog)/i, name: 'A vlog from raw clips with no script', run: 'node scripts/footage.mjs log <folder>, then footage.mjs vlog <folder> --seconds 45 [--edl cut.edl]', guide: 'guides/tools/editors.md, "Which editor, and how the cut gets there"' },
  { id: 'listreel', re: /\bcards?[\s-]+(style|reel|video|short|format)\b|\b(\d{1,2}|two|three|four|five|six|seven|eight|nine|ten)\s+(\w+\s+){0,2}(tips|mistakes|ways|reasons|facts|things|habits|hacks|signs|rules|steps|myths|lessons|tricks|secrets)\b/i, not: /true stor(y|ies)|old photos|archiv|histor|blog post|article|thread|carousel|slides?\b|poster|thumbnail/i, name: 'A tips or list reel as cards: one card a point, the asked length', run: 'node scripts/cardreel.mjs new <reel> --points <n> --seconds <s> --voice computer, fill reel.json (title, a spoken line and a card line a point, sources for any fact), build <reel> --voice computer (it checks, makes, runs qc and the delivery check and writes the build record itself)', guide: 'guides/card-reel.md, "Tips and lists"' },
  { id: 'cardreel', re: /card[\s-]?reel|photo[\s-]?card (reel|video|short)|\b(reel|short|video)\b.*\b(old|archive|archival|historic(al)?|real) photos\b.*\b(cards?|captions?)\b|true stor(y|ies)\b.*\bphoto cards?/i, name: 'Card reel: a true story as photo cards', run: 'node scripts/cardreel.mjs new <reel>, photos, check, preview, lock --yes, build', guide: 'guides/card-reel.md' },
  { id: 'lookbook', re: /look[\s-]?book|product (photo|picture|shot|image)\b.*\b(ad|film|video)|\b(ad|film|video)\b.*\bproduct (photo|picture|shot|image)/i, name: 'Lookbook ad from one product photo', run: 'node scripts/lookbook.mjs fits <category>, dossier <dossier.md>, check', guide: 'guides/talking-head-ai.md, "Lookbook ad"' },
  { id: 'clientads', re: /\b(dealer(ship)?'?s?|inventory|stock list|car lot|every (car|product|item) (in|on))\b.*(?<![\w-])ads?(?![\w-])|(?<![\w-])ads?(?![\w-]).*\b(dealer(ship)?'?s?|inventory|stock list|car lot)\b|(?<![\w-])ads?(?![\w-]) for (every|each|all (the )?) ?(car|product|item|listing)s?\b|\b(competitors?|rivals?)('s|s')?\b.{0,20}(?<![\w-])ads?(?![\w-])|(?<![\w-])ads?(?![\w-])\b.{0,25}\b(my |our |the )?(competitors?|rivals?)\b|\b(audit|check|review|read|analy[sz]e)\b.{0,20}\b(my |our |the |client'?s )?(facebook|meta|google|tiktok|paid)? ?(?<![\w-])ads?(?![\w-])|\b(facebook|meta|google|tiktok) (?<![\w-])ads?(?![\w-])\b.{0,30}\b(working|performing|results?|export|account|campaign|audit)|\bad (library|account|spend|budget|set)s?\b|\bpaid (campaign|ads?|social)\b|\bcampaign\b.{0,30}\bbudget\b|\bboost(ed|ing)? (a |my |the )?post|\bbrand( colou?rs?| fonts?| kit)?\b.{0,20}\b(from|off)\b.{0,25}\b(site|website)\b|\b(buyer|customer) (avatar|persona|research)s?\b|\bresearch (my |our |the )?(client'?s )?(buyers?|customers?|audience)\b|\bawareness (stage|level)s?\b|\bwhich (?<![\w-])ads?(?![\w-]) (won|wins|is better|did better)|\b(variant|a\/b)\b.{0,15}(?<![\w-])ads?(?![\w-])|(?<![\w-])ads?(?![\w-]).{0,15}\b(variants?|a\/b test)/i, name: 'Client ads: brand, stock list, variants, research, buyer and awareness stage, paid side read only', run: 'node scripts/ads.mjs brand|catalog|variants|library|buyer|bracket|score|swap; node scripts/adspend.mjs audit|compare|plan (dry run)', guide: 'guides/ads.md' },
  { id: 'floorplan', re: /floor[\s-]?plans?\b|\b(house|home|room|apartment|flat|property|real[\s-]?estate|open[\s-]?house) (tour|walk[\s-]?through|fly[\s-]?through)|walk[\s-]?through (of|around|inside) (my|the|a|our|this) (house|home|flat|apartment|office|room|place|property|set)|\b3d (house|home|floor|apartment|flat|set layout)|dollhouse (view|shot)|blueprint (in|to|into) 3d/i, not: /\b(blender|unreal|sims|minecraft|roblox)\b/i, name: 'A house or set from a floor plan, walked through', run: 'node scripts/room.mjs example --out plan.json (or write your own plan.json), room.mjs check plan.json, then room.mjs make plan.json --out <folder> --camera walk|orbit|top|corner and render.mjs (free, three.js)', guide: 'guides/3d-recipes.md' },
  { id: 'cutaway', re: /cut[\s-]?away|exploded (view|diagram|drawing|animation)|how (an?|the|my) [\w\s-]{0,20}?(engine|motor|machine|pump|turbine|gearbox|phone|watch|lock|camera|printer|heart pump) works|inside (an?|the|my) [\w\s-]{0,15}?(engine|machine|motor|pump|turbine|gearbox|phone|watch)\b|technical (cutaway|illustration) (film|animation|video)/i, not: /cut[\s-]?aways? (shots?|to|of b[\s-]?roll|b[\s-]?roll)|cut[\s-]?aways? (in|for|into|during) (my|the|an?|this) (interview|edit|podcast|talking|vlog|video)|cut away (from|to)\b/i, name: 'A machine cutaway or exploded view', run: 'node scripts/cutaway.mjs example jet-engine|phone|heart-pump --out <folder> (or write a spec), cutaway.mjs check <spec.json>, then cutaway.mjs make <spec.json> --out <folder> and render.mjs (free, drawn in code)', guide: 'guides/cutaway.md' },
  { id: 'clouds', re: /\bclouds\b|\bcloudy (sky|day)|cloudscape|\bsky (time[\s-]?lapse|background|plate|replacement|footage|shot)|time[\s-]?lapse (of|over) (the|a) sky|(storm|stormy|sunset|overcast|dramatic) sky|fly(ing)? (through|above|over|into) (the )?cloud/i, not: /\bcloud (storage|backups?|drive|server|hosting|computing|gpus?|render(ing)?|credits?|accounts?|sync|uploads?|services?|providers?|platforms?|functions?)|\b(icloud|soundcloud|google cloud|cloudflare|cloud run)\b|\b(in|to|on|from) the cloud\b|point[\s-]?clouds?|word[\s-]?clouds?|tag clouds?|cloud[\s-]?(based|native)|clouds? of (smoke|dust|steam|gas)/i, name: 'Volumetric clouds and sky', run: 'node scripts/clouds.mjs skies, then clouds.mjs make --out <folder> --sky cumulus|stratus|storm|sunset|overcast|clear --camera still|drift|flythrough|timelapse (or --weather <weather.mjs --json file> --hour <h> for a real day) and render.mjs with FILM_GPU=1 (free)', guide: 'guides/clouds.md' },
  { id: 'worldcheck', re: /\b(check|test|audit|review|qa|inspect)\b.{0,30}\b(3d|three\.?js|webgl)\b.{0,25}\b(film|scene|page|render|world|video|shot)s?\b|\b(3d|three\.?js|webgl) (film|scene|world|render|video)s?\b.{0,30}\b(looks?|reads?) (right|wrong|off|good|flat|fake|cheap)|z[\s-]?fighting|world[\s-]?check/i, name: 'Check a three.js film looks right', run: 'node scripts/worldcheck.mjs check <film.html> --views 3 [--preset <name>] [--refs <folder>] (reads only; a sheet, report.json and a verdict; FILM_GPU=1 for heavy films)', guide: 'guides/three-quality.md' },
  { id: 'pathtrace', re: /path[\s-]?trac(e|ed|ing|er)\b|ray[\s-]?trac(e|ed|ing)\b|global illumination|photo[\s-]?real(istic)? (3d )?(render|pass)|\brender\b.{0,25}\bphoto[\s-]?real/i, not: /\b(blender|cycles|unreal|lumen|octane|redshift|arnold|v-?ray|dlss|game|gpu (to )?buy)\b/i, name: 'A photoreal path traced pass on a three.js film', run: 'node scripts/pathtrace.mjs compare <film.html> --at 2 first, then pathtrace.mjs wrap <film.html> --samples 64 and render.mjs with FILM_GPU=1 (slow on purpose; standard and physical materials only)', guide: 'guides/three-quality.md' },
  { id: 'signer', re: /sign[\s-]?language|\b(bsl|asl)\b|\bsigner\b|sign interpreter/i, name: 'A sign-language signer over the film', run: 'node scripts/presenter.mjs sign <film> --signer <clip> --kind person --who "<signer>" --project <folder> --out <out.mp4> (a human signer; their yes on the rights sheet)', guide: 'guides/local-ai.md, "Sign language"' },
  { id: 'relip', re: /re[\s-]?lip|\b(lips|mouth)\b.{0,15}\b(match(es|ing)?|fit|follow)\b|\b(match|sync|fix|redo|change)\b.{0,25}\b(lips|mouth)\b.{0,40}\b(audio|voice|sound|recording|words|clip|video|footage|take)\b|\b(new|different|other|change|replace)\b.{0,15}\b(words(?! in (this|the|my|a) (video |clip |film )?(title|caption|description))|dialogue|what (he|she|they|i|we) says?)\b.{0,40}\b(clip|video|footage|take)\b|what (he|she|they|i) says? in (this|the|my)|\bdub(bed|bing)?\b.{0,40}\b(clip|video|footage|take|into)\b|lip[\s-]?sync\b.{0,30}\b(clip|video|footage|take)\b/i, name: 'New words on an existing clip', run: 'node scripts/local.mjs relip --video <clip> --voice <new.wav> --mouth x,y,w,h --project <folder> --who "<name>" --out <out.mp4> (your own graphics card and a lip model; the person\'s yes first). For another language, make the new voice first', guide: 'guides/local-ai.md, "Relip a clip"' },
  { id: 'photo-talk', re: /(photo|picture|portrait|selfie|headshot|still (photo|image|picture))\b(?! book).{0,40}\b(talk(s|ing)?|speak(s|ing)?|say(s|ing)?|sing(s|ing)?)\b|talking (photo|picture|portrait|head|avatar) (from|of|out of)\b|(avatar|digital human|clone) (of|from) (me|my|a photo|one photo)/i, not: /talking[\s-]head (look|take|video|footage)|says nothing|said nothing|doesn't say|does not say/i, name: 'One photo made to talk', run: 'node scripts/local.mjs talk --still <face.png> --voice <voice.wav> --mouth x,y,w,h --project <folder> --who "<name>" --out <out.mp4> (your own graphics card and a lip model; the person\'s yes first). A drawing needs neither: node scripts/puppet.mjs rig <drawing.png> --out <folder>', guide: 'guides/local-ai.md, "Talking heads"' },
  { id: 'face-drive', re: /\b(my|your|own|a) (own )?face\b.{0,30}\b(control|drive|animate|move|puppet)|\b(control|drive|animate|puppet)\b.{0,40}\b(with|by|from|using) my (own )?face|face (capture|tracking|mocap|motion capture)|live link face/i, name: 'Your own face drives a character', run: 'node scripts/facecap.mjs read <recording> --mine yes --out performance.json, then puppet.mjs or host3d.mjs make --performance performance.json', guide: 'guides/local-ai.md, "Your own face drives a character"' },
  { id: 'presenter', re: /\b(put|place|lay|stand|overlay|cut)\b.{0,25}\b(me|myself|him|her|presenter|host|speaker)\b.{0,30}\b(over|on top of|in front of|beside|onto)\b|green[\s-]?screen (me|myself|him|her|the presenter|the host|footage)|presenter over/i, name: 'A filmed presenter over a film', run: 'node scripts/presenter.mjs over <presenter.mp4> --background <film> --place right --who "<name>" --project <folder> --out <out.mp4> (free, ffmpeg)', guide: 'guides/local-ai.md, "A presenter over a film"' },
  { id: 'talker', not: /\b(fight|fights|fighting|battle|costume)\b/i, re: /\bsplit\b.{0,30}\b(drawing|character|picture)\b.{0,20}\blayers\b|model sheet|\b(podcast|dialogue) (episode|script)\b|\bepisode\b.{0,30}\b(cartoon|podcast|hosts?)\b|\b(cartoon|animated) podcast\b|\b(logo|outline)\b.{0,30}\b(talk|talking|mascot|blob)\b|\btalking blob\b|\b(avatar|vtuber)\b.{0,30}\b(live|twitch|stream|webcam)\b|\b(webcam|my face)\b.{0,30}\b(avatar|vtuber)\b|talking (character|cartoon|puppet|animal|avatar|robot|mascot|host)|\b(drawing|sketch|doodle)s? (to |that )?(talk|speak)|\b(two|2) (cartoon |animated |drawn |3d )?(hosts|characters)\b|yukkuri|\bmascot\b|(character|cartoon|mascot|avatar|puppet)\b.{0,40}\b(talks?|talking|speaks?|speaking|says?|lip[\s-]?sync\w*)\b|\bhost (that|who|which) (talks?|speaks?)|lip[\s-]?sync|mouth (shapes?|movements?)|\b(3d|virtual) (host|presenter)|vtuber|\bvrm\b/i, unless: ['photo-talk', 'relip', 'face-drive'], name: 'A character that talks', run: 'node scripts/mouth.mjs make <voice.wav> --words <words.json> --out mouth.json, then puppet.mjs (drawn), host3d.mjs (3D) or mouth.mjs blender (your own Blender character)', guide: 'guides/talking-characters.md' },
];
export const methodsFor = q => { const hit = METHODS.filter(m => m.re.test(String(q)) && !(m.not && m.not.test(String(q)))), ids = hit.map(m => m.id); return hit.filter(m => !(m.unless || []).some(u => ids.includes(u))) };

// how close each route can get to a look, said plainly. A route that cannot reach the look fails however good the numbers are.
export const REACH = {
  tool: { '2d': ['medium', 'drawn styles drift between clips; lines and colours wobble'], '3d': ['high', 'cartoon 3D is what these models do best'], real: ['high', 'the only route to near-real people, skin and metal'] },
  remotion: { '2d': ['high', 'flat drawings, text, maps and stills moved exactly'], '3d': ['low', 'no 3D characters; only pre-rendered clips cut together'], real: ['low', 'edits real footage or AI clips, cannot make them'] },
  blender: { '2d': ['medium', 'grease pencil or inked toon shading, slow to set up'], '3d': ['high', 'real models, light and camera'], real: ['medium', 'near-real only with good models and textures and hours of rendering'] },
  unreal: { '2d': ['low', 'built for real-time 3D; 2D looks take work'], '3d': ['high', 'real-time worlds with film light, fast once built'], real: ['high', 'Lumen light and MetaHuman people: the free route closest to near-real'] },
  local: { '2d': ['medium', 'drawn styles drift between clips, as with any AI video; a LoRA of the style holds it'], '3d': ['high', 'cartoon 3D is what open video models do well'], real: ['medium', 'near-real clips at 480p to 720p on a home card; faces drift more than with the paid models'] },
  kit: { '2d': ['high', 'what the kit was made for'], '3d': ['medium', 'procedural shapes in three.js read as a toy; with free CC0 models, an HDRI sky and the Water example (guides/tools/threejs.md) an outdoor shot reads as real'], real: ['medium', 'near-real vehicles, creatures and landscapes from loaded models; cannot draw near-real people'] },
};
export const reach = (route, look) => REACH[route]?.[look] ? `Reaches a ${look} look: ${REACH[route][look][0].toUpperCase()} (${REACH[route][look][1]}).` : null;

function report({ look = 'any', connected = '', job = '' }) {
  const tools = connected.split(',').map(s => s.trim()).filter(Boolean).map(n => { const k = KNOWN.find(([re]) => re.test(n)); return { name: n, kind: k?.[1] || 'other', what: k?.[2] || 'see its own tools' } });
  const vid = tools.filter(t => t.kind === 'video'), vo = tools.filter(t => t.kind === 'voice');
  const G = gpu(), CD = comfyDirs(), B = blender(), U = unreal(), R = remotion(), br = !!findBrowser(), ff = ok('ffmpeg', ['-version']), voices = computerVoices();
  const out = ['WHAT YOU HAVE',
    `- Connected: ${tools.length ? tools.map(t => `${t.name} (${t.what})`).join(', ') : 'none'}`,
    `- On this computer: ${[br && 'a browser', ff && 'ffmpeg', G && `${G.name} (${(G.vram / 1024 ** 3).toFixed(0)} GB)`, CD.length && 'ComfyUI', R && 'Remotion (' + R + ')', B && 'Blender', U && 'Unreal Engine', voices.length && voices.length + ' computer voice' + (voices.length > 1 ? 's' : '')].filter(Boolean).join(', ') || 'nothing yet (run doctor.mjs)'}`, '', 'WAYS TO MAKE IT'];
  const ways = [];
  const ready = { local: !!(G && CD.length), tool: vid.length > 0, remotion: !!R, blender: !!B, unreal: !!U, kit: br && ff }; // what already works here wins a tie over what must be installed first
  const add = (id, name, fit, lines) => ways.push({ id, name, fit: fit + ({ high: 0.5, medium: 0.2 }[REACH[id]?.[look]?.[0]] || 0) + (ready[id] ? 0.3 : 0), lines: reach(id, look) ? [reach(id, look), ...lines] : lines });
  add('tool', vid.length ? `Connected tool: ${vid.map(t => t.name).join(' or ')}` : 'A connected AI tool (Higgsfield, Magnific, Kling and others)', look === 'real' ? 3 : look === 'any' ? 1 : 0, [
    vid.length ? 'Needs: nothing more; quote the credits and get a yes before each batch.' : 'Needs: connect one in Claude (Settings > Connectors), then come back. Nothing to install.',
    'Happens: you approve a still per shot, the tool animates each one into a clip, the clips are cut to the voice.',
    'Speed: minutes per clip, waiting on the service. Cost: credits for every clip and every redo.',
    'Best for: near-real or painted looks. Risk: faces and props drift between clips; check every frame.']);
  add('local', 'Local AI: open models on your graphics card (ComfyUI)', G ? (look === 'real' ? 2.5 : look === '3d' ? 2 : 1) : 0, [
    G ? `Needs: ${CD.length ? 'ComfyUI is here; open it and pick a model that fits' : 'ComfyUI (the free Desktop app from comfy.org) and one model that fits'} the ${(G.vram / 1024 ** 3).toFixed(0)} GB card: ${tier(G.vram / 1024 ** 3)}. Check: node scripts/local.mjs check.` : 'Needs: an NVIDIA card with 8 GB or more (or a Mac with Apple silicon), ComfyUI and a model of 5 to 30 GB. Without one, a rented GPU works the same way.',
    'Happens: the same as a connected tool (approve a still, animate it, cut to the voice), but every clip is made on this computer by an open model, run by local.mjs.',
    'Speed: minutes per clip on a strong card, much longer on an 8 GB one. Cost: free after the download; no credits, nothing uploaded.',
    'Best for: many tries and redos without paying per clip. Watch: the model\'s own licence (guides/local-ai.md, "Licences"), and the same face drift checks as any AI video.']);
  add('remotion', 'Local: Remotion', look === '2d' ? 3 : look === 'any' ? 2 : 1, [
    R ? 'Needs: already installed.' : 'Needs: Node 18 or newer, then `npm i remotion @remotion/cli` in the project (it fetches its own Chrome on the first render, a few hundred MB).',
    'Happens: the video is React code. Pictures, text, captions, charts and maps are laid out and moved frame by frame, timed to the voice.',
    'Speed: quick to change and quick to render (about real time to a few times slower on a laptop). Free.',
    'Best for: 2D motion graphics, captions, explainers built from stills and maps. Not for 3D characters.']);
  add('blender', 'Local: Blender', look === '3d' ? 3 : 1, [
    B ? 'Needs: already installed' + (tools.some(t => t.kind === 'local3d') ? ', and the Blender connector lets Claude drive it.' : '. Connect a Blender MCP so Claude can drive it, or Claude writes Python you run in Blender.') : 'Needs: Blender 4 or newer (free, about 400 MB from blender.org), a graphics card helps a lot, and a Blender MCP connector so Claude can drive it.',
    'Happens: real 3D sets, characters, lights and camera moves are built in Blender, rendered as frames, then cut to the voice.',
    'Speed: the slowest. Eevee takes seconds a frame, Cycles tens of seconds a frame: a 60 s Short can take hours. Free.',
    'Best for: 3D worlds, toon or inked 3D, anything the camera must fly through.']);
  add('unreal', 'Local: Unreal Engine', look === 'real' ? 2 : look === '3d' ? 1.5 : 0, [
    U ? 'Needs: already installed' + (tools.some(t => /unreal/i.test(t.name)) ? ', and the Unreal connector lets Claude drive it.' : '. Turn on Unreal MCP in the editor so Claude can drive it, or Claude writes Python you run in it.') : 'Needs: Unreal Engine 5 from the Epic Games Launcher (free under $1M a year; video pays no royalty), 50 to 100 GB of disk and a graphics card with 8 GB or more.',
    'Happens: the world is built and lit in real time, shots are laid out in Sequencer and rendered with Movie Render Queue, then cut to the voice.',
    'Speed: slow to set up, then seconds a frame or less. Free. Best for: near-real worlds and people (MetaHuman), big environments, many shots in one place.']);
  add('kit', 'Built in: the browser kit (kit.js, film.mjs)', look === '2d' ? 3 : look === 'any' ? 2 : 1, [
    br && ff ? 'Needs: nothing, it works here now.' : 'Needs: a browser and ffmpeg (run doctor.mjs).',
    'Happens: the style is drawn in code from its own plan: 2D drawings with kit.js, simple 3D with three.js in film.mjs.',
    'Speed: about 0.2 to 0.5 s a frame. Free. Best for: drawn-in-code styles (stick figure, blueprint, pixel, cutout, simple 3D cartoon).']);
  ways.sort((a, b) => b.fit - a.fit);
  ways.forEach((w, i) => out.push(`${String.fromCharCode(65 + i)}. ${w.name}${i === 0 ? '  (best fit for ' + (look === 'any' ? 'this' : 'a ' + look + ' look') + ')' : ''}`, ...w.lines.map(l => '   ' + l)));
  out.push('', 'Other free tools (Godot, Bevy in Rust, Motion Canvas, Revideo, Manim, Lottie, Rive, Babylon.js, PlayCanvas, O3DE, Filament, Gaussian splats, MediaPipe, FreeMoCap, Cascadeur, OpenToonz, Krita, Pencil2D, Synfig, LuxCoreRender, Mitsuba, Material Maker, Natron, DaVinci Resolve) and which is good for which: guides/engines.md');
  out.push('', 'THIS MACHINE', ...suggestLines({ look }).map(l => '- ' + l));
  if (job) { const { picks, held } = routeJob(job, machine()); if (picks.length || held.length) out.push('', `PICKED FOR "${job}"`, ...picks.map((p, i) => `${i ? (p.chain ? '  then' : '  or') : '- Picked'}: ${p.tool.name} (${p.why}; ${p.tool.licence}). Into the film: ${p.tool.into}. Install after the maker's yes: ${p.tool.install}. Guide: ${p.tool.guide}`), ...held.map(h => `- Held back: ${h.tool.name}: ${h.reason}`)) }
  out.push('', 'VOICE');
  out.push(vo.length ? `- Connected: ${vo.map(t => t.name).join(' or ')}: natural, costs credits.` : '- Connect a voice tool (Fish Audio, ElevenLabs) for a natural voice; costs credits.');
  out.push(voices.length ? `- Free and offline: the computer voice (${voices.slice(0, 3).join(', ')}). Sounds robotic; fine for a draft or timing. \`node scripts/ways.mjs --say script.txt vo.wav\`` : `- Free and offline: ${win ? 'Windows has System.Speech built in' : mac ? 'the Mac say command' : 'espeak-ng (apt-get install espeak-ng)'}; not found working here.`);
  out.push('- Your own voice: record on a phone in a quiet room. Free, and people trust it most.');
  const J = JOBS.filter(([n]) => !job || n.includes(job.toLowerCase()));
  out.push('', 'EVERY JOB: FREE IN CODE, OR PAID THROUGH A CONNECTED TOOL', ...J.map(([n, free, paid]) => { const have = tools.filter(t => paid.toLowerCase().includes(t.name.toLowerCase().split(' ')[0])).map(t => t.name); return `- ${n}: free: ${free}. Paid: ${have.length ? have.join(', ') + ' (connected)' : paid}.` }),
    'Free ways cost only tokens and your computer\'s time; the assistant installs and runs them. Paid ways cost credits: quote first.');
  const real = ways.filter(w => w.fit >= 2);
  out.push('', real.length > 1 ? `STILL OPEN (one question): which way, ${ways.map((w, i) => String.fromCharCode(65 + i)).join(', ')}? And which voice?` : `Going with ${ways[0].name} unless the user says otherwise.`);
  return out.join('\n');
}

if (process.argv[1] && ((a, b) => { try { return fs.realpathSync(path.resolve(a)) === fs.realpathSync(b) } catch { return path.resolve(a) === b } })(process.argv[1], fileURLToPath(import.meta.url))) {
  const a = args(process.argv.slice(2));
  if (a.say) { console.log('Wrote ' + say(a.say, a._[0] || 'vo.wav')) }
  else if (a.ask) { const M = methodsFor(a.ask); console.log(M.length ? M.map(m => `${m.name} [${m.id}]\n   Runs: ${m.run}\n   Guide: ${m.guide}`).join('\n') : 'No named method for that: use the routes in parts/routes.md.') }
  else console.log(report(a));
}
