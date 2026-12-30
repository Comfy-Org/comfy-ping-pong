import { FRONTAGE } from '../materials.js';
import { brickPanel, roofSheets } from './parts.js';
import { yorkDeck } from '../props/Parking.js';
import { around, brickFace, face } from './StreetFront.js';

const { masonry, lintel, cornice, roofs, slate, recess, officeGlass, tires, windows, exchangeStone } = FRONTAGE;
// A taller street storey carries four short parking levels and the roof.
const rise = 3.04, first = 4.14, deck = first + 4 * rise;
const york = 5.7, bute = 6.9;

// The city photo from Bute shows two blue slots facing the cross street,
// a pale three-sided frame and a solid red return along Boush.
function lift(mass, bricks, glass, formwork, decks, ring, side, slots) {
  const h = deck + (slots === 2 ? 5.12 : 4.48);
  const { point, rect, length: w, band } = face(mass, ring[side], ring[side + 1]);
  const depth = face(mass, ring[1], ring[2]).length;
  const sill = 0.52, head = h - 1.46;
  const width = slots === 2 ? 1.78 : 2.46;
  // Fold the wall back into each shaft. Keep the glass inside the
  // reveals all the way up, including where the slabs meet the tower.
  const outline = [point(0)];
  for (let i = 0; i < slots; i++) {
    const x = w / 2 + (i - (slots - 1) / 2) * (width + 0.96);
    const a = x - width / 2, b = x + width / 2;
    outline.push(point(a), point(a, -0.46), point(b, -0.46), point(b));
    band(a, b, sill, head, -0.35, slate, -0.47);
    const step = (head - sill) / 14;
    for (let j = 0; j < 14; j++) {
      const y = sill + j * step;
      glass.panel(point(a + 0.055, -0.35), point(b - 0.055, -0.35),
        y + 0.036, y + step - 0.036, officeGlass[0], 0.028, officeGlass[2]);
    }
    band(a - 0.04, b + 0.04, sill - 0.09, sill, 0.065, cornice, -0.46);
  }
  outline.push(point(w), point(w, -depth), point(0, -depth));
  mass.block(outline, { base: sill, top: head, tone: masonry[0], edges: false });
  mass.block(ring, { top: sill, tone: masonry[0], edges: false });
  mass.block(ring, { base: head, top: h - 0.62, tone: masonry[0], soffit: true, edges: false });
  for (let i = 0; i <= slots; i++) {
    brickFace(bricks, outline[i * 4], outline[i * 4 + 1], head, masonry[1], sill, { rise: sill });
  }
  for (const [y, top] of [[0, sill], [head, h - 0.62]]) {
    brickFace(bricks, point(0), point(w), top, masonry[1], y, { rise: y });
  }
  for (const a of [0, w - 0.66]) {
    band(a, a + 0.66, 0, h - 0.62, 0.18, lintel, -0.54);
    brickFace(formwork, point(a, 0.18), point(a + 0.66, 0.18), h - 0.62, exchangeStone, 0, { scale: 0.84 });
  }
  // The light stone surround turns the corner above the brick. The
  // Bute tower has a low metal hip, the York end a flat recessed lid.
  const buteEnd = slots === 2;
  const rim = d => rect(-d, w + d, d, -depth - d);
  mass.block(rim(0.18), { base: h - 0.62, top: h, tone: lintel, roof: roofs[1], edges: false, soffit: true });
  around(mass, ring, ({ length, band, point }, i) => {
    if (i !== side) brickFace(bricks, point(0), point(length), h - 0.62, masonry[0]);
    if (i === 1) {
      const x = side === 0 ? 0 : length - 0.68;
      band(x, x + 0.68, 0, h - 0.62, 0.1, lintel, -0.18);
      band(0, length, 0, 0.3, 0.075, cornice);
    }
    if (!buteEnd) band(-0.18, length + 0.18, h, h + 0.16, 0.18, slate, -0.24);
  });
  if (buteEnd) {
    const eave = rim(0.31), crest = rim(-2.66);
    mass.block(eave, { base: h, top: h + 0.17, tone: slate, edges: false, soffit: true });
    mass.loft(eave, crest, h + 0.17, h + 0.96, slate, { cap: true });
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      roofSheets(decks, [eave[i], eave[j], crest[j], crest[i]], h + 0.19, 0, 1.72, 0.79 / 2.97, slate);
    }
    roofSheets(decks, crest, h + 0.98, 0, 1.72, 0, slate);
  } else {
    roofSheets(decks, rim(-0.21), h + 0.02, 0);
  }

  // Two low windows overlook the top parking aisle from the landing.
  const landing = face(mass, ring[3], ring[0]);
  const mid = depth / 2;
  landing.band(0, depth, deck, h - 0.62, 0.06, lintel, -0.12);
  brickFace(formwork, landing.point(0, 0.06), landing.point(depth, 0.06), h - 0.62, lintel, deck, { scale: 0.84 });
  for (const x of [mid - 1.47, mid + 1.47]) {
    landing.band(x - 1.04, x + 1.04, deck + 0.41, deck + 2.34, 0.16, masonry[0]);
    glass.panel(landing.point(x - 0.91), landing.point(x + 0.91),
      deck + 0.55, deck + 2.21, tires, 0.18, officeGlass[0]);
  }
}

// Recess the grilles behind a pair of segmental brick arches in each
// structural bay. Their soffits run right back to the first deck.
function arcade(mass, bricks, { band, point, rect }, l, r, vestibule) {
  const mid = (l + r) / 2;
  const [px, pz] = point(l), [qx, qz] = point(r);
  const turn = Math.atan2(qz - pz, px - qx);
  if (!vestibule) {
    band(mid - 0.28, mid + 0.28, 0, 3.74, 0.08, masonry[0], -0.62);
    brickFace(bricks, point(mid - 0.28, 0.08), point(mid + 0.28, 0.08), 3.74, masonry[0], 0, { offset: mid - 0.28 });
  }
  const openings = vestibule ? [[l, r]] : [[l, mid - 0.28], [mid + 0.28, r]];
  for (const [a, b] of openings) {
    const x = (a + b) / 2, half = (b - a) / 2;
    // A shallow segment of a circle, springing above the transom.
    const camber = vestibule ? 0.38 : 0.28;
    const radius = (half ** 2 + camber ** 2) / (2 * camber);
    const y = t => 3.42 - radius + Math.sqrt(radius ** 2 - (half * t) ** 2);
    for (const sign of [-1, 1]) {
      const course = t => {
        const edge = x + sign * half * t;
        const outer = x + sign * (half + 0.025);
        return rect(Math.min(edge, outer), Math.max(edge, outer), 0.055, -0.62);
      };
      const step = -1 / 5;
      for (let j = 0; j < 5; j++) {
        const t = 1 + j * step;
        mass.loft(course(t), course(t + step), y(t), y(t + step), masonry[0]);

        // Clip the brick skin to the same arc. Interpolate the UV
        // at the cut so the horizontal courses stay level across bays.
        const u = x + sign * half * t;
        const v = x + sign * half * (t + step);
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
    if (vestibule) {
      band(a, b, 0, 3.46, -0.71, slate, -0.82);
      const span = (b - a) / 6;
      for (let k = 0; k < 6; k++) {
        const start = a + k * span;
        const door = k === 2 || k === 3;
        for (const [base, top] of [[door ? 0.12 : 0.32, 2.48], [2.56, 3.43]]) {
          vestibule.panel(point(start + 0.04, -0.71), point(start + span - 0.04, -0.71),
            base, top, windows[2], 0.045, officeGlass[1]);
        }
      }
      band(a, b, 0, 0.07, 0.06, cornice, -0.72);
      continue;
    }
    band(a, b, 0, 0.16, 0.08, masonry[2], -0.63);
    for (let j = 1; j < 11; j++) {
      const t = a + (b - a) * j / 11;
      band(t - 0.024, t + 0.024, 0.16, 3.46, -0.48, slate, -0.54);
    }
    for (const y of [1.08, 2.46]) band(a, b, y, y + 0.065, -0.44, slate, -0.56);
  }
}

// Fit the ramp between the two inner rows of stalls. The side walls
// end below the guard rails, exposing the drop from the York bridge.
function ramp(mass, decks, { rect, band }, l, r, start, end) {
  const lower = deck - rise;
  mass.loft(rect(l, r, -start, -start - 0.28), rect(l, r, -end, -end - 0.28),
    lower, deck, roofs[1], { cap: true });
  roofSheets(decks, rect(l, r, -start, -end), lower + 0.016, 0, 1.12, rise / (end - start));
  band(l - 0.32, r + 0.32, deck - 0.59, deck + 0.74, -start + 0.32, cornice, -start);
  band(l - 0.36, r + 0.36, deck + 0.74, deck + 0.87, -start + 0.36, lintel, -start - 0.04);
  for (const x of [l - 0.16, r + 0.16]) {
    band(x - 0.16, x + 0.16, lower, deck + 0.19, -start, roofs[1], -end);
    for (let j = 0; j <= 8; j++) {
      const t = start + (end - start) * j / 8;
      band(x - 0.21, x + 0.21, deck, deck + 1.16, -t + 0.21, lintel, -t - 0.21);
    }
    for (const h of [0.33, 0.59, 0.85, 1.07]) {
      band(x - 0.055, x + 0.055, deck + h, deck + h + 0.065, -start, cornice, -end);
    }
  }
}

export function yorkGarage(mass, bricks, glass, { ring }, formwork, decks) {
  const f = face(mass, ring[0], ring[1]);
  const depth = face(mass, ring[1], ring[2]).length;
  const { length: w, rect } = f;
  const l = w / 2 - 4.94, r = w / 2 + 4.94, start = 10.5, end = depth - 10.5;
  const well = rect(l, r, -start, -end);
  const slab = rect(0, w - 0.57, -0.52, 0.52 - depth);
  mass.block(rect(8, w - 10, -8, 8 - depth), { top: deck - rise, tone: tires, edges: false });
  for (let k = 1; k <= 5; k++) {
    const y = first + (k - 1) * rise;
    mass.block(slab, { base: y - 0.35, top: y, tone: recess, roof: k === 5 ? roofs[0] : slate,
      holes: k === 5 ? [well.slice().reverse()] : [], soffit: true, edges: false });
  }
  ramp(mass, decks, f, l, r, start, end);
  // The casting joints follow the ramp, stopping at the turning aisles.
  for (const [a, b, near, far] of [[0, w - 0.57, 0.52, start], [0, l, start, end],
    [r, w - 0.57, start, end], [0, w - 0.57, end, depth - 0.52]]) {
    roofSheets(decks, rect(a, b, -near, -far), deck + 0.012, 0, 1.34, 0, lintel);
  }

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
    const width = street ? 0.84 : 0.92;
    const pitch = i === 2 ? (44.05 - l - width / 2) / 4.5 : (r - l - width) / n;
    for (let j = 0; j <= n; j++) {
      const a = j === n ? r - width : l + j * pitch;
      brick(a, a + width, 0, concrete ? first - 0.36 : deck + 1.12, 0.105);
      band(a, a + width, 0, 0.34, 0.15, masonry[2]);
      if (street) {
        band(a, a + width, first, deck - 0.4, -0.58, masonry[2], -1.46);
        band(a + 0.23, a + width - 0.23, deck + 0.72, deck + 1.22, 0.14, lintel, -0.3);
      }
      if (concrete) {
        // The posts come forward through the top beam to frame the
        // brick parapet panels, but sit behind the open floors below.
        band(a, a + width, first - 0.36, deck - 0.35, -0.28, cornice, -1.45);
        band(a, a + width, deck - 0.39, deck + 1.12, 0.15, lintel, -0.65);
        brickFace(formwork, point(a, 0.15), point(a + width, 0.15), deck + 1.12,
          exchangeStone, deck - 0.39, { scale: 0.84, offset: a });
      }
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
        arcade(mass, bricks, wall, b, c, glass);
      } else {
        brick(b, c, 0, 0.82, 0.04);
        band(b, c, 0.82, 0.96, 0.09, cornice, -0.61);
      }
      if (concrete) {
        brick(b, c, deck + 0.18, deck + 1.12, 0.025);
        continue;
      }
      for (let k = 0; k <= 4; k++) {
        const y = first + k * rise;
        if (street) band(b, c, y - 0.55, y - 0.35, -0.32, recess, -1.46);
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
        band(l, r, y - 0.39, y + 0.24, 0.15, lintel, -0.72);
        brickFace(formwork, point(l, 0.15), point(r, 0.15), y + 0.24, exchangeStone, y - 0.39, { scale: 0.84 });
        brick(l, r, y + 0.24, y + 0.92, 0.025);
        mass.loft(wall.rect(l, r, 0.08, -0.62), wall.rect(l, r, 0.02, -0.62),
          y + 0.92, y + 1.02, cornice, { cap: true });
      }
      band(l, r, deck - 0.39, deck + 0.18, 0.13, lintel, -0.61);
      brickFace(formwork, point(l, 0.13), point(r, 0.13), deck + 0.18, exchangeStone, deck - 0.39, { scale: 0.84 });
    }
    band(l, r, deck + 1.12, deck + 1.26, 0.18, cornice, -0.68);
  });
  lift(mass, bricks, glass, formwork, decks, rect(w - york, w, 0, -6.3), 0, 1);
  lift(mass, bricks, glass, formwork, decks, rect(w - bute, w, 7.5 - depth, -depth), 2, 2);
  yorkDeck(mass, f, deck);
}
