import * as THREE from 'three';
import { casting } from './parts.js';

// Each fixed light has two stones below it, on the same half-pane
// grid as the paving. The ledge is deepest under the recessed centre
// light. Fall the cap towards the arcade and ease the projecting nose.
export function hallWindowSill(stones, x, base, z, turn, pane, sill, recess) {
  const pitch = pane / 2, width = pitch - 0.014;
  const back = -recess - 0.12, front = 0.12;
  const depth = front - back, centre = (front + back) / 2;
  for (let i = 0; i < 6; i++) {
    const u = (i - 2.5) * pitch;
    const place = (sections, tones) => stones.add(casting(sections, 0.006, tones),
      x + u * Math.cos(turn), base, z - u * Math.sin(turn), turn);
    place([
      [0.078, width - 0.02, 0.14, 0, -0.014],
      [0.097, width, 0.16, 0, -0.014],
      [sill - 0.146, width, 0.16, 0, -0.014],
      [sill - 0.128, width - 0.014, 0.144, 0, -0.014],
    ], [0.36, 0.61, 0.68, 0.38]);
    place([
      [sill - 0.115, width, depth - 0.046, 0, centre - 0.023],
      [sill - 0.096, width, depth, 0, centre],
      [sill - 0.038, width, depth, 0, centre],
      [sill - 0.014, width - 0.02, depth - 0.018, 0, centre - 0.009, -0.027],
    ], [0.38, 0.72, 0.82, 0.92]);
  }
}

// The doors sit at the narrow end of a pocket in the curtain wall.
// Cut the soffit and the sill to the same pair of glass lines. Local
// depth runs from the door towards the arcade. All three finishes
// join the existing facade batches.
export function hallEntrance({ frames, bands, mullions, light }, x, base, z, turn,
  { jamb, mouth, back, underside, lift }) {
  const place = (batch, g) => batch.add(g, x, base, z, turn);
  const half = t => jamb + (mouth - jamb) * t / back;
  const ceiling = t => underside + lift * (1 - t / back);
  const plate = (batch, start, end, bottom, thickness, left, right) => {
    const g = new THREE.BoxGeometry(1, 1, 1);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const t = p.getZ(i) < 0 ? start : end;
      p.setXYZ(i, p.getX(i) < 0 ? left(t) : right(t),
        bottom(t) + (p.getY(i) + 0.5) * thickness, t - back);
    }
    g.computeVertexNormals();
    place(batch, g);
  };

  // Return the dark hood over the fanlight. Three sloping pans
  // sit inside its shadow line, with a fine joint above the door split.
  plate(frames, 0, back, ceiling, 0.24, t => -half(t) - 0.04, t => half(t) + 0.04);
  const end = back - 0.12;
  for (let i = 0; i < 3; i++) {
    const pitch = (end - 0.14) / 3;
    const a = 0.14 + i * pitch, b = a + pitch;
    for (const side of [-1, 1]) {
      const outer = t => side * (half(t) - 0.104), inner = () => side * 0.009;
      plate(bands, a + 0.009, b - 0.009, t => ceiling(t) - 0.025, 0.03,
        side < 0 ? outer : inner, side < 0 ? inner : outer);
    }
  }
  // Recess the diffuser between two aluminium lips under the header.
  const strip = (batch, width, y, depth, height, run) =>
    place(batch, new THREE.BoxGeometry(width, height, run).translate(0, y, depth));
  strip(frames, 2 * mouth, underside - 0.026, 0.092, 0.056, 0.19);
  strip(light, 2 * mouth - 0.14, underside - 0.057, 0.092, 0.012, 0.087);
  for (const d of [0.027, 0.157]) strip(mullions, 2 * mouth, underside - 0.058, d, 0.024, 0.022);

  // A shallow bevel runs out onto the flags. Stop the ribbed sill
  // inside the jambs, then follow the two fixed panes to the walk.
  plate(mullions, 0.074, 0.29, t => 0.018 * (0.29 - t) / 0.216 - 0.003,
    0.005, () => -jamb + 0.07, () => jamb - 0.07);
  for (const d of [0.132, 0.176, 0.22]) {
    strip(frames, 2 * jamb - 0.16, 0.018 * (0.29 - d) / 0.216 + 0.002, d - back, 0.004, 0.013);
  }
  for (const side of [-1, 1]) {
    const edge = t => side * (half(t) - 0.085);
    const toe = t => side * (half(t) - 0.135);
    plate(bands, 0.095, back, () => 0, 0.05, side < 0 ? edge : toe, side < 0 ? toe : edge);
  }
}
