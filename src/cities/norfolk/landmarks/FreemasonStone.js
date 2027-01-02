import { FRONTAGE as t } from '../materials.js';
import { curvedBands } from './BoulevardShops.js';
import { dentils, flatArch, gableBrick, gableRakes, panelDoor, rainLeader } from './FreemasonJoinery.js';
import { basementGrille, terraceHip, terraceStack } from './Yarmouth.js';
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

export function gable(mass, brick, decks, f, depth, eave, rise, red, back, rakeTone = t.masonry[2]) {
  const { length: w, rect, point } = f;
  const x = w / 2, peak = eave + rise;
  const span = r => rect(x - r, x + r, 0, -depth);
  mass.loft(span(x), span(0.034), eave, peak, red, { cap: true, soffit: true });
  for (const end of back ? [f, face(mass, point(w, -depth), point(0, -depth))] : [f]) {
    gableBrick(brick, end, x, x, eave, rise, red, 0.028);
    const rake = gableRakes(mass, end, x, x, eave, peak);
    rake(-0.067, 0.073, 0.143, -0.13, rakeTone);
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
function houseWall(mass, bricks, glass, f, axes, top, doorX = null, tone = red, lip = 0.15) {
  const street = doorX !== null;
  const { point, length: w, band } = f, cuts = [];
  const bond = (l, r, base, high) => brickFace(bricks, point(l), point(r), high, tone, base,
    { offset: w - r, rise: base });
  const split = street ? 4.4 : top / 2;
  let start = 0;
  for (const x of axes) {
    const door = x === doorX, half = street ? 0.65 : 0.52;
    const l = x - (door ? 0.95 : half), r = 2 * x - l, depth = door ? 1.16 : 0.32;
    cuts.push(point(l), point(l, -depth), point(r, -depth), point(r));
    bond(start, l, 0, top);
    start = r;
    const fill = (a, b, low, high) => {
      band(a, b, low, high, 0, tone, -depth);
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
      const head = Math.min(top - 0.54, base + split - (street ? 1.03 : 0.82));
      const a = x - half, b = x + half;
      fill(a, b, base, sill);
      fill(a, b, head, k ? top : split);
      band(a, b, sill, head, -0.254, t.recess, -depth);
      dividedSash(glass, f, x, half, sill, head, -0.224);
      band(a - 0.084, b + 0.084, sill - 0.125, sill, lip, t.lintel, -0.31);
      band(a - 0.126, b + 0.126, head, head + 0.186, Math.min(lip, 0.084), t.lintel, -0.31);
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
    band(l, r, 0, 0.4, Math.min(lip, 0.072), t.masonry[2]);
    band(l, r, 0.4, 0.46, Math.min(lip, 0.092), t.cornice);
  };
  if (street) {
    foot(0, doorX - 1.07);
    foot(doorX + 1.07, w);
  } else foot(0, w);
  for (const h of [split + 0.028, split + 0.178]) band(0, w, h, h + 0.092, Math.min(lip, 0.088), t.masonry[2]);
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
        const doorX = loop === main && i === 0 ? bays.at(-1) : null;
        outline.push(...houseWall(mass, bricks, glass, f, openings[i], top, doorX));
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

// Yarmouth House. The district survey describes a three-bay painted brick
// house. In the restoration views the glazed porch and former kitchen wing
// step down twice behind the gable, with the stair tucked into the setback.
const white = t.paint[0], shutter = t.paint[6];

function shutteredSash(glass, f, x, sill, head, back, half = 0.58) {
  dividedSash(glass, f, x, half, sill, head, back);
  const { band, panel } = f;
  band(x - half - 0.08, x + half + 0.08, sill - 0.1, sill, 0.16, t.lintel, back);
  for (const s of [-1, 1]) {
    const u = x + s * (half + 0.26);
    band(u - 0.226, u + 0.226, sill, head, 0.1, shutter);
    for (const y of [sill, (sill + head) / 2]) {
      panel(u - 0.175, u + 0.175, y + 0.062, y + (head - sill) / 2 - 0.062, t.recess, 0.114);
    }
  }
}

// The sash sits behind the brick reveals. Keep the running bond aligned
// across the piers, the spandrels and the shallow projecting entrance bay.
function paintedWall(bricks, glass, f, bays, eave) {
  const { band, point, length: w } = f;
  const wall = (l, r, base, top) => {
    band(l, r, base, top, 0, white, -0.24);
    brickFace(bricks, point(l), point(r), top, white, base, { offset: w - r, rise: base });
  };
  let last = 0;
  for (const x of bays) {
    const l = x - 0.58, r = x + 0.58;
    wall(last, l, 0, eave);
    wall(l, r, 0, 1.43);
    wall(l, r, 3.69, 4.85);
    wall(l, r, 6.98, eave);
    shutteredSash(glass, f, x, 1.43, 3.69, -0.18);
    shutteredSash(glass, f, x, 4.85, 6.98, -0.18);
    last = r;
  }
  wall(last, w, 0, eave);
  band(0, w, 0, 0.78, 0.04, t.paint[5]);
  band(0, w, 0.78, 0.87, 0.09, t.lintel);
}

function yarmouthEntry(mass, glass, decks, f, eave) {
  const { length: w, band, point } = f, x = w / 2;
  band(0, w, 3.63, eave, 0, white, -1.25);
  for (const s of [-1, 1]) {
    const p = x + s * 1.31;
    band(p - 0.45, p + 0.45, 0, 3.63, 0, white, -1.25);
    band(p - 0.113, p + 0.113, 0.64, 3.55, 0.63, t.lintel, 0.4);
    for (const y of [0.64, 3.38]) band(p - 0.17, p + 0.17, y, y + 0.17, 0.69, white, 0.34);
    band(p - 0.26, p + 0.26, 0, 0.64, 0.73, t.precast);
  }
  const door = face(mass, point(0, -1.2), point(w, -1.2));
  door.band(x - 0.87, x + 0.87, 0, 3.64, 0.04, t.lintel);
  panelDoor(mass, door, x, 0.57, 0.8, 3.1, 0.08, shutter);
  lights(glass, door, x - 0.78, x + 0.78, 3.14, 3.52, 5, t.sky, 0);
  for (let i = 0; i < 5; i++) {
    band(x - 0.86, x + 0.86, i * 0.16, (i + 1) * 0.16, 0.68 - i * 0.29, t.precast, -1.2);
  }
  band(-0.05, w + 0.05, 3.54, 3.83, 0.76, t.lintel, -0.05);
  pediment(mass, f, x, x + 0.11, 3.94, 0.49, 0.81, -0.06);
  shutteredSash(glass, f, x, 4.85, 6.98, 0.04);
  const radius = x + 0.2;
  pediment(mass, f, x, radius, eave, 1.31, 0.26, -2.38);
  for (const s of [-1, 1]) {
    const edge = x + s * radius;
    const slope = f.rect(Math.min(x, edge), Math.max(x, edge), 0.27, -2.39);
    roofSheets(decks, slope, eave + 0.035, s < 0 ? 3 : 1, 0.59, 1.31 / radius);
  }
}

// Painted horizontal siding between the square posts, with a continuous
// head and sill tying the pairs of lights together around the corner.
function porchWall(glass, f, count, bay = false) {
  const upper = 4.95;
  const { band, length: w } = f, pitch = w / count;
  const siding = (base, top) => {
    for (let y = base; y < top - 0.035; y += 0.19) {
      band(0, w, y, Math.min(y + 0.176, top), 0.041, white);
    }
  };
  siding(0.84, 1.49);
  siding(3.13, upper - 0.83);
  band(0, w, 0.73, 0.84, 0.09, t.lintel);
  siding(upper - 0.75, upper);
  band(-0.07, w + 0.07, upper - 0.83, upper - 0.67, 0.105, t.lintel);
  band(0, w, upper - 0.05, upper + 0.05, 0.105, t.lintel);
  for (let i = 0; i <= count; i++) {
    const x = pitch * i;
    band(x - 0.074, x + 0.074, 0.84, upper + 2.17, 0.087, t.lintel, -0.05);
    if (i === count) break;
    if (!bay || i > 0) dividedSash(glass, f, x + pitch / 2, 0.44, 1.49, 3.13, 0.047);
    for (const k of [0.25, 0.75]) {
      dividedSash(glass, f, x + pitch * k, pitch / 4 - 0.049, upper, upper + 2.07, 0.048);
    }
  }
  band(-0.13, w + 0.13, upper + 2.07, upper + 2.26, 0.18, t.lintel, -0.17);
}

function kitchenWing(mass, bricks, glass, decks, ring) {
  // The scene widens the service lane across the end of the OSM wing.
  const lane = face(mass, ring[7], ring[8]);
  const wing = face(mass, ring[7], lane.point(lane.length - 1.56));
  const { band, rect, length: w } = wing, floor = 3.16;
  const depth = face(mass, ring[8], ring[9]).length;
  const end = face(mass, wing.point(w), wing.point(w, -depth));
  const bays = 6, doorBay = 4, bayWidth = w / bays;
  mass.block(rect(0, w - 0.33, -0.38, -depth), { top: floor, tone: t.recess, edges: false });
  mass.block(rect(0, w, 0, -depth), { base: floor, top: 6.22, tone: t.paint[5], soffit: true, edges: false });
  for (const f of [wing, end, face(mass, wing.point(w, -depth), wing.point(0, -depth))]) {
    const n = f === end ? 3 : bays, pitch = f.length / n;
    f.band(-0.08, f.length + 0.08, floor - 0.16, floor + 0.06, 0.086, t.lintel, -0.39);
    f.band(-0.16, f.length + 0.16, 6.06, 6.26, 0.16, t.lintel, -0.18);
    for (let i = 0; i <= n; i++) {
      const x = pitch * i;
      f.band(x - 0.074, x + 0.074, floor, 6.06, 0.087, white, -0.08);
      if (f === wing || f === end) f.band(x - 0.065, x + 0.065, 0, 3.04, 0.069, white, -0.12);
      if (i === n) break;
      const mid = x + pitch / 2;
      if (f === wing && i === doorBay) {
        panelDoor(mass, f, mid, 0.485, floor, 5.73, 0.07, t.lintel);
      } else {
        dividedSash(glass, f, mid, 0.52, 4.13, 5.78, 0.038);
        f.band(x + 0.074, x + pitch - 0.074, 4.02, 4.13, 0.092, white);
      }
      if (f !== wing && f !== end) continue;
      f.band(x, x + pitch, 0.16, 2.99, -0.092, shutter, -0.42);
      f.band(x, x + pitch, 0.97, 1.04, 0.01, white, -0.12);
      if (f === wing && i % 2 === 0) {
        bar(mass, f, x, 2.41, x + 0.46, 3.05, 0.095, 0.055, t.lintel);
      }
    }
  }
  gable(mass, bricks, decks, end, w, 6.22, 1.48, white, true, t.lintel);

  // Leave a full turning space at the foot of the stair, inside the
  // setback. The upper landing spans the door bay between the posts.
  const head = doorBay * bayWidth, far = head + bayWidth;
  const foot = 1.36, steps = 18, run = head - foot;
  band(0, w, 0, 0.16, 0.14, t.paint[5], -0.38);
  for (let i = 0; i < 3; i++) {
    band(0.09, foot + 0.1, 0, 0.055, (i + 1) * 0.98, t.precast, i * 0.98 + 0.016);
  }
  band(head, far, floor - 0.17, floor, 1.44, t.lintel);
  for (let i = 0; i < steps; i++) {
    const y = (i + 1) * floor / steps;
    band(foot + i * run / steps, foot + (i + 1) * run / steps, y - 0.17, y, 1.41, t.precast, 0.16);
  }
  for (const d of [0.23, 1.42]) {
    for (const h of [0, 1]) bar(mass, wing, foot, h + 0.04, head, floor + h, h ? 0.08 : 0.17, d, white);
    for (let i = 0; i <= steps * 2; i++) {
      const fraction = i / (steps * 2), x = foot + run * fraction, y = floor * fraction;
      band(x - 0.02, x + 0.02, y, y + 1.01, d, white, d - 0.045);
    }
  }
  for (const x of [head, far]) band(x - 0.065, x + 0.065, 0, floor + 1.08, 1.44, white, 1.3);
  const corner = wing.point(far, 1.39);
  for (const f of [face(mass, wing.point(head, 1.39), corner), face(mass, corner, wing.point(far))]) {
    f.band(0, f.length, floor + 0.93, floor + 1.02, 0.045, white, -0.045);
    for (let i = 1; i < 11; i++) {
      const x = i * f.length / 11;
      f.band(x - 0.023, x + 0.023, floor, floor + 1, 0.023, t.lintel, -0.023);
    }
  }
}

export function yarmouthHouse(mass, bricks, glass, decks, ring) {
  const side = face(mass, ring[5], ring[6]), { point } = side;
  const width = face(mass, ring[6], ring[11]).length, run = 7.74, eave = 7.8;
  const main = face(mass, ring[5], point(run));
  const front = face(mass, point(0, -width), ring[5]);
  const opposite = face(mass, point(run, -width), point(0, -width));
  const door = face(mass, ring[2], ring[3]);
  // Leave a deep pocket in the backing wall for the front landing.
  const mid = width / 2;
  mass.block([front.point(0.24, -0.24), front.point(mid - 1.12, -0.24),
    front.point(mid - 1.12, -1.04), front.point(mid + 1.12, -1.04),
    front.point(mid + 1.12, -0.24), front.point(width - 0.24, -0.24),
    point(run, -0.24), point(run, -width + 0.24)], { top: eave, tone: white, edges: false });
  for (const f of [main, opposite]) paintedWall(bricks, glass, f, [2.06, run - 2.06], eave);
  for (const start of [0, width - 4.75]) {
    const bay = face(mass, front.point(start), front.point(start + 4.75));
    paintedWall(bricks, glass, bay, [2.375], eave);
    rainLeader(mass, bay, start ? 4.56 : 0.19, eave, 0.29, t.cornice);
  }
  yarmouthEntry(mass, glass, decks, door, eave);
  front.band(-0.15, width + 0.15, eave - 0.22, eave, 0.32, t.lintel, -0.24);
  for (const x of [0.38, 1.73, 3.29, 4.41, width - 4.41, width - 3.29, width - 1.73, width - 0.38]) {
    for (const offset of [-0.11, 0.11]) front.band(x + offset - 0.055, x + offset + 0.055, 7.29, 7.6, 0.27, white);
  }
  gable(mass, bricks, decks, main, width, eave, 2.65, white, true, t.lintel);
  for (const f of [main, opposite]) {
    shutteredSash(glass, f, run / 2, 8.13, 9.61, 0.05, 0.46);
    for (const x of [2.34, run - 2.34]) {
      f.band(x - 0.34, x + 0.34, 8.36, 11.07, -0.28, white, -1.02);
      f.band(x - 0.41, x + 0.41, 10.84, 10.96, -0.21, t.lintel, -1.09);
      f.band(x - 0.37, x + 0.37, 11.07, 11.16, -0.25, t.slate, -1.05);
    }
  }

  // A single small dormer rises out of the rear slope above the porch.
  const dormer = face(mass, point(run - 0.69, -3.22), point(run - 0.69, -4.68));
  dormer.band(0, dormer.length, 8.23, 9.76, 0, t.slate, -2.14);
  dormer.band(0, dormer.length, 8.23, 9.76, 0.062, white);
  dividedSash(glass, dormer, dormer.length / 2, 0.52, 8.36, 9.68, 0.078);
  gable(mass, bricks, decks, dormer, 2.14, 9.76, 0.42, white, false, t.lintel);

  const porch = [point(run), ring[6], ring[11], point(run, -width)];
  mass.block(porch, { top: 7.1, tone: t.paint[5], edges: false });
  roofSheets(decks, porch, 7.12, 0);
  const street = face(mass, porch[0], porch[1]);
  porchWall(glass, street, 3, true);
  // Canted ground-floor bay below the first pair of porch windows.
  const bay = [street.point(-0.66), street.point(-0.19, 0.54),
    street.point(0.83, 0.54), street.point(1.3)];
  mass.block(bay, { top: 3.85, tone: white, roof: t.slate, edges: false });
  for (let i = 0; i < 3; i++) {
    const f = face(mass, bay[i], bay[i + 1]);
    dividedSash(glass, f, f.length / 2, f.length / 2 - 0.074, 1.36, 3.25, 0.027);
    f.band(-0.03, f.length + 0.03, 3.69, 3.85, 0.094, t.lintel);
    f.band(-0.03, f.length + 0.03, 0.71, 0.85, 0.081, t.lintel);
  }
  porchWall(glass, face(mass, porch[2], porch[3]), 3);
  porchWall(glass, face(mass, ring[6], ring[7]), 1);
  porchWall(glass, face(mass, ring[10], ring[11]), 2);
  rainLeader(mass, side, side.length - 0.08, 7.12, 0.18, t.bronze);
  kitchenWing(mass, bricks, glass, decks, ring);
}

// West Freemason district inventory, resource 0028. The brick pair
// shares a raised porch. The stairs descend sideways under the paired
// windows, leaving the full width of the footway in front of the piers.
function twinPorch(mass, bricks, glass, f) {
  const { band, point, length: w } = f;
  const mid = w / 2, floor = 1.84, span = 2.5, tread = 0.3, steps = 10;
  const rail = (x, end, drop) => {
    const n = Math.ceil(Math.abs(end - x) / 0.15);
    for (const h of [0.14, 0.94]) bar(mass, f, x, floor + h, end, floor + h - drop, 0.05, 1.36, shutter);
    for (let i = 0; i <= n; i++) {
      const u = x + (end - x) * i / n, y = floor - drop * i / n;
      const r = i === 0 || i === n ? 0.031 : 0.014;
      band(u - r, u + r, Math.max(0, y - 0.17), y + 0.96, 1.335 + r, shutter, 1.335 - r);
    }
  };
  band(mid - span, mid + span, 0, floor, 1.43, red);
  brickFace(bricks, point(mid - span, 1.43), point(mid + span, 1.43), floor, red);
  band(mid - span, mid + span, 4.86, 5.14, 1.55, white);
  band(mid - span - 0.09, mid + span + 0.09, 5.14, 5.25, 1.63, t.lintel);
  for (const x of [mid - span + 0.17, mid, mid + span - 0.17]) {
    band(x - 0.17, x + 0.17, floor, 2.81, 1.43, red, 1.09);
    brickFace(bricks, point(x - 0.17, 1.43), point(x + 0.17, 1.43), 2.81, red, floor, { rise: floor });
    band(x - 0.13, x + 0.13, 2.81, 4.76, 1.39, white, 1.13);
    band(x - 0.17, x + 0.17, 4.76, 4.86, 1.43, t.lintel, 1.09);
  }
  for (const sign of [-1, 1]) {
    const x = mid + sign * span / 2, start = mid + sign * span;
    f.panel(x - 0.54, x + 0.54, 0.31, 1.45, white, 1.46);
    for (let i = 0; i < 8; i++) {
      const y = 0.4 + i * 0.126;
      f.panel(x - 0.47, x + 0.47, y, y + 0.052, t.cornice, 1.48);
    }
    rail(mid + sign * 0.14, start - sign * 0.14, 0);
    const foot = start + sign * steps * tread;
    rail(start, foot, floor);
    const landing = foot + sign * 0.78;
    band(landing - 0.78, landing + 0.78, 0, 0.046, 1.64, t.precast);
    for (let i = 1; i <= steps; i++) {
      const u = start + sign * (i - 0.5) * tread, y = floor * (1 - i / (steps + 1));
      const l = u - tread / 2, r = u + tread / 2;
      band(l, r, 0, y - 0.045, 1.42, red);
      brickFace(bricks, point(l, 1.42), point(r, 1.42), y - 0.045, red, 0, { offset: w - r });
      band(l - 0.01, r + 0.01, y - 0.045, y, 1.45, t.masonry[0]);
    }
    band(x - 0.66, x + 0.66, floor, 4.54, 0.071, t.bronze);
    glass.panel(point(x - 0.57), point(x + 0.57), floor + 0.23, 4.44, t.recess, 0.086, t.sky);
    band(x - 0.59, x + 0.59, 4.01, 4.1, 0.108, t.bronze);
    band(x + 0.43, x + 0.49, 2.71, 2.99, 0.17, t.bronze);
  }
}

// Broad paired lights with a narrow upper transom. The outer
// pairs sit below the two gables, the inner two over the porch.
function twinFront(bricks, glass, f, eave) {
  const { band, point, length: w } = f;
  const wall = (l, r, base, top) => {
    band(l, r, base, top, 0, red, -0.25);
    brickFace(bricks, point(l), point(r), top, red, base, { offset: w - r, rise: base });
  };
  let last = 0;
  for (const offset of [-5.86, -3.85, -1.25, 1.25, 3.85, 5.86]) {
    const x = w / 2 + offset, inner = Math.abs(offset) < 2;
    const l = x - 0.68, r = x + 0.68;
    wall(last, l, 0, eave);
    let base = 0;
    for (const sill of inner ? [5.63] : [0.47, 2.39, 5.63]) {
      const head = sill < 1 ? 1.58 : sill < 3 ? 4.67 : 7.62;
      wall(l, r, base, sill);
      f.panel(l, r, sill, head, white, -0.17);
      glass.panel(point(l + 0.075), point(r - 0.075), sill + 0.074, head - 0.074, t.recess, -0.15, t.sky);
      band(x - 0.032, x + 0.032, sill, head, -0.113, white, -0.17);
      const y = head - (sill < 3 ? 0.47 : 0.98);
      band(l, r, y - 0.034, y + 0.034, -0.102, white, -0.17);
      band(l - 0.04, r + 0.04, sill - 0.08, sill, 0.086, t.precast, -0.22);
      band(l - 0.104, r + 0.104, head, head + 0.17, 0.085, t.lintel, -0.22);
      base = head;
    }
    wall(l, r, base, eave);
    last = r;
  }
  wall(last, w, 0, eave);
}

export function freemasonPair(mass, bricks, glass, decks, ring) {
  const edge = face(mass, ring[0], ring[1]), { length: w } = edge;
  // The mapped walk clips the first half metre of the lot. Measure
  // back from that edge for both the gallery and the stair nosings.
  const front = face(mass, edge.point(0, -2.25), edge.point(w, -2.25));
  const { point } = front, eave = 8.31;
  // Square the slight skew of the back wall to the ridge so both
  // gable ends meet the brick returns all the way to the eaves.
  const depth = face(mass, point(w), ring[2]).length;
  const flank = face(mass, point(w), point(w, -depth));
  const rear = face(mass, point(w, -depth), point(0, -depth));
  const walls = [flank, rear, face(mass, point(0, -depth), point(0))];
  mass.block(front.rect(0, w, -0.25, -depth), { top: eave, tone: red, edges: false });
  twinFront(bricks, glass, front, eave);
  twinPorch(mass, bricks, glass, front);
  for (const f of walls) {
    const { length, point } = f;
    brickFace(bricks, point(0), point(length), eave, red);
    const count = f === rear ? 6 : 3;
    for (let i = 0; i < count; i++) {
      const x = length * (i + 0.5) / count;
      for (const [sill, head] of [[0.48, 1.58], [2.47, 4.58], [5.7, 7.58]]) {
        lights(glass, f, x - 0.57, x + 0.57, sill, head, 2, white, i);
        f.band(x - 0.64, x + 0.64, sill - 0.084, sill, 0.123, t.precast);
      }
    }
  }
  for (const f of [front, rear]) {
    f.band(-0.12, w + 0.12, eave - 0.26, eave - 0.09, 0.17, white);
    f.band(-0.16, w + 0.16, eave - 0.09, eave, 0.26, t.lintel);
    for (const x of [0.21, w / 2, w - 0.21]) rainLeader(mass, f, x, eave, 0.18, shutter);
  }
  gable(mass, bricks, decks, flank, w, eave, 3.26, red, true, white);
  for (const x of [w / 2 - 4.855, w / 2 + 4.855]) {
    const bay = face(mass, point(x - 2.18, 0.042), point(x + 2.18, 0.042));
    gable(mass, bricks, decks, bay, 2.96, eave, 1.16, red, false, white);
  }
}

// A stepped brick end in the West Freemason district style. The coping
// follows the exposed shoulders only, leaving the bond clear between
// the two attic lights. The slate pitch runs up behind the parapet.
function steppedEnd(mass, bricks, glass, front, eave, rise) {
  const { length: w, point, band } = front;
  const step = w / 10, height = rise / 5;
  for (let i = 0; i < 5; i++) {
    const l = i * step, r = w - l, y = eave + i * height, top = y + height;
    band(l, r, y, top, 0.24, red, -0.2);
    brickFace(bricks, point(l, 0.24), point(r, 0.24), top, red, y, { rise: y, offset: l });
    for (const a of i === 4 ? [l] : [l, r - step]) {
      const b = i === 4 ? r : a + step;
      band(a - 0.065, b + 0.065, top - 0.106, top, 0.292, t.cornice, -0.24);
      band(a - 0.091, b + 0.091, top, top + 0.122, 0.34, t.lintel, -0.29);
    }
  }
  const attic = face(mass, point(0, 0.24), point(w, 0.24));
  for (const x of [w / 2 - 0.62, w / 2 + 0.62]) {
    roundLight(mass, glass, attic, x, 0.38, eave + 0.74, eave + 1.72, 0.145);
  }
}

// The OSM corner has three canted faces towards Freemason and a
// separate entry on Yarmouth. Set back the long wall where the mapped
// sidewalk cuts across the lot, keeping the door on the brick path.
export function freemasonBay(mass, bricks, glass, decks, ring) {
  const { point, rect } = face(mass, ring[10], ring[11]);
  const eave = 8.62, rise = 3.48, lower = 7.92;
  const depth = 12, side = -1.3, end = -8.52;
  const main = [point(depth, end), point(-0.07, end), ...ring.slice(6, 9),
    point(-0.07, side), point(depth, side)];
  const wing = [point(depth, -0.91), point(21.34, -0.91), ring[0], ring[1], ring[2], point(depth, -7.95)];
  const walls = (loop, top, openings) => {
    const outline = [];
    loop.forEach((a, i) => {
      const f = face(mass, a, loop[(i + 1) % loop.length]);
      outline.push(a);
      if (!openings[i]) return;
      const doorX = loop === wing && i === 0 ? openings[i][0] : null;
      outline.push(...houseWall(mass, bricks, glass, f, openings[i], top, doorX));
      if (i === 0 || i === 5) {
        rainLeader(mass, f, f.length - 0.23, top, 0.22, t.bronze);
      }
      f.band(-0.054, f.length + 0.054, top - 0.34, top - 0.18, 0.126, t.cornice, -0.06);
      f.band(-0.105, f.length + 0.105, top - 0.18, top, 0.216, t.lintel, -0.13);
    });
    mass.block(outline, { top, tone: red, roof: t.roofs[1], edges: false });
  };
  const bays = [1.58, 4.53, 7.49, 10.44];
  walls(main, eave, { 0: bays, 1: [1.55], 2: [0.96], 3: [1], 4: [0.8], 5: bays });
  walls(wing, lower, { 0: [1.57, 4.69, 7.8], 1: [1.41, 3.94, 6.46], 2: [1.46, 4.36], 4: [1.75] });

  const front = face(mass, main[1], main[5]);
  gable(mass, bricks, decks, front, depth + 0.07, eave, rise, red, true, white);
  steppedEnd(mass, bricks, glass, front, eave, rise);
  // Fold the smaller roof over the actual bay rather than running the
  // main eave straight across the three projecting windows.
  const bay = main.slice(2, 6);
  const centre = point(0.16, -3.2);
  const crown = bay.map(p => p.map((v, i) => v * 0.18 + centre[i] * 0.82));
  mass.loft(bay, crown, eave, eave + 0.58, t.slate, { cap: true });
  const rear = face(mass, wing[1], point(21.34, -7.95));
  gable(mass, bricks, decks, rear, 9.34, lower, 2.17, red, false, white);
  roofSheets(decks, [point(21.34, -7.95), ring[0], ring[1], ring[2]], lower + 0.02, 0);
  for (const [x, ridge] of [[9.71, eave + rise], [18.94, lower + 2.17]]) {
    const stack = (w, d) => rect(x - w, x + w, -4.18 + d, -4.18 - d);
    mass.block(stack(0.48, 0.32), { base: ridge - 1.24, top: ridge + 0.92, tone: red, edges: false });
    terraceStack(mass, bricks, stack, ridge - 0.54, ridge + 0.92);
  }
}

// The brick path on Bute meets the right-hand bay. Keep the bottom
// tread on its head course and both columns clear of the garden bed.
function buteEntry(mass, glass, f, x) {
  const { band, point } = f;
  for (let i = 0; i < 3; i++) {
    const y = i * 0.16, d = 1.42 - i * 0.29;
    band(x - 0.94, x + 0.94, y, y + 0.12, d - 0.04, t.masonry[2], -0.32);
    band(x - 0.97, x + 0.97, y + 0.12, y + 0.16, d, t.precast, -0.32);
  }
  band(x - 0.82, x + 0.82, 0.48, 3.08, -0.24, white, -0.34);
  const reveal = face(mass, point(0, -0.23), point(f.length, -0.23));
  panelDoor(mass, reveal, x, 0.5, 0.48, 2.64, 0.016, t.paint[2]);
  glass.panel(point(x - 0.71), point(x + 0.71), 2.72, 3, t.windows[1], -0.21, t.sky);
  for (const s of [-1, 1]) {
    const light = x + s * 0.65, post = x + s * 0.83;
    glass.panel(point(light - 0.071), point(light + 0.071), 0.88, 2.61, t.recess, -0.21, t.sky);
    band(x + s * 0.24 - 0.02, x + s * 0.24 + 0.02, 2.7, 3.04, -0.186, white, -0.25);
    band(post - 0.075, post + 0.075, 0.48, 3.18, 0.08, white, -0.31);
    band(post - 0.079, post + 0.079, 0.48, 3.18, 0.76, white, 0.6);
    for (const y of [0.48, 3.03]) band(post - 0.116, post + 0.116, y, y + 0.16, 0.8, t.lintel, 0.56);
  }
  band(x - 1.01, x + 1.01, 3.08, 3.24, 0.89, white, -0.33);
  pediment(mass, f, x, 1.08, 3.32, 0.39, 0.96, -0.04);
}

// Keep the painted upper storey over the darker brick base. Recess the
// sashes behind both finishes and wrap the cladding around the jambs.
function buteFacade(mass, bricks, glass, f, eave) {
  const { band, point, length: w } = f;
  const split = 3.63, door = 6.1, cuts = [];
  const wall = (l, r, low, high) => {
    if (low < split) {
      band(l, r, low, Math.min(split, high), 0, t.masonry[2], -0.32);
      brickFace(bricks, point(l), point(r), Math.min(split, high), t.masonry[2], low,
        { offset: w - r, rise: low });
    }
    if (high <= split) return;
    band(l, r, Math.max(low, split), high, 0.01, t.wilsonSage, -0.32);
    for (let y = split; y < high; y += 0.2) {
      if (y > low) f.panel(l, r, y - 0.014, y, t.cornice, 0.019);
    }
  };
  let last = 0;
  for (const x of [1.22, w / 2, door]) {
    const half = x === door ? 0.82 : 0.58, l = x - half, r = x + half;
    wall(last, l, 0, eave);
    cuts.push(point(l), point(l, -0.32), point(r, -0.32), point(r));
    if (x === door) {
      buteEntry(mass, glass, f, x);
      wall(l, r, 3.08, split);
      wall(l, x - 0.58, split, eave);
      wall(x + 0.58, r, split, eave);
    } else {
      wall(l, r, 0, 0.88);
      wall(l, r, 3.01, split);
      shutteredSash(glass, f, x, 0.88, 3.01, -0.18);
      band(l - 0.095, r + 0.095, 3.01, 3.19, 0.096, t.lintel, -0.32);
    }
    wall(x - 0.58, x + 0.58, split, 4.21);
    wall(x - 0.58, x + 0.58, 6.33, eave);
    shutteredSash(glass, f, x, 4.21, 6.33, -0.18);
    band(x - 0.66, x + 0.66, 6.33, 6.45, 0.103, white, -0.32);
    last = r;
  }
  wall(last, w, 0, eave);
  band(0, w, split, split + 0.13, 0.112, white, -0.09);
  band(-0.09, w + 0.09, eave - 0.18, eave, 0.34, t.lintel, -0.1);
  for (const x of [0.21, 2.42, 4.9, w - 0.21]) {
    for (const d of [-0.09, 0.09]) band(x + d - 0.05, x + d + 0.05, eave - 0.46, eave - 0.17, 0.28, white);
  }
  return cuts;
}

// The shoulder in the mapped lot marks the end of the two-storey
// street house. Fit a lower kitchen wing into the narrow rear strip.
export function buteHouse(mass, bricks, glass, decks, ring) {
  const front = face(mass, ring[2], ring[3]);
  const { point, length: w } = front, eave = 7.12, lower = 6.18;
  const left = face(mass, ring[2], ring[1]);
  const shoulder = left.point(15.9);
  const main = [ring[2], ring[3], ring[4], shoulder];
  const wing = [ring[5], ring[0], ring[1], shoulder];
  const walls = (loop, top, openings) => {
    const outline = [];
    loop.forEach((a, i) => {
      const f = face(mass, a, loop[(i + 1) % loop.length]);
      outline.push(a);
      if (loop === main && i === 0) outline.push(...buteFacade(mass, bricks, glass, front, top));
      else if (openings[i]) {
        outline.push(...houseWall(mass, bricks, glass, f, openings[i], top, null, t.masonry[2]));
        f.band(0, f.length, top - 0.16, top, 0.18, t.lintel, -0.16);
      }
    });
    mass.block(outline, { top, tone: t.masonry[2], roof: t.slate, edges: false });
  };
  const bays = [1.93, 5.94, 9.96, 13.97];
  walls(main, eave, { 1: bays, 2: [1.18], 3: bays });
  walls(wing, lower, { 0: [2.05, 6.03], 1: [1.23, 3.68], 2: [2.04, 6.04] });

  // A transverse ridge over the street rooms, with the two narrower
  // pitches running back down the lot. Bury their heads under the ridge.
  const side = face(mass, ring[3], point(w, -8.4));
  gable(mass, bricks, decks, side, w, eave, 3.08, t.masonry[2], true, white);
  gable(mass, bricks, decks, face(mass, ring[4], shoulder), 10.84, eave, 2.16, t.masonry[2], true, white);
  const rear = face(mass, ring[0], ring[1]);
  gable(mass, bricks, decks, rear, 8.32, lower, 1.69, t.masonry[2], false, white);
  roundLight(mass, glass, rear, rear.length / 2, 0.32, lower + 0.29, lower + 0.81, 0.09);
  for (const x of [1.81, w - 1.81]) {
    const dormer = face(mass, point(x - 0.73, -0.72), point(x + 0.73, -0.72));
    dormer.band(0, 1.46, 7.57, 9.11, 0, t.slate, -2.72);
    dormer.band(0, 1.46, 7.57, 9.11, 0.062, white);
    dividedSash(glass, dormer, 0.73, 0.52, 7.72, 9.03, 0.078);
    gable(mass, bricks, decks, dormer, 2.72, 9.11, 0.43, white, false, t.lintel);
  }
  const stack = (a, b) => front.rect(w / 2 - a, w / 2 + a, -10.8 + b, -10.8 - b);
  mass.block(stack(0.48, 0.32), { base: 8.46, top: 10.14, tone: red, edges: false });
  terraceStack(mass, bricks, stack, 9.02, 10.14);
  for (const x of [w / 2 - 0.23, w / 2 + 0.23]) {
    front.band(x - 0.13, x + 0.13, 10.15, 10.46, -10.67, t.masonry[1], -10.93);
    front.band(x - 0.15, x + 0.15, 10.46, 10.55, -10.65, t.masonry[2], -10.95);
  }
  for (const x of [0.12, w - 0.12]) rainLeader(mass, front, x, eave, 0.31, t.bronze);
}

// The house beside the Yarmouth drive has three facets at the street
// and a second bow on the return. Infer the sash rhythm and roof breaks
// from those setbacks and the adjoining brick houses.
function courtWall(mass, bricks, glass, walls, i, eave) {
  const f = walls[i].wall, band = curvedBands(mass, walls, i);
  const front = i === 0, lane = i >= 21;
  const bay = (i >= 3 && i <= 5) || (i >= 7 && i <= 9);
  const { point, length: w } = f;
  const tone = t.masonry[0], cuts = [];
  // The rear gable covers the wall from the shoulder to the heel.
  const blank = i === 16 || w < 1.65;
  const count = blank ? 0 : front ? 3 : Math.max(1, Math.round(w / 3.24));
  const half = front ? 0.69 : Math.min(0.58, w * 0.29);
  const bond = (l, r, base, top) => brickFace(bricks, point(l), point(r), top, tone, base,
    { offset: w - r, rise: base });
  let last = 0;
  for (let i = 0; i < count; i++) {
    const x = w * (i + 0.5) / count, door = front && !i;
    const depth = door ? 1.16 : 0.29, radius = door ? 0.95 : half;
    const a = x - radius, b = x + radius, l = x - half, r = x + half;
    bond(last, a, 0, eave);
    cuts.push(point(a), point(a, -depth), point(b, -depth), point(b));
    last = b;
    const fill = (start, end, low, high) => {
      f.band(start, end, low, high, 0, tone, -depth);
      bond(start, end, low, high);
    };
    if (door) {
      mansardDoor(mass, glass, f, x);
      fill(a, l, 3.61, eave);
      fill(r, b, 3.61, eave);
    }
    let base = door ? 3.61 : 0;
    for (const [sill, head] of [[0.96, 3.03], [4.54, 6.46], [7.46, 9.08]]) {
      if (sill < base) continue;
      fill(l, r, base, sill);
      if (door) f.band(l, r, sill, head, -0.26, t.recess, -depth);
      dividedSash(glass, f, x, half, sill, head, -0.21);
      f.band(l - 0.068, r + 0.068, sill - 0.113, sill, lane ? 0.035 : 0.136, t.lintel, -0.24);
      if (front) flatArch(mass, f, x, head, half, 0.104);
      else f.band(l - 0.09, r + 0.09, head, head + 0.17, 0.07, t.stone, -0.24);
      base = head;
    }
    fill(l, r, base, eave);
  }
  bond(last, w, 0, eave);
  // Turn the string courses on the true bisectors of the bays.
  if (!front) band(0, w, 0, 0.5, lane ? 0.029 : 0.088, t.masonry[2]);
  if (bay) {
    for (const y of [3.46, 6.79]) {
      band(0, w, y, y + 0.38, 0.071, t.patina);
      band(0, w, y + 0.38, y + 0.47, 0.148, t.lintel);
    }
  }
  if (front || bay) dentils(f, 0.12, w - 0.12, eave - 0.38, 0.236);
  band(0, w, eave - 0.24, eave - 0.12, 0.19, t.stone);
  band(0, w, eave - 0.12, eave, 0.27, t.lintel);
  return cuts;
}

export function buteBayHouse(mass, bricks, glass, decks, ring) {
  // Break the rear ell at the shoulder. Its opposite wall runs
  // straight past the joint to the sill on the service apron.
  const rear = face(mass, ring[4], ring[5]), side = face(mass, ring[5], ring[6]);
  const depth = face(mass, ring[3], ring[4]).length;
  const heel = side.point(depth);
  const wing = [ring[3], ring[4], ring[5], heel];
  const lower = 6.88, eave = 9.9, tone = t.masonry[0];
  const back = [];
  for (let i = 0; i < 3; i++) {
    const f = face(mass, wing[i], wing[i + 1]);
    const axes = i === 1 ? [1.32, 3.96, 6.6] : [1.56, 4.66];
    back.push(wing[i], ...houseWall(mass, bricks, glass, f, axes, lower, null, tone));
    f.band(0, f.length, lower - 0.18, lower, 0.16, t.lintel);
  }
  mass.block([...back, heel], { top: lower, tone, roof: t.slate, edges: false });
  gable(mass, bricks, decks, rear, depth, lower, 2.31, tone, false, white);
  roundLight(mass, glass, rear, rear.length / 2, 0.36, lower + 0.32, lower + 1.02, 0.13);

  const main = [...ring.slice(14), ...ring.slice(0, 4), heel, ...ring.slice(6, 14)];
  const walls = main.map((p, i) => ({ wall: face(mass, p, main[(i + 1) % main.length]) }));
  const outline = [];
  main.forEach((p, i) => {
    outline.push(p, ...courtWall(mass, bricks, glass, walls, i, eave));
  });
  mass.block(outline, { top: eave, tone, roof: t.slate, edges: false });
  const front = walls[0].wall, { point, rect, length: w } = front;
  rainLeader(mass, front, w - 0.19, eave, 0.17, t.bronze);

  // The brick walk skews slightly away from the door. Meet its inner
  // edge with four flush flags, east of the drive crossing's stone sill.
  const door = w / 6;
  for (const x of [door - 0.935, door]) {
    const lip = u => point(u, 1.27 + 0.006 * u);
    const l = x + 0.006, r = x + 0.929;
    for (const flag of [rect(l, r, 0.696, 0.13), [lip(l), lip(r), point(r, 0.708), point(l, 0.708)]]) {
      mass.block(flag, { top: 0.018, tone: t.precast, edges: false });
    }
  }

  // Bury the front gable in the transverse hip. Leave the narrow
  // terraces above the side returns below the main pitches.
  const hip = rect(0, 16.13, -1.81, -21.9), rise = 3.84;
  mass.loft(hip, rect(3.4, 12.73, -11.81, -11.9), eave, eave + rise, t.slate, { cap: true });
  terraceHip(mass, hip, 3.4, 10, eave, rise);
  gable(mass, bricks, decks, front, 11.79, eave, 3.58, tone, false, white);
  for (const x of [w / 2 - 0.62, w / 2 + 0.62]) {
    roundLight(mass, glass, front, x, 0.401, eave + 0.56, eave + 1.74, 0.146);
  }
  const stack = (a, b) => rect(10.72 - a, 10.72 + a, -11.84 + b, -11.84 - b);
  mass.block(stack(0.48, 0.32), { base: eave + 3.12, top: eave + 5.18, tone, edges: false });
  terraceStack(mass, bricks, stack, eave + rise, eave + 5.18);

  // Fold a separate metal cap around the three short street faces.
  const foot = [...ring.slice(17, 21), point(16.12, -4.42), point(11.62, -4.42)];
  const centre = point(13.72, -2.48);
  const cap = scale => foot.map(p => p.map((v, i) => centre[i] + (v - centre[i]) * scale));
  mass.loft(cap(1.09), cap(1.09), eave, eave + 0.14, t.bronze, { soffit: true });
  const skirt = cap(1.09), crown = cap(0.16);
  mass.loft(skirt, crown, eave + 0.14, eave + 2.46, t.patina, { cap: true });
  const seam = ([x, z]) => [[x - 0.037, z - 0.037], [x + 0.037, z - 0.037],
    [x + 0.037, z + 0.037], [x - 0.037, z + 0.037]];
  skirt.forEach((p, i) => mass.loft(seam(p), seam(crown[i]), eave + 0.14, eave + 2.46, t.bronze));
  mass.block(cap(0.2), { base: eave + 2.46, top: eave + 2.6, tone: t.bronze, edges: false });
}

// The two shoulders behind the last Bute stoop suggest a transverse
// wing and a lower rear ell. Keep the surveyed jogs at both joins.
// The sidewalk almost touches the gable, so keep its stonework flush.
export function buteCorner(mass, bricks, glass, decks, ring, cuts, eave, tone) {
  const middle = 6.14, rear = 5.32;
  const wall = (a, b, top, axes, lip) => {
    const f = face(mass, a, b);
    const pockets = houseWall(mass, bricks, glass, f, axes, top, null, tone, lip);
    f.band(0, f.length, top - 0.26, top - 0.14, 0.16, t.cornice);
    f.band(0, f.length, top - 0.14, top, 0.23, t.lintel, -0.08);
    if (top === eave) {
      dentils(f, 0.12, f.length - 0.12, top - 0.39, 0.22, 0.39);
      for (const x of axes) {
        basementGrille(f, x);
        for (const y of [eave / 2, eave]) flatArch(mass, f, x, y - 0.82, 0.57, 0.113);
      }
    }
    return [a, ...pockets];
  };
  const block = (points, top) => mass.block(points, { top, tone, roof: t.slate, edges: false });
  const heel = face(mass, ring[10], ring[9]).point(11.21);
  block([ring[10], ...cuts, ...wall(ring[11], ring[12], eave, [1.86, 5.6, 9.34]),
    ...wall(ring[12], ring[13], eave, []), ring[13],
    ...wall(heel, ring[10], eave, [2.94, 6.25, 9.56])], eave);
  brickFace(bricks, ring[13], heel, eave, tone, middle, { rise: middle });

  // The short return beside the drive shelters the change of roof
  // height. Carry the brick gable and attic light over the long side.
  const end = face(mass, ring[7], ring[8]);
  block([...wall(ring[13], ring[0], middle, [1.68, 4.93]),
    ...wall(ring[0], ring[1], middle, [1.86]), ring[1], ring[2], ring[3], ring[6], ring[7],
    ...houseWall(mass, bricks, glass, end, [1.57, 4.52, 7.47], middle, null, tone, 0.021),
    ...wall(ring[8], ring[9], middle, []), ring[9], heel], middle);
  for (const i of [1, 2, 6]) brickFace(bricks, ring[i], ring[i + 1], middle, tone, 0, { offset: 0 });
  const span = 9.25;
  gable(mass, bricks, decks, end, span, middle, 2.13, tone, true, white);
  const lane = face(mass, end.point(end.length, -span), end.point(0, -span));
  for (const gableEnd of [end, lane]) {
    for (const x of [end.length / 2 - 0.51, end.length / 2 + 0.51]) {
      roundLight(mass, glass, gableEnd, x, 0.29, middle + 0.27, middle + 0.89, 0.091);
    }
  }

  // The rear walk flares into the drive crossing beside the last sill.
  const yard = face(mass, ring[4], ring[5]);
  block([...wall(ring[3], ring[4], rear, [1.54, 4.66]),
    ...wall(ring[4], ring[5], rear, [1.02, 3.01]),
    ...wall(ring[5], ring[6], rear, [1.54, 4.66], 0.084), ring[6]], rear);
  gable(mass, bricks, decks, yard, 6.32, rear, 1.27, tone, false, white);
  rainLeader(mass, yard, 0.19, rear, 0.17, t.bronze);
}
