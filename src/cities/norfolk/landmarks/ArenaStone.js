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
    const cut = mix(0.055, 0.105, t);
    const back = mix(bearing.depth, 0.73, t);
    const front = mix(bearing.depth, 0.81, t);
    const point = (u, v) => [x + u * cos + v * sin, y + mix(slope, 0.28, t) * v, z + v * cos - u * sin];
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
  // Rise through the near-constant thickness of the lower shank,
  // then open the fold out into the wide face under the roof.
  const stations = [[0, -0.94, 0, 0.63], [0.055, -0.84, 0.13, 0.93],
    [0.24, -0.51, 0.39, 1], [0.49, -0.04, 0.62, 1],
    [0.73, 0.4, 0.51, 0.99], [0.93, 0.81, 0.22, 0.92],
    [0.977, 0.9, 0.09, 0.8], [1, 0.94, 0, 0.54]];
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
      const inside = side > 0 ? 5 : 4;
      const light = value * (i === 0 ? 0.51 : i === 2 || i === 7 ? 0.74 : i === inside ? 0.88 : 1);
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
  const sole = [0.06, 2.84, 5.19, 0, -0.95, 0, 0.43];
  const toe = [0.26, 2.84, 5.19, 0, -0.95, 0, 0.43];
  const heel = [2.29, 1.46, 1.46, 0, -1.66, 0.89];
  const neck = [2.36, 1.46, 1.46, 0, -1.73, 0.89];
  const stone = [casting([sole, toe], 0.1, [0.54, 0.92])];
  const joints = [
    casting([[0, 2.72, 5.06, 0, -0.95, 0, 0.39], sole], 0.09),
    casting([heel, neck], 0.055),
  ];

  // Broad battered cheeks fold towards a short heel. The long plane
  // on the plaza side runs out to the toe of the original pad.
  stone.push(casting([[0.26, 2.78, 5.13, 0, -0.95, 0, 0.6],
    [1.29, 2.14, 3.21, 0, -1.38, 0.32, 0.48], heel], 0.055, [0.77, 1, 0.84]));
  // Reuse the pin and head dimensions in the gallery reflections.
  const bearing = { bottom: neck[0], top: soffit + 0.29, inner: seat, outer: radius + neck[4],
    root: neck[1] / 4, depth: neck[2] / 2, tip: seat * Math.sin(step / 4), halfWidth: 1.75, waist: 0.22, step };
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
  const outline = [[0.24, 0], [1.42, 0], [2.46, 0.29], [2.66, 0.39],
    [2.66, 0.44], [2.56, 0.47], [2.56, 0.57], [2.95, 0.57],
    [3.07, 0.62], [3.48, h], [3.48, h + 0.06], [3.21, h + 0.06],
    [2.51, h - 0.38], [1.64, 0.68], [0.24, 0.68]];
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
      (y < 0.44 ? 0.76 : y < 0.57 ? 0.31 : y < h ? 0.97 : 1);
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
