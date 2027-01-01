import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { environmentWatcher, waterSnapshot, waterSource, weatherSnapshot, weatherSource } from '../scripts/norfolk-environment.mjs';
import { approach, fair, localTime, minute, predictedAt, sunPosition, waterAt, weatherAt } from '../src/cities/norfolk/EnvironmentData.js';

const stamp = '2027-06-21T13:00:00-04:00';
const now = Date.parse(stamp);
const near = (n, target, tolerance = 1e-6) => assert.ok(Math.abs(n - target) < tolerance, n + ' vs ' + target);
const observation = { properties: {
  timestamp: stamp, cloudLayers: [{ amount: 'FEW' }, { amount: 'BKN' }],
  windDirection: { value: 0 }, windSpeed: { value: 5, unitCode: 'wmoUnit:m_s-1' },
  visibility: { value: 1.3, unitCode: 'wmoUnit:km' },
  presentWeather: [{ intensity: 'light', weather: 'drizzle' }],
} };
const field = (value, uom) => ({ uom, values: [{ validTime: stamp + '/PT2H', value }] });
const grid = { properties: {
  updateTime: stamp, skyCover: field(84), windSpeed: field(12, 'wmoUnit:km_h-1'),
  visibility: field(300, 'wmoUnit:m'), quantitativePrecipitation: field(6, 'wmoUnit:mm'),
} };
const hourly = { properties: { generatedAt: stamp, periods: [{
  startTime: stamp, endTime: '2027-06-21T14:00:00-04:00', shortForecast: 'Mostly Cloudy',
  windDirection: 'NE', windSpeed: '5 to 15 mph',
}] } };
const gauge = { data: [{ t: '2027-06-21 13:00', v: '-0.25' }] };
const curve = { predictions: [
  { t: '2027-06-21 13:00', v: '0' }, { t: '2027-06-21 13:06', v: '0.2' },
  { t: '2027-06-21 13:12', v: '0.3' },
] };

test('KORF wins field by field with metric units, true north and calm preserved', () => {
  const obs = weatherSource('observation', observation, now);
  assert.deepEqual(obs.values, { cloud: 0.78, bearing: 0, wind: 18, visibility: 1300, rain: 0.16 });
  const fallback = { grid: weatherSource('grid', grid, now), hourly: weatherSource('hourly', hourly, now) };
  assert.deepEqual(weatherAt(weatherSnapshot({ observation: obs, ...fallback }, now), now), obs.values);
  const partial = weatherSource('observation', { properties: {
    timestamp: stamp, windSpeed: { value: 0 }, visibility: { value: null },
    cloudLayers: null, windDirection: null, precipitationLastHour: { value: null },
  } }, now);
  const result = weatherSnapshot({ ...fallback, observation: partial }, now);
  assert.deepEqual(weatherAt(result, now), { wind: 0, cloud: 0.84, visibility: 300, bearing: 45, rain: 0.5 });
  near(fallback.hourly.values.wind, 16.09344);
  assert.equal(weatherSnapshot(fallback, now).status, 'forecast');
  assert.throws(() => weatherSource('hourly', hourly, now + 61 * minute));
  assert.throws(() => weatherSource('observation', { properties: { timestamp: stamp } }, now));
});

test('weather expires independently in watcher and client, including an old report just fetched', () => {
  const row = weatherSource('observation', observation, now);
  const cached = weatherSnapshot({ observation: row }, now + 7 * minute);
  assert.equal(cached.status, 'cached');
  assert.deepEqual(weatherAt(cached, now + 7 * minute), row.values);
  assert.equal(weatherAt(cached, now + 17 * minute), fair);
  assert.equal(weatherAt(null, now), fair);
  assert.equal(weatherSnapshot({ observation: row }, now + 17 * minute).status, 'offline');
  const later = now + 91 * minute;
  assert.throws(() => weatherSource('observation', observation, later));
  assert.equal(weatherSnapshot({ observation: { ...row, fetchedAt: later },
    grid: weatherSource('grid', grid, later) }, later).source, 'grid');
});

test('Norfolk sun follows Eastern summer noon, sunset, winter noon and midnight', () => {
  const sun = date => sunPosition(Date.parse(date));
  const noon = sun('2027-06-21T13:06:00-04:00');
  near(noon.elevation, 76.6, 0.5);
  near(noon.bearing, 180, 2);
  const sunset = sun('2027-06-21T20:27:00-04:00');
  near(sunset.elevation, -0.8, 0.6);
  near(sunset.bearing, 300, 2);
  near(sun('2027-12-21T12:05:00-05:00').elevation, 29.7, 0.5);
  assert.ok(sun('2027-01-01T00:00:00-05:00').elevation < -70);
  for (const [date, before, after] of [['2027-03-14T07:00Z', 1, 3], ['2027-11-07T06:00Z', 1, 1]]) {
    const t = Date.parse(date);
    assert.equal(localTime(t - minute).hour, before);
    assert.equal(localTime(t).hour, after);
    near(sunPosition(t - minute).elevation, sunPosition(t).elevation, 0.3);
  }
});

test('CO-OPS accepts negative MLLW, rejects error payloads, invalid and stale readings', () => {
  assert.deepEqual(waterSource('measured', gauge, now), { sourceAt: now, fetchedAt: now, feet: -0.25 });
  for (const v of ['', '  ', '0ft', null, NaN, 'NaN', false, Infinity]) {
    assert.throws(() => waterSource('measured', { data: [{ ...gauge.data[0], v }] }, now));
  }
  for (const kind of ['predictions', 'measured']) {
    assert.throws(() => waterSource(kind, { error: { message: 'unavailable' } }, now));
    assert.throws(() => waterSource(kind, {}, now));
  }
  assert.throws(() => waterSource('measured', gauge, now + 31 * minute));
  assert.throws(() => waterSource('predictions', curve, now + 60 * minute));
});

test('Eastern tide timestamps handle skipped and repeated hours', () => {
  const read = (t, time) => waterSource('measured', { data: [{ t, v: '0' }] }, Date.parse(time)).sourceAt;
  for (const time of ['2027-11-07T05:00Z', '2027-11-07T06:00Z']) {
    assert.equal(read('2027-11-07 01:00', time), Date.parse(time));
  }
  assert.throws(() => read('2027-03-14 02:00', '2027-03-14T07:00Z'));
  const t = Date.parse('2027-11-07T06:00Z');
  const predictions = ['01:54', '01:00', '01:06'].map(time => ({ t: '2027-11-07 ' + time, v: '1.25' }));
  assert.deepEqual(waterSource('predictions', { predictions }, t).predictions.map(p => p[0]),
    [t - 6 * minute, t, t + 6 * minute]);
});

test('carry the measured residual along predictions, clamp, then ease to mean on expiry', () => {
  const measured = waterSource('measured', gauge, now);
  const predictions = waterSource('predictions', curve, now);
  const data = waterSnapshot({ measured, predictions }, now);
  const t = now + 3 * minute;
  near(waterAt(data, t).feet, -0.15);
  near(waterAt(measured, t).feet, -0.25);
  assert.equal(waterAt({ ...data, feet: 9 }, t).offset, 0.14);
  assert.equal(waterAt({ ...data, feet: -3 }, t).offset, -0.18);
  const stale = { ...data, fetchedAt: now - 20 * minute };
  assert.equal(waterAt(stale, t).status, 'predicted');
  const cached = waterSnapshot({ measured, predictions }, now + 8 * minute);
  assert.equal(cached.status, 'cached');
  assert.equal(cached.fetchedAt, now);
  assert.equal(cached.stale, true);
  near(waterAt(stale, t).feet, 0.1);
  const forecast = waterSnapshot({ predictions }, t);
  assert.equal(forecast.sourceAt, now);
  assert.equal(forecast.fetchedAt, now);
  assert.equal(waterAt(forecast, t).status, 'predicted');
  assert.equal(predictedAt([[now, 1], [now + 30 * minute, 2]], t), null);
  assert.equal(waterAt({ ...stale, predictedAt: now - 181 * minute }, t).offset, 0);
  assert.deepEqual(waterAt(null, t), { feet: null, offset: 0, status: 'offline' });
  const step = approach(-0.18, 0.14, 1, 27);
  assert.ok(step > -0.18 && step < -0.16);
  near(approach(step, 0.14, 1, 27), approach(-0.18, 0.14, 2, 27));
});

test('watcher restores a build without refetching and keeps each source on its own cadence', async t => {
  await mkdir('var', { recursive: true });
  const dir = pathToFileURL(await mkdtemp('var/environment-test-') + '/');
  t.after(() => rm(dir, { force: true, recursive: true }));
  const dist = new URL('dist/', dir);
  const calls = [];
  let clock = now, failed = false;
  const read = async url => {
    calls.push(url);
    if (url.includes('observations')) return observation;
    if (url.includes('gridpoints')) return url.includes('hourly') ? hourly : grid;
    if (url.includes('predictions')) return curve;
    if (failed) return { error: { message: 'no reading' } };
    return gauge;
  };
  const publish = (file, json) => writeFile(file, JSON.stringify(json));
  const watch = () => environmentWatcher(dist, publish, { read, clock: () => clock, cache: dir });
  const tick = watch();
  await tick();
  const snapshot = async key => JSON.parse(await readFile(new URL('__' + key + '.json', dist), 'utf8'));
  assert.equal((await snapshot('weather')).source, 'observation');
  assert.equal((await snapshot('water')).feet, -0.25);
  await rm(dist, { recursive: true });
  clock += minute;
  await tick();
  assert.equal((await snapshot('weather')).rain, 0.16);
  assert.equal((await snapshot('water')).status, 'live');
  await watch()();
  assert.equal(calls.length, 5);
  clock += 4 * minute;
  await tick();
  assert.equal(calls.length, 8);
  const warning = t.mock.method(console, 'warn', () => {});
  failed = true;
  clock += minute;
  await tick();
  assert.equal(calls.length, 9);
  assert.equal(warning.mock.callCount(), 1);
  clock += 2 * minute;
  await watch()();
  const cached = await snapshot('water');
  assert.equal(cached.status, 'cached');
  assert.equal(cached.fetchedAt, now);
  assert.equal(calls.length, 9);
  assert.equal(calls.filter(url => url.includes('predictions')).length, 1);
});

test('a slow observation does not hold up the forecast or the river', async () => {
  await mkdir('var', { recursive: true });
  const dir = pathToFileURL(await mkdtemp('var/environment-test-') + '/');
  const observationReady = Promise.withResolvers();
  const waterReady = Promise.withResolvers(), forecastReady = Promise.withResolvers();
  const read = url => url.includes('observations') ? observationReady.promise :
    url.includes('hourly') ? hourly : url.includes('gridpoints') ? grid : url.includes('predictions') ? curve : gauge;
  const publish = async (_, data) => {
    if (data.status === 'forecast') forecastReady.resolve(data);
    if (data.feet === -0.25) waterReady.resolve(data);
  };
  const tick = environmentWatcher(dir, publish, { read, clock: () => now });
  const pending = tick();
  try {
    const [forecast, water] = await Promise.all([forecastReady.promise, waterReady.promise]);
    assert.equal(forecast.status, 'forecast');
    assert.equal(water.status, 'live');
  } finally {
    observationReady.resolve(observation);
    await pending;
    await rm(dir, { force: true, recursive: true });
  }
});
