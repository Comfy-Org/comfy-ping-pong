// node --test tests/vehicles.test.mjs
//
// The shared vehicles (src/vehicles): every kind builds at every level of detail, the levels change
// with distance, the lamps answer to braking and turning, a street that drives on the right gets
// mirrored vehicles, and nothing on any of them can carry a name, a badge or a plate number. Then
// what is seen close to: a cabin under the glass, doors and a filler flap cut where the body has
// room for them, a bonnet and a boot lid cut in the paint of the panels they are and nowhere
// else, a seam where each bumper meets its wing and along the top of the sill, a joint along
// each edge of a roof that has no bars on it, a pull on each door with a hollow pressed into the
// door behind it, behind a door that slides the slot it slides back along, the little lamps on the flanks clear of the wheels, somebody at the wheel of whatever is being driven, a body that moves on its
// springs over wheels that stay on the road, tyres with a tread and a wall moulded in their
// rubber, which blur as they turn, and all of it for fewer triangles than the close-up level cost
// before it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Box3, BoxGeometry, BufferGeometry, Color, DoubleSide, Group, Matrix4, Mesh, MeshPhongMaterial, Object3D, OrthographicCamera, PerspectiveCamera, Raycaster, ShaderLib, Vector3 } from 'three';
import { CAR_KINDS, VEHICLE_DETAIL, loadCars, makeCar } from '../src/vehicles/Cars.js';
import { depthStep, standsOff } from '../src/vehicles/VehicleLOD.js';
import { ARCH_ROOM, BUS_TRIM, GREENHOUSE, HANDLE_CUP, KINDS, ROUNDING, SEQ, axles, backDoorFoot, backDoors, doorFoot, doorHandles, doorLines, doorTop, flapHalf, fuelDoor, lampStyle, lidLines, railed, roofLines, seamLines, sideMarkers, slideTrack, tailPlate, tumblehome } from '../src/vehicles/Kinds.js';
import { TURNING, VehicleFinishes, mats, tyreTurning, vehiclePaint } from '../src/vehicles/Finishes.js';
import { Traffic } from '../src/vehicles/Traffic.js';
import { OVERSHOOT, Ride, rideOf } from '../src/vehicles/Ride.js';
import { RIMS, TYRE, brakeRoom, fittedFace, tyreFace, tyreWall, wheelFar, wheelGeo } from '../src/vehicles/geometry/Wheels.js';
import { WELL, cabinTones, helm, seatRows } from '../src/vehicles/geometry/Cabin.js';
import { FIGURES } from '../src/vehicles/geometry/Occupant.js';
import { DOOR } from '../src/vehicles/geometry/BoxTruck.js';
import { DOOR_FRAME, ROOF, busDoors, roofUnits } from '../src/vehicles/geometry/Bus.js';
import { LINING } from '../src/vehicles/geometry/Arches.js';
import { block, holed } from '../src/vehicles/geometry/Parts.js';
import { ROOF_CAMERA, roofCameras } from '../src/vehicles/geometry/Specials.js';
import { deform, passengerBody } from '../src/vehicles/geometry/Shell.js';
import { lampSpans } from '../src/vehicles/geometry/Lamps.js';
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
/** The faces of a mesh that `keep` says yes to, given a face's three corners, as a mesh of the same name in the same place: for looking through only part of a vehicle. */
function facesOf(mesh, keep) {
  const { position, color } = mesh.geometry.attributes, index = mesh.geometry.index, faces = [];
  const count = index ? index.count : position.count, at = (i) => (index ? index.getX(i) : i);
  const corners = [new Vector3(), new Vector3(), new Vector3()];
  for (let i = 0; i < count; i += 3) {
    for (let j = 0; j < 3; j++) corners[j].fromBufferAttribute(position, at(i + j));
    if (keep(corners)) faces.push(at(i), at(i + 1), at(i + 2));
  }
  const part = new BufferGeometry().setAttribute('position', position);
  if (color) part.setAttribute('color', color);
  const there = new Mesh(part.setIndex(faces), mesh.material);
  there.name = mesh.name;
  there.matrixWorld.copy(mesh.matrixWorld);
  return there;
}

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
    // (A bus's nose display is two draws of its own from the middle distance, where it stands off its paint by the distance: standsOff.)
    assert.ok(near[0] >= 8 && mid[0] === (k.bus ? 6 : 4) && far[0] === 1, `${name}: draws ${counts.map((c) => c[0])}`);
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

// A street's own finishes, for a street that has nothing to reflect.
const streetFinishes = () => new VehicleFinishes({ environment: () => null, clearGlass: (at, look) => new MeshPhongMaterial(look), glass: (at, look) => new MeshPhongMaterial(look) }, 'test');

test('a tyre says which of its wheel is rubber: all of the tyre, both of a pair, and none of the rim', () => {
  const black = new Color('#151515'), ridge = new Color('#1c1c1b');
  for (const style of RIMS) {
    // (The two fitted to photographs are turned finer, and the alloy's tyre has two ridges moulded on its wall.)
    const fitted = style === 'steel' || style === 'nine';
    for (const dual of style === 'truck' ? [false, true] : [false]) {
      const r = 0.4, tw = 0.24, h = tw / 2;
      const g = wheelGeo(r, tw, style, { dual }), rubber = g.attributes.tyre;
      const at = g.attributes.position, tone = g.attributes.color;
      assert.ok(rubber.itemSize === 4 && rubber.count === at.count, style);
      const is = (colour, i) => Math.abs(tone.getX(i) - colour.r) < 1e-6 && Math.abs(tone.getY(i) - colour.g) < 1e-6 && Math.abs(tone.getZ(i) - colour.b) < 1e-6;
      const middles = new Map();
      let lowest = Infinity;
      for (let i = 0; i < at.count; i++) {
        const marked = rubber.getX(i) > 0;
        assert.equal(marked, is(black, i) || (style === 'nine' && is(ridge, i)), `${style}: vertex ${i}`);
        if (!marked) { assert.deepEqual([rubber.getY(i), rubber.getZ(i), rubber.getW(i)], [0, 0, 0], style); continue; }
        // What it says of itself is so: its radius, half its width, and where its middle is along the axle.
        const rim = rubber.getY(i), middle = rubber.getW(i), radius = Math.hypot(at.getY(i), at.getZ(i));
        assert.ok(Math.abs(rubber.getX(i) - r) < 1e-6 && Math.abs(rubber.getZ(i) - h) < 1e-6 && rim > r * 0.55 && rim < r * 0.75, `${style}: ${rubber.getX(i)}, ${rim}, ${rubber.getZ(i)}`);
        // (A fitted tyre's wall bulges a little further, and a ridge stands a millimetre off it.)
        const bulge = fitted ? h * 1.02 + 0.0013 : h * 1.01;
        assert.ok(radius < r + 1e-5 && radius > rim - 0.0101 && Math.abs(at.getX(i) - middle) < bulge + 1e-5, `${style}: a vertex ${radius.toFixed(3)} out, ${(at.getX(i) - middle).toFixed(4)} across`);
        lowest = Math.min(lowest, radius - rim);
        middles.set(Math.round(middle * 1000), (middles.get(Math.round(middle * 1000)) ?? 0) + 1);
      }
      assert.ok(Math.abs(lowest + 0.01) < 1e-5, `${style}: its bead is ${lowest.toFixed(4)} from the rim’s radius`);
      // One tyre, or the two of a pair: the second is inboard by a tyre’s width and the gap between them.
      assert.deepEqual([...middles.keys()].sort((a, b) => a - b), dual ? [Math.round(-(tw + 0.035) * 1000), 0] : [0], style);
      assert.equal(middles.get(0) / 3, style === 'nine' ? 1440 + 2 * 640 : fitted ? 1440 : 840, `${style}: the outer tyre’s triangles`);
    }
  }
});

test('what is moulded into a tyre is on the part of it that it belongs to, and none of it is writing', () => {
  const { groove, outer, blocks, cut, lean, sipe, guard, rings, ribbed, ribs } = TYRE;
  // Every kind's tyre, and the kerb sedan's: the two fitted to photographs have a face of their own.
  const tyres = [...CAR_KINDS.map((kind) => [kind, KINDS[kind], KINDS[kind].rims]), ['sedan at the kerb', KINDS.sedan, 'nine']];
  assert.equal(KINDS.curbWagon.rims, 'steel');
  for (const [kind, k, rims] of tyres) {
    const r = k.r, h = k.tw / 2, fitted = rims === 'steel' || rims === 'nine';
    const ri = r * (rims === 'truck' ? 0.6 : rims === 'cap' ? 0.66 : rims === 'steel' ? 0.68 : rims === 'nine' ? 0.724 : 0.7);
    assert.ok(Math.abs(wheelGeo(r, k.tw, rims).attributes.tyre.getY(0) - ri) < 1e-6, `${kind}: its rim`);
    const face = (fitted ? fittedFace : tyreFace)(r, ri), [foot, top] = tyreWall(r, ri);
    // How far out the tyre is at a station across its tread (the outer face, from the shoulder in).
    const crown = face.slice(4).reverse();
    const radiusAt = (a) => {
      const i = crown.findIndex(([, w]) => w >= a);
      if (i <= 0) return crown[Math.max(i, 0)][0];
      const [r0, w0] = crown[i - 1], [r1, w1] = crown[i];
      return r0 + (r1 - r0) * (a - w0) / (w1 - w0);
    };
    // The two grooves in the mesh are where the finish shades them. A fitted tyre has none in its mesh: they are shaded on the flat of its tread.
    if (fitted) assert.ok(face.at(-1)[0] === r && face.at(-1)[1] > groove[1] + 0.1 && radiusAt(groove[1]) === r, kind);
    else assert.deepEqual(face.slice(-3).map(([radius, w]) => [+(r - radius).toFixed(4), +w.toFixed(4)]), [[0, groove[1]], [0.009, +((groove[0] + groove[1]) / 2).toFixed(4)], [0, groove[0]]], kind);
    // The outer grooves are in the tread, clear of those and short of where it turns down to the shoulder.
    assert.ok(outer[0] > groove[1] + 0.1 && outer[1] > outer[0] && r - radiusAt(outer[1]) < 0.004, `${kind}: the tyre is ${(r - radiusAt(outer[1])).toFixed(4)} down at the outer groove`);
    const wide = (outer[1] - outer[0]) * h;
    assert.ok(wide > 0.004 && wide < 0.012, `${kind}: an outer groove ${wide.toFixed(4)} wide`);
    // The cuts across the shoulders: blocks a few centimetres long, cut a few millimetres apart, leaning less than one into the next.
    const pitch = 2 * Math.PI * r / blocks;
    assert.ok(Number.isInteger(blocks) && pitch > 0.025 && pitch < 0.055 && pitch * cut > 0.004 && pitch * cut < 0.01, `${kind}: a block ${pitch.toFixed(4)} long, cut ${(pitch * cut).toFixed(4)}`);
    assert.ok(lean > 0 && lean < 1 && sipe > 0 && sipe < cut / 2 && pitch * sipe > 0.001, kind);
    // The wall, from the rim's edge up: a rib, a ring, a plain band, a ring, and the ribbed band under the shoulder.
    // (It ends where the shoulder turns over: at a turn of the shared face, between two of a fitted one.)
    assert.equal(foot, face[1][0], kind);
    assert.ok(fitted ? top > face[4][0] && top < face[5][0] : top === face[4][0], kind);
    assert.ok(face.slice(0, 4).every(([radius], n) => n === 0 || radius > face[n - 1][0]) && face[3][1] > 1 && face[4][1] < face[3][1], kind);
    const stations = [0, ...guard, ...rings, ...ribbed, 1];
    for (let i = 1; i < stations.length; i++) assert.ok(stations[i] > stations[i - 1], `${kind}: ${stations}`);
    const tall = top - foot;
    assert.ok(tall > 0.06 && (guard[1] - guard[0]) * tall > 0.008 && (ribbed[1] - ribbed[0]) * tall > 0.008, `${kind}: a wall ${tall.toFixed(3)} tall`);
    assert.ok(rings[0] - guard[1] > 0.1 && ribbed[0] - rings[1] > 0.03, kind);
    // Where a maker's name would be, between the rings, there is nothing: a third of the wall or so, left plain.
    assert.ok(rings[1] - rings[0] > 0.25, kind);
    const rib = 2 * Math.PI * top / ribs;
    assert.ok(Number.isInteger(ribs) && rib > 0.004 && rib < 0.01, `${kind}: a rib every ${rib.toFixed(4)}`);
  }
  // Every mark is a ring round the wheel or one cut repeated evenly round it: that is all the finish can draw.
  const shader = { uniforms: {}, vertexShader: ShaderLib.standard.vertexShader, fragmentShader: ShaderLib.standard.fragmentShader };
  mats.wheelTread.onBeforeCompile(shader, null);
  const turns = shader.fragmentShader.match(/tyreTurn \* [^;,)]+/g);
  assert.deepEqual([...new Set(turns)].sort(), [`tyreTurn * ${blocks}.0 + ${lean} * tyreA + 0.5 * step(0.0`, `tyreTurn * ${ribs}.0`].sort());
});

test('rubber is matt, its tread is shaded and its wall tips the light; a turning wheel is the same program with the cuts blurred', () => {
  const compiled = (material) => {
    const shader = { uniforms: {}, vertexShader: ShaderLib.standard.vertexShader, fragmentShader: ShaderLib.standard.fragmentShader };
    material.onBeforeCompile(shader, null);
    return shader;
  };
  const still = compiled(mats.wheelTread), turning = compiled(mats.wheelTurning);
  // Every place the finish is put in is there in the renderer's own shader.
  for (const chunk of ['#include <color_fragment>', '#include <metalnessmap_fragment>', '#include <normal_fragment_maps>', '#include <opaque_fragment>']) {
    assert.equal(ShaderLib.standard.fragmentShader.split(chunk).length, 2, chunk);
  }
  assert.ok(ShaderLib.standard.vertexShader.includes('#include <begin_vertex>'));
  assert.ok(still.vertexShader.startsWith('attribute vec4 tyre;') && still.vertexShader.includes('vTyre = tyre; vWheel = position;'));
  // The metal is as it was: nothing is changed but where the wheel says it is rubber.
  const [, ...added] = still.fragmentShader.split('bool rubber = vTyre.x > 0.01;');
  assert.equal(added.length, 1);
  const changes = added[0].match(/^.*\b(diffuseColor\.rgb \*=|roughnessFactor =|metalnessFactor =|normal = normalize\(normal - tilt|outgoingLight \*= 1\.0 - max).*$/gm);
  assert.deepEqual(changes.map((line) => line.trim()), [
    'if (rubber) diffuseColor.rgb *= mix(1.0, mix(2.3, 3.0, crown) * (1.0 - 0.2 * ribbed), tyreNear);',
    'roughnessFactor = mix(0.78, 0.95, max(crown, ribbed));',
    'metalnessFactor = 0.0;',
    'if (rubber && steep > 0.0) normal = normalize(normal - tilt * min(1.0, 0.7 / steep));',
    'if (rubber) outgoingLight *= 1.0 - max(0.8 * treadCut, max(0.7 * cutGroove, 0.3 * between));',
  ]);
  assert.match(still.fragmentShader, /if \(rubber\) \{\s+roughnessFactor = mix\(0\.78, 0\.95, max\(crown, ribbed\)\);\s+metalnessFactor = 0\.0;\s+\}/);
  assert.ok(still.fragmentShader.includes('float recess = rubber ? '));
  // (Nothing is left of the numbers but numbers.)
  assert.ok(!/undefined|NaN|\$\{/.test(still.fragmentShader));
  for (const n of [TYRE.blocks, TYRE.ribs]) assert.ok(still.fragmentShader.includes(`* ${n}.0`), `${n}`);
  // Still and turning are one program, and differ by one number.
  assert.equal(still.fragmentShader, turning.fragmentShader);
  assert.equal(still.vertexShader, turning.vertexShader);
  assert.equal(mats.wheelTread.customProgramCacheKey(), 'vehicle-tyre');
  assert.equal(mats.wheelTurning.customProgramCacheKey(), 'vehicle-tyre');
  assert.deepEqual([still.uniforms.tyreTurning.value, turning.uniforms.tyreTurning.value], [0, 1]);
  for (const key of ['roughness', 'metalness', 'vertexColors', 'map', 'normalMap', 'bumpMap']) assert.equal(mats.wheelTurning[key], mats.wheelTread[key], key);
  // What goes round with the wheel is blurred by that number, and what runs round it is not.
  assert.ok(still.fragmentShader.includes('return mix(one, share, max(smoothstep(0.12, 0.4, px), tyreTurning));'));
  assert.equal(still.fragmentShader.split('tyreTurning').length - 1, 4);
  // The kerb sedan's alloy has a finish of its own on a street that gives one: the same rubber is in it, and
  // what its coating is given comes before, so that on the rubber the rubber has the last word.
  const coated = { uniforms: {}, vertexShader: ShaderLib.physical.vertexShader, fragmentShader: ShaderLib.physical.fragmentShader };
  streetFinishes().curbWheel.onBeforeCompile(coated, null);
  assert.equal(coated.vertexShader, still.vertexShader);
  assert.equal(coated.uniforms.tyreTurning.value, 0);
  const lines = ['metalnessFactor=mix(.06,.32,coatMask);', 'roughnessFactor=mix(.74,.29,coatMask);', 'roughnessFactor = mix(0.78, 0.95, max(crown, ribbed));', 'metalnessFactor = 0.0;'].map((line) => coated.fragmentShader.indexOf(line));
  assert.ok(lines.every((place, n) => place > 0 && (n === 0 || place > lines[n - 1])), `${lines}`);
  // (Nothing else of it is changed: take the coating's own lines out and it is the tread's shader.)
  assert.equal(coated.fragmentShader.replace(/\n +#include <metalnessmap_fragment>\n +float coatMask=[^;]+;\n +metalnessFactor=[^;]+;\n +roughnessFactor=[^;]+;/, '#include <metalnessmap_fragment>')
    .replace(/\n +#include <lights_physical_fragment>\n +material\.clearcoat \*= coatMask;/, '#include <lights_physical_fragment>'), still.fragmentShader);
});

test('a tyre is drawn blurred while its wheel goes round and sharp when it stops, whoever turns it', async () => {
  // A wheel that turns half the way from one cut to the next between two pictures can't be followed: it blurs before that.
  assert.ok(TURNING.blur < Math.PI / TYRE.blocks && TURNING.sharp < TURNING.blur && TURNING.rest >= 100);
  for (const kind of ['sedan', 'van', 'bus', 'boxTruck']) {
    const car = makeCar(2, { kind });
    for (const wheel of car.wheels) {
      assert.equal(wheel.onBeforeRender, tyreTurning, kind);
      assert.equal(wheel.material, mats.wheelTread, kind);
      const drawn = () => { wheel.onBeforeRender(); return wheel.material; };
      assert.equal(drawn(), mats.wheelTread, 'standing');
      wheel.rotation.x += TURNING.blur * 0.9;
      assert.equal(drawn(), mats.wheelTread, 'creeping');
      wheel.rotation.x += TURNING.blur * 1.5;
      assert.equal(drawn(), mats.wheelTurning, 'rolling');
      // (One picture may be drawn more than once: a reflection, a second camera.)
      assert.equal(drawn(), mats.wheelTurning, 'the same picture again');
      wheel.rotation.x -= TURNING.blur * 1.5;
      assert.equal(drawn(), mats.wheelTurning, 'rolling back');
      wheel.rotation.x += (TURNING.blur + TURNING.sharp) / 2;
      assert.equal(drawn(), mats.wheelTurning, 'slowing, and not yet slow');
      wheel.rotation.x += TURNING.sharp * 0.9;
      assert.equal(drawn(), mats.wheelTread, 'slow');
      wheel.rotation.x += 1;
      assert.equal(drawn(), mats.wheelTurning);
    }
    await new Promise((done) => setTimeout(done, TURNING.rest + 40));
    for (const wheel of car.wheels) {
      wheel.onBeforeRender();
      assert.equal(wheel.material, mats.wheelTread, `${kind}: stopped`);
      // Its geometry, its place and what a city reads of it are untouched by any of that.
      assert.deepEqual(Object.keys(wheel.userData).sort(), ['radius', 'wheel'], kind);
    }
  }
  // The two fitted to photographs have the same rubber and blur with the rest: the kerb wagon's, and the kerb
  // sedan's where no street gives its alloy a finish.
  for (const curb of [makeCar(0, { kind: 'sedan', parked: true, curbSedan: true }), makeCar(0, { kind: 'curbWagon' })]) {
    for (const wheel of curb.wheels) assert.ok(wheel.geometry.attributes.tyre && wheel.material === mats.wheelTread && wheel.onBeforeRender === tyreTurning);
  }
  // Where a street does, that finish is the wheel's (the rubber is in it), and a car that stands at the kerb is left to itself.
  const street = streetFinishes();
  for (const wheel of makeCar(0, { kind: 'sedan', parked: true, curbSedan: true, finishes: street }).wheels) {
    assert.ok(wheel.geometry.attributes.tyre && wheel.material === street.curbWheel && !Object.hasOwn(wheel, 'onBeforeRender'));
  }
  for (const wheel of makeCar(0, { kind: 'curbWagon', finishes: street }).wheels) assert.ok(wheel.material === mats.wheelTread && wheel.onBeforeRender === tyreTurning);
  // A wheel that didn't say where its rubber is would be drawn in the plain metal, which is as it was: none of the fleet's is.
  assert.equal(mats.wheel.onBeforeCompile.toString(), new mats.wheel.constructor().onBeforeCompile.toString(), 'no shading of its own');
  assert.ok(!Object.hasOwn(mats.wheel, 'customProgramCacheKey'));
  for (const kind of CAR_KINDS) for (const wheel of makeCar(1, { kind }).wheels) assert.notEqual(wheel.material, mats.wheel, kind);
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
    const [z, y] = flap, [w, h] = flapHalf(k);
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
    // (As big as flapHalf says: the seams of the flanks keep off it by that.)
    if (kind !== 'curbWagon') assert.deepEqual(shader.uniforms.fuelFlap.value.toArray().slice(2), flapHalf(KINDS[kind]), kind);
    assert.ok(shader.fragmentShader.includes('fuelFlap'), kind);
    // A bonnet's lines wherever the body is the lofted one, and a boot lid's on a saloon.
    const lids = lidLines(KINDS[kind]);
    assert.equal(shader.uniforms.lidNose.value.x > 0, lids !== null, `${kind}: a bonnet`);
    assert.equal(shader.uniforms.lidTail.value.x > 0, Boolean(lids?.tail), `${kind}: a boot lid`);
    assert.deepEqual(shader.uniforms.panelRounding.value.toArray(), [ROUNDING.tuck, ROUNDING.sweep]);
    assert.deepEqual(shader.uniforms.panelEnds.value.toArray(), [KINDS[kind].L / 2 - ROUNDING.reach, ROUNDING.reach, KINDS[kind].W / 2]);
    // (What the tests below work out for themselves, the shader works out the same way.)
    assert.ok(shader.fragmentShader.includes('for (int i = 0; i < 3; i++)') && shader.fragmentShader.includes('lid.y - lidNose.y) + 0.06') && shader.fragmentShader.includes('lidTail.y - panelPosition.y) + 0.045'), kind);
    assert.ok(shader.fragmentShader.includes('step(along, len + 0.05) * smoothstep(-0.004, 0.004, across - stop)') && shader.fragmentShader.includes('smoothstep(0.82,0.91,abs(lid.x)/panelEnds.z)'), kind);
    // The seams of the flanks: what seamLines says, or noughts.
    const seams = seamLines(KINDS[kind], lampSpans(KINDS[kind]));
    assert.deepEqual(shader.uniforms.seamNose.value.toArray(), seams?.nose ?? [0, 0, 0, 0], kind);
    assert.deepEqual(shader.uniforms.seamTail.value.toArray(), seams?.tail ?? [0, 0, 0, 0], kind);
    assert.deepEqual(shader.uniforms.seamSill.value.toArray(), seams?.sill ?? [0, 0, 0], kind);
    assert.deepEqual(shader.uniforms.seamEnds.value.toArray(), seams?.ends ?? [0, 0], kind);
    // The roof's joints: what roofLines says, or noughts; and how the greenhouse leans in, to find them by.
    const roof = roofLines(KINDS[kind]);
    assert.deepEqual(shader.uniforms.roofSeam.value.toArray(), roof ? [roof.out, roof.from, roof.to, roof.floor] : [0, 0, 0, 0], kind);
    assert.deepEqual(shader.uniforms.roofLean.value.toArray(), [KINDS[kind].H, tumblehome(KINDS[kind])], kind);
    assert.ok(shader.fragmentShader.includes('channel(abs(lid.x) / lean - roofSeam.x)') && shader.fragmentShader.includes('roofLean.y * clamp((panelPosition.y - doorHeights.y) / (roofLean.x - doorHeights.y), 0.0, 1.0)'), kind);
    assert.equal(shader.uniforms.doorHeights.value.x, doorFoot(KINDS[kind]), kind);
    // How high the rear door stands: what doorTop says. One higher than the window sill is closed over its top.
    assert.equal(shader.uniforms.cargoTop.value, doorTop(KINDS[kind]), kind);
    assert.ok(shader.fragmentShader.includes('float back = cargoTop > doorHeights.y ? panelGap(p,rear,doorEdges.y) : doorGap(p,rear,doorEdges.y) * (1.0-smoothstep(cargoTop-0.028,cargoTop,p.y));'), kind);
    assert.ok(shader.fragmentShader.includes('vec2 q = abs(p - 0.5 * vec2(lo + hi, doorHeights.x + cargoTop)) - 0.5 * vec2(hi - lo, cargoTop - doorHeights.x) + 0.045;') && shader.fragmentShader.includes('float gap = max(cab,back) * smoothstep(0.82,0.91,abs(panelPosition.x)/doorWidth);'), kind);
    // The track of a door that slides: what slideTrack says, or noughts.
    const track = slideTrack(KINDS[kind]);
    assert.deepEqual(shader.uniforms.slideTrack.value.toArray(), track ? [track.from, track.to, track.y, track.half] : [0, 0, 0, 0], kind);
    assert.ok(shader.fragmentShader.includes('vec2 off = vec2(max(abs(p.x - middle) - reach, 0.0), p.y - slideTrack.z);') && shader.fragmentShader.includes('slot(length(off), slideTrack.w) * smoothstep(0.84,0.92,abs(panelPosition.x)/doorWidth)'), kind);
    // A van's back doors: what backDoors says, or noughts; and its tail found the way the test of them finds it.
    const pair = backDoors(KINDS[kind]);
    assert.deepEqual(shader.uniforms.backDoors.value.toArray(), pair ? [pair.half, pair.foot, pair.top] : [0, 0, 0], kind);
    assert.ok(shader.fragmentShader.includes('float aside = panelPosition.x / ((1.0 - panelRounding.x) * lean);') && shader.fragmentShader.includes('float tail = panelRounding.y * aside*aside / (panelEnds.z*panelEnds.z) - panelEnds.x - panelEnds.y;'), kind);
    assert.ok(shader.fragmentShader.includes('vec2 q = vec2(abs(aside) - backDoors.x, panelPosition.y - backDoors.z) + 0.045;') && shader.fragmentShader.includes('shutLine(aside) * step(panelPosition.y, backDoors.z)') && shader.fragmentShader.includes('step(backDoors.y, panelPosition.y) * step(panelPosition.z, tail + 0.05)'), kind);
    // (No word the shading language keeps for itself names anything in it: such a shader draws no paint at all.)
    assert.equal(/\b(?:float|vec[234]|int|bool)\s+(?:out|in|inout|input|output|sample|filter|common|partition|active|flat|smooth|layout|patch|centroid|precise|buffer|shared|resource|attribute|varying|uniform|const|lowp|mediump|highp|precision|half|fixed|long|short|double|unsigned|superp|asm|class|union|enum|typedef|template|this|goto|inline|noinline|public|static|extern|external|interface|volatile|sizeof|cast|namespace|using)\b\s*[=;,)]/.exec(shader.fragmentShader)?.[0], undefined, kind);
    const pulls = doorHandles(KINDS[kind]);
    assert.equal('handleCups' in shader.uniforms, kind !== 'curbWagon', kind);
    assert.equal('gripCenters' in shader.uniforms, kind === 'curbWagon', kind);
    assert.equal(shader.fragmentShader.includes('float hollow'), kind !== 'curbWagon', kind);
    assert.ok(shader.fragmentShader.includes('vec3 tilt=(dFdx(recess)*u+dFdy(recess)*v)*sign(area)/max(abs(area),1e-10);'), kind);
    if (kind === 'curbWagon') { assert.ok(shader.fragmentShader.includes('normal=normalize(normal-tilt);') && shader.fragmentShader.includes('outgoingLight *= 1.0 - 0.80*gap;'), kind); continue; }
    assert.deepEqual(shader.uniforms.handleCups.value.toArray(), [pulls.at[0], pulls.at.at(-1), pulls.cup.y, pulls.cup.depth], kind);
    assert.deepEqual(shader.uniforms.cupSize.value.toArray(), HANDLE_CUP.half, kind);
    assert.ok(shader.fragmentShader.includes('length(vec2(max(abs(cupAt.x) - (cupSize.x - cupSize.y), 0.0), cupAt.y)) / cupSize.y') && shader.fragmentShader.includes('hollow *= hollow * (3.0 - 2.0*hollow) * smoothstep(0.86, 0.92, abs(panelPosition.x) / doorWidth) * (1.0 - smoothstep(0.2, 0.5, coarse));'), kind);
    // Nothing of the paint is touched but where a hollow is; and a hollow is in its own shade.
    assert.ok(shader.fragmentShader.includes('if (dot(tilt, tilt) > 0.0) normal = normalize(normal - tilt);') && shader.fragmentShader.includes('outgoingLight *= (1.0 - 0.80*gap) * (1.0 - 0.3*hollow);'), kind);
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
/** And back: the sums the paint's shader does (`unrounded`, in Finishes.js), step for step. */
function unrounded(k, x, zAt) {
  const from = k.L / 2 - ROUNDING.reach, along = Math.abs(zAt) - from;
  const swept = ROUNDING.sweep * x * x / (k.W / 2) ** 2;
  let e = unit(along / ROUNDING.reach);
  for (let i = 0; i < 3; i++) {
    const tuck = 1 - ROUNDING.tuck * e * e;
    const back = e * e / (tuck * tuck), rate = 2 * e / (tuck * tuck) + 4 * ROUNDING.tuck * e ** 3 / tuck ** 3;
    e = unit(e - (ROUNDING.reach * e - swept * back - along) / (ROUNDING.reach - swept * rate));
  }
  const tuck = 1 - ROUNDING.tuck * e * e;
  return [x / tuck, zAt + Math.sign(zAt) * swept * e * e / (tuck * tuck)];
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

test('a bonnet is cut in every car, pickup and van, and a boot lid in a saloon’s, with room round each', () => {
  for (const kind of CAR_KINDS) {
    const k = KINDS[kind], lids = lidLines(k);
    // (A bus and a truck have their own models, and the curb wagon is as its photograph has it.)
    if (k.bus || k.box || kind === 'curbWagon') { assert.equal(lids, null, kind); continue; }
    const half = k.L / 2, { bonnet, tail } = lids;
    assert.ok([...Object.values(bonnet), ...Object.values(tail ?? {})].every(Number.isFinite), kind);
    // The bonnet: between the wings (the skin rolls over into them from 0.9 of the way out),
    // from the foot of the screen to just behind the nose, and long enough to be one.
    assert.ok(bonnet.half < k.W / 2 * 0.86 && bonnet.half > k.W / 2 * 0.7, `${kind}: ${bonnet.half.toFixed(2)} wide a side`);
    assert.equal(bonnet.cowl, half - k.cowl);
    assert.ok(bonnet.lead < half - 0.08 && bonnet.lead > half - 0.25 && bonnet.lead - bonnet.cowl > 0.6, `${kind}: a bonnet ${(bonnet.lead - bonnet.cowl).toFixed(2)} long`);
    assert.ok(bonnet.floor < k.nose - 0.1, kind);
    // A van's nose is short and falls away steeply: its bonnet stops further back than a car's.
    assert.equal(bonnet.lead, half - (k.van ? 0.17 : 0.14), kind);
    // A hatch's tailgate, a pickup's and a van's doors are in their models already: no second line round them.
    assert.equal(tail === null, Boolean(k.hatch || k.pickup || k.van), `${kind}: ${tail ? 'a boot lid' : 'no boot lid'}`);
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
    // Out and back, over both ends and right out to the flanks: within a millimetre.
    let off = 0;
    for (const end of [-1, 1]) for (const x0 of span(-k.W / 2 * 1.04, k.W / 2 * 1.04, 43)) for (const z0 of span(k.L / 2 - 1.2, k.L / 2 + 0.03, 60)) {
      const [x, z] = unrounded(k, ...rounded(k, x0, end * z0));
      off = Math.max(off, Math.abs(x - x0), Math.abs(z - end * z0));
    }
    assert.ok(off < 0.001, `${kind}: off by ${(off * 1000).toFixed(2)} mm`);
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
      // (A van's is all on the slope of its nose, short of the brow it falls away from over the grille.)
      assert.ok(hit?.object === paint && hit.face.normal.y > (k.van ? 0.8 : 0.3), `${kind}: the bonnet’s line at ${x.toFixed(2)}, ${z.toFixed(2)} is on ${where(hit)}`);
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
        // (The bonnet's sides end at the foot of the screen. What stands on that foot, as the painted
        // frame of a van's screen does, is touched by their ends and not crossed.)
        if (edges.bonnet < STEP / 2 && edges.z0 > bonnet.cowl + 0.005) crossed[0] = true;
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
    // (A van's nose is a few flat panels, where a car's is lofted from many.)
    assert.ok(onBonnet > (k.van ? 20 : 60) && (onLid > 40) === Boolean(tail) && (onLid > 0) === Boolean(tail), `${kind}: its lines cross ${onBonnet} and ${onLid} triangles`);
  }
});

// ------------------------------------------------------------------ the seams of a flank

const seamed = CAR_KINDS.filter((kind) => seamLines(KINDS[kind], lampSpans(KINDS[kind])));
const smooth = (from, to, v) => { const t = unit((v - from) / (to - from)); return t * t * (3 - 2 * t); };
/** Whether a kind's rear seam passes under its tail lamp (and so runs on to its boot lid) instead of into it. */
const underLamp = (k) => { const spans = lampSpans(k), { tail } = seamLines(k, spans); return Boolean(tail) && tail[3] < spans.tail[0]; };
/**
 * How far a place on the paint is from each seam of a flank, as the shader has it (Infinity: no
 * part of that seam), and how far along a bumper's it is.
 */
function seamEdges(k, seams, p) {
  const [x0, z0] = unrounded(k, p.x, p.z);
  const off = (seam, stop) => {
    if (!seam) return [Infinity, 0];
    const [az, ay, bz, by] = seam, len = Math.hypot(bz - az, by - ay);
    const along = ((z0 - az) * (bz - az) + (p.y - ay) * (by - ay)) / len;
    const drawn = along >= 0 && along <= len + 0.05 && Math.abs(x0) >= stop;
    return [drawn ? Math.abs((z0 - az) * (by - ay) - (p.y - ay) * (bz - az)) / len : Infinity, along];
  };
  const [nose, noseAlong] = off(seams.nose, seams.ends[0]), [tail, tailAlong] = off(seams.tail, seams.ends[1]);
  const flank = smooth(0.82, 0.91, Math.abs(x0) / (k.W / 2)) > 0.5;
  return {
    x0, z0, nose, noseAlong, tail, tailAlong,
    sill: seams.sill && flank && z0 >= seams.sill[0] && z0 <= seams.sill[1] ? Math.abs(p.y - seams.sill[2]) : Infinity,
  };
}
/**
 * How far a seam [z, y, z, y] passes from a box [z, z, y, y]: the least of it, tried every
 * centimetre. `swept` takes a place along the seam to where it is on the car.
 */
function seamToBox([az, ay, bz, by], [z0, z1, y0, y1], swept) {
  let least = Infinity;
  const n = Math.ceil(Math.hypot(bz - az, by - ay) / 0.01);
  for (let i = 0; i <= n; i++) {
    const z = swept(az + (bz - az) * i / n), y = ay + (by - ay) * i / n;
    least = Math.min(least, Math.hypot(Math.max(z0 - z, 0, z - z1), Math.max(y0 - y, 0, y - y1)));
  }
  return least;
}

test('lamps stand where lampSpans says: the heights a bumper’s seam is aimed at are the built lamps’ own', () => {
  for (const kind of seamed) {
    const k = KINDS[kind], spans = lampSpans(k), trim = makeCar(0, { kind }).obj.getObjectByName('trim');
    // (The dark panel at the back of each cluster is its whole outline. A round lamp's flasher
    // has a surround of its own beside it, which hangs a few millimetres lower.)
    const heights = (points) => [Math.min(...points.map((p) => p.y)), Math.max(...points.map((p) => p.y))];
    const head = heights(tinted(trim, '#171c21').filter((p) => p.z > k.L / 2 - 0.5));
    assert.ok(head[0] < spans.head[0] + 0.002 && head[0] > spans.head[0] - 0.008 && Math.abs(head[1] - spans.head[1]) < 0.002, `${kind}: headlamps from ${head.map((v) => v.toFixed(3))}, not ${spans.head.map((v) => v.toFixed(3))}`);
    // Each begins a little way in from the side of the car.
    for (const lamp of [spans.head, spans.tail]) assert.ok(lamp[2] >= 0.03 && lamp[2] < 0.13, `${kind}: a lamp ${lamp[2]} in from the side`);
    if (k.pickup) continue; // (its tail lamps are its own, on the ends of its bed)
    const tail = heights(tinted(trim, '#4a0c12').filter((p) => p.z < -k.L / 2 + 0.5));
    assert.ok(Math.abs(tail[0] - spans.tail[0]) < 0.002 && Math.abs(tail[1] - spans.tail[1]) < 0.002, `${kind}: tail lamps from ${tail.map((v) => v.toFixed(3))}, not ${spans.tail.map((v) => v.toFixed(3))}`);
  }
});

test('each bumper’s seam runs from its wheel opening to its lamp, or under it to the boot lid or across under a van’s doors, near level and clear of the flap; the sill’s from one opening to the other', () => {
  for (const kind of CAR_KINDS) {
    const k = KINDS[kind], spans = lampSpans(k), seams = seamLines(k, spans);
    // (A bus and a truck have their own models; the curb wagon is as its photograph has it, and
    // the driverless car's flanks are taken up with its sensors.)
    if (k.bus || k.box || k.autonomous || kind === 'curbWagon') { assert.equal(seams, null, kind); continue; }
    const half = k.L / 2, wide = k.W / 2, [zf, zr] = axles(k), R = k.r + 0.05;
    const flap = fuelDoor(k), [flapLong, flapHigh] = flapHalf(k), markers = sideMarkers(k), lid = lidLines(k).tail;
    // All as they are on the car, its ends rounded off: the paint draws the flap there, and the
    // little lamps and the seams are swept round with the body. (A van has no lamp on its rear quarters.)
    const swept = (z0) => rounded(k, wide, z0)[1];
    const boxes = [
      [flap[0] - flapLong, flap[0] + flapLong, flap[1] - flapHigh, flap[1] + flapHigh],
      [swept(markers.front[0] - 0.035), swept(markers.front[0] + 0.035), markers.front[1] - 0.0175, markers.front[1] + 0.0175],
      !k.van && [swept(markers.rear[0] - 0.045), swept(markers.rear[0] + 0.045), markers.rear[1] - 0.0175, markers.rear[1] + 0.0175],
    ].filter(Boolean);
    assert.equal(seams.tail === null, Boolean(k.pickup), `${kind}: a rear bumper’s seam`);
    for (const [seam, stop, axle, towards, lamp, name] of [[seams.nose, seams.ends[0], zf, 1, spans.head, 'front'], [seams.tail, seams.ends[1], zr, -1, spans.tail, 'rear']]) {
      if (!seam) { assert.equal(stop, 0, kind); continue; }
      const [az, ay, bz, by] = seam;
      assert.ok([...seam, stop].every(Number.isFinite), `${kind}: ${seam}`);
      // From the edge of the opening, on its shoulder and on the side towards that end of the car, to the corner.
      const up = Math.atan2(ay - k.r, (az - axle) * towards) * 180 / Math.PI;
      assert.ok(Math.abs(Math.hypot(az - axle, ay - k.r) - R) < 1e-9 && up > 10 - 1e-6 && up < 60 + 1e-6, `${kind}: the ${name} seam leaves the opening ${up.toFixed(0)}° up`);
      assert.equal(bz, towards * half);
      const under = by < lamp[0];
      // Three saloons have the flap beside the tail lamp, and a van's lamps are columns beside
      // its doors, over its bumper: only their rear seams pass under.
      assert.equal(under, towards < 0 && (Boolean(k.van) || ['compact', 'fastback', 'coupe'].includes(kind)), `${kind}: the ${name} seam ends at ${by.toFixed(3)}, the lamp is ${lamp.map((v) => v.toFixed(3))}`);
      if (k.van && under) {
        // A van's rear bumper is what its back doors shut down on to: its edge is level at their
        // foot, well under the lamps and the flap, and runs the whole width of the tail between
        // the plate's pocket (0.105 either way of the plate's middle) and the underside.
        assert.equal(ay, by);
        assert.equal(by, backDoorFoot(k));
        assert.equal(stop, 0);
        assert.ok(by < lamp[0] - 0.15 && by < flap[1] - flapHigh - 0.15, `${kind}: the rear seam is at ${by.toFixed(3)}, the lamp from ${lamp[0].toFixed(3)}, the flap from ${(flap[1] - flapHigh).toFixed(3)}`);
        assert.ok(by < tailPlate(k) - 0.105 - 0.03 && by > k.clr + 0.2, `${kind}: the rear seam is at ${by.toFixed(3)}, the plate’s pocket from ${(tailPlate(k) - 0.105).toFixed(3)}`);
      } else if (!under) {
        // Into the lamp, not at its very top or bottom, and it stops under the lamp's edge.
        assert.ok(by > lamp[0] + 0.01 - 1e-9 && by < lamp[1] - (lamp[1] - lamp[0]) * 0.15, `${kind}: the ${name} seam ends at ${by.toFixed(3)}, the lamp is ${lamp.map((v) => v.toFixed(3))}`);
        assert.ok(stop < wide - lamp[2] - 0.015 && stop > wide - lamp[2] - 0.16 && stop > wide * 0.7, `${kind}: the ${name} seam stops ${(wide - stop).toFixed(3)} in from the side, the lamp begins ${lamp[2]} in`);
      } else {
        // Under the lamp because the flap is in the way of it: the flap's foot is no higher than the lamp's.
        assert.ok(flap[1] - 0.062 - 0.035 < lamp[0] + 0.01, kind);
        assert.ok(by < lamp[0] - 0.04 && by > lamp[0] - 0.13, `${kind}: the rear seam passes ${(lamp[0] - by).toFixed(3)} under the lamp`);
        // And on to the side of the boot lid, well clear of the lid's corners.
        assert.equal(stop, lid.half);
        assert.ok(by > lid.low + 0.1 && by < lid.high - 0.1, `${kind}: it meets the lid at ${by.toFixed(3)}, the lid is from ${lid.low.toFixed(3)} to ${lid.high.toFixed(3)}`);
      }
      // Long enough to be seen, and never steep: a front one, and one that passes under, are all but level.
      const run = Math.abs(bz - az), climb = Math.atan2(by - ay, run) * 180 / Math.PI;
      assert.ok(run > 0.35 && climb > -3 && climb < (towards > 0 ? 10 : under ? 3 : 15), `${kind}: the ${name} seam is ${run.toFixed(2)} long and climbs ${climb.toFixed(0)}°`);
      for (const box of boxes) assert.ok(seamToBox(seam, box, swept) > 0.03, `${kind}: the ${name} seam passes ${(seamToBox(seam, box, swept) * 100).toFixed(1)} cm from ${box.map((v) => v.toFixed(2))}`);
    }
    // The sill: at the foot of the doors, from the edge of one opening to the edge of the other;
    // none where a moulding lies along it.
    assert.equal(seams.sill === null, k.lights === 'suv' || Boolean(k.pickup), `${kind}: a sill’s seam`);
    if (!seams.sill) continue;
    const [from, to, y] = seams.sill;
    assert.equal(y, doorFoot(k));
    for (const [end, axle] of [[from, zr], [to, zf]]) {
      const out = Math.abs(end - axle);
      assert.ok(Math.abs((y <= k.r ? out : Math.hypot(out, y - k.r)) - R) < 1e-9, `${kind}: the sill’s seam ends ${out.toFixed(3)} from an axle`);
    }
    assert.ok(from > zr && to < zf && to - from > 1.5, kind);
    const doors = doorLines(k);
    // (A minivan's front door shuts on the wheel opening itself. A van's cab is over its front
    // wheels: its door's leading edge comes down on to the top of the opening, ahead of the
    // axle, and the sill ends under the door.)
    const cabOver = doors.front > zf;
    assert.equal(cabOver, Boolean(k.van), `${kind}: its front door’s leading edge is ${(doors.front - zf).toFixed(2)} from the axle`);
    assert.ok((cabOver ? doors.front < zf + R : to > doors.front - 0.04) && from < Math.min(doors.rear, doors.pillar), `${kind}: it runs the length of the doors`);
  }
});

test('the seams of a flank are on its paint, where it is seen, and on nothing that does not face out sideways but the corner they end round', () => {
  const ray = new Raycaster();
  for (const kind of seamed) {
    const k = KINDS[kind], seams = seamLines(k, lampSpans(k)), half = k.L / 2, wide = k.W / 2;
    const car = makeCar(0, { kind });
    car.obj.updateMatrixWorld(true);
    const meshes = drawn(car, 0), paint = car.obj.getObjectByName('paint');
    const where = (hit) => (hit ? `${hit.object.name} at ${hit.point.toArray().map((v) => v.toFixed(2))}` : 'nothing');
    // Looked at from each side: a few places along each seam, clear of its ends (a pickup's
    // arches have flares round them, and the corner is the lamp's).
    const places = [];
    for (const [name, seam] of [['nose', seams.nose], ['tail', seams.tail]]) {
      if (!seam) continue;
      const [az, ay, bz, by] = seam, len = Math.hypot(bz - az, by - ay);
      for (const along of span(0.2, len - 0.08, 5)) places.push([name, az + (bz - az) * along / len, ay + (by - ay) * along / len]);
    }
    if (seams.sill) for (const z0 of span(seams.sill[0] + 0.08, seams.sill[1] - 0.08, 9)) places.push(['sill', z0, seams.sill[2]]);
    for (const side of [-1, 1]) for (const [name, z0, y] of places) {
      const [, z] = rounded(k, side * wide, z0);
      ray.set(new Vector3(side * 3, y, z), new Vector3(-side, 0, 0));
      const hit = ray.intersectObjects(meshes, false)[0];
      assert.ok(hit?.object === paint && hit.face.normal.x * side > 0.4, `${kind}: the ${name} seam at ${z0.toFixed(2)}, ${y.toFixed(2)} is on ${where(hit)}`);
      // (Aimed at as if the body were only rounded off; its panels are pressed in and out as
      // well, so the paint's own line is an inch off at the most, where a seam climbs.)
      const edges = seamEdges(k, seams, hit.point);
      assert.ok(edges[name] < 0.025, `${kind}: and the paint draws the ${name} seam there: ${edges[name].toFixed(3)} off`);
    }
    // A van's rear seam, looked at from behind: it runs the whole width of the tail, on paint
    // that is seen, and the line between the two doors comes down to it and no further (the
    // paint draws that too: backDoors).
    if (k.van) {
      const y = seams.tail[3];
      assert.ok(underLamp(k), kind);
      for (const side of [-1, 1]) for (const x0 of span(0.05, wide - 0.1, 9)) {
        const [x, z] = rounded(k, side * x0, -half);
        ray.set(new Vector3(x, y, z - 2), new Vector3(0, 0, 1));
        const hit = ray.intersectObjects(meshes, false)[0];
        assert.ok(hit?.object === paint && hit.face.normal.z < -0.4, `${kind}: the rear seam ${x0.toFixed(2)} out across the tail is on ${where(hit)}`);
        const edges = seamEdges(k, seams, hit.point);
        assert.ok(edges.tail < 0.015, `${kind}: and the paint draws it there: ${edges.tail.toFixed(3)} off`);
      }
      const between = (dy) => { ray.set(new Vector3(0, y + dy, -half - 2), new Vector3(0, 0, 1)); return ray.intersectObjects(meshes, false)[0]; };
      assert.ok(between(0.02)?.object === paint && between(-0.02)?.object === paint, `${kind}: over the seam between the doors is ${where(between(0.02))}, under it ${where(between(-0.02))}`);
      assert.ok(backDoorEdges(k, backDoors(k), between(0.02).point).split < 1e-6 && backDoorEdges(k, backDoors(k), between(-0.02).point).split === Infinity, kind);
    }
    // A saloon's rear seam that passes under its lamp, looked at from behind: it runs on across
    // the tail, on paint that is seen, as far as the side of the boot lid and no further.
    if (underLamp(k) && !k.van) {
      const y = seams.tail[3], stop = seams.ends[1], lid = lidLines(k).tail;
      for (const side of [-1, 1]) {
        for (const x0 of span(stop + 0.02, wide - 0.1, 5)) {
          const [x, z] = rounded(k, side * x0, -half);
          ray.set(new Vector3(x, y, z - 2), new Vector3(0, 0, 1));
          const hit = ray.intersectObjects(meshes, false)[0];
          assert.ok(hit?.object === paint && hit.face.normal.z < -0.4, `${kind}: the rear seam ${x0.toFixed(2)} out across the tail is on ${where(hit)}`);
          const edges = seamEdges(k, seams, hit.point);
          assert.ok(edges.tail < 0.015, `${kind}: and the paint draws it there: ${edges.tail.toFixed(3)} off`);
        }
        // Where it stops, the lid's own shut line is: the one runs into the other.
        const [x, z] = rounded(k, side * stop, -half);
        ray.set(new Vector3(x, y, z - 2), new Vector3(0, 0, 1));
        const hit = ray.intersectObjects(meshes, false)[0];
        assert.ok(hit?.object === paint && lidEdges(k, lidLines(k), hit.point).tail < 0.012, `${kind}: the rear seam stops on ${where(hit)}, ${hit ? lidEdges(k, lidLines(k), hit.point).tail.toFixed(3) : '?'} from the lid’s line`);
        // And inside the lid there is none of it.
        const [xi, zi] = rounded(k, side * (lid.half - 0.05), -half);
        ray.set(new Vector3(xi, y, zi - 2), new Vector3(0, 0, 1));
        const inside = ray.intersectObjects(meshes, false)[0];
        assert.ok(inside?.object === paint && seamEdges(k, seams, inside.point).tail === Infinity, `${kind}: the rear seam goes on into the lid at ${where(inside)}`);
      }
    }

    // Nowhere else: whatever paint a seam crosses faces out sideways, or is the bit of the nose
    // or the tail that it runs on round the corner over. (The bead on the edge of a wheel
    // opening turns under where a seam begins, and a level seam leaves the shoulder of the
    // opening at a slant: the first two inches are not looked at. A van's side is a flat sheet
    // with its edges turned in, eight centimetres of them, round its wheel openings too: there
    // the sheet is turning to face the wheel, for six inches of a seam that leaves it level,
    // and at its ends its corners begin that much further in.)
    const at = paint.geometry.attributes.position, shaded = paint.geometry.attributes.normal;
    const [a, b, c, lie, p, corners] = [0, 0, 0, 0, 0, 0].map(() => new Vector3());
    const STEP = 0.025, crossed = { nose: 0, tail: 0, sill: 0 };
    const lip = k.van ? 0.16 : 0.05, sillLip = k.van ? 0.12 : 0.03, corner = k.van ? 0.09 : 0.06;
    for (let i = 0; i < at.count; i += 3) {
      a.fromBufferAttribute(at, i);
      b.fromBufferAttribute(at, i + 1);
      c.fromBufferAttribute(at, i + 2);
      if (Math.min(a.y, b.y, c.y) > k.belt) continue;
      lie.crossVectors(b.clone().sub(a), c.clone().sub(a));
      const longest = Math.max(a.distanceTo(b), b.distanceTo(c), c.distanceTo(a));
      // (A sliver, under a thirtieth as wide as it is long, has no lie of its own to speak of.
      // A van's flat side is cut into such, a metre long, and its rounding twists them: a
      // sliver faces the way it is shaded, which is the way its corners do.)
      if (lie.length() < longest * longest / 30) {
        lie.set(0, 0, 0);
        for (let j = 0; j < 3; j++) lie.add(corners.fromBufferAttribute(shaded, i + j));
      }
      lie.normalize();
      const n = Math.min(40, Math.ceil(longest / STEP));
      const on = new Set();
      for (let u = 0; u <= n; u++) for (let v = 0; v <= n - u; v++) {
        p.copy(a).addScaledVector(b, u / n).addScaledVector(a, -u / n).addScaledVector(c, v / n).addScaledVector(a, -v / n);
        const edges = seamEdges(k, seams, p);
        if (edges.nose < STEP / 2 && edges.noseAlong > lip) on.add('nose');
        if (edges.tail < STEP / 2 && edges.tailAlong > lip) on.add('tail');
        if (edges.sill < STEP / 2 && edges.z0 > seams.sill[0] + sillLip && edges.z0 < seams.sill[1] - sillLip) on.add('sill');
        if (on.size && !(Math.abs(lie.x) > 0.25 || Math.abs(edges.z0) > half - corner)) assert.fail(`${kind}: the ${[...on]} seam crosses paint at ${p.toArray().map((v) => v.toFixed(2))} that faces ${lie.toArray().map((v) => v.toFixed(2))}, ${(half - Math.abs(edges.z0)).toFixed(3)} from the end`);
      }
      for (const name of on) crossed[name]++;
    }
    for (const name of ['nose', 'tail', 'sill']) assert.equal(crossed[name] > 20, Boolean(seams[name]), `${kind}: the ${name} seam crosses ${crossed[name]} triangles`);
  }
});

test('the little lamps on the flanks are where they were, but for a city car’s, and none is over a wheel opening', () => {
  for (const kind of CAR_KINDS) {
    const k = KINDS[kind];
    if (k.bus || k.box) continue;
    const half = k.L / 2, { front, rear } = sideMarkers(k);
    assert.ok(front[1] === k.clr + 0.3 && rear[1] === k.clr + 0.3, kind);
    assert.equal(Math.abs(front[0] - (half - 0.35)) < 1e-12 && Math.abs(rear[0] - (-half + 0.36)) < 1e-12, kind !== 'cityCar', `${kind}: at ${front[0].toFixed(3)} and ${rear[0].toFixed(3)}`);
    // Clear of the openings and still on the car.
    const [zf, zr] = axles(k), R = k.r + 0.05;
    for (const [[z, y], long, axle] of [[front, 0.035, zf], [rear, 0.045, zr]]) {
      for (const dz of [-long, long]) for (const dy of [-0.0175, 0.0175]) assert.ok(Math.hypot(z + dz - axle, y + dy - k.r) > R + 0.01, `${kind}: the lamp at ${z.toFixed(2)} is ${(Math.hypot(z + dz - axle, y + dy - k.r) - R).toFixed(3)} off the opening`);
      assert.ok(Math.abs(z) + long < half - 0.1, `${kind}: and ${(half - Math.abs(z) - long).toFixed(2)} from the end`);
    }
    if (k.van) continue;
    // And the car is built with them there: its lamps have corners at both, on both flanks.
    const lamps = makeCar(0, { kind }).obj.getObjectByName('lamps').geometry.attributes.position;
    for (const [[z0, y], name] of [[front, 'repeater'], [rear, 'marker']]) {
      // (A pickup's and the curb wagon's rear lamps are their own, round the corner.)
      if (name === 'marker' && (k.pickup || kind === 'curbWagon')) continue;
      for (const side of [-1, 1]) {
        const [x, z] = rounded(k, side * k.W / 2, z0);
        let near = Infinity;
        for (let i = 0; i < lamps.count; i++) near = Math.min(near, Math.hypot(lamps.getX(i) - x, lamps.getY(i) - y, lamps.getZ(i) - z));
        assert.ok(near < 0.08, `${kind}: no ${name} within ${near.toFixed(2)} of ${[x, y, z].map((v) => v.toFixed(2))}`);
      }
    }
  }
});

// ------------------------------------------------------------------ the joints of a roof

/** How far a place on the paint is from a joint of the roof, as the shader has it (Infinity: no part of one). */
function roofEdge(k, roof, p) {
  if (p.z < roof.from || p.z > roof.to || p.y < roof.floor) return Infinity;
  const [x0] = unrounded(k, p.x, p.z);
  const lean = 1 - tumblehome(k) * unit((p.y - k.belt) / (k.H - k.belt));
  return Math.abs(Math.abs(x0) / lean - roof.out);
}

test('a roof has a joint along each edge of it, as long as the roof and in from its edge; a roof with bars on it has none', () => {
  // (The bars lie where the joints are. These are the kinds that have them.)
  assert.deepEqual(CAR_KINDS.filter((kind) => railed(KINDS[kind])).sort(), ['suv', 'suvL', 'wagon']);
  for (const kind of CAR_KINDS) {
    const k = KINDS[kind], roof = roofLines(k), half = k.L / 2;
    // (A bus, a truck and a van have their own models, and the curb wagon is as its photograph has it.)
    assert.equal(roof === null, Boolean(k.bus || k.box || k.van || kind === 'curbWagon' || railed(k)), kind);
    if (!roof) continue;
    assert.ok(Object.values(roof).every(Number.isFinite), kind);
    // In line with the sides of the screens: inside the edge of the greenhouse, by the width of a pillar.
    const edge = GREENHOUSE.width * k.W / 2;
    assert.ok(Math.abs(roof.out - edge * GREENHOUSE.pane) < 1e-12, kind);
    assert.ok(edge - roof.out > 0.06 && edge - roof.out < 0.12, `${kind}: ${(edge - roof.out).toFixed(3)} in from the edge`);
    // From the head of the windscreen, which is between the cowl and the roof proper, to the
    // head of the rear screen, which is behind the roof; or to a tailgate's lip, which is over
    // the end of it.
    assert.ok(roof.to < half - k.cowl - 0.3 && roof.to > half - k.roofF, `${kind}: its front end at ${roof.to.toFixed(2)}`);
    // (Places along the car as they are on it: a roof that runs on to the tail is swept round with it.)
    const rear = half - k.roofR, swept = (z0) => rounded(k, roof.out, z0)[1];
    assert.ok(k.hatch ? roof.from > swept(rear + 0.02) && roof.from < swept(rear + 0.12) : roof.from < swept(rear - GREENHOUSE.rear[0]) && roof.from > swept(rear - 0.3), `${kind}: its rear end at ${roof.from.toFixed(2)}, the roof’s at ${swept(rear).toFixed(2)}`);
    assert.ok(roof.to - roof.from > 1, `${kind}: ${(roof.to - roof.from).toFixed(2)} long`);
    // Nothing of it below the roof: the floor is under the screens' heads and well over the belt.
    assert.ok(roof.floor < k.H - Math.max(GREENHOUSE.front[1], GREENHOUSE.rear[1]) - 0.04 && roof.floor > k.belt + 0.1, `${kind}: nothing under ${roof.floor.toFixed(2)}`);
  }
});

test('the joints of a roof are on its paint, in line with the sides of its screens, and on nothing but the roof', () => {
  const ray = new Raycaster();
  const down = new Vector3(0, -1, 0);
  for (const kind of CAR_KINDS) {
    const k = KINDS[kind], roof = roofLines(k);
    if (!roof) continue;
    const car = makeCar(0, { kind });
    car.obj.updateMatrixWorld(true);
    const paint = car.obj.getObjectByName('paint'), glass = car.obj.getObjectByName('glass');
    // (A driverless car carries its sensors over the middle of its roof, and a working pickup
    // its ladders: what is looked for is the roof under them, so only the paint is asked.)
    const onto = (x, z) => { ray.set(new Vector3(x, k.H + 1, z), down); return ray.intersectObject(paint, false)[0]; };
    /** Where across the car, at a place along it, the paint draws the joint: found by looking. */
    const joint = (side, z) => {
      let best = null;
      for (let x = roof.out * 0.7; x < roof.out; x += 0.002) {
        const hit = onto(side * x, z);
        const off = hit ? roofEdge(k, roof, hit.point) : Infinity;
        if (!best || off < best.off) best = { hit, off };
      }
      return best;
    };
    for (const side of [-1, 1]) {
      const heights = [];
      for (const z of span(roof.from + 0.04, roof.to - 0.04, 9)) {
        const { hit, off } = joint(side, z);
        assert.ok(off < 0.002, `${kind}: no joint at ${z.toFixed(2)} along: ${off.toFixed(4)} off at the nearest`);
        // On the top of the roof, where it begins to roll over into the side (or, at an end, on
        // the strip of it that slopes down to the head of a screen).
        assert.ok(hit.face.normal.y > 0.6 && Math.abs(hit.face.normal.x) < 0.3 && hit.point.y > roof.floor + 0.05, `${kind}: the joint at ${hit.point.toArray().map((v) => v.toFixed(2))} is on paint that faces ${hit.face.normal.toArray().map((v) => v.toFixed(2))}`);
        // And narrower than the greenhouse was at the sills by its lean: less the rounding of a
        // tail, or a little wider over the head of a screen, where the roof is lower and leans less.
        const out = Math.abs(hit.point.x) / (roof.out * (1 - tumblehome(k)));
        assert.ok(out > 1 - ROUNDING.tuck - 0.01 && out < 1.05, `${kind}: the joint is ${Math.abs(hit.point.x).toFixed(3)} out at ${z.toFixed(2)} along`);
        heights.push(hit.point.y);
      }
      // Its front end is at the head of the windscreen's glass, at the glass's corner: the
      // nearest of the glass to it is an inch away at the most, and no further out than it.
      const at = glass.geometry.attributes.position, v = new Vector3();
      const corner = (end) => {
        const { hit } = joint(side, end);
        let near = Infinity, where = null;
        for (let i = 0; i < at.count; i++) {
          v.fromBufferAttribute(at, i);
          if (v.distanceTo(hit.point) < near) { near = v.distanceTo(hit.point); where = v.clone(); }
        }
        return { near, where, hit };
      };
      const front = corner(roof.to - 0.005);
      assert.ok(front.near < 0.03 && Math.abs(front.where.x) < Math.abs(front.hit.point.x) + 0.012, `${kind}: the joint’s front end is ${front.near.toFixed(3)} from the windscreen’s corner at ${front.where.toArray().map((n) => n.toFixed(2))}`);
      if (!k.hatch) {
        // A saloon's rear end, and a pickup's, likewise at the head of the rear screen. (The
        // back of a pickup's cab is upright, so its screen's corner is under the end, not behind it.)
        const back = corner(roof.from + 0.005);
        assert.ok(back.near < 0.045 && Math.abs(back.where.x) < Math.abs(back.hit.point.x) + 0.012, `${kind}: the joint’s rear end is ${back.near.toFixed(3)} from the rear screen’s corner at ${back.where.toArray().map((n) => n.toFixed(2))}`);
      } else {
        // Over a tailgate there is a lip, which stands up off the roof: the joint stops short
        // of it, by an inch or so.
        const roofAt = onto(joint(side, roof.from + 0.02).hit.point.x, roof.from + 0.02).point.y;
        let lip = null;
        for (let back = 0; back < 0.15 && lip === null; back += 0.005) {
          const hit = onto(joint(side, roof.from + 0.02).hit.point.x, roof.from - back);
          if (hit && hit.point.y > roofAt + 0.012) lip = back;
        }
        assert.ok(lip !== null && lip > 0.004 && lip < 0.06, `${kind}: the lip begins ${lip === null ? 'nowhere' : lip.toFixed(3)} behind the joint’s end`);
      }
    }

    // Nowhere else: whatever paint a joint crosses is the top of the roof, or the strip of it
    // over the head of a screen, which slopes as the screen does, a pickup's steeply. (A pillar comes up to each
    // end of a joint at a corner: the last centimetre of each end is not looked at.)
    const at = paint.geometry.attributes.position;
    const [a, b, c, lie, p] = [0, 0, 0, 0, 0].map(() => new Vector3());
    let crossed = 0;
    for (let i = 0; i < at.count; i += 3) {
      a.fromBufferAttribute(at, i);
      b.fromBufferAttribute(at, i + 1);
      c.fromBufferAttribute(at, i + 2);
      if (Math.max(a.y, b.y, c.y) < roof.floor) continue;
      lie.crossVectors(b.clone().sub(a), c.clone().sub(a)).normalize();
      const n = Math.min(60, Math.ceil(Math.max(a.distanceTo(b), b.distanceTo(c), c.distanceTo(a)) / 0.01));
      let on = false;
      for (let u = 0; u <= n && !on; u++) for (let w = 0; w <= n - u && !on; w++) {
        p.copy(a).addScaledVector(b, u / n).addScaledVector(a, -u / n).addScaledVector(c, w / n).addScaledVector(a, -w / n);
        on = roofEdge(k, roof, p) < 0.004 && p.z > roof.from + 0.01 && p.z < roof.to - 0.01;
      }
      if (!on) continue;
      crossed++;
      assert.ok(lie.y > 0.5 && Math.abs(lie.x) < 0.3 && Math.min(a.y, b.y, c.y) > roof.floor + 0.03, `${kind}: a joint of the roof crosses paint at ${p.toArray().map((n) => n.toFixed(2))} that faces ${lie.toArray().map((n) => n.toFixed(2))}`);
    }
    assert.ok(crossed >= 8, `${kind}: the joints cross ${crossed} triangles of the roof`);
  }
});

// ------------------------------------------------------------------ the pulls of the doors

/** How far into a hollow a place on the paint is, as the shader has it close to: nought outside one, one along its middle. */
function hollowAt(k, pulls, p) {
  const [long, high] = pulls.cup.half;
  const along = Math.min(...pulls.at.map((z) => Math.abs(p.z - z)));
  const t = 1 - Math.min(Math.hypot(Math.max(along - (long - high), 0), p.y - pulls.cup.y) / high, 1);
  return t * t * (3 - 2 * t) * smooth(0.86, 0.92, Math.abs(p.x) / (k.W / 2));
}

/** How far apart two boxes are, each [z0, z1, y0, y1] (nought: they touch or overlap). */
const apart = (a, b) => Math.hypot(Math.max(0, a[0] - b[1], b[0] - a[1]), Math.max(0, a[2] - b[3], b[2] - a[3]));

test('each door has a pull, ahead of the edge it opens at, and the hollow behind it has room on its own door', () => {
  const [long, high] = HANDLE_CUP.half;
  assert.ok(long > 0.09 + 0.02 && high > 0.0175 + HANDLE_CUP.drop + 0.015, 'a hollow shows all round its pull, which is 18 cm by 3.5');
  assert.ok(HANDLE_CUP.depth < high / 3 && HANDLE_CUP.flush < HANDLE_CUP.depth && HANDLE_CUP.flush > 0, 'and is shallow, the more so behind a pull that lies flush');
  for (const kind of CAR_KINDS) {
    const k = KINDS[kind], pulls = doorHandles(k), doors = doorLines(k);
    // (A bus's and a truck's doors are their models', and the curb wagon has its own levers.)
    assert.equal(pulls === null, Boolean(k.bus || k.box || kind === 'curbWagon'), kind);
    if (!pulls) continue;
    // (One to a door: a van's load door is its second.)
    assert.equal(pulls.at.length, k.doors === 2 || k.workRack ? 1 : 2, `${kind}: ${pulls.at.length} to a side`);
    assert.ok(pulls.at.every(Number.isFinite), kind);
    assert.equal(pulls.y, k.belt - 0.09);
    assert.deepEqual(pulls.cup, { y: pulls.y - HANDLE_CUP.drop, half: HANDLE_CUP.half, depth: k.autonomous ? HANDLE_CUP.flush : HANDLE_CUP.depth });
    // Under the window sill and well up the door.
    const foot = doorFoot(k);
    assert.ok(pulls.cup.y + high < k.belt - 0.03 && pulls.cup.y - high > foot + 0.25, `${kind}: the hollows are from ${(pulls.cup.y - high).toFixed(2)} to ${(pulls.cup.y + high).toFixed(2)}`);
    pulls.at.forEach((z, i) => {
      // Its door: from the post back to the trailing edge, which leans back on its way up
      // (as the paint draws it), or from the front edge back to the post.
      for (const y of span(pulls.cup.y - high, pulls.cup.y + high, 5)) {
        const trailing = i ? doors.rear - doors.sweep * smooth(foot, k.belt, y) : doors.pillar, leading = i ? doors.pillar : doors.front;
        assert.ok(z - long > trailing + 0.04 && z + long < leading - 0.04, `${kind}: the hollow at ${z.toFixed(2)} is on a door from ${trailing.toFixed(2)} to ${leading.toFixed(2)} at ${y.toFixed(2)} up`);
        // Nearer the edge the door opens at than the one it hangs by: its trailing edge, or
        // the leading edge of one that slides back, as a van's load door does. (No kind is
        // let off: a van's cab door had its pull half way along.)
        const opens = i && (k.slider || k.van) ? leading - z : z - trailing;
        assert.ok(opens < Math.abs(leading - trailing) / 2, `${kind}: the pull at ${z.toFixed(2)} is ${opens.toFixed(2)} from the edge its door opens at`);
      }
      // On the flat of the body, where the ends have not begun to round: where the model
      // builds it is where the paint finds it.
      assert.equal(nearEnd(k, z - long) + nearEnd(k, z + long), 0, `${kind}: the pull at ${z.toFixed(2)}`);
    });
    if (pulls.at.length === 2) assert.ok(pulls.at[0] - pulls.at[1] > 2 * long + 0.2, `${kind}: its two pulls are at ${pulls.at.map((z) => z.toFixed(2))}`);
    // Clear of the filler flap, which is on the same flank.
    const [fz, fy] = fuelDoor(k), [w, h] = flapHalf(k);
    for (const z of pulls.at) assert.ok(apart([z - long, z + long, pulls.cup.y - high, pulls.cup.y + high], [fz - w, fz + w, fy - h, fy + h]) > 0.05, `${kind}: the hollow at ${z.toFixed(2)} and the flap at ${fz.toFixed(2)}`);
  }
  // The pulls that used to lie across the trailing edge of a rear door are on the door now.
  for (const kind of ['sedan', 'compact', 'sensorCar', 'fastback']) {
    const k = KINDS[kind], { pillar } = doorLines(k);
    assert.ok(doorHandles(k).at[1] > pillar - 0.75 + 0.05, `${kind}: its rear pull is at ${doorHandles(k).at[1].toFixed(2)}`);
  }
  // And the rest are where they were.
  for (const kind of ['pickup', 'suv', 'suvL', 'wagon', 'hatch']) {
    const k = KINDS[kind], { pillar, quarter } = doorLines(k);
    assert.deepEqual(doorHandles(k).at, [pillar + 0.22, quarter == null ? pillar - 0.75 : quarter + 0.2], kind);
  }
  // A door that slides is pulled back by its leading edge: its pull is across the post from the front door's.
  // A van's load door slides as well, and its cab door's pull is by the post like any front door's, not half way along.
  assert.deepEqual(CAR_KINDS.filter((name) => KINDS[name].slider || KINDS[name].van), ['van', 'minivan']);
  for (const kind of CAR_KINDS.filter((name) => KINDS[name].slider || KINDS[name].van)) {
    const { pillar } = doorLines(KINDS[kind]);
    assert.deepEqual(doorHandles(KINDS[kind]).at, [pillar + 0.22, pillar - 0.22], kind);
  }
  // Every front door's pull is as far ahead of its post as that. (A work pickup's is placed from the end of its cab.)
  for (const kind of CAR_KINDS) {
    const k = KINDS[kind], pulls = doorHandles(k);
    if (pulls && !k.workRack) assert.ok(Math.abs(pulls.at[0] - doorLines(k).pillar - 0.22) < 1e-9, `${kind}: its front pull is at ${pulls.at[0].toFixed(3)}, its post at ${doorLines(k).pillar.toFixed(3)}`);
  }
  for (const kind of CAR_KINDS.filter((name) => KINDS[name].van)) {
    const k = KINDS[kind], { rear } = doorLines(k), pulls = doorHandles(k);
    // The pull of a van's load door is on that door, under the track it slides back along, and level with the cab's.
    const track = slideTrack(k);
    assert.ok(pulls.at[1] - pulls.cup.half[0] > rear + 0.5 && pulls.cup.y + pulls.cup.half[1] < track.y - track.half - 0.1 && pulls.at[1] > track.from + 0.5, `${kind}: its load door’s pull is at ${pulls.at[1].toFixed(2)}, ${pulls.y.toFixed(2)}`);
  }
});

test('a pull stands off its door where doorHandles has it, and the hollow behind it is on the outside of that door and nowhere else', () => {
  const ray = new Raycaster();
  for (const kind of CAR_KINDS) {
    const k = KINDS[kind], pulls = doorHandles(k);
    if (!pulls) continue;
    const car = makeCar(0, { kind });
    car.obj.updateMatrixWorld(true);
    const close = drawn(car, 0), paint = car.obj.getObjectByName('paint');
    const [long, high] = pulls.cup.half;
    for (const side of [-1, 1]) {
      const from = (y, z) => { ray.set(new Vector3(side * (k.W / 2 + 0.5), y, z), new Vector3(-side, 0, 0)); return ray; };
      for (const z of pulls.at) {
        // Looking square on at the middle of a pull: it is what is seen, and the door is just behind it.
        const [pull] = from(pulls.y, z).intersectObjects(close, false);
        const [door] = from(pulls.y, z).intersectObject(paint, false);
        assert.ok(pull && pull.object !== paint && pull.object.name !== 'glass', `${kind}: at ${z.toFixed(2)} there is ${pull?.object.name} to take hold of`);
        // (A door leans out below its sill: a pull is on it along its lower edge and stands
        // off it by its own thickness and a finger's room at the most.)
        const proud = side * (pull.point.x - door.point.x);
        assert.ok(proud > 0.01 && proud < 0.036, `${kind}: the pull at ${z.toFixed(2)} stands ${proud.toFixed(3)} off its door`);
        // Its ends, 9 cm either way, are the pull's too; a hand's breadth further on there is only the door.
        // (Not assert.equal: what it would print of two meshes takes minutes.)
        for (const dz of [-0.085, 0.085]) assert.ok(from(pulls.y, z + dz).intersectObjects(close, false)[0].object !== paint, `${kind}: the pull at ${z.toFixed(2)} is 18 cm long`);
        for (const dz of [-0.105, 0.105]) assert.ok(from(pulls.y, z + dz).intersectObjects(close, false)[0].object === paint, `${kind}: the pull at ${z.toFixed(2)} is no longer than that`);
        // The hollow: all of it on the outside of the door, far enough out for the paint to
        // draw it whole. Below its middle that is the flat of the door, which faces out more
        // than any other way even where it swells towards a rear wheel; from there up it may
        // run on to the roll of the shoulder under the sill, which dips where a cab ends at
        // its bed. It is at its full depth along its middle and not there at all outside it.
        for (const dz of span(-long, long, 9)) for (const dy of span(-high, high, 5)) {
          const [hit] = from(pulls.cup.y + dy, z + dz).intersectObject(paint, false);
          assert.ok(hit && side * hit.face.normal.x > (dy < 0 ? 0.6 : 0.25) && Math.abs(hit.point.x) > 0.92 * k.W / 2, `${kind}: behind the pull at ${z.toFixed(2)}, the paint at ${hit?.point.toArray().map((n) => n.toFixed(2))} faces ${hit?.face.normal.toArray().map((n) => n.toFixed(2))}`);
          const inside = Math.hypot(Math.max(Math.abs(dz) - (long - high), 0), dy) / high;
          const deep = hollowAt(k, pulls, hit.point);
          assert.ok(inside > 1 - 1e-9 ? deep < 1e-9 : deep > 0 && deep <= 1, `${kind}: ${deep.toFixed(3)} deep at ${dz.toFixed(3)}, ${dy.toFixed(3)} from the middle of a hollow`);
          if (dy === 0 && Math.abs(dz) <= long - high) assert.ok(deep > 0.999, `${kind}: ${deep.toFixed(3)} deep along the middle`);
        }
        // More of it shows under the pull than over it.
        assert.ok(hollowAt(k, pulls, from(pulls.y - 0.03, z).intersectObject(paint, false)[0].point) > hollowAt(k, pulls, from(pulls.y + 0.03, z).intersectObject(paint, false)[0].point), kind);
      }
    }

    // Nowhere else: whatever paint is shaded as a hollow is the outside of a door, its flat or its shoulder.
    const at = paint.geometry.attributes.position;
    const [a, b, c, lie, p] = [0, 0, 0, 0, 0].map(() => new Vector3());
    let shaded = 0;
    for (let i = 0; i < at.count; i += 3) {
      a.fromBufferAttribute(at, i);
      b.fromBufferAttribute(at, i + 1);
      c.fromBufferAttribute(at, i + 2);
      if (Math.max(a.y, b.y, c.y) < pulls.cup.y - high || Math.min(a.y, b.y, c.y) > pulls.cup.y + high) continue;
      if (Math.max(Math.abs(a.x), Math.abs(b.x), Math.abs(c.x)) < 0.86 * k.W / 2) continue;
      if (Math.max(a.z, b.z, c.z) < Math.min(...pulls.at) - long || Math.min(a.z, b.z, c.z) > Math.max(...pulls.at) + long) continue;
      lie.crossVectors(b.clone().sub(a), c.clone().sub(a)).normalize();
      const n = Math.min(80, Math.ceil(Math.max(a.distanceTo(b), b.distanceTo(c), c.distanceTo(a)) / 0.008));
      let on = false;
      for (let u = 0; u <= n && !on; u++) for (let w = 0; w <= n - u && !on; w++) {
        p.copy(a).addScaledVector(b, u / n).addScaledVector(a, -u / n).addScaledVector(c, w / n).addScaledVector(a, -w / n);
        on = hollowAt(k, pulls, p) > 0.02;
      }
      if (!on) continue;
      shaded++;
      assert.ok(lie.x * Math.sign(p.x) > 0.25, `${kind}: a hollow is shaded on paint at ${p.toArray().map((n) => n.toFixed(2))} that faces ${lie.toArray().map((n) => n.toFixed(2))}`);
    }
    assert.ok(shaded >= 2 * pulls.at.length, `${kind}: ${shaded} triangles of its doors have a hollow on them`);
  }
});

// ------------------------------------------------------------------ a door that slides

/** How much of a place on the paint is inside a sliding door's track, as the shader has it close to. */
function trackAt(k, track, p) {
  const middle = (track.from + track.to) / 2, reach = (track.from - track.to) / 2 - track.half;
  const off = Math.hypot(Math.max(Math.abs(p.z - middle) - reach, 0), p.y - track.y);
  return (off < track.half ? 1 : 0) * smooth(0.84, 0.92, Math.abs(p.x) / (k.W / 2));
}

test('only a door that slides has a track: a slot in the bodywork behind it, in line with a car’s pull or half way up a van’s load door, clear of the flap, the lamp and the corner', () => {
  assert.deepEqual(CAR_KINDS.filter((kind) => KINDS[kind].slider), ['minivan']);
  for (const kind of CAR_KINDS) {
    const k = KINDS[kind], track = slideTrack(k);
    // (A van's load door slides as well.)
    assert.equal(track === null, !k.slider && !k.van, kind);
    if (!track) continue;
    assert.ok(Object.values(track).every(Number.isFinite), kind);
    const doors = doorLines(k), pulls = doorHandles(k), box = [track.to, track.from, track.y - track.half, track.y + track.half];
    // It begins just behind the door's trailing edge, at every height of it, and none of it is on the door.
    for (const y of [box[2], track.y, box[3]]) {
      const trailing = doors.rear - doors.sweep * smooth(doorFoot(k), k.belt, y);
      assert.ok(track.from < trailing - 0.015 && track.from > trailing - 0.05, `${kind}: its track begins at ${track.from.toFixed(3)}, behind a door that ends at ${trailing.toFixed(3)}`);
    }
    // It is as long as the door slides: more than half its width, and no more than its width.
    const wide = doors.pillar - (doors.rear - doors.sweep * smooth(doorFoot(k), k.belt, track.y));
    assert.ok(track.from - track.to > 0.5 * wide && track.from - track.to < wide, `${kind}: a track ${(track.from - track.to).toFixed(2)} long for a door ${wide.toFixed(2)} wide`);
    // It stops short of where the tail turns its corner.
    assert.ok(track.to >= -k.L / 2 + 0.45, `${kind}: its track ends at ${track.to.toFixed(2)}`);
    // In the flat of the side under the roll of the shoulder, in line with the pulls. A van's
    // is half way up its load door, which is as high as the van: on the side of the load, well
    // over the height of the window sills and well under the door's top.
    if (k.van) assert.ok(track.y === (doorFoot(k) + doorTop(k)) / 2 && box[2] > k.belt + 0.1 && box[3] < doorTop(k) - 0.5, `${kind}: its track is at ${track.y.toFixed(2)}, its load door from ${doorFoot(k).toFixed(2)} to ${doorTop(k).toFixed(2)}`);
    else assert.ok(box[3] < k.belt - 0.08 && Math.abs(track.y - pulls.y) < 0.03, `${kind}: its track is at ${track.y.toFixed(2)}, the pulls at ${pulls.y.toFixed(2)}`);
    assert.ok(track.half > 0.008 && track.half < 0.02, kind);
    // Clear of the hollows, which are on the doors; of the filler flap, which it may run over the top of; and of the lamp.
    const [long, high] = pulls.cup.half;
    for (const z of pulls.at) assert.ok(apart(box, [z - long, z + long, pulls.cup.y - high, pulls.cup.y + high]) > 0.3, `${kind}: its track and the hollow at ${z.toFixed(2)}`);
    const [fz, fy] = fuelDoor(k), [w, h] = flapHalf(k);
    assert.ok(apart(box, [fz - w, fz + w, fy - h, fy + h]) > 0.02, `${kind}: its track is ${apart(box, [fz - w, fz + w, fy - h, fy + h]).toFixed(3)} from the flap`);
    assert.ok(box[2] > lampSpans(k).tail[1] + 0.05, `${kind}: its track is over the lamp, which stands ${lampSpans(k).tail[1].toFixed(2)} high`);
  }
});

test('a sliding door’s track is a slot in paint that faces out sideways, behind the door and nowhere else, and nothing stands on the body there', () => {
  const ray = new Raycaster();
  for (const kind of CAR_KINDS) {
    const k = KINDS[kind], track = slideTrack(k);
    if (!track) continue;
    const car = makeCar(0, { kind });
    car.obj.updateMatrixWorld(true);
    const close = drawn(car, 0), paint = car.obj.getObjectByName('paint'), doors = doorLines(k), pulls = doorHandles(k);
    for (const side of [-1, 1]) {
      const from = (y, z) => { ray.set(new Vector3(side * (k.W / 2 + 0.5), y, z), new Vector3(-side, 0, 0)); return ray; };
      // All along it, from one end to the other: the paint is what is seen, facing out
      // sideways more than any other way (the side begins to draw in towards the tail before
      // the track ends) and far enough out for the slot to be drawn whole.
      for (const z of span(track.to, track.from, 33)) for (const y of [track.y - track.half * 0.9, track.y, track.y + track.half * 0.9]) {
        const [seen] = from(y, z).intersectObjects(close, false);
        // (Not assert.equal: what it would print of two meshes that differ takes minutes.)
        assert.ok(seen?.object === paint, `${kind}: at ${z.toFixed(2)} along its track there is ${seen?.object.name}`);
        assert.ok(side * seen.face.normal.x > 0.7 && Math.abs(seen.point.x) > 0.92 * k.W / 2, `${kind}: its track at ${seen.point.toArray().map((n) => n.toFixed(2))} is on paint that faces ${seen.face.normal.toArray().map((n) => n.toFixed(2))}`);
        const inside = Math.hypot(Math.max(Math.abs(z - (track.from + track.to) / 2) - ((track.from - track.to) / 2 - track.half), 0), y - track.y) < track.half;
        assert.equal(trackAt(k, track, seen.point), inside ? 1 : 0, `${kind}: the slot at ${z.toFixed(3)} along, ${(y - track.y).toFixed(3)} up`);
      }
      // No rail stands on the body, or shows through it, anywhere between the sliding door's
      // pull and the tail lamp: the paint is all there is to see under the shoulder there.
      // (A van's track is over its sills: there, either side of the track, where its rail
      // used to stand off the side.)
      for (const z of span(pulls.at[1] - pulls.cup.half[0] - 0.02, -k.L / 2 + 0.3, 60)) for (const y of k.van ? [track.y - 0.07, track.y + 0.07] : [k.belt - 0.07, k.belt - 0.11]) {
        const [seen] = from(y, z).intersectObjects(close, false);
        assert.ok(seen?.object === paint, `${kind}: ${y.toFixed(2)} up at ${z.toFixed(2)} along there is ${seen?.object.name}`);
      }
    }

    // Nowhere else: whatever paint the slot is drawn on faces out sideways and is behind the door.
    const at = paint.geometry.attributes.position;
    const [a, b, c, lie, p] = [0, 0, 0, 0, 0].map(() => new Vector3());
    let slotted = 0;
    for (let i = 0; i < at.count; i += 3) {
      a.fromBufferAttribute(at, i);
      b.fromBufferAttribute(at, i + 1);
      c.fromBufferAttribute(at, i + 2);
      if (Math.max(a.y, b.y, c.y) < track.y - track.half || Math.min(a.y, b.y, c.y) > track.y + track.half) continue;
      if (Math.max(a.z, b.z, c.z) < track.to || Math.min(a.z, b.z, c.z) > track.from) continue;
      if (Math.max(Math.abs(a.x), Math.abs(b.x), Math.abs(c.x)) < 0.84 * k.W / 2) continue;
      lie.crossVectors(b.clone().sub(a), c.clone().sub(a)).normalize();
      const n = Math.min(120, Math.ceil(Math.max(a.distanceTo(b), b.distanceTo(c), c.distanceTo(a)) / 0.004));
      let on = false;
      for (let u = 0; u <= n && !on; u++) for (let w = 0; w <= n - u && !on; w++) {
        p.copy(a).addScaledVector(b, u / n).addScaledVector(a, -u / n).addScaledVector(c, w / n).addScaledVector(a, -w / n);
        on = trackAt(k, track, p) > 0.02;
      }
      if (!on) continue;
      slotted++;
      const trailing = doors.rear - doors.sweep * smooth(doorFoot(k), k.belt, p.y);
      assert.ok(lie.x * Math.sign(p.x) > 0.7 && p.z < trailing - 0.015, `${kind}: its track is drawn on paint at ${p.toArray().map((n) => n.toFixed(2))} that faces ${lie.toArray().map((n) => n.toFixed(2))}`);
    }
    assert.ok(slotted >= 4, `${kind}: its track is on ${slotted} triangles of its flanks`);
  }
});

// ------------------------------------------------------------------ a van's load door

/**
 * How far a place on the paint is from the shut line round a van's load door, as the shader has
 * it: one panel from its sill to its top, round at all four corners. Infinity where the flanks'
 * lines are not drawn at all (the shader fades them out between 0.91 and 0.82 of the way out).
 */
function loadDoorEdge(k, doors, p) {
  if (Math.abs(p.x) < 0.82 * k.W / 2) return Infinity;
  const foot = doorFoot(k), top = doorTop(k);
  const qz = Math.abs(p.z - (doors.rear + doors.pillar) / 2) - (doors.pillar - doors.rear) / 2 + 0.045;
  const qy = Math.abs(p.y - (foot + top) / 2) - (top - foot) / 2 + 0.045;
  return Math.abs(Math.hypot(Math.max(qz, 0), Math.max(qy, 0)) + Math.min(Math.max(qz, qy), 0) - 0.045);
}

test('a van’s load door is one panel from its sill to under the roof: closed over its top, on paint that faces out sideways, with nothing standing on its edges or on the side behind it', () => {
  // Only a van's door stands higher than its window sill.
  for (const kind of CAR_KINDS) assert.equal(doorTop(KINDS[kind]), KINDS[kind].van ? KINDS[kind].H - 0.2 : KINDS[kind].belt, kind);
  const k = KINDS.van, doors = doorLines(k), foot = doorFoot(k), top = doorTop(k), wide = k.W / 2;
  assert.equal(doors.sweep, 0);
  assert.ok(top > k.belt + 1 && top < k.H - 0.15 && doors.pillar - doors.rear > 1, `a door from ${foot} to ${top}, ${doors.rear} to ${doors.pillar}`);
  // Its corners are round: the line turns through each, and is not at the corner itself.
  const turn = 0.045 * (1 - Math.SQRT1_2);
  for (const [z, toward] of [[doors.rear, 1], [doors.pillar, -1]]) for (const [y, up] of [[foot, 1], [top, -1]]) {
    assert.ok(loadDoorEdge(k, doors, new Vector3(wide, y + up * turn, z + toward * turn)) < 1e-9, `the corner at ${z}, ${y}`);
    assert.ok(loadDoorEdge(k, doors, new Vector3(wide, y, z)) > 0.015, `the corner at ${z}, ${y}`);
  }
  const ray = new Raycaster();
  const where = (hit) => (hit ? `${hit.object.name} at ${hit.point.toArray().map((v) => v.toFixed(2))}` : 'nothing');
  // (The rub strip along the sills lies across the door, as it lies across the cab's.)
  const strip = (y) => Math.abs(y - 0.67) < 0.09;
  for (const level of [0, 1]) {
    const car = makeCar(0, { kind: 'van' });
    car.obj.updateMatrixWorld(true);
    const meshes = drawn(car, level), paint = meshes.find((mesh) => mesh.name.split(':')[0] === 'paint');
    for (const side of [-1, 1]) {
      const from = (y, z) => { ray.set(new Vector3(side * (wide + 0.5), y, z), new Vector3(-side, 0, 0)); return ray.intersectObjects(meshes, false)[0]; };
      // On the side, far enough out for the line to be drawn whole, and the line is there.
      const onFlank = (hit, what) => {
        assert.ok(hit?.object === paint && side * hit.face.normal.x > 0.7 && Math.abs(hit.point.x) > 0.91 * wide, `level ${level}: ${what} is on ${where(hit)}`);
        assert.ok(loadDoorEdge(k, doors, hit.point) < 1e-6, `level ${level}: ${what}: no line at ${where(hit)}`);
      };
      // Its trailing edge, from the round of its lower corner to the round of its upper one:
      // nothing stands on it. (A bar did, over the window sills' height.)
      for (const y of span(foot + 0.06, top - 0.06, 33)) if (!strip(y)) onFlank(from(y, doors.rear), `its trailing edge at ${y.toFixed(2)}`);
      // Its leading edge is the post behind the cab door as far up as that door goes; over
      // it, the corner of the load.
      for (const y of span(foot + 0.06, k.belt - 0.08, 9)) if (!strip(y)) onFlank(from(y, doors.pillar), `its leading edge at ${y.toFixed(2)}`);
      // Its top edge, between its round corners, back from the corner of the load: on the
      // side, under where the roof's edge begins to turn.
      for (const z of span(doors.rear + 0.06, doors.pillar - 0.15, 17)) onFlank(from(top, z), `its top edge at ${z.toFixed(2)}`);
      // Nothing stands on the side of the load, from its corner behind the cab back to where
      // the tail begins to turn, over the height of the window sills: paint is all there is.
      for (const z of span(doors.pillar - 0.15, -k.L / 2 + 0.45, 23)) for (const y of span(k.belt + 0.06, top - 0.04, 13)) {
        const hit = from(y, z);
        assert.ok(hit?.object === paint, `level ${level}: on the side of the load at ${z.toFixed(2)}, ${y.toFixed(2)} is ${where(hit)}`);
      }
    }
  }
});

// ------------------------------------------------------------------ a van's back doors

/**
 * How far a place on the paint is from the shut lines of a van's back doors, as the shader has
 * it: from the hung edge or the top of either (`hung`), and from the line the two shut on
 * (`split`). Infinity where it draws none of that line at all; `off` is how far in front of the
 * tail, as the shader reckons the tail, the place is.
 */
function backDoorEdges(k, doors, p) {
  const lean = 1 - tumblehome(k) * unit((p.y - k.belt) / (k.H - k.belt));
  const aside = p.x / ((1 - ROUNDING.tuck) * lean);
  const off = p.z - (ROUNDING.sweep * aside * aside / (k.W / 2) ** 2 - k.L / 2);
  if (p.y < doors.foot || off > 0.05) return { off, hung: Infinity, split: Infinity };
  const qx = Math.abs(aside) - doors.half + 0.045, qy = p.y - doors.top + 0.045;
  const edge = Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - 0.045;
  return { off, hung: Math.abs(edge), split: p.y <= doors.top ? Math.abs(aside) : Infinity };
}

test('a van’s back doors are a pair on its tail: hung inboard of the lamps, shut on each other down the middle, the plate on one and the handle on the other', () => {
  for (const kind of CAR_KINDS) if (!KINDS[kind].van) assert.equal(backDoors(KINDS[kind]), null, kind);
  const k = KINDS.van, doors = backDoors(k), half = k.L / 2, lamps = lampSpans(k).tail;
  // As they are laid out: from the bumper's seam up to under the stop lamp over them, on the flat of the tail.
  assert.equal(doors.foot, backDoorFoot(k));
  assert.ok(doors.top < k.H - 0.12 - 0.03 && doors.top > k.H - 0.3, `${doors.top}`);
  assert.ok(doors.half < k.W / 2 - 0.1 - 0.05 && doors.half > k.W / 2 * 0.6, `${doors.half}`);
  // The plate (its pocket is 0.2 either side of its middle, in a surround) is all on one door, and the handle on the other, by the line between them.
  assert.ok(doors.plate < 0 && -doors.plate - 0.213 > 0.05 && -doors.plate + 0.213 < doors.half - 0.05, `${doors.plate}`);
  assert.ok(doors.handle[0] > 0.06 && doors.handle[0] < 0.2 && doors.handle[1] > 0.9 && doors.handle[1] < 1.3 && doors.handle[1] - 0.1 > tailPlate(k) + 0.118, `${doors.handle}`);
  // Three hinges to a door, apart, and none at the height of a lamp.
  assert.equal(doors.hinges.length, 3);
  assert.ok(doors.hinges.every((y, n) => y > doors.foot + 0.1 && y < doors.top - 0.1 && (y + 0.02 < lamps[0] || y - 0.02 > lamps[1]) && (!n || y - doors.hinges[n - 1] > 0.5)), `${doors.hinges}, lamps ${lamps}`);

  const ray = new Raycaster();
  // Where a place on the tail as it is laid out is when the tail is rounded off and the sides lean in.
  const built = (x0, y) => x0 * (1 - ROUNDING.tuck) * (1 - tumblehome(k) * unit((y - k.belt) / (k.H - k.belt)));
  const where = (hit) => (hit ? `${hit.object.name} at ${hit.point.toArray().map((v) => v.toFixed(2))}` : 'nothing');
  for (const level of [0, 1]) {
    const car = makeCar(0, { kind: 'van' });
    car.obj.updateMatrixWorld(true);
    const meshes = drawn(car, level), part = (name) => meshes.find((mesh) => mesh.name.split(':')[0] === name);
    const paint = part('paint'), trim = part('trim');
    const behind = (x, y) => { ray.set(new Vector3(x, y, -half - 2), new Vector3(0, 0, 1)); return ray.intersectObjects(meshes, false)[0]; };
    const onTail = (hit, at) => assert.ok(hit?.object === paint && hit.face.normal.z < -0.4, `level ${level}: ${at} is on ${where(hit)}`);
    let furthest = -Infinity;
    // The line the two shut on, from their foot to their top: on paint that is seen from behind, with nothing standing on it and the plate clear of it.
    for (const y of span(doors.foot + 0.01, doors.top - 0.005, 41)) {
      const hit = behind(0, y);
      onTail(hit, `the line between the doors at ${y.toFixed(2)}`);
      const edges = backDoorEdges(k, doors, hit.point);
      assert.ok(edges.split < 1e-6, `level ${level}: no line between the doors at ${y.toFixed(2)} (${edges.off.toFixed(3)} off the tail)`);
      furthest = Math.max(furthest, edges.off);
    }
    // It stops at their foot and at their top.
    for (const y of [doors.foot - 0.02, doors.top + 0.03]) {
      const hit = behind(0, y);
      assert.ok(hit?.object === paint && backDoorEdges(k, doors, hit.point).split === Infinity && backDoorEdges(k, doors, hit.point).hung > 0.02, `level ${level}: ${y.toFixed(2)}`);
    }
    // Each hung edge, leaning in with its side: on paint, inboard of the lamp all the way up (but under its own hinges, close to).
    for (const side of [-1, 1]) for (const y of span(doors.foot + 0.01, doors.top - 0.05, 41)) {
      if (!level && doors.hinges.some((hinge) => Math.abs(hinge - y) < 0.03)) continue;
      const hit = behind(built(side * doors.half, y), y);
      onTail(hit, `a door’s hung edge at ${y.toFixed(2)}`);
      const edges = backDoorEdges(k, doors, hit.point);
      assert.ok(edges.hung < 1e-4, `level ${level}: no hung edge at ${y.toFixed(2)} (${edges.off.toFixed(3)} off the tail)`);
      furthest = Math.max(furthest, edges.off);
    }
    // And across their top, between its round corners.
    for (const x0 of span(-(doors.half - 0.05), doors.half - 0.05, 31)) {
      const hit = behind(built(x0, doors.top), doors.top);
      onTail(hit, `the doors’ top ${x0.toFixed(2)} out`);
      const edges = backDoorEdges(k, doors, hit.point);
      assert.ok(edges.hung < 1e-4, `level ${level}: no top edge ${x0.toFixed(2)} out (${edges.off.toFixed(3)} off the tail)`);
      furthest = Math.max(furthest, edges.off);
    }
    // (The paint takes the tail to be where the rounding puts it, and allows 5 cm: the body as it is built is well inside that.)
    assert.ok(furthest < 0.03, `level ${level}: the tail is ${furthest.toFixed(3)} from where the paint takes it to be`);
    // Nothing of them is drawn on the roof or on the sides.
    for (const x0 of span(-0.85, 0.85, 11)) for (const z of span(-half + 0.02, -half + 1.2, 9)) {
      ray.set(new Vector3(x0, k.H + 2, z), new Vector3(0, -1, 0));
      const hit = ray.intersectObjects([paint], false)[0];
      if (hit) assert.ok(Math.min(backDoorEdges(k, doors, hit.point).hung, backDoorEdges(k, doors, hit.point).split) > 0.02, `level ${level}: on the roof at ${where(hit)}`);
    }
    let sides = 0;
    for (const side of [-1, 1]) for (const y of span(doors.foot + 0.05, doors.top, 9)) for (const z of span(-half + 0.03, -half + 1.2, 9)) {
      ray.set(new Vector3(side * 3, y, z), new Vector3(-side, 0, 0));
      const hit = ray.intersectObjects([paint], false)[0];
      // (Through a wheel opening there is no side to hit, and past the corner it is the tail that is hit.)
      if (!hit || Math.abs(hit.face.normal.x) < 0.7) continue;
      assert.ok(Math.min(backDoorEdges(k, doors, hit.point).hung, backDoorEdges(k, doors, hit.point).split) > 0.02, `level ${level}: on the side at ${where(hit)}`);
      sides++;
    }
    assert.ok(sides >= 100, `level ${level}: ${sides} places on the sides`);
    // The plate is on its door at every level, and the handle and the hinges are there close to: on the hung edges, clear of the lamps.
    const plate = behind(built(doors.plate, tailPlate(k)), tailPlate(k));
    assert.ok(plate?.object === trim && plate.point.z < -half + 0.12, `level ${level}: at the plate is ${where(plate)}`);
    const handle = behind(built(doors.handle[0], doors.handle[1]), doors.handle[1]);
    assert.ok(handle?.object === (level ? paint : trim), `level ${level}: at the handle is ${where(handle)}`);
    for (const side of [-1, 1]) for (const y of doors.hinges) {
      const hinge = behind(built(side * doors.half, y), y), outer = behind(built(side * (doors.half + 0.04), y), y);
      assert.ok(hinge?.object === (level ? paint : trim) && outer?.object === (level ? paint : trim), `level ${level}: at a hinge is ${where(hinge)}, at its outer end ${where(outer)}`);
      for (const dy of [-0.04, 0.04]) assert.ok(behind(built(side * (doors.half + 0.04), y), y + dy)?.object === paint, `level ${level}: beside a hinge at ${y}`);
    }
  }
  // Far away there are no lines, and the plate is where it is close to.
  const hull = drawn(makeCar(0, { kind: 'van' }), 2).find((mesh) => mesh.name === 'hull');
  const blank = tinted(hull, '#ecebe4').filter((p) => p.z < 0);
  assert.ok(blank.length > 0 && blank.every((p) => Math.abs(p.x - built(doors.plate, tailPlate(k))) < 0.16), `${blank.length}`);
});

// ------------------------------------------------------------------ the door of a box

test('a box truck’s door closes the back of its box: set into the rear frame under a header, in hinged panels close to and one sheet from further off', () => {
  const k = KINDS.boxTruck, B = -k.L / 2, zd = B + DOOR.set, sill = k.floor + 0.09, wide = k.W - 0.12;
  const car = makeCar(0, { kind: 'boxTruck' });
  car.obj.updateMatrixWorld(true);
  const ray = new Raycaster();
  const near = (a, b) => Math.abs(a - b) < 1e-5;
  for (const level of [0, 1, 2]) {
    const meshes = drawn(car, level);
    const part = (name) => meshes.find((mesh) => mesh.name.split(':')[0] === name);
    const skin = part(level === 2 ? 'hull' : 'trim'), paint = part('paint');
    assert.ok(skin && (level === 2) === !paint, `level ${level}`);
    // (From far away there is no header: the sheet goes up to the rail.)
    const head = k.H - 0.07 - (level === 2 ? 0 : DOOR.head);
    // Its sheet is on one plane, set into the frame, as wide and as high as the opening and tucked into the frame all round.
    const sheet = tinted(skin, level === 2 ? DOOR.far : DOOR.sheet);
    assert.equal(sheet.length, level === 0 ? DOOR.panels * 6 : 6, `level ${level}: the door’s sheet`);
    const { min, max } = new Box3().setFromPoints(sheet);
    assert.ok(near(min.z, zd) && near(max.z, zd) && near(max.x, wide / 2 + DOOR.tuck) && near(min.x, -max.x) && near(min.y, sill - DOOR.tuck) && near(max.y, head + DOOR.tuck), `level ${level}: ${min.toArray()} to ${max.toArray()}`);
    assert.ok(DOOR.set > 0.02 && DOOR.set < 0.06 - DOOR.tuck, 'within the depth of its frame');
    // From behind, what is seen in the opening is the door and what is on it, and never the box’s paint.
    for (const x of span(-(wide / 2 - 0.005), wide / 2 - 0.005, 13)) for (const y of span(sill + 0.005, head - 0.005, 17)) {
      ray.set(new Vector3(x, y, B - 1), new Vector3(0, 0, 1));
      const [hit] = ray.intersectObjects(meshes, false);
      assert.ok(hit && hit.object === skin && hit.point.z > B - 0.016 && hit.point.z < zd + DOOR.deep + 1e-5, `level ${level}: behind ${x.toFixed(2)}, ${y.toFixed(2)} is ${hit ? `${hit.object.name} at ${(hit.point.z - B).toFixed(3)}` : 'nothing'}`);
    }
    // (The box has no back of its own: the only paint that faces backwards is the cab’s.)
    if (paint) {
      const g = paint.geometry, at = (i) => new Vector3().fromBufferAttribute(g.attributes.position, g.index ? g.index.getX(i) : i);
      let backs = 0;
      for (let i = 0; i < triangles(g) * 3; i += 3) {
        const [a, b, c] = [at(i), at(i + 1), at(i + 2)];
        if (b.clone().sub(a).cross(c.clone().sub(a)).normalize().z > -0.5) continue;
        backs++;
        assert.ok(Math.min(a.z, b.z, c.z) > k.L / 2 - k.cabL - 0.01, `level ${level}: paint faces backwards at ${a.toArray().map((v) => v.toFixed(2))}`);
      }
      assert.ok(backs > 0);
    }
    const [shade, lip, bolts, rubber, strap] = [DOOR.shade, DOOR.lip, DOOR.bolts, DOOR.rubber, DOOR.strap].map((colour) => tinted(skin, colour));
    if (level) { assert.deepEqual([shade, lip, bolts, rubber, strap].map((points) => points.length), [0, 0, 0, 0, 0], `level ${level}`); continue; }
    // Close to, it is in panels of one height. Between two is a groove: dark under the upper one’s edge, and no deeper than it says.
    const each = (head - sill) / DOOR.panels, joints = Array.from({ length: DOOR.panels - 1 }, (_, n) => head - (n + 1) * each);
    assert.ok(each > 0.25 && each < 0.4, `${each}`);
    for (const [flank, side] of [[shade, 1], [lip, -1]]) {
      assert.equal(flank.length, joints.length * 6);
      for (const p of flank) {
        const joint = joints.find((y) => Math.abs(p.y - y) < DOOR.gap);
        assert.ok(joint !== undefined && (near(p.y, joint) ? near(p.z, zd + DOOR.deep) : near(p.y, joint + side * DOOR.gap / 2) && near(p.z, zd)), `${p.toArray()}`);
      }
    }
    for (const p of sheet) assert.ok(near(p.y, head + DOOR.tuck) || near(p.y, sill - DOOR.tuck) || joints.some((y) => near(Math.abs(p.y - y), DOOR.gap / 2)), `${p.y}`);
    // Either side of a groove are the bolts of four hinges: on the door, between its seals, and standing off it by less than the frame does.
    assert.equal(bolts.length, joints.length * DOOR.hinges.length * 2 * 6);
    for (const p of bolts) {
      assert.ok(near(p.z, zd - 0.003) && DOOR.hinges.some((share) => Math.abs(p.x - share * wide / 2) < 0.0071) && Math.abs(p.x) < wide / 2 - 0.02, `${p.toArray()}`);
      assert.ok(joints.some((y) => Math.abs(Math.abs(p.y - y) - DOOR.bolt) < 0.0071) && DOOR.bolt > DOOR.gap / 2 + 0.007, `${p.y}`);
    }
    // A seal down each post and one along its foot, all within the frame; and the strap hangs over the sill, short of the bumper.
    assert.equal(rubber.length, 3 * 36);
    for (const p of rubber) assert.ok(p.z > B + 0.01 && p.z < zd + 1e-6 && Math.abs(p.x) < wide / 2 + 1e-6 && p.y > sill - 1e-6 && p.y < head + 1e-6, `${p.toArray()}`);
    assert.equal(strap.length, 2 * 36);
    const hung = new Box3().setFromPoints(strap);
    assert.ok(hung.max.x - hung.min.x < 0.04 && hung.max.y < sill + 0.06 && hung.min.y > k.floor - 0.34 && hung.min.z > B - 0.012 && hung.max.z < zd, `${hung.min.toArray()} to ${hung.max.toArray()}`);
  }
});

// ------------------------------------------------------------------ what a bus carries on its roof

test('a bus’s roof units are fairings with a grille in the top of each at every distance; from the middle distance they have their fans, slats, louvres and trunk, and close to their covers and catches and the gap they stand over', () => {
  const k = KINDS.bus, units = roofUnits(k), lean = 1 - tumblehome(k);
  const car = makeCar(0, { kind: 'bus' });
  car.obj.updateMatrixWorld(true);
  const ray = new Raycaster(), near = (a, b, by = 1e-5) => Math.abs(a - b) < by;
  // How far a grille stands off its lid: as the glass off the panel behind it, and so further from further off.
  const lifts = [0.004, 0.02, 0.05];
  // The units are in line down the middle of the roof, the batteries' behind, and on the flat of it.
  const { battery, cooler } = units;
  assert.ok(battery.z + battery.d / 2 < cooler.z - cooler.d / 2 - 1 && cooler.z + cooler.d / 2 < k.L / 2 - 1.5 && battery.z - battery.d / 2 > -k.L / 2 + 2);
  for (const unit of [battery, cooler]) assert.ok(unit.w / 2 < k.W / 2 - 0.3 && unit.h > 0.2 && unit.h < 0.4 && unit.lean > 0.03 && unit.lean < unit.h / 2 && unit.rake[0] > unit.rake[1] && unit.rake[0] <= unit.h);
  for (const level of [0, 1, 2]) {
    const meshes = drawn(car, level), lift = lifts[level];
    const part = (name) => meshes.find((mesh) => mesh.name.split(':')[0] === name);
    const skin = part(level === 2 ? 'hull' : 'trim'), paint = part(level === 2 ? 'hull' : 'paint');
    assert.ok(skin && paint, `level ${level}`);
    // (Places across the bus are as they were drawn: up here its sides have leant in as far as they do.)
    const under = (x, z) => { ray.set(new Vector3(x * lean, k.H + 2, z), new Vector3(0, -1, 0)); return ray.intersectObjects(meshes, false)[0]; };
    const over = (x, z) => { ray.set(new Vector3(x * lean, k.H - 0.05, z), new Vector3(0, 1, 0)); return ray.intersectObjects(meshes, false)[0]; };
    const told = (hit) => (hit ? `${hit.object.name} at ${(hit.point.y - k.H).toFixed(4)} over the roof` : 'nothing');
    const above = (color) => tinted(skin, color).filter((p) => p.y > k.H + 1e-6);
    const heads = {};
    for (const [name, { w, h, d, z, lean: tip, rake: [nose, tail], grille: [from, to, half] }] of Object.entries(units)) {
      const front = z + d / 2, rear = z - d / 2, head = heads[name] = k.H + h, back = rear + tail;
      // A fairing: half way along the rake of its nose or its tail, or across the lean of a side, it is half its height, and in the paint.
      for (const [x, zz, where] of [[w / 4, front - nose / 2, 'nose'], [-w / 4, rear + tail / 2, 'tail'], [w / 2 - tip / 2, back + 0.05, 'one side'], [-(w / 2 - tip / 2), back + 0.05, 'the other']]) {
        const hit = under(x, zz);
        assert.ok(hit && hit.object === paint && near(hit.point.y, k.H + h / 2, 1e-3), `level ${level}: on the ${where} of the ${name} is ${told(hit)}`);
      }
      // Its lid is flat and as high as it says; beside its foot, and ahead of it and behind, is the roof.
      const lid = under(half + 0.04, back + (from + to) / 2);
      assert.ok(lid && lid.object === paint && near(lid.point.y, head), `level ${level}: the lid of the ${name} is ${told(lid)}`);
      for (const [x, zz] of [[w / 2 + 0.04, z], [-w / 2 - 0.04, z], [w / 4, front + 0.04], [w / 4, rear - 0.04]]) {
        const hit = under(x, zz);
        assert.ok(hit && hit.object === paint && near(hit.point.y, k.H, 1e-3), `level ${level}: by the ${name} at ${x.toFixed(2)}, ${zz.toFixed(2)} is ${told(hit)}`);
      }
      // Nothing sees under it, but it has a face there, as wide and as long as its foot: its shadow is cast by that.
      for (const [x, zz, there] of [[w / 2 - 0.02, front - 0.02, true], [-(w / 2 - 0.02), rear + 0.02, true], [w / 2 + 0.04, z, false], [0.3, front + 0.04, false]]) {
        const hit = over(x, zz);
        assert.equal(Boolean(hit && hit.object === paint && near(hit.point.y, k.H, 1e-3)), there, `level ${level}: under the ${name} at ${x.toFixed(2)}, ${zz.toFixed(2)} is ${told(hit)}`);
      }
      // The grille: one dark sheet just off the lid, as wide and as long as it says, with lid all round it.
      const dark = above(ROOF.grille).filter((p) => p.z > rear && p.z < front);
      assert.equal(dark.length, 6, `level ${level}: the ${name}’s grille`);
      assert.ok(half < w / 2 - tip - 0.05 && from > 0.05 && back + to < front - nose - 0.3, `the ${name}’s grille is within its lid`);
      const { min, max } = new Box3().setFromPoints(dark);
      assert.ok(near(min.y, head + lift) && near(max.y, min.y) && near(max.x, half * lean) && near(min.x, -max.x) && near(min.z, back + from) && near(max.z, back + to), `level ${level}: ${min.toArray()} to ${max.toArray()}`);
      const seen = under(half - 0.02, back + from + 0.03);
      assert.ok(seen && seen.object === skin && near(seen.point.y, head + lift), `level ${level}: over the ${name}’s grille is ${told(seen)}`);
    }
    // What lies on a grille stands off it: by this much close to, and by this much from the middle distance.
    const stand = lift + [0.006, 0.012, 0][level];
    // Nothing on the roof is higher than the taller of the two and what is on its grille.
    const tallest = Math.max(...meshes.map((mesh) => new Box3().setFromObject(mesh, true).max.y));
    assert.ok(tallest < Math.max(...Object.values(heads)) + stand + 1e-4, `level ${level}: ${tallest}`);
    // The trunk between the two is the roof's own paint; from far off it is not there, and the roof is bare.
    const between = [battery.z + battery.d / 2, cooler.z - cooler.d / 2], trunk = under(0, (between[0] + between[1]) / 2), beside = under(ROOF.trunk[0] / 2 + 0.03, (between[0] + between[1]) / 2);
    assert.ok(trunk && trunk.object === paint && near(trunk.point.y, k.H + (level === 2 ? 0 : ROOF.trunk[1]), 1e-3), `level ${level}: between the units is ${told(trunk)}`);
    assert.ok(beside && beside.object === paint && near(beside.point.y, k.H, 1e-3), `level ${level}: beside the trunk is ${told(beside)}`);

    // From far off a unit is its housing and its grille, and no more.
    const [fans, slats, catches, gaps] = [ROOF.fan, ROOF.slat, ROOF.catch, ROOF.gap].map(above);
    if (level === 2) { assert.deepEqual([fans, slats, catches, gaps].map((points) => points.length), [0, 0, 0, 0], `level ${level}`); continue; }
    // The air conditioning's grille is over two fans: side by side, apart, each within the grille and on the lid. Close to a fan
    // is a shroud with a guard and a hub; from the middle distance it is a ring and a hub lying flat, off the grille.
    const { w, d, z, lean: tip, rake, grille: [from, to, half], fans: [out, round] } = cooler, back = z - d / 2 + rake[1], mid = back + (from + to) / 2;
    assert.ok(out > round && out + round < half && round < (to - from) / 2, 'two fans fit in the grille');
    for (const s of [-1, 1]) {
      const own = fans.filter((p) => p.x * s > 0);
      assert.ok(own.length > (level ? 60 : 100) && own.length < (level ? 100 : 1e4) && own.length * 2 === fans.length, `level ${level}: ${own.length} of ${fans.length}`);
      for (const p of own) assert.ok(Math.hypot(p.x / lean - s * out, p.z - mid) < round + 1e-6 && p.y > heads.cooler - 1e-6 && p.y < heads.cooler + 0.04, `level ${level}: a fan at ${p.toArray()}`);
      if (level) {
        for (const p of own) assert.ok(near(p.y, heads.cooler + stand), `a fan at ${p.toArray()}`);
        // (A ring: there is metal out at the rim and at the hub, and none between.)
        const from = own.map((p) => Math.hypot(p.x / lean - s * out, p.z - mid));
        assert.ok(from.some((r) => r > round - 1e-4) && from.some((r) => r < 1e-4) && !from.some((r) => r > 0.08 && r < round - 0.06), `from the middle of a fan: ${from.map((r) => r.toFixed(3))}`);
      }
    }
    // Slats across the batteries' grille, proud of it and within it: as many from the middle distance as close to.
    const across = slats.filter((p) => p.z < between[0]), louvres = slats.filter((p) => p.z > between[1]);
    assert.ok(across.length === 24 && across.length + louvres.length === slats.length, `level ${level}: ${across.length} and ${louvres.length} of ${slats.length}`);
    const vent = [battery.z - battery.d / 2 + battery.rake[1] + battery.grille[0], battery.z - battery.d / 2 + battery.rake[1] + battery.grille[1]];
    for (const p of across) assert.ok(near(p.y, heads.battery + stand) && Math.abs(p.x) < battery.grille[2] * lean && p.z > vent[0] && p.z < vent[1], `level ${level}: a slat at ${p.toArray()}`);
    // The louvres, low on each side of the air conditioning and on the lean of it. From the middle distance each is its dark and
    // no more, and nothing else up here is as dark: no cover's joint, no gap under a unit. And no catch is seen.
    if (level) {
      assert.deepEqual([louvres.length, catches.length, gaps.length, gaps.filter((p) => p.x > 0).length], [0, 0, 12, 6]);
      for (const p of gaps) {
        // (How far up the side it is says how far in the side is there, and how long.)
        const t = (p.y - k.H) / cooler.h, off = Math.abs(p.x) / lean - (w / 2 - tip * t);
        assert.ok(t > 0.25 && t < 0.85 && off > lift * 0.9 && off < lift * 1.1 && p.z > z - d / 2 + rake[1] * t + 0.1 && p.z < z + d / 2 - rake[0] * t, `a louvre at ${p.toArray()}, ${off.toFixed(4)} off the side`);
      }
      continue;
    }
    // Close to they have their slats.
    for (const s of [-1, 1]) {
      const own = louvres.filter((p) => p.x * s > 0);
      assert.ok(own.length >= 12 && own.length * 2 === louvres.length, `${own.length} of ${louvres.length}`);
      for (const p of own) {
        // (How far up the side it is says how far in the side is there, and how long.)
        const t = (p.y - k.H) / cooler.h, off = Math.abs(p.x) / lean - (w / 2 - tip * t);
        assert.ok(t > 0.25 && t < 0.8 && off > 0 && off < 0.012 && p.z > z - d / 2 + rake[1] * t + 0.1 && p.z < z + d / 2 - rake[0] * t - 0.05, `a louvre at ${p.toArray()}, ${off.toFixed(4)} off the side`);
      }
    }
    // Catches: four a side on the batteries' housing, low on it, and bright.
    assert.equal(catches.length, 8 * 6);
    for (const p of catches) {
      const t = (p.y - k.H) / battery.h, off = Math.abs(p.x) / lean - (battery.w / 2 - battery.lean * t);
      assert.ok(t > 0.1 && t < 0.4 && off > 0 && off < 0.008 && p.z > vent[1] && p.z < between[0] - battery.rake[0] * t - 0.05, `a catch at ${p.toArray()}`);
    }
    assert.equal(catches.filter((p) => p.x > 0).length, 4 * 6);
    // The dark of a gap is on a unit and nowhere else on the roof, and goes all round the foot of each.
    for (const [name, { w: wide, h, d: long, z: at }] of Object.entries(units)) {
      const own = gaps.filter((p) => Math.abs(p.z - at) < long / 2 + 0.005);
      for (const p of own) assert.ok(Math.abs(p.x) < wide / 2 * lean + 0.005 && p.y < k.H + h + 0.0041, `the ${name}: a gap at ${p.toArray()}`);
      const foot = new Box3().setFromPoints(own.filter((p) => p.y < k.H + 0.004));
      assert.ok(near(foot.max.x, wide / 2 * lean, 0.004) && near(foot.min.x, -foot.max.x) && near(foot.max.z, at + long / 2, 0.004) && near(foot.min.z, at - long / 2, 0.004), `the ${name}’s foot: ${foot.min.toArray()} to ${foot.max.toArray()}`);
    }
    assert.equal(gaps.filter((p) => Math.abs(p.z - battery.z) < battery.d / 2 + 0.005 || Math.abs(p.z - cooler.z) < cooler.d / 2 + 0.005).length, gaps.length);
  }
});

// ------------------------------------------------------------------ what would flicker

// (The faces looked at here are the ones that stay flat when the body is bent: those that look ahead, behind, up or down,
// and the sides of a box truck's box, which is left square. The sides of a bus, and of a truck's cab, are bent with the body:
// the four tests after this one are about the places where two colours were together on those, or too nearly so. A van's nose and tail are
// bent as well, so on a van it is the faces that look up or down: its floor and the belly under it, its cab's deck and
// the foot of the partition that stands there. On the kerb wagon it is what its cabin is made of, between its two ends:
// the well its seats stand in, whose floor, walls and ledges once all ended in one plane. On the sensor car it is its
// sensors, which are not bent with its body: from the middle distance the module at each rear corner is a square body
// under a square cap, and the body once went up into the cap, to end in the cap's own ends.)
test('on a bus, a box truck, a van, the kerb wagon or the sensor car no two colours share a flat face: there they would flicker', () => {
  for (const kind of ['bus', 'boxTruck', 'van', 'curbWagon', 'sensorCar']) for (const level of [0, 1, 2]) {
    const car = makeCar(0, { kind });
    car.obj.updateMatrixWorld(true);
    const home = car.obj.matrixWorld.clone().invert(), axes = ['x', 'y', 'z'], step = 0.01;
    // Every flat face that looks along an axis, by the plane it is in and the way it looks: its colour, and its corners in that plane.
    const planes = new Map();
    for (const mesh of drawn(car, level)) {
      const { position, color } = mesh.geometry.attributes, index = mesh.geometry.index, to = new Matrix4().multiplyMatrices(home, mesh.matrixWorld);
      const count = index ? index.count : position.count, at = (i) => (index ? index.getX(i) : i);
      const v = [new Vector3(), new Vector3(), new Vector3()], out = new Vector3();
      // (A wheel on the left is the one on the right, mirrored, and a mirrored mesh is drawn with its faces looking the other way.)
      const mirrored = to.determinant() < 0;
      for (let i = 0; i < count; i += 3) {
        for (let j = 0; j < 3; j++) v[j].fromBufferAttribute(position, at(i + j)).applyMatrix4(to);
        out.crossVectors(v[1].clone().sub(v[0]), v[2].clone().sub(v[0]));
        if (out.length() < 1e-8) continue;
        out.normalize();
        if (mirrored) out.negate();
        const a = axes.find((axis) => Math.abs(Math.abs(out[axis]) - 1) < 1e-5);
        if (!a) continue;
        const [p, q] = axes.filter((axis) => axis !== a);
        const key = `facing ${out[a] > 0 ? '+' : '-'}${a} at ${(Math.round(v[0][a] * 5000) / 5000).toFixed(4)}`;
        const tone = `${mesh.name}${color ? ` ${[color.getX(at(i)), color.getY(at(i)), color.getZ(at(i))].map((c) => c.toFixed(3))}` : ''}`;
        if (!planes.has(key)) planes.set(key, []);
        planes.get(key).push({ tone, p, q, corners: v.map((c) => [c[p], c[q]]) });
      }
    }
    // (That the search found the vehicle's flat faces at all. A van has fewer than the first two, and from far off 33; the kerb wagon 21, and the sensor car 22.)
    assert.ok(planes.size > ({ van: 25, curbWagon: 15, sensorCar: 15 }[kind] ?? 100), `${kind}, level ${level}: ${planes.size} planes`);
    for (const [key, faces] of planes) {
      if (new Set(faces.map((face) => face.tone)).size < 2) continue;
      // Which face covers the middle of each square centimetre of the plane: no square is under two colours.
      const squares = new Map();
      for (const { tone, p, q, corners: [[ax, ay], [bx, by], [cx, cy]] } of faces) {
        const span = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy);
        for (let i = Math.ceil(Math.min(ax, bx, cx) / step - 0.5); (i + 0.5) * step <= Math.max(ax, bx, cx); i++) {
          for (let j = Math.ceil(Math.min(ay, by, cy) / step - 0.5); (j + 0.5) * step <= Math.max(ay, by, cy); j++) {
            const x = (i + 0.5) * step, y = (j + 0.5) * step;
            const l = ((by - cy) * (x - cx) + (cx - bx) * (y - cy)) / span, m = ((cy - ay) * (x - cx) + (ax - cx) * (y - cy)) / span;
            if (l < 1e-6 || m < 1e-6 || 1 - l - m < 1e-6) continue;
            const was = squares.get(`${i},${j}`);
            assert.ok(!was || was === tone, `${kind}, level ${level}, ${key}: ${was} and ${tone} at ${p} ${x.toFixed(3)}, ${q} ${y.toFixed(3)}`);
            squares.set(`${i},${j}`, tone);
          }
        }
      }
    }
  }
});

test('the band across a bus’s nose passes behind its lamp panels and stops short of their ends', () => {
  const k = KINDS.bus, car = makeCar(0, { kind: 'bus' });
  for (const level of [0, 1, 2]) {
    const skin = drawn(car, level).find((mesh) => mesh.name.split(':')[0] === (level === 2 ? 'hull' : 'trim'));
    const ahead = (color) => new Box3().setFromPoints(tinted(skin, color).filter((p) => p.z > k.L / 2 - 0.1));
    const band = ahead(BUS_TRIM), panels = ahead('#0f1215');
    assert.ok(!band.isEmpty() && !panels.isEmpty(), `level ${level}`);
    // The band is behind the panels where they cross: it comes out above them, and is wider than either.
    assert.ok(band.min.y < panels.max.y && band.max.y > panels.max.y + 0.05 && band.min.x < -1 && band.max.x > 1 && panels.min.x < -1 && panels.max.x > 1, `level ${level}: ${band.min.toArray()} to ${band.max.toArray()}`);
    // Its face is behind theirs, its back behind theirs, and its ends inside theirs: nowhere are the two one surface. (From the
    // middle distance face and back are each 12 mm behind theirs, where 4 mm is not told apart.)
    const [face, back] = [[0.008, 0.002], [0.011, 0.011], [0.008, 0.002]][level];
    assert.ok(band.max.z < panels.max.z - face && band.min.z < panels.min.z - back, `level ${level}: the band from ${band.min.z} to ${band.max.z}, the panels from ${panels.min.z} to ${panels.max.z}`);
    assert.ok(band.max.x < panels.max.x - 0.005 && band.min.x > panels.min.x + 0.005, `level ${level}: the band out to ${band.max.x}, the panels to ${panels.max.x}`);
  }
});

// (A bus's window band once ran on behind its two doors. A pane of it lay in each door's glass and went through the door's
// frame; the rail under the panes crossed the leaves, and on the front door lay in their glass; the belt's band and the skirt
// ran in under the frame's posts and came out through them; the seal between the leaves ran up over the frame's head, in its
// plane; and each rail was one length from end to end, a straight line past the corner where the body draws in to the nose,
// so that by the nose it was behind the glass it is the frame of.)
test('a bus’s window band stops for its doors: a leaf’s glass is the first thing seen all over it and the only pane there, nothing of the band or the belt is in a door’s frame, and each rail stands off the panes beside it', () => {
  const k = KINDS.bus, F = k.L / 2, x = k.W / 2, front = F - 0.25, rearEnd = -F + 1.7, sill = 1.3, head = k.H - 0.35;
  const doors = busDoors(k), foot = k.clr + 0.1, top = head + 0.05, lintel = top - 0.07;
  const car = makeCar(0, { kind: 'bus' });
  car.obj.updateMatrixWorld(true);
  const ray = new Raycaster();
  const same = (hit, color) => {
    const c = hit.object.geometry.attributes.color, want = new Color(color), i = hit.face.a;
    return Boolean(c) && Math.abs(c.getX(i) - want.r) < 1e-3 && Math.abs(c.getY(i) - want.g) < 1e-3 && Math.abs(c.getZ(i) - want.b) < 1e-3;
  };
  // The frames and rails, the seal between two leaves, a leaf's grab handle, the skirt, a window's tilt bar; and the glass as it is from far off.
  const seam = '#0e0f10', seal = '#050506', handle = '#c9ccce', skirt = '#17181a', bar = '#2a2d30', farGlass = '#46535c';
  const span = (corners, axis) => [Math.min(...corners.map((c) => c[axis])), Math.max(...corners.map((c) => c[axis]))];
  for (const level of [0, 1, 2]) {
    // What is nearest under a leaf's glass is the paint, this far under it at the least; and a rail is this far out past its panes.
    const [clear, off] = [[0.005, 0.009], [0.015, 0.013], [0.03, 0.025]][level];
    const all = drawn(car, level).filter((mesh) => mesh.name);
    const isGlass = (hit) => (level === 2 ? same(hit, farGlass) : hit.object.name.split(':')[0] === 'glass');
    // What is met looking in from one side, in the outer 15 cm of the bus, nearest first.
    const into = (meshes, s, y, z) => {
      ray.set(new Vector3(s * (x + 0.5), y, z), new Vector3(-s, 0, 0));
      ray.far = 0.65;
      return ray.intersectObjects(meshes, false);
    };
    for (const [lo, hi] of doors) {
      const mid = (lo + hi) / 2, door = `level ${level}, the door from ${lo.toFixed(2)} to ${hi.toFixed(2)}`;
      // (Only what is by the door is looked through.)
      const near = all.map((mesh) => facesOf(mesh, (corners) => span(corners, 'x')[1] > 1 && span(corners, 'z')[0] < hi + 0.2 && span(corners, 'z')[1] > lo - 0.2));
      // All over the glass of each leaf, and in a line across it at the height of the rail under the windows.
      let places = 0;
      const heights = [sill - 0.02];
      for (let y = k.clr + 0.47; y < lintel - 0.015; y += 0.08) heights.push(y);
      for (const [a, b] of [[lo + 0.04, mid - 0.06], [mid + 0.06, hi - 0.04]]) for (let z = a + 0.02; z < b - 0.015; z += 0.06) for (const y of heights) {
        const hits = into(near, 1, y, z), pane = hits.findIndex(isGlass), at = `${door}, ${y.toFixed(2)} up and ${z.toFixed(2)} along`;
        // (Close to, a leaf's grab handle is before its glass.)
        assert.ok(pane === 0 || (level === 0 && pane === 1 && same(hits[0], handle)), `${at}: the glass is ${pane} deep, under ${hits[0]?.object.name}`);
        assert.equal(hits.filter(isGlass).length, 1, `${at}: panes`);
        const under = hits[pane + 1];
        assert.ok(!under || under.distance - hits[pane].distance > clear, `${at}: ${under?.object.name} is ${((under?.distance - hits[pane].distance) * 1000).toFixed(2)} mm under the glass`);
        places++;
      }
      assert.ok(places > 350, `${door}: ${places} places`);
      // Through each post of the frame, from its foot to its head: the post, and no pane, tilt bar, belt band or skirt behind it or through it.
      for (const z of [lo - 0.03, lo + 0.02, hi - 0.02, hi + 0.03]) for (let y = foot + 0.03; y < top - 0.02; y += 0.05) {
        const hits = into(near, 1, y, z), at = `${door}, ${y.toFixed(2)} up and ${z.toFixed(2)} along`;
        assert.ok(hits.some((hit) => same(hit, seam)), `${at}: no post`);
        const other = hits.find((hit) => isGlass(hit) || [skirt, BUS_TRIM, bar].some((color) => same(hit, color)));
        assert.ok(!other, `${at}: ${other?.object.name} in the frame`);
      }
      // The seal between the leaves comes up to the frame's head and stops under it.
      assert.ok(into(near, 1, lintel - 0.05, mid).some((hit) => same(hit, seal)), `${door}: no seal`);
      const over = into(near, 1, lintel + 0.035, mid);
      assert.ok(over.some((hit) => same(hit, seam)) && !over.some((hit) => same(hit, seal)), `${door}: the seal is over the head of the frame`);
    }
    // Along the band on each side, wherever there is a pane: the rail under it and the rail over it, each out past the pane.
    const sides = all.map((mesh) => facesOf(mesh, (corners) => Math.max(...span(corners, 'x').map(Math.abs)) > 1 && span(corners, 'y')[1] > sill - 0.1 && span(corners, 'y')[0] < top + 0.02));
    for (const s of [-1, 1]) {
      let places = 0;
      for (let z = rearEnd + 0.1; z < front; z += 0.1) {
        if (s > 0 && doors.some(([lo, hi]) => z > lo - DOOR_FRAME - 0.02 && z < hi + DOOR_FRAME + 0.02)) continue;
        for (const [inPane, inRail] of [[sill + 0.03, sill - 0.02], [head - 0.03, head + 0.025]]) {
          const pane = into(sides, s, inPane, z).find(isGlass);
          if (!pane) continue; // (a post)
          const rail = into(sides, s, inRail, z).find((hit) => same(hit, seam)), at = `level ${level}, side ${s}, ${inRail.toFixed(2)} up and ${z.toFixed(2)} along`;
          assert.ok(rail && (rail.point.x - pane.point.x) * s > off, `${at}: the rail is ${(((rail?.point.x ?? NaN) - pane.point.x) * s * 1000).toFixed(2)} mm out past the pane`);
          places++;
        }
      }
      assert.ok(places > 120, `level ${level}, side ${s}: ${places} places`);
    }
  }
});

/**
 * A face that stands off a ground with its sides going through the ground's face (a lit panel in its surround, a plate on its
 * bumper): looks in under one edge of it for a way past the two of them. `meets(origin, to)` says what is met first from a place
 * going one way, as { kind, distance }, and `place(along, off)` is where to look from, straight at the ground along `to`, for a
 * place `along` the edge and `off` across it. The edge is found outwards (`out` is 1 or -1 along `way`) from `limit`, a place
 * across that is on the face, to a hundredth of a millimetre. Then straight at the ground, from 60° off it and from 30°, at 12
 * places along the edge (`run`) and at places a quarter of a millimetre apart from 6 mm outside the edge to 6 mm inside it:
 * the ground is seen, then the face or its side, and nothing else. (Straight at it too: what stands in the ground goes a few
 * millimetres into it, and from well to one side that hides a slit along the edge which is seen from in front.) Says how
 * many looks there were, how many of them met the face, and where the edge was at each place along it (`ends`).
 */
function lookUnder({ meets, place, to, way, out, limit, run, face, ground, name }) {
  let looks = 0, sides = 0;
  const ends = [];
  for (let i = 0; i < 12; i++) {
    const along = run[0] + (run[1] - run[0]) * i / 11, kind = (off) => meets(place(along, off), to).kind;
    let [inside, outside] = [limit - out * 0.01, limit];
    while (Math.abs(outside - limit) < 0.25 && kind(outside) === face) [inside, outside] = [outside, outside + out * 0.004];
    assert.ok(kind(inside) === face && kind(outside) === ground, `${name}, ${along.toFixed(3)} along: ${kind(inside)} inside the edge and ${kind(outside)} outside it`);
    for (let n = 0; n < 9; n++) {
      const middle = (inside + outside) / 2;
      if (kind(middle) === face) inside = middle; else outside = middle;
    }
    ends.push({ along, at: outside });
    // (How far off the ground's face is, just outside the edge.)
    const deep = meets(place(along, outside + out * 0.001), to).distance;
    for (const slope of [0, Math.tan(Math.PI / 6), Math.tan(Math.PI / 3)]) {
      const look = to.clone().addScaledVector(way, -out * slope).normalize();
      for (let off = -0.006; off <= 0.006001; off += 0.00025) {
        const target = place(along, outside + out * off).addScaledVector(to, deep);
        const seen = meets(target.addScaledVector(look, -0.5), look).kind;
        assert.ok(seen === face || seen === ground, `${name}, ${along.toFixed(3)} along and ${(off * 1000).toFixed(2)} mm out, from ${90 - Math.round(Math.atan(slope) * 180 / Math.PI)}° off it: ${seen} is seen past the edge`);
        if (seen === face) sides++;
        looks++;
      }
    }
  }
  return { looks, sides, ends };
}

// (A bus's side display and its rear one are each a lit panel set into a dark surround. From the middle distance the panel's face
// was 7 mm out past the surround's, as it is close to: less than the depth buffer can tell apart at the far end of that range.
// Then it was 16 mm out, and 15 on the nose, where that buffer's steps are up to 8 mm and a corner's depth is rounded by
// nearly as much again before it gets there: at single distances the surround still came through a face along its edges.
// And the foot of the nose's surround is under the paint, which leans back there, by 1 to 12 mm: from 54 m on it came
// through the paint, a dark band under the display.)
test('each of a bus’s displays is a lit face standing off its dark surround: the face is what is seen all over it; close to the surround is behind it, and from the middle distance the surround is a frame round the face with none of it behind the face, or under the paint at the foot of the nose’s', () => {
  const k = KINDS.bus, F = k.L / 2, B = -F, x = k.W / 2, head = k.H - 0.35, front = F - 0.25;
  const car = makeCar(0, { kind: 'bus' });
  car.obj.updateMatrixWorld(true);
  const ray = new Raycaster();
  const same = (hit, color) => {
    const c = hit.object.geometry.attributes.color, want = new Color(color), i = hit.face.a;
    return Boolean(c) && Math.abs(c.getX(i) - want.r) < 1e-3 && Math.abs(c.getY(i) - want.g) < 1e-3 && Math.abs(c.getZ(i) - want.b) < 1e-3;
  };
  const lit = '#815429', surround = '#0b0b0c';
  const kind = (hit) => (!hit ? 'nothing' : same(hit, lit) ? 'lit' : same(hit, surround) ? 'surround' : 'other');
  const span = (corners, axis) => [Math.min(...corners.map((c) => c[axis])), Math.max(...corners.map((c) => c[axis]))];
  // Each display's lit face: where it is looked at from and which way, how far it goes across and up, the part of the bus it
  // is on, and how far its surround goes past it each way. (The nose and the tail draw in, and a face there is narrower than
  // it is made: the places stop short of its ends.) `behind` is the least that anything is behind the face at each level
  // (on the nose, from the middle distance, it goes by the depth of one of the buffer's steps where it is seen from,
  // `step`): the paint of the nose, which leans back, is nearest it at its foot; on the side it is the glass. `out` is
  // how much further out the surround's face is from the middle distance than close to: the side's is on the window
  // band's frame, which stands 20 mm further off the glass from there, and the nose's is thicker by `lift`, which goes by
  // the distance it is seen from (below). And `slant` is how much of a panel's own side is seen from in front, between
  // its face and the frame, at its left and right edges.
  const displays = {
    nose: { from: (u, v) => new Vector3(u, v, F + 0.5), to: new Vector3(0, 0, -1), right: new Vector3(1, 0, 0), across: [-k.W * 0.35, k.W * 0.35], up: [k.H - 0.42, k.H - 0.22],
      by: (corners) => span(corners, 'z')[1] > F - 0.3 && span(corners, 'y')[1] > k.H - 0.6, rim: [0.08, 0.05], behind: (level, step) => [0.005, 0.0135 + 5 * step, 0.05][level], out: (lift) => [lift - 0.0001, lift + 0.0001], slant: 0.003 },
    side: { from: (u, v) => new Vector3(x + 0.5, v, u), to: new Vector3(-1, 0, 0), right: new Vector3(0, 0, 1), across: [front - 2.5, front - 1.4], up: [head - 0.29, head - 0.11],
      by: (corners) => span(corners, 'x')[1] > 1 && span(corners, 'y')[1] > head - 0.5 && span(corners, 'z')[1] > front - 2.7 && span(corners, 'z')[0] < front - 1.2, rim: [0.05, 0.04], behind: (level) => [0.005, 0.035, 0.045][level], out: () => [0.019, 0.0205], slant: 0 },
    rear: { from: (u, v) => new Vector3(u, v, B - 0.5), to: new Vector3(0, 0, 1), right: new Vector3(1, 0, 0), across: [-0.19, 0.19], up: [k.H - 0.49, k.H - 0.31],
      by: (corners) => span(corners, 'z')[0] < B + 0.3 && span(corners, 'y')[1] > k.H - 0.7, rim: [0.04, 0.04], behind: (level) => [0.005, 0.035, 0.05][level], out: () => [0, 0], slant: 0 },
  };
  const parts = [0, 1, 2].map((level) => drawn(car, level).filter((mesh) => mesh.name));
  const first = (near, origin, to, far = 0.8) => {
    ray.set(origin, to);
    ray.far = far;
    return ray.intersectObjects(near, false);
  };
  // From the middle distance the nose's frame and its lit panel are parts of their own, drawn thicker by the distance they
  // are seen from: by five of the depth buffer's steps there, and by the 1.3 mm that the paint is over the feet of the
  // frame's legs as they are made (standsOff). `drawnFrom(far)` makes them as they are from that far ahead through the
  // game's camera, as the renderer would, and gives the depth of one step there and how much thicker they are for it.
  const STEPS = 5, SUNK = 0.0013, game = new PerspectiveCamera(50, 1, 0.05, 450);
  const standing = parts[1].filter((mesh) => mesh.name === 'surround:mid' || mesh.name === 'display:mid');
  assert.deepEqual(standing.map((mesh) => mesh.name).sort(), ['display:mid', 'surround:mid']);
  const drawnFrom = (far) => {
    game.position.set(0, k.H - 0.32, F + far);
    game.lookAt(0, k.H - 0.32, F);
    game.updateMatrixWorld(true);
    for (const mesh of standing) mesh.onBeforeRender(null, null, game);
    return { step: depthStep(game, far), lift: SUNK + STEPS * depthStep(game, far + 0.06) };
  };
  for (const [level, far] of [[0, 3], [1, 23], [1, 26], [1, 40], [1, 60], [1, 80], [2, 80]]) {
    const { step } = drawnFrom(far);
    for (const [name, { from, to, across, up, by, behind }] of Object.entries(displays)) {
      const near = parts[level].map((mesh) => facesOf(mesh, by));
      // What is behind a lit face is this far behind it at the least. Close to it is the surround, 7 mm behind, or 15 on the
      // nose. From the middle distance none of the surround is behind the face: there is the paint, 36 mm behind on the tail,
      // or the glass; on the nose, 14 mm and five of the buffer's steps, wherever it is seen from. From far off
      // there is no surround at all: the paint is behind the face, 50 mm or more, or the glass, 46.
      const least = behind(level, step);
      let places = 0;
      for (let u = across[0] + 0.015; u < across[1] - 0.01; u += 0.04) for (let v = up[0] + 0.015; v < up[1] - 0.01; v += 0.03) {
        const hits = first(near, from(u, v), to), [face, next] = hits, at = `level ${level} from ${far} m, the ${name} display, ${u.toFixed(2)} across and ${v.toFixed(2)} up`;
        assert.equal(kind(face), 'lit', `${at}: first is ${face?.object.name}`);
        if (level === 0) assert.equal(kind(next), 'surround', `${at}: ${next?.object.name} is behind the face`);
        else assert.ok(hits.every((hit) => kind(hit) !== 'surround'), `${at}: the surround is behind the face`);
        const under = next ? next.distance - face.distance : Infinity;
        assert.ok(under > least, `${at}: ${next?.object.name} is ${(under * 1000).toFixed(2)} mm behind the face`);
        places++;
      }
      assert.ok(places > 40, `level ${level}, the ${name} display: ${places} places`);
    }
  }
  // (A hit on a part's face, and not on one of its sides, which slant where the body draws in.)
  const flat = (hit, to) => Math.abs(hit.face.normal.dot(to)) > 0.995;
  // (All that follows is from where the middle distance begins, 26 m, and from where it ends: the nose's from both.)
  for (const far of [26, 80]) for (const [name, { from, to, right, across, up, by, rim, out, slant }] of Object.entries(displays)) {
    if (far === 80 && name !== 'nose') continue;
    const further = out(drawnFrom(far).lift), narrower = 0.0003;
    const [close, mid] = [0, 1].map((level) => parts[level].map((mesh) => facesOf(mesh, by)));
    // From the middle distance the surround is the frame it is close to. Straight at it, all over it and a little way round
    // it: what is seen first is the lit face, the surround or neither, as it is close to; and where it is the surround, that
    // is where it was, or as much further out all over as the frame it is on. (But for the foot of the nose's, below.)
    const foot = name === 'nose' ? up[0] + 0.012 : up[0] - rim[1] - 0.03;
    const seen = { lit: 0, surround: 0, other: 0, nothing: 0 };
    for (let u = across[0] - rim[0] - 0.03; u < across[1] + rim[0] + 0.03; u += 0.0113) for (let v = foot; v < up[1] + rim[1] + 0.03; v += 0.0071) {
      const [was] = first(close, from(u, v), to), [is, ...under] = first(mid, from(u, v), to), at = `the ${name} display, ${u.toFixed(4)} across and ${v.toFixed(4)} up`;
      // (None of the surround is behind the face, right out to the face's edges: nothing of it but what is within 2 mm of
      // the face's own side, where the frame is closed on the face.)
      const deep = under.find((hit) => kind(hit) === 'surround' && hit.distance - is.distance > 0.002);
      if (kind(is) === 'lit') assert.ok(!deep, `${at}: the surround is behind the face, ${((deep?.distance - is.distance) * 1000).toFixed(2)} mm`);
      // (A place on the very edge of a face may go either way: then both are to be had within a third of a millimetre, at both
      // distances.)
      const round = (near) => [[-narrower, 0], [narrower, 0], [0, -0.0003], [0, 0.0003]].map(([du, dv]) => kind(first(near, from(u + du, v + dv), to)[0]));
      assert.ok(kind(is) === kind(was) || (round(mid).includes(kind(was)) && round(close).includes(kind(is))), `${at}: ${kind(is)} from the middle distance and ${kind(was)} close to`);
      const faces = kind(is) === 'surround' && kind(was) === 'surround' && flat(is, to) && flat(was, to), moved = faces ? was.distance - is.distance : further[0];
      assert.ok(moved > further[0] - 5e-5 && moved < further[1] + 5e-5, `${at}: the surround’s face is ${(moved * 1000).toFixed(3)} mm further out`);
      seen[kind(is)]++;
    }
    assert.ok(seen.lit > 300 && seen.surround > 150 && seen.other + seen.nothing > 100, `the ${name} display: ${JSON.stringify(seen)}`);
    // And the frame is closed on the face that stands in it: the face's sides go through the surround's along the frame's
    // inner edge. At each edge of the face, from in front and looking in under it from beside it (lookUnder): the surround is
    // seen, then the face or its side, with nothing between them to see past. (The foot of the nose's face is in the paint.)
    const upward = new Vector3(0, 1, 0), edges = { left: [right, -1, across[0]], right: [right, 1, across[1]], foot: [upward, -1, up[0]], head: [upward, 1, up[1]] };
    if (name === 'nose') delete edges.foot;
    const meets = (origin, way) => { const [hit] = first(mid, origin, way); return { kind: kind(hit), distance: hit?.distance }; };
    for (const [edge, [way, outward, limit]] of Object.entries(edges)) {
      const upright = edge === 'left' || edge === 'right', run = upright ? [Math.max(up[0], foot) + 0.012, up[1] - 0.012] : [across[0] + 0.012, across[1] - 0.012];
      const place = (along, off) => (upright ? from(off, along) : from(along, off));
      const { looks, sides, ends } = lookUnder({ meets, place, to, way, out: outward, limit, run, face: 'lit', ground: 'surround', name: `from ${far} m, the ${name} display’s ${edge} edge` });
      assert.ok(looks > 1700 && sides > 600 && sides < looks - 600, `the ${name} display’s ${edge} edge: ${sides} of ${looks} looks met the face or its side`);
      // And the surround ends there: it does not go in under the face. Straight at the edge, a tenth of a millimetre at a
      // time from 12 mm inside it: where the face or its side is first, none of the surround is 2 mm behind it.
      // And the frame begins where the face's side goes into it: past the face's edge no more of that side is seen than its
      // `slant` (the nose narrows towards its end, so the sides of a panel on it lean out as they go back: 3 mm from the
      // panel's face to the frame's).
      let lit = 0, widest = 0;
      for (const { along, at } of ends) {
        let side = 0;
        for (let off = -0.012; off < 0.0005; off += 0.0001) {
          const [hit, ...under] = first(mid, place(along, at + outward * off), to), deep = under.find((next) => kind(next) === 'surround' && next.distance - hit.distance > 0.002);
          if (kind(hit) !== 'lit') continue;
          assert.ok(!deep, `the ${name} display’s ${edge} edge, ${along.toFixed(3)} along and ${(off * 1000).toFixed(1)} mm out: the surround is ${((deep?.distance - hit.distance) * 1000).toFixed(2)} mm behind the face`);
          lit++;
          if (!flat(hit, to)) side++;
        }
        widest = Math.max(widest, side * 0.0001);
      }
      assert.ok(lit > 1300, `the ${name} display’s ${edge} edge: ${lit} places on the face`);
      assert.ok(widest < (upright ? slant : 0) + 0.00035, `the ${name} display’s ${edge} edge: ${(widest * 1000).toFixed(1)} mm of the panel’s side is seen between its face and the frame`);
    }
  }
  // The nose's display is on paint that leans back. Close to, the paint is 14 mm behind the foot of the lit face and 66 mm
  // behind its top, and the frame's sides run down into the paint. From the middle distance that is too near, where the
  // depth buffer's steps are up to 8 mm, and from far off it is nearer than one step: the paint came through the foot of
  // the face in places from 70 m, through the feet of the frame's sides from 58 m, and from 200 m through a third of the
  // face. From far off the face is thicker, outwards: the paint is 50 mm behind it or more, right down to its foot and out
  // to its ends, as it is behind the other parts of the nose. And from the middle distance the frame and the face are
  // thicker by five of the buffer's steps wherever they are seen from, and by what the paint is over the frame as it is
  // made: so the paint is five steps behind the frame where the frame goes into it, and never as little as the buffer
  // mistakes (three and a half steps were seen to be); and 15 mm more than that behind the face. (And no more than they
  // need: 5 mm thicker where the middle distance begins, a quarter of a pixel there, where it was 30.)
  const { from, to, across, up, by } = displays.nose;
  const views = [[0, 3], [1, 23], [1, 26], [1, 40], [1, 60], [1, 74], [1, 80], [2, 80]];
  const clear = views.map(([level, far]) => {
    const { step, lift } = drawnFrom(far);
    const near = parts[level].map((mesh) => facesOf(mesh, by)), gaps = { level, far, step, lift, lit: [], surround: [] };
    for (let u = -k.W * 0.42; u < k.W * 0.42; u += 0.0113) for (let v = up[0] + 0.0005; v < up[1] + 0.05; v += 0.0037) {
      const hits = first(near, from(u, v), to), [face] = hits, paint = hits.find((hit) => kind(hit) === 'other');
      if ((kind(face) === 'lit' || kind(face) === 'surround') && flat(face, to) && paint) gaps[kind(face)].push(paint.distance - face.distance);
    }
    const sum = (list) => ({ places: list.length, least: Math.min(...list), most: Math.max(...list) });
    return { ...gaps, lit: sum(gaps.lit), surround: sum(gaps.surround) };
  });
  for (const { level, far, step, lift, lit, surround } of clear) {
    const found = `level ${level} from ${far} m, where a step is ${(step * 1000).toFixed(2)} mm: the paint is ${(lit.least * 1000).toFixed(2)} mm or more behind the face at ${lit.places} places, and ${(surround.least * 1000).toFixed(2)} mm or more behind the frame at ${surround.places}`;
    assert.ok(lit.places > 7000 && (level === 2 ? surround.places === 0 : surround.places > 2000), found);
    if (level === 0) assert.ok(lit.least > 0.0135 && lit.least < 0.015 && surround.least < 0.002, found);
    if (level === 1) assert.ok(Math.abs(lit.least - 0.01393 - lift) < 0.0002 && surround.least > 5 * step && surround.least < 5 * step + 0.0003, found);
    if (level === 2) assert.ok(lit.least > 0.05 && lit.least < 0.054, found);
  }
  const thicker = Object.fromEntries(clear.filter(({ level }) => level === 1).map(({ far, lift }) => [far, lift]));
  assert.ok(thicker[26] > 0.005 && thicker[26] < 0.0056 && thicker[23] < thicker[26] && thicker[80] > 0.039 && thicker[80] < 0.04, JSON.stringify(thicker));
  // The foot of the nose's display is closed. Looking up under it from in front, at 45°, at places inside it and a
  // millimetre or a few above its foot: the underside of the lit panel is met, all along it; and from the middle distance,
  // under each side of the frame, that side's foot. (Close to, the frame's sides go on down into the paint. And the panel
  // is thicker towards the front, not moved, however far off it is: its underside has to reach back to the paint.)
  // (A leg's foot is looked for 2 mm behind the leg's face: from 26 m all but 4 mm of it is in the paint, as it is close to.)
  for (const [level, far] of [[0, 3], [1, 26], [1, 80], [2, 80]]) {
    const { lift } = drawnFrom(far), legs = level === 1;
    const near = parts[level].map((mesh) => facesOf(mesh, by)), look = new Vector3(0, 1, -1).normalize(), met = { lit: 0, surround: 0 };
    for (let u = -0.99; u < 0.99; u += 0.0097) for (const above of [0.001, 0.002, 0.003, 0.004]) {
      const part = Math.abs(u) < 0.91 ? 'lit' : Math.abs(u) > 0.932 && legs ? 'surround' : null;
      if (!part) continue;
      const [hit] = first(near, new Vector3(u, up[0] + above, part === 'lit' ? F - 0.045 : F - 0.057 + lift - above).addScaledVector(look, -0.5), look);
      assert.ok(kind(hit) === part && Math.abs(hit.point.y - up[0]) < 1e-4, `level ${level} from ${far} m, ${u.toFixed(3)} across and ${above * 1000} mm above the foot: ${kind(hit)} is met from below, ${hit?.point.y.toFixed(4)} up`);
      met[part]++;
    }
    assert.ok(met.lit > 700 && met.surround === (legs ? 48 : 0), `level ${level} from ${far} m: ${JSON.stringify(met)}`);
  }
  // And the frame is thicker, not moved: its legs go back into the paint as far up as they do close to. Looking across the
  // nose from beside it, at heights from the foot of the display to half-way up it and from just behind where the frame's
  // face is close to back to the paint: the leg's outer side is met, close to and from each end of the middle distance.
  for (const [level, far] of [[0, 3], [1, 26], [1, 80]]) {
    drawnFrom(far);
    const near = parts[level].map((mesh) => facesOf(mesh, by)), across = new Vector3(-1, 0, 0);
    let met = 0;
    for (let v = up[0] + 0.01; v < up[0] + 0.1; v += 0.01) {
      const [paint] = first(near, new Vector3(1.03, v, F + 0.5), to).filter((hit) => kind(hit) === 'other');
      for (let depth = 0.057; depth < paint.distance - 0.5 - 0.002; depth += 0.002) {
        const [hit] = first(near, new Vector3(1.4, v, F - depth), across);
        assert.ok(kind(hit) === 'surround' && Math.abs(hit.face.normal.x) > 0.9, `level ${level} from ${far} m, ${v.toFixed(2)} up and ${(depth * 1000).toFixed(0)} mm into the nose: ${kind(hit)} is met from beside the display`);
        met++;
      }
    }
    assert.ok(met > 40, `level ${level} from ${far} m: ${met} places on the leg’s side`);
  }
  // The nose's surround comes down 5 cm past the foot of its face, and close to all of that is under the paint: 12 mm under
  // it at the bottom and 1 mm where the face begins. From the middle distance the surround stops at the foot of the face,
  // and there is nothing dark under the paint below it.
  const under = [0, 1].map((level) => {
    const near = parts[level].map((mesh) => facesOf(mesh, by));
    let dark = 0, places = 0;
    for (let u = across[0] - 0.05; u < across[1] + 0.05; u += 0.03) for (let v = up[0] - 0.045; v < up[0] - 0.003; v += 0.006) {
      const hits = first(near, from(u, v), to);
      assert.ok(hits.length && kind(hits[0]) === 'other', `level ${level}, ${u.toFixed(2)} across and ${v.toFixed(3)} up: ${kind(hits[0])} under the nose display`);
      if (hits.some((hit) => kind(hit) === 'surround')) dark++;
      places++;
    }
    return { dark, places };
  });
  assert.ok(under[0].places > 400 && under[0].dark === under[0].places && under[1].dark === 0, `under the paint below the nose display: ${JSON.stringify(under)}`);
});

// (A part that lies close on another has two bad sizes to choose from at a level of detail that is drawn over a range: as
// it is close to, the two flicker through each other at the far end; thick enough for the far end, it jumps out by all of
// that where the level changes. A bus's nose display was 30 mm thicker from the middle distance, which begins at 26 m,
// where a pixel is 22 mm.)
test('a part that stands off by the distance is thicker by so many of the depth buffer’s steps where it is seen from, and no more: its back stays where it was, whichever way it faces and whatever it is on; and a bus’s nose display is two of them from the middle distance', () => {
  const game = new PerspectiveCamera(50, 1, 0.05, 450);
  // A step of the buffer goes by the square of the distance, and by the near plane: 0.8 mm at 26 m from the game's camera,
  // 7.6 mm at 80 m; half that from a camera whose near plane is twice as far off; and the same everywhere for a camera
  // without perspective.
  assert.ok(Math.abs(depthStep(game, 26) - 0.000806) < 2e-6 && Math.abs(depthStep(game, 80) - 0.00763) < 2e-5, `${depthStep(game, 26)}, ${depthStep(game, 80)}`);
  assert.ok(Math.abs(depthStep(game, 80) / depthStep(game, 40) - 4) < 1e-9);
  const coarse = new PerspectiveCamera(50, 1, 0.1, 450);
  assert.ok(Math.abs(depthStep(coarse, 60) / depthStep(game, 60) - 0.4999) < 1e-3);
  const plan = new OrthographicCamera(-50, 50, 50, -50, 1, 201);
  assert.ok(depthStep(plan, 10) === depthStep(plan, 150) && Math.abs(depthStep(plan, 10) - 200 / 2 ** 24) < 1e-12);

  // A slab 31 mm deep with its back 1.25 m along each axis in turn, in a group that is moved and turned, and a different
  // size each way; and then mirrored; and then twice the size across, three times as tall and half as long again. Seen
  // from 5 m, from each end of the middle distance and from further than any level is drawn: in the group's own space
  // its back is where it was, its face is further out by five steps and what it was sunk by, or by `most`, in metres of
  // the world; and it is no other size or anywhere else. Its place in the world is the group's and its own.
  const STEPS = 5, SUNK = 0.001, MOST = 0.1, back = 1.25, deep = 1 / 32, own = new Box3(), within = new Matrix4(), centre = new Vector3(), eye = new Vector3();
  let looks = 0;
  for (const along of ['x', 'y', 'z']) for (const [mirror, size] of [[1, 1], [-1, 1], [-1, 2]]) {
    const sizes = { x: 0.5, y: 0.25, z: 0.375, [along]: deep }, slab = new BoxGeometry(sizes.x, sizes.y, sizes.z);
    slab.translate(...['x', 'y', 'z'].map((axis) => (axis === along ? back + deep / 2 : 0.25)));
    const mesh = standsOff(new Mesh(slab), { back, deep, steps: STEPS, sunk: SUNK, along, most: MOST }), group = new Group();
    assert.notEqual(mesh.onBeforeRender, Object3D.prototype.onBeforeRender);
    group.position.set(3, 1, -7);
    group.rotation.set(0.2, 0.7, -0.1);
    const scale = { x: mirror * size, y: size * size * 0.75, z: size * 0.75 };
    group.scale.set(scale.x, scale.y, scale.z);
    group.add(mesh);
    group.updateMatrixWorld(true);
    slab.computeBoundingBox();
    const made = slab.boundingBox.clone();
    made.getCenter(centre).applyMatrix4(group.matrixWorld);
    for (const [far, aside] of [[5, 0], [26, 0], [80, 0], [80, 0.5], [400, 0]]) {
      // (`aside` turns the camera away from the slab: the buffer goes by how far in front of the camera it is, which is less.)
      game.position.copy(centre).add(eye.set(0.3, 0.2, 1).normalize().multiplyScalar(far));
      game.lookAt(centre);
      game.rotateY(aside);
      game.updateMatrixWorld(true);
      const thicker = Math.min(MOST, SUNK + STEPS * depthStep(game, far * Math.cos(aside)));
      for (let again = 0; again < 2; again++) {
        mesh.onBeforeRender(null, null, game);
        own.copy(made).applyMatrix4(mesh.matrix);
        const at = `along ${along}, mirrored ${mirror}, size ${size}, from ${far} m and ${aside} aside`;
        for (const axis of ['x', 'y', 'z']) {
          const face = axis === along ? made.max[axis] + thicker / Math.abs(scale[axis]) : made.max[axis];
          assert.ok(Math.abs(own.min[axis] - made.min[axis]) < 1e-12 && Math.abs(own.max[axis] - face) < 1e-9, `${at}: ${axis} from ${own.min[axis]} to ${own.max[axis]}, and ${face} was looked for`);
        }
        within.multiplyMatrices(group.matrixWorld, mesh.matrix);
        assert.ok(within.elements.every((value, i) => Math.abs(value - mesh.matrixWorld.elements[i]) < 1e-12), `${at}: its place in the world`);
        looks++;
      }
      if (far === 400) assert.equal(thicker, MOST);
    }
    // And through a camera without perspective it is as thick everywhere.
    plan.position.copy(centre).add(eye.set(0, 100, 0));
    plan.lookAt(centre);
    plan.updateMatrixWorld(true);
    mesh.onBeforeRender(null, null, plan);
    own.copy(made).applyMatrix4(mesh.matrix);
    assert.ok(Math.abs(own.max[along] - made.max[along] - (SUNK + STEPS * 200 / 2 ** 24) / Math.abs(scale[along])) < 1e-9, `along ${along}: ${own.max[along] - made.max[along]} thicker in plan`);
  }
  assert.equal(looks, 90);

  // A bus's nose display, from the middle distance: its dark surround and its lit panel are such parts, a mesh each, and
  // nothing else of any vehicle's is. They are drawn at that level and at no other. The surround is in the metal of the
  // trim and casts a shadow, as the trim does; the panel is in the light of the lamps, whatever they are in, and casts
  // none. Every bus has them of the same shapes.
  const standing = (car) => { const found = []; car.obj.traverse((o) => { if (o.isMesh && (o.name === 'surround:mid' || o.name === 'display:mid')) found.push(o); }); return found.sort((a, b) => a.name.localeCompare(b.name)); };
  const named = (car, name) => { let found; car.obj.traverse((o) => { if (o.name === name) found = o; }); return found; };
  for (const name of CAR_KINDS) {
    const car = makeCar(2, { kind: name }), parts = standing(car);
    assert.equal(parts.length, KINDS[name].bus ? 2 : 0, `${name}: ${parts.map((mesh) => mesh.name)}`);
    if (!parts.length) continue;
    const [display, surround] = parts;
    assert.ok(display.name === 'display:mid' && surround.name === 'surround:mid');
    for (const mesh of parts) assert.notEqual(mesh.onBeforeRender, Object3D.prototype.onBeforeRender, `${mesh.name}: asks nothing of the renderer`);
    // (They ride on the body, as the trim they stand on does, and lean and bounce with it.)
    for (const mesh of parts) assert.ok(mesh.parent === named(car, 'trim:mid').parent, `${mesh.name} is on ${mesh.parent.name || mesh.parent.type}, and the trim on ${named(car, 'trim:mid').parent.type}`);
    for (const level of [0, 1, 2]) for (const mesh of parts) assert.equal(drawn(car, level).includes(mesh), level === 1, `${mesh.name} at level ${level}`);
    assert.ok(surround.material === named(car, 'trim:mid').material && surround.castShadow && surround.receiveShadow, 'the surround is in the trim’s metal, and in the sun');
    assert.ok(display.material === named(car, 'lamps:mid').material && !display.castShadow, 'the panel is in the lamps’ light');
    const other = standing(makeCar(5, { kind: name }));
    assert.ok(other[0].geometry === display.geometry && other[1].geometry === surround.geometry, 'two buses share the shapes');
    // Nothing of the display is left in the trim or the lamps there: no corner in the surround's dark or the panel's light
    // on the nose over the screen. (Twice over, the one behind would be the one that is not made thicker.)
    const { L, H } = KINDS[name];
    for (const [mesh, colour] of [[named(car, 'trim:mid'), '#0b0b0c'], [named(car, 'lamps:mid'), '#815429']]) {
      const { position, color } = mesh.geometry.attributes, want = new Color(colour);
      let left = 0;
      for (let i = 0; i < position.count; i++) {
        const there = position.getZ(i) > L / 2 - 0.1 && position.getY(i) > H - 0.5 && Math.abs(position.getX(i)) < 1.1;
        if (there && Math.abs(color.getX(i) - want.r) < 1e-3 && Math.abs(color.getY(i) - want.g) < 1e-3 && Math.abs(color.getZ(i) - want.b) < 1e-3) left++;
      }
      assert.equal(left, 0, `${mesh.name}: ${left} corners of the display’s are in it`);
    }
    // And they are as they are close to until they are drawn: the panel's face is 20 mm in front of its back, the surround's 30.
    for (const [mesh, depth] of [[display, 0.02], [surround, 0.03]]) {
      const box = new Box3().setFromBufferAttribute(mesh.geometry.attributes.position);
      assert.ok(Math.abs(box.max.z - box.min.z - depth) < 1e-6 && mesh.scale.z === 1 && mesh.position.z === 0, `${mesh.name}: ${box.max.z - box.min.z} deep`);
    }
  }
});

test('a box truck’s door glass is over everything drawn under it: the dark of the cab, the seats, and whoever is driving', () => {
  const k = KINDS.boxTruck, F = k.L / 2, back = F - k.cabL, x = k.cabW / 2, sill = k.belt + 0.02, head = k.cabH - 0.2;
  const car = makeCar(0, { kind: 'boxTruck' });
  car.obj.updateMatrixWorld(true);
  const ray = new Raycaster();
  const is = (hit, color) => {
    const c = hit.object.geometry.attributes.color, want = new Color(color), i = hit.face.a;
    return Boolean(c) && Math.abs(c.getX(i) - want.r) < 1e-3 && Math.abs(c.getY(i) - want.g) < 1e-3 && Math.abs(c.getZ(i) - want.b) < 1e-3;
  };
  for (const level of [0, 1]) {
    const meshes = drawn(car, level), glass = meshes.find((mesh) => mesh.name.split(':')[0] === 'glass');
    // What is nearest under the glass is this far under it: the layers are 3 mm apart close to, and 5 mm or 7 from the middle distance.
    const [least, most] = [[0.0025, 0.0065], [0.0045, 0.0125]][level];
    for (const s of [-1, 1]) {
      const seen = { dark: 0, cloth: 0, driver: 0 };
      // Looking in through the pane, all over it from its rear edge to where the mirror stands before it.
      for (let z = back + 0.34; z < F - 0.55; z += 0.06) for (let y = sill + 0.03; y < head - 0.03; y += 0.06) {
        ray.set(new Vector3(s * (x + 0.5), y, z), new Vector3(-s, 0, 0));
        const [first, next] = ray.intersectObjects(meshes, false), at = `level ${level}, side ${s}, ${y.toFixed(2)} up and ${z.toFixed(2)} along`;
        assert.ok(first && next && first.object === glass, `${at}: first is ${first?.object.name}`);
        const under = next.distance - first.distance;
        assert.ok(under > least && under < most, `${at}: ${next.object.name} is ${(under * 1000).toFixed(2)} mm under the glass`);
        if (is(next, '#131517')) seen.dark++;
        if (is(next, '#2c2f31')) seen.cloth++;
        if (is(next, FIGURES[car.driver].top)) seen.driver++;
      }
      // (From the kerb's side whoever is driving is in the cab's shade, and so not in their own colours; and the seats are close to only.)
      assert.ok(seen.dark > 50 && (level || seen.cloth > 5) && (s > 0 || seen.driver > 3), `level ${level}, side ${s}: ${JSON.stringify(seen)}`);
    }
  }
});

// (The kerb wagon's seats stand in a well as wide as its cabin, which is wider than the space between its rear wheels. Where
// a wheel's housing is, the well goes round it: its floor is narrower there, its wall starts above the arch's lining, and
// the back seats sit between the two housings. Before, a wall went through each housing and the wheel in it.)
test('from outside, nothing of the kerb wagon’s cabin is seen in a rear wheel’s housing: no floor or wall of its well, and no seat', () => {
  const k = KINDS.curbWagon, [, zr] = axles(k), reach = k.r + ARCH_ROOM;
  const car = makeCar(0, { kind: 'curbWagon' });
  car.obj.updateMatrixWorld(true);
  const ray = new Raycaster();
  // The well's floor, its walls and its ledges; a seat's cushion, its back and its head rest, close to and from the middle distance.
  const cabin = ['#424240', '#444648', '#36393a', '#545657', '#505354', '#5d6060', '#494c4d'].map((c) => new Color(c));
  const cheekTone = new Color('#171818');
  const same = (hit, want) => {
    const c = hit.object.geometry.attributes.color, i = hit.face.a;
    return Boolean(c) && Math.abs(c.getX(i) - want.r) < 1e-3 && Math.abs(c.getY(i) - want.g) < 1e-3 && Math.abs(c.getZ(i) - want.b) < 1e-3;
  };
  // (Only what is by a housing is looked through: of the body's meshes, the faces that reach as far along as it and as far out. Close
  // to, a wheel is a mesh of its own and is left off: nothing of the cabin is behind the tyre either. From the middle distance it is on.)
  const byHousing = (mesh, s) => mesh.name && facesOf(mesh, (corners) => {
    const zs = corners.map((c) => c.z);
    return Math.max(...corners.map((c) => s * c.x)) > 0.5 && Math.min(...zs) < zr + reach + 0.05 && Math.max(...zs) > zr - reach - 0.05;
  });
  for (const level of [0, 1]) {
    const all = drawn(car, level);
    for (const s of [-1, 1]) {
      const meshes = all.map((mesh) => byHousing(mesh, s)).filter(Boolean);
      let cheek = 0;
      // Looking straight in at the arch, all over it: from the ground to the top of its lining, and as far ahead of the axle and behind it as the lining goes.
      for (let y = 0.02; y < k.r + reach; y += 0.03) for (let z = zr - reach; z < zr + reach; z += 0.03) {
        ray.set(new Vector3(s * 3, y, z), new Vector3(-s, 0, 0));
        // (What faces the other way is not drawn: the cabin's side of a housing is one such.)
        const [first, next] = ray.intersectObjects(meshes, false).filter((hit) => hit.face.normal.clone().transformDirection(hit.object.matrixWorld).x * s > 0);
        if (!first) continue;
        const at = `level ${level}, side ${s}, ${y.toFixed(2)} up and ${z.toFixed(2)} along`;
        assert.ok(!cabin.some((want) => same(first, want)), `${at}: the cabin, at ${first.point.x.toFixed(3)} across`);
        if (!same(first, cheekTone)) continue;
        cheek++;
        // (Nor is the cabin close under the cheek, facing as it does: the edge of the well's floor is behind it. From 80 m, the
        // far end of the middle distance, two faces less than 8 mm apart are one depth, and the two would be drawn turn about.)
        if (next && cabin.some((want) => same(next, want))) assert.ok(next.distance - first.distance > 0.008, `${at}: the cabin is ${((next.distance - first.distance) * 1000).toFixed(1)} mm under the cheek`);
      }
      // What is seen there instead, past the tyre: the cheek that closes the housing behind it.
      assert.ok(cheek > (level ? 40 : 200), `level ${level}, side ${s}: the cheek at ${cheek} places`);
    }
  }
});

// (The rack on the sensor car's roof is an oval in plan, and its eight cameras look out of the wall of it. Each was set on an
// oval of its own inside the wall's and turned as if the wall were round: six of the eight had part of their faces in the wall,
// and the two that look back to either side lay in it, two colours in one plane.)
test('each of the sensor car’s roof cameras stands off the wall of its rack: all of its face is seen, and the wall is well behind it', () => {
  const k = KINDS.sensorCar, cameras = roofCameras(k), reach = 0.5;
  assert.equal(cameras.length, 8);
  const car = makeCar(0, { kind: 'sensorCar' });
  car.obj.updateMatrixWorld(true);
  const ray = new Raycaster(), lens = new Color('#25394b');
  const isLens = (hit) => {
    const c = hit.object.geometry.attributes.color, i = hit.face.a;
    return Math.abs(c.getX(i) - lens.r) < 1e-3 && Math.abs(c.getY(i) - lens.g) < 1e-3 && Math.abs(c.getZ(i) - lens.b) < 1e-3;
  };
  // Close to, a camera's face is 5 mm off the wall where it is nearest. From the middle distance the rack is eight-sided, and
  // the cameras stand further off it: there, at 80 m, two faces less than 8 mm apart are one depth.
  for (const [level, least] of [[0, 0.004], [1, 0.008]]) {
    // (Only what is over the roof is looked through.)
    const rack = facesOf(drawn(car, level).find((mesh) => mesh.name.split(':')[0] === 'trim'), (corners) => corners.some((c) => c.y > k.H));
    for (const { x, y, z, yaw } of cameras) {
      const out = new Vector3(Math.sin(yaw), 0, Math.cos(yaw)), across = new Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
      // All over its face, short of its rounded edge.
      for (let u = -0.055; u < 0.056; u += 0.011) for (let v = -0.015; v < 0.016; v += 0.015) {
        ray.set(new Vector3(x, y + v, z).addScaledVector(across, u).addScaledVector(out, reach), out.clone().negate());
        const [first, next] = ray.intersectObject(rack, false).filter((hit) => hit.face.normal.clone().transformDirection(rack.matrixWorld).dot(out) > 0);
        const at = `level ${level}, the camera looking ${yaw.toFixed(2)}, ${u.toFixed(3)} across and ${v.toFixed(3)} up`;
        assert.ok(first && isLens(first), `${at}: the camera is not what is seen`);
        // (Its face is where it is said to be: half its depth out from its middle.)
        assert.ok(Math.abs(reach - first.distance - ROOF_CAMERA.d / 2) < 1e-4, `${at}: its face is ${((reach - first.distance) * 1000).toFixed(1)} mm out`);
        assert.ok(next && !isLens(next) && next.distance - first.distance > least, `${at}: the wall is ${(((next?.distance ?? NaN) - first.distance) * 1000).toFixed(1)} mm behind its face`);
      }
    }
  }
});

/**
 * A wing mirror among `meshes`, found by its silver on side `s`: the silver's corners and their middle, the way it looks, the
 * ways across and up it, and half its width and height. The body's bend leans a mirror over, so its silver is a slanted
 * face, wider from corner to corner than it is across. `at(u, v, back)` is a place by the silver's own sides: u and v are
 * 1 at its edges, and `back` is metres behind it, into the case. `place` is the other way about.
 */
function mirrorOn(meshes, s, mirror) {
  const corners = [];
  for (const p of meshes.filter((mesh) => mesh.geometry.attributes.color).flatMap((mesh) => tinted(mesh, '#889aa3').map((q) => q.applyMatrix4(mesh.matrixWorld)))) {
    if (p.x * s > 0 && !corners.some((q) => q.distanceTo(p) < 1e-5)) corners.push(p);
  }
  assert.equal(corners.length, 4, `${mirror}: ${corners.length} corners of silver`);
  const middle = corners.reduce((sum, p) => sum.clone().add(p), new Vector3()).divideScalar(4);
  // (The body's bend leaves it a hair off flat: the way it looks is taken over every three of its corners.)
  const out = new Vector3();
  for (const [i, j, k] of [[0, 1, 2], [0, 1, 3], [0, 2, 3], [1, 2, 3]]) {
    const square = corners[j].clone().sub(corners[i]).cross(corners[k].clone().sub(corners[i]));
    out.addScaledVector(square, square.z > 0 ? -1 : 1);
  }
  out.normalize();
  assert.ok(out.z < -0.9, `${mirror}: it looks along ${out.toArray().map((v) => v.toFixed(2))}`);
  const warp = Math.max(...corners.map((p) => Math.abs(p.clone().sub(middle).dot(out))));
  assert.ok(warp < 5e-4, `${mirror}: its silver is ${(warp * 1000).toFixed(2)} mm off flat`);
  const up = new Vector3(0, 1, 0), along = new Vector3().crossVectors(up, out).normalize();
  const reach = (axis) => Math.max(...corners.map((p) => Math.abs(p.clone().sub(middle).dot(axis))));
  // Half of the silver across, along its top and bottom, and half of it up, along its lean.
  const [a, b, c, d] = [...corners].sort((p, q) => p.y - q.y || 0), low = [a, b].sort((p, q) => p.dot(along) - q.dot(along)), top = [c, d].sort((p, q) => p.dot(along) - q.dot(along));
  const e1 = top[1].clone().sub(top[0]).add(low[1]).sub(low[0]).multiplyScalar(0.25), e2 = top[0].clone().add(top[1]).sub(low[0]).sub(low[1]).multiplyScalar(0.25);
  const at = (u, v, back = 0) => middle.clone().addScaledVector(e1, u).addScaledVector(e2, v).addScaledVector(out, -back);
  const place = (p) => {
    const from = p.clone().sub(middle), back = -from.dot(out), flat = from.addScaledVector(out, back);
    const [m11, m12, m22, r1, r2] = [e1.dot(e1), e1.dot(e2), e2.dot(e2), flat.dot(e1), flat.dot(e2)], det = m11 * m22 - m12 * m12;
    return { u: (r1 * m22 - r2 * m12) / det, v: (r2 * m11 - r1 * m12) / det, back };
  };
  return { corners, middle, out, up, along, wide: reach(along), high: reach(up), at, place };
}

// (A wing mirror is a lens over a silver backing, set in a dark gasket in the back of its case, and every kind has the same
// one. Close to, the lens is 3 mm off the silver, the silver 1 mm off the gasket's face, and the case's back 12 mm behind
// that. From the middle distance the depth buffer's steps are up to 9 mm. The three stood 12 mm apart there, and still the
// gasket showed through the silver at single distances. So from there the silver is let into the gasket's face, the case
// has no back behind it, and the lens stands 24 mm off it.)
test('a wing mirror’s lens stands off its silver on every kind: close to, the silver stands off its gasket, and from the middle distance it is let into the gasket’s face with nothing close behind it', () => {
  const ray = new Raycaster();
  const same = (hit, color) => {
    const c = hit.object.geometry.attributes.color, want = new Color(color), i = hit.face.a;
    return Boolean(c) && Math.abs(c.getX(i) - want.r) < 1e-3 && Math.abs(c.getY(i) - want.g) < 1e-3 && Math.abs(c.getZ(i) - want.b) < 1e-3;
  };
  const silver = '#889aa3', gasket = '#141516', mm = (d) => `${(d * 1000).toFixed(2)} mm`;
  for (const kind of CAR_KINDS) {
    const car = makeCar(0, { kind });
    car.obj.updateMatrixWorld(true);
    for (const level of [0, 1]) {
      // The lens is this far off the silver at the least. (Close to it is 3 mm off, and from the middle distance 24 mm.)
      const lens = [0.002, 0.02][level];
      const all = drawn(car, level).filter((mesh) => mesh.name);
      for (const s of [-1, 1]) {
        // A mirror is found by its silver.
        const mirror = `${kind}, level ${level}, side ${s}`;
        const { corners, middle, out, up, along, wide, high } = mirrorOn(all, s, mirror);
        // (Only what is by the mirror is looked through.)
        const near = all.map((mesh) => {
          const here = middle.clone().applyMatrix4(mesh.matrixWorld.clone().invert());
          return facesOf(mesh, (points) => points.some((p) => p.distanceTo(here) < 0.4));
        });
        // What is met looking straight at the face from behind the vehicle, nearest first.
        const look = (from) => {
          ray.set(from.clone().addScaledVector(out, 0.3), out.clone().negate());
          ray.far = 0.45;
          return ray.intersectObjects(near, false);
        };
        const across = (a, b) => middle.clone().addScaledVector(along, a).addScaledVector(up, b);
        // The places are the middle of the face. (Its layers are apart, so by an edge one of them is seen past another's;
        // and the body's bend makes a slanted face of it, wider from corner to corner than it is across.)
        let places = 0;
        for (let a = -wide + 0.035; a < wide - 0.03; a += 0.015) for (let b = -high + 0.02; b < high - 0.015; b += 0.015) {
          const hits = look(across(a, b)), i = hits.findIndex((hit) => same(hit, silver)), at = `${mirror}, ${a.toFixed(3)} across and ${b.toFixed(3)} up`;
          assert.ok(i >= 0, `${at}: no silver`);
          // The lens is the last thing before the silver.
          const [before, behind] = [hits[i - 1], hits[i + 1]];
          assert.ok(before && before.object.name.split(':')[0] === 'glass', `${at}: ${before?.object.name} is before the silver`);
          assert.ok(hits[i].distance - before.distance > lens, `${at}: the lens is ${mm(hits[i].distance - before.distance)} off the silver`);
          if (level) {
            // From the middle distance the case is open behind it: what is next is inside the case, well back.
            assert.ok(!behind || behind.distance - hits[i].distance > 0.03, `${at}: ${behind?.object.name} is ${mm(behind?.distance - hits[i].distance)} behind the silver`);
          } else {
            // Close to, the gasket is the first thing behind it, and the case's back is behind the gasket.
            assert.ok(behind && same(behind, gasket), `${at}: ${behind?.object.name} is behind the silver`);
            assert.ok(behind.distance - hits[i].distance > 0.0007, `${at}: the silver is ${mm(behind.distance - hits[i].distance)} off the gasket`);
            const back = hits[i + 2]?.distance - hits[i].distance;
            assert.ok(back > 0.011 && back < 0.03, `${at}: the case’s back is ${mm(back)} behind the silver`);
          }
          places++;
        }
        assert.ok(places > 20, `${mirror}: ${places} places`);
        // From the middle distance nothing is close behind the silver out to its edges either. (Behind its corners is the
        // case's shoulder, 22 mm back.)
        let edges = 0;
        if (level) for (let a = -wide + 0.004; a < wide - 0.003; a += 0.008) for (let b = -high + 0.004; b < high - 0.003; b += 0.008) {
          const hits = look(across(a, b)), i = hits.findIndex((hit) => same(hit, silver));
          if (i < 0) continue;
          const behind = hits[i + 1];
          assert.ok(!behind || behind.distance - hits[i].distance > 0.02, `${mirror}, ${a.toFixed(3)} across and ${b.toFixed(3)} up: ${behind?.object.name} is ${mm(behind?.distance - hits[i].distance)} behind the silver`);
          edges++;
        }
        assert.ok(!level || edges > 4 * places, `${mirror}: ${edges} places out to the edges`);
        // The gasket is a frame round the silver: just past the middle of each side of it, the gasket's face is the first
        // thing that is not the lens. Close to that face is 1 mm behind the silver, and from the middle distance level with it.
        for (const [axis, sign] of [[along, -1], [along, 1], [up, -1], [up, 1]]) {
          const [p, q] = [...corners].sort((m, n) => sign * (n.clone().sub(middle).dot(axis) - m.clone().sub(middle).dot(axis)));
          const half = p.clone().add(q).multiplyScalar(0.5), away = new Vector3().crossVectors(out, q.clone().sub(p)).normalize();
          if (away.dot(half.clone().sub(middle)) < 0) away.negate();
          const first = look(half.addScaledVector(away, 0.0007)).find((hit) => hit.object.name.split(':')[0] !== 'glass');
          const at = `${mirror}, past the silver’s side ${sign} ${axis === up ? 'up' : 'across'}`;
          assert.ok(first && same(first, gasket), `${at}: ${first?.object.name} is seen, and it is not the gasket`);
          const back = first.distance - 0.3;
          assert.ok(level ? Math.abs(back) < 1e-4 : back > 0.0007 && back < 0.0013, `${at}: the gasket’s face is ${mm(back)} behind the silver`);
        }
      }
    }
  }
});

/** The faces of a mesh from `facesOf` that are joined, corner to corner, to the one a ray met at `hit`: one part of it, as a mesh in the same place. */
function partAt(hit) {
  const mesh = hit.object, { position, color } = mesh.geometry.attributes, index = mesh.geometry.index.array;
  const corner = (i) => `${Math.round(position.getX(i) * 1e6)},${Math.round(position.getY(i) * 1e6)},${Math.round(position.getZ(i) * 1e6)}`;
  const round = new Map();
  for (let i = 0; i < index.length; i++) {
    const key = corner(index[i]);
    if (!round.has(key)) round.set(key, []);
    round.get(key).push(Math.floor(i / 3));
  }
  const faces = new Set([hit.faceIndex]), todo = [hit.faceIndex];
  while (todo.length) {
    const face = todo.pop();
    for (let j = 0; j < 3; j++) for (const next of round.get(corner(index[face * 3 + j]))) {
      if (!faces.has(next)) { faces.add(next); todo.push(next); }
    }
  }
  const part = new BufferGeometry().setAttribute('position', position);
  if (color) part.setAttribute('color', color);
  const there = new Mesh(part.setIndex([...faces].flatMap((face) => [index[face * 3], index[face * 3 + 1], index[face * 3 + 2]])), mesh.material);
  there.name = mesh.name;
  there.matrixWorld.copy(mesh.matrixWorld);
  there.userData = { of: mesh, faces };
  return there;
}

// (From the middle distance a mirror's case has no back behind its silver. What is left of the back is a wall under its
// rim, which ends inside the gasket: so nothing is seen into the case, and from in front and from its sides it is the
// case it is close to. Only under the rim, in the slot the gasket overhangs, the wall is not the back it stands for.)
test('from the middle distance a wing mirror’s case is the case it is close to, from in front and from its sides, and is closed behind', () => {
  const ray = new Raycaster(), rad = Math.PI / 180, bothSides = new MeshPhongMaterial({ side: DoubleSide });
  const same = (hit, color) => {
    const c = hit.object.geometry.attributes.color, want = new Color(color), i = hit.face.a;
    return Boolean(c) && Math.abs(c.getX(i) - want.r) < 1e-3 && Math.abs(c.getY(i) - want.g) < 1e-3 && Math.abs(c.getZ(i) - want.b) < 1e-3;
  };
  for (const kind of CAR_KINDS) {
    const k = KINDS[kind], car = makeCar(0, { kind });
    car.obj.updateMatrixWorld(true);
    for (const s of [-1, 1]) {
      const [close, mid] = [0, 1].map((level) => {
        const all = drawn(car, level).filter((mesh) => mesh.name), which = `${kind}, level ${level}, side ${s}`;
        const mirror = mirrorOn(all, s, which);
        const near = all.filter((mesh) => ['paint', 'trim'].includes(mesh.name.split(':')[0])).map((mesh) => {
          const here = mirror.middle.clone().applyMatrix4(mesh.matrixWorld.clone().invert());
          return facesOf(mesh, (points) => points.every((p) => p.distanceTo(here) < 0.35));
        });
        // The mirror's own parts, each found by a look at it: its case from in front, and from behind its silver and, just
        // past the silver's side, its gasket. (Not its arm, nor the body's panels.) A car's case is in its paint, and a tall
        // vehicle's is dark trim.
        const parts = [];
        for (const [name, from, back, is] of [
          ['case', mirror.at(0, 0, 0.5), 1, (hit) => (k.bus || k.van || k.box ? same(hit, '#24282b') : hit.object.name.split(':')[0] === 'paint')],
          ['silver', mirror.at(0, 0, -0.3), -1, (hit) => same(hit, '#889aa3')],
          ['gasket', mirror.at(1.01, 0, -0.3), -1, (hit) => same(hit, '#141516')],
        ]) {
          ray.set(from, mirror.out.clone().multiplyScalar(back));
          ray.far = 0.6;
          const first = ray.intersectObjects(near, false)[0];
          assert.ok(first && is(first), `${which}: looking for its ${name}, ${first?.object.name} is met`);
          if (!parts.some((part) => part.userData.of === first.object && part.userData.faces.has(first.faceIndex))) parts.push(partAt(first));
        }
        return { ...mirror, parts };
      });
      const { out, along, at } = mid, rise = new Vector3().crossVectors(out, along), mirror = `${kind}, side ${s}`;
      // A way to look: `turn` round the mirror's face, and `tilt` from edge on (0) to straight at the face from behind (90) or at the case from in front (-90).
      const way = (turn, tilt) => along.clone().multiplyScalar(Math.cos(turn * rad)).addScaledVector(rise, Math.sin(turn * rad)).multiplyScalar(Math.cos(tilt * rad)).addScaledVector(out, -Math.sin(tilt * rad)).normalize();

      // The same case. Through places all over it, from in front and from every side, the first thing met is where it is close
      // to. (A look that goes in under the rim, less than 34 mm ahead of the silver, meets the wall or what it hid: within
      // 12 mm of what was met there close to.)
      const ahead = (hit) => mid.place(hit.point).back;
      let met = 0, under = 0;
      for (const x of [-0.9, 0, 0.9]) for (const y of [-0.9, 0, 0.9]) for (const z of [-0.9, 0, 0.9]) {
        const through = at(x / 0.82, y / 0.76, 0.084 + z * 0.085);
        for (const tilt of [-90, -60, -30, 0]) for (let turn = 0; turn < (tilt === -90 ? 1 : 360); turn += 45) {
          const d = way(turn, tilt);
          ray.set(through.clone().addScaledVector(d, -0.4), d);
          ray.far = 0.8;
          const [was, is] = [close, mid].map((level) => ray.intersectObjects(level.parts, false)[0]);
          if (!was && !is) continue;
          const seen = (hit) => (hit ? `${hit.object.name} at ${(hit.distance * 1000).toFixed(2)} mm, ${(ahead(hit) * 1000).toFixed(1)} mm ahead of the silver` : 'nothing');
          const look = `${mirror}, looking ${turn} round and ${tilt} tilted through ${[x, y, z]}: ${seen(was)} close to, ${seen(is)} from the middle distance`;
          assert.ok(was && is, look);
          if (Math.abs(was.distance - is.distance) < 1e-5) { met++; continue; }
          assert.ok(ahead(was) < 0.034 && ahead(is) < 0.034 && Math.abs(was.distance - is.distance) < 0.012, look);
          under++;
        }
      }
      assert.ok(met > 300 && under < 5, `${mirror}: ${met} looks met the same, and ${under} went in under the rim`);

      // Closed. Towards places inside the case, level with the gap between the gasket's back and the case's rim, from behind
      // and from every side: the first thing met shows its outside. (Its inside would be the case seen into.)
      const solid = mid.parts.map((part) => {
        const whole = new Mesh(part.geometry, bothSides);
        whole.name = part.name;
        whole.matrixWorld.copy(part.matrixWorld);
        return whole;
      });
      for (const x of [-0.75, 0, 0.75]) for (const y of [-0.6, 0.6]) for (const back of [0.0245, 0.026]) {
        const within = at(x, y, back);
        for (let turn = 0; turn < 360; turn += 20) for (const tilt of [-20, -8, -3, 0, 3, 8, 20, 50, 90]) {
          const d = way(turn, tilt);
          ray.set(within.clone().addScaledVector(d, -1), d);
          ray.far = 1.3;
          const first = ray.intersectObjects(solid, false)[0];
          const look = `${mirror}, looking ${turn} round and ${tilt} tilted at ${[x, y]}, ${back * 1000} mm into the case`;
          assert.ok(first, `${look}: nothing is met`);
          assert.ok(first.face.normal.clone().transformDirection(first.object.matrixWorld).dot(d) < 0, `${look}: the inside of ${first.object.name} is seen, ${(first.distance * 1000).toFixed(1)} mm off`);
        }
      }
    }
  }
});

// (A bus's nose is in layers: the band across the paint, the lamp panels over the band, the bumper across the panels' feet,
// and the headlamps over panel and bumper. From the middle distance the faces of the four were 10, 5 and 10 mm apart, as
// they are close to: for the bumper and the panels that is less than the depth buffer can tell apart there, where its steps
// are up to 8 mm, and for the others not much more.)
test('on a bus’s nose the headlamps stand off the bumper, the bumper off the lamp panels and the panels off the band: from the middle distance by more than the depth buffer’s step', () => {
  const k = KINDS.bus, F = k.L / 2;
  const car = makeCar(0, { kind: 'bus' });
  car.obj.updateMatrixWorld(true);
  const ray = new Raycaster();
  const same = (hit, color) => {
    const c = hit.object.geometry.attributes.color, want = new Color(color), i = hit.face.a;
    return Boolean(c) && Math.abs(c.getX(i) - want.r) < 1e-3 && Math.abs(c.getY(i) - want.g) < 1e-3 && Math.abs(c.getZ(i) - want.b) < 1e-3;
  };
  // The layers, from the front one back. (Close to a headlamp has a bezel round it. The rack ahead of them all is not one of them.)
  const layers = { headlamp: '#fffaf0', bezel: '#b9c3c9', bumper: '#17181a', panel: '#0f1215', band: BUS_TRIM };
  const names = Object.keys(layers), layerOf = (hit) => names.findIndex((name) => same(hit, layers[name]));
  for (const level of [0, 1]) {
    // A layer's face is this far out past the next one's at the least. (Close to they are 5 mm apart or 10, and from the middle
    // distance 12 or more.)
    const least = [0.004, 0.011][level];
    const all = drawn(car, level).filter((mesh) => mesh.name && mesh.geometry.attributes.color);
    const nose = all.map((mesh) => facesOf(mesh, (points) => points.every((p) => p.z > F - 0.2)));
    const trim = all.find((mesh) => mesh.name.split(':')[0] === 'trim');
    const pairs = {};
    for (const s of [-1, 1]) {
      // Over each lamp panel, looking in from ahead. (The body draws in towards the ground and its parts with it, so a panel is
      // narrower at its foot than its corners say: the places stop two centimetres short of its ends.)
      const panel = new Box3().setFromPoints(tinted(trim, layers.panel).filter((p) => p.z > F - 0.1 && p.x * s > 0));
      assert.ok(panel.max.x - panel.min.x > 0.4 && panel.max.y - panel.min.y > 0.2, `level ${level}, side ${s}: the panel from ${panel.min.toArray()} to ${panel.max.toArray()}`);
      for (let x = panel.min.x + 0.02; x < panel.max.x - 0.02; x += 0.012) for (let y = panel.min.y + 0.01; y < panel.max.y - 0.005; y += 0.01) {
        ray.set(new Vector3(x, y, F + 0.5), new Vector3(0, 0, -1));
        ray.far = 0.6;
        // (Only the faces that look ahead: a part's end is drawn in with the body, and slants through the faces of the others.)
        const seen = ray.intersectObjects(nose, false).filter((hit) => hit.face.normal.z > 0.9).map((hit) => ({ layer: layerOf(hit), far: hit.distance })).filter((hit) => hit.layer >= 0);
        const at = `level ${level}, ${x.toFixed(3)} across and ${y.toFixed(3)} up`;
        assert.ok(seen.some((hit) => names[hit.layer] === 'panel'), `${at}: ${seen.map((hit) => names[hit.layer])}`);
        for (let i = 0; i + 1 < seen.length; i++) {
          const [front, behind] = [seen[i], seen[i + 1]];
          if (front.layer === behind.layer && behind.far - front.far < 1e-6) continue; // (two faces of a lamp's round face, at their shared edge)
          const pair = `${names[front.layer]} over ${names[behind.layer]}`;
          assert.ok(behind.layer > front.layer, `${at}: ${pair}`);
          assert.ok(behind.far - front.far > least, `${at}: the ${names[front.layer]} is ${((behind.far - front.far) * 1000).toFixed(2)} mm out past the ${names[behind.layer]}`);
          pairs[pair] = (pairs[pair] ?? 0) + 1;
        }
      }
    }
    // Each of them was looked at: the bumper over the panels' feet, the panels over the band, and the headlamps over what is behind them.
    const count = (pair) => pairs[pair] ?? 0, found = JSON.stringify(pairs);
    assert.ok(count('bumper over panel') > 100 && count('panel over band') > 500, `level ${level}: ${found}`);
    assert.ok(count(level ? 'headlamp over panel' : 'headlamp over bezel') > 60 && count(level ? 'headlamp over bumper' : 'bezel over bumper') > 5, `level ${level}: ${found}`);
  }
});

// (From far off the layers of the nose were as they are close to: the bumper 5 mm out past the lamp panels' feet, the panels
// 10 mm past the band, the band 10 mm past the paint at its top, the headlamps 10 mm past the bumper. The depth buffer's
// steps there are 8 mm at 80 m, where a bus is first drawn that way, 12 mm at 100 m and 27 mm at 150 m. From 150 m the band had
// the lamp panels and the headlamps in it, and the paint came through the band.)
test('from far off no layer of a bus’s nose passes behind another but the headlamps, which stand 50 mm off the bumper; and the band, the lamp panels, the bumper and the turn signals stand 50 mm or more off the paint', () => {
  const k = KINDS.bus, F = k.L / 2;
  const car = makeCar(0, { kind: 'bus' });
  car.obj.updateMatrixWorld(true);
  const hulls = drawn(car, 2).filter((mesh) => mesh.name && mesh.geometry.attributes.color);
  assert.equal(hulls.length, 1, hulls.map((mesh) => mesh.name).join());
  const [hull] = hulls, colour = hull.geometry.attributes.color;
  // The layers, from the front one back, and the body under them all. (The paint's corners come first in a far hull.)
  const layers = { headlamp: '#fffaf0', signal: '#c77a1c', bumper: '#17181a', panel: '#0f1215', band: BUS_TRIM };
  const names = [...Object.keys(layers), 'paint'], tones = [...Object.values(layers).map((hex) => new Color(hex)), new Color().fromBufferAttribute(colour, 0)];
  const layerOf = (hit) => tones.findIndex((c) => Math.abs(colour.getX(hit.face.a) - c.r) < 1e-3 && Math.abs(colour.getY(hit.face.a) - c.g) < 1e-3 && Math.abs(colour.getZ(hit.face.a) - c.b) < 1e-3);
  // A layer's corners where it stands ahead of the nose (its back is inside it, where the body is wider), on one side or both.
  const corners = (name, side = 0) => tinted(hull, layers[name]).filter((p) => p.z > F && p.y < 0.9 && p.x * side >= 0);
  const box = (name, side) => new Box3().setFromPoints(corners(name, side));
  const least = 0.045, most = 0.08;
  const bumper = box('bumper'), band = box('band');
  // The band stands on the bumper's top, and is as high above it as it is close to.
  assert.ok(Math.abs(band.min.y - bumper.max.y) < 1e-4 && Math.abs(band.max.y - 0.78) < 1e-4 && band.max.x - band.min.x > 2, `the band from ${band.min.toArray()} to ${band.max.toArray()}, the bumper’s top at ${bumper.max.y}`);
  for (const s of [-1, 1]) {
    // So does a lamp panel, and it is as wide as it is close to.
    const panel = box('panel', s), lamps = box('headlamp', s), signal = box('signal', s);
    assert.ok(Math.abs(panel.min.y - bumper.max.y) < 1e-4 && Math.abs(panel.max.y - 0.67) < 1e-4 && panel.max.x - panel.min.x > 0.4, `side ${s}: the panel from ${panel.min.toArray()} to ${panel.max.toArray()}, the bumper’s top at ${bumper.max.y}`);
    // The faces, from the paint out: band, panel, bumper, headlamps. A signal's is level with the band's, within a centimetre.
    const faces = [band.max.z, panel.max.z, bumper.max.z, lamps.max.z].map((z) => z - F), proud = signal.max.z - band.max.z;
    assert.ok(faces.every((z, i) => i === 0 || z > faces[i - 1]) && proud > -1e-6 && proud < 0.01, `side ${s}: ${faces.map((z) => (z * 1000).toFixed(1))} mm out, the signal ${((signal.max.z - F) * 1000).toFixed(1)}`);
    // (Close to, the headlamps are 50 mm out, and from the middle distance 61.)
    assert.ok(lamps.max.z - F < 0.14, `side ${s}: the headlamps are ${((lamps.max.z - F) * 1000).toFixed(1)} mm out`);
    // The band is cut round the panel: below the panel's top it comes up to the panel's inner end and stops, and above it
    // it runs out to where the signal begins and stops.
    const out = (p) => p.x * s, low = Math.max(...corners('band', s).filter((p) => p.y < panel.max.y - 1e-3).map(out)), high = Math.max(...corners('band', s).map(out));
    const gap = Math.min(...corners('panel', s).map(out)) - low, beside = Math.min(...corners('signal', s).map(out)) - high;
    assert.ok(Math.abs(gap) < 1e-4, `side ${s}: the band stops ${(gap * 1000).toFixed(3)} mm short of the panel’s inner end`);
    assert.ok(beside > -1e-4 && beside < 0.005, `side ${s}: the signal begins ${(beside * 1000).toFixed(3)} mm past the band’s end`);
  }
  // The band is one solid. (In a length above the panels and a length between them, there is a face inside it where the two
  // meet, level with the panels' tops and across the middle of the nose; and the sun's shadow of that face falls on the band below.)
  const level = facesOf(hull, (points) => points.every((p) => p.z > F - 0.02 && Math.abs(p.y - 0.67) < 1e-3) && Math.min(...points.map((p) => p.x)) < -0.1 && Math.max(...points.map((p) => p.x)) > 0.1);
  const within = Array.from(level.geometry.index.array).filter((i) => names[tones.findIndex((c) => Math.abs(colour.getX(i) - c.r) < 1e-3 && Math.abs(colour.getY(i) - c.g) < 1e-3 && Math.abs(colour.getZ(i) - c.b) < 1e-3)] === 'band');
  assert.equal(within.length, 0, `${within.length / 3} faces inside the band`);
  // In from ahead, all over the nose below the windscreen. (Only the faces that look ahead: a part's end is drawn in with the
  // body, and slants through the faces of the others.)
  const nose = facesOf(hull, (points) => points.every((p) => p.z > F - 0.2));
  const ray = new Raycaster(), pairs = {};
  // One on another, these are a layer apart and no more than they need be. (A bumper is a deep thing: the paint is far behind it.)
  const next = ['band over paint', 'signal over paint', 'panel over paint', 'headlamp over panel', 'headlamp over bumper'];
  for (let x = -k.W / 2 + 0.006; x < k.W / 2; x += 0.012) for (let y = k.clr + 0.035; y < 0.85; y += 0.01) {
    ray.set(new Vector3(x, y, F + 0.5), new Vector3(0, 0, -1));
    ray.far = 0.7;
    const seen = ray.intersectObject(nose, false).filter((hit) => hit.face.normal.z > 0.9).map((hit) => ({ layer: layerOf(hit), far: hit.distance }));
    const at = `${x.toFixed(3)} across and ${y.toFixed(3)} up`;
    for (let i = 0; i + 1 < seen.length; i++) {
      const [front, behind] = [seen[i], seen[i + 1]];
      assert.ok(front.layer >= 0 && behind.layer >= 0, `${at}: a colour that is no layer’s`);
      if (front.layer === behind.layer && behind.far - front.far < 1e-6) continue; // (two faces of a lamp's face, at their shared edge)
      const pair = `${names[front.layer]} over ${names[behind.layer]}`, apart = behind.far - front.far;
      assert.ok(behind.layer > front.layer, `${at}: ${pair}`);
      assert.ok(apart > least, `${at}: the ${names[front.layer]} is ${(apart * 1000).toFixed(2)} mm out past the ${names[behind.layer]}`);
      if (next.includes(pair)) assert.ok(apart < most, `${at}: the ${names[front.layer]} is ${(apart * 1000).toFixed(2)} mm out past the ${names[behind.layer]}`);
      pairs[pair] = (pairs[pair] ?? 0) + 1;
    }
  }
  // Each of them was looked at, and they are all there is: under band, panel, bumper and signal there is only the paint, and
  // under a headlamp its panel or the bumper.
  const count = (pair) => pairs[pair] ?? 0, found = JSON.stringify(pairs);
  assert.ok(count('band over paint') > 3000 && count('panel over paint') > 800 && count('bumper over paint') > 800 && count('signal over paint') > 100, found);
  assert.ok(count('headlamp over panel') > 250 && count('headlamp over bumper') > 10, found);
  assert.deepEqual(Object.keys(pairs).sort(), ['band over paint', 'bumper over paint', 'headlamp over bumper', 'headlamp over panel', 'panel over paint', 'signal over paint'], found);
});

// (A bus's rear plate was inside its rear bumper: a slab 12 mm behind the tail, in a bumper whose face is 40 mm behind it. Only
// the top two centimetres of the plate, which stood above the bumper, could be seen. And from far off the bus had no plate:
// once it could be seen, it went out as the bus passed 80 m. Then it stood on the bumper's face, 13 mm out past it from the
// middle distance and 50 mm from far off, where the depth buffer's steps are up to 8 mm and, at 200 m, 48: from just below
// it at 67 m the bumper came through the lower quarter of the plate, and from 150 m through a tenth of it.)
test('a bus’s rear plate stands on the face of its rear bumper: all of it is seen from behind at every distance; close to the bumper is behind it, and from the middle distance on the bumper’s face is cut away under it and closed on its sides', () => {
  const k = KINDS.bus, B = -k.L / 2;
  const car = makeCar(0, { kind: 'bus' });
  car.obj.updateMatrixWorld(true);
  const ray = new Raycaster();
  const same = (hit, color) => {
    const c = hit.object.geometry.attributes.color, want = new Color(color), i = hit.face.a;
    return Boolean(c) && Math.abs(c.getX(i) - want.r) < 1e-3 && Math.abs(c.getY(i) - want.g) < 1e-3 && Math.abs(c.getZ(i) - want.b) < 1e-3;
  };
  const blank = '#ecebe4', dark = '#17181a', back = new Vector3(0, 0, 1);
  const kind = (hit) => (!hit ? 'nothing' : same(hit, blank) ? 'plate' : same(hit, dark) ? 'bumper' : 'other');
  for (const level of [0, 1, 2]) {
    const all = drawn(car, level).filter((mesh) => mesh.name && mesh.geometry.attributes.color);
    const skin = all.find((mesh) => mesh.name.split(':')[0] === (level === 2 ? 'hull' : 'trim'));
    // The plate and the bumper, by their colours at the foot of the tail.
    const behind = (color) => new Box3().setFromPoints(tinted(skin, color).filter((p) => p.z < B + 0.1 && p.y < 0.7));
    const plate = behind(blank), bumper = behind(dark);
    assert.ok(!plate.isEmpty() && !bumper.isEmpty(), `level ${level}: a plate, ${!plate.isEmpty()}; a bumper, ${!bumper.isEmpty()}`);
    // It is a plate's size, in the middle, and all of it is on the bumper: a centimetre or more inside the bumper's edges.
    const size = plate.getSize(new Vector3());
    assert.ok(size.x > 0.28 && size.x < 0.32 && size.y > 0.14 && size.y < 0.17 && Math.abs(plate.min.x + plate.max.x) < 1e-3, `level ${level}: the plate is ${size.x.toFixed(3)} by ${size.y.toFixed(3)}`);
    assert.ok(plate.min.y > bumper.min.y + 0.01 && plate.max.y < bumper.max.y - 0.01 && plate.min.x > bumper.min.x + 0.01 && plate.max.x < bumper.max.x - 0.01,
      `level ${level}: the plate from ${plate.min.y.toFixed(4)} to ${plate.max.y.toFixed(4)} up, the bumper from ${bumper.min.y.toFixed(4)} to ${bumper.max.y.toFixed(4)}`);
    // Everything at the foot of the tail, the paint that tucks in under it too.
    const tail = all.map((mesh) => facesOf(mesh, (points) => points.some((p) => p.z < B + 0.3 && p.y < 0.9)));
    const hits = (origin, way = back) => {
      ray.set(origin, way);
      ray.far = 1.5;
      return ray.intersectObjects(tail, false);
    };
    // The bumper's face, beside the plate all the way round it: 4 mm outside its edges the bumper is what is seen, and its
    // face is one flat. (So a hole in that face is no bigger than the plate.)
    const beside = [];
    for (let i = 0; i <= 24; i++) {
      const u = plate.min.x - 0.004 + (size.x + 0.008) * i / 24, v = plate.min.y - 0.004 + (size.y + 0.008) * i / 24;
      for (const [x, y] of [[u, plate.min.y - 0.004], [u, plate.max.y + 0.004], [plate.min.x - 0.004, v], [plate.max.x + 0.004, v]]) {
        const [first] = hits(new Vector3(x, y, B - 0.5));
        assert.equal(kind(first), 'bumper', `level ${level}, ${x.toFixed(3)} across and ${y.toFixed(3)} up, beside the plate: ${first?.object.name}`);
        beside.push(first.distance);
      }
    }
    const face = Math.min(...beside);
    assert.ok(Math.max(...beside) - face < 1e-5, `level ${level}: the bumper’s face beside the plate is from ${face.toFixed(5)} to ${Math.max(...beside).toFixed(5)} off`);
    // From behind the plate is what is seen all over it, and its face is out past the bumper's: more than 12 mm, and from far
    // off more than 45 mm. (And no more than it needs: a plate is a thin thing where it can be seen to be.) Close to, the
    // bumper's face is next behind it. From the middle distance on that is too near, where the depth buffer's steps are up
    // to 8 mm, and from far off 12 mm at 100 m and 48 mm at 200 m: there is none of the bumper behind the plate, and what is
    // next is the paint, 10 cm behind.
    const least = [0.012, 0.012, 0.045][level], most = [0.02, 0.02, 0.06][level];
    let places = 0;
    for (let x = plate.min.x + 0.008; x < plate.max.x - 0.005; x += 0.012) for (let y = plate.min.y + 0.008; y < plate.max.y - 0.005; y += 0.01) {
      const [first, next, ...rest] = hits(new Vector3(x, y, B - 0.5)), at = `level ${level}, ${x.toFixed(3)} across and ${y.toFixed(3)} up`;
      assert.equal(kind(first), 'plate', `${at}: first is ${first?.object.name}, ${((first?.point.z - B) * -1000).toFixed(1)} mm behind the tail`);
      assert.ok(face - first.distance > least && face - first.distance < most, `${at}: the plate is ${((face - first.distance) * 1000).toFixed(2)} mm out past the bumper’s face`);
      if (level === 0) assert.ok(kind(next) === 'bumper' && Math.abs(next.distance - face) < 1e-5, `${at}: behind the plate is ${next?.object.name}`);
      else {
        assert.ok([next, ...rest].every((hit) => !hit || kind(hit) !== 'bumper'), `${at}: the bumper is behind the plate`);
        assert.ok(!next || next.distance - first.distance > 0.09, `${at}: ${next?.object.name} is ${((next?.distance - first.distance) * 1000).toFixed(2)} mm behind the plate`);
      }
      places++;
    }
    assert.ok(places > 300, `level ${level}: ${places} places`);
    // The plate's sides go through the bumper's face, along the edge of the hole in it: at each edge of the plate, from behind
    // and looking in under it from beside it (lookUnder), the bumper is seen and then the plate or its side, with nothing
    // between them to see past.
    const meets = (origin, way) => { const [hit] = hits(origin, way); return { kind: kind(hit), distance: hit?.distance }; };
    const middle = plate.getCenter(new Vector3());
    for (const [edge, way, out, limit] of [['left', new Vector3(1, 0, 0), -1, middle.x], ['right', new Vector3(1, 0, 0), 1, middle.x], ['foot', new Vector3(0, 1, 0), -1, middle.y], ['head', new Vector3(0, 1, 0), 1, middle.y]]) {
      const upright = way.x === 1, run = upright ? [plate.min.y + 0.01, plate.max.y - 0.01] : [plate.min.x + 0.01, plate.max.x - 0.01];
      const { looks, sides } = lookUnder({ meets, place: (along, off) => (upright ? new Vector3(off, along, B - 0.5) : new Vector3(along, off, B - 0.5)), to: back, way, out, limit, run, face: 'plate', ground: 'bumper', name: `level ${level}, the plate’s ${edge} edge` });
      assert.ok(looks > 1700 && sides > 600 && sides < looks - 600, `level ${level}, the plate’s ${edge} edge: ${sides} of ${looks} looks met the plate or its side`);
    }
  }
});

test('a box with a hole in one face is the plain box but for the hole: its other faces are the box’s, the holed face is in a piece along each side of the hole, and where the hole reaches the face’s edge the box is a frame open on that side, with a foot to each leg', () => {
  const faces = (geometry) => {
    const g = geometry.index ? geometry.toNonIndexed() : geometry, at = g.attributes.position, said = g.attributes.normal, out = [];
    for (let i = 0; i < at.count; i += 3) {
      const [a, b, c] = [0, 1, 2].map((j) => new Vector3().fromBufferAttribute(at, i + j)), across = b.clone().sub(a).cross(c.clone().sub(a));
      out.push({ corners: [a, b, c], area: across.length() / 2, normal: across.normalize(), said: new Vector3().fromBufferAttribute(said, i), middle: a.clone().add(b).add(c).divideScalar(3) });
    }
    return out;
  };
  const area = (list) => list.reduce((sum, face) => sum + face.area, 0);
  const sides = (list) => list.map((face) => `${face.normal.toArray().map(Math.round)} ${face.area.toFixed(7)}`).sort();
  // A display's surround with the hole inside its face, looking each way along the car and across it; one whose hole reaches the
  // foot of the face; a bumper's; a lid's and a tray's, looking up and down, the tray's hole reaching one side; and a
  // surround whose hole is given as running on past the foot of the face, which is the one that ends on it.
  const made = [
    ['-z', [0.5, 0.26, 0.02], [0, 2.8, -6.11], { x: [-0.21, 0.21], y: [2.71, 2.89] }, []],
    ['+z', [0.5, 0.26, 0.02], [0, 2.8, 6.11], { y: [2.89, 2.71], x: [0.21, -0.21] }, []],
    ['+x', [0.012, 0.26, 1.2], [1.335, 2.65, 3.9], { y: [2.56, 2.74], z: [3.35, 4.45] }, []],
    ['-x', [0.012, 0.26, 1.2], [-1.335, 2.65, 3.9], { y: [2.56, 2.74], z: [3.35, 4.45] }, []],
    ['+z', [2.12, 0.25, 0.03], [0, 2.905, 6.03], { x: [-0.98, 0.98], y: [2.78, 2.98] }, ['0,-1,0']],
    ['-z', [2.33, 0.18, 0.08], [0, 0.42, -6.1], { x: [-0.155, 0.155], y: [0.3425, 0.4975] }, []],
    ['+y', [1.2, 0.05, 2], [0, 3.2, 1], { x: [-0.3, 0.3], z: [0.5, 1.5] }, []],
    ['-y', [1.2, 0.05, 2], [0, 0.3, 1], { x: [-0.3, 0.6], z: [0.5, 1.5] }, ['1,0,0']],
    ['+z', [2.12, 0.25, 0.03], [0, 2.905, 6.03], { x: [-0.98, 0.98], y: [2.7, 2.98] }, ['0,-1,0']],
  ];
  for (const [face, size, at, hole, open] of made) {
    const name = `a box ${size} at ${at} with a hole in its ${face} face`, way = 'xyz'.indexOf(face[1]), out = face[0] === '-' ? -1 : 1;
    const [u, v] = [0, 1, 2].filter((other) => other !== way);
    // (What there is of the hole in the face.)
    const reach = [u, v].map((axis) => [Math.max(Math.min(...hole['xyz'[axis]]), at[axis] - size[axis] / 2), Math.min(Math.max(...hole['xyz'[axis]]), at[axis] + size[axis] / 2)]);
    const box = faces(holed(...size, ...at, '#17181a', face, hole)), plain = faces(block(...size, ...at, '#17181a')), middle = new Vector3(...at);
    const holedFace = (list) => list.filter((f) => Math.abs(f.normal.getComponent(way) - out) < 1e-6);
    // Every face looks out of the box, and says so.
    assert.ok(box.every((f) => f.normal.dot(f.middle.clone().sub(middle)) > 0 && f.normal.dot(f.said) > 0.999), `${name}: a face looks inwards`);
    // The face with the hole is all in the box's face, covers what the hole leaves of it, and has no corner in the hole:
    const pieces = holedFace(box), whole = area(holedFace(plain)), gone = (reach[0][1] - reach[0][0]) * (reach[1][1] - reach[1][0]);
    assert.ok(pieces.every((f) => f.corners.every((p) => Math.abs(p.getComponent(way) - (at[way] + out * size[way] / 2)) < 1e-6)), `${name}: the holed face is not flat`);
    assert.ok(Math.abs(area(pieces) - (whole - gone)) < 1e-6, `${name}: its holed face is ${area(pieces).toFixed(5)} m², and the box’s less the hole is ${(whole - gone).toFixed(5)}`);
    const within = (p, by) => p.getComponent(u) > reach[0][0] + by && p.getComponent(u) < reach[0][1] - by && p.getComponent(v) > reach[1][0] + by && p.getComponent(v) < reach[1][1] - by;
    assert.ok(pieces.every((f) => !within(f.middle, 0) && f.corners.every((p) => !within(p, 1e-6))), `${name}: some of its holed face is in the hole`);
    // a piece along each side of the hole that is inside the face, two triangles each, and each piece's corners are corners of
    // the face or of the hole: none lies part-way along an edge.
    assert.equal(pieces.length, 2 * (4 - open.length), `${name}: ${pieces.length} triangles in the holed face`);
    const corner = (p) => [u, v].every((axis, i) => [at[axis] - size[axis] / 2, at[axis] + size[axis] / 2, ...reach[i]].some((value) => Math.abs(p.getComponent(axis) - value) < 1e-6));
    assert.ok(pieces.every((f) => f.corners.every(corner)), `${name}: a corner part-way along an edge`);
    // The sides that are not along an edge the hole reaches are the plain box's.
    const lies = (f, normal) => f.normal.toArray().map(Math.round).join() === normal, back = [0, 0, 0].map((zero, axis) => (axis === way ? -out : 0)).join();
    const others = (list) => sides(list.filter((f) => !lies(f, back) && Math.abs(f.normal.getComponent(way) - out) > 1e-6 && !open.some((normal) => lies(f, normal))));
    assert.deepEqual(others(box), others(plain), `${name}: its other sides`);
    // Along an edge the hole reaches, the side is the foot of each leg of the frame, and nothing across the gap between them.
    for (const normal of open) {
      const run = normal.split(',').findIndex(Number) === u ? v : u, i = run === u ? 0 : 1, feet = box.filter((f) => lies(f, normal)), whole = area(plain.filter((f) => lies(f, normal)));
      const left = size[run] - (reach[i][1] - reach[i][0]);
      assert.ok(feet.length === 4 && Math.abs(area(feet) - whole * left / size[run]) < 1e-6, `${name}: ${feet.length} triangles in the feet, ${area(feet).toFixed(5)} m² of the side’s ${whole.toFixed(5)}`);
      assert.ok(feet.every((f) => f.corners.every((p) => p.getComponent(run) < reach[i][0] + 1e-6 || p.getComponent(run) > reach[i][1] - 1e-6)), `${name}: a foot across the gap`);
    }
    // The back is the plain box's: whole, or in pieces round its middle where a foot's corners are in its edge.
    const behind = box.filter((f) => lies(f, back)), plainBack = plain.filter((f) => lies(f, back));
    assert.ok(behind.length === 2 + 4 * open.length && Math.abs(area(behind) - area(plainBack)) < 1e-6 && behind.every((f) => f.corners.every((p) => Math.abs(p.getComponent(way) - (at[way] - out * size[way] / 2)) < 1e-6)),
      `${name}: ${behind.length} triangles in the back, ${area(behind).toFixed(5)} m² of ${area(plainBack).toFixed(5)}`);
    // And the box is closed but for the hole: every edge of every face is another face's too, corner for corner (so no corner
    // lies part-way along an edge), but the edges round the hole. Those run from one of the hole's corners to another: four
    // of them round a hole inside the face; and where the hole reaches the face's edge, three on the face, one down the
    // inside of each foot and one across the gap at the back.
    const key = (p) => p.toArray().map((value) => value.toFixed(6)).join(), edges = new Map();
    for (const f of box) for (let c = 0; c < 3; c++) {
      const ends = [f.corners[c], f.corners[(c + 1) % 3]], name = ends.map(key).sort().join(' | ');
      edges.set(name, { ends, count: (edges.get(name)?.count ?? 0) + 1 });
    }
    const free = [...edges.values()].filter(({ count }) => count !== 2);
    const ofHole = (p) => reach[0].some((value) => Math.abs(p.getComponent(u) - value) < 1e-6) && reach[1].some((value) => Math.abs(p.getComponent(v) - value) < 1e-6);
    assert.ok(free.every(({ ends, count }) => count === 1 && ends.every(ofHole)), `${name}: an edge that is one face’s alone, away from the hole: ${free.filter(({ ends }) => !ends.every(ofHole)).map(({ ends }) => ends.map(key).join(' to ')).slice(0, 3)}`);
    assert.equal(free.length, open.length ? 6 : 4, `${name}: edges round the hole`);
    // It is one colour, as a block is.
    const tone = new Color('#17181a'), colour = holed(...size, ...at, '#17181a', face, hole).attributes.color;
    assert.ok(Array.from({ length: colour.count }, (_, i) => i).every((i) => Math.abs(colour.getX(i) - tone.r) < 1e-6 && Math.abs(colour.getY(i) - tone.g) < 1e-6 && Math.abs(colour.getZ(i) - tone.b) < 1e-6), `${name}: its colour`);
  }
});

// (In the far hull the tail's layers were as they are close to: the grille's ends 2 mm out past the lamp housings they
// cover, the lamps 13 mm out past the grille and 15 past their housings, the high stop lamps 35 mm off the paint and the
// display 27. The depth buffer's steps are 8 mm at 80 m, where a bus is first drawn that way, and 27 mm at 150 m: from 80 m
// the housings came through the grille's ends and the stop lamps were in pieces, and from 150 m the high stop lamps and the
// display were going into the paint.)
test('from far off the grille and the lamp housings on a bus’s tail are side by side in one face, with the lamps 50 mm out past it; and that face, the high stop lamps and the display stand 50 mm or more off the paint', () => {
  const k = KINDS.bus, B = -k.L / 2;
  const car = makeCar(0, { kind: 'bus' });
  car.obj.updateMatrixWorld(true);
  const hulls = drawn(car, 2).filter((mesh) => mesh.name && mesh.geometry.attributes.color);
  assert.equal(hulls.length, 1, hulls.map((mesh) => mesh.name).join());
  const [hull] = hulls, colour = hull.geometry.attributes.color;
  // What is on the tail, and the body under it all. (The paint's corners come first in a far hull. A stop lamp high up is
  // the colour of the one in a housing: it is told from it by its height.)
  const layers = { plate: '#ecebe4', stop: '#7c1820', amber: '#c77a1c', reverse: '#d9dcdc', display: '#815429', bumper: '#17181a', housing: '#101214', grille: '#4a4d51' };
  const names = [...Object.keys(layers), 'paint'], tones = [...Object.values(layers).map((hex) => new Color(hex)), new Color().fromBufferAttribute(colour, 0)];
  const toneAt = (i) => names[tones.findIndex((c) => Math.abs(colour.getX(i) - c.r) < 1e-3 && Math.abs(colour.getY(i) - c.g) < 1e-3 && Math.abs(colour.getZ(i) - c.b) < 1e-3)];
  const layerOf = (hit) => (toneAt(hit.face.a) === 'stop' && hit.point.y > 2 ? 'high stop' : toneAt(hit.face.a));
  // A part's corners where it stands behind the tail (a housing's back is inside the body, where the body is wider), on one
  // side or both; and its face, which is the furthest back of them.
  const corners = (name, side = 0, mesh = hull) => tinted(mesh, layers[name] ?? layers.stop).filter((p) => p.z < B && p.x * side >= 0 && (name === 'high stop') === (p.y > 2 && name !== 'display'));
  const face = (name, side) => Math.min(...corners(name, side).map((p) => p.z));
  const mm = (z) => ((B - z) * 1000).toFixed(2);
  const grille = new Box3().setFromPoints(corners('grille')), plate = face('plate');
  // The grille is where it is close to, across and up, and its face is further out.
  const [trim] = drawn(car, 0).filter((mesh) => mesh.name === 'trim'), close = new Box3().setFromPoints(corners('grille', 0, trim));
  assert.ok(['x', 'y'].every((axis) => Math.abs(grille.min[axis] - close.min[axis]) < 1e-4 && Math.abs(grille.max[axis] - close.max[axis]) < 1e-4) && grille.min.z < close.min.z - 0.005,
    `the grille from ${grille.min.toArray()} to ${grille.max.toArray()}; close to, from ${close.min.toArray()} to ${close.max.toArray()}`);
  for (const s of [-1, 1]) {
    const housing = corners('housing', s), was = corners('housing', s, trim), out = (p) => p.x * s, up = (p) => p.y;
    const span = (points, of) => [Math.min(...points.map(of)), Math.max(...points.map(of))];
    // The housing's face is the grille's,
    const flat = face('housing', s);
    assert.ok(Math.abs(flat - grille.min.z) < 1e-6, `side ${s}: the housing’s face is ${mm(flat)} mm behind the tail, the grille’s ${mm(grille.min.z)}`);
    // and the three lamps' are one face, out past it: no further than the plate's, on the bumper. The stop lamp high up and the
    // display are no further out than the lamps.
    const lamps = ['stop', 'amber', 'reverse'].map((name) => face(name, s)), high = [face('high stop', s), face('display')];
    assert.ok(lamps.every((z) => Math.abs(z - lamps[0]) < 1e-6 && z < flat - 0.045 && z > plate - 1e-6), `side ${s}: the lamps’ faces are ${lamps.map(mm)} mm behind the tail, the housing’s ${mm(flat)}, the plate’s ${mm(plate)}`);
    assert.ok(high.every((z) => z > lamps[0] - 1e-6 && z < B - 0.045), `side ${s}: the high stop lamp’s face and the display’s are ${high.map(mm)} mm behind the tail`);
    // The housing is as it is close to at its foot and its outer end: as far in there, as far out, as high. (The body leans
    // in above the belt: close to, a housing's inner end is nearer the middle at its top than at its foot.)
    const foot = (points) => points.filter((p) => p.y < 0.7);
    const ends = [[span(foot(housing), out)[0], span(housing, out)[1]], [span(foot(was), out)[0], span(was, out)[1]], span(housing, up), span(was, up)];
    assert.ok(ends[0].every((x, i) => Math.abs(x - ends[1][i]) < 1e-4) && ends[2].every((y, i) => Math.abs(y - ends[3][i]) < 1e-4), `side ${s}: the housing from ${ends[0]} out and ${ends[2]} up; close to, ${ends[1]} and ${ends[3]}`);
    // But it is cut round the grille's corner. Its foot is as high as the grille's foot, and runs in under it; above the foot
    // the housing begins at the grille's end,
    const end = (points, y) => Math.max(...points.filter((p) => Math.abs(p.y - y) < 1e-4).map(out));
    const step = span(housing.filter((p) => Math.abs(p.y - grille.min.y) < 1e-4), out), corner = end(corners('grille', s), grille.min.y);
    assert.ok(Math.abs(step[0] - ends[0][0]) < 1e-3 && Math.abs(step[1] - corner) < 1e-4, `side ${s}: at the grille’s foot the housing has corners ${step} out, and the grille’s end is ${corner}`);
    // and its edge lies along the grille's end all the way up. (That end is one straight edge from the grille's foot to its
    // top, and by there the body leans in further than by the housing's top: begun at the grille's corner and bent with the
    // body, the housing was 2 mm clear of the grille at its top, and the paint showed between them.)
    const top = Math.min(...housing.filter((p) => Math.abs(p.y - ends[2][1]) < 1e-4).map(out));
    const beside = corner + (end(corners('grille', s), grille.max.y) - corner) * (ends[2][1] - grille.min.y) / (grille.max.y - grille.min.y);
    assert.ok(Math.abs(top - beside) < 1e-5, `side ${s}: at its top the housing begins ${((top - beside) * 1000).toFixed(3)} mm past the grille’s end`);
    // The housing is one solid: there is no face inside it, where a foot and an upright would meet, or an upright and a
    // length under it. (A face's corners at the housing's back are 2 mm further out than those at its face.)
    const inside = facesOf(hull, (points) => points.every((p) => p.z < B + 0.02 && out(p) > 0) && (
      (points.every((p) => Math.abs(p.y - grille.min.y) < 1e-3) && Math.max(...points.map(out)) > corner + 0.01)
      || (points.every((p) => Math.abs(out(p) - corner) < 0.004 && p.y < grille.min.y + 1e-3) && Math.min(...points.map(up)) < grille.min.y - 0.05)));
    const within = Array.from(inside.geometry.index.array).filter((i) => toneAt(i) === 'housing');
    assert.equal(within.length, 0, `side ${s}: ${within.length / 3} faces inside the housing`);
  }
  // In from behind, all over the tail from the bumper up to the display. (Only the faces that look back: a part's end is
  // drawn in with the body, and slants.)
  const tail = facesOf(hull, (points) => points.every((p) => p.z < B + 0.35));
  const ray = new Raycaster(), pairs = {}, least = 0.045, most = 0.08;
  // One on another, these are a layer apart and no more than they need be.
  const round = ['stop', 'amber', 'reverse'];
  const next = [...round.flatMap((lamp) => [`${lamp} over housing`, `${lamp} over grille`]), 'high stop over paint', 'display over paint', 'grille over paint', 'housing over paint'];
  // (The bumper is a deep thing, and the paint is far behind it: and behind the plate, which stands on the bumper's face
  // where that face is cut away under it. And where a lamp hangs over the grille's end, the paint is behind it in the slit
  // between grille and housing, which is under 2 mm wide.)
  const others = ['bumper over paint', 'plate over paint', ...round.map((lamp) => `${lamp} over paint`)];
  for (let x = -k.W / 2 + 0.006; x < k.W / 2; x += 0.012) for (let y = k.clr + 0.035; y < k.H - 0.25; y += 0.01) {
    ray.set(new Vector3(x, y, B - 0.5), new Vector3(0, 0, 1));
    ray.far = 0.9;
    const seen = ray.intersectObject(tail, false).filter((hit) => hit.face.normal.z < -0.9).map((hit) => ({ layer: layerOf(hit), far: hit.distance }));
    const at = `${x.toFixed(3)} across and ${y.toFixed(3)} up`;
    for (let i = 0; i + 1 < seen.length; i++) {
      const [front, behind] = [seen[i], seen[i + 1]];
      assert.ok(front.layer && behind.layer, `${at}: a colour that is no layer’s`);
      if (front.layer === behind.layer && behind.far - front.far < 1e-6) continue; // (two faces of a part's face, at their shared edge)
      const pair = `${front.layer} over ${behind.layer}`, apart = behind.far - front.far;
      assert.ok(next.includes(pair) || others.includes(pair), `${at}: ${pair}`);
      assert.ok(apart > least, `${at}: the ${front.layer} is ${(apart * 1000).toFixed(2)} mm out past the ${behind.layer}`);
      if (next.includes(pair)) assert.ok(apart < most, `${at}: the ${front.layer} is ${(apart * 1000).toFixed(2)} mm out past the ${behind.layer}`);
      pairs[pair] = (pairs[pair] ?? 0) + 1;
    }
  }
  // Each of them was looked at: grille, housings, bumper, plate, high stop lamps and display over the paint, and each round
  // lamp over its housing.
  const count = (pair) => pairs[pair] ?? 0, found = JSON.stringify(pairs);
  assert.ok(count('grille over paint') > 10000 && count('housing over paint') > 1000 && count('bumper over paint') > 1200 && count('plate over paint') > 200, found);
  assert.ok(round.every((lamp) => count(`${lamp} over housing`) > 200) && count('high stop over paint') > 150 && count('display over paint') > 400, found);
});

// (Close to, the grille on a bus's tail covers the inner 5 cm of the lamp housing at each end of it, and its face is 2 mm out
// past the housing's. From the middle distance it was so too, where the depth buffer's steps are up to 8 mm: from 45 m a
// housing came through each end of the grille. The grille was tried 12, 16 and 20 mm out past the housings, with the lamps
// out past it again, and each time a housing still came through in bands at some distance between 74 and 80 m.)
test('from the middle distance a lamp housing on a bus’s tail is cut round the grille’s corner, as it is from far off: none of it is behind the grille, its edge lies along the grille’s end, and every face is where it is close to', () => {
  const k = KINDS.bus, B = -k.L / 2;
  const car = makeCar(0, { kind: 'bus' });
  car.obj.updateMatrixWorld(true);
  const tones = { stop: '#7c1820', amber: '#c77a1c', reverse: '#d9dcdc', grille: '#4a4d51', housing: '#101214' };
  const names = Object.keys(tones), round = names.slice(0, 3), wanted = Object.values(tones).map((hex) => new Color(hex));
  // What is drawn close to and from the middle distance; and a part's corners on one side, at the tail's end between the
  // bumper and the lamps under the roof. (A housing's back is inside the tail's end. The grille reaches across.)
  const levels = [0, 1].map((level) => drawn(car, level).filter((mesh) => mesh.name && mesh.geometry.attributes.color));
  const corners = (level, name, s) => levels[level].flatMap((mesh) => tinted(mesh, tones[name]))
    .filter((p) => p.z < B + 0.02 && p.y > 0.6 && p.y < 1.8 && p.x * s > (name === 'grille' ? 0 : 0.9));
  const span = (points, of) => [Math.min(...points.map(of)), Math.max(...points.map(of))], up = (p) => p.y, along = (p) => p.z;
  for (const s of [-1, 1]) {
    const at = `side ${s}`, out = (p) => p.x * s, foot = (points) => points.filter((p) => p.y < 0.7);
    const housing = corners(1, 'housing', s), box = corners(0, 'housing', s), grille = corners(1, 'grille', s);
    // Every face is where it is close to: the housing's, the grille's and each lamp's, and their backs.
    for (const name of names) {
      const [close, here] = [0, 1].map((level) => [...span(corners(level, name, s), along), ...span(corners(level, name, s), up)]);
      assert.ok(here.every((v, i) => Math.abs(v - close[i]) < 1e-6), `${at}: the ${name} from ${here.slice(0, 2)} along and ${here.slice(2)} up; close to, ${close.slice(0, 2)} and ${close.slice(2)}`);
    }
    // The housing is as it is close to at its foot and its outer end: as far in there, as far out. (The body leans in above
    // the belt: close to, a housing's inner end is nearer the middle at its top than at its foot.)
    const ends = [span(foot(housing), out)[0], span(housing, out)[1]], were = [span(foot(box), out)[0], span(box, out)[1]];
    assert.ok(ends.every((x, i) => Math.abs(x - were[i]) < 1e-4), `${at}: the housing from ${ends} out; close to, ${were}`);
    // But it is cut round the grille's corner. Its foot is as high as the grille's foot, and runs in under it (on its face:
    // at its back, inside the tail's end, its corners are 2 mm further out);
    const [low, high] = span(grille, up), [, head] = span(housing, up);
    const end = (points, y) => Math.max(...points.filter((p) => Math.abs(p.y - y) < 1e-4).map(out));
    const corner = end(grille, low), step = span(housing.filter((p) => p.z < B && Math.abs(p.y - low) < 1e-4), out);
    assert.ok(Math.abs(step[0] - ends[0]) < 1e-3 && Math.abs(step[1] - corner) < 1e-4, `${at}: at the grille’s foot the housing has corners ${step} out, and the grille’s end is ${corner}`);
    // above the foot no corner of it is inside the grille's end, which is one straight edge from the grille's foot to its top
    // (close to, the housing's corners there are 5 cm inside it);
    const endAt = (y) => corner + (end(grille, high) - corner) * (y - low) / (high - low);
    const under = (points) => points.filter((p) => p.y > low + 1e-3 && out(p) < endAt(p.y) - 1e-5);
    assert.ok(under(housing).length === 0 && under(box).length > 0, `${at}: ${under(housing).length} corners of the housing inside the grille’s end, the first at ${under(housing)[0]?.toArray()}; close to, ${under(box).length}`);
    // and its edge lies along that end, as far up as its top.
    const top = Math.min(...housing.filter((p) => Math.abs(p.y - head) < 1e-4).map(out));
    assert.ok(Math.abs(top - endAt(head)) < 1e-5, `${at}: at its top the housing begins ${((top - endAt(head)) * 1000).toFixed(3)} mm past the grille’s end`);
    // The housing is one solid: there is no face inside it, where a foot and an upright would meet, or an upright and a
    // length under it. (A face's corners at the housing's back are 2 mm further out than those at its face.)
    const trim = levels[1].find((mesh) => mesh.name.split(':')[0] === 'trim'), tone = trim.geometry.attributes.color;
    const inside = facesOf(trim, (points) => points.every((p) => p.z < B + 0.02 && out(p) > 0) && (
      (points.every((p) => Math.abs(p.y - low) < 1e-3) && Math.max(...points.map(out)) > corner + 0.01)
      || (points.every((p) => Math.abs(out(p) - corner) < 0.004 && p.y < low + 1e-3) && Math.min(...points.map(up)) < low - 0.05)));
    const within = Array.from(inside.geometry.index.array).filter((i) => ['getX', 'getY', 'getZ'].every((get, j) => Math.abs(tone[get](i) - wanted[4].toArray()[j]) < 1e-3));
    assert.equal(within.length, 0, `${at}: ${within.length / 3} faces inside the housing`);
  }
  // In from behind, all over each housing and the grille's end beside it, close to and from the middle distance. (Only the
  // faces that look back: a part's end is drawn in with the body, and slants. Close to there are slats on the grille and a
  // tail lamp in the stop lamp, which are not looked for.)
  const tail = levels.map((meshes) => meshes.map((mesh) => facesOf(mesh, (points) => points.every((p) => p.z < B + 0.3 && p.y > 0.5 && p.y < 1.9))));
  const layerOf = (hit) => {
    const c = hit.object.geometry.attributes.color, i = hit.face.a;
    return names[wanted.findIndex((w) => Math.abs(c.getX(i) - w.r) < 1e-3 && Math.abs(c.getY(i) - w.g) < 1e-3 && Math.abs(c.getZ(i) - w.b) < 1e-3)];
  };
  // How far a face is out past the one behind it, at the least: a lamp past its housing and past the grille's end, which it
  // hangs over; and close to, the grille past the housing.
  const least = { housing: 0.014, grille: 0.012 }, ray = new Raycaster(), pairs = [{}, {}];
  for (const s of [-1, 1]) for (let x = 0.9; x < 1.2; x += 0.006) for (let y = 0.655; y < 1.345; y += 0.006) {
    const first = [];
    for (const level of [0, 1]) {
      const at = `level ${level}, ${(s * x).toFixed(3)} across and ${y.toFixed(3)} up`;
      ray.set(new Vector3(s * x, y, B - 0.5), new Vector3(0, 0, 1));
      ray.far = 0.7;
      const seen = ray.intersectObjects(tail[level], false).filter((hit) => hit.face.normal.z < -0.9).map((hit) => ({ layer: layerOf(hit), far: hit.distance })).filter((hit) => hit.layer);
      first.push(seen[0]?.layer);
      for (let i = 0; i + 1 < seen.length; i++) {
        const [front, behind] = [seen[i], seen[i + 1]];
        if (front.layer === behind.layer && behind.far - front.far < 1e-6) continue; // (two faces of a part's face, at their shared edge)
        const pair = `${front.layer} over ${behind.layer}`, apart = behind.far - front.far;
        // From the middle distance nothing is behind the grille here, and close to the housing is, 2 mm back.
        if (pair === 'grille over housing') assert.ok(level === 0 && apart > 0.0015 && apart < 0.0025, `${at}: the grille is ${(apart * 1000).toFixed(2)} mm out past the housing`);
        else assert.ok(round.includes(front.layer) && apart > least[behind.layer] && apart < 0.02, `${at}: the ${front.layer} is ${(apart * 1000).toFixed(2)} mm out past the ${behind.layer}`);
        pairs[level][pair] = (pairs[level][pair] ?? 0) + 1;
      }
    }
    // And what is seen there is what is seen close to.
    assert.equal(first[1], first[0], `${(s * x).toFixed(3)} across and ${y.toFixed(3)} up: ${first[1]} is seen, and close to ${first[0]}`);
  }
  // Each of them was looked at: each lamp over its housing and over the grille's end, and close to the grille over the housings.
  const count = (level, pair) => pairs[level][pair] ?? 0, found = JSON.stringify(pairs);
  assert.ok(count(0, 'grille over housing') > 1000 && count(1, 'grille over housing') === 0, found);
  for (const level of [0, 1]) assert.ok(round.every((lamp) => count(level, `${lamp} over housing`) > 900 && count(level, `${lamp} over grille`) > 15), `level ${level}: ${found}`);
});

// (A bus's body is bent after it is built: every corner is drawn in across, by an amount that changes with its height, and by
// 4% more just under the belt than over it. The stop lamp in each housing on the tail is half above the belt and half below:
// its lower half was 35 mm nearer the middle of the bus than its upper half, and the tail lamp inside it with it. The amber
// lamp under it leaned, its top 12 mm further in than its foot.)
test('the round lamps on a bus’s tail keep their shape where the body is bent: each is the round it was made, drawn in across as a whole, and the three in a housing are in one line, at every distance', () => {
  const k = KINDS.bus, B = -k.L / 2, made = k.W / 2 - 0.19, near = (a, b, by = 1e-4) => Math.abs(a - b) < by;
  const car = makeCar(0, { kind: 'bus' });
  car.obj.updateMatrixWorld(true);
  // Each lamp: its colour, how high its middle is, and how big it is. (The tail lamp is the bright middle of the stop lamp, and is
  // there only close to.)
  const lamps = { stop: ['#7c1820', 1.2, 0.085], tail: ['#c9141f', 1.2, 0.05], amber: ['#c77a1c', 1.0, 0.085], reverse: ['#d9dcdc', 0.8, 0.085] };
  for (const level of [0, 1, 2]) {
    const all = drawn(car, level).filter((mesh) => mesh.name && mesh.geometry.attributes.color), drawnIn = [];
    const behind = Object.fromEntries(Object.entries(lamps).map(([name, [hex]]) => [name, all.flatMap((mesh) => tinted(mesh, hex)).filter((p) => p.z < B - 0.001)]));
    for (const s of [-1, 1]) for (const [name, [, height, r]] of Object.entries(lamps)) {
      if (name === 'tail' && level > 0) continue;
      const at = `level ${level}, side ${s}, the ${name} lamp`;
      // Its corners, behind the tail at its height; and those on its face, which is the furthest back of them. (Its back is
      // inside the body's end, where the body is not yet drawn in as far.)
      const corners = behind[name].filter((p) => p.x * s > 0.8 && Math.abs(p.y - height) < 0.1);
      const back = Math.min(...corners.map((p) => p.z)), face = corners.filter((p) => p.z < back + 1e-5);
      assert.ok(face.length >= 12, `${at}: ${face.length} corners on its face, of ${corners.length}`);
      // It is as high as it was made, about the height it was made at,
      const box = new Box3().setFromPoints(face), middle = box.getCenter(new Vector3()), size = box.getSize(new Vector3());
      assert.ok(near(middle.y, height) && near(size.y, 2 * r), `${at}: ${size.y.toFixed(4)} high about ${middle.y.toFixed(4)}`);
      // and its middle is as far in as the whole of it is drawn in: by a twentieth, as the body's end is where its sides
      // are fullest. (Half way up to the amber lamp's middle the sides are in by 0.4% more, and under the belt by 4%.)
      const by = middle.x * s / made;
      assert.ok(near(by, 0.95, 2e-4), `${at}: its middle is ${(middle.x * s).toFixed(4)} out, made ${made.toFixed(4)} out: drawn in to ${by.toFixed(5)} of it`);
      drawnIn.push(by);
      // Drawn out again by as much, it is round: every corner of its face is its middle or on its rim.
      const out = face.map((p) => Math.hypot((p.x - middle.x) / by, p.y - middle.y)), rim = out.filter((far) => far > r / 2);
      assert.ok(out.every((far) => far < 1e-4 || near(far, r)) && rim.length >= 6, `${at}: its corners are ${[...new Set(out.map((far) => (far * 1000).toFixed(1)))].join(', ')} mm from its middle; its rim is ${r * 1000}`);
      // And its lower half is its upper half, turned over: no corner is further in than the one above it.
      const over = face.filter((p) => !face.some((q) => near(q.x, p.x) && near(q.y, 2 * middle.y - p.y)));
      assert.equal(over.length, 0, `${at}: ${over.length} corners with none under them, the first at ${over[0]?.toArray()}`);
    }
    // Every lamp on the tail is drawn in by the same amount: the three in a housing are one above another.
    assert.ok(drawnIn.length === (level ? 6 : 8) && drawnIn.every((by) => near(by, drawnIn[0])), `level ${level}: drawn in by ${drawnIn.map((by) => by.toFixed(5))}`);
  }
});

// (From far off a wheel is a drum with a light disc for its face, and the disc stood 4 mm off the side of the drum. The depth
// buffer's steps are 8 mm at 80 m, where a vehicle is first drawn that way, 12 mm at 100 m and 48 mm at 200 m: the dark tyre
// came through the light face in streaks, on every kind.)
test('from far off a wheel’s face stands 50 mm off the side of its tyre, on every kind: more than the depth buffer’s step, all over the face', () => {
  const ray = new Raycaster(), light = '#7d8185', rubber = '#151515';
  const same = (hit, color) => {
    const c = hit.object.geometry.attributes.color, want = new Color(color), i = hit.face.a;
    return Math.abs(c.getX(i) - want.r) < 1e-3 && Math.abs(c.getY(i) - want.g) < 1e-3 && Math.abs(c.getZ(i) - want.b) < 1e-3;
  };
  for (const kind of CAR_KINDS) {
    const k = KINDS[kind], car = makeCar(0, { kind });
    car.obj.updateMatrixWorld(true);
    const hull = drawn(car, 2).find((mesh) => mesh.name === 'hull');
    // The faces, by their colour: one to a wheel, and one to a pair of wheels.
    const faces = [];
    for (const p of tinted(hull, light)) {
      let face = faces.find((f) => Math.sign(f[0].x) === Math.sign(p.x) && Math.abs(f[0].z - p.z) < 0.8);
      if (!face) faces.push(face = []);
      face.push(p);
    }
    assert.equal(faces.length, 4, kind);
    const tyres = tinted(hull, rubber);
    for (const corners of faces) {
      const side = Math.sign(corners[0].x), box = new Box3().setFromPoints(corners), mid = box.getCenter(new Vector3()), at = `${kind}, the wheel at ${mid.x.toFixed(2)}, ${mid.z.toFixed(2)}`;
      // The face is the flat disc it was, on the axle and 62% of the tyre's radius, and the tyre is the drum it was: its side is
      // flat, and its tread is as far out as the middle of its side. (Dished in under the face, the side lets the arch be seen
      // where it runs through the tyre's rim.)
      const radius = Math.max(...corners.map((p) => Math.hypot(p.y - mid.y, p.z - mid.z)));
      assert.ok(box.max.x - box.min.x < 1e-6 && Math.abs(mid.y - k.r) < 1e-4 && Math.abs(radius - k.r * 0.62) < 1e-4, `${at}: a face of radius ${radius.toFixed(4)} at ${mid.y.toFixed(4)} up`);
      const tread = Math.max(...tyres.filter((p) => p.x * side > 0 && Math.hypot(p.y - mid.y, p.z - mid.z) < k.r + 1e-3).map((p) => p.x * side));
      assert.ok(Math.abs(mid.x * side - tread - 0.05) < 1e-4, `${at}: the face is ${((mid.x * side - tread) * 1000).toFixed(2)} mm out from the tyre's tread`);
      // From the side the face is what is seen all over it, from its middle to its rim, and the side of the tyre is next: more
      // than 45 mm behind, as a far pane of glass is off its panel, and no more than it needs. (The face has ten sides: 7 degrees
      // on, no place is on a spoke.)
      let places = 0;
      for (const out of [0.1, 0.3, 0.5, 0.7, 0.85, 0.93]) for (let turn = 7; turn < 360; turn += 18) {
        const a = out * radius * Math.cos(turn * Math.PI / 180), b = out * radius * Math.sin(turn * Math.PI / 180);
        ray.set(new Vector3(side * (k.W / 2 + 1), mid.y + b, mid.z + a), new Vector3(-side, 0, 0));
        ray.far = 1.6;
        const [first, next] = ray.intersectObject(hull, false), where = `${at}, ${a.toFixed(3)} along and ${b.toFixed(3)} up`;
        assert.ok(first && same(first, light), `${where}: the face is not the first thing seen`);
        assert.ok(next && same(next, rubber), `${where}: the tyre is not what is behind the face`);
        const gap = next.distance - first.distance;
        assert.ok(gap > 0.045 && gap < 0.06, `${where}: the tyre is ${(gap * 1000).toFixed(2)} mm behind the face`);
        places++;
      }
      assert.equal(places, 120, at);
    }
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
