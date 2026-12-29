import { FRONTAGE as t } from '../materials.js';
import { around, brickFace, face, lights } from './StreetFront.js';
import { tube } from './NauticusSteel.js';
import { STREET } from './Podium.js';

// Carry the running bond around the returns at the open portal.
function masonry(mass, bricks, ring, base, top, tone) {
  mass.block(ring, { base, top, tone, edges: false, soffit: base > 0 });
  around(mass, ring, f => brickFace(bricks, f.point(0), f.point(f.length), top, tone, base, { rise: base }));
}

// The centre portal stands clear of the recessed steel window wall.
// Only the canopy and the top of the gate extend over the forecourt.
function portal(mass, bricks, shadows, { band, point, rect, length }) {
  const c = length / 2;
  for (const u of [c - 6.6, c + 6.6]) {
    masonry(mass, bricks, rect(u - 0.84, u + 0.84, 0, -1.84), 0, 13.9, t.masonry[4]);
    band(u - 0.87, u + 0.87, 0, 0.66, 0.06, t.slate, -1.86);
    band(u - 0.88, u + 0.88, 4.58, 4.81, 0.08, t.bronze, -1.86);
    band(u - 0.82, u + 0.82, 9.28, 9.55, 1.3, t.bronze, -0.12);
    band(u - 0.87, u + 0.87, 9.54, 13.9, 1.32, t.masonry[4], -0.02);
    brickFace(bricks, point(u - 0.87, 1.32), point(u + 0.87, 1.32), 13.9, t.masonry[4], 9.54, { rise: 9.54 });
  }
  masonry(mass, bricks, rect(c - 5.73, c + 5.73, 1.32, -0.36), 9.54, 13.9, t.masonry[0]);
  band(c - 7.63, c + 7.63, 13.9, 14.14, 1.48, t.silver, -1.95);
  band(c - 5.85, c + 5.85, 9.26, 9.58, 1.46, t.slate, -0.85);

  band(c - 5.7, c + 5.7, 4.53, 4.89, 5.22, t.bronze, -1.2);
  band(c - 5.78, c + 5.78, 4.8, 4.97, 5.31, t.slate, -1.2);
  band(c - 5.65, c + 5.65, 4.49, 4.54, 5.06, t.shop, -1.19);
  for (let i = -5; i <= 5; i++) {
    band(c + i - 0.075, c + i + 0.075, 4.34, 4.51, 5.13, t.bronze, -1.15);
  }
  for (const x of [c - 5.3, c + 5.3]) {
    tube(mass, point(x, 4.97), 4.88, point(x, 1.09), 9.41, 0.076, t.stationBrick);
    band(x - 0.14, x + 0.14, 9.19, 9.55, 1.29, t.stationBrick, -0.88);
  }
  const shade = d => rect(c - 5.6 - d, c + 5.6 + d, 3.24 + d, -0.96 - d);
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
    if (!entry || (k !== 2 && k !== 4)) {
      const w = entry && k === 3 ? 0.13 : 0.54;
      const l = Math.max(0, x - w), r = Math.min(f.length, x + w);
      masonry(mass, bricks, f.rect(l, r, 0, -1.22), 0, 10.16, tone);
      f.band(l, r, 0, 0.54, 0.035, t.recess, -1.25);
    }
    if (k === bays) break;
    const door = entry ? k === 2 || k === 3 : k === 1;
    for (const high of [false, true]) {
      const ring = high ? upper : lower;
      const wall = face(mass, ring[i], ring[j]);
      const step = wall.length / bays;
      const a = k * step + 0.18, b = (k + 1) * step - 0.18;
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
    f.band(x, x + pitch, 4.34, 5.03, 0.08, t.slate, -1.2);
    // Recess a metal spandrel on either side of the gate, with
    // pale masonry returning down to the industrial sash.
    if (entry && (k === 1 || k === 4)) {
      f.band(x + 0.54, x + pitch - 0.54, 8.92, 10.16, -0.15, t.silver, -0.72);
    } else {
      masonry(mass, bricks, f.rect(x, x + pitch, 0.04, -0.73), 8.92, 10.16, tone);
    }
    if (!entry) f.band(x, x + pitch, 4.51, 4.79, 1.86, t.bronze, -0.05);
  }
  if (entry) portal(mass, bricks, shadows, f);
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
  // A perforated steel crown rises clear of the hip. The open frame
  // and the recessed louvres carry no lettering or display panels.
  const crown = rect(94.7, 103.3, -19.4, -10.1);
  around(mass, crown, f => {
    const w = f.length;
    for (const x of [0.16, w / 2, w - 0.16]) f.band(x - 0.16, x + 0.16, head, 16.36, 0, t.slate, -0.32);
    for (const y of [11.24, 14.67, 16.19]) f.band(0, w, y, y + 0.26, 0.04, t.slate, -0.34);
    for (let k = 0; k < 10; k++) {
      const y = 11.56 + k * 0.3;
      f.band(0.25, w - 0.25, y, y + 0.17, -0.21, t.windows[1], -0.46);
    }
    for (const x of [0.18, w - 0.18]) {
      tube(mass, f.point(x, -0.14), 14.84, f.point(w / 2, -0.14), 16.26, 0.082, t.slate);
    }
  });

  const start = ring([[98, -17.3]])[0];
  const { length, rect: strip, band, point } = face(mass, start, [102.3, 931.6]);
  const bays = 15, pitch = length / bays;
  band(0, length, deck - 0.62, deck, 2.26, t.silver, -2.26);
  band(0, length, head + 0.3, head + 0.41, 2.93, t.silver, -2.93);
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
    band(a, a + 0.16, head + 0.13, head + 0.31, 2.86, t.slate, -2.86);
  }
}
