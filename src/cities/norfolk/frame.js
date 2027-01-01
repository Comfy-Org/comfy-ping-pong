/**
 * Norfolk's own frame: where the scene's x and z are on the ground in Virginia.
 *
 * The map data (osm-scope.json, made by scripts/fetch-norfolk-osm.mjs) is in metres east and north
 * of Scope Plaza. Downtown's blocks round the plaza aren't laid out to the compass: Chrysler Hall,
 * the plaza's own edges and Saint Pauls Boulevard all run 22.5° east of north. The scene is turned to
 * them, as San Francisco's is turned 44° to Spear St (world/Lobby.js), so that a wall along the
 * street is a wall along an axis, and a box round a building fits it:
 *
 *   game −z is compass bearing 22.5° (north-north-east: Brambleton Avenue's side of the plaza)
 *   game +x is compass bearing 112.5° (east-south-east: Saint Pauls Boulevard's side)
 *   1 unit = 1 m, and the origin is the data's own (36.8529° N, 76.2869° W)
 *
 * Nothing here needs three.js, or a browser.
 */
import { streetFrame } from '../shared/StreetFrame.js';
export { edgeFrame } from '../shared/StreetFrame.js';

export const BEARING = (22.5 * Math.PI) / 180;
export const { toGame, toward } = streetFrame(BEARING);

// Fixed limits used to trim the original downtown scenery.
export const CORE = Object.freeze({ minX: -430, maxX: 430, minZ: -430, maxZ: 430 });

// Envelope for cameras, map sampling and the road grid. The floor
// follows the waterfront inside this box (WaterfrontLayout.js).
export const WALK = Object.freeze({ ...CORE, minX: -590, maxZ: 1100 });
