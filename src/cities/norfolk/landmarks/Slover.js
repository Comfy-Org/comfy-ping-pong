import { FRONTAGE as t } from '../materials.js';
import { around, brickFace, face, lights, sash } from './StreetFront.js';
import { bar, doors, fanlight, roundel } from './NorthTrim.js';
import { roofSheets } from './parts.js';

// Only the fan above the spring line is curved. Leave the rectangular
// glazing below it clear, including the tall central entrance.
function arch(mass, f, x, r, depth, tone) {
  const section = a => {
    const w = Math.max(0.004, r * Math.cos(a));
    return f.rect(x - w, x + w, depth, depth - 0.07);
  };
  for (let j = 0; j < 10; j++) {
    const a = j * Math.PI / 20, b = (j + 1) * Math.PI / 20;
    mass.loft(section(a), section(b), 4.28 + r * Math.sin(a), 4.28 + r * Math.sin(b), tone);
  }
}

// Seaboard and the new library share one mapped footprint. Split it
// along the west wall of the old building, keeping the notch for the
// library court and the full curve around the neighbouring ramp.
function seaboard(mass, { glass, formwork, decks }, ring) {
  const roof = 17.85;
  mass.block(ring, { top: roof, tone: t.precast, roof: t.roofs[0], edges: false });
  roofSheets(decks, ring, roof + 0.025, 0);
  around(mass, ring, (f, i) => {
    const { band, point, length: w } = f;
    if (w < 2 || i === ring.length - 1) return;
    const front = i === 3;
    const n = front ? 3 : Math.max(1, Math.round(w / 5.5)), bay = w / n;
    brickFace(formwork, point(0), point(w), roof, t.lintel, 0, { scale: 2.4 });
    band(0, w, 0, 0.86, 0.065, t.cornice);
    band(0, w, 5.98, 6.29, 0.25, t.precast);
    band(0, w, 15.69, 15.97, 0.38, t.cornice);
    band(-0.21, w + 0.21, 15.97, 16.32, 0.69, t.lintel);
    band(-0.08, w + 0.08, roof, roof + 0.2, 0.18, t.precast, -0.41);
    for (let j = 0; j < n; j++) {
      const x = (j + 0.5) * bay, entry = front && j === 1;
      // Return the rusticated courses to the arched window openings.
      for (let k = 0; k < 10; k++) {
        const a = 0.89 + 0.51 * k;
        const half = k < 7 ? 1.15 : Math.sqrt(Math.max(0, 1.32 - (a - 4.38) ** 2));
        for (const [l, r] of [[j * bay, x - half], [x + half, (j + 1) * bay]]) {
          band(l, r, a, a + 0.47, 0.12, t.precast);
        }
      }
      arch(mass, f, x, 1.18, 0.156, t.cornice);
      arch(mass, f, x, 1.03, 0.18, t.lancet);
      fanlight(mass, f, x, 4.28, 1.03, t.bronze, 0.22);
      lights(glass, f, x - 1.04, x + 1.04, entry ? 0.04 : 1.18, 4.28, 2, t.bronze, j);
      if (entry) {
        doors(f, x, 0.98, t.bronze, 3.27);
        band(x - 2, x + 2, 5.67, 6.1, 1.27, t.lintel);
        for (const side of [-1, 1]) {
          const a = x + side * 1.63;
          mass.loft(f.rect(a - 0.22, a + 0.22, 0.35, 0), f.rect(a - 0.32, a + 0.32, 1.18, 0),
            4.66, 5.67, t.cornice);
        }
      } else band(x - 1.16, x + 1.16, 1.04, 1.19, 0.2, t.lintel);
      sash(glass, f, x, 1.96, 7.17, 10.83, j, 0.045);
      sash(glass, f, x, 1.71, 12.54, 14.55, j + 2, 0.045);
      for (const y of [7, 11, 12.36]) band(x - 1.24, x + 1.24, y, y + 0.17, 0.29, t.lintel);
      if (!front) continue;
      mass.loft(f.rect(x - 1.35, x + 1.35, 0.34, 0), f.rect(x - 0.02, x + 0.02, 0.34, 0),
        11.17, 11.85, t.precast, { cap: true });
    }
    // Project the cornice in courses over the two public elevations.
    // Keep the quoins clear of the reveals at the ends of the portico.
    if (i <= 6) {
      band(-0.17, w + 0.17, 15.36, 15.63, 0.54, t.lintel);
      band(-0.21, w + 0.21, 15.63, 15.89, 0.49, t.cornice);
      const teeth = Math.round(w / 0.52);
      for (let k = 0; k < teeth; k++) {
        const x = (k + 0.5) * w / teeth;
        band(x - 0.14, x + 0.14, 15.64, 15.94, 0.67, t.lintel, 0.46);
      }
      for (const x of [0, w]) {
        const sign = x ? -1 : 1;
        for (let k = 0; k < 15; k++) {
          const y = 6.32 + k * 0.6, a = x + sign * (k % 2 ? 0.42 : 0.74);
          band(Math.min(a, x), Math.max(a, x), y, y + 0.56, 0.16, t.precast);
        }
      }
    }
    if (!front) return;
    // The central balcony runs out over the arch on paired corbels.
    const mid = w / 2;
    band(mid - 2.18, mid + 2.18, 6.09, 6.45, 1.48, t.lintel);
    band(mid - 2.12, mid + 2.12, 7.23, 7.38, 1.44, t.lintel, 1.1);
    for (let j = -6; j <= 6; j++) {
      const x = mid + j * 0.313;
      const post = r => f.rect(x - r, x + r, 1.27 + r, 1.27 - r);
      mass.loft(post(0.13), post(0.064), 6.45, 7, t.precast);
      mass.loft(post(0.064), post(0.118), 7, 7.23, t.lintel);
    }
    for (const sign of [-1, 1]) {
      const x = mid + sign * 1.96;
      band(x - 0.16, x + 0.16, 6.45, 7.38, 1.43, t.precast, 0.08);
    }
    for (let j = 0; j <= n; j++) {
      const x = j * bay;
      const column = r => Array.from({ length: 12 }, (_, k) =>
        point(x + r * Math.cos(k * Math.PI / 6), 0.59 + r * Math.sin(k * Math.PI / 6)));
      band(x - 0.67, x + 0.67, 6.29, 6.63, 1.27, t.lintel);
      mass.loft(column(0.64), column(0.51), 6.63, 6.92, t.cornice);
      mass.loft(column(0.51), column(0.43), 6.92, 14.84, t.lintel);
      mass.loft(column(0.43), column(0.69), 14.84, 15.42, t.precast);
      band(x - 0.71, x + 0.71, 15.42, 15.89, 1.31, t.lintel);
    }
    mass.loft(f.rect(-1, w + 1, 1.19, -2.83), f.rect(w / 2 - 0.04, w / 2 + 0.04, 1.19, -2.83),
      16.29, 19.49, t.precast, { cap: true, soffit: true });
    band(-1.12, w + 1.12, 15.9, 16.37, 1.33, t.lintel);
    for (const end of [-1.13, w + 1.13]) bar(mass, f, end, 16.34, w / 2, 19.57, 0.26, 1.37, t.lintel);
    roundel(mass, f, w / 2, 17.58, 0.94, 1.25, t.cornice);
    roundel(mass, f, w / 2, 17.58, 0.72, 1.31, t.lintel);
  });
  const gable = face(mass, ring[3], ring[4]);
  const hip = (d, inset) => gable.rect(-5 + inset, gable.length + 5 - inset, -d, -34 + d);
  mass.loft(hip(1, 0), hip(8, 7), roof, 20.45, t.slate, { cap: true });
}

// Each step has its own floor lines and parapet. Continue the glass
// around the returns so the upper galleries read from Atlantic too.
function curtain(mass, glass, f, base, top, floors, piers) {
  const { length: w, band } = f;
  const pitch = (top - base) / floors, bays = Math.max(1, Math.round(w / 4.3));
  for (let i = 0; i < floors; i++) {
    const y = base + pitch * i;
    lights(glass, f, 0, w, y, y + pitch - 0.18, bays * 3, t.slate, i);
    band(0, w, y + pitch - 0.18, y + pitch, 0.15, t.windows[2]);
    band(0, w, y + pitch - 0.86, y + pitch - 0.79, 0.12, t.slate);
  }
  for (let i = 0; i <= bays; i++) {
    const x = w * i / bays, r = piers ? 0.29 : 0.058;
    band(x - r, x + r, base, top, piers ? 0.61 : 0.17, piers ? t.precast : t.slate);
  }
}

// The forum is one tall sheet of glass between the masonry walls.
// Set the diagonal grid out from the jambs, without floor spandrels
// across the reflections. The entrance falls on the mapped walk.
function forumWall(mass, glass, ring) {
  const f = face(mass, ring[4], ring[7]);
  const { point, length: w, band } = f;
  const door = Math.hypot(ring[6][0] - ring[4][0], ring[6][1] - ring[4][1]);
  const sill = 3.64, head = 14.18;
  band(0, w, 12.1, head, 0, t.slate, -5.4);
  band(0, w, head, head + 0.21, 0.19, t.silver, -5.42);
  lights(glass, f, 0, w, 0, sill, 12, t.slate);
  doors(f, door, 1.1, t.silver, 2.83);
  for (const x of [door - 1.23, door + 1.23, w - 0.16]) {
    band(x - 0.12, x + 0.12, 0, sill, 0.23, t.silver);
  }
  glass.panel(point(0), point(w), sill, head, t.lancet, 0.06, t.officeGlass[2]);
  const dx = w / 6, dy = (head - sill) / 4;
  for (let j = 0; j < 4; j++) {
    const y = sill + j * dy;
    for (let i = 0; i < 6; i++) {
      const up = (i + j) % 2;
      bar(mass, f, i * dx, y + up * dy, (i + 1) * dx, y + (1 - up) * dy, 0.077, 0.16, t.slate);
    }
  }
  // Fold a pair of silver ribbons above the deep entrance canopy.
  // Vary the reach with the height so the folds cast onto each other.
  band(0, w, sill - 0.23, sill, 1.55, t.slate);
  band(0, w, sill - 0.11, sill, 1.59, t.silver, 1.53);
  for (let i = 0; i < 6; i++) {
    for (const s of [-1, 1]) {
      const strip = u => {
        const curl = Math.sin(Math.PI * u);
        const x = (i + 0.5 + s * (0.48 * u + 0.14 * curl)) * dx;
        const reach = 1.23 + s * 0.31 + 0.59 * curl;
        const r = 0.07 + 0.19 * curl;
        return f.rect(x - r, x + r, reach, reach - 0.79);
      };
      const rise = (1.23 + 0.31 * s + 0.18 * Math.sin(3 * i)) / 25;
      for (let k = 0; k < 5; k++) {
        mass.loft(strip(k / 5), strip((k + 1) / 5), sill + rise * k ** 2,
          sill + rise * (k + 1) ** 2, s > 0 ? t.silver : t.exchangeStone, { cap: k === 4 });
      }
    }
  }
  return f;
}

// The low pavilion turns toward Plume. Pull the glazing behind the
// buff brick frames and rake the open sunshade out over the terrace.
function streetPavilion(mass, { glass, bricks }, portal, inset) {
  const { length: w, point, band, rect } = portal;
  const bay = w / 3;
  const back = face(mass, point(0, -inset), point(w, -inset));
  for (let i = 0; i < 3; i++) {
    const a = i * bay, b = a + bay;
    lights(glass, back, a, b, 0, 5.36, 2, t.bronze, i);
    doors(back, (a + b) / 2, 1.06, t.silver, 3.08);
    band(a, b, 5.24, 5.63, 0.13, t.precast, -inset);
    band(a, b, 5.18, 5.24, 0.06, t.shop, -inset);
  }
  for (let i = 0; i <= 3; i++) {
    const l = Math.max(0, i * bay - 0.33), r = Math.min(w, i * bay + 0.33);
    band(l, r, 0, 5.63, 0.13, t.precast, -inset);
    brickFace(bricks, point(l, 0.13), point(r, 0.13), 5.63, t.wainwrightBrick, 0, { scale: 1 });
  }
  const upper = face(mass, point(0, -0.14), point(w, -0.14));
  band(0, w, 5.63, 12.1, -0.15, t.glass, -inset);
  lights(glass, upper, 0, w, 5.63, 10.02, 6, t.slate, 1);
  lights(glass, upper, 0, w, 10.02, 11.52, 12, t.slate, 2);
  band(0, w, 9.74, 10.05, 0.04, t.slate, -0.15);
  const shade = d => rect(-0.46, w + 0.46, d, d - 0.17);
  for (let j = 0; j < 13; j++) {
    const d = j * 0.235, y = 11.46 + 0.29 * d;
    mass.loft(shade(d), shade(d - 0.036), y, y + 0.105, t.silver, { cap: true, soffit: true });
  }
  for (let i = 0; i <= 6; i++) {
    const x = i * w / 6;
    const rib = d => rect(x - 0.061, x + 0.061, d, d - 0.48);
    mass.loft(rib(0.12), rib(2.87), 11.31, 12.11, t.slate, { cap: true, soffit: true });
    band(x - 0.05, x + 0.05, 5.63, 11.5, 0.027, t.slate, -0.15);
  }
  band(-0.46, w + 0.46, 12.09, 12.39, 2.88, t.silver, 2.77);
}

// The high wing has a deep masonry grid with bronze reveals. Its
// street face stays vertical behind the angled glass pavilion.
function upperWing(mass, { glass, formwork, decks }, forum) {
  // Offset the return from the glass itself so the deep stone reveals
  // stay behind the forum even at its oblique junction with the stair.
  const setback = 2.6;
  const outline = [[-62.12, 752.1], [-48.63, 752.15], forum.point(-1.2, -setback),
    forum.point(forum.length - 1.4, -setback), [-26.7, 778.86], [-47.4, 782.63], [-62.12, 782.6]];
  const top = 29.35;
  mass.block(outline, { base: 12.1, top, tone: t.bronze, roof: t.roofs[1], edges: false });
  roofSheets(decks, outline, top + 0.036, 0);
  around(mass, outline, (f, i) => {
    if (i > 3) {
      curtain(mass, glass, f, 12.1, top, 4, true);
      return;
    }
    const { length: w, point, band } = f;
    const count = i === 0 ? 3 : Math.round(w / 4.1);
    const bay = w / count;
    for (let j = 0; j < count; j++) {
      const l = j * bay, r = l + bay;
      for (let k = 0; k < 4; k++) {
        const y = 12.1 + 4.2 * k;
        lights(glass, f, l, r, y, y + 3.88, 2, t.bronze, j + k);
        band(l, r, y + 3.88, y + 4.2, 0.31, t.cornice);
        band(l, r, y + 3.75, y + 3.88, 0.34, t.bronze);
      }
    }
    for (let j = 0; j <= count; j++) {
      const l = j * bay - 0.42, r = j * bay + 0.42;
      band(l, r, 12.1, top, 0.91, t.precast);
      brickFace(formwork, point(l, 0.91), point(r, 0.91), top, t.lintel, 12.1, { scale: 2 });
    }
    band(-0.44, w + 0.44, top - 0.46, top + 0.14, 0.94, t.lintel, -0.23);
  });
  const stair = face(mass, [-49.4, 758.6], [-46.48, 758.6]);
  stair.band(0, stair.length, 12.1, 28.04, 0.6, t.cornice, -6.84);
  brickFace(formwork, stair.point(0, 0.6), stair.point(stair.length, 0.6), 28.04, t.lintel, 12.1);
  for (const side of [-1, 1]) {
    const x = stair.length / 2 + side * 0.82;
    const fin = v => stair.rect(v - 0.095, v + 0.095, 0.28, -3.4);
    mass.loft(fin(x), fin(x + 0.36 * side), 28.04, 31.52, t.silver, { cap: true });
  }
}

export function slover(mass, { ring }, surfaces) {
  const { glass, decks } = surfaces;
  const split = [-23.57, 784.75];
  seaboard(mass, surfaces, [...ring.slice(7, 17), split]);
  const portal = face(mass, ring[0], ring[1]);
  const w = portal.length, inset = 0.92;
  const podium = [split, ...ring.slice(17), portal.point(0, -inset), portal.point(w, -inset),
    ...ring.slice(2, 5), ring[7]];
  mass.block(podium, { top: 12.1, tone: t.slate, roof: t.roofs[1], edges: false });
  roofSheets(decks, podium, 12.13, 0);
  around(mass, podium, (f, i) => {
    if (i === podium.length - 6 || i >= podium.length - 2) return;
    if (f.length >= 2) curtain(mass, glass, f, 0, 12.1, 3, false);
  });
  const forum = forumWall(mass, glass, ring);
  streetPavilion(mass, surfaces, portal, inset);
  const terrace = portal.rect(0.34, w - 0.34, -1.26, -7.8);
  mass.block(terrace, { base: 12.1, top: 17.09, tone: t.slate, roof: t.roofs[1], edges: false });
  around(mass, terrace, f => curtain(mass, glass, f, 12.1, 17.09, 1, false));
  roofSheets(decks, terrace, 17.12, 0);
  upperWing(mass, surfaces, forum);
}
