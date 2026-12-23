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
    const back = mix(0.59, 0.58, t);
    const front = mix(0.59, 0.66, t);
    const point = (u, v) => [x + u * cos + v * sin, y + slope * v * (1 - t), z + v * cos - u * sin];
    // Keep the inner arrises slim against the glass. The widest part
    // of the section is at the ridge, not at the two visible edges.
    const lip = front - depth;
    return [point(cut - w, -back), point(w - cut, -back),
      point(w, cut - back), point(w, lip - cut), point(w - cut, lip),
      point(side * ridge * w, front + 0.32 * depth), point(cut - w, lip),
      point(-w, lip - cut), point(-w, cut - back)];
  };
  // The long arris runs nearly corner to corner. Flattening the
  // two ends gives the blade a planar seat against the ring beam.
  const stations = [[0, -0.8, 0, 0.65], [0.08, -0.76, 0.12, 0.94],
    [0.28, -0.52, 0.33, 1], [0.52, -0.07, 0.45, 1],
    [0.74, 0.43, 0.41, 0.97], [0.91, 0.72, 0.22, 0.89],
    [0.985, 0.81, 0.05, 0.74], [1, 0.81, 0, 0.47]];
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
      const light = value * (i === 0 ? 0.53 : i === 2 || i === 7 ? 0.72 : 1);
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
  const heel = [2.08, 0.82, 1.18, 0, -2.08, 0.94];
  const neck = [2.135, 0.82, 1.18, 0, -2.13, 0.94];
  const stone = [casting([sole, toe], 0.1, [0.6, 0.91])];
  const joints = [
    casting([[0, 2.39, 5.07, 0, -0.95, 0, 0.31], sole], 0.09),
    casting([heel, neck], 0.045),
  ];

  // One folded shoe, split into a broad front ramp and two battered
  // cheeks by the chamfers. Carry the folds all the way to the pin
  // without intersecting separate solids on the exposed face.
  stone.push(casting([[0.24, 2.44, 5.08, 0, -0.95, 0, 0.43],
    [0.84, 1.81, 3.59, 0, -1.4, 0.31, 0.39],
    [1.46, 1.18, 2.21, 0, -1.82, 0.61, 0.21], heel], 0.045, [0.8, 1, 0.97, 0.81]));
  // The gallery also uses these end sections for the reflections of
  // the nearest fork. Measure the blade centres in the pad's frame.
  const bearing = { bottom: neck[0], top: soffit + 0.06, inner: seat, outer: radius + neck[4],
    root: neck[1] / 4, tip: seat * Math.sin(step / 4), halfWidth: 1.39, waist: 0.12, step };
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
  const outline = [[0.24, 0], [1.79, 0], [1.93, 0.08], [2.12, 0.29],
    [2.12, 0.35], [2.02, 0.39], [2.03, 0.46], [2.38, 0.46],
    [2.45, 0.51], [2.91, h], [2.91, h + 0.06], [2.68, h + 0.06],
    [2.33, h - 0.38], [1.64, 0.68], [0.24, 0.68]];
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
      (y < 0.35 ? 0.63 : y < 0.5 ? 0.34 : y < h ? 0.74 : 0.98);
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
