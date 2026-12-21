import { FRONTAGE } from '../materials.js';
import { around, brickFace, face, shopWindows, windowBay } from './StreetFront.js';
import { display } from './GranbyRow.js';

const { lintel, cornice, masonry, neonHouse, precast, roofs, slate, tires, recess, windows, sky } = FRONTAGE;
const along = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

// Auto Row survey 122-5797. The two mapped outlines north of Wilson
// contain the taller former dealership at 801 and the low showrooms.
// Carry the paired windows around the corner above the inset ground floor.
function grayBuilding({ mass, formwork, glass }, upper, lower) {
  const shoulder = 4.28, top = 15.48;
  mass.block(lower, { top: shoulder, tone: precast });
  mass.block(upper, { base: shoulder, top, tone: lintel, roof: roofs[1], soffit: true });
  around(mass, upper, (f, i) => {
    const { length: w, panel, band, point } = f;
    const count = i % 2 ? 6 : 3;
    const pitch = (w - 0.54) / count;
    brickFace(formwork, point(0), point(w), top, lintel, shoulder, { scale: 0.5 });
    for (let j = 0; j <= count; j++) {
      const x = 0.27 + j * pitch;
      band(x - 0.27, x + 0.27, shoulder, top, 0.21, lintel);
      if (j === count) break;
      for (let k = 0; k < 3; k++) {
        if (i === 3 && (k === 0 || j === 0 || j === count - 1)) continue;
        const y = shoulder + 0.52 + k * 3.43;
        for (const dir of [-1, 1]) {
          const t = x + pitch / 2 + dir * 0.81;
          panel(t - 0.6, t + 0.6, y, y + 2.36, cornice, 0.046);
          panel(t - 0.54, t + 0.54, y + 0.04, y + 2.32, lintel, 0.08);
          panel(t - 0.46, t + 0.46, y + 0.12, y + 2.24, windows[(k + j) % 3], 0.112, sky);
          panel(t - 0.48, t + 0.48, y + 1.09, y + 1.18, lintel, 0.134);
          band(t - 0.64, t + 0.64, y - 0.14, y, 0.27, precast);
        }
      }
    }
    band(-0.21, w + 0.21, shoulder - 0.17, shoulder + 0.08, 0.23, lintel);
    band(-0.24, w + 0.24, top - 0.7, top - 0.51, 0.27, cornice);
    band(-0.43, w + 0.43, top - 0.51, top - 0.21, 0.46, lintel);
    band(0, w, top - 0.21, top + 0.46, 0.13, precast, -0.36);
    band(-0.21, w + 0.21, top + 0.46, top + 0.59, 0.23, lintel, -0.46);
  });

  // Gallery glazing on Granby. The Wilson doors sit back between
  // the piers, behind both of the diagonal sidewalk edges.
  around(mass, lower, (f, i) => {
    if (i === 3) return;
    const { length: w, band, point } = f;
    brickFace(formwork, point(0), point(w), shoulder, precast, 0, { scale: 0.5 });
    const n = i === 1 ? 6 : 3, pitch = (w - 0.6) / n;
    for (let j = 0; j < n; j++) {
      const x = 0.3 + pitch * (j + 0.5);
      if (i === 0) display(glass, f, x, pitch - 0.52, j === 2);
      else if (i === 1 && j === 2) shopWindows(f, x, 2.86, true);
      else if (i === 2) band(x - 1.75, x + 1.75, 0, 3.54, 0.06, slate);
      else band(x - pitch / 2 + 0.21, x + pitch / 2 - 0.21, 0.18, 3.69, 0.059, lintel);
      band(x - pitch / 2 - 0.22, x - pitch / 2 + 0.22, 0, shoulder, 0.14, precast);
    }
  });
  // A partial upper floor recedes from both streets.
  const front = face(mass, upper[0], upper[1]);
  const loft = front.rect(2.3, front.length - 3.2, -4.7, -21.3);
  mass.block(loft, { base: top, top: top + 2.83, tone: precast, roof: roofs[0] });
  around(mass, loft, f => {
    const n = Math.round(f.length / 4);
    for (let j = 0; j < n; j++) windowBay(f, f.length * (j + 0.5) / n, 2.5, top + 0.56, 1.86, j);
    f.band(-0.24, f.length + 0.24, top + 2.72, top + 2.97, 0.26, slate, -0.22);
  });
}

// Long ridged roof lights over the deep workshops at 805 and 807.
function roofLight(mass, f, top) {
  const x = f.length / 2;
  const strip = (r, a = 4, b = 17) => f.rect(x - r, x + r, -a, -b);
  mass.block(strip(1.78), { base: top, top: top + 0.32, tone: slate });
  mass.loft(strip(1.62), strip(0.11), top + 0.32, top + 1.19, windows[1], { cap: true });
  mass.block(strip(0.14), { base: top + 1.18, top: top + 1.29, tone: slate });
  for (let j = 0; j <= 8; j++) {
    const t = 4 + j * 13 / 8;
    const rib = r => strip(r, t - 0.05, t + 0.05);
    mass.loft(rib(1.72), rib(0.13), top + 0.32, top + 1.23, slate, { cap: true });
  }
}

// The light industrial lots run back to the jogs in the alley wall.
function workshop({ mass, brick, glass }, ring, top, tone, count, clerestory) {
  const f = face(mass, ring[0], ring[1]);
  const { length: w, point, band } = f;
  const shell = [point(0, -0.76), point(w, -0.76), ...ring.slice(2)];
  mass.block(shell, { top, tone, roof: roofs[1] });
  const back = face(mass, shell[0], shell[1]);
  const span = (w - 0.48) / count;
  for (let i = 0; i <= count; i++) {
    const x = 0.24 + span * i;
    band(x - 0.24, x + 0.24, 0, top, 0, tone, -0.93);
    if (i === count) break;
    display(glass, back, x + span / 2, span - 0.44, i === count - 1);
    if (clerestory) windowBay(f, x + span / 2, span - 0.68, 4.48, 1.46, i, 0, 4);
  }
  band(0, w, 3.83, top + 0.32, 0, tone, -0.94);
  brickFace(brick, ring[0], ring[1], top + 0.32, tone, 3.83);
  band(0, w, 3.73, 3.95, 0.74, slate, -0.88);
  band(0, w, top + 0.32, top + 0.49, 0.22, lintel, -0.61);
  around(mass, shell, (side, i) => {
    if (!i) return;
    const { length: len, point, band } = side;
    brickFace(brick, point(0), point(len), top, tone);
    band(0, len, top - 0.1, top + 0.08, 0.08, cornice, -0.24);
    if (i === shell.length - 2 && len > 6.7) {
      band(0.61, 3.79, 0, 3.61, 0.08, slate);
      windowBay(side, len - 2.3, 2.87, 2.29, 1.6, count, 0, 3);
    }
  });
  if (clerestory) roofLight(mass, f, top);
}

export function wilsonCorner(granby, ring) {
  const [sw, west, jog, turn, step, nw, ne, corner, se] = ring;
  const front = face(granby.mass, corner, se);
  const shoulder = front.point(0, -1.18);
  grayBuilding(granby, [corner, se, sw, west],
    [shoulder, front.point(front.length - 1.96, -1.18), along(sw, west, 0.108), west]);
  const a = along(ne, corner, 0.54), b = along(ne, corner, 0.77);
  const mid = along(jog, turn, 0.5);
  workshop(granby, [ne, a, turn, step, nw], 5.08, masonry[0], 4, false);
  workshop(granby, [a, b, mid, turn], 6.38, masonry[3], 2, true);
  workshop(granby, [b, shoulder, west, jog, mid], 6.94, masonry[4], 2, true);
}

// 813–819. The taller glazed hall stands in front of a deeper, lower
// service shed. Follow the splayed north wall towards the alley.
export function northShowrooms({ mass, brick, formwork }, [sw, nw, ne, se]) {
  const a = along(ne, nw, 0.52), b = along(se, sw, 0.58);
  const hall = [ne, se, b, a], shed = [a, b, sw, nw];
  const top = 7.35;
  mass.block(shed, { top: 5.16, tone: masonry[2], roof: roofs[0] });
  mass.block(hall, { top, tone: neonHouse, roof: roofs[2] });
  around(mass, shed, (f, i) => {
    if (i === 0) return;
    const { length: w, band, point } = f;
    brickFace(brick, point(0), point(w), 5.16, masonry[2]);
    band(0, w, 5, 5.36, 0.12, precast, -0.41);
    if (i === 1) return;
    const count = Math.round(w / 5.3);
    for (let j = 0; j < count; j++) {
      const x = (j + 0.5) * w / count;
      if (i === 2 && j % 2) band(x - 1.81, x + 1.81, 0, 3.76, 0.08, slate);
      else windowBay(f, x, 3.51, 2.54, 1.64, j, 0, 4);
    }
  });
  around(mass, hall, (f, i) => {
    const { length: w, band, point } = f;
    brickFace(formwork, point(0), point(w), top, neonHouse, 0, { scale: 0.64 });
    band(0, w, top - 0.27, top + 0.22, 0.1, lintel, -0.38);
    band(-0.24, w + 0.24, top + 0.22, top + 0.36, 0.25, precast, -0.48);
    band(-0.39, w + 0.39, top + 0.36, top + 0.54, 0.4, lintel, -0.54);
    if (i === 2 || i === 1) return;
    band(0, w, 3.05, 3.37, 0.045, cornice);
    const bays = i ? 4 : 7, pitch = (w - 0.86) / bays;
    for (let j = 0; j < bays; j++) {
      const x = 0.43 + (j + 0.5) * pitch, r = pitch * 0.39;
      if (!i && (j === 2 || j === 5)) {
        shopWindows(f, x, 2.18, true);
        band(x - 1.39, x + 1.39, 3.84, 4.06, 1.12, slate);
        continue;
      }
      band(x - r, x + r, 0, 1.09, 0.07, cornice);
      band(x - r, x + r, 1.09, 5.78, 0.08, tires);
      for (const dir of [-1, 1]) {
        const t = x + dir * r / 2;
        for (const [y, head] of [[1.19, 3.26], [3.36, 3.87], [3.97, 5.72]]) {
          f.panel(t - r / 2 + 0.05, t + r / 2 - 0.05, y, head, recess, 0.115, windows[(i + j) % 3]);
        }
        const u = t + dir * 0.08;
        const stone = d => f.rect(u - d, u + d, 0.11, 0);
        mass.loft(stone(0.01), stone(0.29), 6.18, 6.49, precast);
        mass.loft(stone(0.29), stone(0.01), 6.49, 6.8, precast);
      }
      for (const y of [1.02, 5.78]) band(x - r - 0.13, x + r + 0.13, y, y + 0.19, 0.23, lintel);
    }
  });
}
