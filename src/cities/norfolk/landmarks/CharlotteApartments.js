import { FRONTAGE } from '../materials.js';
import { doorPair, pierLight, slotDrain, soffit } from './CharlotteDetails.js';
import { brickFace, face, lights } from './StreetFront.js';

const { masonry, slate, lintel, precast, tires, bronze, roofs, silver, cornice } = FRONTAGE;
export const charlotteDoors = [
  { edge: 4, left: 10.66, right: 15.04, files: 2 },
  { edge: 5, left: 14.76, right: 22.35, files: 4 },
];

// Return the dressed blocks into the display recesses. The darker
// bedding shows between courses and between adjacent half-piers.
function shopPier(mass, f, x, depth, entry) {
  const { point, band, rect } = f;
  const end = x + 0.27;
  band(x + 0.007, end - 0.007, 0, 4.12, 0.009, cornice, -1.74);
  band(x, end, 0, 0.11, 0.059, slate, depth);
  band(x, end, 0.11, 0.31, 0.073, cornice, depth);
  mass.loft(rect(x, end, 0.092, depth), rect(x, end, 0.046, depth),
    0.31, 0.39, lintel, { cap: true, soffit: true });
  const cut = 0.024;
  const block = [point(x + cut, 0.056), point(end - cut, 0.056),
    point(end, 0.056 - cut), point(end, depth), point(x, depth), point(x, 0.056 - cut)];
  const levels = [0.39, 1.24, 2.09, 2.94, 4.11];
  for (let i = 1; i < levels.length; i++) {
    mass.loft(block, block, levels[i - 1], levels[i] - 0.018,
      entry ? lintel : precast, { cap: true, soffit: true });
  }
  if (entry) pierLight(mass, f, x + 0.135, 0.056);
}

// Keep the flanking flags inside the glazed returns. Fold the leading
// course down to the brick at the reveal, clear of the through walk.
function threshold(mass, f, l, r, depth, files) {
  const { band, rect } = f;
  const mid = (l + r) / 2;
  band(l, r, 0, 0.023, 0, slate, depth);
  for (const side of [-1, 1]) {
    const pitch = (mid - l - 1.04) / files;
    const start = side < 0 ? l : mid + 1.04;
    for (let j = 0; j < files; j++) {
      const x = start + j * pitch;
      band(x + 0.009, x + pitch - 0.009, 0.023, 0.036, -0.095, roofs[0], depth);
    }
  }
  band(mid - 1.04, mid + 1.04, 0.023, 0.036, -0.085, slate, depth);
  const pitch = (r - l) / files;
  for (let i = 0; i < files; i++) {
    const a = l + i * pitch, b = a + pitch;
    mass.loft(rect(a + 0.004, b - 0.004, 0.19, -0.085), rect(a + 0.009, b - 0.009, 0.012, -0.085),
      0.002, 0.036, precast, { cap: true });
  }
}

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
  const pitch = (r - l - 0.98) / count;
  for (let i = 0; i <= count; i++) {
    const u = l + 0.49 + pitch * i;
    // Fluted precast spandrels stop short of the canopy anchor plates.
    if (i < count) {
      const a = u + 0.18, b = u + pitch - 0.18;
      band(a, b, 4.18, 5.08, 0.202, cornice, 0.17);
      const n = Math.round((b - a) / 0.24);
      for (let j = 0; j < n; j++) {
        const x = a + (b - a) * j / n, end = a + (b - a) * (j + 1) / n;
        const rib = [f.point(x + 0.036, 0.252), f.point(end - 0.036, 0.252),
          f.point(end - 0.012, 0.201), f.point(x + 0.012, 0.201)];
        mass.loft(rib, rib, 4.23, 5.03, precast, { cap: true, soffit: true });
      }
    }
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

// The shop mullions continue to the underside of the hood. The
// folded sill projects just past the glazing, inside the pier line.
function displayBay(f, panes) {
  const { band, length: w } = f;
  const l = 0.27, r = w - l, pitch = (r - l) / panes;
  // The recessed toe and separate kick panels turn the corner
  // with the mullions, under a continuous folded metal sill.
  band(l, r, 0, 0.31, 0.09, tires);
  for (let i = 0; i < panes; i++) {
    const a = l + i * pitch, b = a + pitch;
    band(a + 0.012, b - 0.012, 0.067, 0.31, 0.142, slate, 0.09);
    band(a + 0.044, b - 0.044, 0.087, 0.29, 0.148, FRONTAGE.recess, 0.142);
  }
  band(l, r, 0.31, 0.37, 0.158, bronze);
  band(l, r, 0.37, 0.396, 0.174, silver);
  for (let i = 0; i <= panes; i++) {
    const x = l + i * pitch;
    band(x - 0.034, x + 0.034, 0.396, 3.06, 0.148, tires);
    band(x - 0.031, x + 0.031, 3.33, 3.86, 0.124, tires);
  }
}

// Keep the transom and metalwork continuous around the lane corner.
function shopGlazing(mass, glass, shop, count, entry, j) {
  const width = shop.length;
  lights(glass, shop, 0.27, width - 0.27, 3.08, 3.86, count * 3, tires, j);
  shop.band(0.26, width - 0.26, 2.65, 2.76, 0.13, slate);
  if (entry) {
    const x = width / 2;
    lights(glass, shop, 0.27, x - 1.04, 0.28, 3.05, count, tires, j);
    lights(glass, shop, x + 1.04, width - 0.27, 0.28, 3.05, count, tires, j);
    lights(glass, shop, x - 1.04, x + 1.04, 0.02, 3.05, 2, tires, j);
    vestibule(mass, shop, count);
  } else {
    lights(glass, shop, 0.27, width - 0.27, 0.38, 3.05, count * 3, tires, j);
    displayBay(shop, count * 3);
  }
}

// On Charlotte the deep loggias sit above the entrance hoods.
// The flanking French windows have shallower steel guards. Return
// the rails to the wall and close the ends of every recessed slab.
function guard(mass, pane, y, deep) {
  const { point, band, length: w } = pane;
  const l = 0.51, r = w - l, depth = deep ? 1.52 : 0.36;
  const slab = deep ? cornice : tires;
  band(l - 0.07, r + 0.07, y - 0.19, y - 0.035, depth + 0.055, slab);
  band(l - 0.07, r + 0.07, y - 0.035, y, depth + 0.073, roofs[1]);
  band(l - 0.07, r + 0.07, y - 0.19, y - 0.15, depth + 0.066, tires, depth);
  const rail = ({ band, panel, length }) => {
    band(0, length, y + 0.085, y + 0.14, 0.027, tires, -0.027);
    band(0, length, y + 1.017, y + 1.094, 0.038, tires, -0.038);
    const n = Math.ceil(length / 0.138);
    for (let j = 1; j < n; j++) {
      const u = j * length / n;
      panel(u - 0.016, u + 0.016, y + 0.14, y + 1.017, tires, 0.014);
    }
  };
  rail(face(mass, point(l, depth), point(r, depth)));
  for (const x of [l, r]) {
    const a = point(x), b = point(x, depth);
    rail(x === l ? face(mass, a, b) : face(mass, b, a));
    band(x - 0.065, x + 0.065, y, y + 0.057, depth + 0.062, slate, depth - 0.062);
  }
  for (const x of [l, w / 2, r]) {
    band(x - 0.032, x + 0.032, y, y + 1.017, depth + 0.032, tires, depth - 0.032);
  }
}

// A narrow glazed bay rises from the west canopy between two brick
// stacks. The bronze frame stands clear of the deck edge, with pale
// slab ends behind the glass and a folded metal lid above the parapet.
function stairBay(mass, glass, f, l, r, podium, rise, top) {
  const { band, point } = f;
  const a = l + 0.31, b = r - 0.31, roof = top + 0.89;
  band(l, r, 4.09, 5.24, 0.17, precast, -1.74);
  band(l, r, 5.24, roof, 0.24, tires, -1.74);
  for (const u of [l, b]) {
    band(u, u + 0.31, 5.24, roof, 0.72, bronze, 0.23);
    band(u + 0.046, u + 0.264, 5.24, roof, 0.768, slate, 0.7);
  }
  const screen = face(mass, point(a, 0.42), point(b, 0.42));
  const levels = [5.24, podium, podium + rise, podium + 2 * rise, podium + 3 * rise, roof];
  for (let i = 1; i < levels.length; i++) {
    const lo = levels[i - 1], hi = levels[i];
    band(a, b, lo, lo + 0.21, 0.46, cornice, 0.24);
    lights(glass, screen, 0, b - a, lo + 0.21, hi, 4, tires, i);
    band(a, b, hi - 0.68, hi - 0.612, 0.526, bronze, 0.48);
    band(a, b, lo + 0.19, lo + 0.254, 0.551, bronze, 0.42);
  }
  for (let i = 0; i <= 4; i++) {
    const x = a + (b - a) * i / 4;
    band(x - 0.036, x + 0.036, 5.24, roof, 0.589, tires, 0.41);
    band(x - 0.021, x + 0.021, 5.24, roof, 0.605, slate, 0.586);
  }
  band(l, r, 5.14, 5.27, 0.81, bronze, 0.17);
  band(l, r, roof, roof + 0.26, 1.28, tires, -2.94);
  band(l, r, roof + 0.26, roof + 0.32, 1.33, slate, -2.99);
  soffit(f, l, r, 1.23, 0.58, roof, 4);
}

// Both sides of the Charlotte corner have the same four floors of
// recessed sash. Run the coursing through the two spandrels, carrying
// the top and bottom rows of pale heads around the turn.
function brickStack(mass, bricks, glass, f, podium, top) {
  const { band, point } = f;
  const rise = (top - podium - 0.52) / 4;
  function brick(a, b, base, head, out, back) {
    band(a, b, base, head, out, masonry[0], back);
    brickFace(bricks, point(a, out), point(b, out), head, masonry[0], base, { offset: a, rise: base });
  }
  function windows(l, r, openings, cap, front, seed) {
    let start = l;
    for (const [a, b] of openings) {
      brick(start, a, podium, top - 0.52, front, -1.74);
      start = b;
    }
    brick(start, r, podium, top - 0.52, front, -1.74);
    const reveal = front - 0.415;
    band(l, r, podium, cap, reveal, tires, -1.78);
    for (let k = 0; k < 4; k++) {
      const y = podium + k * rise, sill = y + 0.43, head = y + rise - 0.72;
      for (const [a, b] of openings) {
        brick(a, b, y, sill, front - 0.072, reveal);
        brick(a, b, head, y + rise, front - 0.072, reveal);
        // Turn the bond into the reveal. Finish the returns behind
        // the metal jambs so the glazing cannot show through a joint.
        const inset = face(mass, point(a, reveal), point(b, reveal));
        const panes = b - a > 2.22 ? 3 : 2;
        for (const x of [a, b]) {
          const outer = point(x, front), inner = point(x, reveal + 0.04);
          brickFace(bricks, x === a ? outer : inner, x === a ? inner : outer,
            head, masonry[0], sill, { rise: sill, offset: x });
        }
        lights(glass, inset, 0, b - a, sill, head, panes, tires, seed + k);
        for (let j = 0; j <= panes; j++) {
          const x = a + (b - a) * j / panes;
          band(Math.max(a, x - 0.037), Math.min(b, x + 0.037), sill, head, reveal + 0.126, tires, reveal);
        }
        band(a, b, head - 0.56, head - 0.48, reveal + 0.143, tires, reveal);
        band(a, b, head - 0.068, head, front - 0.09, bronze, reveal);
        band(a, b, sill - 0.096, sill - 0.042, front + 0.036, bronze, reveal);
        mass.loft(f.rect(a, b, front + 0.058, reveal), f.rect(a, b, reveal + 0.116, reveal),
          sill - 0.042, sill + 0.018, silver, { cap: true });
        if (!k || k === 3) {
          for (let j = 0; j < panes; j++) {
            const x = a + (b - a) * j / panes;
            band(x + 0.006, x + (b - a) / panes - 0.006, head, head + 0.56, front + 0.017, precast, front - 0.14);
          }
          band(a, b, head + 0.56, head + 0.602, front + 0.064, lintel, front - 0.11);
        }
      }
    }
    brick(l, r, top - 0.52, cap, front, -2.94);
  }
  return { brick, windows };
}

// The aerial shows a pale service strip just behind the Charlotte
// parapets. Run it parallel to the long wall across the shallow bend,
// stopping short of the court at the back and the stair at the west.
function charlotteRoof(mass, { rect, band, point }, roof) {
  const start = -16.2, count = 24, pitch = 1.72, end = start + count * pitch;
  const strip = d => rect(start - d, end + d, -6.2 + d, -11.42 - d);
  mass.loft(strip(0.21), strip(0.1), roof, roof + 0.112, slate, { cap: true });
  for (let i = 0; i < count; i++) {
    const a = start + i * pitch;
    band(a, a + pitch - 0.014, roof + 0.112, roof + 0.132, -6.2, lintel, -11.42);
  }
  // Leave transverse access between banks. Pair each fan with its
  // smaller neighbour and carry the services behind the raised feet.
  for (const first of [0, 8, 16]) {
    const l = start + first * pitch + 0.46, r = l + 8 * pitch - 0.92;
    band(l, r, roof + 0.13, roof + 0.29, -10.45, silver, -10.76);
    for (let j = 0; j < 8; j++) {
      const x = l + (j + 0.5) * (r - l) / 8;
      for (const [d, size] of [[-8.05, 1], [-9.64, 0.79]]) {
        const foot = 0.58 * size, head = roof + 0.28 + 0.74 * size;
        band(x - foot, x + foot, roof + 0.13, roof + 0.28, d + foot, tires, d - foot);
        const side = foot - 0.05;
        band(x - side, x + side, roof + 0.28, head, d + side, FRONTAGE.paint[1], d - side);
        band(x - side + 0.06, x + side - 0.06, roof + 0.34, head - 0.06, d + side + 0.017, slate, d + side);
        const grille = Array.from({ length: 12 }, (_, k) => {
          const a = k * Math.PI / 6;
          return point(x + 0.41 * size * Math.cos(a), d - 0.41 * size * Math.sin(a));
        });
        mass.block(grille, { base: head, top: head + 0.036, tone: slate, roof: tires, edges: false });
      }
    }
  }
}

// Tall pale surrounds project beyond the dark metal window bays.
// Set the outer leaves back from the opening door and tuck the
// horizontal spandrels behind the two-storey frame.
function charlotteSash(mass, glass, pane, sill, head, seed) {
  const { point, length: w, band } = pane;
  const l = 0.55, r = w - l, mid = w / 2, rail = head - 0.56;
  const half = Math.min(0.51, (r - l) * 0.215);
  const cuts = [l, mid - half, mid + half, r];
  const tint = FRONTAGE.officeGlass[seed % 4];
  for (let i = 1; i < cuts.length; i++) {
    const a = point(cuts[i - 1] + 0.036), b = point(cuts[i] - 0.036);
    glass.panel(a, b, sill + 0.075, rail - 0.046, FRONTAGE.windows[2], i === 2 ? 0.118 : 0.061, tint);
    glass.panel(a, b, rail + 0.046, head - 0.06, tint, 0.061, FRONTAGE.sky);
  }
  for (const x of cuts) band(x - 0.036, x + 0.036, sill, head, 0.166, tires);
  band(l, r, rail - 0.046, rail + 0.046, 0.168, tires);
  band(l, r, sill, sill + 0.075, 0.184, tires);
  band(l - 0.038, r + 0.038, head - 0.06, head, 0.202, tires);
  const shade = pane.rect(l - 0.038, r + 0.038, 0.22, 0);
  mass.loft(shade, pane.rect(l, r, 0.11, 0), head, head + 0.053, bronze, { cap: true });
}

// The two OSM edges turn at the fork. Carry the projecting brick
// stacks down past the parking deck, with dark wings between them.
// The door axes pick up the two landings on the Charlotte walk.
export function charlotteApartments(mass, bricks, glass, f, side, podium, top) {
  const { length: w, band, point } = f;
  const bend = side === 4;
  if (!bend) charlotteRoof(mass, f, top - 0.52);
  const { left, right, files } = charlotteDoors.find(door => door.edge === side);
  const bays = bend ? [0, 4.12, left, right, w] : [0, 7.3, left, right, 29.42, w];
  const rise = (top - podium - 0.52) / 4;
  const wall = (a, b, depth) => face(mass, point(a, depth), point(b, depth));
  const { brick, windows } = brickStack(mass, bricks, glass, f, podium, top);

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
      shopPier(mass, f, x, depth, entry);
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
    shopGlazing(mass, glass, shop, count, entry, j);
    if (entry) threshold(mass, f, l + 0.27, r - 0.27, depth, files);
    const canopy = entry ? 2.08 : stack ? 0.97 : 0.48;
    if (entry) entryHood(mass, f, l, r, depth, canopy, count);
    else {
      band(l, r, 3.06, 3.27, canopy, tires, depth);
      soffit(f, l, r, canopy - 0.02, depth + 0.04, 3.06, count * 3);
    }
    band(l, r, 3.27, 3.33, canopy + 0.04, slate, depth);

    // Bridge the gap above the transom with a folded bronze head.
    // Short return fins carry the mullion rhythm up to the deck.
    band(l + 0.27, r - 0.27, 3.86, 4.095, 0.026, bronze, depth);
    band(l, r, 3.958, 3.988, 0.121, silver, depth);
    if (entry) {
      const span = (width - 0.54) / (count * 3);
      for (let i = 0; i <= count * 3; i++) {
        const x = l + 0.27 + span * i;
        band(x - 0.032, x + 0.032, 3.33, 3.86, -0.16, bronze, depth);
        band(x - 0.023, x + 0.023, 3.33, 3.86, -0.145, silver, -0.16);
      }
    }

    if (entry && bend) {
      stairBay(mass, glass, f, l, r, podium, rise, top);
      continue;
    }

    // The street-facing deck is screened. Leave air between the
    // brick piers and the dark louvres behind the openings.
    const front = stack ? 0.84 : 0.17;
    const cap = top + (stack ? (j === 2 ? 1.57 : 0.76) : entry ? -0.24 : 0.27);
    band(l, r, 4.15, podium, -1.51, tires, -1.76);
    // One set of jambs controls the vent, spandrel and every window
    // above it. Keep the wider light on the outside of each pair.
    const centre = mid + (j === 2 ? 0.35 : -0.35);
    const openings = stack ? [[l + 0.6, centre - 0.38], [centre + 0.38, r - 0.6]]
      : Array.from({ length: count }, (_, k) => [l + (k + 0.12) * pitch, l + (k + 0.88) * pitch]);
    if (stack) {
      // Wrap the running bond onto the cheeks of the projecting bays.
      // The return is deeper below the residential floors.
      for (const [lo, hi, back] of [[4.09, podium - 0.375, 0.17], [podium - 0.375, cap, 0.24]]) {
        const side = (x, start, end, offset) => brickFace(bricks, point(x, start), point(x, end),
          hi, masonry[0], lo, { offset, rise: lo });
        side(l, back, front, l - (front - back));
        side(r, front, back, r);
      }
      brick(l, r, 4.09, 5.51, front, -1.73);
      band(l, r, 3.988, 4.09, front - 0.025, bronze, 0);
      soffit(f, l, r, front - 0.06, 0.03, 3.988, count * 3);
    } else band(l, r, 4.09, 5.51, front, entry ? precast : slate, -1.73);
    let start = l;
    for (let i = 0; i <= openings.length; i++) {
      const end = openings[i]?.[0] ?? r;
      if (stack) {
        brick(start, end, 5.51, podium, front, -1.68);
      } else band(start, end, 5.51, podium, front, entry ? precast : slate, -1.68);
      if (i === openings.length) break;
      const [a, b] = openings[i];
      start = b;
      // A folded sill drains the opening. Pitch the blades down to
      // the street and capture their ends in recessed metal channels.
      band(a, b, 5.51, 5.584, front + 0.035, cornice, front - 0.63);
      for (const t of [a, b]) {
        band(t - 0.052, t + 0.052, 5.584, stack ? 6.83 : podium - 0.33, front - 0.27, slate, front - 0.68);
      }
      if (stack) {
        band(a, b, 6.83, podium - 0.375, front - 0.08, precast, front - 0.59);
        band(a, b, 6.8, 6.88, front + 0.028, lintel, front - 0.36);
      }
      const blade = d => f.rect(a + 0.04, b - 0.04, front - d, front - d - 0.074);
      for (let k = 0; k < (stack ? 4 : 6); k++) {
        const y = 5.63 + k * 0.3;
        mass.loft(blade(0.31), blade(0.54), y, y + 0.178, roofs[1], { cap: true, soffit: true });
      }
    }
    // Expose the underside just below the continuous deck slab.
    band(l, r, podium - 0.375, podium, stack ? front - 0.09 : front + 0.055, lintel, -1.79);

    // Recess each light into the masonry, keeping the brick courses
    // continuous around the opening. A narrow slot alternates with a
    // wider three-light window on each floor.
    if (stack) {
      windows(l, r, openings, cap, front, j);
    } else {
      // Deep loggias above the entrances interrupt the pale outer frame.
      const d = entry ? -1.42 : -0.61;
      const lip = entry ? 0.75 : 0.62;
      band(l, r, podium, cap, d, slate, -1.8);
      for (const a of [l, r - 0.44]) {
        band(a, a + 0.44, podium, cap, lip, precast, -1.74);
        for (let k = 0; k < 4; k++) {
          const y = podium + k * rise;
          band(a, a + 0.44, y + 0.012, y + rise - 0.012, lip + 0.032, lintel, lip);
        }
      }
      for (let k = 0; k < 4; k++) {
        const y = podium + k * rise;
        for (let i = 0; i < count; i++) {
          const a = l + pitch * i, pane = wall(a, a + pitch, d);
          const sill = y + (entry ? 0.19 : 0.34);
          charlotteSash(mass, glass, pane, sill, y + rise - 0.61, j + k);
          guard(mass, pane, sill, entry);
          if (k % 2 === 0) {
            pane.band(0.46, pitch - 0.46, y + rise - 0.51, y + rise - 0.055, 0.026, FRONTAGE.paint[6]);
          }
        }
        if (k === 2) {
          band(l + 0.44, r - 0.44, y - 0.33, y - 0.28, lip - 0.05, bronze, d);
          band(l + 0.44, r - 0.44, y - 0.28, y, lip, lintel, d);
          band(l, r, y, y + 0.048, lip + 0.04, roofs[1], entry ? 0.28 : d);
        }
        if (count === 2) band(mid - 0.13, mid + 0.13, y, y + rise, d + 0.17, tires, d);
      }
      band(l + 0.44, r - 0.44, top - 1.06, cap, lip, lintel, -2.92);
      soffit(f, l + 0.44, r - 0.44, lip - 0.05, d + 0.08, top - 1.06, count * 3);
    }
    // A narrow folded cap finishes the brick stacks. The wider
    // overhangs are confined to the recessed steel and glass bays.
    const lip = entry ? 1.35 : stack ? front + 0.089 : front + 0.91;
    if (stack) {
      band(l, r, cap - 0.102, cap, front + 0.04, masonry[2], front - 0.08);
      band(l, r, cap, cap + 0.082, lip, bronze, -3.04);
      band(l, r, cap + 0.082, cap + 0.114, lip + 0.018, roofs[1], -3.06);
      continue;
    }
    band(l, r, cap, cap + 0.22, lip, tires, -3.04);
    band(l, r, cap + 0.22, cap + 0.27, lip + 0.03, roofs[1], -3.07);
  }
}

// Set out the four vehicle openings and their paving from the same
// ten structural bays along the mapped return off West Charlotte.
export function laneGrid(length) {
  const pitch = length / 10, start = pitch * 4, doors = 4;
  return { pitch, start, end: start + doors * pitch, doors };
}

// Fold the door sections into the guide channels. A row of four
// gasketed lights sits above the solid lower sections of each leaf.
function laneDoor(mass, glass, f, l, r, seed) {
  const { band, rect, point } = f;
  band(l, r, 0, 3.44, -0.64, tires, -1.7);
  band(l, r, 0, 0.028, 0, cornice, -0.64);
  slotDrain(f, l + 0.14, r - 0.14, 0.028);
  for (const a of [l, r - 0.112]) {
    band(a, a + 0.112, 0.028, 3.44, -0.408, slate, -0.64);
    band(a + 0.021, a + 0.091, 0.028, 3.44, -0.385, silver, -0.408);
  }
  const left = l + 0.112, right = r - 0.112;
  const fold = d => rect(left, right, d, -0.64);
  for (let k = 0; k < 8; k++) {
    const y = 0.092 + k * 0.416;
    if (k === 5) {
      const strip = face(mass, point(left, -0.625), point(right, -0.625));
      lights(glass, strip, 0, strip.length, y, y + 0.4, 4, tires, seed);
      continue;
    }
    mass.loft(fold(-0.588), fold(-0.493), y, y + 0.044, bronze);
    f.panel(left, right, y + 0.044, y + 0.36, slate, -0.493, roofs[1]);
    mass.loft(fold(-0.493), fold(-0.588), y + 0.36, y + 0.4, silver);
  }
  band(left, right, 0.028, 0.092, -0.472, tires, -0.64);
}

// Continue the Charlotte bond around the jambs of both tiers on
// the lane. The brick panel's U axis runs back from its second end.
function laneReveals(bricks, { point }, a, b, sill, head, back, right = 0) {
  brickFace(bricks, point(a), point(a, back), head, masonry[0], sill, { offset: back - a, rise: sill });
  brickFace(bricks, point(b, back), point(b, right), head, masonry[0], sill, { offset: -b, rise: sill });
}

// Three low windows flank the garage doors. The last has two lights
// to leave room for the full depth of the shop wall around the corner.
function laneWindow(mass, bricks, glass, f, brick, a, b, corner, seed) {
  const { point, band, rect } = f;
  const back = -0.43, stool = 0.82, sill = 0.93, head = 3;
  const panes = b - a > 2.22 ? 3 : 2;
  brick(a, b, 0.47, stool);
  brick(a, b, head, 3.84);
  band(a, b, stool, head, back, tires, -1.71);
  laneReveals(bricks, f, a, b, stool, head, back, corner);
  const inset = face(mass, point(a, back), point(b, back));
  lights(glass, inset, 0, b - a, sill, head, panes, tires, seed);
  for (let i = 0; i <= panes; i++) {
    const x = (b - a) * i / panes;
    inset.band(Math.max(0, x - 0.037), Math.min(b - a, x + 0.037), sill, head, 0.15, tires);
  }
  inset.band(0, b - a, head - 0.56, head - 0.48, 0.17, tires);
  band(a, b, head - 0.065, head, -0.024, bronze, back);
  // The stone stool slopes out under the frame. Only its two ears
  // extend into the piers, staying behind the old leading edge.
  band(a - 0.07, b + 0.07, stool, 0.88, 0.16, cornice, back);
  mass.loft(rect(a - 0.07, b + 0.07, 0.18, back), rect(a - 0.07, b + 0.07, back + 0.16, back),
    0.88, sill + 0.018, lintel, { cap: true, soffit: true });
}

// Capture the eight sloping blades in folded jamb channels. Only
// the full screens need an intermediate stiffener.
function laneScreen(mass, bricks, f, a, b, corner = 0) {
  const { band, rect } = f;
  laneReveals(bricks, f, a, b, 4.66, 7.02, -0.56, corner);
  band(a, b, 4.48, 4.59, 0.16, cornice, -0.78);
  mass.loft(rect(a, b, 0.18, -0.78), rect(a, b, -0.12, -0.78), 4.59, 4.66, precast, { cap: true, soffit: true });
  band(a, b, 6.98, 7.02, -0.045, bronze, -0.59);
  const posts = [a, b - 0.07];
  if (b - a > 1.5) posts.push((a + b) / 2 - 0.035);
  for (const x of posts) {
    band(x, x + 0.07, 4.66, 6.98, -0.095, bronze, -0.57);
    band(x + 0.009, x + 0.061, 4.66, 6.98, -0.072, slate, -0.095);
  }
  const blade = d => rect(a + 0.055, b - 0.055, d, d - 0.064);
  for (let k = 0; k < 8; k++) {
    const y = 4.72 + k * 0.29;
    mass.loft(blade(-0.17), blade(-0.41), y, y + 0.186, roofs[1], { cap: true, soffit: true });
  }
}

// Return the Charlotte glazing beneath the open deck. Behind the
// horizontal blades the brick piers run back to a dark second wall.
function lanePodium(mass, bricks, glass, f, podium) {
  const { band, point, length } = f;
  const { pitch, start, end } = laneGrid(length);
  const rearJamb = length - 1.84;
  const brick = (l, r, y, h, front = 0) => {
    band(l, r, y, h, front, masonry[0], -1.71);
    brickFace(bricks, point(l, front), point(r, front), h, masonry[0], y, { offset: -r, rise: y });
  };
  band(0, length, 3.84, 4.11, 0.28, slate, -1.72);
  band(0, length, 4.11, podium, -1.48, tires, -1.71);
  band(0, length, podium - 0.38, podium, 0.41, precast, -1.72);
  band(start, end, 3.44, 3.84, 1.36, precast, -1.71);
  band(start, end, 3.76, 3.84, 1.41, lintel, 1.36);
  soffit(f, start, end, 1.33, -0.637, 3.44, 12);
  for (let j = 0; j < 10; j++) {
    const l = j * pitch, r = l + pitch, mid = (l + r) / 2;
    const last = j === 9, corner = last ? 0.08 : 0;
    if (j < 3) {
      const entry = j === 1, depth = entry ? -1.29 : -0.39;
      // The last Charlotte pier turns 1.74 m into the lane. Wrap
      // that return in stone before starting the first display.
      const left = j === 0 ? 1.55 : l;
      const shop = face(mass, point(left, depth), point(r, depth));
      band(left, r, 0, 3.84, depth, bronze, -1.73);
      shopGlazing(mass, glass, shop, 1, entry, j);
      band(left + 0.27, r - 0.27, 0, 0.036, 0, slate, depth);
      band(l, r, 3.06, 3.32, 1.18, tires, depth);
      soffit(f, l, r, 1.16, depth + 0.04, 3.06, 3);
      for (const [a, b] of [[l, left + 0.27], [r - 0.27, r]]) {
        band(a, b, 0, 3.84, 0.057, precast, -1.74);
        band(a, b, 0, 0.39, 0.086, cornice, depth);
        for (const y of [1.24, 2.09, 2.94]) band(a, b, y, y + 0.018, 0.066, cornice, 0.057);
      }
    } else if (l >= start && l < end) {
      laneDoor(mass, glass, f, l + 0.27, r - 0.27, j);
      laneReveals(bricks, f, l + 0.27, r - 0.27, 0.52, 3.44, -0.64);
      for (const a of [l, r - 0.27]) {
        brick(a, a + 0.27, 0.52, 3.44);
        band(a, a + 0.27, 0, 0.52, 0.065, cornice, -1.73);
      }
    } else {
      const a = mid - 1.37, b = last ? rearJamb : mid + 1.37;
      brick(l, a, 0.47, 3.84);
      brick(b, r, 0.47, 3.84, corner);
      band(l, r, 0, 0.47, 0.12, precast, -1.73);
      laneWindow(mass, bricks, glass, f, brick, a, b, corner, j);
    }
    // The perpendicular walls close the ends of the parking deck.
    // Shorten just the end screens so no blades run into the returns.
    const a = j === 0 ? 1.84 : mid - 1.74;
    const b = last ? rearJamb : mid + 1.74;
    const edge = last ? b : r;
    brick(l, edge, 4.11, 4.48);
    brick(l, a, 4.48, 7.02);
    brick(l, edge, 7.02, podium - 0.38);
    if (last) {
      // The rear deck pier crosses the last opening. Split the
      // grille around its actual width and wrap the corner post.
      const left = r - 3.21, right = r - 2.59;
      brick(b, r, 4.11, podium - 0.38, corner);
      band(left, right, 4.11, podium - 0.38, 0.11, precast, -0.71);
      laneScreen(mass, bricks, f, a, left);
      laneScreen(mass, bricks, f, right, b, corner);
    } else {
      brick(b, r, 4.48, 7.02);
      laneScreen(mass, bricks, f, a, b);
    }
  }
  return pitch;
}

// Carry the Charlotte brick stacks around the lane. The narrow
// balcony slot and the wide concrete frame interrupt the parapet at
// different heights. Keep all projections above the parking deck.
export function laneFront(mass, bricks, glass, f, podium, top) {
  const { band, point, length } = f;
  const pitch = lanePodium(mass, bricks, glass, f, podium);
  const roof = top - 0.52, rise = (roof - podium) / 4;

  const { windows } = brickStack(mass, bricks, glass, f, podium, top);
  function stack(first, cap, front) {
    const l = first * pitch, mid = l + pitch, r = (first + 2) * pitch;
    const openings = [[l + 0.78, mid - 0.52], [mid + 0.52, r - 0.78]];
    // Return the running bond through the full depth of the recessed
    // gallery. The two end piers have shorter exposed outer cheeks.
    for (const x of [l, r]) {
      if (x === 0) continue; // closed by the splayed corner below
      const back = x === length ? 0 : -1.18;
      const a = point(x, back), b = point(x, front);
      brickFace(bricks, x === l ? a : b, x === l ? b : a, cap, masonry[0], podium,
        { offset: x === l ? x - front + back : x, rise: podium });
    }
    windows(l, r, openings, cap, front, first);
    band(l, r, podium - 0.34, podium, front + 0.055, precast, 0.39);
    band(l, r, cap - 0.108, cap, front + 0.039, masonry[2], front);
    band(l, r, cap, cap + 0.085, front + 0.086, bronze, -3.04);
    band(l, r, cap + 0.085, cap + 0.12, front + 0.104, roofs[1], -3.06);
  }
  // Close the re-entrant seam where the two projecting brick faces
  // meet. Carry the chamfer from the deck beam up to the folded cap.
  const corner = top + 0.76;
  const splay = d => [point(-d, -0.05), point(0.016, d), point(0.016, -0.05)];
  mass.block(splay(0.89), { base: podium - 0.34, top: podium, tone: precast, soffit: true, edges: false });
  mass.block(splay(0.84), { base: podium, top: corner, tone: masonry[0], edges: false });
  const [a, b] = splay(0.84);
  brickFace(bricks, a, b, corner, masonry[0], podium, { rise: podium });
  mass.block(splay(0.94), { base: corner, top: corner + 0.12, tone: bronze, roof: roofs[1], edges: false });
  stack(0, corner, 0.84);
  stack(3, top + 1.57, 0.97);
  stack(8, top + 1.14, 0.78);

  function gallery(first, count) {
    const l = first * pitch, r = l + count * pitch;
    const wide = count > 1, cap = wide ? top + 0.12 : top - 0.23;
    const lip = wide ? 0.76 : 0.38;
    // A pale frame picks up the podium beam. The narrower slot
    // stays open up to the projecting metal eave.
    if (wide) {
      for (const x of [l, r - 0.38]) band(x, x + 0.38, podium, cap, lip, lintel, -1.51);
      band(l, r, podium - 0.38, podium, lip, lintel, 0.4);
      band(l, r, roof - 0.24, cap, lip, lintel, -2.93);
    } else band(l, r, roof - 0.21, cap, -0.51, slate, -2.93);
    for (let j = 0; j < count; j++) {
      const a = l + j * pitch, b = a + pitch;
      const deep = !wide || j !== 1, depth = deep ? -1.13 : -0.37;
      const pane = face(mass, point(a, depth), point(b, depth));
      band(a, b, podium, roof, depth, slate, -1.74);
      for (let k = 0; k < 4; k++) {
        const y = podium + k * rise, sill = y + 0.21, head = y + rise - 0.56;
        charlotteSash(mass, glass, pane, sill, head, first + j + k);
        guard(mass, pane, sill, deep);
        if (wide && k === 2) band(a, b, y - 0.24, y, lip, lintel, depth);
      }
    }
    band(l, r, cap, cap + 0.141, lip + 0.44, tires, -3.04);
    band(l, r, cap + 0.141, cap + 0.198, lip + 0.48, roofs[1], -3.06);
  }
  gallery(2, 1);
  gallery(5, 3);
}
