import * as THREE from 'three';
import { casting } from './parts.js';

// The narrow joint is inclined, while the seat under the gutter is
// splayed to follow the flared beam. The long fold migrates from the
// inside of each blade to its outside as the section opens out.
function blade(side, radius, bearing, slope) {
  const { root, tip, inner, outer, bottom, top, halfWidth } = bearing;
  const vertices = [], uv = [], colors = [], triangles = [];
  // Each head bears inside its own half-panel. Use the chord, not
  // the radial distance, so both edges seat on the same circle.
  const headAngle = Math.asin(tip / inner);
  const headZ = inner * Math.cos(headAngle);
  const length = Math.hypot(top - bottom, outer - headZ, tip - root);
  const mix = THREE.MathUtils.lerp;
  const section = (t, ridge, depth) => {
    const w = mix(root, halfWidth, t) - bearing.waist * t * (1 - t);
    const angle = side * t * headAngle;
    const cos = Math.cos(angle), sin = Math.sin(angle);
    const x = side * mix(root, tip, t);
    const z = mix(outer, headZ, t) - radius;
    const y = mix(bottom, top, t);
    // Start with the exact inclined pin section. Spread the two
    // arrises out to a deep, nearly horizontal seat at the collector.
    const cut = mix(0.035, 0.065, t);
    const back = mix(bearing.depth, 0.83, t) + 0.69 * depth;
    const front = mix(bearing.depth, 0.7, t) + 0.16 * depth;
    const point = (u, v) => [x + u * cos + v * sin, y + mix(slope, 0.09, t) * v, z + v * cos - u * sin];
    // The section goes from a rectangular pin to a folded kite and
    // back to a broad flat bearing. Pull the rear arrises together
    // under the blade, retaining the full depth down its spine.
    const keel = w - cut - 1.43 * depth * w;
    const cheek = back * (1 - 1.55 * depth);
    const inside = front - 1.26 * depth, outside = front - 0.12 * depth;
    const left = side > 0 ? inside : outside, right = side > 0 ? outside : inside;
    return [point(-keel, -back), point(keel, -back),
      point(w, cut - cheek), point(w, right - cut), point(w - cut, right),
      point(side * ridge * (w - cut), front + 0.68 * depth), point(cut - w, left),
      point(-w, left - cut), point(-w, cut - cheek)];
  };
  // Turn the fold gradually across the face. The long, sunlit plane
  // fans out from the pin and runs flush into the underside of the lip.
  const stations = [[0, -0.92, 0, 0.8], [0.035, -0.9, 0.031, 1.04],
    [0.18, -0.78, 0.21, 1.19], [0.39, -0.57, 0.35, 1.22],
    [0.63, -0.38, 0.4, 1.24], [0.81, -0.19, 0.31, 1.18],
    [0.92, 0.02, 0.17, 1.04], [0.975, 0.35, 0.025, 0.89], [1, 0.64, 0, 0.48]];
  const loops = stations.map(args => section(...args));
  // Share normals along each ruled face, keeping a sharp crease where
  // adjacent faces meet. The foot matches the bevel on the pin.
  for (let i = 0; i < loops[0].length; i++) {
    for (let row = 0; row < loops.length; row++) {
      const ring = loops[row], a = ring[i], b = ring[(i + 1) % ring.length];
      const k = vertices.length / 3;
      vertices.push(...a, ...b);
      const [t, , , value] = stations[row];
      const span = Math.hypot(...a.map((v, j) => v - b[j])) / 8;
      // Keep the form boards aligned across the moving fold. A separate
      // centred UV on each facet would fan the grain from both edges.
      const centre = side * mix(root, tip, t);
      if (i === 4 || i === 5) uv.push((a[0] - centre) / 4, length * t / 8,
        (b[0] - centre) / 4, length * t / 8);
      else uv.push(-span, length * t / 8, span, length * t / 8);
      const inside = side > 0 ? 5 : 4;
      const light = value * (i === 0 ? 0.46 : i === 2 || i === 7 ? 0.67 : i === inside ? 0.76 : 1);
      for (let j = 0; j < 2; j++) colors.push(0.95 * light, light, 1.09 * light);
      if (row) triangles.push(k - 2, k, k + 1, k - 2, k + 1, k - 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setIndex(triangles);
  g.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  g.computeVertexNormals();
  return g.toNonIndexed();
}

// One half in plan, from the gallery out to the plaza.
const foot = [[0.66, -3.42], [1.18, -2.92], [1.24, -1.06],
  [1.2, -0.64], [1.04, -0.22], [0.63, 1.31], [0.47, 1.55]];
const mirror = half => [...half, ...half.slice().reverse().map(([x, ...rest]) => [-x, ...rest])];
const pad = mirror(foot);

// The inclined bearing spreads into a central ramp and two shorter
// wings. Match each crease to a point on the pin so the stepped toe
// and the back of the shoe are a single closed skirt.
function shoe(pin) {
  const [y, width, depth, , z, slope, bevel] = pin;
  const w = width / 2, d = depth / 2;
  const head = [[w - bevel, -d], [w, bevel - d], [w, 0],
    [w, d * 0.56], [w, d * 0.8], [w, d - bevel], [w - bevel, d]];
  const neck = mirror(head).map(([x, v]) => [x, y + slope * v, z + v]);
  const level = (h, scale) => pad.map(([x, v]) => [x * scale, h, (v + 1) * scale - 1]);
  const vertices = [], uv = [], colors = [];
  function course(lo, hi, low, high) {
    for (let i = 0; i < lo.length; i++) {
      const j = (i + 1) % lo.length;
      const span = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]) / 8;
      const base = span(lo[i], lo[j]), top = span(hi[i], hi[j]);
      const rise = Math.hypot(...lo[i].map((v, k) => v - hi[i][k])) / 8;
      vertices.push(...lo[i], ...hi[i], ...hi[j], ...lo[i], ...hi[j], ...lo[j]);
      uv.push(-base, 0, -top, rise, top, rise, -base, 0, top, rise, base, 0);
      for (const t of [low, high, high, low, high, low]) colors.push(t, t, t);
    }
  }
  // Run the central ramp right down to the toe. Set the shoulders
  // back from it to cut the two triangular folds into the shoe.
  const sole = level(0.055, 1), shoulder = level(0.14, 1);
  const knee = mirror([[0.48, 0.95, -2.92], [0.79, 1.01, -2.56],
    [0.92, 1.1, -1.56], [0.74, 1.22, -1.24], [0.56, 1.31, -0.92],
    [0.46, 1.34, -0.31], [0.21, 1.35, 0.25]]);
  course(level(0, 0.96), sole, 0.21, 0.38);
  course(sole, shoulder, 0.34, 0.49);
  course(shoulder, knee, 1.03, 1.13);
  course(knee, neck, 1.13, 0.92);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  g.computeVertexNormals();
  return g;
}

export function buttress(radius, seat, soffit, step) {
  // The pin sits above the splayed knee. Offset the upper plate
  // along the joint normal, keeping the toe on its original pad.
  const heel = [2.54, 0.83, 1.02, 0, -1.63, 0.64, 0.035];
  const neck = [2.595, 0.83, 1.02, 0, -1.68, 0.64, 0.035];
  const stone = [shoe(heel)];
  const joints = [casting([heel, neck], neck[6])];
  // Centre the two seats just outside the quarter points. Leave
  // visible soffit between the heads over each entrance.
  // Share the pin and head dimensions with the gallery reflections.
  const bearing = { bottom: neck[0], top: soffit + 0.52, inner: seat, outer: radius + neck[4],
    root: neck[1] / 4, depth: neck[2] / 2, tip: seat * Math.sin(step * 0.27),
    halfWidth: 1.62, waist: 0.36, step };
  for (const side of [-1, 1]) {
    stone.push(blade(side, radius, bearing, neck[5]));
  }
  return { stone, joints, bearing };
}

// A complete curved unit with a projecting drip, a battered face and
// returns into the joint. Bend a straight extrusion around the drum.
export function rimPanel(radius, lip, soffit, rim, span) {
  const h = rim - soffit;
  // The low seat runs out past the head of the fork. The fascia
  // sweeps up and out from a recessed drip to the pale rolled cap.
  const edge = lip - radius;
  const outline = [[0.24, 0], [1.83, 0], [1.98, 0.04], [2.06, 0.11],
    [2.06, 0.18], [2, 0.21], [2, 0.27], [2.13, 0.27],
    [edge - 0.54, 0.34], [edge - 0.31, 0.41], [edge - 0.17, 0.54],
    [edge - 0.095, 0.68], [edge - 0.075, 0.8], [edge - 0.065, h - 0.105], [edge - 0.28, h - 0.105],
    [edge - 0.83, h - 0.4], [0.24, 0.69]];
  const face = new THREE.Shape(outline.map(([r, y]) => new THREE.Vector2(r, y)));
  const length = (radius + 2.1) * span - 0.025;
  const g = new THREE.ExtrudeGeometry(face, { depth: length, steps: 10, bevelEnabled: false });
  const { position, uv } = g.attributes;
  const tone = [];
  for (let i = 0; i < position.count; i++) {
    const r = radius + position.getX(i), y = position.getY(i);
    const u = position.getZ(i) - length / 2;
    const a = -u / (radius + 2.1);
    position.setXYZ(i, r * Math.sin(a), soffit + y, r * Math.cos(a));
    // Unroll the underside as well as the sloping face.
    uv.setXY(i, u / 4, (y + r - radius) / 8);
    // The exposed aggregate on the outer sweep catches warmer light
    // than the board-formed soffit in the shadow of the lip.
    const warmth = THREE.MathUtils.smoothstep(r - radius, 2.09, 2.7);
    const light = (Math.abs(u) > length / 2 - 0.01 ? 0.89 : 1) *
      (y < 0.17 ? 0.77 : y <= 0.27 ? 0.35 : 0.84 + 0.48 * y / h);
    tone.push(light * (1 + 0.08 * warmth), light * (1 - 0.08 * warmth), light * (1 - 0.24 * warmth));
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(tone, 3));
  g.computeVertexNormals();
  return g;
}

// A flush perimeter of sawn stone under each shoe. The shadow caulk
// follows the clipped corners and meets the brick at plaza level.
export function padStone({ apron, joints }, x, z, turn, shadows) {
  // Keep the contact shade tight to the splayed toe.
  const edge = d => pad.map(([u, v]) =>
    [u + Math.sign(u) * d, v + 0.95 + (v + 0.95) * d / 2]);
  shadows.patch(x, 0, z, turn, [[edge(-0.1), 0], [edge(-0.035), 0.81],
    [edge(0.09), 0.48], [edge(0.42), 0]], 0.004);
  shadows.pad(x, 0, z, 1.64, 3.95, turn, 1.65, 0.4);
  const c = Math.cos(turn), s = Math.sin(turn);
  const outline = [[-1.05, -2.7], [1.05, -2.7], [1.58, -2.17], [1.58, 2.17],
    [1.05, 2.7], [-1.05, 2.7], [-1.58, 2.17], [-1.58, -2.17]]
    .map(([u, v]) => [x + c * u + s * v, z - s * u + c * v]);
  apron.shape(outline);
  joints.ribbon([...outline, outline[0]], 0.024, false);
}
