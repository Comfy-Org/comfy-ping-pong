import { Group } from 'three';
import { CityChunks } from '../shared/CityChunks.js';
import { WALK } from './frame.js';
import { STREET } from './landmarks/Podium.js';
import { waterfront } from './landmarks/WatersideWaterfront.js';
import { building, SCOPE_ARENA, CHRYSLER_HALL } from './plan.js';

// Keep the authored buffers nearby and compact repeated detail at distance.
// The same indices are safe for the sun, camera cuts and long-lens photos.
export const propLOD = { instanceLOD: { midAt: 80, farAt: 220, hysteresis: 12 } };

// These opaque fittings can share a buffer between the sun and camera
// while leaving offscreen casters out of the camera draw.
export const streetProps = { ...propLOD, cullInstances: 'perPass' };

// The aerial view can be directly above a row of small street details.
// Use the height above each batch as well as the distance along the ground.
// Hold each compact index until the camera comes 12 m back inside the cut.
export const avenueProps = {
  ...streetProps,
  instanceLOD: { ...propLOD.instanceLOD, distantAt: 320, includeHeight: true, returnHysteresis: 12 },
};

// The plaza, lamps, railings and tree rows contribute to the initial reflection
// captures, contact shadows and collision index. Keep their full geometry
// anywhere the camera or the sun can see it.
export function streetChunks(street, shadows, benches, mass) {
  const arena = building(SCOPE_ARENA);
  const hall = building(CHRYSLER_HALL);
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
      ...streetProps,
      load: () => import('./props/TownPointFurniture.js'),
      build: ({ parkFurniture }) => {
        const group = new Group();
        parkFurniture({ mass, group, colliders: street.colliders, shadows, street: STREET }, waterfront);
        return { group };
      },
    },
    arena && {
      id: 'arena', cullRanges: true,
      bounds: { minX: -84, maxX: 55, minZ: -107, maxZ: 32, minY: -2, maxY: 36 },
      load: () => import('./landmarks/ScopeArena.js'),
      build: ({ buildScopeArena }) => buildScopeArena(arena.ring, shadows),
    },
    {
      id: 'pavilion', cullRanges: true,
      bounds: { minX: 15, maxX: 67, minZ: 130, maxZ: 158, minY: -2, maxY: 12 },
      load: () => import('./landmarks/PerryPavilion.js'),
      build: ({ buildPavilion }) => buildPavilion(shadows),
    },
    hall && {
      id: 'hall', cullRanges: true,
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
    // prepares the two rows below. Cull the scattered crowns individually
    // and trim the merged Monticello planters along the same walk.
    {
      id: 'trees-downtown',
      bounds: WALK,
      cullInstances: 'perPass',
      cullRanges: true,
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
