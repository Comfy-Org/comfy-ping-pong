import { FRONTAGE as t } from '../materials.js';
import { edgeFrame } from './Frontage.js';
import { face, around, brickFace, sash } from './StreetFront.js';
import { bar, fanlight, roundel } from './NorthTrim.js';
import { tube } from './NauticusSteel.js';
import { roofSheets } from './parts.js';

const red = t.masonry[0];
export const parishId = 407402696;
const entry = 20.4;

// Include the projecting landing and steps in the wall strips, leaving
// the path junction beyond the bottom tread clear.
export function parishFootprint(ring) {
  const { point } = edgeFrame(ring[5], ring[6]);
  return [...ring.slice(0, 6), point(entry - 2), point(entry - 2, 1.88),
    point(entry - 1.48, 1.88), point(entry - 1.48, 3.28),
    point(entry + 1.48, 3.28), point(entry + 1.48, 1.88),
    point(entry + 2, 1.88), point(entry + 2), ...ring.slice(6)];
}

// Lay each slope out from its own eave. The solid underneath carries
// the shadow and closes the soffit between the four masonry walls.
function hip(mass, decks, f, depth, y, rise) {
  const half = depth / 2, run = half + 0.36;
  const eaves = f.rect(-0.36, f.length + 0.36, 0.36, -depth - 0.36);
  const ridge = f.rect(half, f.length - half, -half + 0.04, -half - 0.04);
  mass.loft(eaves, ridge, y, y + rise, t.slate, { cap: true, soffit: true });
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    roofSheets(decks, [eaves[i], eaves[j], ridge[j], ridge[i]], y + 0.018,
      0, 0.82, rise / (i % 2 ? run : run - 0.04), t.silver);
  }
  f.band(half - 0.08, f.length - half + 0.08, y + rise - 0.06, y + rise + 0.09,
    -half + 0.13, t.slate, -half - 0.13);
}

function pediment(mass, f, x, y, w, h, depth, back) {
  const section = r => f.rect(x - r, x + r, depth, back);
  mass.loft(section(w), section(0.012), y, y + h, t.precast, { cap: true });
  for (const side of [-1, 1]) {
    bar(mass, f, x + side * w, y, x, y + h, 0.105, depth + 0.09, t.lintel);
  }
  f.band(x - w, x + w, y - 0.1, y, depth + 0.1, t.lintel, back);
}

function dormer(mass, glass, f, x, seed) {
  // Bury the cheeks and the little ridge in the pitch of the main hip.
  f.band(x - 0.88, x + 0.88, 9.4, 11.52, -0.86, t.lintel, -4.4);
  const front = face(mass, f.point(x - 0.88, -0.86), f.point(x + 0.88, -0.86));
  sash(glass, front, 0.88, 1.14, 10.16, 11.26, seed);
  pediment(mass, f, x, 11.58, 1.02, 0.58, -0.74, -5.1);
}

function portico(mass, f, x) {
  const { band, point, panel } = f;
  band(x - 2, x + 2, 0, 0.94, 1.8, red);
  band(x - 2.08, x + 2.08, 0.94, 1.02, 1.88, t.lintel);
  for (let i = 0; i < 5; i++) {
    const d = 1.88 + i * 0.28;
    band(x - 1.48, x + 1.48, 0, 0.85 - i * 0.17, d + 0.28, t.precast, d);
  }
  panel(x - 1.23, x + 1.23, 1, 4.14, t.lintel, 0.12);
  for (const side of [-1, 1]) {
    const u = x + side * 0.47;
    panel(u - 0.45, u + 0.45, 1.02, 3.86, t.bronze, 0.14);
    panel(u - 0.35, u + 0.35, 2, 3.74, t.lancet, 0.16);
    const a = x + side * 1.63, post = point(a, 1.44);
    band(a - 0.29, a + 0.29, 1.02, 1.26, 1.73, t.lintel, 1.15);
    tube(mass, post, 1.26, post, 4.48, 0.22, t.lintel, 0.18, 12);
    band(a - 0.27, a + 0.27, 4.48, 4.7, 1.71, t.lintel, 1.17);
    const rail = d => point(x + side * 1.39, d);
    for (let i = 0; i < 5; i++) {
      const p = rail(2.02 + i * 0.28);
      tube(mass, p, 0.85 - i * 0.17, p, 1.75 - i * 0.17, 0.03, t.bronze);
    }
    tube(mass, rail(2.02), 1.75, rail(3.14), 1.07, 0.045, t.bronze);
  }
  band(x - 2.12, x + 2.12, 4.7, 5.03, 1.95, t.lintel);
  pediment(mass, f, x, 5.13, 2.24, 1.03, 2.03, 0);
}

function bay(mass, glass, f, x, seed, arched, low = false) {
  f.panel(x - 0.59, x + 0.59, 0.27, 0.8, t.recess, 0.05);
  if (arched) {
    roundel(mass, f, x, 4.24, 0.82, 0.078, t.lintel);
    roundel(mass, f, x, 4.24, 0.7, 0.095, t.lancet);
    fanlight(mass, f, x, 4.24, 0.7, t.lintel);
  }
  for (const sill of low ? [1.82] : [1.82, 6.24]) {
    const head = sill === 1.82 ? 4.24 : 8.42;
    sash(glass, f, x, 1.54, sill, head, seed++, 0.04);
    for (const h of [0.27, 0.78]) {
      const y = sill + (head - sill) * h;
      f.panel(x - 0.74, x + 0.74, y, y + 0.038, t.lintel, 0.14);
    }
    f.band(x - 0.9, x + 0.9, sill - 0.15, sill, 0.22, t.lintel);
    if (!arched || sill > 5) f.band(x - 0.84, x + 0.84, head, head + 0.21, 0.14, t.precast);
  }
}

// The long court elevation has an off-centre porch, fanlights below
// square-headed sashes and a lower return on the back of the hall.
export function parishHall(mass, bricks, decks, { id, ring }, glass) {
  const lodge = id === 407403280;
  if (!lodge && id !== parishId) return false;
  const main = lodge ? ring : ring.slice(4);
  const top = lodge ? 3.18 : 9.36;
  mass.block(ring, { top: lodge ? top : 5.42, tone: red, edges: false, roof: t.slate });
  if (!lodge) {
    mass.block(main, { base: 5.42, top, tone: red, edges: false });
    const wing = face(mass, ring[1], ring[2]);
    wing.band(-0.2, wing.length + 0.2, 5.42, 5.62, 0.23, t.lintel, -3.8);
    wing.band(-0.22, wing.length + 0.22, 5.62, 5.8, 0.25, t.slate, -3.81);
    for (let i = 0; i < 4; i++) bay(mass, glass, wing, (i + 0.5) * wing.length / 4, i, false, true);
  }
  around(mass, ring, (f, i) => {
    const high = !lodge && i < 3 ? 5.42 : top;
    brickFace(bricks, ring[i], ring[(i + 1) % ring.length], high, red);
    f.band(0, f.length, 0.04, 0.23, 0.1, t.precast);
  });
  if (!lodge) brickFace(bricks, ring[0], ring[3], top, red, 5.42, { rise: 5.42 });
  const front = lodge ? 0 : 1;
  around(mass, main, (f, i) => {
    f.band(-0.3, f.length + 0.3, top - 0.28, top, 0.3, t.lintel);
    if (lodge) {
      if (i === front) {
        f.panel(2.55, 4.49, 0.03, 2.58, t.lintel, 0.07);
        f.panel(2.67, 4.37, 0.04, 2.48, t.bronze, 0.1);
        for (const x of [1.32, 5.72]) sash(glass, f, x, 1.09, 0.95, 2.45, i);
      } else {
        sash(glass, f, f.length / 2, 1.16, 0.95, 2.45, i);
      }
      return;
    }
    const count = i % 2 ? 7 : 4;
    const pitch = f.length / count;
    for (let j = 0; j < count; j++) {
      const porch = i === front && j === 5;
      const x = porch ? entry : (j + 0.5) * pitch;
      if (porch) {
        portico(mass, f, x);
        sash(glass, f, x, 1.54, 6.45, 8.42, j);
      } else if (i === 3 && j >= 1 && j <= 5) {
        // Only the upper floor clears the return roof.
        sash(glass, f, x, 1.54, 6.24, 8.42, j);
      } else {
        bay(mass, glass, f, x, i + j, i === front);
      }
      if (i % 2 && j % 2) dormer(mass, glass, f, x, j);
    }
  });
  hip(mass, decks, face(mass, main[front], main[front + 1]), lodge ? 4.66 : 15.84, top, lodge ? 1.48 : 4.72);
  return true;
}
