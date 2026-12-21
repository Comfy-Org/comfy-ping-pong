import * as THREE from 'three';
import { casting } from './parts.js';

// One assembly in the local frame of the existing pad. The bearing
// plane is nearly normal to the thrust of the two inclined blades.
export function buttress(radius, seat, soffit, step) {
  // A long ramp on the plaza side and a short, almost vertical heel
  // under the drum. The tilted joint cuts across both legs of the V.
  const sole = [0.08, 2.94, 5.19, 0, -0.95, 0, 0.32];
  const toe = [0.32, 2.94, 5.19, 0, -0.95, 0, 0.32];
  const heel = [2.53, 1.14, 1.36, 0, -2.21, 0.86];
  const neck = [2.57, 1.12, 1.36, 0, -2.25, 0.86];
  const stone = [casting([sole, toe], 0.1, [0.6, 0.91])];
  const joints = [
    casting([[0, 2.81, 5.07, 0, -0.95, 0, 0.31], sole], 0.09),
    casting([heel, neck], 0.1),
  ];

  // The broad ramp between the two cheeks ends just below the pin.
  // Set its back in from the heels to expose the two sloping returns.
  stone.push(casting([[0.31, 1.74, 4.42, 0, -0.57], [2.5, 0.84, 0.96, 0, -2.09, 0.86]],
    0.045, [0.84, 1]));
  // The gallery also uses these end sections for the reflections of
  // the nearest fork. Measure the blade centres in the pad's frame.
  const angle = step / 4, s = Math.sin(angle), c = Math.cos(angle);
  const bearing = { bottom: neck[0], top: soffit + 0.06, inner: seat, outer: radius + neck[4],
    root: neck[1] / 4, tip: seat * s, halfWidth: 1.67, step };
  for (const side of [-1, 1]) {
    const foot = [0.31, 0.76, 4.89, side * 1.08, -0.96, 0, 0.13];
    const shoulder = [heel[0], 0.58, heel[2], side * 0.28, heel[4], heel[5], 0.045];
    stone.push(casting([foot, shoulder], 0.08, [0.98, 0.92]));

    // Fan each blade from the inclined joint. Rotate only its wide
    // head so its outer arris sits tangent to the annular bearing.
    const root = [neck[0], neck[1] / 2, neck[2], side * neck[1] / 4, neck[4], neck[5], 0.06];
    const head = [bearing.top, 2 * bearing.halfWidth, 1.58, side * bearing.tip, seat * c - radius, 0, 0.085];
    // Broaden the arrises through the middle of the rake. The central
    // web stays straight from the heel to the folded edge of the roof.
    const station = (t, cut) => [
      ...head.slice(0, 6).map((v, j) => root[j] + (v - root[j]) * t), cut,
    ];
    const blade = casting([root, station(0.28, 0.23), station(0.76, 0.31), head],
      0.1, [0.97, 1, 0.95, 0.74]);
    const p = blade.attributes.position;
    for (let i = 0; i < p.count; i++) {
      if (p.getY(i) < soffit) continue;
      const x = p.getX(i) - head[3], z = p.getZ(i) - head[4];
      p.setXYZ(i, head[3] + x * c + side * z * s, head[0], head[4] + z * c - side * x * s);
    }
    blade.computeVertexNormals();
    stone.push(blade);
  }
  return { stone, joints, bearing };
}

// A complete curved unit with a projecting drip, a battered face and
// returns into the joint. Bend a straight extrusion around the drum.
export function rimPanel(radius, soffit, span) {
  const outline = [[0.3, 0], [1.94, 0], [1.94, 0.17], [2.17, 0.2],
    [3.19, 1.41], [3.19, 1.46], [2.9, 1.46], [1.82, 0.64], [0.3, 0.64]];
  const face = new THREE.Shape(outline.map(([r, y]) => new THREE.Vector2(r, y)));
  const length = (radius + 2.5) * span - 0.034;
  const g = new THREE.ExtrudeGeometry(face, { depth: length, steps: 6, bevelEnabled: false });
  const { position, uv } = g.attributes;
  const tone = [];
  for (let i = 0; i < position.count; i++) {
    const r = radius + position.getX(i), y = position.getY(i);
    const u = position.getZ(i) - length / 2;
    const a = -u / (radius + 2.5);
    position.setXYZ(i, r * Math.sin(a), soffit + y, r * Math.cos(a));
    uv.setXY(i, y / 3, u / 8);
    const value = (Math.abs(u) > length / 2 - 0.01 ? 0.94 : 1) * (y < 0.2 ? 0.61 : 0.94);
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
