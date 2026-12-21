# phase-viz, bundled in Odysseus

An audio-reactive 3D visualiser for musicians on three.js; scripts/audioviz.mjs films it frame-exact from features analysed offline.

- From: https://github.com/7g3n/phase-viz
- Commit: a9a135fa88dcb06f8a60e0163ea65d20b3b2f9b1
- Licence: MIT (LICENSE in this folder). Copyright stays with its authors.
- Kept: src/ (the TypeScript sources, unchanged), docs/ARCHITECTURE.md, README.md, package.json.
- Left out: public/vendor/ffmpeg-core.wasm and ffmpeg-core.js (32 MB, the ffmpeg.wasm core, under ffmpeg's own LGPL/GPL terms, used only by its in-browser MP4 export), docs/assets (demo images), public/ icons, scripts/ (ffmpeg download helpers), package-lock.json, .github/. It ships no music or audio files.
- Changes: none to the files kept. audioviz.mjs reads the particle and post-effect shaders from src/visual/particles.ts and src/visual/scene.ts at make time, and ports the scene logic of src/visual/scene.ts to plain JS with its AnalyserNode input replaced by a per-frame feature reader.
- Update: replace this folder with the newer upstream copy (same files), then run `node scripts/toolbox.mjs vet vendor/phase-viz`, `node scripts/audioviz.mjs test` and the full check.
