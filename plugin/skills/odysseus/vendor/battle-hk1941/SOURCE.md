# battle-hk1941, bundled in Odysseus

A self-playing 3D documentary of the Battle of Hong Kong (8-25 December 1941) on real-to-scale terrain, built with three.js. `scripts/battle.mjs` is generalised from its director, entities, terrain and timeline, and `battle.mjs example hk1941` converts its `data.js` into a battle.json.

- From: https://github.com/keithligh/battle-of-hong-kong-1941
- Commit: 8d5089c8f863c427836be110f815f79a399592e8
- Licence: code MIT (LICENSE in this folder, Copyright (c) 2026 Keith Li). Its README puts the narration, scenario data and text content (that is, `data.js`) under CC BY 4.0: credit Keith Li when the data is used. The battle.json that `example hk1941` writes carries that credit in its `credit` field.
- Kept here: the JS sources (`app.js`, `config.js`, `core.js`, `data.js`, `director.js`, `entities.js`, `flags.js`, `projection.js`, `state.js`, `terrain.js`), `index.html`, `LICENSE`, `README.md` and `THIRD_PARTY_NOTICES.md`, unchanged.
- Left out:
  - `lib/victoria-harbour-1941.mp3`, the music. Its notice says it is an AI-generated Suno track made on a paid plan, with no exclusive copyright asserted and reuse allowed; it is still left out, because music has its own tools in Odysseus.
  - `lib/three.min.js` (three.js r128, 603 KB), `lib/OrbitControls.js` and `lib/CSS2DRenderer.js`. battle.mjs uses the three.js already bundled at `vendor/anidoodle/engine/vendor/three/` (0.170.0) and needs neither the orbit controls (the camera is directed) nor CSS2D labels (labels are drawn on a canvas over the frame).
  - `tools/fetch_tiles.ps1`, `tools/serve.js`, `start.bat`, `start.sh`, `PROMPT.md`, `SECURITY.md`, `docs/` (pictures and a GIF) and the GitHub workflow.
  - So `index.html` here does not run as it stands: it is kept to read, as the reference for the engine.
- Map data, per its notices: elevation from the AWS Terrain Tiles (Terrarium; SRTM and USGS, public domain, with the Mapzen attribution page), which battle.mjs fetches through `scripts/terrain.mjs` and credits on the frame; satellite imagery from EOX Sentinel-2 cloudless 2016 (CC BY 4.0, or CC BY-SA 4.0 by EOX's 2017 note), which battle.mjs does not use. No tiles are bundled.
- Flags: drawn in code in `flags.js` from period sources (Imperial Japanese Army and Navy flags, Union Flag, the 1922-57 Canadian Red Ensign, the Star of India ensign, the 1876 Hong Kong Blue Ensign, the White Ensign). battle.mjs draws side colours, not flags.
- History sources, per its README: Wikipedia "Battle of Hong Kong"; Tony Banham, *Not the Slightest Chance*; CWGC; Juno Beach Centre; Valour Canada; ww2db; Hong Kong Observatory. Troop positions are narrative-schematic and the geography is present-day.
- Changes: none; the files are as they are upstream. Odysseus reads `data.js` in place, so nothing needs installing.
- Update: replace these files with the newer upstream copies, run `node scripts/toolbox.mjs vet vendor/battle-hk1941`, then `node scripts/battle.mjs test` and the full check (the converter in battle.mjs maps arrows to units by their order in `data.js`).
