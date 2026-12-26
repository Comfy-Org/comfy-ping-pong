import { CityChunks } from '../shared/CityChunks.js';
import { building, SCOPE_ARENA, CHRYSLER_HALL } from './plan.js';

// The plaza and both railing runs contribute to the initial reflection
// captures, contact shadows and collision index. Keep their full geometry
// anywhere the camera or the sun can see it.
export function streetChunks(parent, shadows, benches, colliders) {
  const arena = building(SCOPE_ARENA);
  const hall = building(CHRYSLER_HALL);
  // The street and quay share post castings. Keep each run in its original
  // batches so intersecting panels and posts retain their draw order.
  let castings;
  const rails = (section, minX, maxX, minZ, maxZ) => ({
    id: `railings-${section}`,
    bounds: { minX, maxX, minZ, maxZ, minY: -2, maxY: 0 },
    load: () => import('./props/WatersideRailings.js'),
    build: ({ railingCastings, buildWatersideRailings }) => {
      castings ??= railingCastings();
      const result = buildWatersideRailings(shadows, section, castings);
      colliders.push(...result.colliders);
      return result;
    },
  });
  return new CityChunks(parent, [
    arena && {
      id: 'arena',
      bounds: { minX: -84, maxX: 55, minZ: -107, maxZ: 32, minY: -2, maxY: 36 },
      load: () => import('./landmarks/ScopeArena.js'),
      build: ({ buildScopeArena }) => buildScopeArena(arena.ring, shadows),
    },
    {
      id: 'pavilion',
      bounds: { minX: 15, maxX: 67, minZ: 130, maxZ: 158, minY: -2, maxY: 12 },
      load: () => import('./landmarks/PerryPavilion.js'),
      build: ({ buildPavilion }) => buildPavilion(shadows),
    },
    hall && {
      id: 'hall',
      bounds: { minX: 47, maxX: 131, minZ: 30, maxZ: 95, minY: -2, maxY: 30 },
      load: () => import('./landmarks/ChryslerHall.js'),
      build: ({ buildChryslerHall }) => buildChryslerHall(hall.ring, shadows, benches),
    },
    rails('granby', -175, -161, 286, 403),
    rails('quay', -191, 86, 1010, 1099),
  ].filter(Boolean));
}
