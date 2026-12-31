import * as THREE from 'three';
import { breathe } from '../../render/Backstage.js'; // (the build stops for breath between its steps)
import { quality } from '../../render/Quality.js';
import { WALK } from './frame.js';
import { platformRise } from './MonticelloLayout.js';
import { STREET } from './landmarks/PodiumLevels.js';
import { waterfrontFloor, waterfrontZone } from './WaterfrontFloor.js';

/**
 * Norfolk at street level: Scope Plaza and downtown round it.
 *
 * It's the game's street, as world/Lobby.js is San Francisco's: the same few things are asked of
 * it (`ready`, `enter`, `leave`, `update`, the lists a walker keeps to, the ground's height and its
 * names), so everything that walks a street walks this one: Explore and its camera, your
 * character, the edge pegs, the stream's walker and its map. It's still called 'lobby' where the
 * game says which world you're in; here that only means the ground.
 *
 * The scene starts with the map (plan.js: OpenStreetMap's data, kept in the repo):
 *
 *   the ground     pale land; lawns, car parks and the plaza's paving as their outlines; every
 *                  street as a ribbon of asphalt between two kerb lines; sidewalks; crossings
 *   the buildings  each footprint drawn up to its height as a plain block, in a few quiet tones,
 *                  with windows and cornices around the plaza
 *   the landmarks  Norfolk Scope's arena and Chrysler Hall, the pool and its gardens, made by hand (landmarks/)
 *   the light      a summer evening's sun from a little north of west, low enough to throw every
 *                  block's shadow across the street; a clear sky, warm toward the sun
 */
/** The haze far-off things go into, and the sky's colour at the horizon (the same, so the land has no edge). */
const HAZE = '#d2dce3';
/** How far round you shadows are drawn (m), on foot. (A picture from further off asks for more: photo.) */
const SHADOWS = 120;
// Capture the option before the game tidies the address, so ?npcs=0 skips the download.
const WITH_PEDESTRIANS = new URLSearchParams(globalThis.location?.search ?? '').get('npcs') !== '0';

export class Ground {
  constructor(game, explore) {
    this.game = game;
    this.explore = explore;
    this.group = new THREE.Group();
    this.group.name = 'norfolk';
    this.group.visible = false;
    /** What a walker's pushed out of: every building's footprint, a row at a time (plan.js: strips). */
    this.colliders = [];
    this.spots = [];
    /** The original downtown floor and its extension to the public quays. */
    this.rects = waterfrontFloor();
    this.camRects = [{ minX: WALK.minX - 30, maxX: WALK.maxX + 30, minZ: WALK.minZ - 30, maxZ: WALK.maxZ + 30, top: 160 }];
    /** The walls near you, for the camera: a few dozen of `colliders`, chosen again as you move (_nearby). */
    this.camBlocks = [];
    this.active = false;
    this._built = null;
    this._focus = null;
    game.scene.add(this.group);
  }

  /** Builds it the first time; resolves when it's ready. */
  ready() {
    return (this._built ??= this._build().catch((e) => {
      console.error('norfolk', e);
      this._built = null;
    }));
  }

  zoneAt(x, z) {
    return waterfrontZone(x, z) ?? this.laid.zone(x, z);
  }

  /** Steps from the street to the plaza, the pool terrace, hall, academy and Andrews. */
  groundAt(x, z) {
    const platform = platformRise(x, z);
    if (platform) return STREET + platform;
    const step = this.customHouse?.groundAt(x, z);
    if (step != null) return step;
    return this.andrews?.groundAt(x, z) || this.academy?.groundAt(x, z) || this.hall?.groundAt(x, z) ||
      this.gardens?.groundAt(x, z) || this.podium?.groundAt(x, z) || 0;
  }

  surfaceAt() {
    return 'concrete';
  }

  /** Is this roadway? (The stream's walker keeps to the sidewalk where it can, and its map draws the streets from this.) */
  roadAt(x, z) {
    return this.laid.road(x, z);
  }

  // ------------------------------------------------------------------ build

  async _build() {
    const [build, people] = await Promise.all([
      import('./StreetBuild.js').then(module => module.prepareStreet(this)),
      WITH_PEDESTRIANS ? import('./Pedestrians.js') : null,
      breathe(),
    ]);
    this._makePedestrians = people?.norfolkPedestrians;
    await build(HAZE, SHADOWS);
  }

  // ------------------------------------------------------------------ in and out

  /** Whatever's showing goes out and Norfolk comes in. (As world/Lobby.js: enter, without a building to have come down from.) */
  enter() {
    this._leave = this._enter(this, HAZE);
  }

  leave() {
    this._leave();
    this._leave = null;
  }

  // ------------------------------------------------------------------ per frame

  update(dt) {
    if (!this.active) return;
    const g = this.game;
    const w = g.players[g.localSide].walk;
    this._skyMesh.position.copy(g.camera.position);
    if (this.traffic.enabled) {
      this.trafficTime += Math.min(dt, .25);
      this.trafficSignals = this.junctionPhase(this.trafficTime);
      this.showSignals(this.trafficSignals);
      // Explore takes over this tick in builds with the shared traffic controls.
      if (!this.explore._updateTraffic) {
        this.traffic.update(dt, { signals: this.trafficSignals, pedestrians: g.players.map((p) => p.walk?.pos) });
      }
    }
    this.pedestrians?.frame(dt);
    if (!this._photo) {
      this._time = (this._time ?? 0) + dt;
      this.parkSpray?.(this._time, g.camera.position);
      if (this.gardens && g.camera.position.distanceToSquared(this.gardens.surface.position) < 250 ** 2) this.gardens.update(this._time);
    }
    if (w) this._nearby(w.pos.x, w.pos.z);
    // Shadows where you are; or where a picture's being taken of.
    const f = this._focus;
    if (f) this._aim(f.x, f.z, f.span);
    else if (w) this._aim(w.pos.x, w.pos.z, SHADOWS);
    if (this._city) {
      this._cityK += (0.8 - this._cityK) * Math.min(1, dt * 2);
      this._city.set(this._cityK);
    }
    if (w) this.map?.update(w.pos.x, w.pos.z, w.yaw);
  }

  // ------------------------------------------------------------------ pictures

  /**
   * Holds the camera at one of the city's fixed views (cities/norfolk/index.js: `shots`, by name;
   * or a shot of your own: { from, to, fov, span, stand }), with nothing over the picture, until
   * it's called again with nothing. Resolves once the view's been drawn a few times: it's then the
   * same picture every time it's asked for, which is what scripts/norfolk-timelapse.mjs is for.
   */
  async photo(shot = null) {
    if (!this.active && !this._photo) return false;
    const { streetPhoto } = await import('./StreetPhoto.js');
    return streetPhoto(this, shot, SHADOWS, quality.profile);
  }
}
