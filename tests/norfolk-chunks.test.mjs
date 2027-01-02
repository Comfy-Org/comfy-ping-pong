import assert from 'node:assert/strict';
import * as modules from 'node:module';
import test from 'node:test';
import { Box3, BoxGeometry, CircleGeometry, Color, CylinderGeometry, DirectionalLight, DynamicDrawUsage, ExtrudeGeometry, Group, IcosahedronGeometry, Matrix4, PerspectiveCamera, PlaneGeometry, Scene, Shape, StaticDrawUsage, Vector3 } from 'three';
import { CityChunks } from '../src/cities/shared/CityChunks.js';
import { streetTrees } from '../src/cities/shared/StreetTrees.js';
import { quality } from '../src/render/Quality.js';
import { meshTriangleRanges, nearbyTriangleRanges } from '../src/cities/shared/StaticRange.js';
import { levelsThrough, rangeMatcher } from '../src/cities/shared/DistanceLOD.js';
import { building, plan, PLAZA, CHRYSLER_HALL, SCOPE_ARENA, ANDREWS } from '../src/cities/norfolk/plan.js';
import { boulevards } from '../src/cities/norfolk/Boulevards.js';
import { splitLanePaint, trackLayers } from '../src/cities/norfolk/RoadBuild.js';
import { streetShelterId, transitIslandId } from '../src/cities/norfolk/TransitLayout.js';
import { platformRise } from '../src/cities/norfolk/MonticelloLayout.js';
import { STREET } from '../src/cities/norfolk/landmarks/Podium.js';
import { museum, outline, shore, waterfront } from '../src/cities/norfolk/WaterfrontLayout.js';
import { museumApron } from '../src/cities/norfolk/landmarks/Nauticus.js';
import { Parts } from '../src/cities/norfolk/landmarks/parts.js';
import { BlockMassing, Flat, Massing } from '../src/cities/norfolk/geometry.js';
import { Shadows } from '../src/cities/norfolk/Shadows.js';
import { AvenueSlabs, sidewalkSites } from '../src/cities/norfolk/props/BrambletonWalk.js';
import { casting, indexedCasting } from '../src/cities/norfolk/props/Casting.js';
import { indexedSection } from '../src/cities/norfolk/props/BenchFittings.js';
import { GreenPaving } from '../src/cities/norfolk/props/GreenPaving.js';
import { LotPaving } from '../src/cities/norfolk/props/LotPaving.js';
import { marketDetails } from '../src/cities/norfolk/props/MarketCourt.js';
import { stationLamps } from '../src/cities/norfolk/props/MonticelloLamps.js';
import { stationSeats } from '../src/cities/norfolk/props/MonticelloSeats.js';
import { stationRoof } from '../src/cities/norfolk/landmarks/MonticelloStation.js';
import { monticelloPlanters } from '../src/cities/norfolk/props/MonticelloPlanters.js';
import { buildSignals } from '../src/cities/norfolk/props/SignalFittings.js';
import { asphalt, bark, flagColors, FRONTAGE, goLens, kerb, land, lawn, leaf, lot, paint, park, PAVER, PROMENADE_TILE, stopLens, TONES, WALK_LENS, water as waterMaterial, yellow } from '../src/cities/norfolk/materials.js';
import { streetChunks } from '../src/cities/norfolk/streetChunks.js';

test('the street and entrance list leave each interior plan with its own lazy room', async t => {
  if (!modules.registerHooks) return t.skip('module.registerHooks unavailable');
  const loaded = new Set();
  const hook = modules.registerHooks({
    load(url, context, next) {
      const name = url.split('/').at(-1);
      if (['arenaConcoursePlan.js', 'ArenaConcourse.js', 'hallLobbyPlan.js', 'HallLobby.js'].includes(name)) loaded.add(name);
      return next(url, context);
    },
  });
  t.after(() => hook.deregister());

  // The exterior drapes follow the foyer stairs even before the doors load.
  await import('../src/cities/norfolk/landmarks/ChryslerHall.js');
  await import('../src/cities/norfolk/landmarks/ScopeArena.js');
  assert.equal(loaded.size, 0);
  const { interiors } = await import('../src/cities/norfolk/interiors/index.js');
  const hall = interiors.find(room => room.kind === 'foyer');
  const arena = interiors.find(room => room.kind === 'concourse');
  assert.equal(hall.portals.length, 3);
  assert.equal(arena.portals.length, 5);
  const { arenaDrum } = await import('../src/cities/norfolk/ScopeLayout.js');
  const { arenaEntrances } = await import('../src/cities/norfolk/interiors/arenaEntrances.js');
  const street = arenaEntrances(arenaDrum);
  assert.deepEqual(street.portals.map(p => p.id), arena.portals.map(p => p.id));
  assert.equal(Object.hasOwn(street, 'bays'), false);
  assert.equal(Object.hasOwn(street, 'doorBays'), false);
  assert.equal(loaded.size, 0);
  const lobby = await hall.load();
  assert.deepEqual(loaded, new Set(['hallLobbyPlan.js', 'HallLobby.js']));
  assert.equal(await hall.load(), lobby);
  const room = await arena.load();
  assert.equal(loaded.size, 4);
  assert.equal(await arena.load(), room);
  const { arenaConcoursePlan, BAYS } = await import('../src/cities/norfolk/interiors/arenaConcoursePlan.js');
  const concourse = arenaConcoursePlan(arenaDrum);
  assert.equal(concourse.bays.length, BAYS);
  assert.deepEqual(concourse.portals, street.portals);
  for (const [i, p] of street.portals.entries()) {
    const bay = concourse.bays[p.bay];
    assert.equal(concourse.doorBays[i], bay);
    assert.equal(bay.kind, 'door');
    assert.equal(bay.inset, street.doorInset(p.bay));
  }
});

// These camera tests supply layout data for one chunk. After testing the
// preload, keep update() from auto-loading the rest of the city without it.
function isolateChunk(chunks, id) {
  for (const key of chunks.chunks.keys()) {
    if (key !== id) chunks.chunks.delete(key);
  }
  return chunks.chunks.get(id);
}

// Sidewalk fittings now use the same index as the most compact tier
// through both reversals. No later tier should trim faces or reuse more corners.
function checkSidewalkIndices(group) {
  for (const mesh of group.children) {
    const g = mesh.geometry;
    assert.ok(levelsThrough(g, 3).every(level => level === g), mesh.name);
    if (!g.index) continue;
    const expanded = g.toNonIndexed();
    const distant = levelsThrough(expanded, 3)[3];
    assert.equal(g.index.count, distant.index.count, mesh.name);
    // A turned profile can already share corners beyond the bounded search.
    assert.ok(new Set(g.index.array).size <= new Set(distant.index.array).size, mesh.name);
  }
}

test('downtown crossing plates share one batch with independently culled camera and shadow sites', async () => {
  const id = 'downtown-sidewalks';
  const sites = sidewalkSites(
    { runs: [], wells: [], narrow: [], flush: [], wellBorders: [], plates: [[0, 0, 0]] },
    { drains: [], plates: [[80, 0, 0]], rails: [] }, new Shadows(),
    { runs: [], drains: [], racks: [], baskets: [] },
    { runs: [], plates: [[40, 0, 0]], wells: [], beds: [], posts: [] });
  const chunks = streetChunks({ group: new Group() });
  await chunks.preloadLayers([[id, sites.downtown]]);
  assert.equal(chunks.get('brambleton-fittings'), undefined);
  const { group } = chunks.get(id);
  const { instanceLOD, perPass, separate } = isolateChunk(chunks, id);
  assert.equal(separate, true);
  assert.equal(perPass, true);
  assert.equal(instanceLOD, undefined);
  assert.ok(group.getObjectByName('Avenue valve covers'));
  checkSidewalkIndices(group);
  const plates = group.getObjectByName('Tactile crossing plates');
  assert.equal(plates.count, 3);
  const packed = plates.geometry;
  // Each of the 204 studs uses six rim corners with no unused cap centre.
  const { position } = packed.attributes;
  let rim = 0;
  for (let i = 0; i < position.count; i++) {
    if (Math.abs(position.getY(i) - 0.019) < 1e-6) rim++;
  }
  assert.equal(rim, 204 * (7 + 6));
  const slice = x => new Box3(new Vector3(x - 1, -4, -2), new Vector3(x + 1, 2, 2));
  for (const x of [0, 14, 22, 11, 3]) {
    chunks.update({ x, z: 0 }, slice(0));
    assert.equal(plates.geometry, packed);
  }
  const matrix = new Matrix4();
  function checkSite(x) {
    assert.equal(plates.count, 1);
    plates.getMatrixAt(0, matrix);
    assert.equal(matrix.elements[12], x);
  }
  for (const x of [80, 0, 40]) {
    chunks.update({ x, z: 0 }, slice(x));
    checkSite(x);
  }
  chunks.update({ x: 20, z: 0 }, slice(20), slice(80));
  checkSite(80);
  chunks.update({ x: 20, z: 0 }, slice(20));
  assert.equal(plates.visible, false);
  chunks.update({ x: 0, z: 0 });
  assert.equal(plates.count, 3);
});

test('mixed castings retain shared corners and the original flat faces in order', () => {
  const parts = () => [
    [new PlaneGeometry().toNonIndexed(), 0x233445],
    [new BoxGeometry(), 0x56789a],
    [new PlaneGeometry().rotateY(1).toNonIndexed(), 0xabcdef],
  ];
  const original = casting(parts());
  const indexed = indexedCasting(parts());
  assert.ok(indexed.attributes.position.count < original.attributes.position.count);
  const expanded = indexed.toNonIndexed();
  for (const [name, attribute] of Object.entries(original.attributes)) {
    assert.deepEqual(expanded.attributes[name].array, attribute.array, name);
  }
});

test('pre-tinted studs keep both finishes and every rim corner in a mixed casting', () => {
  const base = () => [new BoxGeometry(), 0x987654];
  const parts = () => [
    [new CylinderGeometry(0.011, 0.021, 0.008, 6, 1, true), 0x123456],
    [new CircleGeometry(0.011, 6).setIndex([1, 2, 3, 1, 3, 4, 1, 4, 5, 1, 5, 6]), 0x345678],
  ];
  const prototype = indexedCasting(parts());
  const positions = [-0.2, 0.2];
  const expected = casting([base(), ...positions.flatMap(x =>
    parts().map(([g, color]) => [g.translate(x, 0, 0), color]))]);
  const actual = indexedCasting([base(), ...positions.map(x => [prototype.clone().translate(x, 0, 0)])]);
  const expanded = actual.toNonIndexed();
  for (const [name, attribute] of Object.entries(expected.attributes)) {
    assert.deepEqual(expanded.attributes[name].array, attribute.array, name);
  }
});

test('Brambleton kerbs and tree fittings cull by site with stable grate indices', async () => {
  const id = 'brambleton-fittings';
  const sites = sidewalkSites(
    { runs: [{ length: 9, kerbs: [[0, 9]], at: (t, d) => [t, -200 + d], half: 1, side: 1, turn: 0 }],
      wells: [[10, -150, 0]], narrow: [[40, -160, 0]], flush: [[-425, 36, 0], [425, -262, 0]],
      wellBorders: [[10, -150, 0]], plates: [] },
    { drains: [], plates: [], rails: [] }, new Shadows(),
    { runs: [], drains: [], racks: [], baskets: [] },
    { runs: [], plates: [], wells: [], beds: [], posts: [] });
  const chunks = streetChunks({ group: new Group() });
  await chunks.preloadLayers([[id, sites.brambleton]]);
  const { group } = chunks.get(id);
  const { instanceLOD, perPass, separate } = isolateChunk(chunks, id);
  assert.equal(separate, true);
  assert.equal(perPass, true);
  assert.equal(instanceLOD, undefined);
  checkSidewalkIndices(group);
  const [stones, ramps, , , guards, compact, flutes, open] = group.children;
  const slice = (x, z) => new Box3(new Vector3(x - 2, -2, z - 2), new Vector3(x + 2, 0, z + 2));
  assert.equal(stones.count, 4);
  assert.equal(ramps.count, 2);
  chunks.update({ x: 4.5, z: -199 }, slice(4.5, -199));
  assert.equal(stones.visible, true);
  assert.equal(ramps.visible, false);
  chunks.update({ x: 4.5, z: -199 }, slice(4.5, -199), slice(9, -199));
  assert.equal(ramps.count, 1);
  const matrix = new Matrix4();
  ramps.getMatrixAt(0, matrix);
  assert.equal(matrix.elements[12], 8.25);
  assert.ok(Math.abs(matrix.elements[0] + 1.481) < 1e-6);
  const west = slice(-425, 36), packed = open.geometry;
  for (const distance of [0, 14, 22, 11, 3]) {
    chunks.update({ x: -425 + distance, z: 36 }, west);
    assert.equal(open.count, 1);
    assert.equal(open.geometry, packed);
  }
  chunks.update({ x: 10, z: -150 }, slice(10, -150), slice(425, -262));
  assert.equal(guards.visible, true);
  assert.equal(compact.visible, false);
  assert.equal(flutes.count, 1);
  open.getMatrixAt(0, matrix);
  assert.equal(matrix.elements[12], 425);
  chunks.update({ x: 0, z: 400 }, slice(0, 400));
  assert.equal(group.visible, false);
});

test('Granby fittings cull independently and keep the compact indices through camera reversals', async () => {
  const id = 'granby-fittings';
  const granby = {
    wells: [[-162, 84, 0], [-162, 686, 0]], beds: [[-179, 398, 0]], posts: [[-166, 74, 0]],
  };
  const chunks = streetChunks({ group: new Group() });
  await chunks.preloadLayers([[id, granby]]);
  assert.equal(chunks.get('saint-pauls-fittings'), undefined);
  const { group } = chunks.get(id);
  const { instanceLOD, perPass, separate } = isolateChunk(chunks, id);
  assert.equal(separate, true);
  assert.equal(perPass, true);
  const [grates, beds, posts] = group.children;
  assert.equal(instanceLOD, undefined);
  checkSidewalkIndices(group);
  const post = posts.geometry, grate = grates.geometry;
  const slice = z => new Box3(new Vector3(-183, -2, z - 2), new Vector3(-156, 0, z + 2));
  const at = distance => ({ x: -166 + distance, z: 74 });
  for (const distance of [0, 14, 22, 11, 3]) {
    chunks.update(at(distance), slice(74));
    assert.equal(posts.geometry, post);
    chunks.update({ x: -162 + distance, z: 84 }, slice(84));
    assert.equal(grates.count, 1);
    assert.equal(grates.geometry, grate);
  }
  chunks.update(at(0), slice(398), slice(686));
  assert.equal(posts.visible, false);
  assert.equal(beds.visible, true);
  assert.equal(grates.count, 1);
  const matrix = new Matrix4();
  grates.getMatrixAt(0, matrix);
  assert.equal(matrix.elements[14], 686);
  chunks.update(at(0), slice(0));
  assert.equal(group.visible, false);
});

function stubStreetCanvas(t) {
  // Slats, paving, the transit canopy and bus shadows use canvas textures.
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'document');
  t.after(() => {
    if (previous) Object.defineProperty(globalThis, 'document', previous);
    else delete globalThis.document;
  });
  const ctx = {
    drawImage() {}, fillRect() {}, beginPath() {}, moveTo() {}, bezierCurveTo() {}, stroke() {}, strokeRect() {},
    createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
    getImageData: () => ({ data: new Uint8ClampedArray(4) }), putImageData() {},
    save() {}, restore() {}, translate() {}, rotate() {}, scale() {}, rect() {}, quadraticCurveTo() {},
    arc() {}, ellipse() {}, clip() {}, lineTo() {}, closePath() {},
    roundRect() {}, fill() {}, createLinearGradient: () => ({ addColorStop() {} }),
    createRadialGradient: () => ({ addColorStop() {} }),
  };
  globalThis.document = { createElement: () => ({ getContext: () => ctx }) };
}

test('Freemason crossing beds share the stripe draw only in gaps between paved courses', async t => {
  stubStreetCanvas(t);
  const shadows = new Shadows(), chunks = streetChunks({ group: new Group() }, shadows, []);
  const layout = await chunks.prefetchId('crossing-beds');
  const avenues = boulevards(plan, PLAZA);
  const mass = new Massing(), shrubs = new Parts();
  const west = layout.westWalks(plan, avenues, mass, shrubs, shadows);
  layout.northWalks(plan, avenues, mass, west);
  const { crossingBed, bars } = avenues;
  const under = new Flat(), beds = new Flat();
  const approachEnd = crossingBed.at.length;
  layout.southWalks(plan, avenues, mass, shrubs, shadows, west.clay, []);
  layout.eastWalks(plan, avenues, mass, shrubs, shadows, [], new Massing());
  for (const drain of west.drains) layout.inletSeat(drain, crossingBed, mass, shadows);
  const paving = [west.setts.at, west.tables.at, west.trim.at];
  chunks.partitionGround(crossingBed.at, paving, under.at, beds.at);
  // Both the first approaches and the later drains find gaps inside
  // the district boxes. A single partition must preserve each order.
  const touched = [], clear = [];
  for (const section of [crossingBed.at.slice(0, approachEnd), crossingBed.at.slice(approachEnd)]) {
    const broad = [], before = touched.length;
    chunks.partitionGround(section, ['freemason-setts', 'brick-crossings', 'freemason-trim'], broad, []);
    chunks.partitionGround(section, paving, touched, clear);
    assert.ok(touched.length - before < broad.length);
  }
  assert.deepEqual(under.at, touched);
  assert.deepEqual(beds.at, clear);
  assert.equal(under.at.length + beds.at.length, crossingBed.at.length);

  const layers = new Map([
    ['crossing-beds', under], ['freemason-setts', west.setts], ['brick-crossings', west.tables],
    ['freemason-trim', west.trim], ['crossing-bars', { beds, bars }],
  ]);
  for (const id of chunks.chunks.keys()) if (!layers.has(id)) chunks.chunks.delete(id);
  await chunks.preloadLayers(layers);
  assert.deepEqual([...layers.keys()].map(id => chunks.get(id).group.renderOrder), [-89, -88, -87, -86, -85]);
  for (const [id, flat] of [['crossing-beds', under], ['crossing-bars', Flat.join(beds, bars)]]) {
    const view = new Box3().setFromArray(flat.at.slice(0, 9)).translate(chunks.get(id).group.position);
    checkMappedFaces(chunks, id, flat, view.expandByScalar(.1));
    chunks.update({ x: 0, z: 0 });
  }
});

test('Freemason paving shares the sidewalk download and compacts each surface in paint order', async t => {
  stubStreetCanvas(t);
  const street = { group: new Group(), _laid: 8 }, shadows = new Shadows();
  const chunks = streetChunks(street, shadows, []);
  const sidewalk = chunks.chunks.get('downtown-sidewalks');
  const layout = await chunks.prefetchId('downtown-sidewalks');
  assert.equal(await chunks.prefetchId('street-asphalt'), layout);
  assert.equal(street.group.children.length, 0);
  const west = layout.westWalks(plan, boulevards(plan, PLAZA), new Massing(), new Parts(), shadows);
  const layers = new Map([
    ['historic-walks', west.clay], ['freemason-setts', west.setts],
    ['brick-crossings', west.tables], ['freemason-trim', west.trim],
  ]);
  for (const id of chunks.chunks.keys()) if (!layers.has(id)) chunks.chunks.delete(id);
  for (const [id, flat] of layers) {
    assert.ok(sidewalk.source && sidewalk.source === chunks.chunks.get(id).source, id);
    assert.equal(await chunks.prefetchId(id), layout);
    const { group } = await chunks.preloadId(id, flat);
    assert.ok(chunks.chunks.get(id).box.containsBox(new Box3().setFromObject(group)));
    assert.ok(group.receiveShadow && !group.castShadow);
  }
  assert.deepEqual(street.group.children.filter(m => m.visible).map(m => m.renderOrder), [-81, -80, -79, -78]);
  // Every surface must still clip to the western corner.
  const corner = new Box3(new Vector3(-512, -2, 295), new Vector3(-492, 0, 317));
  const all = new Box3().setFromObject(street.group);
  const position = { x: -502, z: 306 };
  chunks.update(position, corner, all);
  for (const [id, flat] of layers) {
    const { group } = chunks.get(id);
    const { drawRange, index } = group.geometry;
    assert.ok(group.visible && drawRange.count > 0 && drawRange.count < flat.at.length / 3, id);
  }
  const patch = (x, z) => new Box3(new Vector3(x - 2.5, -2, z - 2.5), new Vector3(x + 2.5, 0, z + 2.5));
  checkPackedCourse(chunks, 'historic-walks', west.clay, patch(-418, 175), PROMENADE_TILE);
  checkPackedCourse(chunks, 'brick-crossings', west.tables, patch(-490, 366), PROMENADE_TILE);
  checkPackedCourse(chunks, 'freemason-setts', west.setts, patch(-502, 306), 3.6, 2, 6);
  checkScoredWalk(chunks, 'freemason-trim', patch(-428, 164), meshTriangleRanges(4, 12, { splitDisconnected: true }));
  // A shadow-only view must not keep any of this paving in the camera pass.
  chunks.update(position, new Box3(new Vector3(400, -2, 0), new Vector3(410, 0, 10)), all);
  assert.ok(street.group.children.every(mesh => !mesh.visible));
  chunks.update(position, all);
  for (const [id, flat] of layers) {
    const { group } = chunks.get(id);
    assert.ok(group.visible, id);
    assert.equal(group.geometry.drawRange.count, flat.at.length / 3, id);
  }
});

test('Freemason clips adjacent disconnected stones independently within a single paving run', async t => {
  stubStreetCanvas(t);
  const chunks = streetChunks({ group: new Group() }, new Shadows(), []);
  const id = 'freemason-setts';
  isolateChunk(chunks, id);
  const paving = new Flat();
  // Both stones fit inside the two-metre proximity cut.
  for (const x of [-502, -501]) paving.shape([[x, 306], [x + 0.8, 306], [x + 0.8, 307], [x, 307]]);
  const { group } = await chunks.preloadId(id, paving);
  const view = new Box3(new Vector3(-500.9, -2, 306), new Vector3(-500.4, 0, 307));
  const { drawRange, index } = group.geometry;
  assert.equal(index.count, 12);
  const second = index.array.slice(6);
  assert.equal(new Set(second).size, 4);
  for (const y of [0, 26, 42, 18, 0]) {
    chunks.update({ x: -500.6, y, z: 306.5 }, view);
    assert.equal(drawRange.count, 6);
    assert.deepEqual(index.array.subarray(0, 6), second);
  }
});

test('north approaches share the walk layout and keep a single gutter draw across distance cuts', async t => {
  stubStreetCanvas(t);
  const street = { group: new Group() }, mass = new Massing(), shadows = new Shadows();
  const chunks = streetChunks(street, shadows, [], mass);
  const layout = await chunks.prefetchId('shop-aprons');
  const avenues = boulevards(plan, PLAZA);
  const west = layout.westWalks(plan, avenues, mass, new Parts(), shadows);
  const start = west.trim.at.length;
  layout.northWalks(plan, avenues, mass, west);
  assert.ok(west.trim.at.length > start);
  const layers = new Map([
    ['shop-aprons', avenues.brick], ['walk-verges', avenues.grass],
    ['crossing-beds', avenues.crossingBed], ['freemason-trim', west.trim],
  ]);
  for (const id of chunks.chunks.keys()) if (!layers.has(id)) chunks.chunks.delete(id);
  for (const [id, flat] of layers) {
    assert.equal(await chunks.prefetchId(id), layout);
    const { group } = await chunks.preloadId(id, flat);
    assert.ok(chunks.chunks.get(id).box.containsBox(new Box3().setFromObject(group)), id);
  }
  const { group } = chunks.get('freemason-trim');
  const north = new Box3(new Vector3(-310, -2, 410), new Vector3(255, 0, 614));
  const all = new Box3().setFromObject(street.group);
  const { index, drawRange } = group.geometry;
  for (const y of [0, 62, 142, 110, 30]) {
    chunks.update({ x: -50, y, z: 500 }, north, all);
    assert.ok(group.visible && drawRange.count > 0 && drawRange.count < index.count);
    assert.equal(group.geometry.index, index);
    assert.ok(index.getX(drawRange.count - 1) >= start / 3);
  }
  for (const id of layers.keys()) {
    const { group } = chunks.get(id);
    assert.ok(group.visible && group.geometry.drawRange.count < group.geometry.index.count, id);
  }
});

// Compare the packed draw against the original expanded course cuts,
// including the full attributes on both sides of each seam.
function checkPackedCourse(chunks, id, flat, view, tile, radius = 4, cap = 12) {
  chunks.update({ x: 0, z: 0 });
  assert.equal(chunks.chunks.get(id).rangeLOD, undefined);
  const ranges = meshTriangleRanges(radius, cap, { splitDisconnected: true });
  const sizes = ranges({ geometry: flat.geometry(tile) });
  assert.deepEqual(ranges(chunks.get(id).group), sizes, id);
  checkMappedFaces(chunks, id, flat, view, tile, sizes);
}

// Recover the original survey from the shared corners, then cut through
// a footprint. The same faces must survive in order at every height.
function checkMappedFaces(chunks, id, source, view, tile = 1, sizes) {
  const { group } = chunks.get(id);
  const { index, attributes, drawRange } = group.geometry;
  const survey = source.geometry(tile);
  const packed = group.geometry.toNonIndexed();
  if (!sizes) assert.equal(chunks.chunks.get(id).rangeSize, 1);
  assert.ok(attributes.position.count < index.count);
  for (const [name, attr] of Object.entries(survey.attributes)) {
    assert.deepEqual(packed.attributes[name].array, attr.array, name);
  }
  const xyz = survey.attributes.position.array, faces = [];
  const original = index.array.slice();
  let i = 0;
  for (const count of sizes ?? Array(xyz.length / 9).fill(1)) {
    const end = i + count * 9;
    const box = new Box3().setFromArray(xyz.subarray(i, end)).translate(group.position);
    if (view.intersectsBox(box)) faces.push(...original.subarray(i / 3, end / 3));
    i = end;
  }
  assert.equal(i, xyz.length);
  assert.ok(faces.length && faces.length < original.length);
  const { x, z } = view.getCenter(new Vector3());
  for (const y of [0, 150, 10]) {
    chunks.update({ x, y, z }, view);
    assert.ok(group.visible);
    assert.equal(drawRange.count, faces.length);
    assert.deepEqual([...index.array.subarray(0, faces.length)], faces);
  }
  return original;
}

test('mapped ground and water include the market apron and river without changing overlapping paint', async t => {
  stubStreetCanvas(t);
  const street = { group: new Group() };
  const chunks = streetChunks(street, new Shadows(), []);
  const layout = await chunks.prefetchId('green-turf');
  const ids = ['map-ground', 'map-water'];
  for (const id of ids) assert.equal(await chunks.prefetchId(id), layout);
  assert.equal(street.group.children.length, 0);
  const scan = t.mock.method(chunks.chunks, 'values');
  const base = await chunks.preloadId('map-ground');
  assert.equal(chunks.get('map-water'), undefined);
  const [groundLayer, waterLayer, greenLayer] = await chunks.preloadLayers([['map-ground'], ['map-water'], ['green-turf']]);
  assert.equal(groundLayer, base);
  assert.equal(scan.mock.callCount(), 0);
  assert.deepEqual(street.group.children, [base.group, waterLayer.group, greenLayer.group]);
  assert.equal(greenLayer.group.renderOrder, -87);
  for (const id of chunks.chunks.keys()) if (!ids.includes(id)) chunks.chunks.delete(id);
  assert.equal(chunks.get('map-ground'), base);
  const layers = ids.map(id => {
    const { group } = chunks.get(id);
    assert.ok(chunks.chunks.get(id).box.containsBox(new Box3().setFromObject(group)), id);
    return group;
  });
  const [ground, water] = layers;
  assert.equal(water.material, waterMaterial());
  assert.deepEqual(layers.map(m => m.renderOrder), [-89, -88]);
  const survey = kind => {
    const source = new Flat();
    for (const a of plan.areas) {
      if (a.kind === kind && a.id !== layout.GREEN) source.shape(a.ring, a.holes);
    }
    return source;
  };
  const grass = survey('grass'), parks = survey('park'), lots = survey('parking'), inlet = survey('water');
  const backdrop = new Flat().shape([[-3000, -3000], [3000, -3000], [3000, 3000], [-3000, 3000]]);
  const river = new Flat().shape([...outline([[-2450, -1250], [-1340, -450], [-944, 300]]),
    ...shore, ...outline([[630, 1210], [1210, 2150], [-2450, 2150]])]);
  const apron = new Flat();
  for (const ring of waterfront.stone) apron.shape(ring);
  assert.ok(!apron.empty);
  const combined = [backdrop, grass, parks, lots, apron].reduce(Flat.join);
  const waters = Flat.join(inlet, river);
  const colors = ground.geometry.toNonIndexed().attributes.color.array;
  assert.ok(ground.material.vertexColors);
  assert.equal(colors.length, combined.at.length);
  let start = 0;
  for (const [flat, material] of [[backdrop, land()], [grass, lawn()], [parks, park()], [lots, lot()], [apron, kerb()]]) {
    const rgb = new Float32Array(material.color.toArray());
    const end = start + flat.at.length;
    assert.ok(colors.subarray(start, end).every((v, i) => v === rgb[i % 3]));
    start = end;
  }

  // Water now follows the solid layers, and the Green follows the lots.
  // Check actual float triangles, since a lot box overlaps the inlet.
  const green = plan.areas.find(a => a.id === layout.GREEN);
  const triangles = flat => {
    const xyz = new Float32Array(flat.at);
    return Array.from({ length: xyz.length / 9 }, (_, i) =>
      [0, 3, 6].map(k => [xyz[i * 9 + k], xyz[i * 9 + k + 2]]));
  };
  const wet = triangles(inlet), turf = triangles(new Flat().shape(green.ring, green.holes));
  for (const flat of [grass, parks, lots]) {
    for (const face of triangles(flat)) {
      assert.ok(wet.every(t => separateTriangles(t, face)));
      if (flat === lots) assert.ok(turf.every(t => separateTriangles(t, face)));
    }
  }

  // The river moves ahead of the Green and the apron moves ahead of both.
  const channel = triangles(river);
  for (const face of turf) assert.ok(channel.every(t => separateTriangles(t, face)));
  for (const face of triangles(apron)) {
    assert.ok([...wet, ...channel, ...turf].every(t => separateTriangles(t, face)));
  }

  const view = (x, z) => new Box3(new Vector3(x - 4, -2, z - 4), new Vector3(x + 4, 0, z + 4));
  for (const patch of [
    view(-467, 134), view(-60, 351), view(-335, 5), view(-70, 1060),
    new Box3(new Vector3(215, -2, -450), new Vector3(340, 0, -320)),
  ]) {
    const original = checkMappedFaces(chunks, 'map-ground', combined, patch);
    assert.ok(ground.visible && !water.visible);
    chunks.update({ x: 0, z: 0 });
    assert.deepEqual(ground.geometry.index.array, original);
  }
  for (const patch of [view(556, 145), view(-420, 785), view(-80, 1098)]) {
    const original = checkMappedFaces(chunks, 'map-water', waters, patch);
    assert.ok(ground.visible && water.visible);
    chunks.update({ x: 0, z: 0 });
    assert.deepEqual(water.geometry.index.array, original);
  }
  chunks.update({ x: 0, z: 0 }, view(0, 0), chunks.chunks.get('map-ground').box);
  assert.ok(ground.visible && !water.visible);
  assert.equal(ground.geometry.drawRange.count, backdrop.at.length / 3);
});

test('MacArthur Green and Brambleton share one download and cull their flagstones independently', async t => {
  stubStreetCanvas(t);
  const street = { group: new Group(), _laid: 5 }, shadows = new Shadows();
  const chunks = streetChunks(street, shadows, []);
  const layout = await chunks.prefetchId('brambleton-fronts');
  assert.equal(await chunks.prefetchId('plaza-gardens'), layout);
  assert.equal(chunks.get('plaza-gardens'), undefined);
  const avenues = layout.boulevards(plan, PLAZA);
  const green = plan.areas.find(a => a.id === layout.GREEN);
  const turf = new Flat().shape(green.ring, green.holes);
  const paths = layout.greenPaths(plan.paths, avenues, shadows);
  const flags = layout.greenTerrace(avenues, paths, shadows);
  const greenCount = flags.at.length / 3;
  const mosaic = layout.hotelTerrace(avenues.walks, flags, new Parts(), shadows, STREET);
  const layers = new Map([
    ['green-turf', undefined], ['green-paths', paths], ['green-terraces', flags], ['brambleton-mosaic', mosaic],
  ]);
  for (const id of chunks.chunks.keys()) if (!layers.has(id)) chunks.chunks.delete(id);
  for (const [id, flat] of layers) {
    assert.equal(await chunks.prefetchId(id), layout);
    const { group } = await chunks.preloadId(id, flat);
    assert.ok(chunks.chunks.get(id).box.containsBox(new Box3().setFromObject(group)));
    assert.ok(group.receiveShadow && !group.castShadow);
  }
  const [lawn, stones, terrace, pool] = street.group.children.filter(m => m.visible);
  assert.deepEqual(street.group.children.map(m => m.renderOrder), [-84, -83, -82, -81]);
  const patch = (x, z) => new Box3(new Vector3(x - 2, -2, z - 1), new Vector3(x + 2, 0, z + 1));
  checkMappedFaces(chunks, 'green-turf', turf, patch(-30, 340), 96);
  chunks.update({ x: 0, z: 0 });
  const faces = checkMappedFaces(chunks, 'green-terraces', flags, patch(-60, 334), 4.8);
  checkMappedFaces(chunks, 'brambleton-mosaic', mosaic, patch(-31, -209), 2.4);
  const park = new Box3(new Vector3(-80, -3, 270), new Vector3(20, 0, 420));
  const court = new Box3(new Vector3(-80, -3, -250), new Vector3(0, 0, -170));
  const position = { x: -30, z: 340 };
  chunks.update(position, park, court);
  assert.ok(lawn.visible && stones.visible && terrace.visible && !pool.visible);
  assert.equal(stones.geometry.drawRange.count, paths.indices.length);
  assert.equal(terrace.geometry.drawRange.count, greenCount);
  chunks.update(position, court, park);
  assert.ok(!lawn.visible && !stones.visible && terrace.visible && pool.visible);
  assert.equal(terrace.geometry.drawRange.count, flags.at.length / 3 - greenCount);
  assert.deepEqual(terrace.geometry.index.array.subarray(0, faces.length - greenCount), faces.subarray(greenCount));
  chunks.update(position, park.clone().union(court));
  assert.equal(terrace.geometry.drawRange.count, flags.at.length / 3);
  assert.deepEqual(terrace.geometry.index.array, faces);
  const index = lawn.geometry.index;
  for (const offset of [0, 94, 234, 205, 65]) {
    chunks.update({ x: position.x + offset, z: position.z }, park);
    assert.ok(lawn.visible);
    assert.equal(lawn.geometry.index, index);
    assert.equal(lawn.geometry.drawRange.count, turf.at.length / 3);
  }
});

test('garage divider keeps its slope and culls independently within the street paint draw', async t => {
  stubStreetCanvas(t);
  const street = { group: new Group(), _laid: 12 };
  const mass = new Massing(), shadows = new Shadows();
  const chunks = streetChunks(street, shadows, [], mass);
  const ramp = 'scope-garage-ramp', divider = 'lane-lines';
  const layout = await chunks.prefetchId('buildings');
  assert.equal(await chunks.prefetchId('plaza-podium'), layout);
  assert.equal(await chunks.prefetchId(ramp), layout);
  assert.equal(await chunks.prefetchId(divider), await chunks.prefetchId('street-asphalt'));
  const { slab, paint } = layout.hallApproach(plan.roads, boulevards(plan, PLAZA),
    new Flat(), new Flat(), mass, shadows, new Flat());
  assert.equal(street.group.children.length, 0);
  const { group: concrete } = await chunks.preloadId(ramp, slab);
  // These short, parallel markings fit one proximity run but have no common corners.
  const avenues = {
    yellow: new Flat().ribbon([[0, 2], [1, 2]], .1, false),
    white: new Flat().ribbon([[0, 3], [1, 3]], .1, false),
  };
  const { group: stripe } = await chunks.preloadId(divider, { ramp: paint, avenues, grooves: new Flat() });
  assert.equal((await chunks.preloadId(ramp)).group, concrete);
  assert.equal(street._laid, 14);
  assert.equal(concrete.renderOrder, -77);
  assert.equal(stripe.renderOrder, -76);
  for (const id of chunks.chunks.keys()) {
    if (id !== ramp && id !== divider) chunks.chunks.delete(id);
  }
  for (const [id, mesh] of [[ramp, concrete], [divider, stripe]]) {
    assert.ok(chunks.chunks.get(id).box.containsBox(new Box3().setFromObject(mesh)));
    assert.ok(mesh.receiveShadow && !mesh.castShadow);
  }
  const expanded = stripe.geometry.toNonIndexed();
  assert.ok(stripe.geometry.attributes.position.count < expanded.attributes.position.count);
  const combined = Flat.join(paint, Flat.join(avenues.yellow, avenues.white));
  for (const [name, attr] of Object.entries(combined.geometry().attributes)) {
    assert.deepEqual(expanded.attributes[name].array, attr.array, name);
  }
  const dividerColor = new Float32Array(yellow().color.toArray());
  assert.ok(expanded.attributes.color.array.subarray(0, paint.at.length).every((c, i) => c === dividerColor[i % 3]));
  const position = { x: 80, z: 15 };
  const portal = new Box3(new Vector3(36, -4, 4), new Vector3(50, 0, 30));
  const drive = new Box3(new Vector3(80, -4, 4), new Vector3(90, 0, 30));
  chunks.update(position, portal, drive);
  assert.ok(concrete.visible && !stripe.visible);
  assert.ok(concrete.geometry.drawRange.count < slab.at.length / 3);
  chunks.update(position, drive, portal);
  assert.ok(concrete.visible && stripe.visible);
  assert.ok(stripe.geometry.drawRange.count < paint.at.length / 3);
  chunks.update(position, chunks.chunks.get(ramp).box);
  assert.equal(concrete.geometry.drawRange.count, slab.at.length / 3);
  assert.equal(stripe.geometry.drawRange.count, paint.at.length / 3);
  const road = new Box3(new Vector3(-20, -2, 0), new Vector3(10, 0, 5));
  chunks.update(position, road);
  assert.ok(!concrete.visible && stripe.visible);
  assert.equal(stripe.geometry.drawRange.count, (avenues.yellow.at.length + avenues.white.at.length) / 3);
  const xyz = stripe.geometry.toNonIndexed().attributes.position.array;
  assert.deepEqual(xyz.subarray(0, stripe.geometry.drawRange.count * 3),
    expanded.attributes.position.array.subarray(paint.at.length));
  road.min.z = 2.5;
  chunks.update(position, road);
  assert.equal(stripe.geometry.drawRange.count, avenues.white.at.length / 3);
  const visible = stripe.geometry.toNonIndexed().attributes.position.array;
  assert.deepEqual(visible.subarray(0, avenues.white.at.length), avenues.white.geometry().attributes.position.array);

  // Check both a single slope and the wider cut across adjacent pours.
  const sizes = meshTriangleRanges(5, 20, { splitDisconnected: true })({ geometry: slab.geometry() });
  for (const view of [
    new Box3(new Vector3(83, -4, 13), new Vector3(87, 0, 17)),
    new Box3(new Vector3(80, -4, 9), new Vector3(90, 0, 18)),
  ]) {
    chunks.update(position);
    checkMappedFaces(chunks, ramp, slab, view, 1, sizes);
  }
});

test('edge blocks share one roof and one masonry draw while culling each block separately', async t => {
  stubStreetCanvas(t);
  const street = { group: new Group() }, mass = new Massing();
  const chunks = streetChunks(street, new Shadows(), [], mass);
  const roof = 'roof-decks', masonry = 'downtown-masonry';
  const builders = await chunks.prefetchId(masonry);
  assert.equal(await chunks.prefetchId(roof), builders);
  const bricks = new Parts(), decks = new Parts(), panes = new Massing();
  const church = building(407401875), belmont = building(408753402);
  const { northEdge } = await chunks.prefetchId('buildings');
  assert.ok(northEdge(mass, bricks, decks, church, panes));
  assert.ok(builders.westEdge(mass, bricks, belmont, panes, decks));
  assert.equal(street.group.children.length, 0);

  const roofs = await chunks.preloadId(roof, decks);
  const walls = await chunks.preloadId(masonry, bricks);
  assert.ok(await chunks.preloadId(roof) === roofs);
  assert.equal(street.group.children.length, 2);
  for (const key of chunks.chunks.keys()) {
    if (key !== roof && key !== masonry) chunks.chunks.delete(key);
  }
  const view = ({ box }) => new Box3(new Vector3(box.minX, -3, box.minZ), new Vector3(box.maxX, 100, box.maxZ));
  const position = { x: church.box.minX, z: church.box.minZ };
  const first = view(church), last = view(belmont);
  for (const [id, mesh] of [[roof, roofs.group], [masonry, walls.group]]) {
    assert.ok(chunks.chunks.get(id).box.containsBox(new Box3().setFromObject(mesh)));
    const { drawRange, index } = mesh.geometry;
    const full = index.array.slice();
    chunks.update(position, first);
    assert.ok(mesh.visible && drawRange.start === 0);
    const count = drawRange.count;
    assert.ok(count > 0 && count < index.count);
    chunks.update(position, last);
    assert.ok(mesh.visible && drawRange.count > 0);
    assert.deepEqual(index.array.subarray(drawRange.start, drawRange.start + drawRange.count), full.subarray(count));
    chunks.update(position, first, last);
    assert.equal(drawRange.start, 0);
    assert.equal(drawRange.count, index.count);
    assert.deepEqual(index.array, full);
  }
});

test('skyline, Charlotte and west-edge surfaces share exact roof and facade corners in footprint order', async t => {
  stubStreetCanvas(t);
  const street = { group: new Group() }, mass = new Massing(), shadows = new Shadows();
  const chunks = streetChunks(street, shadows, [], mass);
  const blocks = await chunks.prefetchId('buildings'), roads = await chunks.prefetchId('street-asphalt');
  const decks = new Parts(), bricks = new Parts(), stone = new Parts(), glass = new Massing();
  const surfaces = { decks, glass, formwork: new Parts(), shingles: new Parts() };
  assert.ok(roads.addCharlotte(mass, building(407402071), bricks, surfaces));
  for (const id of [833942976, 407401928]) {
    assert.ok(blocks.addSkyline(mass, building(id), glass, bricks, shadows, surfaces.formwork, decks, stone));
  }
  roads.fountainPark(mass, building(roads.fountainId), surfaces);
  assert.ok(blocks.westEdge(mass, bricks, building(407401921), glass, decks));
  assert.equal(street.group.children.length, 0);
  for (const [id, parts] of [['roof-decks', decks], ['downtown-masonry', bricks], ['monticello-limestone', stone]]) {
    assert.equal(await chunks.prefetchId(id), blocks);
    const { group } = await chunks.preloadId(id, parts);
    assert.ok(group.castShadow && group.receiveShadow);
    assert.ok(chunks.chunks.get(id).box.containsBox(new Box3().setFromObject(group)), id);
    const { geometry } = group;
    assert.ok(geometry.attributes.position.count < geometry.index.count, id);
    const expanded = geometry.toNonIndexed();
    const original = parts.mesh(group.material).geometry;
    for (const [name, attribute] of Object.entries(original.attributes)) {
      assert.deepEqual(expanded.attributes[name].array, attribute.array, id + ' ' + name);
    }
  }
});

test('Monticello stages warehouse and limestone batches and trims them by facade and site', async t => {
  stubStreetCanvas(t);
  const street = { group: new Group() }, mass = new Massing();
  const chunks = streetChunks(street, new Shadows(), [], mass);
  const warehouse = 'warehouse-masonry', stone = 'monticello-limestone';
  const row = await chunks.prefetchId(warehouse), downtown = await chunks.prefetchId(stone);
  assert.equal(row, await chunks.prefetchId('monticello-platform'));
  assert.equal(downtown, await chunks.prefetchId('downtown-masonry'));
  const bricks = new Parts(), decks = new Parts(), panes = new Massing();
  const washed = new Parts(), limestone = new Parts();
  for (const id of [407402130, 407402277]) {
    assert.ok(row.addMonticello(mass, building(id), bricks, panes, washed, decks, limestone));
  }
  downtown.customHouse(mass, building(downtown.customHouseId).ring, limestone, panes);
  assert.equal(street.group.children.length, 0);
  // One ordered stage spans both the downtown and street downloads.
  await chunks.preloadLayers([[stone, limestone], [warehouse, washed]]);
  const walls = chunks.get(stone).group, wash = chunks.get(warehouse).group;
  assert.deepEqual(street.group.children, [walls, wash]);
  for (const id of chunks.chunks.keys()) {
    if (id !== warehouse && id !== stone) chunks.chunks.delete(id);
  }
  for (const [id, mesh] of [[warehouse, wash], [stone, walls]]) {
    assert.ok(chunks.chunks.get(id).box.containsBox(new Box3().setFromObject(mesh)));
  }
  const position = { x: -100, z: 150 };
  const corner = new Box3(new Vector3(-101, -2, 144), new Vector3(-96, 25, 150));
  const court = new Box3(new Vector3(-200, -2, -90), new Vector3(-100, 90, 50));
  chunks.update(position, corner, court);
  for (const mesh of [wash, walls]) {
    const { drawRange, index } = mesh.geometry;
    assert.ok(mesh.visible && drawRange.count > 0 && drawRange.count < index.count);
  }
  assert.equal(walls.geometry.index.usage, DynamicDrawUsage);
  assert.equal(wash.geometry.index.usage, DynamicDrawUsage);
  const port = new Box3(new Vector3(-180, -2, 860), new Vector3(-130, 90, 940));
  chunks.update(position, court, port);
  assert.equal(wash.visible, false);
  assert.equal(walls.geometry.drawRange.count, walls.geometry.index.count);
});

// Once packed, a walk uses the same corner IDs through every distance
// cut. Only the view selects which part of the ribbon is drawn.
function checkPackedWalk(chunks, view) {
  const { group } = chunks.get('edge-walks');
  const { index, drawRange } = group.geometry;
  const { x, z } = view.getCenter(new Vector3());
  let near;
  for (const y of [0, 42, 100, 66, 18, 0]) {
    chunks.update({ x, y, z }, view);
    assert.ok(group.visible && drawRange.count > 0 && drawRange.count < index.count);
    const corners = index.array.subarray(0, drawRange.count);
    near ??= corners.slice();
    assert.deepEqual(corners, near);
  }
}

test('east blocks and walks share the layout and clip packed crossing stones at the original cuts', async t => {
  stubStreetCanvas(t);
  const street = { group: new Group() }, mass = new Massing(), shadows = new Shadows();
  const chunks = streetChunks(street, shadows, [], mass);
  const east = await chunks.prefetchId('edge-walks');
  const source = chunks.chunks.get('edge-walks').source;
  const avenues = boulevards(plan, PLAZA), paving = new Massing();
  const flags = 'crossing-flags';
  const { myersCourt } = await chunks.prefetchId(flags);
  myersCourt(paving, plan.buildings);
  east.kindredStreet(avenues, new Flat(), new Flat(), mass);
  east.eastWalks(plan, avenues, mass, new Parts(), shadows, [], paving);
  const block = building(1390753080);
  assert.ok(east.isKindred(block.id));
  const footprint = east.kindredFootprint(block);
  const { Granby } = await chunks.prefetchId('granby-fronts');
  const shops = new Granby(mass, new Parts()), glass = new Massing(), decks = new Parts();
  east.kindred(shops, block, glass, decks, shadows);
  assert.ok(!shops.brick.empty && !glass.empty && !decks.empty);
  const under = new Flat(), beds = new Flat();
  chunks.partitionGround(avenues.crossingBed.at, ['freemason-setts', 'brick-crossings', 'freemason-trim'],
    under.at, beds.at);
  assert.ok(!beds.empty && !under.empty);
  const crossings = Flat.join(beds, avenues.bars);
  const layers = new Map([
    ['lane-lines', { ramp: new Flat(), avenues, grooves: new Flat() }],
    ['edge-walks', avenues.walks], ['crossing-bars', { beds, bars: avenues.bars }],
  ]);
  assert.equal(street.group.children.length, 0);
  for (const id of chunks.chunks.keys()) if (id !== flags && !layers.has(id)) chunks.chunks.delete(id);
  for (const [id, input] of layers) {
    assert.equal(chunks.chunks.get(id).source, source);
    assert.equal(await chunks.prefetchId(id), east);
    const { group } = await chunks.preloadId(id, input);
    assert.ok(chunks.chunks.get(id).box.containsBox(new Box3().setFromObject(group)), id);
    // Walks and paint are packed once, before a view can displace their indices.
    const painted = group.geometry;
    assert.ok(painted.attributes.position.count < painted.index.count, id);
    const expanded = painted.toNonIndexed();
    const flat = id === 'lane-lines' ? Flat.join(avenues.yellow, avenues.white) :
      id === 'crossing-bars' ? crossings : input;
    for (const [name, attr] of Object.entries(flat.geometry(id === 'edge-walks' ? 2.25 : 1).attributes)) {
      assert.deepEqual(expanded.attributes[name].array, attr.array, id + ' ' + name);
    }
    if (id === 'lane-lines' || id === 'crossing-bars') {
      assert.equal(group.material.vertexColors, true);
      const colors = expanded.attributes.color.array;
      const [base, layer] = id === 'lane-lines' ? [yellow(), avenues.yellow] : [asphalt(), beds];
      const divider = new Float32Array(base.color.toArray());
      const line = new Float32Array(paint().color.toArray());
      assert.equal(colors.length, flat.at.length);
      assert.ok(colors.every((value, i) => value === (i < layer.at.length ? divider : line)[i % 3]));
    }
  }
  const { group } = await chunks.preloadId(flags, paving);
  assert.equal(chunks.chunks.get(flags).rangeLOD, undefined);
  assert.equal(group.renderOrder, 0);
  assert.ok(chunks.chunks.get(flags).box.containsBox(new Box3().setFromObject(group)));
  const wood = new Box3(new Vector3(310, -2, -10), new Vector3(430, 0, 99));
  const mariner = new Box3(new Vector3(450, -2, 265), new Vector3(555, 0, 375));
  checkMappedFaces(chunks, 'crossing-bars', crossings, wood);
  chunks.update({ x: 380, z: 0 }, wood, mariner);
  assert.ok(!group.visible);
  for (const id of layers.keys()) {
    const { group } = chunks.get(id);
    assert.ok(group.visible && group.geometry.drawRange.count > 0 &&
      group.geometry.drawRange.count < group.geometry.index.count, id);
  }
  const crossing = new Box3(new Vector3(473, -2, 263), new Vector3(479, 0, 269));
  chunks.update({ x: 380, z: 0 });
  const sizes = meshTriangleRanges(1, 64, { splitDisconnected: true })({ geometry: paving.geometry() });
  checkMappedFaces(chunks, flags, paving, crossing, 1, sizes);
  const walk = new Box3(new Vector3(488, -2, 3), new Vector3(496, 0, 11));
  checkPackedWalk(chunks, walk);
  assert.deepEqual(east.kindredFootprint(block), footprint);
});

test('street planting holds whole crowns for shadows while crossing flags follow only the camera', async t => {
  stubStreetCanvas(t);
  const street = { group: new Group() };
  const chunks = streetChunks(street, new Shadows(), [], new Massing());
  const plants = 'street-planting', flags = 'crossing-flags';
  assert.equal(await chunks.prefetchId(plants), await chunks.prefetchId('granby-fittings'));
  assert.equal(await chunks.prefetchId(flags), await chunks.prefetchId('tower-glass'));
  const shrubs = new Parts(), stones = new Massing();
  for (const x of [100, 101, 102, 103]) shrubs.add(new IcosahedronGeometry(0.3, 1), x, -1.4, 0);
  // The middle stone sits inside the same metre-wide proximity run,
  // but its corners are disjoint from both of the visible stones.
  for (const x of [100, 100.75, 100.25]) {
    stones.block([[x, 0], [x + 0.2, 0], [x + 0.2, 0.2], [x, 0.2]], {
      top: 0.05, tone: TONES.plain[0], edges: false,
    });
  }
  assert.equal(street.group.children.length, 0);
  const { group: hedge } = await chunks.preloadId(plants, shrubs);
  const { index: leaves, attributes: canopy } = hedge.geometry;
  assert.ok(hedge.castShadow && hedge.receiveShadow);
  assert.equal(leaves.count, 4 * 80 * 3);
  assert.ok(canopy.position.count < leaves.count / 2);
  // Each textured crown must expand in its original order, including
  // duplicated positions along the UV seam.
  let first = 0;
  for (const crown of shrubs.list) {
    for (const [name, attr] of Object.entries(crown.attributes)) {
      for (let i = 0; i < attr.count; i++) {
        const vertex = leaves.getX(first + i);
        for (let j = 0; j < attr.itemSize; j++) {
          assert.equal(canopy[name].array[vertex * attr.itemSize + j], attr.array[i * attr.itemSize + j], name);
        }
      }
    }
    first += crown.attributes.position.count;
  }
  const { group: paving } = await chunks.preloadId(flags, stones);
  const indices = [...paving.geometry.index.array];
  for (const id of chunks.chunks.keys()) {
    if (id !== plants && id !== flags) chunks.chunks.delete(id);
  }
  const near = new Box3(new Vector3(99, -2, -1), new Vector3(100.5, -1, 1));
  const across = new Box3(new Vector3(101.8, -2, -1), new Vector3(104, -1, 1));
  const position = { x: 100, z: 0 };
  // A view between crowns and stones should submit neither batch.
  chunks.update(position, new Box3(new Vector3(101.4, -2, -1), new Vector3(101.6, -1, 1)));
  assert.equal(hedge.visible, false);
  assert.equal(paving.visible, false);
  chunks.update(position, near);
  assert.equal(hedge.geometry.drawRange.count, 80 * 3);
  chunks.update(position, near, across);
  assert.equal(hedge.geometry.drawRange.count, 3 * 80 * 3);
  const { index, drawRange } = paving.geometry;
  const size = indices.length / 3;
  const drawn = () => Array.from(index.array.subarray(0, drawRange.count));
  assert.deepEqual(drawn(), indices.slice(0, size).concat(indices.slice(2 * size)));
  chunks.update(position, across, near);
  assert.equal(paving.visible, false);
  const middle = new Box3(new Vector3(100.7, -2, -1), new Vector3(101, -1, 1));
  chunks.update(position, middle, near);
  assert.deepEqual(drawn(), indices.slice(size, 2 * size));
});

test('street planting packs different-sized crowns once for both passes and stays static at low quality', async t => {
  stubStreetCanvas(t);
  const chunks = streetChunks({ group: new Group() }, new Shadows(), [], new Massing());
  const shrubs = new Parts();
  shrubs.add(new IcosahedronGeometry(0.3, 0), 0, -1, 0);
  // A distant row lies between the camera and light ranges in source order.
  for (let i = 0; i < 256; i++) shrubs.add(new IcosahedronGeometry(0.3, 1), 50, -1, i);
  shrubs.add(new BoxGeometry(0.5, 0.5, 0.5), 10, -1, 0);
  const id = 'street-planting';
  const { group } = await chunks.preloadId(id, shrubs);
  isolateChunk(chunks, id);
  const { geometry } = group, { index } = geometry;
  const first = 20 * 3, last = 12 * 3, tail = first + 256 * 80 * 3;
  const original = index.array.slice();
  const drawn = () => index.array.subarray(0, geometry.drawRange.count);
  const slice = x => new Box3(new Vector3(x - 1, -2, -1), new Vector3(x + 1, 0, 1));
  const position = { x: 0, z: 0 };
  chunks.update(position, slice(0), slice(10));
  assert.deepEqual(geometry.groups, []);
  assert.equal(geometry.drawRange.count, first + last);
  assert.deepEqual(drawn().subarray(0, first), original.subarray(0, first));
  assert.deepEqual(drawn().subarray(first), original.subarray(tail));
  const version = index.version;
  chunks.update(position, slice(0), slice(10));
  assert.equal(index.version, version);
  chunks.update(position, slice(10));
  assert.deepEqual(drawn(), original.subarray(tail));
  chunks.update(position);
  assert.deepEqual(index.array, original);
  assert.equal(geometry.index, index);

  // With shadows off, skip the intervening row without rewriting the index.
  const setting = quality.setting;
  t.after(() => { quality.setting = setting; });
  quality.setting = 'low';
  const low = streetChunks({ group: new Group() }, new Shadows(), [], new Massing());
  const { group: row } = await low.preloadId(id, shrubs);
  assert.ok(isolateChunk(low, id).paged);
  const pages = () => row.geometry.groups.map(({ start, count }) => [start, count]);
  const fixed = row.geometry.index;
  low.update(position, new Box3(new Vector3(-1, -2, -1), new Vector3(11, 0, 1)));
  assert.deepEqual(pages(), [[0, first], [tail, last]]);
  assert.deepEqual(row.geometry.drawRange, { start: 0, count: tail + last });
  low.update(position, slice(10));
  assert.deepEqual(row.geometry.drawRange, { start: tail, count: last });
  assert.deepEqual(pages(), [[tail, last]]);
  low.update(position);
  assert.deepEqual(pages(), [[0, tail + last]]);
  assert.equal(row.geometry.index, fixed);
  assert.equal(fixed.version, 0);
  assert.deepEqual(fixed.array, original);
});

test('tower glazing shares exact pane corners and skips intervening blocks in one reflection mesh', async () => {
  const street = { group: new Group() }, mass = new Massing(), id = 'tower-glass';
  const chunks = streetChunks(street, new Shadows(), [], mass);
  const builders = await chunks.prefetchId(id);
  assert.equal(builders, await chunks.prefetchId('buildings'));
  const glass = new Massing(), bricks = new Parts(), formwork = new Parts(), decks = new Parts();
  // Collect two Bute facades on either side of a distant waterfront entry.
  const exchange = site => builders.addExchangeBlock(mass, building(site), glass, bricks, formwork, decks);
  assert.ok(exchange(408722029));
  const first = glass.at.length / 3;
  assert.ok(builders.addBoush(mass, building(407401717), bricks, { glass, decks, formwork }));
  const last = glass.at.length / 3;
  assert.ok(exchange(408722026));
  const total = glass.at.length / 3;
  assert.ok(0 < first && first < last && last < total);
  assert.equal(street.group.children.length, 0);

  const result = await chunks.preloadId(id, glass);
  assert.equal(result.glass, result.group);
  assert.equal((await chunks.preloadId(id)).glass, result.glass);
  assert.equal(street.group.children.length, 1);
  const { box } = isolateChunk(chunks, id);
  assert.ok(box.containsBox(new Box3().setFromObject(result.glass)));
  const bute = new Box3(new Vector3(-340, -3, 10), new Vector3(-210, 100, 110));
  const waterfront = new Box3(new Vector3(-300, -3, 850), new Vector3(-160, 100, 970));
  const position = { x: -255, z: 60 };
  const geometry = result.glass.geometry;
  const drawn = () => Array.from(geometry.index.array.subarray(0, geometry.drawRange.count));
  const indices = drawn();
  assert.equal(indices.length, total);
  assert.ok(geometry.attributes.position.count < total);
  // Expand the complete draw before culling. Even faces that have the
  // same position must retain their own tint and normal at a seam.
  for (const [name, original] of Object.entries(glass.geometry().attributes)) {
    const { array, itemSize } = geometry.attributes[name];
    for (let i = 0; i < total; i++) {
      for (let j = 0; j < itemSize; j++) {
        assert.equal(array[indices[i] * itemSize + j], original.array[i * itemSize + j], name);
      }
    }
  }
  chunks.update(position, bute, waterfront);
  assert.deepEqual(drawn(), indices.slice(0, first).concat(indices.slice(last)));
  chunks.update(position, waterfront, bute);
  assert.deepEqual(drawn(), indices.slice(first, last));
  chunks.update(position, box);
  assert.deepEqual(drawn(), indices);
});

test('disconnected panels within one bay keep camera and shadow cuts in source order', async t => {
  stubStreetCanvas(t);
  for (const id of ['roof-decks', 'monticello-limestone', 'warehouse-masonry']) {
    const chunks = streetChunks({ group: new Group() }, new Shadows());
    const panels = new Parts();
    const { x, z } = chunks.chunks.get(id).box.getCenter(new Vector3());
    // All three fit a single proximity run. The middle panel lies in
    // the gap between the camera and sun, even on the return cut.
    for (const offset of [-1, 0, 1]) panels.add(new PlaneGeometry(.6, 1), x + offset, .5, z);
    const { group } = await chunks.preloadId(id, panels);
    isolateChunk(chunks, id);
    const { index, drawRange } = group.geometry, full = index.array.slice();
    const cut = dx => new Box3().setFromCenterAndSize(
      new Vector3(x + dx, STREET + .5, z), new Vector3(.8, 2, .2));
    chunks.update({ x, z }, cut(0));
    assert.equal(drawRange.count, 6, id);
    assert.deepEqual(index.array.slice(0, 6), full.slice(6, 12), id);
    for (const dx of [-1, 1]) {
      chunks.update({ x, z }, cut(dx), cut(-dx));
      assert.equal(drawRange.count, 12, id);
      assert.deepEqual([...index.array.slice(0, 12)], [...full.slice(0, 6), ...full.slice(12)], id);
    }
    chunks.update({ x, z });
    assert.deepEqual(index.array, full, id);
  }
});

test('tower glass can drop a neighbouring bay without changing pane order', async () => {
  const chunks = streetChunks({ group: new Group() }, new Shadows());
  const glass = new Massing();
  for (const x of [0, 5.5, 1]) glass.panel([x, 0], [x + 1, 0], 0, 3, TONES.plain[0], 0);
  const { group } = await chunks.preloadId('tower-glass', glass);
  isolateChunk(chunks, 'tower-glass');
  const { index, drawRange } = group.geometry;
  const original = index.array.slice();
  const near = new Box3(new Vector3(-1, -3, -1), new Vector3(3, 4, 1));
  const far = near.clone().translate(new Vector3(5, 0, 0));
  const position = { x: 0, z: 0 };
  chunks.update(position, near, far);
  assert.equal(drawRange.count, 12);
  assert.deepEqual([...index.array.subarray(0, 12)], [...original.slice(0, 6), ...original.slice(12)]);
  chunks.update(position, far, near);
  assert.equal(drawRange.count, 6);
  assert.deepEqual(index.array.subarray(0, 6), original.subarray(6, 12));
  chunks.update(position);
  assert.deepEqual(index.array, original);
});

test('dense tower glazing keeps a dozen nearby panes together and clips the next bank', async () => {
  const chunks = streetChunks({ group: new Group() }, new Shadows());
  const glass = new Massing();
  for (let i = 0; i < 12; i++) {
    glass.panel([i * .375, 0], [(i + 1) * .375, 0], 0, 1, TONES.plain[0], 0);
  }
  // The upper pane is within the same 4.25-metre cut but past its face cap.
  glass.panel([0, 0], [.375, 0], 2, 3, TONES.plain[0], 0);
  const { group } = await chunks.preloadId('tower-glass', glass);
  isolateChunk(chunks, 'tower-glass');
  const { index, drawRange } = group.geometry, full = index.array.slice();
  const edge = y => new Box3(new Vector3(-.1, STREET + y, -.1), new Vector3(.2, STREET + y + .5, .1));
  const eye = { x: 0, z: 1 };
  chunks.update(eye, edge(0), edge(2));
  assert.equal(drawRange.count, 12 * 6);
  assert.deepEqual(index.array.slice(0, drawRange.count), full.slice(0, 12 * 6));
  chunks.update(eye, edge(2), edge(0));
  assert.equal(drawRange.count, 6);
  assert.deepEqual(index.array.slice(0, 6), full.slice(12 * 6));
  chunks.update(eye);
  assert.deepEqual(index.array, full);
});

test('Freemason Harbour and the south-edge rows share one paged draw with independent cuts', async t => {
  stubStreetCanvas(t);
  const mass = new BlockMassing(), glass = new Massing();
  const bricks = new Parts(), decks = new Parts(), shingles = new Parts();
  const chunks = streetChunks({ group: new Group() }, new Shadows(), [], mass);
  const { addBoush } = await chunks.prefetchId('buildings');
  const { southEdge } = await chunks.prefetchId('brambleton-fronts');
  assert.ok(addBoush(mass, building(407401868), bricks, { glass, decks, shingles }));
  const split = mass.faces.count;
  for (const id of [407246944, 407246980, 407247434, 407247203, 407247186]) {
    assert.ok(southEdge(mass, bricks, decks, building(id), glass, shingles));
  }
  const total = mass.faces.count;
  const { group } = await chunks.preloadId('buildings');
  const { paged } = isolateChunk(chunks, 'buildings');
  assert.ok(paged && split > 0 && total > split);
  const { index, drawRange } = group.geometry;
  const harbour = new Box3(new Vector3(-420, -5, 310), new Vector3(-300, 60, 435));
  const rows = new Box3(new Vector3(-178, -5, -578), new Vector3(12, 60, -445));
  const camera = { x: -330, z: 370 };
  chunks.update(camera, harbour);
  assert.deepEqual(drawRange, { start: 0, count: split });
  chunks.update(camera, new Box3(), rows);
  assert.deepEqual(drawRange, { start: split, count: total - split });
  chunks.update(camera, harbour, rows);
  assert.deepEqual(drawRange, { start: 0, count: total });
  assert.equal(group.geometry.index, index);
});

test('Saint Pauls station and north-edge roofs keep independent camera and shadow spans', async t => {
  stubStreetCanvas(t);
  const street = { group: new Group() }, mass = new BlockMassing();
  const chunks = streetChunks(street, new Shadows(), [], mass);
  const { addCharlotte } = await chunks.prefetchId('street-asphalt');
  const { northEdge } = await chunks.prefetchId('buildings');
  const bricks = new Parts(), decks = new Parts(), glass = new Massing();
  assert.ok(addCharlotte(mass, building(407402677), bricks, { glass, decks }));
  const stationEnd = mass.faces.count;
  for (const id of [408624579, 408624580, 408624581]) {
    assert.ok(northEdge(mass, bricks, decks, building(id), glass));
  }
  const end = mass.faces.count;
  assert.ok(stationEnd > 0 && end > stationEnd);
  const { group } = await chunks.preloadId('buildings');
  isolateChunk(chunks, 'buildings');
  const station = new Box3(new Vector3(220, -5, 45), new Vector3(310, 50, 145));
  const north = new Box3(new Vector3(-270, -5, 510), new Vector3(-200, 50, 600));
  const position = { x: 255, z: 70 };
  const { index, drawRange } = group.geometry;
  chunks.update(position, station);
  assert.deepEqual(drawRange, { start: 0, count: stationEnd });
  chunks.update(position, north);
  assert.deepEqual(drawRange, { start: stationEnd, count: end - stationEnd });
  chunks.update(position, north, station);
  assert.deepEqual(drawRange, { start: 0, count: end });
  assert.equal(group.geometry.index, index);
});

test('opposite frontages across a narrow street leave the paged draw independently', async () => {
  const mass = new BlockMassing();
  const chunks = streetChunks({ group: new Group() }, new Shadows(), [], mass);
  for (const z of [0, 10]) mass.panel([0, z], [4, z], 0, 3, TONES.plain[0], 0);
  const { group } = await chunks.preloadId('buildings');
  isolateChunk(chunks, 'buildings');
  const { index, drawRange } = group.geometry;
  const side = z => new Box3(new Vector3(-1, -2, z - 1), new Vector3(5, 2, z + 1));
  const eye = { x: 2, z: 6 };
  chunks.update(eye, side(0));
  assert.deepEqual(drawRange, { start: 0, count: 6 });
  chunks.update(eye, side(10));
  assert.deepEqual(drawRange, { start: 6, count: 6 });
  chunks.update(eye, side(10), side(0));
  assert.deepEqual(drawRange, { start: 0, count: 12 });
  assert.equal(group.geometry.index, index);
});

test('dense facade and masonry runs separate the next floor for both camera and sun', async t => {
  stubStreetCanvas(t);
  const mass = new BlockMassing(), bricks = new Parts();
  const chunks = streetChunks({ group: new Group() }, new Shadows(), [], mass);
  // Keep both floors inside the proximity limit. Fill the first run
  // of each material so the next floor starts at a range boundary.
  for (let i = 0; i < 100; i++) {
    mass.panel([i / 16, 0], [(i + 1) / 16, 0], 0, 2, TONES.plain[0], 0);
  }
  const split = mass.faces.count;
  mass.panel([0, 0], [1, 0], 5, 7, TONES.plain[0], 0);
  for (let i = 0; i < 24; i++) bricks.add(new PlaneGeometry(.2, 2), i / 5, 1, 0);
  bricks.add(new PlaneGeometry(.2, 2), 0, 6, 0);
  for (const id of chunks.chunks.keys()) {
    if (id !== 'buildings' && id !== 'downtown-masonry') chunks.chunks.delete(id);
  }
  const [{ group: blocks }, { group: walls }] = await chunks.preloadLayers([
    ['buildings'], ['downtown-masonry', bricks],
  ]);
  const floor = y => new Box3(new Vector3(-1, y, -1), new Vector3(8, y + 2, 1));
  const eye = { x: 0, z: 1 };
  const { index, drawRange } = blocks.geometry;
  const wall = walls.geometry, full = wall.index.array.slice();
  const drawn = () => wall.index.array.subarray(0, wall.drawRange.count);
  // A narrow camera cut keeps the complete brick course together.
  chunks.update(eye, new Box3(new Vector3(-1, -2, -1), new Vector3(.5, 1, 1)));
  assert.deepEqual(drawn(), full.subarray(0, 24 * 6));
  chunks.update(eye, floor(5));
  assert.deepEqual(drawRange, { start: split, count: 6 });
  assert.deepEqual(drawn(), full.subarray(24 * 6));
  chunks.update(eye, new Box3(), floor(0));
  assert.deepEqual(drawRange, { start: 0, count: split });
  assert.deepEqual(drawn(), full.subarray(0, 24 * 6));
  chunks.update(eye, floor(0), floor(5));
  assert.deepEqual(drawRange, { start: 0, count: index.count });
  assert.equal(blocks.geometry.index, index);
  assert.deepEqual(drawn(), full);
});

test('downtown block faces retain shadow casters while outlines skip hidden sites in order', async () => {
  const street = { group: new Group() }, mass = new BlockMassing(), original = new Massing();
  const chunks = streetChunks(street, new Shadows(), [], mass);
  const builders = await chunks.prefetchId('buildings');
  assert.equal(builders, await chunks.prefetchId('outlines'));
  assert.equal(street.group.children.length, 0);

  // A camera covering the two western sites should skip the middle entry.
  for (const x of [-50, 10, -110]) {
    for (const batch of [mass, original]) batch.block([[x, 0], [x + 5, 0], [x + 5, 5], [x, 5]], { top: 10, tone: TONES.plain[0] });
  }
  // Both layers consume the district's finished massing. Manifest order
  // seals the faces first, even when the caller lists the outlines first.
  await chunks.preloadIds(['outlines', 'buildings']);
  const { group: blocks } = chunks.get('buildings');
  const { group: lines } = chunks.get('outlines');
  assert.deepEqual(street.group.children, [blocks, lines]);
  assert.ok(blocks.castShadow && blocks.receiveShadow && lines.isLineSegments);
  assert.equal(lines.renderOrder, 1);
  assert.ok(lines.geometry.attributes.position.count < lines.geometry.index.count);
  assert.deepEqual(lines.geometry.toNonIndexed().attributes.position.array, original.edges().attributes.position.array);
  const source = original.geometry();
  const { index: faces, attributes } = blocks.geometry;
  assert.ok(attributes.position.count < faces.count);
  assert.equal(faces.count, source.attributes.position.count);
  for (const [name, attr] of Object.entries(source.attributes)) {
    for (let i = 0; i < faces.count; i++) {
      for (let j = 0; j < attr.itemSize; j++) {
        assert.equal(attributes[name].array[faces.getX(i) * attr.itemSize + j], attr.array[i * attr.itemSize + j], name);
      }
    }
  }
  for (const id of chunks.chunks.keys()) {
    if (id !== 'buildings' && id !== 'outlines') chunks.chunks.delete(id);
  }
  const position = { x: -50, z: 0 };
  const west = new Box3(new Vector3(-120, -3, -5), new Vector3(-40, 12, 10));
  const east = new Box3(new Vector3(5, -3, -5), new Vector3(20, 12, 10));
  const { index, drawRange } = lines.geometry;
  const drawn = () => Array.from(index.array.subarray(0, drawRange.count));
  const full = drawn(), perSite = full.length / 3;
  const site = n => full.slice(n * perSite, (n + 1) * perSite);
  chunks.update(position, west, east);
  assert.deepEqual(drawn(), [...site(0), ...site(2)]);
  chunks.update(position, east, west);
  assert.deepEqual(drawn(), site(1));
  assert.deepEqual(blocks.geometry.drawRange, { start: 0, count: faces.count });
  chunks.update(position, east);
  assert.deepEqual(blocks.geometry.drawRange, { start: faces.count / 3, count: faces.count / 3 });
  chunks.update(position);
  assert.deepEqual(drawn(), full);
});

test('Young Terrace, south walks and Boush share the street layout and clip each visible stretch', async t => {
  stubStreetCanvas(t);
  const mass = new Massing(), shadows = new Shadows(), shrubs = new Parts(), turf = new Flat(), clay = new Flat();
  const street = { group: new Group() }, chunks = streetChunks(street, shadows, [], mass);
  const layout = await chunks.prefetchId('edge-walks');
  assert.equal(await chunks.prefetchId('street-asphalt'), layout);
  const avenues = boulevards(plan, PLAZA);
  avenues.brambleton.plates = [];
  layout.southWalks(plan, avenues, mass, shrubs, shadows, clay, []);
  layout.youngWalks(plan, avenues, mass, turf, shrubs, shadows);
  layout.boushStreet(plan.roads, avenues, new Flat(), new Flat(), mass, shadows, turf);
  const layers = new Map([
    ['edge-walks', avenues.walks], ['shop-aprons', avenues.brick], ['walk-verges', avenues.grass],
    ['crossing-beds', avenues.crossingBed], ['historic-walks', clay],
  ]);
  for (const id of chunks.chunks.keys()) if (!layers.has(id)) chunks.chunks.delete(id);
  assert.equal(street.group.children.length, 0);
  for (const [id, flat] of layers) {
    const chunk = chunks.chunks.get(id);
    assert.ok(chunk.cameraOnly && chunk.compact);
    assert.equal(chunk.rangeLOD, undefined);
    await chunks.preloadId(id, flat);
  }
  const view = (x, z) => new Box3(new Vector3(x - 6, -2, z - 6), new Vector3(x + 6, 0, z + 6));
  for (const corner of [view(198, -375), view(100, -538), view(-318, 560)]) {
    checkPackedWalk(chunks, corner);
  }
  chunks.update({ x: 0, z: 0 });
  checkMappedFaces(chunks, 'shop-aprons', avenues.brick, view(198, -375), 1.92);
  chunks.update({ x: 0, z: 0 });
  checkMappedFaces(chunks, 'walk-verges', avenues.grass, view(224, -410));
  chunks.update({ x: 0, z: 0 });
  checkMappedFaces(chunks, 'crossing-beds', avenues.crossingBed, view(100, -538));
});

test('street preparation covers the entire manifest with two shared downloads', async () => {
  const street = { group: new Group() };
  const chunks = streetChunks(street, new Shadows(), [], new Massing());
  const ids = ['buildings', 'street-asphalt'];
  const sources = new Set(ids.map(id => chunks.chunks.get(id).source));
  assert.equal(sources.size, 2);
  await Promise.all(ids.map(id => chunks.prefetchId(id)));
  for (const { id, source } of chunks.chunks.values()) {
    assert.ok(sources.has(source), id);
    assert.equal(chunks.get(id), undefined);
  }
  assert.equal(street.group.children.length, 0);
});

test('lane paint stays above the boarding loop, ramp and any intervening yellow stripe', () => {
  const chunks = streetChunks({ group: new Group() });
  const divider = new Flat().ribbon([[-9, 10], [0, 10]], .1, false);
  const exposed = new Flat().ribbon([[-8, 10], [-1, 10]], .1, false);
  const ramp = new Flat().ribbon([[20, 16], [140, 16]], .1, false);
  const loop = new Flat().ribbon([[296, 115], [340, 115]], .1, false);
  const white = Flat.join(exposed, Flat.join(ramp, loop));
  const { early, late } = splitLanePaint(chunks, { yellow: divider, white });
  assert.deepEqual(early.yellow.at, divider.at);
  assert.deepEqual(early.white.at, exposed.at);
  assert.ok(late.yellow.empty);
  assert.deepEqual(late.white.at, ramp.at.concat(loop.at));

  // The long divider straddles the ramp. A white stripe can cross it
  // outside the ramp bounds, so all white stays in the upper layer.
  const crossing = new Flat().ribbon([[27, 10], [27, 22]], .1, false);
  const mixed = splitLanePaint(chunks, { yellow: Flat.join(divider, ramp), white: crossing });
  assert.deepEqual(mixed.early.yellow.at, divider.at);
  assert.ok(mixed.early.white.empty);
  assert.deepEqual(mixed.late.yellow.at, ramp.at);
  assert.deepEqual(mixed.late.white.at, crossing.at);
});

test('Boush and Charlotte draw kerbs, asphalt and lane paint in the original order', async t => {
  stubStreetCanvas(t);
  const street = { group: new Group(), _laid: 16 }, mass = new Massing(), shadows = new Shadows();
  const chunks = streetChunks(street, shadows, [], mass);
  const id = 'street-asphalt';
  const district = await chunks.prefetchId(id);
  const source = chunks.chunks.get(id).source;
  assert.ok(source);
  for (const id of ['edge-walks', 'market-court', 'downtown-paving', 'waterfront-ground', 'town-point-furniture']) {
    assert.equal(chunks.chunks.get(id).source, source);
    assert.equal(await chunks.prefetchId(id), district);
    assert.equal(chunks.get(id), undefined);
  }
  const avenues = boulevards(plan, PLAZA), kerbs = new Flat(), roads = new Flat();
  avenues.brambleton.plates = [];
  district.charlottePaving(avenues, plan.roads, kerbs, roads, mass, shadows, new Parts());
  const lengths = [kerbs.at.length, roads.at.length];
  district.boushStreet(plan.roads, avenues, kerbs, roads, mass, shadows);
  assert.equal(street.group.children.length, 0);
  const { early } = splitLanePaint(chunks, avenues);
  const { group, roadCount } = await chunks.preloadId(id, { kerbs, roadway: roads, ...early });
  assert.equal(roadCount, (kerbs.at.length + roads.at.length) / 3);
  const chunk = isolateChunk(chunks, id);
  assert.equal(street.group.children.length, 1);
  assert.equal(street.group.children[0], group);
  assert.equal(group.renderOrder, -73);
  assert.equal(group.position.y, STREET);
  assert.ok(chunk.box.containsBox(new Box3().setFromObject(group)));
  assert.equal(chunk.rangeLOD, undefined);
  const { geometry } = group;
  assert.ok(group.material.vertexColors);
  assert.ok(geometry.attributes.position.count < geometry.index.count);
  const original = geometry.index.array.slice();
  const expanded = geometry.toNonIndexed();
  let offset = 0;
  const layers = [[kerbs, kerb()], [roads, asphalt()], [early.yellow, yellow()], [early.white, paint()]];
  for (const [i, [flat, material]] of layers.entries()) {
    if (i < lengths.length) assert.ok(lengths[i] > 0 && flat.at.length > lengths[i]);
    assert.ok(!flat.empty);
    const count = flat.at.length / 3;
    for (const [name, attr] of Object.entries(flat.geometry().attributes)) {
      const start = offset * attr.itemSize;
      assert.deepEqual(expanded.attributes[name].array.subarray(start, start + attr.array.length), attr.array, name);
    }
    const rgb = new Float32Array(material.color.toArray());
    const colors = expanded.attributes.color.array.subarray(offset * 3, (offset + count) * 3);
    assert.ok(colors.every((value, j) => value === rgb[j % 3]));
    const near = new Vector3().fromBufferAttribute(expanded.attributes.position, offset);
    near.y += STREET;
    const patch = new Box3(near.clone(), near.clone()).expandByScalar(0.1);
    chunks.update(near, patch);
    assert.ok(group.visible && geometry.drawRange.count > 0 && geometry.drawRange.count < original.length);
    assert.ok(geometry.index.array.subarray(0, geometry.drawRange.count).includes(original[offset]));
    chunks.update({ x: -220, y: 250, z: 110 });
    assert.deepEqual(geometry.index.array, original);
    offset += count;
  }
  assert.equal(offset, original.length);
});

test('Granby shares its frontage download with the promenade and trims each brick apron in one draw', async t => {
  stubStreetCanvas(t);
  const street = { group: new Group(), _laid: 12 }, mass = new Massing(), shadows = new Shadows();
  const chunks = streetChunks(street, shadows, [], mass);
  const id = 'granby-promenade', fronts = 'granby-fronts';
  const district = await chunks.prefetchId(id);
  for (const key of [fronts, 'river-walk', 'quay-decks']) {
    assert.equal(chunks.chunks.get(id).source, chunks.chunks.get(key).source);
    assert.equal(await chunks.prefetchId(key), district);
    assert.equal(chunks.get(key), undefined);
  }
  const avenues = boulevards(plan, PLAZA), kerbs = new Flat(), roadway = new Flat();
  district.granbyStreet(plan, avenues, kerbs, roadway, mass, {
    turf: new Flat(), shrubs: new Parts(), shadows, street: STREET, tables: new Flat(),
  });
  const initial = avenues.promenade.at.length;
  district.hotelWalk(mass, avenues, kerbs, roadway);
  district.watersideDrive(avenues, mass, kerbs, roadway);
  district.libraryWalk(plan, avenues, mass, kerbs, roadway);
  district.financialWalk(plan, avenues, mass, kerbs, roadway);
  assert.ok(avenues.promenade.at.length > initial);
  const { group } = await chunks.preloadId(id, avenues.promenade);
  assert.equal(await chunks.prefetchId(fronts), district);
  assert.equal(chunks.get(fronts), undefined);
  const { box, rangeLOD } = isolateChunk(chunks, id);
  assert.equal(rangeLOD, undefined);
  assert.ok(box.containsBox(new Box3().setFromObject(group)));
  assert.equal(street._laid, 13);
  const row = new Box3(new Vector3(-188, -2, 272), new Vector3(-110, 0, 425));
  const drive = new Box3(new Vector3(-120, -2, 833), new Vector3(123, 0, 965));
  const gap = new Box3(new Vector3(50, -2, 130), new Vector3(100, 0, 320));
  const { index, drawRange } = group.geometry;
  const position = { x: -160, z: 116 };
  chunks.update(position, gap, drive);
  assert.equal(group.visible, false);
  chunks.update(position, row, drive);
  assert.ok(group.visible && drawRange.count > 0 && drawRange.count < index.count);
  assert.equal(group.renderOrder, -77);
  for (const [x, z] of [[-160, 116], [-118, 749]]) {
    const view = new Box3(new Vector3(x - 4, -2, z - 4), new Vector3(x + 4, 0, z + 4));
    chunks.update(position);
    checkMappedFaces(chunks, id, avenues.promenade, view, PROMENADE_TILE);
    assert.equal(group.geometry.index, index);
  }
  chunks.update({ x: 0, z: 900 }, drive);
  assert.ok(group.visible && group.geometry.drawRange.count > 0);
});

test('Granby and Charlotte share ordered brick faces with Saint Pauls and east-edge blocks', async t => {
  stubStreetCanvas(t);
  const mass = new Massing(), chunks = streetChunks({ group: new Group() }, new Shadows(), [], mass);
  const { Granby, granbyCorners } = await chunks.prefetchId('granby-fronts');
  const { eastEdge } = await chunks.prefetchId('street-asphalt');
  const { addDowntown } = await chunks.prefetchId('buildings');
  const bricks = new Parts(), shops = new Granby(mass, bricks);
  const surfaces = { glass: new Massing(), decks: new Parts(), shingles: new Parts(), formwork: shops.formwork };
  assert.ok(granbyCorners(shops, building(408624610), surfaces.glass, surfaces.decks));
  const corner = bricks.list.length;
  assert.ok(addDowntown(mass, building(407402136), bricks, surfaces));
  const court = bricks.list.length;
  assert.ok(eastEdge(shops, surfaces, building(1390753081)));
  assert.ok(corner > 0 && court > corner && bricks.list.length > court);
  await chunks.preloadLayers([['downtown-masonry', bricks], ['granby-fronts', shops]]);
  const { group: walls } = chunks.get('downtown-masonry');
  const { group, glass } = chunks.get('granby-fronts');
  assert.equal(glass, group.getObjectByName('Display windows'));
  assert.ok(chunks.chunks.get('downtown-masonry').box.containsBox(new Box3().setFromObject(walls)));
  const batches = [bricks, shops.formwork, shops.glass, shops.stone, shops.lamps];
  const meshes = [walls, ...group.children];
  assert.equal(meshes.length, batches.length);
  for (const [i, mesh] of meshes.entries()) {
    const source = batches[i].mesh(mesh.material).geometry;
    assert.ok(mesh.geometry.index.count > mesh.geometry.attributes.position.count, mesh.name);
    const expanded = mesh.geometry.toNonIndexed();
    for (const [name, attr] of Object.entries(source.attributes)) {
      assert.deepEqual(expanded.attributes[name].array, attr.array, mesh.name + ' ' + name);
    }
  }
});

test('Granby and Brambleton collect frontage panels before installation and trim by site', async t => {
  stubStreetCanvas(t);
  const mass = new Massing(), shadows = new Shadows();
  const street = { group: new Group() };
  const chunks = streetChunks(street, shadows, [], mass);
  const shops = 'granby-fronts', avenue = 'brambleton-fronts';
  const { Granby } = await chunks.prefetchId(shops);
  const { Brambleton, brambletonGround } = await chunks.prefetchId(avenue);
  const avenues = boulevards(plan, PLAZA);
  const trees = avenues.trees.length;
  brambletonGround(plan, avenues, shadows);
  assert.ok(avenues.trees.length > trees);
  assert.equal(street.group.children.length, 0);

  const bricks = new Parts(), granby = new Granby(mass, bricks);
  const brambleton = new Brambleton(mass, new Parts());
  for (const parts of [granby.brick, granby.formwork, granby.glass, granby.stone, granby.lamps]) {
    for (const z of [180, 183, 187, 300]) parts.add(new PlaneGeometry(2, 2), -170, 3, z);
  }
  for (const parts of [brambleton.brickwork, brambleton.shingles]) {
    for (const x of [-225, -217]) parts.add(new PlaneGeometry(2, 2), x, 4, -150);
  }
  const { group: walls } = await chunks.preloadId('downtown-masonry', bricks);
  const { group, glass } = await chunks.preloadId(shops, granby);
  assert.equal(glass, group.getObjectByName('Display windows'));
  assert.equal(chunks.get(avenue), undefined);
  const { group: fronts } = await chunks.preloadId(avenue, brambleton);
  for (const key of chunks.chunks.keys()) {
    if (key !== shops && key !== avenue && key !== 'downtown-masonry') chunks.chunks.delete(key);
  }
  const position = { x: -170, z: 180 };
  const view = new Box3(new Vector3(-172, -2, 178), new Vector3(-168, 6, 182));
  const shadow = new Box3(new Vector3(-227, -2, -152), new Vector3(-223, 6, -148));
  chunks.update(position, view);
  assert.ok(fronts.children.every(mesh => !mesh.visible));
  assert.equal(glass.geometry.drawRange.count, 6);
  assert.ok(!group.children.some(mesh => mesh.material === walls.material));
  assert.equal(walls.geometry.drawRange.count, 12);
  // The castings three metres apart can leave independently.
  const panels = group.getObjectByName('Granby cast panels').geometry;
  const panelIndices = panels.index.array.slice();
  assert.equal(panels.drawRange.count, 6);
  chunks.update(position, view.clone().translate(new Vector3(0, 0, 3)));
  assert.equal(panels.drawRange.count, 6);
  assert.deepEqual(panels.index.array.subarray(0, 6), panelIndices.subarray(6, 12));
  // The first two bays share a masonry run. A third seven metres
  // away leaves the draw, but its shadow can bring it back.
  const third = view.clone().translate(new Vector3(0, 0, 7));
  chunks.update(position, view, third);
  assert.equal(walls.geometry.drawRange.count, 18);
  chunks.update(position, third);
  assert.equal(walls.geometry.drawRange.count, 6);
  chunks.update(position, view, shadow);
  assert.ok(fronts.visible && fronts.children.every(mesh => mesh.visible));
  for (const mesh of fronts.children) {
    assert.equal(mesh.geometry.drawRange.count, 6);
    assert.ok(mesh.geometry.index.count > mesh.geometry.attributes.position.count);
  }
});

test('downtown landmarks share one download and keep separate glazing and granite draws', async t => {
  stubStreetCanvas(t);
  const chunks = streetChunks({ group: new Group() }, new Shadows(), [], new Massing());
  const glass = 'andrews-glazing', stone = 'epworth-stone';
  const loader = chunks.chunks.get('pavilion').load;
  for (const id of [glass, stone]) assert.equal(chunks.chunks.get(id).load, loader);
  const { buildAndrews } = await chunks.prefetchId(glass);
  const surfaces = () => ({ streetBrick: new Parts(), towerPanes: new Massing(), roofDecks: new Parts() });
  const school = await chunks.preloadId(glass, surfaces());
  assert.equal(chunks.get(stone), undefined);
  const church = await chunks.preloadId(stone);
  assert.ok(await chunks.preloadId(glass) === school);
  assert.ok(await chunks.preloadId(stone) === church);
  for (const id of chunks.chunks.keys()) {
    if (id !== glass && id !== stone) chunks.chunks.delete(id);
  }
  for (const id of [glass, stone]) {
    assert.ok(chunks.chunks.get(id).box.containsBox(new Box3().setFromObject(chunks.get(id).group)));
  }

  // Keep the entrance steps and the passage between the church piers.
  assert.equal(school.groundAt(-182, 395), -1.2);
  const blocked = (x, z) => church.colliders.some(c =>
    x >= c.minX && x <= c.maxX && z >= c.minZ && z <= c.maxZ);
  assert.equal(blocked(-289, 258), true);
  assert.equal(blocked(-287, 258), false);

  // Compare every packed corner with the builder, including the graduated UVs.
  const source = buildAndrews(new Massing(), building(ANDREWS), new Shadows(), surfaces()).group.geometry;
  const { geometry } = school.group;
  assert.equal(chunks.chunks.get(glass).rangeLOD, undefined);
  assert.equal(geometry.attributes.position.count * 6, source.attributes.position.count * 4);
  const expanded = geometry.toNonIndexed();
  for (const [name, attr] of Object.entries(source.attributes)) {
    assert.deepEqual(expanded.attributes[name].array, attr.array, name);
  }

  // At the corner the first and last panes can be visible together.
  // Compare the packed draw to a direct per-pane test in source order.
  const corner = new Box3(new Vector3(-189, -2, 388), new Vector3(-179, 10, 398));
  const tower = chunks.chunks.get(stone).box;
  const position = { x: -182, z: 395 };
  const full = geometry.index.array.slice();
  const xyz = source.attributes.position.array, expected = [];
  for (let i = 0; i < xyz.length; i += 18) {
    const box = new Box3().setFromArray(xyz.subarray(i, i + 18)).translate(school.group.position);
    if (corner.intersectsBox(box)) expected.push(...full.subarray(i / 3, i / 3 + 6));
  }
  assert.ok(new Set(expected).size < Math.max(...expected) - Math.min(...expected) + 1);
  const drawn = () => Array.from(geometry.index.array.subarray(0, geometry.drawRange.count));
  chunks.update(position, corner, tower);
  assert.ok(church.group.visible && school.group.visible);
  assert.deepEqual(drawn(), expected);
  chunks.update(position, tower, corner);
  assert.equal(school.group.visible, false);
  chunks.update(position, corner);
  assert.equal(church.group.visible, false);
  assert.equal(school.group.visible, true);

  // Crossing the old distance band must not rewrite an unchanged draw.
  const version = geometry.index.version;
  for (const y of [20, 10, 0]) {
    chunks.update({ ...position, y }, corner);
    assert.deepEqual(drawn(), expected);
    assert.equal(geometry.index.version, version);
  }
  chunks.update(position);
  assert.deepEqual(geometry.index.array, full);
});

test('scored walks cull the next bay and keep shared corners through both former distance thresholds', async t => {
  stubStreetCanvas(t);
  for (const [id, x, z, gap] of [
    ['downtown-paving', 0, 0, 8],
    ['garden-walks', -250, 990, 3.75],
    ['freemason-trim', -428, 164, 3],
  ]) {
    const chunks = streetChunks({ group: new Group() }, new Shadows());
    isolateChunk(chunks, id);
    const slabs = new Flat();
    for (const a of [x, x + gap]) {
      slabs.shape([[a, z], [a + 0.5, z], [a + 0.5, z + 0.5], [a, z + 0.5]]);
    }
    const { group } = await chunks.preloadId(id, slabs);
    const { index, drawRange } = group.geometry;
    const view = new Box3(new Vector3(x, -2, z), new Vector3(x + 1, 0, z + 1));
    const at = height => {
      chunks.update({ x, y: group.position.y + height, z }, view);
      assert.equal(drawRange.count, 6, id);
      return index.array.slice(0, drawRange.count);
    };
    const near = at(0);
    assert.equal(new Set(near).size, 4);
    const version = index.version;
    for (const height of [7.9, 8.1, 4.1, 3.9, 0]) {
      assert.deepEqual(at(height), near, id);
      assert.equal(index.version, version, id);
    }
  }
});

// A scored slab has hard edges and painted seams. The original attribute
// buffers stay in place, so compare every shared corner with its source.
function checkScoredWalk(chunks, id, view, ranges) {
  chunks.update({ x: 0, z: 0 });
  assert.equal(chunks.chunks.get(id).rangeLOD, undefined);
  const { group } = chunks.get(id);
  const { attributes, index, drawRange } = group.geometry;
  const full = index.array.slice();
  assert.equal(full.length, attributes.position.count);
  assert.ok(full.some((corner, i) => corner !== i));
  for (const [name, { array, itemSize }] of Object.entries(attributes)) {
    for (let i = 0; i < full.length; i++) {
      if (full[i] === i) continue;
      for (let j = 0; j < itemSize; j++) {
        // Face normals can contain either sign of zero.
        assert.ok(array[full[i] * itemSize + j] === array[i * itemSize + j], name);
      }
    }
  }

  // Recover the original cuts before any reuse, including connected
  // gutters where adjacent triangles have different shading.
  const expected = [], xyz = attributes.position.array;
  let offset = 0;
  for (const count of ranges({ geometry: { attributes } })) {
    const end = offset + count * 3;
    const box = new Box3().setFromArray(xyz.subarray(offset * 3, end * 3)).translate(group.position);
    if (view.intersectsBox(box)) expected.push(...full.subarray(offset, end));
    offset = end;
  }
  assert.equal(offset, full.length);
  assert.ok(expected.length && expected.length < full.length);
  const { x, z } = view.getCenter(new Vector3());
  chunks.update({ x, z }, view);
  const version = index.version;
  for (const y of [0, 6, 10, 100, 7, 5, 1]) {
    chunks.update({ x, y: group.position.y + y, z }, view);
    assert.ok(group.visible && drawRange.count === expected.length);
    assert.deepEqual([...index.array.subarray(0, drawRange.count)], expected);
    assert.equal(index.version, version);
  }
}

test('venue surfaces pack disjoint camera and shadow cuts in one ordered draw', async t => {
  stubStreetCanvas(t);
  const chunks = streetChunks({ group: new Group(), colliders: [] }, new Shadows(), [], new Massing());
  const surfaces = new Map([
    ['arena', 'Scope shell'],
    ['hall', 'Chrysler Hall piers and beams'],
    ['town-point-stage', 'Canopy masts, cables and rigging'],
    ['pavilion', 'Perry Pavilion canopy'],
    ['epworth-stone', 'Epworth granite'],
  ]);
  for (const key of chunks.chunks.keys()) if (!surfaces.has(key)) chunks.chunks.delete(key);
  await chunks.preloadIds([...surfaces.keys()]);

  const arena = chunks.get('arena').group;
  const trim = arena.getObjectByName('Gallery and door hoods');
  assert.equal(arena.children.filter(mesh => mesh.material === trim.material).length, 1);
  const bounds = new Box3().setFromObject(trim);
  assert.ok(bounds.min.y < 1 && bounds.max.y > 25); // From the doors to the lantern.
  const decks = arena.getObjectByName('Concourse frames and stairs');
  const soffit = arena.getObjectByName('Bearing pads and soffit');
  assert.ok(decks && soffit && decks !== soffit && decks.material === soffit.material);

  // The overlapping granite draws still need independent depth sorting.
  const hall = chunks.get('hall').group;
  assert.ok(chunks.chunks.get('hall').box.containsBox(new Box3().setFromObject(hall, true)));
  const hoods = hall.getObjectByName('Gallery and door hoods');
  const courses = hall.getObjectByName('Recessed courses');
  assert.ok(hoods && courses && hoods !== courses && hoods.material === courses.material);
  for (const [id, name] of [...surfaces, ['arena', trim.name], ['hall', 'Fascia and gallery beams'],
    ['hall', 'Chrysler roof decks'], ['hall', 'Roof coping'], ['hall', 'Pool and Charlotte foyer steps'],
    ['pavilion', 'Perry Pavilion trusses']]) {
    const mesh = chunks.get(id).group.getObjectByName(name);
    const { attributes, index, drawRange } = mesh.geometry;
    assert.ok(index && index.count > attributes.position.count, id);
    // Both adjacent meridians must reuse the dome's profile vertices.
    if (name === 'Scope shell') assert.ok(index.count > 5 * attributes.position.count);
    // The rigging is in local coordinates. Cut at the first corner in world space.
    const original = index.array.slice();
    const point = mesh.localToWorld(new Vector3().fromBufferAttribute(attributes.position, index.getX(0)));
    const end = mesh.localToWorld(new Vector3().fromBufferAttribute(attributes.position, index.getX(index.count - 1)));
    const view = new Box3(point.clone(), point.clone()).expandByScalar(0.05);
    const light = new Box3(end.clone(), end.clone()).expandByScalar(0.05);
    chunks.update(point, view);
    const count = drawRange.count;
    assert.ok(mesh.visible && drawRange.start === 0 && count > 0 && count < index.count, id);
    chunks.update(point, new Box3(), view);
    assert.ok(mesh.visible && drawRange.start === 0 && drawRange.count === count, id);
    chunks.update(point, view, light);
    assert.ok(drawRange.count >= count && drawRange.count < index.count, id);
    assert.deepEqual(index.array.subarray(0, 3), original.subarray(0, 3));
    assert.deepEqual(index.array.subarray(drawRange.count - 3, drawRange.count), original.subarray(-3));
    const version = index.version;
    chunks.update(point, light, view);
    assert.equal(index.version, version);
    chunks.update(point, chunks.chunks.get(id).box);
    assert.ok(mesh.visible && drawRange.start === 0 && drawRange.count === index.count, id);
    assert.deepEqual(index.array, original);
  }
});

test('arena glazing clips one curved row or one flat pane and restores reflection order', async t => {
  stubStreetCanvas(t);
  const chunks = streetChunks({ group: new Group() }, new Shadows(), []);
  const arena = isolateChunk(chunks, 'arena');
  const { group } = await chunks.preloadId('arena');
  for (const [name, quads] of [['Foyer glazing', 3], ['Recessed lobby glazing', 1], ['Arena vestibule glass', 1]]) {
    const mesh = group.getObjectByName(name);
    assert.ok(mesh.material.transparent && !mesh.castShadow, name);
    const { attributes, index, drawRange } = mesh.geometry;
    const original = index.array.slice();
    const count = quads * 6;
    assert.equal(original.length % count, 0);
    // Look through the middle of a strip, away from the shared rail.
    // Jump from the far end back to the first strip to exercise compaction.
    for (const start of [original.length - count, count, 0]) {
      const strip = original.subarray(start, start + count);
      const box = new Box3();
      for (const i of strip) box.expandByPoint(mesh.localToWorld(new Vector3().fromBufferAttribute(attributes.position, i)));
      const point = box.getCenter(new Vector3());
      const view = new Box3(point.clone(), point.clone()).expandByScalar(.005);
      chunks.update(point, view);
      assert.ok(mesh.visible && drawRange.start === 0 && drawRange.count === count, name);
      assert.deepEqual(index.array.subarray(0, count), strip);
    }
    chunks.update(mesh.position, arena.box);
    assert.equal(drawRange.count, original.length);
    assert.deepEqual(index.array, original);
  }
});

test('hall drapes and lining reuse exact corners across camera and shadow reversals', async t => {
  stubStreetCanvas(t);
  const chunks = streetChunks({ group: new Group() }, new Shadows(), []);
  const hall = isolateChunk(chunks, 'hall');
  assert.equal(hall.rangeLOD, undefined);
  const names = ['Pool entrance stair drapes', 'Auditorium lining'];
  const measure = hall.rangeSize;
  const limits = new Map([['Chrysler roof decks', 48], ['Roof coping', 48], ['Pool and Charlotte foyer steps', 24]]);
  hall.rangeSize = mesh => {
    const size = measure(mesh);
    if (limits.has(mesh.name)) assert.ok(size.every(n => n <= limits.get(mesh.name)), mesh.name);
    if (mesh.name === 'Chrysler Hall arcade paving') assert.equal(size, 24);
    if (names.includes(mesh.name)) {
      // Retain at least as much reuse as the old wide search on every cut.
      const { index, attributes } = mesh.geometry;
      assert.ok(index.count > attributes.position.count, mesh.name);
      const match = rangeMatcher(mesh.geometry.toNonIndexed(), Uint32Array);
      for (let i = 0; i < index.count; i += size * 3) {
        const length = Math.min(size * 3, index.count - i);
        const far = match(i, length, 2);
        if (far) assert.ok(new Set(index.array.subarray(i, i + length)).size <= new Set(far).size);
      }
    }
    return size;
  };
  const { group } = await chunks.preloadId('hall');
  const paving = group.getObjectByName('Chrysler Hall arcade paving');
  const corner = paving.localToWorld(new Vector3().fromBufferAttribute(
    paving.geometry.attributes.position, paving.geometry.index.getX(0)));
  const patch = new Box3(corner.clone(), corner.clone()).expandByScalar(.05);
  const originals = names.map(name => group.getObjectByName(name).geometry.index.array.slice());
  // An arcade corner used to pull in at least one full 192-triangle run.
  for (const [camera, sun] of [[patch, new Box3()], [new Box3(), patch]]) {
    chunks.update(corner, camera, sun);
    assert.ok(paving.visible && paving.geometry.drawRange.count > 0 && paving.geometry.drawRange.count < 192 * 3);
  }
  for (const [i, name] of names.entries()) {
    const mesh = group.getObjectByName(name);
    const { attributes, index, drawRange } = mesh.geometry;
    const view = new Box3().setFromObject(mesh);
    const point = mesh.localToWorld(new Vector3().fromBufferAttribute(attributes.position, originals[i][0]));
    const above = point.clone().setY(view.max.y + 30);
    chunks.update(above, view);
    assert.equal(drawRange.count, index.count, name);
    assert.ok(new Set(index.array).size < index.count, name);
    assert.deepEqual(index.array, originals[i], name);

    const cut = new Box3(point.clone(), point.clone()).expandByScalar(.05);
    chunks.update(point, cut);
    assert.ok(drawRange.count > 0 && drawRange.count < index.count, name);
    const near = index.array.slice(0, drawRange.count);
    // Keep one ordered index when the distance reverses and the sun takes over.
    const version = index.version;
    for (const y of [10, 13, 30, 8, 5, 3, 0]) {
      const eye = point.clone().setY(point.y + y);
      if (y > 10) chunks.update(eye, new Box3(), cut);
      else chunks.update(eye, cut);
      assert.ok(mesh.visible);
      assert.deepEqual(index.array.subarray(0, drawRange.count), near, name);
      assert.equal(index.version, version, name);
    }
  }
});

test('Scope stages the podium and paving in order while all stair heights survive camera cuts', async t => {
  stubStreetCanvas(t);
  const street = { group: new Group(), _laid: 44 };
  const chunks = streetChunks(street, new Shadows(), []);
  const source = chunks.chunks.get('arena').source;
  assert.ok(source);
  for (const id of ['hall', 'plaza-podium', 'plaza-gardens']) {
    assert.equal(chunks.chunks.get(id).source, source);
  }
  const arena = await chunks.preloadId('arena');
  assert.equal(chunks.get('hall'), undefined);
  const hall = await chunks.preloadId('hall');
  // Inspect the arguments the deferred rooms receive without building either room.
  const { interiors } = await import('../src/cities/norfolk/interiors/index.js');
  const roomInput = kind => interiors.find(room => room.kind === kind);
  const box = roomInput('foyer').build({ buildHallLobby: footprint => footprint });
  const drum = roomInput('concourse').build({ buildArenaConcourse: footprint => footprint });
  assert.equal(box, building(CHRYSLER_HALL).box);
  assert.equal(hall.box, box);
  const { circle } = await import('../src/cities/norfolk/interiors/arenaEntrances.js');
  assert.deepEqual(drum, circle(building(SCOPE_ARENA).ring));
  assert.deepEqual(drum, { ...arena.centre, r: arena.radius });
  assert.equal(chunks.get('plaza-podium'), undefined);
  const podium = await chunks.preloadId('plaza-podium', hall.box);
  const bounds = chunks.chunks.get('plaza-podium').box;
  assert.ok(bounds.containsBox(new Box3().setFromObject(podium.group)));
  assert.ok(podium.flights.length && podium.colliders.length);
  const rails = podium.group.getObjectByName('Podium handrails').geometry;
  assert.ok(rails.index.count > rails.attributes.position.count);
  const walls = structuredClone(podium.colliders);
  async function install(id, flat, order, y = 0) {
    const chunk = chunks.chunks.get(id);
    assert.equal(chunk.source, source);
    const { group } = await chunks.preloadId(id, flat);
    assert.ok(chunk.box.containsBox(new Box3().setFromObject(group)), id);
    assert.equal(group.renderOrder, order);
    assert.equal(group.position.y, y);
    if (flat) assert.equal(group.geometry.index.count, flat.at.length / 3);
    assert.ok(chunk.compact && chunk.cameraOnly);
    assert.equal(chunk.rangeLOD, undefined);
    assert.ok(group.geometry.index.count > group.geometry.attributes.position.count, id);
    return group;
  }
  await install('plaza-paving', undefined, -45);
  const paving = new Flat().shape(PLAZA.ring, PLAZA.holes);
  const { gardens } = await chunks.preloadId('plaza-gardens', arena);
  await install('plaza-lawns', gardens.lawns, -44, STREET);
  await install('plaza-bands', gardens.bands, -43);
  const apron = await install('pool-apron', gardens.paving.brick, -42);
  const { slabs, seams } = gardens.paving;
  const stone = await install('plaza-stone', Flat.join(slabs, arena.apron), -41);
  const inlays = await install('plaza-joints', Flat.join(seams, arena.joints), -40);
  for (const [mesh, garden, entry] of [[stone, slabs, arena.apron], [inlays, seams, arena.joints]]) {
    const expanded = mesh.geometry.toNonIndexed();
    const expected = Flat.join(garden, entry).geometry();
    for (const [name, attr] of Object.entries(expected.attributes)) {
      assert.deepEqual(expanded.attributes[name].array, attr.array, name);
    }
  }
  for (const [id, chunk] of chunks.chunks) if (!chunk.result) chunks.chunks.delete(id);

  const view = new Box3(new Vector3(-73, -2, -19), new Vector3(-63, 1, -9));
  checkMappedFaces(chunks, 'plaza-paving', paving, view, PAVER * 16);
  chunks.update({ x: 0, z: 0 });

  // Disjoint camera and shadow patches should skip the middle in one
  // draw, reuse the same union on reversal and restore every face on reset.
  for (const mesh of [
    podium.group.getObjectByName('Podium planting borders'),
    podium.group.getObjectByName('Exhibition concrete shells'),
    gardens.group.getObjectByName('Fluted planters'),
    gardens.group.getObjectByName('Seat wall planting'),
  ]) {
    const { index, attributes, groups, drawRange } = mesh.geometry;
    assert.equal(index.usage, DynamicDrawUsage, mesh.name);
    const patch = i => {
      const p = mesh.localToWorld(new Vector3().fromBufferAttribute(attributes.position, index.getX(i)));
      return new Box3(p.clone(), p.clone()).expandByScalar(0.04);
    };
    const original = index.array.slice();
    const first = patch(0), last = patch(index.count - 1);
    chunks.update({ x: -70, z: 48 }, first, last);
    assert.deepEqual(groups, []);
    assert.equal(drawRange.start, 0);
    assert.ok(drawRange.count > 6 && drawRange.count < index.count, mesh.name);
    assert.deepEqual(index.array.subarray(0, 3), original.subarray(0, 3));
    assert.deepEqual(index.array.subarray(drawRange.count - 3, drawRange.count), original.subarray(-3));
    const version = index.version;
    chunks.update({ x: -70, z: 48 }, last, first);
    assert.equal(index.version, version);
    chunks.update({ x: -70, z: 48 });
    assert.deepEqual(index.array, original);
  }

  const away = view.clone().translate(new Vector3(300, 0, 0));
  chunks.update({ x: 232, z: -14 }, away, view);
  assert.ok(!inlays.visible && podium.group.visible);
  chunks.update({ x: 232, z: -14 }, away);
  assert.ok(!podium.group.visible);
  assert.deepEqual(podium.colliders, walls);
  for (const flight of podium.flights) {
    for (const { start, end, y } of flight.steps) {
      assert.ok(podium.groundAt(...flight.at((start + end) / 2)) === y);
    }
  }

  // The compact joint draw keeps the same corners at every distance.
  chunks.update({ x: -68, z: -14 }, view);
  const { index, drawRange } = inlays.geometry;
  assert.ok(inlays.visible && drawRange.count > 0 && drawRange.count < index.count);
  const close = index.array.slice(0, drawRange.count);
  chunks.update({ x: -68, y: 160, z: -14 }, view);
  assert.deepEqual(index.array.subarray(0, drawRange.count), close);

  // Restore the original order before comparing every corner of the pool apron.
  chunks.update({ x: 0, z: 0 });
  const pool = new Box3(new Vector3(24, -1, 63), new Vector3(32, 1, 71));
  const sizes = meshTriangleRanges(2, 24, { splitDisconnected: true })(apron);
  assert.ok(sizes.some(count => count > 1));
  checkMappedFaces(chunks, 'pool-apron', gardens.paving.brick, pool, PAVER * 16, sizes);
  for (const [id, layer, tile] of [['plaza-bands', gardens.bands, 1], ['plaza-lawns', gardens.lawns, 8]]) {
    chunks.update({ x: 0, z: 0 });
    const [x, , z] = layer.at;
    const patch = new Box3(new Vector3(x - 0.1, -2, z - 0.1), new Vector3(x + 0.1, 1, z + 0.1));
    checkMappedFaces(chunks, id, layer, patch, tile);
  }
});

test('Scope gardens share the arena download and preserve animated bounds and packed seats', async t => {
  stubStreetCanvas(t);
  const benches = [], chunks = streetChunks({ group: new Group() }, new Shadows(), benches);
  const id = 'plaza-gardens';
  assert.equal(chunks.chunks.get(id).load, chunks.chunks.get('arena').load);
  const arena = await chunks.preloadId('arena');
  assert.equal(chunks.get(id), undefined);
  const result = await chunks.preloadId(id, arena);
  const { group, gardens } = result;
  assert.ok(group === gardens.group);
  const walls = group.getObjectByName('Basin and seat walls');
  assert.deepEqual(group.children.filter(m => m.material === walls.material), [walls]);
  assert.equal(walls.geometry.index.usage, DynamicDrawUsage);
  assert.equal(group.getObjectByName('Plaza flags').geometry.index.usage, StaticDrawUsage);
  assert.equal(gardens.surface.geometry.index.usage, DynamicDrawUsage);
  for (const name of ['Plaza hedges', 'Podium globes', 'Seat wall facing', 'Plaza bronze fittings']) {
    const { index, attributes } = group.getObjectByName(name).geometry;
    assert.equal(index.usage, DynamicDrawUsage, name);
    assert.ok(index.count > attributes.position.count, name);
    if (attributes.position.count <= 65535) assert.ok(index.array instanceof Uint16Array, name);
  }
  assert.ok(await chunks.preloadId(id) === result);
  assert.equal(benches.length, 18);
  const { box, separate, instanceLOD } = isolateChunk(chunks, id);
  assert.ok(box.containsBox(new Box3().setFromObject(group).expandByScalar(2)));
  assert.equal(separate, true);

  assert.equal(instanceLOD, undefined);
  for (const name of ['Garden seat slats', 'Seat straps', 'Flush seat pins', 'Seat wall armrests', 'Armrest fittings']) {
    checkPackedGeometry(group.getObjectByName(name));
  }
  const slats = group.getObjectByName('Garden seat slats');
  const packed = slats.geometry;
  const view = new Box3().setFromObject(slats);
  for (const offset of [0, 14, 22, 11, 3]) {
    chunks.update({ x: view.max.x + offset, z: 90 }, view);
    assert.equal(slats.geometry, packed);
  }
  // Look through a narrow slice across opposite sides of the pool.
  // Preserve every surviving range in order, even on the translucent fans.
  const { x, z } = gardens.surface.position;
  const slice = new Box3(new Vector3(x - 3, -1, z - 28), new Vector3(x + 3, 6, z + 28));
  const uv = gardens.surface.geometry.attributes.uv;
  const before = uv.version;
  chunks.update({ x, z });
  // Shift the slice across the stepped beds. Reconstruct the cuts from
  // expanded positions so the same check covers indexed and flat walls.
  const terrace = slice.clone().translate(new Vector3(-45, 0, 0));
  const bed = meshTriangleRanges(2, 144), stone = meshTriangleRanges(4, 72);
  for (const [name, rule, patch = slice] of [
    ['Reflecting pool', 26], ['Pool terrace brickwork', 2], ['Fountain jets', 48], ['White water', 2],
    ['Fluted planters', bed, terrace], ['Seat wall planting', bed, terrace], ['Plaza hedges', bed, terrace],
    ['Terrace coping and treads', stone, terrace], ['Basin and seat walls', stone, terrace],
  ]) {
    const mesh = group.getObjectByName(name);
    const { index, attributes, drawRange } = mesh.geometry;
    assert.equal(index.usage, DynamicDrawUsage, name);
    const original = index.array.slice(), expected = [];
    const geometry = mesh.geometry.toNonIndexed();
    const xyz = geometry.attributes.position.array;
    const sizes = typeof rule === 'number' ? Array(original.length / (rule * 3)).fill(rule) : rule({ geometry });
    let i = 0;
    for (const count of sizes) {
      const bounds = new Box3().setFromArray(xyz.subarray(i * 3, i * 3 + count * 9));
      if (patch.intersectsBox(bounds.applyMatrix4(mesh.matrixWorld))) {
        expected.push(...original.subarray(i, i + count * 3));
      }
      i += count * 3;
    }
    assert.equal(i, original.length, name);
    if (name === 'Fountain jets') assert.ok(attributes.position.count < index.count / 4);
    assert.ok(expected.length && expected.length < index.count, name);
    chunks.update({ x, z }, patch);
    assert.ok(mesh.visible, name);
    assert.deepEqual([...index.array.subarray(0, drawRange.count)], expected, name);
    chunks.update({ x, z });
    assert.deepEqual(index.array, original, name);
  }
  const ripples = group.getObjectByName('Expanding ripples');
  const spray = group.getObjectByName('Fountain spray');
  gardens.update(2.1);
  assert.ok(gardens.surface.geometry.attributes.uv === uv && uv.version > before);
  chunks.update(gardens.surface.position, new Box3().setFromObject(gardens.surface).expandByScalar(3));
  assert.ok(ripples.visible && spray.visible);
  chunks.update({ x: 40, z: 90 }, new Box3(new Vector3(36, 0, 88), new Vector3(45, 1, 94)));
  assert.ok(!ripples.visible && !spray.visible);
});

test('indexed bench profiles preserve cap winding, hard edges and grain coordinates', () => {
  const outline = new Shape();
  outline.moveTo(-0.2, 0);
  outline.lineTo(-0.2, 0.1);
  outline.quadraticCurveTo(0, 0.2, 0.2, 0.1);
  outline.lineTo(0.2, 0);
  outline.closePath();
  const original = new ExtrudeGeometry(outline, { depth: 0.08, bevelEnabled: false, curveSegments: 8 })
    .translate(0, 0, -0.04).rotateY(-Math.PI / 2);
  const packed = indexedSection(outline, 0.08, 8);
  assert.ok(packed.attributes.position.count < original.attributes.position.count);
  const expanded = packed.toNonIndexed();
  for (const [name, attr] of Object.entries(original.attributes)) {
    assert.deepEqual(expanded.attributes[name].array, attr.array, name);
  }
});

test('MacArthur Green builds each bench bay once and packs timber, frames and brass at every distance', async t => {
  stubStreetCanvas(t);
  const id = 'benches-green';
  const chunks = streetChunks({ group: new Group() }, new Shadows());
  const avenues = { brick: new Flat(), walks: new Flat() };
  const paving = new GreenPaving();
  const bays = t.mock.method(paving, 'seatBay');
  const result = await chunks.preloadId(id, { avenues, paving });
  assert.equal(await chunks.preloadId(id), result);
  assert.equal(chunks.get('benches-saint-pauls'), undefined);
  assert.ok(result.colliders.length > 0);
  const { box, instanceLOD, perPass, separate } = isolateChunk(chunks, id);
  assert.equal(perPass, true);
  assert.equal(instanceLOD, undefined);
  assert.equal(separate, true);
  const slats = result.group.getObjectByName('Oiled timber slats');
  assert.equal(slats.count, 14);
  assert.equal(bays.mock.callCount(), slats.count);
  assert.ok(slats.geometry.index.count > slats.geometry.attributes.position.count);
  for (const mesh of result.group.children) {
    mesh.computeBoundingBox();
    assert.ok(box.containsBox(mesh.boundingBox), mesh.name);
    checkPackedGeometry(mesh);
  }
  const brass = result.group.getObjectByName('Brass fittings');
  const packed = brass.geometry;
  const site = new Matrix4();
  brass.getMatrixAt(0, site);
  const centre = new Vector3().setFromMatrixPosition(site);
  const view = new Box3().setFromCenterAndSize(centre, new Vector3(4, 4, 4));
  // Keep one bay in view as the camera crosses the former distance bands.
  for (const height of [0, 14, 22, 11, 3]) {
    chunks.update({ x: centre.x, y: centre.y + height, z: centre.z }, view);
    assert.equal(brass.count, 1);
    assert.equal(brass.geometry, packed);
  }
});

test('Saint Pauls bench bays build once with the paving and keep a single index across camera reversals', async t => {
  stubStreetCanvas(t);
  const id = 'benches-saint-pauls';
  const chunks = streetChunks({ group: new Group() }, new Shadows());
  const slabs = { flag: t.mock.fn(), edging: t.mock.fn() };
  const result = await chunks.preloadId(id, slabs);
  assert.equal(await chunks.preloadId(id), result);
  assert.equal(slabs.flag.mock.callCount(), 36);
  assert.ok(result.colliders.length > 0);
  const brass = result.group.getObjectByName('Brass fittings');
  assert.equal(brass.count, 3);
  assert.ok(brass.geometry.index.count > brass.geometry.attributes.position.count);
  const packed = brass.geometry;
  const { box, instanceLOD } = isolateChunk(chunks, id);
  assert.equal(instanceLOD, undefined);
  for (const mesh of result.group.children) {
    checkPackedGeometry(mesh);
    mesh.computeBoundingBox();
    assert.ok(box.containsBox(mesh.boundingBox), mesh.name);
  }
  const matrix = new Matrix4();
  brass.getMatrixAt(0, matrix);
  const { x, z } = new Vector3().setFromMatrixPosition(matrix);
  const view = new Box3(new Vector3(x - 2, -2, z - 2), new Vector3(x + 2, 0, z + 2));
  for (const offset of [0, 14, 22, 11, 3]) {
    chunks.update({ x: x + offset, z }, view);
    assert.equal(brass.count, 1);
    assert.equal(brass.geometry, packed);
  }
});

test('Chrysler benches share one staged chunk with fully packed castings', async t => {
  stubStreetCanvas(t);
  const id = 'benches-chrysler';
  const sites = [[24, 41, 1]];
  const shadows = new Shadows();
  const pads = t.mock.method(shadows, 'pad');
  const chunks = streetChunks({ group: new Group() }, shadows, sites);
  // The plaza appends the second row after the hall is built.
  sites.push([50, 83, -1]);
  const result = await chunks.preloadId(id);
  assert.equal(await chunks.preloadId(id), result);
  assert.equal(pads.mock.callCount(), 10);
  assert.equal(chunks.get('benches-green'), undefined);
  const { box, perPass, instanceLOD } = isolateChunk(chunks, id);
  assert.equal(perPass, true);
  assert.equal(instanceLOD, undefined);
  const brass = result.group.getObjectByName('Brass fittings');
  for (const mesh of result.group.children) {
    assert.equal(mesh.count, sites.length);
    mesh.computeBoundingBox();
    assert.ok(box.containsBox(mesh.boundingBox), mesh.name);
    checkPackedGeometry(mesh);
  }
  const packed = brass.geometry;
  const view = new Box3(new Vector3(22, -1, 39), new Vector3(26, 2, 43));
  for (const offset of [0, 14, 22, 11, 3]) {
    chunks.update({ x: 24 + offset, z: 41 }, view);
    assert.equal(brass.count, 1);
    assert.equal(brass.geometry, packed);
  }
});

test('surface cars share the parking download and keep wheel detail across camera and shadow passes', async t => {
  const id = 'parking-wheels';
  const street = { group: new Group(), colliders: [] };
  const mass = new BlockMassing(), shadows = new Shadows();
  const pads = t.mock.method(shadows, 'pad');
  const chunks = streetChunks(street, shadows, [], mass);
  assert.equal(chunks.chunks.get(id).load, chunks.chunks.get('parking-fittings').load);
  const bays = [
    { x: -609, z: -599, yaw: 0, seed: 1 },
    { x: 609, z: 495, yaw: Math.PI / 2, seed: 2711 },
  ];
  // Parking follows the facades in paint order, ahead of the shared
  // building draw even though the manifest lists the layers separately.
  await chunks.preloadLayers([[id, bays], ['buildings'], ['outlines']]);
  const result = chunks.get(id);
  const bodies = chunks.get('buildings').group;
  assert.ok(bodies.isMesh && bodies.geometry.index.count > 0);
  assert.deepEqual(street.group.children, [result.group, bodies, chunks.get('outlines').group]);
  assert.ok(await chunks.preloadId(id) === result);
  assert.equal(pads.mock.callCount(), bays.length);
  assert.equal(street.colliders.filter(c => c.name === 'parked').length, bays.length);
  assert.equal(mass.empty, true); // The paged draw consumed the parked bodies.
  const { box, perPass, separate } = isolateChunk(chunks, id);
  const wheels = result.group;
  assert.equal(separate, true);
  assert.equal(perPass, true);
  assert.equal(wheels.count, 8);
  wheels.computeBoundingBox();
  assert.ok(box.containsBox(wheels.boundingBox));

  // The original cylinder repeats each cap centre. Keep its winding,
  // UVs, colour and normal seams when packing the hub and both discs.
  const face = (r, x) => new CircleGeometry(r, 12).rotateY(Math.PI / 2).translate(x, 0, 0);
  const original = indexedCasting([
    [new CylinderGeometry(0.32, 0.32, 0.21, 12).rotateZ(-Math.PI / 2), FRONTAGE.tires],
    [face(0.188, 0.107), FRONTAGE.silver], [face(0.093, 0.109), FRONTAGE.slate],
  ]);
  const [near, mid, far, distant] = levelsThrough(original, 3);
  assert.equal(chunks.chunks.get(id).instanceLOD, undefined);
  assert.equal(wheels.geometry.attributes.position.count, new Set(far.index.array).size);
  assert.ok(levelsThrough(wheels.geometry, 3).every(g => g === wheels.geometry));
  assert.equal(near, mid);
  assert.equal(far, distant);
  assert.ok(near.attributes.position.count < near.index.count / 2);
  assert.ok(new Set(far.index.array).size < new Set(near.index.array).size);
  const a = original.toNonIndexed(), b = wheels.geometry.toNonIndexed();
  for (const key of Object.keys(a.attributes)) {
    assert.deepEqual(a.attributes[key].array, b.attributes[key].array, key);
  }

  const lot = ({ x, z }) => new Box3(new Vector3(x - 3, -2, z - 3), new Vector3(x + 3, 1, z + 3));
  const west = lot(bays[0]), east = lot(bays[1]);
  const packed = wheels.geometry;
  for (const height of [0, 11, 14, 22, 6, 3]) {
    chunks.update({ ...bays[0], y: wheels.boundingBox.max.y + height }, west);
    assert.equal(wheels.count, 4);
    assert.equal(wheels.geometry, packed);
  }
  chunks.update(bays[0], west, east);
  assert.equal(wheels.count, 8);
  chunks.update(bays[0], new Box3(new Vector3(-5, -2, -5), new Vector3(5, 2, 5)));
  assert.equal(wheels.visible, false);
});

test('parking surface layers preserve lot boundaries, textured bays and stripe order through camera cuts', async t => {
  stubStreetCanvas(t);
  const street = { group: new Group(), colliders: [], _laid: 5 };
  const chunks = streetChunks(street, new Shadows(), [], new Massing());
  const ids = ['map-ground', 'parking-fittings', 'parking-stripes'];
  for (const key of chunks.chunks.keys()) if (!ids.includes(key)) chunks.chunks.delete(key);
  const sources = await Promise.all(ids.map(id => chunks.prefetchId(id)));
  assert.equal(sources[1], sources[2]);
  assert.equal(street._laid, 5);
  const source = t.mock.method(LotPaving.prototype, 'geometry');
  const { group: base } = await chunks.preloadId('map-ground');
  const originalIndex = base.geometry.index.array.slice();
  const avenues = boulevards(plan, PLAZA);
  const { group } = await chunks.preloadId('parking-fittings', {
    avenues, turf: new Flat(), shrubs: new Parts(), kerbs: new Flat(), roadway: new Flat(),
  });
  const asphalt = group.getObjectByName('Parking asphalt');
  const { group: stripes } = await chunks.preloadId('parking-stripes', avenues.stalls);
  for (const [i, mesh] of [base, asphalt, stripes].entries()) {
    assert.equal(mesh.renderOrder, -90 + 6 + i);
    assert.equal(mesh.position.y, STREET);
    assert.ok(chunks.chunks.get(ids[i]).box.containsBox(new Box3().setFromObject(mesh)));
  }
  const lot = new Box3(new Vector3(-338, -2, 2), new Vector3(-332, 0, 8));
  // Every bay shares its diagonal, including near the camera. Expanding
  // the index must recover the original texture coordinates at every seam.
  const original = source.mock.calls[0].result, geometry = asphalt.geometry;
  assert.ok(geometry.attributes.position.count <= geometry.index.count * 2 / 3);
  const expanded = geometry.toNonIndexed();
  for (const [name, attr] of Object.entries(original.attributes)) {
    assert.deepEqual(expanded.attributes[name].array, attr.array, name);
  }
  // The cut can cross a row partway. Include exactly the pairs of
  // triangles touching it, even when two bays have adjacent textures.
  const expected = [];
  for (let i = 0; i < geometry.index.count; i += 6) {
    const bay = new Box3().setFromArray(original.attributes.position.array.subarray(i * 3, (i + 6) * 3));
    if (lot.intersectsBox(bay.translate(asphalt.position))) expected.push(...geometry.index.array.subarray(i, i + 6));
  }
  checkMappedFaces(chunks, 'parking-stripes', avenues.stalls, lot);
  const { index, drawRange } = geometry;
  assert.deepEqual([...index.array.subarray(0, drawRange.count)], expected);
  assert.ok(drawRange.count && drawRange.count < index.count && drawRange.count % 6 === 0);
  const version = index.version;
  assert.equal(chunks.chunks.get('parking-stripes').rangeLOD, undefined);
  chunks.update({ x: -335, y: 80, z: 5 }, lot);
  assert.equal(index.version, version);
  const gap = new Box3(new Vector3(-1, -2, -1), new Vector3(1, 0, 1));
  chunks.update({ x: 0, z: 0 }, gap, lot);
  assert.ok(base.visible && !asphalt.visible && !stripes.visible);
  assert.equal(base.geometry.drawRange.count, 6); // Only the backdrop.
  chunks.update({ x: 0, z: 0 });
  assert.deepEqual(base.geometry.index.array, originalIndex);
});

// The packed castings and planting should reuse at least as many corners
// as the old distant tier without any geometry swaps on a camera reversal.
function checkPackedGeometry(mesh) {
  const packed = mesh.geometry;
  assert.ok(packed.index.count > packed.attributes.position.count, mesh.name);
  const distant = levelsThrough(packed.toNonIndexed(), 3)[3];
  assert.ok(packed.attributes.position.count <= new Set(distant.index.array).size, mesh.name);
  assert.ok(levelsThrough(packed, 3).every(g => g === packed), mesh.name);
  return packed;
}

test('parking lots lay asphalt once and cull packed islands without distance switches', async t => {
  stubStreetCanvas(t);
  const id = 'parking-fittings';
  const street = { group: new Group(), colliders: [] };
  const chunks = streetChunks(street, new Shadows(), [], new Massing());
  const result = await chunks.preloadId(id, {
    avenues: boulevards(plan, PLAZA), turf: new Flat(), shrubs: new Parts(),
    kerbs: new Flat(), roadway: new Flat(),
  });
  assert.equal(await chunks.preloadId(id), result);
  assert.equal(street._laid, 1);
  const { box, cameraOnly, instanceLOD } = isolateChunk(chunks, id);
  assert.equal(cameraOnly, true);
  const [stops, channels, islands, lamps] = result.group.children;
  assert.equal(stops.instanceColor.count, stops.count);
  // Market Street has its own light fixtures. Every instanced lamp
  // should still have a pedestal blocking the matching site.
  const matrix = new Matrix4();
  for (let i = 0; i < lamps.count; i++) {
    lamps.getMatrixAt(i, matrix);
    const { x, z } = new Vector3().setFromMatrixPosition(matrix);
    assert.ok(street.colliders.some(c => c.name === 'lamp' &&
      x >= c.minX && x <= c.maxX && z >= c.minZ && z <= c.maxZ));
  }
  for (const mesh of [stops, channels, islands, lamps]) {
    mesh.computeBoundingBox();
    assert.ok(box.containsBox(mesh.boundingBox), mesh.name);
    assert.ok(mesh.geometry.index.count > mesh.geometry.attributes.position.count, mesh.name);
    assert.ok(levelsThrough(mesh.geometry, 3).every(g => g === mesh.geometry), mesh.name);
  }
  islands.getMatrixAt(0, matrix);
  const { x, z } = new Vector3().setFromMatrixPosition(matrix);
  const view = new Box3(new Vector3(x - 1, -2, z - 1), new Vector3(x + 1, 1, z + 1));
  assert.equal(instanceLOD, undefined);
  const packed = checkPackedGeometry(islands);
  for (const y of [0, 14, 24, 0]) {
    chunks.update({ x, y, z }, view, box);
    assert.equal(islands.count, 1);
    assert.equal(islands.geometry, packed);
  }
});

test('Saint Pauls fittings load as a separate sidewalk chunk with one index per casting', async () => {
  const id = 'saint-pauls-fittings';
  const saintPauls = {
    racks: [[110, -100, 0]], baskets: [[115, -91, 0]],
    grates: [[75, -120, 0], [250, 130, 0]], rails: [[330, 250, 0, 0.8]],
  };
  const chunks = streetChunks({ group: new Group() });
  assert.equal(chunks.get(id), undefined);
  await chunks.preloadLayers([[id, saintPauls]]);
  const { group } = chunks.get(id);
  const { instanceLOD, perPass, separate } = isolateChunk(chunks, id);
  assert.equal(separate, true);
  assert.equal(perPass, true);
  assert.equal(instanceLOD, undefined);
  const [racks, baskets, grates, rails] = group.children;
  checkSidewalkIndices(group);
  const slice = (x, z) => new Box3(new Vector3(x - 2, -2, z - 2), new Vector3(x + 2, 0, z + 2));
  const position = { x: 250, z: 130 };
  const packed = grates.geometry;
  for (const height of [0, 14, 22, 11, 3]) {
    chunks.update({ ...position, y: STREET + height }, slice(250, 130));
    assert.equal(grates.geometry, packed);
  }
  chunks.update(position, slice(250, 130), slice(330, 250));
  assert.equal(grates.count, 1);
  const matrix = new Matrix4();
  grates.getMatrixAt(0, matrix);
  assert.equal(matrix.elements[12], 250);
  assert.equal(rails.visible, true);
  rails.getMatrixAt(0, matrix);
  assert.equal(matrix.elements[0], Math.fround(0.8));
  assert.equal(racks.visible, false);
  assert.equal(baskets.visible, false);
  chunks.update(position, slice(0, 0));
  assert.equal(group.visible, false);
  chunks.update(position, slice(0, 0), slice(110, -100));
  assert.equal(group.visible, true);
  assert.equal(racks.visible, true);
});

// A separating edge in either triangle proves the paint order can change.
// Use the actual tessellation since the waterfront lawns are concave.
function separateTriangles(a, b) {
  const outside = (t, u) => t.some(([x, z], i) => {
    const [x1, z1] = t[(i + 1) % 3];
    const side = ([px, pz]) => (px - x) * (z1 - z) - (pz - z) * (x1 - x);
    const inside = side(t[(i + 2) % 3]);
    return u.every(p => side(p) * inside < 0);
  });
  return outside(a, b) || outside(b, a);
}

test('waterfront brickwork clears the park layers and the garden walks clip independently of the packed pier', async t => {
  stubStreetCanvas(t);
  const street = { group: new Group(), _laid: 6 }, mass = new Massing();
  const chunks = streetChunks(street, new Shadows(), [], mass);
  const ids = ['waterfront-ground', 'waterfront-drives', 'river-walk', 'garden-walks', 'quay-decks', 'boarding-pier'];
  const load = chunks.chunks.get('town-point-furniture').load;
  const district = await chunks.prefetchId(ids[0]);
  assert.equal(typeof district.promenade, 'function');
  assert.equal(typeof district.watersideBuildings, 'function');
  assert.equal(street._laid, 6);
  for (const id of ids) {
    assert.equal(chunks.chunks.get(id).load, load);
    assert.equal(await chunks.prefetchId(id), district);
    assert.equal(chunks.get(id), undefined);
  }
  await district.installWaterfront(chunks, mass);
  assert.equal(chunks.get('town-point-furniture'), undefined);
  for (const id of chunks.chunks.keys()) if (!ids.includes(id)) chunks.chunks.delete(id);
  const [group, drives, walk, gardens, decks, pier] = ids.map(id => {
    const { group } = chunks.get(id);
    assert.ok(chunks.chunks.get(id).box.containsBox(new Box3().setFromObject(group)), id);
    return group;
  });
  for (const id of ['waterfront-ground', 'waterfront-drives', 'river-walk', 'quay-decks']) {
    const layer = chunks.chunks.get(id);
    assert.ok(layer.cameraOnly && layer.compact);
    assert.equal(layer.rangeSize, 1);
  }
  // Open river and the eastern inlet no longer keep the textured
  // waterfront chunk in the camera pass.
  const textures = chunks.chunks.get('waterfront-ground').box;
  for (const [x, z] of [[-80, 1130], [556, 145]]) {
    assert.ok(!textures.containsPoint(new Vector3(x, STREET, z)));
  }
  const layers = [...group.children, drives, walk, gardens, decks, pier];
  assert.deepEqual(layers.map(mesh => mesh.name), [
    'Museum forecourt', 'Town Point Park',
    'Festival lawn', 'Town Point pavilion aprons', 'Museum and market brickwork', 'Waterfront drives',
    'River walk', 'Town Point garden walks', 'Quays and piers', 'Boarding pier',
  ]);
  for (const [i, mesh] of layers.entries()) {
    assert.equal(mesh.renderOrder, -90 + 7 + i);
    assert.equal(mesh.position.y, STREET);
  }
  for (const mesh of [...group.children, drives, walk, decks]) {
    assert.ok(mesh.geometry.attributes.position.count < mesh.geometry.index.count, mesh.name);
  }
  const brick = group.getObjectByName('Museum and market brickwork');
  const { index, drawRange } = brick.geometry;
  const entrance = new Float32Array(new Flat().shape(museumApron(museum)).at);
  const brickXYZ = brick.geometry.toNonIndexed().attributes.position.array;
  assert.deepEqual(brickXYZ.slice(0, entrance.length), entrance);
  const triangle = (xyz, i) => [0, 3, 6].map(k => [xyz[i + k], xyz[i + k + 2]]);
  for (const layer of group.children.slice(1, 4)) {
    const xyz = layer.geometry.toNonIndexed().attributes.position.array;
    for (let i = 0; i < entrance.length; i += 9) {
      for (let j = 0; j < xyz.length; j += 9) {
        assert.ok(separateTriangles(triangle(entrance, i), triangle(xyz, j)), layer.name);
      }
    }
  }
  // Each site can still be drawn by itself, with no brick between them.
  const split = entrance.length / 3;
  for (const [start, end] of [[0, split], [split, index.count]]) {
    const bounds = new Box3().setFromArray(brickXYZ.subarray(start * 3, end * 3));
    bounds.translate(brick.position);
    chunks.update(bounds.getCenter(new Vector3()), bounds);
    assert.ok(brick.visible);
    assert.equal(drawRange.count, end - start);
    const xyz = brick.geometry.toNonIndexed().attributes.position.array;
    assert.deepEqual(xyz.subarray(0, drawRange.count * 3), brickXYZ.subarray(start * 3, end * 3));
  }
  // Hold the pier cuts steady as the camera rises over the garden walks.
  const parkView = new Box3(new Vector3(-253, -2, 984), new Vector3(-247, 0, 990));
  const pierView = new Box3(new Vector3(-417, -2, 783), new Vector3(-413, 0, 787));
  checkScoredWalk(chunks, 'garden-walks', parkView, meshTriangleRanges(3, 32));
  assert.ok(!pier.visible && !brick.visible);
  const { pts, width } = waterfront.pier;
  checkPackedCourse(chunks, 'boarding-pier', new Flat().ribbon(pts, width - 0.72), pierView, 3.6);
  assert.equal(gardens.visible, false);
  chunks.update(parkView.getCenter(new Vector3()), parkView, pierView);
  assert.ok(gardens.visible && !pier.visible);
});

test('Town Point shares one download but culls the stage and each fountain independently', async t => {
  stubStreetCanvas(t);
  const street = { group: new Group(), colliders: [] };
  const chunks = streetChunks(street, new Shadows(), [], new Massing());
  const ids = ['town-point-furniture', 'town-point-stage', 'north-gate-fountain', 'waterside-landing-fountain'];
  for (const key of chunks.chunks.keys()) {
    if (!ids.includes(key)) chunks.chunks.delete(key);
  }
  assert.equal(new Set(ids.map(id => chunks.chunks.get(id).load)).size, 1);
  const { installPark } = await chunks.prefetchId('town-point-stage');
  const scan = t.mock.method(chunks.chunks, 'values');
  const spray = await installPark(chunks);
  assert.equal(scan.mock.callCount(), 0);
  assert.deepEqual(street.group.children, ids.map(id => chunks.get(id).group));
  const [, stage, north, landing] = ids.map(id => chunks.get(id));
  assert.ok(stage.group.getObjectByName('Town Point tensile canopy'));
  const [, stageBox, northBox, landingBox] = ids.map(id => chunks.chunks.get(id).box);
  assert.ok(stageBox.containsBox(new Box3().setFromObject(stage.group)));
  for (const [site, box] of [[north, northBox], [landing, landingBox]]) {
    const mist = site.group.getObjectByName('Town Point spray');
    const envelope = mist.geometry.boundingSphere.getBoundingBox(new Box3()).translate(mist.position);
    assert.ok(box.containsBox(envelope));
    assert.ok(site.group.children.every(mesh => !mesh.castShadow));
    const positions = mist.geometry.attributes.position;
    const version = positions.version;
    spray(2.1, mist.position);
    assert.ok(positions.version > version);
    assert.ok(box.containsBox(new Box3().setFromObject(site.group, true)));
  }

  const position = new Vector3(-382, 0, 899);
  const visible = () => [stage, north, landing].map(site => site.group.visible);
  chunks.update(position, northBox, landingBox);
  assert.deepEqual(visible(), [false, true, false]);
  chunks.update(position, landingBox, stageBox);
  assert.deepEqual(visible(), [true, false, true]);
  chunks.update(position, stageBox, northBox);
  assert.deepEqual(visible(), [true, false, false]);
  // The old festival box reached across this empty stretch of park.
  chunks.update(position, new Box3(new Vector3(-310, -2, 960), new Vector3(-300, 5, 970)));
  assert.deepEqual(visible(), [false, false, false]);
});

test('waterfront jets skip interior gaps in order while the spray keeps its moving buffer', async t => {
  stubStreetCanvas(t);
  for (const id of ['north-gate-fountain', 'waterside-landing-fountain']) {
    const chunks = streetChunks({ group: new Group(), colliders: [] }, new Shadows(), [], new Massing());
    isolateChunk(chunks, id);
    const { group, update } = await chunks.preloadId(id);
    const mist = group.children.find(m => m.isPoints);
    const { x, z } = mist.position;
    const spray = mist.geometry.attributes.position;
    assert.equal(mist.geometry.index, null);
    const view = new Box3(new Vector3(x + 0.75, -3, z - 6), new Vector3(x + 1.75, 5, z + 6));
    for (const mesh of group.children.filter(m => m.isMesh)) {
      const { index, attributes, drawRange } = mesh.geometry;
      assert.equal(index.usage, DynamicDrawUsage);
      const original = index.array.slice();
      const xyz = mesh.geometry.toNonIndexed().attributes.position.array;
      const sizes = mesh.material.transparent ? nearbyTriangleRanges(xyz, 0.75) : Array(index.count / 3).fill(1);
      const expected = [];
      let start = 0;
      for (const count of sizes) {
        const end = start + count * 3;
        const box = new Box3().setFromArray(xyz.subarray(start * 3, end * 3)).translate(mesh.position);
        if (view.intersectsBox(box)) expected.push(...original.subarray(start, end));
        start = end;
      }
      assert.ok(attributes.position.count < index.count);
      assert.ok(expected.length && expected.length < index.count);
      chunks.update(mist.position, view);
      assert.ok(mesh.visible);
      assert.deepEqual([...index.array.subarray(0, drawRange.count)], expected);
      update(2.1, mist.position);
      assert.equal(mist.geometry.attributes.position, spray);
      chunks.update(mist.position);
      assert.deepEqual(index.array, original);
    }
  }
});

test('low quality retains expanded translucent jets while the pool still compacts', async t => {
  stubStreetCanvas(t);
  const setting = quality.setting;
  t.after(() => { quality.setting = setting; });
  quality.setting = 'low';
  const chunks = streetChunks({ group: new Group(), colliders: [] }, new Shadows(), [], new Massing());
  const id = 'north-gate-fountain';
  isolateChunk(chunks, id);
  const { group } = await chunks.preloadId(id);
  const jets = group.getObjectByName('Town Point water jets');
  const pool = group.getObjectByName('North Gate pool');
  assert.equal(jets.geometry.index, null);
  assert.equal(pool.geometry.index.usage, DynamicDrawUsage);
  const { x, z } = pool.position;
  const patch = new Box3(new Vector3(x + 2, -3, z - 1), new Vector3(x + 4, 5, z + 1));
  chunks.update(pool.position, patch);
  assert.ok(jets.visible && jets.geometry.drawRange.count < jets.geometry.attributes.position.count);
  assert.ok(pool.visible && pool.geometry.drawRange.count < pool.geometry.index.count);
});

test('Town Point and downtown fixtures use one compact index per surface', async () => {
  const chunks = streetChunks({ group: new Group(), colliders: [] }, new Shadows(), [], new Massing());
  const ids = ['town-point-furniture', 'lamps-downtown'];
  await chunks.preloadIds(ids);
  for (const id of ids) {
    const { group } = chunks.get(id);
    const { instanceLOD, separate } = chunks.chunks.get(id);
    assert.equal(instanceLOD, undefined);
    assert.equal(separate, true);
    checkSidewalkIndices(group);
    const [iron, other] = group.children;
    assert.deepEqual(iron.instanceMatrix.array, other.instanceMatrix.array);
    for (const mesh of group.children) {
      assert.ok(mesh.castShadow && mesh.receiveShadow, mesh.name);
    }
  }
});

test('downtown lamp bands and opal globes stay aligned with the original shadow and collider sites', async t => {
  const street = { group: new Group(), colliders: [] }, shadows = new Shadows();
  const discs = t.mock.method(shadows, 'disc');
  const chunks = streetChunks(street, shadows);
  const { group } = await chunks.preloadId('lamps-downtown');
  const iron = group.getObjectByName('Fluted iron standards');
  const brass = group.getObjectByName('Lantern bands and anchors');
  const glass = group.getObjectByName('Opal lanterns');
  assert.equal(iron.count, street.colliders.length);
  assert.equal(iron.count, discs.mock.callCount());
  assert.deepEqual(iron.instanceMatrix.array, brass.instanceMatrix.array);
  assert.deepEqual(iron.instanceMatrix.array, glass.instanceMatrix.array);
  const m = new Matrix4();
  for (const [i, { arguments: [x, y, z] }] of discs.mock.calls.entries()) {
    assert.equal(y, STREET);
    iron.getMatrixAt(i, m);
    assert.deepEqual(m.elements.slice(12, 15), [x, STREET, z].map(Math.fround));
    assert.deepEqual(street.colliders[i], {
      name: 'lamp', minX: x - 0.2, maxX: x + 0.2, minZ: z - 0.2, maxZ: z + 0.2,
    });
  }
});

test('Monticello lights preserve verge footprints and keep compact indices on camera reversals', async t => {
  const id = 'lamps-monticello';
  const shadows = new Shadows(), platform = { colliders: [] };
  const discs = t.mock.method(shadows, 'disc');
  const chunks = streetChunks({ group: new Group() }, shadows);
  stationLamps(platform, shadows, [[-86, 206, 0.33], [-82.5, 260, 0.33]], [[-73, 192]], [[-84, 241, 0.3]]);
  assert.deepEqual(platform.colliders, [{ name: 'lamp', minX: -73.2, maxX: -72.8, minZ: 191.8, maxZ: 192.2 }]);
  assert.equal(chunks.get(id), undefined);
  const { group } = await chunks.preloadId(id, platform.lamps);
  assert.equal((await chunks.preloadId(id)).group, group);
  assert.equal(discs.mock.callCount(), 1);
  const { box, separate, instanceLOD } = isolateChunk(chunks, id);
  assert.equal(separate, true);
  const [twins, verge, pendants, globes] = group.children;
  assert.equal(globes.count, 6);
  assert.equal(instanceLOD, undefined);
  checkSidewalkIndices(group);
  for (const mesh of group.children) {
    mesh.computeBoundingBox();
    assert.ok(box.containsBox(mesh.boundingBox), mesh.name);
    assert.ok(mesh.geometry.index.count > mesh.geometry.attributes.position.count, mesh.name);
  }
  const packed = twins.geometry;
  const slice = z => new Box3(new Vector3(-87, -2, z - 1), new Vector3(-82, 4, z + 1));
  for (const offset of [0, 14, 22, 11, 3]) {
    chunks.update({ x: -86 + offset, z: 206 }, slice(206));
    assert.equal(twins.count, 1);
    assert.equal(twins.geometry, packed);
  }
  chunks.update({ x: -86, z: 206 }, slice(206), slice(260));
  assert.equal(twins.count, 2);
  assert.equal(verge.visible, false);
  assert.equal(pendants.visible, false);
});

test('Monticello seats keep platform layout and cull the two etched bays independently', async t => {
  const id = 'benches-monticello';
  const shadows = new Shadows(), platform = { colliders: [] };
  const pads = t.mock.method(shadows, 'pad');
  const chunks = streetChunks({ group: new Group() }, shadows);
  const at = (x, z) => [-84.8 + (z - 187) * 0.98 / 78 + x, z];
  stationSeats(platform, shadows, at, 235.4, 248.6, 0.3);
  assert.equal(platform.colliders.length, 2);
  assert.equal(chunks.get(id), undefined);
  const { group: seats } = await chunks.preloadId(id, platform.seats);
  assert.equal((await chunks.preloadId(id)).group, seats);
  assert.equal(pads.mock.callCount(), 2);
  const { box, perPass, instanceLOD } = isolateChunk(chunks, id);
  assert.equal(instanceLOD, undefined);
  assert.equal(perPass, true);
  seats.computeBoundingBox();
  assert.ok(box.containsBox(seats.boundingBox));
  const packed = checkPackedGeometry(seats);
  assert.ok(packed.index.count > 2 * packed.attributes.position.count);
  const slice = x => new Box3(new Vector3(x - 0.4, -2, 238), new Vector3(x + 0.4, 2, 246));
  const matrix = new Matrix4();
  for (const [i, x] of [-85, -83].entries()) {
    chunks.update({ x, z: 242 }, slice(x));
    assert.equal(seats.count, 1);
    seats.getMatrixAt(0, matrix);
    assert.deepEqual(matrix.elements, platform.seats.matrices[i].elements.map(Math.fround));
  }
  const position = { x: -83, z: 244 };
  chunks.update(position, slice(-85), slice(-83));
  assert.equal(seats.count, 2);
  chunks.update(position, slice(-90));
  assert.equal(seats.visible, false);
  chunks.update(position, slice(-90), slice(-83));
  assert.equal(seats.visible, true);
  assert.equal(seats.count, 1);
  for (const offset of [0, 14, 22, 11, 3]) {
    chunks.update({ x: -83 + offset, z: 244 }, slice(-83));
    assert.equal(seats.geometry, packed);
  }
});

test('track paint keeps intersecting lane markings below the track bed', async t => {
  stubStreetCanvas(t);
  const chunks = streetChunks({ group: new Group() });
  const tracks = { bed: new Flat().disc(-85, 115, 2), grooves: new Flat().disc(-85, 115, .1) };
  const white = new Flat().ribbon([[-85, 90], [-85, 130]], .1, false);
  const layers = trackLayers(chunks, new Flat(), { yellow: new Flat(), white }, tracks);
  await chunks.preloadLayers(layers);
  const ids = ['lane-lines', 'track-paving', 'rail-grooves'];
  assert.deepEqual(ids.map(id => chunks.get(id).group.renderOrder), [-89, -88, -87]);
  for (const [id, flat] of [['lane-lines', white], ['rail-grooves', tracks.grooves]]) {
    const expanded = chunks.get(id).group.geometry.toNonIndexed();
    assert.deepEqual(expanded.attributes.position.array, flat.geometry().attributes.position.array);
  }
});

test('Monticello packs both bends and clips rail grooves and verges face by face', async t => {
  stubStreetCanvas(t);
  const street = { group: new Group(), _laid: 12 };
  const mass = new Massing(), chunks = streetChunks(street, new Shadows(), [], mass);
  // The square's diagonal boarding walks and the gap between them must
  // be walkable before either the platform or the plaza module is fetched.
  assert.equal(platformRise(-1, 668.33), 0.26);
  assert.equal(platformRise(-7, 676.33), 0.26);
  assert.equal(platformRise(-4, 672.33), 0);
  const scope = await chunks.prefetchId('scope-verge');
  const station = await chunks.prefetchId('monticello-platform');
  assert.equal(await chunks.prefetchId('track-paving'), station);
  assert.equal(await chunks.prefetchId('rail-grooves'), station);
  assert.equal(street._laid, 12);
  const avenues = boulevards(plan, PLAZA), kerbs = new Flat(), roadway = new Flat();
  const tracks = scope.plazaApproach(avenues, kerbs, roadway, mass);
  avenues.brambleton.plates = [];
  await chunks.preloadId('monticello-platform', {
    avenues, tracks, kerbs, roadway, shrubs: new Parts(),
  });
  const turf = new Flat().disc(-79, 120, 1).disc(-79, 180, 1);
  const ramp = new Flat().ribbon([[70, 16], [90, 16]], .1, false);
  const late = { yellow: new Flat(), white: new Flat().ribbon([[295, 115], [320, 115]], .1, false) };
  const combined = Flat.join(Flat.join(ramp, late.white), tracks.grooves);
  const layers = new Map([['scope-verge', turf], ...trackLayers(chunks, ramp, late, tracks)]);
  assert.deepEqual([...layers.keys()], ['scope-verge', 'track-paving', 'lane-lines', 'rail-grooves']);
  for (const key of chunks.chunks.keys()) if (!layers.has(key)) chunks.chunks.delete(key);
  let order = -90 + street._laid;
  await chunks.preloadLayers(layers);
  assert.ok(chunks.get('rail-grooves').group.isGroup);
  assert.equal(chunks.get('rail-grooves').group.children.length, 0);
  const lines = chunks.get('lane-lines').group;
  assert.ok(lines.material.vertexColors);
  const tint = new Float32Array(asphalt().color.toArray());
  const colors = lines.geometry.toNonIndexed().attributes.color.array;
  assert.ok(colors.subarray(-tracks.grooves.at.length).every((c, i) => c === tint[i % 3]));
  for (const id of ['scope-verge', 'track-paving', 'lane-lines']) {
    const { group } = chunks.get(id);
    assert.equal(group.renderOrder, ++order);
    assert.equal(group.position.y, STREET);
    assert.ok(chunks.chunks.get(id).box.containsBox(new Box3().setFromObject(group)));
  }
  const turn = new Box3(new Vector3(-90, -2, 115), new Vector3(-82, 0, 123));
  const square = new Box3(new Vector3(40, -2, 697), new Vector3(48, 0, 705));
  for (const view of [turn, square]) {
    checkPackedCourse(chunks, 'track-paving', tracks.bed, view, 1.92);
    chunks.update({ x: 0, z: 0 });
    checkMappedFaces(chunks, 'lane-lines', combined, view);
  }
  for (const flat of [ramp, late.white]) {
    chunks.update({ x: 0, z: 0 });
    const view = new Box3().setFromArray(flat.at).translate(lines.position).expandByScalar(.1);
    checkMappedFaces(chunks, 'lane-lines', combined, view);
    assert.equal(lines.geometry.drawRange.count, flat.at.length / 3);
  }
  assert.equal(chunks.get('scope-verge').group.visible, false);
  const verge = new Box3(new Vector3(-80, -2, 117), new Vector3(-78, 0, 123));
  chunks.update({ x: 0, z: 0 });
  checkMappedFaces(chunks, 'scope-verge', turf, verge, 8);
  assert.equal(chunks.get('scope-verge').group.visible, true);
});

test('Monticello culls the track, overhead, platform and two stations’ windbreaks independently', async t => {
  stubStreetCanvas(t);
  const id = 'monticello-platform', mass = new Massing();
  const chunks = streetChunks({ group: new Group() }, new Shadows(), [], mass);
  const avenues = boulevards(plan, PLAZA), kerbs = new Flat(), roadway = new Flat();
  // Walking heights must be available before the rendering module loads.
  assert.equal(platformRise(-84, 240), 0.3);
  assert.equal(platformRise(-80, 240), 0);
  const { plazaApproach } = await chunks.prefetchId('scope-verge');
  const tracks = plazaApproach(avenues, kerbs, roadway, mass);
  avenues.brambleton.plates = [];
  const glass = 'monticello-windbreaks';
  const layers = [id, glass, 'monticello-track', 'monticello-overhead'];
  for (const key of layers) assert.equal(await chunks.prefetchId(key), await chunks.prefetchId(id));
  const result = await chunks.preloadId(id, { avenues, tracks, kerbs, roadway, shrubs: new Parts() });
  assert.equal(await chunks.preloadId(id), result);
  assert.equal(chunks.get(glass), undefined);
  const originals = new Map(result.group.children.map(mesh => [mesh, mesh.geometry]));
  const trackBuffers = result.track.children.map(mesh => mesh.geometry);
  const { group: track } = await chunks.preloadId('monticello-track', result.track);
  const { group: overhead } = await chunks.preloadId('monticello-overhead', result.overhead);
  const { group: panes } = await chunks.preloadId(glass, result.windbreaks);
  assert.equal((await chunks.preloadId(glass)).group, panes);
  assert.equal(panes.position.y, STREET);
  for (const key of layers) {
    assert.ok(chunks.chunks.get(key).box.containsBox(new Box3().setFromObject(chunks.get(key).group)), key);
  }
  const { index, attributes, drawRange } = panes.geometry;
  assert.ok(index.count > attributes.position.count);
  const original = index.array.slice();
  for (const key of chunks.chunks.keys()) if (!layers.includes(key)) chunks.chunks.delete(key);
  const central = new Box3(new Vector3(-86, -2, 238), new Vector3(-82, 2, 246));
  const square = new Box3(new Vector3(-24, -2, 650), new Vector3(20, 2, 693));
  const gap = new Box3(new Vector3(-80, -2, 400), new Vector3(0, 2, 420));
  const position = { x: -84, z: 242 };
  chunks.update(position, central, square);
  const split = drawRange.count;
  assert.ok(panes.visible && split > 0 && split < index.count);
  assert.deepEqual(index.array.subarray(0, split), original.subarray(0, split));
  chunks.update(position, square, central);
  assert.ok(panes.visible);
  assert.equal(drawRange.count, index.count - split);
  assert.deepEqual(index.array.subarray(0, drawRange.count), original.subarray(split));
  chunks.update(position, gap, central);
  assert.equal(panes.visible, false);

  assert.equal(result.colliders.filter(c => c.name === 'bench').length, result.seats.matrices.length);
  const wires = overhead.getObjectByName('Monticello span and contact wires');
  const pans = overhead.getObjectByName('Monticello folded roof pans');
  const roof = new Box3(new Vector3(-87, 2, 234), new Vector3(-81, 4, 250));
  chunks.update(position, roof);
  assert.ok(overhead.visible && pans.visible && !wires.visible);
  assert.ok(!track.visible && !result.group.visible);
  const spans = new Box3(new Vector3(-98, 4, 152), new Vector3(-65, 9, 259));
  chunks.update(position, gap, spans);
  assert.ok(overhead.visible && wires.visible);
  assert.ok(!track.visible && !result.group.visible);
  const approach = new Box3(new Vector3(-91, -2, 143), new Vector3(-78, 0, 170));
  chunks.update(position, approach);
  assert.ok(track.visible && !result.group.visible && !overhead.visible);
  chunks.update(position, gap, approach);
  assert.equal(track.visible, false);
  chunks.update(position);
  for (const mesh of [wires, overhead.getObjectByName('Monticello suspension fittings')]) {
    assert.equal(mesh.geometry.index.usage, DynamicDrawUsage);
    assert.ok(mesh.geometry.index.count > mesh.geometry.attributes.position.count);
  }
  assert.equal(track.children.length, 4);
  for (const [i, mesh] of track.children.entries()) {
    assert.equal(mesh.geometry, trackBuffers[i]);
    assert.ok(mesh.isInstancedMesh && !mesh.castShadow);
    assert.ok(mesh.geometry.index.count > mesh.geometry.attributes.position.count);
    assert.ok(levelsThrough(mesh.geometry, 3).every(g => g === mesh.geometry));
  }
  const { perPass, separate, instanceLOD } = isolateChunk(chunks, id);
  assert.equal(perPass, true);
  assert.equal(separate, true);
  assert.equal(instanceLOD, undefined);
  checkSidewalkIndices(result.group);
  for (const [mesh, geometry] of originals) {
    assert.ok(geometry.index.count > geometry.attributes.position.count, mesh.name);
  }

  // Each warning stud keeps a four-triangle cap and a six-sided rubber skirt.
  const edges = result.group.getObjectByName('Monticello tactile edges');
  const { index: corners, attributes: { position: points, color } } = edges.geometry;
  const topCorners = [FRONTAGE.studioPaint[3], flagColors[3]].map(tone => {
    const tint = new Color(tone).toArray().map(Math.fround);
    let count = 0;
    for (const i of corners.array) {
      if (points.getY(i) === Math.fround(.013) && tint.every((v, j) => color.array[i * 3 + j] === v)) count++;
    }
    return count;
  });
  assert.deepEqual(topCorners, [112 * 4 * 3, 112 * 6 * 3]);

  // Reverse through the former walking tiers without rebuilding or swapping indices.
  const view = new Box3().setFromObject(edges);
  for (const offset of [0, 11, 14, 19, 22, 14, 11, 6, 3]) {
    chunks.update({ x: view.max.x + offset, z: 235 }, view);
    assert.equal(edges.visible, true);
    for (const [mesh, geometry] of originals) assert.equal(mesh.geometry, geometry, mesh.name);
  }
});

test('Monticello roof pans keep their original index at every distance', async t => {
  stubStreetCanvas(t);
  const id = 'monticello-overhead';
  const chunks = streetChunks({ group: new Group() }, new Shadows(), [], new Massing());
  const pans = stationRoof(new Massing(), (x, z) => [x - 84, z], 235, 249, 0.3);
  const geometry = pans.geometry;
  await chunks.preloadId(id, new Group().add(pans));
  const layer = isolateChunk(chunks, id);
  assert.equal(layer.instanceLOD, undefined);
  assert.ok(levelsThrough(geometry, 3).every(g => g === geometry));
  chunks.update({ x: 0, z: 0 }, new Box3().setFromObject(pans));
  assert.ok(pans.visible && pans.parent.visible);
  assert.equal(pans.geometry, geometry);
});

const railingIds = ['railings-granby', 'railings-quay', 'railings-marine', 'railings-landing'];

test('quay sections can install in any order with one set of shadows and collisions', async () => {
  const colliders = [], shadows = new Shadows();
  const chunks = streetChunks({ group: new Group(), colliders }, shadows);
  await chunks.preloadId('railings-landing');
  assert.equal(chunks.get('railings-marine'), undefined);
  assert.equal(chunks.get('railings-quay'), undefined);
  const walls = colliders.length, indices = shadows.indices.length;
  assert.ok(walls && indices);
  await chunks.preloadIds(railingIds.slice(1));
  assert.equal(colliders.length, walls);
  assert.equal(shadows.indices.length, indices);
  for (const id of railingIds.slice(1)) {
    const { group } = chunks.get(id);
    assert.ok(chunks.chunks.get(id).box.containsBox(new Box3().setFromObject(group)), id);
  }
  // The view sees the inlet, the sun reaches the ferry, and neither
  // needs the handrails between them.
  for (const key of chunks.chunks.keys()) if (!chunks.get(key)) chunks.chunks.delete(key);
  const view = new Box3().setFromObject(chunks.get('railings-quay').group);
  const sun = new Box3().setFromObject(chunks.get('railings-landing').group);
  sun.min.x = 0; // Leave the shared timber post outside the light.
  chunks.update({ x: -155, z: 1025 }, view, sun);
  assert.ok(chunks.get('railings-quay').group.visible);
  assert.ok(chunks.get('railings-landing').group.visible);
  assert.ok(!chunks.get('railings-marine').group.visible);
});

test('railing sections share post indices and remove only collapsed triangles', async () => {
  const chunks = streetChunks({ group: new Group(), colliders: [] }, new Shadows());
  const { railingSections } = await chunks.prefetchId('railings-granby');
  const original = railingSections(new Shadows(), []);
  await chunks.preloadIds(railingIds);
  const [street, quay] = railingIds.map(id => chunks.get(id).group.children);
  assert.equal(street[0].geometry, quay[0].geometry);
  assert.equal(street[1].geometry, quay[1].geometry);

  const a = new Vector3(), b = new Vector3(), c = new Vector3();
  for (const id of railingIds) {
    assert.equal(chunks.chunks.get(id).instanceLOD, undefined);
    const source = original(id.slice('railings-'.length)).group;
    const { group } = chunks.get(id);
    assert.equal(group.children.length, source.children.length);
    for (const [i, mesh] of group.children.entries()) {
      const raw = source.children[i];
      assert.deepEqual(mesh.instanceMatrix.array, raw.instanceMatrix.array, mesh.name);
      const { index, attributes } = raw.geometry;
      for (const [name, attr] of Object.entries(attributes)) {
        assert.deepEqual(mesh.geometry.attributes[name].array, attr.array, mesh.name);
      }
      // Check every surviving face in its original winding and draw order.
      const expected = [];
      for (let j = 0; j < index.count; j += 3) {
        a.fromBufferAttribute(attributes.position, index.getX(j));
        b.fromBufferAttribute(attributes.position, index.getX(j + 1));
        c.fromBufferAttribute(attributes.position, index.getX(j + 2));
        if (!a.equals(b) && !b.equals(c) && !c.equals(a)) expected.push(...index.array.subarray(j, j + 3));
      }
      assert.equal(expected.length === index.count, raw.userData.lodLimit === false, mesh.name);
      assert.deepEqual([...mesh.geometry.index.array], expected, mesh.name);
      assert.ok(levelsThrough(mesh.geometry, 3).every(g => g === mesh.geometry), mesh.name);
    }
  }
});

test('waterfront castings keep one index across distance reversals and cull the light independently', async () => {
  for (const id of [...railingIds, 'lamps-downtown', 'town-point-furniture']) {
    const scene = new Scene(), camera = new PerspectiveCamera(), light = new DirectionalLight();
    const chunks = streetChunks({ group: scene, colliders: [] }, new Shadows(), [], new Massing());
    const { group } = await chunks.preloadId(id);
    const { box } = isolateChunk(chunks, id);
    const [row, bands] = group.children;
    const geometry = row.geometry, bandGeometry = bands.geometry;
    assert.equal(levelsThrough(geometry, 1)[1], geometry);
    const matrix = new Matrix4();
    row.getMatrixAt(0, matrix);
    const { x, z } = new Vector3().setFromMatrixPosition(matrix);
    const top = geometry.boundingBox.max.y + matrix.elements[13];
    for (const height of [1, 11, 13, 22, 5, 3]) {
      chunks.update({ x, y: top + height, z }, box);
      assert.equal(row.geometry, geometry, id);
      assert.equal(bands.geometry, bandGeometry, id);
    }

    // View the first casting while the sun covers the opposite end.
    const last = row.instanceMatrix.count - 1;
    row.getMatrixAt(last, matrix);
    const target = new Vector3().setFromMatrixPosition(matrix);
    camera.position.set(x, 1, z + 6);
    camera.updateMatrixWorld();
    light.castShadow = true;
    light.target.position.copy(target);
    light.position.copy(target).z += 10;
    light.updateMatrixWorld();
    light.target.updateMatrixWorld();
    light.shadow.updateMatrices(light);
    const stop = chunks.watch(scene, camera, light);
    scene.onBeforeRender({ isWebGLRenderer: true, shadowMap: { enabled: true } }, scene, camera);
    const combined = row.count;
    row.onBeforeShadow(null, row, camera, light.shadow.camera);
    assert.ok(row.count > 0 && row.count < combined, id);
    const actual = new Matrix4();
    row.getMatrixAt(row.count - 1, actual);
    assert.ok(actual.equals(matrix));
    row.onAfterShadow(null, row, camera, light.shadow.camera);
    assert.equal(row.count, combined);
    row.onBeforeRender(null, scene, camera);
    assert.ok(row.count > 0 && row.count < combined, id);
    row.getMatrixAt(0, actual);
    assert.equal(actual.elements[12], x);
    assert.equal(actual.elements[14], z);
    row.onAfterRender(null, scene, camera);
    stop();
  }
});

test('nearby contact patches share a range without chaining down a whole street', () => {
  const shadows = new Shadows();
  for (const x of [0, 3, 6]) shadows.disc(x, 0, 0, 1, 1, 0.5);
  assert.deepEqual(shadows.rangeSizes, [96, 48]);
});

test('rectangular contact pads keep the exact gradient and winding without collapsed bevel triangles', () => {
  const shade = new Shadows(), reference = new Shadows();
  const box = d => {
    const a = 1.125 + d, b = 2.185 + d, k = d * 0.55;
    return [[-a + k, -b], [a - k, -b], [a, -b + k], [a, b - k],
      [a - k, b], [-a + k, b], [-a, b - k], [-a, -b + k]];
  };
  reference.patch(-335, STREET, 5, 0.7, [[box(0), 0.45], [box(0.38 * 0.32), 0.45 * 0.38], [box(0.38), 0]]);
  shade.pad(-335, STREET, 5, 2.25, 4.37, 0.7, 0.38, 0.45);
  const expected = levelsThrough(reference.mesh().geometry, 1)[1].toNonIndexed();
  const packed = shade.mesh().geometry;
  assert.equal(packed.attributes.position.count, 20);
  assert.deepEqual(shade.rangeSizes, [30]);
  const actual = packed.toNonIndexed();
  for (const name of ['position', 'color']) {
    assert.deepEqual(actual.attributes[name].array, expected.attributes[name].array);
  }
});

test('staged contact shade skips a distant pad between overlapping discs without reordering them', async () => {
  const shadows = new Shadows(), id = 'contact-shade';
  const chunks = streetChunks({ group: new Group() }, shadows);
  assert.equal(await chunks.prefetchId(id), await chunks.prefetchId('trees-downtown'));
  shadows.disc(0, 0, 0, 1, 1, 0.5);
  shadows.pad(20, 0, 0, 2, 2);
  shadows.disc(1, 0, 0, 1, 1, 0.5, 16);
  const { group: mesh } = await chunks.preloadId(id);
  assert.equal((await chunks.preloadId(id)).group, mesh);
  isolateChunk(chunks, id);
  const slice = x => new Box3(new Vector3(x - 1, -1, -1), new Vector3(x + 1, 1, 1));
  chunks.update({ x: 0, z: 0 }, slice(0), slice(20));
  const { index, drawRange } = mesh.geometry;
  const expected = [...shadows.indices.slice(0, 48 * 3), ...shadows.indices.slice((48 + 30) * 3)];
  assert.deepEqual([...index.array.slice(0, drawRange.count)], expected);
  chunks.update({ x: 10, z: 0 }, slice(10), slice(20));
  assert.equal(mesh.visible, false);
  chunks.update({ x: 20, z: 0 }, slice(20));
  assert.equal(mesh.visible, true);
  assert.deepEqual([...index.array.slice(0, drawRange.count)], shadows.indices.slice(48 * 3, (48 + 30) * 3));
});

test('staged traffic signals keep one pedestrian index and all three indexed lens positions', async t => {
  const shadows = new Shadows(), discs = t.mock.method(shadows, 'disc');
  const chunks = streetChunks({ group: new Group() }, shadows);
  const ids = ['pedestrian-signals', 'traffic-signals', 'signal-lenses'];
  const source = await chunks.prefetchId('traffic-signals');
  for (const id of ids) assert.equal(await chunks.prefetchId(id), source);
  const { group: heads } = await chunks.preloadId('pedestrian-signals');
  assert.equal(chunks.get('traffic-signals'), undefined);
  assert.equal(chunks.get('signal-lenses'), undefined);
  // The stage also carries site data for the next street. A preloaded
  // pedestrian head must not shift those inputs or rebuild the junction.
  const fittings = 'granby-fittings';
  await chunks.preloadLayers([
    ...ids.map(id => [id]),
    [fittings, { wells: [], beds: [], posts: [[-166, 74, 0]] }],
  ]);
  const result = chunks.get('traffic-signals');
  assert.equal(chunks.get(fittings).group.children.at(-1).count, 1);
  assert.deepEqual(chunks.parent.children, [...ids, fittings].map(id => chunks.get(id).group));
  assert.equal(await chunks.preloadId('traffic-signals'), result);
  assert.equal(discs.mock.callCount(), 16);
  assert.equal(result.colliders.length, 22);
  const { lights, show } = result;
  assert.equal(chunks.get('signal-lenses').group, lights);
  for (const id of chunks.chunks.keys()) if (!ids.includes(id)) chunks.chunks.delete(id);
  for (const id of ids) {
    assert.ok(chunks.chunks.get(id).box.containsBox(new Box3().setFromObject(chunks.get(id).group)), id);
  }
  const pedestrians = chunks.chunks.get('pedestrian-signals');
  assert.ok(pedestrians.separate);
  assert.equal(pedestrians.instanceLOD, undefined);
  const packed = checkPackedGeometry(heads);
  assert.equal(heads.count, 4);
  assert.ok(heads.castShadow && heads.receiveShadow);
  const view = new Box3(new Vector3(171, -2, 81), new Vector3(173, 2, 83));
  for (const offset of [0, 14, 22, 11, 3]) {
    chunks.update({ x: 172 + offset, z: 82 }, view);
    assert.equal(heads.count, 1);
    assert.equal(heads.geometry, packed);
    assert.equal(lights.visible, false);
  }

  const { box } = chunks.chunks.get('signal-lenses');
  assert.equal(lights.position.y, STREET);
  for (const phase of ['r', 'y', 'g']) {
    show({ brambleton: phase, saintPauls: phase });
    for (const lens of lights.children) {
      const { index, attributes, drawRange } = lens.geometry;
      assert.ok(index.count > attributes.position.count);
      assert.ok(box.containsBox(new Box3().setFromObject(lens)));
      // The first and last discs must each survive a cut at their lit
      // position while the intervening lanes drop out of the index.
      for (const vertex of [0, attributes.position.count - 14]) {
        const center = lens.localToWorld(new Vector3().fromBufferAttribute(attributes.position, vertex));
        chunks.update(center, view.setFromCenterAndSize(center, new Vector3(0.04, 0.04, 0.04)));
        assert.equal(lens.visible, true);
        assert.deepEqual(drawRange, { start: 0, count: 36 });
        assert.equal(index.getX(0), vertex + 1);
      }
    }
  }
});

test('traffic signal steel skips gaps between junctions and keeps pole, arm and head ranges separate', () => {
  const { group, spans, rangeSize } = buildSignals({ disc() {} });
  const spanSizes = rangeSize(spans);
  const chunks = new CityChunks(new Group(), []);
  chunks.addStatic('signals', group, { cullRanges: 'compactUnion', rangeSize });
  assert.equal(spanSizes.reduce((sum, n) => sum + n, 0) * 3, spans.geometry.index.count);
  assert.ok(spans.geometry.index.count > spans.geometry.attributes.position.count);
  const box = (x, y, z) => new Box3().setFromCenterAndSize(new Vector3(x, y, z), new Vector3(0.4, 0.4, 0.4));
  const position = { x: 0, z: 0 };
  const gap = box(0, 2, -140);
  chunks.update(position, gap, box(0, 2, 100));
  assert.equal(spans.visible, false);
  const original = spans.geometry.index.array.slice();
  const fittings = [box(-122, 2, -118.5), box(-121.5, 6.75, -116.75), box(-121.05, 5.8, -115.18)];
  let start = 0;
  for (const [i, fitting] of fittings.entries()) {
    const count = spanSizes[i] * 3;
    for (const [view, sun] of [[gap, fitting], [fitting, gap]]) {
      chunks.update(position, view, sun);
      assert.equal(spans.visible, true);
      assert.deepEqual(spans.geometry.drawRange, { start: 0, count });
      assert.deepEqual(spans.geometry.index.array.subarray(0, count), original.subarray(start, start + count));
    }
    start += count;
  }
});

test('fixed signals share a draw but trim each light and pedestrian symbol for camera and sun', () => {
  const { group, rangeSize, lights, show, heads } = buildSignals({ disc() {} });
  const fixed = group.getObjectByName('Fixed traffic and pedestrian signals');
  const head = checkPackedGeometry(heads);
  const headIndex = head.index.array.slice();
  assert.equal(fixed.material.vertexColors, true);
  assert.equal(rangeSize(fixed).reduce((sum, n) => sum + n, 0) * 3, fixed.geometry.index.count);
  const chunks = new CityChunks(new Group(), []);
  chunks.addStatic('signals', group, { cullRanges: 'compactUnion', rangeSize });
  const box = (x, y, z) => new Box3().setFromCenterAndSize(new Vector3(x, y, z), new Vector3(1, 1, 1));
  const position = { x: 200, z: 90 };
  const gap = box(200, 2.7, 95);
  chunks.update(position, gap, box(195, 6.5, 82));
  assert.equal(fixed.visible, false);

  // A circuit change must leave the fixed lights and their colours alone.
  show({ brambleton: 'g', saintPauls: 'r' });
  assert.equal(heads.geometry, head);
  assert.deepEqual(head.index.array, headIndex);
  assert.deepEqual(lights.children.map(m => m.material), [goLens(), stopLens()]);
  const symbol = box(215.7, 2.7, 81.6), lens = box(174, 6.5, 85);
  const { index, drawRange, attributes } = fixed.geometry;
  for (const [site, triangles, color] of [
    [symbol, 29, new Color(WALK_LENS)], [lens, 10, stopLens().color],
    [box(172.5, 2.7, 82), 21, stopLens().color], [box(-121, 5.65, -115.4), 10, goLens().color],
  ]) {
    const rgb = color.toArray().map(Math.fround);
    for (const [view, sun] of [[site, gap], [gap, site]]) {
      chunks.update(position, view, sun);
      assert.equal(fixed.visible, true);
      assert.equal(drawRange.count, triangles * 3);
      for (let i = drawRange.start; i < drawRange.start + drawRange.count; i++) {
        assert.deepEqual(new Color().fromBufferAttribute(attributes.color, index.getX(i)).toArray(), rgb);
      }
    }
  }
  for (const [view, sun] of [[symbol, lens], [lens, symbol]]) {
    chunks.update(position, view, sun);
    // Skip the intervening ten-triangle lens between the two endpoints.
    assert.equal(drawRange.count, (10 + 29) * 3);
  }
});

test('transit canopies share one ordered draw while packed lanes preserve parked bus tiers', async t => {
  stubStreetCanvas(t);
  const street = { group: new Group(), colliders: [] };
  const shadows = new Shadows(), mass = new Massing();
  const chunks = streetChunks(street, shadows, [], mass);
  const id = 'transit-boarding';
  const island = 'transit-platform', roofs = 'transit-canopies';
  const fittings = await chunks.prefetchId(id);
  for (const key of [island, roofs]) assert.equal(await chunks.prefetchId(key), fittings);
  // Sharing the sidewalk download must not install the late tree or lamp rows.
  for (const key of ['trees-downtown', 'lamps-downtown', 'contact-shade']) {
    assert.equal(chunks.chunks.get(key).source, chunks.chunks.get(id).source);
    assert.equal(await chunks.prefetchId(key), fittings);
    assert.equal(chunks.get(key), undefined);
  }
  const lanes = await chunks.preloadId(id, {
    avenues: boulevards(plan, PLAZA), roadway: new Flat(), kerbs: new Flat(), shrubs: new Parts(),
  });
  assert.equal(await chunks.preloadId(id), lanes);
  assert.equal(lanes.plates.length, 16);
  assert.equal(street.colliders.length, 0);
  const { box, cameraOnly, compact } = chunks.chunks.get(id);
  assert.ok(box.containsBox(new Box3().setFromObject(lanes.group)));
  assert.ok(cameraOnly && compact);
  const panels = new Parts(), glass = new Massing();
  const collect = key => fittings.transitCenter(mass, building(key), glass, shadows, street.colliders, panels);
  const platform = collect(transitIslandId);
  const corners = () => panels.list.reduce((n, g) => n + (g.index ?? g.attributes.position).count, 0);
  const islandCorners = corners();
  assert.ok(islandCorners > 0 && street.colliders.length > 0);
  await chunks.preloadId(island, platform);
  assert.equal(collect(streetShelterId), null);
  const total = corners(), count = street.colliders.length;
  const split = total - islandCorners;
  assert.ok(split > 0);
  const { group: canopy } = await chunks.preloadId(roofs, panels);
  for (const key of [island, roofs]) {
    const result = chunks.get(key);
    assert.equal(await chunks.preloadId(key), result);
    assert.equal(street.colliders.length, count);
    assert.ok(chunks.chunks.get(key).box.containsBox(new Box3().setFromObject(result.group)), key);
    assert.ok(chunks.chunks.get(key).compact);
  }
  assert.ok(canopy.isMesh && canopy.castShadow && canopy.receiveShadow);
  const { index, attributes, drawRange } = canopy.geometry;
  assert.equal(index.count, total);
  assert.ok(total > attributes.position.count);
  const original = index.array.slice();
  const buses = platform.children.filter(child => child.isLOD);
  assert.equal(buses.length, 2);
  for (const key of chunks.chunks.keys()) if (![id, island, roofs].includes(key)) chunks.chunks.delete(key);
  // Score lines split vertex IDs, but the original boarding bays must
  // stay together even when the camera cuts across a bend.
  const bend = new Box3(new Vector3(295, -2, 121), new Vector3(297, 0, 123));
  const { concrete } = fittings.transitAprons(boulevards(plan, PLAZA), plan, new Flat(), new Flat(),
    new Massing(), new Parts(), new Shadows());
  const sizes = meshTriangleRanges(2, 12, { splitDisconnected: true })(concrete);
  checkMappedFaces(chunks, id, { geometry: () => concrete.geometry }, bend, 1, sizes);
  const camera = new PerspectiveCamera(50), bus = buses[0], at = bus.getWorldPosition(new Vector3());
  for (const [offset, level] of [[5, 0], [30, 1], [85, 2], [75, 2], [65, 1], [25, 1], [20, 0]]) {
    camera.position.copy(at).x += offset;
    camera.updateMatrixWorld();
    bus.update(camera);
    chunks.update(camera.position, box);
    assert.equal(bus.level, level);
    bus.levels.forEach((parts, i) => {
      for (const part of parts) assert.equal(part.visible, i === level, part.name);
    });
  }
  // A turn past the western roof can put both buses out of sight.
  // Three still updates them under the island parent. The near tier
  // reached on that turn must survive a return inside the hysteresis band.
  const west = new Box3(new Vector3(293, 1, 124), new Vector3(305, 5, 139));
  for (const [offset, clip, level] of [[30, box, 1], [20, west, 0], [25, box, 0]]) {
    camera.position.copy(at).x -= offset;
    camera.updateMatrixWorld();
    chunks.update(camera.position, clip);
    if (platform.visible) bus.update(camera);
    assert.equal(bus.level, level);
  }
  // The street shelter occupies the start of the shared index. Either
  // end can be visible alone, or both together across the camera and sun.
  const view = new Box3(new Vector3(265, 0, 135), new Vector3(285, 4, 146));
  const berths = new Box3(new Vector3(293, -2, 84), new Vector3(411, 6, 141));
  const visible = () => index.array.subarray(drawRange.start, drawRange.start + drawRange.count);
  chunks.update(camera.position, view);
  assert.ok(canopy.visible && !platform.visible && !lanes.group.visible);
  assert.deepEqual(visible(), original.subarray(0, split));
  chunks.update(camera.position, berths);
  assert.ok(canopy.visible && platform.visible);
  assert.deepEqual(visible(), original.subarray(split));
  chunks.update(camera.position, view, berths);
  assert.ok(canopy.visible && platform.visible && !lanes.group.visible);
  assert.deepEqual(visible(), original);
  chunks.update(camera.position, new Box3(new Vector3(285, -2, 130), new Vector3(292, 6, 145)));
  assert.equal(canopy.visible, false);
});

test('Brambleton court paving shares corners without changing the scored slabs', async t => {
  stubStreetCanvas(t);
  const street = { group: new Group(), _laid: 28 }, mass = new Massing(), shadows = new Shadows();
  const chunks = streetChunks(street, shadows, [], mass);
  const { brambletonCrossings } = await chunks.prefetchId('shop-aprons');
  const { brambletonStreet } = await chunks.prefetchId('brambleton-fronts');
  const avenues = boulevards(plan, PLAZA), roadway = new Flat();
  brambletonCrossings(avenues, roadway, mass, shadows);
  brambletonStreet(plan.roads, avenues, new Flat(), roadway, mass, {
    turf: new Flat(), shrubs: new Parts(), shadows, street: STREET, colliders: [],
  });
  const run = avenues.brambleton.runs.find(r => r.courtVerge);
  assert.ok(run);
  const slabs = new AvenueSlabs([run], [], [], { shadows });
  await chunks.preloadId('downtown-paving', slabs);
  isolateChunk(chunks, 'downtown-paving');
  const [x, z] = run.at(run.length / 2, -run.half);
  const view = new Box3(new Vector3(x - 4, -2, z - 4), new Vector3(x + 4, 0, z + 4));
  checkScoredWalk(chunks, 'downtown-paving', view, meshTriangleRanges(6, 48));
});

test('Charlotte, Bank and Market share the court download and keep each paving run intact at every height', async t => {
  stubStreetCanvas(t);
  const street = { group: new Group(), _laid: 28 }, mass = new Massing(), shadows = new Shadows();
  const chunks = streetChunks(street, shadows, [], mass);
  const id = 'downtown-paving', district = await chunks.prefetchId(id);
  assert.equal(chunks.chunks.get(id).source, chunks.chunks.get('market-court').source);
  const avenues = boulevards(plan, PLAZA), kerbs = new Flat(), roadway = new Flat();
  const turf = new Flat(), shrubs = new Parts();
  avenues.brambleton.plates = [];
  district.charlottePaving(avenues, plan.roads, kerbs, roadway, mass, shadows, shrubs);
  district.greenPaving(avenues);
  const court = await chunks.preloadId('market-court', { avenues, kerbs, roadway, turf, shrubs, drains: [] });
  district.bankStreet(plan, avenues, kerbs, roadway, mass, { turf, shrubs, shadows, street: STREET });
  district.memorialCourt(plan, avenues, mass, new Flat(), shrubs, shadows);
  district.marketApproach(plan.roads, avenues, mass, kerbs, roadway, turf);
  const slabs = new AvenueSlabs(avenues.downtown);
  for (const border of avenues.borders) slabs.curbBorder(border);
  for (const landing of avenues.landings) slabs.landing(landing);
  for (const plate of court.plates) slabs.threshold(...plate);
  assert.equal(chunks.get(id), undefined);
  const { group } = await chunks.preloadId(id, slabs);
  const { box } = isolateChunk(chunks, id);
  assert.ok(box.containsBox(new Box3().setFromObject(group)));
  assert.equal(group.renderOrder, -61);
  const gap = new Box3(new Vector3(124, -2, 524), new Vector3(136, 0, 536));
  for (const [x, z] of [[46, 126], [65, 196], [247, 342], [44, 630]]) {
    const view = new Box3(new Vector3(x - 6, -2, z - 6), new Vector3(x + 6, 0, z + 6));
    chunks.update({ x, z }, gap, view);
    assert.equal(group.visible, false);
    checkScoredWalk(chunks, id, view, meshTriangleRanges(6, 48));
  }
});

test('Market court installs once before sidewalk fittings and trims real sites for camera and sun', async () => {
  const id = 'market-court', drains = [];
  const chunks = streetChunks({ group: new Group() }, new Shadows(), [], new Massing());
  const { rangeSize, rangeLOD } = chunks.chunks.get(id);
  const result = await chunks.preloadId(id, {
    avenues: boulevards(plan, PLAZA), kerbs: new Flat(), roadway: new Flat(), turf: new Flat(), shrubs: new Parts(), drains,
  });
  assert.equal(await chunks.preloadId(id), result);
  assert.equal(chunks.get('downtown-sidewalks'), undefined);
  assert.equal(drains.length, 2);
  assert.equal(result.plates.length, 6);
  const { box } = isolateChunk(chunks, id);
  const { group: mesh, rangeSizes } = result;
  assert.ok(box.containsBox(new Box3().setFromObject(mesh)));
  assert.equal(rangeLOD, undefined);
  const { index, drawRange, groups, attributes } = mesh.geometry;
  const source = index.array.slice();
  assert.ok(attributes.position.count < index.count);
  // The dense index must keep every one-metre cut and every site boundary.
  const sizes = rangeSize(mesh);
  const expanded = mesh.geometry.toNonIndexed();
  assert.deepEqual(sizes, rangeSize({ geometry: expanded }));
  const match = rangeMatcher(expanded, Uint32Array);
  const cuts = new Set();
  let first = 0;
  for (const count of sizes) {
    assert.ok(count <= 64);
    const length = count * 3;
    const mid = match(first, length, 1);
    if (mid) assert.ok(new Set(source.subarray(first, first + length)).size <= new Set(mid).size);
    first += length;
    cuts.add(first);
  }
  let boundary = 0;
  for (const size of rangeSizes) {
    boundary += size * 3;
    assert.ok(cuts.has(boundary));
  }
  assert.equal(first, index.count);
  assert.equal(boundary, index.count);
  const view = z => new Box3(new Vector3(246, -2, z - 0.5), new Vector3(248, 0, z + 0.5));
  const position = { x: 247, z: 342 }, drain = view(342.1), gap = view(345.7);
  chunks.update(position, gap, gap);
  assert.equal(mesh.visible, false);
  // A view clipping the fan no longer submits the entire inlay.
  const tip = mesh.localToWorld(new Vector3().fromBufferAttribute(mesh.geometry.attributes.position, 0));
  const patch = new Box3(tip.clone(), tip.clone()).expandByScalar(0.01);
  const draw = (camera, sun) => {
    chunks.update(position, camera, sun);
    assert.ok(mesh.visible && drawRange.start === 0 && drawRange.count > 0);
    return index.array.slice(0, drawRange.count);
  };
  const fan = draw(patch, gap);
  // Neither reversal through the former 12 m / 4 m band needs an index upload.
  const version = index.version;
  for (const y of [0, 11, 13, 100, 5, 3]) {
    chunks.update({ x: tip.x, y: tip.y + y, z: tip.z }, patch);
    assert.deepEqual(index.array.subarray(0, drawRange.count), fan);
    assert.equal(index.version, version);
  }
  assert.ok(fan[0] === 0 && fan.length < rangeSizes[0] * 3);
  assert.ok(new Set(fan).size < fan.length);
  assert.deepEqual(draw(gap, patch), fan);
  // Opposite ends of the court share a single draw in source order.
  const positions = mesh.geometry.attributes.position;
  const end = mesh.localToWorld(new Vector3().fromBufferAttribute(positions, source.at(-1)));
  const bed = new Box3(end.clone(), end.clone()).expandByScalar(0.01);
  const last = draw(gap, bed);
  assert.ok(source.subarray(-rangeSizes.at(-1) * 3).includes(last[0]));
  const both = draw(patch, bed);
  assert.equal(groups.length, 0);
  assert.deepEqual(both.slice(0, fan.length), fan);
  assert.deepEqual(both.slice(fan.length), last);
  assert.deepEqual(draw(bed, patch), both);
  // The first trench follows the fan, door landing and two porch beds.
  const start = rangeSizes.slice(0, 4).reduce((sum, size) => sum + size, 0) * 3;
  for (const [camera, sun] of [[drain, gap], [gap, drain]]) {
    const trench = draw(camera, sun);
    assert.equal(trench.length, rangeSizes[4] * 3);
    assert.deepEqual(trench, source.subarray(start, start + trench.length));
  }
  // Each end drops the opposite bars. The two passes together must
  // submit the whole drain once, including its continuous frame.
  const left = view(341), right = view(343.2);
  const whole = draw(drain, gap);
  for (const part of [draw(left, gap), draw(gap, right)]) {
    assert.ok(part.length < whole.length);
    assert.ok(part.every(vertex => whole.includes(vertex)));
  }
  assert.deepEqual(draw(left, right), whole);
});

test('Market Street keeps the entrance, drains, tree beds and median pockets in separate ranges', () => {
  const drains = [342.1, 349.3], beds = [[256, 353.8], [256, 361.4]];
  const { mesh, rangeSizes } = marketDetails({ block() {} }, beds, drains, { street: 0, shadows: { disc() {} } });
  const chunks = new CityChunks(new Group(), []);
  chunks.addStatic('court', mesh, { cullRanges: true, rangeSize: rangeSizes });
  const view = (x, z) => new Box3(new Vector3(x - 1, -1, z - 1), new Vector3(x + 1, 2, z + 1));
  const position = { x: 0, z: 0 };
  chunks.update(position, view(247, 345.7), view(256, 357.6));
  assert.equal(mesh.visible, false);
  const sites = [[262, 398], ...drains.map(z => [247, z]), ...beds, [262, 334], [295, 363], [312, 376]];
  assert.equal(rangeSizes.length, sites.length);
  let start = 0;
  for (const [i, [x, z]] of sites.entries()) {
    chunks.update(position, view(x, z));
    assert.equal(mesh.visible, true);
    const count = rangeSizes[i] * 3;
    assert.deepEqual(mesh.geometry.drawRange, { start, count });
    start += count;
  }
  assert.equal(start, mesh.geometry.attributes.position.count);
});

test('Monticello tree wells leave both gaps clear for the camera and sun', () => {
  const sites = [0, 15, 30].map((z, id) => ({ id, at: [0, z], guardRadius: 0.94 }));
  const mesh = monticelloPlanters(sites, [], () => 0, new Shadows());
  checkPlanterRanges(mesh, sites);
});

async function plantRows(street, sites) {
  const shadows = new Shadows(), chunks = streetChunks(street, shadows);
  const { treeLayers } = await chunks.prefetchId('trees-downtown');
  await chunks.preloadLayers(treeLayers(sites, street.podium.groundAt, shadows));
  return chunks;
}

test('Monticello wells and station beds share one draw across disjoint camera and sun cuts', async t => {
  stubStreetCanvas(t);
  const pots = [0, 15].map((z, id) => ({ id, at: [-84, 12 + z], planter: true, guardRadius: 0.94 }));
  const beds = [30, 45].map((z, id) => ({
    id: id + 2, at: [-84, 12 + z], stationBed: { centre: -84.19, halfWidth: 0.53, halfLength: 1.44, skew: 0.013 },
  }));
  const sites = [pots[0], beds[0], pots[1], beds[1]];
  const street = { group: new Group(), podium: { groundAt: () => STREET } };
  const chunks = await plantRows(street, sites);
  const { colliders } = chunks.get('trees-downtown');
  const { group: mesh } = chunks.get('monticello-planters');
  const { box } = isolateChunk(chunks, 'monticello-planters');
  assert.ok(box.containsBox(new Box3().setFromObject(mesh)));
  assert.deepEqual(colliders.map(c => (c.minZ + c.maxZ) / 2), sites.map(site => site.at[1]));
  const { geometry } = mesh;
  const { index, drawRange, attributes } = geometry;
  assert.ok(index.count > attributes.position.count);
  const original = index.array.slice();
  const view = z => new Box3(new Vector3(-86, -2, z + 10), new Vector3(-82, 3, z + 14));
  const at = { x: -84, z: 12 };
  const draw = (camera, sun) => {
    chunks.update(at, camera, sun);
    assert.ok(mesh.visible && drawRange.count > 0);
    return index.array.slice(drawRange.start, drawRange.start + drawRange.count);
  };
  const near = draw(view(0)), far = draw(view(45));
  const both = draw(view(45), view(0));
  assert.ok(both.length < original.length);
  assert.deepEqual(both.slice(0, near.length), near);
  assert.deepEqual(both.slice(near.length), far);
  chunks.update(at, view(7), view(37));
  assert.equal(mesh.visible, false);
  chunks.update(at);
  assert.deepEqual(index.array, original);
});

test('Perry Pavilion skips the canopy below the roof and restores it for the sun', async () => {
  const chunks = streetChunks({ group: new Group() }, new Shadows());
  const { group } = await chunks.preloadId('pavilion');
  isolateChunk(chunks, 'pavilion');
  const canopy = group.getObjectByName('Perry Pavilion canopy');
  const aisle = new Box3(new Vector3(40, 0, 143), new Vector3(42, 3, 145));
  const position = { x: 41, z: 144 };
  chunks.update(position, aisle);
  assert.equal(canopy.visible, false);
  chunks.update(position, aisle, new Box3().setFromObject(group));
  assert.equal(canopy.visible, true);
  assert.equal(canopy.geometry.drawRange.count, canopy.geometry.index.count);
});

test('downtown trunks, crowns and lobes submit only trees inside the light', async t => {
  stubStreetCanvas(t);
  const scene = new Scene(), camera = new PerspectiveCamera(), light = new DirectionalLight();
  const sites = [0, 50, 100].map((x, id) => ({ id, at: [x, 0] }));
  const street = { group: scene, podium: { groundAt: () => 0 } };
  const chunks = await plantRows(street, sites);
  const { group, colliders } = chunks.get('trees-downtown');
  isolateChunk(chunks, 'trees-downtown');
  const stop = chunks.watch(scene, camera, light);
  camera.position.set(0, 5, 15);
  camera.updateMatrixWorld();
  light.castShadow = true;
  light.position.set(50, 5, 15);
  light.target.position.set(50, 5, 0);
  light.updateMatrixWorld();
  light.target.updateMatrixWorld();
  light.shadow.updateMatrices(light);
  scene.onBeforeRender({ isWebGLRenderer: true, shadowMap: { enabled: true } }, scene, camera);
  assert.equal(colliders.length, sites.length);
  assert.equal(group.children.length, 3);
  for (const mesh of group.children) {
    const count = mesh.instanceMatrix.count / sites.length;
    mesh.onBeforeShadow(null, mesh, camera, light.shadow.camera);
    assert.equal(mesh.count, count);
    for (let i = 0; i < count; i++) assert.ok(Math.abs(mesh.instanceMatrix.array[i * 16 + 12] - 50) < 3);
    mesh.onAfterShadow(null, mesh, camera, light.shadow.camera);
    mesh.onBeforeRender(null, scene, camera);
    assert.equal(mesh.count, count);
    for (let i = 0; i < count; i++) assert.ok(Math.abs(mesh.instanceMatrix.array[i * 16 + 12]) < 3);
    mesh.onAfterRender(null, scene, camera);
  }
  stop();
});

test('the plaza grove and downtown crowns reuse exact corners at all distances', async t => {
  stubStreetCanvas(t);
  const sites = [
    { id: 1, at: [-100, 0] },
    { id: 2, at: [32, 47], grove: true, size: 0.87, clearance: 3.52 },
    { id: 3, at: [-150, 0], size: 0.8, spreading: true, clearance: 4.2 },
  ];
  const street = { group: new Group(), podium: { groundAt: () => 0 } };
  const chunks = await plantRows(street, sites);
  const { group: downtown, colliders } = chunks.get('trees-downtown');
  const { group: grove } = chunks.get('trees-plaza');
  const { box } = chunks.chunks.get('trees-plaza');
  assert.ok(box.containsBox(new Box3().setFromObject(grove)));
  assert.deepEqual(colliders.map(c => (c.minX + c.maxX) / 2), sites.map(s => s.at[0]));
  assert.equal(downtown.getObjectByName('tree trunks').count, 2);
  assert.ok(grove.children.every(m => m.count === 3 && m.castShadow && m.receiveShadow));
  for (const id of chunks.chunks.keys()) {
    if (!['trees-downtown', 'trees-plaza'].includes(id)) chunks.chunks.delete(id);
  }
  const crown = checkPackedGeometry(grove.children[1]);
  assert.equal(chunks.chunks.get('trees-plaza').instanceLOD, undefined);
  for (const y of [5, 19, 32, 5]) {
    chunks.update({ x: 32, y, z: 47 }, box);
    assert.equal(grove.children[1].count, 3);
    assert.equal(grove.children[1].geometry, crown);
  }
  const far = new Box3().setFromObject(downtown);
  const first = new Box3(new Vector3(-108, -3, -8), new Vector3(-92, 16, 8));
  const source = streetTrees([sites[0], sites[2]], { bark, leaf });
  assert.equal(chunks.chunks.get('trees-downtown').instanceLOD, undefined);
  for (const original of source.slice(1)) {
    const mesh = downtown.getObjectByName(original.name);
    const packed = mesh.geometry, expanded = packed.toNonIndexed();
    assert.deepEqual(mesh.instanceMatrix.array, original.instanceMatrix.array);
    assert.deepEqual(mesh.instanceColor.array, original.instanceColor.array);
    for (const [name, attr] of Object.entries(original.geometry.attributes)) {
      assert.deepEqual(expanded.attributes[name].array, attr.array, name);
    }
    const distant = levelsThrough(original.geometry, 3)[3];
    assert.ok(packed.attributes.position.count <= new Set(distant.index.array).size);
    for (const y of [0, 15, 30, 15, 0]) {
      chunks.update({ x: -100, y, z: 0 }, first);
      assert.equal(mesh.count, original.count / 2);
      assert.equal(mesh.geometry, packed);
    }
  }
  chunks.update({ x: -100, z: 0 }, far);
  assert.ok(!grove.visible && downtown.visible);
  chunks.update({ x: -100, z: 0 }, far, box);
  assert.ok(grove.visible && downtown.visible);
});

test('Saint Pauls separates the verge and low wells without disturbing the tree survey', async t => {
  stubStreetCanvas(t);
  const sites = [
    { court: true, narrow: true, verge: true },
    { radius: 0.94, apron: true },
    { verge: true, radius: 0.93, gratedEdge: true },
    { radius: 0.34 },
  ].map((spec, id) => ({ id, at: [130 + id * 20, 0], size: 1, boulevard: { turn: 0, ...spec } }));
  const street = { group: new Group(), podium: { groundAt: () => STREET } };
  const chunks = await plantRows(street, sites);
  const { colliders } = chunks.get('trees-downtown');
  assert.deepEqual(colliders.map(c => (c.minX + c.maxX) / 2), [130, 150, 170, 190]);
  const ids = ['trees-saint-pauls', 'verge-saint-pauls', 'wells-saint-pauls'];
  for (const key of chunks.chunks.keys()) if (!ids.includes(key)) chunks.chunks.delete(key);
  const [trees, verge, wells] = ids.map(id => {
    const { group } = chunks.get(id);
    assert.ok(chunks.chunks.get(id).box.containsBox(new Box3().setFromObject(group)), id);
    return group;
  });
  const trunks = group => group.children[0].instanceMatrix.array.filter((_, i) => i % 16 === 12);
  assert.deepEqual([...trunks(trees)], [150, 190]);
  assert.deepEqual([...trunks(verge)], [170, 130]); // Court sites come after ordinary verges.
  const grate = verge.getObjectByName('Saint Pauls verge grates');
  const court = verge.getObjectByName('Saint Pauls court tree wells');
  for (const id of ['verge-saint-pauls', 'wells-saint-pauls']) {
    const { separate, instanceLOD } = chunks.chunks.get(id);
    assert.equal(separate, true);
    assert.equal(instanceLOD, undefined);
    checkSidewalkIndices(chunks.get(id).group);
  }
  const crown = checkPackedGeometry(verge.children[1]);
  const original = [court.geometry, grate.geometry];
  const view = new Box3().setFromObject(court), sun = new Box3().setFromObject(grate);
  for (const height of [0, 11, 13, 19, 21, 13, 11, 5, 3]) {
    chunks.update({ x: 130, y: view.max.y + height, z: 0 }, view, sun);
    assert.ok(court.visible && grate.visible);
    assert.equal(court.geometry, original[0]);
    assert.equal(grate.geometry, original[1]);
    assert.equal(verge.children[1].geometry, crown);
  }
  for (const mesh of [...wells.children, grate]) {
    assert.ok(mesh.geometry.index.count > mesh.geometry.attributes.position.count, mesh.name);
  }
  const canopy = new Box3(new Vector3(140, 1, -5), new Vector3(160, 6, 5));
  const at = { x: 150, z: 0 };
  chunks.update(at, canopy);
  assert.ok(trees.visible && !wells.visible);
  chunks.update(at, canopy, new Box3().setFromObject(wells));
  assert.ok(wells.visible);
});

test('packed tree wells keep each planting row on its own sites through camera reversals', async t => {
  stubStreetCanvas(t);
  const id = 'wells-saint-pauls';
  // Include two planted sizes interleaved with a narrow well. Only the
  // first size repeats, so an extra planting instance cannot hide in a row.
  const boulevard = [0.94, 0.45, 0.72, 0.94].map((radius, i) => ({
    id: i, at: [130 + 10 * i, 0], size: 1, boulevard: { turn: i / 10, radius },
  }));
  const street = { group: new Group(), podium: { groundAt: x => STREET + (x - 130) / 100 } };
  const chunks = streetChunks(street, new Shadows());
  const { group } = await chunks.preloadId(id, boulevard);
  const { box, instanceLOD } = isolateChunk(chunks, id);
  assert.equal(instanceLOD, undefined);
  checkSidewalkIndices(group);
  const rows = group.children.filter(m => m.name === 'Saint Pauls tree well planting');
  const positions = rows.map(mesh => {
    const matrix = new Matrix4();
    return Array.from({ length: mesh.count }, (_, i) => {
      mesh.getMatrixAt(i, matrix);
      const [x, y] = matrix.elements.slice(12, 14);
      assert.equal(y, Math.fround(street.podium.groundAt(x)));
      return x;
    });
  });
  assert.deepEqual(positions, [[130, 160], [150]]);
  const packed = group.children.map(m => m.geometry);
  for (const height of [0, 14, 22, 11, 3]) {
    chunks.update({ x: 130, y: box.max.y + height, z: 0 }, box);
    group.children.forEach((mesh, i) => assert.equal(mesh.geometry, packed[i]));
  }
});

test('Brambleton keeps the central crowns separate and the trunk colliders in survey order', async t => {
  stubStreetCanvas(t);
  const sites = [120, -300, 200, 300, 40].map((x, id) => ({
    id, at: [x, -100], guardRadius: id === 4 ? undefined : 0.4, brambleton: true, size: 1,
  }));
  const street = { group: new Group(), podium: { groundAt: () => STREET } };
  const chunks = await plantRows(street, sites);
  const { colliders } = chunks.get('trees-downtown');
  assert.deepEqual(colliders.map(c => (c.minX + c.maxX) / 2), sites.map(s => s.at[0]));
  const ids = ['trees-brambleton', 'trees-brambleton-centre'];
  for (const id of chunks.chunks.keys()) if (!ids.includes(id)) chunks.chunks.delete(id);
  const [outer, centre] = ids.map(id => {
    const { group } = chunks.get(id);
    assert.ok(chunks.chunks.get(id).box.containsBox(new Box3().setFromObject(group)));
    const crown = group.children[1].geometry;
    assert.ok(crown.index.count > 3 * crown.attributes.position.count);
    assert.ok(levelsThrough(crown, 3).every(g => g === crown));
    return group;
  });
  const xs = group => [...group.children[0].instanceMatrix.array.filter((_, i) => i % 16 === 12)];
  assert.deepEqual(xs(outer), [-300, 300, 40]);
  assert.deepEqual(xs(centre), [120, 200]);
  const east = new Box3(new Vector3(306, -2, -105), new Vector3(320, 10, -95));
  const at = { x: 310, z: -100 };
  chunks.update(at, east);
  assert.ok(!centre.visible);
  chunks.update(at, east, new Box3().setFromObject(centre));
  assert.ok(centre.visible);
});

test('avenue crowns and shoots keep their own colors as the camera and sun move between trees', async t => {
  stubStreetCanvas(t);
  for (const id of ['trees-brambleton', 'trees-brambleton-centre', 'trees-saint-pauls']) {
    const scene = new Scene(), camera = new PerspectiveCamera(), light = new DirectionalLight();
    const sites = [130, 180, 230].map((x, i) => ({
      id: i + 1, at: [x, -100], size: 1, boulevard: { turn: 0, radius: 0.3 },
    }));
    const street = { group: new Group(), podium: { groundAt: () => STREET } };
    scene.add(street.group);
    const chunks = streetChunks(street, new Shadows());
    const { group } = await chunks.preloadId(id, sites);
    isolateChunk(chunks, id);
    const leaves = group.children.filter(mesh => mesh.instanceColor);
    assert.equal(leaves.length, 2);
    const colors = leaves[0].instanceColor.array.slice();
    assert.ok(leaves.every(mesh => mesh.geometry.index));
    assert.equal(chunks.chunks.get(id).instanceLOD, undefined);
    checkPackedGeometry(leaves[0]);
    const stop = chunks.watch(scene, camera, light);
    light.castShadow = true;
    const frame = (eye, sun) => {
      camera.position.set(eye, 5, -85);
      camera.updateMatrixWorld();
      light.position.set(sun, 5, -85);
      light.target.position.set(sun, 5, -100);
      light.updateMatrixWorld();
      light.target.updateMatrixWorld();
      light.shadow.updateMatrices(light);
      scene.onBeforeRender({ isWebGLRenderer: true, shadowMap: { enabled: true } }, scene, camera);
      for (const mesh of leaves) {
        const check = x => {
          const i = sites.findIndex(site => site.at[0] === x);
          assert.equal(mesh.count, 1);
          assert.equal(mesh.instanceMatrix.array[12], x);
          assert.deepEqual(mesh.instanceColor.array.slice(0, 3), colors.slice(i * 3, i * 3 + 3));
        };
        mesh.onBeforeShadow(null, mesh, camera, light.shadow.camera);
        check(sun);
        mesh.onAfterShadow(null, mesh, camera, light.shadow.camera);
        mesh.onBeforeRender(null, scene, camera);
        check(eye);
        mesh.onAfterRender(null, scene, camera);
      }
    };
    frame(130, 180);
    const tints = leaves.map(mesh => mesh.geometry.attributes.cityCasterColor);
    const revisions = tints.map(attr => attr.version);
    frame(230, 180);
    assert.deepEqual(tints.map(attr => attr.version), revisions);
    frame(230, 130);
    assert.ok(tints.every((attr, i) => attr.version > revisions[i]));
    stop();
  }
});

test('each Monticello station bed has its own camera and shadow range', () => {
  const sites = [0, 15, 30, 45, 90].map((z, id) => ({
    id, at: [0, z], stationBed: { centre: -0.19, halfWidth: 0.53, halfLength: 1.44, skew: 0.013 },
  }));
  const mesh = monticelloPlanters([], sites, () => 0, new Shadows());
  checkPlanterRanges(mesh, sites);
});

function checkPlanterRanges(mesh, sites) {
  const { rangeSize } = streetChunks({ group: new Group() }).chunks.get('monticello-planters');
  const chunks = new CityChunks(new Group(), []);
  chunks.addStatic('row', new Group().add(mesh), { cullRanges: true, rangeSize });
  const view = z => new Box3(new Vector3(-2, -1, z - 2), new Vector3(2, 3, z + 2));
  const position = { x: 0, z: 0 };
  const gaps = sites.slice(1).map(({ at: [, z] }, i) => view((sites[i].at[1] + z) / 2));
  for (const [i, gap] of gaps.entries()) {
    chunks.update(position, gap, gaps[(i + 1) % gaps.length]);
    assert.equal(mesh.visible, false);
  }

  // Smaller cuts can trim either end of a bed. Check every omitted
  // corner against the height of the cut, independent of run sizes.
  function checkHeight(start, count, cut, height) {
    const tail = cut.start + cut.count;
    assert.ok(cut.start >= start && tail <= start + count);
    for (let i = start; i < start + count; i++) {
      if (i < cut.start || i >= tail) assert.ok(mesh.geometry.attributes.position.getY(i) < height);
    }
  }

  let end = 0;
  for (const { at: [, z], stationBed } of sites) {
    chunks.update(position, gaps[0], view(z));
    assert.equal(mesh.visible, true);
    const { start, count } = mesh.geometry.drawRange;
    assert.equal(start, end);
    assert.ok(count > 0);
    chunks.update(position, view(z), gaps[1]);
    assert.equal(mesh.visible, true);
    assert.deepEqual(mesh.geometry.drawRange, { start, count });
    // Clear the station's raised iron bows as well as the low stonework.
    const raised = view(z);
    raised.min.y = stationBed ? 0.36 : 0.1;
    chunks.update(position, raised, gaps[1]);
    const foliage = { ...mesh.geometry.drawRange };
    assert.ok(mesh.visible && foliage.start > start && foliage.count > 0);
    checkHeight(start, count, foliage, raised.min.y);
    chunks.update(position, gaps[0], raised);
    assert.equal(mesh.visible, true);
    assert.deepEqual(mesh.geometry.drawRange, foliage);
    if (stationBed) {
      // Only the flower spikes reach this high. Both passes can also
      // trim the trailing mulch and low tufts from the same bed.
      const tips = view(z);
      tips.min.y = 0.55;
      chunks.update(position, tips, gaps[1]);
      const flowers = { ...mesh.geometry.drawRange };
      assert.ok(mesh.visible && flowers.count > 0 && flowers.count < foliage.count);
      checkHeight(foliage.start, foliage.count, flowers, tips.min.y);
      chunks.update(position, gaps[0], tips);
      assert.equal(mesh.visible, true);
      assert.deepEqual(mesh.geometry.drawRange, flowers);
    }
    end += count;
  }
  assert.equal(end, mesh.geometry.attributes.position.count);
}
