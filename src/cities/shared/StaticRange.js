import { Box3, BufferAttribute, BufferGeometry, DynamicDrawUsage, Matrix4, Object3D, Vector3 } from 'three';
import { distanceToBox, levelAt, rangeMatcher, staticCornerIndices } from './DistanceLOD.js';
import { queueUpload, slotArray } from './BufferUpdates.js';
import { ALL_PLANES, clipMask, clipperFor, rejectingPlane, runBounds, transformedBounds } from './RunBounds.js';

// A material batch often contains many consecutive triangles from the same
// block. Trim only its two ends so even overlapping surfaces stay in order.
// Interior gaps cost some triangles, but no extra draws or index uploads.
const PRIMITIVES = 512;
// Limit exact plane tests to short runs, up to the twelve faces of a triangulated box.
const MAX_REFINED_FACES = 12;
const RANGES_PER_RUN = 16;
const RUNS_PER_BLOCK = 16;
const RANGES_PER_BLOCK = RANGES_PER_RUN * RUNS_PER_BLOCK;
// Split only across substantial gaps. For smaller batches a sixteenth
// of the draw can already be worth skipping, with a 10K triangle floor.
// Probe half a block at a time when a whole block could hide a costly gap.
const PAGE_RANGES = 8 * RANGES_PER_RUN;
const MAX_PAGE_GAP = 3 * 65536;
const MIN_PAGE_GAP = 3 * 10240;
const identity = new Matrix4();
const translation = new Matrix4();

function nextBoundary(group, size, stop, direction) {
  return direction > 0 ? Math.min(stop, (group + 1) * size) : Math.max(stop, group * size - 1);
}

// Consecutive frames and pass restores often share a draw window. Compare
// the live range so an index upload can still change what occupies it.
function setWindow(geometry, start, count) {
  const range = geometry.drawRange;
  if (range.start !== start || range.count !== count) geometry.setDrawRange(start, count);
}

function checkCount(size) {
  if (!Number.isSafeInteger(size) || size < 1) throw new RangeError('Invalid city chunk rangeSize');
}

export function checkRangeSize(size = PRIMITIVES) {
  if (Array.isArray(size) && size.length) {
    for (const n of size) checkCount(n);
  } else checkCount(size);
  return size;
}

/**
 * Record rangeSize counts for a mesh merged from an append-only list of
 * whole triangle geometries. Call finish after each site or fitting, then
 * pass sizes to CityChunks. Only the counts need to survive the merge.
 */
export function triangleRanges(geometries) {
  const sizes = [];
  let next = 0;
  function finish() {
    let triangles = 0;
    while (next < geometries.length) {
      const geometry = geometries[next++];
      triangles += (geometry.index?.count ?? geometry.attributes.position.count) / 3;
    }
    if (triangles) sizes.push(triangles);
  }
  return { sizes, finish };
}

/** Record site boundaries as triangles are appended to a single unindexed XYZ list. */
export function packedTriangleRanges(xyz) {
  const sizes = [];
  let start = 0;
  function finish() {
    const count = (xyz.length - start) / 9;
    if (count === 0) return;
    checkCount(count);
    sizes.push(count);
    start = xyz.length;
  }
  return { sizes, finish };
}

/**
 * Group consecutive triangles from packed XYZ positions for rangeSize.
 * Pass the optional index list in draw order for meshes with shared corners.
 * Compare first corners to the start of the run so a chain of
 * nearby faces can't stretch it indefinitely. Optionally cap dense runs
 * with maxTriangles. The radius is in local units and only chooses
 * boundaries. Culling still measures every vertex.
 */
export function nearbyTriangleRanges(xyz, radius, maxTriangles = Infinity, indices) {
  return nearbyRanges(xyz, indices ? 3 : 9, radius, maxTriangles, indices);
}

/**
 * CityChunks rangeSize callback for indexed or expanded surfaces.
 * splitDisconnected starts a new range when the next triangle shares
 * no corner with the current run. Use vertex IDs when indexed and a
 * bounded search for coincident positions on expanded surfaces. Keep
 * the original proximity cuts so a split can only tighten the bounds.
 */
export function meshTriangleRanges(radius, maxTriangles, { splitDisconnected = false } = {}) {
  return ({ geometry }) => {
    const sizes = nearbyTriangleRanges(geometry.attributes.position.array, radius, maxTriangles, geometry.index?.array);
    return splitDisconnected && sizes ? connectedTriangleRanges(geometry, sizes) : sizes;
  };
}

/** Refine ordered triangle counts, retaining all existing layer and proximity cuts. */
export function connectedTriangleRanges({ attributes: { position }, index }, sizes) {
  // The temporary lookup only determines bounds. Leave expanded
  // attributes intact for per-range LOD, including UV and normal seams.
  const indices = index?.array ?? staticCornerIndices({ position }, Uint32Array, true, 3);
  if (!indices) return 1;

  // Stamp vertices with the run's first index (one-based). No sets
  // or per-part clearing, even for thousands of adjacent panels.
  const seen = new Uint32Array(position.count), runs = [];
  let start = 0;
  for (const size of sizes) {
    const end = start + size * 3;
    for (let i = start; i < end; i += 3) {
      const a = indices[i], b = indices[i + 1], c = indices[i + 2];
      if (i > start && seen[a] <= start && seen[b] <= start && seen[c] <= start) {
        runs.push((i - start) / 3);
        start = i;
      }
      seen[a] = seen[b] = seen[c] = start + 1;
    }
    runs.push((end - start) / 3);
    start = end;
  }
  return runs;
}

/**
 * Group whole, equal-sized parts in triangle order, optionally indexed. Compare
 * only the first corner of each part, then return triangle counts for
 * CityChunks. As with nearbyTriangleRanges, bounds include every vertex.
 */
export function nearbyPartRanges(xyz, { trianglesPerPart, radius, maxParts = Infinity }, indices) {
  checkCount(trianglesPerPart);
  const sizes = nearbyRanges(xyz, (indices ? 3 : 9) * trianglesPerPart, radius, maxParts, indices);
  if (!sizes) return;
  for (let i = 0; i < sizes.length; i++) sizes[i] *= trianglesPerPart;
  return sizes;
}

/** As above for LineSegments, counting pairs of endpoints in draw order. */
export function nearbySegmentRanges(xyz, radius, maxSegments = Infinity, indices) {
  return nearbyRanges(xyz, indices ? 2 : 6, radius, maxSegments, indices);
}

function nearbyRanges(xyz, stride, radius, maxCount, indices) {
  const length = indices ? indices.length : xyz.length;
  if (!Number.isFinite(radius) || radius <= 0 || xyz.length % 3 !== 0 || length % stride !== 0) {
    throw new RangeError('Expected complete XYZ primitives and a positive radius');
  }
  if (maxCount !== Infinity) checkCount(maxCount);
  if (!length) return; // An empty batch needs no rangeSize override.
  const sizes = [], limit = radius * radius, maxLength = maxCount * stride;
  let start = 0, anchor = indices ? indices[0] * 3 : 0;
  for (let i = stride; i < length; i += stride) {
    const corner = indices ? indices[i] * 3 : i;
    const dx = xyz[corner] - xyz[anchor];
    const dy = xyz[corner + 1] - xyz[anchor + 1];
    const dz = xyz[corner + 2] - xyz[anchor + 2];
    if (i - start < maxLength && dx * dx + dy * dy + dz * dz <= limit) continue;
    sizes.push((i - start) / stride);
    start = i;
    anchor = corner;
  }
  sizes.push((length - start) / stride);
  return sizes;
}

function eligible(mesh, allowPoints) {
  const source = mesh.geometry;
  return (mesh.isMesh || mesh.isLineSegments || (allowPoints && mesh.isPoints)) &&
    !mesh.children.length && !mesh.isInstancedMesh &&
    !mesh.isSkinnedMesh && !mesh.isBatchedMesh && !source.isInstancedBufferGeometry &&
    !Array.isArray(mesh.material) && !mesh.material.wireframe && !mesh.material.displacementMap &&
    !source.morphAttributes.position && !!source.attributes.position;
}

// An LOD owns the visibility of its entire subtree. Even a long batch
// with its own draw window must not re-enable a level on camera turns.
function visitStatic(root, visit) {
  if (root.isLOD) return;
  visit(root);
  for (const child of root.children) visitStatic(child, visit);
}

// Resolve callbacks before attaching any tier. An invalid size must not
// leave half a district installed or rewrite a sibling's geometry.
export function batchSizes(roots, select, size, result) {
  const sizes = new Map();
  for (const root of roots) if (root) visitStatic(root, mesh => {
    if ((mesh !== root && !mesh.visible) || !eligible(mesh, select)) return;
    const mode = select ? select(mesh) : true;
    if (!mode) return;
    const count = typeof size === 'function' ? size(mesh, result) : size;
    sizes.set(mesh, { size: checkRangeSize(count), mode });
  });
  return sizes;
}

function plainHooks(mesh) {
  return mesh.onBeforeRender === Object3D.prototype.onBeforeRender &&
    mesh.onAfterRender === Object3D.prototype.onAfterRender &&
    mesh.onBeforeShadow === Object3D.prototype.onBeforeShadow &&
    mesh.onAfterShadow === Object3D.prototype.onAfterShadow;
}

function canCullChild(mesh) {
  if (!mesh.frustumCulled || mesh.children.length || !plainHooks(mesh)) return false;
  // An LOD ancestor can own visibility even through intermediate groups.
  for (let parent = mesh.parent; parent; parent = parent.parent) if (parent.isLOD) return false;
  return true;
}

// A flat child can miss the view even when its sphere and siblings
// intersect. Cull the whole draw without taking a private geometry.
function wholeDraw(mesh, bounds) {
  let lastView, viewRevision, lightRevision, inView, inLight;
  return {
    bounds, geometry: mesh.geometry,
    update(view, shadow, pass) {
      if (!view) return true;
      // A moving light leaves the camera test valid. Manual views and
      // replacement watchers cannot share either result.
      const revision = pass?.view === view ? pass.viewRevision : undefined;
      if (revision === undefined || view !== lastView || revision !== viewRevision) {
        lastView = revision === undefined ? undefined : view;
        viewRevision = revision;
        inView = clipMask(view, bounds, ALL_PLANES, true) >= 0;
        lightRevision = undefined;
      }
      if (inView || !shadow || (pass?.castersOnly && !mesh.castShadow)) return inView;
      if (lightRevision === undefined || lightRevision !== pass?.visibilityRevision) {
        inLight = shadow.intersectsBox(bounds);
        lightRevision = pass?.visibilityRevision;
      }
      return inLight;
    },
  };
}

/**
 * One mesh, line-segment or point batch. Before attachment supply the
 * future parent matrix. Attached meshes use the installed world transform.
 * Keep vertices within the padded range boxes. The draw window belongs to this object alone,
 * even if another object uses the original geometry or its vertex buffers.
 */
export function staticRange(mesh, parentMatrix, rangeSize, compact = false, padding = 0,
    nested = false, allowPoints = false, rangeLOD, paged = false) {
  if (!eligible(mesh, allowPoints)) return;
  const source = mesh.geometry;
  const size = checkRangeSize(rangeSize);
  const { index, attributes, drawRange } = source;
  const position = attributes.position;
  const start = drawRange.start;
  const capacity = index ? index.count : position.count;
  const end = Math.min(start + drawRange.count, capacity);
  const stride = mesh.isPoints ? 1 : mesh.isLineSegments ? 2 : 3;
  const uneven = Array.isArray(size);
  const step = (uneven ? size[0] : size) * stride;
  // A lone root already has a chunk box. For short children, respect
  // explicit culling opt-outs and leave custom render hooks in control.
  const lod = stride === 3 && !index && !mesh.material.transparent && (end - start) % 3 === 0 ? rangeLOD : null;
  const single = end - start <= step && !(lod && end > start);
  if (single && (!nested || end <= start || !canCullChild(mesh))) return;

  // Reserve the start, one end per listed range and a possible unlisted
  // tail. A clipped draw cannot need more ranges than it has primitives.
  const offsets = uneven && !single
    ? slotArray(1 + Math.min(size.length + 1, Math.ceil((end - start) / stride)), end) : null;
  if (offsets) offsets[0] = start;

  if (parentMatrix) mesh.updateWorldMatrix(false, false);
  // Batches already in world space need neither composition nor an offset.
  const world = parentMatrix && !parentMatrix.equals(identity)
    ? parentMatrix.clone().multiply(mesh.matrixWorld) : mesh.matrixWorld;
  // Only the comparison matrix is scratch. Keep the offset local across
  // vertex reads, which may call back into range setup.
  const moved = !world.equals(identity);
  const translationOnly = !moved || world.equals(translation.copyPosition(world));
  const offset = moved && translationOnly ? new Vector3().setFromMatrixPosition(world) : null;
  // Choose the scan outside the vertex loop. Both packed paths read XYZ
  // directly, but only ordinary single-component indices can bypass getX.
  const indices = index && index.itemSize === 1 && !index.normalized &&
    index.getX === BufferAttribute.prototype.getX && index.array;
  const packed = position.itemSize === 3 && !position.normalized &&
    position.getX === BufferAttribute.prototype.getX && position.getY === BufferAttribute.prototype.getY &&
    position.getZ === BufferAttribute.prototype.getZ && position.array;
  const boxes = [];
  for (let first = start, stop; first < end; first = stop) {
    const box = new Box3();
    // Record exact draw boundaries only for uneven batches. Include any
    // unlisted tail so a short list can never drop source primitives.
    const length = offsets ? (size[boxes.length] ?? Infinity) * stride : step;
    stop = Math.min(first + length, end);
    if (offsets) offsets[boxes.length + 1] = stop;
    // Accumulate local extrema in scalars and write the box once per range.
    let minX = Infinity, minY = Infinity, minZ = Infinity;
    let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
    if (packed && !index) {
      for (let i = first * 3; i < stop * 3; i += 3) {
        const x = packed[i], y = packed[i + 1], z = packed[i + 2];
        minX = Math.min(minX, x);
        minY = Math.min(minY, y);
        minZ = Math.min(minZ, z);
        maxX = Math.max(maxX, x);
        maxY = Math.max(maxY, y);
        maxZ = Math.max(maxZ, z);
      }
    } else if (packed && indices) {
      for (let j = first; j < stop; j++) {
        const i = indices[j] * 3;
        const x = packed[i], y = packed[i + 1], z = packed[i + 2];
        minX = Math.min(minX, x);
        minY = Math.min(minY, y);
        minZ = Math.min(minZ, z);
        maxX = Math.max(maxX, x);
        maxY = Math.max(maxY, y);
        maxZ = Math.max(maxZ, z);
      }
    } else {
      for (let i = first; i < stop; i++) {
        const vertex = index ? index.getX(i) : i;
        const x = position.getX(vertex), y = position.getY(vertex), z = position.getZ(vertex);
        minX = Math.min(minX, x);
        minY = Math.min(minY, y);
        minZ = Math.min(minZ, z);
        maxX = Math.max(maxX, x);
        maxY = Math.max(maxY, y);
        maxZ = Math.max(maxZ, z);
      }
    }
    box.min.set(minX, minY, minZ);
    box.max.set(maxX, maxY, maxZ);
    if (!translationOnly) transformedBounds(box, world, box);
    else if (offset) box.translate(offset);
    if (padding) box.expandByScalar(padding);
    boxes.push(box);
  }

  if (single) return wholeDraw(mesh, boxes[0]);
  const geometry = new BufferGeometry();
  for (const [name, attr] of Object.entries(attributes)) geometry.setAttribute(name, attr);
  geometry.setIndex(index);
  geometry.boundingBox = source.boundingBox;
  geometry.boundingSphere = source.boundingSphere;
  setWindow(geometry, start, drawRange.count);
  // Each level covers every range, including the short final run. Use
  // the coarsest available boxes to get the same world-space extrema.
  const runSize = compact ? COMPACT_RUN : RANGES_PER_RUN;
  const blockSize = compact ? COMPACT_BLOCK : RANGES_PER_BLOCK;
  const groups = runBounds(boxes, runSize);
  const blocks = runBounds(groups, compact ? COMPACT_RUNS_PER_BLOCK : RUNS_PER_BLOCK);
  const bounds = new Box3();
  for (const box of blocks.length ? blocks : groups.length ? groups : boxes) bounds.union(box);
  const triangles = compact && (uneven || size <= MAX_REFINED_FACES) && stride === 3 && !padding && (end - start) % 3 === 0
    ? triangleTest(position, index, moved && world.clone()) : null;
  const pack = compact && compactDraw(geometry, { bounds, boxes, groups, blocks, offsets, triangles }, start, end, step, indices, lod);

  // A single material can draw disjoint sections of the same static index.
  // Keep small batches and meshes with custom pass hooks on the single draw.
  const pageGap = paged && Math.max(MIN_PAGE_GAP, Math.min(MAX_PAGE_GAP, (end - start) / 16));
  // When the average block fits inside the split threshold, probe a
  // whole block at once. Align even a clipped first page so each search
  // can reject its block without crossing into the next one.
  const blockPages = paged && (end - start) * blockSize <= pageGap * boxes.length;
  const pages = paged && boxes.length > PAGE_RANGES && end - start > pageGap &&
    mesh.isMesh && !mesh.material.transparent && plainHooks(mesh) ? [] : null;
  if (pages) {
    mesh.material = [mesh.material];
    geometry.addGroup(start, end - start, 0);
  }

  // Narrow the union only during the matching camera or sun draw. Keep
  // the conservative range for other lights, passes and custom hooks.
  let watched, lo, hi, firstInView, lastInView, extended;
  let preparedView, preparedRevision, hadShadow, cameraLo, cameraHi;
  let sunLo, sunHi, sunRevision;
  // The camera and light often reject a row of boxes on different planes.
  // Keep their search hints separate from each other and the per-pass trim.
  let cameraHit, cameraPlane = 0, shadowPlane = 0, preferredPlane = 0;
  function hit(box, view, shadow) {
    if (shadow) {
      const cameraMiss = rejectingPlane(view, box, cameraPlane);
      cameraHit = cameraMiss < 0;
      if (cameraHit) return true;
      cameraPlane = cameraMiss;
      const shadowMiss = rejectingPlane(shadow, box, shadowPlane);
      if (shadowMiss < 0) return true;
      shadowPlane = shadowMiss;
      return false;
    }
    // Adjacent ranges often lie beyond the same edge. Reuse only the
    // test order, never a visibility result from an earlier light pose.
    const plane = rejectingPlane(view, box, preferredPlane);
    if (plane < 0) return true;
    preferredPlane = plane;
    return false;
  }
  function beforeDraw(renderer, scene, camera, geometry, material, group) {
    if (!watched?.camera || camera !== watched.camera) return;
    if (pages && group) trimPage(renderer, group, watched.view);
    else trim(renderer, watched.view, firstInView, lastInView);
  }
  function afterDraw(renderer, scene, camera) {
    if (watched?.camera && camera === watched.camera) restore();
  }
  function beforeShadow(renderer, object, camera, lightCamera, geometry, material, group) {
    if (!watched?.isSunDraw(camera, lightCamera)) return;
    const frustum = watched.sun.getFrustum();
    if (pages && group) trimPage(renderer, group, frustum);
    else trim(renderer, frustum);
  }
  function afterShadow(renderer, object, camera, lightCamera) {
    if (watched?.isSunDraw(camera, lightCamera)) restore();
  }
  function restore() {
    if (extended) {
      extended.count = boundary(extended.last) - extended.start;
      extended = undefined;
    }
    draw(lo, hi);
  }
  // Search in either direction up to (but excluding) stop. A per-pass
  // search can start or end inside a group, so clip skips to that window.
  function seek(i, stop, direction, view, shadow, endpointHit) {
    // A visible endpoint needs only one test, even for very long batches.
    if (i === stop || (endpointHit ?? hit(boxes[i], view, shadow))) return i;
    i += direction;
    let blockEnd = i;
    while (i !== stop) {
      const group = Math.floor(i / runSize);
      const next = nextBoundary(group, runSize, stop, direction);
      // A clipped window can leave just one run in a block or one range
      // in a run. The parent test cannot save any work in either case.
      if (blocks.length && i === blockEnd) {
        const block = Math.floor(i / blockSize);
        blockEnd = nextBoundary(block, blockSize, stop, direction);
        if (blockEnd !== next && !hit(blocks[block], view, shadow)) {
          i = blockEnd;
          continue;
        }
      }
      if (groups.length && next !== i + direction && !hit(groups[group], view, shadow)) {
        i = next;
        continue;
      }
      while (i !== next) {
        if (hit(boxes[i], view, shadow)) return i;
        i += direction;
      }
    }
    return stop;
  }
  // Probe the ends of each block, then combine neighbors when the gap
  // is too small to justify a separate draw. Reuse the same group records
  // as the camera moves. Three intersects each with the live drawRange.
  function boundary(i) {
    if (pack) return pack.boundary(i);
    return offsets ? offsets[i] : Math.min(end, start + i * step);
  }
  // A split in one pass needn't break a shorter span in the other.
  // Dense pages still bridge at most one default batch.
  function joins(last, first, gap) {
    return last && first !== undefined && boundary(first) - boundary(last) <= (blockPages ? gap : 3 * PRIMITIVES);
  }
  function splitPages(view, shadow) {
    const draws = geometry.groups;
    draws.length = 0;
    // A continuous run in one pass can cover a long hole in the other.
    // Only count a pass towards the cost of a split if it draws on both
    // sides. With no per-pass hooks, only gaps in the union save work.
    const sun = watched?.sun && shadow;
    const combined = sun ? null : shadow;
    // For aligned blocks, split each pass independently. Divide the
    // same total threshold in a 3:5 ratio, requiring a larger skip for
    // cheaper depth draws. Dense pages retain the joint 1:2 test.
    const separate = sun && blockPages;
    const viewGap = separate ? 9 * pageGap / 8 : pageGap;
    const sunGap = sun ? 3 * pageGap - viewGap : pageGap;
    let page;
    for (let i = lo, stop; i < hi; i = stop) {
      stop = blockPages
        ? nextBoundary(Math.floor(i / blockSize), blockSize, hi, 1)
        : Math.min(hi, i + PAGE_RANGES);
      const viewFirst = seek(i, stop, 1, view, combined);
      const sunFirst = sun ? seek(i, stop, 1, sun, null) : stop;
      const first = Math.min(viewFirst, sunFirst);
      if (first === stop) continue;
      const viewLast = viewFirst < stop ? seek(stop - 1, viewFirst, -1, view, combined) + 1 : i;
      const sunLast = sunFirst < stop ? seek(stop - 1, sunFirst, -1, sun, null) + 1 : i;
      const from = boundary(first);
      const viewSaving = viewFirst < stop && page?.viewLast ? boundary(viewFirst) - boundary(page.viewLast) - viewGap : 0;
      const sunSaving = sunFirst < stop && page?.sunLast ? boundary(sunFirst) - boundary(page.sunLast) - sunGap : 0;
      if (!page || (separate ? viewSaving > 0 || sunSaving > 0
        : from - boundary(page.last) >= sunGap || viewSaving + sunSaving > 0)) {
        page = pages[draws.length] ??= { materialIndex: 0 };
        page.first = first;
        page.start = from;
        draws.push(page);
        page.viewFirst = page.sunFirst = undefined;
        page.viewLast = page.sunLast = 0;
      }
      if (viewFirst < stop) {
        page.viewFirst ??= viewFirst;
        page.viewLast = viewLast;
      }
      if (sunFirst < stop) {
        page.sunFirst ??= sunFirst;
        page.sunLast = sunLast;
      }
      page.last = Math.max(viewLast, sunLast);
      page.count = boundary(page.last) - page.start;
    }
    // A gap in one pass may split a continuous span in the other.
    // Join nearby spans backwards so a chain uses its first draw.
    // Keep the original page limits for other lights and camera passes.
    if (sun) for (let i = draws.length - 1; i > 0; i--) {
      const left = draws[i - 1], right = draws[i];
      if (joins(left.viewLast, right.viewFirst, viewGap)) {
        left.viewLast = right.viewLast;
        right.viewFirst = undefined;
      }
      if (joins(left.sunLast, right.sunFirst, sunGap)) {
        left.sunLast = right.sunLast;
        right.sunFirst = undefined;
      }
    }
  }
  function trimPage(renderer, page, frustum) {
    // The split already measured both spans. A light that moved after
    // scene preparation still needs a fresh search within the union.
    if (watched.sun && preparedView) {
      const camera = frustum === preparedView;
      if (camera || watched.matchesSun(frustum)) {
        const first = camera ? page.viewFirst : page.sunFirst;
        if (first === undefined) return emptyDraw(renderer, page.first === lo ? hi : lo);
        const last = camera ? page.viewLast : page.sunLast;
        // Three intersects the pass window with the material group.
        // Extend that group for this draw only, then restore the union.
        if (last > page.last) {
          extended = page;
          page.count = boundary(last) - page.start;
        }
        return draw(first, last);
      }
    }
    const first = seek(page.first, page.last, 1, frustum, null);
    if (first === page.last) {
      return emptyDraw(renderer, page.first === lo ? hi : lo);
    }
    draw(first, seek(page.last - 1, first, -1, frustum, null) + 1);
  }
  // One frustum's saved span is already part of the union. Only the
  // other frustum can extend it. An empty span leaves both ends open.
  function extend(frustum, first, last) {
    const empty = first === last;
    lo = seek(0, empty ? boxes.length : first, 1, frustum, null);
    hi = lo === boxes.length ? lo : seek(boxes.length - 1, empty ? lo : last - 1, -1, frustum, null) + 1;
  }
  function trim(renderer, frustum, startHit, endHit) {
    if (startHit && endHit) return;
    // Three can move the light after the scene update. Only use a saved
    // shadow cut when the live planes still match the union's snapshot.
    const cacheCamera = preparedView && frustum === preparedView;
    if (cacheCamera && cameraLo !== undefined) return drawCut(renderer, cameraLo, cameraHi);
    const cacheSun = preparedView && !cacheCamera && watched.visibilityRevision === preparedRevision;
    if (cacheSun && sunLo !== undefined && watched.matchesSun(frustum)) return drawCut(renderer, sunLo, sunHi);
    const first = seek(lo, hi, 1, frustum, null, startHit);
    const last = first === hi ? hi : seek(hi - 1, first, -1, frustum, null, endHit) + 1;
    if (cacheCamera) {
      cameraLo = first;
      cameraHi = last;
    } else if (cacheSun && sunLo === undefined && (first > lo || last < hi) && watched.matchesSun?.(frustum)) {
      // A full draw needs only its two endpoint tests on the next pass.
      sunLo = first;
      sunHi = last;
      sunRevision = watched.sunRevision;
    }
    drawCut(renderer, first, last);
  }
  function emptyDraw(renderer, edge) {
    // Three's WebGL renderer submits a zero-length draw at the buffer
    // edge. A window strictly beyond the buffer has no intersection, so
    // it returns before binding attributes or issuing a draw. The union
    // is restored after the pass, including for a single clipped page.
    setWindow(geometry, renderer?.isWebGLRenderer ? capacity + 1 : boundary(edge), 0);
  }
  function drawCut(renderer, first, last) {
    if (first !== last) {
      draw(first, last);
      // A moved light can land entirely inside a gap removed at update.
      if (geometry.drawRange.count) return;
    }
    emptyDraw(renderer, hi);
  }
  function draw(lo, hi) {
    const first = boundary(lo);
    setWindow(geometry, first, boundary(hi) - first);
  }
  function update(view, shadow, pass, camera) {
    // A mixed group can contain both a solid frame and non-casting glass.
    if (pass?.castersOnly && !mesh.castShadow) shadow = null;
    watched = view && shadow && pass;
    if (pack && !watched) {
      preparedView = undefined;
      return pack.update(view, shadow, pass, camera);
    }
    if (!view) {
      preparedView = undefined;
      if (pages) {
        geometry.clearGroups();
        geometry.addGroup(start, end - start, 0);
      }
      setWindow(geometry, start, drawRange.count);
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
    // Changing castShadow or the shadow map type can switch a mesh between
    // camera-only and union draws even when both frustums stay fixed.
    const revision = pass?.view === view ? (shadow ? pass.visibilityRevision : pass.viewRevision) : undefined;
    if (pack) {
      // Search in source order, then translate each pass's endpoints
      // into the shared compact index. Other passes see the full union.
      lo = 0;
      hi = boxes.length;
      if (revision === undefined || view !== preparedView || revision !== preparedRevision) {
        cameraLo = sunLo = undefined;
        preparedView = view;
        preparedRevision = revision;
      }
      return pack.update(view, shadow, pass, camera);
    }
    if (revision === undefined || view !== preparedView || revision !== preparedRevision || !!shadow !== hadShadow) {
      // Each cut stays inside the new union when only the other view moves.
      // Only shadow unions store visibilityRevision.
      const sameCamera = hadShadow && view === preparedView && preparedRevision >= pass?.cameraChangedAt;
      if (!sameCamera) cameraLo = undefined;
      else if (cameraLo === undefined && (lo === hi || (firstInView && lastInView))) {
        // No camera trim ran for an empty union or one whose endpoints
        // both hit the camera. The previous union is the exact camera span.
        cameraLo = lo;
        cameraHi = hi;
      }
      if (sunRevision === undefined || sunRevision !== watched?.sunRevision || view !== preparedView) sunLo = undefined;
      if (sunLo !== undefined) {
        extend(view, sunLo, sunHi);
        // Leave untested shadow endpoints for the camera draw.
        firstInView = sunLo === sunHi || lo < sunLo ? true : undefined;
        lastInView = sunLo === sunHi || hi > sunHi ? true : undefined;
      } else if (shadow && cameraLo !== undefined) {
        extend(shadow, cameraLo, cameraHi);
        firstInView = cameraLo < cameraHi && lo === cameraLo;
        lastInView = cameraLo < cameraHi && hi === cameraHi;
      } else {
        lo = seek(0, boxes.length, 1, view, shadow);
        firstInView = watched?.view === view ? cameraHit : undefined;
        hi = lo === boxes.length ? lo : seek(boxes.length - 1, lo, -1, view, shadow) + 1;
        lastInView = watched?.view === view ? cameraHit : undefined;
        // A single surviving range isn't tested again by the reverse search.
        if (hi === lo + 1) lastInView = firstInView;
      }
      // An empty union also proves the light missed every range. No shadow
      // draw will run to save that result. Otherwise the light owns the
      // full span when the camera missed both ends.
      const shadowEnds = hi > lo + 1 && firstInView === false && lastInView === false;
      if ((lo === hi || shadowEnds) && watched?.sunRevision !== undefined) {
        sunLo = lo;
        sunHi = hi;
        sunRevision = watched.sunRevision;
      }
      if (pages) splitPages(view, shadow);
      preparedView = revision === undefined ? undefined : view;
      preparedRevision = revision;
      hadShadow = !!shadow;
    }
    draw(lo, hi);
    return lo < hi;
  }
  return { bounds, geometry, update };
}

// Keep each attached tier intact, including nested transforms, draw order and
// initially hidden meshes. Only the chunk manager controls the root visibility.
export function installedRanges(root, select, rangeSize, compact, padding, worldReady = false, rangeLOD, paged = false) {
  if (!worldReady) root.updateWorldMatrix(true, true);
  const batches = [];
  const perMesh = rangeSize instanceof Map;
  visitStatic(root, mesh => {
    if (mesh !== root && !mesh.visible) return;
    // Transparent instances cannot be repacked. A caller-supplied local
    // box can enclose the full animation without touching any live buffer.
    if (mesh.isInstancedMesh) {
      if (mesh !== root && select && mesh.material.transparent && mesh.boundingBox &&
          canCullChild(mesh) && select(mesh) === 'bounds') {
        const box = transformedBounds(mesh.boundingBox, mesh.matrixWorld);
        batches.push({ mesh, range: wholeDraw(mesh, box) });
      }
      return;
    }
    const batch = perMesh ? rangeSize.get(mesh) : null;
    if (perMesh && !batch) return;
    const margin = padding instanceof Map ? padding.get(mesh) : padding;
    const pack = compact || batch?.mode === 'compactUnion';
    const range = staticRange(mesh, undefined, batch?.size ?? rangeSize, pack, margin, mesh !== root, !!select, rangeLOD, paged);
    if (!range) return;
    mesh.geometry = range.geometry;
    batches.push({ mesh, range });
  });
  // Short roots and fully filtered groups need only chunk visibility.
  if (!batches.length) return;
  // Only leaves qualify for ranges. A root batch is always the sole
  // batch, and the chunk manager applies its visibility directly.
  if (batches[0].mesh === root) return batches[0].range.update;
  return (view, shadow, pass, position) => {
    for (const { mesh, range } of batches) {
      const visible = range.update(view, shadow, pass, position);
      if (mesh.visible !== visible) mesh.visible = visible;
    }
    return true;
  };
}

// Compaction visits interior gaps as well as the ends. Smaller groups
// keep a single crossing range from forcing tests across a long stretch.
const COMPACT_RUN = 8;
const COMPACT_RUNS_PER_BLOCK = 8;
const COMPACT_BLOCK = COMPACT_RUN * COMPACT_RUNS_PER_BLOCK;

// Hysteresis belongs to source ranges, even as they change draw slots.
// Cache each remap only on first use. A null match keeps identity indices.
function rangeTiers(geometry, boxes, ArrayType, lod) {
  const match = rangeMatcher(geometry, ArrayType);
  if (!match) return;
  const previous = new Array(boxes.length);
  // With equal thresholds both boundaries cross together in either
  // direction. Only the wide search runs, so one cache suffices here too.
  const outer = lod.farAt === undefined ? 1 : 2;
  const mid = new Array(boxes.length), far = lod.farAt > lod.midAt ? new Array(boxes.length) : mid;
  const radius = (lod.farAt ?? lod.midAt) + lod.hysteresis;
  return {
    slots: new Array(boxes.length).fill(null),
    // Beyond the outward boundary every child selects the same tier,
    // even if it was previously near. Only visible cuts record the move.
    beyond(box, position, y) {
      return distanceToBox(box, position, y, radius) > radius;
    },
    indices(i, first, length, position, y, beyond) {
      // A lone face has no previous corners. A miss in the widest
      // search also rules out any reuse in the adjacent-face tier.
      if (length === 3 || far[i] === null) return null;
      const level = beyond ? outer
        : levelAt(distanceToBox(boxes[i], position, y, radius), previous[i], lod);
      previous[i] = level;
      if (!level) return null;
      const cache = level === 1 ? mid : far;
      if (cache[i] === undefined) {
        const remap = match(first, length, level);
        const other = level === 1 ? far[i] : mid[i];
        // On many runs the wider search finds no extra matches. Compare
        // once, then equal references also skip uploads on tier changes.
        cache[i] = remap && other && sameIndices(remap, other) ? other : remap;
      }
      return cache[i];
    },
  };
}

// Both searches preserve the source range's exact length.
function sameIndices(a, b) {
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
  return true;
}

// Each half of the mask carries one frustum's unresolved planes. A
// missing half means that frustum rejected the parent. Either frustum
// containing a whole run is enough to accept all of its descendants.
const UNION_PLANES = ALL_PLANES | (ALL_PLANES << 6);
function clipUnion(view, box, mask, leaf, _hint, shadow) {
  const camera = mask & ALL_PLANES, light = mask >> 6;
  const a = camera ? clipMask(view, box, camera, leaf) : -1;
  if (a === 0 || (leaf && a > 0)) return a;
  const b = light ? clipMask(shadow, box, light, leaf) : -1;
  if (b === 0) return 0;
  return (Math.max(0, a) | (Math.max(0, b) << 6)) || -1;
}

// A slanted face or panel can miss a plane even when its box spans it.
// Clear each plane as soon as any corner reaches it. A crossing can be
// visible without any single corner lying inside the entire frustum.
function triangleTest(position, index, world) {
  const point = new Vector3();
  return (view, mask, first, length) => {
    for (let i = first; i < first + length && mask; i++) {
      point.fromBufferAttribute(position, index ? index.getX(i) : i);
      if (world) point.applyMatrix4(world);
      for (let bits = mask; bits; bits &= bits - 1) {
        const bit = bits & -bits;
        if (view.planes[31 - Math.clz32(bit)].distanceToPoint(point) >= 0) mask ^= bit;
      }
    }
    return !mask;
  };
}

// Keep one private index and reuse its unchanged slots, including after
// a short draw. A shared camera and light index keeps source order.
function compactDraw(geometry, { bounds, boxes, groups, blocks, offsets: boundaries, triangles }, start, end, step, indices, lod) {
  const { index, attributes: { position }, drawRange: { count } } = geometry;
  const ArrayType = position.count > 65535 ? Uint32Array : Uint16Array;
  const tiers = lod && rangeTiers(geometry, boxes, ArrayType, lod);
  // Keep the original indices available for restoring displaced ranges.
  const source = indices || (index && ArrayType.from({ length: index.count }, (_, i) => index.getX(i)));
  const data = new ArrayType(source ?? position.count);
  if (!source) for (let i = 0; i < data.length; i++) data[i] = i;
  const packed = new BufferAttribute(data, 1).setUsage(DynamicDrawUsage);
  geometry.setIndex(packed);
  // For uniform sizes only the final source range can be short.
  const tail = boxes.length - 1, tailLength = end - (start + tail * step);
  // A run starting at the final range needs only the leaf test.
  const groupLimit = groups.length ? tail : 0;
  // Until a range moves, every slot has zero skipped ranges before it.
  // Hidden batches and draws of an unchanged prefix need no tracking.
  let offsets, runs;
  // With uneven ranges, changing an earlier slot can move a later one
  // even when it still holds the same source ID.
  let destinations, validSlots = boxes.length;
  // Tiered ranges also depend on camera position.
  // A manual update or reset must invalidate the previous packed order.
  let packedView, packedShadow, packedRevision, packedCount, packedSlots;

  // Slot + skipped ranges is the original source range. Find the first
  // retained slot at or beyond a cut, including cuts in a removed gap.
  function boundary(i) {
    if (!i) return start;
    if (i === boxes.length) return start + packedCount;
    let low = 0, high = packedSlots;
    while (low < high) {
      const mid = (low + high) >>> 1;
      if (mid + (offsets?.[mid] ?? 0) < i) low = mid + 1;
      else high = mid;
    }
    if (low === packedSlots) return start + packedCount;
    return destinations?.[low] ?? boundaries?.[low] ?? start + low * step;
  }

  function update(view, shadow, pass, camera) {
    const revision = view && pass?.view === view
      ? (shadow ? pass.visibilityRevision : tiers ? pass.cameraChangedAt : pass.viewRevision) : undefined;
    if (revision !== undefined && view === packedView && shadow === packedShadow && revision === packedRevision) {
      setWindow(geometry, start, packedCount);
      return packedCount > 0;
    }
    const y = tiers && lod.includeHeight && Number.isFinite(camera.y) ? camera.y : null;
    const clip = shadow ? clipUnion : clipperFor(view);
    const planes = shadow ? UNION_PLANES : ALL_PLANES;
    const refine = !shadow && clip !== clipMask && triangles;
    // A clipped run can end on a different edge than its neighboring
    // blocks. Keep each level's plane hint local to this traversal.
    let blockHint = 0, runHint = 0, rangeHint = 0;
    let slot = 0, next = start, first, last;
    // A single light box often contains an entire facade. Resolve both
    // sets of planes up front even for smaller multi-run caster batches.
    const testBatch = shadow ? groups.length : blocks.length > COMPACT_RUNS_PER_BLOCK;
    const batchMask = !view ? 0 : testBatch ? clip(view, bounds, planes, false, 0, shadow) : planes;
    const limit = batchMask < 0 ? 0 : boxes.length;
    const batchBeyond = tiers && limit > 1 && tiers.beyond(bounds, camera, y);
    // A wide view can contain the whole batch while only a few blocks
    // are near enough to need individual distance checks.
    const checkBlocks = blocks.length && (batchMask || (tiers && !batchBeyond));
    let blockMask = batchMask, beyond = batchBeyond;
    for (let base = 0, stop; base < limit; base = stop) {
      if (checkBlocks && base % COMPACT_BLOCK === 0) {
        // A final block with only one run has the same bounds as that
        // run. Inherit the batch planes, never the previous block's mask.
        blockMask = batchMask && base + COMPACT_RUN < limit
          ? clip(view, blocks[base / COMPACT_BLOCK], batchMask, false, blockHint, shadow) : batchMask;
        if (blockMask < 0) {
          blockHint = -blockMask;
          stop = base + COMPACT_BLOCK;
          continue;
        }
        if (tiers && !batchBeyond) beyond = tiers.beyond(blocks[base / COMPACT_BLOCK], camera, y);
      }
      // A contained batch with no remaining tier checks is one ordered run.
      stop = batchMask || checkBlocks ? Math.min(base + (blockMask ? COMPACT_RUN : COMPACT_BLOCK), limit) : limit;
      const mask = blockMask && base < groupLimit
        ? clip(view, groups[base / COMPACT_RUN], blockMask, false, runHint, shadow) : blockMask;
      if (mask < 0) {
        runHint = -mask;
        continue;
      }
      if (!mask && !tiers) {
        // Within the last packed prefix, skipped counts never decrease.
        // Equal skips at both ends prove the whole run is still in order.
        // Uneven predecessors can also move its destination without changing IDs.
        const after = slot + (stop - base), skipped = base - slot;
        if (after <= validSlots && (offsets?.[slot] ?? 0) === skipped &&
            (offsets?.[after - 1] ?? 0) === skipped && (!destinations || destinations[slot] === next)) {
          next += boundaries ? boundaries[stop] - boundaries[base]
            : Math.min(end - start, stop * step) - base * step;
          slot = after;
          continue;
        }
      }
      for (let i = base; i < stop; i++) {
        if (mask) {
          const hit = clip(view, boxes[i], mask, true, rangeHint, shadow);
          if (hit < 0) {
            rangeHint = -hit;
            continue;
          }
        }
        const from = boundaries ? boundaries[i] : start + i * step;
        const length = boundaries ? boundaries[i + 1] - from : i === tail ? tailLength : step;
        // Use original offsets even after earlier ranges have moved.
        if (mask && refine && length <= MAX_REFINED_FACES * 3 && !refine(view, mask, from, length)) continue;
        const skipped = i - slot;
        const remap = tiers && tiers.indices(i, from, length, camera, y, beyond);
        if ((tiers && tiers.slots[slot] !== remap) || (offsets?.[slot] ?? 0) !== skipped ||
            (destinations && (slot >= validSlots || destinations[slot] !== next))) {
          if (!offsets) {
            offsets = slotArray(boxes.length);
            if (source) runs = new Array(boxes.length);
            if (boundaries) destinations = boundaries.slice(0, boxes.length);
          }
          offsets[slot] = skipped;
          if (destinations) destinations[slot] = next;
          if (tiers) tiers.slots[slot] = remap;
          if (remap) data.set(remap, next);
          else if (runs) {
            // Cache a view only on the first bulk copy of this source range.
            runs[i] ??= source.subarray(from, from + length);
            data.set(runs[i], next);
          } else {
            for (let j = 0; j < length; j++) data[next + j] = from + j;
          }
          // Destination slots increase even when there are source gaps.
          first ??= next;
          last = next + length;
        }
        slot++;
        next += length;
      }
    }
    if (first !== undefined) {
      // A shorter draw can leave stale, out-of-order IDs beyond its prefix.
      validSlots = slot;
      queueUpload(packed, first, last);
    }
    packedView = revision === undefined ? undefined : view;
    packedShadow = revision === undefined ? undefined : shadow;
    packedRevision = revision;
    packedCount = view ? next - start : count;
    packedSlots = slot;
    setWindow(geometry, start, packedCount);
    return slot > 0;
  }
  return { update, boundary };
}
