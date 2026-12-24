import * as THREE from 'three';
import { casting } from './parts.js';

// The window heads meet the soffit. The roof edge also sets the deck elevations.
export const PIER_H = 17;
export const ROOF = PIER_H + 2.55;

// The piers change section twice. The narrow foot flares into the
// balcony, then the long upper shaft tapers back to an almost round
// bearing. The broad diagonal faces turn into small flats at the head.
function shaft(floor, waist, shoulder, head) {
  const sections = [], tones = [];
  const add = (y, w, depth, cut, tone) => {
    sections.push([y, w, depth, 0, 0, 0, cut]);
    tones.push(tone);
  };
  // The flare continues across the face of the gallery. Set the
  // horizontal pour joint at its waist, in line with the stone wings.
  add(floor, 0.61, 0.71, 0.15, 0.32);
  add(floor + 0.18, 0.65, 0.76, 0.16, 0.61);
  add(waist - 0.04, ...shoulder, 0.62);
  for (let i = 0; i < 3; i++) {
    const t = i / 3, y = waist + t * (PIER_H - waist);
    const [w, d, cut] = shoulder.map((v, j) => THREE.MathUtils.lerp(v, head[j], t));
    if (i) add(y - 0.018, w, d, cut, 0.66);
    add(y, w - 0.036, d - 0.036, cut, 0.34);
    add(y + 0.018, w, d, cut, i ? 0.72 : 0.69);
  }
  add(PIER_H - 0.46, ...head, 0.52);
  add(PIER_H - 0.19, head[0] - 0.04, head[1] - 0.04, head[2], 0.38);
  add(PIER_H, 0.52, 0.57, 0.16, 0.28);
  return casting(sections, 0, tones);
}

// Both the long colonnades and the retaining wall below them
// shorten the last bay at either end to make room for the returns.
const CORNER_SET = 1.94;
export function pierOffset(i, bays, pitch) {
  return (i - bays / 2) * pitch + (i === 0 ? CORNER_SET : i === bays ? -CORNER_SET : 0);
}

// On each elevation +Z points out of the building. Stop the two rows
// short of the corner so both bearings show against the stone return.
export function colonnade({ concrete, shade, trim, stone }, shadows, { x, z, w, d, floor, gallery, inset, rail }) {
  const level = gallery - 1.26, waist = gallery - 0.55;
  const shoulder = [1.59, 1.84, 0.29], head = [0.65, 0.72, 0.16];
  const column = shaft(floor, waist, shoulder, head);
  const lamp = new THREE.BoxGeometry(0.44, 0.12, 0.84).rotateX(-0.57);
  const railInset = rail - (x - w / 2);
  const westInset = railInset + 0.38;
  // On the pool front the eight shafts divide the full distance
  // between corner bearings evenly. The other rows follow the dock,
  // terrace stairs and Little Hall below their central bays.
  const plazaPitch = (d - 2 * (inset + CORNER_SET)) / 7;
  const sidePitch = (w - 2 * inset) / 9;
  function elevation(turn, length, depth, bays) {
    const c = Math.cos(turn), s = Math.sin(turn);
    const at = (u, v) => [x + u * c + (depth / 2 + v) * s, z - u * s + (depth / 2 + v) * c];
    const box = (batch, u, v, y, width, h, thick) => {
      const [px, pz] = at(u, v);
      batch.box(width, h, thick, px, y, pz, turn);
    };

    const west = turn === -Math.PI / 2;
    // Bring the plaza row forward to meet the gaps in the balcony guard.
    const line = west ? westInset : inset;
    const pitch = west ? plazaPitch : (length - 2 * inset) / bays;
    const bearing = i => west ? (i - bays / 2) * pitch : pierOffset(i, bays, pitch);

    // Bay-sized soffit panels above a continuous shadow line. Return the
    // precast fascia around each corner over a narrower lower course.
    const half = length / 2;
    const capLength = bays === 7 ? length + 0.32 : length - 1.2;
    const corner = bays === 7 ? 0.14 : -0.36;
    box(trim, 0, -0.19, ROOF - 0.18, capLength, 0.18, 0.82);
    // Return the cap over the back of the parapet, and recess the
    // underside between the lintel and the two rows of soffit slabs.
    box(trim, 0, -0.5, ROOF - 0.37, capLength, 0.23, 0.22);
    // Set the bearing beam behind the projecting fascia. The recess
    // continues around the corner below the projecting vertical fins.
    box(trim, 0, -0.28, PIER_H + 0.22, length, 0.48, 0.37);
    box(trim, 0, -0.32, PIER_H + 0.68, length, 1.74, 0.29);
    for (let i = 0; i <= bays + 1; i++) {
      const lo = i ? bearing(i - 1) : -half - corner;
      const hi = i > bays ? half + corner : bearing(i);
      const mid = (lo + hi) / 2, width = hi - lo;
      const panel = width - 0.046;
      // Board-formed precast with a splayed drip edge. The top and
      // bottom returns leave a continuous dark reveal over the piers.
      const [px, pz] = at(mid, -0.105);
      const face = casting([
        [PIER_H + 0.51, panel - 0.08, 0.43, 0, -0.055],
        [PIER_H + 0.59, panel, 0.54, 0, 0],
        [ROOF - 0.25, panel, 0.54, 0, 0],
        [ROOF - 0.18, panel, 0.51, 0, 0],
      ], 0.035, [0.28, 0.57, 0.68, 0.46]);
      // The fascia was formed horizontally, across the grain of the shafts.
      const uv = face.attributes.uv;
      for (let j = 0; j < uv.count; j++) uv.setXY(j, uv.getY(j) * 2, uv.getX(j) / 2);
      concrete.add(face, px, 0, pz, turn);
      // Recess the narrower lintel under the drip. Only the slot
      // between it and the projecting upper course reads as granite.
      box(stone, mid, -0.29, PIER_H - 0.105, panel, 0.51, 0.53);
      // Carry the short faces through the corners, stopping the long
      // panels where they meet. Dark gaps expose the support above.
      const end = bays === 7 ? 0.46 : 4.96;
      const start = Math.max(lo, end - half), stop = Math.min(hi, half - end);
      if (stop - start > 0.06) {
        const u = (start + stop) / 2;
        // The two runs of precast soffit meet above the bearings.
        // A darker backing shows in the deep transverse panel joints.
        const span = stop - start;
        box(trim, u, -2.71, PIER_H + 0.014, span, 0.06, 4.5);
        const n = Math.max(1, Math.round(span / 2.52)), step = span / n;
        for (const [a, b] of [[0.46, line - 0.043], [line + 0.043, 4.96]]) {
          for (let j = 0; j < n; j++) {
            const centre = start + step * (j + 0.5);
            box(shade, centre, -(a + b) / 2, PIER_H - 0.056, step - 0.052, 0.08, b - a);
            if (step > 1.6) box(trim, centre, -(a + b) / 2, PIER_H - 0.069, 0.26, 0.017, 0.27);
          }
        }
      }
    }
    for (let i = 0; i <= bays; i++) {
      const u = bearing(i), [px, pz] = at(u, -line);
      shadows.pad(px, floor, pz, 0.62, 0.72, turn, 1.18);
      concrete.add(column.clone(), px, 0, pz, turn);
      // The vertical returns stand proud of the upper fascia only.
      // Carry the lower course and its reveal straight past the column.
      const [bx, bz] = at(u, 0.32);
      concrete.add(casting([
        [PIER_H + 0.38, 0.74, 0.59, 0, -0.075],
        [PIER_H + 0.48, 0.81, 0.76, 0, 0],
        [ROOF, 0.81, 0.76, 0, 0],
      ], 0.04, [0.29, 0.67, 0.71]), bx, 0, bz, turn);
      box(trim, u, 0.32, ROOF, 0.86, 0.085, 0.81);
      box(trim, u, 0.39, ROOF - 0.05, 0.16, 0.33, 0.17);
      const [lx, lz] = at(u, 0.62);
      trim.add(lamp.clone(), lx, ROOF + 0.39, lz, turn);
    }

    // Keep the outer arris of every shaft visible through the beam.
    // The ends on the long sides butt into the two short returns.
    const front = -inset + 0.26;
    const pool = -railInset + 0.04;
    const face = west ? pool : front;
    const back = -5.53;
    const start = -half - (bays === 7 ? front : back);
    const stop = -start;
    // The deck bears on the flared shoulders. Pull the underside in
    // from the edge so daylight picks out the chamfer along each bay.
    box(shade, 0, (face + back) / 2, level + 0.22, stop - start, gallery - level - 0.22, face - back);
    box(trim, 0, (face + back - 0.31) / 2, level + 0.08, stop - start, 0.15, face - back - 0.31);
    // Recess the soffit between the beams. Stop at the door
    // heads on the glazed sides and run back to the fly loft on
    // the east where the masonry sits deeper than the curtain wall.
    const inner = turn === Math.PI / 2 ? -5.92 : -4.96;
    const lip = face - 0.41;
    for (let i = 0; i <= bays; i++) {
      const u = bearing(i);
      box(stone, u, (lip + inner) / 2, level - 0.15, 0.58, 0.3, lip - inner);
      if (i === bays) break;
      const clear = bearing(i + 1) - u - 0.58;
      const n = Math.ceil(clear / 2.4), step = clear / n;
      for (let k = 0; k < n; k++) {
        const centre = u + 0.29 + (k + 0.5) * step;
        box(shade, centre, (lip + inner) / 2, level - 0.018, step - 0.06, 0.11, lip - inner - 0.1);
      }
    }
    // Return the facing over the ends of the short slabs at the corners.
    const left = bays === 7 ? start - 0.12 : -half + (turn === 0 ? -pool : -front);
    const right = bays === 7 ? stop + 0.12 : half - (turn === 0 ? -front : -pool);
    box(trim, (left + right) / 2, face + 0.054, gallery - 0.085, right - left, 0.087, 0.19);
    for (let j = 0; j <= bays + 1; j++) {
      const lo = j ? bearing(j - 1) : left, hi = j > bays ? right : bearing(j);
      const width = hi - lo;
      const [px, pz] = at((lo + hi) / 2, face);
      concrete.add(casting([
        [level, width - 0.07, 0.36, 0, -0.23],
        [level + 0.16, width - 0.034, 0.57, 0, -0.16],
        [gallery - 0.14, width - 0.034, 0.57, 0, -0.16],
        [gallery - 0.075, width - 0.042, 0.41, 0, -0.11],
      ], 0.016, [0.26, 0.58, 0.7, 0.35]), px, 0, pz, turn);
    }
  }
  elevation(0, w, d, 9);
  elevation(Math.PI, w, d, 9);
  elevation(-Math.PI / 2, d, w, 7);
  elevation(Math.PI / 2, d, w, 7);
  trim.box(w - 0.48, 0.26, d - 0.48, x, PIER_H + 0.045, z);
  shade.box(w - 0.84, 1.98, d - 0.84, x, PIER_H + 0.1, z);

  // The glazing uses these same bearings for the near reflections.
  return { x, z, level: waist, top: PIER_H, shoulder, head,
    plazaPitch, west: [w / 2, westInset, plazaPitch], side: [d / 2, inset, sidePitch] };
}
