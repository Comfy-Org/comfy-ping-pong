import { FRONTAGE } from '../materials.js';
import { around, brickFace, face, shopWindows, windowBay } from './StreetFront.js';

const { precast, lintel, cornice, slate, silver, recess, windows, sky, officeGlass, roofs } = FRONTAGE;
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

// Set the doors back into the plan. Both stone fronts have a deep
// shaded opening, with the full width of the wall carried above it.
function vestibule(mass, bricks, ring, top, l, r, height, depth) {
  const f = face(mass, ring[0], ring[1]);
  const { point, length: w } = f;
  const left = point(l), right = point(r), a = point(l, -depth), b = point(r, -depth);
  mass.block([ring[0], left, a, b, right, ...ring.slice(1)], { top: height, tone: cornice, edges: false });
  mass.block(ring, { base: height, top, tone: precast, roof: roofs[0], soffit: true });
  const stone = (a, b, base) => brickFace(bricks, a, b, top, precast, base, { scale: 6 });
  stone(ring[0], left, 0);
  stone(right, ring[1], 0);
  stone(left, right, height);
  for (const [start, end] of [[0, l], [r, w]]) f.band(start, end, 0, 0.31, 0.1, slate);
  const doors = face(mass, a, b);
  doors.panel(0, r - l, 0, height, recess, 0.04);
  return doors;
}

// Five groups of narrow lights across Brambleton. The three upper
// floors share vertical stone reveals and a fluted pier between groups.
function officeWall({ band, panel, length: w }, front) {
  const count = front ? 5 : 3, bay = w / count;
  band(0, w, 5.68, 5.87, 0.23, cornice);
  band(0, w, 5.87, 6.04, 0.31, lintel);
  for (let j = 0; j < count; j++) {
    const portal = front && j === 2, x = (j + 0.5) * bay;
    const d = portal ? 0.46 : 0;
    if (portal) {
      band(x - 3.55, x + 3.55, 4.95, 20.82, d, precast);
      band(x - 3.65, x + 3.65, 20.82, 21.02, 0.59, lintel, -0.54);
      for (let i = -2; i <= 2; i++) {
        const t = x + i * 0.29;
        band(t - 0.1, t + 0.1, 18.12 + Math.abs(i) * 0.23, 21.29 - Math.abs(i) * 0.13, 0.66, cornice, d);
      }
    }
    for (let i = -1; i <= 1; i++) {
      const t = x + i * bay * 0.229, half = bay * 0.095;
      const a = t - half, b = t + half;
      panel(a - 0.08, b + 0.08, 6.56, 18.06, cornice, d + 0.045);
      for (const y of [1.18, 6.76, 10.81, 14.86]) {
        if (portal && y < 2) continue;
        const h = y < 2 ? 4.92 : y + 2.72;
        panel(a, b, y, h, recess, d + 0.066);
        panel(a + 0.089, b - 0.089, y + 0.1, h - 0.1, recess, d + 0.091, windows[(j + i + 1) % 3]);
        band(a - 0.07, b + 0.07, y - 0.14, y, d + 0.16, lintel, d);
        if (y < 2) panel(a, b, 3.66, 3.77, silver, 0.12);
      }
      for (const s of [-1, 1]) {
        const edge = t + s * (half + 0.09);
        band(edge - 0.056, edge + 0.056, 6.42, 18.06, d + 0.15, precast, d);
      }
    }
    for (let k = -1; k <= 1; k++) {
      const t = j * bay + 0.27 + k * 0.17;
      band(t - 0.053, t + 0.053, 6.08, 18.87, 0.19, lintel);
    }
  }
  for (const [lo, hi, out, tone] of [[19.17, 19.36, 0.23, cornice], [19.36, 19.56, 0.34, lintel],
    [19.56, 19.85, 0.17, precast], [19.85, 20.13, 0.4, lintel]]) {
    band(-out, w + out, lo, hi, out, tone, -0.32);
  }
}

function roofRoom(mass, ring, base, top, tone) {
  mass.block(ring, { base, top, tone, roof: roofs[1] });
  around(mass, ring, ({ band, panel, length: w }) => {
    band(-0.11, w + 0.11, top - 0.16, top, 0.11, slate, -0.16);
    if (w < 5) return;
    panel(1, 3.2, top - 1.92, top - 0.63, recess, 0.033);
    for (let i = 0; i < 6; i++) band(1, 3.2, top - 1.86 + i * 0.2, top - 1.79 + i * 0.2, 0.09, roofs[1]);
  });
}

// The old printing plant drops a floor behind the blue stair tower.
// Keep the wide steel lights of the press hall distinct from the offices.
function pressWing(mass, bricks, ring, top, floors, shared, factory) {
  const tone = officeGlass[1];
  mass.block(ring, { top, tone, roof: roofs[1] });
  around(mass, ring, (f, i) => {
    const { point, length: w, band } = f;
    if (shared.includes(i)) return;
    brickFace(bricks, point(0), point(w), top, tone);
    band(0, w, top - 0.18, top + 0.05, 0.14, slate, -0.34);
    if (w < 7) return;
    const n = Math.floor(w / (factory ? 4.8 : 3.54)), pitch = (w - 1.6) / n;
    for (let j = 0; j < n; j++) {
      const t = 0.8 + (j + 0.5) * pitch;
      for (let k = 0; k < floors; k++) {
        const broad = factory && k === floors - 1;
        windowBay(f, t, pitch * (broad ? 0.82 : 0.49), 1.32 + k * 4.24,
          broad ? 3.01 : 2.12, j + k, 0, broad ? 4 : 2);
      }
    }
  });
}

export function pilotPlace(mass, bricks, { ring: p }) {
  // Cut the long mapped perimeter at the three changes in roof height.
  const west = mix(p[11], p[12], 0.483), east = mix(p[6], p[5], 0.372);
  const rear = mix(p[13], p[14], 0.345);
  const office = [p[10], p[11], west, p[9]];
  const f = face(mass, p[10], p[11]), mid = f.length / 2;
  const doors = vestibule(mass, bricks, office, 19.85, mid - 2.11, mid + 2.11, 4.96, 2.15);
  shopWindows(doors, 2.11, 4.22, true);
  for (const i of [0, 1, 3]) {
    const wall = face(mass, office[i], office[(i + 1) % 4]);
    if (i) brickFace(bricks, wall.point(0), wall.point(wall.length), 19.85, precast, 0, { scale: 6 });
    officeWall(wall, !i);
  }
  f.band(mid - 3.04, mid + 3.04, 4.12, 4.31, 3.44, slate);
  f.band(mid - 3, mid + 3, 4.31, 5, 3.38, lintel);
  f.band(mid - 3.04, mid + 3.04, 5, 5.14, 3.44, slate);
  roofRoom(mass, f.rect(mid - 4.6, mid + 4.6, -6.6, -14), 19.85, 22.73, lintel);

  pressWing(mass, bricks, [west, p[12], east, ...p.slice(6, 10)], 18.42, 4, [1, 6], false);
  pressWing(mass, bricks, [p[12], p[13], rear, ...p.slice(2, 6), east], 13.86, 3, [2, 7], true);
  pressWing(mass, bricks, [rear, ...p.slice(14), p[0], p[1], p[2]], 15.32, 3, [10], false);
  roofRoom(mass, f.rect(5, 13, -72, -83), 15.32, 18.65, officeGlass[1]);
  roofRoom(mass, f.rect(23, 34, -106, -119), 15.32, 19.12, officeGlass[1]);
  // Suspended loading canopy above the paved drive, no supports at grade.
  const dock = face(mass, p[4], p[5]);
  dock.band(0, dock.length, 4.12, 4.82, 5.87, slate);
  dock.band(-0.07, dock.length + 0.07, 4.82, 5.02, 5.94, silver);
}

// 114 W Brambleton. Low stone shop, blue masonry returns and a
// taller service bay behind the slight jog along the west wall.
export function pilotAnnex(mass, bricks, { ring: p }) {
  const cut = mix(p[1], p[0], 0.6);
  const doors = vestibule(mass, bricks, [p[1], p[2], p[3], cut], 5.51, 11.65, 13.18, 3.13, 1.27);
  doors.panel(0.12, 1.41, 0.06, 3.04, silver, 0.08);
  doors.panel(0.21, 1.32, 0.19, 2.43, recess, 0.11, sky);
  const f = face(mass, p[1], p[2]);
  f.band(0, f.length, 5.51, 5.67, 0.12, cornice, -0.31);
  f.panel(1.52, 10.02, 0.38, 3.63, silver, 0.07);
  for (let j = 0; j < 6; j++) {
    const a = 1.59 + j * 1.4;
    f.panel(a, a + 1.31, 0.46, 2.43, recess, 0.1, windows[1]);
    f.panel(a, a + 1.31, 2.52, 3.55, windows[1], 0.1, sky);
  }
  for (const x of [16.08, 20.37]) windowBay(f, x, 2.65, 1.56, 1.86, 1, 0, 1);
  for (const [a, b] of [[cut, p[1]], [p[2], p[3]]]) {
    const side = face(mass, a, b);
    brickFace(bricks, a, b, 5.51, officeGlass[2]);
    side.band(0, side.length, 5.35, 5.56, 0.12, slate, -0.2);
    for (const t of [9, 14, 19]) windowBay(side, t, 1.06, 1.59, 1.81, 2, 0, 1);
  }
  pressWing(mass, bricks, [cut, p[3], p[4], p[5], p[0]], 7.04, 1, [0], false);
  roofRoom(mass, f.rect(2, 14, -28, -35.7), 7.04, 10.14, silver);
}
