import { roofSheets } from './parts.js';
import { FRONTAGE } from '../materials.js';
import { around, brickFace, face, lights, sash, windowBay } from './StreetFront.js';

const { cornice, lintel, masonry, precast, recess, roofs, slate, windows } = FRONTAGE;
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
  const garden = side === 'south', party = side === 'north';
  const ends = j => side === 'east' ? j === 0 || j === bays - 1 : garden && j === bays - 1;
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
      if (garden) {
        sash(glass, f, mid, 1.98, 0.44, 3.41, j);
      } else {
        // Louvered service openings off the rear lane.
        panel(l, r, 0.12, 3.46, recess, 0.05);
        for (let n = 0; n < 12; n++) panel(l + 0.12, r - 0.12, 0.26 + n * 0.25, 0.39 + n * 0.25, windows[1], 0.07);
      }
      if (loggia && garden) {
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

// The brick piers run down to the pavement. Wrap their bond into
// the deep openings, keeping the courses level across the two returns.
function brickBay(bricks, f, l, r, low, high, out, back) {
  f.band(l, r, low, high, out, buff, back);
  const [a, b, c, d] = f.rect(l, r, out, back);
  for (const [p, q, offset] of [[a, b, l], [b, c, r], [d, a, l + back - out]]) {
    brickFace(bricks, p, q, high, buff, low, { offset, rise: low });
  }
}

// At the two entrances the glazed wall folds back under the brick
// belt. The central doors line up with the scored apron.
function loftBase(mass, bricks, glass, f, l, r, j) {
  const corner = j === 0 || j === 6, door = j === 3;
  const depth = door ? -1.54 : j === 5 ? -1.13 : -0.34;
  const inner = face(mass, f.point(l, depth), f.point(r, depth));
  const w = r - l;
  f.band(l, r, 0, 3.63, depth, slate, -1.8);
  lights(glass, inner, 0, w, door ? 0.09 : 0.33, 2.63, door ? 4 : 3, FRONTAGE.bronze, j);
  lights(glass, inner, 0, w, 2.69, 3.58, door ? 4 : 3, FRONTAGE.bronze, j + 2);
  inner.band(0, w, 2.58, 2.71, 0.12, FRONTAGE.bronze);
  if (door) {
    for (const t of [w / 4, w / 2, 3 * w / 4]) inner.band(t - 0.045, t + 0.045, 0, 2.63, 0.14, slate);
    for (const t of [w / 2 - 0.16, w / 2 + 0.16]) inner.band(t - 0.027, t + 0.027, 0.81, 1.52, 0.23, lintel, 0.13);
    f.band(l - 0.25, r + 0.25, 3.22, 3.43, 1.21, slate, depth);
    f.band(l - 0.28, r + 0.28, 3.43, 3.53, 1.25, FRONTAGE.silver, depth);
  }
  const low = corner ? 4.02 : 4.78;
  brickBay(bricks, f, l, r, 3.63, low, 0, -1.78);
  f.band(l, r, 3.84, 3.97, 0.064, lintel);
  brickBay(bricks, f, l, r, 6.91, belt, 0, -1.78);
  f.band(l, r, low, 6.91, -0.32, lintel, -1.78);
  const upper = face(mass, f.point(l, -0.32), f.point(r, -0.32));
  lights(glass, upper, 0.07, w - 0.07, low, 6.91, corner ? 3 : 4, lintel, j);
  upper.band(0, w, 5.96, 6.04, 0.1, lintel);
  if (corner) gallery(f, l, r, 4.02, 0.82);
  else f.band(l, r, low - 0.11, low, 0.1, precast);
}

function boushFront(mass, bricks, formwork, glass, f, top) {
  const { point, band, length: w } = f;
  const floor = (top - belt) / 4;
  // Wider paired windows alternate with singles on either side of
  // the recessed entrance. Both ends turn into open balconies.
  const cuts = [0, 4.58, 9.71, 13.32, w - 14.4, w - 10.79, w - 5.66, w - 1.08];
  for (const [j, x] of cuts.entries()) {
    const l = x + 1.08, r = cuts[j + 1];
    const out = j === 3 || j === 4 ? 0.58 : 0.36;
    brickBay(bricks, f, x, l, 0, 3.84, 0.12, -1.79);
    brickBay(bricks, f, x, l, 3.84, top, out, -1.58);
    for (const y of [2.22, 3.84, 5.46, 11.28]) {
      band(x, l, y, y + 0.13, y < 3 ? 0.16 : out + 0.04, lintel);
    }
    if (j === cuts.length - 1) break;
    loftBase(mass, bricks, glass, f, l, r, j);
    const end = j === 0 || j === 6;
    const depth = end ? -1.26 : j === 3 ? -0.58 : -0.32;
    const wall = face(mass, point(l, depth), point(r, depth));
    band(l, r, belt, top, depth, lintel, -1.48);
    brickFace(formwork, point(l, depth), point(r, depth), top, FRONTAGE.exchangeStone, belt,
      { scale: 1.86, offset: l, rise: belt });
    for (let k = 0; k < 4; k++) {
      const y = belt + k * floor, open = end && k > 0;
      const sill = y + (open ? 0.1 : 0.67), head = y + floor - 0.54;
      const margin = end ? 0.29 : 0.43;
      lights(glass, wall, margin, r - l - margin, sill, head, end || r - l < 3 ? 2 : 4, lintel, j + k);
      wall.band(margin, r - l - margin, head - 1.09, head - 1, 0.12, lintel);
      if (open) {
        gallery(f, l, r, y);
      } else {
        wall.band(margin - 0.09, r - l - margin + 0.09, sill - 0.11, sill, 0.2, precast);
        for (const h of [0.24, floor - 0.21]) wall.panel(0, r - l, y + h, y + h + 0.03, cornice, 0.03);
      }
    }
  }
  band(0, w, 7.4, belt - 0.16, 0.61, precast, -1.63);
  band(0, w, belt - 0.16, belt, 0.69, lintel, -1.63);

  // The lower cornice recedes behind the two corner towers. The
  // shallow central step follows the projecting entrance piers.
  const cap = (l, r, rise, out, back) => {
    band(l, r, top - 0.39, top - 0.18, out - 0.14, cornice, back);
    band(l, r, top - 0.18, top + rise, out, precast, back);
    band(l - 0.09, r + 0.09, top + rise, top + rise + 0.16, out + 0.16, lintel, back - 0.12);
  };
  cap(5.66, cuts[3], 0.41, 0.52, -1.62);
  cap(cuts[3], cuts[4] + 1.08, 1.03, 0.97, -3.46);
  cap(cuts[4] + 1.08, w - 5.66, 0.41, 0.52, -1.62);
  for (const x of [0, w - 5.66]) {
    cap(x, x + 5.66, 1.54, 0.87, -5.47);
    band(x - 0.19, x + 5.85, top + 1.7, top + 1.84, 1.21, FRONTAGE.silver, -5.71);
  }
}

export function boushLofts(mass, bricks, formwork, glass, decks, { ring, top }) {
  const front = face(mass, ring[5], ring[6]);
  const { length: w, rect } = front;
  const podium = [...ring.slice(0, 5), front.point(0, -1.76), front.point(w, -1.76)];
  mass.block(podium, { top: belt, tone: buff, roof: roofs[2], edges: false });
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
  boushFront(mass, bricks, formwork, glass, front, top);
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

// The street doors and the two loading bays share their jamb lines
// with the flush paving at Boush and along Greens Court.
export const greensEntry = { half: 1.17, depth: 1.47 };
export const courtInset = 0.56;
export function courtBays(length) {
  const pitch = length / 10;
  return Array.from({ length: 10 }, (_, j) => {
    const x = pitch * (j + 0.5);
    return { l: x - 1.49, r: x + 1.49, loading: j === 1 || j === 8 };
  });
}

// A continuous running bond turns into the jambs. Keep the windows
// and the freight doors inside the mapped wall, clear of the lane.
function courtWall(mass, bricks, glass, side, top) {
  const { point, band, length: w } = side;
  const back = -courtInset;
  const wall = (l, r, y, h, out = 0) => {
    band(l, r, y, h, out, masonry[0], back);
    const [a, b, c, d] = side.rect(l, r, out, back);
    for (const [from, to, offset] of [[a, b, l], [b, c, r], [d, a, l + back - out]]) {
      brickFace(bricks, from, to, h, masonry[0], y, { offset, rise: y });
    }
  };
  const bays = courtBays(w);
  let last = 0;
  for (const [j, { l, r, loading }] of bays.entries()) {
    wall(last, l, 0, top);
    const span = r - l;
    const bay = face(mass, point(l, -0.34), point(r, -0.34));
    const opening = (low, high) => {
      band(l, r, low, high, -0.34, recess, back);
      lights(glass, bay, 0, span, low, high, 3, slate, j);
      bay.band(0, span, high - 0.69, high - 0.61, 0.13, slate);
      band(l - 0.09, r + 0.09, low - 0.14, low, 0.12, lintel, -0.36);
      band(l - 0.14, r + 0.14, high, high + 0.23, 0.045, masonry[1], -0.14);
    };
    if (loading) {
      const door = face(mass, point(l, back), point(r, back));
      lights(glass, door, 0, span, 2.68, 3.48, 4, slate, j);
      for (const t of [0, span / 2, span]) door.band(t - 0.05, t + 0.05, 0, 2.68, 0.09, slate);
      for (const y of [0.18, 1.36, 2.59]) door.band(0, span, y, y + 0.09, 0.08, slate);
      band(l - 0.21, r + 0.21, 3.48, 3.75, 0.08, precast, back);
    } else {
      wall(l, r, 0, 1.19);
      opening(1.19, 3.33);
    }
    wall(l, r, loading ? 3.48 : 3.33, 4.87, -0.07);
    opening(4.87, 7.13);
    wall(l, r, 7.13, top, -0.07);
    last = r;
  }
  wall(last, w, 0, top);
}

// A high dressed parapet on Boush returns onto the two brick ends.
// Step down over the long middle run, exposing the flat sheet roof.
function courtRoof(mass, bricks, decks, ring, side, top) {
  roofSheets(decks, ring, top + 0.018, 0);
  const { length: w, point, band } = side;
  for (const [a, b, rise] of [[0, w / 5, 0.66], [w / 5, w * 0.8, 0.24], [w * 0.8, w, 0.5]]) {
    band(a, b, top, top + rise, 0, masonry[0], -0.39);
    brickFace(bricks, point(a), point(b), top + rise, masonry[0], top, { offset: a, rise: top });
    band(a, b, top + rise, top + rise + 0.13, 0.085, cornice, -0.48);
  }
  for (const i of [1, 2]) {
    const end = face(mass, ring[i], ring[i + 1]);
    const height = top + (i === 1 ? 0.5 : 0.24);
    end.band(0, end.length, top, height, 0, masonry[2], -0.34);
    end.band(0, end.length, height, height + 0.13, 0.05, cornice, -0.41);
  }
}

// The shop front is pale cast masonry over a steel display window.
// Recess the upper lights between full-depth piers and carry the
// cornice across the whole opening, with a higher centre panel.
function shopHead(mass, formwork, glass, front, top) {
  const { point, length: w, band } = front;
  const pitch = (w - 1.26) / 5;
  const stone = (l, r, y, h, out) => {
    band(l, r, y, h, out, precast, -0.62);
    brickFace(formwork, point(l, out), point(r, out), h, FRONTAGE.paint[0], y,
      { scale: 2.2, offset: l, rise: y });
  };
  stone(0, w, 3.84, 4.44, 0.1);
  band(0, w, 4.03, 4.22, 0.33, slate);
  band(0, w, 4.31, 4.46, 0.24, lintel);
  let last = 0;
  for (let i = 0; i < 5; i++) {
    const x = 0.63 + pitch * (i + 0.5), l = x - 0.64, r = x + 0.64;
    stone(last, l, 4.44, 7.78, 0.1);
    const bay = face(mass, point(l, -0.36), point(r, -0.36));
    band(l, r, 4.44, 7.78, -0.36, slate, -0.62);
    lights(glass, bay, 0, r - l, 4.44, 6.91, 1, slate, i);
    lights(glass, bay, 0, r - l, 6.91, 7.78, 2, slate, i + 1);
    bay.band(0, r - l, 6.86, 6.96, 0.14, slate);
    last = r;
  }
  stone(last, w, 4.44, 7.78, 0.1);
  stone(0, w, 7.78, top + 0.64, 0.1);
  band(0, w, 7.78, 7.97, 0.26, slate, -0.36);
  band(-0.08, w + 0.08, 7.97, 8.12, 0.41, lintel, -0.22);
  band(-0.14, w + 0.14, top + 0.64, top + 0.82, 0.38, lintel, -0.72);
  stone(1.09, w - 1.09, top + 0.82, top + 1.26, 0.08);
  band(0.97, w - 0.97, top + 1.26, top + 1.4, 0.2, lintel, -0.66);
}

export function greensCorner(mass, bricks, formwork, glass, decks, { ring, top }) {
  const front = face(mass, ring[3], ring[0]);
  const { band, point, length: w, rect } = front;
  const side = face(mass, ring[0], ring[1]);
  const lane = [side.point(courtInset, -courtInset), side.point(side.length, -courtInset)];
  // Cut the two display windows back to a central pair of doors.
  // The brick side walls carry the upper floor over the vestibule.
  const { half, depth } = greensEntry;
  const a = w / 2 - half, b = w / 2 + half;
  const ground = [...lane, ring[2], ring[3], point(0.5), point(0.5, -0.34),
    point(a, -0.34), point(a, -depth), point(b, -depth), point(b, -0.34),
    point(w - 0.5, -0.34), point(w - 0.5)];
  mass.block(ground, { top: 3.84, tone: slate, edges: false });
  const upper = [...lane, ring[2], point(0, -courtInset)];
  mass.block(upper, { base: 3.84, top, tone: masonry[2], roof: roofs[1], soffit: true, edges: false });
  for (const t of [0, w - 0.52]) {
    band(t, t + 0.52, 0, 3.84, 0.11, precast, -0.4);
    band(t, t + 0.52, 0, 0.57, 0.17, cornice, -0.4);
  }
  for (const [l, r] of [[0.52, a], [b, w - 0.52]]) {
    const display = face(mass, point(l, -0.34), point(r, -0.34));
    lights(glass, display, 0, r - l, 0.53, 2.71, 2, slate);
    lights(glass, display, 0, r - l, 2.71, 3.6, 4, slate);
    band(l, r, 0, 0.51, 0.04, cornice, -0.36);
    band(l, r, 0.51, 0.59, 0.12, lintel, -0.36);
  }
  const entry = face(mass, point(a, -depth), point(b, -depth));
  lights(glass, entry, 0, b - a, 0.06, 2.56, 2, FRONTAGE.bronze);
  lights(glass, entry, 0, b - a, 2.56, 3.59, 3, FRONTAGE.bronze);
  // Close the soffit above the recessed entrance, including both
  // returns from the doors to the inside of the display windows.
  band(a, b, 3.59, 3.84, -0.34, slate, -depth);
  entry.band(0, b - a, 2.54, 2.64, 0.14, slate);
  entry.band(half - 0.05, half + 0.05, 0, 2.54, 0.14, slate);
  for (const t of [a, b]) {
    band(t - 0.07, t + 0.07, 0, 3.64, -0.18, slate, -1.52);
    band(t - 0.07, t + 0.07, 2.6, 2.73, -0.12, lintel, -1.52);
  }
  shopHead(mass, formwork, glass, front, top);
  courtWall(mass, bricks, glass, side, top);
  brickFace(bricks, ring[1], ring[2], top, masonry[0]);
  courtRoof(mass, bricks, decks, ring, side, top);
  mass.loft(rect(0.49, w - 0.49, 1.31, -0.34), rect(0.49, w - 0.49, 0.21, -0.34),
    2.94, 3.84, slate, { cap: true, soffit: true });
}
