import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { gzipSync } from 'node:zlib';
import { cityPaths, featureRows, projectPath } from '../src/cities/shared/MapPaths.js';

const pack = source => JSON.parse(cityPaths().transform(source, 'map.json?city-paths'));
const packIds = source => JSON.parse(cityPaths().transform(source, 'map.json?city-paths&delta-ids'));
const packShared = (source, compressedSize) =>
  JSON.parse(cityPaths(compressedSize).transform(source, 'map.json?city-paths&delta-ids&shared-points'));
const identity = point => point;

test('only opted-in map imports pack paths, resetting offsets for each ring', () => {
  const feature = {
    p: [[-1.2, 3], [0, 3], [-1.2, 3]],
    holes: [[[1, -1], [1, -1], [1.4, -2]], [[4, 5], [2, 6]]],
    at: [1, 2], name: 'Court',
  };
  const source = JSON.stringify(feature);
  assert.equal(cityPaths().transform(source, 'map.json'), undefined);
  assert.equal(cityPaths().transform(source, 'map.json?raw'), undefined);
  const packed = pack(source);
  assert.equal(packed.p, 'X8BYAXA');
  assert.deepEqual(packed.holes.map(ring => projectPath(ring, identity)), feature.holes);
  const rotate = ([x, z]) => [-z, x];
  assert.deepEqual(projectPath(packed.p, rotate), projectPath(feature.p, rotate));
  assert.deepEqual(packed.at, feature.at);
  assert.equal(packed.name, feature.name);
});

test('closed rings restore a fresh final point in joined paths and holes', () => {
  const ring = [[-123.4, 56.7], [2, 4], [8, -3], [-123.4, 56.7]];
  const open = [...ring.slice(0, -1), [-123.3, 56.7]];
  const areas = Array.from({ length: 12 }, (_, i) => ({
    id: i + 1, kind: 'park', p: i % 2 ? open : ring,
  }));
  const packed = packIds(JSON.stringify({ areas, holes: [ring] }));
  assert.equal(typeof packed.areas.paths, 'string');
  const rows = featureRows(packed.areas);
  assert.ok(rows[0].p.endsWith('!'));
  assert.ok(!rows[1].p.endsWith('!'));
  for (const [i, { p }] of rows.entries()) assert.deepEqual(projectPath(p, identity), areas[i].p);
  assert.equal(packed.holes[0], rows[0].p);
  const vertices = projectPath(packed.holes[0], identity);
  assert.deepEqual(vertices, ring);
  assert.notEqual(vertices[0], vertices.at(-1));
});

test('closed columns share one marker only when smaller, with or without split starts', () => {
  for (const origin of [0, 1000]) {
    const rings = Array.from({ length: 24 }, (_, i) => {
      const x = origin + (i % 8) / 10;
      return { id: i, kind: 'park', p: [[x, origin], [1, 2], [4, 5], [x, origin]] };
    });
    const source = JSON.stringify({ rings, short: rings.slice(0, 8) });
    const packed = packIds(source);
    assert.equal(packed.rings.closed, 1);
    assert.equal(packed.rings.paths.includes('!'), false);
    assert.equal(!!packed.rings.starts, origin !== 0);
    assert.equal(packed.short.closed, undefined);
    for (const key of ['rings', 'short']) assert.deepEqual(featureRows(packed[key]), pack(source)[key]);
  }
});

test('smooth paths reset step changes across split starts, closed rings and holes', () => {
  const roads = Array.from({ length: 16 }, (_, i) => {
    const p = Array.from({ length: 8 }, (_, j) => [1000 + i + j * 10, -500 - j * 12 + j * j / 10]);
    if (i % 2) p.push(p[0]);
    return { id: i, kind: 'road', p };
  });
  const packed = packIds(JSON.stringify({ roads, holes: [roads[1].p] }));
  assert.equal(typeof packed.roads.starts, 'string');
  for (const [i, { p }] of featureRows(packed.roads).entries()) {
    assert.ok(p.endsWith(i % 2 ? '~!' : '~'));
    assert.deepEqual(projectPath(p, identity), roads[i].p);
  }
  const ring = projectPath(packed.holes[0], identity);
  assert.deepEqual(ring, roads[1].p);
  assert.notEqual(ring[0], ring.at(-1));
});

test('ordinary offsets win ties and survive step changes beyond signed 32 bits', () => {
  const tie = [[0, 0], [10, 0], [20, 0]];
  const wide = [[0, 0], [200000000, 0], [400000000, 0], [200000000, 0]];
  for (const p of [tie, wide]) {
    const packed = pack(JSON.stringify({ p })).p;
    assert.ok(!packed.endsWith('~'));
    assert.deepEqual(projectPath(packed, identity), p);
  }
});

test('the build favors repeated small steps only when the complete map compresses better', () => {
  // A prediction marker costs the digit saved on the last step. Across
  // many paths, the zero residuals compress better than varied literals.
  const features = Array.from({ length: 40 }, (_, i) => ({ p: [[0, i], [10 + i, i], [20 + 2 * i, i]] }));
  const source = JSON.stringify({ features });
  const plain = packShared(source);
  const bytes = text => gzipSync(text).length;
  const packed = packShared(source, bytes);
  assert.ok(bytes(JSON.stringify(packed)) < bytes(JSON.stringify(plain)));
  assert.deepEqual(packed.features.map(({ p }) => projectPath(p, identity)), features.map(f => f.p));
  assert.deepEqual(packShared(source, () => 1), plain);
  assert.deepEqual(packShared(source, text => text.includes('~') ? 2 : 1), plain);
});

test('variable-length offsets preserve sign, digit boundaries and full-width sums', () => {
  const p = [[214748364.7, -214748364.8], [429496729.4, -429496729.6], [214748364.6, -214748364.9]];
  const short = [[0, 0], [1.5, -1.6], [3.1, -3.3], [3.1, -3.3]];
  for (const points of [p, short]) {
    const packed = pack(JSON.stringify({ p: points })).p;
    assert.match(packed, /^[A-Za-z0-9_-]+$/);
    assert.deepEqual(projectPath(packed, identity), points);
  }
});

test('short paths and paths that cannot be represented exactly keep their original points', () => {
  for (const p of [[], [[3, 4]], [[1, 2], [1.23, 4]], [[-5e14, 0], [5e14, 1]],
    [[-0.1, 0], [214748364.7, 1]], [[0.1, 0], [-214748364.8, 1]]]) {
    const packed = pack(JSON.stringify({ p }));
    assert.deepEqual(packed.p, p);
    assert.deepEqual(projectPath(packed.p, identity), p);
  }
});

test('feature ID deltas are opt-in, reset per list and preserve repeated and decreasing IDs', () => {
  const rows = [9000000001, 9000000001, 8999999998, 9000000003].map((id, piece) => ({ id, piece }));
  const source = JSON.stringify({ roads: rows, lots: rows });
  assert.deepEqual(pack(source).roads, rows);
  const { roads, lots } = packIds(source);
  assert.deepEqual(roads.idDeltas.map(row => row.id), [9000000001, 0, -3, 5]);
  assert.deepEqual(featureRows(roads), rows);
  assert.deepEqual(featureRows(lots), rows);
  assert.deepEqual(featureRows(roads), rows);
});

test('encoded paths share one string without losing feature boundaries', () => {
  // Both start coordinates already fit in one digit, so splitting them costs more.
  const roads = Array.from({ length: 12 }, (_, i) => ({
    id: 9000000000 + i, kind: 'residential', p: [[i / 10, -(i + 1) / 10], [i + 1, 2]],
  }));
  const source = JSON.stringify({ roads });
  const expected = pack(source).roads;
  const packed = packIds(source).roads;
  const paths = expected.map(row => row.p);
  assert.equal(packed.starts, undefined);
  assert.equal(packed.paths, paths.join('.'));
  assert.ok(JSON.stringify(packed).length < JSON.stringify({ ...packed, paths }).length);
  assert.deepEqual(featureRows(packed), expected);
  assert.deepEqual(featureRows({ ...packed, paths }), expected);

  roads[3].p = 'literal.separator';
  const mixed = JSON.stringify({ roads });
  const fallback = packIds(mixed).roads;
  assert.ok(Array.isArray(fallback.paths));
  assert.deepEqual(featureRows(fallback), pack(mixed).roads);
});

test('packed starts restore independent paths across lists, signed limits and closed rings', () => {
  const roads = Array.from({ length: 32 }, (_, i) => {
    const x = i < 16 ? 214748364.7 : -214748364.8;
    const start = [x, -1234 + i];
    return { id: i + 1, kind: 'street', p: [start, [x, 0], [x, 1], start] };
  });
  const source = JSON.stringify({ roads, reverse: roads.slice().reverse() });
  const packed = packIds(source), expected = pack(source);
  for (const key of ['roads', 'reverse']) {
    assert.equal(typeof packed[key].starts, 'string');
    const rows = featureRows(packed[key]);
    assert.deepEqual(rows, expected[key]);
    assert.deepEqual(featureRows(packed[key]), rows);
    assert.deepEqual(projectPath(rows[16].p, identity), roads[key === 'roads' ? 16 : 15].p);
  }
});

test('shared vertices restore origins and predicted steps independently in each column', () => {
  const curve = Array.from({ length: 12 }, (_, i) => [1000 + 50 * i, -500 + 20 * i]);
  const roads = Array.from({ length: 40 }, (_, id) => ({
    id, kind: 'road', p: id % 2 ? [curve[5], curve[6], [1350, -359], [1400, -338], [1450, -317]] : curve,
  }));
  const rings = roads.map(({ id, p }) => ({ id, p: [...p, p[0]] }));
  const source = JSON.stringify({ roads, rings });
  const packed = packShared(source);
  assert.ok(JSON.stringify(packed).length < JSON.stringify(packIds(source)).length);
  assert.equal(packed.rings.closed, 1);
  for (const [key, expected] of Object.entries({ roads, rings })) {
    const column = packed[key];
    assert.equal(column.linked, 1);
    assert.match(column.paths, /@[^.]*~/);
    assert.match(column.paths, /\.@/);
    const rows = featureRows(column);
    assert.deepEqual(rows, expected);
    assert.notEqual(rows[0].p[5], rows[1].p[0]);
    assert.notEqual(rows[0].p[0], rows[0].p.at(-1));
    rows[1].p[0][0] = 42;
    assert.deepEqual(rows[0].p[5], curve[5]);
    assert.deepEqual(featureRows(column), expected);
  }
});

test('shared corners prefer the same reference over equal-length origin and step offsets', () => {
  const roads = Array.from({ length: 24 }, (_, id) => ({ id, p: [[1000, 1000], [1000.5, 1000.5], [500, 20]] }));
  const packed = packShared(JSON.stringify({ roads })).roads;
  // All three points are three places back. The first two could also
  // use a two-character literal, but references repeat more regularly.
  assert.equal(packed.paths.split('.')[1], '@C@C@C');
  assert.deepEqual(featureRows(packed), roads);
});

test('linked columns discover their own grid and mix aligned, smooth and ordinary paths', () => {
  for (const sign of [1, -1]) {
    // Adjacent lots share two corners. Both perpendicular edges vote
    // for the same grid direction, including when the map is reflected.
    const rings = Array.from({ length: 40 }, (_, id) => {
      const x = id * 40, z = id * 20 + 1;
      const p = [[x, z], [x + 40, z + 20], [x + 20, z + 60], [x - 20, z + 40], [x, z]];
      return { id, p: p.map(([u, v]) => [u, v * sign]) };
    });
    const curve = Array.from({ length: 12 }, (_, i) => [i * 30 + 11, i * 12 + 4]);
    const mixed = [...rings, { id: 40, p: curve }, { id: 41, p: [[13, 14], [15, 23]] }];
    const source = JSON.stringify({ rings, mixed });
    const packed = packShared(source);
    assert.equal(packed.rings.grid, sign * 50);
    assert.equal(packed.rings.closed, 1);
    assert.match(packed.rings.paths, /@[^.]*\^/);
    assert.match(packed.mixed.paths, /\^!\.[^.]+~\.[A-Za-z0-9_-]+$/);
    assert.deepEqual(featureRows(packed.rings), rings);
    assert.deepEqual(featureRows(packed.mixed), mixed);
    assert.equal(packIds(source).rings.grid, undefined);
  }
});

test('fourth-corner residuals preserve skew, wide edges and references in mixed rings', () => {
  const rings = Array.from({ length: 48 }, (_, id) => {
    const x = 40 * id, z = 20 * id;
    return { id, p: [[x, z], [x + 40, z + 20], [x + 20, z + 60], [x - 20, z + 40.1], [x, z]] };
  });
  // The first and third edges fit signed words, but their sum wraps
  // on both axes. The next ring ends at that same fourth corner.
  const far = [214748364.6, -214748364.6];
  rings.push({ id: 48, p: [[0, 0], [214748364.7, -214748364.8], [1, -1], far, [0, 0]] });
  rings.push({ id: 49, p: [[0, 0], [2, 1], [4, -3], far, [0, 0]] });
  rings.push({ id: 50, p: [[0, 0], [4, 5], [8, 5], [6, 4], [1, 1], [0, 0]] });
  const source = JSON.stringify({ rings });
  for (const split of [true, false]) {
    const packed = packShared(source, text => {
      const { closed, low } = JSON.parse(text).rings;
      return closed === 2 && !!low === split ? 1 : 2;
    }).rings;
    assert.equal(packed.closed, 2);
    assert.equal(!!packed.low, split);
    assert.equal(packed.grid, 50);
    assert.deepEqual(featureRows(packed), rings);
  }
  const legacy = packShared(source, () => 1).rings;
  assert.equal(legacy.closed, 1);
  assert.deepEqual(featureRows(legacy), rings);
});

test('aligned steps undo both signed wraps before accumulating wide coordinates', () => {
  // The first step wraps each transformed component. The remaining
  // alternating edges extend past the signed limit in world space.
  const p = [[0, 0], [214748364.7, -214748364.7]];
  for (let i = 0; i < 6; i++) {
    const [x, z] = p.at(-1);
    p.push(i % 2 ? [x - 20, z + 40] : [x + 40, z + 20]);
  }
  const paths = Array.from({ length: 32 }, (_, id) => ({
    id, p: p.map(([x, z]) => [x, z + id]),
  }));
  paths.push({ id: 32, p }); // The repeated path enables shared points.
  const packed = packShared(JSON.stringify({ paths })).paths;
  assert.equal(packed.grid, 50);
  assert.ok(packed.paths.split('.')[0].endsWith('^'));
  assert.deepEqual(featureRows(packed), paths);
});

test('linked origins wrap at signed limits without truncating later coordinates', () => {
  const roads = Array.from({ length: 24 }, (_, id) => {
    const x = id % 2 ? -214748364.8 : 214748364.7;
    const far = id % 2 ? -429496729.5 : 429496729.4;
    return { id, p: [[x, id], [far, 0], [far, 10], [x, id]] };
  });
  const packed = packShared(JSON.stringify({ roads })).roads;
  assert.equal(packed.linked, 1);
  assert.deepEqual(featureRows(packed), roads);
});

test('shared points leave literal, full-precision and unprofitable columns alone', () => {
  const rows = Array.from({ length: 24 }, (_, id) => ({ id, p: [[40, 60], [123, 456]] }));
  const source = JSON.stringify({
    literal: [...rows, { id: 24, p: 'AA@A' }],
    precise: [...rows, { id: 24, p: [[1.25, 0], [1, 2]] }],
    unique: rows.map(({ id }) => ({ id, p: [[id, 1], [id, 2]] })),
  });
  assert.equal(cityPaths().transform(source, 'map.json?city-paths&shared-points'), undefined);
  assert.deepEqual(packShared(source), packIds(source));
});

test('literal paths without a complete encoded start retain the joined column', () => {
  const roads = Array.from({ length: 32 }, (_, i) => ({
    id: i, kind: 'street', p: i === 12 ? 'A' : [[1234, 2345], [1235, 2346]],
  }));
  const source = JSON.stringify({ roads });
  const packed = packIds(source).roads;
  assert.equal(packed.starts, undefined);
  assert.equal(typeof packed.paths, 'string');
  assert.deepEqual(featureRows(packed), pack(source).roads);
});

test('mostly increasing IDs use shorter direct steps without losing signed jumps or wide totals', () => {
  const steps = [2147483647, 2147483647, 0, -2147483648, -1, ...Array(32).fill(31)];
  let id = 0;
  const roads = steps.map(step => {
    id += step;
    return { id, kind: 'street', p: [[0, 0], [1, 1]] };
  });
  const reverse = roads.map((row, i) => ({ ...row, id: roads.length - i }));
  const tie = roads.map((row, i) => ({ ...row, id: 16 + i })); // One digit saved pays only for the marker.
  const source = JSON.stringify({ roads, reverse, tie });
  const packed = packIds(source), expected = pack(source);
  assert.ok(packed.roads.deltas.startsWith('+'));
  assert.ok(!packed.reverse.deltas.startsWith('+'));
  assert.ok(!packed.tie.deltas.startsWith('+'));
  assert.deepEqual(featureRows(packed.roads), expected.roads);
  assert.deepEqual(featureRows(packed.reverse), expected.reverse);
});

test('numeric path columns preserve signed ID steps and multi-digit tag references', () => {
  const ids = [2147483647, 4294967294, 2147483646, 2147483646, 2147483645];
  const streets = Array.from({ length: 120 }, (_, i) => ({
    id: ids[i] ?? i, p: [[i, 1], [i + 1, 2]], kind: 'residential', name: i < 40 ? 'street ' + i : 'common',
  }));
  const source = JSON.stringify({ streets });
  const expected = pack(source).streets;
  const packed = packIds(source).streets;
  assert.equal(typeof packed.deltas, 'string');
  assert.equal(typeof packed.refs, 'string');
  assert.equal(packed.tags[0].name, 'common');
  assert.equal(packed.refs.length, streets.length + 9); // nine of the 41 tags need a second digit
  assert.deepEqual(featureRows(packed), expected);
  assert.deepEqual(featureRows(packed), expected);

  // A single wide delta keeps the ID column numeric without disabling tag packing.
  streets[0].id = Number.MAX_SAFE_INTEGER;
  const wide = JSON.stringify({ streets });
  const fallback = packIds(wide).streets;
  assert.ok(Array.isArray(fallback.deltas));
  assert.equal(typeof fallback.refs, 'string');
  assert.deepEqual(featureRows(fallback), pack(wide).streets);
  const refs = streets.map(row => fallback.tags.findIndex(tag => tag.name === row.name));
  assert.deepEqual(featureRows({ ...fallback, refs }), pack(wide).streets);
});

test('frequent fields keep single-digit codes even when their keys sort last', () => {
  const roads = Array.from({ length: 80 }, (_, id) => ({
    id, p: [[id, 0], [id, 1]], name: 'Street ' + (id % 40), width: id < 40 ? 8 : 12,
  }));
  const source = JSON.stringify({ roads });
  const packed = packIds(source).roads;
  // Both widths fit alongside 30 names. Only ten names need a second digit.
  assert.equal(packed.tags.split('.').filter(set => set.length === 3).length, 20);
  assert.deepEqual(featureRows(packed), pack(source).roads);
});

test('shared fields rebuild distinct tag sets in order, including empty sets and multi-digit codes', () => {
  const roads = Array.from({ length: 72 }, (_, id) => ({
    id, p: [[id, 0], [id, 1]], name: 'Road ' + (id % 36), lanes: id < 36 ? '2' : 2,
  }));
  for (const i of [0, 36]) roads[i].notes = ['survey'];
  roads.push({ id: 72, p: [[72, 0], [72, 1]] });
  const source = JSON.stringify({ roads });
  const packed = packIds(source).roads;
  assert.equal(packed.fields.length, 40);
  assert.equal(typeof packed.tags, 'string');
  const rows = featureRows(packed);
  assert.deepEqual(rows, pack(source).roads);
  assert.deepEqual(Object.keys(rows[0]), Object.keys(roads[0]));
  assert.notEqual(rows[0].notes, rows[36].notes);
  assert.deepEqual(featureRows(packed), rows);
});

test('path columns reuse scalar tags and keep row order, precise paths and nested data independent', () => {
  const streets = Array.from({ length: 12 }, (_, i) => ({
    id: 9000000000 - Math.floor(i / 2), p: [[i, 1], [i + 1, 2]],
    kind: 'residential', name: 'Long Street', lanes: i % 2 ? '2' : 2,
  }));
  streets[3].p[0][0] = 3.125;
  for (const i of [0, 2]) streets[i].holes = [[[1, 1], [2, 1], [1, 2]]];
  const source = JSON.stringify({ streets });
  const expected = pack(source).streets;
  const packed = packIds(source).streets;
  assert.equal(packed.tags.length, 4);
  assert.ok(Array.isArray(packed.paths));
  assert.ok(JSON.stringify(packed).length < JSON.stringify(expected).length);
  const rows = featureRows(packed);
  assert.notEqual(rows[0].holes, rows[2].holes);
  assert.deepEqual(rows, expected);
  rows[1].name = 'Changed';
  assert.equal(rows[5].name, 'Long Street');
  assert.deepEqual(featureRows(packed), expected);
});

test('feature lists stay plain when packing would lose precision or increase size', () => {
  const max = Number.MAX_SAFE_INTEGER;
  const data = {
    short: [{ id: 1 }], path: [{ id: 1, p: [[0, 0]] }], mixed: [{ id: 'A' }, { id: 2 }], empty: [],
    unsafe: [max, max, max, -max].map(id => ({ id })),
  };
  const packed = packIds(JSON.stringify(data));
  assert.deepEqual(packed, data);
  assert.equal(featureRows(packed.mixed), packed.mixed);
});

test('only named tags on feature rows are omitted, with or without ID packing', () => {
  const roads = [9000000001, 9000000002, 9000000003].map(id => ({ id, footway: 'crossing' }));
  const data = {
    source: { ref: 'survey' }, ref: 'map', notes: [null, { ref: 'note' }],
    roads: roads.map(row => ({ ...row, crossing: 'marked', ref: 'route' })),
  };
  const source = JSON.stringify(data);
  assert.deepEqual(featureRows(packIds(source).roads), data.roads);
  for (const suffix of ['', '&delta-ids']) {
    const packed = JSON.parse(cityPaths().transform(source, `map.json?city-paths${suffix}&omit=crossing,ref`));
    assert.deepEqual({ ...packed, roads: featureRows(packed.roads) }, { ...data, roads });
  }
});

test('split path digits keep full-width offsets and long references across feature boundaries', () => {
  const roads = Array.from({ length: 540 }, (_, i) => ({
    id: i + 1, p: [[i * 90, i * 20], [(i + 1) * 90, (i + 1) * 20]],
  }));
  // Both references reach back more than 1024 points, followed by a literal.
  roads.push({ id: 541, p: [[0, 0], [90, 20], [500, 800]] });
  roads.push({ id: 542, p: [[214748364.7, -214748364.8], [0, -0.1], [-214748364.8, 214748364.6]] });
  const metadata = { linked: 1, paths: 'survey' };
  const source = JSON.stringify({ metadata, roads });
  const plain = packShared(source);
  assert.deepEqual(packShared(source, () => 1), plain, 'leave ties alone');
  const packed = packShared(source, text => JSON.parse(text).roads.low ? 1 : 2);
  assert.deepEqual(packed.metadata, metadata);
  assert.ok(packed.roads.low.length > 0);
  assert.ok(packed.roads.paths.includes(':'));
  assert.ok(packed.roads.paths.includes(','));
  assert.deepEqual(featureRows(packed.roads), roads);
  assert.deepEqual(featureRows(packed.roads), roads, 'each read starts a fresh low-digit stream');
});

test('six-bit map tails preserve short steps, escape boundaries and distant shared points', () => {
  for (const splitAt of [32, 43, 48]) {
    const escape = splitAt + (63 - splitAt) * 64;
    const codes = [splitAt - 1, splitAt, splitAt + 63, splitAt + 64,
      escape - 1, escape, escape + 63, escape + 32 * 64, 0xfffffffe, 0xffffffff];
    const roads = codes.map((code, id) => {
      const step = (code >>> 1) ^ -(code & 1);
      return { id, p: [[0, id], [step / 10, id]] };
    });
    // Repeat an entire path after enough points to escape on references too.
    for (let i = 0; i < 1100; i++) roads.push({ id: roads.length, p: [[i, 100], [i + 1, 100]] });
    roads.push({ id: roads.length, p: roads[codes.length - 1].p });
    const source = JSON.stringify({ roads });
    const packed = packShared(source, text => JSON.parse(text).roads.splitAt === splitAt ? 1 : 2);
    assert.equal(packed.roads.splitAt, splitAt);
    assert.ok(packed.roads.paths.endsWith(',_@_'), 'both references use the escape head');
    assert.deepEqual(featureRows(packed.roads), roads);
    assert.deepEqual(featureRows(packed.roads), roads, 'repeated reads reset both streams');
  }
});

test('the full Norfolk map round-trips exactly, including holes and attribution', () => {
  const source = readFileSync(new URL('../src/cities/norfolk/osm-scope.json', import.meta.url), 'utf8');
  const original = JSON.parse(source), plain = packIds(source), shared = packShared(source);
  const bytes = text => gzipSync(text).length;
  const split = packShared(source, bytes);
  assert.ok(bytes(JSON.stringify(split)) < bytes(JSON.stringify(shared)));
  assert.ok(split.streets.paths.includes('/') && split.streets.paths.includes('*'));
  const pathsOnly = JSON.stringify(pack(source)).length;
  assert.equal(shared.streets.linked, 1);
  assert.ok(JSON.stringify(shared).length < JSON.stringify(plain).length);
  assert.ok(JSON.stringify(plain).length < pathsOnly);
  assert.ok(pathsOnly < JSON.stringify(original).length);
  for (const packed of [plain, shared, split]) {
    for (const key of ['buildings', 'streets', 'areas', 'points']) packed[key] = featureRows(packed[key]);
    for (const feature of [...packed.buildings, ...packed.streets, ...packed.areas]) {
      feature.p = projectPath(feature.p, identity);
      if (feature.holes) feature.holes = feature.holes.map(path => projectPath(path, identity));
    }
    assert.deepEqual(packed, original);
  }
});
