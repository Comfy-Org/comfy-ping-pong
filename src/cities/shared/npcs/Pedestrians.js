import { WalkGraph } from './WalkGraph.js';
import { Obstacles } from './Obstacles.js';
import { Lanes } from './Lanes.js';
import { Crowd } from './Crowd.js';
import { Cells } from './Cells.js';
import { Figures } from './Figures.js';
import { seeded, chance } from './random.js';

/**
 * People on a city's sidewalks: the one thing a city makes to have them.
 *
 *   const people = new Pedestrians(street.group, {
 *     paths,        // its sidewalks, crossings and footpaths (WalkGraph.js says how)
 *     inside,       // (x, z) → is this ground people can be on? (optional)
 *     colliders,    // what a walker is pushed out of, as world/Explore.js has it (optional)
 *     groundAt,     // (x, z) → y (optional: flat without it)
 *     road,         // (x, z) → is this roadway? Finds the kerbs and islands people wait on (optional)
 *     lanes,        // its traffic's lanes, and what's on them (Lanes.js; optional)
 *     signalAt,     // (name, seconds) → 'g' | 'y' | 'r': a traffic light, now or later (optional)
 *     people,       // () => [{ x, z }]: who else is walking about, the players (optional)
 *     density,      // people to a metre of sidewalk
 *     linger,       // how much standing about there is: 1 as it comes, 0 for none (Crowd.js)
 *     max,          // the most there are at once
 *     lod,          // { size, near, mid, far }: Cells.js
 *   });
 *   people.update(dt, { position: camera.position, time });   // each frame
 *   traffic.update(dt, { pedestrians: [...players, ...people.inRoad] });   // and cars stop for them
 *
 * That's all of a city in it: where its paths are, what's in the way, where its traffic runs. Who
 * the people are, how they walk, how they get round each other and when they cross is the same
 * everywhere (Crowd.js, Figure.js), and how many are drawn, and how well, goes by how near each part
 * of the city is to `position`, as CityChunks reckons it (Cells.js).
 *
 * HOW MANY, AND WHERE. People are kept only where they can be seen: the squares of ground within
 * `lod.far` of `position`. A square that comes into range is given its share at once (it's far off:
 * nobody sees them arrive), a square that goes out of range gives its people up, and between the two
 * the people walk wherever they walk. Every so often the far squares are topped up, so the middle
 * doesn't empty as people wander off. Nobody ever appears close to, and nobody is ever taken away
 * close to either: going out of range is the only way anyone leaves (someone who can't get on stands
 * and tries again: Crowd.js).
 */
export class Pedestrians {
  constructor(parent, { paths, inside = null, colliders = null, groundAt = null, road = null, lanes = null, signalAt = null, people = null, density = 1 / 60, max = 64, lod = {}, seed = 7, linger = 1, shadows = true, enabled = true } = {}) {
    this.graph = new WalkGraph(paths, { inside });
    if (groundAt) this.graph.level(groundAt);
    this.obstacles = colliders ? new Obstacles(colliders) : null;
    this.lanes = lanes || signalAt ? new Lanes(lanes ?? [], { signalAt }) : null;
    this.gates = this.lanes?.mark(this.graph) ?? 0;
    this.graph.kerbs(road);
    this.crowd = new Crowd({ graph: this.graph, obstacles: this.obstacles, lanes: this.lanes, groundAt, max, seed, linger });
    this.cells = new Cells(this.graph, {
      ...lod,
      // A square's paths are measured for what stands on them as it first comes near.
      prepare: (cell) => {
        for (const edge of cell.edges) this.graph.clear(edge, this.obstacles);
      },
    });
    this.figures = new Figures(parent, { max, shadows });
    this.density = density;
    this.max = max;
    this.enabled = enabled;
    this.figures.visible = enabled;
    this._others = people;
    this._random = seeded(seed ^ 0x5bd1e995);
    this._topUp = 0;
    this._time = 0;
    this._tierAt = (x, z) => this.cells.tierAt(x, z);
    this._spot = { x: 0, z: 0 };
  }

  /** The people on a carriageway that isn't held at a red light: what a city's traffic is told to stop for. */
  get inRoad() {
    return this.enabled ? this.crowd.inRoad : NOBODY;
  }

  /** Nobody at all (and nothing drawn, or worked out), or everyone back. */
  setEnabled(on) {
    this.enabled = !!on;
    this.figures.visible = this.enabled;
    if (!this.enabled) this.crowd.clear();
  }

  /** Has everything round a place ready before it's looked at from there: its paths measured, its people out. */
  async preload(position) {
    await this.cells.preload(position);
    if (this.enabled) this._populate(position, 0, true);
  }

  /**
   * A frame.
   *
   * @param position where the city's being looked at from: { x, z } (the camera)
   * @param time the city's clock for its traffic lights (s), if it has one
   * @param hidden nothing drawn and nobody moved this frame (a still picture being taken)
   * @param view, shadow frustums, passed on to CityChunks with `position` as they are
   */
  update(dt, { position, time, hidden = false, view, shadow } = {}) {
    if (!this.enabled) return;
    this.figures.visible = !hidden;
    if (hidden || !position) return;
    this._time += dt;
    this.cells.update(position, view, shadow);
    this._populate(position, dt, false);
    this.crowd.update(dt, { time, people: this._others?.(), tierAt: this._tierAt });
    this.figures.draw(this.crowd.agents, this._time);
  }

  /** Who's where by square, who's gone out of range, and who's wanted. */
  _populate(position, dt, now) {
    const { crowd, cells } = this;
    if (now) cells.update(position);
    for (const c of cells.list) c.count = 0;
    for (const a of crowd.agents) {
      if (!a.active) continue;
      const c = cells.at(a.x, a.z);
      if (!c || c.tier === 3 || (a.visitor && a.toEnd < .45 && !a.crossing)) crowd.remove(a);
      else c.count++;
    }
    // Each square in range wants its share, and all of them together no more than there can be.
    let total = 0;
    for (const c of cells.list) if (c.tier < 3) total += c.length * this.density;
    const share = total > this.max ? this.max / total : 1;
    this._wanted = Math.min(this.max, Math.round(total));
    for (const c of cells.list) {
      if (c.tier === 3) {
        c.want = 0;
        continue;
      }
      // (A whole number of people, the odd part settled the same way each time for each square.)
      c.want = Math.floor(c.length * this.density * share + chance(c.bounds.minX * 31 + c.bounds.minZ));
      // Just come into range: its share at once, while it's too far to see them arrive.
      if (c.was === 3 || now) for (let n = c.want - c.count; n > 0; n--) this._appear(c, position, c.tier < 2);
    }
    // And the far squares topped up now and then, as people wander off toward the middle.
    this._topUp -= dt;
    if (this._topUp <= 0 && !now) {
      this._topUp = 0.5;
      let added = 0;
      for (const c of cells.list) {
        if (added >= 2 || crowd.count >= this._wanted) break;
        if (c.tier === 2 && c.count < c.want && this._appear(c, position, false)) added++;
      }
    }
  }

  /** Someone new in a square, somewhere on its sidewalks that's clear. `close`: the square is near enough to mind who's looking. */
  _appear(cell, position, close) {
    const { crowd } = this;
    const r = this._random;
    const spots = cell.spots.length / 2;
    if (!spots) return null;
    for (let tries = 0; tries < 5; tries++) {
      const k = Math.floor(r() * spots) * 2;
      const edge = cell.spots[k];
      const s = cell.spots[k + 1];
      const at = this.graph.point(edge, s, 0, this._spot);
      // Not on top of anyone, and not right beside whoever's looking.
      if (close && Math.hypot(at.x - position.x, at.z - position.z) < 9) continue;
      let free = true;
      for (const o of crowd.agents) if (o.active && (o.x - at.x) ** 2 + (o.z - at.z) ** 2 < 6.25) free = false;
      for (const o of this._others?.() ?? []) if (o && (o.x - at.x) ** 2 + (o.z - at.z) ** 2 < 36) free = false;
      if (!free) continue;
      const a = crowd.spawn(edge, s, r() < 0.5 ? 1 : -1);
      if (a) {
        cell.count++;
        a.tier = cell.tier;
      }
      return a;
    }
    return null;
  }

  // Admit a visitor on an existing measured sidewalk. Like the ordinary
  // crowd, only materialize visitors in loaded cells, never over a player.
  enterAt([x,z], [dx,dz], limit) {
    if (!this.enabled || this.cells.tierAt(x,z) === 3) return false;
    const { graph, crowd } = this;
    const entry = graph.nearest(x, z, 2);
    if (entry?.edge.kind !== 'sidewalk') return false;
    const { edge, s } = entry;
    if (crowd.agents.filter(a => a.active && a.visitor).length >= limit) return false;
    if (crowd.agents.some(a => a.active && Math.hypot(a.x-x, a.z-z) < 1.35) ||
        this._others?.().some(p => p && Math.hypot(p.x-x, p.z-z) < 2)) return false;
    if (crowd.count >= this.max) {
      const far = crowd.agents.find(a => a.active && !a.visitor && a.tier === 2 && !a.crossing);
      if (!far) return false;
      crowd.remove(far);
    }
    const agent = crowd.spawn(edge, s, edge.ex * dx + edge.ez * dz > 0 ? 1 : -1);
    if (agent) agent.visitor = true;
    return !!agent;
  }

  /** What there is, for the checks and anyone looking from the console. */
  get stats() {
    const tiers = [0, 0, 0, 0];
    let waiting = 0;
    let crossing = 0;
    let givingWay = 0;
    let resting = 0;
    let lingering = 0;
    for (const a of this.crowd.agents) {
      if (!a.active) continue;
      tiers[a.tier]++;
      if (a.waiting) waiting++;
      if (a.crossing) crossing++;
      if (a.yielding) givingWay++;
      if (a.rest > 0) resting++;
      if (a.stand > 0) lingering++;
    }
    const cells = [0, 0, 0, 0];
    for (const c of this.cells.list) cells[c.tier]++;
    return {
      nodes: this.graph.nodes.length, edges: this.graph.edges.length, metres: Math.round(this.graph.length), pieces: this.graph.pieces,
      gates: this.gates, obstacles: this.obstacles?.count ?? 0,
      shut: this.graph.edges.reduce((n, e) => n + (e.open ? 0 : 1), 0), measured: this.graph.edges.reduce((n, e) => n + (e.lo ? 1 : 0), 0),
      cells, people: this.crowd.count, wanted: this._wanted ?? 0, max: this.max, tiers, waiting, crossing, givingWay, resting, lingering, inRoad: this.crowd.inRoad.length,
      // (Since it began: how often someone waited for another at a narrow place, went by one shoulder first, went back, stood stuck, stopped for a look about.)
      events: { ...this.crowd.events },
      drawn: [this.figures.blocks.count, this.figures.balls.count, this.figures.farBlocks.count, this.figures.farBalls.count],
    };
  }

  dispose() {
    this.crowd.clear();
    this.figures.dispose();
  }
}

const NOBODY = [];
