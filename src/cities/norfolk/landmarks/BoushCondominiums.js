import { FRONTAGE } from '../materials.js';
import { roofSheets } from './parts.js';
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
    for (const [k, y] of [0.43, ...sills].entries()) {
      const head = k ? y + 2.25 : 5.24;
      lights(glass, wall, 0.45, w - 0.45, y, head, 4, lintel, i + k);
      const rail = k ? y + 0.83 : 2.39;
      panel(0.45, w - 0.45, rail, rail + 0.1, lintel, 0.094);
      if (!k) {
        band(0.45, w - 0.45, 3.34, 3.61, 0.16, lintel);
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
