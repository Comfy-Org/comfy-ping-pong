import { FRONTAGE as t } from '../materials.js';
import { edgeFrame } from './Frontage.js';
import { around, brickFace, face } from './StreetFront.js';
import { roofSheets } from './parts.js';
import { deckRows } from '../props/Parking.js';
import { rampCuts } from './MacArthur.js';
import { deckSurface } from './MacArthurSouth.js';

export const fountainId = 407403023;

// Metres south on Bank and east on Plume from the corner pier.
export function fountainFrame({ ring }) {
  const bank = edgeFrame(ring[6], ring[5]);
  return bank.point;
}

// Broad precast spandrels with a dark setback beneath each coping.
// The rail stands behind the lip, visible against the open deck.
function spandrel(formwork, f, w, y) {
  const { band, panel, point } = f;
  band(0, w, y - 0.55, y + 0.83, 0.1, t.cornice, -0.34);
  brickFace(formwork, point(0, 0.1), point(w, 0.1), y + 0.83, t.paint[0], y - 0.55, { scale: 1.45 });
  band(0, w, y + 0.83, y + 0.92, 0.12, t.lintel, -0.36);
  band(0, w, y + 1.09, y + 1.15, -0.04, t.slate, -0.11);
  const n = Math.ceil(w / 3);
  for (let j = 0; j <= n; j++) {
    const x = (w - 0.12) * j / n;
    panel(x, x + 0.08, y + 0.92, y + 1.1, t.slate, -0.06);
  }
}

// The long aisles turn around the open ramp. Cut the previous floor
// back a further car length so the lower landing runs under the slab.
function parkingRoof(mass, formwork, at, ring, top, rise, core) {
  const ramp = face(mass, at(17, 24.3), at(63, 24.3));
  const cuts = rampCuts(mass, top, top - rise, [ramp]);
  mass.block(core, { top: top - 0.4, holes: cuts.core, tone: t.recess, edges: false });
  mass.block(ring, { base: top - 0.4, top, holes: cuts.slab, tone: t.slate, edges: false, soffit: true });
  deckSurface(formwork, ring, cuts.slab, ramp, top);

  const rows = face(mass, at(0, 0), at(0, 39.7));
  deckRows(mass, rows, top + 0.017, [[3.25, 8, 24], [36.43, 8, 24]]);
  const ends = face(mass, at(0, 39.7), at(84, 39.7));
  deckRows(mass, ends, top + 0.017, [[2.8, 11.45, 6], [80.96, 11.45, 6]]);
}

// Enclose the far stair with a deeper lift overrun. A narrow strip
// of glazing at the landings faces the end of the long east gallery.
function southStair(mass, formwork, decks, glass, box, top, first, rise) {
  const stair = box(76.8, 84.23, 33.37, 39.76);
  const high = top + 3.21;
  mass.block(stair, { base: top, top: high, tone: t.precast, edges: false });
  around(mass, stair, (f, i) => {
    const { length: w, point, band } = f;
    brickFace(formwork, point(0), point(w), high, t.paint[0], 0, { scale: 2 });
    if (i !== 2 && i !== 3) return;
    for (let k = 0; k <= 8; k++) {
      const y = first + k * rise;
      const a = i === 2 ? 1.32 : w - 2.68;
      band(0, w, y - 0.11, y + 0.04, 0.09, t.cornice);
      band(a, a + 1.36, y + 0.39, y + 2.65, 0.06, t.slate);
      glass.panel(point(a + 0.09), point(a + 1.27), y + 0.49, y + 2.55, t.windows[2], 0.085, t.sky);
    }
  });
  const cap = box(76.61, 84.41, 33.2, 39.94);
  mass.block(cap, { base: high, top: high + 0.25, tone: t.lintel, soffit: true, edges: false });
  roofSheets(decks, cap, high + 0.28, 0);
  const head = box(78.14, 82.93, 34.07, 37.79);
  mass.block(head, { base: high + 0.25, top: high + 1.4, tone: t.cornice, edges: false });
  roofSheets(decks, head, high + 1.43, 0);
  return stair;
}

export function fountainPark(mass, { ring, top }, { formwork, decks, glass }) {
  const at = fountainFrame({ ring });
  const box = (a, b, l, r) => [at(b, l), at(a, l), at(a, r), at(b, r)];
  const block = (shape, base, high, tone) => mass.block(shape, { base, top: high, tone, soffit: true, edges: false });
  const bank = face(mass, ring[5], ring[6]), plume = face(mass, ring[8], ring[9]);
  const east = face(mass, ring[11], at(76.8, 39.72));
  const south = face(mass, at(84.22, 33.37), ring[3]);
  const end = bank.length;
  const first = 4.45, rise = (top - first) / 8;
  // Return each floor all the way around the block, with deep
  // openings on each side and the existing Bank portals left clear.
  const core = [at(78, 5.6), at(30.6, 5.6), at(30.6, 6.9), at(5, 6.9), at(5, 34.2), at(78, 34.2)];
  parkingRoof(mass, formwork, at, ring, top, rise, core);
  around(mass, core, f => f.panel(0, f.length, 0, top - 0.4, t.tires, 0.025, t.recess));
  const outline = southStair(mass, formwork, decks, glass, box, top, first, rise);
  for (let k = 0; k <= 8; k++) {
    const y = first + k * rise;
    if (k < 8) mass.block(ring, { base: y - 0.4, top: y, tone: t.slate, soffit: true, edges: false });
    spandrel(formwork, bank, end - (k < 3 ? 17.2 : 6.1), y);
    for (const f of [plume, south, east]) spandrel(formwork, f, f.length, y);
  }

  // Splice the deep end piers into the long beams. On Plume the
  // centre bearing divides two spans above the solid ground wall.
  for (const [f, count] of [[plume, 2], [south, 2], [east, 12]]) {
    const { band, length: w, point } = f;
    for (let j = 0; j <= count; j++) {
      const x = 0.61 + (w - 1.22) * j / count;
      // The Plume walk angles in at the last pier. Keep its bearing
      // in line with the recessed wall and cantilever the beam above.
      const setback = f === plume && j === count;
      band(x - 0.49, x + 0.49, 0, top + 1.16, setback ? -0.59 : -0.37, t.precast, -1.71);
      band(x - 0.18, x + 0.18, first - 0.57, top + 1.19, 0.18, t.lintel, -0.42);
      if (j && j < count) continue;
      const base = setback ? first - 0.55 : 0;
      band(x - 0.56, x + 0.56, base, top + 1.28, 0.04, t.cornice, -1.14);
    }
    band(0, w, 0, first - 0.55, -0.56, t.silver, -0.88);
    brickFace(formwork, point(0, -0.56), point(w, -0.56), first - 0.55, t.lintel);
  }
  for (const a of [0.65, 6.1, 11.6, 17.2, 23.9, 30.6, 37.6, 44.5, 51.4, 58.3, 65.2, 72.1, 79, end - 0.56]) {
    block(box(a - 0.52, a + 0.52, 0.39, 1.4), 0, top + 1.16, t.precast);
    block(box(a - 0.15, a + 0.15, 0.09, 0.44), first + 0.94, top + 1.18, t.slate);
  }
  block(box(17.2, end, 1.6, 1.96), 0, first - 0.4, t.precast);
  brickFace(formwork, at(end, 1.6), at(17.2, 1.6), first - 0.4, t.lintel);

  // Blank precast shear wall above the paired blue portals. Step the
  // stair enclosure through the roof and set its cap back from Plume.
  const stair = box(0, 6.1, -0.1, 5.9);
  block(stair, first - 0.6, top + 3.15, t.lintel);
  block(box(6.1, 17.2, -0.1, 0.34), first - 0.6, first + 2 * rise + 0.92, t.lintel);
  const wall = (a, b, lo, hi) => brickFace(formwork, at(b, -0.1), at(a, -0.1), hi, t.paint[0], lo, { scale: 2 });
  wall(0, 6.1, first - 0.6, top + 3.15);
  wall(6.1, 17.2, first - 0.6, first + 2 * rise + 0.92);
  for (let k = 1; k <= 8; k++) {
    const y = first + k * rise;
    bank.panel(end - (k <= 2 ? 17.2 : 6.1), end, y, y + 0.048, t.cornice, 0.123);
  }
  block(box(-0.17, 6.27, -0.27, 6.07), top + 3.15, top + 3.42, t.cornice);
  roofSheets(decks, stair, top + 3.44, 0);
  const blue = t.studioPaint[0];
  block(box(0, 17.2, -0.18, 1.62), first - 1.29, first - 0.6, blue);
  for (const a of [0.65, 6.1, 11.6, 17.2]) {
    block(box(a - 0.54, a + 0.54, 0.02, 2.14), 0, first - 1.29, blue);
  }
  block(box(0, 17.2, 0, 6.9), 0, 0.034, t.roofs[1]);
  block(box(0, 17.2, 1.62, 6.9), first - 1.22, first - 0.56, t.recess);
  for (const a of [1.41, 5.36, 6.84, 10.86]) {
    block(box(a, a + 0.13, 0.12, 6.86), 0.035, 0.049, t.paint[0]);
  }
  const exit = face(mass, at(16.8, 1.44), at(12.1, 1.44));
  exit.band(0, exit.length, 0, 3.18, 0, t.recess, -1);
  for (let j = 0; j < 4; j++) {
    glass.panel(exit.point(j * 1.17 + 0.06), exit.point(j * 1.17 + 1.11), 0.16, 3, t.windows[2], 0.05, t.sky);
  }
  // The city massing supplies only the solid stair core. The original
  // OSM ring still controls the walk limit and camera collision.
  return { outline, covered: () => true };
}
