import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { benchTimber, lampBrass, lampIron } from '../materials.js';
import { section } from '../props/Bench.js';

// Revolve the exposed faces only. The first and last edges die into
// the pole, concrete arm or glass above the casting.
function spun(batch, x, z, profile, sides = 20) {
  const points = profile.map(([r, y]) => new THREE.Vector2(r, y));
  batch.add(new THREE.LatheGeometry(points, sides), x, 0, z);
}

// The bronze lip rolls down into the dark opening. Clip each bar to
// the bore and keep the casting within a centimetre of the paving.
export function plazaGrate(trim, shadows, x, z) {
  spun(trim, x, z, [[0.197, 0], [0.192, 0.009], [0.168, 0.009], [0.163, 0]], 32);
  for (let i = -5; i <= 5; i++) {
    const v = i * 0.029;
    const chord = 2 * Math.sqrt(0.166 ** 2 - v ** 2);
    trim.box(chord, 0.007, 0.014, x, 0, z + v);
  }
  shadows.disc(x, 0, z, 0.204, 0.076, 0.5, 32, 0.003);
}

export function flagMount(poles, trim, dark, x, z) {
  // Stepped escutcheon with a rolled skirt and six recessed anchors.
  // The skirt remains inside the existing stone socket.
  spun(poles, x, z, [[0.195, 0], [0.195, 0.027], [0.181, 0.041],
    [0.134, 0.041], [0.109, 0.075], [0.109, 0.118], [0.094, 0.122]], 24);
  spun(trim, x, z, [[0.107, 0.083], [0.116, 0.089], [0.116, 0.109], [0.107, 0.114]]);
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3;
    const u = x + 0.158 * Math.cos(a), v = z + 0.158 * Math.sin(a);
    dark.add(new THREE.CylinderGeometry(0.017, 0.017, 0.005, 8), u, 0.043, v);
    trim.add(new THREE.CylinderGeometry(0.012, 0.012, 0.008, 6), u, 0.048, v);
  }
  // Twin returns from the pulley to the cleat. Keep the cleat
  // inside the existing post's clearance at hand height.
  trim.box(0.054, 0.24, 0.018, x, 1.19, z - 0.093);
  for (const y of [1.094, 1.268]) poles.box(0.088, 0.026, 0.021, x, y, z - 0.094);
  for (const dx of [-0.024, 0.024]) {
    dark.add(new THREE.CylinderGeometry(0.006, 0.006, 9.31, 5), x + dx, 5.836, z - 0.098);
  }
  trim.box(0.083, 0.087, 0.112, x, 10.473, z - 0.073);
  for (const y of [9.1, 10.38]) {
    spun(trim, x, z, [[0.048, y - 0.036], [0.068, y - 0.026], [0.068, y + 0.026], [0.048, y + 0.036]]);
  }
}

// The seven globes sit on short bronze cups. A flange bears on the
// concrete, with a dark gasket at the neck of each glass diffuser.
export function globeSocket(trim, dark, x, z, base, centre = false) {
  const r = centre ? 0.168 : 0.121;
  spun(trim, x, z, [[r, base - 0.012], [r, base + 0.017], [r * 0.73, base + 0.036],
    [r * 0.73, base + 0.072], [r * 1.62, base + 0.137], [r * 1.62, base + 0.155],
    [r, base + 0.155]]);
  dark.add(new THREE.CylinderGeometry(r * 1.51, r * 1.51, 0.021, 20), x, base + 0.159, z);
}

// Seat planks share the adjoining benches' grain and eased long
// edges. Scale the span only, keeping the front reveal and spacing
// the same on the two flag beds and the perpendicular tree bed.
export function seatSlats(sites) {
  const profile = new THREE.Shape([
    [-0.05, 0], [0.05, 0], [0.05, 0.034], [0.042, 0.042],
    [-0.042, 0.042], [-0.05, 0.034],
  ].map(([z, y]) => new THREE.Vector2(z, y)));
  const boards = [];
  for (let i = -2; i <= 2; i++) {
    const g = section(profile, 1);
    const { position, uv } = g.attributes;
    for (let j = 0; j < position.count; j++) {
      uv.setXY(j, position.getX(j) + 0.5, (4.5 + 2 * i + position.getZ(j) / 0.121) / 10);
    }
    boards.push(g.translate(0, 0.012, i * 0.113));
  }
  // Scale only the boards. The five cross straps and their pin
  // heads stay the same size on the long and short spans.
  const seats = new THREE.Group();
  function instances(geometry, material, count, name) {
    const mesh = new THREE.InstancedMesh(geometry, material, count);
    mesh.name = name;
    mesh.castShadow = mesh.receiveShadow = true;
    seats.add(mesh);
    return mesh;
  }
  const wood = instances(mergeGeometries(boards), benchTimber(), sites.length, 'Garden seat slats');
  const straps = instances(new THREE.BoxGeometry(0.094, 0.012, 0.564).translate(0, 0.006, 0),
    lampIron(), 5 * sites.length, 'Seat straps');
  const pins = instances(mergeGeometries([-2, 0, 2].map(i =>
    new THREE.CylinderGeometry(0.012, 0.014, 0.005, 8).translate(0, 0.055, i * 0.113))),
    lampBrass(), 5 * sites.length, 'Flush seat pins');
  const pose = new THREE.Matrix4(), transform = new THREE.Matrix4();
  sites.forEach(({ x, z, turn, length }, i) => {
    pose.makeRotationY(turn).setPosition(x, 0.46, z);
    wood.setMatrixAt(i, transform.makeScale(length, 1, 1).premultiply(pose));
    for (let j = 0; j < 5; j++) {
      transform.makeTranslation((j - 2) * (length - 0.32) / 4, 0, 0).premultiply(pose);
      straps.setMatrixAt(i * 5 + j, transform);
      pins.setMatrixAt(i * 5 + j, transform);
    }
  });
  return seats;
}
