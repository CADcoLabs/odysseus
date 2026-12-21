# llm-atlas, bundled in Odysseus

An interactive view of how a transformer works (tokens, embeddings, attention, quantization, sampling) in one HTML file on Canvas 2D. scripts/llmatlas.mjs makes films of it.

- From: https://github.com/engineering87/llm-atlas
- Commit: b0bedb634d3616425d22b916dcc1f17a759ba22d
- Licence: MIT (LICENSE in this folder), Francesco Del Re. Copyright stays with its author.
- Kept: index.html, LICENSE, README.md. Left out: assets/ (banner and social images), test/, the CI and hosting files.
- Fonts: the page asks Google Fonts for JetBrains Mono and Space Grotesk (both SIL Open Font License 1.1, which allows redistribution and commercial use). No font files are bundled; the film leaves the request out and uses the system's monospace, so nothing loads from the network. `--interactive yes` keeps the request.
- Changes: none to the files here. scripts/llmatlas.mjs drives the page from outside (its prompt box, buttons, sliders and guided tour) and, for films, removes the web-font line from its copy of the page.
- Vetted: `node scripts/toolbox.mjs vet` on the downloaded repo, 0 high, 0 medium, 0 low.
- Update: replace index.html with the newer upstream copy, then run `node scripts/toolbox.mjs vet vendor/llm-atlas` and `node scripts/llmatlas.mjs test` (it refuses when an element it drives has changed).
