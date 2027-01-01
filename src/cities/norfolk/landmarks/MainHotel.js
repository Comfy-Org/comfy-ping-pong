// Main and Atlantic. The hotel, meeting wing and deck share party walls,
// with the tower wings following Atlantic and Main above the podium.
import { CubicBezierCurve, Vector2 } from 'three';
import { ballroom, deckFacades, deckStairs, garageId, meetingFront } from './WatersideHall.js';
import { building, plan } from '../plan.js';
import { FRONTAGE } from '../materials.js';
import { banks, panels } from '../props/WalkRuns.js';
import { around, brickFace, face, lights } from './StreetFront.js';
import { brickPanel, roofSheets } from './parts.js';
import { bar, doors } from './NorthTrim.js';
import { deckRows } from '../props/Parking.js';

const { lintel, precast, cornice, slate, bronze, recess, windows, officeGlass, sky, roofs } = FRONTAGE;
const terrace = 13.6;
const hotelId = 408470347, mainBays = 7, jamb = 0.72;
// The two street walls each split into four bays, a recessed stack
// and four more bays. Empty runs are the stone cheeks of the recess.
// Read clockwise from Atlantic. Single (s) and double-height (d)
// glazing give way to a solid blade (-) at each short end.
const elevations = [
  'sdds', '', 's', '', 'ddss', 's---s', 'ssddss', 'sdds', 's---s',
  'ssdd', '', 's', '', 'sdds',
];

function volume(mass, ring, base, top, tone, decks) {
  mass.block(ring, { base, top, tone, roof: roofs[1], edges: false, soffit: base > 0 });
  if (decks) roofSheets(decks, ring, top + 0.02, 0);
}

// The two street elevations mirror one another at the corner.
// Pairs of two-storey lights alternate with shorter punched windows.
// Keep the broad end panels solid, with one narrow light at each edge.
function shaft(glass, formwork, f, shoulder, run) {
  const { length: w, point, band, panel } = f;
  const floors = 17, rise = (shoulder - terrace) / floors;
  const end = run.includes('-');
  const step = (w - 1.12) / run.length;
  const stone = (l, r) => {
    const depth = 0.52;
    if (end && l === 0) l -= 0.52;
    if (end && r === w) r += 0.52;
    band(l, r, terrace, shoulder, depth, lintel);
    brickFace(formwork, point(l, depth), point(r, depth), shoulder, FRONTAGE.exchangeStone,
      terrace, { scale: 1.68, offset: l });
    for (let i = 1; i < floors * 2; i++) {
      const y = terrace + i * rise / 2;
      panel(l, r, y - 0.068, y, slate, depth + 0.043, cornice);
    }
  };
  let pier = 0;
  for (let j = 0; j < run.length; j++) {
    if (run[j] === '-') continue;
    const paired = run[j] === 'd';
    const half = step * (paired ? 0.36 : 0.312);
    const x = 0.56 + (j + 0.5) * step, a = x - half, b = x + half;
    stone(pier, a);
    pier = b;
    panel(a, b, terrace, shoulder, slate, 0.03);
    for (let i = 0; i < floors; i++) {
      const y = terrace + i * rise;
      const doubled = paired && i > 0;
      const sill = y + (doubled ? (i % 2 ? 0.49 : 0.07) : 1.07);
      const head = y + rise - (doubled && i % 2 ? 0.06 : 0.33);
      glass.panel(point(a + 0.06), point(b - 0.06), sill, head,
        officeGlass[j % 4], 0.072, paired ? sky : windows[3]);
      if (!doubled || i % 2) {
        const out = paired ? 0.61 : 0.42;
        band(a, b, y - (i ? 0.33 : 0), sill, out, precast);
        panel(a, b, sill - 0.16, sill, lintel, out + 0.024);
        if (i) panel(a, b, y - 0.068, y, slate, out + 0.027, cornice);
      }
      if (doubled && i % 2) panel(a, b, head - 0.19, head + 0.13, slate, 0.12, windows[1]);
    }
    panel(x - 0.046, x + 0.046, terrace, shoulder, recess, 0.16);
  }
  stone(pier, w);
  band(0, w, shoulder - 0.33, shoulder, 0.58, lintel);
}

// The centre of each short end steps out past the two narrow window
// stacks and finishes above the attic. Continue the stone courses
// around the exposed returns, including the step over the roof.
function endBay(mass, formwork, f, shoulder, attic) {
  const x = f.length / 2, half = 4.74, depth = 1.72;
  // Splay the outside arrises back towards the flanking window slots.
  const blade = d => {
    const edge = half + d, flat = edge - 0.58, out = depth + d;
    return [[-flat, out], [flat, out], [edge, out - 0.58], [edge, -1.54 - d],
      [-edge, -1.54 - d], [-edge, out - 0.58]].map(([u, v]) => f.point(x + u, v));
  };
  const head = attic + 1.06;
  volume(mass, blade(0), terrace, head, cornice);
  const pitch = (shoulder - terrace) / 34;
  around(mass, blade(0), ({ length, point, panel }, i) => {
    // Break the broad stone skin at the actual bed joints, exposing
    // the darker backing through each cut, even at a grazing angle.
    const low = i === 3 ? attic : terrace;
    for (let y = terrace; y < head; y += pitch) {
      const base = Math.max(low, y), top = Math.min(head, y + pitch - 0.085);
      if (base >= top) continue;
      brickFace(formwork, point(0), point(length), top, FRONTAGE.exchangeStone,
        base, { scale: 1.68, rise: base - terrace });
    }
    if (!i) {
      for (const u of [length / 3, 2 * length / 3]) panel(u - 0.026, u + 0.026, low, head, roofs[1], 0.064);
    }
  });
  volume(mass, blade(0.17), shoulder - 0.36, shoulder - 0.09, cornice);
  volume(mass, blade(0.36), shoulder - 0.09, shoulder + 0.18, lintel);
  volume(mass, blade(0.12), head, head + 0.16, lintel);

  // Tuck the low louvred housings against the back of the raised
  // wall. The parapet hides the roof curb from the street.
  for (const u of [x - 1.86, x + 1.86]) {
    const box = d => f.rect(u - 1.48 - d, u + 1.48 + d, -2.05 + d, -5.73 - d);
    volume(mass, box(0.13), attic, attic + 0.21, slate);
    volume(mass, box(0), attic + 0.21, attic + 1.03, roofs[3]);
    volume(mass, box(0.07), attic + 1.03, attic + 1.14, FRONTAGE.silver);
    const rear = face(mass, box(0)[2], box(0)[3]);
    rear.panel(0.13, 2.83, attic + 0.29, attic + 0.95, slate, 0.03);
    for (const dy of [0.42, 0.59, 0.76]) rear.panel(0.13, 2.83, attic + dy, attic + dy + 0.05, roofs[0], 0.05);
  }
}

// A short final row of lights turns the inside corner above the
// cornice. Both wings terminate at the projecting stone end bays.
function atticWall(mass, glass, formwork, decks, ring, roof, head) {
  volume(mass, ring, roof, head, precast, decks);
  around(mass, ring, (f, i) => {
    const { point, band, length: w } = f;
    const run = elevations[i], end = run.includes('-');
    const pitch = run ? (w - 1.12) / run.length : 0;
    const pier = (l, r) => {
      band(l, r, roof, head - 0.49, 0.31, lintel);
      brickFace(formwork, point(l, 0.31), point(r, 0.31), head - 0.49, FRONTAGE.exchangeStone,
        roof, { scale: 1.68, offset: l });
    };
    let left = end ? -0.31 : 0;
    for (let j = 0; j < run.length; j++) {
      if (run[j] === '-') continue;
      const x = 0.56 + (j + 0.5) * pitch, half = pitch * 0.31;
      pier(left, x - half);
      lights(glass, f, x - half, x + half, roof + 0.22, head - 0.49, 2, slate, j);
      left = x + half;
    }
    pier(left, end ? w + 0.31 : w);
    band(-0.34, w + 0.34, head - 0.49, head, 0.34, lintel, -0.24);
    // The higher parapet wraps the corner below the two crown faces.
    const cap = head + (i === 0 || i === ring.length - 1 ? 1.02 : 0.31);
    band(-0.09, w + 0.09, head, cap, 0.09, precast, -0.26);
    band(-0.17, w + 0.17, cap, cap + 0.13, 0.17, lintel, -0.32);
  });
}

function tower(mass, glass, decks, formwork, { point }, top) {
  const shoulder = top - 12.84, roof = shoulder + 0.62, attic = roof + 3.04;
  // Carry each inset through the slab, belt courses and roof. Offset
  // both sides at the inside mitres so the cornice turns into the slot.
  const wings = d => [
    [1 - d, 1 - d], [20.2 + d, 1 - d], [20.2 + d, 2.62 - d],
    [24.5 - d, 2.62 - d], [24.5 - d, 1.46 - d], [45 + d, 1.46 - d],
    [45 + d, 18.7 + d], [18.6 + d, 18.7 + d], [18.6 + d, 36 + d],
    [1.46 - d, 36 + d], [1.46 - d, 20.5 - d], [2.62 - d, 20.5 - d],
    [2.62 - d, 16.8 + d], [1 - d, 16.8 + d],
  ].map(([s, v]) => point(s, -v));
  const slab = wings(0);
  volume(mass, slab, terrace, shoulder, precast);
  around(mass, slab, (f, i) => {
    const run = elevations[i];
    if (run) shaft(glass, formwork, f, shoulder, run);
    if (run.includes('-')) endBay(mass, formwork, f, shoulder, attic);
  });
  volume(mass, wings(0.65), shoulder, shoulder + 0.4, cornice);
  volume(mass, wings(0.74), shoulder + 0.4, roof, lintel);
  atticWall(mass, glass, formwork, decks, slab, roof, attic);

  // Interlocking arms above the elbow. The narrow recessed lights
  // extend into the side returns. Three ledges flare out at the lip.
  const crown = d => [[2 - d, 5 - d], [5 - d, 5 - d], [5 - d, 2 - d], [16 + d, 2 - d], [16 + d, 5 - d],
    [20 + d, 5 - d], [20 + d, 16 + d], [16 + d, 16 + d], [16 + d, 20 + d], [5 - d, 20 + d],
    [5 - d, 16 + d], [2 - d, 16 + d]].map(([s, v]) => point(s, -v));
  const house = crown(0), spring = top - 1.09;
  volume(mass, house, attic, spring, precast);
  around(mass, house, (f, i) => {
    const { length: w, panel, band, point } = f;
    const broad = w > 5, river = i === 5 || i === 8;
    // Wide paired lights over the intersection, narrow vertical slots
    // either side of the re-entrant corner towards the river.
    const paired = broad && !river;
    const slots = paired ? [w * 0.27, w * 0.73] : [river ? (i === 5 ? w - 2 : 2) : w / 2];
    const half = paired ? 1.92 : 0.68, sill = attic + 0.58, head = top - 3.36;
    const stone = (l, r, y, h) => {
      if (broad && !l) l -= 0.36;
      if (broad && r === w) r += 0.36;
      band(l, r, y, h, 0.36, lintel);
      brickFace(formwork, point(l, 0.36), point(r, 0.36), h, FRONTAGE.exchangeStone, y,
        { scale: 1.68, offset: l, rise: y - attic });
    };
    let left = 0;
    for (const x of slots) {
      stone(left, x - half, attic, head);
      lights(glass, f, x - half, x + half, sill, head, paired ? 4 : 1, slate, i);
      if (paired) band(x - 0.1, x + 0.1, sill, head, 0.25, slate);
      band(x - half, x + half, attic, sill, 0.48, cornice);
      band(x - half, x + half, sill + 2.06, sill + 2.22, 0.17, bronze);
      left = x + half;
    }
    stone(left, w, attic, head);
    stone(0, w, head, spring);
    for (let y = attic + 1.57; y < spring; y += 1.57) {
      let l = 0;
      for (const x of slots) {
        if (y >= head) break;
        panel(l, x - half, y, y + 0.085, roofs[1], 0.42, precast);
        l = x + half;
      }
      panel(l, w, y, y + 0.085, roofs[1], 0.42, precast);
    }
  });
  volume(mass, crown(0.48), spring, spring + 0.29, cornice);
  mass.loft(crown(0.48), crown(0.89), spring + 0.29, top - 0.25, lintel);
  // Leave the roof membrane down inside the flared coping.
  const well = crown(-0.18);
  roofSheets(decks, well, spring + 0.32, 0);
  const inside = [...well].reverse();
  mass.loft(inside, inside, spring + 0.29, top - 0.25, cornice);
  mass.block(crown(0.94), { holes: [inside], base: top - 0.25, top,
    tone: lintel, roof: cornice, edges: false });
}

// The terrace enclosure is a steep glass gable, including both ends.
// Seat the sloping ribs on the same sill and clip the crossbars to the
// pitches so the metalwork reads against the tower from Waterside.
function roofGallery(mass, glass, { rect }) {
  const x = 26.6, half = 5.9, near = 21.78, far = 48.22;
  const sill = terrace + 5.58, eave = sill + 0.89, peak = eave + 5.86;
  const plinth = rect(x - 5.7, x + 5.7, -22, -48);
  volume(mass, plinth, terrace, sill, precast);
  around(mass, plinth, f => {
    const w = f.length;
    lights(glass, f, 0.32, w - 0.32, terrace + 3.24, sill - 0.46, Math.round(w / 2), bronze);
    f.band(-0.15, w + 0.15, sill - 0.38, sill, 0.24, lintel);
    lights(glass, f, 0, w, sill, eave, Math.round(w / 1.45), slate);
    f.band(-0.24, w + 0.24, eave - 0.16, eave, 0.27, FRONTAGE.patina);
  });
  volume(mass, plinth, sill, eave, slate);
  const section = (r, a = near, b = far) => rect(x - r, x + r, -a, -b);
  const foot = section(half);
  glass.loft(foot, section(0.09), eave, peak, FRONTAGE.sky);
  // The ridge cap closes the glass. Standing ribs drop to the eaves
  // on both sides, with two continuous purlins across each slope.
  volume(mass, section(0.21, near - 0.14, far + 0.14), peak - 0.04, peak + 0.18, FRONTAGE.patina);
  for (let i = 1; i < 16; i++) {
    const d = near + i * (far - near) / 16;
    const rib = r => section(r, d - 0.068, d + 0.068);
    mass.loft(rib(half + 0.12), rib(0.16), eave, peak + 0.08, FRONTAGE.patina);
  }
  for (const t of [1 / 3, 2 / 3]) {
    const r = half - (half - 0.09) * t, y = eave + (peak - eave) * t;
    for (const u of [x - r, x + r]) {
      volume(mass, rect(u - 0.085, u + 0.085, -near, -far), y - 0.066, y + 0.066, slate);
    }
  }
  for (const i of [0, 2]) {
    const f = face(mass, foot[i], foot[i + 1]);
    for (const sign of [-1, 1]) {
      const end = half + sign * half;
      bar(mass, f, end, eave, half, peak, 0.24, 0.17, FRONTAGE.patina);
      bar(mass, f, half, eave, (half + end) / 2, (peak + eave) / 2, 0.13, 0.13, FRONTAGE.silver);
      for (let j = 1; j < 4; j++) {
        const u = half + sign * j * half / 4;
        bar(mass, f, u, eave, u, peak - j * (peak - eave) / 4, 0.092, 0.105, slate);
      }
    }
    bar(mass, f, half, eave, half, peak, 0.17, 0.16, FRONTAGE.patina);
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
    const main = face(mass, ring[5], ring[7]);
    meetingFront(mass, glass, formwork, decks, ring, terrace);
    brickFace(formwork, main.point(0), main.point(main.length), terrace, FRONTAGE.exchangeStone, 0, { scale: 2 });
    arcade(glass, main);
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

// The elevated crossing between the meeting wing and the deck is
// oblique to the arcade. Seat the two trusses through the skew wall
// and keep the entire road and both sidewalks clear below the span.
function mainBridge(mass, glass, decks) {
  const { pts: [hall, garage], width } = plan.paths.find(p => p.id === 408470349);
  const { rect, length } = face(mass, hall, garage);
  const half = width / 2 + 0.38;
  const slab = (r, base, top, tone, roof) =>
    volume(mass, rect(-0.85, length + 0.25, r, -r), base, top, tone, roof);
  slab(half, 5.28, 5.84, slate);
  slab(half + 0.14, 5.84, 6.04, FRONTAGE.patina);
  slab(half - 0.21, 6.04, 9.32, recess);
  slab(half + 0.18, 9.32, 9.62, FRONTAGE.patina);
  slab(half + 0.32, 9.62, 9.76, slate, decks);
  for (const [a, b] of [[hall, garage], [garage, hall]]) {
    const f = face(mass, a, b);
    const pitch = (length - 1.92) / 6;
    glass.panel(a, b, 6.04, 9.32, FRONTAGE.glass, half - 0.16, sky);
    for (const y of [6.04, 9.16]) f.band(0, length, y, y + 0.16, half, FRONTAGE.silver, half - 0.21);
    for (let i = 0; i <= 6; i++) {
      const x = 0.96 + i * pitch;
      f.band(x - 0.11, x + 0.11, 5.57, 9.32, half + 0.08, FRONTAGE.patina, half - 0.21);
      if (i === 6) break;
      const m = x + pitch / 2;
      f.band(m - 0.047, m + 0.047, 6.16, 9.2, half - 0.09, slate, half - 0.21);
      bar(mass, f, x, 6.12, x + pitch, 9.24, 0.154, half + 0.02, FRONTAGE.silver);
      bar(mass, f, x, 9.24, x + pitch, 6.12, 0.154, half + 0.046, FRONTAGE.silver);
    }
  }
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
    mainBridge(mass, glass, decks);
  } else if (id === garageId && ring.length === 16) {
    garage(mass, glass, decks, formwork, b);
  } else return false;
  return true;
}

// Match the gutter to the curb mitres. Two sloping shoulders drain
// into the middle of the pan and die away at the flush crossings.
function hotelGutter(mass, stations) {
  const last = stations.length - 1;
  const section = i => d => stations[i](i === 0 || i === last ? -d * 0.12 : -d);
  for (let i = 1; i <= last; i++) {
    const a = section(i - 1), b = section(i);
    const strip = (outer, inner) => [a(outer), b(outer), b(inner), a(inner)];
    const bed = strip(0.44, 0);
    mass.loft(bed, bed, 0, 0.008, roofs[1], { cap: true });
    mass.loft(strip(0.44, 0.23), strip(0.44, 0.41), 0.008, 0.018, roofs[0], { cap: true });
    mass.loft(strip(0.16, 0), strip(0.036, 0), 0.008, 0.028, cornice, { cap: true });
  }
}

function curbBend(a, b, c, d) {
  const curve = new CubicBezierCurve(...[a, b, c, d].map(p => new Vector2(...p)));
  return curve.getPoints(8).map(p => p.toArray());
}

// Keep both legs of the corner crossing flush and stop before the
// driveway on Atlantic. The widened walk follows the bend on Main.
export function hotelWalk(mass, { walks, downtown, borders, brick, landings, yellow }, kerbs, roadway) {
  // Continue the south bank under the bridge. Widen the sidewalk
  // towards the doors, leaving the entire crossing landing flush.
  const main = [[-79, 866.7], [-63.1, 866.7], [-59.28, 866.52], [-44.8, 864.66],
    [-41.15, 864.04], [-32.18, 862.14], [-28.25, 861.05], [-17.26, 857.58],
    [-11.35, 855.96], [-6.74, 854.59], [18.39, 846.27]];
  const centre = [[-71.43, 862.42], [-63.1, 862.42], [-59.34, 862.26],
    [-45.35, 860.48], [-41.88, 859.9], [-33.15, 858.05], [-29.1, 856.95],
    [-20.4, 854.19], [-14.35, 852.07], [-7.83, 849.75], [15.52, 842.02]];
  roadway.shape([...main, [19.17, 841.2], [-8.15, 850.24], [-30.99, 857.54],
    [-44.24, 860.32], [-60.89, 862.45], [-79, 862.4]]);
  for (const d of [-0.14, 0.14]) yellow.ribbon(centre.map(([x, z]) => [x, z + d]), 0.115, false);
  // Meet the two lowered sills on their own bearings, then ease into
  // the lay-by and back out to the garage without pinching the walk.
  const turn = curbBend([22.86, 844.81], [26, 843.78], [28.86, 842.83], [29.96, 844.97]);
  const atlantic = [[33.1, 851.1],
    ...curbBend([34.58, 855.17], [35.93, 858.84], [34.4, 859.07], [35.71, 862.64]),
    ...curbBend([44.08, 885.4], [45.09, 888.15], [47.12, 888.21], [48.35, 891.04]),
    [52.6, 900.8]];
  const edge = [...main, ...turn, ...atlantic];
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
  const before = [main[0], [-77.31, 866.7]], after = [[-72.83, 866.7], ...main.slice(1)];
  for (const line of [before, after, turn, atlantic]) {
    banks(mass, borders, line, 0, [-1]);
    hotelGutter(mass, borders.at(-1).stations);
  }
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
