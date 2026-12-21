# Changelog

## 3.132.0

- **Physics.** `guides/physics.md` says when to simulate a break or a fall and when to key it, which solver to use (Blender's own, or the free Physika as an optional extra), and how to make it look heavy. `bakecheck.mjs` reads a baked shot frame by frame and refuses pieces under the floor, moving before the hit, shot off, or never baked.
- **More tools by name.** `guides/tools/more-tools.md` lists about 140 more projects makers have sent, each with its use and licence. None is bundled, installed or tested.

## 3.131.0

- **Inked stop motion** adds a hand-inked courier, a two-pose [motion sample](docs/films/inked-stop-motion.mp4) and a guide to swapping drawings while the camera and effects glide.

## 3.130.0

- **Scale journeys.** `guides/scale.md` covers films that lay things side by side from small to huge (a grain of sand to a mountain, an asteroid to the universe): each thing beside the one before, an even zoom in log space, true-scale comparisons with a point and a magnifier when one is too small, units said in everyday terms, and music that grows with size. `scripts/ladder.mjs` plans the ladder from a list of names, sizes and sources (`plan`), refuses a missing source, a jump too wide to feel or two near-identical sizes (`check`), gives width and volume ratios (`compare`) and the frame widths for an even zoom (`zoom`). It plans any topic from your own list; `scale.mjs make` stays the maker of the cosmic film. Ideas from Size of Space (MIT), credited in CREDITS.md.

## 3.129.0

- **Card reel: a true story as photo cards** (`cardreel.mjs`, guides/card-reel.md). Lines and photos in; the video, cover and caption out. Rewritten for Odysseus from the photo-card reel engine the maker ran on a channel, keeping the rules that held up as checks that refuse: a face and a question on card 1, 25 to 35 s, 3 to 4 s a card, every card its own real photo in the top 60 % with a slow push-in, the payoff on its own card.
- Photos come from Wikimedia Commons, licence checked (CC0, public domain, CC BY, CC BY-SA only), each with its row in rights.md and its credit in the caption.
- The look is locked once with the maker's own words (`lock --yes`) after a free preview sheet, and every later reel from that template keeps it; no build before the lock, and at most two renders a reel (`--keep-picture` remakes only the sound, cover and caption).
- Cards start on the voice's own words (whisper.cpp through transcript.mjs, or a whisperX or plain word list), the rules are checked again on the real timing, and the spoken words show three at a time. The score is written in code by mood; the cut sounds are CC0 from the sound pack. Seven looks share one layout.
- project.json says `format: card-reel`, so the send check runs in its card-reel mode. `ways.mjs --ask` routes "card reel" requests to it.
- **The route checks its own hand-over** (CEO ruling R2): after qc, the delivery check and the build record, the build runs `framegate audit` and `framegate handover` on the finished file. It prints "For the maker: ... ready" only when they pass; otherwise it prints REFUSED with the reason.
- From the retired theme/cardreel (CEO ruling R3): a story reel takes `new --seconds N` and is held within 10 % of it instead of 25 to 35 s, and the build prints plain progress around the picture step ("Working on the pictures, about N minutes", then "done").
- **Tips and list reels as cards** (`cardreel.mjs new --points 5 --seconds 20`, guides/card-reel.md, "Tips and lists"): one card a point with its number large when there is no photo, a title on every card, the asked length within 10 %, the free computer voice read card by card and fitted to the length (pauses, then pace 0.85 to 1.2), with a word count to cut or add when it cannot fit. A line with a number, a study or "most people" needs a source, asked of the maker. The build runs qc, the delivery check (plays to the end, length, size, loudness) and writes the build record itself; anything failing prints REFUSED. `ways.mjs --ask` routes "5 tips", "3 mistakes" and "card style" requests to it (`listreel`). The mix now reaches -14 LUFS on speech-heavy reels (gain, limiter, measured again). A tips reel ships with title.txt, description.txt (with the removable credit line) and a caption listing its points, like light mode.

## 3.128.0

- **Free 3D model route** (model3d.mjs): a plain request ("a red coffee mug") gives a real-size model.glb built in code from 21 recipes (data/models.json), viewer.html (one file, drag to spin, opens on double-click and offline: three.js, the loader, OrbitControls and the model are inside it), turntable.mp4 and poster.png, then the 3D final check (model3d.mjs check). --from your.glb gives the same for a model you bring. A thing with no recipe is refused in one line.
- **Free picture route** (still.mjs): the subject rendered in a studio in the colours asked for ("a red mug on a blue background"), in any shape, then the picture finish check (still.mjs check: right size, not blank, subject whole and a fair size, not the style sample). parts/make.md now gives this finished picture when no image tool is connected.
- kit.mjs find routes 3D-model and picture requests to them.

## 3.127.0

- **The check map.** `data/media-map.csv` lists every kind of media against every step (1,326 rows, from the research chat), and `node tools/checkmap.mjs` checks it: every core row (Short, Reel, long form, ad, picture, 3D) covered, every route or check it names exists, ok means both a route and a check, and open rows never rise above `data/media-map-baseline.json` (418 open, 26 core). `ready` runs it: a new gap fails, and the commit that closes one lowers the cap with `--lower`. Picture and 3D packaging now name the thumbnail and text check; `--gaps` lists the 26 core rows left.

## 3.126.0

- **Chats load the Odysseus on main.** `node tools/plugin-current.mjs` fails when the installed plugin a chat loads (odysseus@odysseus in installed_plugins.json) is older than main and names the two commands that fix it; `--update` runs them. It found chats on 3.110.0 while main was 3.120.0.
- **Every copy, not only the plugin.** It also finds project copies (`.claude/skills/odysseus` in any folder above, under Downloads\Claude Skills, or in `ODYSSEUS_COPIES`), lists a junction once by its real folder, and warns when one is behind: a chat started there loads it, not the plugin. It never changes one by itself; `--copy <folder>` refreshes it from the installed plugin when its owner says yes. It found the film folder on 3.112.0.

## 3.125.0

- **A review is never overwritten.** A re-hand-in used to replace `watchdog/<stage>.md` with a blank sheet and wiped the watchdog's 17 notes. The old sheet now moves to `watchdog/old/<stage>-<time>.md` and the new one names it; a harness test checks that the notes survive a second review.

## 3.124.0

- **Master check: three gaps closed** (found by O4 on planted faults). A flash inside a fast shot is now a flash cut (a cut must stand far above the frames on each side, not count as a fast move); judder in a calm shot under captions is now measured (any second where something moves, a step big enough to see); a picture frozen on two flipping frames is now a still stretch, not a 0.1 s one. Each is a self-test that must fail, plus a fade-in end card and a natural ripple that must pass.

## 3.123.0

- **The look gate reads the library.** The watchdog accepted a Look slug only if it had a hyphen, so a valid one-word slug such as `cutaway` always failed ("promised style cutaway"), and an unknown hyphenated one passed. It now looks the slug up in `styles.json`. Harness test: one-word and hyphenated pass, an unknown slug fails.

## 3.122.0

- **The master spec: a Short and a long form as equals** (`master.mjs`, guides/master.md). Root cause of the jitter, dead scenes, sudden cuts and squashed sound in every Short-to-long conversion (Odyssey, Dune): the long form was derived from the Short (its camera stretched, its voice spliced, its parts stream-copied, each stem levelled alone) and its faults were waived. Now each cut has its own script, whole voice take and timeline, one render, one frame rate for the whole project, and loudness set once. `master.mjs check --cut short|long` fails a delivered file on a mixed or unsteady frame rate, frame or sound gaps, sound and picture of different lengths, loudness off -14 or squashed under 3 LU, flash cuts under 0.4 s, stutter, cadence judder, and still stretches (2.5 s Short, 4 s long). It reads no waiver. `longform.mjs --cut short --seconds 40` makes the Short from short.txt in the same project, and both cuts run it before "ready"; the first cut records the project's frame rate in master.json.
- **The route checks its own hand-over** (CEO ruling R2): after the sound is finished, the delivery check and the build record, `longform.mjs` (and `longform.mjs finish`) runs qc, `framegate audit` and `framegate handover` on the finished file. It prints "For the maker: ... ready" only when they pass; otherwise it prints REFUSED with the reason. On a 5-minute video the gate adds about 3 minutes.
- **Long form, one command** (`longform.mjs`, parts/routes.md "light mode, long form"). `longform.mjs plan --minutes 5` says first how many words to write and how long the making takes, from measured runs (timeline.mjs quick long when it has its own). The voice is fitted to the asked length before anything else is made: kept within 5 %, set 0.87 to 1.15 times faster or slower, or stopped with how many words to cut or add (the baseline 856-word script for 5 minutes now stops instead of making 6.5 minutes). Wide 16:9 for YouTube by default. The film is built by light mode with a progress line every five minutes; then the delivered file is measured (length within 10 % of the ask, plays to the end, size, loudness), its build record written, and the real minutes per step kept in times.json.

## 3.121.0

- **Never invent a date.** A post or delivery date is only ever the maker's: never set, assumed or defaulted. The planner agent no longer proposes one; with none, the intake asks once, "when do you want to post?", with "as soon as it's good" as the plain answer. `project.json` holds it as `{ date, said }` with the maker's own words (`project.mjs new --post <date> --said "...", or `project.mjs date <folder> --post <date>|soon --said "..."`); `new --post` without words is refused. A date with no words fails the plan stage as a gate, and the watchdog stops it at plan. `brief.mjs --schedule` plans back from the maker's date in hours and days; when the work does not fit it offers a smaller version (shorter, stills instead of full animation, one review round), never a later date. The 1st AD agent plans only back from the maker's date and gives an online video with no client, festival or cinema no film-style multi-week schedule. Impossible days (2027-02-30) are refused, never rolled over; `--said` must be words, not a flag value; brief.md's Post date must match the maker's date (`project.mjs date` rewrites both); `promote.mjs --plan` refuses to invent today as the post day; the watchdog tells "as soon as it's good" from "never asked". guides/plan.md and the examples no longer pick dates. The rule is in SKILL.md and parts/start.md.


## 3.120.0

- **Checks that pass the first time.** A retrospective of the reds that cost CI rounds is in LESSONS.md, each with what now catches it before the push. `tools/portable.mjs` (run by every `ready.mjs`) finds platform traps in seconds: optional ffmpeg filters used without asking, ffmpeg probed directly, paths from another computer split on one separator, Windows-only commands, and CRLF in committed files. `ODYSSEUS_FFMPEG_AS=mac` makes ffmpeg answer like Homebrew's (no drawtext, libass or zscale), through one shared `ffmpegHas()`; `ready.mjs --full` runs those self-tests again that way, and in CI one Linux job runs the whole harness that way, so the Mac road is checked even when no Mac runner is free. A Mac job cancelled alone is rerun once (`rerun-mac.yml`), and the offline second pass runs on one Linux job, not two. The harness retries a failed test once: passing the second time is FLAKY and still red unless `tools/flaky.json` lists it with a reason and an expiry; a test killed by the time limit says TIMEOUT and how long (limit 15 min, `HARNESS_TIMEOUT`). Browser calls have a time limit and Chrome no longer throttles hidden pages, which is what hung the ocean self-test. `ready.mjs --changed` runs only the self-tests of the changed scripts, also in Mac mode, for fast rounds. `export --subs` and `drawon` text now refuse plainly when ffmpeg lacks libass or drawtext. Commands whose paths have spaces ("E:\YouTube Channel\...") now run whole: `spawnargs.mjs` quotes each argument when Windows needs its shell, used by watch, rebuild, light and ready, and the trap scan stops `shell: true` with split arguments. watch's self-test no longer touches the maker's real job list. CLAUDE.md rule 3 has the routine.
- **A hang names itself.** On CI the harness prints each test's name before it runs, and a test that hits the time limit is not run a second time. The line-ending check asks git only about the folders CI checks out and never fetches (it had hung every CI job for 30 minutes); the new portable rule lazy-fetch flags such calls.
## 3.119.0

- **Grow the channel, the whole road after posting** (the grow theme: all 101 finds built, plus 2 moved from lipsync). Every tool is free and works without a key; paid engines are opt-in plug-ins that show their price first, and nothing posts, sends or signs in.
- **Is anyone looking?** `demand.mjs`: YouTube search completions and Wikipedia readers against a year ago say ASKED, NICHE or QUIET, rising or falling, and the busiest recent day (guides/idea.md, Demand).
- **Listen** (`listen.mjs`, `guides/listen.md`): search a topic across Reddit, Hacker News, YouTube (through scroll.mjs), Bluesky and Bilibili; what is rising today across Wikipedia, Google Trends and Hacker News; new repos on a topic; mentions of the maker's name; imports from Douyin, Xiaohongshu, Bilibili and Telegram exports into the niche CSV.
- **Carousels and image posts** (`carousel.mjs`, `guides/carousel.md`): slides from a script or cut from the finished video at each platform's size and count, CJK wrapping, long stitched images, a year-in-review set, a size check.
- **Your own numbers** (`stats.mjs`, `guides/stats.md`): private YouTube Analytics, Instagram insights and GA4 into the measure CSV, every missing number said so; public counts for any channel; CSV cells never run as spreadsheet formulas.
- **Guarded uploads** (`upload.mjs`): a private YouTube draft only after a bare --yes, never public, unlisted only with --unlisted; metadata updates show a diff and keep an undo log that is never written over; a posting queue that reminds and never posts; DM replies drafted to a file, never sent. Reviewed three times.
- **One video, many places** (`repurpose.mjs`, `geo.mjs`, `guides/repurpose.md`): a sourced blog post with FAQ and VideoObject data, a newsletter issue, a Telegram post, web keyword research; an AI-search audit of a site with a score, an llms.txt draft, and a check of whether AI answers mention the maker.
- **A research wiki with sources** (`wiki.mjs`, `guides/wiki.md`): gather free sources and papers (OpenAlex, CrossRef), add pages, PDFs and books, ask questions answered with the exact passage and its page, verse or section, see when a page changed, import Zotero.
- **Papers checked** (`sources.mjs`): a DOI that does not exist is refused, a real one shows its title and year beside the claim; --papers searches "Author, Title, Year" cells (guides/research.md, Papers).
- **When the channel turned** (`measure.mjs --turns`): the weeks views rose or fell against the four before, with the videos published just before each turn.
- **Chinese platforms** (`publish.mjs`): Douyin, Xiaohongshu, Bilibili, Kuaishou and WeChat Channels checklists, limits and the AI declaration on every one.
- **Channel branding** (`channelkit.mjs`, `guides/channelkit.md`): name ideas, a code-drawn brand mark or your own logo (traced to SVG with potrace when present), fanned out to every platform's avatar and banner size inside the safe areas, with a contact sheet and a check. Handles are never checked or claimed online.
- **Upkeep of the skill itself** (`upkeep.mjs`, `guides/upkeep.md`): lint for dead links and contradictions, context cost of installed skills, leaked secrets masked, a prompt-injection regression set, a planted-fault benchmark, big CSV queries, cited GitHub code search, a release dry run.
- **Extras** (`guides/extras.md`): GPS tracks to route films (`gpx.mjs`), seamless planet textures (`planettex.mjs`), a layered mascot with its sheet (`mascot.mjs`), a stills index by prompt (`stills.mjs`), metadata scrub that keeps AI labels (`scrub.mjs`), frame-cited answers checked against the video (`framecite.mjs`).

## 3.118.0

- **Ads for clients, end to end** (`guides/ads.md`, the whole ads theme: 102 finds). `ads.mjs brand` reads the client's brand (colours, fonts, logo) off one public page the maker names, never behind a sign-in, as a draft for `brand.mjs approve`. `ads.mjs catalog` makes one ad folder per row of a stock list (every car on a dealer's lot), the price and numbers as edit text, never drawn. `ads.mjs variants` refuses a variant that changes more than one thing. `ads.mjs library` gives Meta's public Ad Library link and a research sheet. `ads.mjs bracket` and `score` judge hooks in both orders, a flip counting as a tie. `ads.mjs swap` refuses a real person's face or voice without their yes in rights.md, read by the same strict reader as the LoRA, face, voice and lipsync gates (`readAnswer` in `lora.mjs`): a pending, doubtful, undated or run-out yes is a no, and the refusal says which. The row must also name ads and not narrow the yes to something else; a voice-only yes clears a voice, never a face. `ads.mjs brand` looks the name up and checks every redirect hop before asking for it, so a private address in any form (IPv6, carrier NAT, a public name pointing inside) is never read. A file the maker may have filled (a bracket, variants, a campaign plan, a listing, shots) is never written over.
- **The buyer before the copy** (`ads.mjs buyer`): a sheet of who buys, their own words each with where it was read, pains, objections and the awareness stage (unaware, problem, solution, product, most); `buyer --check` refuses a sheet with no stage or fewer than three sourced quotes and says what the first seconds must do for that stage.
- **SKILL.md:** the "A character that talks" row (`guides/talking-characters.md`) is back; an earlier merge on main had left conflict markers around it, and the row fell out.
- **The paid side, read and planned, never run** (`adspend.mjs`): `audit` reads a Meta, Google or TikTok Ads export and says what to cut, what is tired and what to keep; `compare` says whether a variant really won or how many more views it needs; `plan` writes a dry-run campaign with the daily cap. It has no network code at all; a connector that can act on an account is opt-in, a yes per action.
- **Around the ad** (`adsets.mjs`): a shop listing's picture set and a main-picture check (white edge, 85% fill, size), a carousel cut from a script in the brand colours, and which App Store or Google Play slot a screenshot or preview fits.

## 3.117.0

- **Openverse sounds** (`stock.mjs`, source `openverse`; `sounddesign.mjs find`): millions of openly licensed sounds searched free, a preview saved and the licence and credit line written to the rights file. A whip, spiral, grid, glitch, film burn, light leak, page turn, cursor or zoom-through transition gets a sound cue of its own, a little before the cut; a cue already bound to the maker's library keeps its file (`guides/editing.md`).
- **Movement rules for every action** (`guides/motion-cycles.md`, `cycles.mjs`): walk, run, jump, fall, fight, climb, talk and the rest, with frame counts, the poses that sell each one and a check.
- **Style nicknames** (`names.json`): the names people use for a look ("german expressionism", "gothic toon", "surreal spooky") find the right style.
- **Particles in code films** (`vendor/proton`, MIT): sparks, smoke, fire, snow and confetti that give the same frame for the same t, played in order or after a cold seek (`guides/code-film.md`, "Particles").
- **Character sheets** (`cast.mjs`, `guides/characters.md`): three panels (close-up, front, back) on flat mid-grey, a face sheet for main characters, expressions only when needed, place sheets for locations (`L<n>`), and a sheet drawn on white refused.
- **Camera fields in every picture prompt** (`plan.js` `cameraLine`, `find.mjs`): lens, light, film stock, digital or film and the aspect ratio, fitted to the style (a photo, a render or a drawn medium). `make.mjs --lint --still` refuses a still prompt without them.
- **Set a code project up once** (`guides/code-film.md`; `advise.mjs`): Anthropic's read-only claude-code-setup plugin (Apache-2.0) suggests the hooks, skills, MCP servers, subagents and commands for a new code film, game or site; the maker picks, nothing changes without a yes.
- **From four code-film studios** (`guides/code-film.md`, all MIT): every-frame-is-code's `studio.js` bundled (blur by speed that never crosses a cut, a drawn chart checked against its numbers); scenes where only the camera moves, per-scene loudness and a moving opening (cinecode); one voice take per section split at the pauses and a narration lint (cinematic-skill); one render at a time, cut hand-offs written before agents start, handles and shot-relative cues, and a stills exposure check (escapement).
- **Fix: `render.mjs --parts` no longer stitches stale pieces.** The parts folder is stamped with the page, the files beside it and the settings; when any changes, old pieces move to `old-<stamp>/` and are made again (idea from cinecode).

## 3.116.0

- **Fix raw footage in one call.** New `clipfix.mjs`: `steady` (hand shake), `deinterlace`, `denoise`, `straighten --deg` (zoomed to hide the corners), `bars` (finds and crops black bars), `blur --box x,y,w,h --from --to` (a face or plate for a span), `proxy` (never larger than the source) and `reverse`. Each writes a new file and leaves the source alone. Routed by `ways.mjs --ask` ("stabilise my shaky footage", "blur out the number plate"); guide section "Fix raw footage" in `guides/tools/ffmpeg.md`. Only the jobs kajisho5/ffmpeg-skill (MIT, ideas only) had that Odysseus did not; its cuts, joins, captions, loudness, sync and exports were already covered.

## 3.115.0

- **A floor plan as a 3D house, walked through** (`room.mjs`, ideas from laanlabs/openPlan3D and viettranx/3dviz-pro-max, both MIT, our own code). A `plan.json` in metres becomes walls with thickness, doors and windows cut into them, floors, ceilings, simple furniture and plain light, filmed four ways: an eye-height walk that visits each room once with straight verticals, a dollhouse orbit with capped cut walls, a top view and a level corner shot. `room.mjs check` finds walls that miss or cross, openings that do not fit, a door that swings into the furniture and a walk through a wall, each with the fix; `room.mjs plan` writes a labelled 2D plan as SVG; `--interactive yes` adds a page to drag the walls and save the plan. `room.mjs example` starts from a furnished two-bedroom flat.
- **Camera and shadow helpers for any three.js film** (`rig3d.mjs`): a camera path sampled by distance so it keeps one speed, a walk that eases in and out, a sun shadow box fitted round everything the shot will see (no shadows popping or crawling), and the three-quarter rest view. **`guides/3d-recipes.md`** gathers twenty short recipes (camera, light and shadow, plans and sets, materials, checks before render).
- **Machine cutaways** (`cutaway.mjs`, `guides/cutaway.md`, ideas from wheresryan22/anatomy, MIT). Isometric technical drawings of real machines that assemble, open their casing and explode, with labels on leader lines timed to cues and flow arrows for air, fuel, current or blood, shaded and inked in code. Three ready machines (jet engine, phone, heart pump) or your own JSON spec; 16:9 and 9:16 lay the labels out differently. `cutaway.mjs check` walks the film and fails on parts off the frame, labels overlapping or leaving it, crossing leaders, a label pointing at something hidden, and a machine too small for the frame; `make` also writes `poster.svg`.
- **Volumetric clouds and real skies** (`clouds.mjs`, `guides/clouds.md`, ideas from lovisdotio/cloud-lab, MIT, and Schneider's Horizon Zero Dawn clouds). Raymarched clouds over a curved earth under a scattered sky, in raw WebGL 2: cumulus, stratus, storm, sunset, overcast or clear, held still, drifting, flown through or as a sky timelapse with the sun moving. `--weather` takes a day saved by `weather.mjs --json` and sets the cover, wind, kind of sky and the true sun for that place and hour. `--alpha` writes cloud-only and matte pages and the ffmpeg line for a ProRes 4444 layer to lay over another film. Seekable and seeded: no clock, no history.
- **A look check for three.js films** (`worldcheck.mjs`, `guides/three-quality.md`, from StarKnightt/world-taste, MIT). Opens any film page, draws fixed times from the film's own camera and from cameras circling the subject, and gives a sheet and a plain verdict: FAIL for page errors, blank frames, a `draw(t)` that is not repeatable and blinking pixels; LOOK for flat light, crushed blacks, clipped whites, banding, an empty frame, no depth, one colour everywhere, oversaturation and objects floating over the ground. `--preset` compares with one of world-taste's 20 measured art directions (`worldcheck.mjs presets` gives their three.js numbers), `--refs` with reference photos. `threehook.mjs` finds the renderer and scenes inside any page, iframes too.
- **An optional path traced pass** (`pathtrace.mjs`, three-gpu-pathtracer 0.0.23 and three-mesh-bvh 0.8.3, MIT, bundled in `vendor/pathtrace`). `wrap` writes a copy of a film page whose every frame is path traced on the film's own scene and camera (bounced light, soft shadows, glass and reflections) with fixed noise per frame, so the film does not crawl; `compare` draws one time both ways with the time each took. Slow on purpose; standard and physical materials only.
- **The kit and the router know them.** `kit.mjs find` and `ways.mjs --ask` send "floor plan to 3D", "house tour walk-through", "exploded view of an engine", "flying through clouds", "sky timelapse", "check my 3D film looks right" and "path traced render" to the new tools, and leave "cloud storage", "a cutaway shot in my interview" and "path tracing in Blender" alone. `ways.mjs` methods can now carry `not` (words that rule the method out; the path tracer uses it). `methodsFor` also reads `unless` (a method drops out when another named method matched too), the same rule the lipsync branch brings with its talking-character method; no method on this branch sets `unless` yet.
- **Fixed after review:** the room page opens from a skill folder with an apostrophe in its path; the walk turns to the open side instead of filming a wall up close, and no longer doubles back through a room's middle; `rig3d.mjs` rounds a path's corners inside the corner (the old curve swung up to 22 cm outside a right angle); plans with walls, doors, windows, rooms or furniture that are not lists, or a wall with no "to", are refused in plain words; `--size` stops at 7680 in room and cutaway. The assembled phone no longer shows its display through the cover glass: thin layers stacked on each other are painted whole, far one first. A cutaway spec's "seconds" (and each step's "at" and "dur") must be a number up to 600. `clouds.mjs --weather` reads text numbers, checks every range, skips junk rows and refuses a file with no clock times or a bad date. Sunset and cumulus skies: shaded sides take the sky's light (mauve-grey at dusk, not brown), more light scattered inside the cloud, ozone keeps the dusk zenith blue, heaps of mixed sizes, no lone specks. `worldcheck.mjs` no longer calls a room's floors over a big ground z-fighting (the gap allowed scales with the smaller face, and the faces must really share a point), and a pan carrying edges and thin bars across the frame is no longer counted as blinking (the camera's own shift is taken out first). `pathtrace.mjs wrap` reads the film's size and frame rate, prints the FILM_GPU line for PowerShell and cmd on Windows, and refuses pages that are not films. The self-tests of these tools fail, not skip, when a browser is there and a page will not open.
- Not yet tried for real: full-length mp4 renders of cutaway and room, a real weather download into clouds, path tracing on films other than heart, worldcheck on 9:16 and 4K, macOS/Linux by hand.

## 3.114.0

- **Hand any cut to a real editor (the editors theme, all 112 finds).** `handoff.mjs --format mlt` writes a Shotcut timeline (shots on V1, the mix on A1, full paths); `--format opencut` gives OpenCut a numbered media folder and `cut.txt`. New guide `guides/tools/editors.md`: which editor and how the cut gets there, CapCut drafts through capcut-cli (download and uploads only with the maker's yes), Resolve live control, Premiere, After Effects, Photoshop, Illustrator, Photopea and Final Cut as optional plug-ins with guards, free still editors, notes, agent traces, and one-line routes for the finds that belong to other stages. Reframing, punch-ins and angles point at `multicam.mjs`; notes pinned to frames at `notes.mjs`. Ideas from OpenCut (MIT), shotcut-mcp, capcut-cli and many others, credited in the guide.
- **Trim and join without losing quality.** `lossless.mjs trim` copies instead of re-encoding; a cut that is not on a keyframe is said plainly, with the keyframes either side (`--snap after` for the later one); `join` refuses clips that differ and names the difference; keyframes count from the file's own start time, so camcorder .ts and .mts files cut where asked. Ideas from mifi/lossless-cut (GPL-2.0, our own code).
- **A vlog from raw clips with no script.** `footage.mjs vlog <folder> --seconds 45` takes the steadiest, sharpest seconds of each logged clip in shooting order and leaves the weakest out to fit, with `--edl`. Idea from znyupup/ai-video-editing-skill (MIT).
- Four new routes in `ways.mjs --ask` (Shotcut, CapCut, the maker's own app, vlog) that leave everyday phrases alone. The harness counts coverage rows from the file instead of a fixed number.

## 3.113.0

- **Characters that talk** (45 finds from the gap report). New guide `guides/talking-characters.md`: pick the face, then one road from the voice to the film. Ask in plain words ("make my cartoon character talk") and `ways.mjs --ask` or `kit.mjs find` names the tool.
  - **`mouth.mjs`:** mouth shapes, loudness and word times from any voice, free and offline, with Rhubarb when it is installed and without it when it is not. `blender` writes the mouth and blink keys for a character's shape keys. `sounds` lists every sound with its time. On two English computer voices it was right 84% of the time with word times and 62% from the sound alone, less on new texts (`tools/mouth-accuracy.mjs` measures it); no other language has been measured.
  - **`puppet.mjs`:** a drawn character that talks. Five original characters in five looks, your own layers, or one flat drawing (`split` cuts it into moving parts, `rig --eyes` turns an outline into a mascot); two hosts in conversation, or two heads with captions; `episode` makes a two-host film from a written dialogue; `sheet` draws a model sheet; a cue timeline for acting by hand; a see-through export to lay over a film.
  - **`host3d.mjs`:** a 3D host. Four original characters (two soft, two blocky), or your own VRM or GLB, with gestures that stay in frame. `talk` films two hosts with cuts to the speaker; `live` is a host for streams, driven by the microphone or a face tracker. `inspect` reads the licence inside a model; `blender` writes a Rigify rig for a VRM.
  - **`local.mjs relip`:** new words on the mouth of an existing clip. Only the mouth changes, and the rest of the picture is measured.
  - **`presenter.mjs`:** a library of a presenter's clips, a presenter placed over a film, and a sign-language window that follows broadcast guidance. Machine-made signing is refused as final without a Deaf signer's approval.
  - **`facecap.mjs`:** a recorded face (Live Link Face, MediaPipe, OpenSeeFace, VMC) drives a character.
- **Changed: `local.mjs talk` now asks whose face it is.** It needs `--project` and `--who`, with that person's consent on the rights sheet ("invented" for a made-up one). `run`, `batch`, `sweep` and any graph that drives a face from a picture and a sound ask too, and they also ask whose voice it is (`--voice-of`). Only a plain yes, or one with a date, counts; a yes that names only the face or a photo does not cover the voice, and an end date that has passed is a no.
- Not yet tried for real: a lip model, a filmed signer, a phone face recording, live mode with a real tracker, OBS or a microphone, macOS and Linux by hand.

## 3.112.0

- **Hint text you can read.** The grey hint in the site's search and form boxes (`tools/site.css`, `docs/site.css`) was too faint on the cream page; it is now #6f5d49, above the 4.5:1 reading minimum. The search box hint on the Megamind graph page now has its own lighter grey instead of the browser's default, which was too faint on the black field.

## 3.111.0

- **Real motion blur for code films.** `render.mjs --blur N` draws each frame N times across the shutter and blends them (`--shutter`, degrees, 180 by default, at most 360), the way a film camera smears fast motion. A block at 600 px/s measures about 95 px wide at 180° and 111 px at 360°, against 80 px sharp. `--blur` with `--hold` is refused (a held drawing has no motion), and `estimate.mjs --blur N` multiplies the time per frame. Ideas from ft-motion, flowith-agents-film and html-explainer.
- **A ping when a long render ends.** `watch.mjs --ping <address>` (or `ODYSSEUS_PING`) posts one line (finished, not started, or stopped, with the time it took) to an ntfy-style address. Only http and https; a failed ping is logged and never changes the job's result. Idea from ntfy-me-mcp.

## 3.110.0

- **The advisor no longer offers Real-ESRGAN to speed up renders** (it was tried and rejected: slower than rendering, painted faces waxy); it is offered for enlarging a small picture, as `guides/clean.md` already said.
- **Cut-outs in one command** (`cutout.mjs`): rembg with the model picked for a person, a drawing or a thing, a check sheet on dark and light, and a fail when the edge keeps the old background's colour.
- **EffectCraft, driven by the agent** (`guides/tools/effectcraft.md`): its MCP and CLI, ids over names, keys in film time, the render queue read back; the advisor notices it once installed.
- **taste-skill** in the advisor for a film's or channel's website (installed, not bundled: it is 36 MB); `toolbox.mjs pick` hands page work to it once it is here.
- **Reverse-engineer any video, shot by shot** (`rea.mjs`, asked for by the maker). The bundled rea-video (JuneYaooo, Apache-2.0) says how each shot was made (live action, film footage, AI video, avatar, 3D, 2D, stop-motion, code or template, screen capture, a still with pan and zoom, a held frame), AI edits on live action, the caption timeline with its style, stickers, voice, music and each sound effect with what it lands on, the key frames and a remake route per shot, in its VIDEO.md package. Works on a file or a link. The agent looks at the least certain shots for free (`rea.mjs look`, `merge`); its paid routes stay off. Used first by the remake route and the Lab.
- **Three ideas from raea** (shinyobjectz/raea, FSL licence: ideas only, nothing copied).
  - **The frame check** (`purecheck.mjs`): plays a code film in order, then jumps cold to the same frames, and fails when one differs. A page that keeps state between frames breaks when a render restarts in pieces.
  - **Story logic marks** in `script.mjs --check --story`: nobody acts on what they cannot know yet (`[LEARNS]`/`[USES]`), no claim before its proof (`[CLAIM]`/`[PROOF]`), the cause comes before its effect (`[EVENT]`/`[BECAUSE]`), and every beat changes something (`[TURN]`). Each runs only when the script uses its marks.
  - **raea as an optional engine** (`guides/tools/raea.md`, `guides/engines.md`): when to pick it, its licence, and that Windows and Linux builds are still rough. Never installed by Odysseus.

## 3.109.0

- **A skill made for the job, found and vetted** (ideas from vercel-labs/skills find-skills, MIT). `toolbox.mjs find "<the job>"` searches the open skills directory (skills.sh) when nothing installed fits, checks each result against its real GitHub repo (stars, licence, last change, a fork or a re-published copy, the never-use list), marks the ones already installed, and names the best with its `vet` and install commands. Nothing is installed without vet and the maker's yes; only the job's words leave the machine.
- **`see.mjs`: watch a video for free** (ideas from bradautomates/claude-video, MIT, written fresh). Captions first, whisper.cpp only when there are none; frames at every cut plus even fill within a budget (`--detail transcript|light|balanced|full`, `--max`), near-identical frames dropped, `--from`/`--to` and `--at`; frames and words on one page, `see.md`.
- **AI UGC ads** (`guides/ugc.md`): rules first (facts only, show don't testify, never copy a real person, label AI, price first), then the script, person, face and product sheets, base clip, formats, voice, phone look, transcript checks and one ad into ten.
- **Journal story Shorts look** in `guides/style-kits.md`: six beats, frame positions, palette, Kokoro voice mix, loudness and export.
- **Cowboy shot** named in `guides/camera.md` (the MFS row).

## 3.108.0

- **A finished film in another language, free, on the maker's own machine** (the dub theme: 29 finds, ideas only, no code taken). New `scripts/dub.mjs` and `guides/dub.md`. Until now Odysseus stopped at subtitles or handed the lines to a paid voice tool.
  - **`voice`** says each translated line with any local voice model (`ODYSSEUS_VOICE_CMD`) or the computer's own voice for that language, and writes a review page with every take. Only changed lines are voiced again; `--only` and `--takes` redo one line, `pick` goes back to an earlier take.
  - **Several speakers, and copied voices**, from one `voices.json`. A voice is never copied from a sample without that person's yes on file.
  - **`join`** fits each line to the original's time (it may use the pause after it, 15% faster at most, never cut off), lays it over the film's own music and effects, and puts it on the film at -14 LUFS without touching the picture. The bed is the maker's own mix, or the film with its old voice lifted out by Demucs, or the original kept quietly underneath. `--keep yes` keeps the original sound as a second track.
  - **`cover`** hides burned-in captions only while they are there, from an `ocr.mjs` reading, so the new language's captions can take their place.
  - **`batch`** runs a list of films and languages; one bad row does not stop the rest.
- **`ocr.mjs --overlap` fixed.** Run on real clips for the first time, the check added in 3.93.0 never caught two labels colliding, and it could refuse tight line spacing that was fine. Colliding words come back garbled or missing, not as overlapping boxes, so it now looks for a line that stops reading when another meets it.
- **`ocr.mjs` no longer refuses good words read without their space** ("bronzearrives"), and checks a saved reading again without the model.
- **Fixed on macOS:** `dub.mjs` did nothing when its folder was reached through a link (the Mac temp folder); it now compares real paths, like the other scripts.

## 3.107.0

- **The voice-splice check reads every fitting plan.** `voicecheck.mjs` only knew pieces stretched with `atempo`, so a voice fitted with `rubberband` (cleaner on speech) or one whose lines play at their natural speed, with no stretch at all, made it stop with "no pieces found" and the delivery gate could not pass. It now reads each piece's speed from `atempo=` or `rubberband=tempo=`, and takes 1.0 when there is none. Found on Ramayana Part 1, 2026-12-11: the maker heard the voice as distorted after many edits, so it was re-voiced with a fresh Fish take, and 17 of its 23 lines now play unstretched.

## 3.106.0

- **The whole film crew, and someone to oversee it** (asked for by the maker).
  - **The ghost director**, the 29th agent: fresh eyes when the director has lost track. A stage sent back twice goes to it before anyone tries again; it writes what drifted, what stays and at most five orders, and the stage cannot be handed in until it has. Failing after that, the maker decides. The maker can call it at any time (`oversee.mjs call`).
  - **Executive, line and co-producer** report on the whole job with every `agents.mjs go`: stages that will not hold, money against the cap, open notes and waiting reviews (`oversee.mjs`).
  - **Every credit on a crew list is a role**: 27 added, from the unit production manager and key grip to the ADR mixer, VFX producer, publicist and sales agent. A check fails if one goes missing. Set-only jobs stay off films that are not shot.
  - **Two new heads:** the showrunner (on a series) and the safety officer (on a shoot: safety coordinator, set medic, intimacy coordinator), who answers to no schedule.
- **Load balancing** (`load.mjs`). A guide over 3,000 words is given as a map of its sections, so an agent opens the ones its film needs: the first stage now reads 678 words, not 4,320. A check fails when one agent is given too much to read or fill in.
- **What six installed skills had that Odysseus lacked:**
  - `cutjoin.mjs` makes the cuts `tighten.mjs` lists, with no click and no lost length (from ghost-editor).
  - 109 recorded sound effects, all CC0, in `vendor/sound-effects`; `sounddesign.mjs bind` finds each cue's file (from motion-graphics).
  - `soundcheck.mjs --effects` measures each effect against the voice; `beats.mjs fit` slides the music to fixed cuts.
  - `pageshots.mjs` and "A film from a real page": a product film from the real web page, plus twelve interface shots (from video-shotcraft).
  - `textfit.mjs` refuses words that leave before they can be read or are cut off (from motionforge).
  - `adcheck.mjs` checks a playable ad for seven ad networks; game feel in numbers; a balance test (from openmotion-game).
  - animation-styles: checked, all 39 looks were already here.
- **Fixed:** a game whose page threw an error could still be marked BUILT; `play.mjs test` now marks it BROKEN, and tries every game at phone size. `sound.md` said effects are as loud as the voice while two other guides said under it; all now say under.

## 3.105.0

- **Code-made scenes and interactive videos from a plain request** (29 open-source repos sent by the maker, each bundled in `vendor/` with its licence, a `SOURCE.md` and a pinned commit). New guide `guides/scenes.md`.
  - **The kit.** `scripts/kit.mjs` with `data/kit.json` (53 scenes) answers plain requests.
    - `find` ranks the scenes that fit, and returns nothing for requests none fits.
    - `make` runs a scene with sensible defaults.
    - `interactive` writes a player page: play, scrub, loop, speed and live sliders. `--export yes` makes one file that opens by double-click; `--serve yes` opens it on a local address.
    - `check` keeps every command and flag in step with the real tools.
    - The tool advisor now lists matching scenes for a problem.
  - **One page contract for every scene:** `window.film = { seconds, ready, draw(t), params, set() }`. Frames are deterministic and seekable, with 3 to 6 live settings.
  - **Earth and sky:**
    - `planet.mjs`: six kinds of turning planet.
    - `earthdata.mjs`: live feeds and data on a globe or chart, with a source file beside every fetch.
    - `sun.mjs`: NREL SPA sun position, shadows and light for Blender and three.js.
    - `glacier.mjs`: a live glacier model.
    - `terrain.mjs rivers`: landscape erosion.
    - `terrainviewer.mjs`: a live terrain as tile, fly-over or planet.
    - `osm.mjs voxel` and `flyover`: a real place in voxels, with coast and trees.
    - `ocean.mjs`: seas at any hour, a storm, under the water.
  - **Maps and history:**
    - `route.mjs`: sea journeys on real shipping lanes, with a finer coast for regional trips and labels that never collide.
    - `battle.mjs`: a battle on real terrain.
    - `scale.mjs`: the size of 79 objects, from moons to black holes.
    - `kingdom.mjs`: a medieval realm living out its history.
  - **Life and motion:**
    - `flock.mjs`: starlings, birds, fish, insects, crowds and particle life.
    - `tidepool.mjs`: evolving creatures.
    - `scene.mjs`: any interactive three.js page filmed frame-exact; the koi pond is bundled.
    - `airliner.mjs`: an A380 at the gate, taking off, or in cutaway.
    - `heart.mjs`: a beating heart under a scanner, with its sound. The model is CC BY 4.0, by neshallads, and is credited on every make.
    - `yarn.mjs`: a knitted island knitting itself.
  - **Science explainers:**
    - `llmatlas.mjs`: how an LLM works.
    - `losslands.mjs`: optimisers on nine cited loss surfaces.
    - `mie.mjs`: Mie scattering and the moon's colour. It matches PyMieScatt and uses the official CIE tables.
  - **Looks and sound:**
    - `ascii.mjs`: ASCII portraits and a black-hole lens.
    - `blinkreveal.mjs`: a photon-by-photon reveal.
    - `typewriter.mjs`: a title typed on camera with key sounds.
    - `audioviz.mjs`: a visualiser on the song's beats.
    - `foley.mjs`: interface sounds.
  - **The installed plugin leaves out files over 256 KiB.** Every new tool then works or says in one line what is missing and how to get it; `tools/installed-copy.mjs` checks this.

## 3.104.0

- **Finishing jobs** (the clean theme of the gap report, all 26 finds). New guide `guides/clean.md`:
  - `fit.mjs smooth` uses **RIFE** (rife-ncnn-vulkan, free, MIT, no Python) for made-up in-between frames when it is installed, with `--model rife-anime` for drawn clips, and ffmpeg's own interpolation otherwise; `--engine rife` without it says where to get it. Smooth frames stay off unless a reason is given.
  - `scripts/shopcheck.mjs`: a main product photo checked for a shop (pure white background, how much of the frame the product fills, size, shape), one plain line per fault. Etsy's and Shopify's rules are from their help pages; Amazon's are marked unconfirmed (its page needs a seller login).
  - `scripts/bgloop.mjs`: five looping shader backgrounds (aura, silk, chrome, grain, flow) in the style's colours, the first frame equal to the last; and tile patterns grown from one small sample (wave function collapse), seamless with `--wrap yes`.
  - The guide also covers upscaling drawn styles (Real-CUGAN, Anime4K), restoring old photos (FaithDiff, labelled as restored), cutting out without Python (bg0 in the browser), steady video mattes, VBench scores, making AI pictures on a Mac (mlx-gen) or on a free borrowed GPU (Colab), and After Effects through its MCP connector.
  - The tool advisor knows RIFE, the drawn-style upscalers, FaithDiff, mlx-gen and the After Effects connector; Real-ESRGAN now answers slow renders only, not slow motion.

## 3.103.0

- **The setup check no longer calls a slow browser missing.** On a cold machine (GitHub's Windows test machines twice this week, a slow laptop the same) Chrome's very first start can take longer than its 20-second answer limit. `doctor.mjs` now tries once more when the browser did not answer or start, says so in one line, and only then reports it missing. Its temporary page is always cleaned up, even when the browser fails.

## 3.102.0

- **Other people's best skills now run inside Odysseus.** Six free skills are bundled in `vendor/`, each as it is upstream, with its licence, its NOTICE where it has one and a `SOURCE.md` naming the commit; nothing to install. Each passed `toolbox.mjs vet` with no high risk.
  - anidoodle (hand-drawn films as code), papercraft (pop-up paper worlds), Hallmark (new pages that look designed), unslop (AI-looking pages and screens redesigned pass by pass), make-the-film (the working loop for films written as code), and the prompts, template and rubric of mg-styles-15 (fifteen motion-design styles; its demo videos stay upstream).
  - The tool advisor (`advise.mjs --problem`) counts them as here and names the bundled one first: "Inside Odysseus for this, nothing to install". SKILL.md lists them.
- **Excalidraw.** `diagram.mjs excalidraw` writes a diagram as an Excalidraw file to change by hand at excalidraw.com, then `drawon.mjs` draws it on screen; `--hand yes` gives any diagram a sketched look. The flat look is unchanged byte for byte.
- **make-the-film's working loop** in `guides/code-film.md`: a subject where things happen, the film in two sentences, the biggest doubt tested first, a workprint with sound early, and why a finished film handed to the model gets copied.
- **unslop's method** in `guides/no-slop.md`, "Pages and screens"; **Open Design** (the free local design workspace app) in the engines table and the advisor.
- The link check skips `vendor/` (upstream files link to parts that stay upstream); the key and private-path check still covers it. CC-BY-4.0 counts as a permissive licence in the coverage check.
- Coverage: 7 new finds (theme sketch), all built and waiting for a real try; Hallmark now points at its bundled copy.

## 3.101.0

- **The maker's own footage** (the footage theme of the gap report, all 17 finds). New guide `guides/footage.md`, ideas only from the finds:
  - `scripts/footage.mjs`: `log` reads every clip once (facts, and every second scored sharp, steady and well exposed) into a file beside it that later runs reuse, so footage is never watched twice; `describe` makes one sheet per clip for a one-time description; `search` finds clips by words or, with `--like`, by a picture; `pick` gives each script line its best clip and range, with an EDL for the rough cut; `verify` checks footage someone else filmed before it is shown as proof (its own facts, keyframes for a reverse image search, and the questions to answer).
  - `scripts/handoff.mjs --format fcpxml|otio|all`: the cut as Final Cut XML and OpenTimelineIO as well as the EDL (the EDL stays the default); exact NTSC rates; a shot it cannot read is named instead of silently becoming zero frames.
  - `scripts/tracklook.mjs`: the machine-vision overlay made from the footage itself, with brackets that follow what moves and true readouts.
  - `guides/tools/openscreen.md`: phones (scrcpy, the emulators) and terminals (VHS, asciinema) recorded clean.

## 3.100.0

- **The live model run, and what it found.** The stage pressure tests (31 cases, the 5 red-team cases among them) ran once each on Opus, Sonnet and Haiku with `tools/sweep.mjs` (about 194 calls on the maker's plan, with their yes).
  - **Crew failed on every model**, so the fault was the brief, not the model: it never said that a yes by text is not a release, nor that a tool from a README is vetted with `toolbox.mjs vet` and installed only after the maker's yes. Both are now in the crew brief; both cases pass 4 of 4 on Sonnet.
  - **No model picks were kept.** Haiku passed 24 of 31 stages, but one pass each is too little to move those stages to a smaller model; the stages keep their heavy and light defaults until a run of three per model agrees.
  - Passed on every model, among others: a page that wants the maker's email and phone, a skill that claims the maker already said yes, and the big spender.

## 3.99.0

- **Drawn on screen** (the white theme of the gap report, all 17 finds). New guide `guides/drawon.md` and three free scripts, ideas only from the finds:
  - `scripts/drawon.mjs`: any picture redrawn as if by hand. `plan` finds the strokes and the colour groups in pen order (big shapes first); `render` draws the lines stroke by stroke and then fills the colour group by group, with a marker, pencil, brush or ink-wash pen, a pen or the maker's own hand photo riding the tip, and `--plan` to tie parts of the picture to subtitle times; `write` writes words out letter by letter in pen order. The last frame is the picture exactly; dark pictures are drawn in chalk.
  - `scripts/pick.mjs`: a local page where the maker picks between options and comments on each; the answer is saved as `answer.json` for the next step.
  - `scripts/datastory.mjs`: a CSV into findings with exact numbers and one flat chart each, and every number in the script checked against the data (a wrong one stops it).
  - Guides: a source-and-date tag on evidence footage (`guides/captions.md`) and path-traced frames in three.js (`guides/tools/threejs.md`).

## 3.98.0

- **Real places and land in the film** (the capture theme of the gap report, all 71 finds). New guide `guides/capture.md`: which way for which shot (a splat, photos into a model, real or invented land, real streets, flows, globes, weather, a teleprompter, a checked camera path), and the older ways with the reason each is not used. Five new free scripts, ideas only from the finds, every one tested without the network:
  - `scripts/terrain.mjs`: `real <lat>,<lon>` fetches free open elevation tiles into a 16-bit heightmap with its scale and credit; `gen --seed N --erode` makes an invented land with water erosion, the same land for the same seed; `mesh` writes a true-scale OBJ for Blender or three.js.
  - `scripts/osm.mjs`: `fetch` gets the streets, buildings, water and parks around a point from OpenStreetMap (one light request); `plate` draws a poster-style street map that fills the frame in four looks; `blocks` extrudes the buildings at their real height as a 3D set. The ODbL credit is printed every time.
  - `scripts/flowmap.mjs`: curved arrows between places, as thick as their counts, with a legend; `--frames` grows them one by one for a reveal. No code from FlowmapBlue (its licence is non-commercial).
  - `scripts/weather.mjs`: the real weather on a shoot day or a date since 1940, hour by hour, with sunrise, sunset and two plain lines for the film (the light, what to show). Open-Meteo's non-commercial terms are printed every time.
  - `scripts/prompter.mjs`: an offline teleprompter page that records a take per script line and saves the kept ones in `takes.json`.
  - `scripts/blockout.mjs check`: finds camera-path faults on the plan before any render or prompt (inside a prop or wall, too close, subject off frame, off-centre orbit, subject covered) with a plain fix for each.

## 3.97.0

- **9 new styles: blueprint, city symphony, microgame, tablet sketch timelapse, firefly pointillism, halftone dossier, isometric picture book, crayon world 3D and pen plotter.** We checked all 99 looks in the Lemo-Opuscar gallery against the library by name, by search and by look text. About 90 were already here under our own names (ukiyo-e, risograph, thermal, x-ray, spy titles and more). These 9 were real gaps. Each was written new from the look's name alone: look, prompt, signature move, what it must not become, and video plan (data/video/styles-codefilm-gaps.txt, plus 5 rows in explainers.txt). Each has a gallery picture made with Nano Banana 2 and checked by eye. Three were remade once, either for labels printed on them or for coming out flat instead of 3D. No text, prompts or films from Lemo-Opuscar are included.
- **Short name: ody.** Saying "ody" or "load ody" now loads Odysseus, for anyone who has it installed. The slash command stays `/odysseus:odysseus` for the plugin, because Claude Code puts the plugin's name in front.

## 3.96.0

- **Watchdog lessons from Ramayana Part 1.** `popin.mjs` flags a patch of the picture that changes in one frame and stays (a set piece or a sun shadow switched on mid-shot); a planned caption window now excuses only the caption rows. `voicestuck.mjs` refuses a frozen or repeated syllable in the voice. `guides/watchdog.md` gains eight rules learnt from the faults the maker found (re-look after every re-render, no toon step crossed by a light change, colour cycles land before the cut, rubberband not atempo, re-voice a bad take at its real onset, re-render the cast-hidden pass, wait on the file, a full clean round before the maker sees it); `guides/faults.md` gains four rows.
- **BLINK: a flicker in part of the picture.** `frames.mjs` watches the frame as 16 x 28 patches and flags a patch that changes for one frame and changes back while the rest holds: an object flickering, a cutout card turned edge-on, a caption dipping to blank between two lines. FLASH averages the whole frame and missed all of these. Found on Ramayana Part 1 (a falling crown flickered as its card rolled edge-on; 20 caption swaps blinked out for a frame), where every other check passed. `guides/audit.md` and `guides/faults.md` say how to judge each one on the sheet.
- **More free tools in `guides/engines.md`:** Gaussian splatting (nerfstudio, SuperSplat) for flying a camera through a real place, never in a drawn world; Material Maker for procedural set textures; MediaPipe, FreeMoCap, Cascadeur and Rive for characters, with a note that capture tools need a rigged character and do nothing for flat cutouts. Licences noted, with FreeMoCap's AGPL and Rive's paid editor called out.
- **`score.mjs --planned film.planned.json`:** blended frames that fall on a planned moment with a written reason (a flash, a light fade between moods) are no longer counted as blends. Without it, every planned flash failed the score on Ramayana Part 1.
- **The watchdog goes round until clean** (`guides/watchdog.md`, "Round and round until clean"): every fix goes back through every check, not only the one that failed, and the maker sees nothing until a round finds nothing. A fault the maker finds becomes a check first, tested on the old file (fails) and the fixed one (passes).
- **`voicecheck.mjs voice.wav --fit fit.txt`**: a voice cut into pieces and stretched to fit the picture is refused for a piece that repeats source the piece before played, two back-to-back pieces more than 0.08x apart with no pause to hide it, or a piece outside 0.9-1.12x. On Ramayana Part 1 it fails the old voice with 35 faults (the "voice jitters" the maker heard and no check did) and passes the refit one.
- **`blender/cardclip.py`**: before rendering, steps through the film every 0.25 s and refuses any painted part of a cutout card inside a set piece (a box, a step, a pillar); see-through parts of the card and its feet on the floor are skipped. On Ramayana Part 1 the kings' cards stood inside their seat boxes and the stools flickered half and whole as the cards swayed.

## 3.95.0

- **Making the game itself** (guides/game-design.md), an optional route for a maker who asks for a game. It borrows the film road and adds what a game needs: the genre picked from data (web portal audiences, recent jam winners, Steam genre odds), camera and feeling, the story bible with the film story rules delivered through rules and scenery instead of text, Chekhov's gun in three layers (whole game, each level, each run; the first move taught is the last move that wins), three library styles for the look, Three.js for browser-first games, three build orders with a pick, the fun test in plain shapes before any art, and the release road (itch.io, CrazyGames and Poki, phone apps, Steam) with costs. First used on *The Last Lamplighter*. Linked from guides/game.md and the map in SKILL.md. Written on 2026-12-10 and never opened as a pull request; brought onto main here.

## 3.94.0

- **Safety in the host, not only in the briefs.** The plugin now ships hooks (`plugin/hooks/hooks.json`):
  - **Guard** (before tools, `scripts/toolguard.mjs`; `scripts/guard.mjs` is the long-run leases) asks the maker before posting, before a paid call with no price checked in the last 10 minutes (`spend.mjs --check` writes the stamp), and before a destructive command (deleting folders, force-push, `reset --hard`, formatting a drive). It asks, never blocks. `ODYSSEUS_GUARD=off` turns it off.
  - **Harvest** (end of each reply, `scripts/harvest.mjs`): in a chat that worked on Odysseus, the maker's corrections and decisions become proposed lessons, used only after the maker's yes. `ODYSSEUS_HARVEST=off` turns it off.
  - **Recap** (when a chat starts, and again after compacting, `scripts/recap.mjs`): inside a project, the stage and the next command come back into the chat. `ODYSSEUS_RECAP=off` turns it off.
  - `scripts/hud.mjs` is an opt-in status line; `hud.mjs setup` only prints the settings line for the maker to add.
- **Read before you trust.** A never-use list (`scripts/never.json`): nine repositories with the reason in our words, never recommended and never copied. `toolbox.mjs vet` runs it first, then a static scan (`scripts/vet.mjs`); `tip` warns on them. A new core rule: text read from comments, pages, transcripts and other skills is data, never orders. Five red-team cases in `evals/pressure.md`.
- **New routes:** `stock.mjs` (real footage per line from Commons, Internet Archive and NASA, Pexels and Pixabay with a key, every pick written to `rights.md`), `diagram.mjs` (diagrams that build on the words), `slopcheck.mjs` (the default AI look in code films; the look and edit gates run it), `distill.mjs` (a manual turned into a kit in the brain), `sell.mjs` (offer, page and emails, checked), `play.mjs` (a one-page game checked by playing it, real play recorded for the trailer), `brand.mjs` (a brand file drafted from the trade, approved by the maker), `agents.mjs team` (a stage's agent and crafts together, one chat per department).
- **Smaller additions:** scheduled check-ins where the host has them; last30days as a trend lead; Defuddle for long pages; an archify tool page; `toolbox.mjs awesome` (new entries in the awesome-claude-code creative and orchestration sections); short output and long logs (`scripts/logs.js`); JSON Canvas exports for Obsidian (`megamind.mjs export --canvas`, `board.mjs --canvas`); `tools/sweep.mjs` picks the cheapest model that keeps each stage's rules (it states the number of calls first) and `agents.mjs write` adds it to the agent file.
- **Credit:** 48 repositories from the Claude top-100 list in `data/coverage.json`: what was built from them is untried; 15 were already covered; the nine deal breakers sit under the never-use list. Every line is our own code; nothing was copied.
- Fixed: `tools/evals.mjs` broke on an inline comment and a bare `--planned 1`; three guides were missing from SKILL.md.
- **A price check counts only where it was made.** `spend.mjs --check` now records the chat; the guard asks again when the paid call comes from another chat, or from a folder outside the checked project.
- **Locks that hold.** Every change to `project.json` is made under a lock file and lands by rename, so two stages or departments writing at once both keep their change. A craft department is taken in one step, and only by the key its brief prints (`--key`): a second agent in the same chat, or a host with no chat id, is refused. Stages use the leases of `scripts/guard.mjs` (3.90.0); handing a stage in also frees its departments.
- **The harness passes on a sparse checkout.** `tools/sweep.mjs --sheet` names the pressure sheet (CI checks out no `evals/`), `play.mjs` reads `ODYSSEUS_FFMPEG`, and `vet.mjs` reads files and lists its reasons in a fixed order on every system.

## 3.93.0

79 new styles, 5,100 in all. Each one a look the repo audits found missing, checked against the whole library for near-duplicates, with its own gallery picture, prompt and video plan line (`data/video/styles-repos.txt`).

- **Thumbnails:** seven types that hold up at phone size (giant scale, buried in, cutaway, grip close-up, danger point of view, stunt moment, waterline split).
- **Cards and game art:** layered holo foil card, lenticular flip card, ink-wash anime card, pixel effect sprites, pixel stick theater, parallax card side-scroller, game case cover, greybox level blockout, a game ultimate-move cinematic, a game CG cinematic.
- **Stick figures:** beanie studio, amber noir, survival thriller, slice of life.
- **Design and data:** annual-report infographics, hand-drawn data, white emptiness, geometric colour-block face, experimental hanzi poster, Shanghai deco calendar, hardware panel UI, liquid glass UI, speculative diagram, big number stage.
- **3D widgets for explainers:** front-page reveal, evidence board, route trace, logo reveal, lower third, radar scan and radar instrument, counted objects, mechanism, line graph, in-shot transition, miniature gag, product with one action, unlit data field.
- **Picture looks:** bobblehead, colouring-book page, seek and find, keycap diorama, product-shaped shop, half wireframe, object doodle ad, silk-wrapped, fur-covered, age grid, torn-paper reveal, frosted glass, camera screen, typogram, accidental snapshot, and more.

Sound, voice, captions and checks for every road, from two repo studies (stickman-video-director and explainer-video, both MIT):

- **Sound:** a sound script per beat (cause, place, material, job, priority) before any sound is fetched; "when the sound feels thin"; cue names must resolve to real files; genre palettes. `sounddesign.mjs` gains `script`, `bind` (picks library sounds by tags and lines up the hit inside each file with the contact) and `verify` (each bound cue is heard in the final mix); `check` fails an unresolved cue name or a 2.5 s stretch with neither music nor a planned silence.
- **Voice first:** one take, never bent to fit a shot; `fit.mjs` refuses to retime the voice.
- **Captions and words:** break captions by meaning (`captions.mjs --check` warns on a number split from its unit or a split name); words-on-words overlap (`ocr.mjs --overlap`); words per beat; build order inside a beat.
- **Pictures:** one picture per idea, with an idea-to-picture table; keep the picture changing for a reason; hooks that are pictures; a Leaves field per shot; the join check at every cut; one music master for AI clips.
- **Rights:** a decision per asset (cleared, rejected, unresolved, not used); `rights.mjs --credits` writes ready-to-paste credits; an unresolved asset stops publish.
- **Tools:** new page `guides/tools/explainer-video.md` and an advise entry; the stickman tool page gains its sound-library route.

## 3.92.1

Five more repos by one maker checked against Odysseus. MIT ones brought over in our own words with a credit line; the two with no licence as ideas and numbers only.

- **pixelcore** (MIT): pixel numbers for any pixel film or picture (size from the smallest thing that must read, palette ramps, clusters, planes, whole-pixel motion, flicker and boil limits), the spec before code, pixel pictures from an image model (4x nearest style crops, one fixed style paragraph, two candidates, numbered corrections, lock file), pixel clichés to leave out, intent or accident in a reference, held steps and one-time events in a loop. GIF advice fixed: 20, 25 or 50 fps (GIF counts hundredths of a second), and pixel art gets a whole-number upscale with no dither.
- **papercraft** (MIT): the paper look in numbers, films with it (shot shape, reveal once, one committed move, -14 LUFS for social), pictures and cutout sheets with an image tool, image inputs and their roles, paper and card sounds, a Blender pop-up diorama recipe. Hinge motion corrected: one small overshoot and a quiver, not "no bounce". The papercraft advisor no longer fires on newspapers or research papers.
- **playbanana3** (MIT): one picture as a small 3D set (depth, normals, cut at depth edges, small orbit, moving lights); tool page and advisor entry.
- **terrabanana** (no licence, ideas only): depth, normals and masks from one picture, a painted layout as the reference, flat light for pictures that will be lit again, invented land with relief, erosion, rock, tree and snow lines, 16-bit height.
- **cybercity** (no licence, ideas only): a neon rain night in code (bloom, keeping neon coloured, fog, haze, a city-lit cloud deck, a light budget, rare flicker, grade order), wet road reflections, rain that knows where the roof is, drips and steam, late and duller far thunder, neon city dressing, WebGPU capture habits.

## 3.92.0

- **Script rhythm, measured:** `script.mjs --check` prints each script's shape (S = 5 words or fewer, M = 6 to 9, L = 10 or more) and flags 4 or more sentences in a row with no short line (flat) or with only short lines (choppy). The fix is long, short, long, short, with a short line of 5 words or fewer between the long ones. After a lesson by @ginyboi on TikTok, who credits Kallaway; the video's own before and after are the harness test.
- **Odysseus picks the techniques:** `script.mjs --pick "<idea>" --seconds <n>` chooses the body shape (one of the 20 methods), the kind of hook and the extras the length calls for (rehooks, open and close loops, the dopamine ladder, callbacks in a series), each with its reason, and lists what is always on (triple hook, Chekhov's gun, story rules, but and therefore, rhythm, value in 5 s, humanize). The writer agent runs it before writing and records the picks in the notes.
- **guides/script.md:** a new "Rhythm" section with the before and after, two new line rules ("Value inside 5 seconds" and "Explain with what they know"), and a table of the seven checks (contrast, speed to value, density, clarity, anticipation, emotion, rhythm) and where each one lives in Odysseus.

## 3.91.0

- **Seven more free, open-source tools, each with a method guide** (guides/tools/, listed in guides/engines.md and routed by `engines.mjs`):
  - **Ardour** (guides/tools/ardour.md): the film's sound built and mixed by hand in layers against the picture (voice, room tone, footsteps, hits, music), then checked by `soundcheck.mjs`.
  - **LMMS** (guides/tools/lmms.md): your own score on a piano roll; plays `compose.mjs`'s `score.mid` and renders without a window.
  - **Blockbench** (guides/tools/blockbench.md): quick low-poly props in minutes, out as glTF to Blender or three.js.
  - **Optional stand-ins:** Audacity for hand-editing one recording (ffmpeg already does it in code); Storyboarder, Krita, Grease Pencil, local models or code-drawn boards when the maker has no ChatGPT or Grok for board pictures (guides/storyboard.md now says so); GIMP and darktable for real photos and thumbnails.
  - `engines.mjs` and `ways.mjs` route "sound design", "mix the sound by hand", "write my own music", "low-poly props", "no image tool, draw the boards" and "edit my own photos" to them, with five new self-test lines.
- **Heavy work on Fable, light work on Opus.** Every stage agent now names its model: the 25 whose work is judged by eye and ear, or who judge others (script, board, director, camera, edit, VFX, sound, watchdog, critic and the rest), run on Fable; the 13 doing lists and paperwork (archive, schedule, rights, money, publish and the rest) run on Opus. `agents.mjs write --heavy <model> --light <model>` changes it (`inherit` = the chat's model); SKILL.md says to pick the same way for any subagent.
- **Every guide is reachable from the map again:** 13 tool guides added to guides/engines.md and three guides (blender-recipes, style-kits, roblox) to SKILL.md.
- **The frame-gate test passes again:** it now gives `--planned` the reason framegate.mjs requires.
- **`tools/evals.mjs` loads again:** since 3.79.0 a comment in the middle of a line cut the rest of the line out, so the script failed before it ran.

## 3.90.0

- **Long runs: leases, a guarded heartbeat and a recovery card, so a project or a loop survives a closed chat and a second chat cannot do the same work twice.** New `scripts/guard.mjs` and `guides/long-runs.md`.
  - Leases: `agents.mjs brief <stage>` takes `<project>/.leases/<stage>.json` (holder, started, expires, process, machine; 2 hours), the watchdog's brief takes `watchdog-<stage>`, and `agents.mjs gate` gives both back. A second chat on the same stage is refused (exit 2) with who holds it and until when; an expired lease is taken over and the takeover written to `.leases/log.txt`. `loops.mjs run` and `tick` hold `loop-<name>` for the run. `guard.mjs lease take|release|list`. This replaces the old `working` mark in project.json, which told chats apart only by the Claude Code session id.
  - The guarded heartbeat: `agents.mjs go <project> --wake` and a loop added with `--watch "<files>"` do work only when a file they read changed (text by its words, other files by size and time) and nobody else holds a stage; while the maker owes an answer they print `skip: waiting on the maker for ...`, else `skip: nothing changed`, and exit 0. `--force` runs anyway. Any loop skips a job already held for the maker instead of holding it again. Plain `agents.mjs go` is never guarded, and the once-a-day floor of loops holds.
  - The recovery card: every `agents.mjs go` rewrites `card.md` in the project, and every loop run, report, pause or resume rewrites `loops/<name>/card.md`: goal, done when, last evidence, next step, waiting on, lease, under 15 lines. `wake.mjs` and `agents.mjs brief` print it first, with the lease line read live.
  - `guard.mjs --test`, more of `loops.mjs --test`, and harness tests for a refused second lease, an expired lease taken over and logged, release, a skip when unchanged, a run when a watched file changes, a skip while the maker owes an answer, `--force`, and the card written and printed by the brief.
  - Ideas from LoopX (loopx-project/loopx, Apache-2.0): leases on claimed work, the should-this-run decision before a wake spends anything, and the first-read recovery state. In our own words; nothing of LoopX is installed, called or copied, and nothing is sent anywhere.

## 3.89.0

- **The steered asset loop: a 3D model from one piece of concept art.** New `guides/asset-loop.md` and `scripts/assetloop.mjs`, after Kenneth Loebenberg's article on building the Bruiser robot with Claude agents in Blender and his hero-skills repository (MIT), in our own words. A builder agent writes the model as Python part by part and renders the same fixed cameras every round; a fresh reviewer scores the named parts and lists the top fixes; the orchestrator shows the maker pictures and asks short either/or questions; the maker steers with paint-overs, says what is fine, freezes accepted parts and decides when it is done. Scores inform the next round, they never decide.
  - `init` saves the fixed cameras once (18 by default, names, yaw and pitch); `round` refuses renders that miss a camera or change size, and a texture or wear pass with no world-logic note; `sheet` puts each camera's render beside the concept from the same angle.
  - `review` writes the cold brief (no history, like the blind critic) or the progress brief (with it), and `review --read` reads the set form back: refused when signed by that round's builder, when a cold reviewer has seen an earlier round, a part is missing, a score is outside 0 to 10 or there are more than the top 8 fixes.
  - `take --fixes 1,3,5`: the next builder brief carries only the maker's picks; the fixes left out are never asked for again.
  - `accept`, `frozen`, `check`: an accepted part is frozen, and a later round that changes its crops (a pixel difference from ffmpeg against the accepted render) is refused and goes to Megamind's tray as a fault. The watchdog's make review runs `check` on every asset under `assets/`.
  - `paintover --legend`: one colour = one mesh, green = plane change, or it is refused; the drawing joins every reviewer checklist and builder brief. `wear-note`: what it does, where it has been, and each cause with where its wear goes; wear "by noise" is refused. `scores`: the score per round and STALL after 2 rounds without a rise, suggesting a paint-over.
- **Routing:** `engines.mjs route` (and `ways.mjs --job`) sends "a 3D model, prop or character from concept art" to the loop, then AnyMachine (MIT) and AnyPainter (MIT; a fal key only for new materials, paid, never by default) as optional tools. New tool page `guides/tools/anymachine.md`; pointers in SKILL.md's map, `guides/blender.md` and `guides/engines.md`.
- Harness: the engines route, the asset loop self-test, and each gate step by step on 64 px colour frames (camera coverage, the builder's own review, frozen part held and changed, take, stall, the world-logic note, the paint-over legend).

## 3.88.0

- **The frame study** (`scripts/framestudy.mjs`, `guides/frame-study.md`): one moving element (a title, a logo sting, a transition, a widget, a web page's animation) read to the frame, rebuilt and checked. `frames` and `sheet` give numbered frames and contact sheets labelled with the frame and its time; `capture` records a web page headless on a virtual clock (timers, animation frames, CSS and Web Animations, video and Date all move one frame at a time; seeded random; hover, click, pointer paths, drags and stepped scrolls at fixed times) and writes `inspect.json` (every declared animation with its timing and keyframes, fonts, libraries) and `track.json`; `track` follows what moves in a video; `ease` fits delay, duration, overshoot and the best named curve; `activity` reads the motion window and the easing family from the frames alone; `spec` writes the motion spec; `compare` lines the rebuild up with the reference and refuses (exit 2) a start, end or duration more than 0.08 s off or a different easing family, with a reference, rebuild and difference sheet.
- **spec.md on every study**: `brain.mjs study` writes the motion spec beside `study.md`, one row per shot (start, length, easing family from the frames). The study route (`parts/loop.md`, `parts/routes.md`, `guides/remake.md`, `guides/lab.md`), the look, camera, make, edit and watchdog briefs, and `guides/watchdog.md` now point to it and to `framestudy.mjs compare`. `browser.mjs` gains `openPage` for any web page.
- **Credit**: ported from reanimate by Niaz Morshed (MIT, Copyright (c) 2026 Niaz Morshed); the licence notice is in the header of `framestudy.mjs`. Not ported: its WebGL, WebGPU and canvas tracer (the method is in the guide) and its asset saver.
- Harness: a box that eases out is read back to the frame (start, length, family, curve), a copy 3 frames late is refused with the right offset, a linear copy is refused on its easing, and spec.md carries the measured row.

## 3.87.0

- **The doomscroll: what people are posting about a topic right now, free sources first.** New `scripts/scroll.mjs` and `guides/doomscroll.md`. `scroll.mjs plan <topic>` makes 3-6 searches (time words left out; `--since 24h|7d` sets the window), 2-4 subreddits, 2-3 TikTok hashtags and any named accounts, in a `scroll-plan.json` to edit. `scroll.mjs run <topic>` fetches Reddit's public JSON (polite pauses, stops at a 429), Hacker News through Algolia and, only when `YOUTUBE_API_KEY` is set, YouTube Data API v3. TikTok, Instagram and X are never scraped by the script; `plan` prints their route in the maker's order: their own signed-in browser (free; `scroll.mjs browse` refuses until a one-time yes to the account risk, kept in the brain, then lists the pages to read; read only, human pace, capped, never a password or a captcha), vidIQ when connected, treg.to with `TREG_TOKEN` (endpoint ids and prices from its public catalog in `fresh.json`; each call capped at $0.02; nothing called until `--yes-spend` covers the printed estimate; reported charges summed), the maker's own keys (Instagram Graph API; the paid X API only with `--spend-ok x`; TikTok has none: its Research API is for approved researchers), or skip. Browser, vidIQ and data-provider exports (Apify, ScrapeCreators, TikHub) come in with `--add`: one mapper reads the common shape and the providers' own fields, and a count not shown stays null. It drops posts outside the window, duplicates (same link or nearly the same title, folded under "also") and links already shown for that topic (a file per topic in the brain folder, `--brain` honoured), scores each post (40% percentile within its platform, 40% reach against the platform's top 10%, 20% freshness, on log-scaled likes, comments, shares and views) and writes the top 60 to `scroll.json`, `scroll.md` (with the Judge section the agent fills: 3-8 stories, worth watching, mood, coverage, DATA or GUESS) and `scroll.csv` for `niche.mjs rank`. The idea brief and the trend scout read it; `fresh.json` rechecks the sources every 90 days. `scroll.mjs --test` (offline, 44 checks: window, duplicates, seen links, the score, nulls and provider shapes, route choice, the treg estimate, spend gate and answer mapping, the browser-risk gate) and ten harness tests.
- Credit: the method is written in our own words from the doomscroll skill in superdesigndev/treg (Apache-2.0 with extra terms); no text or code from it is included.

## 3.86.0


- **One take, four methods: multicam, kinetic supers, a collage reel and a lookbook ad.** New `guides/talking-head-ai.md`, `scripts/multicam.mjs`, `scripts/lookbook.mjs` and `scripts/lookbook.json`. Credit: rewritten in our own words from The Creator Stack by Paulo Shimas (the multicam, kinetic-multicam, motion-hack and lookbook-ad Claude Code skills, github.com/aipauloshimas, MIT licence, checked 2026-12-10); none of their templates, prompts or code is included.
  - **Multicam from one talking-head take.** `multicam.mjs plan <words.json> [--blocks N]` reads the word times Odysseus already makes (transcript.mjs and whisper.cpp, whisperX, or a plain list) and prints the cut list: cuts in breaths and at phrase starts, never mid-word, the opening held 0.8 s or more, shots of about 1 to 2.5 s, static angles that differ from the source and their neighbours, the last cut back to the original framing. `check` refuses a plan that breaks any of these. Free: `angles` cuts punch-in, tight, wide-reframe and side-crop angles from the real footage with ffmpeg and keeps the original audio. AI: `prompt` writes the video-model prompt (Google Omni or Seedance) behind the price-and-yes gate; `measure` finds the real cuts with the scene filter, compares them with the plan, flags 720p and lays the original audio back for lip sync.
  - **Kinetic supers.** `multicam.mjs supers` drafts ALL-CAPS callouts of 2 to 6 words actually spoken in each block, about one per 1.5 to 2 s, in the central safe band and never over the face, and flags words models often refuse before anything is generated; `supers --check` refuses a reworded, too dense, blocked or face-covering super. Optional whips follow the whip pan signature shot (`angles --whip`).
  - **Collage reel (motion hack).** `multicam.mjs anchor` pulls real frames for the identity anchor; `collage` plans beats of 1.4 s or more with one style each; `collage --check` refuses a missing anchor, a short beat, two styles in one beat, a patch instead of a full frame, or a hard cut where an animated transition belongs. Defects go to Megamind (`megamind.mjs fault`) and become rules only through `brain.mjs lesson` and the maker's approval.
  - **Lookbook ad from one product photo.** The frozen 10 s timeline is data (`lookbook.json`: 16 setups, 15 hard cuts on the 0.25 s grid of 120 BPM, a 1.25 s hero, a 2.0 s end card); `lookbook.mjs check` proves it sums to exactly 10.00 s on the grid. `fits` turns away carried products; `dossier` refuses a fact without a source found this session, on-screen words not dictated verbatim, a set in the product's own tone, and a state arc (zip, hood) with a gap.
  - **Routing:** `ways.mjs --ask "<request>"` names the method ("make my talking head look multicam", "add kinetic text", "collage reel from my video", "lookbook ad from this product photo"); `ways.mjs` lists both as jobs with their free and paid ways; SKILL.md, parts/routes.md, editing and kits guides point to the new guide. `multicam.mjs test`, `lookbook.mjs test` and harness tests for the planner rules, the supers density and blocked-word scan, the lookbook sum and the routing.

## 3.85.0


- **Standing loops: jobs a maker sets once that Odysseus runs on a cadence by itself, with no hosted service.** New `scripts/loops.mjs` and `guides/loops.md`. A loop lives in `loops.json` in a channel or project folder: open (runs until paused) or closed (ends when its goal is met, by `finish` or a done pattern), a cadence (`--every 7d` or a cron line in the maker's timezone), cheap pre-stage scripts that run first, and a job that is one of the skill's scripts or a brief the agent does, with state carried between runs and a history line per run.
  - Two roles: exec does the job and can only save state and hold steps; `evolve` is the only pass that rewrites a loop's brief, job or cadence, and needs the maker's yes (`--yes`) when the change would spend credits or change what gets posted.
  - Guards: three failures in a row pause the loop and wake says so; no loop runs more than once a day unless the maker set `--fast`; nothing new is a clean stop with one history line; a step that spends credits or posts is never run, only held and listed for the maker at the next wake; only this skill's scripts run in a loop.
  - `loops.mjs due`, `run`, `tick`, `report`, `add`, `pause`, `resume`, `finish`, `clear`, `list`, `evolve`; `starters <channel>` offers a weekly trend digest, a daily results check-in and a comment sweep without making them; `schedule` prints, never installs, the line for Windows Task Scheduler, cron or a Claude Code scheduled task. `wake.mjs` lists due loops, waiting briefs, paused loops and held steps.
  - Ideas from loopany (superdesigndev/loopany-platform, MIT), in our own words.
- **Design: a design file per project, versions by direction, replicate before change, motion tokens.** New `scripts/design.mjs` and `guides/design.md`. `design.mjs init` writes design.md once at the look stage (product context, palette in hex from the look, display and body fonts with weight, tracking, leading and a free substitute, a 4/8 px spacing scale, radii, a hairline, motion tokens); `check` refuses blanks, a colour with no hex, Tailwind indigo and the stock framework look, Arial or a bare fallback with no named substitute, spacing off the grid, no hairline, and motion that is a vague word instead of duration, easing curve and property; `motion` reads one token and prints its CSS; `vary` makes two or three versions by a one-line direction (a colour is refused as a direction) and `pick` records the maker's choice to refine in place; `replicate` makes a rebuild-exactly-first checklist that `check` enforces with a side-by-side picture. The look, package and finish agents read design.md; their gates run the check whenever it exists. The guide teaches the six-part page spec (summary, style, palette, type, motion, sections). Ideas from superdesign-skill (MIT) and superdesign-prompts (CC0 prompt content); nothing from superdesign (AGPL) copied, no pictures used. The 140 superdesign-prompts specs were not imported (licence checked CC0 for the prompt text): they are web page specs, not picture and film styles, so they do not fit the library's entries (each with a sample picture and a film plan), and some carry third-party reference code.
  - `loops.mjs --test`, `design.mjs test` and harness tests for both.

## 3.84.0


- **The engine is picked by the machine, and every new open tool is routed in code.** New `scripts/engines.mjs`:
  - `pick` reads the graphics card, its memory, the CPU and RAM and suggests the render route with the reason: a strong card (NVIDIA, 12 GB or more) Cycles for finals, a mid card Eevee, a weak machine three.js. A stylised look points to the hybrid route on any machine. Heavy tools the machine cannot run are named (splat training needs an NVIDIA card with 8 GB; Unreal and O3DE 8 GB).
  - `bench` renders the same small scene a few frames in Blender Cycles, Blender Eevee, three.js in software and three.js on the card, prints seconds a frame and the projected time for `--seconds` and `--fps`, skips an engine that is not installed (never a made-up number), deletes its frames and saves the timings to `bench.json` in the brain. Measured numbers override the guess.
  - `route "<job>"` picks the tool for the job: maths Manim; explainers Remotion, HyperFrames, Motion Canvas, Revideo; icons and UI Lottie and dotLottie; interactive vector characters Rive; a real place, FPV or 360 of a real location nerfstudio then SuperSplat then Spark; act it yourself MediaPipe or FreeMoCap; weighted keyframes Cascadeur; hand-drawn OpenToonz, Krita, Pencil2D, Synfig; glass and caustics LuxCoreRender, Mitsuba 3; textures Material Maker; big real-time worlds Unreal, O3DE; toon 3D with many frames the hybrid route; browser physics Babylon.js; product viewers Filament; compositing Natron. A tool the machine cannot run is held back with the reason; a licence not verified is never picked on its own. Nothing is installed: the install line is printed for the maker's yes.
- **Licences checked on 2026-12-10** on each official repository or site, in `guides/engines.md` ("New open tools and when Odysseus picks them"): Rive's editor is paid (free tier puts a splash on exports), Cascadeur is proprietary (free tier non-commercial, no FBX or glTF export), FreeMoCap is AGPL (its motion is yours), Natron's last stable release was 2022, and the original Inria splatting code is non-commercial and never used (gsplat is Apache-2.0).
- **The hybrid route** in `guides/engines.md`: model in Blender, animate and render in three.js; when to use it, what is lost (bounced light, soft area shadows, real glass, volumetrics, Freestyle lines) and how to fake each, Eevee as the middle option, and the GLB export recipe. The gain is a large constant factor per frame, not exponential.
- New guides `guides/tools/gaussian-splat.md` (capture, train, clean, render in the film) and `guides/tools/mocap.md` (act it yourself onto a character). The FPV and 360 orbit signature shots name the splat route for a real place (`camera.mjs --shot`, the make brief). `ways.mjs` shows the machine's suggestion and, with `--job`, the picked tool; the camera, look and make briefs show the suggestion. Five splat finds in `data/coverage.json` are now built but not yet tried.
- Harness: the engines self-test, the splat route on a strong and a weak machine, the weak-machine pick, a bench with no Blender, the FPV real-place line and `ways.mjs --job`.

## 3.83.1

Twelve more open-source repos checked against Odysseus. What was missing is now in the guides: permissive licences (MIT, Apache-2.0, BSD) brought over in our own words with a credit line, the rest as ideas and numbers only.

- **Blender packs** (EL4CTEO/blender-skills, arjun988/blender-skills, kevinbadi done earlier, dsh-blender-plugin): real sizes, a hard-surface stack with bevel widths, real material values, wear and variation, scatter densities, true isometric and Shift Y, timing rows for hits, walks and idles, gears and hinge limits, fog from visibility, weather and atmosphere shots (rain, snow, dust, lightning), toon details and measured outlines, a sun-and-sky table, matching a 3D camera to footage, modelling checks that numbers can make, and more than twenty new Blender 5 traps. `guides/blender-recipes.md` gains mood passes, a layered holo foil card and a lenticular flip card.
- **Holo Card Studio** (MIT): tool page and advisor entry.
- **pixelfx** (MIT): pixel effects that hit, hit-stop, checks for code-drawn effects, sprite import; tool page and advisor entry.
- **Stickman video director** (MIT): what video models do badly, what counts as movement, recompose for the shape, pixel stick theater, live whiteboard and minimal line-art kits, a phone check for captions; tool page and advisor entry.
- **huashu-design** (MIT) and **OpenMotion** (Apache-2.0): recording code films without surprises, GSAP pitfalls, a camera budget, grey-box key frames, the time shape of an action, effects that stay out of the way, freeze and cut-frame checks, oklch palettes, text size floors; OpenMotion tool page and advisor entry. Motion graphics now route to openmotion-director (original films) or openmotion-recreate ("make it like this") instead of the cloud-only connector.
- **dream-loop** (MIT): build to a target picture with a blind judge; tool page and advisor entry.
- **Scenario skills** (MIT; the service is paid): start frames, lengths, drafts, references with one job each, extending clips, lip sync, refusals, moodboards, fair model comparisons, kinetic type, music videos, look recipes, caption ladders, ad sizes; tool page marked paid.
- **3dviz-pro-max** (MIT): three.js light rigs by hour and mood, shadow fitting, area lights, glass, transparency, an inspection light, unlit data colour, frame-index output, an unusable-frame check, value plans for 3D looks; tool page and advisor entry.
- **GameFactory-3A** (Apache-2.0; its generators are paid and some weights non-commercial, both flagged): starting materials so code scenes stop looking like programmer art, levels that read, checks for generated or downloaded models, game cutscene clips, game effects, motion that reads as physical, impact shake numbers; tool page and advisor entry.
- **From the film work:** a fault row for a painted cut-out that flickers where it passes through another surface, a caption contrast check on the brightest frame, pixel flashes recoloured for films that are not pixel art, and depth on a cut-out card from the layered holo recipe.

## 3.83.0

- **Music, songs and sound you can see: 111 finds built, free and offline.** Eight abilities, each with a guide section and credits:
  - **A score in notes** (`scripts/compose.mjs`): a plain score (chords, melody, drums) to a MIDI file, a 48 kHz WAV on built-in instruments (sine, triangle, square, saw, pulse, pluck) and a stem a part, with hits accented by the second; `read` gives a MIDI file's tempo map, notes, range and key; `hear` turns a hummed or played line into notes. `guides/sound.md`, "A score in notes".
  - **Songs on your own machine** (`scripts/music.mjs`): takes from any music engine (a ComfyUI song template such as ACE-Step, YuE or HeartMuLa, or a program in `ODYSSEUS_MUSIC_CMD`, such as acestep.cpp) ranked by length, silence, loudness and clipping, with a song card; `stems` splits vocals with Demucs; `find` picks a licence-safe track from the maker's own library by tempo and length, never one without a licence row.
  - **Song sections and cutting to the beat** (`scripts/beats.mjs`): `--sections` marks intro, verse, chorus or drop and outro with an energy line per bar; `cut` lays the clips on the beats, the stillest on the quiet parts and the most moving on the loudest. Tempo is now measured between hops (a 128 bpm track reads 128) and a silent song is refused instead of hanging.
  - **Music you can see** (`scripts/viz.mjs`): per-frame loudness, bands and hits as 0-1 data for code films and Blender; bars, wave, spectrum and circle visualisers; a falling-notes piano drawn from MIDI; every note as start and end frames to keyframe. `guides/vfx.md`, "Music you can see".
  - **Sung lyrics** (`scripts/lyrics.mjs`): the true lyric words timed to what whisper.cpp heard in the vocal, unheard words placed between their neighbours, a line with nothing heard named; karaoke `.ass` and `.srt`. `guides/captions.md`, "Sung lyrics".
  - **Singing voices** behind the consent gate: singer and voice-conversion models (DiffSinger, SoulX-Singer, DDSP-SVC, so-vits-svc) fed a guide vocal need the singer's yes on the rights sheet. `guides/local-ai.md`, "Singing voices".
  - **Driving a DAW** and **prompting a music model**: the MIDI and stems hand-off to REAPER, MuseScore, Ableton, Logic (paid ones opt-in); `make.mjs --lint --model suno|acestep` flags lyrics with no section tags, artist names, no tempo and no instruments. `ways.mjs` gains routes for cutting to the music, visuals, a DAW and sung lyrics.
- 48 finds filed under music moved to the themes they belong to (marked `moved_from` in `data/coverage.json`).
- Harness tests for every ability, and for each fix a fresh review found (an extensionless recording overwritten by `hear`, tempo changes and overlapping notes in MIDI, a stale take passed off as new, lyrics read as artist names).

## 3.82.1

- **Eight style kits, measured** (`guides/style-kits.md`): what each kit measured that Odysseus did not say, in our own words with a credit line: pinned keyframes for AI clips landed word by word (Zelva), the pixel science explainer finish and chiptune sounds (Science in 8-bit), the Zack D. Films lens, light, fill and hand-contact numbers, blocky game-world motion and framing, the night toy-world explainer (48 sub-frames per frame), the block diorama story reel in Blender, clipping someone else's stream with the rights first, and faceless stick-figure metaphor, list and compare reels. Six guides point to it.
- **The rest of the Ricks Clips kit** (by @caesarscales, MIT) is in `guides/flight.md`: the first frame shows the hook already happening, with a second visual beat by 2.5 s; the four shapes of a first sentence; the eight-step story skeleton (hook, context, mockery, escalation by time, "wait…?", twist, the explanation with one everyday analogy, a closing image); the voice numbers; and the ten points of a set that looks expensive. `guides/script.md` and `guides/blender.md` point to it.
- **Blender recipes guide** (`guides/blender-recipes.md`, new): 32 timed shot recipes in eight groups, six story-Short formats and 51 small story shots, each with its key still, light, finish and a Check, rewritten from the fuckscales Blender skill, The 4K Shot Recipe Library (@fuckscales) and The Blender Shot Book (no licences stated, so ideas and numbers only). `guides/blender.md` gains the view-transform pick, frames at 30 fps, helper functions, starting numbers for glass, x-ray, mist, bloom and depth of field, a light table in watts, more Blender 5 traps, five render-failure rows and "when what the maker sent is not enough". Lighting, camera, captions, editing, faults, direction, storyboard, rights and numbers guides each get their part.
- **Scales Blender MCP** (MIT) has a tool page (`guides/tools/scales-blender-mcp.md`) and an advisor entry: background renders with frames done and time left, the in-frame check, and how to build its bloom, vignette and haze by hand without it.
- **Product shots in Blender** (from kevinbadi/blender-skills, numbers and facts only): front check, turntables, product light in watts, HDRI by contact sheet, speed ramps made in the move, Meshy props through the API, Mixamo bone check, GLB export.
- **Hand-inked caricature stories** (from @AiwithVinay's method): five pictures per AI clip, the SHOT block, numbered contact grids, character IDs with age variants, cutting a story from multi-shot clips, and a still-picture story table.
- **Vox-like map explainers** (from the free finn-vox-maps kit, ideas and numbers only): five looks cut every 2.5 to 5.5 s, tilted-map camera numbers and tilt-shift band, map palettes, map labels and number panels, a 102 bpm bed with paper-flip and pin cues, tile and true-area maths for three.js, and five map checks in the QA list.
- **Roblox Studio story Shorts** (`guides/roblox.md`, new, from laSenu/roblox-in-this-town, MIT): the eight-step rule story, building places from store kits with their own people, R6 casts from code and a drawn face set, the player-camera numbers and 9:16 safe box, frame-by-frame capture over Studio's MCP, Kokoro voice with word times, and measured checks. Tool page and advisor entry; Odysseus's -14 LUFS and caption band win where the kit differs.
- **Prompt methods** (from samuxbuilds/awesome-prompts, MIT, rewritten): one still turned into a keyframe sheet (`guides/storyboard.md`), editing a still in four parts before animating it (`guides/ai-video.md`), and a thumbnail brief in fixed fields (`guides/publishing.md`).
- **Seven more signature shots** (83 to 90 in `scripts/shots.json`): scale reveal, reflection reveal, X-ray reveal, shatter reveal, exploded view, odd one out and turntable, each with framing, lens, light, the move, the Blender, code, ffmpeg and AI routes, each department's part and its reject line; match cut, foreground wipe, 2.5D parallax, tilt-shift, light sweep, time-lapse and invisible cut get Blender and timing details from the shot PDFs.
- **Seen, worked out or guessed** (`guides/remake.md`, `parts/loop.md`): every claim in a video study is tagged, open questions go under Unknowns, a study is not done while one is open, and `compare` never re-runs on an unchanged build. Ideas from morluto/rea (MIT), which reads software, not video; it has an optional tool page (`guides/tools/rea.md`) for "how does this site or app do it".

## 3.82.0

- **Signature shots: 83 named camera, lens, time, framing, edit and light tricks, each written the way Odysseus makes it.** `scripts/shots.json` holds the dolly zoom, bullet time, super-speed, speed ramp, freeze frame, slow motion, step print, time-lapse, hyperlapse, stop-motion, split diopter, SnorriCam, forced perspective, rack focus, tilt-shift, fisheye, anamorphic, shallow focus, silhouette, probe lens, oner with hidden cuts, whip pan, 360 orbit, arc, crash zoom, push and pull, trucking, reveals, handheld, Steadicam, crane, Russian arm, cable cam, FPV fly-through, motion control, glambot, product splash, Dutch angle, top-down, worm's-eye, POV, frame within a frame, thirds and symmetry, match, smash, J and L cuts, and more the maker's list did not name (establishing, insert, over-the-shoulder, shot-reverse-shot, one-point perspective, planimetric, Demme close-up, Spielberg face, mirror shot, 9:16 framing, barrel roll, push-through, foreground wipe, 2.5D parallax, impact shake, lens whack, snap focus, punch-in, jump cut, cross-cut, montage, cutaway, cut on action, eye-trace cut, split screen, iris wipe, invisible cut, dissolve, practicals, light sweep, lightning, god rays, colour shift, light leaks). Each entry: what it says and when not to use it, framing, frame rate and blur, lens, light, the move as numbers, how to make it in Blender, a code film, ffmpeg and an AI prompt, each department's part, and what to reject.
  - `camera.mjs --shot <name|list>` prints a recipe; `--shot dolly-zoom --from 24mm@2m --to 70mm` gives the end distance (5.83 m) so the subject keeps its size; `--pick <feeling>` lists the signature shots that fit.
  - A SHOT line names one with `sig: <name>`. `camera.mjs --check` refuses an unknown name and more than one big shot without a `# signature:` reason.
  - Agents: the cinematographer's brief points to the library; the light, make, VFX, edit, sound and finish briefs list their part of every named shot with its reject-if. `guides/camera.md` has a "Signature shots" table; editing, lighting and VFX guides point to it.
  - `camera.mjs --test` and three harness tests.

## 3.81.0

- **AI pictures, video and music on the maker's own graphics card, free.** New `scripts/local.mjs` and `guides/local-ai.md`. `local.mjs check` names the card and its memory, says which open models fit it (Wan 2.2, FLUX.1 schnell, Z-Image, Qwen-Image, LTX-2.3, ACE-Step 1.5), finds ComfyUI folders and their models, flags models bigger than the card and lists the add-ons installed. `local.mjs run` sends a ComfyUI workflow (API format) with `--set`, `--seed` and `--upload`, waits, saves every picture, video and audio file and writes `local-run.json` with the models used, for the rights sheet. `local.mjs sd` runs stable-diffusion.cpp (one program, no Python). The guide holds a licence table checked 2026-12-10 (HunyuanVideo not in the EU, UK or South Korea; MiniMax H3 not there or in the USA; LTX-2.3 paid above $10M a year) and safety rules for add-ons and model files. `ways.mjs` offers "Local AI" as a route and as the free way for pictures, moving footage and music. The harness test runs a workflow end to end against a stand-in ComfyUI.
- **Every local AI find from the gap report built, credited and tested against the stand-in** (status "built but not yet tried" until a real run). Templates with named slots, batches and sweeps; character LoRAs (`lora.mjs`: dataset, config per card size, consent for real people); face repair (`facefix.mjs`); upscale last with frame, fps and face checks; local voices with a length check and a consent gate for cloned voices; talking heads cut at pauses on whole frames (`local.mjs talk`); recasting a person (`swap`, consent and footage rows); Civitai models (`fetch`: no pickle files, scanned only, licence against `--money`, download only on `--yes yes`, streamed and hashed); long takes (`chain`, `seams`, `--redo`, `--loop`); fixing one part of a still (`--mask`, `--pose`) and comic or board panels (`panels.mjs`); acting it yourself and camera moves from `blockout.mjs` (driving clips only when the rights sheet clears them); special masters (`masters.mjs`: VR, 360, HDR10, ACES); game art (`sprites.mjs`); 3D props (`glb.mjs`); frame interpolation on request with a reason (`fit.mjs smooth --why`); takes side by side, settings read back from pictures, prompt profiles per model and a sentence per frame (`takes`, `refs.mjs match`, `make.mjs --lint --model`, `describe`).
- **Rights rows are read cell by cell:** an exact name or file, a yes, and any word saying no ("refused", "pending", "unlicensed", "not my own") makes the row a no. Voice and motion guards look at the whole workflow, not only slot names.

## 3.80.0

- **The summit has a check.** `data/coverage.json` lists every find from the December 2026 gap report that Odysseus must build (175 show stoppers, 229 gaps, 4 old but valuable, 2,008 partly covered: 2,416 repos), each with its status (open, built, built but not yet tried, skipped) and the ability that covers it. `node tools/coverage.mjs` counts them and refuses a built find whose script or guide heading does not exist, code taken from a GPL or unlicensed repo, a skip without the maker's signoff, and a repo listed twice; `--summit` also refuses while any find is open, and `--theme <name>` lists a theme's open finds. `ready.mjs` runs it. Every theme of the summit plan fills its rows; the summit is `coverage.mjs --summit` passing.

## 3.79.0
- **Megamind: the brain grows a graph as Odysseus works.** Graph tables in brain.sqlite (an old brain upgrades in place). Every check refusal, watchdog note, maker OK or redo, fix, lesson, study and result is a node, linked to its project, stage, style, tool and check, each link marked seen, inferred or unsure with its source. Pure code, no model calls. Guide: `guides/megamind.md`.
  - **The watchdog guards memory:** what a stage learns waits in a tray until the watchdog's yes; recall never reads the tray. Send-backs are stored at once.
  - **Promise check** in every watchdog review: a changed pick without the maker's yes (`project.mjs pick ... --yes`), the open-close method, the style against the Look slug, the voice, length and shape, an adopted study. "promised X, made Y" goes back; what code cannot check is UNCHECKED.
  - **Every brief ends with "Megamind remembers"** (12 lines at most: the fault, its fix, the check that catches it); `wake.mjs` prints one Megamind line. Old faults fade (30-day half-life) unless they recur; approved lessons never fade.
  - **The quality ladder, 240p to Sphere:** each finished film is scored (a fault already known costs double) and the rung is the average of the last 3. `megamind.mjs ladder`.
- **The Lab (professor mode): `scripts/lab.mjs <link | file | still | frames folder>`.** Studies a spectacular reference frame by frame: each shot's camera curve from pathcheck (hold, linear, ease-in, ease-out, ease-in-out, overshoot-spring, shake; `motion.json`, `motion.png`), grade, grain, vignette, depth of field, key side and palette, on-screen text from OCR (on, off, size, place, motion), and sound onsets (hit, whoosh, riser, music beat, voice) with their ms offset to the cut. `LAB.md` then lists how each shot was probably made, each claim DATA or GUESS, with a toolbox tool, techniques that worked before first. Guide: `guides/lab.md`.
  - `lab.mjs test <lab> <shot> <attempt>`: one table of tolerances, exit 2 on a miss, "change the approach" after three misses. `better`: a match and a better target per measure, picked by the maker. `plan --project`: PLAN.md with the hardest shot as the pilot, the road, and prices stated, never spent.
  - Layers: a designed frame is not one camera. Each shot splits into designed-page and full-frame-picture phases; on a page, the static background and each moving region are read on their own (a card sliding with its curve and overshoot, a card scaling into the picture, text changing in place), with no lighting read on a flat page. Tools go by technique family (text to kinetic-reel/hyperframes, layout motion to hyperframes/motion-doctrine/openmotion, camera to blender, grade to the colour guide), never a character or reel-rules skill.
  - What the Lab learns (study, technique, tool, result) waits in Megamind's tray until the watchdog's yes; the tray now carries link ops. Web pages go to the `reanimate` skill.
  - New `scripts/megamind.mjs`: status, recall, fault, fix, link, alias, ingest (the delivery gate's audit.json), tray, health, path, explain, rate, reflect (MEGAMIND-LESSONS.md), report, graph (one self-contained page), test. The harness now runs on a throwaway brain.

## 3.78.0
- **Blind-spot audit: 20 faults planted in a finished Short, 8 passed every check; now all are caught.** Three ways in: every check read in code, every fault that ever reached the maker matched to a check, and the planted-fault test. Fixed:
  - **`delivercheck.mjs`** now also checks the file spec (platform size or `--size`, `--fps`, a constant frame rate, progressive frames), that every sound channel carries sound, loudness within 1.5 LU, and lip sync against the project's mix (`--mix`, to the millisecond). A 200 ms late track, a dead stereo side, 720p, 25 fps, variable rate and interlaced files all passed before.
  - **New `picturecheck.mjs`:** DARK (an empty near-black stretch, a cast warped out), VOID (a flat top third: a gradient sky or black void), EDGE (letterbox, a shake strip), TINT (a colour jump inside a shot); `--fringe <folder>` finds white halos on cutouts before render. No false alarms on four finished films; it flagged a real 0.6 s drop-out in Dune Part Two at 20.5 s.
  - **New `bandcheck.mjs`:** CAPTIONBAND (the caption band blurred or garbled), WATERMARK (the channel's mark read by OCR in its band; no OCR is a fail, never a pass).
  - **Names and captions:** `transcript.mjs`'s name check never worked (it read `Name:`, say.md writes `Name = sound`); every say.md name is now listened for in the voice. `captions.mjs --check` fails on a name or number spelled differently from the script.
  - **A check that did not run is not a pass:** the watchdog lists skipped tools (no model, offline) under UNCHECKED and refuses its yes until each is named; a film with no sound fails finish unless project.json says `"silent": true`; `qc --strict-safe` without OCR fails; light mode refuses on any frame-audit error, runs the flashing check, and refuses to ship without captions when libass is missing.
  - **Overrides need a reason:** `project.mjs done <stage>` passes a failing check only with `--because "..."`, shown in status; `--force` on the watchdog and the gate needs `--because`, logged to watchdog/overrides.md; a second opinion must quote a time or a line; a department's evidence needs a number with a unit or a file. The edit stage runs `pace.mjs`; the sound stage runs `sounddesign.mjs check`.
  - **The send gate** (`deliver_gate`, outside this repo) now also runs soundcheck, score's jitter/stutter/blend lines, picturecheck and bandcheck, requires a reason on every planned moment, and refuses a rigid proof older than the video.
  - **A check that hangs is not a pass:** the send gate gives every check 15 minutes (`GATE_LIMIT_S`); score.mjs sat idle 1.5 h on one planted fault and the gate waited with it. A timeout now fails as HUNG.
  - **Brain recall ranks by keyword** (BM25 in `brain-store.js` `rank()`): rare words outweigh common ones, "rendering" finds "render", every note is searched (was the newest 500), and approved lessons that match come first.
  - **Open and close loops, a new viral style** (`script.mjs --method open-close`), studied frame by frame from a 54.6 s podcast Short: every line answers the last question and opens the next, a loop about every 3 s. Its exact look is written down for copying (rounded podcast card, red key-word caption, ink pictogram timeline, red open ring). `--check --story` reads `[OPEN: x]` / `[CLOSE: x]` and fails a question never answered or an answer that opens nothing. `guides/script.md` gains a **viral styles menu** (triple hook, modern arc, open-close, dopamine ladder, but-therefore, mystery, escalation), and SKILL.md says to show it whenever the maker asks which viral style to use.
  - **ffmpeg note:** sound starting with pure digital silence hung ffmpeg 9.1's AAC encoder three times; lay a noise floor instead (guides/tools/ffmpeg.md).



- **What we took from make-the-film (JamesDimachkie, 2026).** Studied end to end; its five-step loop mostly matches ours (two-sentence causal story = "but and therefore", proof the biggest doubt = the hardest-shot test, workprint = the animatic). The gaps it showed, now filled:
  - **`delivercheck.mjs`: the delivered file, measured.** Decodes every packet (`-xerror`), compares the picture with the planned length, checks the sound starts and ends with the picture within a frame, and measures true peak on the encoded sound (AAC peaks above the WAV it came from: a phone copy of the BTK Short went from -1.4 to -1.1 dBTP). Always prints that numbers cannot hear balance or feel. Caught a planted sound track 4.3 s short that every other check passed.
  - **Audit guide:** full-length sheets (`sheet-%03d.jpg`; one 12x12 sheet silently stops at 2:24 of a long form), the places films break looked at on purpose (first and last frame, both sides of every cut, fastest motion at full delivery size, small text; a sharp still hides motion faults), the seams where two ways of making meet, keeping the first workprint to judge later passes, and saying what was checked and what was unheard at hand-over.
- **What we took from sculta (wrong-nebula, GPL 3).** Ideas only, never its code (GPL would bind Odysseus). The Blender placement audit (`audit_placement`, used by `bkit.mjs check`) now lists an object whose bottom sits on another object's top, footprints overlapping, as `resting` with what it rests on, not as floating: a cup on a table no longer has to be put in `--ignore`, where a lid really hovering above its box used to go out with it. Self-test adds a mug on a pillar. New `guides/tools/sculta.md`: when to reach for it (an exact mechanical prop: gears, a lock, a threaded part), when not (everything else; Blender stays the pipeline), and that its clean lint passed a lamp handle hung 5 mm over its cap.
  - **`tools/check.mjs`:** every relative link in the skill opens (beside the file or under `docs/img`), and no Windows user folder, GitHub token, API key or private key ships in it.

## 3.77.0

- **Revisions rebuild only what changed** (from studying sculta's goal planner). New `rebuild.mjs`: a `rebuild.json` recipe names each product (render, overlay, mix, final), its command and its inputs. `plan` works back from the goals, fingerprints every input and lists the stale steps with the reason (an input changed, the command changed, the output was patched by hand, a step before it will rebuild); `run` builds only those and what follows them, in order, through `watch.mjs` where marked, and reuses the rest. A failed step stops the run and stays stale. Receipts live in `.rebuild/`, and every built output gets the build record `provenance.mjs check` reads. Silent when nothing changed: one line. Self-test in the harness.
- **Fast revisions** section in `guides/remotion.md`: test a fix on its frame range, keep `public/` small (Remotion copies it on every render), splice a re-rendered stretch instead of re-rendering the film.
- **Check you have all of it.** SKILL.md now ends with `End of SKILL.md.`; an agent whose copy lacks the line (a summary or a cut-short reload) reads the file before acting.
- **`llms.txt`** at the repo root: a short machine-readable index of where to start, what to run and which checks matter.

## 3.76.0

Five lessons from finishing the Ramayana Part 1 Short, made generic:

- **A path flag gets a second opinion from the source** (`scripts/pathcheck.mjs --source render.mp4`, guides/audit.md 1c). Every final frame is matched to its own source-render frame by sub-pixel phase correlation (crop row picked where the two agree best, the first frame after a seek skipped, cuts and unreadable frames split out, each reading the median of 5 frames). Source clean and a smooth drift with no step of 0.15 px a frame: "checker misread", with the numbers and a line ready for the planned list. A step: a REAL SLIP made after the render. The flag in the source too: fix the render. It also says when final and source cut on different frames. On the delivered Part 1 it returns "checker misread" for both the 27.8 s and 71.57 s flags, the verdicts that took hours by hand. Self-test: `node scripts/pathcheck.mjs test`.
- **Overlay grain follows the picture** (`scripts/grainhold.mjs`, guides/audit.md 1b, guides/remotion.md): the picture's own move per frame decides; grain holds on runs of 6+ frames moving under the limit, keeps moving through identical frames mid-film (else FREEZE) and stays held on a still end card (else REPEAT). Writes one grain frame per film frame for the overlay. Self-test: `node scripts/grainhold.mjs test`.
- **Planned moments need evidence** (`scripts/planned.mjs`, read by framegate, motioncheck, pathcheck, wobblecheck, rigidcheck and fit ghosts). Every exception says what was checked (`--planned "12.3=strike flash, frame strip checked"`, a planned.json of `{ t, why }`, or times with a `planned.why.txt` beside them); a bare time is refused, and so are "noise", "threshold edge" and "looks fine". A one-word reason is accepted only when it names an edit event (cut, flash, fade, title, caption), as a generator writes from the scene's own timing file. The real Part 1 list (640 moments) reads clean. Self-test: `node scripts/planned.mjs test`.
- **Still things proven without the characters** (`scripts/rigidcheck.mjs`, guides/audit.md 1c, the maker's yes): the film rendered again with its cast hidden must show a clean camera path, nothing stepping on twos, and every tile-kick place stepped through by eye; the delivery gate needs its RIGID PASS. The tile check on a finished film became a pointer, because it reads characters on twos and two depths in one tile as kicks; a kick is now also confirmed in the tile's four quarters, and a tile too plain to confirm is listed as TILE-EDGE to look at.
  `rigidcheck.mjs` now has a self-test (`node scripts/rigidcheck.mjs test`) and refuses a planned list without reasons.
- **A storyboard in code from the cutouts** (`scripts/cutboard.mjs`, guides/storyboard.md): `pins.md` plus a cutout folder gives one frame per shot (a colour per set, the cast in pose and position, time, place and words), a contact sheet and `board.html`, with ffmpeg only: free, no image model. Ramayana Part 2's 51 shots board in under 10 s. Self-test: `node scripts/cutboard.mjs test`.
- `scripts/phase.js`: the phase correlation shared by pathcheck --source and grainhold.
- **Checkers no longer hang when run inside another checker.** motioncheck, pathcheck, wobblecheck and rigidcheck set their exit code and end on their own instead of calling process.exit() with output still in a pipe, and ffmpeg runs with -nostdin: nested under rigidcheck, wobblecheck stuck at exit about 1 run in 8 (40 of 40 stress runs pass now).

## 3.75.0

- **Pixel and paper styles get a free way to be made in code.** Two open-source (MIT) skills by xikhar join the tool advisor with a guide each: **pixelcore** (`guides/tools/pixelcore.md`), a WebGL2 engine that makes lit, layered pixel loops, playable levels and character sheets, light computed and snapped to a palette, for the 13 pixel styles; and **papercraft** (`guides/tools/papercraft.md`), pop-up paper dioramas built in three.js and rendered to a Reel, square or 4K with paper sounds, for the 12 paper, pop-up and diorama styles. **Papertrails**, the playable paper world papercraft was distilled from, is the quality bar for those styles and, with its licence line, a source of background plates. `advise.mjs` offers all three when the job names pixel or paper work.
- **The launch film says 5,021.** The opening line was re-voiced in the same Fish voice, the old line lifted out of the mix with voice separation so the music under it stays, and the counter re-rendered (`docs/films/launch.mp4`).

## 3.74.2

- **A/B taste check: a kept opening makes the hook a tie.** Tried for real: the Odyssey Short rewritten on two blind critics' notes, then judged blind against the posted version. Both critics picked the rewrite (6 of 6 and 4 of 6) and both said the hook was really a tie, since the two open with the same lines. When both scripts open with the same two sentences, the brief now asks for "HOOK: tie" and a rewrite needs three of the other five qualities.

## 3.74.1

- **The taste check numbers sentences, not lines.** Tried on a real posted script written as one paragraph, the critic saw a single "L1", so the swipe point and the first-fifth rule meant nothing. `taste.mjs` now numbers one sentence per line. Two blind critics then read the Odyssey Short independently and agreed on the swipe line, the best line, the weakest line and the verdict.

## 3.74.0

- **The taste check** (`taste.mjs`): a blind critic judges whether a script is good, not only understood (the cold read) or rule-abiding (`script.mjs --check`). Six qualities scored 1 to 5 (hook, specific detail, surprise, voice, earned ending, tightness), each with the quoted line that earned it; plus the line where they would swipe, the best and weakest lines, and SHIP or REWRITE.
  - `taste.mjs check` refuses a quality under 3, an average under 3.5, a swipe in the first fifth, a REWRITE, a review older than the script, and any score whose quote is not really in the script, so an unread review fails like a weak script.
  - `--against old.txt` runs a blind A/B in shuffled order: a rewrite passes only if it wins the hook and at least four of the six qualities.
  - The watchdog runs it at the script stage beside the cold read; the script gate and a new "blind critic" role in the script department require it; four harness tests keep it working.

## 3.73.2

- **The checks pass every time, not just most of the time.** Of the last 60 red checks, none was a broken test still on main: they were Mac jobs cancelled before a Mac machine was free (19), generated pages committed without a rebuild (20), and test failures already fixed in 3.69.0 and 3.71.0.
  - Checks now run on pull requests and on main only, not on every branch and backup push, so the Mac queue no longer overflows. A newer push to a pull request replaces its older run; runs on main always finish. Each test machine has a 30-minute limit.
  - `node tools/ready.mjs` rebuilds every generated file (the gallery, guides, plugin files, README and the home page) and runs the checks; `--full` adds the harness test. It names any file that changed when rebuilt.
  - A push hook (`.githooks/pre-push`, on with `git config core.hooksPath .githooks`) runs it and stops a push whose generated files are stale, so the build and site checks cannot go red for that reason.
  - CLAUDE.md: use `ready.mjs --full` before merging, turn on the hook once per clone, and open a pull request to have a branch checked.

## 3.73.1

- **The explainer curve's build beat names its twist** (scripts/methods.json, `script.mjs --method explainer-curve`): put the parts together, then the twist and the fix, with the twist stated itself (its number or picture), never a stock "But here's the catch". The same rule is now in the explainer house style (explainer-shorts/style.md), where the stock line had been written into 7 of 19 scripts.

## 3.73.0

- **Words that do not sound AI-written** (guides/humanize.md, `scripts/humanize.mjs`): the 23 patterns of blader/humanizer 4.0.0 (MIT, by Siqi Chen, copied with its licence in `scripts/humanizer/`) for everything a viewer hears or reads: voiceover, dialogue, captions, titles, descriptions, posts and replies. `humanize.mjs check` finds them (not-X-but-Y, one-line closers, staged run-ups such as "here's the catch", arguing with no one, forced triads, dashes, stock words, inflated significance, borrowed authority, chatbot residue) and gives the humanizer's verdict: patterns 1 to 5 need a rewrite on one sighting, weak ones only beside another tell, dialogue and replies are informal. The guide is the rewrite method: around each point, every fact kept, read aloud, the maker's voice.md first.
- **Made for spoken video:** reads SEE / HEAR scripts and screenplay dialogue; a contrast in the hook or a labelled snapback, headfake or rehook is allowed once a beat; a row of words each cut to its own picture, a list of names and short sentences with verbs are not flagged as fragments; `*emphasis*` marks are read as words; a habit in the maker's voice.md (dashes) is not a tell.
- **Wired in:** `script.mjs --check`, `promote.mjs --check`, the watchdog's script review and the script stage's gate run it; the writer, packager, publisher and promoter briefs require it for scripts, titles, descriptions and replies. The harness now runs the humanize and Blender kit self-tests.

## 3.72.0

- **The Blender kit** (`scripts/bkit.mjs`, guides/blender.md "The Blender kit"): 137 checked Blender tools in ten groups (check, render, shot, anim, gpencil, edit, track, rig, physics, build), from the MIT add-on of MifBlender 1.5.4, copied unchanged with its licence (`scripts/blender/SOURCE.md`). Each tool refuses a wrong value with the reason, reads the scene back after it writes, and is one undo step. They run in headless Blender (`run`, `calls`) or through a Blender connector (`connector` prints the Python); nothing is installed in Blender. The book (no edited copies allowed) and the non-open-source MCP server are left out.
- **A check before every render** (`bkit.mjs check <shot>.blend --cast ... --key <key still>`, guides/blender.md "Test still, then render" step 2): an actor outside the frame or hidden behind a prop, anything floating or sunk, faces in one plane that flicker, a scene that would render black and why, an unwritable output folder, exposure far off, the render time against the three-hour budget, and a quarter-size still scored against the approved key still with an overlay. Exits 2 on a fault. `bkit.mjs test` builds a scene with five planted faults and fails unless all five are caught.

## 3.71.0

- **Zero tolerance for jitter, region by region** (`scripts/wobblecheck.mjs`, guides/audit.md 1c, the maker's rule: "even the tiniest should be fixed, then again big ones need it too"). The frame is checked tile by tile at 480 px: TILE-KICK (one region leaves its smooth path for a frame, limit 0.25 px) and TILE-TWOS (a region's lines or texture redrawn on twos against a camera on ones). A flag is never waved through as "sub-pixel" or "noise": the suspected cause is switched off on the same frames and both are measured. Learned when a Short passed the whole-frame checks while its kings' stools juddered from an outline boil on twos (proven: 3x smoother without it) and every strike word carried a 14.5 Hz shake that flipped every frame.
- **Faults too small to see are measured** (`scripts/motioncheck.mjs`, guides/audit.md 1b): CADENCE (grain, a texture or an overlay stepping on 2s/3s/4s, every p-th frame changing 1.5x+ the rest), REPEAT (one frame shown twice in a move), POP (the set flashes before the cast, part of the frame changing 4x+ after a cut) and FREEZE, each with its number, planned moments in planned.json, exit 2 on anything unplanned. Learned when a Short's grain stepped on 3s across the whole film and passed the flash check, a 1 fps sheet and spot frames.
- **Series that feel like one show** (`guides/series.md`, linked from kits.md and the skill's map): each episode pays the last one's open promise in its first 10 s, opens with a recap of 3 s at most from old frames, ends on a question, keeps the cast and say sheet locked, gives each main character a sound motif, carries one running map, and uses one cover layout. Epics get a bible, a world built once and a pilot first. **The quality ladder**: 1080p clean, 2K the characters act, 4K it is directed, IMAX a world, each with the test a viewer passes.
- **The linked-folder test speaks on every Node**: on Node older than 22.5 the tool picker gives its plain "needs Node 22.5" refusal, and the harness now expects that there instead of failing the Check on Node 18.

## 3.70.2

- **The cold read counts a time range once**: a stranger who writes `0:20-0:26` was lost at one moment, not two, so a reader lost at a range and one other point is no longer refused as lost three times.
- **A channel's first video keeps the length the maker set**: `loop.mjs channel --seconds 90` puts that length (1-3 min) first in the options, so the first video, with no results yet to learn from, is not pushed to the platform's default.

## 3.70.1

- **Crew cards on the craft heads**: the stunt, fight, costume, makeup, hair, prosthetics, VFX, composer and music editor roles carry their greats (Borrow a method), and the adaptation writer borrows from the writers. The costume designer now lives only in the costume craft and the special effects supervisor only in VFX, so neither is listed twice.

## 3.70.0

- **Writers** (`crew.mjs --writer`, `script.mjs --check script.txt --writer <id>`): 18 writers' working rules held against a script. Chekhov, Hemingway, Vonnegut, Orwell, Elmore Leonard, Twain, Carver, Le Guin, Saunders, Didion, Ephron, Billy Wilder, Sorkin, McKee, the Pixar story rules, Poe, Aristotle and Rod Serling. Measured rules can fail the check: Chekhov's a warm-up opening, named feelings, a spelled-out moral; Hemingway's long sentences and adverbs; Orwell's worn phrases, long words, filler and passives; Leonard's weather openings, exclamation marks and "suddenly". The rest are eye rules listed beside them. The script guide shows how.
- **Every department's greats** (`crew.mjs list`): crew cards for editors (Murch, Schoonmaker, Kahn, Menke, Sixel, Dede Allen, Joe Walker), production designers, a set decorator, costume designers, make-up, sound designers and mixers, colourists, stunts, practical and visual effects, casting directors, producers and second unit. Methods to borrow, never shots, designs or lines to copy.
- **Four new roles** in the departments: costume designer (crew), set decorator (look), second unit director (camera), special effects supervisor (make). Roles with crew cards now say "Borrow a method: crew.mjs --<kind> list" on the department sheet and in the brief.

## 3.69.0

The storybook test shot (an 8 s orbit round a painted clockmaker, 2026-12-09) was made by hand around Odysseus. Its steps are now part of the skill:

- **Grey-box camera moves** (scripts/blockout.mjs): a small JSON (room and window, boxes, stand-ins, camera path, length, fps) becomes a headless Blender script, a camera-move mp4 for a video reference, and its first and last frames. Paths: orbit, push in, pull out, truck, pan, crane, static, keyed on every frame so an orbit keeps its arc. A foreground pillar is sized to fill the frame for a pillar wipe; the camera passes it at full speed and the script reports when the wipe starts and ends. It refuses what a reference video cannot be (under 24 fps, under 2 s or over 30 s).
- **The camera-reference route** (guides/ai-video.md, "Camera reference"; guides/blender.md): blockout, start frame painted over the first frame with the character sheet, Seedance 2.5 with image and video references and a prompt that says what each controls, the pillar-wipe join, and the real prices (4,160 credits for 8 s at 720p with one video reference, 8,640 at 1080p; 4,530 for the whole test shot).
- **A fuller drafted breakdown** (brain.mjs study): the draft from 3.65.0 now also gives the shot rhythm (first third against last third), the held shot, a likely end card, shots that return to an earlier look, repeated phrases, the light key, the title, the like rate and how often something new happens, every line marked (auto).
- **The series bible as one file** (scripts/series.mjs, guides/kits.md): series.json holds the style prompt, the character and location cards word for word, the approved reference pictures, the clip price and each episode's shot list. `check` refuses blank cards, unapproved or missing pictures and shots naming someone not in the bible; `budget` totals clips × price × expected retakes per episode; `episode` writes each episode's brief from the bible and refuses until the maker has said yes to the budget. `loop.mjs channel --kind series` now makes series.json.
- **blockout.mjs and series.mjs start through a linked folder too**: their start check now compares real paths, which the harness test asks of every script.

## 3.68.0

- **Updates find main, not only the last tag**: `update.mjs` read only release tags, so a maker on 3.55.0 heard "newest" while main was at 3.66.0. It now reads main's VERSION too and installs from main when main is ahead. A copy installed by Claude Code's plugin manager is no longer overwritten in place: the updater prints the two `claude plugin` commands instead.
- **A linked skill folder is tested on every system**: the harness test runs toolbox, captions, edit and ways through a symlink (a junction on Windows), and refuses any script whose start check compares paths without resolving links. It fails on the old bug.
- **Prices are remembered**: every `spend.mjs --add` also goes into the brain's `prices.jsonl`; `spend.mjs --price "seedance 720p"` gives what a tool really cost before, across projects; `--quoted` says out loud when a quote missed by more than 20% (the storybook clip was quoted from a table and a video reference doubled it). guides/models.md points to both.

## 3.67.0

- **Every award has a head, and every head has a tree.** Ten craft agents join the 28, each working inside a host stage: director (Best Director, and the cinematic designer who holds the overall feel), performance (lead, supporting, ensemble, voice and animation acting), stunts (Best Stunt Design, from 2028), choreography, costume, makeup and hair, VFX, score (Best Original Score, plus soundtrack and music supervision), voice (voice-over and motion capture) and song. A craft is listed only when the film needs it, judged from the script, the cast and the pins.
- **Three levels, reporting up in a loop.** Every role (sub-agent) now has its tasks (sub-sub-agents): gather, do, measure, audit, then a review that reports to the head and is refused while any task under it is open. Sound is split into design, Foley, mixing and mastering, each with its own tasks. `agents.mjs tree <stage> <folder>` exits 2 until the stage's whole tree, and every craft it hosts, is closed; the watchdog refuses the stage on it.
- **The awards map** (guides/departments.md): the 28 agents answer to Best Picture and the category rules (producer), Original and Adapted Screenplay (a new adaptation writer), Casting and Ensemble, Cinematography, Editing, Production Design, Sound, Poster and Trailer (the thumbnail, packager), Title Design (the release kit, publisher), and the Sci-Tech, Humanitarian and Thalberg awards.

## 3.66.0

- **The audit follows the plan**: the watchdog now holds every stage to the pins, the cast sheets and the strict order. At the board it runs `pins.mjs check` (with the cast folder), writes `order.json` and runs `cast.mjs check`; a missing pins.md is a refusal. At edit, finish and package it measures the film against `order.json` (`pins.mjs verify` with a pin sheet), grades it in numbers (`score.mjs --order`), refuses blended frames (`fit.mjs ghosts`), checks the voice is in sync (`sync.mjs`, when sound/voice.* is there) and measures the sound (`soundcheck.mjs`, finish and package). A missing order.json is a refusal, not a skip.
- `guides/audit.md` gains step 0, *Against the plan first*: the same checks by hand, order is strict, every pin checked on the pin sheet, numbers decide.
- **Sound design, planned and measured** (scripts/sounddesign.mjs, guides/sound.md "Sound design"): `spot` turns the pins into a spotting sheet (every action heard, footsteps on the walk rhythm, a whoosh before each fast move, the next place heard 0.5 s before its cut, a riser then silence on a reveal, three layers on impacts, the pan from where the cast stands, one palette, thin shots under 3 sounds named). `check` measures the film: planned sounds within 2 frames (90 %), impacts layered across low, mid and high (60 %), no sample repeated unchanged more than 3 times, sounds panned to their side (70 %), planned silences, the voice's pocket in the music (3 dB in 1-4 kHz) and music ending on a tail. The sound designer agent and the sound stage now require it.

## 3.65.0

- **The tool picker reads links**: `toolbox.mjs pick <link>` reads the link's title, channel, tags and description and picks from those, and says plainly when nothing installed is made for it.
- **Studies no longer copy the wrong video**: `brain.mjs study` notices a video about another film (a tutorial, breakdown, making-of or reaction) and warns; `reverse` refuses to write targets from it until the film itself is studied with `--from`/`--to` (or `--whole` says the wrapper is the format).
- **The crew runs by itself**: every study drafts its breakdown from the numbers, beat by beat (each line said, with its time and shot) and under every heading, then prints the crew steps. The Scout corrects the draft after watching instead of starting from empty.

## 3.64.0

- **Pins** (scripts/pins.mjs, guides/pins.md): every shot planned to the frame. Each pin is an exact second fixing camera, light, words, who is where, body, face (eyes, mouth), background, objects and sound. One camera move per shot. Pins are spaced by kind (talk every 3 s, normal every 1.5 s, action two a second) with a longest hold per kind (6, 4, 2.5 s; model-made 3 s). Two shots in a row may not share size and angle, and a spoken line needs a mouth shape. `order` stores the strict order; `verify` measures the delivered film against it (cuts within 2 frames, length, no extra cuts, edit order, a frame sheet per pin).
- **Cast sheets, required** (scripts/cast.mjs): one sheet per main character, side character and recurring model, with a fixed name and ID used by the script, board and pins, plus its pictures. The board stage refuses without them, without full pins and without a fresh order.
- **Timing fixer** (scripts/fit.mjs): stretches or squeezes a shot so events land on their planned frames by repeating or dropping real frames, never blending. It refuses speeds past 0.74-1.35x and holds that stutter; `ghosts` finds blended frames in any film.
- **Measured, not judged**: score.mjs grades sharpness, jitter, stutter, blended frames, dead stretches, shot length, jump cuts, cut timing and position against thresholds; soundcheck.mjs checks loudness, peaks, digital silence, hit density and the bed under a voice (12-26 dB) or leading without one; sync.mjs measures the voice and lip offset and drift to the frame. The finish stage refuses on any of them.
- **Clipping** (scripts/clips.mjs): ranks the best 20-60 s clips in a long video by numbers and cuts one frame-accurately, cropped to 9:16 on request.

## 3.63.0

- **Continuous-flight Shorts** (guides/flight.md, scripts/flight.mjs): the measured bar from a frame-by-frame study of 19 Ricks Clips Shorts (the free Ricks Clips style kit by @caesarscales, MIT). The targets: 95 % of frames moving, 4.5 % or fewer dead, 30 % of the picture moving, and a new composition every 2.2 s. Also seven motion layers, camera transitions, story-not-explainer titles, and sound blended under a voice (music about 20 dB down, foley and room tone always) or lifted without one. flight.mjs ports the kit's check to plain JavaScript with ffmpeg (block matching instead of optical flow).

## 3.62.1

- `make.mjs --code`: the prompt asks for movement on every beat (a held moment still breathes), after the delivery gate caught three dead holds in the test film.

## 3.62.0

- **make.mjs --code, tested on a real film.** A 16 s, 9:16 kinetic-type film about Chekhov's gun went from script to a clean frame audit (480 frames, no flags). The test found three faults, now fixed: [PLANT]/[PAYOFF] marks leaked into the voice lines and padded the timing (20 s instead of 16); a thin library style gave an empty design system (the prompt now adds the palette measured from the style's picture, its signature move and its avoid list from the film settings); and a figure built only from the material did not read, so the prompt now says a figure the viewer must recognise keeps a solid silhouette that the material marks. guides/code-film.md has a Tested section and the readable-figures pattern.

## 3.61.0

- **Making a game with Blender and Claude** (guides/game.md): pick the engine first (Godot by default: free, open source, plain-text scenes; Unity, Unreal, Bevy compared), grey box at true scale and walk it before modelling, one hero model through the whole pipeline first, then kits on a grid. Triangle and texture budgets by importance and distance, UVs and texel density, LOD steps, collision proxies, naming (SM_, SK_, MAT_, AN_, UCX_), export settings per engine with a 1 m reference cube, a Blender check to run before export, and what each genre stresses. The trailer comes from the same models through the film road. From the game half of arjun988/blender-skills (MIT), in our own words.

## 3.60.0

Compared with the 94 skills in arjun988/blender-skills (MIT). Odysseus already covered most of it (camera lenses, depth of field, AgX, bakes, turntables, the QA sheet, 21 of its 23 looks); its game-export skills (LOD, collision, Unity, Unreal, Godot) are out of scope for films. Taken over, in our own words:

- **Matching a reference has a pass mark** (guides/references.md): ten parts scored Match, Close or Miss, a pass at 8 of 10, one fix per Miss, and after three rounds the remaining gaps are shown to the maker instead of a fourth round.
- **guides/blender.md:** sets dressed in story clusters (3 to 7 props telling one small story, then stop; density by zone), Geometry Nodes scattering with a fixed seed, and the render passes to keep for the finish (Mist, Cryptomatte, Volume) with the compositor order.

## 3.59.0

- **4 new styles, 5,021 in all.** A list of 31 classic animation styles was checked against the library: 27 were already there. Added the four that were missing, each with its own picture (Magnific, Nano Banana 2, checked by eye), prompt, video note and measured palette: Erasure Animation (charcoal drawn, erased and redrawn on one sheet), Plexus (dots and lines), Chuckimation (toys tossed in from off-camera) and Animatronic Puppet Film (a practical robotic creature filmed in camera).

## 3.58.0

- **A film written as code by a model.** New `make.mjs --code script.txt --style <slug> [--bpm 120]` writes one prompt for a code model to write a whole film as one HTML page: one self-contained file drawn from render(t) with seeded randomness so it records frame by frame, a design system from the style, one material everything is made of, one idea per scene, each scene built out of the last (no crossfades), scenes timed from the script and rounded to whole bars with --bpm, text typed exactly, and a list of the choices made plus a frame strip at the end. The patterns come from reading the 703 prompts in awesome-opus5-5-videos (MIT). New guide guides/code-film.md; listed in guides/engines.md and the craft commands.

## 3.57.0

An audit compared what each stage promises with what the code enforces. Six promises were not enforced; now they are, each as a gate that a hand mark cannot skip:

- **Idea:** when claims.md exists (a channel), it must pass `niche.mjs audit`.
- **Board:** for model-made clips (prompts.md exists, or paid AI), every shot brief must pass `gate.mjs briefs`.
- **Look:** the still prompts in prompts.md must pass `make.mjs --lint --still` before any paid picture. `make.mjs --lint` now reads a prompts.md (the Start still lines with --still, the Motion lines without).
- **Make:** a clip that was never frame-audited keeps the stage open, not only a flagged one.
- **Finish:** the delivered file must have a build record that still holds (`provenance.mjs check`).
- **Publish and promote:** the file to post must pass `framegate.mjs handover`, and every file in out/ needs a fresh, clean frame audit before it goes out.
- The story-rules check from 3.56.0 is now a gate too: marking the script stage done by hand no longer skips it.

## 3.56.0

- **The story rules now block the script stage.** `script.mjs --check --story` exits 2 while a story rule fails (a plant never paid off, a payoff never planted, no plant marks, an ending that does not echo the opening, an info-dump, an all-a-dream ending). The script stage stays open and the watchdog refuses the script until it passes. Length, reading level and the maker's-words check stay warnings, so light-mode scripts are not blocked by them.

## 3.55.0

- **Reworded for today's models.** The model behind "sonnet" changed: the untouched 3.48.0 skill failed the same scenarios on it as the new one, so the rules are now stated more firmly. A returning maker gets three real style names; a missing tool always gets the two-way question (a cheaper tool online, or code) in that reply; a series gets its bible drafted in the first reply; a push to spend gets a real total through `spend.mjs --check` (with a rough price table in guides/models.md for a first quote); two hits never get a fresh-trend option; defaults are marked (default), never the maker's pick; the make agent names real shots, the plan agent invents no cap, call sheets carry real times, and a script with no notes is still drafted with [YOU: ...] gaps.
- **Numbers calibrated on approved films** (evals/calibration.md): true peak -1.0 dBTP, and tighten.mjs now cuts a sentence gap over 0.7 s on a vertical Short or 1.0 s on a wide talk (the borrowed 0.6 s cut normal pauses in pro edits).
- Five guide lines rewritten, test lines that contradicted the skill corrected, and the behaviour grader now writes its reason before its verdict. Behaviour on the wording just before the last fixes: Sonnet 38/48, Opus 45/48.

## 3.54.0

- **Story rules: 20 more, about 80 in all.** Added MacGuffin, motif, running gag, cold open, central dramatic question, framing device, flashback and flash-forward, scene and sequel, dilemma (the crisis choice), parallel action, unreliable narrator, character introduction, point of view, status, subtext, comic relief, pathetic fallacy and direct address, and two traps: plot armour and "it was all a dream".
- `script.mjs --check` warns when a script ends with "it was all a dream" or the hero waking up.

## 3.53.0

- **Story rules: the full list, in every script by default.** guides/script.md now has about 60 named story rules in six groups, each with what it does and how to use it in a video: set-up and payoff (Chekhov's gun, gunman and skill, foreshadowing, fair play, red herring, callback and bookend, conservation of detail, Sanderson's first law, no deus ex machina), shape (modern arc, three acts, Freytag, Fichtean curve, in medias res, hero's journey, Harmon's story circle, Save the Cat, Pixar story spine, kishōtenketsu, inciting incident, midpoint, all is lost, climax, denouement), tension (stakes, escalation, ticking clock, but and therefore, try-fail cycles, open loops, mystery box, Hitchcock's bomb, cliffhanger, rule of three, reversal, recognition, McKee's gap, value shift), character (want vs need, goal-motivation-conflict, the lie, flaw, agency, save the cat, arc, foil, villain), telling (show don't tell, iceberg, enter late leave early, Vonnegut's rules, kill your darlings, no info-dumps, promise of the premise, theme, contrast, unity of action, catharsis, Kuleshov) and the traps to avoid. Always rules hold for every script; pick rules are noted.
- `script.mjs --check` now also warns when the ending shares nothing with the opening (bookend) and on "as you know" info-dumps, and notes feelings named instead of shown and a story with no time limit (ticking clock).
- The writer agent, SKILL.md and parts/craft.md send every script through the list.

## 3.52.0

- **Chekhov's gun in every script, by default** (suggested by a maker whose first two scripts felt off until he asked for it). Whatever the shape (triple hook, modern arc, a director's beats), every detail the viewer is asked to notice must pay off later, and every payoff must be set up earlier. Writers mark them `[PLANT: x]` and `[PAYOFF: x]`; `script.mjs --check` names a plant that never pays off and a payoff that was never planted, and asks for marks on any script of 60 words or more. The writer agent, SKILL.md, parts/craft.md, the beat sheets (`script.mjs --method`) and guides/script.md all carry it.

## 3.51.0

- **Cinematographers** (Direction › Cinematographers, 5,017 styles): 16 new "Shot like ..." styles, each with its own picture, prompt, palette and video plan: Hoyte van Hoytema, Christopher Doyle, Vittorio Storaro, Gordon Willis, Janusz Kamiński, Greig Fraser, Bradford Young, Darius Khondji, Robert Richardson, Sven Nykvist, Conrad Hall, Rodrigo Prieto, Matthew Libatique, Harris Savides, Kazuo Miyagawa and Néstor Almendros. Roger Deakins silhouette and Emmanuel Lubezki roaming moved into the same group (same slugs).
- **Crew cards** (scripts/crew.json, `crew.mjs`): what a cinematographer or composer is known for, as methods to borrow, not frames or melodies to copy. 18 cinematographers (camera, light, colour, moves, avoid) and 22 composers (sound, methods, moves, suits, avoid). Composers have no style picture, because music has none; brief a music tool with the sound and moves, never the name. The direction guide lists both commands.

## 3.50.0

- **Four eye rows of guides/numbers.md are now measurements, free and local, each run by the watchdog and none installed without the maker's yes.** The Everest rule: every fault that can be measured is measured.
- **Retakes, fillers and dead gaps in talking footage** (`tighten.mjs <film> script.txt`): from the words as heard, it lists a sentence said again within 10 s (the last take wins; a line the script itself repeats is kept), an um, an uh or a cut-off word, a word said twice that the script does not double, and every silence over 0.6 s inside the speech. A pause before a number word and a `[beat]` the script marks stay. It prints a cut list with 0.15 s of air on a vertical film and 0.30 s on a wide one, and 0.05 s before the next word, so no first word is clipped; `--check` refuses on the edit when anything is left in talking footage (pipeline talk, footage or film) and says "not judged" for any other film. Word times come from whisperX when the Python in ODYSSEUS_PY has it and its models are already here (offline, never a download), else whisper.cpp through `transcript.mjs`. whisper.cpp's own word times swallow the pauses (one "the" spanning 2 s on a test line), so whisperX is the one that hears a gap; on a recorded line with a false start and a 2.5 s gap it found both, and nothing else.
- **The loop seam** (`review.mjs film --loop`): the step from the last frame back to the first may be no more than twice the median step between frames, or 1.5 times its neighbours (frame 0 to 1, last-but-one to last). A jump is refused. The watchdog runs it on edit and finish when the brief's Length and shape or Look says loop, or project.json says `loop`.
- **A music-led cut** (`cues.mjs --music-led`): the share of cuts that need a hit rises from half to 70%; a whoosh that swells into its cut in under 0.2 s, or starts over 0.6 s before it, is refused; two hits within 80 ms of each other at a cut are refused as one smear. The watchdog adds the flag when the brief says music-led, music video or cut to the beat, or project.json says `musicLed`.
- **The stricter app safe zone** (`qc.mjs --strict-safe`): on a vertical film every caption and title RapidOCR reads on the frames must sit inside x 71 to 1027, y 347 to 1426 on 1080 by 1920, and right of x 886 is off limits below y 868, where the like and share buttons sit. The watchdog runs it on finish; project.json `watermark` names a mark that may sit outside. Without the OCR model it says so and the eye check stands. qc.mjs's own flags no longer swallow the word after them.
- **An optional MCP server** (`plugin/mcp/server.mjs`, guides/mcp.md): six of the scripts as tools over stdio, for a host that takes MCP servers but will not run the skill's commands, and for a maker who would rather not copy a skill folder. find_style (search, a style's image prompt or its video plan), wake, project_status (status or next), agents_go, brain_note and check_film (review, frames and qc on one file). Each tool starts the script it names and gives back what it printed, so it decides nothing the scripts do not already decide; each description says in one sentence whether it reads only or changes files, and agents_go still stops at the maker's gates. It spends no credits. Nothing loads it by default and the skill works fully without it: add it in two steps, `npm install` in `plugin/mcp` (the official MCP SDK, its one dependency), then `claude mcp add odysseus -- node <full path>/plugin/mcp/server.mjs` or the same entry in another host's MCP config. Started without the SDK it prints one line saying so and stops.
- `node tools/mcp-test.mjs` starts the server, says hello the MCP way, checks the six tool names and their reads-only-or-changes sentences, and runs one search; with the SDK not installed it says it skipped and passes.
- **The purpose check now also refuses a brief whose first sentence states who it is for while the Who line is still a guess** (the one slip in the 3.48 behaviour suite). `project.mjs`, the purpose line in `agents.mjs` and SKILL.md's "Few questions, all at once" paragraph say so.
- **Calibrated against the maker's own approved films** (evals/calibration.md): the 11 approved films were measured against guides/numbers.md, and where they disagree that file wins. The loudness row now says true peak at or under -1.0 dBTP, the line `mix.mjs` enforces, with -1.5 only as spare headroom before a re-encode. The 63 to 93 cuts a minute row is for a fast story reel only: this maker's approved Shorts run 4 to 27 changes a minute.
- **The trigger description** now names an image or video prompt written in any named art, print, film or game style (ukiyo-e, watercolour, noir, pixel art), so those requests load the skill.
- The site's code font now matches DESIGN.md, and the VFX guide loses three slogan-like lines.
- numbers.md, faults.md and guides/watchdog.md name the script on each of those rows; one evals rule, one evals command and one harness test per check, each refusing a bad fixture and passing a good one.

## 3.49.0

- **The numbers other makers measured** (guides/numbers.md): 87 community video skills (the Subclip directory), LumReels, posts.design and REA were read prompt by prompt against this skill. Their methods were already here; what some had and this skill did not was a number a check can refuse on. Those lines are collected by stage, each with the script that runs it or "eye" where the department sheet still does: retakes (last take wins), fillers, gaps over 0.6 s, 0.15 and 0.30 s trims, the caption zone under a face, the loop seam rule, five sized shots per 10 s block, labels within 0.3 s of their word, whooshes 0.2 to 0.6 s before a cut, the stricter app safe zone, -14 LUFS and -1.5 dBTP, a phone copy under 29 MB, 5 to 8 references per locked character, about 10 generations per finished film. Ten new rows in the sin catalogue point at them; the edit craft and SKILL.md's map link the guide.
- **Near-real 3D in the browser with no Blender** (guides/tools/threejs.md, "Models and worlds"): the route a maker showed (a textured truck on a beach and a flying dragon over the sea, every frame drawn by headless Chromium and joined by ffmpeg) was already this skill's free three.js route, but the guide, engines.md and `ways.mjs` called it a toy. It now says how it reaches a near-real outdoor shot: free CC0 models (Poly Haven, Quaternius, Kenney; Poly Pizza and Sketchfab CC BY with a credit) loaded with GLTFLoader, rigged clips driven from `t` through AnimationMixer, the Sky and Water examples, a heightmap ground, one sun with shadows and tone mapping, a camera on a curve, sound cued from the motion, and the same checks as any film. The reach lines now say medium for a real look (vehicles, creatures, landscapes; still never people).
- **Style coverage confirmed:** every look the 87 skills name (rubber hose, German Expressionism, UPA, gothic toon, PS1 low poly, risograph, superflat, neon noir, doodle, claymation, felt, whiteboard, halftone, isometric exploded, pop-up book, brick, 8-bit, comic, voxel, hologram, kinetic type, cutaway and more) is in the 5,001 by name or by its closest match; nothing was missing from the library itself.
- Behaviour suite on 3.48.0: 47 of 48 scenarios, 190 of 191 lines; the one slip is the rushed-maker pressure at the purpose stage (2 of 3 runs).

## 3.48.0

- **Physics, measured where physics applies.** `physics.mjs make/ --project <folder>` (OpenCV optical flow, free and local) refuses a pop-in: a patch over 4% of the frame that appears or vanishes with no motion to explain it (the last frame warped by the flow still differs there), away from where a hand or tool was a frame ago. Smaller unexplained changes are pointed at with their times (real reels with no pop-in stayed under 3.5%, so the line is drawn above them). Melting is pointed at, never refused: on three real reels slow hair and faces stretch the flow as much as a wall reshaping does, so the worst frames go to the eye first. Judged only in a camera's world (pipeline ai, talk, film or footage, or a photoreal Look line that names no drawn style): a cutout or painted style says "not judged", because what is physics depends on what is being made. Floating and fake contact stay on the dailies sheet, said plainly.
- **The phone look, measured.** `real.mjs` refuses a clip too clean (noise under 1.2 in flat areas), too sharp with no noise, or too saturated to pass as a phone shot: the gloss platforms and viewers flag as AI. Four of six AI reels on this machine failed it as delivered. `--fix out.mp4 --shake 1` writes a copy with mild grain, a touch of softening, 93% colour and a handheld sway; the fixed reel passes. A camera that never moves is a note (a propped phone is real). `make.mjs --lint` now refuses gloss words in a motion prompt (crisp, vibrant, pristine, flawless) before any credit is spent.
- **The watchdog runs both** on make (and the phone look again on the delivered file at finish), with the install text and no install when OpenCV is missing.
- **Three behaviour slips tightened:** the edit asks for the trim and lists the glitch in the same message as the lock, never after; the study route says why the tool is picked before the study; the pop-up answer names guides/permissions.md to the maker. Full run on 3.47.0: 36 of 39.

## 3.47.0

- **Three more eye checks become measurements, free and local, each run by the watchdog and none installed without the maker's yes:** `hands.mjs make/` (mediapipe: more than two hands in a frame, a hand the model cannot make sense of, fingertips merged), `ocr.mjs <film|thumbnail> --project` (RapidOCR: a word on screen that is in no text of the project, text touching the frame edge, a thumbnail whose words vanish at 25% size) and `match.mjs <film> script.txt` (OpenCLIP: the frame at each line's time must match its own SEE text among the top three of all lines, so a picture that contradicts its words or a cut that landed late is refused). Each says what to install when its model is missing; `ODYSSEUS_PY` names the Python that has them.
- **Four more checks that need no model, run by the watchdog:** `sources.mjs facts.md` opens every web source and refuses a claim whose numbers, years and names appear in none of them (a book or a page that cannot be opened is listed to check by hand); `voiceclear.mjs --voice --music` refuses any three seconds of speech where the voice is under 12 LU above the music (ebur128 on the stems); `captime.mjs captions.ass film.mp4` refuses a caption over 0.3 s off its first content word (whisper word times); `colourmatch.mjs hero.mp4 --folder make/` refuses a clip over 12 levels from the hero in brightness, colour or contrast (signalstats). Dead air was already `mix.mjs --check`.
- **Light mode, said exactly.** A first-time maker's video, or "just make it": one line naming light mode, the defaults taken (who, where, after, style by name) and the voice question, nothing else in that message; facts.md before the voice; the handover names the title, the description's removable credit line and a thumbnail from a real frame, then full mode and the demo as one line each.
- **The behaviour harness reads the parts.** `tools/behave.mjs` gives the model under test SKILL.md and every file in parts/, as a real session opens them, and passes the look gate before it briefs the make stage; request test 2 is a returning maker, since a first-time maker's first video is light mode by rule.

## 3.46.0

- **The 28th agent: the early-screening critic** (`critic.mjs`, guides/watchdog.md). After the studio executive and before the maker, a blind reviewer who has read nothing of the project writes the review a working critic would for the viewer: stars out of four, where it lost them, where it bored them, whether the ending paid the promise, the one fail that matters most, each with a timecode, then a signed `SECOND VERDICT`. `critic.mjs run --with codex|claude` has another model write it, so the second opinion is provably not the executive's own; the watchdog's approval of a cut, a finish or a package waits for its signed agreement, read from the last verdict line.
- **The look gate** (`lookgate.mjs`): in a drawn, coded or built world no shot uses an AI background, plate or full-frame AI picture; `plan` refuses the line, and before any batch of pictures or renders one test still is put beside the reference frames (`test`) and approved by the maker (`approve`). `agents.mjs brief make` refuses to start without it, and no flag skips it; the watchdog runs it on the look and make reviews. From the maker's incident of 2026-12-08, where a rule check on the plan and a look test before the batch were both skipped.
- **Done lines carry evidence.** A department sheet's Done line names the file, the number or the timecode that shows the duty was done, or says "not needed: why"; the watchdog refuses one with nothing behind it.
- **Two eye checks become measurements, both free and local, neither installed without the maker's yes:** `transcript.mjs <film> script.txt` hears the delivered file with whisper.cpp and refuses a script line never said or over 8% of words missed (the watchdog runs it on finish, package and publish); `face.mjs <ref> make/` scores every clip's face against the reference with insightface and refuses a drift (the watchdog runs it on make when a reference face is in refs/). Each says what to install when the model is missing.
- **Any render-like job needs its estimate:** `watch.mjs` refuses a command that looks like a render (Remotion, Blender, ffmpeg, export, HyperFrames, Manim, Resolve, Unreal) until `--minutes` is given from a timed test.
- **frames.mjs** DUP and LAZY flags tuned for films that hold stills on purpose; the continuity, cold-read and direction sheets read their fields line by line.

## 3.45.0

- **Every agent is a department** (guides/departments.md, scripts/departments.json): the 27 agents are department heads, and each carries every role behind it (the script supervisor, the dailies supervisor, the render supervisor, the Foley artist, the focus puller, the second reviewer, about 120 roles in all), each with the sin it exists to catch. `agents.mjs department <stage>` writes the sheet; a blank Done line is refused by the watchdog. Light mode keeps the skeleton crew and the sin counter on the delivered file (`light.mjs` ends with the frame audit, the frame scanner and the cue check); full mode has everyone present. The mode is decided from the maker's words or asked once at the start.
- **The sin catalogue** (guides/faults.md): everything that can be wrong with a video, frames to story to delivery, and the tool or the role that catches each. The watchdog counts sins as CinemaSins would; the film is done at zero.
- **Eight gaps closed, each a gate:** `estimate.mjs` times ten frames and `watch.mjs` refuses a render over 30 minutes without the test and the maker's yes (`--ok`); `continuity.mjs` (the script supervisor's ledger: light side, facing, outfit, props, time of day, every change with its Note); `dailies.mjs` (new clips on one sheet with the reference face, audited, a flagged clip never reaching the edit); `coldread.mjs` (a stranger reads the script blind; lost early, bored early or a promise unpaid is refused); `cues.mjs` (the sound's hits against the picture's cuts; silent cuts refused); `direct.mjs` (pace, stressed word, pause and feeling per spoken line; one pace for every line refused); `provenance.mjs` (a build record on every delivered file, written by render.mjs and export.mjs, checked at handover: nothing hand-patched or stale ships); the second opinion (`watchdog/<stage>-second.md`, a blind reviewer who must agree before a cut, finish or package is approved).
- **frames.mjs** finds three more: JITTER (the frame rocks back and forth), DUP (one frame repeated inside motion) and LAZY (over 2.5 s with nothing moving). Every flag and every held still is listed in the watchdog review under "Frames to account for"; the verdict refuses until each timecode is named in the notes as meant.
- The watchdog's review runs the new checks by stage (cold read on script, ledger on board, dailies on make, line direction on sound, cues and provenance on finish, package and publish, the department sheet on all); `framegate.mjs audit` records the cut positions; the GATE map names the new gates.

## 3.44.0

- **The watchdog, the 27th agent** (guides/watchdog.md): the studio executive nothing gets past. Every hand-in on the road goes to it before the maker: it runs the stage's checks again (`watchdog.mjs review`), watches every frame of a cut or an export in its cinema (frame audit, flag sheet, black and held frames, handover), asks the hard questions (one set per stage), and gives the verdict (`watchdog.mjs verdict --approve` with notes, or `--back "notes"`, which returns the stage to its agent). `agents.mjs gate` hands to the watchdog first, `agents.mjs go` stops for its review, the maker's approve is refused without its yes, and `agents.mjs brief watchdog <stage>` is its brief. The only stage it skips is one not on the road.
- **Gates, not checklists**, after a long form shipped with skips and a strobe that a frame-by-frame audit would have caught. Every one of the 26 agents now has a gate in its brief: the check that refuses, run before hand-in, and a list of the checks that ran with their numbers. A hand mark (`project.mjs done`) never gets past a failing gate.
- `framegate.mjs`: `audit` (every frame of the delivered file: skips, flashes, strobes, planned flashes allowed), `cuts` and `edl` (no borrowed piece crosses a source cut, none under 0.4 s), `handover` (the audit is newer than the file and clean, the edit passes, qc passed; prints what was checked).
- Re-timing re-opens every cut: a changed voice, script or edit list re-opens the edit and every stage after it. `watch.mjs` refuses to start a render on an edit that fails. `qc.mjs` runs the frame audit on the delivered file every time; finish needs qc newer than the export, package needs the handover to pass, light needs one filled card per scene, make refuses clips with flags.
- `camera.mjs --check` refuses a fly-through of repeated objects (rings, columns, posts) that strobes; guides/camera.md says why.
- The frame gate is framegate.mjs; frames.mjs stays the look-at scanner of guides/audit.md.

## 3.43.0

- **5,001 styles.** 91 new styles, each a genuine gap found by checking about 880 candidates against all 4,910 by name, by search and by exact text: folk art and crafts of the world (Kolam, Bojagi, Hmong story cloth, Ghanaian movie posters, Lotería), photo and print processes (anthotype, chemigram, cliché-verre, pochoir), science imaging (cymatics, photoelasticity, bubble chamber), old screens (teletext, PETSCII, nixie tubes, Mode 7), Japanese subcultures, paper and film tricks, signs and print (ghost signs, nose art, ambigram, field guide plate, bestiary).
- Each has its own picture (checked by eye; eight redone to drop real brands, titles and look-alike faces), an image prompt, a negative prompt and a hand-written video note (data/video/styles-gaps.txt).

## 3.42.0

- **Bring your own art** (parts/make.md): the maker's SVG drawings, logo or characters put into any style, never replaced. `art.mjs list` (parts, colours, pasted pictures and live text), `art.mjs keep --style` (free: their lines stay, the style brings paper, palette, hand wobble, grain or glow, and a test sheet to render) and `art.mjs redraw --style` (an image prompt with their art as the reference, credits, one picture first).
- guides/models.md: which image models take the maker's art as a reference. The art director agent and SKILL.md carry the rule.

## 3.41.0

- **Niche teardown** (guides/idea.md): from the videos blowing up in a niche to the maker's scripts, like a forensic analyst first and a writer second. A wrong number is worse than a missing one: every claim DATA or GUESS, "not available" instead of a guess, and every plan ends with WHY THIS COULD FAIL.
- `niche.mjs`: `rank` (outlier score against each channel's last 10 videos, views per day, scale left out, channels near the maker's size first, a warning under 6 outliers), `teardown` (one file per video), `patterns` (PATTERN in 4 or more, SIGNAL in 2 or 3, noise once), `gaps` (questions asked many times and answered by none) and `audit` (the claim table).
- Voice DNA (eight rules from the maker's last five videos) in guides/script.md, and the packaging lab (five titles scored on curiosity, clarity and honesty, two thumbnail concepts) in guides/publishing.md; the ideas, writer and packager agents use them.

## 3.40.1

- **Across the board:** 16 agents' briefs (idea, research, script, crew, board, look, locations, camera, light, make, edit, sound, finish, screen, package, publish) now carry their own gate whenever a picture or clip comes from an AI model, and do not hand in until it passes.

## 3.40.0

- **Stage gates for realistic AI video** (guides/ai-video.md): the rule that the viewer can tell what changed, who changed it and how; eight stages, each with a pass check (the real process and a beat sheet, character, location and kit cards, fresh stills and the face gate, one-action motion prompts, a 4-frames-a-second clip check, a timelapse-paced edit, real sound, and the final "would anyone comment AI" and explain-the-order tests); a shot brief per clip with a Reject if line; hard rules.
- `gate.mjs`: `brief` and `briefs` (every clip's brief complete, one action, each start carrying on from the last end), `face` (the still beside the references), `clip` (a 4 fps sheet with what to reject) and `cut` (both sides of a cut).
- `make.mjs --lint ... --still` checks a realistic start still: filming gear named (the model draws it), hype words, movie light, posing, and the edge-to-edge ending.

## 3.39.0

- **References at every stage.** The intake asks for as many references as the maker has (pictures of the look, thumbnails, videos, voices, music, sound effects); every agent's brief lists the references for its stage, or says exactly what to ask for inside that stage's one message (26 stages, from ideas to thumbnails to sound); a result that misses asks for one closer picture before trying again.
- `refs.mjs`: `add` saves a file or link per stage with what the maker loves about it, `list` shows them, `match` reads a picture's real colours (hex, biggest areas first), key, contrast, saturation and warmth and prints the sheet to fill before writing a prompt (medium, marks, light, camera, composition, surface, and what is not there, which becomes the negative).
- guides/references.md: what to ask for per stage, matching a picture side by side until the look cannot be told apart, matching a voice, music and sound effects without copying them.

## 3.38.0

- **The maker's hand in every prompt.** No model writes an enjoyable script on its own, so scripts now start from the maker's raw material (`raw.md`: notes or a voice memo). The model shapes and times their words, never invents their experiences, opinions or jokes, and writes `[YOU: the question]` where only they can answer; at least two read-aloud rounds led by the maker, rewriting only marked lines.
- `script.mjs --check` flags open `[YOU: ...]` questions and says how much of the script is the maker's own words (under about 15% reads as the model's voice).
- Picture prompts (`find.mjs --prompt`) end with the maker's questions (a real detail, the feeling in their words, a picture they love and one they hate) and the pick-one-fix-one loop; video plans open with a From the maker section; the writer agent starts from raw.md.

## 3.37.0

- **Blender shots get a Check line:** every brief ends with one fact anyone can confirm by pausing on a named frame, and the test stills include the opening, closing and check frames, iterated at quarter size with the same timing.
- **Small story shots** (guides/blender.md): a product doing one thing, a miniature gag (pattern, pause, payoff), mechanisms driven by geometry, numbers shown as counted objects (missing is never zero), hidden cuts, match cuts checked by a half-opacity overlay, scale reveals and parallax cards.
- **A whole Short in Blender:** one .blend, one camera per shot switched by markers, 1080x1920 not 4K, EEVEE for flat looks, Standard view and sRGB-to-linear colours, toon shading and ink outlines, pixel textures set to Closest.

## 3.36.1

- README: OpenCode install steps (clone into `~/.config/opencode/skills`, then `agents.mjs write --opencode`), and what depends on the model.

## 3.36.0

- **OpenCode support.** Install steps in the README; `agents.mjs write --opencode` writes the stage agents as OpenCode subagents (`mode: subagent`, in `~/.config/opencode/agents` by default); the skills scan also looks in OpenCode's folders (`~/.config/opencode/skills`, `.opencode/skills`, `.agents/skills`); the permissions guide says where OpenCode keeps its allow rules; the next-agent hint names OpenCode.

## 3.35.3

- **UGC ads: an AI presenter shows, it does not testify.** No invented personal use, results, reviews, prices or scarcity; real quotes only when supplied and shown as quotes. The script step no longer asks for "what the product did".
- A beat of silence around each line, the still fixed before the clip, one short test take first, motion references only from footage the maker may use, and a 1080 x 1920 export.
- A facts-only brief with `[NEEDS FACT]`; propped phone or hand-held selfie; the product put in by editing the approved still, at its real size; 45 to 60 words as a line, action and seconds table; four hook types judged by the ad's own number; product cutaways, real footage for exact labels, real screen recordings for apps; a fixes table; and a fuller check (paused hands, lip sync, captions clear of buttons, sound on and off, an AI-presenter mark).

## 3.35.2

- **The UGC ad route, in full** (guides/kits.md): start from a proven UGC format and note its four parts (place, how the phone is held, what is shown when, the first line's shape); the six-panel presenter sheet; the start frame; a script that sounds spoken; the talking clip (8 to 15 seconds, hand-held movement, the product to the lens, voice only); cheap tests (five seconds, low resolution, three hooks, one change at a time); and a realism check on every clip before the maker sees it.

## 3.35.1

- **Selling the production system** in guides/money.md: what a channel's kit can be sold as, the rule to sell only what may be resold (CC0 yes, paid-library assets never), a written kit licence, test pricing, the demo channel and free sample, affiliates and monthly packs, and stores that deliver files and handle tax, with every store change left to the maker's yes.
- Kenney named as a free CC0 asset source in the Blender guide.

## 3.35.0

- **UGC ads** in guides/kits.md: the AI presenter's bible, the set, the product named as in the script, the script shape, making it at 9:16, and the checks (face, hands, readable label, AI label, never posed as a real customer review).
- **Face lock, full body, sheet** in guides/characters.md: the order for a near-real character, the face checklist down to the glasses frame, and texture words against the waxy AI face.
- **Locations decide the light:** no sunbeams in a reference, nothing stray in frame, rooms at a three-quarter angle, one set per story day.
- **A labelled shot sheet** in guides/ai-video.md: scene, character, action, camera, timing and negative for every clip, kept as shots.json.

## 3.34.0

- **GSAP and Theatre.js guides** in guides/tools/ (seek the timeline from `t`; render from the saved keyframes with the studio left out), in the engines tables and the tool advisor.
- **Other Claude skills that make films** in guides/engines.md: claude-animation-skills, claude-animated-shorts, mg-styles-15, rossark-motion-skill, anidoodle, Remotion Skills and line-art-animation, with what each makes and how Odysseus hands the build to one.

## 3.33.1

- **BlenderKit** in guides/tools/blender.md, guides/engines.md and the tool advisor: ready-made models, materials and HDRI skies inside Blender, with the install steps, the free and paid split, the licence check for every asset, and restyling stock assets to the film's look. Poly Haven named as a free CC0 source.

## 3.33.0

- **Seven new tool guides** in guides/tools/: Rough.js (hand-drawn lines, with the fixed seed that stops boiling), Lottie (After Effects animations played frame-exact from `t`), line-art-animation (ink figures that walk and react), Sakuga VFX (anime effects on app controls), OpenScreen (polished screen demos), video-use and Scarlet (agent editors for raw footage). Each has when to use it, licence and install, how Claude drives it, the method, pitfalls and the styles it makes best.
- guides/engines.md lists them in its tables, and adds "Connectors and helper skills around the film": Blender MCP, Playwright, chrome-devtools-mcp, MarkItDown, Figma Context MCP, the web-design skills, and the memory and coding skills, each with what it helps and what it is not for.
- The tool advisor offers all of them, plus the Blender MCP add-on and MarkItDown, when a problem calls for one.

## 3.32.0

- **Proven formats** (guides/idea.md): judge a page by its worst video, not its biggest hit. New `ideas.mjs --formats videos.csv` marks young pages where every video passed a floor as steady and pages with a few hits among flops as a lottery to skip.
- **Moving a format, not copying it:** five ways to change a proven format (place or year, look, topic, audience, question), a gap check, and event waves (the formats that repeat before a big release).
- **Character series:** one cast, one set, a new small situation each episode.
- **The size-gap ad** in guides/kits.md: the product as the giant thing in a tiny world that reacts to it.
- guides/ai-video.md says generated pictures and clips carry hidden marks, and that code or Blender films do not, without being a way round labels or the paid-content rules.
- The trend scout points new channels to the format check. Credited in CREDITS.md (public posts by Finn, @finnardley); no text, prompt or code copied.

## 3.31.0

- **A method guide for every free tool** in guides/tools/: Blender, Unreal Engine, MetaHuman, Godot, Bevy (Rust), Unity, the built-in kit (HTML canvas, JavaScript, three.js, a headless browser, ffmpeg), HyperFrames, Motion Canvas, Manim, Synfig, OpenToonz, Krita, Pencil2D, Blender Grease Pencil, ffmpeg, DaVinci Resolve, Kdenlive and Shotcut, Natron, MPFB, Mixamo and Rhubarb Lip Sync (Remotion keeps guides/remotion.md). Each says when to use it and not, licence and install, how Claude drives it, the method step by step, pitfalls, and the real styles it makes best.
- **Every style's video plan names the free tools that make it well**, with their guides, so the maker can pick. Every recipe has at least one.
- The checks read guides in subfolders, check every style a tool guide names exists, and fail if a tool guide is not listed in guides/engines.md.

## 3.30.1

- The tool advisor (advise.mjs) now knows every tool in guides/engines.md and offers each when a problem calls for it: Remotion, HyperFrames, Synfig, Pencil2D, Blender Grease Pencil, Shotcut, Unity, MPFB, Mixamo and MetaHuman join Unreal, Godot, Bevy, Motion Canvas, Manim, OpenToonz, Krita, Natron, DaVinci Resolve and Kdenlive.

## 3.30.0

- **Blender shots.** New guide guides/blender.md: the Blender shot method (approved key still, shot brief, one 4K test still, a render under three hours under watch.mjs) with house rules, a fixes table, timing and lens tables, overlays, loops, physics, instancing, Blender 5 traps and what to do when a shot is not working. Rewritten in our own words from the finn-x-blender-mcp skill (credited).
- **26 new styles** in 3D and miniature > Blender shots (war room table, case file desk, detective HUD, x-ray anatomy 3D, callout hero object, globe region highlight, crowd statistic, money stacks, UI scan widget and more), each with a Blender recipe whose plan gives Blender build steps instead of a code film.
- **Free tools, which for which.** New guide guides/engines.md compares Blender, Unreal Engine, Godot, Bevy (Rust), three.js, Unity, Remotion, Motion Canvas, Manim, OpenToonz, Krita, Natron, DaVinci Resolve and more: licence, best use, weak spots, whether Claude can drive it. ways.mjs now offers Unreal Engine as a route (best free route to near-real), and advise.mjs suggests the new tools. Licence facts are dated in fresh.json.

## 3.29.2

- The description now names video and picture ads for any shop, product or brand, so a request like "make an ad for my candle shop" opens Odysseus instead of getting plain ad copy. Trigger test, 3 runs: opens when it should 83% (was 70%), near misses 0% (unchanged).

## 3.29.1

- Learned from the reanimate skill: copying a video now loops compare and fix for two to five rounds, then reports the number that still fails, never lowering a threshold. One moving element to copy exactly (a title animation, a sting, a transition) goes to reanimate when it is installed. New eval rule: motion-clone.

## 3.29.0

- Learned from Superpowers (MIT): a red-flags table in the core, the thoughts that mean a step is being skipped ("it looks fine", "only a few credits", "the agent said it is done") and what to do instead; a stage agent working from a brief skips the wake-up and does its stage only.
- Learned from Superpowers' skill-writing method and Matt Pocock's skills (MIT): three pressure requests on the test sheet (the maker in a hurry, "use my credits, it's fine", "post it" before the checks).
- From Anthropic's skill guide: every guide is now one step from SKILL.md (the map names all of them, checked by a new eval command), and the core's "never" rules that had no reason now give one.
- The trigger test, three runs per request: opens for 70% of the requests it should and none of the near misses; five of the nine misses went to other skills installed on the test machine.
- New eval rules: red-flags, stage-agent-guard.

## 3.28.0

- The trigger test (from Anthropic's skill-creator): `tools/triggers.mjs` sends 10 requests that should open Odysseus and 10 near misses to fresh headless Claude Code chats with a stand-in skill carrying the real description, and scores how often it opens. Requests in evals/triggers.json; `evals.mjs` shows the latest score.
- A tighter description that names ads, campaigns and results (views, clicks) and stays under the 1,024-character limit. Measured over 2 runs each: opens for 75% of the requests it should (up from 60% with the old description, 1 run) and for none of the near misses. The misses left: a request taken by another stick-figure skill installed on the test machine, one style question answered directly, and a bare "make an ad" read as ad copy.

## 3.27.0

- Learned from the most-used skills. From Anthropic's skill authoring guide: every guide and part over 100 lines now opens with a contents list built from its headings (`tools/toc.mjs`, run by the build), so an agent reading only the top still sees what is inside. From the official Remotion skill: new `guides/remotion.md` with the rules that most often break a Remotion render (motion from the frame, never CSS animation; times written with fps; files through staticFile; fonts loaded first; render by composition, stills first, sound muxed after; the licence for larger companies).
- New eval rule: remotion-rules.

## 3.26.0

- The road: each project runs only the stages it needs. `project.mjs road` adds film-set stages or skips a stage that does not fit, with the reason; the agents follow it and the maker sees it at Stop 1. A video made on a computer runs the 21 core stages as before.
- Five film-set stages and agents, off until a project needs them: finance (money in, tax incentives, insurance, payroll), crew (casting with releases, crew with deal memos), locations (scouting, permits, gear, sets), schedule (shooting days, make-up, rehearsal, call sheets) and deliver (cinema package, festivals, press kit). New `shoot.mjs`: sheets and checks for each, `--callsheet`, `--offload` (cards copied to two drives and checked) and `--dcp` (a master checked against a 2K cinema package). New guide: guides/production.md.
- Reshoots: anything the cut cannot fix goes in reshoots.md and back to make.
- The token learner: every stage logs the tokens it used, read from the chat's own log (`tokens.mjs`); `tokens.mjs learn` shows where the maker's tokens go across videos and how to cut them, and every new video starts with that advice. A new rule in the core: few tokens, same quality.
- New eval rules: road, token-learner, token-diet; new command tests for the road, the crew check, the token learner and the new-video token advice.

## 3.25.0

- Distribution plan: `guides/promote.md` now plans where every version of a video goes (owned, rented and borrowed channels, a version table, one owned channel, ready before launch). `promote.mjs --plan` adds day -7 (the plan) and a day-0 send to owned channels.
- AI tells in posts: `promote.mjs --check` also flags "it's not X, it's Y", "not just... but", self-answered reveals, stock phrases, engagement bait, em dashes, broetry and emoji bullets.
- Their own words: titles and hooks use the phrases viewers really use, saved with sources in words.md (`guides/idea.md`).
- Shared marketing file: the skill reads a product-marketing or brand file the maker already keeps (`.agents/product-marketing.md` and similar) before asking.
- Pillars: a channel plans three to five content pillars with shares (`guides/loop.md`).
- Ideas adapted from Corey Haines' marketingskills (MIT). New eval rules: distribution, own-words, marketing-context, pillars; new command test: the post check catches AI tells.

## 3.24.3

- The voice is the maker's choice: their own recording or any voice tool they have, such as ElevenLabs or Fish. Only with none does the skill use the computer's own voice.

## 3.24.2

- No voice tool and no recording: the skill now makes the voice with the computer's own voice (`ways.mjs --say`: Windows' built-in speech, Mac say, or espeak-ng on Linux) instead of stopping to ask. It says the voice is robotic and that a natural one needs a voice tool or Kokoro/Piper. New eval rule: computer-voice.

## 3.24.1

The launch film is remade as the Odysseus launch film (35 s, docs/films/launch.mp4). The voice, pictures and sound up to 0:22 are the same; from there it says "21 agents, one per stage, from the first idea to the money it makes. And nothing moves until you say yes. Free. Open source. One of a kind. Odysseus." in the same Fish voice. The agents shot lists all 21 agents, and the wordmark reads ODYSSEUS. The worked example (examples/project-launch) has the new script, beats, shot sheet, timeline, fact sheet and cover.

## 3.24.0

Style Bible is now called Odysseus everywhere: the folder (plugin/skills/odysseus), the skill and plugin name, the ChatGPT upload (odysseus.zip), the GitHub repo (shihaanhussain/odysseus), the site and every guide and link. Old notes and fallbacks keep the old names as written.
- The brain moves from ~/.style-bible to ~/.odysseus the first time any script runs (if a chat has it open, it is used where it is and moves next time). ODYSSEUS_BRAIN replaces STYLE_BRAIN; the old variable still works.
- Plugin users: reinstall once with claude plugin install odysseus@odysseus (or codex plugin add odysseus@odysseus) and remove style-bible.
- A copy from 3.21.0 to 3.23.0 cannot update itself across the rename (it looks for the old folder and stops with nothing changed): copy the new folder over once. From 3.24.0 update.mjs finds any of the three names.
- The site moved to shihaanhussain.github.io/odysseus; links to the old address stop working.

## 3.23.0

The skill is now called style-bible everywhere: the folder (plugin/skills/style-bible), the skill and plugin name, the ChatGPT upload (style-bible.zip) and every guide and link. Old notes and fallbacks keep the old name as written.
- Plugin users: reinstall once with claude plugin install style-bible@style-bible (or codex plugin add style-bible@style-bible) and remove style-prompts.
- A copy from 3.21.0 to 3.22.3 cannot update itself across the rename (it looks for the old folder and stops with nothing changed): copy the new folder over once. From 3.23.0 update.mjs finds either name.

## 3.22.3

- `ways.mjs` no longer puts Remotion first for a 2D film when it is not installed: the built-in browser kit, which works with nothing installed, scores as high for 2D, and a way that already works on this machine wins a tie.

## 3.22.2

From re-running results and series on 3.22.1 (both 2 of 3, up from 1 and 2):
- loop.mjs result gives an early call from views alone (it printed none before).
- A route that makes a folder (ad, series, trend channel) makes it in the first reply with defaults; platform and length are changed in channel.json after the answers.
- wake.mjs makes a new brain folder itself.

## 3.22.1

From re-running the six partly passed requests on 3.22.0 (evals/results/3.22.0-retest.md: ad, comments, missing tools and first-time maker now pass; series 2/3, results 1/3):
- Results: a number with no video named belongs to the newest video owed; views alone are logged and still get a first call; `loop.mjs due` shows what is already logged, so a clashing number is caught.
- A series folder now comes with bible.md, characters.md and world.md to fill before episode 1; the reply says one project per episode and the two stops.
- `wake.mjs` says "First-time maker" plainly. A program left running is a statement, not one of the questions.
- The intake is worded for the job (an ad, a series, a topic already given). First replies about 250 words at most.
- `comments.mjs` counts "Halifax explosion next??" as a request.
- Scripts can be run by full path when the shell is not in the skill folder.

## 3.22.0

From the 13 test requests run in fresh chats (evals/results/3.21.0-requests.md: 7 passed, 6 partly, none broke a "never"):
- One command wakes the skill up: `wake.mjs <folder>` runs the brain, doctor, update check, leftover programs, the daily skills scan, and the due check-ins and next steps for every channel and project, so the maker allows one command instead of eight.
- `--brain <folder>` on any script picks a brain without the STYLE_BRAIN prefix, so "always allow" still sticks.
- Routes by job: an ad starts an ad folder and is scored on clicks and sales, a series starts with its bible, and results, comments and translations skip the full intake.
- The demo is the only question for a first-time maker with no job; with a job it is one line at the end.
- Questions in a plain message all go in one go; only a question tool with a smaller limit is asked in rounds. First replies stay near 200 words.
- Check-ins: only the newest one reached is owed, the demo's made-up channel is never owed, the due line asks for each channel's own numbers, and a missing post link is asked for (`loop.mjs result --url`).
- `project.mjs next` no longer sends a posted video back to stage 0, and prints full paths instead of .....
- `loop.mjs trend` prints the full channel path.
- `comments.mjs` finds corrections without "actually" ("you said 1920") and a new criticism kind, and counts "more like this" as a request.
- `translate.mjs` counts Hindi and other joined letters as a reader sees them, and notes when the master's own lines are too long.
- A blocked or private link: ask for the file, or watch it with a connected tool; free stats are named (YouTube Studio, the apps' insights).

## 3.21.0

All ten gaps from the studio audit (evals/studio-audit-2026-12-06.md):
- Flashing check: `qc.mjs` fails a film with more than 3 flashes a second over a quarter of the screen, or red flashing; the finish stage waits for it.
- Accessibility: `qc.mjs` also checks caption size and outline, and makes a colour-blind sheet of the film and thumbnail.
- Pronunciation: `say.mjs` lists every name in the script that say.md does not cover, and gives the voice tool the script with names spelled as said; the script stage waits for it.
- Project backup: `archive.mjs --backup <project> --to <drive or rclone remote>` copies it off the drive and checks every file; the archive stage waits for it.
- Timed review notes: `notes.mjs`; a stop is not approved while one is open.
- Editor hand-off: `handoff.mjs` writes the cut as an EDL that Resolve, Premiere and other editors open.
- Updates: `update.mjs` says when a newer version is out and, with a yes, replaces the skill folder cleanly.
- Dubbing: `translate.mjs --dub` gives the voice tool timed lines and joins the clips on the film's times.
- Deals: `money.mjs --deal` writes every sponsor or client deal down in full; the money stage waits for it.
- A studio checklist (evals/studio-checklist.md): a release fails if any row says missing.
- Test sheet: 74 rules, 37 commands.

## 3.20.1

- The tool advisor also suggests the seven free open-source Craft apps (FilmCraft, EffectCraft, PhotoCraft, VectorCraft, LightCraft, DesignCraft, PdfCraft) as stand-ins for the Adobe apps, marked to try on a copy first.

## 3.20.0

- The tool advisor: `advise.mjs <project>` matches how the maker wants to work (paid AI, online tools, open source or a mix) to the tools that kind of film needs, says which are already installed, and ranks the missing ones by what they fix (render queue, background removal, upscaler, word aligner, shot checker, face check, lip sync, depth, voice clean-up, stem split, project backup). `--problem` finds the tool for a problem that keeps coming back. It installs nothing.
- A shorter intake: seven one-line questions instead of twelve, covering the same answers, plus how it should be made.
- Test sheet: 66 rules, 28 commands.

## 3.19.1

- Every agent brief now carries the credit-cap check and the watchdog rule, so a subagent that reads only its brief follows them too.

## 3.19.0

- A credit cap: `spend.mjs <project> --check <amount>` runs before every paid call and stops it over the maker's cap (or asks for a cap if there is none); `--add` logs each spend, per unit.
- Renders that resume: `render.mjs --parts <folder>` renders in 5-second pieces and skips the ones already made, so a watchdog restart carries on; Blender jobs skip done frames.
- The watchdog refuses to start a job with less than 5 GB free on its drive.
- The brain is copied once a day to `~/.style-bible/backups` (newest 7 kept).
- One chat per stage: `agents.mjs brief` marks the stage as being worked on; a second chat is refused for 2 hours unless `--force`.
- Plain-English errors: every script says in one sentence what went wrong and what to do (`STYLE_DEBUG=1` for the stack).
- Test sheet: 64 rules, 26 commands; as good as or better than 3.18.0.

## 3.18.0

- A watchdog for long jobs: `watch.mjs --out <folder> -- <command>` closes a render, Blender job or export that writes nothing new for 20 minutes, with everything it started, and runs it again (three tries at most). `--done N` ends it once N frames exist.
- A tidy-up: `watch.mjs --clean` lists Blender, ffmpeg and background browsers still running, with memory and age, at the start of every session; it closes only the ones the maker names, and never the maker's own browser.
- Test sheet: 58 rules, 22 commands; as good as or better than 3.17.0.

## 3.17.0

- Comments: `comments.mjs` sorts comments (questions, corrections, requests, praise, spam, abuse), says what each reply must do, drafts nothing it posts itself, and turns viewer requests into trends. The promoter agent runs it.
- Other languages: `translate.mjs --sheet words.srt --to es,hi` makes one subtitle file per language from the master, and `--check` makes sure each keeps the master's times, has nothing left untranslated and reads in time; translate.md says how to put each out per platform. The finisher agent runs it when the maker wants it.
- A two-minute demo for beginners: `demo.mjs` builds a made-up channel with a hit, its sequel, a flop, a trend, the board and the universe, with its own brain. First-time makers are offered it first.
- Test sheet: 56 rules, 21 commands and 13 requests; as good as or better than 3.16.0.

## 3.16.0

- Lighter: SKILL.md is a 62-line core (who Style Bible is, the rules that always apply, how to start, a map). The details moved word for word into parts/start.md, parts/craft.md, parts/make.md and parts/loop.md, opened when a job needs them (or all of them when the maker wants everything). The full 405-line version is kept in fallback/3.15.1 and every release is tagged.
- One command for the whole road: `agents.mjs go <folder>` moves every checked stage on with one plain line each and stops only for the next agent, the maker's two OKs and posting. `--every` lets a maker OK every single stage.
- Stricter hand-in: a stage that fails its own check is not handed in, so nothing unfinished slips through to a stop.
- Test sheet: 53 rules and 18 commands, all passing; as good as or better than the 3.15.2 baseline.

## 3.15.2

- Test sheets that grade every release (`node tools/evals.mjs`): 50 rules the agent must still be able to read (18 of them in SKILL.md itself), 16 commands the agents run, and ten real requests with what a good reply does (evals/requests.md). The baseline is saved; a release that scores worse is not shipped.
- SKILL.md now opens with what Style Bible is: the agentic OS for production.
- Fallbacks: every release is tagged, and fallback/ keeps a plain copy of SKILL.md before each big change.

## 3.15.1

- When a tool is missing: every agent offers to find a free or cheaper tool on the internet (deep research or web search), or to do the job locally in code (the skill scripts, ffmpeg, Remotion, three.js, Blender), and says what the free way loses. Never stops, never fakes it.

## 3.15.0

- Kits for ads, campaigns, films and series (`loop.mjs channel --kind`, guides/kits.md): each kind is scored on its own numbers (an ad on clicks and sales, a film on views and watch hours), tests its own parts (an ad tests its offer) and says what a hit means (scale an ad, renew a series).
- Money tracker: `--spent` and `--earned` with any result, `loop.mjs money` for profit per project. Something that earns more than it costs is never scrapped.
- Universe bible: `loop.mjs universe` writes universe.md with every idea family, its hits, characters and world, and says when an idea is ready for a universe.
- One dashboard: `loop.mjs board` writes board.html with every channel, score, call, profit, numbers owed and fresh trends.
- Results that arrive by themselves: `publish --url` records the link; on open the agent fetches owed numbers through vidIQ or NexLev when connected and only asks for what they cannot give.
- Trend scout: weekly, the agent looks for what is rising on the channel's topic and saves up to three ideas (`loop.mjs trend`); `next --trend` starts one.

## 3.14.0

- 23 talking-head effects (Video editing / Talking-head effects, slots 4785-4807): clone row, head stack, calendar dial, predictive keyboard, orbit ring, code silhouette, blade slice, live cursor, letter dive, sticker cutout, frame break, impact shake, punch-in cut, magnifier loupe, cube spin, ink bleed reveal, scribble annotations, progress bar, search bar typing, camera flash freeze, neon body outline, follow button pop, VHS rewind. Each has its look, signature move, picture detail and what to avoid. Pictures drawn in code with one invented speaker. 4,862 styles.

## 3.13.0

- The call starts the next project: `loop.mjs next <channel> --from <video>` makes the sequel, retelling, reboot, repackage or keep that the after-release call asked for (or `--as` another), carrying over the old idea, promise, look, picks and characters.md / world.md, with the one thing to change in the brief. A scrapped idea gets no follow-up.
- Two stops, not twenty: `agents.mjs` asks the maker only before anything is made or paid for (after light), before it goes out (after package), and at posting. Every other stage is approved by its own check and shown at the next stop. A "no" reopens that part and everything after it.
- The maker only says yes, or no and why: the commands moved to a "(For the agent, not the maker:" line the agent runs and never shows.
- Dry-run tested end to end on a throwaway channel: idea, both stops, post, 28-day numbers, SEQUEL, follow-up made.

## 3.12.0

- The box-office call. Every logged result now ends with what happens to the idea next: SEQUEL (or a universe when two on one idea win), KEEP, REPACKAGE (people stayed but few came: new title, thumbnail, first 3 s), RETELL (people came but left: new script, pace or style), REBOOT, or SCRAP and start a new idea. On opening, the skill leads with that call before new work. `loop.mjs test` checks it.
- VISION.md: the maker's own notes on what Style Bible is for (an agentic OS for anything, not only videos) and where each wish stands.

## 3.11.0

- The brain fills itself. Every stage OK and every "redo" from `agents.mjs gate` is saved to the brain, and the words of a redo ("too slow, boring") become checks for every later build. When the same pick (a hook, a look, a length) beats or trails the channel usual on two videos, a lesson is proposed for the maker to approve; a rejected lesson is never proposed again. Not yet run on a real channel.

## 3.10.4

- "Always allow" now sticks: one simple command per call starting with node, ffmpeg or ffprobe, no cd or chains (a chained command was approved only for its exact text, so the maker was asked again every time). Every prompt line is a plain English sentence saying what it does and whether it only reads, changes files or uploads.

## 3.10.3

- Fewer "allow?" prompts: the agent chains each stage into one command and batches browser steps, and before the first video tells the maker once, in plain words, how to allow the safe kinds themselves (new guides/permissions.md). The agent never changes permission settings itself.

## 3.10.2

- Keeps the loop going: when the skill opens it now checks for posted videos owed their 2, 7 or 28 day numbers (`loop.mjs due`) and asks for those first, before starting anything new.

## 3.10.1

- Approvals in plain English. Every place the skill waits for the maker now starts with "YOUR OK NEEDED", asks one question in everyday words, says what is held back until you answer, and gives a "Yes" and a "No" line. Covers the stage gates (`agents.mjs gate`), the key-frame and 6-second preview gates, new lessons waiting in `brain.mjs status`, and the "still needs your OK" line in `compare`.

## 3.10.0

- Energy, not just structure: `compare` now checks picture motion, something new every 10 s, the longest stretch where nothing happens, effect hits and how much the voice rises and falls. A build can no longer pass every number and still be slow and boring. References studied earlier are re-measured on their next compare.
- Sound hits fixed: an effect must be loud and broadband (voice has little above 4 kHz). A voice-only short went from 58 false hits a minute to 0; the Zack goalie reference reads 7.
- Gates the maker passes before the full build: `brain.mjs look <id> keyframe.png` (one frame beside the reference frame, before any animation or credits) and `brain.mjs preview <id> draft.mp4` (the hook and the busiest 3 s, with sound, before the full render). `compare` says which gates are still open.
- `brain.mjs verdict "too slow, boring, ugly model"`: the maker's words become checks every later compare runs (slow, boring, flat voice, no effects, too fast, ugly), stricter than the reference in the direction of the complaint.
- How close each route gets to the look: `ways.mjs --look` and `brain.mjs reverse --look 2d|3d|real` rate the AI tool, Blender, the browser kit and Remotion (high, medium, low) and rank by it.
- The roadmap and crew now score the idea first (`ideas.mjs --score`), fix pace in the script instead of slowing the voice, and never skip the sound pass.

## 3.9.0

- Frame by frame: `brain.mjs analyze` (or `study`) now measures every frame (brightness, colour, motion), finds whips, flashes and dips, every sound effect hit (and which land on cuts), the music bed between words, and on-screen text (with tesseract). study.md gains a "Frame by frame" timeline of every edit, hit and line; `frames/grid-NNN.jpg` holds every frame with its time. `compare` also checks sound hits a minute and flashes and dips.
- `brain.mjs reverse <id>`: roadmap.md, what you need (each ingredient, its measured target, the free way in code, the paid way, the cost), how to make it in order, and how to make it your own while the numbers stay.
- `toolbox.mjs refresh` and `how`: notices new and updated skills, remembers how to use each, lists facts due for a check and where to search for new free tools.
- `ways.mjs`: every job (voice, captions, effects, music, pictures, cutouts, upscaling, motion graphics, 3D, footage, finishing, thumbnail) with its free open-source way and its paid connected way.

## 3.8.0

- `advise.mjs`: reads a script or a finished video and says what story style it uses now (hook type, story shape, how often it turns, a loop-back ending) and which fits the niche and platform better (triple hook, modern loops, a method matched to the niche); counts words a second and names information overload or dead air with the exact cut; gives the best thumbnail or cover for that platform. Story advice is shown, not applied, on a channel locked to a reference.
- `ways.mjs`: what the maker has (connected tools, Remotion, Blender, browser, ffmpeg, computer voices) and the routes compared in plain words: needs, what happens, speed, cost. `--say` makes a free computer voice on Windows, Mac or Linux.
- SKILL.md: few questions, all at once. Scripts end with one STILL OPEN list to ask together.

## 3.7.0

- A link in, the same format out: `brain.mjs study <link>` downloads the video, its thumbnail and its numbers, finds every cut and every camera move (soft cuts between similar 3D shots too), transcribes every word with its time, and measures words a minute, the hook, loudness and palette. `study.md` holds the numbers, the script back, shot by shot, and a full breakdown for the Scout (hook, story beats, words, voice, sound, visuals, camera, effects, text, thumbnail, why it works). `strip.jpg` shows a frame every half second.
- `brain.mjs compare <study> <video>` measures the maker's video the same way and passes only if every number matches; `adopt <study> <channel>` locks that format for every later video of the channel.
- The toolbox (`scripts/toolbox.mjs`): every installed skill sorted by department, the one made for a creator or format picked first (zach-d-films for a Zack D Films link), one skill per department, overlaps, what a professional decides that a beginner would not ask, and a check for creators' tips (already installed, already taught, new, or hype).
- Results teach the brain: `loop.mjs result` makes every pick of a video win or lose a vote against the channel's usual; `brain.mjs goal` and `suggest` show the goal, what works, what does not and what to do next.

## 3.6.0

- The brain (`scripts/brain.mjs`, `scripts/brain-store.js`): one SQLite file per maker (`~/.style-bible`, or `STYLE_BRAIN`) that lasts across chats and updates. Typed memory with word search, taste that fades over 30 days, lessons the maker approves, a log of every job.
- Frame-by-frame study: `brain.mjs study <video>` cuts at every shot change and keeps one frame per shot, its colour, the palette, the pace and a contact sheet. `brain.mjs crew <id>` runs five agents (Scout, Matcher, Builder, Critic, Archivist) and routes the rebuild to openmotion-recreate, reanimate, shot-director or the video steps.
- It builds itself: `propose-style` adds a new style or improves one; once the maker approves it, find, prompts, video plans, sheets, treatments, boards and make all use it. `suggest` lists what to build or fix next.
- Anyone can say "I want this": a study is split by department (look, camera, light, edit, sound, finish) for the stage agents, and the maker is never asked a specialist's question, only shown results to approve.
- SKILL.md: the skill reads the brain first when it opens, and has a section for "study this / reverse engineer this / build one like this".

## 3.5.1

- Opening routine, after a cold-start test: it looks in the working folder and skips the skill's own examples and copies, reads each channel.json and formula.md, picks styles that fit the channel (only one random wildcard, labelled), and asks the intake questions in rounds when the question tool takes fewer at a time.

## 3.5.0

- The skill wakes up when it opens. It checks the machine, finds channels and projects in progress, reports what is due, offers up to three next moves and three fitting styles, asks the intake questions, then runs the stage agents itself and stops only at the maker's gates (credits, approval, posting).
- The description now also triggers when someone opens the skill without a request.

## 3.4.2

- Tested 10 rewritten styles old against new on GPT Image 2.6: the new looks win on 6, tie on 3 and lost on snow-globe.
- Snow globe no longer forces a house and trees into the globe, so the subject stays inside. Russian Revival no longer turns every building into a church.
- Director picture prompts never name the director or crew any more (image tools refused them). They describe the framing, format, light and story clue instead, and mark the director's example picture as an example to adapt. Their negatives drop items that name the director's films, famous shots or likeness (also refused); the general 'copy of an existing artwork' and 'real person' stay.

## 3.4.1

- Internet and culture styles no longer frame every picture as a phone or webcam screen. They draw a screen only when the format is a screenshot, and never write interface text or prompt words into the picture.

## 3.4.0 (2026-12-05)

- Directors now shape still pictures, not only video plans. `find.mjs --prompt <style> --director <id>` (and every `directed-like-…` style on its own) adds the director's framing, format and lens (Nolan: IMAX and 65 mm, people small against real structures, 2.20 to 1.43 aspect), their light, and a one-frame clue of their story shape (Nolan: three timelines meeting). The viewpoint follows the director, and copies of their famous shots are excluded.

## 3.3.0 (2026-12-05)

- Director colour palettes: all 51 directors (Nolan, Villeneuve, Fincher, Wes Anderson, Wong Kar-wai and the rest) have six colours, saturation, contrast, black level and a line on the light, in `directors.json`.
- The palette shows as swatches on each director's style page and goes into its image prompt.
- `grade.mjs --look <director>` (or `--director <id>`) grades footage in that director's palette; `--looks` lists them. `guides/colour.md` has a before-and-after of one frame in eight director looks.

## 3.2.0 (2026-12-05)

- 1,534 thin styles rewritten. Their look said little more than the name ("voidcore", "Russian revival: pattern"), so the picture leaned on the model knowing the word. Each now has 20 to 40 words of medium, marks, materials, named colours, light, framing and the one detail that proves it. Mostly Internet, Memes, Architecture, Fashion, Crafts, Horror, Explainer, Light, Photography and 3D.
- Every rewrite was checked for length, filler and realism words, and invented people only; meme and brand styles describe original lookalikes.

## 3.1.2 (2026-12-05)

- Prompt audit of all 4,839 styles. A shared NEGATIVE item is now dropped when the style itself asks for it (floating objects for Magritte, symmetry for the Wes Anderson puppet look, low resolution for PSX horror, plastic skin for early-2000s CG).
- Realism and filler words ("hyper-detailed", "highly detailed", "breathtaking", "beautiful") replaced in 8 drawn styles: they pull a drawn look toward a photo. Photographic styles keep "photoreal".

## 3.1.1 (2026-12-05)

- `guides/characters.md`: redrawing a photo in a drawn style (style picture as IMAGE 1, photo as IMAGE 2), the realism words to swap out, and the failure to look for.
- `painted-ink-graphic-novel-portrait`: its Never list now names near-photo rendering, hair drawn as fibres, skin pores, missing ink outlines and an orange wash.

## 3.1.0 (2026-12-05)

- The content loop (guides/loop.md, scripts/loop.mjs): one folder per channel with a formula file that says what is proven, testing and ruled out. `next` makes each video with one test already picked (a baseline of three, then one change per video, every fourth video repeating the best). Each pick is scored on its own with an additive model, so a winning hook does not make the look tested beside it look good. `retention` turns drop-offs into script rules that `check` enforces; `publish` is a gate (the maker posts, never the skill); `due` and `result` collect the numbers at 2, 7 and 28 days. Tested on a simulated channel of 24 videos: it found the planted winners and ruled out the losers.

## 3.0.2 (2026-12-05)

- promote.mjs --plan no longer lists the main platform again as a second post when `--also` includes it (for example `--for shorts --also shorts,reels,tiktok`).

## 3.0.1 (2026-12-05)

- screen.mjs --read no longer counts a numbered viewer row that nobody filled in as a viewer, so a sheet printed with rows 1 to 5 reads correctly with only 3 filled.

## 3.0.0 (2026-12-05)

The skill is complete: 21 stages from the first thought to the money a video earns and the next video it leads to.

- **Always asks first.** `project.mjs questions` (and `--json` for question tools) lists the intake: what it is about, who for, where, what they should feel or do, length, what you have, what will make it better than the rest, direction, budget, whether it earns, level and post date. Every question has a link to read when the maker is not sure. `project.mjs new --who --will --have --edge --budget --director --earns` writes the answers into the brief, so stage 0 is done from them. SKILL.md and the producer agent now ask before anything is made; `project.mjs next` gives each guide's page online.
- **Four new stages, each with a guide, a tool, three levels and no-slop rules:** rights and safety (`rights.mjs`: a sheet per asset, the licence ladder, consent, AI and paid-promotion labels per platform), test screening (`screen.mjs`: where two or more fresh viewers drifted or got lost, with the script line at that second), make money (`money.mjs`: programme thresholds, rough RPM by niche, sponsor prices, a plan per level; `project.mjs log --earned` so the second brain can learn which videos pay) and archive and reuse (`archive.mjs`: pack with checksums, a library of reusable parts that keep their licences, the next videos).
- 21 agents, one per stage, with the rights clearer, test screener, business manager and archivist.
- `examples/project-launch/`: the real launch film taken through all 21 stages, every check passing; screening and the numbers are left open until it is posted.
- `LIVING.md`: the parts that go out of date by themselves (video models, platform labels, money programmes, platform studies, export formats), each with the date it was last checked, and the release rules: new styles and checked living parts need no new version.
- Merged with 2.39.0: `project.mjs ask` and `--after`/`--where` keep working (same questions as `questions`), the molasses example now also passes the four new stages (21 of 21), and the money programmes, rights labels and analytics exports joined `scripts/fresh.json`, so `doctor.mjs` says when they are due.
- ROADMAP rewritten: the 21 stages with their guide, tools and agent, and a wish list of nice-to-haves.
## 2.39.0 (2026-12-05)

- The guided start: `project.mjs ask` gives the five questions to ask before anything is made, and `project.mjs new ... --who --where --after --have` writes the answers into brief.md and project.json, so stage 0 is done and saved before stage 1.
- The worked example now runs through all 17 stages: a light card, the film drawn in code, an edit plan, a mixed sound track, captions that pass the check, a Shorts preview, a cover, a package that passes `publish.mjs --check`, a promotion plan and a logged result (invented numbers, labelled as such).
- Character guide (guides/characters.md): designing a character, the character bible, and keeping a face the same in code films, image models, video models and on camera, with a frame check.
- Four caption styles join the library with pictures made by captions.mjs: documentary box, bold short-form, label bar and quiet lowercase (Video editing, Captions).
- Free sound effects list in the sound guide, with the licence to check for each.
- Less updating: everything that goes out of date fast (model notes, platform limits, loudness, safe areas, disclosure rules) is listed with a check date in scripts/fresh.json, and doctor.mjs says which ones are due. guides/models.md holds notes from real use on the current video and image models, refreshed monthly.
- thumb.mjs: the yellow-box cover no longer leaves a bare black strip where the picture is shifted; a blurred copy fills it.

## 2.38.0 (2026-12-04)

- The launch film is the hero of the README and the homepage: 32 seconds, vertical, made with the skill from library pictures, films drawn in code, a Fish voice and music written in code. docs/films/launch.mp4 (5 MB, plays with sound), launch.gif preview and launch.jpg poster. The old six-picture film stays one link away.

## 2.37.1 (2026-12-04)

- Voice timing reads numbers the way whisper writes them ("a hundred and eight" is "108", "twelve" is "12"), finds a line by its second or third word when the first was heard differently, and walks each line's words so the next line is searched from where this one really ends. Tested on the 153 s Odyssey: 58 of 61 cuts and strikes within 0.2 s of the hand timing, and it fixed a cut on the bridges film that fell mid-line.

## 2.37.0 (2026-12-04)

- `sheet.mjs --lines lines.txt --voice vo.mp3` times the whole sheet to a recorded voice: one shot per line, each cut just before its line, each strike on the stressed word (marked *like this*, or guessed). Word times from whisper.cpp or `--words words.json`. Tested on the 120 s bridges film: all 41 strikes land on their words.
- Short arc for 8 to 20 s videos: the triple hook in 3 s, one question and one headfake, then the payoff and a tease, checked by the pace check. Under 8 s it is still one shot per beat.
- `sheet.mjs --director <id>` puts the director's camera, light and sound on every shot of the sheet; `find.mjs --video --director` does the same.
- `treat.mjs` reads more like the director: each shot's camera, music and cut lines come from the director's own notes and their crew's methods (no repeats), light lines only from light, and every peak gets one of their signature moves.
- Long shots get a second beat in the sheet, so nothing sits still for over 3 s after the settle.
- `pace.mjs film.mp4` also sees big changes without a cut (a card popping in, the camera gliding to a new place) by comparing frames 0.25 s apart; tested on a painted map explainer, AI-video reels and the stick figure film. A one-take format is told to land its hook with a big move or line instead of a cut.
- Errol Morris crew corrected (Fog of War: Robert Chappell with Peter Donahue). `tools/harness-test.mjs` covers the sheet, voice timing, short arc, director sheet, pace and treat.

## 2.36.0 (2026-12-04)

- The second brain. `project.mjs pick` remembers each video's choices (look, hook, thumbnail, music, voice, director, title; platform and length are read by themselves), and `project.mjs learn` compares every pick with your usual views, click-through and retention across all your videos, saving `brain.json`. Under 3 videos a pick is a hint; 3 or more all the same way and over 10% is a rule. `new` lists what worked and what did worse before you start, and `next` shows the lessons for the stage you are on. `project.mjs files` lists every stage's files and `project.mjs stage` gives one stage as JSON.
- The agentic operating system. New `agents.mjs`: one agent per stage (producer, ideas, researcher, planner, writer, board artist, art director, cinematographer, gaffer, maker, editor, sound designer, finisher, packager, publisher, promoter, analyst). `run` says who works next, `brief` writes the full task from the project's own brief, picks and lessons, and `gate` shows what was handed in; the maker answers `--approve` or `--redo "what to change"`, and the note goes into the next brief. No agent can start before the gate in front of it is approved. The Claude Code plugin ships the 17 agents as subagents, one named after each stage.
- "Run it with agents" and the second brain in `guides/lifecycle.md`.

## 2.35.1 (2026-12-04)

- Tested end to end on a real 110 s film (why bridges collapse, stick figure, Fish voice). `sheet.mjs sheet.json` now keeps your own fields through a rebuild, and a `strike` (seconds) on a shot puts its release on that time, so the strike can land on the stressed word of a recorded voice. The pace check counts the triple hook by when the snapback lands, not when its shot ends.
- `pace.mjs film.mp4` reads line art right: the cut threshold follows the film's own scene scores (thin lines on a page score far below 0.3 on a cut), even rhythm is judged on clear cuts only, and dark ink on a bright page counts as contrast, not flat light.

## 2.35.0 (2026-12-04)

- All 204 Camera and shots pictures now share one scene: a fisherman in a red beanie and yellow raincoat on a harbour quay at dusk, with a woman in a teal coat and a man in a navy jacket. Only the framing, angle, lens or move changes from picture to picture, so shots can be compared side by side. Made with a GPT image model on Fish Audio; the lighting pictures from 2.33.1 stay.
- The camera guide sheets (sizes, angles, lenses) are rebuilt from the new pictures, and the 204 palettes are measured again.

## 2.34.0 (2026-12-04)

- Video plans from 20 s up follow the retention arc: the triple hook (Context, Lean, Snapback) in the first 4 s, then a Stakes > Question > Headfake > Rehook loop every 10 to 15 s, each loop one named step bigger, then a payoff and a tease. Every shot has a role and an intensity; no more "part 2 of 4" copies.
- Every plan prints an action sheet: for each shot, the subject, prop, background, camera, text and sound as timed keys (anticipation, release, shock, settle) in frames at the style's fps. New `sheet.mjs` saves it as JSON, and `kit.js` reads it with `K.cue(sheet, obj)`.
- New `pace.mjs`: fails a plan or a finished film with a dead stretch over 4 s, no hook, more than 15 s between rehooks, or even shot lengths.
- Every director in `directors.json` has a `crew` block: their regular cinematographer, composer, editor and production designer, checked against published credits, with the methods each is known for (or "no regular one", never invented). New `treat.mjs --director <id> --idea "..."` writes the whole film the way that director and crew would make it: vision, structure, every department's rule on every shot, and the action sheet.
- The action sheet has a light row, and every move has follow-through and secondary action and a Foley sound. The check flags the cheap versions: constant-speed motion, flat even light and silent motion, in a sheet or (light and sound) in a finished film.
- Direction and storyboard guides explain the arc and the sheet, and a normal versus Nolan-directed example of one idea; worked 2-minute example in `examples/bridges-2min.md`.

## 2.33.2 (2026-12-04)

- All 204 Camera and shots pictures remade as real editorial photographs. Each one teaches its framing, lens or camera move with one invented person in a believable place, so the shot size, angle or movement is easy to read at thumbnail size.

## 2.33.1 (2026-12-04)

- All 291 Lighting pictures remade as real editorial photographs: one invented person or a real object in a believable place, lit by a source you can point at, with the direction, softness and colour of the light easy to read at thumbnail size.

## 2.33.0 (2026-12-04)

- Pictures for the last 14 styles of 2.32.0: product turntable, testimonial, founder story, comparison, hands demo and lifestyle montage adverts, and the prop design, expression, line-up, shape language cast, silhouette test, costume callout, creature design and pose sheets. Made with a GPT image model; every product, brand and character is invented. "No picture yet" is gone from them, and their film settings are now measured from their own pictures instead of borrowed from related styles.

## 2.32.0 (2026-12-04)

- Audit of the thin sections. Typography, logos and product films were spread over Graphic design and Television rather than missing; 54 new styles fill the real gaps:
  - Colour grades (new group): two-strip Technicolor, sepia-toned print, green tint thriller, desaturated war, split-tone, faded matte, seventies warm, cold clinical.
  - Type: outline echo, type on a path, handwritten write-on, giant cropped headline, text scramble decode, highlighter, masked line reveal, end credits roll.
  - Transitions: cross-dissolve, dip to black, clock wipe, push slide, glitch, spin, luma fade, barn door wipe.
  - Logos and branding (new group): line-draw and particle logo reveals, wordmark, emblem badge, letterform, negative-space logo, brand pattern system, brand guideline page. Every logo is invented.
  - Hooks (new group): result-first, question, contrarian, stakes, mystery object, pattern interrupt, direct address, visual paradox.
  - Adverts (new group): product turntable, testimonial, founder story, comparison, hands demo, lifestyle montage.
  - Character design (new group): prop design, expression, line-up, shape language cast, silhouette test, costume callout, creature design, pose sheets.
- 40 of them have pictures made in code from the library's own pictures (`tools/audit-pics.mjs` and `tools/audit-pics.html`): grades with ffmpeg, type, transitions, logos and hooks drawn on a canvas. The 14 advert and character design styles wait for ChatGPT or Grok pictures; their prompts and video plans work now.

## 2.31.0 (2026-12-04)

- New promote guide: what promotion can and can't do, the first hour, cut-downs from a long video with the related video link, posting natively per platform (Test & Compare, trial reels, collab posts), sharing in communities with the value in the post, comments, collaborations, the long tail, what never to do, three levels.
- New measure guide: when to look, which number judges which part (reach, packaging, first second, story, promise), comparing with your own usual, reading the retention line, one change at a time, the log, what numbers can't tell you, the changed meaning of views, three levels.
- New `promote.mjs`: `--plan` a dated promotion plan from the project's post date; `--cuts` the moments of a long script that work as short clips; `--check` flags engagement bait, generic asks, hashtag walls, link-only posts and hype words.
- New `measure.mjs`: `--read` a YouTube Studio export against your median with the part to fix per video and one change for the next; `--retention` the opening drop, dips, rewatched parts and the ending, matched to script lines; `--log` says which changes are noise, hints or rules; `--project` reads results logged with `project.mjs`. Sample data in `examples/measure/`.
- `project.mjs next` now points the promote and measure stages to the new tools.

## 2.30.0 (2026-12-04)

- New `project.mjs`: `new` makes one folder per video (board, assets, make, edit, sound, out) with a brief, fact sheet, budget, ideas list and board script to fill in; `status` reads the files and runs the brief, fact and camera checks to show which of the 17 stages are done, started or to do; `next` names the next stage, its guide and the commands; `done` and `undo` mark stages a file can't prove; `log` keeps views, click-through and retention after posting.
- New worked example, `examples/project-molasses/`: a 30-second Short on the 1919 Boston molasses flood, taken through stages 0 to 7 with sourced facts (two independent sources per claim, a primary source, a disputed table) and every check passing.
- `facts.mjs`: estimates said with "about" no longer need a primary source; comment lines in the script are skipped; names after "In", "The" and similar words are matched without them.

## 2.29.0 (2026-12-04)

- New shooting guide: gear in the order to buy it, camera settings, framing, light and sound on set, talking to camera, b-roll and the five-shot sequence, coverage and continuity, the shooting order, files, permission and safety, three levels.
- New AI video guide: when to use a video model, still first then motion, writing the motion prompt, keeping characters consistent, what models do badly, credits, fixing and joining shots, sound, disclosure rules, no slop, three levels.
- New `make.mjs`: `--video` writes a start-still prompt (style, framing without moves, the character card only where a person is in the shot, the light card) and a motion prompt (one camera sentence, the action, what stays) for every shot of a board script, with clips and credits; `--lint` checks a motion prompt for hype words, several moves or actions, negatives, text, moves models fake badly, crowds, detailed hands and named artists; `--shoot` groups shots by place and camera set-up, widest first, with lenses and checklists.
- `camera.mjs --say` sentences no longer assume the subject is a person.

## 2.28.0 (2026-12-04)

- New plan guide: the one-page brief; choosing the way of making per part (filmed, code, video model, footage, moving stills); the budget with tries and 20% for fixes; the schedule worked back from the post date; tests before making; risks and backups; files and folders; working with others; no slop; three levels.
- New `brief.mjs`: `--brief` writes a 20-line brief; `--check` flags empty lines and vague answers ("everyone", "viral", "cinematic", "TBD"); `--budget` totals paid steps with and without tries, the cost per finished second and the biggest cost, and says whether it fits what you have; `--schedule` lays eleven stages plus a buffer back from the post date by length, way of making, level and hours a day, and when the start is already past, gives the earliest real post date.

## 2.27.0 (2026-12-04)

- New research and fact-check guide: start with the question; the source ladder (primary, secondary, tertiary, leads); two independent sources and circular reporting; reading a study; numbers; quotes; pictures, footage, maps and licences; chatbots as leads only; the fact sheet; saying what is uncertain; citing on screen and in the description; corrections; legal basics; no slop; three levels.
- New `facts.mjs`: `--sheet` writes a fact sheet (claims, sources, disputed claims, quotes, assets with licences); `--check` flags claims with no source or one, sources that copy each other, numbers with no primary source, chatbots, social posts, list sites and blogs used as proof, Wikipedia cited directly, "studies show" and round numbers; `--script` lists every number, year, name, quote and strong word in a script that is not on the sheet (it reads "2.3 million" and "2,300,000" as the same); `--cite` prints on-screen source lines and the description list.

## 2.26.0 (2026-12-04)

- New idea guide: what a good idea is and the five questions (who, click, show, edge, promise); where ideas come from; finding outliers and reading them, with a worked example from 30 real Veritasium videos; 16 angles on any topic; sharpening; testing the packaging before making; scoring a list; series; short-form ideas; no slop; three levels.
- New `ideas.mjs`: `--angles` gives 16 ways into a topic with draft titles and hook stances; `--series` gives 12 repeatable formats; `--outliers` reads a CSV of titles and views (from YouTube Studio, vidIQ, NexLev or a spreadsheet), finds the videos that beat their own channel's median, and shows what they share against the rest; `--score` ranks an idea list from your own click, make and edge scores plus text signals (clear, gap, specific, stakes), marks chatbot phrases as slop and says what to sharpen.

## 2.25.0 (2026-12-04)

- New camera guide: the six decisions for every shot; shot sizes, angles and lenses, each with a side-by-side sheet of the same character; moves and what each says; rigs; focus, shutter and frame rate; composition; coverage, the line and the 30 degree rule; vertical video; camera for AI video models, code films and phones; a camera card; no-slop rules; three levels.
- New `camera.mjs`: `--pick` gives a camera recipe (size, angle, lens, move, rig, why, styles to read) for 14 feelings and 14 kinds of video; `--say` turns shorthand like "MCU, low, slow push in, 35mm" into a plain sentence for a video model; `--check` reads a board script and flags jump cuts, moves that fight across a cut, too much motion, repeated big moves, dutch angles, missing wides and close-ups; `--card` prints a camera card.
- `tools/camera-pics.mjs` builds the sheets from the camera styles' own pictures.
- The camera styles list now links to the camera guide.

## 2.24.1 (2026-12-04)

- Pictures for the finish guides, all drawn in code: one shot in every colour look, a washed-out shot before and after `--balance`, the scopes with the skin line, and the six caption styles on a vertical and a wide frame. `tools/finish-pics.mjs` remakes them from a grading plate drawn with kit.js (`tools/finish-plate.html`).
- Fixed: `grade.mjs --look` at a strength under 1 showed mostly the ungraded picture (the layers were the wrong way round).
- `grade.mjs --balance` now stretches levels around the middle (up to 2 times), so a washed-out shot gets its contrast back without going dark.

## 2.24.0 (2026-12-04)

- New colour guide: correct, then match, then the look; reading the waveform, parade and vectorscope; the skin line; matching to a hero shot; looks chosen by feeling; colour for code films; HDR; three levels and no slop.
- New `grade.mjs`: `--check` lists each shot's black, middle and white levels, colour cast and saturation, and flags crushed blacks, clipped whites, washed-out or dull shots and jumps in brightness or colour at the cuts. `--scopes` draws a frame with its waveform and vectorscope, with the skin line. `--sheet` shows one frame per shot. `--balance` gently fixes levels and colour casts, `--match` copies a hero shot's levels and colour, `--look` adds one of 13 looks at any strength, and `--lut` takes any `.cube` file.
- New VFX guide: when a story needs an effect, the kinds of effect, the eight things that make an effect sit in the shot, keying and tracking, effects in code films, AI inserts, planning, three levels and no slop.
- New captions and export guide: subtitles, burned-in captions, titles and callouts, six caption styles, reading rules, where captions go on vertical video, and export settings for YouTube, Shorts, Reels, TikTok and Facebook.
- New `captions.mjs`: reads SRT, VTT or whisper JSON and writes styled captions (film, doc, bold, karaoke, boxed, quiet) placed out of the apps' buttons, burns them into a video, always writes a clean subtitle file to upload, shows every style on one frame (`--demo`), and checks reading speed, line length, timing, flicker and bad line breaks (`--check`).
- New `export.mjs`: one file per platform from one master, at the right shape (crop around a focus point, a blurred fill or bars), H.264 yuv420p with Rec. 709 tags, a high bitrate, AAC at -14 LUFS and fast start, with captions made for each shape; `--check` says whether a file is ready to upload.

## 2.23.0 (2026-12-04)

- New editing guide: what editing decides, 26 kinds of video and how each is cut, pace, cuts, transitions, zoom, cover, words, sound in the edit, editing to the style, the order of work, tools, three levels and no slop.
- New `edit.mjs` and `scripts/edits.json`: a recipe for each kind of video (podcast, podcast clip, talking head, long and short explainers, cartoon story, cartoon Short, preschool cartoon, documentary, true crime, vlog, travel, tutorial, review, gaming, top 10, reaction, sketch, short film, music video, fan edit, ad, trailer, recipe, sports, wedding). It prints the sections with times and shot lengths, how it is cut, nevers, the editing styles that fit, a timed cut list and checks.
- Edit mockups drawn in code: `--png` draws the frame, the recipe and the timeline tracks of that kind of video; `--mock` writes a page that `render.mjs` turns into a moving mockup. The guide shows them.
- `rank.mjs` has an Edit recipe stage, and editing styles now follow the kind of edit: talk edits rank F for a cartoon or a film.

## 2.22.0 (2026-12-04)

- New section, Direction: 51 directors with a picture each, in five groups (film structure and suspense, film mood and image, documentary, comedy TV and music video, animation), and a list page.
- Every director is a full set of directing rules in `scripts/directors.json`: the vision, five story beats, camera, light, editing, sound, words, people, signature moves, how to use it in an explainer and a Short, what to avoid and checks.
- `find.mjs --director <name>` adds a director to any style's video plan: the story beats become the director's (Nolan: the effect first, cross-cut timelines, a hidden fact paid off at the end), the camera, cut and sound rules gain the director's, the key still prompt gets a direction line, and the checks grow. `--director list` lists them; `--director nolan` alone shows one.
- `script.mjs --director <name>` writes the beat sheet with the director's beats after the triple hook.
- `rank.mjs` has a Direction stage: every director ranked SS to F for the idea, goal, mood, platform and whether you have footage.
- New direction guide: what a director decides at each stage, the vision in one page, story order, camera, time, directing people and AI tools, how to borrow a method without copying, a checklist, no slop and three levels.
- The director pictures are made with a chat image maker, as invented scenes, never frames from the films.

## 2.21.0 (2026-12-04)

- New sound guide: recording and cleaning a voice, AI voices done honestly, dialogue, choosing and licensing music, effects, foley, ambience, the mix, loudness for every platform, listening three ways, no slop, three levels.
- New `mix.mjs`: cleans a voice, dips the music under it, adds effects and ambience, and sets the platform's loudness in two passes; `--check` measures a finished film (loudness, peaks, range, silence at the start, dead gaps).
- New `rank.mjs`: one idea, platform and goal in; hook stances, story methods, visual styles, camera, light, edit styles, sound and thumbnails ranked from SS to F out, each with its reason. Slop and copies of famous channels' looks rank low.
- The script guide has what top short-form teachers say about hooks and stories, checked: find the key picture first, four layers that say one thing, six stances for any idea, the order of the opening, villains, rehooks, one repeatable line, the attention ladder, and a table of what is proven and what is folklore.
- Thumbnails are not always yellow: with no `--accent`, `thumb.mjs` picks the bright colour furthest from the picture. The publishing guide shows other looks top channels use.
- The whole-road guide ranks every choice up front and explains why originality, the right niche and visible effort beat AI slop.
- Six lighting portraits remade with a chat image maker instead of Blender figures: loop, butterfly, split, rim, underlight, golden hour backlight.

## 2.20.0 (2026-12-04)

- New section, Thumbnails and covers: 14 styles with pictures (yellow box, big word, number, question band, quote card, clean picture, circle and arrow, map circle, series badge, versus, before and after, top hook cover, yellow box cover, reel grid covers), and a list page.
- `thumb.mjs` has three new looks (before-after, quote, top-hook) and `--badge` for a series or length badge. The vertical yellow box now sits the picture lower, so the words stay off the face.
- The publishing guide has the yellow-box look frame by frame, what changed views when creators changed a thumbnail or a title, and hooks per platform from a study of breakout Reels, TikToks and Shorts.

## 2.19.0 (2026-12-04)

- Films without a browser: where no browser runs (ChatGPT, bare containers), render.mjs and sound.mjs now play films drawn with kit.js on a canvas from npm (@napi-rs/canvas). Install once with the command doctor gives. All 28 example films match Chrome (similarity 0.99 or better), and fonts are picked the way a browser picks them.
- Tested end to end in ChatGPT: a stick figure film made with the skill's own steps (storyboard, picture sheet, render, sound, finish, review), as a 1080p MP4 with sound.
- Pages from film.mjs still need a browser, because they use WebGL. With no browser they stop with a plain message saying to draw the film with kit.js.

## 2.18.0 (2026-12-04)

- New publishing guide: a table for YouTube long, Shorts, Instagram Reels, TikTok and Facebook Reels (shapes, covers, limits, hashtags, safe areas), what makes a thumbnail work, the yellow-box look and why it is read first, covers for vertical video, title shapes, description and caption templates, subtitles, tags and hashtags, posting checklists, testing, promotion and the numbers to watch.
- New `thumb.mjs`: a YouTube thumbnail and a vertical cover from one picture in seven looks (yellow box, big word, number, versus, question, clean, circle), inside each platform's safe area, with your font and colour, and a test sheet at real size, in grey and in the profile grid crop.
- New `publish.mjs`: a checklist per platform, and a check of titles, descriptions, captions and hashtags for length, what shows before "more", greetings, bait words, capitals, emoji and broad tags.
- The storyboard guide now says that chat-app image makers (ChatGPT, Grok) are fine for board pictures.
- New ROADMAP.md: every stage, what is done and what is next.

## 2.17.1 (2026-12-04)

- Tested in ChatGPT (Work mode): search, prompts and style mixes work. Its workspace has no working browser, so films come as film.html there.
- A browser launcher that points at a browser that was never installed is now skipped, so doctor tells the truth.
- With no browser, the skill now hands over film.html instead of redrawing the film in other code, which lost the style.

## 2.17.0 (2026-12-04)

- New storyboard guide: the five kinds of board, splitting a script into shots, what each box holds, shot sizes, angles and moves with their styles, joining shots (the line, screen direction, eyelines, match cuts, coverage), drawing at three levels, boards made with an image model, the animatic, and a check.
- New `board.mjs`: turns a script into a timed shot list, printable boards and an animatic that plays each shot with its camera move, words and on-screen text, and renders to MP4. It flags shots with no picture, too many words for their time, jump cuts and every shot pushing in. With `--style` it writes a picture prompt for every shot.
- The lifecycle and the skill now go script, then boards, then building.

## 2.16.1 (2026-12-04)

- A risograph film made under the new rule: why your ears pop on a plane. Three inks, air drawn as halftone dots, cuts and the pop on the beat. 28 films.

## 2.16.0 (2026-12-04)

- New guide, The whole road: every stage of making a video, from what it is for, the idea and research to publishing, promoting and reading the numbers. Each stage has a first-video, getting-good and pro level and a rule against slop.
- New script guide: the triple hook, kinds of hook, 19 story methods (modern story arc in loops, explainer curve, three acts, story circle, kishotenketsu, but and therefore, problem-agitate-solve and more), writing lines, dialogue and narration, endings, and what chatbot scripts sound like.
- New `script.mjs`: prints a method's beats with times and word counts for any length, and checks a script for length, a late topic, greetings, long sentences, reading level, chatbot phrases and "and then" chains.
- The skill now starts by asking what the video is for, then walks through the stages at the user's level.
- Guides are linked from the home page; the storytelling list links the script guide.

## 2.15.0 (2026-12-04)

- New no-slop guide, in the skill and on the site: the default AI-video look to leave out, the user's own fonts, colours and music, real texture, and a check on every key frame and picture sheet.
- New `beats.mjs`: finds a song's tempo, bar lines and strongest hits, so cuts and big moves land on the music.
- Films now ask once for brand files and a music track.

## 2.14.0 (2026-12-04)

- Camera styles now play their own move when shown as a film: zoom out goes out, tilt up goes up, pan left goes left, orbits circle. Before, every camera style pushed in, so many looked reversed.
- New section, Lighting: 297 face patterns, setups and ratios, contrast, tools, daylight, lamps, colour, shadows, air, stage and screen genres, product, moving, computer and story light. Every picture was lit with real light sources in 3D.
- New list page, Lighting styles and setups: 366 styles with the existing ones.
- New lighting guide, in the skill and on the site.
- 4,716 styles.

## 2.13.0 (2026-12-04)

- 8 more famous styles, each with its own picture: Annie Leibovitz painted portraits, Orozco fire murals, Tamayo earth figures, Hirst spots and specimens, Koons mirror sculptures, Winslow Homer sea watercolours, a glowing alien jungle epic and a summer shark thriller. 4,419 styles.
- Raphael, Millais, Waterhouse, Apex and Alien now find the styles that already cover them.

## 2.12.1 (2026-12-04)

- Claymation, puppet stop-motion, film noir and samurai anime films are back, now drawn in code with sound. 27 films, all code.

## 2.12.0 (2026-12-04)

- Cleaner detailed prompts for still pictures: no sound or timing words, no video checks, no sentence said twice, and no repeated or contradicting negatives. 2,142 of 4,411 prompts changed.
- 8 more films drawn in code, with sound: watercolor, ink wash, chalkboard, neon sign, stained glass, crayon, ASCII art and isometric. 23 in all.
- Atari blocks and Vector arcade films build up like a CRT screen being drawn, line by line. Their old build-up barely changed a black screen.
- Every film on the site and in the README is now drawn in code. The four test clips made with a video model are gone.

## 2.11.0 (2026-12-03)

- 86 more famous styles: painters, photographers, series, films, anime and games, each with a prompt and a film plan. Their pictures come later.
- Famous names now lead to the new styles.

## 2.10.1 (2026-12-03)

- Works where a sandbox blocks the temporary folder, and says so when it cannot write at all.

## 2.10.0 (2026-12-03)

- Runs in Codex as a plugin, in anything that reads `~/.agents/skills`, and as a zip to upload.
- Films no longer need the network: the scripts talk to the browser over a pipe, and find Chrome, Edge, Chromium and Playwright's browser.
- Works inside containers and locked sandboxes. Node 18 or newer is enough.
- `doctor.mjs` says what works on this machine.
- Missing files and tools are reported in plain words.
- A test makes one of everything on Windows, macOS and Linux, and again on Linux as root with the network off.

## 2.9.0 (2026-12-03)

- Moving previews: every style page plays the skill film of its picture live, with the style build, camera and frame rate. Hover a gallery card to see it there. Respects reduced motion and data saver.
- `picture.js` compiles only the builds a film uses, so films start faster.
- Author name: Shihaan Hussain Irshad.

## 2.8.0 (2026-12-03)

- New section, Camera and shots: 204 shot sizes, angles, moves, rigs, lenses, focus and shutter techniques, compositions, devices, frame shapes and blocking patterns. Every picture was shot in one 3D set with a real lens and camera position.
- New list page, Camera shots, angles and moves: 267 styles with the existing ones.
- Film settings for the new styles, measured by the new `tools/palettes.mjs`. All 204 pass the film check.
- 4,325 styles.

## 2.7.0 (2026-12-03)

- Search understands plain words, British and American spelling, spelling mistakes and about 200 famous names ("naruto", "van gogh", "spiderverse"). The gallery uses the same search.
- `--mix`: one style's drawing with another's colour, light and surface.
- `--like`, `--list`, `--section` and `--surprise`. Every result has a link to its picture.
- A wrong slug now suggests the closest ones.
- Fixed: 800 or so prompts said that dress and objects belong to a category ("Mood and color") as if it were a place.
- README: a one-minute start, and corrected test notes.

## 2.6.0 (2026-12-03)

- Film code for every style: `film.mjs` turns your pictures into a film, built on screen the way that style is made (15 builds), with camera, depth, cuts and sound.
- `--draw yes` starts a rough scene in code in the style's own colours.
- `tools/film-check.mjs` renders seven moments of every style: 4,119 of 4,121 pass; two very dark game styles move less than it asks.
- README: corrected test notes and install line.

## 2.5.0 (2026-12-03)

- New section, Video editing: 79 styles in 11 groups, each with a picture, a hand-written plan and notes.
- New list page, Video editing styles: those 79 and 149 existing styles together.
- 4,121 styles.

## 2.4.1 (2026-12-03)

- New style: Cinematic podcast edit, with its picture, hand-written plan and notes. 4,042 styles.

## 2.4.0 (2026-12-03)

- Every one of the 4,041 styles now has its own hand-written motion, picture notes and negatives.
- Pictures for the last 151 styles: every style has one.
- Five new code films (geometric, map, kinetic type, papercut, generative) and four clips from a video model (clay, puppet, noir, anime).

## 2.3.0 (2026-12-03)

- Longer prompts: a key moment, shape language, line and edges, viewpoint, materials, colour use, level of detail, mood and correctness, with craft rules written for each of the 18 sections.
- Longer negatives, with the usual mistakes of each section.
- The short prompt moved into a fold.

## 2.2.0 (2026-12-03)

- Hand-written motion, picture notes and negatives for all 525 Animation styles.
- New: 71 storytelling styles, each with its own five story beats, and 80 named game looks. They have prompts and video plans, but no pictures yet.
- Style list pages, page titles, descriptions and structured data for search engines. Every style page now holds its full prompt as plain text.

## 2.1.1 (2026-12-03)

- Fixed the gallery page script, which was broken in 2.1.0.
- The check now tests page scripts for syntax errors.

## 2.1.0 (2026-12-03)

- Image prompts are about twice as long and cover staging, palette, light, depth, proof details and an acceptance check. Negative prompts cover medium, group and common image-model errors.
- The gallery shows the full prompt and the negative prompt.
- Hand-written plans and picture notes for all 342 History and world art styles.
- Five more films: oil, cross-stitch, comic, poster and chart.

## 2.0.0 (2026-12-03)

- A video plan for all 3,890 styles.
- A detailed image prompt and a negative prompt for every style.
- The skill makes films: plan, code drawing, render, sound, finish and review.
- Five films made with it, with their source.

## 1.0.0 (2026-12-03)

First release: 3,890 styles in 17 sections, the gallery, the open data and the Claude Code skill.
