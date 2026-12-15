# Making a game with Blender and Claude

Claude builds the models in Blender through the Blender connector (`guides/blender.md`, "The route"), and the game itself runs in an engine. A model for a game has rules a film shot never has. It is seen from every side, at any distance, many times a second, so it needs a size budget, simpler copies for far away, invisible shapes to bump into, and a clean export. This guide covers that road. The look still comes from a library style, so the game and its trailer match.

For everything around the models (picking the genre from data, the story bible, set-ups and payoffs across a whole game, the fun test, a browser-first engine, and the release road to web, phones and Steam), read `guides/game-design.md` first.

<!-- contents -->
**Contents:** Pick the engine first · The order: play first, pretty later · Budgets (triangles) · The parts a game model needs · Export settings · Check a model in Blender before export · A level that reads before it is dressed · A generated or downloaded model: check before it goes in · The genre decides what to stress · Surface starting numbers for a code-built kit · Credit · Flat-card side scroller in Blender · Game art in a film · Make the game: a playable page, checked by playing it · A playable ad
<!-- /contents -->

## Pick the engine first

| Engine | Cost | Pick it when | Format from Blender |
|---|---|---|---|
| **Godot 4** (default) | Free and open source (MIT), no royalties | A first game, 2D or 3D, small team, any platform | GLB |
| **Unity** | Free tier, then paid seats | Mobile, a big asset store, many tutorials | GLB for still models, FBX for characters and animation |
| **Unreal** | Free until the game earns a set amount, then a royalty | Near-real 3D, big worlds | FBX |
| **Bevy** | Free and open source | A game written in Rust code | GLB |

Godot is the default (free and open source first), and it suits Claude well because scenes and scripts are plain text files. Write the engine in `brief.md` before the first model: the units, the forward direction and the naming all depend on it.

## The order: play first, pretty later

1. **Grey box.** Build every level from plain boxes and capsules at true size (1 Blender unit = 1 metre), export it, and walk it in the engine. Jump gaps, door widths and the camera's distance are decided here, because a gap that is wrong in the mesh is wrong in the game.
2. **Lock the camera distance.** It sets every budget below. A top-down game sees nothing up close, while a first-person game sees everything.
3. **One hero model all the way through** (model, UVs, textures, LODs, collision, export, test in the engine) before making the rest. That run finds every pipeline mistake once.
4. **Then the rest**, in kits of pieces that snap to one grid (2 m walls, 1 m floor tiles), so a level is assembled, not modelled.
5. **The trailer and the store clips** come from the same models, through the film road (`guides/blender.md`).

## Budgets (triangles)

Defaults for PC and console; halve them for mobile and Switch; a low-poly or toon style can go far lower.

| Thing | Close and important | Normal | Far or small |
|---|---|---|---|
| Prop | 15k–50k (held in hand) | 5k–15k | 100–5k |
| Character | 50k–100k (the player) | 20k–40k (other people) | 5k–10k (crowds) |
| Vehicle | 30k–80k (drivable) | | 5k–15k (background) |
| Level piece | 5k–20k (a landmark) | 200–800 (a 2 m wall) | 100–400 (a floor tile) |
| Tree or rock | 5k–15k (realistic tree) | 1k–5k (rock) | cards or impostors far away |

Textures: 512 for small props, 1024 or 2048 for most things, 4096 only for the player and landmarks. Keep one to three materials per model, because every material is a separate draw for the engine.

## The parts a game model needs

- **Clean shape.** Applied scale and rotation, the origin where it touches the floor or where it is held, no loose bits, no faces inside faces, normals facing out.
- **UVs.** No overlaps unless mirrored on purpose, seams on hidden edges, and the same texel density across the model (a crate does not get sharper pixels than the wall behind it). Add a second UV channel if the engine bakes light.
- **LODs** (simpler copies for distance): LOD0 is full detail; LOD1 has about half the triangles and keeps the big forms; LOD2 has 15–30 % and keeps the silhouette; LOD3 has 5–10 %, a blob or a flat card. Check each one from the distance it is used at. Name them `SM_Name_LOD0`, `_LOD1` and so on.
- **Collision** (invisible shapes the player bumps into): boxes, capsules and spheres where they fit, a few convex pieces for odd shapes, never the detailed mesh. Make them slightly smaller than the model, closed with no holes, and with scale applied. For Unreal, name them `UCX_SM_Name_01`. Test that the player cannot fall through anything or hit an invisible wall.
- **Names:** `SM_` for a still model, `SK_` for a skinned one, `MAT_` for a material, `AN_` for an animation clip, and a collection for each asset.
- **Characters:** a T-pose or an A-pose, the root bone at the origin, one clip per action (idle, walk, run, jump), and root motion written down if it is used (`guides/characters.md` for the look).

## Export settings

| To | Settings |
|---|---|
| Godot (GLB) | +Y up, apply modifiers when final, selected objects, animations as named clips |
| Unity (GLB or FBX) | metres, scale 1.0, apply transforms, check the forward direction against a 1 m cube |
| Unreal (FBX) | Apply Scalings "FBX All", -Z forward, Y up, smoothing "Face". Unreal works in centimetres: measure a known edge after import |

Always import a 1 m reference cube with the first export, and check the scale, the pivot, the materials, the animations and the collision in the engine before making the next model.

## Check a model in Blender before export

Run this through the Blender connector, with the model selected. It prints what would break in the engine:

```python
import bpy, bmesh
for o in bpy.context.selected_objects:
    if o.type != 'MESH': continue
    bm = bmesh.new(); bm.from_mesh(o.data)
    tris = sum(len(f.verts) - 2 for f in bm.faces)
    loose = sum(1 for v in bm.verts if not v.link_edges)
    nonman = sum(1 for e in bm.edges if not e.is_manifold)
    print(o.name, f"tris={tris}", f"materials={len(o.material_slots)}",
          f"uv={'yes' if o.data.uv_layers else 'NO'}",
          f"scale={'ok' if tuple(round(s,4) for s in o.scale)==(1,1,1) else 'NOT APPLIED'}",
          f"loose={loose}", f"open_edges={nonman}")
    bm.free()
```

It passes when the triangles are inside the budget, there are 1 to 3 materials, there is a UV map, the scale is applied, and the loose and open counts are 0 (open edges are fine only on cards and leaves).

## A level that reads before it is dressed

Check the grey box by eye for four things before any model is made or bought; detail added later never supplies a missing one:
- **A way through:** paving, a stair, a bridge, a line of stones. Without one, whatever is placed is furniture.
- **One landmark,** taller and more distinct than the rest. A grey box has no texture or light, so a silhouette is the only thing that anchors a view and gives scale.
- **At least three sizes,** or the level has no foreground and no background.
- **Something dividing the ground** (walls, hedges, terraces), so open space reads as chosen, not left over.

Stand a 1.8 m capsule in it to judge every size.

## A generated or downloaded model: check before it goes in

- **Which way it faces.** A glTF fixes the up axis and the unit but not the facing: one model faces +Z, the next −Z. Render it from labelled sides, find the face (the muzzle for a gun), write the forward axis down, and turn it once on import.
- **A floor it invented.** Image-to-3D often adds a ground sheet under a standing figure: one measured at a fifth of the triangles and, scaled to a person, a 2.4 m grey pancake. Look at the top view for a pale sheet and the side views for a thin line at the feet; cut it, but stop and look if the cut would take over 40 % of the mesh.
- **Budget by how often it is drawn:** hero character 40,000 triangles and a 2048 texture; a held weapon, a prop or a far landmark 20,000 and 1024; scenery repeated dozens of times 8,000 and 1024. Over budget means generate again at a lower target; decimating a textured mesh afterwards breaks its texture.
- **A prompt is a request, not a rule.** Three tries at a car body with "no wheels", said three ways, still came back with wheels twice. Ask for the part you want, not a whole with something removed, and build anything that must be separate or exactly placed yourself.
- **Generate a figure whole.** Assembling a character from parts cost one team 8 rounds over about 12 hours for a rough result; rigid things (a car, a pistol) are the ones to build from parts.

From GameFactory-3A (Apache-2.0), in our own words.

## The genre decides what to stress

- **Platformer or puzzle:** the things you can touch stand out in shape and colour from the scenery, hazards have one colour of their own, and jump distances are true in the mesh.
- **Shooter or action:** cover reads at a glance, enemies stand out from the background, and collision follows the cover.
- **Horror:** darkness with one readable light, and fewer, better props (story clusters, `guides/blender.md`).
- **Open world:** kits, scatter (`guides/blender.md`) and strict LODs, because the distance is huge.
- **Racing:** the road surface and its edges come first; the scenery is far away and cheap.

## Surface starting numbers for a code-built kit

Enough to turn a flat colour into a believable surface, nothing more. Sizes are in metres on the object, never pixels or UV units, so a wall reads at the same scale whether it is 3 m or 7 m wide.

| Family | Grain (cycles per m) | Normal strength | Roughness range |
|---|---|---|---|
| Wood | 6 (along the grain) | 0.6 | 0.55–0.85 |
| Plaster | 14 | 0.35 | 0.75–0.95 |
| Stone | 3.5 | 0.9 | 0.65–0.95 |
| Roof tile | 4 | 0.7 | 0.6–0.85 |
| Metal | 22 | 0.25 | 0.25–0.55 |
| Fabric | 30 | 0.5 | 0.8–1.0 |

- Normal strength over 1.0 reads as embossed plastic up close.
- Contact darkening is for where two parts meet (eave to wall, plank to plank); a value that darkens a whole part is just a brightness change. Vertex AO: occluders within 0.45 m, and a fully enclosed vertex keeps 35 % of its colour.
- Ground dirt: darken the bottom 0.6 m by up to 35 %, falling off with the square of the height. It works on any vertex count.
- Wear: about 6 % jitter of hue, lightness and roughness per copy; with instancing it has to come through the instance colour. Decals about 0.15 per square metre of wall (two marks on a cottage front).
- A vertex effect varies only where there are vertices: a bevelled box has them at its corners only, so a height gradient works and edge wear does not.

From 3dviz-pro-max (MIT).

## Credit

The budgets, LOD steps, collision rules and export settings follow common game-art practice, as gathered in arjun988/blender-skills (MIT), here in our own words and checked against the engines' own documentation habits (measure after import, a reference cube).

## Flat-card side scroller in Blender

From scenario-labs/skills (MIT). Flat emission cards and an orthographic camera (ortho scale 16). Drive parallax on X (factor × camera X), not by depth: sky 0.97, far 0.85, mid 0.6, ground fixed, foreground −0.45. Generate the hero on #FF00FF at about 60% of the image height, and add "no pink, purple or magenta on the character" to the prompt. A run clip is a treadmill run with a locked camera and no motion blur: one cycle of 9 to 12 frames at 24 fps, a speed of 0.2 m a frame matched to the stride. Sink the feet about 10 cm into the ground lip (3 to 8 cm floats). The blob shadow shrinks with height. Frame 1 is never black.

## Game art in a film

Pixel art, sprites and game tiles also make films: a Minecraft-style short, a retro game look, a game trailer. `sprites.mjs` turns game art into film parts.

- **Sprite sheets:** `node scripts/sprites.mjs sheet <frames> --cols 8` packs animation frames into one sheet with a map of where each frame sits (for an engine or a web page). `slice sheet.png --size 32x32` cuts a sheet back into frames to animate in a film. Scale pixel art up with nearest-neighbour so the pixels stay sharp.
- **Voxels:** `node scripts/sprites.mjs voxel art.png` raises pixel art into a 3D model, one block per solid pixel, with its colours. Light it and move the camera around it in Blender (guides/blender.md).
- **Isometric tiles:** `node scripts/sprites.mjs iso tile.png` turns a square top-down tile into the 2:1 diamond of city-builder and strategy games, for sets built from tiles.
- **Drawing by hand:** the free pixel editors (Pixelorama, LibreSprite, PixiEditor) export frames that go straight into `sheet` or a film.
- **Sprite sheet import:** set the pivot to the effect's anchor (feet, muzzle, point of impact), use nearest-neighbour filtering with no compression, and play at the sheet's own frame rate. Ready-made pixel effects with acts and Aseprite-style sheets: `guides/tools/pixelfx.md`. From pixelfx (MIT).

### Pixel pictures from an image model

From pixelcore (MIT). Words alone pull in the model's average pixel art: soft glows, airbrushed gradients, the wrong pixel size.

- **Attach style pictures as style only.** Use 2 or 3 crops of real pixel frames, each 320x180 enlarged 4x with nearest neighbour to 1280x720, in different moods. Whole frames at 2x came out soft in 5 of 12 tries; 4x crops locked to the grid every time. Pick crops with light, edges and texture, and no text, symbols or a strong subject: the model copies those too.
- **Say the order of the inputs:** image 1 is the main style picture, then a locked sheet or concept, then a guide for one thing. Up to 5 or 6 inputs work when the order is written out. Give uploads neutral file names (style-a.png), never the maker's name or project.
- **One style paragraph, the same in every request.** It says: every art pixel is one square block of one flat colour; the picture is drawn at a quarter of the output size and enlarged 4x, so the pixel size is the same everywhere; hard stepped edges, no anti-aliasing, no blur, no smooth gradients; glows and light falloff in 2 to 4 flat steps; short hue-shifted palette ramps; a few small bright lights that light the surfaces near them. End with: do not copy the subject, layout or colours of the attached pictures; no text, letters, UI or logos. Only the second paragraph (camera, subject, lights, depth layers, palette, figure size as a share of the frame height) changes.
- **Match the pixel size to the film.** 4x crops of 320x180 give about 320 art pixels across at any output size. For 640 across, attach one whole 640x360 frame at 4x.
- **Shapes.** 16:9, 4:3, 3:2, 1:1 and 9:16 lock to a grid; 21:9 did not in three tries, so make 16:9 and crop it.
- **Two candidates per subject,** with different fixed seeds, one picture per request. Check each before judging taste: zoom to 400% and confirm every pixel is the same square. Then snap the keeper to its native grid (shrink with nearest neighbour to its art size, then enlarge by a whole number).
- **Refine with numbered corrections only:** "Redraw image 2 keeping everything else exactly the same, with only these corrections: 1. ... 2. ...". If a correction is ignored, reroll from the other candidate instead of pushing.
- **Lock it.** Save the keeper with its prompt, seed, why it won and what to ignore. Locked pictures become the inputs for every later picture, so the set descends from pictures already chosen.
- **A sheet** (character turnaround, prop kit, UI kit): a flat neutral background with its hex, views at the same scale, a true-size strip (1x, 4x, 8x) and 8 palette swatches. Write the rules in capitals and repeat them ("THREE buttons, never four").

Built from: [Orama-Interactive/VoxeloramaExtension](https://github.com/Orama-Interactive/VoxeloramaExtension) (MIT), pixel art to voxels; [0xheycat/isometric-game-skills](https://github.com/0xheycat/isometric-game-skills) (MIT), isometric tiles; ideas only: [brunocpf/spritekiln](https://github.com/brunocpf/spritekiln) (GPL-3.0), sprite sheets and tilesets.

For blocky game-world story Shorts (walk speeds, 9:16 framing in blocks, light by beat, Blender traps) and block diorama story reels, see `guides/style-kits.md`.

Roblox story Shorts filmed in Roblox Studio (places, R6 cast, drawn faces, camera numbers, frame capture, checks): `guides/roblox.md`.

## Make the game: a playable page, checked by playing it

For a small game that goes with a film (a playable teaser, a web game for a channel, a game whose trailer is the video), make it as one browser page and check every promise by playing it.

1. **Brief.** Ask the maker, all at once: the title, the genre, the goal, the controls and how you lose. `node scripts/play.mjs brief <project> --title ... --genre ... --goal ... --controls ... --lose ...` writes `game/brief.md`, one line per promise.
2. **Build** `game/index.html` as one page in the film's look: the chosen style's palette and prompts (`styles.json`), its own drawn or pixel sprites (`pixelcore` for pixel art), no stock UI. It sets `window.play = { state() { return { ... } } }` with the numbers the checks read (position, score, lives, won), and `window.film = { ready: Promise.resolve() }`.
3. **Give each line its check:** `- [ ] Right arrow moves the hero | keys: ArrowRight x20 | expect: s.x > s0.x`. `s0` is the state before the keys, `s` after. "Name xN" holds a key for N frames.
4. **Play it.** `node scripts/play.mjs test <project>` opens the page fresh for each line in a headless browser, presses the keys, screenshots the result and marks the line BUILT, BROKEN or MISSING; the brief is ticked and `game/playtest.md` written. It exits 2 while any line is not built.
5. **Trailer from real play.** `node scripts/play.mjs record <project> --keys "ArrowRight x60, Space, ArrowRight x30"` records real play to `game/play.mp4` for the trailer's edit. Never cut a game trailer from mock-ups.

Built from: [Donchitos/Claude-Code-Game-Studios](https://github.com/Donchitos/Claude-Code-Game-Studios) (MIT): a game brief whose lines are checked off by playing the build.

## A playable ad

An ad that is a small game: the viewer plays for half a minute, then one button opens the store. Build it as above (`play.mjs` checks it plays), then check the file for each network it goes to: `node scripts/adcheck.mjs ad.html --network applovin`. `adcheck.mjs list` prints every network's size, file and button rule, and says which were read on the network's own page.

The design lines below are the openmotion-game skill's own (Apache-2.0), not a network's rule; test them.

- **Length:** 30 to 60 s, three levels of 6 to 20 s.
- **Start in the game.** No title card. A hand shows the first move within 0.6 s, with two to five words, and comes back after 3 s of nothing. The first touch counts and works.
- **The arc:** level 1 cannot be lost in its first 8 s; level 2 is nearly lost; level 3 adds one new rule.
- **The end card** comes by itself within 3 s of the result, ignores taps for its first 0.6 s, and only its button opens the store. "Play again" never does. "So close" only when it was.
- **Silent until the first touch.** Both top corners stay empty: the network draws its close button there.
- **Honest:** the ad shows the real game. An ad for a game that does not exist is not made.
