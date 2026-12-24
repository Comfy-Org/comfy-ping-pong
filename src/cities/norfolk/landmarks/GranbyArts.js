import { FRONTAGE } from '../materials.js';
import { brickFace, face, lights, sash, windowBay } from './StreetFront.js';
import { roofSheets } from './parts.js';
import { display } from './GranbyRow.js';

const { masonry, cornice, lintel, slate, recess, bronze, precast, roofs, windows } = FRONTAGE;

// One mapped outline from Brambleton to Olney. Frontage stations run
// south to north. The high street walls step down to rear service wings.
const lots = [
  // end, floors, eaves, finish, shop bays, depth of street block
  [0.13, 2, 8.85, masonry[2], 4, 0.71],
  [0.21, 1, 5.63, masonry[3], 2, 1],
  [0.34, 3, 12.94, masonry[0], 4, 0.62],
  [0.43, 2, 8.3, masonry[2], 3, 0.75],
  [0.575, 4, 16.83, lintel, 5, 0.8],
  // Short shopfronts and the long former showroom towards Olney.
  [0.636, 2, 8.09, masonry[2], 2, 0.49],
  [0.703, 2, 7.46, masonry[3], 2, 0.56],
  [0.762, 1, 6.27, lintel, 2, 1],
  [0.89, 1, 5.78, precast, 3, 1],
  [1, 2, 9.32, masonry[3], 3, 0.67],
];

// At the toe of each pier the display glass is set back into the lot.
// Keep the head of the shop at the lot line, closing the soffit above it.
function storefronts({ mass, glass }, f, count, tone, inset) {
  const { band, point, length: w } = f;
  const back = face(mass, point(0, -inset), point(w, -inset));
  const pitch = (w - 0.58) / count;
  for (let j = 0; j <= count; j++) {
    const x = 0.29 + j * pitch;
    band(x - 0.29, x + 0.29, 0, 4.07, 0.09, tone, -inset - 0.19);
    if (j === count) break;
    const door = j === Math.floor(count / 2);
    display(glass, back, x + pitch / 2, pitch - 0.55, door);
    if (door) {
      band(x + 0.08, x + pitch - 0.08, 3.42, 3.67, 1.62, bronze, -inset);
      band(x, x + pitch, 3.67, 3.76, 1.68, cornice, -inset);
    }
  }
  band(0, w, 3.86, 4.07, 0.12, bronze, -inset - 0.18);
}

// The light four-storey building opposite Starke has narrow paired
// sashes. Retain the tall exposed side planes above the low neighbours.
function studios(f, floors, top, bays, pale, glass) {
  const { length: w, band, panel } = f;
  const pitch = (w - 1.2) / bays, step = (top - 5.14) / (floors - 1);
  for (let j = 0; j < bays; j++) {
    const x = 0.6 + (j + 0.5) * pitch;
    for (let k = 0; k < floors - 1; k++) {
      const y = 4.73 + k * step;
      if (pale) {
        // Narrow paired sashes sit between full-height stone jambs.
        for (const dir of [-1, 1]) sash(glass, f, x + dir * 0.78, 1.16, y, y + 2.33, j + k);
        band(x - 1.56, x + 1.56, y - 0.18, y, 0.24, precast);
      } else {
        const width = pitch * 0.74, h = step * 0.72;
        lights(glass, f, x - width / 2, x + width / 2, y, y + h, Math.ceil(width / 1.16), recess, j + k);
        panel(x - width / 2, x + width / 2, y + h * 0.68, y + h * 0.68 + 0.085, slate, 0.1);
        band(x - width / 2 - 0.1, x + width / 2 + 0.1, y - 0.14, y, 0.24, cornice);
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
    band(0, w, 4.08, 4.36, 0.27, precast);
    for (let j = 0; j <= bays; j++) {
      const x = 0.6 + j * pitch;
      band(x - 0.37, x + 0.37, 4.36, top - 0.64, 0.19, lintel);
      band(x - 0.48, x + 0.48, top - 1.04, top - 0.64, 0.27, precast);
    }
  }
}

// Broad framed display lights either side of a recessed entrance.
// All three planes stay behind the lot line, including the sloping
// glass returns between the display cases and the pair of doors.
function showroom(mass, glass, front, tone, inset, bays) {
  const { point, band, length: w } = front;
  const centre = w / 2, back = -inset, lip = -0.24;
  const opening = bays === 3 ? 1.92 : 1.44;
  for (const side of [-1, 1]) {
    const left = side < 0 ? 0.47 : centre + opening;
    const right = w - (side < 0 ? centre + opening : 0.47);
    const edge = side < 0 ? 0 : w - 0.47;
    band(edge, edge + 0.47, 0, 4.07, 0.03, tone, back - 0.12);
    const shop = face(mass, point(left, lip), point(right, lip));
    const width = shop.length, panes = Math.ceil(width / 1.64);
    shop.band(0, width, 0, 0.51, 0.09, cornice, back - lip);
    shop.band(0, width, 0.51, 4.07, 0, recess, back - lip);
    lights(glass, shop, 0, width, 0.51, 3.14, panes, slate);
    lights(glass, shop, 0, width, 3.14, 3.94, panes, slate, 1);
    const outer = point(centre + side * opening, lip);
    const inner = point(centre + side * 1.04, back);
    const reveal = side < 0 ? face(mass, outer, inner) : face(mass, inner, outer);
    lights(glass, reveal, 0, reveal.length, 0.09, 3.94, 1, slate);
  }
  const door = face(mass, point(centre - 1.04, back), point(centre + 1.04, back));
  lights(glass, door, 0, 2.08, 0.04, 2.81, 2, slate, 2);
  lights(glass, door, 0, 2.08, 2.81, 3.94, 2, slate);
  band(0, w, 3.94, 4.07, 0.04, bronze, back);
}

// Glazed ridge lights on low curbs, with a continuous folded cap.
// Split the sloped glazing at the steel frames along the shop depth.
function monitor(mass, f, x, width, top, depth) {
  const strip = (half, a, b) => f.rect(x - half, x + half, -a, -b);
  const start = 4.4;
  mass.block(strip(width + 0.12, start, depth), { base: top, top: top + 0.34, tone: slate });
  const count = Math.ceil((depth - start) / 2.28);
  for (let i = 0; i < count; i++) {
    const a = start + i * (depth - start) / count;
    const b = start + (i + 1) * (depth - start) / count;
    mass.loft(strip(width, a, b), strip(0.16, a, b), top + 0.34, top + 1.24, windows[3]);
    mass.loft(strip(width + 0.06, a, a + 0.1), strip(0.22, a, a + 0.1), top + 0.34, top + 1.24, slate);
  }
  mass.block(strip(0.23, start, depth), { base: top + 1.24, top: top + 1.36, tone: cornice });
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
function upperStudios(mass, decks, f, ring, bays, floors, height, top) {
  const { length: w, rect } = f;
  const back = face(mass, ring[0], ring[1]);
  for (let j = 0; j < bays; j++) {
    for (let k = 0; k < floors - 1; k++) {
      windowBay(back, (j + 0.5) * back.length / bays, 2.72, height + 0.64 + k * 3.45, 2.07, j + k, 0, 3);
    }
  }
  const tall = floors === 4;
  const left = w * (tall ? 0.16 : 0.31), right = w * 0.79;
  const front = tall ? -6.8 : -9, rear = tall ? -14 : -17;
  const house = rect(left, right, front, rear), head = top + (tall ? 2.81 : 2.12);
  mass.block(house, { base: top, top: head, tone: tall ? precast : slate });
  const cap = rect(left - 0.34, right + 0.34, front + 0.34, rear - 0.34);
  mass.block(cap, { base: head, top: head + 0.23, tone: cornice, soffit: true });
  roofSheets(decks, cap, head + 0.25, 0);
  house.forEach((p, i) => {
    const wall = face(mass, p, house[(i + 1) % 4]);
    const n = Math.ceil(wall.length / 3.2);
    for (let j = 0; j < n; j++) {
      const l = wall.length * j / n + 0.17, r = wall.length * (j + 1) / n - 0.17;
      wall.panel(l, r, top + 0.53, head - 0.28, recess, 0.04);
      for (let y = top + 0.66; y < head - 0.36; y += 0.27) wall.panel(l, r, y, y + 0.08, slate, 0.08);
    }
  });
}

export function artsBlock(granby, [sw, nw, ne, se], glass, decks) {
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
    const inset = pale ? 1.08 : gallery ? 1.23 : 0.69;
    const lower = ring.slice();
    lower[2] = front.point(0, -inset);
    lower[3] = front.point(w, -inset);
    mass.block(lower, { top: 4.07, tone: recess, edges: false });
    mass.block(ring, { base: 4.07, top, tone, roof: roofs[i % roofs.length], soffit: true });
    roofSheets(decks, ring, top + 0.023, 2, 0.89 + 0.07 * (i % 4));
    if (gallery) showroom(mass, glass, front, tone, inset, bays);
    else storefronts(granby, front, bays, tone, inset);
    if (setback) band(0, w, 3.86, 4.07, 0.12, bronze, -setback);

    // Use the depth-biased running bond behind glazing. On the blind
    // party walls the pale, vertically formed finish is uninterrupted.
    brickFace(pale || gallery ? formwork : brick, ring[2], ring[3], top, tone, 4.07);
    if (!gallery) studios(f, floors, top, bays, pale, glass);
    const parapet = pale ? 1.09 : gallery ? 0.32 : 0.58;
    // Return the taller street parapet down each exposed party wall,
    // stepping to a low coping along the service roofs.
    const trim = pale ? slate : cornice;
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
      const wall = face(mass, ring[side], ring[next]);
      if (!neighbor) endWall(wall, top, side === 1, tone, setback);
      else if (top + parapet > neighbor[2] + 0.32) {
        const length = wall.length;
        const coping = (a, b, h) => {
          const [l, r] = side === 1 ? [length - b, length - a] : [a, b];
          wall.band(l, r, top, top + h, 0, tone, -0.34);
          wall.band(l, r, top + h, top + h + 0.16, 0.08, trim, -0.42);
        };
        coping(0.53, 4.1, parapet);
        coping(4.1, length, 0.22);
      }
    }
    band(0, w, top - 0.38, top + parapet, 0.14, tone, -0.42);
    const corner = i === 0 || i === lots.length - 1;
    const step = gallery ? 0.09 : corner ? 0.19 : 0;
    const cap = (a, b, h) => band(a, b, h, h + 0.16, 0.23, trim, -0.52);
    if (step) {
      const l = step * w, r = w - l;
      const high = top + (corner ? 1.34 : i === 8 ? 0.95 : 0.61);
      cap(0, l, top + parapet);
      cap(r, w, top + parapet);
      band(l, r, top + parapet, high, 0.18, tone, -0.52);
      cap(l, r, high);
    } else cap(0, w, top + parapet);
    if (gallery) {
      band(0, w, 4.07, 4.31, 0.28, slate);
    } else {
      band(0, w, top - 0.64, top - 0.38, 0.49, pale ? precast : lintel);
      band(0, w, top - 0.77, top - 0.64, 0.26, bronze);
    }
    const height = gallery ? top : (i % 2 ? 5.25 : 6.48);
    if (gallery) {
      const n = w > 18 ? 2 : 1;
      for (let j = 0; j < n; j++) monitor(mass, f, w * (j + 0.5) / n, 1.77, top, 26);
    } else {
      const wing = plan(depth, 1);
      roofSheets(decks, wing, height + 0.023, 0, 0.92);
      mass.block(wing, { top: height, tone, roof: roofs[(i + 1) % roofs.length] });
      brickFace(brick, ring[0], ring[1], top, tone, height);
      if (corner) {
        const a = i === 0 ? wing[3] : wing[1], b = i === 0 ? wing[0] : wing[2];
        brickFace(brick, a, b, height, tone);
        const end = face(mass, a, b);
        end.band(0, end.length, height - 0.32, height, 0.18, lintel);
        for (const t of [0.25, 0.75]) windowBay(end, end.length * t, 3, 2.42, 1.92, i, 0, 3);
      }
      if (floors >= 3) upperStudios(mass, decks, f, ring, bays, floors, height, top);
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
