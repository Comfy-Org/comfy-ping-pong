import { FRONTAGE as t } from '../materials.js';
import { gableBrick, gableRakes, rainLeader } from './FreemasonJoinery.js';
import { roofSheets } from './parts.js';
import { bar } from './NorthTrim.js';
import { brickFace, face, lights } from './StreetFront.js';

// The museum has two kinds of stone: a grey block foundation and
// warmer, rock-faced sandstone framing the door and upper windows.
export function courses(f, l, r, low, high, rows, depth, grey = false) {
  const tones = grey ? [t.cornice, t.precast] : [t.stone, t.masonry[1]];
  const h = (high - low) / rows;
  const count = Math.max(1, Math.round((r - l) / (h * 1.58)));
  const w = (r - l) / count;
  for (let j = 0; j < rows; j++) {
    const y = low + h * j;
    const shift = j % 2 && count > 1 ? 0.5 : 0;
    for (let i = 0; i < count + shift; i++) {
      const a = Math.max(l, l + (i - shift) * w);
      const b = Math.min(r, l + (i + 1 - shift) * w);
      const k = (i * 7 + j * 3) % 5;
      f.band(a + 0.011, b - 0.011, y + 0.012, y + h - 0.012, depth - k * 0.009, tones[k < 2 ? 1 : 0]);
    }
  }
}

// Run a series of horizontal cuts up the arch. The inner and outer
// curves use the same elevations, so the ring keeps its width over
// the crown. Extend the soffit all the way back to the recessed doors.
function arch(mass, f, x, y, r, width, depth, back, glass) {
  const radius = r + width;
  const size = (radius, h) => Math.sqrt(Math.max(0, radius * radius - h * h));
  const strip = (h, sign) => {
    const a = size(r, h), b = size(radius, h);
    return f.rect(x + (sign < 0 ? -b : a), x + (sign < 0 ? -a : b), depth, back);
  };
  const pane = h => {
    const w = size(r, h);
    return [f.point(x - w, 0.074), f.point(x + w, 0.074)];
  };
  const steps = r < 0.6 ? 5 : 9;
  const height = j => j < steps ? r * Math.sin(j * Math.PI / (2 * steps)) : r + width * (j - steps) / 3;
  for (let i = 0; i < steps + 3; i++) {
    const a = height(i), b = height(i + 1);
    for (const sign of [-1, 1]) mass.loft(strip(a, sign), strip(b, sign), y + a, y + b, t.stone);
    if (glass && i < steps) glass.loft(pane(a), pane(b), y + a, y + b, t.windows[1]);
  }
  // Radial joints and an inset bronze lining behind the stone.
  const count = steps * 2 - 1;
  for (let i = 1; i < count; i++) {
    const a = i * Math.PI / count;
    const at = d => [x + d * Math.cos(a), y + d * Math.sin(a)];
    bar(mass, f, ...at(r), ...at(radius), 0.023, depth + 0.01, t.masonry[2]);
  }
}

// Round heads over the single broad sash, the three top lights
// and the return. The straight transom sits on the spring line.
export function roundLight(mass, glass, f, x, r, sill, spring, rim) {
  lights(glass, f, x - r, x + r, sill, spring, 1, t.bronze);
  arch(mass, f, x, spring, r, rim, 0.194, 0.026, glass);
  f.band(x - r, x + r, spring - 0.059, spring + 0.027, 0.119, t.bronze);
  f.band(x - r - rim, x + r + rim, sill - 0.131, sill, 0.205, t.stone);
  for (const s of [-1, 1]) {
    const u = x + s * (r + rim / 2);
    f.band(u - rim / 2, u + rim / 2, sill, spring, 0.152, t.stone);
    f.band(u - rim * 0.61, u + rim * 0.61, spring - 0.138, spring, 0.238, t.masonry[1]);
  }
}

// The stair climbs back into the wall, leaving the brick walk open
// between the stone cheeks and the curb. Keep the existing door axis.
export function stoneEntry(mass, glass, f, broadSash = true) {
  const { length: w, band, rect, point } = f;
  const x = w / 2, r = 1.136, y = 3.16, depth = 1.79;
  const outer = r + 0.39;
  const door = face(mass, point(0, -depth), point(w, -depth));
  arch(mass, f, x, y, r, outer - r, 0.302, -depth);
  // Spandrels close the front wall around the curved opening.
  for (const sign of [-1, 1]) {
    const section = a => {
      const u = outer * Math.cos(a);
      return rect(sign < 0 ? 0 : x + u, sign < 0 ? x - u : w, 0.061, -depth);
    };
    for (let j = 0; j < 10; j++) {
      const a = j * Math.PI / 20, b = (j + 1) * Math.PI / 20;
      mass.loft(section(a), section(b), y + outer * Math.sin(a), y + outer * Math.sin(b), t.masonry[1]);
    }
    // Break the solid shoulders into shorter rusticated courses
    // where the ring of wedge stones narrows towards the crown.
    for (let j = 0; j < 4; j++) {
      const a = y + j * outer / 4, b = a + outer / 4;
      const radius = h => Math.sqrt(Math.max(0, outer ** 2 - (h - y) ** 2));
      const edge = h => sign < 0 ? rect(0.017, x - radius(h), 0.166, 0.054)
        : rect(x + radius(h), w - 0.017, 0.166, 0.054);
      mass.loft(edge(a + 0.01), edge(b - 0.01), a + 0.01, b - 0.01, t.stone, { cap: true });
    }
    const l = sign < 0 ? 0 : x + r, h = sign < 0 ? x - r : w;
    band(l, h, 0, y, 0.07, t.masonry[2], -depth);
    courses(f, l, h, 1.57, y, 5, 0.212);
    band(l, h, y - 0.172, y, 0.328, t.stone);
    const pier = x + sign * (r + 0.215);
    band(pier - 0.227, pier + 0.227, 0, 1.62, 0.616, t.cornice, -1.03);
    courses(f, l, h, 0.02, 1.51, 4, 0.633, true);
    band(l - 0.037, h + 0.037, 1.51, 1.63, 0.662, t.precast, -0.02);
    const leaf = x + sign * 0.52;
    door.band(leaf - 0.515, leaf + 0.515, 1.08, y, 0.036, t.bronze);
    lights(glass, door, leaf - 0.409, leaf + 0.409, 1.96, y, 1, t.bronze);
    for (const u of [leaf - 0.405, leaf + 0.405]) door.band(u - 0.036, u + 0.036, 1.12, y, 0.12, t.masonry[2]);
    for (const h of [1.22, 1.58, 1.91]) door.band(leaf - 0.451, leaf + 0.451, h, h + 0.064, 0.18, t.masonry[2]);
    const handle = x + sign * 0.13;
    door.band(handle - 0.034, handle + 0.034, 1.81, 2.1, 0.219, t.shop, 0.116);
  }
  door.band(x - r, x + r, y, y + r, 0.046, t.bronze);
  arch(mass, door, x, y, r - 0.157, 0.146, 0.153, 0.061, glass);
  door.band(x - 0.057, x + 0.057, 1.08, y + r - 0.08, 0.17, t.bronze);
  for (let j = 0; j < 6; j++) {
    band(x - r, x + r, 0, 0.186 * (j + 1), 0.644 - j * 0.276, t.cornice, -depth);
  }
  const crown = y + outer;
  band(0, w, crown, 5.61, 0.049, t.masonry[2], -depth);
  courses(f, 0, w, crown, 5.61, 3, 0.167);
  band(0, w, 5.55, 5.68, 0.231, t.stone);
  if (broadSash) roundLight(mass, glass, f, x, 0.976, 5.71, 7.074, 0.39);
  return [point(0, -depth), point(w, -depth)];
}

export function gable(mass, brick, decks, f, depth, eave, rise, red, back) {
  const { length: w, rect, point } = f;
  const x = w / 2, peak = eave + rise;
  const span = r => rect(x - r, x + r, 0, -depth);
  mass.loft(span(x), span(0.034), eave, peak, red, { cap: true, soffit: true });
  for (const end of back ? [f, face(mass, point(w, -depth), point(0, -depth))] : [f]) {
    gableBrick(brick, end, x, x, eave, rise, red, 0.028);
    const rake = gableRakes(mass, end, x, x, eave, peak);
    rake(-0.067, 0.073, 0.143, -0.13, t.masonry[2]);
    rake(0.073, 0.157, 0.162, -0.18, t.stone);
  }
  for (const s of [-1, 1]) {
    const edge = x + s * x;
    const pitch = rect(Math.min(edge, x), Math.max(edge, x), -0.048, -depth + 0.048);
    roofSheets(decks, pitch, eave + 0.069, s < 0 ? 3 : 1, 0.59, rise / x);
  }
  f.band(x - 0.085, x + 0.085, peak - 0.023, peak + 0.132, 0.057, t.patina, -depth);
}

// West Freemason district inventory, resource 0031. The original
// three-bay brick house carries a later slate mansard. The street
// photograph shows pale blue shutters and three pedimented dormers.
const red = t.paint[3], eaves = 8.62;

function dividedSash(glass, f, x, half, sill, head, back) {
  const { band, panel, point } = f;
  const l = x - half, r = x + half, mid = (sill + head) / 2;
  panel(l, r, sill, head, t.lintel, back);
  for (const [y, h, d, tone] of [[sill + 0.08, mid, back + 0.018, t.windows[0]],
    [mid, head - 0.08, back + 0.053, t.sky]]) {
    glass.panel(point(l + 0.08), point(r - 0.08), y, h, t.recess, d, tone);
    for (const s of [-1, 1]) {
      const u = x + s * (half - 0.08) / 3;
      panel(u - 0.014, u + 0.014, y, h, t.paint[0], d + 0.012);
    }
    panel(l, r, (y + h) / 2 - 0.016, (y + h) / 2 + 0.016, t.paint[0], d + 0.014);
  }
  band(l, r, mid - 0.038, mid + 0.038, back + 0.093, t.lintel, back);
}

function pediment(mass, f, x, radius, y, rise, out, rear) {
  const span = r => f.rect(x - r, x + r, out, rear);
  mass.loft(span(radius), span(0.016), y, y + rise, t.precast, { soffit: true, cap: true });
  f.band(x - radius, x + radius, y - 0.115, y, out + 0.05, t.lintel, rear);
  for (const s of [-1, 1]) bar(mass, f, x + s * radius, y, x, y + rise, 0.085, out + 0.074, t.lintel);
}

// The hood clears the head of the transom. Keep all three treads
// within the opening, meeting the existing stone landing at its axis.
function mansardDoor(mass, glass, f, x) {
  const { band, panel, point } = f;
  for (let j = 0; j < 3; j++) {
    const edge = 0.13 - j * 0.31;
    band(x - 0.95, x + 0.95, j * 0.15, (j + 1) * 0.15, edge - 0.044, t.precast, -1.13);
    band(x - 0.95, x + 0.95, (j + 1) * 0.15 - 0.045, (j + 1) * 0.15, edge, t.lintel, edge - 0.044);
  }
  band(x - 0.94, x + 0.94, 0.45, 3.61, -1.05, t.lintel, -1.14);
  glass.panel(point(x - 0.79), point(x + 0.79), 3.05, 3.49, t.recess, -1.024, t.windows[0]);
  for (const s of [-1, 1]) {
    const u = x + s * 0.399;
    band(u - 0.392, u + 0.392, 0.46, 2.98, -0.998, t.bronze, -1.055);
    for (const [a, b] of [[0.59, 1.34], [1.51, 2.86]]) {
      panel(u - 0.294, u + 0.294, a, b, t.tires, -0.977);
      panel(u - 0.25, u + 0.25, a + 0.049, b - 0.049, t.bronze, -0.968);
    }
    const pull = x + s * 0.091, post = x + s * 0.984;
    band(pull - 0.027, pull + 0.027, 1.36, 1.61, -0.904, t.stone, -1.02);
    band(post - 0.091, post + 0.091, 0, 3.64, 0.123, t.lintel, -1.12);
    band(post - 0.145, post + 0.145, 3.41, 3.65, 0.218, t.precast);
    const lamp = x + s * 1.29;
    band(lamp - 0.104, lamp + 0.104, 1.95, 2.39, 0.115, t.bronze);
    panel(lamp - 0.077, lamp + 0.077, 2.03, 2.32, t.shop, 0.124);
  }
  band(x - 1.15, x + 1.15, 3.61, 3.79, 0.51, t.lintel, -1.14);
  pediment(mass, f, x, 1.29, 3.88, 0.38, 0.59, -0.06);
}

// Cut the full height of each opening from the backing block, then
// close the spandrels with the same brick courses as the piers.
function houseWall(mass, bricks, glass, f, axes, top, street = false) {
  const { point, length: w, band } = f, cuts = [];
  const bond = (l, r, base, high) => brickFace(bricks, point(l), point(r), high, red, base,
    { offset: w - r, rise: base });
  const split = street ? 4.4 : top / 2;
  let start = 0;
  for (const x of axes) {
    const door = street && x === axes.at(-1), half = street ? 0.65 : 0.52;
    const l = x - (door ? 0.95 : half), r = 2 * x - l, depth = door ? 1.16 : 0.32;
    cuts.push(point(l), point(l, -depth), point(r, -depth), point(r));
    bond(start, l, 0, top);
    start = r;
    const fill = (a, b, low, high) => {
      band(a, b, low, high, 0, red, -depth);
      bond(a, b, low, high);
    };
    if (door) {
      mansardDoor(mass, glass, f, x);
      fill(l, r, 3.61, split);
      fill(l, x - half, split, top);
      fill(x + half, r, split, top);
    }
    for (const k of door ? [1] : [0, 1]) {
      const base = k * split, sill = base + (street ? 0.98 : 0.89);
      const head = base + split - (street ? 1.03 : 0.82);
      const a = x - half, b = x + half;
      fill(a, b, base, sill);
      fill(a, b, head, k ? top : split);
      band(a, b, sill, head, -0.254, t.recess, -depth);
      dividedSash(glass, f, x, half, sill, head, -0.224);
      band(a - 0.084, b + 0.084, sill - 0.125, sill, 0.15, t.lintel, -0.31);
      band(a - 0.126, b + 0.126, head, head + 0.186, 0.084, t.lintel, -0.31);
      if (!street) continue;
      for (const s of [-1, 1]) {
        const u = x + s * (half + 0.296);
        band(u - 0.236, u + 0.236, sill, head, 0.104, t.paint[4]);
        for (const h of [sill, (sill + head) / 2]) {
          f.panel(u - 0.19, u + 0.19, h + 0.061, h + (head - sill) / 2 - 0.061, t.sky, 0.12);
        }
      }
    }
  }
  bond(start, w, 0, top);
  const foot = (l, r) => {
    band(l, r, 0, 0.4, 0.072, t.masonry[2]);
    band(l, r, 0.4, 0.46, 0.092, t.cornice);
  };
  if (street) {
    foot(0, axes.at(-1) - 1.07);
    foot(axes.at(-1) + 1.07, w);
  } else foot(0, w);
  for (const h of [split + 0.028, split + 0.178]) band(0, w, h, h + 0.092, 0.088, t.masonry[2]);
  return cuts;
}

function slateDormer(mass, glass, f, x) {
  const sill = eaves + 0.54, head = eaves + 2.41;
  f.band(x - 0.68, x + 0.68, sill - 0.13, head + 0.13, 0.27, t.precast, -0.59);
  f.band(x - 0.72, x + 0.72, sill - 0.15, sill, 0.45, t.lintel, -0.1);
  dividedSash(glass, f, x, 0.49, sill, head, 0.293);
  for (const s of [-1, 1]) {
    const u = x + s * 0.57;
    f.band(u - 0.09, u + 0.09, sill, head + 0.04, 0.41, t.lintel, 0.25);
  }
  pediment(mass, f, x, 0.78, head + 0.15, 0.24, 0.48, -0.57);
}

function slateMansard(mass, glass, front, depth, bays) {
  const { length: w, rect } = front;
  const rim = d => rect(-d, w + d, d, -depth - d);
  const ledge = (d, base, top, tone) =>
    mass.loft(rim(d), rim(d), base, top, tone, { cap: true, soffit: true });
  ledge(0.14, eaves - 0.49, eaves - 0.21, t.precast);
  ledge(0.43, eaves - 0.21, eaves - 0.07, t.lintel);
  ledge(0.51, eaves - 0.07, eaves, t.precast);
  // A flared foot above the projecting cornice, then overlapping slate courses.
  mass.loft(rim(0.43), rim(0.18), eaves, eaves + 0.36, t.slate);
  for (let j = 0; j < 15; j++) {
    const d = 0.18 - j * 0.048, y = eaves + 0.36 + j * 0.19;
    mass.loft(rim(d + 0.024), rim(d - 0.048), y, y + 0.19, t.slate, { soffit: true });
  }
  ledge(-0.46, eaves + 3.21, eaves + 3.32, t.lintel);
  const corners = rim(0);
  corners.forEach((p, i) => {
    const f = face(mass, p, corners[(i + 1) % 4]);
    const n = Math.round(f.length / 0.52);
    for (let j = 0; j < n; j++) {
      const x = (j + 0.5) * f.length / n;
      f.band(x - 0.082, x + 0.082, eaves - 0.38, eaves - 0.21, 0.39, t.lintel, 0.13);
    }
    for (const x of i ? [0.24 * f.length, 0.76 * f.length] : bays) slateDormer(mass, glass, f, x);
  });
  return rim(-0.54);
}

function ironFence(mass, a, b, startPost = true) {
  const { band, length: r } = face(mass, a, b);
  band(0, r, 0, 0.16, 0.1, t.cornice, -0.1);
  const n = Math.ceil(r / 1.8);
  for (let j = startPost ? 0 : 1; j <= n; j++) {
    const x = j * r / n;
    band(x - 0.045, x + 0.045, 0.16, 1.09, 0.05, t.tires, -0.05);
    band(x - 0.063, x + 0.063, 1.09, 1.15, 0.063, t.bronze, -0.063);
  }
  for (const y of [0.28, 0.87]) band(0, r, y, y + 0.046, 0.033, t.tires, -0.033);
  for (let j = 1; j < n * 12; j++) {
    if (j % 12 === 0) continue;
    const x = j * r / (n * 12);
    band(x - 0.016, x + 0.016, 0.16, 1.01, 0.016, t.tires, -0.016);
  }
}

// West Freemason district survey: three bays under a bracketed mansard.
// The mapped shoulder separates the street house from the lower rear ell.
export function mansardHouse(mass, bricks, glass, decks, ring) {
  const lot = face(mass, ring[7], ring[0]);
  const { point, length: w } = lot;
  // Hold the lane wall back from the service road and preserve the path axis.
  const setback = 0.95, door = 0.75 * w;
  const [x, z] = ring[7], [u, v] = point(0, -1);
  const depthOf = ([a, b]) => (a - x) * (u - x) + (b - z) * (v - z);
  const depth = depthOf(ring[1]);
  const main = [point(setback), ring[0], ring[1], point(setback, -depth)];
  const bays = [door - 5.22, door - 2.61, door].map(x => x - setback);
  const ell = [main[3], ...ring.slice(1, 6), point(setback, -depthOf(ring[6]))];
  const lower = 6.85;
  const walls = (loop, top, openings) => {
    const outline = [];
    loop.forEach((a, i) => {
      const b = loop[(i + 1) % loop.length], f = face(mass, a, b);
      outline.push(a);
      if (openings[i]) {
        outline.push(...houseWall(mass, bricks, glass, f, openings[i], top, loop === main && i === 0));
      } else if (loop === main) {
        brickFace(bricks, a, b, top, red, lower);
      } else if (i > 0) {
        brickFace(bricks, a, b, top, red, 0, { offset: 0 });
      }
      if (loop === ell && i > 0) f.band(-0.05, f.length + 0.05, top - 0.12, top + 0.13, 0.09, t.cornice, -0.21);
    });
    mass.block(outline, { top, tone: red, roof: t.roofs[1], edges: false });
  };
  const side = [2.01, 6.04, 10.08];
  walls(main, eaves - 0.3, { 0: bays, 1: side, 3: side });
  walls(ell, lower, { 2: side, 3: [1.7], 5: [1.66, 5.37], 6: [2.1, 5.05, 8.01, 10.85] });
  roofSheets(decks, ell, lower + 0.024, 0);
  const front = face(mass, main[0], main[1]);
  const cap = slateMansard(mass, glass, front, depth, bays);
  roofSheets(decks, cap, eaves + 3.34, 0);
  for (const x of [0.24, front.length - 0.24]) rainLeader(mass, front, x, eaves - 0.19, 0.29, t.bronze);
  // Return the ironwork along the exposed end, clear of the stone landing.
  const corner = point(w - 0.13, 2.47);
  ironFence(mass, point(1.06, 2.47), point(door - 1.57, 2.47));
  ironFence(mass, point(door + 1.57, 2.47), corner);
  ironFence(mass, corner, point(w - 0.13, 0.14), false);
}
