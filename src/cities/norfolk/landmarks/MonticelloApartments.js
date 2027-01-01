import { Color } from 'three';
import { bankStair, stairProjection } from './BankStair.js';
import { bankCourtDoors, courtPortal, courtWindow } from './BankCourt.js';
import { bankExit, bankLobby, canopyTrim, exitPair, garagePortal } from './BankPortals.js';
import { edgeFrame } from './Frontage.js';
import { stationTerrace } from './MonticelloCourts.js';
import { tube } from './NauticusSteel.js';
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
  const tower = footprint(0.59);
  const collar = eaves + 0.52, neck = collar + 3.12, roof = neck + 3.04;
  mass.block(tower, { base: base - 0.58, top: neck, tone: lintel, soffit: true });
  around(mass, tower, (wall, i) => {
    const { band, panel, point, length: w } = wall;
    const street = i === 0 || i === 3;
    if (street) {
      // The broad corner pier runs past the floor bands. Recess the
      // two curtain walls between its arms and the narrower end jambs.
      const a = i === 0 ? 1.62 : 0.48, b = w - (i === 0 ? 0.48 : 1.62);
      for (const [l, r] of [[0, a], [b, w]]) {
        band(l, r, base - 0.58, collar, 0.39, precast);
        brickFace(limestone, point(l, 0.39), point(r, 0.39), collar, lintel, base - 0.58, { scale: 6 });
      }
      band(a, b, base - 0.58, collar, 0.04, slate);
      for (let k = 0; k < 4; k++) {
        const y = base + k * (shoulder - base) / 3;
        const high = k === 3 ? collar : y + (shoulder - base) / 3;
        const head = high - 1.07;
        // Four vertical lights with an opal spandrel at the slab.
        for (let j = 0; j < 4; j++) {
          const step = (b - a) / 4, l = a + j * step;
          glass.panel(point(l), point(l + step), y + 0.07, head, windows[2], 0.09,
            j === 0 || j === 3 ? officeGlass[1] : sky);
        }
        panel(a, b, head, high, windows[3], 0.1, silver);
        for (const h of [y, head - 0.78, head]) band(a, b, h, h + 0.084, 0.19, slate, 0.05);
      }
      for (let j = 0; j <= 4; j++) {
        const x = a + (b - a) * j / 4;
        band(x - 0.045, x + 0.045, base - 0.58, collar, 0.21, slate, 0.04);
      }
    }
    // A solid square storey separates the long strips from the
    // glazed crown. Carry its stone frame around all four faces.
    const sill = collar + 0.51, head = neck - 0.34;
    for (const [l, r, y, h] of [[0, w, collar, sill], [0, w, head, neck],
      [0, 0.86, sill, head], [w - 0.86, w, sill, head]]) {
      band(l, r, y, h, 0.39, precast);
      brickFace(limestone, point(l, 0.39), point(r, 0.39), h, lintel, y, { scale: 6, offset: l, rise: y });
    }
    panes(glass, wall, 0.86, w - 0.86, sill, head, 3, i);
    band(-0.39, w + 0.39, neck - 0.14, neck, 0.43, lintel, -0.18);
  });
  // Close the corner between the two projecting stone faces. The
  // other three returns begin above the apartment roof.
  for (const [l, r] of [[-0.98, -0.59], [corner + 0.59, corner + 0.98]]) {
    f.band(l, r, l < 0 ? base - 0.58 : collar, neck - 0.14, 0.98, lintel, 0.59);
    f.band(l, r, collar, neck - 0.14, -corner - 0.59, lintel, -corner - 0.98);
  }
  // Glass wraps the four faces above the solid window surrounds.
  const crown = footprint(0.66);
  mass.block(crown, { base: neck, top: roof, tone: slate });
  around(mass, crown, ({ point, length: w, band }) => {
    band(0, w, roof - 0.72, roof - 0.63, 0.15, bronze);
    for (let i = 0; i < 4; i++) {
      const x = i * w / 4;
      glass.panel(point(x), point(x + w / 4), neck + 0.07, roof, windows[2], 0.06, sky);
      band(x - 0.055, x + 0.055, neck, roof, 0.18, bronze, -0.08);
    }
  });
  mass.block(footprint(0.94), { base: roof, top: roof + 0.12, tone: bronze, soffit: true });
  mass.loft(footprint(0.94), footprint(1.35), roof + 0.12, roof + 0.36, precast, { soffit: true });
  mass.block(footprint(1.35), { base: roof + 0.36, top: roof + 0.61, tone: lintel });
  mass.block(footprint(1.51), { base: roof + 0.61, top: roof + 0.76, tone: lintel, roof: roofs[1], soffit: true });
}

// Low parapet, deep lintels and four tiers of open galleries. Paired
// balconies share a central pier and a continuous projecting cornice.
function gallery(mass, glass, limestone, f, attic, count, halfEnd, projection) {
  const { band, panel, point } = f;
  const l = halfEnd, r = f.length - halfEnd;
  const pitch = (r - l) / count, front = 1.88 + projection;
  // Solid stone returns at the ends, free-standing piers in between.
  // Leave a continuous recess behind the piers for the balcony doors.
  for (let j = 0; j <= count; j++) {
    const t = l + pitch * j, end = j === 0 || j === count;
    const half = end ? halfEnd : 0.32;
    band(t - half, t + half, base, shoulder - 0.56, front, precast, end ? 0 : front - 0.68);
    brickFace(limestone, point(t - half, front), point(t + half, front), shoulder - 0.56,
      lintel, base, { scale: 6, offset: t - half, rise: base });
    band(t - half, t + half, shoulder - 0.62, shoulder - 0.21, front + 0.09, lintel, front - 0.76);
    if (!end) continue;
    const x = j === 0 ? 0 : f.length;
    const a = point(x, j === 0 ? setback : front), b = point(x, j === 0 ? front : setback);
    const side = face(mass, a, b);
    brickFace(limestone, a, b, shoulder - 0.56, lintel, base,
      { scale: 6, rise: base });
    for (let k = 0; k < 3; k++) {
      const y = base + k * (shoulder - base) / 3 + 0.43;
      side.panel(0.32, side.length - 0.32, y, y + 1.14, bronze, 0.032);
      for (let i = 1; i < 5; i++) {
        const h = y + i * 0.228;
        side.panel(0.34, side.length - 0.34, h, h + 0.045, slate, 0.05);
      }
    }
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
  [9, 10, lobbyBay, FRONTAGE.tires, 4.22, 'entry'], [10, 13, 11, slate, 3.94, 'stone'],
  [13, stores, 14, slate, 3.94, 'stone'],
];

// Share the recesses between the glass and the shade on the paving.
const displayInset = feature => feature === 'stone' ? 0.68 : feature === 'screen' ? 0.77 : 0.36;
function doorInset(feature) {
  if (feature === 'entry' || feature === 'stone') return reveal;
  return feature === 'screen' ? displayInset(feature) + 0.72 : shopDoor;
}

// One pitch per display bay. Draw the doorway a little farther out
// than its neighbours. The louvred bay and main entry keep their
// suspended metal roofs, clear of the adjacent stone piers.
function stationShades([first, end, door, trim, head, feature], pitch) {
  if (feature) {
    const [half, reach, low] = feature === 'entry' ? [3.21, 2.63, 3.69]
      : feature === 'stone' ? [2.27, 1.87, 3.04] : [1.96, 1.72, 2.95];
    const x = (door + 0.5) * pitch;
    return [{ l: x - half, r: x + half, reach, low }];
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
    const door = group[2], feature = group[5];
    const shades = stationShades(group, pitch).map(({ l, r, reach, entrance }) => {
      // Let the shade spread from the recessed glass to the front rail.
      // Round off the free corners and lose the last trace on the brick
      // before the through walk. The metal hoods have a deeper soffit.
      const back = feature || entrance ? doorInset(feature) : displayInset(feature);
      // The taller lobby roof diffuses earlier. Keep its outer fade
      // on the narrowest brick apron, just short of the paving seam.
      const spread = Math.min(reach, 2.2);
      const outline = (inset, front, rear, cut) => {
        const x = (r - l) / 2 - inset, k = cut * 0.3;
        return [[-x, cut - front], [k - x, k - front], [cut - x, -front],
          [x - cut, -front], [x - k, k - front], [x, cut - front], [x, rear], [-x, rear]];
      };
      return { at: point(corner + (l + r) / 2), turn, contours: [
        [outline(0.46, 0.08, back * 0.73, 0.11), 0.52],
        [outline(0.28, spread * 0.42, back, 0.28), 0.34],
        [outline(0.14, spread * 0.85, back + 0.09, 0.4), feature ? 0.24 : 0.19],
        [outline(-0.08, spread + 0.12, back + 0.24, 0.54), 0.09],
        [outline(-0.42, spread + 0.56, back + 0.48, 0.73), 0],
      ] };
    });
    return { at: point(corner + (door + 0.5) * pitch, -reveal), width: door === lobbyBay ? 3.62 : 2.44,
      curbAccess: door === 8 || door === 11, shades };
  });
}

// Cut each scallop between adjacent seams. The pale binding follows
// the same profile just inside the fabric, visible below the fold.
function valance(mass, rect, a, b, reach, low, tone) {
  const x = (a + b) / 2, half = (b - a) / 2;
  for (const binding of [false, true]) {
    const inset = binding ? 0.012 : 0;
    const section = k => rect(x - half * k, x + half * k, reach - inset, reach - 0.066 + inset);
    const y = low - (binding ? 0.182 : 0.15);
    const color = binding ? precast : tone;
    mass.loft(section(0.28), section(0.67), y - 0.12, y - 0.096, color, { soffit: true });
    mass.loft(section(0.67), section(0.89), y - 0.096, y - 0.056, color);
    mass.loft(section(0.89), section(1), y - 0.056, y, color);
  }
}

function canvasAwning(mass, { band, rect, point }, { l, r, reach, low, high, tone, entrance }) {
  // Roll the leading edge over the rail. The sewn tapes, cheeks and
  // underside ribs follow the same changes of pitch as the canvas.
  const profile = [[low, reach], [low + 0.1, reach - 0.043],
    [low + 0.19, reach - 0.15], [high, 0.15]];
  const slope = (a, b, out, width, color) => {
    const strip = d => rect(a, b, d + out, d + out - width);
    for (let i = 1; i < profile.length; i++) {
      const [y, d] = profile[i - 1], [h, back] = profile[i];
      mass.loft(strip(d), strip(back), y, h, color, { soffit: i === 1, cap: i === profile.length - 1 });
    }
  };
  band(l - 0.04, r + 0.04, high - 0.07, high + 0.05, 0.19, slate);
  slope(l, r, 0, 0.067, tone);
  const thread = tone === FRONTAGE.awnings[1] ? patina : slate;
  for (const a of [l, r - 0.045]) {
    // Cut the lower edge back to the bracket. Bind the diagonal
    // return so the free ends read from beneath the row as well.
    const edge = [reach - 0.19, reach * 0.52, 0.08, 0.08];
    const cheek = i => rect(a, a + 0.045, profile[i][1] - 0.025, edge[i]);
    const piping = i => rect(a - 0.008, a + 0.053, edge[i] + 0.026, edge[i] - 0.022);
    for (let i = 1; i < profile.length; i++) {
      const y = profile[i - 1][0], h = profile[i][0];
      mass.loft(cheek(i - 1), cheek(i), y, h, tone, { soffit: i === 1 });
      if (i < 3) mass.loft(piping(i - 1), piping(i), y, h, entrance ? precast : thread);
    }
  }
  // Articulated struts land on the solid header above each transom.
  // Align the pins with the stitched seams and the front roller.
  const panels = Math.round((r - l) / 1.15);
  const seam = j => l + 0.07 + (r - l - 0.14) * j / panels;
  const rail = reach - 0.13;
  tube(mass, point(l, rail), low, point(r, rail), low, 0.061, slate);
  for (let j = 0; j <= panels; j++) {
    const x = seam(j);
    if (j) valance(mass, rect, j === 1 ? l : seam(j - 1), j === panels ? r : x, reach, low, tone);
    slope(x - 0.015, x + 0.015, 0.032, 0.042, thread);
    if (j % 2 === 0 || j === panels) {
      slope(x - 0.029, x + 0.029, -0.047, 0.105, slate);
      const pin = high - 0.22;
      band(x - 0.065, x + 0.065, pin - 0.09, high, 0.21, slate);
      tube(mass, point(x, 0.19), pin, point(x, rail), low, 0.033, silver);
      for (const [d, y] of [[0.19, pin], [rail, low]])
        tube(mass, point(x - 0.08, d), y, point(x + 0.08, d), y, 0.066, bronze);
    }
  }
  // Close the little notches between scallops with the same binding.
  const tape = rect(l, r, reach - 0.012, reach - 0.054);
  mass.loft(tape, tape, low - 0.182, low - 0.15, precast);
  band(l, r, low - 0.15, low, reach, tone, reach - 0.066);
  // Binding follows both outside edges of each deeper door hood.
  if (entrance) for (const x of [l + 0.21, r - 0.21]) {
    slope(x - 0.032, x + 0.032, 0.024, 0.036, precast);
    band(x - 0.032, x + 0.032, low - 0.25, low, reach + 0.024, precast, reach - 0.01);
  }
}

function metalAwning(mass, { band, point }, { l, r, reach, low }, trim, depth, feature) {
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
  // Wrap the folded drip rail round the exposed ends and break
  // the fascia at the soffit joints. Each rod bears on a fork at
  // both ends, with its threaded sleeve partway up the incline.
  for (let i = 1; i < n; i++) {
    const x = l + i * (r - l) / n;
    band(x - 0.015, x + 0.015, low + 0.09, low + 0.25, reach + 0.008, dark, reach);
  }
  for (const sign of [-1, 1]) {
    const edge = sign < 0 ? l : r;
    band(edge - 0.016, edge + 0.016, low + 0.052, low + 0.086, reach + 0.014, silver, 0.025);
    band(edge - 0.052, edge + 0.052, low - 0.057, low, reach, dark, 0.03);
    const x = edge - sign * 0.29, y = low + 1.44;
    // Only the screened bays need to clear the projecting fins.
    const foot = reach - 0.14, shoe = feature === 'stone' ? 0.12 : 0.58;
    const lower = low + 0.43, upper = shoe + 0.11;
    band(x - 0.135, x + 0.135, y - 0.21, y + 0.21, shoe, trim);
    band(x - 0.14, x + 0.14, low + 0.31, low + 0.36, foot + 0.13, dark, foot - 0.13);
    for (const [d, h] of [[foot, lower], [upper, y]]) {
      for (const u of [x - 0.07, x + 0.07])
        band(u - 0.023, u + 0.023, h - 0.1, h + 0.09, d + 0.083, slate, d - 0.13);
      tube(mass, point(x - 0.11, d), h, point(x + 0.11, d), h, 0.047, silver);
    }
    const along = t => [point(x, foot + (upper - foot) * t), lower + (y - lower) * t];
    tube(mass, ...along(0), ...along(1), 0.036, silver);
    tube(mass, ...along(0.21), ...along(0.44), 0.062, slate);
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
function avenueShops(mass, glass, f, groups, stone) {
  const { band, point, length: w } = f;
  const pitch = w / groups.at(-1)[1];
  const dark = FRONTAGE.tires;
  band(0, w, base - 0.34, base - 0.1, 0.62, cornice);
  band(0, w, base - 0.1, base, 0.76, lintel);
  for (const group of groups) {
    const [first, end, door, trim, head, feature] = group;
    const a = first * pitch, b = end * pitch;
    const limestone = groups !== shopGroups || feature === 'stone' ? stone : null;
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
    const inset = -displayInset(feature);
    const mid = (door + 0.5) * pitch;
    const half = entry ? 1.67 : 1.13;
    const left = mid - half, right = mid + half;
    const depth = -doorInset(feature);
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
      // The long display windows turn back into the limestone piers
      // on the awning grid. Keep the entrance sidelights full height.
      const display = (u, v) => {
        const columns = Math.max(1, Math.round((v - u) / (screen ? 1.71 : 1.32)));
        const window = face(mass, point(u, inset), point(v, inset));
        panes(glass, window, 0, v - u, sill, head, columns, first);
        window.band(0, v - u, 0, sill, 0.16, screen ? slate : cornice);
        window.band(0, v - u, sill - 0.09, sill + 0.02, 0.24, trim);
        for (let i = 0; i <= columns; i++) {
          const t = (v - u) * i / columns;
          window.band(t - 0.042, t + 0.042, sill, head, 0.19, trim);
        }
      };
      let start = l;
      for (let j = first + 1; j < end; j++) {
        const x = j * pitch;
        if (x < l || x > r) continue;
        const half = screen ? 0.32 : 0.19;
        display(start, x - half);
        band(x - half, x + half, 0, head, 0.02, precast, inset);
        band(x - half, x + half, 0, sill, 0.08, cornice, inset);
        start = x + half;
      }
      display(start, r);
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
        if (feature) metalAwning(mass, f, shade, trim, depth, feature);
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
      gallery(mass, glass, limestone, wall, attic, 2, 0.46, projection);
      for (const x of [l + 0.46, r - 0.46]) {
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

// Recess the shopfront on both streets under the lantern. The square
// piers frame a diagonal door with two short glazed returns behind them.
const cornerLine = point => [point(0.52, -corner), point(0.52, -2.28),
  point(1.03, -2.63), point(2.63, -1.03), point(2.28, -0.52), point(corner, -0.52)];

export function lanternEntry(ring) {
  const { point } = edgeFrame(ring[15], ring[16]);
  const line = cornerLine(point);
  return edgeFrame(line[2], line[3]);
}

function cornerShop(mass, glass, f, limestone) {
  const { point, band } = f;
  const line = cornerLine(point);
  for (let i = 0; i < line.length - 1; i++) {
    const wall = face(mass, line[i], line[i + 1]);
    const w = wall.length, door = i === 2;
    const lights = i % 2 ? 1 : 2;
    panes(glass, wall, 0, w, door ? 0.04 : 0.32, 3.95, lights, 4);
    wall.band(0, w, 2.55, 2.72, 0.15, bronze);
    for (let j = 0; j <= lights; j++) {
      const x = j * w / lights;
      wall.band(x - 0.042, x + 0.042, 0, 3.95, 0.18, slate);
    }
    if (door) exitPair(wall, w / 2, w / 2 - 0.08, 0.19, 2.55);
    else wall.band(0, w, 0, 0.32, 0.15, slate);
  }
  const fronts = [f, face(mass, point(0, -corner), point(0))];
  for (const [i, front] of fronts.entries()) {
    const skin = (l, r, y, h, out) => brickFace(limestone, front.point(l, out), front.point(r, out),
      h, lintel, y, { scale: 6, offset: l, rise: y });
    for (const [start, end] of [[1.98, 2.63], [corner - 0.55, corner]]) {
      const l = i ? corner - end : start, r = i ? corner - start : end;
      front.band(l, r, 0.38, 3.95, 0.13, precast, -0.61);
      skin(l, r, 0.38, 3.95, 0.13);
      front.band(l, r, 0, 0.38, 0.16, cornice, -0.61);
    }
    skin(i ? 0 : -0.48, i ? corner + 0.48 : corner, 3.95, base - 0.58, 0.48);
  }
  band(-0.48, corner, 3.95, base - 0.58, 0.48, precast, -corner);
  band(-0.56, corner, 3.89, 3.95, 0.56, bronze, -corner);
}

// From the lantern to the tower, an open court cuts into the upper
// storeys only. The paired and single galleries have deeper reveals
// below the terrace. Keep the stair over the existing entrance.
function avenueBays(w) {
  const axis = corner + (lobbyBay + 0.5) * (w - corner) / stores;
  const bays = [];
  let left = corner;
  const add = (right, depth, windows, galleries = 0, court = false) => {
    bays.push({ left, right, depth, windows, galleries, court });
    left = right;
  };
  add(10.1, 0, 1);
  add(20.3, -setback, 0, 2);
  add(25.4, 0, 1);
  add(30.8, -setback, 0, 1);
  add(35.5, 0, 1);
  add(46.8, -2.84, 3, 0, true);
  add(51.6, 0, 1);
  add(axis - 2.76, -setback, 0, 2);
  add(axis + 2.76, 0, 0);
  add(73.8, -setback, 0, 1);
  // A projecting pale bay and a pair of balconies between brick
  // shoulders finish the block against the taller glazed building.
  add(81.1, 0.68, 2);
  add(85.2, 0, 1);
  add(w - 4.1, -setback, 0, 2);
  add(w, 0, 1);
  return bays;
}

// Fold the central window wall out from the shop line. The two short
// glazed returns sit in the shade of the stone piers. Carry the centre
// lights through the cornice into the raised roof over the stair.
function stairWindow(mass, glass, f, stone) {
  const { length: w, band, point } = f;
  const head = eaves + 1.65, cheek = 0.76;
  const front = 1.08, back = 0.22;
  const line = [point(cheek, back), point(cheek + 0.52, front),
    point(w - cheek - 0.52, front), point(w - cheek, back)];
  band(0, w, eaves, head, 0, slate, -5.38);
  // Turn the fascia out over the entrance screen to carry both piers.
  band(-0.08, w + 0.08, base - 0.52, base - 0.31, 1.21, cornice, -0.09);
  band(-0.15, w + 0.15, base - 0.31, base, 1.57, lintel, -0.09);
  for (const x of [0, w - cheek]) {
    band(x, x + cheek, base, head, 1.46, precast, -0.18);
    stone(f, x, x + cheek, base, head, 1.46);
    const end = x ? x + cheek : x;
    const a = point(end, 0), b = point(end, 1.46);
    const side = x ? face(mass, b, a) : face(mass, a, b);
    stone(side, 0, side.length, base, head, 0);
  }
  const rise = (shoulder - base) / 3;
  for (let i = 0; i < 3; i++) {
    const wall = face(mass, line[i], line[i + 1]);
    const span = wall.length, count = i === 1 ? 2 : 1;
    wall.band(0, span, base, head, 0, slate, -0.23);
    for (let j = 0; j <= count; j++) {
      const x = j * span / count;
      wall.band(x - 0.046, x + 0.046, base, head, 0.13, bronze, -0.06);
      if (j === count) break;
      for (let level = 0; level < 5; level++) {
        const y = base + level * rise;
        const top = level === 4 ? head - 0.34 : y + rise;
        glass.panel(wall.point(x), wall.point(x + span / count), y + 0.08, top - 0.08,
          windows[2], 0.034, i === 1 ? sky : officeGlass[1]);
      }
    }
    for (let level = 1; level <= 4; level++) {
      const y = base + level * rise;
      wall.band(0, span, y - 0.64, y, 0.083, officeGlass[1]);
      wall.band(0, span, y - 0.12, y + 0.07, 0.18, silver);
    }
  }
  // The broad brow stops behind the front fascia. Leave the roof
  // membrane visible between the raised side copings.
  band(-0.19, w + 0.19, head - 0.34, head, 1.61, cornice, -5.52);
  band(-0.36, w + 0.36, head, head + 0.29, 1.96, lintel, -5.64);
  band(-0.18, w + 0.18, head + 0.29, head + 0.41, 1.79, roofs[1], -5.52);
  for (const x of [0, w - cheek]) band(x, x + cheek, head + 0.41, head + 0.68, 1.46, precast, -5.38);
}

// The brick wings stand forward of the glass. Build the wall between
// openings and return it to the backing plane at each jamb. Continue
// the same grid through the pale upper storey and around the courts.
function avenueWindows(bricks, limestone, glass, wall, count, half, { cladding, terrace = false, bank = false } = {}) {
  const { band, point, length } = wall;
  const pitch = length / count, storey = (shoulder - base) / 3;
  const faceDepth = bank ? 0.47 : 0.37;
  for (let k = 0; k < 4; k++) {
    const y = base + k * storey, top = k === 3 ? eaves : y + storey;
    const doors = terrace && k === 0;
    const sill = y + (doors ? 0.06 : 0.54), head = y + (k === 3 ? 3.36 : 2.88);
    const stone = !!cladding || k === 3;
    const tone = k === 3 ? lintel : cladding ?? FRONTAGE.stationBrick;
    const course = (l, r, low, high) => {
      band(l, r, low, high, faceDepth, tone);
      brickFace(stone ? limestone : bricks, point(l, faceDepth), point(r, faceDepth),
        high, tone, low, { scale: stone ? 6 : 1, offset: l, rise: low });
    };
    course(0, length, y, sill);
    course(0, length, head, top);
    let jamb = 0;
    for (let j = 0; j < count; j++) {
      const x = (j + 0.5) * pitch, l = x - half, r = x + half;
      course(jamb, l, sill, head);
      jamb = r;
      if (bank) {
        bankSash(glass, stone ? limestone : bricks, wall, l, r, sill, head, faceDepth, k, j);
        continue;
      }
      panes(glass, wall, l, r, sill, head, 2, k);
      for (const t of [l, x, r]) band(t - 0.047, t + 0.047, sill, head, 0.2, precast);
      band(l, r, head - 0.78, head - 0.69, 0.2, precast);
      if (doors) {
        for (const t of [x - 0.15, x + 0.15]) band(t - 0.02, t + 0.02, y + 0.86, y + 1.41, 0.25, bronze, 0.1);
      } else band(l - 0.065, r + 0.065, sill - 0.084, sill, 0.46, cornice);
    }
    course(jamb, length, sill, head);
  }
  band(0, length, shoulder - 0.08, shoulder + 0.1, faceDepth + 0.08, lintel);
}

// Paired hung lights on Bank. Continue the bond into each opening,
// stopping at the painted frame behind the projecting sill.
function bankSash(glass, skin, wall, l, r, sill, head, depth, floor, bay) {
  const { point, band, panel } = wall;
  const attic = floor === 3, x = (l + r) / 2, rail = (sill + head) / 2;
  const tone = attic ? lintel : FRONTAGE.stationBrick;
  for (const [a, b, offset] of [[point(l, depth), point(l, 0.12), l],
    [point(r, 0.12), point(r, depth), r - depth + 0.12]]) {
    brickFace(skin, a, b, head, tone, sill, { scale: attic ? 6 : 1, offset, rise: sill });
  }
  panel(l, r, sill, head, recess, 0.07);
  for (const t of [l + 0.045, x, r - 0.045]) band(t - 0.045, t + 0.045, sill, head, 0.19, lintel, 0.07);
  for (const [a, b] of [[l + 0.09, x - 0.045], [x + 0.045, r - 0.09]]) {
    const tint = windows[(floor + bay) % 3];
    glass.panel(point(a), point(b), sill + 0.08, rail, tint, 0.11, officeGlass[1]);
    glass.panel(point(a), point(b), rail, head - 0.08, officeGlass[1], 0.14, sky);
  }
  for (const y of [sill, rail - 0.04, head - 0.08]) band(l, r, y, y + 0.08, 0.18, precast, 0.07);
  band(l - 0.09, r + 0.09, sill - 0.12, sill, depth + 0.12, precast);
  band(l - 0.06, r + 0.06, head, head + 0.1, depth + 0.06, attic ? lintel : bronze);
  if (attic) {
    for (const t of [l, r]) {
      panel(t - 0.014, t + 0.014, shoulder + 0.1, sill - 0.12, cornice, depth + 0.024);
      panel(t - 0.014, t + 0.014, head + 0.1, eaves, cornice, depth + 0.024);
    }
  }
}

// Continue the station's shop base around Bank as far as the glazed
// garage stair. Keep the joints on the pier axes and return the stone
// down both sides of each deep opening. The glass stays behind the sill.
function bankReturnBase(mass, glass, limestone, wall, count) {
  const { band, point, length: w } = wall;
  const pitch = w / count, depth = 0.44;
  const stone = (a, b, y, h) => {
    band(a, b, y, h, depth, precast);
    brickFace(limestone, point(a, depth), point(b, depth), h, lintel, y, { scale: 6, offset: a, rise: y });
  };
  const glazing = face(mass, point(0, 0.15), point(w, 0.15));
  band(0, w, 0, 0.27, depth + 0.035, cornice);
  band(0, w, 0, 0.075, depth + 0.045, slate);
  for (let j = 0; j < count; j++) {
    const a = pitch * j, b = a + pitch, l = a + 0.69, r = b - 0.69;
    stone(a, b, 0.27, 0.76);
    stone(a, l, 0.76, 4.04);
    stone(r, b, 0.76, 4.04);
    stone(a, b, 4.04, 4.46);
    panes(glass, glazing, l, r, 0.76, 4.04, 3, j);
    courtWindow(mass, glazing, l, r);
    band(l, r, 3.26, 3.35, 0.328, slate, 0.19);
    for (const x of [l, r]) band(x - 0.055, x + 0.055, 0.76, 4.04, depth + 0.04, cornice, 0.22);
    band(l - 0.09, r + 0.09, 0.61, 0.76, depth + 0.08, precast, 0.32);
    band(l - 0.09, r + 0.09, 4.04, 4.17, depth + 0.06, lintel, 0.32);
    stone(a, b, 4.83, base - 0.35);
    band(a - 0.012, a + 0.012, 4.83, base - 0.35, depth + 0.03, cornice, depth);
  }
  band(0, w, 4.46, 4.57, 0.52, cornice);
  band(0, w, 4.57, 4.83, 0.56, lintel);
  band(0, w, base - 0.35, base - 0.12, 0.53, precast);
  band(0, w, base - 0.12, base, 0.72, lintel);
}

// The dark hip sits over the two end bays only. Carry the flared
// cornice round all four sides above the lower flat roofs.
function bankHip(mass, street, span) {
  const { rect, length } = street;
  const outline = d => rect(-0.98 - d, length + 0.35 + d, 0.98 + d, -span - d);
  const rim = eaves + 1.17, top = rim + 2.74;
  const course = (d, low, high, tone) => mass.block(outline(d),
    { base: rim + low, top: rim + high, tone, roof: tone, edges: false, soffit: true });
  course(0.02, -1.17, -0.62, precast);
  course(0.13, -0.62, -0.49, lintel);
  course(0.08, -0.49, -0.4, cornice);
  mass.loft(outline(0.09), outline(0.39), rim - 0.4, rim - 0.19, precast, { soffit: true });
  course(0.43, -0.19, -0.05, lintel);
  course(0.36, -0.05, 0, slate);
  const run = (span + 0.98) / 2, centre = 0.98 - run;
  const l = run - 0.98, r = length + 0.35 - run;
  const skirt = outline(0.36), ridge = rect(l, r, centre + 0.08, centre - 0.08);
  mass.loft(skirt, ridge, rim, top, slate, { cap: true });
  // Stop each standing seam where its course meets the hip roll.
  for (let i = 0; i < 4; i++) {
    tube(mass, skirt[i], rim, ridge[i], top, 0.065, slate);
    const side = face(mass, skirt[i], skirt[(i + 1) % 4]);
    const across = run + 0.36, along = across - 0.08;
    const [inset, depth] = i % 2 ? [along, across] : [across, along];
    const n = Math.round(side.length / 0.64);
    for (let j = 1; j < n; j++) {
      const x = side.length * j / n, fraction = Math.min(1, Math.min(x, side.length - x) / inset);
      const fold = d => side.rect(x - 0.019, x + 0.019, -d, -d - 0.09);
      mass.loft(fold(0), fold(depth * fraction), rim + 0.04, rim + (top - rim) * fraction + 0.04, slate);
    }
  }
  mass.block(rect(l - 0.08, r + 0.08, centre + 0.13, centre - 0.13),
    { base: top - 0.04, top: top + 0.09, tone: slate, roof: slate, edges: false });
}

// Use the same projecting corner and pier spacing for the stone apron.
export function bankShopFront(ring) {
  const { point } = edgeFrame(ring[11], ring[12]);
  return { start: point(-0.45), end: ring[12], count: 2 };
}

// The short Bank end and the court share the Freemason floor lines.
function bankReturn(mass, bricks, glass, limestone, ring) {
  const court = face(mass, ring[10], ring[11]);
  const street = face(mass, ring[11], ring[12]);
  const shop = bankShopFront(ring);
  bankReturnBase(mass, glass, limestone, court, 5);
  bankReturnBase(mass, glass, limestone, face(mass, shop.start, shop.end), shop.count);

  const bay = (wall, l, r, count, corner) => {
    const { point, band, rect } = wall;
    const depth = corner ? 0.51 : 0.09;
    const plane = face(mass, point(l, depth), point(r, depth));
    // Solid backing and pitched stone sill courses sit clear of the
    // stock window bands. Only the new reveals face the courtyard.
    band(l, r, base, shoulder, depth, FRONTAGE.stationBrick);
    band(l, r, shoulder, eaves, depth, precast);
    avenueWindows(bricks, limestone, glass, plane, count, 1.08, { bank: true });
    if (corner) return;
    const cap = eaves + 0.51, front = depth + 0.47;
    band(l, r, eaves, cap, front, precast, -0.53);
    band(l, r, eaves + 0.04, cap, -0.53, roofs[1], -0.6);
    band(l, r, cap - 0.45, cap - 0.31, front + 0.12, cornice);
    const edge = d => rect(l - d, r + d, front + d, -0.47);
    mass.loft(edge(0.07), edge(0.29), cap - 0.31, cap - 0.12, precast, { soffit: true });
    band(l - 0.34, r + 0.34, cap - 0.12, cap + 0.09, front + 0.34, lintel, -0.54);
    band(l - 0.12, r + 0.12, cap + 0.09, cap + 0.16, front + 0.12, roofs[1], -0.63);
  };
  const span = 8.42, step = court.length - span;
  bankHip(mass, street, span);
  bay(court, 0, step, 5, false);
  bay(court, step, court.length, 2, true);
  bay(street, -0.98, street.length, 2, true);

  // Close the short perpendicular cheeks where the brick steps out.
  // The wide belt supports the overhang above the narrower shop base.
  for (const [wall, x, depth] of [[court, step, 0.56], [street, street.length, 0]]) {
    const a = wall.point(x, depth), b = wall.point(x, 0.98);
    const side = wall === court ? face(mass, a, b) : face(mass, b, a);
    brickFace(bricks, side.point(0), side.point(side.length), shoulder,
      FRONTAGE.stationBrick, base, { scale: 1, rise: base });
    brickFace(limestone, side.point(0), side.point(side.length), eaves,
      lintel, shoulder, { scale: 6, rise: shoulder });
  }
  for (const [wall, l, r] of [[court, step, court.length], [street, -0.98, street.length]]) {
    mass.loft(wall.rect(l, r, 0.72, 0), wall.rect(l, r, 1.04, 0), base - 0.28, base - 0.08,
      precast, { soffit: true });
    wall.band(l, r, base - 0.08, base + 0.04, 1.09, lintel, 0.63);
  }
}

// Project the middle stack into each court. Carry the pale cheek walls
// above the membrane and wrap the roof edge around the two returns.
export function stationCourts(mass, bricks, glass, limestone, ring) {
  bankReturn(mass, bricks, glass, limestone, ring);
  const render = { cladding: FRONTAGE.churchGold };
  for (const i of [1, 5]) {
    const corners = ring.slice(i, i + 4);
    stationTerrace(mass, corners, base, eaves, i === 1);
    for (let j = 0; j < 3; j++) {
      const f = face(mass, corners[j], corners[j + 1]);
      const { length: w, point, band } = f;
      if (j === 1) {
        const l = w / 2 - 3.58, r = w - l, front = 1.27;
        const count = i === 1 ? 3 : 2;
        for (const [a, b] of [[0, l], [r, w]]) {
          avenueWindows(bricks, limestone, glass, face(mass, point(a), point(b)), count, 0.92, render);
        }
        band(l, r, base, eaves + 0.95, front, precast);
        avenueWindows(bricks, limestone, glass, face(mass, point(l, front), point(r, front)), 2, 1.22,
          { cladding: lintel, terrace: true });
        band(l, r, eaves, eaves + 0.95, front + 0.37, lintel, front);
        band(l - 0.28, r + 0.28, eaves + 0.95, eaves + 1.16, front + 0.71, lintel, -0.42);
        band(l - 0.12, r + 0.12, eaves + 1.16, eaves + 1.24, front + 0.54, roofs[1], -0.32);
      } else {
        avenueWindows(bricks, limestone, glass, f, 4, 1.16, render);
      }
      band(0, w, eaves - 0.36, eaves - 0.16, 0.54, precast);
      band(0, w, eaves - 0.16, eaves + 0.12, 0.81, lintel);
    }
  }
}

// Splay both stone ledges out from the gallery piers. Return the
// moulding to the brick line, leaving the attic terrace open above.
function galleryLedges(mass, wall) {
  const { length: w, rect, band } = wall;
  const ledge = d => rect(-d, w + d, 2.44 + d, setback - 0.05);
  for (const y of [base, shoulder]) {
    band(0, w, y - 0.64, y - 0.41, 2.49, precast, setback - 0.05);
    mass.loft(ledge(0.05), ledge(0.43), y - 0.41, y - 0.16, cornice);
    band(-0.49, w + 0.49, y - 0.16, y + 0.09, 2.93, lintel, setback - 0.05);
    band(-0.23, w + 0.23, y + 0.09, y + 0.22, 2.75, precast, setback - 0.05);
  }
}

function avenueFront(mass, glass, f, limestone, bricks) {
  lantern(mass, glass, f, limestone);
  cornerShop(mass, glass, f, limestone);
  const { length: w, point, band } = f;
  avenueShops(mass, glass, face(mass, point(corner), point(w)), shopGroups, limestone);
  const stone = (wall, l, r, y, h, d) => brickFace(limestone, wall.point(l, d), wall.point(r, d),
    h, lintel, y, { scale: 6, offset: l, rise: y });
  stone(f, corner, w, soffit, base - 0.34, 0);
  for (const { left, right, depth, windows: count, galleries, court } of avenueBays(w)) {
    const wall = face(mass, point(left, depth), point(right, depth));
    const span = right - left;
    if (!galleries && !count) {
      stairWindow(mass, glass, wall, stone);
      continue;
    }
    // Both balcony stacks stop at the terrace. The penthouse runs
    // behind the open railings, continuous across the paired bays.
    const attic = galleries ? face(mass, point(left), point(right)) : wall;
    if (galleries) {
      stone(attic, 0, span, shoulder + 0.28, eaves, 0);
      attic.band(0, span, shoulder - 0.08, shoulder + 0.1, 0.16, lintel);
      wall.band(0, span, base, shoulder, 0.04, precast);
      gallery(mass, glass, limestone, wall, attic, galleries, 0.42, 0.56);
      galleryLedges(mass, wall);
      for (const x of [0.42, span - 0.42]) {
        const side = face(mass, wall.point(x, setback), wall.point(x, 2.58));
        for (let t = 0.12; t < side.length; t += 0.19) {
          side.band(t - 0.022, t + 0.022, shoulder + 0.28, shoulder + 1.29, 0.022, silver, -0.022);
        }
      }
    } else {
      const projecting = depth > 0;
      avenueWindows(bricks, limestone, glass, wall, count, projecting ? 1.29 : 1.06,
        { cladding: projecting ? lintel : null });
      if (projecting) {
        // Wrap the light cladding around both cheeks. The sill at
        // the first floor spans the shop heads below the projection.
        for (const [x, a, b] of [[left - 0.025, 0, depth + 0.37], [right + 0.025, depth + 0.37, 0]]) {
          brickFace(limestone, point(x, a), point(x, b), eaves, lintel, base, { scale: 6, rise: base });
        }
        band(left, right, base - 0.23, base, depth + 0.46, cornice, -0.11);
      }
      if (court) {
        for (const [x, start, end] of [[left, 0, depth], [right, depth, 0]]) {
          const side = face(mass, point(x, start), point(x, end));
          avenueWindows(bricks, limestone, glass, side, 1, 0.67);
        }
        band(left, right, base, base + 0.62, 0.08, precast, -0.32);
        band(left, right, base + 0.62, base + 0.74, 0.15, lintel, -0.4);
      }
    }
    // Turn the cap at the court. Over the pale bay carry the deeper
    // roof edge around both corners and step it up above the wings.
    const lift = depth > 0 ? 0.54 : 0;
    const cap = eaves + 0.52 + lift;
    if (lift) {
      attic.band(0, span, eaves, eaves + lift, 0.37, lintel, -depth - 0.54);
      stone(attic, 0, span, eaves, eaves + lift, 0.37);
    }
    const back = -0.54 - Math.max(0, depth);
    mass.loft(attic.rect(0, span, 0.55, back), attic.rect(0, span, 1.04, back),
      cap - 0.38, cap - 0.1, precast);
    if (court) {
      for (const x of [left, right]) band(x - 0.54, x + 0.54, cap - 0.38, cap - 0.1, 0.55, precast, depth);
    }
    for (const [y, h, d, tone] of [
      [-0.52, -0.38, 0.55, precast], [-0.1, 0.16, 1.18, lintel], [0.16, 0.34, 0.76, cornice],
    ]) {
      attic.band(0, span, cap + y, cap + h, d, tone, back);
      if (court) {
        band(left - 0.54, left + d, cap + y, cap + h, d, tone, depth);
        band(right - d, right + 0.54, cap + y, cap + h, d, tone, depth);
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

function overruns(band, centres, roof = eaves) {
  for (const x of centres) {
    band(x - 3, x + 3, roof, roof + 1.37, -6, precast, -9.15);
    band(x - 3.16, x + 3.16, roof + 1.37, roof + 1.57, -5.86, roofs[0], -9.29);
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
  let lastOffset;
  for (const { left, right, depth, galleries } of avenueBays(length)) {
    upper.push(point(left, depth), point(right, depth));
    const offset = galleries ? 0 : depth;
    if (offset !== lastOffset) attic.push(point(left, offset));
    attic.push(point(right, offset));
    lastOffset = offset;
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
  const end = face(mass, ring[16], ring[0]);
  end.band(0, end.length, eaves, eaves + 0.68, 0, precast, -0.38);
  end.band(0, end.length, eaves + 0.68, eaves + 0.86, 0.08, cornice, -0.46);
  upper.forEach((a, i) => brickFace(bricks, a, upper[(i + 1) % upper.length], shoulder, tone, base, { scale: 1 }));
}

export function stationFront(mass, glass, f, edge, limestone, bricks) {
  if (edge === 15) return avenueFront(mass, glass, f, limestone, bricks);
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
  if (edge === 12) bankRoofVent(mass, f, w / 2, eaves);
  else overruns(band, edge === 14 ? [24] : [w / 2]);
}

// On Bank only two storeys of brick separate the stone plinth and
// the pale upper floor. The recessed court has balconies on all three.
const bankRise = 3.68, bankShoulder = base + 2 * bankRise;
const bankRoof = bankShoulder + bankRise + 0.67;
const bankBrick = new Color(FRONTAGE.stationBrick).lerp(new Color(FRONTAGE.masonry[2]), 0.5);
const bankRender = new Color(precast).lerp(new Color(FRONTAGE.churchGold), 0.26);

// Bank Street. The drive terminates at the joint in the surveyed
// facade. Cut the opening and the neighbouring vestibule into the
// plinth so their side walls and ceilings read from the sidewalk.
function bankEntrance(mass, glass, f, centre, stone) {
  const { point, band, panel, rect } = f;
  const left = centre - 2.48, right = centre + 2.48;
  const depth = 8.6, door = right + 1.12, end = door + 3.94, setback = 1.48;
  const mouth = (a, b, d) => [point(a), point(a, -d), point(b, -d), point(b)];
  const outline = [...mouth(left, right, depth), ...mouth(door, end, setback)];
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
  band(left, right, 3.45, soffit, -0.24, FRONTAGE.lancet, -1.41);
  bankExit(mass, glass, f, left, right, soffit);

  bankLobby(mass, glass, face(mass, point(door, -setback), point(end, -setback)));
  // Continue the soffit trays back to the louvres and return the
  // folded front edge along both ends of the suspended canopy.
  canopyTrim(f, (door + end) / 2, end - door + 1.4, 3.79, 2.26, -setback);
  band(door - 0.7, end + 0.7, 3.79, 4.08, 2.26, slate, -setback);
  band(door - 0.76, end + 0.76, 4.08, 4.17, 2.32, silver);
  for (const x of [door - 0.714, end + 0.634]) band(x, x + 0.08, 3.752, 3.837, 2.18, silver);
  for (const x of [door, end]) band(x - 0.12, x + 0.12, 0, 3.79, 0.13, lintel, -setback);
  // Tie rods run from the canopy corners to the stone above
  // the recess. Carry the folded edge back to the door frame.
  for (const x of [door - 0.41, end + 0.41]) {
    const anchor = d => rect(x - 0.026, x + 0.026, d + 0.04, d - 0.04);
    band(x - 0.084, x + 0.084, 5.27, 5.54, stairProjection + 0.09, slate, stairProjection);
    mass.loft(anchor(2.04), anchor(stairProjection + 0.06), 4.17, 5.41, slate);
    band(x - 0.069, x + 0.069, 4.17, 4.247, 2.13, bronze, 1.95);
  }
  for (const x of [door + 0.14, end - 0.14]) {
    // Return the stone courses into the recess above the low shoe.
    for (const [y, h] of [[.58, 1.12], [1.12, 2.07], [2.07, 3.45], [3.45, 3.79]]) {
      band(x - .03, x + .03, y + .009, h - .009, -.028, lintel, -setback);
    }
    band(x - 0.032, x + 0.032, 0, 0.52, -0.035, cornice, -setback);
    band(x - 0.038, x + 0.038, 0.52, 0.58, -0.035, lintel, -setback);
  }
  for (let i = 1; i < 5; i++) {
    const x = door - 0.7 + (end - door + 1.4) * i / 5;
    panel(x - 0.012, x + 0.012, 3.84, 4.078, recess, 2.274);
  }
  return outline;
}

// Paired double-hung windows on Bank. The upper sash sits just
// outside the lower one, with the meeting rail halfway up the light.
function bankWindow(glass, f, x, y, seed, attic = false) {
  const { band, panel, point } = f;
  const half = attic ? 1.12 : 1.22, a = x - half, b = x + half;
  const head = attic ? bankRoof - 0.88 : y + 2.4;
  const rail = attic ? head - 0.73 : head, mid = (y + rail) / 2;
  panel(a, b, y, head, recess, 0.04);
  for (const [j, l] of [a, x].entries()) {
    const left = point(l + 0.065), right = point(l + half - 0.065);
    const tint = (seed + j) % 6 ? officeGlass[1] : sky;
    glass.panel(left, right, y + 0.06, mid - 0.04, windows[2], 0.072, windows[1]);
    glass.panel(left, right, mid + 0.04, rail - 0.06, windows[1], 0.113, tint);
    if (attic) {
      glass.panel(left, right, rail + 0.04, head - 0.06, tint, 0.095, sky);
      band(l + 0.04, l + half - 0.04, rail - 0.06, rail + 0.04, 0.16, lintel, 0.055);
    }
    band(l + 0.04, l + half - 0.04, mid - 0.04, mid + 0.04, 0.16, lintel, 0.055);
  }
  for (const t of [a, x, b]) band(t - 0.046, t + 0.046, y, head, 0.174, lintel, 0.018);
  band(a, b, head - 0.056, head, 0.16, lintel);
  band(a - 0.08, b + 0.08, head, head + 0.087, attic ? 0.213 : 0.177, attic ? lintel : bronze);
  band(a - 0.12, b + 0.12, y - 0.13, y - 0.085, 0.183, cornice);
  band(a - 0.12, b + 0.12, y - 0.085, y, attic || y < base ? 0.232 : 0.31, lintel);
}

// The square louvres return down the sides of the pale balcony
// piers. Keep the pitched blades just behind the folded surround.
function cheekVent(mass, { band, rect }, y) {
  band(0.33, 1.51, y, y + 0.97, 0.03, recess);
  for (const x of [0.33, 1.45]) band(x, x + 0.06, y, y + 0.97, 0.111, cornice);
  for (const h of [y, y + 0.91]) band(0.39, 1.45, h, h + 0.06, 0.111, cornice);
  for (let i = 0; i < 8; i++) {
    const h = y + 0.075 + i * 0.105;
    mass.loft(rect(0.39, 1.45, 0.098, 0.079), rect(0.39, 1.45, 0.049, 0.03),
      h, h + 0.072, roofs[1], { soffit: true });
  }
}

// Divide each run at the posts. A continuous lower rail carries the
// pickets clear of the deck, including on the open terrace returns.
function bankRail({ band, length }, y, run) {
  const bays = Math.ceil(length / 1.6), span = length / bays;
  const bars = Math.ceil(span / 0.16);
  // The terrace front carries both corner posts and caps the returns.
  const side = run === 'return', cap = run === 'front' ? 0.052 : 0;
  band(-cap, length + cap - (side ? 0.052 : 0), y + 1.29, y + 1.36, 0.052, lintel, -0.052);
  band(0, length - (side ? 0.036 : 0), y + 0.38, y + 0.435, 0.032, silver, -0.032);
  for (let i = 0; i <= bays; i++) {
    if (side && i === bays) break;
    const t = i * span;
    band(t - 0.061, t + 0.061, y + 0.28, y + 0.322, 0.061, silver, -0.061);
    band(t - 0.036, t + 0.036, y + 0.322, y + 1.29, 0.036, lintel, -0.036);
    if (i === bays) break;
    for (let j = 1; j < bars; j++) {
      const u = t + j * span / bars;
      band(u - 0.017, u + 0.017, y + 0.435, y + 1.29, 0.017, lintel, -0.017);
    }
  }
}

function bankGallery(mass, glass, f, x, width, canopy) {
  const { band, point } = f;
  const l = x - width / 2, r = x + width / 2, pier = 0.38;
  const rise = bankRise;
  for (let row = 0; row < 3; row++) {
    const y = base + row * rise, top = row === 2, open = top && !canopy;
    const edge = open ? 2.13 : 1.79;
    const inset = open ? 0 : pier - 0.015, rail = open ? 1.975 : 1.635;
    // Only the uncovered terraces project beyond the piers. At the
    // covered stacks the slabs sit between continuous stone cheeks.
    const margin = open ? pier : 0.29;
    band(l - margin, r + margin, y, y + 0.28, edge, lintel);
    if (open) band(l - 0.49, r + 0.49, y - 0.21, y, 2.23, cornice);
    else {
      band(l + pier, r - pier, y - 0.24, y, 1.774, precast, 0.03);
      band(l + pier, r - pier, y - 0.245, y - 0.18, 1.794, cornice, 1.68);
    }
    bankRail(face(mass, point(l + inset, rail), point(r - inset, rail)), y, open ? 'front' : 'inset');
    if (open) {
      for (const t of [l, r]) bankRail(face(mass, point(t), point(t, rail)), y, 'return');
    }
    f.panel(l + pier, r - pier, y + 0.28, y + 3.46, precast, 0.042);
    panes(glass, f, l + 0.69, r - 0.69, y + 0.29, y + 3.1, 3, row);
    for (const t of [l + 0.69, r - 0.69]) f.band(t - 0.055, t + 0.055, y + 0.28, y + 3.19, 0.16, lintel);
    f.band(l + 0.63, r - 0.63, y + 3.1, y + 3.19, 0.16, lintel);
    if (open) continue;
    const ceiling = top ? bankRoof - 0.69 : y + rise - (row === 1 && !canopy ? 0.21 : 0.245);
    band(x - 0.13, x + 0.13, ceiling - 0.045, ceiling, 1.04, bronze, 0.78);
    band(x - 0.09, x + 0.09, ceiling - 0.052, ceiling - 0.045, 1, lintel, 0.82);
  }
  // Recess the joints around three faces of each pier. Continue the
  // outer stacks up to the separate stepped roof over the top gallery.
  for (const t of [l, r]) {
    const side = t === l ? -1 : 1;
    const a = point(t + side * pier), b = point(t + side * pier, 1.85);
    const cheek = side < 0 ? face(mass, a, b) : face(mass, b, a);
    band(t - pier + 0.024, t + pier - 0.024, base, bankShoulder, 1.82, cornice);
    for (let row = 0; row < 2; row++) {
      const y = base + row * rise;
      cheekVent(mass, cheek, y + 0.86);
      for (const [low, high] of [[0, 0.28], [0.28, 2.96], [2.96, rise]]) {
        band(t - pier, t + pier, y + low + 0.012, y + high - 0.012, 1.85, precast);
      }
    }
    if (canopy) {
      band(t - pier, t + pier, bankShoulder, bankRoof - 0.69, 1.85, precast);
      cheekVent(mass, cheek, bankShoulder + 0.86);
    }
  }
  if (canopy) {
    band(l - pier, r + pier, bankRoof - 0.69, bankRoof + 0.37, 1.96, precast, -2.42);
    mass.loft(f.rect(l - pier, r + pier, 1.96, -2.42), f.rect(l - 0.57, r + 0.57, 2.19, -2.47),
      bankRoof + 0.37, bankRoof + 0.59, cornice, { cap: true });
    band(l - 0.72, r + 0.72, bankRoof + 0.59, bankRoof + 0.83, 2.43, lintel, -2.56);
    band(l - 0.45, r + 0.45, bankRoof + 0.83, bankRoof + 0.86, 2.16, roofs[0], -2.29);
  }
}

// Return the brick bond into the court and along the two end walls.
// Leave the sash on the backing wall. Each cut shares its courses
// with the next, including the narrow pier between the corner lights.
function bankVeneer(bricks, f, left, right, x, y, corner) {
  const strip = (l, r, low, high) => {
    f.band(l, r, low, high, 0.225, bankBrick);
    brickFace(bricks, f.point(l, 0.225), f.point(r, 0.225), high, bankBrick, low,
      { offset: -r, rise: low - base });
  };
  const sill = y + (corner ? 1.36 : 0.67), head = sill + (corner ? 1.02 : 2.4);
  const jamb = corner ? 1.52 : 1.27;
  strip(left, right, y, sill - 0.09);
  strip(left, x - jamb, sill - 0.09, head);
  if (corner) strip(x - 0.54, x + 0.54, sill - 0.09, head);
  strip(x + jamb, right, sill - 0.09, head);
  strip(left, right, head, y + bankRise);
}

// The pale storey has the same deep returns as the brick below.
// Split the render at the two shadow joints, including the narrow
// pier between the paired court openings.
function bankAttic({ band }, left, right, x, corner) {
  const sill = bankShoulder + (corner ? 1.18 : 0.79);
  const head = corner ? sill + 1.86 : bankRoof - 0.88;
  const jamb = corner ? 1.52 : 1.17;
  const strip = (l, r, a, b) => {
    for (const y of [bankRoof - 1.61, bankRoof - 0.88]) {
      if (a > y || b < y) continue;
      if (a < y) band(l, r, a, y - 0.014, 0.18, bankRender);
      a = y + 0.014;
    }
    if (b > a) band(l, r, a, b, 0.18, bankRender);
  };
  strip(left, right, bankShoulder, sill - 0.09);
  strip(left, x - jamb, sill - 0.09, head);
  if (corner) strip(x - 0.54, x + 0.54, sill - 0.09, head);
  strip(x + jamb, right, sill - 0.09, head);
  strip(left, right, head, bankRoof - 0.16);
}

// Small punched lights in the brick corners become tall casements
// in the pale top floor. Keep a full pier between the two openings.
function courtLights(glass, f, x, y, attic = false) {
  const head = y + (attic ? 1.86 : 1.02);
  for (const u of [x - 1.03, x + 1.03]) {
    f.panel(u - 0.49, u + 0.49, y, head, lintel, 0.095);
    glass.panel(f.point(u - 0.41), f.point(u + 0.41), y + 0.08, head - 0.08, windows[2], 0.12, windows[1]);
    if (attic) f.band(u - 0.44, u + 0.44, head - 0.73, head - 0.66, 0.14, lintel);
    f.band(u - 0.54, u + 0.54, y - 0.09, y, attic ? 0.246 : 0.31, lintel);
  }
}

// The Bank court photograph shows three open galleries between
// brick returns. Fold the rails and slab edges back to a narrow
// centre pier, leaving the walk to the two doors clear underneath.
function courtGalleries(mass, glass, f) {
  const { point, length: w, band } = f;
  const mid = w / 2, ceiling = base + 3 * bankRise;
  const fold = (d, side) => [point(side < 0 ? 0 : w, 1.99 + d),
    point(mid + side * 2.13, 1.99 + d), point(mid + side * 0.81, 1.28 + d)];
  const slab = d => [...fold(d, -1), ...fold(d, 1).reverse(), point(w), point(0)];
  for (const [l, r, depth] of [[0, 0.52, 2], [mid - 0.81, mid + 0.81, 1.29], [w - 0.52, w, 2]]) {
    band(l, r, base, ceiling, depth, precast);
  }
  // The photograph shows the doors turning with the balustrade.
  // Keep a full balcony between the two folds, even at the mitres.
  const wall = slab(-1.23);
  mass.block(wall, { base, top: ceiling, tone: bankRender, edges: false });
  const openings = [0, 1, 3, 4].map(i => {
    const pane = face(mass, wall[i], wall[i + 1]);
    const l = i === 0 ? 0.81 : 0.18, r = pane.length - (i === 4 ? 0.81 : 0.18);
    return { pane, l, r, count: i === 0 || i === 4 ? 3 : 1 };
  });
  const centre = face(mass, point(mid - 0.92, 1.29), point(mid + 0.92, 1.29));
  for (let k = 0; k < 3; k++) {
    const y = base + k * bankRise;
    mass.block(slab(0), { base: y - 0.16, top: y + 0.28, tone: lintel, edges: false });
    mass.block(slab(0.055), { base: y - 0.21, top: y - 0.16, tone: cornice, soffit: true, edges: false });
    cheekVent(mass, centre, y + 1.07);
    for (const { pane, l, r, count } of openings) {
      panes(glass, pane, l, r, y + 0.29, y + 3.07, count, k);
      for (let i = 0; i <= count; i++) {
        const u = l + (r - l) * i / count;
        pane.band(u - 0.042, u + 0.042, y + 0.28, y + 3.07, 0.17, lintel, 0.05);
      }
      pane.band(l, r, y + 2.29, y + 2.38, 0.155, lintel, 0.06);
      pane.band(l - 0.06, r + 0.06, y + 3.07, y + 3.18, 0.195, lintel);
    }
    for (const side of [-1, 1]) {
      const [, bend, end] = fold(-0.15, side);
      const start = point(side < 0 ? 0.54 : w - 0.54, 1.84);
      bankRail(face(mass, start, bend), y, 'inset');
      bankRail(face(mass, end, bend), y, 'return');
    }
  }
  mass.block(slab(0.09), { base: ceiling - 0.21, top: ceiling + 0.12, tone: lintel, soffit: true, edges: false });
  mass.block(slab(0), { base: ceiling + 0.12, top: ceiling + 0.81, tone: bankRender, edges: false });
  mass.block(slab(0.065), { base: ceiling + 0.62, top: ceiling + 0.74, tone: cornice, soffit: true, edges: false });
  mass.block(slab(0.18), { base: ceiling + 0.81, top: ceiling + 0.97, tone: lintel, soffit: true, edges: false });
}

// Both wings turn into the court at full height. Only the balcony
// stacks, the stair lantern and their cornices project past the wall.
export function bankWing(mass, bricks, { ring }, glass, decks, limestone) {
  const front = face(mass, ring[1], ring[3]);
  const drive = face(mass, ring[1], ring[2]).length;
  // Run the darker base course into each recessed entrance. Keep
  // the bevel just below the sloping sills on the glazed bays.
  const stone = (f, a, b) => {
    brickFace(limestone, f.point(a), f.point(b), base - 0.34, lintel, 0.56,
      { scale: 6, offset: a, rise: 0.56 });
    f.band(a, b, 0, 0.12, 0.091, slate);
    const count = Math.ceil((b - a) / 1.55), pitch = (b - a) / count;
    for (let j = 0; j < count; j++) {
      const l = a + j * pitch + 0.009, r = l + pitch - 0.018;
      f.band(l, r, 0.12, 0.49, 0.126, cornice);
      mass.loft(f.rect(l, r, 0.14, 0), f.rect(l, r, 0.063, 0),
        0.49, 0.56, lintel, { cap: true });
    }
  };
  const cuts = bankEntrance(mass, glass, front, drive, stone);
  const outline = [ring[0], ring[1], ...ring.slice(3)];
  const [gardenNorth, gardenSouth, street] = bankCourtDoors(ring);
  const entries = new Map([[2, gardenNorth], [4, gardenSouth], [5, street]]);
  const plinth = outline.flatMap((p, i) => [p, ...(i === 1 ? cuts : entries.get(i)?.cut ?? [])]);
  mass.block(plinth, { top: soffit, tone: precast });
  mass.block(outline, { base: soffit, top: base, tone: precast, soffit: true });
  const north = face(mass, ring[3], ring[4]), south = face(mass, ring[5], ring[6]);
  const back = face(mass, ring[7], ring[8]);
  const upper = [ring[0], front.point(0, -0.64), north.point(0.64), ring[4],
    ring[5], south.point(south.length - 0.64), back.point(0.64), ring[8]];
  mass.block(upper, { base, top: bankShoulder, tone: bankBrick });
  mass.block(upper, { base: bankShoulder, top: bankRoof, tone: bankRender, roof: roofs[1] });
  // The court folds into the same roof. Carry its membrane and the
  // dark inside flashing right up to the taller garage wall.
  roofSheets(decks, upper, bankRoof + 0.025, 0, 2.65);
  around(mass, upper, ({ length, band }, i) => {
    if (i === 7) return;
    band(0, length, bankRoof, bankRoof + 0.32, 0, bankRender, -0.26);
    band(0, length, bankRoof + 0.04, bankRoof + 0.31, -0.26, roofs[1], -0.31);
    band(-0.054, length + 0.054, bankRoof + 0.32, bankRoof + 0.41, 0.054, lintel, -0.35);
  });

  // The paired windows in the stone corners align with the brick
  // above. Keep the wider glazing beside the lobby and on the returns.
  around(mass, outline, (f, i) => {
    if (i === 7) return; // shared wall with the parking decks
    const { length: w, band } = f;
    if (i === 1) {
      // The narrow shop light stops at the inset pier. Continue the
      // court's folded frames and pitched sills along the Bank walk.
      for (const [l, r, count] of [[.48, drive - 3.57, 2], [14.65, 19.72, 4]]) {
        panes(glass, f, l, r, .76, 4.04, count, i);
        courtWindow(mass, f, l, r, count);
      }
      bankWindow(glass, f, 22.8, 1.32, 1);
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
        if (i === 5 && !j) {
          bankWindow(glass, f, w / 6, 1.32, 2);
          continue;
        }
        const l = w * j / count + 0.57, r = w * (j + 1) / count - 0.57;
        panes(glass, f, l, r, 0.76, 4.04, 3, j);
        band(l - 0.08, r + 0.08, 0.59, 0.76, 0.17, cornice);
        courtWindow(mass, f, l, r);
      }
    }
    band(-0.095, w + 0.095, base - 0.34, base - 0.09, 0.096, precast);
    const ledge = i === 0 || i === 2 || i === 4 || i === 6 ? 0.27 : 0.15;
    band(-0.15, w + 0.15, base - 0.09, base, ledge, lintel);
  });

  around(mass, upper, (f, i) => {
    if (i === 7) return;
    const { length: w, band } = f;
    if (i === 3) return courtGalleries(mass, glass, f);

    // Recessed horizontal reveals turn the pale top floor at the
    // window heads and transoms, behind the projecting sash.
    for (const y of [bankRoof - 1.61, bankRoof - 0.88]) {
      f.panel(0, w, y - 0.014, y + 0.014, cornice, 0.012);
    }
    const centres = i === 1 ? [1.62, drive, drive + 5.57, 17.21, 22.8] : null;
    const n = centres ? centres.length : Math.round(w / 5.1);
    for (let j = 0; j < n; j++) {
      if (i === 1 && j === 2) continue; // glazed stair
      const x = centres ? centres[j] : (j + 0.5) * w / n;
      const balcony = (i === 1 && (j === 1 || j === 3)) || (i === 5 && j === 1) ||
        ((i === 0 || i === 6) && (j === 1 || j === n - 2));
      if (balcony) {
        bankGallery(mass, glass, f, x, w / n - 0.72, i === 1 || i === 5);
        continue;
      }
      const corner = (i === 2 && j === 0) || (i === 4 && j === n - 1);
      // The stair offsets the two end bays on Bank. Terminate their
      // masonry inside the adjacent balcony pier, not across the doors.
      const left = centres ? (j ? centres[j - 1] + w / (2 * n) : 0) : w * j / n;
      const right = centres ? (j ? w : centres[1] - w / (2 * n)) : w * (j + 1) / n;
      for (let k = 0; k < 3; k++) {
        const attic = k === 2, y = base + k * bankRise;
        // Wrap the Bank veneer across the ends of both return walls.
        const wrap = i === 1 || i === 5 ? (attic ? 0.18 : 0.225) : 0;
        const l = j === 0 ? -wrap : left, r = j === n - 1 ? w + wrap : right;
        if (attic) bankAttic(f, l, r, x, corner);
        else bankVeneer(bricks, f, l, r, x, y, corner);
        if (corner) courtLights(glass, f, x, y + (attic ? 1.18 : 1.36), attic);
        else bankWindow(glass, f, x, y + (attic ? 0.79 : 0.67), k + j, attic);
      }
    }
    band(0, w, bankShoulder - 0.16, bankShoulder, 0.29, lintel, -0.24);
    // Thin coping over the two outer corners. The deeper projecting
    // cornices belong to the balcony stacks and stair, not the brick.
    band(-0.14, w + 0.14, bankRoof - 0.16, bankRoof, 0.146, cornice, -0.31);
    band(-0.25, w + 0.25, bankRoof, bankRoof + 0.08, 0.25, lintel, -0.3);
  });
  bankStair(mass, glass, decks, front, drive + 5.57, base, bankRise, soffit, bankRoof + 2.5);
  bankRoofVent(mass, back, back.length - 8.5, bankRoof);
  bankRoofPlant(mass, face(mass, ring[0], ring[1]));
}

// The aerial shows short, staggered rows on the broad north wing,
// with a clear margin around the stair head and the court parapet.
// Measure from the garage end of the mapped north wall.
function bankRoofPlant(mass, { point, band }) {
  const y = bankRoof;
  for (const [start, d, n] of [[3.3, 3.2, 2], [7, 4.2, 1], [8.4, 14.5, 2], [14.8, 17.6, 3]]) {
    const end = start + (n - 1) * 1.56;
    band(start - 0.81, end + 0.81, y + 0.025, y + 0.078, 0.78 - d, cornice, -d - 0.78);
    for (const offset of [-0.4, 0.4]) {
      band(start - 0.61, end + 0.61, y + 0.078, y + 0.24, offset - d + 0.065, slate, offset - d - 0.065);
    }
    for (let i = 0; i < n; i++) {
      const x = start + i * 1.56;
      band(x - 0.52, x + 0.52, y + 0.24, y + 1.08, 0.52 - d, roofs[1], -d - 0.52);
      for (const a of [x - 0.538, x + 0.46]) {
        band(a, a + 0.078, y + 0.24, y + 1.08, 0.535 - d, silver, -d - 0.535);
      }
      band(x - 0.56, x + 0.56, y + 1.08, y + 1.17, 0.56 - d, silver, -d - 0.56);
      const fan = Array.from({ length: 12 }, (_, j) =>
        point(x + 0.41 * Math.cos(j * Math.PI / 6), -d - 0.41 * Math.sin(j * Math.PI / 6)));
      mass.block(fan, { base: y + 1.17, top: y + 1.22, tone: slate, roof: recess, edges: false });
      band(x - 0.08, x + 0.08, y + 1.22, y + 1.26, 0.08 - d, cornice, -d - 0.08);
    }
  }
}

// Stepped flashing and louvred cheeks on the low roof upstand.
function bankRoofVent(mass, back, x, roof) {
  const cap = back.rect(x - 3, x + 3, -6, -9.15);
  mass.block(cap, { base: roof, top: roof + 1.35, tone: precast });
  around(mass, cap, ({ length, band }) => {
    band(0, length, roof, roof + 0.21, 0.1, roofs[1]);
    band(0.36, length - 0.36, roof + 0.42, roof + 1.14, 0.04, recess);
    for (let i = 0; i < 5; i++) {
      const y = roof + 0.46 + i * 0.14;
      band(0.36, length - 0.36, y, y + 0.06, 0.115, silver, 0.035);
    }
    band(-0.14, length + 0.14, roof + 1.35, roof + 1.52, 0.14, roofs[0], -0.32);
  });
  back.band(x - 2.72, x + 2.72, roof + 1.35, roof + 1.44, -6.28, roofs[1], -8.87);
}
