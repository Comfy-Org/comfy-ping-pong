import { WALK } from '../frame.js';
import { FRONTAGE } from '../materials.js';
import { STREET } from './Podium.js';
import { roofSheets } from './parts.js';
import { brickFace, canopy, face, lights, sash, windowBay } from './StreetFront.js';
import { display } from './GranbyRow.js';

const { lintel, masonry, silver, wilsonSage, wilsonBlue, precast, slate, roofs, cornice, awnings } = FRONTAGE;

// Distances along the east frontage from Wilson. Each door is set
// behind two splayed display cases. The same cuts set out the flags.
export const studioEntries = [
  { l: 17.82, r: 33.91, door: 32.12, depth: 1.48 },
  { l: 34.94, r: 40.42, door: 38.42, depth: 1.14 },
  { l: 40.88, r: 46.36, door: 42.88, depth: 1.14 },
  { l: 47.18, r: 56.53, door: 51.85, depth: 1.66 },
];

export function studioRecess(point, { door, depth }) {
  return [point(door - 1.29, -0.36), point(door - 0.92, -depth),
    point(door + 0.92, -depth), point(door + 1.29, -0.36)];
}

// Cut the glass line into the actual ground floor. The tall showroom
// has one uninterrupted display, with a narrow return beside the door.
function shopFloor({ mass, glass }, f, ring, entries, tone) {
  const { point, band } = f;
  const base = [ring[0]];
  for (const entry of entries) {
    const { l, r, door, depth } = entry;
    const bay = [point(l, -0.36), ...studioRecess(point, entry), point(r, -0.36)];
    base.push(point(l), ...bay, point(r));
    for (let i = 1; i < bay.length; i++) {
      const wall = face(mass, bay[i - 1], bay[i]);
      const w = wall.length;
      if (i === 3) {
        lights(mass, wall, 0, w, 0.045, 2.74, 2, slate);
        lights(mass, wall, 0, w, 2.76, 3.89, 2, slate);
        wall.band(0, w, 0, 0.2, 0.13, slate);
        band(door - 0.92, door + 0.92, 0, 0.035, -depth + 0.23, cornice, -depth);
      } else if (w < 0.76) {
        lights(mass, wall, 0, w, 0.45, 3.84, 1, slate);
        wall.band(0, w, 0, 0.45, 0.18, slate);
      } else display(glass, wall, w / 2, w, false);
      wall.band(-0.04, 0.04, 0, 3.94, 0.15, silver);
    }
    band(l, r, 3.77, 3.95, 0.065, tone, -depth);
  }
  mass.block([...base, ...ring.slice(1)], { top: 3.94, tone, edges: false });
}

// Full-depth masonry between openings, with separate sill and
// spandrel courses. Keep the bond continuous across the reveals.
function upperFront({ mass, brick }, glass, decks, f, ring, { top, tone, openings, sill, head, depth }) {
  const { point, band } = f;
  const [a, b, ...back] = ring;
  const front = face(mass, a, b);
  const start = openings[0][0], end = openings.at(-1)[1];
  const core = [a, point(start), point(start, -depth), point(end, -depth), point(end), b, ...back];
  mass.block(core, { base: 3.94, top, tone, soffit: true, roof: roofs[1] });
  roofSheets(decks, ring, top + 0.032, 0, 1.06);
  const course = (l, r, low, high) => {
    band(l, r, low, high, 0, tone, -depth);
    brickFace(brick, point(l), point(r), high, tone, low, { offset: l, rise: low });
  };
  const offset = start - face(mass, a, point(start)).length;
  brickFace(brick, a, point(start), top, tone, 3.94, { rise: 3.94, offset });
  brickFace(brick, point(end), b, top, tone, 3.94, { rise: 3.94, offset: end });
  course(start, end, 3.94, sill);
  course(start, end, head, top);
  openings.forEach(([l, r, panes], i) => {
    if (i) course(openings[i - 1][1], l, sill, head);
    const inset = face(mass, point(l, -depth), point(r, -depth));
    if (panes === 1) sash(glass, inset, (r - l) / 2, r - l - 0.06, sill, head, i);
    else {
      lights(glass, inset, 0, r - l, sill, head, panes, slate, i);
      inset.band(0, r - l, sill + 1.38, sill + 1.47, 0.13, slate);
    }
    band(l - 0.07, r + 0.07, sill - 0.14, sill, 0.14, precast, -depth);
  });
  front.band(0, front.length, top, top + 0.18, 0.13, lintel, -0.46);
}

// Auto Row district 122-5797, inventory 37–47 and photograph 11.
// The long east frontage is one mapped building. The party walls
// follow the changes in depth along the back of the showrooms.
export function granbyStudios(granby, ring, glass, decks, shadows) {
  const { mass, brick, formwork } = granby;
  const street = face(mass, ring[1], ring[2]);
  const { point: p, rect } = street;
  const cut = a => {
    const z = WALK.minZ + 1;
    const [x, northZ] = ring[3];
    return [x + (a[0] - x) * (z - northZ) / (a[1] - northZ), z];
  };
  const north = cut(ring[2]), rear = cut(ring[4]);
  // Wilson's through-walk clips the old corner. Draw the ground
  // floor back under the upper brick wall on both ends of the return.
  const porch = p(0.94), yardEnd = ring[0].map((x, i) => x + 0.1 * (ring[13][i] - x));
  const outline = [yardEnd, porch, ring[2], north, rear, ...ring.slice(4)];
  for (let i = 0; i < outline.length; i++) {
    if (i === 3) continue; // no reveal on the map cut
    const a = outline[i], b = outline[(i + 1) % outline.length];
    const f = face(mass, a, b);
    const [x, z] = f.point(f.length / 2);
    shadows.pad(x, STREET, z, f.length, 0.18, Math.atan2(a[1] - b[1], b[0] - a[0]), 0.62);
  }

  // The shop windows sit behind the outer piers. Carry the upper
  // floor right to the lot line, including the soffit over the glass.
  function lot(plan, height, tone, inset, shade, lower = plan) {
    const [a, b, ...back] = lower;
    const { point, length: w } = face(mass, a, b);
    const l = point(0.42, -inset), r = point(w - 0.42, -inset);
    mass.block([a, point(0.42), l, r, point(w - 0.42), b, ...back],
      { top: 3.94, tone, edges: false });
    mass.block(plan, { base: 3.94, top: height, tone, soffit: true, roof: roofs[1] });
    roofSheets(decks, plan, height + 0.025, 0, shade);
    brickFace(brick, plan[0], plan[1], height, tone, 3.94);
    const front = face(mass, plan[0], plan[1]);
    front.band(0, front.length, height, height + 0.38, 0.04, tone, -0.34);
    front.band(0, front.length, height + 0.38, height + 0.49, 0.16, lintel, -0.39);
    return { front, shop: face(mass, l, r) };
  }

  // Wilson corner and the neighbouring narrower shop. The upper
  // paired sashes and corbelled blue brick cornice wrap the corner.
  const cornerLot = [p(17.08), ring[11], ring[12], ring[13]];
  const corner = lot([ring[1], ...cornerLot, ring[0]], 8.36, wilsonBlue, 0.48, 0.96,
    [porch, ...cornerLot, yardEnd]);
  const side = face(mass, ring[0], ring[1]);
  for (const f of [corner.front, side]) {
    const { point, length: w, band } = f;
    const street = f === corner.front;
    if (!street) brickFace(brick, point(0), point(w), 8.73, wilsonBlue, 3.94);
    band(0, w, 4.04, 4.22, 0.14, wilsonBlue);
    band(0, w, 7.72, 7.84, 0.12, wilsonBlue);
    band(0, w, 8.17, 8.32, 0.22, wilsonBlue);
    band(-0.24, w + 0.24, 8.32, 8.49, 0.28, lintel, -0.34);
    if (!street) band(0, w, 8.49, 8.85, 0.12, wilsonBlue, -0.32);
    const n = Math.round(w / 0.36);
    for (let i = 0; i < n; i++) {
      const x = (i + 0.5) * w / n;
      band(x - 0.09, x + 0.09, 8.01, 8.17, 0.16, wilsonBlue);
    }
    const bays = street ? [1.15, 3.64, 6.14, 8.67, 10.71, 11.98, 14.41, 15.68] : [1.55, 4, 5.28, 9.1, 11.67];
    bays.forEach((x, j) => {
      sash(glass, f, x, 0.94, 4.91, 7.04, j);
      band(x - 0.62, x + 0.62, 4.78, 4.91, 0.21, lintel);
      band(x - 0.62, x + 0.62, 7.09, 7.24, 0.17, silver);
    });
  }
  display(granby.glass, corner.shop, 1.57, 3.14, false);
  display(granby.glass, corner.shop, 5.14, 4, true);
  brickFace(formwork, corner.shop.point(7.14), corner.shop.point(corner.shop.length), 3.94, wilsonSage);
  for (const x of [1.17, 4.51, 8.65, 10.99, 16.85]) {
    corner.front.band(x - 0.22, x + 0.22, 0, 4.04, 0.085, wilsonSage, -0.48);
  }
  corner.front.band(0.95, 17.08, 3.79, 4.16, 0.13, wilsonSage, -0.48);
  const entry = face(mass, p(8.93, -0.48), p(10.73, -0.48));
  lights(glass, entry, 0, entry.length, 0.08, 3.31, 2, lintel);
  for (const x of [10.53, 12.29, 14.07]) sash(glass, corner.shop, x, 0.79, 1.36, 2.87, 4);
  const lowerSide = face(mass, yardEnd, porch);
  brickFace(brick, yardEnd, porch, 3.94, wilsonBlue);
  lights(glass, lowerSide, 10.96, lowerSide.length - 0.52, 0.56, 3.59, 2, silver);
  for (const x of [2, 7.8]) windowBay(lowerSide, x, 1.13, 1.52, 1.31, 2);

  // Twin-State's tall cream front steps above its long shop window.
  // The lower workshop runs back into the deep dogleg on Moseley.
  const joint = ring[11].map((x, i) => x + 0.27 * (ring[10][i] - x));
  const split = p(34.6, -19), tail = p(46.7, -19);
  const motor = [p(17.08), p(34.6), split, joint, ring[11]];
  const cream = FRONTAGE.wainwrightBrick;
  shopFloor(granby, street, motor, [studioEntries[0]], silver);
  const sashes = Array.from({ length: 7 }, (_, i) => {
    const x = 18.28 + 2.52 * i;
    return [x - 0.55, x + 0.55, 1];
  });
  upperFront(granby, glass, decks, street, motor, {
    top: 9.32, tone: cream, openings: sashes, sill: 5.34, head: 7.97, depth: 0.37,
  });
  const { band } = street;
  brickFace(formwork, p(17.08, 0.05), p(34.6, 0.05), 4.96, silver, 3.94);
  band(17.08, 34.6, 4.94, 5.08, 0.19, cornice, -0.25);
  // The pale metal cornice flares over the seven sashes. Its short
  // returns leave the flat-roofed workshop visible behind the parapet.
  const lip = d => rect(17.08, 34.6, d, -0.14);
  mass.loft(lip(0.12), lip(0.84), 8.23, 8.54, cornice, { soffit: true });
  band(17.05, 34.63, 8.54, 8.72, 0.89, lintel, -0.15);
  for (let i = 0; i < 8; i++) {
    const x = 17.28 + 2.44 * i;
    band(x - 0.066, x + 0.066, 8.01, 8.54, 0.71, lintel, -0.04);
  }

  // Two separate low shop roofs behind the continuous green awning.
  for (let i = 0; i < 2; i++) {
    const a = 34.6 + i * 6.05, b = a + 6.05, top = i ? 4.56 : 4.89;
    const shop = rect(a, b, 0, -19);
    shopFloor(granby, street, shop, [studioEntries[i + 1]], precast);
    mass.block(shop, { base: 3.94, top, tone: precast, roof: roofs[1], soffit: true });
    roofSheets(decks, shop, top + 0.03, 0, 0.88);
    band(a, b, top, 5.08, 0.02, precast, -0.28);
    band(a, b, 5.08, 5.21, 0.11, lintel, -0.34);
    canopy(mass, street, a + 0.01, b - 0.01, 3.02, 4.88, 1.63, awnings[1]);
  }

  // The north end steps back to a lower service wing. Keep the high
  // Art Deco frame on Granby and terminate the wing at the map cut.
  const shoulder = face(mass, ring[2], north).point(18);
  const end = [p(46.7), ring[2], shoulder, tail];
  shopFloor(granby, street, end, [studioEntries[3]], masonry[3]);
  upperFront(granby, glass, decks, street, end, {
    top: 10.24, tone: masonry[3], sill: 5.17, head: 8.25, depth: 0.53,
    openings: [[47.31, 49.31, 2], [49.94, 53.74, 4], [54.37, 56.39, 2]],
  });
  for (const t of [46.99, 49.63, 54.04, 56.71]) {
    band(t - 0.21, t + 0.21, 3.94, 10.88, 0.14, lintel, -0.73);
    band(t - 0.12, t + 0.12, 4.19, 10.72, 0.22, precast, 0.12);
  }
  band(49.41, 54.26, 10.24, 11.34, 0.12, precast, -0.56);
  band(49.28, 54.39, 11.34, 11.49, 0.29, lintel, -0.58);
  const rearWing = [tail, shoulder, north, rear, ring[4], ring[5]];
  mass.block(rearWing, { top: 5.63, tone: masonry[2], roof: roofs[0] });
  roofSheets(decks, rearWing, 5.66, 0);
  brickFace(brick, shoulder, tail, 10.24, masonry[3], 5.63);

  const shed = [joint, tail, ring[5], ring[6], ring[7], ring[8], ring[9], ring[10]];
  mass.block(shed, { top: 5.63, tone: masonry[1], roof: roofs[0] });
  roofSheets(decks, shed, 5.66, 0);
  for (const start of [21, 28, 35]) {
    const strip = r => rect(start - r, start + r, -21, -30);
    mass.loft(strip(1.53), strip(0.1), 5.66, 6.67, FRONTAGE.windows[1], { cap: true });
    mass.block(strip(0.12), { base: 6.67, top: 6.79, tone: slate });
  }
  // Follow the returns into the loading yards. Keep the shorter
  // brick workshops below the two street cornices.
  function yard(a, b, top, tone, door = false) {
    const f = face(mass, a, b);
    const { length, point } = f;
    brickFace(brick, point(0), point(length), top, tone);
    f.band(0, length, top - 0.16, top + 0.12, 0.16, cornice, -0.27);
    const bays = Math.round(length / 4.4);
    for (let j = 0; j < bays; j++) {
      const x = length * (j + 0.5) / bays;
      if (top > 8) windowBay(f, x, 2.41, 5.29, 2.11, j, 0, 3);
      if (door && j === 1) display(granby.glass, f, x, 3.68, true);
      else windowBay(f, x, 2.46, 1.72, 1.68, j, 0, 3);
    }
  }
  yard(ring[2], shoulder, 10.24, masonry[3]);
  yard(shoulder, north, 5.63, masonry[2]);
  yard(rear, ring[4], 5.63, masonry[2]);
  yard(ring[4], ring[5], 5.63, masonry[2]);
  for (let i = 5; i < 10; i++) yard(ring[i], ring[i + 1], 5.63, masonry[1], i === 7);
  yard(ring[10], joint, 5.63, masonry[1]);
  yard(joint, ring[11], 9.32, cream);
  yard(ring[11], ring[12], 8.36, wilsonBlue);
  brickFace(brick, ring[13], yardEnd, 3.94, wilsonBlue);
  brickFace(brick, ring[13], ring[0], 8.36, wilsonBlue, 3.94);
  // The party walls emerge above the awning and the workshop roof.
  brickFace(brick, p(34.6), split, 9.32, cream, 4.89);
  brickFace(brick, tail, p(46.7), 10.24, masonry[3], 4.56);
  brickFace(brick, split, joint, 9.32, cream, 5.65);
}
