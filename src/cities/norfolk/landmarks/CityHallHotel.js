import { FRONTAGE as t } from '../materials.js';
import { doors, roundel } from './NorthTrim.js';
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
function head(mass, { rect, band }, x, y, r) {
  for (const [radius, depth, tone] of [[r + 0.19, 0.221, t.precast], [r + 0.1, 0.253, t.lintel],
    [r, 0.267, t.tires], [r - 0.08, 0.279, t.glass]]) {
    const cut = a => {
      const half = Math.max(0.004, radius * Math.cos(a));
      return rect(x - half, x + half, depth, 0.031);
    };
    for (let j = 0; j < 10; j++) {
      const a = j * Math.PI / 20, b = (j + 1) * Math.PI / 20;
      mass.loft(cut(a), cut(b), y + radius * Math.sin(a), y + radius * Math.sin(b), tone);
    }
  }
  band(x - r, x + r, y - 0.06, y + 0.034, 0.299, t.tires);
  for (const s of [-1, 1]) {
    const u = x + s * r / 3;
    band(u - 0.029, u + 0.029, y, y + (r - 0.08) * 0.94, 0.294, t.tires, 0.258);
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

// Keep the entrance on the original apron centreline. Three arched
// bays fit between the broad piers, with a shorter return at the end.
export function hotelEntrance(mass, glass, f, x, top) {
  const { length: w, band, panel } = f;
  panel(0, w, 0.01, top, t.lintel, 0.038);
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
    const lamp = x + s * 5.825;
    band(lamp - 0.084, lamp + 0.084, 2.36, 2.72, 0.335, t.slate);
    band(lamp - 0.135, lamp + 0.135, 2.478, 2.544, 0.494, t.bronze, 0.29);
    roundel(mass, f, lamp, 2.684, 0.157, 0.456, t.lintel, 10);
    const jamb = x + s * 2.063;
    band(jamb - 0.155, jamb + 0.155, 0.03, 5.14, 0.282, t.precast);
    band(jamb - 0.089, jamb + 0.089, 0.19, 5.14, 0.313, t.lintel);
    const side = x + s * 1.482;
    lights(glass, f, side - 0.392, side + 0.392, 0.15, 2.62, 1, t.slate, 1);
    band(side - 0.392, side + 0.392, 0.07, 0.23, 0.169, t.slate);
  }
  lights(glass, f, x - 1.07, x + 1.07, 0.06, 2.62, 2, t.tires);
  doors(f, x, 1.07, t.slate, 2.49);
  band(x - 1.906, x + 1.906, 2.57, 2.89, 0.251, t.slate);
  lights(glass, f, x - 1.906, x + 1.906, 2.89, 5.14, 4, t.tires, 2);
  head(mass, f, x, 5.14, 1.91);
  canopy(mass, f, x);
  for (const y of [7.25, 7.46]) band(0, w, y, y + 0.114, 0.316, t.lintel);
  // Low relief between the piers, with a pair of plain medallions.
  band(x - 5.71, x + 5.71, 7.583, 7.992, 0.436, t.precast, 0.212);
  for (const d of [x - 2.04, x + 2.04]) {
    roundel(mass, f, d, 7.79, 0.236, 0.476, t.lintel, 12);
    roundel(mass, f, d, 7.79, 0.164, 0.509, t.cornice, 12);
  }
}
