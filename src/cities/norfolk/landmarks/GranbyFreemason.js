import { roofSheets } from './parts.js';
import { display, plantScreen } from './GranbyRow.js';
import { FRONTAGE } from '../materials.js';
import { around, balcony, brickFace, face, lights, sash, windowBay } from './StreetFront.js';

const { bronze, cornice, lintel, masonry, precast, recess, roofs, slate, windows } = FRONTAGE;

// The old hotel's projecting cornice turns both street corners. Keep
// the smaller cap through the returns of the narrow light well.
function hotelEaves(mass, { band, length: w, rect, point }, top, i, joints) {
  if (i > 2 && i !== 6 && i !== 7) {
    band(0, w, top - 0.32, top + 0.53, 0.16, precast, -0.3);
    band(-0.08, w + 0.08, top + 0.53, top + 0.69, 0.25, lintel, -0.39);
    return;
  }
  // Carry the deep cornice around the end of the Granby wing, stopping
  // at the light well. Mitre the projecting courses at the street corners.
  const left = d => point(joints[i] ? -joints[i] * d : -0.18, d);
  const right = d => point(w + (joints[i + 1] ? joints[i + 1] * d : 0.18), d);
  const course = d => [left(d), right(d), right(-0.18), left(-0.18)];
  const moulding = (low, high, foot, lip, tone) => mass.loft(course(foot), course(lip),
    top + low, top + high, tone, { soffit: true, cap: true });
  moulding(-1.38, -1.16, 0.21, 0.39, lintel);
  band(0, w, top - 1.16, top - 0.44, 0.18, cornice);
  const n = Math.round(w / 1.07);
  for (let j = 0; j < n; j++) {
    const x = w * (j + 0.5) / n;
    mass.loft(rect(x - 0.13, x + 0.13, 0.36, 0.12), rect(x - 0.19, x + 0.19, 1.19, 0.12),
      top - 1.16, top - 0.44, precast, { soffit: true });
  }
  moulding(-0.44, -0.26, 1.26, 1.41, precast);
  moulding(-0.26, -0.13, 1.43, 1.43, cornice);
  moulding(-0.13, 0.13, 1.5, 1.63, lintel);
  // The high fascia stands out over the shaded brackets, with
  // flashing falling from the parapet to the drip edge.
  moulding(0.13, 0.62, 1.49, 1.49, precast);
  moulding(0.62, 0.76, 1.53, 1.61, lintel);
  moulding(0.76, 0.91, 1.61, 0.22, roofs[1]);
  moulding(0.91, 1.02, 0.22, 0.22, lintel);
}

// Granby's suspended entrance canopy has a shallow bow in plan.
function hotelEntry(mass, { point, band, length: w }) {
  const x = w / 2;
  const hood = extra => [
    point(x - 3.1 - extra, -0.41),
    ...Array.from({ length: 17 }, (_, i) => {
      const a = Math.PI * (i / 16 - 0.5);
      return point(x + (3.1 + extra) * Math.sin(a), 1.54 + (1.56 + extra) * Math.cos(a));
    }),
    point(x + 3.1 + extra, -0.41),
  ];
  mass.block(hood(0), { base: 3.37, top: 3.73, tone: bronze, soffit: true, edges: false });
  mass.block(hood(0.08), { base: 3.73, top: 3.85, tone: slate, roof: roofs[1], edges: false });
  band(x - 2.5, x + 2.5, 4.16, 6.84, 0.2, lintel);
  band(x - 2.68, x + 2.68, 6.84, 7.04, 0.31, precast);
  band(x - 2.04, x + 2.04, 4.51, 6.42, 0.22, cornice);
  band(x - 1.92, x + 1.92, 4.62, 6.31, 0.235, precast);
  for (const s of [-1, 1]) {
    const t = x + s * 1.93;
    const link = d => [point(t - 0.05, d + 0.06), point(t + 0.05, d + 0.06),
      point(t + 0.05, d - 0.06), point(t - 0.05, d - 0.06)];
    mass.loft(link(2.64), link(0.17), 3.82, 6.19, bronze);
    mass.loft(link(1.68), link(0.17), 3.82, 6.19, bronze);
  }
}

// The stone base occupies two floors. Fold the glazing into each
// entrance, keeping the display windows close to the street.
function hotelShops({ mass, glass: shops, formwork }, glass, f, onGranby, base) {
  const { point, band, rect, length: w } = f;
  const span = (w - 3.6) / 5;
  const stone = (l, r, bottom, top, d = 0) => {
    band(l, r, bottom, top, d, precast, -2.08);
    brickFace(formwork, point(l, d), point(r, d), top, FRONTAGE.exchangeStone,
      bottom, { offset: l, rise: bottom, scale: 2.6 });
  };
  for (let i = 0; i <= 5; i++) {
    const t = 1.8 + i * span;
    const a = i ? t - 0.4 : 0, b = i === 5 ? w : t + 0.4;
    band(a, b, 0, 0.48, 0.1, cornice, -2.08);
    stone(a, b, 0.48, 3.71, 0.04);
    band(a - 0.08, b + 0.08, 3.71, 4.02, 0.19, lintel, -2.08);
    if (i === 5) break;
    const x = t + span / 2, l = b, r = t + span - 0.4;
    if (i === 2) {
      const fold = [point(l, -0.39), point(x - 1.35, -1.81),
        point(x + 1.35, -1.81), point(r, -0.39)];
      for (let j = 0; j < 3; j++) {
        const wall = face(mass, fold[j], fold[j + 1]);
        lights(glass, wall, 0, wall.length, j === 1 ? 0.05 : 0.41, 2.71, 2, bronze, j);
        lights(glass, wall, 0, wall.length, 2.82, 4.02, 2, bronze, j + 2);
        wall.band(0, wall.length, 2.7, 2.84, 0.12, bronze);
        if (j !== 1) wall.band(0, wall.length, 0, 0.41, 0.09, slate);
      }
      band(l, r, 0, 0.042, 0, cornice, -2.08);
      for (const t of [x - 0.16, x + 0.16]) band(t - 0.035, t + 0.035, 0.84, 1.56, -1.59, bronze, -1.81);
    } else {
      const wall = face(mass, point(l, -0.39), point(r, -0.39));
      band(l, r, 0, 4.02, -0.4, slate, -2.08);
      display(shops, wall, wall.length / 2, wall.length, false);
      // Folding fabric shades sit above the public walk. The last
      // two shops on Granby share the same stripe pitch.
      if (onGranby && i > 2) {
        for (let k = 0; k < 13; k++) {
          const a = l + k * (r - l) / 13, b = l + (k + 1) * (r - l) / 13;
          const tone = k % 2 ? lintel : FRONTAGE.awnings[1];
          mass.loft(rect(a, b, 1.64, 1.56), rect(a, b, 0.02, -0.06), 2.92, 4, tone);
          band(a, b, 2.71, 2.92, 1.64, tone, 1.56);
        }
      }
    }
    if (i === 2 && onGranby) {
      stone(t, t + span, 4.02, base);
      hotelEntry(mass, f);
      continue;
    }
    stone(t, t + span, 4.02, 4.79);
    stone(t, t + span, 6.83, base);
    let start = t;
    for (const side of [-1, 1]) {
      const centre = x + side * 0.87;
      stone(start, centre - 0.62, 4.79, 6.83);
      sash(glass, f, centre, 1.24, 4.79, 6.83, i, -0.34);
      start = centre + 0.62;
    }
    stone(start, t + span, 4.79, 6.83);
    band(x - 1.62, x + 1.62, 4.65, 4.79, 0.18, lintel, -0.38);
  }
  band(0, w, 4.02, 4.23, 0.28, cornice, -0.14);
  band(-0.38, w + 0.38, base - 0.35, base, 0.46, lintel, -0.32);
  band(0, w, base, base + 0.16, 0.25, cornice, -0.32);
}

// Open flights run behind the outside rails. Landings align with the
// narrow second window and the top gallery, clear of the corner stone.
export function escapeFlights(mass, f, x, base, floor, lastLanding = 6) {
  const { rect, band } = f;
  for (let k = 0; k < 6; k++) {
    const y = base + floor * k + 0.24;
    const run = k % 2 ? -1.42 : 1.42;
    // Leave the stair opening between the wall-side catwalk and
    // the outer rail. Alternate the full-depth end of the landing.
    const end = x - run;
    band(x - 1.98, x + 1.98, y - 0.13, y, 0.36, slate);
    band(end - 0.56, end + 0.56, y - 0.13, y, 1.41, slate, 0.36);
    for (const h of [0, 1]) band(x - 1.98, x + 1.98, y + h, y + h + 0.08, 1.42, slate, 1.33);
    for (const t of [x - 1.94, x + 1.94]) band(t - 0.04, t + 0.04, y + 1, y + 1.08, 1.41, slate);
    for (let j = 0; j <= 22; j++) {
      const t = x - 1.94 + 3.88 * j / 22;
      band(t - 0.023, t + 0.023, y, y + 1, 1.4, slate, 1.35);
    }
    // The short Brooke stair ends on the upper walk. The taller
    // stacks continue past the sixth landing onto the roof.
    if (k === lastLanding) break;
    for (const d of [0.41, 1.17]) {
      const section = t => rect(t - 0.11, t + 0.11, d + 0.055, d - 0.055);
      mass.loft(section(x - run), section(x + run), y, y + floor, slate);
      mass.loft(section(x - run), section(x + run), y + 0.89, y + floor + 0.89, slate);
    }
    for (let j = 1; j < 16; j++) {
      const a = x + run * (j / 8 - 1), h = y + j * floor / 16;
      band(a - 0.105, a + 0.105, h - 0.065, h, 1.23, slate, 0.36);
      if (j % 4 === 0) band(a - 0.027, a + 0.027, h, h + 0.91, 1.21, slate, 1.14);
    }
  }
}

function hotelStreet(granby, glass, f, top, onGranby) {
  const { mass, brick } = granby;
  const { band, point, length: w, rect } = f;
  const base = 7.58, floor = (top - base - 1.38) / 7;
  hotelShops(granby, glass, f, onGranby, base);
  // The buff wall is a perforated outer skin. Carry the bond through
  // every reveal with a single course datum for both elevations.
  const skin = (a, b, bottom, head) => {
    band(a, b, bottom, head, 0, masonry[3], -0.51);
    brickFace(brick, point(a), point(b), head, masonry[3], bottom, { offset: a, rise: bottom });
  };
  const pier = 2.2;
  for (const a of [0, w - pier]) {
    band(a, a + pier, 4.02, base, 0.04, precast, -2.08);
    // Narrow lights pierce the rusticated towers on both streets.
    // Split the courses at the jambs, keeping a deep reveal all the
    // way up to the cornice and a continuous joint around the corner.
    const x = a + pier / 2, l = x - 0.42, r = x + 0.42;
    const left = a ? a : -0.18, right = a ? w + 0.18 : pier;
    for (let k = 0; k < 7; k++) {
      const y = base + floor * k, step = floor / 6;
      const sill = y + step + 0.17, head = y + step * 5;
      band(a, l, y, y + floor, 0.07, cornice, -0.51);
      band(r, a + pier, y, y + floor, 0.07, cornice, -0.51);
      band(l, r, y, sill, 0.07, cornice, -0.51);
      band(l, r, head, y + floor, 0.07, cornice, -0.51);
      for (let j = 0; j < 6; j++) {
        const low = y + j * step, high = low + step - 0.043;
        if (j === 0 || j === 5) band(left, right, low, high, 0.18, precast, 0.06);
        else {
          band(left, l, low, high, 0.18, precast, 0.06);
          band(r, right, low, high, 0.18, precast, 0.06);
        }
      }
      sash(glass, f, x, r - l, sill, head, k, -0.24);
      band(l - 0.08, r + 0.08, sill - 0.17, sill, 0.24, lintel, -0.31);
    }
    for (let y = 0.48; y < base - 0.35; y += 0.53) {
      band(a, a + pier, y, y + 0.49, 0.18, precast, 0.03);
    }
  }
  const pitch = (w - 7.64) / 8;
  for (let k = 0; k < 7; k++) {
    const y = base + floor * k, head = y + floor - 0.45;
    let start = pier;
    for (let j = 0; j < 9; j++) {
      const x = 3.82 + j * pitch, narrow = j === 1 || j === 7;
      const half = narrow ? 0.36 : 0.71;
      const door = k === 6 || (k === 5 && !onGranby && !narrow) || (onGranby && j === 1);
      const sill = y + (door ? 0.29 : 0.74);
      skin(start, x - half, y, head);
      skin(x - half, x + half, y, sill);
      sash(glass, f, x, half * 2, sill, head, 3 * j + k, -0.33);
      band(x - half - 0.13, x + half + 0.13, sill - 0.14, sill, 0.2, lintel, -0.34);
      if (k >= (onGranby ? 5 : 4) && !narrow) {
        mass.loft(rect(x - 0.16, x + 0.16, 0.12, -0.04), rect(x - 0.29, x + 0.29, 0.19, -0.04),
          head, head + 0.42, lintel, { cap: true, soffit: true });
      }
      start = x + half;
    }
    skin(start, w - pier, y, head);
    skin(pier, w - pier, head, y + floor);
  }
  // The stone shelf below each gallery projects past the brick.
  // Corbels return the load to the piers between openings.
  const gallery = (level, width) => {
    const y = base + floor * level + 0.24;
    balcony(f, w / 2, width, y, 1.18);
    band((w - width) / 2 - 0.16, (w + width) / 2 + 0.16, y - 0.28, y - 0.12, 1.36, lintel);
    for (let i = -3.5; i <= 3.5; i++) {
      if (Math.abs(i * pitch) > width / 2) continue;
      const x = w / 2 + i * pitch;
      mass.loft(rect(x - 0.15, x + 0.15, 0.28, -0.06), rect(x - 0.2, x + 0.2, 1.14, -0.06),
        y - 0.87, y - 0.27, precast, { soffit: true });
    }
  };
  // A recessed brick frieze separates the iron gallery from the
  // ordinary storeys along Granby. Turn the shelf onto its end piers.
  if (onGranby) {
    const y = base + 5 * floor;
    const landing = 3.82 + pitch;
    for (const [a, b] of [[pier, landing - 0.53], [landing + 0.53, w - pier]]) {
      band(a, b, y - 0.38, y - 0.22, 0.28, precast);
      band(a, b, y - 0.22, y + 0.44, 0.09, masonry[2]);
      brickFace(brick, point(a, 0.09), point(b, 0.09), y + 0.44, masonry[2], y - 0.22,
        { offset: a, rise: y - 0.22 });
      band(a, b, y + 0.44, y + 0.6, 0.36, lintel);
    }
    for (let j = 0; j <= 9; j++) {
      const x = 3.82 + (j - 0.5) * pitch;
      band(x - 0.16, x + 0.16, y - 0.22, y + 0.44, 0.24, precast);
    }
  }
  gallery(6, w - 5.4);
  if (onGranby) escapeFlights(mass, f, 3.82 + pitch, base, floor);
  else {
    gallery(5, w * 0.46);
    for (const x of [3.82, w - 3.82]) balcony(f, x, 1.94, base + floor * 5 + 0.24, 0.64);
  }
}

// Both shoulders of the light well are visible up Granby. Set the
// backing wall inboard and bring the brick piers out to the survey
// line, so the windows read as openings even along the lane.
function hotelLane({ brick }, glass, f, top, count) {
  const { band, length: w, point } = f;
  const rise = (top - 7.58 - 1.38) / 7;
  const wall = (l, r, y, h) => {
    band(l, r, y, h, 0, masonry[3], -0.49);
    brickFace(brick, point(l), point(r), h, masonry[3], y, { offset: l, rise: y });
  };
  const bay = (w - 2.2) / count;
  let start = 0;
  for (let j = 0; j < count; j++) {
    const x = 1.1 + (j + 0.5) * bay;
    const width = j === 1 || j === 6 ? 0.84 : 1.39;
    const l = x - width / 2, r = x + width / 2;
    wall(start, l, 0, top - 1.38);
    let bottom = 0;
    for (let k = 0; k < 9; k++) {
      const sill = k < 2 ? 1.14 + k * 3.62 : 8.32 + (k - 2) * rise;
      const head = sill + (k === 0 ? 2.53 : 2.02);
      wall(l, r, bottom, sill);
      sash(glass, f, x, width, sill, head, j + k, -0.37);
      band(l - 0.12, r + 0.12, sill - 0.14, sill, 0.17, lintel, -0.38);
      bottom = head;
    }
    wall(l, r, bottom, top - 1.38);
    start = r;
  }
  wall(start, w, 0, top - 1.38);
  band(0, w, 0, 0.61, 0.14, cornice);
  band(0, w, 4.24, 4.49, 0.24, precast);
  band(0, w, 7.27, 7.58, 0.33, lintel);
  band(0, w, top - 1.38 - rise, top - 1.11 - rise, 0.23, precast);
  for (const a of [0, w - 1.05]) band(a, a + 1.05, 0.61, top - 1.38, 0.11, precast);
}

// A low louvred bank follows the back of the light well. Step the
// taller brick headhouse above it, keeping the main eaves clear.
function hotelRoof(mass, brick, decks, front, top) {
  const { rect } = front;
  const bank = rect(8.4, 21, -13, -19.1);
  const cap = top + 2.24;
  mass.block(bank, { base: top, top: cap, tone: slate, edges: false });
  roofSheets(decks, bank, cap + 0.025, 0);
  around(mass, bank, ({ band, panel, length: w }) => {
    band(-0.18, w + 0.18, cap - 0.14, cap + 0.07, 0.19, lintel, -0.2);
    band(0, w, top, top + 0.41, 0.14, cornice, -0.3);
    for (let i = 0; i < 7; i++) {
      const y = top + 0.54 + i * 0.21;
      panel(0, w, y, y + 0.09, windows[3], 0.06);
    }
    const n = Math.round(w / 1.52);
    for (let j = 0; j <= n; j++) {
      const x = j * w / n;
      band(x - 0.07, x + 0.07, top + 0.4, cap, 0.15, cornice, -0.08);
    }
  });
  const head = rect(19.3, 26.86, -8.83, -15.4);
  const shoulder = top + 3.68;
  mass.block(head, { base: top, top: shoulder, tone: masonry[3], edges: false });
  around(mass, head, ({ point, band, panel, length: w }) => {
    brickFace(brick, point(0), point(w), shoulder, masonry[3], top);
    for (const x of [0, w - 0.58]) band(x, x + 0.58, top, shoulder, 0.18, precast, -0.19);
    for (let j = 0; j < 3; j++) {
      const x = w * (j + 1) / 4;
      panel(x - 0.54, x + 0.54, shoulder - 1.42, shoulder - 0.51, slate, 0.045);
      band(x - 0.66, x + 0.66, shoulder - 1.56, shoulder - 1.42, 0.19, precast);
    }
    band(-0.31, w + 0.31, shoulder - 0.27, shoulder, 0.32, lintel, -0.38);
  });
  const ridge = rect(20.86, 25.3, -10.39, -13.84);
  mass.loft(rect(18.96, 27.2, -8.49, -15.74), ridge, shoulder, shoulder + 0.81, slate, { cap: true });
  roofSheets(decks, ridge, shoulder + 0.84, 0);
}

export function james(granby, { ring, top }, glass, decks) {
  const { mass, brick } = granby;
  // The projecting west annex drops below the hotel. Retain the
  // mapped notch in the lane wall all the way up to the roof.
  const tower = [...ring.slice(0, 11), ring[13]], annex = ring.slice(10);
  const tone = masonry[3];
  // Keep the depth of the two lane returns independent of the deeper
  // vestibules on the streets. Leave the light well open to the sky.
  const north = face(mass, ring[0], ring[1]), east = face(mass, ring[1], ring[2]);
  const wing = face(mass, ring[2], ring[3]), lane = face(mass, ring[6], ring[7]);
  const core = d => [north.point(0, -d), north.point(north.length - d, -d),
    wing.point(d, -0.46), wing.point(wing.length, -0.46), ring[4], ring[5],
    lane.point(0, -0.46), lane.point(lane.length, -0.46), ...tower.slice(8)];
  mass.block(core(2.03), { top: 7.58, tone: recess, edges: false });
  mass.block(core(0.48), { base: 7.58, top: top - 1.38, tone, edges: false });
  mass.block(tower, { base: top - 1.38, top, tone, roof: roofs[1], edges: false });
  roofSheets(decks, tower, top + 0.035, 0);
  roofSheets(decks, annex, 18.69, 0);
  // Only three corners join two deep runs. Cut each pair on the
  // bisector of the surveyed walls so the sloping caps meet exactly.
  const joints = {};
  for (const i of [1, 2, 7]) {
    const [x, z] = tower[i], [a, b] = tower[i - 1], [u, v] = tower[i + 1];
    joints[i] = Math.tan((Math.atan2(v - z, u - x) - Math.atan2(z - b, x - a)) / 2);
  }
  around(mass, tower, (f, i) => {
    const { length: w, point, band } = f;
    hotelEaves(mass, f, top, i, joints);
    if (i <= 1) return hotelStreet(granby, glass, f, top, i === 1);
    if (i === 2 || i === 6) return hotelLane(granby, glass, f, top, i === 2 ? 1 : 8);
    brickFace(brick, point(0), point(w), top, tone, 0, { offset: 0, rise: 0 });
    if (w < 2.5) return;
    const count = Math.max(1, Math.floor(w / 3.18));
    const base = i === 10 ? 18.65 : 0;
    band(0, w, 0, 0.56, 0.16, cornice);
    for (let j = 0; j < count; j++) {
      const x = (j + 0.5) * w / count;
      for (let k = 0; k < 9; k++) {
        const y = k ? 4.96 + (k - 1) * 3.24 : 1.17;
        if (y > base) windowBay(f, x, 1.22, y, 2.04, j + k, 0, 1);
      }
    }
  });
  mass.block(annex, { top: 18.65, tone: masonry[2], roof: roofs[0] });
  around(mass, annex, (f, i) => {
    if (i === 3) return;
    const { length: w, band, point } = f;
    brickFace(brick, point(0), point(w), 18.65, masonry[2]);
    band(0, w, 18.44, 18.98, 0.29, precast, -0.45);
    for (const x of [w / 3, 2 * w / 3]) {
      for (let k = 0; k < 5; k++) windowBay(f, x, 1.32, 1.8 + k * 3.58, 2.26, k);
    }
  });
  hotelRoof(mass, brick, decks, east, top);
}

// Lay out the Granby display line and the two recessed entrances
// once, so that the stone walks terminate at the actual door sills.
const pier = 1.08, cornerPier = 1.9, bays = 6;
export function metroShops({ length, point }) {
  const pitch = (length - cornerPier) / bays;
  return Array.from({ length: bays }, (_, j) => {
    const l = pier + j * pitch, r = (j + 1) * pitch, x = (l + r) / 2;
    const door = j === 1 || j === bays - 1;
    const line = [point(l, -0.36)];
    if (door) line.push(point(x - 1.4, -0.36), point(x - 1.06, -1.32),
      point(x + 1.06, -1.32), point(x + 1.4, -0.36));
    line.push(point(r, -0.36));
    return { l, r, door, line };
  });
}

function shopBase({ mass, glass: shops }, glass, front, ring) {
  const outline = ring.slice(0, 13);
  for (const { l, r, line, door } of metroShops(front)) {
    outline.push(front.point(l), ...line, front.point(r));
    for (let i = 1; i < line.length; i++) {
      const wall = face(mass, line[i - 1], line[i]), w = wall.length;
      if (door && i === 3) {
        lights(glass, wall, 0, w, 0.03, 2.75, 2, bronze);
        lights(glass, wall, 0, w, 2.75, 3.77, 2, bronze, 1);
        for (const x of [w / 2 - 0.12, w / 2 + 0.12]) wall.band(x, x + 0.04, 0.89, 1.58, 0.16, FRONTAGE.silver);
      } else display(shops, wall, w / 2, w, false);
    }
    front.band(l, r, 3.79, 4.12, 0, bronze, -1.33);
  }
  mass.block([...outline, ...ring.slice(13)], { top: 4.12, tone: masonry[0], edges: false });
}

// Shallower cantilevers on the lane use the same pale metal rail.
function railBay({ band, panel }, l, r, y, back, lip) {
  band(l, r, y - 0.23, y, lip - 0.02, precast, back);
  band(l, r, y, y + 0.09, lip, lintel, back);
  for (const h of [0.18, 1.1]) band(l, r, y + h, y + h + 0.064, lip - 0.09, lintel, lip - 0.17);
  const n = Math.ceil((r - l) / 0.16);
  for (let i = 0; i < n; i++) {
    const t = l + (i + 0.5) * (r - l) / n;
    panel(t - 0.021, t + 0.021, y + 0.22, y + 1.11, lintel, lip - 0.13);
  }
  for (const t of [l, r - 0.07]) {
    band(t, t + 0.07, y + 0.09, y + 1.16, lip - 0.09, lintel, lip - 0.17);
    band(t, t + 0.07, y + 1.1, y + 1.16, lip - 0.17, lintel);
  }
}

// The two elevations share a brick corner pier. Keep glass well back
// in the balcony bays, with shallower punched openings in the pale bays.
const inset = 1.86;
function apartmentFront({ mass, brick, formwork, glass: shops }, glass, f, count, base, top, onGranby) {
  const { length: w, band, point } = f;
  const start = onGranby ? pier : cornerPier;
  const pitch = (w - cornerPier) / count;
  const floor = (top - base) / 3;
  brickFace(brick, point(0), point(w), base, masonry[0], onGranby ? 4.12 : 0);
  if (!onGranby) band(0, w, 0, 0.49, 0.12, masonry[2]);
  band(0, w, 4.22, 4.39, 0.17, masonry[2]);
  // Extend the Granby bands through the corner to meet Freemason.
  const wrap = (low, high, d, tone, back) => band(0, onGranby ? w + d : w, low, high, d, tone, back);
  wrap(base - 0.43, base - 0.27, 0.35, masonry[2]);
  wrap(base - 0.27, base, 0.29, masonry[0]);
  for (let j = 0; j <= count; j++) {
    const l = start + j * pitch, a = j ? l - pier : 0, b = j === count ? w : l;
    // Return the running bond down both jambs, including the narrow
    // piers. The lower pilasters line up with the upper storeys.
    const tip = onGranby && j === count ? w + 0.16 : b;
    band(a, tip, 0, top, 0.16, masonry[0], -inset - 0.05);
    brickFace(brick, point(a, 0.16), point(tip, 0.16), top, masonry[0], 0, { offset: a });
    band(a, b, 0, 0.54, 0.2, masonry[2]);
    band(a, b, 4.22, 4.39, 0.24, masonry[2]);
    if (j) brickFace(brick, point(a, -1.67), point(a, 0.16), top, masonry[2], base, { rise: base });
    if (j === count) break;
    brickFace(brick, point(l, 0.16), point(l, -1.67), top, masonry[2], base, { rise: base });

    const r = l + pitch - pier, x = (l + r) / 2;
    if (!onGranby) display(shops, f, x, r - l, j === 1 || j === count - 1);
    const hood = d => f.rect(l - 0.1, r + 0.1, d, 0);
    mass.loft(hood(1.08), hood(0.13), 3.17, 3.99, slate, { cap: true, soffit: true });
    band(l - 0.1, r + 0.1, 3, 3.18, 1.08, slate, 0.94);
    lights(glass, f, l + 0.38, r - 0.38, 4.96, base - 0.93, 4, lintel, j);
    band(l + 0.38, r - 0.38, 6.23, 6.31, 0.12, lintel);
    band(l + 0.29, r - 0.29, 4.83, 4.96, 0.23, precast);

    const gallery = !onGranby && (j === 2 || j === 3);
    const balconyBay = j === 0 || j === count - 1 || (onGranby ? j === 2 || j === 3 : j === 4);
    const depth = gallery ? -1.7 : balconyBay ? -1.25 : -0.32;
    const inner = face(mass, point(l, depth), point(r, depth));
    band(l, r, base, top, depth, gallery ? recess : lintel, -inset - 0.04);
    if (!gallery && !balconyBay) {
      for (const t of [l, r - 0.32]) {
        band(t, t + 0.32, base, top - 0.39, 0.086, lintel, depth);
      }
    }
    for (let k = 0; k < 3; k++) {
      const y = base + k * floor, door = gallery || (balconyBay && k > 0);
      const sill = y + (door ? 0.1 : 0.72), head = y + floor - 0.39;
      const margin = gallery ? 0.69 : 0.32;
      lights(glass, inner, margin, r - l - margin, sill, head, door ? 3 : 4, lintel, k + j);
      inner.band(margin, r - l - margin, head - 0.7, head - 0.63, 0.1, lintel);
      if (!door) inner.band(margin - 0.09, r - l - margin + 0.09, sill - 0.12, sill, 0.22, precast);
      if (gallery || !balconyBay) {
        // Solid gallery rails on Freemason alternate with the glazed
        // bays. The slab noses sit ahead of the recessed masonry.
        const low = k ? y - 0.39 : base, high = gallery ? y + 1.12 : sill;
        band(l, r, low, high, 0.09, lintel, depth);
        brickFace(formwork, point(l, 0.09), point(r, 0.09), high, FRONTAGE.exchangeStone, low,
          { scale: 2, offset: l, rise: low });
        band(l, r, high - 0.11, high, 0.19, precast, depth);
      } else if (door) {
        railBay(f, l, r, y, depth, 0.7);
      }
    }
  }
  wrap(top - 0.39, top, 0.36, precast, -inset - 0.1);
  wrap(top, top + 0.53, 0.24, lintel, -0.32);
  wrap(top + 0.53, top + 0.65, 0.46, FRONTAGE.silver, -0.4);
  return pitch;
}

// One continuous L-shaped canopy at the intersection. The middle
// pair of balconies share a second high cap along Granby.
function apartmentRoof(mass, decks, front, side, pitch, span, top) {
  const w = front.length;
  const corner = d => [front.point(w - pitch - 1.58, d), front.point(w + d, d),
    side.point(span + 1.58, d), side.point(span + 1.58, -3.3),
    front.point(w - 3.3, -3.3), front.point(w - pitch - 1.58, -3.3)];
  function cap(outline) {
    const tier = (d, low, high, tone) => mass.block(outline(d),
      { base: top + low, top: top + high, tone, soffit: true, edges: false });
    // A thin flying edge over a dark, recessed fascia. The lower
    // coping continues between these higher balcony roofs.
    tier(0.12, 0, 0.66, precast);
    tier(0.57, 0.66, 0.83, cornice);
    tier(0.32, 0.83, 1.58, precast);
    tier(1.52, 1.58, 1.69, bronze);
    tier(1.58, 1.69, 1.86, lintel);
    roofSheets(decks, outline(1.55), top + 1.88, 0);
  }
  cap(corner);
  cap(d => front.rect(2 * pitch - 0.26, 4 * pitch + 1.34, d, -3.3));
  cap(d => front.rect(0, pitch + 1.24, d, -3.3));
  cap(d => side.rect(4 * span + 0.5, 5 * span + 2.08, d, -3.3));
  cap(d => side.rect(side.length - span - 1.28, side.length, d, -3.3));
}

// Fold the pale wall behind the brick ribs at the lane and light
// court. Cut the recesses into the roof outline, so that the parapet
// follows the bays even when viewed from the taller block next door.
function courtBays({ mass, brick, formwork }, glass, f, base, top, index) {
  const { length: w, point, band } = f;
  const count = Math.max(1, Math.round(w / 4.65));
  const floor = (top - base) / 3;
  const outline = [];
  for (let j = 0; j < count; j++) {
    const a = j * w / count, b = (j + 1) * w / count;
    // Leave a solid corner where the two deep balcony stacks meet.
    const l = a + (j ? 0.49 : index === 7 ? 1.52 : 0.76);
    const r = b - (j < count - 1 ? 0.49 : index === 6 ? 1.52 : 0.76);
    const balcony = index === 2 || index === 6 || (index === 7 && !j);
    const depth = balcony ? 1.22 : 0.38;
    const inner = face(mass, point(l, -depth), point(r, -depth));
    outline.push(point(l), point(l, -depth), point(r, -depth), point(r));
    const bond = { offset: a, rise: base };
    for (const [start, end] of [[point(a), point(l)], [point(l), point(l, -depth)],
      [point(r, -depth), point(r)], [point(r), point(b)]]) {
      brickFace(brick, start, end, top, masonry[1], base, bond);
    }
    band(a, b, base - 0.29, base + 0.07, 0.12, lintel, -depth);
    const width = r - l;
    for (let k = 0; k < 3; k++) {
      const y = base + k * floor, door = balcony && k > 0;
      const sill = y + (door ? 0.08 : 0.74), head = y + floor - 0.42;
      const gap = Math.min(0.39, width * 0.12);
      const stone = (x, u, low, high) => {
        inner.band(x, u, low, high, 0.22, precast);
        brickFace(formwork, inner.point(x, 0.22), inner.point(u, 0.22), high,
          FRONTAGE.exchangeStone, low, { scale: 2, offset: x, rise: low - base });
      };
      stone(0, width, y, sill);
      stone(0, gap, sill, head);
      stone(width - gap, width, sill, head);
      stone(0, width, head, y + floor);
      lights(glass, inner, gap, width - gap, sill, head, width > 3 ? 3 : 2, lintel, index + k + j);
      inner.band(gap, width - gap, head - 0.74, head - 0.67, 0.1, lintel);
      if (door) {
        railBay(f, l, r, y, -depth, 0.38);
      } else inner.band(gap - 0.04, width - gap + 0.04, sill - 0.12, sill, 0.29, lintel);
    }
    const lip = balcony ? 1.22 : 0.46;
    band(a, b, top - 0.23, top, 0.1, cornice, -depth);
    band(a, b, top, top + lip, 0.06, balcony ? precast : lintel, -depth - 0.18);
    band(a, b, top + lip, top + lip + 0.09, balcony ? 0.82 : 0.15, bronze, -depth - 0.21);
    band(a, b, top + lip + 0.09, top + lip + 0.22, balcony ? 0.86 : 0.19, lintel, -depth - 0.25);
  }
  return outline;
}

export function metro(granby, { ring, top }, glass, decks) {
  const { mass, brick } = granby;
  const base = 7.97;
  const front = face(mass, ring[12], ring[13]), side = face(mass, ring[13], ring[14]);
  shopBase(granby, glass, front, ring);
  mass.block(ring, { base: 4.12, top: base, tone: masonry[0], roof: roofs[0], soffit: true });
  // Follow the courtyard and every jog on the rear service lane.
  const upper = [...ring.slice(0, 12), front.point(0, -inset),
    front.point(front.length - inset, -inset), side.point(side.length, -inset)];
  const roof = [];
  around(mass, upper, (f, i) => {
    roof.push(upper[i]);
    if (i === 12 || i === 13) return;
    const { length: w, band } = f;
    brickFace(brick, ring[i], ring[(i + 1) % ring.length], base, masonry[0]);
    if (w < 3.45 || i === 11) {
      band(0, w, top - 0.13, top + 0.34, 0.15, lintel, -0.28);
      return;
    }
    if (i === 14) {
      const end = face(mass, ring[14], ring[0]);
      lights(glass, end, 0.94, end.length - 0.94, 0.54, 3.74, 3, bronze);
      lights(glass, end, 0.94, end.length - 0.94, 4.96, base - 0.93, 3, lintel);
      end.band(0, end.length, 4.22, 4.39, 0.17, masonry[2]);
      end.band(0, end.length, base - 0.43, base - 0.27, 0.25, masonry[2]);
    }
    if (i === 2 || i === 4 || i === 6) {
      // Deep brick plinth facing the lane, broken by the garage
      // gates and the glazed stair entrance at the turn.
      const entry = i === 6;
      const a = 0.68, b = w - 0.68;
      if (entry) {
        display(granby.glass, f, w / 2, b - a, true);
      } else {
        f.panel(a, b, 0.02, 3.49, slate, 0.06);
        for (let y = 0.36; y < 3.49; y += 0.32) f.panel(a, b, y, y + 0.072, windows[0], 0.09);
      }
      band(a - 0.17, b + 0.17, 3.78, 4.02, entry ? 1.38 : 0.32, lintel);
      windowBay(f, w / 2, b - a, 4.97, 2.13, i, 0, 4);
      band(0, w, base - 0.2, base, 0.27, precast);
    }
    roof.push(...courtBays(granby, glass, f, base, top, i));
  });
  mass.block(roof, { base, top, tone: precast, roof: roofs[1], edges: false });
  roofSheets(decks, roof, top + 0.02, roof.indexOf(upper[12]), 1.08);
  // The two banks face one another across the courtyard.
  for (const [l, r, height] of [[4.45, 13.41, 1.52], [27.04, 36.18, 1.89]]) {
    plantScreen(mass, decks, side.rect(l, r, -10.6, -16.39), top, height);
  }
  const pitch = apartmentFront(granby, glass, front, bays, base, top, true);
  const span = apartmentFront(granby, glass, side, 7, base, top, false);
  apartmentRoof(mass, decks, front, side, pitch, span, top);
}
