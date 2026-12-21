# Godot: light real-time 3D and 2D

**Use it for** low-poly and game-like scenes, toy-like 3D, isometric worlds, pixel and sprite worlds, and anything interactive (a playable explainer, a web toy). Small, fast, runs on modest machines. **Not for** film light or near-real people (Blender or Unreal).

**Licence and install.** Free and open source (MIT), under 200 MB, no account: https://godotengine.org/download. Use the latest stable 4.x.

**How Claude drives it.** Godot scenes (`.tscn`) and scripts (GDScript, `.gd`) are plain text, so Claude writes them directly. The command line runs a scene headless and its Movie Maker mode writes every frame to disk at a fixed frame rate, whatever the machine's speed: `godot --path <project> --write-movie frames/frame.png --fixed-fps 30 --quit-after <frames> res://shot.tscn`. Community MCP servers exist; check one before installing.

## Method

1. **Key still and shot list** as in `parts/make.md`.
2. **Project:** a new project; the Forward+ renderer for 3D light, Compatibility for simple 2D or old machines. Set the window size to the film's (1920x1080 or 1080x1920).
3. **Scene:** a Node3D root with a WorldEnvironment (sky, fog, glow, tonemap), one DirectionalLight3D with shadows, a Camera3D. Models from Blender as `.glb`.
4. **Motion:** an AnimationPlayer per shot, keyed by time, so every frame comes from time alone; no physics or random numbers that differ per run (seed them).
5. **Render:** Movie Maker mode as above (PNG frames; `.avi` is quick but lossy). Run long ones under `node scripts/watch.mjs`.
6. **Finish:** ffmpeg to MP4, then `finish.mjs` and the mix.

## Pitfalls

Frame rate not fixed (always `--fixed-fps`); shadows shimmering on a moving camera (raise shadow resolution, tune the shadow split); glow over the whole frame (raise its threshold); imported models at the wrong scale (fix in Blender, export again).

## Styles it makes best

`low-poly`, `voxel`, `isometric-illustration`, `gta-2000s-low-poly-city`, `game-engine-scenes`, `hd-2d`, `pixel-art`.
