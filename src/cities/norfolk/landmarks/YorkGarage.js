import { FRONTAGE } from '../materials.js';
import { brickPanel } from './parts.js';
import { yorkDeck } from '../props/Parking.js';
import { around, brickBlock, brickFace, face, shopWindows } from './StreetFront.js';

const { masonry, lintel, cornice, roofs, slate, recess, officeGlass, tires, windows } = FRONTAGE;
// A taller street storey carries four short parking levels and the roof.
const rise = 3.04, first = 4.14, deck = first + 4 * rise;
const york = 5.7, bute = 6.9;

// The city photo from Bute shows two blue slots facing the cross street,
// a pale three-sided frame and a solid red return along Boush.
function lift(mass, bricks, glass, ring, side, lights) {
  const h = deck + (lights === 2 ? 4.52 : 3.86);
  brickBlock(mass, bricks, ring, h, masonry[0]);
  around(mass, ring, ({ length: w, band, panel, point }, i) => {
    if (i === side) {
      for (const x of [0, w - 0.57]) band(x, x + 0.57, 0, h, 0.26, lintel, -0.16);
      band(0.57, w - 0.57, h - 0.54, h, 0.26, lintel);
      const width = lights === 1 ? 2.34 : 1.72;
      for (let j = 0; j < lights; j++) {
        const x = w / 2 + (j - (lights - 1) / 2) * (width + 0.92);
        const a = x - width / 2, b = x + width / 2;
        panel(a, b, 0.44, h - 1.18, slate, 0.055);
        const step = (h - 1.62) / 12;
        for (let k = 0; k < 12; k++) {
          const y = 0.44 + k * step;
          glass.panel(point(a + 0.06), point(b - 0.06), y + 0.04, y + step - 0.035,
            windows[1], 0.08, officeGlass[1]);
        }
        for (const t of [a - 0.11, b]) band(t, t + 0.11, 0.39, h - 1.12, 0.19, masonry[1]);
      }
    }
    if (i === 1) {
      const x = side === 0 ? 0 : w - 0.44;
      band(x, x + 0.44, 0, h, 0.16, lintel);
      band(0, w, 0, 0.36, 0.095, cornice);
    }
    band(-0.08, w + 0.08, h, h + 0.13, 0.12, slate, -0.42);
  });
}

// Recess the grilles behind a pair of segmental brick arches in each
// structural bay. Their soffits run right back to the first deck.
function arcade(mass, bricks, { band, point, rect }, l, r) {
  const mid = (l + r) / 2;
  const [px, pz] = point(l), [qx, qz] = point(r);
  const turn = Math.atan2(qz - pz, px - qx);
  band(mid - 0.34, mid + 0.34, 0, 3.74, 0.08, masonry[0], -0.62);
  brickFace(bricks, point(mid - 0.34, 0.08), point(mid + 0.34, 0.08), 3.74, masonry[0], 0, { offset: mid - 0.34 });
  for (const [a, b] of [[l, mid - 0.34], [mid + 0.34, r]]) {
    const x = (a + b) / 2, radius = (b - a) / 2;
    for (const sign of [-1, 1]) {
      const course = t => {
        const edge = x + sign * radius * Math.cos(t);
        const outer = x + sign * (radius + 0.025);
        return rect(Math.min(edge, outer), Math.max(edge, outer), 0.055, -0.62);
      };
      const y = t => 2.64 + 0.78 * Math.sin(t);
      const step = Math.PI / 16;
      for (let j = 0; j < 8; j++) {
        const t = j * step;
        mass.loft(course(t), course(t + step), y(t), y(t + step), masonry[0]);

        // Clip the brick skin to the same ellipse. Interpolate the UV
        // at the cut so the horizontal courses stay level across bays.
        const u = x + sign * radius * Math.cos(t);
        const v = x + sign * radius * Math.cos(t + step);
        const height = 3.74 - y(t);
        const patch = brickPanel(Math.abs(u - v), height, masonry[0], { offset: Math.min(u, v), rise: y(t) });
        const { position, uv } = patch.attributes;
        const corner = sign > 0 ? 2 : 3;
        const dy = y(t + step) - y(t);
        position.setY(corner, dy - height / 2);
        uv.setY(corner, uv.getY(corner) + (uv.getY(0) - uv.getY(corner)) * dy / height);
        const [cx, cz] = point((u + v) / 2, 0.072);
        bricks.add(patch, cx, y(t) + height / 2, cz, turn);
      }
    }
    band(a, b, 3.42, 3.74, 0.055, masonry[0], -0.62);
    band(a, b, 0, 0.24, 0.12, cornice, -0.63);
    for (let j = 1; j < 11; j++) {
      const t = a + (b - a) * j / 11;
      band(t - 0.024, t + 0.024, 0.24, 3.5, -0.32, slate, -0.38);
    }
    for (const y of [1.08, 2.46]) band(a, b, y, y + 0.065, -0.28, slate, -0.41);
  }
}

// Five elevated slabs and an open ramp well. The last flight climbs
// from the penultimate floor to the turning aisle at the Bute end.
export function yorkGarage(mass, bricks, glass, { ring }) {
  const f = face(mass, ring[0], ring[1]);
  const depth = face(mass, ring[1], ring[2]).length;
  const { length: w, rect } = f;
  const well = rect(23, 30.5, -11, 11 - depth);
  mass.block(rect(8, w - 8, -8, 8 - depth), { top: deck - rise, tone: tires, edges: false });
  for (let k = 1; k <= 5; k++) {
    const y = first + (k - 1) * rise;
    mass.block(ring, { base: y - 0.35, top: y, tone: recess, roof: k === 5 ? roofs[0] : slate,
      holes: k === 5 ? [well.slice().reverse()] : [], soffit: true, edges: false });
  }
  mass.loft(rect(23, 30.5, -11, -11.2), rect(23, 30.5, 11.2 - depth, 11 - depth),
    deck - rise, deck, roofs[1], { cap: true });
  for (const x of [22.64, 30.5]) {
    f.band(x, x + 0.36, deck - rise, deck + 0.89, -10.68, cornice, 10.68 - depth);
    f.band(x - 0.04, x + 0.4, deck + 0.89, deck + 1.05, -10.6, lintel, 10.6 - depth);
  }
  f.band(22.64, 30.86, deck, deck + 1.05, -10.68, cornice, -11);

  around(mass, ring, (wall, i) => {
    const { length, band, point } = wall;
    const l = i === 1 ? 6.3 : i === 2 ? bute : 0;
    const r = length - (i === 0 ? york : i === 1 ? 7.5 : 0);
    const street = i === 1, concrete = i % 2 === 0;
    const brick = (a, b, y, h, d) => {
      band(a, b, y, h, d, masonry[0], -0.62);
      brickFace(bricks, point(a, d), point(b, d), h, masonry[0], y, { rise: y, offset: a });
    };

    // Align the penultimate opening with the mapped Bute driveway.
    // The last bay is narrower, between the entrance and the lane.
    const n = street ? 8 : i === 2 ? 6 : Math.round((r - l) / 7.65);
    const width = street ? 1.12 : 0.92;
    const pitch = i === 2 ? (44.05 - l - width / 2) / 4.5 : (r - l - width) / n;
    for (let j = 0; j <= n; j++) {
      const a = j === n ? r - width : l + j * pitch;
      brick(a, a + width, 0, concrete ? first - 0.36 : deck + 1.12, 0.105);
      band(a, a + width, 0, 0.34, 0.15, masonry[2]);
      if (concrete) band(a, a + width, first - 0.36, deck - 0.35, -0.65, roofs[1], -1.45);
      if (j > 0 && j < n) band(a, a + width, 0, deck - 0.35, -4.7, roofs[1], -5.42);
      if (j === n) break;
      const b = a + width, c = j === n - 1 ? r - width : a + pitch;
      if (street) {
        arcade(mass, bricks, wall, b, c);
      } else if ((i === 2 && j === 4) || (i === 0 && j === 1)) {
        brick(b, c, 3.07, first - 0.39, 0.12);
        band(b - 0.24, c + 0.24, 2.8, 3.08, 1.19, slate, -1.24);
        // Return both jambs into the shaded drive. Close off the
        // daylight from the adjacent lane behind the entry canopy.
        for (const x of [b - 0.36, c]) {
          band(x, x + 0.36, 0, first - 0.35, -0.58, cornice, -7.96);
          band(x - 0.04, x + 0.4, 0, 0.42, -0.52, slate, -7.96);
        }
        band(b, c, 0, first - 0.35, -7.86, tires, -8.1);
        band(b, c, 0, 0.05, -0.12, slate, -7.89);
        for (const d of [-2.36, -5.42]) band(b, c, 3.05, first - 0.35, d, roofs[1], d - 0.46);
      } else if (concrete && (i === 2 ? j === 0 : j === n - 1)) {
        band(b, c, 0, first - 0.39, 0.03, masonry[0], -0.72);
        shopWindows(wall, (b + c) / 2, c - b, true);
      } else {
        brick(b, c, 0, 0.82, 0.04);
        band(b, c, 0.82, 0.96, 0.09, cornice, -0.61);
      }
      if (concrete) continue;
      for (let k = 0; k <= 4; k++) {
        const y = first + k * rise;
        brick(b, c, y - 0.4, y + 1.01, 0.04);
        band(b, c, y + 1.01, y + 1.11, 0.085, masonry[2], -0.59);
        if (k < 4) band(b, c, y + 1.13, y + 1.24, -0.13, slate, -0.22);
      }
    }
    // The pale spandrels on York and Bute run past recessed supports,
    // ending at the brick roof parapet and the taller stair enclosures.
    if (concrete) {
      for (let k = 0; k < 4; k++) {
        const y = first + k * rise;
        band(l, r, y - 0.39, y + 0.84, 0.12, lintel, -0.52);
        band(l, r, y + 0.84, y + 0.97, 0.17, cornice, -0.56);
      }
      band(l, r, deck - 0.39, deck + 0.06, 0.13, lintel, -0.61);
      brick(l, r, deck + 0.06, deck + 1.12, 0.055);
    }
    band(l, r, deck + 1.12, deck + 1.26, 0.18, cornice, -0.68);
  });
  lift(mass, bricks, glass, rect(w - york, w, 0, -6.3), 0, 1);
  lift(mass, bricks, glass, rect(w - bute, w, 7.5 - depth, -depth), 2, 2);
  yorkDeck(mass, f, deck);
}
