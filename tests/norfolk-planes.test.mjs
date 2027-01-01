import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { airspace as city } from '../src/cities/norfolk/Aircraft.js';
import { aircraftKind, aircraftPoint, aircraftTracks, liveUntil, parseAircraft } from '../src/cities/shared/AircraftFeed.js';
import { aircraftWatcher } from '../src/cities/shared/AircraftWatcher.js';

const now = Date.UTC(2027, 0, 1, 10);
const degree = 6371000 * Math.PI / 180;
const row = { hex: 'abcdef', lat: city.latitude, lon: city.longitude, alt_baro: 1000, alt_geom: 900,
  track: 0, gs: 100, baro_rate: 600, seen_pos: 0, category: 'A3' };
const parse = data => parseAircraft(data, now, city, () => 'opaque');
const rows = (...changes) => parse({ now, ac: changes.map(c => ({ ...row, ...c })) }).aircraft;
const near = (n, target) => assert.ok(Math.abs(n - target) < 1e-6, n + ' vs ' + target);

test('both ADS-B envelopes, times, units and an explicit privacy allowlist', () => {
  const extra = { flight: 'private', squawk: 'private', r: 'private', owner: 'private', desc: 'private' };
  const [fix] = rows({ ...extra, seen_pos: 5 });
  assert.deepEqual(fix, { id: 'opaque', lat: city.latitude, lon: city.longitude, altitude: 304.8,
    heading: 0, speed: 51.4444, vertical: 3.048, positionAt: now - 5000, kind: 'airliner' });
  assert.deepEqual(parse({ now: now / 1000, aircraft: [{ ...row, seen_pos: 5 }] }).aircraft, [fix]);
  assert.deepEqual(parse({ now, ac: [] }).aircraft, []);
  for (const data of [null, {}, { now, ac: {} }, { now, error: 'busy', ac: [] },
    { now: now - 61000, ac: [] }, { now: now + 10000, ac: [] }, { now: null, ac: [] }])
    assert.throws(() => parse(data));
  const [fallback] = rows({ alt_baro: null, track: '', true_heading: -10, gs: 0, baro_rate: null, geom_rate: -600 });
  near(fallback.altitude, 274.32);
  assert.equal(fallback.heading, 350);
  assert.equal(fallback.speed, 0);
  near(fallback.vertical, -3.048);
  assert.equal(rows({ track: null })[0].speed, 0);
  assert.equal(rows({ track: 360, baro_rate: 0, geom_rate: 600 })[0].vertical, 0);
});

test('only newest airborne fixes within 40 km survive', () => {
  for (const field of ['lat', 'lon', 'seen_pos', 'alt_baro']) {
    for (const bad of [undefined, null, '', NaN, Infinity])
      assert.equal(rows({ [field]: bad, alt_geom: null }).length, 0);
  }
  for (const bad of [{ lat: 91 }, { lon: 181 }, { alt_baro: 'ground' }, { alt_baro: 0 }, { category: 'C2' },
    { seen_pos: 61 }, { seen_pos: -1 }, { seen_pos: 59, baro_rate: -2000 }, { lat: city.latitude + 40001 / degree }])
    assert.deepEqual(rows(bad), []);
  assert.equal(rows({ lat: city.latitude + 39999 / degree }).length, 1);
  assert.deepEqual(rows({ seen_pos: 10 }, { alt_baro: 'ground' }), []);
  const fixes = rows({ seen_pos: 10 }, { seen_pos: 2, track: 378 }, { seen_pos: 4 }, { hex: 'second' });
  assert.equal(fixes.length, 2);
  assert.equal(fixes[0].heading, 18);
});

test('categories and limited type hints keep rotorcraft and turboprops distinct', () => {
  for (const [kind, fields] of [
    ['military', { dbFlags: 1 }], ['military', { category: 'A6' }], ['regional', {}], ['regional', { category: 'A2' }],
    ['airliner', { category: 'A5' }], ['airliner', { t: 'A320' }], ['helicopter', { category: 'A7' }],
    ['helicopter', { t: 'H60', dbFlags: 1 }], ['helicopter', { t: 'R44', category: 'A1' }],
    ['prop', { category: 'A1' }], ['prop', { t: 'C172' }], ['prop', { t: 'P28A' }], ['prop', { category: 'A3', t: 'DH8D' }],
    [null, { category: 'C1', dbFlags: 1 }],
  ]) assert.equal(aircraftKind(fields), kind);
});

test('survey origin, altitude and all four compass bearings agree with the rotated map', () => {
  const { latitude: lat, longitude: lon } = city;
  assert.deepEqual(aircraftPoint(city, lat, lon, 320), { x: 0, y: 320, z: -0 });
  for (const [bearing, north, east] of [[0, 1, 0], [90, 0, 1], [180, -1, 0], [270, 0, -1]]) {
    const p = aircraftPoint(city, lat + north / degree, lon + east / (degree * Math.cos(lat * Math.PI / 180)), 320);
    const [x, , z] = city.toward(bearing);
    near(p.x, x); near(p.z, z);
  }
  near(city.toward(22.5)[2], -1);
  near(city.toward(112.5)[0], 1);
});

const snapshot = (at, aircraft, source = city.primary.name) => ({ fetchedAt: at, status: 'live', sourceAt: at, source, aircraft });
test('prediction, shortest-angle blending, removals, ground and independent expiry', () => {
  const { accept, sample } = aircraftTracks(city);
  const [first] = rows({ seen_pos: 5, track: 22.5 });
  accept(snapshot(now, [first]), now);
  const at = ms => sample(now + ms).get(first.id);
  near(at(0).z, -5 * first.speed);
  near(at(1000).y, first.altitude + 6 * first.vertical);
  const initial = at(2000).z;
  accept(snapshot(now + 2000, [{ ...first, heading: 359, positionAt: now + 2000 }]), now + 2000);
  near(at(2000).z, initial);
  near(at(6000).heading, 359);
  accept(snapshot(now + 6000, [{ ...first, heading: 1, positionAt: now + 6000 }]), now + 6000);
  near(at(8000).heading, 0);
  near(at(10000).heading, 1);
  accept(snapshot(now + 11000, []), now + 11000);
  assert.equal(at(11000), undefined);
  for (const fields of [{ altitude: 10, vertical: -3 }, { speed: 11000 }]) {
    accept(snapshot(now, [{ ...first, ...fields, positionAt: now }]), now);
    assert.ok(at(0));
    assert.equal(at(4000), undefined);
    accept(null, now);
  }
  for (const s of [city.primary, city.fallback]) {
    const data = snapshot(now, [first], s.name);
    accept(data, now);
    const age = s.ttl * 1000;
    assert.ok(at(age - 5001));
    assert.equal(at(age - 5000), undefined);
    assert.equal(liveUntil(data, city, now + age), 0);
    accept(null, now);
  }
});

async function fixture(t) {
  const root = await mkdtemp(join(tmpdir(), 'planes-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const cache = pathToFileURL(root + '/'), dist = new URL('dist/', cache);
  const journal = new URL('planes.json', cache), file = new URL('__planes.json', dist);
  const read = async url => JSON.parse(await readFile(url, 'utf8'));
  const publish = (url, value) => writeFile(url, JSON.stringify(value));
  const calls = [], responses = [];
  let time = now;
  const request = async (url, options) => {
    const primary = url === city.primary.url;
    calls.push(primary ? 'primary' : 'fallback');
    if (!primary) assert.ok((await read(journal)).fallback.used > 0);
    assert.match(options.headers['User-Agent'], /Norfolk/);
    assert.equal(options.headers.Accept, 'application/json');
    const reply = responses.shift();
    if (reply instanceof Error) throw reply;
    return reply ?? Response.json({ now: time, ac: [row] });
  };
  const start = () => aircraftWatcher(city, dist, publish, { cache, clock: () => time, request });
  return { start, calls, responses, advance: ms => time += ms, data: () => read(file), state: () => read(journal),
    seed: state => publish(journal, state), build: () => rm(dist, { recursive: true, force: true }) };
}

test('single flight, private cache, restart and build recovery without renewing timestamps', async t => {
  const f = await fixture(t), tick = f.start();
  await Promise.all([tick(), tick(), tick()]);
  const live = await f.data();
  assert.equal(live.status, 'live');
  assert.equal(live.aircraft.length, 1);
  assert.notEqual(live.aircraft[0].id, row.hex);
  assert.ok(!JSON.stringify(await f.state()).includes('"abcdef"'));
  await f.build();
  f.advance(44000);
  await f.start()();
  assert.deepEqual(await f.data(), live);
  assert.deepEqual(f.calls, ['primary']);
  f.advance(1000);
  await tick();
  assert.equal((await f.data()).aircraft[0].id, live.aircraft[0].id);
  f.responses.push(Response.json({ now: now + 90000, ac: [] }));
  f.advance(45000);
  await tick();
  assert.deepEqual((await f.data()).aircraft, []);
  assert.equal((await f.data()).status, 'live');
});

test('fallback stays fresh across primary failures and yields on recovery', async t => {
  const f = await fixture(t);
  f.responses.push(new Response('{'), undefined, new Error('offline'));
  await f.start()();
  const backup = await f.data();
  assert.equal(backup.source, city.fallback.name);
  f.advance(45000);
  await f.start()();
  assert.deepEqual(await f.data(), backup);
  f.advance(89000);
  await f.start()();
  assert.deepEqual(f.calls, ['primary', 'fallback', 'primary']);
  f.advance(1000);
  await f.start()();
  assert.equal((await f.data()).source, city.primary.name);
});

test('Retry-After seconds and dates, daily budget and cooldowns survive a restart', async t => {
  const f = await fixture(t);
  f.responses.push(new Response('', { status: 429, headers: { 'Retry-After': '600' } }),
    new Response('', { status: 503, headers: { 'Retry-After': new Date(now + 480000).toUTCString() } }));
  await f.start()();
  assert.equal((await f.data()).status, 'offline');
  const state = await f.state();
  assert.equal(state.fallback.used, 1);
  assert.equal(state.fallback.next, now + 480000);
  assert.equal(state.primary.next, now + 600000);
  state.fallback.used = 399;
  await f.seed(state);
  f.advance(480000);
  f.responses.push(new Error('unavailable'), new Response('', { status: 403 }));
  await f.start()();
  assert.equal((await f.state()).fallback.used, 400);
  f.advance(120000);
  await f.start()();
  f.advance(900000);
  await f.start()();
  assert.deepEqual(f.calls, ['primary', 'fallback', 'fallback', 'primary']);
  f.advance(86400000);
  f.responses.push(new Response('', { status: 401 }));
  await f.start()();
  assert.equal((await f.state()).fallback.used, 1);
});

test('reserve the last shared quota and never revive an expired fallback after a build', async t => {
  const f = await fixture(t);
  f.responses.push(new Response('', { status: 403 }), Response.json({ now, aircraft: [row] },
    { headers: { 'x-ratelimit-remaining': '4', 'x-ratelimit-limit': '500', 'x-ratelimit-reset': String(now / 1000 + 3600) } }));
  await f.start()();
  await f.build();
  f.advance(301000);
  await f.start()();
  assert.equal((await f.data()).status, 'offline');
  assert.deepEqual(f.calls, ['primary', 'fallback']);
});
