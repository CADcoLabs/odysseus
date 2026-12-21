# yarn-world, bundled in Odysseus

A knitted diorama in three.js: pull the thread and the world knits itself in, pull the loose end and it unravels. scripts/yarn.mjs makes films of it.

- From: https://github.com/krisyangdev/yarn-world
- Commit: 3e8401ddbf8a6a39f63c4567f3e5a9f3a20205c3
- Licence: MIT (LICENSE in this folder), © Kris Yang. Copyright stays with its author.
- Kept: index.html, LICENSE, README.md, package.json (for reference), src/ (all 28 modules), public/sfx/ (39 sounds and SOURCES.txt). Left out: docs/intro.webp (4.2 MB demo), public/og.jpg, package-lock.json, the build and hosting files.

## Sounds (public/sfx, 2.3 MB): CC0

SOURCES.txt says every sound is a CC0 preview from freesound.org, and the README says the sound files are CC0. Checked 2026-12-11: all 45 freesound pages that SOURCES.txt lists (for example https://freesound.org/s/182509/) show the Creative Commons 0 licence (https://creativecommons.org/publicdomain/zero/1.0/), which allows any use, commercial included, with no credit needed. Eight files are not named one by one in SOURCES.txt (meh-1 to meh-3, plink-1 to plink-4, creak-1); they sit in its bleat, drop and door groups and fall under its CC0 statement for the whole folder. Films have no sound; the files are used only with `--interactive yes`.

## Changes

None to the files here. The page is a Vite app that imports `three` 0.186 and `three-mesh-bvh` by bare name. scripts/yarn.mjs runs it without installing anything: it copies src/ next to the film with text patches, each checked to match exactly once (no Vite `import.meta.env`; palette, camera orbit, depth of field and the knit timeline from the film's settings; the click hint and mute button left out of films), gives the second composer buffer its own depth texture (r170 would share one and draw black with the blur on), and points an import map at Odysseus's three.js r170, the r170 addons in vendor/three-addons, a small wrapper that adds `THREE.Timer` from the r170 addon, and a stand-in for three-mesh-bvh (plain raycasts).

- Vetted: `node scripts/toolbox.mjs vet` on the downloaded repo, 0 high, 0 medium, 0 low.
- Update: replace this folder's files with the newer upstream copy, then run `node scripts/toolbox.mjs vet vendor/yarn-world` and `node scripts/yarn.mjs test` (a patch that no longer matches is refused by name). Check new sounds against SOURCES.txt and freesound before keeping them.
