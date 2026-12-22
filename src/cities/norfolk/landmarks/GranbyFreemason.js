import { roofSheets } from './parts.js';
import { display, plantScreen } from './GranbyRow.js';
import { FRONTAGE } from '../materials.js';
import { around, balcony, brickFace, face, sash, windowBay } from './StreetFront.js';

const { bronze, cornice, lintel, masonry, precast, recess, roofs, shop, sky, slate, windows } = FRONTAGE;

// The old hotel's projecting cornice turns both street corners. Keep
// the smaller cap through the returns of the narrow light well.
function hotelEaves(mass, { band, length: w, rect }, top, main) {
  if (!main) {
    band(0, w, top - 0.32, top + 0.53, 0.16, precast, -0.3);
    band(-0.08, w + 0.08, top + 0.53, top + 0.69, 0.25, lintel, -0.39);
    return;
  }
  band(-0.15, w + 0.15, top - 1.38, top - 1.17, 0.35, lintel);
  band(0, w, top - 1.17, top - 0.43, 0.18, cornice);
  const n = Math.round(w / 0.95);
  for (let i = 0; i < n; i++) {
    const x = w * (i + 0.5) / n;
    mass.loft(rect(x - 0.13, x + 0.13, 0.36, 0.12), rect(x - 0.19, x + 0.19, 1.15, 0.12),
      top - 1.15, top - 0.41, precast, { soffit: true });
  }
  band(-1.24, w + 1.24, top - 0.43, top - 0.22, 1.24, cornice, -0.1);
  band(-1.31, w + 1.31, top - 0.22, top + 0.04, 1.31, lintel, -0.26);
  band(-0.16, w + 0.16, top + 0.04, top + 0.61, 0.16, precast, -0.35);
  band(-0.28, w + 0.28, top + 0.61, top + 0.74, 0.28, lintel, -0.44);
}

// Granby's suspended entrance canopy has a shallow bow in plan.
function hotelEntry(mass, { point, band, length: w }) {
  const x = w / 2;
  const hood = extra => [
    point(x - 3.1 - extra, 0.1),
    ...Array.from({ length: 17 }, (_, i) => {
      const a = Math.PI * (i / 16 - 0.5);
      return point(x + (3.1 + extra) * Math.sin(a), 1.54 + (1.56 + extra) * Math.cos(a));
    }),
    point(x + 3.1 + extra, 0.1),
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
  }
}

function hotelStreet({ mass, glass: shops }, glass, f, top, onGranby) {
  const { band, panel, length: w, rect } = f;
  const base = 7.58, floor = (top - base - 1.32) / 7;
  // Two storeys of channelled limestone with deep shop reveals.
  band(0, w, 0, base, 0.055, precast);
  band(0, w, 0, 0.52, 0.15, cornice);
  const bay = (w - 3.6) / 5;
  for (let j = 0; j < 5; j++) {
    const x = 1.8 + (j + 0.5) * bay;
    display(shops, f, x, bay - 0.61, j === 2);
    if (j !== 2 || !onGranby) {
      for (const side of [-1, 1]) sash(glass, f, x + side * 0.87, 1.24, 4.79, 6.83, j, 0.06);
    }
    for (let y = 4.61; y < 6.96; y += 0.59) {
      panel(x - bay / 2, x - bay / 2 + 0.31, y, y + 0.038, cornice, 0.12);
      panel(x + bay / 2 - 0.31, x + bay / 2, y, y + 0.038, cornice, 0.12);
    }
  }
  for (let j = 1; j < 5; j++) {
    const x = 1.8 + j * bay;
    band(x - 0.29, x + 0.29, 0, 3.99, 0.18, precast);
    band(x - 0.39, x + 0.39, 3.67, 3.99, 0.27, lintel);
  }
  band(0, w, 3.99, 4.23, 0.28, cornice);
  band(-0.38, w + 0.38, base - 0.35, base, 0.46, lintel);
  band(0, w, base, base + 0.16, 0.25, cornice);
  // Broad rusticated piers flank a field of buff running bond. The
  // narrower openings by the corners light the service rooms.
  for (const a of [0, w - 2.16]) {
    band(a, a + 2.16, 0, top - 1.38, 0.16, precast);
    for (let y = 0.48; y < top - 1.38; y += 0.52) {
      panel(a, a + 2.16, y, y + 0.035, cornice, 0.19);
    }
  }
  for (let k = 0; k < 7; k++) {
    const y = base + floor * k;
    for (let j = 0; j < 9; j++) {
      const x = 3.82 + j * (w - 7.64) / 8;
      const width = j === 1 || j === 7 ? 0.66 : 1.31;
      const door = k === 6 || (k === 5 && !onGranby && j !== 1 && j !== 7);
      const sill = y + (door ? 0.29 : 0.74);
      sash(glass, f, x, width, sill, y + floor - 0.45, 3 * j + k);
      band(x - width / 2 - 0.15, x + width / 2 + 0.15, sill - 0.13, sill, 0.26, lintel);
      if (k >= 4) band(x - 0.12, x + 0.12, y + floor - 0.42, y + floor - 0.1, 0.17, precast);
    }
  }
  // The long iron galleries cast a continuous shadow beneath the
  // cornice, with a shorter second balcony on Freemason.
  balcony(f, w / 2, w - 5.4, base + floor * 6 + 0.24, 1.1);
  if (onGranby) {
    hotelEntry(mass, f);
    const x = w * 0.22;
    for (let k = 0; k < 6; k++) {
      const y = base + floor * k + 0.24;
      balcony(f, x, 3.88, y, 1.41);
      const run = k % 2 ? -1.54 : 1.54;
      const flight = t => rect(t - 0.11, t + 0.11, 1.29, 0.42);
      mass.loft(flight(x - run), flight(x + run), y, y + floor, slate);
    }
  } else {
    balcony(f, w / 2, w * 0.46, base + floor * 5 + 0.24, 1.02);
    for (const x of [3.82, w - 3.82]) balcony(f, x, 1.94, base + floor * 5 + 0.24, 0.64);
  }
}

// The service elevation fills the view north from the Waterside lamps.
// Keep the windows aligned with the street storeys as they turn into
// the light well. Return the limestone bands onto the two outer bays.
function hotelLane(glass, f, top) {
  const { band, length: w } = f;
  const rise = (top - 8.9) / 7;
  band(0, w, 0, 0.61, 0.14, cornice);
  band(0, w, 4.24, 4.49, 0.24, precast);
  band(0, w, 7.27, 7.58, 0.33, lintel);
  band(0, w, top - 4.88, top - 4.57, 0.23, precast);
  for (const a of [0, w - 1.05]) band(a, a + 1.05, 0.61, top - 1.38, 0.11, precast);
  for (let j = 0; j < 8; j++) {
    const x = 1.1 + (j + 0.5) * (w - 2.2) / 8;
    const width = j === 1 || j === 6 ? 0.84 : 1.39;
    for (let k = 0; k < 9; k++) {
      const y = k < 2 ? 1.14 + k * 3.62 : 8.32 + (k - 2) * rise;
      const h = k === 0 ? 2.53 : 2.02;
      sash(glass, f, x, width, y, y + h, j + k);
      const half = width / 2 + 0.12;
      band(x - half, x + half, y - 0.14, y, 0.17, lintel);
      if (k >= 6) band(x - 0.14, x + 0.14, y + h, y + h + 0.31, 0.12, precast);
    }
  }
}

// Two roof levels behind the cornice. A short brick lift overrun
// breaks the long bank of recessed vents above the lane.
function hotelRoof(mass, brick, decks, front, top) {
  const { rect } = front;
  const plant = rect(9.6, 20.46, -11, -18.4);
  mass.block(plant, { base: top, top: top + 2.12, tone: cornice, roof: roofs[0] });
  around(mass, plant, ({ band, panel, length: w }) => {
    band(-0.19, w + 0.19, top + 2.07, top + 2.28, 0.22, lintel, -0.22);
    panel(0.46, w - 0.46, top + 0.32, top + 1.84, recess, 0.04);
    for (let t = 1.93; t < w - 0.5; t += 1.47) band(t, t + 0.11, top + 0.3, top + 1.89, 0.12, slate);
  });
  const head = rect(20.4, 26.86, -9.84, -15.32);
  mass.block(head, { base: top, top: top + 3.5, tone: masonry[3] });
  around(mass, head, ({ point, band, panel, length: w }) => {
    brickFace(brick, point(0), point(w), top + 3.5, masonry[3], top);
    band(-0.18, w + 0.18, top + 3.26, top + 3.57, 0.22, precast, -0.32);
    panel(0.81, w - 0.81, top + 2.37, top + 2.95, slate, 0.05);
  });
  roofSheets(decks, head, top + 3.54, 0);
}

export function james(granby, { ring, top }, glass, decks) {
  const { mass, brick } = granby;
  // The projecting west annex drops below the hotel. Retain the
  // mapped notch in the lane wall all the way up to the roof.
  const tower = [...ring.slice(0, 11), ring[13]], annex = ring.slice(10);
  const tone = masonry[3];
  mass.block(tower, { top, tone, roof: roofs[1] });
  roofSheets(decks, tower, top + 0.035, 0);
  roofSheets(decks, annex, 18.69, 0);
  around(mass, tower, (f, i) => {
    const { length: w, point, band } = f;
    brickFace(brick, point(0), point(w), top, tone);
    hotelEaves(mass, f, top, i <= 1 || i === 6 || i === 7);
    if (i <= 1) return hotelStreet(granby, glass, f, top, i === 1);
    if (i === 6) return hotelLane(glass, f, top);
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
  hotelRoof(mass, brick, decks, face(mass, ring[1], ring[2]), top);
}

// Metro's balconies are cut back behind the brick piers. The deep
// white roof plates shade selected bays on both sides of the corner.
function apartmentFront({ mass, brick, glass: shops }, glass, f, count, base, top) {
  const { length: w, band, point, panel } = f;
  const step = (w - 1.16) / count, dy = (top - base) / 3;
  brickFace(brick, point(0), point(w), base, masonry[0]);
  band(0, w, 0, 0.49, 0.12, masonry[2]);
  band(0, w, 4.22, 4.39, 0.17, masonry[2]);
  band(0, w, base - 0.4, base - 0.18, 0.38, masonry[2]);
  band(0, w, base - 0.18, base, 0.32, masonry[0]);
  for (let j = 0; j < count; j++) {
    const l = j * step + 1.16, r = l + step - 1.16, x = (l + r) / 2;
    const loggia = j === 0 || j === count - 1 || j % 3 === 2;
    display(shops, f, x, r - l, j === 1 || j === count - 1);
    const hood = d => f.rect(l - 0.1, r + 0.1, d, 0);
    mass.loft(hood(1.08), hood(0.13), 3.17, 3.99, bronze, { cap: true, soffit: true });
    band(l - 0.1, r + 0.1, 3, 3.18, 1.08, bronze, 0.94);
    for (const s of [-1, 0, 1]) sash(glass, f, x + s * 1.05, 0.91, 5.02, base - 0.94, j + s + 1);
    // Bring the solid bays out to the face of the lower wall.
    const depth = loggia ? -0.94 : -0.08;
    band(l, r, base, top, depth, lintel, -1.21);
    for (let k = 0; k < 3; k++) {
      const y = base + k * dy;
      const sill = y + (loggia ? 0.19 : 0.75);
      panel(l + 0.32, r - 0.32, sill, y + dy - 0.38, cornice, depth + 0.035);
      const span = (r - l - 0.64) / 3;
      for (let p = 0; p < 3; p++) {
        const a = l + 0.32 + p * span;
        glass.panel(point(a + 0.06), point(a + span - 0.06), sill + 0.08, y + dy - 0.46,
          windows[(p + k) % 3], depth + 0.063, (j + p + k) % 5 ? sky : shop);
      }
      if (loggia && k) {
        band(l, r, y - 0.13, y + 0.04, 0.26, lintel, -0.96);
        band(l, r, y + 1.04, y + 1.13, 0.21, lintel, 0.1);
        for (let t = l + 0.1; t < r; t += 0.19) panel(t, t + 0.047, y, y + 1.05, lintel, 0.15);
      }
    }
    band(l - 1.16, r, top - 0.11, top + 0.36, 0.26, precast, -1.72);
    if (loggia) {
      // Project the slab over the paired corner balconies, with a
      // recessed metal fascia and white coping above the brick piers.
      const a = j === 0 ? -1.31 : l - 1.32;
      const b = j === count - 1 ? w + 1.31 : r + 0.67;
      band(a, b, top + 0.33, top + 0.52, 1.31, lintel, -2.82);
      band(a + 0.22, b - 0.22, top + 0.52, top + 1.05, 1.08, cornice, -2.57);
      band(a, b, top + 1.05, top + 1.18, 1.31, lintel, -2.82);
    }
  }
  for (let j = 0; j <= count; j++) {
    const x = j * step;
    band(x, x + 1.16, base, top - 0.11, 0.16, masonry[0], -1.22);
    brickFace(brick, point(x, 0.16), point(x + 1.16, 0.16), top - 0.11, masonry[0], base);
    band(x, x + 1.16, 0, 0.54, 0.17, masonry[2]);
  }
  band(w - 1.16, w, top - 0.11, top + 0.36, 0.26, precast, -1.72);
}

export function metro(granby, { ring, top }, glass, decks) {
  const { mass, brick } = granby;
  const base = 7.97;
  mass.block(ring, { top: base, tone: masonry[0], roof: roofs[0] });
  const front = face(mass, ring[12], ring[13]), side = face(mass, ring[13], ring[14]);
  // Follow the courtyard and every jog on the rear service lane.
  const upper = [...ring.slice(0, 12), front.point(0, -1.18),
    front.point(front.length - 1.18, -1.18), side.point(side.length, -1.18)];
  mass.block(upper, { base, top, tone: precast, roof: roofs[1] });
  around(mass, upper, (f, i) => {
    if (i === 12 || i === 13) return;
    const { length: w, band } = f;
    brickFace(brick, ring[i], ring[(i + 1) % ring.length], base, masonry[0]);
    band(0, w, top - 0.13, top + 0.34, 0.15, lintel, -0.28);
    if (w < 3.8 || i === 11) return;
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
    const n = Math.floor(w / 3.8);
    for (let j = 0; j < n; j++) {
      const x = (j + 0.5) * w / n;
      for (let k = 0; k < 3; k++) windowBay(f, x, 2.13, base + 0.77 + k * 3.52, 2.19, j + k);
    }
  });
  roofSheets(decks, upper, top + 0.02, 12, 1.08);
  // The two banks face one another across the courtyard.
  for (const [l, r, height] of [[4.45, 13.41, 1.52], [27.04, 36.18, 1.89]]) {
    plantScreen(mass, decks, side.rect(l, r, -10.6, -16.39), top, height);
  }
  apartmentFront(granby, glass, front, 6, base, top);
  apartmentFront(granby, glass, side, 7, base, top);
}
