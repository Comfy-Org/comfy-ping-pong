import * as THREE from 'three';
import { zoneAt } from '../world/Floor.js';

/**
 * Keeps the office's lighting affordable. Every lit pixel pays for every visible light, even ones
 * in rooms you can't see, and the floor has over 40. Only a fixed number are on at a time:
 *
 *  - A light whose pool of light is off screen is skipped, which doesn't change the picture.
 *  - Of the rest, the brightest near the camera win. The others fade, so nothing pops.
 *
 * The number of visible lights never changes, only which ones they are: three.js recompiles
 * every lit material when the count changes, and that's a visible hitch.
 */
const BUDGET = { shadow: 5, spot: 10, point: 2 };
const FADE = 0.25; // seconds
const KEEP = 1.25; // a light that's on is only replaced by one this much more important

const CORE = 1.5; // metres round a light where it's at its brightest
const EDGE = 0.3; // how much a light counts when only the dim edge of its reach is on screen…
const WALLED = 0.2; // …or when it's in the lift lobby (solid walls all round) and you aren't

const _frustum = new THREE.Frustum();
const _m = new THREE.Matrix4();
const _pos = new THREE.Vector3();
const _focus = new THREE.Vector3();
const _core = new THREE.Box3();

const inLiftLobby = (p) => zoneAt(p.x, p.z)?.id === 'elevators';

export class LightBudget {
  /**
   * @param fixed  ceiling spots and lamps that never move or change brightness
   * @param moving lights whose position and brightness something else controls (never faded here)
   */
  constructor(fixed, moving = []) {
    this.entries = [];
    const add = (light, owned) => this.entries.push({ light, owned, base: light.intensity, k: 1, on: false, inView: false, score: 0, box: new THREE.Box3() });
    for (const l of fixed) add(l, true);
    for (const l of moving) add(l, false);
    this.configure();
  }

  /**
   * How many of each kind may be on at once (a phone gets fewer: see render/Quality.js). Sorts
   * the lights into their kinds again too, since which of them cast shadows may have changed.
   */
  configure(budget = BUDGET) {
    this.budget = budget;
    this.groups = { shadow: [], spot: [], point: [] };
    for (const e of this.entries) this.groups[e.light.isPointLight ? 'point' : e.light.castShadow ? 'shadow' : 'spot'].push(e);
  }

  /** Per frame, once the camera is final and only while the office is showing. */
  update(camera, dt) {
    _frustum.setFromProjectionMatrix(_m.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    camera.getWorldDirection(_focus).multiplyScalar(3).add(camera.position);
    const inLift = inLiftLobby(camera.position);
    for (const kind in this.groups) this._assign(this.groups[kind], this.budget[kind], dt, inLift);
  }

  _assign(all, budget, dt, inLift) {
    for (const e of all) {
      reach(e.light, e.box);
      e.wasInView = e.inView;
      e.inView = _frustum.intersectsBox(e.box);
      e.score = 0;
      if (!e.inView) continue;
      _pos.setFromMatrixPosition(e.light.matrixWorld);
      e.score = (e.owned ? e.base : e.light.intensity) / (1 + _pos.distanceToSquared(_focus));
      if (!inLift && inLiftLobby(_pos)) e.score *= WALLED;
      _core.min.set(_pos.x - CORE, 0, _pos.z - CORE);
      _core.max.set(_pos.x + CORE, _pos.y, _pos.z + CORE);
      if (!_frustum.intersectsBox(_core)) e.score *= EDGE;
      if (e.on) e.score *= KEEP;
    }
    const wanted = new Set(all.filter((e) => e.score > 0).sort((a, b) => b.score - a.score).slice(0, budget));

    // Give up slots: at once if off screen, otherwise after fading out.
    let used = 0;
    for (const e of all) {
      if (!e.on) continue;
      if (!wanted.has(e)) {
        e.k = e.inView && e.owned ? Math.max(0, e.k - dt / FADE) : 0;
        if (e.k === 0) e.on = false;
      } else e.k = Math.min(1, e.k + dt / FADE);
      if (e.on) used++;
    }
    for (const e of wanted) {
      if (e.on || used >= budget) continue;
      e.on = true;
      e.k = e.wasInView ? 0 : 1; // just came on screen: nothing to fade from
      e.light.shadow && (e.light.shadow.needsUpdate = true); // its map is from when it was last on
      used++;
    }
    // Fill the spare slots with lights that are on but add nothing, to hold the count steady.
    for (const e of all) {
      const spare = !e.on && used < budget;
      if (spare) used++;
      e.light.visible = e.on || spare;
      if (e.owned) e.light.intensity = e.on ? e.base * e.k : 0;
    }
  }
}

/** The box a light can reach: a ball for a lamp, a cone down to the floor for a ceiling spot. */
function reach(light, box) {
  _pos.setFromMatrixPosition(light.matrixWorld);
  const r = light.isSpotLight ? Math.min(light.distance, Math.max(_pos.y, 0) * Math.tan(light.angle)) : light.distance;
  box.min.set(_pos.x - r, light.isSpotLight ? -0.1 : _pos.y - r, _pos.z - r);
  box.max.set(_pos.x + r, light.isSpotLight ? _pos.y : _pos.y + r, _pos.z + r);
}
