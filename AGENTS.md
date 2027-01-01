# Notes for agents

## Materials: reuse, don't re-make

`src/world/Materials.js` hands out shared THREE materials. Ask twice with the same parameters and you get the same object. Its header explains the rules below in full.

- For a surface that stays as it's made (metal, concrete, asphalt, painted or weathered wood, rubber, plastic), write `standard({ color, roughness, … })` from `./Materials.js`, or `basic`, `lambert`, `phong`, instead of `new THREE.Mesh…Material({ … })`. The parameters are the constructor's and the result looks the same.
- Before picking a new colour for a common surface, look for one already used nearby and take its exact numbers. A colour one step off is a new material.
- When the same surface is wanted in a second file, add a named entry at the bottom of `Materials.js` (like `bakedTint` and `groundShade`) and use it in both.
- Shared materials are read-only. Never set `color`, `map`, `opacity`, `emissive`, `envMap`, `userData`, `onBeforeCompile` or anything else on one, and never `dispose()` one. A material that is animated, lit, faded, given its texture after it's made, or that carries `userData` for a surface batch is constructed the old way, or is a `.clone()` of a shared one.
- When the mesh isn't a plain `Mesh`, name the use as the second argument (`'instanced'`, `'vertex alpha'`), so each kind of mesh has a material of its own.
- Don't share see-through glass (`MeshPhysicalMaterial` with `transmission`), and compare pictures before sharing one material between meshes that pass through each other: it changes the order they're drawn in.
- When moving existing code over, keep every parameter exactly as it was. Don't merge colours that are only close.
- In modules that are handed `solid` by `HowardFrontage.js`, call it once per surface and reuse the variable. `SurfaceBatch` merges geometry per material object, so one material is also one draw call. `solid` itself isn't shared, because many callers set `map` or `userData` on what it returns.

In the dev server, a shared material that has been written to is named in the console the next time it's asked for. `changed()` from `Materials.js` lists them all.

## Cities: one game, more than one place

The game is San Francisco unless the address says otherwise: `?city=norfolk` is Norfolk, Virginia; no `city`, or `?city=sf`, is San Francisco exactly as it was. `src/cities/index.js` is the registry, and its header says what a city has to provide.

```
src/cities/
  index.js          the registry: CITIES, `city` (this page's), `query()` / `home()` for addresses that keep the city
  StreetLevel.js    stands in for the elevator in a city that has no office over its street
  CityMap.js        the stream's map (stream/Minimap.js) in the corner while you play; city.css is its place on the page
  sf/               San Francisco's manifest and start places. Its scene stays where it was: src/world/, src/entities/
  norfolk/
    index.js        the manifest: names, start places, the stream's tour, the three fixed views (no three.js in it)
    world.js        what the game takes once it's going (its own chunk; never fetched for San Francisco)
    osm-scope.json  OpenStreetMap, kept in the repo. scripts/fetch-norfolk-osm.mjs wrote it; `--check` reads it back
    frame.js plan.js geometry.js    the data as the scene's own buildings, streets and ground
    Ground.js       the street-level world: what's drawn, where you can walk, the fixed views (`photo`)
    materials.js    Norfolk's palette: every surface, named once
    landmarks/      buildings made by hand (ScopeArena.js, ChryslerHall.js)
    props/          what stands on the ground (Trees.js)
    tour.js chart.js    the places the map names and the stream walks between; the map's shapes
```

- **A city's own things go in its folder.** Geometry, data, landmarks, props, palette. What every city shares stays where it is and is not copied: `src/world/Materials.js`, the characters and how they walk, `Explore` and its camera, `render/` (quality, shadows, warm-up), the HUD, and the stream (`src/stream/`: the walk, the overlay, the map).
- **Shared code asks the city; it doesn't branch on its name.** The manifest carries plain flags and values (`office`, `rides`, `bocce`, `places`, `start`, `tour`), and `game.city` / `game.cityWorld` are where the game reads them. Every such value defaults to San Francisco's, so San Francisco's path through the code is the one it always took. Add a flag before adding an `if (city.id === …)`.
- **The manifest stays light.** `cities/<id>/index.js` is read by the start screen before any of the game is fetched: no three.js, no scene imports. The scene goes behind `world: () => import('./world.js')`.
- **A city's street is the game's `'lobby'` world.** `Ground.js` answers what `world/Lobby.js` answers (`ready`, `enter`, `leave`, `update`, `colliders`, `rects`, `camRects`, `camBlocks`, `zoneAt`, `groundAt`, `surfaceAt`), so the walker, the camera, the edge pegs and the stream need nothing special. Keep `camBlocks` to the walls near the walker: the camera asks every one of them many times a frame.
- **Norfolk is OpenStreetMap and procedural geometry, and nothing else.** No Street View or other scraped imagery, no photo textures. New map data comes through `scripts/fetch-norfolk-osm.mjs` into the kept JSON, so a build never needs the network. The map's credit ("© OpenStreetMap") stays on the map.
- **The three fixed views don't move** (`shots` in `cities/norfolk/index.js`): `node scripts/norfolk-timelapse.mjs --day=N` pictures them into `timelapse/norfolk/dayN-<sha>/` (not in git), and a day's picture is only worth having beside the day before's. Add a view; don't re-aim one.

### Materials in Norfolk

The rules above apply from the first commit, and Norfolk has one more: **every Norfolk surface is a named entry in `src/cities/norfolk/materials.js`**, and each entry is a call into `src/world/Materials.js` (`standard`, `shared`, …). No Norfolk file calls `new THREE.Mesh…Material`, and none asks `Materials.js` for a colour by its numbers: it imports the name (`concrete()`, `glazing()`, `asphalt()`).

- Need a surface? Look in `norfolk/materials.js` first, then at San Francisco's named entries at the bottom of `world/Materials.js`. Only then add a new name to Norfolk's palette, with a line saying what it is.
- A surface both cities want moves to the bottom of `world/Materials.js` as a named entry, and both use it.
- The flat ground is painted in order with `depthFunc: AlwaysDepth` (`ground()` in the palette); a new ground surface is made with that helper, so it's the same material kind as the rest.
- The massing is one mesh with a colour at each corner (`massing()` and `TONES`): a new kind of building is a new tone, not a new material.
- Instanced meshes name their use (`'instanced'`), as everywhere. A material that's animated, faded or given `userData` is made the old way or cloned, as everywhere. The sky's shader is the one material Norfolk constructs itself.

`node tests/norfolk-test.mjs --url=…` checks both cities: Norfolk's data and scene, that San Francisco's start screen and starts are as they were with none of Norfolk fetched, and Norfolk's walk on the stream.

## Shared city library

Keep reusable people, crowds, cars, traffic, transit, environment, weather, sun, moon, planes, sky, street kit, lazy loading and performance code in `src/cities/shared/`, `src/characters/`, `src/vehicles/` or `scripts/shared/`. Keep city data, geometry, packs, palettes, feeds and configuration in the city folder. Pass them to the library as parameters.

The canonical repo is `~/Documents/Comfy/city-library`. It stays local with no remote. Read its `LIBRARY.md`. Use `node scripts/city-library.mjs pull` before editing shared code. After testing a reusable change, run `node scripts/city-library.mjs push-local` to commit it there and refresh `city-library.lock.json`. Resolve drift before syncing. Run `node scripts/city-library.mjs check` before committing and include the vendored files and lock together. Never publish the library.
