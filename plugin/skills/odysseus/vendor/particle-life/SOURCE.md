# particle-life: where it comes from

- Source: kajukabla/3d-life-sim (MIT, licence in this folder), commit c482627d7c966053d060c6043fd16851eaa337dc,
  read on 2026-12-11. Live app by its author: https://3d-life-sim.pages.dev (needs a browser with WebGPU).
- What we use: one function, `species_affinity` (the WGSL in `src/realtimeGpuSim3d.ts`, about line 7218) and the
  `pcg_hash` and `hash` it calls. It is ported bit for bit to JavaScript in `scripts/flock.mjs` (`affinity`) and makes
  the random attraction matrix of the `life` kind: `pcg_hash` over the 32-bit float bits of
  `(i * types + j + 0.5, seed * 97.13 + 3)`, mapped to -1..1. With 3 types this is the original's `i * 3 + j`.
- What we do not use: the app itself. It is a React + TypeScript + Vite program that has to be installed and built
  (`pnpm install`, `pnpm build`) before it runs; this skill installs nothing, so no build is bundled here.
- How it moves (read from its source, for the record): it is not pairwise particle life. Particles of up to three
  species write into a 3D field and steer by sensing that field (a model taken from Jesse Gelders' Fluoddity, MIT, per
  its THIRD_PARTY_NOTICES.md); its species matrix scales the field gradients each species feels. There is no pairwise
  force curve and no interaction radius in it. The `life` kind therefore uses the common pairwise particle-life rule
  (a repulsion below beta = 0.3 of the radius, then a tent of pull or push set by the matrix entry, zero at the radius,
  velocity halved every `friction` seconds), as in Jeffrey Ventrella's Clusters and Tom Mohr's particle life (the
  idea, our own code), with kajukabla's matrix generator.
- Vetting (2026-12-11): LICENSE, README, THIRD_PARTY_NOTICES, package.json, index.html, src/sim.ts, src/gpuSim3d.ts,
  src/realtimeGpuSim3d.ts, src/webgpu.ts, src/webgpuCanvas.ts and the default preset were read; no network calls,
  eval, storage or cookies in them (the only links are the repository, the live app and Fluoddity). src/App.tsx was
  not read, since nothing from it is used.
