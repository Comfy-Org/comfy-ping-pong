# Asset pipeline

These scripts and prompts produced the 3D assets in `public/`: the characters in `public/models/` and the office set in `public/assets/office/`. Generated models (GLB files), raw downloads and the source photos are not in this folder. The finished GLBs are in `public/`.

All assets were generated on Comfy Cloud. Gemini Nano Banana 2.1 made a clean reference image, Meshy 7.1 turned it into a textured model (and rigged the characters), and the Python scripts here fitted the results to the engine's conventions.

## Engine conventions

- Units are meters, Y is up, and the origin is at the bottom center.
- Props face +Z. Characters are rigged Meshy humanoids facing +Z.
- Textures are resized to at most 1024 px and stored as WebP (`EXT_texture_webp`).
- GLBs are exported with normals (`include_normals=True`).
- Every GLB is checked with the Khronos glTF validator and must have 0 errors.

## Setup

```bash
python -m venv .venv && .venv/bin/pip install -r tools/assets/requirements.txt
(cd tools/assets/node && npm install)
GT=tools/assets/node/node_modules/.bin/gltf-transform
```

## Characters (`characters/`)

| File | What it does |
|---|---|
| `workflows/<name>_tpose_reference.json` | Comfy workflow: photo(s) of the person → full-body T-pose reference (Gemini, 2K). Matt's and Steven's runs also pass Deep's finished reference as the style and pose image so the cast matches. |
| `workflows/<name>_rig.json` | Comfy workflow: T-pose reference → Meshy model (30k triangles, `pose_mode: T-pose`) → Meshy rig. It saves the rigged GLB and FBX plus an unrigged GLB. |
| `workflows/{matt,deep,steven}_hy3d36.json` | Comfy workflows: T-pose reference → Hy3D 3.6 model (about 500k triangles, 2k texture, unrigged). All three current character models come from these runs; see "Moving a character to a new mesh" below. |
| `emotes.py` | Bakes the celebration clips (`point_fist_pump`, `point_flex`, `win_victory_jump`, `win_floss`) onto a Meshy rig as glTF animations. |
| `animate_preview.py` | GLB parser, skinning and moderngl renderer that `emotes.py` reuses. It also renders turntable or preview frames. |

`LoadImage` inputs show as `<upload: …>` placeholders. Upload your own image and put its returned name there.

```bash
.venv/bin/python tools/assets/characters/emotes.py bake   steven_rigged.glb steven_emotes_raw.glb
.venv/bin/python tools/assets/characters/emotes.py render steven_emotes_raw.glb frames/ win_floss   # preview; needs the un-WebP'd file
$GT resize steven_emotes_raw.glb tmp.glb --width 1024 --height 1024 && $GT webp tmp.glb public/models/steven.glb
node tools/assets/node/validate.mjs public/models/steven.glb
```

### Moving a character to a new mesh

Meshy can only rig models Meshy made. To give an existing character a new mesh from another generator (Matt's comes from Hy3D 3.6), keep the old skeleton and animations and move the skin onto the new mesh. Both meshes must be in a T-pose facing +Z.

```bash
$GT weld matt_hy3d36.glb welded.glb
$GT simplify welded.glb simple.glb --ratio 0.085 --error 0.002     # ~500k → ~42k triangles
node tools/assets/node/transfer_skin.mjs public/models/matt.glb simple.glb rigged.glb
$GT resize rigged.glb tmp.glb --width 1024 --height 1024 && $GT webp tmp.glb public/models/matt.glb
node tools/assets/node/validate.mjs public/models/matt.glb
```

`transfer_skin.mjs` scales and centres the new mesh onto the old one, gives each new vertex the blended skin weights of its nearest old vertices, and replaces the base colour texture. Run it on the rigged file that still has the old mesh.

### Face morphs (blink and jaw)

The rig has no face bones, so the face moves with two morph targets that `add_face_morphs.mjs` bakes into each character: `blink` (the upper lid slides down over the eye) and `jawOpen` (the chin and lower lip turn down about a jaw pivot; a colour morph on a white `COLOR_0` darkens the gap between the lips). The eye and mouth positions are per character, in `LANDMARKS` at the top of the script; the lip seam is found from the texture. Run it after any mesh or texture change, since a new mesh moves the landmarks:

```bash
node tools/assets/node/add_face_morphs.mjs public/models/steven.glb public/models/steven.glb steven
node tools/assets/node/face_preview.mjs public/models/steven.glb blink.png 1 0   # front view, blink=1, jawOpen=0
node tools/assets/node/validate.mjs public/models/steven.glb
```

`face_preview.mjs` renders the face straight on, 0.5 mm per pixel with a 1 cm grid, which is also how to read new landmarks (`X0 X1 Y0 Y1` pick the window in metres, `PPM` the zoom, `WIRE=0.8` draws the triangles). `Character.js` blinks every 2–6 s and opens the jaw on cheers and emotes.

## Office (`office/`)

| File | What it does |
|---|---|
| `build_room.py <out_dir>` | Procedural game-room shell (15 × 13 m, ceiling 3.2 m): floor, walls, doors, ducts and LED strips. It also builds `exit_sign.glb`, `wall_posters.glb` and `fire_extinguisher_sign.glb`. |
| `build_net.py <out.glb>` | Procedural ping-pong net. |
| `fit_prop.py in.glb out.glb --size X Y Z [--rotate-y DEG]` | Scales a Meshy prop to real-world extents in meters (0 = keep proportional), drops it to the floor and centers it. |
| `render_props.py out.png a.glb [b.glb …] --eye … --target …` | Headless preview render, used to check that each prop faces +Z and is the right size. |
| `layout.py` | The original game-room layout (waves 1–2). **It writes `office/out/office_layout.json`, not the live file.** See below. |
| `wave2/props.json`, `wave3/props.json` | Prop name → [prompt description, target size in meters]. |
| `wave2/reference_image_items.json`, `wave2/mesh_items.json` | Wave 2 batch: Gemini reference images first, then Meshy from the uploaded references. |
| `wave3/generate_items.json` | Wave 3 batch: Gemini and Meshy chained in a single workflow per prop. |
| `wave3/entries.json` | Wave 3 placements, as sent to the engine. |

Steps for each prop:

```bash
.venv/bin/python tools/assets/office/fit_prop.py raw/coffee_bar.glb fit/coffee_bar.glb --size 1.8 1.0 0.6
$GT resize fit/coffee_bar.glb tmp.glb --width 1024 --height 1024 && $GT webp tmp.glb public/assets/office/coffee_bar.glb
node tools/assets/node/validate.mjs public/assets/office/coffee_bar.glb
```

### Scripted props

Hard-surfaced props (cabinets, benches, shelving, desks, task chairs, machines) are built from code instead of being generated: they come out at exact sizes, a fraction of the file size, and are changed by editing a number. Soft or organic things (sofas, plants, people) still come from Comfy Cloud.

| File | What it does |
|---|---|
| `kit.mjs` | The shared kit: boxes with cut edges, extrusions, turned profiles, curved panels, and `prop()`, which collects coloured parts and writes the GLB. Colours are stored per vertex, so a prop is one mesh per finish (matte, satin, gloss, metal, glass, glow) rather than one per colour. A piece that has to move by itself (a door) is a `part()`: a named node of its own, with its pivot as its origin, for the game to find and turn. |
| `build_drinks_fridge.mjs` | The glass-door drinks fridge, stocked with cans and bottles. Its `door` and one can (`drink`) are parts: `src/world/Fridge.js` opens the one and hands you the other. |
| `build_fridge_steel.mjs` | The kitchen's steel fridge: two doors over a freezer drawer, stocked inside. Its left-hand `door`, a bottle of water (`drink`) and that bottle's `cap` are parts, for `src/world/Fridge.js` as above. |
| `build_coffee_machine.mjs` | The bean-to-cup coffee machine on the kitchen worktop, with a tube of paper cups on its side. Its `cup`, the `coffee` in it, its `button` and its `spout` are parts: `src/world/CoffeeMachine.js` puts it there, pours you a cup and hands it over. |
| `build_ladder_shelf.mjs` | The beech ladder shelf with the games kit on it: paddle cases, balls, a dartboard and darts, board games. |
| `build_printer_bench.mjs` | The maker bench: plywood table on a steel frame, an enclosed 3D printer with a boat on the bed, spools of filament. |
| `build_monitor.mjs` | The desk monitors, black and white: the same shape in two colours. |
| `build_standing_desk.mjs` | The sit-stand desk: a birch top on two telescopic legs. The layout stretches it upwards for the raised ones. |
| `build_office_chair.mjs` | The task chair at every desk: a mesh back on a five-spoke base with casters. Its cushion is at the height people sit at. |
| `build_walking_pad.mjs` | The walking pad (written before the kit, so it stands alone). |

```bash
node tools/assets/office/build_drinks_fridge.mjs        # writes public/assets/office/drinks_fridge.glb
node tools/assets/node/validate.mjs public/assets/office/drinks_fridge.glb
```

A builder run twice writes the same file. One that replaces a prop already in the layout passes its footprint to `save()`, which refuses to write a different size.

### Who owns the layout

`public/assets/office/office_layout.json` is generated by **`scripts/layout-floor.mjs`**. That script holds the game-room entries (zone `"game"`) as well as the office floor (desks, Lora Lounge, meeting rooms, kitchen). Don't overwrite the live file with `layout.py` output: that would delete the floor. To add a prop, place it in `scripts/layout-floor.mjs`. If it should block the walker, also add its name to the `SOLID` regex in `src/world/Explore.js`.
