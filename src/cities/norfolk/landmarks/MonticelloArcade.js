import { FRONTAGE as t } from '../materials.js';
import { edgeFrame } from './Frontage.js';
import { brickFace, canopy, face, lights } from './StreetFront.js';
import { doors, roundel } from './NorthTrim.js';
import { roofSheets } from './parts.js';

// Monticello Arcade terminates the view down the avenue. The two
// seven-bay elevations are different widths and aren't quite parallel.
// Pull the backing wall inside the survey line to seat the Ionic order.
const recess = 3.1, beam = 8.87, roof = 13.68, backingDepth = -0.56;

export function arcadeEnds(ring) {
  const corner = i => edgeFrame(ring[i], ring[3 - i]).point(0.48);
  return [2, 0].map(i => {
    const a = corner(i), b = corner((i + 1) % 4);
    const { length, point } = edgeFrame(a, b);
    const mid = length / 2, half = length / 14 - 0.38;
    const mouth = d => point(mid - d);
    const door = d => point(mid - d, -recess);
    return { a, b, mid, half, mouth, door, recess };
  });
}

// The flutes taper into a broad neck below paired scrolls. Use the
// same column centres for the attic piers and the shop divisions.
function column(mass, f, x) {
  const section = (r, flute = 0) => Array.from({ length: 32 }, (_, i) => {
    const a = i * Math.PI / 16, radius = r - flute * (i % 2);
    return f.point(x + radius * Math.cos(a), 0.16 - radius * Math.sin(a));
  });
  f.band(x - 0.51, x + 0.51, 0, 0.39, 0.66, t.cornice);
  mass.loft(section(0.5), section(0.43), 0.39, 0.65, t.lintel, { cap: true });
  mass.loft(section(0.43, 0.033), section(0.35, 0.028), 0.65, 8.13, t.paint[0]);
  mass.loft(section(0.37), section(0.53), 8.13, 8.55, t.precast, { soffit: true });
  for (const c of [x - 0.38, x + 0.38]) {
    roundel(mass, f, c, 8.46, 0.238, 0.71, t.lintel, 8);
    roundel(mass, f, c, 8.46, 0.144, 0.74, t.cornice, 8);
  }
  f.band(x - 0.62, x + 0.62, 8.55, beam, 0.79, t.lintel);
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

// Paired one-over-one sashes set behind the terra-cotta mullion.
// The sill, reveals and meeting rails return to the recessed frame.
function sashPair(mass, glass, f, l, r, bottom, top, seed) {
  const { point, band } = f;
  const mid = (l + r) / 2, rail = (bottom + top) / 2;
  const back = face(mass, point(l, -0.47), point(r, -0.47));
  lights(glass, back, 0, r - l, bottom, top, 2, t.bronze, seed);
  band(l, r, rail - 0.057, rail + 0.057, -0.29, t.bronze, -0.47);
  band(mid - 0.13, mid + 0.13, bottom, top, -0.035, t.precast, -0.49);
  band(mid - 0.075, mid + 0.075, bottom, top, 0.035, t.lintel, -0.04);
  band(l, r, bottom - 0.18, bottom, 0.19, t.lintel, backingDepth);
  band(l, r, top - 0.11, top, 0.04, t.cornice, backingDepth);
}

// Fit the display glazing between the columns. Set the end doors
// further back and carry the pale spandrels behind the awning heads.
function shop(mass, glass, stone, f, l, r, j) {
  const { point, band } = f;
  const entry = j === 0 || j === 6;
  const back = face(mass, point(l, entry ? -0.54 : -0.32), point(r, entry ? -0.54 : -0.32));
  const w = r - l;
  lights(glass, back, 0, w, entry ? 0.04 : 0.38, 3.02, 4, t.bronze, j);
  if (entry) doors(back, w / 2, w / 4, t.bronze, 2.7);
  else band(l, r, 0, 0.38, 0.09, t.cornice, backingDepth);
  back.band(0, w, 3.02, 3.17, 0.18, t.bronze);
  lights(glass, back, 0, w, 3.17, 4.31, 8, t.bronze, j);
  if (!entry) {
    canopy(mass, back, 0.04, w - 0.04, 3.16, 4.26, 1.97, t.patina);
    back.band(0, w, 4.22, 4.31, 0.17, t.bronze);
  }
  band(l, r, 4.31, 5.08, -0.07, t.precast, backingDepth);
  brickFace(stone, point(l, -0.07), point(r, -0.07), 5.08, t.paint[0], 4.31, { offset: l });
  band(l, r, 4.31, 4.46, 0.19, t.lintel, -0.09);
  for (const x of [l, r - 0.22]) band(x, x + 0.22, 4.46, 5.08, 0.12, t.lintel, -0.09);
}

function elevation(mass, glass, stone, end) {
  const { a, b, mid, half, door } = end;
  const f = face(mass, a, b);
  const { band, length: w, point, rect } = f;
  const pitch = w / 7;
  const inner = face(mass, door(half), door(-half));
  lights(glass, inner, 0, 2 * half, 0.02, beam, 4, t.bronze);
  doors(inner, half, half / 2, t.bronze, 2.85);
  for (const y of [3.73, 5.06, 7.76]) inner.band(0, 2 * half, y, y + 0.12, 0.16, t.bronze);

  // Move the end shafts inboard. Spread the central pair just enough
  // to clear the full width of the stone approach between their feet.
  const axes = [0.69, pitch, 2 * pitch, mid - half - 0.52,
    mid + half + 0.52, 5 * pitch, 6 * pitch, w - 0.69];
  for (const [i, x] of axes.entries()) {
    const l = i === 0 ? 0 : x - 0.52, r = i === 7 ? w : x + 0.52;
    const portal = i === 3 || i === 4;
    const depth = portal ? -recess : backingDepth;
    band(l, r, 0, beam, -0.12, t.precast, depth);
    brickFace(stone, point(l, -0.12), point(r, -0.12), beam, t.lintel, 0, { offset: l });
    column(mass, f, x);
    band(l, r, 10.12, 13.88, 0.38, t.lintel, backingDepth);
    f.panel(x - 0.2, x + 0.2, 10.45, 13.19, t.rotundaGreen, 0.405);
    // Project the order through the main cornice to the coping.
    const size = portal ? 0.91 : 0.64;
    band(x - size, x + size, beam, 9.71, 0.9, t.lintel);
    band(x - size, x + size, 13.66, 14.32, 0.79, t.precast, -0.52);
    if (!i) continue;
    const start = axes[i - 1] + 0.52;
    sashPair(mass, glass, f, start, l, 10.34, 13.25, i + 1);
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
  band(0, w, 13.25, 13.6, 0.53, t.cornice, backingDepth);
  band(0, w, 13.6, 13.84, 0.72, t.lintel, backingDepth);
  band(0, w, 13.84, 14.1, 0.38, t.precast, -0.4);
}

// A continuous ridge between the two end bays, above the flat side
// ranges. The clerestory and roof ribs share the same transverse grid.
function lantern(mass, ends) {
  const f = face(mass, ...ends.map(e => e.mouth(0)));
  const a = 3.4, b = f.length - a;
  f.band(a, b, roof, 15.42, 4.15, t.windows[2], -4.15);
  f.band(a, b, roof, 14.22, 4.28, t.slate, -4.28);
  const gable = (l, r, width, y, tone) => mass.loft(f.rect(l, r, width, -width),
    f.rect(l, r, 0.1, -0.1), 15.42, y, tone, { cap: true, soffit: true });
  gable(a, b, 4.37, 17.52, t.officeGlass[2]);
  const n = Math.round((b - a) / 2.6);
  for (let j = 1; j < n; j++) {
    const x = a + (b - a) * j / n;
    f.band(x - 0.08, x + 0.08, 14.22, 15.42, 4.22, t.silver, -4.22);
    gable(x - 0.09, x + 0.09, 4.54, 17.61, t.silver);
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
  lantern(mass, ends);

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
