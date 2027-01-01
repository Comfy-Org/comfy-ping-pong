import { arcadeBay, arcadePier, arcadePortal, garageEntry, garagePier, garageVent, loadingDoor, pavilionEntry, portalScreen, screenPier, soffit } from './CharlotteDetails.js';
import { tube } from './NauticusSteel.js';
import { FRONTAGE } from '../materials.js';
import { edgeFrame } from './Frontage.js';
import { roofSheets } from './parts.js';
import { around, brickFace, face } from './StreetFront.js';

const { recess, windows, slate, sky, silver, precast, cornice, officeGlass, lintel, roofs, bronze, shop } = FRONTAGE;
const arcade = 5.85, jamb = 0.53;
const west = 0.287, east = 0.402, pierWidth = 0.96;
const garageReturn = 2.18;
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
      entries.push([point(x + pierWidth), point(x + pitch), 4, pierWidth]);
    }
  }
  entries.push([point(length * west + jamb), point(length * east - jamb), 6, jamb]);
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

// The bronze band between paired windows is folded into horizontal
// ribs. Recess its face behind the stone and bring the two turned
// edges forward of the transom, leaving the gold strip visible below.
function spandrel({ band, panel }, a, b, low, high) {
  band(a, b, low, high, 0.31, bronze, 0.08);
  const step = (high - low) / 5;
  for (let i = 0; i < 5; i++) {
    const y = low + i * step;
    panel(a, b, y + 0.026, y + step, bronze, 0.328, FRONTAGE.hotelGlass[0]);
  }
  // Put the folded edges in the same skin. Their ends are buried in
  // the piers, so neither strip needs an enclosed box at each floor.
  panel(a, b, low, low + 0.055, FRONTAGE.tires, 0.347, bronze);
  panel(a, b, high - 0.055, high, bronze, 0.347, FRONTAGE.hotelGlass[1]);
}

// The lower Charlotte bays read in pairs from the opposite walk.
// Fold the warm transom strip back to the glass between the three
// lights, with a dark weather seal at each end of the bronze band.
function pairedFrame(mass, f, a, b, sill, rail, joint, head) {
  const { point, panel } = f;
  const pitch = (b - a) / 3;
  for (let i = 0; i < 3; i++) {
    const l = a + i * pitch, r = l + pitch;
    const left = l + (i ? 0.054 : 0.088), right = r - (i === 2 ? 0.088 : 0.054);
    // The jambs close the ends of the folds. Only their inclined
    // faces are visible between the two reflective sheets.
    const fold = d => [point(left, d), point(right, d)];
    mass.loft(fold(0.098), fold(0.307), rail - 0.085, rail - 0.024, bronze);
    mass.loft(fold(0.307), fold(0.114), rail - 0.024, rail + 0.057, shop);
    mass.loft(fold(0.11), fold(0.354), joint - 0.094, joint - 0.069, bronze);
    panel(left, right, joint - 0.069, joint, shop, 0.354, precast);
    if (i === 2) continue;
    // Carry one mullion through the spandrel. Its cap stands clear
    // of the folded ribs but behind the stone on either side.
    const foot = sill + 0.03;
    for (const side of [-1, 1]) {
      const edge = r + side * 0.054;
      const front = point(edge, 0.37), back = point(edge, 0.084);
      mass.panel(side < 0 ? back : front, side < 0 ? front : back, foot, head, slate, 0);
    }
    panel(r - 0.054, r + 0.054, foot, head, bronze, 0.37);
    panel(r - 0.046, r - 0.025, foot, head, roofs[2], 0.376);
  }
}

// Paired floors share a deep stone surround. Alternate the pale
// spandrels with dark bronze panels and narrow transom lights.
function offices(mass, glass, f, base, top, floors, bays, charlotte = false) {
  const { length: w, band, panel } = f;
  const pier = 1.04, pitch = (w - pier) / bays, dy = (top - base) / floors;
  // A darker stone base spans three pairs of floors. Wrap the outside
  // corners with solid quoins so there is no notch between elevations.
  const split = floors > 8 ? base + 6 * dy : base;
  for (let j = 0; j <= bays; j++) {
    const x = j * pitch;
    const left = j === 0 ? -0.64 : x, right = j === bays ? w + 0.64 : x + pier;
    // Smooth precast panels above the stone arcade. Follow each
    // pier joint over the projecting belts and around the end bays.
    if (split > base) band(left, right, base, split, 0.65, cornice, -0.08);
    band(left, right, split, top, 0.65, lintel, -0.08);
    const u = x + pier / 2;
    panel(u - 0.02, u + 0.02, base, top, cornice, 0.674);
    for (let k = 0; k <= floors; k++) {
      const y = base + k * dy;
      if (k % 2 === 0) panel(u - 0.02, u + 0.02, y - 0.51, y + 0.76, cornice, 0.744);
      else if (k === floors) panel(u - 0.02, u + 0.02, y - 0.51, y + 0.41, cornice, 0.744);
      else panel(left, right, y - 0.022, y + 0.022, cornice, 0.681);
    }
    if (j === bays) break;
    const a = x + pier, b = x + pitch;
    // Wrap a dark metal liner around each pair of lights. The sill
    // and head sit behind the projecting precast grid on both returns.
    for (const edge of [a, b - 0.088]) band(edge, edge + 0.088, base, top, 0.39, bronze, 0.07);
    for (let k = 0; k < floors; k++) {
      const y = base + dy * k, head = y + dy;
      const seed = (j * 17 + k * 7) % 23;
      const upper = k % 2 === 1, paired = !upper && k + 1 < floors;
      const sill = y + (upper ? 0.41 : 0.76), end = head - (paired ? 0.41 : 0.51);
      // The darker lower block reflects the streets. Above the change
      // in stone, graded blue glass fills the paired punched openings.
      const low = head <= split + 0.01;
      const foot = low ? windows[2] : officeGlass[seed % 2];
      const tint = low ? windows[3] : seed % 5 ? officeGlass[2] : sky;
      const framed = charlotte && low;
      const single = !upper && !paired;
      const transom = end - (single ? 1.05 : paired ? 0.72 : 0);
      pane(glass, f, a, b, sill, transom, foot, tint, 0.09);
      if (!upper) {
        if (paired) spandrel(f, a, b, end, head + 0.41);
        pane(glass, f, a, b, transom, end, shop, low ? lintel : precast, 0.11);
        // Pitch the sill back to the glass. The shadow joint under
        // its nose runs the width of the opening between the piers.
        band(a, b, sill - 0.074, sill + 0.026, 0.77, cornice, 0.08);
        mass.loft(f.rect(a, b, 0.785, 0.078), f.rect(a, b, 0.155, 0.078),
          sill + 0.026, sill + 0.112, lintel, { cap: true });
        if (single) panel(a, b, end - 0.55, end - 0.47, slate, 0.23);
        if (framed) pairedFrame(mass, f, a, b, sill, transom, end, head + dy - 0.51);
        else panel(a, b, transom - 0.06, transom + 0.06, slate, 0.24);
      }
      if (!paired) band(a, b, end - 0.085, end, 0.4, bronze, 0.07);
      if (framed) continue;
      for (const t of [1 / 3, 2 / 3]) {
        const u = a + (b - a) * t;
        panel(u - 0.061, u + 0.061, sill, end, slate, 0.26);
        panel(u - 0.026, u + 0.026, sill, end, bronze, 0.277);
      }
    }
  }
  // Wide horizontal courses run continuously through the stone
  // piers. Leave one single row of windows below the roof lantern.
  for (let j = 0; j <= floors; j += 2) {
    const y = base + dy * j;
    const tint = y < split ? cornice : lintel;
    band(-0.71, w + 0.71, y - 0.51, y + 0.76, 0.72, tint, -0.1);
    panel(-0.71, w + 0.71, y - 0.19, y - 0.135, cornice, 0.77);
    if (j === 2 && floors > 8) {
      band(-1.06, w + 1.06, y - 0.65, y - 0.48, 1.08, cornice, -0.12);
      band(-1.31, w + 1.31, y - 0.48, y - 0.22, 1.33, lintel, -0.12);
    }
  }
  if (floors % 2) {
    band(-0.71, w + 0.71, top - 0.51, top + 0.54, 0.72, lintel, -0.21);
    band(-0.76, w + 0.76, top + 0.41, top + 0.48, 0.76, cornice, 0.68);
    band(-0.83, w + 0.83, top + 0.48, top + 0.59, 0.83, precast, -0.28);
  }
}

// Recess the shop fronts behind full-height piers. Keep the column
// toes and the dark floor within the mapped walls at walking height.
function colonnade(mass, glass, stone, f, bays, sharesGaragePier = false) {
  const { length: w, band } = f;
  // The garage starts with the closing pier of the east arcade. Counting
  // it twice shortens every opening relative to the Charlotte landings.
  const pitch = sharesGaragePier ? w / bays : bayPitch(w, bays);
  band(0, w, 0, 0.043, 0.067, slate, -2.14);
  band(-0.2, w + 0.2, arcade - 0.52, arcade, 1.04, lintel, -2.13);
  band(-0.22, w + 0.22, arcade - 0.64, arcade - 0.52, 1.08, slate, -2.1);
  for (let j = 0; j < bays; j++) {
    const x = j * pitch;
    arcadePier(mass, stone, f, x, x + pierWidth, j % 2 === 1);
    const a = x + pierWidth, b = x + pitch;
    const entry = j === 1 || j === bays - 1;
    arcadeBay(mass, f, a, b, entry);
    // Line the deep overhang between the flared capitals. The four
    // soffit trays follow the glazing below and stop at the mullions.
    soffit(f, a + 0.12, b - 0.12, 1.025, -1.72, arcade - 0.64, 4);
    for (let i = 0; i < 4; i++) {
      const l = a + i * (b - a) / 4, r = a + (i + 1) * (b - a) / 4;
      const door = entry && (i === 1 || i === 2);
      pane(glass, f, l, r, door ? 0.08 : 0.52, 3.26, recess, door ? shop : officeGlass[1], -1.85);
      pane(glass, f, l, r, 3.38, 5.16, windows[2], sky, -1.85);
    }
    if (entry) {
      band(a, b, 3.32, 3.49, 0.65, bronze, -1.8);
      band(a, b, 3.49, 3.57, 0.71, silver, -1.81);
    }
  }
  if (!sharesGaragePier) arcadePier(mass, stone, f, w - pierWidth, w, false);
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
function lobby(mass, glass, stone, f) {
  const { band, length: w } = f;
  const pitch = (w - 2 * jamb) / 6;
  band(0, w, 0, 0.055, 0.067, slate, -2.08);
  arcadePortal(mass, stone, f, jamb, pitch);
  for (let i = 0; i < 6; i++) {
    const l = jamb + pitch * i, r = l + pitch;
    const door = i === 2 || i === 3;
    pane(glass, f, l, r, door ? 0.09 : 0.32, 2.98, recess, door ? shop : windows[1], -1.81);
    pane(glass, f, l, r, 3.06, 4.16, windows[0], silver, -1.81);
    pane(glass, f, l, r, 4.91, arcade - 0.03, windows[2], sky, -1.81);
  }
  // Centre the caps over the pane joints. Keep the meeting stile
  // below the transom separate so the two door leaves remain equal.
  for (let i = 0; i <= 6; i++) {
    const x = jamb + pitch * i, foot = i === 3 ? 3.06 : 0.067;
    band(x - 0.044, x + 0.044, foot, 5.84, -1.68, bronze, -1.95);
    band(x - 0.022, x + 0.022, foot, 4.16, -1.655, slate, -1.69);
  }
  band(jamb, w - jamb, 2.98, 3.06, -1.64, silver, -2);
  portalScreen(mass, f);
}

// Charlotte's service bays and three-lane garage mouth share a low
// precast return. Fit the throat inside the last two structural bays,
// preserving the entire festival lawn and the public crossing outside.
function garage(mass, stone, f, pitch) {
  const { band, panel, length: w } = f;
  const pier = pierWidth, gate = pitch * 2 + pier;
  // The outer wall follows the skewed east elevation. Narrow the
  // inner lining behind its jamb so it stays inside that return.
  band(w - pier, w - 0.76, 0, 4.21, -garageReturn, slate, -14.6);
  // A recessed grille continues around the exposed corner, between
  // the transfer beam and the stone head of the vehicle openings.
  band(0, w, 4.21, 4.49, 0.21, lintel, -2.14);
  band(0, w, 4.49, arcade, -0.27, slate, -2.14);
  for (let j = 0; j <= 4; j++) {
    const x = j * pitch;
    band(x, x + pier, 4.49, 5.37, 0.11, precast, -0.31);
    if (j < 4) garageVent(mass, f, x + pier, x + pitch);
  }
  band(-0.16, w + 0.16, arcade - 0.48, arcade, 0.72, precast, -2.14);
  band(-0.26, w + 0.26, arcade - 0.19, arcade, 0.84, lintel, -2.14);
  for (const x of [0, pitch, pitch * 2, w - pier]) {
    garagePier(mass, stone, f, x, x + pier);
    band(x, x + pier, 0, 4.21, -1.98, precast, x === pitch * 2 ? -14.6 : -garageReturn);
  }
  for (const x of [0, pitch]) {
    const l = x + pier, r = x + pitch;
    loadingDoor(mass, f, l, r);
    band(l, r, 0, 0.047, 0, slate, -2.11);
    band(l, r, 0.04, 4.21, -0.68, bronze, -2.1);
  }
  const end = w - pier;
  // The edge beams carry a shaded ceiling above three distinct
  // lanes. Darken the pavement in steps under the slab.
  for (const [near, far, tone] of [[0, 2.8, roofs[1]], [2.8, 6.4, slate], [6.4, 14.6, FRONTAGE.tires]]) {
    band(gate, end, 0, 0.04, -near, tone, -far);
  }
  for (const x of [gate, end - 0.18]) {
    band(x, x + 0.18, 0.38, 3.78, -2.67, slate, -14.5);
  }
  band(gate, end, 3.78, 4.21, 0.17, recess, -14.6);
  band(gate, end, 4.21, arcade, -2.14, slate, -14.6);
  panel(gate, end, 0.04, 3.78, windows[2], -14.5, FRONTAGE.tires);
  garageEntry(mass, f, gate, end);
}

// The pavilion aisle meets the east return below the two stone
// frames. Set the doors deeper than the flanking windows and bridge
// the recess with the same dark transom as the glass joint above.
function pavilionFront(mass, glass, stone, wall) {
  const { point, length, band } = wall;
  const centre = (144 - point(0)[1]) * length / (point(length)[1] - point(0)[1]);
  const joint = centre - 2.1, end = centre + 2.1;
  pavilionEntry(mass, glass, stone, wall, joint, end, arcade);
  const depth = -0.67, pier = 0.46, sill = 0.57, head = 4.38;
  for (const [l, r, count] of [[length * 0.41, joint, 1], [end, length, 3]]) {
    const pitch = (r - l) / count;
    for (let j = 0; j < count; j++) {
      const a = l + pitch * j, b = a + pitch;
      for (const x of [a, b - pier]) {
        band(x, x + pier, 0, head, 0, precast, -2.07);
        band(x, x + pier, 0, 0.45, 0.06, slate, -0.12);
        brickFace(stone, point(x), point(x + pier), head, lintel, 0.45, { scale: 4, offset: x });
      }
      const left = a + pier, right = b - pier;
      band(left, right, 0, sill, 0, cornice, -2.07);
      band(a, b, head, arcade, 0, precast, -2.07);
      brickFace(stone, point(a), point(b), arcade, lintel, head, { scale: 4, offset: a });
      // Continue the dressed stone around the adjacent window reveals.
      for (const [x, d, e] of [[left, 0, depth], [right, depth, 0]]) {
        brickFace(stone, point(x, d), point(x, e), head, lintel, sill, { scale: 4, offset: x + d, rise: sill - 0.45 });
      }
      const inset = face(mass, point(left, depth), point(right, depth));
      curtain(glass, inset, sill, head, 1, 3);
      band(left, right, 3.34, 3.45, depth + 0.24, slate, depth);
    }
  }
}

// Carry the garage pier around the skew corner before dividing the
// return into equal bays. Its full depth must clear the first blades.
function serviceWall(mass, stone, f) {
  const { length: w, rect, band, point } = f;
  const corner = garageReturn + 0.06, run = (w - corner) / 3;
  band(0, w, 0, arcade, -0.32, recess, -0.53);
  band(0, w, 0, 0.46, 0.09, slate, -0.51);
  band(0, w, 0.46, 0.535, 0.09, cornice, -0.51);
  band(0, w, 4.21, 4.49, 0.21, lintel, -0.48);
  band(0, w, 5.37, arcade, 0.72, precast, -0.51);
  band(0, w, arcade - 0.19, arcade, 0.84, lintel, -0.51);
  screenPier(mass, stone, f, 0, corner);
  for (let j = 0; j < 3; j++) {
    const l = corner + j * run, end = corner + (j + 1) * run, r = end - pierWidth;
    screenPier(mass, stone, f, r, end);
    // The midpoint joint in the stone apron picks up the mullion
    // above it. Pitch the sill outwards under the lower blade bank.
    band(l, r, 0.535, 1.51, 0.025, recess, -0.48);
    const mid = (l + r) / 2;
    for (const [a, b] of [[l + 0.016, mid - 0.009], [mid + 0.009, r - 0.016]]) {
      band(a, b, 0.535, 1.51, 0.046, precast, 0.025);
      brickFace(stone, point(a, 0.035), point(b, 0.035), 1.51, FRONTAGE.exchangeStone,
        0.535, { scale: 2.5, offset: a - l });
    }
    band(l, r, 1.51, 1.57, 0.134, cornice, -0.48);
    mass.loft(rect(l, r, 0.134, -0.48), rect(l, r, 0.07, -0.48), 1.57, 1.62, lintel, { cap: true });
    garageVent(mass, f, l, r, 1.62, 4.21);
    garageVent(mass, f, l, r);
  }
}

const stationPier = 0.84;

// Carry the three station wings down to the covered passage. The
// shallow plinth follows the lot line, with the windows and both
// narrower glazed links set back inside it.
function passageFront(mass, glass, stone, f, bays) {
  const { length: w, point, band, rect } = f;
  const pier = stationPier, pitch = (w - pier) / bays;
  const sill = 0.68, rail = 3.49, head = 4.78, depth = -0.81;
  band(0, w, head, arcade, 0, precast, -2.43);
  brickFace(stone, point(0), point(w), arcade, lintel, head, { scale: 4 });
  band(0, w, head - 0.13, head, -0.12, bronze, -2.43);
  for (let j = 0; j <= bays; j++) {
    const x = j * pitch;
    band(x, x + pier, 0, 0.43, 0, slate, -2.43);
    band(x, x + pier, 0.43, head, 0, precast, -2.43);
    brickFace(stone, point(x), point(x + pier), head, lintel, 0.43, { scale: 4, offset: x });
    if (j === bays) break;
    const a = x + pier, b = x + pitch;
    for (const [u, front, back] of [[a, 0, depth], [b, depth, 0]]) {
      brickFace(stone, point(u, front), point(u, back), head, lintel, sill,
        { scale: 4, offset: u + front, rise: sill - 0.43 });
    }
    band(a, b, 0, sill - 0.11, -0.055, slate, -2.43);
    mass.loft(rect(a, b, 0, -2.43), rect(a, b, depth, -2.43), sill - 0.11, sill, cornice, { cap: true });
    const bay = face(mass, point(a, depth), point(b, depth));
    curtain(glass, bay, sill, head, 1, 3);
    bay.band(0, b - a, rail, rail + 0.12, 0.19, bronze);
    bay.band(b - a - 0.104, b - a, sill, head, 0.24, slate);
  }
}

// The lower wings have continuous pale piers and a folded bronze
// spandrel at every floor. The gold strip sits above the bronze here,
// the opposite order to the paired openings on Charlotte.
function stationBays(glass, stone, f, top, floors, bays) {
  const { length: w, point, panel, band } = f;
  const pier = stationPier, pitch = (w - pier) / bays, rise = (top - arcade) / floors;
  for (let j = 0; j <= bays; j++) {
    const x = pitch * j;
    const left = j ? x : -0.55, right = j === bays ? w + 0.55 : x + pier;
    band(left, right, arcade, top, 0.56, precast, -0.18);
    brickFace(stone, point(left, 0.56), point(right, 0.56), top, lintel, arcade, { scale: 4, offset: left });
    for (let k = 1; k < floors; k++) {
      const y = arcade + rise * k;
      panel(left, right, y - 0.023, y + 0.023, cornice, 0.588);
    }
    if (j === bays) break;
    const a = x + pier, b = x + pitch;
    for (let k = 0; k < floors; k++) {
      const y = arcade + k * rise, sill = y + 1.37;
      const tone = k < 5 ? windows[3] : (j + k) % 5 ? officeGlass[2] : sky;
      spandrel(f, a, b, y - 0.03, y + 0.91);
      // Opaque champagne trim above the bronze folds catches the
      // light independently of the reflections in the panes.
      panel(a, b, y + 0.91, sill, shop, 0.164, precast);
      pane(glass, f, a, b, sill, y + rise - 0.03, officeGlass[0], tone, 0.09);
      band(a, b, sill - 0.065, sill + 0.032, 0.262, bronze, 0.08);
    }
    // Keep the glazing and the narrow metal frame in the same reveal.
    // The bronze panels pass uninterrupted in front of the mullions.
    for (const t of [0, 1 / 3, 2 / 3, 1]) {
      const u = a + 0.045 + (b - a - 0.09) * t;
      band(u - 0.045, u + 0.045, arcade, top, 0.225, slate, 0.06);
    }
  }
  band(-0.61, w + 0.61, arcade - 0.29, arcade + 0.16, 0.62, precast, -0.18);
  band(-0.61, w + 0.61, top - 0.35, top + 0.51, 0.62, lintel, -0.15);
  panel(-0.61, w + 0.61, top + 0.25, top + 0.31, cornice, 0.645);
}

// One continuous folded roof per wing. Carry the outer corners out
// along both wall axes, with shorter returns over the two glass slots.
// The back edge stays put against the taller volume.
function wingRoof(mass, decks, cap, index, top) {
  const [a, b, c, d] = cap;
  const front = edgeFrame(d, c), back = edgeFrame(a, b);
  const eave = index === 1 ? 1.09 : 1.83;
  const tip = (p, q, depth) => {
    const edge = edgeFrame(p, q);
    return edge.point(edge.length + depth);
  };
  const rim = depth => {
    const l = index === 0 ? depth : depth * 0.52;
    const r = index === 2 ? depth : depth * 0.52;
    const left = back.point(-l), right = back.point(back.length + r);
    return [left, right, tip(right, front.point(front.length + r), depth), tip(left, front.point(-l), depth)];
  };
  mass.block(rim(0.34), { base: top - 0.55, top: top - 0.44, tone: silver, soffit: true, edges: false });
  mass.loft(rim(0.34), rim(eave - 0.09), top - 0.44, top - 0.22, precast);
  mass.block(rim(eave - 0.09), { base: top - 0.22, top: top - 0.135, tone: bronze, edges: false });
  mass.block(rim(eave), { base: top - 0.135, top, tone: lintel, roof: cornice, soffit: true, edges: false });
  roofSheets(decks, rim(eave - 0.25), top + 0.04, 0);
}

// One storey per sheet of glass. The fins stand proud of a dark grid
// with silver leading edges and slim horizontal rails at the floor line.
function blueWall(glass, f, base, top, rows, charlotte = false) {
  const { length: w, panel, band } = f;
  const n = charlotte ? 4 : Math.round(w / 1.64), pitch = w / n, rise = (top - base) / rows;
  for (let j = 0; j < n; j++) {
    const a = j * pitch, b = a + pitch;
    for (let k = 0; k < rows; k++) {
      const y = base + k * rise;
      const seed = (j * 7 + k * 3) % 17;
      pane(glass, f, a, b, y + 0.07, y + rise - 0.07, officeGlass[seed < 4 ? 3 : 1],
        seed % 4 ? officeGlass[2] : sky, 0.09);
    }
    // Centre the deep fin over the Charlotte entrance blade.
    const fin = charlotte ? j === 2 : j % 3 === 0;
    const depth = fin ? 0.49 : 0.23;
    band(a - 0.052, a + 0.052, base, top, depth, slate);
    panel(a - 0.041, a + 0.041, base, top, fin ? lintel : windows[3], depth + 0.015);
  }
  band(w - 0.09, w + 0.11, base, top, 0.23, silver, -0.11);
  for (let k = 0; k < rows; k++) {
    const y = base + rise * k;
    band(0, w, y - 0.07, y + 0.075, 0.18, slate);
    if (charlotte) {
      panel(0, w, y + 0.02, y + 0.092, windows[3], 0.195);
      band(0, w, y + rise - 1.01, y + rise - 0.92, 0.166, slate, 0.081);
    } else panel(0, w, y + 0.73, y + 0.82, slate, 0.14);
  }
}

// Five uninterrupted storeys of blue curtain wall bridge the two
// narrow links below. Set silver fins on structural bay lines, then
// divide each bay into the three lights visible from the approaches.
function upperGlass(glass, f, base, top, floors, bays) {
  const { length: w, band, panel } = f;
  const count = bays * 3, pitch = w / count, rise = (top - base) / floors;
  for (let i = 0; i < count; i++) {
    const a = i * pitch, b = a + pitch;
    // A single reflection runs past the floor rails. Keep the narrow
    // transoms within the glass instead of a full-width opaque strip.
    pane(glass, f, a, b, base, top, officeGlass[i % 3 ? 0 : 3], officeGlass[2], 0.09);
  }
  for (let j = 1; j <= floors; j++) {
    const y = base + rise * j;
    panel(0, w, y - 0.98, y - 0.882, slate, 0.159);
    if (j === floors) break;
    band(0, w, y - 0.092, y + 0.073, 0.188, slate, 0.07);
    panel(0, w, y + 0.012, y + 0.073, windows[3], 0.197);
  }
  for (let i = 0; i <= count; i++) {
    const x = i * pitch, fin = i % 3 === 0;
    const radius = fin ? 0.089 : 0.046;
    const depth = fin ? 0.54 : 0.231;
    band(x - radius, x + radius, base, top, depth, slate, 0.062);
    if (fin) band(x - 0.099, x + 0.099, base, top, depth + 0.023, lintel, depth - 0.11);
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

// The broad eaves read as thin blades from the street. Set the
// membrane down inside the metal edge and fall to a perimeter gutter
// on each long side, keeping the ridge below the coping.
function lanternRoof(mass, decks, outline, eave, top) {
  const rim = outline(eave), well = outline(eave - 0.68);
  mass.block(outline(eave - 0.12), { base: top - 0.21, top: top - 0.13, tone: bronze, roof: slate, edges: false });
  mass.block(rim, { holes: [well.slice().reverse()], base: top - 0.13, top,
    tone: lintel, roof: cornice, soffit: true, edges: false });
  mass.block(rim, { holes: [outline(eave - 0.28).reverse()], base: top, top: top + 0.11,
    tone: silver, roof: silver, edges: false });
  const field = outline(eave - 0.94);
  mass.loft(field, field, top - 0.13, top - 0.098, roofs[1]);
  const [a, b, c, d] = field;
  const mid = (p, q) => p.map((v, i) => (v + q[i]) / 2);
  const left = mid(a, d), right = mid(b, c);
  // The ridge cap takes up the slight skew between the two eaves.
  for (const sheet of [[a, b, right, left], [c, d, left, right]]) {
    roofSheets(decks, sheet, top - 0.098, 0, 2.65, 0.012);
  }
  const ridge = face(mass, left, right);
  ridge.band(0, ridge.length, top - 0.04, top + 0.064, 0.165, silver, -0.165);
}

// The two high lanterns have open end bays. Turn the glass in at
// each corner, leaving the steel frame standing clear under the eave.
// The lower, terrace-facing lantern has a continuous perimeter.
function lantern(mass, glass, decks, ring, base, top) {
  const tall = top - base > 6;
  const edges = ring.map((a, i) => edgeFrame(a, ring[(i + 1) % 4]));
  const corner = (i, along, across) => {
    const [x, z] = edges[i].point(along);
    const previous = edges[(i + 3) % 4];
    const [a, b] = previous.point(previous.length - across);
    return [x + a - ring[i][0], z + b - ring[i][1]];
  };
  const outline = d => ring.map((_, i) => corner(i, -d, -d));
  const cut = 2.08;
  const screen = tall ? ring.flatMap((_, i) => [
    corner(i, 0, cut), corner(i, cut, cut), corner(i, cut, 0),
  ]) : ring;
  const soffit = top - 0.62;
  mass.block(screen, { base, top: soffit, tone: slate, edges: false });
  around(mass, screen, f => {
    const { length: w, band, panel } = f;
    const count = Math.max(1, Math.round(w / 1.58));
    const rail = soffit - (tall ? 1.46 : 0.91);
    for (let i = 0; i < count; i++) {
      const x = w * i / count, r = w * (i + 1) / count;
      pane(glass, f, x, r, tall ? base + 1.51 : base, rail,
        tall ? officeGlass[2] : officeGlass[0], i % 3 ? officeGlass[1] : windows[2]);
      pane(glass, f, x, r, rail, soffit, officeGlass[1], windows[2]);
      band(x - 0.05, x + 0.05, base, soffit, 0.22, slate);
      panel(x - 0.04, x + 0.04, base, soffit, silver, 0.23);
    }
    band(0, w, rail - 0.06, rail + 0.065, 0.13, slate);
    if (tall) {
      // The pale lower lights and three close-set rails wrap the
      // recessed glass, including the two short faces at each post.
      pane(glass, f, 0, w, base, base + 1.51, sky, silver);
      band(0, w, base + 1.51, base + 1.62, 0.15, slate);
      panel(0, w, base + 1.575, base + 1.62, silver, 0.164);
      for (const y of [rail + 0.49, rail + 0.98]) band(0, w, y, y + 0.078, 0.14, slate);
    }
  });
  if (tall) {
    for (const { point, length } of edges) {
      const f = face(mass, point(0), point(length));
      f.band(-0.13, 0.13, base, soffit, 0.13, silver, -0.13);
      // The steel at each open corner spans from the low rail up
      // to the head of the glass, behind the exposed corner post.
      for (const t of [0, length - cut]) {
        const inner = t ? t : cut, outer = t ? length : 0;
        tube(mass, point(outer, -0.054), base + 1.56,
          point(inner, -0.054), soffit - 1.42, 0.061, slate);
        for (const y of [base + 1.51, soffit - 1.46, soffit - 0.97, soffit - 0.48]) {
          f.band(t, t + cut, y, y + 0.095, 0.075, slate, -0.075);
        }
      }
    }
  }
  // Mitre the stepped soffit around each glass crown. The pale
  // outer lip overhangs the narrow shadow line at the fascia.
  const eave = tall ? 1.94 : 1.52;
  mass.block(outline(0.38), { base: soffit, top: top - 0.51, tone: silver, soffit: true, edges: false });
  mass.loft(outline(0.38), outline(0.74), top - 0.51, top - 0.43, cornice, { soffit: true });
  mass.block(outline(0.82), { base: top - 0.43, top: top - 0.34, tone: lintel, soffit: true, edges: false });
  mass.loft(outline(0.82), outline(eave - 0.12), top - 0.34, top - 0.21, precast);
  lanternRoof(mass, decks, outline, eave, top);
}

// The plaza sees a four-bay corner tower and a longer
// eight-bay wing. The glazed slot runs down to the Charlotte entrance.
// Bilinear coordinates retain the slight skew of the four OSM corners.
export function plazaTower(mass, glass, { ring, top }, stone, decks) {
  const [ne, se, sw, nw] = ring;
  const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const at = (u, v) => mix(mix(nw, ne, u), mix(sw, se, u), v);
  const plan = (l, t, r, b) => [at(l, t), at(r, t), at(r, b), at(l, b)];
  const slot = 0.046;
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
  mass.block([at(0.027, 0.053), at(deep, 0.053), at(deep, 0.41), at(0.974, 0.41),
    at(0.974, 0.94), at(0.027, 0.94)], { top: arcade, tone: recess, edges: false });
  colonnade(mass, glass, stone, front(0, west), 4);
  lobby(mass, glass, stone, front(west, east));
  colonnade(mass, glass, stone, front(east, split), 4, true);
  garage(mass, stone, serviceFront, pitch);
  avenueArcade(mass, stone, glass, side(1, 0));
  serviceWall(mass, stone, face(mass, ne, at(1, 0.41)));
  pavilionFront(mass, glass, stone, face(mass, ne, se));

  const head = top - 8.95;
  const storey = (head - arcade) / 17;
  const terrace = arcade + 11 * storey;
  const shoulder = head - storey;
  // The glass shoulder spans both blue links and meets the inner
  // edges of the end towers. Leave the two corner terraces open.
  const setback = 0.161, far = 0.845;
  // Both stone frames end on the same single row of windows.
  // Run the narrow glass joint up to the saddle between the roofs.
  function frontWing(l, r, bays) {
    const outline = plan(l, 0, r, seam);
    mass.block(outline, { base: arcade, top: head, tone: slate, roof: roofs[0], soffit: true, edges: false });
    around(mass, outline, (f, i) => {
      if (i === (l === 0 ? 1 : 3)) {
        // The inner walls disappear into the link. Only the stone
        // returns flanking the deep glass slot are exposed.
        const reveal = l === 0 ? side(0, slot, west) : side(slot, 0, east);
        const start = l === 0 ? 0 : 0.18;
        const end = l === 0 ? reveal.length - 0.18 : reveal.length;
        reveal.band(0, reveal.length, arcade, head, 0.13, slate, -0.33);
        // Return the two stone finishes into the slot, leaving a dark
        // vertical gasket between the last panel and the blue glass.
        for (let j = 0; j < 17; j++) {
          const y = arcade + j * storey;
          reveal.band(start, end, y + 0.018, y + storey - 0.018, 0.19, j < 6 ? cornice : lintel, 0.11);
        }
        return;
      }
      if (i === 2) {
        // The rear penthouse stops short of both end walls.
        const reveal = l === 0 ? setback : 1 - far;
        const start = l === 0 ? reveal : 1;
        offices(mass, glass, south(start - reveal, start, seam), terrace, head, 6, 2);
        return;
      }
      offices(mass, glass, f, arcade, head, 17, i === 0 ? bays : 4, i === 0);
    });
    lantern(mass, glass, decks, plan(l + 0.004, 0.007, r - 0.004, seam - 0.019), head, top);
  }
  frontWing(0, west, 4);
  frontWing(east, 1, 8);
  const link = plan(west, slot, east, seam);
  mass.block(link, { base: arcade, top: head, tone: slate, roof: roofs[1] });
  const spine = face(mass, link[0], link[1]);
  blueWall(glass, spine, arcade, head, 17, true);
  spine.band(0, spine.length, head - 0.36, head + 0.12, 0.47, silver, -0.41);
  roofSheets(decks, link, head + 0.04, 0);

  // The station elevation has two narrow end towers and a longer
  // eight-bay centre. Recess the blue links behind all three volumes.
  const belt = terrace - storey;
  const groups = [[0.006, setback, 2], [0.219, 0.787, 8], [far, 0.987, 2]];
  const back = plan(0.025, seam, 0.964, 0.946);
  mass.block(back, { base: arcade, top: terrace, tone: slate, edges: false });
  roofSheets(decks, back, terrace + 0.025, 0);
  for (const [i, [l, r, bays]] of groups.entries()) {
    const block = plan(l, returnLine, r, 1);
    mass.block(block, { base: arcade, top: belt, tone: slate, soffit: true, edges: false });
    const frontage = south(l, r, 1);
    passageFront(mass, glass, stone, frontage, bays);
    stationBays(glass, stone, frontage, belt, 10, bays);
    // Close the two skew end piers against the side walls, without
    // projecting the square ends of the passage through either wall.
    if (i !== 1) {
      const corner = i === 0 ? plan(0.001, 0.94, l, 1) : plan(r, 0.94, 0.999, 1);
      mass.block(corner, { top: 0.43, tone: slate, edges: false });
      mass.block(corner, { base: 0.43, top: arcade, tone: precast, edges: false });
      brickFace(stone, corner[2], corner[3], arcade, lintel, 0.43, { scale: 4 });
    }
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
        // The exposed sides of the piers turn back into the slot.
        // Carry the precast finish and the floor joints to the glass.
        cheek.band(0, cheek.length, arcade, belt + 0.4, 0.06, precast, -0.31);
        brickFace(stone, cheek.point(0, 0.06), cheek.point(cheek.length, 0.06), belt, lintel, arcade, { scale: 4 });
        for (let k = 1; k < 10; k++) {
          const y = arcade + k * storey;
          cheek.panel(0, cheek.length, y - 0.023, y + 0.023, cornice, 0.088);
        }
      }
    }
    if (i) {
      const previous = groups[i - 1][1];
      const link = south(previous, l, 0.946);
      blueWall(glass, link, arcade, terrace, 11);
      curtain(glass, link, 0, arcade, 1, 3);
      link.band(0, link.length, 3.49, 3.61, 0.19, bronze);
      // Cut the paving to the actual passage line. The two jambs
      // have slightly different depths on the trapezoidal footprint.
      mass.block(plan(previous, 0.94, l, 1), { top: 0.034, tone: roofs[1], edges: false });
      for (const jamb of [side(0.946, 1, previous), side(1, 0.946, l)]) {
        brickFace(stone, jamb.point(0), jamb.point(jamb.length), arcade, lintel, 0.43, { scale: 4 });
      }
    }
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
    });
    wingRoof(mass, decks, cap, i, terrace);
  }

  // The two end terraces open towards Monticello and Bank.
  // The stepped glass volume bears on the centre of the station wing.
  balcony(mass, decks, plan(0.026, seam, setback, 0.976), terrace, 3);
  balcony(mass, decks, plan(far, seam, 0.967, 0.976), terrace, 1);
  const upper = plan(setback, seam, far, 0.985);
  mass.block(upper, { base: terrace, top: shoulder, tone: slate, edges: false });
  around(mass, upper, (f, i) => {
    if (!i) return;
    upperGlass(glass, f, terrace, shoulder, 5, i === 2 ? 10 : 3);
    f.band(0, f.length, terrace, terrace + 0.32, 0.48, slate, -0.18);
    f.band(0, f.length, terrace + 0.32, terrace + 0.43, 0.51, silver, -0.18);
  });
  roofSheets(decks, upper, shoulder + 0.04, 0);
  lantern(mass, glass, decks, plan(setback + 0.003, seam + 0.046, far - 0.003, 0.979), shoulder, head + 0.44);
}
