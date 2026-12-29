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
  // Project the boards onto the inclined span. A common axis on
  // both sides of the fold keeps the seams straight as it widens.
  const pin = new THREE.Vector3(side * root, bottom, outer - radius);
  const along = new THREE.Vector3(side * (tip - root), top - bottom, headZ - outer).normalize();
  const depthAxis = new THREE.Vector3(0, -along.z, along.y).normalize();
  const across = new THREE.Vector3().crossVectors(along, depthAxis);
  const offset = new THREE.Vector3();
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
    const back = mix(bearing.depth, 0.83, t) + 1.12 * depth;
    const front = mix(bearing.depth, 0.74, t);
    const point = (u, v) => [x + u * cos + v * sin, y + mix(slope, 0.09, t) * v, z + v * cos - u * sin];
    // The section goes from a rectangular pin to a folded kite and
    // back to a broad flat bearing. Pull the rear arrises together
    // under the blade, retaining the full depth down its spine.
    const keel = w - cut - 2.44 * depth * w;
    const cheek = back * (1 - 1.55 * depth);
    const inside = front - 0.82 * depth, outside = front - 0.14 * depth;
    const left = side > 0 ? inside : outside, right = side > 0 ? outside : inside;
    return [point(-keel, -back), point(keel, -back),
      point(w, cut - cheek), point(w, right - cut), point(w - cut, right),
      point(side * ridge * (w - cut), front + 0.47 * depth), point(cut - w, left),
      point(-w, left - cut), point(-w, cut - cheek)];
  };
  // Turn the fold gradually across the face. The long, sunlit plane
  // fans out from the pin and runs flush into the underside of the lip.
  const stations = [[0, -0.91, 0, 0.71], [0.035, -0.88, 0.024, 1.07],
    [0.18, -0.72, 0.15, 1.22], [0.39, -0.48, 0.23, 1.28],
    [0.63, -0.14, 0.26, 1.32], [0.81, 0.19, 0.21, 1.28],
    [0.92, 0.44, 0.11, 1.17], [0.975, 0.59, 0.025, 0.89], [1, 0.64, 0, 0.48]];
  const loops = stations.map(args => section(...args));
  // Share normals along each ruled face, keeping a sharp crease where
  // adjacent faces meet. The foot matches the bevel on the pin.
  for (let i = 0; i < loops[0].length; i++) {
    // Turn the form onto the cheeks without shifting the cross
    // joints around the bevels. Sixteen narrow boards to a repeat.
    const axis = i === 0 || i === 4 || i === 5 ? across : depthAxis;
    for (let row = 0; row < loops.length; row++) {
      const ring = loops[row], a = ring[i], b = ring[(i + 1) % ring.length];
      const k = vertices.length / 3;
      vertices.push(...a, ...b);
      const value = stations[row][3];
      for (const point of [a, b]) {
        offset.fromArray(point).sub(pin);
        uv.push(offset.dot(axis) / 2.24, offset.dot(along) / 4.8);
      }
      const inside = side > 0 ? 5 : 4;
      const light = value * (i === 0 ? 0.46 : i === 2 || i === 7 ? 0.67 : i === inside ? 0.89 : 1);
      for (let j = 0; j < 2; j++) colors.push(light, light, 1.02 * light);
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
  // Measure the board grain up each slope, including the reverse
  // rake at the back. Mirror the folds on opposite wings.
  function face(a, b, c, d, low, high, flip = false) {
    const span = (u, v) => Math.hypot(u[0] - v[0], u[1] - v[1], u[2] - v[2]) / 8;
    const base = span(a, b), top = span(d, c);
    const points = [a, b, c, d], across = [-base, base, top, -top];
    const rise = [0, 0, span(b, c), span(a, d)];
    for (const i of flip ? [0, 3, 1, 1, 3, 2] : [0, 3, 2, 0, 2, 1]) {
      vertices.push(...points[i]);
      uv.push(across[i], rise[i]);
      const t = i < 2 ? low : high;
      colors.push(t, t, t);
    }
  }
  function course(lo, hi, low, high, openBack = false) {
    for (let i = 0; i < lo.length; i++) {
      const j = (i + 1) % lo.length;
      if (openBack && j === 0) continue;
      face(lo[i], lo[j], hi[j], hi[i], low, high, i >= foot.length);
    }
  }

  // A straight plinth stands proud of a narrow bedding joint. The
  // small dark recess in the gallery face is cut into the plinth.
  const base = level(0.038, 0.987), sole = level(0.058, 1);
  const lip = level(0.292, 1), shoulder = level(0.31, 0.987);
  course(level(0, 0.987), base, 0.23, 0.36);
  course(base, sole, 0.54, 0.74);
  course(sole, lip, 0.76, 0.94, true);
  course(lip, shoulder, 1, 1.12);
  const frame = [sole.at(-1), sole[0], lip[0], lip.at(-1)];
  const opening = (half, bottom, top, inset) => [[-half, bottom], [half, bottom],
    [half, top], [-half, top]].map(([x, y]) => [x, y, foot[0][1] + inset]);
  const mouth = opening(0.306, 0.082, 0.265, 0);
  const back = opening(0.284, 0.098, 0.25, 0.082);
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    face(frame[i], frame[j], mouth[j], mouth[i], 0.84, 0.79);
    face(mouth[i], mouth[j], back[j], back[i], 0.52, 0.08);
  }
  face(...back, 0.045, 0.028);

  // Pull the gallery face back under the pin. Two sharp ridges fan
  // from the neck to the flanks, framing the long ramp to the toe.
  course(shoulder, neck, 1.09, 0.94);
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
  const heel = [2.12, 1.02, 1.12, 0, -1.72, 0.64, 0.035];
  const neck = [2.175, 1.02, 1.12, 0, -1.77, 0.64, 0.035];
  // Ease both arrises into the inclined expansion joint. Only the
  // recessed centre is dark, leaving a fine line across the two forks.
  const section = (t, inset) => {
    const row = heel.map((value, i) => THREE.MathUtils.lerp(value, neck[i], t));
    row[1] -= 2 * inset;
    row[2] -= 2 * inset;
    return row;
  };
  const lower = section(0.35, 0.026), upper = section(0.65, 0.026);
  const stone = [shoe(heel), casting([heel, section(0.15, 0), lower], heel[6], [0.92, 0.96, 0.58]),
    casting([upper, section(0.85, 0), neck], neck[6], [0.46, 0.68, 0.71])];
  const joints = [casting([lower, upper], neck[6])];
  // Centre the two seats at the quarter points. Leave
  // visible soffit between the heads over each entrance.
  // Share the pin and head dimensions with the gallery reflections.
  const bearing = { bottom: neck[0], top: soffit + 0.52, inner: seat, outer: radius + neck[4],
    root: neck[1] / 4, depth: neck[2] / 2, tip: seat * Math.sin(step / 4),
    halfWidth: 1.71, waist: 0.39, step };
  const blades = [-1, 1].map(side => blade(side, radius, bearing, neck[5]));
  return { stone, blades, joints, bearing };
}

// Cut both ends on radial planes. The coping stones and the deeper
// precast units below them share the same spring line at each fork.
function curvedUnit(outline, radius, base, arc, span, gap, steps) {
  const face = new THREE.Shape(outline.map(([r, y]) => new THREE.Vector2(r, y)));
  const length = arc * span - gap;
  const g = new THREE.ExtrudeGeometry(face, { depth: length, steps, bevelEnabled: false });
  const { position, uv } = g.attributes;
  for (let i = 0; i < position.count; i++) {
    const r = radius + position.getX(i), y = position.getY(i);
    const u = position.getZ(i) - length / 2;
    const a = -u / arc;
    position.setXYZ(i, r * Math.sin(a), base + y, r * Math.cos(a));
    uv.setXY(i, u / 4, (y + r - radius) / 8);
  }
  g.computeVertexNormals();
  return g;
}

export function rimPanel(radius, lip, soffit, rim, span) {
  const h = rim - soffit;
  // The low seat runs out past the head of the fork. The fascia
  // sweeps up and out from a recessed drip to the pale rolled cap.
  const edge = lip - radius;
  const seat = edge - 1.04;
  const outline = [[0, 0], [seat - 0.16, 0], [seat, 0.06], [seat, 0.16],
    [seat - 0.06, 0.19], [seat - 0.06, 0.25], [seat + 0.16, 0.27],
    [edge - 0.42, 0.58], [edge - 0.26, 0.77], [edge - 0.08, h - 0.18],
    [edge - 0.065, h - 0.105], [edge - 0.33, h - 0.105],
    [edge - 0.82, h - 0.39], [0, 0.67]];
  const g = curvedUnit(outline, radius, soffit, lip - 0.3, span, 0.025, 10);
  const { position, normal } = g.attributes;
  const tone = [];
  for (let i = 0; i < position.count; i++) {
    const y = position.getY(i) - soffit;
    // The exposed aggregate on the outer sweep catches warmer light
    // than the board-formed soffit in the shadow of the lip.
    const warmth = THREE.MathUtils.smoothstep(y, 0.21, 0.61);
    const light = (Math.abs(normal.getX(i)) > 0.99 ? 0.18 : 1) *
      (y < 0.17 ? 0.81 : y <= 0.21 ? 0.28 : 0.91 + 0.36 * y / h);
    tone.push(light * (1 + 0.08 * warmth), light * (1 - 0.08 * warmth), light * (1 - 0.24 * warmth));
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(tone, 3));

  // Recess the seal just behind the exposed face. Follow the jog at
  // the drip so the ends of the panels cannot catch daylight through it.
  const seal = new THREE.LatheGeometry(outline.slice(0, 11).map(([r, y]) =>
    new THREE.Vector2(radius + r - 0.009, soffit + y + 0.009)), 1, -0.027 / lip, 0.054 / lip);
  const coping = curvedUnit([[-0.49, -0.09], [-0.16, -0.14], [-0.032, -0.113],
    [0, -0.076], [0, 0.025], [-0.06, 0.06], [-0.42, 0.04], [-0.49, -0.025]],
    lip, rim, lip, span / 3, 0.019, 4);
  return { fascia: g, seal, coping };
}

// The small floods above the forks point up the shell. Rotate the
// reflector and cooling fins about the pins, leaving the yoke level.
export function rimFlood({ trim, shade, edges }, x, y, z, turn) {
  const at = (u, v) => [x + u * Math.cos(turn) + v * Math.sin(turn), z - u * Math.sin(turn) + v * Math.cos(turn)];
  const pivot = y + 0.31;
  trim.box(0.57, 0.05, 0.27, x, y + 0.04, z, turn);
  for (const side of [-1, 1]) {
    const [px, pz] = at(side * 0.24, 0);
    trim.box(0.034, 0.25, 0.088, px, y + 0.09, pz, turn);
    shade.add(new THREE.CylinderGeometry(0.043, 0.043, 0.094, 8).rotateZ(Math.PI / 2),
      px, pivot, pz, turn);
  }
  const plate = (batch, w, h, d, u, v, t) => {
    const g = new THREE.BoxGeometry(w, h, d).translate(u, v, t).rotateX(-0.58);
    batch.add(g, x, pivot, z, turn);
  };
  plate(trim, 0.42, 0.095, 0.49, 0, 0, 0);
  plate(edges, 0.36, 0.014, 0.42, 0, 0.051, 0);
  for (const side of [-1, 1]) {
    plate(trim, 0.028, 0.067, 0.49, side * 0.196, 0.08, 0);
    plate(trim, 0.364, 0.067, 0.03, 0, 0.08, side * 0.23);
  }
  for (let i = -2; i <= 2; i++) {
    if (i) plate(trim, 0.36, 0.042, 0.014, 0, 0.079, i * 0.083);
    plate(trim, 0.026, 0.054, 0.34, i * 0.066, -0.074, 0);
  }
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
