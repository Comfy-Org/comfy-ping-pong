import { FRONTAGE } from '../materials.js';
import { around, brickFace, face } from './StreetFront.js';

const { lintel, recess, precast, cornice, roofs, silver, slate, bronze, officeGlass, windows, sky } = FRONTAGE;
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

function lantern(mass, glass, f) {
  const footprint = d => f.rect(-d, corner + d, d, -corner - d);
  const tower = footprint(0.66);
  mass.block(tower, { base: base - 0.58, top: 24.19, tone: precast, soffit: true });
  around(mass, tower, (wall, i) => {
    const { band, panel, length: w } = wall;
    const first = i === 0 || i === 3 ? 0 : 4;
    for (let k = first; k < 5; k++) {
      const y = base + k * 3.6;
      const end = y + 3.6;
      panes(glass, wall, 1.26, w - 1.26, y, end - 0.4, 3, k);
      if (k !== 4) panel(1.26, w - 1.26, end - 0.4, end, silver, 0.095);
      for (const x of [0, w - 1.25]) {
        for (const h of [y, y + 1.8]) panel(x, x + 1.25, h, h + 0.038, cornice, 0.048);
      }
    }
    band(-0.07, w + 0.07, 24.03, 24.25, 0.11, cornice, -0.29);
  });
  const crown = footprint(0.27);
  mass.block(crown, { base: 24.19, top: 26.87, tone: lintel });
  around(mass, crown, wall => panes(glass, wall, 0.22, wall.length - 0.22, 24.34, 26.81, 4, 2));
  for (const [d, y, h, tone] of [[0.46, 26.87, 27.05, cornice], [0.96, 27.05, 27.29, precast],
    [1.31, 27.29, 27.44, lintel]]) {
    mass.block(footprint(d), { base: y, top: h, tone, soffit: true, edges: false });
  }
}

// Low parapet, deep lintels and four tiers of open galleries. Paired
// balconies share a central pier and a continuous projecting cornice.
function gallery(f, glass, x, width, count) {
  const { band, panel } = f;
  const l = x - width / 2, r = x + width / 2;
  const pitch = width / count;
  for (let j = 0; j <= count; j++) {
    const t = l + pitch * j;
    band(t - 0.32, t + 0.32, base, shoulder, 1.85, precast);
    band(t - 0.46, t + 0.46, shoulder - 0.62, shoulder, 1.97, lintel);
  }
  for (let row = 0; row < 4; row++) {
    const y = base + row * (shoulder - base) / 3;
    const depth = row === 3 ? 2.02 : 1.68;
    band(l - 0.29, r + 0.29, y, y + 0.28, depth + 0.11, lintel);
    if (row === 3) band(l - 0.49, r + 0.49, y - 0.21, y, depth + 0.21, cornice);
    for (let j = 0; j < count; j++) {
      const a = l + j * pitch, b = a + pitch;
      panes(glass, f, a + 0.69, b - 0.69, y + 0.29, y + 3.1, 3, row + j);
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
  for (const t of [l, r]) band(t - 0.045, t + 0.045, shoulder + 1.29, shoulder + 1.36, 2.02, lintel);
}

// Display windows sit behind the pier line. On the avenue the last
// part of each shop returns into the door recess, below the transom.
function shops(mass, glass, f, n, avenue = false) {
  const { length: w, band, point } = f;
  const pitch = w / n;
  band(0, w, soffit, base, 0.043, precast);
  band(0, w, base - 0.34, base - 0.1, 0.62, cornice);
  band(0, w, base - 0.1, base, 0.76, lintel);
  for (let j = 0; j < n; j++) {
    const x = pitch * (j + 0.5), l = x - pitch / 2 + 0.48, r = x + pitch / 2 - 0.48;
    const entry = avenue && j === lobbyBay;
    const door = entry || (avenue ? j % 4 === 1 : j % 4 === 0) || j === n - 1;
    const back = avenue ? (entry ? -reveal : door ? -0.86 : -0.32) : 0;
    const bay = face(mass, point(l, back), point(r, back));
    const span = r - l;
    if (avenue) {
      for (const t of [l - 0.48, r]) band(t, t + 0.48, 0, soffit, 0, precast, -reveal);
      band(l, r, 0, soffit, back, slate, -reveal - 0.04);
      band(l, r, 4.11, soffit, 0, precast, back);
      for (const y of [0.52, 2.73, 4.1]) {
        for (const t of [l - 0.48, r]) f.panel(t, t + 0.48, y, y + 0.033, cornice, 0.016);
      }
    } else band(l - 0.48, r + 0.48, 0, soffit, 0.043, precast);
    f.panel(j * pitch, j * pitch + 0.042, 0, base - 0.34, cornice, 0.065);
    if (entry) {
      // The arch springs from both stone jambs above the entrance.
      const half = span / 2;
      for (let i = 0; i < 16; i++) {
        const section = (a, d) => {
          const dx = Math.max(0.01, (half + d) * Math.cos(a));
          return f.rect(x - dx, x + dx, d ? 0.14 : 0.19, 0);
        };
        const a = i * Math.PI / 32, b = (i + 1) * Math.PI / 32;
        for (const d of [0.18, 0]) {
          const rise = t => 4.1 + (1.15 + d) * Math.sin(t);
          mass.loft(section(a, d), section(b, d), rise(a), rise(b), d ? lintel : slate, { cap: i === 15 });
        }
      }
      for (const t of [l, r]) band(t - 0.14, t + 0.14, 0, 4.19, 0.21, lintel);
    } else if (door || (avenue && (j === 0 || j === 6))) {
      band(l - 0.24, r + 0.24, 3.04, 3.28, 1.82, slate, back);
      band(l - 0.29, r + 0.29, 3.28, 3.35, 1.9, bronze, back);
    }
    panes(glass, bay, 0, span, door ? 0.06 : 0.62, 4.11, 4, j);
    bay.band(0, span, 2.67, 2.81, 0.18, bronze);
    if (!door) band(l, r, 0, 0.59, 0.11, cornice, back);
    else for (const t of [x - 0.14, x + 0.14]) band(t - 0.028, t + 0.028, 0.89, 1.5, back + 0.18, silver, back);
  }
}

// The glass shop turns diagonally under the lantern. Its square outside
// pier and all of the shop returns stay inside the surveyed corner.
const reveal = 1.58, lobbyBay = 9, stores = 15;
function cornerShop(mass, glass, f) {
  const { point, band } = f;
  const door = face(mass, point(0, -corner), point(corner, -reveal));
  door.band(0, door.length, 0, soffit, 0.02, bronze, -0.18);
  panes(glass, door, 0, door.length, 0.05, 4.13, 5, 4);
  door.band(0, door.length, 2.71, 2.86, 0.19, bronze);
  band(0, 0.86, 0, soffit, 0, precast, -0.86);
  band(0, corner, soffit, base, 0.06, precast, -corner);
  for (const t of [0, 1.52, 3.04]) f.panel(t, t + 0.035, soffit, base, cornice, 0.08);
}

// The west elevation folds back between the projecting end wings.
// Break the parapet at the same joints as the brick, with a taller
// pale stair bay directly above the arched entrance.
function avenueBays(w) {
  const pitch = (w - corner) / stores;
  const axis = corner + (lobbyBay + 0.5) * pitch;
  return [
    [corner, 25, 0, 4, 1], [25, 44, -1.36, 4, 0], [44, axis - 3.33, -0.48, 4, 1],
    [axis - 3.33, axis + 3.33, 0.34, 1, -1], [axis + 3.33, 86, -1.12, 4, 1],
    [86, w, 0, 3, 0],
  ];
}

function avenueFront(mass, glass, f) {
  lantern(mass, glass, f);
  cornerShop(mass, glass, f);
  const { length: w, point, band } = f;
  shops(mass, glass, face(mass, point(corner), point(w)), stores, true);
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
      if (cap > eaves) wall.band(0, span, eaves, cap, 0, precast, -7.5);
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
  overruns(band, [25, 67]);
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
export function stationBase(mass, bricks, ring) {
  const ground = ring.slice(0, 13);
  for (const i of [13, 14]) {
    const { point, band, panel } = face(mass, ring[i], ring[i + 1]);
    ground.push(point(-portal), point(-portal, -depth), point(portal, -depth), point(portal));
    panel(-portal, portal, 0, soffit, FRONTAGE.tires, -depth + 0.03, slate);
    for (let j = 0; j < 10; j++) {
      const y = 0.22 + j * 0.32;
      panel(-portal, portal, y, y + 0.084, recess, -depth + 0.07);
    }
    for (const sign of [-1, 1]) {
      const x = sign * portal;
      band(x - 0.36, x + 0.36, 0, soffit, 0.16, lintel, -0.58);
      band(x - 0.29, x + 0.29, 0, soffit, -0.59, cornice, -depth);
      band(x - 0.42, x + 0.42, 0, 0.31, 0.18, slate, -depth);
    }
    band(-portal, portal, 0, 0.034, 0.08, roofs[1], -depth);
    band(-portal, portal, 3.68, 3.89, -0.89, silver, -1.13);
    band(-portal, portal, 3.95, soffit, -2.4, slate, -depth);
  }
  const { point, length } = face(mass, ring[15], ring[16]);
  ground.push(point(0, -corner), point(corner, -reveal), point(length - 0.46, -reveal), point(length - 0.46), ring[16]);
  mass.block(ground, { top: soffit, tone: precast });
  mass.block(ring, { base: soffit, top: base, tone: precast, roof: roofs[1], soffit: true });
  const upper = ring.slice(0, 16);
  for (const [l, r, offset] of avenueBays(length)) {
    upper.push(point(l, offset), point(r, offset));
  }
  const tone = FRONTAGE.stationBrick;
  mass.block(upper, { base, top: shoulder, tone, soffit: true });
  mass.block(upper, { base: shoulder, top: eaves, tone: precast, roof: roofs[1] });
  upper.forEach((a, i) => brickFace(bricks, a, upper[(i + 1) % upper.length], shoulder, tone, base, { scale: 1 }));
}

export function stationFront(mass, glass, f, edge) {
  if (edge === 15) return avenueFront(mass, glass, f);
  const { band, length: w, point } = f;
  const start = edge === 13 || edge === 14 ? portal : 0;
  const end = w - (edge === 14 ? corner : portal);
  shops(mass, glass, face(mass, point(start), point(end)), Math.round((end - start) / 6));
  if (start) {
    band(-portal, portal, soffit, base, 0.08, precast);
    band(-portal, portal, soffit, soffit + 0.22, 0.31, lintel);
    band(-portal, portal, base - 0.34, base - 0.1, 0.62, cornice);
    band(-portal, portal, base - 0.1, base, 0.76, lintel);
  }
  const left = 0, right = edge === 14 ? w - corner : w;
  const n = edge === 14 ? 13 : Math.round(w / 5), pitch = (right - left) / n;
  // Return the alternating open galleries around the long elevation
  // facing the green. Leave a solid pier above each drive.
  const pairs = edge === 14 ? [2, 7, 11] : [1, n - 3];
  for (let j = 0; j < n; j++) {
    const l = left + pitch * j, x = l + pitch / 2;
    if (pairs.includes(j - 1)) continue;
    if (pairs.includes(j)) {
      gallery(f, glass, l + pitch, 2 * pitch - 0.62, 2);
      continue;
    }
    for (let k = 0; k < 4; k++) {
      const sill = base + k * (shoulder - base) / 3 + 0.56;
      const half = 1.05;
      panes(glass, f, x - half, x + half, sill, sill + 2.3, 2, k + j);
      band(x - half - 0.06, x + half + 0.06, sill - 0.09, sill, 0.19, k === 3 ? lintel : bronze);
    }
  }
  band(left, right, eaves - 0.39, eaves - 0.12, 0.53, precast, -0.46);
  band(left, right, eaves - 0.12, eaves + 0.15, 0.86, lintel, -0.46);
  band(left, right, eaves + 0.15, eaves + 0.34, 0.44, cornice, -0.46);
  // Set the stair overruns behind the parapet, inside the two wings.
  overruns(band, edge === 14 ? [24] : [w / 2]);
}
