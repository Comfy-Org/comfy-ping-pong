import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { FRONTAGE, lampIron, lampGlass } from '../materials.js';
import { strips } from '../plan.js';
import { edgeFrame } from '../landmarks/Frontage.js';

// Twin hanging lanterns along the quay. The arms run parallel to
// the river, with a short diagonal brace either side of the finial.
function pendants() {
  const turn = profile => new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), 12);
  const iron = [
    turn([[0.23, 0], [0.23, 0.07], [0.17, 0.1], [0.12, 0.76], [0.15, 0.78],
      [0.15, 0.85], [0.085, 0.93], [0.056, 4.89], [0.09, 4.9], [0, 5.07]]),
    new THREE.BoxGeometry(1.94, 0.085, 0.085).translate(0, 4.35, 0),
  ];
  const glass = [];
  for (const s of [-1, 1]) {
    const x = s * 0.84;
    iron.push(new THREE.CylinderGeometry(0.021, 0.021, 0.86, 6).rotateZ(s * 1.05).translate(s * 0.37, 4.56, 0),
      turn([[0, 3.07], [0.075, 3.13], [0.075, 3.19], [0, 3.19]]).translate(x, 0, 0),
      turn([[0, 3.56], [0.34, 3.56], [0.34, 3.6], [0.21, 3.68], [0.2, 3.83],
        [0.12, 3.93], [0.05, 3.96], [0.05, 4.43], [0, 4.48]]).translate(x, 0, 0));
    glass.push(new THREE.SphereGeometry(0.212, 12, 8).scale(1, 1.31, 1).translate(x, 3.39, 0));
    for (let i = 0; i < 4; i++) {
      iron.push(new THREE.TorusGeometry(0.22, 0.012, 4, 8, 1.96)
        .rotateZ(-1.42).scale(1, 1.31, 1).rotateY(i * Math.PI / 2).translate(x, 3.39, 0));
    }
  }
  return [mergeGeometries(iron), mergeGeometries(glass)];
}

// Open square mesh in a rolled steel frame. The seat pitches up
// slightly at the lip, the back leans out over the rear legs.
function seat() {
  const bars = [];
  const bar = (x, y, z, w, h, d, angle = 0) =>
    bars.push(new THREE.BoxGeometry(w, h, d).rotateX(angle).translate(x, y, z));
  for (let i = -14; i <= 14; i++) {
    const x = i * 0.069;
    bar(x, 0.443, 0.015, 0.025, 0.018, 0.54, -0.05);
    bar(x, 0.666, -0.293, 0.025, 0.5, 0.018, -0.18);
  }
  for (let i = 0; i <= 7; i++) {
    const w = i === 0 || i === 7 ? 0.047 : 0.025;
    bar(0, 0.429 + 0.0037 * i, -0.24 + 0.073 * i, 1.98, w, w);
    bar(0, 0.445 + 0.064 * i, -0.253 - 0.0116 * i, 1.98, w, w);
  }
  for (const x of [-0.93, 0.93]) {
    for (const z of [-0.21, 0.2]) {
      bar(x, 0.025, z, 0.135, 0.05, 0.145);
      bar(x, 0.219, z, 0.069, 0.42, 0.068);
    }
    bar(x, 0.389, 0, 0.076, 0.06, 0.56);
    const arm = [[0.45, 0.21], [0.63, 0.245], [0.69, 0.15], [0.69, -0.28]];
    const curve = new THREE.CatmullRomCurve3(arm.map(([y, z]) => new THREE.Vector3(x, y, z)));
    bars.push(new THREE.TubeGeometry(curve, 10, 0.031, 6));
  }
  return mergeGeometries(bars);
}

export function parkFurniture({ group, mass, street, shadows, colliders }, { park, esplanade }) {
  const lights = [], seats = [];
  function row(path, section, out, stations, bench = false) {
    const { pts } = path;
    const [x0, z0] = pts[section], [x1, z1] = pts[section + 1];
    const turn = Math.atan2(z0 - z1, x1 - x0);
    const { point } = edgeFrame(pts[section], pts[section + 1]);
    for (const d of stations) {
      const [x, z] = point(d, out);
      const pose = new THREE.Matrix4().makeRotationY(turn).setPosition(x, street, z);
      if (bench) {
        const pad = (w, depth) => [point(d - w, out + depth), point(d + w, out + depth),
          point(d + w, out - depth), point(d - w, out - depth)];
        mass.block(pad(1.44, 1.03), { top: 0.022, tone: FRONTAGE.precast, roof: FRONTAGE.precast, edges: false });
        seats.push(pose);
        shadows.pad(x, street + 0.022, z, 1.89, 0.46, turn, 0.47, 0.59);
        colliders.push(...strips(pad(0.99, 0.31), { step: 0.23, name: 'bench' }));
      } else {
        lights.push(pose);
        shadows.disc(x, street, z, 0.23, 0.47, 0.7, 12);
        colliders.push({ name: 'lamp', minX: x - 0.22, maxX: x + 0.22, minZ: z - 0.22, maxZ: z + 0.22 });
      }
    }
  }

  // Inner brick verge. Skip the converging oval and the two diagonal
  // path heads. Resume on the garden bank across the marina inlet.
  for (const [section, ...stations] of [
    [2, 14, 28], [3, 13], [4, 10, 25], [5, 9, 20], [6, 10, 22],
    [7, 9, 24], [8, 12, 29], [10, 13, 33], [12, 8, 25, 42], [14, 12, 31],
  ]) row(esplanade, section, 3.28, stations);
  // Bookend the landing garden beyond the planted borders.
  row(park.upper, 0, 3.3, [3.8, 57]);
  row(park.lower, 0, -3.3, [3.8, 57]);

  // Recessed seating bays along the lawn chord and the performance
  // lawn arc. Local +Z always looks along the approach to the seat.
  const chord = park.paths[1], arc = park.paths[7];
  for (const i of [1, 2, 3, 4, 5]) {
    const { length } = edgeFrame(chord.pts[i], chord.pts[i + 1]);
    row(chord, i, 3.14, [length / 2], true);
    row(chord, i, 2.92, [0.67]);
  }
  row(arc, 2, 3.3, [4, 12], true);
  row(arc, 3, 3.3, [6], true);
  row(arc, 2, 3.25, [8]);
  row(arc, 4, 3.25, [5]);
  row(esplanade, 5, 4.98, [4, 15], true);
  row(esplanade, 6, 4.98, [6, 16], true);
  row(esplanade, 7, 4.98, [4, 15], true);

  function repeat(geometry, material, poses, name) {
    const mesh = new THREE.InstancedMesh(geometry, material, poses.length);
    mesh.name = name;
    mesh.castShadow = mesh.receiveShadow = true;
    poses.forEach((pose, i) => mesh.setMatrixAt(i, pose));
    group.add(mesh);
    return mesh;
  }
  const [iron, glass] = pendants();
  const hardware = repeat(iron, lampIron(), lights, 'Town Point twin pendants');
  repeat(glass, lampGlass(), lights, 'Town Point lamp globes');
  repeat(seat(), lampIron(), seats, 'Town Point mesh seats');
  return hardware;
}
