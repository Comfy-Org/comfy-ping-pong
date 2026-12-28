// MacArthur Memorial visitor centre. Set the two low wings out from
// Plume, with the projecting metal roof running back from Bank.
// Heights and recesses estimated from the Benson exterior photographs.
import { FRONTAGE as t } from '../materials.js';
import { face, around, lights, brickFace } from './StreetFront.js';
import { roofSheets } from './parts.js';
import { doors, bar } from './NorthTrim.js';

export const visitorId = 407402939;
const sill = 1.05, beam = 5.1;

// The gallery displays are unlettered dark glass set into deep pale
// surrounds. Return the sill and upper fascia around each change of line.
function gallery(f, glass, count) {
  const { length, band, panel } = f;
  const pitch = (length - 0.38) / count;
  panel(0, length, 0, sill, t.recess, 0.042, t.cornice);
  for (let j = 0; j < count; j++) {
    const l = 0.19 + pitch * j, r = l + pitch;
    lights(glass, f, l + 0.12, r - 0.12, sill, beam - 0.27, 1, t.silver, j);
    band(l, r - 0.012, sill - 0.14, sill, 0.19, t.lintel);
    band(l, r - 0.012, beam - 0.27, beam, 0.18, t.precast);
    for (const x of [l, r - 0.115]) band(x, x + 0.1, sill, beam - 0.27, 0.164, t.lintel);
  }
}

// Cut the whole flight into the entrance bay. The feet of the rails
// share the tread centres, leaving the public walk outside the survey.
function entrance(mass, glass, at, front) {
  const { band, length: w } = front;
  const run = 0.36, rise = sill / 7;
  for (let j = 0; j < 7; j++) {
    const y = (j + 1) * rise, d = j * run;
    band(0, w, 0, y - 0.042, -d, t.cornice, -d - run);
    band(0, w, y - 0.042, y, 0.014 - d, t.lintel, -d - run);
  }
  band(0, w, 0, sill, -7 * run, t.precast, -4.2);
  const door = face(mass, front.point(0, -4.2), front.point(w, -4.2));
  lights(glass, door, 0, w, sill, beam, 6, t.silver);
  const lift = fn => (a, b, y, h, ...rest) => fn(a, b, y + sill, h + sill, ...rest);
  doors({ band: lift(door.band), panel: lift(door.panel) }, w / 2, w / 6, t.lintel, 2.59);
  door.band(0, w, sill + 2.59, sill + 2.68, 0.135, t.lintel);
  // Round supports set just ahead of the recessed screen.
  for (const side of [-1, 1]) {
    const x = w / 2 + side * 1.65;
    const shaft = Array.from({ length: 12 }, (_, j) => {
      const a = j * Math.PI / 6;
      return front.point(x + 0.16 * Math.cos(a), -3.5 + 0.16 * Math.sin(a));
    });
    mass.block(shaft.reverse(), { base: sill, top: beam, tone: t.lintel, edges: false });
  }
  for (const offset of [0.18, w / 3, 2 * w / 3, w - 0.18]) {
    const frame = face(mass, front.point(offset, 0), front.point(offset, -4.2));
    const rail = (a, b, c, d) => bar(mass, frame, a, b, c, d, 0.055, 0.028, t.silver);
    for (const j of [0, 3, 6]) {
      const x = (j + 0.5) * run, y = (j + 1) * rise;
      rail(x, y, x, y + 0.91);
    }
    rail(run / 2, rise + 0.91, 6.5 * run, sill + 0.91);
    rail(6.5 * run, sill + 0.91, 2.94, sill + 0.91);
  }
  // Flat sunshade under the upper glass, projecting over the stair.
  const canopy = face(mass, at(-2.55, 10), at(-2.55, 33));
  canopy.band(0, 23, beam, beam + 0.16, 0.81, t.silver, -7.4);
  canopy.band(0, 23, beam + 0.16, beam + 0.26, 0.88, t.lintel, -7.4);
}

function lantern(mass, glass, at) {
  const box = (x, end, half) => [at(x, 22 + half), at(end, 22 + half),
    at(end, 22 - half), at(x, 22 - half)];
  const walls = box(-0.35, 25.65, 4.32);
  mass.block(walls, { base: beam + 0.26, top: 9.64, tone: t.recess, edges: false, soffit: true });
  around(mass, walls, (f, i) => {
    const w = f.length, bays = i % 2 ? 4 : 12;
    const base = i === 3 ? beam + 0.26 : 6.28;
    lights(glass, f, 0, w, base, 9.64, bays * 2, t.silver, i);
    for (let j = 0; j <= bays; j++) {
      const x = j * w / bays;
      f.band(x - 0.07, x + 0.07, base, 9.64, 0.18, t.lintel);
    }
    f.band(0, w, 8.91, 9, 0.123, t.silver);
    if (i === 3) {
      f.band(1.85, w - 1.85, 9.08, 9.26, 0.66, t.lintel);
      for (const x of [2.15, w - 2.15]) f.band(x - 0.14, x + 0.14, base, 9.08, 0.52, t.lintel);
    }
  });
  // Four raking soffits flare out into a thin green metal fascia.
  const rim = box(-5.1, 28.38, 6.41);
  mass.loft(box(-0.62, 25.98, 4.56), rim, 9.64, 10.7, t.rotundaGreen, { soffit: true });
  mass.block(rim, { base: 10.7, top: 10.94, tone: t.patina, roof: t.rotundaGreen, edges: false });
  around(mass, rim, f => f.band(0, f.length, 10.85, 10.91, 0.061, t.silver, -0.04));
  for (let i = 0; i < 17; i++) {
    const d = 15.74 + i * 12.52 / 16;
    const seam = [at(-5.1, d + 0.022), at(28.38, d + 0.022), at(28.38, d - 0.022), at(-5.1, d - 0.022)];
    mass.block(seam, { base: 10.94, top: 10.998, tone: t.patina, edges: false });
  }
}

export function visitorCentre(mass, { ring }, { glass, formwork, decks }) {
  const at = face(mass, ring[8], ring[7]).point;
  const recess = [at(0.55, 18.45), at(4.75, 18.45), at(4.75, 25.24), at(0.55, 25.24)];
  const base = [...ring.slice(0, 14), ...recess, ...ring.slice(16)];
  mass.block(base, { top: beam, tone: t.precast, edges: false });
  around(mass, base, (f, i) => {
    const w = f.length;
    brickFace(formwork, f.point(0), f.point(w), beam, t.exchangeStone, 0, { scale: 1.25 });
    if (i === 12 || i === 13) gallery(f, glass, i === 12 ? 4 : 5);
    if (i === 7 || i === 25 || i === 2) {
      const n = i === 7 ? 8 : i === 25 ? 6 : 3;
      lights(glass, f, 0.92, w - 0.92, sill, 4.42, n * 2, t.silver, i);
      for (let j = 0; j <= n; j++) {
        const x = 0.92 + j * (w - 1.84) / n;
        f.band(x - 0.18, x + 0.18, 0, 4.64, 0.16, t.lintel);
      }
      f.band(0.62, w - 0.62, 4.42, 4.65, 0.44, t.silver);
    }
  });
  // Separate roof plates follow the jogs of the original footprint.
  const wing = (outline, top) => {
    mass.block(outline, { base: beam, top, tone: t.lintel, edges: false, soffit: true });
    roofSheets(decks, outline, top + 0.018, 0);
    around(mass, outline, (f) => {
      const w = f.length;
      f.band(0, w, top, top + 0.26, 0.038, t.lintel, -0.24);
      f.band(0, w, top + 0.26, top + 0.33, 0.08, t.silver, -0.27);
      const panels = Math.round(w / 2.12);
      for (let j = 1; j < panels; j++) {
        const x = j * w / panels;
        f.panel(x - 0.016, x + 0.016, beam, top, t.cornice, 0.014);
      }
    });
  };
  wing([...ring.slice(6, 14), at(0.55, 18.45), at(0.55, 22), at(27.73, 22)], 7.48);
  wing([at(27.73, 22), at(0.55, 22), recess[3], ...ring.slice(16), ...ring.slice(0, 6)], 6.22);
  entrance(mass, glass, at, face(mass, recess[0], recess[3]));
  lantern(mass, glass, at);
}
