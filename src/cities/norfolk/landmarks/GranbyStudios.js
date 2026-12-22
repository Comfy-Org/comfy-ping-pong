import { WALK } from '../frame.js';
import { FRONTAGE } from '../materials.js';
import { STREET } from './Podium.js';
import { roofSheets } from './parts.js';
import { brickFace, canopy, face, lights, sash, windowBay } from './StreetFront.js';
import { display } from './GranbyRow.js';

const { lintel, masonry, silver, wilsonSage, wilsonBlue, precast, slate, roofs, cornice, awnings } = FRONTAGE;

// Auto Row district 122-5797, inventory 37–47 and photograph 11.
// The long east frontage is one mapped building. The party walls
// follow the changes in depth along the back of the showrooms.
export function granbyStudios(granby, ring, glass, decks, shadows) {
  const { mass, brick, formwork } = granby;
  const { point: p, rect } = face(mass, ring[1], ring[2]);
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
  const motor = lot([p(17.08), p(34.6), split, joint, ring[11]], 9.01, lintel, 0.84, 1.08);
  const { band, length: w } = motor.front;
  brickFace(formwork, p(17.08, 0.045), p(34.6, 0.045), 4.97, silver, 3.94);
  for (let j = 0; j < 7; j++) {
    const x = (j + 0.5) * w / 7;
    sash(glass, motor.front, x, 1.09, 5.43, 7.93, j);
    band(x - 0.69, x + 0.69, 5.26, 5.43, 0.25, precast);
  }
  band(0, w, 4.82, 5.03, 0.26, lintel);
  band(0, w, 8.31, 8.51, 0.25, cornice);
  band(0, w, 8.51, 8.75, 0.58, lintel);
  band(0, w, 8.75, 9.28, 0.13, precast, -0.21);
  for (let j = 0; j < 3; j++) {
    const pitch = motor.shop.length / 3;
    display(granby.glass, motor.shop, (j + 0.5) * pitch, pitch, j === 2);
    band(j * pitch + 0.29, j * pitch + 0.55, 0, 4.75, 0.08, lintel, -0.84);
  }

  // The two low units share a sloping fabric awning. Stop short of
  // the taller end wall so the setback in the roof remains visible.
  const stores = lot([p(34.6), p(46.7), tail, split], 4.68, precast, 0.61, 0.88);
  for (let j = 0; j < 2; j++) {
    const pitch = stores.shop.length / 2;
    display(granby.glass, stores.shop, (j + 0.5) * pitch, pitch, true);
    canopy(mass, stores.front, j * 6.05 + 0.04, j * 6.05 + 6.01, 3.11, 4.79, 1.41, awnings[1]);
  }
  const end = lot([p(46.7), ring[2], north, rear, ring[4], ring[5], tail], 10.24, masonry[3], 0.73, 1.02);
  const width = end.shop.length;
  for (const dir of [-1, 1]) {
    display(granby.glass, end.shop, width * (0.5 + dir / 4), width / 2, dir > 0);
  }
  for (const t of [0.29, 2.93, 7.34, 10.01]) {
    end.front.band(t - 0.21, t + 0.21, 0, 10.88, 0.14, lintel, -0.73);
  }
  for (const [l, r, n] of [[0.61, 2.61, 2], [3.24, 7.04, 4], [7.67, 9.69, 2]]) {
    lights(glass, end.front, l, r, 5.17, 8.25, n, slate);
    end.front.band(l, r, 4.92, 5.17, 0.31, lintel);
  }
  end.front.band(2.71, 7.56, 10.68, 11.34, 0.12, precast, -0.56);
  end.front.band(2.58, 7.69, 11.34, 11.49, 0.29, lintel, -0.58);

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
  yard(ring[2], north, 10.24, masonry[3]);
  yard(rear, ring[4], 10.24, masonry[2]);
  yard(ring[4], ring[5], 10.24, masonry[2]);
  for (let i = 5; i < 10; i++) yard(ring[i], ring[i + 1], 5.63, masonry[1], i === 7);
  yard(ring[10], joint, 5.63, masonry[1]);
  yard(joint, ring[11], 9.01, lintel);
  yard(ring[11], ring[12], 8.36, wilsonBlue);
  brickFace(brick, ring[13], yardEnd, 3.94, wilsonBlue);
  brickFace(brick, ring[13], ring[0], 8.36, wilsonBlue, 3.94);
  // The party walls emerge above the awning and the workshop roof.
  brickFace(brick, p(34.6), split, 9.01, lintel, 4.69);
  brickFace(brick, tail, p(46.7), 10.24, masonry[3], 4.69);
  brickFace(brick, ring[5], tail, 10.24, masonry[2], 5.65);
  brickFace(brick, split, joint, 9.01, masonry[3], 5.65);
}
