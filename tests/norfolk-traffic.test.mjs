// node --test tests/norfolk-traffic.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { Group } from 'three';
import { Traffic } from '../src/vehicles/Traffic.js';
import { junctionPhase, norfolkRoutes } from '../src/cities/norfolk/Traffic.js';

test('both approaches stop at Brambleton, clear on green and keep their gaps across the route ends', () => {
  const traffic = new Traffic(new Group(), norfolkRoutes);
  const waited = new Set(), cleared = new Set(), recycled = new Set();
  for (let tick = 0; tick < 2100; tick++) {
    const signals = junctionPhase(tick / 10);
    assert.ok(signals.brambleton === 'r' || signals.saintPauls === 'r');
    traffic.update(.1, { signals });
    for (const { lane, queue } of traffic.routes) {
      const line = lane.stops[0].s;
      for (const car of queue) {
        const nose = car.s + car.len / 2;
        if (car.s < car.travel) recycled.add(car);
        if (Math.abs(line - nose - .3) < .01 && car.speed < .01) waited.add(lane);
        if (nose >= line && nose - car.travel < line) {
          assert.notEqual(signals.saintPauls, 'r');
          if (waited.has(lane)) cleared.add(lane);
        }
        for (const other of queue) {
          if (other !== car) assert.ok(lane.wrap(other.s - car.s) >= (car.len + other.len) / 2 + 2.49);
        }
      }
    }
  }
  assert.equal(cleared.size, 2);
  assert.equal(recycled.size, traffic.vehicles.length);
});

test('a walker has priority on green and the brake lights release when the lane clears', () => {
  const traffic = new Traffic(new Group(), norfolkRoutes);
  const { lane, queue } = traffic.routes[0];
  const car = queue[0], lights = car.obj.getObjectByName('lamps'), running = lights.geometry;
  const crossing = car.s + 30;
  const pedestrians = [lane.at(crossing, {})];
  const signals = { saintPauls: 'g' };
  for (let i = 0; i < 120; i++) traffic.update(.1, { signals, pedestrians });
  assert.ok(Math.abs(crossing - car.s - car.len / 2 - 1.5) < .01);
  assert.notEqual(lights.geometry, running);
  for (let i = 0; i < 30; i++) traffic.update(.1, { signals });
  assert.ok(car.s > crossing);
  assert.equal(lights.geometry, running);
});
