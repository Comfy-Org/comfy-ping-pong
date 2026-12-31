import { FRONTAGE as t } from '../materials.js';
import { around, balcony, brickFace, face, lights, sash } from './StreetFront.js';
import { edgeFrame } from './Frontage.js';
import { gableRakes } from './FreemasonJoinery.js';
import { doors, fanlight, roundel } from './NorthTrim.js';
import { roofSheets } from './parts.js';

const { bronze, brick, cornice, lintel, masonry, precast, recess, roofs, slate, stationBrick } = t;
const belt = 4.38, parapet = 15.84, corniceBase = parapet - 0.96;

// The clipped corner has a full round arch. The wider warehouse
// openings spring from the same brick piers but have shallow heads.
function arch(mass, glass, f, entry, seed) {
  const x = f.length / 2, r = entry ? 1.26 : Math.min(1.87, x - 0.53);
  const y = entry ? 2.69 : 3.16, rise = entry ? r : 0.43;
  const trim = entry ? precast : masonry[2], depth = entry ? 0.27 : 0.14;
  lights(glass, f, x - r, x + r, entry ? 0.46 : 0.85, y, entry ? 2 : 4, bronze, seed);
  if (entry) {
    doors(f, x, r - 0.05, bronze, y - 0.08);
    fanlight(mass, f, x, y, r, bronze, 0.14);
    // Three brick risers fit between the doors and the building line.
    for (let j = 0; j < 3; j++) {
      const nose = 1.08 - j * 0.31, level = 0.15 * (j + 1);
      f.band(x - r, x + r, level - 0.15, level - 0.045, nose, stationBrick);
      f.band(x - r, x + r, level - 0.045, level, nose + 0.018, masonry[0]);
    }
  } else {
    f.band(x - r - 0.13, x + r + 0.13, 0.7, 0.85, 0.18, masonry[2]);
    f.panel(x - r, x + r, 2.24, 2.33, bronze, 0.102);
  }
  const trimWidth = entry ? 0.29 : 0.17;
  for (const a of [x - r - trimWidth, x + r]) f.band(a, a + trimWidth, entry ? 0 : 0.85, y, depth, trim);
  const cut = (s, extra) => Math.max(0.005, (r + extra) * Math.sqrt(1 - s * s));
  const n = entry ? 12 : 5;
  for (let j = 0; j < n; j++) {
    const a = Math.sin(j * Math.PI / (2 * n)), b = Math.sin((j + 1) * Math.PI / (2 * n));
    const pane = s => f.rect(x - cut(s, 0), x + cut(s, 0), 0.083, 0);
    mass.loft(pane(a), pane(b), y + rise * a, y + rise * b, recess);
    for (const side of [-1, 1]) {
      const section = s => {
        const u = x + side * cut(s, 0);
        const v = x + side * cut(s * rise / (rise + trimWidth), trimWidth);
        return f.rect(Math.min(u, v), Math.max(u, v), depth, 0);
      };
      mass.loft(section(a), section(b), y + rise * a, y + rise * b, trim);
    }
  }
  const w = cut(rise / (rise + trimWidth), trimWidth);
  mass.loft(f.rect(x - w, x + w, depth, 0), f.rect(x - 0.04, x + 0.04, depth, 0),
    y + rise, y + rise + trimWidth, trim, { cap: true });
}

// Carry the running bond round both jambs of a recessed window stack.
function reveal(bricks, upper, { point }, a, b, l, r, depth, base, top, tone) {
  const cut = [point(a), point(l), point(l, -depth), point(r, -depth), point(r), point(b)];
  upper.push(...cut.slice(1, -1));
  let offset = a;
  for (let i = 1; i < cut.length; i++) {
    brickFace(bricks, cut[i - 1], cut[i], top, i === 3 ? masonry[2] : tone, base, { offset, rise: base });
    offset += edgeFrame(cut[i - 1], cut[i]).length;
  }
}

// Span the gaps between jambs with brick right out to the facade.
// The shallow arch projects beyond the bond and returns to the glazing.
function windowHead(mass, f, mid, half, head, depth) {
  const cut = (w, front) => f.rect(mid - w, mid + w, front, -depth);
  mass.loft(cut(half, -depth + 0.08), cut(half * 0.42, -depth + 0.08), head, head + 0.1, bronze);
  for (const side of [-1, 1]) {
    const rim = w => {
      const a = mid + side * w, b = mid + side * (half + 0.1);
      return f.rect(Math.min(a, b), Math.max(a, b), 0.078, -depth);
    };
    mass.loft(rim(half), rim(half * 0.42), head, head + 0.1, masonry[1], { soffit: true });
  }
  mass.loft(cut(half + 0.1, 0.078), cut(half * 0.42, 0.078),
    head + 0.1, head + 0.23, masonry[1], { cap: true, soffit: true });
}

function loftBay(mass, bricks, glass, f, upper, a, b, balconyBay, seed, corner) {
  const width = Math.min(corner ? 3.12 : 4.12, b - a - 1.04), x = (a + b) / 2;
  const count = width > 3.6 ? 3 : width > 2.6 ? 2 : 1;
  const pitch = Math.min(1.68, width / count);
  const depth = balconyBay ? 0.36 : 0.21;
  // Each tall opening has its own brick returns. Align the stone
  // sills across the group but leave solid piers between the lights.
  for (let j = 0; j < count; j++) {
    const mid = x + (j - (count - 1) / 2) * pitch, half = (pitch - 0.31) / 2;
    const l = mid - half, r = mid + half;
    reveal(bricks, upper, f, j ? mid - pitch / 2 : a, j === count - 1 ? b : mid + pitch / 2,
      l, r, depth, belt, corniceBase, brick[0]);
    const frame = face(mass, f.point(l, -depth), f.point(r, -depth));
    const spandrel = (base, top) => {
      f.band(l, r, base, top, 0, brick[0], -depth);
      brickFace(bricks, f.point(l), f.point(r), top, brick[0], base, { offset: l, rise: base - belt });
    };
    let bottom = belt;
    for (let k = 0; k < 3; k++) {
      const floor = belt + 0.2 + k * 3.44, head = floor + 2.71;
      const low = balconyBay ? floor : floor + 0.51;
      lights(glass, frame, 0, half * 2, low, head, 1, bronze, seed + j + k);
      frame.band(0, half * 2, head - 0.62, head - 0.55, 0.12, bronze);
      if (!balconyBay) f.band(l - 0.07, r + 0.07, low - 0.13, low, 0.09, masonry[1], -depth);
      const sill = low - (balconyBay ? 0.19 : 0.13);
      if (sill - bottom > 0.02) spandrel(bottom, sill);
      windowHead(mass, f, mid, half, head, depth);
      bottom = head + 0.1;
    }
    spandrel(bottom, corniceBase);
  }
  if (balconyBay) {
    for (let k = 0; k < 3; k++) {
      const floor = belt + 0.2 + k * 3.44;
      f.band(x - width / 2, x + width / 2, floor - 0.19, floor, 0, cornice, -depth);
      balcony(f, x, width + 0.22, floor, 1.18);
    }
  }
}

// Cut the entrance back into the diagonal, including the return walls.
// The full flight and the door surround stay behind the brick apron.
function warehouse(mass, bricks, glass, decks, ring) {
  const corner = 9;
  const portal = face(mass, ring[corner], ring[corner + 1]);
  const a = portal.length / 2 - 1.81, b = a + 3.62;
  const inset = [portal.point(a), portal.point(a, -1.1), portal.point(b, -1.1), portal.point(b)];
  const base = [...ring.slice(0, corner + 1), ...inset, ...ring.slice(corner + 1)];
  mass.block(base, { top: belt, tone: stationBrick });
  const upper = [];
  roofSheets(decks, ring, parapet + 0.028, 14, 0.82);
  around(mass, base, (f, i) => {
    brickFace(bricks, f.point(0), f.point(f.length), belt, stationBrick, 0, {});
    if (i === corner + 2) arch(mass, glass, f, true, 0);
  });
  around(mass, ring, (f, i) => {
    const { length: w, band, point } = f;
    upper.push(point(0));
    const loft = i !== ring.length - 1 && w >= 3;
    const start = loft ? corniceBase : belt;
    brickFace(bricks, point(0), point(w), parapet, brick[0], start, { rise: start - belt });
    band(-0.05, w + 0.05, parapet - 0.26, parapet + 0.24, 0.12, masonry[1], -0.34);
    band(-0.07, w + 0.07, parapet + 0.24, parapet + 0.34, 0.18, precast, -0.39);
    if (!loft) return;
    band(0, w, belt - 0.17, belt + 0.06, 0.2, precast);
    band(0, w, parapet - 0.41, parapet - 0.26, 0.24, masonry[1]);
    if (Math.abs(i - corner) <= 1) band(0, w, 12.09, 12.23, 0.13, precast);
    // Stepped brick corbels beneath the continuous coping.
    const teeth = Math.round(w / 1.54);
    for (let k = 0; k < teeth; k++) {
      const u = (k + 0.5) * w / teeth;
      mass.loft(f.rect(u - 0.12, u + 0.12, 0.15, 0), f.rect(u - w / (2 * teeth), u + w / (2 * teeth), 0.24, 0),
        corniceBase, parapet - 0.41, masonry[1], { soffit: true });
    }
    const count = Math.round(w / 5.1), pitch = w / count;
    for (let j = 0; j < count; j++) {
      const x = pitch * (j + 0.5), l = x - pitch / 2, r = x + pitch / 2;
      const balconyBay = (i === 4 || i === 14) && j % 2 === 1;
      if (i !== corner) arch(mass, glass, face(mass, point(l), point(r)), false, j);
      if (j) band(l - 0.19, l + 0.19, belt + 0.07, parapet - 0.41, 0.13, masonry[1]);
      loftBay(mass, bricks, glass, f, upper, l, r, balconyBay, i + j, i === corner);
    }
  });
  mass.block(upper, { base: belt, top: corniceBase, tone: brick[0], edges: false, soffit: true });
  mass.block(ring, { base: corniceBase, top: parapet, tone: brick[0], roof: roofs[1], soffit: true });
}

// Measure both the entrances and their paving from the same break
// in the Boush wall. The upper floor bridges both recessed vestibules.
const join = 18, streetBays = 7, doorBays = [2, 5];
const doorHalf = 1.32, doorDepth = 1.46;
export function courtEntries(ring) {
  const pitch = (edgeFrame(ring[18], ring[19]).length - join) / streetBays;
  return { centres: doorBays.map(j => join + (j + 0.5) * pitch), doorHalf, doorDepth };
}

function vestibule(mass, glass, f, x) {
  const { band, point, rect } = f;
  const entry = face(mass, point(x - doorHalf, -doorDepth), point(x + doorHalf, -doorDepth));
  lights(glass, entry, 0, 2 * doorHalf, 0.04, 2.49, 2, bronze);
  doors(entry, doorHalf, 1.27, bronze);
  lights(glass, entry, 0, 2 * doorHalf, 2.49, 3.21, 4, bronze);
  for (const a of [x - doorHalf - 0.3, x + doorHalf]) {
    band(a, a + 0.3, 0, 3.25, 0.09, precast, -doorDepth);
    band(a - 0.06, a + 0.36, 0, 0.51, 0.15, cornice, -0.24);
  }
  band(x - 1.77, x + 1.77, 3.21, 3.45, 0.28, lintel, -doorDepth);
  const canvas = t.awnings[2];
  mass.loft(rect(x - 1.71, x + 1.71, 1.43, -0.08), rect(x - 1.71, x + 1.71, 0.12, -0.08),
    2.86, 3.32, canvas, { cap: true, soffit: true });
  band(x - 1.71, x + 1.71, 2.7, 2.86, 1.43, canvas, 1.34);
}

// A pitched cross roof runs back into the main hip above each oriel.
// Return the two rake boards along the slope to close the roof edges.
function bayRoof(mass, f, x, top) {
  const { rect, band } = f;
  const half = 2.18, rise = 1.94;
  const gable = w => rect(x - w, x + w, 0.92, -6.42);
  band(x - half, x + half, top - 0.2, top + 0.04, 1.09, lintel, -0.6);
  mass.loft(gable(half), gable(0.04), top, top + rise, precast, { cap: true, soffit: true });
  for (const side of [-1, 1]) {
    const strip = (d, front, back) => rect(x + d * side - 0.13, x + d * side + 0.13, front, back);
    mass.loft(strip(half, 1.08, -6.48), strip(0, 1.08, -6.48), top, top + rise, slate, { cap: true });
    mass.loft(strip(half, 1.14, 0.91), strip(0, 1.14, 0.91), top, top + rise, lintel, { cap: true });
  }
  band(x - 0.54, x + 0.54, top + 0.28, top + 1.03, 0.95, lintel, 0.91);
  for (let i = 0; i < 4; i++) {
    const y = top + 0.37 + i * 0.15;
    f.panel(x - 0.42, x + 0.42, y, y + 0.09, slate, 0.97);
  }
}

// The end bays of the lower wing project above the base course.
// Fold the backing wall itself so there is no glass behind the returns.
function bay(mass, glass, f, upper, x, top) {
  const box = d => [f.point(x - 1.86 - d), f.point(x - 1.14 - d, 0.83 + d),
    f.point(x + 1.14 + d, 0.83 + d), f.point(x + 1.86 + d)];
  const shell = box(0);
  upper.push(...shell);
  mass.loft(box(-0.32), shell, 3, 3.45, precast, { soffit: true });
  for (let j = 0; j < 3; j++) {
    const side = face(mass, shell[j], shell[j + 1]);
    side.panel(0, side.length, 3.45, top, precast, 0.018, lintel);
    for (let k = 0; k < 3; k++) {
      const y = 3.49 + k * 3.12;
      sash(glass, side, side.length / 2, side.length - 0.34, y + 0.5, y + 2.57, j + k);
      side.band(0, side.length, y + 0.34, y + 0.49, 0.15, lintel);
    }
    side.band(0, side.length, top - 0.27, top + 0.03, 0.14, lintel, -0.28);
  }
  bayRoof(mass, f, x, top);
}

// Stations south along Boush and depths west into the block. Square
// the eaves to that wall, keeping both steps on Brooke and the two
// clipped inside corners. The north end dies into the higher parapet.
function courtRoof(mass, decks, front, top) {
  const p = (s, d) => front.point(s, -d);
  const edge = [
    p(0, -0.46), p(38.08, -0.46), p(38.08, 14.88), p(36.89, 14.88),
    p(36.89, 55.4), p(34.62, 55.4), p(34.62, 58.9), p(-32.7, 58.9),
    p(-32.7, 42.71), p(19.12, 42.71), p(21.24, 41.41), p(21.24, 17.44),
    p(19.51, 16.04), p(0, 16.04),
  ];
  const east = p(29.06, 7.79), west = p(29.06, 50.8);
  const abutment = p(0, 7.79), hip = p(-24.61, 50.8);
  const ridge = [abutment, east, east, east, west, west, west, hip, hip, west, west, east, east, abutment];
  mass.block(edge, { base: top - 0.21, top, tone: lintel, roof: slate, edges: false, soffit: true });
  // A single slope per eave, including triangular hips at the jogs.
  // Adjacent sheets share the full diagonal from fascia to ridge.
  for (let i = 0; i < edge.length - 1; i++) {
    const a = edge[i], b = edge[i + 1], l = ridge[i], r = ridge[i + 1];
    const span = edgeFrame(a, b).length;
    const run = ((b[0] - a[0]) * (l[1] - a[1]) - (b[1] - a[1]) * (l[0] - a[0])) / span;
    roofSheets(decks, l === r ? [a, b, l] : [a, b, r, l], top + 0.012, 0, 2.68, 3.18 / run, slate);
  }
}

// Project the centre of the short Brooke return above the two
// shoulders of the hip. The rakes run back into the main roof.
function brookeGable(mass, decks, f, top) {
  const x = f.length / 2, half = 5.08, rise = 2.84;
  const base = top + 0.16, peak = base + rise;
  f.band(x - half, x + half, top - 0.35, base, 0.86, lintel, -0.12);
  const cut = w => f.rect(x - w, x + w, 0.71, -7.91);
  mass.loft(cut(half), cut(0.015), base, peak, slate, { cap: true });
  for (let j = 0; j < 13; j++) {
    const row = t => {
      const w = half * (1 - t / 13);
      return f.rect(x - w, x + w, 0.78 - (t - j) * 0.046, 0.69);
    };
    mass.loft(row(j), row(j + 0.95), base + rise * j / 13, base + rise * (j + 0.95) / 13,
      roofs[1], { soffit: true });
  }
  const rake = gableRakes(mass, f, x, half, base, peak);
  rake(-0.21, 0, 0.94, 0.64, lintel);
  rake(0, 0.075, 1, -7.91, slate);
  for (const side of [-1, 1]) {
    const eave = x + side * half;
    const [a, b] = side > 0 ? [1, -7.91] : [-7.91, 1];
    roofSheets(decks, [f.point(eave, a), f.point(eave, b), f.point(x, b), f.point(x, a)],
      base + 0.09, 0, 2.68, rise / half, slate);
  }
  roundel(mass, f, x, base + 1.07, 0.74, 0.83, lintel);
  roundel(mass, f, x, base + 1.07, 0.61, 0.86, slate);
}

// The lower wings turn down Brooke around the open motor court.
// Pull alternate upper bays in behind the brick face for the galleries.
function wings(mass, bricks, glass, decks, ring, entries) {
  const top = 12.88, floor = 3.12;
  const front = face(mass, ring[0], ring[1]);
  const base = [ring[0]];
  for (const station of entries) {
    const x = station - join;
    base.push(front.point(x - doorHalf), front.point(x - doorHalf, -doorDepth),
      front.point(x + doorHalf, -doorDepth), front.point(x + doorHalf));
    vestibule(mass, glass, front, x);
  }
  base.push(...ring.slice(1));
  around(mass, base, ({ length, point }) => {
    if (length >= 3) brickFace(bricks, point(0), point(length), 3.45, masonry[2]);
  });
  mass.block(base, { top: 3.45, tone: masonry[2] });
  const upper = [];
  around(mass, ring, (f, i) => {
    const { length: w, point, band } = f;
    upper.push(point(0));
    if (i === ring.length - 1 || w < 3.6) return;
    const street = i < 8, n = i === 0 ? streetBays : Math.max(1, Math.round(w / 5.23)), pitch = w / n;
    band(0, w, 3.29, 3.48, 0.24, precast);
    band(0, w, top - 0.39, top - 0.21, 0.22, cornice, -1.32);
    for (let j = 0; j < n; j++) {
      const x = (j + 0.5) * pitch, a = j * pitch, b = a + pitch;
      const gallery = street && j % 3 === 1 && j < n - 1;
      if (i !== 0 || !doorBays.includes(j)) {
        sash(glass, f, x, 2.26, 0.79, 2.86, i + j);
        if (street) band(x - 1.29, x + 1.29, 0.61, 0.78, 0.1, precast);
      }
      if ((i === 0 || i === 3) && (j === 0 || j === n - 1)) {
        brickFace(bricks, point(a), point(x - 1.86), top, masonry[0], 3.45, { offset: a });
        bay(mass, glass, f, upper, x, top);
        brickFace(bricks, point(x + 1.86), point(b), top, masonry[0], 3.45, { offset: x + 1.86 });
        continue;
      }
      // Pull the paired sash stacks inside the brick piers, including
      // the spandrels and the full depth of each masonry return.
      if (!gallery && (i === 0 || i === 1 || i === 3)) {
        const l = x - 1.64, r = x + 1.64;
        reveal(bricks, upper, f, a, b, l, r, 0.46, 3.45, top, masonry[0]);
        for (let k = 0; k < 3; k++) {
          const y = 3.49 + k * floor;
          for (const d of [-0.72, 0.72]) sash(glass, f, x + d, 1.18, y + 0.54, y + 2.56, j + k, -0.46);
          band(l, r, y + 0.39, y + 0.54, 0.1, precast, -0.47);
          band(l, r, y + 2.65, y + 2.88, -0.21, masonry[1], -0.47);
        }
        continue;
      }
      if (gallery) {
        upper.push(point(a), point(a, -1.28), point(b, -1.28), point(b));
        brickFace(bricks, point(a), point(a, -1.28), top, masonry[0], 3.45, { offset: a });
        brickFace(bricks, point(b, -1.28), point(b), top, masonry[0], 3.45, { offset: b - 1.28 });
      }
      const wall = gallery ? face(mass, point(a, -1.28), point(b, -1.28)) : f;
      const left = gallery ? 0 : a;
      brickFace(bricks, wall.point(left), wall.point(left + pitch), top,
        gallery ? brick[1] : masonry[0], 3.45, { offset: a });
      for (let k = 0; k < 3; k++) {
        const y = 3.49 + k * floor;
        if (gallery) {
          lights(glass, wall, 0.86, pitch - 0.86, y, y + 2.54, 3, lintel, j + k);
          balcony(wall, pitch / 2, pitch - 0.22, y, 1.32);
        } else {
          sash(glass, f, x, 2.18, y + 0.56, y + 2.53, i + j + k);
          if (street) band(x - 1.24, x + 1.24, y + 0.43, y + 0.55, 0.19, precast);
        }
      }
    }
  });
  mass.block(upper, { base: 3.45, top, tone: masonry[0], roof: roofs[1], soffit: true });
  courtRoof(mass, decks, front, top);
  brookeGable(mass, decks, face(mass, ring[1], ring[2]), top);
}

export function boushCourt(mass, bricks, glass, decks, ring) {
  const east = face(mass, ring[18], ring[19]).point(join);
  const court = face(mass, ring[4], ring[5]).point(19.3);
  warehouse(mass, bricks, glass, decks, [court, ...ring.slice(5, 19), east]);
  wings(mass, bricks, glass, decks, [east, ...ring.slice(19), ...ring.slice(0, 5), court], courtEntries(ring).centres);
}
