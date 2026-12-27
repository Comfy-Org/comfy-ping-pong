import { FRONTAGE } from '../materials.js';
import { roofSheets } from './parts.js';
import { around, face, brickFace, lights, sash, canopy, windowBay } from './StreetFront.js';
import { bar, doors, fanlight } from './NorthTrim.js';

const { lintel, precast, bronze, cornice, slate, recess, stone, patina, masonry, roofs, windows } = FRONTAGE;
const [red, clay, brown, buff] = masonry;
const belt = 8.35, pitch = 3.22, eaves = belt + 5 * pitch;

// The Loraine's bays stop one floor short of the eaves. Splay the
// two side lights back into the brick and taper the seat into the belt.
function oriel(mass, glass, f, x, floors = 4) {
  const outline = (d, reach = 0.86) => [
    f.point(x - 1.68 - d), f.point(x - 1.08 - d, reach + d),
    f.point(x + 1.08 + d, reach + d), f.point(x + 1.68 + d),
  ];
  const shell = outline(0);
  mass.loft(outline(-0.24, 0.49), shell, belt - 0.17, belt + 0.38, precast, { soffit: true });
  mass.block(shell, { base: belt + 0.38, top: belt + pitch * floors, tone: bronze });
  for (let i = 0; i < floors; i++) {
    const y = belt + pitch * i;
    for (let j = 0; j < 3; j++) {
      const w = face(mass, shell[j], shell[j + 1]);
      lights(glass, w, 0.055, w.length - 0.055, y + 0.49, y + 2.84, j === 1 ? 2 : 1, bronze, i + j);
      w.panel(0, w.length, y + 1.71, y + 1.8, bronze, 0.1);
      if (i) w.panel(0.09, w.length - 0.09, y - 0.16, y + 0.33, stone, 0.035);
    }
    mass.block(outline(0.095), { base: y + 0.36, top: y + 0.51, tone: bronze, soffit: true });
    mass.block(outline(0.065), { base: y + 2.82, top: y + 2.97, tone: bronze });
  }
  const head = belt + floors * pitch;
  mass.loft(shell, outline(0.21), head - 0.16, head + 0.1, bronze, { cap: true });
}

function arch(mass, glass, f, x, r, entry) {
  const y = 3.1;
  lights(glass, f, x - r, x + r, entry ? 0 : 0.47, y, 2, bronze);
  if (entry) doors(f, x, r - 0.07, bronze);
  else f.band(x - r - 0.09, x + r + 0.09, 0.33, 0.49, 0.17, cornice);
  const cut = a => {
    const w = Math.max(0.005, r * Math.cos(a));
    return f.rect(x - w, x + w, 0.088, 0);
  };
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 12, b = (i + 1) * Math.PI / 12;
    const low = y + r * Math.sin(a), high = y + r * Math.sin(b);
    mass.loft(cut(a), cut(b), low, high, windows[2]);
    for (const s of [-r, r]) {
      bar(mass, f, x + s * Math.cos(a), low, x + s * Math.cos(b), high, 0.12, 0.18, bronze);
    }
  }
  fanlight(mass, f, x, y, r, bronze);
  mass.loft(f.rect(x - 0.11, x + 0.11, 0.21, 0), f.rect(x - 0.18, x + 0.18, 0.21, 0),
    y + r - 0.07, y + r + 0.28, lintel, { cap: true, soffit: true });
}

function elevation(mass, glass, f, granby) {
  const w = f.length, n = granby ? 5 : 11, span = (w - 1.2) / n;
  const centre = j => 0.6 + (j + 0.5) * span;
  f.panel(0, w, 0, 4.85, precast, 0.032, lintel);
  f.panel(0, w, 4.91, belt - 0.42, clay, 0.033);
  for (let j = 0; j < 10; j++) f.panel(0, w, 0.46 * j, 0.46 * j + 0.034, cornice, 0.041);
  f.band(0, w, 4.61, 4.83, 0.38, cornice);
  f.band(0, w, 4.83, 4.98, 0.51, lintel);
  for (let j = 0; j < 6; j++) f.band(0, w, 5 + j * 0.5, 5.35 + j * 0.5, 0.056, precast);
  f.band(0, w, belt - 0.49, belt - 0.23, 0.29, precast);
  f.band(0, w, belt - 0.23, belt, 0.45, lintel);

  for (let j = 0; j < n; j++) {
    const x = centre(j), central = j === (n - 1) / 2;
    arch(mass, glass, f, x, span * 0.351, central);
    sash(glass, f, x, 1.31, 5.42, 7.53, j, 0.055);
    f.band(x - 0.87, x + 0.87, 5.27, 5.43, 0.24, lintel);
  }
  // Two oriels on each street, paired sashes between them on the
  // long return. The main axis carries a pale surround up to the attic.
  const bays = granby ? [3.22, w - 3.22] : [centre(1), centre(n - 2)];
  for (const x of bays) oriel(mass, glass, f, x);
  const flat = granby ? [w / 2] : Array.from({ length: 7 }, (_, i) => centre(i + 2));
  for (let i = 0; i < 5; i++) {
    const y = belt + i * pitch;
    for (const x of i === 4 ? [...flat, ...bays] : flat) {
      const axis = Math.abs(x - w / 2) < 0.1;
      if (axis) f.band(x - 1.22, x + 1.22, y, y + pitch, 0.092, precast);
      sash(glass, f, x, axis ? 1.65 : 1.27, y + 0.58, y + 2.64, i, axis ? 0.1 : 0);
      f.band(x - 1, x + 1, y + 0.43, y + 0.58, axis ? 0.47 : 0.18, lintel);
      if (axis) f.band(x - 1.16, x + 1.16, y + 2.74, y + 2.97, 0.32, lintel);
    }
  }
  for (const end of [0, w]) {
    for (let i = 0; i < 29; i++) {
      const a = i * 0.55 + belt, d = i % 2 ? 0.56 : 0.84;
      f.band(end ? w - d : 0, end || d, a, a + 0.51, 0.13, lintel);
    }
  }
  f.band(0, w, eaves - 0.47, eaves - 0.29, 0.33, precast);
  f.band(0, w, eaves - 0.29, eaves + 0.22, 0.39, bronze);
  for (let x = 0.32; x < w; x += 0.82) f.band(x - 0.1, x + 0.1, eaves - 0.22, eaves + 0.23, 0.83, stone, 0.34);
  const l = granby ? 0 : -1.09, r = granby ? w : w + 0.8;
  f.band(l, r, eaves + 0.22, eaves + 0.47, 1.09, bronze, -0.28);
  f.band(l, r, eaves + 0.47, eaves + 0.59, 1.13, cornice, -0.28);
}

function loraine(mass, bricks, decks, ring, glass) {
  mass.block(ring, { top: eaves + 0.22, tone: red, roof: roofs[1] });
  roofSheets(decks, ring, eaves + 0.255, 6);
  around(mass, ring, (f, i) => {
    brickFace(bricks, ring[i], ring[(i + 1) % ring.length], eaves, red, i === 5 || i === 6 ? 4.8 : 0);
    if (i === 5 || i === 6) {
      elevation(mass, glass, f, i === 5);
      return;
    }
    f.band(0, f.length, eaves, eaves + 0.55, 0.12, cornice, -0.32);
    const n = Math.floor(f.length / 3);
    for (let k = 0; k < 5; k++) for (let j = 0; j < n; j++) {
      const y = belt + k * pitch;
      windowBay(f, (j + 0.5) * f.length / n, 1.39, y + 0.53, 2.12, j + k);
    }
    if (i === 7) for (let j = 0; j < n; j++) {
      windowBay(f, (j + 0.5) * f.length / n, 1.6, 1.02, 2.2, j);
      windowBay(f, (j + 0.5) * f.length / n, 1.39, 5.42, 2.11, j);
    }
    // The iron return stair clears the low shop roof next door.
    if (i !== 4) return;
    const x = f.length - 4.6;
    for (let k = 0; k < 4; k++) {
      const y = belt + (k + 1) * pitch;
      f.band(x, x + 4.5, y - 0.19, y, 1.38, slate);
      f.band(x, x + 4.5, y + 0.95, y + 1.03, 1.39, slate, 1.27);
      for (let j = 0; j <= 15; j++) f.band(x + j * 0.3, x + j * 0.3 + 0.04, y, y + 0.96, 1.34, slate, 1.29);
      for (const end of [x, x + 4.45]) f.band(end, end + 0.05, y + 0.95, y + 1.03, 1.37, slate);
      if (k === 3) break;
      for (const h of [0, 0.93]) bar(mass, f, x + 0.6, y + h, x + 3.9, y + pitch + h, 0.12, 1.06, slate);
      for (let j = 1; j < 16; j++) {
        const t = x + 0.6 + j * 3.3 / 16, level = y + j * pitch / 16;
        f.band(t - 0.12, t + 0.12, level - 0.05, level, 1.05, slate, 0.31);
      }
    }
  });
  const f = face(mass, ring[6], ring[7]);
  for (const [l, r, depth, h] of [[6, 11, 9, 2.65], [11, 24, 8, 1.22], [26, 31, 10, 2.1]]) {
    const top = eaves + h;
    mass.block(f.rect(l, r, -4, -depth), { base: eaves + 0.22, top, tone: brown });
    mass.block(f.rect(l - 0.18, r + 0.18, -3.82, -depth - 0.18), { base: top, top: top + 0.17, tone: roofs[0] });
  }
}

// Front edge, storefront count, upper storeys, wall, trim. Keep the
// splayed end at College and the two narrow party-wall lots distinct.
const row = new Map([
  [408624588, [3, 1, 1, brown, bronze]],
  [408624586, [3, 2, 2, buff, patina]],
  [408624587, [1, 1, 1, red, slate]],
  [408624589, [0, 3, 3, brown, bronze]],
  [613609608, [2, 1, 1, clay, patina]],
]);

function shop(mass, glass, f, x, span, trim, shade) {
  const l = x - span / 2 + 0.23, r = x + span / 2 - 0.23;
  // Cut the shop window back to a pair of inset doors. Each cheek
  // faces across the entrance, with a continuous transom overhead.
  const entry = [f.point(x - 1.46), f.point(x - 1, -1), f.point(x + 1, -1), f.point(x + 1.46)];
  const wall = face(mass, entry[1], entry[2]);
  lights(glass, wall, 0, 2, 0, 3.12, 2, trim);
  doors(wall, 1, 0.93, trim);
  for (const [a, b] of [[f.point(l), entry[0]], [entry[0], entry[1]], [entry[2], entry[3]], [entry[3], f.point(r)]]) {
    const w = face(mass, a, b);
    lights(glass, w, 0, w.length, 0.46, 3.12, w.length > 1.6 ? 2 : 1, trim);
    w.band(0, w.length, 0.36, 0.46, 0.115, precast);
    w.panel(0, w.length, 0.02, 0.36, recess, 0.056, trim);
  }
  lights(glass, f, l, r, 3.12, 4.04, 9, trim);
  for (const p of [l, r]) f.band(p - 0.086, p + 0.086, 0, 4.1, 0.17, trim);
  if (shade) canopy(mass, f, l, r, 3.04, 3.92, 1.31, trim);
  else f.band(l, r, 3.03, 3.14, 0.54, trim);
  return entry;
}

export function granbyTazewell(mass, bricks, decks, { id, ring }, glass) {
  if (id === 408624585) {
    loraine(mass, bricks, decks, ring, glass);
    return true;
  }
  if (id === 408624575) {
    tazewell(mass, bricks, decks, ring, glass);
    return true;
  }
  if (id === 408624576) {
    merchantRow(mass, bricks, decks, ring, glass);
    return true;
  }
  const spec = row.get(id);
  if (!spec) return false;
  const [front, count, floors, tone, trim] = spec;
  const corner = id === 408624588;
  const f = face(mass, ring[front], ring[corner ? 5 : (front + 1) % ring.length]);
  const span = f.length / count, high = 4.56 + floors * 3.61;
  const base = ring.slice();
  const entries = [];
  for (let i = 0; i < count; i++) {
    const x = (i + 0.5) * span;
    entries.push(...shop(mass, glass, f, x, span, trim, trim === patina || corner));
    const step = (span - 0.88) / 3;
    for (let j = 0; j < floors; j++) {
      const y = 4.6 + j * 3.61;
      for (const d of [-step, 0, step]) {
        const p = x + d, w = step * 0.64;
        sash(glass, f, p, w, y + 0.44, y + 2.89, i + j);
        f.band(p - w / 2 - 0.17, p + w / 2 + 0.17, y + 2.98, y + 3.2, 0.22, precast);
      }
      f.band(x - span / 2 + 0.36, x + span / 2 - 0.36, y + 0.23, y + 0.44, 0.28, lintel);
    }
    const crown = high + (count === 3 && i === 1 ? 1.65 : trim === patina ? 0.89 : 0.45);
    const l = i * span, r = l + span;
    f.band(l, r, high, crown, 0.12, tone, -0.45);
    f.band(l, r, crown, crown + 0.16, 0.23, lintel, -0.5);
    for (const p of [l + 0.16, r - 0.16]) {
      f.band(p - 0.15, p + 0.15, 4.32, crown + 0.21, 0.29, tone);
      f.band(p - 0.16, p + 0.16, crown + 0.21, crown + 0.38, 0.34, precast, -0.3);
    }
  }
  base.splice(front + 1, corner ? 1 : 0, ...entries);
  mass.block(base, { top: 3.12, tone: stone });
  mass.block(ring, { base: 3.12, top: high, tone, roof: roofs[1], soffit: true });
  roofSheets(decks, ring, high + 0.035, front);
  f.band(0, f.length, 4.04, 4.35, 0.34, trim);
  f.band(0, f.length, 4.35, 4.47, 0.46, lintel);
  f.band(0, f.length, high - 0.28, high, 0.54, trim);
  f.band(0, f.length, high, high + 0.13, 0.62, precast, 0.12);

  around(mass, ring, (w, i) => {
    const street = i === front || (corner && i === 4);
    brickFace(bricks, ring[i], ring[(i + 1) % ring.length], high, tone, street ? 4 : 0);
    if (street) return;
    w.band(0, w.length, high - 0.05, high + 0.32, 0.03, cornice, -0.28);
    if (w.nx > -0.85 && !(corner && (i === 1 || i === 2))) return;
    const bays = Math.max(1, Math.round(w.length / 3.9));
    for (let j = 0; j < bays; j++) {
      const x = (j + 0.5) * w.length / bays;
      if (corner) lights(glass, w, x - 1.1, x + 1.1, 0.52, 3.51, 2, trim);
      for (let k = 0; k < floors; k++) {
        windowBay(w, x, 1.36, 5.15 + k * 3.61, 2.09, j + k);
      }
    }
  });
  if (count === 3) {
    const upper = f.rect(3, f.length - 3, -4, -26);
    mass.block(upper, { base: high, top: high + 3.36, tone: brown });
    around(mass, upper, (wall, i) => {
      const n = Math.round(wall.length / 3.6);
      for (let j = 0; j < n; j++) windowBay(wall, (j + 0.5) * wall.length / n, 1.86, high + 0.74, 1.98, i + j);
      wall.band(0, wall.length, high + 3.1, high + 3.53, 0.37, cornice, -0.13);
    });
    roofSheets(decks, upper, high + 3.4, 0);
  }
  return true;
}

// At Brooke the top storey belongs to the street wall. The bronze bays
// stop below it and the bracketed cornice turns the full corner above.
function tazewell(mass, bricks, decks, ring, glass) {
  const high = belt + 4 * pitch;
  const base = [];
  around(mass, ring, (f, i) => {
    base.push(ring[i]);
    const w = f.length;
    if (i !== 0 && i !== 4) {
      brickFace(bricks, ring[i], ring[i + 1], high, red, 0, {});
      f.band(0, w, high, high + 0.57, 0.05, bronze, -0.34);
      // The upper return clears the lower row of shops to the north.
      if (i === 1) return;
      const bays = i === 2 ? 7 : 9;
      for (let k = i === 2 ? -1 : 1; k < 4; k++) {
        const sill = i === 3 && k === 1 ? 12.92 : belt + k * pitch + 0.5;
        for (let j = 0; j < bays; j++) {
          windowBay(f, w * (j + 0.5) / bays, 1.29, sill, Math.min(2.05, belt + (k + 1) * pitch - sill - 0.36), j + k + 1);
        }
      }
      return;
    }
    const granby = i === 4, n = granby ? 7 : 10;
    const span = (w - 1.44) / n;
    const axis = j => 0.72 + span * (j + 0.5);
    if (granby) {
      for (let j = 0; j < 3; j++) {
        base.push(...shop(mass, glass, f, w * (j + 0.5) / 3, w / 3, bronze, j !== 1));
      }
    } else {
      // The side wall changes from the corner display to tall arched
      // openings and a recessed pair of doors half way along Brooke.
      const end = axis(4);
      base.push(...shop(mass, glass, f, end / 2, end, bronze, true));
      for (let j = 5; j < n; j++) arch(mass, glass, f, axis(j), 0.96, j === 6);
      for (let j = 0; j < 5; j++) {
        const l = end + j * span;
        f.band(l, l + span - 1.12, 0, 4.27, 0.042, precast);
      }
    }
    brickFace(bricks, ring[i], ring[(i + 1) % ring.length], high, red, 4.3);
    f.band(0, w, 4.04, 4.34, 0.32, bronze);
    f.band(0, w, 4.34, 4.65, 0.5, lintel);
    // Limestone courses stop in the reveals of the striped piano nobile.
    for (let j = 0; j <= n; j++) {
      const l = j ? axis(j - 1) + 0.83 : 0, r = j === n ? w : axis(j) - 0.83;
      for (let k = 0; k < 5; k++) {
        const y = 4.79 + k * 0.67;
        f.band(l, r, y, y + 0.27, 0.12, precast);
      }
    }
    f.band(0, w, belt - 0.32, belt, 0.38, lintel);
    for (let j = 0; j < n; j++) {
      const x = axis(j), bay = j === 1 || j === n - 2;
      if (bay) oriel(mass, glass, f, x, 3);
      for (let k = -1; k < 4; k++) {
        if (bay && k >= 0 && k < 3) continue;
        const y = belt + k * pitch;
        const centre = granby && j === 3;
        const bottom = y + (k < 0 ? -0.03 : 0.52);
        const half = centre ? 0.94 : 0.71;
        if (centre) f.band(x - 1.23, x + 1.23, y, y + pitch, 0.032, precast);
        lights(glass, f, x - half, x + half, bottom, y + 2.54, centre ? 2 : 1, bronze, k + 1 + j);
        f.panel(x - half, x + half, y + 1.51, y + 1.6, bronze, 0.092);
        f.band(x - half - 0.13, x + half + 0.13, bottom - 0.13, bottom, 0.21, cornice);
        if (centre || k < 0 || (bay && k === 3)) {
          mass.loft(f.rect(x - half, x + half, 0.16, 0), f.rect(x - half - 0.24, x + half + 0.24, 0.22, 0),
            y + 2.54, y + 2.86, precast, { cap: true });
          f.band(x - 0.16, x + 0.16, y + 2.5, y + 2.96, 0.26, lintel);
        }
      }
    }
    for (const end of [0, w]) {
      for (let j = 0; j < 24; j++) {
        const y = belt + j * pitch / 6, d = j % 2 ? 0.56 : 0.91;
        f.band(end ? w - d : 0, end || d, y, y + 0.50, 0.14, lintel);
      }
    }
    f.band(0, w, high - 0.36, high - 0.18, 0.38, precast);
    f.band(0, w, high - 0.18, high + 0.37, 0.43, bronze);
    const count = Math.round(w / 0.92);
    for (let j = 0; j < count; j++) {
      const x = w * (j + 0.5) / count;
      mass.loft(f.rect(x - 0.12, x + 0.12, 0.55, 0.4), f.rect(x - 0.15, x + 0.15, 1.08, 0.4),
        high - 0.11, high + 0.37, bronze, { soffit: true });
    }
    const l = granby ? 0 : -1.26;
    f.band(l, w, high + 0.37, high + 0.67, 1.26, bronze, -0.32);
    f.band(l, w, high + 0.67, high + 0.78, 1.31, slate, -0.38);
  });
  mass.block(base, { top: 3.12, tone: precast });
  mass.block(ring, { base: 3.12, top: high, tone: precast, roof: roofs[1], soffit: true });
  roofSheets(decks, ring, high + 0.028, 0);
  const rear = face(mass, ring[2], ring[3]);
  const head = rear.rect(4.2, 11, -2.4, -7.5);
  mass.block(head, { base: high, top: high + 2.18, tone: brown });
  head.forEach((a, i) => brickFace(bricks, a, head[(i + 1) % head.length], high + 2.18, brown, high));
  mass.block(rear.rect(4, 11.2, -2.2, -7.7), { base: high + 2.18, top: high + 2.39, tone: slate });
}

// Wide shop windows and grouped factory lights on the lower adjoining
// block. Recess both upper floors together behind the masonry piers.
function merchantRow(mass, bricks, decks, ring, glass) {
  const f = face(mass, ring[0], ring[1]);
  const span = f.length / 3;
  const base = [ring[0]], upper = [ring[0]];
  for (let i = 0; i < 3; i++) {
    const x = (i + 0.5) * span, l = x - span / 2 + 0.46, r = x + span / 2 - 0.46;
    base.push(...shop(mass, glass, f, x, span, i === 1 ? bronze : slate, i !== 1));
    const a = f.point(l, -0.38), b = f.point(r, -0.38);
    upper.push(f.point(l), a, b, f.point(r));
    const bay = face(mass, a, b);
    for (const y of [4.52, 8.15]) {
      lights(glass, bay, 0, bay.length, y + 0.45, y + 3.08, 5, bronze, i);
      bay.panel(0, bay.length, y + 2.36, y + 2.47, bronze, 0.096);
      bay.band(0, bay.length, y + 0.29, y + 0.45, 0.63, precast);
      bay.band(0, bay.length, y + 3.08, y + 3.26, 0.46, stone);
    }
    const top = i === 1 ? 13.68 : 12.86;
    f.band(l - 0.46, r + 0.46, 11.72, top, 0.065, clay, -0.51);
    f.band(l - 0.46, r + 0.46, top, top + 0.18, 0.26, precast, -0.56);
    f.band(l, r, 12.07, top - 0.34, 0.13, brown);
  }
  base.push(...ring.slice(1));
  const frontEdges = upper.length;
  upper.push(...ring.slice(1));
  mass.block(base, { top: 3.12, tone: stone });
  mass.block(ring, { base: 3.12, top: 4.52, tone: bronze, soffit: true });
  mass.block(upper, { base: 4.52, top: 11.72, tone: red });
  mass.block(ring, { base: 11.72, top: 12.47, tone: red, roof: roofs[0], soffit: true });
  roofSheets(decks, ring, 12.5, 0);
  f.band(0, f.length, 4.04, 4.34, 0.32, bronze);
  f.band(0, f.length, 4.34, 4.52, 0.53, lintel);
  f.band(0, f.length, 11.52, 11.86, 0.54, precast, -0.42);
  around(mass, upper, (wall, j) => {
    const a = upper[j], b = upper[(j + 1) % upper.length];
    if (j < frontEdges) brickFace(bricks, a, b, 11.72, red, 4.52, {});
    else {
      brickFace(bricks, a, b, 12.47, red, 0, {});
      wall.band(0, wall.length, 12.47, 12.72, 0.05, precast, -0.35);
    }
  });
  const rear = face(mass, ring[3], ring[4]);
  for (const y of [1, 5.04, 8.67]) for (let i = 0; i < 6; i++) {
    windowBay(rear, (i + 0.5) * rear.length / 6, 1.55, y, 2.18, i);
  }
}
