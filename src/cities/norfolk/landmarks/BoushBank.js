import { FRONTAGE } from '../materials.js';
import { around, brickFace, face } from './StreetFront.js';
import { roofSheets } from './parts.js';

const { bronze, cornice, precast, windows, recess, slate, roofs, tires } = FRONTAGE;
const buff = precast;

// 403 Boush. The mapped west extension is the drive-through canopy,
// and the shallow bay on Boush projects only above the sidewalk.
export const bankId = 407402047;
export function bankFootprint(ring) {
  return [ring[4], ring[5], ring[10], [ring[3][0], ring[11][1]]];
}

// Keep the bond on a common datum across the spandrels and turn it
// into the reveals. The two lobby bays sit well back from the piers.
function masonryBay(bricks, f, l, r, y, h, front = 0, back = -1.63) {
  f.band(l, r, y, h, front, buff, back);
  const skin = (a, b, offset) => brickFace(bricks, a, b, h, buff, y, { offset, rise: y });
  const [a, b, c, d] = f.rect(l, r, front, back);
  skin(a, b, l);
  skin(b, c, r);
  skin(d, a, l - front + back);
}

// Continuous bronze mullions pass the transoms on the two-storey
// windows. Narrower, higher lights over the doors and in the attic.
function screen(glass, f, l, r, bottom, head, n, depth, transoms = [], door = false) {
  const { point, band } = f;
  const dx = (r - l) / n, levels = [bottom, ...transoms, head];
  band(l, r, bottom, head, depth, bronze, -1.68);
  for (const y of transoms) band(l, r, y - 0.034, y + 0.034, depth + 0.072, bronze, depth);
  for (let j = 0; j < n; j++) {
    const x = l + j * dx;
    const leaf = door && (j === 2 || j === 3);
    if (leaf) {
      band(x, x + dx, 0, 2.4, depth + 0.16, bronze, depth);
      band(x + 0.04, x + dx - 0.04, 0.04, 0.24, depth + 0.18, FRONTAGE.hotelGlass[1], depth + 0.15);
      const pull = j === 2 ? x + dx - 0.146 : x + 0.146;
      band(pull - 0.021, pull + 0.021, 0.81, 1.58, depth + 0.292, FRONTAGE.shop, depth + 0.254);
      for (const y of [0.86, 1.49]) {
        band(pull - 0.03, pull + 0.03, y, y + 0.041, depth + 0.261, bronze, depth + 0.156);
      }
      band(x + 0.02, x + dx - 0.02, 2.32, 2.39, depth + 0.21, bronze, depth + 0.16);
      band(x, x + dx, 0, 0.041, depth + 0.28, FRONTAGE.silver, depth);
    }
    if (j) band(x - 0.033, x + 0.033, bottom, head, depth + 0.115, bronze, depth);
    for (let k = 1; k < levels.length; k++) {
      const tint = k === levels.length - 1 ? windows[0] : slate;
      if (leaf && k === 1) {
        glass.panel(point(x + 0.085), point(x + dx - 0.085), 0.24, 2.3, recess, depth + 0.18, windows[1]);
        continue;
      }
      glass.panel(point(x + 0.041), point(x + dx - 0.041), levels[k - 1] + 0.042,
        levels[k] - 0.042, k === 1 && bottom < 1 ? tires : recess, depth + 0.029, tint);
    }
  }
}

// The fascia returns around the drive. Suspend the outside corner
// from the cantilever so the full mapped lane is open underneath.
function portico(mass, decks, ring) {
  const { band, rect, length: w } = face(mass, ring[12], ring[0]);
  const front = 1.89, back = -5.04;
  band(0, w, 3.16, 3.33, front, cornice, back);
  // Fold the bronze panels over both exposed ends of the canopy.
  // Keep the narrow shadow joints in line with the soffit trays.
  band(0, w, 3.33, 4.34, front, bronze, back);
  const skin = FRONTAGE.hotelGlass[1];
  const beams = [0.29, 3.4, 6.37, w - 0.29];
  for (let i = 1; i < beams.length; i++) {
    const a = beams[i - 1], b = beams[i], mid = (a + b) / 2;
    const l = i === 1 ? 0 : a, r = i === 3 ? w : b;
    for (const [u, v] of [[l, mid], [mid, r]]) {
      band(u + 0.011, v - 0.011, 3.38, 4.3, front + 0.036, skin, front);
    }
    for (let j = 0; j < 4; j++) {
      const d = front - 0.42 - j * 1.62;
      band(a + 0.11, b - 0.11, 3.111, 3.16, d - 0.012, precast, d - 1.608);
      if (j % 2) continue;
      band(mid - 0.48, mid + 0.48, 3.066, 3.111, d - 0.68, bronze, d - 0.94);
      band(mid - 0.43, mid + 0.43, 3.054, 3.066, d - 0.716, FRONTAGE.lintel, d - 0.904);
    }
  }
  for (let i = 0; i < 4; i++) {
    const d = back + i * (front - back) / 4;
    for (const x of [-0.036, w]) band(x, x + 0.036, 3.38, 4.3, d + (front - back) / 4 - 0.011, skin, d + 0.011);
  }
  band(-0.07, w + 0.07, 4.34, 4.43, front + 0.07, bronze, back - 0.07);
  roofSheets(decks, rect(0, w, front, back), 4.45, 0, 0.92);
  for (const x of beams) {
    band(x - 0.095, x + 0.095, 2.96, 3.16, front - 0.16, bronze, back);
  }
  band(0.13, w - 0.13, 2.92, 3.16, front - 0.22, bronze, front - 0.42);
}

export function boushBank(mass, bricks, glass, decks, { ring, top }) {
  const plan = bankFootprint(ring);
  const base = 8.18, sill = 10.13, head = 12.48, parapet = top + 1.06;
  const core = plan.map(([x, z], i) => [x + (i === 0 || i === 3 ? 1.55 : -1.55), z + (i < 2 ? 1.55 : -1.55)]);
  mass.block(core, { top: parapet - 0.6, tone: recess, roof: roofs[1] });
  around(mass, plan, (f, i) => {
    const { length: w, band } = f;
    const front = i === 2, street = i === 1;
    const n = i % 2 ? 5 : 3, pier = 1.04, pitch = (w - pier) / n;
    const wall = (...args) => masonryBay(bricks, f, ...args);
    // The Freemason parapet oversails both ends of the ground floor.
    // A narrow light turns the corner above the recessed lobby.
    const out = front ? 0.54 : 0;
    const left = front ? -1.13 : 0, right = front ? w + 0.78 : w;
    wall(left, right, base, sill, out);
    wall(left, right, head, parapet, out);
    band(left, right, base - 0.12, base, out + 0.018, cornice, -1.62);
    band(left - 0.065, right + 0.065, parapet, parapet + 0.115, out + 0.085, slate, -1.63);
    for (let j = 0; j <= n; j++) {
      const a = j * pitch, l = a + pier, r = a + pitch;
      wall(a, l, 0, base);
      wall(a, l, sill, head, out);
      // The projecting tower closes the bay above the first storey.
      if (street && j === 3) {
        wall(l, r, 0, 0.84);
        screen(glass, f, l, r, 0.84, 3.11, 5, -0.38);
        wall(l, r, 3.11, 3.68);
        continue;
      }
      if (j === n) break;
      screen(glass, f, l, r, sill, head, front ? 7 : 5, out - 0.24);
      band(l, r, sill - 0.105, sill, out + 0.062, precast, out - 0.33);
      if (front && j === 2) {
        wall(l, r, 3.52, base, -0.43);
        screen(glass, f, l, r, 0, 3.52, 6, -1.4, [2.39], true);
      } else if (front || (street && j === 4)) {
        wall(l, r, 0, 0.47);
        screen(glass, f, l, r, 0.47, base, 6, -1.25, [2.87, 5.93]);
        band(l, r, 0.39, 0.5, 0.035, precast, -1.34);
      } else {
        wall(l, r, 0, 0.84);
        wall(l, r, 3.11, 4.76);
        wall(l, r, 7.11, base);
        for (const [y, h] of [[0.84, 3.11], [4.76, 7.11]]) {
          screen(glass, f, l, r, y, h, 5, -0.38);
          band(l, r, y - 0.11, y, 0.045, precast, -0.42);
        }
      }
    }
    if (front) {
      screen(glass, f, left + 0.13, 0, sill, head, 1, out - 0.21);
      wall(left, left + 0.13, sill, head, out);
      wall(w, right, sill, head, out);
    }
  });
  portico(mass, decks, ring);

  // The mapped stair projects over the Boush walk. Wrap both cheeks
  // in brick, with a recessed slot of glass running past the landings.
  const bay = face(mass, ring[7], ring[8]);
  const w = bay.length, cap = parapet + 1.14;
  const pier = (l, r, y, h) => masonryBay(bricks, bay, l, r, y, h, 0, -1.6);
  pier(0, w, 3.68, 4.74);
  pier(0, 2.85, 4.74, head);
  pier(w - 1.22, w, 4.74, head);
  pier(0, w, head, cap);
  screen(glass, bay, 2.85, w - 1.22, 4.74, head, 3, -0.37, [6.96, 9.86]);
  bay.band(-0.09, w + 0.09, cap, cap + 0.16, 0.11, slate, -4.25);
  bay.band(0, w, parapet - 0.55, cap, -1.59, buff, -4.16);
  // Step the recessed plant enclosure down behind the Boush parapet.
  const roof = face(mass, plan[0], plan[1]);
  roofSheets(decks, core, parapet - 0.57, 0);
  roof.band(3.8, 11.64, parapet - 0.6, parapet - 0.21, -5.53, slate, -10.49);
  roof.band(4.1, 11.3, parapet - 0.21, cap - 0.35, -5.9, recess, -10.12);
  for (let j = 0; j < 5; j++) {
    const y = parapet - 0.12 + j * 0.18;
    roof.band(4.08, 11.32, y, y + 0.085, -5.81, roofs[1], -10.2);
  }
  roof.band(4, 11.4, cap - 0.35, cap - 0.13, -5.8, roofs[0], -10.22);
  roofSheets(decks, roof.rect(4.1, 11.3, -5.93, -10.08), cap - 0.11, 0, 1.13);
}
