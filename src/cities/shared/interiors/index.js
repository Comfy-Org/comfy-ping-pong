/**
 * Public interiors: rooms off a city's street that you can walk into. A hall's foyer, an arena's
 * concourse, the lobby of a building. For any city, through one small list.
 *
 * WHAT A CITY DOES
 *
 *   1. Its manifest (cities/<id>/index.js) gets one line, beside `world`:
 *
 *        interiors: () => import('./interiors/index.js'),
 *
 *   2. That file exports the list:
 *
 *        import { defineInterior } from '../../shared/interiors/define.js';
 *        export const interiors = [
 *          defineInterior({
 *            id: 'hall-foyer', name: 'The Hall', kind: 'foyer',
 *            portals: [{ id: 'front', at: { x, z, yaw }, inside: { x, z } }],
 *            load: () => import('./HallFoyer.js'),                 // a chunk of its own
 *            build: (module, { game, explore, street, def }) => module.buildHallFoyer(),
 *          }),
 *        ];
 *
 *   3. build() hands back the room: { group, rects, colliders, camRects, camBlocks, floor, … }
 *      (Interiors.js lists all of it). kit.js has what a lobby's fitted out with, materials.js the
 *      surfaces, and kit.js's plainRoom() is a whole room to start from. A room needn't be square:
 *      shapes.js turns a round wall, or anything standing at an angle, into the boxes a walker is
 *      stopped by, and kit.js lays floors, carpets, ceilings and rails round a ring. Nor on one
 *      level: storeys.js keeps a room with a stair up to a landing or a gallery, a set of lists to
 *      each storey, and kit.js has the railing that follows the stair. Nor small: a storey's walls
 *      can be worked out when it's first walked on, and of a great many the camera's handed only
 *      those near you (storeys.js: `near`). A rail that's drawn along a line of posts is walled
 *      along the same line (shapes.js: `fence`), so you're stopped where it's drawn; and a storey
 *      that says how high its floor is everywhere (`camFloor`) keeps the camera over its treads
 *      and decks when it's tilted low, as its walls keep it in. Where the building's own floors
 *      don't quite meet (a straight stair up to a landing cut on a curve), kit.js lays a plate
 *      over any outline, flush or proud (`plate`), and shapes.js says what's on it (`within`).
 *
 * That's all. Nothing in the city's street is edited: the marks at the doors, the F at each of
 * them, the fetching and the letting go are done from here, given the list. San Francisco and
 * Norfolk are the same to it (their streets answer the same few things: world/Lobby.js,
 * cities/norfolk/Ground.js), and a city without the line has no interiors and fetches none of this.
 *
 * WHAT HAPPENS
 *
 *   open.js        called once by world/Explore.js as the street goes up: fetches the rest, for a city that asks
 *   define.js      the list, checked. No three.js: a map or a check can read it
 *   Streamed.js    one interior's geometry on ../CityChunks.js: fetched and built within `loadWithin`
 *                  of a door (14 m), let go `unloadBeyond` away (45 m) after `linger` seconds (4).
 *                  It's the nearest door that counts: a building with doors all round it isn't
 *                  near for standing between two of them
 *   Interiors.js   the manager: the doors, going in and out, and Explore's walls while you're in
 *   Portal.js      the mark on the ground at a door
 *   Fade.js        the dip to dark as you go through one
 *   kit.js materials.js   floors, seats, planting, rope lines, railings, doors that stay shut; and their surfaces
 *   shapes.js      walls that aren't square to the scene, and rails along a line of posts, as boxes;
 *                  and whether a place is on an outline. No three.js
 *   storeys.js     a room on more than one storey: which you're on, a flight of steps, which of its
 *                  walls the camera need ask about, and the floor it's kept over. No three.js
 *
 * WHAT'S ALLOWED IN ONE
 *
 * The scene is on a public stream all day. An interior is a room the public walks through, and
 * says which kind it is (`kind`, one of PUBLIC_KINDS): the list won't take anything else. No
 * offices, no back of house, no rooms behind a staff door; doors that would lead to them are drawn
 * shut and don't open. No lettering, numbers, logos or posters on anything; no people's likenesses.
 */
export { defineInterior, defineInteriors, away, PUBLIC_KINDS, LOAD_WITHIN, UNLOAD_BEYOND, LINGER } from './define.js';
export { openInteriors } from './open.js';
export { Interiors } from './Interiors.js';
export { Streamed, release } from './Streamed.js';
export { Markers } from './Portal.js';
export { Fade } from './Fade.js';
export { Fitout, Batch, plainRoom, FLOOR_FINISH, CARPET_PILE } from './kit.js';
export * as finish from './materials.js';
export * as shapes from './shapes.js';
export { storeys, flight } from './storeys.js';
