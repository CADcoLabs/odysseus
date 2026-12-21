# foley, bundled in Odysseus

28 interface sound effects (clicks, toggles, errors, chimes, whooshes) made in code with Web Audio, no sound files. Odysseus renders them to WAV with scripts/foley.mjs, one cue or a whole effects track for `mix.mjs --sfx`, so screen-recording, app and UI films get free, cleared sound.

- From: https://github.com/eakbulut/foley (src/foley.js 2.9.0)
- Commit: 251fa6d8e970f47bf196c5305efd166a325a71a5
- Licence: MIT (LICENSE in this folder). Copyright stays with its authors. The sounds it makes are synthesised, so there is no sample to clear.
- Kept: src/foley.js, src/foley.d.ts, LICENSE, README.md, CHANGELOG.md.
- Left out: the demo site (index.html, assets, fonts), packages/ (React and Vue wrappers), test/, scripts/, types/, .github/, .impeccable/, agents.md and the other repo notes.
- Changes: none; the files are as they are upstream. scripts/foley.mjs loads foley.js unchanged into the headless browser and only swaps Math.random for a seeded one while it renders, so the same seed gives the same file.
- Update: replace these files with the newer upstream copies, then run `node scripts/toolbox.mjs vet vendor/foley` and `node scripts/foley.mjs test`.
