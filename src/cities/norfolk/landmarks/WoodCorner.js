import { FRONTAGE as t } from '../materials.js';
import { doors } from './NorthTrim.js';
import { balcony, brickFace, face, lights } from './StreetFront.js';

// Carry a single course spacing through the reveals and around corners.
export function laps(wall, l, r, base, low, high, skin = 0) {
  for (let v = base + 0.236; v < high - 0.016; v += 0.236) {
    if (v > low) wall.panel(l, r, v, v + 0.016, t.cornice, skin + 0.008);
  }
}

// Origin Circle, Virginia Housing Kindred study, p. 143. The pale
// corner folds between two brick wings. Single return lights and
// wider paired windows meet behind a narrow strip of cladding.
function bay(mass, brick, glass, a, b, floor, base, top, index, { finish, single, cuts } = {}) {
  const wall = face(mass, a, b);
  const { point, length: w, band } = wall;
  const centre = index === 1 || index === 2;
  const tone = finish ?? (!centre && floor < 3 ? t.masonry[0] : t.lintel);
  const masonry = tone !== t.lintel;
  const skin = cuts && !masonry ? 0.022 : 0;
  const sill = base + (centre ? 0.4 : floor ? 0.75 : 0.98);
  const head = base + (floor ? 2.73 : 3.04);
  single ??= index === 1 || w < 2;
  const left = centre ? 0.21 : (w - (single ? 1.03 : 2.07)) / 2, right = w - left;
  const depth = 0.15;
  if (cuts) cuts.push(point(left), point(left, -depth), point(right, -depth), point(right));

  // Carry the running bond across the four sides of the opening.
  // On the lighter panels, break the lap lines at the actual jambs.
  function fill(l, r, y, h) {
    band(l, r, y, h, skin, tone, -depth);
    if (masonry) {
      brickFace(brick, point(l), point(r), h, tone, y, { offset: l, rise: y });
    } else {
      laps(wall, l, r, base, y, h, skin);
    }
  }
  fill(0, w, base, sill);
  fill(0, left, sill, head);
  fill(right, w, sill, head);
  fill(0, w, head, top);

  const frame = face(mass, point(0, -depth), point(w, -depth));
  lights(glass, frame, left, right, sill, head, single ? 1 : 2, t.tires, floor + index);
  frame.band(left, right, head - 0.68, head - 0.61, 0.104, t.tires);
  for (const x of [left, right]) band(x - 0.04, x + 0.04, sill, head, 0.035, t.tires, -depth);
  band(left - 0.054, right + 0.054, head, head + 0.073, 0.04, t.tires, -depth);
  band(left - 0.085, right + 0.085, sill - 0.091, sill, 0.094, t.slate, -depth);
  if (!floor) band(0, w, 0.015, 0.29, 0.027, t.recess);
}

// The short, angled walls inside the play court carry the same
// pale siding as the street corner. Keep the first floor behind
// the projecting brick belt and the base on the garden line.
export function courtSiding({ mass, brick }, glass, { point, length, band }, soffit) {
  const cuts = [], count = Math.round(length / 4.4);
  const levels = [0, 3.73, 7.06, 10.39, 14.1];
  for (let i = 0; i < count; i++) {
    const l = length * i / count, r = length * (i + 1) / count;
    for (let floor = 0; floor < 4; floor++) {
      const d = floor ? 0.38 : 0;
      bay(mass, brick, glass, point(l, d), point(r, d), floor, levels[floor],
        floor ? levels[floor + 1] : soffit, 0, { finish: t.lintel, cuts: floor ? null : cuts });
    }
  }
  band(0, length, soffit, 3.73, 0.38, t.lintel);
  band(0, length, 3.63, 3.72, 0.49, t.precast);
  band(0, length, 13.87, 14.1, 0, t.lintel, -0.46);
  band(0, length, 14.1, 14.18, 0.65, t.lintel, -0.46);
  band(0, length, 14.18, 14.53, 0.67, t.slate, -0.48);
  band(0, length, 14.53, 14.62, 0.71, t.paint[0], -0.52);
  return cuts;
}

// The chamfer is a chord of the surveyed footprint. Keep its foot
// close to that chord, then step out to the adjoining upper walls.
// Close the two wedge-shaped gaps where their square ends meet.
export function woodCorner({ mass, brick }, glass, ring) {
  const wood = face(mass, ring[0], ring[1]);
  const { point, length: w } = face(mass, ring[1], ring[2]);
  const church = face(mass, ring[2], ring[3]);
  const outline = (d, fold) => [
    wood.point(wood.length, d), point(0, d), point(w * 0.34, d),
    point(w * 0.45, d + fold), point(w * 0.66, d), point(w, d), church.point(0, d),
    church.point(0, -1.28), wood.point(wood.length, -1.28),
  ];
  const slab = (rim, base, top, tone) =>
    mass.block(rim, { base, top, tone, soffit: true, edges: false });
  // Wood's walk runs right up to the west end. Keep the brick flush
  // there and start the single ground-floor light past the pinch point.
  const start = 2.6;
  brickFace(brick, point(0), point(start), 3.68, t.masonry[0], 0, { offset: -start });
  const levels = [0, 3.68, 7.06, 10.4, 14.38];
  for (let floor = 0; floor < 4; floor++) {
    const d = floor ? 0.62 : 0.18, fold = floor ? 0.56 : 0.37;
    const rim = outline(d, fold);
    const base = levels[floor], top = levels[floor + 1];
    const tone = floor === 3 ? t.lintel : t.masonry[0];
    // Tuck the backing just inside the reveals, clear of the glazing.
    const back = outline(d - 0.14, fold).slice(1, 6);
    if (!floor) {
      rim[1] = point(start, d);
      back[0] = point(start, d - 0.14);
    }
    slab([...back, point(w, -0.22), point(floor ? 0 : start, -0.22)], base, top, tone);
    // Return the cladding to the square ends of the two wings.
    if (floor) slab([rim[0], rim[1], ring[1]], base, top, tone);
    slab([rim[5], rim[6], ring[2]], base, top, tone);
    for (let j = 0; j < 4; j++) bay(mass, brick, glass, rim[j + 1], rim[j + 2], floor, base, top, j);
  }
  slab(outline(0.62, 0.56), 3.61, 3.68, t.slate);
  slab(outline(0.71, 0.55), 10.32, 10.4, t.slate);
  slab(outline(1.42, 0.42), 14.38, 14.55, t.tires);
  slab(outline(1.42, 0.42), 14.55, 14.62, t.roofs[2]);
}

function mitre(east, south) {
  const [x, z] = south.point(0);
  const [u, v] = east.point(east.length, 1), [p, q] = south.point(0, 1);
  const scale = 1 / (1 + (u - x) * (p - x) + (v - z) * (q - z));
  return d => [x + d * (u + p - 2 * x) * scale, z + d * (v + q - 2 * z) * scale];
}

// Origin Circle's southeast stair turns the corner in a dark glazed
// strip. Intersect the two wall offsets at each change in projection
// so the metal spandrels and the projecting cap meet on the same mitre.
export function originStair({ mass, brick }, glass, east, south) {
  const w = 5.42;
  const a = east.point(east.length - w), b = south.point(w);
  const [x, z] = south.point(0);
  const join = mitre(east, south);
  const turn = (d, base, top, tone, back = -0.24) => {
    const rim = [east.point(east.length - w, d), join(d), south.point(w, d),
      south.point(w, back), join(back), east.point(east.length - w, back)];
    mass.block(rim, { base, top, tone, edges: false, soffit: true });
  };
  turn(0.1, 0, 3.62, t.masonry[0]);
  turn(0.61, 3.62, 14.46, t.paint[0]);
  turn(0.72, 3.58, 3.72, t.lintel);
  turn(1.36, 14.46, 14.56, t.lintel, -1.16);
  turn(1.36, 14.56, 14.92, t.slate, -1.16);
  turn(1.4, 14.92, 15.01, t.paint[0], -1.2);

  const levels = [0, 3.73, 7.06, 10.39];
  const glazing = [[0.25, 0, 3.58, [0]], [0.88, 3.58, 14.46, [1, 2, 3]]];
  for (const first of [true, false]) {
    const wall = first ? face(mass, a, [x, z]) : face(mass, [x, z], b);
    const { point, band } = wall;
    const cx = first ? 1.79 : w - 1.79;
    brickFace(brick, point(0, 0.1), point(w, 0.1), 3.58, t.masonry[0]);
    for (const [i, y] of levels.entries()) {
      const depth = i ? 0.61 : 0.1;
      const window = face(mass, point(0, depth), point(w, depth));
      const sill = i ? y + 0.72 : 0.83;
      lights(glass, window, cx - 1.02, cx + 1.02, sill, y + 2.73, 2, t.tires, i);
      window.panel(cx - 1.02, cx + 1.02, y + 1.98, y + 2.06, t.tires, 0.086);
      window.band(cx - 1.1, cx + 1.1, sill - 0.09, sill, 0.116, t.silver);
      if (i) window.panel(0, w, y + 2.92, y + 2.95, t.cornice, 0.008);
    }

    // The foot of the stair sits behind the upper glazing, keeping
    // a continuous brick margin clear at the turn of the sidewalk.
    for (const [depth, base, top, floors] of glazing) {
      const lip = point(first ? w - 1.81 : 1.81, depth);
      const stair = first ? face(mass, lip, join(depth)) : face(mass, join(depth), lip);
      const span = stair.length;
      band(first ? w - 1.81 : 0, first ? w : 1.81, base, top, depth, t.slate);
      for (const i of floors) {
        const y = levels[i];
        const head = y + (i === 3 ? 3.46 : 2.97);
        lights(glass, stair, 0.11, span - 0.11, y + 0.28, head, 1, t.tires, i + 1);
        for (const h of [y + 1.02, head - 0.66]) stair.band(0.1, span - 0.1, h, h + 0.069, 0.11, t.tires);
      }
      for (const s of [0, span - 0.105]) stair.band(s, s + 0.105, base, top, 0.138, t.tires, -0.02);
    }
  }
  // Close the wedge behind the two glazed returns, below the cap.
  for (const [d, base, top] of glazing) {
    mass.block([east.point(east.length, d), join(d), south.point(0, d), [x, z]],
      { base, top, tone: t.slate, soffit: true, edges: false });
  }
  return { eastEnd: a, southStart: b, width: w };
}

// Wood and Posey share the corner's pale lap siding and red brick.
// Across the drive the buff brick continues past the top windows.
// Cut only the ground openings into the original footprint. Above
// them the masonry steps out over a continuous recessed backing.
export function originFronts(shops, glass, ring) {
  const { mass, brick } = shops;
  const red = t.masonry[0], buff = t.masonry[3], pale = t.lintel;
  const levels = [0, 3.68, 7.06, 10.4, 14.38];
  function front(a, b, groups) {
    const f = face(mass, a, b), cuts = [a];
    const { point, band } = f;
    let start = 0;
    for (const [end, finish, panes = [2]] of groups) {
      const stop = end || f.length;
      const pitch = (stop - start) / panes.length;
      if (finish === 'entry' || finish === 'porch') {
        shelteredBay(mass, glass, f, start, stop, finish === 'entry', cuts);
        start = stop;
        continue;
      }
      const drive = finish === 'drive';
      const tone = drive ? buff : finish;
      const depth = tone === pale ? 0.42 : 0.62;
      const eave = tone === red ? 1.42 : depth + 0.39;
      if (drive) serviceGate(shops, f, start, stop, cuts);
      band(start, stop, 3.68, 14.38, depth - 0.15, tone, -0.21);
      for (const [j, count] of panes.entries()) {
        const l = start + j * pitch, r = l + pitch;
        for (let floor = drive ? 1 : 0; floor < 4; floor++) {
          const d = floor ? depth : 0;
          const finish = floor === 3 && tone === red ? pale : tone;
          bay(mass, brick, glass, point(l, d), point(r, d), floor, levels[floor], levels[floor + 1],
            tone === pale && panes.length === 1 ? count : 0,
            { finish, single: count === 1, cuts: floor ? null : cuts });
        }
      }
      band(start, stop, 3.58, 3.68, depth + 0.025, t.slate, -0.18);
      if (tone === red) band(start, stop, 10.32, 10.4, depth + 0.055, t.slate);
      const cap = drive ? 14.94 : 14.38;
      if (drive) {
        band(start, stop, 14.38, cap, depth, tone, -0.21);
        brickFace(brick, point(start, depth), point(stop, depth), cap, tone, 14.38, { rise: 14.38 });
      }
      band(start, stop, 13.88, cap, -0.21, t.cornice, -1.28);
      band(start, stop, cap, cap + 0.17, eave, t.tires, -1.28);
      band(start, stop, cap + 0.17, cap + 0.24, eave, t.roofs[2], -1.28);
      start = stop;
    }
    return cuts;
  }

  // The intermediate survey node is the driveway axis. Run the
  // lintel across it, on the chord between the two outside piers.
  const posey = front(ring[1], ring[3], [
    [3.4, pale], [11.6, red, [1, 2]], [15.3, 'porch'], [23.4, pale, [2, 1]],
    [27, 'porch'], [34.7, buff, [1, 2]], [39.25, 'entry'], [43.75, buff],
    [50.7, 'drive', [2, 1]], [54.8, buff], [58.2, 'porch'], [0, pale],
  ]);
  const entrance = front(ring[3], ring[4], [[0, 'entry']]);
  const garden = front(ring[4], ring[5], [[0, red, [2, 1]]]);
  const gable = front(ring[5], ring[6], [[0, red, [1, 2]]]);
  const porch = front(ring[6], ring[7], [[0, 'porch']]);
  const turn = front(ring[7], ring[8], [[5.7, red, [2, 1]], [0, pale]]);
  const end = front(ring[8], ring[9], [[1.74, pale, [1]], [0, red]]);
  const wood = front(ring[9], ring[10], [[3.1, pale], [11.3, red, [1, 2]],
    [15, 'porch'], [23.2, pale, [2, 1]], [26.8, 'porch'], [0, pale]]);
  // The projecting walls leave three open corners above the plinth.
  // Wrap both the bond and the lap lines around the same mitres.
  for (const i of [5, 8, 9]) {
    const before = face(mass, ring[i - 1], ring[i]), after = face(mass, ring[i], ring[i + 1]);
    const joint = mitre(before, after);
    const wrap = (d, base, top, tone) => {
      const rim = [before.point(before.length, d), joint(d), after.point(0, d), ring[i]];
      mass.block(rim, { base, top, tone, soffit: true, edges: false });
      return rim;
    };
    const depth = i === 5 ? 0.62 : 0.42;
    wrap(depth + 0.025, 3.58, 3.68, t.slate);
    const rim = wrap(depth, 3.68, i === 5 ? 10.32 : 14.38, i === 5 ? red : pale);
    for (const j of [0, 1]) {
      if (i === 5) brickFace(brick, rim[j], rim[j + 1], 10.32, red, 3.68, { rise: 3.68 });
      const wall = face(mass, rim[j], rim[j + 1]);
      for (let floor = i === 5 ? 3 : 1; floor < 4; floor++) {
        laps(wall, 0, wall.length, levels[floor], levels[floor], levels[floor + 1]);
      }
    }
    if (i === 5) {
      wrap(depth + 0.055, 10.32, 10.4, t.slate);
      wrap(depth, 10.4, 14.38, pale);
    }
    const eave = i === 5 ? 1.42 : depth + 0.39;
    wrap(eave, 14.38, 14.55, t.tires);
    wrap(eave, 14.55, 14.62, t.roofs[2]);
  }
  return [ring[0], ...posey, ...entrance, ...garden, ...gable, ...porch,
    ...turn, ...end, ...wood, ...ring.slice(10)];
}

// The two entrance walks end under flat metal hoods. The balcony
// stacks have a deeper shadow line behind the pale dividing fins.
function shelteredBay(mass, glass, { point, band }, l, r, entry, cuts) {
  const left = l + 0.16, right = r - 0.16;
  const depth = entry ? 1.08 : 0.48;
  const back = face(mass, point(l, -depth), point(r, -depth));
  const w = r - l;
  cuts.push(point(left), point(left, -depth), point(right, -depth), point(right));
  for (const edge of [l, right]) band(edge, edge + 0.16, 0, 13.91, 0.039, t.lintel, -depth);
  for (const edge of [left, right - 0.045]) band(edge, edge + 0.045, 0, 13.91, 0.035, t.cornice, -depth);
  band(left, right, 0, 0.036, 0.06, t.precast, -depth);
  lights(glass, back, 0.16, w - 0.16, 0.023, 3.08, entry ? 4 : 3, t.tires);
  back.band(0.16, w - 0.16, 2.4, 2.49, 0.12, t.silver);
  if (entry) doors(back, w / 2, 1.02, t.silver);
  band(l, r, 3.08, 3.68, 0, t.recess, -depth);
  if (entry) {
    band(l, r, 3.12, 3.23, 2.03, t.lintel, -depth);
    band(l, r, 3.23, 3.48, 2.08, t.slate, -depth);
  }
  for (const [i, y] of [3.73, 7.06, 10.39].entries()) {
    const span = entry ? w - 0.58 : 2.12;
    lights(glass, back, (w - span) / 2, (w + span) / 2, y + 0.1, y + 2.72, entry ? 3 : 2, t.tires, i);
    back.band((w - span) / 2, (w + span) / 2, y + 2.09, y + 2.17, 0.104, t.slate);
    if (entry) {
      band(left, right, y + 2.72, y + 3.43, -0.36, t.slate, -depth);
    } else {
      balcony(back, w / 2, w - 0.46, y, 1.56);
      band(left, right, y - 0.19, y - 0.04, 1.23, t.slate, 1.16);
    }
  }
  if (!entry) for (const edge of [l, right]) band(edge, edge + 0.16, 3.54, 13.74, 1.23, t.lintel);
  band(l, r, 13.71, 14.04, entry ? 0.24 : 1.3, t.lintel, -1.24);
  band(l, r, 14.04, 14.23, entry ? 0.37 : 1.37, t.tires, -1.24);
}

// The mapped service spur ends under the buff wing. Keep the grille
// in shadow behind the lintel and the guides inside the jambs.
function serviceGate({ mass, brick }, { point, band }, l, r, cuts) {
  const depth = 3.26, a = l + 0.33, b = r - 0.33;
  cuts.push(point(a), point(a, -depth), point(b, -depth), point(b));
  for (const [u, v] of [[l, a], [b, r]]) {
    brickFace(brick, point(u), point(v), 3.09, t.masonry[3], 0, { offset: -v });
    band(u, v, 0, 0.38, 0.045, t.cornice);
  }
  band(a, b, 0, 0.045, 0.12, t.roofs[1], -depth);
  band(a, b, 2.95, 3.09, -0.07, t.tires, -depth);
  for (const x of [a + 1.4, b - 1.4]) band(x - 0.63, x + 0.63, 2.89, 2.95, -0.6, t.lintel, -0.81);
  band(l, r, 3.09, 3.68, 0.05, t.precast, -depth);
  const gate = face(mass, point(a, -depth), point(b, -depth));
  gate.panel(0, b - a, 0.04, 2.95, t.tires, 0.04);
  for (let y = 0.14; y < 2.95; y += 0.23) gate.panel(0, b - a, y, y + 0.042, t.slate, 0.065);
  for (const x of [0.25, (b - a) / 2, b - a - 0.25]) gate.band(x - 0.044, x + 0.044, 0.04, 2.95, 0.135, t.recess);
  for (const u of [a, b - 0.14]) {
    band(u, u + 0.14, 0.016, 3.09, -0.09, t.slate, -depth);
    band(u, u + 0.14, 0.016, 0.92, -0.14, t.shop, -0.34);
  }
}
