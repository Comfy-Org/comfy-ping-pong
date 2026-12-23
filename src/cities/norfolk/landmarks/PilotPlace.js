import { FRONTAGE } from '../materials.js';
import { roofSheets } from './parts.js';
import { around, brickFace, face, shopWindows, windowBay, lights } from './StreetFront.js';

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
function officeWall({ band, panel, point, length: w }, front, glass) {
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
        glass.panel(point(a + 0.089), point(b - 0.089), y + 0.1, h - 0.1, recess, d + 0.091,
          windows[(j + i + 1) % 3]);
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

function annexWing(mass, bricks, ring, top) {
  const tone = officeGlass[1];
  mass.block(ring, { top, tone, roof: roofs[1] });
  around(mass, ring, (f, i) => {
    const { point, length: w, band } = f;
    if (!i) return;
    brickFace(bricks, point(0), point(w), top, tone);
    band(0, w, top - 0.18, top + 0.05, 0.14, slate, -0.34);
    if (w < 7) return;
    const n = Math.floor(w / 3.54), pitch = (w - 1.6) / n;
    for (let j = 0; j < n; j++) {
      const t = 0.8 + (j + 0.5) * pitch;
      windowBay(f, t, pitch * 0.49, 1.32, 2.12, j);
    }
  });
}

// The press side of Pilot Place. The blue stair and lift cores project
// from a lower hall with two ranks of steel lights and a clerestory.
function steelBays(glass, f, count, floors, top, broad) {
  const { length: w, band, panel } = f;
  const pitch = (w - 1.36) / count, rise = (top - 0.82) / floors;
  for (let j = 0; j < count; j++) {
    const x = 0.68 + (j + 0.5) * pitch;
    for (let k = 0; k < floors; k++) {
      const wide = broad && k === floors - 1;
      const half = pitch * (wide ? 0.425 : broad ? 0.39 : 0.255);
      const sill = k * rise + (wide ? 0.73 : 1.04), head = (k + 1) * rise - 0.49;
      const l = x - half, r = x + half;
      band(l - 0.09, r + 0.09, sill - 0.17, sill, 0.22, cornice);
      lights(glass, f, l, r, sill, head, broad ? 4 : 2, recess, j + k);
      panel(l, r, head - 0.87, head - 0.79, slate, 0.1);
      if (wide) band(l - 0.1, r + 0.1, head, head + 0.14, 0.19, officeGlass[0]);
    }
    if (broad && j) {
      const t = x - pitch / 2;
      band(t - 0.25, t + 0.25, 0, top, 0.24, officeGlass[1]);
      band(t - 0.06, t + 0.06, 0.29, top + 0.1, 0.34, slate, 0.21);
    }
  }
}

function pressPlant(mass, bricks, glass, decks, p, front, west) {
  const blue = officeGlass[1];
  // The Voss wall is one long OSM edge. Split it opposite the loading
  // projection and the rear setback so the adjoining roofs meet exactly.
  const shoulder = mix(p[11], p[12], 0.79), east = mix(p[6], p[5], 0.16);
  const alongVoss = depth => mix(p[13], p[14], depth / 91.91);
  const dockStart = alongVoss(24.07), dockEnd = alongVoss(31.67), back = alongVoss(59.59);
  function wing(ring, height, returns, draw) {
    mass.block(ring, { top: height, tone: blue, roof: roofs[1] });
    roofSheets(decks, ring, height + 0.03, 0);
    around(mass, ring, (f, i) => {
      const base = returns[i] ?? 0;
      if (base >= height) return;
      const { point, length: w, band } = f;
      brickFace(bricks, point(0), point(w), height, blue, base, { rise: base });
      band(0, w, height - 0.28, height + 0.32, 0.06, blue, -0.28);
      band(-0.11, w + 0.11, height + 0.32, height + 0.46, 0.16, slate, -0.36);
      if (base) return;
      band(0, w, 0, 0.44, 0.088, slate);
      draw(f, i);
    });
  }

  // A continuous, mostly blind stair blade above the east walk. Keep
  // all of its depth inside the mapped jog at the end of the office.
  wing([p[9], west, shoulder, east, p[6], mix(p[6], p[7], 0.61), mix(p[9], p[8], 0.55)], 18.37, { 0: 19.85, 2: 14.46 }, (f, i) => {
    if (i === 1 || i === 3) steelBays(glass, f, i === 1 ? 3 : 2, 4, 18.37, false);
    if (i === 5) {
      const x = f.length / 2;
      lights(glass, f, x - 1.41, x + 1.41, 0.86, 1.97, 2, slate);
      f.band(x - 1.5, x + 1.5, 0.71, 0.86, 0.18, cornice);
    }
  });
  wing([east, shoulder, p[12], p[13], dockStart, p[5]], 14.46, { 0: 18.37, 4: 17.5 }, (f, i) => {
    if (i !== 2) steelBays(glass, f, i === 1 ? 2 : i === 3 ? 5 : 6, 3, 14.46, true);
  });

  // Raised loading bay, with a deep fascia and clear span across the
  // pick-up lane. The returning doors face the Brambleton approach.
  wing([p[5], dockStart, dockEnd, p[2], p[3], p[4]], 17.5, { 0: 14.46, 2: 18.25 }, (f, i) => {
    if (i === 1) steelBays(glass, f, 2, 4, 17.5, false);
    if (i === 4) {
      shopWindows(f, f.length / 2, 5.84, true);
      for (const y of [6.03, 10.18, 14.33]) lights(glass, f, 1.61, f.length - 1.61, y, y + 2.01, 3, slate);
    }
    if (i === 3 || i === 5) {
      const x = f.length / 2;
      shopWindows(f, x, 5.88, true);
      for (const y of [6.02, 10.16, 14.3]) {
        for (const t of [x - 2.43, x + 2.43]) lights(glass, f, t - 0.81, t + 0.81, y, y + 2.07, 2, slate);
      }
    }
  });
  const dock = face(mass, p[4], p[5]);
  dock.band(-9.83, dock.length, 4.57, 4.88, 6.87, slate);
  dock.band(-9.92, dock.length, 4.88, 5.48, 6.96, officeGlass[0]);
  dock.band(-10, dock.length, 5.48, 5.59, 7.04, silver);
  // Tie the outer edge back to the high corners of the loading bay
  // above the clear drive, with a steel beam under each line of ties.
  for (const d of [0.42, 6.42]) {
    const anchor = (t, z) => dock.rect(t - 0.067, t + 0.067, z + 0.066, z - 0.066);
    mass.loft(anchor(-9.51, d), anchor(0.16, 0.06), 5.59, 10.04, slate, { cap: true });
    dock.band(-9.88, dock.length, 4.19, 4.57, d + 0.14, recess, d - 0.14);
  }
  for (let i = 0; i < 6; i++) {
    const t = -9.65 + i * 4.18;
    dock.band(t, t + 0.18, 4.32, 4.57, 6.67, recess);
  }

  wing([p[2], dockEnd, back, p[0], p[1]], 18.25, { 0: 17.5, 2: 13.54 }, (f, i) => {
    steelBays(glass, f, i === 1 ? 6 : i === 3 ? 3 : 4, 4, 18.25, false);
  });
  wing([p[0], back, ...p.slice(14)], 13.54, { 0: 18.25 }, f => {
    if (f.length > 6.5) steelBays(glass, f, Math.round(f.length / 4.3), 3, 13.54, false);
  });
  roofRoom(mass, front.rect(1.94, 9.34, -70.16, -80.25), 18.25, 21.12, blue);
  roofRoom(mass, front.rect(23, 34, -107.3, -119), 13.54, 16.85, blue);
}

export function pilotPlace(mass, bricks, glass, decks, { ring: p }) {
  const west = mix(p[11], p[12], 0.483);
  // Taper the return to leave the full diagonal public walk clear
  // where it turns off Brambleton towards the press entrance.
  const corner = mix(p[10], p[11], 0.028);
  const office = [corner, p[11], west, p[9]];
  const f = face(mass, corner, p[11]), mid = f.length / 2;
  const doors = vestibule(mass, bricks, office, 19.85, mid - 2.11, mid + 2.11, 4.96, 2.15);
  lights(glass, doors, 0.04, 4.18, 0.09, 2.74, 4, recess);
  doors.band(0, 4.22, 2.74, 2.94, 0.19, slate);
  doors.panel(0.07, 4.15, 2.94, 4.87, FRONTAGE.shop, 0.074, lintel);
  for (const i of [0, 1, 3]) {
    const wall = face(mass, office[i], office[(i + 1) % 4]);
    if (i) brickFace(bricks, wall.point(0), wall.point(wall.length), 19.85, precast, 0, { scale: 6 });
    officeWall(wall, !i, glass);
  }
  f.band(mid - 3.04, mid + 3.04, 4.12, 4.31, 3.44, slate);
  f.band(mid - 3, mid + 3, 4.31, 5, 3.38, lintel);
  f.band(mid - 3.04, mid + 3.04, 5, 5.14, 3.44, slate);
  // Broad setback penthouse and the narrow mast on the centre pier.
  roofSheets(decks, office, 19.88, 0);
  roofRoom(mass, f.rect(mid - 5.24, mid + 5.24, -5.28, -13.9), 19.85, 23.27, lintel);
  roofRoom(mass, f.rect(mid + 5.24, mid + 8.68, -7.85, -13.88), 19.85, 22.72, precast);
  f.band(mid - 0.07, mid + 0.07, 19.85, 29.16, -0.26, silver, -0.4);
  pressPlant(mass, bricks, glass, decks, p, f, west);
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
  annexWing(mass, bricks, [cut, p[3], p[4], p[5], p[0]], 7.04);
  roofRoom(mass, f.rect(2, 14, -28, -35.7), 7.04, 10.14, silver);
}
