import { Group } from 'three';
import { CityChunks } from '../shared/CityChunks.js';
import { nearbyTriangleRanges } from '../shared/StaticRange.js';
import { WALK } from './frame.js';
import { STREET } from './landmarks/Podium.js';
import { waterfront } from './landmarks/WatersideWaterfront.js';
import { entryTimber, galleryShrubs, planterFinish, ribbed } from './materials.js';
import { building, SCOPE_ARENA, CHRYSLER_HALL } from './plan.js';

// Count camera height so an aerial view can reuse vertices even on props
// directly below it. Hold each tier for 12 m on either side of a cut.
export const propLOD = {
  instanceLOD: { midAt: 80, farAt: 220, includeHeight: true, hysteresis: 12, returnHysteresis: 12 },
};

// These opaque fittings can share a buffer between the sun and camera
// while leaving offscreen casters out of the camera draw.
export const streetProps = { ...propLOD, cullInstances: 'perPass' };

// Hold the wider vertex reuse through small zoom reversals. It changes
// only the index buffer, so keeping it down to 296 m loses no detail.
export const avenueProps = {
  ...streetProps,
  instanceLOD: { ...propLOD.instanceLOD, distantAt: 320, distantReturnHysteresis: 24 },
};

// Small batches of steps, frames and glazing can span several entrances.
// Keep coarser ranges on dense surfaces such as the dome and canopy.
const plazaRanges = {
  cullRanges: true,
  rangeSize({ geometry, material, castShadow }) {
    const triangles = (geometry.index?.count ?? geometry.attributes.position.count) / 3;
    // A single box across separate entrances can cover the gaps between them.
    // Test flat glass a pane at a time and the curved gallery in short runs.
    if (material.transparent && !castShadow) return triangles <= 512 ? 2 : 48;
    return triangles <= 512 ? 12 : 192;
  },
};

// The plaza, lamps, railings and tree rows contribute to the initial reflection
// captures, contact shadows and collision index. Keep their full geometry
// anywhere the camera or the sun can see it.
export function streetChunks(street, shadows, benches, mass) {
  const arena = building(SCOPE_ARENA);
  const hall = building(CHRYSLER_HALL);
  let galleryRadii;
  // The street and quay share post castings. Keep each run in its original
  // batches so intersecting panels and posts retain their draw order.
  let castings;
  const rails = (section, minX, maxX, minZ, maxZ) => ({
    id: `railings-${section}`,
    bounds: { minX, maxX, minZ, maxZ, minY: -2, maxY: 0 },
    ...streetProps,
    load: () => import('./props/WatersideRailings.js'),
    build: ({ railingCastings, buildWatersideRailings }) => {
      castings ??= railingCastings();
      const result = buildWatersideRailings(shadows, section, castings);
      street.colliders.push(...result.colliders);
      return result;
    },
  });
  // The street layout supplies the sites and the podium supplies the ground
  // heights. Both are ready by the time Ground builds these two rows.
  function treeRow(name, sites, build) {
    const group = new Group();
    group.name = name;
    if (sites.length) {
      for (const mesh of build(sites, street.podium?.groundAt, shadows)) {
        mesh.castShadow = mesh.receiveShadow = true;
        group.add(mesh);
      }
    }
    return { group };
  }
  return new CityChunks(street.group, [
    // The seating pads join the shared massing before the festival stage.
    {
      id: 'town-point-furniture',
      bounds: { minX: -440, maxX: -70, minZ: 930, maxZ: 1080, minY: -2, maxY: 4 },
      // The twin pendants share matching corners beyond the adjacent face.
      ...avenueProps,
      load: () => import('./props/TownPointFurniture.js'),
      build: ({ parkFurniture }) => {
        const group = new Group();
        parkFurniture({ mass, group, colliders: street.colliders, shadows, street: STREET }, waterfront);
        return { group };
      },
    },
    arena && {
      id: 'arena', cullRanges: true,
      // Resolve materials after the arena loads. Split planting at gaps
      // between beds and keep each entrance canopy together across its doors.
      rangeSize(mesh) {
        galleryRadii ??= new Map([
          [ribbed(), 6], [galleryShrubs(), 6], [planterFinish(), 6], [entryTimber(), 16],
        ]);
        const radius = galleryRadii.get(mesh.material);
        if (!radius) return plazaRanges.rangeSize(mesh);
        return nearbyTriangleRanges(mesh.geometry.attributes.position.array, radius);
      },
      bounds: { minX: -84, maxX: 55, minZ: -107, maxZ: 32, minY: -2, maxY: 36 },
      load: () => import('./landmarks/ScopeArena.js'),
      build: ({ buildScopeArena }) => buildScopeArena(arena.ring, shadows),
    },
    {
      id: 'pavilion', cullRanges: true,
      // Split at jumps between trusses and rows of fabric on the 42 m
      // roof. Retain the triangle cap for dense braces and pleats.
      rangeSize: ({ geometry }) => nearbyTriangleRanges(geometry.attributes.position.array, 18, 192, geometry.index?.array),
      bounds: { minX: 15, maxX: 67, minZ: 130, maxZ: 158, minY: -2, maxY: 12 },
      load: () => import('./landmarks/PerryPavilion.js'),
      build: ({ buildPavilion }) => buildPavilion(shadows),
    },
    hall && {
      id: 'hall', ...plazaRanges,
      bounds: { minX: 47, maxX: 131, minZ: 30, maxZ: 95, minY: -2, maxY: 30 },
      load: () => import('./landmarks/ChryslerHall.js'),
      build: ({ buildChryslerHall }) => buildChryslerHall(hall.ring, shadows, benches),
    },
    // The paving and railings use the same sites. Install the lamps first
    // to preserve the order of contact shadows and colliders.
    {
      id: 'lamps-downtown',
      bounds: { minX: -175, maxX: -5, minZ: 285, maxZ: 405, minY: -2, maxY: 3 },
      ...streetProps,
      load: () => import('./props/WatersideLamps.js'),
      build: ({ buildWatersideLamps }) => {
        const result = buildWatersideLamps(shadows);
        street.colliders.push(...result.colliders);
        return result;
      },
    },
    rails('granby', -175, -161, 286, 403),
    rails('quay', -191, 86, 1010, 1099),
    // The downtown pass records all trunk colliders in site order and
    // prepares the two rows below. Use the same height-aware tiers for
    // the scattered crowns and trim the merged Monticello planters separately.
    {
      id: 'trees-downtown',
      bounds: WALK,
      ...avenueProps,
      // Split at gaps between Monticello planters and let the camera and
      // sun trim low edging independently of the taller planting.
      cullRanges: true,
      rangeSize: ({ geometry }) => nearbyTriangleRanges(geometry.attributes.position.array, 2),
      load: () => import('./props/Trees.js'),
      build: ({ buildTrees }) => {
        street.trees = buildTrees(street.treeSites(), street.podium?.groundAt, shadows);
        return street.trees;
      },
    },
    {
      id: 'trees-brambleton',
      bounds: { minX: -440, maxX: 440, minZ: -280, maxZ: 50, minY: -4, maxY: 16 },
      ...avenueProps,
      load: () => import('./props/BrambletonTrees.js'),
      build: ({ brambletonTrees }) => treeRow('Brambleton trees', street.trees.avenue, brambletonTrees),
    },
    {
      id: 'trees-saint-pauls',
      bounds: { minX: -100, maxX: 440, minZ: -440, maxZ: 440, minY: -4, maxY: 16 },
      ...avenueProps,
      load: () => import('./props/BoulevardTrees.js'),
      build: ({ boulevardTrees }) => treeRow('Saint Pauls trees', street.trees.boulevard, boulevardTrees),
    },
  ].filter(Boolean));
}
