# procedural-terrains, bundled in Odysseus

The runtime library of ProceduralTerrains (GPU noise terrain with biomes, sea level and its own lighting, in finite, infinite and planet worlds), without the studio app. scripts/terrainviewer.mjs makes live films of it.

- From: https://github.com/ZyFou/ProceduralTerrains (packages/procedural-terrains and the src/ files it imports)
- Commit: 7eb6223a4301aab3342796f53631479d02a9e155
- Licence: MIT (LICENSE in this folder and in packages/procedural-terrains), © 2026 ZyFou. Copyright stays with its author.
- Kept: packages/procedural-terrains/{index,planet,infinite}.js, its LICENSE and README.md, and the 81 files under src/ that those three entry points import (found by following every import, including the one Worker), 0.97 MB in all. Left out: the Electron/React studio, its server (api/, which holds session and cookie code), its tools, docs, tests, examples and the 1.1 GB of PBR textures; the mini, water, clouds, render, real-world, export and assets entry points.
- Changes: none; the files are as they are upstream. The library imports `three` (written for 0.185) and `fflate` by bare name; scripts/terrainviewer.mjs maps `three` to Odysseus's three.js r170 and `fflate` to a stand-in that refuses (only painted-surface documents use it, and the viewer does not).
- Vetted: the whole downloaded repo gave "Do not install" because of the studio's own server and tools (a session cookie in api/src/auth-routes.js, test scripts in tools/ that start a browser with its sandbox off, a POST to an elevation service in RealWorldCities.js), none of which is bundled; `node scripts/toolbox.mjs vet vendor/procedural-terrains` on this folder is the check that counts.
- Update: copy the newer upstream files over the same paths (and any new file the entry points import), then run `node scripts/toolbox.mjs vet vendor/procedural-terrains` and `node scripts/terrainviewer.mjs test`.
