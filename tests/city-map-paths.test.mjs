import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { cityPaths, projectPath } from '../src/cities/shared/MapPaths.js';

const pack = source => JSON.parse(cityPaths().transform(source, 'map.json?city-paths'));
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
  assert.deepEqual(packed.p, [-12, 30, 12, 0, -12, 0]);
  assert.deepEqual(packed.holes, [[10, -10, 0, 0, 4, -10], [40, 50, -20, 10]]);
  const rotate = ([x, z]) => [-z, x];
  assert.deepEqual(projectPath(packed.p, rotate), projectPath(feature.p, rotate));
  assert.deepEqual(packed.at, feature.at);
  assert.equal(packed.name, feature.name);
});

test('short paths and paths that cannot be represented exactly keep their original points', () => {
  for (const p of [[], [[3, 4]], [[1, 2], [1.23, 4]], [[-5e14, 0], [5e14, 1]]]) {
    const packed = pack(JSON.stringify({ p }));
    assert.deepEqual(packed.p, p);
    assert.deepEqual(projectPath(packed.p, identity), p);
  }
});

test('the full Norfolk map round-trips exactly, including holes and attribution', () => {
  const source = readFileSync(new URL('../src/cities/norfolk/osm-scope.json', import.meta.url), 'utf8');
  const original = JSON.parse(source), packed = pack(source);
  assert.ok(JSON.stringify(packed).length < JSON.stringify(original).length);
  for (const feature of [...packed.buildings, ...packed.streets, ...packed.areas]) {
    feature.p = projectPath(feature.p, identity);
    if (feature.holes) feature.holes = feature.holes.map(path => projectPath(path, identity));
  }
  assert.deepEqual(packed, original);
});
