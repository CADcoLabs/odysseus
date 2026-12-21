# sound-effects, bundled in Odysseus

109 recorded sound effects (whooshes, clicks, pops, risers, impacts, transitions, dings, glitches, typing, interface blips, room tone), every one CC0: free in any video, paid ones too, no credit owed. sounddesign.mjs bind finds each cue's file in it.

- From: https://github.com/Barty-Bart/motion-graphics (the sound-effects skill)
- Commit: 3d83d987d658601d8a1269eb691622bdcd427335
- Licence: MIT for the skill (LICENSE); each sound is CC0 1.0 (LICENSES.md lists its author and page). By Kenney and Freesound authors.
- Kept: the bundled .ogg files, LICENSES.md, LICENSE.
- Left out: the 41 Mixkit sounds its list downloads at run time (their licence does not allow passing them on), its Python scripts, SKILL.md and music notes.
- Changes: catalog.json is ours, made from the skill's manifest.json, in the format sounddesign.mjs reads. The sound files are untouched.
- Use: `node scripts/sounddesign.mjs bind spots.json --library vendor/sound-effects`. Anything not here: vendor/foley (made in code), or the maker's own.
