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

// Use the same pair of jambs for the garage reveal and the curb cut.
const olneyBays = 5;
const halfPier = 0.42;
export function olneyGarage({ point, length }) {
  const pitch = length / olneyBays;
  return [point(pitch + halfPier), point(2 * pitch - halfPier)];
}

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
    northShowrooms(granby, b.ring, glass, decks);
    return true;
  }
  if (b.id === 407403198) {
    artsBlock(granby, b.ring, glass, decks);
    return true;
  }
  if (b.id === 407402524) {
    telegraph(granby, b, glass, decks);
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
    { ring: corner, top: 13.54, tone: masonry[2], fronts: [2, olneyBays], neighbours: { 4: 8.02 } },
    { ring: motors, top: 8.02, tone: slate, fronts: [2], neighbours: { 1: 13.54, 4: 5.18 } },
    { ring: end, top: 5.18, tone: masonry[2], fronts: [1], neighbours: { 2: 8.02 } },
  ];
  for (const wing of wings) {
    const { ring, top, tone, fronts, neighbours } = wing;
    const base = [], upper = [];
    const sill = ring === corner ? 6.33 : 4.14;
    const head = ring === corner ? 11.94 : 7.36;
    around(mass, ring, (wall, i) => {
      const { length: w, band, point } = wall;
      base.push(ring[i]);
      upper.push(ring[i]);
      // Only the part above the adjacent roof is exposed.
      if (neighbours[i]) {
        const lower = neighbours[i];
        if (top <= lower) return;
        brickFace(brick, point(0), point(w), top, tone, lower, { rise: lower });
      } else if (fronts[i]) {
        const count = fronts[i];
        if (ring === corner && i === 0) galleryDoors(mass, brick, glass, wall, base, tone);
        else showroomBase(mass, brick, glass, wall, base, count, tone, i === 1);
        const skin = (bottom, y) => brickFace(brick, point(0), point(w), y, tone, bottom, { rise: bottom });
        if (ring === corner) {
          skin(4.14, sill);
          upperSashes(mass, brick, glass, wall, upper, count, tone, sill, head);
          skin(head, top + 0.38);
        } else if (ring === motors) {
          // The long factory light runs across both shop bays under a
          // shallow, dark parapet. Only the steel centre post interrupts it.
          const l = 0.39, r = w - l;
          const a = point(l, -0.32), b = point(r, -0.32);
          upper.push(point(l), a, b, point(r));
          const light = face(mass, a, b);
          lights(glass, light, 0, r - l, 4.32, head, 16, slate, 1);
          for (const y of [5.36, 6.32]) light.band(0, r - l, y, y + 0.064, 0.11, slate);
          band(w / 2 - 0.09, w / 2 + 0.09, sill, head, 0.04, slate, -0.32);
          band(l, r, sill, 4.32, 0.09, slate, -0.32);
          band(0, w, 3.24, 4.12, 0.04, precast, -0.34);
          band(0, w, 3.19, 3.28, 0.1, slate, -0.34);
          skin(head, top);
          band(0, w, head, head + 0.19, 0.25, slate);
          band(0, w, top - 0.15, top, 0.39, cornice);
        } else skin(4.14, top);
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
      band(0, w, top, top + 0.38, 0, tone, -0.32);
      band(-0.05, w + 0.05, top + 0.38, top + 0.48, 0.08, ring === end ? precast : slate, -0.41);
    });
    mass.block(base, { top: 4.14, tone: recess, edges: false });
    // Cut the window recesses only through the glazed storeys. The
    // solid belt below and the projecting head above close each reveal.
    if (ring !== end) {
      if (sill > 4.14) mass.block(ring, { base: 4.14, top: sill, tone, soffit: true, edges: false });
      mass.block(upper, { base: sill, top: head, tone, edges: false });
    }
    mass.block(ring, { base: ring === end ? 4.14 : head, top, tone, roof: roofs[1], soffit: true, edges: false });
    roofSheets(decks, ring, top + 0.03, 0);
  }

  // Carry each course around the skew corner in one piece. Intersect
  // the two offsets on the angle bisector so the projecting lip closes.
  const front = face(mass, split, p[2]);
  const olney = face(mass, p[2], p[3]);
  const [x, z] = p[2];
  const [a, b] = front.point(front.length, 1), [u, v] = olney.point(0, 1);
  const scale = 1 / (1 + (a - x) * (u - x) + (b - z) * (v - z));
  for (const [low, high, out, tone] of [
    [4.63, 4.83, 0.09, lintel], [5.86, 6.06, 0.09, lintel], [12.42, 12.62, 0.09, lintel],
    [12.92, 13.08, 0.23, cornice], [13.08, 13.36, 0.45, lintel], [13.36, 13.43, 0.51, precast],
  ]) {
    const join = [x + (a + u - 2 * x) * scale * out, z + (b + v - 2 * z) * scale * out];
    mass.block([front.point(0, out), join, olney.point(olney.length, out), p[3], p[2], split],
      { base: low, top: high, tone, edges: false, soffit: true });
  }

  // Low stair enclosure and skylights sit behind the street parapets.
  const stair = olney.rect(19, 26, -7.1, -11.6);
  mass.block(stair, { base: 13.54, top: 15.67, tone: masonry[2] });
  around(mass, stair, ({ length: w, band }) => band(0, w, 15.57, 15.76, 0.12, slate, -0.24));
  const motor = face(mass, p[1], split);
  for (const x of [3.68, 11.02]) {
    motor.band(x - 1.74, x + 1.74, 8.02, 8.4, -6.2, slate, -21.4);
    const cap = r => motor.rect(x - r, x + r, -6.26, -21.34);
    mass.loft(cap(1.68), cap(0.08), 8.4, 9.08, silver, { cap: true });
    motor.band(x - 0.09, x + 0.09, 9.05, 9.15, -6.2, slate, -21.4);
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
    const l = pitch * j + (j ? halfPier : 0.73);
    const r = pitch * (j + 1) - (j === count - 1 ? 0.73 : halfPier);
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

// The paired display windows face Granby. Both doorways sit against
// the outside piers, another step back from the display glass.
function galleryDoors(mass, brick, glass, { point, band, length: w }, outline, tone) {
  const pier = (l, r, top = 4.14) => {
    brickFace(brick, point(l), point(r), top, tone, 0.42, { offset: l, rise: 0.42 });
    band(l, r, 0, 0.42, 0.065, cornice);
  };
  const middle = w / 2;
  pier(0, 1.18);
  pier(middle - 0.71, middle + 0.71);
  pier(w - 1.18, w);
  for (const side of [-1, 1]) {
    const l = side < 0 ? 1.18 : middle + 0.71;
    const r = side < 0 ? middle - 0.71 : w - 1.18;
    const split = side < 0 ? l + 1.53 : r - 1.53;
    const jamb = side < 0 ? l : split;
    const a = side < 0 ? split : l, b = side < 0 ? r : split;
    const left = side < 0 ? -0.76 : -0.21, right = side < 0 ? -0.21 : -0.76;
    outline.push(point(l), point(l, left), point(split, left), point(split, right), point(r, right), point(r));
    const entry = face(mass, point(jamb, -0.76), point(jamb + 1.53, -0.76));
    lights(glass, entry, 0, 1.53, 0.12, 4.14, 2, slate);
    entry.band(0, 1.53, 2.48, 2.6, 0.13, lintel);
    band(jamb, jamb + 1.53, 0, 0.045, 0, cornice, -0.76);
    const display = face(mass, point(a, -0.21), point(b, -0.21));
    lights(glass, display, 0, b - a, 1, 4.14, 2, slate, 1);
    band(a, b, 0, 1, 0, tone, -0.21);
    pier(a, b, 0.96);
    band(a, b, 0.96, 1.05, 0.08, cornice, -0.21);
    band(l, r, 3.35, 3.45, -0.05, slate, -0.76);
    band(split - 0.067, split + 0.067, 0, 4.14, -0.04, slate, -0.76);
  }
}

// Triplets of pale steel sashes sit behind the brick piers. Set the
// spandrel forward of the glass but back from the masonry face.
function upperSashes(mass, brick, glass, wall, outline, count, tone, sill, head) {
  const { point, length: w, band } = wall;
  const pitch = w / count;
  const pier = (l, r, low = sill, high = head) =>
    brickFace(brick, point(l), point(r), high, tone, low, { offset: l, rise: low });
  let start = 0;
  for (let i = 0; i < count; i++) {
    const l = (i + 0.18) * pitch, r = (i + 0.82) * pitch;
    pier(start, l);
    start = r;
    const a = point(l, -0.29), b = point(r, -0.29);
    outline.push(point(l), a, b, point(r));
    const bay = face(mass, a, b);
    const gap = pitch * 0.077, width = (r - l - gap * 2) / 3;
    for (let j = 0; j < 3; j++) {
      const x = j * (width + gap);
      for (const [low, high] of [[sill, 8.31], [9.9, head]]) {
        if (j) {
          band(l + x - gap, l + x, low, high, 0, tone, -0.29);
          pier(l + x - gap, l + x, low, high);
        }
        lights(glass, bay, x, x + width, low, high, 3, precast, i + j);
        bay.band(x, x + width, low + 0.94, low + 1.01, 0.1, lintel);
        for (const t of [x, x + width - 0.075]) bay.band(t, t + 0.075, low, high, 0.17, lintel);
      }
    }
    band(l, r, 8.31, 9.9, -0.07, tone, -0.29);
    brickFace(brick, point(l, -0.07), point(r, -0.07), 9.9, tone, 8.31, { offset: l, rise: 8.31 });
    for (const y of [8.7, 9.41]) band(l + 0.19, r - 0.19, y, y + 0.073, 0.035, lintel, -0.07);
    for (const t of [l + 0.19, r - 0.26]) band(t, t + 0.07, 8.773, 9.41, 0.035, lintel, -0.07);
    for (const y of [sill, 9.9]) band(l - 0.06, r + 0.06, y - 0.13, y, 0.15, lintel, -0.29);
  }
  pier(start, w);
}
