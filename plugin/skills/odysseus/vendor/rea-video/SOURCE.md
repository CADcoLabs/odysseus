# rea-video

From: https://github.com/JuneYaooo/rea-video
Commit: 651aa44091a1856b76312fa2bde69e7c5941c50c
Licence: Apache License 2.0, Copyright 2026 JuneYaooo (LICENSE and NOTICE here)
Taken: 2026-12-15

Only the Python package (rea_video/) is bundled, unchanged; its docs, examples and translations are left out. Odysseus runs it through scripts/rea.mjs, isolated (python -I), in English, with its paid routes (a VLM on an API key, Capsule Cinema remake runs) off. Checked with toolbox.mjs vet: 0 high, 0 medium risks. It downloads free models on first full use: UVR MDX-Net and BandIt v2 for sound separation (GitHub releases), RapidOCR models (ModelScope), SenseVoice and speaker models only if sherpa-onnx is installed.

To update: copy a newer rea_video/ over this one, update the Commit line, run node scripts/rea.mjs test.
