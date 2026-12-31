import assert from 'node:assert/strict';
import test from 'node:test';
import { cameraWalls } from '../src/cities/shared/CameraWalls.js';

const wall = (minX, maxX, minZ, maxZ) => ({ name: 'wall', minX, maxX, minZ, maxZ });

test('camera walls keep cell order, skip non-walls and include each crossing wall once', () => {
  const east = wall(1, 2, 1, 2), west = wall(-4, -3, -2, 2);
  const across = wall(-7, 8, -6, 6), edge = wall(5, 6, 0, 1);
  const tree = { ...west, name: 'tree' };
  const output = [];
  const update = cameraWalls([east, tree, west, across, edge], output, { cell: 4, reach: 4, margin: 1 });
  update(0, 0);
  assert.deepEqual(output, [across, west, east]);
  update(0.9, -0.9);
  assert.deepEqual(output, [across, west, east]);
  update(1, 1);
  assert.deepEqual(output, [west, across, east, edge]);
  update(100, 0);
  assert.deepEqual(output, []);
  update(-10, 0);
  assert.deepEqual(output, [across]);
});

test('camera wall index rejects invalid dimensions and supports a zero margin', () => {
  const box = wall(1, 2, -1, 1), output = [];
  const options = { cell: 8, reach: 1, margin: 0 };
  for (const invalid of [{ cell: 0 }, { reach: Infinity }, { margin: -1 }]) {
    assert.throws(() => cameraWalls([box], output, { ...options, ...invalid }), RangeError);
  }
  const update = cameraWalls([box], output, options);
  update(0, 0);
  assert.deepEqual(output, []);
  update(0.01, 0);
  assert.deepEqual(output, [box]);
});
