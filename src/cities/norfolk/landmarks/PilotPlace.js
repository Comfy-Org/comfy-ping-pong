import { FRONTAGE } from '../materials.js';
import { roofSheets } from './parts.js';
import { around, brickFace, face, shopWindows, windowBay, lights } from './StreetFront.js';

const { precast, lintel, cornice, slate, silver, recess, windows, officeGlass, roofs } = FRONTAGE;
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

// Coursed limestone wraps the three exposed faces of the old press
// building. The recessed ribbons stop at a continuous ground-floor belt.
// The Brambleton portal stands proud of both the wall and the parapet.
const stone = FRONTAGE.paint[0];
const top = 19.85;
function stoneWall(bricks, glass, f, groups, front) {
  const { point, length: w, band, panel } = f;
  const pitch = w / groups.length;
  for (let j = 0; j < groups.length; j++) {
    const a = pitch * j, b = a + pitch, x = (a + b) / 2;
    const portal = front && j === 2;
    const out = portal ? 0.38 : 0;
    const ashlar = (l, r, y, h) => {
      const depth = y < 5.48 ? 0 : out;
      band(l, r, y, h, depth, stone, -0.58);
      brickFace(bricks, point(l, depth), point(r, depth), h, stone, y, { scale: 5.7, offset: l, rise: y });
    };
    const n = groups[j], step = Math.min(1.64, (pitch - 1.13) / n);
    const half = step * 0.409;
    if (portal) {
      for (const l of [a, x + 2.34]) ashlar(l, l + pitch / 2 - 2.34, 0, 5.48);
    } else {
      ashlar(a, b, 0, 1.12);
      band(a, b, 0, 0.29, 0.052, cornice);
    }
    ashlar(a, b, 5.48, 6.68);
    ashlar(a, b, 17.89, portal ? 21.06 : top);
    let start = a;
    for (let k = 0; k < n; k++) {
      const t = x + (k - (n - 1) / 2) * step;
      const l = t - half, r = t + half;
      if (!portal) ashlar(start, l, 1.12, 5.48);
      ashlar(start, l, 6.68, 17.89);
      start = r;
      // Recess the glass behind the stone returns. The upper spandrels
      // sit halfway between the glazing and the fluted piers.
      for (const y of [1.12, 6.68, 10.66, 14.64]) {
        if (portal && y < 2) continue;
        const h = y < 2 ? 5.04 : y + 2.88;
        if (y < 2) ashlar(l, r, h, 5.48);
        else {
          const end = y === 14.64 ? 17.89 : y + 3.98;
          band(l, r, h, end, out - 0.1, precast, -0.56);
          panel(l + 0.09, r - 0.09, h + 0.08, end - 0.06, stone, out - 0.085);
        }
        band(l, r, y, h, out - 0.27, slate, -0.58);
        glass.panel(point(l + 0.074), point(r - 0.074), y + 0.08, h - 0.08,
          recess, out - 0.24, (k + j) % 3 ? officeGlass[0] : windows[2]);
        if (y < 2) panel(l, r, 3.74, 3.87, silver, -0.19);
        band(l - 0.044, r + 0.044, y - 0.11, y, out + 0.086, cornice, -0.31);
      }
    }
    if (!portal) ashlar(start, b, 1.12, 5.48);
    ashlar(start, b, 6.68, 17.89);
    if (portal) {
      band(a, b, 21.06, 21.21, 0.52, cornice, -0.58);
      for (let k = -1; k <= 1; k++) {
        const t = x + k * 0.32;
        band(t - 0.12, t + 0.12, 18.14 + Math.abs(k) * 0.36, 20.46, 0.49, lintel, out);
      }
    } else {
      band(a, b, 6.01, 6.14, 0.14, cornice);
      band(a, b, 19.18, 19.49, 0.19, lintel, -0.29);
      band(a, b, 19.49, 19.88, 0.31, cornice, -0.34);
      band(a, b, 19.88, 20.07, 0.4, slate, -0.47);
    }
  }
  for (let j = 0; j <= groups.length; j++) {
    const t = Math.max(0.38, Math.min(w - 0.38, j * pitch));
    for (let k = -2; k <= 2; k++) {
      const a = t + k * 0.15;
      band(a - 0.048, a + 0.048, 6.28, 18.88, 0.115, lintel);
    }
  }
}

function entrance(mass, glass, f) {
  const { point, band, length } = f, mid = length / 2;
  const left = mid - 2.34, right = mid + 2.34;
  const doors = face(mass, point(left, -2.51), point(right, -2.51));
  for (const a of [left, right - 0.17]) {
    band(a, a + 0.17, 0, 5.48, 0.025, recess, -2.55);
  }
  for (const [a, b] of [[point(left + 0.17), point(left + 0.17, -2.51)],
    [point(right - 0.17, -2.51), point(right - 0.17)]]) {
    const reveal = face(mass, a, b);
    lights(glass, reveal, 0.04, reveal.length - 0.04, 0.13, 4.78, 2, slate);
    reveal.panel(0, reveal.length, 2.84, 3.06, slate, 0.11);
  }
  lights(glass, doors, 0.16, 4.52, 0.04, 2.84, 4, silver);
  doors.band(0, 4.68, 2.84, 3.06, 0.18, slate);
  doors.panel(0.16, 4.52, 3.06, 5.32, FRONTAGE.shop, 0.06, lintel);
  band(left - 0.74, right + 0.74, 4.89, 5.76, 3.09, stone, -2.56);
  band(left - 0.8, right + 0.8, 5.76, 5.91, 3.17, slate, -0.58);
  for (let i = 0; i < 6; i++) {
    const d = 2.66 - i * 0.88;
    band(left + 0.29, right - 0.29, 4.84, 4.9, d, lintel, d - 0.15);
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
  // Keep the silhouette on the mapped corners. Pull the core back to
  // clear the reveals and cut the threshold right through the plinth.
  const outer = [f.point(0.55, -0.52), f.point(f.length - 0.55, -0.52),
    mix(west, p[9], 0.016), mix(p[9], west, 0.016)];
  const notch = [f.point(mid - 2.34, -0.52), f.point(mid - 2.34, -2.51),
    f.point(mid + 2.34, -2.51), f.point(mid + 2.34, -0.52)];
  mass.block([outer[0], ...notch, ...outer.slice(1)], { top: 5.48, tone: recess, edges: false });
  mass.block(outer, { base: 5.48, top, tone: stone, roof: roofs[0], edges: false });
  stoneWall(bricks, glass, f, [3, 3, 3, 3, 3], true);
  stoneWall(bricks, glass, face(mass, p[11], west), [3, 4, 1], false);
  stoneWall(bricks, glass, face(mass, p[9], corner), [1, 4, 3], false);
  entrance(mass, glass, f);
  // Broad setback penthouse and the narrow mast on the centre pier.
  roofSheets(decks, office, 19.88, 0);
  roofRoom(mass, f.rect(mid - 5.24, mid + 5.24, -5.28, -13.9), 19.85, 23.27, lintel);
  roofRoom(mass, f.rect(mid + 5.24, mid + 8.68, -7.85, -13.88), 19.85, 22.72, precast);
  f.band(mid - 0.07, mid + 0.07, 19.85, 29.16, -0.26, silver, -0.4);
  pressPlant(mass, bricks, glass, decks, p, f, west);
}

// Magazine Lane. The shallow display windows and splayed entrance
// share a pale surround, with a lower roof behind the street parapet.
export function pilotAnnex(mass, bricks, glass, decks, { ring: p }) {
  const cut = mix(p[1], p[0], 0.6);
  const f = face(mass, p[1], p[2]);
  const { point, band, length: w } = f;
  const outline = [p[1], p[2], p[3], cut];
  const entry = 12.42;
  const left = point(entry - 1.27, -1.58), right = point(entry + 1.27, -1.58);
  const lower = [p[1], point(1.08), point(1.08, -0.42), point(entry - 1.91, -0.42),
    left, right, point(entry + 1.91, -0.42), point(w - 1.08, -0.42), point(w - 1.08), ...outline.slice(1)];
  mass.block(lower, { top: 3.82, tone: recess, edges: false });
  mass.block(outline, { base: 3.82, top: 4.69, tone: stone, soffit: true, roof: roofs[1] });
  roofSheets(decks, outline, 4.72, 0);
  const doors = face(mass, left, right);
  lights(glass, doors, 0.04, 2.5, 0.03, 3.72, 2, silver, 1);
  doors.panel(0, 2.54, 2.68, 2.81, silver, 0.105);
  for (const [a, b, count] of [[1.08, entry - 1.91, 6], [entry + 1.91, w - 1.08, 4]]) {
    const wall = face(mass, point(a, -0.42), point(b, -0.42));
    lights(glass, wall, 0, b - a, 0.53, 3.77, count, silver, count);
    wall.band(0, b - a, 2.71, 2.81, 0.16, silver);
    band(a, b, 0, 0.51, 0, precast, -0.44);
    band(a, b, 0.51, 0.59, 0.055, cornice, -0.45);
  }
  for (const t of [0, w - 1.08]) band(t, t + 1.08, 0, 3.82, 0.027, stone, -0.47);
  band(0, w, 3.82, 5.18, 0.053, stone, -0.37);
  band(0, w, 5.18, 5.29, 0.16, slate, -0.43);
  band(entry - 2.1, entry + 2.1, 3.47, 3.69, 1.26, slate, -1.62);
  band(entry - 2.1, entry + 2.1, 3.69, 3.82, 1.3, silver, -1.62);
  // Step the coping down along the blue brick returns. Leave the
  // lower wall solid beside the narrow lane and group high steel lights.
  for (const [a, b] of [[cut, p[1]], [p[2], p[3]]]) {
    const side = face(mass, a, b);
    const n = 4, pitch = (side.length - 3.6) / n;
    brickFace(bricks, a, b, 4.69, officeGlass[2]);
    side.band(0, side.length, 4.69, 4.98, 0.04, officeGlass[1], -0.32);
    side.band(0, side.length, 4.98, 5.09, 0.13, slate, -0.38);
    for (let i = 0; i < n; i++) {
      const x = 1.8 + (i + 0.5) * pitch;
      lights(glass, side, x - 1.59, x + 1.59, 2.08, 3.77, 3, slate, i);
      side.band(x - 1.69, x + 1.69, 1.96, 2.08, 0.16, cornice);
    }
  }
  const rear = [cut, p[3], p[4], p[5], p[0]];
  annexWing(mass, bricks, rear, 6.06);
  brickFace(bricks, cut, p[3], 6.06, officeGlass[1], 4.69);
  roofSheets(decks, rear, 6.09, 0);
  roofRoom(mass, f.rect(2, 14, -28, -35.7), 6.06, 8.41, silver);
}
