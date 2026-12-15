# horizon, bundled in Odysseus

A black hole drops onto a page of text and bends it, live, in ASCII, in WebGL 2. Its ray tracer (src/gl/shaders/scene.frag.js: the bent light paths, the disk and the photon ring) and its page typesetting (src/page.js) are ported to plain JavaScript in scripts/ascii.mjs lens, which makes seekable film pages from them.

- From: https://github.com/SiddDevZ/horizon
- Commit: 43e5a63d438c4e094d7c6dceb6d26a838d006d83
- Licence: MIT (LICENSE in this folder). Copyright stays with its authors.
- Kept: index.html, src/ (all of it), LICENSE, README.md, package.json.
- Left out: docs/media (15 MB of screenshots and a GIF the README shows), .github, .editorconfig, .gitignore.
- Changes: none.
- Network: index.html loads the Martian Mono font from Google Fonts; without it the page falls back to the system monospace font. scripts/ascii.mjs lens uses no network.
- Open it: serve this folder (it uses ES modules, so file:// will not load it), e.g. `npx serve vendor/horizon`, in a browser with WebGL 2.
- Update: replace these files with the newer upstream copies, then run `node scripts/toolbox.mjs vet vendor/horizon` and the full check.
