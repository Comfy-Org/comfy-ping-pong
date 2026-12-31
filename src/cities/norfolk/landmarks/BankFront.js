import { FRONTAGE } from '../materials.js';
import { around, brickFace, face } from './StreetFront.js';
import { gableBrick, gableRakes, rainLeader, shingleHip, shingleRoof } from './FreemasonJoinery.js';

const { masonry, brick, lintel, cornice, precast, bronze, slate, recess, silver } = FRONTAGE;
export const bankFrontId = 407402064;
const eave = 7.42, tone = masonry[0];
// Opening counts follow the mapped corners, starting at the north
// shoulder. The narrow returns between the steps are solid brick.
const bays = [1, 0, 3, 0, 1, 0, 1, 3, 5, 3, 1, 0];

// The aerial shows an uninterrupted ridge parallel to Bank with brick
// gables at the two drives. A lower hip covers the three projecting
// faces together, leaving a strip of the main slope at either end.
function bankRoof(mass, bricks, shingles, ring) {
  const north = face(mass, ring[9], ring[10]);
  const south = face(mass, ring[7], ring[8]);
  const run = face(mass, ring[8], ring[9]).length;
  const mid = north.length / 2, radius = mid + 0.3, peak = eave + 3.66;
  const section = r => north.rect(mid - r, mid + r, 0.03, -run - 0.03);
  mass.loft(section(radius), section(0.024), eave - 0.1, peak - 0.1, tone, { cap: true });
  shingleRoof(shingles, north, mid, radius, 0.24, -run - 0.24, eave, peak);
  north.band(mid - 0.104, mid + 0.104, peak - 0.054, peak + 0.042, 0.25, slate, -run - 0.25);
  for (const end of [north, south]) {
    gableBrick(bricks, end, mid, mid, eave - 0.2, peak - eave + 0.1, tone, 0.035);
    const rake = gableRakes(mass, end, mid, radius, eave - 0.19, peak - 0.19);
    rake(0, 0.13, 0.21, -0.09, cornice);
    rake(0.13, 0.2, 0.26, -0.09, slate);
    end.band(mid - 0.44, mid + 0.44, eave + 0.69, eave + 1.71, 0.079, precast);
    end.panel(mid - 0.36, mid + 0.36, eave + 0.78, eave + 1.62, recess, 0.085);
    for (let j = 0; j < 7; j++) {
      const y = eave + 0.83 + j * 0.116;
      end.band(mid - 0.36, mid + 0.36, y, y + 0.041, 0.114, slate, 0.08);
    }
  }

  const front = face(mass, ring[2], ring[3]), x = front.length / 2;
  const foot = front.rect(x - 6.31, x + 6.31, 0.37, -7.52);
  const ridge = front.rect(x - 0.095, x + 0.095, -5.91, -6.89);
  mass.block(foot, { base: eave - 0.24, top: eave - 0.04, tone: cornice, soffit: true, edges: false });
  mass.loft(foot, ridge, eave - 0.04, peak - 0.57, slate, { cap: true });
  shingleHip(shingles, foot, ridge, eave, peak - 0.53);
  // Cap the two diagonal hips, stopping where they meet the short ridge.
  for (let i = 0; i < 2; i++) {
    const hip = face(mass, foot[i], ridge[i]);
    const cap = t => hip.rect(t - 0.16, t + 0.06, 0.095, -0.095);
    mass.loft(cap(0), cap(hip.length), eave, peak - 0.51, slate, { cap: true });
  }
  front.band(x - 0.11, x + 0.11, peak - 0.57, peak - 0.46, -5.87, slate, -6.94);
  front.band(x - 6.35, x + 6.35, eave - 0.16, eave + 0.02, 0.43, slate, 0.29);
  // Low capped vents on the rear slope, flashed into the shingle courses.
  for (const [t, d] of [[3.83, 3.52], [5.12, 4.23], [6.48, 3.76], [14.55, 4.36]]) {
    const y = eave + (peak - eave) * (d + 0.3) / radius;
    const box = r => north.rect(d - r, d + r, -t + r, -t - r);
    mass.loft(box(0.26), box(0.14), y - 0.18, y + 0.12, slate, { cap: true });
    mass.block(box(0.135), { base: y + 0.12, top: y + 0.31, tone: silver, edges: false });
    mass.block(box(0.19), { base: y + 0.31, top: y + 0.38, tone: lintel, edges: false });
  }
}

// The jambs are cut into the footprint. Return the brickwork above
// and below each opening, keeping the courses in register across it.
function opening(mass, glass, f, x, half, sill, head, door, seed, rear) {
  const { band, rect, point } = f;
  const l = x - half, r = x + half;
  const frame = face(mass, point(l, -0.204), point(r, -0.204));
  const width = r - l;
  frame.panel(0, width, sill, head, bronze, 0.012);
  glass.panel(frame.point(0.076), frame.point(width - 0.076), sill + 0.1, head - 0.08,
    FRONTAGE.windows[seed % 3], 0.032, FRONTAGE.sky);
  for (const t of [l, r - 0.075]) band(t, t + 0.075, sill, head, -0.095, bronze, -0.204);
  if (door) {
    band(l, r, sill, 0.31, -0.088, bronze, -0.21);
    band(l, r, 2.29, 2.39, -0.094, bronze, -0.21);
    band(x - 0.043, x + 0.043, sill, 2.29, -0.09, bronze, -0.21);
    for (const sign of [-1, 1]) {
      const t = x + sign * 0.113;
      band(t - 0.019, t + 0.019, 0.87, 1.39, -0.035, silver, -0.106);
    }
    mass.loft(rect(l, r, 0.16, -0.23), rect(l, r, 0.04, -0.23), 0, sill, precast, { cap: true });
    band(l - 0.26, r + 0.26, head, head + 0.14, 0.94, cornice, -0.21);
    mass.loft(rect(l - 0.32, r + 0.32, 1.02, -0.04), rect(l - 0.03, r + 0.03, 0.1, -0.04),
      head + 0.14, head + 0.53, slate, { cap: true, soffit: true });
    return;
  }
  const y = (sill + head) / 2;
  band(l, r, y - 0.04, y + 0.04, -0.11, bronze, -0.2);
  band(x - 0.021, x + 0.021, sill + 0.08, head - 0.08, -0.13, bronze, -0.19);
  mass.loft(rect(l - 0.085, r + 0.085, 0.15, -0.23), rect(l - 0.085, r + 0.085, 0.063, -0.23),
    sill - 0.115, sill, precast, { cap: true, soffit: true });
  // A plain lintel on the rear wall, splayed brick heads on the street and drives.
  if (rear) {
    band(l - 0.073, r + 0.073, head, head + 0.18, 0.058, masonry[2]);
    return;
  }
  const n = 2 * Math.round(half / 0.1) + 1;
  for (let i = 0; i < n; i++) {
    const course = w => rect(x - w + 2 * w * i / n + 0.006,
      x - w + 2 * w * (i + 1) / n - 0.006, 0.052, 0);
    mass.loft(course(half), course(half + 0.16), head, head + 0.23, i % 3 ? brick[2] : masonry[2]);
  }
}

export function bankFront(mass, bricks, glass, shingles, { ring }) {
  const shell = [];
  around(mass, ring, (wall, i) => {
    const { length: w, point, band } = wall;
    const count = bays[i];
    shell.push(ring[i]);
    const field = (l, r, base, top) => {
      band(l, r, base, top, 0, tone, -0.25);
      brickFace(bricks, point(l), point(r), top, tone, base, { offset: l, rise: base });
    };
    let start = 0;
    for (let j = 0; j < count; j++) {
      const x = (j + 0.5) * w / count, entry = i === 2 && j === 1;
      const half = entry ? 0.81 : i === 2 ? 0.556 : 0.659;
      const l = x - half, r = x + half;
      brickFace(bricks, point(start), point(l), eave, tone, 0, { offset: start });
      shell.push(point(l), point(l, -0.23), point(r, -0.23), point(r));
      for (const t of [l, r]) {
        const a = point(t), b = point(t, -0.23);
        brickFace(bricks, t === l ? a : b, t === l ? b : a, eave, masonry[2], 0, { offset: t });
      }
      const sill = entry ? 0.054 : 0.91, head = entry ? 2.81 : 2.87;
      field(l, r, 0, sill);
      field(l, r, head, 4.31);
      field(l, r, 6.27, eave);
      opening(mass, glass, wall, x, half, sill, head, entry, j + i, i === 8);
      opening(mass, glass, wall, x, half, 4.31, 6.27, false, j + i + 1, i === 8);
      start = r;
    }
    brickFace(bricks, point(start), point(w), eave, tone, 0, { offset: start });
    const plinth = (l, r) => {
      band(l, r, 0, 0.32, 0.053, masonry[2]);
      band(l, r, 0.32, 0.41, 0.094, cornice);
    };
    if (i === 2) {
      plinth(0, w / 2 - 0.81);
      plinth(w / 2 + 0.81, w);
    } else plinth(0, w);
    if (i !== 7 && i !== 9) {
      band(0, w, eave - 0.41, eave - 0.23, 0.13, precast);
      band(0, w, eave - 0.23, eave, 0.31, cornice);
      band(0, w, eave - 0.11, eave + 0.018, 0.34, slate, 0.25);
    }
    if (i === 6 || i === 10) rainLeader(mass, wall, i === 6 ? w - 0.23 : 0.23, eave, 0.27, bronze);
  });
  mass.block(shell, { top: eave, tone, edges: false });
  bankRoof(mass, bricks, shingles, ring);
}
