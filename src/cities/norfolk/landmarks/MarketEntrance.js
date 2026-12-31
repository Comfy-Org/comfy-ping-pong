import { FRONTAGE as t } from '../materials.js';
import { edgeFrame } from './Frontage.js';
import { around, brickFace, face, lights } from './StreetFront.js';
import { tube } from './NauticusSteel.js';
import { STREET } from './Podium.js';

// Carry the running bond around the returns at the open portal.
function masonry(mass, bricks, ring, base, top, tone) {
  mass.block(ring, { base, top, tone, edges: false, soffit: base > 0 });
  around(mass, ring, f => brickFace(bricks, f.point(0), f.point(f.length), top, tone, base, { rise: base }));
}

// The gate stands on the mapped line. Cut both floors and the two
// slab edges back behind it, leaving the rest of the wing indices
// intact for the clipped corners. All depths are from the gate face.
export const gate = { half: 8.12, doors: 4.64, sash: 3.86, beam: 3.38 };

export function gateRecess(plan, loop, inset, depth) {
  const { point, length } = edgeFrame(plan[3], plan[4]);
  const a = length / 2 - gate.half, b = length / 2 + gate.half;
  return [...loop.slice(0, 4), point(a, -inset), point(a, -depth),
    point(b, -depth), point(b, -inset), ...loop.slice(4)];
}

function portal(mass, bricks, glass, shadows, { band, point, rect, length }) {
  const c = length / 2, left = c - gate.half, right = c + gate.half;
  const wall = depth => face(mass, point(left, -depth), point(right, -depth));
  const ground = wall(gate.doors), upper = wall(gate.sash);
  // The paired doors sit behind a single bank of high industrial
  // windows. Return the light brick down both sides of the reveal.
  for (const side of [-1, 1]) {
    const end = c + side * gate.half;
    const a = Math.min(end, end + side * 0.82), b = Math.max(end, end + side * 0.82);
    masonry(mass, bricks, rect(a, b, 0, -gate.doors), 0, 10.19, t.masonry[4]);
    band(a, b, 0, 1.12, 0.04, t.bronze, -gate.doors);
    const jamb = end - side * 1.55;
    masonry(mass, bricks, rect(Math.min(jamb, end), Math.max(jamb, end), -gate.beam, -gate.doors),
      0, 8.84, t.masonry[4]);
    const u = gate.half + side * 3.26;
    lights(glass, ground, u - 3.24, u + 3.24, 0.04, 4.36, 6, t.bronze, 2);
    for (const x of [u - 1.08, u, u + 1.08]) ground.band(x - 0.07, x + 0.07, 0, 2.84, 0.21, t.slate);
    ground.band(u - 3.24, u + 3.24, 2.78, 2.94, 0.22, t.slate);
    ground.band(u - 1.08, u + 1.08, 0.92, 1.02, 0.24, t.silver);
  }
  lights(glass, upper, 1.54, right - left - 1.54, 4.99, 8.84, 16, t.bronze, 1);
  for (const y of [6.12, 7.56]) upper.band(1.54, right - left - 1.54, y, y + 0.09, 0.2, t.slate);
  band(left, right, 4.36, 4.99, -gate.beam + 0.1, t.bronze, -gate.doors);
  masonry(mass, bricks, rect(left, right, -gate.beam, -gate.sash), 8.84, 10.22, t.masonry[4]);

  // A freestanding brick frame, tied back through the gap below
  // the cut roof. The dark shoe and belt wrap all four pier faces.
  const head = 10.32, cap = 14.92;
  for (const u of [c - 6.6, c + 6.6]) {
    masonry(mass, bricks, rect(u - 0.84, u + 0.84, 0, -1.84), 0, cap, t.masonry[4]);
    band(u - 0.87, u + 0.87, 0, 1.12, 0.06, t.bronze, -1.86);
    band(u - 0.88, u + 0.88, 4.58, 4.81, 0.08, t.bronze, -1.86);
    band(u - 0.24, u + 0.24, 9.08, 9.48, -1.82, t.stationBrick, -gate.sash);
  }
  // A deep red brick lintel sits between the pale piers. Recess
  // the central panel behind the two returns and the soldier course.
  masonry(mass, bricks, rect(c - 5.76, c + 5.76, -0.32, -1.84), head, cap, t.stationBrick);
  for (const a of [c - 5.76, c + 5.18]) {
    masonry(mass, bricks, rect(a, a + 0.58, -0.08, -0.38), head, cap - 0.32, t.masonry[1]);
  }
  masonry(mass, bricks, rect(c - 5.18, c + 5.18, -0.08, -0.38), head, head + 0.47, t.masonry[1]);
  band(c - 5.18, c + 5.18, head + 0.47, head + 0.56, -0.03, t.bronze, -0.39);
  band(c - 5.76, c + 5.76, cap - 0.32, cap, 0, t.cornice, -0.34);
  band(c - 7.56, c + 7.56, cap, cap + 0.18, 0.14, t.silver, -1.98);
  band(c - 5.76, c + 5.76, head - 0.28, head, 0.12, t.slate, -1.92);

  // Suspend the canopy from the gate and run the soffit right back
  // to the doors, with no columns out in the public walk.
  band(c - 5.7, c + 5.7, 4.53, 4.89, 4.19, t.bronze, -gate.doors);
  band(c - 5.78, c + 5.78, 4.8, 4.97, 4.28, t.slate, -gate.beam);
  band(c - 5.65, c + 5.65, 4.49, 4.54, 4.03, t.shop, -gate.doors);
  for (let i = -5; i <= 5; i++) {
    band(c + i - 0.075, c + i + 0.075, 4.34, 4.51, 4.1, t.bronze, -gate.doors);
  }
  for (const x of [c - 5.3, c + 5.3]) {
    tube(mass, point(x, 4.02), 4.88, point(x, 0.05), head - 0.11, 0.076, t.stationBrick);
  }
  const shade = d => rect(c - 5.6 - d, c + 5.6 + d, 3.24 + d, -gate.doors - d);
  shadows.patch(0, STREET, 0, 0, [[shade(0), 0.35], [shade(1.15), 0.17], [shade(2.14), 0]]);
}

// Wide industrial sash windows over smaller storefronts. Each bank
// shares one full-height masonry jamb with the next.
export function driveFront(mass, bricks, glass, shadows, plan, lower, upper, i) {
  const j = i + 1, f = face(mass, plan[i], plan[j]);
  const entry = i === 3, bays = entry ? 6 : i === 6 ? 5 : 2;
  const tone = entry ? t.masonry[4] : t.masonry[0];
  const pitch = f.length / bays;
  // The upper brick wall carries past the lintels into a broad,
  // projecting eave over the drive. The clipped cheeks step back
  // to the hip and the bridge fills the last bay.
  if (i === 6) {
    const end = (bays - 1) * pitch;
    f.band(-0.94, end, 9.84, 10.14, 2.46, t.slate, -0.48);
    f.band(-0.94, end, 10.13, 10.27, 2.54, t.silver, -0.48);
    for (let k = 0; k < bays - 1; k++) {
      const x = k * pitch;
      mass.loft(f.rect(x - 0.13, x + 0.13, 0.21, -0.14),
        f.rect(x - 0.13, x + 0.13, 2.28, 1.82), 8.41, 9.85, t.bronze);
    }
  }
  const [px, pz] = f.point(f.length / 2);
  shadows.pad(px, STREET, pz, f.length, 0.28, Math.atan2(plan[i][1] - plan[j][1],
    plan[j][0] - plan[i][0]), 1.26, 0.48);
  for (let k = 0; k <= bays; k++) {
    const x = k * pitch;
    // The stair tower takes the last bay of the long brick wing.
    if (i === 6 && k === bays - 1) break;
    if (entry && (k === 2 || k === 3)) continue;
    if (!entry || k !== 4) {
      const w = 0.54;
      const l = Math.max(0, x - w), r = Math.min(f.length, x + w);
      masonry(mass, bricks, f.rect(l, r, 0, -1.22), 0, 10.16, tone);
      f.band(l, r, 0, 0.54, 0.035, t.recess, -1.25);
    }
    if (k === bays) break;
    const door = !entry && k === 1;
    const flank = entry && (k === 1 || k === 4);
    const start = flank && k === 4 ? f.length / 2 + gate.half + 0.82 : x;
    const end = flank && k === 1 ? f.length / 2 - gate.half - 0.82 : x + pitch;
    for (const high of [false, true]) {
      const ring = high ? upper : lower;
      const depth = high ? 0.69 : 1.14;
      const wall = entry ? face(mass, f.point(0, -depth), f.point(f.length, -depth))
        : face(mass, ring[i], ring[j]);
      const step = wall.length / bays;
      const a = entry ? start : k * step + 0.18, b = entry ? end : (k + 1) * step - 0.18;
      const sill = high ? 5.13 : door ? 0.04 : 0.52;
      const head = high ? 8.86 : 4.29;
      lights(glass, wall, a, b, sill, head, high ? 7 : 5, t.recess, k + i);
      for (const y of high ? [6.02, 7.88] : [2.79, 3.61]) {
        wall.band(a, b, y, y + 0.078, 0.14, t.slate, 0.04);
      }
      if (door && !high) {
        const mid = (a + b) / 2;
        for (const u of [mid - 1.28, mid, mid + 1.28]) wall.band(u - 0.07, u + 0.07, 0, 2.8, 0.23, t.bronze);
        wall.band(mid - 1.32, mid + 1.32, 0.92, 1.01, 0.26, t.silver, 0.08);
        wall.band(mid - 1.32, mid + 1.32, 0, 0.22, 0.19, t.bronze);
      }
    }
    f.band(start, end, 4.34, 5.03, 0.08, t.slate, -1.2);
    // Recess a metal spandrel on either side of the gate, with
    // pale masonry returning down to the industrial sash.
    if (flank) {
      f.band(start, end, 8.92, 10.16, -0.15, t.silver, -0.72);
    } else {
      masonry(mass, bricks, f.rect(x, x + pitch, 0.04, -0.73), 8.92, 10.16, tone);
    }
    if (!entry) f.band(x, x + pitch, 4.51, 4.79, 1.86, t.bronze, -0.05);
  }
  if (entry) portal(mass, bricks, glass, shadows, f);
}

// The open-sided bridge carries its load between the market tower
// and the second bay in from the west stair on the garage. No piers
// in the turning lanes, central refuge or promenade.
export function marketBridge(mass, bricks, glass, market) {
  const { rect, ring } = market;
  const deck = 7.51, head = 11.05;
  const core = rect(95, 103, -19.1, -10.4);
  const base = rect(95, 103, -16, -10.4);
  masonry(mass, bricks, base, 0, deck - 0.85, t.masonry[4]);
  const entrance = face(mass, base[0], base[1]);
  lights(glass, entrance, 1.27, 6.73, 0.06, 4.32, 5, t.bronze, 2);
  entrance.band(1.18, 6.82, 2.68, 2.83, 0.15, t.bronze);
  entrance.band(0, 8, 4.51, 4.79, 1.86, t.bronze, -0.05);
  for (const u of [1.15, 4, 6.85]) entrance.band(u - 0.1, u + 0.1, 0, 4.5, 0.13, t.slate);
  mass.block(core, { base: deck - 0.85, top: head + 0.3, tone: t.slate, edges: false, soffit: true });
  around(mass, core, f => lights(glass, f, 0.24, f.length - 0.24, deck, head, 6, t.slate));
  // The tower is open above the bridge roof. Brace the corners
  // across the full height, with daylight through the upper tier.
  const crown = rect(94.7, 103.3, -19.4, -10.1);
  const rail = head + 0.49, shoulder = 16.29, top = 18.24;
  // Flash the foot of the frame into the east hip. The back edge
  // clears both the standing seams and the high end of the pitch.
  mass.block(core, { base: head + 0.3, top: 14.57, tone: t.slate, edges: false });
  mass.block(rect(94.83, 103.17, -19.27, -9.98), { base: 14.57, top: 14.73,
    tone: t.paint[1], roof: t.silver, edges: false });
  around(mass, crown, (f, i) => {
    const w = f.length;
    f.band(0, 0.36, head, top, 0, t.slate, -0.36);
    for (const y of [rail, shoulder, top]) f.band(0, w, y - 0.28, y, 0.04, t.slate, -0.34);
    // The street screen is continuous. The back stops at the roof
    // flashing, with an open truss across each cheek.
    if (i % 2 === 0) {
      const sill = i ? 14.73 : rail;
      f.band(0.36, w - 0.36, sill, shoulder, -0.24, t.recess, -0.54);
      for (let j = 0; j < 8; j++) {
        const a = 0.43 + j * (w - 0.86) / 8;
        f.band(a, a + (w - 0.86) / 8 - 0.045, sill + 0.08, shoulder - 0.38,
          -0.13, j % 3 ? t.masonry[0] : t.masonry[2], -0.27);
      }
    } else {
      for (let k = 0; k < 3; k++) {
        const a = k * w / 3, b = (k + 1) * w / 3;
        tube(mass, f.point(a, -0.17), 14.67, f.point(b, -0.17), shoulder, 0.11, t.slate);
      }
    }
    for (const x of [0.18, w - 0.18]) {
      tube(mass, f.point(w / 2, -0.17), shoulder, f.point(x, -0.17), top - 0.14, 0.1, t.slate);
    }
  });
  mass.block(rect(94.48, 103.52, -19.62, -9.88), { holes: [rect(95.34, 102.66, -18.76, -10.74).reverse()],
    base: top, top: top + 0.14, tone: t.paint[2], roof: t.silver, edges: false, soffit: true });

  const start = ring([[98, -17.3]])[0];
  const { length, rect: strip, band, point } = face(mass, start, [102.3, 931.6]);
  const bays = 15, pitch = length / bays;
  band(0, length, deck - 0.62, deck, 2.26, t.silver, -2.26);
  // Fold the ridge down into a short hip over the last truss
  // before the flat canopy at the garage landing.
  const end = (bays - 2) * pitch;
  mass.loft(strip(0, end, 2.93, -2.93), strip(0, end - pitch, 0.12, -0.12),
    head + 0.31, head + 1.1, t.paint[1], { cap: true, soffit: true });
  band(0, end, head + 0.17, head + 0.31, 2.95, t.silver, -2.95);
  band(0, end - pitch, head + 1.1, head + 1.18, 0.14, t.lintel, -0.14);
  band(end, length, head + 0.17, head + 0.41, 2.95, t.silver, -2.95);
  for (const side of [-1, 1]) {
    const d = side * 2.18;
    band(0, length, deck - 0.85, deck + 0.13, d + 0.18, t.slate, d - 0.18);
    band(0, length, head - 0.13, head + 0.26, d + 0.16, t.slate, d - 0.16);
    for (const y of [0.34, 0.71, 1.09]) {
      band(0, length, deck + y, deck + y + 0.08, d + 0.06, t.bronze, d - 0.06);
    }
    for (let i = 0; i < bays; i++) {
      const a = pitch * i, b = a + pitch;
      band(a, a + 0.24, deck, head, d + 0.14, t.slate, d - 0.14);
      const low = i % 2 ? b : a, high = i % 2 ? a : b;
      mass.loft(strip(low - 0.18, low + 0.18, d + 0.095, d - 0.095),
        strip(high - 0.18, high + 0.18, d + 0.095, d - 0.095), deck, head, t.slate);
      tube(mass, point(a, d), head, point(b, d), head + 0.3, 0.05, t.silver);
    }
  }
  for (let i = 0; i < bays; i++) {
    const a = i * pitch;
    band(a, a + 0.28, deck - 0.84, deck - 0.61, 2.25, t.slate, -2.25);
    band(a, a + 0.16, head + 0.05, head + 0.26, 2.86, t.slate, -2.86);
    if (i < bays - 3) {
      for (let j = 0; j < 3; j++) {
        const u = a + j * pitch / 3;
        mass.loft(strip(u, u + 0.08, 2.96, -2.96), strip(u, u + 0.08, 0.14, -0.14),
          head + 0.35, head + 1.14, t.silver);
      }
    }
  }
}
