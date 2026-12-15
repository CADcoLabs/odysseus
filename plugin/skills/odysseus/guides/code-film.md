# A film written as code by a model

Some short films are not filmed, drawn or generated as video. A code model writes the whole film as one HTML page (Canvas, SVG, three.js or WebGL), and the page is recorded to a video. The results are sharp, exact and cheap, and text and numbers come out right. Use this route for motion graphics, kinetic type, logo reels, data and recipe explainers, product headers, sand-art or mosaic stories, and loops. Do not use it for real people or real places.

```
node scripts/make.mjs --code script.txt --style <slug> --shape 9:16 --bpm 120 --out code-prompt.md
```

This writes one prompt from a board script. Each SEE/HEAR/TEXT block becomes a scene with its own times. With `--bpm`, every scene is rounded to whole bars. Fill in each `[YOU: ...]` and paste the prompt to the model in one go. Then record the page frame by frame (HyperFrames, `guides/tools/hyperframes.md`, or a browser recording), and edit, add sound and finish it like any other shot.

<!-- contents -->
**Contents:** What the good ones have in common · The working loop · Recording without surprises · A film from a real page · Tested · Particles · Kinetic type that moves · Fits with the rest of the road
<!-- /contents -->

<!-- contents -->
**Contents:** What the good ones have in common · The working loop · Recording without surprises · A film from a real page · Tested · Particles · Kinetic type that moves · Fits with the rest of the road
<!-- /contents -->

## What the good ones have in common

This list comes from reading the 703 prompts collected in [awesome-opus5-5-videos](https://github.com/yihui-dev/awesome-opus5-5-videos) (MIT, December 2026):

- Each prompt is tagged with the tools it uses. Canvas is the most common (267), then SVG (183), three.js (131), shaders (92) and GSAP (86).
- The middle prompt is only about 220 characters long. Short prompts went viral, but the remakes that held up came from the long ones.

| Pattern | What it does | How `--code` writes it |
|---|---|---|
| **One file, one clock** | One HTML file, no outside files, every frame drawn from time t with seeded random numbers, so the film can be recorded frame by frame and comes out the same every time | First paragraph |
| **One material** | Everything is made of one thing (tiles that lift and click back, paper, ink, sand), the figures included. This is the strongest single idea in the collection | `[YOU: the one material]` |
| **Readable figures** | The material marks a figure, it does not replace its shape: a gun built only of letters read as "Gn" in our own test, the same gun as a solid silhouette with GUN cut into it read at once | Sentence after the material |
| **One idea per scene** | Each scene is one strong visual idea, not a pile of effects. This is what makes a film feel designed rather than "AI" | `[YOU: one visual idea]` per scene |
| **One continuous take** | Each scene is made out of the one before: a shape grows, a mask wipes, a mark becomes the next object. No crossfades | Each scene after the first |
| **A design system** | Two typefaces at most, a small palette, one grid, all taken from the style | From the style's prompt |
| **Cut to the music** | The tempo is given, scenes are whole bars long, and big changes land on the downbeat and the drop | `--bpm` |
| **Exact text** | Words and numbers are typed in, never invented | From TEXT: lines |
| **Decide, then report** | The model makes its own choices without asking, then lists them and shows a strip of frames | The last paragraph |

## The working loop

How to work while a film is made in code, as opposed to what the film should look like. From make-the-film (JamesDimachkie, Apache-2.0), whose short loop beat a 36,000-word skill in blind tests.

1. **Pick a subject where things happen.** Things that act, react and change one another, not one object turning under nice light. If nothing causes anything, find another subject before writing code.
2. **Say the film in two sentences**, "this happens, so that happens", and get a first frame on screen within minutes. Look at it before building on it.
3. **Test your biggest doubt first**, cheaply: the riskiest look, the moment two things touch, the hardest change between scenes. Change the plan from what the test shows (the pilot rule in `guides/lab.md`).
4. **Get a workprint early**: the whole film running end to end with its sound on the same clock, at any quality. Keep it and compare later passes with it (`guides/audit.md`, "Keep the first workprint").
5. **Look, name, change**: the frames where films break, looked at on purpose, then the cause fixed, not the symptom (`guides/audit.md`).
6. **Deliver what you saw**: the exported file measured and looked at, never the project (`scripts/delivercheck.mjs`).

**What you give the model shows up in the film.** In make-the-film's tests, starter code given to the model copied itself into all ten films that saw it and none of the nine that did not, and films built inside a video framework were weaker than ones written from scratch. So for a film written as code, hand the model the brief, the style and the loop above, not a finished film to adapt, unless that film is the template the maker chose (`guides/footage.md`, "The maker's editing style, kept").

## Recording without surprises

- The page sets a ready flag on its first drawn frame, and only after the fonts are ready. The recorder waits for that flag, jumps to time 0, then records.
- While recording, looping is off and the last frame is drawn at the full length minus a millisecond. The ending holds; it does not fade.
- Warm the page up in one browser context and record in a fresh one. Trimming with ffmpeg afterwards only cuts about 0.3 s.
- Anything that is not the film (progress bars, counters, replay buttons) gets a class the recorder hides before the page loads. Never draw a fake video player inside the frame. Test each element: is it part of the scene? If not, hide it or delete it.
- Animate transforms, never width, top, margins, font size or letter spacing: those snap to whole pixels and jitter by 1 px.
- To enlarge text sharply, use CSS zoom, not a scale transform.
- A 3D tilt flattens silently when any layer between the camera and the object has overflow hidden, a filter, opacity under 1 or a clip path.
- Build the world at least 8% wider than the largest pan.
- Measure text only after the fonts are ready and one animation frame has passed.
- Symbols like ⌘ ⏎ ␣ are often missing from the font. Draw key caps as boxes instead.
- No blank gap over 0.3 s between scenes.
- Give temp folders the time and process id in their names, and run batch renders one at a time (two at most).
- Check frame 0 and the last frame of every render.
- **Every frame from t alone.** Before the full render, `node scripts/purecheck.mjs film.html` plays the film in order, then jumps cold to the same frames and fails when one differs. A page that keeps a counter, moves a list a step per draw or reads the clock looks right played once, and breaks when a render restarts in pieces or one range is fixed. Idea from raea's frame-pure check.

From huashu-design (MIT)

- **Keep a list of every drawn word.** Draw all text through one helper that registers each piece: its box after the camera moves it, its opacity and its role (title, label, caption, stamp). The list can be asked for at any time t, so a check can find words on words, words off the edge and words shown before they are said without reading pixels. From explainer-video (MIT).

## A film from a real page

For a product, an app or a site, the page itself is the best material: nothing redrawn looks as true.

1. **Fill it with made-up data.** No real customer's name, email or number is ever filmed.
2. **Capture it:** `node scripts/pageshots.mjs http://localhost:3000 --out shots --pick ".card,#cta"` writes the whole page at twice its size, each card or button cut out with nothing behind it, the same page with those places empty, and `layout.json` with where each one sits.
3. **Move over it.** Put `page.png` in a box at page size and move the box, not the page: `zoom: z` (CSS zoom, not scale), then `translate(960/z - x, 540/z - y)` to bring page point x, y to the centre of a 1920x1080 frame, tilt with `rotateX` and `rotateY` round that point, perspective about 1400. Ease with (0.33, 0, 0.15, 1).
4. **Fly pieces into their own slots:** `empty.png` underneath, the cut-outs on top, each landing on its x and y from `layout.json`.
5. **Pace:** the main action gets 3 s or more, anything to be read stays 1 s or more, and the frame rests 0.5 s after a batch lands.
6. **Soft text in a close-up** means too few pixels: capture again with `--scale 4`. Never hide it with blur.

Moves made for pages: `camera.mjs --shot list`, group interface (page-skim, deck-deal, type-and-filter, theme-sweep, strip-away and others).

**Can it be read?** `node scripts/textfit.mjs film.html --ignore ".caption"` steps through the film and refuses words that leave before they can be read, run off the frame or are cut by their own box.

From video-shotcraft (Apache-2.0) and motionforge (MIT), in our own words.

## Tested

A 16 s, 9:16 film about Chekhov's gun (kinetic type, 120 BPM) went from script to a clean frame audit in one sitting: `make.mjs --code` wrote the prompt, the film was one HTML file drawn from render(t), and a Playwright script recorded it frame by frame into an MP4. Three faults the test found are fixed in the writer: [PLANT]/[PAYOFF] marks leaked into the voice lines and padded the timing, thin library styles gave an empty design system (it now adds the palette measured from the style's picture, its signature move and its avoid list), and a figure made only of the material did not read (the readable-figures rule). The delivery gate then caught dead holds (half a second with nothing moving), so the prompt now asks for movement on every beat. Check a strip of frames before the full recording: that is where all three showed.

## Particles

Sparks, smoke, fire, dust, snow, rain, confetti and magic trails come from Proton, bundled in `vendor/proton` (MIT). Copy `proton.web.min.js` and `particles.js` beside film.html. `Particles(build, { width, height, seed, fps })` runs Proton on a fixed step with a seeded random and replays from 0 when a frame is asked out of order, so the same t always gives the same picture: preview, render and a cold seek agree. Draw the particles last, over the frame: `ctx.drawImage(sparks.at(t), 0, 0)`. The usage and a full emitter are at the top of `particles.js`.

- One `Particles` per effect; a burst that starts mid-film is its own `Particles`, asked only while it is on screen, with t counted from its start.
- Keep the counts honest: a few hundred particles at 60 steps a second replays fast; thousands replayed from 0 on every cold frame are slow. Render in order and only seeks pay the replay.
- Never Math.random or the clock in the build function outside Proton: the seed only covers what runs inside it.

## Kinetic type that moves

From scenario-labs/skills (MIT).

- **Motion lines:** 40% or less of frames still, no still longer than 0.6 s, median motion at least 2.5 px a frame. A strong reference ran 16% still at 5.3 px a frame and 9.1 cuts per 10 s.
- **Cuts speed up into a turn:** 1, 1, 1, ½, ½, ¼ beat. Transitions are moves, not fades. Swap the ground colour when the phrase changes.
- **A word not yet true is drawn in outline,** and fills in when it becomes true.
- **Music:** ask for two takes about 15 s longer than the film. Beat finders often read about 0.1 s early; check by ear.
- **Encode:** H.264 level 5.2 at 4K, 4.2 at 1080p (6.0 will not play on some Macs). Never cut the end with `-shortest`; trim to the planned length.

## Fits with the rest of the road

- The script and its story rules come first (`guides/script.md`). A code film still needs its set-ups and payoffs.
- The look is a style from the library. Its palette and marks become the design system.
- The recorded file goes through the same gates as any other clip: `framegate.mjs audit`, then the edit, sound and finish stages.
- Borrow the patterns, never a creator's prompt, brand or film (`guides/rights.md`).
