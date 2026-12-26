import { defineInterior } from '../../shared/interiors/define.js';
import { building, CHRYSLER_HALL } from '../plan.js';
import { hallLobbyPlan } from './hallLobbyPlan.js';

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

export const interiors = [
  hallBox &&
    defineInterior({
      id: 'chrysler-hall-foyer',
      name: 'Chrysler Hall',
      kind: 'foyer',
      zone: { id: 'chrysler-hall-foyer', name: 'Chrysler Hall foyer' },
      portals: hallLobbyPlan(hallBox).portals,
      load: () => import('./HallLobby.js'),
      build: ({ buildHallLobby }) => buildHallLobby(hallBox),
    }),
].filter(Boolean);
