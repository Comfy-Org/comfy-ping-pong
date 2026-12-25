import { PlaneGeometry } from 'three';
import { FRONTAGE } from '../materials.js';
import { around, brickFace, face, lights, shopWindows } from './StreetFront.js';
import { roofSheets } from './parts.js';

const { masonry, lintel, precast, cornice, slate, silver, bronze, lancet, windows, sky, recess, roofs } = FRONTAGE;
const brick = masonry[2], eaves = 11.5, ridge = 15.26;

// Virginia DHR 122-0165. The two-storey rear school and the long,
// low Brambleton addition share a wall at the end of the court.
function school(mass, bricks, glass, decks, ring) {
  const [court, start, end] = ring.slice(11);
  const east = face(mass, end, ring[0]);
  // Project the court corner squarely onto the longer outside wall.
  const [x, z] = east.point(1);
  const split = east.point((court[0] - end[0]) * (x - end[0]) + (court[1] - end[1]) * (z - end[1]));
  const rear = [...ring.slice(0, 8), ring[10], court, split];
  const top = 8.6;
  mass.block(rear, { top, tone: masonry[0], roof: roofs[1] });
  roofSheets(decks, rear, top + 0.025, 0);
  around(mass, rear, (f, i) => {
    if (i === 7 || i === 9) return;
    const { length: w, point, band } = f;
    brickFace(bricks, point(0), point(w), top, masonry[0]);
    band(0, w, top - 0.14, top + 0.08, 0.15, cornice, -0.31);
    if (w < 3) return;
    const n = Math.round(w / 4.6);
    for (const y of [1.12, 5.12]) {
      for (let j = 0; j < n; j++) {
        const x = (j + 0.5) * w / n, r = 0.36 * w / n;
        lights(glass, f, x - r, x + r, y, y + 2.34, 3, slate, j);
        for (const h of [0.64, 1.8]) band(x - r, x + r, y + h, y + h + 0.07, 0.1, slate);
        band(x - r, x + r, y - 0.16, y, 0.16, cornice);
      }
    }
  });

  // Recess the entire gallery inside the west wall line. The slab
  // cantilevers out to that line above a continuous paved passage.
  const west = face(mass, court, start);
  const front = face(mass, start, end);
  const roof = [court, start, end, split];
  const gallery = face(mass, west.point(0, -2.05), west.point(west.length - 2.94, -2.05));
  const eastCorner = front.point(front.length, -0.42);
  const low = [gallery.point(0), gallery.point(gallery.length), west.point(west.length - 2.94),
    front.point(0, -0.42), eastCorner, split];
  mass.block(low, { top: 4.51, tone: masonry[0] });
  for (const i of [1, 2]) brickFace(bricks, low[i], low[i + 1], 4.51, masonry[0], 0, { scale: 1 });
  mass.block(roof, { base: 4.51, top: 4.89, tone: cornice, roof: roofs[1], soffit: true });
  roofSheets(decks, roof, 4.92, 1);
  around(mass, roof, ({ length, band, point }, i) => {
    if (i === 3) return;
    band(0, length, 4.62, 5.17, 0.06, masonry[0], -0.28);
    brickFace(bricks, point(0, 0.06), point(length, 0.06), 5.17, masonry[0], 4.62, { rise: 4.62 });
    band(-0.12, length + 0.12, 5.17, 5.29, 0.14, precast, -0.35);
  });
  for (const f of [gallery, face(mass, eastCorner, split)]) {
    const { length, point, band } = f;
    brickFace(bricks, point(0), point(length), 4.51, masonry[0]);
    const n = Math.round(length / 4.2);
    for (let i = 0; i < n; i++) {
      const x = (i + 0.5) * length / n;
      if (f === gallery && (i === 1 || i === n - 1)) {
        shopWindows(f, x, 3.16, true);
      } else {
        lights(glass, f, x - 1.44, x + 1.44, 1.32, 3.54, 3, silver, i);
        band(x - 1.44, x + 1.44, 2.07, 2.15, 0.12, silver);
        band(x - 1.53, x + 1.53, 1.18, 1.32, 0.22, precast);
      }
    }
  }
  schoolFront(mass, bricks, glass, front);
}

// Two segmental heads flank the central bank of metal sash. Cut
// the brick returns all the way back to the common glazing plane.
function schoolFront(mass, bricks, glass, f) {
  const { length: w, point, band, rect } = f;
  const inset = face(mass, point(0, -0.42), point(w, -0.42));
  const wall = (a, b, low, top) => {
    band(a, b, low, top, 0, masonry[0], -0.42);
    brickFace(bricks, point(a), point(b), top, masonry[0], low, { offset: a, rise: low });
  };
  const pitch = (w - 1.04) / 5;
  const r = pitch * 0.395;
  let previous = 0;
  for (let j = 0; j < 5; j++) {
    const x = 0.52 + (j + 0.5) * pitch, a = x - r, b = x + r;
    const arch = j === 0 || j === 4;
    wall(previous, a, 0, 4.62);
    wall(a, b, 0, 1.32);
    wall(a, b, arch ? 3.99 : 3.56, 4.62);
    band(a - 0.12, b + 0.12, 1.17, 1.32, 0.16, precast, -0.44);
    lights(glass, inset, a, b, 1.32, 3.56, 2, silver, j);
    for (const y of [2.04, 2.78]) inset.band(a, b, y, y + 0.08, 0.12, silver);
    if (arch) {
      inset.panel(a, b, 3.56, 4.02, slate, 0.06, lancet);
      for (const side of [-1, 1]) {
        const shoulder = t => {
          const edge = side * r, span = edge * t;
          return rect(x + Math.min(edge, span) - 0.001, x + Math.max(edge, span) + 0.001, 0.07, -0.42);
        };
        for (let i = 0; i < 8; i++) {
          const t = 1 - i / 8, u = t - 1 / 8;
          mass.loft(shoulder(t), shoulder(u), 3.99 - 0.43 * t * t, 3.99 - 0.43 * u * u, masonry[2]);
        }
      }
      band(x - 0.11, x + 0.11, 3.89, 4.24, 0.13, precast);
    } else band(a - 0.1, b + 0.1, 3.56, 3.69, 0.14, precast, -0.43);
    previous = b;
  }
  wall(previous, w, 0, 4.62);
  wall(0.42, w - 0.42, 5.28, 5.59);
  band(0.34, w - 0.34, 5.59, 5.72, 0.13, lintel, -0.44);
  band(w / 2 - 0.22, w / 2 + 0.22, 4.99, 5.82, 0.18, precast, -0.46);
}

// Successive horizontal cuts give each half of the arch a vertical
// spring and a pointed crown. Lift the stone mouldings off the glass.
function arch(mass, f, x, r, sill, spring, apex, depth, width, glass) {
  const profile = t => r * (1 - t * t * (1.52 - 0.52 * t));
  const high = t => spring + (apex - spring) * t * (1.15 - 0.15 * t);
  f.panel(x - r, x + r, sill, spring, glass, depth, glass === bronze ? recess : lancet);
  const cut = t => {
    const span = Math.max(0.006, profile(t));
    return f.rect(x - span, x + span, depth, depth - 0.035);
  };
  for (let i = 0; i < 7; i++) {
    const a = i / 7, b = (i + 1) / 7;
    mass.loft(cut(a), cut(b), high(a), high(b), glass);
  }
  for (const side of [-1, 1]) {
    // Widen the horizontal section as the slope flattens towards
    // the crown, keeping the projected thickness of the trim even.
    const trim = t => {
      const u = x + side * profile(t);
      const slope = r * t * (3.04 - 1.56 * t) / ((apex - spring) * (1.15 - 0.3 * t));
      const end = u + side * width * Math.hypot(1, slope);
      return f.rect(Math.min(u, end), Math.max(u, end), depth + width, depth - 0.035);
    };
    const u = x + side * (r + width / 2);
    f.band(u - width / 2, u + width / 2, sill, spring, depth + width, lintel);
    for (let i = 0; i < 7; i++) {
      const a = i / 7, b = (i + 1) / 7;
      mass.loft(trim(a), trim(b), high(a), high(b), lintel, { cap: i === 6 });
    }
  }
}

// Three main lights, each split under its own pair of pointed heads.
function frontWindow(mass, f, x) {
  arch(mass, f, x, 2.76, 5.94, 9.83, 11.87, 0.07, 0.21, slate);
  for (const side of [-1, 0, 1]) {
    const t = x + side * 1.8, head = side ? 10.55 : 11.34;
    arch(mass, f, t, 0.805, 6.05, head - 1.04, head, 0.12, 0.088, lancet);
    for (const dx of [-0.39, 0.39]) {
      arch(mass, f, t + dx, 0.337, 6.08, head - 1.68, head - 1.11, 0.165, 0.048, windows[2]);
    }
    f.band(t - 0.84, t + 0.84, 7.66, 7.77, 0.23, precast);
  }
  f.band(x - 3.05, x + 3.05, 5.81, 6.04, 0.42, lintel);
}

function portals(mass, bricks, f) {
  const { length: w, band, point } = f, mid = w / 2;
  const floor = 1.05;
  for (let i = 0; i < 7; i++) {
    const r = 5.12 - i * 0.22;
    band(mid - r, mid + r, i * 0.15, (i + 1) * 0.15, 2.43 - i * 0.31, precast);
    band(mid - r, mid + r, (i + 1) * 0.15 - 0.042, (i + 1) * 0.15, 2.45 - i * 0.31, lintel);
  }
  // The three recessed doors sit behind the piers of a projecting porch.
  band(mid - 3.13, mid + 3.13, floor, 4.26, 0.013, brick, -0.73);
  for (const side of [-1, 0, 1]) {
    const x = mid + side * 2.1;
    arch(mass, f, x, 0.87, floor, 3.65, 4.2, 0.055, 0.15, bronze);
    band(x - 0.038, x + 0.038, floor, 3.65, 0.083, recess);
    for (const dir of [-1, 1]) {
      const t = x + dir * 0.43;
      f.panel(t - 0.34, t + 0.34, 1.4, 3.39, recess, 0.077, bronze);
    }
  }
  for (const side of [-1, 1]) {
    const t = mid + 3.6 * side;
    band(t - 0.5, t + 0.5, 0, 4.92, 0.36, brick, -0.76);
    brickFace(bricks, point(t - 0.5, 0.36), point(t + 0.5, 0.36), 4.92, brick, 0, { scale: 1 });
  }
  band(mid - 4.1, mid + 4.1, 4.2, 4.93, 0.33, brick, -0.77);
  brickFace(bricks, point(mid - 4.1, 0.33), point(mid + 4.1, 0.33), 4.93, brick, 4.2);
  band(mid - 4.28, mid + 4.28, 4.93, 5.14, 0.54, precast, -0.78);
  band(mid - 4, mid + 4, 5.14, 5.69, 0.39, lintel, -0.78);
  for (let j = -2; j <= 2; j++) {
    const t = mid + j * 1.81;
    band(t - 0.38, t + 0.38, 5.14, 6.1, 0.52, precast, -0.78);
  }
}

// Shingle courses run parallel to the eaves, up to the offset rear gable.
function roof(mass, shingles, nave) {
  const peak = ([x, z], [u, v]) => [(x + u) / 2, (z + v) / 2];
  const front = peak(nave[0], nave[1]), back = peak(nave[2], nave[3]);
  const ridgeLine = [front, back];
  const top = nave.map(([x, z], i) => {
    const [u, v] = ridgeLine[i < 2 ? 0 : 1];
    return [u + (x - u) * 0.008, v + (z - v) * 0.008];
  });
  mass.loft(nave, top, eaves - 0.16, ridge - 0.1, brick, { cap: true });
  for (const [a, b, c, d] of [[nave[1], nave[2], front, back], [nave[3], nave[0], back, front]]) {
    const plane = new PlaneGeometry();
    const { position, uv } = plane.attributes;
    for (const [i, [x, z]] of [c, d, a, b].entries()) {
      position.setXYZ(i, x, i < 2 ? ridge : eaves, z);
      uv.setXY(i, uv.getX(i) * Math.hypot(a[0] - b[0], a[1] - b[1]) / 4, uv.getY(i) * 4.2);
    }
    plane.setIndex([0, 1, 2, 2, 1, 3]);
    plane.computeVertexNormals();
    shingles.add(plane);
  }
}

function steeple(mass, centre) {
  const ring = (r, [x, z] = centre) => Array.from({ length: 8 }, (_, j) =>
    [x + r * Math.cos(j * Math.PI / 4), z + r * Math.sin(j * Math.PI / 4)]);
  mass.block(ring(0.98), { base: ridge - 0.65, top: 18.83, tone: lintel });
  around(mass, ring(0.98), ({ panel, length: w }) => {
    panel(0.08, w - 0.08, 17.1, 18.43, slate, 0.024);
    for (let j = 0; j < 6; j++) panel(0.08, w - 0.08, 17.2 + j * 0.2, 17.28 + j * 0.2, silver, 0.046);
  });
  mass.loft(ring(1.12), ring(0.83), 18.66, 19.86, lintel, { cap: true, soffit: true });
  mass.loft(ring(0.83), ring(0.04), 19.86, 24.23, silver, { cap: true });
  for (const p of ring(0.95)) {
    mass.loft(ring(0.18, p), ring(0.018, p), 18.31, 20.48, precast, { cap: true });
  }
}

export function queenStreet(mass, bricks, shingles, ring, glass, decks) {
  school(mass, bricks, glass, decks, ring);
  const line = face(mass, ring[8], ring[9]);
  const nave = [line.point(0, -3.65), line.point(line.length, -3.65), ring[10], ring[7]];
  mass.block(nave, { top: eaves, tone: brick, roof: slate });
  roof(mass, shingles, nave);
  for (const [a, b] of [[nave[1], nave[2]], [nave[3], nave[0]]]) {
    const f = face(mass, a, b), { length: w, band } = f;
    brickFace(bricks, a, b, eaves, brick);
    band(0, w, 0.81, 1.1, 0.16, precast);
    band(0, w, eaves - 0.31, eaves, 0.28, slate);
    const bay = (w - 0.72) / 6;
    for (let j = 0; j <= 6; j++) {
      const x = j * bay;
      band(x, x + 0.72, 0, 10.64, 0.26, masonry[0]);
      band(x - 0.04, x + 0.76, 10.64, 10.88, 0.33, lintel);
      if (j === 6) continue;
      const t = x + 0.36 + bay / 2;
      arch(mass, f, t, 1.09, 2.06, 7.87, 9.91, 0.055, 0.115, lancet);
      for (const dx of [-0.36, 0.36]) band(t + dx - 0.036, t + dx + 0.036, 2.06, 9.51, 0.147, precast);
      for (const y of [3.25, 7.85]) band(t - 1.1, t + 1.1, y, y + 0.091, 0.17, lintel);
    }
  }
  // Each upper step sits back from the projecting centre. Keep the
  // entire entrance flight behind the mapped line at the sidewalk.
  const { point, length: w, band } = line, mid = w / 2;
  const course = (r, base, top, depth) => {
    band(mid - r, mid + r, base, top, depth, brick, -4.18);
    brickFace(bricks, point(mid - r, depth), point(mid + r, depth), top, brick, base);
    band(mid - r - 0.07, mid + r + 0.07, top, top + 0.16, depth + 0.12, precast, -4.25);
    return face(mass, point(mid - r, depth), point(mid + r, depth));
  };
  const front = course(mid, 0, 12.13, -3.61);
  const centre = course(4.62, 0, 13.42, -3.13);
  for (const side of [-1, 1]) {
    const x = mid + side * 6.26;
    arch(mass, front, x, 0.32, 2.4, 8.48, 8.69, 0.062, 0.11, windows[2]);
    for (const y of [4.48, 6.52]) front.band(x - 0.34, x + 0.34, y, y + 0.09, 0.14, precast);
    front.band(x - 1.51, x + 1.51, 10.51, 10.68, 0.22, cornice);
  }
  frontWindow(mass, centre, centre.length / 2);
  portals(mass, bricks, face(mass, point(mid - 4.1, -2.48), point(mid + 4.1, -2.48)));
  for (const [r, base, head, count] of [[4.14, 13.58, 15.23, 9], [1.48, 15.39, 16.36, 3]]) {
    const f = course(r, base, head, -3.46);
    for (let i = -count; i <= count; i++) {
      const t = r + i * (r - 0.19) / count;
      f.band(t - 0.094, t + 0.094, base, head, 0.092, lintel);
    }
    f.band(0, 2 * r, head - 0.18, head, 0.1, lintel);
  }
  // Limestone finial in front of the spire, rising from the stepped crown.
  const gable = r => line.rect(mid - r, mid + r, -3.19, -3.68);
  mass.block(gable(0.56), { base: 13.47, top: 16.82, tone: cornice });
  mass.loft(gable(0.63), gable(0.025), 16.82, 18.13, lintel, { cap: true, soffit: true });
  // The rear gable stands above the lower school roof.
  const chimney = face(mass, ring[10], ring[7]);
  const rear = chimney.length / 2;
  for (const dir of [-1, 1]) {
    const edge = t => chimney.rect(rear + t * dir - 0.24, rear + t * dir + 0.24, 0.14, -0.23);
    mass.loft(edge(rear - 0.19), edge(0), eaves, ridge + 0.24, cornice, { cap: true });
  }
  chimney.band(0.75, 1.7, 8.6, 14.27, 0.64, brick, -0.53);
  steeple(mass, point(mid, -4.68));
}
