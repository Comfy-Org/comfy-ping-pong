import { charlotteApartments, lanePodium } from './CharlotteApartments.js';
import { boushBays } from './BoushBays.js';
import { doorPair, soffit } from './CharlotteDetails.js';
import { FRONTAGE } from '../materials.js';
import { roofSheets } from './parts.js';
import { around, balcony, brickFace, face, lights, windowBay } from './StreetFront.js';
import { curtain } from './BoushGateway.js';

const { masonry, slate, roofs, lintel, cornice, tires, bronze, precast, windows, patina } = FRONTAGE;
const podium = 7.8;

// Pull the shops, open parking level and residential walls back by
// different depths. Intersect the parallel offsets at each corner.
function inset(ring, depth) {
  const normals = ring.map(([x, z], i) => {
    const [u, v] = ring[(i + 1) % ring.length], length = Math.hypot(u - x, v - z);
    return [(z - v) / length, (u - x) / length];
  });
  return ring.map(([x, z], i) => {
    const [a, b] = normals.at(i - 1), [u, v] = normals[i];
    const k = depth / (1 + a * u + b * v);
    return [x + k * (a + u), z + k * (b + v)];
  });
}

// A narrow glazed shaft rises off the clipped corner. Let the
// lantern stand clear of the stepped brick shoulders on both sides.
function stair(mass, glass, f, top) {
  const { length: w, band, rect } = f;
  for (const l of [0, w - 1.52]) {
    band(l, l + 1.52, 4.08, top + 0.77, 0.54, precast, -3.14);
    band(l, l + 1.52, top + 0.77, top + 0.96, 0.63, bronze, -3.25);
  }
  const shaft = rect(1.25, w - 1.25, 1.28, -4.6);
  mass.block(shaft, { base: 3.84, top: top + 3.13, tone: slate, roof: roofs[1] });
  around(mass, shaft, (s, i) => {
    const n = i % 2 ? 4 : 5;
    if (i !== 2) {
      for (let j = 0; j < 5; j++) {
        const y = 4 + j * (top - 4) / 5;
        lights(glass, s, 0.14, s.length - 0.14, y + 0.39, y + (top - 4) / 5, n, tires, j);
        s.band(0, s.length, y, y + 0.39, 0.18, tires);
        s.band(0, s.length, y + 0.33, y + 0.43, 0.51, slate);
        s.band(0, s.length, y + 2.57, y + 2.66, 0.11, tires);
      }
    }
    lights(glass, s, 0.12, s.length - 0.12, top, top + 3.1, n, slate);
    s.band(0, s.length, top + 2.06, top + 2.18, 0.14, slate);
    for (const t of [0, s.length - 0.17]) s.band(t, t + 0.17, 4, top + 3.12, 0.23, bronze);
  });
  band(-0.34, w + 0.34, top + 3.11, top + 3.33, 2.85, cornice, -6.14);
  band(-0.41, w + 0.41, top + 3.33, top + 3.62, 2.92, slate, -6.19);
}

// The two doors along the bend face separate breaks in the verge.
// Keep the glass and both returns of each vestibule behind the piers.
function boushShops(mass, glass, f, side) {
  const { length: w, band, point } = f;
  const bays = boushBays(side, w);
  for (const [i, { a, b, l, r, entry, depth }] of bays.entries()) {
    const pane = face(mass, point(l, depth), point(r, depth));
    const mid = pane.length / 2;
    band(l, r, 0, 3.94, depth, tires, -1.72);
    for (const x of [a, r]) {
      band(x, x + 0.31, 0, 4.15, 0, cornice, -1.69);
      band(x, x + 0.31, 0, 0.34, 0.083, precast, depth);
      for (let k = 0; k < 5; k++) {
        const y = 0.34 + k * 0.76;
        band(x, x + 0.31, y, y + 0.741, 0.048, side === 1 ? lintel : precast, depth);
      }
    }
    const columns = entry ? 4 : Math.round(pane.length / 1.16);
    lights(glass, pane, 0, pane.length, 2.93, 3.86, columns, tires, i);
    pane.band(0, pane.length, 2.83, 2.95, 0.15, bronze);
    band(l, r, 3.86, 4.16, 0.04, bronze, depth);
    if (entry) {
      for (const x of [l, r]) {
        const front = point(x), back = point(x, depth);
        const cheek = x === l ? face(mass, front, back) : face(mass, back, front);
        lights(glass, cheek, 0, cheek.length, 0.3, 2.84, 2, tires, i);
        cheek.band(0, cheek.length, 0, 0.3, 0.1, slate);
      }
      lights(glass, pane, 0, mid - 1, 0.28, 2.86, 1, tires, i);
      lights(glass, pane, mid + 1, pane.length, 0.28, 2.86, 1, tires, i);
      lights(glass, pane, mid - 1, mid + 1, 0.03, 2.86, 2, tires, i);
      doorPair(pane, mid, 1, 0.07, 2.84, 0.012);
      for (const x of [mid - 0.15, mid + 0.15]) pane.band(x - 0.024, x + 0.024, 0.92, 1.62, 0.21, FRONTAGE.silver, 0.14);
    } else {
      lights(glass, pane, 0, pane.length, 0.36, 2.88, columns, tires, i);
      band(l, r, 0, 0.31, 0, precast, depth);
      band(l, r, 0.31, 0.37, 0.056, cornice, depth);
    }
    band(a, a + 0.48, 4.18, podium, -2.65, cornice, -3.12);
  }
  if (side === 1) {
    // The cream box above the recessed entrance has a stepped head
    // and five punched openings, with a narrow light at either end.
    band(0, w, 3.91, podium, 0.12, slate, -1.7);
    const centre = w / 2, cap = 7.28;
    const cuts = [1, centre - 1.42, centre, centre + 1.42, w - 1];
    let start = 0;
    for (const [j, x] of cuts.entries()) {
      const half = j === 0 || j === 4 ? 0.2 : 0.46;
      band(start, x - half, 3.91, cap, 0.84, lintel, 0.08);
      band(x - half, x + half, 3.91, 4.89, 0.84, lintel, 0.08);
      band(x - half, x + half, 6.66, cap, 0.84, lintel, 0.08);
      const pane = face(mass, point(x - half, 0.47), point(x + half, 0.47));
      lights(glass, pane, 0, 2 * half, 4.89, 6.66, 1, tires, j);
      pane.band(0, 2 * half, 5.74, 5.81, 0.13, tires);
      start = x + half;
    }
    band(start, w, 3.91, cap, 0.84, lintel, 0.08);
    band(1.68, w - 1.68, cap, 7.74, 0.84, lintel, 0.08);
    band(0, w, 3.66, 3.91, 0.86, tires, -1.34);
    soffit(f, 0, w, 0.85, -1.22, 3.66, 8);
    return;
  }
  const front = side === 2 ? 1.82 : 1.04;
  const start = side === 2 ? 0.28 : 0;
  band(start, w, 3.03, 3.25, front, tires, -1.34);
  soffit(f, start, w, front - 0.01, -1.24, 3.03, bays.length * 4);
  band(start, w, 3.25, 3.32, front + 0.04, bronze, -1.34);
}

// Pair the open deck bays with the windows in each projecting brick
// stack. The short centre stack and the taller corner stack have their
// own parapets. The dark French windows sit back between them.
function boushElevation(mass, bricks, glass, f, side, top) {
  const { length: w, band, point } = f;
  const roof = top - 0.52, rise = (roof - podium) / 4;
  const plane = (l, r, d) => face(mass, point(l, d), point(r, d));
  if (side === 0) {
    // A glazed stair and a narrow buff brick end close the lane.
    const split = 3.19, shaft = plane(split, w, 0.31), end = plane(0, split, 0.49);
    band(0, split, 4.1, top, 0.48, masonry[3], -1.88);
    brickFace(bricks, point(0, 0.48), point(split, 0.48), top, masonry[3], 4.1);
    band(split, w, 4.1, top + 0.86, 0.3, tires, -2.41);
    for (let k = 0; k < 5; k++) {
      const y = podium + (k - 1) * rise;
      lights(glass, shaft, 0.09, shaft.length - 0.09, y, y + rise - 0.19, 4, tires, k);
      shaft.band(0, shaft.length, y + 2.47, y + 2.56, 0.16, tires);
      shaft.band(0, shaft.length, y - 0.19, y, 0.42, slate);
      lights(glass, end, 0.69, split - 0.69, y + 0.41, y + rise - 0.5, 2, tires, k);
    }
    lights(glass, shaft, 0.09, shaft.length - 0.09, roof, top + 0.86, 4, tires);
    band(0, split, top, top + 0.12, 0.56, bronze, -2.41);
    band(split - 0.36, w + 0.31, top + 0.86, top + 1.19, 1.47, slate, -3.2);
    return;
  }

  function stack(l, r, high) {
    const cap = top + (high ? 1.14 : 0.61), front = 0.87;
    const mid = (l + r) / 2 - (high ? 0.25 : 0);
    const holes = [[l + 0.54, mid - 0.33], [mid + 0.33, r - 0.54]];
    const brick = (a, b, base, head, back, out = front) => {
      band(a, b, base, head, out, masonry[0], back);
      brickFace(bricks, point(a, out), point(b, out), head, masonry[0], base, { offset: a, rise: base });
    };
    brick(l, r, 4.1, 5.16, -1.62);
    brick(l, r, roof, cap, -2.12);
    for (const x of [l, r]) {
      const a = point(x, -0.48), b = point(x, front);
      brickFace(bricks, x === l ? a : b, x === l ? b : a, cap, masonry[0], 4.1,
        { offset: x === l ? x - front - 0.48 : x, rise: 4.1 });
    }
    for (const [a, b] of [[l, holes[0][0]], [holes[0][1], holes[1][0]], [holes[1][1], r]]) {
      brick(a, b, 5.16, roof, -1.62);
    }
    for (const [a, b] of holes) {
      band(a, b, 5.16, 5.25, front + 0.04, cornice, -0.44);
      band(a, b, 6.94, podium, front - 0.05, precast, -1.62);
      band(a, b, podium, roof, front - 0.32, tires, -1.62);
      const sash = plane(a, b, front - 0.31);
      for (let k = 0; k < 4; k++) {
        const y = podium + k * rise, sill = y + 0.42, head = y + rise - 0.69;
        brick(a, b, y, sill, front - 0.35, front - 0.068);
        brick(a, b, head, y + rise, front - 0.35, front - 0.068);
        lights(glass, sash, 0, b - a, sill, head, high && a > mid ? 3 : 2, tires, k);
        sash.band(0, b - a, head - 0.54, head - 0.45, 0.13, tires);
        band(a, b, sill - 0.09, sill, front + 0.04, bronze, front - 0.34);
        if (k === 3) band(a, b, head, roof + 0.31, front + 0.027, precast, front - 0.26);
      }
    }
    band(l, r, cap, cap + 0.11, front + 0.08, bronze, -2.21);
  }

  function gallery(l, r, bays, deep) {
    const d = deep ? -0.87 : -0.27, pitch = (r - l) / bays;
    band(l, r, podium, roof, d, slate, -1.83);
    if (side === 2) {
      // The deck beam spans a recessed bronze screen between the
      // brick piers. Set its blades behind the open face of the slab.
      band(l, r, 4.12, 5.08, 0.11, precast, -1.69);
      band(l, r, 5.08, 7.24, -0.82, tires, -1.69);
      for (let i = 0; i < 6; i++) {
        const y = 5.17 + 0.34 * i;
        mass.loft(f.rect(l, r, -0.18, -0.25), f.rect(l, r, -0.42, -0.49),
          y, y + 0.21, slate, { cap: true, soffit: true });
      }
      band(l, r, 7.24, podium, 0.11, precast, -1.69);
    }
    for (let j = 0; j < bays; j++) {
      const pane = plane(l + j * pitch, l + (j + 1) * pitch, d);
      const rail = bays === 1 || j !== 1;
      for (let k = 0; k < 4; k++) {
        const y = podium + k * rise, sill = y + (rail ? 0.17 : 0.78);
        lights(glass, pane, 0.32, pitch - 0.32, sill, y + rise - 0.41, 2, tires, j + k);
        pane.band(0.32, pitch - 0.32, y + 2.43, y + 2.52, 0.13, tires);
        if (rail) balcony(pane, pitch / 2, pitch - 0.49, sill, deep ? 1.29 : 0.43);
      }
    }
    for (const y of [podium, podium + rise * 2, roof]) band(l, r, y - 0.29, y, 0.48, lintel, -1.81);
    band(l, r, roof, top + 0.13, 0.47, lintel, -2.19);
    band(l, r, top + 0.13, top + 0.31, 0.71, slate, -2.29);
  }
  if (side === 1) {
    gallery(0, w, 3, false);
    band(0, 0.34, podium, top + 0.13, 0.49, lintel, -1.6);
  } else {
    gallery(0, 3.08, 1, false);
    stack(3.08, 9.51, false);
    gallery(9.51, 13.36, 1, true);
    stack(13.36, w - 1.46, true);
    band(w - 1.46, w, 4.12, roof, -0.17, bronze, -1.82);
    band(w - 0.36, w, 4.12, top + 0.13, 0.52, lintel, -1.83);
    for (const y of [podium, podium + rise * 2, roof]) band(w - 1.46, w, y - 0.29, y, 0.5, lintel, -1.83);
    band(w - 1.46, w, roof, top + 0.13, 0.48, lintel, -2.19);
  }
}

function serviceShops(mass, glass, f) {
  const { length: w, band, point } = f;
  const n = Math.max(1, Math.round(w / 5.4)), pitch = w / n;
  for (let j = 0; j < n; j++) {
    const l = j * pitch, r = l + pitch;
    const loading = j % 4 < 2;
    const door = j === Math.floor(n / 2);
    const depth = loading || door ? -1.08 : -0.47;
    const shop = face(mass, point(l, depth), point(r, depth));
    band(l, l + 0.39, 0, 4.13, 0.02, masonry[2], -1.73);
    band(l + 0.39, r, 0, 3.92, depth, bronze, -1.63);
    if (loading) {
      for (let i = 0; i < 9; i++) {
        const y = 0.06 + i * 0.4;
        shop.panel(0.52, pitch - 0.12, y, y + 0.36, i === 5 ? windows[1] : slate, 0.05, i === 5 ? FRONTAGE.sky : FRONTAGE.recess);
      }
    } else {
      const sill = door ? 0 : 1.16;
      lights(glass, shop, 0.46, pitch - 0.09, sill, 3.85, 4, tires, j);
      if (sill) shop.band(0.39, pitch, 0, sill, 0.12, masonry[2]);
      shop.band(0.39, pitch, 2.89, 3.02, 0.14, tires);
      if (door) {
        const leaf = (pitch - 0.55) / 4;
        for (const i of [1, 2, 3]) {
          const x = 0.46 + i * leaf;
          shop.band(x - 0.067, x + 0.067, 0, 2.89, 0.16, bronze);
        }
        shop.band(0.46 + leaf, pitch - 0.09 - leaf, 0, 0.21, 0.15, bronze);
      }
    }
    band(l, l + 0.51, 4.17, podium, -2.63, cornice, -3.17);
  }
  band(w - 0.26, w, 0, 3.91, 0.01, precast, -1.58);
}

// Bays run in pairs inside projecting brick frames. The gaps are
// full-height balcony recesses, sometimes just one apartment wide.
function rearElevation(mass, bricks, glass, f, top) {
  const { length: w, point, band } = f;
  const pitch = w / 18;
  const rise = (top - podium - 0.52) / 4;
  for (let j = 0; j < 9; j++) {
    const l = 2 * j * pitch, r = l + 2 * pitch, frame = j % 2 === 0;
    const out = frame ? 0.78 : -0.99;
    const wall = face(mass, point(l, out), point(r, out));
    const cap = frame ? top + (j % 4 < 2 ? 1.14 : 0.77) : top - 0.37;
    const tone = frame ? masonry[0] : slate;
    band(l, r, podium, cap, out, tone, -1.84);
    if (frame) {
      band(l, r, 3.85, 4.15, out + 0.08, precast, -0.45);
      brickFace(bricks, wall.point(0), wall.point(wall.length), cap, tone, podium);
      band(l, r, top - 0.56, cap, -1.84, tone, -3.25);
      for (const t of [l, r - 0.3]) band(t, t + 0.3, 4.1, cap, out + 0.13, tone, -1.61);
    }
    band(l, r, cap, cap + 0.19, frame ? 1.02 : 0.45, frame ? bronze : lintel, -3.31);
    for (let b = 0; b < 2; b++) {
      const a = l + b * pitch, x = (b + 0.5) * pitch;
      // Leave actual air between the garage sill, beam and mullions.
      const d = frame ? 0.67 : -0.36;
      band(a, a + 0.35, 4.14, podium, d, tone, -1.32);
      band(a, a + pitch, 4.14, 5.06, d, tone, -1.23);
      band(a, a + pitch, 5.06, 5.18, d + 0.09, cornice, -0.51);
      band(a, a + pitch, 7.13, podium, d, tone, -1.42);
      for (let k = 0; k < 4; k++) {
        const y = podium + k * rise;
        const half = pitch / 2 - (frame ? 0.56 : 0.31);
        lights(glass, wall, x - half, x + half, y + (frame ? 0.58 : 0.19), y + 3.01, 3, tires, j + k);
        wall.band(x - half, x + half, y + 2.29, y + 2.38, 0.13, tires);
        if (!frame) balcony(wall, x, pitch - 0.24, y + 0.18, 1.42);
        else if (k === 3) wall.band(x - half, x + half, y + 3.01, y + 3.85, 0.07, precast);
      }
    }
  }
}

// The Charlotte return overlooks the lane behind the Granby shops.
// Project two brick stacks around the recessed gallery, carrying the
// podium line around the corner above the walk and garage doors.
function laneFront(mass, f, bricks, glass, top) {
  const { point, band, panel } = f;
  const pitch = lanePodium(mass, bricks, glass, f, podium);

  const rise = (top - podium) / 4;
  for (let a = 0; a < 10; a += 2) {
    const l = a * pitch, r = (a + 2) * pitch;
    const frame = a === 0 || a === 6;
    const depth = frame ? 0.94 : 0.12, cap = frame ? top + 1.12 : top;
    band(l, r, podium, cap, depth, frame ? masonry[0] : slate, -0.4);
    if (frame) {
      brickFace(bricks, point(l, depth), point(r, depth), cap, masonry[0], podium);
      band(l, r, top, cap, -0.4, masonry[0], -3.16);
    }
    band(l, r, cap, cap + 0.21, depth + 0.28, frame ? bronze : cornice, -3.22);
    for (let k = 0; k < 4; k++) {
      const y = podium + rise * k;
      if (frame) {
        for (const x of [l + pitch / 2, r - pitch / 2]) windowBay(f, x, 2.95, y + 0.49, 2.52, k + a, depth, 3);
      } else {
        curtain(f, l + 0.24, r - 0.24, y + 0.28, y + rise - 0.23, 6, 1, depth + 0.06);
        band(l, r, y, y + 0.25, 1.13, cornice, 0.1);
        band(l, r, y + 1.23, y + 1.32, 1.09, bronze, 1);
        for (let p = 0; p <= 16; p++) {
          const t = l + 0.09 + p * (r - l - 0.18) / 16;
          panel(t - 0.032, t + 0.032, y + 0.25, y + 1.23, bronze, 1.06);
        }
      }
    }
  }
}

// A two-level podium carries four residential floors around
// an open pool court. Only the upper volume has the courtyard cutout.
export function edgeApartments(mass, bricks, glass, decks, { ring, top }) {
  const box = (x, z, w, d) => [[x, z], [x + w, z], [x + w, z + d], [x, z + d]];
  const court = box(-275, 128, 34, 16).reverse();
  const shell = inset(ring, 1.52), roof = top - 0.52;
  mass.block(shell, { top: 4.02, tone: bronze, edges: false });
  mass.block(ring, { base: 3.91, top: 4.18, tone: slate, roof: roofs[1], soffit: true });
  mass.block(inset(ring, 4.2), { base: 4.18, top: podium, tone: tires, edges: false });
  mass.block(ring, { base: podium - 0.34, top: podium, tone: precast, soffit: true });
  mass.block(shell, { base: podium, top: roof, holes: [court], tone: slate, roof: roofs[1] });
  // Split the membrane at the court corners to leave the pool open.
  for (const [i, j, k] of [[0, 3, 0], [3, 6, 3], [6, 7, 2], [7, 8, 1]]) {
    const wing = [...shell, shell[0]].slice(i, j + 1);
    roofSheets(decks, [...wing, court.at(k - 1), court[k]], roof + 0.023, 0);
  }
  // Close the triangular soffits where the two canopies meet
  // the clipped corner. The end on Charlotte steps down in depth.
  const corner = face(mass, ring[3], ring[4]);
  const north = face(mass, ring[4], ring[5]);
  const west = face(mass, ring[2], ring[3]);
  for (const [origin, a, b] of [[ring[3], west.point(west.length, 1.82), corner.point(0, 1.04)],
    [ring[4], corner.point(corner.length, 1.04), north.point(0, 0.48)]]) {
    mass.block([origin, a, b], { base: 3.03, top: 3.25, tone: tires, soffit: true, edges: false });
    mass.block([origin, a, b], { base: 3.25, top: 3.32, tone: bronze, edges: false });
  }
  around(mass, ring, (f, i) => {
    if (i === 6) {
      f.band(0, f.length, podium, roof, -0.01, masonry[0], -1.75);
      laneFront(mass, f, bricks, glass, top);
      return;
    }
    if (i === 4 || i === 5) {
      charlotteApartments(mass, bricks, glass, f, i, podium, top);
      return;
    }
    if (i === 7) {
      serviceShops(mass, glass, f);
      rearElevation(mass, bricks, glass, f, top);
      return;
    }
    boushShops(mass, glass, f, i);
    if (i === 3) stair(mass, glass, f, top);
    else boushElevation(mass, bricks, glass, f, i, top);
  });
  around(mass, court, (f, i) => {
    const n = i % 2 ? 4 : 8, pitch = f.length / n;
    for (let j = 0; j < n; j++) {
      const l = j * pitch, r = l + pitch;
      const brick = j % 4 === 1 || j % 4 === 2;
      const out = brick ? 0.73 : 0.09;
      f.band(l, r, podium, roof, out, brick ? masonry[0] : precast, -0.2);
      const wall = face(mass, f.point(l, out), f.point(r, out));
      if (brick) brickFace(bricks, wall.point(0), wall.point(pitch), roof, masonry[0], podium);
      for (let k = 0; k < 4; k++) {
        const y = podium + k * (roof - podium) / 4;
        lights(glass, wall, 0.73, pitch - 0.73, y + (brick ? 0.62 : 0.13), y + 2.95, 3, lintel, j + k);
        if (!brick && k) balcony(wall, pitch / 2, pitch - 0.82, y + 0.13, 0.94);
      }
    }
    f.band(0, f.length, roof, roof + 0.46, 0.81, lintel, -0.45);
  });
  mass.block(box(-267.4, 133.1, 18.8, 5.8), { base: podium, top: podium + 0.19, tone: lintel, roof: lintel });
  mass.block(box(-267, 133.5, 18, 5), { base: podium + 0.19, top: podium + 0.24, tone: patina, roof: patina });
  const back = face(mass, ring[7], ring[0]);
  for (const x of [9, 42]) {
    const screen = back.rect(x, x + 12, -3, -9.5);
    mass.block(screen, { base: roof, top: top + 1.58, tone: slate, roof: roofs[0] });
    around(mass, screen, f => {
      for (let j = 0; j < 4; j++) f.panel(0, f.length, top + j * 0.37, top + j * 0.37 + 0.13, cornice, 0.07);
      f.band(0, f.length, top + 1.48, top + 1.72, 0.23, lintel);
    });
  }
}
