import { FRONTAGE as t, leafTints } from '../materials.js';
import { face, lights, brickFace } from './StreetFront.js';
import { siding } from './MarketWings.js';
import { tube } from './NauticusSteel.js';

// The east dining terrace wraps the clipped corner. Keep the pale
// retaining panels on the mapped edge and cut the bed into the deck.
// River elevation: https://www.virginia.org/blog/post/wanderlove-williamsburg-norfolk/
export function plantedEdge(mass, f, l, r, terrace) {
  const { band, rect } = f;
  const cap = terrace + 0.65;
  band(l, r, terrace, cap, -0.035, t.cornice, -0.93);
  const bays = Math.ceil((r - l) / 1.85);
  for (let j = 0; j < bays; j++) {
    const u = l + (r - l) * j / bays, v = l + (r - l) * (j + 1) / bays;
    band(u + 0.012, v - 0.012, 0.17, cap, 0.068, t.lintel, -0.05);
  }
  band(l, r, cap, cap + 0.11, 0.082, t.precast, -0.99);
  band(l + 0.16, r - 0.16, cap + 0.11, cap + 0.14, -0.1, t.bronze, -0.85);
  const step = (r - l - 0.46) / (bays * 3);
  for (let j = 0; j < bays * 3; j++) {
    const x = l + 0.23 + step * (j + 0.5);
    const y = cap + 0.39 + j * 7 % 5 * 0.055;
    const skew = (j % 3 - 1) * 0.12;
    mass.loft(rect(x - step * 0.52, x + step * 0.52, -0.16, -0.82),
      rect(x + skew - 0.19, x + skew + 0.19, -0.26, -0.64),
      cap + 0.13, y, leafTints[j * 3 % 5], { cap: true });
    mass.loft(rect(x - 0.23, x + 0.23, -0.12, -0.52),
      rect(x - skew - 0.046, x - skew + 0.046, -0.16, -0.27),
      cap + 0.14, y + 0.13, leafTints[(j + 1) % 4], { cap: true });
  }
}

// Fold the warm board wall back behind the stair landing. Two recessed
// window banks face the water beneath a single blue-green shed canopy.
function terraceBay(mass, glass, f, start, terrace) {
  const { length: w, point, band, rect } = f;
  const l = start + 0.85, r = w - 0.78, mid = (l + r) / 2;
  const line = [point(start, -1.97), point(l, -2.76), point(r, -2.76), point(w, -2.02)];
  mass.block([...line, point(w, -5.8), point(start, -5.8)],
    { base: terrace, top: 4.45, tone: t.bronze, edges: false });
  for (const i of [0, 2]) {
    const cheek = face(mass, line[i], line[i + 1]);
    siding(cheek, 0, cheek.length, terrace, 4.44, i);
  }
  const wall = face(mass, line[1], line[2]);
  siding(wall, 0, wall.length, terrace, 1.93, 0);
  siding(wall, 0, wall.length, 3.62, 4.44, 2);
  for (const x of [l, mid, r]) {
    band(x - 0.18, x + 0.18, terrace, 4.45, -2.42, t.bronze, -2.85);
    band(x - 0.16, x + 0.16, 3.94, 4.45, -0.16, t.bronze, -2.46);
  }
  for (const x of [0, wall.length / 2]) {
    lights(glass, wall, x + 0.19, x + wall.length / 2 - 0.19, 1.93, 3.62, 3, t.slate);
  }
  band(l - 0.22, r + 0.22, 1.89, 2.01, -2.14, t.stone, -2.77);
  const front = rect(l - 0.44, r + 0.44, 0.48, 0.26);
  const back = rect(l - 0.21, r + 0.21, -2.53, -2.75);
  mass.loft(front, back, 3.31, 3.94, t.awnings[1], { cap: true, soffit: true });
  band(l - 0.44, r + 0.44, 3.13, 3.31, 0.48, t.patina, 0.26);
  for (const x of [l, mid, r]) tube(mass, point(x, 0.34), 3.3, point(x, -0.16), 4.01, 0.041, t.slate);
  plantedEdge(mass, f, start + 0.03, w, terrace);
}

// Local distance increases west along the long face of the east hip.
// The lower stair turns beneath the deck. Only the high return projects
// over the public walk. Keep the supporting wall behind the survey line.
export function riverSteps(mass, bricks, glass, f, backA, backB, upper, eastLip, westLip, terrace, deck) {
  const { length: w, point, band } = f;
  const bay = w / 5;
  const mid = w / 2, turn = mid + 4.2, landing = turn + 1.95;
  const half = (deck + terrace) / 2;

  // A wide lower flight fans into a shorter flight between two
  // masonry cheeks. Both runs are cut into the raised brick platform.
  const a = bay, b = 2 * bay;
  for (const [l, r, left, right] of [[0, a, backA, point(a, -6)], [b, w, point(b, -6), backB]]) {
    mass.block([point(l), point(r), right, left], { top: terrace, tone: t.precast, roof: t.stone, edges: false });
    band(l, r, 0.04, 0.18, 0.025, t.cornice, -0.06);
    band(l, r, terrace - 0.14, terrace, 0.045, t.lintel, -0.08);
    for (let i = 1; i < (r - l) / 1.56; i++) {
      const u = l + i * 1.56;
      band(u - 0.012, u + 0.012, 0.18, terrace - 0.14, 0.008, t.cornice);
    }
  }
  for (let j = 0; j < 6; j++) {
    const y = terrace * (j + 1) / 6;
    const d = -j * 0.36 - (j >= 3 ? 0.82 : 0);
    const inset = j < 3 ? 0 : 0.78;
    const back = j === 5 ? -6 : d - (j === 2 ? 1.18 : 0.36);
    band(a + inset, b - inset, 0, y, d, t.cornice, back);
    band(a + inset, b - inset, y - 0.046, y, d + 0.025, t.lintel, d);
  }
  for (const u of [a + 0.39, b - 0.39]) {
    band(u - 0.39, u + 0.39, terrace / 2, terrace, -1.9, t.precast, -6);
    band(u - 0.39, u + 0.39, terrace, terrace + 0.12, -1.86, t.lintel, -3.1);
  }

  // The dark glazed wall sits well back in the shade of the dining
  // room. Warm brick returns frame the opening under the stairs.
  const wall = face(mass, backA, backB);
  const pitch = wall.length / 5;
  brickFace(bricks, backA, backB, 4.45, t.masonry[4], terrace);
  for (let i = 0; i < 5; i++) {
    const l = i * pitch + 0.34, r = (i + 1) * pitch - 0.34;
    lights(glass, wall, l, r, terrace + 0.08, 4.19, 4, t.slate, i);
    wall.band(l, r, 3.48, 3.57, 0.13, t.bronze);
  }

  // The pale balcony flares over the entry and returns to the
  // stringer at the top of the stair. Keep its piers on the platform.
  const reach = 2.08;
  const rim = [eastLip, point(0, 2.78), point(a, 2.78), point(a + 1.4, 3.74),
    point(b, 3.74), point(mid, reach)];
  mass.block([...rim, point(mid), point(0)],
    { base: deck - 0.44, top: deck, tone: t.precast, edges: false, soffit: true });
  const guard = (p, q, y, n) => {
    for (const h of [0.48, 0.98]) tube(mass, p, y + h, q, y + h, 0.043, t.slate);
    for (let j = 0; j <= n; j++) {
      const at = p.map((v, i) => v + (q[i] - v) * j / n);
      tube(mass, at, y, at, y + 0.98, 0.038, t.slate);
    }
  };
  for (let i = 1; i < rim.length; i++) {
    const edge = face(mass, rim[i - 1], rim[i]);
    riverFascia(glass, edge, deck);
  }
  for (const u of [0.65, a - 0.54, b + 0.54]) {
    band(u - 0.43, u + 0.43, terrace, 4.46, -0.43, t.precast, -1.23);
    band(u - 0.51, u + 0.51, terrace, 1.42, -0.35, t.cornice, -1.31);
    const end = u < a ? 2.65 : 3.31;
    band(u - 0.22, u + 0.22, deck - 0.74, deck - 0.43, end, t.cornice, -1.23);
  }

  // A pair of channel stringers follows each flight from nosing to nosing.
  band(turn, landing, half - 0.26, half, reach, t.cornice, -2.08);
  band(landing - 0.38, landing, terrace, 4.46, -0.16, t.bronze, -2.05);
  brickFace(bricks, point(landing - 0.38, -0.16), point(landing, -0.16), 4.42, t.masonry[4], terrace, { rise: terrace });
  const rise = (half - terrace) / 12;
  const tread = (turn - mid) / 12;
  for (const upper of [false, true]) {
    const front = upper ? reach : -0.06, back = upper ? 0.06 : -reach;
    const start = upper ? deck : terrace, end = half;
    for (let i = 0; i < 12; i++) {
      const u = mid + i * tread, y = upper ? deck - i * rise : terrace + (i + 1) * rise;
      band(u, u + tread, y - rise - 0.07, y, front, t.cornice, back);
      band(u, u + tread, y - 0.034, y, front + 0.008, t.lintel, back);
    }
    for (const d of [front - 0.07, back + 0.07]) {
      const join = (h, radius, tone) => tube(mass, point(mid, d), start + h, point(turn, d), end + h, radius, tone);
      join(-0.13, 0.116, t.slate);
      join(0.98, 0.047, t.slate);
      join(0.52, 0.026, t.slate);
      for (let j = 0; j <= 4; j++) {
        const p = point(mid + 3 * tread * j, d);
        const y = start + (end - start) * j / 4;
        tube(mass, p, y - 0.14, p, y + 0.98, 0.04, t.slate);
      }
    }
  }
  // The parapet stops at the flight. On the far side a continuous
  // guard wraps the landing and leaves the turn open.
  guard(point(turn, reach - 0.07), point(landing - 0.07, reach - 0.07), half, 2);
  guard(point(landing - 0.07, reach - 0.07), point(landing - 0.07, -0.22), half, 2);
  guard(point(0, -0.17), point(a, -0.17), terrace, 4);
  guard(point(b, -0.17), point(mid - 0.18, -0.17), terrace, 2);

  // Carry the glazed return over the new wall, splaying back to
  // the stair cheek. Leave the switchback open all the way up.
  const edge = [point(landing + 0.12), point(landing + 0.12, 0.56),
    point(landing + 1.68, 1.54), point(w - 1.8, 1.54), westLip];
  mass.block([...edge, point(w)], { base: deck - 0.47, top: deck, tone: t.cornice,
    roof: t.lintel, soffit: true, edges: false });
  for (let i = 1; i < edge.length; i++) riverFascia(glass, face(mass, edge[i - 1], edge[i]), deck);
  terraceBay(mass, glass, f, landing, terrace);

  riverWindows(mass, glass, upper, deck, 5, 2);
}

// Fold the pale slab edge and the low blue glass around the stair
// landing and both chamfers. The top of the screen stays open below
// the timber rail so the lower row of windows is visible from the water.
export function riverFascia(glass, { band, point, length }, deck) {
  band(0, length, deck - 0.47, deck + 0.07, 0.045, t.lintel, -0.15);
  band(0, length, deck - 0.54, deck - 0.47, 0, t.recess, -0.22);
  band(0, length, deck + 0.07, deck + 0.14, 0, t.silver, -0.14);
  const count = Math.ceil(length / 1.52), pitch = length / count;
  for (let j = 0; j < count; j++) {
    const a = j * pitch;
    band(a - 0.033, a + 0.033, deck + 0.14, deck + 1.08, 0, t.slate, -0.09);
    glass.panel(point(a + 0.033), point(a + pitch - 0.033), deck + 0.14, deck + 0.81,
      t.windows[3], -0.046, t.sky);
  }
  band(0, length, deck + 0.81, deck + 0.86, 0, t.silver, -0.1);
  band(0, length, deck + 1.06, deck + 1.16, 0.04, t.bronze, -0.14);
}

// Wrap the upper dining room around the two diagonal returns. One
// broad lower light and a shorter sky-facing transom share a deep
// aluminium frame. The outer piers flare to carry the projecting roof.
export function riverWindows(mass, glass, wall, deck, bays, doors = 0) {
  const { band, length, point, rect } = wall;
  const pitch = (length - 0.48) / bays;
  band(0, length, deck, 9.94, 0.07, t.slate, -0.06);
  for (let i = 0; i < bays; i++) {
    const l = 0.24 + i * pitch, r = l + pitch;
    const sill = i < doors ? deck + 0.04 : deck + 0.36;
    band(l, r, deck, sill, 0.24, t.silver);
    if (i >= doors) {
      band(l, r, sill - 0.13, sill, 0.46, t.lintel, 0.21);
      band(l, r, sill - 0.22, sill - 0.13, 0.32, t.slate, 0.21);
    }
    for (let j = 0; j < 4; j++) {
      const u = l + j * pitch / 4;
      const a = point(u + 0.036), b = point(u + pitch / 4 - 0.036);
      const door = i < doors && (j === 1 || j === 2);
      glass.panel(a, b, sill, 7.5, door ? t.windows[1] : t.windows[2], 0.09, t.sky);
      glass.panel(a, b, 7.62, 9.12, t.windows[3], 0.09, t.sky);
      if (j) band(u - 0.034, u + 0.034, sill, 9.12, j === 2 ? 0.32 : 0.21, t.silver);
      if (door) band(u, u + pitch / 4, deck + 0.92, deck + 1.02, 0.23, t.slate);
    }
    band(l, r, 7.5, 7.62, 0.33, t.silver);
    band(l, r, 9.12, 9.36, 0.39, t.slate);
  }
  for (let i = 0; i <= bays; i++) {
    const u = 0.24 + i * pitch;
    band(u - 0.24, u + 0.24, deck, 9.94, 0.43, t.lintel, -0.12);
    // Splay the corbels up to the soffit, stopping at the end of
    // each face where the next bank of glazing turns the corner.
    const bracket = (w, d) => rect(Math.max(0, u - w), Math.min(length, u + w), d, 0.41);
    mass.loft(bracket(0.19, 0.49), bracket(0.6, 1.36), 8.5, 9.94, t.lintel, { cap: true });
    band(u - 0.2, u + 0.2, 9.94, 10.08, 1.36, t.slate, 0.41);
    for (const side of [-1, 1]) {
      const x = u + side * 0.24;
      band(x - 0.046, x + 0.046, deck, 9.45, 0.45, t.cornice, 0.09);
    }
  }
  band(0, length, 9.36, 9.94, 0.29, t.recess);
  for (const y of [9.36, 9.56, 9.76]) band(0, length, y, y + 0.07, 0.38, t.windows[2], 0.29);
}
