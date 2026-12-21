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

function shops(mass, glass, f, avenue, n) {
  const { length: w, band, panel } = f;
  const pitch = w / n;
  band(0, w, 0, base, 0.043, precast);
  band(0, w, base - 0.34, base - 0.1, 0.62, cornice);
  band(0, w, base - 0.1, base, 0.76, lintel);
  for (let j = 0; j < n; j++) {
    const x = pitch * (j + 0.5), l = x - pitch / 2 + 0.48, r = x + pitch / 2 - 0.48;
    const entry = avenue && j === 10;
    const door = entry || j % 4 === 0 || j === n - 1;
    panel(j * pitch, j * pitch + 0.048, 0, base - 0.34, cornice, 0.065);
    if (entry) {
      // The arch springs from both stone jambs above the entrance.
      const half = (r - l) / 2;
      for (let i = 0; i < 16; i++) {
        const span = t => Math.max(0.01, half * Math.cos(t));
        const a = i * Math.PI / 32, b = (i + 1) * Math.PI / 32;
        const fan = (t, d) => f.rect(x - span(t) - d, x + span(t) + d, d ? 0.14 : 0.19, 0);
        for (const d of [0.18, 0]) {
          const rise = t => 4.1 + (1.15 + d) * Math.sin(t);
          mass.loft(fan(a, d), fan(b, d), rise(a), rise(b), d ? lintel : slate, { cap: i === 15 });
        }
      }
      for (const t of [l, r]) band(t - 0.14, t + 0.14, 0, 4.19, 0.21, lintel);
    } else if (door) {
      band(l - 0.24, r + 0.24, 3.04, 3.28, 1.82, slate);
      band(l - 0.29, r + 0.29, 3.28, 3.35, 1.9, bronze);
    }
    panes(glass, f, l, r, door ? 0.06 : 0.62, 4.11, 4, j);
    band(l, r, 2.67, 2.81, 0.18, bronze);
    if (!door) band(l, r, 0, 0.59, 0.11, cornice);
    else {
      for (const t of [x - 0.14, x + 0.14]) band(t - 0.028, t + 0.028, 0.89, 1.5, 0.18, silver);
    }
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
  ground.push(...ring.slice(15));
  const tone = FRONTAGE.masonry[2];
  mass.block(ground, { top: soffit, tone });
  mass.block(ring, { base: soffit, top: shoulder, tone, soffit: true });
  ring.forEach((a, i) => brickFace(bricks, a, ring[(i + 1) % ring.length], shoulder, tone, soffit));
}

export function stationFront(mass, glass, f, edge) {
  const avenue = edge === 15;
  if (avenue) lantern(mass, glass, f);
  const { band, length: w, point } = f;
  const start = edge === 13 || edge === 14 ? portal : 0;
  const end = edge === 12 || edge === 13 ? w - portal : w;
  shops(mass, glass, face(mass, point(start), point(end)), avenue, avenue ? 16 : Math.round((end - start) / 6));
  if (start) {
    band(-portal, portal, soffit, base, 0.08, precast);
    band(-portal, portal, soffit, soffit + 0.22, 0.31, lintel);
    band(-portal, portal, base - 0.34, base - 0.1, 0.62, cornice);
    band(-portal, portal, base - 0.1, base, 0.76, lintel);
  }
  const left = avenue ? corner : 0, right = edge === 14 ? w - corner : w;
  const n = avenue ? 20 : edge === 14 ? 13 : Math.round(w / 5), pitch = (right - left) / n;
  // Return the alternating open galleries around the long elevation
  // facing the green. Leave a solid pier above each drive.
  const pairs = avenue ? [1, 5, 14, 18] : edge === 14 ? [2, 7, 11] : [1, n - 3];
  for (let j = 0; j < n; j++) {
    const l = left + pitch * j, x = l + pitch / 2;
    if (pairs.includes(j - 1)) continue;
    if (pairs.includes(j)) {
      gallery(f, glass, l + pitch, 2 * pitch - 0.62, 2);
      continue;
    }
    const feature = avenue && (j === 12 || j === 13);
    if (feature) band(l, l + pitch, base, eaves, 0.064, lintel);
    for (let k = 0; k < 4; k++) {
      const sill = base + k * (shoulder - base) / 3 + 0.56;
      const half = feature ? 1.71 : 1.05;
      panes(glass, f, x - half, x + half, sill, sill + 2.3, feature ? 3 : 2, k + j);
      band(x - half - 0.06, x + half + 0.06, sill - 0.09, sill, 0.19, k === 3 ? lintel : bronze);
    }
  }
  band(left, right, eaves - 0.39, eaves - 0.12, 0.53, precast, -0.46);
  band(left, right, eaves - 0.12, eaves + 0.15, 0.86, lintel, -0.46);
  band(left, right, eaves + 0.15, eaves + 0.34, 0.44, cornice, -0.46);
  // Set the stair overruns behind the parapet, inside the two wings.
  for (const x of avenue ? [25, 67] : edge === 14 ? [24] : [w / 2]) {
    band(x - 3, x + 3, eaves, eaves + 1.37, -6, precast, -9.15);
    band(x - 3.16, x + 3.16, eaves + 1.37, eaves + 1.57, -5.86, roofs[0], -9.29);
  }
}
