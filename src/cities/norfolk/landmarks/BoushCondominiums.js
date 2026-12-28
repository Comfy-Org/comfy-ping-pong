import { FRONTAGE, leafTints } from '../materials.js';
import { roofSheets } from './parts.js';
import { bar } from './NorthTrim.js';
import { MEWS } from '../plan.js';
import { face, around, lights, brickFace, sash, balcony } from './StreetFront.js';

const { lintel, cornice, precast, masonry, bronze, slate, recess, roofs, patina, awnings, stone } = FRONTAGE;
const podium = 5.55, eaves = 12.95, sills = [6.23, 9.81, 13.39];
const setback = 1.72;

// Run the cornice around the whole plan, with an open centre above
// the felt. The two ledges cast a shadow over the pale brick head.
function crown(mass, bricks, decks, outline, base, height) {
  around(mass, outline(0), ({ point, length }) => {
    brickFace(bricks, point(0), point(length), height - 0.65, masonry[3], base + 0.16, { rise: base });
  });
  mass.block(outline(0), { base, top: height - 0.31, tone: precast, roof: roofs[1] });
  mass.block(outline(0.14), { base, top: base + 0.16, tone: lintel, soffit: true });
  mass.loft(outline(0), outline(0.31), height - 0.65, height - 0.39, lintel);
  const inside = outline(-0.29).reverse();
  mass.block(outline(0.31), { base: height - 0.39, top: height - 0.12, tone: cornice,
    holes: [inside], edges: false });
  mass.block(outline(0.37), { base: height - 0.12, top: height, tone: slate,
    holes: [inside], soffit: true, edges: false });
  roofSheets(decks, outline(-0.24), height - 0.27, 0, 0.88);
}

// Low clipped crowns below the window sills. Keep the edging and
// foliage inside the recess at the stoops and in the narrow strip
// between the corner drum and the surveyed walk on Boush.
function sillBed(mass, f, l, r, back, depth) {
  const front = back + depth;
  mass.block(f.rect(l, r, front, back), { top: 0.07, tone: cornice, roof: bronze, edges: false });
  const count = Math.round((r - l) / 0.74), pitch = (r - l) / count;
  for (let j = 0; j < count; j++) {
    const x = l + (j + 0.5) * pitch;
    const h = depth * (0.9 + 0.12 * Math.cos(5 * x));
    const crown = (u, d, size, n) => Array.from({ length: n }, (_, i) => {
      const a = i * Math.PI * 2 / n + x;
      return f.point(x + pitch * (u + Math.cos(a) * size), back + depth * (d + size * Math.sin(a)));
    });
    mass.loft(crown(0, 0.5, 0.34, 10), crown(0, 0.5, 0.47, 10), 0.07, h * 0.54, leafTints[4]);
    mass.loft(crown(0, 0.5, 0.47, 10), crown(0, 0.5, 0.28, 10), h * 0.54, h * 0.89, leafTints[0], { cap: true });
    // Overlap smaller shoots on the sunlit side of each crown.
    for (let k = 0; k < 7; k++) {
      const u = 0.34 * Math.cos(k * 2.4), d = 0.56 + 0.25 * Math.sin(k * 2.4);
      const y = h * (0.75 + 0.16 * Math.sin(x + 3 * k));
      mass.loft(crown(u, d, 0.18, 6), crown(u, d, 0.095, 6), y - h * 0.28, y, leafTints[k % 4], { cap: true });
    }
  }
}

// A broad buff-brick drum turns the corner onto Freemason. Carry the
// chamfered cap around the five window walls and back over the link.
function lantern(mass, bricks, glass, ring, decks) {
  const octagon = [...ring.slice(6, 12), [-278.1, 289.4], [-281.7, 292.9]];
  const outline = d => octagon.map(([x, z]) => [x + d * (x + 284) / 6, z + d * (z - 287) / 6]);
  mass.block(octagon, { top: 16.19, tone: masonry[3] });
  crown(mass, bricks, decks, outline, 16.19, 18.21);
  around(mass, octagon, (wall, i) => {
    const { length: w, point, panel, band } = wall;
    brickFace(bricks, point(0), point(w), 16.19, masonry[3]);
    if (i > 4) return;
    if (i === 1 || i === 2) {
      for (const l of [0.3, w - 1.16]) sillBed(mass, wall, l, l + 0.86, 0.185, 0.82);
    }
    for (const [k, y] of [0.63, ...sills].entries()) {
      const head = k ? y + 2.25 : 5.24;
      // The broad corner light has four panes. The narrower returns
      // have three, with a deep white panel over the ground floor.
      const panes = i === 1 ? 4 : 3;
      lights(glass, wall, 0.45, w - 0.45, y, head, panes, lintel, i + k);
      const rail = k ? y + 0.72 : 2.21;
      panel(0.45, w - 0.45, rail, rail + 0.1, lintel, 0.094);
      if (!k) {
        band(0.45, w - 0.45, 3.02, 3.56, 0.14, lintel);
        band(0.41, w - 0.41, 3.02, 3.1, 0.2, precast);
        band(0.41, w - 0.41, 3.5, 3.59, 0.2, precast);
        panel(0.45, w - 0.45, 4.32, 4.4, lintel, 0.096);
        panel(0.45, w - 0.45, 1.32, 1.42, lintel, 0.094);
      }
      band(0.39, w - 0.39, y - 0.12, y, 0.16, precast);
    }
  });
}

// White oriels project from full-depth brick pavilions. Return the
// glazing on the cheeks so the bays read from both street approaches.
function pavilion(mass, bricks, glass, f, a, b, decks) {
  const { band, point, rect } = f;
  const x = (a + b) / 2;
  const outline = d => rect(a - d, b + d, 0.26 + d, -11.74 - d);
  band(a, b, podium, eaves, 0.26, masonry[0], -0.32);
  mass.block(outline(0), { base: eaves, top: 16.52, tone: masonry[0] });
  brickFace(bricks, point(a, 0.26), point(b, 0.26), 16.06, masonry[0], podium);
  band(a, b, 16.06, 16.52, 0.29, precast, 0.23);
  for (const y of [9.15, 12.73]) band(a, b, y, y + 0.12, 0.31, stone, 0.25);
  crown(mass, bricks, decks, outline, 16.52, 18.04);
  // Turn the top floor around College Place above the lower arches.
  if (a === 0) {
    const end = face(mass, point(a, -11.74), point(a, 0.26));
    brickFace(bricks, end.point(0), end.point(end.length), 16.52, masonry[0], eaves, { rise: eaves });
    for (const t of [2.3, 6.18, 10.06]) sash(glass, end, t, 2.08, sills[2], 15.7, 2);
  }
  const bay = rect(x - 2.28, x + 2.28, 1.22, 0.24);
  mass.block(bay, { base: podium - 0.25, top: 17.53, tone: lintel, soffit: true, edges: false });
  band(x - 2.42, x + 2.42, 17.53, 17.76, 1.41, precast, 0.22);
  band(x - 2.48, x + 2.48, 17.76, 17.87, 1.47, slate, 0.22);
  around(mass, bay, (side, i) => {
    if (i === 2) return;
    const end = side.length;
    for (const [k, y] of sills.entries()) {
      lights(glass, side, 0.15, end - 0.15, y - 0.24, y + 2.35, i ? 1 : 4, lintel, k + i);
      side.panel(0.15, end - 0.15, y + 0.74, y + 0.83, lintel, 0.09);
      side.band(0, end, y - 0.4, y - 0.24, 0.14, precast);
      side.band(0, end, y + 2.35, y + 2.51, 0.11, lintel);
    }
  });
  for (const side of [-1, 1]) {
    const centre = x + side * ((b - a) / 4 + 1.14);
    for (const [i, y] of sills.entries()) {
      for (const d of [-0.67, 0.67]) sash(glass, f, centre + d, 1.09, y, y + 2.31, i + 2, 0.26);
      band(centre - 1.33, centre + 1.33, y - 0.14, y, 0.44, precast, 0.25);
    }
  }
}

// Fold the copper back to a flat deck. Each projecting gable has two
// roof pitches running into the slope and a recessed pair of lights.
function mansard(mass, bricks, glass, f, a, b, decks, depth = 11.74) {
  const { band, point, rect } = f;
  const top = 16.55, pitch = 3.18, n = Math.round((b - a) / 5.4);
  brickFace(bricks, point(a), point(b), eaves, masonry[0], podium, { rise: podium });
  mass.loft(rect(a, b, 0.48, -pitch), rect(a, b, -pitch + 0.1, -pitch), eaves, top, patina, { cap: true });
  const attic = rect(a, b, -pitch, -depth);
  mass.block(attic, { base: eaves, top, tone: masonry[0], roof: roofs[1] });
  roofSheets(decks, attic, top + 0.036, 0, 0.97);
  band(a, b, top, top + 0.15, -pitch + 0.22, slate, -pitch - 0.14);
  band(a, b, eaves - 0.24, eaves, 0.56, lintel, -0.1);
  // Standing seams climb with the roof, interrupted at each window.
  const width = (b - a) / n;
  for (let j = 0; j < n; j++) {
    const x = a + (j + 0.5) * width;
    for (const y of sills.slice(0, 2)) {
      sash(glass, f, x, 2.35, y, y + 2.23, j + 2);
      band(x - 1.31, x + 1.31, y - 0.14, y, 0.22, precast);
    }
    for (const sign of [-1, 1]) {
      const count = Math.max(1, Math.round((width / 2 - 1.27) / 0.53));
      for (let k = 0; k < count; k++) {
        const t = x + sign * (width / 2 - (k + 0.5) * (width / 2 - 1.27) / count);
        const seam = d => rect(t - 0.025, t + 0.025, d + 0.081, d - 0.01);
        mass.loft(seam(0.48), seam(-pitch + 0.1), eaves, top, FRONTAGE.silver);
      }
    }
    band(x - 1.24, x + 1.24, eaves, 15.71, 0.39, patina, -2.44);
    const window = face(mass, point(x - 1.08, 0.39), point(x + 1.08, 0.39));
    lights(glass, window, 0, 2.16, 13.22, 15.55, 2, lintel, j);
    window.band(0, 2.16, 14.06, 14.17, 0.16, lintel);
    window.band(-0.08, 2.24, 13.09, 13.22, 0.19, lintel);
    const ridge = r => rect(x - r, x + r, 0.51, -pitch);
    mass.loft(ridge(1.25), ridge(0.04), 15.71, 16.77, lintel, { cap: true });
    for (const sign of [-1, 1]) {
      const fold = u => rect(x + sign * u - 0.085, x + sign * u + 0.085, 0.73, -pitch - 0.04);
      mass.loft(fold(1.46), fold(0), 15.62, 16.94, patina, { cap: true, soffit: true });
    }
  }
}

// A segmental head, open all the way through at Madison Mews and
// shallow at the pedestrian vestibule beside the corner tower.
function arch(mass, f, a, b, spring, crown, back) {
  const mid = (a + b) / 2, half = (b - a) / 2;
  for (const side of [-1, 1]) {
    const course = angle => {
      const edge = mid + side * half * Math.cos(angle);
      const outer = mid + side * (half + 0.025);
      return f.rect(Math.min(edge, outer), Math.max(edge, outer), 0.125, back);
    };
    const height = angle => spring + (crown - spring) * Math.sin(angle);
    const step = Math.PI / 24;
    for (let j = 0; j < 12; j++) {
      const u = j * step, v = (j + 1) * step;
      mass.loft(course(u), course(v), height(u), height(v), precast);
    }
  }
  f.band(a, b, crown, podium, 0.13, precast, back);
}

// Five stone treads climb into the recess. The open side of each
// small stoop gets a rake rail, the wider entrance has a pair.
// Measure every post from the nosing so none lands on the walk.
function flight(mass, { band, rect }, l, r, rails) {
  const rise = 0.18, run = 0.27, foot = -0.055;
  for (let i = 0; i < 5; i++) {
    const d = foot - i * run, y = (i + 1) * rise;
    band(l, r, i * rise, y, d, FRONTAGE.roofs[1], -setback);
    band(l, r, y - 0.035, y, d + 0.022, FRONTAGE.silver, d);
  }
  for (const x of rails) {
    const post = (d, w) => rect(x - w, x + w, d + w, d - w);
    const start = foot - 0.06, end = start - 4 * run;
    for (const h of [0.3, 1.05]) {
      const w = h > 1 ? 0.032 : 0.019;
      mass.loft(post(start, w), post(end, w), h, h + 4 * rise, FRONTAGE.tires, { cap: true, soffit: true });
    }
    for (let i = 0; i <= 8; i++) {
      const d = start - i * run / 2, y = rise * i / 2;
      const endPost = i === 0 || i === 8, w = endPost ? 0.03 : 0.013;
      band(x - w, x + w, y + (endPost ? 0.16 : 0.3), y + 1.06, d + w, FRONTAGE.tires, d - w);
    }
  }
}

// The entry beside the corner drum has a white barrel soffit and a
// warm half-round light above a separate rectangular transom. Seat
// both in the existing recess, leaving the Mews drive independent.
function vestibule(mass, bricks, glass, f, gate) {
  const left = gate + 0.68, right = gate + 3.62;
  const { point } = f;
  const spring = 3.78, radius = (right - left) / 2;
  arch(mass, f, left, right, spring, spring + radius, -setback);
  for (const x of [gate, right]) {
    f.band(x, x + 0.68, 0, podium, 0.13, masonry[3], -setback);
    brickFace(bricks, point(x, 0.13), point(x + 0.68, 0.13), podium, masonry[3], 0, { offset: x });
    const a = x === gate ? point(left, 0.13) : point(right, -setback);
    const b = x === gate ? point(left, -setback) : point(right, 0.13);
    brickFace(bricks, a, b, spring, masonry[3], 0, { scale: 1 });
    for (const y of [0.57, 1.59, 2.61, 3.63]) {
      f.band(x - 0.022, x + 0.702, y, y + 0.06, 0.158, stone, -setback);
      if (x === gate) f.band(x - 0.5, x - 0.022, y, y + 0.06, 0.072, stone, -setback);
    }
  }
  flight(mass, f, left, right, [left + 0.09, right - 0.09]);
  const entry = face(mass, point(left, -setback), point(right, -setback));
  const { band, panel, length: w } = entry;
  band(0, w, 0.9, spring, 0.046, lintel);
  panel(0.08, w - 0.08, 3.08, 3.43, FRONTAGE.shop, 0.067, precast);
  for (const sign of [-1, 1]) {
    const door = radius + sign * 0.49, side = radius + sign * 1.21;
    band(door - 0.48, door + 0.48, 0.91, 3.03, 0.104, lintel);
    glass.panel(entry.point(door - 0.316), entry.point(door + 0.316), 1.19, 2.88, recess, 0.13, FRONTAGE.shop);
    panel(side - 0.17, side + 0.17, 1.11, 3.43, bronze, 0.07, FRONTAGE.shop);
    for (const y of [1.69, 3.01]) band(side - 0.18, side + 0.18, y, y + 0.065, 0.098, lintel);
    const pull = radius + sign * 0.116;
    for (const y of [1.74, 2.04]) band(pull - 0.02, pull + 0.02, y, y + 0.04, 0.2, bronze, 0.1);
    band(pull - 0.021, pull + 0.021, 1.74, 2.08, 0.225, bronze, 0.19);
  }
  // Nest the two arched glazing bars and warm panes on a common
  // centre. Horizontal cuts keep the trim continuous at the crown.
  for (const [r, depth, tone] of [[radius, 0.07, lintel], [radius - 0.08, 0.084, FRONTAGE.wainwrightBrick],
    [1.01, 0.1, lintel], [0.93, 0.113, FRONTAGE.wainwrightBrick]]) {
    const cut = angle => {
      const half = Math.max(0.002, r * Math.cos(angle));
      return entry.rect(radius - half, radius + half, depth, 0.01);
    };
    for (let i = 0; i < 14; i++) {
      const a = i * Math.PI / 28, b = (i + 1) * Math.PI / 28;
      mass.loft(cut(a), cut(b), spring + r * Math.sin(a), spring + r * Math.sin(b), tone);
    }
  }
  band(0, w, spring - 0.07, spring + 0.045, 0.156, lintel);
  for (let i = 1; i < 4; i++) {
    const a = i * Math.PI / 4, r = radius - 0.04;
    bar(mass, entry, radius, spring, radius + r * Math.cos(a), spring + r * Math.sin(a), 0.074, 0.15, lintel);
  }
}

// Paired stoops share the same stone pier. All risers and landings
// stay behind the building line, inside the depth of the arcade.
function stoops(mass, bricks, glass, f, a, b) {
  const { band, rect, panel, point } = f;
  const count = Math.round((b - a) / 6);
  const pitch = (b - a) / count;
  band(a, b, 4.87, podium, 0.04, stone, -setback);
  brickFace(bricks, point(a, 0.04), point(b, 0.04), podium, masonry[3], 4.87, { rise: 4.87, offset: a });
  for (let j = 0; j < count; j++) {
    const l = a + j * pitch + 0.49, r = a + (j + 1) * pitch - 0.49;
    const left = j % 2 === 0;
    const door = left ? l + 0.73 : r - 0.73;
    const u = left ? l + 1.46 : l, v = left ? r : r - 1.46;
    for (const [start, end] of [[l - 0.49, l], [r, r + 0.49]]) {
      band(start, end, 0, 4.87, 0.04, stone, -setback);
      brickFace(bricks, point(start, 0.04), point(end, 0.04), 4.87, masonry[3], 0, { offset: start });
    }
    band(u, v, 0, 4.87, -0.51, precast, -setback);
    sillBed(mass, f, u + 0.065, v - 0.065, -0.51, 0.5);
    const bay = face(mass, point(u, -0.51), point(v, -0.51));
    lights(glass, bay, 0.16, bay.length - 0.16, 1.01, 3.28, 3, lintel, j + 1);
    lights(glass, bay, 0.16, bay.length - 0.16, 3.74, 4.82, 3, lintel, j);
    band(u + 0.16, v - 0.16, 1.91, 2, -0.39, lintel, -0.51);
    band(u + 0.12, v - 0.12, 0.69, 1.01, -0.41, lintel, -0.51);
    band(u + 0.09, v - 0.09, 0.63, 0.71, -0.35, precast, -0.51);
    panel(door - 0.61, door + 0.61, 0.88, 3.41, bronze, -setback + 0.05);
    panel(door - 0.42, door + 0.42, 1.34, 3.12, recess, -setback + 0.08, cornice);
    flight(mass, f, door - 0.73, door + 0.73, [door + (left ? 0.64 : -0.64)]);
    mass.loft(rect(l, r, 0.33, -1.71), rect(l, r, -0.45, -1.71), 3.45, 3.71, awnings[0], { cap: true, soffit: true });
    band(l, r, 3.33, 3.45, 0.33, awnings[0], 0.21);
    // Return the running bond from each pier into the shaded bay.
    for (const [x, d, back] of [[l, 0.04, left ? -setback : -0.51], [r, left ? -0.51 : -setback, 0.04]]) {
      brickFace(bricks, point(x, d), point(x, back), 4.87, masonry[3], 0, { offset: x });
    }
  }
}

export function condominiums(mass, bricks, { ring }, glass, decks) {
  // Work north along Boush. Split the podium around the mapped drive,
  // then carry the residential floors continuously over the opening.
  const f = face(mass, ring[1], ring[4]);
  const { point, band, length } = f;
  const station = z => length * (ring[1][1] - z) / (ring[1][1] - ring[4][1]);
  const a = station(MEWS.south), b = station(MEWS.north);
  const south = [ring[0], point(0, -setback), point(a, -setback), [-275.69, MEWS.south], ring[17]];
  const north = [point(b, -setback), point(length, -setback), ...ring.slice(5, 7), ...ring.slice(11, 16), [-276.31, MEWS.north]];
  for (const base of [north, south]) mass.block(base, { top: podium, tone: stone });
  const upper = [...ring.slice(0, 7), ...ring.slice(11)];
  mass.block(upper, { base: podium, top: eaves, tone: masonry[0], roof: roofs[1], soffit: true });
  lantern(mass, bricks, glass, ring, decks);

  const gate = length - 4.3;
  stoops(mass, bricks, glass, f, 0, a - 1);
  stoops(mass, bricks, glass, f, b + 1, gate);
  for (const [l, r] of [[a - 1, a], [b, b + 1]]) {
    band(l, r, 0, podium, 0.13, precast, -setback);
  }
  arch(mass, f, a, b, 3.87, 5.27, -14);
  vestibule(mass, bricks, glass, f, gate);
  for (const d of [-1.6, -5.2, -8.8, -12.4]) band(a + 2.9, b - 2.9, 5.04, 5.31, d, lintel, d - 0.21);
  band(0, length, podium, podium + 0.19, 0.39, precast, -0.12);

  // Tie the attic rooms together with the continuous court elevation.
  const court = face(mass, point(length - 0.26, -11.74), point(0.32, -11.74));
  brickFace(bricks, court.point(0), court.point(court.length), 16.27, masonry[0], eaves);
  for (let x = 2.7; x < court.length - 1; x += 5.4) sash(glass, court, x, 1.94, 13.47, 15.7, 2);
  court.band(0, court.length, 16.28, 16.52, 0.24, precast, -0.43);
  const ends = [0, 12.9, 25, a - 1, b + 1, 61, 75, 87, 99, 113, length];
  for (let i = 1; i < ends.length; i++) {
    const build = i % 2 ? pavilion : mansard;
    build(mass, bricks, glass, f, ends[i - 1], ends[i], decks);
  }
  // The shorter link over the lobby continues the copper roof to the tower.
  const link = face(mass, ring[5], ring[6]);
  mansard(mass, bricks, glass, link, 0, link.length, decks, 5.85);
  balcony(link, link.length / 2, 3.45, podium, 1.14);
  lights(glass, link, 0.46, link.length - 0.46, 0.28, 4.94, 4, lintel, 3);
  link.panel(0.46, link.length - 0.46, 3.24, 3.37, lintel, 0.09);

  // Carry the buff courses into the passage. Keep its wall faces
  // behind the granite kerbs on both sides of the covered walks.
  for (const [p, q] of [[point(a, -setback), [-275.69, MEWS.south]],
    [[-276.31, MEWS.north], point(b, -setback)]]) {
    brickFace(bricks, p, q, 3.87, masonry[3], 0, { scale: 3 });
    const side = face(mass, p, q);
    side.band(0, side.length, 0, 0.44, 0.08, cornice);
    side.band(0, side.length, 3.63, 3.86, 0.09, lintel);
  }
  // Return along College Place and the garage court.
  around(mass, ring, (wall, i) => {
    if (![0, 4, 12, 15, 16, 17].includes(i)) return;
    const w = wall.length, n = Math.max(1, Math.round(w / 4.6));
    if (i === 0 || i === 4) {
      brickFace(bricks, wall.point(0), wall.point(w), podium, masonry[3], 0, { scale: 3 });
      wall.band(0, w, 0, 0.44, 0.11, cornice);
      wall.band(0, w, podium - 0.13, podium + 0.19, 0.19, precast);
    }
    brickFace(bricks, wall.point(0), wall.point(w), eaves, masonry[0], podium, { rise: podium });
    wall.band(0, w, eaves - 0.17, eaves + 0.19, 0.25, lintel, -0.26);
    for (let j = 0; j < n; j++) {
      const x = (j + 0.5) * w / n;
      for (const y of sills.slice(0, 2)) sash(glass, wall, x, 2.12, y, y + 2.29, j + i);
      if (i === 17 || i === 12 || (i === 0 && j < n - 1)) {
        sash(glass, wall, x, 2.34, 1.23, 4.32, j);
        wall.band(x - 1.29, x + 1.29, 1.09, 1.23, 0.18, precast);
      }
    }
  });
}
