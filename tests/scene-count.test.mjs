// node --test tests/scene-count.test.mjs
// The stream's World stats "3D objects in the scene" (src/stream/sceneCount.js): in a city built in
// pieces (CityChunks), the count is the full built city, and doesn't change as the walker moves and
// chunks, draw ranges and instances are culled or swapped for lighter levels of detail.
import test from 'node:test';
import assert from 'node:assert/strict';
import { BoxGeometry, DirectionalLight, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial,
  MeshStandardMaterial, PerspectiveCamera, Scene, SphereGeometry } from 'three';
import { CityChunks } from '../src/cities/shared/CityChunks.js';
import { VehicleDetail } from '../src/vehicles/VehicleLOD.js';
import { countSceneObjects } from '../src/stream/sceneCount.js';

const bounds = { minX: -10, maxX: 10, minZ: -10, maxZ: 10, minY: -2, maxY: 10 };

function meshes(n, name) {
  const g = new Group();
  g.name = name;
  for (let i = 0; i < n; i++) g.add(new Mesh(new BoxGeometry(1, 1, 1), new MeshStandardMaterial()));
  return g;
}

function instances(n, x0) {
  const m = new InstancedMesh(new BoxGeometry(1, 1, 1), new MeshStandardMaterial(), n);
  const t = new Matrix4();
  for (let i = 0; i < n; i++) m.setMatrixAt(i, t.makeTranslation(x0 + i * 4, 0, 0));
  return m;
}

/** The old count: what's drawn now. */
function drawnNow(scene) {
  let n = 0;
  scene.traverse((o) => {
    if ((!o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh) || o.visible === false) return;
    if (o.geometry?.type === 'SphereGeometry' && o.material?.side === 1) return;
    n += o.isInstancedMesh ? o.count : 1;
  });
  return n;
}

test('a chunked city counts the same wherever the walker is, through chunk hiding, range culling and instance trimming', async () => {
  const scene = new Scene();
  const city = new Group();
  scene.add(city);
  // Outside any chunk: counted as drawn.
  city.add(new Mesh(new BoxGeometry(1, 1, 1), new MeshStandardMaterial()));
  const sky = new Mesh(new SphereGeometry(100), new MeshBasicMaterial({ side: 1 }));
  scene.add(sky);

  const chunks = new CityChunks(city, [
    {
      id: 'near', bounds, midAt: 40, farAt: 80, visibleWithin: 150,
      load: async () => ({}),
      build: () => {
        const group = meshes(3, 'near');
        group.add(instances(6, -9));
        const hidden = new Mesh(new BoxGeometry(1, 1, 1), new MeshStandardMaterial());
        hidden.visible = false; // hidden when built: never counted
        group.add(hidden);
        return { group, mid: meshes(2, 'near mid'), far: meshes(1, 'near far') };
      },
    },
    {
      id: 'batched', bounds: { ...bounds, minX: 20, maxX: 60 }, cullRanges: true,
      load: async () => ({}),
      build: () => ({ group: meshes(4, 'batched') }),
    },
    {
      id: 'lazy', bounds: { ...bounds, minX: 200, maxX: 240 }, loadWithin: 30, proxy: meshes(1, 'proxy'),
      load: async () => ({}),
      build: () => ({ group: meshes(2, 'lazy') }),
    },
  ]);
  const props = new Group();
  props.add(instances(8, 0));
  chunks.addStatic('props', props, { cullInstances: true });

  await chunks.preloadIds(['near', 'batched']);
  await chunks.preloadIds(['lazy']);
  const camera = new PerspectiveCamera(50, 1.5, 0.1, 2000);
  const sun = new DirectionalLight();
  sun.position.set(50, 100, 50);
  scene.add(sun, sun.target);
  const stop = chunks.watch(scene, camera, sun);

  const render = (x, z = 30) => {
    camera.position.set(x, 2, z);
    camera.lookAt(x, 2, z - 10);
    camera.updateMatrixWorld(true);
    scene.onBeforeRender(null, scene, camera);
  };

  render(0);
  const built = countSceneObjects(scene);
  // 1 outside + near (3 meshes + 6 instances) + batched 4 + props 8. The proxy and the hidden mesh aren't counted.
  assert.equal(built, 1 + 3 + 6 + 4 + 8 + 2); // (and the lazy chunk's 2, once built)

  const drawn = new Set();
  for (const [x, z] of [[0, 30], [5, -5], [40, 30], [-60, 80], [220, 0], [230, 5], [0, 400], [500, 500], [0, 30]]) {
    render(x, z);
    drawn.add(drawnNow(scene));
    assert.equal(countSceneObjects(scene), built, 'at ' + x + ',' + z);
  }
  assert.ok(chunks.get('lazy'));
  assert.ok(drawn.size > 1, 'the drawn count did change as the camera moved: ' + [...drawn]);

  // Simulate what culling does directly: hide a chunk's group, hide a range-culled mesh, trim instances.
  const near = chunks.get('near').group;
  near.visible = false;
  for (const m of chunks.get('batched').group.children) m.visible = false;
  let trimmed = null;
  props.traverse((o) => { if (o.isInstancedMesh) trimmed = o; });
  trimmed.count = 1;
  assert.equal(countSceneObjects(scene), built);
  stop();
  assert.ok(drawn.size >= 1);
});

test('a city without chunks is counted exactly as before', () => {
  const scene = new Scene();
  const a = new Mesh(new BoxGeometry(1, 1, 1), new MeshStandardMaterial());
  const b = new Mesh(new BoxGeometry(1, 1, 1), new MeshStandardMaterial());
  b.visible = false;
  const hiddenParent = new Group();
  hiddenParent.visible = false; // a hidden parent doesn't hide its children from the count
  hiddenParent.add(new Mesh(new BoxGeometry(1, 1, 1), new MeshStandardMaterial()));
  const inst = instances(5, 0);
  inst.count = 3;
  scene.add(a, b, hiddenParent, inst, new Mesh(new SphereGeometry(10), new MeshBasicMaterial({ side: 1 })));
  assert.equal(countSceneObjects(scene), drawnNow(scene));
  assert.equal(countSceneObjects(scene), 1 + 1 + 3); // (a, the child of the hidden parent, 3 instances)
});

test('a vehicle counts its near meshes at any distance, not its lighter stand-ins', () => {
  const scene = new Scene();
  const car = new VehicleDetail();
  const shadow = new Mesh(new BoxGeometry(1, 1, 1), new MeshBasicMaterial());
  const near = [0, 1, 2].map(() => new Mesh(new BoxGeometry(1, 1, 1), new MeshStandardMaterial()));
  const lamps = new Mesh(new BoxGeometry(1, 1, 1), new MeshStandardMaterial());
  const mid = [0, 1].map(() => new Mesh(new BoxGeometry(1, 1, 1), new MeshStandardMaterial()));
  const far = new Mesh(new BoxGeometry(1, 1, 1), new MeshStandardMaterial());
  car.add(shadow, ...near, lamps, ...mid, far);
  car.only(0, ...near, lamps);
  car.only(1, ...mid);
  car.only(2, far);
  lamps.visible = false; // hidden even when near
  scene.add(car);
  assert.equal(countSceneObjects(scene), 1 + 3);
  countSceneObjects(scene); // seen near: remembers which near meshes are shown
  car.show(2);
  assert.equal(drawnNow(scene), 2);
  assert.equal(countSceneObjects(scene), 4);
  car.show(1);
  assert.equal(countSceneObjects(scene), 4);
  car.show(0);
  // (Coming back to near, the vehicle shows all its near meshes again, lamps included.)
  assert.equal(countSceneObjects(scene), lamps.visible ? 5 : 4);
});

test('the crowd counts its full near-detail set, not whoever is drawn from where the walker stands', () => {
  const scene = new Scene();
  scene.add(new Mesh(new BoxGeometry(1, 1, 1), new MeshStandardMaterial()));
  const crowd = new Group();
  crowd.name = 'pedestrians';
  const limbs = new InstancedMesh(new BoxGeometry(1, 1, 1), new MeshStandardMaterial(), 17 * 4);
  const heads = new InstancedMesh(new BoxGeometry(1, 1, 1), new MeshStandardMaterial(), 3 * 4);
  const farLimbs = new InstancedMesh(new BoxGeometry(1, 1, 1), new MeshStandardMaterial(), 2 * 4);
  const farHeads = new InstancedMesh(new BoxGeometry(1, 1, 1), new MeshStandardMaterial(), 1 * 4);
  limbs.name = 'pedestrian limbs';
  heads.name = 'pedestrian heads';
  farLimbs.name = 'distant pedestrians';
  farHeads.name = 'distant pedestrian heads';
  crowd.add(limbs, heads, farLimbs, farHeads);
  scene.add(crowd);

  const full = 1 + 17 * 4 + 3 * 4;
  limbs.count = 100;
  heads.count = 35;
  farLimbs.count = 98;
  farHeads.count = 49;
  assert.equal(countSceneObjects(scene), full);

  // Far fewer people drawn, and more of them as distant stand-ins: the world count stays put.
  limbs.count = 0;
  heads.count = 0;
  farLimbs.count = 2;
  farHeads.count = 1;
  assert.equal(countSceneObjects(scene), full);

  limbs.count = 323;
  heads.count = 73;
  farLimbs.count = 36;
  farHeads.count = 18;
  assert.equal(countSceneObjects(scene), full);
});
