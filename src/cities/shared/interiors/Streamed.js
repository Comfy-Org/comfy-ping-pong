import { Group } from 'three';
import { StagedCityChunks } from '../CityChunks.js';
import { away, HYSTERESIS } from './define.js';

/**
 * One interior's geometry: there when you're near its doors, gone when you're not.
 *
 * The fetching and the first build are CityChunks' (../CityChunks.js): give it a box, a distance
 * and two functions and it asks for the code once you're within the distance, builds it when the
 * code's arrived, and puts the group under `parent`. That's used as it stands, through its public
 * calls only (new, update, preload, get).
 *
 * CityChunks measures from one box. An interior is measured from the nearest of its doors
 * (define.js: away), which for a concourse with doors all round its building is not the same
 * thing at all. So the one chunk's box is a point, and what CityChunks is told each frame is how
 * far from that point you are: the distance to the nearest door, worked out here.
 *
 * What CityChunks doesn't do is let go: what it has built stays for good, which is right for a
 * landmark you'll walk back past and wrong for a room nobody's in. So each interior has a
 * CityChunks of its own with the one chunk in it, and letting go is taking the group out, freeing
 * what it holds on the graphics card, and starting again with a fresh CityChunks that has fetched
 * nothing. (The code itself is kept by the browser: coming back builds it again without the network.)
 */
/** The chunk's box, and where CityChunks is told you are: on a line, as far from the box as you are from a door. */
const HERE = Object.freeze({ minX: 0, maxX: 0, minZ: 0, maxZ: 0 });
const _from = { x: 0, z: 0 };

export class Streamed {
  /**
   * @param parent  the group the interior's own group goes under (the street's)
   * @param def     a defined interior (define.js)
   * @param context what its build is handed along with the module: { game, explore, street, def }
   * @param onChange called with (def, result | null) when it's been built, and when it's been let go
   */
  constructor(parent, def, context = {}, onChange = null) {
    this.parent = parent;
    this.def = def;
    this.context = context;
    this.onChange = onChange;
    /** How many times it's been built and let go (for the checks, and anyone looking from the console). */
    this.loads = 0;
    this.unloads = 0;
    this._away = 0;
    this._gone = false;
    this._arm();
  }

  _arm() {
    const { def } = this;
    const chunks = new StagedCityChunks(this.parent, [{
      id: def.id,
      bounds: HERE,
      loadWithin: def.loadWithin,
      hysteresis: HYSTERESIS,
      load: def.load,
      build: (module) => {
        // Asked for by a CityChunks that's since been dropped (see dispose): nothing's built for it.
        if (this._gone || this.chunks !== chunks) {
          const nothing = new Group();
          queueMicrotask(() => nothing.removeFromParent());
          return { group: nothing };
        }
        const result = def.build(module, { ...this.context, def });
        if (!result?.group) throw new Error(`Interior ${def.id}: build() gave no group`);
        result.group.name ||= def.name;
        return result;
      },
    }]);
    this.chunks = chunks;
    this._told = null;
    this._away = 0;
  }

  /** What build() gave back, once it has: { group, rects, colliders, … }. Null until then, and after it's let go. */
  get result() {
    return this._gone ? null : (this.chunks.get(this.def.id) ?? null);
  }

  get loaded() {
    return !!this.result;
  }

  /** How far `position` is from the nearest of its doors (m). */
  distance(position) {
    return away(this.def, position);
  }

  /**
   * Each frame, with where you are. `held`: you're in it, or on your way in, and it stays whatever the distance.
   */
  update(position, dt = 0, held = false) {
    if (this._gone) return;
    _from.x = this.distance(position);
    this.chunks.update(_from);
    this._tell();
    if (!this.loaded) return;
    if (held || this.distance(position) <= this.def.unloadBeyond) {
      this._away = 0;
      return;
    }
    this._away += dt;
    if (this._away >= this.def.linger) this.unload();
  }

  /** Fetch and build it now, wherever you are (you've pressed F at the door before it was there). Resolves with the result. */
  async preload() {
    if (this._gone) return null;
    await this.chunks.preload();
    this._tell();
    return this.result;
  }

  _tell() {
    const result = this.result;
    if (!result || this._told === result) return;
    this._told = result;
    this.loads++;
    this.onChange?.(this.def, result);
  }

  /** Take it out of the scene and free what it holds. It's fetched again the next time you're near. */
  unload() {
    const result = this.result;
    if (!result) return false;
    release(result);
    this.unloads++;
    this._arm();
    this.onChange?.(this.def, null);
    return true;
  }

  /** The street's going for good: let go, and build nothing more. */
  dispose() {
    this.unload();
    this._gone = true;
    this.onChange = null;
  }
}

/**
 * Frees an interior's geometry. Its materials are left alone: nearly all of them are shared
 * (world/Materials.js: what's shared is never disposed of), and one it made for itself is its own
 * to free, in the `dispose()` it can hand back from build().
 */
export function release(result) {
  for (const object of [result.group, result.mid, result.far]) {
    if (!object) continue;
    object.removeFromParent();
    object.traverse((o) => {
      o.geometry?.dispose();
      if (o.isInstancedMesh || o.isBatchedMesh) o.dispose();
    });
  }
  result.dispose?.();
}
