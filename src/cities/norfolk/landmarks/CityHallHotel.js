import { FRONTAGE as t } from '../materials.js';
import { circle } from './MemorialDome.js';
import { bar, doors, roundel } from './NorthTrim.js';
import { lights } from './StreetFront.js';

// The downtown hotel's entrance photograph shows a bowed dark fascia
// and a light soffit. The elliptical plan fits the existing pavement
// depth and leaves the paired doors and both sidelights unobstructed.
function canopy(mass, { point, band }, x) {
  const rim = (i, d) => {
    const a = Math.PI * i / 24;
    return point(x - (3.94 + d) * Math.cos(a), 0.21 + (2.29 + d) * Math.sin(a));
  };
  const arc = d => Array.from({ length: 25 }, (_, i) => rim(i, d));
  band(x - 3.94, x + 3.94, 3.91, 4.58, 0.215, t.slate);
  mass.block(arc(0), { base: 3.91, top: 4.58, tone: t.slate, soffit: true, edges: false });
  mass.block(arc(-0.107), { base: 3.884, top: 3.92, tone: t.precast, soffit: true, edges: false });
  mass.block(arc(0.033), { base: 4.58, top: 4.656, tone: t.silver, edges: false });
  for (let i = 0; i < 7; i++) {
    const a = Math.PI * (i + 1) / 8, u = x + 3.31 * Math.cos(a), d = 0.21 + 1.76 * Math.sin(a);
    band(u - 0.105, u + 0.105, 3.85, 3.889, d + 0.105, t.slate, d - 0.105);
    band(u - 0.066, u + 0.066, 3.837, 3.852, d + 0.066, t.shop, d - 0.066);
  }
}

// Concentric stone reveals above the vestibule and both street lights.
// Each half-round stops at the spring line so the lower glass can reflect.
function head(mass, f, x, y, r, entrance = false) {
  const { rect, band } = f;
  const layers = [[r, 0.267, t.tires], [r - 0.08, 0.279, t.glass]];
  if (!entrance) layers.push([r + 0.19, 0.221, t.precast], [r + 0.1, 0.253, t.lintel]);
  for (const [radius, depth, tone] of layers) {
    const cut = a => {
      const half = Math.max(0.004, radius * Math.cos(a));
      return rect(x - half, x + half, depth, 0.031);
    };
    for (let j = 0; j < 10; j++) {
      const a = j * Math.PI / 20, b = (j + 1) * Math.PI / 20;
      mass.loft(cut(a), cut(b), y + radius * Math.sin(a), y + radius * Math.sin(b), tone);
    }
  }
  // The large opening has a projecting archivolt. Loft only the
  // stone annulus so the inset dark fanlight remains visible.
  if (entrance) {
    const outer = r + 0.267;
    const half = (radius, h) => Math.sqrt(Math.max(0, radius * radius - h * h));
    const cut = (h, s) => {
      const u = x + s * half(r, h), v = x + s * Math.max(0.004, half(outer, h));
      return rect(Math.min(u, v), Math.max(u, v), 0.486, 0.03);
    };
    // Radial joints across the projecting stone, clear of the glass.
    for (let i = 1; i < 12; i++) {
      const a = i * Math.PI / 12;
      bar(mass, f, x + r * Math.cos(a), y + r * Math.sin(a),
        x + outer * Math.cos(a), y + outer * Math.sin(a), 0.018, 0.493, t.cornice);
    }
    // Match the inner arc's cuts, then close the crown above it.
    const heights = Array.from({ length: 11 }, (_, i) => r * Math.sin(i * Math.PI / 20));
    const start = Math.asin(r / outer);
    for (let i = 1; i <= 4; i++) heights.push(outer * Math.sin(start + (Math.PI / 2 - start) * i / 4));
    for (let i = 1; i < heights.length; i++) {
      const a = heights[i - 1], b = heights[i];
      for (const s of [-1, 1]) mass.loft(cut(a, s), cut(b, s), y + a, y + b, t.lintel);
    }
  } else {
    // Circular tracery between the two vertical glazing bars.
    roundel(mass, f, x, y + 0.472, 0.421, 0.308, t.tires);
    roundel(mass, f, x, y + 0.472, 0.37, 0.32, t.glass);
  }
  band(x - r, x + r, y - 0.06, y + 0.034, 0.299, t.tires);
  for (const s of [-1, 1]) {
    const u = x + s * r / 3;
    band(u - 0.029, u + 0.029, y, y + (r - 0.08) * 0.94, 0.294, t.tires, 0.258);
  }
}

// The dark drum over the doors bows out from the straight sidelights.
// Restrict the curve to the head, leaving the paving below untouched.
function vestibule(mass, glass, f, x) {
  const { band, panel, point } = f;
  lights(glass, f, x - 1.07, x + 1.07, 0.06, 2.62, 2, t.tires);
  doors(f, x, 1.07, t.slate, 2.49);
  band(x - 1.906, x + 1.906, 2.57, 2.89, 0.251, t.slate);
  const bow = d => Array.from({ length: 17 }, (_, i) => {
    const u = i / 8 - 1;
    return point(x + (1.204 + d) * u, 0.211 + (0.49 + d) * (1 - u * u));
  });
  mass.block(bow(0), { base: 2.42, top: 2.976, tone: t.slate, soffit: true, edges: false });
  for (const y of [2.41, 2.927]) {
    mass.block(bow(0.036), { base: y, top: y + 0.055, tone: t.bronze, soffit: true, edges: false });
  }
  for (const s of [-1, 1]) {
    const u = x + s * 1.104, side = x + s * 1.482;
    band(u - 0.052, u + 0.052, 0.04, 2.485, 0.278, t.tires);
    band(u - 0.028, u + 0.028, 0.04, 2.485, 0.294, t.slate);
    panel(side - 0.355, side + 0.355, 1.72, 1.803, t.tires, 0.108);
    panel(side - 0.355, side + 0.355, 0.31, 1.05, t.slate, 0.112);
    panel(side - 0.296, side + 0.296, 0.38, 0.98, t.recess, 0.126);
  }
}

function windowPair(glass, f, x, seed) {
  for (const s of [-1, 1]) {
    const u = x + s * 0.609;
    lights(glass, f, u - 0.54, u + 0.54, 5.02, 6.84, 1, t.bronze, seed);
    f.band(u - 0.54, u + 0.54, 5.89, 5.96, 0.124, t.bronze);
    f.band(u - 0.58, u + 0.58, 4.926, 5.024, 0.174, t.precast);
  }
}

// The lamps stand out from the stone on short upturned brackets.
// Keep the angled flagstaffs bare, above the walking clearance.
function pierFittings(mass, f, pier, side) {
  const { band, point, rect } = f;
  const lamp = pier - side * 0.535;
  band(lamp - 0.084, lamp + 0.084, 2.36, 2.72, 0.27, t.slate);
  const arm = d => rect(lamp - 0.035, lamp + 0.035, d + 0.036, d - 0.036);
  mass.loft(arm(0.235), arm(0.491), 2.39, 2.502, t.slate);
  const globe = r => circle(point(lamp, 0.491), r, 10);
  mass.loft(globe(0.056), globe(0.127), 2.47, 2.553, t.bronze, { cap: true });
  const profile = [[2.55, 0.109], [2.63, 0.171], [2.74, 0.171], [2.824, 0.105], [2.856, 0.032]];
  for (let i = 1; i < profile.length; i++) {
    const [y, r] = profile[i - 1], [top, radius] = profile[i];
    mass.loft(globe(r), globe(radius), y, top, t.paint[0], { cap: i === profile.length - 1 });
  }
  roundel(mass, f, pier, 3.34, 0.183, 0.277, t.slate, 10);
  const pole = (d, r) => circle(point(pier, d), r, 8);
  mass.loft(pole(0.26, 0.064), pole(2.42, 0.042), 3.32, 6.49, t.tires);
  mass.loft(pole(2.42, 0.086), pole(2.46, 0.033), 6.478, 6.614, t.shop, { cap: true, soffit: true });
}

// Centre of the third of the four bays, shared with the walk below.
export const hotelAxis = width => width * 5 / 8;

// Keep the entrance on the original apron centreline. Three arched
// bays fit between the broad piers, with a shorter return at the end.
export function hotelEntrance(mass, glass, f, top) {
  const { length: w, band, panel } = f;
  const x = hotelAxis(w);
  panel(0, w, 0.01, top, t.lintel, 0.038);
  band(x - 1.91, x + 1.91, 0, 0.07, 0.182, t.slate);
  for (let i = 1; i <= 13; i++) {
    const y = i * 0.537;
    panel(0, w, y, y + 0.035, t.cornice, 0.044);
  }
  const end = (x - 6.95) / 2;
  windowPair(glass, f, end, 1);
  lights(glass, f, end - 1.26, end + 1.26, 0.65, 3.37, 3, t.tires, 3);
  band(end - 1.34, end + 1.34, 0.51, 0.658, 0.194, t.precast);
  band(end - 1.26, end + 1.26, 2.61, 2.69, 0.137, t.tires);
  for (const s of [-1, 1]) {
    const u = x + s * 4.14, pier = x + s * 6.36;
    windowPair(glass, f, u, 2);
    lights(glass, f, u - 1.16, u + 1.16, 0.61, 2.54, 3, t.tires, 2);
    head(mass, f, u, 2.54, 1.16);
    band(u - 1.25, u + 1.25, 0.48, 0.614, 0.218, t.precast);
    band(u - 1.16, u + 1.16, 2.22, 2.284, 0.135, t.tires);
    for (const d of [u - 1.2, u + 1.2]) band(d - 0.057, d + 0.057, 0.61, 2.55, 0.181, t.precast);
    band(pier - 0.53, pier + 0.53, 0.07, top, 0.221, t.paint[0]);
    band(pier - 0.61, pier + 0.61, 0.07, 0.64, 0.283, t.precast);
    for (const y of [4.53, 4.68, 7.08]) band(pier - 0.61, pier + 0.61, y, y + 0.1, 0.301, t.lintel);
    // Short bent arms carry downlights high on the two outer piers.
    const arm = d => f.rect(pier - 0.039, pier + 0.039, d + 0.041, d - 0.041);
    band(pier - 0.096, pier + 0.096, 6.21, 6.47, 0.312, t.tires);
    mass.loft(arm(0.285), arm(0.847), 6.32, 6.58, t.slate);
    mass.loft(arm(0.847), arm(0.93), 6.58, 7.03, t.slate);
    band(pier - 0.228, pier + 0.228, 6.99, 7.16, 1.15, t.slate, 0.72);
    band(pier - 0.184, pier + 0.184, 6.972, 7, 1.11, t.silver, 0.77);
    pierFittings(mass, f, pier, s);
    const jamb = x + s * 2.063;
    band(jamb - 0.155, jamb + 0.155, 0.03, 5.14, 0.282, t.precast);
    band(jamb - 0.089, jamb + 0.089, 0.19, 5.14, 0.313, t.lintel);
    band(jamb - 0.188, jamb + 0.188, 4.97, 5.14, 0.502, t.lintel);
    band(jamb - 0.17, jamb + 0.17, 4.91, 4.97, 0.393, t.precast);
    const side = x + s * 1.482;
    lights(glass, f, side - 0.392, side + 0.392, 0.15, 2.62, 1, t.slate, 1);
    band(side - 0.392, side + 0.392, 0.07, 0.23, 0.169, t.slate);
  }
  vestibule(mass, glass, f, x);
  lights(glass, f, x - 1.906, x + 1.906, 2.89, 5.14, 4, t.tires, 2);
  head(mass, f, x, 5.14, 1.91, true);
  canopy(mass, f, x);
  for (const y of [7.25, 7.46]) band(0, w, y, y + 0.114, 0.316, t.lintel);
  // Low relief between the piers, with a pair of plain medallions.
  band(x - 5.71, x + 5.71, 7.583, 7.992, 0.436, t.precast, 0.212);
  for (const y of [7.59, 7.93]) band(x - 5.41, x + 5.41, y, y + 0.055, 0.469, t.lintel, 0.43);
  for (const s of [-1, 1]) {
    const end = x + s * 5.38, d = x + s * 2.04;
    band(end - 0.03, end + 0.03, 7.645, 7.93, 0.469, t.lintel, 0.43);
    roundel(mass, f, d, 7.79, 0.236, 0.476, t.lintel, 12);
    roundel(mass, f, d, 7.79, 0.164, 0.509, t.cornice, 12);
  }
}
