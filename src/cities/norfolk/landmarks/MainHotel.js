// Main and Atlantic. The hotel, meeting wing and deck share party walls,
// with the tower wings following Atlantic and Main above the podium.
import { ballroom, deckFacades, deckStairs, garageId } from './WatersideHall.js';
import { building } from '../plan.js';
import { FRONTAGE } from '../materials.js';
import { banks, panels } from '../props/WalkRuns.js';
import { around, brickFace, face, lights } from './StreetFront.js';
import { brickPanel, roofSheets } from './parts.js';
import { doors } from './NorthTrim.js';
import { deckRows } from '../props/Parking.js';

const { lintel, precast, cornice, slate, bronze, recess, windows, officeGlass, sky, roofs } = FRONTAGE;
const terrace = 13.6;
const hotelId = 408470347, mainBays = 7, jamb = 0.72;

function volume(mass, ring, base, top, tone, decks) {
  mass.block(ring, { base, top, tone, roof: roofs[1], edges: false, soffit: base > 0 });
  if (decks) roofSheets(decks, ring, top + 0.02, 0);
}

// The two street elevations mirror one another at the corner.
// Pairs of two-storey lights alternate with shorter punched windows.
// Keep the broad end panels solid, with one narrow light at each edge.
function shaft(glass, formwork, f, shoulder, bays, end, reverse) {
  const { length: w, point, band, panel } = f;
  const floors = 17, rise = (shoulder - terrace) / floors;
  const step = (w - 1.12) / bays;
  const stone = (l, r, depth) => {
    band(l, r, terrace, shoulder, depth, lintel);
    brickFace(formwork, point(l, depth), point(r, depth), shoulder, FRONTAGE.exchangeStone,
      terrace, { scale: 1.68, offset: l });
    for (let i = 1; i < floors; i++) {
      const y = terrace + i * rise;
      panel(l, r, y - 0.072, y, cornice, depth + 0.026);
    }
  };
  let pier = 0;
  for (let j = 0; j < bays; j++) {
    if (end && j > 0 && j < bays - 1) continue;
    const fromCorner = reverse ? bays - 1 - j : j;
    const paired = !end && (fromCorner % 4 === 1 || fromCorner % 4 === 2);
    const half = step * (paired ? 0.344 : 0.298);
    const x = 0.56 + (j + 0.5) * step, a = x - half, b = x + half;
    // Pull the middle joint back between the two projecting wings.
    const joint = bays === 9 && j === (reverse ? 5 : 4);
    const depth = end && j ? 0.6 : joint ? 0.19 : 0.52;
    stone(pier, a, depth);
    pier = b;
    panel(a, b, terrace, shoulder, slate, 0.03);
    for (let i = 0; i < floors; i++) {
      const y = terrace + i * rise;
      const doubled = paired && i > 0;
      const sill = y + (doubled ? (i % 2 ? 0.49 : 0.07) : 1.07);
      const head = y + rise - (doubled && i % 2 ? 0.06 : 0.33);
      glass.panel(point(a + 0.06), point(b - 0.06), sill, head,
        windows[2], 0.072, paired ? sky : officeGlass[(i + j) % 4]);
      if (!doubled || i % 2) {
        band(a, b, y - (i ? 0.31 : 0), sill, 0.49, precast);
        panel(a, b, sill - 0.13, sill, lintel, 0.53);
      }
      panel(a, b, head - 0.57, head - 0.51, slate, 0.12);
    }
    panel(x - 0.046, x + 0.046, terrace, shoulder, recess, 0.16);
  }
  stone(pier, w, 0.52);
  band(-0.37, w + 0.37, shoulder - 0.33, shoulder, 0.71, lintel);
}

function tower(mass, glass, decks, formwork, { point, rect }, top) {
  const shoulder = top - 9.4;
  // Set out both wings from the mapped Atlantic corner. Carry the
  // notch through the roof slab and the coping around both end walls.
  const wings = d => [[1 - d, 1 - d], [45 + d, 1 - d], [45 + d, 18.7 + d],
    [18.6 + d, 18.7 + d], [18.6 + d, 36 + d], [1 - d, 36 + d]].map(([s, v]) => point(s, -v));
  const slab = wings(0);
  volume(mass, slab, terrace, shoulder, precast);
  around(mass, slab, (f, i) => shaft(glass, formwork, f, shoulder, [9, 5, 7, 5, 5, 9][i], i === 1 || i === 4, i === 5));
  volume(mass, wings(0.65), shoulder, shoulder + 0.4, cornice);
  volume(mass, wings(0.74), shoulder + 0.4, shoulder + 0.62, lintel, decks);

  // A shallow glazed attic steps up at Main and Atlantic. Its two
  // longer faces carry the setback from one side of the L to the other.
  const roof = shoulder + 0.62, base = roof + 2.54;
  const attic = d => [[0.7 - d, 0.7 - d], [22.8 + d, 0.7 - d], [22.8 + d, 16.8 + d],
    [16.8 + d, 16.8 + d], [16.8 + d, 20.4 + d], [0.7 - d, 20.4 + d]]
    .map(([s, v]) => point(s, -v));
  volume(mass, attic(0), roof, base - 0.38, precast);
  around(mass, attic(0), (f, i) => {
    if (i !== 0 && i !== 5) return;
    const n = i === 0 ? 5 : 4;
    const pitch = f.length / n;
    for (let j = 0; j < n; j++) {
      lights(glass, f, j * pitch + 0.48, (j + 1) * pitch - 0.48,
        roof + 0.22, base - 0.65, 3, slate, j);
    }
  });
  volume(mass, attic(0.32), base - 0.38, base, lintel, decks);
  for (const p of [rect(25, 40, -3.5, -16), rect(3, 16.5, -23, -32)]) {
    volume(mass, p, roof, roof + 1.35, precast, decks);
    around(mass, p, ({ length, panel }) => panel(0.36, length - 0.36, roof + 0.22, roof + 1.13, slate, 0.04));
  }
  // The four arms of the lantern rise above the attic cornice.
  const crown = d => [[2 - d, 5 - d], [5 - d, 5 - d], [5 - d, 2 - d], [16 + d, 2 - d], [16 + d, 5 - d],
    [20 + d, 5 - d], [20 + d, 16 + d], [16 + d, 16 + d], [16 + d, 20 + d], [5 - d, 20 + d],
    [5 - d, 16 + d], [2 - d, 16 + d]].map(([s, v]) => point(s, -v));
  const house = crown(0);
  volume(mass, house, roof, top - 0.85, lintel);
  around(mass, house, (f, i) => {
    const { length: w, panel, band } = f;
    brickFace(formwork, house[i], house[(i + 1) % house.length], top - 0.85,
      FRONTAGE.exchangeStone, roof, { scale: 1.6 });
    for (let y = base + 0.36; y < top - 0.85; y += 1.34) panel(0, w, y, y + 0.06, cornice, 0.042);
    if (w < 5) return;
    for (const x of [w / 2 - 2.22, w / 2 + 2.22]) {
      panel(x - 1.72, x + 1.72, base, top - 2.48, recess, 0.065);
      for (let j = 0; j < 9; j++) {
        const y = base + 0.14 + j * 0.41;
        panel(x - 1.72, x + 1.72, y, y + 0.11, windows[1], 0.08);
      }
      for (const d of [-1.76, 0, 1.76]) band(x + d - 0.09, x + d + 0.09, base, top - 2.4, 0.22, bronze);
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

// Double-height openings along the lower meeting wing.
function arcade(glass, f) {
  const { length: w, panel, band } = f;
  const n = Math.round(w / 5.5), pitch = w / n;
  panel(0, w, 0, 0.66, slate, 0.04);
  band(0, w, 5.12, 5.68, 0.26, cornice);
  band(0, w, 9.7, 10.13, 0.34, lintel);
  band(0, w, terrace - 1.12, terrace - 0.58, 0.39, cornice);
  band(0, w, terrace - 0.58, terrace, 0.71, lintel);
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5) * pitch, l = i * pitch + 0.58, r = (i + 1) * pitch - 0.58;
    lights(glass, f, l, r, 0.66, 4.99, 4, bronze, i);
    lights(glass, f, l, r, 5.84, 9.54, 3, slate, i + 1);
    panel(l, r, 3.32, 3.48, bronze, 0.1);
    panel(x - 0.27, x + 0.27, 11.03, 11.57, recess, 0.05);
    band(Math.max(0, l - 1.16), l, 0, 9.7, 0.15, lintel);
  }
  band(w - 0.58, w, 0, 9.7, 0.15, lintel);
}

// Three tiers of openings wrap the corner. Recess the bronze frames
// behind a coursed stone skin and close the sills back to the glass.
const reveal = 0.86;
function streetWall(mass, glass, formwork, f, main) {
  const { point, band, panel, length: w } = f;
  const bays = main ? mainBays : 10, pitch = w / bays;
  const back = face(mass, point(0, -reveal), point(w, -reveal));
  const stone = (l, r, base, top) => {
    band(l, r, base, top, 0, precast, -reveal);
    brickFace(formwork, point(l), point(r), top, FRONTAGE.exchangeStone, base,
      { scale: 2.2, offset: l, rise: base });
  };
  const arcadeEnd = main ? w : 6 * pitch;
  stone(0, w, 10.55, terrace);
  band(0, w, terrace - 0.88, terrace - 0.54, 0.34, cornice, -0.16);
  band(-0.56, w + 0.56, terrace - 0.54, terrace, 0.56, lintel, -0.12);
  for (const [base, top] of [[3.38, 3.91], [6.88, 7.49]]) {
    stone(0, arcadeEnd, base, top);
    band(0, arcadeEnd, base, base + 0.12, 0.08, cornice, -0.24);
  }
  for (let i = 0; i < bays; i++) {
    const x = (i + 0.5) * pitch;
    const l = i * pitch + jamb, r = (i + 1) * pitch - jamb;
    panel(x - 0.24, x + 0.24, 11.38, 11.86, slate, 0.044);
    panel(x - 0.17, x + 0.17, 11.45, 11.79, recess, 0.052);
    if (x > arcadeEnd) continue;
    const door = main && Math.abs(i - 3) <= 1;
    stone(i ? l - 2 * jamb : 0, l, 0, 10.55);
    if (!door) band(l, r, 0, 0.71, 0, slate, -reveal);
    lights(glass, back, l, r, door ? 0.04 : 0.71, 3.38, 4, bronze, i);
    if (door) {
      doors(back, x, 1.04, bronze, 2.69);
      band(l, r, 0, 0.055, 0, cornice, -reveal);
    } else {
      // Small individual valances stop before the next stone jamb.
      mass.loft(f.rect(l, r, 1.16, 1.03), f.rect(l, r, 0.08, -0.06),
        2.74, 3.34, slate, { cap: true, soffit: true });
      band(l, r, 2.55, 2.75, 1.16, bronze, 1.04);
    }
    for (const [sill, head] of [[3.91, 6.88], [7.49, 10.55]]) {
      lights(glass, back, l, r, sill, head, 3, slate, i);
      back.band(l, r, head - 0.64, head - 0.54, 0.16, bronze);
      band(l, r, sill - 0.12, sill, 0.09, lintel, -reveal);
    }
  }
  stone(arcadeEnd - jamb, arcadeEnd, 0, 10.55);
  if (main) {
    // Splay the entrance canopy over the three doors. The entire
    // underside is above the walk, with no posts at the curb.
    const canopy = d => [point(2 * pitch - 0.18 - d, 3.31), point(2 * pitch + 0.56 - d, 4.13 + d),
      point(5 * pitch - 0.56 + d, 4.13 + d), point(5 * pitch + 0.18 + d, 3.31),
      point(5 * pitch + 0.18 + d, -0.54), point(2 * pitch - 0.18 - d, -0.54)];
    volume(mass, canopy(0), 3.42, 3.94, bronze);
    volume(mass, canopy(0.14), 3.94, 4.12, cornice);
    for (let i = 2; i <= 5; i++) band(i * pitch - 0.12, i * pitch + 0.12,
      3.18, 3.43, 3.28, bronze, -0.01);
  } else {
    // A long service recess and a high row of square openings
    // take the place of the shopfronts towards the garage.
    stone(arcadeEnd, w, 3.38, 10.55);
    back.panel(arcadeEnd, w, 0.03, 3.38, recess, 0.04);
    for (let i = 6; i < bays; i++) {
      const x = (i + 0.5) * pitch;
      band(i * pitch, i * pitch + 0.68, 0, 3.38, 0, precast, -reveal);
      lights(glass, f, x - 0.88, x + 0.88, 8.22, 9.98, 2, bronze, i);
      band(x - 0.88, x + 0.88, 9.04, 9.14, 0.15, bronze);
    }
    band(w - 0.91, w, 0, 10.55, 0.18, lintel, -reveal);
  }
  for (let i = 1; i < bays; i++) {
    const x = i * pitch;
    panel(x - 0.026, x + 0.026, 0, 12.72, cornice, 0.035);
  }
  for (const y of [1.76, 3.38, 5.37, 6.88, 9.08, 10.55, 12.47]) {
    // Stop the joints at the reveals.
    for (let i = 0; i <= (main ? bays : 6); i++) {
      const x = i * pitch;
      panel(Math.max(0, x - jamb), Math.min(arcadeEnd, x + jamb), y, y + 0.055, cornice, 0.038);
    }
    if (!main && y >= 3.38) panel(arcadeEnd, w, y, y + 0.055, cornice, 0.038);
  }
}

function podium(mass, glass, decks, formwork, ring, wing) {
  if (wing) {
    volume(mass, ring, 0, terrace, precast, decks);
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
    const main = face(mass, ring[5], ring[6]), atlantic = face(mass, ring[6], ring[7]);
    const core = ring.slice();
    core[5] = main.point(0, -reveal);
    core[6] = main.point(main.length - reveal, -reveal);
    core[7] = atlantic.point(atlantic.length, -reveal);
    volume(mass, core, 0, terrace - 0.12, precast);
    volume(mass, ring, terrace - 0.12, terrace, precast, decks);
    streetWall(mass, glass, formwork, main, true);
    streetWall(mass, glass, formwork, atlantic, false);
    arcade(glass, face(mass, ring[7], ring[8]));
    arcade(glass, face(mass, ring[8], ring[9]));
  }
}

// The centre aisle descends through the roof. Both outer barriers
// guard the opening at deck height, but the spine and its two wheel
// strips fall with the traffic. Leave a full turn behind the stairs.
function parkingRoof(mass, formwork, front, top, rise, well) {
  const { rect, point, band } = front;
  const { start, end, near, far } = well;
  const mid = (near + far) / 2;
  const low = top - rise, finish = top + 0.024;
  const slope = (a, b, y, tone, thickness = 0.018) => {
    // Shift the underside along the grade to give the ramp its
    // slab thickness and carry it under the upper landing.
    const run = thickness * (end - start) / (finish - low);
    const section = u => rect(u, u + run, -a, -b);
    mass.loft(section(start), section(end), low + y, finish + y, tone, { cap: y > 0, soffit: true });
  };
  slope(near, far, 0, roofs[2], 0.28);
  for (const d of [near, far - 0.29]) {
    band(start, end, low, top + 0.82, -d, precast, -d - 0.29);
    band(start, end, top + 0.82, top + 0.95, -d + 0.04, lintel, -d - 0.33);
  }
  // A solid splitter with a sloping cap. Keep the opening at both
  // ends clear and pick up the outside wheel lines on the incline.
  const spine = (a, b) => rect(a, b, -mid + 0.17, -mid - 0.17);
  mass.loft(spine(start, end), spine(end - 0.05, end), low + 0.78, finish + 0.78, cornice, { cap: true });
  band(start, end, low, low + 0.78, -mid + 0.17, cornice, -mid - 0.17);
  slope(mid - 0.19, mid + 0.19, 0.79, lintel);
  for (const d of [near + 0.56, mid - 0.46, mid + 0.46, far - 0.56]) slope(d, d + 0.12, 0.035, lintel);

  // Cast the topping in strips, interrupted at the actual well.
  // Follow the long fascia with the joints and the four stall rows.
  const [x, z] = point(0), [u, v] = point(1);
  const turn = Math.atan2(z - v, u - x);
  const pour = (l, r, a, b) => {
    const [cx, cz] = point((l + r) / 2, -(a + b) / 2);
    const panel = brickPanel(r - l, b - a, roofs[3], { scale: 5, offset: l, rise: -b });
    formwork.add(panel.rotateX(-Math.PI / 2), cx, finish, cz, turn);
  };
  pour(0, front.length, 0.32, near);
  pour(0, start, near, far);
  pour(end, front.length, near, far);
  pour(0, front.length, far, 35.5);
  const across = face(mass, point(0, -36), point(0));
  deckRows(mass, across, finish, [
    [32.44, 6.6, 14], [32.44, 68.2, 14], [3.52, 6.6, 36],
    [21.25, 6.6, 8], [15.93, 6.6, 8], [21.25, 65.4, 15], [15.93, 65.4, 15],
  ]);
}

// Recess the backing walls behind the concrete decks. The two garage
// drives meet the short return on Atlantic, under a shared deep beam.
function garage(mass, glass, decks, formwork, { ring, top }) {
  const front = face(mass, ring[5], ring[7]);
  const first = 4.65, rise = (top - first) / 3;
  const well = { start: 32, end: 63, near: 14.35, far: 24.27 };
  const ramp = front.rect(well.start, well.end, -well.near, -well.far);
  volume(mass, front.rect(6, 108, -5.6, -29), 0, top - rise - 0.33, recess);
  // Extend the backing up to the open ramp well without filling it.
  volume(mass, front.rect(6, 108, -5.6, -10.7), top - rise, top - 0.32, recess);
  volume(mass, front.rect(6, 108, -well.far - 0.35, -29), top - rise, top - 0.32, recess);
  // Leave a real opening in the last slab. The previous floor is
  // visible down the slope from the high end of the ramp.
  for (let i = 0; i < 4; i++) {
    const y = first + i * rise;
    mass.block(ring, { base: y - 0.32, top: y, holes: i === 3 ? [ramp.slice().reverse()] : [],
      edges: false, soffit: true, tone: slate, roof: i === 3 ? roofs[0] : recess });
  }
  // Keep the full-height slots either side of the two stair towers.
  deckFacades(mass, formwork, ring, front, first, rise, top);
  front.band(0, front.length, top, top + 1, -35.5, precast, -35.9);
  parkingRoof(mass, formwork, front, top, rise, well);
  deckStairs(mass, glass, formwork, front, first, rise, top);
}

export function mainHotel(mass, b, glass, decks, formwork) {
  const { id, ring, top } = b;
  if (id === hotelId && ring.length === 11) {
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
export function hotelWalk(mass, { walks, downtown, borders, brick, landings }, kerbs, roadway) {
  // The footpath from the meeting wing crosses Main between these runs.
  const west = [[-79, 866.7], [-61, 866.7], [-43.6, 864.6], [-30, 861.8], [-18, 858.55]];
  const main = [[-14.4, 857.57], [-6.4, 855.4], [18.39, 847.17]];
  // Stop the curved return short of the two lowered crossings.
  const turn = [[22.86, 845.55]];
  for (let i = 0; i <= 8; i++) {
    const angle = -Math.PI / 2 - 0.36 + i * 1.1 / 8;
    turn.push([27.03 + 4.9 * Math.cos(angle), 849.11 + 4.9 * Math.sin(angle)]);
  }
  // Ease the Atlantic gutter in along the sheltered frontage and
  // back out before the parking ramps. The walk stays on one axis.
  const atlantic = [[33.1, 851.1], [34.97, 856.2], [35.28, 857.83],
    [35.36, 860.94], [35.71, 862.64], [44.08, 885.4], [44.95, 886.91],
    [47.32, 889.38], [48.35, 891.04], [52.6, 900.8]];
  const edge = [...west, ...main, ...turn, ...atlantic];
  // The two narrow lanes fan out where they meet Atlantic. Use
  // rounded returns on the outside and a low, blunt splitter between
  // them. The walk runs straight through both drives at road level.
  const entry = [atlantic.at(-1), [52.76, 901.25], [52.58, 901.78], [52.04, 902.13],
    [51.28, 902.24], [49.55, 902.39]];
  const exit = [[53.58, 913.78], [55.72, 913.58], [56.75, 913.61], [57.46, 913.95], [57.98, 914.74]];
  const nose = [[50.36, 905.27], [53.24, 905.03], [54.03, 905.19], [54.56, 905.78],
    [55.3, 907.78], [55.31, 908.54], [54.96, 909.14], [54.13, 909.43], [51.77, 909.64]];
  brick.shape([[36.8, 899], atlantic.at(-1), ...nose, exit.at(-1), [62.85, 927.14],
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
  // Carry the asphalt all the way under both flush cuts, including
  // the wedge between the end of the arc and the Atlantic crossing.
  roadway.shape([[19.17, 841.2], main.at(-1), ...turn, ...atlantic,
    [57.9, 902.6], [35.9, 846.2], [32.13, 836.15]]);
  brick.shape([...edge, [37, 899], [25.8, 850], [-8.6, 862.8], [-8, 866.6], [-79.3, 873]]);
  kerbs.ribbon(edge, 0.7, false);
  // Drop the lip opposite Selden Arcade. Keep the full gutter
  // beneath the flush fan of stone on the hotel side of Main.
  const before = [west[0], [-77.31, 866.7]], after = [[-72.83, 866.7], ...west.slice(1)];
  for (const line of [before, after, main, turn, atlantic]) banks(mass, borders, line, 0, [-1]);
  const mainWalk = [[-78.65, 869.48], [-61, 869.24], [-43, 867.08], [-30, 864.4], [-5.6, 858], [22, 848.5]];
  for (const pts of [
    mainWalk,
    [[28.59, 848.77], [29.76, 852.73], [43.78, 890.85], [47.8, 903.6], [51, 912.1]],
  ]) {
    walks.ribbon(pts, 3.2, false);
    panels(downtown, pts, 3.2);
  }
  // Join the two runs across the corner and bring three stone
  // thresholds under the canopy to the edge of the through walk.
  walks.shape([[21.49, 846.98], [24.62, 846.12], [27.29, 845.89],
    [29.51, 846.62], [30.16, 848.26], [27.06, 849.83], [26.05, 849.1], [22.51, 850.02]]);
  const { ring } = building(hotelId);
  const front = face(mass, ring[5], ring[6]);
  // Intersect each jamb with the inner edge of the skewed walk.
  const walk = face(mass, mainWalk.at(-2), mainWalk.at(-1));
  const [x, z] = walk.point(0, -1.6), [u, v] = walk.point(walk.length, -1.6);
  const along = ([a, b]) => ((a - x) * (u - x) + (b - z) * (v - z)) / walk.length;
  const pitch = front.length / mainBays;
  for (const bay of [2, 3, 4]) {
    const centre = (bay + 0.5) * pitch, width = pitch - 2 * jamb;
    const mouth = d => walk.point(along(front.point(centre + d)), -1.6);
    const length = face(mass, mouth(0), front.point(centre)).length;
    const at = (t, d) => {
      const [a, b] = mouth(d), [c, e] = front.point(centre + d);
      return [a + (c - a) * t / length, b + (e - b) * t / length];
    };
    const half = width / 2;
    walks.shape([at(0, -half), at(0, half), at(length, half), at(length, -half)]);
    landings.push({ width, length, files: 3, at });
  }
}
