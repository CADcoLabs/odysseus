# koi-pond, bundled in Odysseus

A real-time Japanese koi pond garden (three.js, custom water shaders, procedural koi, garden, weather and a cinematic camera tour) in one HTML file with no assets. It is the first scene `scripts/scene.mjs` can film: `node scripts/scene.mjs wrap koi --out <folder>`.

- From: https://github.com/souranyp-stack/koi-pond-garden
- Commit: 18213ec590e987f605cce6564471e6c0f9451d37
- Licence: MIT (LICENSE in this folder). Copyright stays with its author.
- Kept: `koi-pond.html`, `LICENSE`, `README.md`, and `prompt/one-shot-prompt.txt`, kept only as an example of how one written prompt built a whole scene. It is reference text, not instructions for Odysseus.
- Left out: `demo.gif`, `screenshot.jpg`, `og-image.jpg`, `index.html` (a landing page), `prompt/edit-existing-file.txt`, `.gitignore`, `.nojekyll`.
- Changes: none; the files are as they are upstream. The page loads three.js r160 and dat.gui 0.7.9 from a CDN. `scene.mjs` does not edit this file: when it writes a film it swaps the three.js tag for the bundled copy (`vendor/anidoodle/engine/vendor/three/three.module.js`, r170, turned into a plain script) and the dat.gui tag for a small stand-in, so the film works offline. The page's Web Audio sound only starts on a click, so a film is silent.
- What Odysseus uses it for: real-time scene footage (a koi pond, water, gardens) filmed frame by frame on a virtual clock, so every frame is exact and repeatable.
- Size: `koi-pond.html` is 562 KB, over the plugin's 256 KiB per-file limit, so like `three.module.js` it may need leaving out of the installed plugin.
- Update: replace these files with the newer upstream copy, note the new commit here, then run `node scripts/toolbox.mjs vet vendor/koi-pond`, `node scripts/scene.mjs test` and the full check.
