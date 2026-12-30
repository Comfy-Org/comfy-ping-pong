import { StaticDrawUsage } from 'three';
import { nearbyPartRanges, nearbyTriangleRanges } from '../shared/StaticRange.js';
import { FLAG_COUNT, SEAT_PITCH } from './landmarks/Terrace.js';
import * as surface from './materials.js';

// Fetch the two builders together, then install them on opposite sides
// of the podium build so the paving, shadows and bench sites stay in order.
export { buildScopeArena } from './landmarks/ScopeArena.js';
export { buildScopePlaza } from './landmarks/ScopePlaza.js';

export function gardenRanges(gardens) {
  // Split at gaps between planting beds and tree wells. Cap dense
  // foliage runs at 288 triangles.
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
  return {
    // A whole flag includes its fixed hoist. Its 1.94 m of cloth can
    // never reach farther than 2 m from that edge, even at full gust.
    cullRanges({ geometry, material, isPoints, userData }) {
      if (material === ripples) return 'bounds';
      if (isPoints) return !!userData.airborneCount;
      return (material === cloth || geometry.attributes.position.usage === StaticDrawUsage) &&
        (!geometry.index || geometry.index.usage === StaticDrawUsage);
    },
    // The initial high arcs span the nozzles and crest to within
    // 1 cm. Low drops can travel up to 0.78 m from their landing.
    rangePadding: mesh => mesh.isPoints ? 0.8 : mesh.material === cloth ? 2 : 0,
    rangeSize({ material, geometry, isPoints, userData }) {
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
      if (material === terrace) return nearbyTriangleRanges(xyz, 26, 240);
      // Cap granite basin and wall runs at 96 triangles, the size of one pool nozzle.
      if (material === granite) return nearbyTriangleRanges(xyz, 26, 96);
      // Split the white water at gaps between jets without reordering transparent faces.
      if (material === froth) return nearbyTriangleRanges(xyz, 15);
      // Four rows of six quads per range keep each jet's three fans separate.
      if (material === plume) return 48;
      // Three runs cover the mount and cleats. Keep the shaft and finial
      // together, then split at the jump down to the next pole's base.
      if (material === flagpoles) return nearbyTriangleRanges(xyz, 10.8, 104);
      return groupedSurfaces.has(material) ? nearbyTriangleRanges(xyz, 6, 288) : 36;
    },
  };
}
