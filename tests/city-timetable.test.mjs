import assert from 'node:assert/strict';
import test from 'node:test';
import { gzipSync } from 'node:zlib';
import { cityTimetables, tripWindows, unpackTimetable } from '../src/cities/shared/Timetable.js';
import schedule from '../src/cities/norfolk/bus-schedule.json' with { type: 'json' };

const size = text => gzipSync(text).length;
const file = 'schedule.json?city-timetable';
const plugin = cityTimetables(size);

test('only opted-in production timetables with smaller, lossless columns are packed', () => {
  assert.equal(plugin.apply, 'build');
  const source = JSON.stringify(schedule);
  assert.equal(plugin.transform(source, 'schedule.json'), undefined);
  assert.equal(plugin.transform(source, 'schedule.json?raw'), undefined);
  assert.equal(cityTimetables(() => 1).transform(source, file), undefined);
  assert.equal(unpackTimetable(schedule), schedule);
  for (const row of [[0, 0, 60], [0, 0, 1.5, 2], [0, 0, 60, 2 ** 53]]) {
    const trips = { ...schedule.trips, extra: row };
    assert.equal(plugin.transform(JSON.stringify({ trips }), file), undefined);
  }
});

test('trip columns retain opaque IDs, overnight times, dwell and out-of-order starts', () => {
  const trips = {};
  for (let i = 0; i < 100; i++) {
    const start = i % 2 ? 90000 : 100;
    trips[i] = [0, i % 3, start, start + 7, start + 47, start + 47];
  }
  for (const id of ['001', '5000000000', 'late', '4999999999', '9007199254740993']) {
    trips[id] = [1, 0, 90, 97, 137, 137];
  }
  const packed = JSON.parse(plugin.transform(JSON.stringify({ trips }), file));
  assert.equal(packed.trips.at(-1).length, 1, 'one shared timing profile');
  const decoded = unpackTimetable(packed);
  assert.deepEqual(Object.entries(decoded.trips), Object.entries(trips));
  assert.notEqual(decoded.trips[1], decoded.trips[7]);
});

test('whole-minute columns preserve overnight and negative start steps, falling back for a single second', () => {
  const trips = {};
  for (let i = 0; i < 100; i++) {
    const start = i % 2 ? 60 : 90000;
    trips[i] = [0, 0, start, start, start + 60, start + 120];
  }
  for (const unit of [60, 1]) {
    if (unit === 1) trips[0][3]++;
    const packed = JSON.parse(plugin.transform(JSON.stringify({ trips }), file));
    assert.equal(packed.trips[6] ?? 1, unit);
    assert.deepEqual(unpackTimetable(packed).trips, trips);
  }
});

test('trip windows pad both ends, union service days and preserve feed order for live exceptions', () => {
  const trips = {
    delayed: [0, 0, 3600, 3700],
    today: [0, 0, 301, 590],
    other: [0, 0, 1500, 1600],
    overnight: [0, 0, 86700, 86800],
    tracked: [0, 0, 7200, 7300],
  };
  const select = tripWindows(trips, 12);
  const days = [{ seconds: 299 }, { seconds: 86699 }];
  const fixes = new Map([['tracked', {}], ['today', {}], ['unknown', {}]]);
  assert.deepEqual(select(days, fixes, { delayed: {}, tracked: {}, missing: {} }).map(([id]) => id),
    ['delayed', 'today', 'overnight', 'tracked']);
  assert.deepEqual(select([{ seconds: 600 }], new Map()), [['today', trips.today]]);
  assert.deepEqual(select([{ seconds: 900 }], new Map()), []);
  assert.deepEqual(select(days, new Map()).map(([id]) => id), ['today', 'overnight']);
});

test('long trips remain candidates without indexing every intervening bucket', () => {
  const trips = { long: [0, 0, 0, 172800], short: [0, 0, 10, 20] };
  const select = tripWindows(trips, 12);
  assert.deepEqual(select([{ seconds: 90000 }], new Map()), [['long', trips.long]]);
});

test('routes share exact positions while retaining separate distances across clipped parts and loops', () => {
  const shapes = {};
  for (let i = 0; i < 100; i++) {
    const start = i * 100;
    shapes['route-' + i] = [
      [[1.25, -7, start], [4, 2, start + 11.3], [1.25, -7, start + 22.6]],
      [[4, 2, start + 300], [1.25, -7, start + 311.3]],
    ];
  }
  const source = { shapes, trips: { run: [0, 0, 10, 10] } };
  const packed = JSON.parse(plugin.transform(JSON.stringify(source), file));
  const [points, routes] = packed.shapes;
  assert.deepEqual(points, [[1.25, -7], [4, 2]]);
  assert.deepEqual(routes[1][1], [[[0, 1, 0], [1000, 113, 113]], [[1, 0], [4000, 113]]]);
  const decoded = unpackTimetable(packed);
  assert.deepEqual(decoded, source);
  assert.notEqual(decoded.shapes['route-0'][0][0], decoded.shapes['route-1'][0][0]);
});

test('packed coordinates reset relative references across clips, reversals and repeated stops', () => {
  const outbound = Array.from({ length: 64 }, (_, i) => [i / 10, -(i + 1) / 10, i + 1]);
  const inbound = outbound.slice().reverse().map(([x, z], i) => [x, z, 100 + i]);
  const shapes = {
    loop: [outbound, [], inbound],
    other: [[outbound[9], outbound[9], outbound[1], outbound[63]]],
  };
  const data = { shapes, trips: { run: [0, 0, 60, 60] } };
  const source = JSON.stringify(data);
  const packed = JSON.parse(plugin.transform(source, file));
  const [points, routes] = packed.shapes;
  assert.equal(typeof points, 'string');
  assert.deepEqual(routes[0][1][2][0].slice(0, 3), [63, -1, -1]);
  assert.deepEqual(routes[1][1][0][0], [9, 0, -8, 62]);
  const decoded = unpackTimetable(packed);
  assert.deepEqual(decoded, data);
  assert.notEqual(decoded.shapes.other[0][0], decoded.shapes.other[0][1]);

  // The existing point table wins a tie, even for exact decimetre paths.
  const tie = cityTimetables(text => Array.isArray(JSON.parse(text).shapes) ? 1 : 2);
  const absolute = JSON.parse(tie.transform(source, file));
  assert.ok(Array.isArray(absolute.shapes[0]));
  assert.deepEqual(unpackTimetable(absolute), data);
});

test('unsupported or larger shape columns leave route data intact while trips still pack', () => {
  const trips = Object.fromEntries(Array.from({ length: 100 }, (_, i) => [i, [0, 0, i, i + 2]]));
  // A tiny valid line would grow. For the unsupported points, include
  // otherwise compressible routes so the fallback really tests precision.
  const tiny = { route: [[[1, 2, 3]]] };
  const unsupported = [[1, 2, 3.45], [1, 2, 2 ** 53], [1, 2], [1, 2, 3, 4]];
  for (const shapes of [tiny, ...unsupported.map(point => ({ ...schedule.shapes, extra: [[point]] }))]) {
    const packed = JSON.parse(plugin.transform(JSON.stringify({ trips, shapes }), file));
    assert.ok(Array.isArray(packed.trips));
    assert.deepEqual(packed.shapes, shapes);
    assert.deepEqual(unpackTimetable(packed), { trips, shapes });
  }
});

test('the bundled Norfolk timetable round-trips every field and trip in feed order', () => {
  const source = JSON.stringify(schedule);
  const packed = plugin.transform(source, file);
  assert.ok(size(packed) < size(source) / 2);
  const columns = JSON.parse(packed);
  assert.ok(size(JSON.stringify(columns.shapes)) < size(JSON.stringify(schedule.shapes)) / 2);
  const decoded = unpackTimetable(columns);
  assert.deepEqual(decoded, schedule);
  assert.deepEqual(Object.keys(decoded.trips), Object.keys(schedule.trips));
});
