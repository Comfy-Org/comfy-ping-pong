import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { FRONTAGE, lampBrass, walkMetal } from '../materials.js';
import { casting } from './Casting.js';

// Heights are fractions of the clear trunk height. Keep the leader
// inside the ironwork and start the spreading forks above head height.
export function boulevardWood() {
  const pieces = [];
  function limb(sides, sections, angle = 0) {
    const g = new THREE.CylinderGeometry(1, 1, 1, sides, sections.length - 1, true);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const [y, r, dx, dz] = sections[Math.round((p.getY(i) + 0.5) * (sections.length - 1))];
      const radius = r * (1 + 0.065 * Math.cos(5 * Math.atan2(p.getX(i), p.getZ(i)) + y));
      p.setXYZ(i, dx + p.getX(i) * radius, y, dz + p.getZ(i) * radius);
    }
    g.computeVertexNormals();
    pieces.push(g.rotateY(angle));
  }
  limb(12, [[0, 0.245, 0, 0], [0.045, 0.178, 0, 0], [0.32, 0.139, 0.016, 0.013],
    [0.58, 0.12, -0.023, 0.012], [0.83, 0.112, 0.045, 0], [1.25, 0.048, -0.17, 0.04]]);
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2, y = 0.666 + 0.054 * i;
    limb(7, [[y, 0.097, 0, 0], [y + 0.13, 0.086, 0.34, 0.02],
      [y + 0.23, 0.064, 0.86, -0.11], [1.32, 0.029, 1.87, 0.12]], a);
    limb(5, [[y + 0.22, 0.053, 0.8, -0.09], [1.13, 0.031, 1.19, -0.72],
      [1.39, 0.014, 1.3, -1.36]], a);
  }
  return mergeGeometries(pieces);
}

const { slate, tires, bronze, windows, cornice, precast } = FRONTAGE;

// Sunken dark slots between radial teeth. Only the upper surfaces of
// the grate are exposed. The small well is flush at narrow crossings.
function treeWell(radius) {
  const brass = lampBrass().color, parts = [];
  const ring = (a, b, y, tint) => parts.push([
    new THREE.RingGeometry(a, b, radius > 0.6 ? 24 : 16).rotateX(-Math.PI / 2).translate(0, y, 0), tint,
  ]);
  const profile = (points, tint) => parts.push([
    new THREE.LatheGeometry(points.map(([r, y]) => new THREE.Vector2(r, y)), 12), tint,
  ]);
  parts.push([new THREE.CircleGeometry(radius, radius > 0.6 ? 24 : 16).rotateX(-Math.PI / 2).translate(0, 0.007, 0), tires]);
  ring(radius - 0.055, radius, 0.02, cornice);
  ring(radius - 0.087, radius - 0.055, 0.023, slate);
  if (radius > 0.34) {
    const n = radius > 0.6 ? 40 : 24;
    const d = radius - 0.402;
    for (let i = 0; i < n; i++) {
      const a = i * Math.PI * 2 / n;
      parts.push([new THREE.PlaneGeometry(0.032, d).rotateX(-Math.PI / 2)
        .translate(0, 0.019, 0.312 + d / 2).rotateY(a), i % 4 ? windows[2] : cornice]);
    }
    ring(radius - 0.116, radius - 0.087, 0.021, windows[0]);
    if (radius > 0.6) {
      ring(0.54, 0.57, 0.021, slate);
      ring(0.578, 0.592, 0.022, brass);
    }
    // Eight splayed standards with narrow shoulders, a rolled hand
    // rail and two lighter bands. The widest lip fits the trunk box.
    profile([[0.327, 0.012], [0.31, 0.085], [0.25, 0.085]], slate);
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4;
      const g = new THREE.BoxGeometry(0.035, 1, 0.038, 1, 3, 1);
      const p = g.attributes.position;
      for (let j = 0; j < p.count; j++) {
        const k = Math.round(3 * (p.getY(j) + 0.5));
        p.setY(j, [0.07, 0.32, 0.76, 1.02][k]);
        p.setZ(j, p.getZ(j) + [0.282, 0.25, 0.25, 0.29][k]);
      }
      g.computeVertexNormals();
      parts.push([g.rotateY(a), slate]);
      parts.push([new THREE.ConeGeometry(0.039, 0.036, 6, 1, true).translate(0, 1.065, 0.29).rotateY(a), brass]);
    }
    for (const y of [0.26, 0.76]) {
      profile([[0.28, y], [0.28, y + 0.048], [0.23, y + 0.048], [0.23, y]], slate);
    }
    profile([[0.306, 0.962], [0.318, 1.047],
      [0.252, 1.047], [0.252, 0.962]], slate);
    profile([[0.32, 1.011], [0.32, 1.032]], brass);
  } else {
    ring(0.17, 0.25, 0.02, bronze);
    ring(0.245, 0.267, 0.024, precast);
  }
  return casting(parts);
}

export function boulevardWells(sites, shadows) {
  const batches = new Map();
  for (const { x, y, z, turn, radius } of sites) {
    if (!batches.has(radius)) batches.set(radius, []);
    batches.get(radius).push(new THREE.Matrix4().makeRotationY(turn).setPosition(x, y, z));
    shadows.disc(x, y, z, radius - 0.04, 0.26, 0.4, 20);
    shadows.disc(x, y, z, 0.21, 0.3, 0.67, 16);
  }
  return Array.from(batches, ([radius, matrices]) => {
    const mesh = new THREE.InstancedMesh(treeWell(radius), walkMetal(), matrices.length);
    matrices.forEach((matrix, i) => mesh.setMatrixAt(i, matrix));
    mesh.name = 'Saint Pauls tree wells';
    return mesh;
  });
}
