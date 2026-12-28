import { FRONTAGE } from '../materials.js';
import { doorPair, soffit } from './CharlotteDetails.js';
import { balcony, brickFace, face, lights } from './StreetFront.js';

const { masonry, slate, lintel, precast, tires, bronze, roofs, silver, cornice } = FRONTAGE;
export const charlotteDoors = [
  { edge: 4, left: 10.66, right: 15.04, files: 2 },
  { edge: 5, left: 14.76, right: 22.35, files: 4 },
];

// At the fork both hoods hang from the solid spandrel below the deck
// vents. The longer one has a third tie over the meeting stiles.
function entryHood(mass, f, l, r, depth, front, count) {
  const { band, rect } = f;
  // Keep the dark core inside the folded end caps so the two finishes
  // never share an exposed face when looking along the sidewalk.
  band(l + 0.06, r - 0.06, 3.06, 3.27, front, tires, depth);
  soffit(f, l, r, front - 0.02, depth + 0.08, 3.06, count * 2 + 3);
  // Return the folded edge at the ends. Separate the inner bank of
  // trays from the outer lights directly over the line of the piers.
  band(l, r, 3.012, 3.06, 0.056, slate, -0.032);
  for (const a of [l, r - 0.06]) band(a, a + 0.06, 2.99, 3.27, front, slate, depth);
  for (let i = 0; i <= count; i++) {
    const u = l + 0.49 + (r - l - 0.98) * i / count;
    const d = front - 0.32;
    band(u - 0.12, u + 0.12, 4.77, 5.11, 0.226, slate, 0.17);
    band(u - 0.043, u + 0.043, 4.86, 5.02, 0.324, silver, 0.226);
    band(u - 0.108, u + 0.108, 3.33, 3.39, d + 0.13, slate, d - 0.13);
    const tie = (v, radius) => rect(u - radius, u + radius, v + radius, v - radius);
    mass.loft(tie(d, 0.026), tie(0.268, 0.026), 3.376, 4.94, silver);
    mass.loft(tie(d, 0.048), tie(d - 0.18, 0.048), 3.38, 3.57, slate, { cap: true });
  }
}

// Use the same mat, kick plates and closers as the Charlotte arcade.
// The returns are glazed to the pier, with a continuous low stone shoe.
function vestibule(mass, shop, count) {
  const { band, rect, length: w } = shop;
  const mid = w / 2;
  doorPair(shop, mid, 1.04, 0.044, 2.57, 0.036);
  band(mid - 1.09, mid + 1.09, 2.57, 2.65, 0.146, bronze);
  for (const sign of [-1, 1]) {
    const edge = mid + sign * 1.04;
    const a = sign < 0 ? 0.27 : edge, b = sign < 0 ? edge : w - 0.27;
    band(a, b, 0.036, 0.245, 0.105, slate);
    band(a, b, 0.245, 0.283, 0.146, silver);
    for (let j = 0; j < count; j++) {
      const x = edge + sign * j * (b - a) / count;
      band(x - 0.039, x + 0.039, 0.055, 3.04, 0.129, bronze);
      band(x - 0.017, x + 0.017, 0.3, 2.65, 0.143, silver, 0.129);
    }
    // Bow the grip out of its two sockets, clear of the centre stile.
    const x = mid + sign * 0.166;
    const section = v => rect(x - 0.021, x + 0.021, v + 0.021, v - 0.021);
    for (const y of [0.88, 1.59]) band(x - 0.044, x + 0.044, y - 0.042, y + 0.042, 0.141, bronze, 0.066);
    mass.loft(section(0.124), section(0.226), 0.88, 0.956, FRONTAGE.shop);
    band(x - 0.021, x + 0.021, 0.956, 1.514, 0.247, FRONTAGE.shop, 0.205);
    mass.loft(section(0.226), section(0.124), 1.514, 1.59, FRONTAGE.shop);
  }
}

// The two OSM edges turn at the fork. Carry the projecting brick
// stacks down past the parking deck, with dark wings between them.
// The door axes pick up the two landings on the Charlotte walk.
export function charlotteApartments(mass, bricks, glass, f, side, podium, top) {
  const { length: w, band, point } = f;
  const bend = side === 4;
  const { left, right } = charlotteDoors.find(door => door.edge === side);
  const bays = bend ? [0, 4.12, left, right, w] : [0, 7.3, left, right, 29.42, w];
  const rise = (top - podium - 0.52) / 4;
  const wall = (a, b, depth) => face(mass, point(a, depth), point(b, depth));
  function brick(l, r, base, head, out, back) {
    band(l, r, base, head, out, masonry[0], back);
    brickFace(bricks, point(l, out), point(r, out), head, masonry[0], base, { offset: l, rise: base });
  }

  for (let j = 1; j < bays.length; j++) {
    const l = bays[j - 1], r = bays[j], width = r - l, mid = (l + r) / 2;
    const entry = j === 3, stack = j === 2 || j === bays.length - 1;
    const count = width < 5 ? 1 : 2, pitch = width / count;
    const depth = entry ? -1.29 : -0.39;
    const shop = wall(l, r, depth);
    // The paired doors sit behind glazed returns, under a deeper hood.
    band(l, r, 0, 3.92, depth, bronze, -1.74);
    for (const s of [-1, 1]) {
      const x = s < 0 ? l : r - 0.27;
      band(x, x + 0.27, 0, 4.13, 0.025, entry ? lintel : precast, -1.74);
      if (entry) {
        const a = point(x + (s < 0 ? 0.27 : 0), 0);
        const b = point(x + (s < 0 ? 0.27 : 0), depth);
        const reveal = s < 0 ? face(mass, a, b) : face(mass, b, a);
        lights(glass, reveal, 0, reveal.length, 0.28, 3.08, 2, tires, j);
        reveal.band(0, reveal.length, 0.036, 0.245, 0.105, slate);
        reveal.band(0, reveal.length, 0.245, 0.283, 0.146, silver);
        reveal.band(0, reveal.length, 2.65, 2.76, 0.13, slate);
        reveal.band(0.61, 0.68, 0.283, 3.04, 0.117, bronze);
      }
    }
    lights(glass, shop, 0.27, width - 0.27, 3.08, 3.86, count * 3, tires, j);
    shop.band(0.26, width - 0.26, 2.65, 2.76, 0.13, slate);
    if (entry) {
      const x = width / 2;
      lights(glass, shop, 0.27, x - 1.04, 0.28, 3.05, count, tires, j);
      lights(glass, shop, x + 1.04, width - 0.27, 0.28, 3.05, count, tires, j);
      lights(glass, shop, x - 1.04, x + 1.04, 0.02, 3.05, 2, tires, j);
      vestibule(mass, shop, count);
      band(l + 0.27, r - 0.27, 0, 0.036, 0, slate, depth);
    } else {
      lights(glass, shop, 0.27, width - 0.27, 0.38, 3.05, count * 3, tires, j);
      shop.band(0.27, width - 0.27, 0, 0.38, 0.11, slate);
    }
    const canopy = entry ? 2.08 : stack ? 0.97 : 0.48;
    if (entry) entryHood(mass, f, l, r, depth, canopy, count);
    else band(l, r, 3.06, 3.27, canopy, tires, depth);
    band(l, r, 3.27, 3.33, canopy + 0.04, slate, depth);

    // The street-facing deck is screened. Leave air between the
    // brick piers and the dark louvres behind the openings.
    const front = stack ? 0.84 : 0.17;
    const cap = top + (stack ? (j === 2 ? 1.57 : 0.76) : entry ? -0.24 : 0.27);
    band(l, r, 4.15, podium, -1.51, tires, -1.76);
    if (stack) brick(l, r, 4.09, 5.51, front, -1.73);
    else band(l, r, 4.09, 5.51, front, entry ? precast : slate, -1.73);
    for (let i = 0; i < count; i++) {
      const a = l + i * pitch, b = a + pitch;
      const opening = pitch * (stack ? 0.32 : 0.38);
      const x = a + pitch / 2;
      for (const [u, v] of [[a, x - opening], [x + opening, b]]) {
        if (stack) brick(u, v, 5.51, podium, front, -1.68);
        else band(u, v, 5.51, podium, front, entry ? precast : slate, -1.68);
      }
      // A folded sill drains the opening. Pitch the blades down to
      // the street and capture their ends in recessed metal channels.
      band(x - opening, x + opening, 5.51, 5.584, front + 0.035, cornice, front - 0.63);
      for (const t of [x - opening, x + opening]) {
        band(t - 0.052, t + 0.052, 5.584, podium - 0.33, front - 0.27, slate, front - 0.68);
      }
      const blade = d => f.rect(x - opening + 0.04, x + opening - 0.04, front - d, front - d - 0.074);
      for (let k = 0; k < 6; k++) {
        const y = 5.63 + k * 0.3;
        mass.loft(blade(0.31), blade(0.54), y, y + 0.178, roofs[1], { cap: true, soffit: true });
      }
    }
    // Expose the underside just below the continuous deck slab.
    band(l, r, podium - 0.375, podium, front + 0.055, lintel, -1.79);

    // Recess each light into the masonry, keeping the brick courses
    // continuous around the opening. A narrow slot alternates with a
    // wider three-light window on each floor.
    if (stack) {
      band(l, r, podium, cap, front - 0.27, tires, -1.78);
      for (let k = 0; k < 4; k++) {
        const y = podium + k * rise, sill = y + 0.43, head = y + rise - 0.72;
        const left = l + 0.6, right = r - 0.6;
        const centre = mid + (j === 2 ? 0.35 : -0.35);
        brick(l, r, y, sill, front, front - 0.3);
        brick(l, r, head, y + rise, front, front - 0.3);
        for (const [a, b] of [[l, left], [centre - 0.38, centre + 0.38], [right, r]]) {
          brick(a, b, sill, head, front, front - 0.3);
        }
        for (const [a, b] of [[left, centre - 0.38], [centre + 0.38, right]]) {
          const inset = wall(a, b, front - 0.26);
          lights(glass, inset, 0, b - a, sill, head, b - a > 2.22 ? 3 : 2, tires, j + k);
          band(a, b, head - 0.56, head - 0.48, front - 0.1, tires, front - 0.26);
          band(a - 0.055, b + 0.055, sill - 0.095, sill, front + 0.093, roofs[1], front - 0.25);
          if (!k || k === 3) band(a, b, head, head + 0.48, front + 0.05, precast);
        }
      }
      brick(l, r, top - 0.52, cap, front, -2.94);
    } else {
      // Deep loggias above the entrances interrupt the pale outer frame.
      const d = entry ? -1.31 : -0.41;
      band(l, r, podium, cap, d, slate, -1.8);
      for (const a of [l, r - 0.44]) band(a, a + 0.44, podium, cap, 0.43, lintel, -1.74);
      for (let k = 0; k < 4; k++) {
        const y = podium + k * rise;
        for (let i = 0; i < count; i++) {
          const a = l + pitch * i, pane = wall(a, a + pitch, d);
          lights(glass, pane, 0.55, pitch - 0.55, y + (entry ? 0.19 : 0.55), y + rise - 0.61, 3, tires, j + k);
          pane.band(0.55, pitch - 0.55, y + 2.29, y + 2.39, 0.135, tires);
          if (entry) balcony(pane, pitch / 2, pitch - 1.04, y + 0.19, 1.52);
        }
        if (!entry && k === 2) band(l, r, y - 0.26, y + 0.21, 0.45, lintel, d);
        if (count === 2) band(mid - 0.13, mid + 0.13, y, y + rise, d + 0.17, tires, d);
      }
      band(l, r, top - 0.87, cap, 0.45, lintel, -2.92);
    }
    const lip = entry ? 1.35 : front + 0.33;
    band(l, r, cap, cap + 0.22, lip, tires, -3.04);
    band(l, r, cap + 0.22, cap + 0.27, lip + 0.03, roofs[1], -3.07);
  }
}
