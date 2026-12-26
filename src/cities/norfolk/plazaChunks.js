import { CityChunks } from '../shared/CityChunks.js';
import { building, SCOPE_ARENA, CHRYSLER_HALL } from './plan.js';

// The bounds include the projecting roof, buttresses and steps. All three
// are needed at startup, including for the one-time reflection captures.
// Keep their full geometry anywhere the camera or the sun can see it.
export function plazaChunks(parent, shadows, benches) {
  const arena = building(SCOPE_ARENA);
  const hall = building(CHRYSLER_HALL);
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
  ].filter(Boolean));
}
