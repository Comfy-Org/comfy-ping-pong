import { FRONTAGE } from '../materials.js';
import { brickFace, face, windowBay } from './StreetFront.js';
import { display } from './GranbyRow.js';

const { masonry, cornice, lintel, slate, recess, bronze, sky, precast, roofs, windows } = FRONTAGE;

// One mapped outline from Brambleton to Olney. Frontage stations run
// south to north. The high street walls step down to rear service wings.
const lots = [
  // end, floors, eaves, finish, shop bays, depth of street block
  [0.13, 2, 8.85, masonry[2], 4, 0.71],
  [0.21, 1, 5.63, masonry[3], 2, 1],
  [0.34, 3, 12.94, masonry[0], 4, 0.62],
  [0.43, 2, 8.3, masonry[2], 3, 0.75],
  [0.575, 4, 17.25, lintel, 4, 0.89],
  [0.65, 2, 8.42, masonry[2], 2, 0.64],
  [0.73, 2, 7.93, masonry[1], 3, 0.56],
  [0.89, 1, 5.95, precast, 4, 1],
  [1, 2, 9.32, masonry[3], 3, 0.67],
];

// At the toe of each pier the display glass is set back into the lot.
// Keep the head of the shop at the lot line, closing the soffit above it.
function storefronts({ mass, glass }, f, count, tone, inset, gallery) {
  const { band, point, length: w } = f;
  const back = face(mass, point(0, -inset), point(w, -inset));
  const pitch = (w - 0.58) / count;
  for (let j = 0; j <= count; j++) {
    const x = 0.29 + j * pitch;
    band(x - 0.29, x + 0.29, 0, 4.07, 0.09, tone, -inset - 0.19);
    if (j === count) break;
    const door = j === Math.floor(count / 2);
    display(glass, back, x + pitch / 2, pitch - 0.55, door);
    if (door && !gallery) {
      band(x + 0.08, x + pitch - 0.08, 3.42, 3.67, 1.62, bronze, -inset);
      band(x, x + pitch, 3.67, 3.76, 1.68, cornice, -inset);
    }
  }
  band(0, w, 3.86, 4.07, 0.12, gallery ? tone : bronze, -inset - 0.18);
}

// The light four-storey building opposite Starke has narrow paired
// sashes. Retain the tall exposed side planes above the low neighbours.
function studios(f, floors, top, bays, pale) {
  const { length: w, band, panel } = f;
  const pitch = (w - 1.2) / bays, step = (top - 5.14) / (floors - 1);
  for (let j = 0; j < bays; j++) {
    const x = 0.6 + (j + 0.5) * pitch;
    for (let k = 0; k < floors - 1; k++) {
      const y = 4.73 + k * step;
      if (pale) {
        for (const dir of [-1, 1]) windowBay(f, x + dir * 0.87, 1.29, y, 2.47, j + k, 0, 1);
      } else {
        const width = pitch * 0.74, h = step * 0.72;
        windowBay(f, x, width, y, h, j + k, 0, Math.ceil(width / 1.16));
        band(x - width / 2 - 0.12, x + width / 2 + 0.12, y + h, y + h + 0.18, 0.17, precast);
      }
    }
    if (j && floors === 3) {
      const u = x - pitch / 2;
      panel(u - 0.45, u + 0.45, 4.15, top - 0.57, recess, 0.054);
      band(u - 0.35, u + 0.35, 4.1, top, 0.42, masonry[0]);
    }
  }
  if (pale) {
    for (let k = 1; k < floors; k++) band(0, w, 4.25 + (k - 1) * step, 4.44 + (k - 1) * step, 0.2, precast);
  }
}

// A ridge between two sloping lights, over the long showroom roofs.
function monitor(mass, f, x, width, top, depth) {
  const strip = half => f.rect(x - half, x + half, -3.8, -depth);
  mass.block(strip(width + 0.2), { base: top, top: top + 0.39, tone: slate });
  mass.loft(strip(width), strip(0.34), top + 0.39, top + 1.63, windows[3], { cap: true });
  mass.block(strip(0.43), { base: top + 1.63, top: top + 1.77, tone: cornice });
}

// The Brambleton end has a long masonry wall with a stepped
// parapet. Carry the high workshop lights around the Granby corner.
// The Olney windows continue on both levels along the whole return.
function endWall(f, top, olney, tone, setback) {
  const { band, length: w } = f;
  band(setback, w, 0, 0.53, 0.14, cornice);
  const bays = olney ? 5 : 4;
  const pitch = (w - 0.55) / bays;
  for (let j = 0; j < bays; j++) {
    const a = j * pitch, x = a + 0.275 + pitch / 2;
    const pier = j === 0 ? setback : a;
    band(pier, pier + 0.55, 0.53, top, 0.2, tone);
    if (olney) windowBay(f, x, 3.2, 1.19, 2.72, j, 0, 3);
    windowBay(f, x, pitch - 1.48, olney ? 5.17 : 5.82, olney ? 2.49 : 1.57, j, 0, 4);
    if (!olney) band(a + 0.5, a + pitch, 4.86, 5.06, 0.22, cornice);
  }
  band(w - 0.55, w, 0.53, top, 0.2, tone);
  band(0, w, top - 0.28, top, 0.25, lintel);
  if (!olney) {
    band(0, w * 0.59, top, top + 0.74, 0.08, tone, -0.52);
    band(0, w * 0.59, top + 0.74, top + 0.87, 0.23, cornice, -0.58);
  }
}

// Rear studio windows start above the service roof. The penthouses
// are set behind the parapet, clear of the side walls on the taper.
function upperStudios(mass, f, ring, bays, floors, height, top) {
  const { length: w, band, rect } = f;
  const back = face(mass, ring[0], ring[1]);
  for (let j = 0; j < bays; j++) {
    for (let k = 0; k < floors - 1; k++) {
      windowBay(back, (j + 0.5) * back.length / bays, 2.72, height + 0.64 + k * 3.45, 2.07, j + k, 0, 3);
    }
  }
  const house = rect(w * 0.24, w * 0.78, -9, -17);
  mass.block(house, { base: top, top: top + 2.45, tone: slate, roof: roofs[1] });
  band(w * 0.22, w * 0.8, top + 2.45, top + 2.73, -8.6, cornice, -17.4);
  for (let j = 0; j < 5; j++) {
    const x = w * (0.24 + 0.108 * j);
    f.panel(x + 0.18, x + w * 0.108 - 0.18, top + 0.42, top + 2.2, windows[2], -8.95, sky);
  }
}

export function artsBlock(granby, [sw, nw, ne, se]) {
  const { mass, brick, formwork } = granby;
  const mix = (a, b, t) => a.map((v, i) => v + t * (b[i] - v));
  const section = (t, depth) => mix(mix(se, ne, t), mix(sw, nw, t), depth);
  lots.forEach(([end, floors, top, tone, bays, depth], i) => {
    const start = i ? lots[i - 1][0] : 0;
    const plan = (front, back) => [section(start, back), section(end, back), section(end, front), section(start, front)];
    const ring = plan(0, depth);
    const f = face(mass, ring[2], ring[3]);
    const { length: w, band } = f;
    const pale = floors === 4, gallery = floors === 1;
    // The sidewalk cuts inside the lot line near Brambleton. Pull the
    // piers back with the glazing, leaving the upper storeys in place.
    const setback = i < 2 ? 0.7 : 0;
    const front = face(mass, f.point(0, -setback), f.point(w, -setback));
    const inset = pale ? 1.08 : gallery ? 0.38 : 0.69;
    const lower = ring.slice();
    lower[2] = front.point(0, -inset);
    lower[3] = front.point(w, -inset);
    mass.block(lower, { top: 4.07, tone: recess, edges: false });
    mass.block(ring, { base: 4.07, top, tone, roof: roofs[i % roofs.length], soffit: true });
    storefronts(granby, front, bays, tone, inset, gallery);
    if (setback) band(0, w, 3.86, 4.07, 0.12, bronze, -setback);

    // Use the depth-biased running bond behind glazing. On the blind
    // party walls the pale, vertically formed finish is uninterrupted.
    brickFace(brick, ring[2], ring[3], top, tone, 4.07);
    if (!gallery) studios(f, floors, top, bays, pale);
    for (const side of [1, 3]) {
      const next = (side + 1) % 4;
      const neighbor = lots[i + (side === 1 ? 1 : -1)];
      if (!neighbor && setback) {
        const g = face(mass, ring[side], ring[next]);
        brickFace(brick, g.point(setback), ring[next], 4.07, tone);
        brickFace(brick, ring[side], ring[next], top, tone, 4.07);
      } else if (neighbor && pale) {
        brickFace(formwork, ring[side], ring[next], top, tone, 5.25, { scale: 0.43 });
      } else {
        brickFace(brick, ring[side], ring[next], top, tone, neighbor ? 5.25 : 0);
      }
      if (!neighbor) endWall(face(mass, ring[side], ring[next]), top, side === 1, tone, setback);
    }
    const parapet = pale ? 1.09 : gallery ? 0.22 : 0.58;
    band(0, w, top - 0.38, top + parapet, 0.14, tone, -0.42);
    band(0, w, top + parapet, top + parapet + 0.16, 0.23, pale ? slate : cornice, -0.52);
    if (!gallery) {
      band(0, w, top - 0.64, top - 0.38, 0.49, pale ? precast : lintel);
      band(0, w, top - 0.77, top - 0.64, 0.26, bronze);
    }
    if (i === 0 || i === lots.length - 1) {
      band(0.19 * w, 0.81 * w, top + parapet, top + 1.34, 0.18, tone, -0.64);
      band(0.18 * w, 0.82 * w, top + 1.34, top + 1.55, 0.31, lintel, -0.72);
    }
    const height = gallery ? top : (i % 2 ? 5.25 : 6.48);
    if (gallery) {
      const n = w > 20 ? 3 : 2;
      for (let j = 0; j < n; j++) monitor(mass, f, w * (j + 0.5) / n, 1.77, top, 26);
    } else {
      const wing = plan(depth, 1);
      mass.block(wing, { top: height, tone, roof: roofs[(i + 1) % roofs.length] });
      brickFace(brick, ring[0], ring[1], top, tone, height);
      if (i === 0 || i === lots.length - 1) {
        const a = i === 0 ? wing[3] : wing[1], b = i === 0 ? wing[0] : wing[2];
        brickFace(brick, a, b, height, tone);
        const end = face(mass, a, b);
        end.band(0, end.length, height - 0.32, height, 0.18, lintel);
        for (const t of [0.25, 0.75]) windowBay(end, end.length * t, 3, 2.42, 1.92, i, 0, 3);
      }
      if (floors >= 3) upperStudios(mass, f, ring, bays, floors, height, top);
    }
    const rear = face(mass, section(start, 1), section(end, 1));
    brickFace(brick, section(start, 1), section(end, 1), height, tone);
    rear.band(0, rear.length, height - 0.24, height, 0.18, cornice);
    for (let j = 0; j < bays; j++) {
      const x = (j + 0.5) * rear.length / bays;
      if (j) windowBay(rear, x, 2.35, 1.77, 1.87, i + j, 0, 3);
      else rear.band(x - 1.68, x + 1.68, 0, 3.93, 0.09, slate);
    }
  });
}
