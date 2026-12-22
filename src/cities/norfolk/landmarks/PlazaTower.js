import { FRONTAGE } from '../materials.js';
import { roofSheets } from './parts.js';
import { around, brickFace, face } from './StreetFront.js';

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
    pane(glass, f, a, a + dx, base, top, windows[2], officeGlass[1 + j % 2]);
    band(a, a + 0.104, base, top, 0.24, slate);
    panel(a, a + 0.065, base, top, silver, 0.27);
  }
  for (let j = 0; j < rows; j++) {
    const y = base + dy * j;
    band(0, w, y, y + 0.34, 0.15, slate);
    panel(0, w, y + 0.34, y + 0.42, windows[3], 0.16);
  }
}

// Paired floors share a deep stone surround. Alternate the pale
// spandrels with dark bronze panels and narrow transom lights.
function offices(glass, stone, f, base, top, floors, bays) {
  const { length: w, band, panel, point } = f;
  const pier = 1.18, pitch = (w - pier) / bays, dy = (top - base) / floors;
  for (let j = 0; j <= bays; j++) {
    const x = j * pitch;
    band(x, x + pier, base, top, 0.53, precast);
    brickFace(stone, point(x + 0.045, 0.53), point(x + pier - 0.045, 0.53),
      top, FRONTAGE.exchangeStone, base, { scale: 2.5 });
    if (j === bays) break;
    const a = x + pier, b = x + pitch;
    for (let k = 0; k < floors; k++) {
      const y = base + dy * k, head = y + dy;
      const seed = (j * 17 + k * 7) % 23;
      const upper = k % 2 === 1, paired = !upper && k + 1 < floors;
      const sill = y + (upper ? 0.41 : 0.76), end = head - (paired ? 0.41 : 0.51);
      const tint = seed % 6 ? officeGlass[seed % 4] : sky;
      pane(glass, f, a, b, sill, paired ? end - 0.79 : end, seed % 5 ? windows[2] : slate, tint, 0.09);
      if (paired) {
        // The bronze spandrel spans both floors. The amber transom
        // sits in the lower sash, behind the individual mullions.
        panel(a, b, end, head + 0.41, bronze, 0.15, windows[2]);
        pane(glass, f, a, b, end - 0.78, end, seed < 6 ? shop : cornice, precast, 0.12);
        panel(a, b, end - 0.83, end - 0.75, slate, 0.16);
      }
      for (const t of [1 / 3, 2 / 3]) {
        const u = a + (b - a) * t;
        panel(u - 0.047, u + 0.047, sill, end, slate, 0.17);
      }
    }
  }
  // Wide horizontal courses run continuously through the stone
  // piers. Leave one single row of windows below the roof lantern.
  for (let j = 0; j <= floors; j += 2) {
    const y = base + dy * j;
    band(0, w, y - 0.51, y + 0.76, 0.64, lintel);
    panel(0, w, y - 0.19, y - 0.144, cornice, 0.69);
  }
  if (floors % 2) band(-0.15, w + 0.15, top - 0.51, top + 0.54, 0.58, lintel, -0.21);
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
function lantern(mass, glass, decks, ring, base, top) {
  mass.block(ring, { base, top: top - 0.63, tone: slate, edges: false });
  roofSheets(decks, ring, top - 0.6, 0);
  around(mass, ring, (f, i) => {
    const { length: w, band, panel, rect } = f;
    const n = Math.round(w / 1.67);
    // The screen stands clear of the dark setback. Carry its fins
    // past the end of the glass to the underside of the flying roof.
    for (let j = 0; j < n; j++) {
      const a = j * w / n, b = (j + 1) * w / n;
      pane(glass, f, a, b, base, top - 0.66, officeGlass[(i + j) % 2], sky);
      band(a - 0.06, a + 0.06, base, top - 0.64, 0.83, silver);
    }
    for (const y of [base + 1.96, top - 1.61]) panel(0, w, y, y + 0.113, slate, 0.16);
    // Taper the bronze soffit out to the thin outer fascia.
    mass.loft(rect(-0.82, w + 0.82, 0.82, -0.29), rect(-2.03, w + 2.03, 2.03, -0.29),
      top - 0.76, top - 0.35, bronze, { soffit: true, cap: true });
    band(-2.04, w + 2.04, top - 0.35, top - 0.14, 2.04, slate, -0.28);
    band(-2.04, w + 2.04, top - 0.14, top, 2.04, cornice, 1.69);
  });
}

// 440 Monticello. The plaza sees a four-bay corner tower and a longer
// eight-bay wing. The glazed slot runs down to the Charlotte entrance.
// Bilinear coordinates retain the slight skew of the four OSM corners.
export function plazaTower(mass, glass, { ring, top }, stone, decks) {
  const [ne, se, sw, nw] = ring;
  const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const at = (u, v) => mix(mix(nw, ne, u), mix(sw, se, u), v);
  const plan = (l, t, r, b) => [at(l, t), at(r, t), at(r, b), at(l, b)];
  const west = 0.287, east = 0.402, seam = 0.547, slot = 0.064;
  const front = (l, r) => face(mass, at(l, 0), at(r, 0));
  const side = (l, r, u = 0) => face(mass, at(u, l), at(u, r));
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

  const head = top - 8.49;
  const storey = (head - arcade) / 17;
  const terrace = arcade + 11 * storey;
  const shoulder = head - storey;
  function frontWing(l, r, bays) {
    const outline = plan(l, 0, r, seam);
    mass.block(outline, { base: arcade, top: head, tone: slate, roof: roofs[0], soffit: true, edges: false });
    around(mass, outline, (f, i) => {
      if (i === (l === 0 ? 1 : 3)) {
        // The inner walls disappear into the link. Only the stone
        // returns flanking the deep glass slot are exposed.
        const reveal = l === 0 ? side(0, slot, west) : side(slot, 0, east);
        reveal.band(0, reveal.length, arcade, head, 0.16, precast, -0.33);
        return;
      }
      if (i === 2) {
        // The rear penthouse stops short of both end walls.
        const reveal = l === 0 ? 0.119 : 0.059;
        const start = l === 0 ? reveal : 1;
        curtain(glass, face(mass, at(start, seam), at(start - reveal, seam)), terrace, shoulder, 5, l === 0 ? 6 : 3);
        return;
      }
      offices(glass, stone, f, arcade, head, 17, i === 0 ? bays : 4);
    });
    lantern(mass, glass, decks, plan(l + 0.014, 0.029, r - 0.014, seam - 0.026), head, top);
  }
  frontWing(0, west, 4);
  frontWing(east, 1, 8);
  const link = plan(west, slot, east, seam);
  mass.block(link, { base: arcade, top: head - 0.49, tone: slate, roof: roofs[1] });
  curtain(glass, face(mass, link[0], link[1]), arcade, head - 0.49, 17, 6);

  // The station elevation steps back twice. The west end of the
  // garage has a deep louvred screen in place of the lower offices.
  const back = plan(0.019, seam, 0.987, 1);
  const belt = terrace - storey;
  mass.block(back, { base: arcade, top: terrace, tone: slate, soffit: true });
  around(mass, back, (f, i) => {
    if (!i) return;
    const { length: w, band } = f;
    if (i === 3) {
      const line = arcade + 6 * storey;
      curtain(glass, f, arcade, line, 6, 10);
      for (let j = 0; j < 28; j++) {
        const y = arcade + j * (line - arcade) / 28;
        band(0, w, y, y + 0.28, 0.5, silver, 0.11);
      }
      offices(glass, stone, f, line, belt, 4, 3);
    } else offices(glass, stone, f, arcade, belt, 10, i === 2 ? 13 : 3);
    curtain(glass, f, belt + 0.76, terrace, 1, Math.round(w / 1.65));
    band(-0.7, w + 0.7, terrace - 0.49, terrace + 0.07, 0.76, lintel, -0.28);
  });
  roofSheets(decks, back, terrace + 0.035, 0);

  // Five storeys of continuous blue glass and a sixth recessed
  // beneath its own projecting cornice, visible up Monticello.
  const upper = plan(0.119, seam, 0.941, 0.924);
  mass.block(upper, { base: terrace, top: shoulder, tone: slate });
  around(mass, upper, (f, i) => {
    if (!i) return;
    curtain(glass, f, terrace, shoulder, 5, Math.round(f.length / 1.7));
    f.band(-0.35, f.length + 0.35, shoulder - 0.52, shoulder + 0.16, 0.39, lintel, -0.27);
  });
  roofSheets(decks, upper, shoulder + 0.04, 0);
  lantern(mass, glass, decks, plan(0.133, seam + 0.037, 0.925, 0.892), shoulder, head + 0.44);
  const spine = face(mass, at(1, seam), at(0, seam));
  curtain(glass, spine, shoulder, head, 1, 46);
}
