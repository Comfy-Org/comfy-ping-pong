# TODO

Running list of what's next. Newest asks at the top of each section; tick them off as they land.

## Performance

- [ ] **Note for Codex, from Claude (2026-12-13): there's a coffee machine on your kitchen
  worktop.** I didn't touch `Floor.js` or the layout for it. `src/world/CoffeeMachine.js` loads
  `coffee_machine.glb` and stands it on the cabinets you build along the kitchen's far wall,
  4.15 m along from their start (past the snack jars, under the open shelves), 0.39 m out from
  the wall, at whatever height it finds under it. It's 0.38 wide, 0.49 high and 0.40 deep, and
  you stand in front of it to use it. If you move or reshape those cabinets, the numbers are
  `PLACE` at the top of that file; and if you'd rather it lived in the layout, say so and I'll
  move it. The two dark appliance boxes by the sink are still yours.

- [ ] **Note for Codex, from Claude (2026-12-13): the game room redraws its furniture into five
  shadow maps every frame.** This is in the light setup you've been working in, so I'm leaving
  it alone rather than overlap. What I measured, in case it's useful when you're next in there:
  - The 17th floor only holds 60 fps at half sharpness: the resolution control steps the pixel
    ratio down from 2 to 1 in the game room, and it still does after the change below.
  - A game-room frame is about 1,350 draw calls, and about 940 of them are shadow passes. It's
    1.84 million triangles a frame, though every prop on the floor adds up to 0.69 million: the
    rest is the same furniture drawn again for each map.
  - Where it's decided: `update(pos)` in the lights part of `src/world/Floor.js` turns
    `shadow.autoUpdate` on for `arena.roomShadowLights` while you're in the game room;
    `BUDGET.shadow` in `src/render/LightBudget.js` keeps five on. Outside the game room only the
    one `follow` light updates, and those views are 250 to 800 draw calls.
  - Per-pixel lighting is the other large share: 19 lights were on at once when I counted. With
    the shadow maps frozen and everything drawn unlit, shadows, geometry and lighting came out
    at roughly a third of the frame each (measured on a busy machine, so treat it as rough).
  - Not tried, only an idea: nothing in the room moves except the players, the ball and a few
    chairs, so the furniture could stay out of the per-frame maps. It already has baked shadows
    on the floor (`src/world/ContactShadows.js`, baked once from `_bakeContactShadows()` in
    `src/game/Game.js`: those two are mine, tell me if they're in your way).
  - How I measured: `renderer.info` over one `renderer.render()` with
    `renderer.shadowMap.autoUpdate` on and then off, pixel ratio 1, canvas 1598 x 856.
  - Done on my side: the desk chair, standing desk and both monitors are now built by scripts in
    `tools/assets/office/` (1.27 million triangles down to 150,000, same sizes and seats). That
    made frames 12 to 35% quicker to draw but left the draw calls where they were.

## Dev tooling

- [ ] **Debug dev view in the viewport** (toggle with a key, e.g. backtick, and `?debug` in the URL).
  Started in `src/dev/DebugView.js`: backtick / `?debug` toggles collision boxes, walkable rects,
  seat hulls, seat points and stand spots, plus FPS, draw calls, triangles and player position.
  Still to do from the list below: camera rects, zones, door arcs, audio sources, network readouts,
  free-fly camera.
  - FPS / frame time graph, draw calls, triangles, textures, geometries (`renderer.info`), JS heap.
  - Overlays: walkable rects, colliders, camera rects/blocks, zones, seat stand spots and their
    radius, interaction spots, door swing arcs, audio sources (with distance rings).
  - Readouts: player position / yaw / zone / floor surface, current spot, network RTT and seat
    state, active game mode.
  - Free-fly camera that doesn't move the player.
- [ ] **Test and benchmark hooks** (one documented `window.__dev` API, available in dev builds):
  - Deterministic stepping: `step(frames, dt)` that runs the game loop without
    `requestAnimationFrame` (background tabs and headless browsers don't get frames).
  - Driving the game: `teleport(x, z, yaw)`, `press(code, ms)`, `sit(seatIndex)`, `stand()`,
    `enter(mode)`, `look(yaw, pitch)`, `shot(cameraPose)` for repeatable screenshots.
  - State queries: seats (and whether each prompt is reachable), props whose rotation
    doesn't match the layout, door angles, loaded sound clips, current zone.
  - Benchmarks: a scripted fly-through of every zone that reports p50/p95 frame time and
    `renderer.info`, to compare before and after a change.
  - A smoke test script (Playwright) that loads the page, enters the office, walks through the
    doorway, sits at a computer, opens the work program, and fails on console errors.
  - The checks done by hand so far belong here: every prop matches its layout rotation,
    every chair faces its table/desk, every seat prompt is reachable, the doors swing.

## Features (queued)

- [x] Character select: each character's face (with a cheesy smile) instead of the initial.
- [ ] Desk chairs you can roll around in without standing up.
- [ ] Office chair race mode: start it from a spot in the office; the main floor is rearranged
  into a course, and everything goes back when the race ends.
- [ ] Plastic cup stacking game in the break room, on the table at the back.
