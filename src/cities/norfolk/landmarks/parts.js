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
export function brickPanel(w, h, tone, { scale = 1, offset = 0, rise = 0 } = {}) {
  const wall = new THREE.PlaneGeometry(w, h);
  const { uv } = wall.attributes;
  const tint = new THREE.Color(tone), colors = [];
  for (let j = 0; j < uv.count; j++) {
    uv.setXY(j, (uv.getX(j) * w + offset) / (1.76 * scale), (uv.getY(j) * h + rise) / (0.88 * scale));
    colors.push(tint.r, tint.g, tint.b);
  }
  wall.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  return wall;
}

// Run the membrane sheets parallel to each wing. Cut the roof to
// the same outline as the brickwork, including the courtyard returns.
// On a pitch the axis is the eave and the slope is rise per metre inwards.
export function roofSheets(decks, ring, y, axis, brightness = 1, slope = 0, tint = null) {
  const shape = new THREE.Shape(ring.map(([x, z]) => new THREE.Vector2(x, -z)));
  const deck = new THREE.ShapeGeometry(shape).rotateX(-Math.PI / 2);
  const { position, uv } = deck.attributes;
  const [x, z] = ring[axis], [u, v] = ring[(axis + 1) % ring.length];
  const angle = Math.atan2(v - z, u - x);
  const c = Math.cos(angle), s = Math.sin(angle), stretch = Math.hypot(1, slope);
  for (let i = 0; i < position.count; i++) {
    const a = position.getX(i) - x, b = position.getZ(i) - z;
    const run = b * c - a * s;
    if (slope) position.setY(i, run * slope);
    uv.setXY(i, run * stretch / 32, (a * c + b * s) / 32);
  }
  if (slope) deck.computeVertexNormals();
  const colors = new THREE.BufferAttribute(new Float32Array(position.count * 3).fill(brightness), 3);
  if (tint) {
    const c = new THREE.Color(tint).multiplyScalar(brightness);
    for (let i = 0; i < colors.count; i++) colors.setXYZ(i, c.r, c.g, c.b);
  }
  deck.setAttribute('color', colors);
  decks.add(deck, 0, y, 0);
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
  mesh(material, name = '', { keepIndex = false } = {}) {
    // Retain shared vertices when every part is indexed and the caller
    // addresses triangles in draw order. Mixed batches need a flat list.
    const parts = keepIndex ? this.list : this.list.map(g => g.index ? g.toNonIndexed() : g);
    const mesh = new THREE.Mesh(mergeGeometries(parts), material);
    mesh.name = name;
    mesh.castShadow = mesh.receiveShadow = true;
    return mesh;
  }
}

/** A concrete casting with clipped corners. A section is its height,
 * width, depth, local centre, optional cross slope and corner cut.
 * Each face has its own normals so the planes stay flat. Optional
 * tones shade the stone at each section where light falls off. */
export function casting(sections, bevel, tones) {
  const faces = [], uv = [], light = [];
  const loops = sections.map(([y, w, d, x, z, slope = 0, cut = bevel]) => {
    const a = w / 2, b = d / 2, k = Math.min(a * 0.48, b * 0.48, cut);
    return [[k - a, -b], [a - k, -b], [a, k - b], [a, b - k],
      [a - k, b], [k - a, b], [-a, b - k], [-a, k - b]]
      .map(([u, v]) => [x + u, y + v * slope, z + v]);
  });
  // Run the board grain along the rake, measuring each face from its
  // centre so it stays correctly scaled even as the blade fans out.
  let run = 0;
  for (let row = 1; row < loops.length; row++) {
    const lo = loops[row - 1], hi = loops[row];
    const [y, , , x, z] = sections[row], [py, , , px, pz] = sections[row - 1];
    const end = run + Math.hypot(y - py, x - px, z - pz);
    for (let i = 0; i < 8; i++) {
      const j = (i + 1) % 8;
      const a = lo[i], b = lo[j], c = hi[j], d = hi[i];
      faces.push(...a, ...d, ...c, ...a, ...c, ...b);
      const u = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) / 8;
      const v = Math.hypot(d[0] - c[0], d[1] - c[1], d[2] - c[2]) / 8;
      uv.push(-u, run / 8, -v, end / 8, v, end / 8, -u, run / 8, v, end / 8, u, run / 8);
      if (tones) {
        const l = tones[row - 1], h = tones[row];
        for (const t of [l, h, h, l, h, l]) light.push(t, t, t);
      }
    }
    run = end;
  }
  for (const [loop, upper] of [[loops[0], false], [loops.at(-1), true]]) {
    for (let i = 1; i < 7; i++) {
      for (const j of upper ? [0, i + 1, i] : [0, i, i + 1]) {
        faces.push(...loop[j]);
        if (tones) {
          const t = upper ? tones.at(-1) : tones[0];
          light.push(t, t, t);
        }
        uv.push(loop[j][0] / 4, loop[j][2] / 4);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(faces, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  if (tones) g.setAttribute('color', new THREE.Float32BufferAttribute(light, 3));
  g.computeVertexNormals();
  return g;
}
