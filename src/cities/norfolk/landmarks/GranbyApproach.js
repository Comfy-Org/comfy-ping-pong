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
    wilsonCorner(granby, b.ring, glass);
    return true;
  }
  if (b.id === 407402862) {
    northShowrooms(granby, b.ring, glass, decks);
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
    { ring: corner, top: 13.54, tone: masonry[2], fronts: [2, 5], neighbours: { 4: 9.26 } },
    { ring: motors, top: 9.26, tone: masonry[3], fronts: [2], neighbours: { 1: 13.54, 4: 5.18 } },
    { ring: end, top: 5.18, tone: masonry[2], fronts: [1], neighbours: { 2: 9.26 } },
  ];
  for (const wing of wings) {
    const { ring, top, tone, fronts, neighbours } = wing;
    const shops = [], openings = [];
    around(mass, ring, (wall, i) => {
      const { length: w, band, point } = wall;
      shops.push(ring[i]);
      openings.push(ring[i]);
      // Only the part above the adjacent roof is exposed.
      if (neighbours[i]) {
        const lower = neighbours[i];
        if (top <= lower) return;
        brickFace(brick, point(0), point(w), top, tone, lower, { rise: lower });
      } else if (fronts[i]) {
        showroomBase(mass, brick, glass, wall, shops, fronts[i], tone, i === 1, ring === corner && i === 0);
        if (ring === corner) galleryWindows(mass, brick, glass, wall, openings, tone, i === 1);
        else brickFace(brick, point(0), point(w), top, tone, 4.14, { rise: 4.14 });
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
    mass.block(shops, { top: 4.14, tone: recess, edges: false });
    let base = 4.14;
    if (ring === corner) {
      // Both storeys share the same notched plan. Full-width masonry
      // between them closes the heads and carries the brick spandrels.
      for (const sill of gallerySills) {
        mass.block(ring, { base, top: sill, tone, soffit: true, edges: false });
        base = sill + sashHeight;
        mass.block(openings, { base: sill, top: base, tone, edges: false });
      }
    }
    mass.block(ring, { base, top, tone, roof: roofs[1], soffit: true, edges: false });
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
function showroomBase(mass, brick, glass, wall, outline, count, tone, olney, gallery) {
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
    if (gallery) {
      galleryShop(mass, brick, glass, wall, outline, l, r, tone, j === 0);
      continue;
    }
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

// The Granby entrances flank the two broad steel display windows.
// Take the glass around the corner into each recess, with a single
// leaf tucked behind the outer pier and a stone threshold below.
function galleryShop(mass, brick, glass, { point, band }, outline, l, r, tone, left) {
  const frame = FRONTAGE.tires, back = -0.91, front = -0.24;
  const hinge = left ? l + 1.12 : r - 1.12;
  const a = left ? hinge : l, b = left ? r : hinge;
  const jamb = left ? l : hinge;
  const deep = point(hinge, back), lip = point(hinge, front);
  const reveal = left ? [point(l, back), deep, lip, point(r, front)]
    : [point(l, front), lip, deep, point(r, back)];
  outline.push(point(l), ...reveal, point(r));
  const door = face(mass, point(jamb, back), point(jamb + 1.12, back));
  lights(glass, door, 0, 1.12, 0.04, 2.56, 1, frame);
  const fanlight = face(mass, point(jamb, front), point(jamb + 1.12, front));
  lights(glass, fanlight, 0, 1.12, 2.56, 4.14, 1, frame, 1);
  band(jamb, jamb + 1.12, 2.51, 2.61, front, frame, back);
  const jambFace = left ? face(mass, point(l), point(l, back)) : face(mass, point(r, back), point(r));
  brickFace(brick, jambFace.point(0), jambFace.point(jambFace.length), 4.14, tone, 0.45, { rise: 0.45 });
  jambFace.band(0, jambFace.length, 0, 0.45, 0.02, cornice);
  door.band(0, 1.12, 0, 0.2, 0.1, frame);
  for (const x of [0, 1.04]) door.band(x, x + 0.08, 0.2, 2.51, 0.12, frame);
  const pull = left ? 0.93 : 0.19;
  door.band(pull - 0.024, pull + 0.024, 0.86, 1.47, 0.15, silver, 0.08);
  band(jamb, jamb + 1.12, 0, 0.035, 0, cornice, back);
  const turn = face(mass, reveal[1], reveal[2]);
  lights(glass, turn, 0, turn.length, 0.04, 2.56, 1, frame);
  const shop = face(mass, point(a, front), point(b, front));
  lights(glass, shop, 0, b - a, 1.1, 4.14, 4, frame, 2);
  for (const y of [2.51, 3.32]) band(l, r, y, y + 0.09, front + 0.12, frame, front);
  band(a, b, 0, 0.45, 0.07, cornice, front);
  band(a, b, 0.45, 1.06, 0, tone, front);
  brickFace(brick, point(a), point(b), 1.06, tone, 0.45, { offset: a, rise: 0.45 });
  band(a, b, 1.06, 1.13, 0.052, tone, front);
}

const gallerySills = [5.87, 9.54], sashHeight = 2.07;

// Granby has two triplets. On Olney the narrower pairs alternate
// with wider ones, with a single light at the stair. Keep the white
// sash frames behind the brick reveals on both street elevations.
function galleryWindows(mass, brick, glass, wall, openings, tone, olney) {
  const { point, length: w, band, panel } = wall;
  const spans = olney ? [2, 2, 2, 2, 1, 2, 2] : [3, 3];
  const pitch = w / spans.length;
  const bond = (l, r, y, h) => brickFace(brick, point(l), point(r), h, tone, y, { offset: l, rise: y });
  const [lower, upper] = gallerySills;
  bond(0, w, 4.14, lower);
  bond(0, w, lower + sashHeight, upper);
  bond(0, w, upper + sashHeight, 13.54);
  const inset = face(mass, point(0, -0.26), point(w, -0.26));
  let start = 0;
  spans.forEach((count, i) => {
    const x = (i + 0.5) * pitch;
    const spacing = olney ? (i % 2 ? 1.61 : 1.24) : 1.58;
    const half = olney ? 0.51 : 0.56;
    const first = x - (count - 1) * spacing / 2;
    const a = first - half - 0.09, b = 2 * x - a;
    band(a, b, upper - 0.13, upper, 0.12, lintel, -0.26);
    // Thin pale inlays enclose a field of running bond between floors.
    for (const y of [8.35, 9.12]) panel(a + 0.13, b - 0.13, y, y + 0.06, lintel, 0.052);
    for (const edge of [a + 0.16, b - 0.16]) {
      panel(edge - 0.03, edge + 0.03, 8.35, 9.18, lintel, 0.052);
      for (const y of [8.38, 9.15]) panel(edge - 0.072, edge + 0.072, y - 0.07, y + 0.07, lintel, 0.07);
    }
    for (let j = 0; j < count; j++) {
      const c = first + j * spacing, l = c - half, r = c + half;
      openings.push(point(l), inset.point(l), inset.point(r), point(r));
      for (const y of gallerySills) {
        const head = y + sashHeight;
        bond(start, l, y, head);
        lights(glass, inset, l, r, y, head, 1, lintel, i + j);
        for (const dir of [-1, 1]) {
          const t = c + dir * half / 3;
          inset.panel(t - 0.016, t + 0.016, y, head, lintel, 0.09);
        }
        for (let k = 1; k < 4; k++) {
          const t = y + sashHeight * k / 4, h = k === 2 ? 0.038 : 0.016;
          inset.panel(l, r, t - h, t + h, lintel, 0.1);
        }
        if (y === lower) band(l - 0.05, r + 0.05, y - 0.09, y, 0.08, lintel, -0.26);
        panel(l - 0.09, r + 0.09, head, head + 0.08, cornice, 0.056);
      }
      start = r;
    }
  });
  for (const y of gallerySills) bond(start, w, y, y + sashHeight);
  // Return the stone courses and the stepped cornice around the corner.
  const course = (y, h, d, colour) => band(olney ? -d : 0, olney ? w : w + d, y, h, d, colour);
  const bays = olney ? 5 : 2;
  for (let i = 0; i <= bays; i++) {
    const x = Math.max(0.36, Math.min(w - 0.36, i * w / bays));
    band(x - 0.23, x + 0.23, 4.63, 5.09, 0.064, lintel);
    panel(x - 0.16, x + 0.16, 4.7, 5.02, precast, 0.073);
  }
  course(5.26, 5.46, 0.11, lintel);
  course(12.13, 12.28, 0.13, lintel);
  course(12.66, 12.79, 0.19, cornice);
  course(12.79, 12.93, 0.28, lintel);
  course(12.93, 13.08, 0.39, lintel);
  course(13.08, 13.14, 0.42, cornice);
  const dentils = Math.floor(w / 0.24);
  for (let j = 0; j < dentils; j++) {
    const x = (j + 0.5) * w / dentils;
    band(x - 0.067, x + 0.067, 12.62, 12.79, 0.24, lintel, 0.12);
  }
}
