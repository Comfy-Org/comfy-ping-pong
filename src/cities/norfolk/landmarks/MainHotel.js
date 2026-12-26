// Main and Atlantic. The hotel, meeting wing and deck share party walls,
// but the tall slab follows Atlantic, not the angled back of the block.
import { FRONTAGE } from '../materials.js';
import { banks, panels } from '../props/WalkRuns.js';
import { around, face, lights } from './StreetFront.js';
import { roofSheets } from './parts.js';

const { lintel, precast, cornice, slate, bronze, recess, windows, officeGlass, sky, roofs } = FRONTAGE;
const terrace = 13.6;

function volume(mass, ring, base, top, tone, decks) {
  mass.block(ring, { base, top, tone, roof: roofs[1], edges: false, soffit: base > 0 });
  if (decks) roofSheets(decks, ring, top + 0.02, 0);
}

// Alternate fields of individual punched lights with paired, continuous
// blue spandrel bays. Keep the piers continuous through the floor lines.
function shaft(glass, f, shoulder) {
  const { length: w, point, band, panel } = f;
  const count = w > 35 ? 9 : 6, step = w / count;
  const rise = (shoulder - terrace) / 17;
  let pier = 0;
  for (let j = 0; j < count; j++) {
    const l = j * step, r = l + step;
    const paired = j === 2 || j === 3 || (count === 9 && (j === 5 || j === 6));
    const inset = paired ? 0.56 : 0.83;
    const a = l + inset, b = r - inset;
    band(pier, a, terrace, shoulder, 0.39, lintel);
    pier = b;
    panel(a, b, terrace, shoulder, paired ? slate : cornice, 0.03);
    for (let i = 0; i < 17; i++) {
      const y = terrace + i * rise;
      const head = y + rise - 0.36, sill = y + (paired ? 0.56 : 1.02);
      const tint = officeGlass[(j + Math.floor(i / 3)) % 4];
      glass.panel(point(a + 0.06), point(b - 0.06), sill, head, windows[(i + j) % 3], 0.072, paired ? tint : sky);
      if (!paired) panel(a, b, y, sill - 0.09, precast, 0.22);
    }
    panel((a + b) / 2 - 0.05, (a + b) / 2 + 0.05, terrace, shoulder, recess, 0.16);
  }
  band(pier, w, terrace, shoulder, 0.39, lintel);
  for (let i = 1; i <= 17; i++) {
    const y = terrace + i * rise;
    if (i % 3 === 0 || i === 17) band(-0.4, w + 0.4, y - 0.32, y, 0.52, lintel);
    else panel(0, w, y - 0.12, y, cornice, 0.41);
  }
}

function tower(mass, glass, decks, { rect }, top) {
  const shoulder = top - 9.4;
  const slab = rect(1.3, 44, -1.3, -29.2);
  volume(mass, slab, terrace, shoulder, precast);
  around(mass, slab, f => shaft(glass, f, shoulder));
  volume(mass, rect(0.72, 44.58, -0.72, -29.78), shoulder, shoulder + 0.52, cornice, decks);

  // High, off-centre service crown towards Main. Two receding shoulders
  // leave the long run of ballasted roof visible from across the river.
  const low = shoulder + 0.52;
  volume(mass, rect(2.2, 22, -3, -27.5), low, low + 2.6, precast, decks);
  const house = rect(3.4, 19.4, -4.7, -25.8);
  volume(mass, house, low + 2.6, top - 0.6, lintel);
  around(mass, house, ({ length: w, panel, band }) => {
    const mid = w / 2;
    for (const x of [mid - 2.55, mid + 2.55]) {
      panel(x - 2, x + 2, low + 2.6, top - 2.1, slate, 0.06);
      for (let j = -1; j <= 1; j++) band(x + j - 0.09, x + j + 0.09, low + 2.6, top - 2.1, 0.27, bronze);
    }
    band(-0.14, w + 0.14, top - 1, top - 0.6, 0.16, cornice);
  });
  volume(mass, rect(2.83, 19.97, -4.13, -26.37), top - 0.6, top, lintel, decks);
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

function podium(mass, glass, decks, ring, wing) {
  volume(mass, ring, 0, terrace, precast, decks);
  if (wing) {
    const main = face(mass, ring[5], ring[7]);
    arcade(glass, main);
    arcade(glass, face(mass, ring[2], ring[3]));
    // Set the raised hall back behind the parapet and below the tower.
    const hall = main.rect(6, 45, -6, -29);
    volume(mass, hall, terrace, terrace + 3.4, cornice);
    around(mass, hall, f => lights(glass, f, 0.65, f.length - 0.65, terrace + 0.52, terrace + 3.12,
      Math.round(f.length / 1.6), slate));
    volume(mass, main.rect(5.5, 45.5, -5.5, -29.5), terrace + 3.4, terrace + 3.92, lintel, decks);
  } else {
    arcade(glass, face(mass, ring[5], ring[6]), true);
    arcade(glass, face(mass, ring[6], ring[7]));
    arcade(glass, face(mass, ring[7], ring[8]));
    arcade(glass, face(mass, ring[8], ring[9]));
  }
}

// The river side is a separate garage. Bring the slab noses and piers
// forward of a shaded core, with two stair enclosures above deck level.
function garage(mass, glass, decks, { ring, top }) {
  // Exposed concrete, without the membrane used on the hotel roofs.
  volume(mass, ring, 0, top, slate);
  const front = face(mass, ring[5], ring[7]);
  // Leave cross aisles at both ends and a clear apron at each stair.
  for (const offset of [1, 12.6, 18, 29.6]) {
    for (let x = 8; x <= front.length - 8; x += 2.65) {
      if (offset === 1 && (x < 18 || x > front.length - 18)) continue;
      const stripe = front.rect(x, x + 0.11, -offset, -offset - 5);
      mass.loft(stripe, stripe, top, top + 0.025, lintel, { cap: true });
    }
  }
  front.band(0, front.length, top, top + 1, -35.5, precast, -35.9);
  for (const f of [front, face(mass, ring[0], ring[3]), face(mass, ring[9], ring[13])]) {
    const { length: w, band, panel } = f;
    const bays = Math.round(w / 7.6);
    for (let i = 0; i < 4; i++) {
      const y = (i + 1) * top / 4;
      panel(0, w, y - 2.8, y - 0.32, windows[2], 0.085, recess);
      band(0, w, y - 0.4, y + 0.88, 0.49, precast);
      band(0, w, y + 0.88, y + 1, 0.54, lintel);
    }
    for (let j = 0; j <= bays; j++) {
      const x = j * w / bays;
      band(Math.max(0, x - 0.46), Math.min(w, x + 0.46), 0, top + 1, 0.15, lintel);
    }
  }
  for (const x of [12, front.length - 12]) {
    const stair = front.rect(x - 4.5, x + 4.5, 0.64, -7);
    volume(mass, stair, 3.5, top + 3.6, cornice);
    lights(glass, face(mass, stair[0], stair[1]), 2, 7, 3.8, top + 2.7, 5, slate);
    volume(mass, front.rect(x - 4.8, x + 4.8, 1, -7.3), top + 3.6, top + 4.1, lintel, decks);
  }
}

export function mainHotel(mass, b, glass, decks) {
  const { id, ring, top } = b;
  if (id === 408470347 && ring.length === 11) {
    podium(mass, glass, decks, ring, false);
    tower(mass, glass, decks, face(mass, ring[6], ring[7]), top);
  } else if (id === 408470348 && ring.length === 13) {
    podium(mass, glass, decks, ring, true);
  } else if (id === 407402141 && ring.length === 16) {
    garage(mass, glass, decks, b);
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
  roadway.shape([[32.13, 836.15], ...turn]);
  brick.shape([...edge, [37, 899], [25.8, 850], [-8.6, 862.8], [-8, 866.6], [-79.3, 873]]);
  kerbs.ribbon(edge, 0.7, false);
  for (const line of [west, main, turn, atlantic]) banks(mass, borders, line, 0, [-1]);
  for (const pts of [
    [[-78.65, 869.48], [-61, 869.24], [-43, 867.08], [-30, 864.4], [-5.6, 858], [22, 848.5]],
    [[29.27, 848.9], [49.75, 901.3]],
  ]) {
    walks.ribbon(pts, 3.2, false);
    panels(downtown, pts, 3.2);
  }
}
