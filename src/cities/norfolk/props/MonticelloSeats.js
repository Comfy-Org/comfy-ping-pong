import { Matrix4 } from 'three';
import { STREET } from '../landmarks/Podium.js';

export const seatLength = 2.12, screenSetback = 0.31;

// Reserve the seats in platform order before the other station is laid out.
// Only the transforms and bay spacing are needed by the fittings chunk.
export function stationSeats(platform, shadows, at, start, end, rise) {
  const pitch = (end - start) / 4, matrices = [];
  // Stagger the benches with the screens. Local +Z points into the
  // aisle. Shear along the island so the glass stays on the post line.
  for (const [i, side] of [-1, 1].entries()) {
    const z = start + (1.5 + i) * pitch;
    const [x] = at(side * (1.36 - screenSetback), z);
    const y = STREET + rise + 0.006;
    const shear = at(0, z + 1)[0] - at(0, z)[0];
    matrices.push(new Matrix4().set(
      side * shear, 0, -side, x,
      0, 1, 0, y,
      side, 0, 0, z,
      0, 0, 0, 1));
    shadows.pad(x, y, z, seatLength - 0.18, 0.32, -side * Math.PI / 2, 0.29, 0.58);
    platform.colliders.push({ name: 'bench', minX: x - 0.27, maxX: x + 0.27,
      minZ: z - seatLength / 2 - 0.036, maxZ: z + seatLength / 2 + 0.036 });
  }
  platform.seats = { pitch, matrices };
}
