// node --test tests/vehicles.test.mjs
//
// The shared vehicles (src/vehicles): every kind builds at every level of detail, the levels change
// with distance, the lamps answer to braking and turning, a street that drives on the right gets
// mirrored vehicles, and nothing on any of them can carry a name, a badge or a plate number. Then
// what is seen close to: a cabin under the glass, doors and a filler flap cut where the body has
// room for them, somebody at the wheel of whatever is being driven, and all of it for fewer
// triangles than the close-up level cost before it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Box3, Color, Group, PerspectiveCamera, Raycaster, Vector3 } from 'three';
import { CAR_KINDS, VEHICLE_DETAIL, loadCars, makeCar } from '../src/vehicles/Cars.js';
import { KINDS, SEQ, axles, doorLines, fuelDoor, lampStyle } from '../src/vehicles/Kinds.js';
import { mats, vehiclePaint } from '../src/vehicles/Finishes.js';
import { Traffic } from '../src/vehicles/Traffic.js';
import { RIMS, brakeRoom, wheelFar, wheelGeo } from '../src/vehicles/geometry/Wheels.js';
import { WELL, cabinTones, helm, seatRows } from '../src/vehicles/geometry/Cabin.js';
import { FIGURES } from '../src/vehicles/geometry/Occupant.js';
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

// ------------------------------------------------------------------ close to

// What each kind cost in triangles, near | middle | far, when its close-up detail first went in
// (261888f), the contact shadow counted. Nothing since may cost more.
const BEFORE = {
  sedan: [24990, 4952, 1424], compact: [24354, 4884, 1402], fastback: [24456, 5024, 1454], hatch: [24397, 5046, 1418],
  suv: [25828, 5412, 1432], curbWagon: [40937, 10744, 1348], suvL: [26750, 5442, 1434], pickup: [27742, 6162, 1492],
  sensorCar: [37298, 6366, 1360], van: [16383, 5566, 1248], bus: [20776, 6252, 1752], workPickup: [30138, 8926, 1484],
  wagon: [27292, 5154, 1424], coupe: [25059, 5092, 1476], minivan: [25276, 5056, 1422], cityCar: [20223, 5202, 1666],
  boxTruck: [18722, 4242, 1268], 'sedan at the kerb': [41704, 4952, 1424],
};
/** The corners a mesh has in `color`, as points. */
function tinted(mesh, color) {
  const want = new Color(color), position = mesh.geometry.attributes.position, c = mesh.geometry.attributes.color;
  const points = [];
  for (let i = 0; i < position.count; i++) {
    if (Math.abs(c.getX(i) - want.r) < 1e-4 && Math.abs(c.getY(i) - want.g) < 1e-4 && Math.abs(c.getZ(i) - want.b) < 1e-4) points.push(new Vector3().fromBufferAttribute(position, i));
  }
  return points;
}
const lofted = CAR_KINDS.filter((kind) => !KINDS[kind].bus && !KINDS[kind].box && !KINDS[kind].van && kind !== 'curbWagon');

test('the close-up level costs less than it did before it had a cabin, and the middle and far levels no more', () => {
  assert.ok(Object.keys(BEFORE).length === CAR_KINDS.length + 1);
  for (const [name, before] of Object.entries(BEFORE)) {
    const car = makeCar(3, name in KINDS ? { kind: name } : { kind: 'sedan', parked: true, curbSedan: true });
    const now = [0, 1, 2].map((level) => drawn(car, level).reduce((sum, mesh) => sum + triangles(mesh.geometry), 0));
    for (const level of [0, 1, 2]) assert.ok(now[level] <= before[level], `${name}, level ${level}: ${now[level]} triangles, was ${before[level]}`);
    // (The two fitted to photographs keep their own wheels, and two carry a load on the roof.)
    if (!['curbWagon', 'sedan at the kerb'].includes(name)) assert.ok(now[0] <= before[0] * 0.85, `${name}: ${now[0]} triangles close to, was ${before[0]}`);
  }
  assert.ok(VEHICLE_DETAIL.mid <= 26 && VEHICLE_DETAIL.far <= 80, 'and neither level reaches further than it did');
});

test('a close-up wheel on a shared rim is under 2,200 triangles, and only an open one leaves room for a caliper', () => {
  for (const style of RIMS) {
    if (style === 'steel' || style === 'nine') continue; // (fitted to photographs)
    const count = triangles(wheelGeo(0.34, 0.23, style));
    assert.ok(count < 2200, `${style}: ${count}`);
    const room = brakeRoom(0.23, style);
    assert.equal(room !== null, !['cap', 'truck'].includes(style), style);
    if (room) assert.ok(room.disc > 0 && room.room > 0.02 && room.disc + room.room < 0.23 / 2, `${style}: ${JSON.stringify(room)}`);
  }
  assert.ok(triangles(wheelGeo(0.34, 0.23, 'truck', { dual: true })) < 2400);
});

test('a caliper is the car’s and not the wheel’s: it is in the trim, close to only, one at each wheel', () => {
  const k = KINDS.coupe, car = makeCar(0, { kind: 'coupe' });
  const grips = tinted(car.obj.getObjectByName('trim'), k.caliper);
  const [zf, zr] = axles(k);
  const corner = (p) => `${Math.sign(p.x)}:${p.z > 0 ? 'front' : 'rear'}`;
  const each = Map.groupBy(grips, corner);
  assert.equal(each.size, 4, 'one at each wheel');
  assert.ok([...each.values()].every((points) => points.length === grips.length / 4 && points.length >= 8), 'the same box at each');
  for (const p of grips) {
    assert.ok(Math.min(Math.abs(p.z - zf), Math.abs(p.z - zr)) < k.r * 0.75 && Math.abs(p.y - k.r) < k.r * 0.4, 'inside the rim');
    assert.ok(Math.abs(p.x) < k.W / 2 - 0.02 && Math.abs(p.x) > k.W / 2 - k.tw, 'behind the spokes');
  }
  assert.equal(tinted(car.obj.getObjectByName('trim:mid'), k.caliper).length, 0);
  for (const wheel of car.wheels) assert.equal(tinted(wheel, k.caliper).length, 0);
});

test('through the glass there is a cabin: a lined floor below the sills, seats in rows, and nothing through the roof', () => {
  const down = new Vector3(0, -1, 0), ray = new Raycaster();
  for (const kind of lofted) {
    const k = KINDS[kind], car = makeCar(2, { kind }), tone = cabinTones(k);
    const cowl = k.L / 2 - k.cowl, deck = k.L / 2 - k.deckZ, rows = seatRows(k, cowl, deck);
    assert.equal(rows.length, k.workRack ? 1 : k.rows === 3 ? 3 : 2, kind);
    assert.ok(rows.every((z, i) => z < cowl - 0.7 && z > deck + 0.3 && (!i || rows[i - 1] - z > 0.7)), `${kind}: rows at ${rows.map((z) => z.toFixed(2))} between ${deck.toFixed(2)} and ${cowl.toFixed(2)}`);
    car.obj.updateMatrixWorld(true);
    const paint = car.obj.getObjectByName('paint'), glass = car.obj.getObjectByName('glass'), trim = car.obj.getObjectByName('trim');
    const inside = (p) => Math.abs(p.x) < k.W * 0.3 && p.z > rows.at(-1) + 0.1 && p.z < cowl - 0.45;

    // The floor of the well is lining, and what used to be a painted deck at sill height is gone.
    const lining = tinted(trim, tone.lining).filter(inside);
    assert.ok(lining.some((p) => Math.abs(p.y - (k.belt - WELL)) < 0.06), `${kind}: a floor ${WELL} m below the sills`);
    const position = paint.geometry.attributes.position;
    for (let i = 0; i < position.count; i++) {
      const p = new Vector3().fromBufferAttribute(position, i);
      assert.ok(!(inside(p) && Math.abs(p.x) < k.W * 0.2 && p.y > k.belt - 0.12 && p.y < k.belt + 0.05), `${kind}: paint under the glass at ${p.toArray().map((v) => v.toFixed(2))}`);
    }
    // Across the street the well is closed over, in the same lining.
    const lid = tinted(car.obj.getObjectByName('trim:mid'), tone.lining).filter(inside);
    assert.ok(lid.length > 0 && lid.every((p) => p.y > k.belt - 0.12), `${kind}: the middle level has no well`);

    // Seats: on each row, and under whatever is over them (the highest roof or glass at that spot).
    const cloth = [...tinted(trim, tone.seat), ...tinted(trim, tone.base)].filter((p) => p.z > deck && p.z < cowl && p.y > k.belt - WELL - 0.01 && Math.abs(p.x) < k.W / 2);
    for (const z of rows) assert.ok(cloth.some((p) => Math.abs(p.z - z) < 0.2 && p.y > k.belt + 0.05), `${kind}: a seat back at ${z.toFixed(2)}`);
    const seen = new Set();
    for (const p of cloth) {
      if (p.y < k.belt + 0.12) continue;
      const key = `${Math.round(p.x * 20)}:${Math.round(p.z * 20)}`; // one of each 5 cm is enough
      if (seen.has(key)) continue;
      seen.add(key);
      ray.set(new Vector3(p.x, k.H + 1, p.z), down);
      const [over] = ray.intersectObjects([paint, glass], false);
      assert.ok(over && over.point.y >= p.y + 0.01, `${kind}: upholstery at ${p.toArray().map((v) => v.toFixed(2))} is ${over ? 'through the ' + over.object.name + ' at ' + over.point.y.toFixed(3) : 'under nothing'}`);
    }
    assert.ok(seen.size > 20, `${kind}: ${seen.size} places looked at`);
  }
});

test('doors and the filler flap are cut where the body has room for them', () => {
  for (const kind of CAR_KINDS) {
    const k = KINDS[kind], doors = doorLines(k), flap = fuelDoor(k);
    if (k.bus || k.box) { assert.equal(doors, null); assert.equal(flap, null); continue; }
    const [zf, zr] = axles(k);
    assert.ok(Object.values(doors).every((v) => v === null || Number.isFinite(v)), kind);
    assert.ok(doors.front > doors.pillar && doors.pillar >= doors.rear && doors.front < k.L / 2 - k.cowl, `${kind}: ${JSON.stringify(doors)}`);
    // (A van's cab door is over its wheel.)
    assert.ok(k.van || (doors.front < zf - k.r + 0.05 && doors.rear > zr + k.r), `${kind}: its doors are between its wheels`);
    if (doors.quarter != null) assert.ok(doors.quarter < doors.pillar - 0.4 && doors.quarter > k.L / 2 - k.deckZ + 0.3, `${kind}: a quarter light at ${doors.quarter.toFixed(2)}`);
    if (kind === 'curbWagon') { assert.equal(flap, null); continue; }
    // The flap: on the bodywork behind the last door, clear of the wheel opening, the sills and the tail.
    const [z, y] = flap, w = k.van || k.pickup ? 0.085 : 0.075, h = k.van || k.pickup ? 0.075 : 0.062;
    const last = Math.min(doors.rear - doors.sweep, doors.pillar);
    assert.ok(z + w < last - 0.03, `${kind}: the flap at ${z.toFixed(2)} is behind the door at ${last.toFixed(2)}`);
    assert.ok(z - w > -k.L / 2 + 0.12 && y + h < (k.van ? k.H : k.belt) - 0.03 && y - h > k.clr + 0.15, `${kind}: the flap at ${z.toFixed(2)}, ${y.toFixed(2)} is on the panel`);
    const arch = k.r + 0.056;
    for (const cz of [z - w, z + w]) for (const cy of [y - h, y + h]) assert.ok(Math.hypot(cz - zr, cy - k.r) > arch + 0.02, `${kind}: the flap is clear of the wheel opening`);
  }
});

test('the paint’s shut lines are given finite numbers for every kind, and dark trim is matt', () => {
  for (const kind of CAR_KINDS) {
    const paint = vehiclePaint('#8e1c21', null, KINDS[kind]);
    const shader = { uniforms: {}, vertexShader: '#include <begin_vertex>', fragmentShader: '#include <opaque_fragment> #include <normal_fragment_maps> #include <clearcoat_normal_fragment_maps>' };
    paint.onBeforeCompile(shader, null);
    for (const [name, uniform] of Object.entries(shader.uniforms)) {
      const values = uniform.value?.toArray ? uniform.value.toArray() : [uniform.value];
      assert.ok(values.every(Number.isFinite), `${kind}: ${name} = ${values}`);
    }
    if (KINDS[kind].bus || KINDS[kind].box) continue;
    assert.equal('fuelFlap' in shader.uniforms, true, kind);
    assert.equal(shader.uniforms.fuelFlap.value.z > 0, kind !== 'curbWagon', `${kind}: a flap`);
    assert.ok(shader.fragmentShader.includes('fuelFlap'), kind);
  }
  const shader = { uniforms: {}, vertexShader: '', fragmentShader: '#include <roughnessmap_fragment>\n#include <metalnessmap_fragment>' };
  mats.trim.onBeforeCompile(shader, null);
  assert.match(shader.fragmentShader, /roughnessFactor = mix\(0\.9\d*, roughnessFactor, bright\)/);
  assert.equal(mats.trim.customProgramCacheKey(), 'vehicle-trim');
  // The lining, the seats and the wheel wells are all on the dark side of that; chrome is not.
  for (const tone of [cabinTones(KINDS.sedan), cabinTones(KINDS.minivan)]) {
    const lining = new Color(tone.lining);
    assert.ok(Math.max(lining.r, lining.g, lining.b) < 0.1);
  }
  const chrome = new Color('#b8bcc0');
  assert.ok(Math.max(chrome.r, chrome.g, chrome.b) > 0.3);
});

// ------------------------------------------------------------------ whoever is driving

/** The corners of a driven vehicle's figure: what its trim draws that the same trim with nobody in it does not. */
function figureOf(kind, level = 0, driver = 0) {
  const name = level ? 'trim:mid' : 'trim';
  const driven = makeCar(0, { kind, driver }).obj.getObjectByName(name).geometry;
  const empty = makeCar(0, { kind, driver: false }).obj.getObjectByName(name).geometry;
  const position = driven.attributes.position, color = driven.attributes.color;
  const corners = [];
  for (let i = empty.index.count; i < driven.index.count; i++) {
    const at = driven.index.getX(i);
    corners.push({ p: new Vector3().fromBufferAttribute(position, at), c: new Color().fromBufferAttribute(color, at) });
  }
  return { driven, empty, corners };
}
const driven = CAR_KINDS.filter((kind) => !KINDS[kind].bus && !KINDS[kind].autonomous);

test('whatever is in traffic has a driver; a parked vehicle, a driverless one and a bus behind its dark glass have none', () => {
  for (const kind of CAR_KINDS) {
    const k = KINDS[kind], moving = makeCar(5, { kind }), nobody = makeCar(5, { kind, driver: false });
    assert.equal(moving.driver !== null, driven.includes(kind), kind);
    assert.equal(nobody.driver, null, kind);
    if (!k.bus) assert.equal(makeCar(5, { kind, parked: true }).driver, null, `${kind}, parked`);
    if (moving.driver === null) continue;
    assert.equal(moving.driver, 5 % FIGURES.length, `${kind}: which figure goes by the vehicle's number`);
    for (const level of [0, 1]) {
      // The same draws either way: the figure is part of the trim, and the two share one set of buffers.
      assert.equal(drawn(moving, level).length, drawn(nobody, level).length, `${kind}, level ${level}: draws`);
      const { driven: withOne, empty, corners } = figureOf(kind, level, moving.driver);
      assert.notEqual(withOne, empty);
      for (const name of ['position', 'normal', 'color']) assert.equal(withOne.attributes[name], empty.attributes[name], `${kind}, level ${level}: one ${name} buffer`);
      const cost = corners.length / 3;
      assert.ok(level ? cost >= 4 && cost <= 30 : cost >= 30 && cost <= 200, `${kind}, level ${level}: ${cost} triangles of driver`);
      assert.ok(corners.every(({ p }) => p.toArray().every(Number.isFinite)));
    }
  }
  // A few figures between them, and the same one every time it is asked for.
  const sedans = [0, 1, 2, 3, -1].map((i) => makeCar(i, { kind: 'sedan' }));
  assert.deepEqual(sedans.map((car) => car.driver), [0, 1, 2, 3, FIGURES.length - 1]);
  assert.equal(new Set(sedans.slice(0, 4).map((car) => car.obj.getObjectByName('trim').geometry)).size, 4);
  assert.equal(makeCar(9, { kind: 'sedan', driver: 2 }).obj.getObjectByName('trim').geometry, sedans[2].obj.getObjectByName('trim').geometry);
  assert.equal(makeCar(9, { kind: 'sedan', parked: true }).obj.getObjectByName('trim').geometry, makeCar(4, { kind: 'sedan', driver: false }).obj.getObjectByName('trim').geometry);
  // Their looks differ, and not one of them is the colour of a seat (so the two can be told apart here).
  assert.ok(FIGURES.length >= 3 && new Set(FIGURES.map((look) => look.top)).size === FIGURES.length);
  const seats = [KINDS.sedan, KINDS.minivan].flatMap((k) => Object.values(cabinTones(k)));
  for (const look of FIGURES) for (const tone of [look.top, look.hair, look.skin]) assert.ok(!seats.includes(tone));
});

test('a driver is inside the vehicle: under its roof, within its glass, on its own side, hands at the wheel', () => {
  const ray = new Raycaster();
  for (const kind of driven) {
    const k = KINDS[kind], car = makeCar(0, { kind, driver: 1 });
    car.obj.updateMatrixWorld(true);
    const paint = car.obj.getObjectByName('paint'), glass = car.obj.getObjectByName('glass');
    // (The window seals are trim: the same car's, with nobody in it.)
    const seals = makeCar(0, { kind, driver: false }).obj.getObjectByName('trim');
    seals.updateMatrixWorld(true);
    const { corners } = figureOf(kind, 0, 1);
    const skin = new Color(FIGURES[1].skin);
    assert.ok(corners.some(({ p }) => p.y > k.belt + 0.25), `${kind}: a head above the sills`);
    if (k.box) {
      // (Its cab is solid: the figure is drawn flat on it, under the panes, in profile on each
      // door's and from the front on the screen's, where it is on the driver's side.)
      const back = k.L / 2 - k.cabL;
      assert.ok(corners.every(({ p }) => p.z > back && p.z < k.L / 2 + 0.03 && p.y > k.belt && p.y < k.cabH && Math.abs(p.x) < k.cabW / 2 + 0.012), kind);
      const onScreen = corners.filter(({ p }) => Math.abs(p.x) < k.cabW / 2 - 0.05);
      assert.ok(onScreen.length > 0 && onScreen.every(({ p }) => p.x < -0.2), kind);
      continue;
    }
    assert.ok(corners.every(({ p }) => p.x < 0.02), `${kind}: the driver sits on the model's −x side (a street that drives on the right mirrors it)`);
    const seen = new Set();
    for (const { p } of corners) {
      const key = p.toArray().map((v) => Math.round(v * 50)).join(':');
      if (seen.has(key)) continue;
      seen.add(key);
      ray.set(new Vector3(p.x, k.H + 1, p.z), new Vector3(0, -1, 0));
      const [over] = ray.intersectObjects([paint, glass], false);
      assert.ok(over && over.point.y >= p.y + 0.01, `${kind}: the driver at ${p.toArray().map((v) => v.toFixed(2))} is ${over ? 'through the ' + over.object.name + ' at ' + over.point.y.toFixed(3) : 'under nothing'}`);
      ray.set(new Vector3(-k.W, p.y, p.z), new Vector3(1, 0, 0));
      const [beside] = ray.intersectObjects([paint, glass, seals], false);
      assert.ok(beside && beside.point.x <= p.x - 0.01, `${kind}: the driver at ${p.toArray().map((v) => v.toFixed(2))} is through the door`);
    }
    // Both hands are on the rim, and nothing of the figure is past it.
    const gw = k.W * (k.van ? 0.95 : 0.9), { wheel } = helm(gw, k.belt, k.L / 2 - k.cowl);
    const hands = corners.filter(({ p, c }) => Math.abs(c.r - skin.r) < 1e-4 && Math.abs(c.g - skin.g) < 1e-4 && p.z > wheel[2] - 0.12);
    assert.ok(hands.some(({ p }) => p.x < wheel[0] - 0.08) && hands.some(({ p }) => p.x > wheel[0] + 0.08), `${kind}: a hand each side of the wheel`);
    assert.ok(hands.every(({ p }) => Math.hypot(p.x - wheel[0], p.y - wheel[1], p.z - wheel[2]) < 0.24), `${kind}: on its rim`);
    assert.ok(corners.every(({ p }) => p.z < wheel[2] + 0.14), `${kind}: nothing reaches past the wheel`);
  }
});

test('a coat, a hand and a head are matt: the trim’s material takes only pale greys for metal', () => {
  // (As Finishes.js has it for the trim, on the colours as the material is given them.)
  const step = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const metal = (hex) => { const c = new Color(hex), most = Math.max(c.r, c.g, c.b), least = Math.min(c.r, c.g, c.b); return step(0.1, 0.3, most) * (1 - step(0.08, 0.16, most - least)); };
  const shader = { uniforms: {}, vertexShader: '', fragmentShader: '#include <metalnessmap_fragment>' };
  mats.trim.onBeforeCompile(shader, null);
  assert.match(shader.fragmentShader, /smoothstep\(0\.1, 0\.3, most\) \* \(1\.0 - smoothstep\(0\.08, 0\.16, most - least\)\)/);
  for (const look of FIGURES) {
    assert.ok(metal(look.top) < 0.2, `a coat in ${look.top}: ${metal(look.top).toFixed(2)}`);
    assert.ok(metal(look.skin) < 0.05, `a hand in ${look.skin}: ${metal(look.skin).toFixed(2)}`);
  }
  assert.ok(metal('#b8bcc0') > 0.95 && metal('#b9bcbd') > 0.95, 'chrome and steel are still metal');
  assert.ok(metal('#17191b') === 0 && metal('#8f1d1a') < 0.05, 'lining and a painted caliper are not');
  // A parked car's unlit lamps keep their gloss: they have a material of their own.
  const parked = makeCar(0, { kind: 'sedan', parked: true });
  assert.equal(parked.obj.getObjectByName('lamps').material, mats.lensOff);
  assert.notEqual(mats.lensOff, mats.trim);
  assert.equal(mats.lensOff.onBeforeCompile.toString(), new mats.lensOff.constructor().onBeforeCompile.toString(), 'and no shading of its own');
});
