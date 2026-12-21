# three.js addons (r170), bundled in Odysseus

The few `examples/jsm` addons that the bundled scenes import (OrbitControls, RoomEnvironment, GLTFLoader, RoundedBoxGeometry, the EffectComposer passes, BokehShader, BufferGeometryUtils, Timer), matching the three.js core Odysseus already carries at vendor/anidoodle/engine/vendor/three (0.170.0). Used by scripts/heart.mjs and scripts/yarn.mjs through an import map; each file imports `three`, which the map points at that core.

- From: https://github.com/mrdoob/three.js (examples/jsm), tag r170
- Licence: MIT (LICENSE in this folder, from the same tag). Copyright stays with the three.js authors.
- Files: controls/OrbitControls.js, environments/RoomEnvironment.js, geometries/RoundedBoxGeometry.js, loaders/GLTFLoader.js, misc/Timer.js, postprocessing/{EffectComposer,MaskPass,OutputPass,Pass,RenderPass,ShaderPass}.js, shaders/{BokehShader,CopyShader,OutputShader}.js, utils/BufferGeometryUtils.js. Their relative imports are all here; nothing else is needed.
- Changes: none; the files are as they are upstream at r170.
- Update: only together with the core three.js (same tag), then run `node scripts/heart.mjs test` and `node scripts/yarn.mjs test`.
