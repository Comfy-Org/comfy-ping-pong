import { FRONTAGE } from '../materials.js';
import { around, face } from './StreetFront.js';

const { recess, windows, slate, sky, silver, precast, cornice, officeGlass, lintel, roofs, bronze, shop } = FRONTAGE;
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
    pane(glass, f, a, a + dx, base, top, officeGlass[j % 2], sky);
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
  const pier = 0.94, pitch = (w - pier) / bays, dy = (top - base) / floors;
  for (let j = 0; j <= bays; j++) {
    const x = j * pitch;
    band(x, x + pier, base, top, 0.46, precast);
    panel(x + 0.04, x + pier - 0.04, base, top, lintel, 0.47);
    if (j === bays) break;
    const a = x + pier, b = x + pitch;
    for (let k = 0; k < floors; k++) {
      const y = base + dy * k, head = y + dy;
      const seed = (j * 17 + k * 7) % 23;
      // In each pair the lower window has a warm transom just
      // below the bronze spandrel. The upper light runs to the beam.
      const upper = k % 2 === 1;
      const sill = y + (upper ? 0.78 : 0.66);
      if (upper) panel(a, b, y, sill, bronze, 0.13, windows[2]);
      const headTint = seed % 5 === 0 ? silver : sky;
      pane(glass, f, a, b, sill, head - 0.81, officeGlass[seed % 4], headTint, 0.09);
      pane(glass, f, a, b, head - 0.72, head - 0.09, upper ? sky : cornice,
        upper ? headTint : seed < 6 ? shop : precast, 0.09);
      panel(a, b, head - 0.81, head - 0.72, bronze, 0.13);
      for (const t of [1 / 3, 2 / 3]) {
        const u = a + (b - a) * t;
        panel(u - 0.047, u + 0.047, sill, head - 0.14, slate, 0.15);
      }
    }
  }
  for (let j = 0; j < floors; j += 2) {
    const y = base + dy * j;
    band(0, w, y - 0.21, y + 0.66, 0.45, lintel);
    panel(0, w, y + 0.49, y + 0.54, cornice, 0.49);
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

// The glazed slot ends in a two-storey lobby. The doors sit back
// between stone cheeks, behind the projecting entrance roof.
function lobby(glass, f) {
  const { band, panel, length: w } = f;
  band(0, w, 0, 0.055, 0.08, slate, -2.08);
  for (const x of [0, w - 0.53]) {
    band(x, x + 0.53, 0, arcade + 4.16, 0.18, lintel, -2.65);
    for (let y = 0.6; y < 9.9; y += 1.15) panel(x, x + 0.53, y, y + 0.03, cornice, 0.2);
  }
  const pitch = (w - 1.06) / 6;
  for (let i = 0; i < 6; i++) {
    const l = 0.53 + pitch * i, r = l + pitch;
    const door = i === 2 || i === 3;
    pane(glass, f, l, r, door ? 0.09 : 0.32, 2.98, recess, door ? shop : windows[1], -1.81);
    pane(glass, f, l, r, 3.06, 4.16, windows[0], silver, -1.81);
    pane(glass, f, l, r, 4.91, arcade - 0.03, windows[2], sky, -1.81);
    band(l, l + 0.087, 0.06, 5.84, -1.67, bronze, -1.95);
    if (door) {
      const x = i === 2 ? r - 0.17 : l + 0.17;
      panel(x - 0.036, x + 0.036, 0.74, 1.84, silver, -1.57);
    }
  }
  band(0.53, w - 0.53, 2.98, 3.06, -1.66, silver, -2);
  band(-0.32, w + 0.32, 4.16, 4.59, 3.02, bronze, -2.54);
  band(-0.39, w + 0.39, 4.59, 4.79, 3.13, silver, -2.54);
  band(-0.56, w + 0.56, 4.79, 4.91, 3.3, lintel, -2.54);
  band(0.53, w - 0.53, arcade, arcade + 0.14, 0.09, slate, -2.68);
}

// Charlotte's service bays and three-lane garage mouth share a low
// precast return. Fit the throat inside the last two structural bays,
// preserving the entire festival lawn and the public crossing outside.
function garage(f, pitch) {
  const { band, panel, length: w } = f;
  const pier = 0.96, gate = pitch * 2 + pier;
  // The outer wall follows the skewed east elevation. Narrow the
  // inner lining behind its jamb so it stays inside that return.
  band(w - pier, w - 0.47, 0, 4.21, -2.18, precast, -14.6);
  band(0, w, 4.21, arcade, 0.18, lintel, -2.14);
  band(0, w, 5.02, 5.08, 0.21, cornice);
  band(-0.16, w + 0.16, arcade - 0.48, arcade, 0.72, precast, -2.14);
  band(-0.26, w + 0.26, arcade - 0.19, arcade, 0.84, lintel, -2.14);
  for (const x of [0, pitch, pitch * 2, w - pier]) {
    band(x, x + pier, 0, 4.21, 0.11, precast, x === pitch * 2 ? -14.6 : -2.18);
    band(x, x + pier, 0, 0.54, 0.16, slate, -1.96);
    for (let y = 1.21; y < 4; y += 0.82) panel(x, x + pier, y, y + 0.031, cornice, 0.13);
  }
  for (const x of [0, pitch]) {
    const l = x + pier, r = x + pitch;
    band(l, r, 0, 0.047, 0, slate, -2.11);
    band(l, r, 0.04, 4.21, -0.68, bronze, -2.1);
    for (let j = 0; j < 10; j++) {
      const y = 0.09 + 0.4 * j;
      panel(l + 0.07, r - 0.07, y, y + 0.36, j === 6 ? windows[2] : roofs[1], -0.64, j === 6 ? sky : cornice);
    }
  }
  const end = w - pier, lane = (end - gate) / 3;
  band(gate, end, 0, 0.04, 0.02, slate, -14.6);
  band(gate, end, 3.78, 4.21, 0.17, recess, -14.6);
  band(gate, end, 4.21, arcade, -2.14, slate, -14.6);
  panel(gate, end, 0.04, 3.78, windows[2], -14.5, FRONTAGE.tires);
  for (let i = 1; i <= 2; i++) {
    const x = gate + i * lane;
    band(x - 0.32, x + 0.32, 0.04, 0.27, -1.66, cornice, -7.6);
    band(x - 0.24, x + 0.24, 0.27, 1.25, -2.02, bronze, -2.74);
    band(x - 0.19, x + 0.19, 0.27, 3.78, -6.35, roofs[1], -7.1);
  }
  for (const d of [2.8, 6.4, 10.2]) {
    band(gate, end, 3.51, 3.78, -d, windows[2], -d - 0.37);
    band(gate + 0.65, end - 0.65, 3.46, 3.52, -d - 0.08, lintel, -d - 0.19);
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
    band(-1.41, w + 1.41, top - 0.62, top - 0.38, 1.41, bronze, -0.45);
    band(-1.56, w + 1.56, top - 0.38, top - 0.12, 1.56, slate, -0.6);
    band(-1.56, w + 1.56, top - 0.12, top, 1.56, cornice, 0.95);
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
  // Cut the garage back into the ground floor. The upper floor plate
  // bridges it, leaving the original outside corners at street level.
  const wing = front(east, 1);
  const pitch = (wing.length - 0.96) / 8;
  const split = east + (1 - east) * pitch * 4 / wing.length;
  const serviceFront = front(split, 1);
  const deep = split + 2 * pitch * (1 - east) / wing.length;
  mass.block([at(0.027, 0.053), at(deep, 0.053), at(deep, 0.41), at(1, 0.41),
    at(1, 1), at(0.027, 1)], { top: arcade, tone: recess, edges: false });
  colonnade(glass, front(0, west), 4);
  lobby(glass, front(west, east));
  colonnade(glass, front(east, split), 4);
  garage(serviceFront, pitch);
  colonnade(glass, side(seam, 0), 4, 1);
  colonnade(glass, side(1, seam), 3);
  const service = face(mass, ne, at(1, 0.41));
  service.band(0, service.length, 0, arcade, 0.09, precast, -0.51);
  for (let y = 0.53; y < arcade; y += 1.13) service.panel(0, service.length, y, y + 0.045, cornice, 0.12);
  for (const wall of [face(mass, at(1, 0.41), se), face(mass, se, sw)]) {
    curtain(glass, wall, 0, arcade, 1, Math.round(wall.length / 1.7));
  }

  const head = top - 7.26;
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
