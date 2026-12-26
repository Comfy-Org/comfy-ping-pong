import { Box3, BufferGeometry, Object3D, Vector3 } from 'three';

// A material batch often contains many consecutive triangles from the same
// block. Trim only its two ends so even overlapping surfaces stay in order.
// Interior gaps cost some triangles, but no extra draws or index uploads.
const PRIMITIVES = 512;

export function checkRangeSize(size = PRIMITIVES) {
  if (!Number.isSafeInteger(size) || size < 1) throw new RangeError('Invalid city chunk rangeSize');
}

/**
 * One static mesh or line-segment batch. Before attachment supply the
 * future parent matrix. Attached meshes use the installed world transform.
 * Use fixed vertex positions. The draw window belongs to this object alone,
 * even if another object uses the original geometry or its vertex buffers.
 */
export function staticRange(mesh, parentMatrix, rangeSize = PRIMITIVES) {
  checkRangeSize(rangeSize);
  const source = mesh.geometry;
  if (!(mesh.isMesh || mesh.isLineSegments) || mesh.children.length || mesh.isInstancedMesh ||
      mesh.isSkinnedMesh || mesh.isBatchedMesh || source.isInstancedBufferGeometry ||
      Array.isArray(mesh.material) || mesh.material.wireframe || mesh.material.displacementMap ||
      source.morphAttributes.position || !source.attributes.position) return;
  const { index, attributes, drawRange } = source;
  const position = attributes.position;
  const start = drawRange.start;
  const end = Math.min(start + drawRange.count, index ? index.count : position.count);
  const step = rangeSize * (mesh.isLineSegments ? 2 : 3);
  if (end - start <= step) return;

  // Accumulate the chunk bounds here to avoid scanning the whole buffer twice.
  if (parentMatrix) mesh.updateWorldMatrix(false, false);
  const world = parentMatrix ? parentMatrix.clone().multiply(mesh.matrixWorld) : mesh.matrixWorld;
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

  // Narrow the union only during the matching camera or sun draw. Keep
  // the conservative range for other lights, passes and custom hooks.
  let watched, lo, hi;
  function beforeDraw(renderer, scene, camera) {
    if (watched?.camera && camera === watched.camera) trim(watched.view);
  }
  function afterDraw(renderer, scene, camera) {
    if (watched?.camera && camera === watched.camera) draw(lo, hi);
  }
  function beforeShadow(renderer, object, camera, lightCamera) {
    if (watched?.isSunDraw(camera, lightCamera)) trim(watched.sun.getFrustum());
  }
  function afterShadow(renderer, object, camera, lightCamera) {
    if (watched?.isSunDraw(camera, lightCamera)) draw(lo, hi);
  }
  function trim(frustum) {
    let first = lo, last = hi;
    while (first < last && !frustum.intersectsBox(boxes[first])) first++;
    while (last > first + 1 && !frustum.intersectsBox(boxes[last - 1])) last--;
    draw(first, last);
  }
  function draw(lo, hi) {
    const first = Math.min(end, start + lo * step);
    geometry.setDrawRange(first, Math.min(end, start + hi * step) - first);
  }
  function update(view, shadow, pass) {
    watched = shadow && pass;
    if (!view) {
      geometry.setDrawRange(start, drawRange.count);
      return true;
    }
    if (watched && mesh.onBeforeRender === Object3D.prototype.onBeforeRender &&
        mesh.onAfterRender === Object3D.prototype.onAfterRender) {
      mesh.onBeforeRender = beforeDraw;
      mesh.onAfterRender = afterDraw;
    }
    if (watched?.sun && mesh.onBeforeShadow === Object3D.prototype.onBeforeShadow &&
        mesh.onAfterShadow === Object3D.prototype.onAfterShadow) {
      mesh.onBeforeShadow = beforeShadow;
      mesh.onAfterShadow = afterShadow;
    }
    lo = 0;
    hi = boxes.length;
    while (lo < hi && outside(boxes[lo], view, shadow)) lo++;
    while (hi > lo + 1 && outside(boxes[hi - 1], view, shadow)) hi--;
    draw(lo, hi);
    return lo < hi;
  }
  return { bounds, geometry, update };
}

// Keep each attached tier intact, including nested transforms, draw order and
// initially hidden meshes. Only the chunk manager controls the root visibility.
export function installedRanges(root, select, rangeSize) {
  root.updateWorldMatrix(true, true);
  const batches = [];
  root.traverse(mesh => {
    if (mesh !== root && !mesh.visible) return;
    if (select && (!(mesh.isMesh || mesh.isLineSegments) || !select(mesh))) return;
    const range = staticRange(mesh, undefined, rangeSize);
    if (!range) return;
    mesh.geometry = range.geometry;
    batches.push({ mesh, range });
  });
  return (view, shadow, pass) => {
    for (const { mesh, range } of batches) {
      const visible = range.update(view, shadow, pass);
      if (mesh === root) return visible; // a leaf tier has no other batches
      mesh.visible = visible;
    }
    return true;
  };
}

function outside(box, view, shadow) {
  return !view.intersectsBox(box) && !shadow?.intersectsBox(box);
}
