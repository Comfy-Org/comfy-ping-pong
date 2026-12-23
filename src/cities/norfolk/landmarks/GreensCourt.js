import { roofSheets } from './parts.js';
import { FRONTAGE } from '../materials.js';
import { around, brickFace, face, sash, windowBay } from './StreetFront.js';

const { cornice, lintel, masonry, precast, recess, roofs, sky, slate, windows } = FRONTAGE;
const belt = 7.94, buff = masonry[3];

// The corner loggia opens onto both Boush and the school garden. Measure
// the two elevations from the same corner post, with the glass set well
// behind the masonry. The lowest row above the belt has a solid sill.
function gallery({ band, panel }, l, r, y, projection = 0) {
  band(l, r, y - 0.21, y, projection + 0.19, cornice, projection ? 0 : -1.42);
  band(l, r, y - 0.14, y, projection + 0.21, lintel, projection + 0.16);
  band(l, r, y + 0.98, y + 1.06, projection + 0.15, lintel, projection + 0.06);
  if (projection) {
    for (const x of [l, r]) {
      band(x - 0.04, x + 0.04, y, y + 1.06, projection + 0.15, lintel, projection + 0.06);
      band(x - 0.04, x + 0.04, y + 0.98, y + 1.06, projection + 0.06, lintel);
    }
  }
  panel(l, r, y + 0.09, y + 0.16, lintel, projection + 0.12);
  const n = Math.ceil((r - l) / 0.16);
  for (let j = 1; j < n; j++) {
    const x = l + (r - l) * j / n;
    panel(x - 0.021, x + 0.021, y + 0.15, y + 1, lintel, projection + 0.11);
  }
}

function pier(bricks, { point, band }, l, r, base, crown) {
  band(l, r, base, crown, 0.14, buff, -1.46);
  brickFace(bricks, point(l, 0.14), point(r, 0.14), crown, buff, base, { scale: 1 });
  for (const y of [2.21, 3.88, 5.46, 7.42, 11.28]) {
    if (y > base) band(l, r, y, y + 0.135, 0.185, lintel);
  }
  band(l - 0.04, r + 0.04, crown - 0.24, crown, 0.24, lintel, -0.16);
}

// Two continuous storeys of brick under the lighter panelled bays.
// Above the podium the projecting piers carry separate stepped roof
// fascias. Keep the parapet over the balconies open underneath.
function elevation(bricks, glass, f, bays, top, side) {
  const { length: w, point, panel, band } = f;
  const width = 1.06, pitch = (w - width) / bays, dy = (top - belt) / 4;
  const street = side === 'west', garden = side === 'south', party = side === 'north';
  const ends = j => (street || side === 'east') ? j === 0 || j === bays - 1 : garden && j === bays - 1;
  if (!party) {
    brickFace(bricks, point(0), point(w), belt, buff);
    band(0, w, 3.88, 4.015, 0.09, lintel);
    band(0, w, 7.42, belt, 0.24, precast, -0.15);
    band(0, w, belt - 0.16, belt, 0.33, lintel, -0.23);
  }
  for (let j = 0; j <= bays; j++) {
    const x = j * pitch, raised = ends(j) || ends(j - 1);
    const shared = party || (garden && x > 10.6 && x < 26);
    pier(bricks, f, x, x + width, shared ? belt : 0, top + (raised ? 0.82 : 0.16));
    if (j === bays) break;
    const l = x + width, r = x + pitch, mid = (l + r) / 2;
    const loggia = ends(j);
    if (!shared) {
      if (street && j % 2 === 1) {
        const door = j === 3;
        panel(l, r, 0.02, 3.87, recess, 0.04);
        for (let p = 0; p < 2; p++) {
          const a = p ? mid : l, b = p ? r : mid;
          glass.panel(point(a + 0.055), point(b - 0.055), door ? 0.08 : 0.45, 2.77, windows[2], 0.07, sky);
          glass.panel(point(a + 0.055), point(b - 0.055), 2.86, 3.79, windows[1], 0.07, sky);
        }
        if (door) {
          band(l - 0.26, r + 0.26, 3.01, 3.22, 1.56, slate);
          band(l - 0.29, r + 0.29, 3.22, 3.32, 1.59, lintel);
          for (const x of [mid - 0.18, mid + 0.18]) panel(x - 0.04, x + 0.04, 0.78, 1.49, lintel, 0.11);
        }
      } else if (street || garden) {
        sash(glass, f, mid, 1.98, 0.44, 3.41, j);
      } else {
        // Louvered service openings off the rear lane.
        panel(l, r, 0.12, 3.46, recess, 0.05);
        for (let n = 0; n < 12; n++) panel(l + 0.12, r - 0.12, 0.26 + n * 0.25, 0.39 + n * 0.25, windows[1], 0.07);
      }
      if (loggia && (street || garden)) {
        sash(glass, f, mid, 2.37, 4.06, 6.94, j + 3);
        gallery(f, l, r, 4.02, 0.89);
      } else sash(glass, f, mid, 2.21, 4.56, 6.94, j + 3);
    }
    const depth = loggia ? -1.28 : j % 3 === 1 ? -0.36 : -0.12;
    band(l, r, belt, top, depth, lintel, -1.48);
    if (loggia) band(l, r, belt, belt + 0.53, 0.09, precast, -1.35);
    for (let k = 0; k < 4; k++) {
      const y = belt + dy * k;
      const balcony = loggia && k > 0;
      const span = balcony ? 2.45 : j % 3 === 1 ? 1.72 : 2.17;
      if (!loggia && j % 3 === 2) {
        for (const offset of [-0.73, 0.73]) sash(glass, f, mid + offset, 0.95, y + 0.67, y + dy - 0.68, j + k, depth);
      } else sash(glass, f, mid, span, y + (balcony ? 0.09 : 0.67), y + dy - 0.68, j + k * 2, depth);
      if (balcony) gallery(f, l, r, y);
      else {
        panel(l, r, y + 0.31, y + 0.343, cornice, depth + 0.02);
        panel(l, r, y + dy - 0.4, y + dy - 0.37, cornice, depth + 0.02);
      }
    }
    if (loggia) {
      band(l - width, r + width, top - 0.24, top + 1.36, 0.43, cornice, -1.52);
      band(l - width - 0.04, r + width + 0.04, top + 1.36, top + 1.51, 0.54, lintel, -1.57);
    }
  }
  const start = ends(0) ? pitch + width : 0;
  const end = ends(bays - 1) ? w - pitch - width : w;
  band(start, end, top - 0.08, top + 0.55, 0.04, cornice, -1.52);
  band(start, end, top + 0.55, top + 0.7, 0.17, lintel, -1.57);
}

export function boushLofts(mass, bricks, glass, decks, { ring, top }) {
  const front = face(mass, ring[5], ring[6]);
  const { length: w, rect } = front;
  mass.block(ring, { top: belt, tone: buff, roof: roofs[2], edges: false });
  // Leave a light well over the podium, inside the four deep roof
  // ranges. The roof layout is inferred from the depth of the lot.
  const court = rect(10.3, w - 10.3, -15, -35).reverse();
  mass.block(rect(1.37, w - 1.37, -1.37, -49.1),
    { base: belt, top, holes: [court], tone: precast, roof: roofs[0], edges: false });
  // Four membrane runs stop at the open court. Carry the seams
  // around the sides of the lift housings and across the exposed deck.
  for (const [l, r, near, far] of [[1.37, w - 1.37, 1.37, 15], [1.37, 10.3, 15, 35],
    [w - 10.3, w - 1.37, 15, 35], [1.37, w - 1.37, 35, 49.1]]) {
    roofSheets(decks, rect(l, r, -near, -far), top + 0.018, 0, 1.08);
  }
  roofSheets(decks, rect(10.3, w - 10.3, -15, -35), belt + 0.02, 0);
  elevation(bricks, glass, front, 7, top, 'west');
  elevation(bricks, glass, face(mass, ring[6], ring[0]), 11, top, 'north');
  elevation(bricks, glass, face(mass, ring[0], ring[2]), 7, top, 'east');
  elevation(bricks, glass, face(mass, ring[2], ring[5]), 11, top, 'south');
  around(mass, court, f => {
    const { length, band } = f, n = Math.round(length / 3.8);
    band(0, length, top, top + 0.45, 0.07, lintel, -0.38);
    for (let k = 0; k < 4; k++) {
      const y = belt + (top - belt) * k / 4;
      for (let j = 0; j < n; j++) windowBay(f, (j + 0.5) * length / n, 1.92, y + 0.72, 2.09, j + k);
    }
  });
  // Return the raised cornices over the corner loggias, with a
  // recessed shadow line under each broad, pale metal cap.
  for (const l of [-0.31, w - 5.46]) {
    front.band(l, l + 5.77, top, top + 1.28, -1.42, buff, -4.6);
    front.band(l, l + 5.77, top + 1.28, top + 1.54, 0.68, cornice, -4.72);
    front.band(l - 0.18, l + 5.95, top + 1.54, top + 1.7, 0.93, lintel, -4.9);
  }
  // Set the lift and stair heads back from the street edge.
  for (const [x, d, h] of [[5.3, 14, 1.65], [w - 5.6, 34, 2.76]]) {
    const room = rect(x - 2.47, x + 2.47, -d, -d - 7.1);
    mass.block(room, { base: top, top: top + h, tone: precast, edges: false });
    around(mass, room, ({ point, length, panel, band }) => {
      brickFace(bricks, point(0), point(length), top + h, buff, top);
      panel(0.39, length - 0.39, top + 0.48, top + h - 0.25, slate, 0.04);
      for (let y = top + 0.56; y < top + h - 0.28; y += 0.21) {
        band(0.39, length - 0.39, y, y + 0.064, 0.12, windows[0]);
      }
    });
    mass.block(rect(x - 2.67, x + 2.67, -d + 0.2, -d - 7.3),
      { base: top + h, top: top + h + 0.23, tone: lintel, roof: roofs[1], soffit: true, edges: false });
  }
}

// 430 Boush. The narrow two-storey shop has one dressed end, a long
// brick return to Greens Court and a blind party wall to the south.
export function greensCorner(mass, bricks, glass, { ring, top }) {
  const front = face(mass, ring[3], ring[0]);
  const { band, panel, point, length: w, rect } = front;
  mass.block(ring, { top, tone: masonry[2], roof: roofs[1] });
  band(0, w, 0, top + 0.64, 0.1, precast, -0.65);
  band(0, w, 0, 0.53, 0.17, cornice);
  band(0, w, 4.03, 4.34, 0.36, slate);
  band(0, w, 7.78, 8.04, 0.31, slate);
  band(-0.14, w + 0.14, top + 0.64, top + 0.82, 0.38, lintel, -0.72);
  band(1.09, w - 1.09, top + 0.82, top + 1.26, 0.08, precast, -0.56);
  band(0.97, w - 0.97, top + 1.26, top + 1.4, 0.2, lintel, -0.66);
  const pitch = (w - 1.26) / 5;
  for (let i = 0; i < 5; i++) {
    const x = 0.63 + pitch * (i + 0.5);
    panel(x - 0.69, x + 0.69, 4.34, 7.79, slate, 0.13);
    glass.panel(point(x - 0.57), point(x + 0.57), 4.52, 7.62, windows[2], 0.16, sky);
    panel(x - 0.61, x + 0.61, 6.87, 6.97, slate, 0.19);
    panel(x - pitch / 2, x + pitch / 2, i === 2 ? 0 : 0.54, 3.57, recess, 0.18);
    glass.panel(point(x - 0.76), point(x + 0.76), i === 2 ? 0.1 : 0.68, 3.42, windows[0], 0.21, sky);
  }
  mass.loft(rect(0.49, w - 0.49, 1.31, 0.1), rect(0.49, w - 0.49, 0.21, 0.1),
    2.94, 3.84, slate, { cap: true, soffit: true });
  const side = face(mass, ring[0], ring[1]);
  brickFace(bricks, ring[0], ring[1], top, masonry[0]);
  brickFace(bricks, ring[1], ring[2], top, masonry[0]);
  side.band(0, side.length, top, top + 0.34, 0.06, masonry[0], -0.42);
  side.band(0, side.length, top + 0.34, top + 0.47, 0.13, cornice, -0.46);
  for (let j = 0; j < 10; j++) {
    const x = (j + 0.5) * side.length / 10;
    windowBay(side, x, 2.89, 4.87, 2.26, j, 0, 3);
    if (j === 1 || j === 8) side.panel(x - 1.42, x + 1.42, 0.04, 3.48, slate, 0.04);
    else windowBay(side, x, 2.89, 1.19, 2.14, j, 0, 3);
  }
  // A low, hipped roof monitor behind the stepped street parapet.
  const base = rect(2.8, w - 2.8, -9, -37);
  mass.block(base, { base: top, top: top + 0.77, tone: slate, edges: false });
  mass.loft(base, rect(w / 2 - 0.12, w / 2 + 0.12, -11, -35), top + 0.77, top + 1.65, roofs[0], { cap: true });
}
