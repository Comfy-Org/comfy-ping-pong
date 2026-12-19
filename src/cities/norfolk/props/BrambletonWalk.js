import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Flat } from '../geometry.js';
import { avenueKerb, walkMetal, FRONTAGE } from '../materials.js';
import { STREET } from '../landmarks/Podium.js';

// The existing sidewalk fills the corners. On the long runs the local
// texture axis follows the walk, with a whole number of slabs per run.
export class AvenueSlabs extends Flat {
  constructor(runs) {
    super();
    this.uv = [];
    for (const { at, half, length } of runs) {
      const n = Math.round(length / 2.1);
      const a = at(0, half), b = at(length, half), c = at(length, -half), d = at(0, -half);
      for (const [p, u, v] of [[a, 0, 0], [c, n, 1], [b, n, 0], [a, 0, 0], [d, 0, 1], [c, n, 1]]) {
        this.at.push(p[0], 0, p[1]);
        this.uv.push(u, v);
      }
    }
  }

  geometry() {
    const g = super.geometry();
    g.attributes.uv.array.set(this.uv);
    return g;
  }
}

const { slate, silver, precast, windows, tires } = FRONTAGE;

// Bake the contrasting faces into each casting before instancing it.
function casting(pieces) {
  return mergeGeometries(pieces.map(([geometry, color]) => {
    const g = geometry.index ? geometry.toNonIndexed() : geometry;
    const tint = new THREE.Color(color);
    const rgb = new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3);
    for (let i = 0; i < rgb.count; i++) rgb.setXYZ(i, tint.r, tint.g, tint.b);
    g.setAttribute('color', rgb);
    return g;
  }));
}

const top = (w, d, y) => new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2).translate(0, y, 0);
const box = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);

// Shallow ribbed drain in a recessed bed with four pin heads.
function inlet() {
  const parts = [[box(0.87, 0.014, 0.4, 0, 0.007, 0), tires]];
  for (const s of [-1, 1]) {
    parts.push([box(0.9, 0.033, 0.042, 0, 0.017, s * 0.192), slate]);
    parts.push([box(0.047, 0.033, 0.342, s * 0.425, 0.017, 0), slate]);
    for (const t of [-1, 1]) parts.push([
      new THREE.CircleGeometry(0.012, 6).rotateX(-Math.PI / 2).translate(s * 0.42, 0.036, t * 0.19), silver,
    ]);
  }
  for (let i = -7; i <= 7; i++) parts.push([top(0.026, 0.35, 0.033).translate(i * 0.053, 0, 0), windows[0]]);
  return casting(parts);
}

function guard(radius) {
  const parts = [];
  const collar = (profile, color) => {
    parts.push([new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), 16), color]);
  };
  const ring = (a, b, h, color) => {
    parts.push([new THREE.RingGeometry(a, b, 24).rotateX(-Math.PI / 2).translate(0, h, 0), color]);
  };
  // Only the exposed top faces are needed on the flush grate. Use a
  // compact collar where there isn't room for the full radial pattern.
  ring(0.224, radius, 0.009, tires);
  ring(radius - 0.052, radius, 0.025, slate);
  if (radius > 0.5) {
    ring(0.47, 0.5, 0.023, windows[2]);
    for (let i = 0; i < 32; i++) {
      parts.push([top(0.032, 0.37, 0.02).translate(0, 0, 0.49).rotateY(i * Math.PI / 16), windows[0]]);
    }
  }
  collar([[0.32, 0], [0.32, 0.064], [0.245, 0.064]], slate);
  for (let i = 0; i < 8; i++) {
    const angle = i * Math.PI / 4;
    parts.push([box(0.04, 0.98, 0.039, 0, 0.54, 0.284).rotateY(angle), slate]);
    parts.push([box(0.054, 0.045, 0.054, 0, 1.044, 0.284).rotateY(angle), precast]);
  }
  for (const y of [0.26, 0.89]) {
    collar([[0.27, y], [0.313, y], [0.313, y + 0.075], [0.27, y + 0.075], [0.27, y]], slate);
  }
  collar([[0.317, 0.936], [0.317, 0.955]], precast);
  return casting(parts);
}

// Mapped crosswalk landings, west to east. Keep each plate level with
// the curb cut and square to the crossing at each corner.
const landings = [
  [-358.91, -25.33, 0.49], [-347.19, -0.31, 0.39],
  [-215.68, -89.61, 0.01], [-212.31, -61.14, 0.33],
  [-198.71, -95.72, 0.24], [-192.36, -69.48, 0.24],
  [-117.05, -119.53, -0.08], [-119.27, -90.64, -0.08],
  [-89.14, -127.02, -0.08], [-91.26, -98, -0.08],
  [93.18, -173.49, 0.25], [99.88, -143.37, 0.14],
];

function tactilePlate() {
  const stud = new THREE.ConeGeometry(0.022, 0.008, 7, 1, true);
  const parts = [[box(2.04, 0.009, 0.62, 0, 0.0045, 0), FRONTAGE.bronze]];
  for (let i = -1; i <= 1; i++) {
    parts.push([top(0.667, 0.602, 0.011).translate(i * 0.677, 0, 0), FRONTAGE.awnings[3]]);
    for (let j = -4; j <= 4; j++) for (let k = 0; k < 8; k++) {
      const x = i * 0.677 + j * 0.071;
      parts.push([stud.clone().translate(x, 0.015, (k - 3.5) * 0.071), FRONTAGE.masonry[3]]);
    }
  }
  return casting(parts);
}

// Unit length, with the two long edges eased and a narrow joint between
// adjacent castings. Nothing projects onto the 2.4 m walking strip.
function kerb() {
  const section = [[-0.106, 0], [0.106, 0], [0.106, 0.054], [0.085, 0.075], [-0.085, 0.075], [-0.106, 0.054]];
  const profile = new THREE.Shape(section.map(([z, y]) => new THREE.Vector2(z, y)));
  return new THREE.ExtrudeGeometry(profile, { depth: 1, bevelEnabled: false }).translate(0, 0, -0.5).rotateY(-Math.PI / 2);
}

export function buildBrambletonWalk({ runs, wells, narrow }, shadows) {
  const group = new THREE.Group();
  group.name = 'Brambleton sidewalks';
  group.position.y = STREET;
  const stones = [], drains = [];
  for (const { at, side, half, turn, kerbs } of runs) {
    for (const [a, b] of kerbs) {
      const n = Math.max(1, Math.round((b - a) / 1.54)), step = (b - a) / n;
      const offset = side * (half + 0.12);
      for (let i = 0; i < n; i++) {
        stones.push([...at(a + (i + 0.5) * step, offset), turn, step - 0.019]);
      }
      const [x, z] = at((a + b) / 2, offset);
      shadows.pad(x, STREET, z, b - a, 0.21, turn, 0.18, 0.64);
      const count = Math.round((b - a) / 24);
      for (let j = 0; j < count; j++) {
        const t = a + (j + 0.5) * (b - a) / count;
        const [dx, dz] = at(t, offset + side * 0.35);
        drains.push([dx, dz, turn]);
        shadows.pad(dx, STREET, dz, 0.91, 0.43, turn, 0.15, 0.75);
      }
    }
  }
  for (const [x, z, turn] of landings) shadows.pad(x, STREET, z, 2.04, 0.62, turn, 0.07, 0.14);
  for (const [x, z] of wells) shadows.disc(x, STREET, z, 0.72, 0.28, 0.52, 16);
  for (const [x, z] of narrow) shadows.disc(x, STREET, z, 0.38, 0.26, 0.52, 16);
  const matrix = new THREE.Matrix4(), scale = new THREE.Vector3();
  for (const [sites, geometry, material, name] of [
    [stones, kerb(), avenueKerb(), 'Jointed kerbs'],
    [drains, inlet(), walkMetal(), 'Gutter grates'],
    [wells, guard(0.73), walkMetal(), 'Tree grates and guards'],
    [narrow, guard(0.39), walkMetal(), 'Compact tree guards'],
    [landings, tactilePlate(), walkMetal(), 'Tactile crossing plates'],
  ]) {
    const mesh = new THREE.InstancedMesh(geometry, material, sites.length);
    sites.forEach(([x, z, turn, width = 1], i) => {
      matrix.makeRotationY(turn).scale(scale.set(width, 1, 1)).setPosition(x, 0, z);
      mesh.setMatrixAt(i, matrix);
    });
    mesh.name = name;
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
  }
  return group;
}
