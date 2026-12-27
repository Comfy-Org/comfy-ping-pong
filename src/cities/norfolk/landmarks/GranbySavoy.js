import { FRONTAGE } from '../materials.js';
import { face, around, brickFace, lights, sash } from './StreetFront.js';
import { roofSheets } from './parts.js';
import { doors } from './NorthTrim.js';
import { escapeFlights } from './GranbyFreemason.js';
import { plantScreen } from './GranbyRow.js';

const { masonry, stone, lintel, precast, cornice, bronze, slate, roofs, recess } = FRONTAGE;
const shop = 5.58, setback = 0.84;

// Granby and City Hall meet at an acute angle. Carry the setback of
// the shops and the projecting courses to the same mitre at each level.
function frontage(mass, a, b, left, right) {
  const f = face(mass, a, b);
  const { point, length } = f;
  const profile = (out, back) => [point(-left * out, out), point(length + right * out, out),
    point(length + right * back, back), point(-left * back, back)];
  const course = (y, h, out, tone, back = -0.42) =>
    mass.block(profile(out, back), { base: y, top: h, tone, edges: false, soffit: true });
  return { ...f, profile, course };
}

// Leave the piers on the survey line. The darker brick under the
// display windows turns back to the bronze frame at each door.
function stores(mass, bricks, glass, f, count, entry, side) {
  const { length, point, band, course } = f;
  const pier = side ? 1.24 : 0.84, pitch = (length - pier) / count;
  const frame = face(mass, point(0, -setback), point(length, -setback));
  for (let j = 0; j <= count; j++) {
    const a = j * pitch, l = a + pier, r = a + pitch;
    band(a, l, 0, shop - 0.52, 0, stone, -setback);
    brickFace(bricks, point(a), point(l), shop - 0.52, masonry[1], 0.52, { offset: a });
    band(a, l, 0, 0.52, 0.14, cornice);
    for (const t of [a, l - 0.1]) band(t, t + 0.1, 0.52, shop - 0.53, 0.085, lintel);
    if (j === count) break;
    const door = j === entry;
    const y = door ? 0.04 : side && j !== count - 1 ? 2.86 : 0.58;
    if (!door) {
      band(l, r, 0, y, -0.08, stone, -setback);
      brickFace(bricks, point(l, -0.08), point(r, -0.08), y - 0.15, masonry[1], 0, { offset: l });
      band(l, r, y - 0.15, y, 0.04, precast, -setback);
    }
    lights(glass, frame, l, r, y, shop - 0.49, door ? 4 : 3, bronze, j);
    if (door) doors(frame, (l + r) / 2, (r - l) / 4, bronze, 2.64);
    frame.band(l, r, 3.05, 3.21, 0.16, bronze);
  }
  course(shop - 0.53, shop - 0.25, 0.19, cornice, -setback);
  course(shop - 0.25, shop, 0.43, lintel, -setback);
  if (side) band(entry * pitch - 0.15, (entry + 1) * pitch + pier + 0.15, 3.01, 3.25, 1.88, slate);
}

// A deep, bracketed cornice, with its soffit visible all the way
// around the corner. The shorter shop roof has the same profile.
function eaves(mass, f, top, reach) {
  const { rect, course, profile, length } = f;
  course(top - 1.38, top - 1.17, 0.36, lintel);
  course(top - 1.17, top - 0.46, 0.18, precast);
  const n = Math.round(length / 0.94);
  for (let i = 0; i < n; i++) {
    const x = length * (i + 0.5) / n;
    mass.loft(rect(x - 0.1, x + 0.1, 0.34, 0.16), rect(x - 0.16, x + 0.16, reach - 0.29, 0.16),
      top - 1.14, top - 0.46, lintel, { soffit: true });
  }
  mass.loft(profile(reach - 0.23, -0.42), profile(reach, -0.42),
    top - 0.46, top - 0.2, cornice, { soffit: true });
  course(top - 0.2, top + 0.06, reach + 0.04, lintel);
  course(top + 0.06, top + 0.32, 0.12, precast);
}

// Each end of the long wall repeats one wide Granby bay. The centre
// keeps paired narrow windows behind the open steel escape.
function towerWall(mass, bricks, glass, f, side, top) {
  const { length, point, band, course } = f;
  const floor = (top - 1.38 - shop) / 7, belt = shop + floor;
  const bays = side ? 5 : 3, pitch = (length - 1.06) / bays;
  brickFace(bricks, point(0), point(length), top, masonry[4], shop);
  for (let j = 0; j < bays; j++) {
    const l = 0.53 + pitch * j, r = l + pitch, x = (l + r) / 2;
    const paired = side && j > 0 && j < bays - 1;
    const half = paired ? 1.64 : 1.35;
    for (let k = 0; k < 7; k++) {
      const y = shop + k * floor;
      if (paired) {
        for (const d of [-1, 1]) sash(glass, f, x + d * 0.98, 1.18, y + 0.6, y + floor - 0.57, k + j);
      } else {
        lights(glass, f, x - half, x + half, y + 0.54, y + floor - 0.49, 2, bronze, j + k);
        band(x - half, x + half, y + 1.83, y + 1.92, 0.13, bronze);
        band(x - half, x + half, y + floor - 0.49, y + floor + 0.39, 0.24, stone);
        brickFace(bricks, point(x - half, 0.24), point(x + half, 0.24),
          y + floor + 0.39, stone, y + floor - 0.49, { rise: y + floor - 0.49 });
      }
      band(x - half - 0.11, x + half + 0.11, y + 0.39, y + 0.54, paired ? 0.19 : 0.37, lintel);
    }
    if (paired) continue;
    for (const d of [-1, 1]) {
      const a = x + d * half, b = x + d * (pitch / 2 - 0.01);
      const u = Math.min(a, b), v = Math.max(a, b);
      band(u, v, belt, top - 1.38, 0.31, masonry[4]);
      brickFace(bricks, point(u, 0.31), point(v, 0.31), top - 1.38, masonry[4], belt, { offset: u });
      band(a - 0.066, a + 0.066, belt, top - 1.38, 0.38, lintel);
    }
  }
  for (let k = 0; k < 6; k++) {
    const y = shop + 0.24 + k * (floor - 0.58) / 6;
    for (const x of [0, length - 1.12]) band(x, x + 1.12, y, y + 0.28, 0.18, stone);
  }
  course(belt - 0.31, belt, 0.44, lintel);
  eaves(mass, f, top, 1.52);
  if (side) {
    const x = length / 2;
    escapeFlights(mass, f, x, shop, floor);
    const last = shop + 6 * floor + 0.24;
    band(x - 1.98, x + 1.98, last - 0.13, last, 1.41, slate);
    band(x - 1.98, x + 1.98, last + 1, last + 1.08, 1.42, slate, 1.33);
    for (let j = -8; j <= 8; j++) band(x + j * 0.24 - 0.023, x + j * 0.24 + 0.023, last, last + 1, 1.4, slate, 1.35);
  }
}

// The lower frontage has one tall arcade over the shop windows.
// Build the shoulders around each opening, leaving the curved glass
// behind the plane of the stonework.
function arcade(mass, glass, f, top) {
  const { length, rect, band } = f;
  const pitch = (length - 0.64) / 8, radius = pitch * 0.36;
  const spring = top - 2.64;
  for (let j = 0; j < 8; j++) {
    const x = 0.32 + pitch * (j + 0.5);
    lights(glass, f, x - radius, x + radius, shop, spring + radius, 2, bronze, j);
    band(x - radius, x + radius, spring - 0.09, spring, 0.14, bronze);
    for (const d of [-1, 1]) {
      const outer = x + d * pitch / 2;
      const strip = r => rect(Math.min(outer, x + d * r), Math.max(outer, x + d * r), 0.27, 0);
      mass.block(strip(radius), { base: shop, top: spring, tone: precast, edges: false });
      for (let i = 0; i < 8; i++) {
        const a = Math.PI * i / 16, b = Math.PI * (i + 1) / 16;
        mass.loft(strip(radius * Math.cos(a)), strip(radius * Math.cos(b)),
          spring + radius * Math.sin(a), spring + radius * Math.sin(b), precast);
      }
    }
    band(x - pitch / 2, x + pitch / 2, spring + radius, top - 1.38, 0.27, precast);
    band(x - radius - 0.1, x + radius + 0.1, shop, shop + 0.22, 0.41, lintel);
  }
  eaves(mass, f, top, 0.94);
}

export function savoyBlock(mass, bricks, glass, decks, { id, ring, top }) {
  const high = id === 613609605;
  const start = high ? 1 : 6;
  const a = ring[start - 1], b = ring[start], c = ring[start + 1];
  const angle = Math.atan2(c[1] - b[1], c[0] - b[0]) - Math.atan2(b[1] - a[1], b[0] - a[0]);
  const joint = high ? Math.tan(angle / 2) : 0;
  const front = frontage(mass, b, c, joint, 0);
  const side = high && frontage(mass, a, b, 0, joint);
  const base = ring.slice();
  base[start] = front.point(setback * joint, -setback);
  base[start + 1] = front.point(front.length, -setback);
  if (high) base[0] = side.point(0, -setback);
  mass.block(base, { top: shop, tone: recess, edges: false });
  mass.block(ring, { base: shop, top, tone: masonry[4], roof: roofs[1], soffit: true });
  roofSheets(decks, ring, top + 0.025, high ? 0 : start);
  stores(mass, bricks, glass, front, high ? 3 : 4, 1, false);
  if (high) {
    stores(mass, bricks, glass, side, 6, 1, true);
    towerWall(mass, bricks, glass, front, false, top);
    towerWall(mass, bricks, glass, side, true, top);
    plantScreen(mass, decks, side.rect(5, 11.4, -3.36, -7.23), top, 2.45);
    plantScreen(mass, decks, side.rect(22.6, 27.1, -4.1, -7.6), top, 1.73);
  } else {
    arcade(mass, glass, front, top);
    plantScreen(mass, decks, front.rect(5.1, 10.4, -6, -9.48), top, 1.52);
  }

  // Keep the narrow light court and its rear setbacks open.
  around(mass, ring, (f, i) => {
    if (i === start || (high && i === 0)) return;
    const w = f.length;
    brickFace(bricks, f.point(0), f.point(w), top, masonry[4], shop);
    f.band(0, w, top - 0.12, top + 0.32, 0.09, precast, -0.34);
    if (!high) return;
    const count = Math.floor(w / 2.96);
    for (let j = 0; j < count; j++) {
      const x = (j + 0.5) * w / count;
      for (let k = 0; k < 7; k++) {
        const y = shop + k * (top - 1.38 - shop) / 7;
        sash(glass, f, x, 1.22, y + 0.68, y + 2.98, k + j);
      }
    }
  });
}
