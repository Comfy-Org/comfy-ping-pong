import { charlotteApartments } from './CharlotteApartments.js';
import { FRONTAGE } from '../materials.js';
import { roofSheets } from './parts.js';
import { around, balcony, brickFace, face, lights, storefront, windowBay } from './StreetFront.js';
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
      }
    }
    lights(glass, s, 0.12, s.length - 0.12, top, top + 3.1, n, slate);
    s.band(0, s.length, top + 2.06, top + 2.18, 0.14, slate);
    for (const t of [0, s.length - 0.17]) s.band(t, t + 0.17, 4, top + 3.12, 0.23, bronze);
  });
  band(-0.34, w + 0.34, top + 3.11, top + 3.33, 2.85, cornice, -6.14);
  band(-0.41, w + 0.41, top + 3.33, top + 3.62, 2.92, slate, -6.19);
}

// Glazing sits behind the structural piers. The openings above the
// transoms look through to a second line of columns on the garage deck.
function shops(mass, glass, f, side) {
  const { length: w, band, point } = f;
  const n = Math.max(1, Math.round(w / 5.4)), pitch = w / n;
  const service = side === 7;
  for (let j = 0; j < n; j++) {
    const l = j * pitch, r = l + pitch;
    const loading = service && j % 4 < 2;
    const door = j === Math.floor(n / 2) || side === 3;
    const depth = loading || door ? -1.08 : -0.47;
    const shop = face(mass, point(l, depth), point(r, depth));
    band(l, l + 0.39, 0, 4.13, 0.02, service ? masonry[2] : precast, -1.73);
    band(l + 0.39, r, 0, 3.92, depth, bronze, -1.63);
    if (loading) {
      for (let i = 0; i < 9; i++) {
        const y = 0.06 + i * 0.4;
        shop.panel(0.52, pitch - 0.12, y, y + 0.36, i === 5 ? windows[1] : slate, 0.05, i === 5 ? FRONTAGE.sky : FRONTAGE.recess);
      }
    } else {
      const sill = door ? 0 : service ? 1.16 : 0.41;
      lights(glass, shop, 0.46, pitch - 0.09, sill, 3.85, 4, tires, j);
      if (sill) shop.band(0.39, pitch, 0, sill, 0.12, service ? masonry[2] : slate);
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
  if (!service) {
    band(0, w, 3.44, 3.69, 1.16, slate, -1.19);
    band(0, w, 3.69, 3.79, 1.19, bronze, -0.86);
  }
}

// Bays run in pairs inside projecting brick frames. The gaps are
// full-height balcony recesses, sometimes just one apartment wide.
function elevation(mass, bricks, glass, f, side, top) {
  const { length: w, point, band } = f;
  if (side === 0) {
    const shaft = face(mass, point(0.55, 0.4), point(w - 0.55, 0.4));
    band(0, w, 4.14, top + 0.41, 0.38, slate, -2.4);
    for (let i = 0; i < 5; i++) {
      const y = 4.16 + i * 3.65;
      lights(glass, shaft, 0, shaft.length, y + 0.22, y + 3.56, 5, slate, i);
    }
    band(-0.32, w + 0.32, top + 0.41, top + 0.73, 1.14, slate, -3.3);
    return;
  }
  const groups = {
    1: [2, 1], 2: [2, 2, 1, 2],
    7: [2, 2, 2, 2, 2, 2, 2, 2, 2],
  }[side];
  const pitch = w / groups.reduce((a, b) => a + b);
  const rise = (top - podium - 0.52) / 4;
  let l = 0;
  for (const [j, count] of groups.entries()) {
    const r = l + count * pitch, frame = j % 2 === (side === 2 ? 1 : 0);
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
    for (let b = 0; b < count; b++) {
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
    l = r;
  }
  if (side === 1) {
    band(0, w, 3.78, podium + 0.32, 1.12, lintel, -0.35);
    for (let i = 0; i < 5; i++) {
      const x = (i + 0.5) * w / 5;
      f.panel(x - 0.36, x + 0.36, 4.81, 7.09, tires, 1.16, windows[2]);
    }
  }
}

// The Charlotte return overlooks the lane behind the Granby shops.
// Project two brick stacks around the recessed gallery, carrying the
// podium line around the corner above the walk and garage doors.
function laneFront(f, bricks, top) {
  const { length: w, point, band, panel } = f;
  const pitch = w / 10;
  band(0, w, 0, 0.47, 0.12, precast);
  band(0, w, 3.84, 4.11, 0.28, slate);
  band(0, w, podium - 0.38, podium, 0.41, precast);
  for (let j = 0; j < 10; j++) {
    const x = pitch * (j + 0.5);
    if (j < 3) storefront(f, x, pitch - 0.48, j === 1, null);
    if (j === 3 || j === 8 || j === 9) windowBay(f, x, 2.74, 0.93, 2.07, j, 0, 3);
    if (j >= 4 && j < 8) {
      const l = x - pitch / 2 + 0.25, r = x + pitch / 2 - 0.25;
      band(l, r, 0, 3.58, 0.13, bronze);
      for (let y = 0.16; y < 3.41; y += 0.34) panel(l + 0.09, r - 0.09, y, y + 0.28, tires, 0.16, windows[2]);
    }
    panel(x - 1.74, x + 1.74, 4.66, 7.02, tires, 0.07, windows[2]);
    band(x - 1.8, x + 1.8, 4.48, 4.67, 0.22, cornice);
  }
  band(0, 3 * pitch, 3.67, 3.91, 1.18, slate);
  band(4 * pitch, 8 * pitch, 3.41, 3.75, 1.36, precast);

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

// 450 Boush. A two-level podium carries four residential floors around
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
  around(mass, ring, (f, i) => {
    if (i === 6) {
      f.band(0, f.length, 0, roof, -0.01, masonry[0], -1.75);
      brickFace(bricks, ring[i], ring[i + 1], roof, masonry[0]);
      laneFront(f, bricks, top);
      return;
    }
    if (i === 4 || i === 5) {
      charlotteApartments(mass, bricks, glass, f, i, podium, top);
      return;
    }
    shops(mass, glass, f, i);
    if (i === 3) stair(mass, glass, f, top);
    else elevation(mass, bricks, glass, f, i, top);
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
