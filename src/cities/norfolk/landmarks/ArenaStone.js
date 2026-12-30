import * as THREE from 'three';
import { casting } from './parts.js';

// The ledge below the flared collector is also the termination plane
// of both blades. Keep the sloping fascia clear across the bearings.
// Both blade heads meet one continuous bearing band. Set the
// narrow shadow course back behind its outside edge.
const headWidth = 1.91;
function blade(side, radius, bearing, slope) {
  const { root, tip, inner, outer, bottom, top, halfWidth } = bearing;
  const vertices = [], uv = [], colors = [], triangles = [];
  // Each head bears inside its own half-panel. Use the chord, not
  // the radial distance, so both edges seat on the same circle.
  const headAngle = Math.asin(tip / inner);
  const headZ = inner * Math.cos(headAngle);
  const length = Math.hypot(top - bottom, outer - headZ, tip - root);
  const mix = THREE.MathUtils.lerp;
  // The lower joint is inclined. Roll it out to a horizontal cut
  // at the ring, with a thin embedment in the underside of the ledge.
  const section = (t, fold, ridge) => {
    const w = mix(root, halfWidth, t) - bearing.waist * t * (1 - t);
    const angle = side * t * headAngle;
    const cos = Math.cos(angle), sin = Math.sin(angle);
    const x = side * mix(root, tip, t);
    const z = mix(outer, headZ, t) - radius;
    const cut = mix(0.035, 0.055, t);
    const point = (u, v) => {
      return [x + u * cos + v * sin, mix(bottom + slope * v, top, t), z + v * cos - u * sin];
    };

    // Fan a wide face out from the pin. On the reverse, two deep
    // arrises draw together into a narrow keel, leaving a sharp
    // triangular return visible against the glass from the plaza.
    const back = mix(bearing.depth, 0.64, t) + 0.96 * fold;
    const front = mix(bearing.depth, 0.68, t);
    const keel = (w - cut) * (1 - 0.93 * fold);
    const cheek = back * (1 - 0.88 * fold);
    // A projecting spine divides the sunlit outer plane from the steep
    // inner return. Flatten both folds into the pin and the bearing.
    const inside = front - 0.54 * fold, outside = front - 0.2 * fold;
    const left = side > 0 ? inside : outside, right = side > 0 ? outside : inside;
    return [point(-keel, -back), point(keel, -back),
      point(w, cut - cheek), point(w, right - cut), point(w - cut, right),
      point(side * ridge * (w - cut), front + 0.65 * fold), point(cut - w, left),
      point(-w, left - cut), point(-w, cut - cheek)];
  };
  // Sweep the crest from the inner edge of the pin across the
  // blade as the deep waist flattens into the broad bearing.
  // Height fraction, fold depth, lateral crest fraction, exposure.
  const stations = [[0, 0, -0.54, 0.76], [0.035, 0.16, -0.51, 1.07],
    [0.2, 0.62, -0.38, 1.15], [0.42, 0.94, -0.18, 1.2],
    [0.66, 1, 0.04, 1.22], [0.84, 0.78, 0.19, 1.16],
    [0.94, 0.39, 0.26, 1.1], [0.982, 0.12, 0.29, 0.93], [1, 0, 0.3, 0.51]];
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
      const shade = i === 0 ? 0.4 : i === 1 || i === 8 ? 0.67 : i === 2 || i === 7 ? 0.54
        : i === inside ? 0.63 : 1;
      const light = value * shade;
      const blue = light * (0.97 + 0.22 * (1 - shade));
      for (let j = 0; j < 2; j++) colors.push(light, light, blue);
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
const foot = [[0.65, -3.42], [1.19, -2.81], [1.34, -1.84],
  [1.29, -0.96], [1.05, -0.21], [0.76, 1.39], [0.68, 1.55]];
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
  const toe = level(0.38, 1);
  const along = (i, t) => toe[i].map((v, k) => THREE.MathUtils.lerp(v, neck[i][k], t));
  // The outside toe climbs in one plane. Fold the two shoulders
  // back independently to carry the inside edges of the fork.
  const knee = mirror([along(0, 0.5), [0.93, 1.23, -2.74],
    [1.04, 1.37, -2.04], [0.92, 1.46, -1.48], [0.73, 1.57, -0.84],
    along(5, 0.45), along(6, 0.45)]);
  const courses = [[level(0, 0.96), 0.21], [level(0.055, 1), 0.43],
    [toe, 0.7], [toe, 1.04], [knee, 1.16], [neck, 0.92]];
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
  const heel = [2.32, 1.02, 1.48, 0, -1.88, 0.86, 0.035];
  const neck = heel.slice();
  const rise = 0.06;
  neck[0] += rise;
  neck[4] -= heel[5] * rise;
  const stone = [shoe(heel)];
  const joints = [casting([heel, neck], neck[6])];
  // Centre the two seats at the quarter points. Leave
  // visible soffit between the heads over each entrance.
  // Share the pin and head dimensions with the gallery reflections.
  const bearing = { bottom: neck[0], top: soffit + 0.04, inner: seat, outer: radius + neck[4],
    root: neck[1] / 4, depth: neck[2] / 2, tip: seat * Math.sin(step / 4),
    halfWidth: headWidth, waist: 0.84, step };
  for (const side of [-1, 1]) {
    stone.push(blade(side, radius, bearing, neck[5]));
  }
  return { stone, joints, bearing };
}

// A complete curved unit with a projecting drip, a battered face and
// returns into the joint. Bend a straight extrusion around the drum.
export function rimPanel(radius, beam, lip, soffit, rim, span) {
  const h = rim - soffit;
  // The section in Segal & Adriaenssens, fig. 13, has a narrow
  // horizontal bearing and a long inclined face below the gutter.
  // Return to the drum behind the shoe instead of spanning the
  // entire overhang with a horizontal soffit.
  const edge = lip - radius;
  const seat = beam - radius;
  // Turn the ring up into a deep V gutter. The inner bank meets
  // the dome below the raised nose, leaving the trough open to sky.
  const outline = [[0, 0.055], [seat - 1.46, 0.055], [seat - 1.41, 0],
    [seat + 0.05, 0], [seat + 0.13, 0.075], [seat + 0.13, 0.15],
    [seat + 0.21, 0.15], [seat + 0.26, 0.11],
    [edge - 0.34, h - 0.84], [edge - 0.3, h - 0.72],
    [edge - 0.06, h - 0.72], [edge, h - 0.66], [edge, h - 0.1],
    [edge - 0.35, h - 0.1], [edge - 0.87, h - 0.96],
    [seat - 0.28, h - 0.96], [0, 0.67]];
  const face = new THREE.Shape(outline.map(([r, y]) => new THREE.Vector2(r, y)));
  const length = (lip - 0.3) * span - 0.025;
  const g = new THREE.ExtrudeGeometry(face, { depth: length, steps: 10, bevelEnabled: false });
  const { position, normal, uv } = g.attributes;
  const tone = [];
  for (let i = 0; i < position.count; i++) {
    const r = radius + position.getX(i), y = position.getY(i);
    const u = position.getZ(i) - length / 2;
    const a = -u / (lip - 0.3);
    const sin = Math.sin(a), cos = Math.cos(a);
    // A level edge runs right across the Vs. Rotate the original
    // extrusion normals with the face to keep the drip edge sharp.
    position.setXYZ(i, r * sin, soffit + y, r * cos);
    const radial = normal.getX(i), along = normal.getZ(i);
    normal.setXYZ(i, radial * sin - along * cos, normal.getY(i), radial * cos + along * sin);
    const contact = 1 - THREE.MathUtils.smoothstep(Math.abs(u), headWidth, headWidth + 0.69);
    const rise = THREE.MathUtils.smoothstep(y, 0.1, h - 0.18);
    // The rim projects over the inclined bank. Keep the underside
    // in shade all the way around, including above the fork heads.
    const fascia = radial > 0.96 && r > lip - 0.1;
    const light = Math.abs(along) > 0.9 ? 0.42 : fascia ? 1.22
      : y < 0.04 ? 0.65 - 0.38 * contact
        : normal.getY(i) < -0.9 ? 0.33 : 0.41 + 0.34 * rise;
    uv.setXY(i, u / 4, (y + r - radius) / 8);
    tone.push(light, light, light * (1 - 0.06 * rise));
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(tone, 3));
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
