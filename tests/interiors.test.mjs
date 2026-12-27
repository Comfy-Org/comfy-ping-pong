// node --test tests/interiors.test.mjs
//
// The public interiors (src/cities/shared/interiors), without a browser: what a city may list, the
// fetching and letting go on CityChunks, going in and out against a stand-in for Explore and for a
// street of either city's shape, round walls as boxes, rooms on more than one storey, and Norfolk's
// two rooms (Chrysler Hall's foyer and Scope Arena's concourse) as plans. tests/interiors-test.mjs
// walks the real thing.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Box3, BoxGeometry, Group, Mesh, Vector3 } from 'three';
import { standard } from '../src/world/Materials.js';
import { defineInterior, defineInteriors, distanceTo, away, PUBLIC_KINDS, LOAD_WITHIN, UNLOAD_BEYOND, LINGER } from '../src/cities/shared/interiors/define.js';
import { Streamed } from '../src/cities/shared/interiors/Streamed.js';
import { Interiors } from '../src/cities/shared/interiors/Interiors.js';
import { openInteriors } from '../src/cities/shared/interiors/open.js';
import { plainRoom, Fitout, FLOOR_FINISH } from '../src/cities/shared/interiors/kit.js';
import { rows, band, turned, near, inside, within, square, fence } from '../src/cities/shared/interiors/shapes.js';
import { storeys, flight } from '../src/cities/shared/interiors/storeys.js';
import * as finish from '../src/cities/shared/interiors/materials.js';
import * as norfolk from '../src/cities/norfolk/materials.js';
import { hallLobbyPlan, FLOOR, GALLERY, STEP_ON, RAIL } from '../src/cities/norfolk/interiors/hallLobbyPlan.js';
import { buildHallLobby } from '../src/cities/norfolk/interiors/HallLobby.js';
import * as ARENA from '../src/cities/norfolk/interiors/arenaConcoursePlan.js';
import { buildArenaConcourse } from '../src/cities/norfolk/interiors/ArenaConcourse.js';

// ------------------------------------------------------------------ stand-ins

const frames = () => new Promise((r) => setImmediate(r));
const quiet = async (fn) => {
  const error = console.error;
  const said = [];
  console.error = (...a) => said.push(a);
  try {
    await fn();
  } finally {
    console.error = error;
  }
  return said;
};

/** A room 8 m by 6 m whose door is on its west side at (20, 3), reached from (18, 3) on the street. */
function room(more = {}) {
  const made = { fetched: 0, built: 0, freed: 0, geometry: 0, entered: 0, left: 0, updates: 0, results: [] };
  const surface = standard({ color: '#8899aa', roughness: 0.7 });
  let disposed = false;
  surface.addEventListener('dispose', () => (disposed = true));
  const spec = {
    id: 'room',
    name: 'The Room',
    kind: 'lobby',
    portals: [{ id: 'front', at: { x: 18, z: 3, yaw: Math.PI / 2 }, inside: { x: 21, z: 3 }, arrive: { x: 23.5, z: 3 } }],
    load: async () => {
      made.fetched++;
      return {
        build() {
          made.built++;
          const geometry = new BoxGeometry(8, 0.1, 6);
          geometry.addEventListener('dispose', () => made.geometry++);
          const group = new Group();
          group.add(new Mesh(geometry, surface));
          const result = {
            group,
            floor: 1.2,
            rects: [{ minX: 20.3, maxX: 27.7, minZ: 0.3, maxZ: 5.7 }],
            colliders: [{ minX: 24, maxX: 25, minZ: 2, maxZ: 4, name: 'bench' }],
            camRects: [{ minX: 20, maxX: 28, minZ: 0, maxZ: 6, top: 3 }],
            camBlocks: [],
            surfaceAt: () => 'carpet',
            spots: [{ id: 'bell', label: 'Ring the bell', x: 26, z: 3, r: 1, act() {} }],
            update: (...given) => ((made.given = given), made.updates++),
            enter: (...given) => ((made.enteredWith = given), made.entered++),
            leave: () => made.left++,
            dispose: () => made.freed++,
          };
          made.results.push(result);
          return result;
        },
      };
    },
    build: (module) => module.build(),
    ...more,
  };
  return { spec, made, surface, sharedDisposed: () => disposed };
}

/**
 * A game, an Explore and a street, as far as the interiors ask anything of them. `sf`: the street
 * hands Explore a longer list than its own (the elevator's spot on the end) and has seats, as
 * world/Lobby.js does; without, it's cities/norfolk/Ground.js's shape.
 */
function world({ sf = false } = {}) {
  const handlers = new Map();
  const events = [];
  const flat = () => 0;
  const me = { walk: { pos: { x: 0, y: 0, z: 0 }, yaw: 0, speed: 1.4, _body: 1 }, groundAt: flat };
  const game = {
    players: [me],
    localSide: 0,
    on: (name, fn) => handlers.set(name, [...(handlers.get(name) ?? []), fn]),
    emit: (name, data) => {
      events.push([name, data]);
      for (const fn of handlers.get(name) ?? []) fn(data);
    },
    hud: { said: [], message(...a) { this.said.push(a); }, setPrompt() {} },
    warmup: { scans: 0, rescan() { this.scans++; } },
  };
  const street = {
    group: new Group(),
    spots: [{ id: 'bench', label: 'Sit', x: 1, z: 1, r: 1 }],
    active: true,
    groundAt: flat,
    colliders: [{ minX: 20, maxX: 28, minZ: 0, maxZ: 6, name: 'wall' }],
    rects: [{ minX: -500, maxX: 500, minZ: -500, maxZ: 500 }],
    camRects: [{ minX: -500, maxX: 500, minZ: -500, maxZ: 500, top: 160 }],
    camBlocks: [],
    seats: sf ? { name: 'the street’s seats' } : null,
  };
  const zoneAt = () => ({ id: 'street', name: 'The Street' });
  const surfaceAt = () => 'concrete';
  const explore = {
    game,
    lobby: street,
    world: 'lobby',
    colliders: street.colliders,
    rects: street.rects,
    camRects: street.camRects,
    camBlocks: street.camBlocks,
    spots: sf ? [...street.spots, { id: 'elevator', label: 'Call the elevator', x: 5, z: 5, r: 1 }] : [...street.spots],
    seats: street.seats,
    zoneAt,
    surfaceAt,
    cinematic: null,
    yaw: 0,
    pitch: 0.32,
    dist: 3.2,
    _vel: new Vector3(1, 0, 0),
    _camPos: new Vector3(),
    _camLook: new Vector3(),
    _updateCamera() {},
  };
  /** A frame: the game's tick, then whatever's holding the walker (world/Explore.js: update). */
  const tick = (dt = 1 / 30) => {
    game.emit('tick', dt);
    explore.cinematic?.update(dt);
  };
  /** Frames until a promise settles. */
  const until = async (promise) => {
    let done = false;
    let value;
    let error;
    promise.then((v) => ((done = true), (value = v)), (e) => ((done = true), (error = e)));
    for (let i = 0; i < 900 && !done; i++) {
      tick();
      await frames();
    }
    assert.ok(done, 'it never finished');
    if (error) throw error;
    return value;
  };
  const fade = { level: 0, most: 0, set(l) { this.level = Math.min(1, Math.max(0, l)); this.most = Math.max(this.most, this.level); }, dispose() {} };
  const walkTo = (x, z) => Object.assign(me.walk.pos, { x, z });
  return { game, explore, street, me, events, tick, until, fade, walkTo, flat, zoneAt, surfaceAt };
}

const meshes = (group) => {
  const out = [];
  group.traverse((o) => o.isMesh && out.push(o));
  return out;
};

// ------------------------------------------------------------------ what a city may list

test('an interior is filled in: its bounds are its doors’, you arrive at the door unless it says, and the distances are the usual', () => {
  const d = defineInterior({ id: 'a', kind: 'atrium', portals: [{ at: { x: 1, z: 2, yaw: 0.5 }, inside: { x: 4, z: 2 } }], load() {}, build() {} });
  assert.equal(d.name, 'a');
  assert.deepEqual(d.zone, { id: 'a', name: 'a' });
  const [p] = d.portals;
  assert.equal(p.id, 'door-1');
  assert.equal(p.inside.yaw, 0.5);
  assert.equal(p.arrive, p.inside);
  assert.equal(p.label, 'Enter a');
  assert.equal(p.marker, true);
  assert.deepEqual(d.bounds, { minX: 1, maxX: 4, minZ: 2, maxZ: 2 });
  assert.deepEqual([d.loadWithin, d.unloadBeyond, d.linger], [LOAD_WITHIN, UNLOAD_BEYOND, LINGER]);
  assert.ok(Object.isFrozen(d) && Object.isFrozen(d.portals) && Object.isFrozen(p));
  assert.equal(defineInterior(d), d);
  assert.equal(distanceTo(d.bounds, { x: 1, z: 2 }), 0);
  assert.equal(distanceTo(d.bounds, { x: 8, z: 5 }), 5);
});

test('how far off an interior is, is how far its nearest door is: not a box round all of them', () => {
  // A round building with a door on each of four sides, fifty metres from its middle.
  const portals = [[50, 0], [0, 50], [-50, 0], [0, -50]].map(([x, z], i) => ({ id: `d${i}`, at: { x: x * 1.04, z: z * 1.04 }, inside: { x: x * 0.9, z: z * 0.9 } }));
  const d = defineInterior({ id: 'ring', kind: 'concourse', portals, load() {}, build() {} });
  assert.equal(d.doors.length, 4);
  assert.deepEqual(d.doors[0], { minX: 45, maxX: 52, minZ: 0, maxZ: 0 });
  assert.equal(away(d, { x: 60, z: 0 }), 8);
  assert.equal(away(d, { x: 48, z: 3 }), 3);
  // In the middle of it, and outside it between two doors: inside the box round them all, and a long way from any.
  assert.equal(distanceTo(d.bounds, { x: 0, z: 0 }), 0);
  assert.equal(away(d, { x: 0, z: 0 }), 45);
  assert.equal(distanceTo(d.bounds, { x: 40, z: 40 }), 0);
  assert.ok(away(d, { x: 40, z: 40 }) > 40);
  assert.ok(Object.isFrozen(d.doors) && Object.isFrozen(d.doors[0]));
  // One that gives a box of its own is measured from that.
  const boxed = defineInterior({ id: 'boxed', kind: 'hall', portals, bounds: { minX: -5, maxX: 5, minZ: -5, maxZ: 5 }, load() {}, build() {} });
  assert.deepEqual(boxed.doors, [{ minX: -5, maxX: 5, minZ: -5, maxZ: 5 }]);
  assert.equal(away(boxed, { x: 0, z: 0 }), 0);
  assert.equal(away(boxed, { x: 50, z: 0 }), 45);
});

test('only public rooms are taken: a lobby, a concourse, an atrium, a foyer, an arcade, a hall', () => {
  const spec = (kind) => ({ id: 'a', kind, portals: [{ at: { x: 0, z: 0 }, inside: { x: 1, z: 0 } }], load() {}, build() {} });
  for (const kind of PUBLIC_KINDS) assert.equal(defineInterior(spec(kind)).kind, kind);
  for (const kind of ['office', 'backstage', 'back office', 'green room', 'apartment', 'room', '', undefined]) {
    assert.throws(() => defineInterior(spec(kind)), /isn't a public room/, `${kind}`);
  }
  assert.ok(!PUBLIC_KINDS.some((k) => /office|back|staff|private|dressing|green/.test(k)));
});

test('a list that couldn’t be run with is refused when it’s read', () => {
  const ok = { id: 'a', kind: 'lobby', portals: [{ id: 'p', at: { x: 0, z: 0 }, inside: { x: 1, z: 0 } }], load() {}, build() {} };
  assert.throws(() => defineInterior({ ...ok, id: '' }), /needs an id/);
  assert.throws(() => defineInterior({ ...ok, portals: [] }), /needs a portal/);
  assert.throws(() => defineInterior({ ...ok, portals: [{ at: { x: 0 }, inside: { x: 1, z: 0 } }] }), /needs a place/);
  assert.throws(() => defineInterior({ ...ok, portals: [ok.portals[0], ok.portals[0]] }), /two portals/);
  assert.throws(() => defineInterior({ ...ok, load: null }), /load\(\) and build\(\)/);
  assert.throws(() => defineInterior({ ...ok, loadWithin: 30, unloadBeyond: 31 }), /let go/);
  assert.throws(() => defineInteriors([ok, ok]), /Two interiors/);
  assert.equal(defineInteriors([ok, { ...ok, id: 'b' }]).length, 2);
});

// ------------------------------------------------------------------ fetched near, let go far (on CityChunks)

test('nothing is fetched until you’re near a door; then it’s fetched once, built once, and put under the street', async () => {
  const { spec, made } = room();
  const parent = new Group();
  const told = [];
  const s = new Streamed(parent, defineInterior(spec), { street: 'the street' }, (def, result) => told.push(result));
  s.update({ x: -40, z: 3 }, 0.1);
  await frames();
  assert.deepEqual([made.fetched, made.built, s.loaded], [0, 0, false]);
  assert.equal(s.distance({ x: -40, z: 3 }), 58);
  for (let i = 0; i < 5; i++) s.update({ x: 18 - LOAD_WITHIN + 1, z: 3 }, 0.1);
  await frames();
  s.update({ x: 18 - LOAD_WITHIN + 1, z: 3 }, 0.1);
  assert.deepEqual([made.fetched, made.built, s.loaded, s.loads], [1, 1, true, 1]);
  assert.equal(s.result, made.results[0]);
  assert.equal(s.result.group.parent, parent);
  assert.equal(s.result.group.visible, true);
  assert.equal(s.result.group.name, 'The Room');
  assert.deepEqual(told, [made.results[0]]);
});

test('it’s let go once you’ve been far off for a while: its geometry freed, its shared materials left alone; and built again when you’re back', async () => {
  const { spec, made, sharedDisposed } = room();
  const parent = new Group();
  const told = [];
  const s = new Streamed(parent, defineInterior(spec), {}, (def, result) => told.push(result));
  assert.equal(await s.preload(), made.results[0]);
  const away = { x: 18 - UNLOAD_BEYOND - 5, z: 3 };
  const edge = { x: 18 - UNLOAD_BEYOND + 5, z: 3 };
  // Along the edge of the distance, in and out: it stays.
  for (let i = 0; i < 100; i++) s.update(i % 20 < 10 ? away : edge, LINGER / 12);
  assert.equal(s.loaded, true);
  // Held (you're in it): it stays however far the doors are.
  for (let i = 0; i < 100; i++) s.update(away, 1, true);
  assert.equal(s.loaded, true);
  for (let i = 0; i < 3; i++) s.update(away, LINGER / 2);
  assert.deepEqual([s.loaded, s.unloads, made.geometry, made.freed, parent.children.length], [false, 1, 1, 1, 0]);
  assert.equal(sharedDisposed(), false);
  assert.equal(told.at(-1), null);
  await frames();
  assert.equal(made.fetched, 1, 'nothing more is fetched for having let go');
  s.update({ x: 17, z: 3 }, 0.1);
  await frames();
  s.update({ x: 17, z: 3 }, 0.1);
  assert.deepEqual([s.loaded, s.loads, made.fetched, made.built, parent.children.length], [true, 2, 2, 2, 1]);
  assert.notEqual(s.result, made.results[0]);
});

test('a room with doors all round its building is fetched at any one of them, and not for standing between two', async () => {
  const { spec, made } = room({
    portals: [[50, 0], [0, 50], [-50, 0], [0, -50]].map(([x, z], i) => ({ id: `d${i}`, at: { x: x * 1.04, z: z * 1.04 }, inside: { x: x * 0.9, z: z * 0.9 } })),
  });
  const s = new Streamed(new Group(), defineInterior(spec), {});
  // Inside the box round its doors, and nowhere near one: the middle, and round the back between two.
  for (const at of [{ x: 0, z: 0 }, { x: 40, z: 40 }, { x: 52 + LOAD_WITHIN + 1, z: 0 }]) {
    for (let i = 0; i < 4; i++) s.update(at, 0.1);
    await frames();
    assert.deepEqual([made.fetched, s.loaded], [0, false], JSON.stringify(at));
  }
  // Coming up to the third door.
  for (let i = 0; i < 3; i++) s.update({ x: -52 - LOAD_WITHIN + 1, z: 2 }, 0.1);
  await frames();
  s.update({ x: -60, z: 2 }, 0.1);
  assert.deepEqual([made.fetched, made.built, s.loaded], [1, 1, true]);
  // It stays as you walk round the outside to the next door (never 45 m from one), and goes when you leave them all behind.
  for (let a = Math.PI; a < Math.PI * 1.5; a += 0.02) s.update({ x: Math.cos(a) * 60, z: Math.sin(a) * 60 }, 1);
  assert.equal(s.loaded, true);
  for (let i = 0; i < 3; i++) s.update({ x: 0, z: -52 - UNLOAD_BEYOND - 1 }, LINGER / 2);
  assert.deepEqual([s.loaded, s.unloads], [false, 1]);
});

test('a fetch that fails is tried again; and one that lands after the street’s gone builds nothing', async () => {
  let fail = true;
  const { spec, made } = room();
  const load = spec.load;
  const parent = new Group();
  const s = new Streamed(parent, defineInterior({ ...spec, load: () => (fail ? Promise.reject(new Error('offline')) : load()) }));
  await assert.rejects(s.preload(), /offline/);
  assert.equal(s.loaded, false);
  fail = false;
  assert.ok(await s.preload());
  assert.equal(made.built, 1);

  let land;
  const late = new Streamed(parent, defineInterior({ ...spec, id: 'late', load: () => new Promise((r) => (land = r)) }));
  late.update({ x: 18, z: 3 }, 0.1);
  await frames();
  late.dispose();
  land(await load());
  await frames();
  assert.equal(late.loaded, false);
  assert.equal(parent.children.length, 1, 'only the first room is in the scene');
  assert.equal(made.built, 1);
});

// ------------------------------------------------------------------ going in and out

for (const sf of [false, true]) {
  const which = sf ? 'a street like San Francisco’s' : 'a street like Norfolk’s';

  test(`${which}: each door gets a spot and a mark, and nothing’s fetched from across the square`, async () => {
    const w = world({ sf });
    const { spec, made } = room();
    const before = w.explore.spots.length;
    const it = new Interiors(w.game, w.explore, w.street, [spec], { fade: w.fade });
    const spot = w.street.spots.at(-1);
    assert.equal(spot.id, 'interior:room:front');
    assert.deepEqual([spot.x, spot.z, spot.label], [18, 3, 'Enter The Room']);
    assert.equal(w.explore.spots.length, before + 1);
    assert.ok(w.explore.spots.includes(spot));
    assert.equal(it.markers.list.length, 1);
    assert.equal(it.markers.list[0].group.parent, w.street.group);
    w.walkTo(-60, 3);
    for (let i = 0; i < 10; i++) w.tick();
    await frames();
    assert.equal(made.fetched, 0);
    assert.equal(it.markers.list[0].group.visible, false, 'too far off to be drawn');
    assert.deepEqual(it.state.interiors.map((i) => [i.id, i.kind, i.loaded, i.portals]), [['room', 'lobby', false, ['front']]]);
    w.walkTo(10, 3);
    for (let i = 0; i < 3; i++) w.tick();
    assert.equal(it.markers.list[0].group.visible, true);
    await frames();
    w.tick();
    assert.deepEqual([made.fetched, it.get('room') === made.results[0], w.game.warmup.scans], [1, true, 1]);
    assert.equal(it.markers.list.length, 2, 'and the mark inside its door');
  });

  test(`${which}: F at the door goes dark, puts you in the room with its walls for Explore’s, and F inside puts everything back`, async () => {
    const w = world({ sf });
    const { spec, made } = room();
    const it = new Interiors(w.game, w.explore, w.street, [spec], { fade: w.fade });
    const was = { ...w.explore };
    const doing = [...w.explore.spots];
    w.walkTo(18.2, 3.1);
    const going = it.enter('room', 'front');
    w.tick();
    assert.ok(w.explore.cinematic?.interior, 'you’re held while the picture goes dark');
    assert.equal(it.busy, true);
    assert.equal(await it.enter('room'), false, 'a second press does nothing');
    assert.equal(await w.until(going), true);

    const result = made.results[0];
    assert.equal(w.fade.most, 1);
    assert.equal(w.fade.level, 0);
    assert.equal(w.explore.cinematic, null);
    assert.equal(it.current.def.id, 'room');
    assert.equal(w.explore.rects, result.rects);
    assert.equal(w.explore.colliders, result.colliders);
    assert.equal(w.explore.camRects, result.camRects);
    assert.equal(w.explore.camBlocks, result.camBlocks);
    assert.equal(w.explore.seats, null);
    assert.deepEqual(w.explore.spots.map((s) => s.id), ['leave:room:front', 'bell']);
    assert.equal(w.explore.spots, was.spots, 'on the list Explore had: whoever adds to each new list (bocce’s courts) has nothing to add');
    assert.deepEqual([w.explore.spots[0].x, w.explore.spots[0].z, w.explore.spots[0].label], [21, 3, 'Step outside']);
    assert.deepEqual(w.explore.zoneAt(0, 0), { id: 'room', name: 'The Room' });
    assert.equal(w.explore.surfaceAt(0, 0), 'carpet');
    assert.equal(w.me.groundAt(23, 3), 1.2);
    assert.deepEqual([w.me.walk.pos.x, w.me.walk.pos.z, w.me.walk.yaw, w.me.walk.speed, w.me.walk._ground], [23.5, 3, Math.PI / 2, 0, 1.2]);
    assert.equal(w.explore._vel.length(), 0);
    assert.ok(w.explore._camPos.x < 23.5 && Math.abs(w.explore._camPos.z - 3) < 1e-9, 'the camera is behind you');
    assert.ok(Math.abs(w.explore._camLook.y - (1.45 + 1.2)) < 1e-9);
    assert.equal(made.entered, 1);
    assert.deepEqual([made.enteredWith[0], made.enteredWith[1]], [it, w.me.walk.pos], 'the room is told who let you in, and where you stand');
    assert.deepEqual(w.events.filter(([n]) => n.startsWith('interior')), [['interiorEnter', { id: 'room', portal: 'front' }]]);
    assert.equal(it.state.inside, 'room');
    // The mark outside is put away while you're in, and the one inside the door shows.
    w.tick();
    assert.deepEqual(it.markers.list.map((m) => [m.when, m.group.visible]), [['out', false], ['in', true]]);
    assert.ok(made.updates > 0);
    assert.deepEqual([typeof made.given[0], made.given[1], made.given[2]], ['number', it, w.me.walk.pos], 'and each frame, where you are');

    // Out again, by the spot inside the door.
    w.walkTo(21.2, 3);
    w.explore.spots[0].act();
    for (let i = 0; i < 900 && (it.busy || it.current); i++) {
      w.tick();
      await frames();
    }
    assert.equal(it.current, null);
    for (const k of ['colliders', 'rects', 'camRects', 'camBlocks', 'spots', 'seats', 'zoneAt', 'surfaceAt']) assert.equal(w.explore[k], was[k], k);
    assert.deepEqual(w.explore.spots, doing);
    assert.equal(w.me.groundAt, w.flat);
    assert.deepEqual([w.me.walk.pos.x, w.me.walk.pos.z], [18, 3]);
    assert.ok(Math.abs(w.me.walk.yaw - (Math.PI / 2 + Math.PI)) < 1e-9, 'facing away from the door');
    assert.equal(w.explore.cinematic, null);
    assert.equal(w.fade.level, 0);
    assert.equal(made.left, 1);
    assert.deepEqual(w.events.filter(([n]) => n.startsWith('interior')).at(-1), ['interiorLeave', { id: 'room', portal: 'front' }]);
    w.tick();
    assert.deepEqual(it.markers.list.map((m) => [m.when, m.group.visible]), [['out', true], ['in', false]]);
  });
}

test('the room stays while you’re in it, goes when you’ve left and walked off, and is built again for the next visit', async () => {
  const w = world();
  // A room far longer than the distance it's let go at: deep inside, you're a long way from its door.
  const { spec, made } = room({ unloadBeyond: 20, linger: 0.5 });
  const it = new Interiors(w.game, w.explore, w.street, [spec], { fade: w.fade });
  w.walkTo(18, 3);
  assert.equal(await w.until(it.enter('room')), true);
  made.results[0].rects[0].maxX = 400;
  w.walkTo(300, 3);
  for (let i = 0; i < 120; i++) w.tick(0.1);
  assert.deepEqual([it.state.inside, it.get('room') === made.results[0]], ['room', true]);
  w.walkTo(22, 3);
  assert.equal(await w.until(it.leave()), true);
  w.walkTo(-30, 3);
  for (let i = 0; i < 30; i++) w.tick(0.1);
  assert.deepEqual([it.get('room'), made.geometry, made.freed, it.state.interiors[0].unloads], [null, 1, 1, 1]);
  assert.equal(it.markers.list.length, 1, 'the mark inside went with it');
  assert.equal(w.street.group.children.includes(made.results[0].group), false);
  w.walkTo(18, 3);
  assert.equal(await w.until(it.enter('room')), true);
  assert.deepEqual([made.built, it.state.interiors[0].loads, it.current.result === made.results[1]], [2, 2, true]);
});

test('in a room with a landing over its door, Explore walks by the landing’s lists once you’re up the stair, and F at the door underneath does nothing from up there', async () => {
  const w = world();
  // The usual room (x 20 to 28, z 0 to 6, its door on the west at z 3), with a stair along its south wall climbing west from (26, 5) to a landing over the door.
  const steps = flight({ x: 26, z: 5, yaw: -Math.PI / 2, width: 1.4, steps: 12, run: 0.3, rise: 0.15, base: 1.2 });
  let up;
  const { spec } = room({
    load: async () => ({
      build() {
        up = storeys({
          levels: {
            ground: {
              rects: [{ minX: 20.3, maxX: 27.7, minZ: 0.3, maxZ: 5.7 }],
              colliders: [{ minX: 22.4, maxX: 25, minZ: 4.3, maxZ: 5.7, name: 'stairs' }],
              camRects: [{ minX: 20, maxX: 28, minZ: 0, maxZ: 6, top: 2.6 }],
              groundAt: (x, z) => (x > 25 ? steps.heightAt(steps.along(x, z) ?? -1) : 1.2),
            },
            landing: {
              rects: [{ minX: 22.2, maxX: 26.3, minZ: 4.6, maxZ: 5.4 }, { minX: 20.3, maxX: 22.6, minZ: 0.3, maxZ: 5.7 }],
              camRects: [{ minX: 20, maxX: 28, minZ: 0, maxZ: 6, top: 7 }],
              groundAt: (x, z) => (x < 22.4 ? steps.top : steps.heightAt(steps.along(x, z) ?? -1)),
            },
          },
          stairs: [{ lower: 'ground', upper: 'landing', along: steps.along, at: 0.4 }],
        });
        return { group: new Group(), floor: 1.2, ...up.room() };
      },
    }),
  });
  const it = new Interiors(w.game, w.explore, w.street, [spec], { fade: w.fade });
  w.walkTo(18, 3);
  assert.equal(await w.until(it.enter('room')), true);
  const lists = { rects: w.explore.rects, colliders: w.explore.colliders, camRects: w.explore.camRects, camBlocks: w.explore.camBlocks };
  const same = () => assert.ok(Object.entries(lists).every(([k, list]) => w.explore[k] === list), 'Explore still holds the arrays it was given');
  const [out] = w.explore.spots;
  assert.ok(out.id === 'leave:room:front' && out.r > 1, 'F at the door takes you out');
  assert.deepEqual([up.level, w.explore.rects.length, w.explore.colliders.length, w.me.groundAt(21, 3)], ['ground', 1, 1, 1.2]);

  // To the foot of the stair, and a step up it: still downstairs. Another: upstairs.
  for (const [x, level] of [[26.3, 'ground'], [25.8, 'ground'], [25.4, 'landing'], [23, 'landing']]) {
    w.walkTo(x, 5);
    w.tick();
    assert.equal(up.level, level, `at x ${x}`);
  }
  same();
  assert.deepEqual([w.explore.rects.length, w.explore.colliders.length, w.explore.camRects[0].top], [2, 0, 7]);
  assert.ok(Math.abs(w.me.groundAt(23, 5) - (1.2 + 0.15 * 11)) < 1e-9, 'ten treads up, and the eleventh');
  // Onto the landing, right over the door: you're still in the room, as high as the landing, and the door isn't at hand.
  w.walkTo(21, 3);
  w.tick();
  assert.deepEqual([it.state.inside, up.level, w.me.groundAt(21, 3), out.r], ['room', 'landing', 3, 0]);
  assert.equal(w.explore.spots.includes(out), true, 'it’s still on the list, for when you’re down again');

  // Down again: the door's the door.
  for (const x of [23, 25.4, 25.8]) {
    w.walkTo(x, 5);
    w.tick();
  }
  assert.deepEqual([up.level, out.r > 1, w.explore.rects.length, w.explore.colliders.length], ['ground', true, 1, 1]);
  same();

  // Taken out from upstairs (a cut to somewhere else): next time in, it's by the door, downstairs.
  w.walkTo(25.4, 5);
  w.tick();
  assert.equal(up.level, 'landing');
  w.walkTo(-40, 3);
  w.tick();
  assert.deepEqual([it.state.inside, up.level, w.explore.rects === w.street.rects], [null, 'ground', true]);
  w.walkTo(18, 3);
  assert.equal(await w.until(it.enter('room')), true);
  assert.deepEqual([up.level, w.explore.rects.length, w.explore.spots[0].r > 1], ['ground', 1, true]);
});

test('if the street’s taken down while you’re inside, only what’s the interior’s is undone', async () => {
  const w = world();
  const { spec, made } = room();
  const it = new Interiors(w.game, w.explore, w.street, [spec], { fade: w.fade });
  w.walkTo(18, 3);
  const list = w.explore.spots;
  const doing = [...list];
  await w.until(it.enter('room'));
  // The street's own leave(): Explore gets the office's lists back, and the street isn't the world any more.
  const office = { colliders: ['office'], rects: ['office'], camRects: ['office'], camBlocks: ['office'], spots: ['office'], seats: 'office' };
  Object.assign(w.explore, office, { world: 'office', zoneAt: null, surfaceAt: null });
  w.street.active = false;
  w.tick();
  assert.equal(it.current, null);
  assert.equal(w.me.groundAt(1, 1), 0);
  assert.notEqual(w.me.groundAt, made.results[0].groundAt);
  for (const k of Object.keys(office)) assert.equal(w.explore[k], office[k], k);
  assert.deepEqual(list, doing, 'the list it had borrowed is as it was');
  assert.equal(made.left, 1);
  assert.deepEqual(w.events.filter(([n]) => n.startsWith('interior')).at(-1), ['interiorLeave', { id: 'room', portal: null }]);
  assert.equal(await it.enter('room'), false, 'and there’s no going in from the office');
});

test('if the street’s taken down as you go through the door, you just don’t go through: nothing’s said, nothing’s left dark', async () => {
  const w = world();
  const { spec } = room();
  const it = new Interiors(w.game, w.explore, w.street, [spec], { fade: w.fade });
  w.walkTo(18, 3);
  const going = it.enter('room');
  for (let i = 0; i < 3; i++) w.tick();
  assert.ok(w.fade.level > 0 && w.explore.cinematic?.interior);
  w.street.active = false;
  w.explore.world = 'office';
  let went;
  const said = await quiet(async () => (went = await w.until(going)));
  assert.equal(went, false);
  assert.deepEqual([said.length, w.game.hud.said.length, w.fade.level, w.explore.cinematic, it.busy, it.current], [0, 0, 0, null, false, null]);
  assert.deepEqual([w.me.walk.pos.x, w.explore.rects === w.street.rects, w.me.groundAt === w.flat], [18, true, true]);
});

test('a room that comes with no floor to keep to is refused before anything of Explore’s is touched', async () => {
  const w = world();
  const it = new Interiors(w.game, w.explore, w.street, [{ id: 'void', kind: 'hall', portals: [{ at: { x: 18, z: 3 }, inside: { x: 21, z: 3 } }], load: async () => ({}), build: () => ({ group: new Group() }) }], { fade: w.fade });
  const was = { ...w.explore };
  const doing = [...w.explore.spots];
  w.walkTo(18, 3);
  let went;
  const said = await quiet(async () => (went = await w.until(it.enter('void'))));
  assert.equal(went, false);
  assert.match(String(said[0]?.[1]), /no rects/);
  for (const k of ['colliders', 'rects', 'camRects', 'camBlocks', 'spots', 'seats', 'zoneAt', 'surfaceAt', 'cinematic']) assert.equal(w.explore[k], was[k], k);
  assert.deepEqual(w.explore.spots, doing);
  assert.deepEqual([w.me.walk.pos.x, w.me.groundAt === w.flat, w.fade.level, it.current], [18, true, 0, null]);
});

test('put somewhere else while you’re inside (a cut, a fixed view), you’re on the street again', async () => {
  const w = world();
  const { spec } = room();
  const it = new Interiors(w.game, w.explore, w.street, [spec], { fade: w.fade });
  w.walkTo(18, 3);
  await w.until(it.enter('room'));
  w.walkTo(21, 3);
  w.tick();
  assert.equal(it.state.inside, 'room', 'at the door is still inside');
  w.walkTo(-80, 60);
  w.tick();
  assert.equal(it.current, null);
  assert.equal(w.explore.rects, w.street.rects);
  assert.equal(w.me.groundAt, w.flat);
  assert.deepEqual([w.me.walk.pos.x, w.me.walk.pos.z], [-80, 60], 'and left where you were put');
});

test('no going in while something else has hold of you, or to a room there isn’t; a build that fails says so and leaves you outside', async () => {
  const w = world();
  const { spec, made } = room();
  const it = new Interiors(w.game, w.explore, w.street, [spec, { ...spec, id: 'broken', build: () => ({}) }], { fade: w.fade });
  w.walkTo(18, 3);
  const hold = (w.explore.cinematic = { update() {} });
  assert.equal(await it.enter('room'), false);
  w.explore.cinematic = null;
  assert.equal(await it.enter('cellar'), false);
  assert.equal(await it.leave(), false, 'nor out, from the street');
  assert.equal(made.fetched, 0);
  let result;
  const said = await quiet(async () => (result = await w.until(it.enter('broken'))));
  assert.equal(result, false);
  assert.ok(said.length > 0);
  assert.equal(w.game.hud.said.length, 1);
  assert.deepEqual([it.current, it.busy, w.fade.level, w.explore.cinematic, w.explore.rects === w.street.rects], [null, false, 0, null, true]);
  assert.equal(hold.interior, undefined);
  // And the good one still opens.
  assert.equal(await w.until(it.enter('room')), true);
});

test('going through a door gives way to whatever takes the walker meanwhile: you’re left where you were', async () => {
  for (const when of ['as it goes dark', 'while it’s fetched']) {
    const w = world();
    let land;
    const { spec } = room();
    const load = spec.load;
    const it = new Interiors(w.game, w.explore, w.street, [{ ...spec, load: () => new Promise((r) => (land = () => load().then(r))) }], { fade: w.fade });
    w.walkTo(18.3, 3);
    const going = it.enter('room');
    w.tick();
    if (when === 'while it’s fetched') {
      for (let i = 0; i < 30; i++) {
        w.tick();
        await frames();
      }
      assert.equal(w.fade.level, 1, 'dark, and waiting');
    }
    const other = (w.explore.cinematic = { update() {} });
    w.tick();
    land?.();
    assert.equal(await w.until(going), false, when);
    assert.equal(w.explore.cinematic, other, 'what took over is left holding');
    assert.deepEqual([w.fade.level, it.current, it.busy, w.me.walk.pos.x, w.explore.rects === w.street.rects], [0, null, false, 18.3, true], when);
  }
});

test('disposed of, it takes its spots, its marks and its rooms with it', async () => {
  const w = world();
  const { spec, made } = room();
  const spots = w.street.spots.length;
  const it = new Interiors(w.game, w.explore, w.street, [spec], { fade: w.fade });
  w.walkTo(18, 3);
  await w.until(it.enter('room'));
  it.dispose();
  assert.equal(w.street.spots.length, spots);
  assert.equal(w.explore.spots.some((s) => s.id.startsWith('interior:')), false);
  assert.equal(w.explore.rects, w.street.rects);
  assert.deepEqual([w.street.group.children.length, made.geometry, made.freed], [0, 1, 1]);
  w.tick();
  assert.equal(it.current, null);
});

// ------------------------------------------------------------------ a city that asks, and one that doesn't

test('a city with no interiors (San Francisco, today) has nothing fetched or done for it; one with a list gets its manager', async () => {
  const sf = world({ sf: true });
  sf.game.city = { id: 'sf' };
  const spots = sf.street.spots.length;
  assert.equal(await openInteriors(sf.game, sf.explore), null);
  assert.deepEqual([sf.explore.interiors, sf.explore.interiorsReady, sf.street.spots.length], [undefined, undefined, spots]);

  const city = world();
  const { spec } = room();
  city.game.city = { id: 'elsewhere', interiors: async () => ({ interiors: [spec] }) };
  const it = await openInteriors(city.game, city.explore);
  assert.ok(it instanceof Interiors);
  assert.equal(city.explore.interiors, it);
  assert.equal(it.street, city.street);
  assert.equal(city.street.spots.at(-1).id, 'interior:room:front');
  it.dispose();

  const broken = world();
  broken.game.city = { id: 'broken', interiors: async () => ({ interiors: [{ ...spec, kind: 'office' }] }) };
  let got;
  const said = await quiet(async () => (got = await openInteriors(broken.game, broken.explore)));
  assert.equal(got, null);
  assert.match(String(said[0]?.[1]), /isn't a public room/);
  assert.equal(broken.explore.interiors, undefined);
});

test('the kit’s plain room is a whole interior: walls to keep you in, a floor, a ceiling over the camera', () => {
  const r = plainRoom({ minX: 2, maxX: 10, minZ: -30, maxZ: -24, floor: 0.4, height: 3.4 });
  assert.ok(meshes(r.group).length >= 3);
  assert.deepEqual(r.rects, [{ minX: 2.26, maxX: 9.74, minZ: -29.74, maxZ: -24.26 }]);
  assert.equal(r.colliders.filter((c) => c.name === 'wall').length, 4);
  assert.ok(r.floor > 0.4 && r.floor < 0.5);
  assert.ok(r.camRects[0].top < 0.4 + 3.4);
  const box = new Box3().setFromObject(r.group);
  assert.ok(box.min.y >= 0.4 - 1e-6 && box.max.y <= 0.4 + 3.4 + 0.07);
  // It's taken as it stands.
  const d = defineInterior({ id: 'plain', kind: 'lobby', portals: [{ at: { x: 1, z: -27 }, inside: { x: 3, z: -27 } }], load: async () => ({}), build: () => r });
  assert.equal(d.build(), r);
});

// ------------------------------------------------------------------ walls that aren't square to the scene

/** How far a point is from a shape's edge, outside it (0 on or in it): for a box, a disc, or a ring between two radii. */
const beyondRing = (x, z, r0, r1) => Math.max(0, r0 - Math.hypot(x, z), Math.hypot(x, z) - r1);
const corners = (b) => [[b.minX, b.minZ], [b.maxX, b.minZ], [b.minX, b.maxZ], [b.maxX, b.maxZ]];

test('a wall square to the scene is one box; turned, it’s rows of them, and they stop you where it does', () => {
  assert.deepEqual(rows(turned(3, 4, 2, 1, 0)), [{ minX: 2, maxX: 4, minZ: 3.5, maxZ: 4.5, name: 'wall' }]);
  const quarter = rows(turned(3, 4, 2, 1, Math.PI / 2), { name: 'bench' });
  assert.equal(quarter.length, 1);
  assert.deepEqual([quarter[0].name, +quarter[0].minX.toFixed(9), +quarter[0].maxX.toFixed(9), +quarter[0].minZ.toFixed(9), +quarter[0].maxZ.toFixed(9)], ['bench', 2.5, 3.5, 3, 5]);
  assert.ok(square(0) && square(Math.PI / 2) && square(-Math.PI) && !square(0.3) && !square(Math.PI / 4));

  // A flight of stairs 8 m by 2.4 m, at an angle. A piece's own +z is turned to (sin, cos), its +x to (cos, −sin).
  const turn = 0.7;
  const step = 0.2;
  const boxes = rows(turned(10, -5, 8, 2.4, turn), { step });
  assert.ok(boxes.length > 20 && boxes.length < 45, `${boxes.length} boxes`);
  const local = (x, z) => [(x - 10) * Math.cos(turn) - (z + 5) * Math.sin(turn), (x - 10) * Math.sin(turn) + (z + 5) * Math.cos(turn)];
  // Everywhere on it is in a box…
  for (let u = -4; u <= 4; u += 0.1)
    for (let v = -1.2; v <= 1.2; v += 0.1) {
      const x = 10 + u * Math.cos(turn) + v * Math.sin(turn);
      const z = -5 - u * Math.sin(turn) + v * Math.cos(turn);
      assert.ok(inside(boxes, x, z, 1e-3), `(${u.toFixed(1)}, ${v.toFixed(1)}) of it isn’t covered`);
    }
  // …and no box reaches further out from it than a row is high.
  for (const b of boxes)
    for (const [x, z] of corners(b)) {
      const [u, v] = local(x, z);
      assert.ok(Math.hypot(Math.max(0, Math.abs(u) - 4), Math.max(0, Math.abs(v) - 1.2)) <= step + 1e-6, `a box reaches ${u.toFixed(2)}, ${v.toFixed(2)}`);
    }
  // The box round the whole of it would stop you well short: that's what rows are for.
  assert.equal(inside(boxes, 10 + 3.2, -5 + 2.2), false);
});

test('a round wall is rows of boxes too: all of the ring, none of the room inside it, and no further out than a row', () => {
  const step = 0.25;
  const ring = rows(band(0, 0, 9, 12), { step });
  for (let a = 0; a < Math.PI * 2; a += 0.01) for (const r of [9.01, 10.5, 11.99]) assert.ok(inside(ring, Math.cos(a) * r, Math.sin(a) * r, 1e-3), `the wall at ${a.toFixed(2)}, ${r} isn’t covered`);
  for (const b of ring) {
    for (const [x, z] of corners(b)) assert.ok(beyondRing(x, z, 9, 12) <= step + 1e-6);
    // (The nearest a box comes to the middle.)
    const nx = Math.max(b.minX, Math.min(0, b.maxX));
    const nz = Math.max(b.minZ, Math.min(0, b.maxZ));
    assert.ok(Math.hypot(nx, nz) >= 9 - step - 1e-6, 'a box reaches into the room');
  }
  assert.equal(inside(ring, 0, 0), false);
  assert.equal(inside(ring, 6, 6), false);
  // A disc (the middle of a round building), and part of a ring (a bay of it).
  const disc = rows(band(0, 0, 0, 10), { step });
  assert.ok(inside(disc, 0, 0) && inside(disc, 7, 7) && !inside(disc, 7.5, 7.5));
  const bay = rows(band(0, 0, 6, 10, 0.2, 0.5), { step });
  const at = (a, r) => [Math.cos(a) * r, Math.sin(a) * r];
  assert.ok(inside(bay, ...at(0.35, 8)) && inside(bay, ...at(0.21, 9.9)) && inside(bay, ...at(0.49, 6.1)));
  assert.ok(!inside(bay, ...at(0.35, 5.6)) && !inside(bay, ...at(0.1, 8)) && !inside(bay, ...at(0.6, 8)));
  // Finer rows, nearer the wall; and it doesn't take long however many there are.
  assert.ok(rows(band(0, 0, 9, 12), { step: 0.1 }).length > ring.length * 2);
  const t = performance.now();
  const big = rows(band(0, 0, 50, 54), { step: 0.3 });
  assert.ok(big.length > 500 && performance.now() - t < 200, `${big.length} boxes in ${(performance.now() - t).toFixed(0)} ms`);
  // The few near you, of all of them.
  const few = near(big, 52, 0, 8);
  assert.ok(few.length > 10 && few.length < 80, `${few.length} near`);
  assert.ok(few.every((b) => b.maxX > 44 && b.minZ < 8 && b.maxZ > -8));
  const into = [1, 2, 3];
  assert.equal(near(big, 0, 0, 5, into), into);
  assert.equal(into.length, 0, 'nothing of the wall is within 5 m of the middle');
});

test('the kit lays a floor, a carpet and a ceiling round a ring, and a piece turned off the square stops you along its own edges', () => {
  const fit = new Fitout(0.4);
  const ring = { cx: 10, cz: -20, r0: 6, r1: 9 };
  fit.ringFloor(finish.terrazzo, { ...ring, from: 0, to: Math.PI / 2 });
  fit.ringCarpet({ ...ring, r0: 7, r1: 8 });
  fit.ringCeiling(finish.plaster, ring, 3.4, 0.05);
  // A bench at 45°, where the box round it would be nearly four times its size.
  fit.bench(30, 30, Math.PI / 4, 2.4);
  fit.bench(40, 30, 0, 2.4);
  const group = fit.build('Round');
  const named = (surface) => meshes(group).find((m) => m.name === `Round: ${surface}`);
  const facing = (mesh) => {
    const { position, normal, uv } = mesh.geometry.attributes;
    const out = { up: 0, down: 0, side: 0, minY: Infinity, maxY: -Infinity, minR: Infinity, maxR: 0, metres: true };
    for (let i = 0; i < position.count; i++) {
      const ny = normal.getY(i);
      out[ny > 0.5 ? 'up' : ny < -0.5 ? 'down' : 'side']++;
      out.minY = Math.min(out.minY, position.getY(i));
      out.maxY = Math.max(out.maxY, position.getY(i));
      const r = Math.hypot(position.getX(i) - ring.cx, position.getZ(i) - ring.cz);
      out.minR = Math.min(out.minR, r);
      out.maxR = Math.max(out.maxR, r);
      // The picture is laid in metres from the scene's own origin: a top face's u is its x over the tile.
      if (ny > 0.5 && Math.abs(uv.getX(i) - position.getX(i) / finish.TERRAZZO_TILE) > 1e-5) out.metres = false;
    }
    return out;
  };
  const floor = facing(named('terrazzo'));
  assert.ok(floor.up > 0 && floor.down === 0 && floor.side > 0, 'a floor has a top and edges, and no underside');
  assert.ok(Math.abs(floor.maxY - (0.4 + FLOOR_FINISH)) < 1e-6 && Math.abs(floor.minY - 0.4) < 1e-6);
  assert.ok(Math.abs(floor.minR - 6) < 1e-5 && Math.abs(floor.maxR - 9) < 1e-5 && floor.metres);
  // A quarter of the ring: all of it in the quarter where both x and z are beyond the middle.
  const quarter = new Box3().setFromObject(named('terrazzo'));
  assert.ok(quarter.min.x >= ring.cx - 1e-6 && quarter.min.z >= ring.cz - 1e-6 && Math.abs(quarter.max.x - (ring.cx + 9)) < 1e-5);
  const carpet = facing(named('carpet'));
  const border = facing(named('carpetBorder'));
  assert.ok(carpet.maxY > border.maxY && border.maxY > floor.maxY, 'the carpet lies on the floor, its field proud of its border');
  assert.ok(Math.abs(border.minR - 7) < 1e-5 && Math.abs(border.maxR - 8) < 1e-5 && carpet.minR > 7.2 && carpet.maxR < 7.8);
  const ceiling = facing(named('plaster'));
  assert.ok(ceiling.down > 0 && ceiling.up === 0, 'a ceiling faces down');
  assert.ok(Math.abs(ceiling.minY - 3.4) < 1e-6 && Math.abs(ceiling.maxY - 3.45) < 1e-6);
  // Every triangle faces the way its normal says (none is inside out).
  for (const mesh of [named('terrazzo'), named('carpet'), named('plaster')]) {
    const { position, normal } = mesh.geometry.attributes;
    const [a, b, c] = [new Vector3(), new Vector3(), new Vector3()];
    for (let i = 0; i < position.count; i += 3) {
      a.fromBufferAttribute(position, i);
      b.fromBufferAttribute(position, i + 1).sub(a);
      c.fromBufferAttribute(position, i + 2).sub(a);
      b.cross(c);
      assert.ok(b.x * normal.getX(i) + b.y * normal.getY(i) + b.z * normal.getZ(i) > 0, `${mesh.name}: triangle ${i / 3}`);
    }
  }
  const turnedBench = fit.colliders.filter((c) => c.minX < 35);
  const squareBench = fit.colliders.filter((c) => c.minX > 35);
  assert.equal(squareBench.length, 1);
  assert.ok(turnedBench.length > 6, `${turnedBench.length} rows`);
  assert.ok(inside(turnedBench, 30.7, 29.3) && inside(turnedBench, 29.3, 30.7), 'along its length');
  assert.equal(inside(turnedBench, 30.75, 30.75), false, 'and not in the corner of the box round it');
});

/** Is a place in a triangle on the plan ([ax, az, bx, bz, cx, cz]), or on its edge? */
const inTriangle = ([ax, az, bx, bz, cx, cz], x, z) => {
  const d0 = (bx - ax) * (z - az) - (bz - az) * (x - ax);
  const d1 = (cx - bx) * (z - bz) - (cz - bz) * (x - bx);
  const d2 = (ax - cx) * (z - cz) - (az - cz) * (x - cx);
  return (d0 >= -1e-9 && d1 >= -1e-9 && d2 >= -1e-9) || (d0 <= 1e-9 && d1 <= 1e-9 && d2 <= 1e-9);
};
/** A mesh's level faces that look up, at a height: each a triangle on the plan. */
const topsAt = (mesh, y) => {
  const { position, normal } = mesh.geometry.attributes;
  const out = [];
  for (let i = 0; i < position.count; i += 3)
    if (normal.getY(i) > 0.5 && [0, 1, 2].every((k) => Math.abs(position.getY(i + k) - y) < 1e-6)) out.push([0, 1, 2].flatMap((k) => [position.getX(i + k), position.getZ(i + k)]));
  return out;
};

test('the kit lays a plate over any outline, flush or proud: all of it and no more, an edge to every side, whichever way round it’s given; and within() says what’s on it', () => {
  // An L (it turns in on itself), a wedge given the other way round, and the L again, backwards, as a thin thing with no underside.
  const ell = [[0, 0], [4, 0], [4, 1], [1, 1], [1, 3], [0, 3]];
  const wedge = [[10, 0], [10, 2], [13, 0.5], [13, 0]];
  const back = ell.map(([x, z]) => [x + 20, z]).reverse();
  const area = (outline) => Math.abs(outline.reduce((sum, [x, z], i) => sum + x * outline[(i + 1) % outline.length][1] - outline[(i + 1) % outline.length][0] * z, 0)) / 2;
  assert.deepEqual([area(ell), area(wedge), area(back)], [6, 3.75, 6]);
  const fit = new Fitout(2);
  fit.plate(finish.stone, ell, { lift: 0, thick: 0.3 });
  fit.plate(finish.brass, wedge);
  fit.plate(finish.honed, back, { lift: 0.02, thick: 0.02, tile: 1, unseen: 'bottom' });
  // It's floor: nothing of it stops you.
  assert.equal(fit.colliders.length, 0);
  const group = fit.build('Plates');
  const named = (surface) => meshes(group).find((m) => m.name === `Plates: ${surface}`);
  for (const [surface, outline, top, bottom, tile, under] of [['stone', ell, 2, 1.7, finish.TERRAZZO_TILE, true], ['brass', wedge, 2 + FLOOR_FINISH, 2, finish.TERRAZZO_TILE, true], ['honed', back, 2.02, 2, 1, false]]) {
    const mesh = named(surface);
    const { position, normal, uv } = mesh.geometry.attributes;
    const [a, b, c] = [new Vector3(), new Vector3(), new Vector3()];
    const count = { up: 0, down: 0, side: 0 };
    let [above, below] = [0, 0];
    for (let i = 0; i < position.count; i += 3) {
      a.fromBufferAttribute(position, i);
      b.fromBufferAttribute(position, i + 1);
      c.fromBufferAttribute(position, i + 2);
      const middle = [(a.x + b.x + c.x) / 3, (a.z + b.z + c.z) / 3];
      const [nx, ny, nz] = [normal.getX(i), normal.getY(i), normal.getZ(i)];
      const cross = b.clone().sub(a).cross(c.clone().sub(a));
      // Every triangle faces the way its normal says, and its three corners say the same.
      assert.ok(cross.x * nx + cross.y * ny + cross.z * nz > 0, `${surface}: triangle ${i / 3} is inside out`);
      for (const k of [1, 2]) assert.deepEqual([normal.getX(i + k), normal.getY(i + k), normal.getZ(i + k)], [nx, ny, nz]);
      for (const v of [a, b, c]) assert.ok(Math.abs(v.y - top) < 1e-6 || Math.abs(v.y - bottom) < 1e-6, `${surface}: a corner at ${v.y}`);
      if (Math.abs(ny) > 0.5) {
        count[ny > 0 ? 'up' : 'down']++;
        for (const v of [a, b, c]) assert.ok(Math.abs(v.y - (ny > 0 ? top : bottom)) < 1e-6);
        if (ny > 0) above += cross.length() / 2;
        else below += cross.length() / 2;
        // Within the outline, all of it.
        assert.ok(within(outline, ...middle), `${surface}: a face of it at ${middle} is off the outline`);
        // Its picture is laid in metres from the scene's own origin, as every floor's is.
        for (let k = 0; k < 3; k++) assert.ok(Math.abs(uv.getX(i + k) - position.getX(i + k) / tile) < 1e-5 && Math.abs(uv.getY(i + k) - position.getZ(i + k) / tile) < 1e-5);
      } else {
        count.side++;
        // An edge: upright, looking out of the outline from the side of it it's on.
        assert.ok(Math.abs(ny) < 1e-9 && Math.abs(Math.hypot(nx, nz) - 1) < 1e-6);
        assert.ok(!within(outline, middle[0] + nx * 0.01, middle[1] + nz * 0.01) && within(outline, middle[0] - nx * 0.01, middle[1] - nz * 0.01), `${surface}: an edge at ${middle} looks in`);
      }
    }
    // A triangle less two to a corner on top, the same underneath (unless it's never seen), and two to each side.
    assert.deepEqual(count, { up: outline.length - 2, down: under ? outline.length - 2 : 0, side: outline.length * 2 }, surface);
    assert.ok(Math.abs(above - area(outline)) < 1e-6 && Math.abs(below - (under ? area(outline) : 0)) < 1e-6, `${surface}: ${above} m² of it on top, of ${area(outline)}`);
    // And every place on the outline is on it.
    const tops = topsAt(mesh, top);
    const box = new Box3().setFromObject(mesh);
    for (let x = box.min.x - 0.25; x < box.max.x + 0.3; x += 0.1)
      for (let z = box.min.z - 0.25; z < box.max.z + 0.3; z += 0.1) assert.equal(tops.some((t) => inTriangle(t, x, z)), within(outline, x, z), `${surface}: at ${x.toFixed(2)}, ${z.toFixed(2)}`);
  }
  // within(): the L's inside corner is off it; an outline in another is a hole in it; and a single outline needn't be wrapped.
  assert.deepEqual([within(ell, 0.5, 2.5), within(ell, 3.5, 0.5), within(ell, 2, 2), within(ell, -0.1, 0.5), within(ell, 0.5, 3.1)], [true, true, false, false, false]);
  const holed = [[[0, 0], [6, 0], [6, 6], [0, 6]], [[2, 2], [4, 2], [4, 4], [2, 4]]];
  assert.deepEqual([within(holed, 1, 1), within(holed, 3, 3), within(holed, 5, 3), within(holed, 7, 3), within([holed[0]], 3, 3)], [true, false, true, false, true]);
  // Stood on another level, it's laid on that one (the fit-out's own floor is as it was after).
  const laid = new Fitout(0);
  laid.on(5, () => laid.plate(finish.stone, wedge, { lift: 0, thick: 0.2 }));
  const spread = new Box3().setFromObject(laid.build('Laid'));
  assert.ok(Math.abs(spread.min.y - 4.8) < 1e-6 && Math.abs(spread.max.y - 5) < 1e-6 && laid.y === 0);
});

// ------------------------------------------------------------------ rooms on more than one storey

test('a flight of steps says how far up it a place is and how high you stand there, whichever way it climbs', () => {
  // Twenty treads climbing east (+x) from (10, 4): 0.3 deep, 0.15 above the last, the first above a floor at 1.
  const east = flight({ x: 10, z: 4, yaw: Math.PI / 2, width: 2, steps: 20, run: 0.3, rise: 0.15, base: 1 });
  assert.ok(Math.abs(east.length - 6) < 1e-9 && Math.abs(east.top - 4) < 1e-9);
  assert.ok(Math.abs(east.along(11.2, 4) - 1.2) < 1e-9 && Math.abs(east.along(9.5, 4.9) + 0.5) < 1e-9);
  assert.equal(east.along(11.2, 5.2), null, 'off to one side of it');
  assert.ok(Math.abs(east.along(11.2, 5.2, 0.3) - 1.2) < 1e-9, 'unless that much is allowed for');
  assert.deepEqual([-0.2, 0, 0.29, 0.3, 1.2, 5.99, 6, 40].map((u) => +east.heightAt(u).toFixed(2)), [1, 1.15, 1.15, 1.3, 1.75, 4, 4, 4]);
  // A tread's middle, and a place to the climber's left of it: for a rail's posts. (Facing +x, left is −z.)
  const t = east.tread(3, 0.9);
  assert.deepEqual([t.x, t.y, t.z].map((n) => +n.toFixed(3)), [11.05, 1.6, 3.1]);
  assert.deepEqual(Object.values(east.place(6, -0.9)).map((n) => +n.toFixed(3)), [16, 4.9]);
  // The same flight climbing south-west reads the same from its own foot.
  const turned = flight({ x: -3, z: 7, yaw: -Math.PI * 0.75, width: 2, steps: 20, run: 0.3, rise: 0.15, base: 1 });
  const at = turned.place(1.2, 0.5);
  assert.ok(Math.abs(turned.along(at.x, at.z) - 1.2) < 1e-9 && turned.along(...Object.values(turned.place(1.2, 1.1))) === null);
  assert.ok(at.x < -3 && at.z < 7, 'south-west of its foot');
});

test('a room on two storeys: Explore’s lists are the storey’s you’re on, changed in place a step or two up the stair, and nowhere else', () => {
  const steps = flight({ x: 10, z: 4, yaw: Math.PI / 2, width: 2, steps: 20, run: 0.3, rise: 0.15, base: 0 });
  const ground = {
    rects: [{ minX: 0, maxX: 30, minZ: 0, maxZ: 8 }],
    colliders: [{ minX: 11, maxX: 13, minZ: 3, maxZ: 5, name: 'stairs' }, { minX: 2, maxX: 3, minZ: 2, maxZ: 3, name: 'bench' }],
    camRects: [{ minX: 0, maxX: 30, minZ: 0, maxZ: 8, top: 2.8 }],
    camBlocks: [{ minX: 11, maxX: 13, minZ: 3, maxZ: 5 }],
    groundAt: (x, z) => (steps.along(x, z) !== null && x < 11 ? steps.heightAt(x - 10) : 0),
    surfaceAt: () => 'carpet',
  };
  const gallery = {
    rects: [{ minX: 9.7, maxX: 16.5, minZ: 3.3, maxZ: 4.7 }, { minX: 16, maxX: 22, minZ: 1, maxZ: 7 }],
    colliders: [],
    camRects: [{ minX: 0, maxX: 30, minZ: 0, maxZ: 8, top: 9 }],
    groundAt: (x, z) => steps.heightAt(steps.along(x, z, 9) ?? 0),
  };
  const up = storeys({ levels: { ground, gallery }, stairs: [{ lower: 'ground', upper: 'gallery', along: steps.along, at: 0.5 }] });
  const room = up.room();
  const lists = { rects: room.rects, colliders: room.colliders, camRects: room.camRects, camBlocks: room.camBlocks };
  const same = () => assert.ok(Object.entries(lists).every(([k, list]) => room[k] === list && up[k] === list), 'the very arrays Explore was handed');
  assert.equal(up.level, 'ground', 'the first storey named is the one its doors are on');
  assert.deepEqual(room.rects, ground.rects);
  assert.deepEqual(room.colliders, ground.colliders);
  assert.notEqual(room.colliders, ground.colliders, 'copies: the storey’s own lists aren’t the ones that get emptied');
  assert.equal(room.surfaceAt(5, 5), 'carpet');

  const at = (u, side = 0) => ({ x: 10 + u, z: 4 + side });
  // Nothing changes hands for someone who isn't in the room (the manager tells it of you at its doors, too).
  room.update(1 / 60, null, at(0.9));
  assert.equal(up.level, 'ground');
  room.enter(null, at(-2));
  // Up to the stair and onto its first tread: still the ground floor (and standing on the line doesn't flicker).
  for (const u of [-2, -0.1, 0.2, 0.5, 0.59]) {
    room.update(1 / 60, null, at(u));
    assert.equal(up.level, 'ground', `${u} m up`);
  }
  assert.ok(Math.abs(room.groundAt(10.2, 4) - 0.15) < 1e-9);
  // Past the place: the gallery's lists, in the same arrays.
  room.update(1 / 60, null, at(0.65));
  assert.equal(up.level, 'gallery');
  same();
  assert.deepEqual(room.rects, gallery.rects);
  assert.deepEqual([room.colliders.length, room.camBlocks.length, room.camRects[0].top], [0, 0, 9], 'a list a storey doesn’t give is empty');
  assert.ok(Math.abs(room.groundAt(10.65, 4) - 0.45) < 1e-9, 'the same tread, the same height: nothing jumps as the storeys change hands');
  assert.equal(room.surfaceAt(5, 5), 'concrete', 'underfoot is concrete unless the storey says');
  // On up, along the gallery, and back over the foot of the stair on the plan (you're above it): still the gallery.
  for (const p of [at(3), at(6.5), { x: 20, z: 2 }, at(1.4), at(0.45)]) {
    room.update(1 / 60, null, p);
    assert.equal(up.level, 'gallery', JSON.stringify(p));
  }
  assert.equal(room.groundAt(20, 2), 3);
  // Back down past the place: the ground floor again.
  room.update(1 / 60, null, at(0.35));
  assert.equal(up.level, 'ground');
  same();
  assert.deepEqual(room.colliders, ground.colliders);
  // Under the flight further along, and beside the stair, you're nowhere near where they change hands.
  for (const p of [at(4), at(1.7), at(0.7, 1.5), at(-3, 0)]) {
    assert.equal(up.update(p), false);
    assert.equal(up.level, 'ground', JSON.stringify(p));
  }
  // You come in on the storey the doors are on, whichever you were on when you left (or were taken out).
  up.set('gallery');
  room.leave();
  assert.equal(up.level, 'ground');
  up.set('gallery');
  room.enter();
  assert.equal(up.level, 'ground');
  same();
  assert.equal(storeys({ levels: { ground, gallery }, start: 'gallery' }).level, 'gallery');
  // Whatever else a room has goes in with it.
  const whole = up.room({ group: 'the meshes', floor: 0 });
  assert.deepEqual([whole.group, whole.floor, whole.rects === room.rects, whole.storeys === up], ['the meshes', 0, true, true]);

  assert.throws(() => storeys({ levels: {} }), /at least one/);
  assert.throws(() => storeys({ levels: { ground }, start: 'roof' }), /No storey called "roof"/);
  assert.throws(() => storeys({ levels: { ground, attic: { rects: [] } } }), /no floor to keep to/);
  assert.throws(() => storeys({ levels: { ground, gallery }, stairs: [{ lower: 'ground', upper: 'roof', along: steps.along, at: 0.5 }] }), /between two storeys/);
  assert.throws(() => storeys({ levels: { ground, gallery }, stairs: [{ lower: 'ground', upper: 'gallery', at: 0.5 }] }), /how far up it/);
  assert.throws(() => up.set('roof'), /No storey called "roof"/);
});

test('a stair up through a hole in a deck is three storeys; walls are worked out when first walked on, shared ones once; and of a great many the camera’s given those near you', () => {
  // Twenty treads climbing +z from (0, 0) to a deck 3 m up.
  const steps = flight({ x: 0, z: 0, yaw: 0, width: 2, steps: 20, run: 0.3, rise: 0.15, base: 0 });
  const made = { lower: 0, upper: 0, posts: 0 };
  const once = (make) => {
    let it = null;
    return () => (it ??= make());
  };
  const square = [{ minX: -60, maxX: 60, minZ: -60, maxZ: 60 }];
  const lower = once(() => (made.lower++, [{ minX: -1, maxX: 1, minZ: 1.2, maxZ: 6, name: 'stairs' }]));
  const upper = once(() => (made.upper++, [{ minX: -1.4, maxX: -1.1, minZ: -0.5, maxZ: 6 }, { minX: 1.1, maxX: 1.4, minZ: -0.5, maxZ: 6 }]));
  // A hundred posts in a row for the camera to ask about, a metre apart.
  const posts = once(() => (made.posts++, Array.from({ length: 100 }, (_, i) => ({ minX: i - 50, maxX: i - 49.8, minZ: -5, maxZ: -4.8 }))));
  const up = storeys({
    near: { reach: 9, moved: 2 },
    levels: {
      floor: { rects: square, colliders: lower, camRects: [{ ...square[0], top: 2.5 }], camBlocks: posts, floor: 0 },
      well: { rects: square, colliders: upper, camRects: () => [{ ...square[0], top: 2.5 }, { minX: -1.4, maxX: 1.4, minZ: 0, maxZ: 9, top: 9 }], camBlocks: posts, groundAt: (x, z) => steps.heightAt(steps.along(x, z, 9)) },
      deck: { rects: square, colliders: upper, camRects: [{ ...square[0], top: 9 }], floor: 3 },
    },
    stairs: [
      { lower: 'floor', upper: 'well', along: steps.along, at: 0.4 },
      { lower: 'well', upper: 'deck', along: steps.along, at: 5.6 },
    ],
  });
  const room = up.room({ group: 'meshes' });
  assert.deepEqual([made, up.level, room.group, room.groundAt(0, 3)], [{ lower: 0, upper: 0, posts: 0 }, 'floor', 'meshes', 0], 'nothing’s worked out for a room nobody’s in');
  // The manager reads the lists as you go in: that's what works the first storey's out, and no other's.
  const lists = { rects: room.rects, colliders: room.colliders, camRects: room.camRects, camBlocks: room.camBlocks };
  assert.deepEqual([made, lists.colliders.length, lists.camBlocks.length], [{ lower: 1, upper: 0, posts: 1 }, 1, 0]);
  const off = (b, p) => Math.max(0, b.minX - p.x, p.x - b.maxX, b.minZ - p.z, p.z - b.maxZ);
  const all = posts();
  const near = (p) => all.filter((b) => off(b, p) < 9);

  room.enter(null, { x: 0, z: -3 });
  assert.deepEqual(lists.camBlocks, near({ x: 0, z: -3 }));
  assert.ok(lists.camBlocks.length > 15 && lists.camBlocks.length < 25, `${lists.camBlocks.length} of the hundred`);
  // A step, and they're the same ones; further, and they're picked again. Whatever you've done since, every one within 7 m of you is among them.
  const kept = [...lists.camBlocks];
  room.update(1 / 60, null, { x: 1.5, z: -3 });
  assert.deepEqual(lists.camBlocks, kept);
  room.update(1 / 60, null, { x: 12, z: -3 });
  assert.deepEqual(lists.camBlocks, near({ x: 12, z: -3 }));
  room.update(1 / 60, null, { x: 13.9, z: -3 });
  for (const b of all) if (off(b, { x: 13.9, z: -3 }) < 7) assert.ok(lists.camBlocks.includes(b));

  // Onto the stair: the well's storey. Its walls are worked out now, and the camera's are picked from its own list at once.
  room.update(1 / 60, null, { x: 0, z: 0.2 });
  assert.deepEqual([up.level, made.upper], ['floor', 0]);
  room.update(1 / 60, null, { x: 0, z: 0.6 });
  assert.deepEqual([up.level, made, lists.colliders.length, lists.camRects.length], ['well', { lower: 1, upper: 1, posts: 1 }, 2, 2]);
  assert.deepEqual(lists.camBlocks, near({ x: 0, z: 0.6 }));
  assert.ok(Math.abs(room.groundAt(0, 0.6) - 0.45) < 1e-9);
  // Out of its head onto the deck: the same walls, which aren't worked out again or put in again; the camera's room is the deck's, and it has no walls of its own.
  const mark = { minX: 0, maxX: 0, minZ: 0, maxZ: 0, name: 'a mark' };
  lists.colliders.push(mark);
  for (const z of [3, 5.4, 5.8, 7]) room.update(1 / 60, null, { x: 0, z });
  assert.deepEqual([up.level, made.upper, lists.colliders.includes(mark), lists.camRects.length, lists.camRects[0].top, lists.camBlocks.length, room.groundAt(0, 7)], ['deck', 1, true, 1, 9, 0, 3]);
  assert.equal(room.canLeave(), false);
  for (const k of Object.keys(lists)) assert.equal(room[k], lists[k], `${k}: the array Explore was handed`);
  // Over the foot of the stair on the plan, you're on the deck still. Down it: the well, then the floor, whose walls are put back.
  room.update(1 / 60, null, { x: 0, z: 0.2 });
  assert.equal(up.level, 'deck');
  for (const [z, level] of [[5.8, 'deck'], [5.4, 'well'], [3, 'well'], [0.35, 'well'], [0.2, 'floor']]) {
    room.update(1 / 60, null, { x: 0, z });
    assert.equal(up.level, level, `at ${z}`);
  }
  assert.deepEqual([made, lists.colliders.length, lists.colliders.includes(mark), room.canLeave()], [{ lower: 1, upper: 1, posts: 1 }, 1, false, true]);
  assert.deepEqual(lists.camBlocks, near({ x: 0, z: 0.2 }));
  // Gone: the camera has no walls of it, and isn't given any for someone outside.
  room.leave();
  assert.equal(lists.camBlocks.length, 0);
  room.update(1 / 60, null, { x: 0, z: -3 });
  assert.equal(lists.camBlocks.length, 0);
  // `near` as a distance alone.
  const plain = storeys({ near: 4, levels: { floor: { rects: square, camBlocks: all } } });
  plain.update({ x: 0, z: -3 });
  assert.deepEqual(plain.camBlocks, all.filter((b) => off(b, { x: 0, z: -3 }) < 4));
  // A storey whose floor turns out to be nothing is refused when it's first walked on.
  assert.throws(() => storeys({ levels: { floor: { rects: () => [] } } }).rects, /no floor to keep to/);
});

test('the kit’s railing follows a stair and runs level along a landing; and what’s stood on a landing stops you up there, not underneath', () => {
  const fit = new Fitout(0.2);
  // Up a stair climbing +z: three posts, each on a tread 0.6 higher than the last.
  fit.railing([[1, 0.2, 0], [1, 0.8, 2], [1, 1.4, 4]]);
  const aloft = fit.on(5, (f) => {
    f.bench(10, 10, 0, 2);
    f.railing([[8, 5, 8], [10, 5, 8], [12, 5, 8]], { surface: finish.ironwork, stop: true, height: 1.1 });
  });
  fit.bench(20, 20, 0, 2);
  assert.equal(fit.y, 0.2, 'and back on its own floor after');
  assert.deepEqual(aloft.map((c) => c.name), ['bench', 'rail', 'rail']);
  assert.deepEqual(fit.colliders.map((c) => c.name), ['bench'], 'a railing stops nobody unless it’s asked to');
  const [, rail] = aloft;
  assert.ok(rail.minX < 8 && rail.maxX > 10 && rail.maxZ - rail.minZ < 0.1, JSON.stringify(rail));
  const group = fit.build('Stair');
  const box = (surface) => new Box3().setFromObject(meshes(group).find((m) => m.name === `Stair: ${surface}`));
  const iron = box('ironwork');
  assert.ok(Math.abs(iron.min.y - 5) < 1e-6 && Math.abs(iron.max.y - (5 + 1.1 + 0.045)) < 1e-6, `${iron.min.y} to ${iron.max.y}`);
  assert.ok(iron.min.x < 8 && iron.max.x > 12 && Math.abs((iron.min.z + iron.max.z) / 2 - 8) < 1e-6);
  const cushions = box('upholstery');
  assert.ok(Math.abs(cushions.min.y - (0.2 + 0.305)) < 1e-6 && Math.abs(cushions.max.y - (5 + 0.455)) < 1e-6, 'one bench on the floor, one on the landing');
  // The stair's rail (brass, unless it says) climbs with it: as far over the last tread as over the first, and over the one between.
  const rails = meshes(group).find((m) => m.name === 'Stair: brass').geometry.attributes.position;
  const over = (z0) => {
    let top = -Infinity;
    for (let i = 0; i < rails.count; i++) if (Math.abs(rails.getX(i) - 1) < 0.1 && Math.abs(rails.getZ(i) - z0) < 0.12) top = Math.max(top, rails.getY(i));
    return top;
  };
  const tops = [[0, 0.2], [2, 0.8], [4, 1.4]].map(([z0, tread]) => over(z0) - tread);
  for (const t of tops) assert.ok(t > 1.02 && t < 1.02 + 0.1 && Math.abs(t - tops[0]) < 0.03, `the rail’s top is ${tops.map((n) => n.toFixed(3))} over the three treads`);

  // A rail of another metal than its posts; and one that follows a curve, a quarter of the way round a ring, every face of it there.
  const two = new Fitout(1);
  two.railing([[0, 1, 0], [2, 1, 0]], { surface: finish.bronze, top: finish.brass, height: 1, post: 0.08, rail: 0.1 });
  two.ringRail(finish.walnut, { cx: 10, cz: 10, r: 5, from: 0, to: Math.PI / 2 }, 0.9, { wide: 0.1, high: 0.06, every: Math.PI / 16 });
  const made = two.build('Two');
  const of = (surface) => new Box3().setFromObject(meshes(made).find((m) => m.name === `Two: ${surface}`));
  assert.ok(Math.abs(of('bronze').max.y - 2) < 1e-6 && Math.abs(of('brass').min.y - 1.95) < 1e-6 && Math.abs(of('brass').max.y - 2.05) < 1e-6, 'posts to the rail’s middle, and the rail on them');
  const curve = of('walnut');
  assert.ok(Math.abs(curve.min.y - 1.9) < 1e-6 && Math.abs(curve.max.y - 1.96) < 1e-6 && Math.abs(curve.max.x - 15.05) < 1e-6 && Math.abs(curve.max.z - 15.05) < 1e-6 && Math.abs(curve.min.x - 10) < 0.01, JSON.stringify(curve));
  const ring = meshes(made).find((m) => m.name === 'Two: walnut').geometry.attributes;
  const faces = new Set();
  for (let i = 0; i < ring.normal.count; i++) faces.add(Math.round(ring.normal.getY(i)));
  assert.deepEqual([...faces].sort(), [-1, 0, 1], 'a top, an underside and sides');
  for (let i = 0; i < ring.position.count; i++) {
    const r = Math.hypot(ring.position.getX(i) - 10, ring.position.getZ(i) - 10);
    assert.ok(Math.abs(r - 4.95) < 1e-6 || Math.abs(r - 5.05) < 1e-6, `${r}`);
  }
});

// ------------------------------------------------------------------ Norfolk: Chrysler Hall's foyer

/** The hall's box on the ground (plan.js: building(CHRYSLER_HALL)). tests/interiors-test.mjs checks it against the built hall. */
const HALL = { minX: 52.32, maxX: 124.92, minZ: 32.76, maxZ: 91.24 };
const RADIUS = 0.26;

/** Everywhere a walker can get to from `from`, on a grid: as world/Explore.js's collide() keeps you (in a rect, out of every box by your own width). */
function reach(from, rects, colliders, step = 0.2) {
  // (A round room has thousands of boxes: each place is asked only about the ones round about it.)
  const SIDE = 2;
  const round = new Map();
  for (const c of colliders)
    for (let i = Math.floor((c.minX - RADIUS) / SIDE); i <= Math.floor((c.maxX + RADIUS) / SIDE); i++)
      for (let j = Math.floor((c.minZ - RADIUS) / SIDE); j <= Math.floor((c.maxZ + RADIUS) / SIDE); j++) {
        const k = `${i},${j}`;
        if (!round.has(k)) round.set(k, []);
        round.get(k).push(c);
      }
  const free = (x, z) =>
    rects.some((r) => x >= r.minX && x <= r.maxX && z >= r.minZ && z <= r.maxZ) &&
    !(round.get(`${Math.floor(x / SIDE)},${Math.floor(z / SIDE)}`) ?? []).some((c) => x > c.minX - RADIUS && x < c.maxX + RADIUS && z > c.minZ - RADIUS && z < c.maxZ + RADIUS);
  const key = (i, j) => `${i},${j}`;
  const cell = (p) => [Math.round(p.x / step), Math.round(p.z / step)];
  const seen = new Set();
  const queue = [cell(from)];
  seen.add(key(...queue[0]));
  while (queue.length) {
    const [i, j] = queue.pop();
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const k = key(i + di, j + dj);
      if (seen.has(k) || !free((i + di) * step, (j + dj) * step)) continue;
      seen.add(k);
      queue.push([i + di, j + dj]);
    }
  }
  return { free, has: (p) => seen.has(key(...cell(p))), size: seen.size, area: seen.size * step * step };
}

/** As world/Explore.js stops you (collide): you're round, and a box stops you that comes within your own half-width. */
const touches = (colliders, x, z) => colliders.some((c) => Math.hypot(x - Math.min(Math.max(x, c.minX), c.maxX), z - Math.min(Math.max(z, c.minZ), c.maxZ)) < RADIUS);

/**
 * How near a line you get, walking straight at it: from `from` metres off a point of it ([x, z]),
 * on the side (nx, nz) points to. Infinity if you couldn't have stood where you set off from.
 */
function stoppedAt(colliders, [x, z], nx, nz, from = 1) {
  // (Of thousands of boxes, the few round about.)
  const round = near(colliders, x, z, from + 1);
  if (touches(round, x + nx * from, z + nz * from)) return Infinity;
  for (let d = from; d > 0; d -= 0.002) if (touches(round, x + nx * d, z + nz * d)) return d + 0.002;
  return 0;
}

/** Where a walker's eyes are above what they stand on, how far off the camera rides, and how far its tilt goes either way (world/Explore.js). */
const EYE = 1.45;
const RIDES = 3.2;
const TILT = { low: -0.15, usual: 0.32, high: 1.1 };

/** The camera's line, as the manager says it (Interiors.js: sight): from eyes above `ground` at a place, toward `yaw`, tilted by `pitch`. */
const sightFrom = (x, z, ground, yaw, pitch, far = RIDES) => ({ x, y: EYE + ground, z, dx: Math.sin(yaw) * Math.cos(pitch), dy: Math.sin(pitch), dz: Math.cos(yaw) * Math.cos(pitch), far });

/**
 * Where the camera ends up along that line, by what it may be in: world/Explore.js's _clearTo, step
 * for step (it walks out from your eyes and stops a little short of the first place it may not be).
 */
function cameraOn({ camRects, camBlocks }, sight) {
  const within = (v, r) => v.x > r.minX && v.x < r.maxX && v.z > r.minZ && v.z < r.maxZ;
  const open = (v) => camRects.some((r) => !r.closed && within(v, r) && v.y < r.top) && !camBlocks.some((r) => within(v, r));
  const at = (d) => ({ x: sight.x + sight.dx * d, y: sight.y + sight.dy * d, z: sight.z + sight.dz * d });
  const STEP = 0.06;
  let clear = sight.far;
  let gap = open(at(0)) ? 0 : 0.6;
  for (let d = STEP; d < sight.far + STEP; d += STEP) {
    if (open(at(Math.min(d, sight.far)))) gap = 0;
    else if (d > gap) {
      clear = Math.max(0.25, d - STEP - 0.12);
      break;
    }
  }
  return { ...at(clear), d: clear };
}

test('a rail on the plan is the boxes along it, post to post: where they stop you is where it’s drawn, whichever way it runs', () => {
  // Square to the scene, a length of it is one box: its own width, and half that past each end.
  assert.deepEqual(fence([[2, 1], [6, 1]], { wide: 0.1 }).map((b) => [b.minX, b.maxX, b.minZ, b.maxZ].map((n) => +n.toFixed(6))), [[1.95, 6.05, 0.95, 1.05]]);
  assert.deepEqual(fence([[2, 9, 1], [2, 9.5, 4]], { wide: 0.08, name: 'guard' }).map((b) => [+b.minX.toFixed(6), +b.maxX.toFixed(6), +b.minZ.toFixed(6), +b.maxZ.toFixed(6), b.name]), [[1.96, 2.04, 0.96, 4.04, 'guard']], 'posts as a railing takes them, [x, y, z]: it’s where they stand that counts');
  assert.deepEqual(fence([[1, 1]]), []);
  assert.deepEqual(fence([[1, 1], [1, 1]]), []);

  // Off the square, and round a corner: a guard along two sides of a hole.
  for (const turn of [0.3, Math.PI / 4, 1.1, 2.2, -0.6]) {
    const [c, sn] = [Math.cos(turn), Math.sin(turn)];
    const at = (u, v) => [10 + u * c + v * sn, 20 - u * sn + v * c];
    const line = [at(0, 0), at(6, 0), at(6, 4)];
    const wide = 0.08;
    const boxes = fence(line, { wide });
    assert.ok(boxes.length > 30 && boxes.length < 130 && boxes.every((b) => b.name === 'rail'), `${boxes.length} boxes turned ${turn}`);
    for (let i = 1; i < line.length; i++) {
      const [a, b] = [line[i - 1], line[i]];
      const run = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const [tx, tz] = [(b[0] - a[0]) / run, (b[1] - a[1]) / run];
      // Every point of the rail is in a box of it; and from either side you're stopped touching it, or a row's height short at most.
      for (let s = 0; s <= run; s += 0.05) assert.ok(inside(boxes, a[0] + tx * s, a[1] + tz * s, 1e-9), `turned ${turn}: ${s.toFixed(2)} m along length ${i}`);
      for (let s = 1.2; s <= run - 1.2; s += 0.37)
        for (const side of [1, -1]) {
          const d = stoppedAt(boxes, [a[0] + tx * s, a[1] + tz * s], -tz * side, tx * side, 0.7);
          assert.ok(d >= RADIUS + wide / 2 - 0.003 && d <= RADIUS + wide / 2 + 0.08 + 0.003, `turned ${turn}: stopped ${d.toFixed(3)} m from length ${i}, ${s.toFixed(2)} m along it (touching is ${(RADIUS + wide / 2).toFixed(2)})`);
        }
    }
    // No box of it is anywhere but along it.
    const off = (x, z) => Math.min(...line.slice(1).map((b, i) => {
      const a = line[i];
      const run = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const t = Math.min(run, Math.max(0, ((x - a[0]) * (b[0] - a[0]) + (z - a[1]) * (b[1] - a[1])) / run));
      return Math.hypot(x - a[0] - ((b[0] - a[0]) * t) / run, z - a[1] - ((b[1] - a[1]) * t) / run);
    }));
    for (const b of boxes) for (const [x, z] of [[b.minX, b.minZ], [b.maxX, b.minZ], [b.minX, b.maxZ], [b.maxX, b.maxZ]]) assert.ok(off(x, z) < wide / 2 + 0.08 + 0.06, `turned ${turn}: a corner ${off(x, z).toFixed(3)} m off the rail`);
  }
  // A coarser cut is fewer boxes, and further out; but still all of it: something thinner than a row is high has no gaps in it.
  const slant = [[0, 0], [5, 3]];
  const coarse = fence(slant, { step: 0.3 });
  assert.ok(coarse.length < fence(slant).length / 3, `${coarse.length} boxes, of ${fence(slant).length} cut fine`);
  for (let t = 0; t <= 1; t += 0.001) assert.ok(inside(coarse, 5 * t, 3 * t, 1e-9), `${(t * 100).toFixed(1)}% of the way along`);
  const sliver = rows(turned(3, 3, 0.05, 7, 0.9), { step: 0.4 });
  for (let v = -3.5; v <= 3.5; v += 0.01) assert.ok(inside(sliver, 3 + v * Math.sin(0.9), 3 + v * Math.cos(0.9), 1e-9), `${v.toFixed(2)} m along a sliver`);
  for (const b of sliver) assert.ok(b.maxX - b.minX < 0.4 * Math.tan(0.9) + 0.05 / Math.cos(0.9) + 1e-6, 'and no row of it wider than it is across that row');
});

test('coming down a stair with the camera tilted low, it’s stopped short of the treads behind you: a storey says what’s under it, and a box is stood across its line there', () => {
  // Twenty treads climbing +z from (0, 0) to a landing 3 m up: one in two.
  const steps = flight({ x: 0, z: 0, yaw: 0, width: 2, steps: 20, run: 0.3, rise: 0.15, base: 0 });
  // The line of its nosings: never under a tread, never a riser over one, and no steps in it.
  for (let s = -1; s <= 8; s += 0.01) {
    assert.ok(steps.rampAt(s) >= steps.heightAt(s) - 1e-9 && steps.rampAt(s) <= steps.heightAt(s) + 0.15 + 1e-9, `${s.toFixed(2)} m up: ${steps.rampAt(s)} over a tread at ${steps.heightAt(s)}`);
    assert.ok(Math.abs(steps.rampAt(s + 0.01) - steps.rampAt(s)) < 0.0051);
  }
  assert.deepEqual([steps.rampAt(-0.3), steps.rampAt(0), steps.rampAt(5.7), steps.rampAt(9)], [0, 0.15, 3, 3]);

  const square = { minX: -20, maxX: 20, minZ: -20, maxZ: 30 };
  const wall = { minX: 5, maxX: 6, minZ: 0, maxZ: 6, name: 'wall' };
  const onStair = (x, z) => steps.heightAt(steps.along(x, z, 9));
  const nosings = (x, z) => steps.rampAt(steps.along(x, z, 9));
  const make = (camFloor, more = {}) =>
    storeys({
      ...more,
      levels: {
        ground: { rects: [square], camRects: [{ ...square, top: 9 }], camBlocks: [wall], floor: 0 },
        stair: { rects: [square], camRects: [{ ...square, top: 9 }], camBlocks: [wall], groundAt: onStair, camFloor },
      },
      stairs: [{ lower: 'ground', upper: 'stair', along: steps.along, at: 0.4 }],
    });
  /** Stood `s` metres up it, looking down it (the camera's behind you, up the flight) or up it. */
  const looking = (s, pitch, down = true) => sightFrom(0, s, onStair(0, s), down ? 0 : Math.PI, pitch);

  // Without a floor to it, the camera rides its usual way off whatever the tilt: level with your eyes, that's inside the flight.
  const bare = make(undefined);
  bare.set('stair');
  bare.update({ x: 0, z: 2 }, looking(2, 0));
  assert.deepEqual(bare.camBlocks, [wall]);
  const sunk = cameraOn(bare, looking(2, 0));
  assert.ok(sunk.d === RIDES && sunk.y < onStair(0, sunk.z), `${sunk.y.toFixed(2)} up, where the tread is at ${onStair(0, sunk.z).toFixed(2)}`);

  const up = make(nosings);
  const blocks = up.camBlocks;
  up.set('stair');
  assert.equal(up.clear, 0.25);
  assert.equal(up.camFloorAt(0, 3), steps.rampAt(3));
  let stop = null;
  for (const pitch of [TILT.low, -0.05, 0])
    for (let s = 0.6; s <= 5.4; s += 0.13) {
      const sight = looking(s, pitch);
      up.update({ x: 0, z: s }, sight);
      assert.ok(up.camBlocks === blocks && blocks[0] === wall && blocks.length <= 2, 'the camera’s walls, and one more at the most: in the array Explore has');
      const cam = cameraOn(up, sight);
      // Wherever it ends up, it's clear of what it's over: the treads, or the landing at the head of them.
      assert.ok(cam.y >= onStair(0, cam.z) + 0.25 && cam.y >= steps.rampAt(cam.z) + 0.2, `tilted ${pitch}, ${s.toFixed(2)} m up: ${cam.y.toFixed(2)} up over a tread at ${onStair(0, cam.z).toFixed(2)}`);
      assert.ok(cam.d > 1.2, `tilted ${pitch}, ${s.toFixed(2)} m up: the camera’s ${cam.d.toFixed(2)} m off`);
      // (Near the head of the flight the landing behind you is level, and under your eyes: nothing to stop for.)
      if (s > 3.2) continue;
      assert.equal(blocks.length, 2, `tilted ${pitch}, ${s.toFixed(2)} m up`);
      stop ??= blocks[1];
      assert.equal(blocks[1], stop, 'the one box, moved');
      assert.ok(Math.abs(stop.maxX - stop.minX - 0.6) < 1e-9 && Math.abs(stop.maxZ - stop.minZ - 0.6) < 1e-9 && stop.minX < 0 && stop.maxX > 0, JSON.stringify(stop));
      // Short of where it would have been; and no nearer than it need be: a pace further out, the line is into the treads' clearance.
      assert.ok(cam.d < RIDES - 0.2, `tilted ${pitch}, ${s.toFixed(2)} m up: the camera’s ${cam.d.toFixed(2)} m off`);
      const on = cam.d + 0.45;
      assert.ok(sight.y + sight.dy * on < steps.rampAt(s + sight.dz * on) + 0.25 + 0.02, `tilted ${pitch}, ${s.toFixed(2)} m up: stopped ${cam.d.toFixed(2)} m off with room to spare`);
    }
  // At its usual tilt there's nothing to stop it: it's well over the treads. Nor going up, at any tilt (it's below you, over the treads you've climbed).
  for (let s = 0.6; s <= 5.4; s += 0.13) {
    for (const [pitch, down] of [[TILT.usual, true], [0.6, true], [TILT.high, true], [TILT.low, false], [0, false], [TILT.usual, false]]) {
      const sight = looking(s, pitch, down);
      up.update({ x: 0, z: s }, sight);
      assert.deepEqual(blocks, [wall], `tilted ${pitch}, looking ${down ? 'down' : 'up'} it ${s.toFixed(2)} m up`);
      assert.equal(cameraOn(up, sight).d, RIDES);
    }
  }
  // Tilted low and back again, a frame at a time: there, then not. And with no line given (nobody's said), none.
  up.update({ x: 0, z: 3 }, looking(3, TILT.low));
  assert.deepEqual(blocks, [wall, stop]);
  up.update({ x: 0, z: 3 }, looking(3, TILT.usual));
  assert.deepEqual(blocks, [wall]);
  up.update({ x: 0, z: 3 }, looking(3, TILT.low));
  up.update({ x: 0, z: 3 });
  assert.deepEqual(blocks, [wall]);
  // A storey that doesn't say has none: stepped off at the foot, tilted low, the ground floor's walls are its own.
  up.update({ x: 0, z: 0.45 }, looking(0.45, TILT.low));
  assert.deepEqual([up.level, blocks.length], ['stair', 2]);
  up.update({ x: 0, z: 0.2 }, looking(0.2, TILT.low));
  assert.deepEqual([up.level, blocks], ['ground', [wall]]);
  assert.equal(up.camFloorAt(0, 3), null);
  // Zoomed out, it's stopped at the same place; zoomed in short of it, not at all.
  up.set('stair');
  const far = { ...looking(3, 0), far: 6 };
  up.update({ x: 0, z: 3 }, far);
  const there = { ...stop };
  up.update({ x: 0, z: 3 }, looking(3, 0));
  assert.deepEqual({ ...stop }, there);
  up.update({ x: 0, z: 3 }, { ...looking(3, 0), far: 1.4 });
  assert.deepEqual(blocks, [wall]);
  // A storey can say its floor is just what you walk on there (`true`): the treads themselves.
  const plain = make(true);
  plain.set('stair');
  plain.update({ x: 0, z: 2 }, looking(2, 0));
  assert.equal(plain.camBlocks.length, 2);
  const stepped = cameraOn(plain, looking(2, 0));
  assert.ok(stepped.d < RIDES && stepped.y >= onStair(0, stepped.z) + 0.2, `${stepped.y.toFixed(2)} over ${onStair(0, stepped.z).toFixed(2)}`);
  // How far it's kept off is the room's to say.
  const high = make(nosings, { clear: 0.6 });
  high.set('stair');
  high.update({ x: 0, z: 2 }, looking(2, 0));
  const lifted = cameraOn(high, looking(2, 0));
  assert.ok(lifted.y >= steps.rampAt(lifted.z) + 0.55 && lifted.d < cameraOn(up, (up.update({ x: 0, z: 2 }, looking(2, 0)), looking(2, 0))).d);

  // Of a great many walls the camera has those near you, and the stop with them: one of it, however often they're picked again.
  const posts = Array.from({ length: 60 }, (_, i) => ({ minX: 3, maxX: 3.2, minZ: i - 20, maxZ: i - 19.8 }));
  const many = storeys({
    near: { reach: 5, moved: 1 },
    levels: { stair: { rects: [square], camRects: [{ ...square, top: 9 }], camBlocks: posts, groundAt: onStair, camFloor: nosings } },
  });
  const room = many.room();
  const mine = room.camBlocks;
  const manager = { at: null, sight() { return this.at; } };
  room.update(1 / 60, manager, { x: 0, z: 1 });
  assert.equal(mine.length, 0, 'nothing for someone who isn’t in the room');
  room.enter(manager, { x: 0, z: 1 });
  for (let s = 1; s <= 3.4; s += 0.2) {
    manager.at = looking(s, TILT.low);
    room.update(1 / 60, manager, { x: 0, z: s });
    const picked = posts.filter((b) => mine.includes(b));
    assert.ok(picked.length >= 9 && picked.length <= 13 && mine.length === picked.length + 1 && mine.at(-1).name === 'floor', `${s.toFixed(1)} m up: ${picked.length} posts and ${mine.length - picked.length} more`);
    for (const b of posts) if (Math.abs((b.minZ + b.maxZ) / 2 - s) < 4) assert.ok(mine.includes(b));
    manager.at = looking(s, TILT.usual);
    room.update(1 / 60, manager, { x: 0, z: s });
    assert.equal(mine.length, picked.length);
  }
  manager.at = looking(2, TILT.low);
  room.update(1 / 60, manager, { x: 0, z: 2 });
  assert.equal(mine.at(-1).name, 'floor');
  room.leave();
  assert.equal(mine.length, 0);
});

test('the manager says where the camera’s line is, each frame, from what Explore is about to draw: your eyes, the way to the camera, how far off it rides', async () => {
  const w = world();
  const steps = flight({ x: 21, z: 3, yaw: Math.PI / 2, width: 2, steps: 20, run: 0.3, rise: 0.15, base: 0 });
  const floor = { minX: 20, maxX: 40, minZ: 0, maxZ: 6 };
  const up = storeys({
    levels: { stair: { rects: [floor], camRects: [{ ...floor, top: 9 }], camBlocks: [], groundAt: (x, z) => steps.heightAt(steps.along(x, z, 9)), camFloor: (x, z) => steps.rampAt(steps.along(x, z, 9)) } },
  });
  const it = new Interiors(w.game, w.explore, w.street, [{ id: 'stairwell', kind: 'hall', portals: [{ at: { x: 18, z: 3 }, inside: { x: 23, z: 3 } }], load: async () => ({}), build: () => up.room({ group: new Group() }) }], { fade: w.fade });
  assert.equal(await w.until(it.enter('stairwell')), true);
  assert.equal(w.explore.camBlocks, up.camBlocks);
  // Three metres up the flight, as high as its treads, facing down it: the camera's behind you, up it.
  w.walkTo(24, 3);
  w.me.walk._ground = 1.5;
  Object.assign(w.explore, { yaw: Math.PI / 2, pitch: 0, dist: 3.2 });
  const sight = it.sight();
  assert.deepEqual([sight.x, sight.y, sight.z, sight.far], [24, EYE + 1.5, 3, 3.2]);
  assert.ok(Math.abs(sight.dx - 1) < 1e-12 && Math.abs(sight.dy) < 1e-12 && Math.abs(sight.dz) < 1e-12);
  assert.equal(it.sight(), sight, 'the one object, each time');
  // Level with your eyes, that's into the treads: the frame's own clock puts the stop in the list Explore reads.
  w.tick();
  assert.equal(w.explore.camBlocks.length, 1);
  const cam = cameraOn(w.explore, it.sight());
  assert.ok(cam.d < 3 && cam.y >= steps.rampAt(cam.x - 21) + 0.2, JSON.stringify(cam));
  // Tilted as it usually is, a frame later: gone. And the way it points is the way Explore tilts and turns it.
  Object.assign(w.explore, { yaw: 0.7, pitch: 0.32 });
  w.tick();
  assert.equal(w.explore.camBlocks.length, 0);
  const tilted = it.sight();
  assert.ok(Math.abs(Math.hypot(tilted.dx, tilted.dy, tilted.dz) - 1) < 1e-12 && Math.abs(tilted.dy - Math.sin(0.32)) < 1e-12 && Math.abs(Math.atan2(tilted.dx, tilted.dz) - 0.7) < 1e-12);
  // Out again: the street's own list, untouched.
  Object.assign(w.explore, { yaw: Math.PI / 2, pitch: 0 });
  w.tick();
  assert.equal(w.explore.camBlocks.length, 1);
  assert.equal(await w.until(it.leave()), true);
  assert.equal(w.explore.camBlocks, w.street.camBlocks);
  assert.equal(w.street.camBlocks.length, 0);
  assert.equal(up.camBlocks.length, 0);
});

test('[norfolk] the hall’s foyer has three doors: two off the plaza and one off Charlotte Street, each outside the building and each leading in', () => {
  const plan = hallLobbyPlan(HALL);
  const d = defineInterior({ id: 'hall', name: 'Chrysler Hall', kind: 'foyer', portals: plan.portals, load: async () => ({}), build() {} });
  assert.deepEqual(d.portals.map((p) => p.id), ['plaza-north', 'plaza-south', 'charlotte']);
  const inside = (p, b, m = 0) => p.x > b.minX + m && p.x < b.maxX - m && p.z > b.minZ + m && p.z < b.maxZ - m;
  for (const p of d.portals) {
    assert.equal(inside(p.at, HALL), false, `${p.id}: you stand outside the walls`);
    assert.ok(distanceTo(HALL, p.at) < 0.6, `${p.id}: at the top of the steps`);
    assert.ok(inside(p.mark, HALL) && p.mark.y === FLOOR, `${p.id}: the mark is on the arcade’s paving`);
    for (const at of [p.inside, p.arrive]) assert.ok(inside(at, plan.rects[0]), `${p.id}: ${JSON.stringify(at)} is on the floor`);
    assert.ok(Math.hypot(p.inside.x - p.arrive.x, p.inside.z - p.arrive.z) <= 2.6);
    // Going in, you face away from the door you came through.
    const ahead = { x: p.at.x + Math.sin(p.at.yaw) * 3, z: p.at.z + Math.cos(p.at.yaw) * 3 };
    assert.ok(inside(ahead, HALL), `${p.id}: it faces the building`);
    assert.ok(!/office|staff|stage/i.test(p.label + p.leave));
  }
  // Nothing's fetched for someone starting on the plaza (cities/norfolk/index.js: places.plaza).
  assert.ok(distanceTo(d.bounds, { x: 30, z: 78 }) > d.loadWithin + 5);
});

test('[norfolk] it’s the public foyer only: every door reaches every other on foot, and nowhere on that floor is the auditorium or the stage end', () => {
  const plan = hallLobbyPlan(HALL);
  const built = buildHallLobby(HALL);
  for (const [what, colliders] of [['bare', plan.colliders], ['furnished', built.colliders]]) {
    const r = reach(plan.portals[0].arrive, plan.rects, colliders);
    for (const p of plan.portals) for (const at of [p.inside, p.arrive]) assert.ok(r.has(at), `${what}: ${p.id} ${JSON.stringify(at)} is reached`);
    // The tall hall between the stairs, under both flights where there's the height, and the far end of both side lobbies.
    const places = {
      'between the stairs': { x: plan.west + 4, z: plan.cz },
      'under the north flight': { x: plan.west + 4, z: plan.flights[0].head + 1 },
      'under the south flight': { x: plan.west + 4, z: plan.flights[1].head - 1 },
      'in front of the auditorium': { x: plan.lip + 1.2, z: plan.cz },
      'the north lobby’s end': { x: plan.east - 2, z: plan.north + 2.6 },
      'the south lobby’s end': { x: plan.east - 2, z: plan.south - 2.6 },
    };
    for (const [name, at] of Object.entries(places)) assert.ok(r.has(at), `${what}: ${name} is reached`);
    // Not the auditorium, not the foot of the stairs, not past the lobby's end walls, not out through the glass.
    const { core, east, west, north, south } = plan;
    for (let x = HALL.minX; x <= HALL.maxX; x += 0.2)
      for (let z = HALL.minZ; z <= HALL.maxZ; z += 0.2) {
        if (!r.has({ x, z })) continue;
        assert.ok(x < east, `${what}: (${x.toFixed(1)}, ${z.toFixed(1)}) is past the end wall`);
        assert.ok(x > west && z > north && z < south, `${what}: (${x.toFixed(1)}, ${z.toFixed(1)}) is outside the glass`);
        assert.ok(!(x > core.minX && z > core.minZ && z < core.maxZ), `${what}: (${x.toFixed(1)}, ${z.toFixed(1)}) is in the auditorium`);
      }
    // The ground floor has the first treads of each flight and no more: past them it's the other storey's.
    for (const f of plan.flights) {
      assert.ok(r.has({ x: plan.west + 4, z: f.foot + f.dir * 0.4 }), `${what}: you can step onto the stair`);
      assert.equal(r.has({ x: plan.west + 4, z: f.foot + f.dir * 1.5 }), false, `${what}: and no further on the ground floor’s walls`);
    }
    assert.ok(r.area > 450 && r.area < 1000, `${what}: ${r.area.toFixed(0)} m² of floor`);
  }
});

test('[norfolk] the camera has room behind you at each door, and keeps under the dress circle, the landings and the flights', () => {
  const plan = hallLobbyPlan(HALL);
  const top = (x, z) => Math.max(0, ...plan.camRects.filter((r) => x > r.minX && x < r.maxX && z > r.minZ && z < r.maxZ).map((r) => r.top));
  const blocked = (x, z) => plan.camBlocks.some((r) => x > r.minX && x < r.maxX && z > r.minZ && z < r.maxZ);
  const eye = plan.floor + 1.45;
  for (const p of plan.portals) {
    // (world/Explore.js: 3.2 m back and a little up, at its usual pitch.)
    for (let back = 0; back <= 3.05; back += 0.1) {
      const x = p.arrive.x - Math.sin(p.arrive.yaw) * back;
      const z = p.arrive.z - Math.cos(p.arrive.yaw) * back;
      assert.ok(top(x, z) > eye + back * 0.33 && !blocked(x, z), `${p.id}: ${back.toFixed(1)} m behind`);
    }
  }
  assert.ok(plan.camBlocks.length <= 40, 'few enough boxes to ask every frame');
  const soffit = GALLERY - 0.46;
  const { lip, cz, north, south, east, core, west, flights } = plan;
  // Under the dress circle and down the side lobbies, never above its underside.
  for (const [x, z] of [[lip + 1, cz], [lip + 3, cz - 15], [core.minX + 10, north + 3], [east - 3, south - 3]]) assert.ok(top(x, z) > eye + 1 && top(x, z) < soffit, `${x},${z}`);
  for (const f of flights) {
    const l = f.landing;
    assert.ok(top((l.minX + l.maxX) / 2, (l.minZ + l.maxZ) / 2) < soffit);
    // Under a flight, below its underside all the way along.
    for (let n = 21; n < 36; n++) {
      const z = f.foot + f.dir * (n + 0.5) * plan.run;
      assert.ok(top(west + 4, z) < FLOOR + f.under(n) + 1e-9, `step ${n}`);
      assert.ok(top(west + 4, z) > eye + 0.2, `step ${n}: and above your head`);
    }
  }
  // The tall hall is open to its ceiling.
  assert.ok(top(west + 1.2, cz - 12) > 15 && top(west + 4, cz) > 15 && top(west + 3, north + 2) > 15);
});

test('[norfolk] the fit-out is a few meshes within the foyer, none of it higher than the guards on the landings', () => {
  const built = buildHallLobby(HALL);
  const { plan } = built;
  const all = meshes(built.group);
  assert.ok(all.length >= 10 && all.length <= 18, `${all.length} meshes`);
  const triangles = all.reduce((n, m) => n + m.geometry.attributes.position.count / 3, 0);
  assert.ok(triangles < 30000, `${triangles} triangles`);
  // One material a mesh, and each is the palette's own (a shared one: world/Materials.js), not one made for the occasion.
  assert.equal(new Set(all.map((m) => m.material)).size, all.length);
  for (const m of all) {
    const surface = m.name.split(': ')[1];
    assert.equal(typeof finish[surface], 'function', m.name);
    assert.equal(m.material, finish[surface](), m.name);
  }
  // Where Norfolk has the surface already it's Norfolk's numbers to the last one, so the very material the hall
  // itself wears. (If one of Norfolk's is changed, this is where it says the interiors' copy has to follow.)
  const same = { walnut: 'walnut', brass: 'satinMetal', bronze: 'bronze', ironwork: 'galleryMetal', stone: 'concreteDeep', honed: 'coping', foliage: 'planting', lamp: 'foyerLight' };
  for (const [ours, norfolks] of Object.entries(same)) assert.equal(finish[ours](), norfolk[norfolks](), `${ours} is Norfolk’s ${norfolks}`);
  const box = new Box3().setFromObject(built.group);
  assert.ok(box.min.x >= plan.west - 0.5 && box.max.x <= plan.east + 0.4, 'between the pool front and the end walls');
  assert.ok(box.min.z >= plan.north - 0.5 && box.max.z <= plan.south + 0.5, 'between the side glass');
  assert.ok(box.min.y >= FLOOR - 1e-6 && box.max.y <= GALLERY + 1.13, `from the floor to the guards on the landings (${box.max.y.toFixed(2)})`);
  // Above the dress circle's level there's only what's on the two landings and the tops of the rails coming up to them: west of the lip.
  for (const m of all) {
    const { position } = m.geometry.attributes;
    for (let i = 0; i < position.count; i++) {
      if (position.getY(i) <= GALLERY + 1e-6) continue;
      const [x, z] = [position.getX(i), position.getZ(i)];
      assert.ok(x > plan.west && x < plan.lip - 0.1, `${m.name}: something on the dress circle, at x ${x.toFixed(2)}`);
      assert.ok(plan.flights.some((f) => z > Math.min(f.far, f.foot) - 0.1 && z < Math.max(f.far, f.foot) + 0.1), `${m.name}: something up in the air at z ${z.toFixed(2)}`);
    }
  }
  // Nothing of it stands in a doorway.
  for (const p of plan.portals)
    for (const at of [p.inside, p.arrive])
      assert.ok(!built.colliders.some((c) => at.x > c.minX - RADIUS && at.x < c.maxX + RADIUS && at.z > c.minZ - RADIUS && at.z < c.maxZ + RADIUS), `${p.id} is clear`);
  // Carpet underfoot where the carpets are, and a finger higher.
  assert.equal(built.carpets.length, 3);
  const [c] = built.carpets;
  const on = [(c.minX + c.maxX) / 2, (c.minZ + c.maxZ) / 2];
  assert.equal(built.surfaceAt(...on), 'carpet');
  assert.equal(built.surfaceAt(plan.west + 4, plan.cz), 'concrete');
  assert.ok(built.groundAt(...on) > built.groundAt(plan.west + 4, plan.cz));
  assert.ok(built.floor > FLOOR + 0.03, 'clear of the shade that’s painted on the hall’s own floor');
});

test('[norfolk] either flight is climbed to its landing and no further: a step at a time, between its rails, never onto the dress circle or off an edge', () => {
  const built = buildHallLobby(HALL);
  const { plan } = built;
  const up = built.storeys;
  const lists = [built.rects, built.colliders, built.camRects, built.camBlocks];
  const free = (at) =>
    built.rects.some((r) => at.x >= r.minX && at.x <= r.maxX && at.z >= r.minZ && at.z <= r.maxZ) &&
    !built.colliders.some((c) => at.x > c.minX - RADIUS && at.x < c.maxX + RADIUS && at.z > c.minZ - RADIUS && at.z < c.maxZ + RADIUS);
  assert.deepEqual(up.names, ['ground', 'landings']);
  assert.equal(up.level, 'ground');
  assert.ok(Math.abs(plan.rise * 36 - (GALLERY - FLOOR)) < 1e-9);

  for (const f of plan.flights) {
    built.enter();
    const x = plan.west + 4;
    const at = (s, dx = 0) => ({ x: x + dx, z: f.foot + f.dir * s });
    // Up the middle of it in short steps, as Explore carries you.
    let last = built.groundAt(x, at(-0.6).z);
    assert.ok(Math.abs(last - built.floor) < 1e-9, 'you start on the foyer’s floor');
    for (let s = -0.6; s <= f.stair.length + 2.5; s += 0.05) {
      built.update(1 / 60, null, at(s));
      assert.ok(free(at(s)), `${s.toFixed(2)} m up, on “${up.level}”: that’s somewhere you can be`);
      const y = built.groundAt(x, at(s).z);
      assert.ok(y >= last - 1e-9 && y - last <= plan.rise + 1e-9, `${s.toFixed(2)} m up: from ${last.toFixed(3)} to ${y.toFixed(3)} is one riser at the most`);
      last = y;
      if (s < STEP_ON - 0.11) assert.equal(up.level, 'ground', `${s.toFixed(2)} m up`);
      if (s > STEP_ON + 0.11) assert.equal(up.level, 'landings', `${s.toFixed(2)} m up`);
    }
    assert.equal(last, GALLERY, 'the landing is level with the dress circle');
    assert.deepEqual([built.rects, built.colliders, built.camRects, built.camBlocks], lists, 'in the same four arrays');
    assert.equal(built.groundAt(plan.west + 1.5, f.head + f.dir * 2), GALLERY, 'and so is the part of it beside the stair');

    // Everywhere you can get to up here: on the flight between its rails, or on the landing inside its guards.
    const r = reach(at(f.stair.length + 2), built.rects, built.colliders, 0.1);
    assert.ok(r.has({ x: plan.west + 1.6, z: f.far - f.dir * 1 }) && r.has(at(f.stair.length / 2)) && r.has(at(0.2)), 'the landing, the flight, and its foot');
    const span = Math.ceil(30 / 0.1);
    for (let i = -span; i <= span; i++)
      for (let j = -span; j <= span; j++) {
        const p = { x: Math.round(x / 0.1 + i) * 0.1, z: Math.round(f.foot / 0.1 + j) * 0.1 };
        if (!r.has(p)) continue;
        const s = (p.z - f.foot) * f.dir;
        const where = `(${p.x.toFixed(1)}, ${p.z.toFixed(1)})`;
        assert.ok(p.x < plan.lip - 0.15 - RADIUS + 1e-6, `${where} is through the guard along the dress circle’s lip`);
        assert.ok(p.x > plan.west + 0.16 + RADIUS - 1e-6, `${where} is through the glass`);
        assert.ok(s > -0.31 && s < f.stair.length + 4.3 - 0.08 - RADIUS + 1e-6, `${where} is off the end of the landing`);
        if (s < f.stair.length + 0.08 + RADIUS - 1e-6) assert.ok(p.x > plan.west + RAIL.west + RADIUS - 1e-6 && p.x < plan.west + RAIL.east - RADIUS + 1e-6, `${where} is outside the flight’s rails`);
        // And nothing up here takes you down but the foot of the stair.
        up.set('landings');
        up.update(p);
        assert.equal(up.level, s < STEP_ON - 0.1 ? 'ground' : 'landings', where);
      }
    up.set('landings');
    assert.ok(r.area > 30 && r.area < 60, `${r.area.toFixed(1)} m² of stair and landing`);
    assert.equal(r.has({ x, z: plan.cz }), false, 'not the foyer floor between the two flights');
    const [other] = plan.flights.filter((o) => o !== f);
    assert.equal(r.has({ x, z: other.head }), false, 'not the other flight');
    // The bench on the landing stops you there, and doesn't on the floor underneath it. (At its far end: under the rest of it is a door's vestibule.)
    const bench = { x: plan.west + 0.72, z: f.head + f.dir * 3.4 };
    assert.equal(free(bench), false);
    assert.equal(built.canLeave(), false, 'and the doors under the landing aren’t yours to use from up here');

    // The camera, stood at the head of the flight looking onto the landing: the length of the stair behind you is open to it.
    const eye = GALLERY + 1.45;
    const open = (c, y) => built.camRects.some((q) => c.x > q.minX && c.x < q.maxX && c.z > q.minZ && c.z < q.maxZ && q.top > y) && !built.camBlocks.some((q) => c.x > q.minX && c.x < q.maxX && c.z > q.minZ && c.z < q.maxZ);
    for (let back = 0; back <= 3.05; back += 0.1) assert.ok(open(at(f.stair.length + 0.5 - back), eye + back * 0.33), `${back.toFixed(1)} m behind`);
    // Stood at the glass looking out over the plaza, it has the width of the landing behind you; and it's never on the dress circle, in its slab or under it.
    for (let back = 0; back <= 3.05; back += 0.1) assert.ok(open({ x: plan.west + 0.5 + back, z: f.head + f.dir * 0.8 }, eye + back * 0.33), `${back.toFixed(1)} m in from the glass`);
    assert.ok(built.camRects.every((q) => q.maxX <= plan.lip - 0.15 + 1e-9 && q.minX >= plan.west + 0.1), 'between the glass and the dress circle’s fascia');

    // And down again.
    for (let s = f.stair.length + 2; s >= -0.6; s -= 0.05) {
      built.update(1 / 60, null, at(s));
      assert.ok(free(at(s)), `${s.toFixed(2)} m up on the way down, on “${up.level}”`);
    }
    assert.equal(up.level, 'ground');
    assert.equal(built.canLeave(), true);
    // Stepped off the stair, the camera's still behind you over its low treads: it isn't pulled in. Further up it, the flight's in its way as before.
    for (let back = 0; back <= 3.05; back += 0.1) assert.ok(open(at(0.25 + back), built.floor + 1.45 + back * 0.33), `at the foot, ${back.toFixed(1)} m behind`);
    assert.equal(open(at(4.6), 3), false);
    assert.equal(free(bench), true, 'under the landing, where its bench is overhead');
    assert.ok(Math.abs(built.groundAt(bench.x, bench.z) - built.floor) < 1e-9);
  }

  // On the ground floor, nowhere you can walk takes you upstairs but the foot of a flight: not under one, not under a landing.
  built.enter();
  const ground = reach(plan.portals[0].arrive, built.rects, built.colliders);
  let under = 0;
  for (let px = plan.west; px <= plan.lip + 1; px += 0.2)
    for (let pz = plan.north; pz <= plan.south; pz += 0.2) {
      const p = { x: Math.round(px / 0.2) * 0.2, z: Math.round(pz / 0.2) * 0.2 };
      if (!ground.has(p)) continue;
      // (Both flights are in the one line: it's the one this place is at the foot of, or under.)
      const f = plan.flights.find((o) => o.stair.along(p.x, p.z) > -1 && o.stair.along(p.x, p.z) < o.stair.length + 1);
      const s = f ? f.stair.along(p.x, p.z) : null;
      up.set('ground');
      up.update(p);
      if (s !== null && s > STEP_ON + 0.1 && s < 1) assert.equal(up.level, 'landings');
      else assert.equal(up.level, 'ground', `(${p.x.toFixed(1)}, ${p.z.toFixed(1)})`);
      if (s !== null && s > 2) {
        under++;
        assert.ok(Math.abs(built.groundAt(p.x, p.z) - built.floor) < 0.03, 'under a flight the floor is the floor');
      }
    }
  assert.ok(under > 50, `${under} places under the flights are walked on the ground floor`);
  up.set('ground');
});

// ------------------------------------------------------------------ Norfolk: Scope Arena's concourse

/** The arena's circle on the ground (plan.js: building(SCOPE_ARENA).ring, as landmarks/ScopeArena.js reads it). tests/interiors-test.mjs checks it against the built arena. */
const SCOPE = { x: -14.755, z: -37.096, r: 52.729 };
/** A place as the arena's bay sees it: how far in from the glass line along the bay's own axis, and how far along the wall. */
const inBay = (plan, a, x, z) => {
  const [dx, dz] = [x - plan.cx, z - plan.cz];
  return { depth: plan.R - (dx * Math.cos(a) + dz * Math.sin(a)), u: dx * Math.sin(a) - dz * Math.cos(a) };
};
/** The bay a place is in. */
const bayAt = (plan, x, z) => plan.bays[Math.round(plan.angleOf(x, z) / plan.step) % ARENA.BAYS];

test('[norfolk] the arena’s concourse has five ways in: the arena’s own five banks of doors, each outside the glass and each leading in', () => {
  const plan = ARENA.arenaConcoursePlan(SCOPE);
  const d = defineInterior({ id: 'arena', name: 'Scope Arena', kind: 'concourse', portals: plan.portals, load: async () => ({}), build() {} });
  assert.deepEqual(d.portals.map((p) => p.id), ['plaza-east', 'plaza', 'monticello', 'brambleton', 'east']);
  assert.deepEqual(plan.doorBays.map((b) => b.i), [4, 6, 10, 16, 22]);
  assert.deepEqual([5, 8, 11], ['door', 'stair', 'window'].map((kind) => plan.bays.filter((b) => b.kind === kind).length));
  // The footprint the map gives is points round a circle: read as the arena reads it.
  const ring = Array.from({ length: 40 }, (_, i) => [SCOPE.x + Math.cos(i * 0.157) * SCOPE.r, SCOPE.z + Math.sin(i * 0.157) * SCOPE.r]);
  const read = ARENA.circle(ring);
  assert.ok(Math.hypot(read.x - SCOPE.x, read.z - SCOPE.z) < 0.5 && Math.abs(read.r - SCOPE.r) < 0.05, JSON.stringify(read));
  assert.deepEqual(ARENA.arenaConcoursePlan(ring).portals.map((p) => p.id), d.portals.map((p) => p.id));
  // The bay that looks down the pool looks south (+z), toward the plaza.
  const pool = plan.at(plan.bays[plan.pool].a, 0);
  assert.ok(Math.abs(pool.x - SCOPE.x) < 1e-6 && Math.abs(pool.z - (SCOPE.z + SCOPE.r)) < 1e-6);

  for (const [i, p] of d.portals.entries()) {
    const b = plan.bays[plan.portals[i].bay];
    assert.equal(b.kind, 'door', `${p.id}: it’s at a bank of doors`);
    const line = plan.doorLine(b);
    assert.ok(Math.abs(plan.depthOf(p.at.x, p.at.z) + 1.5) < 1e-6, `${p.id}: you stand on the paving outside the glass`);
    assert.ok(plan.depthOf(p.mark.x, p.mark.z) < -0.5 && p.mark.y === ARENA.FLOOR, `${p.id}: the mark is on the paving in front of the doors`);
    const inside = plan.depthOf(p.inside.x, p.inside.z);
    assert.ok(inside > line + 0.8 && inside < plan.lane.from - 1, `${p.id}: inside is past both rows of doors (${inside.toFixed(2)} in; the inner row is at ${line.toFixed(2)})`);
    const arrive = plan.depthOf(p.arrive.x, p.arrive.z);
    assert.ok(arrive > plan.lane.to + 1 && arrive < plan.lane.from - 1, `${p.id}: you arrive in the middle of the way round`);
    assert.ok(Math.hypot(p.inside.x - p.arrive.x, p.inside.z - p.arrive.z) <= 3.2, `${p.id}: a few steps from the door`);
    // Going in you face the middle of the arena; arrived, you look along the concourse, not at the bowl's wall.
    assert.ok(plan.depthOf(p.at.x + Math.sin(p.at.yaw) * 3, p.at.z + Math.cos(p.at.yaw) * 3) > 1.49, `${p.id}: it faces the doors`);
    for (const ahead of [3, 6, 9]) {
      const there = plan.depthOf(p.arrive.x + Math.sin(p.arrive.yaw) * ahead, p.arrive.z + Math.cos(p.arrive.yaw) * ahead);
      assert.ok(there > plan.lane.to && there < plan.lane.from, `${p.id}: ${ahead} m ahead of you is still the concourse`);
    }
    assert.ok(!/office|staff|stage|back|\d/i.test(p.label + p.leave), `${p.id}: “${p.label}” / “${p.leave}”`);
    // Each bank is a door of its own to be near.
    assert.equal(away(d, p.at), 0);
  }
  assert.equal(d.doors.length, 5);
  // Nothing's fetched for someone starting on the plaza (cities/norfolk/index.js: places.plaza), nor for standing at
  // the glass between two banks of doors, nor on the far side of the plaza by the hall.
  assert.ok(away(d, { x: 30, z: 78 }) > d.loadWithin + 5);
  const between = plan.at(plan.bays[8].a, -2);
  assert.ok(distanceTo(d.bounds, between) === 0 && away(d, between) > d.loadWithin + 5, `${away(d, between).toFixed(1)} m from a door`);
  assert.ok(away(d, { x: 52, z: 50 }) > d.loadWithin + 5);
});

test('[norfolk] it’s the public concourse only: all the way round on foot from any door to any other, and never into the bowl, through a vestibule or out through the glass; nor further up a flight than its first treads, on the concourse’s own walls', () => {
  const plan = ARENA.arenaConcoursePlan(SCOPE);
  const built = buildArenaConcourse(SCOPE);
  const bare = plan.walls();
  assert.ok(!built.spots?.length, 'there’s nothing to press F at in here but the ways out: no door in the bowl opens');
  for (const [what, colliders] of [['bare', bare.concourse.colliders()], ['furnished', built.colliders]]) {
    const r = reach(plan.portals[0].arrive, bare.rects, colliders);
    for (const p of plan.portals) for (const at of [p.inside, p.arrive]) assert.ok(r.has(at), `${what}: ${p.id} ${JSON.stringify(at)} is reached`);
    // Every bay of the twenty-four: the way round in front of the bowl's doors, and up to the bowl's wall itself.
    for (const b of plan.bays) {
      assert.ok(r.has(plan.at(b.a, 6.9)), `${what}: bay ${b.i}, the way round`);
      assert.ok(r.has(plan.at(b.a + plan.step / 4, 8)), `${what}: bay ${b.i}, at one of the bowl’s doors`);
      // In a bay of windows, up to the benches at the glass.
      if (b.kind === 'window') assert.ok(r.has(plan.at(b.a, 2.6)), `${what}: bay ${b.i}, by the windows`);
    }
    // (Where the frames of the bowl's doors stand; your own half-width short of it is as far as you go.)
    const face = plan.lane.from;
    let deepest = 0;
    // (On the grid it was walked on.)
    const span = Math.ceil((SCOPE.r + 3) / 0.2);
    for (let i = -span; i <= span; i++)
      for (let j = -span; j <= span; j++) {
        const x = (Math.round(SCOPE.x / 0.2) + i) * 0.2;
        const z = (Math.round(SCOPE.z / 0.2) + j) * 0.2;
        if (!r.has({ x, z })) continue;
        const depth = plan.depthOf(x, z);
        const where = `${what}: (${x.toFixed(1)}, ${z.toFixed(1)}), ${depth.toFixed(2)} m in`;
        deepest = Math.max(deepest, depth);
        assert.ok(depth < face - RADIUS + 1e-6, `${where}: a shoulder is through one of the bowl’s doors`);
        assert.ok(depth > ARENA.SILL + 0.1, `${where} is out through the glass`);
        const b = bayAt(plan, x, z);
        if (b.kind === 'door') assert.ok(inBay(plan, b.a, x, z).depth > plan.doorLine(b) + 0.14, `${where} is in bay ${b.i}’s vestibule`);
      }
    assert.ok(deepest > face - 0.26 - 0.3 - 0.2, `${what}: you can walk up to the bowl’s wall (${deepest.toFixed(2)} m in, of ${face})`);
    for (const f of plan.flights) {
      /** A place `up` metres up it from its foot, `depth` in from the glass line. */
      const on = (up, depth = ARENA.STAIR.at) => plan.at(f.a, depth, f.foot * (f.half - up));
      // You can step onto its first treads, between its rails: that's the way up. The rest of it is another storey's.
      assert.ok(r.has(on(-0.6)) && r.has(on(0.2)) && r.has(on(ARENA.STEP_ON + 0.3)), `${what}: bay ${f.bay}, the foot of the flight`);
      for (let up = 1.4; up <= f.length; up += 0.35)
        for (const depth of [ARENA.STAIR.at - 1, ARENA.STAIR.at, ARENA.STAIR.at + 1]) assert.equal(r.has(on(up, depth)), false, `${what}: bay ${f.bay}’s flight is climbed on the concourse’s walls (${up.toFixed(1)} up)`);
      // Not onto them from either side, nor into the strip between the flight and the glass.
      for (let up = 0; up <= f.length; up += 0.35)
        for (const depth of [1.3, ARENA.RAILS.out - 0.1, ARENA.RAILS.in + 0.1]) assert.equal(r.has(on(up, depth)), false, `${what}: bay ${f.bay}, beside the flight ${depth} m in`);
      // But past its foot, the concourse goes on.
      assert.ok(r.has(plan.at(f.a, 6.2, f.foot * (f.half + 2))), `${what}: bay ${f.bay}, beside the foot of the flight`);
    }
    assert.ok(r.area > 1400 && r.area < 2500, `${what}: ${r.area.toFixed(0)} m² of floor`);
  }
});

test('[norfolk] in the ring the camera keeps under the deck, and is only given the walls near you: picked as you go in, again as you move, and dropped as you leave', () => {
  const built = buildArenaConcourse(SCOPE);
  const { plan } = built;
  const blocks = built.camBlocks;
  assert.equal(blocks.length, 0, 'none before you’re in');
  built.update(1 / 60, null, plan.portals[0].arrive);
  assert.equal(blocks.length, 0, 'nor for someone outside at the doors');
  const eye = built.floor + 1.45;
  const [roof] = built.camRects;
  assert.ok(roof.top < ARENA.DECK && roof.top > eye + 1.5, `the deck is at ${ARENA.DECK}; the camera’s kept under ${roof.top}`);
  const blocked = (x, z) => blocks.some((r) => x > r.minX && x < r.maxX && z > r.minZ && z < r.maxZ);
  /** All of the concourse's walls as the camera has them. */
  const all = built.walls.concourse.camera();
  /** How far off a box is, east–west or north–south whichever is more: what "near" goes by. */
  const off = (b, p) => Math.max(0, b.minX - p.x, p.x - b.maxX, b.minZ - p.z, p.z - b.maxZ);
  for (const p of plan.portals) {
    built.enter(null, p.arrive);
    assert.equal(built.camBlocks, blocks, 'the one list, changed in place (it’s the one Explore was handed)');
    assert.ok(blocks.length > 20 && blocks.length <= 110, `${p.id}: ${blocks.length} boxes for the camera to ask`);
    // Every wall as near as the camera can ever be to you (6 m: world/Explore.js) is among them, and none is from further round the arena.
    for (const b of all) {
      const d = distanceTo(b, p.arrive);
      if (d < 9) assert.ok(blocks.includes(b), `${p.id}: a wall ${d.toFixed(1)} m off was left out`);
    }
    assert.ok(blocks.every((b) => off(b, p.arrive) < 9), `${p.id}: a wall more than 9 m off was kept`);
    // (world/Explore.js: 3.2 m back and a little up, at its usual pitch.)
    for (let back = 0; back <= 3.05; back += 0.1) {
      const x = p.arrive.x - Math.sin(p.arrive.yaw) * back;
      const z = p.arrive.z - Math.cos(p.arrive.yaw) * back;
      assert.ok(roof.top > eye + back * 0.33 && !blocked(x, z) && x > roof.minX && x < roof.maxX && z > roof.minZ && z < roof.maxZ, `${p.id}: ${back.toFixed(1)} m behind`);
    }
    // A step or two: the same boxes. Round to the next bay: the walls there.
    const kept = [...blocks];
    built.update(1 / 60, null, { x: p.arrive.x + 0.8, z: p.arrive.z - 0.8 });
    assert.deepEqual(blocks, kept);
    const on = plan.at(plan.bays[p.bay].a + plan.step * 1.5, 6.9);
    built.update(1 / 60, null, on);
    assert.ok(blocks.length > 20 && blocks.every((b) => off(b, on) < 9) && blocks.some((b) => !kept.includes(b)), `${p.id}: picked again a bay and a half on`);
    // However you've moved since they were picked, every wall within 6.5 m of you is still among them.
    for (const [dx, dz] of [[1.9, 1.9], [-1.9, 1.9], [1.9, -1.9], [-1.9, -1.9]]) {
      const moved = { x: on.x + dx, z: on.z + dz };
      built.update(1 / 60, null, moved);
      for (const b of all) if (distanceTo(b, moved) < 6.5) assert.ok(blocks.includes(b), `${p.id}: moved ${dx}, ${dz}`);
    }
    built.leave();
    assert.equal(blocks.length, 0);
    built.update(1 / 60, null, on);
    assert.equal(blocks.length, 0, 'and not picked for someone who’s left');
  }
  // The camera's walls are the walker's, cut coarser: fewer of them, and nowhere that the walker can stand.
  assert.ok(all.length < built.colliders.length / 2, `${all.length} for the camera, ${built.colliders.length} for walking`);
});

test('[norfolk] the concourse’s fit-out is a few meshes between the bowl’s wall and the glass, on its two floors, with a shut door in every one of the bowl’s portals on both', () => {
  const built = buildArenaConcourse(SCOPE);
  const { plan } = built;
  const all = meshes(built.group);
  assert.ok(all.length >= 10 && all.length <= 18, `${all.length} meshes`);
  const triangles = all.reduce((n, m) => n + m.geometry.attributes.position.count / 3, 0);
  assert.ok(triangles < 70000, `${triangles} triangles`);
  // One material a mesh, and each is the palette's own (a shared one: world/Materials.js), as the hall's foyer's are.
  assert.equal(new Set(all.map((m) => m.material)).size, all.length);
  for (const m of all) {
    const surface = m.name.split(': ')[1];
    assert.equal(typeof finish[surface], 'function', m.name);
    assert.equal(m.material, finish[surface](), m.name);
  }
  const box = new Box3().setFromObject(built.group);
  assert.ok(box.min.y >= ARENA.FLOOR - 1e-6 && box.max.y <= ARENA.GALLERY + ARENA.REVEAL.high + 1e-6, `from the floor to the heads of the gallery’s portals (${box.min.y.toFixed(2)} to ${box.max.y.toFixed(2)})`);
  // Every corner of every piece: not behind the bowl's wall, not outside the glass, and downstairs not in a vestibule
  // (which is the arena's own, with its own floor and mats). Under the deck or on it, and nothing in the deck itself
  // but the rails that climb through its wells; upstairs, nothing nearer the glass than the gallery's handrail.
  const upstairs = (y) => y > ARENA.DECK + 1e-6;
  for (const m of all) {
    const { position } = m.geometry.attributes;
    for (let i = 0; i < position.count; i++) {
      const [x, y, z] = [position.getX(i), position.getY(i), position.getZ(i)];
      const depth = plan.depthOf(x, z);
      assert.ok(depth <= ARENA.BOWL && depth >= ARENA.SILL - 0.06, `${m.name}: a corner ${depth.toFixed(2)} m in`);
      const b = bayAt(plan, x, z);
      if (!upstairs(y) && b.kind === 'door' && Math.abs(inBay(plan, b.a, x, z).u) < 6) assert.ok(depth > plan.doorLine(b) + 0.1, `${m.name}: a corner in bay ${b.i}’s vestibule, ${depth.toFixed(2)} m in`);
      if (upstairs(y)) assert.ok(depth > ARENA.GUARD.at - 0.06, `${m.name}: something beyond the gallery’s handrail, ${depth.toFixed(2)} m in`);
      if (upstairs(y) && y < ARENA.GALLERY - 0.02) {
        // (And the floor that's laid at the head of each flight, as thick as a tread: its corners are its outline's.)
        const landing = /stone/.test(m.name) && plan.flights.some((f) => f.landing.some(([lx, lz]) => Math.hypot(lx - x, lz - z) < 1e-4)) && y > ARENA.GALLERY - ARENA.STAIR.thick - 1e-6;
        assert.ok(b.kind === 'stair' && (landing || (depth > ARENA.WELL.from && depth < ARENA.WELL.to && /bronze|brass/.test(m.name))), `${m.name}: something in the deck, ${depth.toFixed(2)} m in at ${y.toFixed(2)}`);
      }
    }
  }
  // The bowl's doors: a pair in each of its forty-eight portals on each floor, every leaf standing in the plane of the wall (shut).
  const leaves = all.find((m) => m.name.endsWith(': doorLeaf')).geometry.attributes.position;
  for (const [floor, y0, face, high, wide] of [
    ['the concourse', ARENA.FLOOR, ARENA.PORTAL.at - ARENA.PORTAL.deep / 2, ARENA.PORTAL.high, ARENA.PORTAL.wide],
    ['the gallery', ARENA.GALLERY, ARENA.REVEAL.at - ARENA.REVEAL.deep / 2, ARENA.REVEAL.high, ARENA.REVEAL.wide],
  ]) {
    const portals = new Set();
    for (let i = 0; i < leaves.count; i++) {
      const [x, y, z] = [leaves.getX(i), leaves.getY(i), leaves.getZ(i)];
      if (upstairs(y) !== (floor === 'the gallery')) continue;
      const depth = plan.depthOf(x, z);
      assert.ok(Math.abs(depth - face) < 0.12, `${floor}: a door leaf stands ${depth.toFixed(2)} m in: the wall’s face is at ${face}`);
      assert.ok(y >= y0 - 1e-6 && y <= y0 + high + 1e-6, `${floor}: and fits under the portal’s head`);
      const along = plan.angleOf(x, z) / (plan.step / 2) - 0.5;
      assert.ok(Math.abs(along - Math.round(along)) * (plan.step / 2) * (plan.R - face) < wide / 2, `${floor}: and within its width`);
      portals.add(((Math.round(along) % 48) + 48) % 48);
    }
    assert.equal(portals.size, 48, floor);
  }
  // The gallery's handrail, where the arena's own posts stand: all the way round, at a hand's height.
  const brass = all.find((m) => m.name.endsWith(': brass')).geometry.attributes.position;
  const railed = new Set();
  for (let i = 0; i < brass.count; i++) {
    const [x, y, z] = [brass.getX(i), brass.getY(i), brass.getZ(i)];
    if (Math.abs(plan.depthOf(x, z) - ARENA.GUARD.at) < 0.06 && y > ARENA.GALLERY + ARENA.GUARD.high - 1e-6 && y < ARENA.GALLERY + ARENA.GUARD.high + 0.09) railed.add(Math.round(plan.angleOf(x, z) / (plan.step / 8)) % 192);
  }
  assert.equal(railed.size, 192, 'a length of it to every pane of the upper glass');
  // Nothing of it stands where you come in.
  for (const p of plan.portals)
    for (const at of [p.inside, p.arrive])
      assert.ok(!built.colliders.some((c) => at.x > c.minX - RADIUS && at.x < c.maxX + RADIUS && at.z > c.minZ - RADIUS && at.z < c.maxZ + RADIUS), `${p.id} is clear`);
  // Carpet underfoot down the middle of the way round, and a finger higher.
  const on = plan.at(0.3, (ARENA.RUNNER.from + ARENA.RUNNER.to) / 2);
  const off = plan.at(0.3, 3);
  assert.equal(built.surfaceAt(on.x, on.z), 'carpet');
  assert.equal(built.surfaceAt(off.x, off.z), 'concrete');
  assert.ok(built.groundAt(on.x, on.z) > built.groundAt(off.x, off.z));
  assert.ok(built.floor > ARENA.FLOOR + 0.03 && built.floor === plan.floor, 'clear of the shade that’s painted on the arena’s own floor');
  // And on the gallery's, laid on its deck.
  built.storeys.set('gallery');
  assert.deepEqual([built.surfaceAt(on.x, on.z), built.surfaceAt(off.x, off.z), built.groundAt(off.x, off.z)], ['carpet', 'concrete', ARENA.GALLERY]);
  assert.ok(built.groundAt(on.x, on.z) > ARENA.GALLERY && built.groundAt(on.x, on.z) < ARENA.GALLERY + 0.05);
  built.storeys.reset();
});

test('[norfolk] each of the arena’s eight flights is climbed from the concourse to the gallery, a step at a time between its rails; the gallery is walked all the way round, and never through its handrail, into a well or into the bowl', () => {
  const built = buildArenaConcourse(SCOPE);
  const { plan } = built;
  const up = built.storeys;
  assert.deepEqual(plan.flights.map((f) => f.bay), [3, 5, 9, 11, 15, 17, 21, 23]);
  assert.deepEqual(up.names, ['concourse', 'gallery', ...plan.flights.map((f) => `stairs-${f.bay}`)]);
  assert.ok(Math.abs(plan.rise * ARENA.STAIR.steps - ARENA.GALLERY) < 1e-9);
  const lists = [built.rects, built.colliders, built.camRects, built.camBlocks];
  // (The walls are a couple of thousand boxes to a storey: sorted into squares, as reach() has them.)
  const SIDE = 2;
  let sorted = null;
  let source = null;
  const free = (at) => {
    if (source !== up.level) {
      source = up.level;
      sorted = new Map();
      for (const c of built.colliders)
        for (let i = Math.floor((c.minX - RADIUS) / SIDE); i <= Math.floor((c.maxX + RADIUS) / SIDE); i++)
          for (let j = Math.floor((c.minZ - RADIUS) / SIDE); j <= Math.floor((c.maxZ + RADIUS) / SIDE); j++) {
            const k = `${i},${j}`;
            if (!sorted.has(k)) sorted.set(k, []);
            sorted.get(k).push(c);
          }
    }
    return !(sorted.get(`${Math.floor(at.x / SIDE)},${Math.floor(at.z / SIDE)}`) ?? []).some((c) => at.x > c.minX - RADIUS && at.x < c.maxX + RADIUS && at.z > c.minZ - RADIUS && at.z < c.maxZ + RADIUS);
  };
  const open = (c, y) => built.camRects.some((q) => c.x > q.minX && c.x < q.maxX && c.z > q.minZ && c.z < q.maxZ && q.top > y) && !built.camBlocks.some((q) => c.x > q.minX && c.x < q.maxX && c.z > q.minZ && c.z < q.maxZ);
  const eye = 1.45;
  let round = null;

  for (const f of plan.flights) {
    /** A place `s` metres up the flight from its foot, `depth` in from the glass line. */
    const on = (s, depth = ARENA.STAIR.at) => plan.at(f.a, depth, f.foot * (f.half - s));
    const head = f.length - ARENA.STEP_OFF;
    built.enter(null, on(-1.5));
    assert.deepEqual([up.level, built.canLeave()], ['concourse', true]);
    let last = built.groundAt(on(-1.5).x, on(-1.5).z);
    assert.ok(Math.abs(last - built.floor) < 1e-9, 'you start on the concourse’s floor');
    for (let s = -1.5; s <= f.length + 1.5; s += 0.05) {
      const at = on(s);
      built.update(1 / 60, null, at);
      assert.ok(free(at), `bay ${f.bay}, ${s.toFixed(2)} m up, on “${up.level}”: that’s somewhere you can be`);
      const y = built.groundAt(at.x, at.z);
      assert.ok(y >= last - 1e-9 && y - last <= plan.rise + 1e-9, `bay ${f.bay}, ${s.toFixed(2)} m up: from ${last.toFixed(3)} to ${y.toFixed(3)} is one riser at the most`);
      last = y;
      if (s < ARENA.STEP_ON - 0.11) assert.equal(up.level, 'concourse', `${s.toFixed(2)} m up`);
      else if (s > ARENA.STEP_ON + 0.11 && s < head - 0.11) assert.equal(up.level, f.level, `${s.toFixed(2)} m up`);
      else if (s > head + 0.11) assert.equal(up.level, 'gallery', `${s.toFixed(2)} m up`);
      if (up.level !== 'concourse') assert.equal(built.canLeave(), false, 'the doors are the concourse’s');
      // Half-way up, the camera's behind you in the well, as high as it rides; it isn't let out under the deck at that height.
      if (Math.abs(s - 5) < 0.02) {
        for (let back = 0; back <= 3.05; back += 0.1) assert.ok(open(on(s - back), y + eye + back * 0.33), `bay ${f.bay}: ${back.toFixed(1)} m behind you on the flight`);
        assert.equal(open(on(s, 7), y + eye + 0.5), false, 'over the concourse beside the well, that’s in the deck');
        // (Its room in the well is rows of boxes, cut fine: past the well is the deck.)
        assert.ok(built.camRects.length <= 110 && built.camBlocks.length <= 110, `${built.camRects.length} rooms and ${built.camBlocks.length} walls for the camera on a flight`);
      }
    }
    assert.equal(last, ARENA.GALLERY, 'the gallery');
    assert.deepEqual([built.rects, built.colliders, built.camRects, built.camBlocks], lists, 'in the same four arrays');
    assert.ok(built.camRects.length === 1 && built.camRects[0].top < ARENA.SPRING && built.camRects[0].top > ARENA.GALLERY + eye + 1.2 && built.camBlocks.length <= 110, 'the camera’s kept under where the bowl leans out');
    // Come up, the camera's over the flight behind you.
    for (let back = 0; back <= 3.05; back += 0.1) assert.ok(open(on(f.length + 1.5 - back), ARENA.GALLERY + eye + back * 0.33), `bay ${f.bay}: ${back.toFixed(1)} m behind you at the head`);

    // The gallery is one floor, flights and all: walked once, from the head of the first.
    if (!round) {
      round = reach(on(f.length + 1.5), built.rects, built.colliders);
      const inner = ARENA.REVEAL.at - ARENA.REVEAL.deep / 2;
      for (const b of plan.bays) {
        assert.ok(round.has(plan.at(b.a, 6.9)), `bay ${b.i}, the way round`);
        assert.ok(round.has(plan.at(b.a + plan.step / 4, 8.2)), `bay ${b.i}, at one of the bowl’s doors`);
        // Out to the handrail wherever there's floor: over the doors and by the windows.
        if (b.kind !== 'stair') assert.ok(round.has(plan.at(b.a, 2.2)), `bay ${b.i}, at the handrail`);
      }
      for (const g of plan.flights) {
        const place = (s, depth = ARENA.STAIR.at) => plan.at(g.a, depth, g.foot * (g.half - s));
        assert.ok(round.has(place(g.length + 0.6)) && round.has(place(4)) && round.has(place(0.4)), `bay ${g.bay}: its head, and down it`);
        // Past the guard over its foot, the gallery goes on.
        assert.ok(round.has(place(-1.2)), `bay ${g.bay}: the gallery beyond its well`);
      }
      const span = Math.ceil((SCOPE.r + 3) / 0.2);
      let [nearest, deepest] = [Infinity, 0];
      for (let i = -span; i <= span; i++)
        for (let j = -span; j <= span; j++) {
          const x = (Math.round(SCOPE.x / 0.2) + i) * 0.2;
          const z = (Math.round(SCOPE.z / 0.2) + j) * 0.2;
          if (!round.has({ x, z })) continue;
          const depth = plan.depthOf(x, z);
          const where = `(${x.toFixed(1)}, ${z.toFixed(1)}), ${depth.toFixed(2)} m in`;
          nearest = Math.min(nearest, depth);
          deepest = Math.max(deepest, depth);
          assert.ok(depth > ARENA.GUARD.at + RADIUS - 1e-6, `${where} is through the gallery’s handrail`);
          assert.ok(depth < inner - RADIUS + 1e-6, `${where}: a shoulder is in the bowl’s wall`);
          // In a bay with a flight: over its well there's nowhere to stand but on the flight, between its rails, no lower than its foot.
          const b = bayAt(plan, x, z);
          if (b.kind !== 'stair') continue;
          const g = plan.flights.find((o) => o.bay === b.i);
          const mine = inBay(plan, b.a, x, z);
          const s = g.half - g.foot * mine.u;
          if (s < -0.4 || s > g.length || mine.depth > ARENA.WELL.to + 0.3) continue;
          assert.ok(mine.depth > ARENA.RAILS.out + RADIUS - 1e-6 && mine.depth < ARENA.RAILS.in - RADIUS + 1e-6 && s > -0.4 + RADIUS - 1e-6, `${where}: in bay ${b.i}’s well, ${s.toFixed(2)} m along it`);
        }
      assert.ok(nearest < ARENA.GUARD.at + RADIUS + 0.45 && deepest > inner - RADIUS - 0.45, `from the handrail (${nearest.toFixed(2)} m in) to the bowl’s wall (${deepest.toFixed(2)})`);
      assert.ok(round.area > 1700 && round.area < 2600, `${round.area.toFixed(0)} m² of gallery`);
    }

    // And down again. Stepped onto the flight, the camera's behind you over the gallery; stepped off it, over the low treads.
    for (let s = f.length + 1.5; s >= -1.5; s -= 0.05) {
      const at = on(s);
      built.update(1 / 60, null, at);
      assert.ok(free(at), `bay ${f.bay}, ${s.toFixed(2)} m up on the way down, on “${up.level}”`);
      const y = built.groundAt(at.x, at.z);
      if (Math.abs(s - (head - 0.25)) < 0.02) {
        assert.equal(up.level, f.level);
        for (let back = 0; back <= 3.05; back += 0.1) assert.ok(open(on(s + back), y + eye + back * 0.33), `bay ${f.bay}: ${back.toFixed(1)} m behind you, stepping down`);
      }
      if (Math.abs(s - 0.25) < 0.02) {
        assert.equal(up.level, 'concourse');
        for (let back = 0; back <= 3.05; back += 0.1) assert.ok(open(on(s + back), y + eye + back * 0.33), `bay ${f.bay}: ${back.toFixed(1)} m behind you at the foot`);
      }
    }
    assert.deepEqual([up.level, built.canLeave()], ['concourse', true]);
    assert.ok(Math.abs(built.groundAt(on(-1.5).x, on(-1.5).z) - built.floor) < 1e-9);
    built.leave();
  }
});

test('[norfolk] round each of the arena’s wells and up each flight, you’re stopped at the rail that’s drawn: the walls are cut along the lines its posts stand on', () => {
  const built = buildArenaConcourse(SCOPE);
  const { plan } = built;
  const walls = built.walls.gallery.colliders();
  // What's drawn: every post of every guard is a post in the picture, standing on the gallery's floor where the plan has it.
  const bronze = meshes(built.group).find((m) => m.name.endsWith(': bronze')).geometry.attributes.position;
  const posts = new Map();
  for (let i = 0; i < bronze.count; i++) {
    const k = `${Math.round(bronze.getX(i) / 0.1)},${Math.round(bronze.getZ(i) / 0.1)}`;
    const [low, high] = posts.get(k) ?? [Infinity, -Infinity];
    posts.set(k, [Math.min(low, bronze.getY(i)), Math.max(high, bronze.getY(i))]);
  }
  /** The post drawn at a place, if there's one: how high its foot and its head are. */
  const postAt = (x, z) => {
    for (const [dx, dz] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) {
      const found = posts.get(`${Math.round(x / 0.1) + dx},${Math.round(z / 0.1) + dz}`);
      if (found) return found;
    }
    return null;
  };
  let [nearest, furthest, tried] = [Infinity, 0, 0];
  for (const f of plan.flights) {
    assert.deepEqual([f.rails.guard.length, f.rails.head.length, f.rails.inner.length, f.rails.outer.length], [12, 2, 12, 2]);
    for (const [name, line] of [['guard', f.rails.guard], ['head', f.rails.head]])
      for (const [x, y, z] of line) {
        const post = postAt(x, z);
        assert.ok(y === ARENA.GALLERY && post && post[0] <= ARENA.GALLERY + 1e-6 && Math.abs(post[1] - ARENA.GALLERY - ARENA.GUARD.high) < 0.06, `bay ${f.bay}: a post of its ${name}, ${JSON.stringify(post)}`);
      }
    for (const [i, [x, y, z]] of f.rails.inner.entries()) {
      const post = postAt(x, z);
      const tread = f.stair.tread(i * 2, 0).y;
      assert.ok(Math.abs(y - tread) < 1e-9 && post && post[0] <= tread + 1e-6 && post[1] > tread + 1, `bay ${f.bay}: a post of its own rail on tread ${i * 2}, ${JSON.stringify(post)}`);
    }
    // The guard runs from the gallery's handrail round the well to the head of the flight's own rail; the other from the handrail to the head of the arena's.
    const [first, last] = [f.rails.guard[0], f.rails.guard.at(-1)];
    assert.ok(Math.abs(plan.depthOf(first[0], first[2]) - ARENA.GUARD.at) < 1e-6 && Math.hypot(last[0] - f.rails.inner.at(-1)[0], last[2] - f.rails.inner.at(-1)[2]) < 1e-9);
    assert.ok(Math.abs(plan.depthOf(f.rails.head[0][0], f.rails.head[0][2]) - ARENA.GUARD.at) < 1e-6 && Math.abs(f.stair.along(f.rails.head[1][0], f.rails.head[1][2], 9) - (f.length - ARENA.STAIR.run / 2)) < 1e-9);
    // Along the well's inner edge it stands on the edge of the deck, not out over the gallery's floor.
    for (const [x, , z] of f.rails.guard.slice(4, 11)) assert.ok(Math.abs(plan.depthOf(x, z) - ARENA.WELL.to - ARENA.RAIL.guard / 2) < 1e-6);

    // Walked straight at, from the side you can be on: stopped touching it, or a row's height short at the most.
    const middle = plan.at(f.a, (ARENA.WELL.from + ARENA.WELL.to) / 2);
    for (const [name, line, wide, inwards] of [['guard', f.rails.guard, ARENA.RAIL.guard, false], ['head', f.rails.head, ARENA.RAIL.guard, false], ['inner', f.rails.inner, ARENA.RAIL.stair, true], ['outer', f.rails.outer, ARENA.RAIL.stair, true]])
      for (let i = 1; i < line.length; i++) {
        const [a, b] = [[line[i - 1][0], line[i - 1][2]], [line[i][0], line[i][2]]];
        const run = Math.hypot(b[0] - a[0], b[1] - a[1]);
        // (A length too short to walk at squarely, with a corner either side of you, is the join of two that are tried.)
        if (run < 0.5) continue;
        const [tx, tz] = [(b[0] - a[0]) / run, (b[1] - a[1]) / run];
        // (The short one at the head of the arena's rail is between the handrail and the end of that rail, which runs on a hand past its last post: there's a shoulder's width of it to walk at.)
        const places = run < 1.6 ? [run * 0.45] : Array.from({ length: Math.floor((run - 1.4) / 0.45) + 1 }, (_, n) => 0.7 + n * 0.45);
        for (const s of places) {
          const at = [a[0] + tx * s, a[1] + tz * s];
          // On a flight you're between its rails; on the gallery you're anywhere but in the well.
          const to = inwards ? f.stair.place(f.stair.along(at[0], at[1], 9), 0) : middle;
          const side = Math.sign((to.x - at[0]) * -tz + (to.z - at[1]) * tx) * (inwards ? 1 : -1);
          const d = stoppedAt(walls, at, -tz * side, tx * side, 0.7);
          tried++;
          nearest = Math.min(nearest, d - wide / 2);
          furthest = Math.max(furthest, d - wide / 2);
          assert.ok(d >= RADIUS + wide / 2 - 0.003 && d <= RADIUS + wide / 2 + 0.085, `bay ${f.bay}: stopped ${d.toFixed(3)} m from the middle of its ${name}, ${s.toFixed(2)} m along length ${i} (touching it is ${(RADIUS + wide / 2).toFixed(2)})`);
        }
      }
  }
  assert.ok(tried > 8 * 30 && nearest >= RADIUS - 0.003 && furthest <= RADIUS + 0.085, `${tried} places: your shoulder from touching the rail to ${((furthest - RADIUS) * 100).toFixed(1)} cm off it`);
  // And at the gallery's own handrail, all the way round: the rail that's drawn on the arena's posts, in from the upper glass.
  const brass = meshes(built.group).find((m) => m.name.endsWith(': brass')).geometry.attributes.position;
  let [inner, outer] = [-Infinity, Infinity];
  for (let i = 0; i < brass.count; i++) {
    const depth = plan.depthOf(brass.getX(i), brass.getZ(i));
    if (brass.getY(i) < ARENA.GALLERY + ARENA.GUARD.high - 1e-6 || Math.abs(depth - ARENA.GUARD.at) > 0.1) continue;
    [inner, outer] = [Math.max(inner, depth), Math.min(outer, depth)];
  }
  assert.ok(inner > ARENA.GUARD.at + 0.03 && inner < ARENA.GUARD.at + 0.06 && outer < ARENA.GUARD.at - 0.03, `the handrail’s drawn from ${outer.toFixed(3)} to ${inner.toFixed(3)} m in`);
  let [close, wide] = [Infinity, 0];
  for (let a = 0.011; a < Math.PI * 2; a += Math.PI / 96) {
    // (Not where a flight's well is in the way: there it's behind the arena's rail.)
    const b = plan.bays[Math.round(a / plan.step) % ARENA.BAYS];
    if (b.kind === 'stair' && Math.abs(a - b.a) < 0.1) continue;
    const at = plan.at(a, ARENA.GUARD.at);
    const d = stoppedAt(walls, [at.x, at.z], -Math.cos(a), -Math.sin(a), 0.9);
    [close, wide] = [Math.min(close, d), Math.max(wide, d)];
    assert.ok(d >= RADIUS + inner - ARENA.GUARD.at - 0.012 && d <= RADIUS + inner - ARENA.GUARD.at + 0.125, `stopped ${d.toFixed(3)} m from the middle of the handrail at ${((a * 180) / Math.PI).toFixed(0)}°`);
  }
  assert.ok(wide - close < 0.13, `from ${close.toFixed(3)} to ${wide.toFixed(3)} m off it, round the arena`);
  // A few thousand boxes of rail in all, and none of them the camera's: it's free over a well, and has the upper glass for the handrail.
  const rails = walls.filter((c) => c.name === 'rail');
  const handrail = walls.filter((c) => c.name === 'handrail');
  assert.ok(rails.length > 1500 && rails.length < 3200 && handrail.length > 800 && handrail.length < 2200 && walls.length < 5200, `${rails.length} and ${handrail.length} of ${walls.length}`);
  assert.equal(built.walls.gallery.camera().filter((c) => c.name === 'rail' || c.name === 'handrail').length, 0);
  // The first treads of each flight, on the concourse: between the cheeks, stopped as near.
  const lower = built.walls.concourse.colliders();
  for (const f of plan.flights)
    for (const [side, to] of [[ARENA.RAILS.out + 0.04 - ARENA.STAIR.at, 1], [ARENA.RAILS.in - 0.04 - ARENA.STAIR.at, -1]]) {
      const at = f.stair.place(0.8, f.inner * side);
      const across = f.stair.place(0.8, f.inner * (side + to));
      const d = stoppedAt(lower, [at.x, at.z], across.x - at.x, across.z - at.z, 0.7);
      assert.ok(d >= RADIUS - 0.003 && d <= RADIUS + 0.105, `bay ${f.bay}: stopped ${d.toFixed(3)} m from the side of its first treads`);
    }
});

test('[norfolk] on the arena’s flights the camera keeps off the treads and out of the deck, however it’s tilted and wherever it’s turned; at its usual tilt it rides where it did', () => {
  const built = buildArenaConcourse(SCOPE);
  const { plan } = built;
  const up = built.storeys;
  const manager = { at: null, sight() { return this.at; } };
  /** Is there deck at a place: the gallery's floor, which is everywhere in from the fascia but in the wells. */
  const decked = (x, z) => {
    const depth = plan.depthOf(x, z);
    if (depth < 0.07) return false;
    if (depth < ARENA.WELL.from + 0.02 || depth > ARENA.WELL.to) return true;
    const a = plan.angleOf(x, z);
    return !plan.flights.some((f) => a > Math.min(f.over, f.head) && a < Math.max(f.over, f.head));
  };
  let [stops, least] = [0, Infinity];
  for (const f of plan.flights) {
    const on = (s, side = 0) => f.stair.place(s, side);
    /** What's solid under a place over this flight or behind its head: how high. */
    const under = (x, z) => {
      const s = f.stair.along(x, z, 0.02);
      if (s === null) return null;
      return s > f.length ? ARENA.GALLERY : s >= 0 ? f.stair.heightAt(s) : built.floor;
    };
    const check = (what, cam) => {
      const solid = under(cam.x, cam.z);
      if (solid !== null) {
        least = Math.min(least, cam.y - solid);
        assert.ok(cam.y >= solid + 0.2, `bay ${f.bay}, ${what}: the camera’s ${cam.y.toFixed(2)} up, over ${solid.toFixed(2)}`);
      }
      // In the deck: between its underside and a hand over the gallery's floor, where there is deck.
      assert.ok(!(decked(cam.x, cam.z) && cam.y > ARENA.DECK - 0.1 && cam.y < ARENA.GALLERY + 0.2), `bay ${f.bay}, ${what}: the camera’s in the deck, ${cam.y.toFixed(2)} up and ${plan.depthOf(cam.x, cam.z).toFixed(2)} m in`);
    };
    const frame = (s, side, yaw, pitch, far = RIDES) => {
      const at = on(s, side);
      // (A frame with no line first: which storey you're on is where you are, and how high your eyes are is that storey's ground.)
      manager.at = null;
      built.update(1 / 60, manager, at);
      manager.at = sightFrom(at.x, at.z, built.groundAt(at.x, at.z), yaw, pitch, far);
      built.update(1 / 60, manager, at);
      return cameraOn(built, manager.at);
    };
    built.enter(manager, on(f.length + 1.5));
    built.storeys.set('gallery', on(f.length + 1.5));
    // Down it, looking where you're going: the camera's behind you, up the flight, then over the gallery's floor.
    for (const pitch of [TILT.low, -0.05, 0.05, 0.14, TILT.usual]) {
      built.storeys.set('gallery', on(f.length + 1.5));
      for (let s = f.length + 1.5; s >= -1.5; s -= 0.05) {
        const cam = frame(s, 0, f.stair.yaw, pitch);
        if (built.camBlocks.at(-1)?.name === 'floor') stops++;
        check(`${s.toFixed(2)} m up, coming down tilted ${pitch}`, cam);
        // At its usual tilt nothing's stood in its way on the flight: it rides as far behind you as it did.
        if (pitch === TILT.usual && s > 0.5 && s < f.length - 0.6) assert.ok(up.level === f.level && built.camBlocks.at(-1)?.name !== 'floor' && cam.d > RIDES - 1e-9, `bay ${f.bay}: ${s.toFixed(2)} m up at the usual tilt, the camera’s ${cam.d.toFixed(2)} m off`);
        // Tilted low on the flight it's come in toward you, and no closer than a couple of paces.
        if (pitch === TILT.low && s > 0.6 && s < f.length - 2.2) assert.ok(up.level === f.level && cam.d < RIDES - 0.3 && cam.d > 1.4, `bay ${f.bay}: ${s.toFixed(2)} m up tilted low, the camera’s ${cam.d.toFixed(2)} m off`);
      }
      assert.equal(up.level, 'concourse');
    }
    // Up it, the camera's below you over the treads you've climbed: never stopped, whatever the tilt.
    for (const pitch of [TILT.low, 0, TILT.usual]) {
      for (let s = -1.5; s <= f.length + 1.5; s += 0.05) {
        const cam = frame(s, 0, f.stair.yaw + Math.PI, pitch);
        check(`${s.toFixed(2)} m up, going up tilted ${pitch}`, cam);
        if (s > 3.5 && s < f.length - 0.6) assert.ok(built.camBlocks.at(-1)?.name !== 'floor' && cam.d > RIDES - 1e-9, `bay ${f.bay}: ${s.toFixed(2)} m up going up, tilted ${pitch}: ${cam.d.toFixed(2)} m off`);
      }
      assert.equal(up.level, 'gallery');
      for (let s = f.length + 1.5; s >= -1.5; s -= 0.05) frame(s, 0, f.stair.yaw, TILT.usual);
    }
    // Stood on it and looking about, near either rail: turned every way, tilted every way, zoomed out.
    for (let s = -1.5; s <= f.length - 0.6; s += 0.35) frame(s, 0, f.stair.yaw + Math.PI, TILT.usual);
    for (let s = f.length - 0.6; s >= 0.6; s -= 0.7)
      for (const side of [-0.8, 0.8])
        for (let turn = 0; turn < Math.PI * 2; turn += Math.PI / 8)
          for (const [pitch, far] of [[TILT.low, RIDES], [0, RIDES], [TILT.usual, RIDES], [0.7, RIDES], [0, 6], [TILT.usual, 6]]) {
            const cam = frame(s, side, turn, pitch, far);
            assert.equal(up.level, f.level);
            check(`${s.toFixed(2)} m up by a rail, turned ${turn.toFixed(2)}, tilted ${pitch}, ${far} m off`, cam);
          }
    for (let s = f.length - 0.6; s >= -1.5; s -= 0.35) frame(s, 0, f.stair.yaw, TILT.usual);
    // Stepped off at the foot and walking away with the camera low: it's behind you over the first treads, and off them.
    for (const pitch of [TILT.low, 0, TILT.usual])
      for (let s = 0.2; s >= -2.4; s -= 0.1) {
        const cam = frame(s, 0, f.stair.yaw, pitch);
        assert.equal(up.level, 'concourse');
        check(`${(-s).toFixed(1)} m from its foot on the concourse, tilted ${pitch}`, cam);
      }
    built.leave();
    assert.equal(built.camBlocks.length, 0);
  }
  assert.ok(stops > 8 * 300 && least >= 0.2 && least < 0.45, `${stops} frames with the camera stopped short; never nearer than ${least.toFixed(2)} m to what it’s over`);
});

test('[norfolk] and on the hall’s two flights: coming down with the camera tilted low, it’s over the treads and the landing, not in them', () => {
  const built = buildHallLobby(HALL);
  const { plan } = built;
  const up = built.storeys;
  const manager = { at: null, sight() { return this.at; } };
  let stops = 0;
  for (const f of plan.flights) {
    const place = (s) => f.stair.place(s, 0);
    const frame = (s, yaw, pitch) => {
      const at = place(s);
      manager.at = null;
      built.update(1 / 60, manager, at);
      manager.at = sightFrom(at.x, at.z, built.groundAt(at.x, at.z), yaw, pitch);
      built.update(1 / 60, manager, at);
      return cameraOn(built, manager.at);
    };
    built.enter(manager, place(-1.5));
    for (const pitch of [TILT.low, 0, TILT.usual]) {
      for (let s = -1.5; s <= f.stair.length + 1; s += 0.05) frame(s, f.stair.yaw + Math.PI, TILT.usual);
      assert.equal(up.level, 'landings');
      for (let s = f.stair.length + 1; s >= -1.5; s -= 0.05) {
        const cam = frame(s, f.stair.yaw, pitch);
        if (built.camBlocks.at(-1)?.name === 'floor') stops++;
        const over = f.stair.along(cam.x, cam.z);
        const solid = over === null || over < 0 ? built.floor : over > f.stair.length ? GALLERY : f.stair.heightAt(over);
        assert.ok(cam.y >= solid + 0.2, `${s.toFixed(2)} m up, coming down tilted ${pitch}: the camera’s ${cam.y.toFixed(2)} up, over ${solid.toFixed(2)}`);
        if (pitch === TILT.usual && s > 0.6 && s < f.stair.length - 0.6) assert.ok(built.camBlocks.at(-1)?.name !== 'floor', `${s.toFixed(2)} m up at the usual tilt`);
      }
      assert.equal(up.level, 'ground');
    }
    built.leave();
  }
  assert.ok(stops > 2 * 150, `${stops} frames with the camera stopped short`);
});

test('[norfolk] at the head of each of the arena’s flights there’s floor: what the arena leaves open between its last tread and the edge of the gallery’s floor is laid over, flush, and none of the well below it is', () => {
  const built = buildArenaConcourse(SCOPE);
  const { plan } = built;
  const { run, wide, thick } = ARENA.STAIR;
  const stone = meshes(built.group).find((m) => m.name.endsWith(': stone'));
  // It's laid in the arena's own concrete, which the treads and the gallery's floor are cast in: the very same surface (world/Materials.js hands out one for the two names).
  assert.equal(stone.material, norfolk.concreteDeep());
  // What's laid at the gallery's height, looking up: the eight of them and nothing else (a planter stands on the floor; it isn't one).
  const tops = topsAt(stone, ARENA.GALLERY);
  assert.equal(tops.length, 8 * 2);
  const laid = (x, z) => tops.some((t) => inTriangle(t, x, z));
  /** How far round from the middle of its bay a place is (toward higher angles). */
  const round = (f, x, z) => Math.atan2(Math.sin(plan.angleOf(x, z) - f.a), Math.cos(plan.angleOf(x, z) - f.a));
  for (const f of plan.flights) {
    const L = f.length;
    // The arena's own floor about the head of a flight, by its own numbers (landmarks/ArenaGallery.js, kept in step with
    // the building by tests/interiors-test.mjs): its bronze fascia in from the glass, its deck from the well's inner
    // edge, the gallery's floor from a line out from the arena's centre past each end of the well, and the treads.
    const gap = Math.atan(f.half / (plan.R - ARENA.WELL.to));
    assert.ok(Math.abs(Math.abs(f.head - f.a) - gap) < 1e-12 && Math.sign(f.head - f.a) === f.foot);
    const ownAt = (x, z) => {
      const depth = plan.depthOf(x, z);
      const s = f.stair.along(x, z, 9);
      const side = (x - f.stair.x) * Math.cos(f.stair.yaw) - (z - f.stair.z) * Math.sin(f.stair.yaw);
      // (Any tread is something to stand on: the one behind you as you step onto the last is the flight's own.)
      return depth <= 1.68 || depth >= ARENA.WELL.to || Math.abs(round(f, x, z)) >= gap || (s >= 0 && s <= L && Math.abs(side) <= wide / 2);
    };
    const own = (s, side) => ownAt(...Object.values(f.stair.place(s, side)));
    // From the nosing of the last tread on, the width of the well and more: wherever the arena has no floor, there's this.
    let [open, widest, corner] = [0, 0, 0];
    for (let s = L - run + 0.003; s < L + 0.7; s += 0.01)
      for (let side = -1.9; side <= 1.9; side += 0.01) {
        if (own(s, side)) continue;
        const p = f.stair.place(s, side);
        open++;
        assert.ok(laid(p.x, p.z) && within(f.landing, p.x, p.z), `bay ${f.bay}: nothing underfoot ${s.toFixed(2)} m up the flight, ${side.toFixed(2)} m to the left`);
        // (Between the flight's rails, past its last tread: where you step off it. And beside the tread, where the guards come in to their posts.)
        if (Math.abs(side) < ARENA.STAIR.rail - RADIUS) widest = Math.max(widest, s - L);
        else if (s < L) corner++;
      }
    // (A hundredth of a metre square to a sample: a third of a square metre of it, a hand wide where you step off, and a notch either side of the tread.)
    assert.ok(open > 3000 && open < 6000 && widest > 0.15 && widest < 0.22 && corner > 400, `bay ${f.bay}: ${open} cm² × 100 open, ${widest.toFixed(3)} m wide between the rails, ${corner} beside the tread`);
    // And no more than that. Its outline is four corners: on the line of the last tread's nosing, the width of the
    // well (lapped a little under the deck's edge), and a little past the edge of the gallery's floor.
    assert.equal(f.landing.length, 4);
    for (const [x, z] of f.landing) {
      const [s, depth] = [f.stair.along(x, z, 9), plan.depthOf(x, z)];
      assert.ok(s > L - run - 1e-9 && s < L + 0.3, `bay ${f.bay}: a corner ${s.toFixed(3)} m up`);
      assert.ok(depth > ARENA.WELL.from - 1e-9 && depth < ARENA.WELL.to + 0.031, `bay ${f.bay}: a corner ${depth.toFixed(3)} m in`);
      const past = (Math.abs(round(f, x, z)) - gap) * (plan.R - depth);
      assert.ok(past < 0.045, `bay ${f.bay}: a corner ${past.toFixed(3)} m past the floor’s edge`);
    }
    assert.equal(f.landing.filter(([x, z]) => Math.abs(f.stair.along(x, z, 9) - (L - run)) < 1e-9).length, 2);
    assert.equal(f.landing.filter(([x, z]) => (Math.abs(round(f, x, z)) - gap) * (plan.R - ARENA.STAIR.at) > 0.03).length, 2);
    // None of it roofs the flight: over the treads below the last, and beside them, the well's as open as it was.
    for (let s = L - run - 0.003; s > -0.5; s -= 0.05) for (let side = -1.9; side <= 1.9; side += 0.05) assert.ok(!laid(...Object.values(f.stair.place(s, side))), `bay ${f.bay}: floor over the flight ${s.toFixed(2)} m up`);
    // It's as thick as a tread, its top the gallery's floor: nothing to step up onto, on the gallery or coming off the flight.
    const { position } = stone.geometry.attributes;
    const ys = new Set();
    for (let i = 0; i < position.count; i++) if (f.landing.some(([x, z]) => Math.hypot(position.getX(i) - x, position.getZ(i) - z) < 1e-4)) ys.add(+position.getY(i).toFixed(6));
    assert.deepEqual([...ys].sort(), [+(ARENA.GALLERY - thick).toFixed(6), ARENA.GALLERY]);
    for (const level of ['gallery', f.level]) {
      built.storeys.set(level);
      for (const s of [L - 0.2, L + 0.05, L + 0.15, L + 0.4]) assert.equal(built.groundAt(...Object.values(f.stair.place(s, 0))), ARENA.GALLERY, `bay ${f.bay}: the ground ${s.toFixed(2)} m up, on ${level}`);
    }
    built.storeys.reset();
    // So wherever you can stand about the head of the flight, on the gallery or on its last tread, there's floor under
    // the whole of you, shoulder to shoulder: the arena's, or this. (Without it there isn't, where you step off.)
    const about = Object.values(f.stair.place(L, 0));
    const walls = near(built.walls.gallery.colliders(), ...about, 4);
    let [stood, bare] = [0, 0];
    for (let s = L - run; s < L + 0.7; s += 0.04)
      for (let side = -1.9; side <= 1.9; side += 0.04) {
        const at = f.stair.place(s, side);
        if (touches(walls, at.x, at.z)) continue;
        stood++;
        for (let turn = 0; turn < 8; turn++) {
          const [x, z] = [at.x + Math.cos((turn * Math.PI) / 4) * RADIUS, at.z + Math.sin((turn * Math.PI) / 4) * RADIUS];
          assert.ok(ownAt(x, z) || laid(x, z), `bay ${f.bay}: stood ${s.toFixed(2)} m up and ${side.toFixed(2)} m to the left, a foot’s over the well`);
          if (!ownAt(x, z)) bare++;
        }
      }
    assert.ok(stood > 300 && bare > 100, `bay ${f.bay}: ${stood} places to stand, ${bare} of their edges over what the arena leaves open`);
  }
});
