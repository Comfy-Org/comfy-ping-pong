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
    if (!front) return;
    for (let j = 0; j <= n; j++) {
      const x = j * bay;
      const column = r => Array.from({ length: 12 }, (_, k) =>
        point(x + r * Math.cos(k * Math.PI / 6), 0.39 + r * Math.sin(k * Math.PI / 6)));
      mass.loft(column(0.52), column(0.42), 6.71, 15.09, t.precast);
      for (const [base, top] of [[6.29, 6.71], [15.09, 15.69]]) {
        band(x - 0.67, x + 0.67, base, top, 1.05, t.lintel);
      }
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

export function slover(mass, { ring }, surfaces) {
  const { glass, decks, formwork } = surfaces;
  const split = [-23.57, 784.75];
  seaboard(mass, surfaces, [...ring.slice(7, 17), split]);
  const podium = [split, ...ring.slice(17), ...ring.slice(0, 8)];
  mass.block(podium, { top: 12.1, tone: t.slate, roof: t.roofs[1], edges: false });
  roofSheets(decks, podium, 12.13, 0);
  around(mass, podium, (f, i) => {
    if (f.length >= 3 && i < podium.length - 4) curtain(mass, glass, f, 0, 12.1, 3, false);
  });

  // The diamond screen spans the glazed forum, set back from the
  // street between the old stone wing and the projecting entrance.
  const line = face(mass, ring[4], ring[7]);
  const forum = face(mass, line.point(0, 0.12), line.point(line.length, 0.12));
  curtain(mass, glass, forum, 0, 12.1, 3, false);
  doors(forum, forum.length * 0.32, 1.15, t.bronze, 3.12);
  const dx = forum.length / 4, dy = 2.03;
  for (let row = 0; row < 4; row++) {
    for (let i = 0; i < 8; i++) {
      const a = 3.81 + row * dy;
      const hi = (i + row) % 2;
      bar(mass, forum, i * dx / 2, a + hi * dy, (i + 1) * dx / 2,
        a + (1 - hi) * dy, 0.109, 0.43, t.silver);
    }
  }
  forum.band(0, forum.length, 3.56, 3.81, 1.28, t.slate);
  // The upper screen bridges the two short returns beside the portal.
  const portal = face(mass, ring[0], ring[1]);
  const bay = portal.length / 3;
  for (let i = 0; i <= 3; i++) {
    portal.band(i * bay - 0.24, i * bay + 0.24, 0, 5.38, 0.21, t.precast);
  }
  doors(portal, bay * 1.5, 1.08, t.bronze, 3.06);
  portal.band(0, portal.length, 5.2, 5.67, 0.28, t.precast);
  portal.band(0, portal.length, 12.1, 12.32, 2.27, t.slate, -3.7);
  portal.band(0, portal.length, 10.92, 11.03, 0.23, t.silver);
  for (const x of [0.18, portal.length - 0.18]) {
    portal.band(x - 0.08, x + 0.08, 10.96, 12.12, 0.22, t.slate);
  }
  for (let i = 0; i <= 9; i++) {
    const x = i * portal.length / 9;
    portal.band(x - 0.052, x + 0.052, 12.32, 12.51, 2.33, t.silver, -3.68);
  }
  const gallery = (outline, base, high, floors) => {
    mass.block(outline, { base, top: high, tone: t.slate, roof: t.roofs[1], edges: false });
    around(mass, outline, f => curtain(mass, glass, f, base, high, floors, floors > 1));
    roofSheets(decks, outline, high + 0.036, 0);
  };
  gallery(portal.rect(0.44, portal.length - 0.44, -0.82, -7.8), 12.1, 16.19, 1);
  gallery([[-61.6, 753], [-48.5, 754.9], [-47.6, 758.3], [-32.7, 754.73],
    [-26.7, 778.86], [-47.4, 782.63], [-61.6, 782.6]], 12.1, 21.1, 2);
  gallery([[-59.1, 757.1], [-47.3, 758.98], [-36.2, 756.4],
    [-31.9, 774.3], [-59.1, 779.78]], 21.1, 25.68, 1);
  // A pair of folded fins rises above the stone stair enclosure.
  const stair = face(mass, [-49.4, 758.25], [-45.83, 758.25]);
  stair.band(0, stair.length, 12.1, 27.45, 0.6, t.cornice, -6.84);
  brickFace(formwork, stair.point(0, 0.6), stair.point(stair.length, 0.6), 27.45, t.lintel, 12.1);
  for (const side of [-1, 1]) {
    const x = stair.length / 2 + 0.15 * side;
    const fin = v => stair.rect(v - 0.07, v + 0.07, 0.18, -3.4);
    mass.loft(fin(x), fin(x + 1.95 * side), 27.45, 29.68, t.silver, { cap: true });
  }
}
