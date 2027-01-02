import { FRONTAGE } from '../materials.js';
import { bar as strut, roundel } from './NorthTrim.js';
import { tube } from './NauticusSteel.js';

const { cornice, lintel, recess, silver, slate, tires, theatreBlock: amber, windows, roofs } = FRONTAGE;

// Centre a pair of metal doors in the existing glazing. Keep the rail
// and push plates on the same face as the underlying reflected panes.
export function exitPair({ band, panel }, centre, half, depth, head) {
  const l = centre - half, r = centre + half;
  band(l - 0.09, r + 0.09, 0, 0.047, depth + 0.14, cornice);
  band(l, r, head - 0.12, head, depth + 0.05, slate);
  for (const u of [l, centre, r]) {
    band(u - 0.052, u + 0.052, 0.045, head, depth, slate);
    panel(u - 0.026, u + 0.026, 0.06, head - 0.09, silver, depth + 0.011);
  }
  for (const s of [-1, 1]) {
    const x = centre + s * half / 2, handle = centre + s * 0.158;
    const a = x - half / 2 + 0.052, b = x + half / 2 - 0.052;
    band(a, b, 0.047, 0.23, depth - 0.012, silver);
    panel(a, b, 0.96, 1.043, slate, depth - 0.018);
    for (const y of [0.86, 1.46]) band(handle - 0.021, handle + 0.021, y, y + 0.052,
      depth + 0.065, slate, 0.052);
    band(handle - 0.024, handle + 0.024, 0.78, 1.6, depth + 0.099, silver, depth + 0.06);
    band(x - 0.18, x + 0.18, head - 0.098, head - 0.041, depth + 0.103, silver, depth + 0.05);
  }
}

// Return the canopy soffit into the recess. Two shielded lamps sit
// over the sidelights, clear of the louvre and the closer arms.
function entryFittings(mass, f, mid, leaf) {
  const { band, point, rect } = f;
  for (const side of [-1, 1]) {
    const lamp = mid + side * leaf * 1.44;
    const trim = r => rect(lamp - r, lamp + r, .86 + r, .86 - r);
    mass.loft(trim(.153), trim(.19), 3.681, 3.768, slate, { soffit: true });
    mass.loft(trim(.117), trim(.128), 3.667, 3.681, lintel, { soffit: true });

    // The keeper is on the fixed head, the closer body on the leaf.
    const pivot = mid + side * (leaf - .034), handle = mid + side * .158;
    for (const y of [.27, 1.53, 2.39]) {
      band(pivot - .045, pivot + .045, y, y + .137, .209, slate, .105);
      tube(mass, point(pivot, .212), y + .01, point(pivot, .212), y + .127, .023, silver);
    }
    for (const y of [.886, 1.486]) {
      roundel(mass, f, handle, y, .049, .16, slate, 10);
      roundel(mass, f, handle, y, .036, .182, silver, 10);
    }
    const keeper = mid + side * leaf * .81;
    const hinge = point(mid + side * leaf * .54, .411);
    band(keeper - .072, keeper + .072, 2.743, 2.799, .27, slate, .158);
    tube(mass, point(keeper, .25), 2.77, hinge, 2.706, .016, silver);
    tube(mass, hinge, 2.706, point(mid + side * (leaf / 2 - .12), .27), 2.646, .018, windows[3]);
  }
}

// At the stair entrance the fixed lights stand on metal shoes. The
// transoms follow the door stiles all the way up to the split louvre.
export function bankLobby(mass, glass, f) {
  const { band, panel, point, rect, length: w } = f;
  const mid = w / 2, leaf = w / 4;
  const left = leaf, right = w - leaf;
  panel(0, w, 0, 3.79, tires, 0.083);
  for (let i = 0; i < 4; i++) {
    const a = i * leaf, b = a + leaf, fixed = i === 0 || i === 3;
    const l = a + (i === 0 ? 0.225 : 0.05), r = b - (i === 3 ? 0.225 : 0.05);
    glass.panel(point(l), point(r), fixed ? 0.34 : 0.23, fixed ? 2.71 : 2.59,
      windows[2], 0.108, FRONTAGE.officeGlass[1]);
    glass.panel(point(l), point(r), 2.83, 3.42, windows[1], 0.108, FRONTAGE.sky);
    if (fixed) {
      band(a, b, 0, 0.3, 0.155, slate);
      panel(l, r, 0.065, 0.258, recess, 0.161);
      band(a, b, 0.3, 0.34, 0.197, silver, 0.09);
      band(a, b, 0.96, 1.043, 0.148, slate, 0.08);
    }
  }
  for (const x of [0.19, w - 0.19]) {
    band(x - 0.04, x + 0.04, 0.34, 3.42, 0.19, slate);
    panel(x - 0.015, x + 0.015, 0.34, 3.42, silver, 0.196);
  }
  exitPair(f, mid, leaf, 0.184, 2.71);
  entryFittings(mass, f, mid, leaf);
  band(0, w, 2.71, 2.83, 0.17, FRONTAGE.bronze);
  band(0, w, 2.71, 2.736, 0.209, silver, 0.143);
  for (const x of [left, mid, right]) band(x - 0.05, x + 0.05, 2.83, 3.42, 0.179, slate, 0.08);
  band(0, w, 3.42, 3.46, 0.203, slate);
  for (const x of [0.19, mid, w - 0.19]) band(x - 0.04, x + 0.04, 3.46, 3.79, 0.223, slate);
  for (const [a, b] of [[0.23, mid - 0.04], [mid + 0.04, w - 0.23]]) {
    for (let j = 0; j < 5; j++) {
      const y = 3.468 + j * 0.061;
      mass.loft(rect(a, b, 0.201, 0.163), rect(a, b, 0.134, 0.096),
        y, y + 0.046, roofs[1], { cap: true, soffit: true });
    }
  }

  // Bevel the threshold down to a two-piece scraper grille. Stop
  // inside the recess and carry the landing joint through the grate.
  band(left - 0.09, right + 0.09, 0, 0.023, 0.409, cornice, 0.324);
  mass.loft(rect(left - 0.09, right + 0.09, 0.409, 0.324),
    rect(left - 0.09, right + 0.09, 0.331, 0.324), 0.023, 0.047, silver, { cap: true });
  band(left, right, 0, 0.023, 1.31, silver, 0.409);
  for (const a of [left, mid]) {
    band(a + 0.023, a + leaf - 0.023, 0.023, 0.026, 1.274, tires, 0.443);
    for (let j = 0; j < 12; j++) {
      const d = 0.46 + j * 0.068;
      band(a + 0.039, a + leaf - 0.039, 0.026, 0.03, d + 0.031, roofs[1], d);
    }
  }
}

// A folded fascia, separate underside trays and shielded lamps.
export function canopyTrim({ band }, centre, width, y, depth, back = 0) {
  const l = centre - width / 2, r = centre + width / 2;
  band(l, r, y - 0.038, y + 0.047, depth + 0.029, silver, depth - 0.08);
  for (let i = 0; i < 5; i++) {
    const x = l + (i + 0.5) * width / 5;
    band(x - width / 10 + 0.016, x + width / 10 - 0.016, y - 0.03, y,
      depth - 0.09, roofs[1], back);
    if (i % 2 === 0) continue;
    band(x - 0.2, x + 0.2, y - 0.089, y - 0.03, depth - 0.38, slate, depth - 0.62);
    band(x - 0.152, x + 0.152, y - 0.098, y - 0.089, depth - 0.427, lintel, depth - 0.573);
  }
}

// The tiled return sits above a dark rub rail. Set each course back
// into the jamb, leaving the painted lane clear all the way to the gate.
function driveLining({ band }, centre, half, depth, bank) {
  const inset = half - (bank ? 0.09 : 0.29);
  const start = bank ? 0.49 : 0.6, pitch = (depth - start) / 5;
  for (const sign of [-1, 1]) {
    const wall = centre + sign * inset;
    const trim = (a, b, low, high, projection, tone) => {
      const edge = wall - sign * projection;
      band(Math.min(wall, edge), Math.max(wall, edge), low, high, -a, tone, -b);
    };
    for (let i = 0; i < 5; i++) {
      const a = start + i * pitch, b = a + pitch;
      if (bank) {
        trim(a + 0.01, b - 0.01, 0.44, 1.11, 0.047, FRONTAGE.precast);
        trim(a, b, 1.11, 2.07, 0.047, FRONTAGE.studioPaint[5]);
      } else trim(a + 0.015, b - 0.015, 1.24, 2.04, 0.047, cornice);
      trim(a + 0.015, b - 0.015, 2.07, 2.87, 0.047, FRONTAGE.precast);
      trim(a + 0.09, a + 0.24, 0.71, 1.13, 0.136, slate);
      trim(a + 0.12, a + 0.21, 0.86, 1.03, 0.148, amber);
      // Twin rubber strips between the reflector shoes, set back
      // from their faces and seated in a continuous metal channel.
      for (const y of [0.804, 0.949]) {
        trim(a + 0.255, Math.min(b + 0.075, depth), y, y + 0.108, 0.124, tires);
      }
    }
    trim(start, depth, 0.76, 0.79, 0.112, silver);
    trim(start, depth, 0.79, 1.07, 0.103, slate);
    trim(start, depth, 1.07, 1.12, 0.112, silver);
    trim(start, depth, 2.9, 3.04, 0.076, silver);
  }
}

// Joint the approach slab on the door axis. Keep the wearing surface
// below the guide lines and end each run at the recessed drain frame.
function portalFloor({ band }, l, r, floor, depth) {
  const centre = (l + r) / 2;
  const pitch = (depth - 0.8) / 4;
  for (const [a, b] of [[l, centre], [centre, r]]) {
    for (let i = 0; i < 4; i++) {
      const start = 0.55 + i * pitch;
      band(a + 0.012, b - 0.012, floor, floor + 0.006, -start - 0.012,
        i % 2 ? roofs[3] : roofs[0], -start - pitch + 0.012);
    }
    band(a + 0.012, b - 0.012, floor, floor + 0.006, 0, cornice, -0.212);
  }
  // The two end rails pick up the removable castings. A dark break
  // at each bearing separates adjacent sections across the opening.
  band(l, r, floor, floor + 0.008, -0.212, tires, -0.55);
  for (const d of [0.212, 0.514]) band(l, r, floor + 0.008, floor + 0.016, -d, silver, -d - 0.036);
  const count = Math.round((r - l) / 1.1), span = (r - l) / count;
  for (let i = 0; i < count; i++) {
    const x = l + i * span;
    for (const u of [x + 0.011, x + span - 0.046]) {
      band(u, u + 0.035, floor + 0.008, floor + 0.016, -0.248, slate, -0.514);
    }
    for (let j = 1; j < 10; j++) {
      const u = x + j * span / 10;
      band(u - 0.022, u + 0.022, floor + 0.008, floor + 0.016, -0.261, roofs[1], -0.501);
    }
  }
}

// Two independent clearance tubes hang just inside the stone jambs.
// Loft the round sections along the facade, leaving a gap on axis.
function clearanceTubes(mass, { band, rect }, centre, span) {
  for (const side of [-1, 1]) {
    const x = centre + side * (span / 2 - 0.144);
    const half = span / 2 - 0.243;
    const section = angle => {
      const r = Math.max(0.002, Math.cos(angle) * 0.073);
      return rect(x - half, x + half, -0.94 + r, -0.94 - r);
    };
    for (let i = -3; i < 3; i++) {
      const a = i * Math.PI / 6, b = (i + 1) * Math.PI / 6;
      mass.loft(section(a), section(b), 3.136 + 0.073 * Math.sin(a), 3.136 + 0.073 * Math.sin(b), amber);
    }
    for (const s of [-1, 1]) {
      const eye = x + s * (half - 0.135);
      band(eye - 0.012, eye + 0.012, 3.2, 3.45, -0.928, slate, -0.952);
      band(eye - 0.037, eye + 0.037, 3.192, 3.224, -0.908, silver, -0.972);
    }
  }
}

// The joints in the pale stone turn into the drive. On the shop
// pier four notched stones meet around a single recessed square.
function bankPier(mass, { band, rect }, a, b, inset) {
  const centre = (a + b) / 2, mid = 4.54, half = .185;
  const block = (low, high) => {
    const edge = d => rect(a + d, b - d, .151 - d, .078);
    const face = edge(.008), bevel = edge(.021);
    mass.loft(bevel, face, low + .006, low + .019, FRONTAGE.precast, { soffit: true });
    mass.loft(face, face, low + .019, high - .019, lintel);
    mass.loft(face, bevel, high - .019, high - .006, lintel, { cap: true });
  };
  band(a, b, 0, 5.7, .099, cornice);
  const beds = [0, .19, 1.12, 2.07, 3.45, 4.04, mid, 5.04, 5.7];
  for (let j = 1; j < beds.length; j++) {
    const y = beds[j - 1], h = beds[j];
    if (!inset || y < 4.04 || h > 5.04) {
      block(y, h);
      continue;
    }
    const l = centre - half, r = centre + half;
    band(a + .008, l, y + .01, h - .01, .143, lintel, .078);
    band(r, b - .008, y + .01, h - .01, .143, lintel, .078);
    const low = h === mid ? y + .01 : mid + half;
    const high = h === mid ? mid - half : h - .01;
    band(l, centre - .009, low, high, .143, lintel, .078);
    band(centre + .009, r, low, high, .143, lintel, .078);
  }
  if (inset) {
    band(centre - half, centre + half, mid - half, mid + half, .108, slate, .099);
    band(centre - .168, centre + .168, mid - .168, mid + .168, .128, FRONTAGE.roofs[0], .108);
  }
}

// Bank's folding boom sits behind the apron, between the first two
// beams. Both halves pivot from one cabinet on the inside of the lane.
function exitBarrier(mass, f, left, right) {
  const { band, panel, point } = f;
  const x = left + 0.287, d = -3.56, white = FRONTAGE.paint[0], red = FRONTAGE.studioPaint[3];
  // Clip the four corners of the concrete base back from the tyres.
  const pad = inset => {
    const a = 0.28 - inset, b = 0.48 - inset;
    return [[-a, b - 0.11], [0.11 - a, b], [a - 0.11, b], [a, b - 0.11],
      [a, 0.11 - b], [a - 0.11, -b], [0.11 - a, -b], [-a, 0.11 - b]]
      .map(([u, v]) => point(x + u, d + v));
  };
  mass.loft(pad(0), pad(0.036), 0.025, 0.154, cornice, { cap: true });
  band(x - 0.214, x + 0.214, 0.154, 0.238, d + 0.277, slate, d - 0.277);
  band(x - 0.177, x + 0.177, 0.238, 1.188, d + 0.229, silver, d - 0.229);
  band(x - 0.19, x + 0.19, 1.188, 1.236, d + 0.245, slate, d - 0.245);
  panel(x - 0.144, x + 0.144, 0.287, 0.872, recess, d + 0.236);
  panel(x - 0.128, x + 0.128, 0.306, 0.854, FRONTAGE.paint[1], d + 0.242);

  // The short parallel linkage below the inboard half lets the arm
  // fold under the low ceiling. Keep the knuckle clear of the end caps.
  const hinge = (x + right) / 2, face = d + 0.373;
  band(x, hinge - 0.065, 1.015, 1.148, face, white, face - 0.091);
  band(hinge + 0.065, right - 0.098, 1.015, 1.148, face, white, face - 0.091);
  band(x, hinge, 0.918, 0.958, face - 0.021, silver, face - 0.074);
  for (const u of [x, hinge]) {
    band(u - 0.074, u + 0.074, 0.907, 1.15, face + 0.012, slate, d + 0.225);
    roundel(mass, f, u, 1.081, 0.09, face + 0.036, silver, 8);
    roundel(mass, f, u, 1.081, 0.046, face + 0.049, tires, 8);
  }
  band(right - 0.141, right - 0.092, 1.009, 1.154, face + 0.006, tires, face - 0.097);
  for (const sign of [-1, 1]) {
    const start = hinge + sign * 0.16;
    panel(start - 0.044, start + 0.044, 1.047, 1.116, red, face + 0.006);
    const a = hinge + sign * 0.4, b = sign < 0 ? x + 0.26 : right - 0.24;
    panel(Math.min(a, b), Math.max(a, b), 1.047, 1.116, red, face + 0.006);
  }
}

// Shielded round fittings on the same axes as the transverse beams.
function exitLamp(mass, { point }, x, d, y) {
  const ring = r => Array.from({ length: 12 }, (_, i) => {
    const a = i * Math.PI / 6;
    return point(x + r * Math.cos(a), d - r * Math.sin(a));
  });
  mass.loft(ring(0.277), ring(0.196), y - 0.105, y, slate, { soffit: true });
  mass.loft(ring(0.214), ring(0.246), y - 0.137, y - 0.105, lintel, { soffit: true });
}

// Seat each lamp under its beam and leave both clearance tubes free.
export function bankExit(mass, glass, f, left, right, soffit) {
  const centre = (left + right) / 2;
  for (const d of [-1.6, -4.4, -7.2]) {
    f.band(left, right, 3.51, soffit, d + 0.2, FRONTAGE.bronze, d - 0.2);
    exitLamp(mass, f, centre, d, 3.51);
  }
  exitBarrier(mass, f, left + 0.33, right - 0.33);
  bankFanlight(mass, glass, f, left + 0.32, right - 0.32);
}

// Bank's shallow bow has a narrow metal cap. The verticals lean
// away from the centre and meet a second curved rail on either side.
function bankFanlight(mass, glass, f, left, right) {
  const { band, panel, point, rect } = f;
  const mid = (left + right) / 2, half = (right - left) / 2;
  bankPier(mass, f, left - 1.29, left, true);
  bankPier(mass, f, right, right + 1.29, false);
  clearanceTubes(mass, f, mid, half);
  // Blank enamel between the two pairs of signal lenses.
  band(left, right, 3.45, 3.81, 0.146, FRONTAGE.studioPaint[5], -0.34);
  band(left, right, 3.45, 3.494, 0.153, FRONTAGE.awnings[1], 0.13);
  for (const side of [-1, 1]) {
    const x = mid + side * 1.37;
    for (const d of [-0.091, 0.091]) {
      roundel(mass, f, x + d, 3.646, 0.051, 0.164, tires, 10);
      roundel(mass, f, x + d, 3.646, 0.034, 0.173, d < 0 ? silver : FRONTAGE.studioPaint[1], 10);
    }
  }

  const spring = 4.174, rise = 0.296, head = 5.024;
  const crown = t => spring + rise * (1 - t * t);
  band(left, right, 3.81, spring, 0.142, lintel, -0.28);
  panel(left, right, spring, head, recess, 0.072);
  glass.panel(point(left), point(right), spring, head, FRONTAGE.windows[2], 0.086, FRONTAGE.officeGlass[0]);
  const arch = t => rect(mid - half * t, mid + half * t, 0.142, -0.28);
  const lip = 0.083;
  const cuts = [];
  for (let j = 0; j <= 12; j++) {
    const t = 1 - j / 12;
    cuts.push(crown(t), crown(t) + lip);
    if (j) mass.loft(arch(t + 1 / 12), arch(t), crown(t + 1 / 12), crown(t), lintel);
  }
  cuts.sort((a, b) => a - b);
  // Cut both halves of the projecting lip at the same heights. The
  // outer parabola continues over the crown after the inner one ends.
  const reach = y => half * Math.sqrt(Math.max(0, Math.min(1, (crown(0) - y) / rise)));
  for (const side of [-1, 1]) {
    const section = y => {
      const a = mid + side * reach(y), b = mid + side * reach(y - lip);
      return rect(Math.min(a, b) - 0.001, Math.max(a, b) + 0.001, 0.246, 0.104);
    };
    for (let i = 1; i < cuts.length; i++) {
      const a = cuts[i - 1], b = cuts[i];
      mass.loft(section(a), section(b), a, b, silver);
    }
  }
  // Leave the middle panes full height between the two curved rails.
  for (let j = -7; j <= 7; j++) {
    const u = j / 7;
    const x = mid + u * (half - 0.22), end = mid + u * (half - 0.032);
    strut(mass, f, x, crown((x - mid) / half) + 0.043, end, head, j % 2 ? 0.06 : 0.037, 0.194, lintel);
    if (j < -2 || (j >= 2 && j < 7)) {
      const v = (j + 1) / 7;
      strut(mass, f, mid + u * (half - 0.083), crown(u) + 0.435,
        mid + v * (half - 0.083), crown(v) + 0.435, 0.032, 0.16, silver);
    }
  }
  // Precast panels across the head, with splayed joints over the ribs.
  band(left, right, head, 5.706, 0.207, lintel, -0.28);
  band(left, right, head - 0.027, head, 0.214, cornice, -0.065);
  for (const j of [-5, -2, 2, 5]) {
    strut(mass, f, mid + j * half / 7, head, mid + j * (half + 0.158) / 7, 5.706, 0.016, 0.218, cornice);
  }
}

// One continuous tube hangs from each of the two Freemason beams.
// The straps meet the beam above the dark bands, leaving both ends
// short of the stone returns and the original clearance underneath.
function stationBar(mass, { point, band }, l, r) {
  const axis = x => point(x, -0.979);
  const bar = (a, b, radius, tone) => tube(mass, axis(a), 3.55, axis(b), 3.55, radius, tone);
  bar(l + 0.23, r - 0.23, 0.07, amber);
  for (const side of [-1, 1]) {
    const eye = side < 0 ? l + 0.65 : r - 0.65;
    for (const offset of [-0.234, 0, 0.234]) {
      const x = eye + offset;
      bar(x - 0.058, x + 0.058, 0.077, tires);
    }
    const end = eye + side * 0.42;
    bar(end - 0.026, end + 0.026, 0.078, slate);
    band(eye - 0.023, eye + 0.023, 3.61, 3.68, -0.95, silver, -1.008);
    band(eye - 0.084, eye + 0.084, 3.653, 3.68, -0.914, slate, -1.067);
    band(eye - 0.083, eye + 0.083, 3.89, 3.94, -0.912, slate, -1.096);
    tube(mass, axis(eye), 3.94, axis(eye), 4.397, 0.029, slate);
    band(eye - 0.116, eye + 0.116, 4.39, 4.45, -0.854, slate, -1.104);
    for (const x of [eye - 0.074, eye + 0.074]) {
      tube(mass, axis(x), 4.367, axis(x), 4.39, 0.021, silver, 0.021, 6);
    }
  }
}

// The three gates close against the existing dark end walls. Offset
// alternate rows of links by half a module and capture the ends of
// the horizontal rods in the folded side tracks.
function rollingGrille(mass, { band, point, rect }, l, r, floor, back) {
  for (const x of [l, r]) {
    band(x - 0.086, x + 0.086, floor, 3.24, back + 0.114, slate, back - 0.083);
    band(x - 0.05, x + 0.05, floor, 3.24, back + 0.132, silver, back + 0.11);
  }
  band(l, r, floor, 0.088, back + 0.064, tires, back - 0.044);
  band(l, r, 0.088, 0.16, back + 0.073, slate, back - 0.044);
  band(l, r, 0.16, 0.216, back + 0.081, silver, back - 0.044);
  const links = Math.round((r - l) / 0.43);
  const pitch = (r - l) / links, rise = (3.2 - 0.216) / 12;
  for (let j = 0; j < 12; j++) {
    const y = 0.216 + j * rise;
    if (j) tube(mass, point(l, back + 0.049), y, point(r, back + 0.049), y, 0.015, silver, 0.015, 6);
    for (let i = j % 2 ? 1 : 0.5; i < links; i++) {
      const x = l + pitch * i;
      band(x - 0.014, x + 0.014, y, y + rise, back + 0.045, slate, back);
    }
  }
  // Fold the drum cover down over the last row of links.
  const hood = d => rect(l, r, back + d, back - 0.025);
  mass.loft(hood(0.21), hood(0.34), 3.2, 3.32, slate, { soffit: true });
  band(l, r, 3.32, 3.48, back + 0.34, slate, back - 0.025);
  band(l, r, 3.32, 3.377, back + 0.36, silver, back + 0.32);
}

// Bank has a narrow stone arch. The wider Freemason pair have a
// suspended beam. All equipment stays inside the cut in the plinth.
export function garagePortal(mass, f, centre, half, depth, bank) {
  const { band, panel } = f;
  const clear = half - (bank ? 0.33 : 0.44), floor = bank ? 0.025 : 0.034;
  const l = centre - clear, r = centre + clear;
  driveLining(f, centre, half, depth, bank);
  if (!bank) stationBar(mass, f, l, r);
  for (const s of [-1, 1]) {
    const pier = centre + s * (half + (bank ? .32 : 0)), face = bank ? .143 : .16;
    if (!bank) {
      for (let j = 1; j < 6; j++) {
        const y = j * 0.684;
        panel(pier - 0.319, pier + 0.319, y, y + 0.022, cornice, face + 0.014);
      }
    }
    // Shield the lens on both sides. Return the hood to the
    // stone and slope the top of the cap away from the wall.
    const cap = d => f.rect(pier - 0.128, pier + 0.128, face + d, face + 0.038);
    band(pier - 0.117, pier + 0.117, 2.17, 2.64, face + 0.064, slate, face);
    band(pier - 0.082, pier + 0.082, 2.22, 2.56, face + 0.132, lintel, face + 0.064);
    for (const edge of [pier - 0.105, pier + 0.082]) {
      band(edge, edge + 0.023, 2.22, 2.56, face + 0.14, slate, face + 0.064);
    }
    band(pier - 0.105, pier + 0.105, 2.18, 2.22, face + 0.14, slate, face + 0.064);
    band(pier - 0.128, pier + 0.128, 2.56, 2.596, face + 0.167, slate, face + 0.038);
    mass.loft(cap(0.167), cap(0.046), 2.596, 2.648, slate, { cap: true });
    for (const y of [2.319, 2.449]) {
      band(pier - 0.098, pier + 0.098, y, y + 0.016, face + 0.149, slate, face + 0.13);
    }
    // Protective shoes on the inside edges. Reflectors face the
    // driveway, with no freestanding posts across the footway.
    const u = centre + s * (clear + 0.039);
    band(u - 0.071, u + 0.071, floor, 1.32, -0.085, slate, -0.83);
    for (const y of [0.91, 1.108]) band(u - 0.08, u + 0.08, y, y + 0.087, -0.076, amber, -0.849);
    const guide = centre + s * (clear - 0.287);
    band(guide - 0.048, guide + 0.048, floor, floor + 0.009, -0.683, lintel, -depth + 0.16);
  }

  portalFloor(f, l, r, floor, depth);
  if (!bank) {
    const h = 3.95;
    for (const d of [2.7, 4.61, 6.53]) {
      band(centre - 1.24, centre + 1.24, h - 0.081, h, -d + 0.1, recess, -d - 0.1);
      band(centre - 1.15, centre + 1.15, h - 0.096, h - 0.081, -d + 0.06, lintel, -d - 0.06);
    }
  }
  rollingGrille(mass, f, l, r, floor, -depth + 0.138);
}
