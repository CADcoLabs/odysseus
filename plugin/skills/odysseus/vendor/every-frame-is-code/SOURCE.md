# studio.js, bundled in Odysseus

- From: https://github.com/kiselas/every-frame-is-code (runtime/studio.js), commit b69a65a, 2026-12-13
- Licence: MIT (LICENSE beside this file). Only this one file is bundled; the repo's example voices carry other licences and are left out.
- What it gives a code film (guides/code-film.md, "Blur, charts and trails"):
  - `Studio.exposure(t, { fps, speed, start, end })` and `Studio.blur(w, h)`: motion blur that takes more samples the faster a layer moves and never samples past the shot's start or end, so a cut stays clean.
  - `Studio.check(claims)`: a drawn chart checked against its numbers (bars from one baseline, circle area to value, line points on the axis, pie angles as shares).
  - `Studio.music(map)`: the nearest beat to a time.
- Use: copy `studio.js` beside film.html and load it with a script tag; in Node, `require` it.
- Update: replace studio.js with the newer upstream copy, then run `node scripts/toolbox.mjs vet vendor/every-frame-is-code` and the full check.
