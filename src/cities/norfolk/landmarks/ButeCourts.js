import { PlaneGeometry } from 'three';
import { FRONTAGE as t } from '../materials.js';
import { airBank } from './EastRoofs.js';
import { roofSheets } from './parts.js';
import { courtWindow } from './EastWorkshop.js';
import { edgeFrame } from './Frontage.js';
import { pairedSills } from './MarinerShops.js';
import { bar, doors } from './NorthTrim.js';
import { around, brickFace, face, lights, sash } from './StreetFront.js';

// Follow each recessed doorway out to the near edge of the Bute
// sidewalk. Lay the through walk last so it cuts the slight skew.
const courts = new Map([[1, [0, 3, 2.12]], [7, [4, 13, 2.84]]]);
export function buteApproaches(brick, pave, ring, walk) {
  const [a, b] = walk;
  const street = edgeFrame(a, b);
  const station = ([x, z]) => ((x - a[0]) * (b[0] - a[0]) + (z - a[1]) * (b[1] - a[1])) / street.length;
  // The church steps nearly reach the back of the flags. Return
  // the brick apron right up to the tower bases. The parsonage
  // stands farther back, with a short concrete approach of its own.
  const front = edgeFrame(ring[3], ring[4]);
  const foot = front.point(front.length / 2, 2.66);
  pave([foot, street.point(station(foot), 1)], 2.83);
  for (const i of [3, 13]) {
    const l = ring[i], r = ring[i + 1];
    brick.shape([l, r, street.point(station(r), 1), street.point(station(l), 1)]);
  }
  for (const [door, [first, last, width]] of courts) {
    const wall = edgeFrame(ring[door], ring[door + 1]);
    const start = wall.point(wall.length / 2, 0.04);
    const centre = station(start);
    pave([start, street.point(centre, 0.92)], width);
    // Square off at the street's brick strip. Taper the western
    // apron to the side of its path where the porch ends early.
    const end = door === 1 ? centre + width / 2 : station(ring[first]);
    brick.shape([...ring.slice(first, last + 1), street.point(station(ring[last]), 2.28), street.point(end, 2.28)]);
  }
}

// The two courts narrow at the back. Centre the doors on the actual
// recessed wall and suspend the shade from its jambs, clear of the walk.
function courtDoors(mass, glass, f, x, frame) {
  const { band, panel, rect } = f;
  const l = x - 1.39, r = x + 1.39;
  lights(glass, f, x - 0.91, x + 0.91, 0.06, 2.43, 2, frame);
  doors(f, x, 0.91, frame);
  lights(glass, f, l, r, 2.47, 3.62, 4, frame);
  band(l, r, 2.42, 2.53, 0.163, frame);
  for (const s of [-1, 1]) {
    const u = x + s * 1.15;
    lights(glass, f, u - 0.24, u + 0.24, 0.48, 2.45, 1, frame);
    band(u - 0.24, u + 0.24, 0.39, 0.51, 0.175, t.precast);
    const post = x + s * 1.47;
    band(post - 0.097, post + 0.097, 0.03, 3.68, 0.19, t.precast);
    band(post - 0.063, post + 0.063, 1.74, 2.36, 0.268, frame, 0.17);
    panel(post - 0.044, post + 0.044, 1.81, 2.29, t.shop, 0.276, t.lintel);
    const rod = d => rect(u - 0.025, u + 0.025, d, d - 0.067);
    mass.loft(rod(1.29), rod(0.14), 3.01, 3.77, t.slate);
  }
  band(l - 0.21, r + 0.21, 3.63, 3.84, 0.217, t.lintel);
  band(l - 0.18, r + 0.18, 2.84, 3.02, 1.36, frame);
  band(l - 0.18, r + 0.18, 2.97, 3.04, 1.388, t.silver, 1.301);
}

// Carry the paired upper sashes and the soldier courses into both
// recesses. The short offsets only take the storey band.
function buteCourt(mass, glass, f, i) {
  const { length: w, band } = f;
  band(0, w, 3.99, 4.21, 0.23, t.lintel);
  band(0, w, 7.33, 7.59, 0.21, t.cornice);
  if (w < 1) return;
  const n = Math.max(1, Math.round(w / 5.9)), pitch = w / n;
  for (let j = 0; j < n; j++) {
    const x = (j + 0.5) * pitch;
    if (courts.has(i)) courtDoors(mass, glass, f, x, i === 1 ? t.patina : t.slate);
    else courtWindow(glass, f, x, pitch, i + j, true);
    if (pitch < 3) {
      sash(glass, f, x, 1.19, 4.92, 6.89, i);
      band(x - 0.71, x + 0.71, 4.78, 4.92, 0.2, t.precast);
      band(x - 0.71, x + 0.71, 6.9, 7.1, 0.17, t.lintel);
    } else {
      pairedSills(f, x, pitch, 4.92, false);
      for (const s of [-1, 1]) sash(glass, f, x + s * pitch * 0.206, pitch * 0.264, 4.92, 6.89, i + j);
    }
  }
}

// The oblique DHR exterior view shows the shingle courses turning
// the hips, a dormer on the court side and a second one over Bute.
// Measure the texture along each slope so it meets at the corners.
export function shingleSlope(shingles, a, b, c, d, base, top) {
  const sheet = new PlaneGeometry();
  const { position, uv } = sheet.attributes;
  const dx = b[0] - a[0], dz = b[1] - a[1], w = Math.hypot(dx, dz);
  for (const [j, [x, z]] of [c, d, a, b].entries()) {
    const run = ((x - a[0]) * dz - (z - a[1]) * dx) / w;
    position.setXYZ(j, x, j < 2 ? top : base, z);
    uv.setXY(j, ((x - a[0]) * dx + (z - a[1]) * dz) / w / 4, j < 2 ? Math.hypot(run, top - base) / 2 : 0);
  }
  sheet.setIndex([0, 1, 2, 2, 1, 3]);
  sheet.computeVertexNormals();
  shingles.add(sheet);
}

function dormer(mass, glass, shingles, f, x, base) {
  const { rect, point, band } = f;
  const eave = base + 1.98, ridge = base + 2.66;
  band(x - 0.91, x + 0.91, base + 0.32, eave, -0.19, t.cornice, -1.8);
  sash(glass, f, x, 1.22, base + 0.63, eave - 0.13, 1, -0.19);
  band(x - 0.76, x + 0.76, base + 0.5, base + 0.62, 0.01, t.lintel, -0.39);
  const gable = r => rect(x - r, x + r, 0.052, -2.04);
  mass.loft(gable(1.12), gable(0.02), eave, ridge + 0.03, t.precast, { soffit: true, cap: true });
  for (const s of [-1, 1]) {
    const edge = x + s * 1.14, a = s < 0 ? -2.14 : 0.13, b = s < 0 ? 0.13 : -2.14;
    shingleSlope(shingles, point(edge, a), point(edge, b), point(x, a), point(x, b), eave + 0.02, ridge + 0.08);
    bar(mass, f, x, ridge + 0.04, edge, eave - 0.02, 0.132, 0.14, t.lintel);
    band(edge - 0.07, edge + 0.07, eave - 0.13, eave + 0.01, 0.13, t.cornice, -1.57);
  }
}

function mansard(mass, glass, shingles, f, top) {
  const { length: w, rect } = f;
  const rim = d => rect(-d, w + d, d, -10.68 - d);
  const foot = rim(0.39), cap = rim(-1.92);
  mass.loft(rim(0.34), rim(-1.97), top, top + 2.45, t.slate, { soffit: true, cap: true });
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    shingleSlope(shingles, foot[i], foot[j], cap[i], cap[j], top + 0.02, top + 2.5);
  }
  mass.block(rim(-1.84), { base: top + 2.46, top: top + 2.6, tone: t.bronze, edges: false });
  mass.block(rim(-1.91), { base: top + 2.6, top: top + 2.69, tone: t.paint[3], roof: t.roofs[1], edges: false });
  dormer(mass, glass, shingles, f, w / 2, top);
  dormer(mass, glass, shingles, face(mass, f.point(0, -10.68), f.point(0)), 5.34, top);
}

// The house stands between two narrow courts. Set the backing wall
// inside the survey line and return the brick around each opening.
function houseWall(mass, brick, glass, wall, i, top) {
  const { length: w, band, point } = wall;
  const front = i === 3, count = front ? 4 : 3;
  function pier(l, r, low, high) {
    band(l, r, low, high, 0, t.paint[3], -0.31);
    brickFace(brick, point(l), point(r), high, t.paint[3], low, { offset: l, rise: low });
  }
  function opening(l, r, sill, head, seed, entry) {
    const x = (l + r) / 2;
    if (entry) {
      lights(glass, face(mass, point(0, -0.26), point(w, -0.26)), l, r, 2.98, head, 3, t.bronze);
      for (const sign of [-1, 1]) {
        const u = x + sign * 0.52;
        band(u - 0.51, u + 0.51, sill, 3.02, -0.124, t.bronze, -0.29);
        band(u - 0.39, u + 0.39, 0.9, 1.39, -0.09, t.masonry[2], -0.13);
        const handle = x + sign * 0.13;
        band(handle - 0.023, handle + 0.023, 1.55, 2.04, -0.018, t.silver, -0.13);
      }
    } else sash(glass, wall, x, r - l - 0.14, sill, head, seed, -0.26);
    band(l - 0.07, r + 0.07, sill - 0.11, sill, 0.136, t.precast, -0.28);
    band(l - 0.04, r + 0.04, head, head + 0.13, 0.074, t.lintel, -0.28);
  }
  for (const upper of [false, true]) {
    const low = upper ? 4.04 : 0, high = upper ? top : 4.04;
    let start = 0;
    for (let j = 0; j < count; j++) {
      const entry = front && !upper && j === 1;
      if (front && !upper && j === 2) continue;
      const x = entry ? w / 2 : (j + 0.5) * w / count;
      const half = entry ? 1.06 : 0.614;
      const sill = upper ? (front && j === 1 ? 4.21 : 4.93) : (entry ? 0.73 : 1.26);
      const head = upper ? 7.43 : 3.48;
      pier(start, x - half, low, high);
      pier(x - half, x + half, low, sill);
      pier(x - half, x + half, head, high);
      opening(x - half, x + half, sill, head, j, entry);
      start = x + half;
    }
    pier(start, w, low, high);
  }
  // Alternating lengths of projecting brick wrap the front corners.
  for (const end of front ? [0, w] : [i === 2 ? w : 0]) {
    for (let j = 0; j < 15; j++) {
      const width = j % 2 ? 0.49 : 0.31, y = 0.37 + j * 0.49;
      band(end ? w - width : -0.068, end ? w + 0.068 : width, y, y + 0.445, 0.068, t.masonry[2]);
    }
  }
  band(-0.14, w + 0.14, top - 0.5, top - 0.39, 0.145, t.cornice);
  band(-0.24, w + 0.24, top - 0.39, top - 0.13, 0.24, t.precast);
  band(-0.37, w + 0.37, top - 0.13, top + 0.018, 0.37, t.lintel);
}

// Leave the centre open over the approach flags. The lower rails
// span just the two outer pairs of plinths.
function portico(mass, brick, { length: w, band, point, panel, rect }) {
  const mid = w / 2;
  band(0, w, 0, 0.72, 1.96, t.masonry[2]);
  brickFace(brick, point(0, 1.96), point(w, 1.96), 0.72, t.masonry[2]);
  for (let j = 0; j < 4; j++) {
    const height = 0.18 * (4 - j), d = 2.13 + j * 0.29;
    band(mid - 1.38, mid + 1.38, 0, height, d, t.cornice, d - 0.29);
    band(mid - 1.39, mid + 1.39, height - 0.052, height, d + 0.035, t.precast, d);
  }
  for (const sign of [-1, 1]) {
    const x = mid + sign * 1.51;
    const cheek = d => rect(x - 0.12, x + 0.12, d, 1.94);
    mass.block(cheek(3.02), { top: 0.31, tone: t.masonry[2], edges: false });
    mass.loft(cheek(3.02), cheek(1.96), 0.31, 0.83, t.masonry[2], { cap: true });
    const coping = d => rect(x - 0.15, x + 0.15, d, d - 0.19);
    mass.loft(coping(3.07), coping(2.01), 0.33, 0.87, t.lintel, { cap: true, soffit: true });
  }
  band(-0.1, w + 0.1, 3.78, 4.01, 2.12, t.lintel);
  band(-0.16, w + 0.16, 4.11, 4.19, 2.17, t.slate);
  band(-0.18, w + 0.18, 4.01, 4.11, 2.2, t.precast);
  band(0, w, 3.78, 3.86, 2.16, t.cornice, 2.09);
  const pitch = (w - 1.04) / 3;
  for (const l of [0.52, 0.52 + 2 * pitch]) {
    const r = l + pitch;
    for (const y of [0.84, 1.56]) band(l, r, y, y + 0.078, 1.81, t.bronze, 1.67);
    for (let j = 0; j < 11; j++) {
      const u = l + 0.49 + (r - l - 0.98) * j / 10;
      panel(u - 0.027, u + 0.027, 0.91, 1.57, t.bronze, 1.76);
    }
  }
  for (let i = 0; i < 4; i++) {
    const x = 0.52 + i * pitch;
    band(x - 0.41, x + 0.41, 0.72, 1.34, 1.94, t.masonry[0], 1.35);
    band(x - 0.45, x + 0.45, 1.34, 1.41, 1.98, t.precast, 1.31);
    for (const sign of [-1, 1]) {
      const u = x + sign * 0.18;
      band(u - 0.108, u + 0.108, 1.41, 3.78, 1.81, t.lintel, 1.59);
      for (const y of [1.39, 3.62]) band(u - 0.155, u + 0.155, y, y + 0.16, 1.87, t.precast, 1.53);
    }
    band(x - 0.07, x + 0.07, 4.19, 5.07, 1.88, t.bronze, 1.72);
    if (i === 0 || i === 3) {
      const end = face(mass, point(x, 0), point(x, 1.8));
      end.band(0, 1.8, 5, 5.08, 0.09, t.bronze, -0.09);
      for (let j = 1; j < 9; j++) {
        const u = 0.2 * j;
        end.band(u - 0.024, u + 0.024, 4.19, 5, 0.024, t.bronze, -0.024);
      }
    }
  }
  band(0.38, w - 0.38, 5, 5.08, 1.9, t.bronze, 1.69);
  for (let j = 0; j < 41; j++) {
    const u = 0.52 + j * (w - 1.04) / 40;
    panel(u - 0.023, u + 0.023, 4.18, 5, t.bronze, 1.83);
  }
}

// Pair the end bays of each long elevation beneath higher copings.
// The lane passes under the projection, so the piers stop at the soffit.
function laneParapet(brick, { band, length: w, point }, base, top, count) {
  const span = 2 * w / count;
  band(0, w, base, base + 0.1, 0.17, t.cornice);
  band(0, w, 4.08, 4.26, 0.12, t.lintel);
  band(0, w, 7.55, 7.74, 0.16, t.cornice);
  for (const x of [0.29, span, w - span, w - 0.29]) {
    band(x - 0.29, x + 0.29, base, top + 0.67, 0.27, t.masonry[2], -0.28);
    brickFace(brick, point(x - 0.29, 0.27), point(x + 0.29, 0.27), top + 0.67,
      t.masonry[2], base, { rise: base });
    band(x - 0.34, x + 0.34, top + 0.67, top + 0.81, 0.34, t.precast, -0.34);
  }
  for (const [l, r, rise] of [[0, span, 0.71], [span, w - span, 0.12], [w - span, w, 0.71]]) {
    band(l, r, top - 0.14, top + rise, 0.08, t.masonry[0], -0.34);
    brickFace(brick, point(l, 0.08), point(r, 0.08), top + rise, t.masonry[0], top - 0.14);
    band(l, r, top + rise, top + rise + 0.09, 0.16, t.slate, -0.41);
  }
}

// The low wing wraps behind the nave. The lane turns tightly at
// the west corner, so set the lower brickwork back below the sill
// course on both runs while retaining the survey line at the roof.
export function buteAnnex({ mass, brick }, { glass, decks, shingles }, ring, rear) {
  const top = 8.14, base = 2.72;
  const outline = [...ring.slice(0, 11), rear, ...ring.slice(20)];
  const lane = edgeFrame(ring[21], ring[22]), west = edgeFrame(ring[22], ring[23]);
  const grade = [...outline.slice(0, 13), lane.point(0, -0.84), lane.point(lane.length - 0.68, -0.84),
    west.point(west.length, -0.68), ...outline.slice(16)];
  const house = face(mass, ring[3], ring[4]);
  const left = edgeFrame(ring[2], ring[3]), right = edgeFrame(ring[4], ring[5]);
  // Both storeys share the recessed backing. Leave the lane cut and
  // the roof outline independent of the three new window walls.
  const backing = wall => [...wall.slice(0, 2), left.point(0, -0.28), house.point(0.28, -0.28),
    house.point(house.length - 0.28, -0.28), right.point(right.length, -0.28), ...wall.slice(6)];
  mass.block(backing(grade), { top: base, tone: t.masonry[0], edges: false });
  mass.block(backing(outline), { base, top, tone: t.masonry[0], roof: t.roofs[1], edges: false, soffit: true });
  roofSheets(decks, outline, top + 0.024, 13);
  airBank(mass, face(mass, ring[22], ring[23]), 9, 6, top + 0.024, 2);
  around(mass, outline, (wall, i) => {
    if (i === 10 || i === 11) return;
    const { length: w, band, point } = wall;
    if (i >= 2 && i <= 4) {
      houseWall(mass, brick, glass, wall, i, top);
      if (i === 3) {
        mansard(mass, glass, shingles, wall, top);
        portico(mass, brick, wall);
      }
      return;
    }
    if (i >= 12 && i <= 15) {
      brickFace(brick, grade[i], grade[i + 1], base, t.masonry[0]);
      brickFace(brick, point(0), point(w), top, t.masonry[0], base);
    } else brickFace(brick, point(0), point(w), top, t.masonry[0]);
    if (i >= 12 && i <= 14) {
      // Sills and ventilation grilles stay above the recessed base.
      const n = Math.round(w / 4.5);
      if (i === 12) band(0, w, top - 0.18, top + 0.2, 0.13, t.slate, -0.26);
      else laneParapet(brick, wall, base, top, n);
      for (let j = 0; j < n; j++) {
        const x = (j + 0.5) * w / n;
        sash(glass, wall, x, 1.39, 4.88, 6.91, j);
        band(x - 0.84, x + 0.84, 4.74, 4.88, 0.16, t.precast);
        wall.panel(x - 0.66, x + 0.66, 2.82, 3.87, t.recess, 0.052);
        for (let k = 0; k < 5; k++) {
          const y = 2.9 + k * 0.19;
          wall.panel(x - 0.61, x + 0.61, y, y + 0.062, t.cornice, 0.069);
        }
      }
      return;
    }
    band(0, w, top - 0.21, top + 0.17, 0.12, t.cornice, -0.25);
    band(0, w, top + 0.17, top + 0.26, 0.18, t.slate, -0.32);
    buteCourt(mass, glass, wall, i);
  });
}
