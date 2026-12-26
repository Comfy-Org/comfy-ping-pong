import { Box3, BufferGeometry, Vector3 } from 'three';

// A material batch often contains many consecutive triangles from the same
// block. Trim only its two ends so even overlapping surfaces stay in order.
// Interior gaps cost some triangles, but no extra draws or index uploads.
const PRIMITIVES = 512;

/**
 * One static mesh or line-segment batch, before attachment. Use only with
 * fixed vertex positions. The draw window belongs to this object alone,
 * even if another object uses the original geometry or its vertex buffers.
 */
export function staticRange(mesh, parentMatrix) {
  const source = mesh.geometry;
  if (!(mesh.isMesh || mesh.isLineSegments) || mesh.children.length || mesh.isInstancedMesh ||
      mesh.isSkinnedMesh || mesh.isBatchedMesh || source.isInstancedBufferGeometry ||
      Array.isArray(mesh.material) || mesh.material.wireframe || mesh.material.displacementMap ||
      source.morphAttributes.position || !source.attributes.position) return;
  const { index, attributes, drawRange } = source;
  const position = attributes.position;
  const start = drawRange.start;
  const end = Math.min(start + drawRange.count, index ? index.count : position.count);
  const step = PRIMITIVES * (mesh.isLineSegments ? 2 : 3);
  if (end - start <= step) return;

  // Accumulate the chunk bounds here to avoid scanning the whole buffer twice.
  mesh.updateWorldMatrix(false, false);
  const world = parentMatrix.clone().multiply(mesh.matrixWorld);
  const bounds = new Box3(), boxes = [], point = new Vector3();
  for (let first = start; first < end; first += step) {
    const box = new Box3(), stop = Math.min(first + step, end);
    for (let i = first; i < stop; i++) {
      box.expandByPoint(point.fromBufferAttribute(position, index ? index.getX(i) : i));
    }
    boxes.push(box.applyMatrix4(world));
    bounds.union(box);
  }

  const geometry = new BufferGeometry();
  for (const [name, attr] of Object.entries(attributes)) geometry.setAttribute(name, attr);
  geometry.setIndex(index);
  geometry.boundingBox = source.boundingBox;
  geometry.boundingSphere = source.boundingSphere;
  geometry.setDrawRange(start, drawRange.count);

  function update(view, shadow) {
    if (!view) return geometry.setDrawRange(start, drawRange.count);
    let lo = 0, hi = boxes.length;
    while (lo < hi && outside(boxes[lo], view, shadow)) lo++;
    while (hi > lo + 1 && outside(boxes[hi - 1], view, shadow)) hi--;
    const first = Math.min(end, start + lo * step);
    geometry.setDrawRange(first, Math.min(end, start + hi * step) - first);
  }
  return { bounds, geometry, update };
}

function outside(box, view, shadow) {
  return !view.intersectsBox(box) && !shadow?.intersectsBox(box);
}
