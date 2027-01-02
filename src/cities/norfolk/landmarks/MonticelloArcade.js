import { FRONTAGE as t } from '../materials.js';
import { edgeFrame } from './Frontage.js';
import { brickFace, face, lights } from './StreetFront.js';
import { doors, roundel } from './NorthTrim.js';
import { roofSheets } from './parts.js';

// Monticello Arcade terminates the view down the avenue. The two
// seven-bay elevations are different widths and aren't quite parallel.
// Pull the backing wall inside the survey line to seat the Ionic order.
const recess = 3.1, beam = 8.87, roof = 13.68, backingDepth = -1.12;

export function arcadeEnds(ring) {
  const corner = i => edgeFrame(ring[i], ring[3 - i]).point(0.48);
  return [2, 0].map(i => {
    const a = corner(i), b = corner((i + 1) % 4);
    const { length, point } = edgeFrame(a, b);
    const mid = length / 2, half = length / 14 - 0.38;
    const mouth = d => point(mid - d);
    const door = d => point(mid - d, -recess);
    const pitch = length / 7;
    const axes = [0.69, pitch, 2 * pitch, mid - half - 0.52,
      mid + half + 0.52, 5 * pitch, 6 * pitch, length - 0.69];
    return { a, b, mid, half, mouth, door, recess, axes };
  });
}

// The flutes taper into a broad neck below paired scrolls. Use the
// same column centres for the attic piers and the shop divisions.
function column(mass, f, x) {
  const section = (r, flute = 0) => Array.from({ length: 32 }, (_, i) => {
    const a = i * Math.PI / 16, radius = r - flute * (i % 2);
    return f.point(x + radius * Math.cos(a), 0.16 - radius * Math.sin(a));
  });
  f.band(x - 0.51, x + 0.51, 0, 0.39, 0.66, t.cornice, -0.51);
  mass.loft(section(0.5), section(0.43), 0.39, 0.65, t.lintel, { cap: true });
  mass.loft(section(0.43, 0.033), section(0.35, 0.028), 0.65, 8.13, t.paint[0]);
  mass.loft(section(0.37), section(0.53), 8.13, 8.55, t.precast, { soffit: true });
  for (const c of [x - 0.38, x + 0.38]) {
    roundel(mass, f, c, 8.46, 0.238, 0.71, t.lintel, 8);
    roundel(mass, f, c, 8.46, 0.144, 0.74, t.cornice, 8);
  }
  f.band(x - 0.62, x + 0.62, 8.55, beam, 0.79, t.lintel, -0.52);
}

// Broken segmental pediment. Sweep each moulding up its own arc,
// leaving a gap through which the central attic lights remain visible.
function pediment(mass, f, mid, span) {
  for (const sign of [-1, 1]) {
    const cut = (a, b, front, back) => {
      const x = mid + sign * a, u = mid + sign * b;
      return f.rect(Math.min(x, u), Math.max(x, u), front, back);
    };
    // Start the circular segment above its spring line. Both the
    // recessed field and the projecting lip stop at the same reveal.
    const rise = 1.56, opening = 0.86;
    const drop = (span * span - opening * opening - rise * rise) / (2 * rise);
    const radius = Math.hypot(span, drop);
    for (const [inset, depth, tone, solid] of [
      [0.22, 0.65, t.cornice, true], [0.12, 0.85, t.precast], [0, 1.03, t.lintel],
    ]) {
      const r = radius - inset;
      const height = Math.sqrt(r * r - opening * opening) - drop;
      const section = h => {
        const x = Math.sqrt(r * r - (h + drop) ** 2);
        const inner = solid ? opening : Math.max(opening, x - 0.42);
        return cut(inner, Math.max(x, opening + 0.01), depth, 0.19);
      };
      for (let j = 0; j < 12; j++) {
        const h = height * j / 12, next = height * (j + 1) / 12;
        mass.loft(section(h), section(next), 10.12 + h, 10.12 + next, tone, { cap: j === 11 });
      }
    }
  }
}

// The recessed upper bays have two pairs of tall lights separated
// by a pale masonry mullion. The column shafts stand free of the glass.
function sashPair(mass, glass, f, l, r, bottom, top, seed) {
  const { point, band } = f;
  const mid = (l + r) / 2, depth = top > beam ? -0.61 : -0.85;
  const back = face(mass, point(l, depth), point(r, depth));
  lights(glass, back, 0, r - l, bottom, top, 4, t.tires, seed);
  for (const x of [l, r - 0.13]) band(x, x + 0.13, bottom, top, depth + 0.19, t.bronze, backingDepth);
  band(mid - 0.105, mid + 0.105, bottom, top, depth + 0.29, t.precast, backingDepth);
  band(mid - 0.065, mid + 0.065, bottom, top, depth + 0.37, t.lintel, depth + 0.25);
  band(l, r, bottom - 0.18, bottom, 0.04, t.lintel, backingDepth);
  band(l, r, top - 0.14, top, depth + 0.26, t.bronze, backingDepth);
}

// The canvas bows out below the high transom. Each rolled edge
// returns to the recessed display, leaving the two end doors open.
function shop(mass, glass, stone, f, l, r, j) {
  const { point, band, rect } = f;
  const entry = j === 0 || j === 6;
  const depth = entry ? -1.02 : -0.54;
  const back = face(mass, point(l, depth), point(r, depth));
  const w = r - l;
  lights(glass, back, 0, w, entry ? 0.04 : 0.38, 3.02, 4, t.bronze, j);
  if (entry) {
    doors(back, w / 2, w / 4, t.bronze, 2.7);
    band(l, r, 0, 0.025, 0.08, t.cornice, backingDepth);
  } else {
    band(l, r, 0, 0.38, -0.23, t.cornice, backingDepth);
    const roll = [[2.93, 1.48], [3.19, 1.48], [3.44, 1.4],
      [3.67, 1.16], [3.93, 0.69], [4.26, -0.25]];
    const sheet = d => rect(l + 0.04, r - 0.04, d, d - 0.095);
    for (let k = 1; k < roll.length; k++) {
      const [y, d] = roll[k - 1], [h, u] = roll[k];
      mass.loft(sheet(d), sheet(u), y, h, t.neonHouse, { soffit: k === 1, cap: k === roll.length - 1 });
    }
    band(l, r, 4.22, 4.31, -0.21, t.bronze, depth);
  }
  back.band(0, w, 3.02, 3.17, 0.18, t.bronze);
  lights(glass, back, 0, w, 3.17, 4.31, 8, t.bronze, j);
  band(l, r, 4.31, 5.08, -0.42, t.precast, backingDepth);
  brickFace(stone, point(l, -0.42), point(r, -0.42), 5.08, t.paint[0], 4.31, { offset: l, scale: 5 });
  for (const y of [4.31, 4.96]) band(l, r, y, y + 0.12, -0.25, t.lintel, -0.45);
  for (const x of [l, r - 0.15]) band(x, x + 0.15, 4.43, 4.96, -0.25, t.lintel, -0.45);
}

// Face the two deep returns into the opening. Keep the stone lining
// proud of the backing wall so the planes never coincide at the doors.
function portal(mass, glass, stone, { mouth, door, half }) {
  const inner = face(mass, door(half), door(-half));
  const w = 2 * half;
  lights(glass, inner, 0, w, 0.02, 3.04, 4, t.bronze);
  doors(inner, half, half / 2, t.bronze, 2.85);
  inner.band(0, w, 3.04, 3.68, 0.23, t.precast);
  lights(glass, inner, 0, w, 3.68, beam, 4, t.tires);
  for (const y of [3.68, 5.06, 7.76]) inner.band(0, w, y, y + 0.14, 0.21, t.bronze);
  for (const [a, b] of [[mouth(half), door(half)], [door(-half), mouth(-half)]]) {
    const wall = face(mass, a, b);
    wall.band(0, recess, 0, 0.49, 0.08, t.cornice, -0.05);
    for (const [low, high] of [[0.49, 4.31], [4.46, beam]]) {
      brickFace(stone, a, b, high, t.precast, low, { scale: 4, rise: low });
    }
    wall.band(0, recess, 4.31, 4.46, 0.11, t.lintel, -0.05);
  }
  inner.band(0, w, beam - 0.14, beam, recess + 0.12, t.cornice);
  for (const d of [0.38, 1.63, 2.88]) inner.band(0, w, beam - 0.29, beam - 0.14, d, t.lintel, d - 0.19);
}

function elevation(mass, glass, stone, end) {
  const { a, b, mid, axes } = end;
  const f = face(mass, a, b);
  const { band, length: w, point, rect } = f;
  const pitch = w / 7;
  portal(mass, glass, stone, end);

  for (const [i, x] of axes.entries()) {
    const l = i === 0 ? 0 : x - 0.52, r = i === 7 ? w : x + 0.52;
    const jamb = i === 3 || i === 4;
    const depth = jamb ? -0.08 : -0.44;
    band(l, r, 0, beam, depth, t.precast, backingDepth);
    brickFace(stone, point(l, depth), point(r, depth), beam, t.lintel, 0, { offset: l, scale: 5 });
    column(mass, f, x);
    band(l, r, 10.12, 13.88, 0.46, t.lintel, backingDepth);
    band(x - 0.29, x + 0.29, 10.28, 13.31, 0.51, t.rotundaGreen, 0.43);
    for (const u of [x - 0.42, x + 0.31]) band(u, u + 0.11, 10.2, 13.39, 0.63, t.paint[0], 0.44);
    // Project the order through the main cornice to the coping.
    const size = jamb ? 0.91 : 0.64;
    band(x - size, x + size, beam, 9.71, 0.9, t.lintel);
    band(x - size, x + size, 13.32, 14.27, 0.98, t.precast, -0.52);
    mass.loft(rect(x - size, x + size, 0.98, -0.52), rect(x - size - 0.13, x + size + 0.13, 1.14, -0.64),
      14.27, 14.46, t.lintel, { cap: true });
    if (!i) continue;
    const start = axes[i - 1] + 0.52;
    sashPair(mass, glass, f, start, l, 10.34, 13.25, i + 1);
    const crest = (start + l) / 2;
    roundel(mass, f, crest, 14.02, 0.38, 0.88, t.lintel, 12);
    roundel(mass, f, crest, 14.02, 0.23, 0.92, t.rotundaGreen, 12);
    if (i !== 4) {
      shop(mass, glass, stone, f, start, l, i - 1);
      sashPair(mass, glass, f, start, l, 5.26, beam, i);
    }
  }
  band(0, w, beam, 9.71, 0.69, t.precast, backingDepth);
  f.panel(0, w, 9.15, 9.54, t.rotundaGreen, 0.71);
  mass.loft(rect(0, w, 0.91, backingDepth), rect(0, w, 1.22, backingDepth), 9.71, 9.98,
    t.cornice, { soffit: true });
  band(0, w, 9.98, 10.16, 1.26, t.lintel, backingDepth);
  pediment(mass, f, mid, pitch * 0.68);
  band(0, w, 13.25, 13.58, 0.53, t.cornice, backingDepth);
  mass.loft(rect(0, w, 0.54, backingDepth), rect(0, w, 0.87, backingDepth), 13.58, 13.8, t.precast);
  band(0, w, 13.8, 13.95, 0.91, t.lintel, backingDepth);
  band(0, w, 13.95, 14.17, 0.59, t.precast, -0.4);
}

// A continuous ridge between the two end bays, above the flat side
// ranges. The clerestory and roof ribs share the same transverse grid.
function lantern(mass, glass, ends) {
  const f = face(mass, ...ends.map(e => e.mouth(0)));
  const a = 3.4, b = f.length - a;
  f.band(a, b, roof, 15.42, 4.15, t.windows[2], -4.15);
  f.band(a, b, roof, 14.22, 4.28, t.slate, -4.28);
  const gable = (batch, l, r, width, y, tone) => batch.loft(f.rect(l, r, width, -width),
    f.rect(l, r, 0.1, -0.1), 15.42, y, tone, { cap: true, soffit: true });
  // Cut the glass at the actual rafters. A continuous glass face
  // across the ridge hides the frame in the distant reflection pass.
  const n = Math.round((b - a) / 2.6), pitch = (b - a) / n;
  for (let j = 0; j < n; j++) {
    const x = a + pitch * j;
    const left = j ? x + 0.09 : a, right = j === n - 1 ? b : x + pitch - 0.09;
    gable(glass, left, right, 4.37, 17.52, t.officeGlass[j % 2 ? 3 : 0]);
    if (!j) continue;
    f.band(x - 0.09, x + 0.09, 14.22, 15.42, 4.24, t.silver, -4.24);
    gable(mass, x - 0.09, x + 0.09, 4.54, 17.61, t.lintel);
  }
  for (const sign of [-1, 1]) {
    const side = face(mass, f.point(sign > 0 ? a : b, sign * 4.15), f.point(sign > 0 ? b : a, sign * 4.15));
    lights(glass, side, 0, b - a, 14.22, 15.42, 2 * n, t.slate);
    for (const u of [0.25, 0.5, 0.75]) {
      const d = sign * (4.37 - 4.27 * u), y = 15.42 + 2.1 * u;
      f.band(a, b, y - 0.04, y + 0.04, d + 0.065, t.silver, d - 0.065);
    }
  }
  // Glazed gable ends. Cut each upright short of the sloping cap.
  for (const x of [a, b]) {
    f.band(x - 0.12, x + 0.12, 15.29, 15.48, 4.4, t.silver, -4.4);
    for (let j = -3; j <= 3; j++) {
      const y = 17.51 - Math.abs(j) * 0.51;
      f.band(x - 0.092, x + 0.092, 14.22, y, j + 0.058, t.slate, j - 0.058);
    }
  }
  f.band(a, b, 17.48, 17.69, 0.2, t.slate, -0.2);
}

export function monticelloArcade(mass, bricks, glass, decks, stone, { ring }) {
  const ends = arcadeEnds(ring);
  // Pull both storeys behind the glazing. The deep centre openings
  // still line up with the two surveyed landing fans.
  const lower = [], backing = [];
  for (const { a, b, door, half, mid } of ends) {
    const { point, length } = edgeFrame(a, b);
    const start = point(0.28, backingDepth), end = point(length - 0.28, backingDepth);
    lower.push(a, start, point(mid - half, backingDepth), door(half), door(-half),
      point(mid + half, backingDepth), end, b);
    backing.push(a, start, end, b);
  }
  const upper = ends.flatMap(({ a, b }) => [a, b]);
  mass.block(lower, { top: beam, tone: t.cornice, edges: false });
  mass.block(backing, { base: beam, top: roof, tone: t.precast, roof: t.roofs[1], edges: false, soffit: true });
  roofSheets(decks, upper, roof + 0.025, 0);
  for (const end of ends) elevation(mass, glass, stone, end);
  lantern(mass, glass, ends);

  // The east wall is shared. Return the brick and sash groups along
  // the exposed west wall to the matching cornice at Plume.
  const side = face(mass, upper[3], upper[0]);
  brickFace(bricks, upper[3], upper[0], roof, t.masonry[3]);
  for (let j = 0; j < 10; j++) {
    const x = (j + 0.5) * side.length / 10;
    for (const y of [0.84, 5.41, 10.24]) {
      lights(glass, side, x - 1.76, x + 1.76, y, y + 2.86, 3, t.slate, j);
      side.band(x - 1.9, x + 1.9, y - 0.18, y, 0.17, t.precast);
    }
  }
  side.band(0, side.length, 13.46, 14.1, 0.26, t.precast, -0.38);
  const party = face(mass, upper[1], upper[2]);
  party.band(0, party.length, roof, 14.1, 0, t.precast, -0.38);
}
