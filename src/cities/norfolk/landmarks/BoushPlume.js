// The blocks on either side of Boush between Brooke and Plume.
// Surveyed outlines stay at grade. Setbacks, slab edges and projecting
// window walls start above the shopfronts.
import { FRONTAGE } from '../materials.js';
import { around, brickFace, face, lights } from './StreetFront.js';
import { roofSheets } from './parts.js';

const { bronze, hotelGlass, masonry, lintel, silver, recess, slate, roofs, cornice, precast, stone } = FRONTAGE;

function block(mass, ring, base, top, tone, decks) {
  mass.block(ring, { base, top, tone, edges: false, roof: roofs[1], soffit: base > 0 });
  if (decks) roofSheets(decks, ring, top + 0.02, 0);
}

// The bronze mirror bands turn vertically at both chamfers and at
// the raised entrance bay. Keep their reflections in the tower batch.
function mirrors(glass, { point }, a, b, y, high, out, row) {
  const count = Math.max(1, Math.round((b - a) / 1.54));
  const pitch = (b - a) / count;
  for (let j = 0; j < count; j++) {
    const x = a + j * pitch;
    glass.panel(point(x + 0.023), point(x + pitch - 0.023), y, high,
      row === 0 ? bronze : FRONTAGE.windows[(row + j) % 4 ? 2 : 0], out, hotelGlass[row < 4 ? 0 : 3]);
  }
}

export function townPoint(mass, formwork, glass, decks, { ring, top }) {
  block(mass, ring.filter((_, i) => ![1, 4, 7].includes(i)), 0, top, bronze, decks);
  const podium = 4.7, pitch = (top - podium - 0.9) / 10;
  // The survey splits the long west elevation at a small change in
  // alignment. Use one centreline for its chamfer-to-chamfer frontage.
  const west = face(mass, ring[6], ring[8]);
  const mid = west.length / 2;
  function wall(f, a, b, corner) {
    const { band, point } = f;
    brickFace(formwork, point(a), point(b), top, hotelGlass[0], 0, { scale: 1.8 });
    const n = Math.ceil((b - a) / 6);
    for (let j = 0; j < n; j++) {
      const l = a + (b - a) * j / n, r = a + (b - a) * (j + 1) / n;
      mirrors(glass, f, l + 0.24, r - 0.24, 0.24, 4.06, 0.065, 0);
      band(l, l + 0.24, 0, podium, 0.18, bronze);
      band(l + 0.24, r - 0.24, 3.1, 3.23, 0.12, bronze);
    }
    for (let k = 0; k < 10; k++) {
      const y = podium + pitch * k;
      const margin = corner ? 0.08 : 0.77;
      mirrors(glass, f, a + margin, b - margin, y, y + pitch - (corner ? 0.11 : 1.54),
        corner ? 0.22 : 0.07, k);
      if (!corner) band(a + margin, b - margin, y - 0.12, y, 0.15, bronze);
    }
    if (!corner) {
      band(a, b, 3.91, 4.13, 0.36, bronze);
      band(a, b, 0, 0.28, 0.19, bronze);
    }
    if (corner) {
      for (const x of [a, b - 0.16]) band(x, x + 0.16, podium, top, 0.32, bronze);
    }
    band(a, b, top - 0.25, top + 0.07, 0.21, bronze);
  }
  wall(west, 0, mid - 2.55, false);
  wall(west, mid + 2.55, west.length, false);
  // One continuous opening across the small survey jogs on Plume.
  for (const [a, b] of [[0, 2], [2, 3], [3, 5], [5, 6], [8, 9], [9, 0]]) {
    const f = face(mass, ring[a], ring[b]);
    wall(f, 0, f.length, a === 5 || a === 8);
  }

  const { band, rect } = west;
  for (const x of [mid - 2.62, mid + 2.41]) band(x, x + 0.21, podium, top, 0.94, bronze);
  band(mid - 2.56, mid + 2.56, podium, top, 0.86, masonry[2]);
  for (let i = 0; i < 10; i++) {
    const y = podium + i * pitch;
    mirrors(glass, west, mid - 1.94, mid + 1.94, y, y + pitch - 0.08, 0.91, i);
  }
  lights(glass, west, mid - 2.46, mid + 2.46, 0, podium, 5, bronze);
  band(mid - 3.3, mid + 3.3, 4.21, podium, 2.04, bronze);
  // The small clipped gable continues back as a red ridge above the
  // centre riser. The flat roof is exposed on both sides of it.
  mass.loft(rect(mid - 2.56, mid + 2.56, 0.86, -13), rect(mid - 1.52, mid + 1.52, 0.86, -13),
    top, top + 1.52, masonry[2], { cap: true });
  const eaves = rect(mid - 8, mid + 8, -5, -11);
  block(mass, eaves, top, top + 1.7, bronze);
  mass.loft(rect(mid - 8.2, mid + 8.2, -4.72, -11.28), rect(mid - 8.2, mid + 8.2, -7.7, -8.3),
    top + 1.7, top + 3.21, masonry[0], { cap: true, soffit: true });
}

// Short return on Plume beside the tower.
export function plumeAnnex(mass, bricks, glass, decks, { ring, top }) {
  block(mass, ring, 0, top, masonry[2], decks);
  around(mass, ring, (f, i) => {
    if (i === 3) return;
    const { length: w, point, band } = f;
    brickFace(bricks, point(0), point(w), top, masonry[2]);
    const n = Math.round(w / 3.6);
    for (let j = 0; j < n; j++) {
      const l = j * w / n, r = (j + 1) * w / n;
      lights(glass, f, l + 0.31, r - 0.31, 0.41, 3.88, 2, bronze, j);
      for (const y of [4.64, 7.69]) lights(glass, f, l + 0.51, r - 0.51, y, y + 2.11, 2, bronze, j);
    }
    band(0, w, 4.06, 4.32, 0.23, precast);
    band(0, w, top - 0.57, top, 0.38, cornice);
  });
}

// Set the ramp between the turning aisles, parallel to Boush. The
// penultimate slab is visible through the low end of the opening.
function parkingRoof(mass, ring, side, top, rise, city) {
  const { length: w, rect, band } = side;
  const near = city ? 26 : 10.5, far = near + 6.7;
  const start = 8, end = w - 8;
  const opening = rect(start, end, -near, -far);
  mass.block(ring, { base: top - 0.39, top, tone: recess, roof: roofs[0],
    holes: [opening.reverse()], soffit: true, edges: false });
  const section = t => rect(t, t + 0.26, -near, -far);
  mass.loft(section(start), section(end), top - rise, top, roofs[1]);
  for (const d of [near - 0.32, far]) {
    band(start, end, top - rise, top + 0.81, -d, cornice, -d - 0.32);
    band(start, end, top + 0.81, top + 0.96, -d + 0.05, lintel, -d - 0.37);
  }
  band(start - 0.3, start, top, top + 0.96, -near + 0.32, lintel, -far - 0.32);

  // Lay out the pairs back to back with a drive aisle between rows.
  // Both short ends stay clear of the stairs and the ramp outlets.
  const rows = city ? [1, 12.5, 17.6, 36.8, 41.9, 53.4] : [setback + 0.75, 20.4];
  const spaces = Math.floor((w - 13) / 2.65);
  for (const d of rows) {
    for (let j = 0; j <= spaces; j++) {
      const x = 6.5 + (w - 13) * j / spaces;
      band(x - 0.064, x + 0.064, top, top + 0.025, -d, lintel, -d - 5);
    }
  }
}

// The diagonal stair head is the high point of the City Hall turn.
// Keep the deep eaves parallel to the three surveyed faces. The copper
// folds terminate on a short flat ridge above the paired lights.
function cornerRoof(mass, formwork, glass, ring, top) {
  const f = face(mass, ring[1], ring[2]);
  const { rect, length: w } = f;
  const crown = top + 4.28;
  const box = d => rect(-d, w + d, d, -7.25 - d);
  block(mass, ring.slice(0, 4), top, crown, lintel);
  around(mass, ring.slice(0, 4), (wall, i) => {
    const { point, band, length } = wall;
    if (i === 3) brickFace(formwork, point(0), point(length), crown, lintel, top);
    band(0, length, crown - 0.73, crown - 0.53, 0.17, cornice, -0.17);
    const count = i === 1 ? 3 : 2;
    for (let j = 0; j < count; j++) {
      const x = (j + 0.5) * length / count;
      lights(glass, wall, x - 1.05, x + 1.05, top + 0.78, top + 2.81, 2, slate, j);
      band(x - 1.17, x + 1.17, top + 0.62, top + 0.78, 0.24, precast);
    }
  });
  block(mass, box(0.34), crown - 0.46, crown, lintel);
  mass.block(box(0.5), { base: crown, top: crown + 1.03, tone: FRONTAGE.patina, edges: false });
  mass.loft(box(0.5), box(-2.94), crown + 1.03, crown + 2.71, FRONTAGE.patina);
  block(mass, box(-2.89), crown + 2.69, crown + 2.83, silver);
}

// Group the last bays on each side of the corner under a raised
// parapet. The piers and paired openings turn with the two streets.
function stairWing(mass, formwork, f, l, r, podium, rise, top) {
  const { band, point } = f;
  const head = top + 2.08;
  const pier = (a, b) => {
    band(a, b, podium, head, 0.38, lintel, -0.4);
    brickFace(formwork, point(a, 0.38), point(b, 0.38), head, lintel, podium, { scale: 1.8 });
  };
  for (let j = 0; j < 4; j++) {
    const a = l + (r - l) * j / 4, b = l + (r - l) * (j + 1) / 4;
    pier(a, a + (j % 2 ? 0.4 : 0.91));
    for (let k = 0; k < 6; k++) {
      const y = podium + k * rise;
      band(a, b, y - 0.32, y + 0.76, 0.34, lintel, -0.38);
      band(a, b, y + rise - 0.64, y + rise - 0.32, 0.34, lintel, -0.38);
    }
  }
  pier(r - 0.75, r);
  band(l, r, top - 0.3, head, 0.34, lintel, -0.38);
  brickFace(formwork, point(l, 0.34), point(r, 0.34), head, lintel, top);
  band(l - 0.12, r + 0.12, head - 0.25, head, 0.56, precast, -0.48);
}

// The smaller deck faces Boush broadside. Pull the open spans back
// between two brick end bays, including the actual floor and roof edges.
const setback = 1.35;
function quaySlabs(ring, { length: w, point }) {
  const l = w / 6, r = w - l;
  return [...ring.slice(0, 10), point(l), point(l, -setback),
    point(r, -setback), point(r), ...ring.slice(10)];
}

function quayBays(mass, bricks, formwork, f, along, podium, rise, top) {
  const { length: w, point, band } = f;
  const spans = along ? 6 : 1, pitch = w / spans;
  const brick = masonry[0];
  function skin(batch, l, r, low, high, depth, tone) {
    brickFace(batch, point(l, depth), point(r, depth), high, tone, low,
      { rise: low, offset: l, scale: batch === bricks ? 1 : 1.6 });
  }
  for (let j = 0; j <= spans; j++) {
    const x = j * pitch, end = j <= 1 || j >= spans - 1;
    const half = end ? 0.61 : 0.35;
    // Carry the long elevation past the return so the two plinths
    // meet outside the mapped corner. Stop coping inside each pier.
    const lap = along ? 0.2 : 0;
    const l = Math.max(-lap, x - half), r = Math.min(w + lap, x + half);
    const out = end ? 0.15 : -setback + 0.24;
    const head = top + (end ? 1.66 : 1.13);
    const back = j === 0 || j === spans ? -0.61 : -1.98;
    band(l, r, 0, head, out, end ? brick : precast, back);
    skin(end ? bricks : formwork, l, r, 0.48, head, out, end ? brick : precast);
    band(l, r, 0, 0.48, out + 0.04, slate, out - 0.18);
    band(l - 0.06, r + 0.06, head, head + 0.18, out + 0.08, lintel, back - 0.06);
    if (along && j > 0 && j < spans) {
      // Beams span from the outside piers back to the inner aisle.
      band(l, r, 0, top, -6.6, precast, -7.21);
      for (let k = 0; k <= 3; k++) {
        const y = podium + k * rise;
        band(l, r, y - 0.81, y - 0.39, -1.94, cornice, -8.4);
      }
    }
  }
  for (let j = 0; j < spans; j++) {
    const end = j === 0 || j === spans - 1;
    const l = j * pitch + 0.3, r = (j + 1) * pitch - 0.3;
    const d = end ? 0 : -setback;
    for (let k = -1; k <= 3; k++) {
      const y = k < 0 ? 0.075 : podium + k * rise;
      const low = k < 0 ? y : y - 0.43;
      const sill = y + (end ? (k === 3 ? 1.42 : 0.77) : 0.43);
      band(l, r, low, sill, d + 0.04, end ? brick : precast, d - 0.34);
      skin(end ? bricks : formwork, l, r, low, sill, d + 0.04, end ? brick : precast);
      band(l, r, sill, sill + 0.13, d + 0.11, lintel, d - 0.4);
      if (end && k === 3) continue;
      // Open metal guards sit behind the coping, clear of the masonry.
      for (const h of end ? [1.13] : [0.83, 1.13]) {
        band(l, r, y + h, y + h + 0.07, d - 0.12, silver, d - 0.2);
      }
      for (let i = 1; i < 4; i++) {
        const a = l + pitch * i / 4;
        band(a - 0.04, a + 0.04, sill + 0.13, y + 1.13, d - 0.12, silver, d - 0.2);
      }
    }
  }
}

// The inset ends face the two paths off the main walk. Carry the
// stair glazing past the roof slab to a hipped metal lantern.
function quayStair(mass, bricks, glass, f, podium, rise, top) {
  const { length: w, point, band, rect } = f;
  const high = top + 3.48;
  band(0, w, 0, high, 0, recess, -0.46);
  for (const l of [0, w - 0.91]) {
    band(l, l + 0.91, 0, high, 0.18, masonry[0], -0.54);
    brickFace(bricks, point(l, 0.18), point(l + 0.91, 0.18), high, masonry[0], 0, {});
  }
  lights(glass, f, 0.91, w - 0.91, 0.06, podium - 0.44, 4, bronze);
  band(0.91, w - 0.91, 2.38, 2.5, 0.13, bronze);
  for (const x of [w / 2 - 0.14, w / 2 + 0.14]) band(x - 0.03, x + 0.03, 0.87, 1.54, 0.16, silver, 0.06);
  band(0.49, w - 0.49, podium - 0.46, podium - 0.19, 2.12, FRONTAGE.patina);
  for (let k = 0; k < 4; k++) {
    const y = podium + k * rise;
    lights(glass, f, 0.91, w - 0.91, y - 0.18, y + rise - 0.42, 4, bronze, k);
  }
  for (let i = 1; i < 4; i++) {
    const a = 0.91 + (w - 1.82) * i / 4;
    band(a - 0.055, a + 0.055, podium - 0.19, high, 0.26, bronze);
  }
  band(0, w, top + 2.94, high, -0.46, masonry[0], -5.48);
  band(-0.35, w + 0.35, high, high + 0.25, 0.57, lintel, -5.84);
  mass.loft(rect(-0.35, w + 0.35, 0.57, -5.84), rect(0.94, w - 0.94, -0.81, -4.46),
    high + 0.25, high + 1.52, FRONTAGE.patina, { cap: true });
}

// The two parking buildings share an open section. Span each floor
// between piers, with a deep setback to the dark core. The larger
// structure has a stone shop base and a diagonal glazed stair tower.
export function boushDeck(mass, formwork, glass, decks, { id, ring, top }, bricks) {
  const city = id === 407402959;
  const floors = city ? 6 : 3;
  const podium = city ? 5.86 : 3.54;
  const rise = (top - podium) / floors;
  const core = city
    ? [[-270, 616], [-244, 615], [-242, 657], [-267, 659]]
    : [[-336, 628], [-326, 628], [-326, 664], [-337, 664]];
  const wall = city ? lintel : precast;
  block(mass, core, 0, top - rise, recess);
  // Dark soffits and a floor just inside the open bays give the
  // leading edges depth even when outside the shadow camera.
  block(mass, ring, 0, 0.075, slate);
  const side = city ? face(mass, ring[3], ring[4]) : face(mass, ring[9], ring[10]);
  const slabs = city ? ring : quaySlabs(ring, side);
  for (let i = 0; i < floors; i++) {
    const y = podium + i * rise;
    block(mass, slabs, y - 0.39, y, recess);
  }
  parkingRoof(mass, slabs, side, top, rise, city);

  around(mass, ring, (f, i) => {
    if (!city && (i === 7 || i === 11)) return quayStair(mass, bricks, glass, f, podium, rise, top);
    if (!city && i >= 8 && i <= 10) return quayBays(mass, bricks, formwork, f, i === 9, podium, rise, top);
    const { length: w, point, band } = f;
    const tower = city ? i < 3 || i === 5 || i === 6 : i === 0 || i === 6 || i === 12;
    const stoneBase = city ? stone : cornice;
    const corner = city && i < 3;
    const high = corner ? top + 4.28 : tower ? top + 2.94 : top + 0.92;
    if (tower) {
      // Close the tower faces to the depth of the return walls.
      band(0, w, 0, podium, 0, stoneBase, -0.52);
      const n = corner ? (i === 1 ? 3 : 2) : Math.max(1, Math.round(w / 4));
      const cladding = city ? (corner ? FRONTAGE.exchangeStone : wall) : masonry[0];
      band(0, w, podium, top, 0, city ? wall : cladding, -0.52);
      brickFace(city ? formwork : bricks, point(0), point(w), high, cladding, podium);
      if (!city) {
        band(0, w, podium - 0.32, podium, 0.14, lintel, -0.23);
        for (let j = 1; j < n; j++) {
          const x = w * j / n;
          band(x - 0.26, x + 0.26, podium, high - 0.39, 0.19, masonry[0]);
          brickFace(bricks, point(x - 0.26, 0.19), point(x + 0.26, 0.19),
            high - 0.39, masonry[0], podium, { offset: x - 0.26 });
        }
      }
      if (corner) {
        band(0, w, podium - 0.51, podium, 0.33, precast, -0.32);
        band(0, w, 3.52, 3.68, 0.16, bronze);
        if (i === 1) {
          band(0.54, w - 0.54, 3.35, 3.52, 1.56, slate, -0.14);
          band(0.46, w - 0.46, 3.52, 3.77, 1.62, FRONTAGE.patina, -0.14);
        }
      }
      for (let j = 0; j < n; j++) {
        const l = j * w / n, r = (j + 1) * w / n;
        const door = corner && i === 1 && j === 1;
        lights(glass, f, l + 0.6, r - 0.6, door ? 0.08 : 0.42, podium - 1.4, 2, bronze);
        if (door) band(l + 0.6, r - 0.6, 2.46, 2.64, 0.13, bronze);
        for (let k = 0; k < floors; k++) {
          const y = podium + k * rise;
          lights(glass, f, l + 0.52, r - 0.52, y + 0.76, y + rise - 0.39, corner ? 2 : 3, silver, k);
          if (corner) band(l + 0.38, r - 0.38, y + 0.61, y + 0.76, 0.23, precast);
        }
      }
      band(0, w, top + 0.15, top + 0.45, 0.21, cornice, -0.61);
      if (!corner) band(0, w, high - 0.39, high, 0.21, lintel, -0.64);
      return;
    }
    const n = Math.max(1, Math.round(w / 7.9));
    const pitch = w / n;
    for (let j = 0; j < n; j++) {
      const l = j * pitch, r = l + pitch;
      const drive = city ? i === 8 && (j === 3 || j === 4) : i === 3 && j === 1;
      if (!drive && city) {
        band(l, r, 0, podium - 0.39, 0, stoneBase, -0.32);
        brickFace(formwork, point(l), point(r), podium - 0.45, stoneBase);
        lights(glass, f, l + 0.66, r - 0.66, 0.32, 4.06, 4, bronze, j);
      }
      if (drive) {
        band(l, r, podium - 1.6, podium, 0.17, stoneBase);
        if (city) {
          band(l, r, 4.04, 4.26, 0.49, slate, -7.64);
          band(l + 0.22, l + 0.75, 0, 4.04, -0.31, cornice, -6.4);
        }
      }
      if (!city && !drive) {
        band(l, r, 0.07, 0.98, 0.08, precast, -0.26);
        band(l, r, 0.98, 1.12, 0.12, lintel, -0.3);
      }
      band(l, l + 0.62, 0, high, 0.16, wall, -0.7);
      if (city) band(l, l + 0.79, 0, podium, 0.19, stoneBase, -0.74);
      // Tall piers break the skyline between the open bays.
      if (city && (i === 3 || i === 8) && j > 1 && j < n - 1 && j % 2 === 0) {
        band(l - 0.2, l + 0.82, podium, top + 1.86, 0.41, lintel, -0.68);
        brickFace(formwork, point(l - 0.2, 0.41), point(l + 0.82, 0.41), top + 1.86,
          lintel, podium, { scale: 1.8 });
        band(l - 0.28, l + 0.9, top + 1.86, top + 2.08, 0.49, precast, -0.78);
        mass.loft(f.rect(l - 0.21, l + 0.83, 0.42, -0.71), f.rect(l + 0.27, l + 0.35, -0.1, -0.18),
          top + 2.08, top + 2.65, FRONTAGE.patina);
      }
      // The punched wings have their own supports in front of the slab.
      const wing = city && ((i === 3 && j < 2) || (i === 8 && j >= n - 2));
      if (!wing) band(l + pitch / 2, l + pitch / 2 + 0.3, podium, top, -0.23, cornice, -0.62);
    }
    band(w - 0.56, w, 0, high, 0.16, wall, -0.58);
    for (let k = 0; k <= floors; k++) {
      const y = podium + k * rise;
      band(0, w, y - 0.32, y + 0.87, 0.09, wall, -0.27);
      band(0, w, y + 0.87, y + 0.98, 0.14, silver, -0.33);
    }
    if (city) {
      if (i === 3) stairWing(mass, formwork, f, 0, 2 * pitch, podium, rise, top);
      if (i === 8) stairWing(mass, formwork, f, w - 2 * pitch, w, podium, rise, top);
      band(0, w, podium - 0.56, podium, 0.34, stoneBase, -0.42);
      band(0, w, 4.1, 4.36, 0.33, stoneBase, -0.4);
    }
  });
  if (city) {
    cornerRoof(mass, formwork, glass, ring, top);
    block(mass, [ring[5], ring[6], ring[7], [-221.4, 610], [-235.8, 610]], top, top + 2.94, wall, decks);
  } else {
    for (const i of [6, 12]) {
      const f = face(mass, ring[i], ring[(i + 1) % ring.length]);
      // Step the stair enclosure up above the landing on the quay
      // side. Return the glass and cap onto the open deck.
      const w = f.length;
      block(mass, f.rect(0, w, 0, -5.86), top, top + 2.94, wall, decks);
      const back = face(mass, f.point(w, -5.86), f.point(0, -5.86));
      const bays = Math.round(w / 4);
      for (const wall of [f, back]) {
        for (let j = 0; j < bays; j++) {
          const x = (j + 0.5) * w / bays;
          lights(glass, wall, x - 1.42, x + 1.42, top + 0.67, top + 2.36, 3, slate, j);
        }
        wall.band(0, w, top + 2.55, top + 2.94, 0.22, lintel, -0.38);
      }
      const l = i === 6 ? 0.54 : w - 6.34;
      block(mass, f.rect(l, l + 5.8, -0.32, -5.46), top + 2.94, top + 4.32, slate, decks);
      f.band(l - 0.2, l + 6, top + 4.22, top + 4.47, -0.12, cornice, -5.66);
    }
  }
}

// Harbour Place. Keep the stepped faces on the water side. The long
// balcony fronts pivot in pairs towards the channel, with deeper
// shadows under the penthouse eaves than under the typical floors.
export function harbourPlace(mass, bricks, glass, decks, { ring, top }) {
  const cap = top - 3.28, lobby = 4.64, rise = (cap - lobby) / 8;
  block(mass, ring, 0, cap, masonry[2], decks);
  around(mass, ring, (f, i) => {
    const { length: w, point, band } = f;
    if (w < 2) return;
    brickFace(bricks, point(0), point(w), cap, masonry[2]);
    const bays = Math.max(1, Math.round(w / 5.26));
    for (let j = 0; j < bays; j++) {
      const l = j * w / bays, r = (j + 1) * w / bays;
      lights(glass, f, l + 0.45, r - 0.45, 0.35, lobby - 0.5, 3, bronze, j);
      const balcony = ((i === 2 || i === 4 || i === 6) && j !== 0) ||
        (i === 10 && (j < 3 || j > 5));
      for (let k = 0; k < 8; k++) {
        const y = lobby + k * rise;
        lights(glass, f, l + 0.42, r - 0.42, y + (balcony ? 0.05 : 1.08),
          y + rise - 0.6, 3, bronze, k + j);
        if (!balcony) continue;
        const a = point(l, 1.12), b = point(r, 1.97);
        const slab = [a, b, point(r), point(l)];
        block(mass, slab, y - 0.25, y, cornice);
        const rail = face(mass, a, b);
        rail.band(0, rail.length, y, y + 0.86, 0, masonry[2], -0.19);
        rail.band(0, rail.length, y + 0.86, y + 1.01, 0.05, bronze, -0.23);
        for (const [x, depth] of [[l, 1.12], [r - 0.13, 1.94]]) {
          band(x, x + 0.13, y, y + 1.01, depth, masonry[2]);
        }
      }
    }
    band(0, w, lobby - 0.32, lobby, 0.22, cornice);
    band(0, w, cap - 0.38, cap, 0.42, masonry[0]);
  });
  const water = face(mass, ring[0], ring[9]);
  for (const [l, r, depth, height] of [[2, 18, 2.9, top], [18, 35, 1.6, top + 0.84], [35, 49, 3.5, top]]) {
    const wing = water.rect(l, r, -depth, -23);
    block(mass, wing, cap, height, bronze, decks);
    for (const i of [0, 2]) {
      const f = face(mass, wing[i], wing[i + 1]);
      lights(glass, f, 0, f.length, cap + 0.35, height - 0.33, 9, bronze);
      f.band(0, f.length, height - 0.35, height, 1.85, lintel);
      mass.loft(f.rect(0, f.length, 1.84, -3), f.rect(0, f.length, -1.18, -3),
        height, height + 1.54, cornice, { cap: true });
    }
  }
}

// Compact utility house on the quay. Recess the louvres and roof
// lantern inside the shore outline, including the two clipped corners.
export function quayHouse(mass, bricks, decks, { ring }) {
  const sill = 1.36, eaves = 6.1;
  block(mass, ring, 0, sill, cornice);
  const inset = ring.map(([x, z]) => [x - (x + 324) * 0.06, z - (z - 700) * 0.08]);
  block(mass, inset, sill, eaves, masonry[2], decks);
  around(mass, inset, ({ length: w, point, band, panel }) => {
    if (w < 3) return;
    brickFace(bricks, point(0), point(w), eaves, masonry[2], sill);
    const n = Math.round(w / 3.3);
    for (let j = 0; j < n; j++) {
      const l = j * w / n + 0.42, r = (j + 1) * w / n - 0.42;
      panel(l, r, 2.31, 5.38, recess, 0.04);
      for (let k = 0; k < 8; k++) panel(l, r, 2.45 + 0.36 * k, 2.62 + 0.36 * k, slate, 0.08, silver);
    }
    band(0, w, eaves - 0.33, eaves, 0.12, precast);
  });
  const f = face(mass, ring[0], ring[1]);
  block(mass, f.rect(2, 11, -2.4, -7.4), eaves, 7.1, slate);
  mass.loft(f.rect(1.8, 11.2, -2.2, -7.6), f.rect(2.4, 10.6, -4.6, -5.2), 7.1, 8.45, FRONTAGE.patina, { cap: true, soffit: true });
}
