import { StaticDrawUsage } from 'three';
import { indexStaticRanges } from '../shared/IndexedRanges.js';
import { nearbyPartRanges, nearbyTriangleRanges } from '../shared/StaticRange.js';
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
  const stairs = new Map([
    [surface.landingBrick(), 2], [surface.landingStone(), 2], [surface.stairStone(), 10],
  ]);
  const grouped = new Set([
    surface.bronze(), surface.coping(), surface.concrete(), surface.ribbed(), surface.granite(),
  ]);
  const border = surface.planterFinish(), hedge = surface.hedge(), shell = surface.castStone();
  const fixed = new Set([border, hedge, ...grouped, ...stairs.keys()]);
  return indexStaticRanges(group, fixed, ({ material, geometry }) => {
    const xyz = geometry.attributes.position.array;
    if (material === border) return nearbyTriangleRanges(xyz, 4, 240);
    if (material === hedge) return nearbyTriangleRanges(xyz, 4, 160);
    // Group the shell by whole quads, at most one coffer's worth per
    // range. Split at gaps between the shafts and the projecting eaves.
    if (material === shell) return nearbyPartRanges(xyz, { trianglesPerPart: 2, radius: 3, maxParts: 13 });
    // Split the folded walls and coping at returns within a landing.
    if (grouped.has(material)) return nearbyTriangleRanges(xyz, 8, 96);
    return stairs.get(material) ?? 128;
  });
}

export function gardenRanges(gardens) {
  // Split at gaps between planting beds and tree wells. Cap dense
  // foliage runs at 144 triangles.
  const groupedSurfaces = new Set([
    surface.concrete(), surface.bronze(),
    surface.ribbed(), surface.galleryShrubs(), surface.planting(), surface.planterFinish(),
    // Successive coping stones alternate between opposite sides of the pool.
    surface.poolRim(),
  ]);
  const lightStandard = surface.castStone(), globe = surface.globe();
  const terrace = surface.terraceStone(), fascia = surface.poolFascia(), granite = surface.granite();
  const pool = gardens.surface, apron = surface.poolApron();
  const cloth = surface.flagCloth(), ripples = surface.ripples();
  const froth = surface.aeration(), plume = surface.poolPlume(), flagpoles = surface.aluminium();
  // Only pack the fixed stone, metal and foliage batches. The water,
  // flags and seat instances keep their own buffers and update paths.
  const fixed = new Set([
    lightStandard, globe, terrace, fascia, granite, flagpoles,
    surface.bronze(), surface.galleryShrubs(), surface.planting(), surface.poolRim(),
  ]);
  return {
    // A whole flag includes its fixed hoist. Its 1.94 m of cloth can
    // never reach farther than 2 m from that edge, even at full gust.
    cullRanges({ geometry, material, isPoints, userData }) {
      if (material === ripples) return 'bounds';
      if (isPoints) return !!userData.airborneCount;
      if (geometry.index && geometry.index.usage !== StaticDrawUsage) return false;
      if (material === cloth) return true;
      if (geometry.attributes.position.usage !== StaticDrawUsage) return false;
      // Keep the original flat normals on the planters and leaves. Pack
      // their visible ranges in order, skipping the gaps between beds.
      return fixed.has(material) || groupedSurfaces.has(material) ? 'compactUnion' : true;
    },
    // The initial high arcs span the nozzles and crest to within
    // 1 cm. Low drops can travel up to 0.78 m from their landing.
    rangePadding: mesh => mesh.isPoints ? 0.8 : mesh.material === cloth ? 2 : 0,
    rangeSize: indexStaticRanges(gardens.group, fixed, ({ material, geometry, isPoints, userData }) => {
      if (isPoints) return userData.airborneCount;
      if (material === cloth) return geometry.index.count / (3 * FLAG_COUNT);
      // Take a quarter of each 52-quad water row. Each brick course
      // wraps all four sides, so stop at each corner of the apron.
      if (geometry === pool.geometry) return 26;
      if (material === apron) return 2;
      if (geometry.index) return 36;
      const xyz = geometry.attributes.position.array;
      // Keep each globe intact. Its 20 sectors have 22 triangles each.
      if (material === globe) return 440;
      // The foot, shaft and arms share a 12-triangle stride. Split at
      // gaps between posts and cap runs at the size of a rib and arm.
      if (material === lightStandard) return nearbyPartRanges(xyz, {
        trianglesPerPart: 12, radius: 4, maxParts: 10,
      });
      // Each facing stone spans four quads per profile row, including
      // the bevels. Split after two bays and cap short corner runs.
      if (material === fascia) return nearbyPartRanges(xyz, {
        trianglesPerPart: 8, radius: 2 * SEAT_PITCH, maxParts: 12,
      });
      // Cap terrace, basin and wall runs at the size of one pool nozzle.
      if (material === terrace || material === granite) return nearbyTriangleRanges(xyz, 6, 96);
      // Split the white water at gaps between jets without reordering transparent faces.
      if (material === froth) return nearbyTriangleRanges(xyz, 15);
      // Four rows of six quads per range keep each jet's three fans separate.
      if (material === plume) return 48;
      // Three runs cover the mount and cleats. Keep the shaft and finial
      // together, then split at the jump down to the next pole's base.
      if (material === flagpoles) return nearbyTriangleRanges(xyz, 10.8, 104);
      return groupedSurfaces.has(material) ? nearbyTriangleRanges(xyz, 3, 144) : 36;
    }),
  };
}
