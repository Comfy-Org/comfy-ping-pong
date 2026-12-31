import { FRONTAGE } from '../materials.js';
import { around, brickFace, canopy, face, lights } from './StreetFront.js';
import { roofSheets } from './parts.js';

const { awnings, bronze, cornice, lintel, masonry, precast, recess, roofs, slate } = FRONTAGE;
// A tall market floor, three parking decks, two glazed levels and
// nine residential floors. Carry the same slab lines into the court.
const belt = 8.45, pitch = 3.18;
const garage = 3, podium = garage + 2, floors = podium + 9;
const floor = k => belt + k * pitch;
const crown = floor(floors - 2), roof = floor(floors);

// Keep the brick bond continuous across the piers and spandrels.
// The glass sits inside the footprint, behind the exposed returns.
function wall(bricks, f, a, b, low, high, tone, out = 0) {
  f.band(a, b, low, high, out, tone, -1.06);
  brickFace(bricks, f.point(a, out), f.point(b, out), high, tone, low, { offset: a, rise: low });
}

// The entrance on College Place has a half-round canvas hood. Loft
// horizontal chords so the opening underneath stays hollow.
function entrance(mass, glass, f, l, r) {
  const { band, rect, point } = f, x = (l + r) / 2;
  const reveal = face(mass, point(l, -0.85), point(r, -0.85));
  lights(glass, reveal, 0, r - l, 0.06, 3.21, 4, bronze);
  reveal.band(0, r - l, 2.48, 2.63, 0.13, bronze);
  for (const u of [l, r - 0.36]) {
    band(u, u + 0.36, 0, 4.63, 0.12, lintel, -0.98);
    band(u - 0.05, u + 0.41, 0, 0.84, 0.19, precast, -0.65);
  }
  for (const u of [x - 0.12, x + 0.12]) band(u - 0.024, u + 0.024, 0.89, 1.49, -0.65, bronze, -0.81);
  const radius = (r - l) / 2;
  band(l, r, 2.87, 3.16, 1.64, slate, 1.56);
  const y = t => 3.16 + 1.04 * Math.sin(t);
  for (let i = 0; i < 9; i++) {
    const a = i * Math.PI / 18, b = a + Math.PI / 18;
    const fascia = t => {
      const half = radius * Math.cos(t) + 0.048;
      return rect(x - half, x + half, 1.64, 1.58);
    };
    mass.loft(fascia(a), fascia(b), y(a), y(b), slate);
    for (const side of [-1, 1]) {
      const strip = t => {
        const u = x + side * radius * Math.cos(t);
        return rect(u - 0.048, u + 0.048, 1.58, -0.39);
      };
      mass.loft(strip(a), strip(b), y(a), y(b), slate, { soffit: true });
    }
  }
}

// The market wraps onto the two cross streets. The brick piers
// broaden towards the entrance and the shop bays give way to stone.
function shops(mass, bricks, glass, f, count, college) {
  const { band, length, point, rect } = f;
  const bay = length / count;
  for (let j = 0; j < count; j++) {
    const l = j * bay, r = l + bay;
    const solid = college && j >= 3;
    const a = l + (solid ? 0.59 : 0.35), b = r - (solid ? 0.59 : 0.35);
    // The pale pilasters of the street wall carry down to a dark
    // stone plinth. The mezzanine has paired lights in buff brick.
    const centre = count === 16 && j >= 4 && j < 12;
    const tone = masonry[4];
    for (const [u, v] of [[l, a], [b, r]]) {
      wall(bricks, f, u, v, 0.72, belt, tone, 0.055);
      band(u, v, 0, 0.72, 0.11, centre ? lintel : FRONTAGE.hotelGlass[0], -1.02);
      band(u, v, 0.69, 0.81, 0.16, cornice, -0.14);
    }
    if (!solid && (centre || j % 2 === 0)) {
      band(l, a, 0.81, belt, 0.17, lintel, 0.05);
      band(l - 0.04, a + 0.04, 7.28, belt, 0.23, lintel, 0.04);
    }
    wall(bricks, f, a, b, 3.26, 5.12, tone);
    band(a, b, 5.08, 5.24, 0.12, precast, -0.87);
    const back = face(mass, point(a, -0.48), point(b, -0.48));
    const mid = (b - a) / 2;
    wall(bricks, f, a + mid - 0.27, a + mid + 0.27, 5.24, 7.97, tone);
    lights(glass, back, 0, mid - 0.27, 5.24, 7.97, 2, bronze, j);
    lights(glass, back, mid + 0.27, b - a, 5.24, 7.97, 2, bronze, j);
    back.band(0, b - a, 7.26, 7.34, 0.104, bronze);
    if (college && j === 5) {
      entrance(mass, glass, f, a, b);
      continue;
    }
    if (solid) {
      wall(bricks, f, a, b, 0.76, 3.26, tone, -0.35);
      band(a, b, 0, 0.76, -0.26, slate, -1.05);
      continue;
    }
    const door = count === 16 && (j === 5 || j === 10);
    lights(glass, back, 0, b - a, door ? 0.04 : 0.43, 3.26, 4, bronze, j);
    back.band(0, b - a, 2.43, 2.52, 0.12, bronze);
    if (!door) band(a, b, 0, 0.43, -0.24, slate, -1.03);
    else back.band(0, b - a, 0, 0.18, 0.12, bronze);
    canopy(mass, f, a, b, 2.86, 4.14, 1.72, awnings[0]);
    if (centre) continue;
    for (const side of [a + 0.38, a + mid - 0.14, b - 0.67]) {
      for (const start of [side, side + 0.18]) {
        const strip = d => rect(start, start + 0.095, d, d - 0.022);
        mass.loft(strip(1.74), strip(0.16), 2.86, 4.14, lintel, { cap: true });
      }
    }
  }
}

// Canted stacks of windows stand proud of the Boush wall. The same
// pale spandrels continue around the diagonal entrance bays.
function stack(mass, glass, outline) {
  mass.block(outline, { base: belt, top: roof + 0.46, tone: lintel, roof: roofs[0], soffit: true });
  for (let i = 1; i < outline.length; i++) {
    const f = face(mass, outline[i - 1], outline[i]);
    for (let k = 0; k < floors; k++) {
      const y = floor(k);
      lights(glass, f, 0, f.length, y + 0.28, y + 2.58, Math.ceil(f.length / 1.22), bronze, k);
      f.panel(0, f.length, y + 2.58, y + 2.66, cornice, 0.06);
    }
  }
}

function corner(mass, glass, { point, length: w, band }) {
  const back = face(mass, point(0, -0.92), point(w, -0.92));
  lights(glass, back, 0, w, 0.06, 3.08, 4, bronze);
  back.band(0, w, 2.58, 2.69, 0.14, bronze);
  for (const x of [w / 4, w / 2, 3 * w / 4]) back.band(x - 0.05, x + 0.05, 0, 2.58, 0.14, bronze);
  for (const side of [-1, 1]) {
    const x = w / 2 + side * 0.17;
    back.band(x - 0.028, x + 0.028, 0.88, 1.49, 0.19, lintel);
  }
  back.band(w / 4, w * 0.75, 0.02, 0.18, 0.15, bronze);
  // A shallow stone fascia turns back to the piers on both sides.
  // Project the mezzanine glass over the doors, under the round hood.
  const bay = d => [point(0, -0.12), point(0.49, d), point(w - 0.49, d), point(w, -0.12),
    point(w, -0.98), point(0, -0.98)];
  for (const [base, top, depth, tone] of [
    [3.04, 3.2, 0.58, cornice], [3.2, 4.18, 0.46, lintel], [4.18, 4.34, 0.64, precast],
  ]) mass.block(bay(depth), { base, top, tone, soffit: true, edges: false });
  const glazing = bay(0.36);
  mass.block(glazing, { base: 4.34, top: 7.28, tone: recess, edges: false });
  for (let i = 0; i < 3; i++) {
    const f = face(mass, glazing[i], glazing[i + 1]);
    lights(glass, f, 0, f.length, 4.34, 7.28, i === 1 ? 4 : 1, bronze, i);
    f.band(0, f.length, 6.49, 6.58, 0.105, bronze);
  }
  // The diagonal doors sit back under a bow-fronted concrete hood.
  // Wrap the pale lip around the dark soffit and return both into
  // the side piers. The upper glazing continues behind the hood.
  const bow = depth => {
    const arc = Array.from({ length: 17 }, (_, i) => {
      const a = (i - 8) * Math.PI / 16;
      return point(w / 2 + Math.sin(a) * (w / 2 + depth), 0.19 + depth + 1.64 * Math.cos(a));
    });
    return [...arc, point(w + depth, -0.93), point(-depth, -0.93)];
  };
  const hood = bow(0.09);
  mass.block(bow(0), { base: 7.27, top: 7.41, tone: slate, soffit: true, edges: false });
  mass.block(hood, { base: 7.41, top: belt, tone: lintel, soffit: true, edges: false });
  mass.block(bow(0.16), { base: belt - 0.15, top: belt + 0.04, tone: cornice, edges: false });
  for (const x of [0, w - 0.28]) band(x, x + 0.28, 0, belt, 0.14, lintel, -0.94);
  stack(mass, glass, [point(0), point(0.34, 0.55), point(w - 0.34, 0.55), point(w)]);
}

// The balcony slab bows towards the street. Use the same chords
// for the nosing and the guard so neither cuts across the other.
function terrace(mass, f, x, y) {
  const arc = Array.from({ length: 7 }, (_, i) => {
    const t = (i - 3) / 3;
    return f.point(x + t * 1.58, 1.6 - 0.55 * t * t);
  });
  const edge = [f.point(x - 1.58, 0), ...arc, f.point(x + 1.58, 0)];
  const slab = [...edge, f.point(x + 1.58, -0.48), f.point(x - 1.58, -0.48)];
  mass.loft(slab, slab, y - 0.22, y, precast, { cap: true, soffit: true });
  for (let i = 1; i < edge.length; i++) {
    const { panel, length } = face(mass, edge[i - 1], edge[i]);
    panel(0, length, y - 0.07, y, lintel, 0.012);
    panel(0, length, y + 0.08, y + 0.14, bronze, -0.03);
    panel(0, length, y + 1, y + 1.09, bronze, -0.03);
    const n = Math.round(length / 0.17);
    for (let k = 0; k < n; k++) {
      const u = k * length / n;
      panel(u, u + (k ? 0.034 : 0.064), y, y + 1.02, bronze, -0.024);
    }
  }
}

// Recess the parking screens between brick piers. The windows on the
// next two floors span nearly a whole bay, below the narrower stacks.
function podiumBay(mass, bricks, glass, f, a, b, j) {
  const { point, band } = f;
  const l = a + 0.45, r = b - 0.45;
  for (const [u, v] of [[a, l], [r, b]]) {
    wall(bricks, f, u, v, belt, floor(garage), masonry[4], 0.09);
    band(u, v, floor(garage), floor(podium), 0.14, precast, -0.56);
  }
  const back = face(mass, point(l, -0.39), point(r, -0.39));
  for (let k = 0; k < podium; k++) {
    const y = floor(k);
    if (k < garage) {
      wall(bricks, f, l, r, y, y + 0.84, masonry[4], 0.09);
      wall(bricks, f, l, r, y + 2.47, floor(k + 1), masonry[4], 0.09);
      back.panel(0, r - l, y + 0.84, y + 2.47, FRONTAGE.tires, 0);
      for (let i = 1; i < 6; i++) {
        const u = l + i * (r - l) / 6;
        f.panel(u - 0.029, u + 0.029, y + 0.84, y + 2.47, bronze, -0.055);
      }
      band(l, r, y + 1.96, y + 2.04, -0.04, bronze, -0.43);
    } else {
      band(l, r, y, y + 0.61, 0.08, precast, -0.54);
      band(l, r, y + 2.69, floor(k + 1), 0.08, precast, -0.54);
      lights(glass, back, 0, r - l, y + 0.61, y + 2.69, 4, bronze, j + k);
      back.panel(0, r - l, y + 2.04, y + 2.13, bronze, 0.094);
    }
  }
}

function elevation(mass, bricks, glass, f, bays, long) {
  const { length, point, band, panel } = f;
  const step = length / bays;
  for (let j = 0; j < bays; j++) {
    const a = j * step, b = a + step, x = (a + b) / 2;
    if (long && (j === 4 || j === bays - 5)) {
      stack(mass, glass, [point(a, -0.51), point(a + 0.52, 0.91), point(b - 0.52, 0.91), point(b, -0.51)]);
      continue;
    }
    // The white centre of Boush runs uninterrupted to the market
    // cornice. Parking screens occupy only the two buff shoulders.
    const centre = long && j > 4 && j < bays - 5;
    const first = centre ? 0 : podium;
    if (!centre) podiumBay(mass, bricks, glass, f, a, b, j);
    const tone = centre ? lintel : precast;
    const balconies = long ? [0, 3, 5, 10, 12, 15].includes(j) : j === 2 || j === bays - 2;
    const l = x - 1.46, r = x + 1.46;
    const back = face(mass, point(l, -0.36), point(r, -0.36));
    for (const [lo, hi] of [[a, l], [r, b]]) {
      band(lo, hi, floor(first), crown, 0.19, tone, -0.56);
      band(lo, hi, crown, roof, 0.04, lintel, -0.56);
    }
    for (let k = first; k < floors; k++) {
      const y = floor(k), finish = y < crown ? tone : lintel;
      const sill = balconies ? 0.08 : 0.73, depth = y < crown ? 0.19 : 0.04;
      band(l, r, y, y + sill, depth, finish, -0.56);
      band(l, r, y + 2.63, floor(k + 1), depth, finish, -0.56);
      lights(glass, back, 0, r - l, y + sill, y + 2.63, balconies ? 3 : 4, bronze, k + j);
      back.panel(0, r - l, y + 2.04, y + 2.13, bronze, 0.092);
      panel(a, b, y + 2.98, y + 3.02, cornice, depth + 0.02);
      if (balconies) terrace(mass, f, x, y + 0.04);
    }
    if (balconies) {
      for (const u of [a, b - 0.28]) {
        band(u, u + 0.28, crown, roof + 1.48, 0.39, lintel, -0.94);
      }
    }
  }
  for (const level of [garage, podium]) {
    const spans = long ? [[0, 4 * step], [length - 4 * step, length]] : [[0, length]];
    for (const [l, r] of spans) band(l, r, floor(level) - 0.18, floor(level) + 0.04, 0.31, lintel, -0.57);
  }
  band(0, length, crown - 0.16, crown + 0.08, 0.33, lintel, -0.54);
  band(0, length, roof, roof + 0.73, 0.22, lintel, -0.64);
  band(0, length, roof + 0.73, roof + 0.84, 0.28, cornice, -0.69);
}

// Across Tazewell the end wall has two paired outer stacks and
// single lights beside a broad buff spine. The wide centre continues
// down through the parking floors, with the vents tucked to each side.
function tazewellEnd(mass, bricks, glass, f) {
  const { length: w, band, point, panel } = f;
  const centre = w / 2;
  const lightsAt = [-13.18, -9.48, -4.72, 4.72, 9.48, 13.18];
  const pier = (a, b) => {
    band(a, b, belt, roof, 0.16, precast, -0.59);
    for (let k = 1; k < floors; k++) {
      const y = floor(k);
      panel(a, b, y - 0.046, y, cornice, 0.18);
    }
  };
  let start = 0;
  for (const offset of lightsAt) {
    const a = centre + offset - 1.39, b = centre + offset + 1.39;
    if (start < centre && a > centre) {
      wall(bricks, f, start, a, belt, crown, masonry[4], 0.17);
      for (let k = 1; k < floors - 2; k++) {
        panel(start, a, floor(k) - 0.065, floor(k), cornice, 0.21);
      }
      band(start, a, crown, roof, 0.17, lintel, -0.56);
      for (const x of [start, a - 0.38]) band(x, x + 0.38, belt, roof + 0.37, 0.29, precast, -0.42);
    } else pier(start, a);
    const back = face(mass, point(a, -0.31), point(b, -0.31));
    for (let k = 0; k < floors; k++) {
      const base = floor(k), y = base + 0.66, head = base + 2.7;
      const tone = k >= floors - 2 ? lintel : precast;
      band(a, b, base, y, 0.08, tone, -0.56);
      band(a, b, head, floor(k + 1), 0.08, tone, -0.56);
      if (k < garage) {
        panel(a, b, y, head, FRONTAGE.tires, -0.34);
        for (let i = 1; i < 6; i++) {
          const x = a + (b - a) * i / 6;
          panel(x - 0.035, x + 0.035, y, head, bronze, -0.07);
        }
      } else {
        lights(glass, back, 0, b - a, y, head, 3, bronze, k);
      }
      panel(a, b, head - 0.55, head - 0.46, bronze, -0.09);
    }
    start = b;
  }
  pier(start, w);
  for (const y of [floor(garage), crown]) band(0, w, y - 0.16, y + 0.05, 0.33, lintel, -0.57);
  // Raised parapets wrap onto the two returns. Leave the roof well
  // open behind them, with a lower coping over the central panel.
  for (const [a, b, h] of [[0, 10.8, 1.38], [10.8, w - 10.8, 0.61], [w - 10.8, w, 1.38]]) {
    band(a, b, roof, roof + h, 0.21, lintel, -0.47);
    band(a, b, roof + h, roof + h + 0.15, 0.31, cornice, -0.58);
  }
  for (const x of [0, w - 0.57]) {
    band(x, x + 0.57, roof, roof + 1.38, -0.47, lintel, -4.17);
    band(x - 0.05, x + 0.62, roof + 1.38, roof + 1.53, -0.58, cornice, -4.28);
  }
}

export function harborHeights(mass, bricks, glass, decks, ring) {
  // Move the backing walls behind the glazing on all three streets.
  // Intersect the two inset lines at each of the clipped corners.
  const shell = depth => ring.map(([x, z], i) => {
    if (i < 5 || i > 10) return [x, z];
    const direction = k => {
      const [u, v] = ring[k], [a, b] = ring[k + 1];
      return Math.atan2(b - v, a - u);
    };
    const a = direction(i - 1), b = direction(i);
    const d = depth / (1 + Math.cos(a - b));
    return [x - d * (Math.sin(a) + Math.sin(b)), z + d * (Math.cos(a) + Math.cos(b))];
  });
  const upper = shell(0.51);
  mass.block(shell(1.03), { top: belt, tone: recess });
  // The court side of the crown steps in behind the two end wings.
  // Keep the street wall continuous and expose a low roof between them.
  const court = face(mass, ring[1], ring[2]);
  const step = 3.85;
  const inset = [court.point(0, -step), court.point(court.length, -step)];
  const penthouse = upper.slice();
  penthouse.splice(1, 2, ...inset);
  mass.block(upper, { base: belt, top: crown, tone: precast, roof: roofs[1], soffit: true, edges: false });
  mass.block(penthouse, { base: crown, top: roof, tone: lintel, roof: roofs[1], edges: false });
  roofSheets(decks, court.rect(0, court.length, 0, -step), crown + 0.024, 0);
  roofSheets(decks, penthouse, roof + 0.024, 7);
  const setBack = face(mass, ...inset);
  const span = setBack.length / 6;
  for (let j = 0; j < 6; j++) {
    const x = (j + 0.5) * span;
    lights(glass, setBack, x - 2.69, x + 2.69, crown + 0.66, roof - 0.62, 4, bronze, j);
    setBack.band(x - 2.72, x + 2.72, crown + pitch - 0.1, crown + pitch + 0.25, 0.11, precast);
  }
  setBack.band(0, court.length, roof - 0.17, roof + 0.29, 0.16, lintel, -0.44);
  around(mass, ring, (f, i) => {
    const w = f.length;
    if (i === 6 || i === 8) {
      corner(mass, glass, f);
    } else if (i === 5 || i === 7 || i === 9) {
      const count = i === 7 ? 16 : 7;
      shops(mass, bricks, glass, f, count, i === 9);
      if (i === 5) tazewellEnd(mass, bricks, glass, f);
      else elevation(mass, bricks, glass, f, count, i === 7);
    } else if (i === 10) {
      f.band(0, w, 0, roof + 0.72, 0.014, precast, -1.15);
    } else if (w > 4) {
      // The south return comes into view above the lower garage,
      // two levels before the walls around the inner court.
      const first = i === 4 ? garage : podium;
      if (i === 4) f.band(0, w, 0, roof, 0.012, precast, -1.15);
      const bays = Math.round(w / 4.25);
      const last = i === 1 ? floors - 2 : floors;
      for (let j = 0; j < bays; j++) {
        const x = (j + 0.5) * w / bays;
        for (let k = first; k < last; k++) {
          const y = floor(k);
          lights(glass, f, x - 1.31, x + 1.31, y + 0.7, y + 2.6, 3, bronze, j + k);
          f.band(x - 1.4, x + 1.4, y + 0.56, y + 0.7, 0.17, cornice);
          if (i === 4 && j === 1) terrace(mass, f, x, y + 0.06);
        }
      }
      if (i === 1) {
        f.band(0, w, crown - 0.29, crown + 0.81, 0.2, precast, -0.36);
        f.band(0, w, crown + 0.81, crown + 0.94, 0.25, lintel, -0.41);
        return;
      }
      for (const y of [floor(first), crown, roof]) {
        f.band(0, w, y - 0.2, y + 0.04, 0.28, lintel);
      }
      f.band(0, w, crown, roof, 0.026, lintel);
      f.band(0, w, roof, roof + 0.6, 0.19, lintel, -0.34);
    }
    if (w > 4) f.band(0, w, belt - 0.49, belt, 0.43, lintel, -1.06);
  });
  const street = face(mass, ring[7], ring[8]);
  for (const x of [17, street.length - 17]) {
    const core = street.rect(x - 4.9, x + 4.9, -5.1, -10.28);
    mass.block(core, { base: roof, top: roof + 2.92, tone: cornice });
    roofSheets(decks, core, roof + 2.95, 0);
    around(mass, core, f => {
      f.band(0, f.length, roof + 2.74, roof + 3.01, 0.17, lintel);
      f.panel(0.63, f.length - 0.63, roof + 0.44, roof + 2.24, slate, 0.05);
    });
  }
}

// The square lantern stands on the projecting corner of the low
// wing. Set the hipped cap back above a recessed panel on each face.
function courtLantern(mass, f, base) {
  const plan = inset => f.rect(inset, f.length - inset, -inset, inset - f.length);
  const curb = base + 0.92, eaves = base + 6.14;
  mass.block(plan(0.19), { base, top: curb, tone: cornice });
  mass.block(plan(0.61), { base: curb, top: eaves, tone: precast });
  around(mass, plan(0.61), ({ length: w, band }) => {
    for (const u of [0, w - 0.74]) band(u, u + 0.74, curb, eaves, 0.27, lintel);
    band(0.74, w - 0.74, curb, curb + 0.54, 0.18, lintel);
    band(0.74, w - 0.74, eaves - 0.54, eaves, 0.18, lintel);
  });
  mass.block(plan(0.21), { base: eaves, top: eaves + 0.42, tone: lintel, soffit: true });
  mass.loft(plan(0.06), plan(f.length / 2 - 0.12), eaves + 0.42, eaves + 2.74, slate,
    { cap: true, soffit: true });
}

export function harborCourt(mass, bricks, glass, decks, ring) {
  const top = floor(podium);
  // Recess the deck faces behind the piers along the lane. The
  // glazed bridge above them turns back into the south wing.
  const lane = face(mass, ring[4], ring[5]);
  const inset = ring.slice();
  inset[4] = lane.point(0, -1.28);
  inset[5] = lane.point(lane.length, -1.28);
  mass.block(inset, { top, tone: precast, roof: roofs[1], edges: false });
  roofSheets(decks, inset, top + 0.024, 4);
  courtLantern(mass, face(mass, ring[1], ring[2]), top);
  around(mass, ring, (f, i) => {
    if (i >= 7 && i < 11) return;
    const { length: w, point, band } = f;
    band(0, w, top - 0.33, top + 0.35, 0.24, lintel, -1.36);
    band(0, w, top + 0.35, top + 0.49, 0.32, cornice, -1.39);
    if (i < 4) {
      brickFace(bricks, point(0), point(w), top - 0.33, masonry[1], 0, {});
      band(0, w, 0, 0.63, 0.09, slate);
      if (w > 3) {
        for (const l of [0, w - 0.61]) band(l, l + 0.61, 0.63, top - 0.33, 0.14, precast);
        wall(bricks, f, 0.61, w - 0.61, 3.8, top - 2.1, masonry[4], 0.055);
        band(0.61, w - 0.61, top - 2.1, top - 1.86, 0.19, cornice);
      }
      return;
    }
    if (i === 4) {
      band(0, w, 0, belt, 0, masonry[4], -1.34);
      brickFace(bricks, point(0), point(w), belt, masonry[4]);
      const n = 5;
      for (let j = 0; j < n; j++) {
        const a = j * w / n, b = (j + 1) * w / n;
        for (const l of [a, b - 0.32]) band(l, l + 0.32, belt, floor(garage), 0, precast, -1.33);
        f.panel(a, b, belt, floor(garage), recess, -1.24);
        for (let k = 0; k < garage; k++) {
          band(a, b, floor(k), floor(k) + 0.91, 0.08, cornice, -1.3);
        }
      }
      band(0, w, floor(garage), top - 0.33, -0.36, precast, -1.3);
    } else {
      // Close the short return at the end of the inset deck. Carry
      // the brick over the blind wall below the upper window band.
      if (i === 5) band(0, 1.37, 0, top - 0.34, 0, precast, -0.58);
      brickFace(bricks, point(0), point(w), floor(garage), masonry[1]);
      band(0, w, 0, 0.65, 0.07, slate);
      // The long service walls stop at the bridge. Return buff
      // end piers into the recesses below its projecting sill.
      const piers = Math.ceil(w / 8);
      for (let j = 0; j < piers; j++) {
        const l = w * j / piers, r = w * (j + 1) / piers;
        for (const x of [l, r - 0.36]) {
          wall(bricks, f, x, x + 0.36, 0.65, floor(garage) - 0.4, masonry[4], 0.14);
        }
        for (const y of [belt, floor(garage) - 1.93]) {
          band(l + 0.36, r - 0.36, y, y + 0.16, 0.1, cornice);
        }
      }
    }
    band(0, w, floor(garage) - 0.4, floor(garage), 0.23, lintel, -1.33);
    const n = Math.ceil(w / 4.9);
    for (let j = 0; j < n; j++) {
      const a = j * w / n, b = (j + 1) * w / n;
      const back = i === 4 ? face(mass, point(a, -0.36), point(b, -0.36)) : face(mass, point(a), point(b));
      for (let k = garage; k < podium; k++) {
        const y = floor(k);
        lights(glass, back, 0.43, b - a - 0.43, y + 0.63, y + 2.58, 3, bronze, k + j);
        back.panel(0.43, b - a - 0.43, y + 1.99, y + 2.07, bronze, 0.09);
        band(a, b, y + 0.43, y + 0.63, 0.11, cornice, -0.43);
      }
      if (i === 4) band(a, a + 0.38, floor(garage), top - 0.33, 0.04, precast, -0.43);
    }
  });
}
