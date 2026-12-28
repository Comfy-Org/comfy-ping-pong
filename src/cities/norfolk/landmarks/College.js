import { PlaneGeometry } from 'three';
import { campusCore, campusFront } from './MonticelloCampus.js';
import { FRONTAGE } from '../materials.js';
import { around, brickFace, face, lights, shopWindows, windowBay } from './StreetFront.js';
import { roofSheets } from './parts.js';

const { lintel, cornice, precast, masonry, brick, roofs, slate, recess, silver, bronze } = FRONTAGE;

// A three-bay street end and an eight-bay return above the old store.
// Build the piers and spandrels outside a recessed backing so the sashes
// stay in shadow even when seen almost edge-on from the lamp walk.
function walkerRoof({ mass, brick: bricks }, north, length, width, base, glass, decks) {
  const top = base + 7.96, tone = masonry[2];
  const upper = north.rect(0, length, 0, -width);
  const core = north.rect(0.24, length - 0.24, -0.24, 0.24 - width);
  mass.block(core, { base, top, tone: recess, roof: roofs[1], edges: false });
  roofSheets(decks, core, top + 0.035, 0);
  around(mass, upper, ({ band, point, panel, length: w }, i) => {
    const n = i % 2 ? 3 : 8, pitch = w / n;
    const brickwork = (a, b, y, h) => {
      band(a, b, y, h, 0, tone, -0.26);
      brickFace(bricks, point(a), point(b), h, tone, y, { offset: a, rise: y - base });
    };
    const rows = [base + 0.76, base + 4.45], height = 2.43;
    brickwork(0, w, base, rows[0]);
    brickwork(0, w, rows[0] + height, rows[1]);
    brickwork(0, w, rows[1] + height, top);
    for (const y of rows) {
      for (let j = 0; j < n; j++) {
        const x = (j + 0.5) * pitch;
        brickwork(j ? x - pitch + 1.34 : 0, x - 1.34, y, y + height);
        brickwork(x - 0.13, x + 0.13, y, y + height);
        for (const centre of [x - 0.735, x + 0.735]) {
          const a = centre - 0.605, b = centre + 0.605;
          panel(a, b, y, y + height, bronze, -0.19);
          glass.panel(point(a + 0.07), point(b - 0.07), y + 0.06, y + height - 0.07,
            FRONTAGE.windows[j % 3], -0.17, FRONTAGE.officeGlass[(i + j) % 4]);
          panel(a, b, y + 1.19, y + 1.26, bronze, -0.13);
          band(a - 0.06, b + 0.06, y - 0.1, y, 0.1, brick[0], -0.21);
        }
      }
      brickwork(w - pitch / 2 + 1.34, w, y, y + height);
    }
    // Raised parapet panels wrap the corners. Carry the stone coping
    // over each step, with a continuous corbel course underneath.
    band(-0.09, w + 0.09, top - 0.5, top - 0.38, 0.09, brick[0]);
    for (let j = 0; j < n * 9; j++) {
      const t = (j + 0.5) * pitch / 9;
      band(t - 0.15, t + 0.15, top - 0.38, top - 0.19, 0.16, brick[0]);
    }
    band(-0.21, w + 0.21, top - 0.19, top - 0.08, 0.21, cornice);
    band(-0.27, w + 0.27, top - 0.08, top + 0.04, 0.27, brick[0]);
    function parapet(a, b, rise) {
      band(a, b, top, top + rise, 0, tone, -0.4);
      brickFace(bricks, point(a), point(b), top + rise, tone, top, { offset: a });
      band(a, b, top + rise, top + rise + 0.11, 0.09, brick[0], -0.48);
      band(a, b, top + rise + 0.11, top + rise + 0.16, 0.13, precast, -0.51);
    }
    for (let j = 0; j < n; j++) {
      const x = j * pitch;
      const rise = !j || j === n - 1 ? 0.91 : 0.64;
      parapet(x, x + pitch * 0.19, rise);
      parapet(x + pitch * 0.19, x + pitch * 0.81, 0.48);
      parapet(x + pitch * 0.81, x + pitch, rise);
    }
  });
}

// The old store and theatre share tall metal-framed lights. Span the
// whole opening with one reflection, then set the bars in front of it.
export function campusDisplay({ glass }, wall, low, high, count, tone, bars) {
  const { point, band, length: w } = wall;
  const [x, z] = point(w / 2, 0.04);
  const [a, b] = point(0), [u, v] = point(w);
  glass.add(new PlaneGeometry(w, high - low), x, (low + high) / 2, z, Math.atan2(v - b, a - u));
  for (let j = 0; j <= count; j++) {
    const t = w * j / count;
    band(t - 0.036, t + 0.036, low, high, 0.114, tone, -0.02);
  }
  for (const y of [low, ...bars, high - 0.07]) band(0, w, y, y + 0.07, 0.122, tone, 0.018);
}

// The building shells, glazing and promenade flags all meet at these
// door lines. Each frontage is measured from the first mapped vertex.
export const walkerDoor = { id: 408722005, end: 1, inset: 1.67, half: 1.78 };
export const roperDoor = { id: 408722003, end: 2, inset: 1.46, half: 2.31 };
const SHOWCASE = 0.48;

// Wrap the low display plinth and the transoms around the corner.
// The paired doors sit a full return behind the two angled sidelights.
function walkerDisplay(granby, f, left, right, entry, blind, corner) {
  const { mass } = granby;
  const { band, point } = f;
  const a = left + (corner === 1 ? SHOWCASE : 0.18), b = right - (corner === -1 ? SHOWCASE : 0.18);
  for (const t of [left, right - 0.18]) {
    band(t, t + 0.18, 0, 4.86, 0.07, precast, -SHOWCASE);
    band(t, t + 0.18, 0, 0.35, 0.12, cornice, -SHOWCASE);
  }
  const pane = (l, r, depth) => face(mass, point(l, depth), point(r, depth));
  if (entry) {
    const x = (left + right) / 2;
    const { half, inset } = walkerDoor;
    const door = pane(x - half, x + half, -inset);
    campusDisplay(granby, door, 0.02, 3.08, 4, silver, [2.38]);
    door.band(0, door.length, 0, 0.19, 0.14, bronze);
    for (const side of [-1, 1]) {
      const ends = [point(side < 0 ? a : b, -SHOWCASE), point(x + side * half, -inset)];
      if (side > 0) ends.reverse();
      campusDisplay(granby, face(mass, ...ends), 0.03, 3.08, 1, silver, [2.38]);
      const centre = half + side * half / 2;
      door.band(centre - 0.59, centre + 0.59, 0.96, 1.04, 0.21, silver, 0.08);
    }
    door.band(0, door.length, 0, 0.018, 0.21, cornice, -0.02);
    band(a, b, 3.08, 3.29, 0.08, bronze, -inset);
    campusDisplay(granby, pane(a, b, -SHOWCASE), 3.29, 4.84, 4, silver, [4.04]);
  } else {
    band(a, b, 0, 0.45, 0.04, cornice, -SHOWCASE);
    band(a, b, 0.45, 0.53, 0.11, precast, -SHOWCASE);
    if (blind) {
      for (let i = 0; i < 4; i++) {
        band(a, b, 0.53 + i * 1.08, 1.59 + i * 1.08, -0.32, precast, -SHOWCASE);
      }
    } else {
      campusDisplay(granby, pane(a, b, -SHOWCASE), 0.52, 4.84, 4, silver, [1.58, 2.66, 3.74]);
    }
  }

  // Two rows of burnt-orange relief panels turn the projecting fascia.
  band(left, right, 4.84, 6.34, 0.22, masonry[2], -SHOWCASE);
  const span = (right - left) / 6;
  for (let j = 0; j < 6; j++) {
    const t = left + j * span;
    for (const [low, high, depth] of [[4.89, 5.27, 0.31], [5.3, 6.31, 0.27]]) {
      band(t + 0.012, t + span - 0.012, low, high, depth, FRONTAGE.awnings[3], 0.21);
    }
  }
}

export function walker(granby, { ring, top }, glass, decks) {
  const { mass, brick: bricks } = granby;
  const tone = masonry[1];
  const core = campusCore(mass, ring, 2);
  const west = face(mass, ring[0], ring[1]), north = face(mass, ring[1], ring[2]);
  const width = west.length * 3 / 5, length = north.length * 8 / 12;
  // Set the whole shop base back, including the turn. Keep the
  // footprint used by the walk and the adjoining walls unchanged.
  const { half, inset } = walkerDoor;
  const mid = west.length / 2, jamb = west.length / 10 - 0.18;
  const turn = north.length / 4;
  // The corner post fills the junction of the recessed display walls.
  north.band(0, SHOWCASE, 0, 4.8, 0, precast, -SHOWCASE);
  north.band(-0.31, 0, 4.89, 6.32, 0.31, FRONTAGE.awnings[3], 0);
  north.band(-0.34, 0, 4.77, 4.89, 0.34, bronze);
  north.band(-0.37, 0, 6.32, 6.5, 0.37, brick[0]);
  const ground = [west.point(0, -SHOWCASE), west.point(mid - jamb, -SHOWCASE),
    west.point(mid - half, -inset), west.point(mid + half, -inset),
    west.point(mid + jamb, -SHOWCASE), north.point(SHOWCASE, -SHOWCASE),
    north.point(turn, -SHOWCASE), north.point(turn), ...core.slice(2)];
  mass.block(ground, { top: 4.84, tone: recess, edges: false });
  const upper = [west.point(0, -0.32), north.point(0.32, -0.32),
    north.point(turn, -0.32), north.point(turn), ...core.slice(2)];
  mass.block(upper, { base: 4.84, top, tone, roof: roofs[2], edges: false, soffit: true });
  roofSheets(decks, upper, top + 0.035, 1, 1.09);
  walkerRoof(granby, north, length, width, top, glass, decks);
  for (const f of [west, north]) {
    const { band, panel, point, length: w } = f;
    const n = f === west ? 5 : 12, pitch = w / n;
    const a = f === west ? w - width : 0, b = f === west ? w : length;
    const shopEnd = f === west ? w : turn;
    const brickwork = (u, v, y, head) => {
      band(u, v, y, head, 0, tone, -0.34);
      brickFace(bricks, point(u), point(v), head, tone, y, { offset: u, rise: y });
    };
    brickwork(0, shopEnd, 6.32, 6.96);
    brickwork(0, shopEnd, 9.66, top);
    if (f === north) brickFace(bricks, point(turn), point(w), top, tone);

    // Projecting cream belt under the tall block, then a lower coping
    // around the exposed L-shaped deck behind it.
    band(a - 0.23, b + 0.23, top - 0.63, top - 0.46, 0.23, precast);
    band(a - 0.35, b + 0.35, top - 0.46, top - 0.16, 0.35, brick[0]);
    band(a - 0.52, b + 0.52, top - 0.16, top, 0.52, lintel);
    const l = f === west ? 0 : b, r = f === west ? a : w;
    // Continue the stepped coping down to the exposed shoulder roof.
    for (const [u, v, rise] of [[l, l + 0.61, 0.87], [l + 0.61, r - 0.61, 0.55], [r - 0.61, r, 0.87]]) {
      brickwork(u, v, top, top + rise);
      band(u, v, top + rise, top + rise + 0.14, 0.14, precast, -0.46);
    }
    band(0, shopEnd, 4.77, 4.89, 0.34, bronze, -SHOWCASE);
    band(0, w, 6.32, 6.5, 0.37, brick[0], -0.34);
    for (let j = 0; j < n; j++) {
      const x = (j + 0.5) * pitch, left = j * pitch, right = left + pitch;
      if (f === west || j < 3) {
        const corner = f === north && j === 0 ? 1 : f === west && j === n - 1 ? -1 : 0;
        walkerDisplay(granby, f, left, right, f === west && j === 2, f === north && j === 2, corner);
        // Recess the paired sashes into the full thickness of the brick.
        brickwork(left, x - 1.34, 6.96, 9.66);
        brickwork(x - 0.13, x + 0.13, 6.96, 9.66);
        brickwork(x + 1.34, right, 6.96, 9.66);
        const wall = face(mass, point(x - 1.34, -0.3), point(x + 1.34, -0.3));
        for (const t of [0, 1.47]) {
          lights(glass, wall, t, t + 1.21, 6.96, 9.66, 1, bronze, j);
          wall.band(t, t + 1.21, 8.28, 8.36, 0.12, bronze);
        }
        band(x - 1.42, x + 1.42, 6.82, 6.96, 0.12, brick[0], -0.32);
        continue;
      }
      band(left, right, 0, 0.49, 0.09, cornice);
      lights(glass, f, x - 1.04, x + 1.04, 0.79, 4.46, 2, bronze, j);
      for (const y of [1.98, 3.2]) panel(x - 1.04, x + 1.04, y, y + 0.085, silver, 0.11);
      band(x - 1.14, x + 1.14, 0.64, 0.79, 0.17, cornice);
      for (const t of [x - 0.735, x + 0.735]) {
        lights(glass, f, t - 0.605, t + 0.605, 6.96, 9.66, 1, bronze, j);
        panel(t - 0.605, t + 0.605, 8.28, 8.36, bronze, 0.11);
        band(t - 0.66, t + 0.66, 6.84, 6.96, 0.17, brick[0]);
      }
    }
  }
  campusFront(granby, glass, face(mass, ring[2], ring[3]), top, false);
}

// The gallery hangs one storey lower at the east end. Follow the
// court's radial paving, then continue tangentially over the lobby.
function gallery(mass, glass, ring) {
  const bend = 18, bays = 32;
  const arc = Math.atan2(ring[2][0] + 125.7, 420.6 - ring[2][1]);
  const at = (i, d = 0) => {
    if (i > bend) {
      const t = (i - bend) * 1.4;
      return [-125.7 - t, 397.16 + d + 0.015 * t];
    }
    const a = arc * (1 - i / bend), r = 23.44 - d;
    return [-125.7 + r * Math.sin(a), 420.6 - r * Math.cos(a)];
  };
  const slab = (a, b, y, top, d, tone) => {
    const row = depth => Array.from({ length: b - a + 1 }, (_, i) => at(a + i, depth));
    mass.block([...row(d), ...row(-3.1).reverse()], { base: y, top, tone, edges: false, soffit: true });
  };
  const split = 5;
  for (const [a, b, y] of [[0, split, 4.86], [split, bays, 10.24]]) {
    slab(a, b, y - 0.22, y, 0.08, bronze);
    slab(a, b, y, 18.08, 0, slate);
  }
  slab(0, bays, 18.08, 18.25, 0.12, silver);

  // Blue spandrels hide the slab edges. Carry the brighter vision
  // glass and narrower transoms around the exposed returns as well.
  function curtain(a, b, full) {
    const { band, length: w } = face(mass, a, b);
    const bottom = full ? 4.86 : 10.24;
    const rail = y => band(0, w, y - 0.033, y + 0.033, 0.097, silver);
    const pane = (y, h, low, high) => glass.panel(a, b, y, h, low, 0.051, high);
    if (full) {
      pane(bottom, 6.12, FRONTAGE.lancet, FRONTAGE.patina);
      pane(6.12, 10.24, FRONTAGE.officeGlass[0], FRONTAGE.sky);
      for (const y of [6.12, 7.21, 8.64]) rail(y);
    }
    pane(10.24, 11.54, FRONTAGE.patina, FRONTAGE.sky);
    pane(11.54, 16.69, FRONTAGE.officeGlass[0], FRONTAGE.sky);
    pane(16.69, 18.08, FRONTAGE.lancet, FRONTAGE.sky);
    for (const y of [10.24, 11.54, 12.81, 14.13, 15.42, 16.69]) rail(y);
    band(-0.041, 0.041, bottom, 18.09, 0.147, silver, -0.04);
  }
  for (let i = 0; i < bays; i++) {
    curtain(at(i), at(i + 1), i < split);
    // Each projecting sun screen has its own open ends and two
    // outriggers. Narrow the screens along the straight run.
    if (i % 2 === 0) {
      const width = i < bend ? 1.86 : 1.74;
      for (let j = 0; j < 6; j++) {
        const d = 0.27 + j * 0.29;
        const blade = face(mass, at(i + 0.04, d), at(i + width, d));
        blade.band(0, blade.length, 15.89, 15.97, 0.16, precast);
      }
      for (const j of [i + 0.09, i + width - 0.05]) {
        const arm = face(mass, at(j), at(j, 1.98));
        arm.band(0, arm.length, 15.72, 15.91, 0.06, silver, -0.06);
      }
    }
  }
  curtain(at(0, -1.48), at(0), true);
  curtain(at(split), at(split, -2.2), true);
  curtain(at(bays), at(bays, -1.65), false);

  // One brick bay spans three curtain lights. Set the top storey back
  // from the glass and carry its tangent all the way to the west pier.
  const inset = 23.44 - Math.hypot(ring[2][0] + 125.7, 420.6 - ring[2][1]);
  return Array.from({ length: bend / 3 }, (_, i) => at((i + 1) * 3, inset));
}

// Set the two-storey vestibule back into the brick wing. Its outer
// frame carries the overhang without putting posts in the through walk.
function lobby(mass, glass, wall) {
  const { point, band, length: w } = wall;
  const { lancet, officeGlass, sky } = FRONTAGE;
  const inner = face(mass, point(10, -1.12), point(20.4, -1.12));
  const grid = (f, n, doors) => {
    const step = f.length / n;
    for (let i = 0; i < n; i++) {
      const a = step * i, b = a + step;
      const entry = doors && i >= 2 && i < 6;
      const pane = (y, h, tint) => glass.panel(f.point(a), f.point(b), y, h, tint, 0.046, sky);
      pane(0.07, 2.78, entry ? recess : officeGlass[0]);
      pane(2.78, 4.28, lancet);
      pane(4.28, 5.42, slate);
      pane(5.42, 10.04, officeGlass[1]);
      f.band(a - 0.048, a + 0.048, 0, 10.04, 0.15, silver);
      if (entry) f.band(b - 0.19, b - 0.13, 0.82, 1.55, 0.18, silver);
    }
    for (const y of [2.78, 4.28, 5.42, 7.04, 8.71]) f.band(0, f.length, y, y + 0.08, 0.14, silver);
  };
  grid(inner, 8, true);
  grid(face(mass, point(10), point(10, -1.12)), 1, false);
  grid(face(mass, point(20.4, -1.12), point(20.4)), 1, false);
  band(10, 20.4, 10, 10.4, 0, slate, -1.14);
  for (const t of [10, 17.12, 20.4]) {
    band(t - 0.12, t + 0.12, 0, 10.29, 0.21, cornice, -0.22);
    band(t - 0.12, t + 0.12, 4.2, 4.47, 1.51, cornice, -1.12);
    band(t - 0.12, t + 0.12, 4.47, 10.26, 1.51, cornice, 1.29);
  }
  for (const y of [4.2, 9.71]) band(10, 20.4, y, y + 0.25, 1.51, cornice, 1.24);
  for (let i = 0; i < 13; i++) {
    const t = 10.32 + i * 0.54;
    band(t, t + 0.08, 4.41, 9.74, 1.47, silver, 1.09);
  }
  band(11.94, 18.48, 3.25, 3.47, 2.58, bronze, -1.12);
  band(11.86, 18.56, 3.47, 3.54, 2.68, precast, -1.12);
  for (const [a, b, count] of [[0, 10, 4], [20.4, w, 1]]) {
    band(a, b, 0, 10.1, 0.046, cornice);
    const f = face(mass, point(a, 0.06), point(b, 0.06));
    for (let j = 0; j < count; j++) {
      const t = j * (b - a) / count, end = (j + 1) * (b - a) / count;
      lights(glass, f, t + 0.16, end - 0.16, 0.34, 4.35, 2, silver, j);
      lights(glass, f, t + 0.16, end - 0.16, 5.52, 8.89, 2, silver, j);
      for (const y of [3.02, 7.98]) f.panel(t, end, y, y + 0.08, silver, 0.12);
      f.band(t, t + 0.22, 0, 10, 0.23, precast);
    }
  }
}

// Leave the surveyed corners in place. The back of the loading recess
// also closes the wall behind the sashes, right up to the coping.
const studentBacking = -1.64;
function studentFront(mass, bricks, { glass, decks, formwork }, wall, top, tone) {
  const { length: w, band, point, rect } = wall;
  const inset = (a, b, d) => face(mass, point(a, d), point(b, d));

  // Large precast panels on a darker plinth, interrupted by a deep
  // service opening and the splayed jambs of the pedestrian entrance.
  for (const [l, r, base, head] of [[0, 1.04, 0, 4.21], [6.94, 10.61, 0, 4.21],
    [16.58, w, 0, 4.21], [0, w, 4.21, 5.13]]) {
    band(l, r, base, head, 0.1, cornice, studentBacking);
    if (!base) band(l, r, 0, 0.4, 0.19, precast);
    const n = Math.ceil((r - l) / 2.15);
    for (let i = 0; i < n; i++) {
      const a = l + i * (r - l) / n + 0.016, b = l + (i + 1) * (r - l) / n - 0.016;
      const low = base || 0.43;
      band(a, b, low, head - 0.03, 0.15, precast, 0.09);
      brickFace(formwork, point(a, 0.15), point(b, 0.15), head - 0.03,
        FRONTAGE.exchangeStone, low, { offset: a, rise: low, scale: 3 });
    }
  }
  band(0, w, 5.13, 5.39, 0.42, lintel, studentBacking);
  for (const t of [1.04, 6.55]) band(t, t + 0.39, 0, 4.21, 0.08, lintel, studentBacking);
  band(1.43, 6.55, 3.84, 4.21, 0.08, lintel, studentBacking);
  // Return the frame to the shutter so the opening reads from the tracks.
  for (const x of [1.43, 6.43]) band(x, x + 0.12, 0, 3.84, -0.06, slate, studentBacking);
  const shutter = inset(1.43, 6.55, studentBacking);
  shutter.panel(0, shutter.length, 0, 3.84, recess, 0.03);
  for (let i = 0; i < 12; i++) {
    const y = i * 0.31;
    shutter.panel(0.12, shutter.length - 0.12, y, y + 0.29, slate, 0.06, cornice);
  }
  for (const [a, b, d] of [[10.61, 11.18, 0.35], [16.01, 16.58, -0.35]]) {
    mass.block([point(a, 0.09), point(b, 0.09), point(b + Math.max(0, d), -1.35),
      point(a + Math.min(0, d), -1.35)],
      { top: 4.21, tone: lintel, edges: false });
  }
  const entry = inset(10.96, 16.23, -1.33);
  entry.band(0, entry.length, 0, 4.21, 0, slate, -0.32);
  lights(glass, entry, 0, entry.length, 0, 4.21, 4, slate);
  for (const y of [0, 2.39, 3.04]) entry.band(0, entry.length, y, y + 0.14, 0.13, bronze);
  for (const s of [-1, 1]) {
    const t = entry.length / 2 + s * 0.14;
    entry.band(t - 0.03, t + 0.03, 0.83, 1.62, 0.21, silver, 0.08);
  }
  // Thin folded canopy, suspended above the through walk.
  band(10.25, 16.94, 2.95, 3.07, 2.14, slate, -1.33);
  band(10.16, 17.03, 3.07, 3.21, 2.23, silver, -1.33);
  for (const x of [10.85, 16.34]) {
    mass.loft(rect(x - 0.04, x + 0.04, 1.94, 1.81), rect(x - 0.04, x + 0.04, 0.32, 0.19),
      3.21, 4.72, silver);
  }

  // The stair slot spans two storeys without an intervening brick
  // spandrel. Keep the bond in phase across all the window reveals.
  const course = (a, b, low, high, d) => {
    band(a, b, low, high, d, tone, studentBacking);
    brickFace(bricks, point(a, d), point(b, d), high, tone, low, { offset: a, rise: low });
  };
  const split = 18.56;
  const bays = Array.from({ length: 4 }, (_, i) => 2.77 + i * 4.48);
  function bank(l, r, depth, centres, rows) {
    let base = 5.39;
    for (const [low, high, span, divisions] of rows) {
      course(l, r, base, low, depth);
      let last = l;
      for (const x of centres) {
        const a = x - span / 2, b = x + span / 2;
        course(last, a, low, high, depth);
        const sash = inset(a, b, depth - 0.43);
        lights(glass, sash, 0, span, low, high, 3, silver, Math.floor(x + low));
        for (let i = 1; i < divisions; i++) {
          const y = low + (high - low) * i / divisions;
          sash.panel(0, span, y - 0.037, y + 0.037, silver, 0.1);
        }
        band(a - 0.06, b + 0.06, low - 0.11, low, depth + 0.12, lintel, depth - 0.44);
        last = b;
      }
      course(last, r, low, high, depth);
      base = high;
    }
    course(l, r, base, top - 0.58, depth);
  }
  bank(0, split, 0.14, bays, [[6.26, 8.58, 2.78, 2], [9.94, 12.26, 2.78, 2],
    [13.25, 17.18, 2.54, 4], [18.78, 20.96, 2.78, 2]]);
  bank(split, w, 0.24, [w - 2.47], [[9.94, 17.18, 1.82, 7], [18.78, 20.96, 1.82, 2]]);
  band(0, w, 17.81, 18.19, 0.35, lintel);
  band(0, w, top - 0.58, top - 0.15, 0.38, lintel, studentBacking);
  band(-0.25, w + 0.25, top - 0.15, top + 0.33, 0.54, precast, studentBacking);
  band(-0.29, w + 0.29, top + 0.33, top + 0.48, 0.61, silver, studentBacking);

  // A tall silver enclosure spans the four window bays. Its north
  // cheek rises separately, with a dark break at the change of height.
  // Keep the louvres back on the return toward the court.
  const cap = top + 3.64, step = 3.68;
  const screen = [point(step, -0.32), point(split, -0.32), point(split, -4.65),
    point(w - 0.85, -4.65), point(w - 0.85, -10), point(step, -10)];
  const end = rect(0.46, step - 0.34, -0.32, -10);
  band(step - 0.34, step, top, cap - 0.12, -0.81, recess, -9.94);
  for (const footprint of [end, screen]) {
    const h = footprint === end ? cap - 0.36 : cap;
    mass.block(footprint, { base: top, top: h, tone: slate, roof: roofs[1], edges: false });
    roofSheets(decks, footprint, h + 0.04, 0);
    around(mass, footprint, ({ length, band, panel }, side) => {
      if (footprint === screen && side >= 1 && side <= 3) {
        for (let i = 0; i < 11; i++) {
          const y = top + 0.26 + i * 0.29;
          panel(0, length, y, y + 0.21, cornice, 0.04, silver);
        }
      } else {
        const count = Math.ceil(length / 1.15);
        for (let i = 0; i < count; i++) {
          const x = i * length / count;
          panel(x, x + length / count - 0.025, top + 0.22, h, silver, 0.04, lintel);
        }
      }
      band(0, length, h - 0.14, h, 0.16, silver, -0.18);
    });
  }
}

// The Granby wing has tall steel sash just below the belt course
// and shorter lights above. Return the brick into the openings and
// keep the running bond in register through the piers and spandrels.
function studentBays(bricks, glass, wall, tone, base, top, rows) {
  const { length, point, band, panel } = wall;
  const count = Math.round(length / 4.05), pitch = length / count;
  const margin = (pitch - Math.min(2.31, pitch * 0.58)) / 2;
  const bond = (l, r, y, h) => {
    band(l, r, y, h, 0.24, tone);
    brickFace(bricks, point(l, 0.24), point(r, 0.24), h, tone, y, { offset: l, rise: y });
  };
  let last = base;
  for (const [low, high, divisions] of rows) {
    bond(0, length, last, low);
    for (let j = 0; j < count; j++) {
      const a = j * pitch + margin, b = (j + 1) * pitch - margin;
      bond(j ? a - margin * 2 : 0, a, low, high);
      lights(glass, wall, a, b, low, high, 3, silver, j);
      for (let i = 1; i < divisions; i++) {
        const y = low + i * (high - low) / divisions;
        panel(a, b, y - 0.036, y + 0.036, silver, 0.093);
      }
      band(a - 0.06, b + 0.06, low - 0.09, low, 0.31, precast);
    }
    bond(length - margin, length, low, high);
    last = high;
  }
  bond(0, length, last, top);
}

// Join both edges of the limestone courses at the bisector of each
// turn. The coping follows the bow without overlapping rectangular caps.
function courtCornice(mass, front, top, tone) {
  const normals = front.slice(1).map(([x, z], i) => {
    const [u, v] = front[i], w = Math.hypot(x - u, z - v);
    return [(z - v) / w, (u - x) / w];
  });
  const line = depth => front.map(([x, z], i) => {
    const [a, b] = normals[Math.max(0, i - 1)], [c, d] = normals[i] || normals.at(-1);
    const k = depth / (1 + a * c + b * d);
    return [x + k * (a + c), z + k * (b + d)];
  });
  const course = (base, high, out, material, back = -0.35) => {
    mass.block([...line(out), ...line(back).reverse()], { base, top: high, tone: material, soffit: true, edges: false });
  };
  course(17.81, 18.19, 0.39, lintel);
  course(top - 0.74, top - 0.58, 0.34, cornice);
  course(top - 0.58, top + 0.32, 0.45, lintel);
  course(top + 0.32, top + 0.48, 0.56, precast, -0.46);
  // Close the projecting brickwork at convex corners.
  const outer = line(0.24);
  for (let i = 1; i < front.length - 1; i++) {
    const [x, z] = front[i], [a, b] = normals[i - 1], [c, d] = normals[i];
    if (a * d <= b * c) continue;
    const corner = [front[i], [x + a * 0.24, z + b * 0.24], outer[i], [x + c * 0.24, z + d * 0.24]];
    mass.block(corner, { base: 4.72, top: top - 0.74, tone, edges: false });
  }
}

export function studentCenter(mass, bricks, { ring }, surfaces) {
  const { glass, decks } = surfaces;
  const top = 22.1, tone = masonry[0];
  const courtWall = face(mass, ring[8], ring[9]);
  const lower = [...ring.slice(0, 9), courtWall.point(10), courtWall.point(10, -1.12),
    courtWall.point(20.4, -1.12), courtWall.point(20.4), ...ring.slice(9)];
  const bow = gallery(mass, glass, ring);
  const front = [ring[1], ring[2], ...bow, ...ring.slice(9, 13)];
  const upper = [ring[0], ...front, ...ring.slice(13)];
  const east = face(mass, ring[0], ring[1]);
  for (const outline of [lower, upper]) {
    outline.splice(1, 0, east.point(0.48), east.point(0.48, studentBacking),
      east.point(east.length - 0.48, studentBacking), east.point(east.length - 0.48));
  }
  mass.block(lower, { top: 18.08, tone, edges: false });
  mass.block(upper, { base: 18.08, top, tone, roof: roofs[0], edges: false, soffit: true });
  roofSheets(decks, upper, top + 0.036, 0);
  lobby(mass, glass, courtWall);
  courtCornice(mass, front, top, tone);
  for (let j = 1; j < front.length; j++) {
    const wall = face(mass, front[j - 1], front[j]);
    studentBays(bricks, glass, wall, tone, 18.19, top - 0.74, [[18.78, 20.96, 2]]);
  }
  around(mass, ring, (wall, i) => {
    const { length: w, point, band } = wall;
    if (i === 0) return studentFront(mass, bricks, surfaces, wall, top, tone);
    if (w < 1.2) return;
    const arc = i >= 2 && i <= 6;
    const entry = i === 8;
    if (arc) {
      const count = Math.max(1, Math.round(w / 3.12));
      const pitch = w / count;
      band(0, w, 0, 10.31, 0.065, precast);
      for (let j = 0; j < count; j++) {
        const a = j * pitch + 0.19, b = (j + 1) * pitch - 0.19;
        const inset = face(mass, point(a, 0.07), point(b, 0.07));
        lights(glass, inset, 0, b - a, 0.35, 4.41, 3, slate, j);
        inset.panel(0, b - a, 3.12, 3.25, silver, 0.09);
        lights(glass, inset, 0, b - a, 5.34, 8.86, 3, slate, j + 2);
        inset.panel(0, b - a, 7.8, 7.9, silver, 0.09);
        band(a - 0.38, a, 0, 10.22, 0.26, precast);
      }
      band(0, w, 4.48, 4.81, 0.31, lintel);
      band(0, w, 9.71, 10.31, 0.33, cornice);
    } else if (entry) {
      // The gallery leaves the last brick bay visible over the portal.
      brickFace(bricks, point(19.6), point(w), 18.34, tone, 10.18);
      for (const y of [10.89, 14.75]) lights(glass, wall, 20.38, 22.64, y, y + 2.87, 2, silver);
    } else {
      band(0, w, 0, 4.51, 0.045, precast);
      band(0, w, 4.51, 4.78, 0.24, lintel);
    }
    if (arc || entry) return;
    const n = Math.max(1, Math.round(w / 4.05)), dx = w / n;
    for (let j = 0; j < n; j++) {
      const x = dx * (j + 0.5);
      if (i >= 9 && i <= 11) {
        const a = x - dx * 0.35, b = x + dx * 0.35;
        lights(glass, wall, a, b, 0.47, 4.18, 3, bronze, j);
        for (const y of [2.92, 3.53]) band(a, b, y, y + 0.07, 0.12, silver);
        band(a - 0.09, b + 0.09, 0.33, 0.47, 0.21, lintel);
        band(x - dx / 2, a - 0.09, 0, 4.51, 0.18, precast);
      } else {
        shopWindows(wall, x, dx - 0.65, false);
      }
    }
    if (i <= 11) {
      studentBays(bricks, glass, wall, tone, 4.78, 17.81,
        [[5.54, 8.16, 2], [9.93, 12.18, 2], [13.25, 17.18, 4]]);
      return;
    }
    brickFace(bricks, point(0), point(w), top, tone, 4.78);
    for (let j = 0; j < n; j++) {
      const x = dx * (j + 0.5);
      for (let k = 0; k < 3; k++) windowBay(wall, x, 2.28, 5.52 + k * 4.08, 2.6, k + j);
      windowBay(wall, x, 2.29, 18.42, 2.39, j);
    }
    band(0, w, top - 0.53, top + 0.38, 0.19, cornice, -0.34);
    band(-0.09, w + 0.09, top + 0.38, top + 0.51, 0.27, precast, -0.41);
    band(0, w, 17.81, 18.19, 0.21, lintel);
  });
  // The silver screen steps up at the end of the curve. Clip its
  // court corner along the bow, leaving a strip of roof at the eave.
  const plant = east.rect(2.1, 10.5, -10.12, -25);
  const tower = [east.point(10.5, -10.12), east.point(18.13, -10.12),
    east.point(18.13, -12.6), east.point(14.32, -18.4), east.point(10.5, -18.4)];
  for (const [foot, height] of [[plant, 2.46], [tower, 4.75]]) {
    const cap = top + height;
    mass.block(foot, { base: top, top: cap, tone: slate, roof: roofs[1], edges: false });
    roofSheets(decks, foot, cap + 0.035, 1);
    around(mass, foot, ({ panel, length, band }) => {
      if (foot === plant) {
        for (let i = 0; i < 8; i++) {
          const y = top + 0.16 + 0.27 * i;
          panel(0, length, y, y + 0.21, silver, 0.04);
        }
      } else {
        const n = Math.round(length / 0.57);
        for (let i = 0; i < n; i++) {
          panel(i * length / n, (i + 1) * length / n - 0.026, top + 0.15, cap - 0.12, cornice, 0.052, silver);
        }
      }
      band(-0.07, length + 0.07, cap - 0.14, cap + 0.09, 0.12, silver, -0.22);
    });
  }
}
