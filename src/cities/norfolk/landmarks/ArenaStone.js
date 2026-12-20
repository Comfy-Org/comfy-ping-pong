import * as THREE from 'three';
import { casting } from './parts.js';

// One assembly in the local frame of the existing pad. The bearing
// plane is nearly normal to the thrust of the two inclined blades.
export function buttress(radius, seat, soffit, step) {
  // A long ramp on the plaza side and a short, almost vertical heel
  // under the drum. The tilted joint cuts across both legs of the V.
  const sole = [0.08, 2.94, 5.19, 0, -0.95, 0, 0.32];
  const toe = [0.32, 2.94, 5.19, 0, -0.95, 0, 0.32];
  const heel = [2.53, 1.14, 1.36, 0, -2.21, 0.68];
  const neck = [2.57, 1.12, 1.36, 0, -2.25, 0.68];
  const stone = [
    casting([sole, toe, [1.39, 1.99, 2.96, 0, -1.68, 0.18, 0.4], heel],
      0.1, [0.6, 0.93, 1, 0.96]),
  ];
  const joints = [
    casting([[0, 2.81, 5.07, 0, -0.95, 0, 0.31], sole], 0.09),
    casting([heel, neck], 0.1),
  ];

  const offset = seat * Math.sin(step / 4);
  const lean = seat * Math.cos(step / 4) - radius;
  for (const side of [-1, 1]) {
    // Straight arrises from the shared pin to the wide bearing. Loft
    // between oblique and horizontal cuts with no elbow halfway up.
    const root = [neck[0], neck[1] / 2, neck[2], side * neck[1] / 4, neck[4], neck[5], 0.06];
    const head = [soffit, 3.48, 1.86, side * offset, lean, 0, 0.21];
    stone.push(casting([root, head], 0.1, [0.95, 0.89]));
  }
  return { stone, joints };
}

// A complete curved unit with a projecting drip, a battered face and
// returns into the joint. Bend a straight extrusion around the drum.
export function rimPanel(radius, soffit, span) {
  const outline = [[1.66, 0], [2.14, 0], [2.62, 0.21], [3.11, 1.4],
    [3.11, 1.45], [2.81, 1.45], [1.66, 0.68]];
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
    const value = (Math.abs(u) > length / 2 - 0.01 ? 0.94 : 1) * (y < 0.2 ? 0.61 : 1);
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
