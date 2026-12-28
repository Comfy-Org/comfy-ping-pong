import { arcadeBay, arcadePier, arcadePortal, loadingDoor, pairedSpandrel, portalScreen } from './CharlotteDetails.js';
import { FRONTAGE } from '../materials.js';
import { edgeFrame } from './Frontage.js';
import { roofSheets } from './parts.js';
import { around, brickFace, face } from './StreetFront.js';

const { recess, windows, slate, sky, silver, precast, cornice, officeGlass, lintel, roofs, bronze, shop } = FRONTAGE;
const arcade = 5.85;
const west = 0.287, east = 0.402, pierWidth = 0.96;
const bayPitch = (width, bays) => (width - pierWidth) / bays;

// Return the clear openings of the Charlotte arcade in world space.
// The entrance fans meet the actual stone jambs on the skewed lot.
export function charlotteEntries(ring) {
  const { length, point } = edgeFrame(ring[3], ring[0]);
  const entries = [];
  for (const [start, end, bays] of [[0, west, 4], [east, 1, 8]]) {
    const pitch = bayPitch(length * (end - start), bays);
    for (const i of [1, 3]) {
      const x = length * start + i * pitch;
      entries.push([point(x + pierWidth), point(x + pitch)]);
    }
  }
  const mid = length * (west + east) / 2;
  entries.push([point(length * west), point(mid)], [point(mid), point(length * east)]);
  return entries;
}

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
function offices(glass, stone, f, base, top, floors, bays, charlotte = false) {
  const { length: w, band, panel, point } = f;
  const pier = 1.04, pitch = (w - pier) / bays, dy = (top - base) / floors;
  // The darker base glass ends above the third pair on Charlotte. Wrap the
  // outside corners with solid quoins so there is no notch between elevations.
  const split = floors > 8 ? base + (charlotte ? 6 : 8) * dy : base;
  for (let j = 0; j <= bays; j++) {
    const x = j * pitch;
    const left = j === 0 ? -0.64 : x, right = j === bays ? w + 0.64 : x + pier;
    band(left, right, base, top, 0.65, precast, -0.08);
    for (const [lo, hi, tint] of [[base, split, silver], [split, top, FRONTAGE.exchangeStone]]) {
      if (hi > lo) brickFace(stone, point(left, 0.65), point(right, 0.65), hi,
        tint, lo, { scale: 2.5, rise: lo, offset: left });
    }
    if (charlotte) panel(x + pier / 2 - 0.014, x + pier / 2 + 0.014, base, top, cornice, 0.69);
    if (j === bays) break;
    const a = x + pier, b = x + pitch;
    for (let k = 0; k < floors; k++) {
      const y = base + dy * k, head = y + dy;
      const seed = (j * 17 + k * 7) % 23;
      const upper = k % 2 === 1, paired = !upper && k + 1 < floors;
      const sill = y + (upper ? 0.41 : 0.76), end = head - (paired ? 0.41 : 0.51);
      // The darker lower block reflects the streets. Above the change
      // in stone, graded blue glass fills the paired punched openings.
      const low = head <= split + 0.01;
      const foot = low ? windows[2] : officeGlass[seed % 2];
      const tint = low ? windows[3] : seed % 5 ? sky : officeGlass[2];
      const transom = end - (paired ? 0.62 : 0);
      pane(glass, f, a, b, sill, transom, foot, tint, 0.09);
      if (paired && charlotte) {
        pairedSpandrel(f, a, b, transom, end, head + 0.41);
      } else if (paired) {
        panel(a, b, end, head + 0.41, bronze, 0.19, FRONTAGE.hotelGlass[0]);
        pane(glass, f, a, b, transom, end, low ? cornice : FRONTAGE.hotelGlass[1], precast, 0.11);
        panel(a, b, transom - 0.06, transom + 0.06, slate, 0.24);
      }
      for (const t of [1 / 3, 2 / 3]) {
        const u = a + (b - a) * t;
        panel(u - 0.061, u + 0.061, sill, end, slate, 0.26);
      }
    }
  }
  // Wide horizontal courses run continuously through the stone
  // piers. Leave one single row of windows below the roof lantern.
  for (let j = 0; j <= floors; j += 2) {
    const y = base + dy * j;
    const tint = y < split ? silver : FRONTAGE.exchangeStone;
    band(-0.71, w + 0.71, y - 0.51, y + 0.76, 0.72, precast, -0.1);
    brickFace(stone, point(-0.71, 0.72), point(w + 0.71, 0.72), y + 0.76,
      tint, y - 0.51, { scale: 2.5, rise: y - 0.51, offset: -0.71 });
    panel(-0.71, w + 0.71, y - 0.19, y - 0.135, cornice, 0.77);
    if (j === 2 && floors > 8) {
      band(-1.06, w + 1.06, y - 0.65, y - 0.48, 1.08, cornice, -0.12);
      band(-1.31, w + 1.31, y - 0.48, y - 0.22, 1.33, lintel, -0.12);
    }
  }
  if (floors % 2) band(-0.71, w + 0.71, top - 0.51, top + 0.54, 0.72, lintel, -0.21);
}

// Recess the shop fronts behind full-height piers. Keep the column
// toes and the dark floor within the mapped walls at walking height.
function colonnade(glass, stone, f, bays) {
  const { length: w, band, point } = f;
  const pitch = bayPitch(w, bays), pier = pierWidth;
  band(0, w, 0, 0.043, 0.09, slate, -2.14);
  band(-0.2, w + 0.2, arcade - 0.52, arcade, 1.04, lintel, -2.13);
  band(-0.22, w + 0.22, arcade - 0.64, arcade - 0.52, 1.08, slate, -2.1);
  for (let j = 0; j <= bays; j++) {
    const x = j * pitch;
    band(x, x + pier, 0.04, 0.51, 0.16, slate, -1.98);
    // Return the stone right to the glass. Stepped capitals carry
    // the projecting lintel above the full depth of the arcade.
    band(x, x + pier, 0.51, arcade - 0.64, 0.12, lintel, -1.98);
    brickFace(stone, point(x, 0.12), point(x + pier, 0.12), 4.89,
      FRONTAGE.exchangeStone, 0.51, { scale: 2.5 });
    band(x - 0.12, x + pier + 0.12, 4.89, 5.21, 0.48, precast, -2.1);
    arcadePier(f, x, x + pier, j % 2 === 1);
    if (j === bays) break;
    const a = x + pier, b = x + pitch;
    const entry = j === 1 || j === bays - 1;
    arcadeBay(f, a, b, entry);
    for (let i = 0; i < 4; i++) {
      const l = a + i * (b - a) / 4, r = a + (i + 1) * (b - a) / 4;
      const door = entry && (i === 1 || i === 2);
      pane(glass, f, l, r, door ? 0.08 : 0.52, 3.26, recess, door ? shop : officeGlass[1], -1.85);
      if (!door) band(l, r, 0.04, 0.52, -1.62, slate, -2);
      else {
        const pull = i === 1 ? r - 0.15 : l + 0.15;
        band(pull - 0.03, pull + 0.03, 0.78, 1.62, -1.64, silver, -1.84);
      }
      pane(glass, f, l, r, 3.38, 5.16, windows[2], sky, -1.85);
      band(l, l + 0.067, 0.07, 5.19, -1.75, silver, -1.95);
    }
    band(a, b, 3.26, 3.38, -1.77, silver, -1.98);
    if (entry) {
      band(a, b, 3.32, 3.49, 0.65, bronze, -1.8);
      band(a, b, 3.49, 3.57, 0.71, silver, -1.81);
    }
  }
}

// The avenue entrance sits in the blue slot between the tall stone
// corner and the lower station wing. Use the same grid for the slabs
// across the brick apron, the recessed doors and the upper windows.
const seam = 0.547, returnLine = 0.677;
function avenueGrid(w) {
  const south = w * (1 - returnLine), north = w * (1 - seam);
  return [[0, south, 3, 1], [south, north, 1, 0], [north, w, 4, 2]];
}

export function towerEntries(ring) {
  const { length, point } = edgeFrame(ring[2], ring[3]);
  return avenueGrid(length).map(([l, r, count, door]) => ({
    at: point(l + (door + 0.5) * (r - l) / count), width: count === 1 ? 3.6 : 2.6,
  }));
}

// Stone surrounds come forward to the lot line. Fold the sidelights
// in to the door pairs and span the full height with a single transom.
function avenueArcade(mass, stone, glass, f) {
  const { band, panel, point, length: w } = f;
  const dark = FRONTAGE.tires;
  for (const [l, r, count, door] of avenueGrid(w)) {
    const slot = count === 1, pitch = (r - l) / count;
    const faceDepth = slot ? -1.24 : -0.43;
    const head = slot ? arcade : 4.52;
    band(l, r, 0, 0.038, 0, slate, -2.16);
    if (slot) {
      band(l, r, head - 0.15, head, 0.03, slate, -2.16);
    } else {
      band(l, r, head, arcade, 0, precast, -2.16);
      brickFace(stone, point(l), point(r), arcade, FRONTAGE.exchangeStone, head, { scale: 2.5, offset: l });
      band(l, r, 5.47, 5.64, 0.51, cornice, -0.06);
      band(l, r, 5.64, arcade, 0.85, lintel, -0.1);
    }
    for (let j = 0; j < count; j++) {
      const x = l + pitch * j, centre = x + pitch / 2;
      const a = x + (j === 0 ? 0.91 : 0.38);
      const b = x + pitch - (j === count - 1 ? 0.91 : 0.38);
      const entry = j === door;
      const sill = entry ? 0.05 : 0.5;
      const trim = slot ? slate : bronze;
      const inset = -1.81;
      if (!slot) {
        const piers = [[j ? x - 0.38 : l, a]];
        if (j === count - 1) piers.push([b, r]);
        for (const [p, q] of piers) {
          band(p, q, 0, 0.48, 0.05, slate, -2.14);
          band(p, q, 0.48, head, 0, precast, -2.14);
          brickFace(stone, point(p), point(q), head, FRONTAGE.exchangeStone, 0.48, { scale: 2.5, offset: p });
          for (const y of [1.51, 2.54, 3.57]) panel(p, q, y, y + 0.024, cornice, 0.034);
        }
      } else {
        for (const [p, q] of [[l, a], [b, r]]) {
          band(p, q, 0, head, -0.14, slate, -2.16);
          for (let i = 0; i < 6; i++) {
            const t = p + i * (q - p) / 6;
            band(t, t + 0.066, 0.1, head, 0.09, bronze, -0.16);
          }
        }
      }
      const half = slot ? 1.19 : 0.99;
      const cuts = entry ? [a, centre - half, centre, centre + half, b] :
        [a, a + (b - a) / 3, b - (b - a) / 3, b];
      const rail = slot ? 2.87 : 2.64;
      for (let k = 1; k < cuts.length; k++) {
        const p = cuts[k - 1], q = cuts[k];
        const leaf = entry && (k === 2 || k === 3);
        const d = leaf ? inset : faceDepth;
        band(p, q, 0.038, rail, d, dark, -2.14);
        pane(glass, f, p, q, sill, rail, recess, leaf ? shop : officeGlass[2], d + 0.025);
        band(p, p + 0.086, 0.038, rail, d + 0.13, trim, d);
        if (leaf) band(p, q, 0.038, 0.2, d + 0.07, trim, d);
        if (!leaf && entry) {
          const t = k === 1 ? q : p;
          band(t - 0.068, t + 0.068, 0.04, rail, d + 0.14, trim, inset);
        }
        pane(glass, f, p, q, rail + 0.15, head, windows[2], sky, faceDepth + 0.04);
        band(p, p + 0.084, rail, head, faceDepth + 0.16, trim, faceDepth);
      }
      band(a, b, rail, rail + 0.15, faceDepth + 0.18, trim, -2.15);
      band(b - 0.086, b, 0.04, head, faceDepth + 0.15, trim, -2.13);
      if (!entry) {
        band(a, b, 0.04, sill, -0.13, slate, -0.49);
        band(a, b, sill - 0.1, sill, 0.04, cornice, -0.44);
        continue;
      }
      for (const t of [centre - 0.14, centre + 0.14]) {
        band(t - 0.026, t + 0.026, 0.79, 1.61, inset + 0.21, silver, inset);
      }
      // The long central canopy is suspended above the public walk.
      const reach = slot ? 2.68 : 1.55, y = slot ? 4.26 : 3.12;
      const end = slot ? pitch / 2 + 0.52 : 1.94;
      band(centre - end, centre + end, y, y + 0.25, reach, slate, faceDepth);
      band(centre - end + 0.11, centre + end - 0.11, y - 0.035, y, reach - 0.13, cornice, faceDepth);
      band(centre - end, centre + end, y + 0.25, y + 0.33, reach + 0.08, silver, faceDepth);
      if (slot) {
        for (const t of [l + 0.45, r - 0.45]) {
          mass.loft(f.rect(t - 0.05, t + 0.05, reach - 0.3, reach - 0.41),
            f.rect(t - 0.05, t + 0.05, 0.01, -0.16), y + 0.32, head, silver);
        }
      }
    }
  }
}

// The glazed slot ends in a two-storey lobby. The doors sit back
// between stone cheeks, behind the projecting entrance roof.
function lobby(mass, glass, f) {
  const { band, panel, length: w } = f;
  band(0, w, 0, 0.055, 0.08, slate, -2.08);
  for (const x of [0, w - 0.53]) {
    band(x, x + 0.53, 0, arcade + 4.16, 0.18, lintel, -3.05);
    for (let y = 0.6; y < 9.9; y += 1.15) panel(x, x + 0.53, y, y + 0.03, cornice, 0.2);
  }
  const pitch = (w - 1.06) / 6;
  arcadePortal(f, pitch);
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
  portalScreen(mass, f);
}

// Charlotte's service bays and three-lane garage mouth share a low
// precast return. Fit the throat inside the last two structural bays,
// preserving the entire festival lawn and the public crossing outside.
function garage(f, pitch) {
  const { band, panel, length: w } = f;
  const pier = pierWidth, gate = pitch * 2 + pier;
  // The outer wall follows the skewed east elevation. Narrow the
  // inner lining behind its jamb so it stays inside that return.
  band(w - pier, w - 0.76, 0, 4.21, -2.18, slate, -14.6);
  // A recessed grille continues around the exposed corner, between
  // the transfer beam and the stone head of the vehicle openings.
  band(0, w, 4.21, 4.49, 0.21, lintel, -2.14);
  band(0, w, 4.49, arcade, -0.27, slate, -2.14);
  for (let y = 4.56; y < 5.36; y += 0.16) band(0, w, y, y + 0.064, 0.045, silver, -0.31);
  for (let j = 0; j <= 4; j++) {
    const x = j * pitch;
    band(x, x + pier, 4.49, 5.4, 0.11, precast, -0.31);
  }
  band(-0.16, w + 0.16, arcade - 0.48, arcade, 0.72, precast, -2.14);
  band(-0.26, w + 0.26, arcade - 0.19, arcade, 0.84, lintel, -2.14);
  for (const x of [0, pitch, pitch * 2, w - pier]) {
    band(x, x + pier, 0, 4.21, 0.11, precast, x === pitch * 2 ? -14.6 : -2.18);
    band(x, x + pier, 0, 0.54, 0.16, slate, -1.96);
    for (let y = 1.21; y < 4; y += 0.82) panel(x, x + pier, y, y + 0.031, cornice, 0.13);
  }
  for (const x of [0, pitch]) {
    const l = x + pier, r = x + pitch;
    loadingDoor(f, l, r);
    band(l, r, 0, 0.047, 0, slate, -2.11);
    band(l, r, 0.04, 4.21, -0.68, bronze, -2.1);
    for (let j = 0; j < 10; j++) {
      const y = 0.09 + 0.4 * j;
      panel(l + 0.07, r - 0.07, y, y + 0.36, j === 6 ? windows[2] : roofs[1], -0.64, j === 6 ? sky : cornice);
    }
  }
  const end = w - pier, lane = (end - gate) / 3;
  // The edge beams carry a shaded ceiling above three distinct
  // lanes. Darken the pavement in steps under the slab.
  for (const [near, far, tone] of [[0, 2.8, roofs[1]], [2.8, 6.4, slate], [6.4, 14.6, FRONTAGE.tires]]) {
    band(gate, end, 0, 0.04, -near, tone, -far);
  }
  for (const x of [gate, end - 0.18]) {
    band(x, x + 0.18, 0.04, 0.38, -0.12, cornice, -14.5);
    band(x, x + 0.18, 0.38, 3.78, -2.67, slate, -14.5);
  }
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

function serviceWall(service) {
  // Break the bare return facing the festival lawn into three deep
  // screened bays. All the recesses stay inside the original wall.
  const run = (service.length - 0.96) / 3;
  service.band(0, service.length, 0, arcade, -0.32, recess, -0.53);
  service.band(0, service.length, 0, 0.54, 0.09, slate, -0.51);
  service.band(0, service.length, 5.37, arcade, 0.72, precast, -0.51);
  for (let j = 0; j <= 3; j++) {
    const x = j * run;
    service.band(x, x + 0.96, 0.54, 5.37, 0.09, precast, -0.51);
    if (j === 3) break;
    const l = x + 0.96, r = x + run;
    service.band(l, r, 0.54, 1.62, 0.055, precast, -0.48);
    service.band(l, r, 4.21, 4.49, 0.21, lintel, -0.48);
    for (let y = 1.74; y < 5.3; y += 0.16) {
      if (y < 4.12 || y > 4.49) service.band(l, r, y, y + 0.064, 0.045, silver, -0.35);
    }
  }
}

// Above the station the floor edges sit behind continuous stone piers.
// Three blue lights and a narrow warm transom share each recessed bay.
function stationBays(glass, stone, f, top, floors, bays) {
  const { length: w, point, panel, band } = f;
  const pier = 0.74, pitch = (w - pier) / bays, rise = (top - arcade) / floors;
  for (let j = 0; j <= bays; j++) {
    const x = pitch * j;
    const left = j ? x : -0.54, right = j === bays ? w + 0.54 : x + pier;
    band(left, right, arcade, top, 0.56, lintel, -0.18);
    brickFace(stone, point(left, 0.56), point(right, 0.56), top,
      FRONTAGE.exchangeStone, arcade, { scale: 2.5 });
    if (j === bays) break;
    const a = x + pier, b = x + pitch;
    for (let k = 0; k < floors; k++) {
      const y = arcade + k * rise;
      const tone = k < 5 ? windows[3] : (j + k) % 5 ? officeGlass[2] : sky;
      panel(a, b, y, y + 0.89, bronze, 0.12, slate);
      for (const h of [0.22, 0.46, 0.7]) panel(a, b, y + h, y + h + 0.045, cornice, 0.16);
      panel(a, b, y + 0.9, y + 1.42, shop, 0.12, precast);
      pane(glass, f, a, b, y + 1.48, y + rise - 0.08, windows[2], tone, 0.09);
      panel(a, b, y + 1.42, y + 1.49, slate, 0.18);
    }
    for (const t of [1 / 3, 2 / 3]) {
      const u = a + (b - a) * t;
      band(u - 0.042, u + 0.042, arcade, top, 0.2, slate);
    }
  }
  band(-0.08, w + 0.08, top - 0.35, top + 0.51, 0.61, lintel, -0.15);
  panel(0, w, top + 0.25, top + 0.31, cornice, 0.63);
}

// One storey per sheet of glass. The fins stand proud of a dark grid
// with silver leading edges and slim horizontal rails at the floor line.
function blueWall(glass, f, base, top, rows, charlotte = false) {
  const { length: w, panel, band } = f;
  const n = charlotte ? 5 : Math.round(w / 1.64), pitch = w / n, rise = (top - base) / rows;
  for (let j = 0; j < n; j++) {
    const a = j * pitch, b = a + pitch;
    for (let k = 0; k < rows; k++) {
      const y = base + k * rise;
      const seed = (j * 7 + k * 3) % 17;
      pane(glass, f, a, b, y + 0.07, y + rise - 0.07, officeGlass[seed < 4 ? 3 : 1],
        seed % 4 ? officeGlass[2] : sky, 0.09);
    }
    // Two silver fins frame the centre light directly over the blade
    // on Charlotte. The other walls have a fin at every third joint.
    const fin = charlotte ? j === 2 || j === 3 : j % 3 === 0;
    const depth = fin ? 0.49 : 0.23;
    band(a - 0.052, a + 0.052, base, top, depth, slate);
    panel(a - 0.041, a + 0.041, base, top, fin ? lintel : windows[3], depth + 0.015);
  }
  band(w - 0.09, w + 0.11, base, top, 0.23, silver, -0.11);
  for (let k = 0; k < rows; k++) {
    const y = base + rise * k;
    band(0, w, y - 0.07, y + 0.075, 0.18, slate);
    if (charlotte) {
      panel(0, w, y + 0.02, y + 0.092, silver, 0.195);
      panel(0, w, y + rise - 1.46, y + rise - 1.38, slate, 0.14);
    } else panel(0, w, y + 0.73, y + 0.82, slate, 0.14);
  }
}

// The station side steps back by two structural bays at each end.
// The glass returns face the resulting terraces. Keep the slab noses
// and the deep fins on the same grid all the way around both corners.
function upperGlass(glass, f, base, top) {
  const { length: w, band, panel } = f;
  const bays = Math.round(w / 1.62), pitch = w / bays, rise = (top - base) / 6;
  for (let i = 0; i < bays; i++) {
    const a = i * pitch, b = a + pitch;
    for (let j = 0; j < 6; j++) {
      const y = base + j * rise;
      const tint = (i + 3 * j) % 7 ? officeGlass[1] : officeGlass[3];
      pane(glass, f, a, b, y + 0.12, y + rise - 0.78, tint, sky, 0.09);
      pane(glass, f, a, b, y + rise - 0.75, y + rise - 0.08, windows[2], officeGlass[0], 0.09);
    }
    const depth = i % 3 ? 0.21 : 0.51;
    band(a - 0.055, a + 0.055, base, top, depth, slate);
    panel(a - 0.052, a + 0.052, base, top, i % 3 ? windows[3] : silver, depth + 0.008);
  }
  band(w - 0.1, w + 0.1, base, top, 0.25, silver, -0.1);
  for (let j = 1; j < 6; j++) {
    const y = base + rise * j;
    band(0, w, y - 0.09, y + 0.13, 0.31, slate);
    panel(0, w, y + 0.04, y + 0.13, silver, 0.32);
  }
  band(-0.35, w + 0.35, top - 0.28, top + 0.16, 0.44, lintel, -0.33);
}

// Continuous stone decks across the gap between the end bays and
// the curtain wall. The outer edge sits behind the projecting eave.
function balcony(mass, decks, ring, base, end) {
  mass.block(ring, { base, top: base + 0.11, tone: cornice, edges: false });
  roofSheets(decks, ring, base + 0.14, 0, 1.32);
  around(mass, ring, ({ length: w, band }, i) => {
    if (i !== 2 && i !== end) return;
    band(0, w, base, base + 0.38, 0.06, precast, -0.29);
    band(0, w, base + 0.38, base + 1.18, 0.02, officeGlass[0], -0.07);
    const count = Math.ceil(w / 1.75);
    for (let j = 0; j <= count; j++) {
      const x = w * j / count;
      band(x - 0.04, x + 0.04, base + 0.38, base + 1.22, 0.07, silver, -0.12);
    }
    band(-0.08, w + 0.08, base + 1.18, base + 1.25, 0.09, silver, -0.13);
  });
}

// Square the roof to its own skewed walls. The lower lantern has
// shallow returns to keep the curtain wall continuous below the eave.
function lantern(mass, glass, decks, ring, base, top) {
  const length = edgeFrame(ring[0], ring[1]).length;
  const depth = edgeFrame(ring[1], ring[2]).length;
  const outline = d => ring.map(([x, z], i) => {
    const a = ring[i % 2 ? i - 1 : i + 1], b = ring[3 - i];
    return [x + d * ((x - a[0]) / length + (x - b[0]) / depth),
      z + d * ((z - a[1]) / length + (z - b[1]) / depth)];
  });
  const tall = top - base > 6, eave = tall ? 2.12 : 1.82;
  const roof = outline(eave), screen = outline(tall ? -0.46 : -0.16);
  mass.block(screen, { base, top: top - 0.59, tone: slate, edges: false });
  around(mass, screen, f => {
    const { length: w, band, panel } = f;
    const count = Math.round(w / 1.61);
    const rail = top - (tall ? 2.46 : 1.44);
    for (let i = 0; i < count; i++) {
      const x = w * i / count, r = w * (i + 1) / count;
      pane(glass, f, x, r, base, rail, officeGlass[0], i % 4 ? officeGlass[2] : sky);
      pane(glass, f, x, r, rail, top - 0.59, windows[2], officeGlass[1]);
      const out = tall ? 0.56 : 0.22;
      band(x - 0.06, x + 0.06, base, top - 0.59, out, slate);
      panel(x - 0.04, x + 0.04, base, top - 0.59, silver, out + 0.012);
    }
    band(0, w, rail - 0.06, rail + 0.065, 0.13, slate);
    if (tall) band(0, w, base + 0.31, base + 0.44, 0.19, silver);
  });
  mass.loft(outline(0.63), roof, top - 0.61, top - 0.19, cornice, { soffit: true });
  mass.block(roof, { base: top - 0.19, top, tone: lintel, roof: slate, edges: false });
  // White membrane inside a continuous recessed drainage channel.
  const field = outline(eave - 1.28);
  roofSheets(decks, field, top + 0.037, 0, 2.65);
  around(mass, roof, ({ length: w, band }) => {
    band(0, w, top, top + 0.15, 0, precast, -0.34);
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
  const slot = 0.075;
  const south = (l, r, v) => face(mass, at(r, v), at(l, v));
  const front = (l, r) => face(mass, at(l, 0), at(r, 0));
  const side = (l, r, u = 0) => face(mass, at(u, l), at(u, r));
  // Cut the garage back into the ground floor. The upper floor plate
  // bridges it, leaving the original outside corners at street level.
  const wing = front(east, 1);
  const pitch = bayPitch(wing.length, 8);
  const split = east + (1 - east) * pitch * 4 / wing.length;
  const serviceFront = front(split, 1);
  const deep = split + 2 * pitch * (1 - east) / wing.length;
  mass.block([at(0.027, 0.053), at(deep, 0.053), at(deep, 0.41), at(1, 0.41),
    at(1, 1), at(0.027, 1)], { top: arcade, tone: recess, edges: false });
  colonnade(glass, stone, front(0, west), 4);
  lobby(mass, glass, front(west, east));
  colonnade(glass, stone, front(east, split), 4);
  garage(serviceFront, pitch);
  avenueArcade(mass, stone, glass, side(1, 0));
  serviceWall(face(mass, ne, at(1, 0.41)));
  for (const wall of [face(mass, at(1, 0.41), se), face(mass, se, sw)]) {
    curtain(glass, wall, 0, arcade, 1, Math.round(wall.length / 1.7));
  }

  const head = top - 8.95;
  const storey = (head - arcade) / 17;
  const terrace = arcade + 11 * storey;
  const shoulder = head - storey;
  // Offset the glass crown behind the end bays. The stone return,
  // screen and its recessed roof must meet on the same grid line.
  const setback = 0.20, far = 0.807;
  // The long wing steps down one storey across the glazed joint.
  // Keep the floors aligned up to the base of the lower lantern.
  function frontWing(l, r, bays) {
    const crown = l === 0 ? head : shoulder;
    const floors = l === 0 ? 17 : 16;
    const outline = plan(l, 0, r, seam);
    mass.block(outline, { base: arcade, top: crown, tone: slate, roof: roofs[0], soffit: true, edges: false });
    around(mass, outline, (f, i) => {
      if (i === (l === 0 ? 1 : 3)) {
        // The inner walls disappear into the link. Only the stone
        // returns flanking the deep glass slot are exposed.
        const reveal = l === 0 ? side(0, slot, west) : side(slot, 0, east);
        reveal.band(0, reveal.length, arcade, crown, 0.13, slate, -0.33);
        const end = l === 0 ? 0 : reveal.length - 0.84;
        reveal.band(end, end + 0.84, arcade, crown, 0.19, precast, -0.13);
        return;
      }
      if (i === 2) {
        // The rear penthouse stops short of both end walls.
        const reveal = l === 0 ? setback : 1 - far;
        const start = l === 0 ? reveal : 1;
        offices(glass, stone, south(start - reveal, start, seam), terrace, shoulder, 5, 3);
        return;
      }
      offices(glass, stone, f, arcade, crown, floors, i === 0 ? bays : 4, i === 0);
    });
    // Pull the long roof back from the joint, leaving a shoulder
    // beside the taller corner pavilion and a clear view up the slot.
    const inset = l === 0 ? 0.01 : 0.021;
    lantern(mass, glass, decks, plan(l + inset, 0.018, r - inset, seam - 0.034),
      crown, crown + (top - head));
  }
  frontWing(0, west, 4);
  frontWing(east, 1, 8);
  const link = plan(west, slot, east, seam);
  mass.block(link, { base: arcade, top: shoulder, tone: slate, roof: roofs[1] });
  const spine = face(mass, link[0], link[1]);
  blueWall(glass, spine, arcade, shoulder, 16, true);
  spine.band(0, spine.length, shoulder - 0.36, shoulder + 0.12, 0.47, silver, -0.41);
  roofSheets(decks, link, shoulder + 0.04, 0);
  // Close the exposed cheek above the lower roof and return the
  // curtain wall against the back of the recessed entrance.
  const cheek = side(slot, seam, west);
  curtain(glass, cheek, shoulder, head, 1, 10);
  cheek.band(0, cheek.length, head - 0.51, head + 0.54, 0.24, lintel, -0.24);

  // The station elevation has two narrow end towers and a longer
  // eight-bay centre. Recess the blue links behind all three volumes.
  const belt = terrace - storey;
  const groups = [[0.006, 0.161, 2], [0.219, 0.787, 8], [0.845, 0.987, 2]];
  const back = plan(0.025, seam, 0.964, 0.946);
  mass.block(back, { base: arcade, top: terrace, tone: slate, edges: false });
  roofSheets(decks, back, terrace + 0.025, 0);
  for (const [i, [l, r, bays]] of groups.entries()) {
    const block = plan(l, returnLine, r, 1);
    mass.block(block, { base: arcade, top: belt, tone: slate, soffit: true, edges: false });
    stationBays(glass, stone, south(l, r, 1), belt, 10, bays);
    for (const u of [l, r]) {
      const end = u === l;
      if ((end && i === 0) || (!end && i === 2)) {
        const wall = end ? side(1, returnLine, u) : side(returnLine, 1, u);
        stationBays(glass, stone, wall, belt, 10, 3);
        const inset = end ? 0.025 : 0.964;
        const link = end ? side(returnLine, seam, inset) : side(seam, returnLine, inset);
        blueWall(glass, link, arcade, terrace, 11);
        const jamb = face(mass, at(end ? u : inset, returnLine), at(end ? inset : u, returnLine));
        jamb.band(0, jamb.length, arcade, belt + 0.5, 0.09, precast, -0.24);
        const reveal = end ? south(0, inset, seam) : south(inset, 1, seam);
        reveal.band(0, reveal.length, arcade, terrace, 0.16, lintel, -0.32);
      } else {
        const cheek = end ? side(1, 0.946, u) : side(0.946, 1, u);
        cheek.band(0, cheek.length, arcade, belt + 0.4, 0.06, precast, -0.31);
      }
    }
    if (i) blueWall(glass, south(groups[i - 1][1], l, 0.946), arcade, terrace, 11);
    // A glazed top floor under three separate projecting eaves.
    const cap = plan(l + 0.004, returnLine, r - 0.004, 0.991);
    mass.block(cap, { base: belt, top: terrace - 0.3, tone: slate, edges: false });
    around(mass, cap, (f, edge) => {
      if (!edge) return;
      // Only the outside walls run the full depth of the setback.
      const cheek = (edge === 1 && i < 2) || (edge === 3 && i > 0);
      const wall = !cheek ? f : edge === 1 ? face(mass, at(r - 0.004, 0.946), cap[2])
        : face(mass, cap[3], at(l + 0.004, 0.946));
      blueWall(glass, wall, belt + 0.49, terrace - 0.32, 1);
      const eave = i === 1 ? 1.12 : 1.94;
      mass.loft(f.rect(-0.42, f.length + 0.42, 0.42, -0.3),
        f.rect(-eave, f.length + eave, eave, -0.3), terrace - 0.52, terrace - 0.2, precast,
        { soffit: true });
      f.band(-eave, f.length + eave, terrace - 0.2, terrace, eave, lintel, -0.31);
    });
    roofSheets(decks, cap, terrace + 0.04, 0);
  }

  // Two full-width terraces open towards Monticello and Bank.
  // The stepped glass volume bears on the centre of the station wing.
  balcony(mass, decks, plan(0.026, seam, setback, 0.976), terrace, 3);
  balcony(mass, decks, plan(far, seam, 0.967, 0.976), terrace, 1);
  const upper = plan(setback, seam, far, 0.985);
  mass.block(upper, { base: terrace, top: shoulder, tone: slate, edges: false });
  around(mass, upper, (f, i) => {
    if (!i) return;
    upperGlass(glass, f, terrace, shoulder);
    f.band(0, f.length, terrace, terrace + 0.32, 0.48, slate, -0.18);
    f.band(0, f.length, terrace + 0.32, terrace + 0.43, 0.51, silver, -0.18);
  });
  roofSheets(decks, upper, shoulder + 0.04, 0);
  lantern(mass, glass, decks, plan(setback + 0.003, seam + 0.046, far - 0.003, 0.979), shoulder, head + 0.44);
  // Only the taller pavilion rises above the rear lantern's sill.
  const wall = south(0, setback + 0.003, seam);
  curtain(glass, wall, shoulder + 0.54, head, 1, Math.round(wall.length / 1.67));
}
