import { DynamicDrawUsage, Matrix4 } from 'three';

/**
 * Cull static, opaque InstancedMeshes without splitting a batch into more draws.
 * Snapshot after placement. The source matrices and optional colours stay in
 * authored order. Only the visible prefix of each draw buffer is submitted.
 * Instance indices can change, so keep picking and collisions independent.
 */
export function staticInstances(root) {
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
    // Several meshes can share a source buffer but have different extents.
    const { instanceMatrix: matrices, instanceColor: colors } = mesh;
    mesh.instanceMatrix = matrices.clone().setUsage(DynamicDrawUsage);
    if (colors) mesh.instanceColor = colors.clone().setUsage(DynamicDrawUsage);
    batches.push({ mesh, matrices, colors, boxes, slots });
  });

  return (view, shadow) => {
    for (const { mesh, matrices, colors, boxes, slots } of batches) {
      let count = 0, changed = false;
      for (let i = 0; i < boxes.length; i++) {
        const box = boxes[i];
        if (view && !view.intersectsBox(box) && !shadow?.intersectsBox(box)) continue;
        if (slots[count] !== i) {
          slots[count] = i;
          mesh.instanceMatrix.copyAt(count, matrices, i);
          if (colors) mesh.instanceColor.copyAt(count, colors, i);
          changed = true;
        }
        count++;
      }
      mesh.count = count;
      if (changed) {
        mesh.instanceMatrix.needsUpdate = true;
        if (colors) mesh.instanceColor.needsUpdate = true;
      }
    }
  };
}
