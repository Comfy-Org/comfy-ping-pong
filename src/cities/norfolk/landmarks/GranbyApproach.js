import { federalBuilding, shulman } from './GranbyCivic.js';
import { granbySchool } from './GranbySchool.js';
import { granbyBrooke } from './GranbyBrooke.js';
import { granbyMain } from './GranbyMain.js';
import { northShowrooms, wilsonCorner } from './GranbyNorth.js';
import { showroom, telegraph } from './GranbyEast.js';
import { artsBlock } from './GranbyArts.js';
import { FRONTAGE } from '../materials.js';
import { around, brickFace, face, lights, windowBay } from './StreetFront.js';
import { roofSheets } from './parts.js';

const { masonry, lintel, precast, cornice, slate, silver, recess, roofs } = FRONTAGE;

export function addGranbyApproach(granby, b, glass, decks) {
  if (b.id === 408721990 || b.id === 408721994) {
    granbySchool(granby, b, glass, decks);
    return true;
  }
  if (b.id === 407402951) {
    federalBuilding(granby, b, glass, decks);
    return true;
  }
  if (b.id === 408721992) {
    shulman(granby, b.ring, glass, decks);
    return true;
  }
  if (granbyBrooke(granby, b, glass, decks)) return true;
  if (granbyMain(granby, b, glass, decks)) return true;
  if (b.id === 407402935) {
    wilsonCorner(granby, b.ring, glass, decks);
    return true;
  }
  if (b.id === 407402862) {
    northShowrooms(granby, b.ring);
    return true;
  }
  if (b.id === 407403198) {
    artsBlock(granby, b.ring, glass, decks);
    return true;
  }
  if (b.id === 407402524) {
    telegraph(granby, b);
    return true;
  }
  if (b.id === 407402586) {
    showroom(granby, b, glass, decks);
    return true;
  }
  if (b.id !== 407402879) return false;
  olneyRow(granby, b.ring, glass, decks);
  return true;
}

// Norfolk Auto Row survey. The former filling station at Olney, the
// twin motor showrooms and the low Wilson end share one mapped outline.
// Split on the rear party-wall jog and keep the skew of the two streets.
function olneyRow({ mass, brick }, p, glass, decks) {
  const split = face(mass, p[1], p[2]).point(14.7);
  const corner = [split, p[2], p[3], p[4], p[5]];
  const motors = [p[1], split, p[5], p[6], p[7]];
  const end = [p[9], p[0], p[1], p[7], p[8]];
  const wings = [
    { ring: corner, top: 13.54, tone: masonry[0], fronts: [2, 5], neighbours: { 4: 9.26 } },
    { ring: motors, top: 9.26, tone: masonry[3], fronts: [2], neighbours: { 1: 13.54, 4: 5.18 } },
    { ring: end, top: 5.18, tone: masonry[2], fronts: [1], neighbours: { 2: 9.26 } },
  ];
  for (const wing of wings) {
    const { ring, top, tone, fronts, neighbours } = wing;
    const base = [];
    around(mass, ring, (wall, i) => {
      const { length: w, band, point } = wall;
      base.push(ring[i]);
      // Only the part above the adjacent roof is exposed.
      if (neighbours[i]) {
        const lower = neighbours[i];
        if (top <= lower) return;
        brickFace(brick, point(0), point(w), top, tone, lower, { rise: lower });
      } else if (fronts[i]) {
        showroomBase(mass, brick, glass, wall, base, fronts[i], tone, i === 1);
        brickFace(brick, point(0), point(w), top, tone, 4.14, { rise: 4.14 });
        if (ring === corner) upperSashes(brick, glass, wall, fronts[i], tone);
        if (ring === motors) {
          for (const x of [w / 4, w * 0.75]) {
            lights(glass, wall, x - 2.88, x + 2.88, 4.53, 7.79, 6, slate, 1);
            band(x - 2.94, x + 2.94, 6.8, 6.89, 0.13, slate);
            band(x - 3, x + 3, 4.36, 4.53, 0.19, cornice);
          }
          for (const x of [0.38, w / 2, w - 0.38]) {
            band(x - 0.28, x + 0.28, 4.14, top + 0.26, 0.15, precast, -0.31);
            band(x - 0.36, x + 0.36, top + 0.26, top + 0.4, 0.23, lintel, -0.4);
          }
          band(0, w, 8.12, 8.37, 0.24, precast);
        }
      } else {
        brickFace(brick, point(0), point(w), top, tone);
        if (w > 8) {
          const n = Math.floor(w / 4);
          for (let j = 0; j < n; j++) {
            const x = (j + 0.5) * w / n;
            for (let y = 1.22; y + 2.37 < top; y += 4.17) windowBay(wall, x, 1.8, y, 2.37, j);
          }
        }
      }
      band(0, w, top - 0.14, top + 0.38, 0.032, tone, -0.32);
      band(-0.05, w + 0.05, top + 0.38, top + 0.51, 0.13, precast, -0.41);
    });
    mass.block(base, { top: 4.14, tone: recess, edges: false });
    mass.block(ring, { base: 4.14, top, tone, roof: roofs[1], soffit: true, edges: false });
    roofSheets(decks, ring, top + 0.03, 0);
  }

  // Low stair enclosure and skylights sit behind the street parapets.
  const olney = face(mass, p[2], p[3]);
  const stair = olney.rect(19, 26, -7.1, -11.6);
  mass.block(stair, { base: 13.54, top: 15.67, tone: masonry[2] });
  around(mass, stair, ({ length: w, band }) => band(0, w, 15.57, 15.76, 0.12, slate, -0.24));
  const motor = face(mass, p[1], split);
  for (const x of [3.68, 11.02]) {
    motor.band(x - 1.74, x + 1.74, 9.26, 9.64, -6.2, slate, -21.4);
    const cap = r => motor.rect(x - r, x + r, -6.26, -21.34);
    mass.loft(cap(1.68), cap(0.08), 9.64, 10.32, silver, { cap: true });
    motor.band(x - 0.09, x + 0.09, 10.29, 10.39, -6.2, slate, -21.4);
  }
}

// Recess the steel glazing inside the piers. On Olney the second
// opening is a sectional garage door which comes down to the paving.
function showroomBase(mass, brick, glass, wall, outline, count, tone, olney) {
  const { point, length: w, band } = wall;
  const pitch = w / count;
  const pier = (l, r) => {
    brickFace(brick, point(l), point(r), 4.14, tone, 0.45, { offset: l, rise: 0.45 });
    band(l, r, 0, 0.45, 0.07, cornice);
  };
  let start = 0;
  for (let j = 0; j < count; j++) {
    const l = pitch * j + (j ? 0.42 : 0.73);
    const r = pitch * (j + 1) - (j === count - 1 ? 0.73 : 0.42);
    const garage = olney && j === 1;
    const door = !olney || j === 3;
    const inset = garage ? 0.54 : 0.34;
    pier(start, l);
    start = r;
    const a = point(l, -inset), b = point(r, -inset);
    outline.push(point(l), a, b, point(r));
    const bay = face(mass, a, b);
    const panes = garage ? 4 : 8;
    const step = (r - l) / panes;
    const frame = garage ? slate : FRONTAGE.tires;
    lights(glass, bay, 0, r - l, garage || door ? 0 : 0.86, 4.14, panes, frame, j + 1);
    for (const y of [0.86, 1.62, 2.48, 3.28]) {
      if (door && y < 2.48) continue;
      bay.band(0, r - l, y, y + (garage ? 0.14 : 0.054), 0.106, frame);
    }
    if (garage) {
      bay.band(0, r - l, 0, 0.86, 0.13, slate);
      band(l, r, 0, 0.04, 0, cornice, -inset);
    } else {
      const sill = (a, b) => {
        band(a, b, 0, 0.86, 0, tone, -inset);
        brickFace(brick, point(a), point(b), 0.86, tone, 0.45, { offset: a, rise: 0.45 });
        band(a, b, 0, 0.45, 0.07, cornice);
        band(a, b, 0.86, 0.93, 0.046, tone, -inset);
      };
      if (door) {
        const t = 3 * step;
        sill(l, l + t);
        sill(r - t, r);
        band(l + t, r - t, 0, 0.036, 0.02, cornice, -inset);
        bay.band(t, 5 * step, 0, 0.18, 0.13, slate);
        for (const x of [t, 5 * step]) bay.band(x - 0.06, x + 0.06, 0, 2.54, 0.15, frame);
      } else sill(l, r);
    }
  }
  pier(start, w);
  band(0, w, 4.27, 4.47, 0.08, lintel);
}

// Paired vertical sashes and two continuous stone courses distinguish
// the taller corner from the broad factory lights of the next building.
function upperSashes(brick, glass, wall, count, tone) {
  const { point, length: w, band } = wall;
  const pitch = w / count;
  band(0, w, 5.26, 5.46, 0.19, lintel);
  band(0, w, 12.74, 12.93, 0.24, cornice);
  band(0, w, 12.93, 13.18, 0.42, lintel);
  for (let i = 0; i <= count; i++) {
    const x = Math.max(0.34, Math.min(w - 0.34, i * pitch));
    band(x - 0.32, x + 0.32, 5.46, 12.74, 0.14, tone);
    brickFace(brick, point(x - 0.32, 0.14), point(x + 0.32, 0.14), 12.74, tone, 5.46,
      { offset: x - 0.32, rise: 5.46 });
    wall.panel(x - 0.19, x + 0.19, 4.67, 5.05, precast, 0.06);
    if (i === count) break;
    for (const y of [5.59, 9.32]) {
      for (const offset of [0.24, 0.5, 0.76]) {
        const centre = (i + offset) * pitch;
        const l = centre - 0.62, r = centre + 0.62;
        lights(glass, wall, l, r, y, y + 2.58, 2, slate, i + 1);
        band(l, r, y + 1.17, y + 1.25, 0.11, slate);
        band(l - 0.08, r + 0.08, y - 0.13, y, 0.19, precast);
        band(l - 0.06, r + 0.06, y + 2.58, y + 2.74, 0.1, cornice);
      }
    }
  }
}
