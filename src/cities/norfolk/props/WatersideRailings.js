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
  // Taper the ribs with the shaft and tuck both ends into its shoulders.
  // Only the terminal castings carry the heavier fluting.
  if (end) {
    for (let i = 0; i < 8; i++) {
      const rib = new THREE.CylinderGeometry(0.006, 0.008, 0.631, 5, 1, true);
      parts.push([rib.rotateX(-0.0066).translate(0, 0.526, 0.05).rotateY(i * Math.PI / 4), iron]);
    }
    parts.push([lathe([[0.053, 0.208], [0.061, 0.216], [0.061, 0.236], [0.051, 0.25]]), iron],
      [lathe([[0.048, 0.801], [0.057, 0.813], [0.057, 0.833], [0.052, 0.849]]), iron]);
  }
  // Four hex heads on the flange, inside the existing shoe radius.
  for (let j = 0; j < 4; j++) {
    const angle = (j + 0.5) * Math.PI / 2;
    const washer = new THREE.CylinderGeometry(0.012, 0.014, 0.005, 8);
    const bolt = new THREE.CylinderGeometry(0.009, 0.01, 0.013, 6);
    parts.push([washer.translate(0, 0.044, 0.075).rotateY(angle), iron],
      [bolt.translate(0, 0.053, 0.075).rotateY(angle), brass]);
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

// The two scrolls grow out of the bottom corners. Return each one
// around a small brass button, leaving the central eye open to the street.
function scroll(parts, side, iron, brass) {
  const point = (x, y) => new THREE.Vector3(side * x, y, 0);
  const path = new THREE.CurvePath();
  // Keep the tangents continuous as the bend tightens towards the pin.
  const toe = point(0.942, 0.211), inner = point(0.382, 0.54);
  const crest = point(0.55, 0.69), outer = point(0.715, 0.534);
  const heel = point(0.6, 0.42), tip = point(0.527, 0.518);
  path.add(new THREE.CubicBezierCurve3(toe, point(0.741, 0.25), point(0.382, 0.365), inner));
  path.add(new THREE.CubicBezierCurve3(inner, point(0.382, 0.637), point(0.447, 0.69), crest));
  path.add(new THREE.CubicBezierCurve3(crest, point(0.65, 0.69), point(0.715, 0.621), outer));
  path.add(new THREE.CubicBezierCurve3(outer, point(0.715, 0.464), point(0.661, 0.42), heel));
  path.add(new THREE.CubicBezierCurve3(heel, point(0.543, 0.42), point(0.512, 0.471), tip));
  const button = lathe([[0, -0.029], [0.026, -0.023], [0.033, -0.012],
    [0.033, 0.012], [0.026, 0.023], [0, 0.029]]).rotateX(Math.PI / 2);
  parts.push([new THREE.TubeGeometry(path, 44, 0.0155, 6), iron],
    [button.translate(tip.x, tip.y, 0), brass]);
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
    scroll(parts, x, iron, brass);
    // Cast shoes tie the two rail ends and bowed braces into each post.
    for (const [h, direction] of [[sill, 1], [head, -1]]) {
      const shoe = new THREE.BoxGeometry(0.128, 0.074, 0.066);
      const band = new THREE.BoxGeometry(0.016, 0.08, 0.07);
      parts.push([shoe.translate(x * (half - 0.077), h + direction * 0.011, 0), iron],
        [band.translate(x * (half - 0.127), h + direction * 0.011, 0), brass]);
    }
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
  // A short turned saddle above the eye carries the centre of the grip.
  parts.push([lathe([[0.042, head + 0.016], [0.042, 0.91], [0.021, 0.931],
    [0.021, 0.98], [0.039, 0.996], [0.039, GRIP]]), iron],
    [lathe([[0.021, 0.943], [0.028, 0.948], [0.028, 0.96], [0.021, 0.965]]), brass]);
  return casting(parts);
}

// The sill sits above the brick. Give it a soft, shallow shadow that
// narrows into the darker contact patches under the bolted feet.
function sillShade(shadows, x, z, turn) {
  const end = BAY / 2 - FOOT;
  const contour = w => {
    const neck = 0.47 * w, shoulder = end - 0.21;
    return [[-end, -neck], [-shoulder, -w], [shoulder, -w], [end, -neck],
      [end, neck], [shoulder, w], [-shoulder, w], [-end, neck]];
  };
  shadows.patch(x, STREET, z, turn, [[contour(0.029), 0.29], [contour(0.084), 0.15],
    [contour(0.21), 0]], 0.002);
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
      // Seat the flange on the paving, with a wider penumbra at each end.
      shadows.disc(px, STREET, pz, FOOT, 0.052, 0.79, 16, 0.003);
      shadows.disc(px, STREET, pz, FOOT, end ? 0.235 : 0.18, 0.45, 16, 0.002);
      if (i < bays) {
        const [cx, cz] = at(t + BAY / 2);
        panels.push([cx, cz, turn]);
        sillShade(shadows, cx, cz, turn);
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
