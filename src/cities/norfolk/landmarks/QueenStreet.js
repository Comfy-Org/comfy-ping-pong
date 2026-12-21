import { PlaneGeometry } from 'three';
import { FRONTAGE } from '../materials.js';
import { around, brickFace, face, shopWindows } from './StreetFront.js';

const { masonry, lintel, precast, cornice, slate, silver, bronze, lancet, windows, sky, recess, roofs } = FRONTAGE;
const brick = masonry[2], eaves = 11.5, ridge = 15.26;

// Queen Street Baptist Church, Virginia DHR 122-0165. The two school
// additions wrap the back of the nave, leaving a slot of open courtyard
// between the 1957 wing and the sanctuary on Brambleton.
function school(mass, bricks, ring) {
  const top = 8.6;
  mass.block(ring, { top, tone: masonry[0], roof: roofs[1] });
  around(mass, ring, (f, i) => {
    if (i === 7) return;
    const { length: w, point, panel, band } = f;
    const front = i === 10;
    brickFace(bricks, point(0), point(w), top, masonry[0]);
    band(0, w, top - 0.14, top + 0.08, 0.15, cornice, -0.31);
    if (w < 3) return;
    if (front) {
      const mid = w / 2;
      for (const [r, low, high] of [[mid - 0.8, top, 9.12], [3.18, 9.12, 9.59]]) {
        band(mid - r, mid + r, low, high, 0.04, masonry[0], -0.34);
        brickFace(bricks, point(mid - r, 0.04), point(mid + r, 0.04), high, masonry[0], low);
        band(mid - r, mid + r, high, high + 0.16, 0.16, lintel, -0.42);
      }
      band(mid - 0.32, mid + 0.32, 8.69, 9.83, 0.24, precast);
    }
    const n = front ? 3 : Math.round(w / 4.6);
    for (const y of [1.12, 5.12]) {
      if (front) {
        band(0, w, y - 0.19, y, 0.17, lintel);
        band(0, w, y + 2.34, y + 2.5, 0.12, precast);
      }
      for (let j = 0; j < n; j++) {
        const x = (j + 0.5) * w / n, r = (front ? 0.325 : 0.36) * w / n;
        if (i === 9 && j === n - 2 && y < 2) {
          shopWindows(f, x, 2 * r, true);
          continue;
        }
        band(x - r, x + r, y, y + 2.34, 0.054, recess);
        const count = front ? 3 : 2;
        for (let k = 0; k < count; k++) {
          const a = x - r + 2 * k * r / count, b = a + 2 * r / count;
          panel(a + 0.045, b - 0.045, y + 0.07, y + 2.27, windows[(k + j) % 3], 0.079, sky);
        }
        for (const h of [0.64, 1.8]) panel(x - r, x + r, y + h, y + h + 0.07, slate, 0.1);
        if (!front) band(x - r, x + r, y - 0.16, y, 0.16, cornice);
      }
    }
    if (i === 9) band(0, w, 3.68, 3.96, 1.77, precast);
  });
}

// Successive horizontal cuts give each half of the arch a vertical
// spring and a pointed crown. Lift the stone mouldings off the glass.
function arch(mass, f, x, r, sill, spring, apex, depth, width, glass) {
  const profile = t => r * (1 - t * t);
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
      const slope = 2 * r * t / ((apex - spring) * (1.15 - 0.3 * t));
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

export function queenStreet(mass, bricks, shingles, ring) {
  school(mass, bricks, [...ring.slice(0, 8), ...ring.slice(10)]);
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
