import * as THREE from 'three';
import { lampBrass, lampIron, walkMetal } from '../materials.js';
import { STREET } from '../landmarks/Podium.js';
import { casting } from './Casting.js';
import { granbyLampRows } from './WatersideLamps.js';

const BAY = 1.96, FOOT = 0.092, GRIP = 1.035;

// Turn the stepped foot, tapered shaft and cap as one casting. The
// collars pick up the same warm metal as the adjacent lamp standards.
function post(iron, brass) {
  const turn = outline => new THREE.LatheGeometry(outline.map(([r, y]) => new THREE.Vector2(r, y)), 10);
  return casting([
    [turn([[FOOT, 0], [FOOT, 0.037], [0.068, 0.054], [0.061, 0.134],
      [0.049, 0.171], [0.039, 0.207], [0.035, 0.914], [0.056, 0.96],
      [0.056, 1.061], [0.069, 1.075], [0.069, 1.096], [0.044, 1.114], [0, 1.122]]), iron],
    [turn([[0.057, 0.129], [0.066, 0.132], [0.066, 0.149], [0.05, 0.152]]), brass],
    [turn([[0.055, 0.959], [0.061, 0.961], [0.061, 0.98], [0.055, 0.982]]), brass],
  ]);
}

// Each diagonal ends in the central ring, leaving the eye open from
// either side of the walk. The round grip seats in the wide post heads.
function panel(iron, brass) {
  const half = BAY / 2, sill = 0.175, head = 0.881;
  const mid = (head + sill) / 2, rise = (head - sill) / 2;
  const ring = 0.105, reach = Math.hypot(half, rise);
  // A narrow polished crown reads against the asphalt. Both arcs
  // meet on the same cylinder without an overlapping strip.
  const arc = (first, count) => new THREE.CylinderGeometry(0.037, 0.037, BAY - 0.068, count, 1, true,
    first * Math.PI / 5, count * Math.PI / 5).rotateZ(Math.PI / 2).translate(0, GRIP, 0);
  const parts = [
    [arc(2, 1), brass],
    [arc(3, 9), iron],
    [new THREE.BoxGeometry(BAY, 0.049, 0.049).translate(0, sill, 0), iron],
    [new THREE.BoxGeometry(BAY, 0.036, 0.045).translate(0, head, 0), iron],
    [new THREE.TorusGeometry(ring, 0.021, 6, 16).translate(0, mid, 0), brass],
  ];
  const centre = (reach + ring) / (2 * reach);
  for (const x of [-half, half]) for (const y of [-rise, rise]) {
    const brace = new THREE.BoxGeometry(reach - ring, 0.036, 0.032);
    parts.push([brace.rotateZ(Math.atan2(y, x)).translate(x * centre, mid + y * centre, 0), iron]);
  }
  return casting(parts);
}

export function buildWatersideRailings(shadows) {
  const group = new THREE.Group(), colliders = [], posts = [], panels = [];
  group.name = 'Waterside railings';
  const run = ([x, z], [u, v], offset, bays) => {
    const turn = Math.atan2(z - v, u - x);
    const at = t => [x + t * Math.cos(turn), z - t * Math.sin(turn)];
    const length = bays * BAY;
    const [cx, cz] = at(offset + length / 2);
    shadows.pad(cx, STREET, cz, length, 0.054, turn, 0.22, 0.23);
    for (let i = 0; i <= bays; i++) {
      const t = offset + i * BAY;
      const [px, pz] = at(t);
      posts.push([px, pz, turn]);
      shadows.disc(px, STREET, pz, FOOT, 0.17, 0.74, 12);
      if (i < bays) panels.push([...at(t + BAY / 2), turn]);
    }
    // The verges are nearly north-south. One box covers a whole run,
    // including both shoes, without closing the gaps between runs.
    const [ax, az] = at(offset), [bx, bz] = at(offset + length);
    colliders.push({ name: 'railing', minX: Math.min(ax, bx) - FOOT, maxX: Math.max(ax, bx) + FOOT,
      minZ: Math.min(az, bz) - FOOT, maxZ: Math.max(az, bz) + FOOT });
  };

  const span = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
  const { west, east } = granbyLampRows;
  for (let i = 1; i < west.length; i++) {
    const a = west[i - 1], b = west[i];
    if (a[1] === 311) continue; // Open the whole interval at the service drive.
    run(a, b, (span(a, b) - 4 * BAY) / 2, 4);
  }
  // On the east side the tree wells fall halfway between lanterns.
  // Split the panels around each well, with access beside each lamp.
  for (let i = 1; i < east.length; i++) {
    const a = east[i - 1], b = east[i];
    run(a, b, 1.4, 2);
    run(a, b, span(a, b) - 1.4 - 2 * BAY, 2);
  }

  const iron = lampIron().color, brass = lampBrass().color;
  const matrix = new THREE.Matrix4();
  for (const [geometry, points, name] of [
    [post(iron, brass), posts, 'Turned railing posts'],
    [panel(iron, brass), panels, 'Cross braces and round handrails'],
  ]) {
    const mesh = new THREE.InstancedMesh(geometry, walkMetal(), points.length);
    mesh.name = name;
    mesh.castShadow = mesh.receiveShadow = true;
    points.forEach(([x, z, turn], i) => mesh.setMatrixAt(i, matrix.makeRotationY(turn).setPosition(x, STREET, z)));
    group.add(mesh);
  }
  return { group, colliders };
}
