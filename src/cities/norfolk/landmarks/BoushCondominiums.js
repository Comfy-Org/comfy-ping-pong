import { FRONTAGE } from '../materials.js';
import { MEWS } from '../plan.js';
import { face, around, lights, brickFace, sash, balcony } from './StreetFront.js';

const { lintel, cornice, precast, masonry, bronze, slate, recess, roofs, patina, awnings, stone } = FRONTAGE;
const podium = 5.55, eaves = 12.95, sills = [6.23, 9.81, 13.39];
const setback = 1.72;

// One flat-capped, buff brick lantern at West Freemason. Wrap the tall
// base lights and the three shorter window bands around all five facets.
function lantern(mass, bricks, glass, ring) {
  const octagon = [...ring.slice(6, 12), [-278.1, 289.4], [-281.7, 292.9]];
  const offset = d => octagon.map(([x, z]) => [x + d * (x + 284), z + d * (z - 287)]);
  mass.block(octagon, { top: 17.7, tone: masonry[3] });
  mass.block(offset(0.035), { base: 16.93, top: 17.69, tone: precast, soffit: true });
  mass.block(offset(0.075), { base: 17.69, top: 17.96, tone: slate, roof: roofs[1], soffit: true });
  around(mass, octagon, (wall, i) => {
    if (i > 4) return;
    const { length: w, point, panel, band } = wall;
    brickFace(bricks, point(0), point(w), 16.93, masonry[3]);
    const panes = i === 1 || i === 3 ? 4 : 3;
    for (const [k, y] of [0.43, ...sills].entries()) {
      const head = k ? y + 2.25 : 5.24;
      lights(glass, wall, 0.45, w - 0.45, y, head, panes, lintel, i + k);
      const rail = k ? y + 1.38 : 3.13;
      panel(0.45, w - 0.45, rail, rail + 0.1, lintel, 0.094);
      if (!k) panel(0.45, w - 0.45, 4.21, 4.3, lintel, 0.094);
      band(0.39, w - 0.39, y - 0.12, y, 0.16, precast);
    }
  });
}

// Square brick pavilions with a projecting white window stack. Its short
// glazed returns face up and down the street, above the recessed entries.
function pavilion(mass, bricks, glass, f, a, b) {
  const { band, point, rect } = f;
  const x = (a + b) / 2;
  band(a, b, podium, 17.21, 0.26, masonry[0], -6.4);
  brickFace(bricks, point(a, 0.26), point(b, 0.26), 16.31, masonry[0], podium);
  band(a, b, 16.31, 17.21, 0.35, precast, 0.25);
  band(a - 0.18, b + 0.18, 17.21, 17.46, 0.68, lintel, -6.53);
  band(a - 0.21, b + 0.21, 17.46, 17.56, 0.74, slate, -6.56);
  const bay = rect(x - 2, x + 2, 1.35, 0.24);
  mass.block(bay, { base: podium - 0.25, top: 16.38, tone: lintel, soffit: true, edges: false });
  around(mass, bay, (side, i) => {
    if (i === 2) return;
    for (const [k, y] of sills.entries()) {
      lights(glass, side, 0.14, side.length - 0.14, y - 0.24, y + 2.35, i ? 1 : 3, lintel, k + i);
      side.panel(0.14, side.length - 0.14, y + 1.46, y + 1.55, lintel, 0.09);
      side.panel(0, side.length, y - 0.48, y - 0.38, cornice, 0.06);
    }
  });
  for (const side of [-1, 1]) {
    const centre = x + side * ((b - a) / 4 + 1);
    for (const [i, y] of sills.entries()) {
      for (const d of [-0.67, 0.67]) sash(glass, f, centre + d, 1.09, y, y + 2.31, i + 2, 0.26);
    }
  }
}

// The low wings alternate with the taller bays. Each gable cuts back
// into the inclined copper roof to meet the rear roof deck.
function mansard(mass, bricks, glass, f, a, b, n = Math.round((b - a) / 5.4)) {
  const { band, point, rect } = f;
  brickFace(bricks, point(a), point(b), eaves, masonry[0], podium);
  mass.loft(rect(a, b, 0.36, -2.03), rect(a, b, -1.95, -2.03), eaves, 16.39, patina, { cap: true });
  mass.block(rect(a, b, -2.03, -5.85), { base: eaves, top: 16.39, tone: masonry[0], roof: roofs[1] });
  band(a, b, eaves - 0.23, eaves, 0.47, lintel, -0.1);
  for (let j = 0; j < n; j++) {
    const x = a + (j + 0.5) * (b - a) / n;
    for (const y of sills.slice(0, 2)) sash(glass, f, x, 2.35, y, y + 2.23, j + 2);
    band(x - 1.32, x + 1.32, eaves, 15.67, 0.26, FRONTAGE.silver, -1.91);
    sash(glass, f, x, 2.13, 13.31, 15.51, j, 0.26);
    const ridge = (width, depth) => rect(x - width, x + width, depth, -2.24);
    mass.loft(ridge(1.4, 0.38), ridge(0.04, 0.38), 15.67, 16.62, lintel, { cap: true });
    for (const side of [-1, 1]) {
      const tile = dx => rect(x + side * dx - 0.1, x + side * dx + 0.1, 0.47, -2.24);
      mass.loft(tile(1.51), tile(0), 15.58, 16.69, slate, { cap: true, soffit: true });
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

// Paired stoops share the same stone pier. All risers and landings
// stay behind the building line, inside the depth of the arcade.
function stoops(mass, glass, f, a, b) {
  const { band, rect, panel } = f;
  const count = Math.round((b - a) / 6);
  const pitch = (b - a) / count;
  band(a, b, 4.87, podium, 0.04, stone, -setback);
  for (let j = 0; j < count; j++) {
    const l = a + j * pitch + 0.49, r = a + (j + 1) * pitch - 0.49;
    const left = j % 2 === 0;
    const door = left ? l + 0.73 : r - 0.73;
    const u = left ? l + 1.46 : l, v = left ? r : r - 1.46;
    for (const [start, end] of [[l - 0.49, l], [r, r + 0.49]]) {
      band(start, end, 0, 4.87, 0.04, stone, -setback);
    }
    band(u, v, 0, 4.87, -0.51, precast, -setback);
    sash(glass, f, (u + v) / 2, v - u - 0.42, 1.21, 3.27, j + 1, -0.51);
    sash(glass, f, (u + v) / 2, v - u - 0.42, 3.75, 4.79, j, -0.51);
    panel(door - 0.61, door + 0.61, 0.88, 3.41, bronze, -setback + 0.05);
    panel(door - 0.42, door + 0.42, 1.34, 3.12, recess, -setback + 0.08, cornice);
    for (let s = 0; s < 5; s++) {
      band(door - 0.73, door + 0.73, 0, 0.18 * (s + 1), -0.02 - s * 0.27, cornice, -setback);
    }
    mass.loft(rect(l, r, 0.33, -1.71), rect(l, r, -0.45, -1.71), 3.45, 3.71, awnings[0], { cap: true, soffit: true });
    band(l, r, 3.33, 3.45, 0.33, awnings[0], 0.21);
  }
}

export function condominiums(mass, bricks, { ring }, glass) {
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
  lantern(mass, bricks, glass, ring);

  const gate = length - 4.3;
  stoops(mass, glass, f, 0, a - 1);
  stoops(mass, glass, f, b + 1, gate);
  for (const [l, r] of [[a - 1, a], [b, b + 1], [gate, gate + 0.68], [length - 0.68, length]]) {
    band(l, r, 0, podium, 0.13, precast, -setback);
  }
  arch(mass, f, a, b, 3.87, 5.27, -14);
  arch(mass, f, gate + 0.68, length - 0.68, 3.13, 4.58, -setback);
  for (const d of [-1.6, -5.2, -8.8, -12.4]) band(a + 2.9, b - 2.9, 5.04, 5.31, d, lintel, d - 0.21);
  const entry = face(mass, point(gate, -setback), point(length, -setback));
  lights(glass, entry, 0.74, 3.56, 0.12, 3.87, 4, lintel);
  entry.panel(0.74, 3.56, 2.82, 2.98, lintel, 0.11);
  band(0, length, podium, podium + 0.19, 0.39, precast, -0.12);

  // Set the rear part of the attic back from the garage court. It ties
  // the alternating roofs together without hiding their street silhouette.
  mass.block(f.rect(0.32, length - 0.26, -5.82, -11.74),
    { base: eaves, top: 16.27, tone: masonry[0], roof: roofs[1] });
  const court = face(mass, point(length - 0.26, -11.74), point(0.32, -11.74));
  brickFace(bricks, court.point(0), court.point(court.length), 16.27, masonry[0], eaves);
  for (let x = 2.7; x < court.length - 1; x += 5.4) sash(glass, court, x, 1.94, 13.47, 15.7, 2);
  court.band(0, court.length, 16.15, 16.39, 0.24, precast, -0.43);
  const ends = [0, 12.9, 25, a - 1, b + 1, 61, 75, 87, 99, 113, length];
  for (let i = 1; i < ends.length; i++) {
    const build = i % 2 ? pavilion : mansard;
    build(mass, bricks, glass, f, ends[i - 1], ends[i]);
  }
  // The shorter link over the lobby continues the copper roof to the tower.
  const link = face(mass, ring[5], ring[6]);
  mansard(mass, bricks, glass, link, 0, link.length, 1);
  balcony(link, link.length / 2, 3.45, podium, 1.14);
  lights(glass, link, 0.46, link.length - 0.46, 0.28, 4.94, 4, lintel, 3);
  link.panel(0.46, link.length - 0.46, 3.24, 3.37, lintel, 0.09);

  // Return along College Place and the garage court.
  around(mass, ring, (wall, i) => {
    if (![0, 4, 12, 15, 16, 17].includes(i)) return;
    const w = wall.length, n = Math.max(1, Math.round(w / 4.6));
    brickFace(bricks, wall.point(0), wall.point(w), eaves, masonry[0], podium);
    wall.band(0, w, eaves - 0.17, eaves + 0.19, 0.25, lintel, -0.26);
    for (let j = 0; j < n; j++) {
      const x = (j + 0.5) * w / n;
      for (const y of sills.slice(0, 2)) sash(glass, wall, x, 2.12, y, y + 2.29, j + i);
      if (i === 17 || i === 12 || (i === 0 && j < n - 1)) sash(glass, wall, x, 2.34, 1.23, 4.32, j);
    }
  });
}
