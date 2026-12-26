// node --test tests/vehicles.test.mjs
//
// The shared vehicles (src/vehicles): every kind builds at every level of detail, the levels change
// with distance, the lamps answer to braking and turning, a street that drives on the right gets
// mirrored vehicles, and nothing on any of them can carry a name, a badge or a plate number.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Group, PerspectiveCamera, Box3 } from 'three';
import { CAR_KINDS, VEHICLE_DETAIL, loadCars, makeCar } from '../src/vehicles/Cars.js';
import { KINDS, SEQ, lampStyle } from '../src/vehicles/Kinds.js';
import { Traffic } from '../src/vehicles/Traffic.js';
import { RIMS, wheelFar, wheelGeo } from '../src/vehicles/geometry/Wheels.js';
import { norfolkRoutes } from '../src/cities/norfolk/Traffic.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const triangles = (g) => (g.index ? g.index.count : g.attributes.position.count) / 3;
/** The meshes of a car that are drawn at `level`, the contact shadow left out. */
function drawn(car, level) {
  car.detail.hold(level);
  const meshes = [];
  car.obj.traverse((o) => { if (o.isMesh && o.visible && o.renderOrder !== -1) meshes.push(o); });
  car.detail.hold(null);
  return meshes;
}
const colours = (g) => Array.from(g.attributes.color.array);

await loadCars();

test('the kinds callers already ask for are still there, and the default sequence is as it was', () => {
  for (const kind of ['sedan', 'suv', 'van', 'bus', 'pickup', 'workPickup', 'curbWagon', 'compact', 'fastback', 'hatch', 'suvL', 'sensorCar']) assert.ok(CAR_KINDS.includes(kind), kind);
  for (const kind of ['wagon', 'coupe', 'minivan', 'cityCar', 'boxTruck']) assert.ok(CAR_KINDS.includes(kind), `new kind ${kind}`);
  assert.deepEqual(SEQ, ['sedan', 'suv', 'compact', 'fastback', 'hatch', 'suvL', 'sedan', 'van', 'suv', 'compact', 'fastback', 'sedan', 'hatch', 'bus', 'suv', 'suvL']);
  assert.equal(makeCar(13).kind, 'bus');
  assert.equal(makeCar(13, { parked: true }).kind, 'sedan', 'a bus is never parked at the kerb');
  assert.equal(makeCar(-3).kind, SEQ[13]);
});

test('one cached body per kind, paint per colour, lamps and wheels of its own', () => {
  for (const kind of ['sedan', 'bus', 'boxTruck']) {
    const a = makeCar(0, { kind, color: '#8e1c21' }), b = makeCar(1, { kind, color: '#33475f' }), c = makeCar(2, { kind, color: '#8e1c21' });
    const paint = (car) => car.obj.getObjectByName('paint'), lamps = (car) => car.obj.getObjectByName('lamps');
    assert.equal(paint(a).geometry, paint(b).geometry);
    assert.notEqual(paint(a).material, paint(b).material);
    assert.equal(paint(a).material, paint(c).material);
    a.setBraking(true);
    assert.notEqual(lamps(a).geometry, lamps(b).geometry);
    a.setBraking(false);
    assert.equal(lamps(a).geometry, lamps(b).geometry);
    assert.equal(a.wheels.length, 4);
    for (const wheel of a.wheels) {
      assert.ok(wheel.userData.wheel && wheel.userData.radius === KINDS[kind].r);
      assert.equal(wheel.position.y, KINDS[kind].r);
    }
    assert.equal(a.wheels.filter((w) => w.position.z > 0).length, 2, 'two wheels steer');
    assert.notEqual(a.wheels[0].rotation.x, b.wheels[0].rotation.x);
  }
});

test('every kind builds at three levels of detail: sound geometry, inside its own length, width and height, and lighter each time', () => {
  const variants = [...CAR_KINDS.map((kind) => [kind, { kind }]), ['sedan at the kerb', { kind: 'sedan', parked: true, curbSedan: true }]];
  for (const [name, opts] of variants) {
    const car = makeCar(3, opts), k = KINDS[car.kind];
    assert.deepEqual([car.len, car.width, car.wheelbase], [k.L, k.W, k.wb], name);
    const counts = [];
    for (const level of [0, 1, 2]) {
      const meshes = drawn(car, level);
      const box = new Box3();
      for (const mesh of meshes) {
        for (const [key, attribute] of Object.entries(mesh.geometry.attributes)) {
          assert.ok(attribute.array.every(Number.isFinite), `${name}, level ${level}: ${mesh.name || 'mesh'}.${key} is finite`);
        }
        assert.ok(mesh.geometry.attributes.normal, `${name}, level ${level}: normals`);
        mesh.updateMatrixWorld(true);
        box.union(new Box3().setFromObject(mesh, true)); // vertex by vertex: a wheel is turned on its axle
      }
      // Mirrors and racks stand out from the body; nothing else should.
      assert.ok(box.max.z <= k.L / 2 + 0.3 && box.min.z >= -k.L / 2 - 0.3, `${name}, level ${level}: length ${box.min.z.toFixed(2)}…${box.max.z.toFixed(2)}`);
      assert.ok(box.max.x <= k.W / 2 + 0.42 && box.min.x >= -k.W / 2 - 0.42, `${name}, level ${level}: width ${box.min.x.toFixed(2)}…${box.max.x.toFixed(2)}`);
      assert.ok(box.min.y > -0.02 && box.max.y <= car.height + 0.45, `${name}, level ${level}: height ${box.min.y.toFixed(2)}…${box.max.y.toFixed(2)}`);
      assert.ok(box.max.z > k.L / 2 - 0.35 && box.min.z < -k.L / 2 + 0.35 && box.max.y > k.H - 0.2, `${name}, level ${level}: it is all there`);
      counts.push([meshes.length, meshes.reduce((sum, mesh) => sum + triangles(mesh.geometry), 0)]);
    }
    const [near, mid, far] = counts;
    assert.ok(near[0] >= 8 && mid[0] === 4 && far[0] === 1, `${name}: draws ${counts.map((c) => c[0])}`);
    assert.ok(mid[1] < near[1] * 0.6 && far[1] < mid[1] * 0.6 && far[1] < 2000, `${name}: triangles ${counts.map((c) => c[1])}`);
  }
});

test('a vehicle is drawn in less detail the further off it is, without flickering at a boundary', () => {
  const car = makeCar(0, { kind: 'sedan' });
  const scene = new Group();
  scene.add(car.obj);
  scene.updateMatrixWorld(true);
  const camera = new PerspectiveCamera(50, 16 / 9, 0.05, 450);
  const from = (distance, fov = 50) => {
    camera.fov = fov;
    camera.updateProjectionMatrix();
    camera.position.set(0, 0, distance);
    camera.updateMatrixWorld(true);
    car.obj.update(camera); // what the renderer does to anything that says it isLOD
    return car.detail.level;
  };
  const { mid, far, hysteresis } = VEHICLE_DETAIL;
  assert.ok(car.obj.isLOD && car.obj.autoUpdate, 'the renderer updates it');
  assert.equal(from(5), 0);
  assert.equal(from(mid + 1), 1);
  assert.equal(from(mid - 0.5), 1, 'just inside the boundary it stays as it is');
  assert.equal(from(mid * (1 - hysteresis) - 0.5), 0);
  assert.equal(from(far + 1), 2);
  assert.equal(from(far - 1), 2);
  assert.equal(from(far * (1 - hysteresis) - 1), 1);
  assert.equal(from(400), 2);
  assert.equal(from(5), 0);
  // A long lens brings it closer; a wide one pushes it away.
  assert.equal(from(mid + 10, 25), 0);
  assert.equal(from(mid - 6, 90), 1);
  // Only its own level is ever visible, and the contact shadow always.
  for (const [distance, level] of [[5, 0], [mid + 5, 1], [far + 5, 2]]) {
    assert.equal(from(distance), level);
    for (const [i, objects] of car.obj.levels.entries()) for (const o of objects) assert.equal(o.visible, i === level);
    assert.ok(car.obj.children.find((o) => o.renderOrder === -1).visible);
  }
  car.detail.hold(2);
  assert.equal(from(1), 2, 'held');
  car.detail.hold(null);
  assert.equal(from(1), 0);
});

test('brake lamps and turn signals change the lamps at every level, and only the lamps they should', () => {
  for (const kind of ['sedan', 'fastback', 'cityCar', 'minivan', 'van', 'pickup', 'bus', 'boxTruck']) {
    const car = makeCar(0, { kind });
    const near = car.obj.getObjectByName('lamps'), mid = car.obj.getObjectByName('lamps:mid'), hull = car.obj.getObjectByName('hull');
    const running = { near: near.geometry, mid: mid.geometry, hull: hull.geometry };
    const base = colours(near.geometry), x = near.geometry.attributes.position;
    const changed = () => { const now = colours(near.geometry); return base.flatMap((v, i) => (now[i] !== v && i % 3 === 0 ? [i / 3] : [])); };

    car.setBraking(true);
    assert.notEqual(near.geometry, running.near, kind);
    assert.notEqual(mid.geometry, running.mid, kind);
    assert.notEqual(hull.geometry, running.hull, kind);
    assert.equal(near.geometry.attributes.position, running.near.attributes.position, 'the same lamps, relit');
    const stops = changed();
    assert.ok(stops.length > 0 && stops.every((i) => x.getZ(i) < 0), `${kind}: the brake lamps are at the back`);
    assert.ok(stops.some((i) => x.getX(i) > 0.2) && stops.some((i) => x.getX(i) < -0.2), `${kind}: one each side`);
    car.setBraking(false);
    assert.deepEqual([near.geometry, mid.geometry, hull.geometry], [running.near, running.mid, running.hull]);

    for (const side of [1, -1]) {
      car.setIndicator(side, true);
      const lit = changed();
      assert.ok(lit.length > 0 && lit.every((i) => Math.sign(x.getX(i)) === side), `${kind}: only the ${side > 0 ? '+x' : '−x'} flashers`);
      assert.ok(lit.some((i) => x.getZ(i) > 0) && lit.some((i) => x.getZ(i) < 0), `${kind}: front and rear`);
      assert.notEqual(mid.geometry, running.mid);
      car.setIndicator(side, false); // the dark half of the flash
      assert.equal(near.geometry, running.near);
    }
    car.setIndicator(1, true);
    car.setBraking(true);
    assert.ok(changed().length > stops.length, 'both at once');
    car.setIndicator(0);
    car.setBraking(false);
    assert.equal(near.geometry, running.near);
  }
});

test('a street that drives on the right gets the mirror image: doors to the kerb, signals on the right side', () => {
  const left = makeCar(0, { kind: 'bus' }), right = makeCar(0, { kind: 'bus', kerb: 'right' });
  assert.equal(left.obj.scale.x, 1);
  assert.equal(right.obj.scale.x, -1);
  assert.equal(left.obj.getObjectByName('paint').geometry, right.obj.getObjectByName('paint').geometry, 'the same model');
  // Turning towards world +x (as it stands, unturned): the lamps that light are on that side of the world.
  for (const car of [left, right]) {
    const lamps = car.obj.getObjectByName('lamps'), base = colours(lamps.geometry);
    car.setIndicator(1, true);
    const now = colours(lamps.geometry), x = lamps.geometry.attributes.position;
    const lit = base.flatMap((v, i) => (now[i] !== v && i % 3 === 0 ? [x.getX(i / 3) * car.obj.scale.x] : []));
    assert.ok(lit.length > 0 && lit.every((worldX) => worldX > 0));
    car.setIndicator(0);
  }
});

test('traffic passes a route’s side of the road to its vehicles, and steers a mirrored one the right way', () => {
  // A square block, driven anticlockwise as seen from above (+x to the right, +z down the page).
  const corner = (kerb) => ({ points: [[0, 0], [0, 60], [60, 60], [60, 0]], closed: true, kerb, fleet: [{ at: 44, kind: 'sedan' }] });
  const made = [];
  const traffic = new Traffic(new Group(), [corner('right'), corner(undefined)], {
    makeVehicle: (i, model) => { made.push(model); return makeCar(i, model); },
  });
  assert.equal(made[0].kerb, 'right');
  assert.ok(!('kerb' in made[1]), 'a route that says nothing is as it always was');
  const [a, b] = traffic.vehicles;
  assert.deepEqual([a.obj.scale.x, b.obj.scale.x], [-1, 1]);
  let seen = 0, signalled = 0;
  for (let i = 0; i < 400; i++) {
    traffic.update(0.05);
    const steer = (car) => car.wheels.find((w) => w.position.z > 0).rotation.y;
    if (Math.abs(steer(b)) > 0.05) {
      seen++;
      assert.ok(Math.abs(steer(a) + steer(b)) < 1e-9, 'equal and opposite in their own frames: the same way on the road');
    }
    if (a.signal) signalled++;
    assert.equal(a.signal, b.signal);
    for (const car of [a, b]) for (const wheel of car.wheels) if (wheel.position.z < 0) assert.equal(wheel.rotation.y, 0, 'rear wheels don’t steer');
  }
  assert.ok(seen > 5, 'they went round a corner');
  assert.ok(signalled > 20 && signalled < 380, `signalled for the corner and not along the straight (${signalled} of 400 steps)`);
  // Positions and headings are the lane’s, whichever way the model is handed.
  assert.ok(Math.abs(a.obj.position.x - b.obj.position.x) < 1e-9 && Math.abs(a.obj.rotation.y - b.obj.rotation.y) < 1e-9);
  traffic.dispose();
});

test('a turn signal flashes before a corner and stops after it; `indicators: false` leaves them dark', () => {
  const route = { points: [[0, 0], [0, 80], [80, 80], [80, 0]], closed: true, fleet: [{ at: 30, kind: 'compact' }] };
  const traffic = new Traffic(new Group(), [route]), dark = new Traffic(new Group(), [route], { indicators: false });
  const [car] = traffic.vehicles, lamps = car.obj.getObjectByName('lamps'), running = lamps.geometry;
  let lit = 0, wasLit = false, first = null, last = null;
  // The first corner is 80 m along. Stop before the approach to the second.
  for (let i = 0; i < 400 && car.s < 125; i++) {
    traffic.update(0.05);
    dark.update(0.05);
    const on = lamps.geometry !== running && !(car.speed < 0.45);
    if (car.signal) { first ??= car.s; last = car.s; }
    if (on && !wasLit) lit++;
    wasLit = on;
    assert.ok(car.signal >= 0, 'never the other way');
    assert.equal(dark.vehicles[0].signal, 0);
  }
  assert.ok(first > 50 && first < 80, `it begins on the approach (at ${first?.toFixed(1)} of 80)`);
  assert.ok(last > 80 && last < 100, `and ends once round (at ${last?.toFixed(1)})`);
  assert.ok(lit >= 2, `it flashes (${lit} times)`);
  assert.equal(car.signal, 0);
  assert.equal(lamps.geometry, running);
  assert.equal(dark.vehicles[0].obj.getObjectByName('lamps').geometry.attributes.color, running.attributes.color);
});

test('Norfolk: Saint Pauls drives on the right, with more than one body style, and its sweep is not a turn to signal for', () => {
  const traffic = new Traffic(new Group(), norfolkRoutes);
  assert.ok(norfolkRoutes.every((route) => route.kerb === 'right'));
  assert.ok(traffic.vehicles.every((car) => car.obj.scale.x === -1));
  assert.ok(new Set(traffic.vehicles.map((car) => car.kind)).size >= 8);
  for (let i = 0; i < 1200; i++) {
    traffic.update(0.1, { signals: { saintPauls: 'g' } });
    for (const car of traffic.vehicles) assert.equal(car.signal, 0);
  }
});

test('wheels: every rim style is a sound wheel of the size asked for, single or dual, and its far version is far lighter', () => {
  for (const style of [...Object.keys(RIMS), 'cap', 'truck', 'steel', 'nine']) {
    for (const dual of style === 'truck' ? [false, true] : [false]) {
      const wheel = wheelGeo(0.34, 0.23, style, { dual }), plain = wheelFar(0.34, 0.23, style, { dual });
      for (const g of [wheel, plain]) {
        assert.ok(g.attributes.position.array.every(Number.isFinite) && g.attributes.color, style);
        g.computeBoundingBox();
        const { min, max } = g.boundingBox;
        assert.ok(Math.abs(max.y - 0.34) < 0.012 && Math.abs(min.y + 0.34) < 0.012 && Math.abs(max.z - 0.34) < 0.012, `${style}: radius ${max.y.toFixed(3)}`);
        // (A truck's steering hub stands out past its tyre; a dual's second tyre is inboard of the first.)
        const proud = style === 'truck' && !dual ? 0.11 : 0.03;
        assert.ok(max.x < 0.23 / 2 + proud && min.x > -(dual ? 0.23 * 1.5 + 0.08 : 0.23 / 2 + 0.03), `${style}: width ${min.x.toFixed(3)}…${max.x.toFixed(3)}`);
      }
      assert.ok(triangles(wheel) < 7500 && triangles(plain) < triangles(wheel) / 5, `${style}: ${triangles(wheel)} and ${triangles(plain)} triangles`);
    }
  }
});

test('every kind has a lamp style and a rim, front and rear', () => {
  for (const kind of CAR_KINDS) {
    const k = KINDS[kind];
    if (k.bus || k.box) continue; // (their lamps are their own)
    const { face, tail } = lampStyle(k);
    assert.ok(['twin', 'blade', 'tall', 'stack', 'round'].includes(face), `${kind}: ${face}`);
    assert.ok(['wedge', 'bar', 'upright', 'column', 'round'].includes(tail), `${kind}: ${tail}`);
  }
});

test('nothing on a vehicle can be read: no textures on any body, lamp, plate or display, and no names in the source', () => {
  for (const kind of CAR_KINDS) {
    const car = makeCar(1, { kind });
    car.obj.traverse((o) => {
      if (!o.isMesh || o.renderOrder === -1) return; // (the contact shadow is a soft blot)
      for (const key of ['map', 'emissiveMap', 'alphaMap', 'bumpMap', 'normalMap']) assert.equal(o.material[key] ?? null, null, `${kind}: ${o.name || 'mesh'} has a ${key}`);
    });
  }
  const names = /\b(toyota|honda|ford|chevrolet|chevy|tesla|bmw|mercedes|benz|audi|volkswagen|nissan|hyundai|kia|subaru|mazda|jeep|dodge|jaguar|waymo|i-?pace|isuzu|gillig|fiat|volvo|porsche|lexus|cadillac|gmc|chrysler|buick|acura|infiniti|rivian|prius|civic|corolla|camry|silverado|sprinter|uber|lyft|zoox)\b/i;
  const walk = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(dir, e.name)) : e.name.endsWith('.js') ? [path.join(dir, e.name)] : []));
  for (const file of walk(path.join(ROOT, 'src/vehicles'))) {
    const hit = readFileSync(file, 'utf8').match(names);
    assert.equal(hit, null, `${path.relative(ROOT, file)} names “${hit?.[0]}”`);
    assert.ok(!/CanvasTexture|fillText|TextGeometry|FontLoader/.test(readFileSync(file, 'utf8')) || /VehicleShadow\.js$/.test(file), `${path.relative(ROOT, file)} draws text or a canvas`);
  }
});
