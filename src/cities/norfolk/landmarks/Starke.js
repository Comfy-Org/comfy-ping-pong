import { roofSheets } from './parts.js';
import { FRONTAGE } from '../materials.js';
import { around, brickFace, face, lights, shopWindows } from './StreetFront.js';

const { masonry, precast, cornice, lintel, bronze, officeGlass, windows, roofs, slate, recess, tires, sky } = FRONTAGE;

// The bronze grid spans three storeys. Keep its blue reflected
// lights separate from the opaque spandrels in the same frame.
function curtain(glass, { band, point }, l, r, base, top) {
  const n = Math.round((r - l) / 1.54), w = (r - l) / n;
  const pitch = (top - base) / 3;
  band(l, r, base, top, 0.07, tires);
  // Bronze rails project past the dark infill. Carry a single sky
  // gradient up each light, with the opaque sill below it set back.
  for (let k = 0; k < 3; k++) {
    const y = base + pitch * k;
    band(l, r, y, y + 0.84, 0.11, slate, 0.06);
    band(l, r, y + 0.81, y + 0.92, 0.24, bronze, 0.07);
    band(l, r, y + pitch - 0.11, y + pitch, 0.21, bronze, 0.07);
    for (let j = 0; j < n; j++) {
      const a = l + j * w;
      glass.panel(point(a + 0.04), point(a + w - 0.04), y + 0.92, y + pitch - 0.11,
        windows[1], 0.095, officeGlass[(j + k) % 3]);
    }
  }
  for (let j = 0; j <= n; j++) {
    const x = l + j * w;
    band(x - 0.046, x + 0.046, base, top, j % 3 ? 0.19 : 0.31, bronze, 0.07);
  }
}

// Paired slot windows follow the pale vertical strips on the brick
// returns. Their deep jambs sit behind the outer faces of the piers.
function slots(glass, f, x, base, top, inset = 0) {
  const { band, point } = f, dy = (top - base) / 3;
  const half = inset ? 1 : 0.85, reveal = inset ? inset - 0.035 : 0.2;
  band(x - half, x + half, base, top, 0.11, precast);
  for (let k = 0; k < 3; k++) {
    const y = base + k * dy;
    band(x - half, x + half, y, y + 0.93, reveal, precast, 0.1);
    band(x - half, x + half, y + dy - 0.65, y + dy, reveal, precast, 0.1);
    for (const sign of [-1, 1]) {
      const u = x + sign * 0.48;
      glass.panel(point(u - 0.31), point(u + 0.31), y + 0.93, y + dy - 0.65, tires, 0.14, windows[2]);
      band(u - 0.33, u + 0.33, y + 0.93, y + 1.01, reveal + 0.04, bronze, 0.11);
    }
  }
  band(x - 0.13, x + 0.13, base, top, reveal + 0.01, lintel, 0.11);
  if (inset) {
    for (const a of [x - half, x + 0.81]) band(a, a + 0.19, base, top, reveal, precast, 0.11);
  }
}

function portal(f, glass, height) {
  const { length: w, band, point, panel } = f, x = w / 2;
  // Four broad treads climb entirely inside the mapped projection.
  for (let i = 0; i < 4; i++) {
    band(0.35, w - 0.35, 0, (i + 1) * 0.155, -i * 0.39, cornice, -i * 0.39 - 0.39);
    band(0.35, w - 0.35, i * 0.155 + 0.12, i * 0.155 + 0.155, 0.018 - i * 0.39, lintel, -i * 0.39 - 0.12);
  }
  band(0.35, w - 0.35, 0, 0.62, -1.56, precast, -2.91);
  band(0.35, w - 0.35, 0.62, height, -2.81, bronze, -2.94);
  for (let i = 0; i < 6; i++) {
    const a = x + (i - 3) * 0.97;
    glass.panel(point(a + 0.045), point(a + 0.925), 0.71, 3.12, tires, -2.77, officeGlass[i % 3]);
    if (i === 2 || i === 3) {
      const u = x + (i === 2 ? -0.16 : 0.16);
      band(u - 0.026, u + 0.026, 1.52, 2.16, -2.62, lintel, -2.8);
    }
  }
  panel(0.44, w - 0.44, 3.24, height - 0.25, slate, -2.75, officeGlass[0]);
  for (const a of [0, w - 0.39]) band(a, a + 0.39, 0, height, 0.04, precast, -2.92);
  band(0, w, height - 0.18, height, 0.1, cornice, -2.93);
}

// Cut both returns of the projecting avenue front into the floor
// plate. The paired lights sit behind the pale stone, while the dark
// end bays turn the corner behind a full-height brick pier.
function returnWall(mass, bricks, glass, f, base, head) {
  const { point, band, length: w } = f;
  const outline = [];
  let start = 0;
  for (const [a, b, depth] of [[1.72, 7.88, 0.68], [w / 2 - 7, w / 2 - 5, 0.44],
    [w / 2 + 5, w / 2 + 7, 0.44], [w - 7.88, w - 1.72, 0.68]]) {
    const left = point(a, -depth), right = point(b, -depth);
    outline.push(point(a), left, right, point(b));
    brickFace(bricks, point(start), point(a), head, masonry[1], base, { offset: start, rise: base });
    brickFace(bricks, point(a), left, head, masonry[1], base, { offset: a, rise: base });
    brickFace(bricks, right, point(b), head, masonry[1], base, { offset: b - depth, rise: base });
    const bay = face(mass, left, right);
    if (bay.length > 3) {
      curtain(glass, bay, 0, bay.length, base, head);
      band(a, b, head - 0.14, head, -0.06, bronze, -depth);
    } else {
      slots(glass, bay, bay.length / 2, base, head, depth);
    }
    start = b;
  }
  brickFace(bricks, point(start), point(w), head, masonry[1], base, { offset: start, rise: base });
  return outline;
}

// The steps occupy the eastern half of the recessed entry. The other
// half is a raised brick cheek with a pale cap below the canopy.
const jamb = 2.78;
const stairWidth = 2.64;
export const starkeSteps = { offset: stairWidth / 2 - jamb, width: stairWidth };

function starkeEntry(mass, bricks, glass, f, x, base) {
  const { band, point } = f, l = x - jamb, r = x + jamb;
  const split = l + starkeSteps.width;
  for (const a of [l - 0.42, r]) {
    band(a, a + 0.42, 0, base, 0.12, masonry[2], -2.84);
    brickFace(bricks, point(a, 0.12), point(a + 0.42, 0.12), base, masonry[1], 0, {});
  }
  brickFace(bricks, point(l, 0.12), point(l, -2.8), base, masonry[1]);
  brickFace(bricks, point(r, -2.8), point(r, 0.12), base, masonry[1]);
  for (let j = 0; j < 4; j++) {
    const y = 0.155 * (j + 1), d = -0.34 * j;
    band(l, split, 0, y, d, cornice, d - 0.34);
    band(l, split, y - 0.042, y, d + 0.025, lintel, d - 0.04);
  }
  band(split, r, 0, 0.98, 0, masonry[1], -1.36);
  brickFace(bricks, point(split), point(r), 0.98, masonry[1]);
  band(split, r, 0.98, 1.08, 0.05, lintel, -1.39);
  band(l, r, 0, 0.62, -1.36, cornice, -2.81);
  band(l, r, 0.62, base, -2.72, precast, -2.84);
  const door = face(mass, point(0, -2.72), point(f.length, -2.72));
  lights(glass, door, l + 0.12, split - 0.12, 0.62, 3.33, 2, bronze);
  band(l, r, base - 0.22, base, 0.93, slate, -2.82);
  band(l - 0.49, r + 0.49, base - 0.11, base, 1.02, bronze, -0.26);
}

export function humanServices(mass, bricks, { ring, top }, glass, decks) {
  const base = 4.13, roof = top + 0.46;
  const entrance = face(mass, ring[2], ring[3]);
  const south = face(mass, ring[5], ring[6]), door = south.length / 2;
  const inset = 0.78;
  // The centre projects over the entry. On either side the bronze
  // grid returns behind deep brick bookends, below a continuous cap.
  const northWing = face(mass, ring[0], ring[1]), southWing = face(mass, ring[4], ring[5]);
  const northEnd = [ring[0], northWing.point(2.3), northWing.point(2.3, -inset),
    northWing.point(northWing.length, -inset)];
  const southEnd = [southWing.point(0, -inset), southWing.point(southWing.length - 2.3, -inset),
    southWing.point(southWing.length - 2.3), ring[5]];
  const cut = jamb + 0.3;
  const lower = [...northEnd, entrance.point(0, -2.87),
    entrance.point(entrance.length, -2.87), ...southEnd,
    south.point(0.64), south.point(0.64, -0.48), south.point(door - cut, -0.48),
    south.point(door - cut, -2.84), south.point(door + cut, -2.84),
    south.point(door + cut, -0.48), south.point(south.length - 0.64, -0.48),
    south.point(south.length - 0.64), ...ring.slice(6)];
  mass.block(lower, { top: base, tone: precast });
  const sill = base + 0.63, head = top - 0.19;
  const upper = [...northEnd, ring[2], ring[3], ...southEnd,
    ...returnWall(mass, bricks, glass, south, sill, head), ...ring.slice(6),
    ...returnWall(mass, bricks, glass, face(mass, ring[7], ring[0]), sill, head)];
  mass.block(upper, { base: sill, top: head, tone: masonry[1], edges: false });
  // The spandrel and roof bridge all of the recessed lights. Keep
  // the membrane inside the coping, with a shadow line above the glass.
  mass.block(ring, { base, top: sill, tone: precast, soffit: true });
  mass.block(ring, { base: head, top, tone: bronze, soffit: true });
  roofSheets(decks, ring, top + 0.023, 0);
  // Close the raised head over the centre bay with a recessed flat
  // roof and turn the cap back to meet the two lower parapets.
  entrance.band(0, entrance.length, top, roof + 0.78, -0.12, roofs[1], -2.54);
  entrance.band(0, entrance.length, top, roof + 0.86, -2.31, masonry[1], -2.54);
  entrance.band(-0.18, entrance.length + 0.18, roof + 0.86, roof + 0.99, -2.2, bronze, -2.66);
  portal(entrance, glass, base);
  starkeEntry(mass, bricks, glass, south, door, base);
  around(mass, ring, (f, i) => {
    const { length: w, point, band } = f;
    const front = i === 0 || i === 4;
    const depth = front || i === 5 || i === 7 ? -0.78 : -0.21;
    band(0, w, base, base + 0.54, 0.28, precast, depth);
    band(0, w, base + 0.54, base + 0.63, 0.21, cornice, depth);
    const cap = i >= 1 && i <= 3 ? roof + 0.86 : roof;
    const curtainHead = front || i === 2;
    band(0, w, head, cap, 0.19, curtainHead ? bronze : masonry[1], depth);
    if (!curtainHead) brickFace(bricks, point(0, 0.19), point(w, 0.19), cap, masonry[1], head, { rise: head });
    else band(0, w, cap - 0.29, cap, 0.23, slate, depth);
    band(-0.24, w + 0.24, cap, cap + 0.13, 0.26, bronze, depth);
    if (i === 2) {
      curtain(glass, f, 0, w, sill, head);
    } else if (front) {
      const a = i === 0 ? 2.3 : 0, b = i === 0 ? w : w - 2.3;
      const bay = face(mass, point(a, -inset), point(b, -inset));
      curtain(glass, bay, 0, bay.length, sill, head);
      // Turn the brickwork into the reveal at the outside pier and
      // across the deep cheek behind the projecting entrance bay.
      const end = i === 0 ? 0 : w - 2.3;
      const edge = i === 0 ? a : b;
      const jamb = [point(edge), point(edge, -inset)];
      if (i === 4) jamb.reverse();
      brickFace(bricks, ...jamb, head, masonry[1], 0, { offset: edge });
      const cheek = i === 0 ? [point(b, -inset), ring[1]] : [ring[4], point(a, -inset)];
      brickFace(bricks, ...cheek, head, masonry[1], 0, { offset: w });
      band(a, b, sill, sill + 0.17, 0.03, lintel, -inset);
      band(a, b, head - 0.27, head, -0.09, bronze, -inset);
      brickFace(bricks, point(end), point(end + 2.3), roof, masonry[1], 0, {});
      band(a, b, 0, 0.69, -0.13, cornice, depth);
      const pitch = bay.length / 3;
      for (let j = 0; j < 3; j++) {
        const l = a + j * pitch, r = l + pitch;
        band(l, l + 0.38, 0, base, 0, precast, depth);
        band(l + 0.38, r, 0.69, 1.03, -0.08, lintel, depth);
        lights(glass, bay, j * pitch + 0.38, (j + 1) * pitch, 1.03, base, 3, bronze, j);
        band(l + 0.38, r, 3.24, 3.34, -0.38, bronze, depth);
      }
    } else if (i === 5 || i === 7) {
      if (i === 7) {
        brickFace(bricks, point(0), point(w), base, masonry[1]);
        return;
      }
      // Return the recessed brick base into the posts on either
      // side of the doorway. Keep the bond aligned across all bays.
      for (const [a, b] of [[0.64, door - cut], [door + cut, w - 0.64]]) {
        brickFace(bricks, point(a, -0.48), point(b, -0.48), base, FRONTAGE.brick[1], 0, { offset: a });
        band(a, b, 0, 0.39, -0.36, cornice, -0.5);
        for (let k = 1; k < 4; k++) {
          const x = a + k * (b - a) / 4;
          band(x - 0.13, x + 0.13, 0, base, -0.12, precast, -0.51);
        }
      }
      for (const a of [0, w - 0.64]) brickFace(bricks, point(a), point(a + 0.64), base, masonry[1], 0, {});
    } else {
      brickFace(bricks, point(0), point(w), head, masonry[1], 0, {});
      if (w < 6) return;
      for (const t of [0.16, 0.39, 0.7, 0.9]) slots(glass, f, w * t, base + 0.63, top - 0.19);
      for (let k = 1; k < 9; k++) {
        const x = k * w / 9;
        band(x - 0.11, x + 0.11, 0, base, 0.15, precast);
      }
      if (i === 6) {
        const x = w / 2;
        shopWindows(f, x, 3.84, true);
        for (const a of [x - 2.6, x + 2.17]) band(a, a + 0.43, 0, base, 0.19, masonry[2]);
        band(x - 2.89, x + 2.89, 3.93, base, 1.92, slate);
      }
    }
  });
  // Set the louvred plant enclosure back from the perimeter. A lower
  // connecting roof runs to the stair over the rear service court.
  for (const [a, b, front, back, h] of [[11, 25, -12, -21, 2.73], [25, 32, -13, -19, 1.54]]) {
    const box = south.rect(a, b, front, back);
    const eave = top + h, pitch = h > 2 ? 0.71 : 0.38;
    mass.block(box, { base: top, top: eave, tone: cornice, roof: roofs[0] });
    const hip = south.rect(a + 1.42, b - 1.42, front - 1.42, back + 1.42);
    mass.loft(south.rect(a - 0.15, b + 0.15, front + 0.15, back - 0.15), hip,
      eave, eave + pitch, roofs[1], { cap: true });
    roofSheets(decks, hip, eave + pitch + 0.018, 0);
    around(mass, box, ({ length: w, band, panel }) => {
      panel(0.53, w - 0.53, top + 0.24, top + h - 0.28, slate, 0.03);
      for (let y = top + 0.35; y < top + h - 0.32; y += 0.24) panel(0.53, w - 0.53, y, y + 0.074, roofs[1], 0.055);
      band(-0.12, w + 0.12, top + h - 0.14, top + h, 0.15, lintel, -0.16);
    });
  }
}

// Cut the glazing into the floor plate. The side walls of each opening
// are the returns of the brick piers, including on the diagonal faces.
function pierFloor(mass, bricks, glass, ring, counts, base, head, tone, depth, sill, doors = []) {
  const outline = [];
  around(mass, ring, ({ length, point, band }, i) => {
    const count = counts[i], pitch = length / (count || 1);
    const pier = Math.min(0.69, pitch * 0.21);
    const skin = (a, b) => brickFace(bricks, point(a), point(b), head, tone, base, { offset: a, rise: base });
    outline.push(ring[i]);
    let last = 0;
    for (let j = 0; j < count; j++) {
      const a = j * pitch + pier / 2, b = (j + 1) * pitch - pier / 2;
      const door = doors.some(([side, bay]) => i === side && j === bay);
      const inset = door ? depth + 0.36 : depth;
      const left = point(a, -inset), right = point(b, -inset);
      skin(last, a);
      brickFace(bricks, point(a), left, head, tone, base, { offset: a, rise: base });
      brickFace(bricks, right, point(b), head, tone, base, { offset: b - inset, rise: base });
      outline.push(point(a), left, right, point(b));
      last = b;
      const f = face(mass, left, right);
      const panes = door ? 2 : Math.max(2, Math.round(f.length / 0.94));
      const transom = head - 0.78;
      if (!door) {
        band(a, b, base, base + sill, -0.075, tone, -inset);
        brickFace(bricks, point(a, -0.075), point(b, -0.075), base + sill, tone, base,
          { offset: a, rise: base });
        band(a - 0.045, b + 0.045, base + sill - 0.12, base + sill, 0.073, lintel, -inset);
      }
      lights(glass, f, 0, f.length, door ? 0.02 : base + sill, transom, panes, bronze, i + j);
      lights(glass, f, 0, f.length, transom, head, panes, bronze, i + j + 1);
      f.band(0, f.length, transom - 0.06, transom + 0.06, 0.18, bronze);
      for (let k = 1; k < panes; k++) {
        const x = k * f.length / panes;
        f.band(x - 0.04, x + 0.04, door ? base : base + sill, head, 0.14, bronze);
      }
      if (door) {
        f.band(0, f.length, base, base + 0.055, inset, cornice);
        f.band(0, f.length, base + 0.94, base + 1.04, 0.17, bronze);
      }
    }
    skin(last, length);
  });
  mass.block(outline, { base, top: head, tone, edges: false });
}

function brickCourse(mass, bricks, ring, base, top, tone) {
  mass.block(ring, { base, top, tone, roof: roofs[1], soffit: true, edges: false });
  around(mass, ring, ({ length, point }) => {
    brickFace(bricks, point(0), point(length), top, tone, base, { rise: base });
  });
}

// Starke's long brick wing narrows into a pair of splayed entrances.
// Keep the full sidewalk under the projecting head of the building.
export function starkeOffices(mass, bricks, { ring }, glass, decks) {
  const street = face(mass, ring[0], ring[1]), end = face(mass, ring[1], ring[2]);
  const court = face(mass, ring[2], ring[3]);
  const nose = (cut, setback, bevel) => [street.point(street.length - cut),
    end.point(bevel, -setback), end.point(end.length - bevel, -setback), court.point(cut)];
  const lower = [ring[0], ...nose(3.34, 1.14, 1.68), ...ring.slice(3)];
  // Pull the long upper walls behind the stone belt. The two short
  // returns at the front carry the clipped bay out over the doors.
  const upper = [street.point(6.4, -0.46), street.point(street.length - 5.4, -0.46),
    street.point(street.length - 5.4), ...nose(1.94, 0.12, 1.48), court.point(5.4),
    court.point(5.4, -0.46), court.point(street.length - 6.4, -0.46)];
  pierFloor(mass, bricks, glass, lower, [5, 1, 1, 1, 6, 1, 1], 0, 3.48, masonry[2], 0.35, 0.64,
    [[1, 0], [3, 0], [4, 3]]);
  mass.block(lower, { base: 3.48, top: 4.23, tone: precast, roof: roofs[0], soffit: true });
  roofSheets(decks, lower, 4.25, 0);
  // Fold the metal sunshade around both diagonal returns in one piece.
  const shade = d => [street.point(street.length - 7.1, d), street.point(street.length - 2.72, d),
    end.point(1.23, d - 0.39), end.point(end.length - 1.23, d - 0.39), court.point(2.72, d),
    court.point(7.3, d)];
  const rim = shade(1.14);
  mass.block(rim, { base: 3.1, top: 3.23, tone: bronze, edges: false, soffit: true });
  mass.loft(rim, shade(0.18), 3.23, 3.61, FRONTAGE.awnings[1], { cap: true });
  mass.block(upper, { base: 3.53, top: 4.31, tone: precast, soffit: true });
  pierFloor(mass, bricks, glass, upper, [3, 0, 1, 1, 1, 1, 1, 0, 3, 2],
    4.31, 7.43, masonry[0], 0.38, 0.56);
  brickCourse(mass, bricks, upper, 7.43, 7.87, masonry[0]);
  // Build an open parapet around the recessed membrane. Carry the
  // higher coping over both splays, stepping down on the long sides.
  roofSheets(decks, upper, 7.89, 0);
  around(mass, upper, ({ length, band, point }, i) => {
    const cap = i >= 1 && i <= 7 ? 8.98 : 8.25;
    band(-0.06, length + 0.06, 4.14, 4.31, 0.18, lintel, -0.13);
    band(-0.08, length + 0.08, 7.65, 7.82, 0.21, cornice, -0.13);
    band(0, length, 7.87, cap, 0, masonry[0], -0.35);
    brickFace(bricks, point(0), point(length), cap, masonry[0], 7.87, { rise: 7.87 });
    band(-0.08, length + 0.08, cap - 0.09, cap, 0.09, bronze, -0.39);
    band(-0.14, length + 0.14, cap, cap + 0.16, 0.17, precast, -0.46);
  });
  // The low rear range has a separate roof below the setback.
  // Turn the raised edge down at the joint with the taller wing.
  around(mass, lower, ({ length, band }, i) => {
    if (i > 0 && i < 4) return;
    const a = i === 4 ? length - (court.length - street.length + 6.4) : 0;
    const b = i === 0 ? 6.4 : length;
    band(a, b, 4.23, 4.62, 0, masonry[2], -0.27);
    band(a - 0.06, b + 0.06, 4.62, 4.74, 0.11, bronze, -0.39);
  });
}

// A deep display recess and a folded entry under a high brick portal.
// Step the roof down in two spans towards the back of the lot.
export function cornerShop(mass, bricks, { ring }, glass, decks) {
  const front = face(mass, ring[3], ring[0]);
  const { length: w, point, rect, band } = front;
  const back = [point(w, -4.31), ring[1], ring[2], point(0, -4.31)];
  pierFloor(mass, bricks, glass, back, [2, 3, 2, 0], 0, 4.04, masonry[1], 0.31, 1.22, [[2, 1]]);
  brickCourse(mass, bricks, back, 4.04, 4.82, masonry[1]);
  roofSheets(decks, back, 4.85, 1);
  around(mass, back, ({ band, length }, i) => {
    if (i !== 3) band(0, length, 4.82, 4.99, 0.13, bronze, -0.19);
  });

  const display = [point(0, -0.62), point(1.06, -0.62), point(1.06, -1.17),
    point(6.81, -1.17), point(7.94, -2.23), point(10.04, -2.23), point(w - 1.21, -1.17),
    point(w - 1.21, -0.62), point(w, -0.62), back[0], back[3]];
  mass.block(display, { top: 3.89, tone: masonry[2], edges: false });
  around(mass, display, (f, i) => {
    const { length, point, band } = f;
    if (i >= 2 && i <= 5) {
      lights(glass, f, 0, length, i === 4 ? 0.04 : 0.36, 2.84, [5, 1, 2, 1][i - 2], bronze, i);
      lights(glass, f, 0, length, 2.84, 3.89, Math.max(1, Math.round(length / 1.12)), bronze, i + 1);
      if (i !== 4) band(0, length, 0, 0.36, 0.11, cornice);
    } else if (i === 8 || i === 10) {
      // Return the display to the court and the lawn, below the clerestory.
      const a = 0.54, b = length - 0.54;
      for (const [l, r] of [[0, a], [b, length]]) {
        brickFace(bricks, point(l), point(r), 3.89, masonry[2], 0, { offset: l });
      }
      lights(glass, f, a, b, 0.66, 2.84, 3, bronze, i);
      lights(glass, f, a, b, 2.84, 3.89, 3, bronze, i + 1);
      band(a, b, 0, 0.66, 0.13, cornice);
      band(a, b, 3.71, 3.89, 0.24, bronze);
    } else if (i !== 9) {
      brickFace(bricks, point(0), point(length), 3.89, masonry[2], 0, { scale: 1 });
    }
  });
  const hall = rect(0, w, -0.62, -4.31);
  mass.block(hall, { base: 3.89, top: 4.37, tone: precast, soffit: true });
  band(0.78, w - 0.78, 3.46, 3.71, 1.19, bronze, -2.29);
  band(0.78, w - 0.78, 3.53, 3.71, 1.23, FRONTAGE.awnings[2], 1.18);
  pierFloor(mass, bricks, glass, hall, [3, 1, 0, 1], 4.37, 6.29, masonry[2], 0.36, 0.28);
  brickCourse(mass, bricks, hall, 6.29, 6.94, masonry[2]);
  roofSheets(decks, hall, 6.96, 0);
  const parapet = rect(2.88, w - 2.88, -0.62, -1.35);
  brickCourse(mass, bricks, parapet, 6.94, 7.66, masonry[2]);
  band(2.74, w - 2.74, 7.66, 7.84, -0.44, lintel, -1.51);
  for (const a of [0, w - 2.88]) band(a, a + 2.88, 6.94, 7.09, -0.46, lintel, -0.91);
}
