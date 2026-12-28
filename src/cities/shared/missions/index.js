/**
 * Things to find on a city's street: places discovered by walking up to them, Easter eggs, and
 * missions done in steps. One framework for every city, and a pack of plain data for each.
 *
 *   schema.js     what a pack is, and the refusal of one that isn't (definePack)
 *   privacy.js    what a pack's words may say: no brand, no real person, no door's number, nothing indoors
 *   triggers.js   near a point, in a zone, F at a spot, all of / any of / one after another
 *   Engine.js     what's found and what's left, with nothing of the game in it
 *   store.js      what's found, and whose the tracker's line is, kept in this browser for the next visit
 *   mode.js       is this the stream, or a picture being taken? Then none of it
 *   effects.js    what a find does besides its toast (a sound, confetti, a dance)
 *   Missions.js   the Engine put to work in the game: the walker, Explore's F spots, the HUD
 *   Hud.js        the count in the corner, the toast, the list (missions.css)
 *   packs/        the packs: norfolk.js is Norfolk's; sf.js is a start on San Francisco's
 *
 * A city has them by saying so in its manifest (cities/<id>/index.js), as it says everything else:
 *
 *   missions: () => import('../shared/missions/packs/norfolk.js'),
 *
 * and boot.js calls attach() once there's a game. A city that says nothing has nothing: none of
 * this is fetched for it. The module the manifest names exports `pack` (the data), and may export
 * `effects` (functions of its own, by name: effects.js). README.md has the rest.
 */
import { definePack } from './schema.js';
import { Missions } from './Missions.js';
import { onAir, declined } from './mode.js';

export { definePack, checkPack, PackError, KINDS, STREET, LIMITS } from './schema.js';
export { lint, clean } from './privacy.js';
export { Engine } from './Engine.js';
export { Missions } from './Missions.js';
export { onAir, pictured, declined } from './mode.js';
export { EFFECTS } from './effects.js';
export { Finishes, finish, recall, rerun, taken, FINISHED } from './finish.js';
export { localStore, memoryStore, keyFor } from './store.js';

/**
 * Sets a city's pack going in `game`, and resolves with its Missions (also left as
 * `game.missions`); or with null where there's to be none: on the stream, with ?missions=0, or for
 * a city with no pack.
 *
 * `stream`: boot.js's own word that this is the stream (the page says so too: mode.js).
 * `pack`: the pack, or what fetches it; the city's own (`game.city.missions`) unless it's given.
 * `Hud`: what shows it (Hud.js unless given; null for nothing on the screen).
 */
export async function attach(game, { stream = false, pack = game?.city?.missions, Hud = undefined, env = globalThis, ...rest } = {}) {
  if (!game || !pack || stream || onAir(game, env) || declined(env)) return null;
  if (game.missions) return game.missions;
  const [module, hud] = await Promise.all([typeof pack === 'function' ? pack() : pack, Hud === undefined ? import('./Hud.js').then((m) => m.Hud) : Hud]);
  const data = definePack(module?.pack ?? module?.default ?? module);
  if (game.city?.id && data.city !== game.city.id) throw new Error(`[missions] that pack is for "${data.city}", and this is "${game.city.id}"`);
  // (The stream may have begun while that was fetched.)
  if (onAir(game, env) || game.missions) return game.missions ?? null;
  const missions = new Missions(game, data, { Hud: hud, effects: module?.effects ?? {}, env, ...rest });
  game.on('tick', (dt) => missions.update(dt));
  game.missions = missions;
  return missions;
}
