# ascii-portrait, bundled in Odysseus

ASCII Portrait Studio: a photo becomes an animated ASCII portrait in the browser (PNG or a looping WebM). Its tone-to-glyph renderer and its glyph motion are ported into scripts/ascii.mjs, which makes seekable film pages from them.

- From: https://github.com/Ethannju/ascii-portrait
- Commit: 3499a60c6fc67ff8b7d86e4c41e7b7607b850b39
- Licence: MIT for the code (LICENSE in this folder). Copyright stays with its authors.
- Kept: index.html, motion-export.js, studio-select.js, studio-select.css, LICENSE, ASSET-LICENSE.md, README.md.
- Left out: assets/ (three AI-generated demo pictures under ASSET-LICENSE.md), media/ (a 27 MB demo video and its renders), tests/, scripts/ and package.json.
- Changes: index.html only. With the demo pictures gone, its demo list is empty and the demo button, note and picker are hidden, so the page opens on its drop-a-photo empty state. Nothing else is changed.
- Network: the studio page fetches TensorFlow.js and a MediaPipe selfie-segmentation model from cdn.jsdelivr.net the first time a photo is separated from its background; without them it uses the whole photo. scripts/ascii.mjs uses none of this: its pages need no network.
- Open it: index.html in Chrome or Edge (a local server is better than file:// for the video export).
- Update: replace these files with the newer upstream copies (same list, same edit to the demo list), then run `node scripts/toolbox.mjs vet vendor/ascii-portrait` and the full check.
