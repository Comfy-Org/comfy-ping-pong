import * as THREE from 'three';
import { olneyStudios, wilsonTheatre } from './Wilson.js';
import { museumApartments, renova } from './Magazine.js';
import { FRONTAGE } from '../materials.js';
import { roofSheets } from './parts.js';
import { around, brickBlock, brickFace, face, lights, shopWindows, windowBay } from './StreetFront.js';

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
  const { length: w, point } = f;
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
  showroomRoof(mass, f, top, 28);
  // High steel lights on the rear workshop.
  const rear = face(mass, ring[0], ring[1]);
  for (let i = 0; i < 5; i++) windowBay(rear, rear.length * (i + 0.5) / 5, 4.12, 2.51, 2.44, i, 0, 5);
  rear.band(0, rear.length, top, top + 0.46, 0.14, slate, -0.42);
}

// Both ends of the complex have a low pitched rake over the glass.
function showroomRoof(mass, { length: w, rect }, top, depth) {
  const c = w / 2, bays = Math.round(depth / 1.4) + 1;
  const ridge = top + 1.38;
  mass.loft(rect(0, w, -0.75, -depth), rect(c - 0.08, c + 0.08, -0.75, -depth), top, ridge, red, { cap: true });
  // Allow for the sheet extending 0.72 m past each standing seam.
  const rise = 0.72 * (ridge - top + 0.22) / c;
  for (const s of [-1, 1]) {
    const eave = s < 0 ? 0 : w;
    const sheet = (x, a, b) => rect(x - 0.94, x + 0.94, a, b);
    mass.loft(sheet(eave, 0.63, -depth - 0.14), sheet(c, 0.63, -depth - 0.14),
      top - 0.04, ridge + 0.18, roofs[1], { cap: true, soffit: true });
    mass.loft(sheet(eave, 0.71, 0.57), sheet(c, 0.71, 0.57),
      top - 0.08, ridge + 0.2, slate, { cap: true, soffit: true });
    for (let j = 0; j < bays; j++) {
      const z = -0.16 - depth * j / (bays - 1);
      const seam = x => rect(x - 0.22, x + 0.22, z, z - 0.06);
      mass.loft(seam(eave), seam(c), top + rise, ridge + 0.22 + rise, silver, { cap: true });
    }
  }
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

// Auto Row, Granby side of the old dealership. The west display
// wing ends at the first jog. The much longer shop floor follows
// Olney, including the surveyed curve around the service entrance.
function olneyHall({ mass, brick, glass }, { ring, top }, panes, decks) {
  const front = face(mass, ring[14], ring[0]);
  const w = front.length, mid = w / 2;
  const lower = ring.slice();
  lower[14] = front.point(0, -1.06);
  lower[0] = front.point(w, -1.06);
  const wall = face(mass, lower[14], lower[0]);
  mass.block(lower, { top, tone: masonry[4], roof: roofs[1] });
  roofSheets(decks, lower, top + 0.025, 5);
  showroomRoof(mass, front, top, 15.46);
  wall.band(0, w, 0, 0.46, 0.19, red);
  wall.band(0, w, 0.46, 4.23, 0.04, tires);
  wall.band(0, w, 4.22, top, 0.24, red);
  for (let j = 1; j < 12; j++) {
    const x = w * j / 12;
    wall.panel(x - 0.023, x + 0.023, 4.22, top, bronze, 0.25);
  }
  for (const [l, r] of [[0.34, mid - 1.86], [mid + 1.86, w - 0.34]]) {
    showroomGlass(glass, wall, l, r, 5, 0.08);
  }
  for (const t of [0.18, mid - 1.81, mid + 1.81, w - 0.18]) {
    wall.band(t - 0.16, t + 0.16, 0, top, 1.05, tires);
  }
  lights(panes, wall, mid - 1.64, mid + 1.64, 0, 3.98, 4, slate);
  wall.band(mid - 2, mid + 2, 3.06, 3.31, 2.32, slate);
  wall.band(mid - 2, mid + 2, 3.31, 3.4, 2.34, silver);

  // Keep the metal fascia continuous through the small facets of
  // the bend. Miter adjacent offsets on their shared angle bisector.
  const bend = ring.slice(5, 14);
  const normal = bend.slice(1).map((p, i) => {
    const dx = p[0] - bend[i][0], dz = p[1] - bend[i][1], len = Math.hypot(dx, dz);
    return [dz / len, -dx / len];
  });
  const offset = d => bend.map(([x, z], i) => {
    const [u, v] = normal[i - 1] ?? normal[0], [a, b] = normal[i] ?? normal.at(-1);
    const k = d / (1 + u * a + v * b);
    return [x + (u + a) * k, z + (v + b) * k];
  });
  const rim = (base, height, depth, tone) => mass.block([...offset(depth), ...offset(-0.36).reverse()],
    { base, top: height, tone, soffit: true, edges: false });
  rim(4.26, 4.51, 0.82, slate);
  rim(4.51, top, 0.18, red);
  rim(top, top + 0.23, 0.39, silver);

  around(mass, lower, (f, i) => {
    if (i === 14 || i === 3) return;
    const { length, point, band } = f;
    if (i < 5 || i === 13) {
      brickFace(brick, point(0), point(length), top, masonry[4], 0, { scale: 1.64 });
      band(0, length, top - 0.25, top + 0.18, 0.2, slate, -0.37);
      if (i === 0 || i === 2 || i === 13) {
        const n = Math.floor(length / 5);
        for (let j = 0; j < n; j++) overheadDoor(f, (j + 0.5) * length / n, 3.88);
      } else if (i === 4) {
        for (let j = 0; j < 5; j++) lights(panes, f, 1 + j * 6, 5.8 + j * 6, 2.37, 4.74, 6, slate, j);
      }
      return;
    }
    const bays = Math.max(1, Math.round(length / 6));
    const pitch = length / bays;
    band(0, length, 0, 0.49, 0.11, slate);
    for (let j = 0; j < bays; j++) {
      const a = j * pitch, b = a + pitch, inset = pitch > 3 ? 0.23 : 0.024;
      if (i === 5 && j < bays - 2) {
        brickFace(brick, point(a), point(b), 4.26, masonry[4], 0.49, { scale: 1.64 });
        lights(panes, f, a + 0.43, b - 0.43, 1.52, 4.23, 6, slate, j);
      } else {
        lights(panes, f, a + inset, b - inset, 0.49, 4.26, Math.ceil(pitch / 1.42), slate, j);
      }
      band(a + inset, b - inset, 3.18, 3.27, 0.105, slate);
      if (pitch > 3) band(a, a + 0.22, 0, top, 0.29, tires);
    }
  });

  // A single long clerestory lights the deep floor behind the
  // rounded corner. Keep its shed roof below the showroom ridge.
  const long = face(mass, ring[5], ring[6]);
  const light = long.rect(7, 51, -11, -19);
  mass.loft(light, long.rect(7, 51, -11, -11.56), top, top + 1.06, roofs[1], { cap: true });
  const frame = face(mass, light[0], light[1]);
  lights(panes, frame, 0.2, frame.length - 0.2, top + 0.09, top + 1.03, 32, slate);
  frame.band(-0.14, frame.length + 0.14, top + 1.06, top + 1.18, 0.22, silver, -0.69);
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

export function addAutoRow(granby, b, glass, decks) {
  switch (b.id) {
    case 407403095: olneyStudios(granby, b, glass); break;
    case 407402858: wilsonTheatre(granby, b, glass); break;
    case 1033459414: museumApartments(granby, b, glass); break;
    case 407402956: renova(granby, b, glass); break;
    case 407402598: olneyHall(granby, b, glass, decks); break;
    case 407402600: showroom(granby, b); break;
    case 407402594: serviceStation(granby, b); break;
    case 407401826: workshops(granby, b); break;
    default: return false;
  }
  return true;
}
