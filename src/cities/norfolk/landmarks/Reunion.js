import { FRONTAGE as t } from '../materials.js';
import { face, lights } from './StreetFront.js';
import { roofSheets } from './parts.js';

// Virginia Housing's Sykes market study, p. 87. The corner windows
// continue around the return under one deep, pale roof. Use the two
// actual street bearings for the mitre and for the bands below it.
export function reunionCorner(mass, glass, decks, ring) {
  const wood = face(mass, ring[0], ring[1]), drive = face(mass, ring[9], ring[0]);
  const end = drive.length, width = 7.8, depth = 7.4;
  const [x, z] = ring[0], [u, v] = wood.point(0, 1), [a, b] = drive.point(end, 1);
  const scale = 1 / (1 + (u - x) * (a - x) + (v - z) * (b - z));
  const mitre = d => [x + d * scale * (u + a - 2 * x), z + d * scale * (v + b - 2 * z)];
  const outline = d => [mitre(d), wood.point(width, d), wood.point(width, -depth), drive.point(end - depth, d)];
  const slab = (d, base, top, tone) =>
    mass.block(outline(d), { base, top, tone, edges: false, soffit: true });

  // The lower glazing sits behind the slab ends. Keep the columns
  // within the grass strip beside the through walk.
  slab(0.28, 0, 3.48, t.slate);
  slab(0.89, 3.48, 13.9, t.slate);
  for (const y of [3.48, 6.81, 10.14, 13.47]) {
    slab(1.27, y, y + 0.18, t.tires);
    slab(1.28, y + 0.18, y + 0.23, t.silver);
  }
  for (const [floor, y] of [0, 3.71, 7.04, 10.37].entries()) {
    const p = outline(floor ? 0.89 : 0.28);
    for (const wall of [face(mass, p[0], p[1]), face(mass, p[3], p[0])]) {
      const w = wall.length;
      lights(glass, wall, 0.16, w - 0.16, y + 0.23, y + 2.99, 6, t.tires, floor);
      for (const j of [0, 3, 6]) {
        const m = 0.16 + j * (w - 0.32) / 6;
        wall.band(m - 0.064, m + 0.064, y + 0.15, y + 3.07, 0.114, t.silver);
      }
      wall.panel(0.16, w - 0.16, y + 2.44, y + 2.52, t.slate, 0.095);
      if (!floor) for (const m of [0.22, w - 0.22]) wall.band(m - 0.17, m + 0.17, 0, 3.48, 0.3, t.recess);
    }
  }

  const tower = outline(0.49);
  slab(0.49, 13.9, 16.33, t.slate);
  tower.forEach((p, i) => {
    const wall = face(mass, p, tower[(i + 1) % 4]);
    lights(glass, wall, 0.19, wall.length - 0.19, 14.14, 16.27, 6, t.silver, i);
  });
  const roof = [mitre(1.72), wood.point(8.85, 1.72), wood.point(8.85, -8.53), drive.point(end - 8.53, 1.72)];
  mass.block(roof, { base: 16.33, top: 16.56, tone: t.lintel, edges: false, soffit: true });
  mass.block(roof, { base: 16.56, top: 16.75, tone: t.tires, edges: false });
  roofSheets(decks, roof, 16.77, 0);
  return { wood: width, drive: end - depth };
}

// Door centres on the two paved approaches. Carry the head and roof
// over the recess, with the landing flush to the existing sidewalk.
export function reunionEntry(mass, glass, f, x) {
  const { point, band } = f;
  const l = x - 2.62, r = x + 2.62;
  const back = face(mass, point(l, -1.12), point(r, -1.12));
  band(l, r, 0, 0.023, 0.23, t.precast, -1.12);
  band(l, r, 3.26, 14.06, 0, t.slate, -1.13);
  band(l, r, 14.06, 14.21, 0.18, t.tires, -1.16);
  lights(glass, back, 0.12, 5.12, 0.04, 3.25, 4, t.tires);
  back.band(0, 5.24, 2.36, 2.47, 0.13, t.silver);
  for (const s of [-1, 1]) {
    const m = 2.62 + s * 0.13;
    back.band(m - 0.025, m + 0.025, 0.82, 1.63, 0.18, t.silver, 0.07);
    const jamb = x + s * 2.48;
    band(jamb - 0.14, jamb + 0.14, 0, 3.26, 0.12, t.slate, -1.12);
  }
  band(l - 0.24, r + 0.24, 3.12, 3.22, 2.24, t.lintel, -0.78);
  band(l - 0.28, r + 0.28, 3.22, 3.49, 2.28, t.slate, -0.78);
  for (const [i, y] of [3.73, 7.06, 10.39].entries()) {
    lights(glass, f, l + 0.38, r - 0.38, y + 0.1, y + 2.92, 4, t.silver, i);
    band(l, r, y + 2.95, y + 3.07, 0.15, t.silver);
  }
  return { left: l, right: r, inset: [point(l), point(l, -1.12), point(r, -1.12), point(r)] };
}
