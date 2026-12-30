import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { benchTimber, lampBrass, lampIron, PAVER, PLAZA_BOND } from '../materials.js';
import { section } from '../props/Bench.js';
import { casting } from './parts.js';

// Revolve the exposed faces only. The first and last edges die into
// the pole, concrete arm or glass above the casting.
function spun(batch, x, z, profile, sides = 20) {
  const points = profile.map(([r, y]) => new THREE.Vector2(r, y));
  const body = new THREE.LatheGeometry(points, sides);
  // The centre casting is in shadow where the ribs project. Match
  // the vertical formwork pitch on the arms and the shaft between them.
  if (profile[0].length === 3) {
    const { uv } = body.attributes;
    const colors = [];
    for (let i = 0; i < uv.count; i++) {
      const [, y, tone] = profile[i % profile.length];
      uv.setXY(i, uv.getX(i) * 0.5, y / 8);
      colors.push(tone, tone, tone);
    }
    body.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  }
  batch.add(body, x, 0, z);
}

// The small flush covers sit in the waists of individual pavers.
// Snap to the same alternating courses as the plaza's world-space UVs.
export function flagCovers(poles, dark, x, z, span) {
  const pitch = PAVER * PLAZA_BOND.rows / PLAZA_BOND.files;
  for (const side of [-1, 1]) {
    const file = Math.floor((x + side * span / 6) / pitch);
    const half = file % 2 ? 0 : 0.5;
    const u = file * pitch + (pitch - PAVER * PLAZA_BOND.shoulder) / 2;
    const v = (Math.round(z / PAVER - half) + half) * PAVER;
    dark.box(0.112, 0.003, 0.108, u, 0, v);
    poles.add(casting([[0.003, 0.1, 0.096, 0, 0], [0.006, 0.094, 0.09, 0, 0]], 0.007), u, 0, v);
  }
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
  // A low spun cover hides the anchor circle. Roll the outer lip
  // back over the gasket and seat the raised collar against the shaft.
  spun(dark, x, z, [[0.278, 0], [0.278, 0.007], [0.266, 0.012]], 32);
  spun(poles, x, z, [[0.266, 0.009], [0.271, 0.014], [0.271, 0.022],
    [0.264, 0.028], [0.174, 0.05], [0.157, 0.057], [0.153, 0.065],
    [0.153, 0.076], [0.148, 0.08], [0.101, 0.08]], 32);
  spun(dark, x, z, [[0.102, 0.079], [0.102, 0.083], [0.091, 0.086]], 24);
  // Twin returns from the pulley to the cleat. Keep the cleat
  // inside the existing post's clearance at hand height.
  trim.add(casting([[1.072, 0.032, 0.014, 0, 0], [1.09, 0.068, 0.019, 0, 0],
    [1.29, 0.068, 0.019, 0, 0], [1.308, 0.032, 0.014, 0, 0]], 0.007), x, 0, z - 0.087);
  // The horns cant away from the backing plate. Cross the two tails
  // in front of it and return them behind the horns.
  for (const s of [-1, 1]) {
    const y = 1.19 + s * 0.073;
    const horn = [[0, 0.052, 0.021, 0], [0.018, 0.038, 0.022, -0.008],
      [0.058, 0.024, 0.014, -0.01]].map(([dy, w, d, dz]) => [y + s * dy, w, d, 0, dz]);
    poles.add(casting(s < 0 ? horn.reverse() : horn, 0.005), x, 0, z - 0.092);
    const tail = [[-0.024, 0.073, -0.099], [-0.026, 0.056, -0.103],
      [0.026, -0.054, -0.109], [0, -0.068, -0.106], [-0.024, -0.056, -0.101]];
    const path = new THREE.CatmullRomCurve3(tail.map(([u, v, d]) =>
      new THREE.Vector3(x + s * u, 1.19 + v, z + d + s * 0.004)));
    dark.add(new THREE.TubeGeometry(path, 14, 0.005, 5));
  }
  for (const dx of [-0.024, 0.024]) {
    dark.add(new THREE.CylinderGeometry(0.006, 0.006, 9.22, 5), x + dx, 5.868, z - 0.099);
  }
  trim.box(0.083, 0.087, 0.112, x, 10.473, z - 0.073);
  for (const y of [9.1, 10.38]) {
    spun(trim, x, z, [[0.048, y - 0.036], [0.068, y - 0.026], [0.068, y + 0.026], [0.048, y + 0.036]]);
  }
}

// On the west landing the six ribs rise straight from a shallow foot.
// Each forks into a sloping arm and a short return to the centre light.
export function globeStandard({ stone, trim, dark, lamps }, x, z, inBed) {
  const socket = (px, pz, base, y, radius) => {
    // The dark shallow cup meets the globe at the latitude of its
    // rim. A slender nipple separates it from the cast arm ferrule.
    const neck = y - radius, r = radius * 0.44;
    const lip = y - Math.sqrt(radius ** 2 - r ** 2);
    spun(dark, px, pz, [[0.134, base - 0.013], [0.134, base + 0.014],
      [0.115, base + 0.033], [0.115, base + 0.073], [0.038, base + 0.073]]);
    spun(trim, px, pz, [[0.12, base + 0.059], [0.12, base + 0.076],
      [0.044, base + 0.083], [0.044, neck - 0.02]]);
    spun(dark, px, pz, [[0.039, neck - 0.038], [0.08, neck - 0.034],
      [r - 0.012, neck + 0.002], [r, lip - 0.014], [r, lip + 0.008]]);
    lamps.add(new THREE.SphereGeometry(radius, 20, 12), px, y, pz);
    // The two opal halves meet in a narrow rolled seam. Match the
    // sphere's meridians so the lip stays even around the equator.
    spun(trim, px, pz, [[radius - 0.002, y - 0.006], [radius + 0.002, y - 0.004],
      [radius + 0.002, y + 0.004], [radius - 0.002, y + 0.006]]);
  };
  // Keep the entire foot within the existing square post clearance.
  spun(dark, x, z, [[0.42, 0], [0.42, 0.045], [0.39, 0.06]], 12);
  if (inBed) {
    // The two garden posts pass through both steps of the seat wall.
    // Close the cut stone around the ribs with a granite sleeve and
    // a bronze flashing just above the upper coping.
    spun(dark, x, z, [[0.49, 0.455], [0.49, 0.49], [0.465, 0.516],
      [0.465, 0.913], [0.444, 0.932], [0.27, 0.932]], 24);
    spun(trim, x, z, [[0.466, 0.515], [0.475, 0.524], [0.475, 0.544], [0.465, 0.55]], 24);
    spun(trim, x, z, [[0.456, 0.919], [0.456, 0.953], [0.427, 0.968], [0.28, 0.968]], 24);
    for (let i = 0; i < 6; i++) {
      const a = (i + 0.5) * Math.PI / 3;
      dark.add(new THREE.CylinderGeometry(0.024, 0.026, 0.018, 6),
        x + 0.37 * Math.sin(a), 0.976, z + 0.37 * Math.cos(a));
    }
  } else {
    // A shallow battered shoe bridges the flutes at the landing.
    // Keep the shoulder below the ribs and the toe inside the seal.
    spun(stone, x, z, [[0.42, 0.044, 0.64], [0.42, 0.094, 0.9],
      [0.398, 0.116, 1], [0.275, 0.235, 0.71], [0.263, 0.235, 0.52]], 12);
  }
  spun(stone, x, z, [[0.273, 0.044, 0.49], [0.227, 4.05, 0.46], [0.16, 5.61, 0.63], [0.11, 5.61, 0.87]], 12);
  const rib = casting([
    [0.09, 0.194, 0.183, 0, 0.306], [0.28, 0.157, 0.164, 0, 0.267],
    [4.04, 0.144, 0.123, 0, 0.212], [5.61, 0.105, 0.093, 0, 0.153],
  ], 0.018, [0.6, 0.96, 0.95, 1]);
  // Cast along local Z. The arms deepen where they bear on the ribs
  // and terminate in a level pad below each slim metal stem.
  const reach = 1.91, pad = 4.76;
  const arm = casting([
    [0.18, 0.155, 0.525, 0, -4.18], [0.34, 0.179, 0.494, 0, -4.222],
    [reach - 0.15, 0.278, 0.228, 0, -pad + 0.114],
    [reach + 0.15, 0.278, 0.164, 0, -pad + 0.082],
  ], 0.018, [0.48, 0.81, 1, 0.92]).rotateX(Math.PI / 2);
  socket(x, z, 5.61, 6.31, 0.5);
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3;
    stone.add(rib.clone(), x, 0, z, a);
    stone.add(arm.clone(), x, 0, z, a);
    socket(x + reach * Math.sin(a), z + reach * Math.cos(a), pad, 5.41, 0.415);
  }
}

// A double return on the backless seats lets the same casting face
// either walk. Each pair of feet bears on the stone between the boards.
function seatArm() {
  const loop = new THREE.Shape();
  loop.moveTo(-0.23, 0.018);
  loop.lineTo(-0.23, 0.18);
  loop.quadraticCurveTo(-0.23, 0.29, -0.12, 0.29);
  loop.lineTo(0.12, 0.29);
  loop.quadraticCurveTo(0.23, 0.29, 0.23, 0.18);
  loop.lineTo(0.23, 0.018);
  loop.lineTo(0.189, 0.018);
  loop.lineTo(0.189, 0.18);
  loop.quadraticCurveTo(0.189, 0.249, 0.12, 0.249);
  loop.lineTo(-0.12, 0.249);
  loop.quadraticCurveTo(-0.189, 0.249, -0.189, 0.18);
  loop.lineTo(-0.189, 0.018);
  loop.closePath();
  const frame = [section(loop, 0.072)];
  const trim = [new THREE.BoxGeometry(0.064, 0.008, 0.232).translate(0, 0.294, 0)];
  for (const z of [-0.21, 0.21]) {
    frame.push(new THREE.BoxGeometry(0.154, 0.018, 0.105).toNonIndexed().translate(0, 0.009, z));
    for (const x of [-0.056, 0.056]) {
      trim.push(new THREE.CylinderGeometry(0.011, 0.014, 0.01, 6).translate(x, 0.023, z));
    }
  }
  return { frame: mergeGeometries(frame), trim: mergeGeometries(trim) };
}

// Seat planks share the adjoining benches' grain and eased long edges.
// Each wall has three bays of timber with four shared armrests.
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
  const bays = sites.length * 3;
  const wood = instances(mergeGeometries(boards), benchTimber(), 2 * bays, 'Garden seat slats');
  const straps = instances(new THREE.BoxGeometry(0.094, 0.012, 0.564).translate(0, 0.006, 0),
    lampIron(), 5 * bays, 'Seat straps');
  const pins = instances(mergeGeometries([-2, 0, 2].map(i =>
    new THREE.CylinderGeometry(0.012, 0.014, 0.005, 8).translate(0, 0.055, i * 0.113))),
    lampBrass(), 6 * bays, 'Flush seat pins');
  // Straps already share every corner. Pins gain no further reuse past
  // far, while the timber, loops and caps retain the distant tier.
  straps.userData.lodLimit = false;
  pins.userData.lodLimit = 'far';
  const arm = seatArm();
  const loops = instances(arm.frame, lampIron(), 4 * sites.length, 'Seat wall armrests');
  const caps = instances(arm.trim, lampBrass(), 4 * sites.length, 'Armrest fittings');
  const pose = new THREE.Matrix4(), transform = new THREE.Matrix4();
  const at = u => transform.makeTranslation(u, 0, 0).premultiply(pose);
  sites.forEach(({ x, z, turn, span }, i) => {
    pose.makeRotationY(turn).setPosition(x, 0.46, z);
    for (let j = 0; j < 4; j++) {
      loops.setMatrixAt(4 * i + j, at((j - 1.5) * span));
      caps.setMatrixAt(4 * i + j, transform);
    }
    // Break the long boards over the centre strap. Leave a narrow
    // expansion gap and pin both cut ends to the same support.
    const length = span - 0.32, half = (length - 0.014) / 2;
    for (let j = 0; j < 3; j++) {
      const bay = 3 * i + j, u = (j - 1) * span;
      for (let k = 0; k < 2; k++) {
        transform.makeScale(half, 1, 1).setPosition(u + (k - 0.5) * (half + 0.014), 0, 0);
        wood.setMatrixAt(2 * bay + k, transform.premultiply(pose));
      }
      const pitch = (length - 0.32) / 4;
      for (let k = 0; k < 5; k++) straps.setMatrixAt(5 * bay + k, at(u + (k - 2) * pitch));
      const rows = [-2 * pitch, -pitch, -0.028, 0.028, pitch, 2 * pitch];
      rows.forEach((t, k) => pins.setMatrixAt(6 * bay + k, at(u + t)));
    }
  });
  return seats;
}
