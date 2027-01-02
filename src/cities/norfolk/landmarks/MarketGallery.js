import { FRONTAGE as t, leafTints } from '../materials.js';
import { around, face, brickFace, lights } from './StreetFront.js';
import { tube } from './NauticusSteel.js';
import { plantedEdge, riverFascia, riverSteps, riverWindows } from './MarketRiverSteps.js';
import { eastCourtStart } from './MarketWings.js';
import { STREET } from './Podium.js';

const terrace = 0.96, deck = 4.94;

// The lower dining court is cut out of the building. Translate the
// whole folded wall together so the short returns beside the centre
// hall keep their length. The upper windows span the projecting wings.
export function riverSetback({ ring }, lower) {
  const [[x, z], [u, v]] = ring([[0, 0], [0, -4.58]]);
  return lower.map((p, i) => i >= 9 && i <= 19 ? [p[0] + u - x, p[1] + v - z] : p);
}

// The centre court has two long planted retaining walls. Turn the
// coping back along the stairs, entirely inside the raised platform.
function terraceWall(mass, f, l, r) {
  const { band, rect } = f;
  const cheek = l === 0 ? r - 0.28 : l;
  band(l, r, terrace, 1.72, -0.04, t.precast, -1.18);
  band(l, r, 0.11, 1.72, 0.016, t.lintel, -0.06);
  band(l, r, 1.72, 1.84, 0.035, t.cornice, -1.23);
  band(cheek, cheek + 0.28, terrace, 1.72, -1.18, t.precast, -2.24);
  band(cheek, cheek + 0.28, 1.72, 1.84, -1.23, t.cornice, -2.28);
  band(l + 0.18, r - 0.18, 1.84, 1.87, -0.15, t.bronze, -1.08);
  // Stagger the pointed clumps across the bed. Keep their tips
  // behind the rail line and clear of the steps at either end.
  const n = Math.floor((r - l - 0.6) / 0.34);
  for (let i = 0; i < n; i++) {
    const u = l + 0.3 + (i + 0.5) * (r - l - 0.6) / n;
    for (const side of [-1, 1]) {
      const tip = u + side * (i % 3 ? 0.14 : 0.24);
      const d = -0.61 + side * 0.27;
      const h = 2.15 + ((i * 5 + side + 1) % 7) * 0.044;
      mass.loft(rect(u - 0.24, u + 0.24, d + 0.28, d - 0.28),
        rect(tip - 0.047, tip + 0.047, d + 0.09, d - 0.09), 1.86, h,
        leafTints[(i + side + 1) % 4], { cap: true });
    }
  }
}

// Low cast panels wrap the west dining deck. The bed fits between
// the outer face and the brick piers, returning along the stair cheeks.
function westWall(mass, { band, rect, length }, l, r) {
  band(l, r, 0.06, 1.41, 0.018, t.cornice, -0.36);
  const panels = Math.ceil((r - l) / 1.68);
  for (let i = 0; i < panels; i++) {
    const a = l + i * (r - l) / panels, b = l + (i + 1) * (r - l) / panels;
    band(a + 0.012, b - 0.012, 0.13, 1.39, 0.05, t.lintel, 0.016);
  }
  band(l, r, 1.41, 1.5, 0.064, t.precast, -0.4);
  if (l > 0 || r < length) {
    const end = l > 0 ? l : r - 0.22;
    band(end, end + 0.22, terrace, 1.49, -0.4, t.lintel, -1.84);
  }
  const n = panels * 3;
  for (let j = 0; j < n; j++) {
    const a = l + 0.19 + j * (r - l - 0.38) / n, b = a + (r - l - 0.38) / n;
    mass.loft(rect(a - 0.04, b + 0.04, -0.07, -0.39), rect(a, b, -0.11, -0.36),
      1.49, 1.76 + (j * 3 % 5) * 0.026, leafTints[j % 3], { cap: true });
  }
}

// Clipped terrace faces share end cuts. Break the retaining wall
// around the stairs, keeping even the bottom riser behind the quay.
function platform(mass, bricks, f, backA, backB, opening, i) {
  const { length: w, band, point } = f;
  const sections = opening ? [[0, (w - opening) / 2], [(w + opening) / 2, w]] : [[0, w]];
  for (const [l, r] of sections) {
    const ring = [point(l), point(r), r === w ? backB : point(r, -6),
      l === 0 ? backA : point(l, -6)];
    mass.block(ring, { top: terrace, tone: t.cornice, roof: t.stone, edges: false });
    if (i === 11) {
      plantedEdge(mass, f, l, r, terrace);
      continue;
    }
    if (i === 13) {
      terraceWall(mass, f, l, r);
      continue;
    }
    if (i >= 15 && i <= 17) {
      westWall(mass, f, l, r);
      continue;
    }
    brickFace(bricks, point(l), point(r), 0.79, t.masonry[0], 0.18, { offset: l });
    band(l, r, 0.78, terrace, 0.055, t.lintel);
    if (r - l < 3) continue;
    const n = Math.ceil((r - l) / 1.6);
    for (let j = 0; j <= n; j++) {
      const u = l + 0.1 + j * (r - l - 0.2) / n;
      band(u - 0.04, u + 0.04, terrace, terrace + 1.06, -0.12, t.slate, -0.21);
    }
    for (const y of [1.16, 1.55, 1.94]) band(l, r, y, y + 0.066, -0.11, t.slate, -0.22);
  }
  if (!opening) return;
  const a = sections[0][1], b = sections[1][0];
  for (let j = 0; j < 6; j++) {
    const y = terrace * (j + 1) / 6;
    band(a, b, 0, y, -j * 0.36, t.cornice, j === 5 ? -6 : -(j + 1) * 0.36);
    band(a, b, y - 0.05, y, -j * 0.36 + 0.032, t.lintel, -j * 0.36);
  }
  for (const u of [a + 0.15, b - 0.15]) {
    for (const j of [0, 5]) {
      const p = point(u, -0.13 - j * 0.36), y = terrace * (j + 1) / 6;
      tube(mass, p, y, p, y + 0.95, 0.038, t.slate);
    }
    tube(mass, point(u, -0.13), 1.11, point(u, -1.93), 1.91, 0.04, t.slate);
  }
}

function galleryWall(bricks, glass, f, n) {
  const { length: w, point, band } = f;
  const bottom = terrace, top = 4.45;
  const pitch = w / n;
  brickFace(bricks, point(0), point(w), top, t.masonry[1], bottom);
  for (let i = 0; i < n; i++) {
    const a = i * pitch, b = a + pitch, mid = (a + b) / 2;
    const entry = i === Math.floor(n / 2);
    const sill = entry ? bottom + 0.03 : bottom + 0.62;
    const panes = pitch > 4.5 ? 4 : 2;
    lights(glass, f, a + 0.3, b - 0.3, sill, top - 0.39, panes, t.slate, i);
    const transom = terrace + 2.54;
    band(a + 0.3, b - 0.3, transom, transom + 0.105, 0.17, t.slate);
    if (entry) {
      const half = (pitch - 0.6) / panes;
      band(mid - half, mid + half, sill, sill + 0.2, 0.15, t.slate);
      band(mid - half, mid + half, sill + 0.94, sill + 1.03, 0.16, t.silver);
      band(mid - 0.05, mid + 0.05, sill, transom, 0.13, t.slate);
    } else band(a + 0.22, b - 0.22, sill - 0.17, sill, 0.24, t.lintel);
    if (i) band(a - 0.19, a + 0.19, bottom, top, 0.23, t.bronze);
  }
  band(0, w, top - 0.32, top - 0.16, 0.28, t.slate);
}

// Both dining courts have the same stair width, landing and rise.
function courtStair(mass, front, left, right, back) {
  const { band, point } = front;
  // Splay the opening towards the approach. Keep a level landing
  // between the last nosing and the bank of doors at the back.
  const mid = (left + right) / 2, half = 2.68;
  for (const [l, r] of [[left, mid - half], [mid + half, right]]) {
    band(l, r, 0, terrace, 0, t.cornice, back);
    plantedEdge(mass, front, l, r, terrace);
    const u = l === left ? r - 0.16 : l + 0.16;
    band(u - 0.16, u + 0.16, terrace, 1.56, -0.94, t.precast, -2.48);
    band(u - 0.19, u + 0.19, 1.56, 1.67, -0.98, t.lintel, -2.52);
  }
  const steps = 6, tread = 0.39;
  for (let i = 0; i < steps; i++) {
    const y = terrace * (i + 1) / steps, d = -i * tread;
    const w = half - i * 0.092, run = i === steps - 1 ? back : d - tread;
    band(mid - half, mid + half, 0, y, d, t.cornice, run);
    band(mid - w, mid + w, y - 0.055, y, d + 0.026, t.lintel, d);
    if (i && i < steps - 1) {
      band(mid - half, mid - w, y, terrace, d, t.precast, run);
      band(mid + w, mid + half, y, terrace, d, t.precast, run);
    }
  }
  for (const u of [mid - 2.16, mid, mid + 2.16]) {
    const rail = i => point(u, -0.17 - i * tread);
    const height = i => 0.93 + (i + 1) * terrace / steps;
    for (const i of [0, 3, 5]) tube(mass, rail(i), height(i) - 0.94, rail(i), height(i), 0.038, t.slate);
    tube(mass, rail(0), height(0), rail(5), height(5), 0.044, t.slate);
    tube(mass, rail(5), height(5), rail(6), height(5), 0.044, t.slate);
  }
}

// Return the dining gallery along the east walk. The stair is cut
// into the market, keeping the full approach clear at the bottom tread.
export const eastStair = eastCourtStart + 5.8;

export function eastCourt(mass, bricks, glass, shadows, plan, base, lip) {
  const front = face(mass, plan[8], plan[9]);
  const { point, rect, band, length } = front;
  const left = eastCourtStart, right = eastStair + 5.8, back = -5.46;
  const start = point(left, -1.14), a = point(left, back), b = point(right, back);
  galleryWall(bricks, glass, face(mass, a, b), 3);
  for (const [l, r] of [[start, a], [b, base[9]]]) {
    brickFace(bricks, l, r, 4.45, t.masonry[1], terrace, { rise: terrace });
  }
  courtStair(mass, front, left, right, back);
  // Close the wedge between the straight court and the angled
  // river arcade. Their decks meet along the same mitre at both levels.
  mass.block([point(right), plan[9], base[9], b], {
    top: terrace, tone: t.cornice, roof: t.stone, edges: false,
  });
  plantedEdge(mass, front, right, length, terrace);
  riverWindows(mass, glass, face(mass, point(left, -0.69), point(length - 0.29, -0.69)), deck, 3, 1);
  const edge = [point(left), point(left, 1.36), point(left + 2.5, 2.8),
    point(right, 2.8), lip[9]];
  mass.block([...edge, plan[9]], { base: 4.47, top: deck, tone: t.precast,
    roof: t.stone, edges: false, soffit: true });
  for (let i = 1; i < edge.length; i++) riverFascia(glass, face(mass, edge[i - 1], edge[i]), deck);
  // Spring the steel outriggers from the planted cheeks of the stair.
  for (const u of [left + 2.7, right - 2.7, length - 1.72]) {
    const reach = u > right ? 1.48 : 2.68;
    band(u - 0.22, u + 0.22, terrace, 4.47, -1.04, t.slate, -1.5);
    band(u - 0.15, u + 0.15, 4.12, 4.47, reach, t.bronze, u > right ? -1.52 : back);
    tube(mass, point(u, -1.13), 2.69, point(u, reach - 0.31), 4.18, 0.087, t.slate);
  }
  const shade = d => rect(left + 1 - d, length + d, 2.41 + d, -0.4 - d);
  shadows.patch(0, STREET, 0, 0, [[shade(0), 0.32], [shade(0.82), 0.13], [shade(1.62), 0]]);
  return [...base.slice(0, 9), start, a, b, ...base.slice(9)];
}

// Behind the west balcony the restaurant is a full bay deeper than
// the adjoining shops. Cut the hall back to the same line as its
// windows, keeping the broad flight and both beds inside the wall line.
export function westCourt(mass, bricks, glass, plan, lower) {
  const front = face(mass, plan[19], plan[0]);
  const { point } = front;
  const left = 6, right = 17.6, back = -5.46;
  const a = point(left, back), b = point(right, back), end = point(right, -1.14);
  galleryWall(bricks, glass, face(mass, a, b), 3);
  for (const [start, finish] of [[lower[19], a], [b, end]]) {
    brickFace(bricks, start, finish, 4.45, t.masonry[1], terrace, { rise: terrace });
  }
  mass.block([point(0), point(left), a, lower[19]], {
    top: terrace, tone: t.cornice, roof: t.stone, edges: false,
  });
  plantedEdge(mass, front, 0, left, terrace);
  courtStair(mass, front, left, right, back);
  // The pale gallery frame turns at the hip and stops at the taller
  // brick jamb. The public path continues below the cantilever.
  riverWindows(mass, glass, face(mass, point(0, -0.69), point(right, -0.69)), deck, 3, 1);
  return [...lower, a, b, end];
}

// Project the pale brick piers from the two recessed window lines.
// The lower doors are at the back of the arcade. The upper ones open
// directly onto the balcony, on the same axes as the hanging frames.
function courtWall(mass, bricks, glass, f, high, count) {
  const { length, point, rect, band } = f;
  const pitch = length / count, base = high ? deck : terrace;
  const top = high ? 9.94 : 4.45, head = high ? 8.98 : 4.12;
  const transom = base + 2.43, depth = high ? 0.62 : 0.48;
  band(0, length, head, top, depth - 0.06, high ? t.lintel : t.slate, -0.04);
  for (let i = 0; i <= count; i++) {
    const x = i * pitch;
    const pier = rect(Math.max(0, x - 0.43), Math.min(length, x + 0.43), depth, -0.06);
    mass.block(pier, { base, top, tone: t.masonry[4], edges: false });
    around(mass, pier, (wall, side) => {
      if (side !== 2) brickFace(bricks, wall.point(0), wall.point(wall.length), top,
        t.masonry[4], base, { rise: base, offset: x });
    });
    if (i === count) break;
    const l = x + 0.43, r = x + pitch - 0.43, mid = (l + r) / 2;
    lights(glass, f, l, r, base + 0.04, head, 4, t.slate, i);
    band(l, r, transom, transom + 0.14, 0.17, t.slate);
    for (const u of [mid - (r - l) / 4, mid, mid + (r - l) / 4]) {
      band(u - 0.056, u + 0.056, base, head, 0.17, t.slate);
    }
    band(l, r, base, base + 0.16, 0.16, t.bronze);
    band(mid - (r - l) / 4, mid + (r - l) / 4, base + 0.94, base + 1.03, 0.21, t.silver);
  }
}

// The river terrace steps forward over the centre stair. The long
// sides splay into the two hips, with a deeper, square-ended landing
// above the doors. All the bearing piers sit back on the raised court.
export function riverTerrace(mass, bricks, shadows, plan, lip) {
  const { point, band, rect, length } = face(mass, plan[13], plan[14]);
  const x = length / 2;
  const edge = [lip[12], point(x - 12.7, 5.28), point(x - 7.3, 5.28),
    point(x - 5.6, 6.7), point(x + 5.6, 6.7), point(x + 7.3, 5.28), point(x + 12.7, 5.28), lip[15]];
  const outline = [...edge, ...plan.slice(12, 16).reverse()];
  mass.block(outline, { base: 4.42, top: deck, tone: t.lintel, roof: t.stone, edges: false, soffit: true });
  for (let i = 1; i < edge.length; i++) {
    const f = face(mass, edge[i - 1], edge[i]);
    const w = f.length, n = Math.ceil(w / 1.62);
    f.band(0, w, 4.41, 4.53, 0.06, t.slate, -0.13);
    f.band(0, w, deck, deck + 0.13, 0, t.silver, -0.12);
    f.band(0, w, 6, 6.08, 0, t.bronze, -0.11);
    f.band(0, w, 5.5, 5.54, -0.02, t.silver, -0.08);
    for (let k = 0; k < n; k++) {
      const u = k * w / n;
      f.band(u - 0.04, u + 0.04, deck, 6.02, 0, t.slate, -0.1);
    }
  }
  // The posts line up with the brick jambs. Tie the stepped deck
  // back to the steel lintel, leaving the whole stair clear below.
  for (const side of [-1, 1]) {
    // Open steel shade frames project from the two outer bays.
    // Hang them from the balcony posts so the walk needs no footings.
    const left = x + side * 8 - 2.89, right = left + 5.78;
    band(left, right, 4.03, 4.39, 9.18, t.slate, 8.95);
    for (let j = 1; j < 12; j++) {
      const u = left + (right - left) * j / 12;
      band(u - 0.055, u + 0.055, 4.18, 4.37, 8.95, t.bronze, 5.03);
    }
    const awning = d => rect(left - d, right + d, 9 + d, 5.18 - d);
    shadows.patch(0, STREET, 0, 0, [[awning(0), 0.17], [awning(1.12), 0]]);
    for (const d of [5.33, 10.67]) {
      const u = x + side * d, reach = d < 6 ? 6.48 : 5.1;
      const pier = rect(u - 0.48, u + 0.48, -0.32, -1.36);
      mass.block(pier, { base: terrace, top: 4.45, tone: t.stone, edges: false });
      around(mass, pier, f => brickFace(bricks, f.point(0), f.point(f.length),
        4.42, t.masonry[4], terrace, { rise: terrace }));
      band(u - 0.16, u + 0.16, 4.08, 4.43, 9.04, t.slate, -1.36);
      tube(mass, point(u, reach), 6.95, point(u, 8.98), 4.37, 0.06, t.slate);
      band(u - 0.12, u + 0.12, deck, 9.64, 0.18, t.slate, -0.74);
      band(u - 0.12, u + 0.12, 9.1, 9.35, reach, t.slate, 0.13);
      band(u - 0.1, u + 0.1, deck, 9.12, reach, t.slate, reach - 0.2);
      tube(mass, point(u, reach - 0.12), 9.12, point(u, 0.1), 7.03, 0.055, t.slate);
    }
  }
  band(x - 5.54, x + 5.54, 4.06, 4.44, 6.58, t.bronze, 6.25);
  for (let j = -5; j <= 5; j++) {
    band(x + j - 0.065, x + j + 0.065, 4.24, 4.43, 6.25, t.bronze, -0.12);
  }
  // Continue the stair bay out to the tie rods. The pale folded
  // returns meet the open shade frames, with a recessed ceiling
  // between the existing beams and a dark nosing above the steps.
  const canopy = (half, reach) => [point(x - half, reach), point(x + half, reach),
    point(x + 5.6, 8.54), point(x + 5.6, 6.46), point(x - 5.6, 6.46), point(x - 5.6, 8.54)];
  mass.loft(canopy(5.12, 8.96), canopy(5.35, 9.24), 4.18, 4.56, t.lintel, { soffit: true });
  mass.block(canopy(5.35, 9.24), { base: 4.56, top: 4.74, tone: t.slate,
    roof: t.paint[1], edges: false });
  band(x - 5.36, x + 5.36, 4.26, 4.67, 9.3, t.bronze, 9.14);
  for (let j = -5; j <= 5; j++) {
    band(x + j - 0.055, x + j + 0.055, 4.09, 4.19, 8.95, t.slate, 6.55);
  }
  const shade = d => [point(x - 12.25 - d, 4.46 + d), point(x - 5.26, 8.96 + d),
    point(x + 5.26, 8.96 + d), point(x + 12.25 + d, 4.46 + d),
    point(x + 12.25 + d, -0.1 - d), point(x - 12.25 - d, -0.1 - d)];
  shadows.patch(0, STREET, 0, 0, [[shade(0), 0.34], [shade(1.18), 0.17], [shade(2.7), 0]]);
}

// Separate steep, striped awnings between the exposed steel frames.
// A dark reveal above the transoms ties the individual bays together.
function shades(mass, f, count) {
  const step = f.length / count;
  for (let i = 0; i < count; i++) {
    const l = i * step + 0.31, r = (i + 1) * step - 0.31;
    for (let j = 0; j < 11; j++) {
      const a = l + j * (r - l) / 11, b = l + (j + 1) * (r - l) / 11;
      const cloth = d => f.rect(a, b, d, d - 0.095);
      mass.loft(cloth(1.44), cloth(0.14), 7.31, 9.56, j % 2 ? t.lintel : t.neonHouse);
    }
    f.band(l, r, 7.22, 7.33, 1.46, t.awnings[1], 1.32);
    f.band(l, r, 9.53, 9.69, 0.32, t.slate, -0.45);
  }
}

// The high dark vent below the hip is continuous above the window
// groups. Brick returns carry the overhang past the recessed glass.
function westBay(mass, bricks, glass, f, doors) {
  const { length: w, rect, band } = f;
  const jamb = Math.min(1.06, w * 0.12);
  const pier = (l, r) => {
    const ring = rect(l, r, 0.76, -0.08);
    mass.block(ring, { base: deck, top: 9.94, tone: t.masonry[0], edges: false });
    around(mass, ring, p => brickFace(bricks, p.point(0), p.point(p.length),
      9.88, t.masonry[0], deck, { rise: deck }));
  };
  pier(0, jamb);
  pier(w - jamb, w);
  const groups = doors ? 3 : Math.max(1, Math.round((w - 2 * jamb) / 4.9));
  const gap = 0.56, pitch = (w - 2 * jamb + gap) / groups;
  for (let k = 0; k < groups; k++) {
    const l = jamb + k * pitch, r = l + pitch - gap;
    if (k) pier(l - gap, l);
    const entry = doors && k === 1;
    const panes = entry ? 2 : Math.max(3, Math.round((r - l) / 1.44));
    const sill = entry ? deck : deck + 0.51;
    band(l, r, deck, 9.94, 0.04, t.slate, -0.18);
    if (!entry) band(l, r, deck, sill, 0.37, t.precast);
    lights(glass, f, l, r, sill, 8.86, panes, t.slate, k);
    for (let j = 0; j <= panes; j++) {
      const x = l + j * (r - l) / panes;
      band(x - 0.054, x + 0.054, sill, 9.65, 0.21, t.slate, 0.04);
    }
    band(l, r, 7.43, 7.56, 0.23, t.slate, 0.04);
    if (entry) band(l, r, 5.92, 6.01, 0.22, t.silver, 0.04);
    for (const y of [8.83, 9.06, 9.29, 9.52]) {
      band(l, r, y, y + 0.084, 0.46, t.slate, 0.04);
    }
  }
}

// Carry each transverse beam from a recessed pier to the
// steel fascia. At the stair the two inner piers straddle
// the opening, leaving the central pair of doors in view.
function westArcade(mass, bricks, shadows, f, front, n, opening) {
  const { length: w, point, band } = f;
  front.band(0, front.length, 4.21, 4.48, -0.03, t.slate, -0.32);
  for (let j = 0; j < n; j++) {
    let u = j ? j * w / n : 0.54;
    if (j && opening) u = w / 2 + (j === 1 ? -1 : 1) * (opening / 2 + 0.61);
    const pier = f.rect(u - 0.42, u + 0.42, -0.47, -1.37);
    mass.block(pier, { base: terrace, top: 4.46, tone: t.masonry[0], edges: false });
    around(mass, pier, p => brickFace(bricks, p.point(0), p.point(p.length),
      4.42, t.masonry[0], terrace, { rise: terrace }));
    band(u - 0.48, u + 0.48, terrace, 1.42, -0.41, t.stone, -1.43);
    const beam = face(mass, front.point(front.length * u / w, -0.17), point(u, -1.31));
    beam.band(0, beam.length, 4.12, 4.48, 0.15, t.bronze, -0.15);
  }
  const shade = d => [front.point(-d, d), front.point(front.length + d, d),
    point(w + d, -0.14 - d), point(-d, -0.14 - d)];
  shadows.patch(0, STREET, 0, 0, [[shade(0), 0.32], [shade(0.81), 0.14], [shade(1.57), 0]]);
}

export function riverGallery(mass, bricks, glass, shadows, plan, lower, upper, lip, i) {
  const f = face(mass, plan[i], plan[i + 1]);
  const { point, band, length: w } = f;
  const central = i === 13;
  const [x, z] = point(w / 2);
  shadows.pad(x, STREET, z, w, 0.22, Math.atan2(plan[i][1] - plan[i + 1][1],
    plan[i + 1][0] - plan[i][0]), 1.4, 0.46);

  if (i === 10) {
    const wall = face(mass, upper[i], upper[i + 1]);
    riverSteps(mass, bricks, glass, f, lower[i], lower[i + 1], wall, lip[i], lip[i + 1], terrace, deck);
    const end = w / 2 + 6.15;
    const shade = d => [point(-d, 2.36 + d), point(w / 5 + 1.4, 3.28 + d),
      point(2 * w / 5, 3.28 + d), point(end + d, 1.62 + d),
      point(end + d, -0.24 - d), point(-d, -0.24 - d)];
    shadows.patch(0, STREET, 0, 0, [[shade(0), 0.32], [shade(0.82), 0.12], [shade(1.72), 0]]);
    return;
  }
  const opening = central ? 8.8 : i === 16 ? 4.2 : 0;
  platform(mass, bricks, f, lower[i], lower[i + 1], opening, i);

  // The continuous upper gallery is carried on widely spaced piers.
  // Leave the short cheeks and stair mouths free of intermediate posts.
  const n = i === 16 ? 3 : Math.max(1, Math.round(w / 5.3));
  const west = i >= 15;
  if (w > 3.5) {
    const arcade = face(mass, lower[i], lower[i + 1]);
    const wall = face(mass, upper[i], upper[i + 1]);
    if (central) {
      courtWall(mass, bricks, glass, arcade, false, n);
      courtWall(mass, bricks, glass, wall, true, n);
    } else {
      galleryWall(bricks, glass, arcade, n);
      if (!west) {
        riverWindows(mass, glass, wall, deck, 2);
        // Set the diagonal corner arcade behind the planted wall.
        // Deep timber spandrels tie its piers to the projecting eave.
        if (i === 11) {
          band(0, w, 3.91, 4.47, -0.76, t.bronze, -1.66);
          for (const u of [0.76, w / 2, w - 0.76]) {
            band(u - 0.28, u + 0.28, terrace, 4.07, -1.13, t.masonry[0], -1.81);
            band(u - 0.34, u + 0.34, terrace, 1.48, -1.04, t.stone, -1.9);
            const bracket = (half, out) => f.rect(u - half, u + half, out, -1.77);
            mass.loft(bracket(0.28, -1.14), bracket(0.75, 0.68), 3.32, 4.46, t.bronze);
          }
          return;
        }
        for (const u of [0.42, w / 2, w - 0.42]) {
          band(u - 0.23, u + 0.23, terrace, 4.47, -0.38, t.slate, -0.89);
          band(u - 0.28, u + 0.28, terrace, 1.38, -0.33, t.cornice, -0.94);
        }
        return;
      }
    }
    if (west) {
      westBay(mass, bricks, glass, wall, i === 16);
      westArcade(mass, bricks, shadows, f, face(mass, lip[i], lip[i + 1]), n, opening);
      return;
    }
  }
  for (let j = 0; j < n; j++) {
    if (central && j) continue; // shared pier pairs in riverTerrace
    const u = 0.29 + (w - 0.58) * j / n;
    if (opening && Math.abs(u - w / 2) < opening / 2 + 0.48) continue;
    // Broad masonry corner piers frame the long glass runs. The
    // intermediate steel mullions tuck back under the roof overhang.
    const pier = !j && w > 3.5;
    const a = pier ? 0 : u - 0.19, b = pier ? 1.16 : u + 0.19;
    for (const [base, head, out] of [[terrace, 4.45, -0.47], [deck, 9.94, 0.03]]) {
      band(a, b, base, head, out, pier ? t.masonry[0] : t.slate, -1.16);
      if (pier) brickFace(bricks, point(a, out), point(b, out), head, t.masonry[0], base, { rise: base });
    }
    band(a, b, terrace, 1.42, -0.39, t.stone, -1.21);
  }
  // Broad side fascias and high bands of coloured panels below the
  // metal hips. A striped awning shades the recessed central balcony.
  band(0, w, 9.55, 9.94, 0.34, t.lintel, -0.77);
  band(0, w, 9.34, 9.55, 0.19, t.patina, -0.74);
  if (central) shades(mass, f, n);
}
