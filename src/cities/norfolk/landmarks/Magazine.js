import { FRONTAGE } from '../materials.js';
import { boulevardBay, boulevardEnd, loggias, parkingEdge } from './MuseumFront.js';
import { doors } from './NorthTrim.js';
import { around, brickFace, face, lights, sash } from './StreetFront.js';

const { awnings, exchangeStone, lintel, masonry, officeGlass, paint, precast, recess, roofs, silver, slate } = FRONTAGE;

// Museum Apartments. The long elevations alternate projecting pairs
// of flats with open loggias, all carried on the red parking piers.
function apartments(mass, glass, wall, reverse) {
  const { length: w, point, band } = wall;
  const bay = w / 9;
  const colours = [awnings[1], awnings[3], officeGlass[0]];
  for (let i = 0; i < 9; i++) {
    const a = i * bay, b = a + bay, x = (a + b) / 2;
    // Count from the boulevard on both returns, stopping before
    // the rear half of the building towards the next block.
    const index = reverse ? 8 - i : i, near = index < 4;
    band(x - 0.29, x + 0.29, 0, 3.12, -0.21, paint[3], -0.88);
    if (near) parkingEdge(mass, wall, a, b, index === 0);
    if (i % 2 === 0) {
      band(a, b, 3.32, 13.82, 0, exchangeStone, -1.62);
      band(a, b, 13.82, 13.97, 0.08, silver, -1.65);
      if (near) {
        boulevardBay(glass, wall, a, b, i);
        continue;
      }
      for (let j = 0; j < 3; j++) {
        const y = 4.03 + 3.36 * j;
        for (const u of [x - 1.91, x + 1.91]) sash(glass, wall, u, 1.73, y, y + 1.79, i + j);
      }
      continue;
    }
    if (near) {
      loggias(mass, glass, wall, a, b, i);
      continue;
    }
    const back = face(mass, point(a, -1.51), point(b, -1.51));
    for (let j = 0; j < 3; j++) {
      const y = 3.32 + 3.36 * j;
      back.panel(0, bay, y, y + 3.33, precast, 0.02);
      back.panel(bay / 2 - 0.56, bay / 2 + 0.56, y, y + 3.33, colours[(i + j) % 3], 0.03);
      for (const l of [0.32, bay / 2 + 0.77]) {
        lights(glass, back, l, l + 2.75, y + 0.05, y + 2.43, 2, lintel, i + j);
      }
      if (j) band(a, b, y - 0.2, y, 0.08, paint[0], -1.55);
      band(a, b, y + 1, y + 1.075, 0.05, lintel, -0.05);
      for (let k = 1; k < 24; k++) {
        const u = a + k * bay / 24;
        wall.panel(u - 0.022, u + 0.022, y, y + 1, lintel, 0.01);
      }
    }
  }
}

export function museumApartments({ mass }, { ring }, glass) {
  const f = face(mass, ring[0], ring[1]);
  const { length: w, rect, band } = f;
  const d = Math.hypot(ring[2][0] - ring[1][0], ring[2][1] - ring[1][1]);
  band(0, w, 0, 3.12, -4.8, recess, 4.8 - d);
  band(0, w, 3.12, 3.32, 0, slate, -d);
  const court = rect(14, w - 14, -8.6, 8.6 - d);
  const wings = rect(0, w, -1.51, 1.51 - d);
  mass.block(wings, { base: 3.32, top: 13.48, tone: exchangeStone, roof: roofs[1], holes: [court.slice().reverse()], edges: false });
  around(mass, court, ({ band, length }) => band(0, length, 13.48, 13.85, 0.22, silver));
  around(mass, wings, ({ band, length }) => band(0, length, 13.48, 13.87, 0, exchangeStone, -0.29));
  around(mass, rect(0, w, 0, -d), (wall, i) => {
    if (i % 2 === 0) return apartments(mass, glass, wall, i === 2);
    if (i === 3) return boulevardEnd(mass, glass, wall);
    wall.band(3.22, d - 3.22, 0, 3.12, 0, paint[0], -3);
    lights(glass, wall, d / 2 - 2.6, d / 2 + 2.6, 0.09, 2.84, 5, slate);
    for (const x of [5.5, d - 5.5]) {
      for (let j = 0; j < 3; j++) sash(glass, wall, x, 1.67, j * 3.36 + 4, j * 3.36 + 5.85, j + i);
    }
  });
}

// Painted masonry and translucent block lights above the old dairy
// garage. Keep the splayed shop entrance inside the boulevard wall.
function clerestory({ panel }, a, b, sill = 4.63, pitch = 0.32) {
  for (const y of [sill, sill + 0.66]) {
    panel(a, b, y, y + 0.47, officeGlass[0], 0.034, officeGlass[2]);
    panel(a, b, y + 0.21, y + 0.24, silver, 0.051);
    const n = Math.round((b - a) / pitch);
    for (let j = 1; j < n; j++) {
      const x = a + j * (b - a) / n;
      panel(x - 0.012, x + 0.012, y, y + 0.47, silver, 0.054);
    }
  }
}

// The boulevard elevation has two banks of three narrow lights on
// each side. Recess the glass into the wall, keeping the cast sills
// within the old projection over the brick walk.
const reveal = 0.24, portalHalf = 4.45, wing = 5.64;
function blockLight(mass, { panel, band, rect }, l, r) {
  const back = -reveal + 0.026;
  panel(l, r, 1.05, 3.87, recess, back);
  const pitch = (r - l - 0.06) / 5;
  for (let i = 0; i < 5; i++) {
    const a = l + 0.03 + i * pitch;
    panel(a, a + pitch, 1.09, 3.83, i % 2 ? FRONTAGE.glass : slate, back + 0.02, officeGlass[0]);
    if (i) panel(a - 0.008, a + 0.008, 1.09, 3.83, silver, back + 0.034);
  }
  for (let i = 1; i < 13; i++) {
    const y = 1.09 + i * 2.74 / 13;
    panel(l, r, y - 0.008, y + 0.008, silver, back + 0.038);
  }
  for (const u of [l, r]) band(u - 0.034, u + 0.034, 1.05, 3.87, back + 0.052, lintel, -reveal);
  band(l - 0.084, r + 0.084, 0.96, 1.04, 0.148, lintel, -reveal);
  const seat = out => rect(l - 0.084, r + 0.084, out, -reveal);
  mass.loft(seat(0.148), seat(back + 0.054), 1.04, 1.09, lintel, { cap: true });
  band(l - 0.064, r + 0.064, 3.86, 3.94, 0.062, lintel, -reveal);
}

function windowBank(mass, brick, f, a, b) {
  const { point, band, panel } = f;
  const pitch = (b - a) / 3, half = pitch * 0.31;
  const masonryStrip = (l, r, base, top) => {
    band(l, r, base, top, 0, paint[0], -reveal);
    brickFace(brick, point(l), point(r), top, lintel, base, { offset: l, rise: base });
  };
  masonryStrip(a, b, 0, 1.05);
  masonryStrip(a, b, 3.87, 4.51);
  let last = a;
  for (let i = 0; i <= 3; i++) {
    const x = a + (i + 0.5) * pitch, end = i === 3 ? b : x - half;
    masonryStrip(last, end, 1.05, 3.87);
    // Shallow horizontal joints across the painted piers.
    for (let j = 1; j <= 5; j++) {
      const y = 1.05 + j * 0.46;
      panel(last + 0.048, end - 0.048, y, y + 0.021, FRONTAGE.cornice, 0.027);
    }
    if (i < 3) blockLight(mass, f, end, x + half);
    last = x + half;
  }
}

// The double row of high lights stops at the taller centre parapet.
// The two wider bays line up over the entrance. Low wings finish
// against capped piers at the change of roof height.
function dairyParapet(mass, brick, f) {
  const { length: w, band, point, rect } = f;
  const mid = w / 2, right = w - wing;
  brickFace(brick, point(0), point(w), 5.99, silver, 4.51, { rise: 4.51 });
  for (const [l, r] of [[0, wing], [right, w]]) {
    band(l, r, 5.99, 6.12, 0.04, silver, -0.45);
    band(l - 0.07, r + 0.07, 6.12, 6.26, 0.14, paint[5], -0.52);
  }
  band(wing, right, 5.99, 7.34, 0, silver, -0.45);
  brickFace(brick, point(wing), point(right), 7.34, silver, 5.99, { offset: wing, rise: 5.99 });
  band(wing - 0.05, right + 0.05, 7.29, 7.38, 0.081, silver, -0.48);
  band(wing - 0.09, right + 0.09, 7.38, 7.48, 0.14, paint[5], -0.52);
  for (const u of [wing, right]) {
    band(u - 0.14, u + 0.14, 0, 4.51, 0.174, silver);
    const cap = d => rect(u - d, u + d, d + 0.04, 0);
    mass.loft(cap(0.14), cap(0.244), 4.51, 4.83, silver, { soffit: true });
    band(u - 0.244, u + 0.244, 4.83, 5.13, 0.284, silver);
    band(u - 0.27, u + 0.27, 5.13, 5.21, 0.31, paint[5]);
  }
  const wide = 2.46, pitch = (mid - wing - wide - 0.53) / 4;
  for (const s of [-1, 1]) {
    for (let j = 0; j < 5; j++) {
      const x = mid + s * (j ? wide + (j - 0.5) * pitch : wide / 2);
      const half = (j ? pitch : wide) / 2 - 0.19;
      clerestory(f, x - half, x + half, 5.54, 0.23);
    }
  }
}

// Octagonal dark insets along the line of the projecting transom.
function octagon(mass, { rect }, x) {
  for (const [r, depth, colour] of [[0.486, 0.091, slate], [0.444, 0.106, FRONTAGE.lancet]]) {
    const cut = h => rect(x - h, x + h, depth, 0.046);
    const k = r * (Math.SQRT2 - 1), y = 3.49;
    mass.loft(cut(k), cut(r), y - r, y - k, colour, { soffit: true });
    mass.loft(cut(r), cut(r), y - k, y + k, colour);
    mass.loft(cut(r), cut(k), y + k, y + r, colour, { cap: true });
  }
}

function boulevardWindows(mass, brick, f) {
  const { length: w, band, panel } = f, mid = w / 2;
  dairyParapet(mass, brick, f);
  for (const [a, b] of [[0, wing], [wing, mid - portalHalf], [mid + portalHalf, w - wing], [w - wing, w]]) {
    windowBank(mass, brick, f, a, b);
  }
  // The service door is under the right-hand inset as seen from
  // the street. The opposite side is a solid rendered panel.
  const u = mid - 3.53;
  octagon(mass, f, u);
  octagon(mass, f, mid + 3.53);
  panel(u - 0.6, u + 0.6, 0, 2.4, slate, 0.08);
  panel(u - 0.55, u + 0.55, 0.04, 2.34, paint[1], 0.092);
  for (const x of [u - 0.59, u + 0.59]) band(x - 0.04, x + 0.04, 0, 2.4, 0.129, silver);
  band(u - 0.61, u + 0.61, 0.025, 0.13, 0.134, silver);
  band(u - 0.65, u + 0.65, 2.4, 2.47, 0.154, silver);
  band(u + 0.41, u + 0.47, 0.94, 1.09, 0.113, slate);
  band(u + 0.32, u + 0.46, 1.01, 1.047, 0.168, silver, 0.108);
}

export function renova({ mass, brick }, { ring }, glass) {
  const front = face(mass, ring[2], ring[3]);
  const { point, length: w, band, rect } = front;
  const x = w / 2, wall = masonry[3], surround = masonry[4];
  const outline = [ring[2], point(x - 2.6), point(x - 1.33, -1.61),
    point(x + 1.33, -1.61), point(x + 2.6), ring[3], ring[0], ring[1]];
  // Set the backing behind the window banks, preserving the mapped
  // corners, the splayed entry and the returns along the side streets.
  const shell = [ring[2], point(0.18), point(0.18, -reveal), point(x - portalHalf, -reveal), point(x - portalHalf),
    ...outline.slice(1, 5), point(x + portalHalf), point(x + portalHalf, -reveal),
    point(w - 0.18, -reveal), point(w - 0.18), ...outline.slice(5)];
  mass.block(shell, { top: 5.99, tone: wall, roof: roofs[1], edges: false });
  around(mass, outline, (f, i) => {
    const l = f.length;
    if (i >= 1 && i <= 3) {
      lights(glass, f, 0, l, i === 2 ? 0.08 : 0.57, 4.16, 2, slate, i);
      f.band(0, l, 2.83, 2.94, 0.153, slate);
      f.band(0, l, 4.04, 4.16, 0.135, slate);
      if (i === 2) {
        doors(f, l / 2, l / 2 - 0.055, slate, 2.39);
        f.band(0, l, 0.94, 1.04, 0.146, slate);
      } else {
        f.band(0, l, 0.04, 0.58, 0.084, surround);
        f.band(0, l, 0.55, 0.64, 0.141, slate);
      }
      return;
    }
    if (i === 0 || i === 4) {
      const jamb = portalHalf - 2.6, a = i === 0 ? l - jamb : 0;
      f.band(a, a + jamb, 0, 4.51, 0.052, surround);
      f.band(0, l, 4.51, 5.99, 0, silver, -reveal);
      f.band(0, l, 0, 0.18, 0.07, paint[5]);
      return;
    }
    brickFace(brick, f.point(0), f.point(l), 5.99, wall);
    f.band(0, l, 0, 0.37, 0.07, precast);
    f.band(0, l, 5.98, 6.26, 0.09, lintel, -0.38);
    const n = i === 6 ? 5 : 8;
    for (let j = 0; j < n; j++) {
      const a = j * l / n, b = a + l / n;
      f.band(a, a + 0.43, 0, 5.97, 0.16, wall);
      clerestory(f, a + 0.86, b - 0.41);
      if (j % 3 === 1) {
        f.panel(a + 0.84, b - 0.39, 0.02, 4.06, recess, 0.05);
        f.panel(a + 1, b - 0.55, 0.02, 3.92, paint[1], 0.07);
      }
    }
  });
  band(x - 2.6, x + 2.6, 4.16, 5.99, 0, wall, -1.63);
  band(x - 2.6, x + 2.6, 4.16, 4.51, 0.052, surround);
  band(x - 2.73, x + 2.73, 2.92, 3.16, 0.58, silver, -1.6);
  boulevardWindows(mass, brick, front);
  // Long raised daylight monitors set back behind the coping.
  for (const a of [5, w - 9]) {
    band(a, a + 4, 5.99, 6.77, -8, slate, -39);
    mass.loft(rect(a, a + 4, -8, -39), rect(a + 1.9, a + 2.1, -8, -39),
      6.77, 7.64, officeGlass[2], { cap: true });
  }
}
