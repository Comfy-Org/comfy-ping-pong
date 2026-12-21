import * as THREE from 'three';
import { artsBlock } from './GranbyArts.js';
import { FRONTAGE } from '../materials.js';
import { around, brickBlock, brickFace, face, shopWindows, windowBay } from './StreetFront.js';

const { masonry, lintel, precast, cornice, slate, patina, lancet, recess, sky, windows, awnings } = FRONTAGE;

// From the north edge to the bend at York. The parallel narrow lots
// present their short ends to Granby. The deeper ones turn the corner.
const blocks = new Map([
  // OSM way, storeys, brick tint, main face, other public faces
  [407402862, [3, 1, 2, [1]]],
  [407402935, [3, 2, 6, [7, 8]]],
  [407402879, [2, 0, 1, [2, 8]]],
  [407402586, [2, 3, 2, [1, 3]]],
  [407402524, [3, 0, 2, [1, 3]]],
]);

// The arch and the fanlight use the existing stone and shop-glass
// batches. The sill and spring line remain aligned with the square bays.
function fanlight(granby, f, x, y, half) {
  const [a, b] = f.point(x, 0.12), [c, d] = f.point(x, 0.24);
  const turn = Math.atan2(c - a, d - b);
  const rise = 0.93;
  const fan = new THREE.CircleGeometry(half, 16, 0, Math.PI);
  const stone = new THREE.RingGeometry(half, half + 0.22, 16, 1, 0, Math.PI);
  granby.glass.add(fan.scale(1, rise / half, 1), a, y, b, turn);
  granby.stone.add(stone.scale(1, rise / half, 1), c, y, d, turn);
  f.band(x - 0.13, x + 0.13, y + rise - 0.08, y + rise + 0.31, 0.34, lintel);
}

// Upper workshop windows have a dark steel grid behind the stone trim.
function loftWindow(f, x, w, bottom, head, seed) {
  const { band, panel } = f;
  const left = x - w / 2, right = x + w / 2;
  const n = Math.max(3, Math.round(w / 0.82));
  panel(left, right, bottom, head, slate, 0.055);
  for (let j = 0; j < n; j++) {
    const l = left + j * w / n, r = l + w / n;
    panel(l + 0.049, r - 0.049, bottom + 0.09, head - 0.09, windows[(seed + j) % 3],
      0.084, (seed + j) % 13 ? sky : FRONTAGE.shop);
  }
  for (const ratio of [0.35, 0.74]) {
    const y = bottom + (head - bottom) * ratio;
    panel(left, right, y, y + 0.083, slate, 0.11);
  }
  band(left - 0.15, right + 0.15, bottom - 0.17, bottom, 0.34, precast);
}

// A stepped centre above the door with a recessed brick tablet. Set
// the fins and canopy clear of the pavement, even on a short return.
function entrance(mass, f, x, width, top, tone, metal) {
  const { band, panel, rect } = f;
  const half = width / 2;
  band(x - half, x + half, 3.16, 3.36, 2.05, metal);
  band(x - half - 0.08, x + half + 0.08, 3.36, 3.46, 2.13, lintel);
  for (const side of [-1, 1]) {
    const t = x + side * (half - 0.24);
    const strut = (out) => rect(t - 0.042, t + 0.042, out, out - 0.085);
    mass.loft(strut(1.86), strut(0.19), 3.46, 4.64, slate, { cap: true });
    band(t - 0.19, t + 0.19, 3.46, top + 1.07, 0.45, lintel, -0.45);
    band(t - 0.23, t + 0.23, top + 1.07, top + 1.25, 0.55, metal, -0.53);
  }
  band(x - half, x + half, top, top + 1.51, 0.2, tone, -0.92);
  band(x - half - 0.12, x + half + 0.12, top + 1.51, top + 1.71, 0.41, lintel, -1.02);
  const w = half * 0.62;
  band(x - w, x + w, top + 1.71, top + 2.24, 0.19, tone, -0.88);
  band(x - w - 0.1, x + w + 0.1, top + 2.24, top + 2.42, 0.32, precast, -1);
  panel(x - w, x + w, top + 0.53, top + 1.28, recess, 0.23);
  for (let i = -3; i <= 3; i++) {
    const t = x + i * w / 4;
    band(t - 0.076, t + 0.076, top + 0.53, top + 1.28, 0.32, precast);
  }
}

function elevation(granby, f, top, floors, tint, main, shops, arches) {
  const { length: w, band, panel } = f;
  if (w < 2.6) return;
  // On main elevations an odd bay count puts the doors on axis.
  const count = (w - 0.6) / (shops ? 5.2 : 5.9);
  const n = main ? 2 * Math.round((count - 1) / 2) + 1 : Math.max(1, Math.round(count));
  const pitch = (w - 0.6) / n;
  const level = 4.54, dy = (top - 0.97 - level) / (floors - 1);
  const metal = tint % 2 ? lancet : slate;
  const entry = main ? Math.floor(n / 2) : -1;
  band(0, w, 0, 0.42, 0.12, cornice);
  band(0, w, 3.94, 4.18, 0.32, metal);
  band(0, w, 4.18, 4.42, 0.46, lintel);
  band(0, w, top - 0.66, top - 0.32, 0.24, precast);
  band(0, w, top - 0.32, top - 0.16, 0.37, metal);
  band(-0.21, w + 0.21, top - 0.16, top + 0.19, 0.67, lintel, -0.58);
  for (let j = 0; j <= n; j++) {
    const a = 0.3 + j * pitch;
    band(a - 0.25, a + 0.25, 0, level, 0.204, precast);
    band(a - 0.19, a + 0.19, level, top - 0.67, 0.27, masonry[tint]);
    band(a - 0.31, a + 0.31, top - 1.03, top - 0.56, 0.38, lintel);
    if (j === n) break;
    const x = a + pitch / 2;
    if (shops) {
      const door = j === entry || (!main && j === 1);
      shopWindows(f, x, pitch - 0.59, door);
      if (!door) {
        const [px, pz] = f.point(x, 0.135);
        const [u, v] = f.point(x + 1, 0.135);
        granby.glass.add(new THREE.PlaneGeometry(pitch - 0.78, 2.17), px, 1.56, pz, Math.atan2(v - pz, px - u));
        for (const t of [a + pitch / 3, a + pitch * 2 / 3]) {
          band(t - 0.048, t + 0.048, 0.41, 2.78, 0.18, metal);
        }
      }
      if (j !== entry) {
        const awning = (d) => f.rect(a + 0.23, a + pitch - 0.23, d, 0);
        const tone = awnings[tint];
        granby.mass.loft(awning(1.26), awning(0.22), 3.19, 3.93, tone, { cap: true, soffit: true });
        band(a + 0.23, a + pitch - 0.23, 2.98, 3.19, 1.26, tone);
      }
    } else {
      panel(a + 0.32, a + pitch - 0.32, 0.75, 3.81, recess, 0.072, windows[1]);
      for (const x of [a + pitch / 3, a + pitch * 2 / 3]) panel(x - 0.05, x + 0.05, 0.75, 3.81, slate, 0.1);
    }
    for (let k = 1; k < floors; k++) {
      const bottom = level + (k - 1) * dy + 0.48;
      const arched = arches && k === floors - 1;
      const head = level + k * dy - (arched ? 1.32 : 0.27);
      const width = pitch - 1.18;
      if (arched || tint % 2 === 0) {
        loftWindow(f, x, width, bottom, head, j + 3 * k);
        if (arched) fanlight(granby, f, x, head, width / 2);
      } else {
        windowBay(f, x, width, bottom, head - bottom, j + k, 0, 3);
        band(x - width / 2 - 0.18, x + width / 2 + 0.18, head, head + 0.2, 0.3, lintel);
      }
    }
  }
  if (main) entrance(granby.mass, f, 0.3 + pitch * (entry + 0.5), pitch, top, masonry[tint], metal);
}

// A row of roof lights with a glazed steep pitch over the studios.
function lights(mass, f, top, count, depth, end = 2) {
  const width = (f.length - 2 - end) / count;
  for (let j = 0; j < count; j++) {
    const l = 2 + j * width;
    const outline = (a, b) => f.rect(l + a, l + b, -2, -depth);
    mass.loft(outline(0, width - 0.12), outline(0.63, 0.81), top, top + 2.46, slate, { cap: true });
    const glass = (t) => f.rect(l + t, l + t + 0.09, -2.17, -depth + 0.17);
    mass.loft(glass(0.021), glass(0.55), top + 0.25, top + 2.29, sky);
    f.band(l + 0.53, l + 0.93, top + 2.44, top + 2.56, -1.91, patina, -depth - 0.1);
  }
}

// The corner at the cross street is visible down both sidewalks.
// A glazed roof lantern sits clear of the adjoining sawtooth bays.
function cornerLantern(mass, f, top) {
  const x = f.length - 4.15;
  const square = (r) => f.rect(x - r, x + r, -3.92 + r, -3.92 - r);
  const drum = square(3.27);
  mass.block(drum, { base: top, top: top + 3.06, tone: masonry[0] });
  around(mass, drum, ({ length, band, panel }) => {
    panel(0.45, length - 0.45, top + 0.61, top + 2.63, slate, 0.052);
    for (let j = 0; j < 5; j++) {
      const l = 0.5 + j * 1.11;
      panel(l, l + 0.98, top + 0.73, top + 2.51, windows[j % 3], 0.08, sky);
    }
    band(0, length, top + 0.39, top + 0.61, 0.24, precast);
    band(0, length, top + 2.64, top + 2.95, 0.31, lintel);
  });
  mass.loft(square(3.9), square(1.12), top + 3.06, top + 5.41, patina, { cap: true, soffit: true });
  mass.block(square(1.23), { base: top + 5.41, top: top + 5.62, tone: lancet, edges: false });
}

// The workshop set back across the lot is on axis with the northbound
// walk. Follow the rounded south corner with continuous sill courses.
function workshop({ mass, brick }, { ring, top }) {
  brickBlock(mass, brick, ring, top, masonry[4]);
  around(mass, ring, (f, i) => {
    const { length: w, band } = f;
    if (i === 3) return; // shared north wall
    const entry = i === ring.length - 1;
    for (const y of [0, 4.24, 8.46, 12.68]) {
      band(0, w, y, y + 0.4, y ? 0.31 : 0.16, precast);
      band(0, w, y + 0.4, y + 0.55, y ? 0.48 : 0.2, lancet);
    }
    band(-0.08, w + 0.08, top - 0.17, top + 0.22, 0.56, lintel, -0.42);
    if (w < 3) return;
    const n = entry ? 3 : Math.max(1, Math.round(w / 5.6));
    const pitch = w / n;
    for (let j = 0; j < n; j++) {
      const x = (j + 0.5) * pitch;
      if (entry && j === 1) {
        shopWindows(f, x, pitch - 0.94, true);
        entrance(mass, f, x, pitch, top, masonry[4], lancet);
      } else {
        windowBay(f, x, pitch - 1.02, 0.83, 2.92, j, 0, 4);
      }
      for (const y of [5.15, 9.37]) loftWindow(f, x, pitch - 0.64, y, y + 2.8, j);
    }
    if (entry) lights(mass, f, top, 3, 13);
  });
  const long = face(mass, ring[5], ring[6]);
  for (let i = 0; i < 3; i++) {
    const a = 5 + i * 16;
    const roof = (inset) => long.rect(a + inset, a + 12 - inset, -5 - inset, -22 + inset);
    mass.loft(roof(0), roof(1.4), top, top + 2.53, windows[1], { cap: true });
    long.band(a + 1.12, a + 10.88, top + 2.51, top + 2.76, -6.12, slate, -20.88);
  }
}

// The two-storey office at 118 W Bute backs onto the exchange. Its
// pale walls wrap from the green to the glass-block entrance on Bute.
function buteOffice({ mass, formwork, brick }, { ring, top }) {
  mass.block(ring, { top, tone: precast, roof: FRONTAGE.roofs[2] });
  around(mass, ring, (f, i) => {
    if (i === 0 || i === 6) return;
    const w = f.length;
    f.band(0, w, top, top + 0.34, 0.12, lintel, -0.25);
    if (w < 2) return;
    brickFace(formwork, f.point(0), f.point(w), top, lintel, 0, { scale: 0.47 });
    brickFace(brick, f.point(0, 0.03), f.point(w, 0.03), 0.71, masonry[1]);
    const bays = i === 4 ? 5 : i === 2 ? 2 : 3;
    for (let j = 0; j < bays; j++) {
      const x = w * (j + 0.5) / bays;
      if (i === 5 && j === 1) {
        shopWindows(f, x, 3.44, true);
        f.panel(x - 1.66, x + 1.66, 3.72, 7.93, windows[1], 0.07, sky);
        for (let n = 1; n < 10; n++) {
          const t = x - 1.66 + n * 0.332;
          f.panel(t, t + 0.035, 3.72, 7.93, lintel, 0.1);
        }
        for (let y = 4; y < 7.93; y += 0.33) f.panel(x - 1.66, x + 1.66, y, y + 0.035, lintel, 0.11);
        f.band(x - 1.84, x + 1.84, 3.45, 3.74, 1.14, cornice);
        continue;
      }
      for (const y of [1.1, 5.04]) windowBay(f, x, w / bays - 1.17, y, 2.11, j, 0, 3);
    }
  });
}

export function addGranbyApproach(granby, b) {
  if (b.id === 407403198) {
    artsBlock(granby, b.ring);
    return true;
  }
  if (b.id === 408722026) {
    buteOffice(granby, b);
    return true;
  }
  if (b.id === 407402598) {
    workshop(granby, b);
    return true;
  }
  const spec = blocks.get(b.id);
  if (!spec) return false;
  const [floors, tint, front, sides] = spec;
  const { mass, brick } = granby;
  const { ring, id, top } = b;
  brickBlock(mass, brick, ring, top, masonry[tint]);
  around(mass, ring, (f, i) => {
    // The two north buildings share an almost continuous party wall.
    if ((id === 407402862 && i === 3) || (id === 407402935 && i === 5)) return;
    const main = i === front, shops = main || sides.includes(i);
    elevation(granby, f, top, floors, tint, main, shops, shops && (id === 407402862 || id === 407402879));
  });
  const f = face(mass, ring[front], ring[front + 1]);
  if (id === 407402879) {
    cornerLantern(mass, f, top);
    lights(mass, f, top, 3, 18, 8.5);
  } else if (id === 407402586) {
    lights(mass, f, top, 3, 18);
  } else {
    const x = f.length * 0.54;
    f.band(x - 3.7, x + 3.7, top, top + 2.75, -4, masonry[tint], -9);
    f.band(x - 3.3, x + 3.3, top + 0.64, top + 2.18, -3.95, windows[1], -4);
    f.band(x - 4.04, x + 4.04, top + 2.75, top + 3.05, -3.6, slate, -9.35);
  }
  return true;
}

// The opposite block continues past the north map boundary. Only
// the two complete Granby elevations receive new geometry.
export function northStudios(granby, { ring, top }) {
  for (let i = 0; i < 2; i++) {
    const a = ring[i], b = ring[i + 1];
    brickFace(granby.brick, a, b, top, masonry[0]);
    const f = face(granby.mass, a, b);
    elevation(granby, f, top, 3, 0, i === 0, true, i === 1);
    if (i === 1) lights(granby.mass, f, top, 8, 10);
  }
}
