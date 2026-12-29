// node --test tests/city-npcs.test.mjs
//
// The people on a city's sidewalks (src/cities/shared/npcs): the graph they walk, how they get round
// what's in the way and round each other (in the open, at a narrow place, in a queue at the kerb),
// what they do when they can't get on or the path ends, that they do the same far off as near, where
// they stop for a stand, when they cross a road, and how many of them there are by how far off they
// are. No browser: a crowd is walked for minutes at a time, in a second or two.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as nodeModule from 'node:module';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { setImmediate } from 'node:timers/promises';
import { Group } from 'three';
import { Pedestrians, WalkGraph, Obstacles, Lanes, Crowd, Cells, Figures, PARTS, looks, arrival } from '../src/cities/shared/npcs/index.js';
import { Traffic } from '../src/vehicles/Traffic.js';
import { countSceneObjects } from '../src/stream/sceneCount.js';
import { junctionPhase, norfolkRoutes } from '../src/cities/norfolk/Traffic.js';

const sidewalk = (id, pts, more = {}) => ({ id, kind: 'sidewalk', pts, width: 2.4, ...more });
const crossing = (id, pts, more = {}) => ({ id, kind: 'crossing', pts, width: 3.2, ...more });
const active = (crowd) => crowd.agents.filter((a) => a.active);
const apart = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
/** How far outside a vehicle's footprint a point is (negative: under it). `car`: { x, z, heading, len }. */
function clearOf(car, p, halfWidth = 0.95) {
  const dx = p.x - car.x;
  const dz = p.z - car.z;
  const along = dx * Math.sin(car.heading) + dz * Math.cos(car.heading);
  const across = -dx * Math.cos(car.heading) + dz * Math.sin(car.heading);
  return Math.max(Math.abs(along) - car.len / 2, Math.abs(across) - halfWidth);
}

// ------------------------------------------------------------------ the graph

test('paths that share a point are joined; what is off the ground, or a scrap by itself, is left out', () => {
  const paths = [
    sidewalk(1, [[0, 0], [50, 0], [100, 0]]),
    sidewalk(2, [[50, 0], [50, 60]]), // joins the first at its middle point
    crossing(3, [[100, 0], [100, 12]]),
    sidewalk(4, [[100, 12], [100, 80]]),
    sidewalk(5, [[400, 400], [420, 400]]), // twenty metres, joined to nothing
    sidewalk(6, [[0, -500], [200, -500]]), // off the ground people can be on
  ];
  const graph = new WalkGraph(paths, { inside: (x, z) => z > -100 });
  assert.equal(graph.pieces, 1);
  assert.equal(graph.edges.length, 5);
  assert.equal(Math.round(graph.length), 100 + 60 + 12 + 68);
  const joint = graph.nodes.find((n) => n.x === 50 && n.z === 0);
  assert.equal(joint.edges.length, 3);
  assert.deepEqual([...new Set(graph.edges.map((e) => e.kind))].sort(), ['crossing', 'sidewalk']);
  const near = graph.nearest(51, 30, 5);
  assert.ok(near && Math.abs(near.d - 1) < 1e-6 && Math.abs(near.s - 30) < 1e-6);
});

test('a path is as wide as what stands on it leaves: round a tree, out from a wall, shut by a fence', () => {
  const graph = new WalkGraph([
    sidewalk('tree', [[0, 0], [40, 0]]),
    sidewalk('wall', [[0, 20], [40, 20]]),
    sidewalk('fence', [[0, 40], [40, 40]]),
    sidewalk('open', [[0, 60], [40, 60]]),
    sidewalk('join', [[0, 0], [0, 20], [0, 40], [0, 60]]),
  ]);
  const boxes = new Obstacles([
    { minX: 19.7, maxX: 20.3, minZ: 0.2, maxZ: 0.8 }, // a trunk, to one side of the middle
    { minX: 5, maxX: 35, minZ: 20.3, maxZ: 22 }, // a wall along one side, over a third of the path
    { minX: 20, maxX: 20.4, minZ: 30, maxZ: 50 }, // a fence right across
  ]);
  const edge = (id) => graph.edges.find((e) => e.way === id);
  const w = { lo: 0, hi: 0 };
  assert.equal(graph.clear(edge('open'), boxes), true);
  assert.deepEqual([graph.width(edge('open'), 20, w).lo, w.hi].map((v) => +v.toFixed(2)), [-0.9, 0.9]);
  // The tree: narrower beside it, and beginning to narrow a few metres before.
  assert.equal(graph.clear(edge('tree'), boxes), true);
  const beside = { ...graph.width(edge('tree'), 20, w) };
  const before = { ...graph.width(edge('tree'), 18, w) };
  const clear = { ...graph.width(edge('tree'), 8, w) };
  assert.ok(beside.hi - beside.lo < 1.3 && beside.hi - beside.lo > 0.3, JSON.stringify(beside));
  assert.ok(before.hi - before.lo > beside.hi - beside.lo && before.hi - before.lo < 1.8);
  assert.ok(Math.abs(clear.hi - clear.lo - 1.8) < 1e-6);
  for (let u = beside.lo; u <= beside.hi; u += 0.05) {
    const p = graph.point(edge('tree'), 20, u, {});
    assert.equal(boxes.blocked(p.x, p.z, 0.27), false);
  }
  // The wall: what's left of the path, and enough of the open ground beside it for two to pass.
  assert.equal(graph.clear(edge('wall'), boxes), true);
  const along = { ...graph.width(edge('wall'), 20, w) };
  assert.ok(along.hi - along.lo >= 1.19 && along.hi > 0.95 && along.lo > -0.1, JSON.stringify(along));
  for (const u of [along.lo, along.hi]) {
    const p = graph.point(edge('wall'), 20, u, {});
    assert.equal(boxes.blocked(p.x, p.z, 0.27), false);
  }
  // The fence: no way through, so nobody's sent that way.
  assert.equal(graph.clear(edge('fence'), boxes), false);
  const crowd = new Crowd({ graph, obstacles: boxes });
  assert.equal(crowd.spawn(edge('fence'), 5, 1), null);
  assert.ok(crowd.spawn(edge('open'), 5, 1));
});

test('a path blocked right across goes round by the open ground beside it, room for two, and not by the roadway if there is another way', () => {
  const build = (road) => {
    const graph = new WalkGraph([sidewalk('by', [[0, 0], [40, 0]]), sidewalk('far', [[0, 20], [40, 20]]), sidewalk('join', [[0, 0], [0, 20]])]);
    if (road) graph.kerbs(road);
    return graph;
  };
  const w = { lo: 0, hi: 0 };
  const edge = (graph) => graph.edges.find((e) => e.way === 'by');
  // A planter over the whole width of the path, and open ground past one end of it.
  const planter = new Obstacles([{ minX: 19, maxX: 21, minZ: -0.6, maxZ: 1.6 }]);
  let graph = build(null);
  assert.equal(graph.clear(edge(graph), planter), true);
  const round = { ...graph.width(edge(graph), 20, w) };
  assert.ok(round.hi - round.lo >= 0.56, `room for two beside it: ${JSON.stringify(round)}`);
  for (let u = round.lo; u <= round.hi; u += 0.05) {
    const p = graph.point(edge(graph), 20, u, {});
    assert.equal(planter.blocked(p.x, p.z, 0.27), false);
    assert.ok(p.z < -0.85, `off the side of the path that's open: z ${p.z.toFixed(2)}`);
  }
  // One that leaves a way round at either end: whichever isn't roadway is the one taken.
  const block = new Obstacles([{ minX: 19, maxX: 21, minZ: -1.3, maxZ: 1.3 }]);
  for (const side of [1, -1]) {
    graph = build((x, z) => z * side > 0.9);
    assert.equal(graph.clear(edge(graph), block), true);
    const p = graph.point(edge(graph), 20, graph.width(edge(graph), 20, w).lo, {});
    assert.ok(p.z * side < -1.5, `road on the ${side > 0 ? '+z' : '-z'} side, round by z ${p.z.toFixed(2)}`);
  }
  // And with roadway both sides, it's still a way through: by the kerb, since there's no other.
  graph = build(() => true);
  assert.equal(graph.clear(edge(graph), block), true);
});

test('the way round something is one way from end to end; a path that runs into the solid is shut', () => {
  // A planter down the middle of a path, a little askew: nearer one side at one end and the other at the other.
  const path = [sidewalk('by', [[0, 0], [40, 0]]), sidewalk('far', [[0, 20], [40, 20]]), sidewalk('join', [[0, 0], [0, 20]])];
  const by = (graph) => graph.edges.find((e) => e.way === 'by');
  const askew = new Obstacles(Array.from({ length: 8 }, (_, i) => ({ minX: 16 + i, maxX: 17 + i, minZ: -1.25 + i * 0.03, maxZ: 1.01 + i * 0.03 })));
  let graph = new WalkGraph(path);
  assert.equal(graph.clear(by(graph), askew), true);
  const w = { lo: 0, hi: 0 };
  const sides = new Set();
  for (let s = 16.5; s <= 23.5; s += 0.5) {
    const { lo, hi } = graph.width(by(graph), s, w);
    sides.add(Math.sign(lo + hi));
    const p = graph.point(by(graph), s, (lo + hi) / 2, {});
    assert.equal(askew.blocked(p.x, p.z, 0.27), false, `in the planter at ${s}`);
  }
  assert.equal(sides.size, 1, 'round it by one side, all the way along');
  // The same path, run into a block with only a slit beside it that isn't the same slit twice.
  const solid = new Obstacles([
    { minX: 30, maxX: 30.5, minZ: -3, maxZ: 1.2 },
    { minX: 30.5, maxX: 31, minZ: -1.2, maxZ: 3 },
    { minX: 31, maxX: 41, minZ: -3, maxZ: 3 },
  ]);
  graph = new WalkGraph(path);
  assert.equal(graph.clear(by(graph), solid), false);
  assert.equal(by(graph).open, false);
});

// ------------------------------------------------------------------ the figures

test('a figure is flat-coloured blocks and balls, faces outward, with no picture or lettering on it', () => {
  const figures = new Figures(new Group(), { max: 4 });
  for (const mesh of figures.group.children) {
    const { position, normal } = mesh.geometry.attributes;
    assert.equal(mesh.geometry.attributes.uv, undefined);
    for (let i = 0; i < position.count; i += 3) {
      // (Both shapes are convex round their middle: a face's normal points away from it.)
      const cx = (position.getX(i) + position.getX(i + 1) + position.getX(i + 2)) / 3;
      const cy = (position.getY(i) + position.getY(i + 1) + position.getY(i + 2)) / 3;
      const cz = (position.getZ(i) + position.getZ(i + 1) + position.getZ(i + 2)) / 3;
      assert.ok(cx * normal.getX(i) + cy * normal.getY(i) + cz * normal.getZ(i) > 0, `${mesh.name}: face ${i / 3} faces inward`);
    }
    const m = mesh.material;
    assert.equal(m.map, null);
    assert.equal(m.alphaMap, null);
    assert.equal(m.emissiveMap, null);
  }
  assert.deepEqual(figures.group.children.map((m) => m.name), ['pedestrian limbs', 'pedestrian heads', 'distant pedestrians', 'distant pedestrian heads']);
  // Three people, one at each distance, and one out of sight.
  const person = (id, tier) => ({ id, active: true, seed: 1000 + id, x: id * 2, y: 0, z: 0, heading: 0.4, speed: 1.3, pref: 1.3, phase: id, look: 0, tier, waiting: false });
  figures.draw([person(0, 0), person(1, 1), person(2, 2), person(3, 3), { id: 4, active: false }], 1);
  assert.equal(figures.farBlocks.count, PARTS.farBlocks);
  assert.equal(figures.farBalls.count, PARTS.farBalls);
  assert.ok(figures.blocks.count > PARTS.farBlocks * 2 && figures.blocks.count <= PARTS.blocks * 2);
  assert.ok(figures.balls.count >= 2 && figures.balls.count <= PARTS.balls * 2);
  for (const mesh of figures.group.children) {
    const m = mesh.instanceMatrix.array;
    for (let i = 0; i < mesh.count * 16; i++) assert.ok(Number.isFinite(m[i]));
    // Nobody's feet under the ground or head in the clouds.
    for (let i = 0; i < mesh.count; i++) assert.ok(m[i * 16 + 13] > -0.05 && m[i * 16 + 13] < 2.1, `${mesh.name} ${i}: y ${m[i * 16 + 13]}`);
  }
  figures.dispose();
});

test('who someone is comes from their number: the same every time, and not the same as the next', () => {
  const a = looks(12345);
  assert.deepEqual(looks(12345), a);
  const many = new Set(Array.from({ length: 60 }, (_, i) => JSON.stringify(looks(i * 7919 + 3))));
  assert.ok(many.size > 50, `${many.size} different of 60`);
});

test('what the scene holds is the same whichever distance is showing: four meshes, each as big as it will ever be', () => {
  const scene = new Group();
  const figures = new Figures(scene, { max: 6 });
  const person = (id, tier) => ({ id, active: true, seed: 50 + id, x: id * 2, y: 0, z: 0, heading: 0, speed: 1.2, pref: 1.3, phase: id, look: 0, turn: 0, tier, waiting: false });
  const shape = () => figures.group.children.map((m) => [m.name, m.visible, m.instanceMatrix.count, m.parent === figures.group]);
  const full = 6 * (PARTS.blocks + PARTS.balls);
  const seen = new Set();
  let first = null;
  for (const tiers of [[0, 0, 0, 0, 0, 0], [1, 1, 1, 1, 1, 1], [2, 2, 2, 2, 2, 2], [0, 1, 2, 3, 3, 3], [3, 3, 3, 3, 3, 3], []]) {
    figures.draw(tiers.map((tier, id) => person(id, tier)), 1);
    seen.add(figures.blocks.count + figures.balls.count + figures.farBlocks.count + figures.farBalls.count);
    first ??= shape();
    assert.deepEqual(shape(), first);
    assert.equal(figures.group.children.length, 4);
    // (The stream's count of what's in the scene: src/stream/sceneCount.js.)
    assert.equal(countSceneObjects(scene), full);
  }
  assert.ok(seen.size >= 5, `what's drawn does change: ${[...seen]}`);
  figures.dispose();
});

test('someone turned shoulder first is drawn turned, with the same parts', () => {
  const figures = new Figures(new Group(), { max: 2 });
  const person = (turn) => ({ id: 0, active: true, seed: 9, x: 0, y: 0, z: 0, heading: 0.3, speed: 0.6, pref: 1.3, phase: 1, look: 0, turn, tier: 0, waiting: false });
  figures.draw([person(0)], 1);
  const straight = { n: figures.blocks.count, m: Array.from(figures.blocks.instanceMatrix.array.slice(0, figures.blocks.count * 16)) };
  figures.draw([person(1.2)], 1);
  assert.equal(figures.blocks.count, straight.n);
  const turned = figures.blocks.instanceMatrix.array;
  assert.ok(straight.m.some((v, i) => Math.abs(v - turned[i]) > 0.05), 'the blocks have turned');
  for (let i = 0; i < straight.n * 16; i++) assert.ok(Number.isFinite(turned[i]));
  figures.dispose();
});

test('a figure’s feet go as fast as the ground goes by: a step sideways is steps, and none are taken on the spot', () => {
  const figures = new Figures(new Group(), { max: 2 });
  const person = (speed, step, phase) => ({ id: 0, active: true, seed: 9, x: 0, y: 0, z: 0, heading: 0.3, speed, step, pref: 1.3, phase, look: 0, turn: 0, tier: 0, waiting: false });
  const drawn = (speed, step, phase) => {
    figures.draw([person(speed, step, phase)], 1);
    return Array.from(figures.blocks.instanceMatrix.array.slice(0, figures.blocks.count * 16));
  };
  const differ = (a, b) => a.some((v, i) => Math.abs(v - b[i]) > 0.01);
  assert.equal(differ(drawn(0, 0, 0.4), drawn(0, 0, 1.9)), false, 'standing: the same, wherever in a stride they stopped');
  assert.equal(differ(drawn(0, 0.36, 0.4), drawn(0, 0.36, 1.9)), true, 'stepping aside: their legs are going');
  assert.equal(differ(drawn(1.3, 0, 0.4), drawn(1.3, 0, 1.9)), false, 'up against a wall: no striding on the spot');
  // (Someone given with only a speed is drawn by that, as before.)
  const plain = (phase) => {
    const a = person(1.3, 0, phase);
    delete a.step;
    figures.draw([a], 1);
    return Array.from(figures.blocks.instanceMatrix.array.slice(0, figures.blocks.count * 16));
  };
  assert.equal(differ(plain(0.4), plain(1.9)), true);
  assert.equal(differ(plain(0.4), drawn(1.3, 1.3, 0.4)), false);
  figures.dispose();
});

// ------------------------------------------------------------------ each other

/** Everyone far off: the tier a crowd walks with least care (Cells.js). */
const FAR = () => 2;

/** Two walkers on one straight sidewalk; returns the nearest they came and where they ended. `far`: both far off. */
function meet({ first, second, seconds, person = null, obstacles = null, width = 2.4, far = false }) {
  const graph = new WalkGraph([sidewalk(1, [[0, 0], [80, 0]], { width })]);
  const crowd = new Crowd({ graph, obstacles, seed: 3 });
  const a = crowd.spawn(graph.edges[0], first.s, first.dir);
  const b = second ? crowd.spawn(graph.edges[0], second.s, second.dir) : null;
  if (first.pace) a.pref = first.pace;
  if (b && second.pace) b.pref = second.pace;
  let nearest = Infinity;
  let nearestPerson = Infinity;
  for (let t = 0; t < seconds * 60; t++) {
    crowd.update(1 / 60, { people: person ? [person] : null, tierAt: far ? FAR : null });
    if (b) nearest = Math.min(nearest, apart(a, b));
    if (person) nearestPerson = Math.min(nearestPerson, apart(a, person));
    assert.ok(Math.abs(a.z) < width / 2 + 0.05, `off the sidewalk: z ${a.z}`);
  }
  return { a, b, nearest, nearestPerson };
}

test('two people coming toward each other pass, each on their right, without touching', () => {
  const { a, b, nearest } = meet({ first: { s: 20, dir: 1 }, second: { s: 60, dir: -1 }, seconds: 22 });
  assert.ok(nearest > 0.56, `nearest ${nearest.toFixed(2)} m`);
  assert.ok(a.x > b.x + 5, `they've passed: ${a.x.toFixed(1)} and ${b.x.toFixed(1)}`);
});

test('someone quicker goes round someone slower where there is room, and walks behind them where there is not', () => {
  const wide = meet({ first: { s: 10, dir: 1, pace: 1.55 }, second: { s: 16, dir: 1, pace: 0.8 }, seconds: 30 });
  assert.ok(wide.nearest > 0.5, `nearest ${wide.nearest.toFixed(2)} m`);
  assert.ok(wide.a.x > wide.b.x + 2, `overtaken: ${wide.a.x.toFixed(1)} and ${wide.b.x.toFixed(1)}`);
  // A path one person wide: no way round, so no closer than a step behind.
  const narrow = meet({ first: { s: 10, dir: 1, pace: 1.55 }, second: { s: 16, dir: 1, pace: 0.8 }, seconds: 20, width: 1 });
  assert.ok(narrow.nearest > 0.5, `nearest ${narrow.nearest.toFixed(2)} m`);
  assert.ok(narrow.a.x < narrow.b.x, 'still behind');
});

test('a player standing in the way is gone round, with room to spare', () => {
  const person = { x: 30, z: -0.5 };
  const { a, nearestPerson } = meet({ first: { s: 18, dir: 1 }, second: null, seconds: 16, person });
  assert.ok(nearestPerson > 0.6, `nearest ${nearestPerson.toFixed(2)} m`);
  assert.ok(a.x > 33, `past them: ${a.x.toFixed(1)}`);
});

test('the same seed walks the same crowd: nothing in it is left to chance twice', async () => {
  const run = async () => {
    const paths = [sidewalk(1, [[0, 0], [60, 0], [60, 60], [0, 60], [0, 0]]), sidewalk(2, [[60, 0], [120, 0]]), sidewalk(3, [[0, 60], [0, 130]])];
    const people = new Pedestrians(null, { paths, max: 12, density: 1 / 20, seed: 11 });
    await people.preload({ x: 30, z: 30 });
    for (let t = 0; t < 1200; t++) people.update(1 / 30, { position: { x: 30, z: 30 } });
    return active(people.crowd).map((a) => [a.id, +a.x.toFixed(4), +a.z.toFixed(4)]);
  };
  const once = await run();
  assert.ok(once.length >= 6, `${once.length} people`);
  assert.deepEqual(await run(), once);
});


// ------------------------------------------------------------------ a narrow place

/** A straight sidewalk with walls close in on both sides of it from `from` to `to`, leaving `gap` metres between them. */
function alley({ from, to, gap, length = 80 }) {
  const graph = new WalkGraph([sidewalk(1, [[0, 0], [length, 0]])]);
  const walls = new Obstacles([
    { minX: from, maxX: to, minZ: gap / 2, maxZ: 4 },
    { minX: from, maxX: to, minZ: -4, maxZ: -gap / 2 },
  ]);
  return { graph, walls, crowd: new Crowd({ graph, obstacles: walls, seed: 3 }) };
}

/** Walks a crowd, keeping the nearest any two of its people came, and that nobody is in a wall or has gone. */
function walk(crowd, seconds, { walls = null, people = null, each = null, tierAt = null } = {}) {
  const count = crowd.count;
  let nearest = Infinity;
  for (let t = 0; t < seconds * 60; t++) {
    crowd.update(1 / 60, { people, tierAt });
    const list = active(crowd);
    assert.equal(list.length, count, 'nobody is taken away');
    for (let i = 0; i < list.length; i++) {
      if (walls) assert.equal(walls.blocked(list[i].x, list[i].z, 0.2), false, `in a wall at ${list[i].x.toFixed(2)}, ${list[i].z.toFixed(2)}`);
      for (let j = i + 1; j < list.length; j++) nearest = Math.min(nearest, apart(list[i], list[j]));
    }
    each?.(list, t / 60);
  }
  return nearest;
}

test('a gap one person wide takes one at a time: whoever is not in it waits at its mouth, and nobody walks through anybody', () => {
  // Both the same way off: the first of them goes first.
  let { graph, walls, crowd } = alley({ from: 38, to: 42, gap: 0.8 });
  let a = crowd.spawn(graph.edges[0], 27, 1);
  let b = crowd.spawn(graph.edges[0], 53, -1);
  a.pref = b.pref = 1.3;
  let stood = 0;
  let nearest = walk(crowd, 32, { walls, each: () => (stood = Math.max(stood, b.yielded)) });
  assert.ok(nearest > 0.5, `nearest ${nearest.toFixed(2)} m`);
  assert.ok(a.x > 46 && b.x < 34, `both through: ${a.x.toFixed(1)} and ${b.x.toFixed(1)}`);
  assert.ok(crowd.events.waited >= 1 && stood > 0.5, `the second of them waited: ${JSON.stringify(crowd.events)}, ${stood.toFixed(1)} s`);
  assert.equal(crowd.events.gaveWay + crowd.events.wentBack + crowd.events.squeezed, 0, JSON.stringify(crowd.events));
  // One in it already: theirs to come through, whoever they are.
  ({ graph, walls, crowd } = alley({ from: 38, to: 42, gap: 0.8 }));
  a = crowd.spawn(graph.edges[0], 31, 1);
  b = crowd.spawn(graph.edges[0], 46, -1);
  a.pref = b.pref = 1.3;
  let where = Infinity;
  nearest = walk(crowd, 34, { walls, each: () => a.yielding && a.speed < 0.05 && (where = Math.min(where, 38 - a.x)) });
  assert.ok(nearest > 0.5, `nearest ${nearest.toFixed(2)} m`);
  assert.ok(a.x > 46 && b.x < 34, `both through: ${a.x.toFixed(1)} and ${b.x.toFixed(1)}`);
  assert.ok(where > 0.5 && where < 6, `waited outside it, ${where.toFixed(1)} m short`);
});

/** A gap one person wide with `n` people coming through it one behind another, each of them first by number, and one more come to it from the other side. */
function file({ n, spacing = 0, length = 80 }) {
  const { graph, walls } = alley({ from: 30, to: 34, gap: 0.9, length });
  // (Nobody stops at the side for a look about: it's the waiting that's looked at.)
  const crowd = new Crowd({ graph, obstacles: walls, seed: 3, linger: 0 });
  const coming = Array.from({ length: n }, (_, i) => crowd.spawn(graph.edges[0], 37 + i * spacing, -1));
  const waiter = crowd.spawn(graph.edges[0], 21, 1);
  for (const a of [waiter, ...coming]) a.pref = 1.3;
  return { crowd, walls, coming, waiter };
}

test('whoever waits at a gap while people come through it one behind another waits them out: a wait is given up for someone who stands and comes no nearer, and not for people on their way', () => {
  for (const tierAt of [null, FAR]) {
    const where = tierAt ? 'far off' : 'near';
    // Four, five and a half metres apart: a quarter of a minute before the last of them is through.
    let { crowd, walls, coming, waiter } = file({ n: 4, spacing: 5.5 });
    let stood = 0;
    const nearest = walk(crowd, 30, { walls, tierAt, each: () => (stood = Math.max(stood, waiter.yielded)) });
    assert.ok(stood > 12 && stood < 14, `${where}: stood ${stood.toFixed(1)} s`);
    assert.equal(crowd.events.waited, 1, `${where}: one wait, begun once: ${JSON.stringify(crowd.events)}`);
    assert.equal(crowd.events.wentBack + crowd.events.gaveWay + crowd.events.sidled + crowd.events.squeezed, 0, `${where}: ${JSON.stringify(crowd.events)}`);
    assert.ok(waiter.x > 36 && coming.every((a) => a.x < 28), `${where}: all through: ${waiter.x.toFixed(1)}, and ${coming.map((a) => a.x.toFixed(1))}`);
    assert.ok(nearest > 0.6, `${where}: nearest ${nearest.toFixed(2)} m`);

    // The seconds from the first stand for someone to the first time anyone goes back.
    const gaveUp = (seconds, stop = false) => {
      let began = -1;
      let back = -1;
      walk(crowd, seconds, {
        walls,
        tierAt,
        each: (list, t) => {
          if (stop && coming[0].x < 33) coming[0].pref = 0; // (in it, and no further)
          if (began < 0 && waiter.yielding && waiter.speed < 0.05) began = t;
          if (back < 0 && crowd.events.wentBack) back = t;
        },
      });
      return back < 0 ? Infinity : back - began;
    };
    // One, who stops in it and comes no further: twelve seconds of that, and back for another way.
    ({ crowd, walls, coming, waiter } = file({ n: 1 }));
    let after = gaveUp(24, true);
    assert.ok(after > 11.5 && after < 12.5, `${where}: given up after ${after.toFixed(1)} s`);
    assert.ok(crowd.events.wentBack === 1 && waiter.x < 28, `${where}: the one waiting, ${waiter.x.toFixed(1)}: ${JSON.stringify(crowd.events)}`);
    // Nine, seven metres apart, and more of them to come after half a minute: there's an end to it.
    ({ crowd, walls, coming, waiter } = file({ n: 9, spacing: 7, length: 140 }));
    after = gaveUp(40);
    assert.ok(after > 29.5 && after < 30.5, `${where}: given up after ${after.toFixed(1)} s`);
    assert.ok(coming.some((a) => a.x > 34), `${where}: with some still to come: ${coming.map((a) => a.x.toFixed(0))}`);
  }
});

test('nobody waits at a gap for someone who is standing for somebody else: whoever comes up while one is stopped at the far mouth for people on their way goes through with them, and nobody turns back', () => {
  for (const tierAt of [null, FAR]) {
    const where = tierAt ? 'far off' : 'near';
    const { graph, walls } = alley({ from: 70, to: 74, gap: 0.9, length: 150 });
    const crowd = new Crowd({ graph, obstacles: walls, seed: 3, linger: 0 });
    // Six coming up to it one behind another, four metres apart, each first by number. Someone
    // the other way, who stands at the far mouth for them. And one more with the six, two metres
    // behind the first of them and last by number: it's theirs to wait for whoever is standing
    // at the far mouth, by that.
    const six = [0, 1, 2, 3, 4, 5].map((i) => crowd.spawn(graph.edges[0], 62 - i * 4, 1));
    const other = crowd.spawn(graph.edges[0], 82, -1);
    const last = crowd.spawn(graph.edges[0], 60, 1);
    for (const a of [last, other, ...six]) a.pref = 1.3;
    let stood = 0;
    let longest = 0;
    let stand = 0;
    const nearest = walk(crowd, 34, {
      walls,
      tierAt,
      each: () => {
        stood = last.yielding && last.speed < 0.05 ? stood + 1 / 60 : 0;
        longest = Math.max(longest, stood);
        stand = Math.max(stand, other.yielded);
      },
    });
    assert.ok(longest < 1, `${where}: the last of them stood ${longest.toFixed(1)} s`);
    assert.ok(stand > 12, `${where}: the one the other way stood for them all, ${stand.toFixed(1)} s`);
    assert.equal(crowd.events.wentBack + crowd.events.gaveWay + crowd.events.sidled + crowd.events.squeezed, 0, `${where}: ${JSON.stringify(crowd.events)}`);
    assert.ok(last.x > 76 && six.every((a) => a.x > 76) && other.x < 68, `${where}: all through: ${last.x.toFixed(1)}, ${six.map((a) => a.x.toFixed(1))}, and ${other.x.toFixed(1)}`);
    assert.ok(nearest > 0.6, `${where}: nearest ${nearest.toFixed(2)} m`);
  }
  // Somebody else, that is. Between two alone, the one who has stopped for the other is waited for
  // as ever: out of a pocket between two narrow places, with each going by the other's stand of a
  // frame before, both set off at once and met in the next one.
  for (const [turn, band, from, lead, lat, pocket] of [
    [-1, -0.5, 1, 11, 0, 3],
    [1, 0.5, 1.6, 10, 0.5, 2],
    [-1, -0.5, 1, 10, 0, 2],
  ]) {
    const R = corner({ turn, band, from, out: 'back', lead, lat, width: 1.8, pocket });
    assert.equal(R.events.wentBack + R.events.gaveWay + R.events.sidled, 0, `turn ${turn}, pocket ${pocket} m, lead ${lead}: ${JSON.stringify(R.events)}`);
    assert.ok(R.through && R.nearest > 0.5, `turn ${turn}, pocket ${pocket} m, lead ${lead}: through ${R.through}, nearest ${R.nearest.toFixed(2)} m`);
  }
});

test('where there is room to, two who meet in a narrow place go by shoulder first', () => {
  const graph = new WalkGraph([sidewalk(1, [[0, 0], [80, 0]], { width: 1 })]); // (0.4 m between the two of them at most)
  const crowd = new Crowd({ graph, seed: 3 });
  const a = crowd.spawn(graph.edges[0], 30, 1);
  const b = crowd.spawn(graph.edges[0], 50, -1);
  const turned = [0, 0];
  const nearest = walk(crowd, 30, {
    each: () => {
      turned[0] = Math.max(turned[0], Math.abs(a.turn));
      turned[1] = Math.max(turned[1], Math.abs(b.turn));
      assert.ok(Math.abs(a.z) < 0.55 && Math.abs(b.z) < 0.55, `on the path: z ${a.z.toFixed(2)}, ${b.z.toFixed(2)}`);
    },
  });
  assert.ok(a.x > b.x + 5, `past each other: ${a.x.toFixed(1)} and ${b.x.toFixed(1)}`);
  assert.ok(nearest > 0.33, `nearest ${nearest.toFixed(2)} m`);
  assert.ok(turned[0] > 0.9 && turned[1] > 0.9, `both turned to do it: ${turned.map((v) => v.toFixed(2))}`);
  assert.ok(Math.abs(a.turn) < 0.01 && Math.abs(b.turn) < 0.01, 'and face the way they are going again');
  assert.ok(crowd.events.sidled >= 2);
  assert.equal(crowd.events.gaveWay + crowd.events.wentBack + crowd.events.squeezed, 0, JSON.stringify(crowd.events));
});

test('where there is no room at all, the one who has come less far into it goes back, and the other comes through', () => {
  const { graph, walls, crowd } = alley({ from: 20, to: 60, gap: 0.8 });
  const a = crowd.spawn(graph.edges[0], 12, 1);
  const b = crowd.spawn(graph.edges[0], 64, -1);
  a.pref = 1.5; // (so it's `b` that has come less far when they meet)
  b.pref = 1.1;
  const nearest = walk(crowd, 60, { walls });
  assert.ok(nearest > 0.5, `nearest ${nearest.toFixed(2)} m`);
  assert.equal(crowd.events.gaveWay, 1, JSON.stringify(crowd.events));
  assert.equal(crowd.events.squeezed, 0);
  assert.ok(a.x > 60, `the one who'd come further is through: ${a.x.toFixed(1)}`);
  assert.ok(b.x > 60, `and the other is back out of the end it went in by: ${b.x.toFixed(1)}`);
});

/**
 * A straight sidewalk between stepped walls: from 38 m on, for `steps` half metres, what's clear of
 * it is a band `wide` m across (middle to middle), set over to the right by `slide` m at each. The
 * walk beside a wall that isn't square to it.
 */
function slanted({ steps = 7, slide = 0.15, wide = 0.6 } = {}) {
  const graph = new WalkGraph([sidewalk(1, [[0, 0], [80, 0]])]);
  const boxes = [];
  for (let k = 0; k < steps; k++) {
    const x = 38 + 0.5 * k;
    const mid = slide * (k - (steps - 1) / 2); // (to the right of someone walking up it)
    boxes.push({ minX: x - 0.25, maxX: x + 0.25, minZ: mid + wide / 2 + 0.35, maxZ: 5 });
    boxes.push({ minX: x - 0.25, maxX: x + 0.25, minZ: -5, maxZ: mid - wide / 2 - 0.35 });
  }
  const walls = new Obstacles(boxes);
  return { graph, walls, crowd: new Crowd({ graph, obstacles: walls, seed: 3, linger: 0 }) };
}

test('where the clear part of a path slants across it, with passing room across and none along, it takes one at a time: nobody stands in it to be squeezed past, and nobody goes back', () => {
  // The place is what it's said to be: 0.6 m across at each station, which is passing room; and
  // from this side of it at one to the far side of it at the next, 0.45 m, which isn't.
  {
    const { graph, walls } = slanted();
    const e = graph.edges[0];
    assert.ok(graph.clear(e, walls, 0.28));
    const here = { lo: 0, hi: 0 };
    const next = { lo: 0, hi: 0 };
    for (let x = 38; x < 41; x += 0.5) {
      graph.width(e, x, here);
      graph.width(e, x + 0.5, next);
      assert.ok(Math.abs(here.hi - here.lo - 0.6) < 0.01, `${x} m along: ${(here.hi - here.lo).toFixed(2)} m across`);
      assert.ok(Math.abs(next.hi - here.lo - 0.45) < 0.01, `${x} m along: ${(next.hi - here.lo).toFixed(2)} m to the far side of it a step on`);
    }
  }
  // Two sent to meet at every point along it and either side of it; and three, one behind the first.
  let runs = 0;
  let waited = 0;
  for (const three of [false, true])
    for (let meet = 36; meet <= 43; meet += 0.5)
      for (const lats of [[0, 0], [0.45, -0.3]]) {
        const { graph, walls, crowd } = slanted();
        const put = (s, dir, lat) => {
          const a = crowd.spawn(graph.edges[0], s, dir);
          a.pref = a.speed = 1.3;
          a.side = a.lat = lat;
          return a;
        };
        const one = put(meet - 7, 1, lats[0]);
        const other = put(meet + 7, -1, lats[1]);
        const behind = three ? put(meet - 9.2, 1, lats[0]) : null;
        let stood = 0;
        let run = 0;
        const nearest = walk(crowd, 30, {
          walls,
          each: () => {
            run = one.speed < 0.15 && other.speed < 0.15 && Math.abs(one.x - other.x) < 1.6 ? run + 1 : 0;
            stood = Math.max(stood, run / 60);
          },
        });
        const at = `${three ? 'three' : 'two'} meeting ${meet} m along, ${lats} across`;
        const ev = crowd.events;
        assert.ok(nearest > 0.5, `${at}: nearest ${nearest.toFixed(2)} m`);
        assert.ok(stood < 1, `${at}: stood facing each other ${stood.toFixed(1)} s`);
        assert.equal(ev.sidled + ev.wentBack + ev.gaveWay + ev.jammed + ev.squeezed, 0, `${at}: ${JSON.stringify(ev)}`);
        assert.ok(one.x > meet + 4 && other.x < meet - 4 && (!behind || behind.x > meet + 2), `${at}: all through, ${one.x.toFixed(1)}, ${other.x.toFixed(1)}`);
        waited += ev.waited;
        runs++;
      }
  assert.equal(runs, 60);
  assert.ok(waited >= 30, `and it's by waiting short of it that they do: ${waited} waits`);
});

test('two who come into narrow places either end of a pocket at once have not met in one: they walk on to the pocket and pass there, and neither is sent back', () => {
  // Two gaps one person wide, 2 m long, with 3 m of the path at its full width between them. One
  // sent into each, at every timing from the first a few metres ahead to the second.
  let runs = 0;
  for (let lead = -3; lead <= 3; lead += 0.5) {
    const graph = new WalkGraph([sidewalk(1, [[0, 0], [80, 0]])]);
    const walls = new Obstacles(
      [[36, 38], [41, 43]].flatMap(([from, to]) => [
        { minX: from, maxX: to, minZ: 0.4, maxZ: 4 },
        { minX: from, maxX: to, minZ: -4, maxZ: -0.4 },
      ]),
    );
    const crowd = new Crowd({ graph, obstacles: walls, seed: 3, linger: 0 });
    const a = crowd.spawn(graph.edges[0], 30.5 + lead, 1);
    const b = crowd.spawn(graph.edges[0], 48.5, -1);
    a.pref = b.pref = 1.3;
    const nearest = walk(crowd, 30, { walls });
    const at = `the first ${lead} m ahead`;
    const ev = crowd.events;
    assert.ok(nearest > 0.5, `${at}: nearest ${nearest.toFixed(2)} m`);
    assert.equal(ev.wentBack + ev.gaveWay + ev.jammed + ev.squeezed, 0, `${at}: ${JSON.stringify(ev)}`);
    assert.ok(a.x > 45.5 && b.x < 33.5, `${at}: both through, ${a.x.toFixed(1)} and ${b.x.toFixed(1)}`);
    runs++;
  }
  assert.equal(runs, 13);
});

test('a corner onto a path whose clear part lies over to one side is not a narrow place: the sides of one stretch are not set against the sides of the next', () => {
  // A sidewalk that turns a square corner onto a wider one, with a planter along the near side of
  // that from a step in. Either side of the corner there's room for two and to spare. (Set against
  // each other, the right-hand side of the one and the left-hand side of the other were half a
  // metre apart, which they aren't: they're on paths that lie different ways. The corner was taken
  // for a place to wait before, and whoever waited stood at it, in the way of whoever came round.)
  let runs = 0;
  for (const near of [-0.5, -0.4, -0.3])
    for (const from of [-1, -0.75]) {
      const graph = new WalkGraph([sidewalk(1, [[0, -45], [0, 0]]), sidewalk(2, [[0, 0], [-45, 0]], { width: 3.6 })]);
      const walls = new Obstacles([{ minX: -8, maxX: from, minZ: near, maxZ: 4 }]);
      const crowd = new Crowd({ graph, obstacles: walls, seed: 3, linger: 0, max: 4 });
      const stub = graph.edges.find((e) => Math.abs(e.ex) < 1e-6);
      const arm = graph.edges.find((e) => e !== stub);
      const at = `a planter from ${-from} m in, ${-near} m over`;
      const w = { lo: 0, hi: 0 };
      for (const e of [stub, arm]) {
        assert.ok(graph.clear(e, walls, 0.28));
        const toward = e === stub ? (stub.az < -1 ? 1 : -1) : arm.ax === 0 && arm.az === 0 ? -1 : 1; // (the way to the corner along it)
        for (let back = 0; back <= 6; back += 0.5) {
          graph.width(e, toward > 0 ? e.len - back : back, w);
          assert.ok(w.hi - w.lo >= 0.9, `${at}: ${(w.hi - w.lo).toFixed(2)} m of room ${back} m from the corner`); // (0.56 m is room for two)
        }
      }
      // Someone coming up to the corner, 4 m short of it, looking ahead round it.
      const toward = stub.az < -1 ? 1 : -1;
      const a = crowd.spawn(stub, toward > 0 ? stub.len - 4 : 4, toward);
      a.plan.length = 1;
      a.pending.length = 0;
      a.plan.push({ edge: arm, dir: arm.ax === 0 && arm.az === 0 ? 1 : -1, start: stub.len });
      a.here = a.odo;
      crowd._narrows(a);
      assert.equal(a.pinchAt, Infinity, `${at}: a narrow place ${a.pinchAt} m on, ${a.pinchW} m wide`);
      runs++;
    }
  assert.equal(runs, 6);
});

/**
 * Three sidewalks that meet at 40 m along the first, one going straight on and two going off to
 * the sides; the one straight on runs between walls from a step and a half past the joining,
 * `gap` m apart. `arms`: without the two to the sides, it's one straight path with a narrow place on it.
 */
function joining({ gap = 0.9, arms = true } = {}) {
  const paths = [sidewalk(1, [[0, 0], [40, 0]]), sidewalk(2, [[40, 0], [80, 0]])];
  if (arms) paths.push(sidewalk(3, [[40, 0], [40, 30]]), sidewalk(4, [[40, 0], [40, -30]]));
  const graph = new WalkGraph(paths);
  const walls = new Obstacles([
    { minX: 41.6, maxX: 46.6, minZ: gap / 2, maxZ: 4 },
    { minX: 41.6, maxX: 46.6, minZ: -4, maxZ: -gap / 2 },
  ]);
  const crowd = new Crowd({ graph, obstacles: walls, seed: 3, linger: 0, max: 4 });
  const ends = (e) => [[e.ax, e.az], [e.ax + e.ex * e.len, e.az + e.ez * e.len]];
  const edge = (x, z) => graph.edges.find((e) => e && ends(e).some(([px, pz]) => Math.hypot(px - 40, pz) < 0.01) && ends(e).some(([px, pz]) => Math.hypot(px - x, pz - z) < 0.01));
  // (Someone `back` metres short of the joining on the way in from `from`, and on by `to`.)
  const put = (from, to, back, lat, pace = 1.3) => {
    const first = edge(...from);
    const dir = Math.hypot(first.ax - 40, first.az) < 0.01 ? -1 : 1;
    const a = crowd.spawn(first, dir > 0 ? first.len - back : back, dir);
    a.pref = a.speed = pace;
    a.side = a.lat = lat;
    crowd._carrot(a);
    a.x = crowd._p.x;
    a.z = crowd._p.z;
    const next = edge(...to);
    a.plan.length = 1;
    a.pending.length = 0;
    a.plan.push({ edge: next, dir: Math.hypot(next.ax - 40, next.az) < 0.01 ? 1 : -1, start: first.len });
    return a;
  };
  return { graph, walls, crowd, put };
}

test('nobody waits for a narrow place at the joining of ways it opens onto, with a place to wait short of that: whoever comes out may turn any of them', () => {
  // The place to wait, from five metres short of the joining: on a straight path it's the last
  // of the room before the walls, which here is where the ways join. Where they do, it's a step
  // and a half short of that. And from nearer than that, it's where it would have been.
  const mouth = (arms, back) => {
    const { graph, walls, crowd, put } = joining({ arms });
    for (const e of graph.edges) if (e) assert.ok(graph.clear(e, walls, 0.28));
    const a = put([0, 0], [80, 0], back, 0);
    a.here = a.odo;
    crowd._narrows(a);
    assert.ok(a.pinchAt < Infinity, 'the walls are a narrow place');
    return back - a.mouthAt; // (how far short of the joining)
  };
  const straight = mouth(false, 5);
  assert.ok(straight < 0.6, `on one straight path: ${straight.toFixed(2)} m short of where the others would join`);
  const short = mouth(true, 5);
  assert.ok(short >= 1.5, `where three ways join: ${short.toFixed(2)} m short of it`);
  // (Where they are: not on through the joining to the last of the room, in the mouth of the narrow place.)
  const late = mouth(true, 1.2);
  assert.ok(late <= 1.2 && late > 1.1, `from a step short of it, with no such place left: ${late.toFixed(2)} m short of it`);
  // And walked: one going in, one coming out and off to either side. Nobody brushes by anybody.
  let runs = 0;
  for (const turn of [30, -30])
    for (let lead = 2; lead <= 14; lead++)
      for (const lat of [0, 0.5]) {
        const { crowd, walls, put } = joining();
        const going = put([0, 0], [80, 0], 12, lat);
        const coming = put([80, 0], [40, turn], 4 + lead, 0);
        const nearest = walk(crowd, 40, { walls });
        const at = `out and off to ${turn > 0 ? 'the right of' : 'the left of'} whoever's going in, ${lead} m into it, ${lat} across`;
        const ev = crowd.events;
        assert.ok(nearest > 0.5, `${at}: nearest ${nearest.toFixed(2)} m`);
        assert.equal(ev.sidled + ev.wentBack + ev.gaveWay + ev.jammed + ev.squeezed, 0, `${at}: ${JSON.stringify(ev)}`);
        assert.ok(going.x > 50 && Math.abs(coming.z) > 8, `${at}: both through, ${going.x.toFixed(1)} and ${coming.z.toFixed(1)}`);
        runs++;
      }
  assert.equal(runs, 52);
});

/**
 * Three sidewalks that meet at a point: one comes up to it from 30 m off, one goes straight on
 * from it, and one goes off at a square corner, to the left of the first (`turn` 1) or to the
 * right (-1). The one round the corner runs between walls 0.9 m apart from `from` m in, for 8 m:
 * a narrow place that opens straight onto the joining. `band`: where across that way the walls
 * leave room, in metres to the right of someone going in. Someone comes up to the corner to go in
 * (`lat` to the right of their own way), and someone `lead` m further off comes out through the
 * narrow place and leaves by the way straight on from the first (`out` 'on') or by the way the
 * first came ('back'). Returns the nearest the two came, what happened, how far short of the corner
 * the first stood while the other was still to come through (and whether that was past it, or
 * round it), and whether both got where they were going.
 * `pocket`: two narrow places instead, 3 m long each, with that many metres of room between them.
 * `after`: how long the first stood (s) while the other was out of the narrow place next the
 * joining and walking, with nothing but room from there to where the ways meet.
 * `strip`: the narrow place 2.5 m long instead, and that many metres on from it between walls
 * 1.25 m apart: room for two to pass in, shoulder first, and none to stand aside in. `held`: how
 * long whoever came that way stood in it (s). `swap`: they're the first of the two, by who they are.
 * `far`: the two of them far off, as the crowd keeps those nobody is near.
 */
function corner({ turn = 1, band = 0.5, from = 1, out = 'on', lead, lat = 0, width = 1.8, pocket = 0, strip = 0, swap = false, far = false }) {
  const Z = turn; // (the way in comes up from -Z; to the right of someone walking +x is +z)
  const graph = new WalkGraph([sidewalk(1, [[0, -30 * Z], [0, 0]], { width }), sidewalk(2, [[0, 0], [0, 30 * Z]], { width }), sidewalk(3, [[0, 0], [45, 0]], { width })]);
  const zc = band * Z;
  const between = (minX, maxX, gap = 0.9) => [
    { minX, maxX, minZ: zc + gap / 2, maxZ: 4 },
    { minX, maxX, minZ: -4, maxZ: zc - gap / 2 },
  ];
  const end = strip ? from + 2.5 + strip : pocket ? from + 6 + pocket : from + 8; // (where the last of the walls stops)
  const walls = new Obstacles(
    strip ? [...between(from, from + 2.5), ...between(from + 2.5, end, 1.25)] : pocket ? [...between(from, from + 3), ...between(from + 3 + pocket, end)] : between(from, end),
  );
  const crowd = new Crowd({ graph, obstacles: walls, seed: 3, linger: 0, max: 4 });
  for (const e of graph.edges) if (e) assert.ok(graph.clear(e, walls, 0.28));
  const ends = (e) => [[e.ax, e.az], [e.ax + e.ex * e.len, e.az + e.ez * e.len]];
  const edge = (x, z) => graph.edges.find((e) => e && ends(e).some(([px, pz]) => Math.hypot(px, pz) < 0.01) && ends(e).some(([px, pz]) => Math.hypot(px - x, pz - z) < 0.01));
  const toIt = (e) => (Math.hypot(e.ax, e.az) < 0.01 ? -1 : 1); // (the way along it that ends at the joining)
  const put = (first, next, back, across) => {
    const a = crowd.spawn(first, toIt(first) > 0 ? first.len - back : back, toIt(first));
    a.pref = a.speed = 1.3;
    a.side = a.lat = across;
    crowd._carrot(a);
    a.x = crowd._p.x;
    a.z = crowd._p.z;
    a.plan.length = 1;
    a.pending.length = 0;
    a.plan.push({ edge: next, dir: -toIt(next), start: first.len });
    return a;
  };
  const comes = () => put(edge(45, 0), out === 'on' ? edge(0, 30 * Z) : edge(0, -30 * Z), 10 + lead, 0);
  let coming = swap ? comes() : null;
  const going = put(edge(0, -30 * Z), edge(45, 0), 12, lat);
  coming ??= comes();
  let stoodAt = Infinity; // how far short of the corner the first stood, along their own way, at the least
  let past = false; // stood past the corner, or round it
  let after = 0;
  let held = 0;
  const nearest = walk(crowd, strip ? 36 : 30, {
    walls,
    tierAt: far ? FAR : null,
    each: () => {
      if (strip && coming.speed < 0.05 && coming.x > from + 2.5 && coming.x < end) held += 1 / 60;
      if (going.speed < 0.05 && coming.speed > 0.5 && coming.x > 1.7 && coming.x < from - 0.5 && Math.abs(coming.z) < 1.5) after += 1 / 60;
      const still = coming.x > -1.5 && coming.x < end + 0.6 && Math.abs(coming.z) < 1.5; // (in the narrow place yet, or the joining)
      if (!still || going.speed > 0.05 || going.x > from) return;
      stoodAt = Math.min(stoodAt, -going.z * Z);
      if (going.z * Z > 0.1 || (going.x > 0.45 && -going.z * Z < 0.45)) past = true;
    },
  });
  return { nearest, events: crowd.events, stoodAt, past, after, held, through: going.x > end + 0.6 && (out === 'on' ? coming.z * Z > 6 : coming.z * Z < -6) };
}

test('round a square corner from a narrow place that opens onto a joining of ways, whoever waits for someone to come out of it waits where they are, short of the joining, till the other is through that too', () => {
  // The way in is round a corner, and there's no seeing who's in the narrow place till the point a
  // person follows is round it: a step short of the corner. (They went on through the joining to
  // the last of the room, the mouth of the narrow place, and over to the right there: round a
  // corner to the left, that's the way straight on, and whoever came out turned into them. On the
  // street the two went by shoulder first at 0.43 m; here the one waiting was sent back.)
  // The place to wait, as found from a step short of the corner: here.
  {
    const graph = new WalkGraph([sidewalk(1, [[0, -30], [0, 0]]), sidewalk(2, [[0, 0], [0, 30]]), sidewalk(3, [[0, 0], [45, 0]])]);
    const walls = new Obstacles([
      { minX: 1, maxX: 9, minZ: 0.95, maxZ: 4 },
      { minX: 1, maxX: 9, minZ: -4, maxZ: 0.05 },
    ]);
    const crowd = new Crowd({ graph, obstacles: walls, seed: 3, linger: 0, max: 4 });
    for (const e of graph.edges) if (e) assert.ok(graph.clear(e, walls, 0.28));
    const up = graph.edges.find((e) => e && Math.abs(e.ex) < 1e-6 && Math.min(e.az, e.az + e.ez * e.len) < -1);
    const round = graph.edges.find((e) => e && Math.abs(e.ez) < 1e-6);
    const toward = up.az < -1 ? 1 : -1;
    const a = crowd.spawn(up, toward > 0 ? up.len - 1 : 1, toward);
    a.plan.length = 1;
    a.pending.length = 0;
    a.plan.push({ edge: round, dir: round.ax === 0 && round.az === 0 ? 1 : -1, start: up.len });
    a.here = a.odo;
    crowd._narrows(a);
    assert.ok(a.pinchAt < Infinity && a.pinchAt > 1, `the walls are a narrow place, past the corner: ${a.pinchAt} m on`);
    assert.equal(a.mouthAt, 0, 'the place to wait is where they are');
    assert.equal(a.mouthShort, true, 'and it is short of where the ways join');
  }
  // And walked. The corner to the left, the one coming out leaving by the way straight on; and
  // the corner to the right, the one coming out leaving either way.
  let runs = 0;
  const cases = [];
  for (const band of [0.5, -0.5]) for (const from of [1, 1.6]) cases.push({ turn: 1, band, from, out: 'on' });
  for (const out of ['on', 'back']) cases.push({ turn: -1, band: 0, from: 1, out });
  // (The one coming out is in the narrow place, from a metre in to most of the way, as the other
  // comes up to the corner.)
  for (const c of cases)
    for (let lead = 3; lead <= 7; lead++)
      for (const lat of [0, 0.5]) {
        const got = corner({ ...c, lead, lat });
        const at = `a corner to the ${c.turn > 0 ? 'left' : 'right'}, room ${c.band} m to the right of the way in from ${c.from} m, out and ${c.out}, ${lead} m behind, ${lat} across`;
        const ev = got.events;
        assert.ok(got.nearest > 0.5, `${at}: nearest ${got.nearest.toFixed(2)} m`);
        assert.equal(ev.sidled + ev.wentBack + ev.gaveWay + ev.jammed + ev.squeezed, 0, `${at}: ${JSON.stringify(ev)}`);
        assert.equal(got.past, false, `${at}: stood through the joining or round the corner, ${got.stoodAt.toFixed(2)} m short of it`);
        assert.ok(got.through, `${at}: both through`);
        runs++;
      }
  assert.equal(runs, 60);
});

test('out of one narrow place into a pocket, with another to come through before the joining, whoever came out is waited for still; out of the last of them, with room from there to the joining, nobody waits on', () => {
  // Two narrow places round the corner, and room between them. The one waiting short of the
  // joining was let go as the other came out of the far one into the pocket: out of a narrow
  // place, and not within a step of where the ways meet. They set off for the near one, with the
  // right to it by the rule for two who've neither of them gone in yet; the other, with someone
  // stood round a corner to go by and no more, came on into it too. Met in the middle, and one
  // of them sent back the way they came.
  for (const c of [
    { turn: -1, pocket: 3, lat: 0 },
    { turn: -1, pocket: 3, lat: 0.5 },
    { turn: 1, pocket: 2, lat: 0, width: 2.4 },
  ]) {
    const got = corner({ ...c, band: 0.5, from: 1, out: 'on', lead: 7 });
    const at = `a corner to the ${c.turn > 0 ? 'left' : 'right'}, a pocket of ${c.pocket} m, ${c.lat} across`;
    const ev = got.events;
    assert.ok(got.nearest > 0.5, `${at}: nearest ${got.nearest.toFixed(2)} m`);
    assert.ok(ev.waited >= 1, `${at}: someone waited: ${JSON.stringify(ev)}`);
    assert.equal(ev.sidled + ev.wentBack + ev.gaveWay + ev.jammed + ev.squeezed, 0, `${at}: ${JSON.stringify(ev)}`);
    assert.equal(got.past, false, `${at}: stood through the joining or round the corner, ${got.stoodAt.toFixed(2)} m short of it`);
    assert.ok(got.through, `${at}: both through`);
  }
  // And that's for a narrow place still between the two of them. One narrow place, 3 m on from
  // the corner: out of it, the other has nothing but room from there to the joining, and is
  // someone to walk on and pass. The wait ends as they come out. (Held till they'd come all the
  // way to where the ways meet, it was most of a second more of standing for nothing: and at a
  // bend with the other coming round it, a stand face to face and by shoulder first.)
  let runs = 0;
  for (let lead = 5; lead <= 7; lead++)
    for (const lat of [0, 0.5]) {
      const got = corner({ turn: 1, band: 0.5, from: 3, out: 'on', lead, lat });
      assert.ok(got.events.waited >= 1, `${lead} m behind, ${lat} across: waited for them in the narrow place: ${JSON.stringify(got.events)}`);
      assert.ok(got.after < 0.35, `${lead} m behind, ${lat} across: stood ${got.after.toFixed(2)} s more with them out of it`);
      runs++;
    }
  assert.equal(runs, 6);
});

test('at a narrow place neither is in yet, whoever has nowhere short of it to stand aside comes through, and whoever has the room waits: whichever is the first of them; and stood short of the joining, cutting the corner or not', () => {
  // A narrow place 2.5 m long that opens onto the joining, round the corner; and on from it,
  // 9 m between walls with room for two to pass shoulder first and none to stand aside in. One
  // comes up to the corner as the other, along that, is a step or two from their end of the
  // narrow place. (The first of the two went first, by who they are and nothing else. With that
  // the one at the corner, the other was stopped where they stood, in the one place on the whole
  // way with nowhere to be passed in: a step short of the narrow place, or as near it as their
  // stopping took them, which was in it. In it, it was theirs after all; the one at the corner,
  // a step from their own end of it by then and stopping in their turn, was in it too. On the
  // street the two met in the middle and one was sent back.)
  let runs = 0;
  for (const swap of [false, true])
    for (const turn of [-1, 1])
      for (const out of ['on', 'back'])
        for (const lead of [5, 5.5, 6, 6.5]) {
          const got = corner({ turn, band: 0, from: 1, out, lead, strip: 9, swap });
          const at = `a corner to the ${turn > 0 ? 'left' : 'right'}, out ${out}, ${lead} m behind, ${swap ? 'the one along the walls' : 'the one at the corner'} first by who they are`;
          const ev = got.events;
          assert.ok(got.held < 0.1, `${at}: the one with nowhere to stand aside stood ${got.held.toFixed(1)} s between the walls`);
          assert.ok(ev.waited >= 1 && Number.isFinite(got.stoodAt), `${at}: the one with the room waited: ${JSON.stringify(ev)}`);
          assert.ok(got.nearest > 0.5, `${at}: nearest ${got.nearest.toFixed(2)} m`);
          assert.equal(ev.sidled + ev.wentBack + ev.gaveWay + ev.jammed + ev.squeezed, 0, `${at}: ${JSON.stringify(ev)}`);
          assert.ok(got.through, `${at}: both through`);
          runs++;
        }
  assert.equal(runs, 32);
  // And the one with the room, who keeps to the inside of the corner and is cutting it when they
  // first see who's coming. By how far along their way they've come, less the straight line to
  // the point they follow, they're through the joining already; on the ground they're a step
  // short of it. (Taken to be through it, they went on to stand in the mouth of the narrow
  // place, and set off into it as the other came out: brushed there, at one timing in ten.)
  // Short of the joining, where they are, like anyone who waits for someone coming out of it.
  runs = 0;
  for (const lead of [5.5, 6, 6.5, 7, 7.5])
    for (const out of ['on', 'back']) {
      const got = corner({ turn: -1, band: 0, from: 1, out, lead, lat: 0.5, strip: 9 });
      const at = `the inside of a corner to the right, out ${out}, ${lead} m behind`;
      const ev = got.events;
      assert.ok(got.nearest > 0.5, `${at}: nearest ${got.nearest.toFixed(2)} m`);
      assert.equal(got.past, false, `${at}: stood through the joining or round the corner, ${got.stoodAt.toFixed(2)} m short of it`);
      assert.equal(ev.sidled + ev.wentBack + ev.gaveWay + ev.jammed + ev.squeezed, 0, `${at}: ${JSON.stringify(ev)}`);
      assert.ok(got.through, `${at}: both through`);
      runs++;
    }
  assert.equal(runs, 10);
});

test('out of a narrow place round a corner, the point they follow is out of it before they are: in it still, they aren\'t stopped there for someone coming across the joining, and whoever would go in waits for them', () => {
  // The one coming out is the nearer the joining of the two, by a little or a lot. The point they
  // follow turns the corner a step ahead of them, and by how far along their way that puts them
  // they're out of the narrow place: a metre short of the end of it, where they stand.
  // (Out of it, they were anyone at a joining of ways. The one coming up to go in was across
  // their way and on their right: they stopped for them, in the narrow place or the mouth of it,
  // and the other came on round the corner at them. Brushed there, or by shoulder first.)
  let runs = 0;
  for (const c of [
    { band: -0.5, out: 'on', lead: 0.5, lat: 0 },
    { band: -0.5, out: 'on', lead: 0.5, lat: 0, width: 2.4 },
    { band: -0.5, out: 'back', lead: 1.5, lat: 0 },
    { band: -0.5, out: 'back', lead: 1.75, lat: 0 },
    { band: -0.5, out: 'back', lead: 2, lat: 0.5 },
    { band: 0.5, out: 'back', lead: 1, lat: 0 },
  ]) {
    const got = corner({ turn: 1, from: 1, ...c });
    const at = `the clear part ${c.band} across, out ${c.out}, ${c.lead} m behind, ${c.lat} across, ${c.width ?? 1.8} m wide`;
    const ev = got.events;
    assert.ok(got.nearest > 0.7, `${at}: nearest ${got.nearest.toFixed(2)} m`);
    assert.equal(ev.sidled + ev.wentBack + ev.gaveWay + ev.jammed + ev.squeezed, 0, `${at}: ${JSON.stringify(ev)}`);
    assert.ok(got.through, `${at}: both through`);
    runs++;
  }
  assert.equal(runs, 6);
  // And a little further behind: the one going in has seen them, and waits short of the joining.
  // (Let go of as the other's point turned the corner, out of the narrow place by that count and
  // not within a step of where the ways meet. They set off into the mouth of it with the other
  // a metre inside: face to face there, till one of them gave it up and went back.)
  for (const c of [
    { band: 0, out: 'back', lead: 2.5 },
    { band: 0, out: 'back', lead: 2.75 },
    { band: -0.5, from: 1.6, out: 'on', lead: 1.75, width: 2.4 },
  ]) {
    const got = corner({ turn: 1, from: 1, lat: 0, ...c });
    const at = `the clear part ${c.band} across, from ${c.from ?? 1} m in, out ${c.out}, ${c.lead} m behind`;
    const ev = got.events;
    assert.ok(got.nearest > 0.55, `${at}: nearest ${got.nearest.toFixed(2)} m`);
    assert.equal(ev.wentBack + ev.gaveWay + ev.jammed + ev.squeezed, 0, `${at}: ${JSON.stringify(ev)}`);
    assert.ok(got.through, `${at}: both through`);
    runs++;
  }
  assert.equal(runs, 9);
  // Waited for till they're out of it where they stand: while they're walking, that is. Far off,
  // the one who waits stands nearer the corner, and the one coming out by the way the first came
  // stops for them a step short of the end of the narrow place. (Stood there, they were waited
  // for still: each of the two for the other, till the one coming out gave it up and went back in.)
  for (const c of [
    { from: 1, lead: 7.5, lat: 0 },
    { from: 1, lead: 7.5, lat: 0.5 },
    { from: 1, lead: 7, lat: 0.5 },
    { from: 1.6, lead: 8, lat: 0.5 },
  ]) {
    const got = corner({ turn: 1, band: 0.5, out: 'back', far: true, ...c });
    const at = `far off, from ${c.from} m in, ${c.lead} m behind, ${c.lat} across`;
    const ev = got.events;
    assert.ok(got.nearest > 0.55, `${at}: nearest ${got.nearest.toFixed(2)} m`);
    assert.equal(ev.sidled + ev.wentBack + ev.gaveWay + ev.jammed + ev.squeezed, 0, `${at}: ${JSON.stringify(ev)}`);
    assert.ok(got.through, `${at}: both through`);
    runs++;
  }
  assert.equal(runs, 13);
});

/**
 * Three sidewalks `width` m wide that meet at a point, as `corner` has them, and the one round the
 * corner between walls 0.9 m apart from 1 m in to 4 m in: the clear part `over` m to the right of
 * someone coming through it to the joining, which on a way this wide is well off the middle of it.
 * Someone comes up to the corner to go in, `lat` to their own right, from `lead` m further off than
 * 9 m; someone comes the other way from 11 m off, `side` to their own right, to go through it and
 * leave by the way the first came. The first is the first of the two by who they are: it's the
 * other who waits, at the far mouth, for someone still round the corner. Returns the nearest the
 * two came, what happened, how many times the one at the far mouth let go of their wait and took
 * it up again within a tenth of a second (`relapses`), how far on toward the mouth they came from
 * where they first waited, while the other was still to come through (`crept`), and whether both
 * got where they were going. `far`: the two of them far off, as the crowd keeps those nobody is near.
 */
function wideCorner({ width, over, side, lat, lead, far = false }) {
  const graph = new WalkGraph([sidewalk(1, [[0, -30], [0, 0]], { width }), sidewalk(2, [[0, 0], [0, 30]], { width }), sidewalk(3, [[0, 0], [45, 0]], { width })]);
  const walls = new Obstacles([
    { minX: 1, maxX: 4, minZ: -over + 0.45, maxZ: 6 }, // (to the right of someone walking -x is -z)
    { minX: 1, maxX: 4, minZ: -6, maxZ: -over - 0.45 },
  ]);
  const crowd = new Crowd({ graph, obstacles: walls, seed: 3, linger: 0, max: 4 });
  for (const e of graph.edges) if (e) assert.ok(graph.clear(e, walls, 0.28));
  const ends = (e) => [[e.ax, e.az], [e.ax + e.ex * e.len, e.az + e.ez * e.len]];
  const edge = (x, z) => graph.edges.find((e) => e && ends(e).some(([px, pz]) => Math.hypot(px, pz) < 0.01) && ends(e).some(([px, pz]) => Math.hypot(px - x, pz - z) < 0.01));
  const toIt = (e) => (Math.hypot(e.ax, e.az) < 0.01 ? -1 : 1); // (the way along it that ends at the joining)
  const put = (first, next, back, across) => {
    const a = crowd.spawn(first, toIt(first) > 0 ? first.len - back : back, toIt(first));
    a.pref = a.speed = 1.3;
    a.side = a.lat = across;
    crowd._carrot(a);
    a.x = crowd._p.x;
    a.z = crowd._p.z;
    a.plan.length = 1;
    a.pending.length = 0;
    a.plan.push({ edge: next, dir: -toIt(next), start: first.len });
    return a;
  };
  const going = put(edge(0, -30), edge(45, 0), 9 + lead, lat);
  const coming = put(edge(45, 0), edge(0, -30), 11, side);
  let relapses = 0;
  let crept = 0;
  let was = false;
  let letGo = -9; // (the frame they last let go of a wait)
  let from = null; // (where they first waited)
  let frame = 0;
  const nearest = walk(crowd, 30, {
    walls,
    tierAt: far ? FAR : null,
    each: () => {
      const waits = coming.yielding;
      if (waits && !was && frame - letGo <= 6) relapses++;
      if (!waits && was) letGo = frame;
      if (waits) from ??= coming.x;
      if (from !== null && going.x < 4.5 && !coming.tight && coming.x > 4) crept = Math.max(crept, from - coming.x);
      was = waits;
      frame++;
    },
  });
  return { nearest, events: crowd.events, relapses, crept, through: going.x > 6 && coming.z < -6 };
}

test('at the mouth of a narrow place, whoever waits for someone still round the corner waits: the step over to their own side is not what lets them off it, a frame at a time', () => {
  // The one at the far mouth waits, hard over to their own side. And how far to one side of them
  // the other is, round the corner, is by how far across the path each of them is: their own
  // step over is in it. (2.5 m to one side was someone on another path beside this one, and
  // nobody to wait for: the step took them to that, the wait was off, the step with it, a
  // centimetre back they were waiting again, and so on every frame. Dozens of waits by the
  // count, coming on toward the mouth all the while. Twice it ended in the mouth of it: brushed
  // by at 0.46 m by the one coming out, and sent back the way they'd come.)
  let runs = 0;
  for (const c of [
    { width: 4.6, over: 1.5, side: 0.6, lat: 0.9, lead: 2 },
    { width: 4.6, over: 1.2, side: 1, lat: 0.9, lead: 4 },
    { width: 4.6, over: 1.2, side: 0.6, lat: 0.9, lead: 6 },
    { width: 4.6, over: 1.5, side: 0.6, lat: 1.3, lead: 0 },
    { width: 4.6, over: 0.8, side: 0.6, lat: 1.3, lead: 2 },
    { width: 3.6, over: 0.8, side: 0.6, lat: 1.3, lead: 0 },
    { width: 3.6, over: 0.8, side: 0.6, lat: 1.3, lead: 4 },
    { width: 4.6, over: 1.5, side: 0.6, lat: 0.9, lead: 4 },
    { width: 4.6, over: 1.5, side: 1, lat: 0.9, lead: 4 },
    { width: 4.6, over: 1.2, side: 1, lat: 0.9, lead: 0, far: true },
    { width: 4.6, over: 1.5, side: 1, lat: 0.9, lead: 0, far: true },
    { width: 3.6, over: 0.8, side: 0.6, lat: 1.3, lead: 0, far: true },
  ]) {
    const got = wideCorner(c);
    const at = `${c.far ? 'far off, ' : ''}${c.width} m wide, the clear part ${c.over} m over, ${c.side} and ${c.lat} across, ${c.lead} m behind`;
    const ev = got.events;
    assert.equal(got.relapses, 0, `${at}: let go of the wait and took it up again ${got.relapses} times`);
    assert.equal(ev.waited, 1, `${at}: one wait, and ${ev.waited} by the count`);
    assert.ok(got.crept < 0.5, `${at}: came on ${got.crept.toFixed(2)} m while they waited`);
    assert.ok(got.nearest > 0.55, `${at}: nearest ${got.nearest.toFixed(2)} m`);
    assert.equal(ev.sidled + ev.wentBack + ev.gaveWay + ev.jammed + ev.squeezed, 0, `${at}: ${JSON.stringify(ev)}`);
    assert.ok(got.through, `${at}: both through`);
    runs++;
  }
  assert.equal(runs, 12);
});

test('two whose ways cross: the one with the other on their right lets them by', () => {
  const graph = new WalkGraph([sidewalk(1, [[-40, 0], [0, 0], [40, 0]]), sidewalk(2, [[0, -40], [0, 0], [0, 40]])]);
  const crowd = new Crowd({ graph, seed: 3 });
  const east = graph.edges.find((e) => e.ax === -40);
  const south = graph.edges.find((e) => e.az === -40);
  const a = crowd.spawn(east, 28, 1);
  const b = crowd.spawn(south, 28, 1);
  a.pref = b.pref = 1.3;
  a.side = b.side = 0.4;
  const nearest = walk(crowd, 16);
  assert.ok(nearest > 0.5, `nearest ${nearest.toFixed(2)} m`);
  assert.ok(Math.hypot(a.x, a.z) > 4 && Math.hypot(b.x, b.z) > 4, 'both on their way again');
  assert.equal(crowd.events.wentBack + crowd.events.squeezed, 0);
});

/**
 * Two up a path side by side to where it forks, six metres short of it: `right` on the right of
 * the path, `left` nearer its left, each `ahead` or behind the other by so much. `arms` is the way
 * each goes on from the fork, in degrees from straight on (to the right is more). Returns how near
 * they came, the longest both stood within a step of each other (s), when both were well on their
 * own way (s), and how far in front `right` was as the first of them came to the fork (`lead`, m).
 */
function fork({ arms, stagger = 0, lats = [0.68, -0.03], paces = [1.31, 1.34], seconds = 24 }) {
  // (Up the path is +z, and to a person's right there is -x.)
  const arm = (deg) => [-Math.sin((deg * Math.PI) / 180) * 30, Math.cos((deg * Math.PI) / 180) * 30];
  const graph = new WalkGraph([sidewalk(1, [[0, -30], [0, 0]]), ...[...new Set(arms)].map((deg, i) => sidewalk(2 + i, [[0, 0], arm(deg)]))]);
  const crowd = new Crowd({ graph, seed: 3, linger: 0, max: 4 });
  const stub = graph.edges.find((e) => Math.abs(e.ex) < 1e-6 && Math.min(e.az, e.az + e.ez * e.len) < -29);
  const up = stub.az < -1 ? 1 : -1;
  const node = up > 0 ? stub.b : stub.a;
  const put = (lat, back, pace, deg) => {
    const [x, z] = arm(deg);
    const way = graph.nodes[node].edges.filter((e) => e !== stub).map((e) => ({ e, d: e.a === node ? 1 : -1 })).sort((p, q) => (q.e.ex * x + q.e.ez * z) * q.d - (p.e.ex * x + p.e.ez * z) * p.d)[0];
    const a = crowd.spawn(stub, up > 0 ? stub.len - back : back, up);
    a.pref = a.speed = pace;
    a.side = a.lat = lat;
    crowd._carrot(a);
    a.x = crowd._p.x;
    a.z = crowd._p.z;
    a.plan.push({ edge: way.e, dir: way.d, start: stub.len }); // (the way they mean to go on)
    return Object.assign(a, { wx: way.e.ex * way.d, wz: way.e.ez * way.d });
  };
  const right = put(lats[0], 6 - stagger / 2, paces[0], arms[0]);
  const left = put(lats[1], 6 + stagger / 2, paces[1], arms[1]);
  const out = { nearest: Infinity, stood: 0, slowest: Infinity, away: Infinity, lead: null, events: crowd.events, right, left };
  const away = (a) => a.x * a.wx + a.z * a.wz > 3.5 && Math.abs(a.x * a.wz - a.z * a.wx) < 1.6;
  let run = 0;
  for (let t = 0; t < seconds * 60; t++) {
    crowd.update(1 / 60, {});
    const d = apart(right, left);
    out.nearest = Math.min(out.nearest, d);
    if (out.lead === null && Math.max(right.z, left.z) > -1) out.lead = right.z - left.z;
    run = right.speed < 0.05 && left.speed < 0.05 && d < 1.2 ? run + 1 : 0;
    out.stood = Math.max(out.stood, run / 60);
    if (out.away === Infinity) out.slowest = Math.min(out.slowest, right.speed, left.speed);
    if (out.away === Infinity && away(right) && away(left)) out.away = t / 60;
  }
  return out;
}

test('two side by side whose ways cross where the path forks: one drops in behind the other before it, and neither stands at the corner', () => {
  // (A fork whose left arm doubles back, where each used to take the other for someone coming at
  // them, and both stood till one gave up and went back; both arms doubling back; and a plain T.)
  for (const [name, arms, least] of [['one arm doubling back', [-137, 90], 0.5], ['the other arm doubling back', [-90, 137], 0.5], ['both doubling back', [-125, 125], 0.5], ['a T', [-90, 90], 0.55]])
    for (const stagger of [-0.4, -0.15, 0, 0.15, 0.4])
      for (const lats of [[0.68, -0.03], [0.45, -0.3]])
        for (const paces of [[1.31, 1.34], [1.25, 1.25]]) {
          const out = fork({ arms, stagger, lats, paces });
          const at = `${name}, ${stagger} m ahead, ${lats} across, at ${paces} m/s`;
          assert.ok(out.nearest > least, `${at}: nearest ${out.nearest.toFixed(2)} m`);
          assert.ok(out.stood < 0.5, `${at}: both stood ${out.stood.toFixed(1)} s`);
          assert.deepEqual({ ...out.events, waited: 0 }, { waited: 0, gaveWay: 0, sidled: 0, wentBack: 0, gaveUp: 0, jammed: 0, rested: 0, squeezed: 0, lingered: 0 }, `${at}: nobody goes back, or by shoulder first`);
          assert.ok(out.away < 12, `${at}: both on their own way after ${out.away.toFixed(1)} s`);
        }
});

test('of two whose ways cross there, whoever is in front goes first; of two about level, the one who turns the less, and whoever doubles back comes round behind them', () => {
  // (A step in front at a T is in front.)
  for (const [stagger, sign] of [[0.4, 1], [-0.4, -1]]) {
    const out = fork({ arms: [-90, 90], stagger });
    assert.ok(out.lead * sign > 0.5, `a T, the one on the ${sign > 0 ? 'right' : 'left'} 0.4 m in front: ${out.lead.toFixed(2)} m in front at the fork`);
  }
  // (Doubling back, they'd come round through where the other is walking: so it's the other first.)
  for (const [name, arms, sign] of [['the one on the right doubling back', [-137, 90], -1], ['the one on the left doubling back', [-90, 137], 1]])
    for (const stagger of [-0.15, 0, 0.15])
      for (const paces of [[1.31, 1.34], [1.34, 1.31]]) {
        const out = fork({ arms, stagger, paces });
        assert.ok(out.lead * sign > 0.5, `${name}, ${stagger} m ahead, at ${paces} m/s: the other ${(out.lead * sign).toFixed(2)} m in front at the fork`);
        assert.ok(out.stood < 0.5 && out.events.wentBack === 0 && out.away < 12, `${name}, ${stagger} m ahead: stood ${out.stood.toFixed(1)} s, went back ${out.events.wentBack}, on their way after ${out.away.toFixed(1)} s`);
      }
});

test('two side by side whose ways part without crossing walk on as they were: nobody waits for anybody', () => {
  for (const arms of [[90, -90], [45, -45], [30, -90], [90, 0], [0, -90]])
    for (const stagger of [-0.4, 0, 0.4]) {
      const out = fork({ arms, stagger });
      const at = `arms ${arms}, ${stagger} m ahead`;
      assert.ok(out.nearest > 0.55, `${at}: nearest ${out.nearest.toFixed(2)} m`);
      assert.ok(out.slowest > 0.7, `${at}: slowest ${out.slowest.toFixed(2)} m/s`);
      assert.equal(out.events.waited + out.events.wentBack, 0, at);
      assert.ok(out.away < 9, `${at}: both on their own way after ${out.away.toFixed(1)} s`);
    }
});

/**
 * Two coming opposite ways who meet at a bend in the path: one up a stretch that runs north to it,
 * the other down the stretch that leaves it `deg` degrees round to the first one's right (negative:
 * their left). Left alone they'd meet `meet` metres past the bend, as the first goes. `lats`: how
 * far to their right of the middle each walks. `width`: of the path. `post`: something a person's
 * width square standing where the two stretches meet, that far to the right of the second.
 */
function bend({ deg, meet = 0, lats = [0, 0], paces = [1.3, 1.3], seconds = 22, width = 2.4, post = null }) {
  const ax = -Math.sin((deg * Math.PI) / 180);
  const az = Math.cos((deg * Math.PI) / 180);
  const graph = new WalkGraph([sidewalk(1, [[0, -45], [0, 0]], { width }), sidewalk(2, [[0, 0], [ax * 45, az * 45]], { width })]);
  const walls = post === null ? null : new Obstacles([{ minX: -az * post - 0.28, maxX: -az * post + 0.28, minZ: ax * post - 0.28, maxZ: ax * post + 0.28 }]);
  const crowd = new Crowd({ graph, obstacles: walls, seed: 3, linger: 0, max: 4 });
  const stub = graph.edges.find((e) => Math.abs(e.ex) < 1e-6);
  const arm = graph.edges.find((e) => e !== stub);
  const node = stub.az < -1 ? stub.b : stub.a;
  const put = (e, lat, back, pace, onto) => {
    const toward = e.b === node ? 1 : -1;
    const dir = onto.a === node ? 1 : -1;
    const a = crowd.spawn(e, toward > 0 ? e.len - back : back, toward);
    a.pref = a.speed = pace;
    a.side = a.lat = lat;
    crowd._carrot(a);
    a.x = crowd._p.x;
    a.z = crowd._p.z;
    a.plan.length = 1;
    a.pending.length = 0;
    a.plan.push({ edge: onto, dir, start: e.len }); // (round the bend, and on)
    return Object.assign(a, { wx: onto.ex * dir, wz: onto.ez * dir });
  };
  const up = put(stub, lats[0], 7 + meet, paces[0], arm);
  const down = put(arm, lats[1], ((7 - meet) * paces[1]) / paces[0], paces[1], stub);
  const out = { nearest: Infinity, stood: 0, slowest: Infinity, past: Infinity, events: crowd.events, up, down };
  const away = (a) => a.x * a.wx + a.z * a.wz > 3 && Math.abs(a.x * a.wz - a.z * a.wx) < 1.6;
  let run = 0;
  for (let t = 0; t < seconds * 60 && out.past === Infinity; t++) {
    crowd.update(1 / 60, {});
    const d = apart(up, down);
    out.nearest = Math.min(out.nearest, d);
    run = up.speed < 0.05 && down.speed < 0.05 && d < 1.2 ? run + 1 : 0;
    out.stood = Math.max(out.stood, run / 60);
    out.slowest = Math.min(out.slowest, up.speed, down.speed);
    if (walls) for (const a of [up, down]) assert.equal(walls.blocked(a.x, a.z, 0.2), false, `in the post at ${a.x.toFixed(2)}, ${a.z.toFixed(2)}`);
    if (away(up) && away(down)) out.past = t / 60;
  }
  return out;
}

const NOTHING = { waited: 0, gaveWay: 0, sidled: 0, wentBack: 0, gaveUp: 0, jammed: 0, rested: 0, squeezed: 0, lingered: 0 };

test('two who meet coming opposite ways at a bend in the path pass as they would on the straight, each on their right: neither stands for the other, and nobody goes back', () => {
  // (Each cutting the corner, they come at each other from off to one side: which used to be taken
  // for someone standing in the way, or coming across it, by one or by both, and at an easy bend
  // both would stand till one gave it up and went back. Round to the right and to the left; a
  // kink, a bend, and a square corner; meeting short of it, at it and past it.)
  let runs = 0;
  for (const deg of [20, -20, 45, -45, 60, -60, 90, -90])
    for (const meet of [-1, -0.25, 0.5])
      for (const lats of [[0, 0], [0.45, -0.3]])
        for (const paces of [[1.3, 1.3], [1.1, 1.5]]) {
          const out = bend({ deg, meet, lats, paces });
          const at = `a bend of ${deg}°, meeting ${meet} m past it, ${lats} across, at ${paces} m/s`;
          assert.ok(out.nearest > 0.52, `${at}: nearest ${out.nearest.toFixed(2)} m`);
          assert.ok(out.stood < 0.3, `${at}: both stood ${out.stood.toFixed(1)} s`);
          assert.deepEqual(out.events, NOTHING, `${at}: nobody waits, goes back, or goes by shoulder first`);
          assert.ok(out.past < 11, `${at}: past each other and on their way after ${out.past.toFixed(1)} s`);
          runs++;
        }
  assert.equal(runs, 96);
});

test('on a path with only just the room for two, they pass at an easy bend as they would on the straight: there is no more room held out for than the path has', () => {
  // (A sidewalk 1.2 m wide leaves 0.6 m to stand in across it, and two can be 0.54 m apart. On the
  // wrong side of it each, too: so both step over short of the bend, across the stretch they're on.)
  let runs = 0;
  for (const deg of [20, 45, -45, 60, -60])
    for (const meet of [-1, -0.25, 0.5])
      for (const lats of [[0, 0], [-0.3, -0.3], [0.2, 0.2]]) {
        const out = bend({ deg, meet, lats, width: 1.2 });
        const at = `a bend of ${deg}° in a narrow path, meeting ${meet} m past it, ${lats} across`;
        assert.ok(out.nearest > 0.5, `${at}: nearest ${out.nearest.toFixed(2)} m`);
        assert.ok(out.stood < 0.3, `${at}: both stood ${out.stood.toFixed(1)} s`);
        assert.deepEqual(out.events, NOTHING, `${at}: nobody waits, goes back, or goes by shoulder first`);
        assert.ok(out.past < 12, `${at}: past each other and on their way after ${out.past.toFixed(1)} s`);
        runs++;
      }
  assert.equal(runs, 45);
});

test('with a post standing where the two stretches meet, they still pass at the bend: nobody steps aside to behind it, stands at it, or goes back', () => {
  let runs = 0;
  for (const deg of [-45, -30, 15, 30, 45])
    for (const post of [0.54, 0.7])
      for (const meet of [-1.5, -0.5])
        for (const lats of [[0, 0], [0.45, -0.3]]) {
          const out = bend({ deg, meet, lats, post, seconds: 30 });
          const at = `a bend of ${deg}°, a post ${post} m to the side at it, meeting ${meet} m past it, ${lats} across`;
          assert.ok(out.nearest > 0.5, `${at}: nearest ${out.nearest.toFixed(2)} m`);
          assert.ok(out.stood < 0.5, `${at}: both stood ${out.stood.toFixed(1)} s`);
          assert.equal(out.events.wentBack + out.events.gaveWay + out.events.jammed + out.events.rested + out.events.squeezed, 0, `${at}: ${JSON.stringify(out.events)}`);
          assert.ok(out.past < 14, `${at}: past each other and on their way after ${out.past.toFixed(1)} s`);
          runs++;
        }
  assert.equal(runs, 40);
});

test('at a bend each makes for a little further to their own side than on the straight, and neither is slowed to a stroll to do it', () => {
  // (Cutting a corner they come nearer than they are across the path: so at one each makes for
  // that much more of it, where the path has it. Straight on, where one stretch ends and the next
  // begins is no bend at all, and they pass as anywhere else.)
  const straight = bend({ deg: 0 });
  assert.ok(straight.nearest > 0.56 && straight.nearest < 0.8, `straight on: nearest ${straight.nearest.toFixed(2)} m`);
  assert.deepEqual(straight.events, NOTHING);
  for (const deg of [45, -45, 90, -90]) {
    const out = bend({ deg });
    assert.ok(out.nearest > 0.56, `a bend of ${deg}°: nearest ${out.nearest.toFixed(2)} m`);
    assert.ok(out.slowest > 0.6, `a bend of ${deg}°: slowest ${out.slowest.toFixed(2)} m/s`);
  }
});

/**
 * Someone quick coming up behind someone slow on a straight path, and going round them, as someone
 * comes the other way. `pairs`: with someone slow in front of the one coming, too. `lats`: how far
 * to their own right of the middle the quick one, the slow one and the one coming walk.
 */
function overtaking({ lats, gap, far, pairs = false, seconds = 20 }) {
  const graph = new WalkGraph([sidewalk(1, [[0, 0], [80, 0]])]);
  const crowd = new Crowd({ graph, seed: 3, linger: 0, max: 6 });
  const put = (s, dir, lat, pace) => {
    const a = crowd.spawn(graph.edges[0], s, dir);
    a.pref = a.speed = pace;
    a.side = a.lat = lat;
    crowd._carrot(a);
    a.x = crowd._p.x;
    a.z = crowd._p.z;
    return a;
  };
  const quick = put(30, 1, lats[0], 1.5);
  put(30 + gap, 1, lats[1], 1.05);
  const coming = put(30 + far, -1, lats[2], 1.3);
  if (pairs) put(30 + far - gap, -1, lats[1], 1.05);
  let run = 0;
  let stood = 0;
  const nearest = walk(crowd, seconds, {
    each: () => {
      run = quick.speed < 0.05 && coming.speed < 0.05 && apart(quick, coming) < 1.2 ? run + 1 : 0;
      stood = Math.max(stood, run / 60);
    },
  });
  return { nearest, stood, events: crowd.events, quick, coming };
}

test('someone going round a slower walker who meets someone coming the other way makes room for the one in front of them first: nobody stands till they give it up and go back', () => {
  // (Going round the one wants them a step to the left, and the one coming, a step to the right
  // and as far: between the two they'd step nowhere, and stood facing whoever was coming, who had
  // the edge of the path at their shoulder and nowhere to go either.)
  let runs = 0;
  for (const pairs of [false, true])
    for (const lats of [[-0.5, -0.14, 0.9], [-0.3, -0.14, 0.5], [0.17, 0.55, 0.2], [0, 0.3, 0.5]])
      for (const gap of [2, 3])
        for (const far of [10, 14, 18]) {
          const out = overtaking({ lats, gap, far, pairs });
          const at = `${pairs ? 'someone slow in front of each' : 'someone slow in front of one'}, ${lats} across, ${gap} m behind them, ${far} m off`;
          assert.ok(out.nearest > 0.48, `${at}: nearest ${out.nearest.toFixed(2)} m`);
          assert.ok(out.stood < 0.9, `${at}: stood facing each other ${out.stood.toFixed(1)} s`);
          assert.equal(out.events.wentBack + out.events.gaveWay + out.events.jammed + out.events.rested + out.events.squeezed, 0, `${at}: ${JSON.stringify(out.events)}`);
          assert.ok(out.quick.x > out.coming.x + 3, `${at}: past each other: ${out.quick.x.toFixed(1)} and ${out.coming.x.toFixed(1)}`);
          runs++;
        }
  assert.equal(runs, 48);
});

/**
 * Someone quick beside or behind someone slower on a straight sidewalk `width` m wide, the slower
 * one keeping right, and a third coming the other way from `far` m off, `across` from the middle.
 * `gap`: how far behind the slower one the quick one starts (less than nothing: in front), out on
 * the left of them if that's within a couple of metres. Returns the nearest any two came, the
 * longest that the one coming stood facing either of the others, what happened, and whether all
 * three got by.
 */
function abreast({ width, paces, gap, far, across = 0, tierAt = null }) {
  const graph = new WalkGraph([sidewalk(1, [[0, 0], [90, 0]], { width })]);
  const crowd = new Crowd({ graph, seed: 3, linger: 0, max: 6 });
  const half = width / 2 - 0.3;
  const put = (s, dir, lat, side, pace) => {
    const a = crowd.spawn(graph.edges[0], s, dir);
    a.pref = a.speed = pace;
    a.lat = lat;
    a.side = side;
    crowd._carrot(a);
    a.x = crowd._p.x;
    a.z = crowd._p.z;
    return a;
  };
  const slow = put(30 + Math.max(gap, 0), 1, half - 0.05, half - 0.05, paces[1]);
  const quick = put(30 + Math.max(-gap, 0), 1, gap < 2.5 ? Math.max(-half, half - 0.79) : half - 0.2, half - 0.2, paces[0]);
  const coming = put(30 + far, -1, across, half - 0.1, paces[2]);
  let run = 0;
  let stood = 0;
  const nearest = walk(crowd, 40, {
    tierAt,
    each: () => {
      run = coming.speed < 0.15 && (quick.speed < 0.15 || slow.speed < 0.15) && Math.min(Math.abs(quick.x - coming.x), Math.abs(slow.x - coming.x)) < 1.6 ? run + 1 : 0;
      stood = Math.max(stood, run / 60);
    },
  });
  return { nearest, stood, events: crowd.events, through: quick.x > coming.x + 4 && slow.x > coming.x + 4 };
}

test('on a path with room for two abreast and no more, someone going round a slower walker gets back in line behind them while someone comes the other way: nobody comes on between the two of them shoulder first, near or far off', () => {
  // (A quick walker gains a few centimetres a second on a slow one: the two are side by side for
  // a quarter of a minute, the path full from edge to edge, and whoever met them went between.)
  let runs = 0;
  for (const tierAt of [null, FAR])
    for (const width of [1.5, 1.7])
      for (const paces of [[1.27, 1.17, 1.34], [1.5, 1.05, 1.3]])
        for (const gap of [-1.2, -0.6, 0.2, 1.2, 2.2, 3.5])
          for (const far of [8, 12, 19]) {
            const out = abreast({ width, paces, gap, far, across: far === 12 ? 0 : width / 2 - 0.4, tierAt });
            const at = `${tierAt ? 'far off' : 'near'}, a path ${width} m wide, paces ${paces}, ${gap} m behind, someone coming from ${far} m`;
            assert.ok(out.nearest > 0.5, `${at}: nearest ${out.nearest.toFixed(2)} m`);
            assert.ok(out.stood < 0.6, `${at}: stood facing each other ${out.stood.toFixed(1)} s`);
            assert.equal(out.events.sidled + out.events.wentBack + out.events.gaveWay + out.events.jammed + out.events.squeezed, 0, `${at}: ${JSON.stringify(out.events)}`);
            assert.ok(out.through, `${at}: all past each other`);
            runs++;
          }
  assert.equal(runs, 144);
  // And with room for three, nobody gives up going round anybody: the quick one is by the slow
  // one as soon as they would have been with nobody coming.
  const by = (far) => {
    const graph = new WalkGraph([sidewalk(1, [[0, 0], [90, 0]], { width: 3.2 })]);
    const crowd = new Crowd({ graph, seed: 3, linger: 0, max: 6 });
    const put = (s, dir, lat, pace) => {
      const a = crowd.spawn(graph.edges[0], s, dir);
      a.pref = a.speed = pace;
      a.side = a.lat = lat;
      return a;
    };
    const slow = put(33, 1, 1.2, 1.05);
    const quick = put(30, 1, 1.1, 1.5);
    if (far) put(30 + far, -1, 1.2, 1.3);
    let when = Infinity;
    const nearest = walk(crowd, 20, { each: (list, t) => { if (quick.x > slow.x + 1 && t < when) when = t; } });
    return { when, nearest };
  };
  const alone = by(0);
  const met = by(14);
  assert.ok(met.nearest > 0.56, `nearest ${met.nearest.toFixed(2)} m`);
  assert.ok(met.when < alone.when + 0.5, `by them in ${met.when.toFixed(1)} s with someone coming, ${alone.when.toFixed(1)} s with nobody`);
});

// ------------------------------------------------------------------ past someone standing

/**
 * People coming opposite ways along a straight sidewalk past someone standing on it: a player, `z`
 * across it, or one of the crowd (`one`: the way they were walking) who has stopped at the side
 * of it for a look about, as they do. `each` of them each way, `gap` metres apart, the first two
 * set to meet `meet` metres past whoever's standing (the first one's way). Returns the nearest any
 * two of the crowd came, and any of them to whoever's standing; the longest that two of those
 * walking stood within a step of each other, both of them; what happened; and how many are past
 * and still going the way they set out.
 */
function standing({ width = 2.4, z = 0, one = 0, meet = 0, lats = [0, 0], each = 1, gap = 2.6, seconds = 30 }) {
  const graph = new WalkGraph([sidewalk(1, [[0, 0], [120, 0]], { width })]);
  const crowd = new Crowd({ graph, seed: 3, linger: 0, max: 2 * each + 3 });
  let player = { x: 60, z };
  const put = (s, dir, lat, pace) => {
    const a = crowd.spawn(graph.edges[0], s, dir);
    a.pref = a.speed = pace;
    a.side = a.lat = lat;
    crowd._carrot(a);
    a.x = crowd._p.x;
    a.z = crowd._p.z;
    return a;
  };
  if (one) {
    player = put(60 - 3 * one, one, 0.3, 1.2);
    for (let t = 0; t < 600; t++) {
      crowd.update(1 / 60, {});
      if (Math.abs(player.x - 60) < 0.05 && !(player.stand > 0)) player.stand = 200; // (as when the moment comes round by itself: `lingerIn`)
    }
    assert.ok(player.stand > 0 && player.speed < 0.05 && Math.abs(player.z) > width / 2 - 0.5, `stood at the side: ${player.z.toFixed(2)} across`);
  }
  const list = [];
  for (let i = 0; i < each; i++) {
    list.push(put(60 + meet - 9 - gap * i, 1, lats[(2 * i) % lats.length], 1.3 - 0.06 * (i % 3)));
    list.push(put(60 + meet + 9 + gap * i, -1, lats[(2 * i + 1) % lats.length], 1.3 - 0.06 * ((i + 1) % 3)));
  }
  let run = 0;
  let stood = 0;
  let nearPlayer = Infinity;
  const nearest = walk(crowd, seconds, {
    people: one ? null : [player],
    each: () => {
      let facing = false;
      for (let i = 0; i < list.length; i++) {
        nearPlayer = Math.min(nearPlayer, apart(list[i], player));
        for (let j = i + 1; j < list.length; j++) if (list[i].speed < 0.15 && list[j].speed < 0.15 && apart(list[i], list[j]) < 1.6) facing = true;
      }
      run = facing ? run + 1 : 0;
      stood = Math.max(stood, run / 60);
    },
  });
  const by = list.filter((a, i) => (i % 2 === 0 ? a.plan[0].dir > 0 && a.x > 63 : a.plan[0].dir < 0 && a.x < 57)).length;
  return { nearest, nearPlayer, stood, events: crowd.events, by, of: list.length };
}

const MEETS = [-2, -1, -0.5, 0, 0.5, 1, 2];
const ACROSS = [[0, 0], [0.45, -0.3], [-0.3, 0.45], [0.5, 0.5]];

test('two who meet where someone is standing in the middle of the path go by one each side of them, each on their own: neither stands for the other, goes back, or comes up against whoever is stood there', () => {
  // (Each went round by whichever side they happened to be nearer, which was the same side for
  // both as often as not: one stood beside the player with nowhere to go, and went back.)
  let runs = 0;
  for (const z of [-0.2, 0, 0.2])
    for (const meet of MEETS)
      for (const lats of ACROSS) {
        const out = standing({ z, meet, lats });
        const at = `stood ${z} across, the two meeting ${meet} m past them, ${lats} across`;
        assert.ok(out.nearest > 0.52, `${at}: nearest ${out.nearest.toFixed(2)} m`);
        assert.ok(out.nearPlayer > 0.58, `${at}: nearest the one standing ${out.nearPlayer.toFixed(2)} m`);
        assert.ok(out.stood < 0.5, `${at}: stood facing each other ${out.stood.toFixed(1)} s`);
        assert.equal(out.events.wentBack + out.events.gaveWay + out.events.jammed + out.events.sidled, 0, `${at}: ${JSON.stringify(out.events)}`);
        assert.equal(out.by, 2, `${at}: both past`);
        runs++;
      }
  assert.equal(runs, 84);
});

test('where there is room to pass someone standing on one side of them only, the one whose side of the path it is not waits behind them till the other is through: nobody stands facing anybody till they give it up, and nobody goes back', () => {
  // (A path with the room for two and no more, and the player off the middle of it. Whoever came
  // to them second was wanted a step one way to go round the player and a step the other for
  // whoever was coming, took neither, and stood a centimetre short of passing room, the other a
  // centimetre short the other side: six seconds of it, or one of them back the way they came.)
  let runs = 0;
  let waited = 0;
  for (const z of [-0.5, -0.3, -0.1, 0.1, 0.3, 0.5])
    for (const meet of MEETS)
      for (const lats of ACROSS) {
        const out = standing({ width: 1.8, z, meet, lats });
        const at = `stood ${z} across, the two meeting ${meet} m past them, ${lats} across`;
        assert.ok(out.nearest > 0.52, `${at}: nearest ${out.nearest.toFixed(2)} m`);
        assert.ok(out.nearPlayer > 0.58, `${at}: nearest the one standing ${out.nearPlayer.toFixed(2)} m`);
        assert.ok(out.stood < 0.8, `${at}: stood facing each other ${out.stood.toFixed(1)} s`);
        assert.equal(out.events.wentBack + out.events.gaveWay + out.events.jammed + out.events.sidled, 0, `${at}: ${JSON.stringify(out.events)}`);
        assert.equal(out.by, 2, `${at}: both past`);
        waited += out.events.waited;
        runs++;
      }
  assert.equal(runs, 168);
  assert.ok(waited >= 30, `and it is by waiting that they do it: ${waited} waits`);
});

test('a few each way past someone standing in the path all get by, a side each or one at a time: none gives it up and goes back, and none comes up against whoever is stood there', () => {
  let runs = 0;
  for (const width of [2.4, 3.2])
    for (const z of [-0.4, -0.2, 0, 0.2, 0.4])
      for (const gap of [1.6, 2.6, 4]) {
        const out = standing({ width, z, each: 3, gap, lats: [0.3, -0.2, 0.45, 0, -0.35, 0.2], seconds: 45 });
        const at = `a path ${width} m wide, stood ${z} across, ${gap} m apart`;
        assert.ok(out.nearest > 0.45, `${at}: nearest ${out.nearest.toFixed(2)} m`);
        assert.ok(out.nearPlayer > 0.58, `${at}: nearest the one standing ${out.nearPlayer.toFixed(2)} m`);
        assert.equal(out.events.wentBack + out.events.gaveWay + out.events.jammed, 0, `${at}: ${JSON.stringify(out.events)}`);
        assert.equal(out.by, out.of, `${at}: ${out.by} of ${out.of} past`);
        runs++;
      }
  assert.equal(runs, 30);
});

test('and the same past one of the crowd who has stopped at the side of the path for a look about: those who meet beside them get by without a stand between them, and nobody goes back', () => {
  let runs = 0;
  for (const each of [1, 3])
    for (const one of [1, -1])
      for (const meet of [-3, ...MEETS, 3])
        for (const lats of ACROSS) {
          const out = standing({ width: 1.8, one, meet, lats, each, seconds: 40 });
          const at = `${each} each way, the first two meeting ${meet} m past them, ${lats} across`;
          assert.ok(out.stood < 0.8, `${at}: stood facing each other ${out.stood.toFixed(1)} s`);
          assert.equal(out.events.wentBack + out.events.gaveWay + out.events.jammed + out.events.sidled, 0, `${at}: ${JSON.stringify(out.events)}`);
          assert.equal(out.by, out.of, `${at}: ${out.by} of ${out.of} past`);
          assert.ok(out.nearest > 0.52, `${at}: nearest ${out.nearest.toFixed(2)} m`);
          runs++;
        }
  assert.equal(runs, 144);
});

// ------------------------------------------------------------------ getting nowhere

test('someone who walks into what the path’s width did not allow for goes back, or stands and tries again: they are never taken away', () => {
  const blocked = (boxes, s, seconds) => {
    const graph = new WalkGraph([sidewalk(1, [[0, 0], [80, 0]])]);
    graph.clear(graph.edges[0], null); // (measured before the thing was put there)
    const walls = new Obstacles(boxes);
    const crowd = new Crowd({ graph, obstacles: walls, seed: 3 });
    const a = crowd.spawn(graph.edges[0], s, 1);
    walk(crowd, seconds, { walls });
    return { a, crowd };
  };
  // A fence across the path: back the way they came.
  const fence = blocked([{ minX: 40, maxX: 40.4, minZ: -3, maxZ: 3 }], 30, 30);
  assert.ok(fence.crowd.events.jammed >= 1, JSON.stringify(fence.crowd.events));
  assert.ok(fence.a.x < 30 && fence.a.speed > 0.8, `walking away from it: x ${fence.a.x.toFixed(1)}, ${fence.a.speed.toFixed(2)} m/s`);
  // Fenced in close both ways: nowhere to go, and still there two minutes on, having stood between tries.
  const pen = blocked([{ minX: 32, maxX: 32.4, minZ: -3, maxZ: 3 }, { minX: 27.6, maxX: 28, minZ: -3, maxZ: 3 }], 30, 120);
  assert.ok(pen.a.active && pen.a.x > 28.2 && pen.a.x < 31.8, `x ${pen.a.x.toFixed(1)}`);
  assert.ok(pen.crowd.events.rested >= 2 && pen.crowd.events.jammed >= 4, JSON.stringify(pen.crowd.events));
});

test('someone held up by a player in a narrow place goes back; the player is never walked into', () => {
  const { graph, walls, crowd } = alley({ from: 30, to: 50, gap: 0.8 });
  const a = crowd.spawn(graph.edges[0], 20, 1);
  const person = { x: 40, z: 0 };
  let nearest = Infinity;
  walk(crowd, 40, { walls, people: [person], each: () => (nearest = Math.min(nearest, apart(a, person))) });
  assert.ok(nearest > 0.6, `nearest ${nearest.toFixed(2)} m`);
  assert.ok(a.x < 30, `gone back: ${a.x.toFixed(1)}`);
});

test('someone who turns back a step from a corner goes round it by the path: the point they follow is not thrown on ahead', () => {
  // Up a narrow path from a corner, with a player stood in it a pace on: nothing for it but back,
  // from less than a step up. The way back is three metres along and then away down another path.
  const graph = new WalkGraph([
    sidewalk('up', [[40, 0], [40, 60]], { width: 1.2 }),
    sidewalk('along', [[40, 0], [37, 0]], { width: 1.2 }),
    sidewalk('on', [[37, 0], [37, -60]], { width: 1.2 }),
  ]);
  const crowd = new Crowd({ graph, seed: 3, linger: 0 });
  const a = crowd.spawn(graph.edges.find((e) => e.way === 'up'), 0.05, 1);
  const player = { x: 40, z: 1.25 };
  let off = 0;
  let lead = 0;
  walk(crowd, 16, {
    people: [player],
    each: () => {
      off = Math.max(off, graph.nearest(a.x, a.z, 12).d);
      lead = Math.max(lead, a.odo - a.here);
    },
  });
  assert.equal(crowd.events.wentBack, 1);
  assert.ok(lead < 3, `the point they follow, never more than a couple of paces on: ${lead.toFixed(2)} m`);
  assert.ok(off < 0.9, `on the path all the way: ${off.toFixed(2)} m from the middle of it at most`);
  assert.ok(a.x < 38 && a.z < -5, `round both corners and away: ${a.x.toFixed(1)}, ${a.z.toFixed(1)}`);
});

// ------------------------------------------------------------------ round what stands on the path

/**
 * One person walked along some paths with something stood on them: for how many frames they were up
 * against it (within a couple of centimetres), or at less than a stroll, and how often they had to
 * make for the middle of the path to get on.
 */
function past({ paths, boxes, from, seconds, far = false }) {
  const graph = new WalkGraph(paths);
  const walls = new Obstacles(boxes);
  const crowd = new Crowd({ graph, obstacles: walls, seed: 3, linger: 0 });
  const a = crowd.spawn(graph.edges.find((e) => e.way === from.way), from.s, from.dir);
  a.pref = 1.3;
  const out = { a, crowd, against: 0, slow: 0, mids: 0 };
  let mid = 0;
  walk(crowd, seconds, {
    walls,
    tierAt: far ? FAR : null,
    each: () => {
      if (walls.blocked(a.x, a.z, 0.3)) out.against++;
      if (a.speed < 0.6) out.slow++;
      if (a.mid > 0 && mid <= 0) out.mids++;
      mid = a.mid;
    },
  });
  return out;
}

test('nobody walks into what the path goes round: the end of a wall a step past a corner, a post where two stretches meet, near or far off', () => {
  const went = (which, r, got) => {
    assert.equal(r.mids, 0, `${which}: never stuck on it, to have to make for the middle`);
    assert.deepEqual(Object.values(r.crowd.events).filter(Boolean), [], `${which}: ${JSON.stringify(r.crowd.events)}`);
    assert.ok(r.against < 60, `${which}: up against it for ${(r.against / 60).toFixed(1)} s`);
    assert.ok(r.slow < 90, `${which}: at less than a stroll for ${(r.slow / 60).toFixed(1)} s`);
    assert.ok(got, `${which}: and past it: ${r.a.x.toFixed(1)}, ${r.a.z.toFixed(1)}`);
  };
  for (const far of [false, true]) {
    const where = far ? ', far off' : '';
    // Round a corner to the right, and a wall out from that side a step or two on: the short way
    // round the corner is across where the wall is.
    for (const [x0, x1, z] of [[38.6, 39.9, 2], [38.6, 39.7, 2.5], [38.6, 40, 1.2]]) {
      const r = past({
        paths: [sidewalk(1, [[0, 0], [40, 0]]), sidewalk(2, [[40, 0], [40, 40]])],
        boxes: [{ minX: x0, maxX: x1, minZ: z, maxZ: z + 0.25 }],
        from: { way: 1, s: 30, dir: 1 },
        seconds: 30,
        far,
      });
      went(`a wall out to ${x1}, ${z} m past the corner${where}`, r, r.a.z > 20);
    }
    // A post on the very point two stretches meet at, the way bending there or not: each stretch
    // has its own say of which side of it is clear, and the person is on one while the point they
    // follow is on the other.
    for (const [bz, ez] of [[0, -13], [0.1, 25], [0, 0]]) {
      const paths = [sidewalk(1, [[0, 0], [50, 0]]), sidewalk(2, [[50, 0], [100, ez]])];
      const boxes = [{ minX: 49.72, maxX: 50.28, minZ: bz - 0.28, maxZ: bz + 0.28 }];
      const on = past({ paths, boxes, from: { way: 1, s: 40, dir: 1 }, seconds: 20, far });
      went(`a post where the path turns toward ${ez}${where}`, on, on.a.x > 60);
      const back = past({ paths, boxes, from: { way: 2, s: 10, dir: -1 }, seconds: 20, far });
      went(`the same post, coming back${where}`, back, back.a.x < 40);
    }
  }
});

test('a stand at the side of the path is one place to stop at, though the side is further in a step on: they stop, stand their time, and walk on', () => {
  // A wall along the right of the path from fifty metres up it; someone stops for a stand a step
  // or two before, where the point they follow is beside the wall already and they aren't.
  for (const [at, z] of [[48.8, 0.6], [47.6, 0.3]]) {
    const graph = new WalkGraph([sidewalk(1, [[0, 0], [90, 0]])]);
    const walls = new Obstacles([{ minX: 50, maxX: 52, minZ: z, maxZ: 2 }]);
    const crowd = new Crowd({ graph, obstacles: walls, seed: 3, linger: 0 });
    const a = crowd.spawn(graph.edges[0], 40, 1);
    a.pref = 1.3;
    let began = false;
    let stood = 0;
    let still = 0;
    let mids = 0;
    let mid = 0;
    for (let t = 0; t < 40 * 60; t++) {
      if (!began && a.x >= at) {
        began = true;
        a.stand = 6; // (as when the moment comes round by itself: `lingerIn`)
        a.bother = 0;
      }
      crowd.update(1 / 60, {});
      if (a.stand > 0) {
        stood++;
        if (a.speed < 0.05) still++;
      }
      if (a.mid > 0 && mid <= 0) mids++;
      mid = a.mid;
      assert.equal(walls.blocked(a.x, a.z, 0.2), false, `in the wall at ${a.x.toFixed(2)}, ${a.z.toFixed(2)}`);
    }
    const which = `a stand begun at ${at}, the wall ${z} m from the middle`;
    assert.deepEqual(Object.values(crowd.events).filter(Boolean), [], `${which}: ${JSON.stringify(crowd.events)}`);
    assert.equal(mids, 0, `${which}: never taken for stuck`);
    assert.ok(still > 5.5 * 60 && stood < 9 * 60, `${which}: still for ${(still / 60).toFixed(1)} s of the ${(stood / 60).toFixed(1)} s it took`);
    assert.ok(a.x > 60 && a.speed > 1, `${which}: and on past the wall: ${a.x.toFixed(1)}, at ${a.speed.toFixed(2)} m/s`);
  }
});

// ------------------------------------------------------------------ the end of a path

/** A sidewalk ninety metres long that stops, and so many people on their way up it, one behind another. */
function deadEnd({ n, width = 2.4, seed = 3, spacing = 1.2 }) {
  const graph = new WalkGraph([sidewalk(1, [[0, 0], [90, 0]], { width })]);
  const crowd = new Crowd({ graph, seed, linger: 0 });
  const people = [];
  for (let i = 0; i < n; i++) {
    const a = crowd.spawn(graph.edges[0], 80 - i * spacing, 1);
    a.pref = 1.2 + ((i * 7 + seed) % 5) * 0.06;
    people.push(a);
  }
  return { graph, crowd, people };
}

test('where a path ends, someone stands a moment on their own side of it, turns, and goes back the way they came', () => {
  for (const tier of [0, 2]) {
    const { crowd, people: [a] } = deadEnd({ n: 1 });
    let furthest = 0;
    let stood = 0;
    let turned = null;
    for (let t = 0; t < 45 * 60; t++) {
      crowd.update(1 / 60, tier ? { tierAt: () => tier } : {});
      furthest = Math.max(furthest, a.x);
      if (a.speed < 0.05 && a.x > 85) {
        stood += 1 / 60;
        // (Walking east, their right is +z: no crossing to the other side of the path to stand, or to turn.)
        assert.ok(a.z > 0.3, `stood on their own side: z ${a.z.toFixed(2)}`);
      }
      if (!turned && a.plan[0].dir < 0) turned = { x: a.x, z: a.z, after: stood };
    }
    const far = tier ? 'far off' : 'near';
    assert.ok(furthest > 89.5 && furthest < 90.05, `${far}: to the end and no further: x ${furthest.toFixed(2)}`);
    assert.ok(stood > 1.9 && stood < 7.3, `${far}: stood ${stood.toFixed(1)} s`);
    assert.ok(turned && turned.after > 1.9 && turned.x > 89.5 && turned.z > 0.3, `${far}: turned where they stood, after standing: ${JSON.stringify(turned)}`);
    assert.ok(a.x < 60 && a.z < -0.3 && a.speed > 1, `${far}: and back, on their right: ${a.x.toFixed(1)}, ${a.z.toFixed(2)}`);
    assert.deepEqual(Object.values(crowd.events).filter(Boolean), []);
  }
});

test('several who come to the end of a path together stand one behind another on their own side, and leave by the other: nobody crowds in', () => {
  // Four, in detail.
  const { crowd, people } = deadEnd({ n: 4 });
  const stood = people.map(() => 0);
  const where = people.map(() => 0);
  let furthest = 0;
  const nearest = walk(crowd, 45, {
    each: () => {
      people.forEach((a, i) => {
        furthest = Math.max(furthest, a.x);
        if (!(a.pause > 0 && a.speed < 0.05)) return;
        stood[i] += 1 / 60;
        where[i] = a.x;
        assert.ok(a.z > 0, `#${i} stood on their own side, the other left clear: z ${a.z.toFixed(2)}`);
      });
    },
  });
  assert.ok(nearest > 0.55, `nearest ${nearest.toFixed(2)} m`);
  assert.ok(furthest < 90.05, `nobody past the end: x ${furthest.toFixed(2)}`);
  assert.ok(stood.every((s) => s > 1.9), `each stood a moment: ${stood.map((s) => s.toFixed(1))} s`);
  const row = [...where].sort((p, q) => q - p);
  for (let i = 1; i < row.length; i++) assert.ok(row[i - 1] - row[i] > 0.6, `one behind another: x ${row.map((x) => x.toFixed(2))}`);
  assert.ok(row[0] > 89.5 && row[3] > 87, `the first at the end, the last not three metres short of it: ${row[0].toFixed(2)} … ${row[3].toFixed(2)}`);
  assert.ok(people.every((a) => a.x < 70 && a.speed > 1), `all on their way back: x ${people.map((a) => a.x.toFixed(0))}`);
  assert.equal(crowd.events.wentBack + crowd.events.jammed + crowd.events.rested, 0, JSON.stringify(crowd.events));

  // And however many there are, on a path however wide: two to six of them, on a narrow path and a
  // wide one, bunched and strung out.
  let runs = 0;
  let brushes = 0;
  let least = Infinity;
  for (const width of [1.5, 2.4, 3.6])
    for (const n of [2, 3, 4, 6])
      for (let seed = 1; seed <= 5; seed++) {
        const end = deadEnd({ n, width, seed, spacing: 1.1 + (seed % 3) * 0.5 });
        const what = `${n} on a path ${width} m wide (seed ${seed})`;
        for (let t = 0; t < 50 * 60; t++) {
          end.crowd.update(1 / 60, {});
          for (let i = 0; i < n; i++) {
            const a = end.people[i];
            assert.ok(a.x < 90.1 && Math.abs(a.z) < width / 2, `${what}: off the path at ${a.x.toFixed(2)}, ${a.z.toFixed(2)}`);
            assert.ok(!(a.pause > 0 && a.speed < 0.05 && a.z < -0.05), `${what}: stood on the side people leave by, z ${a.z.toFixed(2)}`);
            for (let j = i + 1; j < n; j++) {
              const d = apart(a, end.people[j]);
              least = Math.min(least, d);
              if (d < 0.5) brushes++;
            }
          }
        }
        assert.ok(end.people.every((a) => a.x < 75), `${what}: everyone away again: x ${end.people.map((a) => a.x.toFixed(0))}`);
        runs++;
      }
  assert.equal(runs, 60);
  assert.ok(least > 0.48, `nearest anyone came, in ${runs} of them: ${least.toFixed(2)} m`);
  assert.ok(brushes <= 20, `frames with two people within half a metre, in ${runs} of them: ${brushes}`);
});

test('someone who finds a player stood at the end of a path stops short of them, stands, and goes back', () => {
  for (const [x, z] of [[89.6, 0.5], [89.3, 0.4], [89.8, 0.7]]) {
    const { crowd, people: [a] } = deadEnd({ n: 1 });
    const player = { x, z };
    let nearest = Infinity;
    let stood = 0;
    walk(crowd, 40, {
      people: [player],
      each: () => {
        nearest = Math.min(nearest, apart(a, player));
        if (a.speed < 0.05 && a.x > 85) stood += 1 / 60;
      },
    });
    assert.ok(nearest > 0.8, `a player at ${x}, ${z}: nearest ${nearest.toFixed(2)} m`);
    assert.ok(stood > 1.9 && stood < 7.3, `stood ${stood.toFixed(1)} s`);
    assert.ok(a.x < 65 && a.speed > 1, `and back: x ${a.x.toFixed(1)}`);
    assert.equal(crowd.events.wentBack + crowd.events.jammed, 0, JSON.stringify(crowd.events));
  }
});

test('nobody follows another into the end of a path too narrow to pass in: they stop where there is still room, and the one inside comes out past them', () => {
  // The last of it between walls a metre apart: room for one, and a squeeze for two. Near, and far off.
  for (const [from, behind, tierAt] of [[88.5, 1.5, null], [88, 4, null], [88.5, 1.5, FAR], [88, 4, FAR]]) {
    const graph = new WalkGraph([sidewalk(1, [[0, 0], [90, 0]])]);
    const walls = new Obstacles([
      { minX: from, maxX: 94, minZ: 0.5, maxZ: 4 },
      { minX: from, maxX: 94, minZ: -4, maxZ: -0.5 },
    ]);
    const crowd = new Crowd({ graph, obstacles: walls, seed: 3, linger: 0 });
    const a = crowd.spawn(graph.edges[0], 80, 1);
    const b = crowd.spawn(graph.edges[0], 80 - behind, 1);
    a.pref = b.pref = 1.3;
    let both = 0;
    let first = 0;
    let stoodAt = null;
    let mids = 0;
    let mid = 0;
    const nearest = walk(crowd, 60, {
      walls,
      tierAt,
      each: () => {
        if (a.x > from && b.x > from) both++;
        first = Math.max(first, a.x);
        if (stoodAt === null && b.pause > 0 && b.speed < 0.05) stoodAt = b.x;
        if (Math.max(a.mid, b.mid) > 0 && mid <= 0) mids++;
        mid = Math.max(a.mid, b.mid);
      },
    });
    const which = `walls from ${from}, the second ${behind} m behind${tierAt ? ', far off' : ''}`;
    assert.ok(first > 89.5, `${which}: the first got to the end: ${first.toFixed(2)}`);
    assert.equal(both, 0, `${which}: both in the narrow part at once, for ${(both / 60).toFixed(1)} s`);
    assert.ok(stoodAt !== null && stoodAt < from - 0.3 && stoodAt > from - 3, `${which}: the second stood before it, at ${stoodAt?.toFixed(2)}`);
    assert.ok(nearest > 0.55, `${which}: nearest ${nearest.toFixed(2)} m`);
    // (Stood aside for someone is not stuck: the second never makes for the middle of the path,
    // which is where the first is coming out.)
    assert.equal(mids, 0, `${which}: neither is taken for stuck`);
    assert.ok(a.x < 60 && b.x < 60, `${which}: and both went back: ${a.x.toFixed(1)}, ${b.x.toFixed(1)}`);
    assert.equal(crowd.events.sidled + crowd.events.gaveWay + crowd.events.squeezed + crowd.events.jammed, 0, JSON.stringify(crowd.events));
  }
});

// ------------------------------------------------------------------ far off

test('far off, people are in each other’s way as much as near: they pass, go round, keep behind, and wait at a gap', () => {
  const oncoming = meet({ first: { s: 20, dir: 1 }, second: { s: 60, dir: -1 }, seconds: 22, far: true });
  assert.ok(oncoming.nearest > 0.56, `coming toward each other: nearest ${oncoming.nearest.toFixed(2)} m`);
  assert.ok(oncoming.a.x > oncoming.b.x + 5, `they've passed: ${oncoming.a.x.toFixed(1)} and ${oncoming.b.x.toFixed(1)}`);
  const wide = meet({ first: { s: 10, dir: 1, pace: 1.55 }, second: { s: 16, dir: 1, pace: 0.8 }, seconds: 30, far: true });
  assert.ok(wide.nearest > 0.5, `someone quicker behind someone slower: nearest ${wide.nearest.toFixed(2)} m`);
  assert.ok(wide.a.x > wide.b.x + 2, `overtaken: ${wide.a.x.toFixed(1)} and ${wide.b.x.toFixed(1)}`);
  const narrow = meet({ first: { s: 10, dir: 1, pace: 1.55 }, second: { s: 16, dir: 1, pace: 0.8 }, seconds: 20, width: 1, far: true });
  assert.ok(narrow.nearest > 0.5, `with no room to go round: nearest ${narrow.nearest.toFixed(2)} m`);
  assert.ok(narrow.a.x < narrow.b.x, 'still behind');
  // A gap one person wide: seen from as far off as it is near, so whoever's second waits at its mouth.
  const { graph, walls, crowd } = alley({ from: 38, to: 42, gap: 0.8 });
  const a = crowd.spawn(graph.edges[0], 27, 1);
  const b = crowd.spawn(graph.edges[0], 53, -1);
  a.pref = b.pref = 1.3;
  const nearest = walk(crowd, 32, { walls, tierAt: FAR });
  assert.ok(nearest > 0.5, `at a gap: nearest ${nearest.toFixed(2)} m`);
  assert.ok(a.x > 46 && b.x < 34, `both through: ${a.x.toFixed(1)} and ${b.x.toFixed(1)}`);
  assert.ok(crowd.events.waited >= 1, `one of them waited: ${JSON.stringify(crowd.events)}`);
  assert.equal(crowd.events.gaveWay + crowd.events.wentBack + crowd.events.squeezed, 0, JSON.stringify(crowd.events));
});

test('far off, nobody is looked for unless someone is within a few metres: then both are, and nothing about how either walks is a jump', () => {
  const graph = new WalkGraph([sidewalk(1, [[0, 0], [120, 0]])]);
  const crowd = new Crowd({ graph, seed: 3, linger: 0 });
  const a = crowd.spawn(graph.edges[0], 30, 1);
  const b = crowd.spawn(graph.edges[0], 82, -1);
  a.pref = b.pref = 1.3;
  let alone = 0;
  let together = 0;
  let step = 0;
  let nearest = Infinity;
  for (let t = 0; t < 40 * 60; t++) {
    const was = [a.x, a.z, b.x, b.z];
    crowd.update(1 / 60, { tierAt: FAR });
    const d = apart(a, b);
    nearest = Math.min(nearest, d);
    step = Math.max(step, Math.hypot(a.x - was[0], a.z - was[1]), Math.hypot(b.x - was[2], b.z - was[3]));
    // (Company is from seven metres, looked for a few times a second, and lasts a second after.)
    if (d > 10.5) {
      alone++;
      assert.ok(!a.cared && !b.cared, `${d.toFixed(1)} m apart, and walked with care: ${a.cared}, ${b.cared}`);
    } else if (d < 6) {
      together++;
      assert.ok(a.cared && b.cared, `${d.toFixed(1)} m apart, and not: ${a.cared}, ${b.cared}`);
    }
  }
  assert.ok(alone > 20 * 60 && together > 3 * 60, `by themselves for ${(alone / 60).toFixed(1)} s, together for ${(together / 60).toFixed(1)}`);
  assert.ok(a.x > b.x + 20 && nearest > 0.56, `passed, ${nearest.toFixed(2)} m apart at the nearest`);
  assert.ok(step < 0.04, `the longest step anyone took in a frame: ${step.toFixed(3)} m`);
});

test('far off and by themselves, someone walks exactly as they would near: round corners at a walk, round a tree, back from the end of a path', () => {
  // Three stretches at right angles, of three widths, with a tree in the middle of the second;
  // then where it ends. One person, walked near; and the same person, walked far off.
  const course = () => {
    const graph = new WalkGraph([
      sidewalk(1, [[0, 0], [50, 0]]),
      sidewalk(2, [[50, 0], [50, 50]], { width: 1.6 }),
      sidewalk(3, [[50, 50], [100, 50]], { width: 3 }),
    ]);
    const walls = new Obstacles([{ minX: 49.5, maxX: 50.5, minZ: 24.6, maxZ: 25.4 }]);
    const crowd = new Crowd({ graph, obstacles: walls, seed: 3, linger: 0 });
    const a = crowd.spawn(graph.edges.find((e) => e.way === 1), 30, 1);
    a.pref = 1.3;
    return { walls, crowd, a };
  };
  const near = course();
  const far = course();
  let step = 0;
  let turn = 0;
  let apartAt = 0;
  let furthest = 0;
  for (let t = 0; t < 170 * 60; t++) {
    const was = [far.a.x, far.a.z, far.a.heading];
    near.crowd.update(1 / 60, {});
    far.crowd.update(1 / 60, { tierAt: FAR });
    const a = far.a;
    assert.equal(a.cared, false, 'by themselves: nobody is looked for');
    step = Math.max(step, Math.hypot(a.x - was[0], a.z - was[1]));
    turn = Math.max(turn, Math.abs(Math.atan2(Math.sin(a.heading - was[2]), Math.cos(a.heading - was[2]))));
    apartAt = Math.max(apartAt, apart(a, near.a));
    furthest = Math.max(furthest, a.x);
    assert.equal(far.walls.blocked(a.x, a.z, 0.2), false, `in the tree at ${a.x.toFixed(2)}, ${a.z.toFixed(2)}`);
  }
  // (A walk is a step of two centimetres or so a frame, and a turn of a tenth of a radian at the most.)
  assert.ok(step < 0.03, `the longest step in a frame: ${step.toFixed(3)} m`);
  assert.ok(turn < 0.11, `the most they turned in a frame: ${turn.toFixed(3)} rad`);
  assert.ok(apartAt < 1e-9, `far off they're never anywhere but where they'd be near: ${apartAt.toExponential(1)} m`);
  assert.ok(furthest > 99.5 && far.a.x < 60, `round both corners to the end, and back: ${furthest.toFixed(1)}, then ${far.a.x.toFixed(1)}, ${far.a.z.toFixed(1)}`);
  assert.deepEqual(Object.values(far.crowd.events).filter(Boolean), []);
});

/** A town of sixteen crossroads forty metres apart, its sidewalks of three widths and one that goes nowhere, and so many people about in it. */
function town({ n = 28, seed = 1 } = {}) {
  const paths = [];
  let id = 0;
  for (let i = 0; i <= 3; i++) {
    for (let j = 0; j < 3; j++) {
      paths.push(sidewalk(++id, [[i * 40, j * 40], [i * 40, j * 40 + 40]], { width: 1.6 + ((i + j) % 3) * 0.6 }));
      paths.push(sidewalk(++id, [[j * 40, i * 40], [j * 40 + 40, i * 40]], { width: 1.6 + ((i * 2 + j) % 3) * 0.6 }));
    }
  }
  paths.push(sidewalk(++id, [[120, 60], [150, 60]]));
  const graph = new WalkGraph(paths);
  const crowd = new Crowd({ graph, seed, linger: 0, max: n });
  let state = seed * 7919;
  const r = () => (state = (state * 16807) % 2147483647) / 2147483647;
  const people = [];
  for (let tries = 0; people.length < n && tries < n * 20; tries++) {
    const edge = graph.edges[Math.floor(r() * graph.edges.length)];
    const s = 2 + r() * (edge.len - 4);
    const p = graph.point(edge, s, 0, {});
    if (people.some((o) => Math.hypot(o.x - p.x, o.z - p.z) < 2.5)) continue;
    const a = crowd.spawn(edge, s, r() < 0.5 ? 1 : -1);
    if (!a) continue;
    a.pref = 0.9 + r() * 0.7;
    people.push(a);
  }
  return { graph, crowd, people };
}

test('coming nearer finds nobody in anybody: a town walked far off for minutes, and then all at once near', () => {
  const least = (people) => {
    let d = Infinity;
    for (let i = 0; i < people.length; i++) for (let j = i + 1; j < people.length; j++) d = Math.min(d, apart(people[i], people[j]));
    return d;
  };
  // All of it far off; then far off on one side of it only, so there's always someone going from one to the other.
  for (const [what, tierAt] of [['all far off', FAR], ['far off to the east', (x) => (x > 60 ? 2 : 1)]]) {
    for (const seed of [1, 2, 3]) {
      const { crowd, people } = town({ seed });
      assert.equal(people.length, 28);
      let nearest = Infinity;
      let met = 0;
      let step = 0;
      let turn = 0;
      for (let t = 0; t < 120 * 60; t++) {
        const was = people.map((a) => [a.x, a.z, a.heading]);
        crowd.update(1 / 60, { tierAt });
        const d = least(people);
        nearest = Math.min(nearest, d);
        if (d < 1.5) met++;
        people.forEach((a, i) => {
          step = Math.max(step, Math.hypot(a.x - was[i][0], a.z - was[i][1]));
          turn = Math.max(turn, Math.abs(Math.atan2(Math.sin(a.heading - was[i][2]), Math.cos(a.heading - was[i][2]))));
        });
      }
      assert.ok(met > 600, `${what}, seed ${seed}: people did meet (${(met / 60).toFixed(0)} s of it)`);
      assert.ok(nearest > 0.45, `${what}, seed ${seed}: nearest ${nearest.toFixed(2)} m`);
      // (Round forty-eight corners and back from an end of path, by themselves or not: a step at a time.)
      assert.ok(step < 0.05 && turn < 0.11, `${what}, seed ${seed}: the longest step anyone took in a frame ${step.toFixed(3)} m, and the most they turned ${turn.toFixed(3)} rad`);
      // And now they're near, all of them: where they are is where they were, and nobody's in anybody.
      const was = people.map((a) => [a.x, a.z]);
      const before = least(people);
      crowd.update(1 / 60, { tierAt: () => 1 });
      const hop = Math.max(...people.map((a, i) => Math.hypot(a.x - was[i][0], a.z - was[i][1])));
      assert.ok(before > 0.45 && hop < 0.05, `${what}, seed ${seed}: as they come near, nearest ${before.toFixed(2)} m, and the most anyone moved ${hop.toFixed(3)} m`);
      for (let t = 0; t < 10 * 60; t++) {
        crowd.update(1 / 60, { tierAt: () => 1 });
        nearest = Math.min(nearest, least(people));
      }
      assert.ok(nearest > 0.45, `${what}, seed ${seed}: and in the ten seconds after, ${nearest.toFixed(2)} m`);
      assert.equal(active(crowd).length, 28, 'nobody is taken away');
    }
  }
});

// ------------------------------------------------------------------ a stand

/** A long straight sidewalk, and a crowd with a great deal of standing about in it (or none). */
function promenade({ linger = 12, width = 2.4, pts = [[0, 0], [600, 0]] } = {}) {
  const graph = new WalkGraph([sidewalk(1, pts, { width })]);
  return { graph, crowd: new Crowd({ graph, seed: 3, linger }) };
}

test('now and then someone steps to the side of the path and stands a while, facing it and looking about, then walks on', () => {
  const { graph, crowd } = promenade();
  const a = crowd.spawn(graph.edges[0], 10, 1);
  a.pref = 1.3;
  a.side = 0.33; // (so there's a step to take to the side)
  const stands = [];
  let now = null;
  walk(crowd, 150, {
    each: (list, t) => {
      const still = a.stand > 0 && a.speed < 0.05;
      if (a.stand > 0 && !now) now = { from: t, stood: 0, z: 0, turn: 0, look: 0, shuffle: 0, x: a.x };
      if (now && a.stand > 0) now.shuffle = Math.max(now.shuffle, a.speed < 0.3 ? a.step : 0);
      if (still) {
        now.stood += 1 / 60;
        now.z = a.z;
        now.turn = Math.max(now.turn, a.turn);
        now.look = Math.max(now.look, Math.abs(a.look));
        assert.ok(Math.abs(a.x - now.x) < 2.5, 'stood where they stopped');
      } else if (now && a.stand <= 0) {
        stands.push(now);
        now = null;
      }
    },
  });
  assert.ok(stands.length >= 3, `${stands.length} stands in two and a half minutes`);
  assert.equal(crowd.events.lingered, stands.length + (now ? 1 : 0));
  for (const s of stands) {
    assert.ok(s.stood > 5.5 && s.stood < 19, `for a while: ${s.stood.toFixed(1)} s`);
    // (Walking east, their right is +z; the path is clear out to 0.9, and they stand a little in from that.)
    assert.ok(s.z > 0.74 && s.z < 0.86, `at the side of the path: z ${s.z.toFixed(2)}`);
    assert.ok(s.turn > 1.2 && s.turn < 1.3, `turned to face it: ${s.turn.toFixed(2)}`);
    assert.ok(s.look > 0.3, `looking about: ${s.look.toFixed(2)}`);
    assert.ok(s.shuffle > 0.1, `with steps to get there: ${s.shuffle.toFixed(2)} m/s of them`);
  }
  assert.ok(a.x > 60, `and on between times: x ${a.x.toFixed(0)}`);
  // With none of it asked for, nobody ever does.
  const none = promenade({ linger: 0 });
  const b = none.crowd.spawn(none.graph.edges[0], 10, 1);
  b.pref = 1.3;
  walk(none.crowd, 150);
  assert.equal(none.crowd.events.lingered, 0);
  assert.ok(b.x > 10 + 1.3 * 148, `walked the whole time: x ${b.x.toFixed(0)}`);
});

test('someone standing at the side is gone round with room to spare, and moves on if someone can’t get by', () => {
  // Left to stand: two come up behind and one the other way, and all three go by.
  let { graph, crowd } = promenade({ linger: 1 });
  let a = crowd.spawn(graph.edges[0], 40, 1);
  a.lingerIn = 0;
  crowd.update(1 / 60, {});
  assert.ok(a.stand > 0, 'stopped for a stand, with nobody near');
  const all = a.stand;
  const others = [crowd.spawn(graph.edges[0], 26, 1), crowd.spawn(graph.edges[0], 20, 1), crowd.spawn(graph.edges[0], 62, -1)];
  for (const o of others) {
    o.lingerIn = Infinity;
    o.pref = 1.3;
  }
  let stood = 0;
  let nearest = walk(crowd, 24, { each: () => a.stand > 0 && a.speed < 0.05 && (stood += 1 / 60) });
  assert.ok(nearest > 0.55, `nearest ${nearest.toFixed(2)} m`);
  assert.ok(stood > all - 1, `stood their time out: ${stood.toFixed(1)} of ${all.toFixed(1)} s`);
  assert.ok(others[0].x > 44 && others[1].x > 44 && others[2].x < 36, `and all three are by: ${others.map((o) => o.x.toFixed(0))}`);
  assert.equal(crowd.events.wentBack + crowd.events.gaveWay + crowd.events.jammed, 0, JSON.stringify(crowd.events));
  // In the way: a player stops beside them, and there's no getting between the two. On, then.
  ({ graph, crowd } = promenade({ linger: 1 }));
  a = crowd.spawn(graph.edges[0], 40, 1);
  a.lingerIn = 0;
  crowd.update(1 / 60, {});
  a.stand = 18;
  const b = crowd.spawn(graph.edges[0], 28, 1);
  b.lingerIn = Infinity;
  b.side = 0.6;
  const player = { x: 40.2, z: -0.3 };
  let until = Infinity;
  nearest = walk(crowd, 20, { people: [player], each: (list, t) => a.stand <= 0 && until === Infinity && (until = t) });
  assert.ok(until < 14, `moved on before their time: after ${until.toFixed(1)} s of 18`);
  assert.ok(nearest > 0.5, `nearest ${nearest.toFixed(2)} m`);
  assert.ok(a.x > 44 && b.x > 41, `both on their way: ${a.x.toFixed(1)}, ${b.x.toFixed(1)}`);
  assert.equal(crowd.events.wentBack, 0);
});

test('nobody stops for a stand where they’d be in the way: a narrow path, a crossing or the way up to it, a corner, or beside anyone', () => {
  // A path with room for two and no more.
  let { graph, crowd } = promenade({ linger: 40, width: 1.9 });
  crowd.spawn(graph.edges[0], 10, 1);
  walk(crowd, 90);
  assert.equal(crowd.events.lingered, 0, 'not on a narrow path');
  // Two walking together.
  ({ graph, crowd } = promenade({ linger: 40 }));
  for (const s of [10, 12]) crowd.spawn(graph.edges[0], s, 1).pref = 1.3;
  walk(crowd, 90);
  assert.equal(crowd.events.lingered, 0, 'not with someone at their heels');
  // A player walking along with them.
  ({ graph, crowd } = promenade({ linger: 40 }));
  const beside = crowd.spawn(graph.edges[0], 10, 1);
  beside.pref = 1.3;
  const player = { x: 0, z: -2 };
  walk(crowd, 60, { people: [player], each: () => (player.x = beside.x + 1.5) });
  assert.equal(crowd.events.lingered, 0, 'not in front of a player');
  // Round a corner, and over a road with a light: wherever they do stand is none of those places.
  const road = (x, z) => z > 50 && z < 62;
  const paths = [sidewalk('a', [[0, 0], [60, 0]]), sidewalk('b', [[60, 0], [60, 48]]), crossing('over', [[60, 48], [60, 64]], { signal: 'main' }), sidewalk('c', [[60, 64], [60, 160]])];
  const town = new WalkGraph(paths);
  const lanes = new Lanes([], { signalAt: () => 'r' });
  lanes.mark(town);
  town.kerbs(road);
  crowd = new Crowd({ graph: town, lanes, seed: 5, linger: 40 });
  const a = crowd.spawn(town.edges.find((e) => e.way === 'a'), 4, 1);
  a.pref = 1.3;
  const where = [];
  walk(crowd, 240, {
    each: () => {
      if (!(a.stand > 0)) return;
      where.push([a.x, a.z]);
      assert.ok(Math.hypot(a.x - 60, a.z) > 2.6, `not at the corner: ${a.x.toFixed(1)}, ${a.z.toFixed(1)}`);
      assert.ok(a.z < 39 || a.z > 66.5, `not on the crossing, nor on the way up to it: z ${a.z.toFixed(1)}`);
    },
  });
  assert.ok(crowd.events.lingered >= 4, `stood ${crowd.events.lingered} times on the way`);
  assert.ok(where.some(([, z]) => z < 2) && where.some(([x]) => x > 58), 'on both streets');
});

test('who stops when is each person’s own affair: the crowd walks the same with it or without, till someone does', () => {
  const walked = (linger) => {
    const graph = new WalkGraph([sidewalk(1, [[0, 0], [300, 0]]), sidewalk(2, [[150, -80], [150, 80]])]);
    const crowd = new Crowd({ graph, seed: 11, linger });
    for (let i = 0; i < 12; i++) crowd.spawn(graph.edges[i % graph.edges.length], 8 + i * 7, i % 2 ? 1 : -1);
    for (let t = 0; t < 14 * 60; t++) crowd.update(1 / 60, {});
    return active(crowd).map((a) => [a.x, a.z, a.heading, a.seed]);
  };
  assert.deepEqual(walked(1), walked(0));
});

// ------------------------------------------------------------------ traffic

test('how soon a vehicle could be somewhere: at once if it is moving, a moment more from a stand', () => {
  assert.ok(Math.abs(arrival(24, 12) - 2) < 1e-9);
  assert.ok(arrival(10, 0) > 2.5 && arrival(10, 0) < 3.2);
  assert.ok(arrival(10, 3) < arrival(10, 0));
  assert.equal(arrival(-1, 0), 0);
});

/**
 * A city that isn't Norfolk, drawn the way San Francisco's street is: straight sidewalks either
 * side of an avenue that runs north, one crossing with a light, one without, and its own lane.
 */
function avenue({ cars = [], cycle = null, lightAt = null } = {}) {
  const paths = [
    sidewalk('west', [[-6, -100], [-6, 0], [-6, 60], [-6, 160]]),
    sidewalk('east', [[6, -100], [6, 0], [6, 60], [6, 160]]),
    crossing('lit', [[-6, 0], [6, 0]]),
    crossing('zebra', [[-6, 60], [6, 60]]),
  ];
  const lane = { points: [[2, -150], [2, 200]], closed: false, stops: lightAt === null ? [] : [{ s: 150 + lightAt, signal: 'avenue' }], vehicles: () => cars };
  const road = (x) => Math.abs(x) < 4.5;
  return { paths, lanes: [lane], road, signalAt: cycle };
}

test('a lane over a path leaves a gate on it, held by the light the lane stops at', () => {
  const city = avenue({ lightAt: -5, cycle: (name, t) => (t % 40 < 20 ? 'g' : 'r') });
  const graph = new WalkGraph(city.paths);
  const lanes = new Lanes(city.lanes, { signalAt: city.signalAt });
  assert.equal(lanes.mark(graph), 2);
  graph.kerbs(city.road);
  const lit = graph.edges.find((e) => e.way === 'lit');
  const zebra = graph.edges.find((e) => e.way === 'zebra');
  assert.equal(lit.gates.length, 1);
  assert.ok(Math.abs(lit.gates[0].s - 8) < 1e-6, `where the lane is on it: ${lit.gates[0].s}`);
  assert.equal(lit.gates[0].stop.signal, 'avenue');
  assert.equal(zebra.gates[0].stop, null); // (the light's behind the cars by then: nothing holds them here)
  // The kerbs: dry at each end, roadway between.
  assert.deepEqual(lit.dry.map(([a, b]) => [Math.round(a), Math.round(b)]), [[0, 2], [11, 12]]);
  // The lit crossing is the light's to say; the other goes by what's coming.
  assert.equal(lanes.threat(lit.gates[0], 6, 5), true, 'green for the cars, though the road is empty');
  assert.equal(lanes.threat(lit.gates[0], 6, 22), false, 'red for them, and red till the person is over');
  assert.equal(lanes.threat(lit.gates[0], 6, 36), true, 'red, but about to change');
  assert.equal(lanes.threat(zebra.gates[0], 6, 5), false, 'nothing coming');
  const car = { s: 150 + 60 - 40, speed: 10, len: 4.5 };
  city.lanes[0].vehicles = () => [car];
  const busy = new Lanes(city.lanes, { signalAt: city.signalAt });
  const again = new WalkGraph(city.paths);
  busy.mark(again);
  const gate = again.edges.find((e) => e.way === 'zebra').gates[0];
  assert.equal(busy.threat(gate, 6, 5), true, 'forty metres off at ten metres a second');
  car.s = 150 + 60 + 12;
  assert.equal(busy.threat(gate, 6, 5), false, 'gone by');
});

/** One straight way west to east over a road, with people on their way to it: [x, …] where each starts. */
function ford({ road, lanes = [], signal = null, signalAt = null, width = 3.2, starts }) {
  const graph = new WalkGraph([sidewalk('west', [[-50, 0], [-9, 0]]), crossing('over', [[-9, 0], [9, 0]], signal ? { signal, width } : { width }), sidewalk('east', [[9, 0], [150, 0]])]);
  const marked = new Lanes(lanes, { signalAt });
  marked.mark(graph);
  graph.kerbs(road);
  const crowd = new Crowd({ graph, lanes: marked, seed: 3 });
  const west = graph.edges.find((e) => e.way === 'west');
  const people = starts.map((x, i) => {
    const a = crowd.spawn(west, x + 50, 1);
    a.pref = 1.2 + 0.05 * i;
    return a;
  });
  return { graph, crowd, people };
}

test('at a light people wait on the kerb, on their own side of the path and one behind another, and go when it changes', () => {
  const { crowd, people } = ford({ road: (x) => Math.abs(x) < 6, signal: 'main', signalAt: (name, t) => (t < 25 ? 'g' : 'r'), starts: [-12, -14.5, -17, -19.5, -22] });
  let most = 0;
  let queued = 0;
  const nearest = walk(crowd, 60, {
    each: (list, t) => {
      const waiting = list.filter((a) => a.waiting);
      most = Math.max(most, waiting.length);
      queued = Math.max(queued, list.filter((a) => a.queued && a.waiting).length);
      for (const a of list) if (t < 25) assert.ok(a.x < -5.7, `on the kerb while the cars have their green: x ${a.x.toFixed(2)} at ${t.toFixed(1)} s`);
      // (Their right, walking east, is +z: the other half is left for whoever comes over the other way.)
      for (const a of waiting) assert.ok(a.z > -0.12, `waiting on their own side: z ${a.z.toFixed(2)}`);
    },
  });
  assert.equal(most, 5, 'all of them waited');
  assert.ok(queued >= 3, `in a queue: ${queued} behind the first of them`);
  assert.ok(nearest > 0.45, `nearest ${nearest.toFixed(2)} m`);
  for (const a of people) assert.ok(a.x > 6, `over: x ${a.x.toFixed(1)}`);
  assert.equal(crowd.events.gaveUp + crowd.events.wentBack + crowd.events.squeezed, 0, JSON.stringify(crowd.events));
});

test('nobody sets out over a road from behind someone stood at the kerb who hasn’t: they wait there with them, and go after them', () => {
  // A crossing too narrow to go round anyone on, and nothing coming. The first stops at the kerb to
  // look, for six seconds; the second is ready to go as soon as it's clear, and comes up behind them
  // (so near behind that they've set out before the first has stopped; or further, and they haven't).
  const empty = { points: [[0, -400], [0, 200]], closed: false, stops: [], vehicles: () => [] };
  for (const behind of [2, 3, 5]) {
    const { crowd, people } = ford({ road: (x) => Math.abs(x) < 6, lanes: [empty], width: 0.9, starts: [-14, -14 - behind] });
    const [first, second] = people;
    first.pref = second.pref = 1.3;
    let looks = 0;
    let went = null;
    const nearest = walk(crowd, 40, {
      each: (list, t) => {
        if (!(looks & 1) && first.hold) { first.hold.look = 6; looks |= 1; } // prettier-ignore
        if (!(looks & 2) && second.hold) { second.hold.look = 0; looks |= 2; } // prettier-ignore
        assert.ok(second.x < first.x, `${behind} m behind: past them at ${t.toFixed(1)} s`);
        if (went === null && first.crossing) {
          went = t;
          assert.equal(second.crossing, null, `${behind} m behind: the first set out at ${t.toFixed(1)} s, with the second already on their way`);
          assert.ok(second.waiting && second.x < -6, `${behind} m behind: and the second waiting at the kerb behind them (x ${second.x.toFixed(2)})`);
        }
      },
    });
    assert.equal(looks, 3);
    assert.ok(went > 8, `${behind} m behind: the first had their look (${went} s)`);
    assert.ok(nearest > 0.55, `${behind} m behind: nearest ${nearest.toFixed(2)} m`);
    for (const a of people) assert.ok(a.x > 6, `${behind} m behind: over, x ${a.x.toFixed(1)}`);
    assert.equal(crowd.events.squeezed + crowd.events.gaveUp + crowd.events.wentBack, 0, JSON.stringify(crowd.events));
  }
});

test('an island in the road is a place to wait, with room for so many: nobody sets out for it while it is full', () => {
  // Two lanes with two metres of island between them, on a crossing narrow enough that the island
  // holds two, one behind the other; nothing in the near lane, and a line of cars down the far one for twenty seconds.
  const cars = Array.from({ length: 12 }, (_, i) => ({ s: 390 - i * 18, speed: 9, len: 4.5 }));
  const lane = (x, vehicles) => ({ points: [[x, -400], [x, 200]], closed: false, stops: [], vehicles });
  const { crowd, people } = ford({
    road: (x) => Math.abs(x) > 1 && Math.abs(x) < 7,
    lanes: [lane(-4, () => []), lane(4, () => cars)],
    width: 1.6,
    starts: [-12, -14.5, -17, -19.5, -22],
  });
  let most = 0;
  let held = 0;
  let closest = Infinity;
  const nearest = walk(crowd, 75, {
    each: (list) => {
      for (const car of cars) car.s += car.speed / 60;
      const island = list.filter((a) => Math.abs(a.x) <= 1.2).length;
      most = Math.max(most, island);
      // (Someone stood at the near kerb with nothing coming their side: it's the island they're waiting for.)
      if (island === 2 && list.some((a) => a.waiting && a.x < -6.5)) held++;
      for (const a of list) for (const car of cars) closest = Math.min(closest, clearOf({ x: 4, z: car.s - 400, heading: 0, len: car.len }, a));
    },
  });
  assert.equal(most, 2, 'two on the island at most');
  assert.ok(held > 60, `someone waited at the kerb for room on it: ${held} frames`);
  assert.ok(closest > 0.3, `nearest anyone came to a car: ${closest.toFixed(2)} m`);
  assert.ok(nearest > 0.5, `nearest ${nearest.toFixed(2)} m`);
  for (const a of people) assert.ok(a.x > 7, `over: x ${a.x.toFixed(1)}`);
  assert.equal(crowd.events.gaveUp + crowd.events.squeezed, 0, JSON.stringify(crowd.events));
});

test('in a city of straight blocks: people wait at the kerb for the light, and for a gap, and are never under a car', async () => {
  const LEN = 350;
  const cars = [0, 1, 2, 3].map((i) => ({ s: i * 85, speed: 9, len: 4.5 }));
  const cycle = (name, t) => (((t % 40) + 40) % 40 < 22 ? 'g' : 'r');
  const city = avenue({ cars, cycle, lightAt: -5 });
  const people = new Pedestrians(null, { ...city, max: 40, density: 1 / 14, seed: 5, lod: { near: 400, mid: 500, far: 600 } });
  await people.preload({ x: 0, z: 30 });
  const stop = 150 - 5;
  let time = 0;
  let nearest = Infinity;
  const begun = { lit: { g: 0, r: 0 }, zebra: 0 };
  const was = new Map();
  for (let tick = 0; tick < 60 * 60 * 6; tick++) {
    const dt = 1 / 60;
    time += dt;
    const red = cycle('avenue', time) === 'r';
    // The cars: on at a steady pace, stopping at the line on red, and for anyone in the road ahead.
    for (const car of cars) {
      const toLine = stop - car.len / 2 - car.s;
      let go = !(red && toLine > -0.5 && toLine < 14);
      for (const p of people.inRoad) {
        const gap = p.z + 150 - car.s - car.len / 2;
        if (Math.abs(p.x - 2) < 2 && gap > -1 && gap < 14) go = false;
      }
      for (const other of cars) {
        const gap = (((other.s - car.s) % LEN) + LEN) % LEN;
        if (other !== car && gap < 9) go = false;
      }
      car.speed = go ? Math.min(9, car.speed + 3 * dt) : Math.max(0, car.speed - 9 * dt);
      car.s = (car.s + car.speed * dt) % LEN;
    }
    people.update(dt, { position: { x: 0, z: 30 }, time });
    for (const a of active(people.crowd)) {
      for (const car of cars) {
        const gap = clearOf({ x: 2, z: car.s - 150, heading: 0, len: car.len }, a);
        if (car.speed > 0.5) nearest = Math.min(nearest, gap);
      }
      const crossing = !!a.crossing;
      if (crossing && !was.get(a.id)) {
        if (Math.abs(a.z) < 6) begun.lit[red ? 'r' : 'g']++;
        else begun.zebra++;
      }
      was.set(a.id, crossing);
      assert.ok(Math.abs(Math.abs(a.x) - 6) < 1.6 || Math.abs(a.z) < 2.2 || Math.abs(a.z - 60) < 2.2, `in the road away from a crossing: ${a.x.toFixed(1)}, ${a.z.toFixed(1)}`);
    }
  }
  assert.ok(begun.lit.r >= 3, `over on the light: ${JSON.stringify(begun)}`);
  assert.equal(begun.lit.g, 0, 'nobody sets out while the cars have green');
  assert.ok(begun.zebra >= 3, `over where there's no light: ${JSON.stringify(begun)}`);
  assert.ok(nearest > 0.3, `nearest anyone came to a moving car: ${nearest.toFixed(2)} m`);
});

// ------------------------------------------------------------------ how many, and where

test('people are kept only where they can be seen, never more than the most, and drawn by how near they are', async () => {
  const paths = [sidewalk(1, [[-1500, 0], [1500, 0]]), sidewalk(2, [[0, -1500], [0, 1500]])];
  const parent = new Group();
  const people = new Pedestrians(parent, { paths, max: 30, density: 1 / 15 });
  assert.equal(parent.children.length, 1); // (one group, whatever CityChunks is asked to keep track of)
  const here = { x: 0, z: 0 };
  await people.preload(here);
  const far = 210; // (Cells.js: how far off anyone's kept)
  const within = (at, d) => active(people.crowd).every((a) => Math.hypot(a.x - at.x, a.z - at.z) < d);
  assert.equal(people.stats.people, 30);
  assert.ok(within(here, far + 70), `furthest: ${Math.max(...active(people.crowd).map((a) => Math.hypot(a.x, a.z))).toFixed(0)} m`);
  for (let t = 0; t < 600; t++) people.update(1 / 30, { position: here });
  let s = people.stats;
  assert.ok(s.people <= 30 && s.people >= 24, `${s.people} people`);
  assert.ok(s.tiers[0] > 0 && s.tiers[2] > 0 && s.tiers[3] === 0, JSON.stringify(s.tiers));
  assert.equal(s.drawn[2], s.tiers[2] * PARTS.farBlocks);
  assert.equal(s.drawn[3], s.tiers[2] * PARTS.farBalls);
  assert.ok(s.drawn[0] <= (s.tiers[0] + s.tiers[1]) * PARTS.blocks && s.drawn[0] >= (s.tiers[0] + s.tiers[1]) * 6);
  assert.ok(s.cells[3] > s.cells[0] + s.cells[1] + s.cells[2], 'most of the city is out of range, and nobody is kept there');
  for (const a of active(people.crowd)) assert.equal(a.tier, people.cells.tierAt(a.x, a.z));
  // Somewhere else: the people there, and none left behind.
  const there = { x: 1200, z: 0 };
  people.update(1 / 30, { position: there });
  await setImmediate(); // (its squares are made ready between one frame and the next)
  for (let t = 0; t < 90; t++) people.update(1 / 30, { position: there });
  s = people.stats;
  assert.ok(s.people >= 20 && s.people <= 30, `${s.people} people there`);
  assert.ok(within(there, far + 70));
  // A still picture being taken: nothing drawn, nobody moved.
  const before = active(people.crowd).map((a) => [a.x, a.z]);
  people.update(1 / 30, { position: there, hidden: true });
  assert.equal(people.figures.visible, false);
  assert.deepEqual(active(people.crowd).map((a) => [a.x, a.z]), before);
  people.update(1 / 30, { position: there });
  assert.equal(people.figures.visible, true);
  // And switched off: nobody.
  people.setEnabled(false);
  assert.equal(people.stats.people, 0);
  assert.equal(people.inRoad.length, 0);
  people.dispose();
  assert.equal(parent.children.length, 0);
});

test('the squares of a city are CityChunks’ to judge: near, middling, far, and out of range', async () => {
  const graph = new WalkGraph([sidewalk(1, [[0, 0], [1000, 0]])]);
  let prepared = 0;
  const cells = new Cells(graph, { size: 50, near: 30, mid: 80, far: 200, prepare: () => prepared++ });
  await cells.preload({ x: 10, z: 0 });
  cells.update({ x: 10, z: 0 });
  assert.equal(cells.tierAt(10, 0), 0);
  assert.equal(cells.tierAt(75, 0), 1);
  assert.equal(cells.tierAt(175, 0), 2);
  assert.equal(cells.tierAt(600, 0), 3);
  assert.equal(cells.tierAt(10, 400), 3); // (no path there at all)
  assert.ok(prepared >= 4 && prepared <= 7, `${prepared} squares made ready, of ${cells.list.length}`);
  await cells.preload({ x: 600, z: 0 });
  cells.update({ x: 600, z: 0 });
  assert.equal(cells.tierAt(600, 0), 0);
  assert.equal(cells.tierAt(10, 0), 3);
});

// ------------------------------------------------------------------ Norfolk

/** Norfolk's plan reads its map as JSON, which Node wants said: a loader that says so. (Vite needs none.) */
function norfolkPlan() {
  if (!nodeModule.registerHooks) return null;
  nodeModule.registerHooks({
    load(url, context, nextLoad) {
      if (url.endsWith('.json') && url.startsWith('file:')) return { format: 'module', shortCircuit: true, source: `export default ${readFileSync(fileURLToPath(url), 'utf8')};` };
      return nextLoad(url, context);
    },
  });
  return Promise.all([import('../src/cities/norfolk/plan.js'), import('../src/cities/norfolk/frame.js')]);
}

test('Norfolk: its own sidewalks and the Saint Paul’s traffic, ten minutes at the Brambleton lights', async (t) => {
  const loaded = await norfolkPlan();
  if (!loaded) return t.skip('this Node has no module.registerHooks to read the map with');
  const [{ plan, strips, lay }, { CORE }] = loaded;
  const { norfolkPaths } = await import('../src/cities/norfolk/Pedestrians.js');
  const colliders = plan.buildings.filter((b) => b.kind !== 'roof').flatMap((b) => strips(b.ring));
  const walls = new Obstacles(colliders);
  const traffic = new Traffic(new Group(), norfolkRoutes);
  const player = { x: 85, y: -1.65, z: -140 };
  const camera = { x: 82, z: -140 };
  const people = new Pedestrians(null, {
    paths: norfolkPaths(plan.paths),
    inside: (x, z) => x > CORE.minX && x < CORE.maxX && z > CORE.minZ && z < CORE.maxZ,
    colliders,
    road: lay().road,
    lanes: norfolkRoutes.map((route, i) => ({ ...route, vehicles: () => traffic.routes[i].queue })),
    signalAt: (name, seconds) => junctionPhase(seconds)[name],
    people: () => [player],
    max: 64,
  });
  assert.ok(people.graph.length > 15000 && people.graph.pieces <= 4, `${Math.round(people.graph.length)} m in ${people.graph.pieces} pieces`);
  assert.equal(people.gates, 10); // (five crossings of each lane; a sixth is under a steady hand, and left out)
  await people.preload(camera);
  let time = 0;
  let nearest = Infinity;
  let longest = 0;
  const begun = { r: 0, y: 0, g: 0, open: 0, lit: { r: 0, y: 0, g: 0 } };
  const was = new Map();
  const still = new Map();
  const shown = new Map();
  let vanished = 0;
  let together = 0;
  for (let tick = 0; tick < 60 * 60 * 10; tick++) {
    const dt = 1 / 60;
    time += dt;
    const signals = junctionPhase(time);
    traffic.update(dt, { signals, pedestrians: [player, ...people.inRoad] });
    people.update(dt, { position: camera, time });
    // Nobody who was near enough to be seen as a person is there one frame and gone the next.
    for (const a of people.crowd.agents) {
      if (!a.active && shown.get(a.id)) vanished++;
      shown.set(a.id, a.active && a.tier < 2);
    }
    const near = active(people.crowd).filter((a) => a.tier < 2);
    for (let i = 0; i < near.length; i++) for (let j = i + 1; j < near.length; j++) if (apart(near[i], near[j]) < 0.4) together++;
    for (const a of active(people.crowd)) {
      if (a.tier < 2) assert.equal(walls.blocked(a.x, a.z, 0.2), false, `in a wall at ${a.x.toFixed(1)}, ${a.z.toFixed(1)}`);
      for (const car of traffic.vehicles) {
        if (car.speed <= 0.5) continue;
        const gap = clearOf({ x: car.obj.position.x, z: car.obj.position.z, heading: car.obj.rotation.y, len: car.len }, a);
        if (gap < nearest) nearest = gap;
      }
      const crossing = !!a.crossing;
      if (crossing && !was.get(a.id)) {
        const group = a.crossing.group;
        if (group.some((p) => p.gate?.stop)) begun[signals.saintPauls]++;
        else if (group.some((p) => p.gate)) begun.open++;
        else begun.lit[signals.brambleton]++;
      }
      was.set(a.id, crossing);
      const idle = a.speed > 0.1 || a.waiting || a.pause > 0 ? 0 : (still.get(a.id) ?? 0) + dt;
      still.set(a.id, idle);
      longest = Math.max(longest, idle, a.hold?.wait ?? 0);
    }
  }
  const s = people.stats;
  assert.ok(s.people >= 40 && s.people <= 64, `${s.people} people`);
  assert.ok(begun.r >= 10, `crossings begun: ${JSON.stringify(begun)}`);
  assert.equal(begun.g + begun.y, 0, `nobody steps out in front of Saint Paul’s green: ${JSON.stringify(begun)}`);
  assert.equal(begun.lit.g + begun.lit.y, 0, `nor over Brambleton on its green: ${JSON.stringify(begun)}`);
  assert.ok(nearest > 0.3, `nearest anyone came to a moving car: ${nearest.toFixed(2)} m`);
  assert.ok(longest < 76, `nobody stands for ever: ${longest.toFixed(0)} s`);
  assert.ok(begun.lit.r >= 5, `over Brambleton on its red: ${JSON.stringify(begun)}`);
  assert.equal(vanished, 0, 'nobody in view is taken away');
  assert.equal(together, 0, 'no two people in the same place');
  assert.equal(s.events.squeezed + s.events.gaveUp, 0, JSON.stringify(s.events));
});

test('Norfolk: every crossing at the junction whose lights change is waited at, and nobody walks under the steady hand', async (t) => {
  const loaded = await norfolkPlan();
  if (!loaded) return t.skip('this Node has no module.registerHooks to read the map with');
  const [{ plan }, { CORE }] = loaded;
  const { norfolkPaths, LIT, HAND, SHUT } = await import('../src/cities/norfolk/Pedestrians.js');
  // What the map itself says of each crossing (the plan leaves the tag out).
  const map = JSON.parse(readFileSync(new URL('../src/cities/norfolk/osm-scope.json', import.meta.url), 'utf8'));
  const tagged = new Map(map.streets.map((street) => [street.id, street.crossing]));
  const inside = (x, z) => x > CORE.minX && x < CORE.maxX && z > CORE.minZ && z < CORE.maxZ;
  const graph = new WalkGraph(norfolkPaths(plan.paths), { inside });
  new Lanes(norfolkRoutes, { signalAt: (name, seconds) => junctionPhase(seconds)[name] }).mark(graph);
  const changes = (name) => {
    const seen = new Set();
    for (let seconds = 0; seconds < 90; seconds += 0.5) seen.add(junctionPhase(seconds)[name]);
    return seen.has('r') && seen.has('g');
  };
  // Saint Paul's Boulevard at Brambleton Avenue: the one junction whose lights change.
  const JUNCTION = [1018874675, 1304460573, 1018874677, 1018874676];
  let x = 0;
  let z = 0;
  let count = 0;
  for (const id of JUNCTION) {
    assert.equal(tagged.get(id), 'traffic_signals', `${id} in the map`);
    const edges = graph.edges.filter((e) => e.way === id);
    assert.ok(edges.length > 0, `${id} is walked`);
    for (const e of edges) {
      x += e.ax + (e.ex * e.len) / 2;
      z += e.az + (e.ez * e.len) / 2;
      count++;
    }
    if (LIT.has(id)) {
      assert.ok(changes(LIT.get(id)), `${LIT.get(id)} is a light that changes`);
      assert.ok(edges.every((e) => e.signal === LIT.get(id)), `${id} waits for ${LIT.get(id)}`);
    } else {
      const gates = edges.flatMap((e) => e.gates);
      assert.ok(gates.length > 0 && gates.every((g) => g.stop && changes(g.stop.signal)), `${id} waits for the light its lanes stop at`);
    }
  }
  for (const id of LIT.keys()) assert.equal(tagged.get(id), 'traffic_signals', `${id}, named as lit, is signalled in the map`);
  // And there's no other signalled crossing at that junction left to walk as if it had none.
  x /= count;
  z /= count;
  const others = new Set(graph.edges.filter((e) => tagged.get(e.way) === 'traffic_signals' && Math.hypot(e.ax - x, e.az - z) < 45).map((e) => e.way));
  assert.deepEqual([...others].sort(), [...JUNCTION].sort());
  // The steady hand: in the map, and not in the walk; and leaving it out cuts nothing off.
  const all = new WalkGraph(plan.paths.filter((p) => !SHUT.has(p.id)), { inside });
  for (const id of HAND) {
    assert.ok(plan.paths.some((p) => p.id === id), `${id} in the map`);
    assert.equal(graph.edges.some((e) => e.way === id), false, `${id} is not walked`);
  }
  assert.equal(all.edges.some((e) => HAND.has(e.way)), true);
  assert.equal(graph.pieces, all.pieces, `${graph.pieces} pieces without it, ${all.pieces} with`);
});
