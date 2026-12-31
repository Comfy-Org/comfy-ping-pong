import { Box3, BufferGeometry, DynamicDrawUsage, Frustum, InstancedMesh, Matrix4, Object3D, Sphere } from 'three';
import { queueComponents, queueUpload, slotArray } from './BufferUpdates.js';
import { detailRadius, distanceToBox, levelsThrough } from './DistanceLOD.js';
import { ALL_PLANES, clipMask, clipperFor, rejectingPlane, runBounds, transformedBounds } from './RunBounds.js';

const RUN = 8;
const RUNS_PER_BLOCK = 8;
const BLOCK = RUN * RUNS_PER_BLOCK;
// Native masks use six bits, or a negated rejecting bit. Zero means contained.
const UNTESTED = -128;

// A custom view can start a nested update. Only lend an idle list, and
// grow it on demand when a larger batch first needs shadow-only slots.
function takeCasters(scratch, capacity) {
  const list = scratch.casters;
  scratch.casters = null;
  return list && list.length >= capacity ? list : slotArray(capacity);
}

// The camera and shadow passes often draw the entire packed batch.
// Compare the live count so a temporary trim is still restored.
function setCount(mesh, count) {
  if (mesh.count !== count) mesh.count = count;
}

// XOR with the slot makes zero mean "still in source order". Untouched
// slots need no initialization, and moves in either direction (including
// shadow tails) fit in the same number of bits as the source ID.
function sourceAt(slots, slot) {
  return slots ? (slots[slot] ^ slot) >>> 0 : slot;
}

function boundMask(clip, view, bounds, parentMask, hint, masks, slot, reuse, leaf = false) {
  if (parentMask <= 0 || !bounds) return parentMask;
  if (reuse && masks) {
    const cached = masks[slot];
    if (cached !== UNTESTED) return cached;
  }
  const mask = clip(view, bounds, parentMask, leaf, hint);
  if (masks) masks[slot] = mask;
  return mask;
}

// Adjacent tiers can share geometry when compaction finds no more matches.
// Keep the first tier's original index so each real change retains its
// distance and the previous level stays on the same side of that boundary.
function firstTier(levels, tier) {
  while (tier > 0 && tier < levels.length && levels[tier] === levels[tier - 1]) tier--;
  return tier;
}

// Without a shadow-only tail, packed slots follow source order but may
// have gaps. Test a run once if at least half its members remain together.
function shadowPrefix(shadow, count, batch) {
  const { slots, boxes, runs } = batch;
  const grouped = runs.length && shadow.intersectsBox === Frustum.prototype.intersectsBox;
  const minimum = RUN / 2;
  // Start with the plane that rejected the previous tail. The light and
  // packed slots can move between draws, so only reuse the test order.
  let first = Infinity, hint = batch.tailPlane ?? 0;
  while (count) {
    const source = sourceAt(slots, count - 1);
    if (grouped && source < first && count >= minimum) {
      const run = Math.floor(source / RUN);
      first = run * RUN;
      // Strictly increasing IDs put an upper bound on the probe's ID.
      // It's exact for an intact prefix. If even that bound falls before
      // the run, there can't be enough packed members to test it as a group.
      const original = source === count - 1;
      const latestHead = source - minimum + 1;
      const head = original || latestHead < first ? latestHead : sourceAt(slots, count - minimum);
      if (head >= first) {
        const miss = rejectingPlane(shadow, runs[run], hint);
        if (miss >= 0) {
          hint = miss;
          if (count === batch.totalCount) batch.tailPlane = hint;
          count -= minimum;
          // Ordered IDs leave at most head - first earlier members. If
          // the first ID is in its expected slot, none of them are missing.
          const start = count - (head - first);
          if (original || start === count || (start >= 0 && sourceAt(slots, start) === first)) count = start;
          else while (count && sourceAt(slots, count - 1) >= first) count--;
          continue;
        }
      }
    }
    hint = rejectingPlane(shadow, boxes[source], hint);
    if (hint < 0) break;
    if (count === batch.totalCount) batch.tailPlane = hint;
    count--;
  }
  return count;
}

// Keep an independent subset for the sun. Camera turns leave it intact.
// A private geometry lets WebGL upload the extra attribute before the
// shadow pass, without changing shared geometry or the cached LOD variants.
function separateCasters(batch) {
  const { mesh, matrices, colors, boxes, runs, blocks, bounds } = batch;
  const batchSlot = runs.length + blocks.length;
  const leafBase = batchSlot + (bounds ? 1 : 0);
  const packed = matrices.clone().setUsage(DynamicDrawUsage);
  const tints = colors?.clone().setUsage(DynamicDrawUsage);
  // The clone starts in source order. Remember which source occupies
  // each slot so a small light move inside an empty gap uploads nothing.
  const slots = slotArray(boxes.length);
  const geometry = new BufferGeometry();
  const source = mesh.geometry;
  for (const [name, attr] of Object.entries(source.attributes)) geometry.setAttribute(name, attr);
  geometry.setAttribute('cityCasterMatrix', packed);
  if (tints) geometry.setAttribute('cityCasterColor', tints);
  geometry.setDrawRange(source.drawRange.start, source.drawRange.count);
  geometry.boundingBox = source.boundingBox;
  geometry.boundingSphere = source.boundingSphere;
  let revision, count, original;
  return {
    prepare(shadow, stamp) {
      original = mesh.geometry;
      geometry.setIndex(original.index);
      mesh.geometry = geometry;
      if (revision === stamp) return;
      revision = stamp;
      count = 0;
      let first, end;
      // The combined list already tested off-camera groups. Complete its
      // masks for camera hits, unless a full camera prefix skipped that
      // traversal and left masks from an earlier light pose.
      const masks = batch.sunRevision === stamp ? batch.sunMasks : null;
      const clip = clipperFor(shadow);
      const whole = boundMask(clip, shadow, bounds, ALL_PLANES, 0, masks, batchSlot, true);
      let block = whole;
      for (let start = 0, stop; whole >= 0 && start < boxes.length; start = stop) {
        if (blocks.length && start % BLOCK === 0) {
          const b = start / BLOCK;
          block = boundMask(clip, shadow, blocks[b], whole, 0, masks, runs.length + b, true);
        }
        // Resolved blocks skip all their run and leaf tests.
        stop = Math.min(start + (block > 0 ? RUN : BLOCK), boxes.length);
        const run = start / RUN;
        const mask = boundMask(clip, shadow, runs[run], block, 0, masks, run, true);
        if (mask < 0) continue;
        for (let i = start; i < stop; i++) {
          if (mask && boundMask(clip, shadow, boxes[i], mask, 0, masks, leafBase + i, true, true) < 0) continue;
          const slot = count++;
          if (sourceAt(slots, slot) === i) continue;
          slots[slot] = slot ^ i;
          packed.copyAt(slot, matrices, i);
          if (tints) tints.copyAt(slot, colors, i);
          first ??= slot;
          end = count;
        }
      }
      if (end) {
        queueUpload(packed, first, end);
        if (tints) queueUpload(tints, first, end);
      }
    },
    restore() {
      if (mesh.geometry === geometry) mesh.geometry = original;
    },
    draw(pass, shadow) {
      if (mesh.geometry !== geometry || count >= mesh.count || !pass.matchesSun(shadow)) return false;
      mesh.instanceMatrix = packed;
      if (tints) mesh.instanceColor = tints;
      mesh.count = count;
      return true;
    },
  };
}

/**
 * Cull static, opaque InstancedMeshes without splitting a batch into more draws.
 * Snapshot after placement. The source matrices and optional colours stay in
 * authored order. In perPass mode camera instances retain that order and
 * shadow-only instances follow them, also in source order. Custom render
 * hooks keep the combined draw. Use order-independent shadow materials.
 * Plain leaf batches are hidden while empty. Keep their visibility,
 * children and render hooks fixed after installation.
 * Instance indices can change, so keep picking and collisions independent.
 * Pass the same scratch object to share a temporary caster list across roots.
 * With separate enabled, leaves keep dedicated matrices and optional
 * colors for the watched WebGL sun. Other passes keep the combined list.
 */
export function staticInstances(root, lod, perPass, scratch = {}, separate = false) {
  root.updateWorldMatrix(true, true);
  // Check for the optional far tier without reading its radius before first submission.
  const maxTier = !lod ? 0 : lod.distantAt !== undefined ? 3 : 'farAt' in lod ? 2 : 1;
  const batches = [];
  const split = separate ? [] : null;
  const transform = new Matrix4();
  let instanceSphere;
  let preparedView, preparedRevision;
  let shadowCapacity = 0;
  root.traverse(mesh => {
    if (!mesh.isInstancedMesh || !mesh.count || mesh.morphTexture) return;
    if (mesh.material.transparent || Array.isArray(mesh.material)) return;
    // Custom per-instance attributes would have to move with the matrices.
    const geometry = mesh.geometry;
    if (Object.values(geometry.attributes).some(a => a.isInstancedBufferAttribute || a.data?.isInstancedInterleavedBuffer)) return;
    if (mesh.instanceMatrix.meshPerAttribute !== 1 || (mesh.instanceColor && mesh.instanceColor.meshPerAttribute !== 1)) return;
    if (!geometry.boundingBox) geometry.computeBoundingBox();
    // Match Three's sphere union in source order without a second matrix
    // scan. Keep precomputed spheres and custom builders in charge.
    const buildSphere = !mesh.boundingSphere && mesh.computeBoundingSphere === InstancedMesh.prototype.computeBoundingSphere;
    if (buildSphere) {
      mesh.boundingSphere = new Sphere();
      if (!geometry.boundingSphere) geometry.computeBoundingSphere();
      instanceSphere ??= new Sphere();
    } else if (!mesh.boundingSphere) mesh.computeBoundingSphere();
    const boxes = [];
    // Check the composed transform once. Many batches already place
    // their instances in world space, even under a nested parent.
    const inWorldSpace = mesh.matrixWorld.equals(transform.identity());
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, transform);
      // The mesh sphere stays local. Only the culling boxes use world space.
      if (buildSphere) mesh.boundingSphere.union(instanceSphere.copy(geometry.boundingSphere).applyMatrix4(transform));
      if (!inWorldSpace) transform.premultiply(mesh.matrixWorld);
      boxes.push(transformedBounds(geometry.boundingBox, transform));
    }
    const runs = runBounds(boxes, RUN);
    const blocks = runBounds(runs, RUNS_PER_BLOCK);
    // Only add a batch-level test when enough blocks can share the result.
    const bounds = blocks.length > RUNS_PER_BLOCK ? new Box3() : null;
    if (bounds) for (const block of blocks) bounds.union(block);
    // Build all enclosing bounds first. A final parent with one child
    // then adds no information. Both passes inherit its enclosing mask,
    // and LOD only measures parents with more children left to visit.
    if (blocks.length && runs.length % RUNS_PER_BLOCK === 1) blocks[blocks.length - 1] = null;
    if (runs.length && boxes.length % RUN === 1) runs[runs.length - 1] = null;
    // Several meshes can share a source buffer but have different extents.
    const { instanceMatrix: matrices, instanceColor: colors } = mesh;
    mesh.instanceMatrix = matrices.clone().setUsage(DynamicDrawUsage);
    if (colors) mesh.instanceColor = colors.clone().setUsage(DynamicDrawUsage);
    // Until a submitted instance needs a compact tier, search the configured
    // boundaries without scanning the source triangles or building indices.
    const choice = lod && !mesh.material.wireframe && (!lod.filter || lod.filter(mesh));
    const pending = choice ? geometry : null;
    const coarsest = !pending ? 0 : choice === 'mid' ? 1 : choice === 'far' ? Math.min(2, maxTier) : maxTier;
    const plainRender = mesh.onBeforeRender === Object3D.prototype.onBeforeRender &&
      mesh.onAfterRender === Object3D.prototype.onAfterRender;
    const plainShadow = mesh.onBeforeShadow === Object3D.prototype.onBeforeShadow &&
      mesh.onAfterShadow === Object3D.prototype.onAfterShadow;
    const batch = { mesh, matrices, colors, boxes, slots: null, runs, blocks, bounds, pending, levels: null, coarsest,
      perPass: perPass && plainRender, plainLeaf: plainRender && plainShadow && !mesh.children.length, hidden: false };
    if (batch.perPass) {
      // Pack camera instances first, then the remaining casters. Only the
      // count changes between passes, so both use a single buffer upload.
      shadowCapacity = Math.max(shadowCapacity, mesh.count);
      mesh.onBeforeRender = (renderer, scene, camera) => {
        if (camera && batch.pass?.camera === camera) setCount(mesh, batch.cameraCount);
      };
      mesh.onAfterRender = (renderer, scene, camera) => {
        if (camera && batch.pass?.camera === camera) setCount(mesh, batch.totalCount);
      };
      if (plainShadow) {
        const cameraMatrices = mesh.instanceMatrix, cameraColors = mesh.instanceColor;
        if (split && batch.plainLeaf && !mesh.customDepthMaterial && !geometry.isInstancedBufferGeometry &&
            !geometry.attributes.instanceMatrix && !geometry.attributes.cityCasterMatrix &&
            !geometry.attributes.instanceColor && !geometry.attributes.cityCasterColor &&
            !Object.keys(geometry.morphAttributes).length) split.push(batch);
        mesh.onBeforeShadow = (renderer, object, camera, lightCamera) => {
          const pass = batch.pass;
          // Without a separate list, a shadow-only tail already ends
          // with a caster. Otherwise trim camera-only instances from the end.
          const hasTail = batch.totalCount !== batch.cameraCount;
          if (hasTail && !batch.casters) return;
          if (!pass?.isSunDraw(camera, lightCamera)) return;
          const shadow = pass.sun.getFrustum();
          if (batch.casters?.draw(pass, shadow) || hasTail) return;
          const current = mesh.count;
          const prepared = preparedView && pass.visibilityRevision === preparedRevision &&
            current === batch.totalCount;
          // The light can move after the scene update. Verify its live planes
          // before using a count saved for this exact packed batch.
          if (prepared && batch.shadowCount !== undefined && pass.matchesSun(shadow)) {
            mesh.count = batch.shadowCount;
            return;
          }
          const count = shadowPrefix(shadow, current, batch);
          if (count === current) return;
          mesh.count = count;
          // For short tails, scanning again can cost less than comparing six planes.
          if (prepared && batch.shadowCount === undefined &&
              batch.totalCount - count >= RUN && pass.matchesSun?.(shadow)) {
            batch.shadowCount = count;
          }
        };
        mesh.onAfterShadow = (renderer, object, camera, lightCamera) => {
          if (mesh.count !== batch.totalCount && batch.pass?.isSunDraw(camera, lightCamera)) {
            if (batch.casters) {
              mesh.instanceMatrix = cameraMatrices;
              if (colors) mesh.instanceColor = cameraColors;
            }
            mesh.count = batch.totalCount;
          }
        };
      }
    }
    batches.push(batch);
  });

  function update(view, shadow, position, pass) {
    // Only a watched render tracks all inputs. Manual updates invalidate
    // the packed camera prefix and shadow tail, even for the same camera.
    const revision = view && pass?.view === view ? pass.visibilityRevision : undefined;
    const watched = revision !== undefined && preparedView === view;
    const reuse = watched && preparedRevision === revision;
    // A tier can sit hidden for several frames. Its camera list is still valid
    // if only the light changed since packing, including for position-based LOD.
    const reuseCamera = watched && preparedRevision >= pass.cameraChangedAt;
    // Ground-only callers can omit Y even when the same manifest serves a flying camera.
    const y = lod?.includeHeight && Number.isFinite(position?.y) ? position.y : null;
    const clip = clipperFor(view), clipSun = clipperFor(shadow);
    const sunRevision = revision !== undefined && clipSun !== clipMask ? pass.sunRevision : undefined;
    const samePosition = watched && preparedRevision >= pass.positionChangedAt;
    let shadowOnly;
    for (const batch of batches) {
      const { mesh, colors, boxes, runs, blocks } = batch;
      let { levels, pending } = batch;
      // Ordinary WebGL shadows only draw casters. Switching to VSM or
      // changing castShadow can change the list without moving either view.
      const useShadow = !!shadow && (!pass?.castersOnly || mesh.castShadow);
      // Custom hooks and parent meshes keep their normal update path.
      if ((reuse || (!useShadow && reuseCamera)) && batch.hadShadow === useShadow && batch.plainLeaf &&
          mesh.count === batch.totalCount && (mesh.count || !mesh.visible)) continue;
      // Camera-only batches already reuse the packed list. For a moving
      // light, keep the camera's group masks while rebuilding the casters.
      // A camera move with shadows off invalidates the old masks too.
      const batchSlot = runs.length + blocks.length;
      const maskCount = batchSlot + (batch.bounds ? 1 : 0);
      const reuseMasks = reuseCamera && useShadow && batch.hadShadow && clip !== clipMask;
      const reusePrefix = reuseMasks && batch.perPass;
      const reuseSunMasks = watched && sunRevision !== undefined && batch.sunRevision === sunRevision;
      const sameCasters = reuseSunMasks && useShadow && batch.hadShadow && batch.totalCount > 0;
      let cameraMasks;
      if (useShadow && runs.length && revision !== undefined && clip !== clipMask) {
        // A new camera overwrites every reachable mask. Skipped children
        // inherit a resolved parent until the camera changes again.
        cameraMasks = batch.cameraMasks ??= new Int8Array(maskCount);
      }
      batch.hadShadow = useShadow;
      batch.pass = batch.perPass && useShadow ? pass : null;
      batch.shadowCount = undefined;
      // A moving light cannot add to a full camera list. Invalidate the
      // shadow trim above, but leave the packed slots and LOD untouched.
      if (reusePrefix && batch.plainLeaf && batch.cameraCount === boxes.length &&
          mesh.count === batch.totalCount) continue;
      batch.end = 0;
      // Only the last instance to narrow the search matters. If it was
      // camera-visible, losing other casters cannot make the tier coarser.
      const reuseLOD = reusePrefix && batch.cameraCount > 0 &&
        (!batch.shadowLODBox || batch.level === batch.coarsest);
      // An unchanged light still submits the same caster after a turn.
      // After translation, one box inside the outward near radius proves
      // the finest tier is still needed. A miss leaves the full search intact.
      let shadowLODBox = null;
      if (sameCasters && batch.shadowLODBox) {
        if (samePosition) shadowLODBox = batch.shadowLODBox;
        else if (position && batch.level === 0 && batch.coarsest) {
          // A shared mid mesh keeps near geometry through the far boundary.
          let tier = 1;
          while (levels && tier < levels.length && levels[tier] === levels[0]) tier++;
          const near = detailRadius(tier, 0, lod);
          if (distanceToBox(batch.shadowLODBox, position, y, near) <= near) shadowLODBox = batch.shadowLODBox;
        }
      }
      // At a fixed position those casters cannot beat their own tier or
      // improve on a previous coarsest draw. A camera-selected finer tier
      // can disappear on a turn, so then we must measure the casters again.
      const reuseShadowLOD = sameCasters && samePosition && (shadowLODBox || batch.level === batch.coarsest);
      let level = position ? batch.coarsest : 0;
      if (level && (reuseLOD || shadowLODBox)) level = batch.level;
      let radius;
      let block, blockDistance = 0;
      let count = 0, casters = 0, nextCameraId = -1;
      // Keep the camera and light independent. A rejected batch still
      // needs the normal empty-count and visibility update below.
      const batchMask = view ? boundMask(clip, view, batch.bounds, ALL_PLANES, 0, cameraMasks, batchSlot, reuseMasks) : 0;
      // Keep one byte per source instance after the group masks. Draw slots
      // can move as the camera turns. Camera-visible instances stay untested
      // until they first need a shadow check for this light pose.
      let masks;
      if (batchMask !== 0 && useShadow && sunRevision !== undefined) {
        masks = batch.sunMasks ??= new Int8Array(maskCount + boxes.length);
        if (!reuseSunMasks) {
          // Each slot is visited at most once per traversal. Only later
          // camera views need to read the masks written for this light.
          masks.fill(UNTESTED);
          batch.sunRevision = sunRevision;
        }
      }
      const sunBatchMask = batchMask !== 0 && useShadow
        ? boundMask(clipSun, shadow, batch.bounds, ALL_PLANES, 0, masks, batchSlot, reuseSunMasks) : -1;
      const limit = batchMask < 0 && sunBatchMask < 0 ? 0 : boxes.length;
      let blockMask = batchMask, sunBlockMask = sunBatchMask;
      // Neighboring objects often miss the camera and the light on different
      // planes. Each hint only changes test order within its active mask.
      let cameraHint = 0, sunHint = 0;
      for (let start = 0, end; start < limit; start = end) {
        if (blocks.length && start % BLOCK === 0) {
          block = blocks[start / BLOCK];
          const blockSlot = runs.length + start / BLOCK;
          blockMask = boundMask(clip, view, block, batchMask, cameraHint, cameraMasks, blockSlot, reuseMasks);
          // Every member is already in the camera prefix. A moving light
          // cannot add casters here, so advance past all runs at once.
          if (blockMask === 0 && reuseLOD) {
            end = Math.min(start + BLOCK, limit);
            count += end - start;
            continue;
          }
          sunBlockMask = blockMask !== 0
            ? boundMask(clipSun, shadow, block, sunBatchMask, sunHint, masks, blockSlot, reuseSunMasks) : -1;
          if (blockMask < 0) cameraHint = -blockMask;
          if (sunBlockMask < 0 && blockMask !== 0) sunHint = -sunBlockMask;
          if (blockMask < 0 && sunBlockMask < 0) {
            end = start + BLOCK;
            continue;
          }
          blockDistance = null;
        }
        end = Math.min(start + RUN, boxes.length);
        const bounds = runs[start / RUN];
        const mask = boundMask(clip, view, bounds, blockMask, cameraHint, cameraMasks, start / RUN, reuseMasks);
        if (mask === 0 && reuseLOD) {
          count += end - start;
          continue;
        }
        const sunMask = mask !== 0
          ? boundMask(clipSun, shadow, bounds, sunBlockMask, sunHint, masks, start / RUN, reuseSunMasks) : -1;
        if (mask < 0) cameraHint = -mask;
        if (sunMask < 0 && mask !== 0) sunHint = -sunMask;
        if (mask < 0 && sunMask < 0) continue;
        // A clipped run outside the light only advances the fixed camera
        // prefix. A lone trailing instance inherits plane bits, not a count.
        if (reuseLOD && sunMask < 0 && bounds) {
          count += mask;
          continue;
        }
        const before = count, beforeCasters = casters;
        let runDistance = null;
        for (let i = start; i < end; i++) {
          const box = boxes[i];
          let hit = mask;
          if (mask > 0) {
            if (reusePrefix) {
              // Both lists are in source order. Keep the next camera ID
              // across gaps, and refresh it after passing a whole visible run.
              if (i > nextCameraId) nextCameraId = count < batch.cameraCount ? sourceAt(batch.slots, count) : limit;
              hit = i === nextCameraId ? 0 : -1;
            } else hit = clip(view, box, mask, true, cameraHint);
          }
          if (hit < 0) {
            cameraHint = -hit;
            if (sunMask < 0) continue;
            const caster = sunMask && boundMask(clipSun, shadow, box, sunMask, sunHint, masks, maskCount + i, reuseSunMasks, true);
            if (caster < 0) {
              sunHint = -caster;
              continue;
            }
          } else if (reuseLOD) {
            count++;
            continue;
          }
          // Wait for the first submitted member. A new parent distance
          // can only save work if another run or instance could reuse it.
          const measure = level && (hit >= 0 || !reuseShadowLOD);
          if (measure && runDistance === null) {
            radius ??= detailRadius(level, batch.level, lod);
            blockDistance ??= end === limit || end % BLOCK === 0 ? 0 : distanceToBox(block, position, y, radius);
            runDistance = bounds && i + 1 < end && blockDistance <= radius
              ? distanceToBox(bounds, position, y, radius) : blockDistance;
          }
          // A nearer instance can narrow the radius partway through a run.
          if (measure && runDistance <= radius) {
            const distance = distanceToBox(box, position, y, radius);
            while (level && distance <= radius) {
              shadowLODBox = hit < 0 ? box : null;
              level = levels ? firstTier(levels, level - 1) : level - 1;
              radius = level && detailRadius(level, batch.level, lod);
            }
          }
          // Resolve the mid boundary first. When it shares the source,
          // a mid-range instance ends the search for finer geometry.
          if (pending) {
            if (level || mesh.geometry !== pending) {
              levels = batch.levels = levelsThrough(pending, 1);
              batch.pending = null;
              // This prefix can only preserve the current radius or end the search at tier zero.
              if (!levels || (batch.coarsest === 1 && levels[1] === levels[0])) level = batch.coarsest = 0;
              else level = firstTier(levels, level);
            }
            pending = null; // Later instances can only narrow this frame's search.
          }
          if (hit < 0 && batch.pass) {
            // A fixed prefix gives us the first free slot up front. Tail
            // writes cannot disturb the camera slots still being read.
            if (reusePrefix) {
              place(batch, batch.cameraCount + casters++, i);
              continue;
            }
            shadowOnly ??= takeCasters(scratch, shadowCapacity);
            shadowOnly[casters++] = i;
          } else if (reusePrefix) count++;
          else place(batch, count++, i);
        }
        // Camera hits can bypass light tests. With none, a clipped run
        // can resolve to all misses (keep the last plane hint) or all
        // shadow-only hits. Mixed runs still need their individual masks.
        if (sunMask > 0 && masks && count === before && bounds) {
          if (casters === beforeCasters) masks[start / RUN] = -sunHint;
          else if (casters - beforeCasters === end - start) masks[start / RUN] = 0;
        }
        // Per-pass replay uses the packed IDs instead of camera planes for
        // leaves. Keep the full/empty signs and use positive run slots for
        // the exact camera count, excluding the shadow-only tail.
        if (mask > 0 && batch.pass && cameraMasks && !reuseMasks && bounds) {
          const visible = count - before;
          cameraMasks[start / RUN] = visible === end - start ? 0 : visible || -1;
        }
      }
      batch.cameraCount = count;
      if (reusePrefix) count += casters;
      else for (let i = 0; i < casters; i++) place(batch, count++, shadowOnly[i]);
      batch.totalCount = count;
      setCount(mesh, count);
      // Three queues and prepares a zero-count batch before skipping the
      // draw. Hide only empty leaves, and restore only ones we hid ourselves.
      if (batch.plainLeaf && !count && mesh.visible) {
        mesh.visible = false;
        batch.hidden = true;
      } else if (count && batch.hidden) {
        mesh.visible = true;
        batch.hidden = false;
      }
      // A nearer draw or shadow caster can cancel either vertex search.
      // Build only through the tier selected after applying hysteresis.
      if (count && levels && level >= levels.length) {
        levels = batch.levels = levelsThrough(levels[0], level);
        level = firstTier(levels, level);
        batch.coarsest = firstTier(levels, batch.coarsest);
      }
      // A near draw starts outward hysteresis even before compaction.
      // Hidden batches keep nominal thresholds until first submission.
      if (count && (levels || batch.pending)) {
        batch.shadowLODBox = shadowLODBox;
        if (batch.level !== level) batch.level = level;
        if (levels && mesh.geometry !== levels[level]) mesh.geometry = levels[level];
      }
      if (batch.end) {
        uploadMoved(batch, mesh.instanceMatrix, batch.matrices);
        if (colors) uploadMoved(batch, mesh.instanceColor, colors);
      }
    }
    // A nested update may already have returned a larger list.
    if (shadowOnly && shadowOnly.length > (scratch.casters?.length ?? 0)) scratch.casters = shadowOnly;
    preparedView = revision === undefined ? undefined : view;
    preparedRevision = revision;
  }
  if (!split?.length) return update;
  return (view, shadow, position, pass) => {
    // LOD selection always operates on the original geometry.
    for (const batch of split) batch.casters?.restore();
    update(view, shadow, position, pass);
    if (!shadow || !pass?.sun || !pass.castersOnly || pass.sunRevision === undefined) return;
    for (const batch of split) {
      if (!batch.pass || !batch.cameraCount) continue;
      batch.casters ??= separateCasters(batch);
      batch.casters.prepare(shadow, pass.sunRevision);
    }
  };
}

function place(batch, slot, source) {
  const { slots, mesh, matrices, colors } = batch;
  const previous = sourceAt(slots, slot);
  if (previous === source) return;
  // Hidden batches and draws of the original prefix need no slot table.
  batch.slots ??= slotArray(batch.boxes.length);
  batch.slots[slot] = slot ^ source;
  mesh.instanceMatrix.copyAt(slot, matrices, source);
  if (colors) mesh.instanceColor.copyAt(slot, colors, source);
  // Camera slots and the shadow-only tail are filled in increasing order.
  if (!batch.end) {
    batch.first = slot;
    batch.previousFirst = previous;
  }
  batch.end = slot + 1;
  batch.previousLast = previous;
}

// The immutable source still holds the old values of both displaced slots.
// Trim only those two items, regardless of how many instances moved.
function uploadMoved(batch, attribute, source) {
  const { array, itemSize } = attribute;
  let start = batch.first * itemSize, stop = batch.end * itemSize;
  const firstEnd = start + itemSize, lastStart = stop - itemSize;
  let left = batch.previousFirst * itemSize, right = (batch.previousLast + 1) * itemSize;
  while (start < firstEnd && Object.is(array[start], source.array[left++])) start++;
  while (stop > lastStart && stop > start && Object.is(array[stop - 1], source.array[--right])) stop--;
  if (start < stop) queueComponents(attribute, start, stop);
}
