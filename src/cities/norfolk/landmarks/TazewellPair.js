import { FRONTAGE as t, leafTints } from '../materials.js';
import { bar } from './NorthTrim.js';
import { lights } from './StreetFront.js';

// Two adjacent West Tazewell lots between the narrow passages. The
// three axes line up across each elevation, including the door below.
// On the painted building the arches are shallow segments, not full fans.
function arch(mass, glass, f, x, half, spring, rise) {
  const { rect, point } = f;
  const cut = (width, front, back) => rect(x - width, x + width, front, back);
  // Narrow the glass and the dark frame together up to the crown.
  for (let k = 0; k < 6; k++) {
    const width = i => half * Math.sqrt(1 - (i / 6) ** 2);
    const y = i => spring + rise * (i / 6) ** 2;
    const lo = width(k), hi = Math.max(0.014, width(k + 1));
    glass.loft(cut(lo, 0.068, 0.059), cut(hi, 0.068, 0.059), y(k), y(k + 1), t.glass);
    for (const s of [-1, 1]) {
      const rim = r => rect(x + s * r - 0.045, x + s * r + 0.045, 0.126, 0.031);
      mass.loft(rim(lo), rim(hi), y(k), y(k + 1), t.tires);
    }
  }
  // The joints fan out from the intrados to the flat brick header.
  const count = half > 0.8 ? 19 : 11;
  const height = spring + rise + 0.23;
  for (let j = 0; j < count; j++) {
    const u = (2 * j + 1) / count - 1;
    const section = r => {
      const d = r / count - 0.008;
      return [point(x + u * r - d, 0.096), point(x + u * r + d, 0.096)];
    };
    mass.loft(section(half + 0.055), section(half + 0.23), spring + rise * (1 - u * u), height,
      j % 3 ? t.paint[3] : t.masonry[0]);
  }
  f.band(x - half - 0.26, x + half + 0.26, height, height + 0.055, 0.149, t.masonry[2]);
}

function canopy(mass, { point, band }, x) {
  const rim = scale => Array.from({ length: 19 }, (_, j) => {
    const a = Math.PI * j / 18;
    return point(x - 1.93 * scale * Math.cos(a), 0.035 + 1.54 * scale * Math.sin(a));
  });
  mass.block(rim(1), { base: 3.74, top: 3.97, tone: t.silver, edges: false, soffit: true });
  mass.block(rim(1.015), { base: 3.97, top: 4.025, tone: t.slate, edges: false });
  for (const u of [x - 0.66, x + 0.66]) {
    band(u - 0.091, u + 0.091, 3.715, 3.74, 1.07, t.lintel, 0.88);
  }
}

// Elliptical pots sit in the strip between the shop wall and the brick walk.
function pot(mass, { point }, x, tone) {
  const ring = (r, d) => Array.from({ length: 10 }, (_, j) => {
    const a = j * Math.PI / 5;
    return point(x + r * Math.cos(a), 0.236 - d * Math.sin(a));
  });
  mass.loft(ring(0.24, 0.143), ring(0.37, 0.19), 0.015, 0.41, tone);
  mass.block(ring(0.397, 0.202), { base: 0.41, top: 0.48, tone, edges: false });
  mass.loft(ring(0.28, 0.146), ring(0.425, 0.216), 0.48, 0.66, leafTints[4]);
  mass.loft(ring(0.425, 0.216), ring(0.223, 0.129), 0.66, 0.84, leafTints[0], { cap: true });
  for (let i = 0; i < 14; i++) {
    const a = i * Math.PI / 7;
    const u = x + Math.cos(a) * 0.35, d = 0.23 + Math.sin(a) * 0.172;
    const leaf = [point(u - 0.064, d), point(u + 0.064, d)];
    mass.loft([point(x - 0.038, 0.21), point(x + 0.038, 0.21)], leaf, 0.61, 0.87 + 0.078 * Math.sin(i * 13), leafTints[i % 5]);
  }
}

export function paintedFront(mass, glass, f, top) {
  const { band, panel, length: w } = f;
  const step = (top - 4.54) / 3;
  for (const j of [-1, 0, 1]) {
    const x = w * (0.5 + j * 0.29);
    for (let i = 0; i < 3; i++) {
      const sill = 4.84 + step * i, head = sill + 1.61;
      lights(glass, f, x - 0.53, x + 0.53, sill, head, 2, t.tires, i + j + 1);
      panel(x - 0.53, x + 0.53, sill + 0.77, sill + 0.838, t.tires, 0.114);
      band(x - 0.637, x + 0.637, sill - 0.102, sill, 0.194, t.cornice);
      arch(mass, glass, f, x, 0.53, head, 0.103);
    }
    const l = x - 1.04, r = x + 1.04;
    if (j) lights(glass, f, l, r, 0.67, 3.17, 3, t.tires, j + 1);
    else {
      // The single glazed door has narrower sidelights than the display bays.
      for (const [a, b] of [[l, x - 0.532], [x - 0.532, x + 0.532], [x + 0.532, r]]) {
        lights(glass, f, a, b, 0.05, 3.17, 1, t.tires, 1);
      }
      for (const u of [l, x + 0.532]) panel(u, u + 0.508, 1.57, 1.632, t.tires, 0.119);
      band(x - 0.53, x + 0.53, 0.064, 0.167, 0.158, t.tires);
    }
    arch(mass, glass, f, x, 1.04, 3.17, 0.192);
    for (const u of [l, r]) band(u - 0.055, u + 0.055, j ? 0.67 : 0.05, 3.17, 0.125, t.tires);
    panel(l, r, 2.62, 2.697, t.tires, 0.117);
    if (j) {
      band(l - 0.11, r + 0.11, 0.554, 0.67, 0.218, t.precast);
      panel(l, r, 1.57, 1.632, t.tires, 0.119);
    } else {
      band(x - 0.57, x + 0.57, 2.13, 2.22, 0.158, t.tires);
      for (const s of [-1, 1]) {
        const u = x + s * 0.532;
        band(u - 0.047, u + 0.047, 0.06, 2.13, 0.156, t.tires);
        pot(mass, f, x + s * 1.72, t.masonry[0]);
      }
      band(x - 0.46, x - 0.423, 0.88, 1.36, 0.191, t.shop, 0.065);
    }
  }
  canopy(mass, f, w / 2);
  band(0, w, top - 0.49, top - 0.31, 0.142, t.paint[3]);
  band(0, w, top - 0.31, top - 0.23, 0.213, t.masonry[2]);
  band(0, w, top - 0.23, top, 0.276, t.paint[3]);
  band(0, w, top, top + 0.074, 0.304, t.bronze, -0.17);
}

// The adjoining brown frontage has tapered brick heads, pale keystones
// and small diamond lights. The middle spandrels carry inset cast panels.
function stoneWindow(mass, glass, f, x, sill, head, seed) {
  const { band, panel, rect } = f;
  const l = x - 0.657, r = x + 0.657;
  lights(glass, f, l, r, sill, head, 1, t.tires, seed);
  panel(l, r, (sill + head) / 2 - 0.19, (sill + head) / 2 - 0.117, t.tires, 0.098);
  band(l - 0.119, r + 0.119, sill - 0.1, sill, 0.241, t.precast);
  const y = head - 0.429;
  band(l, r, y - 0.064, y, 0.133, t.tires);
  for (let j = 0; j < 4; j++) {
    const u = l + j * (r - l) / 4, v = u + (r - l) / 4;
    bar(mass, f, u, y, v, head - 0.066, 0.027, 0.129, t.tires);
    bar(mass, f, v, y, u, head - 0.066, 0.027, 0.129, t.tires);
  }
  const headCut = r => rect(x - r, x + r, 0.11, 0.026);
  mass.loft(headCut(0.688), headCut(0.89), head, head + 0.312, t.masonry[0], { cap: true });
  for (const s of [-1, 1]) {
    for (let j = 1; j < 6; j++) {
      bar(mass, f, x + s * 0.114 * j, head, x + s * 0.148 * j, head + 0.31, 0.018, 0.124, t.cornice);
    }
    const u = x + s * 0.739;
    band(u - 0.106, u + 0.106, head - 0.172, head, 0.169, t.lintel);
  }
  const key = r => rect(x - r, x + r, 0.211, 0.092);
  mass.loft(key(0.103), key(0.185), head - 0.042, head + 0.381, t.precast, { cap: true });
}

function relief(mass, f, x, y) {
  const { band, panel } = f;
  band(x - 0.582, x + 0.582, y, y + 0.55, 0.131, t.precast);
  panel(x - 0.51, x + 0.51, y + 0.068, y + 0.482, t.stone, 0.142, t.cornice);
  for (const s of [-1, 1]) {
    const end = x + s * 0.45, mid = x + s * 0.253;
    for (const h of [-1, 1]) {
      const tip = y + 0.275 + h * 0.145;
      bar(mass, f, x, y + 0.275, mid, tip, 0.049, 0.188, t.lintel);
      bar(mass, f, mid, tip, end, y + 0.275, 0.049, 0.188, t.lintel);
    }
  }
  band(x - 0.087, x + 0.087, y + 0.185, y + 0.365, 0.218, t.precast, 0.13);
}

export function stoneFront(mass, glass, f, top) {
  const { band, length: w } = f;
  const pitch = w / 3;
  const entry = w - pitch / 2;
  band(0, entry - 0.94, 0, 0.43, 0.12, t.precast);
  band(entry + 0.94, w, 0, 0.43, 0.12, t.precast);
  band(0, w, 3.61, 3.78, 0.27, t.precast);
  band(0, w, 3.78, 3.86, 0.34, t.lintel);
  for (let i = 0; i < 3; i++) {
    const x = (i + 0.5) * pitch;
    if (i < 2) {
      stoneWindow(mass, glass, f, x, 1.08, 3.11, i);
      for (const s of [-1, 1]) {
        const u = x + s * 0.792;
        band(u - 0.076, u + 0.076, 0.95, 3.18, 0.174, t.precast);
      }
    } else {
      // Keep the framed reveal shallow and the path to the door level.
      band(x - 0.94, x + 0.94, 0, 3.21, 0.085, t.tires);
      f.panel(x - 0.63, x + 0.63, 0.05, 2.73, t.bronze, 0.114, t.glass);
      glass.panel(f.point(x - 0.52), f.point(x + 0.52), 0.37, 2.27, t.windows[2], 0.127, t.glass);
      band(x - 0.495, x - 0.45, 0.89, 1.34, 0.178, t.shop, 0.103);
      band(x - 0.65, x + 0.65, 2.29, 2.38, 0.157, t.bronze);
      band(x - 0.77, x + 0.77, 0.01, 0.061, 0.218, t.cornice);
      band(x - 0.106, x + 0.106, 2.78, 2.98, 0.2, t.bronze);
      f.panel(x - 0.076, x + 0.076, 2.815, 2.945, t.shop, 0.214, t.lintel);
      for (const s of [-1, 1]) {
        const u = x + s * 1.034;
        band(u - 0.147, u + 0.147, 0, 3.28, 0.254, t.precast);
        band(u - 0.182, u + 0.182, 0, 0.44, 0.29, t.stone);
        band(u - 0.218, u + 0.218, 3.07, 3.28, 0.34, t.lintel);
        for (let j = 1; j < 5; j++) {
          const y = 0.44 + j * 0.526;
          f.panel(u - 0.147, u + 0.147, y, y + 0.018, t.cornice, 0.262);
        }
        pot(mass, f, x + s * 1.24, t.bronze);
      }
      band(x - 1.27, x + 1.27, 3.28, 3.52, 0.42, t.precast);
      band(x - 1.36, x + 1.36, 3.52, 3.62, 0.54, t.lintel);
    }
    for (const y of [4.03, 7.42]) {
      relief(mass, f, x, y);
      stoneWindow(mass, glass, f, x, y + 0.791, y + 2.62, i);
    }
  }
  for (let j = 0; j <= 3; j++) {
    const x = j === 0 ? 0.28 : j === 3 ? w - 0.28 : pitch * j;
    band(x - 0.271, x + 0.271, 3.86, top - 0.47, 0.105, t.masonry[2]);
    band(x - 0.278, x + 0.278, top - 1.018, top - 0.69, 0.171, t.lintel);
  }
  band(0, w, top - 0.62, top - 0.47, 0.18, t.bronze);
  band(0, w, top - 0.47, top + 0.04, 0.23, t.masonry[2]);
  band(0, w, top + 0.04, top + 0.12, 0.262, t.stone, -0.19);
}
