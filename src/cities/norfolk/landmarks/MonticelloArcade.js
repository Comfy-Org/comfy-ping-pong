import { FRONTAGE as t } from '../materials.js';
import { edgeFrame } from './Frontage.js';
import { brickFace, canopy, face, lights } from './StreetFront.js';
import { doors, roundel } from './NorthTrim.js';
import { roofSheets } from './parts.js';

// Monticello Arcade terminates the view down the avenue. The two
// seven-bay elevations are different widths and aren't quite parallel.
// Pull the backing wall inside the survey line to seat the Ionic order.
const recess = 3.1, beam = 8.87, roof = 13.68;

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

function elevation(mass, glass, stone, end) {
  const { a, b, mid, half, door } = end;
  const f = face(mass, a, b);
  const { band, length: w } = f;
  const pitch = w / 7;
  const inner = face(mass, door(half), door(-half));
  lights(glass, inner, 0, 2 * half, 0.02, beam, 4, t.bronze);
  doors(inner, half, half / 2, t.bronze, 2.85);
  for (const y of [3.73, 5.06, 7.76]) inner.band(0, 2 * half, y, y + 0.12, 0.16, t.bronze);
  for (const [l, r] of [[0, mid - half], [mid + half, w]]) {
    brickFace(stone, f.point(l), f.point(r), beam, t.precast);
    band(l, r, 0, 0.35, 0.19, t.cornice);
  }
  brickFace(stone, a, b, roof, t.lintel, beam);
  for (let j = 0; j < 7; j++) {
    const l = pitch * j + 0.45, r = pitch * (j + 1) - 0.45;
    lights(glass, f, l, r, 10.24, 13.26, 3, t.bronze, j + 2);
    f.panel(l, r, 12.64, 12.73, t.bronze, 0.104);
    if (j === 3) continue;
    lights(glass, f, l, r, 0.34, 4.31, 4, t.bronze, j);
    lights(glass, f, l, r, 5.26, 8.85, 3, t.bronze, j + 1);
    for (const y of [3.06, 7.76]) f.panel(l, r, y, y + 0.105, t.bronze, 0.11);
    band(l, r, 4.31, 5.26, 0.23, t.lintel);
    f.panel(l + 0.16, r - 0.16, 4.48, 5.09, t.precast, 0.25, t.paint[0]);
    if (j !== 0 && j !== 6) canopy(mass, f, l + 0.06, r - 0.06, 3.16, 4.26, 1.65, t.patina);
  }
  for (let j = 0; j <= 7; j++) {
    const x = j * pitch;
    if (j && j < 7) column(mass, f, x);
    else band(j ? w - 0.44 : 0, j ? w : 0.44, 0, beam, 0.52, t.precast);
    const c = Math.max(0.4, Math.min(w - 0.4, x));
    band(c - 0.4, c + 0.4, 10.12, 13.88, 0.48, t.lintel);
    f.panel(c - 0.2, c + 0.2, 10.45, 13.19, t.rotundaGreen, 0.505);
    band(c - 0.52, c + 0.52, 13.66, 14.32, 0.79, t.precast);
  }
  band(0, w, beam, 9.71, 0.81, t.precast);
  f.panel(0, w, 9.15, 9.54, t.rotundaGreen, 0.83);
  band(0, w, 9.71, 9.92, 0.9, t.cornice);
  band(0, w, 9.92, 10.16, 1.08, t.lintel);
  pediment(mass, f, mid, pitch * 0.68);
  band(0, w, 13.25, 13.6, 0.53, t.cornice);
  band(0, w, 13.6, 13.84, 0.72, t.lintel);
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
  const lower = ends.flatMap(({ a, b, mouth, door, half }) =>
    [a, mouth(half), door(half), door(-half), mouth(-half), b]);
  const upper = ends.flatMap(({ a, b }) => [a, b]);
  mass.block(lower, { top: beam, tone: t.cornice, edges: false });
  mass.block(upper, { base: beam, top: roof, tone: t.precast, roof: t.roofs[1], edges: false, soffit: true });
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
