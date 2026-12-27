import { DynamicDrawUsage, Matrix4, Object3D } from 'three';
import { queueUpload } from './BufferUpdates.js';
import { compactLevels, levelAt, tierBoundary } from './DistanceLOD.js';
import { runBounds } from './RunBounds.js';

const RUN = 8;
const RUNS_PER_BLOCK = 8;
const BLOCK = RUN * RUNS_PER_BLOCK;

/**
 * Cull static, opaque InstancedMeshes without splitting a batch into more draws.
 * Snapshot after placement. The source matrices and optional colours stay in
 * authored order. In perPass mode camera instances retain that order and
 * shadow-only instances follow them, also in source order. Custom render
 * hooks keep the combined draw. Use order-independent shadow materials.
 * Plain leaf batches are hidden while empty. Keep their visibility,
 * children and render hooks fixed after installation.
 * Instance indices can change, so keep picking and collisions independent.
 */
export function staticInstances(root, lod, perPass) {
  root.updateWorldMatrix(true, true);
  const batches = [];
  const transform = new Matrix4();
  root.traverse(mesh => {
    if (!mesh.isInstancedMesh || !mesh.count || mesh.morphTexture) return;
    if (mesh.material.transparent || Array.isArray(mesh.material)) return;
    // Custom per-instance attributes would have to move with the matrices.
    const geometry = mesh.geometry;
    if (Object.values(geometry.attributes).some(a => a.isInstancedBufferAttribute || a.data?.isInstancedInterleavedBuffer)) return;
    if (mesh.instanceMatrix.meshPerAttribute !== 1 || (mesh.instanceColor && mesh.instanceColor.meshPerAttribute !== 1)) return;
    if (!geometry.boundingBox) geometry.computeBoundingBox();
    // Keep the original sphere for Three's sorting and per-pass culling.
    if (!mesh.boundingSphere) mesh.computeBoundingSphere();
    const boxes = [], slots = [];
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, transform);
      boxes.push(geometry.boundingBox.clone().applyMatrix4(transform.premultiply(mesh.matrixWorld)));
      slots.push(i);
    }
    const runs = runBounds(boxes, RUN);
    const blocks = runBounds(runs, RUNS_PER_BLOCK);
    // Several meshes can share a source buffer but have different extents.
    const { instanceMatrix: matrices, instanceColor: colors } = mesh;
    mesh.instanceMatrix = matrices.clone().setUsage(DynamicDrawUsage);
    if (colors) mesh.instanceColor = colors.clone().setUsage(DynamicDrawUsage);
    const levels = lod && !mesh.material.wireframe && compactLevels(geometry, lod.distantAt !== undefined);
    const plainRender = mesh.onBeforeRender === Object3D.prototype.onBeforeRender &&
      mesh.onAfterRender === Object3D.prototype.onAfterRender;
    const plainShadow = mesh.onBeforeShadow === Object3D.prototype.onBeforeShadow &&
      mesh.onAfterShadow === Object3D.prototype.onAfterShadow;
    const batch = { mesh, matrices, colors, boxes, slots, runs, blocks, levels,
      hideEmpty: plainRender && plainShadow && !mesh.children.length, hidden: false };
    if (perPass && plainRender) {
      // Pack camera instances first, then the remaining casters. Only the
      // count changes between passes, so both use a single buffer upload.
      batch.shadowOnly = new Uint32Array(mesh.count);
      mesh.onBeforeRender = (renderer, scene, camera) => {
        if (camera && batch.pass?.camera === camera) mesh.count = batch.cameraCount;
      };
      mesh.onAfterRender = (renderer, scene, camera) => {
        if (camera && batch.pass?.camera === camera) mesh.count = batch.totalCount;
      };
      if (plainShadow) {
        // A shadow-only tail already ends with a caster. Otherwise trim
        // camera-only instances from the end without disturbing their order.
        mesh.onBeforeShadow = (renderer, object, camera, lightCamera) => {
          const pass = batch.pass;
          if (!pass?.isSunDraw(camera, lightCamera) || batch.totalCount !== batch.cameraCount) return;
          const shadow = pass.sun.getFrustum();
          while (mesh.count && !shadow.intersectsBox(boxes[slots[mesh.count - 1]])) mesh.count--;
        };
        mesh.onAfterShadow = (renderer, object, camera, lightCamera) => {
          if (batch.pass?.isSunDraw(camera, lightCamera)) mesh.count = batch.totalCount;
        };
      }
    }
    batches.push(batch);
  });

  return (view, shadow, position, pass) => {
    // Ground-only callers can omit Y even when the same manifest serves a flying camera.
    const y = lod?.includeHeight && Number.isFinite(position?.y) ? position.y : null;
    for (const batch of batches) {
      const { mesh, colors, boxes, runs, blocks, levels, shadowOnly } = batch;
      batch.pass = shadowOnly && shadow ? pass : null;
      batch.end = 0;
      // Stop measuring only once the current direction guarantees near detail.
      const nearSquared = levels && tierBoundary(lod.midAt, 1, batch.level, lod) ** 2;
      let nearest = Infinity;
      let count = 0, casters = 0;
      let blockInView = true, blockFullyVisible = !view, blockInShadow = view && shadow;
      for (let start = 0, end; start < boxes.length; start = end) {
        // Carry each pass's visibility down to the runs. Skip both levels
        // when neither the camera nor the sun needs this block.
        if (blocks.length && start % BLOCK === 0) {
          const block = blocks[start / BLOCK];
          blockInView = !view || view.intersectsBox(block);
          blockFullyVisible = !view || (blockInView && view.containsBox?.(block));
          blockInShadow = !blockFullyVisible && shadow && shadow.intersectsBox(block);
          if (!blockInView && !blockInShadow) {
            end = start + BLOCK;
            continue;
          }
        }
        end = Math.min(start + RUN, boxes.length);
        const bounds = runs[start / RUN];
        // Fully visible instances already belong to the camera prefix.
        // Keep measuring their LOD distance, but skip tests for extra casters.
        const inView = blockInView && (blockFullyVisible || !bounds || view.intersectsBox(bounds));
        const fullyVisible = blockFullyVisible || (inView && bounds && view.containsBox?.(bounds));
        const inShadow = !fullyVisible && blockInShadow && (!bounds || shadow.intersectsBox(bounds));
        if (!inView && !inShadow) continue;
        for (let i = start; i < end; i++) {
          const box = boxes[i];
          const visible = fullyVisible || (inView && view.intersectsBox(box));
          if (!visible && (!inShadow || !shadow.intersectsBox(box))) continue;
          if (levels && position && nearest > nearSquared) {
            const dx = Math.max(box.min.x - position.x, 0, position.x - box.max.x);
            const dy = y === null ? 0 : Math.max(box.min.y - y, 0, y - box.max.y);
            const dz = Math.max(box.min.z - position.z, 0, position.z - box.max.z);
            nearest = Math.min(nearest, dx * dx + dy * dy + dz * dz);
          }
          if (!visible && batch.pass) shadowOnly[casters++] = i;
          else place(batch, count++, i);
        }
      }
      batch.cameraCount = count;
      for (let i = 0; i < casters; i++) place(batch, count++, shadowOnly[i]);
      mesh.count = batch.totalCount = count;
      // Three queues and prepares a zero-count batch before skipping the
      // draw. Hide only empty leaves, and restore only ones we hid ourselves.
      if (batch.hideEmpty && !count && mesh.visible) {
        mesh.visible = false;
        batch.hidden = true;
      } else if (count && batch.hidden) {
        mesh.visible = true;
        batch.hidden = false;
      }
      if (levels && count) {
        batch.level = position ? levelAt(Math.sqrt(nearest), batch.level, lod) : 0;
        mesh.geometry = levels[batch.level];
      }
      if (batch.end) {
        queueUpload(mesh.instanceMatrix, batch.first, batch.end);
        if (colors) queueUpload(mesh.instanceColor, batch.first, batch.end);
      }
    }
  };
}

function place(batch, slot, source) {
  const { slots, mesh, matrices, colors } = batch;
  if (slots[slot] === source) return;
  slots[slot] = source;
  mesh.instanceMatrix.copyAt(slot, matrices, source);
  if (colors) mesh.instanceColor.copyAt(slot, colors, source);
  // Camera slots and the shadow-only tail are filled in increasing order.
  if (!batch.end) batch.first = slot;
  batch.end = slot + 1;
}
