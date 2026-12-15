# platen, bundled in Odysseus

A 3D manual typewriter for the web: three.js, real-feeling paper, ribbon ink and mechanical sound made in code. scripts/typewriter.mjs drives it to type titles on camera and renders its key sounds offline.

- From: https://github.com/winchxyz/platen
- Commit: f7497c83dee41f660443ebaf23f64bae15886ca3
- Licence: MIT (LICENSE in this folder; three.js keeps its own MIT licence in js/vendor/THREE-LICENSE). Copyright stays with its authors.
- Kept: index.html, css/, js/ (with its own pinned three.js in js/vendor), favicon.svg, LICENSE, README.md, SPEC.md, package.json.
- Left out: docs/ (21 MB of gif, mp4 and jpg), dev/, tests/, tools/, dev-server.js and the GitHub workflow. The README's pictures point at docs/ and do not open here.
- Changes: none; the files are as they are upstream. typewriter.mjs writes its own film page beside your output and loads this folder from there, so nothing here is edited.
- Network: the app asks Google Fonts for Courier Prime, Special Elite and Cutive Mono. Offline it falls back to Courier New.
- Update: replace this folder with the newer upstream copy, then run `node scripts/toolbox.mjs vet vendor/platen` and `node scripts/typewriter.mjs test`.
