import { quality } from '../../../render/Quality.js';
import { Pedestrians } from './Pedestrians.js';

/** The most people at once, by how much picture the machine's been asked for (render/Quality.js). */
const MOST = { high: 64, medium: 40, low: 24 };

export class StreetPedestrians extends Pedestrians {
  constructor(ground, paths, max = MOST[quality.name] ?? MOST.medium) {
    const { rects, trafficRoutes, junctionPhase } = ground;
    const driving = () => !!ground.traffic?.enabled;
    super(ground.group, {
      paths,
      inside: (x, z) => rects.some((r) => x >= r.minX && x <= r.maxX && z >= r.minZ && z <= r.maxZ),
      colliders: ground.colliders,
      groundAt: (x, z) => ground.groundAt(x, z),
      road: (x, z) => ground.roadAt(x, z),
      lanes: trafficRoutes.map((route, i) => ({ ...route, vehicles: () => (driving() ? ground.traffic.routes[i]?.queue : null) })),
      // (With the traffic switched off there's nothing to wait for: every light holds its cars.)
      signalAt: junctionPhase && ((name, seconds) => (driving() ? junctionPhase(seconds)[name] : 'r')),
      people: () => ground.game.players.map((p) => p.walk?.pos),
      max,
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
