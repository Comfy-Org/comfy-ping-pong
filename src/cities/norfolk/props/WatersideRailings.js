import * as THREE from 'three';
import { lampBrass, lampIron, walkMetal } from '../materials.js';
import { STREET } from '../landmarks/Podium.js';
import { casting } from './Casting.js';
import { granbyLampRows } from './WatersideLamps.js';

const BAY = 1.96, FOOT = 0.092, GRIP = 1.035;

const lathe = (outline, sides = 10) => new THREE.LatheGeometry(
  outline.map(([r, y]) => new THREE.Vector2(r, y)), sides);

// A ball finial marks each end of a run. Keep the intermediate posts
// low so the grip reads as one continuous line between the openings.
function post(iron, brass, end) {
  const neck = end ? 0.052 : 0.039;
  const cap = end ? [] : [[0, 1.122]];
  const parts = [
    [lathe([[FOOT, 0], [FOOT, 0.032], [0.084, 0.042], [0.063, 0.042],
      [0.061, 0.116], [0.068, 0.137], [0.068, 0.159], [0.055, 0.193],
      [neck, 0.224], [neck - 0.004, 0.828], [0.054, 0.866], [0.054, 0.927],
      [0.064, 0.952], [0.064, 0.978], [0.059, 0.99], [0.059, 1.068],
      [0.074, 1.079], [0.074, 1.101], [0.051, 1.118], ...cap]), iron],
    [lathe([[0.068, 0.137], [0.07, 0.142], [0.07, 0.154], [0.068, 0.159]]), brass],
    [lathe([[0.064, 0.952], [0.067, 0.956], [0.067, 0.974], [0.064, 0.978]]), brass],
  ];
  // Four hex heads on the flange, inside the existing shoe radius.
  for (let j = 0; j < 4; j++) {
    const bolt = new THREE.CylinderGeometry(0.01, 0.011, 0.015, 6);
    parts.push([bolt.translate(0, 0.048, 0.074).rotateY((j + 0.5) * Math.PI / 2), brass]);
  }
  if (end) {
    parts.push(
      [lathe([[0.051, 1.118], [0.038, 1.137], [0.052, 1.159]]), brass],
      [lathe([[0.052, 1.159], [0.071, 1.181], [0.081, 1.21]]), iron],
      [lathe([[0.081, 1.21], [0.087, 1.215], [0.087, 1.229], [0.081, 1.234]]), brass],
      [lathe([[0.081, 1.234], [0.071, 1.263], [0.052, 1.285], [0.028, 1.299], [0, 1.304]]), iron],
    );
  }
  return casting(parts);
}

// A hollow iron eye with a rolled brass lining, identical on both faces.
// The four bows meet the outside of its rim without crossing the opening.
function panel(iron, brass) {
  const half = BAY / 2, sill = 0.175, head = 0.881;
  const mid = (head + sill) / 2, rise = (head - sill) / 2;
  const eye = profile => lathe(profile, 20).rotateX(Math.PI / 2).translate(0, mid, 0);
  // The brass crown and iron underside share the two edges of the grip.
  const arc = (first, count) => new THREE.CylinderGeometry(0.038, 0.038, BAY - 0.08, count, 1, true,
    first * Math.PI / 6, count * Math.PI / 6).rotateZ(Math.PI / 2).translate(0, GRIP, 0);
  const parts = [
    [arc(2, 2), brass],
    [arc(4, 10), iron],
    [new THREE.BoxGeometry(BAY, 0.049, 0.049).translate(0, sill, 0), iron],
    [new THREE.BoxGeometry(BAY, 0.036, 0.045).translate(0, head, 0), iron],
    [eye([[0.131, -0.028], [0.148, -0.026], [0.148, 0.026], [0.131, 0.028]]), iron],
    [eye([[0.131, 0.028], [0.122, 0.036], [0.103, 0.036], [0.098, 0.026],
      [0.098, -0.026], [0.103, -0.036], [0.122, -0.036], [0.131, -0.028]]), brass],
  ];
  for (const x of [-1, 1]) {
    // Turn the sockets towards the centre and roll the lip onto the grip.
    const socket = profile => lathe(profile, 12).rotateZ(x * Math.PI / 2).translate(x * half, GRIP, 0);
    parts.push(
      [socket([[0.049, 0.021], [0.049, 0.105]]), iron],
      [socket([[0.049, 0.105], [0.05, 0.12], [0.036, 0.127]]), brass],
    );
    for (const y of [-1, 1]) {
      const point = (u, v) => new THREE.Vector3(x * u, mid + y * v, 0);
      const bow = new THREE.QuadraticBezierCurve3(
        point(half - 0.022, rise - 0.019), point(0.49, 0.277), point(0.085, 0.102));
      parts.push([new THREE.TubeGeometry(bow, 6, 0.021, 6), iron]);
    }
  }
  return casting(parts);
}

export function buildWatersideRailings(shadows) {
  const group = new THREE.Group(), colliders = [], posts = [], ends = [], panels = [];
  group.name = 'Waterside railings';
  const run = ([x, z], [u, v], offset, bays) => {
    const turn = Math.atan2(z - v, u - x);
    const at = t => [x + t * Math.cos(turn), z - t * Math.sin(turn)];
    const length = bays * BAY;
    for (let i = 0; i <= bays; i++) {
      const t = offset + i * BAY;
      const [px, pz] = at(t);
      const end = i === 0 || i === bays;
      (end ? ends : posts).push([px, pz, turn]);
      // A tight dark seat on the brick, with a wider falloff under the
      // heavier end castings. Let each low rail fade into its two feet.
      shadows.disc(px, STREET, pz, FOOT, end ? 0.255 : 0.19, 0.81, 12);
      if (i < bays) {
        const [cx, cz] = at(t + BAY / 2);
        panels.push([cx, cz, turn]);
        shadows.pad(cx, STREET, cz, BAY - FOOT * 2, 0.049, turn, 0.19, 0.32);
      }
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
    [post(iron, brass, true), ends, 'Waterside railing finials'],
    [post(iron, brass, false), posts, 'Turned railing posts'],
    [panel(iron, brass), panels, 'Bowed braces and round handrails'],
  ]) {
    const mesh = new THREE.InstancedMesh(geometry, walkMetal(), points.length);
    mesh.name = name;
    mesh.castShadow = mesh.receiveShadow = true;
    points.forEach(([x, z, turn], i) => mesh.setMatrixAt(i, matrix.makeRotationY(turn).setPosition(x, STREET, z)));
    group.add(mesh);
  }
  return { group, colliders };
}
