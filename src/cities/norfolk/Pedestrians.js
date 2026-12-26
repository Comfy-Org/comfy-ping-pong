import { quality } from '../../render/Quality.js';
import { Pedestrians } from '../shared/npcs/index.js';
import { plan } from './plan.js';
import { junctionPhase, norfolkRoutes } from './Traffic.js';

/**
 * People on Norfolk's sidewalks: what Norfolk tells cities/shared/npcs about itself, and nothing
 * about how a person walks (that's the same in every city, and is all in there).
 *
 *   where they walk    the map's own sidewalks, crossings and footpaths (plan.paths), on the ground
 *                      the game lets you walk on (Ground.rects)
 *   what's in the way  the street's colliders: walls, trees, lamps, benches, parked cars
 *   the traffic        the two lanes of Saint Paul's Boulevard and whatever's driving them, and
 *                      the lights at Brambleton Avenue, now and a little ahead (junctionPhase)
 *   who else is about  the players
 *
 * `?npcs=0` on the address leaves them out. They're made after the street's reflections are taken,
 * and aren't drawn (or moved) while one of the fixed views is being pictured, so those pictures are
 * as they were.
 */

/**
 * Footways the map has that nobody can walk in this scene: the decks over the expressway, which
 * aren't built, and three the map itself marks as closed.
 */
const SHUT = new Set([408624619, 408470344, 408470349, 408470350, 407973521, 407973525, 1180514587]);

/**
 * A crossing with a light and no lane of ours over it: which light holds the cars there. (The
 * crossings of Saint Paul's lanes find their own light, from where the lanes stop: Lanes.js.)
 */
const LIT = new Map([[1018874676, 'brambleton']]);

/** The most people at once, by how much picture the machine's been asked for (render/Quality.js). */
const MOST = { high: 64, medium: 40, low: 24 };

class NorfolkPedestrians extends Pedestrians {
  constructor(ground) {
    const { rects } = ground;
    const driving = () => !!ground.traffic?.enabled;
    super(ground.group, {
      paths: plan.paths.filter((p) => !SHUT.has(p.id)).map((p) => (LIT.has(p.id) ? { ...p, signal: LIT.get(p.id) } : p)),
      inside: (x, z) => rects.some((r) => x >= r.minX && x <= r.maxX && z >= r.minZ && z <= r.maxZ),
      colliders: ground.colliders,
      groundAt: (x, z) => ground.groundAt(x, z),
      road: (x, z) => ground.roadAt(x, z),
      lanes: norfolkRoutes.map((route, i) => ({ ...route, vehicles: () => (driving() ? ground.traffic.routes[i]?.queue : null) })),
      // (With the traffic switched off there's nothing to wait for: every light holds its cars.)
      signalAt: (name, seconds) => (driving() ? junctionPhase(seconds)[name] : 'r'),
      people: () => ground.game.players.map((p) => p.walk?.pos),
      max: MOST[quality.name] ?? MOST.medium,
      shadows: quality.name !== 'low',
    });
    this.ground = ground;
  }

  /** A frame of the street's (Ground.update). */
  frame(dt) {
    const { ground } = this;
    this._yield(ground.traffic);
    this.update(dt, { position: ground.game.camera.position, time: ground.trafficTime, hidden: !!ground._photo });
  }

  /**
   * Has the cars stop for these people as they do for a player. Whoever runs the traffic (this
   * street, or the walk itself in builds where it has the traffic's controls) tells it who's on
   * foot each frame; the people out on a lane are added to that list here, on the street's own
   * fleet, so neither caller has to know about them.
   */
  _yield(traffic) {
    if (!traffic || this._yielding === traffic) return;
    this._yielding = traffic;
    const update = traffic.update;
    traffic.update = (dt, options = {}) => {
      const walking = this.inRoad;
      return update.call(traffic, dt, walking.length ? { ...options, pedestrians: [...(options.pedestrians ?? []), ...walking] } : options);
    };
  }
}

/** `?npcs=0`, as the page was asked for: read now, since starting a game tidies the address. */
const OFF = new URLSearchParams(globalThis.location?.search ?? '').get('npcs') === '0';

/** Norfolk's people, for its street (Ground.js); null when the address says to leave them out. */
export function norfolkPedestrians(ground) {
  return OFF ? null : new NorfolkPedestrians(ground);
}
