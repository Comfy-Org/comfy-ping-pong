import * as THREE from 'three';
import { castStone } from '../materials.js';
import { casting, Parts } from './parts.js';

// The window heads meet the soffit. The roof edge also sets the deck elevations.
export const PIER_H = 17;
export const ROOF = PIER_H + 2.55;

// Each shaft has a diamond plan with clipped arrises. The widest section
// catches the balcony beam. Recess the joints between successive pours
// without smoothing away the change of slope at the dress circle.
function shaft(floor, gallery) {
  const sections = [], tones = [];
  const add = (y, w, tone) => {
    sections.push([y, w, w, 0, 0]);
    tones.push(tone);
  };
  add(floor, 0.62, 0.54);
  add(floor + 0.21, 0.65, 0.85);
  for (const [y, w] of [[gallery - 1.26, 1.16], [gallery, 1.21],
    [gallery + 2.76, 1.11], [gallery + 5.52, 1.01], [gallery + 8.28, 0.91]]) {
    add(y - 0.02, w, 0.94);
    add(y, w - 0.038, 0.58);
    add(y + 0.02, w, 0.91);
  }
  add(PIER_H - 0.18, 0.78, 0.6);
  add(PIER_H, 0.75, 0.46);
  return casting(sections, 0.044, tones);
}

// On each elevation +Z points out of the building. Stop the two rows
// short of the corner so both bearings show against the stone return.
export function colonnade({ group, shade, trim, caps, stone }, shadows, { x, z, w, d, floor, gallery, inset, rail }) {
  const concrete = new Parts();
  const column = shaft(floor, gallery);
  const lamp = new THREE.BoxGeometry(0.44, 0.12, 0.84).rotateX(-0.57);
  const level = gallery - 1.26;
  function elevation(turn, length, depth, bays) {
    const c = Math.cos(turn), s = Math.sin(turn);
    const at = (u, v) => [x + u * c + (depth / 2 + v) * s, z - u * s + (depth / 2 + v) * c];
    const box = (batch, u, v, y, width, h, thick) => {
      const [px, pz] = at(u, v);
      batch.box(width, h, thick, px, y, pz, turn);
    };
    const pitch = (length - 2 * inset) / bays;
    const west = turn === -Math.PI / 2;
    // Bring the plaza row forward to meet the gaps in the balcony guard.
    const line = west ? rail - (x - w / 2) + 0.6 : inset;
    const bearing = i => (i - bays / 2) * pitch + (i === 0 ? 1.94 : i === bays ? -1.94 : 0);

    // Bay-sized soffit panels above a continuous shadow line. Return the
    // precast fascia around each corner over a narrower lower course.
    const half = length / 2;
    const capLength = bays === 7 ? length + 0.32 : length - 1.2;
    box(trim, 0, -0.22, ROOF - 0.14, capLength, 0.14, 0.76);
    box(trim, 0, -0.24, PIER_H + 0.41, length, 2, 0.45);
    for (let i = 0; i <= bays + 1; i++) {
      const lo = i ? bearing(i - 1) : -half;
      const hi = i > bays ? half : bearing(i);
      const mid = (lo + hi) / 2, width = hi - lo;
      const panel = width - 0.046;
      // Board-formed precast with a splayed drip edge. The top and
      // bottom returns leave a continuous dark reveal over the piers.
      const [px, pz] = at(mid, -0.105);
      concrete.add(casting([
        [PIER_H + 0.55, panel - 0.08, 0.39, 0, 0],
        [PIER_H + 0.61, panel, 0.48, 0, 0],
        [ROOF - 0.23, panel, 0.48, 0, 0],
        [ROOF - 0.14, panel, 0.46, 0, 0],
      ], 0.035, [0.52, 0.96, 1, 0.66]), px, 0, pz, turn);
      box(stone, mid, -0.19, PIER_H, panel, 0.425, 0.51);
      // Carry the short faces through the corners, stopping the long
      // panels where they meet. Dark gaps expose the support above.
      const end = bays === 7 ? 0.46 : 4.96;
      const start = Math.max(lo, end - half), stop = Math.min(hi, half - end);
      if (stop - start > 0.06) {
        const u = (start + stop) / 2;
        // Split the underside on the column line. Open joints show
        // the recessed backing, including along the outer cantilever.
        for (const [a, b] of [[0.46, line - 0.04], [line + 0.04, 4.96]]) {
          box(shade, u, -(a + b) / 2, PIER_H, stop - start - 0.08, 0.1, b - a);
        }
      }
    }
    for (let i = 0; i <= bays; i++) {
      const u = bearing(i), [px, pz] = at(u, -line);
      shadows.pad(px, floor, pz, 0.66, 0.66, Math.PI / 4, 1.35);
      concrete.add(column.clone(), px, 0, pz, Math.PI / 4);
      // Tie the diamond heads to the projecting fascia ribs. The
      // bearing deepens over the shaft and thins at the outer lip.
      const reach = line + 0.55;
      const [bx, bz] = at(u, -reach / 2);
      concrete.add(casting([
        [PIER_H - 0.34, 0.78, 0.98, 0, reach / 2 - line],
        [PIER_H - 0.12, 0.82, reach, 0, 0],
        [PIER_H + 0.04, 0.85, reach, 0, 0],
      ], 0.036, [0.57, 0.81, 0.92]), bx, 0, bz, turn);
      box(trim, u, -line, PIER_H - 0.38, 0.86, 0.065, 0.92);
      box(trim, u, 0.23, PIER_H + 0.45, 0.81, 2.12, 0.59);
      box(stone, u, 0.34, PIER_H + 0.5, 0.7, 2.02, 0.57);
      box(trim, u, 0.39, ROOF - 0.05, 0.16, 0.33, 0.17);
      const [lx, lz] = at(u, 0.62);
      trim.add(lamp.clone(), lx, ROOF + 0.39, lz, turn);
    }

    // Deep continuous belt at the balcony, recessed behind the sharp
    // outside ridges of the columns. Leave the west rail on its slab.
    const front = -2.34;
    const back = -5.53;
    const extent = half + (bays === 7 ? front : back);
    function belt(start, stop, face, divisions) {
      const width = (stop - start) / divisions, mid = (start + stop) / 2;
      box(shade, mid, (face + back) / 2, level, stop - start, 1.26, face - back);
      box(trim, mid, face, gallery - 0.09, stop - start, 0.08, 0.13);
      for (let j = 0; j < divisions; j++) {
        box(stone, start + (j + 0.5) * width, face, level + 0.035, width - 0.03, 1.12, 0.08);
      }
    }
    if (west) {
      belt(-extent, bearing(1), front, 2);
      belt(bearing(1), bearing(6), x - w / 2 - rail + 0.15, 10);
      belt(bearing(6), extent, front, 2);
    } else {
      belt(-extent, extent, front, bays * 2);
    }
  }
  elevation(0, w, d, 9);
  elevation(Math.PI, w, d, 9);
  elevation(-Math.PI / 2, d, w, 7);
  elevation(Math.PI / 2, d, w, 7);
  group.add(concrete.mesh(castStone(), 'Chrysler Hall piers'));
  trim.box(w - 0.48, 0.26, d - 0.48, x, PIER_H + 0.045, z);
  shade.box(w - 0.84, 1.98, d - 0.84, x, PIER_H + 0.1, z);
}
