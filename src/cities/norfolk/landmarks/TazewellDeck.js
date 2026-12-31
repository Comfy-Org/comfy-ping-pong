import { FRONTAGE as t } from '../materials.js';
import { airBank } from './EastRoofs.js';
import { around, brickFace, face, lights } from './StreetFront.js';
import { deckExit, deckRecess, deckStair } from './Tazewell.js';
import { roofSheets } from './parts.js';

// Match the market belt and the three open levels of HarborHeights.
// The construction aerial shows a pale low roof against the tower
// and a higher, narrow return along the service lane. Carry that
// return to the upper court cornice, two more floor pitches above.
const belt = 8.45, pitch = 3.18;
const low = belt + 3 * pitch, high = low + 2 * pitch;
const bays = w => Math.max(1, Math.round(w / 7.65));

// Recess the street panels between the piers. Turn the brick into
// the reveals and stop the dark glass well behind the walking line.
function marketBay(mass, bricks, glass, f, left, right) {
  const { point, band } = f;
  const a = left + 0.61, b = right - 0.61;
  const cut = [point(a), point(a, -0.72), point(b, -0.72), point(b)];
  const back = face(mass, cut[1], cut[2]), w = back.length;
  for (const [p, q] of [[cut[0], cut[1]], [cut[2], cut[3]]]) {
    brickFace(bricks, p, q, 4.93, t.masonry[2], 0, {});
  }
  back.band(0, w, 0, 0.62, 0.12, t.slate);
  back.band(0, w, 0.62, 0.74, 0.21, t.cornice);
  lights(glass, back, 0, w, 0.74, 3.34, 4, t.bronze, 1);
  lights(glass, back, 0, w, 3.34, 4.25, 8, t.bronze, 2);
  for (let i = 1; i < 4; i++) {
    const x = i * w / 4;
    back.band(x - 0.046, x + 0.046, 0.74, 4.25, 0.137, t.slate);
  }
  back.band(0, w, 3.27, 3.4, 0.16, t.bronze);
  // Bevel the last course beside a narrow drain in the brick
  // apron. Keep the joint lines on the centres of the mullions.
  for (let j = 0; j < 4; j++) {
    const l = a + j * w / 4, r = l + w / 4;
    const flag = d => f.rect(l + d, r - d, 0.23 - d, -0.66 + d);
    mass.loft(flag(0.004), flag(0.014), 0, 0.018, t.cornice, { cap: true });
    band(l, r, 0, 0.009, 0.36, t.recess, 0.23);
    for (let k = 0; k < 3; k++) {
      const d = 0.26 + k * 0.044;
      band(l + 0.012, r - 0.012, 0.009, 0.013, d, t.silver, d - 0.019);
    }
  }
  band(a, b, 4.23, 4.93, 0, t.slate, -0.72);
  band(a - 0.17, b + 0.17, 4.41, 4.57, 0.81, t.bronze, -0.22);
  band(a - 0.2, b + 0.2, 4.57, 4.65, 0.86, t.silver);
  for (const u of [a + 0.37, b - 0.37]) {
    const tie = d => f.rect(u - 0.027, u + 0.027, d, d - 0.061);
    mass.loft(tie(0.73), tie(0.16), 4.65, 5.52, t.slate);
    band(u - 0.077, u + 0.077, 5.46, 5.61, 0.17, t.slate);
  }
  brickFace(bricks, point(a), point(b), belt, t.masonry[1], 4.93);
  band(a, b, 4.93, belt, 0, t.precast, -0.72);
  band(a - 0.1, b + 0.1, 4.88, 5.08, 0.17, t.cornice);
  return cut;
}

// Tall blind brick fields face the service lane. The paired louvres
// stand above the masonry plinth, with no fittings out in the alley.
function serviceBay(bricks, f, a, b) {
  const { point, panel, band } = f;
  brickFace(bricks, point(a), point(b), belt, t.masonry[1]);
  band(a, b, 0, 0.61, 0.12, t.slate);
  band(a, b, 0.61, 0.72, 0.16, t.cornice);
  for (const side of [-1, 1]) {
    const mid = (a + b) / 2 + side * 0.98;
    panel(mid - 0.91, mid + 0.91, 4.91, 6.65, t.slate, 0.066);
    for (let i = 0; i < 10; i++) {
      const h = 5 + i * 0.16;
      band(mid - 0.86, mid + 0.86, h, h + 0.067, 0.146, t.bronze, 0.063);
    }
  }
  const mid = (a + b) / 2;
  band(mid - 2.05, mid + 2.05, 4.76, 4.91, 0.19, t.precast);
}

function podium(mass, bricks, glass, ring) {
  const outline = [];
  around(mass, ring, (f, i) => {
    outline.push(ring[i]);
    if (i < 3 || i > 6) return; // party walls
    const { point, length: w, band } = f;
    const count = bays(w), bay = w / count;
    if (i === 6) {
      const entry = deckRecess(point);
      outline.push(...entry);
      mass.block(entry.slice().reverse(), { base: deckStair.head, top: belt, tone: t.precast, soffit: true, edges: false });
      deckExit(mass, glass, f, 3.35);
    }
    for (let j = i === 6 ? 1 : 0; j < count; j++) {
      const a = j * bay, b = a + bay;
      if (i === 6) outline.push(...marketBay(mass, bricks, glass, f, a, b));
      else serviceBay(bricks, f, a, b);
    }
    for (let j = i === 6 ? 1 : 0; j <= count; j++) {
      const x = j * bay, l = Math.max(0, x - 0.5), r = Math.min(w, x + 0.5);
      band(l, r, 0, 0.64, 0.29, t.cornice);
      band(l, r, 0.64, belt, 0.21, t.precast);
      band(l, r, 4.72, 5.08, 0.32, t.lintel);
    }
    band(0, w, belt - 0.49, belt - 0.14, 0.3, t.cornice);
    band(0, w, belt - 0.14, belt, 0.35, t.lintel);
  });
  mass.block(outline, { top: belt, tone: t.precast, edges: false });
}

// Return the beams into the shadow of the deck, with a strip light
// between them. Seat the guard posts on the pale precast sill.
function openBay({ band }, l, r, y, head, depth) {
  const mid = (l + r) / 2;
  band(l, r, y, y + 0.96, 0.106, t.precast, -0.27);
  for (const s of [-1, 1]) {
    const x = mid + s * (r - l) / 4;
    band(x - 0.106, x + 0.106, head - 0.34, head, -0.16, t.roofs[1], -depth);
  }
  band(mid - 0.87, mid + 0.87, head - 0.136, head, -0.68, t.slate, -0.98);
  band(mid - 0.78, mid + 0.78, head - 0.174, head - 0.136, -0.71, t.lintel, -0.95);

  for (let k = 1; k < 4; k++) {
    const x = l + k * (r - l) / 4;
    band(x - 0.042, x + 0.042, y + 0.96, y + 1.63, 0.124, t.slate, 0.04);
  }
  for (const h of [1.16, 1.39]) band(l, r, y + h, y + h + 0.048, 0.148, t.silver, 0.086);
}

// Cut a continuous recess through each bank of openings. Splaying
// the back corners keeps adjacent runs apart at the lane chamfer.
function openings(mass, f, base, floors, stair) {
  const { point, length: w, band } = f;
  const count = bays(w), bay = w / count, first = stair ? 1 : 0;
  const l = first * bay + 0.31, r = w - 0.31;
  const depth = Math.min(2.8, (r - l) * 0.36);
  const cut = [point(l), point(l + depth, -depth), point(r - depth, -depth), point(r)];
  const slab = cut.slice().reverse();
  for (let j = 0; j < floors; j++) {
    const y = base + j * pitch, head = y + pitch - 0.34;
    mass.block(slab, { base: y, top: y + 0.12, tone: t.slate, edges: false });
    mass.block(slab, { base: head, top: y + pitch, tone: t.cornice, soffit: true, edges: false });
    for (let k = first; k < count; k++) {
      const a = k * bay + 0.31, b = (k + 1) * bay - 0.31;
      openBay(f, a, b, y, head, depth);
      band(a, b, y + 0.9, y + 0.98, 0.18, t.lintel);
    }
    band(first * bay, w, head, head + 0.27, 0.22, t.precast);
    band(first * bay, w, head + 0.27, head + 0.34, 0.236, t.cornice);
  }
  for (let j = first; j <= count; j++) {
    const x = j * bay;
    band(Math.max(0, x - 0.31), Math.min(w, x + 0.31), base, base + floors * pitch, 0.26, t.precast, -0.86);
  }
  return cut;
}

function tier(mass, ring, base, floors, street, exposed) {
  const outline = [], top = base + floors * pitch;
  around(mass, ring, (f, i) => {
    outline.push(ring[i]);
    if (!exposed.includes(i)) return;
    outline.push(...openings(mass, f, base, floors, i === street));
  });
  mass.block(outline, { base, top, tone: t.recess, roof: t.precast, edges: false });
}

// Carry the existing recessed stair doors and mullions up through the
// higher wing. Use the same landings as the horizontal concrete bands.
function stair(glass, f) {
  const { left, right } = deckStair;
  const { point, band } = f;
  const levels = [3.35, 5.9, belt, belt + pitch, belt + 2 * pitch, low, low + pitch, high];
  for (let i = 1; i < levels.length; i++) {
    const y = levels[i - 1], head = levels[i];
    glass.panel(point(left), point(right), y + 0.05, head - 0.2, t.windows[0], 0.35, t.sky);
    for (let j = 1; j < 3; j++) {
      const x = left + j * (right - left) / 3 - 0.045;
      band(x - 0.055, x + 0.055, y, head, 0.407, t.silver, 0.31);
    }
    band(left, right, y + 0.98, y + 1.06, 0.421, t.silver, 0.33);
    band(left, right, head - 0.22, head + 0.05, 0.46, t.slate);
  }
  for (const x of [0.1, right]) band(x, x + 0.26, 0, high + 0.44, 0.46, t.cornice);
  band(0, right + 0.36, high, high + 0.54, 0.53, t.lintel, -0.36);
}

function coping(f, top, start = 0) {
  f.band(start, f.length, top, top + 0.36, 0.16, t.precast, -0.32);
  f.band(start, f.length, top + 0.36, top + 0.46, 0.23, t.lintel, -0.38);
}

// Pale roof over the three wider floors. Follow the return at the
// party wall and divide the membrane at the two lines of drains.
function lowerRoof(mass, decks, front, ring, wing) {
  const plan = [wing[3], ring[7], ...ring.slice(0, 4), wing[4]];
  roofSheets(decks, plan, low + 0.024, 0, 2.35);
  for (const x of [19.64, 30.48]) {
    front.band(x - 0.048, x + 0.048, low + 0.025, low + 0.044, -0.28, t.cornice, -39.5);
    for (const z of [9.8, 29.6]) {
      front.band(x - 0.29, x + 0.29, low + 0.044, low + 0.1, 0.29 - z, t.slate, -0.29 - z);
      for (let j = -2; j <= 2; j++) {
        const u = x + j * 0.09;
        front.band(u - 0.02, u + 0.02, low + 0.1, low + 0.13, 0.26 - z, t.silver, -0.26 - z);
      }
    }
  }
}

export function tazewellDeck(mass, bricks, glass, decks, ring) {
  const front = face(mass, ring[6], ring[7]);
  const span = 2 * front.length / bays(front.length);
  // Intersect the second pier line with the angled back wall.
  const back = face(mass, ring[4], ring[3]);
  const [x, z] = ring[6], [u, v] = ring[7];
  const across = ([a, b]) => ((a - x) * (u - x) + (b - z) * (v - z)) / front.length;
  const run = (span - across(ring[4])) / (across(ring[3]) - across(ring[4]));
  const wing = [ring[4], ring[5], ring[6], front.point(span), back.point(run * back.length)];
  podium(mass, bricks, glass, ring);
  tier(mass, ring, belt, 3, 6, [3, 4, 5, 6]);
  tier(mass, wing, low, 2, 2, [0, 1, 2, 3, 4]);
  lowerRoof(mass, decks, front, ring, wing);
  coping(front, low, span);
  coping(face(mass, ring[3], wing[4]), low);
  around(mass, wing, f => coping(f, high));
  stair(glass, front);
  roofSheets(decks, wing, high + 0.024, 2);
  airBank(mass, front, span / 2, 21.5, high, 3);
  airBank(mass, front, span / 2, 26, high, 3);
  const hood = front.rect(0.69, 7.14, -0.76, -9.1);
  mass.block(hood, { base: high, top: high + 2.7, tone: t.precast, edges: false });
  around(mass, hood, f => {
    const x = f.length / 2;
    f.panel(x - 1.42, x + 1.42, high + 0.78, high + 2.26, t.slate, 0.036);
    for (let i = 0; i < 8; i++) {
      const y = high + 0.86 + i * 0.17;
      f.band(x - 1.34, x + 1.34, y, y + 0.084, 0.135, t.cornice);
    }
    f.band(0, f.length, high + 2.55, high + 2.81, 0.18, t.cornice, -0.21);
    f.band(0, f.length, high + 2.81, high + 2.9, 0.24, t.lintel, -0.29);
  });
  roofSheets(decks, hood, high + 2.725, 0);
}
