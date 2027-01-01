import { FRONTAGE } from '../materials.js';
import { around, brickFace, face } from './StreetFront.js';
import { roofSheets } from './parts.js';

const { bronze, cornice, precast, windows, recess, slate, roofs, tires } = FRONTAGE;
const buff = precast;

// The mapped west extension is the drive-through canopy,
// and the shallow bay on Boush projects only above the sidewalk.
export const bankId = 407402047;
export function bankFootprint(ring) {
  return [ring[4], ring[5], ring[10], [ring[3][0], ring[11][1]]];
}

// Keep the bond on a common datum across the spandrels and turn it
// into the reveals. The two lobby bays sit well back from the piers.
function masonryBay(bricks, f, l, r, y, h, front = 0, back = -1.63, tint = buff) {
  f.band(l, r, y, h, front, buff, back);
  const skin = (a, b, offset, tone) => brickFace(bricks, a, b, h, tone, y, { offset, rise: y });
  const [a, b, c, d] = f.rect(l, r, front, back);
  skin(a, b, l, tint);
  skin(b, c, r, cornice);
  skin(d, a, l - front + back, cornice);
}

// Continuous bronze mullions pass the transoms on the two-storey
// windows. Narrower, higher lights over the doors and in the attic.
function screen(glass, f, l, r, bottom, head, n, depth, transoms = [], door = false) {
  const { point, band } = f;
  const dx = (r - l) / n, levels = [bottom, ...transoms, head];
  const tall = head - bottom > 6;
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
      const upper = k === levels.length - 1;
      const tint = tall ? (upper ? FRONTAGE.sky : windows[1]) : (upper ? windows[0] : slate);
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
  const left = -0.6, front = 2.87, back = -4.95;
  const canopy = rect(left, w, front, back);
  band(left, w, 3.16, 3.33, front, cornice, back);
  band(left, w, 3.33, 4.52, front, bronze, back);
  // Fold the warm metal skin around the fascia and both exposed
  // ends. The narrow standing folds catch light from across the street.
  around(mass, canopy, (side, i) => {
    if (i === 2) return;
    const n = Math.ceil(side.length / 0.32), pitch = side.length / n;
    side.band(0, side.length, 3.36, 4.48, 0.03, FRONTAGE.hotelGlass[1]);
    for (let j = 0; j < n; j++) {
      const x = (j + 0.5) * pitch;
      side.panel(x - 0.015, x + 0.015, 3.36, 4.48, bronze, 0.034);
      side.panel(x + 0.015, x + 0.036, 3.36, 4.48, cornice, 0.034);
    }
  });
  band(left - 0.07, w + 0.07, 4.52, 4.61, front + 0.07, bronze, back - 0.07);
  roofSheets(decks, canopy, 4.63, 0, 0.92);
  const beams = [left + 0.29, 3.4, 6.37, w - 0.29];
  const pitch = (front - 0.42 - back) / 4;
  for (let i = 1; i < beams.length; i++) {
    const a = beams[i - 1], b = beams[i], mid = (a + b) / 2;
    for (let j = 0; j < 4; j++) {
      const d = front - 0.42 - j * pitch;
      band(a + 0.11, b - 0.11, 3.111, 3.16, d - 0.012, precast, d - pitch + 0.012);
      if (j % 2) continue;
      band(mid - 0.48, mid + 0.48, 3.066, 3.111, d - 0.68, bronze, d - 0.94);
      band(mid - 0.43, mid + 0.43, 3.054, 3.066, d - 0.716, FRONTAGE.lintel, d - 0.904);
    }
  }
  for (const x of beams) {
    band(x - 0.095, x + 0.095, 2.96, 3.16, front - 0.16, bronze, back);
  }
  band(left + 0.13, w - 0.13, 2.92, 3.16, front - 0.22, bronze, front - 0.42);
}

// Shared sill and spandrel heights let the masonry turn the corner
// while the service-court windows sit deeper in the shade.
function pairedWindows(glass, f, wall, l, r, base, spandrel, depth) {
  wall(l, r, 0, 0.84, -0.12);
  wall(l, r, 3.11, 4.76, spandrel, -1.63, cornice);
  wall(l, r, 7.11, base - 0.18, spandrel, -1.63, cornice);
  for (const [y, h] of [[0.84, 3.11], [4.76, 7.11]]) {
    screen(glass, f, l, r, y, h, 5, depth);
    f.band(l, r, y - 0.14, y, y < 1 ? -0.05 : spandrel + 0.08, precast, depth - 0.04);
  }
}

// The projecting stair interrupts the Boush elevation between the
// three regular bays and the tall corner glass. Measure both wings
// from the mapped returns rather than dividing the wall evenly.
function streetFront(mass, bricks, glass, decks, f, ring, levels) {
  const { base, sill, head, parapet, cap } = levels;
  const { length: w, band } = f;
  const along = i => Math.hypot(ring[i][0] - ring[5][0], ring[i][1] - ring[5][1]);
  const start = along(6), end = along(9), pier = 1.04;
  const wall = (...args) => masonryBay(bricks, f, ...args);
  for (const [a, b, count] of [[0, start, 3], [end, w, 1]]) {
    // Deep piers frame the two lower floors. The north wing steps
    // back above them. Keep the short return over the corner glass.
    const north = a === 0, pitch = (b - a - pier) / count;
    const out = north ? -0.48 : 0;
    const upperStart = north ? a + 1.63 : a;
    if (north) wall(a, upperStart, base, parapet);
    wall(upperStart, b, base, sill, out);
    wall(upperStart, b, head, parapet, out);
    band(a, b, base - 0.18, base, -0.42, recess, -1.62);
    if (north) band(upperStart, b, base, base + 0.12, 0.015, cornice, out - 0.08);
    band(upperStart, b, parapet, parapet + 0.115, out + 0.085, slate, -1.63);
    if (north) band(a, upperStart, parapet, parapet + 0.115, 0.085, slate, -1.63);
    for (let j = 0; j <= count; j++) {
      const x = a + j * pitch, l = x + pier, r = x + pitch;
      wall(x, l, 0, base);
      if (!north || j) wall(x, l, sill, head, out);
      if (j === count) break;
      const jamb = Math.max(l, upperStart);
      screen(glass, f, jamb, r, sill, head, 5, out - 0.35);
      band(jamb, r, sill - 0.105, sill, out + 0.062, precast, out - 0.38);
      if (!north) {
        wall(l, r, 0, 0.47);
        screen(glass, f, l, r, 0.47, base - 0.18, 6, -1.25, [2.87, 5.93]);
        band(l, r, 0.39, 0.5, 0.035, precast, -1.34);
        continue;
      }
      pairedWindows(glass, f, wall, l, r, base, -0.34, -0.72);
    }
  }

  // Recess the ground-floor opening beneath the full width of the
  // projecting bay. Let the masonry return to the wall over the walk.
  wall(start, end, 0, 0.84);
  screen(glass, f, start, end, 0.84, 3.11, 6, -0.48);
  wall(start, end, 3.11, 3.68);
  const bay = face(mass, ring[7], ring[8]);
  const span = bay.length;
  const left = 2.85, right = span - 1.22;
  const cheek = (l, r, y, h) => masonryBay(bricks, bay, l, r, y, h, 0, -3.02);
  bay.band(0, span, 3.68, 3.88, -0.04, bronze, -3.02);
  cheek(0, span, 3.88, 4.74);
  cheek(0, left, 4.74, head);
  cheek(right, span, 4.74, head);
  screen(glass, bay, left, right, 4.74, head, 3, -0.76, [6.96, 9.86]);
  cheek(0, span, head, parapet);
  // Two raised brick cheeks flank a lower header. Wrap their coping
  // around the shallow roof well instead of capping the entire bay.
  const back = -4.16, deck = parapet + 0.19;
  bay.band(0, span, parapet - 0.55, deck, -0.15, roofs[1], back);
  roofSheets(decks, bay.rect(left, right, -0.56, back), deck + 0.012, 0);
  bay.band(left, right, deck, deck + 0.21, back + 0.16, slate, back);
  for (const [l, r] of [[0, left], [right, span]]) {
    masonryBay(bricks, bay, l, r, parapet, cap, 0, back);
    bay.band(l - 0.065, r + 0.065, cap, cap + 0.12, 0.075, slate, back - 0.065);
    roofSheets(decks, bay.rect(l, r, 0, back), cap + 0.132, 0);
  }
  masonryBay(bricks, bay, left, right, parapet, cap - 0.38, -0.12, -0.56);
  bay.band(left, right, cap - 0.38, cap - 0.27, -0.04, slate, -0.63);
}

// The top floor bridges the entrance and projects beyond both
// corners. Return the narrow end lights around the exposed cheeks,
// leaving a continuous pale soffit above the two-storey piers.
function freemasonFront(mass, bricks, glass, f, { base, sill, head, parapet }) {
  const { length: w, band, point } = f;
  const wall = (...args) => masonryBay(bricks, f, ...args);
  const left = -1.25, right = w + 0.94, out = 0.73;
  wall(left, right, base, sill, out);
  wall(left, right, head, parapet, out);
  band(left, right, base - 0.14, base, out, FRONTAGE.lintel, -1.62);
  band(left - 0.06, right + 0.06, parapet, parapet + 0.115, out + 0.08, slate, -1.63);
  for (const [a, b, east] of [[left, 0, true], [w, right, false]]) {
    const x = east ? a : b;
    band(a, b, sill, head, out - 0.13, bronze, -1.63);
    glass.panel(point(a + 0.055), point(b - 0.055), sill + 0.06, head - 0.06, recess, out - 0.1, windows[1]);
    const u = point(x, out - 0.19), v = point(x, -1.55);
    glass.panel(east ? v : u, east ? u : v, sill + 0.06, head - 0.06, recess, 0.028, windows[1]);
    band(a, b, sill - 0.09, sill, out + 0.05, precast, -1.64);
  }

  const pier = 1.06, pitch = (w - pier) / 3;
  for (let j = 0; j <= 3; j++) {
    const a = j * pitch, l = a + pier, r = a + pitch;
    wall(a, l, 0, base - 0.14);
    wall(a, l, sill, head, out);
    if (j === 3) break;
    screen(glass, f, l, r, sill, head, 7, out - 0.34);
    band(l, r, sill - 0.105, sill, out + 0.062, precast, out - 0.38);
    if (j === 2) {
      wall(l, r, 3.52, base - 0.14, -0.67);
      screen(glass, f, l, r, 0, 3.52, 6, -1.4, [2.39], true);
    } else {
      wall(l, r, 0, 0.47);
      screen(glass, f, l, r, 0.47, base - 0.14, 7, -1.25, [2.87, 5.52]);
      band(l, r, 0.39, 0.5, 0.035, precast, -1.34);
    }
  }
}

// Carry the recessed Boush wing around the service court. Full-height
// blade piers frame paired windows below a set-back ribbon of glass.
// Hold the brick ends forward where they meet the adjacent walls.
function courtFront(bricks, glass, f, count, { base, sill, head, parapet }) {
  const { length: w, band } = f;
  const wall = (...args) => masonryBay(bricks, f, ...args);
  const end = 1.63, pier = 0.92, pitch = (w - 2 * end + pier) / count;
  for (const [a, b] of [[0, end], [w - end, w]]) {
    wall(a, b, 0, parapet);
    band(a, b, parapet, parapet + 0.115, 0.085, slate, -1.63);
  }
  wall(end, w - end, base, sill, -0.48);
  wall(end, w - end, head, parapet, -0.48);
  band(end, w - end, parapet, parapet + 0.115, -0.395, slate, -1.63);
  band(end, w - end, base - 0.18, base, -0.46, recess, -1.62);
  band(end, w - end, base, base + 0.12, 0.015, cornice, -0.56);
  for (let j = 0; j < count; j++) {
    const l = end + j * pitch, r = l + pitch - pier;
    if (j) {
      wall(l - pier, l, 0, base);
      wall(l - pier, l, sill, head, -0.48);
    }
    screen(glass, f, l, r, sill, head, 5, -0.83);
    band(l, r, sill - 0.105, sill, -0.42, precast, -0.88);
    pairedWindows(glass, f, wall, l, r, base, -0.46, -0.94);
  }
}

export function boushBank(mass, bricks, glass, decks, { ring, top }) {
  const plan = bankFootprint(ring);
  const base = 8.18, sill = 10.13, head = 12.48, parapet = top + 1.06, cap = parapet + 1.14;
  const core = plan.map(([x, z], i) => [x + (i === 0 || i === 3 ? 1.55 : -1.55), z + (i < 2 ? 1.55 : -1.55)]);
  mass.block(core, { top: parapet - 0.6, tone: recess, roof: roofs[1] });
  const levels = { base, sill, head, parapet, cap };
  around(mass, plan, (f, i) => {
    if (i === 1) streetFront(mass, bricks, glass, decks, f, ring, levels);
    else if (i === 2) freemasonFront(mass, bricks, glass, f, levels);
    else courtFront(bricks, glass, f, i === 0 ? 3 : 5, levels);
  });
  portico(mass, decks, ring);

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
