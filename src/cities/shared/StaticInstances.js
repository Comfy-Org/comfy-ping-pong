import { Box3, DynamicDrawUsage, Matrix4 } from 'three';
import { compactLevels, levelAt } from './DistanceLOD.js';

// Nearby instances are often authored together. Reject a whole run before
// testing its members, without sorting the source or adding a draw call.
const RUN = 32;

/**
 * Cull static, opaque InstancedMeshes without splitting a batch into more draws.
 * Snapshot after placement. The source matrices and optional colours stay in
 * authored order. Only the visible prefix of each draw buffer is submitted.
 * Instance indices can change, so keep picking and collisions independent.
 */
export function staticInstances(root, lod) {
  root.updateWorldMatrix(true, true);
  const batches = [];
  const nearSquared = lod && lod.midAt * lod.midAt;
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
    const boxes = [], slots = [], runs = [];
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, transform);
      boxes.push(geometry.boundingBox.clone().applyMatrix4(transform.premultiply(mesh.matrixWorld)));
      slots.push(i);
    }
    if (boxes.length > RUN) {
      for (let start = 0; start < boxes.length; start += RUN) {
        const bounds = new Box3();
        for (let i = start; i < Math.min(start + RUN, boxes.length); i++) bounds.union(boxes[i]);
        runs.push(bounds);
      }
    }
    // Several meshes can share a source buffer but have different extents.
    const { instanceMatrix: matrices, instanceColor: colors } = mesh;
    mesh.instanceMatrix = matrices.clone().setUsage(DynamicDrawUsage);
    if (colors) mesh.instanceColor = colors.clone().setUsage(DynamicDrawUsage);
    const levels = lod && !mesh.material.wireframe && compactLevels(geometry);
    batches.push({ mesh, matrices, colors, boxes, slots, runs, levels });
  });

  return (view, shadow, position) => {
    for (const batch of batches) {
      const { mesh, matrices, colors, boxes, slots, runs, levels } = batch;
      let nearest = Infinity;
      let count = 0, changed = false;
      for (let start = 0; start < boxes.length; start += RUN) {
        const bounds = runs[start / RUN];
        if (view && bounds && !view.intersectsBox(bounds) && !shadow?.intersectsBox(bounds)) continue;
        const end = Math.min(start + RUN, boxes.length);
        for (let i = start; i < end; i++) {
          const box = boxes[i];
          if (view && !view.intersectsBox(box) && !shadow?.intersectsBox(box)) continue;
          // Once any member needs the near tier, the batch cannot get closer in detail.
          if (levels && position && nearest > nearSquared) {
            const dx = Math.max(box.min.x - position.x, 0, position.x - box.max.x);
            const dz = Math.max(box.min.z - position.z, 0, position.z - box.max.z);
            nearest = Math.min(nearest, dx * dx + dz * dz);
          }
          if (slots[count] !== i) {
            slots[count] = i;
            mesh.instanceMatrix.copyAt(count, matrices, i);
            if (colors) mesh.instanceColor.copyAt(count, colors, i);
            changed = true;
          }
          count++;
        }
      }
      mesh.count = count;
      if (levels && count) {
        batch.level = position ? levelAt(Math.sqrt(nearest), batch.level, lod) : 0;
        mesh.geometry = levels[batch.level];
      }
      if (changed) {
        mesh.instanceMatrix.needsUpdate = true;
        if (colors) mesh.instanceColor.needsUpdate = true;
      }
    }
  };
}
