import { FRONTAGE as t } from '../materials.js';
import { circle } from './MemorialDome.js';
import { fanlight, roundel } from './NorthTrim.js';
import { lights } from './StreetFront.js';
import { hotelArcade, hotelAxis } from './HotelArcade.js';

export { hotelAxis };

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

function archLayers(mass, rect, x, y, layers, back) {
  for (const [radius, depth, tone] of layers) {
    const cut = a => {
      const half = Math.max(0.004, radius * Math.cos(a));
      return rect(x - half, x + half, depth, back);
    };
    for (let j = 0; j < 10; j++) {
      const a = j * Math.PI / 20, b = (j + 1) * Math.PI / 20;
      mass.loft(cut(a), cut(b), y + radius * Math.sin(a), y + radius * Math.sin(b), tone);
    }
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

const pierOffset = 6.36;
const endBay = axis => (axis - pierOffset - 0.59) / 2;

// Keep the entrance on the original apron centreline. Three arched
// bays fit between the broad piers, with a shorter return at the end.
export function hotelEntrance(mass, glass, f, top) {
  const { length: w, band } = f;
  const x = hotelAxis(w);
  hotelArcade(mass, glass, f, top);
  const end = endBay(x);
  windowPair(glass, f, end, 1);
  lights(glass, f, end - 1.26, end + 1.26, 0.65, 3.37, 3, t.tires, 3);
  band(end - 1.34, end + 1.34, 0.51, 0.658, 0.194, t.precast);
  band(end - 1.26, end + 1.26, 2.61, 2.69, 0.137, t.tires);
  for (const s of [-1, 1]) {
    const u = x + s * 4.14, pier = x + s * pierOffset;
    windowPair(glass, f, u, 2);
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
  }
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

// Three close pairs above the entrance and one beyond the pier.
// The buff skin stops at each opening, leaving both sashes in shadow
// behind the stone sill. Only the top floor breaks into the frieze.
export function hotelUpper(mass, glass, f, base, top, floors) {
  const { length: w, band, panel } = f;
  const axis = hotelAxis(w), pitch = (top - base) / floors;
  const bays = [endBay(axis), axis - 3.72, axis, axis + 3.72];
  const buff = t.masonry[3], spring = top - 1.46;
  // Return the short corner into the side wall, stopping before its
  // first window. Keep the long wing on its existing survey line.
  band(0.012, 2.02, base, top, -0.51, buff, -1.49);
  band(0, 2.03, spring, top + 0.33, -0.33, t.lintel, -1.52);
  band(-0.04, 2.07, top + 0.33, top + 0.48, -0.45, t.precast, -1.56);
  band(-0.06, 2.09, top + 0.48, top + 0.56, -0.49, t.slate, -1.58);
  let start = 0;
  for (const [j, x] of bays.entries()) {
    const a = x - 1.06, b = x + 1.06;
    band(start, a, base, spring, 0.21, buff);
    band(x - 0.076, x + 0.076, base, spring, 0.184, buff);
    start = b;
    let foot = base;
    for (let i = 0; i < floors; i++) {
      const y = base + i * pitch, sill = y + 0.67;
      const head = i === floors - 1 ? spring : y + pitch - 0.96;
      band(a, b, foot, sill, 0.21, buff);
      for (const [l, r] of [[a, x - 0.076], [x + 0.076, b]]) {
        lights(glass, f, l, r, sill, head, 1, t.bronze, i + j);
        const rail = sill + 0.51 * (head - sill);
        panel(l, r, rail, rail + 0.061, t.bronze, 0.092);
        band(l - 0.044, r + 0.044, sill - 0.094, sill, 0.279, t.lintel);
      }
      foot = head;
    }
    // Shallow rectangular relief and a plain boss between the first
    // two pairs. Keep the large fascia above the arches blank.
    const y = base + pitch - 0.14;
    for (const h of [y - 0.285, y + 0.245]) panel(a, b, h, h + 0.04, t.precast, 0.221);
    for (const u of [a, b - 0.04]) panel(u, u + 0.04, y - 0.245, y + 0.245, t.precast, 0.221);
    roundel(mass, f, x, y, 0.229, 0.255, t.precast, 12);
    roundel(mass, f, x, y, 0.164, 0.296, t.lintel, 12);
  }
  band(start, w, base, spring, 0.21, buff);
  for (const x of [axis - pierOffset, axis + pierOffset]) {
    band(x - 0.53, x + 0.53, base, spring, 0.55, t.paint[0]);
    for (const y of [base + 0.27, spring - 0.19]) {
      band(x - 0.64, x + 0.64, y, y + 0.19, 0.61, t.precast);
    }
  }
  band(0, w, base, base + 0.28, 0.68, t.lintel);
  band(0, w, top - 2 * pitch, top - 2 * pitch + 0.1, 0.33, t.precast);
  band(0, w, spring, top + 0.33, 0.24, t.lintel, -0.33);
  band(0, w, top + 0.33, top + 0.48, 0.49, t.precast, -0.45);
  band(0, w, top + 0.48, top + 0.56, 0.51, t.slate, -0.49);
  for (const x of bays) {
    archLayers(mass, f.rect, x, spring, [
      [1.19, 0.285, t.precast], [1.06, 0.304, t.bronze], [0.987, 0.319, t.glass],
    ], 0.22);
    fanlight(mass, f, x, spring, 1.06, t.bronze, 0.344);
  }
}
