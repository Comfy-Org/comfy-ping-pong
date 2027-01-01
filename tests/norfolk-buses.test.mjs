import test from 'node:test';
import assert from 'node:assert/strict';
import { Group, PerspectiveCamera } from 'three';
import { zipSync, strToU8 } from 'three/addons/libs/fflate.module.js';
import { busSnapshot, busTimetable } from '../scripts/norfolk-buses.mjs';
import { busService } from '../src/cities/norfolk/BusService.js';
import { busInside, busRoute, projectBus } from '../src/cities/norfolk/BusRoute.js';
import { drive, makeStreetTraffic } from '../src/cities/norfolk/HrtBuses.js';
import { BEARING, edgeFrame } from '../src/cities/norfolk/frame.js';
import { building } from '../src/cities/norfolk/plan.js';
import schedule from '../src/cities/norfolk/bus-schedule.json' with { type: 'json' };

const noon = Date.parse('2027-01-04T17:00:00Z') / 1000; // Monday in Virginia
function geo(x, z) {
  const degree = Math.PI * 6371000 / 180;
  return { lat: 36.8529 - (x * Math.sin(BEARING) + z * Math.cos(BEARING)) / degree,
    lon: -76.2869 + (x * Math.cos(BEARING) - z * Math.sin(BEARING)) / (degree * Math.cos(36.8529 * Math.PI / 180)) };
}
function fixture() {
  const stops = [52, -46, -190].map((z, i) => {
    const { lat, lon } = geo(-103, z);
    return [i + 1, lat, lon].join(',');
  });
  const tables = {
    routes: 'route_id,route_type\nB,3\nT,0\nF,4\nR,3',
    trips: 'trip_id,route_id,service_id,direction_id,shape_id\na,B,w,1,s\nb,T,w,1,s\nc,F,w,1,s\nd,R,w,1,remote',
    shapes: 'shape_id,shape_pt_sequence,shape_pt_lat,shape_pt_lon\n' + stops.map(p => 's,' + p).join('\n') +
      '\nremote,1,37,-77\nremote,2,37.01,-77',
    stops: 'stop_id,stop_lat,stop_lon\n' + stops.join('\n'),
    stop_times: 'trip_id,stop_sequence,stop_id,arrival_time,departure_time\n' + ['a', 'b', 'c', 'd'].flatMap(id =>
      ['1,1,12:00:00,12:00:00', '2,2,12:01:00,12:01:20', '3,3,12:02:00,12:02:00'].map(r => id + ',' + r)).join('\n'),
    calendar: 'service_id,sunday,monday,tuesday,wednesday,thursday,friday,saturday,start_date,end_date\nw,0,1,0,0,0,0,0,20261001,20270501',
    calendar_dates: 'service_id,date,exception_type\nw,20270111,2\nw,20270112,1',
  };
  return busTimetable(zipSync(Object.fromEntries(Object.entries(tables).map(([name, value]) => [name + '.txt', strToU8(value)]))));
}

// Small wire fixtures, including a sign-extended ten-byte int32.
function uint(n) {
  let v = BigInt.asUintN(64, BigInt(n));
  const a = [];
  while (v > 127n) { a.push(128 + Number(v & 127n)); v >>= 7n; }
  return [...a, Number(v)];
}
const int = (k, n) => [...uint(k * 8), ...uint(n)];
const bytes = (k, ...args) => {
  const a = args.flat();
  return [...uint(k * 8 + 2), ...uint(a.length), ...a];
};
const str = (k, s) => bytes(k, [...Buffer.from(s)]);
function float(k, n) {
  const b = Buffer.alloc(4);
  b.writeFloatLE(n);
  return [k * 8 + 5, ...b];
}
const header = bytes(1, int(3, noon));
const packet = (...records) => Uint8Array.from([header, ...records.map(r => bytes(2, r))].flat());
const desc = (id = 'a', status = 0) => bytes(1, str(1, id), str(3, '20270104'), int(4, status));
function position(id, { lat, lon }, time = noon) {
  return bytes(4, desc(id), bytes(2, float(1, lat), float(2, lon), float(3, 22)), int(3, 2),
    int(4, 1), int(5, time), bytes(8, str(1, 'private')));
}
const fix = position('a', geo(-100, -46));
const change = (...fields) => packet(bytes(3, desc(), ...fields));

test('HRT joins bus routes, shapes, timing points and fixes, excluding remote, rail, ferry and private fields', () => {
  const data = fixture();
  assert.deepEqual(Object.keys(data.trips), ['a']);
  assert.deepEqual(Object.keys(data.shapes), ['s']);
  const live = busSnapshot(data, packet(fix, position('b', geo(-100, -46)), position('c', geo(-100, -46)),
    position('a', geo(-99, 0), noon - 10), position('a', geo(700, 50), noon + 3)), null, null, noon);
  assert.equal(live.vehicles.length, 1);
  const [v] = live.vehicles;
  assert.deepEqual([v.key, v.route, v.dir, v.stop, v.time, v.status, v.bearing], ['a', 'B', 1, '2', noon, 1, 22]);
  assert(!JSON.stringify(live).includes('private'));
});

test('negative, zero and predicted delays adjust fallback even without a vehicle', () => {
  const data = fixture();
  const at = seconds => busService(data).sample(noon + seconds)[0].s;
  for (const [fields, delay] of [
    [int(5, -17), -17], [int(5, 0), 0], [bytes(2, int(1, 2), bytes(2, int(1, -8))), -8],
    [bytes(2, int(1, 2), bytes(2, int(2, noon + 94))), 34],
    [bytes(2, str(4, '2'), bytes(3, int(2, noon + 79))), -1],
  ]) {
    const live = busSnapshot(data, packet(), change(fields), null, noon);
    assert.equal(live.trips.a.delay, delay);
    const service = busService(data);
    service.receive(live);
    assert.equal(service.sample(noon + 39 + delay)[0].s, at(39));
  }
});

test('cancellations and active no-service selectors suppress trips or skip only the specified stop', () => {
  const data = fixture();
  function sample(updates, alerts) {
    const service = busService(data);
    const live = busSnapshot(data, packet(), updates, alerts, noon);
    assert(!JSON.stringify(live).includes('hidden'));
    service.receive(live);
    return service.sample(noon + 60);
  }
  assert.deepEqual(sample(packet(bytes(3, desc('a', 3)))), []);
  assert(sample(change(bytes(2, int(1, 2), int(5, 1))))[0].skipped.has(2));
  const alert = (end, ...selectors) => packet(bytes(5, bytes(1, int(2, end)), bytes(5, ...selectors),
    int(6, 1), str(10, 'hidden')));
  assert.deepEqual(sample(null, alert(noon + 180, str(2, 'B'))), []);
  assert.equal(sample(null, alert(noon - 2, str(2, 'B'))).length, 1);
  assert(sample(null, alert(noon + 180, str(5, '2')))[0].skipped.has(2));
});

test('empty, stale and absent feeds use New York service days, exceptions and after-midnight departures', () => {
  const data = fixture(), service = busService(data);
  assert.equal(service.sample(noon)[0].source, 'schedule');
  assert.equal(service.sample(noon + 7 * 86400).length, 0);
  assert.equal(service.sample(noon + 8 * 86400).length, 1);
  assert.equal(service.sample(noon + 300).length, 0);
  assert.equal(service.sample(noon + 180 * 86400).length, 0);
  service.receive({ time: noon, vehicles: [] });
  assert.equal(service.sample(noon + 65)[0].s, service.sample(noon + 78)[0].s);
  service.receive(busSnapshot(data, packet(fix), null, null, noon));
  const live = service.sample(noon + 10);
  assert.equal(live.length, 1);
  assert.equal(live[0].source, 'live');
  assert.equal(live[0].s, live[0].part.calls[1].s);
  assert.equal(service.sample(noon + 76)[0].source, 'schedule');
  data.trips.a = data.trips.a.map((n, i) => i < 2 ? n : n + 13 * 3600);
  assert.equal(busService(data).sample(noon + 13 * 3600 + 30)[0].source, 'schedule');
  assert.deepEqual(busService(data).sample(noon + 13 * 3600 + 300), []);
});

test('a delay can cross several service windows and a replacement rebuilds the index', () => {
  const data = fixture(), service = busService(data);
  const [initial] = service.sample(noon + 39);
  const now = noon + 3600 + 39;
  assert.deepEqual(service.sample(now), []);
  service.receive({ time: now, vehicles: [], trips: { a: { time: now, delay: 3600 } } });
  assert.equal(service.sample(now)[0].s, initial.s);
  const later = data.trips.a.map((n, i) => i < 2 ? n : n + 7200);
  const replacement = { ...data, version: 'later', trips: { b: later } };
  service.receive({ time: now + 1, version: replacement.version, vehicles: [] }, replacement);
  assert.deepEqual(service.sample(noon + 39), []);
  const [next] = service.sample(noon + 7200 + 39);
  assert.equal(next.id, 'b');
  assert.equal(next.s, initial.s);
});

test('GPS, timetable and stopped fixes share a driver that brakes, dwells and ignores reverse jitter', () => {
  const data = fixture(), service = busService(data);
  const start = service.sample(noon + 20)[0];
  const car = { ...start, speed: 3, served: -Infinity, setBraking() {} };
  const stop = car.part.calls[1].s;
  let stopped = 0;
  for (let i = 0; i < 400; i++) {
    const before = car.s;
    drive(car, { ...start, s: stop + 80 }, 0.1, noon + i / 10, i < 10 ? 0 : Infinity);
    assert(car.s >= before && car.s - before <= 1.401);
    if (i < 10) assert.equal(car.s, start.s);
    if (Math.abs(car.s - stop) < 0.05) stopped++;
  }
  assert(stopped >= 80 && car.s > stop + 50);
  const before = car.s;
  drive(car, start, 0.1, noon + 42, Infinity);
  assert.equal(car.s, before);
});

test('published routes use bounded open lanes, physical berths and right-hand approaches', () => {
  const island = building(624555760).ring;
  const parked = [3, 21].flatMap(i => {
    const f = edgeFrame(island[i], island[i + 1]);
    return Array.from({ length: 13 }, (_, j) => f.point(f.length / 2 + j - 6, 3.36));
  });
  for (const pattern of schedule.patterns) {
    const parts = busRoute(schedule, pattern);
    assert(parts.length);
    for (const { lane } of parts) {
      assert(!lane.closed);
      for (let s = 0; s < lane.length; s += 1.5) {
        const { x, z } = lane.at(s, {});
        assert(busInside(x, z));
        if (x > 280 && z > 75 && z < 155) {
          for (const [a, b] of parked) assert(Math.hypot(a - x, b - z) > 2.8);
        }
      }
    }
    if (pattern.calls.some(c => c[0] === '0454')) {
      const hit = projectBus(parts, { ...geo(...schedule.stops['0454']), stop: '0454', status: 1 });
      assert.equal(hit.s, hit.part.calls.find(c => c.id === '0454').s);
    }
  }
  const north = busRoute(fixture(), fixture().patterns[0]);
  const hit = projectBus(north, { ...geo(-103, 0), bearing: 22 });
  assert(hit.part.lane.at(hit.s, {}).x > -103);
});

test('unreachable watcher keeps the shared bus model, yields to pedestrians and respects traffic visibility', async t => {
  let time = (noon + 15) * 1000;
  t.mock.method(Date, 'now', () => time);
  const poll = t.mock.method(globalThis, 'fetch', async () => { throw Error('offline'); });
  const camera = new PerspectiveCamera(), group = new Group();
  const traffic = makeStreetTraffic(group, [], { camera, buses: busService(fixture()) });
  traffic.update(0.1);
  assert(traffic.buses.size > 0);
  const bus = [...traffic.buses.values()][0];
  assert.equal(bus.kind, 'bus');
  assert.equal(bus.obj.isLOD, true);
  assert.equal(bus.driver, null);
  const start = bus.s;
  const person = bus.part.lane.at(start + 7, {});
  for (let i = 0; i < 50; i++) {
    time += 100;
    traffic.update(0.1, { pedestrians: [person] });
  }
  assert.equal(poll.mock.callCount(), 1);
  assert.equal(bus.s, start);
  for (let i = 0; i < 40; i++) {
    time += 100;
    traffic.update(0.1);
  }
  assert(bus.s > start + 5);
  traffic.setEnabled(false);
  assert(!bus.obj.visible);
  traffic.dispose();
  assert.equal(group.children.length, 0);
});

test('live recovery reuses the scheduled vehicle and follows the delayed approach without skipping or reversing', () => {
  const data = fixture(), service = busService(data);
  const now = noon + 20;
  const moving = { trip: 'a', time: now, bearing: 22, speed: 10, status: 2, ...geo(-100, 20) };
  const report = { time: now, vehicles: [moving, moving], trips: { a: { time: now, delay: 30 } } };
  const [scheduled] = service.sample(now);
  service.receive(report);
  const [first] = service.sample(now);
  assert.equal(first.part, scheduled.part);
  assert.equal(first.source, 'live');
  const [later] = service.sample(now + 15);
  assert(later.s > first.s && later.s < first.part.calls[1].s);
  const onTime = busService(data);
  onTime.receive({ time: now, vehicles: [moving] });
  assert(onTime.sample(now + 15)[0].s > later.s);
  service.receive({ time: now + 20, vehicles: [{ ...moving, time: now + 20, ...geo(-100, 21) }] });
  assert.equal(service.sample(now + 20).length, 1);
  assert.equal(service.sample(now + 20)[0].s, first.s);
  service.receive({ time: now + 40, vehicles: [] });
  assert.equal(service.sample(now + 40)[0].source, 'schedule');
  service.receive({ time: now + 60, vehicles: [{ ...moving, time: now + 60 }] });
  const [again] = service.sample(now + 60);
  assert.equal(again.source, 'live');
  assert.equal(again.part, first.part);
});
