import { StreetPedestrians } from '../shared/npcs/StreetPedestrians.js';
import { plan } from './plan.js';

/**
 * People on Norfolk's sidewalks: what Norfolk tells cities/shared/npcs about itself, and nothing
 * about how a person walks (that's the same in every city, and is all in there).
 *
 *   where they walk    the map's own sidewalks, crossings and footpaths (plan.paths), on the ground
 *                      the game lets you walk on (Ground.rects)
 *   what's in the way  the street's colliders: walls, trees, lamps, benches, parked cars
 *   the traffic        the two lanes of Saint Paul's Boulevard and whatever's driving them, and
 *                      the lights at Brambleton Avenue, now and a little ahead (junctionPhase)
 *   the signals        which crossings a light of the scene's governs (below)
 *   who else is about  the players
 *
 * THE SIGNALS. The map marks eighty-seven of the crossings people walk as signalled, but a person
 * can only wait for a light that changes, and the scene runs one junction's: Saint Paul's Boulevard at
 * Brambleton Avenue (props/Signals.js, the `brambleton` and `saintPauls` circuits). All four of the
 * map's crossings there are waited at:
 *
 *   1018874675, 1304460573   Saint Paul's, south of the junction   by the lanes' own stop lines
 *   1018874677               Saint Paul's, north of it             the same (Lanes.js finds them)
 *   1018874676               Brambleton, east of it                named here: LIT
 *
 * Every other signal head in the scene is a steady one: green for the through street, red for the
 * side street, drawn once. At those, a side street's cars are held for good and people walk, and
 * the through street has nobody driving it, so there's no turn to wait for and people cross as
 * they come. The one place it shows is Wood and Charlotte, the only junction with pedestrian
 * heads: two show a steady walk (over the side streets; people walk) and the pair over the
 * boulevard a steady hand, with the boulevard's traffic never stopping there. Nobody crosses
 * under that hand (HAND): they use the crossing twenty metres north, which has no head, and take
 * a gap in the traffic as before. When that junction's lights are made to change, its crossings
 * go in LIT instead, by the name of the light that holds the cars.
 *
 * `?npcs=0` on the address leaves them out. They're made after the street's reflections are taken,
 * and aren't drawn (or moved) while one of the fixed views is being pictured, so those pictures are
 * as they were.
 */

/**
 * Footways the map has that nobody can walk in this scene: the decks over the expressway, which
 * aren't built, and three the map itself marks as closed.
 */
export const SHUT = new Set([408624619, 408470344, 408470349, 408470350, 407973521, 407973525, 1180514587]);

/**
 * A crossing with a light and no lane of ours over it: which light holds the cars there. (The
 * crossings of Saint Paul's lanes find their own light, from where the lanes stop: Lanes.js.)
 */
export const LIT = new Map([[1018874676, 'brambleton']]);

/** A crossing whose pedestrian head shows a steady hand: nobody sets out on it. */
export const HAND = new Set([1324742399]);

/** Norfolk's paths as the crowd is given them: what can't be walked left out, and each signalled crossing told its light. */
export function norfolkPaths(paths = plan.paths) {
  return paths.filter((p) => !SHUT.has(p.id) && !HAND.has(p.id)).map((p) => (LIT.has(p.id) ? { ...p, signal: LIT.get(p.id) } : p));
}

export function norfolkPedestrians(ground) {
  return new StreetPedestrians(ground, norfolkPaths());
}
