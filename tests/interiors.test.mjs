// node --test tests/interiors.test.mjs
//
// The public interiors (src/cities/shared/interiors), without a browser: what a city may list, the
// fetching and letting go on CityChunks, going in and out against a stand-in for Explore and for a
// street of either city's shape, and Norfolk's first room (Chrysler Hall's foyer) as a plan.
// tests/interiors-test.mjs walks the real thing.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Box3, BoxGeometry, Group, Mesh, Vector3 } from 'three';
import { standard } from '../src/world/Materials.js';
import { defineInterior, defineInteriors, distanceTo, PUBLIC_KINDS, LOAD_WITHIN, UNLOAD_BEYOND, LINGER } from '../src/cities/shared/interiors/define.js';
import { Streamed } from '../src/cities/shared/interiors/Streamed.js';
import { Interiors } from '../src/cities/shared/interiors/Interiors.js';
import { openInteriors } from '../src/cities/shared/interiors/open.js';
import { plainRoom } from '../src/cities/shared/interiors/kit.js';
import * as finish from '../src/cities/shared/interiors/materials.js';
import * as norfolk from '../src/cities/norfolk/materials.js';
import { hallLobbyPlan, FLOOR, GALLERY } from '../src/cities/norfolk/interiors/hallLobbyPlan.js';
import { buildHallLobby } from '../src/cities/norfolk/interiors/HallLobby.js';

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
            update: () => made.updates++,
            enter: () => made.entered++,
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
    assert.deepEqual(w.events.filter(([n]) => n.startsWith('interior')), [['interiorEnter', { id: 'room', portal: 'front' }]]);
    assert.equal(it.state.inside, 'room');
    // The mark outside is put away while you're in, and the one inside the door shows.
    w.tick();
    assert.deepEqual(it.markers.list.map((m) => [m.when, m.group.visible]), [['out', false], ['in', true]]);
    assert.ok(made.updates > 0);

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

// ------------------------------------------------------------------ Norfolk: Chrysler Hall's foyer

/** The hall's box on the ground (plan.js: building(CHRYSLER_HALL)). tests/interiors-test.mjs checks it against the built hall. */
const HALL = { minX: 52.32, maxX: 124.92, minZ: 32.76, maxZ: 91.24 };
const RADIUS = 0.26;

/** Everywhere a walker can get to from `from`, on a grid: as world/Explore.js's collide() keeps you (in a rect, out of every box by your own width). */
function reach(from, rects, colliders, step = 0.2) {
  const free = (x, z) =>
    rects.some((r) => x >= r.minX && x <= r.maxX && z >= r.minZ && z <= r.maxZ) &&
    !colliders.some((c) => x > c.minX - RADIUS && x < c.maxX + RADIUS && z > c.minZ - RADIUS && z < c.maxZ + RADIUS);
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
    for (const f of plan.flights) assert.equal(r.has({ x: plan.west + 4, z: f.foot + f.dir * 1.5 }), false, `${what}: the stairs aren’t climbed`);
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

test('[norfolk] the fit-out is a few meshes within the foyer, all of it at or under the dress circle', () => {
  const built = buildHallLobby(HALL);
  const { plan } = built;
  const all = meshes(built.group);
  assert.ok(all.length >= 10 && all.length <= 16, `${all.length} meshes`);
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
  const same = { walnut: 'walnut', brass: 'satinMetal', bronze: 'bronze', stone: 'concreteDeep', honed: 'coping', foliage: 'planting', lamp: 'foyerLight' };
  for (const [ours, norfolks] of Object.entries(same)) assert.equal(finish[ours](), norfolk[norfolks](), `${ours} is Norfolk’s ${norfolks}`);
  const box = new Box3().setFromObject(built.group);
  assert.ok(box.min.x >= plan.west - 0.5 && box.max.x <= plan.east + 0.4, 'between the pool front and the end walls');
  assert.ok(box.min.z >= plan.north - 0.5 && box.max.z <= plan.south + 0.5, 'between the side glass');
  assert.ok(box.min.y >= FLOOR - 1e-6 && box.max.y <= GALLERY + 1e-6, 'from the floor to the dress circle');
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
