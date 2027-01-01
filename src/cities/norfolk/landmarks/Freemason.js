import { PlaneGeometry } from 'three';
import { shingleHip } from './FreemasonJoinery.js';
import { bar } from './NorthTrim.js';
import { FRONTAGE } from '../materials.js';
import { around, brickFace, face, windowBay } from './StreetFront.js';

const { stone, cornice, lintel, precast, slate, lancet, bronze, recess, windows } = FRONTAGE;
const courses = { scale: 3.3 }; // scored stucco in large ashlar courses
const hall = 9.65, eaves = 14.3;
const rect = (x, z, a, b) => [[x - a, z - b], [x + a, z - b], [x + a, z + b], [x - a, z + b]];
const octagon = (x, z, r) => Array.from({ length: 8 }, (_, i) => {
  const angle = (i + 0.5) * Math.PI / 4;
  return [x + r * Math.cos(angle), z + r * Math.sin(angle)];
});

// On the tower the round light is set in a square turned on point.
// Build the rims in horizontal slices so they stay in the wall batch.
function roundLight(mass, f, x, y, r, depth) {
  for (const [scale, d, tone] of [[1, depth, cornice], [0.83, depth + 0.022, recess],
    [0.58, depth + 0.042, precast], [0.44, depth + 0.06, lancet]]) {
    const radius = r * scale;
    const slice = t => {
      const w = Math.max(0.003, radius * Math.cos(t));
      return f.rect(x - w, x + w, d, depth - 0.08);
    };
    for (let i = -5; i < 5; i++) {
      const a = i * Math.PI / 10, b = (i + 1) * Math.PI / 10;
      mass.loft(slice(a), slice(b), y + radius * Math.sin(a), y + radius * Math.sin(b), tone);
    }
  }
  // Short radial bars divide the outer ring around the centre pane.
  for (let i = 0; i < 8; i++) {
    const a = (i + 0.5) * Math.PI / 4;
    const bar = t => {
      const u = x + t * r * Math.cos(a);
      return f.rect(u - 0.044, u + 0.044, depth + 0.059, depth + 0.018);
    };
    const [lo, hi] = i < 4 ? [0.54, 0.862] : [0.862, 0.54];
    mass.loft(bar(lo), bar(hi), y + lo * r * Math.sin(a), y + hi * r * Math.sin(a), cornice);
  }
}

// Paired timber leaves with pointed fields under a glazed arch.
// Keep the transom above the pulls and the trim within the jambs.
function gothicDoors(mass, f, x, r, sill, spring) {
  const { band, panel, rect } = f;
  const large = r > 1.5;
  const transom = large ? 3.78 : spring - 0.12;
  const colour = FRONTAGE.masonry[4];
  band(x - r + 0.05, x + r - 0.05, sill, transom, 0.164, colour);
  band(x - 0.031, x + 0.031, sill, transom, 0.182, bronze, 0.164);
  for (const side of [-1, 1]) {
    const a = x + r * side * 0.91;
    band(a - 0.05, a + 0.05, sill, spring, 0.197, cornice, 0.1);
    for (const t of [0.27, 0.68]) {
      const u = x + side * r * t, half = r * 0.157;
      const peak = transom - 0.16, shoulder = peak - 1.62 * half;
      panel(u - half, u + half, sill + 0.21, 1.064, FRONTAGE.roofs[1], 0.183, cornice);
      for (const [w, d, tone] of [[half, 0.179, slate], [half - 0.047, 0.188, cornice]]) {
        panel(u - w, u + w, 1.27, shoulder, tone, d);
        mass.loft(rect(u - w, u + w, d, 0.15), rect(u - 0.006, u + 0.006, d, 0.15),
          shoulder, shoulder + 1.62 * w, tone);
      }
    }
    const u = x + side * 0.124;
    band(u - 0.027, u + 0.027, 0.895, 1.31, 0.26, bronze, 0.158);
  }
  band(x - r, x + r, transom - 0.09, transom + 0.058, 0.214, cornice, 0.104);
  if (large) {
    // Five narrow lights bridge the transom and spring line.
    panel(x - r + 0.1, x + r - 0.1, transom + 0.06, spring, lancet, 0.161, FRONTAGE.sky);
    for (let i = -2; i <= 2; i++) {
      const u = x + i * 0.681;
      for (const s of [-1, 1]) {
        const a = u + s * 0.3405;
        if (s < 0 || i === 2) band(a - 0.029, a + 0.029, transom, spring - 0.55, 0.2, cornice, 0.15);
        const edge = v => rect(v - 0.034, v + 0.034, 0.2, 0.153);
        mass.loft(edge(a), edge(u), spring - 0.55, spring - 0.071, cornice);
      }
    }
    for (const s of [-1, 1]) {
      const arm = t => rect(x + t * s - 0.049, x + t * s + 0.049, 0.19, 0.096);
      mass.loft(arm(1.43), arm(0.37), spring, spring + 0.833, cornice);
      mass.loft(arm(0.37), arm(0.94), spring + 1.57, spring + 2.13, cornice);
    }
    roundLight(mass, f, x, spring + 1.19, 0.598, 0.193);
  }
  band(x - r, x + r, spring - 0.071, spring + 0.056, 0.225, precast, 0.13);
}

const lancetSpan = (r, t) => Math.max(0.008, r * (Math.sqrt(4 - 3 * t * t) - 1));

// Two circular arcs meet at the head. Follow the glass with a
// projecting moulding, leaving the middle of the arch in shade.
function opening(mass, f, x, r, sill, spring, door = false) {
  const { band, panel, rect } = f;
  const rise = 1.54 * r, trim = Math.min(0.18, r * 0.18);
  const span = t => lancetSpan(r, t);
  const light = t => rect(x - span(t), x + span(t), 0.103, 0);
  band(x - r, x + r, sill, spring, 0.088, recess);
  panel(x - r + 0.07, x + r - 0.07, sill + 0.03, spring, door ? bronze : lancet, 0.108, door ? bronze : windows[2]);
  for (let i = 0; i < 5; i++) {
    const a = i / 5, b = (i + 1) / 5;
    mass.loft(light(a), light(b), spring + rise * a, spring + rise * b, lancet);
  }
  for (const s of [-1, 1]) {
    const edge = t => {
      const u = x + s * (span(t) + trim / 2);
      return rect(u - trim / 2, u + trim / 2, 0.21, 0);
    };
    mass.block(edge(0), { base: sill, top: spring, tone: precast, edges: false });
    for (let i = 0; i < 5; i++) {
      const a = i / 5, b = (i + 1) / 5;
      mass.loft(edge(a), edge(b), spring + rise * a, spring + rise * b, precast);
    }
  }
  band(x - 0.052, x + 0.052, sill, spring + rise - 0.04, 0.146, door ? recess : cornice);
  band(x - r, x + r, spring - 0.06, spring + 0.04, 0.15, bronze);
  if (door) gothicDoors(mass, f, x, r, sill, spring);
  else band(x - r - 0.23, x + r + 0.23, sill - 0.16, sill, 0.24, lintel);
  if (!door && r < 0.76) return; // narrow lights
  // A second, fine bead follows the same pointed arc as the stone.
  for (const s of [-1, 1]) {
    const bead = t => {
      const u = x + s * (span(t) + trim * 0.72);
      return rect(u - 0.035, u + 0.035, 0.262, 0.197);
    };
    mass.block(bead(0), { base: sill, top: spring, tone: cornice, edges: false });
    for (let j = 0; j < 5; j++) {
      mass.loft(bead(j / 5), bead((j + 1) / 5), spring + rise * j / 5, spring + rise * (j + 1) / 5, cornice);
    }
    const u = x + s * (r + trim / 2);
    band(u - 0.148, u + 0.148, spring - 0.115, spring + 0.049, 0.298, lintel, 0.08);
    if (!door) {
      const t = x + s * r * 0.513;
      panel(t - 0.026, t + 0.026, sill, spring, cornice, 0.134);
    }
  }
  if (!door) {
    const count = Math.ceil((spring - sill) / 1.32);
    for (let i = 1; i < count; i++) {
      const y = sill + (spring - sill) * i / count;
      panel(x - r, x + r, y, y + 0.042, slate, 0.139);
    }
  }
}

// Slate ridges with masonry gables and a projecting verge at each end.
// The local face points out, so the ridge runs back into the building.
function gable(mass, shingles, f, x, half, base, peak, depth) {
  const strip = (r, out, back) => f.rect(x - r, x + r, out, back);
  // Each pitch runs to the ridge, including the valleys where the
  // dormers cut into it. Keep the solid backing below the shingles.
  if (depth > 0.5) {
    mass.loft(strip(half, 0.04, -depth), strip(0.02, 0.04, -depth), base - 0.12, peak - 0.12, slate,
      { cap: true, soffit: true });
    for (const side of [-1, 1]) {
      const roof = new PlaneGeometry();
      const { position, uv } = roof.attributes;
      for (let i = 0; i < 4; i++) {
        const front = side > 0 ? i % 2 === 0 : i % 2 === 1;
        const [u, v] = f.point(i < 2 ? x : x + side * half, front ? 0.06 : -depth);
        position.setXYZ(i, u, i < 2 ? peak : base, v);
        uv.setXY(i, uv.getX(i) * depth / 4, uv.getY(i) * Math.hypot(half, peak - base) / 2);
      }
      roof.setIndex([0, 1, 2, 2, 1, 3]);
      roof.computeVertexNormals();
      shingles.add(roof);
    }
  }
  mass.loft(strip(half, 0.1, -0.22), strip(0.05, 0.1, -0.22), base, peak, stone);
  for (const s of [-1, 1]) {
    const edge = u => f.rect(x + s * u - 0.14, x + s * u + 0.14, 0.25, -0.29);
    mass.loft(edge(half), edge(0.04), base, peak + 0.16, precast, { cap: true });
  }
}

function diamond(mass, f, x, y, layers) {
  for (const [r, depth, tone] of layers) {
    const cut = a => f.rect(x - a, x + a, depth, 0);
    mass.loft(cut(0.01), cut(r), y - r, y, tone);
    mass.loft(cut(r), cut(0.01), y, y + r, tone);
  }
}

function pinnacle(mass, x, z, base, r) {
  const foot = octagon(x, z, r);
  mass.block(foot, { base, top: base + 1.7 * r, tone: stone, edges: false });
  mass.loft(octagon(x, z, r * 1.16), octagon(x, z, r * 0.83), base + 1.7 * r, base + 2.18 * r, lintel, { cap: true });
  const shoulder = octagon(x, z, r * 0.85);
  mass.loft(shoulder, octagon(x, z, 0.04), base + 2.18 * r, base + 6.4 * r, slate, { cap: true });
  for (const [i, [u, v]] of shoulder.entries()) {
    if (i % 2) continue;
    mass.loft(rect(u, v, r * 0.13, r * 0.13), rect(x, z, 0.035, 0.035),
      base + 2.18 * r, base + 6.66 * r, cornice, { cap: true });
  }
}

// Two stepped orders fill the deep recess between the tower piers.
// Keep the outer moulding behind their noses, with a low stone seat
// where each shaft meets the pavement.
function towerEntrance(mass, bricks, ring) {
  const f = face(mass, ring[78], ring[79]);
  const x = f.length / 2, r = 1.93, spring = 5.36;
  opening(mass, f, x, r, 0.04, spring, true);
  for (const i of [74, 75, 76, 77, 79, 80, 81, 82]) {
    const pier = face(mass, ring[i], ring[i + 1]);
    const { length, band } = pier;
    brickFace(bricks, ring[i], ring[i + 1], hall, stone, 0, courses);
    band(0, length, 0, 0.44, 0.065, cornice);
    mass.loft(pier.rect(0, length, 0.086, 0), pier.rect(0, length, 0.019, 0),
      0.44, 0.59, precast, { cap: true });
  }
  for (const side of [-1, 1]) {
    for (const [inner, outer, depth, tone] of [
      [0.14, 0.25, 0.418, cornice], [0.25, 0.435, 0.612, precast],
    ]) {
      const section = t => {
        const a = x + side * (lancetSpan(r, t) + inner);
        const b = a + side * (outer - inner);
        return f.rect(Math.min(a, b), Math.max(a, b), depth, 0.065);
      };
      const jamb = section(0);
      mass.loft(jamb, jamb, 0.04, spring, tone);
      const height = t => spring + t * r * 1.54;
      for (let j = 0; j < 10; j++) {
        mass.loft(section(j / 10), section((j + 1) / 10), height(j / 10), height((j + 1) / 10),
          tone, { cap: j === 9 });
      }
    }
    const u = x + side * (r + 0.277);
    for (const y of [0.04, spring - 0.195]) {
      f.band(u - 0.204, u + 0.204, y, y + 0.195, 0.686, lintel, 0.214);
    }
  }
  // Close the crown above the last pair of voussoirs.
  mass.loft(f.rect(x - 0.24, x + 0.24, 0.451, 0), f.rect(x - 0.48, x + 0.48, 0.65, 0),
    spring + r * 1.54 - 0.045, spring + r * 1.54 + 0.212, lintel, { cap: true, soffit: true });
}

// Two pointed louvres per face. Keep the blades inside the stone
// jambs and shorten the top ones to follow the two arcs of the hood.
const bellBay = 1.92;
function bellOpening(mass, bricks, f, bottom, top, offset) {
  const r = 0.68, sill = bottom + 0.86, spring = top - 2.17;
  const peak = spring + 1.54 * r;
  lancetSurround(mass, bricks, f, r, bottom, sill, spring, top, offset);
  const x = f.length / 2;
  const width = y => lancetSpan(r, Math.max(0, (y - spring) / (peak - spring)));
  const edge = (y, depth) => [f.point(x - width(y), depth), f.point(x + width(y), depth)];
  const count = 36, pitch = (peak - sill) / count;
  for (let i = 0; i < count; i++) {
    const y = sill + i * pitch;
    const lip = y + 0.045, front = -0.104;
    mass.loft(edge(lip, front), edge(y + pitch, -0.336), lip, y + pitch, FRONTAGE.roofs[1]);
    f.panel(x - width(lip), x + width(lip), y, lip, precast, front);
  }
  f.band(x - 0.037, x + 0.037, sill, peak - 0.02, -0.055, precast, -reveal);
}

// Freemason Street entrance. Carry the tall corner piers up past
// the bell openings, then change from a square tower to eight facets.
function steeple(mass, bricks, ring, shingles) {
  const x = 108.57, z = 257.93, base = 17.9, crown = 28.6;
  const square = d => rect(x, z, 4.31 + d, 4.32 + d);
  const tower = square(0);
  const ledge = base + 0.14;
  mass.block(tower, { base: hall, top: ledge, tone: stone });
  // Step the upper wall back only behind the paired openings. The
  // projecting string course hides the joint with the square shaft.
  const upper = tower.flatMap((a, i) => {
    const { length, point } = face(mass, a, tower[(i + 1) % tower.length]);
    const l = length / 2 - bellBay, r = length / 2 + bellBay;
    return [a, point(l), point(l, -reveal), point(r, -reveal), point(r)];
  });
  mass.block(upper, { base: ledge, top: crown - 0.22, tone: recess, edges: false });
  // Wrap each ledge around the corners and flare the upper one
  // under the octagonal feet of the pinnacles.
  for (const y of [base, crown - 0.47]) {
    mass.loft(square(0.26), square(0.44), y - 0.21, y + 0.12, precast, { soffit: true });
    mass.block(square(0.53), { base: y + 0.12, top: y + 0.28, tone: lintel, edges: false, soffit: true });
  }
  mass.loft(square(0.53), square(0.42), crown - 0.19, crown + 0.01, cornice, { cap: true });
  around(mass, tower, (f, side) => {
    const { length: w, band, point } = f;
    brickFace(bricks, point(0), point(w), ledge, stone, hall, courses);
    const mid = w / 2;
    for (const [a, b] of [[0, mid - bellBay], [mid + bellBay, w]]) {
      brickFace(bricks, point(a), point(b), crown, stone, ledge, { ...courses, offset: a, rise: ledge });
    }
    for (const s of [-1, 1]) {
      const a = mid + (s - 1) * bellBay / 2;
      bellOpening(mass, bricks, face(mass, point(a), point(a + bellBay)), ledge, crown, a);
      const u = mid + s * 2.18;
      band(u - 0.28, u + 0.28, base + 0.28, crown - 0.67, 0.48, stone, -0.16);
      mass.loft(f.rect(u - 0.28, u + 0.28, 0.48, -0.16), f.rect(u - 0.56, u + 0.56, 0.74, -0.38),
        crown - 0.67, crown - 0.19, precast, { cap: true });
      band(u - 0.57, u + 0.57, crown - 0.19, crown, 0.76, lintel, -0.39);
      pinnacle(mass, ...point(u, 0.18), crown, 0.58);
    }
    for (const u of [0.63, w - 0.63]) band(u - 0.51, u + 0.51, eaves, crown + 0.73, 0.41, stone, -0.62);
    if (side !== 2) return;
    towerEntrance(mass, bricks, ring);
    // Narrow recessed lights under the diamond continue the arch
    // upwards between the two stepped piers.
    for (const dx of [-0.76, 0, 0.76]) {
      const u = mid + dx;
      opening(mass, f, u, 0.27, 8.65, 11.35 + Math.abs(dx));
    }
    for (const dx of [-1.56, -1.18, 1.18, 1.56]) {
      const u = mid + dx;
      band(u - 0.11, u + 0.11, 7.78, 14.19 - Math.abs(dx), 0.2, cornice);
    }
    for (const s of [-1, 1]) {
      const u = mid + s * 3.03;
      band(u - 0.58, u + 0.58, 0, 10.15, 1.34, stone, -0.5);
      mass.loft(f.rect(u - 0.64, u + 0.64, 1.4, -0.43), f.rect(u - 0.53, u + 0.53, 0.42, -0.32),
        10.15, 11.24, precast, { cap: true });
      band(u - 0.48, u + 0.48, 10.9, base, 0.38, stone);
    }
    diamond(mass, f, mid, 14.37, [[2.16, 0.36, precast], [1.8, 0.42, slate], [1.57, 0.47, stone]]);
    roundLight(mass, f, mid, 14.37, 0.984, 0.532);
    for (const s of [-1, 1]) {
      const t = mid + s * 1.54;
      band(t - 0.07, t + 0.07, 8.03, 14.09, 0.345, precast, 0.17);
      band(t - 0.142, t + 0.142, 13.98, 14.18, 0.418, cornice);
    }
  });
  for (const a of [-1, 1]) for (const b of [-1, 1]) {
    pinnacle(mass, x + 3.83 * a, z + 3.83 * b, crown, 0.97);
  }
  const section = r => octagon(x, z, r);
  // Turn the slate courses around all eight hips. Inset the backing
  // radially, since a vertical offset barely clears the steep pitch.
  mass.loft(section(4.64), section(3.87), crown, crown + 2.4, slate);
  mass.loft(section(3.87), section(0.06), crown + 2.4, 54.1, slate, { cap: true });
  shingleHip(shingles, section(4.68), section(3.91), crown, crown + 2.4);
  shingleHip(shingles, section(3.91), section(0.1), crown + 2.4, 54.1);
  for (const [u, v] of section(3.91)) {
    mass.loft(rect(u, v, 0.075, 0.075), rect(x, z, 0.06, 0.06), crown + 2.4, 54.32, cornice);
  }
  mass.block(rect(x, z, 0.1, 0.1), { base: 54, top: 56.15, tone: lintel, edges: false });
  mass.block(rect(x, z, 0.75, 0.1), { base: 55.29, top: 55.47, tone: lintel, edges: false });
}

// The stepped shoulders of the parish hall rise through the eaves.
// Keep the feet close to the wall beside the parking aisle.
function buttress(mass, f, x, height, depth) {
  const section = (r, d) => f.rect(x - r, x + r, d, -0.26);
  f.band(x - 0.39, x + 0.39, 0, height - 0.51, depth, FRONTAGE.brick[1], -0.22);
  f.band(x - 0.4, x + 0.4, 0, 0.29, depth + 0.016, precast, -0.21);
  mass.loft(section(0.43, depth + 0.06), section(0.31, 0.18), height - 0.51, height, precast, { cap: true });
}

// Open steelwork under the parish drop-off. The side trusses spring
// from the masonry piers and meet the straight lintel across the front.
function canopyTruss(mass, f, front) {
  const { length: w, band } = f;
  const iron = FRONTAGE.tires;
  const run = w * 0.76, rise = 1.18;
  const height = x => front ? 4.76 : 4.76 - rise * Math.max(0, 1 - x / run) ** 2;
  // Cut both edges of the parabolic bracket at the same elevations.
  // The last cut is tangent to a horizontal length under the eaves.
  for (const [top, r] of [[4.76, 0.044], [4.99, 0.026]]) {
    if (front) {
      band(0, w, top - r, top + r, r, iron, -r);
      continue;
    }
    const reach = y => run * (1 - Math.sqrt(Math.min(1, Math.max(0, (top - y) / rise))));
    const slice = y => f.rect(reach(y - r), reach(y + r), r, -r);
    let y = top - rise;
    for (let i = 1; i <= 10; i++) {
      const next = top - r - (rise - r) * (1 - i / 10) ** 2;
      mass.loft(slice(y), slice(next), y, next, iron);
      y = next;
    }
    mass.loft(slice(y), f.rect(run - 0.001, run, r, -r), y, top + r, iron);
    band(run, w, top - r, top + r, r, iron, -r);
  }
  const bays = 10;
  band(0, w, 5.33, 5.43, 0.075, iron, -0.075);
  for (let i = 0; i <= bays; i++) {
    const x = w * i / bays, y = height(x);
    const end = i === 0 || i === bays, r = end ? 0.054 : 0.021;
    band(x - r, x + r, y, 5.33, r, iron, -r);
    if (i === bays) break;
    // Pierced diamonds in the deeper panels at each end.
    if (i >= (front ? 2 : 3) && i < bays - 2) continue;
    const next = w * (i + 1) / bays, mid = (x + next) / 2;
    const low = height(mid) + 0.23;
    for (const u of [x, next]) {
      const centre = (height(u) + 0.23 + 5.33) / 2;
      bar(mass, f, mid, low, u, centre, 0.037, 0.0185, iron);
      bar(mass, f, u, centre, mid, 5.33, 0.037, 0.0185, iron);
    }
  }
}

function dropOff(mass, { length: w, point, band, rect, panel }) {
  const iron = FRONTAGE.tires, left = 0.58, right = w - left, tip = 5.56;
  // Divided overlight between the two wall anchors.
  const l = 1.57, r = w - l;
  band(l - 0.14, r + 0.14, 5.78, 7.58, 0.12, cornice);
  panel(l, r, 5.93, 7.4, lancet, 0.14, windows[2]);
  for (let j = 0; j <= 6; j++) {
    const x = l + (r - l) * j / 6;
    band(x - 0.038, x + 0.038, 5.9, 7.43, 0.21, stone, 0.1);
  }
  band(l - 0.23, r + 0.23, 7.51, 7.64, 0.28, stone);
  band(l - 0.16, r + 0.16, 5.77, 5.93, 0.31, precast);

  // Thin folded roof, raised seams and exposed cross members.
  band(0.35, w - 0.35, 5.43, 5.53, 5.72, slate);
  band(0.29, w - 0.29, 5.53, 5.59, 5.78, FRONTAGE.paint[1]);
  for (let i = 0; i <= 8; i++) {
    const x = 0.37 + i * (w - 0.74) / 8;
    band(x - 0.017, x + 0.017, 5.59, 5.63, 5.74, slate);
  }
  for (const d of [1.48, 2.86, 4.24]) band(left, right, 5.31, 5.43, d, slate, d - 0.085);
  for (const u of [left, right]) {
    canopyTruss(mass, face(mass, point(u, 0.46), point(u, tip)), false);
    band(u - 0.138, u + 0.138, 3.41, 3.98, 0.56, iron, 0.45);
    band(u - 0.114, u + 0.114, 7.26, 7.66, 0.55, iron, 0.45);
    const tie = d => rect(u - 0.032, u + 0.032, d + 0.081, d - 0.081);
    mass.loft(tie(4.94), tie(0.5), 5.57, 7.46, iron);
  }
  canopyTruss(mass, face(mass, point(left, tip), point(right, tip)), true);
}

// The addition has scored render, with much larger, quieter joints than
// the running bond. A raised course separates the two rows of windows.
function hallWall({ length, panel, band }, bays) {
  const joint = FRONTAGE.brick[2], pitch = length / bays;
  for (let y = 1; y < hall; y++) panel(0, length, y, y + 0.018, joint, 0.012);
  for (let j = 0; j < bays; j++) {
    for (const fraction of [0.22, 0.78]) {
      const u = (j + fraction) * pitch;
      panel(u, u + 0.016, 0.3, hall, joint, 0.012);
    }
  }
  band(0, length, 0, 0.29, 0.09, precast);
  band(0, length, 3.84, 4.01, 0.073, FRONTAGE.brick[1]);
  band(0, length, 4.01, 4.06, 0.11, cornice);
}

// The dark metal frames sit behind a splayed reveal. Only the upper
// pair of lights is divided; the bottom pane spans the full width.
function hallSash(mass, f, x) {
  const { band, panel, rect } = f;
  const l = x - 0.74, r = x + 0.74, sill = 0.96, top = 2.98;
  panel(l - 0.1, r + 0.1, sill, top + 0.09, recess, 0.031);
  panel(l, r, sill + 0.06, top, FRONTAGE.glass, 0.052, windows[1]);
  for (const s of [-1, 1]) {
    const u = x + s * 0.74;
    band(u - 0.044, u + 0.044, sill, top, 0.102, bronze);
    const jamb = [f.point(u + 0.05 * s, 0.09), f.point(u + 0.16 * s, 0.2),
      f.point(u + 0.22 * s, 0.2), f.point(u + 0.22 * s), f.point(u + 0.05 * s)];
    mass.block(s > 0 ? jamb : jamb.reverse(), { base: sill, top: top + 0.13, tone: FRONTAGE.brick[2], edges: false });
  }
  band(l, r, top - 0.064, top + 0.04, 0.11, bronze);
  band(l, r, 1.76, 1.85, 0.132, bronze, 0.048);
  band(x - 0.036, x + 0.036, 1.85, top, 0.102, bronze, 0.048);
  band(l - 0.25, r + 0.25, top + 0.08, top + 0.19, 0.226, FRONTAGE.brick[1]);
  band(l - 0.19, r + 0.19, sill - 0.16, sill - 0.11, 0.16, cornice);
  band(l - 0.23, r + 0.23, sill - 0.11, sill - 0.04, 0.29, lintel);
  mass.loft(rect(l - 0.23, r + 0.23, 0.29, 0), rect(l - 0.23, r + 0.23, 0.09, 0),
    sill - 0.04, sill + 0.06, lintel, { cap: true });
}

// The hood stops at the spring of the arch, leaving a short return
// on either side. The narrower dormer lights have no projecting hood.
function hallLight(mass, f, x, r, sill, spring, hood = true) {
  const { band, rect, panel } = f;
  const rise = r * 1.46;
  const span = t => r * (Math.sqrt(4 - 3 * t * t) - 1);
  const glass = t => rect(x - span(t) - 0.004, x + span(t) + 0.004, 0.134, 0.08);
  panel(x - r, x + r, sill, spring, FRONTAGE.glass, 0.134, windows[2]);
  const rail = sill + (spring - sill) * 0.44;
  band(x - r, x + r, rail, rail + 0.085, 0.191, bronze, 0.12);
  band(x - 0.035, x + 0.035, rail, spring + rise, 0.173, bronze, 0.12);
  band(x - r - 0.16, x + r + 0.16, sill - 0.12, sill, 0.26, lintel);
  for (let j = 0; j < 6; j++) {
    const a = j / 6, b = (j + 1) / 6;
    mass.loft(glass(a), glass(b), spring + rise * a, spring + rise * b, windows[2]);
  }
  for (const s of [-1, 1]) {
    const u = x + s * r;
    band(u - 0.042, u + 0.042, sill, spring, 0.177, bronze);
    band(u + s * 0.112 - 0.07, u + s * 0.112 + 0.07, sill, spring, 0.21, FRONTAGE.brick[2]);
    if (hood) band(u + s * 0.19 - 0.18, u + s * 0.19 + 0.18, spring - 0.09, spring + 0.03, 0.33, precast);
    const arch = (offset, width, depth, tone) => {
      const cut = t => {
        const edge = x + s * (span(t) + offset * (1 - t * t));
        return rect(edge - width / 2, edge + width / 2, depth, 0.08);
      };
      const y = t => spring + rise * t + offset * 1.5 * t * t;
      for (let j = 0; j < 6; j++) {
        mass.loft(cut(j / 6), cut((j + 1) / 6), y(j / 6), y((j + 1) / 6), tone);
      }
    };
    arch(0, 0.084, 0.177, bronze);
    arch(0.112, 0.14, 0.21, FRONTAGE.brick[2]);
    if (hood) arch(0.195, 0.105, 0.296, precast);
  }
}

// Break the gutter at each wall dormer. Its shoulders step in below
// the pitched cap, and the cheek walls run back into the main slope.
function northHall(mass, shingles, f) {
  const pitch = f.length / 5;
  hallWall(f, 5);
  let gutter = 0;
  for (let j = 0; j < 5; j++) {
    const x = (j + 0.5) * pitch;
    if (j) buttress(mass, f, j * pitch, hall - 0.12, 0.55);
    hallSash(mass, f, x);
    hallLight(mass, f, x, 0.74, 5.21, 7.08);
    if (j === 0 || j === 4) continue;
    const left = x - 1.35, right = x + 1.35;
    f.band(gutter, left, hall - 0.19, hall, 0.38, slate, -0.2);
    gutter = right;
    f.band(left, right, hall - 0.38, hall + 0.6, 0.13, stone, -1.16);
    f.band(left, right, hall + 0.6, hall + 0.68, 0.22, precast, -1.16);
    f.band(x - 1.07, x + 1.07, hall + 0.68, hall + 1.42, 0.2, stone, -2.1);
    const dormer = face(mass, f.point(left, 0.14), f.point(right, 0.14));
    gable(mass, shingles, dormer, 1.35, 1.09, hall + 1.42, hall + 3.13, 4.22);
    hallLight(mass, dormer, 1.35, 0.48, hall - 0.07, hall + 1.32, false);
  }
  f.band(gutter, f.length, hall - 0.19, hall, 0.38, slate, -0.2);
}

function parish(mass, ring, shingles) {
  for (const [end, peak] of [[50, 15.53], [64, 15.16]]) {
    const north = end === 50;
    const g = face(mass, ring[end], ring[end + 1]);
    const mid = g.length / 2;
    gable(mass, shingles, g, mid, north ? mid : mid + 0.24, hall, peak, north ? 20.3 : 21.85);
    if (north) {
      hallWall(g, 3);
      g.band(0, g.length, hall - 0.15, hall, 0.1, stone, -0.2);
    }
    for (const k of [-1, 0, 1]) {
      const x = mid + k * g.length * 0.31;
      if (north) {
        hallLight(mass, g, x, 0.74, 5.21, 7.08);
        hallSash(mass, g, x);
      } else {
        opening(mass, g, x, 0.82, 5.08, 7.4);
        windowBay(g, x, 1.48, 1.24, 2.05, k + 2);
      }
    }
    for (const s of [-1, 1]) {
      buttress(mass, g, mid + s * g.length * 0.155, peak - 2.15, 0.44);
      buttress(mass, g, mid + s * (mid - 0.45), hall, 0.38);
    }
    diamond(mass, g, mid, peak - 3.18, [[1.21, 0.17, lintel], [0.93, 0.2, bronze], [0.62, 0.24, lancet]]);
  }
  northHall(mass, shingles, face(mass, ring[49], ring[50]));
  // A single cross gable faces Freemason Street on the south wing.
  const f = face(mass, ring[67], ring[68]), pitch = f.length / 5;
  for (let j = 0; j < 5; j++) {
    const x = (j + 0.5) * pitch;
    if (j) buttress(mass, f, j * pitch, hall + 0.24, 0.55);
    opening(mass, f, x, 1.01, 3.24, 7.5);
    if (j === 2) {
      f.band(x - 1.73, x + 1.73, hall - 0.42, hall, 0.46, stone, -0.43);
      gable(mass, shingles, f, x, 1.87, hall, 12.21, 4.63);
      diamond(mass, f, x, 10.4, [[0.66, 0.19, lintel], [0.48, 0.22, lancet]]);
    } else f.band(j * pitch, (j + 1) * pitch, hall - 0.35, hall, 0.37, slate, -0.32);
  }
  const entry = face(mass, ring[47], ring[48]);
  opening(mass, entry, entry.length / 2, 1.28, 0.05, 3.35, true);
  dropOff(mass, entry);
  for (const [a, b] of [[51, 60], [61, 62]]) {
    const wall = face(mass, ring[a], ring[b]);
    for (let j = 0; j < 4; j++) {
      const x = (j + 0.5) * wall.length / 4;
      opening(mass, wall, x, 0.84, 4.93, 7.35);
    }
  }
  const stair = [ring[47], ring[48], [127.32, 227.2], [121.55, 227.2]];
  mass.block(stair, { base: hall, top: 16.2, tone: stone, roof: slate });
  around(mass, stair, (f, i) => {
    const w = f.length;
    f.band(0, w, hall - 0.25, hall + 0.17, 0.21, precast, -0.24);
    if (i === 0) {
      for (const dx of [-0.74, 0.74]) hallLight(mass, f, w / 2 + dx, 0.45, 10.3, 13.96, false);
    } else if (i !== 2) hallLight(mass, f, w / 2, 0.68, 11.72, 13.76, false);
    for (const u of [0.58, w - 0.58]) {
      buttress(mass, f, u, hall, 0.48);
      f.band(u - 0.36, u + 0.36, hall - 0.07, 17.51, 0.32, FRONTAGE.brick[1], -0.54);
      mass.loft(f.rect(u - 0.42, u + 0.42, 0.41, -0.2), f.rect(u - 0.36, u + 0.36, 0.32, -0.2),
        15.04, 15.48, precast, { soffit: true });
      f.band(u - 0.45, u + 0.45, 17.51, 17.72, 0.39, precast, -0.6);
    }
    f.band(0, w, 15.87, 16.35, 0.09, stone, -0.41);
    f.band(0, w, 16.35, 16.44, 0.14, FRONTAGE.brick[1], -0.42);
    for (let j = 0; j < 5; j++) {
      const x = 1 + (w - 2) * (j + 0.5) / 5;
      f.band(x - 0.19, x + 0.19, 16.44, 17.05, 0.09, stone, -0.32);
    }
  });
}

// Cut the Bank Street lights into both storeys of the nave. The same
// surveyed bays meet the lower wall and the roof, including the dogleg
// beside the north entrance. Leave the buttress footprints untouched.
const naveBays = new Set([7, 11, 15, 19, 23, 27, 31, 35]);
const reveal = 0.37;
function recessedNave(mass, ring) {
  return ring.flatMap((a, i) => {
    if (!naveBays.has(i)) return [a];
    const { point, length } = face(mass, a, ring[i + 1]);
    return [a, point(0, -reveal), point(length, -reveal)];
  });
}

function naveLight(mass, bricks, f) {
  const { point, length: w } = f;
  const x = w / 2, r = Math.min(1.05, w * 0.34);
  const sill = 3.48, spring = 10.65;
  const back = face(mass, point(0, -reveal), point(w, -reveal));
  opening(mass, back, x, r, sill, spring);
  lancetSurround(mass, bricks, f, r, 0, sill, spring, eaves);
}

// The nave and belfry share the same splayed stonework. The insert
// behind it is either a mullioned window or an open bank of blades.
function lancetSurround(mass, bricks, f, r, bottom, sill, spring, top, offset = 0) {
  const { band, rect, point, length: w } = f;
  const x = w / 2, peak = spring + 1.54 * r;
  const ashlar = (l, u, lo, hi) => {
    band(l, u, lo, hi, 0, stone, -reveal);
    brickFace(bricks, point(l), point(u), hi, stone, lo, { ...courses, offset: offset + l, rise: lo });
  };
  ashlar(0, w, bottom, sill);
  ashlar(0, w, peak, top);
  const foot = r + 0.105;
  mass.loft(rect(x - foot, x + foot, 0.16, -reveal), rect(x - foot, x + foot, -0.24, -reveal),
    sill - 0.18, sill + 0.018, precast, { cap: true });
  for (const side of [-1, 1]) {
    // The stone returns continue around the pointed head. Ten cuts
    // follow the same two arcs as the glass, with a projecting hood.
    const jamb = x + side * foot;
    if (side < 0) ashlar(0, jamb, sill, spring);
    else ashlar(jamb, w, sill, spring);
    const section = (t, a, b, front, rear) => {
      const clear = lancetSpan(r, t);
      const near = x + side * (clear + a);
      const far = b === null ? x + side * x : x + side * (clear + b);
      return rect(Math.min(near, far), Math.max(near, far), front, rear);
    };
    const lining = t => section(t, 0.008, 0.145, 0.052, -0.26);
    const hood = t => section(t, 0.064, 0.213, 0.185, 0.022);
    const wall = t => section(t, 0.105, null, 0, -reveal);
    const block = lining(0), course = (spring - sill) / 10;
    for (let j = 0; j < 10; j++) {
      const y = sill + j * course;
      mass.loft(block, block, y, y + course - 0.012, precast, { cap: true });
      const a = j / 10, b = (j + 1) / 10;
      const lo = spring + (peak - spring) * a, hi = spring + (peak - spring) * b;
      mass.loft(wall(a), wall(b), lo, hi, stone);
      mass.loft(lining(a), lining(b), lo, hi, precast);
      mass.loft(hood(a), hood(b), lo, hi, lintel, { cap: j === 9 });
    }
    band(jamb - 0.148, jamb + 0.148, spring - 0.17, spring, 0.213, cornice, -0.14);
  }
  band(x - 0.12, x + 0.12, peak - 0.05, peak + 0.14, 0.192, lintel);
}

// Follow the mapped buttresses along Bank. The rear hall shares the
// base of the sanctuary, but stops well short of the nave roof.
export function addFreemason(mass, bricks, { ring }, shingles) {
  mass.block(recessedNave(mass, ring), { top: hall, tone: stone, roof: slate, edges: false });
  const nave = [...ring.slice(0, 42), [116.8, 223.22], ring[70]];
  mass.block(recessedNave(mass, nave), { base: hall, top: eaves, tone: stone, roof: slate, edges: false });
  around(mass, ring, (f, i) => {
    const west = i >= 4 && i < 40;
    if ((!west && f.length < 1.55) || i === 49 || i === 50) return;
    const h = i < 41 ? eaves : hall;
    if (naveBays.has(i)) naveLight(mass, bricks, f);
    else if (i < 46 || i > 48) brickFace(bricks, f.point(0), f.point(f.length), h, stone, 0, courses);
    f.band(0, f.length, 0, 0.42, 0.12, cornice);
    f.band(0, f.length, h - 0.31, h, 0.2, precast);
  });
  // Close both ends of the nave. The short projecting north entrance
  // has its own lower ridge, visible all the way down Bank Street.
  around(mass, nave, (f, i) => {
    if (i >= 41) brickFace(bricks, f.point(0), f.point(f.length), eaves, stone, hall, courses);
  });
  const north = face(mass, [98.14, 222.94], [117.04, 222.94]);
  gable(mass, shingles, north, 9.45, 9.45, eaves, 20.34, 35.82);
  const south = face(mass, [117.04, 258.74], [98.14, 258.74]);
  gable(mass, shingles, south, 9.45, 9.45, eaves, 20.34, 0.44);
  for (const f of [north, south]) f.band(0, f.length, eaves - 0.32, eaves, 0.14, precast, -0.64);
  const porch = face(mass, [ring[42][0], ring[43][1]], [ring[44][0], ring[43][1]]);
  gable(mass, shingles, porch, porch.length / 2, porch.length / 2 + 0.23, hall, 13.15, 6.52);
  // Both halves of the mapped porch rake back slightly from its centre.
  porch.band(2.88, porch.length - 2.88, 0.03, hall, 0.005, stone, -0.32);
  const threshold = face(mass, porch.point(0, -0.092), porch.point(porch.length, -0.092));
  opening(mass, threshold, threshold.length / 2, 1.29, 0.05, 3.27, true);
  opening(mass, porch, porch.length / 2, 0.98, 5.71, 8.66);
  for (const i of [40, 41, 44, 45, 60, 68]) {
    const f = face(mass, ring[i], ring[i + 1]);
    opening(mass, f, f.length / 2, 0.92, 4.85, 7.81);
    windowBay(f, f.length / 2, 1.64, 1.17, 2.23, i);
  }
  for (const i of [40, 45]) {
    const f = face(mass, ring[i], ring[i + 1]);
    opening(mass, f, f.length / 2, 0.78, 10.24, 12.19);
  }
  const aisle = face(mass, ring[68], ring[69]);
  gable(mass, shingles, aisle, aisle.length / 2, aisle.length / 2 + 0.17, hall, 13.33, 16.89);
  diamond(mass, aisle, aisle.length / 2, hall + 1.22, [[1.03, 0.17, precast], [0.74, 0.21, lancet]]);
  // A continuous boxed eave closes the underside of the slate roof.
  // The buttresses project varying distances beyond it at the turn.
  const west = face(mass, [98.14, 258.74], [98.14, 222.94]);
  west.band(0, west.length, eaves - 0.34, eaves - 0.09, 0.045, cornice, -2.18);
  west.band(0, west.length, eaves - 0.16, eaves + 0.03, 0.125, precast, -0.19);
  for (const i of naveBays) {
    const pier = face(mass, ring[i - 2], ring[i - 1]);
    const w = pier.length;
    const cap = d => pier.rect(-d, w + d, d, -0.85);
    for (const y of [0.6, 11.8, eaves - 0.36]) {
      mass.loft(cap(0.1), cap(0.014), y, y + 0.19, precast, { cap: true, soffit: true });
    }
    pinnacle(mass, ...pier.point(w / 2, -0.39), eaves, 0.61);
  }
  for (const [u, v] of [[100.31, 258.53], [116.28, 258.07], [98.69, 223.38]]) {
    pinnacle(mass, u, v, eaves, 0.78);
  }
  opening(mass, face(mass, ring[0], ring[1]), 2.87, 0.89, 0.08, 3.17, true);
  parish(mass, ring, shingles);
  steeple(mass, bricks, ring, shingles);
}
