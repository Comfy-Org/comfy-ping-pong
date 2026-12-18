import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/**
 * A landmark is a few dozen plain solids of the same stuff (a ring of struts, a row of piers). They're
 * gathered here and handed back as one mesh for each material, so a building is a handful of draw
 * calls however many pieces it's made of.
 */
const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _p = new THREE.Vector3();
const _s = new THREE.Vector3(1, 1, 1);
const _up = new THREE.Vector3(0, 1, 0);
const _dir = new THREE.Vector3();

export class Parts {
  constructor() {
    this.list = [];
  }

  /** Any geometry, put at (x, y, z) and turned `turn` about the upright. */
  add(geometry, x = 0, y = 0, z = 0, turn = 0) {
    _m.compose(_p.set(x, y, z), _q.setFromAxisAngle(_up, turn), _s);
    this.list.push(geometry.applyMatrix4(_m));
    return this;
  }

  /** A box standing on (x, y, z): w across, h tall, d deep. */
  box(w, h, d, x, y, z, turn = 0) {
    return this.add(new THREE.BoxGeometry(w, h, d), x, y + h / 2, z, turn);
  }

  /** A straight member from a to b ([x, y, z] each): `across` wide (round the building) and `deep` (toward it). */
  strut(a, b, across, deep) {
    _dir.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const len = _dir.length();
    const g = new THREE.BoxGeometry(across, len, deep);
    // Its length along the line, its depth turned to face the upright through the line's middle (so every strut of a ring looks the same).
    const y = _dir.clone().normalize();
    const out = new THREE.Vector3((a[0] + b[0]) / 2, 0, (a[2] + b[2]) / 2);
    const z = out.sub(y.clone().multiplyScalar(out.dot(y))).normalize();
    const x = new THREE.Vector3().crossVectors(y, z).normalize();
    _m.makeBasis(x, y, z).setPosition((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
    this.list.push(g.applyMatrix4(_m));
    return this;
  }

  get empty() {
    return this.list.length === 0;
  }

  /** All of it as one mesh of `material`, casting and taking shadow. */
  mesh(material, name = '') {
    const mesh = new THREE.Mesh(mergeGeometries(this.list.map((g) => (g.index ? g.toNonIndexed() : g))), material);
    mesh.name = name;
    mesh.castShadow = mesh.receiveShadow = true;
    return mesh;
  }
}
