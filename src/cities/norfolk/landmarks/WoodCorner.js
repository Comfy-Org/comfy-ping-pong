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
  const tone = masonry ? t.stationBrick : t.lintel;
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
  brickFace(brick, point(0), point(start), 3.68, t.stationBrick, 0, { offset: -start });
  const levels = [0, 3.68, 7.06, 10.4, 14.38];
  for (let floor = 0; floor < 4; floor++) {
    const d = floor ? 0.62 : 0.18, fold = floor ? 0.56 : 0.37;
    const rim = outline(d, fold);
    const base = levels[floor], top = levels[floor + 1];
    const tone = floor === 3 ? t.lintel : t.stationBrick;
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
