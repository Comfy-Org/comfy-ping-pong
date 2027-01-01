import { FRONTAGE } from '../materials.js';
import { around, brickFace, face } from './StreetFront.js';
import { brickPanel, roofSheets } from './parts.js';

const { masonry, roofs, slate, bronze, lintel, cornice, tires, windows, sky, paint } = FRONTAGE;

// Keep both the courses and the larger whitewash pattern in register
// across separate strips of wall, including the heads above the shops.
function wash(batch, f, a, b, bottom, top, depth = 0, tone = paint[0]) {
  brickFace(batch, f.point(a, depth), f.point(b, depth), top, tone, bottom, { offset: a, rise: bottom });
}

// The steel lights sit behind the brick reveals. The top-hung vents
// lean out from the same head rail as the fixed panes on each side.
function factoryLight(mass, glass, f, l, r, y, h, seed, rows, vent) {
  const { point, panel, band } = f;
  const n = 4 * Math.round((r - l) / 1.84), dx = (r - l) / n;
  panel(l, r, y, y + h, tires, -0.38);
  // Each four-light sash reflects a slightly different strip of sky.
  for (let k = 0; k < n; k += 4) {
    const tint = (seed + k / 4) % 4;
    glass.panel(point(l + k * dx + 0.04), point(l + (k + 4) * dx - 0.04),
      y + 0.06, y + h - 0.06, windows[tint % 3], -0.35, tint === 1 ? FRONTAGE.silver : sky);
  }
  // Steel posts split the lights into banks of four. Keep the fine
  // glazing bars on the glass plane behind the projecting steelwork.
  for (let j = 1; j < n; j++) {
    const x = l + j * dx;
    if (j % 4) panel(x - 0.027, x + 0.027, y, y + h, tires, -0.29);
    else band(x - 0.046, x + 0.046, y, y + h, -0.21, tires, -0.37);
  }
  for (let j = 1; j < rows; j++) {
    const t = y + h * j / rows;
    if (j === rows - 1) band(l, r, t - 0.042, t + 0.042, -0.19, tires, -0.37);
    else panel(l, r, t - 0.025, t + 0.025, tires, -0.3);
  }
  band(l, r, y + h - 0.09, y + h, -0.095, tires, -0.39);
  // Cast sill with a sloped wash from the steel frame to the drip.
  band(l, r, y - 0.135, y - 0.045, 0.072, cornice, -0.39);
  mass.loft(f.rect(l, r, 0.072, -0.39), f.rect(l, r, -0.31, -0.39),
    y - 0.045, y + 0.048, FRONTAGE.precast, { cap: true });
  // The opening sections hang in pairs across the middle storeys.
  for (let k = seed % 2 ? 2 : 0; vent && k <= n - 2; k += 6) {
    const a = l + k * dx;
    const head = y + h * (rows - 1) / rows;
    const sill = head - h / rows;
    const sash = (u, v, bottom, top, tone, depth) => {
      const project = t => -0.13 + (head - t) * 0.51 + depth;
      // The tilt is in the plane normal to this wall.
      const section = t => f.rect(u, v, project(t), project(t) - 0.046);
      mass.loft(section(bottom), section(top), bottom, top, tone, { cap: true, soffit: true });
    };
    sash(a, a + dx * 2, sill, head, tires, 0);
    for (let j = 0; j < 2; j++) sash(a + dx * j + 0.047, a + dx * (j + 1) - 0.047, sill + 0.07, head - 0.06, windows[1], 0.022);
  }
}

// The shop entrance, upper lights and paired peaks share the pier grid.
function warehouseBays(w) {
  const pitch = (w - 1.44) / 3;
  return Array.from({ length: 3 }, (_, i) => [1.28 + i * pitch, 0.16 + (i + 1) * pitch]);
}

// Cross-broken metal over the display windows. Each sheet folds
// out to a single high point between the four edges of its frame.
function shopHood(mass, { band, point }, l, r, head) {
  const step = (r - l) / 3;
  for (let i = 0; i < 3; i++) {
    const x = l + (i + 0.5) * step, half = step / 2 - 0.018;
    const section = inset => {
      const d = -0.12 + 0.33 * inset / half;
      return [point(x - half, -0.12), point(x - half + inset, d), point(x + half - inset, d),
        point(x + half, -0.12), point(x + half, -0.23), point(x - half, -0.23)];
    };
    const rim = section(0.005), tip = section(half - 0.005);
    const mid = (3.5 + head) / 2;
    mass.loft(rim, tip, 3.5, mid, FRONTAGE.recess, { soffit: true });
    mass.loft(tip, rim, mid, head, FRONTAGE.recess, { cap: true });
  }
  band(l, r, 3.44, 3.53, 0.035, tires, -0.28);
}

function warehouseWall(mass, glass, washed, f, top, front) {
  const { band, point, length: w } = f;
  // The track facade has three equal structural bays. The lot wall
  // has a wider centre stack over a narrower service entrance.
  const openings = front
    ? warehouseBays(w)
    : [[1.24, 7.39], [8.65, 14.73], [15.99, w - 1.28]];
  const skin = (a, b, y, h, depth = 0, tone = paint[0]) => {
    band(a, b, y, h, depth, masonry[1], -0.58);
    wash(washed, f, a, b, y, h, depth, tone);
  };
  const parapet = top + 0.56;
  const pier = (a, b) => {
    // Richer exposed brick on the uprights, pale remnants of limewash
    // on the recessed aprons. Keep both faces on the same bond.
    const depth = front ? 0.16 : 0.055;
    skin(a, b, 0, parapet, depth, front ? FRONTAGE.stone : FRONTAGE.precast);
    band(a, b, 0, 0.29, depth + 0.025, masonry[2], depth);
    if (!front) return;
    const x = (a + b) / 2;
    // Recessed vertical brick panels between the pale spring blocks.
    for (const y of [5.13, parapet - 1.62]) {
      band(x - 0.26, x + 0.26, y, y + 0.18, 0.25, lintel, 0.14);
    }
    for (const t of [a + 0.16, b - 0.32]) skin(t, t + 0.16, 5.31, parapet - 1.62, 0.245, FRONTAGE.precast);
  };
  let last = 0;
  for (const [i, [l, r]] of openings.entries()) {
    pier(last, l);
    last = r;
    const door = !front && i === 1;
    if (front || door || i === openings.length - 1) {
      const head = door ? 3.32 : 4.78;
      const a = door ? l + 1.33 : l, b = door ? r - 1.33 : r;
      if (door) {
        skin(l, a, 0, head);
        skin(b, r, 0, head);
      }
      // Return the dark steel jambs from the display windows into
      // the door recess. The transom stays on the outer plane.
      const count = door ? 3 : 6, step = (b - a) / count;
      const rail = door ? 2.48 : 2.82;
      for (let k = 0; k < count; k++) {
        const u = a + step * k, v = u + step;
        const leaf = door ? k === 1 : i === 1 && (k === 2 || k === 3);
        const d = leaf ? -0.78 : -0.21;
        band(u, v, 0, rail, d, tires, -0.87);
        glass.panel(point(u + 0.052), point(v - 0.052), leaf ? 0.14 : 0.36, rail - 0.08,
          tires, d + 0.024, windows[1]);
        band(u, v, rail, head, -0.21, tires, -0.89);
        glass.panel(point(u + 0.046), point(v - 0.046), rail + 0.08, door || i === 1 ? head - 0.11 : 3.45,
          windows[2], -0.18, sky);
        if (leaf) {
          const pull = k === 2 || door ? v - 0.15 : u + 0.15;
          band(pull - 0.024, pull + 0.024, 0.89, 1.48, d + 0.11, FRONTAGE.silver, d);
        } else band(u, v, 1.94, 2, -0.13, tires, d);
      }
      if (i === 1) {
        const left = a + (door ? 1 : 2) * step, right = b - (left - a);
        for (const x of [left, right]) band(x - 0.055, x + 0.055, 0, rail, -0.15, tires, -0.84);
        band(left, right, 0, 0.046, 0, bronze, -0.84);
        if (front) band(l, r, 3.44, 3.53, -0.11, tires, -0.28);
      } else shopHood(mass, f, l, r, head);
      band(a, b, head - 0.08, head + 0.11, 0.073, bronze, -0.39);
      skin(l, r, head, 5.57);
    } else {
      skin(l, r, 0, 1.22);
      factoryLight(mass, glass, f, l, r, 1.22, 2.57, 2, 3, true);
      skin(l, r, 3.79, 5.57);
    }
    let base = 5.57;
    for (let k = 0; k < 4; k++) {
      const y = 5.57 + k * 3.52 + (front ? 0.1 : k ? 0.46 : 0.13);
      const h = front || !k ? 2.68 : 1.96;
      const recess = front ? -0.09 : -0.065;
      skin(l, r, base, y, recess);
      if (!front && k) {
        // A shallow soldier course caps each long bank on the lot side.
        skin(l, r, base + 0.11, base + 0.39, 0.015, FRONTAGE.precast);
      }
      if (front && k) {
        band(l, r, base, base + 0.105, 0.055, bronze, -0.13);
        for (const t of [l + 0.13, (l + r) / 2, r - 0.13]) {
          band(t - 0.09, t + 0.09, base + 0.12, base + 0.3, 0.01, lintel, -0.1);
        }
      }
      factoryLight(mass, glass, f, l, r, y, h, 3 * i + k, h > 2 ? 4 : 3, k === 1 && (front ? i !== 2 : i === 2));
      base = y + h;
    }
    skin(l, r, base, parapet, 0, FRONTAGE.precast);
    band(l, r, parapet - 0.28, parapet - 0.16, 0.077, masonry[2], -0.06);
  }
  pier(last, w);
}

// The raised metal screen runs along the lot wall, just clear of the
// lift. Leave the underside and the triangular frames open to the sky.
function roofFrame(mass, north, top) {
  const { rect, band } = north;
  const l = 6.35, r = north.length - 0.64;
  const sill = top + 1.46, crown = sill + 3.66;
  // Keep the long rooftop silhouette without the advertising face.
  // Pitched metal blades leave daylight between the back stays.
  const pitch = (crown - sill) / 9;
  for (let i = 0; i < 9; i++) {
    const y = sill + i * pitch;
    mass.loft(rect(l, r, -0.56, -0.64), rect(l, r, -0.77, -0.85),
      y, y + pitch * 0.78, FRONTAGE.lancet, { cap: true, soffit: true });
  }
  for (const y of [sill, crown]) band(l - 0.08, r + 0.08, y - 0.075, y + 0.075, -0.48, slate, -1.04);
  const bay = (r - l - 0.32) / 6;
  for (let i = 0; i <= 6; i++) {
    const t = l + 0.16 + bay * i;
    band(t - 0.19, t + 0.19, top, top + 0.23, -0.74, cornice, -4.98);
    band(t - 0.074, t + 0.074, top + 0.23, crown, -0.85, tires, -1.04);
    const brace = d => rect(t - 0.053, t + 0.053, d, d - 0.16);
    mass.loft(brace(-4.72), brace(-0.92), top + 0.21, crown - 0.22, slate);
    band(t - 0.06, t + 0.06, sill, sill + 0.094, -0.97, slate, -3.58);
    if (i === 6) continue;
    const diagonal = x => rect(x - 0.067, x + 0.067, -1.015, -1.12);
    const a = diagonal(t), b = diagonal(t + bay);
    mass.loft(i % 2 ? b : a, i % 2 ? a : b, top + 0.22, sill, slate);
  }
  band(l, r, sill + 1.78, sill + 1.89, -0.84, slate, -1.08);
}

// The unpainted stair tower projects into the side court. Cut the
// paired slots and covered entrance through its full outer wythe.
function stairTower(mass, bricks, glass, decks, stair, top) {
  const { point, length: w, band, rect } = stair;
  const crown = top + 0.94;
  const wall = (a, b, y, h) => {
    band(a, b, y, h, 0, masonry[0], -0.96);
    brickFace(bricks, point(a), point(b), h, masonry[0], y, { offset: a, rise: y });
  };
  wall(0, 1.06, 0, 3.04);
  wall(w - 1.06, w, 0, 3.04);
  band(1.06, w - 1.06, 0, 3.04, -0.79, tires, -0.96);
  const pitch = (w - 2.12) / 4;
  for (let i = 0; i < 4; i++) {
    const a = 1.06 + i * pitch;
    glass.panel(point(a + 0.045), point(a + pitch - 0.045), 0.16, 2.38, slate, -0.76, windows[1]);
    glass.panel(point(a + 0.045), point(a + pitch - 0.045), 2.46, 2.95, windows[2], -0.76, sky);
  }
  band(1.06, w - 1.06, 0, 0.055, 0.04, cornice, -0.82);
  // The sheet canopy hangs from the stair piers, clear of the apron.
  band(0.84, w - 0.84, 3.04, 3.18, 1.68, slate, -0.83);
  band(0.8, w - 0.8, 3, 3.22, 1.72, bronze, 1.61);
  for (const x of [1.08, w - 1.08]) {
    const tie = d => rect(x - 0.026, x + 0.026, d, d - 0.06);
    mass.loft(tie(1.57), tie(0.05), 3.17, 4.58, bronze);
    band(x - 0.12, x + 0.12, 4.42, 4.68, 0.084, bronze, -0.03);
  }
  const centres = [1.62, w - 1.62];
  let bottom = 3.04;
  for (let j = 0; j < 4; j++) {
    const y = 5.57 + j * 3.52, head = y + 2.47;
    wall(0, w, bottom, y);
    let start = 0;
    for (const x of centres) {
      wall(start, x - 0.52, y, head);
      band(x - 0.52, x + 0.52, y, head, -0.36, tires, -0.96);
      glass.panel(point(x - 0.44), point(x + 0.44), y + 0.08, head - 0.08, slate, -0.33, windows[1]);
      band(x - 0.52, x + 0.52, y + 1.47, y + 1.54, -0.29, bronze, -0.4);
      band(x - 0.55, x + 0.55, y - 0.085, y, 0.06, bronze, -0.4);
      start = x + 0.52;
    }
    wall(start, w, y, head);
    bottom = head;
  }
  wall(0, w, bottom, crown);
  const shaft = rect(0, w, -0.95, -5.23);
  mass.block(shaft, { base: top, top: crown, tone: masonry[0] });
  around(mass, shaft, (f, i) => {
    if (i) brickFace(bricks, f.point(0), f.point(f.length), crown, masonry[0], top);
  });
  band(-0.13, w + 0.13, crown, crown + 0.16, 0.13, cornice, -5.36);
  roofSheets(decks, rect(0, w, 0, -5.23), crown + 0.18, 0);
}

// Fold the brickwork up into the two shallow peaks. Taper only the
// top edge of the brick plane, keeping its bond aligned with the wall.
function warehouseGables(mass, washed, front, base) {
  const { point, rect, band, length } = front;
  const bays = warehouseBays(length);
  const [x, z] = point(0), [u, v] = point(length);
  const turn = Math.atan2(v - z, x - u);
  band(-0.1, length + 0.1, base, base + 0.14, 0.27, cornice, -0.5);
  for (const [l, r] of [bays[0], bays[2]]) {
    const mid = (l + r) / 2, half = (r - l) / 2, rise = 0.76;
    const course = d => rect(mid - d, mid + d, 0.16, -0.42);
    mass.loft(course(half), course(0.04), base, base + rise, masonry[1], { cap: true });
    const wall = brickPanel(r - l, rise, paint[0], { offset: l, rise: base });
    const { position, uv } = wall.attributes;
    const centre = (uv.getX(0) + uv.getX(1)) / 2;
    for (let i = 0; i < position.count; i++) {
      if (position.getY(i) < 0) continue;
      position.setX(i, position.getX(i) * 0.04 / half);
      uv.setX(i, centre + (uv.getX(i) - centre) * 0.04 / half);
    }
    const [a, b] = point(mid, 0.177);
    washed.add(wall, a, base + rise / 2, b, turn);
    for (const side of [-1, 1]) {
      // A horizontal slice through the sloping stone coping.
      const width = half * 0.15 / rise;
      const strip = d => rect(mid + side * d - width / 2, mid + side * d + width / 2, 0.28, -0.51);
      mass.loft(strip(half), strip(0), base + 0.07, base + rise + 0.08, lintel, { cap: true });
    }
    band(mid - 0.32, mid + 0.32, base - 0.88, base - 0.45, 0.09, cornice);
    band(mid - 0.21, mid + 0.21, base - 0.79, base - 0.54, 0.115, lintel);
  }
}

// Short staggered banks flank a low service chase. Keep the taller
// housings at the lift end, inboard of the twin gables and roof stays.
function warehousePlant(mass, { band, point }, top) {
  band(4.8, 14.65, top, top + 0.32, -10.06, roofs[1], -10.68);
  for (const [start, end, depth, height] of [
    [6.1, 9.2, -7.88, 1.27], [10.7, 14.9, -8.6, 0.86],
    [7.4, 9.6, -12.46, 1.04], [11.7, 16.1, -13.22, 0.76],
  ]) {
    const mid = (start + end) / 2;
    const [near, far] = depth > -10 ? [depth - 1, -10.1] : [-10.62, depth];
    band(mid - 0.23, mid + 0.23, top, top + 0.27, near, roofs[1], far);
    band(start, end, top, top + 0.18, depth, slate, depth - 1.12);
    const count = Math.round((end - start) / 1.1), step = (end - start) / count;
    for (let i = 0; i < count; i++) {
      const x = start + (i + 0.5) * step, w = step / 2 - 0.055;
      band(x - w, x + w, top + 0.18, top + height, depth - 0.05, FRONTAGE.silver, depth - 1.07);
      const fan = Array.from({ length: 8 }, (_, j) => {
        const angle = j * Math.PI / 4;
        return point(x + 0.37 * Math.cos(angle), depth - 0.56 - 0.37 * Math.sin(angle));
      });
      mass.block(fan, { base: top + height, top: top + height + 0.08, tone: roofs[1], roof: slate, edges: false });
    }
  }
}

// Recess the core behind the two glazed elevations.
// The service side is a continuous party wall with a taller, unpainted
// stair shaft projecting into the aisle on the surveyed south return.
export function warehouse(mass, bricks, { ring, top }, glass, washed, decks) {
  const front = face(mass, ring[2], ring[3]), north = face(mass, ring[1], ring[2]);
  const stair = face(mass, ring[4], ring[5]);
  // The stair and shop faces aren't parallel. Set the backing inside
  // the actual court wall so it can't break through the limewash.
  const court = face(mass, ring[3], ring[4]);
  const core = [ring[0], north.point(0, -0.91), front.point(0.91, -0.91),
    court.point(0.91, -0.21), stair.point(-0.21, -0.94), stair.point(stair.length, -0.94), ...ring.slice(6)];
  mass.block(core, { top, tone: masonry[0], roof: lintel });
  warehouseWall(mass, glass, washed, north, top, false);
  warehouseWall(mass, glass, washed, front, top, true);
  roofSheets(decks, ring, top + 0.035, 1, 2.6);
  warehousePlant(mass, north, top);

  around(mass, ring, (f, i) => {
    const { length: w, band } = f;
    if (i === 4) return;
    if (i !== 1 && i !== 2) {
      band(0, w, top, top + 0.56, 0, masonry[0], -0.39);
      if (i === 3) {
        band(0, w, 3.46, top, 0, masonry[1], -0.38);
        band(0, w, 0, 3.46, 0.025, lintel, -0.27);
        brickFace(bricks, f.point(0, 0.025), f.point(w, 0.025), 3.46, paint[0]);
        wash(washed, f, 0, w, 3.46, top + 0.56);
        band(0, w, 3.4, 3.53, 0.11, cornice, -0.08);
        band(0, w, 0, 0.35, 0.07, FRONTAGE.stone, -0.08);
      } else {
        brickFace(bricks, ring[i], ring[(i + 1) % ring.length], top + 0.56, masonry[0]);
      }
    }
    if (i !== 2) band(0, w, top + 0.56, top + 0.69, 0.1, cornice, -0.48);
  });
  warehouseGables(mass, washed, front, top + 0.56);
  stairTower(mass, bricks, glass, decks, stair, top);
  roofFrame(mass, north, top);
  // The square overrun rises out of the court wall, with a
  // recessed brick panel under its crown and a lower penthouse
  // stepping back towards the centre of the deck.
  const lift = north.rect(0.05, 5.73, 0, -5.27);
  const shoulder = top + 1.54, crown = top + 3.06;
  const plant = north.rect(0.52, 4.84, -5.27, -12.12);
  mass.block(plant, { base: top, top: shoulder, tone: masonry[0], roof: roofs[2] });
  around(mass, plant, f => {
    brickFace(bricks, f.point(0), f.point(f.length), shoulder, masonry[0], top);
    f.band(-0.08, f.length + 0.08, shoulder, shoulder + 0.13, 0.09, slate, -0.3);
  });
  mass.block(lift, { base: top, top: crown, tone: masonry[1], roof: lintel });
  around(mass, lift, (f, i) => {
    const w = f.length;
    wash(washed, f, 0, w, top + 0.56, crown);
    if (i === 0 || i === 1) {
      for (const l of [0, w - 0.46]) {
        f.band(l, l + 0.46, top, crown, 0.14, masonry[1], -0.06);
        wash(washed, f, l, l + 0.46, top, crown, 0.14);
      }
      f.band(0.46, w - 0.46, crown - 0.45, crown, 0.14, masonry[1]);
      wash(washed, f, 0.46, w - 0.46, crown - 0.45, crown, 0.14);
    }
    f.band(-0.21, w + 0.21, crown, crown + 0.16, 0.21, cornice, -0.34);
  });
}

// 425 Monticello. The two projecting courses over each sash follow
// the same shallow arc, with a recessed joint under the upper course.
function officeHead(mass, { rect }, x, spring) {
  for (const side of [-1, 1]) {
    const section = (i, depth) => {
      const half = 0.64 * Math.sqrt(1 - i / 6);
      const t = x + side * half;
      return rect(t - 0.072, t + 0.072, depth, -0.04);
    };
    for (const [y, d, tone] of [[0, 0.11, lintel], [0.21, 0.058, bronze], [0.25, 0.135, lintel]]) {
      for (let i = 0; i < 6; i++) {
        const base = spring + y + i * 0.025;
        mass.loft(section(i, d), section(i + 1, d), base, base + 0.025, tone,
          { soffit: !i, cap: i === 5 });
      }
    }
  }
}

// Run the bond through the piers and spandrels. Each light sits
// behind the face of the brick, including the sills on the alley.
function officeWall(mass, bricks, glass, f, centres, base, top, front) {
  const { length: w, band, point, panel } = f;
  function brick(a, b, y, h) {
    band(a, b, y, h, 0, lintel, -0.5);
    brickFace(bricks, point(a), point(b), h, lintel, y, { offset: a, rise: y });
  }
  let bottom = base;
  for (const y of base ? [5.12, 9.11] : [0.82, 5.12, 9.11]) {
    const head = y + 2.22;
    brick(0, w, bottom, y);
    let start = 0;
    for (const [i, x] of centres.entries()) {
      const a = x - 0.57, b = x + 0.57;
      brick(start, a, y, head);
      band(a, b, y, head, -0.19, bronze, -0.53);
      glass.panel(point(a + 0.07), point(b - 0.07), y + 0.08, head - 0.075,
        windows[2], -0.17, i % 3 ? windows[3] : sky);
      band(a, b, y + 1.08, y + 1.16, -0.1, bronze, -0.2);
      panel(x - 0.017, x + 0.017, y + 1.16, head, bronze, -0.14);
      band(a - 0.09, b + 0.09, y - 0.13, y + 0.01, 0.105, cornice, -0.25);
      if (front) officeHead(mass, f, x, head);
      else band(a - 0.1, b + 0.1, head, head + 0.19, 0.057, FRONTAGE.precast);
      start = b;
    }
    brick(start, w, y, head);
    bottom = head;
  }
  brick(0, w, bottom, top);
}

// Measured from the court corner, shared with the curb cut.
export const officeDoor = width => width * 0.36;

// The pale shopfront sits behind the two end piers. The timber door
// takes the fourth opening, with a broad stone panel on its right.
function officeEntry(mass, glass, f) {
  const { band, length: w, rect, point } = f;
  const stone = FRONTAGE.precast;
  band(0.42, w - 0.42, 0, 4.15, -0.39, cornice, -0.72);
  for (const a of [0, w - 0.42]) band(a, a + 0.42, 0, 4.15, 0, lintel, -0.74);
  const pier = (a, b) => {
    band(a, b, 0, 0.23, -0.15, cornice, -0.43);
    band(a, b, 0.23, 3.14, -0.19, stone, -0.43);
    if (b - a > 0.46) {
      const mid = (a + b) / 2;
      f.panel(mid - 0.012, mid + 0.012, 0.23, 3.14, cornice, -0.177);
    }
  };
  let start = 0.42;
  // The mapped edge runs from north to south, right to left from the street.
  for (const [j, x] of [w * 0.12, officeDoor(w), w * 0.51, w * 0.68, w * 0.87].entries()) {
    const a = x - 0.56, b = x + 0.56;
    pier(start, a);
    if (j === 1) {
      band(a, b, 0.05, 2.74, -0.34, masonry[3], -0.42);
      band(a + 0.09, b - 0.09, 0.15, 0.54, -0.29, FRONTAGE.stone, -0.36);
      band(a + 0.1, b - 0.1, 0.61, 2.54, -0.28, bronze, -0.36);
      glass.panel(point(a + 0.16), point(b - 0.16), 0.68, 2.47, tires, -0.26, windows[1]);
      band(a, b, 0, 0.055, -0.06, slate, -0.44);
      band(b - 0.12, b - 0.08, 0.89, 1.46, -0.19, bronze, -0.36);
    } else {
      band(a, b, 0, 0.23, -0.15, cornice, -0.43);
      band(a, b, 0.23, 0.7, -0.19, stone, -0.43);
      glass.panel(point(a + 0.04), point(b - 0.04), 0.7, 2.74, tires, -0.35, windows[1]);
      band(a, b, 1.74, 1.81, -0.26, bronze, -0.42);
    }
    band(a, b, 2.74, 3.14, -0.19, stone, -0.43);
    start = b;
  }
  pier(start, w - 0.42);
  band(0, w, 3.14, 4.15, 0, stone, -0.73);
  mass.loft(rect(-0.08, w + 0.08, 1.64, 1.53), rect(-0.08, w + 0.08, 0.08, -0.03),
    2.86, 4.02, roofs[1], { cap: true, soffit: true });
  band(-0.08, w + 0.08, 2.59, 2.87, 1.65, roofs[1], 1.54);
  for (const a of [0, w - 0.07]) {
    mass.loft(rect(a, a + 0.07, 1.59, 0), rect(a, a + 0.07, 0.065, 0), 2.85, 4, roofs[1]);
  }
}

export function officeRow(mass, bricks, { ring }, glass, decks) {
  const top = 11.97;
  const front = face(mass, ring[0], ring[1]);
  const { length: w, rect, band } = front;
  const depth = face(mass, ring[1], ring[2]).length;
  const core = rect(0.31, w - 0.31, -0.6, 0.31 - depth);
  mass.block(core, { top, tone: slate, roof: roofs[1], edges: false });
  officeEntry(mass, glass, front);
  // The broad north party wall faces the factory. Group the court
  // windows in pairs, with a solid stair bay toward the rear.
  const bays = [
    Array.from({ length: 6 }, (_, j) => 1.12 + j * (w - 2.24) / 5),
    [2.08, 4.17, 8.13, 10.22, 14.18, 16.27, 22.33],
    [1.88, 4.12, 8.07, 10.31],
    [2.22, 5.76, 9.3],
  ];
  around(mass, ring, (f, i) => {
    const span = f.length;
    officeWall(mass, bricks, glass, f, bays[i], i ? 0 : 4.15, top, !i);
    if (i === 3) {
      // The painted party wall continues the plinth and turns the
      // front courses back into the blank bay facing the drive.
      f.band(0, span, 0, 0.34, 0.08, cornice, -0.15);
      for (const start of [10.64, span - 0.54]) {
        f.band(start, start + 0.54, 0.34, top, 0.1, lintel, -0.16);
        brickFace(bricks, f.point(start, 0.1), f.point(start + 0.54, 0.1),
          top, lintel, 0.34, { offset: start, rise: 0.34 });
      }
      for (const y of [4.03, 8.01]) {
        f.band(span - 0.74, span, y, y + 0.28, 0.18, FRONTAGE.precast);
        f.band(span - 0.82, span, y + 0.28, y + 0.49, 0.23, lintel);
      }
    }
    // Step the parapets back from the tall street face to the membrane.
    const breaks = [0, 6.2, 15.6, span];
    const heights = [1.34, 0.78, 0.38];
    for (let j = 0; j < (i % 2 ? 3 : 1); j++) {
      const a = i === 3 ? span - breaks[j + 1] : breaks[j];
      const b = i === 3 ? span - breaks[j] : i === 1 ? breaks[j + 1] : span;
      const h = top + (i === 2 ? 0.38 : heights[j]);
      f.band(a, b, top, h, 0, lintel, -0.38);
      brickFace(bricks, f.point(a), f.point(b), h, lintel, top, { offset: a, rise: top });
      f.band(a - 0.055, b + 0.055, h, h + 0.12, 0.1, cornice, -0.47);
    }
  });
  for (const y of [4.03, 8.01, top + 0.84]) {
    band(-0.08, w + 0.08, y, y + 0.28, 0.23, FRONTAGE.precast, -0.16);
    band(-0.15, w + 0.15, y + 0.28, y + 0.36, 0.33, bronze, -0.16);
    band(-0.23, w + 0.23, y + 0.36, y + 0.49, 0.47, lintel, -0.18);
    for (const x of [0.48, w - 0.48]) band(x - 0.14, x + 0.14, y - 0.09, y + 0.36, 0.39, lintel);
  }
  roofSheets(decks, ring, top + 0.02, 1);
  const stair = rect(w - 5.24, w - 0.52, -18.01, -22.84);
  mass.block(stair, { base: top, top: top + 2.14, tone: lintel, roof: slate });
  around(mass, stair, f => {
    brickFace(bricks, f.point(0), f.point(f.length), top + 2.14, lintel, top);
    f.band(-0.08, f.length + 0.08, top + 2.14, top + 2.27, 0.13, cornice, -0.47);
  });
}
