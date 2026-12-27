// node --test tests/vehicles.test.mjs
//
// The shared vehicles (src/vehicles): every kind builds at every level of detail, the levels change
// with distance, the lamps answer to braking and turning, a street that drives on the right gets
// mirrored vehicles, and nothing on any of them can carry a name, a badge or a plate number. Then
// what is seen close to: a cabin under the glass, doors and a filler flap cut where the body has
// room for them, a bonnet and a boot lid cut in the paint of the panels they are and nowhere
// else, somebody at the wheel of whatever is being driven, a body that moves on its
// springs over wheels that stay on the road, and all of it for fewer triangles than the close-up
// level cost before it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Box3, Color, Group, PerspectiveCamera, Raycaster, Vector3 } from 'three';
import { CAR_KINDS, VEHICLE_DETAIL, loadCars, makeCar } from '../src/vehicles/Cars.js';
import { ARCH_ROOM, KINDS, ROUNDING, SEQ, axles, doorLines, fuelDoor, lampStyle, lidLines, tailPlate } from '../src/vehicles/Kinds.js';
import { mats, vehiclePaint } from '../src/vehicles/Finishes.js';
import { Traffic } from '../src/vehicles/Traffic.js';
import { OVERSHOOT, Ride, rideOf } from '../src/vehicles/Ride.js';
import { RIMS, brakeRoom, wheelFar, wheelGeo } from '../src/vehicles/geometry/Wheels.js';
import { WELL, cabinTones, helm, seatRows } from '../src/vehicles/geometry/Cabin.js';
import { FIGURES } from '../src/vehicles/geometry/Occupant.js';
import { LINING } from '../src/vehicles/geometry/Arches.js';
import { deform, passengerBody } from '../src/vehicles/geometry/Shell.js';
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
    // A bonnet's lines wherever the body is the lofted one, and a boot lid's on a saloon.
    const lids = lidLines(KINDS[kind]);
    assert.equal(shader.uniforms.lidNose.value.x > 0, lids !== null, `${kind}: a bonnet`);
    assert.equal(shader.uniforms.lidTail.value.x > 0, Boolean(lids?.tail), `${kind}: a boot lid`);
    assert.deepEqual(shader.uniforms.panelRounding.value.toArray(), [ROUNDING.tuck, ROUNDING.sweep]);
    assert.deepEqual(shader.uniforms.panelEnds.value.toArray(), [KINDS[kind].L / 2 - ROUNDING.reach, ROUNDING.reach, KINDS[kind].W / 2]);
    // (What the tests below work out for themselves, the shader works out the same way.)
    assert.ok(shader.fragmentShader.includes('for (int i = 0; i < 5; i++)') && shader.fragmentShader.includes('lid.y - lidNose.y) + 0.06') && shader.fragmentShader.includes('lidTail.y - panelPosition.y) + 0.045'), kind);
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

// ------------------------------------------------------------------ the bonnet and the boot lid

const unit = (v) => Math.min(1, Math.max(0, v));
/** How near an end of the body a station is: 0 where its sides are still straight, 1 at the very end. */
const nearEnd = (k, z) => unit((Math.abs(z) - (k.L / 2 - ROUNDING.reach)) / ROUNDING.reach);
/** Where a place on the body as it is laid out goes when its ends are rounded off, as the paint takes it to. */
function rounded(k, x0, z0) {
  const e = nearEnd(k, z0);
  return [x0 * (1 - ROUNDING.tuck * e * e), z0 - Math.sign(z0) * ROUNDING.sweep * e * e * (x0 / (k.W / 2)) ** 2];
}
/** And back: the sums the paint's shader does (`unrounded`, in Finishes.js), turn for turn. */
function unrounded(k, x, zAt) {
  let z = zAt, e = 0;
  for (let i = 0; i < 5; i++) {
    e = nearEnd(k, z);
    const side = x / ((1 - ROUNDING.tuck * e * e) * (k.W / 2));
    z = zAt + Math.sign(zAt) * ROUNDING.sweep * e * e * side * side;
  }
  e = nearEnd(k, z);
  return [x / (1 - ROUNDING.tuck * e * e), z];
}
/**
 * How far a place on the paint is from the bonnet's shut line and from the boot lid's, as the
 * shader has it: Infinity where it draws none of that line at all.
 */
function lidEdges(k, { bonnet, tail }, p) {
  const [x0, z0] = unrounded(k, p.x, p.z);
  const box = (qx, qy, r) => Math.hypot(Math.max(qx + r, 0), Math.max(qy + r, 0)) + Math.min(Math.max(qx + r, qy + r), 0) - r;
  return {
    z0,
    bonnet: z0 >= bonnet.cowl && p.y >= bonnet.floor ? Math.abs(box(Math.abs(x0) - bonnet.half, z0 - bonnet.lead, 0.06)) : Infinity,
    tail: tail && z0 <= tail.reach && p.y <= tail.high ? Math.abs(box(Math.abs(x0) - tail.half, tail.low - p.y, 0.045)) : Infinity,
  };
}
const span = (from, to, n) => Array.from({ length: n }, (_, i) => from + (to - from) * i / (n - 1));

test('a bonnet is cut in every lofted body and a boot lid in a saloon’s, with room round each', () => {
  for (const kind of CAR_KINDS) {
    const k = KINDS[kind], lids = lidLines(k);
    // (A bus, a truck and a van have their own models, and the curb wagon is as its photograph has it.)
    if (k.bus || k.box || k.van || kind === 'curbWagon') { assert.equal(lids, null, kind); continue; }
    const half = k.L / 2, { bonnet, tail } = lids;
    assert.ok([...Object.values(bonnet), ...Object.values(tail ?? {})].every(Number.isFinite), kind);
    // The bonnet: between the wings (the skin rolls over into them from 0.9 of the way out),
    // from the foot of the screen to just behind the nose, and long enough to be one.
    assert.ok(bonnet.half < k.W / 2 * 0.86 && bonnet.half > k.W / 2 * 0.7, `${kind}: ${bonnet.half.toFixed(2)} wide a side`);
    assert.equal(bonnet.cowl, half - k.cowl);
    assert.ok(bonnet.lead < half - 0.08 && bonnet.lead > half - 0.25 && bonnet.lead - bonnet.cowl > 0.6, `${kind}: a bonnet ${(bonnet.lead - bonnet.cowl).toFixed(2)} long`);
    assert.ok(bonnet.floor < k.nose - 0.1, kind);
    // A hatch's tailgate and a pickup's are in their models already: no second line round them.
    assert.equal(tail === null, Boolean(k.hatch || k.pickup), `${kind}: ${tail ? 'a boot lid' : 'no boot lid'}`);
    if (!tail) continue;
    // The lid's lower edge: under the plate's pocket, over the valance and the reflectors.
    const plate = tailPlate(k);
    assert.ok(tail.low < plate - 0.105 - 0.02 && tail.low > k.clr + 0.04 + 0.075 + 0.03 && tail.low > k.clr + 0.18 + 0.02, `${kind}: its lower edge at ${tail.low.toFixed(2)}`);
    assert.ok(tail.half < k.W / 2 * 0.86 && tail.half > k.W / 2 * 0.6, kind);
    // It runs forward to the rear screen and no further, and stands no higher than the deck.
    assert.ok(tail.reach >= half - k.deckZ && tail.reach < half - k.deckZ + 0.05 && tail.reach + half > 0.3, `${kind}: a deck ${(tail.reach + half).toFixed(2)} long`);
    assert.ok(tail.high > k.deck && tail.high < k.belt + 0.1, kind);
  }
});

test('the paint finds where on the body it is: it undoes the rounding of the ends, and the rounding is the body’s own', () => {
  for (const kind of ['sedan', 'coupe', 'cityCar', 'suvL', 'pickup']) {
    const k = KINDS[kind], { bonnet } = lidLines(k);
    // Out and back, over both ends as far out as a lid goes: within three millimetres.
    let off = 0;
    for (const end of [-1, 1]) for (const x0 of span(-bonnet.half, bonnet.half, 41)) for (const z0 of span(k.L / 2 - 1.2, k.L / 2 + 0.03, 60)) {
      const [x, z] = unrounded(k, ...rounded(k, x0, end * z0));
      off = Math.max(off, Math.abs(x - x0), Math.abs(z - end * z0));
    }
    assert.ok(off < 0.003, `${kind}: off by ${(off * 1000).toFixed(1)} mm`);
    // And what it undoes is what `deform` did to the skin: the same ends, drawn in and swept
    // back as much. (The skin is also tucked a little by its height and stamped at the wheels,
    // which moves a line by a couple of centimetres and bends none.)
    const flat = passengerBody(k, []), bent = deform(flat.clone(), k);
    const was = flat.attributes.position, is = bent.attributes.position;
    let along = 0, least = Infinity, most = 0, tried = 0;
    for (let i = 0; i < was.count; i++) {
      if (Math.abs(was.getX(i)) > bonnet.half + 0.01 || Math.abs(was.getX(i)) < 0.2) continue;
      const [x, z] = unrounded(k, is.getX(i), is.getZ(i));
      along = Math.max(along, Math.abs(z - was.getZ(i)));
      least = Math.min(least, x / was.getX(i));
      most = Math.max(most, x / was.getX(i));
      tried++;
    }
    assert.ok(tried > 1000 && along < 0.03 && least > 0.93 && most < 1.08, `${kind}: ${along.toFixed(3)} along, ${least.toFixed(3)} to ${most.toFixed(3)} across`);
  }
});

test('the shut lines of a bonnet and a boot lid are on paint that is seen, on the lid’s own panels and nowhere else', () => {
  const ray = new Raycaster();
  const down = new Vector3(0, -1, 0), forward = new Vector3(0, 0, 1);
  for (const kind of CAR_KINDS) {
    const k = KINDS[kind], lids = lidLines(k);
    if (!lids) continue;
    const car = makeCar(0, { kind });
    car.obj.updateMatrixWorld(true);
    const meshes = drawn(car, 0), paint = car.obj.getObjectByName('paint');
    const first = (from, towards) => { ray.set(from, towards); return ray.intersectObjects(meshes, false)[0]; };
    const where = (hit) => (hit ? `${hit.object.name} at ${hit.point.toArray().map((v) => v.toFixed(2))}` : 'nothing');
    const { bonnet, tail } = lids;
    // (Each place is aimed at as if the body were only rounded off. The paint goes by where the
    // skin really is, which is tucked and stamped as well: its line is within a centimetre.)
    const NEAR = 0.01;

    // The bonnet, looked down on: its two sides, clear of the wipers, and its leading edge.
    const above = [];
    for (const s of [-1, 1]) for (const z0 of span(bonnet.cowl + 0.15, bonnet.lead - 0.1, 6)) above.push([s * bonnet.half, z0]);
    for (const x0 of span(-bonnet.half + 0.1, bonnet.half - 0.1, 7)) above.push([x0, bonnet.lead]);
    for (const [x0, z0] of above) {
      const [x, z] = rounded(k, x0, z0);
      const hit = first(new Vector3(x, k.H + 1, z), down);
      assert.ok(hit?.object === paint && hit.face.normal.y > 0.3, `${kind}: the bonnet’s line at ${x.toFixed(2)}, ${z.toFixed(2)} is on ${where(hit)}`);
      assert.ok(lidEdges(k, lids, hit.point).bonnet < NEAR, `${kind}: and the paint draws it there, at ${where(hit)}`);
    }
    if (tail) {
      // The boot lid's two sides along the deck, looked down on …
      for (const s of [-1, 1]) for (const z0 of span(-k.L / 2 + 0.12, tail.reach - 0.1, 4)) {
        const [x, z] = rounded(k, s * tail.half, z0);
        const hit = first(new Vector3(x, k.H + 1, z), down);
        assert.ok(hit?.object === paint && hit.face.normal.y > 0.5 && hit.point.y < tail.high, `${kind}: the lid’s side at ${x.toFixed(2)}, ${z.toFixed(2)} is on ${where(hit)}`);
        assert.ok(lidEdges(k, lids, hit.point).tail < NEAR, `${kind}: and the paint draws it there, at ${where(hit)}`);
      }
      // … and from behind, its lower edge under the plate and its sides coming down to it under the lamps.
      const behind = span(-tail.half + 0.08, tail.half - 0.08, 9).map((x0) => [x0, tail.low]);
      for (const s of [-1, 1]) for (const y of [tail.low + 0.07, tail.low + 0.12]) behind.push([s * tail.half, y]);
      for (const [x0, y] of behind) {
        const [x, z] = rounded(k, x0, -k.L / 2);
        const hit = first(new Vector3(x, y, z - 1), forward);
        assert.ok(hit?.object === paint && hit.face.normal.z < -0.5 && Math.abs(hit.point.z - z) < 0.03, `${kind}: the lid’s edge at ${x.toFixed(2)}, ${y.toFixed(2)} is on ${where(hit)}`);
        assert.ok(lidEdges(k, lids, hit.point).tail < NEAR, `${kind}: and the paint draws it there, at ${where(hit)}`);
      }
    }

    // Nowhere else: whatever paint a line crosses faces upwards, as a bonnet and a deck do, or
    // backwards, as a tail and the roll of a deck into it do, or is at the tail itself (the lips
    // of what is let into it). Every triangle of the paint that could be near a line is tried
    // all over, a point every inch.
    const at = paint.geometry.attributes.position;
    const [a, b, c, lie, p] = [0, 0, 0, 0, 0].map(() => new Vector3());
    const STEP = 0.025;
    let onBonnet = 0, onLid = 0;
    for (let i = 0; i < at.count; i += 3) {
      a.fromBufferAttribute(at, i);
      b.fromBufferAttribute(at, i + 1);
      c.fromBufferAttribute(at, i + 2);
      if (Math.max(a.z, b.z, c.z) < bonnet.cowl - 0.2 && (!tail || Math.min(a.z, b.z, c.z) > tail.reach + 0.2)) continue;
      lie.crossVectors(b.clone().sub(a), c.clone().sub(a)).normalize();
      const n = Math.min(40, Math.ceil(Math.max(a.distanceTo(b), b.distanceTo(c), c.distanceTo(a)) / STEP));
      let crossed = [false, false];
      for (let u = 0; u <= n; u++) for (let v = 0; v <= n - u; v++) {
        p.copy(a).addScaledVector(b, u / n).addScaledVector(a, -u / n).addScaledVector(c, v / n).addScaledVector(a, -v / n);
        const edges = lidEdges(k, lids, p);
        if (edges.bonnet < STEP / 2) crossed[0] = true;
        if (edges.tail < STEP / 2 && !(lie.y > 0.2 || lie.z < -0.3 || edges.z0 < -k.L / 2 + 0.06)) assert.fail(`${kind}: the lid’s line crosses paint at ${p.toArray().map((v) => v.toFixed(2))} that faces ${lie.toArray().map((v) => v.toFixed(2))}`);
        if (edges.tail < STEP / 2) crossed[1] = true;
      }
      if (crossed[0]) {
        onBonnet++;
        // (And is no higher than the sills: not a pillar, a mirror or the roof.)
        assert.ok(lie.y > 0.2 && Math.max(a.y, b.y, c.y) < k.belt + 0.03, `${kind}: the bonnet’s line crosses paint near ${a.toArray().map((v) => v.toFixed(2))} that faces ${lie.toArray().map((v) => v.toFixed(2))}`);
      }
      if (crossed[1]) onLid++;
    }
    assert.ok(onBonnet > 60 && (onLid > 40) === Boolean(tail) && (onLid > 0) === Boolean(tail), `${kind}: its lines cross ${onBonnet} and ${onLid} triangles`);
  }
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

// ------------------------------------------------------------------ the body on its springs

/** The most a kind's body ever leans, radians: its reach and what its springs pass that by. */
const mostLean = ({ base, track, reach }) => [reach[0] * (1 + OVERSHOOT) / (base / 2), reach[1] * (1 + OVERSHOOT) / (track / 2)];

test('a vehicle’s wheels and its shadow stay on the road; everything else rides on them in one group', () => {
  for (const kind of CAR_KINDS) for (const parked of [false, true]) {
    if (parked && KINDS[kind].bus) continue;
    const car = makeCar(1, { kind, parked }), sprung = car.obj.getObjectByName('sprung');
    assert.equal(sprung.parent, car.obj, kind);
    const onTheRoad = car.obj.children.filter((o) => o !== sprung);
    assert.equal(onTheRoad.length, car.wheels.length + 1, kind);
    assert.ok(onTheRoad.every((o) => o.userData.wheel || o.renderOrder === -1), kind);
    for (const wheel of car.wheels) assert.equal(wheel.parent, car.obj);
    // Every mesh of every level but the wheels is sprung, and there is nothing in the group besides.
    const levelled = car.obj.levels.flat().filter((o) => !o.userData.wheel);
    assert.deepEqual(new Set(sprung.children), new Set(levelled), kind);
    // At rest the group is where the vehicle is: nothing is anywhere it wasn't.
    assert.ok(sprung.position.lengthSq() === 0 && sprung.quaternion.w === 1 && sprung.scale.equals(new Vector3(1, 1, 1)), kind);
  }
});

test('lean tips the body about the middle of its wheelbase and leaves the wheels alone; further off it stands level', () => {
  for (const kind of ['sedan', 'pickup', 'bus', 'boxTruck']) for (const kerb of [undefined, 'right']) {
    const k = KINDS[kind], car = makeCar(0, { kind, kerb }), sprung = car.obj.getObjectByName('sprung');
    const zs = car.wheels.map((w) => w.position.z), front = Math.max(...zs), rear = Math.min(...zs), middle = (front + rear) / 2;
    const handed = kerb ? -1 : 1;
    // Where a point of the body is in the world, the vehicle standing at the origin and facing +z.
    const world = (x, y, z) => { car.obj.updateMatrixWorld(true); return sprung.localToWorld(new Vector3(handed * x, y, z)); };
    const wheelsAt = () => { car.obj.updateMatrixWorld(true); return car.wheels.flatMap((w) => w.matrixWorld.toArray()); };
    const still = wheelsAt();

    car.lean(0.02, 0);
    assert.ok(world(0, k.r, middle).distanceTo(new Vector3(0, k.r, middle)) < 1e-9, `${kind}: about the middle of its wheelbase, at its axles' height`);
    assert.ok(Math.abs(world(0.5, k.r, front).y - (k.r - Math.sin(0.02) * (front - middle))) < 1e-9, `${kind}: the nose goes down`);
    assert.ok(Math.abs(world(0.5, k.r, rear).y - (k.r + Math.sin(0.02) * (middle - rear))) < 1e-9, `${kind}: and the tail up`);
    assert.deepEqual(wheelsAt(), still, `${kind}: the wheels are where they were`);

    // The world's +x side rises, whichever way round the model was made.
    car.lean(0, 0.02);
    assert.ok(Math.abs(world(0.6, k.r, middle).y - (k.r + Math.sin(0.02) * 0.6)) < 1e-9, `${kind}${kerb ? ', mirrored' : ''}: its +x side goes up`);
    assert.ok(world(0, k.H, middle).x < -0.01, `${kind}${kerb ? ', mirrored' : ''}: and its roof towards −x`);
    assert.deepEqual(wheelsAt(), still);

    car.lean(0, 0);
    assert.ok(sprung.position.lengthSq() < 1e-24 && sprung.rotation.x === 0 && sprung.rotation.z === 0, 'and back');
    // In the middle distance and beyond, the wheels are part of the body's meshes: it isn't tipped off them.
    for (const level of [1, 2]) {
      car.detail.hold(0);
      car.lean(0.02, 0.02);
      assert.ok(sprung.rotation.x !== 0);
      car.detail.hold(level);
      car.lean(0.02, 0.02);
      assert.ok(sprung.position.lengthSq() < 1e-24 && sprung.rotation.x === 0 && sprung.rotation.z === 0, `${kind}: level at ${level}`);
    }
    car.detail.hold(null);
  }
});

test('the springs go to where they are pushed, pass it once and settle, and are never past their reach', () => {
  const spec = rideOf(KINDS.sedan), ride = new Ride(spec);
  assert.deepEqual([ride.pitch, ride.roll], [0, 0]);
  // Steady braking: the nose goes down to what the braking asks for, having passed it a little.
  const steady = spec.dive * 2 / (spec.base / 2);
  let peak = 0;
  for (let i = 0; i < 600; i++) peak = Math.max(peak, ride.step(1 / 60, -2, 0).pitch);
  assert.ok(Math.abs(ride.pitch - steady) < 1e-6, `${ride.pitch} for ${steady}`);
  assert.ok(peak > steady * 1.05 && peak < steady * (1 + OVERSHOOT), `it passes it by ${((peak / steady - 1) * 100).toFixed(0)}%`);
  assert.equal(ride.roll, 0);
  // Let go, and it comes back to level; it has crossed it on the way.
  let low = 0;
  for (let i = 0; i < 600; i++) low = Math.min(low, ride.step(1 / 60, 0, 0).pitch);
  assert.ok(ride.pitch === 0 && ride.pitching === 0 && low < 0 && low > -steady * 0.3, 'level, and exactly');
  // Which way: pulling away sits it back; a bend towards +x lifts that side (it leans out of it).
  assert.ok(new Ride(spec).step(0.3, 2, 0).pitch < 0);
  assert.ok(new Ride(spec).step(0.3, 0, 2).roll > 0 && new Ride(spec).step(0.3, 0, -2).roll < 0);
  // However it is thrown about and however long a step is, it stays within its reach.
  for (const kind of CAR_KINDS) {
    const one = rideOf(KINDS[kind]), [pitch, roll] = mostLean(one);
    assert.ok((one.reach[0] + one.reach[1]) * (1 + OVERSHOOT) < ARCH_ROOM - 0.005, `${kind}: a corner’s travel is inside its arch`);
    for (const dt of [1 / 240, 1 / 60, 0.1, 0.25, 5]) {
      const thrown = new Ride(one);
      for (let i = 0; i < 300; i++) {
        thrown.step(dt, i % 7 < 3 ? -40 : 30, i % 5 < 2 ? 40 : -40);
        assert.ok(Math.abs(thrown.pitch) <= pitch + 1e-12 && Math.abs(thrown.roll) <= roll + 1e-12, `${kind} at ${dt}`);
        const [axle, wheel] = thrown.travel;
        assert.ok(axle + wheel < ARCH_ROOM - 0.005);
      }
    }
  }
  // The same second, in whatever frames it comes.
  const coarse = new Ride(spec), fine = new Ride(spec);
  for (let i = 0; i < 30; i++) coarse.step(1 / 30, -3, 1.5);
  for (let i = 0; i < 120; i++) fine.step(1 / 120, -3, 1.5);
  assert.ok(Math.abs(coarse.pitch - fine.pitch) < 1e-9 && Math.abs(coarse.roll - fine.roll) < 1e-9);
  // No time is no change, and a heavy vehicle is slower on its springs than a car.
  const before = [fine.pitch, fine.roll];
  fine.step(0, -5, 5).step(NaN, -5, 5).step(-1, -5, 5);
  assert.deepEqual([fine.pitch, fine.roll], before);
  assert.ok(rideOf(KINDS.bus).rate < rideOf(KINDS.van).rate && rideOf(KINDS.van).rate < rideOf(KINDS.sedan).rate);
});

test('at the most a body ever leans, no wheel arch touches its tyre: each kind’s reach is cut to the room its own arches leave', () => {
  const lining = new Color(LINING);
  for (const kind of CAR_KINDS) {
    const k = KINDS[kind], car = makeCar(0, { kind }), sprung = car.obj.getObjectByName('sprung');
    const designed = rideOf(k), fitted = car.ride;
    // The arch: the body's paint where it stands close round a tyre and in its width, and the
    // lining inside it, which runs across the tyre from corners at its two ends: over the tyre it
    // is where they are, so each is tried at the tyre's outer edge, which a lean moves the most.
    const off = (p, wheel) => Math.hypot(p.y - k.r, p.z - wheel.position.z) - k.r;
    const arches = car.wheels.map((wheel) => {
      const arch = [], side = Math.sign(wheel.position.x), edge = Math.abs(wheel.position.x) + k.tw / 2;
      for (const name of ['paint', 'trim']) {
        const g = car.obj.getObjectByName(name).geometry, at = g.attributes.position, tone = g.attributes.color;
        for (let i = 0; i < at.count; i++) {
          const lined = name === 'trim';
          if (lined && (Math.abs(tone.getX(i) - lining.r) > 1e-4 || Math.abs(tone.getY(i) - lining.g) > 1e-4)) continue;
          const p = new Vector3().fromBufferAttribute(at, i);
          if (off(p, wheel) < 0.015 || off(p, wheel) > ARCH_ROOM + 0.003) continue;
          if (lined ? p.x * side < 0 : Math.abs(p.x * side - Math.abs(wheel.position.x)) > k.tw / 2) continue;
          if (lined) p.x = side * edge;
          arch.push({ p, lined });
        }
      }
      return arch;
    });
    const [pitch, roll] = mostLean(fitted);
    let nearest = Infinity, over = 0;
    for (const [n, wheel] of car.wheels.entries()) {
      // Over the top of a tyre the lining is ARCH_ROOM away, as Kinds.js says it is.
      const top = arches[n].filter(({ p, lined }) => lined && Math.abs(p.z - wheel.position.z) < 0.1);
      if (top.length) over++;
      assert.ok(top.every(({ p }) => off(p, wheel) < ARCH_ROOM + 0.002), `${kind}: ARCH_ROOM is the room over the tyre`);
      if (top.length) assert.ok(top.some(({ p }) => off(p, wheel) > ARCH_ROOM - 0.002) || kind === 'cityCar', `${kind}: and it has all of it at the top`);
      for (const [nose, side] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
        car.lean(nose * pitch, side * roll);
        sprung.updateMatrix();
        for (const { p } of arches[n]) nearest = Math.min(nearest, off(p.clone().applyMatrix4(sprung.matrix), wheel));
      }
    }
    // (A truck's driven wheels are in the open under its box; the car fitted to its photograph has wells of its own.)
    assert.ok(over === car.wheels.length || kind === 'curbWagon' || (k.box && over === 2), `${kind}: a lining over ${over} of its wheels`);
    assert.ok(nearest > 0.0025, `${kind}: ${(nearest * 1000).toFixed(1)} mm between a tyre and its arch at the worst`);
    // What it has left: all of it where the arches are roomy, most of it for an ordinary car, some of it for every kind.
    const share = fitted.reach[0] / designed.reach[0];
    assert.ok(Math.abs(fitted.reach[1] / designed.reach[1] - share) < 1e-9 && share <= 1);
    assert.deepEqual({ ...fitted, reach: null }, { ...designed, reach: null }, `${kind}: nothing else about its ride is changed`);
    if (k.van || k.bus || k.box) assert.equal(share, 1, kind);
    else if (['sedan', 'compact', 'fastback', 'suv', 'suvL', 'wagon', 'coupe', 'minivan'].includes(kind)) assert.ok(share > 0.7, `${kind}: ${(share * 100).toFixed(0)}%`);
    assert.ok(share > 0.3, `${kind}: ${(share * 100).toFixed(0)}% of the designed reach`);
    // And one kind's ride is one object, however many of it there are.
    assert.equal(makeCar(7, { kind }).ride, fitted);
  }
});

test('in traffic a car dips its nose as it brakes for a light, stands level while it waits and sits back as it pulls away', () => {
  // A straight to a light 60 m along it, and a corner after.
  const route = { points: [[0, 0], [0, 120], [120, 120], [120, 0]], closed: true, stops: [{ index: 1, signal: 'a', setback: 60 }], fleet: [{ at: 5, kind: 'sedan' }] };
  const traffic = new Traffic(new Group(), [route]), level = new Traffic(new Group(), [route], { suspension: false });
  const [car] = traffic.vehicles, [flat] = level.vehicles;
  const sprung = car.obj.getObjectByName('sprung'), unsprung = flat.obj.getObjectByName('sprung');
  assert.ok(car.springs instanceof Ride && flat.springs === null);
  const k = KINDS.sedan, [most] = mostLean(car.ride);
  let dive = 0, squat = 0, braked = false, time = 0;
  const step = (light) => {
    traffic.update(1 / 60, { signals: { a: light } });
    level.update(1 / 60, { signals: { a: light } });
    time += 1 / 60;
    assert.equal(sprung.rotation.x, car.springs.pitch, 'the body is where its springs are');
    assert.ok(Math.abs(car.springs.pitch) <= most + 1e-12);
    for (const wheel of car.wheels) assert.ok(wheel.position.y === k.r && wheel.rotation.z === 0, 'and the wheels on the road');
    // It is driven the same whether or not it rides: the springs are only what is seen.
    assert.ok(car.s === flat.s && car.speed === flat.speed);
    assert.ok(unsprung.rotation.x === 0 && unsprung.rotation.z === 0 && unsprung.position.lengthSq() === 0);
  };
  while (time < 14) {
    step('r');
    if (car.along < -2) braked = true;
    dive = Math.max(dive, car.springs.pitch);
    if (braked && car.speed > 1) assert.ok(car.springs.pitch > -1e-3, 'braking never lifts the nose');
  }
  assert.ok(braked && car.speed < 0.01, 'it stopped for the light');
  assert.ok(dive > 0.012 && dive <= most, `its nose went down ${(dive * 180 / Math.PI).toFixed(2)}° on the way`);
  assert.ok(Math.abs(car.springs.pitch) < 2e-4 && Math.abs(car.springs.roll) < 1e-6, 'and it stands level at the line');
  while (time < 17) {
    step('g');
    squat = Math.min(squat, car.springs.pitch);
  }
  assert.ok(car.speed > 4 && squat < -0.007, `it sat back ${(-squat * 180 / Math.PI).toFixed(2)}° as it pulled away`);
  traffic.dispose();
  level.dispose();
});

test('in a bend a body leans out of it, the same way on the road whichever side its driver sits', () => {
  // A square block, driven anticlockwise as seen from above: the middle of it is on the inside of every corner.
  const corner = (kerb) => ({ points: [[0, 0], [0, 60], [60, 60], [60, 0]], closed: true, kerb, fleet: [{ at: 30, kind: 'suv' }] });
  const traffic = new Traffic(new Group(), [corner('right'), corner(undefined)]);
  const [a, b] = traffic.vehicles, k = KINDS.suv;
  const roof = (car) => {
    car.obj.updateMatrixWorld(true);
    const leaning = car.obj.getObjectByName('sprung').localToWorld(new Vector3(0, k.H, 0));
    return leaning.sub(car.obj.localToWorld(new Vector3(0, k.H, 0)));
  };
  let leaned = 0, most = 0;
  for (let i = 0; i < 500; i++) {
    traffic.update(1 / 30);
    const [ra, rb] = [roof(a), roof(b)];
    assert.ok(ra.distanceTo(rb) < 1e-9, 'a mirrored car’s roof goes the way the other’s does');
    if (Math.abs(b.springs.roll) < 0.004) continue;
    leaned++;
    most = Math.max(most, Math.abs(b.springs.roll));
    const outward = new Vector3(b.obj.position.x - 30, 0, b.obj.position.z - 30).normalize();
    assert.ok(ra.dot(outward) > 0, 'out of the bend');
    assert.ok(Math.abs(a.springs.roll - b.springs.roll) < 1e-12);
  }
  assert.ok(leaned > 10 && most > 0.01 && most <= mostLean(b.ride)[1], `round the corners it leaned up to ${(most * 180 / Math.PI).toFixed(2)}°`);
  // Along a straight it has come upright again.
  assert.ok(leaned < 400);
  traffic.dispose();
});
