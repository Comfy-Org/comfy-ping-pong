import { FRONTAGE as t } from '../materials.js';
import { sidewalkCurb } from '../PlazaApproach.js';
import { airBank } from './EastRoofs.js';
import { around, brickFace, canopy, face, lights } from './StreetFront.js';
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
    brickFace(bricks, p, q, 4.23, t.masonry[2], 0, {});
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
  marketUpper(mass, bricks, glass, f, a, b);
  return cut;
}

// Follow the market on the adjoining block. A pair of recessed bronze
// windows sits above each awning, either side of a buff brick mullion.
function marketUpper(mass, bricks, glass, f, a, b) {
  const { point, band } = f;
  const mid = (a + b) / 2, tone = t.masonry[4];
  const wall = (l, r, y, h) => {
    band(l, r, y, h, 0, tone, -0.72);
    brickFace(bricks, point(l), point(r), h, tone, y, { offset: -r, rise: y });
  };
  wall(a, b, 4.23, 5.24);
  wall(mid - 0.27, mid + 0.27, 5.24, 7.97);
  wall(a, b, 7.97, belt);
  band(a - 0.1, b + 0.1, 5.08, 5.24, 0.17, t.precast);
  for (const [l, r] of [[a, mid - 0.27], [mid + 0.27, b]]) {
    const back = face(mass, point(l, -0.48), point(r, -0.48));
    lights(glass, back, 0, r - l, 5.24, 7.97, 2, t.bronze);
    back.band(0, r - l, 7.26, 7.34, 0.104, t.bronze);
    band(l, r, 5.18, 5.27, 0.21, t.lintel, -0.48);
    for (const u of [l, r]) band(u - 0.04, u + 0.04, 5.24, 7.97, 0.032, tone, -0.72);
  }
  band(a, b, 4.04, 4.24, 0.15, t.bronze, -0.72);
  canopy(mass, f, a, b, 2.86, 4.14, 1.72, t.awnings[0]);
  for (const x of [a + 0.29, b - 0.29]) {
    for (const u of [x - 0.09, x + 0.09]) {
      const tape = d => f.rect(u - 0.046, u + 0.046, d, d - 0.026);
      mass.loft(tape(1.74), tape(0.16), 2.86, 4.14, t.lintel, { cap: true });
    }
  }
  for (const x of [a + 0.055, b - 0.055]) {
    band(x - 0.037, x + 0.037, 2.78, 2.85, 1.64, t.bronze, -0.64);
    band(x - 0.055, x + 0.055, 2.69, 2.94, -0.52, t.slate, -0.72);
  }
}

// Fold the lower edge of each shutter section back to the joint.
// The five vision lights occupy one deeper section between the guides.
function loadingShutter(mass, glass, { point, length: w, rect, band }, head) {
  const slat = d => rect(0.14, w - 0.14, d, 0.06);
  const caseBase = head - 0.276, pitch = (caseBase - 0.08) / 19;
  for (let j = 0; j < 19; j++) {
    const y = 0.08 + j * pitch;
    if (j === 8 || j === 9) continue;
    mass.loft(slat(0.087), slat(0.129), y, y + 0.042, t.cornice);
    band(0.14, w - 0.14, y + 0.042, y + pitch - 0.013, 0.129, t.silver, 0.06);
  }
  const sill = 0.08 + 8 * pitch;
  band(0.14, w - 0.14, sill, sill + 2 * pitch - 0.013, 0.103, t.cornice, 0.06);
  for (let j = 0; j < 5; j++) {
    const u = (j + 0.5) * w / 5;
    band(u - 0.34, u + 0.34, 1.64, 1.97, 0.119, t.slate);
    glass.panel(point(u - 0.29), point(u + 0.29), 1.69, 1.92, t.recess, 0.134, t.sky);
  }
  for (const x of [0.146, w - 0.146]) {
    band(x - 0.028, x + 0.028, 0.08, head, 0.19, t.bronze, 0.066);
    band(x - 0.015, x + 0.015, 0.08, head, 0.202, t.silver, 0.19);
  }
  band(0.174, w - 0.174, 0.08, 0.17, 0.17, t.slate, 0.124);
  band(0.12, w - 0.12, caseBase, head, 0.32, t.bronze, 0.06);
}

const ventSill = 4.91, ventHead = 6.65;

// The long wall opposite the Granby loading bays has room for a
// delivery shutter and a smaller exit near the stair. Keep the rails,
// jamb guards and downlights behind the original face of the piers.
function laneRecess(mass, glass, f, x, loading) {
  const { point, band } = f;
  const half = loading ? 2.34 : 1.21, head = loading ? 4.08 : 2.76;
  const depth = loading ? 1.38 : 0.82, l = x - half, r = x + half;
  const cut = [point(l), point(l, -depth), point(r, -depth), point(r)];
  const back = face(mass, cut[1], cut[2]), w = back.length;
  band(l, r, head, ventSill, 0, t.precast, -depth);
  band(l - 0.18, r + 0.18, head, head + 0.21, 0.17, t.cornice);
  band(l - 0.22, r + 0.22, head + 0.21, head + 0.28, 0.23, t.lintel);
  band(x - 0.56, x + 0.56, head - 0.07, head, -0.21, t.slate, -0.46);
  band(x - 0.49, x + 0.49, head - 0.086, head - 0.07, -0.24, t.lintel, -0.43);
  back.band(0, w, 0, head, 0.06, t.slate);
  if (loading) loadingShutter(mass, glass, back, head);
  else {
    for (const a of [0, half]) {
      back.panel(a + 0.048, a + half - 0.048, 0.09, head - 0.1, t.bronze, 0.08, t.slate);
      back.band(a + 0.085, a + half - 0.085, 0.12, 0.37, 0.098, t.cornice);
      back.band(a + 0.12, a + half - 0.12, 1.03, 1.11, 0.19, t.silver, 0.08);
      glass.panel(back.point(a + 0.29), back.point(a + half - 0.29), 1.37, 2.28, t.recess, 0.108, t.sky);
    }
  }
  for (const u of [l, r]) {
    band(u - 0.12, u + 0.12, 0, head, 0.11, t.precast, -depth);
    band(u - 0.14, u + 0.14, 0, 0.74, 0.16, t.slate, -0.19);
  }
  // The apron falls to a grated channel across the mouth of the recess.
  band(l, r, 0, 0.028, 0.18, t.precast, -depth);
  band(l, r, 0, 0.019, 0.38, t.recess, 0.18);
  for (const d of [0.22, 0.28, 0.34]) band(l, r, 0.019, 0.027, d, t.silver, d - 0.024);
  for (let j = 0; j < 3; j++) {
    const a = l + j * w / 3;
    mass.loft(f.rect(a, a + w / 3, 1.04, 0.38), f.rect(a + 0.012, a + w / 3 - 0.012, 0.41, 0.38),
      0, 0.027, t.cornice, { cap: true });
  }
  return { cut, l, r, head };
}

// Return the lane brickwork into each pair of louvres. The bronze
// blades slope down towards the lane, with a folded drip at the toe.
function serviceBay(mass, bricks, f, a, b, opening, vents) {
  const { point, panel, band, rect } = f;
  const tone = t.masonry[1], depth = 0.42, mid = (a + b) / 2;
  const brick = (l, r, base, top) =>
    brickFace(bricks, point(l), point(r), top, tone, base, { offset: -r, rise: base });
  const base = (l, r) => {
    brick(l, r, 0, ventSill);
    band(l, r, 0, 0.61, 0.12, t.slate);
    band(l, r, 0.61, 0.72, 0.16, t.cornice);
  };
  if (opening) {
    const { l, r, head } = opening;
    base(a, l);
    base(r, b);
    brick(l, r, head, ventSill);
  } else base(a, b);

  const left = mid - 1.89, right = mid + 1.89;
  vents.push(point(left), point(left, -depth), point(right, -depth), point(right));
  brick(a, left, ventSill, ventHead);
  brick(right, b, ventSill, ventHead);
  brick(a, b, ventHead, belt);
  for (const [p, q] of [[point(left), point(left, -depth)], [point(right, -depth), point(right)]]) {
    brickFace(bricks, p, q, ventHead, tone, ventSill, { rise: ventSill });
  }
  band(left - 0.16, right + 0.16, ventSill - 0.15, ventSill + 0.018, 0.19, t.precast, -depth);
  band(left - 0.12, right + 0.12, ventHead - 0.025, ventHead + 0.13, 0.08, t.cornice, -depth);
  panel(left, right, ventSill, ventHead, t.recess, 0.018 - depth);
  for (const u of [left + 0.055, mid, right - 0.055]) {
    band(u - 0.055, u + 0.055, ventSill, ventHead, -0.073, t.slate, -depth);
  }
  for (const side of [-1, 1]) {
    const x = mid + side * 0.92;
    const blade = d => rect(x - 0.87, x + 0.87, d, d - 0.036);
    for (let i = 0; i < 10; i++) {
      const y = ventSill + 0.094 + i * 0.165;
      mass.loft(blade(-0.11), blade(-0.32), y, y + 0.116, t.bronze, { cap: true });
      mass.loft(blade(-0.11), blade(-0.11), y - 0.032, y, t.roofs[1], { soffit: true });
    }
  }
}

function podium(mass, bricks, glass, ring) {
  const doors = [], vents = [], market = [];
  around(mass, ring, (f, i) => {
    if (i < 3 || i > 6) return; // party walls
    if (i < 6) vents.push(ring[i]);
    const { point, length: w, band } = f;
    const count = bays(w), bay = w / count;
    // The opposite loading aprons project into the lane. Hold this
    // curb tight to the pier bases and drop it at both openings.
    let start = 0.48;
    const curbTo = end => {
      sidewalkCurb(mass, [start, end].map(x => d => point(x, 0.4 + d)), 0.19);
      band(start, end, 0, 0.025, 0.4, t.cornice);
    };
    if (i === 6) {
      const entry = deckRecess(point);
      market.push(...entry);
      mass.block(entry.slice().reverse(), { base: deckStair.head, top: belt, tone: t.precast, soffit: true, edges: false });
      deckExit(mass, glass, f, 3.35);
    }
    for (let j = i === 6 ? 1 : 0; j < count; j++) {
      const a = j * bay, b = a + bay;
      if (i === 6) market.push(...marketBay(mass, bricks, glass, f, a, b));
      else {
        const opening = i === 5 && (j === 1 || j === count - 1)
          ? laneRecess(mass, glass, f, (a + b) / 2, j === 1) : null;
        if (opening) {
          doors.push(...opening.cut);
          curbTo(opening.l);
          start = opening.r;
        }
        serviceBay(mass, bricks, f, a, b, opening, vents);
      }
    }
    if (i === 5) curbTo(w - 0.48);
    for (let j = i === 6 ? 1 : 0; j <= count; j++) {
      const x = j * bay, l = Math.max(0, x - 0.5), r = Math.min(w, x + 0.5);
      band(l, r, 0, 0.64, 0.29, t.cornice);
      band(l, r, 0.64, belt, 0.21, t.precast);
      band(l, r, 4.72, 5.08, 0.32, t.lintel);
    }
    band(0, w, belt - 0.49, belt - 0.14, 0.3, t.cornice);
    band(0, w, belt - 0.14, belt, 0.35, t.lintel);
  });
  // The storefront recesses run the full height. On the other three
  // faces the vent jambs are independent of the door openings below.
  const front = [ring[6], ...market, ring[7]];
  const shell = { tone: t.precast, edges: false };
  mass.block([...ring.slice(0, 6), ...doors, ...front], { ...shell, top: ventSill });
  mass.block([...ring.slice(0, 3), ...vents, ...front], { ...shell, base: ventSill, top: ventHead });
  mass.block([...ring.slice(0, 6), ...front], { ...shell, base: ventHead, top: belt });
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

// Fold the glazing around both sides of the landings above the entry
// canopy. Use one shared outline for the fascias, soffit and roof cap.
function stair(mass, glass, f) {
  const { left, right } = deckStair;
  const { point, band } = f;
  const outline = d => [point(left, 0.32), point(left + 0.83, d), point(right - 0.83, d),
    point(right, 0.32), point(right, 0), point(left, 0)];
  const rim = outline(1.02);
  const levels = [3.68, 5.9, belt, belt + pitch, belt + 2 * pitch, low, low + pitch, high];
  mass.loft(outline(0.47), rim, 3.35, 3.68, t.slate, { soffit: true });
  for (let i = 1; i < levels.length; i++) {
    const y = levels[i - 1], head = levels[i];
    mass.block(rim, { base: head - 0.22, top: head, tone: t.slate, edges: false, soffit: true });
    for (let j = 0; j < 3; j++) {
      const pane = face(mass, rim[j], rim[j + 1]);
      const w = pane.length;
      lights(glass, pane, 0, w, y, head - 0.22, j === 1 ? 3 : 1, t.slate, i + j);
      pane.band(0, w, y + 0.84, y + 0.91, 0.115, t.silver);
      pane.band(0, w, head - 0.26, head - 0.18, 0.134, t.cornice);
      if (j === 1) {
        for (let k = 0; k <= 3; k++) {
          const x = k * w / 3;
          pane.band(x - 0.048, x + 0.048, y, head - 0.26, 0.138, t.silver);
        }
      }
    }
  }
  for (const x of [0.1, right]) {
    band(x, x + 0.26, 0, 3.35, 0.46, t.cornice);
    band(x, x + 0.4, 3.35, high + 0.44, 0.46, t.cornice);
  }
  band(0, right + 0.36, high, high + 0.54, 0.53, t.lintel, -0.36);
  mass.loft(rim, outline(1.27), high, high + 0.39, t.precast, { cap: true });
  mass.block(outline(1.3), { base: high + 0.39, top: high + 0.54, tone: t.lintel, edges: false });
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
  stair(mass, glass, front);
  roofSheets(decks, wing, high + 0.024, 2);
  airBank(mass, front, span / 2, 21.5, high, 3);
  airBank(mass, front, span / 2, 26, high, 3);
  // Step the screened headhouse back from the glazing, carrying
  // the same two clipped corners into the metal coping.
  const section = d => {
    const l = 0.69 - d, r = 6.73 + d, near = -0.32 + d, rear = -9.1 - d;
    const bevel = 0.85 + (2 - Math.SQRT2) * d;
    return [[l, near - bevel], [l + bevel, near], [r - bevel, near],
      [r, near - bevel], [r, rear], [l, rear]].map(([x, z]) => front.point(x, z));
  };
  const hood = section(0);
  mass.block(hood, { base: high, top: high + 2.7, tone: t.precast, edges: false });
  const rim = (outer, inner, base, top, tone) => mass.block(section(outer), {
    holes: [section(-inner).reverse()], base: high + base, top: high + top, tone, edges: false, soffit: true,
  });
  rim(0.18, 0.21, 2.55, 2.81, t.cornice);
  rim(0.24, 0.29, 2.81, 2.9, t.lintel);
  around(mass, hood, f => {
    if (f.length < 3) return;
    const x = f.length / 2;
    f.panel(x - 1.42, x + 1.42, high + 0.78, high + 2.26, t.slate, 0.036);
    for (let i = 0; i < 8; i++) {
      const y = high + 0.86 + i * 0.17;
      f.band(x - 1.34, x + 1.34, y, y + 0.084, 0.135, t.cornice);
    }
  });
  roofSheets(decks, hood, high + 2.725, 1);
}
