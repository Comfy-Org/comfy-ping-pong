import test from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { createLiveDaylight } from '../src/cities/shared/Daylight.js';
import { fair, minute } from '../src/cities/shared/EnvironmentData.js';
import { passTrack } from '../src/cities/shared/Orbit.js';
import { powerMask } from '../src/cities/shared/PowerMask.js';
import { bearings, beamEcho, projectEcho, radarMotion, radarWeather, size } from '../src/cities/shared/Radar.js';
import { radarSky } from '../src/cities/shared/RadarSky.js';
import { streetFrame } from '../src/cities/shared/StreetFrame.js';
import { cloudTransmission } from '../src/cities/shared/WeatherNoise.js';

const middle = (size - 1) / 2;
const grid = sample => Array.from({ length: size * size }, (_, i) =>
  sample(i % size - middle, Math.floor(i / size) - middle));
const near = (a, b, tolerance = 1e-6) => assert.ok(Math.abs(a - b) <= tolerance, `${a} differs from ${b}`);

test('radar follows sub-cell motion, rejects ambiguous peaks and expires to local weather', () => {
  const band = (x, y) => 12 + 30 * Math.exp(-(x * x + y * y) / 8);
  const first = grid(band);
  const second = grid((x, y) => band(x - .4, y + .25));
  const motion = radarMotion(first, second, 5 * minute);
  near(motion[0], 4.8, .1);
  near(motion[1], -3, .1);
  const double = grid((x, y) => Math.max(band(x - 5, y), band(x + 5, y)));
  assert.equal(radarMotion(first, double, 5 * minute), null);
  const scan = { sourceAt: 0, fetchedAt: 0, grid: first, motion };
  const weather = radarWeather(scan, 5 * minute, fair);
  near(weather.offset[0], .4, .01);
  assert.ok(weather.rain > fair.rain);
  assert.equal(radarWeather(scan, 31 * minute, fair), fair);
  assert.equal(radarWeather({ ...scan, motion: [NaN, 0] }, 0, fair), fair);
});

test('a rain curtain can obscure a distant backdrop while the cloud above it is clear', () => {
  const pixels = new Uint8Array(4 * bearings * size);
  const north = grid((x, y) => x === 0 && y < -5 && y > -11 ? 46 : 0);
  projectEcho(pixels, north, [0, 0], 1);
  const rain = km => pixels[4 * km * 2 * bearings + 3];
  assert.equal(rain(4), 0);
  assert.ok(rain(14) > 220);
  assert.equal(beamEcho(pixels, 0, 14, 1), 0);
  near(beamEcho(pixels, -.01, 8, 1), beamEcho(pixels, .01, 8, 1));
  // A replacement during a fade must begin at the currently displayed intensity.
  const mid = beamEcho(pixels, 0, 8, .4);
  projectEcho(pixels, null, null, .4);
  near(beamEcho(pixels, 0, 8, 0), mid, 1 / 255);
  assert.equal(beamEcho(pixels, 0, 8, 1), 0);
});

test('sky and shadow agree in rotated frames, including ceiling changes and stale scans', t => {
  for (const rotation of [0, .8, -1.7]) {
    const { toward } = streetFrame(rotation);
    const sky = radarSky(toward);
    t.after(() => sky.texture.dispose());
    const ray = new Vector3(...toward(90, Math.atan(.2) * 180 / Math.PI));
    const scan = { sourceAt: 0, fetchedAt: 0, count: 1, grid: grid((x, y) => x >= 7 && x <= 11 && !y ? 46 : 0) };
    sky.sample(scan, [0, 0]);
    const version = sky.texture.version;
    sky.sample({ ...scan }, [.01, 0]);
    assert.equal(sky.texture.version, version);
    const weather = { cloudBase: 1800 };
    near(sky.shadow(ray, weather, 4), .5);
    const echo = sky.shadow(ray, weather, 4);
    near(echo, 1);
    assert.ok(cloudTransmission(ray, { x: 0, y: 0 }, 0, 0, echo) < 1);
    assert.equal(sky.shadow(ray, { cloudBase: 5000 }, 1), 0);
    sky.sample(null, null);
    sky.advance(weather, 4);
    near(sky.shadow(ray, weather, 0), .5);
    assert.equal(sky.shadow(ray, weather, 4), 0);
  }
});

test('only layered skies sample radar for the directional light', () => {
  const { toward } = streetFrame(.37);
  const sunPosition = () => ({ elevation: 30, bearing: 85 });
  const clear = { ...fair, cloud: 0 };
  for (const layeredSky of [false, true]) {
    const rig = createLiveDaylight('#cdddee', { sunPosition, toward, layeredSky });
    rig.update(Date.now(), clear, null, 5);
    const initial = rig.sun.intensity;
    let calls = 0;
    rig.update(Date.now(), clear, null, 5, (ray, state, dt) => {
      calls++;
      near(ray.y, .5);
      assert.equal(state, clear);
      assert.equal(dt, 5);
      return 1;
    });
    assert.equal(calls, Number(layeredSky));
    if (layeredSky) assert.ok(rig.sun.intensity < initial);
    else assert.equal(rig.sun.intensity, initial);
    rig.sky.geometry.dispose();
    rig.sky.material.dispose();
  }
});

test('orbit tracks cross north, fade through partial eclipse and recover from unavailable samples', () => {
  const { toward } = streetFrame(.6);
  const ray = [], data = {}, samples = [];
  const track = passTrack((snapshot, ms) => {
    samples.push(ms);
    if (ms < 0 || snapshot.stale) return null;
    return { azimuth: ms ? 1 : 359, elevation: 25, sun: -12, illumination: ms ? 0 : 1 };
  }, toward);
  assert.equal(track(data, -500, ray), 0);
  near(track(data, 250, ray), Math.SQRT1_2);
  toward(0, 25).forEach((v, i) => near(ray[i], v, .0002));
  assert.equal(track(data, 500, ray), 0);
  assert.deepEqual(samples, [-500, 0, 500, 1000]);
  assert.equal(track({ stale: true }, 250, ray), 0);
  assert.equal(track(null, 250, ray), 0);
});

test('power masks reuse snapshots but expire points and areas independently', t => {
  let redraws = 0, points = 0, polygons = 0;
  const context = {
    drawImage() { redraws++; },
    createRadialGradient() { points++; return { addColorStop() {} }; },
    fill() { polygons++; },
    save() {}, restore() {}, setTransform() {}, fillRect() {}, beginPath() {},
    moveTo() {}, lineTo() {}, closePath() {}, clip() {},
  };
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'document');
  t.after(() => {
    if (previous) Object.defineProperty(globalThis, 'document', previous);
    else delete globalThis.document;
  });
  globalThis.document = { createElement: () => ({ getContext: () => context }) };
  const boundary = [[-80, -80], [80, -80], [80, 80], [-80, 80]];
  const mask = powerMask(boundary);
  t.after(() => mask.dispose());
  const data = { areasAt: 0, pointsAt: 10 * minute, areas: [[boundary]], points: [[0, 0]] };
  mask.update(data, 10 * minute);
  mask.update(data, 15 * minute);
  assert.deepEqual([redraws, polygons, points], [1, 1, 1]);
  mask.update(data, 46 * minute);
  assert.deepEqual([redraws, polygons, points], [2, 1, 2]);
  mask.update(data, 56 * minute);
  assert.deepEqual([redraws, polygons, points], [3, 1, 2]);
});
