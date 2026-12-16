import * as THREE from 'three';

/**
 * Gets a floor you aren't on yet ready without the picture stopping for it.
 *
 * The street and the roof are put up the first time you go to them, and each is seconds of work on
 * a phone. Done in one go (as it was, as the elevator was called) that's seconds of a picture that
 * doesn't move. Here it's done in pieces, between frames, at moments when a slow frame is least
 * likely to be seen:
 *
 *  - Building. The builders stop for breath between their steps (`await breathe()`), and go on
 *    when the game gives them a turn: behind a menu or a card, once you've stood still for a
 *    second, and shut in the elevator car. Not while you're walking or looking about, riding or
 *    playing. It starts soon after the office has loaded, so the floors are usually up before you
 *    call the elevator; what isn't is finished in the car, behind its doors (the ride waits for
 *    it, as it always has). A piece is as long as the step it is: the longest are a few tenths of
 *    a second on a slow phone, which is why they're kept to those moments.
 *  - Reflections. The street takes a few pictures of itself as it's built (ReflectionProbe). Each
 *    is six views; here their shaders are built in the background first, what's in reach is sent
 *    to the graphics card a few things at a time, and the views are taken a frame apart
 *    (`captureSliced`).
 *  - Arriving. A floor's shaders are made for its own lights, so they can't be made until it's the
 *    one showing: when the elevator swaps floors behind its doors, everything out there is kept
 *    back, its shaders are built in the background (render/Warmup.js), and it's then let through a
 *    few things a frame, each drawn once into a corner pixel so that it's on the graphics card
 *    before the doors open. That goes on while the floors are counted. The picture is held for
 *    the moment it takes the car's own shaders to be rebuilt for the new floor's light.
 *
 * A start on the street is the exception: its card stays up until the street's there, so the
 * street's built in one go under it, as it always was, and then sent to the graphics card.
 *
 * All of it is an extra. If any of it fails it turns itself off, and floors are built and sent as
 * they were before (`_fail`).
 */

// ------------------------------------------------------------------ a little a frame

const waiting = []; // jobs that have stopped to let a frame through
let until = 0; // this turn ends then
let live = false; // is a game giving turns out? (Without one, jobs run straight through, as they used to.)
let rush = false; // a floor's being waited for under a card, with no picture to keep moving: on it goes, stopping only to let the card's count be redrawn
let pause = 0; // (under a card: when the builders next stop for that)
let mark = 0;
let timing = false; // (a piece is only timed if it began in a turn: a job's first runs from wherever it was asked for)

/** What the pieces have cost (for the checks: `game.backstage.stats`). */
export const stats = { steps: 0, turns: 0, ms: 0, longest: 0, long: [], breaths: 0 };
const COUNT = 100; // ms between the stops a count is redrawn in
const NEAR = 90; // m from the elevator: having begun out on the street, the building's other floors aren't touched until you're this near it

function note(now) {
  const d = now - mark;
  mark = now;
  if (!timing) return;
  stats.steps++;
  stats.ms += d;
  if (d > stats.longest) stats.longest = d;
  if (d > 12 && stats.long.length < 400) stats.long.push(Math.round(d));
}

/**
 * For a long job: `await breathe()` between two pieces of it. It goes straight on while there's
 * time left in this turn, and otherwise waits here until the game gives it another.
 */
export function breathe() {
  stats.breaths++; // (how far a build has got, for the start screen's count: game/Loading.js)
  if (!live) return undefined;
  const now = performance.now();
  if (rush) {
    if (now < pause) return undefined;
    pause = now + COUNT;
    return new Promise((go) => setTimeout(go, 0));
  }
  note(now);
  if (now < until) return undefined;
  return new Promise((go) => waiting.push(go));
}

/** Waits for the next turn, however much of this one is left. */
function nextTurn() {
  if (!live) return undefined;
  note(performance.now());
  return new Promise((go) => waiting.push(go));
}

/** Gives the waiting jobs `ms` (each goes on at least one piece), once this frame's own work is done. */
function turn(ms) {
  if (!waiting.length) return;
  queueMicrotask(() => {
    mark = performance.now();
    until = mark + ms;
    timing = true;
    stats.turns++;
    for (const go of waiting.splice(0)) go();
    // (Once they've each had their go.)
    setTimeout(() => (timing = false), 0);
  });
}

// ------------------------------------------------------------------ reflections, a view a frame

const drawable = (o) => (o.isMesh || o.isLine || o.isPoints || o.isSprite) && o.material;
const shapes = new WeakMap(); // geometry → which attributes it has (they change the shader)

function shapeOf(geometry) {
  if (!geometry?.attributes) return '';
  let shape = shapes.get(geometry);
  if (shape === undefined) shapes.set(geometry, (shape = Object.keys(geometry.attributes).join(',')));
  return shape;
}

/**
 * One of each kind of thing showing under `root` that needs a shader of its own: a stand-in for the
 * thing, with just that one of its materials (a merged wall has dozens: too many to start at once).
 */
function kinds(root, kept = false) {
  const seen = new Set();
  const list = [];
  root.traverseVisible((o) => {
    if (!drawable(o) || (!kept && o.layers.mask === 0)) return; // (`kept`: those being kept back for an arrival, too)
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
      if (!m) continue;
      const key = `${m.id}:${o.isSkinnedMesh ? 's' : ''}${o.isInstancedMesh ? 'i' : ''}${o.isBatchedMesh ? 'b' : ''}${o.receiveShadow ? 'r' : ''}:${shapeOf(o.geometry)}`;
      if (seen.has(key)) continue;
      seen.add(key);
      list.push(Object.create(o, { material: { value: m } }));
    }
  });
  return list;
}

const sent = new WeakSet(); // shapes, materials and pictures already counted as on the graphics card
const LOT = 8; // about this much (see `weigh`) is drawn for the first time in one go
const _v = new THREE.Vector3();

/** Roughly what a thing costs to draw for the first time: its shape and its pictures have to be sent. */
function weigh(o) {
  let cost = 1;
  const shape = o.geometry;
  if (shape && !sent.has(shape)) {
    sent.add(shape);
    cost += ((shape.index ?? shape.attributes?.position)?.count ?? 0) / 4000;
  }
  for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
    if (!m || sent.has(m)) continue;
    sent.add(m);
    for (const key in m) {
      const picture = m[key];
      if (picture?.isTexture && !sent.has(picture)) cost += sent.add(picture) && 4;
    }
  }
  return cost;
}

/**
 * Does `work` with `scene` holding only `children` for the moment. (The scene itself and not a stand-in for
 * it: the renderer keeps what it knows of a scene's lights by the scene, and a material that's been used
 * under one scene's lights is looked up all over again under another's, even when they're the same lights.)
 */
function only(scene, children, work) {
  const all = scene.children;
  const auto = scene.matrixWorldAutoUpdate;
  scene.children = children;
  scene.matrixWorldAutoUpdate = false; // (they're where they were: nothing's been moved)
  try {
    return work();
  } finally {
    scene.children = all;
    scene.matrixWorldAutoUpdate = auto;
  }
}

/**
 * Draws just `list`, lit by `lights`, without the renderer walking the whole of `scene` to find them. Whoever
 * calls has narrowed the picture to a pixel: it's for getting the things' shapes and pictures onto the graphics
 * card a few at a time, ahead of the frame that would otherwise send them all at once.
 */
function draw(renderer, scene, lights, list, camera) {
  const culled = list.map((o) => o.frustumCulled);
  for (const o of list) o.frustumCulled = false;
  const shadows = renderer.shadowMap;
  const auto = shadows.autoUpdate;
  const due = shadows.needsUpdate;
  shadows.autoUpdate = false; // (the shadows are the frame's own to draw)
  shadows.needsUpdate = false;
  try {
    only(scene, lights.concat(list), () => renderer.render(scene, camera));
  } finally {
    shadows.autoUpdate = auto;
    shadows.needsUpdate = due;
    list.forEach((o, i) => (o.frustumCulled = culled[i]));
  }
}

const ready = (renderer, material) => {
  const program = renderer.properties.get(material).currentProgram;
  return !program || program.isReady();
};

/**
 * ReflectionProbe's captureEnvironment, a piece at a time: the same picture, into the same kind of
 * target, but the shaders it needs are built in the background first and its six views are taken
 * a frame apart. (With no game running it's taken in one go.)
 */
export function captureSliced(...args) {
  // (One at a time, in the order they're asked for: each may be in the next one's picture.)
  const mine = line.then(() => capture(...args));
  line = mine.catch(() => {});
  return mine;
}
let line = Promise.resolve();

async function capture(renderer, group, position, { resolution = 128, far = 32, exclude = [] } = {}) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#c9d3d8');
  const target = new THREE.WebGLCubeRenderTarget(resolution, { type: THREE.HalfFloatType });
  const camera = new THREE.CubeCamera(0.1, far, target);
  camera.position.copy(position);
  /** Does `work` with the group standing in the probe's own scene, as it's photographed; then puts everything back. */
  const within = (work) => {
    const parent = group.parent;
    const visible = group.visible;
    const shadows = renderer.shadowMap.enabled;
    const previous = [renderer.getRenderTarget(), renderer.getActiveCubeFace(), renderer.getActiveMipmapLevel()];
    const visibility = exclude.map((item) => item.visible);
    try {
      for (const item of exclude) item.visible = false;
      scene.add(group);
      group.visible = true;
      renderer.shadowMap.enabled = false;
      return work();
    } finally {
      exclude.forEach((item, index) => (item.visible = visibility[index]));
      group.removeFromParent();
      parent?.add(group);
      group.visible = visible;
      renderer.shadowMap.enabled = shadows;
      renderer.setRenderTarget(...previous);
    }
  };
  if (!live || rush) {
    within(() => camera.update(renderer, scene));
    return target;
  }
  camera.updateMatrixWorld();
  if (camera.coordinateSystem !== renderer.coordinateSystem) {
    camera.coordinateSystem = renderer.coordinateSystem;
    camera.updateCoordinateSystem();
  }
  const views = camera.children;
  // The shaders, started a few at a time and finished by the browser in the background…
  await breathe();
  const list = within(() => kinds(group));
  const batch = { list: [], traverseVisible() {}, traverse(fn) { for (const o of this.list) fn(o); } };
  const materials = new Set();
  for (let i = 0; i < list.length; ) {
    await breathe();
    within(() => {
      renderer.setRenderTarget(target, 0, camera.activeMipmapLevel);
      do {
        batch.list = list.slice(i, (i += 4));
        for (const m of renderer.compile(batch, views[0], scene)) materials.add(m);
      } while (i < list.length && performance.now() < until);
    });
  }
  batch.list = [];
  for (const since = performance.now(); performance.now() - since < 6000; ) {
    let left = false;
    for (const m of materials) if (!ready(renderer, m)) left = true;
    if (!left) break;
    await nextTurn();
  }
  // …what's within the picture's reach is sent to the graphics card, a few things at a time (each drawn into one
  // pixel of the first view, which is then drawn over)…
  const lights = [];
  const all = [];
  within(() => {
    scene.updateMatrixWorld();
    scene.traverseVisible((o) => {
      if (o.isLight) lights.push(o);
      else if (drawable(o) && o.layers.mask !== 0) all.push(o);
    });
  });
  const things = [];
  for (let i = 0; i < all.length; i++) {
    if (!(i & 31)) await breathe(); // (how big each is has to be worked out the first time: that's a pass over every corner of it)
    const o = all[i];
    const shape = o.geometry;
    const whole = o.isInstancedMesh || o.isSkinnedMesh || o.isBatchedMesh || !shape;
    if (!whole && !shape.boundingSphere) shape.computeBoundingSphere();
    const ball = whole ? null : shape.boundingSphere;
    if (!ball || _v.copy(ball.center).applyMatrix4(o.matrixWorld).distanceTo(camera.position) - ball.radius * o.matrixWorld.getMaxScaleOnAxis() < far) things.push(o);
  }
  const full = [target.viewport.clone(), target.scissor.clone(), target.scissorTest];
  try {
    target.viewport.set(0, 0, 1, 1);
    target.scissor.set(0, 0, 1, 1);
    target.scissorTest = true;
    for (let i = 0; i < things.length; ) {
      await breathe();
      within(() => {
        renderer.setRenderTarget(target, 0, camera.activeMipmapLevel);
        do {
          const some = [];
          for (let cost = 0; i < things.length && cost < LOT; ) cost += weigh(some[some.push(things[i++]) - 1]);
          draw(renderer, scene, lights, some, views[0]);
        } while (i < things.length && performance.now() < until);
      });
    }
  } catch (e) {
    console.warn('[backstage]', e); // (an extra: the views below send whatever's left)
  } finally {
    target.viewport.copy(full[0]);
    target.scissor.copy(full[1]);
    target.scissorTest = full[2];
  }
  // …then the views. (As CubeCamera.update takes them; the mipmaps are made with the last.)
  const texture = target.texture;
  const mipmaps = texture.generateMipmaps;
  for (let face = 0; face < 6; face++) {
    await breathe();
    within(() => {
      const xr = renderer.xr.enabled;
      renderer.xr.enabled = false;
      texture.generateMipmaps = face === 5 && mipmaps;
      try {
        renderer.setRenderTarget(target, face, camera.activeMipmapLevel);
        renderer.render(scene, views[face]);
      } finally {
        texture.generateMipmaps = mipmaps;
        renderer.xr.enabled = xr;
      }
    });
  }
  texture.needsPMREMUpdate = true;
  return target;
}

// ------------------------------------------------------------------ the game's side of it

const REVEAL = 16; // ms a frame for letting a new floor through, behind the elevator's doors
const STILL = 1; // s you've to have stood still before anything's built behind your back
const KEYS = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];
const _port = new THREE.Vector4();
const _cut = new THREE.Vector4();

export class Backstage {
  constructor(game) {
    this.game = game;
    this.stats = stats;
    this.off = false;
    this._held = 0; // the picture's left as it is until then, at the latest
    this._still = 0;
    this._since = 0;
    this._began = false;
    this._met = new WeakSet(); // worlds you've arrived in before
    this._arrival = null;
    live = true;
    rush = !!game.curtain;
  }

  /** True while the picture's to be left as it is (Game.update doesn't draw). */
  get hold() {
    return performance.now() < this._held;
  }

  /** Per frame, just before the picture's drawn. */
  update(dt) {
    if (this.off) return;
    try {
      const g = this.game;
      const ex = g.explore;
      const w = g.players[g.localSide]?.walk;
      const moving =
        (ex.stick && (ex.stick.x || ex.stick.y)) || KEYS.some((k) => ex.keys?.has(k)) || (w && w.speed > 0.05) || performance.now() - (ex._lastLook ?? -1e9) < 350;
      this._still = moving ? 0 : this._still + dt;
      // (Behind the start screen's card there's no picture to keep moving: what's wanted is built as fast as it can be.)
      rush = !!g.curtain || (!!ex.elevator?._busy && ex.cinematic !== ex.elevator);
      this._begin(dt);
      this._reveal();
      const ms = this._turn();
      if (ms > 0) turn(ms);
    } catch (e) {
      this._fail(e);
    }
  }

  /**
   * Something here went wrong. It's all an extra, so it's given up for good: whatever's being built goes
   * straight on, as it did before any of this, and a floor that's kept back is let through.
   */
  _fail(e) {
    console.warn('[backstage] off', e);
    this.off = true;
    this._held = 0;
    live = false;
    for (const go of waiting.splice(0)) go();
    const a = this._arrival;
    this._arrival = null;
    if (a) {
      for (const { o, mask } of a.held.splice(0)) o.layers.mask = mask;
      a.done?.();
    }
  }

  /** How long the waiting jobs may have this frame (0: this isn't a moment for it). */
  _turn() {
    const g = this.game;
    const ex = g.explore;
    const lift = ex.elevator;
    if (g.curtain) return 50; // the start screen's card is up, and nothing's drawn under it
    if (rush || g.warmup.hurry) return 30; // a menu or a card is over the game
    if (lift && ex.cinematic === lift) {
      if (lift._shake > 0 && lift.doorT < 0.02) return 20; // shut in the car, on the way: there's the wall to look at
      return lift._choices ? 10 : 0; // choosing a floor, nothing moves; walking in and out, the camera does
    }
    if (ex.cinematic) return ex.cinematic.ride || ex.cinematic.play ? 0 : 8; // (in a chair, or held where you are: not on a scooter, or in a game)
    if (!ex.active) return 0; // playing
    return this._still > STILL ? 8 : 0; // on foot: only once you've stood still a moment
  }

  /** Starts on the other floors once the office is in and you've had a moment in it. */
  _begin(dt) {
    if (this._began || this.off) return;
    const g = this.game;
    if (g.loading && !g.loading.done) return;
    if (!(g.warmup.hurry || g.explore.active)) return;
    if (rush || this._arrival) return void (this._since = 0); // (one floor at a time: the one that's wanted now first)
    // Having begun somewhere out on the street, the place you chose is all there is until you come back to the
    // building: at the far end of the waterfront its other floors are megabytes for somewhere you may never go.
    if (!this._nearBuilding()) return void (this._since = 0);
    if ((this._since += dt) < 1.5) return;
    this._began = true;
    // (Asked to save data: they're fetched and built when you call the elevator, as before.)
    if (typeof navigator !== 'undefined' && navigator.connection?.saveData) return;
    const ex = g.explore;
    // (Having begun on the street, the street's there already. The office is the big one: it's only fetched here,
    // to wait in the browser's cache, and put together when the elevator first takes you up: `_office`.)
    if (!g.officeIn) g.prefetchOffice?.();
    // The roof first: it's where the elevator offers to take you, and the smaller job.
    Promise.resolve()
      .then(() => ex.rooftop?.ready())
      .then(() => ex.lobby?.ready())
      .catch((e) => console.warn('[backstage]', e));
  }

  /** In the building, or on the street within a short walk of its elevator. */
  _nearBuilding() {
    const g = this.game;
    const ex = g.explore;
    if (g.officeIn || ex.world !== 'lobby') return true;
    const w = g.players[g.localSide]?.walk;
    const lift = ex.elevator?.spot('lobby');
    return !w || !lift || Math.hypot(w.pos.x - lift.x, w.pos.z - lift.z) < NEAR;
  }

  /**
   * The elevator has just swapped floors behind its doors. Resolves when what's out there is ready
   * to be looked at (straight away on a floor you've been to).
   */
  async arrive(to) {
    const g = this.game;
    const ex = g.explore;
    if (to === 'office') return this._office();
    const world = { lobby: ex.lobby, roof: ex.rooftop }[to];
    if (this.off || g.warmup.off || !world?.group || this._met.has(world)) return;
    this._met.add(world);
    try {
      await this._arrive(world, to);
    } catch (e) {
      this._fail(e); // (the ride mustn't wait on it, or fail with it)
    }
  }

  /**
   * The elevator's on its way up to an office that isn't in yet (you began on the street, so only the street was
   * loaded). It's fetched and put up now, behind the car's shut doors, which don't open until it's there; how far
   * along it is shows meanwhile. On every ride after that, and wherever you began in the office, there's nothing to do.
   */
  async _office() {
    const g = this.game;
    if (g.officeIn || this._officeAsked) return;
    this._officeAsked = true;
    const since = performance.now();
    const timer = setInterval(() => performance.now() - since > 1200 && g.hud.message('', `Setting up the office… ${Math.round(g.loading.officeFraction * 100)}%`, 1), 200);
    try {
      await g.loading.office();
    } catch (e) {
      console.warn('[backstage]', e); // (the doors open on whatever is there)
    } finally {
      clearInterval(timer);
      g.hud.message('');
      this.officeTook = performance.now() - since; // (for the checks)
    }
  }

  async _arrive(world, to) {
    const g = this.game;
    // Everything out there is kept back for now (on no layer the camera sees: its `visible` is the world's own business).
    const held = [];
    world.group.traverse((o) => {
      if (!drawable(o)) return;
      held.push({ o, mask: o.layers.mask });
      o.layers.mask = 0;
    });
    const arrival = (this._arrival = { to, held, total: held.length, t0: performance.now(), phase: 'shaders', done: null, lights: null, pictureHeld: 0, shaders: 0, used: 0, batches: 0 });
    // What's still showing (the car, you) needs its shaders again for this floor's lights. They're started a few
    // at a time, and the picture's left as it is until the browser has them built, rather than stopped for them.
    this._held = performance.now() + 2500;
    try {
      g._fitQuality?.(true); // (first: which lights cast shadows here, and whether its glass is seen through, are part of a shader)
      const lights = this._lights(arrival);
      const showing = kinds(g.scene);
      const batch = { list: [], traverseVisible() {}, traverse(fn) { for (const o of this.list) fn(o); } };
      const materials = new Set();
      for (let i = 0; i < showing.length && this.hold; ) {
        only(g.scene, lights, () => {
          do {
            batch.list = showing.slice(i, (i += 2));
            for (const m of g.renderer.compile(batch, g.camera, g.scene)) materials.add(m);
          } while (i < showing.length && performance.now() < until);
        });
        await nextTurn();
      }
      while (this.hold && [...materials].some((m) => !ready(g.renderer, m))) await nextTurn();
    } catch (e) {
      console.warn('[backstage]', e);
    }
    this._held = 0;
    arrival.pictureHeld = performance.now() - arrival.t0;
    // The rest, built in the background…
    await g.warmup.settled(9000);
    if (this._arrival !== arrival) return; // (let go already: it took too long, or you were called away)
    if (held.some(({ o }) => o.visible && [].concat(o.material).some((m) => m?.transmission > 0))) await this._behindGlass(world, arrival);
    arrival.shaders = performance.now() - arrival.t0;
    if (this._arrival !== arrival) return;
    // …and let through.
    arrival.phase = 'reveal';
    await new Promise((done) => (arrival.done = done));
  }

  _reveal() {
    const a = this._arrival;
    if (!a) return;
    const g = this.game;
    const now = performance.now();
    const gone = g.explore.world !== a.to;
    const late = now - a.t0 > 20000;
    const card = g.warmup.hurry || g.curtain; // (nothing to keep moving: it may take as long over a frame as it likes)
    if (a.phase !== 'reveal' && !gone && !late) {
      if (card) g.warmup.update(50);
      return;
    }
    if (gone || late) {
      for (const { o, mask } of a.held.splice(0)) o.layers.mask = mask;
    } else {
      // All of them, however far off (the camera sees two kilometres, and the doors open on most of the street at
      // once): a few at a time, until this frame's had as much as it can take without showing it.
      do {
        const some = [];
        for (let cost = 0; a.held.length && cost < LOT; ) {
          const { o, mask } = a.held.pop();
          o.layers.mask = mask;
          if (o.visible) cost += weigh(some[some.push(o) - 1]);
        }
        a.used += some.length;
        a.batches++;
        if (some.length) this._firstUse(some, a);
      } while (a.held.length && this._arrival === a && performance.now() - now < (card ? 150 : REVEAL));
    }
    if (this._arrival === a && !a.held.length) {
      this._arrival = null;
      a.took = now - a.t0;
      this.last = a; // (for the checks)
      a.done?.();
    }
  }

  /**
   * Where there's glass that's seen through (a desktop's picture), what's behind it is drawn a second time, into
   * a picture of its own for the glass to bend, and that takes a second set of shaders: built in the background
   * here. Without them they're built the moment a pane first comes into view: as the doors open.
   */
  async _behindGlass(world, a) {
    const g = this.game;
    const r = g.renderer;
    const lights = this._lights(a);
    const plain = (this._plain ??= new THREE.WebGLRenderTarget(1, 1)); // (any picture that isn't the screen has them made the same way)
    const list = kinds(world.group, true).filter((o) => !o.material.transparent && !(o.material.transmission > 0));
    const batch = { list: [], traverseVisible() {}, traverse(fn) { for (const o of this.list) fn(o); } };
    const materials = new Set();
    const t0 = performance.now();
    for (let i = 0; i < list.length && this._arrival === a; ) {
      const was = r.getRenderTarget();
      r.setRenderTarget(plain);
      try {
        only(g.scene, lights, () => {
          do {
            batch.list = list.slice(i, (i += 4));
            for (const m of r.compile(batch, g.camera, g.scene)) materials.add(m);
          } while (i < list.length && performance.now() < until);
        });
      } finally {
        r.setRenderTarget(was);
      }
      await nextTurn();
    }
    while (this._arrival === a && performance.now() - t0 < 6000 && [...materials].some((m) => !ready(r, m))) await nextTurn();
    a.glass = list.length;
  }

  /** The lights that are on, on the floor that's showing (found once an arrival). */
  _lights(a) {
    if (!a.lights) {
      a.lights = [];
      this.game.scene.traverseVisible((o) => o.isLight && a.lights.push(o));
    }
    return a.lights;
  }

  /**
   * Draws `list` once, into one pixel in the corner of the picture (which the frame then draws over): their
   * shapes and pictures go to the graphics card now, a few at a time, not all at once when the doors open.
   */
  _firstUse(list, a) {
    const g = this.game;
    const r = g.renderer;
    r.getViewport(_port);
    r.getScissor(_cut);
    const cutting = r.getScissorTest();
    try {
      r.setViewport(0, 0, 1, 1);
      r.setScissor(0, 0, 1, 1);
      r.setScissorTest(true);
      draw(r, g.scene, this._lights(a), list, g.camera);
    } catch (e) {
      this._fail(e); // (without it things are sent as they're first seen, as before)
    } finally {
      r.setViewport(_port);
      r.setScissor(_cut);
      r.setScissorTest(cutting);
    }
  }
}
