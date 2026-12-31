import { Group } from 'three';
import { StagedCityChunks } from '../CityChunks.js';

/**
 * How near each part of the city is, by squares of ground: CityChunks decides, and the crowd reads
 * its answer.
 *
 * The paths are sorted into squares (`size` metres a side), and every square with a path in it is a
 * chunk of a CityChunks of the crowd's own: bounds, the distances it's loaded and shown within, and
 * the two at which it steps down in detail. So a square of people is brought in, stepped down and
 * put away by the same rules as a block of buildings, with the same hysteresis, and from the same
 * call each frame (update → chunks.update). Only CityChunks' public face is used: its constructor,
 * update, preload and what a chunk's build returns.
 *
 * What a chunk "loads" here is its square's paths being measured for what stands on them (`prepare`),
 * the first time the square comes near. What it "builds" is three empty markers, near, mid and far:
 * CityChunks shows the one for the distance the square is at, and which one is showing is the
 * square's tier:
 *
 *   0  near    every figure in full, walked with care
 *   1  mid     simpler figures
 *   2  far     the simplest; walked as near, but looking for others only while anyone's within metres
 *   3  none    out of range: nobody is kept there at all
 *
 * The markers hang from a group that's in no scene, so they cost a frame nothing.
 */
export class Cells {
  /**
   * @param graph the paths (WalkGraph.js)
   * @param size a square's side (m)
   * @param near, mid, far how far off a square steps down to mid, to far, and goes out of range (m,
   *   to the nearest point of the square)
   * @param load how far off a square's paths are measured, ahead of its being needed
   * @param spacing how far apart along a path the places someone can appear are (m)
   * @param prepare (cell) → measures the square's paths, the first time it comes near
   */
  constructor(graph, { size = 48, near = 34, mid = 90, far = 210, load = far + 40, hysteresis = 6, spacing = 4, prepare = null } = {}) {
    this.size = size;
    this.list = [];
    this._at = new Map();
    const cell = (x, z) => {
      const i = Math.floor(x / size);
      const j = Math.floor(z / size);
      const key = i * 65536 + j;
      let c = this._at.get(key);
      if (!c) {
        c = {
          id: `people:${i}:${j}`,
          bounds: { minX: i * size, maxX: (i + 1) * size, minZ: j * size, maxZ: (j + 1) * size },
          /** The paths that pass through it. */
          edges: new Set(),
          /** Where someone can appear in it: an edge and how far along, in pairs. */
          spots: [],
          /** Metres of path people appear on. */
          length: 0,
          lod: null,
          tier: 3,
          was: 3,
          count: 0,
          want: 0,
        };
        this._at.set(key, c);
        this.list.push(c);
      }
      return c;
    };
    for (const e of graph.edges) {
      // (Every square it passes through, however little of it: someone walking it is always in one.)
      const n = Math.max(1, Math.ceil(e.len / 2));
      for (let k = 0; k <= n; k++) cell(e.ax + (e.ex * e.len * k) / n, e.az + (e.ez * e.len * k) / n).edges.add(e);
      // People appear on sidewalks and paths, clear of the kerb and of anywhere traffic runs.
      if ((e.kind !== 'sidewalk' && e.kind !== 'path') || e.gates.length || e.signal || e.len < 3) continue;
      for (let s = Math.min(spacing / 2, e.len / 2); s < e.len - 1; s += spacing) {
        const c = cell(e.ax + e.ex * s, e.az + e.ez * s);
        c.spots.push(e, s);
        c.length += spacing;
      }
    }
    this._holder = new Group(); // (in no scene)
    this.chunks = new StagedCityChunks(this._holder, this.list.map((c) => ({
      id: c.id,
      bounds: c.bounds,
      loadWithin: load,
      visibleWithin: far,
      midAt: near,
      farAt: mid,
      hysteresis,
      load: () => prepare?.(c),
      build: () => (c.lod = { group: new Group(), mid: new Group(), far: new Group(), cell: c }),
    })));
  }

  /**
   * The square a point is in, or undefined where there are no paths. (Someone walking the edge of
   * a path that runs along a square's side can be a step into the next square, which may have no
   * path of its own: they're in the square beside them.)
   */
  at(x, z) {
    const { size } = this;
    const here = this._at.get(Math.floor(x / size) * 65536 + Math.floor(z / size));
    if (here) return here;
    for (const [dx, dz] of BESIDE) {
      const c = this._at.get(Math.floor((x + dx) / size) * 65536 + Math.floor((z + dz) / size));
      if (c) return c;
    }
    return undefined;
  }

  /** How near a point's square is: 0 near, 1 mid, 2 far, 3 out of range. */
  tierAt(x, z) {
    return this.at(x, z)?.tier ?? 3;
  }

  /**
   * Where the city is being looked at from, each frame. `view` and `shadow` are passed on to
   * CityChunks as they are (it doesn't use them for squares with no height, which these are).
   */
  update(position, view, shadow) {
    this.chunks.update(position, view, shadow);
    for (const c of this.list) {
      const l = c.lod;
      c.was = c.tier;
      c.tier = !l ? 3 : l.group.visible ? 0 : l.mid.visible ? 1 : l.far.visible ? 2 : 3;
    }
  }

  /** Measures everything within loading distance of a place now, instead of as it comes near: before a camera cut, say. */
  preload(position) {
    return this.chunks.preload(position);
  }
}

/** A few steps each way, to look for the square beside a point (at). */
const BESIDE = [[3, 0], [-3, 0], [0, 3], [0, -3], [3, 3], [-3, 3], [3, -3], [-3, -3]];
