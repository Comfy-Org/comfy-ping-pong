import assert from 'node:assert/strict';
import test from 'node:test';
import { BufferAttribute, BufferGeometry, Float32BufferAttribute } from 'three';
import { indexStaticTriangles } from '../src/cities/shared/StaticTriangles.js';

function panels(n) {
  const geometry = new BufferGeometry();
  const xyz = new Float32Array(n * 18);
  for (let i = 0; i < n; i++) {
    const x = i * 2;
    xyz.set([x, 0, 0, x + 1, 1, 0, x + 1, 0, 0, x, 0, 0, x, 1, 0, x + 1, 1, 0], 18 * i);
  }
  return geometry.setAttribute('position', new BufferAttribute(xyz, 3));
}

test('static panels retain exact attribute seams, offsets and the untouched source', () => {
  const source = panels(3);
  const values = new Float32Array(20);
  values[0] = 99;
  values[4] = -0;
  values[12] = 0.25;
  source.setAttribute('weight', new BufferAttribute(values.subarray(1, 19), 1));
  const result = indexStaticTriangles(source);
  assert.ok(result.index.array instanceof Uint16Array);
  assert.deepEqual([...result.index.array], [
    0, 1, 2, 3, 4, 1,
    5, 6, 7, 5, 8, 9,
    10, 11, 12, 10, 13, 11,
  ]);
  assert.equal(source.index, null);
  assert.equal(source.attributes.position.count, 18);
  assert.equal(result.attributes.position.count, 14);
  assert.ok(Object.is(result.attributes.weight.getX(3), -0));
  assert.equal(result.attributes.weight.getX(9), 0.25);
});

test('large static panels preserve indices across the 16-bit restart value', () => {
  const source = panels(16385);
  // Positions alone break even with 32-bit indices. Add a second channel.
  assert.equal(indexStaticTriangles(source), source);
  source.setAttribute('uv', new BufferAttribute(new Float32Array(16385 * 6 * 2), 2));
  const result = indexStaticTriangles(source);
  assert.ok(result.index.array instanceof Uint32Array);
  assert.equal(result.attributes.position.count, 65540);
  assert.deepEqual([...result.index.array.slice(-6)], [65536, 65537, 65538, 65536, 65539, 65537]);
});

test('static packing skips unsupported layouts and batches that would grow', () => {
  const indexed = panels(1).setIndex([0, 1, 2]);
  const partial = panels(1);
  partial.setDrawRange(0, 3);
  const grouped = panels(1);
  grouped.addGroup(0, 6, 0);
  const mixed = panels(1).setAttribute('tint', new BufferAttribute(new Uint8Array(18), 3, true));
  const sparse = panels(4);
  for (const i of [3, 5, 9, 11, 15, 17, 21]) sparse.attributes.position.setZ(i, 1);
  const morph = panels(1);
  morph.morphAttributes.position = [new Float32BufferAttribute(new Float32Array(18), 3)];
  for (const source of [indexed, partial, grouped, mixed, sparse, morph]) {
    assert.equal(indexStaticTriangles(source), source);
  }
});
