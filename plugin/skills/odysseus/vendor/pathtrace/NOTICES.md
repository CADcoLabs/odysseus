# vendor/pathtrace

Used by `scripts/pathtrace.mjs` (the optional path traced pass for three.js films).

| Folder | Source | Version | Licence | What was taken |
|---|---|---|---|---|
| `three-gpu-pathtracer/` | https://github.com/gkjohnson/three-gpu-pathtracer (npm `three-gpu-pathtracer`) | 0.0.23 (2024-06-07) | MIT, Copyright (c) 2022 Garrett Johnson (`three-gpu-pathtracer/LICENSE`) | The 72 files of `src/` that `core/WebGLPathTracer.js` imports, unchanged, in their original folders. `index.js` is added by Odysseus (one line that re-exports `WebGLPathTracer`). |
| `three-mesh-bvh/` | https://github.com/gkjohnson/three-mesh-bvh (npm `three-mesh-bvh`, published `src/`, which includes the generated `*.generated.js` files the git tree builds at publish time) | 0.8.3 | MIT, Copyright (c) 2018 Garrett Johnson (`three-mesh-bvh/LICENSE`) | The 45 files of `src/` reached from `MeshBVH`, `SAH`, `MeshBVHUniformStruct`, the vertex attribute textures and `BVHShaderGLSL`, unchanged. `index.js` is added by Odysseus and exports only those. |

Why these versions: 0.0.23 is the last three-gpu-pathtracer whose WebGL path tracer runs on three.js r151 and later
(0.0.24 needs r180; 0.0.29 removed the WebGL path tracer for WebGPU). three-mesh-bvh 0.8.3 is built against three
r170, the version Odysseus bundles. Left out: the workers, the denoiser, xatlas, the detectors, the WebGPU code.

Bare imports resolve through the film page's import map (`scripts/pathtrace.mjs` adds `three-gpu-pathtracer`,
`three-mesh-bvh` and `three/examples/jsm/postprocessing/Pass.js`, the last from `vendor/three-addons`), so the path
tracer shares the film's own copy of three.

Size: 121 files besides this notice (in each folder the source files listed above, its `LICENSE` and its `index.js`: 74 and 47), 390 105 bytes (390 KB, 381 KiB); the largest is `PhysicalPathTracingMaterial.js` at 16 936 bytes.
