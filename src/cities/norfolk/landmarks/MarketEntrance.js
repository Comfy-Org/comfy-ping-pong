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

// A pair of doors sits at the back of each splayed storefront. Set
// the display lights forward of the recess, with the fanlights on
// the outer plane above a continuous head.
export function shopBank(mass, glass, f, l, r, depth, seed, frame = t.bronze) {
  const { point, band } = f;
  const mid = (l + r) / 2, door = 1.19, front = depth + 0.63;
  const a = mid - door, b = mid + door, head = 2.93;
  const jamb = (x, d) => band(x - 0.075, x + 0.075, 0, head, d + 0.18, frame, depth);
  for (const side of [-1, 1]) {
    const inner = mid + side * door, outer = inner + side * 0.54;
    const left = side < 0 ? l : outer, right = side < 0 ? outer : r;
    const bank = face(mass, point(left, front), point(right, front));
    const panes = Math.max(1, Math.round(bank.length / 1.18));
    band(left, right, 0, 0.48, front + 0.08, frame, depth);
    band(left, right, 0.48, 0.56, front + 0.17, t.stone, depth);
    lights(glass, bank, 0, bank.length, 0.56, head, panes, frame, seed);
    for (let j = 0; j <= panes; j++) jamb(left + j * bank.length / panes, front);
    const fold = [point(inner, depth), point(outer, front)];
    if (side < 0) fold.reverse();
    const cheek = face(mass, ...fold);
    lights(glass, cheek, 0, cheek.length, 0.22, head, 1, frame, seed + 1);
    cheek.band(0, cheek.length, 0, 0.23, 0.11, frame, -0.04);
  }
  const doors = face(mass, point(a, depth), point(b, depth));
  lights(glass, doors, 0, 2 * door, 0.07, head, 2, frame, seed);
  for (const x of [a, mid, b]) jamb(x, depth);
  band(a, b, 0, 0.24, depth + 0.15, frame, depth);
  for (const side of [-1, 1]) {
    const x = mid + side * 0.21;
    band(x - 0.033, x + 0.033, 0.77, 1.65, depth + 0.24, t.silver, depth + 0.08);
  }
  band(l, r, head - 0.07, head + 0.16, front + 0.19, frame, depth);
  const transom = face(mass, point(l, front), point(r, front));
  lights(glass, transom, 0, r - l, head + 0.16, 4.23, Math.round((r - l) / 1.12), frame, seed);
  band(l, r, 4.2, 4.49, front + 0.18, frame, depth);
}

// Deep steel divisions group the fine grid into tall industrial
// sashes. Warm and blue-green solar screens sit behind the bars.
// Leave one row of reflective glass clear above the projecting sill.
function factorySash(glass, f, l, r, depth, bays, cool) {
  const { band, panel, point } = f;
  const pitch = (r - l) / bays, sill = 5.06, head = 8.81;
  const light = cool ? t.neonHouse : t.studioPaint[4], shade = cool ? t.patina : t.shop;
  band(l, r, sill, head, depth, t.slate, depth - 0.14);
  for (let j = 0; j < bays; j++) {
    const a = l + j * pitch, b = a + pitch;
    for (let k = 0; k < 4; k++) {
      const left = a + k * pitch / 4 + 0.024, right = a + (k + 1) * pitch / 4 - 0.024;
      glass.panel(point(left), point(right), sill, sill + 0.75, t.windows[2], depth + 0.026, shade);
      panel(left, right, sill + 0.75, head, j % 2 ? light : shade, depth + 0.026, cool ? t.lancet : t.awnings[3]);
    }
    for (let k = 1; k < 5; k++) {
      const y = sill + k * (head - sill) / 5;
      panel(a, b, y - 0.026, y + 0.026, t.slate, depth + 0.053);
    }
  }
  for (let j = 0; j <= bays; j++) {
    const x = l + j * pitch;
    band(x - 0.092, x + 0.092, sill, head, depth + 0.32, t.slate, depth - 0.07);
  }
  band(l, r, 4.93, sill + 0.08, depth + 0.41, t.bronze, depth - 0.17);
  band(l, r, head - 0.08, head + 0.14, depth + 0.34, t.slate, depth - 0.17);
}

function portal(mass, bricks, glass, shadows, f) {
  const { band, point, rect, length } = f;
  const c = length / 2, left = c - gate.half, right = c + gate.half;
  // The paired doors sit behind a single bank of high industrial
  // windows. Return the light brick down both sides of the reveal.
  for (const side of [-1, 1]) {
    const end = c + side * gate.half;
    const a = Math.min(end, end + side * 0.82), b = Math.max(end, end + side * 0.82);
    masonry(mass, bricks, rect(a, b, -0.22, -gate.doors), 0, 10.19, t.masonry[4]);
    band(a, b, 0, 1.12, -0.18, t.bronze, -gate.doors);
    band(a, b, 4.58, 4.81, -0.15, t.bronze, -gate.doors);
    const jamb = end - side * 1.55;
    masonry(mass, bricks, rect(Math.min(jamb, end), Math.max(jamb, end), -gate.beam, -gate.doors),
      0, 8.84, t.masonry[4]);
    const u = c + side * 3.26;
    shopBank(mass, glass, f, u - 3.17, u + 3.17, -gate.doors, 2);
  }
  band(c - 0.09, c + 0.09, 0, 4.47, -gate.beam, t.bronze, -gate.doors);
  factorySash(glass, f, left + 1.55, right - 1.55, -gate.sash + 0.17, 4, false);
  band(left, right, 4.36, 4.99, -gate.beam + 0.1, t.bronze, -gate.doors);
  masonry(mass, bricks, rect(left, right, -gate.beam, -gate.sash), 8.84, 10.22, t.masonry[4]);

  // A freestanding brick frame, tied back through the gap below
  // the cut roof. The dark shoe and belt wrap all four pier faces.
  const head = 10.32, cap = 13.76;
  for (const u of [c - 6.6, c + 6.6]) {
    masonry(mass, bricks, rect(u - 0.84, u + 0.84, 0, -1.84), 0, cap, t.masonry[4]);
    band(u - 0.87, u + 0.87, 0, 1.12, 0.06, t.bronze, -1.86);
    band(u - 0.88, u + 0.88, 4.58, 4.81, 0.08, t.bronze, -1.86);
    // Tie each freestanding pier to the head over the recessed doors.
    band(u - 0.24, u + 0.24, 9.08, 9.48, -1.82, t.paint[3], -gate.sash);
  }
  // Wrap the unlettered terracotta lintel over both brick piers.
  // A folded metal bed and recessed soffit expose the depth of the arch.
  masonry(mass, bricks, rect(c - 5.76, c + 5.76, -0.19, -1.84), head, cap, t.stationBrick);
  // Frame the terracotta with brick returns under a folded metal cap.
  masonry(mass, bricks, rect(c - 6.12, c + 6.12, 0.038, -0.24), head + 0.28, cap - 0.14, t.stationBrick);
  for (const side of [-1, 1]) {
    const u = c + side * 6.12;
    band(u - 0.095, u + 0.095, head + 0.28, cap - 0.14, 0.14, t.cornice, -0.24);
  }
  band(c - 7.48, c + 7.48, head + 0.14, head + 0.28, 0.12, t.cornice, -0.28);
  band(c - 7.54, c + 7.54, cap - 0.14, cap, 0.09, t.cornice, -1.94);
  band(c - 7.56, c + 7.56, cap, cap + 0.18, 0.14, t.silver, -1.98);
  band(c - 5.76, c + 5.76, head - 0.28, head, 0.12, t.slate, -1.92);

  // Suspend the canopy from the gate and run the soffit right back
  // to the doors, with no columns out in the public walk.
  band(c - 5.7, c + 5.7, 4.53, 4.89, 4.19, t.bronze, -gate.doors);
  band(c - 5.78, c + 5.78, 4.8, 4.97, 4.28, t.silver, -gate.beam);
  // The shallow shed falls towards the drive. Return the rear flashing
  // to the recessed fanlights between the two freestanding piers.
  mass.loft(rect(c - 5.71, c + 5.71, 4.22, -gate.beam), rect(c - 5.71, c + 5.71, -2.95, -gate.beam),
    4.97, 5.62, t.roofs[0], { cap: true });
  for (let i = -7; i <= 7; i++) {
    const x = c + 0.74 * i;
    const rib = d => rect(x - 0.035, x + 0.035, d, d - 0.51);
    mass.loft(rib(4.22), rib(-2.95), 5.01, 5.66, t.slate);
  }
  band(c - 5.65, c + 5.65, 4.49, 4.54, 4.03, t.theatreBlock, -gate.doors);
  band(c - 5.7, c + 5.7, 4.31, 4.56, 4.19, t.bronze, 4.02);
  for (let i = -5; i <= 5; i++) {
    band(c + i - 0.075, c + i + 0.075, 4.34, 4.51, 4.1, t.bronze, -gate.doors);
  }
  for (const x of [c - 5.3, c + 5.3]) {
    tube(mass, point(x, 4.02), 4.88, point(x, 0.05), head - 0.11, 0.076, t.stationBrick);
  }
  const shade = d => rect(c - 5.6 - d, c + 5.6 + d, 3.24 + d, -gate.doors - d);
  shadows.patch(0, STREET, 0, 0, [[shade(0), 0.35], [shade(1.15), 0.17], [shade(2.14), 0]]);
}

// The gate is the only deep canopy along this wall. Each side has
// one continuous metal cornice above three sashes and a recessed
// bronze shopfront. Turn the brick piers back into the window jambs.
function marketFront(mass, bricks, glass, shadows, f) {
  const { length, band, rect } = f;
  const wing = length / 2 - gate.half;
  for (const side of [-1, 1]) {
    const l = side < 0 ? 0 : length - wing, r = l + wing;
    const a = l + (side < 0 ? 1.42 : 0.82), b = r - (side < 0 ? 0.82 : 1.42);
    const end = side < 0 ? l : b;
    masonry(mass, bricks, rect(end, end + 1.42, 0, -1.21), 0, 10.2, t.masonry[4]);
    band(end, end + 1.42, 0, 1.12, 0.04, t.bronze, -1.22);
    band(end, end + 1.42, 4.58, 4.81, 0.06, t.bronze, -1.22);
    shopBank(mass, glass, f, a, b, -1.14, side + 2);
    band(a, b, 4.23, 4.93, 0.11, t.slate, -1.15);
    band(a, b, 4.34, 4.46, 0.31, t.bronze, 0.04);
    factorySash(glass, f, a, b, -0.51, 3, side > 0);
    band(a, b, 8.81, 10.2, -0.21, t.silver, -0.73);
    band(a, b, 9.36, 9.42, -0.12, t.slate, -0.26);
    mass.loft(rect(a, b, -0.18, -0.4), rect(a, b, 0.49, -0.4),
      9.89, 10.11, t.cornice, { soffit: true });
    band(a, b, 10.11, 10.22, 0.54, t.silver, -0.42);
  }
  portal(mass, bricks, glass, shadows, f);
}

// Beyond the bridge the brick cheek follows the clip of the mapped
// corner. Set the ground lights back behind the upper window line.
export function driveFront(mass, bricks, glass, shadows, plan, i) {
  const f = face(mass, plan[i], plan[i + 1]);
  const { length, band, point, rect } = f;
  const [px, pz] = point(length / 2);
  shadows.pad(px, STREET, pz, length, 0.28, Math.atan2(plan[i][1] - plan[i + 1][1],
    plan[i + 1][0] - plan[i][0]), 1.26, 0.48);
  if (i === 3) return marketFront(mass, bricks, glass, shadows, f);
  for (const x of [0, length / 2, length]) {
    const l = Math.max(0, x - 0.54), r = Math.min(length, x + 0.54);
    masonry(mass, bricks, rect(l, r, 0, -1.22), 0, 10.16, t.masonry[0]);
    band(l, r, 0, 0.54, 0.035, t.recess, -1.25);
  }
  for (const x of [0, length / 2]) {
    const a = x + 0.54, b = x + length / 2 - 0.54;
    if (x) shopBank(mass, glass, f, a, b, -1.14, 3);
    else {
      const wall = face(mass, point(a, -0.86), point(b, -0.86));
      lights(glass, wall, 0, wall.length, 0.54, 4.29, 5, t.recess, 1);
      wall.band(0, wall.length, 2.79, 2.92, 0.17, t.slate);
      masonry(mass, bricks, rect(a, b, -0.62, -1.2), 0, 0.54, t.masonry[0]);
    }
    const sash = face(mass, point(a, -0.61), point(b, -0.61));
    lights(glass, sash, 0, sash.length, 5.13, 8.86, 6, t.recess, 2);
    for (const y of [6.02, 7.88]) sash.band(0, sash.length, y, y + 0.085, 0.17, t.slate);
    band(a, b, 4.25, 5.13, 0.08, t.slate, -1.2);
    masonry(mass, bricks, rect(a, b, 0.04, -0.73), 8.86, 10.16, t.masonry[0]);
    band(a, b, 8.77, 8.91, 0.13, t.bronze, -0.71);
  }
  band(0, length, 4.51, 4.79, 1.86, t.bronze, -0.05);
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
