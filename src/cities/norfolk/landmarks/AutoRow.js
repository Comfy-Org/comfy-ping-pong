import * as THREE from 'three';
import { olneyStudios, wilsonTheatre } from './Wilson.js';
import { museumApartments, renova } from './Magazine.js';
import { FRONTAGE } from '../materials.js';
import { roofSheets } from './parts.js';
import { around, brickBlock, brickFace, face, lights, shopWindows, windowBay } from './StreetFront.js';

const { lintel, cornice, silver, slate, recess, tires, masonry, windows, sky, roofs, precast, bronze } = FRONTAGE;
const red = FRONTAGE.paint[3];

// Glass and running bond join the existing street batches. The panes
// share a reflection across each bank of lights, interrupted by steel.
function showroomGlass(glass, f, a, b, n, depth) {
  const pitch = (b - a) / n;
  const [x, z] = f.point(a), [u, v] = f.point(b);
  const yaw = Math.atan2(v - z, x - u);
  for (let j = 0; j < n; j++) {
    const l = a + pitch * j, r = l + pitch;
    const pane = new THREE.PlaneGeometry(pitch - 0.086, 2.66);
    const uv = pane.attributes.uv;
    for (let k = 0; k < uv.count; k++) uv.setX(k, (3 - j % 4 + uv.getX(k)) / 4);
    const [px, pz] = f.point((l + r) / 2, depth);
    glass.add(pane, px, 1.82, pz, yaw);
    f.panel(l + 0.044, r - 0.044, 3.23, 4.18, windows[j % 3], depth, sky);
    f.band(l - 0.043, l + 0.043, 0.45, 4.23, depth + 0.081, slate, depth - 0.04);
    f.panel(l, r, 1.86, 1.92, slate, depth + 0.024);
  }
  f.band(a, b, 3.15, 3.23, depth + 0.063, slate, depth - 0.04);
}

// The Monticello display hall is nearly square. The shallower brick
// workshop steps back from Wilson and stops at the jog by the alley.
function showroom({ mass, brick, glass }, { ring, top }, panes, decks) {
  const front = face(mass, ring[6], ring[7]);
  const { point, length: w, rect } = front;
  const depth = 28.5, mid = w / 2;
  const reveal = 0.88, lobby = 2.21, half = 2.14;
  const left = mid - half, right = mid + half;
  // Turn the display glazing into a recessed entry. Keep the pitched
  // fascia continuous over the opening, supported by the two jambs.
  const lower = [point(0, -reveal), point(left, -reveal), point(left, -lobby),
    point(right, -lobby), point(right, -reveal), point(w, -reveal),
    point(w, -depth), point(0, -depth)];
  mass.block(lower, { top: 4.2, tone: tires, edges: false });
  const fascia = rect(0, w, -reveal, -depth);
  mass.block(fascia, { base: 4.2, top, tone: red, soffit: true, edges: false });
  for (const i of [0, 4, 5, 7]) {
    const f = face(mass, lower[i], lower[(i + 1) % lower.length]);
    const n = i < 5 ? 7 : 14;
    f.band(0, f.length, 0, 0.46, 0.17, red);
    showroomGlass(glass, f, 0.23, f.length - 0.23, n, 0.068);
    // Steel posts carry the eaves at the corners and each fourth light.
    for (const j of [0, ...(n === 14 ? [4, 10] : []), n]) {
      const t = 0.23 + (f.length - 0.46) * j / n;
      const width = j === 0 || j === n ? 0.23 : 0.085;
      const start = i === 0 && j === 0 ? -0.26 : t - width;
      const end = i === 4 && j === n ? f.length + 0.26 : t + width;
      f.band(start, end, 0, top, 0.26, slate);
    }
    f.band(0, f.length, 4.16, 4.27, 0.19, bronze);
    for (let j = 1; j < n; j++) {
      const x = 0.23 + (f.length - 0.46) * j / n;
      f.panel(x - 0.018, x + 0.018, 4.27, top, bronze, 0.035);
    }
  }
  for (const i of [1, 3]) {
    const jamb = face(mass, lower[i], lower[i + 1]);
    lights(panes, jamb, 0, jamb.length, 0.18, 4.14, 1, bronze);
  }
  const entry = face(mass, lower[2], lower[3]);
  shopWindows(entry, half, 2 * half, true);
  entry.band(0, 2 * half, 3.83, 4.2, lobby - reveal, slate);
  front.band(left, right, 4.18, 4.27, -reveal + 0.19, bronze, -reveal);

  // Fold the metal sheets over the ridge. Extend both pitches past
  // the glass with a dark rake and a thin bright edge on the soffit.
  const rise = 1.54, slope = rise / mid, over = 0.82;
  const edge = top - over * slope, ridge = top + rise;
  mass.loft(fascia, rect(mid - 0.05, mid + 0.05, -reveal, -depth), top, ridge, red, { cap: true });
  for (const side of [-1, 1]) {
    const eave = mid + side * (mid + over);
    // Offset the inside of the folded section along the pitch so
    // the upper face follows the same plane as the seamed metal.
    const section = (x, a, b) => {
      const inner = x - side * 1.32;
      return rect(Math.min(x, inner), Math.max(x, inner), a, b);
    };
    mass.loft(section(eave, 0.46, -depth - 0.16), section(mid, 0.46, -depth - 0.16),
      edge + 0.04, ridge + 0.04, slate, { cap: true, soffit: true });
    const pitch = rect(Math.min(mid, eave), Math.max(mid, eave), 0.46, -depth - 0.16);
    roofSheets(decks, pitch, edge + 0.053, side < 0 ? 3 : 1, 1.16, slope);
    mass.loft(section(eave, 0.52, 0.38), section(mid, 0.52, 0.38),
      edge + 0.064, ridge + 0.064, silver, { cap: true, soffit: true });
    for (let j = 0; j < 20; j++) {
      const z = -0.23 - j * depth / 20;
      const seam = x => rect(x - 0.17, x + 0.17, z, z - 0.055);
      mass.loft(seam(eave), seam(mid), edge + 0.064, ridge + 0.064, silver, { cap: true });
    }
  }
  front.band(mid - 0.19, mid + 0.19, ridge, ridge + 0.15, 0.52, silver, -depth - 0.2);

  const workshop = [ring[0], ring[1], ring[2], ring[3], ring[4], point(w, -depth)];
  const low = top - 0.94;
  brickBlock(mass, brick, workshop, low, masonry[2], 4);
  roofSheets(decks, workshop, low + 0.032, 3, 0.88);
  const rear = face(mass, ring[0], ring[1]);
  const loading = face(mass, workshop[5], ring[0]);
  for (let i = 0; i < 5; i++) windowBay(rear, rear.length * (i + 0.5) / 5, 4.12, 2.15, 2.21, i, 0, 5);
  for (const t of [3.46, 9.52, 15.58]) overheadDoor(loading, t, 4.8);
  // The long blank return faces Wilson. Step the parapet over the
  // grouped steel lights and carry the coping back to the rear lane.
  const north = face(mass, ring[3], ring[4]);
  for (let j = 0; j < 4; j++) {
    const x = north.length * (j + 0.5) / 4;
    lights(panes, north, x - 2.14, x + 2.14, 2.39, 4.27, 5, bronze, j);
    north.band(x - 2.28, x + 2.28, 2.24, 2.39, 0.16, precast);
  }
  around(mass, workshop, ({ band, length }, i) => {
    if (i === 4) return;
    const cap = low + (i === 3 ? 0.69 : 0.37);
    band(0, length, low, cap, 0, masonry[2], -0.33);
    band(0, length, cap, cap + 0.14, 0.13, cornice, -0.46);
  });
  const back = face(mass, fascia[2], fascia[3]);
  for (let j = 0; j < 6; j++) {
    const x = w * (j + 0.5) / 6;
    lights(panes, back, x - 2.24, x + 2.24, low + 0.16, top - 0.09, 5, bronze, j);
  }
}

// Low pitched rake over the Granby display windows.
function showroomRoof(mass, { length: w, rect }, top, depth) {
  const c = w / 2, bays = Math.round(depth / 1.4) + 1;
  const ridge = top + 1.38;
  mass.loft(rect(0, w, -0.75, -depth), rect(c - 0.08, c + 0.08, -0.75, -depth), top, ridge, red, { cap: true });
  // Allow for the sheet extending 0.72 m past each standing seam.
  const rise = 0.72 * (ridge - top + 0.22) / c;
  for (const s of [-1, 1]) {
    const eave = s < 0 ? 0 : w;
    const sheet = (x, a, b) => rect(x - 0.94, x + 0.94, a, b);
    mass.loft(sheet(eave, 0.63, -depth - 0.14), sheet(c, 0.63, -depth - 0.14),
      top - 0.04, ridge + 0.18, roofs[1], { cap: true, soffit: true });
    mass.loft(sheet(eave, 0.71, 0.57), sheet(c, 0.71, 0.57),
      top - 0.08, ridge + 0.2, slate, { cap: true, soffit: true });
    for (let j = 0; j < bays; j++) {
      const z = -0.16 - depth * j / (bays - 1);
      const seam = x => rect(x - 0.22, x + 0.22, z, z - 0.06);
      mass.loft(seam(eave), seam(c), top + rise, ridge + 0.22 + rise, silver, { cap: true });
    }
  }
}

function overheadDoor({ band, panel }, x, width) {
  const l = x - width / 2, r = x + width / 2;
  panel(l, r, 0, 3.89, slate, 0.056);
  for (let i = 0; i < 7; i++) {
    const y = 0.08 + i * 0.52;
    if (i === 3 || i === 4) {
      const step = (width - 0.23) / 5;
      for (let j = 0; j < 5; j++) {
        const a = l + 0.115 + j * step;
        panel(a, a + step - 0.056, y, y + 0.46, windows[0], 0.088, sky);
      }
    } else panel(l + 0.12, r - 0.12, y, y + 0.484, cornice, 0.085, silver);
  }
  for (const t of [l, r]) band(t - 0.09, t + 0.09, 0, 3.9, 0.18, recess);
  band(l - 0.24, r + 0.24, 3.89, 4.14, 0.37, lintel);
}

// Auto Row, Granby side of the old dealership. The west display
// wing ends at the first jog. The much longer shop floor follows
// Olney, including the surveyed curve around the service entrance.
function olneyHall({ mass, brick, glass }, { ring, top }, panes, decks) {
  const front = face(mass, ring[14], ring[0]);
  const w = front.length, mid = w / 2;
  const lower = ring.slice();
  lower[14] = front.point(0, -1.06);
  lower[0] = front.point(w, -1.06);
  const wall = face(mass, lower[14], lower[0]);
  mass.block(lower, { top, tone: masonry[4], roof: roofs[1] });
  roofSheets(decks, lower, top + 0.025, 5);
  showroomRoof(mass, front, top, 15.46);
  wall.band(0, w, 0, 0.46, 0.19, red);
  wall.band(0, w, 0.46, 4.23, 0.04, tires);
  wall.band(0, w, 4.22, top, 0.24, red);
  for (let j = 1; j < 12; j++) {
    const x = w * j / 12;
    wall.panel(x - 0.023, x + 0.023, 4.22, top, bronze, 0.25);
  }
  for (const [l, r] of [[0.34, mid - 1.86], [mid + 1.86, w - 0.34]]) {
    showroomGlass(glass, wall, l, r, 5, 0.08);
  }
  for (const t of [0.18, mid - 1.81, mid + 1.81, w - 0.18]) {
    wall.band(t - 0.16, t + 0.16, 0, top, 1.05, tires);
  }
  lights(panes, wall, mid - 1.64, mid + 1.64, 0, 3.98, 4, slate);
  wall.band(mid - 2, mid + 2, 3.06, 3.31, 2.32, slate);
  wall.band(mid - 2, mid + 2, 3.31, 3.4, 2.34, silver);

  // Keep the metal fascia continuous through the small facets of
  // the bend. Miter adjacent offsets on their shared angle bisector.
  const bend = ring.slice(5, 14);
  const normal = bend.slice(1).map((p, i) => {
    const dx = p[0] - bend[i][0], dz = p[1] - bend[i][1], len = Math.hypot(dx, dz);
    return [dz / len, -dx / len];
  });
  const offset = d => bend.map(([x, z], i) => {
    const [u, v] = normal[i - 1] ?? normal[0], [a, b] = normal[i] ?? normal.at(-1);
    const k = d / (1 + u * a + v * b);
    return [x + (u + a) * k, z + (v + b) * k];
  });
  const rim = (base, height, depth, tone) => mass.block([...offset(depth), ...offset(-0.36).reverse()],
    { base, top: height, tone, soffit: true, edges: false });
  rim(4.26, 4.51, 0.82, slate);
  rim(4.51, top, 0.18, red);
  rim(top, top + 0.23, 0.39, silver);

  around(mass, lower, (f, i) => {
    if (i === 14 || i === 3) return;
    const { length, point, band } = f;
    if (i < 5 || i === 13) {
      brickFace(brick, point(0), point(length), top, masonry[4], 0, { scale: 1.64 });
      band(0, length, top - 0.25, top + 0.18, 0.2, slate, -0.37);
      if (i === 0 || i === 2 || i === 13) {
        const n = Math.floor(length / 5);
        for (let j = 0; j < n; j++) overheadDoor(f, (j + 0.5) * length / n, 3.88);
      } else if (i === 4) {
        for (let j = 0; j < 5; j++) lights(panes, f, 1 + j * 6, 5.8 + j * 6, 2.37, 4.74, 6, slate, j);
      }
      return;
    }
    const bays = Math.max(1, Math.round(length / 6));
    const pitch = length / bays;
    band(0, length, 0, 0.49, 0.11, slate);
    for (let j = 0; j < bays; j++) {
      const a = j * pitch, b = a + pitch, inset = pitch > 3 ? 0.23 : 0.024;
      if (i === 5 && j < bays - 2) {
        brickFace(brick, point(a), point(b), 4.26, masonry[4], 0.49, { scale: 1.64 });
        lights(panes, f, a + 0.43, b - 0.43, 1.52, 4.23, 6, slate, j);
      } else {
        lights(panes, f, a + inset, b - inset, 0.49, 4.26, Math.ceil(pitch / 1.42), slate, j);
      }
      band(a + inset, b - inset, 3.18, 3.27, 0.105, slate);
      if (pitch > 3) band(a, a + 0.22, 0, top, 0.29, tires);
    }
  });

  // A single long clerestory lights the deep floor behind the
  // rounded corner. Keep its shed roof below the showroom ridge.
  const long = face(mass, ring[5], ring[6]);
  const light = long.rect(7, 51, -11, -19);
  mass.loft(light, long.rect(7, 51, -11, -11.56), top, top + 1.06, roofs[1], { cap: true });
  const frame = face(mass, light[0], light[1]);
  lights(panes, frame, 0.2, frame.length - 0.2, top + 0.09, top + 1.03, 32, slate);
  frame.band(-0.14, frame.length + 0.14, top + 1.06, top + 1.18, 0.22, silver, -0.69);
}

// The former service station looks across a drive to Monticello. Keep
// the high workshop separate from the low glass return under its eaves.
function serviceStation({ mass, brick, formwork }, { ring, top }, glass, decks) {
  const front = face(mass, ring[3], ring[0]);
  const { length: w, point, band } = front;
  const split = 11.06, inset = 1.12;
  const hall = [point(0), point(split), point(split, -8.92), ring[2]];
  const back = face(mass, point(0, -inset), point(split, -inset));
  mass.block([back.point(0), back.point(split), hall[2], hall[3]],
    { top, tone: masonry[4], roof: roofs[1], edges: false });

  // Two recessed sectional doors behind a continuous concrete header.
  // Wrap the pale facing around the jambs, including the central pier.
  for (const x of [0.39, split / 2, split - 0.39]) {
    const l = x - 0.39, r = x + 0.39;
    band(l, r, 0, 0.34, 0.06, slate, -inset);
    band(l, r, 0.34, 3.94, 0, lintel, -inset);
    brickFace(formwork, point(l), point(r), 3.94, FRONTAGE.exchangeStone, 0.34, { scale: 1.34 });
  }
  for (const x of [split / 4 + 0.195, split * 0.75 - 0.195]) {
    const half = split / 4 - 0.64;
    back.band(x - half, x + half, 0, 3.94, 0.035, tires);
    for (let j = 0; j < 6; j++) {
      const y = 0.06 + j * 0.64;
      if (j === 0 || j === 5) back.panel(x - half, x + half, y, y + 0.6, silver, 0.094, cornice);
      else lights(glass, back, x - half, x + half, y, y + 0.64, 5, slate, j);
      back.band(x - half, x + half, y - 0.04, y + 0.018, 0.129, silver, 0.04);
    }
    band(x - half, x + half, 3.79, 3.94, -0.04, slate, -inset);
  }
  band(0, split, 3.94, top, 0, lintel, -inset);
  brickFace(formwork, point(0), point(split), top, FRONTAGE.exchangeStone, 3.94, { scale: 1.34 });
  for (const i of [2, 3]) {
    const wall = face(mass, hall[i], hall[(i + 1) % 4]);
    const { length, point: at } = wall;
    brickFace(brick, at(0), at(length), top, masonry[4]);
    wall.band(0, length, 0, 0.34, 0.065, slate);
    for (let j = 0; j < 2; j++) {
      const x = length * (0.25 + 0.5 * j), half = length * 0.19;
      lights(glass, wall, x - half, x + half, 2.44, 3.83, 5, slate, j);
      wall.band(x - half, x + half, 3.09, 3.16, 0.092, silver);
      wall.band(x - half - 0.12, x + half + 0.12, 2.33, 2.44, 0.22, lintel);
    }
  }
  // A thin canopy over the doors, with the taller parapet set back
  // from its lip. Return the coping around the exposed end walls.
  band(-0.28, split + 0.13, 3.94, 4.14, 1.47, slate);
  band(-0.28, split + 0.13, 4.14, 4.24, 1.49, silver);
  around(mass, hall, (f, i) => {
    f.band(0, f.length, top, top + 0.56, 0.025, i ? masonry[4] : lintel, -0.3);
    f.band(-0.14, f.length + 0.14, top + 0.56, top + 0.69, 0.14, silver, -0.36);
  });
  roofSheets(decks, hall, top + 0.036, 0);

  // Fold the shopfront back to the doors, then wrap the glazing
  // around the clipped corner. Keep the threshold on the apron.
  const shop = [point(split, -1.37), point(12.38, -1.37), point(12.38, -0.26),
    point(w - 1.07, -0.26), point(w, -1.33), point(w, -6.71), ring[1], hall[2]];
  mass.block(shop, { top: 3.58, tone: recess, edges: false });
  around(mass, shop, (f, i) => {
    if (i === 7) return;
    if (i >= 5) {
      brickFace(brick, f.point(0), f.point(f.length), 3.58, masonry[4], 0, { scale: 1 });
      f.band(0, f.length, 0, 0.34, 0.065, slate);
      return;
    }
    if (!i) f.band(0.19, 0.25, 0.87, 1.61, 0.18, silver);
    const sill = i ? 0.45 : 0;
    lights(glass, f, 0, f.length, sill, 3.55, i === 2 || i === 4 ? 4 : 1, bronze, i);
    if (sill) f.band(0, f.length, 0, sill, 0.09, slate);
    f.band(0, f.length, sill, sill + 0.09, 0.16, silver);
    f.band(0, f.length, 2.58, 2.67, 0.11, silver);
    f.band(-0.057, 0.057, 0, 3.58, 0.12, bronze, -0.06);
  });
  const canopy = [point(split, 2.54), point(w - 0.55, 2.54), point(w + 1.21, 0.78),
    point(w + 1.21, -8.96), point(split, -8.96)];
  mass.block(canopy, { base: 3.58, top: 3.78, tone: lintel, soffit: true, edges: false });
  mass.block(canopy, { base: 3.78, top: 4.44, tone: FRONTAGE.patina, roof: roofs[1], edges: false });
  around(mass, canopy, (f, i) => {
    if (i === 4) return;
    f.band(-0.06, f.length + 0.06, 4.44, 4.52, 0.08, silver, -0.18);
  });
  roofSheets(decks, canopy, 4.468, 0);
}

// The long brick workshop faces Monticello across the station court.
// Cut the backing away behind the whole row. Return the masonry piers
// to the roller doors and carry a shallower bank of steel lights above.
function workshopFront(mass, brick, glass, f, top, depth) {
  const { point, band, length: w } = f;
  const pitch = w / 7;
  const wall = (l, r, base, head, out = 0) => {
    band(l, r, base, head, out, masonry[0], -depth);
    brickFace(brick, point(l, out), point(r, out), head, masonry[0], base,
      { offset: l, rise: base });
  };
  const frames = face(mass, point(0, -depth), point(w, -depth));
  const upper = face(mass, point(0, -0.38), point(w, -0.38));
  for (let i = 0; i <= 7; i++) {
    const x = i * pitch;
    const l = Math.max(0, x - 0.51), r = Math.min(w, x + 0.51);
    wall(l, r, 0.27, top + 0.94, 0.16);
    band(l, r, 0, 0.27, 0.21, masonry[2], -depth);
    band(l - 0.07, r + 0.07, top + 0.94, top + 1.16, 0.31, cornice, -0.49);
    if (i === 7) break;
    const end = x + pitch - 0.51, mid = (r + end) / 2;
    if (!i) {
      shopWindows(frames, mid, end - r, true);
      band(r, end, 3.62, 3.88, 1.16, slate, -depth);
    } else if (i < 5) {
      overheadDoor(frames, mid, end - r);
    } else {
      wall(r, end, 0, 1.02);
      lights(glass, frames, r, end, 1.02, 3.94, 4, slate, i);
      band(r, end, 0.93, 1.02, 0.18, lintel, -depth);
    }
    wall(r, end, 3.94, 4.51);
    band(r, end, 4.28, 4.51, 0.21, precast, -depth);
    band(r, end, 4.51, 5.92, -0.39, slate, -depth);
    lights(glass, upper, r, end, 4.51, 5.92, 6, slate, i);
    upper.band(r, end, 5.34, 5.42, 0.11, silver);
    wall(r, end, 5.92, top + 0.68);
    band(r, end, top + 0.68, top + 0.84, 0.17, cornice, -0.43);
  }
}

function workshops({ mass, brick }, { ring, top }, glass, decks) {
  const front = face(mass, ring[0], ring[1]);
  const { point, rect, band, length } = front;
  const depth = 0.96;
  const core = [point(0, -depth), point(length, -depth), ...ring.slice(2)];
  mass.block(core, { top, tone: masonry[0], roof: roofs[1], edges: false });
  roofSheets(decks, ring, top + 0.024, 0);
  workshopFront(mass, brick, glass, front, top, depth);
  around(mass, ring, (f, i) => {
    if (!i) return;
    brickFace(brick, f.point(0), f.point(f.length), top, masonry[0]);
    const { length: w, band, panel } = f;
    if (w < 1) return;
    const high = i === 9;
    const cap = top + (high ? 0.94 : 0.42);
    band(0, w, top, cap, 0.04, masonry[2], -0.42);
    band(0, w, cap, cap + 0.17, 0.23, lintel, -0.53);
    if (w < 5) return;
    const n = Math.round(w / 6.24), pitch = w / n;
    for (let j = 0; j < n; j++) {
      const x = pitch * (j + 0.5);
      if (high) {
        shopWindows(f, x, pitch - 1.04, true);
        band(x - 2.36, x + 2.36, 3.68, 3.9, 1.12, slate);
      } else windowBay(f, x, pitch - 1.38, 1.1, 2.55, i + j, 0, 4);
      windowBay(f, x, pitch - 1.22, 4.62, 1.21, i + j, 0, 6);
      band(x - pitch / 2, x - pitch / 2 + 0.37, 0, cap, 0.21, masonry[2]);
      band(x - pitch / 2 - 0.06, x - pitch / 2 + 0.43, cap, cap + 0.22, 0.33, cornice);
      if (high) panel(x - 1.93, x + 1.93, top + 0.13, cap - 0.18, masonry[0], 0.085);
    }
    band(0, w, 4.21, 4.39, 0.24, precast);
    band(0, w, top - 0.26, top, 0.31, masonry[2]);
  });
  for (const a of [3.3, 12.6, 21.9, 31.2]) {
    // North lights just behind the low edge of the warehouse roof.
    // The first bay backs onto the chamfered alley wall.
    const depth = a < 10 ? 6.43 : 13.12;
    const base = rect(a, a + 7.7, -2.25, -depth);
    mass.loft(base, rect(a, a + 0.78, -2.25, -depth),
      top, top + 1.79, roofs[1], { cap: true });
    const front = face(mass, base[3], base[0]);
    for (let j = 0; j < Math.floor(front.length / 1.35); j++) {
      const l = j * 1.35 + 0.12;
      front.panel(l, l + 1.22, top + 0.18, top + 1.66, recess, 0.03, sky);
    }
    band(a - 0.17, a + 0.88, top + 1.79, top + 1.92, -2.13, slate, -depth - 0.12);
  }
}

export function addAutoRow(granby, b, glass, decks) {
  switch (b.id) {
    case 407403095: olneyStudios(granby, b, glass); break;
    case 407402858: wilsonTheatre(granby, b, glass); break;
    case 1033459414: museumApartments(granby, b, glass); break;
    case 407402956: renova(granby, b, glass); break;
    case 407402598: olneyHall(granby, b, glass, decks); break;
    case 407402600: showroom(granby, b, glass, decks); break;
    case 407402594: serviceStation(granby, b, glass, decks); break;
    case 407401826: workshops(granby, b, glass, decks); break;
    default: return false;
  }
  return true;
}
