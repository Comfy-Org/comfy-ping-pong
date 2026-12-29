import { FRONTAGE } from '../materials.js';
import { face, around, brickFace, lights, sash } from './StreetFront.js';
import { edgeFrame } from './Frontage.js';
import { roofSheets } from './parts.js';
import { doors } from './NorthTrim.js';
import { escapeFlights } from './GranbyFreemason.js';
import { plantScreen } from './GranbyRow.js';

const { masonry, stone, lintel, precast, cornice, bronze, slate, roofs, recess } = FRONTAGE;
const shop = 5.58, setback = 0.84, reveal = 0.34;
const shopPier = 0.84;

// The second shop in each row opens directly onto the Granby walk.
export function savoyEntrance({ id, ring }) {
  const high = id === 613609605, i = high ? 1 : 6;
  const { length, point } = edgeFrame(ring[i], ring[i + 1]);
  const pitch = (length - shopPier) / (high ? 3 : 4);
  return { width: pitch - shopPier, sill: d => point(1.5 * pitch + shopPier / 2 - d, -setback) };
}

// Granby and City Hall meet at an acute angle. Carry the setback of
// the shops and the projecting courses to the same mitre at each level.
function frontage(mass, a, b, left, right) {
  const f = face(mass, a, b);
  const { point, length } = f;
  const profile = (out, back, a = 0, b = length) => {
    const start = d => point(a === 0 ? -left * d : a, d);
    const end = d => point(b === length ? length + right * d : b, d);
    return [start(out), end(out), end(back), start(back)];
  };
  const course = (y, h, out, tone, back = -0.42) =>
    mass.block(profile(out, back), { base: y, top: h, tone, edges: false, soffit: true });
  return { ...f, profile, course };
}

// Leave the piers on the survey line. The darker brick under the
// display windows turns back to the bronze frame at each door.
function stores(mass, bricks, glass, f, count, entry, side) {
  const { length, point, band, course } = f;
  const pier = side ? 1.24 : shopPier, pitch = (length - pier) / count;
  const display = face(mass, point(0, -0.21), point(length, -0.21));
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
      lights(glass, display, l, r, y, 3.05, 3, bronze, j);
    } else {
      // Splay both showcases back to a double door beneath a single
      // continuous row of transoms. Keep the entire recess on the lot.
      const x = (l + r) / 2, half = (r - l) / 4;
      lights(glass, frame, x - half, x + half, y, 3.05, 2, bronze, j);
      doors(frame, x, half, bronze, 2.64);
      for (const [a, b] of [[display.point(l), frame.point(x - half)], [frame.point(x + half), display.point(r)]]) {
        const cheek = face(mass, a, b);
        lights(glass, cheek, 0, cheek.length, y, 3.05, 1, bronze, j);
      }
    }
    band(l, r, 3.05, 3.28, 0.08, bronze, -setback);
    lights(glass, display, l, r, 3.28, shop - 0.53, door ? 4 : 3, bronze, j);
  }
  course(shop - 0.53, shop - 0.25, 0.19, cornice, -setback);
  course(shop - 0.25, shop, 0.43, lintel, -setback);
  if (side) band(entry * pitch - 0.15, (entry + 1) * pitch + pier + 0.15, 3.01, 3.25, 1.88, slate);
}

// A deep, bracketed cornice, with its soffit visible all the way
// around the corner. The shorter shop roof has the same profile.
function eaves(mass, f, top, reach) {
  const { rect, course, profile, length } = f;
  course(top - 1.38, top - 1.17, reach * 0.38, lintel);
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
  course(top + 0.06, top + 0.32, 0.12, precast, -0.62);
}

// The Granby pairs and the ends of the long elevation sit between
// continuous buff piers. Keep the central fire escape on the wall line.
function towerWall(mass, bricks, glass, f, side, top) {
  const { length, point, band, course } = f;
  const attic = top - 1.38, floor = (attic - shop) / 7, belt = shop + floor;
  const bays = side ? 5 : 3, pitch = (length - 1.06) / bays;
  const frame = face(mass, point(0, -reveal), point(length, -reveal));
  const half = 1.42;
  let start = 0;
  for (let j = 0; j <= bays; j++) {
    const x = 0.53 + pitch * (j + 0.5);
    const paired = side && j > 0 && j < bays - 1;
    const l = j === bays ? length : x - (paired ? 1.65 : half);
    const r = 2 * x - l;

    // Whole masonry piers between openings, with flared stone
    // capitals supporting the projecting cornice above the glass.
    const pier = (out, back) => f.profile(out, back, start, l);
    mass.block(pier(0.06, -reveal), { base: shop, top: belt, tone: cornice, edges: false });
    const courseHeight = (floor - 0.3) / 6;
    for (let k = 0; k < 6; k++) {
      const base = shop + k * courseHeight;
      mass.block(pier(0.16, 0.06), { base, top: base + courseHeight - 0.04, tone: precast, edges: false, soffit: true });
    }
    const depth = side && j >= 2 && j <= 3 ? 0 : 0.28;
    const shaft = pier(depth, -reveal);
    mass.block(shaft, { base: belt, top: attic, tone: masonry[4], edges: false });
    brickFace(bricks, shaft[0], shaft[1], attic, masonry[4], belt, { offset: start });
    const crown = f.profile(0.52, 0, Math.max(0, start - 0.14), Math.min(length, l + 0.14));
    mass.loft(pier(depth + 0.04, 0), crown, attic - 0.47, attic, lintel, { soffit: true });
    if (j === bays) break;
    start = r;

    if (paired) {
      band(l, r, shop, attic, 0, masonry[4], -reveal);
      brickFace(bricks, point(l), point(r), attic, masonry[4], shop, { offset: l });
      for (let k = 0; k < 7; k++) {
        const y = shop + k * floor;
        for (const d of [-1, 1]) sash(glass, f, x + d * 0.98, 1.18, y + 0.6, y + floor - 0.57, k + j);
        band(l, r, y + 0.39, y + 0.54, 0.19, lintel);
      }
      continue;
    }

    for (const t of [l, r]) band(t - 0.065, t + 0.065, belt, attic, 0.35, lintel, -reveal);
    for (let k = 0; k < 7; k++) {
      const y = shop + k * floor;
      lights(glass, frame, l, r, y + 0.55, y + floor - 0.55, 2, bronze, j + k);
      frame.band(l, r, y + 1.83, y + 1.92, 0.13, bronze);
      frame.band(x - 0.07, x + 0.07, y + 0.55, y + floor - 0.55, 0.16, bronze);
      // A dark reveal surrounds each inset field of warm brick.
      const low = k > 1 ? y - 0.55 : y;
      band(l, r, low, y + 0.4, -0.19, k > 1 ? recess : precast, -reveal);
      if (k > 1) {
        band(l + 0.14, r - 0.14, low + 0.09, y + 0.31, -0.08, masonry[1], -0.19);
        brickFace(bricks, point(l + 0.14, -0.08), point(r - 0.14, -0.08),
          y + 0.31, masonry[1], low + 0.09, { rise: low + 0.09 });
      }
      band(l, r, y + 0.4, y + 0.55, 0.1, lintel, -reveal);
    }
    for (const h of [belt, attic]) band(l, r, h - 0.55, h, -0.11, cornice, -reveal);
  }
  course(belt - 0.33, belt, 0.52, lintel);
  course(belt, belt + 0.24, 0.36, precast);
  eaves(mass, f, top, 1.82);
  if (side) {
    const x = length / 2;
    escapeFlights(mass, f, x, shop, floor);
    const last = shop + 6 * floor + 0.24;
    band(x - 1.98, x + 1.98, last - 0.13, last, 1.41, slate);
    band(x - 1.98, x + 1.98, last + 1, last + 1.08, 1.42, slate, 1.33);
    for (let j = -8; j <= 8; j++) band(x + j * 0.24 - 0.023, x + j * 0.24 + 0.023, last, last + 1, 1.4, slate, 1.35);
  }
}

// Cut each round head through the full depth of the shop parapet.
// Section both concentric curves at the same heights so the stone
// surrounds meet the haunches without flat strips across the glass.
function arcade(mass, glass, f, top) {
  const { length, rect, band, point } = f;
  const pitch = (length - 0.64) / 8, radius = pitch * 0.36;
  const spring = top - 2.64, outer = radius + 0.16;
  const frame = face(mass, point(0, -reveal), point(length, -reveal));
  for (let j = 0; j < 8; j++) {
    const x = 0.32 + pitch * (j + 0.5);
    lights(glass, frame, x - radius, x + radius, shop, spring + radius, 2, bronze, j);
    frame.band(x - radius, x + radius, spring - 0.09, spring, 0.14, bronze);
    for (const d of [-1, 1]) {
      const strip = (a, b, depth) => d < 0
        ? rect(x - b, x - a, depth, -reveal)
        : rect(x + a, x + b, depth, -reveal);
      const jamb = strip(radius, pitch / 2, 0.18);
      mass.block(jamb, { base: shop, top: spring, tone: precast, edges: false });
      mass.block(strip(radius - 0.05, pitch / 2, 0.33), {
        base: spring - 0.17, top: spring, tone: lintel, edges: false, soffit: true,
      });
      const section = h => {
        const cut = r => Math.sqrt(Math.max(0, r * r - h * h));
        return [strip(cut(radius), cut(outer), 0.32), strip(cut(outer), pitch / 2, 0.18)];
      };
      let prev = section(0), y = spring;
      for (let i = 1; i <= 10; i++) {
        const h = i <= 8 ? radius * Math.sin(i * Math.PI / 16) : radius + (outer - radius) * (i - 8) / 2;
        const next = section(h);
        mass.loft(prev[0], next[0], y, spring + h, lintel);
        mass.loft(prev[1], next[1], y, spring + h, precast);
        prev = next;
        y = spring + h;
      }
    }
    band(x - radius - 0.1, x + radius + 0.1, shop, shop + 0.22, 0.41, lintel, -reveal);
  }
  for (const a of [0, length - 0.32]) band(a, a + 0.32, shop, spring + outer, 0.18, precast, -reveal);
  f.course(spring + outer, top - 1.38, 0.18, precast);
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
  const shell = depth => {
    const plan = ring.slice();
    plan[start] = front.point(depth * joint, -depth);
    plan[start + 1] = front.point(front.length, -depth);
    if (high) plan[0] = side.point(0, -depth);
    return plan;
  };
  const upper = shell(reveal);
  const roof = high ? top : top - 1.38;
  mass.block(shell(setback), { top: shop, tone: recess, edges: false });
  mass.block(upper, { base: shop, top: roof, tone: masonry[4], roof: roofs[1], soffit: true });
  roofSheets(decks, upper, roof + 0.025, high ? 0 : start);
  stores(mass, bricks, glass, front, high ? 3 : 4, 1, false);
  if (high) {
    stores(mass, bricks, glass, side, 6, 1, true);
    towerWall(mass, bricks, glass, front, false, top);
    towerWall(mass, bricks, glass, side, true, top);
    plantScreen(mass, decks, side.rect(5, 11.4, -3.36, -7.23), top, 2.45);
    plantScreen(mass, decks, side.rect(22.6, 27.1, -4.1, -7.6), top, 1.73);
  } else {
    // Short raised street bay above the lower rear roof.
    const head = front.rect(0, front.length, -reveal, -4.6);
    mass.block(head, { base: roof, top, tone: masonry[4], roof: roofs[1], edges: false });
    roofSheets(decks, head, top + 0.025, 0);
    arcade(mass, glass, front, top);
    plantScreen(mass, decks, front.rect(5.1, 10.4, -6, -9.48), roof, 1.52);
  }

  // Keep the narrow light court and its rear setbacks open.
  around(mass, upper, (f, i) => {
    if (i === start || (high && i === 0)) return;
    const w = f.length;
    brickFace(bricks, f.point(0), f.point(w), roof, masonry[4], shop);
    f.band(0, w, roof - 0.12, roof + 0.32, 0.09, precast, -0.34);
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
