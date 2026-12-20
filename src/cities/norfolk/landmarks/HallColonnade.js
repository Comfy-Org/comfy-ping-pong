import * as THREE from 'three';
import { castStone, roofDeck } from '../materials.js';
import { casting, Parts } from './parts.js';

// The arcade, window heads and dress circle share these three datums.
export const PIER_H = 17, STAGE_TOP = 26;
const ROOF = PIER_H + 2.55;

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
    // limestone fascia around each corner over a narrower lower course.
    const half = length / 2;
    box(trim, 0, -0.21, ROOF - 0.16, length + 0.32, 0.16, 0.74);
    box(shade, 0, -0.15, PIER_H + 0.49, length, 1.89, 0.26);
    for (let i = 0; i <= bays + 1; i++) {
      const lo = i ? bearing(i - 1) : -half;
      const hi = i > bays ? half : bearing(i);
      const mid = (lo + hi) / 2, width = hi - lo;
      const panel = width - 0.046;
      box(stone, mid, -0.13, PIER_H + 0.55, panel, 1.84, 0.48);
      box(caps, mid, -0.19, PIER_H, panel, 0.46, 0.51);
      // Carry the short faces through the corners, stopping the long
      // panels where they meet. Dark gaps expose the support above.
      const end = bays === 7 ? 0.38 : 4.98;
      const start = Math.max(lo, end - half), stop = Math.min(hi, half - end);
      if (stop - start > 0.06) {
        box(shade, (start + stop) / 2, -2.67, PIER_H, stop - start - 0.05, 0.08, 4.56);
        box(trim, (start + stop) / 2, -1.24, PIER_H - 0.045, stop - start - 0.05, 0.05, 0.065);
      }
    }
    for (let i = 0; i <= bays; i++) {
      const u = bearing(i), [px, pz] = at(u, -line);
      shadows.pad(px, floor, pz, 0.66, 0.66, Math.PI / 4, 1.35);
      concrete.add(column.clone(), px, 0, pz, Math.PI / 4);
      box(trim, u, -line, PIER_H - 0.08, 0.95, 0.12, 0.95);
      box(trim, u, 0.23, PIER_H + 0.45, 0.81, 2.04, 0.59);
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
  trim.box(w - 0.48, 0.22, d - 0.48, x, PIER_H + 0.05, z);
  shade.box(w - 0.84, 2.29, d - 0.84, x, PIER_H + 0.1, z);
}

// The auditorium fills a broad rectangle with a shallow bow facing the
// fountain. The separate, narrower fly loft rises over the rear stage.
export function hallRoof({ group, shade, trim, stone, panels }, { x, z, w, d }) {
  const decks = new Parts();
  decks.box(w - 1.04, 0.12, d - 1.04, x, ROOF - 0.16, z);
  const width = w * 0.52, depth = d * 0.685;
  const centre = x - w * 0.085;
  const vault = (batch, low, high, overhang, archBase) => {
    const piece = new THREE.BoxGeometry(1, 1, 1, 1, 1, 32);
    const p = piece.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i), v = p.getZ(i), top = p.getY(i) > 0;
      const bow = 1 - 4 * v * v;
      p.setXYZ(i, u * (width + 2 * overhang) - (u < 0 ? 2.24 * bow : 0),
        (top ? high : low) + (top || archBase ? bow * 0.97 : 0), v * (depth + 2 * overhang));
    }
    piece.computeVertexNormals();
    batch.add(piece, centre, ROOF, z);
  };
  vault(panels, -0.09, 3.45, 0, false);
  vault(trim, 3.43, 3.68, 0.23, true);
  vault(decks, 3.67, 3.72, -0.17, true);
  const sw = w * 0.22, sd = d * 0.46, sx = centre + (width + sw) / 2;
  shade.box(sw, STAGE_TOP - ROOF, sd, sx, ROOF - 0.08, z);
  for (let j = -2; j <= 2; j++) {
    stone.box(0.18, STAGE_TOP - ROOF - 0.27, sd / 5 - 0.07, sx + sw / 2, ROOF, z + j * sd / 5);
  }
  trim.box(sw + 0.42, 0.28, sd + 0.42, sx, STAGE_TOP - 0.28, z);
  decks.box(sw - 0.38, 0.11, sd - 0.38, sx, STAGE_TOP - 0.1, z);
  for (let i = -1; i <= 1; i++) {
    for (let j = -1; j <= 1; j++) {
      const px = sx + i * sw * 0.29, pz = z + j * sd * 0.29;
      trim.box(1.94, 0.34, 3.05, px, STAGE_TOP, pz);
      shade.box(2.12, 0.11, 3.26, px, STAGE_TOP + 0.34, pz);
    }
  }
  group.add(decks.mesh(roofDeck(), 'Chrysler roof decks'));
}
