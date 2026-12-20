import { FRONTAGE } from '../materials.js';
import { around, face } from './StreetFront.js';

const { recess, windows, slate, sky, silver, precast, officeGlass, lintel, roofs, bronze, shop } = FRONTAGE;
const arcade = 5.85;

// Keep the panes in a single reflective mesh. The opaque framing,
// floor edges and returns stay in the downtown massing batch.
function pane(glass, f, l, r, y, h, bottom, top, depth = 0.052) {
  glass.panel(f.point(l), f.point(r), y, h, bottom, depth, top);
}

function curtain(glass, f, base, top, rows, columns) {
  const { length: w, band, panel } = f;
  const dx = w / columns, dy = (top - base) / rows;
  for (let j = 0; j < columns; j++) {
    const a = j * dx;
    pane(glass, f, a, a + dx, base, top, windows[1], officeGlass[j % 2]);
    band(a, a + 0.078, base, top, 0.17, slate);
    panel(a, a + 0.04, base, top, silver, 0.18);
  }
  for (let j = 0; j < rows; j++) {
    const y = base + dy * j;
    band(0, w, y, y + 0.34, 0.15, slate);
    panel(0, w, y + 0.34, y + 0.42, windows[3], 0.16);
  }
}

// Paired floors share a deep stone surround. Alternate the pale
// spandrels with dark bronze panels and narrow transom lights.
function offices(glass, f, base, top, floors, bays) {
  const { length: w, band, panel } = f;
  const pier = 0.87, pitch = (w - pier) / bays, dy = (top - base) / floors;
  for (let j = 0; j <= bays; j++) {
    const x = j * pitch;
    band(x, x + pier, base, top, 0.46, precast);
    panel(x + 0.04, x + pier - 0.04, base, top, lintel, 0.47);
    if (j === bays) break;
    const a = x + pier, b = x + pitch;
    for (let k = 0; k < floors; k++) {
      const y = base + dy * k, head = y + dy;
      const seed = (j * 17 + k * 7) % 23;
      const sill = y + (k % 2 ? 0.94 : 0.54);
      panel(a, b, y, sill, k % 2 ? bronze : slate, 0.08, windows[2]);
      pane(glass, f, a, b, sill, head - 0.75, windows[2], officeGlass[seed % 4], 0.09);
      pane(glass, f, a, b, head - 0.69, head - 0.14, windows[1], seed < 4 ? shop : officeGlass[2], 0.09);
      if (seed % 5 === 0) panel(a, b, head - 1.47, head - 0.79, windows[3], 0.113, silver);
      panel(a, b, head - 0.75, head - 0.69, bronze, 0.13);
      for (const t of [1 / 3, 2 / 3]) {
        const u = a + (b - a) * t;
        panel(u - 0.047, u + 0.047, sill, head - 0.14, slate, 0.15);
      }
    }
  }
  for (let j = 0; j < floors; j += 2) {
    const y = base + dy * j;
    band(0, w, y - 0.18, y + 0.55, 0.43, lintel);
  }
  band(-0.15, w + 0.15, top - 0.14, top + 0.52, 0.58, lintel, -0.21);
}

// Recess the shop fronts behind full-height piers. Keep the column
// toes and the dark floor within the mapped walls at walking height.
function colonnade(glass, f, bays, door = -1) {
  const { length: w, band } = f;
  const pier = 0.96, pitch = (w - pier) / bays;
  band(0, w, 0, 0.043, 0.09, slate, -2.14);
  band(-0.2, w + 0.2, arcade - 0.52, arcade, 1.04, lintel, -2.13);
  band(-0.22, w + 0.22, arcade - 0.64, arcade - 0.52, 1.08, slate, -2.1);
  for (let j = 0; j <= bays; j++) {
    const x = j * pitch;
    band(x, x + pier, 0.04, 0.51, 0.16, slate, -1.17);
    band(x, x + pier, 0.51, arcade - 0.64, 0.12, lintel, -1.09);
    if (j === bays) break;
    const a = x + pier, b = x + pitch;
    for (let i = 0; i < 4; i++) {
      const l = a + i * (b - a) / 4, r = l + (b - a) / 4;
      const entry = j === door && (i === 1 || i === 2);
      pane(glass, f, l, r, entry ? 0.1 : 0.52, 3.26, recess, entry ? shop : officeGlass[1], -1.85);
      pane(glass, f, l, r, 3.38, 5.16, windows[2], sky, -1.85);
      band(l, l + 0.067, 0.07, 5.19, -1.75, silver, -1.95);
    }
    band(a, b, 3.26, 3.38, -1.77, silver, -1.98);
    if (door === j) {
      band(a - 0.49, b + 0.49, 3.72, 4.13, 2.13, slate, -2);
      band(a - 0.54, b + 0.54, 4.13, 4.24, 2.16, silver, -2);
    }
  }
}

// The two lanterns on Charlotte have thin overhanging cornices,
// recessed white roofs and vertical metal fins around the glass.
function lantern(mass, glass, ring, base, top) {
  mass.block(ring, { base, top: top - 0.49, tone: slate, roof: lintel, edges: false });
  around(mass, ring, (f) => {
    const { length: w, band, panel } = f;
    const n = Math.round(w / 1.38);
    curtain(glass, f, base, top - 0.5, 1, n);
    for (let i = 0; i <= n; i++) {
      const t = w * i / n;
      band(t - 0.05, t + 0.05, base, top - 0.43, 0.63, silver);
    }
    panel(0, w, base + 1.56, base + 1.69, slate, 0.19);
    band(-1.08, w + 1.08, top - 0.62, top - 0.38, 1.12, slate, -0.45);
    band(-1.23, w + 1.23, top - 0.38, top - 0.12, 1.25, lintel, -0.6);
    band(-1.23, w + 1.23, top - 0.12, top, 1.25, silver, 0.95);
    band(0.85, w - 0.85, top - 0.49, top - 0.35, -0.86, roofs[1], -1.12);
  });
}

// 440 Monticello. The plaza sees a four-bay corner tower and a longer
// eight-bay wing. The glazed slot runs down to the Charlotte entrance.
// Bilinear coordinates retain the slight skew of the four OSM corners.
export function plazaTower(mass, glass, { ring, top }) {
  const [ne, se, sw, nw] = ring;
  const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const at = (u, v) => mix(mix(nw, ne, u), mix(sw, se, u), v);
  const plan = (l, t, r, b) => [at(l, t), at(r, t), at(r, b), at(l, b)];
  const west = 0.287, east = 0.402, seam = 0.547;
  const front = (l, r) => face(mass, at(l, 0), at(r, 0));
  const side = (l, r) => face(mass, at(0, l), at(0, r));
  mass.block(plan(0.027, 0.053, 1, 1), { top: arcade, tone: recess, edges: false });
  colonnade(glass, front(0, west), 4);
  colonnade(glass, front(west, east), 1, 0);
  colonnade(glass, front(east, 1), 8);
  colonnade(glass, side(seam, 0), 4, 1);
  colonnade(glass, side(1, seam), 3);
  for (const i of [0, 1]) {
    const wall = face(mass, ring[i], ring[i + 1]);
    curtain(glass, wall, 0, arcade, 1, Math.round(wall.length / 1.7));
  }

  const head = top - 6.14;
  const terrace = arcade + (head - arcade) * 12 / 18;
  function frontWing(l, r, bays) {
    const outline = plan(l, 0, r, seam);
    mass.block(outline, { base: arcade, top: head, tone: slate, roof: roofs[0], soffit: true, edges: false });
    around(mass, outline, (f, i) => {
      if (i === 2) {
        // The rear penthouse stops short of both end walls.
        const reveal = l === 0 ? 0.119 : 0.059;
        const start = l === 0 ? reveal : 1;
        curtain(glass, face(mass, at(start, seam), at(start - reveal, seam)), terrace, head - 5.4, 5, l === 0 ? 6 : 3);
        return;
      }
      offices(glass, f, arcade, head, 18, i === 0 ? bays : 4);
    });
    lantern(mass, glass, plan(l + 0.006, 0.013, r - 0.006, seam - 0.012), head, top);
  }
  frontWing(0, west, 4);
  frontWing(east, 1, 8);
  const link = plan(west, 0.064, east, seam);
  mass.block(link, { base: arcade, top: head - 0.49, tone: slate, roof: roofs[1] });
  curtain(glass, face(mass, link[0], link[1]), arcade, head - 0.49, 18, 6);

  // Three distinct levels on the rear elevation, with a deep setback
  // and a blue curtain wall above the lower framed offices.
  const back = plan(0.019, seam, 0.987, 1);
  mass.block(back, { base: arcade, top: terrace, tone: slate, roof: roofs[1], soffit: true });
  around(mass, back, (f, i) => {
    if (i) offices(glass, f, arcade, terrace, 12, i === 2 ? 13 : 3);
  });
  const upper = plan(0.119, seam, 0.941, 0.924);
  mass.block(upper, { base: terrace, top: head - 5.4, tone: slate, roof: lintel });
  around(mass, upper, (f, i) => {
    if (!i) return;
    curtain(glass, f, terrace, head - 6, 5, Math.round(f.length / 1.7));
    f.band(-0.74, f.length + 0.74, head - 6, head - 5.36, 0.78, lintel, -0.32);
  });
  mass.block(plan(0.315, 0.59, 0.49, 0.817), { base: head - 5.4, top: head - 2.04, tone: silver, roof: lintel });
  // Exposed spine above the rear setback.
  const spine = face(mass, at(1, seam), at(0, seam));
  curtain(glass, spine, head - 5.4, head, 1, 46);
}
