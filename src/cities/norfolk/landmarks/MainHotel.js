// Main and Atlantic. The hotel, meeting wing and deck share party walls,
// with the tower wings following Atlantic and Main above the podium.
import { ballroom, deckStairs, garageId } from './WatersideHall.js';
import { FRONTAGE } from '../materials.js';
import { banks, panels } from '../props/WalkRuns.js';
import { around, brickFace, face, lights } from './StreetFront.js';
import { roofSheets } from './parts.js';

const { lintel, precast, cornice, slate, bronze, recess, windows, officeGlass, sky, roofs } = FRONTAGE;
const terrace = 13.6;

function volume(mass, ring, base, top, tone, decks) {
  mass.block(ring, { base, top, tone, roof: roofs[1], edges: false, soffit: base > 0 });
  if (decks) roofSheets(decks, ring, top + 0.02, 0);
}

// The long elevations turn into a sheltered court on the river side.
// The two short ends have a broad, almost blind central stone panel.
function shaft(glass, formwork, f, shoulder, bays, end) {
  const { length: w, point, band, panel } = f;
  const floors = 17, rise = (shoulder - terrace) / floors;
  const step = (w - 1.12) / bays;
  const stone = (l, r, depth) => {
    band(l, r, terrace, shoulder, depth, lintel);
    brickFace(formwork, point(l, depth), point(r, depth), shoulder, FRONTAGE.exchangeStone,
      terrace, { scale: 1.68, offset: l });
  };
  let pier = 0;
  for (let j = 0; j < bays; j++) {
    if (end && j > 0 && j < bays - 1) continue;
    // The tall blue-green bays read in pairs between paler punched
    // windows. Recess the panes behind the coursed outer piers.
    const paired = !end && (j === 2 || j === 3 || j === bays - 3 || j === bays - 4);
    const half = step * (paired ? 0.382 : 0.293);
    const x = 0.56 + (j + 0.5) * step, a = x - half, b = x + half;
    stone(pier, a, end && j ? 0.56 : 0.36);
    pier = b;
    panel(a, b, terrace, shoulder, paired ? slate : cornice, 0.03);
    for (let i = 0; i < floors; i++) {
      const y = terrace + i * rise, head = y + rise - 0.32;
      const sill = y + (paired ? 0.53 : 1.02);
      const tint = officeGlass[(j + Math.floor(i / 3)) % 4];
      glass.panel(point(a + 0.06), point(b - 0.06), sill, head, windows[(i + j) % 3], 0.072, paired ? tint : sky);
      panel(a, b, y, sill - 0.07, paired ? windows[2] : precast, 0.13, paired ? sky : lintel);
      panel(a, b, sill - 0.08, sill, lintel, 0.25);
      panel(a, b, head - 0.59, head - 0.53, slate, 0.12);
    }
    panel(x - 0.044, x + 0.044, terrace, shoulder, recess, 0.16);
  }
  stone(pier, w, 0.36);
  for (let i = 1; i <= floors; i++) {
    const y = terrace + i * rise;
    if (i === floors || i === floors - 1 || i === 1) {
      band(-0.37, w + 0.37, y - 0.36, y, 0.71, lintel);
      band(-0.39, w + 0.39, y - 0.42, y - 0.36, 0.64, cornice);
    } else if (end) {
      panel(0, w, y - 0.1, y, cornice, 0.39);
      panel(step, w - step, y - 0.09, y, cornice, 0.59);
    } else panel(0, w, y - 0.1, y, cornice, 0.39);
  }
}

function tower(mass, glass, decks, formwork, { point, rect }, top) {
  const shoulder = top - 9.4;
  // Set out both wings from the mapped Atlantic corner. Carry the
  // notch through the roof slab and the coping around both end walls.
  const wings = d => [[1 - d, 1 - d], [45 + d, 1 - d], [45 + d, 18.7 + d],
    [18.6 + d, 18.7 + d], [18.6 + d, 36 + d], [1 - d, 36 + d]].map(([s, v]) => point(s, -v));
  const slab = wings(0);
  volume(mass, slab, terrace, shoulder, precast);
  around(mass, slab, (f, i) => shaft(glass, formwork, f, shoulder, [11, 5, 7, 5, 5, 9][i], i === 1 || i === 4));
  volume(mass, wings(0.65), shoulder, shoulder + 0.4, cornice);
  volume(mass, wings(0.74), shoulder + 0.4, shoulder + 0.62, lintel, decks);

  // The high cross-shaped lantern sits over the elbow, with lower
  // shoulders towards each end. Deep paired vents face all four streets.
  const base = shoulder + 0.62;
  for (const p of [rect(21, 40, -3.5, -16), rect(3, 16.5, -21, -32)]) {
    volume(mass, p, base, base + 1.35, precast, decks);
    around(mass, p, ({ length, panel }) => panel(0.36, length - 0.36, base + 0.22, base + 1.13, slate, 0.04));
  }
  const crown = d => [[2 - d, 5 - d], [5 - d, 5 - d], [5 - d, 2 - d], [16 + d, 2 - d], [16 + d, 5 - d],
    [20 + d, 5 - d], [20 + d, 16 + d], [16 + d, 16 + d], [16 + d, 20 + d], [5 - d, 20 + d],
    [5 - d, 16 + d], [2 - d, 16 + d]].map(([s, v]) => point(s, -v));
  const house = crown(0);
  volume(mass, house, base, top - 0.85, lintel);
  around(mass, house, (f, i) => {
    const { length: w, panel, band } = f;
    brickFace(formwork, house[i], house[(i + 1) % house.length], top - 0.85,
      FRONTAGE.exchangeStone, base, { scale: 1.6 });
    if (w < 5) return;
    for (const x of [w / 2 - 2.22, w / 2 + 2.22]) {
      panel(x - 1.72, x + 1.72, base, top - 3.45, recess, 0.05);
      for (let j = 0; j < 9; j++) {
        const y = base + 0.28 + j * 0.49;
        panel(x - 1.72, x + 1.72, y, y + 0.11, windows[1], 0.08);
      }
      for (const d of [-1.76, 0, 1.76]) band(x + d - 0.09, x + d + 0.09, base, top - 3.4, 0.22, bronze);
    }
  });
  volume(mass, crown(0.22), top - 0.85, top - 0.45, cornice);
  volume(mass, crown(0.58), top - 0.45, top, lintel, decks);
}

// A pitched glass enclosure rises above the sheltered terrace in
// the notch. The exposed frames wrap both slopes and the ridge.
function roofGallery(mass, glass, { rect }) {
  const plinth = rect(20.9, 32.3, -22, -48);
  const sill = terrace + 5.58, eave = sill + 2.68;
  volume(mass, plinth, terrace, sill, precast);
  around(mass, plinth, f => {
    const w = f.length;
    lights(glass, f, 0.32, w - 0.32, terrace + 3.24, sill - 0.46, Math.round(w / 2), bronze);
    f.band(-0.15, w + 0.15, sill - 0.38, sill, 0.24, lintel);
    lights(glass, f, 0, w, sill, eave, Math.round(w / 1.45), slate);
    f.band(-0.24, w + 0.24, eave - 0.14, eave, 0.27, FRONTAGE.silver);
  });
  volume(mass, plinth, sill, eave, slate);
  const pitch = (a, b, extra, tone) => mass.loft(
    rect(20.65 - extra, 32.55 + extra, -a, -b), rect(26.5, 26.7, -a, -b),
    eave, eave + 3.42 + extra, tone, { cap: true });
  pitch(21.78, 48.22, 0, sky);
  for (let i = 0; i <= 16; i++) {
    const v = 21.78 + i * 26.44 / 16;
    pitch(v - 0.061, v + 0.061, 0.08, FRONTAGE.silver);
  }
}

// Deep spandrel above a double-height stone arcade. Only the upper
// entablature and suspended entrance canopy project over the sidewalk.
function arcade(glass, f, entrance = false) {
  const { length: w, panel, band } = f;
  const n = Math.round(w / 5.5), pitch = w / n;
  panel(0, w, 0, 0.66, slate, 0.04);
  band(0, w, 5.12, 5.68, 0.26, cornice);
  band(0, w, 9.7, 10.13, 0.34, lintel);
  band(0, w, terrace - 1.12, terrace - 0.58, 0.39, cornice);
  band(0, w, terrace - 0.58, terrace, 0.71, lintel);
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5) * pitch, l = i * pitch + 0.58, r = (i + 1) * pitch - 0.58;
    const door = entrance && Math.abs(x - w / 2) < 6;
    lights(glass, f, l, r, door ? 0.03 : 0.66, 4.99, 4, bronze, i);
    lights(glass, f, l, r, 5.84, 9.54, 3, slate, i + 1);
    panel(l, r, 3.32, 3.48, bronze, 0.1);
    panel(x - 0.27, x + 0.27, 11.03, 11.57, recess, 0.05);
    band(Math.max(0, l - 1.16), l, 0, 9.7, 0.15, lintel);
  }
  band(w - 0.58, w, 0, 9.7, 0.15, lintel);
  if (entrance) {
    const x = w / 2;
    band(x - 8.3, x + 8.3, 4.64, 5.22, 4.1, bronze);
    band(x - 8.5, x + 8.5, 5.22, 5.42, 4.28, cornice);
  }
}

function podium(mass, glass, decks, formwork, ring, wing) {
  volume(mass, ring, 0, terrace, precast, decks);
  if (wing) {
    const main = face(mass, ring[5], ring[7]);
    const lane = face(mass, ring[2], ring[3]);
    for (const f of [main, lane]) {
      brickFace(formwork, f.point(0), f.point(f.length), terrace, FRONTAGE.exchangeStone, 0, { scale: 2 });
      arcade(glass, f);
    }
    // Turn the entrance arcade around the stepped ends of the wing.
    for (const i of [1, 4]) arcade(glass, face(mass, ring[i], ring[i + 1]));
    ballroom(mass, glass, formwork, decks, main, terrace);
  } else {
    arcade(glass, face(mass, ring[5], ring[6]), true);
    arcade(glass, face(mass, ring[6], ring[7]));
    arcade(glass, face(mass, ring[7], ring[8]));
    arcade(glass, face(mass, ring[8], ring[9]));
  }
}

// Recess the backing walls behind the concrete decks. The two garage
// drives meet the short return on Atlantic, under a shared deep beam.
function garage(mass, glass, decks, formwork, { ring, top }) {
  const front = face(mass, ring[5], ring[7]);
  const east = face(mass, ring[0], ring[3]);
  const west = face(mass, ring[9], ring[13]);
  const first = 4.65, rise = (top - first) / 3;
  const ramp = front.rect(32, 63, -12, -22.5);
  volume(mass, front.rect(6, 108, -5.6, -29), 0, top - rise - 0.33, recess);
  // Extend the backing up to the open ramp well without filling it.
  volume(mass, front.rect(6, 108, -5.6, -10.7), top - rise, top - 0.32, recess);
  volume(mass, front.rect(6, 108, -24, -29), top - rise, top - 0.32, recess);
  // Leave a real opening in the last slab. The previous floor is
  // visible down the slope from the high end of the ramp.
  for (let i = 0; i < 4; i++) {
    const y = first + i * rise;
    mass.block(ring, { base: y - 0.32, top: y, holes: i === 3 ? [ramp.slice().reverse()] : [],
      edges: false, soffit: true, tone: slate, roof: i === 3 ? roofs[0] : recess });
    for (const f of [front, east, west]) {
      const w = f.length, h = y + (i === 3 ? 1.06 : 0.84);
      const bottom = y - (i ? 0.33 : 0.69);
      f.band(0, w, bottom, h, 0.06, precast, -0.4);
      brickFace(formwork, f.point(0, 0.06), f.point(w, 0.06), h,
        FRONTAGE.exchangeStone, bottom, { rise: bottom, scale: 1.54 });
      f.band(0, w, h, h + 0.11, 0.12, lintel, -0.42);
      f.band(0, w, y - 0.65, y - 0.32, -1.22, recess, -1.54);
    }
  }
  for (const f of [front, east, west]) {
    const bays = Math.round(f.length / 8.1);
    for (let j = 0; j <= bays; j++) {
      const x = j * f.length / bays;
      // Leave the three west drives and both east drives open below
      // the first beam. The stair cores replace the two middle piers.
      if (f === front && Math.abs(x - f.length / 2) < 9) continue;
      const base = (f === east && j === 1) || (f === west && j > 1 && j < bays) ? first : 0;
      f.band(Math.max(0, x - 0.37), Math.min(f.length, x + 0.37), base, top + 1.17, 0.17, lintel, -0.88);
      if (j && j < bays) f.band(x - 0.3, x + 0.3, base, top, -3.5, cornice, -4.2);
    }
  }
  for (const x of [17, 23.35, 29.25]) {
    west.band(x - 0.34, x + 0.34, 0.53, first - 0.68, 0.12, lintel, -4.37);
    west.band(x - 0.34, x + 0.34, 0, 0.53, 0.16, slate, -4.38);
  }
  // Continuous recessed lintel and three distinct openings. Carry
  // the lane separators under the beam to the rear of the reveals.
  west.band(16.66, west.length, 3.55, first - 0.68, -0.24, slate, -4.41);
  for (const x of [17, 23.35, 29.25]) {
    west.band(x - 0.46, x + 0.46, 0, 0.075, -4.38, cornice, -5.94);
  }
  east.band(7.97, 8.96, 0, first, 0.16, lintel, -4.35);
  // The short return is offset from the long street wall at both
  // ends. Wrap the piers over the clipped corners of the slabs.
  for (const s of [0, east.length]) east.band(s - 0.6, s + 0.58, 0, top + 1.18, 0.21, lintel, -1.13);
  for (const s of [1.73, 6.6, 10.63, 15.44]) {
    east.band(s, s + 0.32, 0, first - 0.68, -0.12, cornice, -3.68);
  }
  front.band(0, front.length, top, top + 1, -35.5, precast, -35.9);
  // A pair of bays rising to the central aisle, behind low guards.
  mass.loft(ramp, front.rect(62.96, 63, -12, -22.5), top - rise, top, roofs[2], { cap: true });
  for (const d of [12, 17.1, 22.2]) {
    front.band(32, 63, top - rise, top + 0.85, -d, precast, -d - 0.3);
    front.band(32, 63, top + 0.85, top + 0.94, -d, lintel, -d - 0.3);
  }
  for (const offset of [1, 12.6, 18, 29.6]) {
    for (let x = 8; x <= front.length - 8; x += 2.65) {
      if (offset === 1 && Math.abs(x - front.length / 2) < 12) continue;
      if (offset > 1 && offset < 29 && x > 29 && x < 66) continue;
      const stripe = front.rect(x, x + 0.11, -offset, -offset - 5);
      mass.loft(stripe, stripe, top, top + 0.025, lintel, { cap: true });
    }
  }
  deckStairs(mass, glass, formwork, front, first, rise, top);
}

export function mainHotel(mass, b, glass, decks, formwork) {
  const { id, ring, top } = b;
  if (id === 408470347 && ring.length === 11) {
    podium(mass, glass, decks, formwork, ring, false);
    const atlantic = face(mass, ring[6], ring[7]);
    tower(mass, glass, decks, formwork, atlantic, top);
    roofGallery(mass, glass, atlantic);
  } else if (id === 408470348 && ring.length === 13) {
    podium(mass, glass, decks, formwork, ring, true);
  } else if (id === garageId && ring.length === 16) {
    garage(mass, glass, decks, formwork, b);
  } else return false;
  return true;
}

// Keep both legs of the corner crossing flush and stop before the
// driveway on Atlantic. The widened walk follows the bend on Main.
export function hotelWalk(mass, { walks, downtown, borders, brick }, kerbs, roadway) {
  // The footpath from the meeting wing crosses Main between these runs.
  const west = [[-79, 866.7], [-61, 866.7], [-43.6, 864.6], [-30, 861.8], [-18, 858.55]];
  const main = [[-14.4, 857.57], [-6.4, 855.4], [18.6, 847.1]];
  const turn = [[22.4, 845.7], [26.3, 844.3], [28.1, 844], [29.6, 844.4], [30.9, 845.6], [31.6, 847.4]];
  const atlantic = [[33.1, 851.1], [52.6, 900.8]];
  const edge = [...west, ...main, ...turn, ...atlantic];
  // The two narrow lanes fan out where they meet Atlantic. Use
  // rounded returns on the outside and a low, blunt splitter between
  // them. The walk runs straight through both drives at road level.
  const entry = [atlantic[1], [52.76, 901.25], [52.58, 901.78], [52.04, 902.13],
    [51.28, 902.24], [49.55, 902.39]];
  const exit = [[53.58, 913.78], [55.72, 913.58], [56.75, 913.61], [57.46, 913.95], [57.98, 914.74]];
  const nose = [[50.36, 905.27], [53.24, 905.03], [54.03, 905.19], [54.56, 905.78],
    [55.3, 907.78], [55.31, 908.54], [54.96, 909.14], [54.13, 909.43], [51.77, 909.64]];
  brick.shape([[36.8, 899], atlantic[1], ...nose, exit.at(-1), [62.85, 927.14],
    [65.15, 934.7], [63.82, 947.5], [40.03, 942.45]]);
  // Continue the driving surface below the open bays. Keep the
  // cobbled island and the continuous concrete walk above the asphalt.
  roadway.shape([[36.9, 900.2], [40, 935.1], [-74.8, 945.3], [-77.9, 909.9]]);
  roadway.shape([[36.72, 902.48], ...entry.slice().reverse(), [55.5, 900.42], [57.5, 904.64],
    ...nose.slice(0, 4).reverse(), [37.01, 906.34]]);
  roadway.shape([[37.42, 911.32], ...nose.slice(4).reverse(), [59.15, 907.44], [61.3, 915.63],
    ...exit.slice().reverse(), [37.74, 915.23]]);
  const divider = [[39.12, 906.05], [46.55, 905.38], [48.27, 909.98],
    [39.52, 910.81], [39.12, 906.05]];
  for (const line of [entry, nose, exit, divider]) {
    kerbs.ribbon(line, 0.53, false);
    banks(mass, borders, line, 0, [-1]);
  }
  roadway.shape([[32.13, 836.15], ...turn]);
  brick.shape([...edge, [37, 899], [25.8, 850], [-8.6, 862.8], [-8, 866.6], [-79.3, 873]]);
  kerbs.ribbon(edge, 0.7, false);
  // Drop the lip opposite Selden Arcade. Keep the full gutter
  // beneath the flush fan of stone on the hotel side of Main.
  const before = [west[0], [-77.31, 866.7]], after = [[-72.83, 866.7], ...west.slice(1)];
  for (const line of [before, after, main, turn, atlantic]) banks(mass, borders, line, 0, [-1]);
  for (const pts of [
    [[-78.65, 869.48], [-61, 869.24], [-43, 867.08], [-30, 864.4], [-5.6, 858], [22, 848.5]],
    [[29.27, 848.9], [47.8, 903.6], [51, 912.1]],
  ]) {
    walks.ribbon(pts, 3.2, false);
    panels(downtown, pts, 3.2);
  }
}
