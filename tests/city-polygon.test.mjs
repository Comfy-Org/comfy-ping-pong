import assert from 'node:assert/strict';
import test from 'node:test';
import { appendWalkableRows } from '../src/cities/shared/Polygon.js';

test('walkable rows inset both sides of a channel and skip passages narrower than the walker', () => {
  const ring = [[0, -1], [9, -1], [9, 3], [8.5, 3], [8.5, 0], [6, 0],
    [6, 3], [4, 3], [4, 0], [3, 0], [3, 3], [0, 3]];
  const rects = [];
  appendWalkableRows(rects, ring, 1, 2, 0.25);
  assert.deepEqual(rects, [
    { minX: 0.25, maxX: 2.75, minZ: 1, maxZ: 2 },
    { minX: 4.25, maxX: 5.75, minZ: 1, maxZ: 2 },
  ]);
});

test('interior turns trim a whole row and only adjoining equal spans merge', () => {
  // The indentation falls between the two ends of the first row.
  const ring = [[0, -1], [6, -1], [6, 0.2], [3, 0.2], [3, 0.3], [6, 0.3], [6, 3], [0, 3]];
  const rects = [];
  appendWalkableRows(rects, ring, 0, 1.75, 0.125, 0.5);
  assert.deepEqual(rects, [
    { minX: 0.125, maxX: 2.875, minZ: 0, maxZ: 0.5 },
    { minX: 0.125, maxX: 5.875, minZ: 0.5, maxZ: 1.75 },
  ]);
  assert.throws(() => appendWalkableRows(rects, ring, 0, 1, 0.125, 0), RangeError);
  assert.throws(() => appendWalkableRows(rects, ring, 0, 1, -1), RangeError);
});
