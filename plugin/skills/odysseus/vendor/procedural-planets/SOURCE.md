# procedural-planets, bundled in Odysseus

Procedural planets in three.js; scripts/planet.mjs builds its film-ready planets from these shaders.

- From: https://github.com/dgreenheck/threejs-procedural-planets
- Commit: 23457d4f8e6bedf22aa266e12c92f850822ff3a4
- Licence: MIT (LICENSE in this folder). Copyright stays with its authors.
- Changes: none; the files are as they are upstream. Left out: `.github` (its deploy workflow), `package-lock.json` and `vite.config.js` (the Vite build). Nothing here is installed or run: it is the source the shaders were read from.
- Used for: `node scripts/planet.mjs make <kind>` (earth, desert, ice, lava, gas, moon). From index.html and scripts/main.js it takes the simplex and fractal terrain noise, the five height layers of colour, the bump-mapped lighting and the shiny water; from scripts/atmosphere.js the idea of lit noise clouds, redrawn as a cloud shell that loops. The craters, the gas bands, the air rim and the seamless turn are Odysseus code. three.js itself comes from `vendor/anidoodle/engine/vendor/three/three.module.js` (0.170.0), not from this folder.
- Update: replace this folder with the newer upstream copy (same files left out), then run `node scripts/toolbox.mjs vet vendor/procedural-planets`, `node scripts/planet.mjs test` and the full check.
