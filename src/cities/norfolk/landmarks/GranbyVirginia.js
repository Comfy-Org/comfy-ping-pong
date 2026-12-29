import { FRONTAGE } from '../materials.js';
import { face, brickFace, lights } from './StreetFront.js';
import { doors, bar } from './NorthTrim.js';
import { roofSheets } from './parts.js';

const { bronze, cornice, lintel, precast, exchangeStone, masonry, recess, slate, silver, roofs } = FRONTAGE;
const belt = 6.24, reveal = 0.46;

// Granby and West Plume. The outer pairs flank a wider central triplet.
// The short return behind the colonnade repeats just the middle group.
function groups(w, long) {
  return long ? [[0.17, 0.263], [0.4, 0.5, 0.6], [0.737, 0.83]].map(row => row.map(t => t * w))
    : [[0.246 * w, 0.5 * w, 0.754 * w]];
}

// Slice a stone arch on common horizontal planes. Close the crown
// above the intrados, including the soffit over the window opening.
function arch(mass, f, x, spring, r, rise, out, back, tone) {
  const thickness = 0.16;
  const half = (y, pad) => (r + pad) * Math.sqrt(Math.max(0, 1 - (y / (rise + pad)) ** 2));
  const cut = (y, side) => {
    const outer = half(y, thickness), inner = half(y, 0);
    return side > 0 ? f.rect(x + inner, x + outer, out, back) : f.rect(x - outer, x - inner, out, back);
  };
  for (const side of [-1, 1]) {
    for (let i = 0; i < 10; i++) {
      const a = rise * Math.sin(Math.PI * i / 20), b = rise * Math.sin(Math.PI * (i + 1) / 20);
      mass.loft(cut(a, side), cut(b, side), spring + a, spring + b, tone);
    }
  }
  const span = half(rise, thickness);
  mass.loft(f.rect(x - span, x + span, out, back), f.rect(x - 0.08, x + 0.08, out, back),
    spring + rise, spring + rise + thickness, tone, { cap: true });
}

function arcade(mass, glass, formwork, f, bays) {
  const { band, point, length: w } = f;
  const pier = (l, r) => {
    band(l, r, 0, 1.39, 0.045, precast, -reveal);
    band(l, r, 1.39, belt, 0, lintel, -reveal);
    brickFace(formwork, point(l), point(r), belt, exchangeStone, 1.39, { offset: l });
  };
  let edge = 0;
  for (const [i, x] of bays.flat().entries()) {
    const door = i === 3;
    const r = door ? 1.38 : 0.95, sill = door ? 0.03 : 1.39, y = 3.78;
    const l = x - r, h = x + r;
    pier(edge, l);
    if (!door) band(l, h, 0, sill, 0.045, precast, -reveal);
    const back = face(mass, point(l, -reveal), point(h, -reveal));
    lights(glass, back, 0, 2 * r, sill, y, door ? 2 : 1, bronze, i);
    if (door) doors(back, r, r - 0.06, bronze, 2.76);
    for (const u of [l, h]) band(u - 0.08, u + 0.08, sill, y, 0.13, precast, -reveal);
    back.band(0, 2 * r, y - 0.1, y, 0.16, bronze);
    // Close the spandrel down to the curve, leaving the semicircle
    // of smoked glass visible behind the stone reveal.
    back.panel(0, 2 * r, y, y + r, recess, 0.055, slate);
    for (let j = 0; j < 10; j++) {
      const a = Math.PI * j / 20, b = Math.PI * (j + 1) / 20;
      for (const sign of [-1, 1]) {
        const jamb = t => {
          const u = x + sign * Math.min(r - 0.004, r * Math.cos(t));
          return sign > 0 ? f.rect(u, h, 0, -reveal) : f.rect(l, u, 0, -reveal);
        };
        mass.loft(jamb(a), jamb(b), y + r * Math.sin(a), y + r * Math.sin(b), lintel);
      }
    }
    arch(mass, f, x, y, r, r, 0.13, -0.06, precast);
    band(l, h, y + r, belt, 0, lintel, -reveal);
    for (const u of [x - r - 0.27, x + r + 0.27]) {
      mass.loft(f.rect(u - 0.11, u + 0.11, 0.21, 0), f.rect(u - 0.19, u + 0.19, 0.61, 0),
        belt - 1.23, belt - 0.32, precast);
    }
    edge = h;
  }
  pier(edge, w);
  band(0, w, belt - 0.55, belt - 0.32, 0.31, precast);
  band(0, w, belt - 0.32, belt, 0.7, cornice);
}

// Set the masonry around openings instead of applying the windows to
// the street plane. All cuts use the same datum for the running bond.
function elevation(mass, glass, bricks, f, long, top) {
  const { length: w, point, band, rect } = f;
  const bays = groups(w, long);
  const attic = top - 3.28;
  const skin = (l, r, y, h) => {
    band(l, r, y, h, 0, masonry[3], -reveal);
    brickFace(bricks, point(l), point(r), h, masonry[3], y, { offset: l, rise: y });
  };
  const levels = [belt, 11.12, 14.8, 18.48, attic, top - 1.06];
  for (let k = 0; k < levels.length - 1; k++) {
    const base = levels[k], next = levels[k + 1];
    const low = base + [0.42, 0.68, 0.68, 0.24, 0.16][k];
    const high = next - [1.42, 0.68, 0.68, 0.68, 0.18][k];
    const half = [0.89, 0.69, 0.69, 0.83, 0.57][k];
    let start = 0;
    for (const [i, x] of bays.flat().entries()) {
      const a = x - half, b = x + half;
      skin(start, a, base, next);
      skin(a, b, base, low);
      skin(a, b, high, next);
      const frame = face(mass, point(a, -0.32), point(b, -0.32));
      lights(glass, frame, 0, b - a, low, high, 1, bronze, i + k);
      const rail = low + (high - low) * 0.56;
      frame.band(0, b - a, rail, rail + 0.08, 0.11, bronze);
      band(a - 0.14, b + 0.14, low - 0.14, low, 0.16, lintel, -reveal);
      if (!k || k === 3) {
        for (const u of [a, b]) band(u - 0.13, u + 0.13, low, high, 0.14, precast, -0.2);
        band(a - 0.28, b + 0.28, high, high + 0.29, 0.33, lintel);
        if (!k) arch(mass, f, x, high + 0.29, half + 0.22, 0.52, 0.37, 0, cornice);
      } else if (k < 3) {
        mass.loft(rect(a, b, 0.13, 0), rect(a - 0.16, b + 0.16, 0.13, 0), high, high + 0.37, precast);
      }
      start = b;
    }
    skin(start, w, base, next);
  }

  // The outer corners and the two breaks in the balcony read as
  // full-height rusticated piers, continuous across the floor lines.
  for (const x of long ? [0.94, 0.33 * w, 0.67 * w, w - 0.94] : [0.94, w - 0.94]) {
    const pitch = (attic - belt) / 32;
    for (let j = 0; j < 32; j++) {
      const y = belt + pitch * j;
      band(x - 0.94, x + 0.94, y, y + pitch - 0.045, 0.24, precast);
    }
  }
  for (const group of bays) {
    const a = group[0] - 1.2, b = group.at(-1) + 1.2;
    band(a, b, belt, belt + 0.42, 0.51, lintel);
    const y = levels[3];
    band(a, b, y - 0.16, y + 0.18, 0.84, lintel);
    band(a, b, y + 1.14, y + 1.21, 0.82, bronze, 0.74);
    const count = Math.ceil((b - a) / 0.22);
    for (let j = 0; j <= count; j++) {
      const u = a + j * (b - a) / count;
      band(u - 0.025, u + 0.025, y + 0.18, y + 1.14, 0.81, bronze, 0.755);
    }
    for (const u of [a, b]) band(u - 0.04, u + 0.04, y + 1.14, y + 1.21, 0.81, bronze);
  }
  band(0, w, attic - 0.24, attic, 0.39, lintel);
  const count = Math.round(w / 1.16);
  for (let i = 0; i < count; i++) {
    const x = (i + 0.5) * w / count;
    mass.loft(rect(x - 0.12, x + 0.12, 0.26, 0), rect(x - 0.17, x + 0.17, 1.08, 0),
      top - 1.05, top - 0.46, lintel, { soffit: true });
  }
  band(0, w, top - 1.06, top - 0.46, 0.14, precast, -reveal);
  band(long ? 0 : -1.24, w + 1.24, top - 0.46, top - 0.17, 1.24, cornice, -reveal);
  band(long ? 0 : -1.31, w + 1.31, top - 0.17, top + 0.06, 1.31, lintel, -reveal);
  band(0, w, top + 0.06, top + 0.56, 0.28, precast, -0.25);
  band(0, w, top + 0.56, top + 0.67, 0.33, cornice, -0.31);
}

// The open masonry porch occupies the end of the eastern wing.
// Its taller parapet hides the bottom landing of the steel escape.
function plumePorch(mass, glass, formwork, porch, front, top) {
  const { length: w, band, point } = porch;
  front.band(0, front.length, 0, 5.42, 0, lintel, -reveal);
  brickFace(formwork, front.point(0), front.point(front.length), 5.42, exchangeStone);
  const n = 3, pitch = (w - 1.26) / n;
  for (let i = 0; i <= n; i++) {
    const x = 0.63 + i * pitch;
    band(x - 0.63, x + 0.63, 0, 1.39, 0, precast, -1.32);
    band(x - 0.56, x + 0.56, 1.39, 5.12, -0.07, lintel, -1.23);
    band(x - 0.63, x + 0.63, 5.12, 5.42, 0, cornice, -1.32);
    if (i < n) {
      const a = (i + 0.5) * front.length / n;
      lights(glass, front, a - 1.63, a + 1.63, 0.02, 4.82, 4, bronze, i);
      doors(front, a, 0.82, bronze, 2.91);
    }
  }
  band(0, w, 5.42, belt, 0.08, lintel, -4.38);
  band(-0.21, w + 0.21, belt - 0.51, belt - 0.32, 0.29, cornice, -4.39);
  band(0, w, belt, belt + 1.02, 0, precast, -0.38);
  for (const x of [0, w - 0.38]) band(x, x + 0.38, belt, belt + 1.02, 0, precast, -4.22);
  mass.block([point(0), point(w), point(w, -4.4), point(0, -4.4)], { top: 0.04, tone: lintel });

  const mid = front.length / 2;
  const stops = [belt, 11.12, 14.8, 18.48, top - 3.28];
  for (const [i, y] of stops.entries()) {
    const h = stops[i + 1], d = i % 2 ? -1.29 : 1.29;
    const a = mid - d, b = mid + d;
    front.band(a - 0.55, a + 0.55, y - 0.11, y, 2.03, silver);
    front.band(mid - 1.84, mid + 1.84, y - 0.11, y, 0.86, silver);
    front.band(mid - 1.84, mid + 1.84, y + 0.96, y + 1.03, 2.03, silver, 1.96);
    for (let j = -8; j <= 8; j++) {
      const x = mid + j * 0.225;
      front.band(x - 0.022, x + 0.022, y, y + 1, 2.02, silver, 1.97);
    }
    for (const u of [mid - 1.8, mid + 1.8]) {
      front.band(u - 0.04, u + 0.04, y + 0.96, y + 1.03, 2, silver);
      mass.loft(front.rect(u - 0.05, u + 0.05, 0.09, 0), front.rect(u - 0.05, u + 0.05, 1.95, 1.86),
        y - 0.91, y, silver);
    }
    if (!h) break;
    for (const out of [1.09, 1.98]) {
      bar(mass, front, a, y, b, h, 0.12, out, silver);
      bar(mass, front, a, y + 1, b, h + 1, 0.062, out, silver);
    }
    const steps = Math.round((h - y) / 0.24);
    for (let j = 1; j <= steps; j++) {
      const x = a + 2 * d * j / steps, t = y + (h - y) * j / steps;
      front.band(x - 0.1, x + 0.1, t - 0.06, t, 1.97, slate, 1.07);
      if (j % 4 === 0) front.band(x - 0.03, x + 0.03, t, t + 1, 1.98, silver, 1.92);
    }
  }
}

// A setback roof court on the centre wing. Alternate broad fields of
// clay and grey pavers behind a coping, leaving both light wells open.
function roofCourt(mass, ring, top) {
  const { point, band, length: w } = face(mass, ring[9], ring[10]);
  const court = [point(2, -2), point(w - 2, -2), point(w - 2, -14), point(2, -14)];
  const pitch = (w - 4) / 7;
  for (let j = 0; j < 8; j++) {
    for (let i = 0; i < 7; i++) {
      const t = 2 + i * pitch, d = -2 - j * 1.5;
      band(t, t + pitch, top, top + 0.14, d, (i + j) % 2 ? masonry[1] : roofs[2], d - 1.5);
    }
  }
  for (const [i, a] of court.entries()) {
    const side = face(mass, a, court[(i + 1) % 4]);
    const wall = (l, r) => {
      side.band(l, r, top, top + 1.38, 0.24, lintel);
      side.band(l, r, top + 1.38, top + 1.48, 0.29, slate, -0.05);
    };
    if (i !== 2) wall(0, side.length);
    else {
      wall(0, side.length / 2 - 1);
      wall(side.length / 2 + 1, side.length);
    }
  }
  const x = w / 2;
  band(x - 3.2, x + 3.2, top, top + 3.13, -14, precast, -18);
  band(x - 3.41, x + 3.41, top + 3.13, top + 3.39, -13.8, lintel, -18.2);
  band(x - 1, x + 1, top + 0.14, top + 2.46, -13.93, slate, -14);
}

// The footprint includes the porch. Set back the whole corner wing,
// leaving both open light courts on Plume at their mapped positions.
export function virginiaCorner(mass, bricks, glass, decks, formwork, ring, top) {
  const porch = face(mass, ring[5], ring[6]);
  const cut = i => {
    const a = ring[i], b = ring[i === 5 ? 4 : 7];
    const distance = p => (p[0] - ring[5][0]) * porch.nx +
      (p[1] - ring[5][1]) * (ring[5][0] - ring[6][0]) / porch.length;
    const t = 4.18 / -distance(b);
    return a.map((v, j) => v + (b[j] - v) * t);
  };
  const corner = cut(5), end = cut(6);
  const main = face(mass, ring[4], corner), front = face(mass, corner, end);
  arcade(mass, glass, formwork, main, groups(main.length, true));
  elevation(mass, glass, bricks, main, true, top);
  elevation(mass, glass, bricks, front, false, top);
  plumePorch(mass, glass, formwork, porch, front, top);

  // Long pale monitor and taller lift head above the street cornice.
  // Keep the far ends well inside the east wing, clear of the court.
  for (const [l, r, h] of [[4.4, 17.9, 2.62], [17.9, 21.74, 6.38]]) {
    main.band(l, r, top, top + h, -3.15, lintel, -7.4);
    main.band(l - 0.17, r + 0.17, top + h, top + h + 0.22, -2.98, cornice, -7.57);
    roofSheets(decks, main.rect(l, r, -3.15, -7.4), top + h + 0.25, 0);
  }
  for (let u = 5.16; u < 17; u += 2.46) main.panel(u, u + 1.2, top + 1.23, top + 1.97, slate, -3.12);

  roofCourt(mass, ring, top);
  const core = ring.slice();
  core[4] = main.point(0, -reveal);
  core[5] = main.point(main.length - reveal, -reveal);
  core[6] = front.point(front.length, -reveal);
  return core;
}
