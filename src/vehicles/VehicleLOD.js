import * as THREE from 'three';

/**
 * How much of a vehicle is drawn, by how far away it is.
 *
 *   0  near    everything, a cabin under the glass and its driver included: nine draws or so, about 18,000
 *              triangles for a car, of which its four wheels are 7,500
 *   1  middle  a lighter body with its wheels and seats merged in: four draws, about 5,000
 *   2  far     one mesh of about 1,500 triangles, paint and lamps in its vertex colours
 *
 * (And the contact shadow under it, one more draw at every level.)
 *
 * The distances are for the game's 50° camera and are scaled for any other, so a vehicle changes
 * at the same size on screen whatever lens is looking at it. `scale` moves all of them at once
 * (a city on a slow machine may set it below 1); `hysteresis` keeps a vehicle that hovers at a
 * boundary from flickering between two levels.
 */
export const DETAIL = { mid: 26, far: 80, hysteresis: 0.12, scale: 1 };

const GAME_LENS = 1 / Math.tan(THREE.MathUtils.degToRad(25));

/**
 * A vehicle's root object. Its wheels and the shadow under it are its own children, and what
 * rides on them (`paint`, `lamps` and the rest) is in one group of its own, `sprung`; each mesh
 * belongs to one level or to all of them. The renderer calls `update(camera)`
 * on anything that says it `isLOD` just before it draws its children, which is all this needs: no
 * city has to remember to update its traffic's detail, and a second camera (a reflection probe, a
 * fixed view) gets the level that suits where it stands.
 */
export class VehicleDetail extends THREE.Object3D {
  constructor() {
    super();
    this.isLOD = true;
    this.autoUpdate = true;
    this.levels = [[], [], []];
    this.level = 0;
    this.held = null;
  }

  /** These objects are drawn at `level` only. They must already be this object's, at any depth. */
  only(level, ...objects) {
    for (const object of objects) {
      this.levels[level].push(object);
      object.visible = level === this.level;
    }
  }

  /** Keep to one level whatever the distance (`null` lets go). For pictures and tests. */
  hold(level) {
    this.held = level == null ? null : Math.max(0, Math.min(2, level | 0));
    if (this.held != null) this.show(this.held);
  }

  show(level) {
    if (level === this.level) return;
    for (const object of this.levels[this.level]) object.visible = false;
    for (const object of this.levels[level]) object.visible = true;
    this.level = level;
  }

  update(camera) {
    if (this.held != null) return;
    const a = this.matrixWorld.elements, b = camera.matrixWorld.elements;
    let distance = Math.hypot(a[12] - b[12], a[13] - b[13], a[14] - b[14]) / DETAIL.scale;
    if (camera.isPerspectiveCamera) distance *= GAME_LENS / camera.projectionMatrix.elements[5];
    const steps = [DETAIL.mid, DETAIL.far];
    let level = this.level;
    while (level < 2 && distance > steps[level]) level++;
    while (level > 0 && distance < steps[level - 1] * (1 - DETAIL.hysteresis)) level--;
    this.show(level);
  }
}
