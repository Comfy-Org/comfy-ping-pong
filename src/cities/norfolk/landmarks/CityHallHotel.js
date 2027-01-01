import { FRONTAGE as t } from '../materials.js';
import { circle } from './MemorialDome.js';
import { fanlight, roundel } from './NorthTrim.js';
import { lights } from './StreetFront.js';
import { endBay, hotelArcade, hotelAxis, pierOffset } from './HotelArcade.js';

export { hotelAxis };

// The lens sits above the pale soffit, inside a tapered dark reflector.
// Return the cutout for the panel that carries it.
function downlight(mass, centre) {
  const ring = r => circle(centre, r, 12);
  mass.block(ring(0.123), { holes: [ring(0.09).reverse()], base: 3.872, top: 3.887,
    tone: t.slate, edges: false, soffit: true });
  mass.loft(ring(0.09).reverse(), ring(0.065).reverse(), 3.887, 3.93, t.tires);
  mass.block(ring(0.066), { base: 3.93, top: 3.95, tone: t.shop, edges: false, soffit: true });
  return ring(0.101).reverse();
}

// The bowed fascia folds over the roof and under the soffit. Leave
// open joints between the metal sheets, backed by the dark inner skin.
function canopy(mass, { point, band }, x) {
  const at = (u, d) => point(x + u, d);
  const angle = i => Math.PI * i / 32;
  const along = (i, d) => -(3.94 + d) * Math.cos(angle(i));
  const rim = (i, d) => at(along(i, d), 0.21 + (2.29 + d) * Math.sin(angle(i)));
  const arc = (d, l = 0, r = 32, gap = 0) => {
    const row = [rim(l + gap, d)];
    for (let i = l + 1; i < r; i++) row.push(rim(i, d));
    row.push(rim(r - gap, d));
    return row;
  };
  const strip = (outside, inside, ...cut) => [...arc(outside, ...cut), ...arc(inside, ...cut).reverse()];
  // Return the roof between the stone jambs. Step the back flashing
  // over the two metal circles in the recessed entrance glazing.
  const back = [at(3.91, 0), at(1.91, 0), at(1.91, -0.74), at(-1.91, -0.74), at(-1.91, 0), at(-3.91, 0)];
  mass.block([...arc(-0.03), ...back], { base: 3.957, top: 4.578,
    tone: t.tires, roof: t.roofs[1], soffit: true, edges: false });
  band(x - 1.91, x + 1.91, 4.045, 4.635, -0.686, t.slate, -0.87);
  band(x - 3.91, x + 3.91, 4.578, 4.635, 0.104, t.recess);
  mass.block(strip(0.033, -0.13), { base: 4.57, top: 4.63, tone: t.silver, soffit: true, edges: false });
  mass.block(strip(0.018, -0.128), { base: 3.854, top: 3.914, tone: t.tires, soffit: true, edges: false });

  // Five panels follow the curve. The wide centre panel has a second
  // pair of lights over the doors, behind the row at the leading edge.
  const joints = [0, 6, 11, 21, 26, 32], inset = -0.114, gap = 0.032;
  for (let i = 1; i < joints.length; i++) {
    const l = joints[i - 1], r = joints[i];
    mass.block(strip(0, -0.052, l, r, 0.044), { base: 3.91, top: 4.574, tone: t.windows[0], edges: false });
    const panel = arc(inset, l, r, gap);
    // On the tight bends keep the whole bezel outboard of the joint.
    const outer = l === 0 || r === 32;
    const holes = [downlight(mass, rim((l + r) / 2, outer ? -0.36 : -0.54))];
    const left = along(l + gap, inset), right = along(r - gap, inset);
    const centre = i === 3;
    if (centre) {
      for (const side of [-1, 1]) holes.push(downlight(mass, at(side * 1.16, 0.34)));
    }
    const backEdge = centre ? -0.74 : 0;
    panel.push(at(right, backEdge), at(left, backEdge));
    mass.block(panel, { holes, base: 3.884, top: 3.952, tone: t.paint[5], soffit: true, edges: false });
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

// Keep the entrance on the original apron centreline. Three arched
// bays fit between the broad piers, with a shorter return at the end.
export function hotelEntrance(mass, glass, f, top) {
  const { length: w, band } = f;
  const x = hotelAxis(w);
  hotelArcade(mass, glass, f, top);
  for (const s of [-1, 1]) {
    const pier = x + s * pierOffset;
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
    // The raised stone discs interrupt both rails of the frieze.
    roundel(mass, f, d, 7.79, 0.236, 0.481, t.lintel);
    roundel(mass, f, d, 7.79, 0.198, 0.495, t.cornice);
    roundel(mass, f, d, 7.79, 0.167, 0.537, t.lintel);
  }
}

// The front steps back twice. Finish the narrow projecting end with
// solid stone and leave its depth out of the long wing's bay spacing.
const returnDepth = 1.49;
const setback = returnDepth - 0.52; // The footprint already turns back by 0.52 m.

function endPier({ band }, left, right, base, spring) {
  band(left, right, base, spring, 0.55, t.paint[0]);
  for (const y of [base + 0.27, spring - 0.19]) {
    band(left - 0.11, right + 0.11, y, y + 0.19, 0.61, t.precast);
  }
}

// A single profile all the way round the head of the tower. The
// transverse courses run through the corners, the side courses butt
// against them so the metal caps never overlap on the roof.
function parapet({ length: w, band }, side, top) {
  for (const [bottom, high, front, back, tone] of [
    [-1.46, 0.33, 0.24, 0.33, t.lintel],
    [0.33, 0.48, 0.49, 0.45, t.precast],
    [0.48, 0.56, 0.51, 0.49, t.slate],
  ]) {
    const course = (l, r) => band(l, r, top + bottom, top + high, front, tone, -back);
    if (side === 0) {
      course(-front, w + front);
      // Cap the short solid return behind the first jamb.
      band(-front, 2 + back, top + bottom, top + high, -back, tone, -returnDepth);
    } else if (side === 1) course(back, w - front);
    else if (side === 2) course(-back, w + front);
    else course(0, w - setback);
  }
}

// Three close pairs above the entrance and one beyond the pier.
// Continue their recessed sashes on both wings. Only the short
// transverse wall needs narrower pairs between the two corners.
export function hotelUpper(mass, glass, f, base, top, floors, side) {
  const { length: w, band, panel } = f;
  const axis = hotelAxis(w), pitch = (top - base) / floors;
  const front = side === 0, end = side === 7 ? w - setback : w;
  const half = Math.min(1.06, end * 0.145);
  const bays = front ? [endBay(axis), axis - 3.72, axis, axis + 3.72] : [end / 4, end * 3 / 4];
  const buff = t.masonry[3], spring = top - 1.46;
  if (front) {
    band(-0.21, 2, base, spring, -0.52, buff, -returnDepth);
    band(-0.21, 0, base, spring, 0.21, buff, -0.52);
    band(w, w + 0.21, base, spring, 0.21, buff);
  }
  let start = 0;
  for (const [j, x] of bays.entries()) {
    const a = x - half, b = x + half;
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
    if (!front) continue;
    // Shallow rectangular relief and a plain boss between the first
    // two pairs. Keep the large fascia above the arches blank.
    const y = base + pitch - 0.14;
    for (const h of [y - 0.285, y + 0.245]) panel(a, b, h, h + 0.04, t.precast, 0.221);
    for (const u of [a, b - 0.04]) panel(u, u + 0.04, y - 0.245, y + 0.245, t.precast, 0.221);
    roundel(mass, f, x, y, 0.229, 0.255, t.precast, 12);
    roundel(mass, f, x, y, 0.164, 0.296, t.lintel, 12);
  }
  band(start, end, base, spring, 0.21, buff);
  if (front) {
    for (const x of [axis - pierOffset, axis + pierOffset]) endPier(f, x - 0.53, x + 0.53, base, spring);
    endPier(f, -0.21, 0.55, base, spring);
  } else if (side === 2) {
    endPier(f, end - 0.44, end + 0.21, base, spring);
  } else {
    endPier(f, 0, 0.55, base, spring);
    endPier(f, end - 0.55, end, base, spring);
  }
  for (const [y, rise, out, tone] of [
    [base, 0.28, 0.68, t.lintel], [top - 2 * pitch, 0.1, 0.33, t.precast],
  ]) {
    if (front) {
      band(-out, w + out, y, y + rise, out, tone);
      band(-out, 0, y, y + rise, 0, tone, -returnDepth);
    } else band(0, side === 1 ? w - out : end, y, y + rise, out, tone);
  }
  parapet(f, side, top);
  for (const x of bays) {
    archLayers(mass, f.rect, x, spring, [
      [half + 0.13, 0.285, t.precast], [half, 0.304, t.bronze], [half - 0.073, 0.319, t.glass],
    ], 0.22);
    fanlight(mass, f, x, spring, half, t.bronze, 0.344);
  }
}
