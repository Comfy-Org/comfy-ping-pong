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
export const BEARING = (22.5 * Math.PI) / 180;
const COS = Math.cos(BEARING);
const SIN = Math.sin(BEARING);

/** Metres [east, north] of the data's origin → the scene's [x, z]. */
export const toGame = ([e, n]) => [e * COS - n * SIN, -(e * SIN + n * COS)];

/** Measure metres along an edge and out from it, for both the map and the scene. */
export function edgeFrame(a, b) {
  const dx = b[0] - a[0], dz = b[1] - a[1], length = Math.hypot(dx, dz);
  const point = (t, out = 0) => [a[0] + (t * dx + out * dz) / length, a[1] + (t * dz - out * dx) / length];
  return { point, length, nx: dz / length };
}

/** A compass bearing (degrees, clockwise from north) and a height above the horizon (degrees) → the direction that way, as the scene has it: [x, y, z]. */
export function toward(bearing, elevation = 0) {
  const a = (bearing * Math.PI) / 180;
  const up = (elevation * Math.PI) / 180;
  const [x, z] = toGame([Math.sin(a) * Math.cos(up), Math.cos(a) * Math.cos(up)]);
  return [x, Math.sin(up), z];
}

// Fixed limits used to trim the original downtown scenery.
export const CORE = Object.freeze({ minX: -430, maxX: 430, minZ: -430, maxZ: 430 });

// Envelope for cameras, map sampling and the road grid. The floor
// follows the waterfront inside this box (WaterfrontLayout.js).
export const WALK = Object.freeze({ ...CORE, minX: -590, maxZ: 1100 });
