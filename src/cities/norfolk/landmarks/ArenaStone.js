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
    const back = mix(bearing.depth, 0.71, t) + 1.42 * depth;
    const front = mix(bearing.depth, 0.81, t);
    const point = (u, v) => [x + u * cos + v * sin, y + mix(slope, 0.09, t) * v, z + v * cos - u * sin];
    // The section goes from a rectangular pin to a folded kite and
    // back to a broad flat bearing. Pull the rear arrises together
    // under the blade, retaining the full depth down its spine.
    const keel = w - cut - 2.98 * depth * w;
    const cheek = back * (1 - 1.55 * depth);
    const inside = front - 1.41 * depth, outside = front - 0.18 * depth;
    const left = side > 0 ? inside : outside, right = side > 0 ? outside : inside;
    return [point(-keel, -back), point(keel, -back),
      point(w, cut - cheek), point(w, right - cut), point(w - cut, right),
      point(side * ridge * (w - cut), front + 0.53 * depth), point(cut - w, left),
      point(-w, left - cut), point(-w, cut - cheek)];
  };
  // Turn the fold gradually across the face. The long, sunlit plane
  // fans out from the pin and runs flush into the underside of the lip.
  const stations = [[0, -0.91, 0, 0.71], [0.035, -0.88, 0.024, 1.07],
    [0.18, -0.81, 0.15, 1.13], [0.39, -0.69, 0.23, 1.14],
    [0.63, -0.46, 0.26, 1.16], [0.81, -0.16, 0.21, 1.09],
    [0.92, 0.12, 0.11, 0.94], [0.975, 0.35, 0.025, 0.68], [1, 0.49, 0, 0.48]];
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
      const light = value * (i === 0 ? 0.46 : i === 2 || i === 7 ? 0.67 : i === inside ? 0.89 : 1);
      for (let j = 0; j < 2; j++) colors.push(light, 1.015 * light, 1.045 * light);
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
const foot = [[0.49, -3.42], [1.13, -2.71], [1.21, -1.64],
  [1.12, -0.96], [0.79, -0.54], [0.46, 1.39], [0.38, 1.55]];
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
  // Follow each corner up the rake so the board grain continues
  // through the folds. Keep the long, front face planar up to the pin.
  const toe = level(0.28, 1);
  const along = (i, t) => toe[i].map((v, k) => THREE.MathUtils.lerp(v, neck[i][k], t));
  const knee = mirror([along(0, 0.36), [0.91, 0.77, -2.47],
    [1.01, 0.91, -1.66], [0.82, 0.91, -1.19], [0.55, 0.96, -0.86],
    along(5, 0.36), along(6, 0.36)]);
  const courses = [[level(0, 0.96), 0.21], [level(0.055, 1), 0.38],
    [toe, 0.52], [toe, 1.03], [knee, 1.13], [neck, 0.84]];
  for (let i = 0; i < pad.length; i++) {
    const j = (i + 1) % pad.length;
    let run = 0;
    for (let k = 1; k < courses.length; k++) {
      const [lo, low] = courses[k - 1], [hi, high] = courses[k];
      if (lo === hi) continue; // change of finish at the plinth
      const span = ring => Math.hypot(ring[i][0] - ring[j][0], ring[i][2] - ring[j][2]) / 8;
      const base = span(lo), top = span(hi);
      const end = run + Math.hypot(...lo[i].map((v, axis) => v - hi[i][axis])) / 8;
      vertices.push(...lo[i], ...hi[i], ...hi[j], ...lo[i], ...hi[j], ...lo[j]);
      uv.push(-base, run, -top, end, top, end, -base, run, top, end, base, run);
      for (const t of [low, high, high, low, high, low]) colors.push(t, t, t);
      run = end;
    }
  }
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
  const heel = [2.78, 0.98, 1.16, 0, -1.95, 0.64, 0.035];
  const neck = [2.85, 0.98, 1.16, 0, -1.995, 0.64, 0.035];
  const stone = [shoe(heel)];
  const joints = [casting([heel, neck], neck[6])];
  // Centre the two seats at the quarter points. Leave
  // visible soffit between the heads over each entrance.
  // Share the pin and head dimensions with the gallery reflections.
  const bearing = { bottom: neck[0], top: soffit + 0.52, inner: seat, outer: radius + neck[4],
    root: neck[1] / 4, depth: neck[2] / 2, tip: seat * Math.sin(step / 4),
    halfWidth: 1.39, waist: 0.28, step };
  for (const side of [-1, 1]) {
    stone.push(blade(side, radius, bearing, neck[5]));
  }
  return { stone, joints, bearing };
}

// A complete curved unit with a projecting drip, a battered face and
// returns into the joint. Bend a straight extrusion around the drum.
export function rimPanel(radius, lip, soffit, rim, span) {
  const h = rim - soffit;
  // The section in Segal & Adriaenssens, fig. 13, has a narrow
  // horizontal bearing and a long inclined face below the gutter.
  // Return to the drum behind the shoe instead of spanning the
  // entire overhang with a horizontal soffit.
  const edge = lip - radius;
  const heel = edge - 2.81, seat = edge - 1.51;
  const outline = [[0, 0], [heel, 0], [heel + 0.16, -0.17], [seat - 0.06, -0.17],
    [seat, -0.12], [seat + 0.12, -0.015], [seat + 0.11, 0.055],
    [seat + 0.2, 0.055], [edge - 0.12, h - 0.18], [edge - 0.065, h - 0.105],
    [edge - 0.41, h - 0.105], [edge - 0.62, h - 0.41], [edge - 2.36, h - 0.41], [0, 0.67]];
  const face = new THREE.Shape(outline.map(([r, y]) => new THREE.Vector2(r, y)));
  const length = (lip - 0.3) * span - 0.025;
  const g = new THREE.ExtrudeGeometry(face, { depth: length, steps: 10, bevelEnabled: false });
  const { position, uv } = g.attributes;
  const tone = [];
  for (let i = 0; i < position.count; i++) {
    const r = radius + position.getX(i), y = position.getY(i);
    const u = position.getZ(i) - length / 2;
    const a = -u / (lip - 0.3);
    position.setXYZ(i, r * Math.sin(a), soffit + y, r * Math.cos(a));
    // Run the board impressions up the batter, with a continuous
    // dark undercut over the bearing. Shade just the joint returns.
    const rise = THREE.MathUtils.smoothstep(y, 0.055, h - 0.18);
    const joint = Math.abs(u) > length / 2 - 0.01;
    const light = (joint ? 0.74 : 1) * (y < 0 ? 0.66 : y <= 0.055 ? 0.35 : 0.83 + 0.45 * rise);
    uv.setXY(i, u / 4, (y + r - radius) / 8);
    tone.push(light, light * (1 - 0.05 * rise), light * (1 - 0.15 * rise));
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
  const at = ([u, v]) => [x + c * u + s * v, z - s * u + c * v];
  const outline = mirror([[1.05, -2.7], [1.58, -2.17], [1.58, 2.17], [1.05, 2.7]]).map(at);
  apron.shape(outline);
  joints.ribbon([...outline, outline[0]], 0.024, false);
  // A narrow mitred border surrounds the cut flags. Carry the cuts
  // from the creases of the splayed shoe to the inside of the border.
  const border = mirror([[0.99, -2.56], [1.44, -2.11], [1.44, 2.11], [0.99, 2.56]]).map(at);
  joints.ribbon([...border, border[0]], 0.018, false);
  const seal = edge(0.026).map(at);
  joints.ribbon([...seal, seal[0]], 0.035, false);
  for (const side of [-1, 1]) {
    for (const [index, u, v] of [[0, 0.99, -2.56], [1, 1.44, -1.76],
      [3, 1.44, -0.01], [4, 1.44, 1.05], [5, 1.44, 2.11]]) {
      const [a, b] = foot[index];
      joints.ribbon([at([side * a, b + 0.95]), at([side * u, v])], 0.016, false);
    }
  }
}
