# annals-kingdom, bundled in Odysseus

The Annals: a living medieval kingdom in one HTML file (three.js). It forges terrain, rivers, towns laid out street by street, roads and heraldry, then a history that writes itself (harvests, plagues, dynasties, civil wars, bandits, omens, a dragon), inked into a chronicle. Seeded: the same seed gives the same realm and the same history at any speed. `scripts/kingdom.mjs` films it: `node scripts/kingdom.mjs make --out <folder> --seed 1`.

- From: https://github.com/emollick/annals-kingdom (branch master)
- Commit: a9abde2bf2c083d963cbc2c4f6d4e2b74978ff9d
- Licence: MIT (LICENSE in this folder, Ethan Mollick). Copyright stays with its author.
- Kept: `index.html`, `LICENSE`, `README.md`.
- Left out: `share.jpg` (a screenshot), `server.js` (a local web server), `.gitignore`.
- Changes: none to these files. The page loads three.js r128 from a CDN and its fonts from Google Fonts. When `kingdom.mjs` writes a film it swaps the three.js tag for the bundled r170 copy (through scene.mjs), removes the Google Fonts link (the page falls back to its serif stack, so a film is offline), and patches six places in its copy (each must be found exactly once, or it refuses): the seed and the speed come from the film instead of the address, the director takes the camera after 4 s instead of 22 s, the page's slow-machine step-downs are off, the camera is made readable (the film starts once its opening flight has come to rest) and the web font link goes. It also adds scene.mjs's virtual clock and turns off CSS transitions.
- What Odysseus uses it for: living-world footage (a realm and its chronicle growing year by year), the same every time for the same seed.
- Size: `index.html` is 318 KB, over the plugin's 256 KiB per-file limit, so like `three.module.js` it may need leaving out of the installed plugin.
- Vet: 0 high, 0 medium, 0 low.
- Update: replace these files with the newer upstream copy, note the new commit here, then run `node scripts/toolbox.mjs vet vendor/annals-kingdom`, `node scripts/kingdom.mjs test` (it checks the six patch points) and the full check.
