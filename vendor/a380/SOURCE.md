# a380, bundled in Odysseus

A true-3D Airbus A380 on a turntable figure: 795 parts, opening doors and slides, gear that retracts in its real sequence, slats and flaps, every exterior light, a cabin cutaway, and Airbus's departure from the gate to 10,000 ft as its own timeline. One HTML file with no outside files: its own drawing kit (SVG, canvas and WebGL lights), no three.js. `scripts/airliner.mjs` films it: `node scripts/airliner.mjs make --out <folder> --shot takeoff`.

- From: https://github.com/entity/pla.ne
- Commit: 2d85c047a06eecb5cac29ae07b85a8780fff7e34
- Licence: MIT (`LICENSE`, Charlie Joseph). The drawing kit inlined in the page is MIT too (`LICENSE-kit`, from the repo's `kit/`). Copyright stays with the authors.
- Kept: `a380.html` (the dark page: night, the lights carry it), `a380-light.html` (the daylight page), `LICENSE`, `LICENSE-kit`, `README.md` (the repo's own).
- Built, not copied: upstream holds the sources, not the page. Both pages were built with the repo's own builder in plain Node, nothing installed: `node a380/build.mjs --out=a380.html` (229 s, 795 parts, a 4,003 KB payload deflated into a 2,059 KB page) and `node a380/build.mjs --light --out=a380-light.html` (about 4 minutes). The page's code is plain text in a `<script type="module">`; only the model data is deflated.
- Left out: the sources (`a380/` parts, `kit/`, `scripts/`, `tools/`), CI files, `DESIGN.md` (154 KB), `a380/README.md` (54 KB), `truth.md`, screenshots.
- Changes: none to these files. When `airliner.mjs` writes a film it patches eight lines in its copy of the page (each must be found exactly once, or it refuses): it exposes the page's flight helpers, lets the film steer the tour's camera bearing and zoom (taken as asked, below 1 too, and centred), and holds off the tour's own camera catch-up while the film steers. It hides the legend and caption, adds scene.mjs's virtual clock and a small director that moves the departure to the shot's start.
- What Odysseus uses it for: directed aircraft shots (gate, taxi, take-off, climb, cabin, orbit, a custom camera), frame-exact on a virtual clock.
- Size: each page is about 2 MB, well over the plugin's 256 KiB per-file limit, so like `three.module.js` it may need leaving out of the installed plugin.
- Vet: `toolbox.mjs vet` on the downloaded repo: 0 high, 7 medium, 13 low. All 7 mediums are dev tools that run a browser without its sandbox (`a380/tools/gl-parity`, `gl-prof`, `site-check`; `scripts/capture`, `devices`, `drive`, `turn-check`); none of them is bundled.
- Update: download the newer commit, build both pages as above, replace them here, note the commit, then run `node scripts/toolbox.mjs vet vendor/a380`, `node scripts/airliner.mjs test` (it checks the eight patch points) and the full check.
