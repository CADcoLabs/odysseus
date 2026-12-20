<p align="center">
  <a href="https://odysseus.click/"><img src="docs/cover.jpg" width="100%" alt="Twelve pictures from the library, each in a different visual style"></a>
</p>

<h1 align="center">Odysseus</h1>

<p align="center"><b>5,110 animation, motion and image styles, from cave art to games and memes. Each has a detailed AI prompt, a negative prompt and a video plan. Free gallery and Claude skill.</b></p>

<p align="center">
  <a href="https://odysseus.click/"><b>Open the gallery</b></a> ·
  <a href="#start-in-one-minute">Skill for Claude, Codex, OpenCode and more</a> ·
  <a href="data/styles.json">Data</a> ·
  <a href="CONTRIBUTING.md">Contribute</a>
</p>

<p align="center">
  <a href="https://odysseus.click/"><img src="https://img.shields.io/badge/gallery-live-c8330f" alt="Gallery: live"></a>
  <img src="https://img.shields.io/badge/styles-5%2C110-111" alt="5,110 styles">
  <img src="https://img.shields.io/badge/pictures-5%2C110-111" alt="5,110 pictures">
  <a href="LICENSE"><img src="https://img.shields.io/badge/code-MIT-blue" alt="Code: MIT"></a>
  <a href="LICENSE-CONTENT.md"><img src="https://img.shields.io/badge/content-CC%20BY%204.0-blue" alt="Content: CC BY 4.0"></a>
</p>

<p align="center">Made by <a href="https://github.com/shihaanhussain">Shihaan Hussain Irshad</a></p>

<p align="center">
  <a href="https://odysseus.click/films/launch.mp4"><img src="docs/films/launch.gif" width="320" alt="The launch film: a flood of library pictures, the count thousands of styles, then one sentence turning into a stick figure, watercolor and blueprint film"></a><br>
  <sub>The launch film, 35 seconds, made with the skill: library pictures, films drawn in code, a Fish voice and music written in code. <a href="https://odysseus.click/films/launch.mp4">Play with sound</a> · <a href="https://odysseus.click/films/six.mp4">How each picture builds</a></sub>
</p>

## One sentence in, a finished video out

Say *"make a video about why octopuses have three hearts"*. A couple of minutes later you have the video, its title, a description and a thumbnail. It is free, it runs on your own computer, and nothing is uploaded or posted for you.

**In 30 seconds, what you get:**
- **A finished video on the first try:** script, voice, a film in one of 5,110 styles, captions, plus a title, description and thumbnail. A "Made with Odysseus" line sits at the end of the description; delete it if you like.
- **Free by default:** every step runs in code with free, open-source tools. If you already pay for an image model or a voice (ElevenLabs, Fish Audio), it plugs them in, and it asks before spending a single credit.
- **A whole crew when you want more:** say *"full mode"* and 21 agents take it from idea to results, stopping for your yes only twice.

**See one made on the full road:** [*Why isn't the sky purple?*](https://odysseus.click/demo/why-isnt-the-sky-purple.mp4) (42 s, watercolor painted in code, a Fish Audio voice). Every file behind it, from the brief and the sources to the film and the mix, is in [examples/project-sky](plugin/skills/odysseus/examples/project-sky).

<p align="center"><a href="https://odysseus.click/demo/why-isnt-the-sky-purple.mp4"><img src="docs/demo/why-isnt-the-sky-purple.jpg" width="280" alt="Why isn't the sky purple? A blue sunset on Mars, painted in watercolor"></a><br><sub><a href="https://odysseus.click/demo/why-isnt-the-sky-purple.mp4">Play with sound</a></sub></p>

**The road, one agent per stage:**

```
idea → research → plan → script → board → look → make → sound → edit → audit → package → (you post) → results → the next video
                                                   ↑ stop 1: your yes before anything is made      ↑ stop 2: your yes on the finished film
```

Each stage is an agent with its own check; a live page (`progress.html`) shows where the road is, what was decided, what is waiting for you and what has been spent.

**Install in Claude Code** (other apps below):

```sh
claude plugin marketplace add shihaanhussain/odysseus@skill && claude plugin install odysseus@odysseus
```

## Start in one minute

**In the browser:** open the [gallery](https://odysseus.click/), search, type your subject, copy the prompt into any image tool.

**In Claude Code:**

```sh
claude plugin marketplace add shihaanhussain/odysseus@skill
claude plugin install odysseus@odysseus
```

**In Codex:**

```sh
codex plugin marketplace add shihaanhussain/odysseus@skill
codex plugin add odysseus@odysseus
```

**In OpenCode:**

```sh
git clone --depth 1 -b agents https://github.com/shihaanhussain/odysseus ~/.config/opencode/skills/odysseus
node ~/.config/opencode/skills/odysseus/scripts/agents.mjs write --opencode
```

The second line adds the stage agents (21, plus 5 for film shoots) as OpenCode subagents in `~/.config/opencode/agents`. OpenCode also finds the skill in `~/.claude/skills` and `~/.agents/skills`, so one copy can serve Claude Code, Codex and OpenCode. It runs with any model OpenCode supports. The scripts behave the same with every model; following the long road, writing film code and checking frames by eye (this needs a model that sees images) go better with bigger models.

**In Cursor, or anything else that reads `~/.agents/skills`** (Codex and OpenCode do too):

```sh
git clone --depth 1 -b agents https://github.com/shihaanhussain/odysseus ~/.agents/skills/odysseus
```

**In a chat that takes skill uploads, such as ChatGPT:** upload [odysseus.zip](https://github.com/shihaanhussain/odysseus/raw/skill/odysseus.zip). In ChatGPT, add it under Skills (Add, then Upload) and use it in **Work** mode. Plain Chat mode does not run skills. Search, prompts, plans and films all work there. With no browser in its workspace, films drawn with kit.js render on a canvas from npm instead.

**No skill support?** Any assistant that can run commands can use the scripts. Tell it to read `SKILL.md` in that folder.

**A host that takes MCP servers (optional):** `plugin/mcp/server.mjs` offers six of the scripts as tools over stdio (search and prompts, the first look-around, project status, the agents, a brain note, the film checks). Nothing loads it by default and the skill works fully without it. To add it, run `npm install` once in `plugin/mcp`, then `claude mcp add odysseus -- node <full path>/plugin/mcp/server.mjs`, or the same entry in another host's MCP config. It spends no credits.

Then just ask:

| You say | You get |
|---|---|
| *A lighthouse keeper in the Warli style* | A detailed prompt and its negative, or the picture if you have an image tool connected |
| *Which styles suit a sad bedtime story?* | A few that fit, each with a link to see it |
| *A street market, drawn like Warli but lit like film noir* | One prompt that mixes two styles |
| *A 30 second stick figure video about why you cannot tickle yourself* | A finished MP4 with sound |
| *Turn these four photos into a cyanotype film* | Your pictures, built on screen the way that style is made |
| *Surprise me* | Styles you did not know existed |

You do not need the exact name. "naruto", "watercolour", "claymaton" and "make it look like an old map" all find something. It asks before spending credits on anything.

### Your first video in two minutes, free

Say *"make a quick free video about why octopuses have three hearts"*. That is light mode: no questions, no credits, nothing uploaded. Claude writes the script, a voice reads it (your Fish Audio or ElevenLabs voice if you have one, else your pick of the free voice built into your computer or Kokoro), the film is built in a style for as long as the voice, captions are burned in, and you get `video.mp4` with `title.txt`, `description.txt` and a thumbnail. A first-time maker gets light mode without asking for it. When you want more (pictures of your subject, a paid voice, sound design, the checks before posting), say *"full mode"*.

<p align="center"><a href="https://odysseus.click/films/light.mp4"><img src="docs/films/light.gif" width="240" alt="A light-mode video: a ukiyo-e woodblock picture builds on screen while a free voice reads six short lines, with bold captions"></a><br><sub>Made in light mode with one command: Kokoro voice, ukiyo-e style, pop captions, nothing paid.</sub></p>

Films need Node 18 or newer, ffmpeg, and Chrome, Edge or Chromium. `node scripts/doctor.mjs` checks. The scripts install nothing, and work with the network off. Every push is tested on Windows, macOS and Linux.

## What you get

- **5,110 styles**, each with a picture, a detailed prompt and a negative prompt. Plain text, for any image model.
- **A video plan for each.** Movement, frame rate, camera, cuts, sound, finish, a five-part story with times, and checks to pass.
- **A film command for each.** Your pictures become a film, free.
- **Moving previews.** Every style page plays its picture as a film, live in your browser.
- **Style lists.** [Animation](https://odysseus.click/animation-styles/), [motion](https://odysseus.click/motion-styles/), [image](https://odysseus.click/image-styles/), [video editing](https://odysseus.click/editing-styles/), [explainer video](https://odysseus.click/explainer-video-styles/), [game art](https://odysseus.click/game-art-styles/) and [storytelling](https://odysseus.click/storytelling-styles/).
- **No AI look.** Films leave out the default AI-video look (cream cards, italic accent words, spring pop-ins, a whoosh on every cut), use your fonts, colours and music, and land their big moves on your track's beats. See the [no-slop guide](https://odysseus.click/no-slop-guide/).
- **The whole road.** A [map of every stage](https://odysseus.click/lifecycle-guide/) from the first idea to publishing, promoting and reading the numbers, at three levels: first video, getting good and pro.
- **Scripts.** A [script guide](https://odysseus.click/script-guide/) with the triple hook, 19 story methods, dialogue rules, and `script.mjs`, which times the beats for your length and checks a script for chatbot phrases, a late topic, long sentences and a flat rhythm.
- **Storyboards.** A [storyboard guide](https://odysseus.click/storyboard-guide/) and `board.mjs`, which turns a script into a shot list, printable boards and an animatic you can render to MP4, with a picture prompt for every shot.
- **Ranks for the whole road.** `rank.mjs` takes one idea, the platform and the goal, and ranks hook stances, story methods, visual styles, shots, light, edit styles, sound and thumbnails from SS to F, each with its reason, and marks slop as F.
- **Editing by kind of video.** An [editing guide](https://odysseus.click/editing-guide/) and recipes for 26 kinds of video, from podcasts and cartoons to documentaries, tutorials, ads and music videos. `edit.mjs` prints the pace for each section, the cuts, transitions, zooms, b-roll, captions, sound and music, a timed cut list and checks, and draws the timeline as a mockup in code, as a picture or a moving video.
- **Ideas.** An [idea guide](https://odysseus.click/idea-guide/) (five questions every idea must pass, outliers, angles, sharpening, testing the packaging first, series) and `ideas.mjs`: 16 angles on any topic, 12 series formats, outliers from any list of videos with what they share, and a ranking of your idea list from your own scores and the words.
- **Research.** A [research and fact-check guide](https://odysseus.click/research-guide/) (the source ladder, two independent sources, studies, numbers, quotes, picture licences, chatbots as leads only, corrections) and `facts.mjs`: a fact sheet, a check of every claim's sources, a check that every number, name and quote in the script is on the sheet, and source lines for the screen and the description.
- **Plan.** A [plan guide](https://odysseus.click/plan-guide/) (the one-page brief, the way of making per part, budget, schedule, tests, backups, folders) and `brief.mjs`: a brief and a check for empty or vague answers, a budget that counts tries and says if it fits, and a schedule worked back from the post date that gives the earliest real date when time runs short.
- **Camera.** A [camera guide](https://odysseus.click/camera-guide/) with side-by-side pictures of shot sizes, angles and lenses, moves and the reason for each, rigs, focus, composition, coverage, vertical video and camera for AI video models, plus `camera.mjs`: camera recipes for 28 feelings and kinds of video, shorthand turned into a plain sentence for a video model, and a check of a board script for jump cuts, fighting moves and too much motion.
- **Project.** `project.mjs` makes one folder per video with a brief, fact sheet, budget and board script to fill in, reads the files to show which stages are done (21, plus 5 for film shoots), says what to do next with the commands, and logs the results after posting. It always starts by asking what the video is for, who it is for and what will make it better than the rest (`project.mjs questions`), with a link to read for anyone who is not sure. Two worked examples: [a first video](https://github.com/shihaanhussain/odysseus/tree/main/plugin/skills/odysseus/examples/project-molasses) through the first eight stages, and [the launch film](https://github.com/shihaanhussain/odysseus/tree/main/plugin/skills/odysseus/examples/project-launch) through all 21.
- **Promote and measure.** A [promote guide](https://odysseus.click/promote-guide/) (the first hour, cut-downs, native posts, communities, collaborations, the long tail) and a [measure guide](https://odysseus.click/measure-guide/) (which number judges which part, your own usual, the retention line, one change at a time), with `promote.mjs`: a dated promotion plan, the best moments of a long script for short clips, and a spam check for share posts; and `measure.mjs`: your videos against your usual with the part to fix, the retention line matched to the script, and a log that says which changes really worked.
- **Make.** A [shooting guide](https://odysseus.click/shooting-guide/) (gear by budget, settings, light and sound on set, talking to camera, b-roll, permission) and an [AI video guide](https://odysseus.click/ai-video-guide/) (still first, motion prompts, consistent characters, what models do badly, credits, disclosure), a [character guide](https://odysseus.click/characters-guide/) (design, the character bible, keeping a face the same in every tool), with `make.mjs`: a start-still and a motion prompt for every shot of a board script with the clip count and credits, a prompt check, and a filming order grouped by place and set-up.
- **The loop.** A [content loop guide](https://odysseus.click/loop-guide/) and `loop.mjs`: one folder per channel, the next video planned with one test, a publish gate, numbers at 2, 7 and 28 days, each pick scored on its own, script rules from retention, and a formula file that says what is proven, testing and ruled out.
- **Direction.** A [direction guide](https://odysseus.click/direction-guide/) (the vision in one page, story order, camera, time, people, AI tools) and 51 directors, from Christopher Nolan and Denis Villeneuve to Lance Oppenheim and Nathan Fielder. Add `--director nolan` to any video plan and the story order, camera, cuts and sound follow that director while the style keeps the look.
- **Sound.** A [sound guide](https://odysseus.click/sound-guide/) (voice, dialogue, music and licences, effects, ambience, the mix, loudness per platform) and `mix.mjs`, which cleans a voice, dips music under it, sets the platform loudness and checks a finished film.
- **Finish.** A [colour guide](https://odysseus.click/colour-guide/) and `grade.mjs` (checks every shot for clipping, colour casts and jumps between cuts, draws scopes with the skin line, balances, matches shots and adds one of 13 looks), a [VFX guide](https://odysseus.click/vfx-guide/), and a [captions and export guide](https://odysseus.click/captions-guide/) with `captions.mjs` (six caption styles, burned in where the apps leave room, plus a clean subtitle file and a reading-speed check) and `export.mjs` (one file per platform at the right shape, bitrate, colour tags and loudness, and a check before upload).
- **Publishing.** A [publishing guide](https://odysseus.click/publishing-guide/) for YouTube, Shorts, Reels, TikTok and Facebook, `thumb.mjs` for thumbnails and covers in ten looks (yellow box, big word, number, versus, before and after, question, quote, top hook, clean, circle), a [list of thumbnail and cover styles](https://odysseus.click/thumbnail-styles/) with pictures, with a test at real size, and `publish.mjs` for checklists and a check of titles, descriptions and hashtags.
- **Rights, screening, money and archive.** A [rights guide](https://odysseus.click/rights-guide/) and `rights.mjs` (a sheet per asset, licences, consent, AI and paid-promotion labels per platform), a [test screening guide](https://odysseus.click/screening-guide/) and `screen.mjs` (where fresh viewers drifted, against the script), a [money guide](https://odysseus.click/money-guide/) and `money.mjs` (programme thresholds, rough ad ranges, sponsor prices), and an [archive guide](https://odysseus.click/archive-guide/) and `archive.mjs` (pack, back up, a library of reusable parts, the next videos).
- **Complete and stable.** 3.0.0 covers all 21 stages. The parts that describe the outside world (video models, platform labels, money programmes) are checked on a date in `scripts/fresh.json` and refreshed once a month; new styles need no new version ([LIVING.md](LIVING.md)).
- **Roadmap.** All the stages (21, plus 5 for film shoots) and the wish list: [ROADMAP.md](ROADMAP.md).
- **Open data.** One line of JSON per style.

## Films made with it

Drawn in code from the style's own plan, with sound. No video model and no credits. Click one to play it.

<table><tr><td width="33%"><a href="https://odysseus.click/films/stickman.mp4"><img src="docs/films/stickman.gif" width="100%" alt="Why you cannot tickle yourself"></a><br><b>Stick figure</b><br>Why you cannot tickle yourself</td><td width="33%"><a href="https://odysseus.click/films/silhouette.mp4"><img src="docs/films/silhouette.gif" width="100%" alt="The fox who wanted the moon"></a><br><b>Silhouette animation</b><br>The fox who wanted the moon</td><td width="33%"><a href="https://odysseus.click/films/pixel.mp4"><img src="docs/films/pixel.gif" width="100%" alt="Coins make coins"></a><br><b>Pixel-game explainer</b><br>Coins make coins</td></tr><tr><td width="33%"><a href="https://odysseus.click/films/blueprint.mp4"><img src="docs/films/blueprint.gif" width="100%" alt="How a pulley halves the pull"></a><br><b>Thing Explainer blueprint</b><br>How a pulley halves the pull</td><td width="33%"><a href="https://odysseus.click/films/woodblock.mp4"><img src="docs/films/woodblock.gif" width="100%" alt="A wave is printed, then breaks"></a><br><b>Ukiyo-e woodblock</b><br>A wave is printed, then breaks</td><td width="33%"><a href="https://odysseus.click/films/oil.mp4"><img src="docs/films/oil.gif" width="100%" alt="One tree, one day"></a><br><b>Oil painting</b><br>One tree, one day</td></tr><tr><td width="33%"><a href="https://odysseus.click/films/textile.mp4"><img src="docs/films/textile.gif" width="100%" alt="A cottage, day to night"></a><br><b>Cross-stitch</b><br>A cottage, day to night</td><td width="33%"><a href="https://odysseus.click/films/comic.mp4"><img src="docs/films/comic.gif" width="100%" alt="The last biscuit"></a><br><b>Comic strip</b><br>The last biscuit</td><td width="33%"><a href="https://odysseus.click/films/poster.mp4"><img src="docs/films/poster.gif" width="100%" alt="Night train"></a><br><b>Mid-Century Travel Poster</b><br>Night train</td></tr><tr><td width="33%"><a href="https://odysseus.click/films/chart.mp4"><img src="docs/films/chart.gif" width="100%" alt="The billions came faster"></a><br><b>Chart</b><br>The billions came faster</td><td width="33%"><a href="https://odysseus.click/films/geometric.mp4"><img src="docs/films/geometric.gif" width="100%" alt="Point, line, plane, city"></a><br><b>Bauhaus</b><br>Point, line, plane, city</td><td width="33%"><a href="https://odysseus.click/films/map.mp4"><img src="docs/films/map.gif" width="100%" alt="One canal, two voyages"></a><br><b>Route map</b><br>One canal, two voyages</td></tr><tr><td width="33%"><a href="https://odysseus.click/films/kinetic.mp4"><img src="docs/films/kinetic.gif" width="100%" alt="A third of a life, asleep"></a><br><b>Kinetic type</b><br>A third of a life, asleep</td><td width="33%"><a href="https://odysseus.click/films/papercut.mp4"><img src="docs/films/papercut.gif" width="100%" alt="One tree, four seasons"></a><br><b>Paper cut-outs</b><br>One tree, four seasons</td><td width="33%"><a href="https://odysseus.click/films/generative.mp4"><img src="docs/films/generative.gif" width="100%" alt="Nobody leads this flock"></a><br><b>Generative art</b><br>Nobody leads this flock</td></tr><tr><td width="33%"><a href="https://odysseus.click/films/watercolor.mp4"><img src="docs/films/watercolor.gif" width="100%" alt="A harbour painted wet into wet"></a><br><b>Watercolor</b><br>A harbour painted wet into wet</td><td width="33%"><a href="https://odysseus.click/films/inkwash.mp4"><img src="docs/films/inkwash.gif" width="100%" alt="Bamboo in the mist"></a><br><b>Ink wash (sumi-e)</b><br>Bamboo in the mist</td><td width="33%"><a href="https://odysseus.click/films/chalkboard.mp4"><img src="docs/films/chalkboard.gif" width="100%" alt="Why does the moon change shape?"></a><br><b>Chalkboard animation</b><br>Why does the moon change shape?</td></tr><tr><td width="33%"><a href="https://odysseus.click/films/neon.mp4"><img src="docs/films/neon.gif" width="100%" alt="The noodle bar wakes up"></a><br><b>Neon sign</b><br>The noodle bar wakes up</td><td width="33%"><a href="https://odysseus.click/films/stainedglass.mp4"><img src="docs/films/stainedglass.gif" width="100%" alt="A rose window at dawn"></a><br><b>Stained glass</b><br>A rose window at dawn</td><td width="33%"><a href="https://odysseus.click/films/crayon.mp4"><img src="docs/films/crayon.gif" width="100%" alt="My family"></a><br><b>Crayon</b><br>My family</td></tr><tr><td width="33%"><a href="https://odysseus.click/films/ascii.mp4"><img src="docs/films/ascii.gif" width="100%" alt="Launch from the terminal"></a><br><b>ASCII art</b><br>Launch from the terminal</td><td width="33%"><a href="https://odysseus.click/films/isometric.mp4"><img src="docs/films/isometric.gif" width="100%" alt="An island town builds itself"></a><br><b>Isometric illustration</b><br>An island town builds itself</td><td width="33%"><a href="https://odysseus.click/films/clay.mp4"><img src="docs/films/clay.gif" width="100%" alt="Waiting for toast"></a><br><b>Claymation</b><br>Waiting for toast</td></tr><tr><td width="33%"><a href="https://odysseus.click/films/puppet.mp4"><img src="docs/films/puppet.gif" width="100%" alt="The lantern in the wood"></a><br><b>Puppet stop-motion</b><br>The lantern in the wood</td><td width="33%"><a href="https://odysseus.click/films/noir.mp4"><img src="docs/films/noir.gif" width="100%" alt="Heels stop outside"></a><br><b>Film noir</b><br>Heels stop outside</td><td width="33%"><a href="https://odysseus.click/films/anime.mp4"><img src="docs/films/anime.gif" width="100%" alt="Snow on the blade"></a><br><b>Samurai anime</b><br>Snow on the blade</td></tr><tr><td width="33%"><a href="https://odysseus.click/films/risograph.mp4"><img src="docs/films/risograph.gif" width="100%" alt="Why do your ears pop?"></a><br><b>Risograph</b><br>Why do your ears pop?</td><td width="33%"></td><td width="33%"></td></tr></table>

The source of each film is in [`examples`](plugin/skills/odysseus/examples).

## A few styles

<table>
<tr><td align="center" width="33%"><a href="https://odysseus.click/styles/warli/"><img src="docs/img/warli.jpg" alt="Warli"><br>Warli</a></td><td align="center" width="33%"><a href="https://odysseus.click/styles/stained-glass/"><img src="docs/img/stained-glass.jpg" alt="Stained Glass"><br>Stained Glass</a></td><td align="center" width="33%"><a href="https://odysseus.click/styles/paper-cut/"><img src="docs/img/paper-cut.jpg" alt="Paper-cut"><br>Paper-cut</a></td></tr>
<tr><td align="center" width="33%"><a href="https://odysseus.click/styles/wool/"><img src="docs/img/wool.jpg" alt="Wool"><br>Wool</a></td><td align="center" width="33%"><a href="https://odysseus.click/styles/cyanotype/"><img src="docs/img/cyanotype.jpg" alt="Cyanotype"><br>Cyanotype</a></td><td align="center" width="33%"><a href="https://odysseus.click/styles/synthwave/"><img src="docs/img/synthwave.jpg" alt="Synthwave"><br>Synthwave</a></td></tr>
<tr><td align="center" width="33%"><a href="https://odysseus.click/styles/azulejo/"><img src="docs/img/azulejo.jpg" alt="Azulejo"><br>Azulejo</a></td><td align="center" width="33%"><a href="https://odysseus.click/styles/sashiko/"><img src="docs/img/sashiko.jpg" alt="Sashiko"><br>Sashiko</a></td><td align="center" width="33%"><a href="https://odysseus.click/styles/isometric/"><img src="docs/img/isometric.jpg" alt="Isometric"><br>Isometric</a></td></tr>
</table>

[See all 5,110](https://odysseus.click/)

## Sections

| Section | Styles |
|---|--:|
| Explainer | 643 |
| Direction | 69 |
| Video editing | 107 |
| Camera and shots | 205 |
| Lighting | 298 |
| Thumbnails and covers | 22 |
| Animation | 562 |
| Film and documentary | 205 |
| Painting and illustration | 353 |
| History and world art | 364 |
| Architecture and interiors | 206 |
| Fashion and subcultures | 81 |
| Traditional crafts | 236 |
| Print and graphic design | 154 |
| Data, maps and diagrams | 153 |
| Photography | 144 |
| Games | 186 |
| 3D and miniature | 129 |
| Light, motion and effects | 147 |
| Internet and culture | 377 |
| Memes | 242 |
| Horror | 148 |
| Storytelling | 79 |

## What to expect

- Styles that can be drawn (stick figure, silhouette, pixel, blueprint, map, print and many more) are free.
- Clay, puppets, live action and detailed anime look best with a video model. The skill quotes the price first. Without one, it moves layers of a still, which is simpler.
- Every style has a hand-written plan and hand-written picture notes.
- An automatic check rendered the film command for every style. None comes out blank, and all but two very dark game styles (`atari-blocks`, `vector-arcade`) move as much as it asks. The films shown above were also checked by eye, from start to finish.
- The film command moves pictures with a camera, depth and a build. It does not make a character walk or talk. For that, the skill draws the scene in code or uses a video model.

## Run the scripts yourself

Any assistant or terminal can use them. No Claude needed.

```sh
cd plugin/skills/odysseus
node scripts/find.mjs "dark ink horror"
node scripts/find.mjs --prompt warli --mix film-noir --subject "a street market"
node scripts/find.mjs --video stick-figure --subject "why the sky is blue" --seconds 30
node scripts/film.mjs cross-stitch my-film --still a.png,b.png   # any style: your pictures, built on screen the way that style is made
node scripts/render.mjs my-film/film.html my-film/picture.mp4 --fps 24
node scripts/treat.mjs --director nolan --idea "why the town clock stopped" --seconds 120   # the whole film by a director and their crew, shot by shot
node scripts/sheet.mjs stick-figure --subject "why bridges collapse" --seconds 120 --json sheet.json   # every object's keys, frame by frame
node scripts/sheet.mjs stick-figure --lines lines.txt --voice vo.mp3 --json sheet.json   # the same, timed to your recorded voice: a cut per line, a strike per *stressed* word
node scripts/pace.mjs sheet.json                # hook, rehooks, no dead stretch, no cheap motion, light or silence (also on film.mp4)
node scripts/beats.mjs song.mp3                 # tempo, bar lines and the strongest hits, to cut on
node scripts/grade.mjs --check film.mp4         # clipping, colour casts and jumps between shots
node scripts/captions.mjs words.srt caps --style bold --shape 9:16 --video film.mp4
node scripts/export.mjs film.mp4 out --for youtube,shorts,reels,tiktok --subs words.srt
```

## Use the data

```js
const styles = await (await fetch('https://raw.githubusercontent.com/shihaanhussain/odysseus/main/data/styles.json')).json();
const warli = styles.find(s => s.slug === 'warli');
console.log(warli.prompt);
```

| Field | What it is |
|---|---|
| `slug` | Unique id. The picture is `docs/img/<slug>.jpg` |
| `name`, `section`, `group` | Where the style is filed |
| `look` | What it looks like, in a few words |
| `prompt` | The full prompt |
| `palette`, `avoid`, `best`, `reference` | Extra notes, where known |
| `original` | `true`: built from the template and style text used for the picture. `false`: written afterwards to match |
| `noPicture` | There is no picture for this style |

## How the pictures were made

All pictures are AI-generated, most with GPT Image through Magnific. They illustrate a style. They are not historic works, or the work of any creator, studio or community named here.

Some styles are named after a creator, studio, meme or character. Their pictures use invented subjects, so a picture may show the look without the character you know.

This is a big list, but no list of styles is ever complete. [Suggest one that is missing](../../issues/new/choose).

## Build the site

Edit `data/styles.json` or `config.json`, then run:

```sh
node tools/build.mjs
```

It needs only Node. It rebuilds `docs/`, the skill's data and this README from `tools/README.template.md`.

```
data/styles.json   every style
data/video/        motion recipes, story shapes and image notes
docs/              the website (GitHub Pages)
plugin/            the skill, for Claude Code, Codex and others
tools/             build script and templates
```

The grid pictures in `docs/sprites/` are found by each style's `slot`. After adding styles and their pictures, run `node tools/sprites.mjs` (it gives new styles the next free slots and builds any missing grid picture), then `node tools/build.mjs`.

## Licence and credits

Code is [MIT](LICENSE). Text and pictures are [CC BY 4.0](LICENSE-CONTENT.md), as far as rights in them exist. See [CREDITS.md](CREDITS.md) for names, trademarks and takedown requests.

Looking for film styles? See [Lemo-Opuscar](https://github.com/lemomo-ai/lemo-opuscar), whose gallery inspired this one. None of its styles, text or films are included here.
