import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { lampBrass, lampIron, walkMetal } from '../materials.js';
import { STREET } from '../landmarks/Podium.js';
import { shore } from '../landmarks/WatersideWaterfront.js';
import { casting } from './Casting.js';
import { granbyLampRows } from './LampSites.js';

const BAY = 1.96, FOOT = 0.092, GRIP = 1.035;
const SHOE_WIDTH = 0.174, SHOE_DEPTH = 0.14;

const lathe = (outline, sides = 10) => new THREE.LatheGeometry(
  outline.map(([r, y]) => new THREE.Vector2(r, y)), sides);

// A ball finial marks each end of a run. Keep the intermediate posts
// low so the grip reads as one continuous line between the openings.
function post({ iron, brass, edge }, end) {
  const neck = end ? 0.052 : 0.039;
  const cap = end ? [] : [[0, 1.122]];
  const parts = [
    // Flats face down the walk. Set the octagon by its apothem so
    // neither side of the mounting plate projects past the verge.
    [new THREE.CylinderGeometry((FOOT - 0.005) / Math.cos(Math.PI / 8), FOOT / Math.cos(Math.PI / 8),
      0.023, 8, 1, false, Math.PI / 8).translate(0, 0.0115, 0), edge],
    [lathe([[0.086, 0.023], [0.086, 0.032], [0.082, 0.042], [0.063, 0.042],
      [0.061, 0.116], [0.068, 0.137], [0.068, 0.159], [0.055, 0.193],
      [neck, 0.224], [neck - 0.004, 0.828], [0.054, 0.866], [0.054, 0.927],
      [0.064, 0.952], [0.064, 0.978], [0.059, 0.99], [0.059, 1.068],
      [0.074, 1.079], [0.074, 1.101], [0.051, 1.118], ...cap]), iron],
    [lathe([[0.061, 0.081], [0.068, 0.092], [0.068, 0.105], [0.061, 0.115]]), edge],
    [lathe([[0.068, 0.137], [0.07, 0.142], [0.07, 0.154], [0.068, 0.159]]), brass],
    [lathe([[0.064, 0.952], [0.067, 0.956], [0.067, 0.974], [0.064, 0.978]]), brass],
  ];
  // Taper the ribs with the shaft and tuck both ends into its shoulders.
  // Only the terminal castings carry the heavier fluting.
  if (end) {
    for (let i = 0; i < 8; i++) {
      const rib = new THREE.CylinderGeometry(0.006, 0.008, 0.631, 5, 1, true);
      parts.push([rib.rotateX(-0.0066).translate(0, 0.526, 0.05).rotateY(i * Math.PI / 4), edge]);
    }
    parts.push([lathe([[0.053, 0.208], [0.061, 0.216], [0.061, 0.236], [0.051, 0.25]]), iron],
      [lathe([[0.048, 0.801], [0.057, 0.813], [0.057, 0.833], [0.052, 0.849]]), iron]);
  }
  // Four hex heads on the flange, inside the existing shoe radius.
  for (let j = 0; j < 4; j++) {
    const angle = (j + 0.5) * Math.PI / 2;
    const washer = new THREE.CylinderGeometry(0.011, 0.013, 0.005, 8);
    const bolt = new THREE.CylinderGeometry(0.009, 0.01, 0.013, 6);
    parts.push([washer.translate(0, 0.044, 0.073).rotateY(angle), edge],
      [bolt.translate(0, 0.053, 0.073).rotateY(angle), brass]);
  }
  if (end) {
    parts.push(
      [lathe([[0.051, 1.118], [0.038, 1.137], [0.052, 1.159]]), brass],
      [lathe([[0.052, 1.159], [0.071, 1.181], [0.081, 1.21]]), iron],
      [lathe([[0.081, 1.21], [0.087, 1.215], [0.087, 1.229], [0.081, 1.234]]), brass],
      [lathe([[0.081, 1.234], [0.071, 1.263], [0.052, 1.285], [0.028, 1.299], [0, 1.304]]), iron],
    );
  }
  return mergeVertices(casting(parts));
}

// The two scrolls grow out of the bottom corners. Return each one
// around a small brass button, leaving the central eye open to the street.
function scroll(parts, side, { iron, brass, edge }) {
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
  // The scroll is pinned from both sides. The raised boss casts a
  // narrow dark rim inside the brass ferrule.
  const boss = profile => lathe(profile, 8).rotateX(Math.PI / 2).translate(tip.x, tip.y, 0);
  parts.push([new THREE.TubeGeometry(path, 34, 0.017, 6), iron],
    [boss([[0.022, -0.025], [0.037, -0.021], [0.041, -0.011],
      [0.041, 0.011], [0.037, 0.021], [0.022, 0.025]]), brass],
    [boss([[0, -0.036], [0.023, -0.029], [0.023, 0.029], [0, 0.036]]), edge]);
}

// A much lighter infill on the river. Two swept bars meet the rolled
// eye at its shoulders. Cut the pickets to the curve so that the open
// space under the grip frames the water between the main stanchions.
function quayInfill(parts, side, { iron, edge, brass }, sill, head) {
  const point = (x, y) => new THREE.Vector3(side * x, y, 0);
  const mid = (head + sill) / 2;
  const hanger = new THREE.QuadraticBezierCurve3(point(0.082, mid + 0.114),
    point(0.115, head - 0.09), point(0.21, head));
  parts.push([new THREE.TubeGeometry(hanger, 6, 0.016, 6), iron]);
  const swell = new THREE.CubicBezierCurve3(point(0.1, mid + 0.099), point(0.36, 0.39),
    point(0.64, 0.47), point(BAY / 2 - 0.06, head - 0.016));
  parts.push([new THREE.TubeGeometry(swell, 15, 0.021, 6), iron]);
  // Split the load below each saddle. Both leaves spring from a
  // through-pin on the same upright as the saddle above the rail.
  const foot = swell.getPoint(4 / 7);
  for (const s of [-1, 1]) {
    const leaf = new THREE.QuadraticBezierCurve3(foot,
      point(0.55 + s * 0.018, head - 0.116), point(0.55 + s * 0.177, head));
    parts.push([new THREE.TubeGeometry(leaf, 5, 0.014, 4), iron]);
  }
  // A bent knee carries the eye to the sill. Terminate the first
  // picket on the knee, leaving the space above the foot open.
  const knee = new THREE.QuadraticBezierCurve3(point(0.083, mid - 0.113),
    point(0.148, 0.239), point(0.29, sill + 0.012));
  parts.push([new THREE.TubeGeometry(knee, 8, 0.017, 6), iron]);
  for (let j = 1; j < 7; j++) {
    const { x, y } = swell.getPoint(j / 7);
    const low = j === 1 ? knee.getPoint(0.7).y : sill;
    const h = (j === 6 ? head : y) - low;
    parts.push([new THREE.BoxGeometry(0.024, h, 0.03).translate(x, low + h / 2, 0), edge]);
    if (j === 4 || j === 6) {
      // A dark through-pin projects just beyond the brass at each fork.
      const pin = (r, depth) => new THREE.CylinderGeometry(r, r, depth, 8)
        .rotateX(Math.PI / 2).translate(x, y, 0);
      parts.push([pin(0.036, 0.052), brass]);
      if (j === 4) parts.push([pin(0.021, 0.066), edge]);
    }
  }
}

// A short flared shoe under the centre of each river panel. The
// casting stays narrower than the posts, even on the longest span.
function sillFoot(parts, { iron, edge, brass }, sill) {
  parts.push(
    [new THREE.BoxGeometry(SHOE_WIDTH, 0.021, SHOE_DEPTH).translate(0, 0.0105, 0), edge],
    [lathe([[0.068, 0.021], [0.068, 0.038], [0.042, 0.065], [0.042, 0.108],
      [0.056, 0.136]], 8), iron],
    [lathe([[0.042, 0.074], [0.047, 0.078], [0.047, 0.093], [0.042, 0.097]], 8), brass],
    [new THREE.BoxGeometry(0.196, 0.038, 0.124).translate(0, sill - 0.023, 0), iron],
  );
}

// A hollow iron eye with a rolled brass lining, identical on both faces.
// The four bows meet the outside of its rim without crossing the opening.
function panel(metal, quay = false) {
  const { iron, brass, edge } = metal;
  const half = BAY / 2, sill = 0.175, head = 0.881;
  const mid = (head + sill) / 2, rise = (head - sill) / 2;
  const eye = profile => lathe(profile, 20).rotateX(Math.PI / 2).translate(0, mid, 0);
  // The brass crown and iron underside share the two edges of the grip.
  const arc = (first, count) => new THREE.CylinderGeometry(0.038, 0.038, BAY - 0.08, count, 1, true,
    first * Math.PI / 6, count * Math.PI / 6).rotateZ(Math.PI / 2).translate(0, GRIP, 0);
  const parts = [
    [arc(2, 2), brass],
    [arc(1, 1), edge], [arc(4, 1), edge],
    [arc(5, 8), iron],
    [new THREE.BoxGeometry(BAY, 0.049, 0.049).translate(0, sill, 0), iron],
    [new THREE.BoxGeometry(BAY, 0.036, 0.045).translate(0, head, 0), iron],
    [eye([[0.131, -0.028], [0.148, -0.026], [0.148, 0.026], [0.131, 0.028]]), iron],
    [eye([[0.131, 0.028], [0.122, 0.036], [0.103, 0.036], [0.098, 0.026],
      [0.098, -0.026], [0.103, -0.036], [0.122, -0.036], [0.131, -0.028]]), brass],
  ];
  if (quay) sillFoot(parts, metal, sill);
  for (const x of [-1, 1]) {
    // Pair the grip supports with the scroll crests below. The
    // turned shoulder meets the underside of the round rail.
    const support = profile => lathe(profile, 8).translate(x * 0.55, 0, 0);
    parts.push([support([[0.04, head], [0.04, 0.91], [0.019, 0.932],
      [0.019, 0.977], [0.035, 0.994], [0.035, GRIP]]), edge],
      [support([[0.019, 0.94], [0.025, 0.945], [0.025, 0.964], [0.019, 0.969]]), brass]);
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
    if (quay) {
      quayInfill(parts, x, metal, sill, head);
      continue;
    }
    scroll(parts, x, metal);
    for (const y of [-1, 1]) {
      const point = (u, v) => new THREE.Vector3(x * u, mid + y * v, 0);
      // Spring two short, flared braces from the eye to each rail.
      // The central opening stays clear on both sides of the casting.
      const fork = new THREE.CubicBezierCurve3(point(0.037, 0.134),
        point(0.065, 0.247), point(0.13, 0.304), point(0.295, rise - 0.01));
      parts.push([new THREE.TubeGeometry(fork, 7, 0.016, 6), edge]);
      const bow = new THREE.QuadraticBezierCurve3(
        point(half - 0.022, rise - 0.019), point(0.49, 0.277), point(0.085, 0.102));
      parts.push([new THREE.TubeGeometry(bow, 6, 0.021, 6), iron]);
    }
  }
  // Raised lips catch the light on the head and the weathered edge
  // of the sill. Keep the bright strip under the handrail very thin.
  parts.push([new THREE.BoxGeometry(BAY - 0.25, 0.011, 0.06).translate(0, sill + 0.025, 0), edge],
    [new THREE.BoxGeometry(BAY - 0.25, 0.009, 0.054).translate(0, head + 0.018, 0), edge]);
  // A short turned saddle above the eye carries the centre of the grip.
  parts.push([lathe([[0.042, head + 0.016], [0.042, 0.91], [0.021, 0.931],
    [0.021, 0.98], [0.039, 0.996], [0.039, GRIP]]), iron],
    [lathe([[0.021, 0.943], [0.028, 0.948], [0.028, 0.96], [0.021, 0.965]]), brass]);
  return mergeVertices(casting(parts));
}

// The sill sits above the brick. Give it a soft, shallow shadow that
// narrows into the darker contact patches under the bolted feet.
function sillShade(shadows, x, z, turn, pitch = BAY) {
  const end = pitch / 2 - FOOT * 0.86;
  const contour = w => {
    const neck = 0.47 * w, shoulder = end - 0.21;
    return [[-end, -neck], [-shoulder, -w], [shoulder, -w], [end, -neck],
      [end, neck], [shoulder, w], [-shoulder, w], [-end, neck]];
  };
  shadows.patch(x, STREET, z, turn, [[contour(0.032), 0.34], [contour(0.1), 0.18],
    [contour(0.235), 0]], 0.002);
}

// Match the tight contact to the eight flats of the footplate.
// Let the wider shadow merge into the sill without a hard ring.
function footShade(shadows, x, z, turn, end) {
  const octagon = r => {
    const c = r * Math.tan(Math.PI / 8);
    return [[-c, -r], [c, -r], [r, -c], [r, c], [c, r], [-c, r], [-r, c], [-r, -c]];
  };
  shadows.patch(x, STREET, z, turn, [[octagon(FOOT), 0.84],
    [octagon(FOOT + 0.017), 0.53], [octagon(FOOT + 0.066), 0]], 0.003);
  shadows.disc(x, STREET, z, FOOT, end ? 0.25 : 0.19, 0.44, 16, 0.002);
}

// Keep the feet on the landward half of the existing quay stones.
// Meet the two inset lines at one shared post even on the sharp
// returns around the inlet. The bank runs west to east here.
function quayCorner(i) {
  const normal = j => {
    const [x, z] = shore[j], [u, v] = shore[j + 1];
    const len = Math.hypot(u - x, v - z);
    return [(v - z) / len, (x - u) / len];
  };
  const [a, b] = normal(i - 1), [c, d] = normal(i);
  const inset = 0.73 / (1 + a * c + b * d);
  return [shore[i][0] + inset * (a + c), shore[i][1] + inset * (b + d)];
}

function quayRails(shadows, colliders) {
  const posts = [], ends = [], panels = [];
  // Distribute complete bays between turns. Heavier finials mark
  // the ends and corners. Divide long runs into groups of about
  // six panels so no short final group crowds the next corner.
  function run(points) {
    for (let j = 1; j < points.length; j++) {
      const [x, z] = points[j - 1], [u, v] = points[j];
      const dx = u - x, dz = v - z, turn = Math.atan2(-dz, dx);
      const length = Math.hypot(dx, dz);
      const bays = Math.max(1, Math.round(length / BAY)), pitch = length / bays;
      const groups = Math.max(1, Math.round(bays / 6));
      const at = t => [x + dx * t, z + dz * t];
      const finials = new Set(Array.from({ length: groups + 1 }, (_, k) => Math.round(k * bays / groups)));
      for (let i = j === 1 ? 0 : 1; i <= bays; i++) {
        const [px, pz] = at(i / bays);
        const end = finials.has(i);
        (end ? ends : posts).push([px, pz, turn]);
        footShade(shadows, px, pz, turn, end);
        if (!i) continue;
        const [cx, cz] = at((i - 0.5) / bays);
        panels.push([cx, cz, turn, pitch / BAY]);
        sillShade(shadows, cx, cz, turn, pitch);
        // Match the rectangular footprint after stretching the bay.
        // Keep the narrow contact distinct from the higher sill's shade.
        const plate = pad => {
          const a = SHOE_WIDTH * pitch / (2 * BAY) + pad, b = SHOE_DEPTH / 2 + pad;
          return [[-a, -b], [a, -b], [a, b], [-a, b]];
        };
        shadows.patch(cx, STREET, cz, turn, [[plate(0), 0.79],
          [plate(0.018), 0.41], [plate(0.094), 0]], 0.003);
      }
      // Short boxes around the diagonal returns leave the adjacent
      // paving usable. Subdivide by drift across the dominant axis.
      const steps = Math.max(1, Math.ceil(Math.min(Math.abs(dx), Math.abs(dz)) / 0.29));
      for (let i = 0; i < steps; i++) {
        const [a, b] = at(i / steps), [c, d] = at((i + 1) / steps);
        colliders.push({ name: 'railing', minX: Math.min(a, c) - FOOT, maxX: Math.max(a, c) + FOOT,
          minZ: Math.min(b, d) - FOOT, maxZ: Math.max(b, d) + FOOT });
      }
    }
  }

  // Turn around the garden inlet and break at the gangway. Keep
  // both branches of the ferry landing clear of the last two runs.
  const along = (i, distance) => {
    const [x, z] = quayCorner(i), [u, v] = quayCorner(i + 1);
    const f = distance / Math.hypot(u - x, v - z);
    return [x + f * (u - x), z + f * (v - z)];
  };
  run([62, 63, 64, 65, 66].map(quayCorner));
  run([along(66, 8), quayCorner(67), quayCorner(68), quayCorner(69), quayCorner(70), along(70, 51)]);
  run([along(70, 70), quayCorner(71), quayCorner(72), along(72, 23)]);
  return { posts, ends, panels };
}

function granbyRails(shadows, colliders) {
  const posts = [], ends = [], panels = [];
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
      footShade(shadows, px, pz, turn, end);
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

  return { posts, ends, panels };
}

export function railingCastings() {
  const iron = lampIron().color, brass = lampBrass().color;
  // Bake a lighter rubbed edge into the same instanced metal batch.
  const metal = { iron, brass, edge: iron.clone().lerp(brass, 0.13) };
  return { finial: post(metal, true), shaft: post(metal, false), bowed: panel(metal), wave: panel(metal, true) };
}

export function buildWatersideRailings(shadows, section, { finial, shaft, bowed, wave }) {
  const group = new THREE.Group(), colliders = [];
  group.name = `Waterside railings: ${section}`;
  const granby = section === 'granby';
  const { posts, ends, panels } = granby ? granbyRails(shadows, colliders) : quayRails(shadows, colliders);
  const matrix = new THREE.Matrix4(), scale = new THREE.Vector3();
  for (const [geometry, points, name] of [
    [finial, ends, granby ? 'Waterside railing finials' : 'Marina finials'],
    [shaft, posts, granby ? 'Turned railing posts' : 'Quay stanchions'],
    [granby ? bowed : wave, panels, granby ? 'Bowed braces and round handrails' : 'Waterside wave railings'],
  ]) {
    const mesh = new THREE.InstancedMesh(geometry, walkMetal(), points.length);
    mesh.name = name;
    mesh.castShadow = mesh.receiveShadow = true;
    points.forEach(([x, z, turn, stretch = 1], i) => {
      matrix.makeRotationY(turn).scale(scale.set(stretch, 1, 1)).setPosition(x, STREET, z);
      mesh.setMatrixAt(i, matrix);
    });
    group.add(mesh);
  }
  return { group, colliders };
}
