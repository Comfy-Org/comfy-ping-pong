import { building, CHRYSLER_HALL, SCOPE_ARENA } from './plan.js';
import { circle } from './interiors/arenaEntrances.js';
import { hallFrontage } from './interiors/hallFrontage.js';

// The street chunks, doors and streamed rooms use the same surveyed
// footprints. Keep the room plans out of this shared layout.
const arena = building(SCOPE_ARENA);
export const arenaDrum = arena && circle(arena.ring);
const hall = building(CHRYSLER_HALL);
export const hallFront = hall && hallFrontage(hall.box);
