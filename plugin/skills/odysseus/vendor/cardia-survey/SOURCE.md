# cardia-survey, bundled in Odysseus

A sci-fi field-survey scanner over a beating human heart: one HTML file with three.js, SVG overlays and a synthesized Web Audio heartbeat. scripts/heart.mjs makes films of it.

- From: https://github.com/carolinacherry/cardia-survey
- Commit: e2ed180cb9b1a3819b13acbb05b41b14ea534999
- Licence of the code: MIT (LICENSE in this folder), © 2026 Daniel An. It covers the code only; the README says the heart model and the fonts keep their own terms.
- Kept: index.html, LICENSE, README.md, assets/heart.glb. Left out: media/ (a 6.8 MB GIF and a 6.5 MB MP4 of the demo).

## The heart model (assets/heart.glb, 7.5 MB): third-party, CC BY 4.0

- Title: "Realistic Human Heart", by neshallads (https://sketchfab.com/neshallads).
- Source: https://sketchfab.com/3d-models/realistic-human-heart-3f8072336ce94d18b3d0d055a1ece089
- Licence: Creative Commons Attribution 4.0 (https://creativecommons.org/licenses/by/4.0/). Redistribution and commercial use are allowed; the author must be credited.
- How this was checked (2026-12-11): the glb's own metadata (asset.extras: author, licence CC-BY-4.0, source, title, written by Sketchfab's exporter) and Sketchfab's public API for that model (licence "CC Attribution", "Author must be credited. Commercial use is allowed.", downloadable). The README credits it only as "third-party asset".
- Credit to give in any film that shows it: **"Realistic Human Heart" by neshallads (sketchfab.com/neshallads), CC BY 4.0.** scripts/heart.mjs prints this line with every film it makes. Films made with `--model <your.glb>` need your model's own credit instead.

## Fonts

The page asks Google Fonts for IBM Plex Mono (SIL Open Font License 1.1: redistribution and commercial use allowed). No font file is bundled. Films leave the request out and use the system's monospace, so nothing loads from the network; `--interactive yes` keeps the request.

## Changes

None to the files here. scripts/heart.mjs makes its own copy of the page with text patches, each checked to match exactly once: three.js r170 and the addons from Odysseus's copies instead of the CDN (the page was written for r160), the model read from disk (or from `--model`), the beat rate and the scan mode from the film's settings, and the synthesized sound logged and rendered offline to a WAV instead of played live.

- Vetted: `node scripts/toolbox.mjs vet` on the downloaded repo, 0 high, 0 medium, 0 low.
- Update: replace index.html with the newer upstream copy, then run `node scripts/toolbox.mjs vet vendor/cardia-survey` and `node scripts/heart.mjs test` (a patch that no longer matches is refused by name). A new model needs its licence checked the same way before it is bundled.
