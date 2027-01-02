import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, readFile, rm } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { dataFlow, flowReading } from '../src/cities/shared/DataFlow.js';
import { flowWriter } from '../scripts/shared/dataFlow.mjs';
import { norfolkFlow as config } from '../src/cities/norfolk/DataFlow.js';
import { aircraftWatcher } from '../src/cities/shared/AircraftWatcher.js';
import { airspace } from '../src/cities/norfolk/Aircraft.js';
import { download, positions, publish, refreshSchedules } from '../scripts/norfolk-tide.mjs';
import { busSnapshot } from '../scripts/norfolk-buses.mjs';
import { environmentWatcher } from '../scripts/norfolk-environment.mjs';
import { newSidebar, sourceLine } from '../src/stream/LiveSources.js';

const start = Date.parse('2027-01-01T17:00:00Z');
async function fixture(t) {
  await mkdir('var', { recursive: true });
  const cache = pathToFileURL(await mkdtemp('var/data-flow-') + '/');
  t.after(() => rm(cache, { force: true, recursive: true }));
  const dist = new URL('dist/', cache);
  return { cache, dist, file: new URL('__dataflow.json', dist), journal: new URL('daily.json', cache), publish };
}
const read = async file => JSON.parse(await readFile(file, 'utf8'));

test('totals include errors and empty responses, never schedules as active or cached state as new', () => {
  let now = start;
  const c = dataFlow(config, () => now);
  c.record('transit', { records: 12, bytes: 183 });
  c.record('weather', { records: 4, bytes: 78 });
  c.record('schedules', { bytes: 1200 });
  now += 40000;
  c.record('transit', { records: 8, bytes: 92, ok: false });
  c.record('transit', { ok: false });
  c.record('water', { records: 0, bytes: 11 });
  const a = c.snapshot();
  assert.deepEqual(a.totals.sinceStart, { records: 16, bytes: 1564, requests: 6, failures: 2 });
  assert.deepEqual(a.totals.today, a.totals.sinceStart);
  assert.equal(a.totals.active, 3);
  assert.equal(a.feeds.schedules.active, false);
  assert.equal(a.feeds.transit.succeededAt, start);
  assert.equal(a.feeds.transit.attemptedAt, now);
  assert.deepEqual(a.feeds.transit.today, { records: 12, bytes: 275, requests: 3, failures: 2 });
  assert.deepEqual(a.feeds.water.latest, { records: 0, bytes: 11 });
  assert.deepEqual(c.snapshot(), a);
  now += 6 * 60000;
  assert.equal(c.snapshot().totals.active, 2);
  assert.ok(c.snapshot().feeds.transit.stale);
});

test('calendar resets at local midnight without arrivals on both 23 and 25 hour days', () => {
  for (const [zone, midnight, hours] of [
    ['America/New_York', '2027-03-14T00:00:00-05:00', 23],
    ['America/New_York', '2027-11-07T00:00:00-04:00', 25],
    ['America/Los_Angeles', '2027-03-14T00:00:00-08:00', 23],
    ['America/Los_Angeles', '2027-11-07T00:00:00-07:00', 25],
  ]) {
    let now = Date.parse(midnight);
    const c = dataFlow({ ...config, timeZone: zone }, () => now);
    c.record('water', { records: 8, bytes: 34 });
    now += hours * 3600000 - 1;
    assert.equal(c.snapshot().totals.today.records, 8);
    const saved = c.snapshot();
    now++;
    c.restore(saved);
    assert.equal(c.snapshot().totals.today.bytes, 0);
    assert.equal(c.snapshot().feeds.water.today.records, 0);
    assert.equal(c.snapshot().totals.sinceStart.records, 8);
  }
});

test('atomic, coalesced publication restores dist and resumes today with a new session', async t => {
  const f = await fixture(t);
  let now = start, writes = 0, inFlight = 0;
  const options = { ...f, clock: () => now, publish: async (file, value) => {
    assert.equal(++inFlight, 1);
    if (file === f.file) writes++;
    await publish(file, value);
    inFlight--;
  } };
  const a = flowWriter(config, options);
  a.record('weather', { bytes: 28, records: 2 });
  const pending = a.tick();
  await Promise.all([a.tick(), pending, a.tick()]);
  assert.equal(writes, 1);
  await rm(f.dist, { recursive: true });
  now += 12000;
  await a.tick();
  assert.equal(writes, 2);
  assert.equal((await read(f.file)).totals.today.requests, 1);
  const b = flowWriter(config, options);
  b.record('water', { bytes: 57, records: 12 });
  await b.tick();
  const saved = await read(f.file);
  assert.equal(saved.totals.today.records, 14);
  assert.equal(saved.totals.sinceStart.records, 12);
  assert.equal(saved.feeds.weather.active, false);
  now += 86400000;
  await b.tick();
  assert.equal((await read(f.journal)).totals.today.records, 0);
  assert.equal((await read(f.file)).totals.sinceStart.bytes, 57);
});

test('GTFS counts each payload once before either consumer, including unselected entities', async () => {
  const flow = dataFlow(config);
  const payload = Uint8Array.from([18, 3, 10, 1, 65, 18, 2, 16, 1]);
  let reads = 0;
  const get = () => { reads++; return new Response(payload, { headers: { 'content-length': '5' } }); };
  const fixes = await download('gtfs-rt/VehiclePositions.pb', flow, get);
  positions(fixes, { route: 'rail', trips: {} });
  busSnapshot({}, fixes);
  assert.equal(reads, 1);
  assert.deepEqual(flow.snapshot().feeds.transit.latest, { bytes: 9, records: 2 });
  await download('gtfs-rt/TripUpdates.pb', flow, get);
  await download('gtfs-rt/Alerts.pb', flow, () => new Response(null, { status: 204 }));
  await download('gtfs-rt/Alerts.pb', flow, () => new Response(Uint8Array.from([18, 8])));
  await assert.rejects(download('gtfs-rt/Alerts.pb', flow, () => Promise.reject(Error('offline'))));
  assert.deepEqual(flow.snapshot().totals.today, { bytes: 20, records: 4, requests: 5, failures: 2 });
});

test('weather and water count actual UTF-8 bodies once, even with errors and injected reads', async t => {
  const f = await fixture(t);
  const clock = () => start, flow = dataFlow(config, clock);
  const observation = JSON.stringify({ properties: { timestamp: new Date(start).toISOString(), textDescription: 'Clear ☀' } });
  const grid = JSON.stringify({ properties: { updateTime: new Date(start).toISOString(), skyCover: { values: [
    { validTime: new Date(start).toISOString() + '/PT1H', value: 45 },
  ] } } });
  const raw = [observation, grid, '{', '{"data":[]}', '{"predictions":[{"t":"2027-01-01 11:54","v":"1"},{"t":"2027-01-01 12:06","v":"2"}]}'];
  const calls = [];
  t.mock.method(console, 'warn', () => {});
  const read = url => {
    calls.push(url);
    const i = ['observations','gridpoints','hourly','water_level','predictions'].findLastIndex(s => url.includes(s));
    return new Response(raw[i]);
  };
  const tick = () => environmentWatcher(f.dist, publish, { clock, cache: f.cache, flow, read });
  await tick()();
  const a = flow.snapshot();
  assert.deepEqual(a.totals.today, { records: 4, requests: 5, failures: 1, bytes: Buffer.byteLength(raw.join('')) });
  await rm(f.dist, { recursive: true });
  await tick()();
  assert.equal(calls.length, 5);
  assert.deepEqual(flow.snapshot(), a);
});

test('air counts received rows before filtering, switches credit and never publishes payload details', async t => {
  const f = await fixture(t);
  const clock = () => start, flow = dataFlow(config, clock);
  const body = JSON.stringify({ now: start, ac: [{ hex: 'secret-id', alt_baro: 'ground' }] });
  const request = async url => new Response(url === airspace.primary.url ? '{' : body);
  t.mock.method(console, 'warn', () => {});
  const tick = aircraftWatcher(airspace, f.dist, publish, { cache: f.cache, clock, flow, request });
  await tick();
  await tick();
  const a = flow.snapshot();
  assert.deepEqual(a.totals.today, { records: 1, bytes: body.length + 1, requests: 2, failures: 1 });
  assert.equal(a.feeds.air.freshUntil, start + 300000);
  assert.doesNotMatch(JSON.stringify(a), /secret-id|http|hex|alt_baro/);
  assert.deepEqual(a.attribution, ['adsb.lol (ODbL)']);
});

test('first read, empty polls, stale snapshots, midnight and restarts never replay pulses', () => {
  let now = start;
  const c = dataFlow(config, () => now);
  c.record('air', { records: 6 });
  const read = previous => flowReading(config, c.snapshot(), previous, now);
  const first = read();
  assert.equal(first.lanes.air.delta, 0);
  assert.equal(sourceLine(first.credits), 'Live sources: adsb.fi (opendata.adsb.fi)');
  c.record('air', { bytes: 5 });
  const next = read(first);
  assert.equal(next.lanes.air.delta, 0);
  c.record('air', { records: 7 });
  assert.equal(read(next).lanes.air.delta, 7);
  const old = flowReading(config, c.snapshot(), first, now + 31000);
  assert.equal(old.active, 0);
  assert.equal(sourceLine(old.credits), '');
  assert.equal(read(old).lanes.air.delta, 0);
  now += 86400000;
  c.record('air', { records: 9 });
  assert.equal(read(first).lanes.air.delta, 0);
  const restarted = dataFlow(config, () => now);
  restarted.record('air', { records: 81 });
  assert.equal(flowReading(config, restarted.snapshot(), read(), now).lanes.air.delta, 0);
  assert.equal(flowReading(config, {}, first, now), null);
});

test('an ongoing walk keeps the previous panel even with smooth swaps enabled', () => {
  const saved = new Map([['stream-smooth-sidebar:norfolk', 'new'], ['stream-walk:norfolk', '{}']]);
  const page = { location: { port: '5182' }, localStorage: {
    getItem: key => saved.get(key) ?? null, setItem: (key, value) => saved.set(key, value),
  } };
  const key = 'stream-data-flow:norfolk';
  assert.equal(newSidebar(page, key), false);
  saved.delete('stream-walk:norfolk');
  assert.equal(newSidebar(page, key), false);
  saved.clear();
  assert.ok(newSidebar(page, key));
});

test('a static archive supplies both schedule parsers but contributes bytes just once', async t => {
  const f = await fixture(t), flow = dataFlow(config);
  let downloads = 0, parses = 0;
  const request = async () => { downloads++; return new Response('archive'); };
  const tables = ['rail', 'bus'].map(k => [{ next: 0 }, new URL(k + '.json', f.cache),
    bytes => { parses++; return { size: bytes.byteLength }; }]);
  await refreshSchedules(tables, { start, flow, request });
  assert.equal(downloads, 1);
  assert.equal(parses, 2);
  const snapshot = flow.snapshot();
  assert.deepEqual(snapshot.feeds.schedules.today, { records: 0, bytes: 7, requests: 1, failures: 0 });
  assert.equal(snapshot.totals.active, 0);
});

test('broken instrumentation cannot reject a transit response or leak an error URL', async t => {
  const warning = t.mock.method(console, 'warn', () => {});
  const flow = { record() { throw Error('sensitive'); } };
  const bytes = await download('gtfs-rt/Alerts.pb', flow, () => new Response(Uint8Array.of(18, 0)));
  assert.equal(bytes.length, 2);
  assert.equal(warning.mock.callCount(), 1);
  assert.doesNotMatch(String(warning.mock.calls[0].arguments), /sensitive/);
});
