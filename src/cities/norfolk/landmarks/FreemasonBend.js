import { PlaneGeometry } from 'three';
import { FRONTAGE } from '../materials.js';
import { edgeFrame } from './Frontage.js';
import { brickPanel } from './parts.js';
import { around, brickBlock, face, sash } from './StreetFront.js';

const { masonry, lintel, cornice, slate, bronze, precast, lancet, sky } = FRONTAGE;
const eaves = 6.98;

function lights(glass, f, x, sill, seed, height = 1.92) {
  const head = sill + height;
  sash(glass, f, x, 1.14, sill, head, seed);
  f.band(x - 0.72, x + 0.72, sill - 0.14, sill - 0.06, 0.16, precast);
  f.band(x - 0.68, x + 0.68, head + 0.08, head + 0.24, 0.12, masonry[1]);
  for (const dx of [-0.17, 0.17]) f.panel(x + dx, x + dx + 0.028, sill, head, lintel, 0.12);
}

// Both ends of the pitched roof are visible around the bend. Cut
// the brick sheet at the rake, keeping the mortar courses horizontal.
function gable(mass, bricks, glass, f, centre, width, rise, tone) {
  const half = width / 2;
  const { rect, point } = f;
  mass.loft(rect(centre - half, centre + half, 0, -0.26),
    rect(centre - 0.01, centre + 0.01, 0, -0.26), eaves, eaves + rise, tone);
  if (bricks) {
    const wall = brickPanel(width, rise, tone);
    const { position, uv } = wall.attributes;
    position.setX(0, 0);
    uv.setX(0, uv.getX(1) / 2);
    wall.setIndex([0, 2, 3]);
    const [x, z] = point(centre, 0.018);
    const [u, v] = point(centre + 1, 0.018);
    bricks.add(wall, x, eaves + rise / 2, z, Math.atan2(v - z, x - u));
  } else {
    for (let y = 0; y < rise; y += 0.19) {
      const span = half * (1 - (y + 0.19) / rise);
      if (span > 0) f.panel(centre - span, centre + span, eaves + y, eaves + y + 0.18, tone, 0.015, FRONTAGE.officeGlass[0]);
    }
  }
  lights(glass, f, centre, eaves + 0.34, 1, 1.21);
  for (const side of [-1, 1]) {
    const bar = t => rect(t - 0.16, t + 0.16, 0.44, -0.14);
    mass.loft(bar(centre + side * (half + 0.12)), bar(centre), eaves - 0.18,
      eaves + rise + 0.07, lintel, { cap: true, soffit: true });
  }
}

// Two continuous shingled planes over each wing. Run the ridge of
// the projecting bays back into the main slope, above the porches.
function pitch(mass, shingles, f, centre, width, run, rise) {
  const half = width / 2 + 0.32;
  const front = 0.48, rear = -run;
  const base = eaves - 0.07, high = eaves + rise + 0.24;
  const section = r => f.rect(centre - r, centre + r, -0.19, rear + 0.67);
  mass.loft(section(half), section(0.03), base - 0.16, high - 0.16, slate, { soffit: true, cap: true });
  for (const side of [-1, 1]) {
    const roof = new PlaneGeometry();
    const { position, uv } = roof.attributes;
    const x = centre + side * half;
    const [a, b] = side > 0 ? [front, rear] : [rear, front];
    for (const [i, [u, v]] of [f.point(centre, a), f.point(centre, b), f.point(x, a), f.point(x, b)].entries()) {
      position.setXYZ(i, u, i < 2 ? high : base, v);
      uv.setXY(i, uv.getX(i) * (front - rear) / 4, uv.getY(i) * Math.hypot(half, high - base) / 2.6);
    }
    roof.setIndex([0, 1, 2, 2, 1, 3]);
    roof.computeVertexNormals();
    shingles.add(roof);
    // Close the underside of the projecting rake at the street and rear.
    for (const d of [front, rear + 0.63]) {
      const trim = t => f.rect(t - 0.094, t + 0.094, d, d - 0.64);
      mass.loft(trim(x), trim(centre), base - 0.06, high - 0.06, cornice, { cap: true, soffit: true });
    }
    f.band(x - 0.07, x + 0.07, base - 0.28, base, front, lintel, rear);
  }
}

// Set the cheeks and ridges into the slope. The museum row has a
// deeper roof and a wider spacing between the middle two dormers.
function dormers(mass, glass, back, depth = 11.08, rise = 3.91, positions = [0.19, 0.5, 0.81]) {
  const { rect, band, length } = back;
  const slope = (rise + 0.31) / (depth / 2 + 0.32);
  const front = -0.92, base = eaves - 0.07 + (0.32 - front) * slope;
  const spring = base + 1.56, peak = spring + 0.82;
  const rear = front - (peak - base) / slope;
  for (const fraction of positions) {
    const x = length * fraction;
    const section = (half, d) => rect(x - half, x + half, d, rear);
    mass.block(section(0.93, front), { base: base - 0.13, top: spring, tone: lintel });
    mass.loft(section(0.93, front), section(0.025, front), spring, peak, lintel, { cap: true });
    const f = face(mass, back.point(x - 0.93, front), back.point(x + 0.93, front));
    sash(glass, f, 0.93, 1.08, base + 0.12, spring - 0.09, Math.round(x));
    band(x - 0.78, x + 0.78, base, base + 0.14, front + 0.14, cornice, front);
    for (const side of [-1, 1]) {
      const strip = t => rect(x + t - 0.096, x + t + 0.096, front + 0.21, rear - 0.1);
      mass.loft(strip(side * 1.12), strip(0), spring - 0.07, peak + 0.11,
        slate, { cap: true, soffit: true });
    }
  }
}

// Open galleries occupy the setbacks at the ends of the street wall.
// The door and sidelights stay behind the two railings.
function gallery(glass, f) {
  const { length: w, band, panel } = f;
  for (const floor of [0, 1]) {
    const y = 0.22 + floor * 3.24;
    band(0, w, y - 0.22, y, 1.93, cornice);
    panel(0.72, w - 0.72, y, y + 2.59, lintel, 0.06);
    for (let i = 0; i < 3; i++) {
      const a = 0.83 + (w - 1.57) * i / 3;
      glass.panel(f.point(a), f.point(a + (w - 1.87) / 3), y + 0.26, y + 2.48, lancet, 0.087, sky);
    }
    band(0, w, y + 0.93, y + 1.04, 1.83, lintel, 1.68);
    band(0, w, y + 0.11, y + 0.18, 1.8, lintel, 1.7);
    for (const a of [0.2, w - 0.26]) {
      band(a, a + 0.1, y + 0.93, y + 1.04, 1.72, lintel);
      for (let d = 0.08; d < 1.65; d += 0.18) band(a, a + 0.05, y, y + 0.93, d + 0.05, lintel, d);
    }
    for (let t = 0.28; t < w - 0.2; t += 0.18) {
      band(t, t + 0.048, y + 0.18, y + 0.93, 1.78, lintel, 1.72);
    }
  }
  for (const a of [0.12, w - 0.34]) band(a, a + 0.22, 0, eaves, 1.89, lintel, 1.62);
  band(0, w, eaves - 0.48, eaves, 2.03, lintel);
}

function porch(mass, f, x, lightDoor = false) {
  const { band, panel, rect } = f;
  band(x - 1.78, x + 1.78, 0, 0.16, 1.84, masonry[2]);
  band(x - 1.67, x + 1.67, 0.16, 0.31, 1.61, masonry[0]);
  band(x - 1.62, x + 1.62, 0.31, 0.4, 1.5, precast);
  panel(x - 1.09, x + 1.09, 0.4, 2.91, lightDoor ? lintel : bronze, 0.04);
  panel(x - 0.51, x + 0.51, 0.4, 2.54, lightDoor ? precast : lancet, 0.08, lightDoor ? lintel : slate);
  panel(x - 0.43, x + 0.43, 1.37, 2.45, slate, 0.1, sky);
  panel(x - 0.98, x + 0.98, 2.59, 2.84, slate, 0.1, sky);
  for (const s of [-1, 1]) {
    const a = x + s * 0.78, c = x + s * 1.33;
    panel(a - 0.15, a + 0.15, 0.72, 2.46, slate, 0.09, sky);
    band(c - 0.13, c + 0.13, 0.4, 3.01, 1.38, lintel, 1.12);
    for (const h of [0.4, 2.87]) band(c - 0.2, c + 0.2, h, h + 0.16, 1.45, precast, 1.05);
  }
  band(x - 1.66, x + 1.66, 3, 3.42, 1.58, lintel);
  mass.loft(rect(x - 1.79, x + 1.79, 1.71, 0), rect(x - 1.23, x + 1.23, 0.16, 0),
    3.42, 3.98, slate, { cap: true, soffit: true });
}

// The surveyed eave projects over the boulevard walk. Keep the wall,
// gallery and collision strips on the same line behind it.
export function bendFootprint({ id, ring }) {
  if (id !== 407402217) return ring;
  const end = edgeFrame(ring[3], ring[4]);
  return [...ring.slice(0, 3), end.point(0, -0.87), end.point(end.length, -0.87), ...ring.slice(5)];
}

// 515 and 525 East Freemason. Both have recessed end galleries, but
// the smaller house has just one wing and an offset entrance.
export function freemasonBend(mass, bricks, glass, shingles, building) {
  const ring = bendFootprint(building);
  const corner = building.id === 407402217;
  const tone = masonry[corner ? 0 : 1];
  const front = corner ? 0 : 4, rear = corner ? 4 : 0;
  brickBlock(mass, bricks, ring, eaves, tone);
  around(mass, ring, (f, i) => {
    const { length: w, band } = f;
    band(0, w, 0, 0.37, 0.09, masonry[2]);
    band(0, w, eaves - 0.34, eaves, 0.28, lintel, -0.13);
    if (i === 2 || (corner && i === 6)) return gallery(glass, f);
    if (i === front || w < 3) return;
    const n = Math.round(w / 3.38);
    for (let j = 0; j < n; j++) {
      const x = (j + 0.5) * w / n;
      for (const y of [0.84, 4.13]) lights(glass, f, x, y, i + j);
    }
  });
  const back = face(mass, ring[rear], ring[rear + 1]);
  const side = face(mass, back.point(0, -11.08), back.point(0));
  const far = face(mass, back.point(back.length), back.point(back.length, -11.08));
  pitch(mass, shingles, side, 5.54, 11.08, back.length + 0.48, 3.91);
  if (corner) dormers(mass, glass, back);
  for (const end of [side, far]) gable(mass, bricks, glass, end, 5.54, 11.08, 3.91, tone);

  const f = face(mass, ring[front], ring[front + 1]);
  const door = corner ? f.length / 2 : f.length - 2;
  porch(mass, f, door);
  for (const s of [-1, 1]) lights(glass, f, door + s * 0.76, 4.48, 3, 1.47);
  for (const x of corner ? [3.29, f.length - 3.29] : [3.52]) {
    const width = corner ? 6.58 : 7.04;
    pitch(mass, shingles, f, x, width, 8.02, 3.24);
    gable(mass, bricks, glass, f, x, width, 3.24, tone);
    for (const t of [-2.06, 0, 2.06]) {
      for (const y of [0.84, 4.13]) lights(glass, f, x + t, y, Math.round(x + t));
    }
  }
  f.band(door - 1.72, door + 1.72, eaves, eaves + 0.14, 0.23, cornice, -2.63);
  mass.loft(f.rect(door - 1.72, door + 1.72, 0.28, -2.45), f.rect(door - 1.72, door + 1.72, -2.83, -3),
    eaves + 0.14, eaves + 0.78, slate, { cap: true, soffit: true });
}

// East Freemason, from the museum towards the bend. The recessed
// gallery faces bracket each front. The blue house has two oriels
// and a narrower, inset doorway between them.
export const museumFronts = new Map([
  // left gallery, entrance edge, right gallery, rear, depth, ridge rise
  [407402079, [2, 4, 6, 0, 13.54, 4.51]],
  [407402111, [1, 3, 5, 7, 13.42, 4.21]],
  [407402129, [1, 9, 17, 19, 13.54, 4.37]],
]);

// Chamfer the mapped square projections, keeping the widest extent
// at the wall and the glass centres on the surveyed outer line.
function cantedBays(mass, glass, ring) {
  const outline = ring.slice();
  // Widen the reveal around the paired stair windows, keeping
  // the doorway centred on the path and behind the two bay fronts.
  const door = edgeFrame(ring[9], ring[10]);
  outline[8] = door.point(-0.51, 0.65);
  outline[9] = door.point(-0.51);
  outline[10] = door.point(door.length + 0.51);
  outline[11] = door.point(door.length + 0.51, 0.65);
  for (const i of [5, 13]) {
    const { point, length: w } = edgeFrame(ring[i], ring[i + 1]);
    outline[i] = point(0.88);
    outline[i + 1] = point(w - 0.88);
    for (let j = i - 1; j <= i + 1; j++) {
      const f = face(mass, outline[j], outline[j + 1]);
      const half = f.length / 2;
      f.band(0, f.length, 0.29, eaves - 0.21, 0.049, lintel, -0.15);
      for (const y of [0.72, 4.06]) {
        sash(glass, f, half, f.length - 0.23, y, y + 2.14, j, 0.052);
      }
      for (const y of [0.58, 2.96, 3.89, 6.32]) f.band(-0.05, f.length + 0.05, y, y + 0.12, 0.15, precast);
      f.panel(0.13, f.length - 0.13, 3.19, 3.78, cornice, 0.062);
      f.panel(0.18, f.length - 0.18, 3.24, 3.73, lintel, 0.077);
    }
  }
  return outline;
}

export function museumRow(mass, bricks, glass, shingles, { id, ring }) {
  const [west, entry, east, rear, depth, rise] = museumFronts.get(id);
  const blue = id === 407402129;
  const tone = blue ? FRONTAGE.paint[4] : masonry[id === 407402079 ? 1 : 0];
  const walls = blue ? cantedBays(mass, glass, ring) : ring;
  if (blue) mass.block(walls, { top: eaves, tone });
  else brickBlock(mass, bricks, walls, eaves, tone);
  around(mass, walls, (f, i) => {
    const { length: w, band } = f;
    band(0, w, 0, 0.31, 0.08, masonry[2]);
    band(0, w, eaves - 0.33, eaves, 0.21, lintel, -0.14);
    if (i === west || i === east) return gallery(glass, f);
    if (blue) {
      for (let y = 0.31; y < eaves - 0.33; y += 0.19) {
        f.panel(0, w, y, y + 0.18, tone, 0.015, FRONTAGE.officeGlass[0]);
      }
    }
    if (i > west && i < east) return;
    const n = i === rear ? 8 : 3;
    for (let j = 0; j < n; j++) {
      for (const y of [0.78, 4.14]) lights(glass, f, (j + 0.5) * w / n, y, i + j);
    }
  });

  const front = face(mass, ring[entry], ring[entry + 1]);
  const centre = front.length / 2;
  porch(mass, front, centre, blue);
  for (const sign of [-1, 1]) {
    const x = centre + sign * 0.79;
    sash(glass, front, x, 0.83, 4.32, 5.88, 3);
    if (blue) continue;
    for (const t of [0.19, 0.316, 0.44]) {
      const at = centre + sign * front.length * t;
      for (const y of [0.78, 4.14]) lights(glass, front, at, y, Math.round(at));
    }
  }

  // A single shingle ridge spans both open wings. Close the area
  // above the railings with a soffit and return the fascia at the ends.
  const back = face(mass, ring[rear], ring[(rear + 1) % ring.length]);
  const { point, length: w } = back;
  const street = face(mass, point(w, -depth), point(0, -depth));
  const side = face(mass, point(0, -depth), point(0));
  const end = face(mass, point(w), point(w, -depth));
  back.band(0, w, eaves - 0.19, eaves, 0.15, cornice, -depth);
  pitch(mass, shingles, side, depth / 2, depth, w + 0.48, rise);
  for (const wall of [side, end]) {
    gable(mass, blue ? null : bricks, glass, wall, depth / 2, depth, rise, tone);
  }
  dormers(mass, glass, street, depth, rise, [0.225, 0.361, 0.639, 0.775]);
  dormers(mass, glass, back, depth, rise);
}
