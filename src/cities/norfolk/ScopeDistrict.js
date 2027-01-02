import { StaticDrawUsage } from 'three';
import { indexMaterialRanges } from '../shared/IndexedRanges.js';
import { meshTriangleRanges, nearbyPartRanges } from '../shared/StaticRange.js';
import { FLAG_COUNT, SEAT_PITCH } from './landmarks/Terrace.js';
import * as surface from './materials.js';

// The track turn and approach plantings join the street batches before
// the podium is built. The exhibition roof joins the shared building draw.
export { paveApproach } from './Median.js';
export { plazaApproach, plazaFork } from './PlazaApproach.js';
export { garagePlanting } from './landmarks/ScopeGarage.js';
export { canopyId, exhibitionCanopy } from './landmarks/ExhibitionCanopy.js';

// The hall supplies the podium bounds and the arena supplies the gardens.
// Share one download but install them in paving, shadow and bench order.
export { buildPodium } from './landmarks/Podium.js';
export { buildChryslerHall } from './landmarks/ChryslerHall.js';
export { buildScopeArena } from './landmarks/ScopeArena.js';
export { buildScopePlaza } from './landmarks/ScopePlaza.js';

// Keep one landing panel or folded stair slab together. Split the trim
// where a run jumps to another flight, parapet or planting bed.
export function podiumRanges(group) {
  const wall = meshTriangleRanges(8, 96), shell = surface.castStone();
  return indexMaterialRanges(group, [
    [surface.landingBrick(), 2], [surface.landingStone(), 2], [surface.stairStone(), 10],
    [surface.planterFinish(), meshTriangleRanges(4, 240)], [surface.hedge(), meshTriangleRanges(4, 160)],
    [surface.bronze(), wall], [surface.coping(), wall], [surface.concrete(), wall],
    [surface.ribbed(), wall], [surface.granite(), wall],
  ], ({ material, geometry }) => {
    // Keep each coffer's quads together, splitting at shafts and eaves.
    if (material !== shell) return 128;
    return nearbyPartRanges(geometry.attributes.position.array, { trianglesPerPart: 2, radius: 3, maxParts: 13 });
  });
}

export function gardenRanges(gardens) {
  const pool = gardens.surface, cloth = surface.flagCloth(), ripples = surface.ripples();
  const froth = surface.aeration(), plume = surface.poolPlume();
  // Keep the two sides of each planting bed separate. Cut the longer
  // stepped stone courses at most every 36 quads around the terrace.
  const bed = meshTriangleRanges(2, 144), stone = meshTriangleRanges(4, 72);
  // The water, flags and seat instances keep their own buffers. Cut
  // static courses before sharing corners across neighboring runs.
  const fixed = [
    [surface.bronze(), bed], [surface.galleryShrubs(), bed], [surface.planting(), bed], [surface.poolRim(), bed],
    [surface.terraceStone(), stone], [surface.granite(), stone], [surface.poolApron(), 2],
    [surface.globe(), 440], // 20 sectors of 22 triangles per globe
    [surface.aluminium(), meshTriangleRanges(10.8, 104)],
    // Keep the foot, shaft and arm sections whole at each light.
    [surface.castStone(), ({ geometry }) => nearbyPartRanges(geometry.attributes.position.array, {
      trianglesPerPart: 12, radius: 4, maxParts: 10,
    })],
    // Each bevel profile row spans four quads. Split at two seat bays.
    [surface.poolFascia(), ({ geometry }) => nearbyPartRanges(geometry.attributes.position.array, {
      trianglesPerPart: 8, radius: 2 * SEAT_PITCH, maxParts: 12,
    })],
  ];
  return {
    // A whole flag includes its fixed hoist. Its 1.94 m of cloth can
    // never reach farther than 2 m from that edge, even at full gust.
    cullRanges({ geometry, material, isPoints, userData }) {
      if (material === ripples) return 'bounds';
      if (isPoints) return !!userData.airborneCount;
      if (geometry.index && geometry.index.usage !== StaticDrawUsage) return false;
      if (material === cloth) return true;
      if (geometry.attributes.position.usage !== StaticDrawUsage) return false;
      // The remaining surfaces have fixed positions. Compact in draw
      // order across gaps, retaining the pool's animated UV buffer.
      return 'compactUnion';
    },
    // The initial high arcs span the nozzles and crest to within
    // 1 cm. Low drops can travel up to 0.78 m from their landing.
    rangePadding: mesh => mesh.isPoints ? 0.8 : mesh.material === cloth ? 2 : 0,
    rangeSize: indexMaterialRanges(gardens.group, fixed, mesh => {
      const { material, geometry } = mesh;
      if (mesh.isPoints) return mesh.userData.airborneCount;
      if (material === cloth) return geometry.index.count / (3 * FLAG_COUNT);
      // Take a quarter of each 52-quad water row. Each brick course
      // wraps all four sides, so stop at each corner of the apron.
      if (geometry === pool.geometry) return 26;
      // Each jet has three fans. Keep four rows of six quads together.
      if (material === plume) return 48;
      if (material === froth) return 2;
      // The fluted walls and flowers use the same cuts as the hedges
      // without trying to share corners across their hard edges.
      return bed(mesh);
    }),
  };
}
