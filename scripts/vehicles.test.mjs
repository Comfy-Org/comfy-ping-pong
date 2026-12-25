// Run with node --test scripts/vehicles.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { Group } from 'three';
import { Traffic } from '../src/vehicles/Traffic.js';
import { makeCar } from '../src/vehicles/Cars.js';
import { norfolkRoutes } from '../src/cities/norfolk/Traffic.js';
import { sanFranciscoRoutes, trafficSignals } from '../src/world/SanFranciscoTraffic.js';

const straight = [[0,0], [0,50], [0,120]];
function advance(traffic, seconds, options) {
  for (let i = 0; i < seconds * 30; i++) traffic.update(1/30, options);
}

test('one cached body per type, independent lamps, paint, and wheel transforms', () => {
  for (const kind of ['sedan', 'suv', 'van', 'bus']) {
    const a = makeCar(0, { kind }), b = makeCar(1, { kind, color: '#ffcc44' });
    assert.equal(a.obj.getObjectByName('paint').geometry, b.obj.getObjectByName('paint').geometry);
    assert.notEqual(a.obj.getObjectByName('paint').material, b.obj.getObjectByName('paint').material);
    assert.equal(a.wheels.length, 4);
    assert.notEqual(a.wheels[0], b.wheels[0]);
    a.setBraking(true);
    assert.notEqual(a.obj.getObjectByName('lamps').geometry, b.obj.getObjectByName('lamps').geometry);
    a.setBraking(false);
    assert.equal(a.obj.getObjectByName('lamps').geometry, b.obj.getObjectByName('lamps').geometry);
  }
});

test('stop bar, pedestrian priority, wheel travel and toggle', () => {
  const group = new Group();
  const t = new Traffic(group, [{ points: straight, closed: false, stops: [{ index: 1, signal: 'a' }],
    fleet: [{ kind: 'van', at: 15 }] }]);
  const [car] = t.vehicles, wheel = car.wheels[0], angle = wheel.rotation.x;
  advance(t, 12, { signals: { a: 'r' } });
  assert.ok(Math.abs(car.s + car.len/2 - 49.7) < .01);
  assert.ok(Math.abs((wheel.rotation.x - angle) * wheel.userData.radius - (car.s - 15)) < .001);
  advance(t, 10, { pedestrians: [{ x: .4, z: 72 }] });
  assert.ok(Math.abs(car.s + car.len/2 - 70.5) < .01);
  const stop = car.s;
  t.setEnabled(false);
  advance(t, 2);
  assert.equal(car.s, stop);
  assert.equal(car.obj.visible, false);
  t.setEnabled(true);
  advance(t, 2);
  assert.ok(car.s > stop && car.obj.visible);
  t.dispose();
  assert.equal(group.children.length, 0);
});

test('a stopped queue protects the gap across the loop seam and resumes around bends', () => {
  const t = new Traffic(new Group(), [{ points: [[0,0],[45,0],[45,45],[0,45]],
    fleet: [{ at: 3, kind: 'bus' }, { at: 157, kind: 'sedan' }] }]);
  const [leader, follower] = t.vehicles;
  advance(t, 10, { pedestrians: [{ x: 12, z: 0 }] });
  assert.ok(follower.s > 170 && follower.speed < .01);
  assert.ok(180 + leader.s - follower.s >= (leader.len + follower.len)/2 + 2.49);
  advance(t, 4);
  assert.ok(follower.s < 20 && follower.obj.rotation.y > 1);
});

test('both cities keep finite poses and bumper clearance across repeated circuits', () => {
  for (const config of [sanFranciscoRoutes(p => p, {}, -.15), norfolkRoutes]) {
    const t = new Traffic(new Group(), config);
    const laps = new Map(t.vehicles.map(c => [c, 0]));
    for (let i = 0; i < 3200; i++) {
      const phase = (i / 10) % 40;
      const lights = { S: phase < 16 ? 'g' : 'r', H: phase >= 21 && phase < 35 ? 'g' : 'r' };
      t.update(.1, { signals: trafficSignals(lights, -1605 + (i * .75) % 1165) });
      for (const { lane, queue } of t.routes) {
        for (const car of queue) {
          if (car.s < car.travel) laps.set(car, laps.get(car) + 1);
          assert.ok(Number.isFinite(car.obj.rotation.y + car.obj.position.length()));
          for (const other of queue) {
            if (other === car) continue;
            assert.ok(lane.wrap(other.s - car.s) >= (car.len + other.len)/2 + 2.49);
          }
        }
      }
    }
    for (const count of laps.values()) assert.ok(count >= 2);
  }
});
