import * as THREE from 'three';
import { FRONTAGE } from '../materials.js';
import { brickBlock, brickFace, canopy, face, shopWindows, windowBay } from './StreetFront.js';

const { lintel, cornice, precast, silver, slate, recess, masonry, bronze, windows, sky, shop, roofs, tires } = FRONTAGE;

// West side of the 400 block. Keep the mapped party walls, including
// the jog at the theatre. The Granby elevations run north to south.
export function addGranbyRow(granby, b) {
  switch (b.id) {
    case 408624608:
    case 407402133:
    case 407402127: diningRow(granby, b); break;
    case 408624607: moderne(granby, b); break;
    case 407402098: theatre(granby, b); break;
    case 407402119: narrowFront(granby, b); break;
    case 407402121:
    case 407402124: lowShops(granby, b); break;
    default: return false;
  }
  return true;
}

// Fit one continuous reflected shop interior across the display panes.
// Crop the texture at the entrance so the double doors remain recessed.
export function display(glass, f, x, w, door) {
  shopWindows(f, x, w, door);
  const [a, b] = f.point(0), [u, v] = f.point(f.length);
  const n = door ? 4 : Math.round(w / 1.4), pitch = w / n;
  for (let i = 0; i < n; i++) {
    if (door && (i === 1 || i === 2)) continue;
    const mid = x - w / 2 + (i + 0.5) * pitch;
    const pane = new THREE.PlaneGeometry(pitch - 0.12, 2.29);
    const uv = pane.attributes.uv;
    for (let k = 0; k < uv.count; k++) uv.setX(k, (n - i - 1 + uv.getX(k)) / n);
    const [px, pz] = f.point(mid, 0.132);
    glass.add(pane, px, 1.595, pz, Math.atan2(v - b, a - u));
    f.band(mid - pitch / 2, mid + pitch / 2, 0, 0.45, 0.18, slate);
  }
  f.band(x - w / 2, x + w / 2, 2.74, 2.86, 0.2, bronze);
}

// Move only the shop wall back where the public walk pinches down to
// the lot line. Preserve the mapped corners above the cantilever.
function setback(f, ring, i, depth) {
  const outline = ring.slice();
  outline[i] = f.point(0, -depth);
  outline[i + 1] = f.point(f.length, -depth);
  return outline;
}

// 411–419. Six floors of concrete above the shared party line.
// Vertical steel sashes recessed behind full-height stone returns.
function moderne({ mass, formwork, glass }, { ring, top }) {
  const f = face(mass, ring[5], ring[6]);
  const lower = setback(f, ring, 5, 0.62);
  const storefront = face(mass, lower[5], lower[6]);
  mass.block(lower, { top: 3.8, tone: bronze, edges: false });
  mass.block(ring, { base: 3.8, top, tone: cornice, roof: roofs[1], soffit: true });
  brickFace(formwork, ring[5], ring[6], top, lintel, 3.8, { scale: 0.42 });
  const { band, panel, length: w } = f;
  const bay = (w - 1.6) / 5, floor = (top - 5.85) / 5;
  for (let j = 0; j < 5; j++) {
    const a = 0.8 + j * bay, b = a + bay, x = (a + b) / 2;
    display(glass, storefront, x, bay - 0.21, j % 2 === 0);
    band(a, b, 3.89, 4.93, 0.15, bronze);
    panel(a + 0.1, b - 0.1, 4, 4.82, slate, 0.17, windows[0]);
    const half = j === 0 || j === 4 ? 0.92 : 1.48;
    panel(x - half, x + half, 5.31, top - 0.5, recess, 0.04);
    for (let k = 0; k < 5; k++) {
      const y = 5.32 + k * floor;
      windowBay(f, x, half * 2 - 0.12, y + 0.58, floor - 0.75, j + k * 5, 0.06, half < 1 ? 2 : 3);
      panel(x - half + 0.09, x + half - 0.09, y, y + 0.39, slate, 0.08, windows[1]);
    }
    for (const s of [-1, 1]) {
      const t = x + s * (half + 0.08);
      band(t - 0.08, t + 0.08, 5.1, top - 0.34, 0.31, lintel);
      const l = s < 0 ? a : t + 0.08, r = s < 0 ? t - 0.08 : b;
      for (let i = 0; i < 15; i++) {
        const y = 5.32 + i * floor / 3;
        panel(l + 0.012, r - 0.012, y, y + floor / 3 - 0.025, precast, 0.068);
      }
    }
  }
  for (const x of [0, w - 0.8]) {
    storefront.band(x, x + 0.8, 0, 3.8, 0.23, cornice);
    band(x, x + 0.8, 3.8, top, 0.21, precast);
  }
  band(0.42, w - 0.42, 3.8, 3.94, 1.43, bronze);
  band(0.42, w - 0.42, 3.94, 4.02, 1.46, silver);
  band(0, w, 4.94, 5.31, 0.46, lintel);
  band(0, w, top - 0.49, top + 0.42, 0.34, precast, -0.28);
  band(0, w, top + 0.42, top + 0.56, 0.41, lintel, -0.38);
  // Exposed concrete walls above the two lower neighbours. Continue
  // the parapet back past the set-back lift and stair enclosure.
  for (const i of [1, 3, 7]) {
    const side = face(mass, ring[i], ring[(i + 1) % ring.length]);
    const bottom = i === 3 ? 10.5 : i === 7 ? 18.6 : 4;
    brickFace(formwork, ring[i], ring[(i + 1) % ring.length], top, lintel, bottom, { scale: 0.42 });
    for (let y = top - floor; y > bottom; y -= floor) {
      side.panel(0, side.length, y, y + 0.046, cornice, 0.035);
    }
    const n = Math.round(side.length / 4.5);
    for (let j = 0; j < n; j++) {
      const x = (j + 0.5) * side.length / n;
      side.band(x - 0.12, x + 0.12, bottom, top, 0.17, precast);
      if (i === 1) for (let y = 5.9; y < top - 2; y += floor) windowBay(side, x + 1, 1.35, y, 2.18, j);
    }
    side.band(0, side.length, top, top + 0.42, 0.05, precast, -0.3);
    side.band(0, side.length, top + 0.42, top + 0.56, 0.12, lintel, -0.37);
  }
  band(3.2, 12.6, top, top + 2.74, -7, cornice, -15);
  band(3, 12.8, top + 2.74, top + 2.96, -6.8, lintel, -15.2);
  band(4, 11.8, top + 1.17, top + 2.19, -6.92, slate, -7);
  band(5, 9, top + 2.96, top + 3.62, -9, roofs[1], -13);
}

// 427. Three paired transoms and a deep bracketed metal cornice
// above the strip of glass block over the shop.
function narrowFront({ mass, brick, glass }, { ring, top }) {
  brickBlock(mass, brick, ring, top, masonry[2]);
  const f = face(mass, ring[2], ring[3]);
  const { band, panel, length: w } = f;
  display(glass, f, w / 2, w - 0.63, true);
  band(0, w, 3.77, 4.01, 0.72, slate);
  panel(0.32, w - 0.32, 4.03, 5.25, windows[1], 0.07, silver);
  for (let x = 0.42; x < w - 0.32; x += 0.24) panel(x, x + 0.025, 4.03, 5.25, cornice, 0.09);
  for (let y = 4.25; y < 5.24; y += 0.24) panel(0.32, w - 0.32, y, y + 0.025, cornice, 0.1);
  for (const y of [5.38, 9.29]) {
    const pitch = (w - 1.08) / 3;
    band(0.22, w - 0.22, y, y + 0.25, 0.3, lintel);
    for (let i = 0; i < 3; i++) {
      const x = 0.54 + (i + 0.5) * pitch;
      const l = x - pitch / 2, r = x + pitch / 2;
      band(l, r, y + 0.25, y + 2.76, 0.12, y > 9 ? lintel : cornice);
      panel(l + 0.09, r - 0.09, y + 0.32, y + 2.63, tires, 0.15);
      panel(l + 0.16, r - 0.16, y + 0.39, y + 1.84, recess, 0.18, windows[i]);
      panel(l + 0.16, r - 0.16, y + 1.92, y + 2.56, windows[0], 0.18, sky);
    }
    band(0.41, w - 0.41, y + 2.76, y + 2.97, 0.28, lintel);
  }
  band(0, w, top - 0.43, top - 0.12, 0.43, bronze);
  for (let i = 0; i < 9; i++) {
    const x = w * (i + 0.5) / 9;
    band(x - 0.12, x + 0.12, top - 0.59, top, 0.73, cornice);
  }
  band(0, w, top - 0.12, top + 0.18, 0.95, slate, -0.65);
  band(0, w, top + 0.18, top + 0.55, 0.21, masonry[2], -0.44);
  band(0, w, top + 0.55, top + 0.69, 0.34, lintel, -0.54);
}

// 433 to 443. The low print shop and two dining rooms flank the
// two-storey brick corner. The service lane sees the long party walls,
// with high windows, a kitchen wing and doors at the back of each lot.
function diningRow({ mass, brick, glass }, { ring, id }) {
  const pair = id === 408624608, print = id === 407402127;
  const i = pair ? 3 : 1;
  const front = face(mass, ring[i], ring[i + 1]);
  const level = print ? 5.17 : pair ? 5.82 : 8.61;
  const tone = print ? masonry[4] : pair ? masonry[0] : masonry[2];
  const lower = setback(front, ring, i, 0.58);
  brickBlock(mass, brick, lower, level, tone, i);
  const { length: w, band, point, panel } = front;
  const count = pair ? 2 : 1;
  for (let j = 0; j < count; j++) {
    const l = j * w / count, r = (j + 1) * w / count, mid = (l + r) / 2;
    const faceTone = print ? slate : tone;
    const frame = face(mass, point(l + 0.49, -0.58), point(r - 0.49, -0.58));
    display(glass, frame, frame.length / 2, frame.length, true);
    for (const a of [l, r - 0.49]) {
      band(a, a + 0.49, 0, 3.78, 0.035, faceTone, -0.58);
      band(a, a + 0.49, 0, 0.41, 0.08, bronze, -0.01);
    }
    band(l, r, 3.78, level, 0.04, faceTone, -0.61);
    if (!print) brickFace(brick, point(l, 0.04), point(r, 0.04), level, tone, 3.78);
    if (pair && !j) {
      // Amber and blue leaded lights across the recessed dining bay.
      const pitch = (r - l - 0.98) / 12;
      for (let k = 0; k < 12; k++) {
        const a = k * pitch;
        frame.panel(a, a + pitch - 0.036, 2.88, 3.67, k % 3 ? FRONTAGE.lancet : bronze, 0.18,
          k % 3 ? sky : shop);
      }
      band(l, r, 3.76, 3.99, 0.48, bronze, -0.63);
      band(l + 0.34, r - 0.34, 4.33, 5.39, 0.1, masonry[2]);
    } else if (print) {
      // A deep, continuous glazed fascia and a cantilevered blade.
      for (let k = 0; k < 7; k++) {
        const x = w * k / 7;
        panel(x + 0.018, x + w / 7 - 0.018, 3.96, level - 0.09, slate, 0.08, FRONTAGE.patina);
      }
      band(0, w, 3.51, 3.78, 1.14, slate, -0.58);
      band(0, w, 3.78, 3.89, 1.18, silver);
    } else {
      canopy(mass, front, l + 0.13, r - 0.13, 3.07, 3.85, 1.34, pair ? FRONTAGE.awnings[1] : slate);
      if (!pair) {
        for (const t of [mid - 2.29, mid, mid + 2.29]) {
          windowBay(front, t, 1.66, 4.92, 2.61, 3, 0.06, 2);
          band(t - 0.98, t + 0.98, 7.54, 7.79, 0.18, precast);
        }
        band(0, w, 4.11, 4.38, 0.19, lintel);
      }
    }
    band(l, r, level - 0.21, level + 0.41, 0.16, faceTone, -0.42);
    band(l, r, level + 0.41, level + 0.59, 0.33, print ? silver : lintel, -0.53);
  }
  if (print) return;
  const lane = pair ? face(mass, lower[4], lower[5]) : face(mass, lower[0], lower[1]);
  const span = lane.length;
  lane.band(0, span, 0, 0.48, 0.07, masonry[2]);
  lane.band(0, span, level, level + 0.39, 0.08, tone, -0.38);
  lane.band(0, span, level + 0.39, level + 0.54, 0.14, cornice, -0.42);
  for (let k = 0; k < 6; k++) {
    const t = span * (k + 0.5) / 6;
    if (!pair) windowBay(lane, t, 1.66, 4.92, 2.61, k);
    if (pair ? k === 5 : !k) {
      lane.panel(t - 1.21, t + 1.21, 0, 3.2, slate, 0.06, windows[1]);
      lane.band(t - 1.4, t + 1.4, 3.23, 3.46, 0.6, bronze);
    } else windowBay(lane, t, 2.43, 2.02, 1.27, k, 0, 3);
  }
  const start = pair ? span - 11 : 2;
  lane.band(start, start + 7, level, level + 1.16, -1.76, cornice, -5.2);
  lane.band(start - 0.14, start + 7.14, level + 1.16, level + 1.29, -1.62, slate, -5.34);
}

// Low infill on the two narrow lots north of 427. Wrap the fascia
// back to the taller brick walls on each side.
function lowShops({ mass, brick, glass }, { id, ring, top }) {
  const wide = id === 407402124, i = wide ? 0 : 3;
  const lower = setback(face(mass, ring[i], ring[i + 1]), ring, i, 0.23);
  brickBlock(mass, brick, lower, top, masonry[1], i);
  const f = face(mass, lower[i], lower[i + 1]);
  const { length: w, band, panel } = f;
  const tone = wide ? slate : bronze;
  if (wide) for (const x of [w / 4, 3 * w / 4]) display(glass, f, x, w / 2 - 0.35, true);
  else display(glass, f, w / 2, w - 0.34, true);
  for (const x of [0, w - 0.19]) band(x, x + 0.19, 0, 4.1, 0.18, tone);
  band(0, w, 3.66, 3.92, wide ? 1.31 : 0.62, tone);
  band(0, w, 3.92, top + 0.34, 0.22, tone, -0.37);
  if (wide) for (let x = 0.16; x < w - 0.2; x += 0.55) panel(x, x + 0.5, 4.01, top + 0.19, windows[0], 0.24, windows[2]);
  band(0, w, top + 0.34, top + 0.48, 0.36, silver, -0.46);
  if (wide) {
    // The low rear wing closes the view down the Charlotte service
    // lane. Return its parapet over the loading doors and side lights.
    const rear = face(mass, ring[7], ring[8]);
    const side = face(mass, ring[8], ring[9]);
    const w = rear.length;
    for (const wall of [rear, side]) {
      wall.band(0, wall.length, 0, 0.37, 0.11, cornice);
      wall.band(0, wall.length, top - 0.21, top + 0.48, 0.1, masonry[2], -0.42);
      wall.band(-0.21, wall.length + 0.21, top + 0.48, top + 0.65, 0.23, precast, -0.48);
    }
    shopWindows(rear, 1.93, 2.78, true);
    rear.band(3.84, w - 0.49, 0, 4.32, 0.12, bronze);
    for (let j = 0; j < 9; j++) {
      const y = 0.12 + j * 0.45;
      rear.panel(4, w - 0.65, y, y + 0.4, slate, 0.15, j === 5 ? sky : windows[1]);
    }
    rear.band(0.21, w - 0.16, 4.16, 4.49, 1.29, slate);
    for (const x of [1.94, 5.48]) windowBay(side, x, 2.64, 1.18, 2.14, 2, 0, 3);
  }
}

// Granby Theater. The centre opening is cut into the building so the
// soffit, side walls and doors can be seen from either end of the block.
function theatre({ mass, lamps, stone }, { ring, top }) {
  const f = face(mass, ring[1], ring[2]);
  const { point, band, panel, length: w } = f;
  const c = w / 2, half = 2.85, l = c - half, r = c + half;
  const turn = Math.atan2(ring[2][1] - ring[1][1], ring[1][0] - ring[2][0]);
  const put = (batch, g, x, y, depth) => {
    const [u, v] = point(x, depth);
    batch.add(g, u, y, v, turn);
  };
  const cut = [point(l), point(l, -2.45), point(r, -2.45), point(r)];
  const plan = [...ring.slice(0, 2), ...cut, ...ring.slice(2)];
  mass.block(plan, { top, tone: precast, roof: roofs[1], edges: false });
  band(l, r, 3.68, top, 0.014, precast, -2.46);
  band(l, r, 0, 3.68, -2.38, tires, -2.45);
  for (let i = 0; i < 4; i++) {
    const a = l + 0.19 + i * 1.33;
    panel(a, a + 1.21, 0.12, 2.73, bronze, -2.35);
    panel(a + 0.08, a + 1.13, 0.42, 2.6, recess, -2.32, shop);
    panel(a, a + 1.21, 2.85, 3.53, windows[0], -2.33, shop);
  }
  // Three divided lights per side at both street and mezzanine level.
  for (const start of [0.77, r + 0.69]) {
    const pitch = (l - 1.46) / 3;
    for (let j = 0; j < 3; j++) {
      const a = start + j * pitch, b = a + pitch - 0.1;
      panel(a, b, 0.38, 2.58, windows[1], 0.051, silver);
      for (const y of [2.78, 5.16]) {
        const h = y < 4 ? 1.34 : 1.93;
        panel(a, b, y, y + h, tires, 0.052, windows[2]);
        for (let k = 1; k < 3; k++) {
          const x = a + (b - a) * k / 3;
          panel(x - 0.022, x + 0.022, y, y + h, silver, 0.078);
          panel(a, b, y + h * k / 3, y + h * k / 3 + 0.04, silver, 0.087);
        }
      }
    }
    const end = start + 3 * pitch - 0.1;
    for (const y of [0.22, 2.58, 4.13, 4.97, 7.1]) band(start - 0.1, end + 0.1, y, y + 0.14, 0.19, lintel);
  }
  for (const x of [0.36, l - 0.34, r + 0.34, w - 0.36]) {
    band(x - 0.34, x + 0.34, 0, 7.61, 0.21, lintel);
    band(x - 0.37, x + 0.37, 0, 0.52, 0.24, cornice);
    band(x - 0.42, x + 0.42, 7.37, 7.71, 0.39, cornice);
    band(x - 0.51, x + 0.51, 7.71, 7.91, 0.51, lintel);
    for (const s of [-1, 1]) put(stone, new THREE.TorusGeometry(0.132, 0.051, 6, 14), x + s * 0.23, 7.53, 0.4);
  }
  for (const x of [c - 2.1, c + 2.1]) {
    put(stone, new THREE.TorusGeometry(0.4, 0.087, 6, 24), x, 6.96, 0.22);
    panel(x - 0.34, x + 0.34, 6.62, 7.3, slate, 0.1);
  }
  put(stone, new THREE.RingGeometry(2.35, 2.57, 32, 1, 0, Math.PI).scale(1, 0.73, 1), c, 5.24, 0.22);
  band(0, w, 7.91, 8.21, 0.38, lintel);
  band(0, w, 8.21, 8.79, 0.16, cornice);
  band(0, w, 8.79, 9.02, 0.44, lintel);
  for (let x = 0.19; x < w; x += 0.38) band(x - 0.089, x + 0.089, 9.02, 9.29, 0.64, lintel);
  band(0, w, 9.29, 9.55, 0.81, lintel);
  band(0, w, top, top + 0.16, 0.28, lintel, -0.49);
  // Flat auditorium roof with raised side parapets and a set-back
  // stage enclosure. All three clear the jogs at the rear of the lot.
  for (const x of [0.21, w - 0.54]) {
    band(x, x + 0.33, top, top + 0.42, -0.51, cornice, -43);
    band(x - 0.06, x + 0.39, top + 0.42, top + 0.54, -0.48, lintel, -43.1);
  }
  band(1.12, w - 1.12, top, top + 2.47, -32, masonry[1], -44);
  band(0.94, w - 0.94, top + 2.47, top + 2.69, -31.85, roofs[1], -44.15);
  // Folded marquee with a cylindrical nose. Keep clear of the existing
  // tree trunk and taper the wings back to the face of the building.
  const rim = (d) => {
    const outline = [point(l - d, 1.31 + d)];
    for (let i = -5; i <= 5; i++) {
      const a = i * 0.21;
      outline.push(point(c + (0.57 + d) * Math.sin(a), 2.34 + (0.57 + d) * Math.cos(a)));
    }
    return [...outline, point(r + d, 1.31 + d), point(r + d), point(l - d)];
  };
  for (const [base, height, depth, tone] of [
    [3.62, 3.78, 0.13, bronze], [3.78, 3.94, 0.16, silver],
    [3.94, 5.37, 0, lintel], [5.37, 5.48, 0.17, slate], [5.48, 5.66, 0.12, silver],
  ]) mass.block(rim(depth), { base, top: height, tone, soffit: true, edges: false });
  mass.block(rim(0.034).slice(1, 12), { base: 3.79, top: 5.65, tone: silver, edges: false });
  for (let j = -5; j <= 5; j++) {
    for (const d of [-1.7, -0.48, 0.7, 2.38 - Math.abs(j) * 0.25]) {
      put(lamps, new THREE.SphereGeometry(0.075, 8, 5), c + j * 0.49, d < 0 ? 3.66 : 3.59, d);
    }
  }
}
