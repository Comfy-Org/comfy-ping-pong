import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { benchTimber, lampIron, lampBrass } from '../materials.js';

// Side elevation in metres. Local +Z faces the walk.
export function section(outline, width) {
  return new THREE.ExtrudeGeometry(outline, { depth: width, bevelEnabled: false, curveSegments: 4 })
    .translate(0, 0, -width / 2).rotateY(-Math.PI / 2);
}

// Ease the four long edges. Each slat takes a different strip of the
// same grain, running along the board and across its bevels.
function boards(length) {
  const a = 0.037, b = 0.023, c = 0.006;
  const profile = new THREE.Shape([
    [-a + c, -b], [a - c, -b], [a, c - b], [a, b - c],
    [a - c, b], [c - a, b], [-a, b - c], [-a, c - b],
  ].map(([z, y]) => new THREE.Vector2(z, y)));
  // Index the profile once, keeping the normal seams along the bevels.
  // Clone plain buffers so each grain strip and pose needs no extrusion.
  const board = mergeVertices(new THREE.BufferGeometry().copy(section(profile, length)));
  const slats = [];
  function slat(y, z, angle) {
    const g = board.clone();
    const { position, uv } = g.attributes;
    for (let i = 0; i < position.count; i++) {
      const v = 0.5 + (position.getZ(i) - position.getY(i)) / 0.12;
      uv.setXY(i, position.getX(i) / length + 0.5, (slats.length + v) / 10);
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

// Each bench style has its own end castings and seat span. Keep the
// timber courses, mounting plates and shadow positions in the same frame.
export function buildBenches(label, sites, shadows, { length, leg, feet }, { iron, brass }) {
  for (const x of [-leg, leg]) {
    // Flush pins pick up the light along the top and bottom back rails.
    for (const y of [0.551, 0.845]) {
      brass.push(new THREE.CylinderGeometry(0.012, 0.012, 0.007, 8)
        .rotateX(Math.PI / 2 - 0.178).translate(x, y, -0.183 - (y - 0.551) * 0.18));
    }
    for (const z of feet) {
      iron.push(new THREE.BoxGeometry(0.16, 0.035, 0.13).translate(x, 0.0175, z));
      for (const sign of [-1, 1]) {
        brass.push(new THREE.CylinderGeometry(0.012, 0.012, 0.012, 6)
          .translate(x + sign * 0.061, 0.041, z));
      }
    }
  }
  const group = new THREE.Group();
  group.name = label;
  // Only the iron mixes extruded profiles with indexed primitives.
  // Keep the native indices on the brass pins and bosses at every tier.
  const frames = mergeGeometries(iron.map(part => part.index ? part.toNonIndexed() : part));
  const timber = boards(length);
  const meshes = [
    [timber, benchTimber(), 'Oiled timber slats'],
    [frames, lampIron(), 'Cast bench frames'],
    [mergeGeometries(brass), lampBrass(), 'Brass fittings'],
  ].map(([geometry, material, name]) => {
    const mesh = new THREE.InstancedMesh(geometry, material, sites.length);
    mesh.name = name;
    // The indexed slats share all reusable corners even at the closest tier.
    if (geometry === timber) mesh.userData.lodLimit = false;
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  });
  const transform = new THREE.Matrix4();
  sites.forEach(({ x, y, z, turn }, i) => {
    transform.makeRotationY(turn).setPosition(x, y, z);
    for (const mesh of meshes) mesh.setMatrixAt(i, transform);
    shadows.pad(x, y, z, length - 0.32, 0.32, turn, 0.42, 0.45);
    for (const dx of [-leg, leg]) {
      for (const dz of feet) {
        const foot = new THREE.Vector3(dx, 0, dz).applyMatrix4(transform);
        shadows.pad(foot.x, y, foot.z, 0.16, 0.13, turn, 0.14, 0.78);
      }
    }
  });
  return group;
}
