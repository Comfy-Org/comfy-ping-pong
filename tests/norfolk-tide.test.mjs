import test from 'node:test';
import assert from 'node:assert/strict';
import { Group, Matrix4, PerspectiveCamera, Vector3 } from 'three';
import { makeTide } from '../src/cities/norfolk/TideTrains.js';
import { STREET } from '../src/cities/norfolk/landmarks/PodiumLevels.js';
import { axes, projectVehicle } from '../src/cities/norfolk/TideRoute.js';
import { scheduledAt, tideService } from '../src/cities/norfolk/TideService.js';
import { BEARING, WALK } from '../src/cities/norfolk/frame.js';
import { stationAxis } from '../src/cities/norfolk/landmarks/MonticelloTrack.js';
import { tideCar } from '../src/cities/norfolk/landmarks/TideCar.js';
import { positions } from '../scripts/norfolk-tide.mjs';

const close = (a, b, delta = 1e-6) => assert.ok(Math.abs(a - b) < delta, a + ' vs ' + b);
const mont = { lat: 36.851216, lon: -76.288857 };
function fix(dir, distance, time) {
  const [x, z] = axes[dir].at(distance);
  const degree = Math.PI * 6371000 / 180;
  return { dir, time, lat: 36.8529 - (x * Math.sin(BEARING) + z * Math.cos(BEARING)) / degree,
    lon: -76.2869 + (x * Math.cos(BEARING) - z * Math.sin(BEARING)) / (degree * Math.cos(36.8529 * Math.PI / 180)) };
}

test('Tide projection follows the laid rails through the flare and both curves', () => {
  for (const axis of axes) {
    const { dir } = axis;
    for (const z of [145, 160, 240, 278, 307, 430, 614]) {
      const x = stationAxis(dir ? 1 : -1, z);
      close(axis.project(x, z).error, 0);
    }
    for (let d = 1; d < axis.length; d += 1.5) {
      const [x, z] = axis.at(d);
      assert.ok(x > WALK.minX + 15 && x < WALK.maxX - 15 && z > WALK.minZ + 15 && z < WALK.maxZ - 15);
      close(projectVehicle(fix(dir, d, 1)).distance, d);
    }
    close(projectVehicle({ ...mont, dir }).distance, axis.mont, 1);
    close(projectVehicle({ lat: 36.847214, lon: -76.290218, dir }).distance, axis.mac, 13);
  }
  assert.ok(axes[0].at(axes[0].mont)[0] < axes[1].at(axes[1].mont)[0]);
  assert.equal(projectVehicle({ ...mont, bearing: 203 }).dir, 0);
  assert.equal(projectVehicle({ ...mont, bearing: 23 }).dir, 1);
  assert.equal(projectVehicle({ lat: 36.841, lon: -76.19, dir: 1 }), null);
  assert.equal(projectVehicle(fix(0, 0, 1)), null);
  assert.equal(projectVehicle({}), null);
});

const noon = Date.parse('2026-12-31T12:00:00-05:00') / 1000;
const weekday = { start: 20261231, end: 20261231, days: [0, 1, 1, 1, 1, 1, 0], exceptions: {},
  runs: [[43200, 43320], [43920, 43800]] };

test('HRT local service days, headways, two station dwells and overnight runs', () => {
  const at = t => scheduledAt(noon + t, [weekday]);
  for (const t of [0, 9, 17.99]) {
    assert.deepEqual(at(t), [{ dir: 0, source: 'schedule', distance: axes[0].mont }]);
    close(at(t + 120)[0].distance, axes[0].mac);
    close(at(t + 600)[0].distance, axes[1].mac);
    close(at(t + 720)[0].distance, axes[1].mont);
  }
  assert.ok(at(60)[0].distance < at(60.1)[0].distance);
  assert.ok(at(660)[0].distance > at(660.1)[0].distance);
  assert.deepEqual(at(300), []);
  const overnight = { ...weekday, runs: [[86410, 86530]] };
  assert.equal(scheduledAt(noon + 43210, [overnight])[0].source, 'schedule');
  const cancelled = { ...weekday, exceptions: { 20261231: false } };
  assert.equal(scheduledAt(noon, [cancelled])[0].source, 'loop');
  assert.equal(scheduledAt(noon + 300, [])[0].dir, 1);
  assert.equal(scheduledAt(noon, [])[0].dir, 0);
});

test('Tide follows local clock readings across both daylight saving transitions', () => {
  const sunday = { start: 20261101, end: 20270314, days: [1, 0, 0, 0, 0, 0, 0], exceptions: {},
    runs: [[5400, 5520], [10800, 10920]] };
  // Both occurrences of 01:30 in autumn, then 03:00 immediately after
  // the spring jump. Each is a scheduled departure from the same island.
  for (const time of ['2026-11-01T01:30:00-04:00', '2026-11-01T01:30:00-05:00', '2027-03-14T03:00:00-04:00']) {
    assert.deepEqual(scheduledAt(Date.parse(time) / 1000, [sunday]),
      [{ dir: 0, source: 'schedule', distance: axes[0].mont }]);
  }
});

test('fresh in-bounds fixes win, stale and out-of-town fixes fall back', () => {
  const service = tideService();
  const receive = vehicles => service.receive({ vehicles, schedule: [weekday] });
  receive([{ ...mont, dir: 1, time: noon, stopped: true }]);
  assert.deepEqual(service.sample(noon), [{ dir: 1, distance: axes[1].mont, source: 'live' }]);
  assert.deepEqual(service.sample(noon + 76), scheduledAt(noon + 76, [weekday]));
  for (const records of [[], [{ lat: 36.84, lon: -76.19, dir: 0, time: noon }]]) {
    receive(records);
    assert.deepEqual(service.sample(noon), scheduledAt(noon, [weekday]));
  }
});

test('live updates straddling Monticello interpolate and still stop on either track', () => {
  for (const { dir, mont } of axes) {
    const sign = dir ? -1 : 1, service = tideService();
    const at = t => service.sample(noon + t)[0].distance;
    service.receive({ vehicles: [fix(dir, mont - sign * 40, noon)] });
    let prev = at(0), stopped = 0;
    for (let frame = 1; frame <= 350; frame++) {
      if (frame === 200) service.receive({ vehicles: [fix(dir, mont + sign * 65, noon + 20)] });
      const d = at(frame / 10);
      assert.ok((d - prev) * sign >= 0 && Math.abs(d - prev) < 1.21);
      if (d === mont) stopped++;
      prev = d;
    }
    assert.ok(stopped >= 180 && (prev - mont) * sign > 0);
  }
});

test('the three S70 tiers fit the station island and contact wire', () => {
  let count = 0;
  for (const level of [0, 1, 2]) {
    const { cab, centre, lamps } = tideCar(level);
    for (const g of [cab, centre, lamps]) {
      g.computeBoundingBox();
      const { min, max } = g.boundingBox;
      assert.ok(min.x > -1.4 && max.x < 1.4 && min.y >= 0 && max.y <= 5.81);
    }
    close(centre.boundingBox.max.y, 5.8, 0.01);
    assert.ok(cab.boundingBox.max.z + 3.1 < 14.6);
    assert.ok(cab.index.count > count);
    count = cab.index.count;
  }
});

test('Tide culls moving batches inside rail cells and holds uploads during station dwells', async t => {
  // Outside the published calendar, start on the outbound loop.
  let seconds = 22;
  t.mock.method(Date, 'now', () => (2400000000 + seconds) * 1000);
  t.mock.method(globalThis, 'fetch', async () => ({ ok: false }));
  const group = new Group(), camera = new PerspectiveCamera(40, 1, 0.1, 500);
  const street = { group, game: { camera, scene: group }, traffic: { enabled: true } };
  const tide = makeTide(street);
  await new Promise(resolve => setImmediate(resolve)); // Install the rail cells.
  const leave = tide.enter();
  t.after(leave);
  const [x, z] = axes[0].at(axes[0].mont);
  function look(offset) {
    camera.position.set(x + offset, STREET, z);
    tide.update();
  }
  look(200);
  const train = group.getObjectByName('Tide'), cell = train.parent;
  assert.equal(train.getObjectByName('Contact shade'), undefined);
  look(5);
  const batches = train.children.filter(m => m.isInstancedMesh);
  assert.deepEqual(batches.map(m => m.count), [2, 1, 1]);
  const [ends, centre, lights] = batches;
  assert.equal(lights.instanceMatrix, ends.instanceMatrix);
  const contact = train.getObjectByName('Contact shade').parent;
  const [middle, outer] = contact.children;
  assert.deepEqual(contact.children.map(m => m.count), [1, 2]);
  assert.equal(middle.instanceMatrix, centre.instanceMatrix);
  assert.equal(outer.instanceMatrix, ends.instanceMatrix);
  for (const mesh of contact.children) {
    assert.ok(mesh.isInstancedMesh && !mesh.castShadow && !mesh.receiveShadow);
    assert.equal(mesh.renderOrder, -1);
    assert.ok(mesh.material.vertexColors && mesh.material.transparent && !mesh.material.depthWrite);
  }
  const versions = () => batches.map(m => m.instanceMatrix.version);
  const stopped = versions();
  const closeUp = ends.geometry;
  seconds += 8;
  look(77);
  assert.deepEqual(versions(), stopped);
  assert.equal(ends.geometry, closeUp);
  assert.ok(contact.visible);
  look(79);
  const mid = ends.geometry;
  assert.notEqual(mid, closeUp);
  assert.equal(contact.visible, false);
  look(70);
  assert.equal(ends.geometry, mid);
  assert.equal(contact.visible, false);
  look(68);
  assert.equal(ends.geometry, closeUp);
  assert.ok(contact.visible);
  assert.equal(train.getObjectByName('Contact shade'), middle);
  assert.deepEqual(versions(), stopped);

  // Look along the remaining length of this cell, away from the train.
  camera.position.set(x, STREET + 2, z + 25);
  camera.lookAt(x, STREET + 2, z + 50);
  camera.updateMatrixWorld();
  group.updateMatrixWorld();
  group.onBeforeRender({}, group, camera);
  assert.ok(cell.visible);
  const moving = [...batches, ...contact.children];
  for (const mesh of moving) assert.equal(mesh.visible, false);

  // Cross a cell boundary on the bend. Both cabs, the centre truck
  // and their lights and contact patches must stay inside moving bounds.
  const matrix = new Matrix4(), point = new Vector3();
  for (seconds of [118, 120, 123, 145, 170, 300 + 118]) {
    tide.update();
    const [{ dir, distance }] = scheduledAt(Date.now() / 1000);
    const [u, v] = axes[dir].at(distance);
    camera.position.set(u, STREET + 2, v - 30);
    camera.lookAt(u, STREET + 2, v);
    tide.update();
    assert.ok(contact.visible);
    camera.updateMatrixWorld();
    group.updateMatrixWorld();
    group.onBeforeRender({}, group, camera);
    assert.notEqual(train.parent, cell);
    assert.ok(train.parent.visible);
    // Exactly one lit end follows the forward pivot on either track.
    const [frontX, frontZ] = axes[dir].at(distance + (dir ? -3.1 : 3.1));
    assert.equal(lights.count, 1);
    lights.getMatrixAt(0, matrix);
    assert.equal(matrix.elements[12], Math.fround(frontX));
    assert.equal(matrix.elements[14], Math.fround(frontZ));
    for (const mesh of moving) {
      assert.ok(mesh.visible);
      const positions = mesh.geometry.attributes.position;
      for (let i = 0; i < mesh.count; i++) {
        mesh.getMatrixAt(i, matrix);
        for (let j = 0; j < positions.count; j++) {
          point.fromBufferAttribute(positions, j).applyMatrix4(matrix);
          assert.ok(mesh.boundingBox.distanceToPoint(point) < 1e-5);
        }
      }
    }
  }
});

test('protobuf reader keeps rail positions and skips other routes and labels', () => {
  const str = s => [...Buffer.from(s)];
  const field = (key, value) => [key * 8 + 2, value.length, ...value];
  const float = (key, n) => {
    const bytes = Buffer.alloc(4);
    bytes.writeFloatLE(n);
    return [key * 8 + 5, ...bytes];
  };
  const vehicle = route => field(2, field(4, [
    ...field(1, [...field(1, str('journey')), ...field(5, str(route))]),
    ...field(2, [...float(1, mont.lat), ...float(2, mont.lon)]), 32, 1, 40, 65,
    ...field(8, field(2, str('private'))),
  ]));
  const data = Uint8Array.from([...vehicle('bus'), ...vehicle('rail')]);
  const { vehicles } = positions(data, { route: 'rail', trips: { journey: 1 } });
  assert.equal(vehicles.length, 1);
  assert.equal(vehicles[0].stopped, true);
  assert.equal(vehicles[0].dir, 1);
  close(vehicles[0].lat, mont.lat, 0.00001);
  assert.ok(!JSON.stringify(vehicles).includes('private'));
  assert.throws(() => positions(data.slice(0, -1), { trips: {} }), /Truncated/);
});
