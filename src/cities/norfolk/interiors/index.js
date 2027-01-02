import { defineInterior } from '../../shared/interiors/define.js';
import { building, CHRYSLER_HALL, SCOPE_ARENA } from '../plan.js';
import { hallFrontage, hallPortals } from './hallFrontage.js';
import { arenaEntrances } from './arenaEntrances.js';

/**
 * Norfolk's public interiors: the rooms off its streets that you can walk into
 * (shared/interiors/index.js says what one is, and how it's fetched and let go).
 *
 * The city's manifest points here (`interiors` in ../index.js), and this is fetched once the game's
 * going. It's the list and nothing heavier: each interior's geometry is a chunk of its own, behind
 * its load().
 *
 * Only what the public walks through is opened: a foyer, a concourse. Not an office, not a room
 * behind a stage door. And nothing in any of them is lettered.
 *
 * To open another: write its plan and its build beside these, and add it to the list.
 */

/** The box round a footprint ([x, z] points). */
function boxOf(ring) {
  const xs = ring.map((p) => p[0]);
  const zs = ring.map((p) => p[1]);
  return { minX: Math.min(...xs), maxX: Math.max(...xs), minZ: Math.min(...zs), maxZ: Math.max(...zs) };
}

const hall = building(CHRYSLER_HALL);
const hallBox = hall && boxOf(hall.ring);
const arena = building(SCOPE_ARENA);

export const interiors = [
  hallBox &&
    defineInterior({
      id: 'chrysler-hall-foyer',
      name: 'Chrysler Hall',
      kind: 'foyer',
      zone: { id: 'chrysler-hall-foyer', name: 'Chrysler Hall foyer' },
      portals: hallPortals(hallFrontage(hallBox)),
      load: () => import('./HallLobby.js'),
      build: ({ buildHallLobby }) => buildHallLobby(hallBox),
    }),
  arena &&
    defineInterior({
      id: 'scope-arena-concourse',
      name: 'Scope Arena',
      kind: 'concourse',
      zone: { id: 'scope-arena-concourse', name: 'Scope Arena concourse' },
      // Its five banks of doors, all round the drum: it's fetched as you come up to any one of them.
      portals: arenaEntrances(arena.ring).portals,
      load: () => import('./ArenaConcourse.js'),
      build: ({ buildArenaConcourse }) => buildArenaConcourse(arena.ring),
    }),
].filter(Boolean);
