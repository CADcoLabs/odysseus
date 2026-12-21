# abyssal-ocean, bundled in Odysseus

A real-time spectral FFT ocean in one page (WebGL2 + three.js): a JONSWAP spectrum with the TMA shallow-water factor and Donelan-Banner spreading, 3 cascades, foam from the folding of the surface, a Preetham sky, caustics and an underwater view. `scripts/ocean.mjs` turns it into a film page.

- From: https://github.com/squall01337/abyssal-ocean
- Commit: 142265f5013b6f27bea4f4f819b832dec75c7bad
- Licence: MIT (LICENSE in this folder). Copyright stays with its author.
- Kept: `index.html`, `LICENSE`, `README.md`, as they are upstream.
- Left out: `docs/preview.gif` and `docs/underwater.gif` (11 MB of demo pictures the README shows) and `.gitignore`.
- three.js: the page asks a CDN for three.js r180 through its import map. Odysseus never loads it from there: `ocean.mjs` points the import map at the copy bundled in `vendor/anidoodle/engine/vendor/three/` (r170, MIT), so the page works offline. r170 has everything the page uses (WebGL2 multiple render targets with `count` and `.textures`, float and half-float targets, depth textures, `RawShaderMaterial` with GLSL3, `DataUtils.toHalfFloat`, `capabilities.isWebGL2`).
- What Odysseus uses it for: `node scripts/ocean.mjs make --out <folder>` writes a patched copy of `index.html` as `film.html` under the film contract (`window.film = { seconds, ready, draw(t), params, set }`), with sea, camera and time-of-day presets, a seed, a seamless loop and no wall clock, so `render.mjs` records it. The file here is never edited; every change is a patch that must match it exactly once. The patches also add looks upstream does not have: an overcast sky, foam streaking along the wind and spray on the crests for the storm, and for the under camera a depth-graded fog, light shafts from the sun, drifting particles, soft foam and a soft edge to Snell's window.
- Update: replace this folder with the newer upstream copy, then run `node scripts/toolbox.mjs vet vendor/abyssal-ocean`, `node scripts/ocean.mjs test` (it stops if a patch no longer matches) and the full check.
