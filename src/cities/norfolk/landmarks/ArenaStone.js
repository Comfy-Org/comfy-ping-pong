import * as THREE from 'three';
import { casting } from './parts.js';

// The narrow joint is inclined, while the seat under the gutter is
// horizontal and tangent to the drum. The long fold migrates from the
// inside of each blade to its outside as the section opens out.
function blade(side, radius, bearing, slope) {
  const { root, tip, inner, outer, bottom, top, halfWidth, step } = bearing;
  const vertices = [], uv = [], colors = [], triangles = [];
  const length = Math.hypot(top - bottom, outer - inner, tip - root);
  const mix = THREE.MathUtils.lerp;
  const section = (t, ridge, depth) => {
    // The long inside edge stays nearly straight. The outer
    // arris opens out more quickly where it meets the ring.
    const w = mix(root, halfWidth, t) - bearing.waist * t * (1 - t);
    const angle = side * t * step / 4;
    const cos = Math.cos(angle), sin = Math.sin(angle);
    const x = side * mix(root, tip, t);
    const z = mix(outer, inner * Math.cos(step / 4), t) - radius;
    const y = mix(bottom, top, t);
    const cut = mix(0.045, 0.085, t);
    const back = mix(0.59, 0.77, t);
    const front = mix(0.59, 0.82, t);
    const point = (u, v) => [x + u * cos + v * sin, y + slope * v * (1 - t), z + v * cos - u * sin];
    // Keep the inner arrises slim against the glass. The widest part
    // of the section is at the ridge, not at the two visible edges.
    const lip = front - depth;
    return [point(cut - w, -back), point(w - cut, -back),
      point(w, cut - back), point(w, lip - cut), point(w - cut, lip),
      point(side * ridge * w, front + 0.32 * depth), point(cut - w, lip),
      point(-w, lip - cut), point(-w, cut - back)];
  };
  const stations = [[0, -0.48, 0, 0.86], [0.22, -0.32, 0.23, 1],
    [0.63, 0.12, 0.37, 0.98], [0.93, 0.41, 0.16, 0.87], [1, 0.48, 0, 0.68]];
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
      uv.push(-span, length * t / 8, span, length * t / 8);
      const light = value * (i === 0 ? 0.68 : i === 2 || i === 7 ? 0.87 : 1);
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

// One assembly in the local frame of the existing pad. The bearing
// plane is nearly normal to the thrust of the two inclined blades.
export function buttress(radius, seat, soffit, step) {
  // A long ramp on the plaza side and a short, almost vertical heel
  // under the drum. The tilted joint cuts across both legs of the V.
  const sole = [0.08, 2.52, 5.19, 0, -0.95, 0, 0.32];
  const toe = [0.24, 2.52, 5.19, 0, -0.95, 0, 0.32];
  const heel = [2.27, 0.96, 1.18, 0, -1.94, 0.89];
  const neck = [2.315, 0.96, 1.18, 0, -1.98, 0.89];
  const stone = [casting([sole, toe], 0.1, [0.6, 0.91])];
  const joints = [
    casting([[0, 2.39, 5.07, 0, -0.95, 0, 0.31], sole], 0.09),
    casting([heel, neck], 0.045),
  ];

  // The broad ramp between the two cheeks ends just below the pin.
  // Set its back in from the heels to expose the two sloping returns.
  stone.push(casting([[0.23, 1.56, 4.36, 0, -0.54], [2.25, 0.86, 1.05, 0, -1.88, 0.89]],
    0.045, [0.84, 1]));
  // The gallery also uses these end sections for the reflections of
  // the nearest fork. Measure the blade centres in the pad's frame.
  const bearing = { bottom: neck[0], top: soffit + 0.06, inner: seat, outer: radius + neck[4],
    root: neck[1] / 4, tip: seat * Math.sin(step / 4), halfWidth: 1.91, waist: 0.39, step };
  for (const side of [-1, 1]) {
    const foot = [0.23, 0.67, 4.91, side * 0.88, -0.96, 0, 0.13];
    const shoulder = [heel[0], 0.48, heel[2], side * 0.24, heel[4], heel[5], 0.045];
    stone.push(casting([foot, shoulder], 0.08, [0.98, 0.92]));
    stone.push(blade(side, radius, bearing, neck[5]));
  }
  return { stone, joints, bearing };
}

// A complete curved unit with a projecting drip, a battered face and
// returns into the joint. Bend a straight extrusion around the drum.
export function rimPanel(radius, soffit, span) {
  const outline = [[0.28, 0], [1.99, 0], [2.06, 0.08], [2.06, 0.27],
    [2.32, 0.27], [2.64, 0.38], [2.75, 0.33], [2.85, 0.38],
    [3.55, 1.29], [3.55, 1.41], [3.28, 1.41], [1.82, 0.64], [0.28, 0.64]];
  const face = new THREE.Shape(outline.map(([r, y]) => new THREE.Vector2(r, y)));
  const length = (radius + 2.5) * span - 0.051;
  const g = new THREE.ExtrudeGeometry(face, { depth: length, steps: 6, bevelEnabled: false });
  const { position, uv } = g.attributes;
  const tone = [];
  for (let i = 0; i < position.count; i++) {
    const r = radius + position.getX(i), y = position.getY(i);
    const u = position.getZ(i) - length / 2;
    const a = -u / (radius + 2.5);
    position.setXYZ(i, r * Math.sin(a), soffit + y, r * Math.cos(a));
    // Unroll the underside as well as the sloping face.
    uv.setXY(i, u / 4, (y + r - radius) / 8);
    const value = (Math.abs(u) > length / 2 - 0.01 ? 0.94 : 1) * (y < 0.3 ? 0.55 : y < 0.45 ? 0.76 : 0.98);
    tone.push(value, value, value);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(tone, 3));
  g.computeVertexNormals();
  return g;
}

// A flush perimeter of sawn stone under each shoe. The shadow caulk
// follows the clipped corners and meets the brick at plaza level.
export function padStone({ apron, joints }, x, z, turn) {
  const c = Math.cos(turn), s = Math.sin(turn);
  const outline = [[-1.05, -2.7], [1.05, -2.7], [1.58, -2.17], [1.58, 2.17],
    [1.05, 2.7], [-1.05, 2.7], [-1.58, 2.17], [-1.58, -2.17]]
    .map(([u, v]) => [x + c * u + s * v, z - s * u + c * v]);
  apron.shape(outline);
  joints.ribbon([...outline, outline[0]], 0.024, false);
}
