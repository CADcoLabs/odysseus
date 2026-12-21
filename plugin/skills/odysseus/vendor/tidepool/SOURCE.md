# tidepool, bundled in Odysseus

A pool of little creatures, each with a tiny evolving brain (13 senses, 2 to 10 hidden neurons, 4 muscles). Nothing tells them to eat, flee or hunt: mutation and survival find it. The page narrates its own history (who takes the pool, who overthrows whom) and draws a strata ribbon of lineages over time. One HTML file, plain canvas, no libraries. `scripts/tidepool.mjs` films it: `node scripts/tidepool.mjs make --out <folder> --seed 1`.

- From: https://github.com/V1999B/tidepool
- Commit: 29053110d2eb50aa66628dd9d57c9e9ef22637c6
- Licence: MIT (LICENSE in this folder, Claude and Tidepool contributors). Copyright stays with its authors.
- Kept: `tidepool.html`, `tidepool_docs.md`, `FIELD_NOTES_tidepool.md`, `LICENSE`, `README.md` (it names screenshots that are not bundled).
- Left out: the screenshots, `index.html` (a landing page).
- Changes: none; the files are as they are upstream. When `tidepool.mjs` writes a film it adds scene.mjs's clock code (Math.random seeded), fixes the world's size to the film's, pauses the page's own loop and appends a driver that steps the world itself, tick by tick, to the frame asked for.
- What Odysseus uses it for: artificial-life footage (evolution, lineages, predator and prey) that is the same every time for the same seed.
- Size: `tidepool.html` is 34 KB.
- Vet: 0 high, 0 medium, 0 low.
- Update: replace these files with the newer upstream copy, note the new commit here, then run `node scripts/toolbox.mjs vet vendor/tidepool`, `node scripts/tidepool.mjs test` and the full check.
