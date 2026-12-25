import { PlaneGeometry } from 'three';
import { FRONTAGE } from '../materials.js';
import { around, brickFace, face, lights } from './StreetFront.js';
import { brickPanel, roofSheets } from './parts.js';

const { masonry, cornice, lintel, patina, slate, lancet, precast, bronze, recess } = FRONTAGE;
const granite = FRONTAGE.stone, eaves = 13.45, ridge = 22.83;

// Sweep a masonry arch from the spring line. Each half is a strip
// with a real soffit, so the same stones can span an open porch.
function arch(mass, f, x, spring, radius, width, depth, back, tone, lower = false) {
  const outer = radius + width;
  const span = (r, y) => Math.sqrt(Math.max(0, r * r - y * y));
  const section = (y, side) => {
    const a = side * span(radius, y), b = side * Math.max(0.002, span(outer, y));
    return f.rect(x + Math.min(a, b), x + Math.max(a, b), depth, back);
  };
  const strip = (a, b, side) => {
    const [from, to] = lower ? [b, a] : [a, b];
    mass.loft(section(from, side), section(to, side), spring + (lower ? -from : from),
      spring + (lower ? -to : to), tone);
  };
  for (const side of [-1, 1]) {
    for (let i = 0; i < 10; i++) {
      strip(radius * Math.sin(i * Math.PI / 20), radius * Math.sin((i + 1) * Math.PI / 20), side);
    }
    for (let i = 0; i < 4; i++) strip(radius + width * i / 4, radius + width * (i + 1) / 4, side);
  }
}

function roundLight(mass, f, x, sill, spring, r, depth = 0.08, wheel = false) {
  const span = a => f.rect(x - r * Math.cos(a), x + r * Math.cos(a), depth, 0);
  f.band(x - r, x + r, sill, spring, depth, lancet);
  for (let i = 0; i < 10; i++) {
    const a = i * Math.PI / 20, b = (i + 1) * Math.PI / 20;
    mass.loft(span(a), span(b), spring + r * Math.sin(a), spring + r * Math.sin(b), lancet);
  }
  const trim = Math.min(0.15, r * 0.24);
  arch(mass, f, x, spring, r, trim, depth + 0.13, 0, precast);
  for (const a of [x - r - trim, x + r]) f.band(a, a + trim, sill, spring, depth + 0.13, precast);
  f.panel(x - r, x + r, sill, spring, recess, depth + 0.012, lancet);
  if (wheel) return;
  f.band(x - r, x + r, spring - 0.046, spring + 0.046, depth + 0.07, cornice);
  f.band(x - 0.045, x + 0.045, sill, spring + r, depth + 0.076, cornice);
}

// Courses and window groupings follow the Bute Street elevation.
// The inner faces of the towers only emerge above the nave roof.
function tower(mass, bricks, glass, front, x, width, tall) {
  const r = width / 2, h = tall ? 27.6 : 14.04;
  const cap = span => front.rect(x - span, x + span, -r + span, -r - span);
  const plan = cap(r);
  mass.block(plan, { top: h, tone: granite, edges: false });
  around(mass, plan, (f, i) => {
    const { point, band } = f;
    const outer = i === 0 || i === (tall ? 3 : 1);
    const base = outer ? 0 : eaves;
    brickFace(bricks, point(0), point(width), h, granite, base, { scale: 2.28, rise: base });
    if (outer) {
      for (const sill of [1.14, 5.38]) {
        const head = sill + 3.02;
        band(r - 1.88, r + 1.88, sill, head, 0.046, recess);
        lights(glass, f, r - 1.75, r + 1.75, sill, head, 3, bronze);
        for (const u of [-1.75, -0.58, 0.58, 1.75]) band(r + u - 0.118, r + u + 0.118, sill, head, 0.19, precast);
        band(r - 1.8, r + 1.8, head - 0.94, head - 0.82, 0.13, bronze);
        for (const y of [sill - 0.2, head]) band(r - 1.98, r + 1.98, y, y + 0.2, 0.23, lintel);
      }
      roundLight(mass, f, r, 9.68, 10.65, 1.65);
    }
    if (tall) {
      roundLight(mass, f, r, 13.71, 20.06, 1.86);
      band(r - 1.86, r + 1.86, 16.41, 16.66, 0.2, precast);
      band(r - 0.112, r + 0.112, 13.71, 20.06, 0.21, precast);
      for (const u of [r - 0.91, r + 0.91]) roundLight(mass, f, u, 19.75, 20.11, 0.72, 0.15);
      for (let j = 0; j < 4; j++) roundLight(mass, f, 1.19 + j * (width - 2.38) / 3, 23.27, 24.86, 0.4);
    }
  });
  for (const y of [0.77, 4.78, 9.02, 12.84, ...(tall ? [22.38, 25.69] : []), h - 0.34]) {
    mass.loft(cap(r + 0.14), cap(r + 0.29), y, y + 0.15, cornice, { soffit: true });
    mass.block(cap(r + 0.29), { base: y + 0.15, top: y + 0.31, tone: lintel, edges: false });
  }

  // The roofs flare at the springing. Stone gablets rise in front
  // of the copper, with cylindrical corner turrets on the tall tower.
  const rise = tall ? 8.7 : 4.05;
  mass.loft(cap(r + 0.1), cap(r - 0.49), h, h + 0.7, patina, { soffit: true });
  mass.loft(cap(r - 0.49), cap(0.085), h + 0.7, h + rise, patina, { cap: true });
  mass.loft(cap(0.12), cap(0.026), h + rise, h + rise + 0.78, bronze, { cap: true });
  around(mass, plan, (f, i) => {
    if (!tall && i !== 0) return;
    const box = a => f.rect(r - a, r + a, 0.08, -1.1);
    mass.block(box(1.24), { base: h, top: h + 1.35, tone: granite });
    mass.loft(box(1.24), box(0.055), h + 1.35, h + 2.54, granite, { cap: true });
    roundLight(mass, f, r, h + 0.05, h + 1.04, 0.72, 0.14);
  });
  for (const u of [-1, 1]) for (const v of [-1, 1]) {
    const post = radius => Array.from({ length: 16 }, (_, i) => {
      const a = i * Math.PI / 8;
      return front.point(x + u * (r - 0.18) + radius * Math.cos(a), -r + v * (r - 0.18) - radius * Math.sin(a));
    });
    const size = tall ? 0.52 : 0.27;
    const top = h + (tall ? 2.52 : 0.67);
    mass.block(post(size), { base: 12.93, top, tone: granite, edges: false });
    for (const y of tall ? [22.58, 25.88, h, top - 0.25] : [top - 0.25]) {
      mass.loft(post(size), post(size + 0.1), y, y + 0.22, precast, { cap: true });
    }
    mass.loft(post(size + 0.18), post(size), top, top + 0.28, patina, { soffit: true });
    mass.loft(post(size), post(0.018), top + 0.28, top + (tall ? 3.36 : 1.35), patina, { cap: true });
  }
}

// The three openings share a recessed back wall. Build the head
// over each void in horizontal sections, leaving the arcade open.
function arcade(mass, glass, front, l, r) {
  const { point, rect, band } = front;
  const span = (r - l) / 3, radius = span / 2 - 0.29;
  const wall = face(mass, point(l, -2.14), point(r, -2.14));
  band(l, r, 0, 4.78, -2.14, recess, -2.34);
  band(l, r, 0, 0.09, 0, cornice, -2.14);
  for (let j = 0; j < 3; j++) {
    const mid = span * (j + 0.5), x = l + mid;
    lights(glass, wall, mid - 1.04, mid + 1.04, 0.15, 3.42, 2, bronze, j);
    wall.band(mid - 1.04, mid + 1.04, 2.48, 2.6, 0.13, bronze);
    for (const side of [-1, 1]) {
      const edge = x + span / 2 * side;
      const half = angle => {
        const u = x + side * radius * Math.cos(angle);
        return rect(Math.min(edge, u), Math.max(edge, u), -0.12, -2.16);
      };
      const y = angle => 2.59 + radius * Math.sin(angle);
      for (let i = 0; i < 10; i++) {
        const a = i * Math.PI / 20, b = (i + 1) * Math.PI / 20;
        mass.loft(half(a), half(b), y(a), y(b), granite);
      }
    }
    arch(mass, front, x, 2.59, radius, 0.28, 0.08, -0.19, granite);
    arch(mass, front, x, 2.59, radius + 0.26, 0.056, 0.11, 0, lintel);
  }
  for (let i = 1; i < 3; i++) {
    const x = l + span * i;
    band(x - 0.39, x + 0.39, 0.09, 0.91, 0.035, precast, -0.77);
    band(x - 0.46, x + 0.46, 2.38, 2.59, 0.12, lintel, -0.84);
    for (const u of [x - 0.18, x + 0.18]) {
      const shaft = radius => Array.from({ length: 12 }, (_, j) =>
        point(u + radius * Math.cos(j * Math.PI / 6), -0.33 - radius * Math.sin(j * Math.PI / 6)));
      mass.loft(shaft(0.2), shaft(0.154), 0.91, 2.14, precast);
      mass.loft(shaft(0.154), shaft(0.26), 2.14, 2.38, lintel);
    }
  }
  band(l, r, 2.59 + radius, 4.65, -0.12, granite, -2.16);
  band(l - 0.14, r + 0.14, 4.65, 4.91, 0.18, lintel, -2.16);
}

function gableFace(bricks, f, tone, scale) {
  const wall = brickPanel(f.length, ridge - eaves, tone, { scale, rise: eaves });
  wall.attributes.position.setX(0, 0);
  wall.attributes.uv.setX(0, wall.attributes.uv.getX(1) / 2);
  wall.setIndex([0, 2, 3]);
  const [u, v] = f.point(f.length / 2, 0.017), [a, b] = f.point(0, 0.017);
  bricks.add(wall, u, (ridge + eaves) / 2, v, Math.atan2(v - b, a - u));
}

function gable(mass, bricks, glass, front, l, r) {
  const { band, point, rect, length: w } = front;
  const x = w / 2;
  const f = face(mass, point(0, -0.93), point(w, -0.93));
  band(l, r, 4.91, eaves, -0.93, granite, -2.16);
  brickFace(bricks, f.point(l), f.point(r), eaves, granite, 4.91, { scale: 2.28, rise: 4.91 });
  mass.loft(rect(0, w, -0.93, -1.63), rect(x - 0.02, x + 0.02, -0.93, -1.63),
    eaves, ridge, granite, { cap: true });
  gableFace(bricks, f, granite, 2.28);
  for (const side of [-1, 1]) {
    const rake = t => f.rect(t - 0.15, t + 0.15, 0.21, -0.27);
    mass.loft(rake(x + side * x), rake(x), eaves, ridge + 0.27, masonry[1], { cap: true });
  }
  // Four lower lights and the wheel window inside its larger arch.
  lights(glass, f, x - 4.04, x + 4.04, 5.04, 8.4, 4, bronze);
  for (let i = -2; i <= 2; i++) f.band(x + 2.02 * i - 0.1, x + 2.02 * i + 0.1, 5, 8.46, 0.22, precast);
  f.band(l, r, 8.4, 8.78, 0.28, lintel);
  const y = 12.28;
  roundLight(mass, f, x, 8.81, y, 3.88, 0.08, true);
  arch(mass, f, x, y, 4.06, 0.39, 0.17, 0.03, masonry[1]);
  for (const lower of [true, false]) arch(mass, f, x, y, 2.04, 0.21, 0.34, 0.08, precast, lower);
  // Terminate the spokes inside the stone ring.
  f.band(x - 0.08, x + 0.08, 8.78, y - 2.12, 0.23, precast);
  f.band(x - 0.08, x + 0.08, y + 2.12, y + 3.88, 0.23, precast);
  for (const side of [-1, 1]) {
    const mid = x + side * 3;
    f.band(mid - 0.88, mid + 0.88, y - 0.08, y + 0.08, 0.23, precast);
    const bar = d => f.rect(x + side * d - 0.09, x + side * d + 0.09, 0.23, 0.07);
    mass.loft(bar(1.51), bar(2.76), y + 1.51, y + 2.76, precast);
    f.band(x + side * 2.21 - 0.09, x + side * 2.21 + 0.09, 8.78, y, 0.23, precast);
  }
  for (const d of [-0.91, 0, 0.91]) roundLight(mass, f, x + d, 17.45, d ? 18.64 : 19.43, 0.31);
}

// The long red brick side faces Saint Pauls. Leave a full reveal at
// each paired opening and align the bond across the spandrels.
function naveWall(mass, bricks, glass, a, b) {
  const f = face(mass, a, b);
  const { point, band, length } = f;
  const n = Math.round(length / 4.34), pitch = length / n;
  const fill = (l, r, y, h) => {
    band(l, r, y, h, 0, masonry[0], -0.47);
    brickFace(bricks, point(l), point(r), h, masonry[0], y, { offset: l, rise: y });
  };
  band(0, length, 0, 0.71, 0.08, masonry[2], -0.48);
  for (const [bottom, sill, head] of [[0.71, 1.28, 4.68], [4.68, 7.41, 10.28]]) {
    fill(0, length, bottom, sill);
    for (let i = 0; i < n; i++) {
      const x = (i + 0.5) * pitch;
      fill(x - pitch / 2, x - 1.28, sill, head);
      fill(x + 1.28, x + pitch / 2, sill, head);
      const inset = face(mass, point(x - 1.28, -0.36), point(x + 1.28, -0.36));
      lights(glass, inset, 0, 2.56, sill, head, 2, bronze, i);
      inset.band(0, 2.56, head - 1.05, head - 0.93, 0.17, bronze);
      band(x - 0.085, x + 0.085, sill, head, -0.1, bronze, -0.38);
      band(x - 1.39, x + 1.39, sill - 0.16, sill, 0.12, precast, -0.41);
      band(x - 1.33, x + 1.33, head, head + 0.24, 0.049, masonry[2]);
    }
  }
  fill(0, length, 10.28, eaves);
  band(0, length, eaves - 0.51, eaves - 0.26, 0.18, masonry[2]);
  band(0, length, eaves - 0.26, eaves, 0.36, bronze);
}

function naveRoof(mass, bricks, shingles, front) {
  const mid = front.length / 2, half = mid + 0.35;
  const rear = face(mass, front.point(front.length, -26.26), front.point(0, -26.26));
  gableFace(bricks, rear, masonry[0], 1);
  brickFace(bricks, rear.point(0), rear.point(rear.length), eaves, masonry[0], 8.64);
  const section = r => front.rect(mid - r, mid + r, -1.49, -26.26);
  mass.loft(section(half), section(0.03), eaves - 0.08, ridge - 0.08, slate, { cap: true, soffit: true });
  for (const side of [-1, 1]) {
    const roof = new PlaneGeometry();
    const { position, uv } = roof.attributes;
    for (let i = 0; i < 4; i++) {
      const depth = (i % 2 ? side : -side) > 0 ? 26.29 : 1.47;
      const [x, z] = front.point(i < 2 ? mid : mid + side * half, -depth);
      position.setXYZ(i, x, i < 2 ? ridge : eaves, z);
      uv.setXY(i, depth / 4.8, i < 2 ? Math.hypot(half, ridge - eaves) / 2.8 : 0);
    }
    roof.setIndex([0, 1, 2, 2, 1, 3]);
    roof.computeVertexNormals();
    shingles.add(roof);
  }
  front.band(mid - 0.126, mid + 0.126, ridge - 0.18, ridge + 0.08, -1.43, slate, -26.37);
}

// Step the two-storey flat roof down behind the main gable. Follow
// the surveyed jogs beside the drive instead of bridging them with a hip.
function rearWing(mass, bricks, glass, decks, ring) {
  const top = 8.64;
  mass.block(ring, { top, tone: masonry[0], edges: false });
  roofSheets(decks, ring, top + 0.024, 0);
  around(mass, ring, (wall, i) => {
    const { length, band, point } = wall;
    if (i === 3) return;
    brickFace(bricks, point(0), point(length), top + 0.62, masonry[0], 0, { scale: 1 });
    band(0, length, 0, 0.56, 0.11, masonry[2]);
    band(0, length, top, top + 0.62, 0, masonry[0], -0.41);
    band(-0.08, length + 0.08, top + 0.62, top + 0.8, 0.11, precast, -0.49);
    if (length < 4) return;
    const n = Math.floor(length / 3.72), pitch = length / n;
    for (let j = 0; j < n; j++) {
      const x = (j + 0.5) * pitch;
      const door = i === 4 && j === 0;
      for (const y of [1.25, 5.04]) {
        const base = door && y < 2 ? 0.05 : y;
        lights(glass, wall, x - 1.33, x + 1.33, base, y + 2.36, 3, slate, j);
        band(x - 1.33, x + 1.33, y + 1.63, y + 1.73, 0.12, bronze);
        if (base === y) band(x - 1.42, x + 1.42, y - 0.15, y, 0.22, precast);
        else band(x - 1.7, x + 1.7, y + 2.36, y + 2.63, 1.45, bronze);
      }
    }
  });
}

export function firstBaptist(mass, bricks, ring, { glass, decks, shingles }) {
  const front = face(mass, ring[9], ring[10]);
  const { point, length: w, rect, band } = front;
  const l = 5.66, r = w - 5.52;
  mass.block(rect(0.42, w - 0.42, -2.12, -26.04), { top: eaves, tone: recess, edges: false });
  naveWall(mass, bricks, glass, point(w, -5.52), point(w, -20));
  naveWall(mass, bricks, glass, point(0, -25.98), point(0, -10.54));
  band(0, 0.48, 0, eaves, -5.66, masonry[0], -7.59);
  // The side stair and projecting west bay interrupt the long walls.
  for (const [plan, outer] of [[rect(-2.85, 0.6, -7.59, -10.54), 3], [rect(w - 0.6, 25.39, -20, -25.98), 1]]) {
    mass.block(plan, { top: eaves, tone: masonry[0], edges: false });
    around(mass, plan, (wall, i) => {
      const { length, point, band } = wall;
      brickFace(bricks, point(0), point(length), eaves, masonry[0], 0, { scale: 1 });
      band(-0.12, length + 0.12, eaves, eaves + 0.29, 0.12, cornice, -0.29);
      band(0, length, 0, 0.71, 0.08, masonry[2]);
      if (i !== outer) return;
      const mid = length / 2;
      for (const y of [2.12, 5.66, 9.2]) {
        lights(glass, wall, mid - 0.81, mid + 0.81, y, y + 2.25, 2, bronze);
        band(mid - 0.92, mid + 0.92, y - 0.15, y, 0.21, precast);
      }
    });
    roofSheets(decks, plan, eaves + 0.035, 0);
  }
  rearWing(mass, bricks, glass, decks, [...ring.slice(0, 4), ring[13], ring[14]]);
  band(0, w, 8.63, eaves, -25.78, masonry[0], -26.26);
  band(17.6, 19.32, 8.64, 18.17, -25.2, masonry[2], -27.27);
  band(17.46, 19.46, 18.17, 18.47, -25.05, cornice, -27.42);
  naveRoof(mass, bricks, shingles, front);
  arcade(mass, glass, front, l, r);
  gable(mass, bricks, glass, front, l, r);
  tower(mass, bricks, glass, front, l / 2, l, true);
  tower(mass, bricks, glass, front, (w + r) / 2, w - r, false);
}
