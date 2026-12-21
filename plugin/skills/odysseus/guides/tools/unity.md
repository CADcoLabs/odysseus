# Unity: real-time 3D, only if the maker already knows it

**Use it for** a maker who already works in Unity and has assets there. Otherwise Blender (stylised), Unreal (near-real) or Godot (light) is the better free choice for video.

**Licence and install.** Unity Personal is free under $200,000 a year in revenue and funding; above that a paid plan is required. Not open source. Install through Unity Hub. Check `scripts/fresh.json` ("Free tool licences").

**How Claude drives it.** C# scripts and editor scripts Claude writes; community MCP servers exist (check one before installing).

## Method

1. Key still and shot list first.
2. **URP or HDRP:** URP for stylised and toon looks, HDRP for film light.
3. **Shots** on a Timeline with Cinemachine cameras: one Timeline per shot.
4. **Frames** with the Recorder package: image sequence at a fixed frame rate (it locks the frame rate during recording).
5. ffmpeg, `finish.mjs`, the mix.

## Pitfalls

Recording in real time instead of fixed time; post-processing that differs between editor and recorder; licence over the revenue limit.

## Styles it makes best

`low-poly`, `game-engine-scenes`, `machinima-real-time-engine`, `cinematic-platformer`.
