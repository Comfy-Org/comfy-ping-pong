import assert from 'node:assert/strict';
import test from 'node:test';
import { BufferAttribute, BufferGeometry, DynamicDrawUsage, Float32BufferAttribute, Group, LOD, Mesh } from 'three';
import { indexMaterialRanges, indexStaticRanges } from '../src/cities/shared/IndexedRanges.js';
import { indexStaticSegments, indexStaticTriangles, StaticColorTriangles } from '../src/cities/shared/StaticTriangles.js';

function panels(n) {
  const geometry = new BufferGeometry();
  const xyz = new Float32Array(n * 18);
  for (let i = 0; i < n; i++) {
    const x = i * 2;
    xyz.set([x, 0, 0, x + 1, 1, 0, x + 1, 0, 0, x, 0, 0, x, 1, 0, x + 1, 1, 0], 18 * i);
  }
  return geometry.setAttribute('position', new BufferAttribute(xyz, 3));
}

test('static segments share only exact endpoints and retain complete pairs', () => {
  const geometry = new BufferGeometry();
  const endpoints = [0, 1, 1, 2, 2, 3, 3, 0, 0, 2];
  geometry.setAttribute('position', new Float32BufferAttribute(endpoints.flatMap(x => [x, 0, 0]), 3));
  geometry.setAttribute('weight', new Float32BufferAttribute([0, 0, 0, 0, -0, 1, 1, 0, 0, 0], 1));
  const packed = indexStaticSegments(geometry);
  assert.deepEqual([...packed.index.array], [0, 1, 1, 2, 3, 4, 4, 0, 0, 2]);
  const expanded = packed.toNonIndexed();
  for (const [name, attr] of Object.entries(geometry.attributes)) {
    assert.deepEqual(expanded.attributes[name].array, attr.array);
  }
  assert.equal(geometry.index, null);
  assert.equal(indexStaticSegments(packed), packed);
  assert.equal(indexStaticTriangles(geometry), geometry);
  const odd = new BufferGeometry().setAttribute('position', new Float32BufferAttribute(new Float32Array(27), 3));
  assert.equal(indexStaticSegments(odd), odd);
});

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

test('wide static packing finds separated faces across ring wraps and respects attribute seams', () => {
  // Revisit the same 80 triangles in the same order. The next match is
  // exactly at the search limit, even as the scratch table wraps.
  const source = new BufferGeometry(), xyz = [], uv = [];
  for (let i = 0; i < 720; i++) {
    const corner = i % 240;
    xyz.push(corner, corner % 2, 1);
    uv.push(i === 240 ? -0 : 0, i === 241 ? 0.5 : 1);
  }
  source.setAttribute('position', new Float32BufferAttribute(xyz, 3));
  source.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  assert.equal(indexStaticTriangles(source), source);
  const { index, attributes } = indexStaticTriangles(source, { wide: true });
  assert.equal(attributes.position.count, 244);
  assert.equal(index.count, 720);
  for (let i = 0; i < index.count; i++) {
    const vertex = index.getX(i);
    assert.equal(attributes.position.getX(vertex), i % 240);
    assert.equal(attributes.uv.getX(vertex), uv[i * 2]);
    assert.equal(attributes.uv.getY(vertex), uv[i * 2 + 1]);
  }
});

test('dense static IDs fit 16 bits right up to the reserved restart index', () => {
  const geometry = panels(16383);
  const xyz = new Float32Array(geometry.attributes.position.array.length + 9);
  xyz.set(geometry.attributes.position.array);
  xyz.set([0, 0, 1, 0, 1, 1, 1, 1, 1], xyz.length - 9);
  geometry.setAttribute('position', new BufferAttribute(xyz, 3));
  const { attributes, index } = indexStaticTriangles(geometry);
  assert.equal(attributes.position.count, 65535);
  assert.ok(index.array instanceof Uint16Array);
  assert.deepEqual([...index.array.slice(-3)], [65532, 65533, 65534]);
});

test('indexed ranges measure selected static draws once before packing', () => {
  const group = new Group(), fixed = new Mesh(panels(4));
  const dynamic = new Mesh(panels(2), fixed.material);
  dynamic.geometry.setAttribute('uv', new BufferAttribute(new Float32Array(24), 2).setUsage(DynamicDrawUsage));
  const glass = new Mesh(panels(2));
  glass.material.transparent = true;
  const plain = new Mesh(panels(2)), nested = new Mesh(panels(2), fixed.material);
  group.add(fixed, dynamic, glass, plain, new LOD().addLevel(nested, 0));
  const before = fixed.geometry;
  const measured = [];
  const size = indexStaticRanges(group, new Set([fixed.material, glass.material]), mesh => {
    measured.push(mesh);
    assert.equal(mesh.geometry.index, null);
    return [2, mesh.geometry.attributes.position.count / 3 - 2];
  });
  assert.equal(fixed.geometry.index.count, 24);
  assert.equal(before.index, null);
  assert.deepEqual(size(fixed), [2, 6]);
  assert.deepEqual(measured, [fixed]);
  assert.deepEqual(size(plain), [2, 2]);
  for (const mesh of [plain, dynamic, glass, nested]) assert.equal(mesh.geometry.index, null);
});

test('material ranges measure each fixed mesh before packing and leave unlisted draws untouched', () => {
  const group = new Group(), first = new Mesh(panels(2)), second = new Mesh(panels(4), first.material);
  const steps = new Mesh(panels(3)), other = new Mesh(panels(1));
  group.add(first, second, steps, other);
  let calls = 0;
  const size = indexMaterialRanges(group, [
    [first.material, mesh => {
      calls++;
      assert.equal(mesh.geometry.index, null);
      return [2, mesh.geometry.attributes.position.count / 3 - 2];
    }],
    [steps.material, 2],
  ], mesh => {
    assert.equal(mesh, other);
    return 12;
  });
  assert.deepEqual(size(first), [2, 2]);
  assert.deepEqual(size(second), [2, 6]);
  assert.equal(size(steps), 2);
  assert.equal(calls, 2);
  for (const mesh of [first, second, steps]) assert.ok(mesh.geometry.index);
  assert.equal(size(other), 12);
  assert.equal(other.geometry.index, null);
});

test('invalid range sizes leave all selected batches untouched', () => {
  const group = new Group(), first = new Mesh(panels(2)), second = new Mesh(panels(2), first.material);
  group.add(first, second);
  assert.throws(() => indexStaticRanges(group, new Set([first.material]), mesh => mesh === first ? 2 : 0), /rangeSize/);
  assert.equal(first.geometry.index, null);
  assert.equal(second.geometry.index, null);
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

test('colored pages reuse distant corners without merging hard edges or tint seams', () => {
  const batch = new StaticColorTriangles();
  const expected = [];
  function face(x, nx = 0, green = 0) {
    const color = { r: 1, g: green, b: 0.5 };
    for (const [u, v] of [[x, 0], [x + 1, 0], [x, 1]]) {
      batch.add(u, v, 0, nx, 0, 1, color);
      expected.push([u, v, 0, nx, 0, 1, color.r, green, color.b]);
    }
  }
  face(0);
  for (let i = 0; i < 100; i++) face(10);
  face(0);
  face(0, -0);
  // Changing only green deliberately leaves the lookup bucket unchanged.
  face(0, -0, -0);
  face(0, -0, 0.25);
  face(0, -0, 0.25);
  const { attributes, index } = batch.finish();
  assert.equal(index.count, expected.length);
  assert.deepEqual(index.array.slice(0, 3), index.array.slice(303, 306));
  for (let i = 0; i < index.count; i++) {
    const start = index.getX(i) * 3;
    const actual = ['position', 'normal', 'color'].flatMap(name =>
      Array.from(attributes[name].array.subarray(start, start + 3)));
    assert.deepEqual(actual, expected[i]);
  }
});

test('colored triangle pages join packed panels, a plain page and a short tail in draw order', () => {
  const batch = new StaticColorTriangles();
  const tint = { r: 1, g: 0.25, b: 0 };
  const page = 65532;
  const corners = [0, 1, 2, 0, 3, 1];
  const x = i => i >= page && i < page * 2 ? i : Math.floor(i / 6) * 6 + corners[i % 6];
  const total = page * 2 + 6;
  for (let i = 0; i < total; i++) batch.add(x(i), 1, 2, -0, 0, 1, tint);
  assert.equal(batch.count, total);
  const { attributes, index } = batch.finish();
  assert.equal(batch.count, 0);
  assert.ok(index.array instanceof Uint32Array);
  assert.equal(index.count, total);
  assert.equal(attributes.position.count, page * 2 / 3 + page + 4);
  for (let i = 0; i < total; i++) {
    const j = index.getX(i);
    assert.equal(attributes.position.getX(j), x(i));
    assert.equal(attributes.normal.getX(j), -0);
    assert.equal(attributes.color.getY(j), tint.g);
  }
});

test('sparse colored pages fall back to a plain draw and can be reused after finishing', () => {
  const batch = new StaticColorTriangles();
  const tint = { r: 0, g: 1, b: 0 };
  const add = x => batch.add(x, 1, 0, 0, 1, 0, tint);
  const panel = [0, 1, 2, 0, 3, 1];
  for (let i = 0; i < 65532; i++) add(i);
  for (const x of panel) add(x);
  const plain = batch.finish();
  assert.equal(plain.index, null);
  assert.equal(plain.attributes.position.count, 65538);
  assert.deepEqual(panel.map((_, i) => plain.attributes.position.getX(65532 + i)), panel);

  add(panel[0]);
  assert.throws(() => batch.finish(), RangeError);
  for (const x of panel.slice(1)) add(x);
  const packed = batch.finish();
  assert.ok(packed.index.array instanceof Uint16Array);
  assert.deepEqual([...packed.index.array], panel);
  assert.equal(plain.attributes.position.getX(65531), 65531);
});
