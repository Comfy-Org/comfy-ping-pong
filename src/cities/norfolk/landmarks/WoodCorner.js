import { FRONTAGE as t } from '../materials.js';
import { brickFace, face, lights } from './StreetFront.js';

// Origin Circle, Virginia Housing Kindred study, p. 143. The pale
// corner folds between two brick wings. Single return lights and
// wider paired windows meet behind a narrow strip of cladding.
function bay(mass, brick, glass, a, b, floor, base, top, index) {
  const wall = face(mass, a, b);
  const { point, length: w, band } = wall;
  const centre = index === 1 || index === 2;
  const masonry = !centre && floor < 3;
  const tone = masonry ? t.masonry[0] : t.lintel;
  const sill = base + (centre ? 0.4 : floor ? 0.75 : 0.98);
  const head = base + (floor ? 2.73 : 3.04);
  const single = index === 1 || w < 2;
  const left = centre ? 0.21 : (w - (single ? 1.03 : 2.07)) / 2, right = w - left;
  const depth = 0.15;

  // Carry the running bond across the four sides of the opening.
  // On the lighter panels, break the lap lines at the actual jambs.
  function fill(l, r, y, h) {
    band(l, r, y, h, 0, tone, -depth);
    if (masonry) {
      brickFace(brick, point(l), point(r), h, tone, y, { offset: l, rise: y });
    } else {
      for (let v = base + 0.236; v < h - 0.016; v += 0.236) {
        if (v > y) wall.panel(l, r, v, v + 0.016, t.cornice, 0.008);
      }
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

// Origin Circle's southeast stair turns the corner in a dark glazed
// strip. Intersect the two wall offsets at each change in projection
// so the metal spandrels and the projecting cap meet on the same mitre.
export function originStair({ mass, brick }, glass, east, south) {
  const w = 5.42;
  const a = east.point(east.length - w), b = south.point(w);
  const [x, z] = south.point(0);
  const [u, v] = east.point(east.length, 1), [p, q] = south.point(0, 1);
  const scale = 1 / (1 + (u - x) * (p - x) + (v - z) * (q - z));
  const join = d => [x + d * (u + p - 2 * x) * scale, z + d * (v + q - 2 * z) * scale];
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
