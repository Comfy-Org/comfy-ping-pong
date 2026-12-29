import * as THREE from 'three';

/**
 * How much of a vehicle is drawn, by how far away it is.
 *
 *   0  near    everything, a cabin under the glass and its driver included: nine draws or so, about 18,000
 *              triangles for a car, of which its four wheels are 7,500
 *   1  middle  a lighter body with its wheels and seats merged in: four draws, about 5,000 (and one more
 *              for each part that stands off by the distance: `standsOff`, below)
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

const DEPTH_BITS = 24, AXES = ['x', 'y', 'z'];
const place = new THREE.Vector3();

/**
 * How deep one step of the depth buffer is, `distance` in front of a camera, in metres. Two faces nearer each other
 * than a few of these are not told apart, and flicker through each other. It goes by the square of the distance and
 * by the camera's near plane: from the game's camera (0.05 m) a step is 0.8 mm at 26 m, 7.6 mm at 80 m and 27 mm at
 * 150 m.
 */
export function depthStep(camera, distance) {
  if (!camera.isPerspectiveCamera) return (camera.far - camera.near) / 2 ** DEPTH_BITS;
  return distance * distance * (1 / camera.near - 1 / camera.far) / 2 ** DEPTH_BITS;
}

/**
 * Makes `mesh` a part that stands off what it is on by `steps` of the depth buffer, at whatever distance it is drawn
 * from. A part that lies close on another has two bad sizes to choose from: as it is close to, the two flicker
 * through each other further off; and thick enough for the far end of a level's range, it jumps out by all of that
 * where the level changes. So it is made as it is close to and drawn thicker by what the buffer needs where it
 * stands: for five steps through the game's camera that is under a millimetre close to, a fifth of a pixel at 26 m
 * and half of one at 80 m.
 *
 * The part is `deep` from its back to its face, with its back at `back` along `along` (its own 'x', 'y' or 'z'), and
 * it is in its parent's own place, unturned. It grows from the back outwards: the back stays in what the part stands
 * in. `sunk` is how far its face is under what it stands on where that is deepest, as it is made: it is thicker by
 * that much besides, so that all of its face is the `steps` clear. `most` is the most it is ever thicker by. All of
 * these are metres in the world, whatever size the parent is drawn at.
 *
 * The renderer asks just before it draws the mesh, so nothing has to remember to, and a second camera sees what suits
 * where it stands. (The shadow the part casts is drawn before that, as the part was a frame ago: a hair's difference.)
 */
export function standsOff(mesh, { back, deep, steps, sunk = 0, along = 'z', most = 0.1 }) {
  const column = AXES.indexOf(along) * 4;
  mesh.onBeforeRender = (renderer, scene, camera) => {
    const { geometry, parent } = mesh;
    if (!geometry.boundingSphere) geometry.computeBoundingSphere();
    place.copy(geometry.boundingSphere.center);
    let size = 1;
    if (parent) {
      const e = parent.matrixWorld.elements;
      place.applyMatrix4(parent.matrixWorld);
      size = Math.hypot(e[column], e[column + 1], e[column + 2]);
    }
    place.applyMatrix4(camera.matrixWorldInverse);
    const thicker = Math.min(most, sunk + steps * depthStep(camera, camera.isPerspectiveCamera ? -place.z : 0)), scale = 1 + thicker / (deep * size);
    if (mesh.scale[along] !== scale) {
      mesh.scale[along] = scale;
      mesh.position[along] = back * (1 - scale);
      mesh.updateMatrix();
    }
    if (parent) mesh.matrixWorld.multiplyMatrices(parent.matrixWorld, mesh.matrix);
    else mesh.matrixWorld.copy(mesh.matrix);
  };
  return mesh;
}
