import * as THREE from 'three';
import { casting } from './parts.js';

// One assembly in the local frame of the existing pad. The bearing
// plane is nearly normal to the thrust of the two inclined blades.
export function buttress(radius, seat, soffit, step) {
  const sole = [0.08, 2.94, 5.19, 0, -0.95, 0, 0.46];
  const toe = [0.39, 2.94, 5.19, 0, -0.95, 0, 0.46];
  const ankle = [0.45, 2.8, 5.06, 0, -0.95, 0, 0.46];
  // The back cuts in under the fork. Keep the long outside face on
  // the same slope from the nose of the pad up to the diagonal joint.
  const haunch = [1.61, 1.95, 2.53, 0, -1.225, 0.435, 0.39];
  const heel = [2.77, 1.25, 1.56, 0, -2.16, 0.89];
  const neck = [2.83, 1.21, 1.53, 0, -2.21, 0.89];
  const stone = [
    casting([sole, toe, ankle, haunch, heel], 0.16, [0.64, 0.91, 1, 0.98, 0.88]),
  ];
  const joints = [
    casting([[0, 2.81, 5.07, 0, -0.95, 0, 0.43], sole], 0.09),
    casting([heel, [2.8, 1.18, 1.44, 0, -2.185, 0.89], neck], 0.16),
  ];

  const offset = seat * Math.sin(step / 4);
  const lean = seat * Math.cos(step / 4) - radius;
  for (const side of [-1, 1]) {
    // The two halves share a narrow waist. The arrises widen on the
    // way to the rim and fold back into the underside of the seat.
    stone.push(casting([
      [neck[0], neck[1] / 2, neck[2], side * neck[1] / 4, neck[4], neck[5], 0.09],
      [6.87, 1.48, 2.12, side * (offset * 0.54), lean * 0.4 + neck[4] * 0.6, 0.55, 0.32],
      [soffit - 0.36, 3.04, 1.97, side * (offset - 0.06), lean + 0.29, 0, 0.24],
      [soffit - 0.06, 3.16, 1.78, side * offset, lean, 0, 0.17],
    ], 0.1, [0.89, 1, 0.97, 0.65]));
  }
  return { stone, joints };
}

// A complete curved unit with a projecting drip, a battered face and
// returns into the joint. Bend a straight extrusion around the drum.
export function rimPanel(radius, soffit, span) {
  const outline = [[1.55, 0.3], [2.14, 0.3], [2.28, 0.39], [2.28, 0.53],
    [2.71, 0.53], [2.8, 0.6], [3.09, 1.67], [3.09, 1.75], [2.78, 1.75], [1.55, 0.76]];
  const face = new THREE.Shape(outline.map(([r, y]) => new THREE.Vector2(r, y)));
  const length = (radius + 2.5) * span - 0.064;
  const g = new THREE.ExtrudeGeometry(face, { depth: length, steps: 6, bevelEnabled: false });
  const { position, uv } = g.attributes;
  const tone = [];
  for (let i = 0; i < position.count; i++) {
    const r = radius + position.getX(i), y = position.getY(i);
    const u = position.getZ(i) - length / 2;
    const a = -u / (radius + 2.5);
    position.setXYZ(i, r * Math.sin(a), soffit + y, r * Math.cos(a));
    uv.setXY(i, y / 3, u / 8);
    const value = (Math.abs(u) > length / 2 - 0.01 ? 0.84 : 1) * (y < 0.6 ? 0.59 : 0.96);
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
