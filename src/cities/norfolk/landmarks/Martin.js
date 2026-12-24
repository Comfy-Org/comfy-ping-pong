import { STREET } from './Podium.js';
import { roofSheets } from './parts.js';
import { WALK } from '../frame.js';
import { FRONTAGE } from '../materials.js';
import { brickFace, face, lights, sash } from './StreetFront.js';

const { masonry, lintel, precast, cornice, roofs, bronze, recess } = FRONTAGE;

// The fanlight is set back between the stone piers. Follow the curve
// with the underside of the lintel, leaving the glass visible behind it.
function portal(mass, glass, wall, x, opening) {
  const { band, panel, rect } = wall;
  const radius = 2.24, spring = 4.28;
  lights(glass, opening, 0, 2 * radius, 0.09, 3.06, 4, lintel);
  lights(glass, opening, 0, 2 * radius, 3.06, spring, 4, bronze);
  band(x - radius, x + radius, spring - 0.21, spring, 1.05, cornice, -1.18);
  panel(x - radius, x + radius, spring, spring + radius, recess, 0.11, FRONTAGE.sky);
  for (const s of [-1, 1]) {
    const t = x + s * 2.69;
    band(t - 0.45, t + 0.45, 0, 7.16, 0.49, precast, -0.29);
    band(t - 0.36, t + 0.36, 0.51, 6.66, 0.63, lintel, 0.45);
    for (const y of [0, 6.66]) band(t - 0.53, t + 0.53, y, y + 0.51, 0.74, cornice);
    const section = a => {
      const edge = x + s * radius * Math.cos(a), end = x + s * (radius + 0.08);
      return rect(Math.min(edge, end), Math.max(edge, end), 0.44, 0.1);
    };
    const rise = a => spring + radius * Math.sin(a);
    for (let i = 0; i < 12; i++) {
      const a = i * Math.PI / 24, b = (i + 1) * Math.PI / 24;
      mass.loft(section(a), section(b), rise(a), rise(b), precast);
    }
    for (let i = 1; i <= 4; i++) {
      const angle = i * Math.PI / 10, end = x + s * radius * Math.cos(angle);
      const bar = u => rect(u - 0.03, u + 0.03, 0.21, 0.16);
      mass.loft(bar(x), bar(end), spring, rise(angle), bronze);
    }
  }
  band(x - 0.035, x + 0.035, spring, spring + radius, 0.21, bronze);
  band(x - 3.27, x + 3.27, spring + radius, 7.35, 0.55, precast, -0.14);
  band(x - 3.52, x + 3.52, 7.35, 7.65, 0.82, lintel);
  mass.loft(rect(x - 3.42, x + 3.42, 0.56, 0), rect(x - 0.04, x + 0.04, 0.56, 0),
    7.65, 9.27, precast, { cap: true });
  for (const s of [-1, 1]) {
    const rake = u => rect(u - 0.19, u + 0.19, 0.85, -0.1);
    mass.loft(rake(x + s * 3.52), rake(x), 7.56, 9.43, lintel, { cap: true, soffit: true });
  }
}

// The Granby elevation of the former store (Norfolk campus master
// plan, pp. 31, 42–43). Keep the arched mezzanine, three floors of
// separate sashes and the wider top lights on distinct stone courses.
const base = 7.56, roof = 27.24;
const brick = masonry[1];

function mezzanine(mass, glass, wall, x) {
  const { point, rect, band, panel } = wall;
  const sill = base + 0.51, spring = 10.59;
  const opening = face(mass, point(x - 1.44, -0.29), point(x + 1.44, -0.29));
  lights(glass, opening, 0, 2.88, sill, spring + 0.48, 2, bronze);
  panel(x - 1.44, x + 1.44, 10.03, 10.15, lintel, -0.18);
  band(x - 1.68, x + 1.68, sill - 0.21, sill + 0.07, 0.31, lintel, -0.35);
  for (const sign of [-1, 1]) {
    const jamb = (a, b, depth) => sign < 0
      ? rect(x - b, x - a, depth, -0.32)
      : rect(x + a, x + b, depth, -0.32);
    mass.block(jamb(1.35, 1.57, 0.14), { base: sill, top: spring, tone: lintel, edges: false });
    // A shallow segmental head, cut through the full reveal.
    const course = t => jamb(1.35 * t, 1.57, 0.14);
    const rise = t => spring + 0.45 * (1 - t * t);
    for (let j = 0; j < 8; j++) {
      const t = j / 8;
      mass.loft(course(t + 0.125), course(t), rise(t + 0.125), rise(t), lintel);
    }
  }
  band(x - 1.57, x + 1.57, spring + 0.45, 11.26, 0.14, lintel, -0.32);
  mass.loft(rect(x - 0.19, x + 0.19, 0.26, -0.09), rect(x - 0.29, x + 0.29, 0.26, -0.09),
    10.92, 12.16, precast);
}

function elevation(mass, bricks, glass, wall, bays, entry) {
  const { band, point, rect, length: w } = wall;
  const courses = (l, r, y, h) => {
    if (r <= l) return;
    band(l, r, y, h, 0, brick, -0.36);
    brickFace(bricks, point(l), point(r), h, brick, y, { offset: l, rise: y });
  };
  // Cut real openings back to the recessed core, with brick returns
  // on both sides. The uppermost pair shares a single stone frame.
  function row(y, h, draw) {
    let left = 0;
    const opening = (a, b) => {
      courses(left, a, y, h);
      left = b;
    };
    // Only a single light of the next pair fits before the map cut.
    if (entry != null) {
      opening(0.51, 1.89);
      sash(glass, wall, 1.2, 1.38, y, h, 2, -0.29);
      band(0.39, 2.01, h, h + 0.26, 0.17, lintel, -0.31);
      band(0.39, 2.01, y - 0.1, y, 0.13, lintel, -0.32);
    }
    bays.forEach((x, i) => draw(x, i, opening));
    courses(left, w, y, h);
  }
  row(base, 11.26, (x, i, opening) => {
    opening(x - 1.56, x + 1.56);
    if (x !== entry) return mezzanine(mass, glass, wall, x);
    band(x - 1.56, x + 1.56, base, 11.26, 0, lintel, -0.36);
    lights(glass, wall, x - 1.32, x + 1.32, 9.42, 11.06, 2, lintel, i);
  });
  courses(0, w, 11.26, 12.55);
  band(0, w, 12.09, 12.55, 0.34, lintel, -0.36);
  for (let k = 0; k < 4; k++) {
    const y = 12.55 + k * 3.48, h = y + 2.27;
    row(y, h, (x, j, opening) => {
      const paired = x === entry || k === 3;
      const half = paired ? 0.69 : 0.61, spacing = paired ? 0.83 : 0.95;
      for (const s of [-1, 1]) {
        const t = x + s * spacing, l = t - half, r = t + half;
        opening(l, r);
        sash(glass, wall, t, half * 2, y, h, 2 * j + k, -0.29);
        band(l - 0.08, r + 0.08, y - 0.11, y, 0.13, lintel, -0.32);
        mass.loft(rect(l, r, 0.15, -0.33), rect(l - 0.17, r + 0.17, 0.15, -0.33),
          h, h + 0.27, lintel, { cap: true, soffit: true });
        band(t - 0.11, t + 0.11, h, h + 0.38, 0.21, precast);
        if (paired) {
          const a = x + s * 1.58;
          band(a - 0.12, a + 0.12, y, h, 0.12, lintel, -0.27);
        }
      }
      if (paired) {
        band(x - 0.19, x + 0.19, y, h, 0.09, lintel, -0.3);
        band(x - 1.77, x + 1.77, y - 0.19, y, 0.23, lintel, -0.16);
      }
    });
    courses(0, w, h, k === 3 ? roof : y + 3.48);
  }
  band(0, w, 22.61, 22.99, 0.28, lintel);
}

// A deep projecting crown with a lower, recessed roof behind it.
// Return the mouldings only at the two real corners, never past the cut.
function crown(mass, bricks, wall, bays, entry, i) {
  const { band, rect, point, length: w } = wall;
  const course = (y, h, reach, tone) =>
    band(i === 2 ? 0 : -reach, i === 0 ? w : w + reach, y, h, reach, tone, -0.41);
  course(25.89, 26.28, 0.26, lintel);
  course(26.28, 26.63, 0.42, cornice);
  course(26.63, 26.91, 0.73, precast);
  course(26.91, roof, 0.99, lintel);
  band(0, w, roof, 28.48, 0, brick, -0.46);
  brickFace(bricks, point(0), point(w), 28.48, brick, roof);
  course(28.48, 28.65, 0.13, lintel);
  const diamond = (x, y, reach) => {
    const slice = r => rect(x - r, x + r, reach, reach - 0.13);
    mass.loft(slice(0.014), slice(0.18), y - 0.24, y, lintel);
    mass.loft(slice(0.18), slice(0.014), y, y + 0.24, lintel);
  };
  const pitch = bays[1] - bays[0];
  for (const x of [...bays.map(t => t - pitch / 2), w - 0.43]) {
    if (x < 0.32) continue;
    diamond(x, 27.98, 0.08);
    mass.loft(rect(x - 0.055, x + 0.055, 0.22, -0.03), rect(x - 0.21, x + 0.21, 0.22, -0.03),
      24.37, 25.92, lintel);
  }
  if (entry == null) return;
  const crest = r => rect(entry - r, entry + r, 0.1, -0.51);
  mass.loft(crest(2.29), crest(0.74), 28.65, 29.29, brick, { cap: true });
  band(entry - 0.82, entry + 0.82, 29.29, 29.43, 0.19, lintel, -0.59);
  diamond(entry, 28.97, 0.15);
}

// Only the northern part of the old department store is inside the
// walkable square. Cut both long walls on the same plane and retain
// the original street axis for the centred entrance and paired sashes.
export function martin(mass, bricks, glass, { ring }, shadows, decks) {
  const cut = (a, b) => {
    const z = WALK.maxZ - 0.1;
    return [a[0] + (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]), z];
  };
  const plan = [ring[0], cut(ring[0], ring[1]), cut(ring[3], ring[2]), ring[3]];
  // Keep the sash backing behind all three exposed walls. The rear
  // edge stays on the cut plane even where the two side walls diverge.
  const core = plan.map(([x, z], i) => [x + (i < 2 ? -0.31 : 0.31), z + (i === 0 || i === 3 ? 0.31 : 0)]);
  mass.block(core, { base, top: roof, tone: recess, roof: roofs[1], edges: false });
  roofSheets(decks, core, roof + 0.025, 3);
  const lower = [];
  for (let i = 0; i < plan.length; i++) {
    lower.push(plan[i]);
    if (i === 1) continue;
    const wall = face(mass, plan[i], plan[(i + 1) % plan.length]);
    const { length: w, band, point } = wall;
    const street = i === 2, court = i === 3;
    const [x0, z0] = point(0), [x1, z1] = point(w);
    const [cx, cz] = point(w / 2 + (street ? 1.25 : court ? 0 : -1.25));
    shadows.pad(cx, STREET, cz, court ? w : w - 2.5, 0.16, Math.atan2(z0 - z1, x1 - x0), 2.4);
    const centre = street ? w - Math.hypot(ring[3][0] - ring[2][0], ring[3][1] - ring[2][1]) / 2 : null;
    const count = street ? 3 : court ? 6 : 4;
    const bays = Array.from({ length: count }, (_, j) => street ? centre + j * 5.38 : (j + 0.5) * w / count);
    elevation(mass, bricks, glass, wall, bays, centre);
    crown(mass, bricks, wall, bays, centre, i);

    // Splay the tall display bays behind the stone piers. Pull the
    // fanlight doors further into the lot under the projecting pediment.
    function recessBay(l, r, depth) {
      const a = point(l, depth), b = point(r, depth);
      lower.push(point(l - 0.1), a, b, point(r + 0.1));
      return face(mass, a, b);
    }
    const depth = -0.46;
    if (street) {
      const halfBay = recessBay(0.14, 2.23, depth);
      lights(glass, halfBay, 0, halfBay.length, 0.38, 4.24, 2, lintel);
      lights(glass, halfBay, 0, halfBay.length, 4.73, 7.09, 2, lintel);
      band(0.14, 2.23, 4.24, 4.73, -0.13, precast, depth);
    }
    for (const [j, x] of bays.entries()) {
      const entrance = street && !j;
      const half = entrance ? 2.24 : street ? 1.98 : court ? 2.24 : 1.85;
      const opening = recessBay(x - half, x + half, entrance ? -1.16 : depth);
      if (entrance) {
        portal(mass, glass, wall, x, opening);
        const [u, v] = point(x, 0.38);
        shadows.pad(u, STREET, v, 0.78, 6.42, 0, 0.62);
        continue;
      }
      for (const [y, h] of [[0.38, 2.97], [2.97, 4.24], [4.73, 5.86], [5.86, 7.09]]) {
        lights(glass, opening, 0, 2 * half, y, h, 3, lintel, j);
      }
      for (const s of [-1, 1]) {
        const t = x + s * (half + 0.14);
        band(t - 0.15, t + 0.15, 0, 7.12, 0.12, lintel, depth);
      }
      band(x - half, x + half, 4.24, 4.73, -0.13, precast, depth);
      band(x - half, x + half, 0, 0.38, 0.08, cornice, depth);
    }
    band(0, w, 7.09, 7.31, 0.21, cornice, -0.52);
    band(0, w, 7.31, base, 0.38, lintel, -0.51);
  }
  mass.block(lower, { top: base, tone: precast, edges: false });
}
