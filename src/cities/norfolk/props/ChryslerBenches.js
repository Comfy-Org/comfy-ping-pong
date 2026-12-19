import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { benchTimber, lampIron, lampBrass } from '../materials.js';

// All sections are drawn in side elevation, looking along the bench.
// Local +Z faces the walk. The seat, back and feet fit a 76 cm recess.
export const BENCH_DEPTH = 0.76;
const LEG = 0.91, LENGTH = 2.36, FEET = [-0.175, 0.214];

function section(outline, width) {
  return new THREE.ExtrudeGeometry(outline, { depth: width, bevelEnabled: false, curveSegments: 4 })
    .translate(0, 0, -width / 2).rotateY(-Math.PI / 2);
}

// Ease the four long edges. Each slat takes a different strip of the
// same grain, running along the board and across its bevels.
function boards() {
  const a = 0.037, b = 0.023, c = 0.006;
  const profile = new THREE.Shape([
    [-a + c, -b], [a - c, -b], [a, c - b], [a, b - c],
    [a - c, b], [c - a, b], [-a, b - c], [-a, c - b],
  ].map(([z, y]) => new THREE.Vector2(z, y)));
  const slats = [];
  function slat(y, z, angle) {
    const g = section(profile, LENGTH);
    const { position, uv } = g.attributes;
    for (let i = 0; i < position.count; i++) {
      const v = 0.5 + (position.getZ(i) - position.getY(i)) / 0.12;
      uv.setXY(i, position.getX(i) / LENGTH + 0.5, (slats.length + v) / 10);
    }
    slats.push(g.rotateX(angle).translate(0, y, z));
  }
  for (let i = 0; i < 6; i++) {
    const z = -0.175 + 0.084 * i;
    slat(0.423 + z * 0.045, z, -0.045);
  }
  for (let i = 0; i < 4; i++) {
    const y = 0.551 + i * 0.098;
    slat(y, -0.207 - (y - 0.551) * 0.18, Math.PI / 2 - 0.178);
  }
  return mergeGeometries(slats);
}

function hardware() {
  const iron = [], brass = [];
  const box = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).toNonIndexed().translate(x, y, z);
  // A single bent strap returns into the seat at the nose. The open
  // sides leave a clear view through to the stonework behind the bench.
  const arm = new THREE.Shape();
  arm.moveTo(-0.232, 0.65);
  arm.lineTo(0.094, 0.65);
  arm.quadraticCurveTo(0.184, 0.65, 0.184, 0.56);
  arm.lineTo(0.184, 0.445);
  arm.lineTo(0.223, 0.445);
  arm.lineTo(0.223, 0.56);
  arm.quadraticCurveTo(0.223, 0.692, 0.094, 0.692);
  arm.lineTo(-0.232, 0.692);
  arm.closePath();
  const leg = new THREE.Shape([
    [-0.21, 0.03], [-0.124, 0.352], [-0.25, 0.352], [-0.339, 0.88],
    [-0.285, 0.88], [-0.2, 0.394], [0.262, 0.414], [0.262, 0.355],
    [0.176, 0.355], [0.25, 0.03], [0.179, 0.03], [0.092, 0.35],
    [-0.042, 0.35], [-0.14, 0.03],
  ].map(([z, y]) => new THREE.Vector2(z, y)));
  for (const x of [-LEG, LEG]) {
    iron.push(section(leg, 0.09).translate(x, 0, 0), section(arm, 0.068).translate(x, 0, 0));
    iron.push(box(0.094, 0.016, 0.082, x, 0.462, 0.203));
    brass.push(box(0.07, 0.012, 0.312, x, 0.697, -0.058));
    // Flush pins pick up the light along the top and bottom back rails.
    for (const y of [0.551, 0.845]) {
      brass.push(new THREE.CylinderGeometry(0.012, 0.012, 0.007, 8).toNonIndexed()
        .rotateX(Math.PI / 2 - 0.178).translate(x, y, -0.183 - (y - 0.551) * 0.18));
    }
    for (const z of FEET) {
      iron.push(box(0.16, 0.035, 0.13, x, 0.0175, z));
      for (const sign of [-1, 1]) {
        brass.push(new THREE.CylinderGeometry(0.012, 0.012, 0.012, 6).toNonIndexed()
          .translate(x + sign * 0.061, 0.041, z));
      }
    }
  }
  iron.push(box(2 * LEG, 0.075, 0.075, 0, 0.35, 0.035));
  return [mergeGeometries(iron), mergeGeometries(brass)];
}

// Share one set of castings and boards across both gardens and the two
// stair returns. Each site is measured from the original walk edge.
export function buildChryslerBenches(sites, shadows) {
  const group = new THREE.Group();
  group.name = 'Chrysler Hall benches';
  const [iron, brass] = hardware();
  const meshes = [
    [boards(), benchTimber(), 'Oiled timber slats'],
    [iron, lampIron(), 'Cast bench frames'],
    [brass, lampBrass(), 'Arm caps and anchors'],
  ].map(([geometry, material, name]) => {
    const mesh = new THREE.InstancedMesh(geometry, material, sites.length);
    mesh.name = name;
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  });
  const transform = new THREE.Matrix4();
  sites.forEach(([x, edge, side], i) => {
    const z = edge - side * 0.34;
    transform.makeRotationY(side > 0 ? 0 : Math.PI).setPosition(x, 0, z);
    for (const mesh of meshes) mesh.setMatrixAt(i, transform);
    shadows.pad(x, 0, z, LENGTH - 0.32, 0.32, 0, 0.42, 0.45);
    for (const dx of [-LEG, LEG]) {
      for (const dz of FEET) shadows.pad(x + dx, 0, z + side * dz, 0.16, 0.13, 0, 0.14, 0.78);
    }
  });
  return group;
}
