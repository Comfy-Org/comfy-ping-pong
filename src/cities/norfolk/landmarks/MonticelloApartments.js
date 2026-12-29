import { bankCourtDoors, courtPortal, courtWindow } from './BankCourt.js';
import { canopyTrim, exitPair, garagePortal } from './BankPortals.js';
import { bar } from './NorthTrim.js';
import { edgeFrame } from './Frontage.js';
import { roofSheets } from './parts.js';
import { FRONTAGE } from '../materials.js';
import { around, brickFace, face } from './StreetFront.js';

const { lintel, recess, precast, cornice, roofs, silver, slate, bronze, patina, officeGlass, windows, sky } = FRONTAGE;
const base = 6.04, shoulder = 17.08, eaves = 21.43, corner = 4.64;

// The stone fascia continues round from the gallery to the corner
// lantern. Its windows share the same reflections as 440 Monticello.
function panes(glass, f, l, r, sill, head, cols, seed) {
  f.panel(l, r, sill, head, slate, 0.083);
  const pitch = (r - l) / cols;
  for (let j = 0; j < cols; j++) {
    const a = l + pitch * j;
    glass.panel(f.point(a + 0.048), f.point(a + pitch - 0.048), sill + 0.06, head - 0.06,
      windows[2], 0.108, (seed + j) % 6 ? officeGlass[1] : sky);
  }
  f.panel(l, r, head - 0.78, head - 0.69, slate, 0.144);
}

// Carry the pale corner pier through the brick storeys. The two window
// strips terminate below a separate square bay and a glazed lantern.
function lantern(mass, glass, f, limestone) {
  const footprint = d => f.rect(-d, corner + d, d, -corner - d);
  const tower = footprint(0.47);
  const collar = eaves + 0.52, neck = collar + 3.42, roof = neck + 2.5;
  mass.block(tower, { base: base - 0.58, top: neck, tone: lintel, soffit: true });
  around(mass, tower, (wall, i) => {
    const { band, panel, point, length: w } = wall;
    const street = i === 0 || i === 3;
    if (street) {
      const a = i === 0 ? 1.34 : 0.91, b = w - (i === 0 ? 0.91 : 1.34);
      brickFace(limestone, point(0), point(w), neck, lintel, base - 0.58, { scale: 6 });
      band(a, b, base, collar, 0.09, slate);
      for (let k = 0; k < 4; k++) {
        const y = base + k * (shoulder - base) / 3;
        const high = k === 3 ? collar : base + (k + 1) * (shoulder - base) / 3;
        glass.panel(point(a), point(b), y + 0.11, high - 0.94, windows[2], 0.14, sky);
        panel(a, b, high - 0.84, high - 0.08, officeGlass[1], 0.17, silver);
        band(a, b, high - 0.94, high - 0.85, 0.24, slate, 0.1);
      }
      for (let j = 0; j <= 3; j++) {
        const x = a + (b - a) * j / 3;
        band(x - 0.045, x + 0.045, base, collar, 0.27, slate, 0.08);
      }
    }
    band(-0.08, w + 0.08, collar - 0.13, collar + 0.13, 0.24, precast, -0.21);
    panes(glass, wall, 0.63, w - 0.63, collar + 0.38, neck - 0.32, 3, i);
    band(-0.1, w + 0.1, neck - 0.21, neck, 0.21, lintel, -0.18);
  });
  // Glass wraps the four faces above the solid window surrounds.
  const crown = footprint(0.21);
  mass.block(crown, { base: neck, top: roof, tone: slate });
  around(mass, crown, ({ point, length: w, band }) => {
    for (let i = 0; i < 4; i++) {
      const x = i * w / 4;
      glass.panel(point(x), point(x + w / 4), neck + 0.07, roof, windows[2], 0.06, sky);
      band(x - 0.055, x + 0.055, neck, roof, 0.18, bronze, -0.08);
    }
  });
  mass.loft(footprint(0.48), footprint(1.35), roof, roof + 0.36, precast, { soffit: true });
  mass.block(footprint(1.35), { base: roof + 0.36, top: roof + 0.61, tone: lintel });
  mass.block(footprint(1.51), { base: roof + 0.61, top: roof + 0.76, tone: lintel, roof: roofs[1], soffit: true });
}

// Low parapet, deep lintels and four tiers of open galleries. Paired
// balconies share a central pier and a continuous projecting cornice.
function gallery(f, glass, x, width, count, attic = f, projection = 0) {
  const { band, panel } = f;
  const l = x - width / 2, r = x + width / 2;
  const pitch = width / count;
  for (let j = 0; j <= count; j++) {
    const t = l + pitch * j;
    band(t - 0.32, t + 0.32, base, shoulder, 1.85 + projection, precast);
    band(t - 0.46, t + 0.46, shoulder - 0.62, shoulder, 1.97 + projection, lintel);
  }
  for (let row = 0; row < 4; row++) {
    const y = base + row * (shoulder - base) / 3;
    const depth = (row === 3 ? 2.02 : 1.68) + projection;
    band(l - 0.29, r + 0.29, y, y + 0.28, depth + 0.11, lintel);
    if (row === 3) band(l - 0.49, r + 0.49, y - 0.21, y, depth + 0.21, cornice);
    for (let j = 0; j < count; j++) {
      const a = l + j * pitch, b = a + pitch;
      panes(glass, row === 3 ? attic : f, a + 0.69, b - 0.69, y + 0.29, y + 3.1, 3, row + j);
      const inset = row === 3 ? 0 : 0.31;
      band(a + inset, b - inset, y + 1.29, y + 1.36, depth, lintel, depth - 0.09);
      panel(a + inset, b - inset, y + 0.39, y + 0.45, silver, depth);
      const bars = Math.ceil((pitch - 2 * inset) / 0.19);
      for (let k = 0; k <= bars; k++) {
        const t = a + inset + (pitch - 2 * inset) * k / bars;
        panel(t - 0.023, t + 0.023, y + 0.32, y + 1.3, lintel, depth - 0.04);
      }
    }
  }
  for (const t of [l, r]) band(t - 0.045, t + 0.045, shoulder + 1.29, shoulder + 1.36, 2.02 + projection, lintel);
}

const reveal = 1.58, shopDoor = 1.08, lobbyBay = 9, stores = 15;
// First and last grid lines, entrance bay, frame and window head.
const shopGroups = [
  [0, 3, 1, bronze, 3.86], [3, 7, 5, slate, 3.28, 'screen'], [7, 9, 8, bronze, 3.82],
  [9, 10, lobbyBay, FRONTAGE.tires, 4.22, 'entry'], [10, 13, 11, slate, 3.58], [13, stores, 14, bronze, 3.94],
];

// The last stone of the walk meets the sill at the actual door plane.
const screenInset = -0.77;
const doorPlane = feature => feature === 'entry' ? -reveal : feature === 'screen' ? screenInset - 0.72 : -shopDoor;

// One pitch per display bay. Draw the doorway a little farther out
// than its neighbours. The louvred bay and main entry keep their
// suspended metal roofs, clear of the adjacent stone piers.
function stationShades([first, end, door, trim, head, feature], pitch) {
  if (feature) {
    const entry = feature === 'entry';
    const x = (door + 0.5) * pitch, half = entry ? 3.21 : 1.96;
    return [{ l: x - half, r: x + half, reach: entry ? 2.63 : 1.72, low: entry ? 3.69 : 2.95 }];
  }
  const tone = FRONTAGE.awnings[trim === bronze ? 1 : 2];
  return Array.from({ length: end - first }, (_, i) => {
    const j = first + i;
    const entrance = j === door;
    const gap = entrance ? 0.48 : 0.15;
    const l = j * pitch + (j === first ? 0.53 : gap);
    const r = (j + 1) * pitch - (j + 1 === end ? 0.53 : gap);
    return { l, r, reach: entrance ? 1.94 : 1.52, low: entrance ? 3.06 : 3.24, high: head + 0.32, tone, entrance };
  });
}

// The apron centres and shade footprints follow the same skewed shop
// grid. The short fade sits on the brick, back from the through walk.
export function stationEntries(ring) {
  const { point, length } = edgeFrame(ring[15], ring[16]);
  const pitch = (length - corner) / stores;
  const turn = Math.atan2(ring[15][1] - ring[16][1], ring[16][0] - ring[15][0]);
  return shopGroups.map(group => {
    const door = group[2];
    const shades = stationShades(group, pitch).map(({ l, r, reach }) => ({
      at: point(corner + (l + r) / 2, reach * 0.37), width: r - l - 0.7, depth: reach * 0.86, turn,
    }));
    const at = point(corner + (door + 0.5) * pitch, doorPlane(group[5]));
    return { at, width: door === lobbyBay ? 3.62 : 2.44, shades };
  });
}

function canvasAwning(mass, { band, rect }, { l, r, reach, low, high, tone, entrance }) {
  // A thin pitched cover, closed at the ends but open underneath.
  // The back rail sits on the solid header above the recessed glass.
  const slope = (a, b, out, width, color) => mass.loft(
    rect(a, b, reach + out, reach + out - width), rect(a, b, 0.15 + out, 0.15 + out - width),
    low, high, color, { cap: true, soffit: true });
  band(l - 0.04, r + 0.04, high - 0.07, high + 0.05, 0.19, slate);
  slope(l, r, 0, 0.067, tone);
  for (const a of [l, r - 0.045]) {
    mass.loft(rect(a, a + 0.045, reach - 0.025, 0.08), rect(a, a + 0.045, 0.13, 0.08),
      low, high, tone, { soffit: true });
  }
  // Stitched panel seams over the ribs. The braces land on the
  // header rail, above the transoms, including over the door recess.
  const thread = tone === FRONTAGE.awnings[1] ? patina : slate;
  const panels = Math.round((r - l) / 1.15);
  for (let j = 0; j <= panels; j++) {
    const x = l + 0.07 + (r - l - 0.14) * j / panels;
    slope(x - 0.015, x + 0.015, 0.032, 0.042, thread);
    if (j % 2 === 0 || j === panels) {
      slope(x - 0.029, x + 0.029, -0.047, 0.105, slate);
      const arm = d => rect(x - 0.029, x + 0.029, d, d - 0.11);
      mass.loft(arm(reach - 0.09), arm(0.16), low - 0.045, high - 0.24, slate, { soffit: true });
      band(x - 0.052, x + 0.052, high - 0.3, high, 0.17, slate);
    }
  }
  band(l, r, low - 0.21, low, reach, tone, reach - 0.066);
  band(l, r, low - 0.22, low - 0.185, reach + 0.009, precast, reach - 0.075);
  band(l, r, low - 0.07, low, reach - 0.066, slate, reach - 0.16);
  // Binding follows both outside edges of each deeper door hood.
  if (entrance) for (const x of [l + 0.21, r - 0.21]) {
    slope(x - 0.032, x + 0.032, 0.024, 0.036, precast);
    band(x - 0.032, x + 0.032, low - 0.194, low, reach + 0.024, precast, reach - 0.01);
  }
}

function metalAwning(mass, { band, rect }, { l, r, reach, low }, trim, depth) {
  const dark = FRONTAGE.tires;
  band(l, r, low, low + 0.25, reach, trim, depth);
  band(l - 0.05, r + 0.05, low + 0.25, low + 0.31, reach + 0.07, dark, depth);
  band(l, r, low + 0.052, low + 0.086, reach + 0.014, silver, reach - 0.02);
  const n = Math.round((r - l) / 1.05);
  for (let i = 0; i < n; i++) {
    const x = l + i * (r - l) / n;
    band(x + 0.028, x + (r - l) / n - 0.028, low - 0.034, low, reach - 0.14, cornice, depth + 0.1);
    // Centre a pair of linear lights on the underside panels.
    if (i === 1 || i === n - 2) {
      const centre = x + (r - l) / (2 * n);
      band(centre - 0.096, centre + 0.096, low - 0.065, low - 0.034, reach - 0.32, trim, 0.24);
      band(centre - 0.067, centre + 0.067, low - 0.07, low - 0.065, reach - 0.38, lintel, 0.3);
    }
  }
  // Paired tie rods rise from the outer rail to shoes on the fins.
  for (const x of [l + 0.29, r - 0.29]) {
    const y = low + 1.44;
    band(x - 0.1, x + 0.1, y - 0.14, y + 0.14, 0.61, dark, 0.27);
    const joint = d => rect(x - 0.03, x + 0.03, d + 0.05, d - 0.05);
    mass.loft(joint(reach - 0.12), joint(0.57), low + 0.31, y, silver);
  }
}

function stationSidelight({ band }, l, r, trim) {
  band(l, r, 0, 0.24, 0.137, trim);
  band(l, r, 0.24, 0.29, 0.166, silver);
  band(l, r, 2.44, 2.55, 0.16, trim);
}

// Turn the timber fins around the inside corner, stopping at the
// sidelight. The metal shoe wraps below the fins on both faces.
function stationJamb({ band }, l, inset, head, left) {
  const count = Math.round((0.054 - inset) / 0.073);
  const pitch = (0.054 - inset) / count;
  const x = left ? l + 0.66 : l - 0.061;
  for (let i = 0; i < count; i++) {
    const d = inset + i * pitch;
    band(x, x + 0.061, 0.16, head, d + pitch - 0.017, FRONTAGE.masonry[1], d);
  }
  band(l - 0.066, l + 0.726, 0, 0.13, 0.124, slate, inset);
  band(l - 0.07, l + 0.73, 0.13, 0.16, 0.128, silver, inset);
}

// Fit the door pair to the central lights. The wider opening has
// two fixed sidelights, with the same low shoes as the folded returns.
function stationDoor(doors, half, entry, trim) {
  const { band } = doors;
  const leaf = entry ? half / 2 : half;
  exitPair(doors, half, leaf, 0.18, 2.55);
  if (entry) {
    for (const l of [0, half + leaf]) stationSidelight(doors, l, l + leaf, trim);
  }
  // A ribbed scraper between the stone threshold and the door sill.
  // Keep it in the recess, short of the fluted cheeks on both sides.
  const l = half - leaf + 0.13, r = half + leaf - 0.13;
  band(l, r, 0, 0.016, 1.012, silver, 0.32);
  band(l + 0.028, r - 0.028, 0.016, 0.019, 0.984, FRONTAGE.tires, 0.348);
  for (let j = 0; j < 10; j++) {
    const d = 0.4 + j * 0.063;
    band(l + 0.043, r - 0.043, 0.019, 0.024, d, slate, d - 0.034);
  }
}

// The station shops face the platform in groups of unequal width.
// Group the headers above the doors, leaving a full-height stone
// pier between tenancies. Each shop stays inside the column line.
function avenueShops(mass, glass, f, groups = shopGroups, limestone) {
  const { band, point, length: w } = f;
  const pitch = w / groups.at(-1)[1];
  const dark = FRONTAGE.tires;
  band(0, w, base - 0.34, base - 0.1, 0.62, cornice);
  band(0, w, base - 0.1, base, 0.76, lintel);
  for (const group of groups) {
    const [first, end, door, trim, head, feature] = group;
    const a = first * pitch, b = end * pitch;
    const entry = feature === 'entry';
    const screen = feature === 'screen';
    const jamb = screen || limestone ? 0.69 : 0.46;
    for (const t of [a, b - jamb]) {
      band(t, t + jamb, 0, soffit, 0.02, precast, -reveal);
      if (limestone) {
        brickFace(limestone, point(t, 0.02), point(t + jamb, 0.02), soffit, lintel, 0, { scale: 6, offset: t });
        band(t, t + jamb, 0, 0.45, 0.12, cornice);
      } else {
        for (const y of [0.52, 1.66, 2.8, 3.94]) f.panel(t, t + jamb, y, y + 0.027, cornice, 0.042);
      }
    }
    // Recess the continuous window wall. Fold the sidelights back
    // to a pair of narrower doors under a separate deep canopy.
    const inset = screen ? screenInset : -0.36;
    const mid = (door + 0.5) * pitch;
    const half = entry ? 1.67 : 1.13;
    const left = mid - half, right = mid + half;
    const depth = doorPlane(feature);
    const frame = (l, r, front) => {
      band(l, r, 0, head, front, dark, -reveal - 0.045);
      band(l, r, head, soffit, 0.03, precast, front);
    };
    for (const [l, r] of [[a + jamb, left], [right, b - jamb]]) {
      const sill = entry ? 0.18 : screen ? 0.85 : 0.49;
      frame(l, r, inset);
      // Across the Green the long display fronts are divided by broad
      // stone piers, with an individual recessed head over each opening.
      if (limestone && !entry) {
        const bays = Math.max(1, Math.round((r - l) / 4.65));
        const pitch = (r - l) / bays;
        for (let i = 0; i < bays; i++) {
          const u = l + i * pitch, v = u + pitch;
          const left = u + 0.35, right = v - 0.35;
          for (const t of [u, right]) {
            band(t, t + 0.35, 0, head, 0.02, precast, inset);
            brickFace(limestone, point(t, 0.02), point(t + 0.35, 0.02), head, lintel, 0, { scale: 6, offset: t });
          }
          const window = face(mass, point(left, inset), point(right, inset));
          const span = right - left;
          panes(glass, window, 0, span, 0.76, head, Math.max(2, Math.round(span / 1.14)), first + i);
          band(left, right, 0, 0.76, 0.02, precast, inset);
          band(left - 0.07, right + 0.07, 0.66, 0.79, 0.18, cornice, inset);
          band(left, right, head - 0.14, head, 0.11, bronze, inset);
        }
        continue;
      }
      const columns = Math.max(1, Math.round((r - l) / (screen ? 1.71 : 1.32)));
      const window = face(mass, point(l, inset), point(r, inset));
      panes(glass, window, 0, r - l, sill, head, columns, first);
      window.band(0, r - l, 0, sill, 0.16, screen ? slate : cornice);
      window.band(0, r - l, sill - 0.09, sill + 0.02, 0.24, trim);
      for (let i = 0; i <= columns; i++) {
        const t = (r - l) * i / columns;
        window.band(t - 0.042, t + 0.042, sill, head, 0.19, trim);
      }
    }
    frame(left, right, depth);
    for (const [p, q, fromDoor] of [
      [point(left, inset), point(left, depth), false], [point(right, depth), point(right, inset), true],
    ]) {
      const side = face(mass, p, q);
      panes(glass, side, 0, side.length, 0.16, head, 1, door);
      if (groups === shopGroups) {
        const stop = entry ? 0.166 : 0.18;
        stationSidelight(side, fromDoor ? stop : 0, side.length - (fromDoor ? 0 : stop), trim);
      }
    }
    const doors = face(mass, point(left, depth), point(right, depth));
    panes(glass, doors, 0, half * 2, 0.045, head, entry ? 4 : 2, end);
    if (groups === shopGroups) stationDoor(doors, half, entry, trim);
    else {
      doors.band(0, half * 2, 2.44, 2.55, 0.16, trim);
      for (const t of [half - 0.14, half + 0.14]) doors.band(t - 0.028, t + 0.028, 0.86, 1.61, 0.23, silver, 0.09);
    }

    // The recessed shop opposite the platform has fluted returns
    // and a folded metal screen. Keep the fascia clear of lettering.
    if (screen || entry) {
      for (const t of [left - 0.66, right]) {
        band(t, t + 0.66, 0, head, 0.054, dark, inset);
        if (groups === shopGroups) stationJamb(f, t, inset, head, t < mid);
        for (let i = 0; i < 9; i++) {
          const x = t + i * 0.073;
          band(x, x + 0.056, 0.16, head, 0.115, FRONTAGE.masonry[1], 0.05);
        }
      }
    }
    if (screen) {
      band(a, b, head, 4.85, 0.39, windows[2], -0.24);
      for (let y = head; y < 4.85; y += 0.145) band(a, b, y, y + 0.063, 0.51, dark, 0.36);
      for (let j = first; j <= end; j++) band(j * pitch - 0.055, j * pitch + 0.055, head, 4.87, 0.54, dark);
    }
    if (groups === shopGroups) {
      for (const shade of stationShades(group, pitch)) {
        if (feature) metalAwning(mass, f, shade, trim, depth);
        else canvasAwning(mass, f, shade);
      }
    } else {
      const width = entry ? 3.21 : screen ? 1.96 : 2.35;
      const height = entry ? 3.69 : 2.95, reach = entry ? 2.63 : 1.72;
      band(mid - width, mid + width, height, height + 0.31, reach, trim, depth);
      band(mid - width + 0.12, mid + width - 0.12, height - 0.046, height, reach - 0.14, cornice, 0.14);
      band(mid - width - 0.07, mid + width + 0.07, height + 0.31, height + 0.4, reach + 0.08, dark, depth);
    }
    if (entry) {
      band(a, b, head, 5.6, 0.29, slate);
      for (let i = 0; i <= 18; i++) {
        const t = a + pitch * i / 18;
        band(t, t + 0.09, head, 5.6, 0.54, bronze);
      }
    }
  }
}

// The shop groups on the Green turn the corner under the glazed tower.
// Measure from the east jamb of each run so both garage mouths stay clear.
const greenShops = {
  12: [[0, 2, 1, bronze, 3.84], [2, 5, 3, slate, 3.45]],
  13: [[0, 1, 0, slate, 4.16, 'entry'], [1, 4, 2, bronze, 3.92]],
  14: [[0, 3, 1, bronze, 3.64], [3, 5, 4, slate, 4.04], [5, 8, 6, bronze, 3.83], [8, 10, 8, slate, 3.54]],
};

function shopSpan(edge, w) {
  return [edge === 12 ? 0 : portal, w - (edge === 14 ? corner : portal)];
}

export function greenShopEntries(ring) {
  const entries = [];
  for (const edge of [12, 13, 14]) {
    const { point, length } = edgeFrame(ring[edge], ring[edge + 1]);
    const [l, r] = shopSpan(edge, length);
    const pitch = (r - l) / greenShops[edge].at(-1)[1];
    for (const [, , bay, , , feature] of greenShops[edge]) {
      const entry = feature === 'entry';
      entries.push({ at: point(l + (bay + 0.5) * pitch, entry ? -reveal : -shopDoor), width: entry ? 3.86 : 2.72 });
    }
  }
  return entries;
}

// Fold the brick wall back behind each pair of loggias.
// The end bays carry the solid masonry down over the garage openings.
function greenBays(w, edge) {
  const pairs = edge === 14 ? [2, 6, 10] : edge === 13 ? [2] : [1, 4];
  const count = edge === 14 ? 13 : edge === 13 ? 6 : 7;
  const pitch = (edge === 14 ? w - corner : w) / count;
  const bays = [];
  let start = 0;
  for (const i of pairs) {
    bays.push([start * pitch, i * pitch, i - start], [i * pitch, (i + 2) * pitch, 0]);
    start = i + 2;
  }
  bays.push([start * pitch, count * pitch, count - start]);
  return bays;
}

// The apartment wall is recessed but the pale top floor bridges the
// loggias on a projecting entablature. Keep the terrace open to the sky.
const setback = 0.72;
function greenElevation(mass, glass, f, edge, limestone) {
  const { point, band, length: w } = f;
  const end = edge === 14 ? w - corner : w;
  const stone = (l, r, low, high, depth) => brickFace(limestone, point(l, depth), point(r, depth),
    high, lintel, low, { scale: 6, offset: l, rise: low });
  stone(0, end, soffit, base - 0.34, 0);
  stone(0, end, shoulder, eaves, 0);
  for (const [l, r, count] of greenBays(w, edge)) {
    const span = r - l;
    if (!count) {
      const wall = face(mass, point(l, -setback), point(r, -setback));
      const attic = face(mass, point(l), point(r));
      const projection = 0.62, lip = 2.02 + projection - setback;
      gallery(wall, glass, span / 2, span - 0.92, 2, attic, projection);
      // Dressed end walls and an open middle pier frame the paired
      // balconies. Return each railing from the outer slab to the attic.
      for (const x of [l + 0.46, r - 0.46]) {
        band(x - 0.46, x + 0.46, base, shoulder - 0.32, lip - 0.1, precast, -setback);
        stone(x - 0.46, x + 0.46, base, shoulder - 0.32, lip - 0.1);
        const side = face(mass, point(x), point(x, lip));
        side.band(0, lip, shoulder + 1.29, shoulder + 1.36, 0.04, lintel, -0.04);
        for (let t = 0.12; t < lip; t += 0.19) {
          side.band(t - 0.022, t + 0.022, shoulder + 0.28, shoulder + 1.29, 0.022, silver, -0.022);
        }
      }
      band(l, r, base - 0.38, base, lip - 0.08, cornice, -setback);
      band(l - 0.19, r + 0.19, base - 0.13, base + 0.17, lip + 0.05, lintel, 0.03);
      band(l - 0.06, r + 0.06, shoulder - 0.73, shoulder - 0.21, lip, precast, -setback);
      stone(l - 0.06, r + 0.06, shoulder - 0.73, shoulder - 0.21, lip);
      band(l - 0.32, r + 0.32, shoulder - 0.21, shoulder + 0.06, lip + 0.38, lintel, lip + 0.23);
      band(l, r, eaves - 0.34, eaves, 0.38, precast, -0.44);
      band(l, r, eaves, eaves + 0.2, 0.64, lintel, -0.46);
      continue;
    }
    // Pale paired sashes sit between the deep red brick shoulders.
    const pitch = span / count;
    for (let j = 0; j < count; j++) {
      const x = l + (j + 0.5) * pitch;
      for (let k = 0; k < 4; k++) {
        const y = base + k * (shoulder - base) / 3 + 0.58;
        const a = x - 1.02, b = x + 1.02, head = y + 2.28;
        panes(glass, f, a, b, y, head, 2, k + j);
        for (const t of [a, x, b]) band(t - 0.054, t + 0.054, y, head, 0.19, precast);
        band(a, b, head - 0.75, head - 0.67, 0.2, lintel);
        band(a - 0.09, b + 0.09, y - 0.11, y, 0.28, lintel);
        band(a - 0.07, b + 0.07, head, head + 0.11, 0.18, k === 3 ? lintel : bronze);
      }
    }
    // Wrap the projecting cornice back over both balcony cheeks.
    const cap = eaves + (count > 1 ? 0.51 : 0.24);
    band(l, r, shoulder - 0.09, shoulder + 0.12, 0.19, lintel);
    band(l, r, eaves, cap, 0, precast, -5.8);
    band(l, r, cap, cap + 0.09, -0.35, roofs[1], -5.8);
    for (const [y, h, out, tone] of [[-0.38, 0.24, 0.35, precast], [-0.14, 0.24, 0.72, lintel], [0.1, 0.13, 0.41, cornice]]) {
      band(l - out, r + out, cap + y, cap + y + h, out, tone, -0.38);
      for (const t of [l, r]) band(t - out, t + out, cap + y, cap + y + h, -0.38, tone, -setback);
    }
  }
}

// Wrap both display windows into a clipped entrance under the tower.
// The soffit bridges the splayed doors, keeping the street corner open.
const cornerLine = point => [point(0, -corner), point(0, -1.64), point(1.64), point(corner)];
function cornerShop(mass, glass, f) {
  const { point, band } = f;
  const line = cornerLine(point);
  for (let i = 0; i < 3; i++) {
    const wall = face(mass, line[i], line[i + 1]);
    const w = wall.length, door = i === 1;
    panes(glass, wall, 0, w, door ? 0.04 : 0.32, 4.19, 2, 4);
    wall.band(0, w, 2.71, 2.86, 0.15, bronze);
    for (const x of [0, w / 2, w]) wall.band(x - 0.042, x + 0.042, 0, 4.21, 0.18, slate);
    if (!door) wall.band(0, w, 0, 0.32, 0.15, slate);
  }
  band(-0.47, corner, 4.19, base - 0.58, 0.47, precast, -corner);
  band(-0.53, corner, 4.14, 4.24, 0.53, bronze, -corner);
}

// The west elevation folds back between the projecting end wings.
// Break the parapet at the same joints as the brick, with a taller
// pale stair bay directly above the screened entrance.
function avenueBays(w) {
  const pitch = (w - corner) / stores;
  const axis = corner + (lobbyBay + 0.5) * pitch;
  return [
    [corner, 25, 0, 4, 1], [25, 44, -1.36, 4, 0], [44, axis - 3.33, -0.48, 4, 1],
    [axis - 3.33, axis + 3.33, 0.34, 1, -1], [axis + 3.33, 86, -1.12, 4, 1],
    [86, w, 0, 3, 0],
  ];
}

function avenueFront(mass, glass, f, limestone) {
  lantern(mass, glass, f, limestone);
  cornerShop(mass, glass, f);
  const { length: w, point, band } = f;
  avenueShops(mass, glass, face(mass, point(corner), point(w)));
  // Fold the cornice around the projecting wings. Raise only their
  // outer roof bays and stop the lower flashings against the returns.
  for (const [l, r, offset, count, pair] of avenueBays(w)) {
    const wall = face(mass, point(l, offset), point(r, offset));
    const span = r - l, pitch = span / count;
    const stair = pair < 0;
    const cap = eaves + (offset === 0 ? 0.52 : 0);
    if (stair) {
      wall.band(0, span, base, eaves + 0.75, 0.04, lintel, -0.62);
      wall.band(0, span, eaves, eaves + 0.74, -0.62, lintel, -6.3);
      wall.band(0, span, eaves + 0.74, eaves + 0.89, -0.62, roofs[1], -6.4);
      wall.band(-0.65, span + 0.65, eaves + 0.75, eaves + 1.12, 0.95, lintel, -1.28);
    } else {
      gallery(wall, glass, (pair + 1) * pitch, 2 * pitch - 0.66, 2);
      wall.band(0, span, shoulder - 0.12, shoulder + 0.11, 0.18, lintel);
    }
    for (let j = 0; j < count; j++) {
      if (!stair && (j === pair || j === pair + 1)) continue;
      const x = (j + 0.5) * pitch;
      for (let k = 0; k < 4; k++) {
        const y = base + k * (shoulder - base) / 3 + 0.58;
        const half = stair ? 2.17 : 1.03;
        panes(glass, wall, x - half, x + half, y, y + 2.31, stair ? 4 : 2, k + j);
        wall.band(x - half - 0.09, x + half + 0.09, y - 0.11, y, 0.21, lintel);
      }
    }
    if (!stair) {
      if (cap > eaves) {
        wall.band(0, span, eaves, cap, 0, precast, -7.5);
        wall.band(0, span, cap, cap + 0.09, -0.39, roofs[0], -7.5);
      }
      for (const [bottom, top, d, tone] of [
        [-0.38, -0.1, 0.4, precast], [-0.1, 0.16, 0.68, lintel], [0.16, 0.34, 0.35, cornice],
      ]) {
        wall.band(-d, span + d, cap + bottom, cap + top, d, tone, -0.54);
        if (offset === 0) {
          const t = l === corner ? span : 0;
          wall.band(t - d, t + d, cap + bottom, cap + top, -0.54, tone, -7.5);
        }
      }
    }
  }
  // Screen the two roof overruns behind the inner wings. Recess
  // the louvres between the solid cheeks below the metal caps.
  for (const x of [25, 67]) {
    band(x - 3, x + 3, eaves, eaves + 1.86, -6, slate, -9.15);
    for (const t of [x - 3, x + 2.62]) band(t, t + 0.38, eaves, eaves + 1.86, -5.76, precast, -9.15);
    for (let y = eaves + 0.18; y < eaves + 1.75; y += 0.24) {
      band(x - 2.62, x + 2.62, y, y + 0.097, -5.88, windows[3], -6.03);
    }
    band(x - 3.15, x + 3.15, eaves + 1.86, eaves + 2.06, -5.62, cornice, -9.27);
  }
}

function overruns(band, centres) {
  for (const x of centres) {
    band(x - 3, x + 3, eaves, eaves + 1.37, -6, precast, -9.15);
    band(x - 3.16, x + 3.16, eaves + 1.37, eaves + 1.57, -5.86, roofs[0], -9.29);
  }
}

// The two breaks in the Freemason frontage are the ends of the
// mapped drives. Recess the ground storey only, keeping the upper
// apartments continuous across the soffits of the entrance bays.
const portal = 3.12, depth = 7.6, soffit = 4.45;
export function stationBase(mass, bricks, ring, decks) {
  const ground = ring.slice(0, 12);
  for (const edge of [12, 13, 14]) {
    const { point, length } = edgeFrame(ring[edge], ring[edge + 1]);
    const [l, r] = shopSpan(edge, length);
    ground.push(point(l, -reveal), point(r, -reveal));
    if (edge === 14) break;
    const i = edge + 1;
    const f = face(mass, ring[i], ring[i + 1]);
    const { point: mouth, band, panel } = f;
    garagePortal(f, 0, portal, depth, false);
    ground.push(mouth(-portal, -depth), mouth(portal, -depth));
    panel(-portal, portal, 0, soffit, FRONTAGE.tires, -depth + 0.03, slate);
    for (let j = 0; j < 10; j++) {
      const y = 0.22 + j * 0.32;
      panel(-portal, portal, y, y + 0.084, recess, -depth + 0.07);
    }
    for (const sign of [-1, 1]) {
      const x = sign * portal;
      band(x - 0.36, x + 0.36, 0, soffit, 0.16, lintel, -0.58);
      // Return the jamb into the shade. Step the lower wall in at
      // the wheel rail and carry the dark lining up to the soffit.
      band(x - 0.29, x + 0.29, 0, soffit, -0.56, slate, -depth);
      band(x - 0.33, x + 0.33, 0.32, 1.12, -0.61, recess, -depth);
      band(x - 0.34, x + 0.34, 1.12, 1.21, -0.61, silver, -depth);
      band(x - 0.42, x + 0.42, 0, 0.31, 0.18, slate, -depth);
    }
    band(-portal, portal, 0, 0.034, 0.08, roofs[1], -depth);
    band(-portal, portal, 3.68, 3.89, -0.89, silver, -1.13);
    band(-portal, portal, 3.95, soffit, -2.4, slate, -depth);
  }
  const { point, length } = face(mass, ring[15], ring[16]);
  ground.push(...cornerLine(point), point(corner, -reveal), point(length - 0.46, -reveal), point(length - 0.46), ring[16]);
  mass.block(ground, { top: soffit, tone: precast });
  mass.block(ring, { base: soffit, top: base, tone: precast, roof: roofs[1], soffit: true });
  const upper = ring.slice(0, 13);
  for (const edge of [12, 13, 14]) {
    const wall = edgeFrame(ring[edge], ring[edge + 1]);
    for (const [l, r, count] of greenBays(wall.length, edge)) {
      if (!count) upper.push(wall.point(l), wall.point(l, -setback), wall.point(r, -setback), wall.point(r));
    }
    upper.push(ring[edge + 1]);
  }
  const attic = ring.slice(0, 16);
  for (const [l, r, offset] of avenueBays(length)) {
    upper.push(point(l, offset), point(r, offset));
    attic.push(point(l, offset), point(r, offset));
  }
  const tone = FRONTAGE.stationBrick;
  mass.block(upper, { base, top: shoulder, tone, soffit: true });
  mass.block(attic, { base: shoulder, top: eaves, tone: precast, roof: roofs[1], soffit: true });
  // Run the membrane along the avenue and fold a low parapet
  // around the two courts. Leave the shop wings to their own cornices.
  roofSheets(decks, attic, eaves + 0.025, 15);
  for (let i = 0; i < 12; i++) {
    const { length: w, band } = face(mass, upper[i], upper[i + 1]);
    band(0, w, eaves - 0.23, eaves + 0.33, 0.04, precast, -0.38);
    band(-0.1, w + 0.1, eaves + 0.33, eaves + 0.46, 0.15, cornice, -0.47);
  }
  upper.forEach((a, i) => brickFace(bricks, a, upper[(i + 1) % upper.length], shoulder, tone, base, { scale: 1 }));
}

export function stationFront(mass, glass, f, edge, limestone) {
  if (edge === 15) return avenueFront(mass, glass, f, limestone);
  const { band, length: w, point } = f;
  const [start, end] = shopSpan(edge, w);
  avenueShops(mass, glass, face(mass, point(start), point(end)), greenShops[edge], limestone);
  if (start) {
    band(-portal, portal, soffit, base, 0.08, precast);
    band(-portal, portal, soffit, soffit + 0.22, 0.31, lintel);
    band(-portal, portal, base - 0.34, base - 0.1, 0.62, cornice);
    band(-portal, portal, base - 0.1, base, 0.76, lintel);
  }
  greenElevation(mass, glass, f, edge, limestone);
  // Set the stair overruns behind the parapet, inside the two wings.
  overruns(band, edge === 14 ? [24] : [w / 2]);
}

const stairProjection = 0.87;

// Bank Street. The drive terminates at the joint in the surveyed
// facade. Cut the opening and the neighbouring vestibule into the
// plinth so their side walls and ceilings read from the sidewalk.
function bankEntrance(mass, glass, f, centre, stone) {
  const { point, band, panel, rect } = f;
  const left = centre - 2.48, right = centre + 2.48;
  const depth = 8.6, door = right + 1.12, end = door + 3.94;
  const mouth = (a, b, d) => [point(a), point(a, -d), point(b, -d), point(b)];
  const outline = [...mouth(left, right, depth), ...mouth(door, end, 1.48)];
  // Keep the veneer off both cuts in the plinth.
  stone(f, 0, left);
  stone(f, right, door);
  stone(f, end, f.length);
  garagePortal(f, centre, right - centre, depth, true);
  band(left, right, 0, soffit, -depth + 0.04, FRONTAGE.tires, -depth);
  band(left, right, 0, 0.025, 0, slate, -depth);
  for (const x of [left, right]) {
    band(x - 0.09, x + 0.09, 0, soffit, -0.47, recess, -depth);
    band(x - 0.11, x + 0.11, 0, 0.45, -0.22, cornice, -depth);
    band(x - 0.32, x + 0.32, 0, base - 0.36, 0.08, precast, -0.46);
  }
  for (const d of [-1.4, -4.2, -7]) band(left, right, 3.51, soffit, d, bronze, d - 0.4);
  band(left, right, 3.45, soffit, -0.24, FRONTAGE.lancet, -1.41);
  // The transom fans out above a shallow curved sill. Keep the
  // fascia blank, with a thin enamel return below the blue header.
  const span = right - centre;
  const rise = t => 4.24 + 0.65 * t * (2 - t);
  const arch = t => rect(left + span * t, right - span * t, 0.26, -0.3);
  const cap = t => rect(left + span * t, right - span * t, 0.225, 0.125);
  band(left, right, 3.45, 4.24, 0.21, precast, -0.31);
  band(left, right, 3.45, 3.87, 0.29, FRONTAGE.awnings[2], -0.34);
  band(left, right, 3.45, 3.512, 0.308, patina, -0.36);
  for (const x of [centre - 1.38, centre + 1.38]) {
    band(x - 0.156, x + 0.156, 3.602, 3.76, 0.323, slate, 0.26);
    for (const dx of [-0.068, 0.068]) {
      panel(x + dx - 0.036, x + dx + 0.036, 3.646, 3.718, dx < 0 ? FRONTAGE.tires : patina, 0.334);
    }
  }
  panel(left, right, 4.24, 5.56, recess, 0.09);
  glass.panel(point(left), point(right), 4.24, 5.56, windows[2], 0.12, officeGlass[1]);
  band(left, right, 5.31, 5.36, 0.18, silver, 0.11);
  for (let j = -6; j <= 6; j++) {
    const lower = centre + j * (span - 0.26) / 6, upper = centre + j * (span - 0.046) / 6;
    bar(mass, f, lower, rise(1 - Math.abs(lower - centre) / span) - 0.04, upper, 5.56, 0.072, 0.216, lintel);
  }
  for (let j = 0; j < 10; j++) {
    const t = j / 10, u = (j + 1) / 10;
    mass.loft(arch(t), arch(u), rise(t), rise(u), precast);
    mass.loft(cap(t), cap(u), rise(t) + 0.096, rise(u) + 0.096, lintel);
  }
  // Raked joints run up from the lower bed to the curved sill.
  for (const side of [-1, 1]) {
    const joint = x => rect(x - 0.014, x + 0.014, 0.273, 0.25);
    for (let j = 1; j <= 5; j++) {
      const t = j / 6, end = centre + side * (right - centre) * (1 - t);
      mass.loft(joint(end - side * (1 - t) * 0.21), joint(end), 4.24, rise(t), cornice);
    }
    const x = centre + side * (right - centre);
    band(x - 0.379, x + 0.379, 3.86, 4.24, 0.284, lintel, -0.38);
    band(x - 0.403, x + 0.403, 4.24, 4.329, 0.327, cornice, -0.41);
  }
  band(left, right, 3.96, 4.24, 0.26, lintel, 0.18);
  const key = half => rect(centre - half, centre + half, 0.317, 0.23);
  mass.loft(key(0.156), key(0.223), 4.18, 4.96, lintel, { cap: true, soffit: true });
  band(left, right, 3.963, 4.027, 0.308, cornice, 0.24);
  band(left, right, 5.56, 5.73, 0.27, lintel);

  const lobby = face(mass, point(door, -1.48), point(end, -1.48));
  panes(glass, lobby, 0, end - door, 0.08, 4.19, 4, 2);
  exitPair(lobby, lobby.length / 2, lobby.length / 4, 0.184, 2.71);
  canopyTrim(f, (door + end) / 2, end - door + 1.4, 3.79, 2.26);
  lobby.band(0, end - door, 2.71, 2.83, 0.17, bronze);
  band(door - 0.7, end + 0.7, 3.79, 4.08, 2.26, slate, -1.49);
  band(door - 0.76, end + 0.76, 4.08, 4.17, 2.32, silver);
  for (const x of [door, end]) band(x - 0.12, x + 0.12, 0, 3.79, 0.13, lintel, -1.48);
  // Tie rods run from the canopy corners to the stone above
  // the recess. Carry the folded edge back to the door frame.
  for (const x of [door - 0.41, end + 0.41]) {
    const anchor = d => rect(x - 0.026, x + 0.026, d + 0.04, d - 0.04);
    band(x - 0.084, x + 0.084, 5.27, 5.54, stairProjection + 0.09, slate, stairProjection);
    mass.loft(anchor(2.04), anchor(stairProjection + 0.06), 4.17, 5.41, slate);
    band(x - 0.069, x + 0.069, 4.17, 4.247, 2.13, bronze, 1.95);
  }
  for (const x of [door + 0.14, end - 0.14]) {
    band(x - 0.032, x + 0.032, 0, 0.52, -0.035, cornice, -1.48);
    band(x - 0.038, x + 0.038, 0.52, 0.58, -0.035, lintel, -1.48);
  }
  for (let i = 0; i < 6; i++) {
    const x = door - 0.7 + (end - door + 1.4) * (i + 0.5) / 6;
    panel(x - 0.012, x + 0.012, 3.84, 4.08, recess, 2.274);
  }
  return outline;
}

// The blue stair window rises past the two cream rooflines. Wrap its
// deep stone cheeks and oversailing roof around the top landing.
function bankStair(mass, glass, decks, f, x, cap) {
  const footprint = d => f.rect(x - 2.67 - d, x + 2.67 + d, stairProjection + d, -5.4 - d);
  const shaft = footprint(0);
  mass.block(shaft, { base: soffit, top: cap, tone: precast, soffit: true });
  around(mass, shaft, (wall, i) => {
    const { length: w, band, panel } = wall;
    if (!i) {
      for (let row = 0; row < 5; row++) {
        const y = soffit + row * 3.68;
        // The blue spandrels sit behind the same central mullion
        // as the two clear lights. A narrow transom tops each run.
        const l = 0.94, r = w - l;
        panel(l, r, y, y + 3.68, slate, 0.083);
        glass.panel(wall.point(l), wall.point(r), y + 0.06, y + 2.52, officeGlass[0], 0.11, sky);
        panel(l, r, y + 2.58, y + 3.64, officeGlass[2], 0.117, sky);
        for (const h of [y + 2.52, y + 3.09, y + 3.61]) panel(l, r, h, h + 0.07, slate, 0.143);
      }
      for (const x of [0.94, w / 2, w - 0.94]) band(x - 0.048, x + 0.048, soffit, cap - 1.08, 0.19, slate);
      band(0.82, w - 0.82, cap - 1.1, cap - 0.97, 0.264, lintel);
    } else {
      panes(glass, wall, 1.25, w - 1.25, eaves + 0.33, cap - 0.81, 3, i);
    }
    for (let y = base; y < cap - 0.7; y += 1.84) panel(0, w, y, y + 0.041, cornice, 0.038);
    band(-0.44, w + 0.44, cap - 0.58, cap - 0.2, 0.44, cornice, -0.16);
  });
  mass.block(footprint(0.85), { base: cap - 0.2, top: cap, tone: lintel, soffit: true });
  roofSheets(decks, footprint(0.54), cap + 0.024, 0);
}

// Cream paired sashes, with the head flashing tucked into the
// brick. Repeat the casing on the recessed top storey.
function bankWindow(glass, f, x, y, seed, attic = false) {
  const { band, panel } = f;
  const half = attic ? 1.12 : 1.22, a = x - half, b = x + half;
  const head = attic ? eaves - 0.88 : y + 2.4;
  panes(glass, f, a, b, y, head, 2, seed);
  for (const t of [a, x, b]) band(t - 0.046, t + 0.046, y, head, 0.174, lintel, 0.054);
  panel(a, b, head - 0.79, head - 0.68, lintel, 0.19);
  band(a - 0.08, b + 0.08, head, head + 0.087, 0.177, attic ? lintel : bronze);
  band(a - 0.12, b + 0.12, y - 0.13, y, 0.232, lintel);
}

// The square louvres sit on the returns, visible looking back
// along Bank. Keep the blades behind the projecting frame.
function cheekVent({ band, panel }, y) {
  band(0.33, 1.51, y, y + 0.97, 0.075, cornice);
  panel(0.389, 1.451, y + 0.059, y + 0.911, recess, 0.089);
  for (let i = 0; i < 8; i++) {
    const h = y + 0.103 + i * 0.105;
    panel(0.39, 1.45, h, h + 0.057, roofs[1], 0.103, slate);
  }
}

function bankGallery(mass, glass, f, attic, x, width, canopy) {
  const { band, point } = f;
  gallery(f, glass, x, width, 1, attic);
  // Return the top balcony into the setback. A separate stepped
  // roof covers the outer stacks, leaving the others open.
  const l = x - width / 2, r = x + width / 2;
  // Fill the setback beneath the open terrace. The lower tiers
  // have a solid apron, inset doors and a downlight in the soffit.
  if (attic !== f) band(l - 0.29, r + 0.29, shoulder, shoulder + 0.28, 0, lintel, -1.06);
  for (let row = 0; row < 4; row++) {
    const y = base + row * (shoulder - base) / 3;
    const wall = row === 3 ? attic : f;
    wall.panel(l + 0.32, r - 0.32, y + 0.28, y + 3.46, precast, 0.042);
    for (const t of [l + 0.69, r - 0.69]) wall.band(t - 0.055, t + 0.055, y + 0.28, y + 3.19, 0.16, lintel);
    wall.band(l + 0.63, r - 0.63, y + 3.1, y + 3.19, 0.16, lintel);
    if (row === 3) continue;
    band(l + 0.32, r - 0.32, y - 0.24, y, 1.774, precast, 0.03);
    band(l + 0.32, r - 0.32, y - 0.245, y - 0.18, 1.794, cornice, 1.68);
    const ceiling = row === 2 ? shoulder - 0.21 : y + (shoulder - base) / 3 - 0.245;
    band(x - 0.13, x + 0.13, ceiling - 0.045, ceiling, 1.04, bronze, 0.78);
    band(x - 0.09, x + 0.09, ceiling - 0.052, ceiling - 0.045, 1, lintel, 0.82);
  }
  for (const t of [l, r]) {
    const side = t === l ? -1 : 1;
    const a = point(t + side * 0.32), b = point(t + side * 0.32, 1.85);
    const cheek = side < 0 ? face(mass, a, b) : face(mass, b, a);
    for (let row = 0; row < 3; row++) {
      const y = base + row * (shoulder - base) / 3;
      cheekVent(cheek, y + 0.86);
      for (const h of [y + 0.28, y + 2.96]) {
        cheek.panel(0, 1.85, h, h + 0.033, cornice, 0.016);
        f.panel(t - 0.32, t + 0.32, h, h + 0.033, cornice, 1.865);
      }
    }
    if (canopy) band(t - 0.3, t + 0.3, shoulder + 0.28, eaves + 0.5, 1.89, precast, -1.06);
    else {
      const rail = face(mass, point(t, attic === f ? 0 : -1), point(t, 2.02));
      rail.band(0, rail.length, shoulder + 1.29, shoulder + 1.36, 0.04, lintel, -0.04);
      for (let a = 0.13; a < rail.length; a += 0.19) {
        rail.band(a - 0.022, a + 0.022, shoulder + 0.28, shoulder + 1.29, 0.02, silver, -0.02);
      }
    }
  }
  if (canopy) {
    band(l - 0.32, r + 0.32, eaves - 0.69, eaves + 0.37, 1.96, precast, -2.42);
    band(l - 0.52, r + 0.52, eaves + 0.37, eaves + 0.59, 2.19, cornice, -2.47);
    band(l - 0.72, r + 0.72, eaves + 0.59, eaves + 0.83, 2.43, lintel, -2.56);
  }
}

// The second station footprint wraps a courtyard on Bank. Recess the
// upper floors above the terrace and pull the window walls back
// behind the projecting galleries, leaving the surveyed corners at grade.
export function bankWing(mass, bricks, { ring }, glass, decks, limestone) {
  const front = face(mass, ring[1], ring[3]);
  const drive = face(mass, ring[1], ring[2]).length;
  const stone = (f, a, b) => brickFace(limestone, f.point(a), f.point(b), base - 0.34, lintel,
    0, { scale: 6, offset: a });
  const cuts = bankEntrance(mass, glass, front, drive, stone);
  const outline = [ring[0], ring[1], ...ring.slice(3)];
  const [gardenNorth, gardenSouth, street] = bankCourtDoors(ring);
  const entries = new Map([[2, gardenNorth], [4, gardenSouth], [5, street]]);
  const plinth = outline.flatMap((p, i) => [p, ...(i === 1 ? cuts : entries.get(i)?.cut ?? [])]);
  mass.block(plinth, { top: soffit, tone: precast });
  mass.block(outline, { base: soffit, top: base, tone: precast, soffit: true });
  // Set the top storey back a metre behind the brick piers.
  const north = face(mass, ring[3], ring[4]), south = face(mass, ring[5], ring[6]);
  const back = face(mass, ring[7], ring[8]);
  const upper = [ring[0], front.point(0, -0.64), north.point(0.64), ring[4],
    ring[5], south.point(south.length - 0.64), back.point(0.64), ring[8]];
  const party = face(mass, ring[0], ring[8]);
  const high = [ring[0], front.point(0, -1.64), north.point(1.64), party.point(25.8),
    party.point(37.68), south.point(south.length - 1.64), back.point(1.64), ring[8]];
  mass.block(upper, { base, top: shoulder, tone: FRONTAGE.stationBrick, roof: roofs[0] });
  // Drop the bridge one storey: the two wings frame a roof terrace
  // instead of reading as a single continuous horizontal band.
  for (const wing of [high.slice(0, 4), high.slice(4)]) {
    mass.block(wing, { base: shoulder, top: eaves, tone: precast, roof: roofs[1] });
    roofSheets(decks, wing, eaves + 0.025, 0);
  }
  roofSheets(decks, [high[3], ring[4], ring[5], high[4]], shoulder + 0.025, 0);

  // Stone storefronts on the green, high sills inside the court.
  around(mass, outline, (f, i) => {
    if (i === 7) return; // shared wall with the parking decks
    const { length: w, band } = f;
    if (i === 1) {
      panes(glass, f, 0.48, drive - 3.03, 0.75, 4.02, 2, i);
      for (const a of [14.65, 20.25]) panes(glass, f, a, a + 5.07, 0.72, 4.06, 4, i);
    } else {
      const entry = entries.get(i);
      if (entry) {
        stone(f, 0, entry.left);
        stone(f, entry.right, w);
        brickFace(limestone, f.point(entry.left), f.point(entry.right), base - 0.34, lintel,
          soffit, { scale: 6, offset: entry.left, rise: soffit });
        courtPortal(mass, glass, f, entry);
      } else stone(f, 0, w);
      const count = Math.round(w / 5.7);
      for (let j = 0; j < count; j++) {
        if (entry && j === 1) continue;
        const l = w * j / count + 0.57, r = w * (j + 1) / count - 0.57;
        panes(glass, f, l, r, 0.76, 4.04, 3, j);
        band(l - 0.08, r + 0.08, 0.59, 0.76, 0.17, cornice);
        if (entry || i === 3) courtWindow(mass, f, l, r);
      }
    }
    band(-0.31, w + 0.31, base - 0.34, base - 0.09, 0.32, cornice);
    band(-0.48, w + 0.48, base - 0.09, base, 0.48, lintel);
  });

  around(mass, upper, (f, i) => {
    if (i === 7) return;
    const { length: w, band, point } = f;
    brickFace(bricks, point(0), point(w), shoulder, FRONTAGE.stationBrick, base);
    if (i === 3) {
      for (let row = 0; row < 3; row++) {
        const y = base + row * (shoulder - base) / 3;
        panes(glass, f, 1.47, w - 1.47, y + 0.37, y + 3.43, 6, row);
        band(1.47, w - 1.47, y, y + 0.37, 0.12, FRONTAGE.lancet);
      }
      for (const a of [0, w - 1.47]) band(a, a + 1.47, base, shoulder, 0.34, precast);
      band(0, w, shoulder - 0.23, shoulder + 0.97, 0.26, precast, -0.26);
      band(0, w, shoulder + 0.97, shoulder + 1.12, 0.39, lintel, -0.34);
      return;
    }
    const attic = face(mass, high[i], high[i + 1]);
    const centres = i === 1 ? [1.62, drive, drive + 5.57, 17.21, 22.8] : null;
    const n = centres ? centres.length : Math.round(w / 5.1);
    for (let j = 0; j < n; j++) {
      if (i === 1 && j === 2) continue; // glazed stair
      const x = centres ? centres[j] : (j + 0.5) * w / n;
      const open = (i === 1 && (j === 1 || j === 3)) || (i === 5 && j === 1) ||
        ((i === 0 || i === 6) && (j === 1 || j === n - 2));
      if (open) {
        const setback = i === 1 || i === 5;
        const canopy = i === 5 || (i === 1 && j === 3);
        bankGallery(mass, glass, f, setback ? attic : f, x, w / n - 0.72, canopy);
        continue;
      }
      for (let k = 0; k < 3; k++) {
        const y = base + k * (shoulder - base) / 3 + 0.67;
        bankWindow(glass, f, x, y, k + j);
      }
    }
    // The two inner attic walls continue all the way to the parking deck.
    const count = centres ? centres.length : Math.round(attic.length / 5.1);
    for (let j = 0; j < count; j++) {
      if ((i === 0 || i === 6) && (j === 1 || j === count - 2)) continue;
      if ((i === 1 && j > 0 && j < 4) || (i === 5 && j === 1)) continue;
      const centre = centres ? centres[j] : (j + 0.5) * attic.length / count;
      bankWindow(glass, attic, centre, shoulder + 0.79, j, true);
    }
    band(0, w, shoulder - 0.28, shoulder, 0.26, lintel, -0.24);
    attic.band(-0.37, attic.length + 0.37, eaves - 0.49, eaves - 0.23, 0.37, cornice, -0.31);
    attic.band(-0.72, attic.length + 0.72, eaves - 0.23, eaves + 0.06, 0.72, lintel, -0.3);
  });
  bankStair(mass, glass, decks, front, drive + 5.57, 23.93);
  overruns(back.band, [back.length - 8.5]);
}
