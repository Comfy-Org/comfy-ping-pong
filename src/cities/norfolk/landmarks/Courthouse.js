import { roofSheets } from './parts.js';
import { FRONTAGE } from '../materials.js';
import { around, brickFace, face } from './StreetFront.js';

const { cornice, lintel, precast, masonry, roofs, silver, slate, tires, windows, sky, recess } = FRONTAGE;

// Hoffman courthouse, Virginia DHR 122-0058, architectural description.
// The sorting floor reaches the corners. Three upper floors enclose
// the light court, with the second and fourteenth bays projecting below
// the fourth floor. Dimensions of the setbacks are estimates.
const deck = 5.92, roof = 18.36;
const sills = [1.39, 6.44, 10.34, 14.24];

function sash(glass, f, x, width, floor, seed, out = 0) {
  const a = x - width / 2, b = x + width / 2;
  const y = sills[floor], h = y + (floor ? 2.48 : 3.07), rail = y + 1.22;
  f.panel(a - 0.07, b + 0.07, y - 0.07, h + 0.09, recess, out + 0.048);
  f.panel(a, b, y, h, silver, out + 0.066);
  glass.panel(f.point(a + 0.07), f.point(b - 0.07), y + 0.07, h - 0.07,
    windows[seed % 3], out + 0.085, seed % 5 ? sky : windows[3]);
  f.panel(a, b, rail, rail + 0.083, silver, out + 0.11);
  if (!floor) f.band(a, b, h - 0.75, h - 0.65, out + 0.16, silver, out);
}

// The carved parapet folds in plan. Its crest is much taller on the
// central tower, with a plain course of coping behind the teeth.
function parapet(mass, limestone, f, base, depth, count, tall = false) {
  const { length: w, point, band, rect } = f;
  const pitch = w / count, rise = tall ? 1.04 : 0.63;
  const foot = base + 0.18, top = foot + rise;
  band(0, w, base, foot, depth + 0.06, cornice, -0.34);
  band(0, w, foot, top, depth, precast, -0.34);
  brickFace(limestone, point(0, depth), point(w, depth), top, lintel, foot, { scale: 6, rise: foot });
  for (let i = 0; i < count; i++) {
    const x = (i + 0.5) * pitch;
    const fold = (half, out) => [point(x - half, depth), point(x, depth + out), point(x + half, depth)];
    mass.loft(fold(pitch * 0.42, 0.075), fold(pitch * 0.49, tall ? 0.38 : 0.23),
      foot, top, lintel, { cap: true, soffit: true });
  }
  mass.loft(rect(-0.1, w + 0.1, depth + 0.11, -0.42), rect(0, w, depth + 0.02, -0.35),
    top, top + 0.16, lintel, { cap: true, soffit: true });
}

// Build the limestone face around the paired sash. The piers stand
// proud of the stepped centre mullions, with a single deep head over
// all three storeys. Keep the projecting entrances clear up to the attic.
function wall(mass, limestone, glass, f, count, upper, dock = false, portals = false) {
  const { length: w, band, panel, point } = f;
  const pitch = w / count, depth = upper ? 0.58 : 0.27;
  const stone = (a, b, y, h, out = depth) => {
    band(a, b, y, h, out, precast);
    brickFace(limestone, point(a, out), point(b, out), h, lintel, y, { scale: 6, offset: a, rise: y });
  };
  if (upper) {
    stone(0, w, 16.86, 18.16);
    band(0, w, 18.16, roof, 0.67, lintel, -0.4);
    parapet(mass, limestone, f, roof, depth, count * 6);
  } else {
    band(0, w, 0, 1.14, 0.32, tires);
    band(0, w, 1.14, 1.25, 0.37, slate);
    stone(0, w, 4.58, 5.24);
    band(0, w, 5.24, 5.34, 0.46, cornice);
    band(0, w, 5.34, 5.72, 0.38, precast);
    band(-0.07, w + 0.07, 5.72, deck, 0.49, lintel, -0.16);
  }
  const spacing = Math.min(1.96, pitch * 0.31), half = spacing - 0.19;
  const base = upper ? deck : 1.25, head = upper ? 16.86 : 4.58;
  // Continuous piers across bay boundaries avoid a seam down the middle.
  for (let i = 0; i <= count; i++) {
    const x = i * pitch, r = pitch / 2 - half;
    const l = Math.max(0, x - r), u = Math.min(w, x + r);
    if (!upper) {
      stone(l, u, base, head);
      continue;
    }
    // Cut the full-height reveals back in two steps. The narrower
    // stone face continues into the head above the paired lights.
    band(l, u, base, head, 0.21, cornice);
    band(l + 0.065, u - 0.065, base, head, 0.39, precast);
    stone(l + 0.15, u - 0.15, base, head);
  }
  for (let i = 0; i < count; i++) {
    const end = i === 0 || i === count - 1;
    if (dock && end) continue;
    const x = (i + 0.5) * pitch;
    const low = upper && portals && end ? 13.86 : base;
    band(x - 0.19, x + 0.19, low, head, depth - 0.11, precast);
    band(x - 0.105, x + 0.105, low, head, depth - 0.046, lintel);
    if (upper) stone(x - half, x + half, low, low + 0.36, 0.32);
    for (const side of [-1, 1]) {
      const a = x + side * spacing / 2;
      if (!upper) {
        panel(a - 0.64, a + 0.64, 0.25, 0.91, slate, 0.34);
        panel(a - 0.57, a + 0.57, 0.31, 0.85, tires, 0.36, windows[2]);
      }
      for (let k = upper ? 1 : 0; k <= (upper ? 3 : 0); k++) {
        if (sills[k] < low) continue;
        sash(glass, f, a, spacing - 0.48, k, i + k);
        if (k === 1 || k === 2) {
          const y = sills[k] + 2.55, r = spacing / 2 - 0.18;
          band(a - r, a + r, y, y + 1.29, 0.25, precast);
          band(a - r, a + r, y + 1.15, y + 1.29, 0.34, lintel);
          for (let j = -2; j <= 2; j++) {
            const t = a + j * r * 0.33;
            panel(t - 0.06, t + 0.06, y + 0.1 + 0.16 * Math.abs(j) * (k - 1), y + 1, cornice, 0.264);
          }
        }
      }
    }
  }
}

// A stair and recessed pair of doors within the surveyed building line.
// The upper aluminium screen sits behind the stone cheeks. Only the
// broad central entrance on Granby rises to the penthouse.
function entrance(mass, limestone, glass, f, main) {
  const { length: w, band, panel, point } = f;
  const x = w / 2, head = main ? 17.25 : 12.99;
  const opening = main ? 3.18 : 2.19;
  const offset = main ? -0.77 : -0.39;
  if (!main) {
    // Broad shoulders return over the triple windows. The parapet
    // stands free of the narrower top floor and casts onto the screen.
    const shoulder = (extra, depth) => f.rect(-extra, w + extra, depth, -1.13);
    mass.loft(shoulder(0, 0.66), shoulder(0.16, 0.86), 12.92, 13.21, cornice,
      { cap: true, soffit: true });
    band(0, w, 13.21, 13.94, 0.68, precast, -1.12);
    brickFace(limestone, point(0, 0.68), point(w, 0.68), 13.94, lintel, 13.21, { scale: 6 });
    band(-0.08, w + 0.08, 13.94, 14.08, 0.77, lintel, -1.21);
    band(x - opening, x + opening, 9.02, 10.27, -0.23, slate, offset);
    for (const sign of [-1, 1]) {
      const a = x + sign * opening / 3;
      band(a - 0.083, a + 0.083, deck, head, -0.12, silver, offset);
      const b = x + sign * (opening + 0.49);
      band(b - 0.49, b + 0.49, 5.01, 12.92, 0.49, precast, offset);
      const l = b - 0.39 + sign * 0.06, r = l + 0.78;
      band(l, r, 5.01, 12.92, 0.66, lintel, 0.47);
      brickFace(limestone, point(l, 0.66), point(r, 0.66), 12.92, lintel, 5.01, { scale: 6, rise: 5.01 });
      band(b - 0.26, b + 0.26, 0, 1.25, 0.49, tires);
    }
  }
  band(0, w, 0, 5.01, -1.56, slate, -2.1);
  band(x - opening, x + opening, deck - 0.01, head, offset, slate, -2.1);
  band(0, w, 5.01, 5.91, 0.31, precast, -2.04);
  if (main) {
    band(0, w, head, 23.5, 0.32, precast, -2.16);
    brickFace(limestone, point(0, 0.32), point(w, 0.32), 23.5, lintel, head, { scale: 6, rise: head });
  }
  for (const side of [-1, 1]) {
    const l = side < 0 ? 0 : x + opening, r = side < 0 ? x - opening : w;
    band(l, r, deck - 0.01, head, 0.36, lintel, -2.16);
    const a = x + side * 1.83;
    band(a - 0.24, a + 0.24, 0, 5.01, 0.09, precast, -1.71);
    band(side < 0 ? 0 : x + 2.07, side < 0 ? x - 2.07 : w, 0, 5.01, 0.21, lintel, -1.71);
    band(a - 0.3, a + 0.3, 0, 1.23, 0.237, tires, -0.86);
    if (main) {
      // The tall central recess carries three lights between two
      // tapering shafts. Return the stone jambs up to the crown.
      brickFace(limestone, point(l, 0.36), point(r, 0.36), head, lintel, deck, { scale: 6, offset: l, rise: deck });
      const end = side < 0 ? 0 : w - 0.46;
      band(end, end + 0.46, deck, 23.5, 0.55, precast, 0.28);
      const shaft = radius => Array.from({ length: 24 }, (_, i) => {
        const t = Math.PI * i / 12;
        return point(x + side * 2.72 + radius * Math.cos(t), 0.11 - radius * Math.sin(t));
      });
      mass.loft(shaft(0.52), shaft(0.42), deck, head - 0.58, lintel);
      mass.loft(shaft(0.42), shaft(0.65), head - 0.58, head, precast, { cap: true });
    }
  }
  const pitch = 2 * opening / 3;
  for (let i = 0; i < 3; i++) {
    const u = x - opening + pitch * (i + 0.5);
    for (let k = 1; k <= (main ? 3 : 2); k++) sash(glass, f, u, pitch - 0.22, k, k + i, offset);
  }
  if (main) {
    for (const d of [-2.85, 2.85]) {
      panel(x + d - 0.54, x + d + 0.54, 19.34, 21.57, cornice, 0.36);
      for (const j of [-1, 0, 1]) {
        const a = x + d + j * 0.28;
        panel(a - 0.06, a + 0.06, 19.44, 21.47, slate, 0.38);
      }
    }
  }
  for (let i = 0; i < 5; i++) band(x - 1.53, x + 1.53, i * 0.16, (i + 1) * 0.16,
    0.2 - i * 0.31, FRONTAGE.stone, -1.76);
  panel(x - 1.59, x + 1.59, 0.8, 5.01, silver, -1.51);
  for (let i = 0; i < 4; i++) {
    const a = x - 1.54 + i * 0.77;
    glass.panel(point(a + 0.045), point(a + 0.725), 0.87, 3.12, tires, -1.47, windows[2]);
    panel(a + 0.045, a + 0.725, 3.24, 4.92, tires, -1.47, slate);
  }
}

// Between the one-storey wings the loading floor is recessed one
// truck depth. Its canopy spans the brick dock between the two towers.
function loadingDock(mass, bricks, f) {
  const { length: w, point, band, panel } = f;
  brickFace(bricks, point(0), point(w), deck, masonry[0]);
  band(0, w, 0, 1.06, 0.24, recess);
  band(0, w, 4.66, 4.86, 4.81, slate);
  band(0, w, 4.86, 5.24, 4.84, cornice);
  band(0, w, 5.24, 5.35, 4.92, lintel);
  for (let i = 0; i < 7; i++) {
    const x = 4 + (i + 0.5) * (w - 8) / 7;
    panel(x - 1.87, x + 1.87, 1.06, 4.66, tires, 0.05);
    panel(x - 1.65, x + 1.65, 1.13, 4.48, slate, 0.08, roofs[1]);
    panel(x - 1.63, x + 1.63, 2.61, 3.04, tires, 0.11, windows[2]);
  }
  for (const a of [0, w - 4.06]) {
    band(a, a + 4.06, deck, 20.38, 0.68, precast, -5);
    band(a - 0.1, a + 4.16, 20.38, 20.63, 0.79, lintel, -5.12);
    panel(a + 1.16, a + 2.9, 6.33, 17.79, slate, 0.71);
    for (const y of sills.slice(1)) panel(a + 1.29, a + 2.77, y, y + 2.43, windows[2], 0.75, sky);
  }
}

// Short, separate plant housings sit back from the avenue parapet.
// Set out the larger cooling bank beside the north end of the court.
// Positions and heights are approximate from the oblique roof view.
function roofPlant(mass, decks, frame, centre, setback, width, depth, base, height, fans = 0) {
  const box = d => frame.rect(centre - width / 2 - d, centre + width / 2 + d,
    -setback + d, -setback - depth - d);
  const top = base + height;
  mass.block(box(0.17), { base, top: base + 0.32, tone: slate, edges: false });
  mass.block(box(0), { base: base + 0.32, top, tone: cornice, edges: false });
  around(mass, box(0), ({ length, panel, band }) => {
    const n = Math.ceil(length / 2.45), pitch = length / n;
    for (let i = 0; i < n; i++) {
      const l = i * pitch + 0.12, r = (i + 1) * pitch - 0.12;
      panel(l, r, base + 0.42, top - 0.14, slate, 0.019, roofs[1]);
      band(l - 0.11, l, base + 0.32, top, 0.08, silver);
    }
    for (let y = base + 0.62; y < top - 0.18; y += 0.34) {
      band(0, length, y, y + 0.085, 0.065, roofs[2]);
    }
  });
  mass.loft(box(0.14), box(0.04), top, top + 0.18, FRONTAGE.paint[5], { cap: true, soffit: true });
  roofSheets(decks, box(0), top + 0.2, 0, 1.12);
  for (let i = 0; i < fans; i++) {
    const x = centre + width * ((i + 0.5) / fans - 0.5);
    const radius = Math.min(depth, width / fans) * 0.4;
    const vent = r => Array.from({ length: 16 }, (_, j) => {
      const a = j * Math.PI / 8;
      return frame.point(x + r * Math.cos(a), -setback - depth / 2 - r * Math.sin(a));
    });
    mass.loft(vent(radius), vent(radius * 0.83), top + 0.2, top + 0.69, silver, { cap: true });
    mass.block(vent(radius * 0.72), { base: top + 0.69, top: top + 0.71, tone: slate, roof: recess, edges: false });
  }
}

function roofline(mass, limestone, decks, main, east, upper, court) {
  const [a, b, c, d, e, f, g, h] = upper;
  const [ne, nw, sw, se] = court;
  // Separate runs of membrane turn around the open light court.
  roofSheets(decks, [a, b, se, ne], roof + 0.04, 0, 1.48);
  roofSheets(decks, [b, c, sw, se], roof + 0.04, 0, 1.61);
  roofSheets(decks, [c, d, e, f, nw, sw], roof + 0.04, 1, 1.48);
  roofSheets(decks, [f, g, h, a, ne, nw], roof + 0.04, 2, 1.61);
  roofSheets(decks, court, deck + 0.04, 0, 0.78);

  const w = main.length;
  const tower = main.rect(0, w, -2.16, -10.8);
  mass.block(tower, { base: roof, top: 23.5, tone: precast, roof: roofs[1] });
  around(mass, tower, (wall, i) => {
    if (!i) return;
    const { point, length, band, panel } = wall;
    brickFace(limestone, point(0), point(length), 23.5, lintel, roof, { scale: 6, rise: roof });
    band(0, length, 22.38, 22.57, 0.15, cornice);
    const n = i === 2 ? 4 : 2;
    for (let j = 0; j < n; j++) {
      const x = (j + 0.5) * length / n;
      panel(x - 0.79, x + 0.79, 19.39, 21.82, slate, 0.06);
      for (let k = 0; k < 6; k++) {
        const y = 19.54 + k * 0.36;
        band(x - 0.8, x + 0.8, y, y + 0.13, 0.17, cornice);
      }
    }
  });
  // The projecting crown encloses a flat roof, with the higher
  // sawtooth crest returning around all four faces of the penthouse.
  const crown = main.rect(0, w, 0.32, -10.8);
  around(mass, crown, f => parapet(mass, limestone, f, 23.5, 0.05, Math.round(f.length / 1.16), true));
  roofSheets(decks, crown, 23.53, 0);
  roofPlant(mass, decks, main, w / 2, 5.84, 5.34, 3.44, 23.53, 1.83);
  roofPlant(mass, decks, east, 29.2, 9.7, 9.4, 5.16, roof + 0.04, 3.12, 2);
  roofPlant(mass, decks, east, 18.1, 5.83, 7.38, 4.32, roof + 0.04, 2.11);
  roofPlant(mass, decks, east, 70.6, 5.24, 7.15, 3.85, roof + 0.04, 1.86);
  roofPlant(mass, decks, main, w + 12.6, 5.3, 7.16, 3.21, roof + 0.04, 1.74);
}

export function courthouse(mass, bricks, glass, { ring }, decks, limestone) {
  const east = face(mass, ring[4], ring[6]), pitch = east.length / 15;
  const south = face(mass, ring[7], ring[8]), north = face(mass, ring[11], ring[13]);
  const main = face(mass, ring[9], ring[10]);
  const dock = face(mass, ring[1], ring[2]);
  const footprint = [];
  // Cut the openings into the low block instead of projecting stair
  // flights onto the public walk. Keep the collision outline unchanged.
  function ground(f, bays, entries = []) {
    const step = f.length / bays;
    let start = 0;
    for (const end of [...entries, bays]) {
      const a = f.point(start * step), b = f.point(end * step);
      if (end > start) {
        footprint.push(a);
        wall(mass, limestone, glass, face(mass, a, b), end - start, false);
      }
      if (end === bays) break;
      const next = (end + 1) * step;
      footprint.push(b, f.point(end * step, -1.94), f.point(next, -1.94));
      entrance(mass, limestone, glass, face(mass, b, f.point(next)), f === main);
      start = end + 1;
    }
  }
  ground(east, 15, [1, 13]);
  ground(face(mass, ring[6], ring[7]), 7);
  ground(south, 7, [1]);
  footprint.push(ring[8]);
  ground(main, 1, [0]);
  footprint.push(ring[10]);
  ground(north, 7, [5]);
  ground(face(mass, ring[13], ring[0]), 1);
  footprint.push(ring[0], ring[1], ring[2]);
  ground(face(mass, ring[3], ring[4]), 1);
  mass.block(footprint, { top: deck, tone: precast, roof: roofs[1] });
  roofSheets(decks, footprint, deck + 0.024, 0, 1.06);
  // The one-storey end wings have their own plain parapets. Return
  // them onto the avenue and stop at the projecting entrance bays.
  for (const wing of [face(mass, ring[3], ring[4]), face(mass, ring[6], ring[7]),
    face(mass, ring[13], ring[0]), face(mass, ring[4], east.point(pitch)),
    face(mass, east.point(14 * pitch), ring[6]), face(mass, ring[7], south.point(south.length / 7)),
    face(mass, north.point(north.length * 6 / 7), ring[13])]) {
    const { length, band, point } = wing;
    band(0, length, deck, deck + 0.64, 0.27, precast, -0.22);
    brickFace(limestone, point(0, 0.27), point(length, 0.27), deck + 0.64, lintel, deck, { scale: 6 });
    band(-0.08, length + 0.08, deck + 0.64, deck + 0.79, 0.36, lintel, -0.29);
  }
  loadingDock(mass, bricks, dock);

  const upper = [east.point(pitch, -1.05), east.point(14 * pitch, -1.05),
    south.point(south.length / 7, -1.05), south.point(south.length, -1.05),
    north.point(0, -1.05), north.point(north.length * 6 / 7, -1.05), ring[1], ring[2]];
  const court = [[-137, -37], [-160, -32], [-148, 15], [-137, 12]];
  mass.block(upper, { base: deck, top: roof, tone: precast, roof: roofs[1], holes: [court] });
  around(mass, upper, (f, i) => {
    if (i === 3) return; // main projection
    const count = [13, 7, 6, 0, 6, 1, 8, 1][i];
    wall(mass, limestone, glass, f, count, true, i === 6, i === 0);
  });
  around(mass, court, f => {
    const n = Math.round(f.length / 3.8);
    for (let j = 0; j < n; j++) {
      for (let k = 1; k <= 3; k++) sash(glass, f, (j + 0.5) * f.length / n, 1.63, k, j);
    }
    f.band(0, f.length, roof, roof + 0.34, 0.08, lintel, -0.35);
  });
  roofline(mass, limestone, decks, main, east, upper, court);
}
