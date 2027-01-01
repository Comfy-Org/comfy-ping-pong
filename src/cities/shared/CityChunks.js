import { Box3, Frustum, Matrix4, Vector3, VSMShadowMap } from 'three';
import { chunkTierMargin, levelAt, validDistantReturn } from './DistanceLOD.js';
import { rejectingPlane, runBounds } from './RunBounds.js';
import { staticInstances } from './StaticInstances.js';
import { batchSizes, checkRangeSize, installedRanges, staticRange } from './StaticRange.js';

const validDistance = value => Number.isFinite(value) && value >= 0;

// Instance and range tiers both start at mid and may stop there.
function validMeshLOD(lod) {
  const { midAt, farAt, distantAt = farAt, hysteresis, returnHysteresis = 0 } = lod;
  const hasFar = 'farAt' in lod || distantAt !== undefined;
  return [midAt, hysteresis, returnHysteresis].every(validDistance) && returnHysteresis <= midAt &&
    (!hasFar || validDistance(farAt) && validDistance(distantAt) && midAt <= farAt && farAt <= distantAt);
}

/** Min/max pairs in street-plan order. Omit heights to inherit the layer elevation. */
export function chunkBounds(minX, maxX, minZ, maxZ, minY, maxY) {
  const bounds = { minX, maxX, minZ, maxZ };
  if (minY !== undefined) bounds.minY = minY;
  if (maxY !== undefined) bounds.maxY = maxY;
  return bounds;
}

// Ground paint is ordered in XZ even on a slope. Round both layers to
// the precision used by the GPU before testing for edge contacts.
function groundBox(xyz, i, box, point, end = i + 9) {
  box.makeEmpty();
  for (let j = i; j < end; j += 3) {
    box.expandByPoint(point.set(Math.fround(xyz[j]), 0, Math.fround(xyz[j + 2])));
  }
  return box;
}

// A scattered layer's manifest can cover the entire city. Use the same
// hierarchy as range culling to skip gaps without scanning every triangle.
function groundFootprint(xyz) {
  if (!Number.isInteger(xyz.length / 9)) throw new Error('Invalid ground triangles');
  // Store one box per run. Only expand individual faces on a hit.
  const runs = [], face = new Box3(), point = new Vector3(), size = 16;
  for (let i = 0; i < xyz.length; i += size * 9) {
    runs.push(groundBox(xyz, i, new Box3(), point, Math.min(i + size * 9, xyz.length)));
  }
  const levels = [runs];
  while (levels.at(-1).length > size) levels.push(runBounds(levels.at(-1), size));
  function touches(box, level, start) {
    const boxes = levels[level]; // Below the last run, read the original faces.
    const end = Math.min(start + size, boxes ? boxes.length : xyz.length / 9);
    for (let i = start; i < end; i++) {
      if (!boxes) {
        if (box.intersectsBox(groundBox(xyz, i * 9, face, point))) return true;
      } else if (box.intersectsBox(boxes[i]) && touches(box, level - 1, i * size)) return true;
    }
    return false;
  }
  return box => touches(box, levels.length - 1, 0);
}

/**
 * One manifest per street, in world coordinates. The parent owns the meshes.
 * Use StagedCityChunks when every batch is declared up front. CityChunks
 * also supports attaching additional static groups after construction.
 *
 *   const chunks = new StagedCityChunks(parent, [{
 *     id: 'square', bounds: { minX: 0, maxX: 90, minZ: -50, maxZ: 10 },
 *     proxy: simpleBlock, load: () => import('./Square.js'),
 *     build: module => module.square(), // { group, mid?, far?, distant?, ...city data }
 *     loadWithin: 600, visibleWithin: 500, midAt: 100, farAt: 300, distantAt: 420, hysteresis: 10,
 *   }]);
 *   await chunks.preload(start);   // also useful before a camera cut
 *   chunks.update(camera.position); // each frame
 *
 * Chunk distances use the closest point of the XZ rectangle. Allow time to load
 * before detail is needed. The proxy can extend beyond loadWithin. Defaults
 * are full detail, unlimited reach and 5 units of outward hysteresis.
 * For a fourth tier, set a finite distantAt >= farAt and return a distant
 * group. Missing groups fall back to the next finer detail available.
 * Optional returnHysteresis (default 0, at most the nearest tier distance)
 * holds a coarser chunk tier that many units inside each threshold on approach.
 * It leaves first sight, loading, visibility and instanceLOD margins unchanged.
 * Loaded groups stay resident for backtracking. Keep collision data independent
 * of visibility. Supply minY/maxY too for optional camera + shadow frustum tests.
 * Pass { shareLoads: true } as the third constructor argument when load
 * functions are pure module imports. Entries using the same function share
 * one request per manifest, including retries. Builds stay independent.
 * For layers that never cast shadows, cameraOnly: true skips the sun test.
 * For static opaque instances, cullInstances: true also filters individual
 * instances against both frustums (see StaticInstances.js for constraints).
 * For small moving batches, cullInstances: 'moving' tests the live
 * instance boxes after the cell passes. It owns leaf InstancedMesh
 * visibility. Hide the parent to park a batch. Keep world matrices
 * current, bounds inside the cell, and handle pose and LOD externally.
 * With cullInstances: 'perPass', watch() also skips shadow-only instances
 * in the camera draw. Use for opaque batches with order-independent shadows.
 * With cullInstances: 'separate', leaf batches can also upload just the
 * directional light's matrices and matching instance colors for its shadow
 * pass. Use for heavy opaque meshes with order-independent shadows and
 * no custom draw hooks.
 * instanceLOD: { midAt: 80, farAt: 220, hysteresis: 12 } enables that filter
 * and lossless index tiers per batch (see DistanceLOD.js for constraints).
 * Omit farAt to remove only collapsed faces, skipping vertex reuse searches.
 * Optional instanceLOD.filter(mesh) selects batches once at installation.
 * Excluded meshes still use instance culling, with their original geometry.
 * Return 'mid' or 'far' to stop at that tier for just this batch. This
 * never enables a missing tier or changes the remaining hysteresis margins.
 * instanceLOD.returnHysteresis (default 0, at most midAt) holds compact
 * tiers that many units inside each threshold on approach. The outward
 * margin is still hysteresis. Neither margin affects the first selection.
 * Set instanceLOD.distantAt >= farAt for wider vertex reuse on long views.
 * For chunks and instanceLOD, distantReturnHysteresis optionally overrides
 * returnHysteresis only when approaching from the distant tier. Its return
 * distance must stay at or beyond farAt minus returnHysteresis.
 * A batch follows its nearest submitted instance to keep a single draw.
 * instanceLOD.includeHeight: true measures to the full world-space box when
 * the camera supplies Y. Loading and chunk visibility still use XZ.
 * cullRanges: true trims fixed Mesh and LineSegments batches in each tier.
 * For very large opaque meshes, cullRanges: 'paged' skips long interior
 * gaps in the existing buffer using extra draw groups. This keeps source
 * order and supports shadow casters without rewriting indices. Use only
 * with plain render hooks and a fixed material (wrapped in a one-item array).
 * Nested LOD objects retain control of their own levels and draw windows.
 * For scattered opaque casters, cullRanges: 'compactUnion' keeps one
 * ordered index for both passes. A watched camera and directional light
 * each trim their own ends without repacking. Use on modest batches where
 * skipping gaps pays for index uploads when either frustum moves.
 * For scattered cameraOnly layers, cullRanges: 'compact' skips interior
 * gaps too. It trades a dynamic index buffer for fewer submitted primitives.
 * For small layers of wide triangles, uniform rangeSize: 1 also tests
 * the three corners against camera planes that cross the range box.
 * Padded ranges, custom views and shadow unions retain box tests.
 * For either compact mode, rangeLOD: { midAt: 80, farAt: 220 } reuses exact
 * corners within each visible run of unindexed, opaque triangles. Camera
 * distance selects the tier even for runs visible only to the light. Omit
 * farAt for adjacent faces only, or set it equal to midAt to go straight
 * to the wider search. Both use one cache and inherit chunk hysteresis
 * defaults, with optional overrides and includeHeight.
 * As for staticMeshTiers, use only when shaders do not depend on vertex IDs.
 * Keep picking independent of face indices, which can change with the view.
 * rangeSize sets the number of triangles or segments per box (default 512).
 * A rangeSize(mesh, result) callback runs once per selected batch at installation.
 * The build result can supply range boundaries recorded during assembly.
 * Use a positive integer or undefined for the default. Both modes
 * also accept an array of positive counts in source order, starting at
 * drawRange.start. Any remaining primitives form one final range.
 * For mixed groups, cullRanges: mesh => ... selects batches once at
 * installation. Return 'compactUnion' for fixed batches that benefit from
 * skipping gaps, true for end trimming or false to leave a batch alone.
 * Only this explicit selector can opt Points into trimming,
 * with rangeSize counted in points. Keep visibility fixed. For bounded
 * motion, rangePadding expands each range's initial box in world units.
 * A rangePadding(mesh, result) callback runs once per selected batch. Include the full motion in
 * manifest bounds. addStatic expands its measured bounds automatically.
 * For a transparent InstancedMesh child, return 'bounds' from cullRanges
 * to test its whole draw without packing or changing instance order.
 * Supply a local mesh.boundingBox covering all motion before installation.
 * These batches skip rangeSize and rangePadding.
 */
export class StagedCityChunks {
  constructor(parent, manifest, { shareLoads = false } = {}) {
    this.parent = parent;
    this.chunks = new Map();
    this._instanceScratch = {};
    this._sunRevision = 0;
    // Share only the import, never a sibling's builder or temporary layout.
    // The last installation releases the request along with the loader.
    const sources = shareLoads && new Map();
    for (const entry of manifest) {
      const c = this._register(entry);
      if (sources) {
        if (!sources.has(c.load)) sources.set(c.load, { load: c.load });
        c.source = sources.get(c.load);
      }
    }
    this._manifestSize = this.chunks.size;
  }

  _register({ id, bounds, proxy, load, build, cullInstances, instanceLOD, cullRanges, rangeLOD, rangeSize, rangePadding = 0, cameraOnly = false,
    loadWithin = Infinity, visibleWithin = Infinity, midAt = Infinity, farAt = Infinity, distantAt,
    hysteresis = 5, returnHysteresis = 0, distantReturnHysteresis }, measuredBox) {
    const { minX, maxX, minZ, maxZ, minY, maxY } = bounds;
    const height = minY != null || maxY != null;
    const compact = cullRanges === 'compact' || cullRanges === 'compactUnion';
    if (!id || this.chunks.has(id) || ![minX, maxX, minZ, maxZ].every(Number.isFinite) ||
        minX > maxX || minZ > maxZ || (height && !(minY <= maxY)) || (cullRanges === 'compact' && !cameraOnly) ||
        (typeof rangePadding !== 'function' && !validDistance(rangePadding)) ||
        !validDistance(returnHysteresis) || returnHysteresis > Math.min(midAt, farAt) ||
        !validDistantReturn({ distantAt, farAt, returnHysteresis, distantReturnHysteresis }) ||
        ![loadWithin, visibleWithin, midAt, farAt, hysteresis].every(n => n >= 0) ||
        (midAt !== Infinity && midAt > farAt) ||
        (distantAt !== undefined && (!validDistance(distantAt) || !validDistance(farAt) || distantAt < farAt))) {
      throw new Error(`Invalid city chunk: ${id}`);
    }
    if (typeof rangeSize !== 'function') checkRangeSize(rangeSize);
    if (rangeLOD) {
      rangeLOD = { hysteresis, returnHysteresis, ...rangeLOD };
      if (!compact || rangeLOD.distantAt !== undefined || !validMeshLOD(rangeLOD)) {
        throw new Error(`Invalid range LOD: ${id}`);
      }
    }
    if (instanceLOD) {
      if (cullInstances === 'moving') throw new Error(`Static instance LOD on moving chunk: ${id}`);
      instanceLOD = { hysteresis, ...instanceLOD };
      if ((instanceLOD.filter !== undefined && typeof instanceLOD.filter !== 'function') ||
          !validMeshLOD(instanceLOD) || !validDistantReturn(instanceLOD)) {
        throw new Error(`Invalid instance LOD: ${id}`);
      }
    }
    // Static batches already own a world-space box. Only manifest bounds need converting.
    const box = measuredBox ?? (height && new Box3(new Vector3(minX, minY, minZ), new Vector3(maxX, maxY, maxZ)));
    const tiered = midAt !== Infinity || farAt !== Infinity;
    this.chunks.set(id, { id, bounds, proxy, load, build, box, cameraOnly, loadWithin, visibleWithin,
      midAt, farAt, distantAt, hysteresis, returnHysteresis, distantReturnHysteresis, tiered,
      anchor: tiered || visibleWithin !== Infinity ? { x: 0, z: 0, margin: 0, distance: 0 } : null,
      instanceLOD, moving: cullInstances === 'moving', perPass: cullInstances === 'perPass' || cullInstances === 'separate',
      separate: cullInstances === 'separate', instances: cullInstances || instanceLOD ? new Map() : null,
      ranges: cullRanges ? new Map() : null, rangeLOD, rangeSize, rangePadding,
      compact, paged: cullRanges === 'paged',
      rangeFilter: typeof cullRanges === 'function' ? cullRanges : null,
      cameraPlane: 0, inCamera: undefined, shadowPlane: 0, sunRevision: undefined, inSun: false,
      inRange: undefined, visible: true, shown: proxy });
    if (proxy) {
      proxy.userData.cityChunkRole = 'proxy';
      this.parent.add(proxy);
    }
    return this.chunks.get(id);
  }

  /**
   * Split a solid, unindexed ground layer around intervening paint chunks.
   * Append whole XYZ triangles in source order. Only the clear set may
   * move past those chunks. Test the XZ footprint at render precision,
   * keeping edge contacts and straddling faces in the original pass.
   * Each obstacle is a chunk ID or an unindexed XYZ layer for finer cuts.
   */
  partitionGround(xyz, obstacles, overlap, clear) {
    if (xyz.length % 9 || xyz === overlap || xyz === clear) throw new Error('Invalid ground triangles');
    const tests = obstacles.map(id => {
      if (Array.isArray(id) || ArrayBuffer.isView(id)) return groundFootprint(id);
      const b = this._requireChunk(id).bounds;
      return box => box.max.x >= b.minX && box.min.x <= b.maxX && box.max.z >= b.minZ && box.min.z <= b.maxZ;
    });
    const box = new Box3(), point = new Vector3();
    for (let i = 0; i < xyz.length; i += 9) {
      groundBox(xyz, i, box, point);
      const hit = tests.some(test => test(box));
      const out = hit ? overlap : clear;
      for (let j = i; j < i + 9; j++) out.push(xyz[j]);
    }
  }

  _requireChunk(id) {
    const c = this.chunks.get(id);
    if (!c) throw new Error(`Unknown city chunk: ${id}`);
    return c;
  }

  get(id) {
    return this.chunks.get(id)?.result;
  }

  // Map iteration starts in manifest order. Later addStatic entries are
  // already built, so stop before checking them or copying the whole map.
  _pending(select) {
    const wanted = [];
    let remaining = this._manifestSize;
    for (const c of this.chunks.values()) {
      if (remaining-- === 0) break;
      if (!c.result && (!select || select(c))) wanted.push(c);
    }
    return wanted;
  }

  /** Fetch code only, e.g. before starting a build that must succeed as a unit. */
  async prefetch() {
    await Promise.all(this._pending().map(request));
  }

  /**
   * Get one module before installation, e.g. to collect sites while laying
   * a street. Reuse the same request for prefetch() and preloadId(). The
   * installed chunk retains only the build result, available through get().
   */
  async prefetchId(id) {
    const c = this._requireChunk(id);
    if (c.result) throw new Error(`City chunk already installed: ${id}`);
    return request(c);
  }

  /** Prepare a camera destination, or all remaining chunks if omitted. */
  preload(position) {
    const wanted = this._pending(c => !position || distance(c.bounds, position.x, position.z) <= c.loadWithin);
    return this._prepare(wanted);
  }

  /**
   * Install one chunk in place during a staged build, without scanning the
   * manifest. Pass temporary layout data to build(module, input) only for
   * this installation. If required, call before preload() or camera updates.
   */
  async preloadId(id, input) {
    const c = this._requireChunk(id);
    if (!c.result) this._install(c, await request(c), undefined, input);
    return c.result;
  }

  /** Build a particular set after prefetch, e.g. before baking a shared surface. */
  preloadIds(ids) {
    const selected = new Set(ids);
    return this._prepare(this._pending(c => selected.has(c.id)));
  }

  /**
   * Install [id, input] pairs in paint order, which can differ from the
   * manifest. Return one result per input in that same order, including
   * repeated IDs and previously installed layers. Only the first build
   * consumes its layout input.
   */
  async preloadLayers(layers) {
    const wanted = [], inputs = [];
    for (const [id, input] of layers) {
      wanted.push(this._requireChunk(id));
      inputs.push(input);
    }
    await this._prepare(wanted, inputs);
    return wanted.map(c => c.result);
  }

  // Resolve all downloads before mutating shared batches, then install in order.
  async _prepare(wanted, inputs) {
    const modules = await Promise.all(wanted.map(request));
    wanted.forEach((c, i) => this._install(c, modules[i], undefined, inputs?.[i]));
  }

  _install(c, module, measuredBox, input) {
    if (c.result) return;
    const result = c.build(module, input);
    const { group, mid, far } = result;
    const distant = c.distantAt === undefined ? undefined : result.distant;
    if (!group) throw new Error(`Missing group for city chunk: ${c.id}`);
    // Validate both callbacks before attaching any tier. Only measured
    // chunks need their outer box expanded here, once by the largest margin.
    let sizes = c.rangeSize, padding = c.rangePadding;
    if (c.ranges && typeof c.rangePadding === 'function') {
      padding = new Map();
      let margin = 0;
      sizes = batchSizes([group, mid, far, distant], c.rangeFilter, mesh => {
        const value = c.rangePadding(mesh, result);
        if (!validDistance(value)) throw new RangeError('Invalid city chunk rangePadding');
        margin = Math.max(margin, value);
        padding.set(mesh, value);
        return typeof c.rangeSize === 'function' ? c.rangeSize(mesh, result) : c.rangeSize;
      });
      if (measuredBox && margin) c.bounds = boxBounds(measuredBox.expandByScalar(margin));
    } else if (c.ranges && (c.rangeFilter || typeof sizes === 'function')) {
      sizes = batchSizes([group, mid, far, distant], c.rangeFilter, sizes, result);
    }
    installTier(this, c, group, 'full', sizes, padding);
    if (mid) installTier(this, c, mid, 'detail', sizes, padding);
    if (far) installTier(this, c, far, 'detail', sizes, padding);
    if (distant) installTier(this, c, distant, 'detail', sizes, padding);
    if (c.ranges?.size === 0) c.ranges = null;
    c.result = result;
    // Builders can close over large, temporary geometry batches.
    c.build = c.load = c.source = c.request = c.rangeFilter = null;
    if (typeof c.rangeSize === 'function') c.rangeSize = null;
    if (typeof c.rangePadding === 'function') c.rangePadding = null;
    show(c); // use the latest camera state, even if the request took several frames
  }

  update(position, view, shadow, pass) {
    // Only watch() tracks both frustums. Manual updates and a new watcher
    // must retest the boxes even if the revision numbers happen to match.
    const watched = view && pass?.view === view;
    const revision = watched ? pass.visibilityRevision : undefined;
    const cameraRevision = watched ? pass.viewRevision : undefined;
    const sunRevision = watched ? pass.sunRevision : undefined;
    const reuse = revision !== undefined && view === this._lastView && revision === this._lastRevision;
    const sameCamera = watched && view === this._lastView && this._lastRevision >= pass.cameraChangedAt;
    for (const c of this.chunks.values()) {
      const sun = c.cameraOnly ? null : shadow;
      const { anchor, hysteresis: h } = c;
      let d = 0, inRange = true, level = 0;
      if (!c.result || anchor) {
        const { x, z } = position;
        // Movement since the last measurement bounds the change in distance
        // to the rectangle. Never advance the anchor on a cache hit.
        if (anchor && Math.abs(x - anchor.x) + Math.abs(z - anchor.z) < anchor.margin) {
          d = anchor.distance;
          // Distance-only cells have no render work. Still service load
          // requests and failed imports that may need to be rearmed.
          if (!c.box && !c.ranges && !c.instances && (c.result || (d > c.loadWithin && !c.failed))) continue;
          inRange = c.inRange;
          level = c.level;
        } else {
          d = distance(c.bounds, x, z);
          inRange = d <= c.visibleWithin + (c.inRange ? h : 0);
          level = c.tiered ? levelAt(d, c.level, c) : 0;
          if (anchor) rememberDistance(c, x, z, d, inRange, level);
        }
      }
      // A light change cannot affect camera-only chunks without instances,
      // even when none of their tiers needed a range update.
      // Newly installed chunks and manual updates have no saved revision.
      if (c.cameraOnly && !c.instances && c.result) {
        const stamp = c.rangeLOD ? pass?.cameraChangedAt : cameraRevision;
        if (watched && stamp !== undefined && view === this._lastView && stamp === c.cameraRevision &&
            level === c.level && inRange === c.inRange) continue;
        c.cameraRevision = watched ? stamp : undefined;
      }
      const wasVisible = c.visible;
      // A newly registered chunk has no previous distance result.
      if (!reuse || inRange !== c.inRange) {
        // Invalidate even when distance or a cached light hit skips the box.
        if (!sameCamera) c.inCamera = undefined;
        c.inRange = inRange;
        c.visible = inRange && (!view || !c.box || intersectsChunk(c, view, sun, sunRevision));
      }
      if (level !== c.level || wasVisible !== c.visible) {
        c.level = level;
        show(c);
      }
      if (c.result) {
        const shown = c.shown;
        if (!shown) continue;
        // Three still issues a draw for a zero-length range. Keep the tier
        // selected so a turn can reveal it again without crossing its bounds.
        const range = c.ranges?.get(shown);
        if (range) {
          const visible = range(view, sun, pass, position);
          if (shown.visible !== visible) shown.visible = visible;
        }
        c.instances?.get(shown)?.(view, sun, position, pass);
        continue;
      }
      if (c.loading) continue;
      if (d > c.loadWithin + h) c.failed = false;
      if (d <= c.loadWithin && !c.failed) {
        c.loading = true;
        request(c).then(module => this._install(c, module)).catch(error => {
          c.failed = true; // keep the proxy and retry on re-entry or explicit preload
          console.error(`City chunk ${c.id}`, error);
        }).finally(() => { c.loading = false; });
      }
    }
    this._lastView = revision === undefined ? undefined : view;
    this._lastRevision = revision;
  }

  /**
   * Optional render-time update for a Three scene. Camera cuts and turns can
   * happen after the street ticks. Include offscreen casters for the sun.
   * Pass a directional light to follow visibility and castShadow changes,
   * or supply its shadow object or a live frustum. Update the frustum when
   * the light moves. With a light or shadow object, static batches can trim
   * each camera's draw independently. Other passes retain the union.
   * WebGL shadow maps need only casters, except VSM also draws receivers.
   * Call the returned function when leaving the street.
   */
  watch(scene, camera, source) {
    const view = new Frustum(), matrix = new Matrix4(), position = new Vector3();
    const previous = new Matrix4(), previousPosition = new Vector3();
    let previousSun;
    const light = source?.isDirectionalLight ? source : null;
    const shadow = light ? light.shadow : source;
    const sun = shadow?.isDirectionalLightShadow ? shadow : null;
    const pass = {
      camera, view, sun, viewRevision: 0, visibilityRevision: 0, cameraChangedAt: 0, positionChangedAt: 0,
      isSunDraw(current, lightCamera) {
        return this.sun && current === this.camera && lightCamera === this.sun.camera;
      },
      matchesSun(frustum) {
        if (!previousSun || frustum.intersectsBox !== Frustum.prototype.intersectsBox) return false;
        for (let i = 0; i < 6; i++) {
          if (!previousSun.planes[i].equals(frustum.planes[i])) return false;
        }
        return true;
      },
    };
    const before = scene.onBeforeRender;
    const render = (renderer, root, current, target) => {
      before.call(scene, renderer, root, current, target);
      if (current !== camera) return;
      pass.castersOnly = renderer?.isWebGLRenderer && renderer.shadowMap.type !== VSMShadowMap;
      // The same camera can render many frames at a fixed viewpoint.
      // Use exact equality so even a small move or projection change counts.
      matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      const viewChanged = !pass.viewRevision || !matrix.equals(previous);
      if (viewChanged) {
        view.setFromProjectionMatrix(matrix);
        previous.copy(matrix);
        pass.viewRevision++;
      }
      // A quality change can switch shadows off or back on between draws.
      const disabled = renderer?.shadowMap?.enabled === false || (light && (!light.visible || !light.castShadow));
      const casters = disabled ? null : sun ? sun.getFrustum() : shadow;
      // Instance LOD also depends on camera position. Three mutates the
      // light's frustum in place, so share one snapshot per watcher.
      // Custom intersection tests can change without exposing their state.
      position.setFromMatrixPosition(camera.matrixWorld);
      const standard = casters?.intersectsBox === Frustum.prototype.intersectsBox;
      const samePosition = position.equals(previousPosition);
      const sameCamera = !viewChanged && samePosition;
      const sameSun = casters ? pass.matchesSun(casters) : previousSun === null;
      if (!sameCamera || !sameSun) {
        pass.visibilityRevision++;
        if (!samePosition) {
          previousPosition.copy(position);
          pass.positionChangedAt = pass.visibilityRevision;
        }
        if (!sameCamera) pass.cameraChangedAt = pass.visibilityRevision;
        if (!sameSun) {
          // The stamp belongs to this manager so replacement watchers cannot
          // inherit a different light's box results. Custom tests stay live.
          pass.sunRevision = standard ? ++this._sunRevision : undefined;
          if (standard) (previousSun ??= new Frustum()).copy(casters);
          else previousSun = casters ? undefined : null; // untracked or disabled
        }
      }
      this.update(position, view, casters, pass);
    };
    scene.onBeforeRender = render;
    return () => {
      pass.camera = pass.sun = null;
      if (scene.onBeforeRender === render) scene.onBeforeRender = before;
    };
  }
}

// Keep the synchronous installation path out of manifest-only bundles.
export class CityChunks extends StagedCityChunks {
  /**
   * Add an unparented static group built alongside the street (e.g. from
   * shared paving data). Install synchronously to keep the original draw
   * order and derive world bounds once, before any instances are culled.
   * Use cullRanges for a single static batch or a group of them. Each
   * keeps its own draw window without splitting or reordering the meshes.
   */
  addStatic(id, group, { cullInstances = false, instanceLOD, cameraOnly, cullRanges, rangeLOD, rangeSize, rangePadding = 0 } = {}) {
    if (group.parent) throw new Error(`City chunk already attached: ${id}`);
    this.parent.updateWorldMatrix(true, false);
    // Resolve callbacks and range tier defaults during normal installation.
    const perMesh = typeof rangePadding === 'function';
    const range = !perMesh && !rangeLOD && (cullRanges === true || cullRanges === 'compact') && typeof rangeSize !== 'function' &&
      staticRange(group, this.parent.matrixWorld, rangeSize, cullRanges === 'compact', rangePadding);
    const box = range?.bounds ?? new Box3().setFromObject(group).applyMatrix4(this.parent.matrixWorld);
    if (!range && !perMesh) box.expandByScalar(rangePadding);
    const bounds = boxBounds(box);
    const chunk = this._register({ id, bounds, cullInstances, instanceLOD, cullRanges, rangeLOD, rangeSize, rangePadding, cameraOnly,
      build: () => ({ group }) }, box);
    if (range) {
      group.geometry = range.geometry;
      chunk.ranges.set(group, range.update);
    }
    try {
      this._install(chunk, undefined, box);
    } catch (error) {
      this.chunks.delete(id);
      throw error;
    }
  }
}

function boxBounds({ min, max }) {
  return { minX: min.x, maxX: max.x, minY: min.y, maxY: max.y, minZ: min.z, maxZ: max.z };
}

// Either frustum can admit the chunk. A miss still needs the other
// frustum, and a skipped camera test must stay unknown until needed.
function intersectsChunk(chunk, view, sun, sunRevision) {
  if (chunk.inCamera) return true;
  if (sun && sunRevision !== undefined && chunk.sunRevision === sunRevision) {
    if (chunk.inSun) return true;
    sun = null;
  }
  if (chunk.inCamera === undefined) {
    const cameraMiss = rejectingPlane(view, chunk.box, chunk.cameraPlane);
    chunk.inCamera = cameraMiss < 0;
    if (chunk.inCamera) return true;
    chunk.cameraPlane = cameraMiss;
  }
  if (!sun) return false;
  const shadowMiss = rejectingPlane(sun, chunk.box, chunk.shadowPlane);
  if (shadowMiss >= 0) chunk.shadowPlane = shadowMiss;
  chunk.sunRevision = sunRevision;
  chunk.inSun = shadowMiss < 0;
  return chunk.inSun;
}

// The new tier and range state set the next outward and return boundaries.
// Pending loads also need exact entry and retry decisions, even while hidden.
function rememberDistance(c, x, z, d, inRange, level) {
  let gap = Math.abs(d - (c.visibleWithin + (inRange ? c.hysteresis : 0)));
  if (c.tiered) gap = Math.min(gap, chunkTierMargin(d, level, c));
  if (!c.result) {
    gap = Math.min(gap, Math.abs(d - c.loadWithin), Math.abs(d - (c.loadWithin + c.hysteresis)));
  }
  const { anchor } = c;
  anchor.x = x;
  anchor.z = z;
  anchor.distance = d;
  // Recheck at the boundary, including within floating-point roundoff.
  anchor.margin = gap - 8 * Number.EPSILON * Math.max(1, d);
}

function distance(b, x, z) {
  const dx = Math.max(b.minX - x, 0, x - b.maxX);
  const dz = Math.max(b.minZ - z, 0, z - b.maxZ);
  return Math.sqrt(dx * dx + dz * dz);
}

function request(c) {
  if (c.result) return;
  const source = c.source ?? c;
  return source.request ??= Promise.resolve().then(() => source.load()).catch(error => {
    source.request = null;
    throw error;
  });
}

function show(c) {
  const r = c.result;
  const next = !c.visible ? null : !r ? c.proxy :
    (c.level === 3 && r.distant) || (c.level >= 2 && r.far) || (c.level >= 1 && r.mid) || r.group;
  if (next === c.shown) return;
  // An empty draw window may already have hidden the outgoing tier.
  if (c.shown?.visible) c.shown.visible = false;
  if (next) next.visible = true;
  c.shown = next;
}

function installTier(manager, c, root, role, sizes, padding) {
  // World stats need the original visibility and instance counts before
  // culling starts. Leaf meshes and empty tier markers have no tree to walk.
  root.userData.cityChunkRole = role;
  if (root.children.length) root.traverse(rememberMesh);
  else rememberMesh(root);
  root.visible = false;
  manager.parent.add(root);
  c.instances?.set(root, c.moving ? movingInstances(root) :
    staticInstances(root, c.instanceLOD, c.perPass, manager._instanceScratch, c.separate));
  // addStatic already measured single batches. For mixed groups,
  // staticInstances just updated this tier's world matrices.
  if (c.ranges && !c.ranges.has(root)) {
    const update = installedRanges(root, c.rangeFilter, sizes, c.compact, padding, !!c.instances, c.rangeLOD, c.paged);
    if (update) c.ranges.set(root, update);
  }
}

// Unlike static batches these can move between cells, even with a
// stationary camera and sun. Test the whole batch without reordering it.
function movingInstances(root) {
  const box = new Box3();
  function visit(mesh, view, sun, pass) {
    if (!mesh.isInstancedMesh || mesh.children.length) {
      if (mesh.visible) for (const child of mesh.children) visit(child, view, sun, pass);
      return;
    }
    // Three sorts by the first submitted sphere. Updating that sphere
    // as the batch moves can reverse the draw order of touching parts.
    mesh.frustumCulled = false;
    if (!mesh.boundingSphere) mesh.computeBoundingSphere();
    mesh.computeBoundingBox();
    box.copy(mesh.boundingBox).applyMatrix4(mesh.matrixWorld);
    const casts = mesh.castShadow || (mesh.receiveShadow && !pass?.castersOnly);
    mesh.visible = !view || view.intersectsBox(box) || !!(sun && casts && sun.intersectsBox(box));
  }
  return (view, sun, position, pass) => visit(root, view, sun, pass);
}

function rememberMesh(o) {
  if (!o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh) return;
  o.userData.built = { visible: o.visible !== false, instances: o.isInstancedMesh ? o.count : 1 };
}
