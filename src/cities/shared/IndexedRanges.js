import { StaticDrawUsage } from 'three';
import { batchSizes } from './StaticRange.js';
import { indexStaticTriangles } from './StaticTriangles.js';

/**
 * Prepare selected static surfaces in a newly built group for CityChunks.
 * Measure the unindexed triangle runs before sharing vertices. The returned
 * rangeSize callback keeps these boundaries for both the camera and sun.
 * Use only for fixed materials and shaders independent of vertex IDs.
 */
export function indexStaticRanges(group, materials, rangeSize) {
  const sizes = batchSizes([group], mesh => {
    const { geometry, material } = mesh;
    return mesh.isMesh && !geometry.index && !material.transparent && materials.has(material) &&
      Object.values(geometry.attributes).every(attr => attr.usage === StaticDrawUsage);
  }, rangeSize);
  for (const mesh of sizes.keys()) {
    mesh.geometry = indexStaticTriangles(mesh.geometry, { wide: true });
  }
  return mesh => sizes.get(mesh)?.size ?? rangeSize(mesh);
}

/** A single static camera surface can measure its runs before packing
 * at installation. Only use with a fresh root mesh and no child draws. */
export function indexedCameraLayer(rangeSize) {
  return {
    cameraOnly: true, cullRanges: 'compact',
    rangeSize: mesh => indexStaticRanges(mesh, new Set([mesh.material]), rangeSize)(mesh),
  };
}
