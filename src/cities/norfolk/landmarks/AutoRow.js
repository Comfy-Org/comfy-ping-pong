import * as THREE from 'three';
import { olneyStudios, wilsonTheatre } from './Wilson.js';
import { museumApartments, renova } from './Magazine.js';
import { FRONTAGE } from '../materials.js';
import { around, brickBlock, face, shopWindows, windowBay } from './StreetFront.js';

const { lintel, cornice, silver, slate, recess, tires, masonry, windows, sky, roofs, precast, bronze } = FRONTAGE;
const red = FRONTAGE.paint[3];

// Glass and running bond join the existing street batches. The panes
// share a reflection across each bank of lights, interrupted by steel.
function showroomGlass(glass, f, a, b, n, depth) {
  const pitch = (b - a) / n;
  const [x, z] = f.point(a), [u, v] = f.point(b);
  const yaw = Math.atan2(v - z, x - u);
  for (let j = 0; j < n; j++) {
    const l = a + pitch * j, r = l + pitch;
    const pane = new THREE.PlaneGeometry(pitch - 0.086, 2.66);
    const uv = pane.attributes.uv;
    for (let k = 0; k < uv.count; k++) uv.setX(k, (3 - j % 4 + uv.getX(k)) / 4);
    const [px, pz] = f.point((l + r) / 2, depth);
    glass.add(pane, px, 1.82, pz, yaw);
    f.panel(l + 0.044, r - 0.044, 3.23, 4.18, windows[j % 3], depth, sky);
    f.band(l - 0.043, l + 0.043, 0.45, 4.23, depth + 0.081, slate, depth - 0.04);
    f.panel(l, r, 1.86, 1.92, slate, depth + 0.024);
  }
  f.band(a, b, 3.15, 3.23, depth + 0.063, slate, depth - 0.04);
}

// 795 Monticello. A shallow pitched metal roof over a red panel fascia.
// The loading wing steps in at the jog in the north property line.
function showroom({ mass, brick, glass }, { ring, top }) {
  const f = face(mass, ring[6], ring[7]);
  const { length: w, rect, point } = f;
  const c = w / 2;
  // The walk tightens towards Wilson. Pull the storefront back under
  // the eave instead of projecting the plinth onto the walk.
  const lower = ring.slice();
  lower[6] = point(0, -0.9);
  lower[7] = point(w, -0.9);
  brickBlock(mass, brick, lower, top, masonry[2], 6);
  const display = face(mass, lower[6], lower[7]);
  display.band(0, w, 0, 0.46, 0.16, red);
  display.band(0, w, 0.46, 4.23, 0.042, tires);
  for (const s of [-1, 1]) {
    const a = s < 0 ? 0.5 : c + 2.08, b = s < 0 ? c - 2.08 : w - 0.5;
    showroomGlass(glass, display, a, b, 7, 0.071);
    const x = s < 0 ? 0.25 : w - 0.25;
    display.band(x - 0.25, x + 0.25, 0, top, 0.208, tires);
  }
  shopWindows(display, c, 4.08, true);
  display.band(c - 2.16, c + 2.16, 3.87, 4.04, 1.39, slate);
  display.band(c - 2.18, c + 2.18, 4.04, 4.12, 1.42, silver);
  display.band(0, w, 4.2, top, 0.14, red);
  for (let j = 1; j < 20; j++) {
    const x = j * w / 20;
    display.panel(x - 0.018, x + 0.018, 4.25, top, bronze, 0.15);
  }
  for (const i of [5, 7]) {
    const side = face(mass, lower[i], lower[(i + 1) % lower.length]);
    const a = i === 5 ? side.length - 27 : 0;
    side.band(a, a + 27, 0, 0.46, 0.15, red);
    side.band(a, a + 27, 4.2, top, 0.14, red);
    side.band(a, a + 27, top - 0.16, top, 0.57, slate);
    side.band(a, a + 27, 0.46, 4.2, 0.04, tires);
    showroomGlass(glass, side, a + 0.3, a + 26.7, 14, 0.085);
    if (i === 7) for (const t of [32, 38, 44]) overheadDoor(side, t, 4.8);
  }
  // A closed gable and a separate projecting rake cast a continuous
  // shadow across the full width of the front.
  const ridge = top + 1.38;
  mass.loft(rect(0, w, -0.75, -28), rect(c - 0.08, c + 0.08, -0.75, -28), top, ridge, red, { cap: true });
  for (const s of [-1, 1]) {
    const eave = s < 0 ? 0 : w;
    const sheet = (x, a, b) => rect(x - 0.94, x + 0.94, a, b);
    mass.loft(sheet(eave, 0.63, -28.14), sheet(c, 0.63, -28.14),
      top - 0.04, ridge + 0.18, roofs[1], { cap: true, soffit: true });
    mass.loft(sheet(eave, 0.71, 0.57), sheet(c, 0.71, 0.57),
      top - 0.08, ridge + 0.2, slate, { cap: true, soffit: true });
    for (let j = 0; j < 21; j++) {
      const seam = (x) => rect(x - 0.22, x + 0.22, -0.16 - 1.4 * j, -0.22 - 1.4 * j);
      mass.loft(seam(eave), seam(c), top + 0.065, ridge + 0.23, silver, { cap: true });
    }
  }
  // High steel lights on the rear workshop.
  const rear = face(mass, ring[0], ring[1]);
  for (let i = 0; i < 5; i++) windowBay(rear, rear.length * (i + 0.5) / 5, 4.12, 2.51, 2.44, i, 0, 5);
  rear.band(0, rear.length, top, top + 0.46, 0.14, slate, -0.42);
}

function overheadDoor({ band, panel }, x, width) {
  const l = x - width / 2, r = x + width / 2;
  panel(l, r, 0, 3.89, slate, 0.056);
  for (let i = 0; i < 7; i++) {
    const y = 0.08 + i * 0.52;
    if (i === 3 || i === 4) {
      const step = (width - 0.23) / 5;
      for (let j = 0; j < 5; j++) {
        const a = l + 0.115 + j * step;
        panel(a, a + step - 0.056, y, y + 0.46, windows[0], 0.088, sky);
      }
    } else panel(l + 0.12, r - 0.12, y, y + 0.484, cornice, 0.085, silver);
  }
  for (const t of [l, r]) band(t - 0.09, t + 0.09, 0, 3.9, 0.18, recess);
  band(l - 0.24, r + 0.24, 3.89, 4.14, 0.37, lintel);
}

// 751. The smaller former service station has a broad floating slab
// over two service bays and a glazed office turning the south corner.
function serviceStation({ mass, brick }, { ring, top }) {
  brickBlock(mass, brick, ring, top, masonry[4]);
  around(mass, ring, (f, i) => {
    const { length: w, band, panel } = f;
    if (i === 3) {
      for (const x of [2.98, 8.24]) overheadDoor(f, x, 4.39);
      shopWindows(f, w - 3.8, 6.79, true);
    } else if (i === 0) {
      shopWindows(f, w * 0.4, w * 0.72, false);
      band(0.19, w * 0.79, 0, 0.44, 0.16, slate);
    } else {
      const n = i === 1 ? 4 : 2;
      for (let j = 0; j < n; j++) windowBay(f, (j + 0.5) * w / n, 3.3, 2.12, 1.13, j, 0, 4);
    }
    band(0, w, top - 0.45, top, 0.18, slate);
    const d = i === 3 ? 2.36 : 0.64;
    const l = i === 0 ? -2.36 : -0.64, r = i === 2 ? w + 2.36 : w + 0.64;
    band(l, r, top, top + 0.36, d, lintel, -0.36);
    band(l, r, top + 0.36, top + 0.49, d + 0.04, recess, -0.4);
    panel(0, w, top - 0.33, top - 0.2, silver, 0.2);
  });
  const f = face(mass, ring[3], ring[0]);
  f.band(11.1, 17.85, top, top + 1.23, -0.54, slate, -7.9);
  f.band(10.89, 18.06, top + 1.23, top + 1.39, -0.34, lintel, -8.08);
}

// Olney workshops. The long elevation looks across the service court
// to Monticello. Carry the stepped parapet round to the narrow street end.
function workshops({ mass, brick }, { ring, top }) {
  brickBlock(mass, brick, ring, top, masonry[0]);
  around(mass, ring, (f, i) => {
    const { length: w, band, panel } = f;
    if (w < 1) return;
    const high = i === 9 || i === 0;
    const cap = top + (high ? 0.94 : 0.42);
    band(0, w, top, cap, 0.04, masonry[2], -0.42);
    band(0, w, cap, cap + 0.17, 0.23, lintel, -0.53);
    if (w < 5) return;
    const n = Math.round(w / 6.24), pitch = w / n;
    for (let j = 0; j < n; j++) {
      const x = pitch * (j + 0.5);
      if (i === 9 || (i === 0 && j === 0)) {
        shopWindows(f, x, pitch - 1.04, true);
        band(x - 2.36, x + 2.36, 3.68, 3.9, 1.12, slate);
      } else if (i === 0 && j < 5) overheadDoor(f, x, pitch - 1.06);
      else windowBay(f, x, pitch - 1.38, 1.1, 2.55, i + j, 0, 4);
      windowBay(f, x, pitch - 1.22, 4.62, 1.21, i + j, 0, 6);
      band(x - pitch / 2, x - pitch / 2 + 0.37, 0, cap, 0.21, masonry[2]);
      band(x - pitch / 2 - 0.06, x - pitch / 2 + 0.43, cap, cap + 0.22, 0.33, cornice);
      if (high) panel(x - 1.93, x + 1.93, top + 0.13, cap - 0.18, masonry[0], 0.085);
    }
    band(0, w, 4.21, 4.39, 0.24, precast);
    band(0, w, top - 0.26, top, 0.31, masonry[2]);
  });
  const { rect, band } = face(mass, ring[0], ring[1]);
  for (const a of [3.3, 12.6, 21.9, 31.2]) {
    // North lights just behind the low edge of the warehouse roof.
    // The first bay backs onto the chamfered alley wall.
    const depth = a < 10 ? 6.43 : 13.12;
    const base = rect(a, a + 7.7, -2.25, -depth);
    mass.loft(base, rect(a, a + 0.78, -2.25, -depth),
      top, top + 1.79, roofs[1], { cap: true });
    const front = face(mass, base[3], base[0]);
    for (let j = 0; j < Math.floor(front.length / 1.35); j++) {
      const l = j * 1.35 + 0.12;
      front.panel(l, l + 1.22, top + 0.18, top + 1.66, recess, 0.03, sky);
    }
    band(a - 0.17, a + 0.88, top + 1.79, top + 1.92, -2.13, slate, -depth - 0.12);
  }
}

export function addAutoRow(granby, b, glass) {
  switch (b.id) {
    case 407403095: olneyStudios(granby, b, glass); break;
    case 407402858: wilsonTheatre(granby, b, glass); break;
    case 1033459414: museumApartments(granby, b, glass); break;
    case 407402956: renova(granby, b, glass); break;
    case 407402600: showroom(granby, b); break;
    case 407402594: serviceStation(granby, b); break;
    case 407401826: workshops(granby, b); break;
    default: return false;
  }
  return true;
}
