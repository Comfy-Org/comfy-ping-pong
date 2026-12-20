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

/** Running bond in world metres. Tint each facade without splitting the
 * brick batch by building. Local +Z faces the street. */
export function brickPanel(w, h, tone, { scale = 1, offset = 0 } = {}) {
  const wall = new THREE.PlaneGeometry(w, h);
  const { uv } = wall.attributes;
  const tint = new THREE.Color(tone), colors = [];
  for (let j = 0; j < uv.count; j++) {
    uv.setXY(j, (uv.getX(j) * w + offset) / (1.76 * scale), uv.getY(j) * h / (0.88 * scale));
    colors.push(tint.r, tint.g, tint.b);
  }
  wall.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  return wall;
}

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

  /** A rectangular pier through [height, width, depth, sideways, outward] sections.
   * Runs in local +Y. +Z points out from the facade, even on a sloping buttress. */
  pier(x, z, turn, sections) {
    const g = new THREE.BoxGeometry(1, 1, 1, 1, sections.length - 1, 1);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const [y, w, d, dx = 0, dz = 0] = sections[Math.round((p.getY(i) + 0.5) * (sections.length - 1))];
      p.setXYZ(i, dx + w * p.getX(i), y, dz + d * p.getZ(i));
    }
    g.computeVertexNormals();
    return this.add(g, x, 0, z, turn);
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
