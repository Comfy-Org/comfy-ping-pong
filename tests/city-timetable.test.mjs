import assert from 'node:assert/strict';
import test from 'node:test';
import { gzipSync } from 'node:zlib';
import { cityTimetables, unpackTimetable } from '../src/cities/shared/Timetable.js';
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

test('the bundled Norfolk timetable round-trips every field and trip in feed order', () => {
  const source = JSON.stringify(schedule);
  const packed = plugin.transform(source, file);
  assert.ok(size(packed) < size(source) / 2);
  const decoded = unpackTimetable(JSON.parse(packed));
  assert.deepEqual(decoded, schedule);
  assert.deepEqual(Object.keys(decoded.trips), Object.keys(schedule.trips));
});
