import * as THREE from 'three';
import { breathe } from '../../render/Backstage.js'; // (the build stops for breath between its steps)
import { quality } from '../../render/Quality.js';
import { junctionPhase, norfolkRoutes } from './Traffic.js';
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
/** The camera never needs to know of a wall further from you than this (m). */
const NEAR = 18;
const CELL = 24;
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
    const { layout } = build;
    this._layout = layout;
    this._makeMap = build.makeMap;
    this.chunks = build.chunks;
    this._finishes = build.finishes;
    this._makePedestrians = people?.norfolkPedestrians;
    const { hemi, sun, sunDir, sky } = build.createDaylight(HAZE);
    this.hemi = hemi;
    this.sun = sun;
    this._sunDir = sunDir;
    this.group.add(hemi, sun, sun.target);
    this._aim(0, 0, SHADOWS);
    this._skyMesh = sky;
    this.group.add(sky);
    await breathe();
    // Paint the Green above the mapped parks and below the parking lots.
    await this.chunks.preloadIds(['map-ground', 'green-turf', 'parking-areas']);
    await breathe();
    await this.chunks.preloadId('waterfront-ground');
    const parkingBays = await build.installRoads();
    // Build the park in paint order before finishing the shared massing.
    await this.chunks.preloadIds([
      'town-point-furniture', 'town-point-stage', 'north-gate-fountain', 'waterside-landing-fountain',
    ]);
    const north = this.chunks.get('north-gate-fountain').update;
    const landing = this.chunks.get('waterside-landing-fountain').update;
    this.parkSpray = (time, camera) => {
      north(time, camera);
      landing(time, camera);
    };
    await breathe();
    const massed = await build.installBuildings(parkingBays);
    await breathe();
    await build.installPlaza();
    await breathe();
    await this.chunks.preloadIds(['lamps-downtown', 'railings-granby', 'railings-quay']);
    await this.chunks.preloadIds(['trees-downtown', 'trees-brambleton', 'trees-saint-pauls', 'contact-shade']);
    await breathe();
    build.collectWalls();
    this._indexWalls();
    await breathe();
    /** The ground by the metre: what's roadway, and what each place is called (plan.js: lay). */
    this.laid = build.lay();
    await breathe();
    this.group.updateMatrixWorld(true);
    /** What it's made of, for the checks and anyone looking from the console. */
    this.stats = { ...layout.counts(), massed, colliders: this.colliders.length, landmarks: ['Scope Arena', 'Chrysler Hall'].filter((name) => this.group.getObjectByName(name)) };
  }

  /**
   * The sun's shadows are drawn for a square of ground round (x, z), `span` to each side. It moves
   * with you, a whole dot of the shadow's picture at a time, so the edges of shadows don't crawl.
   */
  _aim(x, z, span) {
    const sun = this.sun;
    const dot = (span * 2) / sun.shadow.mapSize.x;
    const at = this._aimed;
    if (at && at.span === span && Math.abs(at.x - x) < 6 && Math.abs(at.z - z) < 6) return;
    const fx = Math.round(x / dot) * dot;
    const fz = Math.round(z / dot) * dot;
    this._aimed = { x: fx, z: fz, span };
    sun.target.position.set(fx, 0, fz);
    sun.position.copy(sun.target.position).addScaledVector(this._sunDir, 900);
    Object.assign(sun.shadow.camera, { left: -span, right: span, top: span, bottom: -span, near: 100, far: 1900 });
    sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.normalBias = dot * 1.7;
    sun.target.updateMatrixWorld();
    sun.updateMatrixWorld();
    sun.shadow.updateMatrices(sun); // make the new shadow frustum available before the next draw
  }

  treeSites() {
    return [...this._layout.plan.trees, ...this._streetTrees, ...(this.arena?.trees ?? []), ...(this.gardens?.trees ?? [])];
  }

  // Index the finished collider list for the camera's nearby wall queries.
  _indexWalls() {
    this._cells = new Map();
    for (const c of this.colliders)
      for (let i = Math.floor(c.minX / CELL); i <= Math.floor(c.maxX / CELL); i++)
        for (let j = Math.floor(c.minZ / CELL); j <= Math.floor(c.maxZ / CELL); j++) {
          const key = `${i},${j}`;
          let cell = this._cells.get(key);
          if (!cell) this._cells.set(key, (cell = []));
          cell.push(c);
        }
  }

  /**
   * The camera's kept out of walls by asking every one of `camBlocks` about every step of its line
   * of sight (world/Explore.js: _clearTo), which is a few dozen boxes in San Francisco and would be
   * thousands here. It only ever looks a few metres from you, so it's given the walls near you.
   */
  _nearby(x, z) {
    const at = this._nearAt;
    if (at && Math.abs(at.x - x) < 4 && Math.abs(at.z - z) < 4) return;
    this._nearAt = { x, z };
    const reach = NEAR + 4;
    const seen = new Set();
    for (let i = Math.floor((x - reach) / CELL); i <= Math.floor((x + reach) / CELL); i++)
      for (let j = Math.floor((z - reach) / CELL); j <= Math.floor((z + reach) / CELL); j++) for (const c of this._cells.get(`${i},${j}`) ?? []) if (c.name === 'wall') seen.add(c);
    this.camBlocks.length = 0;
    for (const c of seen) if (c.maxX > x - reach && c.minX < x + reach && c.maxZ > z - reach && c.minZ < z + reach) this.camBlocks.push(c);
  }

  // Capture the surroundings once at each centre. A view from the pool
  // includes the arena itself, which would appear in its own north glass.
  _reflections() {
    if (!this.gardens || this._probe) return;
    const capture = (position, omit) => {
      const probe = new THREE.WebGLCubeRenderTarget(256, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
      const camera = new THREE.CubeCamera(0.1, 3000, probe);
      camera.position.copy(position);
      const visible = omit.visible;
      omit.visible = false;
      try {
        camera.update(this.game.renderer, this.group);
      } finally {
        omit.visible = visible;
      }
      return probe;
    };
    if (this.arena) {
      const { x, z } = this.arena.centre;
      this._arenaProbe = capture(new THREE.Vector3(x, 5, z), this.arena.group);
      this.arena.reflect(this._arenaProbe.texture);
    }
    // Capture once at street height between the two rows of shop windows.
    this._streetProbe = capture(new THREE.Vector3(-168.6, STREET + 1.65, 188), this._shopGlass);
    this._shopGlass.material = this._finishes.shopGlass(this._streetProbe.texture);
    this._probe = capture(this.gardens.surface.position, this.gardens.group);
    this.gardens.surface.material = this._finishes.pool(this._probe.texture);
    // The pool sees the whole hall, including the very glass that
    // would reflect it. Capture the street and dome from the gallery
    // instead, with the near colonnade handled by the glazing shader.
    if (this.hall) {
      this._hallProbe = capture(this.hall.galleryView, this.hall.group);
      this.hall.reflect(this._hallProbe.texture);
    }
    if (this._towerGlass) this._towerGlass.material = this._finishes.towerGlass(this._probe.texture);
  }

  // ------------------------------------------------------------------ in and out

  /** Whatever's showing goes out and Norfolk comes in. (As world/Lobby.js: enter, without a building to have come down from.) */
  enter() {
    const g = this.game;
    const ex = this.explore;
    const me = g.players[g.localSide];
    const keep = new Set([this.group, me.root, me.paddle.group, me.arm]);
    this._hidden = g.scene.children.filter((c) => c.visible && !keep.has(c));
    for (const c of this._hidden) c.visible = false;
    this.group.visible = true;
    this._reflections();
    this._stopWatching = this.chunks.watch(g.scene, g.camera, this.sun);
    // Keep moving cars out of the static reflection probes. Reuse the fleet on re-entry.
    if (!this.traffic) {
      const finishes = this._finishes.trafficFinishes(this._streetProbe.texture);
      this.traffic = this._makeTraffic(this.group, norfolkRoutes, {
        enabled: ex.trafficEnabled ?? (new URLSearchParams(location.search).get('traffic') !== '0'),
        finishes,
      });
    }
    this.pedestrians ??= this._makePedestrians?.(this) ?? null;
    this._far = g.camera.far;
    g.camera.far = Math.max(this._far, 5200);
    g.camera.updateProjectionMatrix();
    this._fog = g.scene.fog;
    this._bg = g.scene.background;
    g.scene.fog = new THREE.Fog(HAZE, 230, 1650);
    g.scene.background = new THREE.Color(HAZE);
    this._was = { colliders: ex.colliders, rects: ex.rects, camRects: ex.camRects, camBlocks: ex.camBlocks, spots: ex.spots, seats: ex.seats };
    Object.assign(ex, { colliders: this.colliders, rects: this.rects, camRects: this.camRects, camBlocks: this.camBlocks, spots: [...this.spots], seats: null });
    ex.world = 'lobby';
    ex.zoneAt = (x, z) => this.zoneAt(x, z);
    ex.surfaceAt = (x, z) => this.surfaceAt(x, z);
    this._groundFns = new Map();
    for (const p of g.players) {
      const sample = (x, z) => this.groundAt(x, z);
      this._groundFns.set(p, sample);
      p.groundAt = sample;
    }
    ex.zone = ''; // (so the place you begin in is said, as you arrive)
    this.active = true;
    this._city = g.sfx.city?.();
    this._cityK = 0;
    // The map in the corner, when it's you that's walking. (The stream has its own, in its overlay: stream/Stream.js.)
    if (!g.stream && !this.map) this.map = this._makeMap(this);
    this.map?.show(true);
  }

  leave() {
    const g = this.game;
    const ex = this.explore;
    for (const c of this._hidden ?? []) c.visible = true;
    this._hidden = null;
    this._stopWatching();
    this.group.visible = false;
    g.camera.far = this._far;
    g.camera.updateProjectionMatrix();
    g.scene.fog = this._fog;
    g.scene.background = this._bg;
    if (this._was) Object.assign(ex, this._was);
    ex.world = 'office';
    ex.zoneAt = null;
    ex.surfaceAt = null;
    for (const [p, sample] of this._groundFns ?? []) if (p.groundAt === sample) p.groundAt = () => 0;
    this.active = false;
    this._city?.stop();
    this._city = null;
    this.map?.show(false);
  }

  // ------------------------------------------------------------------ per frame

  update(dt) {
    if (!this.active) return;
    const g = this.game;
    const w = g.players[g.localSide].walk;
    this._skyMesh.position.copy(g.camera.position);
    if (this.traffic.enabled) {
      this.trafficTime += Math.min(dt, .25);
      this.trafficSignals = junctionPhase(this.trafficTime);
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
    const g = this.game;
    const ex = this.explore;
    const cam = g.camera;
    if (typeof shot === 'string') shot = g.city?.shots?.[shot] ?? null;
    const was = this._photo;
    if (!shot) {
      if (!was) return false;
      this._photo = this._focus = null;
      this.traffic.setEnabled(was.traffic);
      this.showSignals(this.trafficSignals);
      if (ex.cinematic === was.hold) ex.cinematic = null;
      Object.assign(cam, { fov: was.fov, near: was.near });
      cam.updateProjectionMatrix();
      g.edgeHints.on = was.hints;
      g.resolution.configure(quality.profile);
      document.body.classList.remove('photo');
      return true;
    }
    const w = g.players[g.localSide].walk;
    if (!this.active || !w) return false;
    const { from, to, fov = 50, span = SHADOWS, stand = null } = shot;
    if (stand) {
      Object.assign(w.pos, { x: stand.x, z: stand.z });
      Object.assign(w, { yaw: stand.yaw, speed: 0, _body: undefined });
      ex._vel?.set(0, 0, 0);
    }
    const look = new THREE.Vector3(...to);
    const hold = {
      photo: true,
      update: () => {
        cam.position.set(...from);
        cam.lookAt(look);
      },
    };
    this.parkSpray?.(0);
    this.gardens?.update(0); // Hold the water at the same instant in every fixed view.
    this._photo = {
      hold, fov: was?.fov ?? cam.fov, near: was?.near ?? cam.near, hints: was?.hints ?? g.edgeHints.on,
      traffic: was?.traffic ?? this.traffic.enabled,
    };
    this.traffic.setEnabled(false);
    this.showSignals(junctionPhase(0));
    ex.cinematic = hold;
    // (A long lens from far off: nothing's nearer than a few metres, and the depth is better spent further out.)
    Object.assign(cam, { fov, near: Math.max(0.05, Math.min(4, look.distanceTo(new THREE.Vector3(...from)) / 120)) });
    cam.updateProjectionMatrix();
    this._focus = { x: to[0], z: to[2], span };
    g.edgeHints.on = false;
    // Every dot of the picture, however long a frame takes (render/DynamicResolution.js draws fewer when frames are slow).
    g.resolution.configure({ pixelRatio: Math.max(1, Math.min(2, window.devicePixelRatio || 1)), floor: 1 });
    document.body.classList.add('photo');
    await new Promise((done) => {
      let n = 8;
      const tick = () => (--n > 0 ? requestAnimationFrame(tick) : done());
      requestAnimationFrame(tick);
    });
    return true;
  }
}
