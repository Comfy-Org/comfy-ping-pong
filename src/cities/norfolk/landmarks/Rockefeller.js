import { FRONTAGE } from '../materials.js';
import { around, brickFace, face, lights, sash } from './StreetFront.js';
import { bar, doors, fanlight } from './NorthTrim.js';
import { roofSheets } from './parts.js';

const { lintel, cornice, precast, slate, bronze, recess, roofs, masonry, stationBrick } = FRONTAGE;
const belt = 9.45, eaves = 19.86, parapet = 21.32;

// The Brooke entrance sits under three round heads. Cut the arch,
// its deep brick rim and the recessed glass on the same chords.
function arch(mass, f, x, y, radius, depth) {
  const outer = radius + 0.24;
  const half = (r, h) => Math.sqrt(Math.max(0.00001, r * r - h * h));
  const pane = h => f.rect(x - half(radius, h), x + half(radius, h), depth - 0.12, 0);
  const rim = (h, side) => {
    const a = x + side * half(radius, h), b = x + side * half(outer, h);
    return f.rect(Math.min(a, b), Math.max(a, b), depth, 0);
  };
  for (let i = 0; i < 12; i++) {
    const a = radius * Math.sin(i * Math.PI / 24), b = radius * Math.sin((i + 1) * Math.PI / 24);
    mass.loft(pane(a), pane(b), y + a, y + b, recess);
    for (const side of [-1, 1]) mass.loft(rim(a, side), rim(b, side), y + a, y + b, masonry[0]);
  }
  const cap = h => f.rect(x - half(outer, h), x + half(outer, h), depth, 0);
  mass.loft(cap(radius), cap(outer), y + radius, y + outer, masonry[0], { cap: true });
  fanlight(mass, f, x, y, radius, lintel, depth + 0.024);
  mass.loft(f.rect(x - 0.14, x + 0.14, depth + 0.08, 0),
    f.rect(x - 0.22, x + 0.22, depth + 0.17, 0), y + radius - 0.06, y + radius + 0.34, lintel, { cap: true });
}

function terrace(mass, glass, f) {
  const { band, length: w } = f;
  const mid = w / 2, pitch = 3.84;
  band(0, w, 6.22, 6.54, 0.23, precast);
  for (const j of [-1, 0, 1]) {
    const x = mid + j * pitch;
    arch(mass, f, x, 6.54, 1.52, 0.32);
    for (const s of [-1, 1]) {
      const t = x + s * 1.62;
      band(t - 0.1, t + 0.1, 1.62, 6.54, 0.26, lintel);
    }
    for (let k = -1; k <= 1; k++) {
      const t = x + k;
      sash(glass, f, t, 0.88, 3.71, 6.12, j + k + 4);
      if (j) sash(glass, f, t, 0.88, 1.74, 3.35, j + k + 3);
    }
    band(x - 1.58, x + 1.58, 3.46, 3.62, 0.25, lintel);
    band(x - 1.78, x + 1.78, 6.32, 6.54, 0.38, lintel);
  }
  lights(glass, f, mid - 1.52, mid + 1.52, 0, 3.3, 4, bronze);
  doors(f, mid, 0.83, bronze, 2.54);
  band(mid - 3.14, mid + 3.14, 3.13, 3.27, 3.15, cornice);
  band(mid - 3.24, mid + 3.24, 3.27, 3.53, 3.26, lintel);
  // Low open stone rail, with heavier piers separating the panels.
  for (let i = 0; i <= 4; i++) {
    const x = i * w / 4;
    band(x - 0.26, x + 0.26, belt, belt + 1, 0.13, precast, -0.39);
    if (i === 4) break;
    for (let k = 1; k < 12; k++) {
      const a = x + k * w / 48;
      band(a - 0.067, a + 0.067, belt, belt + 0.85, 0.03, lintel, -0.18);
    }
  }
  band(0, w, belt + 0.81, belt + 0.97, 0.18, lintel, -0.36);
}

// Tall paired lights above a limestone basement, with the spandrel
// between the two lower floors set behind the projecting stone head.
function lowerBay(glass, f, x, seed) {
  const { band, panel } = f;
  panel(x - 0.72, x + 0.72, 0.36, 1.08, slate, 0.16);
  for (let j = -2; j <= 2; j++) {
    const t = x + j * 0.29;
    panel(t - 0.024, t + 0.024, 0.36, 1.08, cornice, 0.175);
  }
  for (const s of [-1, 1]) {
    const a = x + s * 0.53;
    sash(glass, f, a, 0.94, 1.88, 4.18, seed);
    sash(glass, f, a, 0.94, 4.94, 7.59, seed + 1);
    band(x + s - 0.12, x + s + 0.12, 7.37, 8.01, 0.18, lintel);
  }
  band(x - 1.06, x + 1.06, 4.29, 4.84, 0.12, precast);
  band(x - 1.1, x + 1.1, 7.69, 7.94, 0.13, masonry[0]);
  band(x - 0.17, x + 0.17, 7.55, 8.12, 0.23, lintel);
}

// Repeat the pale vertical surrounds on both end walls and on Boush.
function surround(mass, glass, f, x) {
  const { band } = f;
  for (const s of [-1, 1]) {
    const a = x + s * 1.01;
    band(a - 0.17, a + 0.17, belt, 16.78, 0.33, lintel);
  }
  for (const y of [9.95, 13.55]) {
    sash(glass, f, x, 1.57, y, y + 2.58, 2);
    band(x - 0.88, x + 0.88, y - 0.36, y, 0.32, precast);
    for (const h of [0, 0.61]) band(x - 0.9, x + 0.9, y + h, y + h + 0.07, 0.39, slate, 0.31);
    for (let j = -5; j <= 5; j++) {
      const a = x + j * 0.15;
      f.panel(a - 0.025, a + 0.025, y, y + 0.62, slate, 0.36);
    }
  }
  band(x - 1.29, x + 1.29, 16.51, 16.81, 0.53, lintel);
  for (const [r, d, tone] of [[1.24, 0.44, lintel], [0.98, 0.47, precast]]) {
    mass.loft(f.rect(x - r, x + r, d, 0), f.rect(x - 0.02, x + 0.02, d, 0),
      16.81, 16.81 + r * 0.45, tone, { cap: true });
  }
}

function corniceRun({ band, length: w }, street) {
  band(0, w, 16.64, 17.03, 0.18, precast);
  band(0, w, 17.03, 17.14, 0.27, lintel);
  band(-0.18, w + 0.18, eaves - 0.52, eaves, 0.24, lintel);
  band(-0.36, w + 0.36, eaves, eaves + 0.44, 0.39, cornice);
  if (street) {
    const n = Math.ceil(w / 0.82);
    for (let i = 0; i < n; i++) {
      const a = (i + 0.5) * w / n;
      band(a - 0.12, a + 0.12, eaves + 0.04, eaves + 0.44, 0.62, lintel, 0.34);
    }
  }
  band(-0.8, w + 0.8, eaves + 0.44, eaves + 0.64, 0.8, lintel);
  band(0, w, parapet - 0.16, parapet, 0.18, lintel, -0.39);
}

// The exposed stair starts above the double-height base. Keep the
// pavement beneath the first cantilever completely open.
function fireEscape(mass, f) {
  const x = 2.17, rise = (parapet - 5.05) / 4;
  const halfRun = 1.45, landing = x + halfRun;
  // Finish on a roof landing, with handrails turning back to the coping.
  f.band(landing - 0.54, landing + 0.54, parapet - 0.09, parapet + 0.05, 1.78, slate, -0.46);
  for (const t of [landing - 0.54, landing + 0.46]) {
    f.band(t, t + 0.08, parapet, parapet + 0.96, 1.77, slate, 1.69);
    f.band(t, t + 0.08, parapet + 0.88, parapet + 0.96, 1.77, slate, -0.46);
    f.band(t, t + 0.08, parapet, parapet + 0.96, -0.38, slate, -0.46);
  }
  for (let j = 0; j < 4; j++) {
    const y = 5.05 + j * rise, run = j % 2 ? halfRun : -halfRun;
    f.band(x - 1.76, x + 1.76, y - 0.14, y, 1.78, slate);
    f.band(x - 1.76, x + 1.76, y + 0.88, y + 0.96, 1.78, slate, 1.69);
    for (let k = -7; k <= 7; k++) {
      const a = x + k * 0.245;
      f.panel(a - 0.025, a + 0.025, y, y + 0.91, slate, 1.75);
    }
    for (const d of [0.95, 1.72]) {
      bar(mass, f, x - run, y, x + run, y + rise, 0.1, d, slate);
      bar(mass, f, x - run, y + 0.9, x + run, y + rise + 0.9, 0.07, d, slate);
    }
    for (let k = 1; k < 16; k++) {
      const t = x + run * (k / 8 - 1), level = y + k * rise / 16;
      f.band(t - 0.11, t + 0.11, level - 0.07, level, 1.68, slate, 0.87);
      if (k % 4 === 0) f.band(t - 0.03, t + 0.03, level, level + 0.91, 1.71, slate, 1.64);
    }
  }
}

// The shorter neighbour shares the east party wall. Its Brooke
// elevation has wide factory lights separated by deep brick piers.
export function brookeBays(glass, f, top) {
  const { band, length: w, panel } = f;
  band(0, w, top - 0.76, top + 0.38, 0.15, masonry[2], -0.4);
  band(0, w, top + 0.38, top + 0.5, 0.24, cornice, -0.44);
  for (let i = 0; i <= 4; i++) {
    const x = 0.32 + i * (w - 0.64) / 4;
    band(x - 0.29, x + 0.29, 0, top - 0.54, 0.24, masonry[2]);
    if (i === 4) break;
    const a = x + 0.4, b = x + (w - 0.64) / 4 - 0.4;
    for (let j = 0; j < 3; j++) {
      const y = 0.98 + 3.46 * j;
      lights(glass, f, a, b, y, y + 2.16, 5, precast, j + i);
      for (const h of [0.72, 1.44]) panel(a, b, y + h, y + h + 0.056, precast, 0.09);
      band(a - 0.06, b + 0.06, y - 0.13, y, 0.15, slate);
    }
  }
}

export function rockefeller(mass, bricks, glass, decks, ring) {
  // The short returns on the Brooke side describe the ends of the
  // wings. Follow them back into the block to open the terrace above
  // the arches, keeping the whole ground floor on the mapped outline.
  const court = face(mass, ring[9], ring[10]);
  const east = court.point(0, -14.2), west = court.point(court.length, -14.2);
  const upper = [...ring.slice(0, 10), east, west, ...ring.slice(10)];
  mass.block(ring, { top: belt, tone: stationBrick, roof: precast });
  const deck = eaves + 0.71;
  mass.block(upper, { base: belt, top: deck, tone: stationBrick, roof: roofs[1] });
  roofSheets(decks, upper, deck + 0.025, 14, 0.82);
  roofSheets(decks, [ring[9], east, west, ring[10]], belt + 0.027, 1, 1.2, 0, lintel);

  around(mass, ring, (f, i) => {
    const { point, length: w, band } = f;
    if (i >= 4 && i < 8) return; // shared wall with the neighbouring block
    brickFace(bricks, point(0), point(w), belt, stationBrick, 1.62);
    const base = (a, b) => {
      band(a, b, 0, 1.46, 0.13, precast);
      band(a, b, 1.46, 1.62, 0.22, lintel);
    };
    if (i === 9) {
      base(0, w / 2 - 1.56);
      base(w / 2 + 1.56, w);
      terrace(mass, glass, f);
    } else {
      base(0, w);
      const count = i === 12 ? 8 : Math.floor(w / 3.02);
      for (let j = 0; j < count; j++) lowerBay(glass, f, w * (j + 0.5) / count, i + j);
    }
    band(0, w, 8.56, 8.74, 0.27, cornice);
    band(-0.18, w + 0.18, 8.74, 9.23, 0.21, lintel);
    band(-0.34, w + 0.34, 9.23, belt, 0.34, precast);
  });

  around(mass, upper, (f, i) => {
    const { point, length: w, band } = f;
    band(-0.14, w + 0.14, deck, parapet, 0, stationBrick, -0.31);
    if (w < 1.5) {
      band(0, w, parapet - 0.16, parapet, 0.18, lintel, -0.39);
      return;
    }
    const end = i === 8 || i === 13, avenue = i === 14;
    brickFace(bricks, point(0), point(w), parapet, stationBrick, belt);
    corniceRun(f, i >= 8);
    // Keep the centre of the low pavilion free of buried windows.
    const count = end ? 3 : avenue ? 9 : Math.floor(w / 3.06);
    for (let j = 0; j < count; j++) {
      const x = (j + 0.5) * w / count;
      const feature = end ? j === 1 : avenue && j === 6;
      if (feature) surround(mass, glass, f, x);
      const paired = !end && (!avenue || (j !== 5 && j !== 7));
      for (const d of paired ? [-0.64, 0.64] : [0]) {
        for (const [k, y] of [10.06, 13.68, 17.56].entries()) {
          if ((feature && k < 2) || (i === 10 && k === 0)) continue;
          const width = paired ? 0.89 : 1.12, a = x + d;
          sash(glass, f, a, width, y, y + (k === 2 ? 1.42 : 2.17), j + k + i);
          band(a - width / 2 - 0.1, a + width / 2 + 0.1, y - 0.14, y, 0.19, lintel);
        }
      }
    }
    if (avenue) fireEscape(mass, f);
  });

  // A low glazed pavilion closes the back of the terrace, well
  // below the cornices on the two flanking wings.
  const rear = face(mass, east, west);
  const w = rear.length;
  rear.band(0, w, belt, 12.78, 4.36, precast);
  const front = face(mass, rear.point(0, 4.36), rear.point(w, 4.36));
  lights(glass, front, 0.44, w - 0.44, belt + 0.05, 12.24, 12, lintel);
  rear.band(0, w, 12.78, 13.04, 4.58, lintel);
}
