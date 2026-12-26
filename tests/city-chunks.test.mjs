// node --test tests/city-chunks.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { setImmediate } from 'node:timers/promises';
import { Group, PerspectiveCamera, Scene } from 'three';
import { CityChunks } from '../src/cities/shared/CityChunks.js';

const bounds = { minX: -100, maxX: 0, minZ: -1, maxZ: 1 };
const at = x => ({ x, z: 0 });
const visible = parent => parent.children.filter(o => o.visible).map(o => o.name);
function group(name) {
  return Object.assign(new Group(), { name });
}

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

test('staged preloads build only the named chunks, in manifest order, before the rest', async () => {
  const parent = new Group(), loaded = [], built = [];
  const chunks = new CityChunks(parent, ['a', 'b', 'c'].map(id => ({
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
