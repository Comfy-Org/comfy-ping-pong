// node --test tests/city-chunks.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { setImmediate } from 'node:timers/promises';
import { Box3, BoxGeometry, BufferGeometry, Color, DirectionalLight, DynamicDrawUsage, Float32BufferAttribute, Frustum, Group,
  InstancedBufferGeometry, InstancedMesh, InterleavedBuffer, InterleavedBufferAttribute, LineSegments,
  LOD, Matrix4, Mesh, PCFSoftShadowMap, PerspectiveCamera, Points,
  Scene, Uint16BufferAttribute, Vector3, VSMShadowMap } from 'three';
import { chunkBounds, CityChunks, StagedCityChunks } from '../src/cities/shared/CityChunks.js';
import { queueUpload, slotArray } from '../src/cities/shared/BufferUpdates.js';
import { chunkTierMargin, compactLevels, levelAt, levelsThrough, staticMeshTiers } from '../src/cities/shared/DistanceLOD.js';
import { ALL_PLANES, clipMask, runBounds } from '../src/cities/shared/RunBounds.js';
import { staticInstances } from '../src/cities/shared/StaticInstances.js';
import { connectedTriangleRanges, meshTriangleRanges, nearbyPartRanges, nearbySegmentRanges, nearbyTriangleRanges, packedTriangleRanges, triangleRanges } from '../src/cities/shared/StaticRange.js';

const bounds = { minX: -100, maxX: 0, minZ: -1, maxZ: 1 };
const at = x => ({ x, z: 0 });
const visible = parent => parent.children.filter(o => o.visible).map(o => o.name);
function group(name) {
  return Object.assign(new Group(), { name });
}

test('street bounds inherit either omitted height from the layer', () => {
  const layer = { minY: -3, maxY: 0 };
  assert.deepEqual(chunkBounds(-100, 0, -1, 1), bounds);
  assert.deepEqual({ ...layer, ...chunkBounds(-100, 0, -1, 1, -4) }, { ...bounds, minY: -4, maxY: 0 });
  assert.deepEqual({ ...layer, ...chunkBounds(-100, 0, -1, 1, undefined, 5) }, { ...bounds, minY: -3, maxY: 5 });
  assert.deepEqual(chunkBounds(-100, 0, -1, 1, 0, 0), { ...bounds, minY: 0, maxY: 0 });
});

test('ground partition preserves whole faces, including straddling and float32 edge contacts', () => {
  const chunks = new StagedCityChunks(new Group(), [
    { id: 'a', bounds: chunkBounds(0, 2, 0, 2, 20, 25) },
    { id: 'b', bounds: chunkBounds(8, 10, 0, 2) },
  ]);
  const span = [-1, 0, 1, 3, 0, 1, 3, 0, 4];
  const gap = [3, 0, 1, 4, 0, 2, 5, 0, 1];
  const edge = [7, 0, 0, 7, 0, 2, 8 - 1e-8, 0, 1];
  const away = [0, 0, -1, 3, 0, -1, 3, 0, -2];
  const xyz = [...span, ...gap, ...edge, ...away];
  const overlap = [], clear = [];
  chunks.partitionGround(xyz, ['a', 'b'], overlap, clear);
  assert.deepEqual(overlap, [...span, ...edge]);
  assert.deepEqual(clear, [...gap, ...away]);
  assert.deepEqual(xyz, [...span, ...gap, ...edge, ...away]);
  assert.throws(() => chunks.partitionGround(gap, ['missing'], [], []), /Unknown city chunk/);
  assert.throws(() => chunks.partitionGround([0, 1], [], [], []), /ground triangles/);
  assert.throws(() => chunks.partitionGround(gap, [], [], gap), /ground triangles/);
});

test('ground footprints keep contacts across runs but let paint move through gaps', () => {
  const chunks = new StagedCityChunks(new Group(), [{ id: 'pad', bounds: chunkBounds(-2, -1, 0, 1) }]);
  const face = x => [x, 4, 0, x + 1, 4, 1, x + 1, 4, 0];
  // A short final run at both levels, with a gap inside each parent.
  const islands = new Float32Array(Array.from({ length: 257 }, (_, i) => face(i * 4)).flat());
  const pad = face(-3), gap = face(2), end = face(1025 + 1e-6), middle = face(512);
  const span = [-1, -1, -2, 2, -1, -2, 2, -1, 3];
  const overlap = [], clear = [];
  chunks.partitionGround([...gap, ...end, ...middle, ...pad, ...span], ['pad', islands], overlap, clear);
  assert.deepEqual(overlap, [...end, ...middle, ...pad, ...span]);
  assert.deepEqual(clear, gap);
  chunks.partitionGround(end, [[]], overlap, clear);
  assert.deepEqual(clear, [...gap, ...end]);
  assert.throws(() => chunks.partitionGround(gap, [[1, 2]], [], []), /ground triangles/);
});

test('distance to the box, one request, proxy until ready and no stale reveal after a cut', async () => {
  const parent = new Group();
  let finish;
  const pending = new Promise(resolve => { finish = resolve; });
  let loads = 0;
  const chunks = new CityChunks(parent, [{
    id: 'a', bounds, loadWithin: 5, visibleWithin: 20, proxy: group('proxy'),
    load: () => { loads++; return pending; },
    build: module => ({ group: group(module.name) }),
  }]);
  chunks.update({ x: 3, z: 5.1 });
  await setImmediate();
  assert.equal(loads, 0);
  assert.deepEqual(visible(parent), ['proxy']);
  chunks.update({ x: 3, z: 5 }); // 3,4,5 from a corner
  chunks.update(at(-99));
  await setImmediate();
  assert.equal(loads, 1);
  assert.deepEqual(visible(parent), ['proxy']);
  chunks.update(at(30));
  finish({ name: 'loaded' });
  await setImmediate();
  assert.deepEqual(visible(parent), []);
  chunks.update(at(2));
  assert.deepEqual(visible(parent), ['loaded']);
  assert.equal(loads, 1);
});

test('unlimited chunks stop measuring distance after loading while bounded chunks still update', async () => {
  const parent = new Group();
  const chunks = new CityChunks(parent, [{
    id: 'lazy', bounds, loadWithin: 5,
    load: async () => ({}), build: () => ({ group: group('loaded') }),
  }, {
    id: 'bounded', bounds, visibleWithin: 10, hysteresis: 2,
    load: async () => ({}), build: () => ({ group: group('bounded') }),
  }]);
  chunks.addStatic('fixed', group('fixed').add(new Mesh(new BoxGeometry())));
  await chunks.preloadIds(['bounded']);
  const draw = x => {
    let reads = 0;
    chunks.update({ get x() { reads++; return x; }, z: 0 });
    return reads;
  };
  assert.equal(draw(6), 2);
  assert.deepEqual(visible(parent), ['fixed', 'bounded']);
  assert.equal(draw(5), 2);
  await setImmediate();
  assert.equal(draw(12), 1);
  assert.deepEqual(visible(parent), ['fixed', 'bounded', 'loaded']);
  assert.equal(draw(13), 1);
  assert.deepEqual(visible(parent), ['fixed', 'loaded']);
});

test('small steps reuse a chunk distance until accumulated motion reaches the next boundary', async () => {
  let reads = 0;
  const parent = new Group();
  const chunks = new CityChunks(parent, [{
    id: 'cell', bounds: { ...bounds, get minX() { reads++; return bounds.minX; } },
    midAt: 10, farAt: 20, visibleWithin: 30, hysteresis: 2, returnHysteresis: 3,
    load: async () => ({}), build: () => ({ group: group('near'), mid: group('mid'), far: group('far') }),
  }]);
  await chunks.preload();
  const position = at(9);
  chunks.update(position);
  reads = 0;
  for (let i = 1; i < 30; i++) {
    position.x = 9 + i / 10;
    chunks.update(position);
  }
  assert.equal(reads, 0);
  assert.deepEqual(visible(parent), ['near']);
  for (const [x, name] of [[12, 'near'], [12.000001, 'mid'], [7.000001, 'mid'], [7, 'near'],
    [31, 'far'], [32, 'far'], [32.000001], [30.000001], [30, 'far'], [17, 'mid']]) {
    position.x = x;
    chunks.update(position);
    assert.deepEqual(visible(parent), name ? [name] : [], String(x));
  }
});

test('a reused distance still follows camera turns, shadow changes and diagonal load crossings', async () => {
  const parent = new Group();
  let reads = 0, loads = 0;
  const chunks = new CityChunks(parent, [{
    id: 'row', bounds: { ...bounds, minY: -1, maxY: 1, get minX() { reads++; return bounds.minX; } },
    loadWithin: 5, visibleWithin: 20, midAt: 10, proxy: group('proxy'),
    load: async () => { loads++; }, build: () => ({ group: group('near'), mid: group('mid') }),
  }]);
  const hidden = { intersectsBox: () => false }, shown = { intersectsBox: () => true };
  chunks.update({ x: 3.6, z: 5.8 }, shown); // Six units from the corner.
  reads = 0;
  chunks.update({ x: 3.5, z: 5.7 }, hidden);
  assert.deepEqual(visible(parent), []);
  chunks.update({ x: 3.4, z: 5.6 }, hidden, shown);
  assert.deepEqual(visible(parent), ['proxy']);
  assert.equal(reads, 0);
  chunks.update({ x: 3, z: 5 }, hidden); // Both axis changes are below one, but the distance is now five.
  await setImmediate();
  assert.equal(loads, 1);
  assert.deepEqual(visible(parent), []);
  chunks.update(at(4), hidden);
  reads = 0;
  chunks.update(at(4.1), shown);
  assert.deepEqual(visible(parent), ['near']);
  assert.equal(reads, 0);
});

test('near, mid, far and hidden hold their thresholds on return, including jumps', async () => {
  const parent = new Group();
  const chunks = new CityChunks(parent, [{
    id: 'a', bounds, midAt: 10, farAt: 20, visibleWithin: 30, hysteresis: 2,
    load: () => import('three'),
    build: () => ({ group: group('near'), mid: group('mid'), far: group('far') }),
  }]);
  await chunks.preload();
  for (const [x, name] of [[0, 'near'], [12, 'near'], [13, 'mid'], [11, 'mid'], [21, 'mid'],
    [23, 'far'], [21, 'far'], [32, 'far'], [33], [31], [30, 'far'], [20, 'mid'], [10, 'near'],
    [29, 'far'], [-100, 'near']]) {
    chunks.update(at(x));
    assert.deepEqual(visible(parent), name ? [name] : [], `at ${x}`);
  }
});

test('chunk return hysteresis holds both approach boundaries without delaying first sight or cuts', async () => {
  const parent = new Group();
  const chunks = new CityChunks(parent, [{
    id: 'row', bounds, midAt: 10, farAt: 20, hysteresis: 2, returnHysteresis: 3, visibleWithin: 30,
    load: async () => ({}),
    build: () => ({ group: group('near'), mid: group('mid'), far: group('far') }),
  }]);
  await chunks.preload();
  for (const [x, name] of [[21, 'far'], [18, 'far'], [17, 'mid'], [22, 'mid'], [8, 'mid'],
    [7, 'near'], [12, 'near'], [29, 'far'], [0, 'near'], [33], [30, 'far']]) {
    chunks.update(at(x));
    assert.deepEqual(visible(parent), name ? [name] : [], `at ${x}`);
  }
});

test('distant chunks follow both hysteresis margins, cached movement and camera cuts', async () => {
  const parent = new Group();
  const chunks = new CityChunks(parent, [{
    id: 'row', bounds, midAt: 10, farAt: 20, distantAt: 30, visibleWithin: 40,
    hysteresis: 2, returnHysteresis: 3, load: async () => ({}),
    build: () => ({ group: group('near'), mid: group('mid'), far: group('far'), distant: group('distant') }),
  }]);
  await chunks.preload();
  for (const [x, name] of [[31, 'distant'], [27.1, 'distant'], [27, 'far'], [32, 'far'],
    [32.1, 'distant'], [42, 'distant'], [42.1], [40, 'distant'], [0, 'near'], [15, 'mid'],
    [39, 'distant'], [18, 'far'], [17, 'mid']]) {
    chunks.update(at(x));
    assert.deepEqual(visible(parent), name ? [name] : [], String(x));
  }
  assert.equal(chunks.get('row').distant.userData.cityChunkRole, 'detail');
});

test('a longer distant return margin holds chunks and instance indices through zoom reversals', async () => {
  const lod = { midAt: 10, farAt: 20, distantAt: 30, hysteresis: 2, returnHysteresis: 3, distantReturnHysteresis: 6 };
  const parent = new Group();
  const chunks = new CityChunks(parent, [{
    id: 'block', bounds, ...lod, load: async () => ({}),
    build: () => ({ group: group('near'), mid: group('mid'), far: group('far'), distant: group('distant') }),
  }]);
  await chunks.preload();
  // Only the distant search joins the non-adjacent faces. Align the
  // right edge of the instance with the chunk's right edge at zero.
  const source = new BufferGeometry().setAttribute('position', new Float32BufferAttribute([
    -1, 0, 0, 0, 0, 0, -1, 1, 0,
    -3, 0, 0, -2, 0, 0, -3, 1, 0,
    -1, 0, 0, 0, 0, 0, -1, 1, 0,
  ], 3));
  const row = new InstancedMesh(source, undefined, 1);
  chunks.addStatic('row', row, { instanceLOD: lod });
  for (const [x, name] of [[31, 'distant'], [27, 'distant'], [33, 'distant'], [24.01, 'distant'],
    [24, 'far'], [32, 'far'], [32.01, 'distant'], [17, 'mid'], [7, 'near']]) {
    chunks.update(at(x));
    assert.equal(chunks.chunks.get('block').shown.name, name, String(x));
    assert.equal(row.geometry !== source, name === 'distant', String(x));
  }
});

test('distant return margins keep the approach thresholds ordered for chunks and instances', () => {
  const entry = { id: 'row', bounds };
  const lod = { midAt: 10, farAt: 20, distantAt: 30, returnHysteresis: 3 };
  for (const margin of [-1, 13.01, Infinity, NaN, null, '6', 13, 0]) {
    const options = { ...lod, distantReturnHysteresis: margin };
    for (const config of [options, { instanceLOD: options }]) {
      const make = () => new CityChunks(new Group(), [{ ...entry, ...config }]);
      if (margin === 13 || margin === 0) assert.doesNotThrow(make);
      else assert.throws(make, /Invalid/);
    }
  }
  const missing = { ...lod, distantAt: undefined, distantReturnHysteresis: 1 };
  assert.throws(() => new CityChunks(new Group(), [{ ...entry, ...missing }]), /Invalid city chunk/);
  assert.throws(() => new CityChunks(new Group(), [{ ...entry, instanceLOD: missing }]), /Invalid instance LOD/);
  assert.equal(levelAt(30, 3, { ...lod, distantReturnHysteresis: 0 }), 2);
});

test('the distant threshold follows far and a missing distant group falls back to far', async () => {
  const parent = new Group();
  const entry = {
    id: 'row', bounds, farAt: 20, distantAt: 30, load: async () => ({}),
    build: () => ({ group: group('near'), far: group('far') }),
  };
  for (const distantAt of [19, NaN, Infinity, null, '30']) {
    assert.throws(() => new CityChunks(parent, [{ ...entry, distantAt }]), /Invalid city chunk/);
  }
  assert.throws(() => new CityChunks(parent, [{ ...entry, farAt: undefined }]), /Invalid city chunk/);
  const chunks = new CityChunks(parent, [entry]);
  await chunks.preload();
  chunks.update(at(50));
  assert.deepEqual(visible(parent), ['far']);
});

test('chunk margins use only adjacent thresholds, including a missing mid tier', () => {
  let midReads = 0, farReads = 0;
  const lod = {
    get midAt() { midReads++; return 10; }, get farAt() { farReads++; return 20; },
    hysteresis: 2, returnHysteresis: 3,
  };
  assert.equal(chunkTierMargin(9, 0, lod), 3);
  assert.equal(farReads, 0);
  midReads = 0;
  assert.equal(chunkTierMargin(18, 2, lod), 1);
  assert.equal(midReads, 0);
  assert.equal(chunkTierMargin(9, 1, lod), 2);
  assert.equal(chunkTierMargin(21, 1, lod), 1);
  assert.equal(chunkTierMargin(19, 0, { ...lod, midAt: Infinity }), 3);
  const four = { ...lod, distantAt: 30 };
  assert.equal(chunkTierMargin(31, 2, four), 1);
  assert.equal(chunkTierMargin(28, 3, four), 1);
});

test('far-only chunks validate the return margin and retain the pending tier through loading', async () => {
  const parent = new Group();
  const entry = {
    id: 'row', bounds, farAt: 20, loadWithin: 18, proxy: group('proxy'),
    load: async () => ({}), build: () => ({ group: group('near'), far: group('far') }),
  };
  for (const returnHysteresis of [-1, 21, Infinity, NaN, null]) {
    assert.throws(() => new CityChunks(parent, [{ ...entry, returnHysteresis }]), /Invalid city chunk/);
  }
  const chunks = new CityChunks(parent, [{ ...entry, returnHysteresis: 3 }]);
  chunks.update(at(21));
  assert.deepEqual(visible(parent), ['proxy']);
  chunks.update(at(18));
  await setImmediate();
  assert.deepEqual(visible(parent), ['far']);
  chunks.update(at(17));
  assert.deepEqual(visible(parent), ['near']);
});

test('stable chunk tiers skip group selection while hidden movement still updates hysteresis', async () => {
  const parent = new Group(), near = group('near'), mid = group('mid');
  let selections = 0;
  const chunks = new CityChunks(parent, [{
    id: 'row', bounds: { ...bounds, minY: -1, maxY: 1 }, midAt: 10, hysteresis: 2,
    load: async () => ({}),
    build: () => ({ group: near, get mid() { selections++; return mid; } }),
  }]);
  await chunks.preload();
  const hidden = { intersectsBox: () => false };
  chunks.update(at(13));
  assert.deepEqual(visible(parent), ['mid']);
  selections = 0;
  chunks.update(at(11));
  chunks.update(at(12));
  assert.equal(selections, 0);
  chunks.update(at(9), hidden);
  assert.deepEqual(visible(parent), []);
  chunks.update(at(11)); // the hidden approach selected near, which holds through 12
  assert.deepEqual(visible(parent), ['near']);
  chunks.update(at(13));
  assert.deepEqual(visible(parent), ['mid']);
  assert.equal(selections, 1);
});

test('prefetch only fetches code, preload builds once in manifest order and can target a stop', async () => {
  const parent = new Group();
  const loads = [], built = [];
  const chunks = new CityChunks(parent, ['a', 'b', 'c'].map((id, i) => ({
    id, bounds, loadWithin: i === 2 ? 1 : 20,
    load: async () => { loads.push(id); if (!i) await setImmediate(); return id; },
    build: name => { built.push(name); return { group: group(name), name }; },
  })));
  await chunks.prefetch();
  assert.deepEqual(built, []);
  await chunks.preload(at(10));
  assert.deepEqual(built, ['a', 'b']);
  assert.equal(chunks.get('c'), undefined);
  await Promise.all([chunks.preload(), chunks.preload()]);
  assert.deepEqual(loads, ['a', 'b', 'c']);
  assert.deepEqual(built, loads);
  assert.equal(chunks.get('c').name, 'c');
});

test('shared imports retry once per manifest while staged builds keep their own inputs', async () => {
  let loads = 0;
  const load = async () => {
    if (++loads === 1) throw new Error('offline');
    return { version: loads };
  };
  const manifest = ['a', 'b', 'c'].map(id => ({
    id, bounds, load, build: (module, input) => ({ group: group(id), module, input }),
  }));
  const parent = new Group();
  const chunks = new CityChunks(parent, manifest, { shareLoads: true });
  await assert.rejects(chunks.prefetch(), /offline/);
  assert.equal(loads, 1);
  const [code] = await Promise.all([chunks.prefetchId('b'), chunks.prefetch()]);
  assert.equal(loads, 2);
  assert.equal(parent.children.length, 0);
  const a = await chunks.preloadId('a', 'first');
  const b = await chunks.preloadId('b', 'second');
  assert.equal(a.module, code);
  assert.equal(b.module, code);
  assert.deepEqual([a.input, b.input], ['first', 'second']);
  assert.equal(await chunks.prefetchId('c'), code);
  await chunks.preload();
  assert.deepEqual(visible(parent), ['a', 'b', 'c']);
  assert.equal(loads, 2);

  await new CityChunks(new Group(), manifest, { shareLoads: true }).prefetch();
  assert.equal(loads, 3);
  await new CityChunks(new Group(), manifest).prefetch();
  assert.equal(loads, 6, 'per-chunk preparation remains the default');
});

test('preload selection skips static additions between manifest stages', async () => {
  const built = [];
  const chunks = new CityChunks(new Group(), ['a', 'b', 'c'].map(id => ({
    id, bounds, load: () => id,
    build: name => { built.push(name); return { group: group(name) }; },
  })));
  let checks = 0;
  function addStatic(id) {
    chunks.addStatic(id, new Mesh(new BoxGeometry()));
    const chunk = chunks.chunks.get(id), result = chunk.result;
    Object.defineProperty(chunk, 'result', { get() { checks++; return result; } });
  }
  addStatic('ground');
  await chunks.prefetch();
  await chunks.preloadIds(['c', 'ground', 'a']);
  addStatic('trees');
  await chunks.preload(at(0));
  assert.deepEqual(built, ['a', 'c', 'b']);
  assert.equal(checks, 0);
});

test('failed imports keep the proxy and can be retried explicitly', async () => {
  const parent = new Group();
  let attempts = 0;
  const chunks = new CityChunks(parent, [{
    id: 'a', bounds, proxy: group('proxy'),
    load: () => { if (!attempts++) throw new Error('offline'); },
    build: () => ({ group: group('ready') }),
  }]);
  await assert.rejects(chunks.preload(), /offline/);
  assert.deepEqual(visible(parent), ['proxy']);
  await chunks.preload();
  assert.deepEqual(visible(parent), ['ready']);
});

test('render-time culling follows the main camera, retains shadow casters and detaches on leave', async () => {
  const scene = new Scene(), camera = new PerspectiveCamera();
  const chunks = new CityChunks(scene, [{
    id: 'a', bounds: { ...bounds, minY: -1, maxY: 1 },
    load: async () => ({}), build: () => ({ group: group('a') }),
  }]);
  await chunks.preload();
  let calls = 0, casting = false;
  const before = scene.onBeforeRender = () => { calls++; };
  const stop = chunks.watch(scene, camera, { intersectsBox: () => casting });
  const draw = () => { camera.updateMatrixWorld(); scene.onBeforeRender(null, scene, camera); };
  camera.position.z = -10;
  draw();
  assert.deepEqual(visible(scene), []);
  scene.onBeforeRender(null, scene, new PerspectiveCamera());
  assert.deepEqual(visible(scene), []);
  casting = true;
  draw();
  assert.deepEqual(visible(scene), ['a']);
  casting = false;
  camera.position.z = 10;
  draw();
  assert.deepEqual(visible(scene), ['a']);
  stop();
  assert.equal(scene.onBeforeRender, before);
  assert.equal(calls, 4);
});

test('leaf tiers keep build metadata and attachment order without a tree walk', async t => {
  const parent = new Group(), near = new InstancedMesh(new BoxGeometry(), undefined, 4);
  const mid = group('marker'), far = new Group(), hidden = new Mesh(new BoxGeometry());
  hidden.visible = false;
  far.add(hidden);
  const nearWalk = t.mock.method(near, 'traverse'), markerWalk = t.mock.method(mid, 'traverse');
  const chunks = new CityChunks(parent, [{
    id: 'row', bounds, midAt: 10, farAt: 20,
    load: async () => ({}), build: () => ({ group: near, mid, far }),
  }]);
  await chunks.preload();
  assert.equal(nearWalk.mock.callCount(), 0);
  assert.equal(markerWalk.mock.callCount(), 0);
  assert.deepEqual(parent.children, [near, mid, far]);
  assert.deepEqual(parent.children.map(o => o.userData.cityChunkRole), ['full', 'detail', 'detail']);
  assert.deepEqual(near.userData.built, { visible: true, instances: 4 });
  assert.deepEqual(hidden.userData.built, { visible: false, instances: 1 });
});

test('a layout pass can borrow one pending module without installing its chunk', async () => {
  const parent = new Group(), code = { layout: () => ({ name: 'facade' }) };
  let attempts = 0;
  const chunks = new CityChunks(parent, [{
    id: 'row', bounds,
    load: async () => {
      if (++attempts === 1) throw new Error('offline');
      return code;
    },
    build: (module, input) => {
      assert.equal(module, code);
      return { group: group(input.name) };
    },
  }]);
  await assert.rejects(chunks.prefetchId('missing'), /Unknown city chunk/);
  await assert.rejects(chunks.prefetchId('row'), /offline/);
  const [, module] = await Promise.all([chunks.prefetch(), chunks.prefetchId('row')]);
  assert.equal(await chunks.prefetchId('row'), module);
  assert.equal(parent.children.length, 0);
  assert.equal(chunks.get('row'), undefined);
  const result = await chunks.preloadId('row', module.layout());
  assert.equal(result.group.name, 'facade');
  await assert.rejects(chunks.prefetchId('row'), /already installed/);
  assert.equal(attempts, 2);
});

test('a single staged chunk reuses its prefetch and consumes layout input only once', async t => {
  const loads = [], built = [];
  const chunks = new StagedCityChunks(new Group(), ['a', 'b'].map(id => ({
    id, bounds,
    load: async () => { loads.push(id); return id; },
    build: (name, layout) => { built.push([name, layout]); return { group: group(name) }; },
  })));
  await chunks.prefetch();
  const scan = t.mock.method(chunks.chunks, 'values');
  const layout = {};
  const [first, second] = await Promise.all([chunks.preloadId('b', layout), chunks.preloadId('b')]);
  assert.equal(first, chunks.get('b'));
  assert.equal(second, first);
  assert.equal(await chunks.preloadId('b'), first);
  assert.equal(chunks.get('a'), undefined);
  await assert.rejects(chunks.preloadId('missing'), /Unknown city chunk/);
  assert.equal(scan.mock.callCount(), 0);
  assert.deepEqual(built, [['b', layout]]);
  assert.deepEqual(loads, ['a', 'b']);
});

test('paint layers share downloads, keep caller order and consume each input once', async t => {
  const parent = new Group(), built = [];
  const load = t.mock.fn(async () => 'layout');
  const chunks = new StagedCityChunks(parent, ['lines', 'road', 'kerb'].map(id => ({
    id, bounds, load,
    build: (module, input) => { built.push([id, module, input]); return { group: group(id) }; },
  })), { shareLoads: true });
  const scan = t.mock.method(chunks.chunks, 'values');
  await assert.rejects(chunks.preloadLayers([['road'], ['missing']]), /Unknown city chunk/);
  assert.equal(load.mock.callCount(), 0);
  await chunks.prefetchId('lines');
  await chunks.preloadId('kerb', 1);
  const layers = await chunks.preloadLayers([['kerb'], ['road', 2], ['lines', 3], ['road', 4]]);
  for (const [i, id] of ['kerb', 'road', 'lines', 'road'].entries()) {
    assert.equal(layers[i], chunks.get(id));
  }
  const [lines] = await chunks.preloadLayers([['lines']]);
  assert.equal(lines, layers[2]);
  assert.deepEqual(visible(parent), ['kerb', 'road', 'lines']);
  assert.deepEqual(built, [['kerb', 'layout', 1], ['road', 'layout', 2], ['lines', 'layout', 3]]);
  assert.equal(load.mock.callCount(), 1);
  assert.equal(scan.mock.callCount(), 0);
});

test('a failed paint download leaves earlier layers uninstalled for retry', async () => {
  const parent = new Group();
  let attempts = 0;
  const chunks = new StagedCityChunks(parent, ['top', 'base'].map(id => ({
    id, bounds,
    load: async () => {
      if (id === 'top' && ++attempts === 1) throw new Error('missing layer');
      return id;
    },
    build: (name, input) => ({ group: group(name + input) }),
  })));
  await assert.rejects(chunks.preloadLayers([['base', 1], ['top', 1]]), /missing layer/);
  assert.equal(parent.children.length, 0);
  await chunks.preloadLayers([['base', 2], ['top', 2]]);
  assert.deepEqual(visible(parent), ['base2', 'top2']);
});

test('staged preloads build only the named chunks, in manifest order, before the rest', async () => {
  const parent = new Group(), loaded = [], built = [];
  const chunks = new StagedCityChunks(parent, ['a', 'b', 'c'].map(id => ({
    id, bounds, loadWithin: 5,
    load: async () => { loaded.push(id); return id; },
    build: name => { built.push(name); return { group: group(name) }; },
  })));
  await chunks.prefetch();
  await chunks.preloadIds(['c', 'a']);
  assert.deepEqual(built, ['a', 'c']);
  assert.equal(chunks.get('b'), undefined);
  await chunks.preloadIds(['a']);
  await chunks.preload();
  assert.deepEqual(built, ['a', 'c', 'b']);
  assert.deepEqual(loaded, ['a', 'b', 'c']);
});

test('moving batches follow poses under a fixed camera and sun without changing sort centres', async t => {
  const scene = new Scene(), camera = new PerspectiveCamera(), light = new DirectionalLight();
  const cell = new Group(), carrier = new Group();
  const entry = {
    id: 'route', bounds: { ...bounds, minY: -1, maxY: 1 }, cullInstances: 'moving',
    load: () => null, build: () => ({ group: cell }),
  };
  assert.throws(() => new StagedCityChunks(scene, [{ ...entry, instanceLOD: { midAt: 12 } }]), /moving/);
  const chunks = new StagedCityChunks(scene, [entry]);
  await chunks.preload();
  // Occupants can arrive after the static cells are installed.
  const batch = new InstancedMesh(new BoxGeometry(), undefined, 2);
  const original = batch.instanceMatrix;
  cell.add(carrier);
  carrier.position.x = -10;
  carrier.add(batch);
  batch.castShadow = light.castShadow = true;
  aimSun(light, -60);
  camera.position.set(-10, 0, 5);
  camera.updateMatrixWorld();
  t.after(chunks.watch(scene, camera, light));
  const renderer = { isWebGLRenderer: true, shadowMap: { enabled: true, type: PCFSoftShadowMap } };
  function draw(x, expected) {
    batch.setMatrixAt(0, new Matrix4().makeTranslation(-35, 0, 0));
    batch.setMatrixAt(1, new Matrix4().makeTranslation(x, 0, 0));
    batch.instanceMatrix.needsUpdate = true;
    scene.updateMatrixWorld();
    scene.onBeforeRender(renderer, scene, camera);
    assert.equal(batch.visible, expected);
    assert.equal(batch.instanceMatrix, original);
    assert.equal(batch.count, 2);
  }
  draw(0, true);
  const sortSphere = batch.boundingSphere.clone();
  draw(-20, false);
  draw(-50, true); // Only the sun sees the second instance.
  batch.castShadow = false;
  batch.receiveShadow = true;
  draw(-50, false);
  renderer.shadowMap.type = VSMShadowMap;
  draw(-50, true);
  renderer.shadowMap.enabled = false;
  draw(-50, false);
  assert.deepEqual(batch.boundingSphere, sortSphere);
  draw(0, true);
});

test('static batches keep camera and shadow instances in order, including shared sources', async () => {
  const parent = new Group(), row = new Group();
  parent.position.x = 100;
  row.position.x = 5;
  const a = new InstancedMesh(new BoxGeometry(2, 2, 2), undefined, 4);
  const b = new InstancedMesh(new BoxGeometry(2, 2, 2).translate(10, 0, 0), undefined, 4);
  for (let i = 0; i < 4; i++) {
    a.setMatrixAt(i, new Matrix4().makeTranslation(10 * i, 0, 0));
    a.setColorAt(i, new Color(i / 4, 0, 0));
  }
  b.instanceMatrix = a.instanceMatrix;
  b.instanceColor = a.instanceColor;
  row.add(a, b);
  const chunks = new CityChunks(parent, [{
    id: 'row', bounds: { minX: 104, maxX: 146, minZ: -1, maxZ: 1 },
    cullInstances: true, load: async () => ({}), build: () => ({ group: row }),
  }]);
  await chunks.preload();
  const slice = x => new Box3(new Vector3(x, -1, -1), new Vector3(x + 1, 1, 1));
  const entries = mesh => Array.from({ length: mesh.count }, (_, i) =>
    [mesh.instanceMatrix.array[16 * i + 12], mesh.instanceColor.getX(i)]);
  chunks.update(at(115), slice(116), slice(135));
  assert.deepEqual(entries(a), [[10, 0.25], [30, 0.75]]);
  assert.deepEqual(entries(b), [[0, 0], [20, 0.5]]);
  const version = a.instanceMatrix.version;
  chunks.update(at(115), slice(116), slice(135));
  assert.equal(a.instanceMatrix.version, version);
  chunks.update(at(160), slice(160));
  assert.equal(a.count, 0);
  chunks.update(at(105), slice(105));
  assert.deepEqual(entries(a), [[0, 0]]);
  assert.equal(b.count, 0);
  chunks.update(at(105)); // no frustum restores every instance
  assert.deepEqual(entries(a), [[0, 0], [10, 0.25], [20, 0.5], [30, 0.75]]);
  assert.deepEqual(entries(b), entries(a));
});

test('sibling batches keep independent shadow tails when the smaller batch packs first', () => {
  const chunks = new CityChunks(new Group(), []);
  function row(xs) {
    const mesh = new InstancedMesh(new BoxGeometry(), undefined, xs.length);
    xs.forEach((x, i) => mesh.setMatrixAt(i, new Matrix4().makeTranslation(x, 0, 0)));
    return mesh;
  }
  const a = row([20, 0]), b = row([30, 10, 0, 20, 40]);
  chunks.addStatic('rows', new Group().add(a, b), { cullInstances: 'perPass' });
  const pass = { camera: new PerspectiveCamera() };
  const view = new Box3(new Vector3(-1, -1, -1), new Vector3(1, 1, 1));
  const sun = new Box3(new Vector3(9, -1, -1), new Vector3(41, 1, 1));
  const xs = mesh => Array.from({ length: mesh.count }, (_, i) => mesh.instanceMatrix.getComponent(i, 12));
  chunks.update(at(0), view, null, pass);
  assert.deepEqual(xs(b), [0]);
  chunks.update(at(0), view, sun, pass);
  for (const [mesh, expected] of [[a, [0, 20]], [b, [0, 30, 10, 20, 40]]]) {
    mesh.onBeforeRender(null, null, pass.camera);
    assert.deepEqual(xs(mesh), [0]);
    mesh.onAfterRender(null, null, pass.camera);
    assert.deepEqual(xs(mesh), expected);
  }
  chunks.update(at(20), sun, view, pass);
  assert.deepEqual(xs(a), [20, 0]);
  assert.deepEqual(xs(b), [30, 10, 20, 40, 0]);
});

test('shadow trims read the original prefix before and after the first slot moves', () => {
  const row = new InstancedMesh(new BoxGeometry(), undefined, 6);
  for (let i = 0; i < row.count; i++) row.setMatrixAt(i, new Matrix4().makeTranslation(i * 10, 0, 0));
  const update = staticInstances(row, null, true);
  const slice = (x, end = x) => new Box3(new Vector3(x, -1, -1), new Vector3(end, 1, 1));
  let shadow = slice(10);
  const pass = { isSunDraw: () => true, sun: { getFrustum: () => shadow } };
  const draw = (view, expected, shadowCount) => {
    update(view, shadow, at(0), pass);
    row.onBeforeShadow();
    assert.equal(row.count, shadowCount);
    row.onAfterShadow();
    assert.deepEqual(Array.from({ length: row.count }, (_, i) => row.instanceMatrix.getComponent(i, 12)), expected);
  };
  draw(slice(0, 30), [0, 10, 20, 30], 2);
  assert.equal(row.instanceMatrix.version, 0);
  shadow = slice(50);
  draw(slice(0, 30), [0, 10, 20, 30, 50], 5);
  shadow = slice(10);
  draw(slice(0, 30), [0, 10, 20, 30], 2);
  shadow = slice(0);
  draw(slice(10, 50), [10, 20, 30, 40, 50, 0], 6);
  draw(slice(0, 50), [0, 10, 20, 30, 40, 50], 1);
});

test('a fixed camera packs moving casters directly after its slots without a scratch list', () => {
  const scratch = {}, row = new InstancedMesh(new BoxGeometry(), undefined, 5);
  for (const [i, x] of [10, 0, 20, 1, 30].entries()) {
    row.setMatrixAt(i, new Matrix4().makeTranslation(x, 0, -5));
    row.setColorAt(i, new Color(i / 8, 0, 0));
  }
  const update = staticInstances(row, null, true, scratch);
  const view = new Frustum().setFromProjectionMatrix(new Matrix4().makeOrthographic(-2, 2, 2, -2, 1, 10));
  const pass = { camera: new PerspectiveCamera(), view, visibilityRevision: 0, cameraChangedAt: 1 };
  const draw = (left, right) => {
    const shadow = new Box3(new Vector3(left, -1, -6), new Vector3(right, 1, -4));
    pass.visibilityRevision++;
    update(view, shadow, at(0), pass);
    return Array.from({ length: row.count }, (_, i) =>
      [row.instanceMatrix.getComponent(i, 12), row.instanceColor.getX(i) * 8]);
  };
  const camera = [[0, 1], [1, 3]];
  assert.deepEqual(draw(0, 1), camera);
  assert.deepEqual(draw(10, 30), [...camera, [10, 0], [20, 2], [30, 4]]);
  assert.deepEqual(draw(20, 30), [...camera, [20, 2], [30, 4]]);
  row.onBeforeRender(null, null, pass.camera);
  assert.equal(row.count, 2);
  row.onAfterRender(null, null, pass.camera);
  assert.equal(row.count, 4);
  assert.equal(scratch.casters, undefined);

  view.setFromProjectionMatrix(new Matrix4().makeOrthographic(29, 31, 2, -2, 1, 10));
  pass.cameraChangedAt = pass.visibilityRevision + 1;
  assert.deepEqual(draw(10, 20), [[30, 4], [10, 0], [20, 2]]);
  assert.ok(scratch.casters, 'a camera cut needs the temporary list again');
});

test('shadow lists are shared between roots but stay private during nested updates', () => {
  const scratch = {}, pass = { camera: new PerspectiveCamera() };
  const row = count => {
    const mesh = new InstancedMesh(new BoxGeometry(), undefined, count);
    for (let i = 0; i < count; i++) mesh.setMatrixAt(i, new Matrix4().makeTranslation(i * 10, 0, 0));
    return { mesh, update: staticInstances(mesh, null, true, scratch) };
  };
  const small = row(3), large = row(257);
  const slice = x => new Box3(new Vector3(x, -1, -1), new Vector3(x, 1, 1));
  small.update(slice(20), null, at(0), pass);
  assert.equal(scratch.casters, undefined);
  small.update(slice(0), slice(20), at(0), pass);
  assert.equal(scratch.casters.length, 3);
  large.update(slice(0), slice(2560), at(0), pass);
  const list = scratch.casters;
  assert.equal(list.length, 257);
  small.update(slice(20), slice(0), at(0), pass);
  assert.equal(scratch.casters, list);
  const view = slice(20);
  view.clipBox = (box, mask) => {
    // The first caster is already queued when the second post is tested.
    if (box.min.x === 9.5) large.update(slice(0), slice(2560), at(0), pass);
    return view.intersectsBox(box) ? mask : -1;
  };
  small.update(view, slice(0), at(0), pass);
  assert.equal(small.mesh.count, 2);
  assert.equal(small.mesh.instanceMatrix.getComponent(1, 12), 0);
  assert.equal(large.mesh.instanceMatrix.getComponent(1, 12), 2560);
});

test('CPU slot tables use the smallest width that holds the last source ID', () => {
  for (const [count, bytes] of [[1, 1], [256, 1], [257, 2], [65536, 2], [65537, 4]]) {
    const slots = slotArray(count);
    assert.equal(slots.byteLength, count * bytes);
    slots[0] = count - 1;
    assert.equal(slots[0], count - 1);
  }
});

test('short boundary tables fit the exclusive draw end independently of slot count', () => {
  for (const [end, bytes] of [[255, 1], [256, 2], [65535, 2], [65536, 4]]) {
    const slots = slotArray(3, end);
    slots.set([end - 6, end - 2, end]);
    assert.equal(slots.byteLength, 3 * bytes);
    assert.equal(slots[2], end);
  }
});

for (const last of [255, 256, 65536]) test(`instance ID ${last} survives camera and shadow swaps`, () => {
  const row = new InstancedMesh(new BoxGeometry(), undefined, last + 1);
  row.setMatrixAt(last - 1, new Matrix4().makeTranslation(10, 0, 0));
  row.setMatrixAt(last, new Matrix4().makeTranslation(20, 0, 0));
  const chunks = new CityChunks(new Group(), []);
  chunks.addStatic('posts', row, { cullInstances: 'perPass' });
  const pass = { camera: new PerspectiveCamera() };
  const slice = x => new Box3(new Vector3(x - 1, -1, -1), new Vector3(x + 1, 1, 1));
  const draw = (camera, sun) => {
    chunks.update(at(camera), slice(camera), slice(sun), pass);
    assert.equal(row.count, 2);
    assert.equal(row.instanceMatrix.getComponent(0, 12), camera);
    assert.equal(row.instanceMatrix.getComponent(1, 12), sun);
  };
  draw(20, 10);
  const version = row.instanceMatrix.version;
  draw(20, 10);
  assert.equal(row.instanceMatrix.version, version);
  draw(10, 20);
  chunks.update(at(0));
  assert.equal(row.instanceMatrix.getComponent(0, 12), 0);
  assert.equal(row.instanceMatrix.getComponent(last, 12), 20);
});

test('instance setup builds the local sphere and world boxes in one matrix scan', t => {
  const row = new InstancedMesh(new BoxGeometry(2, 3, 4).translate(1, 0, -2), undefined, 3);
  row.position.set(40, 10, -20);
  row.scale.set(1, 3, 2);
  row.setMatrixAt(0, new Matrix4().makeScale(-2, 1, 0.5));
  row.setMatrixAt(1, new Matrix4().makeTranslation(10, -2, 7));
  row.setMatrixAt(2, new Matrix4().makeShear(0.1, -0.5, 0.3, 0.4, -0.2, 0.6));
  const reads = t.mock.method(row, 'getMatrixAt');
  staticInstances(row);
  assert.equal(reads.mock.callCount(), row.count);
  const sphere = row.boundingSphere.clone();
  row.computeBoundingSphere();
  assert.deepEqual(sphere, row.boundingSphere);
});

test('instance setup respects precomputed spheres and custom sphere builders', () => {
  const geometry = new BoxGeometry();
  const ready = new InstancedMesh(geometry, undefined, 2);
  const custom = new InstancedMesh(geometry, undefined, 2);
  ready.computeBoundingSphere();
  ready.boundingSphere.radius = 50;
  custom.computeBoundingSphere = () => { custom.boundingSphere = ready.boundingSphere.clone(); };
  staticInstances(new Group().add(ready, custom));
  assert.equal(ready.boundingSphere.radius, 50);
  assert.equal(custom.boundingSphere.radius, 50);
});

test('instance setup skips identity world transforms after composing the parent and mesh', t => {
  const root = new Group(), geometry = new BoxGeometry();
  const shifted = new InstancedMesh(geometry, undefined, 2);
  const aligned = new InstancedMesh(geometry, undefined, 2);
  root.position.x = 10;
  aligned.position.x = -10;
  root.add(shifted, aligned);
  for (const mesh of [shifted, aligned]) mesh.setMatrixAt(1, new Matrix4().makeTranslation(4, 0, 0));
  const multiply = t.mock.method(Matrix4.prototype, 'premultiply');
  const update = staticInstances(root);
  assert.equal(multiply.mock.calls.filter(call => call.arguments[0] === aligned.matrixWorld).length, 0);
  update(new Box3(new Vector3(3, -1, -1), new Vector3(5, 1, 1)));
  assert.equal(shifted.count, 0);
  assert.equal(aligned.count, 1);
  assert.equal(aligned.instanceMatrix.getComponent(0, 12), 4);
});

test('instance culling matches transformed box corners under nested and projective transforms', () => {
  const parent = new Group(), chunks = new CityChunks(parent, []);
  parent.rotation.set(0.2, -0.6, 0.1);
  parent.scale.set(-2, 3, 0.5);
  const row = new InstancedMesh(new BoxGeometry(3, 5, 7).translate(1, -2, 3), undefined, 3);
  row.position.set(12, -6, 5);
  row.setMatrixAt(0, new Matrix4().makeShear(0.1, -0.5, 0.3, 0.4, -0.2, 0.6));
  row.setMatrixAt(1, new Matrix4().makeScale(0, 2, 1));
  const projective = new Matrix4().makeTranslation(4, 6, -2);
  projective.elements[11] = 0.025;
  row.setMatrixAt(2, projective);
  chunks.addStatic('row', row, { cullInstances: true });
  const boxes = [];
  chunks.update(at(0), {
    intersectsBox: () => true,
    clipBox(box, mask) { boxes.push(box); return mask; },
  });
  assert.equal(boxes.length, 3);
  for (const [i, box] of boxes.entries()) {
    const matrix = new Matrix4();
    row.getMatrixAt(i, matrix);
    assert.deepEqual(box, row.geometry.boundingBox.clone().applyMatrix4(matrix.premultiply(row.matrixWorld)));
  }
});

test('city uploads reuse one range per attribute without losing pending edits', () => {
  const a = new Float32BufferAttribute(new Float32Array(48), 3);
  const b = a.clone();
  queueUpload(a, 4, 6);
  const span = a.updateRanges[0];
  queueUpload(b, 1, 3);
  assert.notEqual(b.updateRanges[0], span);
  a.addUpdateRange(30, 3);
  queueUpload(a, 2, 5);
  assert.deepEqual(a.updateRanges, [{ start: 6, count: 27 }]);
  assert.equal(a.updateRanges[0], span);
  a.clearUpdateRanges(); // Three consumed the merged span.
  queueUpload(a, 8, 9);
  assert.deepEqual(a.updateRanges, [{ start: 24, count: 3 }]);
  assert.equal(a.updateRanges[0], span);
  assert.deepEqual(b.updateRanges, [{ start: 3, count: 6 }]);
  assert.equal(a.version, 3);
});

test('the first full city upload consumes pending edits before a smaller update', () => {
  const index = new Uint16BufferAttribute(new Uint16Array(96), 1);
  const original = index.onUploadCallback;
  queueUpload(index, 0, 60);
  queueUpload(index, 72, 90);
  const span = index.updateRanges[0];
  assert.deepEqual(span, { start: 0, count: 90 });
  // Three calls this after bufferData without first clearing updateRanges.
  index.onUploadCallback();
  assert.deepEqual(index.updateRanges, []);
  assert.equal(index.onUploadCallback, original);
  queueUpload(index, 12, 15);
  assert.deepEqual(index.updateRanges, [{ start: 12, count: 3 }]);
  assert.equal(index.updateRanges[0], span);
  assert.equal(index.onUploadCallback, original);
});

test('city uploads leave custom attribute callbacks in charge', () => {
  const color = new Float32BufferAttribute(new Float32Array(12), 3);
  const custom = () => {};
  color.onUpload(custom);
  queueUpload(color, 1, 2);
  assert.equal(color.onUploadCallback, custom);
});

test('instance uploads cover changed slots and preserve pending data across camera cuts', () => {
  const chunks = new CityChunks(new Group(), []);
  const row = new InstancedMesh(new BoxGeometry(), undefined, 5);
  for (let i = 0; i < row.count; i++) {
    row.setMatrixAt(i, new Matrix4().makeTranslation(10 * i, 0, 0));
    row.setColorAt(i, new Color(i / 8, 0, 0));
  }
  row.castShadow = true;
  chunks.addStatic('posts', row, { cullInstances: 'perPass' });
  const slice = (x, end = x) => new Box3(new Vector3(x, -1, -1), new Vector3(end + 1, 1, 1));
  const { instanceMatrix, instanceColor } = row;
  const ranges = (start, count) => {
    // Only translation X and red differ at either end of the pending span.
    assert.deepEqual(instanceMatrix.updateRanges, [{ start: start * 16 + 12, count: (count - 1) * 16 + 1 }]);
    assert.deepEqual(instanceColor.updateRanges, [{ start: start * 3, count: (count - 1) * 3 + 1 }]);
  };
  const pass = { camera: new PerspectiveCamera() };
  chunks.update(at(0), slice(0, 10), slice(40), pass);
  ranges(2, 1); // only the shadow tail moved
  const version = instanceMatrix.version;
  chunks.update(at(0), slice(0, 10), null, pass);
  assert.equal(instanceMatrix.version, version); // shortening needs no upload
  chunks.update(at(30), slice(30), null, pass);
  ranges(0, 3); // the previous tail has not reached the GPU yet
  instanceMatrix.clearUpdateRanges();
  instanceColor.clearUpdateRanges();
  chunks.update(at(30), slice(30), slice(0), pass);
  ranges(1, 1);
  assert.equal(instanceMatrix.getComponent(1, 12), 0);
  assert.equal(instanceColor.getX(1), 0);
});

test('instance uploads compare displaced sources and skip identical colours', () => {
  const row = new InstancedMesh(new BoxGeometry(), undefined, 3);
  for (let i = 0; i < 3; i++) {
    row.setMatrixAt(i, new Matrix4().makeScale(i + 1, 1, 1).setPosition(i * 10, 0, 0));
    row.setColorAt(i, new Color(1, 0, i ? 1 : 0));
  }
  const update = staticInstances(row);
  const draw = x => update(new Box3(new Vector3(x, -1, -1), new Vector3(x, 1, 1)));
  const { instanceMatrix, instanceColor } = row;
  draw(10);
  assert.deepEqual(instanceMatrix.updateRanges, [{ start: 0, count: 13 }]);
  assert.deepEqual(instanceColor.updateRanges, [{ start: 2, count: 1 }]);
  instanceColor.clearUpdateRanges();
  const version = instanceColor.version;
  draw(20); // Slot zero now holds source 1, whose colour matches source 2.
  assert.equal(instanceColor.version, version);
  assert.deepEqual(instanceColor.updateRanges, []);
  draw(0);
  assert.deepEqual(instanceColor.updateRanges, [{ start: 2, count: 1 }]);
});

test('empty instance batches leave the render list and return for either camera or sun', () => {
  const chunks = new CityChunks(new Group(), []);
  const row = new InstancedMesh(new BoxGeometry(), undefined, 2);
  row.castShadow = true;
  row.setMatrixAt(1, new Matrix4().makeTranslation(20, 0, 0));
  chunks.addStatic('row', row, { cullInstances: 'perPass' });
  const slice = x => new Box3(new Vector3(x, -1, -1), new Vector3(x + 1, 1, 1));
  // The gap intersects the chunk bounds but neither individual instance.
  chunks.update(at(10), slice(10));
  assert.equal(row.visible, false);
  chunks.update(at(10), slice(10), slice(20));
  assert.equal(row.visible, true);
  assert.equal(row.count, 1);
  assert.equal(row.instanceMatrix.array[12], 20);
  chunks.update(at(10), slice(10));
  assert.equal(row.visible, false);
  chunks.update(at(0), slice(0));
  assert.equal(row.visible, true);
  assert.equal(row.instanceMatrix.array[12], 0);
});

test('empty instance culling preserves hidden siblings, children and custom hooks', () => {
  const chunks = new CityChunks(new Group(), []);
  const batch = () => new InstancedMesh(new BoxGeometry(), undefined, 1);
  const plain = batch(), hidden = batch(), parent = batch(), render = batch(), shadow = batch();
  hidden.visible = false;
  parent.add(new Mesh(new BoxGeometry().translate(10, 0, 0)));
  render.onBeforeRender = () => {};
  shadow.onAfterShadow = () => {};
  const row = new Group().add(plain, hidden, parent, render, shadow);
  chunks.addStatic('row', row, { cullInstances: 'perPass' });
  chunks.update(at(10), new Box3(new Vector3(9, -1, -1), new Vector3(11, 1, 1)));
  assert.deepEqual(row.children.map(m => m.visible), [false, false, true, true, true]);
  chunks.update(at(0));
  assert.deepEqual(row.children.map(m => m.visible), [true, false, true, true, true]);
});

test('static chunks use their measured world box directly for culling', t => {
  const parent = new Group();
  parent.position.x = 20;
  const chunks = new CityChunks(parent, []);
  const measure = t.mock.method(Box3.prototype, 'setFromObject');
  chunks.addStatic('panel', new Mesh(new BoxGeometry(2, 4, 6)), { rangePadding: 1 });
  const box = measure.mock.calls[0].result;
  assert.deepEqual(box.min.toArray(), [18, -3, -4]);
  assert.deepEqual(box.max.toArray(), [22, 3, 4]);
  let tested;
  chunks.update(at(20), { intersectsBox(b) { tested = b; return true; } });
  assert.equal(tested, box);
});

test('run bounds preserve each axis and keep singleton tails independent', () => {
  const boxes = [
    new Box3(new Vector3(-7, 2, 1), new Vector3(3, 9, 2)),
    new Box3(new Vector3(1, -5, 0), new Vector3(8, 3, 4)),
    new Box3(new Vector3(0, 1, -6), new Vector3(2, 6, 10)),
    new Box3(),
    new Box3(new Vector3(20, 30, 40), new Vector3(21, 31, 41)),
  ];
  const [full, tail] = runBounds(boxes, 4);
  assert.deepEqual(full.min.toArray(), [-7, -5, -6]);
  assert.deepEqual(full.max.toArray(), [8, 9, 10]);
  assert.deepEqual(tail, boxes[4]);
  assert.notEqual(tail.min, boxes[4].min);
  assert.notEqual(tail.max, boxes[4].max);
  assert.deepEqual(boxes[0].min.toArray(), [-7, 2, 1]);
  assert.deepEqual(boxes[0].max.toArray(), [3, 9, 2]);
});

test('static bounds combine the outermost range boxes including partial tails', t => {
  const union = t.mock.method(Box3.prototype, 'union');
  for (const [count, regular, compact] of [[5, 5, 5], [17, 2, 3], [257, 2, 5]]) {
    const positions = [];
    for (let i = 0; i < count; i++) {
      const x = i === count - 1 ? 300 : i === 2 ? -50 : 0;
      positions.push(x, 0, 0, x + 1, 0, 0, x, 1, 0);
    }
    for (const cullRanges of [true, 'compact']) {
      const parent = new Group(), chunks = new CityChunks(parent, []);
      parent.position.x = 10;
      const mesh = new Mesh(new BufferGeometry().setAttribute('position', new Float32BufferAttribute(positions, 3)));
      chunks.addStatic('row', mesh, { cameraOnly: true, cullRanges, rangeSize: 1, rangePadding: 2 });
      const { box } = chunks.chunks.get('row');
      assert.deepEqual(box.min.toArray(), [-42, -2, -2]);
      assert.deepEqual(box.max.toArray(), [313, 3, 2]);
      const merges = union.mock.calls.filter(call => call.this === box).length;
      assert.equal(merges, cullRanges === 'compact' ? compact : regular);
    }
  }
});

test('procedural groups keep build order and use world bounds for camera and shadow cuts', async () => {
  const parent = new Group(), fittings = group('fittings');
  parent.position.x = 100;
  fittings.position.set(4, 2, 0);
  const posts = new InstancedMesh(new BoxGeometry(2, 2, 2), undefined, 2);
  posts.setMatrixAt(1, new Matrix4().makeTranslation(20, 0, 0));
  fittings.add(posts);
  const chunks = new CityChunks(parent, []);
  parent.add(group('before'));
  chunks.addStatic('posts', fittings, { cullInstances: true });
  parent.add(group('after'));
  assert.equal(chunks.get('posts').group, fittings);
  assert.throws(() => chunks.addStatic('posts', posts.clone()), /Invalid city chunk/);
  assert.throws(() => chunks.addStatic('again', fittings), /already attached/);
  await chunks.prefetch();
  await chunks.preload();
  assert.deepEqual(visible(parent), ['before', 'fittings', 'after']);
  const slice = x => new Box3(new Vector3(x, 2, 0), new Vector3(x + 1, 3, 1));
  chunks.update(at(4), slice(4));
  assert.equal(fittings.visible, false);
  chunks.update(at(4), slice(4), slice(124));
  assert.equal(fittings.visible, true);
  assert.equal(posts.count, 1);
  assert.equal(posts.instanceMatrix.array[12], 20);
  chunks.update(at(104), slice(104));
  assert.equal(posts.count, 1);
  assert.equal(posts.instanceMatrix.array[12], 0);
  chunks.update(at(104));
  assert.equal(posts.count, 2);
});

test('long instance batches skip offscreen blocks and retain individual casters and the partial tail', () => {
  const chunks = new CityChunks(new Group(), []);
  const count = 2403, tail = (count - 1) * 2;
  const posts = new InstancedMesh(new BoxGeometry(), undefined, count);
  for (let i = 0; i < posts.count; i++) posts.setMatrixAt(i, new Matrix4().makeTranslation(i * 2, 0, 0));
  chunks.addStatic('posts', posts, { cullInstances: true });
  let tests = 0;
  const slice = x => ({
    intersectsBox(box) {
      tests++;
      return box.min.x <= x && box.max.x >= x;
    },
  });
  const positions = () => Array.from({ length: posts.count }, (_, i) => posts.instanceMatrix.array[16 * i + 12]);
  chunks.update(at(tail), slice(tail), slice(12));
  assert.deepEqual(positions(), [12, tail]);
  assert.ok(tests < 300, 'reject distant blocks before testing their runs');
  chunks.update(at(200), slice(200));
  assert.deepEqual(positions(), [200]);
  chunks.update(at(0));
  assert.deepEqual(positions(), Array.from({ length: count }, (_, i) => i * 2));
});

test('each pass skips runs and instances in blocks outside its own frustum', () => {
  const chunks = new CityChunks(new Group(), []);
  const posts = new InstancedMesh(new BoxGeometry(), undefined, 96);
  posts.castShadow = true;
  for (let i = 0; i < posts.count; i++) posts.setMatrixAt(i, new Matrix4().makeTranslation(i * 10, 0, 0));
  chunks.addStatic('posts', posts, { cullInstances: 'perPass' });
  const slice = x => ({
    members: [], runs: [],
    intersectsBox(box) {
      const width = box.max.x - box.min.x;
      if (width === 1) this.members.push(box.min.x + 0.5);
      if (width === 71) this.runs.push(box.min.x + 0.5); // eight unit posts at 10 m intervals
      return box.min.x <= x && x <= box.max.x;
    },
  });
  const camera = new PerspectiveCamera(), view = slice(950), shadow = slice(0);
  chunks.update(at(950), view, shadow, { camera });
  assert.ok(view.runs.includes(880) && !view.runs.includes(0));
  assert.ok(shadow.runs.includes(0) && !shadow.runs.includes(880));
  assert.ok(view.members.includes(950) && !view.members.includes(0));
  assert.ok(shadow.members.includes(0) && !shadow.members.includes(940));
  const positions = () => Array.from({ length: posts.count }, (_, i) => posts.instanceMatrix.getComponent(i, 12));
  assert.deepEqual(positions(), [950, 0]);
  posts.onBeforeRender(null, null, camera);
  assert.deepEqual(positions(), [950]);
  posts.onAfterRender(null, null, camera);
  assert.deepEqual(positions(), [950, 0]);
  chunks.update(at(10), slice(10), slice(0), { camera }); // both passes touch the same run
  assert.deepEqual(positions(), [10, 0]);
});

function countCameraPlanes(chunks) {
  let checks = 0;
  const update = chunks.update.bind(chunks);
  chunks.update = (position, view, ...rest) => {
    for (const plane of view.planes) {
      const distance = plane.distanceToPoint.bind(plane);
      plane.distanceToPoint = point => { checks++; return distance(point); };
    }
    chunks.update = update;
    update(position, view, ...rest);
  };
  return () => checks;
}

test('watched chunk boxes reuse visible and hidden results while new chunks still get tested', async () => {
  const scene = new Scene(), camera = new PerspectiveCamera(), light = new DirectionalLight();
  const chunks = new CityChunks(scene, [{
    id: 'late', bounds: { ...bounds, minY: -1, maxY: 1 }, loadWithin: 10,
    proxy: group('proxy'), load: async () => ({}), build: () => ({ group: group('ready') }),
  }]);
  const wall = new Mesh(new BoxGeometry());
  wall.position.x = 20;
  chunks.addStatic('wall', wall);
  const stop = chunks.watch(scene, camera, light);
  const checks = countCameraPlanes(chunks);
  const draw = () => {
    const before = checks();
    scene.onBeforeRender(null, scene, camera);
    return checks() - before;
  };
  camera.position.z = 5;
  camera.updateMatrixWorld();
  light.castShadow = true;
  aimSun(light, 0);
  assert.ok(draw() > 6);
  assert.deepEqual(visible(scene), ['proxy']);
  await setImmediate();
  assert.equal(draw(), 0);
  assert.deepEqual(visible(scene), ['ready']);
  const added = new Mesh(new BoxGeometry());
  added.position.x = 40;
  chunks.addStatic('added', added);
  assert.ok(draw() > 0);
  assert.equal(added.visible, false);
  assert.equal(draw(), 0);
  aimSun(light, 20);
  assert.equal(draw(), 0, 'moving the sun reuses both camera hits and misses');
  assert.equal(wall.visible, true);
  assert.equal(added.visible, false);
  chunks.update(at(0));
  assert.equal(added.visible, true);
  assert.ok(draw() > 0);
  assert.equal(added.visible, false);
  stop();
});

test('camera moves reuse both hits and misses for a fixed chunk shadow frustum', () => {
  const scene = new Scene(), camera = new PerspectiveCamera(), light = new DirectionalLight();
  const chunks = new CityChunks(scene, []);
  for (const x of [20, 40]) {
    const mesh = new Mesh(new BoxGeometry());
    mesh.position.x = x;
    mesh.name = String(x);
    chunks.addStatic(mesh.name, mesh);
  }
  light.castShadow = true;
  aimSun(light, 20);
  let checks = 0;
  for (const plane of light.shadow.getFrustum().planes) {
    const distance = plane.distanceToPoint.bind(plane);
    plane.distanceToPoint = point => { checks++; return distance(point); };
  }
  const draw = (x, expected) => {
    camera.position.set(x, 0, 5);
    camera.updateMatrixWorld();
    checks = 0;
    scene.onBeforeRender(null, scene, camera);
    assert.deepEqual(visible(scene), expected);
    return checks;
  };
  let stop = chunks.watch(scene, camera, light);
  assert.ok(draw(0, ['20']) > 0);
  assert.equal(draw(1, ['20']), 0);
  assert.equal(draw(40, ['20', '40']), 0);
  assert.equal(draw(0, ['20']), 0);
  light.visible = false;
  draw(0, []);
  light.visible = true;
  aimSun(light, 40);
  assert.ok(draw(1, ['40']) > 0);
  aimSun(light, 20);
  assert.ok(draw(2, ['20']) > 0);
  // The cached light hit skips the new camera test for 20. Once the sun
  // moves on, the camera now sees that box and must keep it visible.
  assert.equal(draw(20, ['20']), 0);
  aimSun(light, 40);
  assert.ok(draw(20, ['20', '40']) > 0);
  stop();
  aimSun(light, 20);
  stop = chunks.watch(scene, camera, light);
  assert.ok(draw(2, ['20']) > 0);
  stop();
});

test('each chunk remembers independent camera and light misses without retaining visibility', () => {
  const scene = new Scene(), chunks = new CityChunks(scene, []);
  for (const x of [-10, 10]) {
    const mesh = new Mesh(new BoxGeometry());
    mesh.name = String(x);
    mesh.position.x = x;
    chunks.addStatic(mesh.name, mesh);
  }
  let checks = 0;
  function slab(left, right) {
    const view = new Frustum();
    for (const plane of view.planes) {
      plane.setComponents(0, 1, 0, 100);
      const distance = plane.distanceToPoint.bind(plane);
      plane.distanceToPoint = point => { checks++; return distance(point); };
    }
    view.planes[left].setComponents(1, 0, 0, 1);
    view.planes[right].setComponents(-1, 0, 0, 1);
    return view;
  }
  const view = slab(4, 5), sun = slab(2, 3);
  chunks.update(at(0), view, sun);
  assert.deepEqual(visible(scene), []);
  checks = 0;
  view.planes[4].constant = 2;
  sun.planes[3].constant = 2;
  chunks.update(at(1), view, sun);
  assert.equal(checks, 4, 'one plane per chunk for each frustum');
  assert.deepEqual(visible(scene), []);
  view.planes[5].constant = 11;
  sun.planes[2].constant = 11;
  chunks.update(at(2), view, sun);
  assert.deepEqual(visible(scene), ['-10', '10']);
  chunks.update(at(2), view);
  assert.deepEqual(visible(scene), ['10']);
});

test('rejected groups skip containment checks and surviving groups pass on only crossing planes', () => {
  const view = new Frustum().setFromProjectionMatrix(new Matrix4().makeOrthographic(-2, 2, 2, -2, 1, 10));
  let checks = 0;
  for (const plane of view.planes) {
    const distance = plane.distanceToPoint.bind(plane);
    plane.distanceToPoint = point => { checks++; return distance(point); };
  }
  const box = new Box3(new Vector3(-1, -1, 0), new Vector3(1, 1, 1));
  assert.equal(clipMask(view, box, ALL_PLANES), -1);
  assert.equal(checks, 6, 'only the farthest corner is needed before near-plane rejection');
  box.min.z = -3;
  const mask = clipMask(view, box, ALL_PLANES);
  assert.equal(mask, 1 << 5);
  box.max.z = -1;
  assert.equal(clipMask(view, box, mask), 0);
  assert.equal(clipMask(view, box, mask, true), mask);
});

test('instance blocks inherit crossing camera planes without clipping shadow-only posts', () => {
  const scene = new Scene(), camera = new PerspectiveCamera(90, 1, 1, 100);
  const chunks = new CityChunks(scene, []);
  const posts = new InstancedMesh(new BoxGeometry(), undefined, 131);
  posts.castShadow = true;
  const xs = [];
  for (let i = 0; i < posts.count; i++) {
    const x = i % 2 === 0 ? 0 : i < 64 ? 12 : -12;
    xs.push(x);
    posts.setMatrixAt(i, new Matrix4().makeTranslation(x, 0, -10));
  }
  chunks.addStatic('posts', posts, { cullInstances: 'perPass' });
  const sun = new Box3(new Vector3(11, -1, -11), new Vector3(13, 1, -9));
  const stop = chunks.watch(scene, camera, sun);
  const checks = countCameraPlanes(chunks);
  const positions = () => Array.from({ length: posts.count }, (_, i) => posts.instanceMatrix.getComponent(i, 12));
  for (const x of [0, -12, 12, 0]) {
    camera.position.x = x;
    camera.updateMatrixWorld();
    const before = checks();
    scene.onBeforeRender(null, scene, camera);
    const visible = xs.filter(p => p === x);
    const casters = xs.filter(p => p !== x && p === 12);
    posts.onBeforeRender(null, scene, camera);
    assert.deepEqual(positions(), visible);
    posts.onAfterRender(null, scene, camera);
    assert.deepEqual(positions(), [...visible, ...casters]);
    assert.ok(checks() - before < 2 * xs.length, 'only one camera plane per post plus group checks');
  }
  stop();
});

test('instance culling keeps separate camera and light rejection hints at each scale', () => {
  const camera = new PerspectiveCamera();
  const slice = near => new Frustum().setFromProjectionMatrix(new Matrix4().makeOrthographic(-2, 2, 2, -2, near, near + 10));
  const front = slice(1), back = slice(30);
  let checks = 0;
  for (const plane of [...front.planes, ...back.planes]) {
    const distance = plane.distanceToPoint.bind(plane);
    plane.distanceToPoint = point => { checks++; return distance(point); };
  }
  // The middle posts miss the front view's far plane and the back
  // view's near plane. Repeat with individual posts, runs and blocks.
  for (const size of [1, 8, 64]) {
    const chunks = new CityChunks(new Group(), []);
    const posts = new InstancedMesh(new BoxGeometry(), undefined, 8 * size);
    posts.castShadow = true;
    for (let i = 0; i < posts.count; i++) {
      const z = i < 6 * size ? -20 : i < 7 * size ? -35 : -5;
      posts.setMatrixAt(i, new Matrix4().makeTranslation(0, 0, z));
    }
    chunks.addStatic('posts', posts, { cullInstances: 'perPass' });
    for (const [view, light, visibleZ, casterZ] of [[front, back, -5, -35], [back, front, -35, -5]]) {
      checks = 0;
      chunks.update(at(0), view, light, { camera });
      assert.ok(checks < 60, 'adjacent misses should need one check per pass');
      posts.onBeforeRender(null, null, camera);
      assert.equal(posts.count, size);
      assert.equal(posts.instanceMatrix.getComponent(0, 14), visibleZ);
      posts.onAfterRender(null, null, camera);
      assert.equal(posts.count, 2 * size);
      assert.equal(posts.instanceMatrix.getComponent(size, 14), casterZ);
    }
  }
});

test('large instance batches resolve camera and sun planes once above their blocks', () => {
  const chunks = new CityChunks(new Group(), []);
  const posts = new InstancedMesh(new BoxGeometry(), undefined, 1025);
  posts.castShadow = true;
  for (let i = 0; i < posts.count; i++) {
    posts.setMatrixAt(i, new Matrix4().makeTranslation(i < 512 ? 0 : 12, 0, -10));
  }
  const neighbor = new Mesh(new BoxGeometry());
  neighbor.position.set(50, 0, -10);
  chunks.addStatic('posts', new Group().add(posts, neighbor), { cullInstances: 'perPass' });
  const camera = new PerspectiveCamera(), view = new Frustum(), sun = new Frustum();
  let checks = 0;
  for (const plane of [...view.planes, ...sun.planes]) {
    const distance = plane.distanceToPoint.bind(plane);
    plane.distanceToPoint = point => { checks++; return distance(point); };
  }
  const aim = (f, x) => f.setFromProjectionMatrix(new Matrix4().makeOrthographic(x - 8, x + 8, 2, -2, 1, 30));
  aim(view, 12);
  aim(sun, 0);
  chunks.update(at(12), view, sun, { camera });
  assert.ok(checks < 80, 'each block only needs the planes crossing its batch');
  assert.equal(posts.count, 1025);
  posts.onBeforeRender(null, null, camera);
  assert.equal(posts.count, 513);
  assert.equal(posts.instanceMatrix.getComponent(0, 12), 12);
  posts.onAfterRender(null, null, camera);
  assert.equal(posts.instanceMatrix.getComponent(513, 12), 0);
  aim(view, 50); // Only the neighboring mesh keeps the chunk in view.
  aim(sun, 50);
  chunks.update(at(50), view, sun, { camera });
  assert.equal(posts.count, 0);
  assert.equal(posts.visible, false);
  aim(view, 6);
  checks = 0;
  chunks.update(at(6), view, sun, { camera });
  assert.equal(checks, 18, 'the whole batch fits the camera and needs no shadow tests');
  assert.equal(posts.visible, true);
  assert.equal(posts.count, 1025);
  assert.equal(posts.instanceMatrix.getComponent(0, 12), 0);
});

test('camera and sun test a final instance or run once and retain it in the batch bounds', () => {
  const prefix = 512; // Eight full blocks before the partial block.
  for (const extra of [1, 5]) {
    const count = prefix + extra;
    const posts = new InstancedMesh(new BoxGeometry(), undefined, count);
    for (let i = 0; i < count; i++) posts.setMatrixAt(i, new Matrix4().makeTranslation(i * 2, 0, 0));
    const update = staticInstances(posts, null, true);
    const tail = (count - 1) * 2, camera = new PerspectiveCamera();
    const slice = x => ({
      tests: [],
      clipBox(box, mask, leaf) {
        if (box.min.x === prefix * 2 - 0.5 && box.max.x === tail + 0.5) this.tests.push(leaf);
        return box.min.x <= x && x <= box.max.x ? mask : -1;
      },
    });
    for (const [front, back] of [[0, tail], [tail, 0]]) {
      const view = slice(front), sun = slice(back);
      update(view, sun, at(front), { camera });
      posts.onBeforeRender(null, null, camera);
      assert.equal(posts.count, 1);
      assert.equal(posts.instanceMatrix.getComponent(0, 12), front);
      posts.onAfterRender(null, null, camera);
      assert.equal(posts.count, 2);
      assert.equal(posts.instanceMatrix.getComponent(1, 12), back);
      assert.deepEqual((front === tail ? view : sun).tests, [extra === 1]);
    }
  }
});

function watchPostRow(xs) {
  const scene = new Scene(), camera = new PerspectiveCamera(), light = new DirectionalLight();
  const chunks = new CityChunks(scene, []);
  const posts = new InstancedMesh(new BoxGeometry(), undefined, xs.length);
  posts.castShadow = light.castShadow = true;
  xs.forEach((x, i) => posts.setMatrixAt(i, new Matrix4().makeTranslation(x, 0, 0)));
  chunks.addStatic('posts', posts, { cullInstances: 'perPass' });
  const stop = chunks.watch(scene, camera, light);
  const cameraChecks = countCameraPlanes(chunks);
  let checks = 0;
  for (const plane of light.shadow.getFrustum().planes) {
    const distance = plane.distanceToPoint.bind(plane);
    plane.distanceToPoint = point => { checks++; return distance(point); };
  }
  const positions = () => Array.from({ length: posts.count }, (_, i) => posts.instanceMatrix.getComponent(i, 12));
  const draw = (x, sunX) => {
    camera.position.set(x, 0, 5);
    camera.updateMatrixWorld();
    aimSun(light, sunX);
    checks = 0;
    scene.onBeforeRender(null, scene, camera);
    const visible = xs.filter(p => Math.abs(p - x) < 2);
    posts.onBeforeRender(null, scene, camera);
    assert.deepEqual(positions(), visible);
    posts.onAfterRender(null, scene, camera);
    const casters = light.castShadow ? xs.filter(p => p === sunX && Math.abs(p - x) >= 2) : [];
    assert.deepEqual(positions(), [...visible, ...casters]);
    return checks;
  };
  return { draw, light, cameraChecks, stop };
}

test('instance blocks and runs reuse the fixed frustum when only the camera or light moves', t => {
  const xs = Array.from({ length: 128 }, (_, i) => i >= 64 ? 40 : i < 32 ? 0 : 20);
  const { draw, light, cameraChecks, stop } = watchPostRow(xs);
  assert.ok(draw(0, 20) > 0);
  const clears = t.mock.method(Int8Array.prototype, 'fill');
  assert.equal(draw(1, 20), 0);
  assert.ok(draw(40, 20) > 0, 'previously camera-contained runs still need a light test');
  assert.equal(draw(41, 20), 0);
  assert.equal(clears.mock.callCount(), 0, 'camera movement overwrites reachable masks without clearing them');
  clears.mock.restore();
  const before = cameraChecks();
  assert.ok(draw(41, 0) > 0, 'a moved light must replace both hits and misses');
  assert.equal(cameraChecks(), before, 'a light move reuses the camera masks');
  assert.equal(draw(40, 0), 0);
  light.castShadow = false;
  draw(0, 20);
  light.castShadow = true;
  draw(0, 20);
  const restored = cameraChecks();
  draw(0, 40);
  assert.equal(cameraChecks(), restored, 'use the camera pose reached while shadows were off');
  stop();
});

test('crossing runs reuse shadow hits and misses by source instance across camera repacks', () => {
  for (const length of [6, 17]) {
    const { draw, stop } = watchPostRow(Array.from({ length }, (_, i) => (i % 3) * 20));
    assert.ok(draw(10, 10) > 0);
    assert.equal(draw(0, 10), 0, 'an empty draw still cached the shadow misses');
    assert.ok(draw(0, 20) > 0);
    assert.equal(draw(1, 20), 0);
    assert.ok(draw(40, 20) > 0, 'newly offscreen posts still need a light test');
    assert.equal(draw(0, 20), 0);
    assert.ok(draw(0, 40) > 0, 'the light moved across the same runs');
    assert.equal(draw(1, 40), 0);
    stop();
  }
});

test('a fixed light can miss a whole crossing run without losing untested or shadow-only casters', () => {
  const { draw, stop } = watchPostRow([
    -20, 20, -20, 20, -20, 20, -20, 20, // light at zero falls in the gap
    -20, 0, 20, 20, 20, 20, 20, 20,
  ]);
  draw(0, 0); // the camera hit at zero has not been tested against the light
  draw(10, 0); // only a shadow caster remains
  draw(-10, 0);
  draw(20, 0); // the camera can still see members of the first run
  draw(20, -20); // moving the light invalidates the cached miss
  draw(10, -20);
  stop();
});

test('a clipped run of shadow-only hits survives camera cuts and follows a moving light', () => {
  const { draw, light, stop } = watchPostRow([...Array(8).fill(0), 0, 20, 0, 0]);
  // Every box in the first run straddles the light's left plane. The
  // second run has a miss initially hidden from light tests by the camera.
  light.shadow.camera.left = 0;
  light.shadow.camera.updateProjectionMatrix();
  draw(20, 0);
  draw(10, 0);
  draw(0, 0);
  draw(10, 20);
  stop();
});

test('moving casters preserve camera order across gaps and a fully visible run', () => {
  const gap = Array.from({ length: 16 }, (_, i) => i % 2 ? 20 : -20);
  const xs = [...gap, ...Array(8).fill(0), ...gap, 1, 0, 20, -20];
  const { draw, stop } = watchPostRow(xs);
  draw(0, 20);
  draw(0, -20);
  draw(0, 40);
  draw(0, 20);
  draw(20, 40);
  draw(20, -20);
  stop();
});

test('a moving light preserves camera order across contained blocks and a short final block', () => {
  const { draw, stop } = watchPostRow([
    ...Array(64).fill(-20),
    ...Array(64).fill(0),
    ...Array.from({ length: 64 }, (_, i) => i % 2 ? 20 : 0),
    ...Array(13).fill(0),
  ]);
  draw(0, -20);
  draw(0, 20);
  draw(0, 40);
  draw(0, -20);
  draw(20, 0); // after a cut the previously contained blocks cast shadows
  draw(20, -20);
  stop();
});

test('fixed camera counts carry across clipped runs missed by a moving light', () => {
  const xs = [
    0, -20, 1, -20, -20, 0, -20, -20,
    20, 0, 20, 0, 20, 1, 20, 0,
    0, 40, 0, 40, 0, 40, 0, 40,
    0, // no run box, so the inherited camera mask is still plane bits
  ];
  const { draw, stop } = watchPostRow(xs);
  draw(0, -20);
  draw(0, 40);
  draw(0, 20);
  draw(0, -20);
  draw(40, 20);
  draw(40, -20);
  stop();
});

test('a fixed camera skips shadow tests for a clipped but fully submitted run after a gap', () => {
  const row = new InstancedMesh(new BoxGeometry(), undefined, 25);
  // The first run is offscreen, the second straddles the left plane,
  // and the third has one caster missing from the camera list.
  for (let i = 0; i < row.count; i++) {
    row.setMatrixAt(i, new Matrix4().makeTranslation(i < 8 ? 40 : i === 16 ? 20 : 0, 0, -5));
  }
  const update = staticInstances(row, null, true);
  const view = new Frustum().setFromProjectionMatrix(new Matrix4().makeOrthographic(0, 2, 2, -2, 1, 10));
  const pass = { view, visibilityRevision: 1, cameraChangedAt: 1 };
  const sun = new Box3(new Vector3(39, -1, -6), new Vector3(41, 1, -4));
  update(view, sun, at(0), pass);
  assert.equal(row.count, 24);
  sun.translate(new Vector3(-20, 0, 0));
  const tested = [];
  sun.intersectsBox = box => {
    tested.push(box.max.x);
    return Box3.prototype.intersectsBox.call(sun, box);
  };
  pass.visibilityRevision++;
  update(view, sun, at(0), pass);
  assert.ok(!tested.includes(0.5), 'all eight clipped posts are already in the camera list');
  assert.equal(row.count, 17);
  assert.equal(row.instanceMatrix.getComponent(16, 12), 20, 'keep the missing post in the shadow tail');
  view.setFromProjectionMatrix(new Matrix4().makeOrthographic(39, 41, 2, -2, 1, 10));
  pass.cameraChangedAt = ++pass.visibilityRevision;
  update(view, sun, at(40), pass);
  assert.equal(row.count, 9, 'a camera cut invalidates the full run');
  assert.equal(row.instanceMatrix.getComponent(8, 12), 20);
});

test('moving sun skips resolved instance planes independently of the camera', () => {
  const chunks = new CityChunks(new Group(), []);
  const posts = new InstancedMesh(new BoxGeometry(), undefined, 131);
  posts.castShadow = true;
  // A solid block, a block straddling the sun's edge, then a short camera-visible tail.
  const xs = Array.from({ length: posts.count }, (_, i) => i >= 128 ? 30 : i < 64 || i % 2 ? 0 : 12);
  xs.forEach((x, i) => posts.setMatrixAt(i, new Matrix4().makeTranslation(x, 0, -10)));
  chunks.addStatic('posts', posts, { cullInstances: 'perPass' });
  const camera = new PerspectiveCamera(), sun = new Frustum();
  const view = new Box3(new Vector3(29, -1, -11), new Vector3(31, 1, -9));
  let checks = 0;
  for (const plane of sun.planes) {
    const distance = plane.distanceToPoint.bind(plane);
    plane.distanceToPoint = point => { checks++; return distance(point); };
  }
  const positions = () => Array.from({ length: posts.count }, (_, i) => posts.instanceMatrix.getComponent(i, 12));
  for (const x of [0, 12, -10.25, 0]) {
    sun.setFromProjectionMatrix(new Matrix4().makeOrthographic(x - 10, x + 10, 3, -3, 1, 30));
    checks = 0;
    chunks.update(at(30), view, sun, { camera });
    const casters = xs.filter(p => Math.abs(p - x) <= 10.5);
    assert.deepEqual(positions(), [30, 30, 30, ...casters]);
    posts.onBeforeRender(null, null, camera);
    assert.deepEqual(positions(), [30, 30, 30]);
    posts.onAfterRender(null, null, camera);
    assert.ok(checks < 2 * xs.length, 'only crossing shadow planes need further tests');
  }
});

test('fully visible instance blocks and runs skip member checks and keep the shadow tail', () => {
  const chunks = new CityChunks(new Group(), []);
  const posts = new InstancedMesh(new BoxGeometry(), undefined, 82);
  posts.castShadow = true;
  for (let i = 0; i < posts.count; i++) posts.setMatrixAt(i, new Matrix4().makeTranslation(i * 2, 0, 0));
  chunks.addStatic('posts', posts, { cullInstances: 'perPass' });
  const camera = new PerspectiveCamera();
  const view = new Box3(new Vector3(-1, -1, -1), new Vector3(145, 1, 1));
  const shadow = new Box3(new Vector3(157, -1, -1), new Vector3(161, 1, 1));
  const tested = [];
  view.intersectsBox = box => {
    tested.push(box.min.x + 0.5);
    return Box3.prototype.intersectsBox.call(view, box);
  };
  // The first block and the next run fit. The camera cuts through the
  // following run and the sun also needs a post from the short final run.
  chunks.update(at(0), view, shadow, { camera });
  assert.ok(!tested.includes(16) && !tested.includes(130) && tested.includes(146));
  const positions = () => Array.from({ length: posts.count }, (_, i) => posts.instanceMatrix.getComponent(i, 12));
  const visible = Array.from({ length: 73 }, (_, i) => i * 2);
  assert.deepEqual(positions(), [...visible, 158, 160]);
  posts.onBeforeRender(null, null, camera);
  assert.deepEqual(positions(), visible);
  posts.onAfterRender(null, null, camera);
  chunks.update(at(160), shadow, view, { camera });
  assert.deepEqual(positions(), [158, 160, ...visible]);
});

function panel() {
  const g = new BufferGeometry();
  // A collapsed triangle between two faces. The second shared corner has
  // a UV seam and must remain distinct even at the far tier.
  g.setAttribute('position', new Float32BufferAttribute([
    0, 0, 0, 1, 0, 0, 0, 1, 0,
    0, 0, 0, 0, 0, 0, 1, 0, 0,
    1, 0, 0, 1, 1, 0, 0, 1, 0,
  ], 3));
  g.setAttribute('uv', new Float32BufferAttribute([
    0, 0, 1, 0, 0, 1,
    0, 0, 0, 0, 1, 0,
    1, 0, 1, 1, 0.01, 1,
  ], 2));
  return g;
}

test('static mesh tiers preserve seams and draw state and omit redundant variants', () => {
  const mesh = new Mesh(panel());
  mesh.position.set(3, -2, 7);
  mesh.receiveShadow = true;
  mesh.renderOrder = -4;
  const { group, mid, far } = staticMeshTiers(mesh);
  assert.equal(group, mesh);
  assert.equal(group.geometry.index, null);
  assert.equal(far, undefined);
  assert.deepEqual([...mid.geometry.index.array], [0, 1, 2, 1, 7, 8]);
  assert.equal(mid.geometry.attributes.uv, group.geometry.attributes.uv);
  assert.equal(mid.material, mesh.material);
  assert.deepEqual(mid.position, mesh.position);
  assert.ok(mid.receiveShadow && mid.renderOrder === mesh.renderOrder);
  mid.geometry.setDrawRange(0, 3);
  assert.equal(group.geometry.drawRange.count, Infinity);
  const partial = new Mesh(panel());
  partial.geometry.setDrawRange(0, 3);
  for (const excluded of [new InstancedMesh(panel(), undefined, 1), new Mesh(panel()).add(new Group()), partial]) {
    assert.deepEqual(staticMeshTiers(excluded), { group: excluded });
  }
});

test('instance LOD keeps exact seams and holds both tiers on outward motion', () => {
  const chunks = new CityChunks(new Group(), []);
  const original = panel(), mesh = new InstancedMesh(original, undefined, 1);
  chunks.addStatic('panel', mesh, { instanceLOD: { midAt: 10, farAt: 20, hysteresis: 2 } });
  const mid = [0, 1, 2, 6, 7, 8], far = [0, 1, 2, 1, 7, 8];
  for (const [distance, indices] of [[0], [12], [13, mid], [11, mid], [22, mid], [23, far],
    [21, far], [20, mid], [10], [40, far], [0]]) {
    chunks.update(at(-distance));
    if (indices) assert.deepEqual([...mesh.geometry.index.array], indices);
    else assert.equal(mesh.geometry, original);
    assert.equal(mesh.geometry.attributes.uv, original.attributes.uv);
    assert.equal(mesh.count, 1);
  }
  assert.equal(original.index, null);
});

test('a one-time LOD filter leaves camera and shadow culling active on excluded batches', t => {
  const chunks = new CityChunks(new Group(), []);
  const source = panel().setIndex([0, 1, 2, 3, 4, 5, 6, 7, 8]);
  const reads = t.mock.method(source.index, 'getX');
  const fixed = new InstancedMesh(source, undefined, 2);
  fixed.setMatrixAt(1, new Matrix4().makeTranslation(100, 0, 0));
  const compact = new InstancedMesh(panel(), undefined, 1);
  const near = compact.geometry;
  const filter = t.mock.fn(mesh => mesh !== fixed);
  const instanceLOD = { midAt: 10, farAt: 20, hysteresis: 2, returnHysteresis: 3, filter };
  chunks.addStatic('mixed', new Group().add(fixed, compact), { instanceLOD });
  const view = new Box3(new Vector3(-1, -1, -1), new Vector3(2, 2, 1));
  const sun = view.clone().translate(new Vector3(100, 0, 0));
  assert.equal(filter.mock.callCount(), 2);
  chunks.update(at(-30), view);
  assert.equal(fixed.count, 1);
  assert.equal(fixed.geometry, source);
  const far = compact.geometry;
  assert.deepEqual([...far.index.array], [0, 1, 2, 1, 7, 8]);
  chunks.update(at(-18), view, sun);
  assert.equal(fixed.count, 2);
  assert.equal(compact.geometry, far);
  chunks.update(at(-7), view);
  assert.equal(compact.geometry, near);
  assert.equal(filter.mock.callCount(), 2);
  assert.equal(reads.mock.callCount(), 0);
  assert.throws(() => new CityChunks(new Group(), [{
    id: 'bad', bounds, instanceLOD: { ...instanceLOD, filter: true },
  }]), /Invalid instance LOD/);
});

test('per-batch LOD caps retain both margins and never enable a missing tier', () => {
  const chunks = new CityChunks(new Group(), []);
  // A collapsed face, an adjacent match and a separated repeat make
  // all four tiers distinct, even when batches share their source.
  const source = new BufferGeometry().setAttribute('position', new Float32BufferAttribute([
    0, 0, 0, 1, 0, 0, 0, 1, 0,
    0, 0, 0, 0, 0, 0, 1, 0, 0,
    1, 0, 0, 1, 1, 0, 0, 1, 0,
    2, 0, 0, 3, 0, 0, 2, 1, 0,
    0, 0, 0, 1, 0, 0, 0, 1, 0,
  ], 3));
  const mid = new InstancedMesh(source, undefined, 1), far = new InstancedMesh(source, undefined, 1);
  const lod = { midAt: 10, farAt: 20, distantAt: 30, hysteresis: 2, returnHysteresis: 3 };
  chunks.addStatic('mixed', new Group().add(mid, far), {
    instanceLOD: { ...lod, filter: mesh => mesh === mid ? 'mid' : 'far' },
  });
  const onlyMid = new InstancedMesh(source, undefined, 1);
  chunks.addStatic('short', onlyMid, { instanceLOD: { midAt: 10, hysteresis: 2, returnHysteresis: 3, filter: () => 'far' } });
  const levels = levelsThrough(source, 3);
  assert.equal(new Set(levels).size, 4);
  for (const [distance, a, b] of [[0, 0, 0], [12, 0, 0], [13, 1, 1], [22, 1, 1],
    [40, 1, 2], [18, 1, 2], [17, 1, 1], [8, 1, 1], [7, 0, 0]]) {
    chunks.update(at(-distance));
    assert.equal(mid.geometry, levels[a]);
    assert.equal(onlyMid.geometry, levels[a]);
    assert.equal(far.geometry, levels[b]);
  }
});

test('mid-only instance LOD holds both margins without searching adjacent faces', () => {
  const source = panel(), row = new InstancedMesh(source, undefined, 1);
  const lod = { midAt: 10, hysteresis: 2, returnHysteresis: 3 };
  const chunks = new CityChunks(new Group(), []);
  chunks.addStatic('row', row, { instanceLOD: lod });
  const uv = source.attributes.uv, values = uv.array;
  let reads = 0;
  Object.defineProperty(uv, 'array', { get() { reads++; return values; } });
  chunks.update(at(-100));
  const mid = row.geometry;
  assert.deepEqual([...mid.index.array], [0, 1, 2, 6, 7, 8]);
  for (const [distance, expected] of [[8, mid], [7, source], [12, source], [13, mid], [100, mid]]) {
    chunks.update(at(-distance));
    assert.equal(row.geometry, expected);
  }
  assert.equal(reads, 0);
  assert.throws(() => new CityChunks(new Group(), [{
    id: 'invalid', bounds, instanceLOD: { ...lod, distantAt: 30 },
  }]), /Invalid instance LOD/);
});

test('mid-only batches stop measuring distance when no faces collapse', () => {
  const source = new BoxGeometry(), row = new InstancedMesh(source, undefined, 1);
  const update = staticInstances(row, { midAt: 10, hysteresis: 2 });
  update(null, null, at(-100));
  assert.equal(row.geometry, source);
  update(null, null, { get z() { assert.fail('no distinct tier to select'); } });
  assert.equal(row.geometry, source);
});

test('instance LOD defers the index scan through near draws and the outward margin', t => {
  const source = panel().setIndex([0, 1, 2, 2, 2, 6, 6, 7, 8]);
  const reads = t.mock.method(source.index, 'getX');
  const mesh = new InstancedMesh(source, undefined, 1);
  const chunks = new CityChunks(new Group(), []);
  chunks.addStatic('row', mesh, {
    instanceLOD: { midAt: 10, farAt: 20, distantAt: 30, hysteresis: 2, returnHysteresis: 3 },
  });
  for (const distance of [0, 10, 12]) chunks.update(at(-distance));
  assert.equal(reads.mock.callCount(), 0);
  assert.equal(mesh.geometry, source);
  chunks.update(at(-13));
  const mid = mesh.geometry;
  assert.deepEqual([...mid.index.array], [0, 1, 2, 6, 7, 8]);
  chunks.update(at(-8));
  assert.equal(mesh.geometry, mid);
  chunks.update(at(-7));
  assert.equal(mesh.geometry, source);
  chunks.update(at(-40));
  assert.deepEqual([...mesh.geometry.index.array], [0, 1, 2, 1, 7, 8]);
  assert.equal(reads.mock.callCount(), source.index.count);
});

test('a mid-range shadow caster defers adjacent-face reuse through the far hysteresis margin', () => {
  const source = panel();
  const uv = source.attributes.uv, values = uv.array;
  let reads = 0;
  Object.defineProperty(uv, 'array', { get() { reads++; return values; } });
  const row = new InstancedMesh(source, undefined, 2);
  row.setMatrixAt(0, new Matrix4().makeTranslation(100, 0, 0));
  const chunks = new CityChunks(new Group(), []);
  chunks.addStatic('panels', row, {
    instanceLOD: { midAt: 10, farAt: 20, hysteresis: 2, returnHysteresis: 3 },
  });
  const view = new Box3(new Vector3(99, -1, -1), new Vector3(102, 2, 1));
  const sun = view.clone().translate(new Vector3(-100, 0, 0));
  chunks.update(at(-15), view, sun);
  const mid = row.geometry;
  assert.deepEqual([...mid.index.array], [0, 1, 2, 6, 7, 8]);
  chunks.update(at(-22), view, sun);
  assert.equal(row.geometry, mid);
  assert.equal(reads, 0);
  chunks.update(at(-23), view, sun);
  const far = row.geometry, scanned = reads;
  assert.ok(scanned > 0);
  assert.deepEqual([...far.index.array], [0, 1, 2, 1, 7, 8]);
  chunks.update(at(-18), view, sun);
  assert.equal(row.geometry, far);
  chunks.update(at(-17), view, sun);
  assert.equal(row.geometry, mid);
  chunks.update(at(-17), view);
  assert.equal(row.geometry, far);
  assert.equal(reads, scanned);
});

test('hidden instances defer LOD and use nominal thresholds on their first shadow draw', t => {
  const source = panel().setIndex([0, 1, 2, 2, 2, 6, 6, 7, 8]);
  const reads = t.mock.method(source.index, 'getX');
  const mesh = new InstancedMesh(source, undefined, 1);
  const chunks = new CityChunks(new Group(), []);
  chunks.addStatic('row', mesh, {
    cullInstances: 'perPass', instanceLOD: { midAt: 10, farAt: 20, hysteresis: 2 },
  });
  const miss = new Box3(new Vector3(5, -1, -1), new Vector3(6, 1, 1));
  const sun = miss.clone().translate(new Vector3(-5, 0, 0));
  chunks.update(at(-40), miss);
  assert.equal(reads.mock.callCount(), 0);
  chunks.update(at(-11), miss, sun, { camera: new PerspectiveCamera() });
  assert.deepEqual([...mesh.geometry.index.array], [0, 1, 2, 6, 7, 8]);
  assert.equal(reads.mock.callCount(), source.index.count);
});

test('instance LOD writes geometry only on a change and restores a replaced tier', () => {
  const chunks = new CityChunks(new Group(), []);
  const source = panel(), row = new InstancedMesh(source, undefined, 1);
  chunks.addStatic('row', row, {
    instanceLOD: { midAt: 10, farAt: 20, hysteresis: 2, returnHysteresis: 3 },
  });
  let current = source, writes = 0;
  Object.defineProperty(row, 'geometry', {
    get: () => current,
    set(value) { current = value; writes++; },
  });
  for (const distance of [0, 11, 12]) chunks.update(at(-distance));
  assert.equal(writes, 0);
  chunks.update(at(-13));
  const mid = current;
  assert.notEqual(mid, source);
  for (const distance of [22, 11, 8]) chunks.update(at(-distance));
  assert.equal(writes, 1);
  current = source;
  chunks.update(at(-8));
  assert.equal(current, mid);
  assert.equal(writes, 2);
  chunks.update(at(-7));
  assert.equal(current, source);
  assert.equal(writes, 3);
});

test('mid-tier LOD checks each corner X once and rejects only exact position matches', () => {
  const source = new BufferGeometry().setAttribute('position', new Float32BufferAttribute([
    0, 0, 0, 0, 1, 0, 0, 0, 1,
    1, 0, 0, 1, 0, 0, 2, 1, 0,
    2, 1, 0, 1, 0, 0, 1, 0, 0,
    1, 0, 0, 2, 1, 0, 1, 0, 0,
  ], 3));
  const position = source.attributes.position;
  const reads = new Set();
  position.array = new Proxy(position.array, {
    get(array, key) {
      if (Number(key) % 3 === 0) {
        assert.ok(!reads.has(key), 'repeated X lookup at offset ' + key);
        reads.add(key);
      }
      return array[key];
    },
  });
  const [, mid] = levelsThrough(source, 1);
  assert.deepEqual([...mid.index.array], [0, 1, 2]);
});

test('non-indexed LOD trims collapsed faces and reserves each width’s restart index', () => {
  for (const [count, Type] of [[255, Uint8Array], [258, Uint16Array], [65535, Uint16Array], [65538, Uint32Array]]) {
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = i;
      positions[i * 3 + 1] = i % 3 === 2 ? 1 : 0;
    }
    positions[3] = 0; // Collapse the first face.
    positions[18] = 3; // The third face can reuse the second face's first corner.
    const source = new BufferGeometry().setAttribute('position', new Float32BufferAttribute(positions, 3));
    const [, mid, far] = compactLevels(source);
    for (const tier of [mid, far]) {
      const indices = tier.index.array;
      assert.equal(indices.constructor, Type);
      assert.equal(indices.length, count - 3);
      assert.deepEqual([...indices.slice(-3)], [count - 3, count - 2, count - 1]);
    }
    assert.deepEqual([...mid.index.array.slice(0, 6)], [3, 4, 5, 6, 7, 8]);
    assert.deepEqual([...far.index.array.slice(0, 6)], [3, 4, 5, 3, 7, 8]);
    assert.equal(source.index, null);
  }
});

test('unindexed LOD preserves the prefix before a late match and follows remapped corners', () => {
  const source = new BufferGeometry().setAttribute('position', new Float32BufferAttribute([
    0, 0, 0, 1, 0, 0, 0, 1, 0,
    2, 0, 0, 3, 0, 0, 2, 1, 0,
    2, 1, 0, 3, 1, 0, 2, 2, 0,
    2, 2, 0, 2, 1, 0, 1, 2, 0,
  ], 3));
  const [, mid, far, distant] = compactLevels(source, true);
  assert.equal(mid, source);
  assert.equal(source.index, null);
  // Corner 10 follows corner 6 back to 5, even after the first remap.
  assert.deepEqual([...far.index.array], [0, 1, 2, 3, 4, 5, 5, 7, 8, 8, 5, 11]);
  assert.equal(distant, far);
});

test('promoting an unindexed mesh keeps the cached far buffer intact', () => {
  const source = new BufferGeometry().setAttribute('position', new Float32BufferAttribute([
    0, 0, 0, 1, 0, 0, 0, 1, 0,
    0, 1, 0, 1, 1, 0, 0, 2, 0,
    0, 0, 0, 2, 0, 0, 2, 1, 0,
  ], 3));
  const [, mid, far] = compactLevels(source);
  const levels = compactLevels(source, true);
  assert.equal(mid, source);
  assert.equal(source.index, null);
  assert.equal(levels[2], far);
  assert.deepEqual(far.index.array, new Uint8Array([0, 1, 2, 2, 4, 5, 6, 7, 8]));
  assert.deepEqual(levels[3].index.array, new Uint8Array([0, 1, 2, 2, 4, 5, 0, 7, 8]));
});

test('indexed LOD preserves the source prefix and winding across collapsed faces', () => {
  const order = [2, 1, 0, 3, 4, 5, 7, 8, 6];
  for (const custom of [false, true]) {
    const raw = custom ? [...order].reverse() : order;
    const source = panel().setIndex(raw);
    if (custom) source.index.getX = i => source.index.array[raw.length - 1 - i];
    const [, mid, far] = compactLevels(source);
    assert.deepEqual([...mid.index.array], [2, 1, 0, 7, 8, 6]);
    assert.deepEqual([...far.index.array], [2, 1, 0, 7, 8, 1]);
    assert.deepEqual([...source.index.array], raw);
  }
  const collapsed = panel().setIndex([3, 4, 5]);
  assert.equal(compactLevels(collapsed)[1].index.count, 0);
  const partial = panel().setIndex([2, 1, 0, 7, 8, 6]);
  partial.index.count = 3;
  assert.equal(compactLevels(partial, true), null, 'unused buffer capacity is not a second face');
});

test('mid-tier LOD packs separated face runs directly into an exact-size index', t => {
  const drop = [3, 4, 5], a = [2, 1, 0], b = [7, 8, 6];
  const order = [...drop, ...a, ...b, ...drop, ...drop, ...a, ...drop];
  const source = panel().setIndex(order);
  const set = t.mock.method(BufferGeometry.prototype, 'setIndex');
  const [, mid] = levelsThrough(source, 1);
  assert.equal(set.mock.callCount(), 1);
  assert.equal(set.mock.calls[0].arguments[0], mid.index, 'no intermediate array for Three to repack');
  assert.deepEqual(mid.index.array, new Uint16Array([...a, ...b, ...a]));
  assert.equal(mid.index.array.buffer.byteLength, 18);
  assert.deepEqual([...source.index.array], order);
});

test('adjacent LOD skips unused coordinates when corners differ in X or Y', () => {
  const source = new BufferGeometry().setAttribute('position', new Float32BufferAttribute([
    0, 0, 0, 1, 0, 0, 2, 1, 0,
    3, 0, 0, 1, 1, 0, 2, 1, 0,
  ], 3));
  levelsThrough(source, 1);
  const position = source.attributes.position;
  const reads = new Set();
  position.array = new Proxy(position.array, {
    get(array, key) {
      reads.add(Number(key));
      return array[key];
    },
  });
  const [, , far] = levelsThrough(source, 2);
  assert.deepEqual([...far.index.array], [0, 1, 2, 3, 4, 2]);
  assert.ok(!reads.has(10) && !reads.has(11), 'no X match for corner 3');
  assert.ok(!reads.has(14), 'no Y match for corner 4');
});

test('adjacent LOD drops matched endpoints even across a UV seam', () => {
  const source = new BufferGeometry().setAttribute('position', new Float32BufferAttribute([
    0, 0, 0, 1, 0, 0, 2, 1, 0,
    2, 1, 0, 0, 0, 0, 3, 1, 0,
  ], 3));
  const uv = new Float32BufferAttribute(new Float32Array(12), 2);
  uv.setX(3, 1); // Same position as corner 2, different texture coordinate.
  source.setAttribute('uv', uv);
  levelsThrough(source, 1);
  const reads = [0, 0, 0], position = source.attributes.position;
  position.array = new Proxy(position.array, {
    get(array, key) {
      if (key === '0' || key === '3' || key === '6') reads[key / 3]++;
      return array[key];
    },
  });
  const [, , far] = levelsThrough(source, 2);
  assert.deepEqual([...far.index.array], [0, 1, 2, 3, 0, 5]);
  assert.deepEqual(reads, [1, 2, 1]);
});

test('adjacent LOD reads each candidate index once before any remap', () => {
  const source = panel().setIndex([0, 1, 2, 1, 7, 8]);
  levelsThrough(source, 1);
  let reads = 0;
  source.index.array = new Proxy(source.index.array, {
    get(array, key) {
      if (key === '2') reads++;
      return array[key];
    },
  });
  const [, , far] = levelsThrough(source, 2);
  assert.equal(far, source); // The UV seam prevents the only possible remap.
  // Corner 2 is loaded once as a target, then at most once per corner of the next face.
  assert.ok(reads <= 4);
});

test('adjacent LOD skips original lookups after trimming an unindexed mesh', () => {
  const source = panel();
  const [, mid] = levelsThrough(source, 1);
  let reads = 0;
  mid.index.array = new Proxy(mid.index.array, {
    get(array, key) {
      if (key === '2') reads++;
      return array[key];
    },
  });
  const [, , far] = levelsThrough(source, 2);
  assert.deepEqual([...far.index.array], [0, 1, 2, 1, 7, 8]);
  // Corner 2 can be checked before the first remap and copied into the
  // prefix. Later comparisons need only the new buffer.
  assert.ok(reads <= 2);
});

test('indexed LOD preserves unchanged corners between remaps and through the last face', t => {
  const order = [2, 0, 1, 4, 5, 3, 6, 7, 8, 11, 10, 9];
  const source = new BufferGeometry().setAttribute('position', new Float32BufferAttribute([
    0, 0, 0, 1, 0, 0, 0, 1, 0,
    1, 0, 0, 2, 0, 0, 1, 1, 0,
    0, 0, 0, 1, 1, 0, 0, 2, 0,
    3, 0, 0, 4, 0, 0, 3, 1, 0,
  ], 3)).setIndex(order);
  const originalScan = t.mock.method(source.index.array, 'includes');
  const [, mid, far] = levelsThrough(source, 2);
  const repeatScan = t.mock.method(far.index.array, 'includes');
  const distant = levelsThrough(source, 3)[3];
  assert.equal(originalScan.mock.callCount(), 1);
  assert.equal(repeatScan.mock.callCount(), 0);
  assert.equal(mid, source);
  assert.deepEqual([...source.index.array], order);
  assert.deepEqual([...far.index.array], [2, 0, 1, 4, 5, 1, 6, 5, 8, 11, 10, 9]);
  assert.deepEqual([...distant.index.array], [2, 0, 1, 4, 5, 1, 0, 5, 8, 11, 10, 9]);
});

test('indexed LOD copies packed corners without narrowing the primitive restart index', () => {
  for (const last of [65534, 65535]) {
    const positions = new Float32Array(65536 * 3);
    positions.set([0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 2, 0]);
    positions[last * 3] = 2;
    const source = new BufferGeometry().setAttribute('position', new Float32BufferAttribute(positions, 3));
    source.setIndex(new Uint16BufferAttribute([0, 1, 2, 3, 4, last], 1));
    const [, mid, far] = compactLevels(source);
    assert.equal(mid, source);
    assert.equal(far.index.array.constructor, last === 65535 ? Uint32Array : Uint16Array);
    assert.deepEqual([...far.index.array], [0, 1, 2, 0, 4, last]);
    assert.deepEqual([...source.index.array], [0, 1, 2, 3, 4, last]);
  }
});

test('building multiple LOD tiers enumerates the source attributes once', () => {
  const source = panel();
  const attrs = source.attributes;
  let scans = 0;
  source.attributes = new Proxy(attrs, {
    ownKeys(target) { scans++; return Reflect.ownKeys(target); },
  });
  const [, mid, far] = compactLevels(source);
  assert.equal(scans, 1);
  assert.notEqual(mid, source);
  assert.notEqual(far, mid);
  for (const tier of [mid, far]) {
    assert.notEqual(tier.attributes, source.attributes);
    assert.equal(tier.attributes.position, attrs.position);
    assert.equal(tier.attributes.uv, attrs.uv);
  }
});

test('staged LOD requests reuse the attribute layout and keep earlier tier lists stable', () => {
  const source = panel();
  let scans = 0;
  source.attributes = new Proxy(source.attributes, {
    ownKeys(target) { scans++; return Reflect.ownKeys(target); },
  });
  const mid = levelsThrough(source, 1);
  const far = levelsThrough(source, 2);
  const distant = levelsThrough(source, 3);
  assert.equal(scans, 1);
  assert.equal(mid.length, 2);
  assert.equal(far.length, 3);
  assert.equal(distant.length, 4);
  assert.equal(levelsThrough(source, 1), mid);
  assert.equal(levelsThrough(source, 2), far);
  assert.equal(distant[1], mid[1]);
  assert.equal(distant[2], far[2]);
  assert.deepEqual([...far[2].index.array], [0, 1, 2, 1, 7, 8]); // Keep the UV seam.
});

test('indexed instance LOD preserves depth and tangent seams when reusing corners', () => {
  const source = new BufferGeometry();
  const tangents = new Float32Array(6 * 4).fill(1);
  tangents[5 * 4 + 3] = -1;
  source.setAttribute('tangent', new Float32BufferAttribute(tangents, 4));
  source.setAttribute('position', new Float32BufferAttribute([
    0, 0, 0, 1, 0, 0, 0, 1, 0,
    0, 0, 1, 1, 0, 0, 0, 1, 0,
  ], 3));
  source.setIndex([0, 1, 2, 3, 4, 5]);
  const row = new InstancedMesh(source, undefined, 1);
  const chunks = new CityChunks(new Group(), []);
  chunks.addStatic('row', row, { instanceLOD: { midAt: 10, farAt: 20, distantAt: 30 } });
  chunks.update(at(-40));
  // Corner 3 differs only in Z, 4 matches exactly and 5 flips handedness.
  assert.deepEqual([...row.geometry.index.array], [0, 1, 2, 3, 1, 5]);
  assert.deepEqual([...source.index.array], [0, 1, 2, 3, 4, 5]);
});

test('instance LOD skips identical tiers and keeps hysteresis at the actual geometry change', () => {
  const chunks = new CityChunks(new Group(), []);
  // Only the far tier changes this box. Mid keeps the original vertices
  // and distant finds no additional matches across the face seams.
  const source = new BoxGeometry().toNonIndexed();
  const row = new InstancedMesh(source, undefined, 8);
  chunks.addStatic('row', row, {
    instanceLOD: { midAt: 10, farAt: 20, distantAt: 30, hysteresis: 2, returnHysteresis: 3 },
  });
  let reads = 0;
  const draw = distance => {
    reads = 0;
    chunks.update({ get x() { reads++; return distance + 0.5; }, z: 0 });
    return row.geometry;
  };
  assert.equal(draw(15), source);
  assert.ok(reads <= 1, 'the first instance already selects the finest distinct geometry');
  assert.equal(draw(22), source);
  const far = draw(23);
  assert.notEqual(far, source);
  assert.equal(draw(40), far);
  assert.equal(draw(18), far);
  assert.equal(draw(17), source);
});

test('return hysteresis holds compact tiers on approach without delaying cuts or first sight', () => {
  const lod = { midAt: 10, farAt: 20, distantAt: 30, hysteresis: 2, returnHysteresis: 3 };
  for (const [tier, edge] of [[1, 10], [2, 20], [3, 30]]) {
    assert.equal(levelAt(edge, undefined, lod), tier - 1);
    assert.equal(levelAt(edge + 1, undefined, lod), tier);
    let previous = tier - 1;
    for (const [offset, expected] of [[2, tier - 1], [3, tier], [-2, tier], [3, tier], [-3, tier - 1]]) {
      previous = levelAt(edge + offset, previous, lod);
      assert.equal(previous, expected);
    }
  }
  assert.equal(levelAt(33, 0, lod), 3);
  assert.equal(levelAt(8, 3, lod), 1);
  assert.equal(levelAt(0, 3, lod), 0);
  for (const returnHysteresis of [-1, 11, NaN, Infinity, null]) {
    assert.throws(() => new CityChunks(new Group(), [{
      id: 'invalid', bounds, instanceLOD: { ...lod, returnHysteresis },
    }]), /Invalid instance LOD/);
  }
});

test('return hysteresis keeps searching past the nominal near boundary for closer shadow casters', () => {
  const chunks = new CityChunks(new Group(), []);
  const source = panel(), row = new InstancedMesh(source, undefined, 2);
  row.setMatrixAt(0, new Matrix4().makeTranslation(0, 9, 0));
  row.setMatrixAt(1, new Matrix4().makeTranslation(0, 7, 0));
  chunks.addStatic('row', row, {
    instanceLOD: { midAt: 10, farAt: 20, includeHeight: true, returnHysteresis: 3 },
  });
  const view = new Box3(new Vector3(-1, 9, -1), new Vector3(2, 10, 1));
  const camera = { x: 0, y: 0, z: 0 };
  chunks.update(at(-40));
  chunks.update(camera, view);
  assert.deepEqual([...row.geometry.index.array], [0, 1, 2, 6, 7, 8]);
  chunks.update(camera, view, view.clone().translate(new Vector3(0, -2, 0)));
  assert.equal(row.count, 2);
  assert.equal(row.geometry, source);
});

test('a stationary shadow caster keeps its LOD across turns and rechecks its range on movement', () => {
  const scene = new Scene(), camera = new PerspectiveCamera(), chunks = new CityChunks(scene, []);
  const source = panel(), row = new InstancedMesh(source, undefined, 3);
  row.setMatrixAt(0, new Matrix4().makeTranslation(0, 0, -30));
  row.setMatrixAt(1, new Matrix4().makeTranslation(0, 0, 7));
  row.setMatrixAt(2, new Matrix4().makeTranslation(-6, 0, -5));
  chunks.addStatic('row', row, {
    cullInstances: 'perPass', instanceLOD: { midAt: 10, farAt: 20, hysteresis: 2, returnHysteresis: 3 },
  });
  const shadow = new Frustum().setFromProjectionMatrix(new Matrix4().makeOrthographic(-2, 2, 2, -2, -8, -6));
  const stop = chunks.watch(scene, camera, shadow);
  const { instances } = chunks.chunks.get('row'), update = instances.get(row);
  let reads = 0;
  instances.set(row, (view, sun, pos, pass) => {
    update(view, sun, { x: pos.x, get z() { reads++; return pos.z; } }, pass);
  });
  const draw = (angle, z) => {
    camera.position.z = z;
    camera.rotation.y = angle;
    camera.updateMatrixWorld();
    reads = 0;
    scene.onBeforeRender(null, scene, camera);
    return reads;
  };
  assert.ok(draw(0, 0) > 0);
  assert.equal(row.geometry, source);
  assert.equal(draw(0.1, 0), 0);
  assert.equal(draw(0.2, 0), 0);
  assert.equal(draw(0.2, -5), 1, 'only the near caster needs a distance check');
  assert.equal(row.geometry, source, 'the outward boundary is inclusive');
  draw(0.2, -5.01);
  assert.notEqual(row.geometry, source);
  assert.equal(draw(0.1, -5.01), 1, 'only the camera instance needs checking at mid detail');
  draw(Math.PI / 2, -5.01);
  assert.equal(row.geometry, source, 'a newly visible instance can still request finer detail');
  draw(0.2, -5.01);
  assert.notEqual(row.geometry, source, 'turning away releases the camera-selected tier');
  draw(0, 0);
  assert.equal(row.geometry, source, 'the caster reaches the return boundary');
  shadow.setFromProjectionMatrix(new Matrix4().makeOrthographic(20, 24, 2, -2, -8, -6));
  draw(0.1, 0);
  assert.equal(row.count, 1);
  assert.notEqual(row.geometry, source);
  stop();
});

test('fixed distant casters skip LOD checks on turns but recheck after shadow eligibility changes', () => {
  const source = panel(), row = new InstancedMesh(source, undefined, 10);
  row.setMatrixAt(0, new Matrix4().makeTranslation(0, 0, -35));
  for (let i = 1; i < row.count; i++) row.setMatrixAt(i, new Matrix4().makeTranslation(0, 0, 30 + i));
  const update = staticInstances(row, { midAt: 10, farAt: 20, hysteresis: 2 }, true);
  const view = new Frustum(), sun = new Frustum().setFromProjectionMatrix(
    new Matrix4().makeOrthographic(-2, 2, 2, -2, -41, -30));
  const pass = { view, sunRevision: 1, visibilityRevision: 0, positionChangedAt: 0, castersOnly: true };
  const draw = (x, z) => {
    view.setFromProjectionMatrix(new Matrix4().makeOrthographic(x - 2, x + 2, 2, -2, 1 - z, 60 - z));
    pass.cameraChangedAt = ++pass.visibilityRevision;
    let reads = 0;
    update(view, sun, { x: 0, get z() { reads++; return z; } }, pass);
    return reads;
  };
  row.castShadow = true;
  assert.ok(draw(0, 0) > 1);
  const far = row.geometry;
  assert.equal(draw(10, 0), 0, 'only distant casters remain');
  assert.equal(row.count, 9);
  assert.equal(row.geometry, far);
  row.castShadow = false;
  pass.positionChangedAt = pass.visibilityRevision + 1;
  draw(0, 25);
  assert.equal(row.count, 1);
  assert.equal(row.geometry, far);
  row.castShadow = true;
  draw(1, 25);
  assert.equal(row.count, 10);
  assert.equal(row.geometry, source, 'the light stayed fixed but the casters are now near');
});

test('a cached caster skips the mid boundary when near and mid share geometry', () => {
  const source = new BoxGeometry().toNonIndexed(), row = new InstancedMesh(source, undefined, 2);
  row.setMatrixAt(0, new Matrix4().makeTranslation(0, 0, -35));
  row.setMatrixAt(1, new Matrix4().makeTranslation(0, 0, 15));
  const update = staticInstances(row, { midAt: 10, farAt: 20, hysteresis: 2 }, true);
  const view = new Frustum(), sun = new Frustum().setFromProjectionMatrix(
    new Matrix4().makeOrthographic(-2, 2, 2, -2, -16, -14));
  const pass = { view, sunRevision: 1, visibilityRevision: 0 };
  const draw = z => {
    view.setFromProjectionMatrix(new Matrix4().makeOrthographic(-2, 2, 2, -2, 1 - z, 50 - z));
    pass.positionChangedAt = pass.cameraChangedAt = ++pass.visibilityRevision;
    let reads = 0;
    update(view, sun, { x: 0, get z() { reads++; return z; } }, pass);
    return reads;
  };
  draw(0);
  assert.equal(draw(-7.5), 1);
  assert.equal(row.geometry, source);
  draw(-7.51);
  assert.notEqual(row.geometry, source);
});

test('a height change can replace the near caster or release the tier', () => {
  const source = panel(), row = new InstancedMesh(source, undefined, 3);
  row.setMatrixAt(0, new Matrix4().makeTranslation(0, 0, -35));
  row.setMatrixAt(1, new Matrix4().makeTranslation(0, 0, 0));
  row.setMatrixAt(2, new Matrix4().makeTranslation(0, 15, 0));
  const update = staticInstances(row, {
    midAt: 10, farAt: 20, hysteresis: 2, returnHysteresis: 3, includeHeight: true,
  }, true);
  const view = new Frustum(), sun = new Frustum().setFromProjectionMatrix(
    new Matrix4().makeOrthographic(-2, 2, 18, -2, -1, 1));
  const pass = { view, sunRevision: 1, visibilityRevision: 0 };
  const draw = y => {
    view.setFromProjectionMatrix(new Matrix4().makeOrthographic(-2, 2, y + 40, y - 40, 1, 50));
    pass.positionChangedAt = pass.cameraChangedAt = ++pass.visibilityRevision;
    let reads = 0;
    update(view, sun, { x: 0, y, get z() { reads++; return 0; } }, pass);
    return reads;
  };
  draw(0);
  assert.equal(draw(13), 1, 'the first caster reaches the inclusive outward boundary');
  assert.ok(draw(13.01) > 1, 'search again when the first caster leaves near range');
  assert.equal(row.geometry, source, 'the second caster still needs near detail');
  assert.equal(draw(28), 1, 'recheck the replacement caster');
  draw(28.01);
  assert.notEqual(row.geometry, source);
  draw(23.01);
  assert.notEqual(row.geometry, source);
  draw(23);
  assert.equal(row.geometry, source, 'the second caster reaches the return boundary');
});

test('a fixed camera keeps its LOD until a shadow-only instance needs more detail', () => {
  const source = panel(), row = new InstancedMesh(source, undefined, 3);
  for (const [i, z] of [-15, 7, 40].entries()) row.setMatrixAt(i, new Matrix4().makeTranslation(0, 0, z));
  const update = staticInstances(row, { midAt: 10, farAt: 20, hysteresis: 2, returnHysteresis: 3 }, true);
  const view = new Frustum().setFromProjectionMatrix(new Matrix4().makeOrthographic(-2, 2, 2, -2, 1, 50));
  const pass = { view, visibilityRevision: 0, cameraChangedAt: 1 };
  let reads = 0;
  const position = { x: 0, get z() { reads++; return 0; } };
  const draw = z => {
    const shadow = new Box3(new Vector3(-1, -1, z - 1), new Vector3(2, 2, z + 1));
    pass.visibilityRevision++;
    reads = 0;
    update(view, shadow, position, pass);
    return reads;
  };
  assert.equal(draw(30), 1);
  const mid = row.geometry;
  assert.notEqual(mid, source);
  assert.equal(draw(31), 0, 'no new caster and no repeated camera distances');
  assert.equal(draw(7), 1, 'only the new caster needs a distance check');
  assert.equal(row.geometry, source, 'the caster reaches the exact return boundary');
  draw(30);
  assert.equal(row.geometry, mid, 'losing the close caster restores the camera tier');
  assert.equal(draw(40), 1);
  assert.equal(row.geometry, mid);
  assert.equal(draw(30), 0, 'the distant caster never changed the camera tier');
});

test('the camera can take over LOD selection from an earlier shadow caster', () => {
  const source = panel(), row = new InstancedMesh(source, undefined, 3);
  for (const [i, z] of [30, -15, 7].entries()) row.setMatrixAt(i, new Matrix4().makeTranslation(0, 0, z));
  const update = staticInstances(row, {
    midAt: 10, farAt: 20, distantAt: 50, hysteresis: 2, returnHysteresis: 3,
  }, true);
  const view = new Frustum().setFromProjectionMatrix(new Matrix4().makeOrthographic(-2, 2, 2, -2, 1, 50));
  const pass = { view, visibilityRevision: 1, cameraChangedAt: 1 };
  const shadow = new Box3(new Vector3(-1, -1, 29), new Vector3(2, 2, 31));
  update(view, shadow, at(0), pass);
  const mid = row.geometry;
  assert.notEqual(mid, source);
  assert.equal(row.count, 2);
  let reads = 0;
  const position = { x: 0, get z() { reads++; return 0; } };
  pass.visibilityRevision++;
  update(view, shadow.translate(new Vector3(0, 0, -23)), position, pass);
  assert.equal(reads, 1, 'only the incoming caster needs a distance check');
  assert.equal(row.geometry, source);
  pass.visibilityRevision++;
  update(view, shadow.makeEmpty(), position, pass);
  assert.equal(reads, 2, 'recheck the camera when the caster that selected near leaves');
  assert.equal(row.geometry, mid);
  assert.equal(row.count, 1);
});

test('losing a distant shadow run leaves the coarsest camera tier unchanged', () => {
  const row = new InstancedMesh(panel(), undefined, 16);
  for (let i = 0; i < row.count; i++) row.setMatrixAt(i, new Matrix4().makeTranslation(0, 0, i < 8 ? -30 : 40));
  const update = staticInstances(row, { midAt: 10, farAt: 20, hysteresis: 2 }, true);
  const view = new Frustum().setFromProjectionMatrix(new Matrix4().makeOrthographic(-2, 2, 2, -2, 1, 50));
  const pass = { view, visibilityRevision: 1, cameraChangedAt: 1 };
  const shadow = new Box3(new Vector3(-1, -1, 39), new Vector3(2, 2, 41));
  update(view, shadow, at(0), pass);
  assert.equal(row.count, 16);
  const far = row.geometry;
  pass.visibilityRevision++;
  let reads = 0;
  update(view, shadow.makeEmpty(), { x: 0, get z() { reads++; return 0; } }, pass);
  assert.equal(reads, 0);
  assert.equal(row.geometry, far);
  assert.equal(row.count, 8);
});

test('instance LOD reads the far boundary once on first submission and skips hidden batches', () => {
  const row = new InstancedMesh(panel(), undefined, 1);
  let reads = 0;
  const update = staticInstances(row, {
    midAt: 10, get farAt() { reads++; return 20; }, hysteresis: 2, returnHysteresis: 3,
  }, true);
  const view = new Box3(new Vector3(4, -1, -1), new Vector3(5, 2, 1));
  const sun = view.clone().translate(new Vector3(-4, 0, 0));
  update(view, null, at(-40));
  assert.equal(row.count, 0);
  assert.equal(reads, 0);
  update(view, sun, at(-21), { camera: new PerspectiveCamera() });
  assert.equal(row.count, 1);
  assert.equal(reads, 1);
  assert.deepEqual([...row.geometry.index.array], [0, 1, 2, 1, 7, 8]);
  update(view, null, at(-10));
  assert.equal(reads, 1);
  update(sun, null, at(-18));
  assert.deepEqual([...row.geometry.index.array], [0, 1, 2, 1, 7, 8]);
  update(sun, null, at(-17));
  assert.deepEqual([...row.geometry.index.array], [0, 1, 2, 6, 7, 8]);
});

test('instance groups wait for a visible member or shadow caster before measuring LOD distance', () => {
  const chunks = new CityChunks(new Group(), []);
  const source = panel(), posts = new InstancedMesh(source, undefined, 128);
  // Every run and block straddles the camera, but none of the posts do.
  for (let i = 0; i < posts.count; i++) {
    posts.setMatrixAt(i, new Matrix4().makeTranslation(i % 2 ? 40 : -40, 0, 0));
  }
  posts.setMatrixAt(127, new Matrix4().makeTranslation(15, 0, 0));
  chunks.addStatic('posts', posts, {
    cullInstances: 'perPass', instanceLOD: { midAt: 10, farAt: 20, hysteresis: 2 },
  });
  const view = new Box3(new Vector3(-1, -1, -1), new Vector3(1, 2, 1));
  const sun = view.clone().translate(new Vector3(15, 0, 0));
  let reads = 0;
  const position = { get x() { reads++; return 0; }, z: 0 };
  chunks.update(position, view);
  assert.equal(posts.count, 0);
  assert.equal(reads, 0);
  chunks.update(position, view, sun, { camera: new PerspectiveCamera() });
  assert.equal(posts.count, 1);
  assert.deepEqual([...posts.geometry.index.array], [0, 1, 2, 6, 7, 8]);
  assert.ok(reads <= 1, 'only the last caster needs a distance check');
});

test('the last run of a block can still rule out its remaining instances', () => {
  const chunks = new CityChunks(new Group(), []);
  const source = panel(), posts = new InstancedMesh(source, undefined, 65);
  for (let i = 0; i < posts.count; i++) {
    const x = i < 56 ? -40 : i < 64 ? 40 : 15;
    posts.setMatrixAt(i, new Matrix4().makeTranslation(x, 0, 0));
  }
  chunks.addStatic('posts', posts, { instanceLOD: { midAt: 10, farAt: 20 } });
  const view = new Box3(new Vector3(10, -1, -1), new Vector3(42, 2, 1));
  let reads = 0;
  chunks.update({ get x() { reads++; return 0; }, z: 0 }, view);
  assert.equal(posts.count, 9);
  assert.deepEqual([...posts.geometry.index.array], [0, 1, 2, 6, 7, 8]);
  assert.ok(reads <= 2, 'measure the eight far posts together and the last post directly');
});

for (const axis of ['x', 'y']) test(`LOD skips full distances for gaps beyond the radius on ${axis.toUpperCase()}`, t => {
  const posts = new InstancedMesh(panel(), undefined, 129);
  const update = staticInstances(posts, {
    midAt: 10, farAt: 20, hysteresis: 2, returnHysteresis: 3, includeHeight: true,
  });
  const sqrt = t.mock.method(Math, 'sqrt');
  const draw = (value, other = 0) => update(null, null, {
    x: axis === 'x' ? value : other, y: axis === 'y' ? value : other, z: 0,
  });
  draw(-21);
  const far = posts.geometry;
  draw(-18);
  assert.equal(posts.geometry, far);
  draw(19); // The panel spans 0..1 on both axes, so the gap is 18.
  assert.equal(posts.geometry, far);
  assert.equal(sqrt.mock.callCount(), 0, 'one axis excludes both blocks and the final post');
  draw(-17, -1);
  assert.equal(posts.geometry, far, 'the other axis still matters at the return radius');
  draw(-17);
  const mid = posts.geometry;
  assert.notEqual(mid, far);
  assert.ok(sqrt.mock.callCount() > 0, 'the exact return boundary still uses the full distance');
  draw(-22);
  assert.equal(posts.geometry, mid);
  draw(-23);
  assert.equal(posts.geometry, far);
});

test('one axis can rule out finer instance tiers beyond the active hysteresis margin', () => {
  const posts = new InstancedMesh(panel(), undefined, 129);
  const update = staticInstances(posts, {
    midAt: 10, farAt: 20, hysteresis: 2, returnHysteresis: 3, includeHeight: true,
  }, true);
  const miss = new Box3(new Vector3(4, -1, -1), new Vector3(5, 2, 1));
  const sun = miss.clone().translate(new Vector3(-4, 0, 0));
  let reads = 0;
  const position = { get x() { reads++; return 0; }, y: 0, z: -21 };
  update(miss, sun, position, { camera: new PerspectiveCamera() });
  assert.equal(posts.count, 129);
  const far = posts.geometry;
  assert.deepEqual([...far.index.array], [0, 1, 2, 1, 7, 8]);
  position.z = -18;
  update(sun, null, position);
  assert.equal(posts.geometry, far);
  assert.equal(reads, 0, 'Z alone excludes finer tiers for blocks, runs and the last post');
  position.z = -17;
  update(sun, null, position);
  const mid = posts.geometry;
  assert.deepEqual([...mid.index.array], [0, 1, 2, 6, 7, 8]);
  position.z = -22;
  update(sun, null, position);
  assert.equal(posts.geometry, mid);
  position.y = -1; // Z alone ties the outward margin, but the 3D distance exceeds it.
  update(sun, null, position);
  assert.equal(posts.geometry, far);
});

test('instance runs skip distances outside the next hysteresis boundary without losing nearer casters', () => {
  const chunks = new CityChunks(new Group(), []);
  const source = panel(), posts = new InstancedMesh(source, undefined, 129);
  for (let i = 0; i < posts.count; i++) {
    const height = i < 64 ? 40 : i < 128 ? 18 : 8;
    posts.setMatrixAt(i, new Matrix4().makeTranslation(0, height, 0));
  }
  chunks.addStatic('posts', posts, {
    cullInstances: 'perPass',
    instanceLOD: { midAt: 10, farAt: 20, distantAt: 30, hysteresis: 2, returnHysteresis: 3, includeHeight: true },
  });
  const view = new Box3(new Vector3(-1, 17, -1), new Vector3(2, 42, 1));
  const sun = new Box3(new Vector3(-1, 7, -1), new Vector3(2, 9, 1));
  let reads = 0;
  const position = { get x() { reads++; return 0; }, y: 0, z: 0 };
  chunks.update(position, view);
  assert.equal(posts.count, 128);
  assert.deepEqual([...posts.geometry.index.array], [0, 1, 2, 6, 7, 8]);
  // The first 18 m post narrows the search to 10 m, ruling out its
  // remaining neighbors. The next block can still contain a closer caster.
  assert.ok(reads <= 4, 'only measure two blocks, one run and its first post');
  chunks.update(position, view, sun, { camera: new PerspectiveCamera() });
  assert.equal(posts.count, 129);
  assert.notEqual(posts.geometry, source); // 8 is still outside the return threshold of 7
  position.y = 1;
  chunks.update(position, view, sun, { camera: new PerspectiveCamera() });
  assert.equal(posts.geometry, source);
  chunks.update(position, view);
  assert.notEqual(posts.geometry, source);
});

test('manifest LOD uses the closest submitted instance, including shadow-only casters', async () => {
  const mesh = new InstancedMesh(panel(), undefined, 2);
  const original = mesh.geometry;
  mesh.setMatrixAt(1, new Matrix4().makeTranslation(100, 0, 0));
  const chunks = new CityChunks(new Group(), [{
    id: 'panels', bounds: { ...bounds, maxX: 101 }, instanceLOD: { midAt: 10, farAt: 20 },
    load: async () => ({}), build: () => ({ group: mesh }),
  }]);
  await chunks.preload();
  const slice = x => new Box3(new Vector3(x, -1, -1), new Vector3(x + 1, 1, 1));
  chunks.update(at(0), slice(100));
  assert.equal(mesh.count, 1);
  assert.deepEqual([...mesh.geometry.index.array], [0, 1, 2, 1, 7, 8]);
  chunks.update(at(0), slice(100), slice(0));
  assert.equal(mesh.count, 2);
  assert.equal(mesh.geometry, original);
  assert.throws(() => new CityChunks(new Group(), [{
    id: 'bad', bounds, instanceLOD: { midAt: 20, farAt: 10 },
  }]), /Invalid instance LOD/);
});

test('shared indexed geometry can draw at different tiers without changing its source', () => {
  const chunks = new CityChunks(new Group(), []);
  const source = panel().setIndex([0, 1, 2, 2, 2, 6, 6, 7, 8]);
  const near = new InstancedMesh(source, undefined, 1);
  const far = new InstancedMesh(source, undefined, 1);
  far.position.x = 100;
  const row = new Group().add(near, far);
  chunks.addStatic('row', row, { instanceLOD: { midAt: 10, farAt: 20 } });
  chunks.update(at(0));
  const compact = far.geometry;
  assert.equal(near.geometry, source);
  assert.deepEqual([...compact.index.array], [0, 1, 2, 1, 7, 8]);
  chunks.update(at(100));
  assert.equal(near.geometry, compact);
  assert.equal(far.geometry, source);
  assert.deepEqual([...source.index.array], [0, 1, 2, 2, 2, 6, 6, 7, 8]);
});

test('camera-only layers skip the shadow pass, keep order and restore on a camera cut', async () => {
  const parent = new Group();
  const row = new InstancedMesh(new BoxGeometry(), undefined, 2);
  row.name = 'markings';
  row.setMatrixAt(1, new Matrix4().makeTranslation(50, 0, 0));
  const chunks = new CityChunks(parent, [{
    id: 'paint', bounds: { ...bounds, minY: -1, maxY: 1 }, cameraOnly: true,
    load: async () => ({}), build: () => ({ group: group('paint') }),
  }]);
  await chunks.preload();
  chunks.addStatic('markings', row, { cameraOnly: true, cullInstances: true });
  const posts = new InstancedMesh(new BoxGeometry(), undefined, 1);
  posts.name = 'posts';
  posts.castShadow = true;
  chunks.addStatic('posts', posts);
  const slice = x => new Box3(new Vector3(x, -1, -1), new Vector3(x + 1, 1, 1));
  chunks.update(at(90), slice(90), slice(0));
  assert.deepEqual(visible(parent), ['posts']);
  chunks.update(at(50), slice(50), slice(0));
  assert.deepEqual(visible(parent), ['markings', 'posts']);
  assert.equal(row.count, 1);
  assert.equal(row.instanceMatrix.array[12], 50);
  chunks.update(at(0), slice(0), slice(50));
  assert.deepEqual(visible(parent), ['paint', 'markings', 'posts']);
  assert.equal(row.instanceMatrix.array[12], 0);
  chunks.update(at(90));
  assert.equal(row.count, 2);
});

test('a short static batch changes visibility only when its chunk does', () => {
  const chunks = new CityChunks(new Group(), []);
  const mesh = new Mesh(new BoxGeometry());
  mesh.castShadow = true;
  chunks.addStatic('panel', mesh, { cullRanges: true });
  let shown = mesh.visible;
  const writes = [];
  Object.defineProperty(mesh, 'visible', {
    get: () => shown,
    set(value) { shown = value; writes.push(value); },
  });
  const hit = new Box3(new Vector3(-1, -1, -1), new Vector3(1, 1, 1));
  const miss = hit.clone().translate(new Vector3(10, 0, 0));
  chunks.update(at(0), hit);
  chunks.update(at(0), miss, hit);
  chunks.update(at(0), miss);
  chunks.update(at(0), hit);
  assert.deepEqual(writes, [false, true]);
});

test('static range updates change draw windows without repeating visibility writes', () => {
  const chunks = new CityChunks(new Group(), []);
  const root = new Mesh(wallRuns()), child = new Mesh(wallRuns());
  const group = new Group().add(child);
  chunks.addStatic('row', root, { cullRanges: true });
  chunks.addStatic('district', group, { cullRanges: true });
  const writes = [];
  for (const object of [root, group, child]) {
    let shown = object.visible;
    Object.defineProperty(object, 'visible', {
      get: () => shown,
      set(value) { shown = value; writes.push([object.id, value]); },
    });
  }
  const slice = x => new Box3(new Vector3(x, -1, -1), new Vector3(x + 1, 1, 1));
  chunks.update(at(0), slice(0));
  chunks.update(at(10), slice(10));
  for (const mesh of [root, child]) assert.equal(mesh.geometry.drawRange.count, 3);
  assert.deepEqual(writes, []);
  // The gap hides both meshes but leaves their chunk boxes in view.
  chunks.update(at(5), slice(5));
  chunks.update(at(5), slice(5));
  chunks.update(at(20), slice(20)); // Only the group still needs hiding.
  chunks.update(at(5), slice(5), slice(0));
  chunks.update(at(0));
  assert.deepEqual(writes, [
    [root.id, false], [child.id, false], [group.id, false],
    [root.id, true], [group.id, true], [child.id, true],
  ]);
});

test('a short far tier leaves the near tier range active on return', async () => {
  const near = new Mesh(wallRuns()), far = new Mesh(new BoxGeometry());
  const chunks = new CityChunks(new Group(), [{
    id: 'row', bounds, farAt: 20, cullRanges: true,
    load: async () => ({}), build: () => ({ group: near, far }),
  }]);
  await chunks.preload();
  const { ranges } = chunks.chunks.get('row');
  assert.ok(ranges.has(near) && !ranges.has(far));
  const slice = x => new Box3(new Vector3(x, -1, -1), new Vector3(x + 1, 1, 1));
  chunks.update(at(0), slice(0));
  assert.equal(near.geometry.drawRange.count, 512 * 3);
  chunks.update(at(30), slice(0));
  assert.equal(far.visible, true);
  chunks.update(at(0), slice(10));
  assert.equal(far.visible, false);
  assert.equal(near.visible, true);
  assert.equal(near.geometry.drawRange.count, 3);
});

test('static ranges trim only whole triangle runs and include distant shadow casters', () => {
  const parent = new Group(), chunks = new CityChunks(parent, []);
  parent.position.x = 100;
  const positions = [];
  for (const x of [0, 10, 20]) {
    for (let i = 0; i < 512; i++) positions.push(x, 0, 0, x + 1, 0, 0, x, 1, 0);
  }
  positions.push(30, 0, 0, 31, 0, 0, 30, 1, 0);
  const source = new BufferGeometry().setAttribute('position', new Float32BufferAttribute(positions, 3));
  const mesh = new Mesh(source);
  mesh.castShadow = true;
  mesh.position.x = 4;
  chunks.addStatic('walls', mesh, { cullRanges: true });
  const slice = x => new Box3(new Vector3(x, -1, -1), new Vector3(x + 1, 1, 1));
  const run = 512 * 3;
  chunks.update(at(114), slice(114));
  assert.deepEqual(mesh.geometry.drawRange, { start: run, count: run });
  chunks.update(at(114), slice(114), slice(134));
  assert.deepEqual(mesh.geometry.drawRange, { start: run, count: 2 * run + 3 });
  chunks.update(at(134), slice(134));
  assert.deepEqual(mesh.geometry.drawRange, { start: 3 * run, count: 3 });
  chunks.update(at(110), slice(110)); // inside the overall box but between runs
  assert.equal(mesh.geometry.drawRange.count, 0);
  assert.equal(mesh.visible, false);
  chunks.update(at(110), slice(110), slice(134)); // only the sun needs this batch
  assert.equal(mesh.visible, true);
  assert.deepEqual(mesh.geometry.drawRange, { start: 3 * run, count: 3 });
  chunks.update(at(110), slice(110));
  assert.equal(mesh.visible, false);
  chunks.update(at(104), slice(104));
  assert.equal(mesh.visible, true);
  assert.deepEqual(mesh.geometry.drawRange, { start: 0, count: run });
  chunks.update(at(104));
  assert.deepEqual(mesh.geometry.drawRange, { start: 0, count: Infinity });
  assert.equal(mesh.geometry.attributes.position, source.attributes.position);
});

test('long batches skip hidden groups at both ends and trim within the camera and sun union', () => {
  // The visible endpoints sit on opposite sides of several whole blocks.
  const first = 1023, last = 3072, tail = 4096;
  const positions = [];
  for (let i = 0; i < tail * 2 + 1; i++) {
    const x = Math.floor(i / 2) * 10;
    positions.push(x, 0, 0, x + 1, 0, 0, x, 1, 0);
  }
  const mesh = new Mesh(new BufferGeometry().setAttribute('position', new Float32BufferAttribute(positions, 3)));
  mesh.castShadow = true;
  const chunks = new CityChunks(new Group(), []);
  chunks.addStatic('walls', mesh, { cullRanges: true, rangeSize: 2 });
  let tests = 0;
  const slice = x => ({ intersectsBox(box) {
    tests++;
    return box.min.x <= x && box.max.x >= x;
  } });
  const view = slice(first * 10), shadow = slice(last * 10), camera = new PerspectiveCamera();
  const pass = { camera, view, sun: { getFrustum: () => shadow }, isSunDraw: () => true };
  chunks.update(at(first * 10), view, shadow, pass);
  const union = { start: first * 6, count: (last - first + 1) * 6 };
  assert.deepEqual(mesh.geometry.drawRange, union);
  assert.ok(tests < 200, 'skip blocks on both sides of the visible window');
  tests = 0;
  mesh.onBeforeRender(null, null, camera);
  assert.deepEqual(mesh.geometry.drawRange, { start: first * 6, count: 6 });
  mesh.onAfterRender(null, null, camera);
  assert.deepEqual(mesh.geometry.drawRange, union);
  mesh.onBeforeShadow(null, mesh, camera);
  assert.deepEqual(mesh.geometry.drawRange, { start: last * 6, count: 6 });
  mesh.onAfterShadow(null, mesh, camera);
  assert.deepEqual(mesh.geometry.drawRange, union);
  assert.ok(tests < 130, 'skip blocks inside the union for each pass');
  chunks.update(at(675), slice(675));
  assert.equal(mesh.visible, false);
  chunks.update(at(tail * 10), slice(tail * 10));
  assert.deepEqual(mesh.geometry.drawRange, { start: tail * 6, count: 3 });
});

test('camera trims test lone ranges directly on both sides of a block boundary', () => {
  const positions = [];
  for (let i = 0; i < 258; i++) {
    // Only the four ranges across the boundary survive the union. The
    // two outer ranges cast shadows, leaving one camera hit in each block.
    const x = i < 254 ? 20 : i === 254 || i === 257 ? 10 : 0;
    positions.push(x, 0, 0, x + 1, 0, 0, x, 1, 0);
  }
  const mesh = new Mesh(new BufferGeometry().setAttribute('position', new Float32BufferAttribute(positions, 3)));
  mesh.castShadow = true;
  const chunks = new CityChunks(new Group(), []);
  chunks.addStatic('row', mesh, { cullRanges: true, rangeSize: 1 });
  const camera = new PerspectiveCamera();
  let checks = 0;
  const view = { intersectsBox(box) { checks++; return box.min.x <= 0; } };
  const shadow = new Box3(new Vector3(10, -1, -1), new Vector3(11, 1, 1));
  chunks.update(at(0), view, shadow, { camera, view });
  const union = { start: 254 * 3, count: 12 };
  assert.deepEqual(mesh.geometry.drawRange, union);
  checks = 0;
  mesh.onBeforeRender(null, null, camera);
  assert.deepEqual(mesh.geometry.drawRange, { start: 255 * 3, count: 6 });
  assert.equal(checks, 2);
  mesh.onAfterRender(null, null, camera);
  assert.deepEqual(mesh.geometry.drawRange, union);
});

test('combined range searches remember different rejecting planes for the camera and light', () => {
  const positions = [];
  for (let i = 0; i < 32; i++) {
    const x = i === 15 ? 12 : i === 16 ? -12 : 0;
    positions.push(x, 0, 0, x, 1, 0, x, 0, 1);
  }
  const mesh = new Mesh(new BufferGeometry().setAttribute('position', new Float32BufferAttribute(positions, 3)));
  const chunks = new CityChunks(new Group(), []);
  chunks.addStatic('panels', mesh, { cullRanges: true, rangeSize: 1 });
  let checks = 0;
  const view = new Frustum(), sun = new Frustum();
  for (const plane of [...view.planes, ...sun.planes]) {
    plane.setComponents(0, 1, 0, 100);
    const distance = plane.distanceToPoint.bind(plane);
    plane.distanceToPoint = point => { checks++; return distance(point); };
  }
  view.planes[4].setComponents(1, 0, 0, -10);
  sun.planes[5].setComponents(-1, 0, 0, -10);
  chunks.update(at(0), view, sun);
  assert.deepEqual(mesh.geometry.drawRange, { start: 45, count: 6 });
  assert.ok(checks < 120, 'the two searches should not overwrite each other’s plane hint');
  view.planes[4].constant = 1;
  chunks.update(at(0), view, sun);
  assert.deepEqual(mesh.geometry.drawRange, { start: 0, count: 96 });
});

test('shadow trims try the last rejecting plane first in both search directions', () => {
  const scene = new Scene(), camera = new PerspectiveCamera(), light = new DirectionalLight();
  const chunks = new CityChunks(scene, []);
  const positions = [];
  for (let i = 0; i < 32; i++) {
    // Only the two middle triangles are in front of the light.
    const z = i === 15 || i === 16 ? 0 : 12;
    positions.push(0, 0, z, 1, 0, z, 0, 1, z);
  }
  const mesh = new Mesh(new BufferGeometry().setAttribute('position', new Float32BufferAttribute(positions, 3)));
  mesh.castShadow = light.castShadow = true;
  chunks.addStatic('panels', mesh, { cullRanges: true, rangeSize: 1 });
  const stop = chunks.watch(scene, camera, light);
  camera.position.z = 20;
  camera.updateMatrixWorld();
  aimSun(light, 0);
  scene.onBeforeRender(null, scene, camera);
  let checks = 0;
  for (const plane of light.shadow.getFrustum().planes) {
    const distance = plane.distanceToPoint.bind(plane);
    plane.distanceToPoint = point => { checks++; return distance(point); };
  }
  mesh.onBeforeShadow(null, mesh, camera, light.shadow.camera);
  assert.deepEqual(mesh.geometry.drawRange, { start: 45, count: 6 });
  assert.ok(checks <= 60, 'adjacent misses should usually take one plane check');
  mesh.onAfterShadow(null, mesh, camera, light.shadow.camera);
  assert.deepEqual(mesh.geometry.drawRange, { start: 0, count: 96 });
  stop();
});

test('camera trims reuse endpoint hits and misses while a moving sun gets a fresh search', () => {
  const positions = [0, 10, 20].flatMap(x => [x, 0, 0, x + 1, 0, 0, x, 1, 0]);
  const mesh = new Mesh(new BufferGeometry().setAttribute('position', new Float32BufferAttribute(positions, 3)));
  mesh.castShadow = true;
  const chunks = new CityChunks(new Group(), []);
  chunks.addStatic('walls', mesh, { cullRanges: true, rangeSize: 1 });
  const camera = new PerspectiveCamera(), tested = [];
  const view = { maxX: 0, intersectsBox(box) {
    tested.push(box.min.x);
    return box.min.x <= this.maxX;
  } };
  const shadow = new Box3(new Vector3(20, -1, -1), new Vector3(21, 1, 1));
  const pass = { camera, view, sun: { getFrustum: () => shadow }, isSunDraw: () => true };
  chunks.update(at(0), view, shadow, pass);
  shadow.translate(new Vector3(-10, 0, 0));
  mesh.onBeforeShadow(null, mesh, camera);
  assert.deepEqual(mesh.geometry.drawRange, { start: 3, count: 3 });
  mesh.onAfterShadow(null, mesh, camera);
  tested.length = 0;
  mesh.onBeforeRender(null, null, camera);
  assert.deepEqual(tested, [10]);
  assert.deepEqual(mesh.geometry.drawRange, { start: 0, count: 3 });
  mesh.onAfterRender(null, null, camera);
  assert.deepEqual(mesh.geometry.drawRange, { start: 0, count: 9 });

  view.maxX = 20;
  chunks.update(at(0), view, shadow, pass);
  tested.length = 0;
  mesh.onBeforeRender(null, null, camera);
  assert.deepEqual(tested, []);
  assert.deepEqual(mesh.geometry.drawRange, { start: 0, count: 9 });
});

test('fine ranges skip gaps in sparse ground without changing a shared default batch', () => {
  const source = new BufferGeometry().setAttribute('position', new Float32BufferAttribute([
    0, 0, 0, 1, 0, 0, 0, 0, 1, 20, 0, 0, 21, 0, 0, 20, 0, 1,
  ], 3));
  const fine = new Mesh(source), ordinary = new Mesh(source);
  const chunks = new CityChunks(new Group(), []);
  chunks.addStatic('fine', fine, { cameraOnly: true, cullRanges: true, rangeSize: 1 });
  chunks.addStatic('ordinary', ordinary, { cullRanges: true });
  const slice = x => new Box3(new Vector3(x, -1, -1), new Vector3(x + 1, 1, 1));
  chunks.update(at(10), slice(10), slice(20));
  assert.equal(fine.visible, false);
  assert.equal(ordinary.visible, true);
  assert.equal(ordinary.geometry, source);
  chunks.update(at(20), slice(20));
  assert.equal(fine.visible, true);
  assert.deepEqual(fine.geometry.drawRange, { start: 3, count: 3 });
  chunks.update(at(0));
  assert.deepEqual(fine.geometry.drawRange, source.drawRange);
});

test('unchanged draw windows skip writes while equal-length cuts still update indices and offsets', t => {
  const source = new BufferGeometry().setAttribute('position', new Float32BufferAttribute([
    0, 0, 0, 1, 0, 0, 0, 0, 1, 20, 0, 0, 21, 0, 0, 20, 0, 1,
  ], 3));
  const trimmed = new Mesh(source), packed = new Mesh(source);
  const chunks = new CityChunks(new Group(), []);
  chunks.addStatic('wall', trimmed, { cullRanges: true, rangeSize: 1 });
  chunks.addStatic('paint', packed, { cameraOnly: true, cullRanges: 'compact', rangeSize: 1 });
  const trim = t.mock.method(trimmed.geometry, 'setDrawRange');
  const pack = t.mock.method(packed.geometry, 'setDrawRange');
  const slice = x => new Box3(new Vector3(x, -1, -1), new Vector3(x + 1, 1, 1));
  chunks.update(at(0), slice(0));
  chunks.update(at(0), slice(0));
  chunks.update(at(20), slice(20));
  assert.equal(trim.mock.callCount(), 2);
  assert.equal(pack.mock.callCount(), 1);
  assert.deepEqual(trimmed.geometry.drawRange, { start: 3, count: 3 });
  assert.deepEqual([...packed.geometry.index.array.slice(0, 3)], [3, 4, 5]);
  assert.deepEqual(packed.geometry.index.updateRanges, [{ start: 0, count: 3 }]);
  chunks.update(at(0));
  chunks.update(at(0));
  assert.equal(trim.mock.callCount(), 3);
  assert.equal(pack.mock.callCount(), 2);
  assert.deepEqual(trimmed.geometry.drawRange, source.drawRange);
  assert.deepEqual(packed.geometry.drawRange, source.drawRange);
});

for (const indexed of [false, true]) test(`compact single faces reject diagonal misses without clipping crossings (indexed: ${indexed})`, () => {
  const parent = new Group(), chunks = new CityChunks(parent, []);
  parent.position.x = 5;
  // The first box spans the diagonal plane x + y = 0, but all three
  // corners miss it. The other triangle crosses the view with no corner in it.
  const source = new BufferGeometry().setAttribute('position', new Float32BufferAttribute([
    -5.5, 1, -3, -4, -0.5, -3, -4, 1, -3,
    -8, 0, -3, -5, -3, -3, -1, 4, -3,
  ], 3));
  if (indexed) source.setIndex([2, 1, 0, 4, 5, 3]);
  const mesh = new Mesh(source), padded = new Mesh(source);
  const options = { cullRanges: 'compact', cameraOnly: true, rangeSize: 1 };
  chunks.addStatic('faces', mesh, options);
  chunks.addStatic('moving', padded, { ...options, rangePadding: 1 });
  const view = new Frustum().setFromProjectionMatrix(new Matrix4().makeOrthographic(-1, 1, 1, -1, 1, 5));
  view.planes[0].setComponents(-1, -1, 0, 0).normalize();
  const { index, drawRange } = mesh.geometry;
  const original = index.array.slice();
  chunks.update(at(0), view);
  assert.equal(drawRange.count, 3);
  assert.deepEqual(index.array.slice(0, 3), original.slice(3));
  assert.equal(padded.geometry.drawRange.count, 6);
  // A custom view needs no plane data. Repacking must keep the source
  // order, including on the next camera turn after restoring all faces.
  chunks.update(at(0), { intersectsBox: () => true });
  assert.deepEqual(index.array, original);
  chunks.update(at(0), view);
  assert.equal(drawRange.count, 3);
  assert.deepEqual(index.array.slice(0, 3), original.slice(3));
  view.planes[0].constant = 0.5;
  chunks.update(at(0), view);
  assert.deepEqual(index.array, original);
});

for (const rangeSize of [2, [1, 2, 1, 2], 12, [3, 12, 4]]) test(`compact panels use all original corners across cuts (${rangeSize})`, () => {
  const chunks = new CityChunks(new Group(), []);
  // All boxes straddle x + y = 0. Only the last corner of the
  // crossing reaches the visible side. Start after a discarded prefix.
  const miss = [-0.5, 1, -3, 1, -0.5, -3, 1, 1, -3];
  const crossing = [1, 1, -3, 1, 0, -3, -0.25, -0.25, -3];
  const sizes = Array.isArray(rangeSize) ? rangeSize : [rangeSize, rangeSize, rangeSize];
  const count = sizes.reduce((a, b) => a + b);
  const first = 3 * (1 + sizes[0]), length = 3 * sizes[1];
  const faces = [crossing, ...Array(count).fill(miss)];
  faces[sizes[0] + sizes[1]] = crossing;
  const positions = faces.flat();
  const source = new BufferGeometry().setAttribute('position', new Float32BufferAttribute(positions, 3));
  source.setIndex(Array.from({ length: positions.length / 3 }, (_, i) => i));
  source.setDrawRange(3, count * 3);
  const mesh = new Mesh(source);
  chunks.addStatic('screens', mesh, { cameraOnly: true, cullRanges: 'compact', rangeSize });
  const view = new Frustum().setFromProjectionMatrix(new Matrix4().makeOrthographic(-1, 1, 1, -1, 1, 5));
  const { index, drawRange } = mesh.geometry;
  const original = source.index.array;
  for (const offset of [0, -0.75, 0, 2, 0]) {
    view.planes[0].setComponents(-1, -1, 0, offset).normalize();
    chunks.update(at(0), view);
    if (offset < 0) {
      assert.equal(mesh.visible, false);
      assert.equal(drawRange.count, 0);
    } else if (offset > 0) {
      assert.equal(drawRange.count, count * 3);
      assert.deepEqual(index.array, original);
    } else {
      assert.equal(drawRange.count, length);
      assert.deepEqual(index.array.slice(3, 3 + length), original.slice(first, first + length));
    }
  }
});

test('compact ground skips interior gaps in order and reuses a stable index on turns', () => {
  const positions = [];
  for (const x of [0, 0, 20, 20, 1]) positions.push(x, 0, 0, x + 1, 0, 0, x, 0, 1);
  const source = new BufferGeometry().setAttribute('position', new Float32BufferAttribute(positions, 3));
  const mesh = new Mesh(source), chunks = new CityChunks(new Group(), []);
  chunks.addStatic('paint', mesh, { cameraOnly: true, cullRanges: 'compact', rangeSize: 2 });
  const { index, drawRange } = mesh.geometry;
  const drawn = () => [...index.array.slice(drawRange.start, drawRange.start + drawRange.count)];
  const view = new Box3(new Vector3(-1, -1, -1), new Vector3(2, 1, 1));
  const other = view.clone().translate(new Vector3(20, 0, 0));
  chunks.update(at(0), view, other);
  assert.deepEqual(drawn(), [0, 1, 2, 3, 4, 5, 12, 13, 14]);
  assert.deepEqual(index.updateRanges, [{ start: 6, count: 3 }]);
  const version = index.version;
  chunks.update(at(0), view);
  assert.equal(index.version, version);
  chunks.update(at(20), other);
  assert.deepEqual(drawn(), [6, 7, 8, 9, 10, 11]);
  assert.deepEqual(index.updateRanges, [{ start: 0, count: 9 }]);
  index.clearUpdateRanges();
  chunks.update(at(10), view.clone().translate(new Vector3(10, 0, 0)));
  assert.equal(mesh.visible, false);
  assert.equal(drawRange.count, 0);
  chunks.update(at(0));
  assert.equal(mesh.visible, true);
  assert.equal(mesh.geometry.index, index);
  assert.deepEqual(drawn(), Array.from({ length: 15 }, (_, i) => i));
  assert.equal(source.index, null);
  assert.equal(mesh.geometry.attributes.position, source.attributes.position);
});

test('compact runs hold their own tier across gaps, slot moves, turns and camera cuts', () => {
  const positions = [], uv = [];
  for (const x of [0, 15, 40]) {
    // The second triangle has a UV seam at its middle corner. The third
    // reaches past it to reuse the second corner of the first triangle.
    for (const [dx, z, u = dx] of [[0, 0], [1, 0], [0, 1], [0, 0], [0, 1, 2], [1, 1], [1, 0], [1, 1], [2, 0]]) {
      positions.push(x + dx, 0, z);
      uv.push(u, z);
    }
  }
  const source = new BufferGeometry().setAttribute('position', new Float32BufferAttribute(positions, 3))
    .setAttribute('uv', new Float32BufferAttribute(uv, 2));
  const mesh = new Mesh(source), chunks = new CityChunks(new Group(), []);
  chunks.addStatic('road', mesh, { cameraOnly: true, cullRanges: 'compact', rangeSize: [3, 3],
    rangeLOD: { midAt: 10, farAt: 20, hysteresis: 2, returnHysteresis: 3, includeHeight: true } });
  const { index, drawRange } = mesh.geometry;
  const first = new Box3(new Vector3(-1, -1, -1), new Vector3(3, 1, 2));
  const rest = new Box3(new Vector3(14, -1, -1), new Vector3(43, 1, 2));
  const near = [0, 1, 2, 3, 4, 5, 6, 7, 8], mid = [0, 1, 2, 0, 4, 5, 6, 5, 8], far = [0, 1, 2, 0, 4, 5, 1, 5, 8];
  function check(x, y, view, ...tiers) {
    chunks.update({ x, y, z: 0 }, view);
    const expected = tiers.flatMap((tier, i) => tier ? tier.map(n => n + 9 * i) : []);
    assert.deepEqual([...index.array.slice(0, Math.min(drawRange.count, index.count))], expected);
  }
  check(0, 0, null, near, mid, far);
  const version = index.version;
  check(1, 0, null, near, mid, far);
  assert.equal(index.version, version);
  check(6, 0, rest, null, mid, far); // 9 m from the second range, still mid
  check(8, 0, rest, null, near, far);
  check(8, 0, null, near, near, far);
  check(0, 12, first, near);
  check(0, 13, first, mid);
  check(0, 22, first, mid);
  check(0, 23, first, far);
  check(0, 18, first, far);
  check(0, 17, first, mid);
  check(0, 7, first, near);
  check(40, 0, null, far, far, near);
  assert.equal(source.index, null);
});

test('compact tiers skip single faces and stop searching after a far miss across a seam', () => {
  const position = new Float32BufferAttribute([
    0, 0, 0, 1, 0, 0, 0, 0, 1,
    1, 0, 0, 2, 0, 0, 2, 0, 1,
    2, 0, 1, 2, 0, 0, 3, 0, 1,
  ], 3);
  const uv = new Float32BufferAttribute(new Float32Array(18), 2);
  uv.setX(3, 1); // Only shared position in the first pair has a UV seam.
  let pair = 0, single = 0;
  position.array = new Proxy(position.array, {
    get(array, key) {
      if (key === '9') pair++;
      if (key === '18') single++;
      return array[key];
    },
  });
  const mesh = new Mesh(new BufferGeometry().setAttribute('position', position).setAttribute('uv', uv));
  const chunks = new CityChunks(new Group(), []);
  chunks.addStatic('paths', mesh, { cameraOnly: true, cullRanges: 'compact', rangeSize: [2, 1],
    rangeLOD: { midAt: 10, farAt: 20 } });
  pair = single = 0;
  chunks.update(at(-30));
  assert.ok(pair > 0);
  assert.equal(single, 0);
  pair = 0;
  chunks.update(at(-15));
  assert.equal(pair, 0);
  assert.deepEqual([...mesh.geometry.index.array], [0, 1, 2, 3, 4, 5, 6, 7, 8]);
});

test('equal range remaps skip uploads in either tier order while retaining return hysteresis', () => {
  for (const first of [15, 30]) {
    const positions = [0, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 0, 1, 0, 1, 0, 0, 1];
    const mesh = new Mesh(new BufferGeometry().setAttribute('position', new Float32BufferAttribute(positions, 3)));
    const chunks = new CityChunks(new Group(), []);
    chunks.addStatic('slabs', mesh, { cameraOnly: true, cullRanges: 'compact',
      rangeLOD: { midAt: 10, farAt: 20, hysteresis: 2, returnHysteresis: 3 } });
    const { index } = mesh.geometry;
    chunks.update(at(-first));
    assert.deepEqual([...index.array], [0, 1, 2, 0, 2, 5]);
    const version = index.version;
    index.clearUpdateRanges();
    for (const distance of [30, 15, 30, 17, 8]) {
      chunks.update(at(-distance));
      assert.equal(index.version, version);
      assert.deepEqual(index.updateRanges, []);
    }
    chunks.update(at(-7));
    assert.equal(index.version, version + 1);
    assert.deepEqual([...index.array], [0, 1, 2, 3, 4, 5]);
  }
});

test('range reuse stays within a clipped draw and leaves collapsed faces and indexed sources intact', () => {
  const source = new BufferGeometry().setAttribute('position', new Float32BufferAttribute([
    -1, 0, 0, -2, 0, 0, -3, 0, 0,
    0, 0, 0, 1, 0, 0, 0, 0, 1,
    0, 0, 0, 0, 0, 1, 0, 0, 1,
  ], 3));
  source.setDrawRange(3, 6);
  const indexed = source.clone().setIndex([0, 1, 2, 3, 4, 5, 6, 7, 8]);
  const mesh = new Mesh(source), other = new Mesh(indexed);
  const chunks = new CityChunks(new Group(), []);
  chunks.addStatic('layers', new Group().add(mesh, other), { cameraOnly: true,
    cullRanges: 'compact', rangeSize: 2, rangeLOD: { midAt: 10, farAt: 20 } });
  chunks.update({ x: 0, y: 300, z: 0 });
  const { index, drawRange } = mesh.geometry;
  assert.equal(index.version, 0);
  chunks.update(at(50));
  assert.deepEqual(drawRange, { start: 3, count: 6 });
  assert.deepEqual([...index.array], [0, 1, 2, 3, 4, 5, 3, 5, 5]);
  assert.equal(other.geometry, indexed);
  chunks.update(at(0));
  assert.deepEqual([...index.array], [...indexed.index.array]);
});

test('wide paving remaps reach across long runs without crossing a UV seam or a range boundary', () => {
  const positions = [], uv = [];
  const faces = 24;
  // Both runs start and end on the same triangle. Only its middle
  // corner has a different texture coordinate at the end of each run.
  for (let run = 0; run < 2; run++) {
    for (let i = 0; i < faces; i++) {
      const last = i === faces - 1, x = last ? 0 : 2 * i;
      positions.push(x, 0, 0, x + 1, 0, 0, x, 0, 1);
      uv.push(0, 0, last ? 2 : 1, 0, 0, 1);
    }
  }
  const mesh = new Mesh(new BufferGeometry()
    .setAttribute('position', new Float32BufferAttribute(positions, 3))
    .setAttribute('uv', new Float32BufferAttribute(uv, 2)));
  const chunks = new CityChunks(new Group(), []);
  chunks.addStatic('strips', mesh, { cameraOnly: true, cullRanges: 'compact', rangeSize: faces,
    rangeLOD: { midAt: 8, farAt: 8, hysteresis: 4, returnHysteresis: 4 } });
  const { index } = mesh.geometry;
  const original = index.array.slice(), wide = original.slice();
  for (const base of [0, faces * 3]) {
    const end = base + (faces - 1) * 3;
    wide.set([base, end + 1, base + 2], end);
  }
  for (const [distance, expected] of [[0, original], [13, wide], [5, wide], [4, original]]) {
    chunks.update(at(-distance));
    assert.deepEqual(index.array, expected);
  }
});

test('compact unions keep a shadow-only run at its camera tier when it changes slots', () => {
  const positions = [];
  for (const x of [0, 40]) {
    positions.push(x, 0, 0, x + 1, 0, 0, x, 0, 1, x, 0, 0, x + 1, 0, 0, x + 1, 0, 1);
  }
  const mesh = new Mesh(new BufferGeometry().setAttribute('position', new Float32BufferAttribute(positions, 3)));
  const chunks = new CityChunks(new Group(), []);
  mesh.castShadow = true;
  chunks.addStatic('court', mesh, { cullRanges: 'compactUnion', rangeSize: 2,
    rangeLOD: { midAt: 10, farAt: 20, hysteresis: 2, returnHysteresis: 3, includeHeight: true } });
  const { index, drawRange } = mesh.geometry;
  const view = x => new Box3(new Vector3(x - 1, -1, -1), new Vector3(x + 2, 1, 2));
  const left = view(0), right = view(40), gap = view(20);
  const draw = (y, camera, sun) => {
    chunks.update({ x: 40, y, z: 0 }, camera, sun);
    return [...index.array.subarray(0, drawRange.count)];
  };
  const near = [6, 7, 8, 9, 10, 11], mid = [6, 7, 8, 6, 7, 11];
  assert.deepEqual(draw(0, gap, right), near);
  assert.deepEqual(draw(12, right, right), near);
  assert.deepEqual(draw(13, left, right), [0, 1, 2, 0, 1, 5, ...mid]);
  assert.deepEqual(draw(8, gap, right), mid);
  assert.deepEqual(draw(7, right, gap), near);
});

test('single range boundaries use the same corner search inside and beyond the hysteresis band', () => {
  // Only the wide search can reuse the first corner of the last face.
  for (const wide of [false, true]) {
    const mesh = new Mesh(new BufferGeometry().setAttribute('position', new Float32BufferAttribute([
      0, 0, 0, 1, 0, 0, 0, 0, 1,
      1, 0, 0, 2, 0, 0, 1, 0, 1,
      0, 0, 0, 1, 0, 1, 2, 0, 1,
    ], 3)));
    const chunks = new CityChunks(new Group(), []);
    const rangeLOD = { midAt: 10, hysteresis: 2, returnHysteresis: 3 };
    if (wide) rangeLOD.farAt = rangeLOD.midAt;
    chunks.addStatic('path', mesh, { cameraOnly: true, cullRanges: 'compact', rangeLOD });
    const { index } = mesh.geometry;
    const near = [...index.array], reused = [0, 1, 2, 1, 4, 5, wide ? 0 : 6, 5, 8];
    for (const [d, expected] of [[0, near], [12, near], [13, reused], [1000, reused], [8, reused], [7, near]]) {
      chunks.update(at(-d));
      assert.deepEqual([...index.array], expected);
    }
  }
});

test('compact blocks share outer distance checks and keep hidden ranges at their last visible tier', () => {
  const positions = [];
  // Two full blocks and a single trailing range. The last face reaches
  // past its neighbor for corner 0 only in the widest search.
  for (let i = 0; i < 129; i++) {
    const x = Math.floor(i / 64) * 100;
    positions.push(x, 0, 0, x + 1, 0, 0, x, 0, 1,
      x + 1, 0, 0, x + 2, 0, 0, x + 1, 0, 1,
      x, 0, 0, x + 1, 0, 1, x + 2, 0, 1);
  }
  const mesh = new Mesh(new BufferGeometry().setAttribute('position', new Float32BufferAttribute(positions, 3)));
  const chunks = new CityChunks(new Group(), []);
  chunks.addStatic('walk', mesh, { cameraOnly: true, cullRanges: 'compact', rangeSize: 3,
    rangeLOD: { midAt: 10, farAt: 20, hysteresis: 2, returnHysteresis: 3, includeHeight: true } });
  const { index, drawRange } = mesh.geometry;
  const all = { intersectsBox: () => true };
  function check(x, y, expected, view = all) {
    let reads = 0;
    chunks.update({ x, y, get z() { reads++; return 0; } }, view);
    assert.equal(drawRange.count, expected.length * 9);
    for (const [slot, level] of expected.entries()) {
      const offset = slot * 9;
      const tier = index.array[offset + 6] === index.array[offset] ? 2
        : index.array[offset + 3] === index.array[offset + 1] ? 1 : 0;
      assert.equal(tier, level, `slot ${slot} at ${x}, ${y}`);
    }
    return reads;
  }
  const far = Array(64).fill(2), near = Array(64).fill(0);
  assert.ok(check(100, 0, [...far, ...near, 2]) <= 68);
  assert.ok(check(100, 23, far, { intersectsBox: box => box.min.x < 50 }) <= 1);
  check(100, 12, [...far, ...near, 2]); // hidden middle block held near
  check(100, 22, [...far, ...Array(64).fill(1), 2]);
  assert.ok(check(100, 23, [...far, ...far, 2]) <= 1);
  check(200, 18, [...far, ...far, 2]);
  check(200, 17, [...far, ...far, 1]);
  check(200, 7, [...far, ...far, 0]);
});

test('a fully contained tiered batch still checks distance by block, including its short tail', () => {
  // Eight full blocks and a final pair of triangles. Only the closest
  // block needs per-range checks, even without any active clip planes.
  const positions = [];
  for (let i = 0; i < 513; i++) {
    const x = Math.floor(i / 64) * 100;
    positions.push(x, 0, 0, x + 1, 0, 0, x, 0, 1, x, 0, 0, x, 0, 1, x - 1, 0, 0);
  }
  const mesh = new Mesh(new BufferGeometry().setAttribute('position', new Float32BufferAttribute(positions, 3)));
  const chunks = new CityChunks(new Group(), []);
  chunks.addStatic('walk', mesh, { cameraOnly: true, cullRanges: 'compact', rangeSize: 2,
    rangeLOD: { midAt: 8, farAt: 8, hysteresis: 4, returnHysteresis: 4 } });
  const view = new Frustum().setFromProjectionMatrix(new Matrix4().makeOrthographic(-20, 820, 20, -20, -20, 20));
  for (const x of [0, 800, 400]) {
    let reads = 0;
    chunks.update({ x, get z() { reads++; return 0; } }, view);
    assert.ok(reads <= 1 + 9 + 64, 'one batch, nine blocks and at most one near block');
    const { index, drawRange } = mesh.geometry;
    assert.equal(drawRange.count, 513 * 6);
    for (let i = 0; i < 513; i++) {
      const near = Math.floor(i / 64) * 100 === x;
      assert.equal(index.getX(i * 6 + 3), i * 6 + (near ? 3 : 0));
    }
  }
});

test('range tiers require compact draws and ordered finite thresholds', () => {
  const make = (lod, cullRanges = 'compact') => new CityChunks(new Group(), [{
    id: 'road', bounds, cameraOnly: true, cullRanges, rangeLOD: { midAt: 10, farAt: 20, ...lod },
  }]);
  assert.throws(() => make({}, true), /Invalid range LOD/);
  for (const lod of [{ midAt: 21 }, { farAt: Infinity }, { hysteresis: -1 }, { returnHysteresis: 11 }, { distantAt: 25 }]) {
    assert.throws(() => make(lod), /Invalid range LOD/);
  }
});

test('camera-only ranges skip repeat submissions but prepare late loads and tier changes', async () => {
  const scene = new Scene(), camera = new PerspectiveCamera(), light = new DirectionalLight();
  const near = new Mesh(wallRuns()), far = new Mesh(wallRuns());
  const chunks = new CityChunks(scene, [{
    id: 'row', bounds: { ...bounds, minY: -1, maxY: 1 }, cameraOnly: true,
    cullRanges: 'compact', farAt: 20, visibleWithin: 40, hysteresis: 0,
    load: async () => ({}), build: () => ({ group: near, far }),
  }]);
  light.castShadow = true;
  const stop = chunks.watch(scene, camera, light);
  const draw = x => {
    camera.position.x = x;
    camera.updateMatrixWorld();
    camera.projectionMatrix.makeTranslation(x, 0, 0); // Fixed frustum, changing LOD distance.
    scene.onBeforeRender(null, scene, camera);
  };
  draw(0);
  await setImmediate();
  const submissions = [], { ranges } = chunks.chunks.get('row');
  for (const [mesh, update] of ranges) ranges.set(mesh, (...args) => {
    submissions.push(mesh === near ? 'near' : 'far');
    return update(...args);
  });
  draw(0);
  draw(0);
  aimSun(light, 20);
  draw(0);
  draw(10);
  assert.deepEqual(submissions, ['near']);
  draw(30);
  draw(31);
  draw(50);
  assert.equal(far.visible, false);
  draw(30);
  draw(0);
  assert.deepEqual(submissions, ['near', 'far', 'far', 'near']);
  chunks.update(at(0));
  draw(0);
  assert.equal(submissions.length, 6, 'manual reset and watched draw both prepare ranges');
  stop();
});

test('compact draws reuse a fixed camera until a cut, zoom, reset or new watcher', () => {
  const scene = new Scene(), camera = new PerspectiveCamera(60, 1, 1, 100);
  const chunks = new CityChunks(scene, []);
  const positions = [0, 20].flatMap(x => [x, 0, -10, x + 1, 0, -10, x, 1, -10]);
  const mesh = new Mesh(new BufferGeometry().setAttribute('position', new Float32BufferAttribute(positions, 3)));
  chunks.addStatic('paint', mesh, { cameraOnly: true, cullRanges: 'compact', rangeSize: 1 });
  const stop = chunks.watch(scene, camera);
  const checks = countCameraPlanes(chunks);
  const draw = x => {
    camera.position.x = x;
    camera.updateMatrixWorld();
    const before = checks();
    scene.onBeforeRender(null, scene, camera);
    return checks() - before;
  };
  const { index, drawRange } = mesh.geometry;
  assert.ok(draw(20) > 6);
  assert.equal(draw(20), 0, 'reuse the chunk box and compact draw');
  assert.deepEqual([...index.array.slice(0, drawRange.count)], [3, 4, 5]);
  chunks.update(at(20));
  assert.equal(drawRange.count, Infinity);
  assert.ok(draw(20) > 6);
  assert.deepEqual([...index.array.slice(0, drawRange.count)], [3, 4, 5]);
  draw(10);
  assert.equal(mesh.visible, false);
  assert.equal(draw(10), 0);
  assert.equal(mesh.visible, false);
  camera.zoom = 0.4;
  camera.updateProjectionMatrix();
  draw(10);
  assert.equal(drawRange.count, 6);
  stop();

  const detach = chunks.watch(scene, camera);
  draw(0);
  assert.deepEqual([...index.array.slice(0, drawRange.count)], [0, 1, 2]);
  detach();
  const rewatch = chunks.watch(scene, camera);
  draw(20); // both watchers start at revision one
  assert.deepEqual([...index.array.slice(0, drawRange.count)], [3, 4, 5]);
  rewatch();
});

test('compact runs inside the camera skip member checks while crossing runs still clip on turns', () => {
  const positions = [];
  for (let i = 0; i < 35; i++) {
    const x = i - 7.75;
    positions.push(x, 0, -10, x + 0.25, 0, -10, x, 1, -10);
  }
  const scene = new Scene(), camera = new PerspectiveCamera(90, 1, 1, 100);
  const mesh = new Mesh(new BufferGeometry().setAttribute('position', new Float32BufferAttribute(positions, 3)));
  const chunks = new CityChunks(scene, []);
  chunks.addStatic('panels', mesh, { cameraOnly: true, cullRanges: 'compact', rangeSize: 1 });
  const stop = chunks.watch(scene, camera);
  const draw = (x, first, count) => {
    camera.position.x = x;
    camera.updateMatrixWorld();
    scene.onBeforeRender(null, scene, camera);
    const { index, drawRange } = mesh.geometry;
    assert.equal(drawRange.count, 3 * count);
    assert.deepEqual([...index.array.slice(0, drawRange.count)], Array.from({ length: 3 * count }, (_, i) => 3 * first + i));
  };
  draw(0, 0, 18);
  draw(16, 14, 20);
  draw(30, 28, 7);
  stop();

  const view = new Box3(new Vector3(-10, -10, -20), new Vector3(10, 10, 0));
  let tests = 0;
  view.intersectsBox = box => {
    tests++;
    return Box3.prototype.intersectsBox.call(view, box);
  };
  chunks.update(at(0), view);
  assert.ok(tests < 25, 'only the run crossing the edge needs individual range tests');
  assert.equal(mesh.geometry.drawRange.count, 18 * 3);
});

test('compact ranges inherit only crossing camera planes from their own block', () => {
  const positions = [], xs = [];
  for (let i = 0; i < 128; i++) {
    // Alternate visible and clipped triangles. The second block crosses
    // the opposite side of the view, so it needs a fresh set of planes.
    const x = i % 2 === 0 ? 0 : i < 64 ? 12 : -12;
    xs.push(x);
    positions.push(x, 0, -10, x, 1, -10, x, 0, -11);
  }
  const scene = new Scene(), camera = new PerspectiveCamera(90, 1, 1, 100);
  const mesh = new Mesh(new BufferGeometry().setAttribute('position', new Float32BufferAttribute(positions, 3)));
  const chunks = new CityChunks(scene, []);
  chunks.addStatic('panels', mesh, { cameraOnly: true, cullRanges: 'compact', rangeSize: 1 });
  const stop = chunks.watch(scene, camera);
  const checks = countCameraPlanes(chunks);
  for (const x of [0, 12, -12, 0]) {
    camera.position.x = x;
    camera.updateMatrixWorld();
    const before = checks();
    scene.onBeforeRender(null, scene, camera);
    const { index, drawRange } = mesh.geometry;
    const expected = xs.flatMap((p, i) => p === x ? [3 * i, 3 * i + 1, 3 * i + 2] : []);
    assert.deepEqual([...index.array.slice(0, drawRange.count)], expected);
    assert.ok(checks() - before < 2 * xs.length, 'only one plane per triangle plus group checks');
  }
  stop();
});

test('compact blocks, runs and ranges try their own last rejecting plane first', () => {
  const positions = [];
  // Seven hidden blocks, seven hidden runs, then a run crossing both
  // side edges and the far plane. Only the last triangle is in view.
  for (let i = 0; i < 512; i++) {
    const x = i === 509 ? -20 : i === 510 ? 20 : 0;
    const z = i < 509 ? -30 : -10;
    positions.push(x, x, z, x + 1, x, z, x, x + 1, z);
  }
  const mesh = new Mesh(new BufferGeometry().setAttribute('position', new Float32BufferAttribute(positions, 3)));
  const chunks = new CityChunks(new Group(), []);
  chunks.addStatic('panels', mesh, { cameraOnly: true, cullRanges: 'compact', rangeSize: 1 });
  const view = new Frustum(), checks = countCameraPlanes(chunks);
  const draw = (near, far, first, count) => {
    view.setFromProjectionMatrix(new Matrix4().makeOrthographic(-5, 5, 5, -5, near, far));
    const before = checks();
    chunks.update(at(0), view);
    const { index, drawRange } = mesh.geometry;
    assert.equal(drawRange.count, count * 3);
    assert.deepEqual([...index.array.slice(0, drawRange.count)], Array.from({ length: count * 3 }, (_, i) => first * 3 + i));
    return checks() - before;
  };
  assert.ok(draw(1, 20, 511, 1) < 80, 'adjacent far-plane misses take one check');
  draw(20, 40, 0, 509);
  draw(1, 20, 511, 1);
});

test('large compact batches resolve shared planes once and restore the full index after a cut', () => {
  const positions = [];
  for (let i = 0; i < 1025; i++) {
    const x = i < 512 ? 0 : 12;
    positions.push(x, 0, -10, x, 1, -10, x, 0, -11);
  }
  const scene = new Scene(), camera = new PerspectiveCamera(90, 1, 1, 100);
  const mesh = new Mesh(new BufferGeometry().setAttribute('position', new Float32BufferAttribute(positions, 3)));
  const chunks = new CityChunks(scene, []);
  chunks.addStatic('panels', mesh, { cameraOnly: true, cullRanges: 'compact', rangeSize: 1 });
  const stop = chunks.watch(scene, camera);
  const checks = countCameraPlanes(chunks);
  const draw = (x, first, count) => {
    camera.position.x = x;
    camera.updateMatrixWorld();
    const before = checks();
    scene.onBeforeRender(null, scene, camera);
    const { index, drawRange } = mesh.geometry;
    assert.equal(drawRange.count, count * 3);
    assert.deepEqual([...index.array.slice(0, drawRange.count)], Array.from({ length: count * 3 }, (_, i) => first * 3 + i));
    return checks() - before;
  };
  assert.ok(draw(12, 512, 513) < 60, 'blocks only need the crossing plane');
  assert.equal(draw(6, 0, 1025), 18, 'only the chunk and batch boxes need testing');
  assert.ok(draw(0, 0, 512) < 60);
  stop();
});

test('a shorter compact draw can displace the middle of an otherwise intact run', () => {
  const positions = Array.from({ length: 17 }, (_, i) => {
    const x = i === 0 || i === 3 ? 0 : 10;
    return [x, 0, 0, x, 1, 0, x, 0, 1];
  }).flat();
  const mesh = new Mesh(new BufferGeometry().setAttribute('position', new Float32BufferAttribute(positions, 3)));
  const chunks = new CityChunks(new Group(), []);
  chunks.addStatic('row', mesh, { cameraOnly: true, cullRanges: 'compact', rangeSize: 1 });
  const view = new Box3(new Vector3(-1, -1, -1), new Vector3(1, 2, 2));
  chunks.update(at(0), view);
  const { index, drawRange } = mesh.geometry;
  assert.deepEqual([...index.array.slice(0, drawRange.count)], [0, 1, 2, 9, 10, 11]);
  // The first and eighth slots still match, but the second needs restoring.
  view.max.x = 11;
  chunks.update(at(0), view);
  assert.deepEqual([...index.array], Array.from({ length: 51 }, (_, i) => i));
});

test('contained compact runs move when a different-width range precedes the same source IDs', () => {
  const sizes = [1, 3, ...Array(17).fill(1)];
  const positions = sizes.flatMap((n, i) => {
    const x = i === 0 ? -10 : i === 1 ? 10 : i < 8 ? 40 : 0;
    return Array(n).fill([x, 0, 0, x, 1, 0, x, 0, 1]).flat();
  });
  const mesh = new Mesh(new BufferGeometry().setAttribute('position', new Float32BufferAttribute(positions, 3)));
  const chunks = new CityChunks(new Group(), []);
  chunks.addStatic('row', mesh, { cameraOnly: true, cullRanges: 'compact', rangeSize: sizes });
  const { index, drawRange } = mesh.geometry;
  let previous;
  for (const x of [-10, 0, 0, -10]) {
    index.clearUpdateRanges();
    const view = new Box3(new Vector3(x, -1, -1), new Vector3(x + 10, 2, 2));
    chunks.update(at(x), view);
    const expected = Array.from({ length: positions.length / 3 }, (_, i) => i)
      .filter(i => positions[3 * i] >= x && positions[3 * i] <= x + 10);
    assert.deepEqual([...index.array.slice(0, drawRange.count)], expected);
    if (x === previous) assert.deepEqual(index.updateRanges, []);
    previous = x;
  }
});

test('compact batches accept a whole visible block between a hidden block and a clipped tail', () => {
  const positions = [];
  for (let i = 0; i < 133; i++) positions.push(i, 0, 0, i, 1, 0, i, 0, 1);
  const mesh = new Mesh(new BufferGeometry().setAttribute('position', new Float32BufferAttribute(positions, 3)));
  const chunks = new CityChunks(new Group(), []);
  chunks.addStatic('panels', mesh, { cameraOnly: true, cullRanges: 'compact', rangeSize: 1 });
  const view = new Box3(new Vector3(64, -1, -1), new Vector3(130, 2, 2));
  const tested = [];
  view.intersectsBox = box => {
    tested.push([box.min.x, box.max.x]);
    return Box3.prototype.intersectsBox.call(view, box);
  };
  chunks.update(at(64), view);
  assert.ok(tested.some(([lo, hi]) => lo === 64 && hi === 127));
  assert.ok(!tested.some(([lo, hi]) => lo >= 64 && hi <= 127 && hi - lo < 63));
  assert.equal(tested.filter(([lo, hi]) => lo === 128 && hi === 132).length, 1,
    'the last block contains just one run');
  const { index, drawRange } = mesh.geometry;
  const drawn = () => [...index.array.slice(0, drawRange.count)];
  assert.deepEqual(drawn(), Array.from({ length: 67 * 3 }, (_, i) => 64 * 3 + i));
  view.min.x = 128;
  view.max.x = 132;
  chunks.update(at(128), view);
  assert.deepEqual(drawn(), Array.from({ length: 5 * 3 }, (_, i) => 128 * 3 + i));
  chunks.update(at(0));
  assert.deepEqual(drawn(), Array.from({ length: 133 * 3 }, (_, i) => i));
});

test('a lone compact tail range inherits the batch planes after a hidden or contained block', () => {
  const positions = [];
  for (let x = 0; x <= 64; x++) positions.push(x, 0, 0, x, 1, 0, x, 0, 1);
  const mesh = new Mesh(new BufferGeometry().setAttribute('position', new Float32BufferAttribute(positions, 3)));
  const chunks = new CityChunks(new Group(), []);
  chunks.addStatic('row', mesh, { cameraOnly: true, cullRanges: 'compact', rangeSize: 1 });
  const view = new Box3(new Vector3(64, -1, -1), new Vector3(65, 2, 2));
  const tested = [];
  view.clipBox = (box, mask, leaf) => {
    if (box.min.x === 64) tested.push([mask, leaf]);
    return !view.intersectsBox(box) ? -1 : view.containsBox(box) ? 0 : mask;
  };
  const { index, drawRange } = mesh.geometry;
  chunks.update(at(64), view);
  assert.deepEqual([...index.array.slice(0, drawRange.count)], [192, 193, 194]);
  view.min.x = 0;
  view.max.x = 63;
  chunks.update(at(0), view);
  assert.equal(drawRange.count, 64 * 3);
  assert.deepEqual(tested, [[ALL_PLANES, true], [ALL_PLANES, true]]);
});

test('compact batches skip hidden groups and keep visible ranges in order across a short tail', () => {
  const first = 255, tail = 4096;
  const positions = [];
  for (let i = 0; i < tail * 2 + 1; i++) {
    const x = Math.floor(i / 2) * 10;
    positions.push(x, 0, 0, x + 1, 0, 0, x, 0, 1);
  }
  const mesh = new Mesh(new BufferGeometry().setAttribute('position', new Float32BufferAttribute(positions, 3)));
  const chunks = new CityChunks(new Group(), []);
  chunks.addStatic('row', mesh, { cameraOnly: true, cullRanges: 'compact', rangeSize: 2 });
  const { index, drawRange } = mesh.geometry;
  const drawn = () => [...index.array.slice(0, drawRange.count)];
  let tests = 0;
  const view = { intersectsBox(box) {
    tests++;
    return [first * 10, (first + 1) * 10, tail * 10].some(x => box.min.x <= x && box.max.x >= x);
  } };
  chunks.update(at(first * 10), view);
  assert.ok(tests < 131, 'skip whole blocks before testing individual ranges');
  assert.deepEqual(drawn(), [...Array.from({ length: 12 }, (_, i) => first * 6 + i), tail * 6, tail * 6 + 1, tail * 6 + 2]);
  assert.deepEqual(index.updateRanges, [{ start: 0, count: 15 }]);
  index.clearUpdateRanges();
  const version = index.version;
  chunks.update(at(first * 10), view);
  assert.equal(index.version, version);
  assert.deepEqual(index.updateRanges, []);
  // Keep the first packed slot and move the short tail into the second.
  view.intersectsBox = box => [first * 10, tail * 10].some(x => box.min.x <= x && box.max.x >= x);
  chunks.update(at(first * 10), view);
  assert.deepEqual(drawn(), [...Array.from({ length: 6 }, (_, i) => first * 6 + i), tail * 6, tail * 6 + 1, tail * 6 + 2]);
  assert.deepEqual(index.updateRanges, [{ start: 6, count: 3 }]);
  chunks.update(at(5), new Box3(new Vector3(4, -1, -1), new Vector3(6, 1, 1)));
  assert.equal(mesh.visible, false); // inside a group but between its members
  chunks.update(at(0));
  assert.equal(mesh.visible, true);
  assert.deepEqual(drawn(), Array.from({ length: positions.length / 3 }, (_, i) => i));
});

for (const last of [255, 256, 65536]) test(`compact slots distinguish a gap of ${last} ranges from source order`, () => {
  const positions = new Float32Array((last + 1) * 6);
  positions[last * 6] = positions[last * 6 + 3] = 20;
  const source = new BufferGeometry().setAttribute('position', new Float32BufferAttribute(positions, 3));
  const lines = new LineSegments(source), chunks = new CityChunks(new Group(), []);
  chunks.addStatic('lines', lines, { cameraOnly: true, cullRanges: 'compact', rangeSize: 1 });
  const { index, drawRange } = lines.geometry;
  const view = new Box3(new Vector3(19, -1, -1), new Vector3(21, 1, 1));
  chunks.update(at(20), view);
  assert.equal(drawRange.count, 2);
  assert.deepEqual([...index.array.slice(0, 2)], [last * 2, last * 2 + 1]);
  const version = index.version;
  chunks.update(at(20), view);
  assert.equal(index.version, version);
  chunks.update(at(0));
  assert.deepEqual([...index.array.slice(0, 2)], [0, 1]);
  assert.deepEqual(drawRange, source.drawRange);
});

test('compact indexed triangles cache only copied runs within the draw window', t => {
  const source = new BufferGeometry().setAttribute('position', new Float32BufferAttribute([
    0, 0, 0, 1, 0, 0, 0, 0, 1, 20, 0, 0, 21, 0, 0, 20, 0, 1,
  ], 3));
  source.setIndex([0, 1, 2, 3, 4, 5, 5, 4, 3, 2, 1, 0, 3, 5, 4]).setDrawRange(3, 9);
  const views = t.mock.method(source.index.array, 'subarray');
  const mesh = new Mesh(source), chunks = new CityChunks(new Group(), []);
  chunks.addStatic('patches', mesh, { cameraOnly: true, cullRanges: 'compact', rangeSize: 2 });
  const { index, drawRange } = mesh.geometry;
  const slice = x => new Box3(new Vector3(x, -1, -1), new Vector3(x + 1, 1, 1));
  chunks.update(at(0));
  chunks.update(at(10), slice(10)); // hidden between the two runs
  chunks.update(at(20), slice(20)); // the first run is already in place
  assert.equal(views.mock.callCount(), 0);
  assert.equal(index.version, 0);
  chunks.update(at(0), slice(0));
  assert.deepEqual(views.mock.calls[0].arguments, [9, 12]);
  assert.deepEqual(drawRange, { start: 3, count: 3 });
  assert.deepEqual(index.updateRanges, [{ start: 3, count: 3 }]);
  assert.deepEqual([...index.array], [0, 1, 2, 2, 1, 0, 5, 4, 3, 2, 1, 0, 3, 5, 4]);
  chunks.update(at(20), slice(20));
  assert.deepEqual(drawRange, { start: 3, count: 6 });
  assert.deepEqual(index.array, source.index.array);
  assert.deepEqual(views.mock.calls[1].arguments, [3, 9]);
  chunks.update(at(0), slice(0));
  chunks.update(at(0));
  assert.equal(views.mock.callCount(), 2);
  assert.deepEqual(index.array, source.index.array);
  assert.deepEqual(drawRange, source.drawRange);
});

test('range bounds and compact copies both honor custom index readers on packed positions', () => {
  const source = new BufferGeometry().setAttribute('position', new Float32BufferAttribute([
    0, 0, 0, 1, 0, 0, 0, 1, 0, 20, 0, 0, 21, 0, 0, 20, 1, 0,
  ], 3)).setIndex([0, 1, 2, 3, 4, 5]);
  source.index.getX = i => 5 - source.index.array[i];
  const trimmed = new Mesh(source), packed = new Mesh(source);
  const chunks = new CityChunks(new Group(), []);
  chunks.addStatic('trim', trimmed, { cullRanges: true, rangeSize: 1 });
  chunks.addStatic('pack', packed, { cameraOnly: true, cullRanges: 'compact', rangeSize: 1 });
  chunks.update(at(0), new Box3(new Vector3(-1, -1, -1), new Vector3(1, 1, 1)));
  assert.deepEqual(trimmed.geometry.drawRange, { start: 3, count: 3 });
  assert.deepEqual(packed.geometry.drawRange, { start: 0, count: 3 });
  assert.deepEqual([...packed.geometry.index.array.slice(0, 3)], [2, 1, 0]);
  assert.deepEqual([...source.index.array], [0, 1, 2, 3, 4, 5]);
});

test('compact lazy lines preserve indexed slices, wide indices and the source buffer', async () => {
  const positions = new Float32Array(65538 * 3);
  positions[3] = 20;
  const source = new BufferGeometry().setAttribute('position', new Float32BufferAttribute(positions, 3));
  source.setIndex([1, 1, 0, 2, 1, 1, 65536, 65537]).setDrawRange(2, 6);
  const lines = new LineSegments(source);
  const entry = {
    id: 'lines', bounds: { ...bounds, maxX: 21 }, cullRanges: 'compact', rangeSize: 1,
    load: async () => ({}), build: () => ({ group: new Group().add(lines) }),
  };
  assert.throws(() => new CityChunks(new Group(), [entry]), /Invalid city chunk/);
  const chunks = new CityChunks(new Group(), [{ ...entry, cameraOnly: true }]);
  await chunks.preload();
  chunks.update(at(0), new Box3(new Vector3(-1, -1, -1), new Vector3(1, 1, 1)));
  assert.deepEqual(lines.geometry.drawRange, { start: 2, count: 4 });
  assert.deepEqual([...lines.geometry.index.array.slice(2, 6)], [0, 2, 65536, 65537]);
  assert.deepEqual([...source.index.array], [1, 1, 0, 2, 1, 1, 65536, 65537]);
  chunks.update(at(0));
  assert.deepEqual(lines.geometry.drawRange, source.drawRange);
  assert.deepEqual(lines.geometry.index.array, source.index.array);
});

test('lazy range sizes count complete indexed segments in filtered batches', async () => {
  const source = new BufferGeometry().setAttribute('position', new Float32BufferAttribute([
    0, 0, 0, 1, 0, 0, 20, 0, 0, 21, 0, 0,
  ], 3)).setIndex([0, 1, 0, 1, 0, 1, 2, 3]);
  source.setDrawRange(2, 6);
  const lines = new LineSegments(source), other = new LineSegments(source);
  const chunks = new CityChunks(new Group(), [{
    id: 'lanes', bounds: { ...bounds, maxX: 21 }, rangeSize: 2, cullRanges: mesh => mesh === lines,
    load: async () => ({}), build: () => ({ group: new Group().add(lines, other) }),
  }]);
  await chunks.preload();
  chunks.update(at(20), new Box3(new Vector3(20, -1, -1), new Vector3(21, 1, 1)));
  assert.deepEqual(lines.geometry.drawRange, { start: 6, count: 2 });
  assert.deepEqual(other.geometry.drawRange, { start: 2, count: 6 });
});

test('mixed groups size fixed batches once and leave animated and instanced siblings alone', () => {
  const source = new BufferGeometry().setAttribute('position', new Float32BufferAttribute([
    0, 0, 0, 1, 0, 0, 0, 0, 1, 20, 0, 0, 21, 0, 0, 20, 0, 1,
  ], 3)).setIndex([0, 1, 2, 3, 4, 5, 3, 4, 5]);
  const uv = new Float32BufferAttribute(new Float32Array(12), 2).setUsage(DynamicDrawUsage);
  source.setAttribute('uv', uv);
  const small = new Mesh(source), large = new Mesh(source), moving = new Mesh(source);
  const ordinary = new Mesh(source), instances = new InstancedMesh(source, undefined, 1);
  const sized = [], chunks = new CityChunks(new Group(), []);
  chunks.addStatic('row', new Group().add(small, large, moving, ordinary, instances), {
    cullRanges: mesh => mesh !== moving,
    rangeSize(mesh) {
      sized.push(mesh);
      if (mesh === small) return 1;
      if (mesh === large) return 2;
    },
  });
  const view = new Box3(new Vector3(-1, -1, -1), new Vector3(1, 1, 1));
  chunks.update(at(0), view);
  assert.deepEqual(small.geometry.drawRange, { start: 0, count: 3 });
  assert.deepEqual(large.geometry.drawRange, { start: 0, count: 6 });
  // Independent draw windows must retain the animator's live UV buffer.
  assert.equal(small.geometry.attributes.uv, uv);
  assert.equal(large.geometry.attributes.uv, uv);
  chunks.update(at(10), view.translate(new Vector3(10, 0, 0)));
  assert.equal(small.visible, false);
  assert.equal(large.visible, true);
  chunks.update(at(0));
  assert.deepEqual(sized, [small, large, ordinary]);
  for (const mesh of [moving, ordinary, instances]) assert.equal(mesh.geometry, source);
  assert.equal(source.drawRange.count, Infinity);
});

test('range callbacks receive the build result once per selected mesh at installation', async t => {
  for (const padded of [false, true]) {
    const result = { group: new Mesh(new BoxGeometry()), size: 2, padding: 0.25 };
    const size = t.mock.fn((mesh, built) => built.size);
    const margin = t.mock.fn((mesh, built) => built.padding);
    const chunks = new CityChunks(new Group(), [{
      id: 'row', bounds, cullRanges: true, rangeSize: size, rangePadding: padded ? margin : 0,
      load: async () => ({}), build: () => result,
    }]);
    await chunks.preloadId('row');
    chunks.update(at(0));
    chunks.update(at(-1));
    for (const callback of padded ? [size, margin] : [size]) {
      assert.equal(callback.mock.callCount(), 1);
      assert.equal(callback.mock.calls[0].arguments[0], result.group);
      assert.equal(callback.mock.calls[0].arguments[1], result);
    }
  }
});

test('a bad per-mesh size leaves all tiers detached and allows a corrected retry', async () => {
  const parent = new Group(), source = new BoxGeometry();
  const near = new Mesh(source), far = new Mesh(source);
  let size = 0;
  const chunks = new CityChunks(parent, [{
    id: 'bad', bounds, cullRanges: true, rangeSize: mesh => mesh === near ? 1 : size,
    load: async () => ({}), build: () => ({ group: near, far }),
  }]);
  await assert.rejects(chunks.preload(), /rangeSize/);
  assert.equal(near.geometry, source);
  const leaf = new Mesh(source);
  assert.throws(() => chunks.addStatic('leaf', leaf, { cullRanges: true, rangeSize: () => -1 }), /rangeSize/);
  assert.equal(parent.children.length, 0);
  size = 2;
  await chunks.preload();
  chunks.addStatic('leaf', leaf, { cullRanges: true, rangeSize: () => 3 });
  assert.deepEqual(parent.children, [near, far, leaf]);
});

test('nearby triangle ranges restart the count and distance anchor at either limit', () => {
  const xyz = [0, 1, 2, 6, 7, 20, 21, 22].flatMap(x => [x, 0, 0, x + 1, 0, 0, x, 0, 1]);
  assert.deepEqual(nearbyTriangleRanges(xyz, 5), [3, 2, 3]);
  assert.deepEqual(nearbyTriangleRanges(xyz, 5, 2), [2, 2, 1, 2, 1]);
  for (const cap of [0, -1, 1.5, NaN]) assert.throws(() => nearbyTriangleRanges(xyz, 5, cap), RangeError);
});

test('indexed panels use triangle order for proximity and preserve complete parts', () => {
  const xyz = [20, 0, 2].flatMap(x => [x, 0, 0, x + 1, 0, 0, x + 1, 1, 0, x, 1, 0]);
  const indices = [4, 8, 0].flatMap(i => [i, i + 1, i + 2, i, i + 2, i + 3]);
  const geometry = new BufferGeometry().setAttribute('position', new Float32BufferAttribute(xyz, 3)).setIndex(indices);
  const expanded = geometry.toNonIndexed();
  const ranges = meshTriangleRanges(3, 4);
  assert.deepEqual(ranges({ geometry }), [4, 2]);
  assert.deepEqual(ranges({ geometry: expanded }), ranges({ geometry }));
  const parts = { trianglesPerPart: 2, radius: 3 };
  assert.deepEqual(nearbyPartRanges(xyz, parts, geometry.index.array), [4, 2]);
  assert.deepEqual(nearbyPartRanges(xyz, { ...parts, maxParts: 1 }, indices), [2, 2, 2]);
  assert.throws(() => nearbyPartRanges(xyz, parts, indices.slice(3)), RangeError);
});

test('disconnected indexed and expanded runs split within the original proximity cuts', () => {
  const positions = [0, 1, 2, 3, 4, 5, 6, 7, 8].flatMap(x => [x, 0, 0]);
  const geometry = new BufferGeometry().setAttribute('position', new Float32BufferAttribute(positions, 3));
  // The third triangle reaches back to the first. The fifth reuses a
  // vertex of the first run but none of the fourth triangle's corners.
  geometry.setIndex([0, 1, 2, 2, 3, 4, 5, 0, 1, 6, 7, 8, 0, 1, 2, 2, 3, 4]);
  const split = meshTriangleRanges(10, 5, { splitDisconnected: true });
  assert.deepEqual(meshTriangleRanges(10, 5)({ geometry }), [5, 1]);
  assert.deepEqual(split({ geometry }), [3, 1, 1, 1]);
  const expanded = geometry.toNonIndexed();
  assert.deepEqual(split({ geometry: expanded }), [3, 1, 1, 1]);
  // A new layer breaks the run even if it reuses the last layer's corner.
  for (const source of [geometry, expanded]) {
    assert.deepEqual(connectedTriangleRanges(source, [1, 5]), [1, 1, 1, 1, 2]);
  }
  assert.equal(expanded.index, null);
  assert.equal(split({ geometry: geometry.clone().setIndex(null) }), 1);
  assert.equal(split({ geometry: geometry.clone().setIndex([]) }), undefined);
});

test('proximity groups keep whole parts and cull against corners beyond the grouping radius', () => {
  const xyz = [0, 2, 4, 20, 21, 22].flatMap(x => [
    x, 0, 0, x + 1, 0, 0, x, 0, 1,
    x, 6, 0, x + 1, 6, 0, x, 6, 1,
  ]);
  const options = { trianglesPerPart: 2, radius: 3 };
  const rangeSize = nearbyPartRanges(xyz, options);
  assert.deepEqual(rangeSize, [4, 2, 6]);
  assert.deepEqual(nearbyPartRanges(xyz, { ...options, maxParts: 2 }), [4, 2, 4, 2]);
  assert.equal(nearbyPartRanges([], options), undefined);
  assert.throws(() => nearbyPartRanges(xyz.slice(9), options), RangeError);
  assert.throws(() => nearbyPartRanges(xyz, { ...options, trianglesPerPart: 0 }), RangeError);

  const mesh = new Mesh(new BufferGeometry().setAttribute('position', new Float32BufferAttribute(xyz, 3)));
  const chunks = new CityChunks(new Group(), []);
  chunks.addStatic('parts', mesh, { cullRanges: true, rangeSize });
  const gap = new Box3(new Vector3(10, 0, 0), new Vector3(12, 7, 1));
  const top = new Box3(new Vector3(4, 5, 0), new Vector3(5, 7, 1));
  chunks.update(at(10), gap, top);
  assert.equal(mesh.visible, true);
  assert.deepEqual(mesh.geometry.drawRange, { start: 12, count: 6 });
  chunks.update(at(10), gap, gap);
  assert.equal(mesh.visible, false);
});

test('indexed proximity ranges follow draw order and compact shared corners across a gap', () => {
  const xyz = [0, 20].flatMap(x => [x, 0, 0, x + 1, 0, 0, x, 0, 1, x + 1, 0, 1]);
  const indices = new Uint16Array([4, 5, 6, 6, 5, 7, 0, 1, 2, 2, 1, 3, 4, 6, 7]);
  const rangeSize = nearbyTriangleRanges(xyz, 5, 4, indices);
  assert.deepEqual(rangeSize, [2, 2, 1]);
  assert.deepEqual(nearbyTriangleRanges(xyz, 50, 3, indices), [3, 2]);
  assert.equal(nearbyTriangleRanges(xyz, 5, 2, []), undefined);
  assert.throws(() => nearbyTriangleRanges(xyz, 5, 2, indices.subarray(1)), RangeError);

  const mesh = new Mesh(new BufferGeometry().setAttribute('position', new Float32BufferAttribute(xyz, 3))
    .setIndex(new Uint16BufferAttribute(indices, 1)));
  const chunks = new CityChunks(new Group(), []);
  chunks.addStatic('tiles', mesh, { cameraOnly: true, cullRanges: 'compact', rangeSize });
  chunks.update(at(20), new Box3(new Vector3(19, -1, -1), new Vector3(22, 1, 2)));
  const { index, drawRange } = mesh.geometry;
  assert.deepEqual([...index.array.slice(0, drawRange.count)], [4, 5, 6, 6, 5, 7, 4, 6, 7]);
  chunks.update(at(10), new Box3(new Vector3(9, -1, -1), new Vector3(11, 1, 2)));
  assert.equal(mesh.visible, false);
});

test('nearby triangles stay anchored to the first corner and retain full culling bounds', () => {
  const points = new Float32Array([
    0, 0, 0, 1, 0, 0, 0, 0, 1,
    3, 0, 4, 4, 0, 4, 3, 0, 5,
    6, 0, 8, 7, 0, 8, 6, 0, 9,
    6, 6, 8, 20, 6, 8, 6, 6, 9,
  ]);
  const rangeSize = nearbyTriangleRanges(points, 5);
  assert.deepEqual(rangeSize, [2, 1, 1]);
  const mesh = new Mesh(new BufferGeometry().setAttribute('position', new Float32BufferAttribute(points, 3)));
  const chunks = new CityChunks(new Group(), []);
  chunks.addStatic('paint', mesh, { cameraOnly: true, cullRanges: 'compact', rangeSize });
  chunks.update(at(12), new Box3(new Vector3(11, -1, 7), new Vector3(13, 7, 10)));
  assert.equal(mesh.visible, true);
  assert.equal(mesh.geometry.drawRange.count, 3);
  assert.deepEqual([...mesh.geometry.index.array.slice(0, 3)], [9, 10, 11]);
  assert.equal(nearbyTriangleRanges([], 5), undefined);
  assert.throws(() => nearbyTriangleRanges(points.subarray(1), 5), RangeError);
  assert.throws(() => nearbyTriangleRanges(points, 0), RangeError);
});

test('nearby line ranges count complete segments and cull against both endpoints', () => {
  const points = new Float32Array([
    0, 0, 0, 1, 0, 0,
    3, 4, 0, 4, 4, 0,
    6, 8, 0, 20, 8, 0,
    30, 0, 0, 31, 0, 0,
  ]);
  const rangeSize = nearbySegmentRanges(points, 5);
  assert.deepEqual(rangeSize, [2, 1, 1]);
  assert.deepEqual(nearbySegmentRanges(points, 50, 3), [3, 1]);
  // Segment starts follow the index, including a reused endpoint.
  const indices = new Uint16Array([6, 7, 0, 2, 2, 3, 4, 5]);
  assert.deepEqual(nearbySegmentRanges(points, 5, 3, indices), [1, 2, 1]);
  assert.throws(() => nearbySegmentRanges(points, 5, 3, indices.subarray(1)), RangeError);
  assert.equal(nearbySegmentRanges([], 5), undefined);
  assert.throws(() => nearbySegmentRanges(points.subarray(3), 5), RangeError);
  const lines = new LineSegments(new BufferGeometry().setAttribute('position', new Float32BufferAttribute(points, 3)));
  const chunks = new CityChunks(new Group(), []);
  chunks.addStatic('edges', lines, { cameraOnly: true, cullRanges: 'compact', rangeSize });
  const view = new Box3(new Vector3(19, 7, -1), new Vector3(21, 9, 1));
  chunks.update(at(20), view);
  assert.equal(lines.visible, true);
  assert.equal(lines.geometry.drawRange.count, 2);
  assert.deepEqual([...lines.geometry.index.array.slice(0, 2)], [4, 5]);
  chunks.update(at(25), view.translate(new Vector3(5, 0, 0)));
  assert.equal(lines.visible, false);
});

test('packed site ranges skip empty sites and keep distant footprints out of the same box', () => {
  const xyz = [], ranges = packedTriangleRanges(xyz);
  const triangle = x => xyz.push(x, 0, 0, x + 1, 0, 0, x, 0, 1);
  triangle(0);
  triangle(1);
  ranges.finish();
  ranges.finish();
  triangle(20);
  ranges.finish();
  assert.deepEqual(ranges.sizes, [2, 1]);
  const mesh = new Mesh(new BufferGeometry().setAttribute('position', new Float32BufferAttribute(xyz, 3)));
  const chunks = new CityChunks(new Group(), []);
  chunks.addStatic('sites', mesh, { cameraOnly: true, cullRanges: 'compact', rangeSize: ranges.sizes });
  const view = new Box3(new Vector3(9, -1, -1), new Vector3(11, 1, 1));
  chunks.update(at(10), view);
  assert.equal(mesh.visible, false);
  chunks.update(at(20), view.translate(new Vector3(10, 0, 0)));
  assert.equal(mesh.visible, true);
  assert.equal(mesh.geometry.drawRange.count, 3);
  assert.deepEqual([...mesh.geometry.index.array.slice(0, 3)], [6, 7, 8]);
});

test('a partial packed triangle cannot advance the site boundary', () => {
  const xyz = [0, 0, 0], ranges = packedTriangleRanges(xyz);
  assert.throws(ranges.finish, RangeError);
  xyz.push(1, 0, 0, 0, 0, 1);
  ranges.finish();
  assert.deepEqual(ranges.sizes, [1]);
});

test('triangle ranges count only new indexed and unindexed pieces at each boundary', () => {
  const pieces = [], ranges = triangleRanges(pieces);
  const box = new BoxGeometry();
  pieces.push(box, box.toNonIndexed());
  ranges.finish();
  ranges.finish();
  pieces.push(box);
  ranges.finish();
  assert.deepEqual(ranges.sizes, [24, 12]);
});

test('uneven draws keep a high-offset unlisted tail when trimming and compacting', () => {
  for (const end of [256, 65536]) {
    const geometry = new BufferGeometry().setAttribute('position', new Float32BufferAttribute([
      0, 0, 0, 1, 0, 0, 20, 0, 0, 21, 0, 0,
    ], 3));
    const indices = new Uint16Array(end);
    indices.set([0, 1, 0, 1, 2, 3], end - 6);
    geometry.setIndex(new Uint16BufferAttribute(indices, 1));
    geometry.setDrawRange(end - 6, 6);
    const chunks = new CityChunks(new Group(), []);
    const normal = new LineSegments(geometry), compact = new LineSegments(geometry);
    chunks.addStatic('normal', normal, { cullRanges: true, rangeSize: [2] });
    chunks.addStatic('compact', compact, { cameraOnly: true, cullRanges: 'compact', rangeSize: [2] });
    chunks.update(at(20), new Box3(new Vector3(19, -1, -1), new Vector3(22, 1, 1)));
    assert.deepEqual(normal.geometry.drawRange, { start: end - 2, count: 2 });
    assert.deepEqual(compact.geometry.drawRange, { start: end - 6, count: 2 });
    assert.deepEqual([...compact.geometry.index.array.slice(end - 6, end - 4)], [2, 3]);
    chunks.update(at(0));
    assert.deepEqual(compact.geometry.index.array, indices);
  }
});

test('uneven line ranges respect indexed slices, unlisted tails and per-pass restores', () => {
  const source = new BufferGeometry().setAttribute('position', new Float32BufferAttribute(
    [0, 10, 20].flatMap(x => [x, 0, 0, x + 1, 0, 0]), 3));
  source.setIndex([0, 1, 0, 1, 0, 1, 2, 3, 4, 5, 4, 5, 0, 1]);
  source.setDrawRange(2, 10);
  const lines = new LineSegments(source), camera = new PerspectiveCamera();
  const chunks = new CityChunks(new Group(), []);
  chunks.addStatic('lines', lines, { cullRanges: true, rangeSize: () => [2, 1] });
  const slice = x => new Box3(new Vector3(x, -1, -1), new Vector3(x + 1, 1, 1));
  const view = slice(10), shadow = slice(20);
  chunks.update(at(10), view, shadow, { camera, view, sun: { getFrustum: () => shadow }, isSunDraw: () => true });
  const union = { start: 6, count: 6 };
  assert.deepEqual(lines.geometry.drawRange, union);
  lines.onBeforeRender(null, null, camera);
  assert.deepEqual(lines.geometry.drawRange, { start: 6, count: 2 });
  lines.onAfterRender(null, null, camera);
  assert.deepEqual(lines.geometry.drawRange, union);
  lines.onBeforeShadow();
  assert.deepEqual(lines.geometry.drawRange, { start: 8, count: 4 });
  lines.onAfterShadow();
  assert.deepEqual(lines.geometry.drawRange, union);
  chunks.update(at(0));
  assert.deepEqual(lines.geometry.drawRange, source.drawRange);
});

for (const indexed of [false, true]) test(`uneven compact ranges track shifted and overwritten slots (indexed: ${indexed})`, () => {
  const positions = [];
  for (const x of [-10, 0, 10, 10, 10, 10, 20, 20, 30, 40]) positions.push(x, 0, 0, x + 1, 0, 0);
  const source = new BufferGeometry().setAttribute('position', new Float32BufferAttribute(positions, 3));
  const ids = Array.from({ length: 20 }, (_, i) => indexed ? i ^ 1 : i);
  if (indexed) source.setIndex(ids);
  source.setDrawRange(2, 16);
  const lines = new LineSegments(source), chunks = new CityChunks(new Group(), []);
  chunks.addStatic('lines', lines, { cameraOnly: true, cullRanges: 'compact', rangeSize: () => [1, 4, 2] });
  const index = lines.geometry.index;
  const draw = (...xs) => {
    chunks.update(at(0), { intersectsBox: box => xs.some(x => x >= box.min.x && x <= box.max.x) });
    const expected = ids.slice(2, 18).filter(id => xs.includes(positions[(id & ~1) * 3]));
    assert.equal(lines.visible, expected.length > 0);
    assert.deepEqual(lines.geometry.drawRange, { start: 2, count: expected.length });
    assert.deepEqual([...index.array.slice(2, 2 + expected.length)], expected);
  };
  draw(0, 20);
  draw(10, 20); // same second slot, different destination
  draw(0, 20);
  draw(10); // one wide range overwrites both previous slots
  draw(0, 20, 30); // include the unlisted tail
  index.clearUpdateRanges();
  draw(0, 20, 30);
  assert.deepEqual(index.updateRanges, []);
  draw(5); // inside the chunk, between the first two ranges
  chunks.update(at(0));
  assert.deepEqual([...index.array], ids);
  assert.deepEqual(lines.geometry.drawRange, source.drawRange);
});

test('invalid range sizes are rejected before scanning or attaching geometry', () => {
  const parent = new Group(), chunks = new CityChunks(parent, []);
  for (const rangeSize of [0, -1, 0.5, NaN, Infinity, null, '1', [], [1, 0], [2, 1.5], [2, undefined]]) {
    const options = { cullRanges: true, rangeSize };
    assert.throws(() => chunks.addStatic('bad', new Mesh(new BoxGeometry()), options), /rangeSize/);
    assert.throws(() => new CityChunks(parent, [{ id: 'bad', bounds, ...options }]), /rangeSize/);
  }
  for (const rangeSize of [[2, 0], () => [2, 0]]) {
    const options = { cameraOnly: true, cullRanges: 'compact', rangeSize };
    assert.throws(() => chunks.addStatic('bad', new Mesh(new BoxGeometry()), options), /rangeSize/);
  }
  assert.equal(parent.children.length, 0);
});

test('indexed lines respect the original slice, camera-only mode and shared geometry', () => {
  const chunks = new CityChunks(new Group(), []);
  const source = new BufferGeometry().setAttribute('position', new Float32BufferAttribute([
    0, 0, 0, 1, 0, 0, 20, 0, 0, 21, 0, 0,
  ], 3));
  const run = 512 * 2;
  source.setIndex([0, 1, ...Array.from({ length: run }, (_, i) => 2 + i % 2), 0, 1, 2, 3]);
  source.setDrawRange(2, run + 2);
  const first = new LineSegments(source), second = new LineSegments(source);
  for (const [name, mesh] of [['first', first], ['second', second]]) {
    chunks.addStatic(name, mesh, { cullRanges: true, cameraOnly: name === 'first' });
  }
  const camera = new Box3(new Vector3(-1, -1, -1), new Vector3(1, 1, 1));
  const shadow = camera.clone().translate(new Vector3(20, 0, 0));
  chunks.update(at(0), camera, shadow);
  assert.deepEqual(first.geometry.drawRange, { start: 2 + run, count: 2 });
  assert.deepEqual(second.geometry.drawRange, { start: 2, count: run + 2 });
  assert.deepEqual(source.drawRange, { start: 2, count: run + 2 });
  assert.equal(first.geometry.index, source.index);
  chunks.update(at(0));
  assert.deepEqual(first.geometry.drawRange, source.drawRange);
});

test('non-indexed range bounds respect draw offsets, short tails and custom position readers', () => {
  for (const shift of [0, 100]) {
    const position = new Float32BufferAttribute([
      -10, 0, 0, -9, 0, 0, -10, 1, 0,
      0, 0, 0, 1, 0, 0, 0, 1, 0, 2, 0, 0, 3, 0, 0, 3, 1, 0,
      10, 0, 0, 11, 0, 0, 10, 1, 2,
      20, 0, 0, 21, 0, 0, 20, 1, 0,
    ], 3);
    if (shift) position.getZ = i => position.array[i * 3 + 2] + shift;
    const source = new BufferGeometry().setAttribute('position', position);
    source.setDrawRange(3, 9);
    const mesh = new Mesh(source), chunks = new CityChunks(new Group(), []);
    chunks.addStatic('panels', mesh, { cullRanges: true, rangeSize: 2 });
    for (const [x, y, z, start, count] of [[3, 1, 0, 3, 6], [11, 1, 2, 9, 3]]) {
      const corner = new Vector3(x, y, z + shift);
      chunks.update(at(x), new Box3(corner, corner));
      assert.equal(mesh.visible, true);
      assert.deepEqual(mesh.geometry.drawRange, { start, count });
    }
    const excluded = new Vector3(20, 0, shift);
    chunks.update(at(20), new Box3(excluded, excluded));
    assert.equal(mesh.visible, false);
  }
});

test('static ranges respect normalized interleaved coordinates and reflected world bounds', () => {
  const data = new InterleavedBuffer(new Int8Array([
    37, -127, 0, 0, 37, 0, -127, 0, 37, 0, 0, -127,
    37, 0, 0, 0, 37, 127, 0, 0, 37, 0, 127, 127,
  ]), 4);
  const source = new BufferGeometry().setAttribute('position', new InterleavedBufferAttribute(data, 3, 1, true));
  source.setIndex([3, 4, 5, 0, 1, 2]);
  const mesh = new Mesh(source), chunks = new CityChunks(new Group(), []);
  mesh.scale.set(-2, 3, 4);
  mesh.position.set(10, 1, -2);
  chunks.addStatic('panels', mesh, { cullRanges: true, rangeSize: 1 });
  for (const [x, y, z, start] of [[8, 4, 2, 0], [12, -2, -6, 3]]) {
    const corner = new Vector3(x, y, z);
    chunks.update(at(x), new Box3(corner, corner));
    assert.equal(mesh.visible, true);
    assert.deepEqual(mesh.geometry.drawRange, { start, count: 3 });
  }
});

test('custom instanced geometry keeps its original draw path', () => {
  const chunks = new CityChunks(new Group(), []);
  const source = new InstancedBufferGeometry();
  source.setAttribute('position', new Float32BufferAttribute(new Float32Array(3 * 3 * 1024), 3));
  const mesh = new Mesh(source);
  chunks.addStatic('custom', mesh, { cullRanges: true });
  chunks.update(at(0), new Box3(new Vector3(-1, -1, -1), new Vector3(1, 1, 1)));
  assert.equal(mesh.geometry, source);
  assert.equal(mesh.geometry.drawRange.count, Infinity);
});

function wallRuns() {
  const source = new BufferGeometry().setAttribute('position', new Float32BufferAttribute([
    0, 0, 0, 1, 0, 0, 0, 1, 0, 10, 0, 0, 11, 0, 0, 10, 1, 0,
  ], 3));
  return source.setIndex([...Array.from({ length: 512 * 3 }, (_, i) => i % 3), 3, 4, 5]);
}

function separatedWalls(runSize = 512) {
  // Two pairs of visible walls around a long, off-screen middle section.
  const geometry = wallRuns();
  geometry.setAttribute('position', new Float32BufferAttribute([
    ...geometry.attributes.position.array, 30, 0, 0, 31, 0, 0, 30, 1, 0,
  ], 3));
  const middle = 256 * runSize * 3;
  const indices = new Uint16Array(middle + 12);
  for (let i = 6; i < middle + 6; i++) indices[i] = 6 + i % 3;
  indices.set([0, 1, 2, 3, 4, 5]);
  indices.set([3, 4, 5, 0, 1, 2], middle + 6);
  geometry.setIndex(new Uint16BufferAttribute(indices, 1));
  return { geometry, sizes: [1, 1, ...Array(256).fill(runSize), 1, 1], right: middle + 6 };
}

test('mixed chunks pack selected static surfaces and leave sibling buffers in place', () => {
  for (const rangeSize of [1, () => 1]) {
    const chunks = new CityChunks(new Group(), []);
    const { geometry } = separatedWalls(1);
    const packed = new Mesh(geometry), trimmed = new Mesh(geometry), skipped = new Mesh(geometry);
    const selected = [];
    chunks.addStatic('court', new Group().add(packed, trimmed, skipped), {
      rangeSize,
      cullRanges(mesh) {
        selected.push(mesh);
        return mesh === packed ? 'compactUnion' : mesh === trimmed;
      },
    });
    assert.deepEqual(selected, [packed, trimmed, skipped]);
    assert.equal(skipped.geometry, geometry);
    assert.equal(trimmed.geometry.index, geometry.index);
    assert.notEqual(packed.geometry.index, geometry.index);
    const slice = x => new Box3(new Vector3(x - 1, -1, -1), new Vector3(x + 2, 2, 1));
    chunks.update(at(0), slice(0), slice(10));
    assert.deepEqual(packed.geometry.drawRange, { start: 0, count: 12 });
    assert.deepEqual(trimmed.geometry.drawRange, { start: 0, count: geometry.index.count });
    chunks.update(at(0), slice(10));
    assert.deepEqual(packed.geometry.drawRange, { start: 0, count: 6 });
    assert.deepEqual(trimmed.geometry.drawRange, { start: 3, count: geometry.index.count - 6 });
    assert.equal(selected.length, 3);
    chunks.update(at(0));
    assert.deepEqual(packed.geometry.index.array, geometry.index.array);
  }
});

test('compact union keeps camera and sun ranges once in source order as either frustum moves', () => {
  const scene = new Scene(), camera = new PerspectiveCamera(), light = new DirectionalLight();
  const chunks = new CityChunks(scene, []);
  const { geometry, sizes } = separatedWalls(2);
  const mesh = new Mesh(geometry);
  mesh.castShadow = light.castShadow = true;
  chunks.addStatic('walls', mesh, { cullRanges: 'compactUnion', rangeSize: sizes });
  const { drawRange, index } = mesh.geometry;
  const drawn = () => [...index.array.subarray(0, drawRange.count)];
  assert.notEqual(index, geometry.index);
  const stop = chunks.watch(scene, camera, light);
  const renderer = { isWebGLRenderer: true, shadowMap: { enabled: true } };
  const frame = () => scene.onBeforeRender(renderer, scene, camera);
  camera.position.z = 5;
  camera.updateMatrixWorld();
  aimSun(light, 10);
  frame();
  const both = [0, 1, 2, 3, 4, 5, 3, 4, 5, 0, 1, 2];
  assert.deepEqual(drawn(), both);
  const version = index.version;
  frame();
  assert.equal(index.version, version);
  aimSun(light, 0);
  frame();
  assert.deepEqual(drawn(), [0, 1, 2, 0, 1, 2]);
  camera.position.x = 10;
  camera.updateMatrixWorld();
  frame();
  assert.deepEqual(drawn(), both);
  renderer.shadowMap.enabled = false;
  frame();
  assert.deepEqual(drawn(), [3, 4, 5, 3, 4, 5]);
  renderer.shadowMap.enabled = true;
  frame();
  assert.deepEqual(drawn(), both);
  stop();
  chunks.update(at(0));
  assert.deepEqual(index.array, geometry.index.array);
});

test('compact union trims each pass after removing interior gaps without another upload', () => {
  const scene = new Scene(), camera = new PerspectiveCamera(), light = new DirectionalLight();
  const chunks = new CityChunks(scene, []);
  const { geometry, sizes, right } = separatedWalls(2);
  // Two camera faces, a long gap, then two light faces. Make the last
  // pair a single range to exercise unequal lengths in the packed index.
  geometry.index.array.set([0, 1, 2], 3);
  geometry.index.array.set([3, 4, 5], right + 3);
  sizes.splice(-2, 2, 2);
  const mesh = new Mesh(geometry);
  mesh.castShadow = light.castShadow = true;
  chunks.addStatic('walls', mesh, { cullRanges: 'compactUnion', rangeSize: sizes });
  const { drawRange, index } = mesh.geometry;
  const stop = chunks.watch(scene, camera, light);
  const renderer = { isWebGLRenderer: true, shadowMap: { enabled: true } };
  function frame(x, sun, viewStart, sunStart) {
    camera.position.set(x, 0, 5);
    camera.updateMatrixWorld();
    aimSun(light, sun);
    scene.onBeforeRender(renderer, scene, camera);
    const union = { ...drawRange }, version = index.version;
    const cut = start => start == null ? { start: index.count + 1, count: 0 } : { start, count: 6 };
    mesh.onBeforeShadow(renderer, mesh, camera, light.shadow.camera);
    assert.deepEqual(drawRange, cut(sunStart));
    mesh.onAfterShadow(renderer, mesh, camera, light.shadow.camera);
    assert.deepEqual(drawRange, union);
    mesh.onBeforeRender(renderer, scene, camera);
    assert.deepEqual(drawRange, cut(viewStart));
    mesh.onAfterRender(renderer, scene, camera);
    assert.deepEqual(drawRange, union);
    assert.equal(index.version, version);
  }
  frame(0, 10, 0, 6);
  // Three moves the light after preparation into the discarded middle.
  aimSun(light, 30);
  mesh.onBeforeShadow(renderer, mesh, camera, light.shadow.camera);
  assert.deepEqual(drawRange, { start: index.count + 1, count: 0 });
  mesh.onAfterShadow(renderer, mesh, camera, light.shadow.camera);
  assert.deepEqual(drawRange, { start: 0, count: 12 });
  frame(0, 10, 0, 6);
  frame(10, 0, 6, 0);
  frame(10, 80, 0, null);
  frame(80, 10, null, 0);
  stop();
});

test('one light test restores a small compact caster after a partial camera cut', () => {
  const chunks = new CityChunks(new Group(), []);
  const xyz = Array.from({ length: 33 }, (_, x) => [x, 0, 0, x, 1, 0, x, 0, 1]).flat();
  const mesh = new Mesh(new BufferGeometry().setAttribute('position', new Float32BufferAttribute(xyz, 3)));
  chunks.addStatic('panels', mesh, { cullRanges: 'compactUnion', rangeSize: 1 });
  const { index, drawRange } = mesh.geometry;
  const view = new Box3(new Vector3(30, -1, -1), new Vector3(33, 2, 2));
  const sun = view.clone();
  let tests = 0;
  sun.clipBox = (box, mask) => {
    tests++;
    return sun.containsBox(box) ? 0 : sun.intersectsBox(box) ? mask : -1;
  };
  chunks.update(at(30), view, sun);
  assert.deepEqual([...index.array.subarray(0, drawRange.count)], [90, 91, 92, 93, 94, 95, 96, 97, 98]);
  sun.min.x = 0;
  tests = 0;
  chunks.update(at(30), view, sun);
  assert.equal(tests, 1);
  assert.equal(drawRange.count, index.count);
  assert.deepEqual([...index.array], Array.from({ length: index.count }, (_, i) => i));
  const version = index.version;
  view.min.x = 14;
  chunks.update(at(14), view, sun);
  assert.equal(index.version, version);
});

test('compact union inherits camera and light planes independently across blocks and a short tail', () => {
  const chunks = new CityChunks(new Group(), []);
  const vertices = [], boxes = [];
  for (let i = 0; i < 1025; i++) {
    const x = i % 32, y = Math.floor(i / 32);
    vertices.push(x, y, -3, x + 0.5, y, -3, x, y + 0.5, -3);
    boxes.push(new Box3(new Vector3(x, y, -3), new Vector3(x + 0.5, y + 0.5, -3)));
  }
  const mesh = new Mesh(new BufferGeometry().setAttribute('position', new Float32BufferAttribute(vertices, 3)));
  chunks.addStatic('grid', mesh, { cullRanges: 'compactUnion', rangeSize: 1 });
  const frustum = (x, y) => new Frustum().setFromProjectionMatrix(
    new Matrix4().makeOrthographic(x, x + 12, y + 16, y, 1, 8));
  const { index, drawRange } = mesh.geometry;
  for (const [view, light] of [[frustum(1, 4), frustum(16, 7)], [frustum(8, 0), frustum(0, 16)],
    [frustum(2, 6), frustum(5, 3)], [frustum(40, 0), frustum(0, 32)]]) {
    chunks.update(at(0), view, light);
    const expected = boxes.flatMap((box, i) => view.intersectsBox(box) || light.intersectsBox(box)
      ? [3 * i, 3 * i + 1, 3 * i + 2] : []);
    assert.deepEqual([...index.array.subarray(0, drawRange.count)], expected);
  }
});

test('paged camera and sun draws skip long gaps in the original index and restore the union', () => {
  const scene = new Scene(), camera = new PerspectiveCamera(), light = new DirectionalLight();
  const chunks = new CityChunks(scene, []);
  const { geometry, sizes, right } = separatedWalls();
  const mesh = new Mesh(geometry), material = mesh.material;
  mesh.castShadow = light.castShadow = true;
  chunks.addStatic('walls', mesh, { cullRanges: 'paged', rangeSize: sizes });
  const g = mesh.geometry, spans = () => g.groups.map(({ start, count }) => [start, count]);
  assert.deepEqual(mesh.material, [material]);
  assert.deepEqual(spans(), [[0, right + 6]]);
  const stop = chunks.watch(scene, camera, light);
  camera.position.z = 5;
  camera.updateMatrixWorld();
  aimSun(light, 10);
  const renderer = { isWebGLRenderer: true, shadowMap: { enabled: true, type: PCFSoftShadowMap } };
  const frame = () => scene.onBeforeRender(renderer, scene, camera);
  frame();
  assert.deepEqual(spans(), [[0, 6], [right, 6]]);
  const pass = shadow => g.groups.map(group => {
    const union = { ...g.drawRange };
    const original = spans();
    const args = shadow ? [renderer, mesh, camera, light.shadow.camera] : [renderer, scene, camera];
    mesh[shadow ? 'onBeforeShadow' : 'onBeforeRender'](...args, g, material, group);
    const { start, count } = g.drawRange;
    if (count) assert.ok(start >= group.start && start + count <= group.start + group.count);
    mesh[shadow ? 'onAfterShadow' : 'onAfterRender'](...args, g, material, group);
    assert.deepEqual(g.drawRange, union);
    assert.deepEqual(spans(), original);
    return [start, count];
  });
  assert.deepEqual(pass(true), [[3, 3], [right, 3]]);
  assert.deepEqual(pass(false), [[0, 3], [right + 3, 3]]);
  // The sun fills the entire hole between the camera's two walls.
  // Keep the shadow continuous across the cut and skip it in the view.
  aimSun(light, 30);
  frame();
  assert.equal(g.groups.length, 2);
  const cut = g.groups[1].start;
  assert.ok(cut > 6 && cut < right);
  assert.deepEqual(spans(), [[0, cut], [cut, right + 6 - cut]]);
  assert.deepEqual(pass(true), [[6, right - 6], [g.index.count + 1, 0]]);
  assert.deepEqual(pass(false), [[0, 3], [right + 3, 3]]);
  // Three may move the light after the scene has prepared its pages.
  // Ignore the saved sun cut without disturbing the camera's cut.
  aimSun(light, 10);
  assert.deepEqual(pass(true), [[3, 3], [right, 3]]);
  assert.deepEqual(pass(false), [[0, 3], [right + 3, 3]]);
  // Swapping the frustums should now skip the middle in the shadow pass.
  camera.position.x = 30;
  camera.updateMatrixWorld();
  aimSun(light, 0);
  frame();
  assert.deepEqual(pass(true), [[0, 3], [right + 3, 3]]);
  assert.deepEqual(pass(false), [[6, right - 6], [g.index.count + 1, 0]]);
  aimSun(light, 30);
  // With only the middle section in the light, no other page is
  // available to put the empty camera window beside.
  camera.position.x = 80;
  camera.updateMatrixWorld();
  frame();
  assert.deepEqual(spans(), [[6, right - 6]]);
  assert.deepEqual(pass(false), [[g.index.count + 1, 0]]);
  assert.deepEqual(pass(true), [[6, right - 6]]);
  camera.position.x = 0;
  camera.updateMatrixWorld();
  renderer.shadowMap.enabled = false;
  frame();
  assert.deepEqual(spans(), [[0, 3], [right + 3, 3]]);
  chunks.update(at(0));
  assert.deepEqual(spans(), [[0, right + 6]]);
  assert.equal(g.index, geometry.index);
  assert.equal(g.index.version, 0);
  assert.deepEqual(geometry.groups, []);
  stop();
});

test('a small gap can stay in one pass while the other skips a long stretch of wall', () => {
  for (const size of [512, 513]) {
    const scene = new Scene(), camera = new PerspectiveCamera(), light = new DirectionalLight();
    const chunks = new CityChunks(scene, []);
    const { geometry, sizes, right } = separatedWalls(size);
    // The middle wall spans two page boundaries. Move the range just
    // before the last boundary off both passes, leaving one short hole.
    const cut = 6 + 254 * size * 3;
    for (let i = cut - size * 3; i < cut; i++) geometry.index.array[i] = 3 + i % 3;
    const mesh = new Mesh(geometry);
    mesh.castShadow = light.castShadow = true;
    chunks.addStatic('walls', mesh, { cullRanges: 'paged', rangeSize: sizes });
    const stop = chunks.watch(scene, camera, light);
    const renderer = { isWebGLRenderer: true, shadowMap: { enabled: true } };
    const g = mesh.geometry;
    for (const shadow of [true, false]) {
      camera.position.set(shadow ? 0 : 30, 0, 5);
      camera.updateMatrixWorld();
      aimSun(light, shadow ? 30 : 0);
      scene.onBeforeRender(renderer, scene, camera);
      assert.equal(g.groups.length, 2);
      const pass = sun => g.groups.map(group => {
        const before = group.count;
        const args = sun ? [renderer, mesh, camera, light.shadow.camera] : [renderer, scene, camera];
        mesh[sun ? 'onBeforeShadow' : 'onBeforeRender'](...args, g, mesh.material[0], group);
        const { start, count } = g.drawRange;
        mesh[sun ? 'onAfterShadow' : 'onAfterRender'](...args, g, mesh.material[0], group);
        assert.equal(group.count, before);
        return [start, count];
      });
      assert.deepEqual(pass(shadow), size === 512
        ? [[6, right - 6], [g.index.count + 1, 0]]
        : [[6, cut - size * 3 - 6], [cut, right - cut]]);
      assert.deepEqual(pass(!shadow), [[0, 3], [right + 3, 3]]);
    }
    stop();
  }
});

test('a continuous shadow crosses three camera pages in one draw without changing the groups', () => {
  const scene = new Scene(), camera = new PerspectiveCamera(), light = new DirectionalLight();
  const chunks = new CityChunks(scene, []);
  const { geometry, sizes } = separatedWalls();
  const half = geometry.index.array;
  const indices = new Uint16Array(half.length * 2);
  indices.set(half);
  indices.set(half, half.length);
  geometry.setIndex(new Uint16BufferAttribute(indices, 1));
  const mesh = new Mesh(geometry);
  mesh.castShadow = light.castShadow = true;
  chunks.addStatic('walls', mesh, { cullRanges: 'paged', rangeSize: [...sizes, ...sizes] });
  camera.position.z = 5;
  camera.updateMatrixWorld();
  const sun = light.shadow.camera;
  sun.left = -20;
  sun.right = 20;
  sun.updateProjectionMatrix();
  aimSun(light, 15);
  const stop = chunks.watch(scene, camera, light);
  const renderer = { isWebGLRenderer: true, shadowMap: { enabled: true } };
  scene.onBeforeRender(renderer, scene, camera);
  const g = mesh.geometry;
  assert.equal(g.groups.length, 3);
  const spans = g.groups.map(group => {
    const count = group.count;
    mesh.onBeforeShadow(renderer, mesh, camera, sun, g, null, group);
    const span = { ...g.drawRange };
    if (span.count) assert.equal(group.count, indices.length);
    mesh.onAfterShadow(renderer, mesh, camera, sun, g, null, group);
    assert.equal(group.count, count);
    return span;
  });
  const skipped = { start: indices.length + 1, count: 0 };
  assert.deepEqual(spans, [{ start: 0, count: indices.length }, skipped, skipped]);
  stop();
});

test('paged facades split at a 10K triangle gap while shorter runs stay together', () => {
  const view = new Box3(new Vector3(-1, -1, -1), new Vector3(12, 2, 2));
  for (const runSize of [39, 40]) {
    const chunks = new CityChunks(new Group(), []);
    const { geometry, sizes, right } = separatedWalls(runSize);
    const mesh = new Mesh(geometry);
    chunks.addStatic('fronts', mesh, { cullRanges: 'paged', rangeSize: sizes });
    chunks.update(at(0), view);
    assert.equal(mesh.geometry.index, geometry.index);
    assert.deepEqual(mesh.geometry.drawRange, { start: 0, count: right + 6 });
    const spans = mesh.geometry.groups.map(({ start, count }) => [start, count]);
    assert.deepEqual(spans, runSize === 40 ? [[0, 6], [right, 6]] : []);
  }
});

test('short ranges keep page probes on block boundaries after clipping the first few runs', () => {
  const chunks = new CityChunks(new Group(), []);
  const geometry = wallRuns();
  // The view begins three ranges into the first block. Its last visible
  // panel and the next block straddle a long hidden run at the boundary.
  const sizes = Array(272).fill(1);
  sizes[255] = 10241;
  const indices = [];
  for (const [i, size] of sizes.entries()) {
    const base = i < 3 || i === 255 ? 3 : 0;
    for (let n = 0; n < size; n++) indices.push(base, base + 1, base + 2);
  }
  geometry.setIndex(indices);
  const mesh = new Mesh(geometry);
  chunks.addStatic('panels', mesh, { cullRanges: 'paged', cameraOnly: true, rangeSize: sizes });
  const view = new Box3(new Vector3(-1, -1, -1), new Vector3(2, 2, 2));
  const spans = () => mesh.geometry.groups.map(({ start, count }) => [start, count]);
  chunks.update(at(0), view);
  assert.deepEqual(spans(), [[9, 252 * 3], [indices.length - 48, 48]]);
  view.max.x = 12;
  chunks.update(at(0), view);
  assert.deepEqual(spans(), [[0, indices.length]]);
  assert.equal(mesh.geometry.index, geometry.index);
});

test('aligned pages split the camera and shadow independently at their own gap thresholds', () => {
  // Each block contains 256 short ranges. A hidden stretch of
  // 12K triangles pays for a camera split but the sun can bridge it.
  for (const size of [45, 48, 75, 76]) {
    const scene = new Scene(), camera = new PerspectiveCamera(), light = new DirectionalLight();
    const chunks = new CityChunks(scene, []);
    const { geometry, sizes, right } = separatedWalls(size);
    // Both passes see the same pair of faces at each end.
    geometry.index.array.set([0, 1, 2], 3);
    geometry.index.array.set([0, 1, 2], right);
    const mesh = new Mesh(geometry);
    mesh.castShadow = light.castShadow = true;
    // Subdivide each hidden run into four smaller ranges so every
    // block is below the split threshold on average.
    const ranges = sizes.flatMap(n => n === 1 ? [n] : [1, 1, 1, n - 3]);
    chunks.addStatic('walls', mesh, { cullRanges: 'paged', rangeSize: ranges });
    camera.position.z = 5;
    camera.updateMatrixWorld();
    aimSun(light, 0);
    const stop = chunks.watch(scene, camera, light);
    const renderer = { isWebGLRenderer: true, shadowMap: { enabled: true } };
    scene.onBeforeRender(renderer, scene, camera);
    const g = mesh.geometry;
    const spans = shadow => g.groups.flatMap(group => {
      const union = { ...group }, window = { ...g.drawRange };
      const args = shadow ? [renderer, mesh, camera, light.shadow.camera] : [renderer, scene, camera];
      mesh[shadow ? 'onBeforeShadow' : 'onBeforeRender'](...args, g, null, group);
      const { start, count } = g.drawRange;
      mesh[shadow ? 'onAfterShadow' : 'onAfterRender'](...args, g, null, group);
      assert.deepEqual(group, union);
      assert.deepEqual(g.drawRange, window);
      return count ? [[start, count]] : [];
    });
    const split = [[0, 6], [right, 6]], full = [[0, right + 6]];
    assert.deepEqual(spans(true), size > 75 ? split : full);
    assert.deepEqual(spans(false), size > 45 ? split : full);
    assert.equal(g.index, geometry.index);
    stop();
  }
});

test('a gap worth one draw stays joined when splitting also costs a second sun draw', () => {
  const scene = new Scene(), camera = new PerspectiveCamera(), light = new DirectionalLight();
  const chunks = new CityChunks(scene, []);
  // The 15K hidden triangles clear the 10K floor for one pass, not two.
  const { geometry, sizes, right } = separatedWalls(60);
  const mesh = new Mesh(geometry);
  mesh.castShadow = light.castShadow = true;
  chunks.addStatic('walls', mesh, { cullRanges: 'paged', rangeSize: sizes });
  const stop = chunks.watch(scene, camera, light);
  camera.position.z = 5;
  camera.updateMatrixWorld();
  const renderer = { isWebGLRenderer: true, shadowMap: { enabled: true } };
  const spans = () => mesh.geometry.groups.map(({ start, count }) => [start, count]);
  aimSun(light, 30);
  scene.onBeforeRender(renderer, scene, camera);
  assert.deepEqual(spans(), [[0, right + 6]]);
  // With only shadow geometry on either side, the same gap falls
  // below the depth-only threshold. The camera alone can afford it.
  camera.position.x = 80;
  camera.updateMatrixWorld();
  aimSun(light, 0);
  scene.onBeforeRender(renderer, scene, camera);
  assert.deepEqual(spans(), [[0, right + 6]]);
  camera.position.x = 0;
  camera.updateMatrixWorld();
  aimSun(light, 80);
  scene.onBeforeRender(renderer, scene, camera);
  assert.deepEqual(spans(), [[0, 3], [right + 3, 3]]);
  renderer.shadowMap.enabled = false;
  scene.onBeforeRender(renderer, scene, camera);
  assert.deepEqual(spans(), [[0, 3], [right + 3, 3]]);
  stop();
});

test('a page needed by just one pass leaves the other draw window disjoint', () => {
  const scene = new Scene(), camera = new PerspectiveCamera(), light = new DirectionalLight();
  const chunks = new CityChunks(scene, []);
  const { geometry, sizes, right } = separatedWalls();
  // The first pair is camera-only and the last pair is shadow-only.
  geometry.index.array.set([0, 1, 2], 3);
  geometry.index.array.set([3, 4, 5], right + 3);
  const mesh = new Mesh(geometry);
  mesh.castShadow = light.castShadow = true;
  chunks.addStatic('walls', mesh, { cullRanges: 'paged', rangeSize: sizes });
  const stop = chunks.watch(scene, camera, light);
  camera.position.z = 5;
  camera.updateMatrixWorld();
  aimSun(light, 10);
  scene.onBeforeRender(null, scene, camera);
  const g = mesh.geometry, [near, far] = g.groups;
  const overlap = page => {
    const { start, count } = g.drawRange;
    return Math.min(start + count, page.start + page.count) - Math.max(start, page.start);
  };
  for (const page of [near, far]) {
    mesh.onBeforeShadow(null, mesh, camera, light.shadow.camera, g, null, page);
    assert.ok(page === near ? overlap(page) < 0 : overlap(page) === 6);
    mesh.onAfterShadow(null, mesh, camera, light.shadow.camera);
    mesh.onBeforeRender(null, scene, camera, g, null, page);
    assert.ok(page === far ? overlap(page) < 0 : overlap(page) === 6);
    mesh.onAfterRender(null, scene, camera);
    assert.deepEqual(g.drawRange, { start: 0, count: right + 6 });
  }
  stop();
});

test('paged ranges keep a clipped tail and combine adjacent pages in a uniform batch', () => {
  const chunks = new CityChunks(new Group(), []);
  const { geometry, right } = separatedWalls();
  geometry.setDrawRange(3, right);
  const wall = new Mesh(geometry);
  chunks.addStatic('walls', wall, { cullRanges: 'paged', cameraOnly: true, rangeSize: 512 });
  const view = new Box3(new Vector3(9, -1, -1), new Vector3(12, 2, 2));
  chunks.update(at(0), view);
  const spans = () => wall.geometry.groups.map(({ start, count }) => [start, count]);
  assert.deepEqual(spans(), [[3, 1536], [right - 3, 6]]);
  // Reveal the middle as well. All adjacent pages now form one draw.
  view.max.x = 32;
  chunks.update(at(0), view);
  assert.deepEqual(spans(), [[3, right]]);
  chunks.update(at(0));
  assert.deepEqual(wall.geometry.drawRange, { start: 3, count: right });
});

test('paged ranges keep short batches and custom render hooks on the original material', () => {
  const chunks = new CityChunks(new Group(), []);
  const { geometry, sizes } = separatedWalls();
  const wall = new Mesh(geometry), small = new Mesh(wallRuns());
  const hook = wall.onBeforeShadow = () => {};
  const material = wall.material, other = small.material;
  chunks.addStatic('custom', wall, { cullRanges: 'paged', rangeSize: sizes });
  chunks.addStatic('small', small, { cullRanges: 'paged' });
  chunks.update(at(0), new Box3(new Vector3(-1, -1, -1), new Vector3(2, 2, 2)));
  assert.equal(wall.onBeforeShadow, hook);
  assert.equal(wall.material, material);
  assert.equal(small.material, other);
  assert.deepEqual(wall.geometry.groups, []);
  assert.deepEqual(small.geometry.groups, []);
});

test('world-space range setup skips identity composition and translation probes', t => {
  const parent = new Group(), chunks = new CityChunks(parent, []);
  const clone = t.mock.method(parent.matrixWorld, 'clone');
  const offset = t.mock.method(Vector3.prototype, 'setFromMatrixPosition');
  for (const cullRanges of [true, 'compact']) {
    const id = String(cullRanges), mesh = new Mesh(wallRuns());
    chunks.addStatic(id, mesh, { cameraOnly: true, cullRanges, rangePadding: 0.5 });
    const { box } = chunks.chunks.get(id);
    assert.deepEqual(box.min.toArray(), [-0.5, -0.5, -0.5]);
    assert.deepEqual(box.max.toArray(), [11.5, 1.5, 0.5]);
  }
  assert.equal(clone.mock.callCount(), 0);
  assert.equal(offset.mock.callCount(), 0);
});

test('static ranges transform affine bounds directly and keep the projective fallback', t => {
  const corners = t.mock.method(Box3.prototype, 'applyMatrix4');
  for (const perspective of [0, 0.025]) {
    const chunks = new CityChunks(new Group(), []), mesh = new Mesh(wallRuns());
    mesh.matrixAutoUpdate = false;
    mesh.matrix.makeShear(0.5, -0.2, 0.7, 0.4, -0.1, 0.6)
      .scale(new Vector3(-2, 3, 1)).setPosition(12, -6, 5);
    mesh.matrix.elements[3] = perspective;
    const expected = [0, 10].map(x => new Box3(new Vector3(x, 0, 0), new Vector3(x + 1, 1, 0))
      .applyMatrix4(mesh.matrix).expandByScalar(0.25));
    corners.mock.resetCalls();
    chunks.addStatic('wall', mesh, { cameraOnly: true, cullRanges: 'compact', rangePadding: 0.25 });
    const boxes = [];
    chunks.update(at(0), {
      intersectsBox: () => true,
      clipBox(box, mask) { boxes.push(box); return mask; },
    });
    assert.deepEqual(boxes, expected);
    assert.equal(corners.mock.callCount(), perspective ? 2 : 0);
  }
});

test('range bounds compose parent and mesh translations without dropping small shears', () => {
  for (const shear of [0, 1e-8]) {
    const parent = new Group(), chunks = new CityChunks(parent, []);
    parent.position.set(100, -7, 4);
    const mesh = new Mesh(wallRuns());
    mesh.matrixAutoUpdate = false;
    mesh.matrix.makeTranslation(-80, 10, -12);
    mesh.matrix.elements[4] = shear;
    chunks.addStatic('wall', mesh, { cullRanges: true, rangePadding: 0.25 });
    const corner = new Vector3(29.75, 2.75, -8.25);
    chunks.update(at(30), new Box3(corner, corner));
    assert.equal(mesh.visible, true);
    assert.deepEqual(mesh.geometry.drawRange, { start: 512 * 3, count: 3 });
    // Only the sheared box extends past the translated and padded edge.
    corner.set(31.25 + 5e-9, 4, -8);
    chunks.update(at(31), new Box3(corner, corner));
    assert.equal(mesh.visible, shear !== 0);
  }
});

test('range padding covers bounded motion in world units for single meshes and nested batches', () => {
  for (const nested of [false, true]) {
    const parent = new Group(), chunks = new CityChunks(parent, []);
    parent.scale.y = 2;
    const mesh = new Mesh(wallRuns()), root = nested ? new Group().add(mesh) : mesh;
    chunks.addStatic('moving', root, { cullRanges: true, rangePadding: 0.5 });
    const slice = (x, y) => new Box3(new Vector3(x, y, -1), new Vector3(x + 0.1, y + 0.01, 1));
    mesh.position.y = 0.25;
    chunks.update(at(0), slice(0, 2.49));
    assert.equal(root.visible && mesh.visible, true);
    assert.deepEqual(mesh.geometry.drawRange, { start: 0, count: 512 * 3 });
    mesh.position.y = -0.25;
    chunks.update(at(10), slice(5, 0), slice(10, -0.5));
    assert.equal(root.visible && mesh.visible, true);
    assert.deepEqual(mesh.geometry.drawRange, { start: 512 * 3, count: 3 });
    chunks.update(at(10), slice(10, -0.6));
    assert.equal(root.visible, false);
  }
});

test('transparent instance bounds cull a whole moving batch without packing its buffers', () => {
  const chunks = new CityChunks(new Group(), []);
  const rings = new InstancedMesh(new BoxGeometry(), undefined, 2);
  rings.material.transparent = true;
  rings.boundingBox = new Box3(new Vector3(-2, -1, -1), new Vector3(2, 1, 1));
  rings.instanceMatrix.setUsage(DynamicDrawUsage);
  rings.setColorAt(0, new Color('red'));
  const { instanceMatrix, instanceColor, geometry } = rings;
  const other = rings.clone(), anchor = new Mesh(new BoxGeometry());
  anchor.position.x = 20;
  const row = new Group().add(rings, other, anchor);
  row.position.x = 100;
  row.scale.x = 2;
  chunks.addStatic('pool', row, {
    cullInstances: 'perPass', cullRanges: mesh => mesh === rings ? 'bounds' : true,
    rangeSize: mesh => { assert.equal(mesh, anchor); return 12; },
  });
  const slice = x => new Box3(new Vector3(x - 0.1, -1, -1), new Vector3(x + 0.1, 1, 1));
  chunks.update(at(0), slice(140));
  assert.equal(rings.visible, false);
  assert.equal(other.visible, true);
  rings.setMatrixAt(1, new Matrix4().makeTranslation(1.5, 0, 0));
  chunks.update(at(0), slice(104));
  assert.ok(rings.visible && !anchor.visible);
  chunks.update(at(0), slice(140), slice(96));
  assert.equal(rings.visible, true);
  chunks.update(at(0), slice(105));
  assert.equal(rings.visible, false);
  chunks.update(at(0));
  assert.equal(rings.visible, true);
  assert.equal(rings.count, 2);
  assert.equal(rings.instanceMatrix, instanceMatrix);
  assert.equal(rings.instanceColor, instanceColor);
  assert.equal(rings.geometry, geometry);
});

test('opted-in point ranges keep animated positions and trim in whole padded runs', () => {
  const chunks = new CityChunks(new Group(), []);
  const position = new Float32BufferAttribute([0, 0, 0, 1, 0, 0, 10, 0, 0, 11, 0, 0, 20, 0, 0, 21, 0, 0], 3)
    .setUsage(DynamicDrawUsage);
  const source = new BufferGeometry().setAttribute('position', position);
  const spray = new Points(source), other = new Points(source), unselected = new Points(source);
  chunks.addStatic('spray', new Group().add(spray, other), {
    cullRanges: mesh => mesh === spray, rangeSize: () => 2, rangePadding: () => 1,
  });
  chunks.addStatic('default', new Group().add(unselected), { cullRanges: true, rangeSize: 2 });
  assert.equal(other.geometry, source);
  assert.equal(unselected.geometry, source);
  assert.equal(spray.geometry.attributes.position, position);
  position.setX(3, 12);
  const slice = x => new Box3(new Vector3(x - 0.1, -1, -1), new Vector3(x + 0.1, 1, 1));
  chunks.update(at(0), slice(12));
  assert.deepEqual(spray.geometry.drawRange, { start: 2, count: 2 });
  assert.deepEqual(source.drawRange, { start: 0, count: Infinity });
  chunks.update(at(0), slice(5));
  assert.equal(spray.visible, false);
  chunks.update(at(0));
  assert.equal(spray.visible, true);
  assert.deepEqual(spray.geometry.drawRange, source.drawRange);
});

test('per-mesh padding covers moving vertices without expanding fixed sibling ranges', () => {
  const chunks = new CityChunks(new Group(), []);
  const moving = new Mesh(wallRuns()), fixed = new Mesh(wallRuns());
  const position = moving.geometry.attributes.position.setUsage(DynamicDrawUsage);
  const row = new Group().add(moving, fixed);
  const measured = [];
  chunks.addStatic('row', row, {
    cullRanges: true,
    rangePadding(mesh) {
      measured.push(mesh);
      return mesh === moving ? 2 : 0;
    },
  });
  assert.equal(chunks.chunks.get('row').bounds.maxX, 13);
  assert.equal(moving.geometry.attributes.position, position);
  position.setX(4, 13);
  const edge = new Box3(new Vector3(12.9, 0, -1), new Vector3(13, 1, 1));
  const gap = edge.clone().translate(new Vector3(-8, 0, 0));
  for (const [camera, light] of [[edge, gap], [gap, edge]]) {
    chunks.update(at(5), camera, light);
    assert.ok(row.visible && moving.visible);
    assert.equal(fixed.visible, false);
    assert.deepEqual(moving.geometry.drawRange, { start: 512 * 3, count: 3 });
  }
  assert.deepEqual(measured, [moving, fixed]);
});

test('invalid per-mesh padding fails before attaching or modifying any lazy tier', async () => {
  const parent = new Group(), near = new Mesh(wallRuns()), far = new Mesh(wallRuns());
  const original = near.geometry;
  const chunks = new CityChunks(parent, [{
    id: 'row', bounds, cullRanges: true, rangeSize: () => 512,
    rangePadding: mesh => mesh === far ? -1 : 0,
    load: async () => ({}), build: () => ({ group: near, far }),
  }]);
  await assert.rejects(chunks.preload(), /rangePadding/);
  assert.equal(parent.children.length, 0);
  assert.equal(near.geometry, original);
});

test('invalid range padding cannot shrink or invalidate culling bounds', () => {
  for (const rangePadding of [-1, NaN, Infinity]) {
    const parent = new Group(), chunks = new CityChunks(parent, []);
    assert.throws(() => chunks.addStatic('bad', new Mesh(wallRuns()), { cullRanges: true, rangePadding }), /Invalid city chunk/);
    assert.equal(parent.children.length, 0);
  }
});

test('single-range children cull whole draws without copying geometry or losing shadow casters', () => {
  const source = new BoxGeometry(20, 1, 1);
  const slab = new Mesh(source), sibling = new Mesh(source);
  sibling.position.y = 3;
  const row = new Group().add(slab, sibling);
  row.position.y = 10;
  const chunks = new CityChunks(new Group(), []);
  chunks.addStatic('row', row, { cullRanges: true, rangeSize: 12, rangePadding: 0.25 });
  const slice = y => new Box3(new Vector3(-1, y, -1), new Vector3(1, y + 0.1, 1));
  const view = slice(13), shadow = slice(10);
  chunks.update(at(0), view);
  assert.equal(slab.visible, false);
  assert.equal(sibling.visible, true);
  chunks.update(at(0), view, shadow, { castersOnly: true });
  assert.equal(slab.visible, false);
  slab.castShadow = true;
  chunks.update(at(0), view, shadow, { castersOnly: true });
  assert.equal(slab.visible, true);
  slab.castShadow = false;
  chunks.update(at(0), view, shadow);
  assert.equal(slab.visible, true);
  chunks.update(at(0), slice(10.75));
  assert.equal(slab.visible, true);
  assert.equal(sibling.visible, false);
  chunks.update(at(0));
  assert.equal(sibling.visible, true);
  assert.equal(slab.geometry, source);
  assert.equal(sibling.geometry, source);
  assert.equal(source.drawRange.count, Infinity);
});

test('single-range children reuse watched camera and light checks but follow caster changes', t => {
  const scene = new Scene(), camera = new PerspectiveCamera(), light = new DirectionalLight();
  const chunks = new CityChunks(scene, []);
  const front = new Mesh(new BoxGeometry()), side = new Mesh(front.geometry);
  side.position.x = 20;
  side.castShadow = light.castShadow = true;
  chunks.addStatic('row', new Group().add(front, side), { cullRanges: true });
  camera.position.z = 5;
  camera.updateMatrixWorld();
  aimSun(light, 20);
  const stop = chunks.watch(scene, camera, light);
  const checks = countCameraPlanes(chunks);
  const sun = t.mock.method(light.shadow.getFrustum().planes[0], 'distanceToPoint');
  const renderer = { isWebGLRenderer: true, shadowMap: { enabled: true, type: PCFSoftShadowMap } };
  const draw = visible => {
    scene.onBeforeRender(renderer, scene, camera);
    assert.equal(side.visible, visible);
    return [checks(), sun.mock.callCount()];
  };
  const first = draw(true);
  assert.ok(first.every(n => n > 0));
  assert.deepEqual(draw(true), first);
  side.castShadow = false;
  draw(false);
  renderer.shadowMap.type = VSMShadowMap;
  draw(true);
  aimSun(light, 0);
  draw(false);
  chunks.update(at(0));
  assert.equal(side.visible, true);
  draw(false);
  renderer.shadowMap.type = PCFSoftShadowMap;
  camera.position.x = 20;
  camera.updateMatrixWorld();
  draw(true);
  assert.equal(front.visible, false);
  stop();
});

test('short child batches leave LOD visibility, custom hooks and culling opt-outs alone', () => {
  const source = new BoxGeometry();
  const detail = new Mesh(source), hooked = new Mesh(source), always = new Mesh(source);
  const lod = new LOD().addLevel(new Group().add(detail), 0);
  const anchor = new Mesh(source);
  anchor.position.x = 20;
  hooked.onBeforeRender = () => {};
  always.frustumCulled = false;
  const chunks = new CityChunks(new Group(), []);
  chunks.addStatic('district', new Group().add(lod, hooked, always, anchor), { cullRanges: true });
  detail.visible = false;
  chunks.update(at(0));
  assert.equal(detail.visible, false);
  detail.visible = true;
  chunks.update(at(20), new Box3(new Vector3(19, -1, -1), new Vector3(21, 1, 1)));
  assert.deepEqual([detail.visible, hooked.visible, always.visible], [true, true, true]);
});

test('long range batches leave nested LOD levels and their return margins in control', () => {
  for (const compact of [false, true]) {
    const source = new BoxGeometry(), near = new Mesh(source), far = new Mesh(source);
    const lod = new LOD().addLevel(near, 0).addLevel(far, 10, 0.2);
    const sibling = new Mesh(source), camera = new PerspectiveCamera();
    const root = new Group().add(new Group().add(lod), sibling);
    const chunks = new CityChunks(new Group(), []);
    chunks.addStatic('row', root, {
      cameraOnly: compact, cullRanges: compact ? 'compact' : true,
      rangeSize: compact ? mesh => { assert.equal(mesh, sibling); return 1; } : 1,
    });
    assert.equal(near.geometry, source);
    assert.equal(far.geometry, source);
    assert.notEqual(sibling.geometry, source);
    for (const [x, coarse] of [[0, false], [11, true], [9, true], [7, false]]) {
      camera.position.x = x;
      camera.updateMatrixWorld();
      lod.update(camera);
      chunks.update(camera.position, new Box3().setFromObject(root));
      assert.equal(near.visible, !coarse);
      assert.equal(far.visible, coarse);
    }
  }
});

test('nested static ranges cull independently, preserving order, shared buffers and hidden children', () => {
  const parent = new Group(), chunks = new CityChunks(parent, []);
  parent.position.x = 100;
  const source = wallRuns();
  const left = new Mesh(source), right = new Mesh(source), hidden = new Mesh(source);
  right.position.x = 20;
  right.castShadow = true;
  hidden.visible = false;
  const row = new Group().add(left, right, hidden);
  row.scale.x = 2;
  const district = new Group().add(row);
  district.position.x = 5;
  chunks.addStatic('district', district, { cullRanges: true });
  const slice = x => new Box3(new Vector3(x, -1, -1), new Vector3(x + 1, 1, 1));
  chunks.update(at(125), slice(125));
  assert.deepEqual(left.geometry.drawRange, { start: 512 * 3, count: 3 });
  assert.equal(right.visible, false);
  chunks.update(at(105), slice(105), slice(165));
  assert.deepEqual(left.geometry.drawRange, { start: 0, count: 512 * 3 });
  assert.equal(right.visible, true);
  assert.deepEqual(right.geometry.drawRange, { start: 512 * 3, count: 3 });
  assert.equal(left.geometry.index, source.index);
  assert.equal(right.geometry.index, source.index);
  chunks.update(at(135), slice(135));
  assert.deepEqual(visible(row), []);
  chunks.update(at(105));
  assert.deepEqual(row.children, [left, right, hidden]);
  assert.deepEqual(row.children.map(m => m.visible), [true, true, false]);
  assert.equal(hidden.geometry, source);
  assert.equal(source.drawRange.count, Infinity);
  assert.deepEqual(right.geometry.drawRange, source.drawRange);
});

test('mixed chunks measure fixed and instanced siblings with one world matrix update', async t => {
  const parent = new Group();
  parent.position.x = 100;
  const fixed = new Mesh(wallRuns()), seats = new InstancedMesh(new BoxGeometry(), undefined, 2);
  seats.setMatrixAt(1, new Matrix4().makeTranslation(10, 0, 0));
  const row = new Group().add(fixed, seats);
  row.scale.x = 2;
  const group = new Group().add(row);
  group.position.x = 5;
  const updates = t.mock.method(row, 'updateWorldMatrix');
  const chunks = new CityChunks(parent, [{
    id: 'mixed', bounds: { ...bounds, minX: 104, maxX: 128 },
    cullInstances: 'perPass', cullRanges: true,
    load: async () => ({}), build: () => ({ group }),
  }]);
  await chunks.preload();
  assert.equal(updates.mock.callCount(), 1);
  chunks.update(at(125), new Box3(new Vector3(124, -1, -1), new Vector3(127, 1, 1)));
  assert.deepEqual(fixed.geometry.drawRange, { start: 512 * 3, count: 3 });
  assert.equal(seats.count, 1);
  const matrix = new Matrix4();
  seats.getMatrixAt(0, matrix);
  assert.equal(matrix.elements[12], 10);
});

test('range filters leave moving siblings alone alongside fixed ranges and instances', () => {
  const chunks = new CityChunks(new Group(), []);
  const source = wallRuns(), fixed = new Mesh(source), moving = new Mesh(source);
  const seats = new InstancedMesh(new BoxGeometry(), undefined, 2);
  seats.setMatrixAt(1, new Matrix4().makeTranslation(10, 0, 0));
  const row = new Group().add(fixed, moving, seats);
  chunks.addStatic('mixed', row, { cullInstances: true, cullRanges: mesh => mesh === fixed });
  const view = new Box3(new Vector3(9, -1, -1), new Vector3(11, 1, 1));
  chunks.update(at(10), view);
  assert.equal(fixed.geometry.drawRange.count, 3);
  assert.equal(seats.count, 1);
  moving.position.x = 5;
  chunks.update(at(5), view.translate(new Vector3(-5, 0, 0)));
  assert.equal(fixed.visible, false);
  assert.equal(seats.count, 0);
  assert.equal(moving.visible, true);
  assert.equal(moving.geometry, source);
  assert.equal(moving.geometry.drawRange.count, Infinity);
  chunks.update(at(0));
  assert.equal(fixed.visible, true);
  assert.equal(seats.count, 2);
  assert.deepEqual(row.children, [fixed, moving, seats]);
});

test('a range filter can exclude a single mesh in static and lazy tiers', async () => {
  const source = wallRuns(), leaf = new Mesh(source), near = new Mesh(source), far = new Mesh(source);
  const select = mesh => mesh === far;
  const chunks = new CityChunks(new Group(), [{
    id: 'lazy', bounds, farAt: 20, cullRanges: select,
    load: async () => ({}), build: () => ({ group: near, far }),
  }]);
  chunks.addStatic('leaf', leaf, { cullRanges: select });
  await chunks.preload();
  assert.equal(leaf.geometry, source);
  assert.equal(near.geometry, source);
  const view = new Box3(new Vector3(10, -1, -1), new Vector3(11, 1, 1));
  chunks.update(at(50), view);
  assert.equal(far.geometry.drawRange.count, 3);
  assert.equal(source.drawRange.count, Infinity);
});

test('lazy chunks apply static ranges to the selected tier on camera cuts', async () => {
  const near = new Mesh(wallRuns()), far = new Mesh(wallRuns()), distant = new Mesh(wallRuns());
  const chunks = new CityChunks(new Group(), [{
    id: 'district', bounds: { ...bounds, minX: 0, maxX: 11 }, farAt: 20, distantAt: 100,
    cullRanges: true, rangeSize: () => 512,
    load: async () => ({}), build: () => ({ group: new Group().add(near), far, distant }),
  }]);
  await chunks.preload();
  const view = new Box3(new Vector3(10, -1, -1), new Vector3(11, 1, 1));
  chunks.update(at(0), view);
  assert.equal(near.geometry.drawRange.count, 3);
  assert.equal(far.geometry.drawRange.count, Infinity);
  chunks.update(at(80), view);
  assert.equal(far.visible, true);
  assert.equal(far.geometry.drawRange.count, 3);
  assert.equal(distant.geometry.drawRange.count, Infinity);
  chunks.update(at(120), view);
  assert.equal(far.visible, false);
  assert.equal(distant.visible, true);
  assert.equal(distant.geometry.drawRange.count, 3);
  chunks.update(at(0), view.translate(new Vector3(-10, 0, 0)));
  assert.equal(near.geometry.drawRange.count, 512 * 3);
  assert.equal(far.visible, false);
  assert.equal(distant.visible, false);
});

test('an empty leaf tier stays culled through hysteresis and reappears on a turn or reset', async () => {
  const near = new Mesh(wallRuns()), far = new Mesh(wallRuns());
  const chunks = new CityChunks(new Group(), [{
    id: 'row', bounds: { ...bounds, minX: 0, maxX: 11 }, farAt: 20, hysteresis: 5,
    cullRanges: true, load: async () => ({}), build: () => ({ group: near, far }),
  }]);
  await chunks.preload();
  const gap = new Box3(new Vector3(5, -1, -1), new Vector3(6, 1, 1));
  const wall = gap.clone().translate(new Vector3(5, 0, 0));
  chunks.update(at(0), gap);
  assert.equal(near.visible, false);
  chunks.update(at(34), wall); // still near on the way out
  assert.equal(near.visible, true);
  assert.equal(far.visible, false);
  chunks.update(at(40), gap);
  assert.equal(near.visible, false);
  assert.equal(far.visible, false);
  chunks.update(at(34), wall); // still far on the way back
  assert.equal(near.visible, false);
  assert.equal(far.visible, true);
  chunks.update(at(34), gap);
  assert.equal(far.visible, false);
  chunks.update(at(34));
  assert.equal(far.visible, true);
  assert.equal(far.geometry.drawRange.count, Infinity);
});

test('watched WebGL ranges skip offscreen receivers except for variance shadows', () => {
  const scene = new Scene(), camera = new PerspectiveCamera();
  const chunks = new CityChunks(scene, []);
  const frame = new Mesh(wallRuns()), glass = new Mesh(wallRuns());
  frame.castShadow = glass.receiveShadow = true;
  chunks.addStatic('front', new Group().add(frame, glass), { cullRanges: true });
  const shadow = new Box3(new Vector3(10, -1, -1), new Vector3(11, 1, 1));
  const stop = chunks.watch(scene, camera, shadow);
  const renderer = { isWebGLRenderer: true, shadowMap: { type: PCFSoftShadowMap } };
  camera.position.z = -5;
  camera.updateMatrixWorld();
  scene.onBeforeRender(renderer, scene, camera);
  assert.equal(frame.visible, true);
  assert.equal(glass.visible, false);
  renderer.shadowMap.type = VSMShadowMap;
  scene.onBeforeRender(renderer, scene, camera);
  assert.equal(glass.visible, true);
  assert.deepEqual(glass.geometry.drawRange, { start: 512 * 3, count: 3 });
  renderer.shadowMap.type = PCFSoftShadowMap;
  camera.position.z = 5;
  camera.updateMatrixWorld();
  scene.onBeforeRender(renderer, scene, camera);
  assert.deepEqual(glass.geometry.drawRange, { start: 0, count: 512 * 3 });
  scene.onBeforeRender(null, scene, camera);
  assert.deepEqual(glass.geometry.drawRange, { start: 0, count: 512 * 3 + 3 });
  stop();
});

test('empty WebGL cuts miss the whole buffer on fresh and cached camera and shadow draws', () => {
  const scene = new Scene(), camera = new PerspectiveCamera(), light = new DirectionalLight();
  const chunks = new CityChunks(scene, []);
  const renderer = { isWebGLRenderer: true, shadowMap: { enabled: true, type: PCFSoftShadowMap } };
  const walls = [new Mesh(wallRuns()), new Mesh(wallRuns().toNonIndexed())];
  light.castShadow = true;
  for (const wall of walls) {
    wall.castShadow = true;
    // The authored window ends before the buffer does.
    wall.geometry.setDrawRange(3, 510 * 3);
    chunks.addStatic(wall.uuid, wall, { cullRanges: true, rangeSize: 128 });
  }
  const stop = chunks.watch(scene, camera, light);
  const full = { start: 3, count: 510 * 3 };
  for (const eye of [20, 0]) {
    camera.position.set(eye, 0, 5);
    camera.updateMatrixWorld();
    aimSun(light, 20 - eye);
    for (let i = 0; i < 2; i++) {
      scene.onBeforeRender(renderer, scene, camera);
      for (const wall of walls) {
        const { index, attributes, drawRange } = wall.geometry;
        const capacity = (index ?? attributes.position).count;
        // WebGLRenderer skips negative intersections but submits zero.
        const empty = () => {
          assert.equal(drawRange.count, 0);
          assert.ok(drawRange.start > capacity);
        };
        wall.onBeforeShadow(renderer, wall, camera, light.shadow.camera);
        if (eye === 0) empty();
        else assert.deepEqual(drawRange, full);
        wall.onAfterShadow(renderer, wall, camera, light.shadow.camera);
        assert.deepEqual(drawRange, full);
        wall.onBeforeRender(renderer, scene, camera);
        if (eye === 20) empty();
        else assert.deepEqual(drawRange, full);
        wall.onAfterRender(renderer, scene, camera);
        assert.deepEqual(drawRange, full);
      }
    }
  }
  stop();
});

test('watched draws omit shadow-only runs and restore the union for other passes', () => {
  const scene = new Scene(), camera = new PerspectiveCamera();
  const chunks = new CityChunks(scene, []);
  const wall = new Mesh(wallRuns()), custom = new Mesh(wallRuns());
  const hook = custom.onBeforeRender = () => {};
  wall.castShadow = custom.castShadow = true;
  chunks.addStatic('walls', new Group().add(wall, custom), { cullRanges: true });
  const shadow = new Box3(new Vector3(10, -1, -1), new Vector3(11, 1, 1));
  const stop = chunks.watch(scene, camera, shadow);
  camera.position.z = 5;
  camera.updateMatrixWorld();
  scene.onBeforeRender(null, scene, camera);
  const full = { start: 0, count: 512 * 3 + 3 };
  assert.deepEqual(wall.geometry.drawRange, full);
  assert.equal(custom.onBeforeRender, hook);
  assert.deepEqual(custom.geometry.drawRange, full);
  wall.onBeforeRender(null, scene, new PerspectiveCamera());
  assert.deepEqual(wall.geometry.drawRange, full);
  wall.onBeforeRender(null, scene, camera);
  assert.deepEqual(wall.geometry.drawRange, { start: 0, count: 512 * 3 });
  wall.onAfterRender(null, scene, camera);
  assert.deepEqual(wall.geometry.drawRange, full);
  camera.position.z = -5;
  camera.updateMatrixWorld();
  scene.onBeforeRender(null, scene, camera);
  assert.equal(wall.visible, true);
  wall.onBeforeRender(null, scene, camera);
  assert.equal(wall.geometry.drawRange.count, 0);
  wall.onAfterRender(null, scene, camera);
  assert.deepEqual(wall.geometry.drawRange, { start: 512 * 3, count: 3 });
  stop();
  wall.onBeforeRender(null, scene, camera);
  assert.equal(wall.geometry.drawRange.count, 3);
});

test('per-pass instances keep camera order and colours, with shadow-only casters at the end', async () => {
  const scene = new Scene(), camera = new PerspectiveCamera();
  const row = new InstancedMesh(new BoxGeometry(), undefined, 5);
  row.castShadow = true;
  for (const [i, x] of [10, 1, 20, -1, 30].entries()) {
    row.setMatrixAt(i, new Matrix4().makeTranslation(x, 0, 0));
    row.setColorAt(i, new Color(i / 8, 0, 0));
  }
  const chunks = new CityChunks(scene, [{
    id: 'row', bounds: { ...bounds, maxX: 31 }, cullInstances: 'perPass',
    load: async () => ({}), build: () => ({ group: row }),
  }]);
  await chunks.preload();
  const sun = new Box3(new Vector3(0, -1, -1), new Vector3(20, 1, 1));
  const stop = chunks.watch(scene, camera, sun);
  const draw = x => {
    camera.position.set(x, 0, 5);
    camera.updateMatrixWorld();
    scene.onBeforeRender(null, scene, camera);
  };
  const entries = () => Array.from({ length: row.count }, (_, i) =>
    [row.instanceMatrix.getComponent(i, 12), row.instanceColor.getX(i)]);
  draw(0);
  const all = [[1, 1 / 8], [-1, 3 / 8], [10, 0], [20, 2 / 8]];
  assert.deepEqual(entries(), all);
  const versions = () => [row.instanceMatrix.version, row.instanceColor.version];
  const initial = versions();
  row.onBeforeRender(null, scene, new PerspectiveCamera());
  assert.deepEqual(entries(), all);
  row.onBeforeRender(null, scene, camera);
  assert.deepEqual(entries(), all.slice(0, 2));
  row.onAfterRender(null, scene, camera);
  assert.deepEqual(entries(), all);
  draw(0);
  assert.deepEqual(versions(), initial);
  draw(30);
  row.onBeforeRender(null, scene, camera);
  assert.deepEqual(entries(), [[30, 4 / 8]]);
  row.onAfterRender(null, scene, camera);
  assert.equal(row.count, 4);
  draw(100);
  row.onBeforeRender(null, scene, camera);
  assert.equal(row.count, 0);
  row.onAfterRender(null, scene, camera);
  assert.equal(row.count, 3);
  stop();
  row.onBeforeRender(null, scene, camera);
  assert.equal(row.count, 3);
  chunks.update(at(0));
  assert.deepEqual(entries(), [[10, 0], [1, 1 / 8], [20, 2 / 8], [-1, 3 / 8], [30, 4 / 8]]);
});

test('per-pass LOD includes nearby shadow casters and respects custom render hooks', () => {
  const scene = new Scene(), camera = new PerspectiveCamera();
  const chunks = new CityChunks(scene, []);
  const row = new InstancedMesh(panel(), undefined, 2);
  const custom = new InstancedMesh(row.geometry, undefined, 2);
  const hook = custom.onBeforeRender = () => {};
  for (const mesh of [row, custom]) {
    mesh.castShadow = true;
    mesh.setMatrixAt(0, new Matrix4().makeTranslation(0, 0, 10));
    mesh.setMatrixAt(1, new Matrix4().makeTranslation(0, 0, -100));
  }
  const original = row.geometry;
  chunks.addStatic('posts', new Group().add(row, custom), {
    cullInstances: 'perPass', instanceLOD: { midAt: 15, farAt: 30 },
  });
  const sun = new Box3(new Vector3(-1, -1, 9), new Vector3(2, 2, 11));
  const stop = chunks.watch(scene, camera, sun);
  scene.onBeforeRender(null, scene, camera);
  assert.equal(custom.onBeforeRender, hook);
  assert.equal(custom.count, 2);
  assert.equal(custom.instanceMatrix.array[14], 10);
  row.onBeforeRender(null, scene, camera);
  assert.equal(row.count, 1);
  assert.equal(row.instanceMatrix.array[14], -100);
  assert.equal(row.geometry, original);
  row.onAfterRender(null, scene, camera);
  assert.equal(row.count, 2);
  sun.makeEmpty();
  scene.onBeforeRender(null, scene, camera);
  assert.equal(row.count, 1);
  assert.notEqual(row.geometry, original);
  stop();
});

function aimSun(light, x) {
  light.position.set(x, 0, 10);
  light.target.position.set(x, 0, 0);
  light.updateMatrixWorld();
  light.target.updateMatrixWorld();
  light.shadow.updateMatrices(light);
}

test('separate sun matrices follow the light across camera cuts and LOD changes', () => {
  const scene = new Scene(), camera = new PerspectiveCamera(), light = new DirectionalLight();
  const chunks = new CityChunks(scene, []);
  const source = panel(), row = new InstancedMesh(source, undefined, 4);
  row.castShadow = light.castShadow = true;
  [0, 20, 40, 21].forEach((x, i) => row.setMatrixAt(i, new Matrix4().makeTranslation(x, 0, 0)));
  chunks.addStatic('plates', row, {
    cullInstances: 'separate', instanceLOD: { midAt: 10, farAt: 30, hysteresis: 2 },
  });
  const renderer = { isWebGLRenderer: true, shadowMap: { enabled: true, type: PCFSoftShadowMap } };
  const stop = chunks.watch(scene, camera, light);
  const main = row.instanceMatrix;
  const positions = () => Array.from({ length: row.count }, (_, i) => row.instanceMatrix.array[i * 16 + 12]);
  const frame = (x, z = 5) => {
    camera.position.set(x, 0, z);
    camera.updateMatrixWorld();
    scene.onBeforeRender(renderer, scene, camera);
  };
  const checkSun = (expected, lightCamera = light.shadow.camera) => {
    const union = positions();
    row.onBeforeShadow(renderer, row, camera, lightCamera);
    assert.deepEqual(positions(), expected);
    row.onAfterShadow(renderer, row, camera, lightCamera);
    assert.equal(row.instanceMatrix, main);
    assert.deepEqual(positions(), union);
  };
  aimSun(light, 20);
  frame(0);
  assert.deepEqual(positions(), [0, 20, 21]);
  const { cityCasterMatrix: casters } = row.geometry.attributes;
  assert.ok(casters && casters !== main);
  assert.equal(source.attributes.cityCasterMatrix, undefined);
  assert.equal(row.geometry.attributes.position, source.attributes.position);
  checkSun([20, 21]);
  checkSun([0, 20, 21], new PerspectiveCamera());
  row.onBeforeRender(renderer, scene, camera);
  assert.deepEqual(positions(), [0]);
  row.onAfterRender(renderer, scene, camera);
  const revision = casters.version;
  frame(40);
  assert.deepEqual(positions(), [40, 20, 21]);
  checkSun([20, 21]);
  frame(20, 60);
  assert.equal(row.geometry.index, levelsThrough(source, 2)[2].index);
  checkSun([20, 21]);
  aimSun(light, 21);
  frame(40);
  assert.equal(row.geometry.index, null);
  assert.equal(casters.version, revision, 'unchanged caster slots need no upload');
  // A light movement after preparation invalidates the saved list.
  aimSun(light, 0);
  checkSun([40, 20, 21]);
  frame(40);
  checkSun([0]);
  assert.ok(casters.version > revision);
  aimSun(light, 80);
  frame(40);
  checkSun([]);
  renderer.shadowMap.enabled = false;
  frame(40);
  assert.equal(row.geometry, source);
  assert.deepEqual(positions(), [40]);
  chunks.update(at(0));
  assert.deepEqual(positions(), [0, 20, 40, 21]);
  stop();
});

test('separate casters reuse light masks across blocks, mixed runs and a lone tail', () => {
  const scene = new Scene(), camera = new PerspectiveCamera(), light = new DirectionalLight();
  const chunks = new CityChunks(scene, []);
  const xs = Array.from({ length: 641 }, (_, i) =>
    i < 576 ? Math.floor(i / 64) % 3 * 20 : i % 2 ? 0 : 20);
  const row = new InstancedMesh(new BoxGeometry(), undefined, xs.length);
  row.castShadow = light.castShadow = true;
  xs.forEach((x, i) => {
    row.setMatrixAt(i, new Matrix4().makeTranslation(x, 0, 0));
    row.setColorAt(i, new Color(i, 0, 0));
  });
  chunks.addStatic('row', row, { cullInstances: 'separate' });
  const renderer = { isWebGLRenderer: true, shadowMap: { enabled: true, type: PCFSoftShadowMap } };
  const stop = chunks.watch(scene, camera, light);
  let checks = 0;
  for (const plane of light.shadow.getFrustum().planes) {
    const distance = plane.distanceToPoint.bind(plane);
    plane.distanceToPoint = point => { checks++; return distance(point); };
  }
  const frame = (eye, sun, z = 5) => {
    camera.position.set(eye, 0, z);
    camera.updateMatrixWorld();
    aimSun(light, sun);
    checks = 0;
    scene.onBeforeRender(renderer, scene, camera);
    row.onBeforeShadow(renderer, row, camera, light.shadow.camera);
    const ids = Array.from({ length: row.count }, (_, i) => row.instanceColor.getX(i));
    assert.deepEqual(ids, xs.flatMap((x, i) => x === sun ? [i] : []));
    row.onAfterShadow(renderer, row, camera, light.shadow.camera);
    return checks;
  };
  assert.ok(frame(0, 20) < xs.length, 'resolved blocks avoid a second per-instance scan');
  assert.equal(frame(40, 20), 0, 'camera turns reuse completed light masks');
  frame(40, 0);
  frame(20, 0, 150);
  frame(20, 20, 150); // A full camera prefix bypasses the normal light traversal.
  frame(0, 20);
  frame(0, 80);
  stop();
});

test('separate shadow buffers stay private and respect color and custom hooks', () => {
  const scene = new Scene(), camera = new PerspectiveCamera(), light = new DirectionalLight();
  const chunks = new CityChunks(scene, []), shared = new BoxGeometry();
  const [a, b, tinted, custom] = Array.from({ length: 4 }, () => new InstancedMesh(shared, undefined, 2));
  for (const row of [a, b, tinted, custom]) {
    row.castShadow = true;
    row.setMatrixAt(1, new Matrix4().makeTranslation(row === b ? 21 : 20, 0, 0));
  }
  tinted.setColorAt(0, new Color(1, 0, 0));
  tinted.setColorAt(1, new Color(0, 1, 0));
  const sourceColors = custom.instanceColor = tinted.instanceColor;
  const hook = custom.onBeforeShadow = () => {};
  chunks.addStatic('posts', new Group().add(a, b, tinted, custom), { cullInstances: 'separate' });
  const stop = chunks.watch(scene, camera, light);
  light.castShadow = true;
  aimSun(light, 20);
  camera.position.z = 5;
  camera.updateMatrixWorld();
  scene.onBeforeRender({ isWebGLRenderer: true, shadowMap: { enabled: true } }, scene, camera);
  assert.equal(a.geometry.attributes.cityCasterMatrix.array[12], 20);
  assert.equal(b.geometry.attributes.cityCasterMatrix.array[12], 21);
  assert.equal(custom.onBeforeShadow, hook);
  assert.equal(custom.geometry, shared);
  const mainColors = tinted.instanceColor, mainMatrices = tinted.instanceMatrix;
  const { cityCasterColor, cityCasterMatrix } = tinted.geometry.attributes;
  assert.notEqual(cityCasterColor, mainColors);
  tinted.onBeforeShadow(null, tinted, camera, light.shadow.camera);
  assert.equal(tinted.count, 1);
  assert.equal(tinted.instanceMatrix, cityCasterMatrix);
  assert.equal(tinted.instanceColor, cityCasterColor);
  assert.equal(tinted.instanceMatrix.array[12], 20);
  assert.deepEqual([...tinted.instanceColor.array.slice(0, 3)], [0, 1, 0]);
  tinted.onAfterShadow(null, tinted, camera, light.shadow.camera);
  assert.equal(tinted.instanceMatrix, mainMatrices);
  assert.equal(tinted.instanceColor, mainColors);
  assert.deepEqual([...mainColors.array], [1, 0, 0, 0, 1, 0]);
  assert.deepEqual([...sourceColors.array], [1, 0, 0, 0, 1, 0]);
  assert.equal(shared.attributes.cityCasterMatrix, undefined);
  assert.equal(shared.attributes.cityCasterColor, undefined);
  stop();
});

test('fixed instance draws reuse camera and caster lists until the light, view or shadow settings change', () => {
  const scene = new Scene(), camera = new PerspectiveCamera(), light = new DirectionalLight();
  const chunks = new CityChunks(scene, []);
  const row = new InstancedMesh(new BoxGeometry(), undefined, 3);
  row.castShadow = light.castShadow = true;
  [0, 20, 40].forEach((x, i) => row.setMatrixAt(i, new Matrix4().makeTranslation(x, 0, 0)));
  chunks.addStatic('row', row, { cullInstances: 'perPass' });
  const stop = chunks.watch(scene, camera, light);
  const renderer = { isWebGLRenderer: true, shadowMap: { enabled: true, type: PCFSoftShadowMap } };
  const checks = countCameraPlanes(chunks);
  const draw = x => {
    camera.position.set(x, 0, 5);
    camera.updateMatrixWorld();
    const before = checks();
    scene.onBeforeRender(renderer, scene, camera);
    return checks() - before;
  };
  const positions = () => Array.from({ length: row.count }, (_, i) => row.instanceMatrix.getComponent(i, 12));
  aimSun(light, 20);
  assert.ok(draw(0) > 6);
  assert.equal(draw(0), 0, 'reuse the chunk box and instance lists');
  row.onBeforeRender(null, scene, camera);
  assert.deepEqual(positions(), [0]);
  row.onAfterRender(null, scene, camera);
  assert.deepEqual(positions(), [0, 20]);
  aimSun(light, 40);
  assert.equal(draw(0), 0, 'reuse an unchanged camera prefix even for an ungrouped batch');
  assert.deepEqual(positions(), [0, 40]);
  renderer.shadowMap.enabled = false;
  draw(0);
  assert.deepEqual(positions(), [0]);
  renderer.shadowMap.enabled = true;
  draw(0);
  assert.deepEqual(positions(), [0, 40]);
  draw(20);
  assert.deepEqual(positions(), [20, 40]);
  aimSun(light, 0);
  assert.equal(draw(20), 0, 'the camera prefix can start after a gap in source order');
  assert.deepEqual(positions(), [20, 0]);
  aimSun(light, 40);
  chunks.update(at(20));
  assert.deepEqual(positions(), [0, 20, 40]);
  draw(20);
  assert.deepEqual(positions(), [20, 40]);
  stop();
});

test('light motion alone leaves camera-only instance lists packed', async () => {
  const scene = new Scene(), camera = new PerspectiveCamera(), light = new DirectionalLight();
  const row = new InstancedMesh(panel(), undefined, 128);
  for (let i = 1; i < row.count; i += 2) row.setMatrixAt(i, new Matrix4().makeTranslation(-20, 0, 0));
  row.receiveShadow = light.castShadow = true;
  // No height bounds, so the plane counter measures just the instance search.
  const chunks = new CityChunks(scene, [{
    id: 'row', bounds, load: async () => ({}), build: () => ({ group: row }),
    instanceLOD: { midAt: 10, farAt: 20 }, cullInstances: 'perPass',
  }]);
  await chunks.preload();
  camera.position.z = 5;
  camera.updateMatrixWorld();
  const stop = chunks.watch(scene, camera, light);
  const renderer = { isWebGLRenderer: true, shadowMap: { enabled: true, type: PCFSoftShadowMap } };
  const checks = countCameraPlanes(chunks);
  const draw = x => {
    aimSun(light, x);
    const before = checks();
    scene.onBeforeRender(renderer, scene, camera);
    return checks() - before;
  };
  assert.ok(draw(0) > 0);
  assert.equal(row.count, 64);
  assert.equal(draw(-20), 0);
  assert.equal(row.count, 64);
  row.castShadow = true;
  assert.ok(draw(-20) > 0);
  assert.equal(row.count, 128);
  assert.equal(draw(0), 0, 'crossing runs retain the alternating camera instances');
  assert.equal(row.count, 64);
  assert.equal(draw(-20), 0);
  row.onBeforeRender(null, scene, camera);
  assert.equal(row.count, 64);
  for (let i = 0; i < row.count; i++) assert.equal(row.instanceMatrix.getComponent(i, 12), 0);
  row.onAfterRender(null, scene, camera);
  assert.equal(row.count, 128);
  for (let i = 64; i < row.count; i++) assert.equal(row.instanceMatrix.getComponent(i, 12), -20);
  stop();
});

test('watched instances skip non-casters and refresh shadow eligibility at a fixed view', () => {
  const scene = new Scene(), camera = new PerspectiveCamera(), light = new DirectionalLight();
  const chunks = new CityChunks(scene, []);
  const geometry = new BoxGeometry();
  const posts = new InstancedMesh(geometry, undefined, 2);
  const trim = new InstancedMesh(geometry, undefined, 1);
  posts.setMatrixAt(1, new Matrix4().makeTranslation(20, 0, 0));
  trim.position.x = 20;
  posts.castShadow = light.castShadow = true;
  posts.receiveShadow = trim.receiveShadow = true;
  chunks.addStatic('row', new Group().add(posts, trim), { cullInstances: 'perPass' });
  camera.position.z = 5;
  camera.updateMatrixWorld();
  aimSun(light, 20);
  const stop = chunks.watch(scene, camera, light);
  const renderer = { isWebGLRenderer: true, shadowMap: { enabled: true, type: PCFSoftShadowMap } };
  const draw = () => {
    scene.onBeforeRender(renderer, scene, camera);
    return [posts.count, trim.count, trim.visible];
  };
  assert.deepEqual(draw(), [2, 0, false]);
  posts.castShadow = false;
  assert.deepEqual(draw(), [1, 0, false]);
  renderer.shadowMap.type = VSMShadowMap;
  assert.deepEqual(draw(), [2, 1, true]);
  renderer.shadowMap.type = PCFSoftShadowMap;
  assert.deepEqual(draw(), [1, 0, false]);
  trim.castShadow = true;
  assert.deepEqual(draw(), [1, 1, true]);
  stop();
});

test('instance LOD follows the camera position even with an unchanged projection-view matrix', () => {
  const scene = new Scene(), camera = new PerspectiveCamera();
  const chunks = new CityChunks(scene, []);
  const source = panel(), row = new InstancedMesh(source, undefined, 1);
  chunks.addStatic('panels', row, { instanceLOD: { midAt: 10, farAt: 20 } });
  const stop = chunks.watch(scene, camera);
  const draw = x => {
    camera.position.x = x;
    camera.updateMatrixWorld();
    camera.projectionMatrix.makeTranslation(x, 0, 0); // cancels the inverse translation
    scene.onBeforeRender(null, scene, camera);
    assert.equal(row.count, 1);
  };
  draw(0);
  assert.equal(row.geometry, source);
  draw(40);
  assert.notEqual(row.geometry, source);
  draw(0);
  assert.equal(row.geometry, source);
  stop();
});

test('fixed draw windows reuse range searches until the view or effective shadow changes', () => {
  const scene = new Scene(), camera = new PerspectiveCamera(), light = new DirectionalLight();
  const chunks = new CityChunks(scene, []);
  const wall = new Mesh(wallRuns());
  wall.castShadow = light.castShadow = true;
  chunks.addStatic('wall', wall, { cullRanges: true });
  const stop = chunks.watch(scene, camera, light);
  const renderer = { isWebGLRenderer: true, shadowMap: { enabled: true, type: PCFSoftShadowMap } };
  const checks = countCameraPlanes(chunks);
  const draw = expected => {
    const before = checks();
    scene.onBeforeRender(renderer, scene, camera);
    assert.equal(wall.geometry.drawRange.count, expected);
    assert.equal(wall.visible, expected > 0);
    return checks() - before;
  };
  const near = 512 * 3, both = near + 3;
  camera.position.z = 5;
  camera.updateMatrixWorld();
  aimSun(light, 10);
  assert.ok(draw(both) > 6);
  assert.equal(draw(both), 0, 'reuse the chunk box and draw window');
  wall.onBeforeRender(null, scene, camera);
  assert.equal(wall.geometry.drawRange.count, near);
  wall.onAfterRender(null, scene, camera);
  wall.castShadow = false;
  draw(near);
  renderer.shadowMap.type = VSMShadowMap;
  draw(both);
  aimSun(light, 0);
  draw(near);
  chunks.update(at(0));
  assert.equal(wall.geometry.drawRange.count, Infinity);
  assert.ok(draw(near) > 6);
  renderer.shadowMap.enabled = false;
  camera.position.x = 5; // Both runs lie outside the view, but their union intersects it.
  camera.updateMatrixWorld();
  draw(0);
  assert.equal(draw(0), 0);
  stop();
});

test('light moves reuse camera spans that needed no draw-time trim', () => {
  const scene = new Scene(), camera = new PerspectiveCamera(), light = new DirectionalLight();
  const chunks = new CityChunks(scene, []);
  const wall = new Mesh(wallRuns());
  wall.castShadow = light.castShadow = true;
  chunks.addStatic('wall', wall, { cullRanges: true });
  const stop = chunks.watch(scene, camera, light);
  const checks = countCameraPlanes(chunks);
  const near = 512 * 3;
  const draw = (x, sunX, start, count, cameraCount) => {
    camera.position.set(x, 0, 5);
    camera.updateMatrixWorld();
    aimSun(light, sunX);
    const before = checks();
    scene.onBeforeRender(null, scene, camera);
    assert.deepEqual(wall.geometry.drawRange, { start, count });
    assert.equal(wall.visible, count > 0);
    if (wall.visible) {
      wall.onBeforeRender(null, scene, camera);
      assert.equal(wall.geometry.drawRange.count, cameraCount);
      wall.onAfterRender(null, scene, camera);
      assert.deepEqual(wall.geometry.drawRange, { start, count });
    }
    return checks() - before;
  };
  draw(0, 0, 0, near, near);
  assert.equal(draw(0, 10, 0, near + 3, near), 0, 'reuse the chunk box and full camera span');
  draw(5, -20, near + 3, 0, 0);
  assert.equal(draw(5, 10, near, 3, 0), 0, 'a hidden batch already proved the camera span empty');
  draw(10, 0, 0, near + 3, 3);
  stop();
});

test('repeat camera draws reuse the interior cut and still restore the live shadow union', () => {
  const scene = new Scene(), camera = new PerspectiveCamera(), light = new DirectionalLight();
  const chunks = new CityChunks(scene, []);
  const positions = [0, 10, 20, 30].flatMap(x => [x, 0, 0, x + 1, 0, 0, x, 1, 0]);
  const wall = new Mesh(new BufferGeometry().setAttribute('position', new Float32BufferAttribute(positions, 3)));
  wall.castShadow = light.castShadow = true;
  chunks.addStatic('wall', wall, { cullRanges: true, rangeSize: 1 });
  const stop = chunks.watch(scene, camera, light);
  const checks = countCameraPlanes(chunks);
  const draw = (x, start, count) => {
    camera.position.set(x, 0, 5);
    camera.updateMatrixWorld();
    scene.onBeforeRender(null, scene, camera);
    const union = { ...wall.geometry.drawRange };
    const before = checks();
    wall.onBeforeRender(null, scene, camera);
    assert.deepEqual(wall.geometry.drawRange, { start, count });
    wall.onAfterRender(null, scene, camera);
    assert.deepEqual(wall.geometry.drawRange, union);
    return checks() - before;
  };
  aimSun(light, 30);
  assert.ok(draw(0, 0, 3) > 0);
  assert.equal(draw(0, 0, 3), 0);
  aimSun(light, 20); // The shadow draw can move after the scene update.
  wall.onBeforeShadow(null, wall, camera, light.shadow.camera);
  assert.deepEqual(wall.geometry.drawRange, { start: 6, count: 3 });
  wall.onAfterShadow(null, wall, camera, light.shadow.camera);
  assert.deepEqual(wall.geometry.drawRange, { start: 0, count: 12 });
  const before = checks();
  assert.equal(draw(0, 0, 3), 0, 'a shorter shadow union keeps the camera cut');
  assert.equal(checks() - before, 0, 'the chunk box and camera cut both stay valid');
  assert.deepEqual(wall.geometry.drawRange, { start: 0, count: 9 });
  aimSun(light, 30);
  assert.equal(draw(0, 0, 3), 0, 'a longer shadow union keeps the camera cut');
  assert.deepEqual(wall.geometry.drawRange, { start: 0, count: 12 });
  aimSun(light, 20);
  draw(30, 9, 3);
  aimSun(light, 0);
  assert.equal(draw(30, 9, 3), 0, 'the light can extend the start of the camera cut');
  assert.deepEqual(wall.geometry.drawRange, { start: 0, count: 12 });
  aimSun(light, 20);
  draw(15, 9, 0);
  aimSun(light, 0);
  const beforeEmpty = checks();
  assert.equal(draw(15, 3, 0), 0, 'an empty camera cut follows the new end of the union');
  assert.equal(checks() - beforeEmpty, 0, 'an empty cut also avoids camera searches');
  stop();
});

test('a watched light includes offscreen casters only while shadows are enabled', () => {
  const scene = new Scene(), camera = new PerspectiveCamera(), light = new DirectionalLight();
  const chunks = new CityChunks(scene, []);
  const wall = new Mesh(wallRuns());
  wall.castShadow = true;
  chunks.addStatic('wall', wall, { cullRanges: true });
  camera.position.z = 5;
  camera.updateMatrixWorld();
  aimSun(light, 10);
  const renderer = { isWebGLRenderer: true, shadowMap: { enabled: true, type: PCFSoftShadowMap } };
  const stop = chunks.watch(scene, camera, light);
  const draw = () => {
    scene.onBeforeRender(renderer, scene, camera);
    return wall.geometry.drawRange.count;
  };
  const near = 512 * 3, both = near + 3;
  assert.equal(draw(), near);
  light.castShadow = true;
  assert.equal(draw(), both);
  light.visible = false;
  assert.equal(draw(), near);
  light.visible = true;
  renderer.shadowMap.enabled = false;
  assert.equal(draw(), near);
  renderer.shadowMap.enabled = true;
  assert.equal(draw(), both);
  light.castShadow = false;
  assert.equal(draw(), near);
  stop();
});

test('shadow draws reuse both endpoints admitted only by the light until its planes move', () => {
  const scene = new Scene(), camera = new PerspectiveCamera(), light = new DirectionalLight();
  const chunks = new CityChunks(scene, []);
  const positions = [0, 4, 8].flatMap(x => [x, 0, 0, x + 1, 0, 0, x, 1, 0]);
  const wall = new Mesh(new BufferGeometry().setAttribute('position', new Float32BufferAttribute(positions, 3)));
  wall.castShadow = light.castShadow = true;
  chunks.addStatic('wall', wall, { cullRanges: true, rangeSize: 1 });
  const stop = chunks.watch(scene, camera, light);
  camera.position.set(4, 0, 5);
  camera.updateMatrixWorld();
  aimSun(light, 4);
  scene.onBeforeRender(null, scene, camera);
  let checks = 0;
  for (const plane of light.shadow.getFrustum().planes) {
    const distance = plane.distanceToPoint.bind(plane);
    plane.distanceToPoint = point => { checks++; return distance(point); };
  }
  const draw = (start, count) => {
    checks = 0;
    wall.onBeforeShadow(null, wall, camera, light.shadow.camera);
    assert.deepEqual(wall.geometry.drawRange, { start, count });
    wall.onAfterShadow(null, wall, camera, light.shadow.camera);
    assert.deepEqual(wall.geometry.drawRange, { start: 0, count: 9 });
    return checks;
  };
  assert.equal(draw(0, 9), 0);
  aimSun(light, 11); // Moved after the scene prepared the combined window.
  assert.ok(draw(6, 3) > 0);
  aimSun(light, 4);
  assert.equal(draw(0, 9), 0);
  stop();
});

test('an empty union proves a shadow miss across camera moves until the light changes', t => {
  const scene = new Scene(), camera = new PerspectiveCamera(), light = new DirectionalLight();
  const chunks = new CityChunks(scene, []);
  const wall = new Mesh(wallRuns());
  wall.castShadow = light.castShadow = true;
  chunks.addStatic('wall', wall, { cullRanges: true });
  const stop = chunks.watch(scene, camera, light);
  aimSun(light, -20);
  const plane = t.mock.method(light.shadow.getFrustum().planes[0], 'distanceToPoint');
  const draw = (x, count) => {
    camera.position.set(x, 0, 5);
    camera.updateMatrixWorld();
    const before = plane.mock.callCount();
    scene.onBeforeRender(null, scene, camera);
    assert.equal(wall.geometry.drawRange.count, count);
    assert.equal(wall.visible, count > 0);
    return plane.mock.callCount() - before;
  };
  // The chunk spans this gap, but neither wall is visible.
  assert.ok(draw(5, 0) > 0);
  assert.equal(draw(6, 0), 0);
  assert.equal(draw(10, 3), 0);
  wall.onBeforeShadow(null, wall, camera, light.shadow.camera);
  assert.equal(wall.geometry.drawRange.count, 0);
  wall.onAfterShadow(null, wall, camera, light.shadow.camera);
  assert.equal(wall.geometry.drawRange.count, 3);
  aimSun(light, 0);
  assert.ok(draw(10, 512 * 3 + 3) > 0);
  stop();
});

test('camera moves only search outside the saved shadow span when forming the union', () => {
  const scene = new Scene(), camera = new PerspectiveCamera(), light = new DirectionalLight();
  const chunks = new CityChunks(scene, []);
  const positions = [0, 10, 20, 30, 40].flatMap(x => [x, 0, 0, x + 1, 0, 0, x, 1, 0]);
  const wall = new Mesh(new BufferGeometry().setAttribute('position', new Float32BufferAttribute(positions, 3)));
  wall.castShadow = light.castShadow = true;
  chunks.addStatic('wall', wall, { cullRanges: true, rangeSize: 1 });
  const stop = chunks.watch(scene, camera, light);
  aimSun(light, 20);
  let checks = 0;
  for (const plane of light.shadow.getFrustum().planes) {
    const distance = plane.distanceToPoint.bind(plane);
    plane.distanceToPoint = point => { checks++; return distance(point); };
  }
  const draw = (x, start, count, cameraStart, cameraCount = 3) => {
    camera.position.set(x, 0, 5);
    camera.updateMatrixWorld();
    checks = 0;
    scene.onBeforeRender(null, scene, camera);
    const setupChecks = checks;
    assert.deepEqual(wall.geometry.drawRange, { start, count });
    wall.onBeforeShadow(null, wall, camera, light.shadow.camera);
    assert.deepEqual(wall.geometry.drawRange, { start: 6, count: 3 });
    wall.onAfterShadow(null, wall, camera, light.shadow.camera);
    wall.onBeforeRender(null, scene, camera);
    assert.deepEqual(wall.geometry.drawRange, { start: cameraStart, count: cameraCount });
    wall.onAfterRender(null, scene, camera);
    assert.deepEqual(wall.geometry.drawRange, { start, count });
    return setupChecks;
  };
  assert.ok(draw(0, 0, 9, 0) > 0);
  assert.equal(draw(40, 6, 9, 12), 0);
  assert.equal(draw(20, 6, 3, 6), 0, 'the camera can see the shadow endpoint');
  assert.equal(draw(15, 6, 3, 9, 0), 0, 'the same endpoint can be shadow-only');
  assert.equal(draw(10, 3, 6, 3), 0);
  stop();
});

test('repeat shadow trims reuse a stable range but follow light changes between draws', () => {
  const scene = new Scene(), camera = new PerspectiveCamera(), light = new DirectionalLight();
  const chunks = new CityChunks(scene, []);
  const positions = [0, 10, 20, 30, 40, 50].flatMap(x => [x, 0, 0, x + 1, 0, 0, x, 1, 0]);
  const wall = new Mesh(new BufferGeometry().setAttribute('position', new Float32BufferAttribute(positions, 3)));
  wall.castShadow = light.castShadow = true;
  chunks.addStatic('wall', wall, { cullRanges: true, rangeSize: 1 });
  const stop = chunks.watch(scene, camera, light);
  camera.position.z = 120;
  camera.updateMatrixWorld();
  aimSun(light, 10);
  let checks = 0;
  for (const plane of light.shadow.getFrustum().planes) {
    const distance = plane.distanceToPoint.bind(plane);
    plane.distanceToPoint = point => { checks++; return distance(point); };
  }
  const draw = (start, count = 3, unionCount = 18) => {
    checks = 0;
    wall.onBeforeShadow(null, wall, camera, light.shadow.camera);
    assert.deepEqual(wall.geometry.drawRange, { start, count });
    wall.onAfterShadow(null, wall, camera, light.shadow.camera);
    assert.deepEqual(wall.geometry.drawRange, { start: 0, count: unionCount });
    return checks;
  };
  scene.onBeforeRender(null, scene, camera);
  assert.ok(draw(3) > 0);
  scene.onBeforeRender(null, scene, camera);
  assert.equal(draw(3), 0);
  camera.position.z = 45;
  camera.updateMatrixWorld();
  scene.onBeforeRender(null, scene, camera);
  assert.equal(draw(3, 3, 9), 0, 'a shorter camera range keeps the shadow cut');
  camera.position.z = 120;
  camera.updateMatrixWorld();
  scene.onBeforeRender(null, scene, camera);
  assert.equal(draw(3), 0, 'a wider camera range keeps the shadow cut');
  aimSun(light, 40);
  assert.ok(draw(12) > 0);
  aimSun(light, 10);
  draw(3);
  aimSun(light, 20);
  scene.onBeforeRender(null, scene, camera);
  draw(6);
  assert.equal(draw(6), 0);
  aimSun(light, -20);
  scene.onBeforeRender(null, scene, camera);
  assert.ok(draw(18, 0) > 0);
  camera.position.z = 45;
  camera.updateMatrixWorld();
  scene.onBeforeRender(null, scene, camera);
  assert.equal(draw(9, 0, 9), 0, 'an empty shadow cut follows the new end of the union');
  stop();
});

test('only the watched sun trims static ranges, restoring the union before the camera draw', () => {
  const scene = new Scene(), camera = new PerspectiveCamera(), light = new DirectionalLight();
  const chunks = new CityChunks(scene, []);
  const wall = new Mesh(wallRuns()), custom = new Mesh(wallRuns());
  wall.castShadow = custom.castShadow = true;
  const hook = custom.onBeforeShadow = () => {};
  chunks.addStatic('walls', new Group().add(wall, custom), { cullRanges: true });
  camera.position.z = 5;
  camera.updateMatrixWorld();
  aimSun(light, 10);
  const stop = chunks.watch(scene, camera, light.shadow);
  scene.onBeforeRender(null, scene, camera);
  const full = { start: 0, count: 512 * 3 + 3 };
  assert.equal(custom.onBeforeShadow, hook);
  assert.deepEqual(custom.geometry.drawRange, full);
  wall.onBeforeShadow(null, wall, camera, new DirectionalLight().shadow.camera);
  wall.onBeforeShadow(null, wall, new PerspectiveCamera(), light.shadow.camera);
  assert.deepEqual(wall.geometry.drawRange, full);
  wall.onBeforeShadow(null, wall, camera, light.shadow.camera);
  assert.deepEqual(wall.geometry.drawRange, { start: 512 * 3, count: 3 });
  wall.onAfterShadow(null, wall, camera, light.shadow.camera);
  assert.deepEqual(wall.geometry.drawRange, full);
  wall.onBeforeRender(null, scene, camera);
  assert.deepEqual(wall.geometry.drawRange, { start: 0, count: 512 * 3 });
  wall.onAfterRender(null, scene, camera);
  stop();
  wall.onBeforeShadow(null, wall, camera, light.shadow.camera);
  assert.deepEqual(wall.geometry.drawRange, full);
});

test('sun draws trim the compacted instance tail without a second upload or losing casters', () => {
  const scene = new Scene(), camera = new PerspectiveCamera(), light = new DirectionalLight();
  const chunks = new CityChunks(scene, []);
  const row = new InstancedMesh(new BoxGeometry(), undefined, 4);
  row.castShadow = true;
  [20, -1, 0, 1].forEach((x, i) => row.setMatrixAt(i, new Matrix4().makeTranslation(x, 0, 0)));
  chunks.addStatic('row', row, { cullInstances: 'perPass' });
  camera.position.z = 5;
  camera.updateMatrixWorld();
  const stop = chunks.watch(scene, camera, light.shadow);
  let count = row.count;
  const writes = [];
  Object.defineProperty(row, 'count', {
    get: () => count,
    set(value) { count = value; writes.push(value); },
  });
  function draw(x, expected, total) {
    aimSun(light, x);
    scene.onBeforeRender(null, scene, camera);
    const version = row.instanceMatrix.version;
    assert.equal(row.count, total);
    row.onBeforeShadow(null, row, camera, light.shadow.camera);
    assert.equal(row.count, expected);
    row.onAfterShadow(null, row, camera, light.shadow.camera);
    assert.equal(row.count, total);
    row.onBeforeRender(null, scene, camera);
    assert.equal(row.count, 3);
    row.onAfterRender(null, scene, camera);
    assert.equal(row.count, total);
    assert.equal(row.instanceMatrix.version, version);
  }
  draw(-6, 1, 3); // first packed slot is source instance 1
  draw(10, 0, 3); // entire batch is camera-only
  draw(20, 4, 4); // the last packed instance casts a shadow off camera
  draw(0, 3, 3); // both passes use the same three instances
  draw(0, 3, 3);
  assert.deepEqual(writes, [3, 1, 3, 0, 3, 4, 3, 4, 3]);
  stop();
});

test('sun trims skip hidden runs across gaps but stop at the last packed caster', () => {
  const scene = new Scene(), camera = new PerspectiveCamera(), light = new DirectionalLight();
  const chunks = new CityChunks(scene, []);
  const row = new InstancedMesh(new BoxGeometry(), undefined, 25);
  row.castShadow = true;
  for (let i = 0; i < row.count; i++) {
    // Only even slots are packed. The first run straddles the light's near plane.
    row.setMatrixAt(i, new Matrix4().makeTranslation(i % 2 ? 100 : 0, 0, i < 6 ? 0 : 12));
  }
  chunks.addStatic('row', row, { cullInstances: 'perPass' });
  camera.position.z = 20;
  camera.updateMatrixWorld();
  aimSun(light, 0);
  const stop = chunks.watch(scene, camera, light.shadow);
  scene.onBeforeRender(null, scene, camera);
  assert.equal(row.count, 13);
  let checks = 0;
  for (const plane of light.shadow.getFrustum().planes) {
    const distance = plane.distanceToPoint.bind(plane);
    plane.distanceToPoint = point => { checks++; return distance(point); };
  }
  row.onBeforeShadow(null, row, camera, light.shadow.camera);
  assert.equal(row.count, 3);
  // Full tests for the tail, the crossing run and the caster. Two hidden
  // runs and the last loose miss can all reuse the tail's rejecting plane.
  assert.ok(checks <= 3 * 6 + 3, 'share the hint between runs and individual instances');
  row.onAfterShadow(null, row, camera, light.shadow.camera);
  assert.equal(row.count, 13);
  stop();
});

test('shadow trims cross gapped tails with both shifted and original camera prefixes', () => {
  const row = new InstancedMesh(new BoxGeometry(), undefined, 30);
  // The last caster is in the first run. The third run has a gap.
  // Spread the final six members along X to cross the four-slot cutoff.
  for (let i = 0; i < row.count; i++) {
    const x = i === 0 ? 50 : i === 17 ? 100 : Math.max(0, i - 24);
    row.setMatrixAt(i, new Matrix4().makeTranslation(x, 0, i < 8 ? 0 : 12));
  }
  const update = staticInstances(row, null, true);
  const shadow = new Frustum().setFromProjectionMatrix(new Matrix4().makeOrthographic(-2, 2, 2, -2, -2, 2));
  const pass = { isSunDraw: () => true, sun: { getFrustum: () => shadow } };
  const view = new Box3(new Vector3(-1, -1, -1), new Vector3(1, 1, 13));
  for (const [right, prefix, tail] of [[2, 7, 3], [3, 7, 4], [51, 8, 6], [5, 7, 6], [0, 7, 1]]) {
    view.max.x = right;
    const total = prefix + 8 + 7 + tail;
    update(view, shadow, at(0), pass);
    assert.equal(row.count, total);
    row.onBeforeShadow();
    assert.equal(row.count, prefix);
    row.onAfterShadow();
    assert.equal(row.count, total);
  }
});

test('shadow trims try the previous tail plane first but follow the live light', () => {
  for (const size of [10, 16]) { // loose instances and a complete trailing run
    const row = new InstancedMesh(new BoxGeometry(), undefined, size);
    for (let i = 0; i < size; i++) row.setMatrixAt(i, new Matrix4().makeTranslation(i < 8 ? 0 : 20, 0, 0));
    const shadow = new Frustum();
    for (const plane of shadow.planes) plane.setComponents(0, 1, 0, 10);
    shadow.planes[5].setComponents(-1, 0, 0, 10);
    const pass = { isSunDraw: () => true, sun: { getFrustum: () => shadow } };
    staticInstances(row, null, true)(null, shadow, at(0), pass);
    let checks = 0;
    for (const plane of shadow.planes) {
      const distance = plane.distanceToPoint.bind(plane);
      plane.distanceToPoint = point => { checks++; return distance(point); };
    }
    function draw(expected) {
      checks = 0;
      row.onBeforeShadow();
      assert.equal(row.count, expected);
      row.onAfterShadow();
      assert.equal(row.count, size);
      return checks;
    }
    const first = draw(8);
    assert.equal(draw(8), first - 5);
    shadow.planes[5].constant = 30;
    draw(size);
    shadow.planes[3].setComponents(-1, 0, 0, 10);
    const moved = draw(8);
    assert.ok(draw(8) < moved, 'the next draw should start with the new rejecting plane');
  }
});

test('long instance shadow trims reuse the count until the light moves or the batch repacks', () => {
  const scene = new Scene(), camera = new PerspectiveCamera(), light = new DirectionalLight();
  const chunks = new CityChunks(scene, []);
  const row = new InstancedMesh(new BoxGeometry(), undefined, 17);
  row.castShadow = light.castShadow = true;
  for (let i = 0; i < row.count; i++) row.setMatrixAt(i, new Matrix4().makeTranslation(i, 0, 0));
  chunks.addStatic('row', row, { cullInstances: 'perPass' });
  const stop = chunks.watch(scene, camera, light);
  // The left plane clips the first post, but all posts are still submitted.
  camera.position.set(18.5, 0, 40);
  camera.updateMatrixWorld();
  aimSun(light, 0);
  let checks = 0;
  for (const plane of light.shadow.getFrustum().planes) {
    const distance = plane.distanceToPoint.bind(plane);
    plane.distanceToPoint = point => { checks++; return distance(point); };
  }
  const draw = expected => {
    const total = row.count, version = row.instanceMatrix.version;
    checks = 0;
    row.onBeforeShadow(null, row, camera, light.shadow.camera);
    assert.equal(row.count, expected);
    row.onAfterShadow(null, row, camera, light.shadow.camera);
    assert.equal(row.count, total);
    assert.equal(row.instanceMatrix.version, version);
    return checks;
  };
  scene.onBeforeRender(null, scene, camera);
  assert.ok(draw(6) > 0);
  scene.onBeforeRender(null, scene, camera);
  assert.equal(draw(6), 0);
  aimSun(light, 14); // Move between scene preparation and the shadow draw.
  assert.ok(draw(17) > 0);
  // All 17 camera-visible posts now miss only the light's near plane.
  light.shadow.getFrustum().setFromProjectionMatrix(new Matrix4().makeOrthographic(-1, 17, 1, -1, 1, 10));
  const misses = draw(0);
  assert.ok(misses > 0 && misses <= 6 + 2, 'both hidden runs try the trailing post’s rejecting plane first');
  aimSun(light, 0);
  assert.equal(draw(6), 0);
  aimSun(light, -10);
  scene.onBeforeRender(null, scene, camera);
  assert.equal(checks, 0, 'a full camera list needs no light tests during preparation');
  assert.ok(draw(0) > 0);
  assert.equal(draw(0), 0);
  camera.position.z = 10;
  camera.updateMatrixWorld();
  scene.onBeforeRender(null, scene, camera);
  assert.ok(row.count < 17);
  assert.ok(draw(0) > 0);
  stop();
});

test('distant search waits for the whole submitted batch to cross its hysteresis boundary', () => {
  const source = new BufferGeometry().setAttribute('position', new Float32BufferAttribute([
    0, 0, 0, 1, 0, 0, 0, 1, 0,
    2, 0, 0, 3, 0, 0, 2, 1, 0,
    0, 0, 0, 1, 0, 0, 0, 1, 0,
  ], 3));
  // Only the wider search has matching positions to compare.
  const uv = new Float32BufferAttribute(new Float32Array(18), 2);
  const values = uv.array;
  let reads = 0;
  Object.defineProperty(uv, 'array', { get() { reads++; return values; } });
  source.setAttribute('uv', uv);
  const row = new InstancedMesh(source, undefined, 2);
  row.setMatrixAt(0, new Matrix4().makeTranslation(100, 0, 0));
  const chunks = new CityChunks(new Group(), []);
  chunks.addStatic('posts', row, {
    instanceLOD: { midAt: 10, farAt: 20, distantAt: 30, hysteresis: 2, returnHysteresis: 3 },
  });
  const view = new Box3(new Vector3(99, -1, -1), new Vector3(104, 2, 1));
  const sun = view.clone().translate(new Vector3(-100, 0, 0));
  chunks.update(at(-25), view, sun);
  chunks.update(at(-32), view, sun);
  assert.equal(row.geometry, source);
  assert.equal(reads, 0);
  chunks.update(at(-33), view, sun);
  const distant = row.geometry, scanned = reads;
  assert.ok(scanned > 0);
  assert.deepEqual([...distant.index.array], [0, 1, 2, 3, 4, 5, 0, 1, 2]);
  chunks.update(at(-28), view, sun);
  assert.equal(row.geometry, distant);
  chunks.update(at(-27), view, sun);
  assert.equal(row.geometry, source);
  chunks.update(at(-27), view);
  assert.equal(row.geometry, distant);
  assert.equal(reads, scanned);
});

test('three- and four-tier batches share their compact geometry in either request order', t => {
  for (const distantFirst of [false, true]) {
    const source = panel().setIndex([0, 1, 2, 2, 2, 6, 6, 7, 8]);
    const reads = t.mock.method(source.index, 'getX');
    const first = compactLevels(source, distantFirst);
    const second = compactLevels(source, !distantFirst);
    assert.equal(first.length, distantFirst ? 4 : 3);
    assert.equal(second.length, distantFirst ? 3 : 4);
    assert.equal(first[1], second[1]);
    assert.equal(first[2], second[2]);
    assert.equal(reads.mock.callCount(), source.index.count);
  }
});

test('distant instances reuse non-adjacent corners without crossing seams or changing other batches', () => {
  const source = new BufferGeometry();
  source.setAttribute('position', new Float32BufferAttribute([
    0, 0, 0, 1, 0, 0, 0, 1, 0,
    2, 0, 0, 3, 0, 0, 2, 1, 0,
    0, 0, 0, 1, 0, 0, 0, 1, 0,
  ], 3));
  // The last triangle shares one complete record, one UV seam and one colour seam.
  source.setAttribute('uv', new Float32BufferAttribute([
    0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 0.99, 0, 0, 1,
  ], 2));
  source.setAttribute('color', new Float32BufferAttribute([
    1, 1, 1, 1, 1, 1, 1, 1, 0.99,
  ], 1));
  const chunks = new CityChunks(new Group(), []);
  const standard = new InstancedMesh(source, undefined, 1);
  const extended = new InstancedMesh(source, undefined, 1);
  const lod = { midAt: 10, farAt: 20, hysteresis: 2 };
  chunks.addStatic('standard', standard, { instanceLOD: lod });
  chunks.addStatic('extended', extended, { instanceLOD: { ...lod, distantAt: 30 } });
  for (const [distance, distant] of [[0, false], [25, false], [32, false], [33, true],
    [31, true], [30, false], [80, true], [0, false]]) {
    chunks.update(at(-distance));
    assert.equal(standard.geometry, source);
    if (distant) {
      assert.deepEqual([...extended.geometry.index.array], [0, 1, 2, 3, 4, 5, 0, 7, 8]);
      for (const key of Object.keys(source.attributes)) {
        assert.equal(extended.geometry.attributes[key], source.attributes[key]);
      }
    } else assert.equal(extended.geometry, source);
  }
  assert.equal(source.index, null);
});

test('distant LOD skips repeated attribute checks for the current match', () => {
  const positions = [];
  for (let i = 0; i < 5; i++) {
    // Every other face shares a corner, beyond the adjacent-face search.
    positions.push(i % 2 ? i : 0, 0, 0, i, 1, 0, i, 0, 1);
  }
  const source = new BufferGeometry().setAttribute('position', new Float32BufferAttribute(positions, 3));
  const uv = new Float32BufferAttribute(new Float32Array(30), 2);
  const values = uv.array;
  let reads = 0;
  Object.defineProperty(uv, 'array', { get() { reads++; return values; } });
  source.setAttribute('uv', uv);
  const [, , far, distant] = compactLevels(source, true);
  assert.equal(far, source);
  assert.deepEqual([...distant.index.array], [0, 1, 2, 3, 4, 5, 0, 7, 8, 9, 10, 11, 0, 13, 14]);
  assert.equal(reads, 2);
});

test('distant LOD keeps an existing source index when its earlier corner was remapped', () => {
  const source = new BufferGeometry(), positions = [];
  for (let face = 0; face < 18; face++) {
    const x = face === 2 || face === 4 ? 0 : face;
    positions.push(x, 0, 0, face, 1, 0, face, 0, 1);
  }
  const indices = Array.from({ length: 54 }, (_, i) => i);
  indices[51] = 6; // The last face uses the first corner of face 2.
  source.setAttribute('position', new Float32BufferAttribute(positions, 3));
  source.setIndex(indices);
  const distant = compactLevels(source, true)[3];
  // By face 17, face 0 has left the window. Face 4 matches corner 0,
  // but face 2's original reference to 6 wins despite the same remap.
  assert.equal(distant.index.getX(6), 0);
  assert.equal(distant.index.getX(12), 0);
  assert.equal(distant.index.getX(51), 6);
  assert.deepEqual([...source.index.array], indices);
});

test('distant LOD respects repeated far indices even for an unindexed source', () => {
  const positions = [];
  for (let i = 0; i < 18; i++) {
    positions.push(i === 1 ? 1 : 0, 0, 0, i, 1, 0, i, 0, 1);
  }
  const source = new BufferGeometry().setAttribute('position', new Float32BufferAttribute(positions, 3));
  const [, , far, distant] = compactLevels(source, true);
  // Face 1 breaks the adjacent chain. Faces 2–17 share index 6 in the
  // far tier, which wins again when face 0 leaves the distant window.
  assert.equal(far.index.getX(51), 6);
  assert.equal(distant.index.getX(48), 0);
  assert.equal(distant.index.getX(51), 6);
});

test('a nested distant LOD search leaves the outer lookup table intact', () => {
  const triangles = x => new BufferGeometry().setAttribute('position', new Float32BufferAttribute([
    x, 0, 0, x + 1, 0, 0, x, 1, 0,
    x + 2, 0, 0, x + 3, 0, 0, x + 2, 1, 0,
    x, 0, 0, x + 1, 0, 0, x, 1, 0,
  ], 3));
  const indices = geometry => [...compactLevels(geometry, true)[3].index.array];
  const expected = [0, 1, 2, 3, 4, 5, 0, 1, 2];
  assert.deepEqual(indices(triangles(0)), expected); // Leave a spare table.

  const outer = triangles(0);
  const uv = new Float32BufferAttribute(new Float32Array(18), 2);
  const values = uv.array;
  let nested;
  Object.defineProperty(uv, 'array', { get() {
    // Interrupt the first match while two more corners still need the table.
    nested ??= indices(triangles(10));
    return values;
  } });
  outer.setAttribute('uv', uv);
  assert.deepEqual(indices(outer), expected);
  assert.deepEqual(nested, expected);
});

test('distant LOD tracks corner offsets beyond 16 bits even with a small vertex pool', () => {
  const source = new BufferGeometry().setAttribute('position', new Float32BufferAttribute([
    0, 0, 0, 1, 0, 0, 0, 1, 0,
    2, 0, 0, 3, 0, 0, 2, 1, 0,
    2, 0, 0, 2, 2, 0, 3, 1, 0,
  ], 3));
  const indices = Array.from({ length: 65535 }, (_, i) => i % 3);
  // The one-based link to vertex 3 is 65536. Vertex 6 reuses it two faces later.
  source.setIndex([...indices, 3, 4, 5, 0, 1, 2, 6, 7, 8]);
  const [, , far, distant] = compactLevels(source, true);
  assert.equal(far, source);
  assert.deepEqual([...distant.index.array.slice(-3)], [3, 7, 8]);
  assert.deepEqual([...source.index.array.slice(-3)], [6, 7, 8]);
});

test('distant LOD resolves position bucket collisions across a rolling 16-face window', () => {
  const source = new BufferGeometry(), positions = [];
  // Multiples of 512 put all corners in one bucket, through two ring wraps.
  const faces = 48;
  for (let face = 0; face < faces; face++) {
    const x = face * 512;
    positions.push(x, 0, 0, x, 512, 0, x, 0, 512);
  }
  // The final face repeats corners from 16 and 17 faces ago respectively.
  positions.push((faces - 16) * 512, 0, 0, (faces - 17) * 512, 512, 0, faces * 512, 0, 512);
  source.setAttribute('position', new Float32BufferAttribute(positions, 3));
  const levels = compactLevels(source, true);
  assert.equal(levels[2], source);
  const expected = Array.from({ length: (faces + 1) * 3 }, (_, i) => i);
  expected[faces * 3] = (faces - 16) * 3;
  assert.deepEqual([...levels[3].index.array], expected);
});

test('distant LOD validates its optional threshold and follows shadow-only instances', async () => {
  const mesh = new InstancedMesh(panel(), undefined, 2);
  const original = mesh.geometry;
  mesh.setMatrixAt(1, new Matrix4().makeTranslation(100, 0, 0));
  const entry = {
    id: 'row', bounds: { ...bounds, maxX: 101 }, load: async () => ({}), build: () => ({ group: mesh }),
  };
  const lod = { midAt: 10, farAt: 20, distantAt: 30 };
  for (const distantAt of [19, NaN, Infinity, null]) {
    assert.throws(() => new CityChunks(new Group(), [{
      ...entry, instanceLOD: { ...lod, distantAt },
    }]), /Invalid instance LOD/);
  }
  const chunks = new CityChunks(new Group(), [{ ...entry, instanceLOD: lod }]);
  await chunks.preload();
  const slice = x => new Box3(new Vector3(x, -1, -1), new Vector3(x + 1, 1, 1));
  chunks.update(at(0), slice(100));
  assert.deepEqual([...mesh.geometry.index.array], [0, 1, 2, 1, 7, 8]);
  chunks.update(at(0), slice(100), slice(0));
  assert.equal(mesh.geometry, original);
  assert.equal(mesh.count, 2);
});

test('height-aware instance LOD measures from transformed bounds and holds the outward threshold', () => {
  const parent = new Group(), chunks = new CityChunks(parent, []);
  parent.position.y = 30;
  const source = panel();
  const spatial = new InstancedMesh(source, undefined, 1);
  const ground = new InstancedMesh(source, undefined, 1);
  const lod = { midAt: 10, farAt: 20, hysteresis: 2 };
  for (const mesh of [spatial, ground]) mesh.scale.y = 4;
  chunks.addStatic('spatial', spatial, { instanceLOD: { ...lod, includeHeight: true } });
  chunks.addStatic('ground', ground, { instanceLOD: lod });
  // The panel spans y=30..34. The default still uses XZ, even above the roof.
  for (const [y, count] of [[32, 0], [46, 0], [47, 6], [45, 6], [44, 0], [2, 6]]) {
    chunks.update({ x: 0, y, z: 0 });
    assert.equal(spatial.geometry.index?.count ?? 0, count);
    assert.equal(ground.geometry, source);
  }
  assert.deepEqual([...spatial.geometry.index.array], [0, 1, 2, 1, 7, 8]);
  chunks.update(at(0)); // a ground-only caller supplies no Y
  assert.equal(spatial.geometry, source);
  chunks.update({ x: -9, y: 43, z: 0 }); // neither axis alone exceeds 12
  assert.deepEqual([...spatial.geometry.index.array], [0, 1, 2, 6, 7, 8]);
});

test('height-aware tiers keep XZ loading distances and include elevated shadow casters', async () => {
  const row = new InstancedMesh(panel(), undefined, 2);
  row.setMatrixAt(1, new Matrix4().makeTranslation(0, 100, 0));
  const original = row.geometry;
  const chunks = new CityChunks(new Group(), [{
    id: 'row', bounds, loadWithin: 2, visibleWithin: 2,
    instanceLOD: { midAt: 10, farAt: 20, includeHeight: true },
    load: async () => ({}), build: () => ({ group: row }),
  }]);
  const camera = { x: 0, y: 100, z: 0 };
  const street = new Box3(new Vector3(-1, -1, -1), new Vector3(2, 2, 1));
  await chunks.preload(camera);
  assert.equal(chunks.get('row').group, row);
  chunks.update(camera, street);
  assert.equal(row.visible, true);
  assert.equal(row.count, 1);
  assert.notEqual(row.geometry, original);
  chunks.update(camera, street, street.clone().translate(new Vector3(0, 100, 0)));
  assert.equal(row.count, 2);
  assert.equal(row.geometry, original);
});
