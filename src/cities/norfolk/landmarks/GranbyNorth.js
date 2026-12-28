import { FRONTAGE } from '../materials.js';
import { around, brickFace, face, lights, shopWindows, windowBay } from './StreetFront.js';
import { roofSheets } from './parts.js';
import { display } from './GranbyRow.js';

const { lintel, cornice, masonry, neonHouse, precast, roofs, slate, tires, recess, silver, windows } = FRONTAGE;
const along = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

// Auto Row at Wilson. The three paired openings on Granby turn into
// six along Wilson. The high party wall over the workshops is blind.
function grayBuilding({ mass, brick, glass }, upper, lower, reflections, decks) {
  const shoulder = 4.28, top = 15.48;
  const core = upper.map((p, i) => along(p, upper[(i + 2) % 4], 0.014));
  mass.block(core, { base: shoulder, top, tone: recess, roof: roofs[1] });
  roofSheets(decks, core, top + 0.035, 0);
  around(mass, upper, ({ length: w, band, point }, i) => {
    const wall = (a, b, y, h) => {
      band(a, b, y, h, 0, lintel, -0.46);
      brickFace(brick, point(a), point(b), h, lintel, y, { offset: a, rise: y - shoulder });
    };
    const bays = i % 2 ? 6 : 3, pitch = w / bays;
    if (i === 3) wall(0, w, shoulder, top);
    else {
      // Run the masonry into the reveals. The two sashes share a
      // recessed sill, with the brick pier left between them.
      const inset = face(mass, point(0, -0.18), point(w, -0.18));
      for (let k = 0; k < 3; k++) {
        const base = shoulder + k * 3.58, y = base + 0.51, head = y + 2.18;
        wall(0, w, base, y);
        wall(0, w, head, k === 2 ? top : base + 3.58);
        for (let j = 0; j < bays; j++) {
          const x = pitch * (j + 0.5);
          wall(j ? x - pitch + 1.39 : 0, x - 1.39, y, head);
          wall(x - 0.32, x + 0.32, y, head);
          for (const left of [x - 1.39, x + 0.32]) {
            const right = left + 1.07;
            band(left, right, y, head, -0.16, recess, -0.4);
            lights(reflections, inset, left, right, y, head, 1, silver, j + k);
            band(left, right, y + 1, y + 1.08, -0.075, silver, -0.17);
          }
          band(x - 1.47, x + 1.47, y - 0.12, y, 0.09, precast, -0.2);
        }
        wall(w - pitch / 2 + 1.39, w, y, head);
        if (k < 2) band(0, w, base + 3.34, base + 3.58, 0.095, precast);
      }
      for (let j = 1; j < bays; j++) band(j * pitch - 0.22, j * pitch + 0.22, shoulder, top, 0.14, lintel);
    }
    const cap = top + (i === 0 ? 1.19 : 0.36);
    band(0, w, top, cap, 0, lintel, -0.38);
    band(-0.09, w + 0.09, cap, cap + 0.13, 0.09, cornice, -0.45);
    if (!i) band(-0.21, w + 0.21, top - 0.21, top, 0.22, precast);
  });

  // A continuous soffit spans the setback at both street faces.
  // Carry the gallery lights round the corner to the recessed entry.
  mass.block(upper, { base: shoulder - 0.31, top: shoulder, tone: lintel, soffit: true });
  mass.block(lower, { top: shoulder, tone: recess });
  around(mass, lower, (f, i) => {
    if (i === 3) return;
    const { length: w, band } = f;
    const n = i === 1 ? 6 : 3, pitch = (w - 0.66) / n;
    for (let j = 0; j <= n; j++) {
      const a = j * pitch;
      band(a, a + 0.66, 0, shoulder, 0.59, lintel);
      band(a, a + 0.66, 0, 0.42, 0.62, cornice);
      if (j === n) break;
      if (i === 2 || (i === 1 && j > 2)) {
        band(a + 0.66, a + pitch, 0, 3.97, 0.035, precast);
        lights(reflections, f, a + 0.66, a + pitch, 2.51, 3.76, 4, slate, j);
      } else display(glass, f, a + (pitch + 0.66) / 2, pitch - 0.66, i ? j === 2 : j === 1);
    }
  });

  // The partial storey opens onto a covered terrace behind the street
  // parapet. Keep the lower roof visible on all sides of the pavilion.
  const f = face(mass, upper[0], upper[1]);
  const loft = f.rect(2.52, 11.9, -9.8, -22.6);
  mass.block(loft, { base: top, top: top + 2.42, tone: slate });
  around(mass, loft, side => {
    lights(reflections, side, 0.28, side.length - 0.28, top + 0.28, top + 2.32, 6, slate);
  });
  for (const x of [2.52, 7.21, 11.9]) f.band(x - 0.12, x + 0.12, top, top + 2.42, -6, lintel, -6.24);
  const canopy = f.rect(2.12, 12.3, -5.65, -23);
  mass.block(canopy, { base: top + 2.42, top: top + 2.92, tone: cornice, soffit: true });
  roofSheets(decks, canopy, top + 2.95, 0);
  for (const depth of [5.2, 13.6, 25.4]) {
    f.band(1.14, 1.82, top, top + 0.92, -depth, masonry[2], -depth - 1.25);
    f.band(1.08, 1.88, top + 0.92, top + 1.05, -depth + 0.06, slate, -depth - 1.31);
  }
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

// Behind the original garage doors the deep sheds follow the alley
// jogs. A short raised parapet hides the roof joint between neighbours.
function workshop({ mass, brick }, ring, top, tone, reflections, decks, style) {
  const front = face(mass, ring[0], ring[1]);
  const { length: w, point, band } = front;
  const shell = [point(0, -0.93), point(w, -0.93), ...ring.slice(2)];
  mass.block(shell, { top, tone, roof: roofs[1] });
  roofSheets(decks, shell, top + 0.035, 0, 0.9);
  around(mass, shell, (side, i) => {
    if (!i) return;
    const { length: len, point, band } = side;
    brickFace(brick, point(0), point(len), top, tone);
    band(0, len, top, top + 0.14, 0.06, cornice, -0.24);
    if (i === shell.length - 2 && len > 6.7) {
      band(0.61, 3.79, 0, 3.61, 0.08, slate);
      windowBay(side, len - 2.3, 2.87, 2.29, 1.6, 3, 0, 3);
    }
  });
  const wall = (l, r, y, h) => {
    band(l, r, y, h, 0, tone, -1);
    brickFace(brick, point(l), point(r), h, tone, y, { offset: l, rise: y });
  };
  const opening = (l, r, y, h, n, depth, seed) => {
    const inset = face(mass, point(l, -depth), point(r, -depth));
    band(l, r, y, h, -depth, recess, -0.99);
    lights(reflections, inset, 0, r - l, y, h, n, slate, seed);
  };
  if (style === 'garage') {
    // A pair of broad multi-light doors and a narrower entrance.
    const pitch = (w - 0.6) / 3;
    for (let j = 0; j < 3; j++) {
      const l = j * pitch + 0.6, r = l + pitch - 0.6;
      wall(l - 0.6, l, 0, 3.68);
      opening(l, r, 0.04, 3.68, 4, 0.38, j);
      band(l, r, 2.76, 2.9, -0.24, slate, -0.38);
      if (j === 2) {
        const centre = (l + r) / 2;
        band(centre - 0.06, centre + 0.06, 0, 2.76, -0.22, slate, -0.38);
        band(l, r, 0, 0.19, -0.22, slate, -0.38);
      }
      band(l - 0.12, r + 0.12, 3.68, 3.86, 0.09, lintel);
    }
    wall(w - 0.6, w, 0, 3.68);
    wall(0, w, 3.68, top + 0.24);
  } else {
    const print = style === 'print';
    const a = w / 2 - 1.12, b = w / 2 + 1.12;
    for (const [l, r] of [[0, a], [b, w]]) {
      const y = print ? 0.87 : 1.48, h = print ? 2.98 : 2.36;
      wall(l, r, 0, y);
      wall(l, l + 0.59, y, h);
      wall(r - 0.59, r, y, h);
      opening(l + 0.59, r - 0.59, y, h, 2, 0.24, 1);
      wall(l, r, h, 3.59);
    }
    opening(a, b, 0, 3.59, 2, 0.91, 2);
    band(a, b, 2.61, 2.74, -0.79, slate, -0.91);
    if (print) wall(0, w, 3.59, top + 0.3);
    else {
      wall(0, w, 3.59, 4.12);
      const pitch = w / 4;
      for (let j = 0; j < 4; j++) {
        const x = pitch * (j + 0.5);
        wall(j ? x - pitch + 0.68 : 0, x - 0.68, 4.12, 5.61);
        opening(x - 0.68, x + 0.68, 4.12, 5.61, 1, 0.21, j);
      }
      wall(w - pitch / 2 + 0.68, w, 4.12, 5.61);
      wall(0, w, 5.61, top + 0.3);
      band(0, w, 3.99, 4.12, 0.09, cornice);
    }
    roofLight(mass, front, top);
  }
  const cap = top + (style === 'garage' ? 0.24 : 0.3);
  band(0, w, cap, cap + 0.14, 0.09, cornice, -1.06);
}

export function wilsonCorner(granby, ring, glass, decks) {
  const [sw, west, jog, turn, step, nw, ne, corner, se] = ring;
  const front = face(granby.mass, corner, se);
  const shoulder = front.point(0, -1.18);
  grayBuilding(granby, [corner, se, sw, west],
    [shoulder, front.point(front.length - 1.96, -1.18), along(sw, west, 0.108), west], glass, decks);
  const a = along(ne, corner, 0.54), b = along(ne, corner, 0.77);
  const mid = along(jog, turn, 0.5);
  workshop(granby, [ne, a, turn, step, nw], 5.08, lintel, glass, decks, 'garage');
  workshop(granby, [a, b, mid, turn], 6.38, masonry[3], glass, decks, 'loft');
  workshop(granby, [b, shoulder, west, jog, mid], 6.94, masonry[2], glass, decks, 'print');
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
