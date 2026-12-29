import { PlaneGeometry } from 'three';
import { FRONTAGE } from '../materials.js';
import { around, brickFace, face, lights, shopWindows } from './StreetFront.js';
import { brickPanel, roofSheets } from './parts.js';

const { masonry, lintel, precast, cornice, slate, silver, bronze, lancet, windows, sky, recess, roofs } = FRONTAGE;
const brick = masonry[2], eaves = 10.42, ridge = 14.25;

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

// Clip a full-width course to the sloping edges of the masonry.
// Local +X runs opposite the survey line. Cut UVs with the geometry
// so the bond stays level across the arch and the adjacent piers.
function brickCourse(bricks, f, base, top, lower, upper, out = 0) {
  const w = f.length;
  const panel = brickPanel(w, top - base, brick, { offset: -w, rise: base });
  const { position, uv } = panel.attributes;
  const scale = uv.getX(0) / w;
  for (const [i, t] of [upper[1], upper[0], lower[1], lower[0]].entries()) {
    position.setX(i, w / 2 - t);
    uv.setX(i, t * scale);
  }
  const [x, z] = f.point(w / 2, out + 0.017);
  const [a, b] = f.point(0), [u, v] = f.point(w);
  bricks.add(panel, x, (base + top) / 2, z, Math.atan2(v - b, a - u));
}

// Successive horizontal cuts give each half of the arch a vertical
// spring and a pointed crown. Lift the stone mouldings off the glass.
function arch(mass, f, x, r, sill, spring, apex, depth, width, glass, bricks) {
  // An inset cuts through the face brick to the glazing. The
  // moulding returns to the same plane on the jambs and pointed head.
  const lip = bricks ? 0.085 : depth + width;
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
      return f.rect(Math.min(u, end), Math.max(u, end), lip, depth - 0.035);
    };
    const shoulder = t => {
      // Bury the brick edge inside the stone to avoid coincident returns.
      const u = x + side * (profile(t) + width * 0.3), end = x + side * (r + width / 2);
      return [Math.min(u, end), Math.max(u, end)];
    };
    const u = x + side * (r + width / 2);
    f.band(u - width / 2, u + width / 2, sill, spring, lip, lintel, depth - 0.035);
    for (let i = 0; i < 7; i++) {
      const a = i / 7, b = (i + 1) / 7;
      if (bricks) {
        const lower = shoulder(a), upper = shoulder(b);
        mass.loft(f.rect(...lower, 0, depth), f.rect(...upper, 0, depth), high(a), high(b), brick);
        brickCourse(bricks, f, high(a), high(b), lower, upper);
      }
      mass.loft(trim(a), trim(b), high(a), high(b), lintel, { cap: i === 6 });
    }
  }
}

// Break the wall at the spring line. Keep the bond continuous across
// the spandrels and sill even where the back of the bay is in shade.
function surround(mass, bricks, f, [l, r, top], x, radius, [sill, spring, apex], depth, width, tone) {
  const wall = (a, b, y, h) => {
    if (h <= y) return;
    f.band(a, b, y, h, 0, brick, depth - 0.06);
    brickFace(bricks, f.point(a), f.point(b), h, brick, y, { offset: -b, rise: y });
  };
  const cut = radius + width / 2;
  wall(l, x - cut, 0, top);
  wall(x + cut, r, 0, top);
  wall(x - cut, x + cut, 0, sill);
  wall(x - cut, x + cut, apex, top);
  arch(mass, f, x, radius, sill, spring, apex, depth, width, tone, bricks);
}

// Three paired lights inside one deep limestone opening.
function frontWindow(mass, bricks, f) {
  const x = f.length / 2;
  surround(mass, bricks, f, [0, f.length, 12.86], x, 2.72, [5.43, 8.93, 11.58], -0.45, 0.18, slate);
  for (const side of [-1, 0, 1]) {
    const t = x + side * 1.77, head = side ? 9.98 : 11.03;
    arch(mass, f, t, 0.79, 5.52, head - 1.24, head, -0.34, 0.083, lancet);
    for (const dx of [-0.39, 0.39]) {
      arch(mass, f, t + dx, 0.337, 5.55, head - 1.89, head - 1.25, -0.23, 0.048, windows[1]);
    }
    f.band(t - 0.84, t + 0.84, 7.34, 7.45, -0.1, precast, -0.41);
  }
  f.band(x - 2.98, x + 2.98, 5.28, 5.53, 0.27, lintel, -0.49);
}

function portals(mass, bricks, f) {
  const { length: w, band } = f, mid = w / 2;
  const floor = 1.05;
  for (let i = 0; i < 7; i++) {
    const r = 5.12 - i * 0.22;
    band(mid - r, mid + r, i * 0.15, (i + 1) * 0.15, 2.19 - i * 0.29, precast);
    band(mid - r, mid + r, (i + 1) * 0.15 - 0.042, (i + 1) * 0.15, 2.21 - i * 0.29, lintel);
  }
  // Project the vestibule beyond the centre bay, with stone
  // jambs returning all the way to the recessed bronze door pairs.
  band(0, w, 0, 4.89, -0.37, brick, -1.36);
  band(0, w, 0, floor, -0.015, precast, -0.4);
  for (const side of [-1, 0, 1]) {
    const x = mid + side * 2.02;
    surround(mass, bricks, f, [side === -1 ? 0 : x - 1.01, side === 1 ? w : x + 1.01, 4.89],
      x, 0.84, [floor, 3.58, 4.26], -0.32, 0.126, bronze);
    band(x - 0.036, x + 0.036, floor, 3.66, -0.26, recess, -0.33);
    for (const dir of [-1, 1]) {
      const t = x + dir * 0.415;
      f.panel(t - 0.34, t + 0.34, 1.28, 3.43, bronze, -0.29, recess);
    }
  }
  for (const side of [-1, 1]) {
    const t = mid + side * 3.56;
    band(t - 0.44, t + 0.44, 0, 0.84, 0.14, brick, -0.5);
    band(t - 0.51, t + 0.51, 0.84, 1.05, 0.21, cornice, -0.5);
  }
  band(0, w, 4.89, 5.1, 0.18, cornice, -1.25);
  band(0.12, w - 0.12, 5.1, 5.68, 0.04, precast, -0.28);
  for (const side of [-1, 1]) {
    for (const [offset, r] of [[0.89, 0.24], [3.24, 0.52]]) {
      const x = mid + side * offset;
      band(x - r, x + r, 5.1, 6.12, 0.11, precast, -0.32);
      band(x - r - 0.04, x + r + 0.04, 6.12, 6.2, 0.15, cornice, -0.36);
    }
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
  mass.loft(nave, top, eaves, ridge - 0.03, brick, { cap: true });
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

// The octagonal lantern rises out of the ridge, behind the short
// masonry pinnacle. Centre a louvred face on the avenue, with a
// pointed hood over each opening and a smaller spire on each hip.
function steeple(mass, line) {
  const ring = (r, centre = line.point(line.length / 2, -5.69)) =>
    Array.from({ length: 8 }, (_, i) => {
      const a = (i + 0.5) * Math.PI / 4;
      const [x, z] = line.point(r * Math.cos(a), -r * Math.sin(a));
      const [u, v] = line.point(0);
      return [centre[0] + x - u, centre[1] + z - v];
    });
  const drum = ring(1.17);
  mass.block(drum, { base: ridge - 0.94, top: 18.16, tone: silver, edges: false });
  mass.loft(ring(1.31), ring(1.22), 15.49, 15.81, lintel, { soffit: true });
  around(mass, drum, (f) => {
    const { length: w, band, rect } = f, x = w / 2;
    f.panel(0.09, w - 0.09, 15.82, 17.7, slate, 0.024);
    for (let j = 0; j < 8; j++) {
      const y = 15.91 + j * 0.21;
      band(0.09, w - 0.09, y, y + 0.087, 0.081, silver, 0.015);
    }
    const head = r => rect(x - r, x + r, 0.092, -0.58);
    mass.loft(head(x), head(0.023), 17.63, 19.26, lintel, { soffit: true });
    arch(mass, f, x, 0.171, 17.86, 18.23, 18.72, 0.103, 0.061, slate);
  });
  // Splay the base of the metal roof behind the gablets. The eight
  // folds continue to a narrow collar under the tapered finial.
  mass.loft(ring(1.16), ring(0.81), 18.12, 19.44, silver);
  mass.loft(ring(0.81), ring(0.105), 19.44, 23.52, silver, { cap: true });
  const fold = ring(0.81), collar = ring(0.105);
  drum.forEach((foot, i) => {
    mass.block(ring(0.115, foot), { base: 15.62, top: 18.11, tone: lintel, edges: false });
    mass.loft(ring(0.173, foot), ring(0.038, foot), 18.11, 19.61, silver, { cap: true, soffit: true });
    mass.loft(ring(0.047, fold[i]), ring(0.018, collar[i]), 19.44, 23.52, lintel);
  });
  mass.block(ring(0.16), { base: 23.36, top: 23.55, tone: slate, edges: false });
  mass.loft(ring(0.094), ring(0.019), 23.55, 24.18, bronze, { cap: true });
}

// The stone cap sweeps up into each higher parapet. Share the same
// quarter-circle cuts with the masonry beneath it on both sides.
function shoulders(mass, f, half, y, radius, depth, tone) {
  for (const sign of [-1, 1]) {
    const x = f.length / 2 + sign * half;
    const cut = (a, r, out) => {
      const u = x + sign * (radius - r * Math.sin(a));
      return f.rect(Math.min(u, x) - 0.008, Math.max(u, x) + 0.008, out, depth - 0.62);
    };
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 16, b = (i + 1) * Math.PI / 16;
      for (const [r, out, color] of [[radius, depth, tone], [radius - 0.16, depth + 0.1, cornice]]) {
        mass.loft(cut(a, r, out), cut(b, r, out),
          y + radius - r * Math.cos(a), y + radius - r * Math.cos(b), color, { cap: i === 7 });
      }
    }
  }
}

// Six bays of stained glass between battered buttresses. Set the
// outside of the plinth on the old buttress line beside the passage.
function aisle(mass, bricks, f) {
  const { length: w, band, rect, point } = f;
  const bay = (w - 0.76) / 6;
  for (let j = 0; j <= 6; j++) {
    const x = 0.38 + j * bay;
    const pier = (r, d) => rect(x - r, x + r, d, -0.68);
    band(x - 0.38, x + 0.38, 0, 0.94, 0.26, brick, -0.68);
    mass.loft(pier(0.38, 0.26), pier(0.33, 0.15), 0.94, 1.16, precast);
    band(x - 0.33, x + 0.33, 1.16, 8.98, 0.15, brick, -0.68);
    brickFace(bricks, point(x - 0.33, 0.15), point(x + 0.33, 0.15), 8.98, brick, 1.16, { rise: 1.16 });
    mass.loft(pier(0.37, 0.19), pier(0.32, -0.32), 8.98, 9.44, cornice, { cap: true, soffit: true });
    if (j === 6) continue;
    const t = x + bay / 2;
    surround(mass, bricks, f, [x, x + bay, eaves], t, 0.93, [1.98, 7.14, 9.16], -0.39, 0.105, lancet);
    band(t - 1.08, t + 1.08, 1.8, 1.98, 0.15, precast, -0.46);
    for (const side of [-1, 0, 1]) {
      const u = t + side * 0.6;
      arch(mass, f, u, 0.26, 2.1, 7.24, side ? 8 : 8.65, -0.28, 0.04, windows[side ? 2 : 1]);
    }
    for (const y of [3.08, 6.81]) band(t - 0.94, t + 0.94, y, y + 0.095, -0.17, precast, -0.4);
  }
  band(0, w, 0.88, 1.09, 0.12, precast, -0.47);
  band(0, w, eaves - 0.28, eaves, 0.32, slate, -0.48);
}

function facade(mass, bricks, line) {
  const { point, length: w, band } = line, mid = w / 2;
  const faceAt = (a, b, d) => face(mass, point(a, d), point(b, d));
  // The outer bays sit behind the tall centre and turn back to
  // the side walls. The stepped parapet hides the front roof pitch.
  for (const side of [-1, 1]) {
    const b = mid - 4.52, a = side < 0 ? 0 : w - b;
    const wing = faceAt(a, a + b, -3.74), x = b / 2;
    surround(mass, bricks, wing, [0, b, 11.49], x, 0.29, [2.84, 6.52, 6.84], -0.32, 0.1, windows[2]);
    for (const y of [4.04, 5.24]) wing.band(x - 0.3, x + 0.3, y, y + 0.09, -0.18, precast, -0.36);
    wing.band(0, b, 0.88, 1.09, 0.12, precast, -0.45);
    wing.band(0, b, 9.98, 10.12, 0.17, cornice, -0.46);
    wing.band(-0.05, b + 0.05, 11.49, 11.65, 0.1, cornice, -0.59);
  }
  band(mid - 4.64, mid + 4.64, 0, 12.86, -3.53, brick, -4.29);
  const centre = faceAt(mid - 4.64, mid + 4.64, -3.04);
  frontWindow(mass, bricks, centre);
  portals(mass, bricks, faceAt(mid - 3.89, mid + 3.89, -2.25));
  band(mid - 4.68, mid + 4.68, 12.86, 13.02, -2.95, cornice, -4.37);
  // Recess the brick between the limestone fins, stepping up the
  // centre group again to carry the pinnacle in front of the lantern.
  for (const [r, base, head, count] of [[3.98, 13.02, 14.36, 8], [1.48, 14.52, 15.37, 3]]) {
    const f = faceAt(mid - r, mid + r, -3.29);
    f.band(0, 2 * r, base, head, 0, FRONTAGE.stationBrick, -1.03);
    for (let i = -count; i <= count; i++) {
      const t = r + i * (r - 0.12) / count;
      f.band(t - 0.106, t + 0.106, base, head, 0.22, precast, -0.06);
    }
    f.band(-0.08, 2 * r + 0.08, head, head + 0.16, 0.29, cornice, -1.1);
    f.band(0, 2 * r, head - 0.17, head, 0.22, precast, -0.05);
  }
  const finial = r => line.rect(mid - r, mid + r, -2.86, -3.48);
  mass.block(finial(0.45), { base: 12.98, top: 16.14, tone: cornice });
  for (let i = 0; i < 7; i++) line.panel(mid - 0.34, mid + 0.34, 13.16 + i * 0.39, 13.47 + i * 0.39, precast, -2.83);
  mass.loft(finial(0.54), finial(0.025), 16.14, 17.29, lintel, { cap: true, soffit: true });
  shoulders(mass, line, 4.61, 11.49, 0.59, -3.72, brick);
  shoulders(mass, line, 1.48, 14.36, 0.5, -3.12, precast);
  steeple(mass, line);
}

export function queenStreet(mass, bricks, shingles, ring, glass, decks) {
  school(mass, bricks, glass, decks, ring);
  const line = face(mass, ring[8], ring[9]);
  const nave = [line.point(0, -4.16), line.point(line.length, -4.16), ring[10], ring[7]];
  // Close the nave behind the new reveals, clear of the recessed lights.
  const chimney = face(mass, ring[10], ring[7]);
  mass.block([line.point(0.78, -4.11), line.point(line.length - 0.78, -4.11),
    chimney.point(0.78), chimney.point(chimney.length - 0.78)], { top: eaves, tone: brick, roof: slate });
  roof(mass, shingles, nave);
  for (const [a, b] of [[nave[1], nave[2]], [nave[3], nave[0]]]) {
    const f = face(mass, a, b);
    aisle(mass, bricks, face(mass, f.point(0, -0.23), f.point(f.length, -0.23)));
  }
  facade(mass, bricks, line);
  // The rear gable stands above the lower school roof.
  const rear = chimney.length / 2;
  brickFace(bricks, ring[10], ring[7], eaves, brick, 8.6, { rise: 8.6, offset: -chimney.length });
  brickCourse(bricks, chimney, eaves, ridge, [0, chimney.length], [rear - 0.04, rear + 0.04]);
  // Round louvred vent above the school roof.
  for (const [radius, depth, tone] of [[0.94, 0.135, cornice], [0.76, 0.16, slate]]) {
    const section = a => {
      const span = Math.max(0.006, radius * Math.cos(a));
      return chimney.rect(rear - span, rear + span, depth, 0);
    };
    for (let i = -6; i < 6; i++) {
      const a = i * Math.PI / 12, b = (i + 1) * Math.PI / 12;
      mass.loft(section(a), section(b), 11.84 + radius * Math.sin(a), 11.84 + radius * Math.sin(b), tone);
    }
  }
  for (let i = -3; i <= 3; i++) {
    const y = i * 0.18, span = Math.sqrt(0.54 - y * y);
    chimney.panel(rear - span, rear + span, 11.8 + y, 11.88 + y, silver, 0.19);
  }
  for (const dir of [-1, 1]) {
    const edge = t => chimney.rect(rear + t * dir - 0.24, rear + t * dir + 0.24, 0.14, -0.23);
    mass.loft(edge(rear - 0.19), edge(0), eaves, ridge + 0.24, cornice, { cap: true });
  }
  chimney.band(0.75, 1.7, 8.6, 14.27, 0.64, brick, -0.53);
  brickFace(bricks, chimney.point(0.75, 0.64), chimney.point(1.7, 0.64), 14.27, brick, 8.6, { rise: 8.6 });
  chimney.band(0.65, 1.8, 14.27, 14.45, 0.72, cornice, -0.61);
}
