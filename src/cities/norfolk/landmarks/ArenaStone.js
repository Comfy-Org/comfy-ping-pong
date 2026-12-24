import * as THREE from 'three';
import { casting } from './parts.js';

// The narrow joint is inclined, while the seat under the gutter is
// splayed to follow the flared beam. The long fold migrates from the
// inside of each blade to its outside as the section opens out.
function blade(side, radius, bearing, slope) {
  const { root, tip, inner, outer, bottom, top, halfWidth, step } = bearing;
  const vertices = [], uv = [], colors = [], triangles = [];
  const length = Math.hypot(top - bottom, outer - inner, tip - root);
  const mix = THREE.MathUtils.lerp;
  const section = (t, ridge, depth) => {
    const w = mix(root, halfWidth, t) - bearing.waist * t * (1 - t);
    const angle = side * t * step / 4;
    const cos = Math.cos(angle), sin = Math.sin(angle);
    const x = side * mix(root, tip, t);
    const z = mix(outer, inner * Math.cos(step / 4), t) - radius;
    const y = mix(bottom, top, t);
    // Start with the exact inclined pin section. Spread the two
    // arrises out to a deep, nearly horizontal seat at the collector.
    const cut = mix(0.055, 0.088, t);
    const back = mix(bearing.depth, 0.84, t);
    const front = mix(bearing.depth, 0.69, t);
    const point = (u, v) => [x + u * cos + v * sin, y + mix(slope, 0.23, t) * v, z + v * cos - u * sin];
    // Two planes meet along a diagonal running from the cleft of
    // the shoe to the outside of the head. Recess the inner edge
    // more steeply, keeping the outside silhouette almost straight.
    const left = front - depth * (side > 0 ? 1 : 0.42);
    const right = front - depth * (side > 0 ? 0.42 : 1);
    return [point(cut - w, -back), point(w - cut, -back),
      point(w, cut - back), point(w, right - cut), point(w - cut, right),
      point(side * ridge * (w - cut), front + 0.43 * depth), point(cut - w, left),
      point(-w, left - cut), point(-w, cut - back)];
  };
  // Start at the pin with a narrow spine. Unfold it into a broad
  // triangular front plane, nearly flat where it meets the fascia.
  // The back remains deep enough to bear against the inner soffit.
  const stations = [[0, -0.94, 0, 0.61], [0.035, -0.88, 0.047, 0.86],
    [0.19, -0.56, 0.18, 0.99], [0.43, -0.09, 0.27, 1],
    [0.71, 0.43, 0.19, 0.97], [0.91, 0.81, 0.081, 0.87],
    [0.973, 0.92, 0.026, 0.67], [1, 0.94, 0, 0.46]];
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
      const light = value * (i === 0 ? 0.51 : i === 2 || i === 7 ? 0.74 : i === inside ? 0.7 : 1);
      colors.push(light, light, light, light, light, light);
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
const foot = [[0.57, -3.48], [1.24, -2.89], [1.24, -1.03],
  [1.08, -0.82], [0.55, -0.57], [0.32, 1.54], [0.24, 1.61]];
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
  // Carry the narrow central buttress all the way to the toe.
  // The side wings stop short, leaving a long diagonal arris on
  // each side of the ramp instead of one pyramidal base.
  const sole = level(0.075, 1), shoulder = level(0.27, 1);
  const knee = mirror([[0.52, 1.06, -2.62], [0.92, 1.14, -2.33],
    [0.92, 1.25, -1.18], [0.82, 1.31, -1.04], [0.51, 1.43, -0.89],
    [0.41, 1.54, 0.32], [0.32, 1.57, 0.39]]);
  course(level(0, 0.96), sole, 0.21, 0.38);
  course(sole, shoulder, 0.51, 0.75);
  course(shoulder, knee, 0.89, 1);
  course(knee, neck, 1, 0.78);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  g.computeVertexNormals();
  return g;
}

export function buttress(radius, seat, soffit, step) {
  // The inclined joint sits high on the swept foot. Its outward tip
  // stays on the original plinth, leaving the clear plaza arc intact.
  const heel = [2.67, 1.06, 1.28, 0, -1.47, 0.89, 0.055];
  const neck = [2.72, 1.06, 1.28, 0, -1.52, 0.89, 0.055];
  const stone = [shoe(heel)];
  const joints = [casting([heel, neck], 0.055)];
  // Reuse the pin and head dimensions in the gallery reflections.
  const bearing = { bottom: neck[0], top: soffit + 0.52, inner: seat, outer: radius + neck[4],
    root: neck[1] / 4, depth: neck[2] / 2, tip: seat * Math.sin(step / 4), halfWidth: 1.46, waist: 0.21, step };
  for (const side of [-1, 1]) {
    stone.push(blade(side, radius, bearing, neck[5]));
  }
  return { stone, joints, bearing };
}

// A complete curved unit with a projecting drip, a battered face and
// returns into the joint. Bend a straight extrusion around the drum.
export function rimPanel(radius, soffit, rim, span) {
  const h = rim - soffit;
  // A recessed joint separates the landing for the fork from the
  // tall outward-canted fascia. Close the section behind the gutter.
  // The broad sloping collector turns into a thin, projected lip.
  // Let the blade heads die into the soffit behind the lower arris.
  const outline = [[0.24, 0], [1.62, 0], [2.03, 0.1], [2.25, 0.22],
    [2.25, 0.3], [2.16, 0.31], [2.16, 0.39], [2.34, 0.39],
    [2.49, 0.49], [2.72, 0.83], [3.01, h - 0.19], [3.18, h - 0.1],
    [3.18, h + 0.04], [2.93, h + 0.04], [2.59, h - 0.31], [0.24, 0.65]];
  const face = new THREE.Shape(outline.map(([r, y]) => new THREE.Vector2(r, y)));
  const length = (radius + 2.1) * span - 0.051;
  const g = new THREE.ExtrudeGeometry(face, { depth: length, steps: 6, bevelEnabled: false });
  const { position, uv } = g.attributes;
  const tone = [];
  for (let i = 0; i < position.count; i++) {
    const r = radius + position.getX(i), y = position.getY(i);
    const u = position.getZ(i) - length / 2;
    const a = -u / (radius + 2.1);
    position.setXYZ(i, r * Math.sin(a), soffit + y, r * Math.cos(a));
    // Unroll the underside as well as the sloping face.
    uv.setXY(i, u / 4, (y + r - radius) / 8);
    const value = (Math.abs(u) > length / 2 - 0.01 ? 0.91 : 1) *
      (y < 0.31 ? 0.51 : y <= 0.4 ? 0.22 : y > h - 0.12 ? 1 : 0.58 + 0.25 * y / h);
    tone.push(value, value, value);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(tone, 3));
  g.computeVertexNormals();
  return g;
}

// A flush perimeter of sawn stone under each shoe. The shadow caulk
// follows the clipped corners and meets the brick at plaza level.
export function padStone({ apron, joints }, x, z, turn, shadows) {
  // Follow the notched toe and leave the paving visible beside it.
  // The first transparent contour skips the concave centre of the pad.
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
