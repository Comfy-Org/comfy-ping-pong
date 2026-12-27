import { FRONTAGE } from '../materials.js';
import { around, brickFace, canopy, face, lights } from './StreetFront.js';
import { roofSheets } from './parts.js';

const { awnings, bronze, cornice, lintel, masonry, precast, recess, roofs, slate } = FRONTAGE;
const belt = 8.45, pitch = 3.18, crown = belt + 11 * pitch, roof = crown + 2 * pitch;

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
    const tone = solid ? masonry[4] : masonry[2];
    for (const [u, v] of [[l, a], [b, r]]) {
      wall(bricks, f, u, v, 0.72, belt, tone, 0.055);
      band(u, v, 0, 0.72, 0.11, slate, -1.02);
      band(u, v, 0.69, 0.81, 0.16, cornice, -0.14);
    }
    wall(bricks, f, a, b, 3.26, 5.12, tone);
    band(a, b, 5.08, 5.24, 0.12, precast, -0.87);
    const back = face(mass, point(a, -0.48), point(b, -0.48));
    lights(glass, back, 0, b - a, 5.24, 7.97, 4, bronze, j);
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
    for (const side of [a + 0.38, b - 0.67]) {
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
    for (let k = 0; k < 13; k++) {
      const y = belt + pitch * k;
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
  band(0, w, 3.1, 5.35, 0.18, precast, -0.94);
  for (const u of [0, w - 0.23]) band(u, u + 0.23, 3.25, 5.16, 0.39, lintel, 0.16);
  band(0, w, 4.91, 5.16, 0.38, lintel, 0.16);
  band(0, w, 3.02, 3.25, 0.46, cornice, -0.94);
  lights(glass, back, 0, w, 5.35, belt, 4, bronze);
  band(0, w, 5.16, 5.38, 0.72, lintel, -0.96);
  band(0, w, 6.38, 6.46, 0.66, bronze, 0.58);
  for (let u = 0; u < w; u += 0.17) band(u, u + 0.038, 5.38, 6.4, 0.65, bronze, 0.6);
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

// Two tiers of dark screened openings run behind the base of the
// tower. Above them the balcony stacks flank the canted window bays.
function elevation(mass, bricks, glass, f, bays, long) {
  const { length, point, band, panel } = f;
  const step = length / bays;
  for (let j = 0; j < bays; j++) {
    const a = j * step, b = a + step, x = (a + b) / 2;
    if (long && (j === 4 || j === bays - 5)) {
      stack(mass, glass, [point(a, -0.51), point(a + 0.52, 0.91), point(b - 0.52, 0.91), point(b, -0.51)]);
      continue;
    }
    const centre = long && j > 4 && j < bays - 5;
    const tone = centre ? lintel : precast;
    const balconies = long ? [0, 3, 5, 10, 12, 15].includes(j) : j === 2 || j === bays - 2;
    const l = x - 1.46, r = x + 1.46;
    const back = face(mass, point(l, -0.36), point(r, -0.36));
    const podium = belt + 2 * pitch;
    for (const [lo, hi] of [[a, l], [r, b]]) {
      wall(bricks, f, lo, hi, belt, podium, masonry[4], 0.09);
      band(lo, hi, podium, crown, 0.19, tone, -0.56);
      band(lo, hi, crown, roof, 0.04, lintel, -0.56);
    }
    for (let k = 0; k < 13; k++) {
      const y = belt + k * pitch;
      if (k < 2) {
        wall(bricks, f, l, r, y, y + 0.88, masonry[4], 0.09);
        wall(bricks, f, l, r, y + 2.51, y + pitch, masonry[4], 0.09);
        panel(l, r, y + 0.88, y + 2.51, FRONTAGE.tires, -0.41);
        for (let i = 1; i < 6; i++) {
          const u = l + i * (r - l) / 6;
          panel(u - 0.029, u + 0.029, y + 0.88, y + 2.51, bronze, -0.055);
        }
        band(l, r, y + 1.96, y + 2.04, -0.04, bronze, -0.43);
        continue;
      }
      const finish = k < 11 ? tone : lintel;
      const sill = balconies ? 0.08 : 0.73, depth = k < 11 ? 0.19 : 0.04;
      band(l, r, y, y + sill, depth, finish, -0.56);
      band(l, r, y + 2.63, y + pitch, depth, finish, -0.56);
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
  band(0, length, belt + 2 * pitch - 0.15, belt + 2 * pitch, 0.24, cornice, -0.57);
  band(0, length, crown - 0.16, crown + 0.08, 0.33, lintel, -0.54);
  band(0, length, roof, roof + 0.73, 0.22, lintel, -0.64);
  band(0, length, roof + 0.73, roof + 0.84, 0.28, cornice, -0.69);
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
  mass.block(upper, { base: belt, top: roof, tone: precast, roof: roofs[1], soffit: true });
  roofSheets(decks, upper, roof + 0.024, 7);
  around(mass, ring, (f, i) => {
    const w = f.length;
    if (i === 6 || i === 8) {
      corner(mass, glass, f);
    } else if (i === 5 || i === 7 || i === 9) {
      const count = i === 7 ? 16 : 7;
      shops(mass, bricks, glass, f, count, i === 9);
      elevation(mass, bricks, glass, f, count, i === 7);
    } else if (i === 10) {
      f.band(0, w, 0, roof + 0.72, 0.014, precast, -1.15);
    } else if (w > 4) {
      // The south return comes into view above the lower garage,
      // two levels before the walls around the inner court.
      const first = i === 4 ? 2 : 4;
      if (i === 4) f.band(0, w, 0, roof, 0.012, precast, -1.15);
      const bays = Math.round(w / 4.25);
      for (let j = 0; j < bays; j++) {
        const x = (j + 0.5) * w / bays;
        for (let k = first; k < 13; k++) {
          const y = belt + pitch * k;
          lights(glass, f, x - 1.31, x + 1.31, y + 0.7, y + 2.6, 3, bronze, j + k);
          f.band(x - 1.4, x + 1.4, y + 0.56, y + 0.7, 0.17, cornice);
          if (i === 4 && j === 1) terrace(mass, f, x, y + 0.06);
        }
      }
      for (const y of [belt + pitch * first, crown, roof]) {
        f.band(0, w, y - 0.2, y + 0.04, 0.28, lintel);
      }
      f.band(0, w, crown, roof, 0.026, lintel);
      f.band(0, w, roof, roof + 0.6, 0.19, lintel, -0.34);
    }
    if (w > 4) f.band(0, w, belt - 0.49, belt, 0.43, lintel, -1.06);
  });
  const street = face(mass, ring[7], ring[8]);
  for (const x of [17, street.length - 17]) {
    const core = street.rect(x - 5.6, x + 5.6, -6.2, -13.1);
    mass.block(core, { base: roof, top: roof + 2.92, tone: cornice });
    roofSheets(decks, core, roof + 2.95, 0);
    around(mass, core, f => {
      f.band(0, f.length, roof + 2.74, roof + 3.01, 0.17, lintel);
      f.panel(0.63, f.length - 0.63, roof + 0.44, roof + 2.24, slate, 0.05);
    });
  }
}

export function harborCourt(mass, bricks, glass, decks, ring) {
  const top = belt + pitch * 4;
  // The low wing steps out from under the tower towards the lane.
  // Its taller brick head closes the view down College Place.
  mass.block(ring, { top, tone: masonry[1], roof: roofs[1] });
  const head = [ring[10], ring[11], ...ring.slice(0, 4), ring[4], [-240.82, 449.02]];
  mass.block(head, { base: top, top: top + 2.38, tone: precast });
  roofSheets(decks, head, top + 2.41, 1);
  roofSheets(decks, ring, top + 0.024, 4);
  around(mass, ring, (f, i) => {
    if (i >= 7 && i < 11) return;
    const high = i >= 4 && i <= 6 ? top : top + 2.38;
    const w = f.length;
    brickFace(bricks, f.point(0), f.point(w), top - 0.18, masonry[1], 0, {});
    f.band(0, w, 0, 0.63, 0.09, slate);
    f.band(0, w, high - 0.34, high, 0.32, lintel, -0.52);
    if (high > top) f.band(0, w, top, high - 0.34, 0.1, precast);
    if (w < 3) return;
    const n = Math.ceil(f.length / 5);
    for (let j = 0; j <= n; j++) {
      const x = j * w / n;
      f.band(Math.max(0, x - 0.19), Math.min(w, x + 0.19), 0.63, high - 0.34, 0.16, precast);
    }
    for (let k = 0; k < 6; k++) {
      if (i >= 5 && k < 4) continue;
      const y = k < 2 ? k * belt / 2 : belt + (k - 2) * pitch;
      f.band(0, w, y + 0.59, y + 0.72, 0.21, cornice);
      for (let j = 0; j < n; j++) {
        lights(glass, f, j * f.length / n + 0.36, (j + 1) * f.length / n - 0.36,
          y + 0.72, y + 2.84, 3, bronze, k + j);
      }
    }
    f.band(0, f.length, top - 0.22, top + 0.44, 0.26, lintel, -0.48);
  });
}
