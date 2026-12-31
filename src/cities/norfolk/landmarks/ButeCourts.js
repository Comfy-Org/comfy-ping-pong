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

// The survey includes the parsonage and its two flanking courts in
// the same outline as the church. The west porch has four pairs of
// columns, a balcony and one dormer in the slope above the centre.
function parsonage(mass, glass, f, top) {
  const { length: w, band, panel, rect } = f;
  const mid = w / 2;
  const roof = d => rect(-d, w + d, d, -10.68 - d);
  mass.loft(roof(0.24), roof(-1.62), top, top + 2.47, t.slate, { cap: true });
  mass.block(roof(-1.5), { base: top + 2.43, top: top + 2.62, tone: t.bronze, edges: false });
  band(-0.18, w + 0.18, top - 0.19, top + 0.06, 0.32, t.cornice);
  band(mid - 1, mid + 1, top, top + 1.67, 0.072, t.precast, -1.27);
  sash(glass, f, mid, 1.24, top + 0.19, top + 1.55, 0, 0.09);
  mass.loft(rect(mid - 1.12, mid + 1.12, 0.24, -1.47), rect(mid - 0.02, mid + 0.02, 0.24, -1.47),
    top + 1.67, top + 2.33, t.lintel, { soffit: true });
  for (const sign of [-1, 1]) bar(mass, f, mid, top + 2.33, mid + sign * 1.16, top + 1.64, 0.12, 0.32, t.slate);
  for (let j = 0; j < 4; j++) {
    const x = (j + 0.5) * w / 4;
    sash(glass, f, x, 1.19, 4.72, 7.16, j);
    if (j === 0 || j === 3) sash(glass, f, x, 1.29, 1.24, 3.42, j);
  }
  lights(glass, f, mid - 1.09, mid + 1.09, 0.73, 3.5, 2, t.bronze);
  doors(f, mid, 1.09, t.bronze, 3.09);
  band(0, w, 0, 0.72, 1.96, t.masonry[2]);
  for (let j = 0; j < 4; j++) band(mid - 1.38, mid + 1.38, 0, 0.18 * (4 - j), 2.13 + j * 0.29, t.cornice, 1.94);
  band(-0.1, w + 0.1, 3.78, 4.11, 2.12, t.lintel);
  band(-0.16, w + 0.16, 4.11, 4.19, 2.17, t.slate);
  for (let i = 0; i < 4; i++) {
    const x = 0.52 + i * (w - 1.04) / 3;
    band(x - 0.41, x + 0.41, 0.72, 1.41, 1.94, t.masonry[0], 1.35);
    for (const sign of [-1, 1]) {
      const u = x + sign * 0.18;
      band(u - 0.108, u + 0.108, 1.41, 3.78, 1.81, t.lintel, 1.59);
      for (const y of [1.39, 3.62]) band(u - 0.155, u + 0.155, y, y + 0.16, 1.87, t.precast, 1.53);
    }
    band(x - 0.07, x + 0.07, 4.19, 5.07, 1.88, t.bronze, 1.72);
  }
  band(0.38, w - 0.38, 5, 5.08, 1.9, t.bronze, 1.69);
  for (let j = 0; j < 41; j++) {
    const u = 0.52 + j * (w - 1.04) / 40;
    panel(u - 0.023, u + 0.023, 4.18, 5, t.bronze, 1.83);
  }
}

// The low wing wraps behind the nave. The lane turns tightly at
// the west corner, so set the lower brickwork back below the sill
// course on both runs while retaining the survey line at the roof.
export function buteAnnex({ mass, brick }, { glass, decks }, ring, rear) {
  const top = 8.14, base = 2.72;
  const outline = [...ring.slice(0, 11), rear, ...ring.slice(20)];
  const lane = edgeFrame(ring[21], ring[22]), west = edgeFrame(ring[22], ring[23]);
  const grade = [...outline.slice(0, 13), lane.point(0, -0.84), lane.point(lane.length - 0.68, -0.84),
    west.point(west.length, -0.68), ...outline.slice(16)];
  mass.block(grade, { top: base, tone: t.masonry[0], edges: false });
  mass.block(outline, { base, top, tone: t.masonry[0], roof: t.roofs[1], edges: false, soffit: true });
  roofSheets(decks, outline, top + 0.024, 13);
  airBank(mass, face(mass, ring[22], ring[23]), 9, 6, top + 0.024, 2);
  around(mass, outline, (wall, i) => {
    if (i === 10 || i === 11) return;
    const { length: w, band, point } = wall;
    if (i >= 12 && i <= 15) {
      brickFace(brick, grade[i], grade[i + 1], base, t.masonry[0]);
      brickFace(brick, point(0), point(w), top, t.masonry[0], base);
    } else brickFace(brick, point(0), point(w), top, i === 3 ? t.paint[3] : t.masonry[0]);
    if (i === 3) return parsonage(mass, glass, wall, top);
    if (i >= 12 && i <= 14) {
      // Sills and ventilation grilles stay above the recessed base.
      const n = Math.round(w / 4.5);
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
      band(0, w, top - 0.18, top + 0.2, 0.13, t.slate, -0.26);
      return;
    }
    band(0, w, top - 0.21, top + 0.17, 0.12, t.cornice, -0.25);
    band(0, w, top + 0.17, top + 0.26, 0.18, t.slate, -0.32);
    if (i !== 4 && i !== 2) buteCourt(mass, glass, wall, i);
    else for (let j = 0; j < 3; j++) {
      const x = (j + 0.5) * w / 3;
      for (const y of [1.24, 4.72]) sash(glass, wall, x, 1.19, y, y + 2.18, j);
    }
  });
}
