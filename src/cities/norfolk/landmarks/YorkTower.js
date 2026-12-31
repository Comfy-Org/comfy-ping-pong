import { FRONTAGE } from '../materials.js';
import { around, brickFace, face, lights } from './StreetFront.js';
import { doors } from './NorthTrim.js';
import { roofSheets } from './parts.js';

const { masonry, precast, cornice, lintel, bronze, slate, roofs, windows, officeGlass, recess } = FRONTAGE;
const arcade = 5.22;
const buff = FRONTAGE.brick[1];

// West York. The end elevation has a broad middle sash flanked by
// narrow lights, with a pair either side. Singles and pairs alternate
// along the two longer walls. Measure both from the masonry corners.
function openings(width, end) {
  if (end) return [0.147, 0.253, 0.388, 0.5, 0.612, 0.747, 0.853].map((t, j) => {
    const half = j === 3 ? 0.95 : j === 2 || j === 4 ? 0.48 : 0.61;
    return [width * t - half, width * t + half];
  });
  const bays = [];
  for (let j = 0; j < 9; j++) {
    const x = (j + 0.5) * width / 9;
    if (j % 2) bays.push([x - 1.38, x - 0.2], [x + 0.2, x + 1.38]);
    else bays.push([x - 0.64, x + 0.64]);
  }
  return bays;
}

// Continuous running bond across the piers and spandrels. Set the
// glazing back inside the openings so the reveals shade it on the walk.
function shaft(glass, bricks, { length: w, point, band }, head, pitch) {
  const bays = openings(w, w < 20);
  const wall = (l, r, y, h) => {
    band(l, r, y, h, 0.24, masonry[1], -0.05);
    brickFace(bricks, point(l, 0.24), point(r, 0.24), h, buff, y,
      { scale: 0.94, offset: w - r, rise: y - arcade });
  };
  let start = -0.24;
  for (const [l, r] of bays) {
    wall(start, l, arcade, head);
    start = r;
  }
  wall(start, w + 0.24, arcade, head);
  for (let k = 0; k < 8; k++) {
    const y = arcade + k * pitch;
    const sill = y + 0.36, transom = sill + 1.06, high = y + pitch - 0.59;
    for (const [j, [l, r]] of bays.entries()) {
      wall(l, r, y, sill);
      wall(l, r, high, y + pitch);
      const a = point(l + 0.065), b = point(r - 0.065);
      const tint = officeGlass[(j * 3 + k) % 4];
      glass.panel(a, b, sill + 0.06, transom, recess, 0.045, windows[j % 3]);
      glass.panel(a, b, transom + 0.065, high - 0.06, windows[2], 0.045, tint);
      band(l - 0.05, r + 0.05, sill - 0.105, sill, 0.33, precast, 0.16);
    }
  }
}

function shops(mass, glass, { length: w, point, rect, band }, york) {
  const bays = w < 20 ? 3 : 9, span = (w - 0.48) / bays;
  for (let j = 0; j <= bays; j++) {
    const x = 0.24 + j * span;
    band(x - 0.34, x + 0.34, 0, 4.31, 0.19, precast, -0.82);
    band(x - 0.36, x + 0.36, 0, 0.44, 0.22, cornice, -0.3);
    if (j === bays) break;
    const l = x + 0.34, r = x + span - 0.34;
    const entry = york && j === 4;
    const sideDoor = bays === 3;
    const d = entry ? -0.72 : -0.31;
    band(l, r, 0, 4.31, d, bronze, -1.04);
    band(l, r, 3.18, 3.38, -0.08, precast, d);
    glass.panel(point(l + 0.08), point(r - 0.08), 3.45, 4.21, slate, d + 0.04, windows[1]);
    const columns = entry || sideDoor ? 4 : 3;
    for (let i = 0; i < columns; i++) {
      const a = l + i * (r - l) / columns, b = a + (r - l) / columns;
      const door = (entry || sideDoor) && (i === 1 || i === 2);
      glass.panel(point(a + 0.05), point(b - 0.05), door ? 0.09 : 0.54, 3.1, recess, d + 0.04, officeGlass[(i + j) % 4]);
    }
    if (!entry && !sideDoor) {
      band(l, r, 0, 0.47, 0.08, precast, d);
      continue;
    }
    const unit = (r - l) / 4;
    for (const a of [l, r - unit]) band(a, a + unit, 0, 0.47, 0.08, precast, d);
    doors(face(mass, point(l, d), point(r, d)), 2 * unit, unit, bronze, 2.48);
    band(l + unit, r - unit, 0, 0.05, 0.1, cornice, d);
    if (!entry) continue;

    // Broad suspended entrance on York. The shallow metal pan stops
    // below the transom, with its outside corners hung from the frieze.
    band(l - 0.61, r + 0.61, 2.94, 3.24, 2.58, slate, d);
    band(l - 0.65, r + 0.65, 3.24, 3.32, 2.62, cornice, d);
    band(l - 0.58, r + 0.58, 3.32, 3.36, 2.54, precast, 0);
    band(l - 0.5, r + 0.5, 2.91, 2.94, 2.41, precast, d);
    for (const t of [l - 0.36, r + 0.36]) {
      const strap = z => rect(t - 0.033, t + 0.033, z + 0.055, z - 0.055);
      mass.loft(strap(2.45), strap(0.14), 3.34, 4.89, bronze);
    }
  }
}

export function yorkTower(mass, bricks, glass, decks, { ring, top }) {
  const head = top - 1.02, pitch = (head - arcade) / 8;
  // Carry the upper shaft across the small jog beside the shop wing.
  const outline = [ring[0], ring[2], ring[3], ring[4]];
  const front = face(mass, ring[2], ring[3]);
  mass.block(front.rect(1, front.length - 0.9, -0.86, -16), { top: 4.31, tone: recess });
  mass.block(outline, { base: 4.31, top: arcade, tone: precast, soffit: true });
  mass.block(outline, { base: arcade, top: head, tone: bronze, roof: roofs[1] });
  roofSheets(decks, outline, head + 0.025, 1);
  around(mass, outline, (f, i) => {
    const { band, length: w } = f;
    if (i !== 0) shops(mass, glass, f, i === 1);
    else band(0, w, 0, 4.31, 0, precast, -1.35);
    shaft(glass, bricks, f, head, pitch);
    const n = Math.round(w / 0.64);
    for (let j = 0; j < n; j++) {
      const t = w * (j + 0.5) / n;
      band(t - 0.13, t + 0.13, top - 0.35, top - 0.09, 0.58, lintel, -0.1);
    }
  });
  // Mitre the continuous stone bands at the skew Boush corners.
  // Move each corner along the bisector so both faces project equally.
  const normals = outline.map(([x, z], i) => {
    const [u, v] = outline[(i + 1) % outline.length];
    const span = Math.hypot(u - x, v - z);
    return [(v - z) / span, (x - u) / span];
  });
  const offset = d => outline.map(([x, z], i) => {
    const [a, b] = normals.at(i - 1), [c, e] = normals[i];
    const t = d / (1 + a * c + b * e);
    return [x + t * (a + c), z + t * (b + e)];
  });
  const holes = [offset(-0.36).reverse()];
  const course = (base, top, depth, tone) =>
    mass.block(offset(depth), { holes, base, top, tone, edges: false, soffit: true });
  course(4.31, 4.89, 0.24, precast);
  course(4.89, arcade - 0.12, 0.35, cornice);
  course(arcade - 0.12, arcade, 0.48, precast);
  const belt = arcade + 6 * pitch;
  course(belt - 0.12, belt + 0.08, 0.29, precast);
  course(belt + 0.08, belt + 0.18, 0.41, lintel);
  course(head, head + 0.1, 0.39, cornice);
  course(head + 0.1, top - 0.48, 0.3, precast);
  course(top - 0.48, top - 0.35, 0.43, cornice);
  course(top - 0.35, top - 0.09, 0.36, cornice);
  course(top - 0.09, top + 0.07, 0.64, cornice);
  course(top + 0.07, top + 0.15, 0.67, slate);

  // Set the two service roofs down behind the projecting cornice.
  for (const [l, r, depth, height] of [[5.3, 11.5, -8.7, 0.91], [11.5, 18.6, -9.4, 0.48]]) {
    const core = front.rect(l, r, depth, -14.3);
    mass.block(core, { base: head, top: head + height, tone: cornice });
    roofSheets(decks, core, head + height + 0.025, 0);
  }
}

// The stone shopfront continues past the end of the tall block, one
// metre behind it. The head of the high ribbon turns down the lane.
function wingShops(mass, glass, { point, band, length: w }) {
  const head = 3.42, sill = 1.29;
  const wall = (l, r) => {
    band(l, r, 0, head, 0, precast, -1.19);
    band(l, r, 0, 0.29, 0.055, cornice, -0.1);
  };
  const display = (l, r, n) => {
    band(l, r, 0, sill, 0, precast, -0.52);
    band(l, r, 0, 0.29, 0.055, cornice, -0.1);
    band(l, r, sill, sill + 0.1, 0.09, lintel, -0.44);
    band(l, r, sill + 0.1, head, -0.34, recess, -0.52);
    const inset = face(mass, point(l, -0.34), point(r, -0.34));
    lights(glass, inset, 0, r - l, sill + 0.1, head, n, bronze, n);
  };
  // Recess both entries behind splayed stone jambs. Keep the paving
  // continuous to the door leaves and close the soffit above each cut.
  const entry = (l, r) => {
    const inset = face(mass, point(l + 0.36, -1.12), point(r - 0.36, -1.12));
    const span = inset.length;
    for (const [a, b] of [[l, l + 0.36], [r, r - 0.36]]) {
      const cheek = [point(a), point(b, -1.12), point(a, -1.12)];
      mass.block(a < b ? cheek : cheek.reverse(), { top: head, tone: cornice });
    }
    band(l, r, 0, 0.045, 0.045, cornice, -1.15);
    inset.band(0, span, 0, head, 0, recess, -0.18);
    lights(glass, inset, 0, span, 0.08, 2.54, 2, bronze);
    lights(glass, inset, 0, span, 2.54, head, 1, bronze, 1);
    doors(inset, span / 2, span / 2, bronze, 2.47);
  };
  wall(0, 0.62);
  display(0.62, 3.07, 2);
  wall(3.07, 3.56);
  entry(3.56, 6.28);
  wall(6.28, 7.05);
  display(7.05, 9.91, 3);
  wall(9.91, 10.32);
  entry(10.32, 13.04);
  wall(13.04, w);
}

// Group the openings on the service return on either side of the
// loading bay. Carry the brick bond across each sill and the parapet.
function wingLane(glass, bricks, { point, band, length: w }) {
  const wall = (l, r, top) => {
    band(l, r, 0, top, 0, masonry[1], -0.86);
    brickFace(bricks, point(l), point(r), top, buff, 0, { scale: 0.94, offset: w - r });
  };
  wall(0, 1.34, 3.42);
  for (const [l, r] of [[1.34, 8.95], [14.15, w - 1.25]]) {
    wall(l, r, 1.29);
    band(l, r, 1.29, 1.39, 0.11, precast, -0.44);
    band(l, r, 1.39, 3.42, -0.32, recess, -0.54);
    for (let i = 0; i < 6; i++) {
      const x = l + (r - l) * i / 6;
      glass.panel(point(x + 0.04), point(x + (r - l) / 6 - 0.04), 1.46, 3.35,
        windows[1], -0.28, officeGlass[i % 4]);
      if (i === 3) band(x - 0.11, x + 0.11, 1.39, 3.42, -0.035, bronze, -0.34);
    }
  }
  wall(8.95, 9.88, 3.42);
  wall(13.22, 14.15, 3.42);
  wall(w - 1.25, w - 0.62, 3.42);
  band(9.88, 13.22, 0, 3.42, -0.79, bronze, -0.92);
  for (const x of [9.96, 11.59]) {
    band(x, x + 1.55, 0.05, 3.32, -0.74, slate, -0.8);
    glass.panel(point(x + 0.12), point(x + 1.43), 2.18, 3.12, recess, -0.69, windows[1]);
  }
  band(9.88, 13.22, 0, 0.045, 0.04, cornice, -0.8);
  band(9.56, 13.54, 3.42, 3.62, 0.83, slate, -0.06);
}

export function yorkWing(mass, bricks, glass, decks, { ring }) {
  const roof = 4.3, parapet = 4.92;
  mass.block(ring, { base: 3.42, top: roof, tone: masonry[1], roof: roofs[2], soffit: true });
  roofSheets(decks, ring, roof + 0.025, 4, 1.24);
  around(mass, ring, (f, i) => {
    const { length: w, band, point } = f;
    band(0, w, roof, parapet, 0, masonry[1], -0.3);
    band(-0.07, w + 0.07, parapet, parapet + 0.12, 0.07, cornice, -0.37);
    if (i === 5) {
      wingShops(mass, glass, f);
      const count = Math.round(w / 1.48);
      for (let j = 0; j < count; j++) {
        band(w * j / count + 0.01, w * (j + 1) / count - 0.01, 3.42, parapet, 0.085, precast, -0.07);
      }
      band(-0.1, w, 3.42, 3.54, 0.15, cornice, -0.13);
      band(-0.15, w, parapet - 0.14, parapet, 0.17, precast, -0.04);
      return;
    }
    if (i === 4) {
      wingLane(glass, bricks, f);
      brickFace(bricks, point(0), point(w), parapet, buff, 3.42, { scale: 0.94, rise: 3.42 });
      band(w - 0.62, w + 0.085, 0, parapet, 0.055, precast, -0.64);
      return;
    }
    band(0, w, 0, 3.42, 0, masonry[1], -0.32);
    if (i === 6) return;
    brickFace(bricks, point(0), point(w), parapet, buff, 0, { scale: 0.94 });
    if (i < 2) return;
    if (i === 2) {
      // Paired service doors facing the tapered court behind the tower.
      band(1.08, 4.84, 0, 3.48, 0.08, bronze);
      for (const x of [1.2, 2.97]) {
        band(x, x + 1.74, 0.04, 3.32, 0.11, slate);
        f.panel(x + 0.12, x + 1.62, 2.44, 3.2, recess, 0.14, windows[1]);
      }
      band(0.85, 5.07, 3.48, 3.7, 0.94, cornice);
      return;
    }
    band(0, w, 0, 0.31, 0.09, cornice);
    const span = (w - 1.1) / 2;
    for (let j = 0; j < 2; j++) {
      const l = 1 + j * span, r = l + span - 0.9;
      lights(glass, f, l, r, 1.02, 3.16, 3, bronze, j);
      band(l - 0.09, r + 0.09, 0.91, 1.02, 0.17, precast);
      band(l - 0.09, r + 0.09, 3.16, 3.3, 0.14, precast);
    }
  });
}
