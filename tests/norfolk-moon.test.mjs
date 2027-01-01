import test from 'node:test';
import assert from 'node:assert/strict';
import { moonPosition } from '../src/cities/shared/Moon.js';
import { createDaylight } from '../src/cities/norfolk/Daylight.js';
import { sunPosition, fair } from '../src/cities/norfolk/EnvironmentData.js';
import { toward } from '../src/cities/norfolk/frame.js';

const norfolk = ms => moonPosition(ms, 36.85, -76.29);
const clear = { ...fair, cloud: 0 };
const near = (value, expected, tolerance = 1e-6) =>
  assert.ok(Math.abs(value - expected) < tolerance, value + ' vs ' + expected);

test('USNO principal phases in January 2026, UTC', () => {
  for (const [time, phase, fraction] of [
    ['03T10:03', 0.5, 1], ['10T15:48', 0.75, 0.5],
    ['18T19:52', 0, 0], ['26T04:47', 0.25, 0.5],
  ]) {
    const moon = norfolk(Date.parse('2026-01-' + time + 'Z'));
    const delta = Math.abs(moon.phase - phase);
    near(Math.min(delta, 1 - delta), 0, 0.003);
    near(moon.illumination, fraction, 0.01);
    if (fraction === 0.5) assert.equal(moon.waxing, phase === 0.25);
  }
});

test('topocentric Norfolk sky has westward moonset and changes with observer longitude', () => {
  const start = Date.parse('2026-01-03T05:00Z');
  const high = norfolk(start);
  near(high.altitude, 80.5, 0.4);
  near(high.azimuth, 182.5, 1);
  const opposite = moonPosition(start, -36.85, 103.71);
  near(opposite.illumination, high.illumination);
  assert.ok(opposite.altitude < -80);
  const west = norfolk(Date.parse('2026-01-03T10:03Z'));
  near(west.altitude, 28, 0.4);
  near(west.azimuth, 284, 0.6);
  assert.ok(norfolk(Date.parse('2026-01-03T17:00Z')).altitude < 0);
  for (let i = 0; i < 24 * 31; i++) {
    const m = norfolk(start + 3600000 * i);
    assert.ok(m.phase >= 0 && m.phase < 1 && m.illumination >= 0 && m.illumination <= 1);
    assert.ok(m.azimuth >= 0 && m.azimuth < 360 && Math.abs(m.altitude) <= 90);
    assert.ok(m.radius > 0.004 && m.radius < 0.005);
  }
});

test('sky, bright limb and single night shadow agree with the local Sun and Moon', () => {
  const { sun, sky, update, aim } = createDaylight('#aaccee');
  aim(0, 0, 120);
  const u = sky.material.uniforms;
  for (const stamp of ['2026-01-10T10:30Z', '2026-01-26T04:47Z']) {
    const now = Date.parse(stamp), m = norfolk(now);
    update(now, clear);
    const dir = u.uMoon.value, limb = u.uLimb.value;
    dir.toArray().forEach((v, i) => near(v, toward(m.azimuth, m.altitude)[i]));
    near(sun.position.clone().sub(sun.target.position).normalize().dot(dir), 1);
    near(dir.dot(limb), 0);
    near(limb.lengthSq() + (2 * m.illumination - 1) ** 2, 1);
    assert.ok(limb.dot(u.uSun.value) > 0.95);
    // Screen right for an upright observer facing the Moon.
    assert.equal(dir.z * -limb.x + dir.x * limb.z > 0, m.waxing);
  }
});

test('direct moonlight fades at the horizon and through weather while fill stays readable', () => {
  const { sun, hemi, sky, update, aim } = createDaylight('#aaccee');
  const u = sky.material.uniforms;
  aim(0, 0, 120);
  const ms = Date.parse('2026-01-03T05:00Z');
  update(ms, clear);
  const bright = sun.intensity;
  assert.ok(bright > 0.5 && u.uVisible.value === 1);
  for (const weather of [{ cloud: 0.8 }, { rain: 0.7 }, { visibility: 300 }]) {
    update(ms, { ...clear, ...weather });
    assert.ok(sun.intensity < bright * 0.25 && u.uVisible.value < 0.25);
  }
  for (const weather of [{ cloud: 1 }, { rain: 1 }]) {
    update(ms, { ...clear, ...weather });
    assert.equal(sun.intensity, 0);
    assert.equal(u.uVisible.value, 0);
    assert.ok(hemi.intensity > 0.45);
  }
  // A quarter moon sets in darkness. Sample through the exact crossing.
  let previous = Infinity;
  for (let t = Date.parse('2026-01-26T04:47Z'); t <= Date.parse('2026-01-26T06:00Z'); t += 30000) {
    update(t, clear);
    assert.ok(sun.position.y > 100);
    assert.ok(sun.intensity <= previous);
    previous = sun.intensity;
    if (norfolk(t).altitude <= 0) assert.equal(previous, 0);
  }
  assert.equal(previous, 0);
  assert.equal(u.uVisible.value, 0);
});

test('twilight transfers the shadow caster in darkness and preserves daytime intensity', () => {
  const { sun, sky, aim, update } = createDaylight('#aaccee');
  aim(0, 0, 100);
  const u = sky.material.uniforms;
  const noon = Date.parse('2026-01-02T17:00Z');
  update(noon, clear);
  near(sun.intensity, 3.08);
  near(sun.position.clone().normalize().dot(u.uSun.value), 1);
  let prev, intensity;
  for (let t = Date.parse('2026-01-02T21:30Z'); t < Date.parse('2026-01-02T23:45Z'); t += 5000) {
    update(t, clear);
    const dir = sun.position.clone().normalize();
    if (prev) {
      assert.ok(prev.dot(dir) > 0.999);
      assert.ok(Math.abs(sun.intensity - intensity) < 0.01);
    }
    const alt = sunPosition(t).elevation;
    if (alt >= -7 && alt <= -3) assert.equal(sun.intensity, 0);
    prev = dir;
    intensity = sun.intensity;
  }
  assert.ok(intensity > 0);
});
