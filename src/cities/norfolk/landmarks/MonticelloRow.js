import { FRONTAGE } from '../materials.js';
import { around, brickFace, face } from './StreetFront.js';
import { roofSheets } from './parts.js';

const { masonry, roofs, slate, bronze, lintel, cornice, tires, windows, sky, paint } = FRONTAGE;

// Keep both the courses and the larger whitewash pattern in register
// across separate strips of wall, including the heads above the shops.
function wash(batch, f, a, b, bottom, top, depth = 0) {
  brickFace(batch, f.point(a, depth), f.point(b, depth), top, paint[0], bottom, { offset: a, rise: bottom });
}

// The steel lights sit behind the brick reveals. The top-hung vents
// lean out from the same head rail as the fixed panes on each side.
function factoryLight(mass, glass, f, l, r, y, h, seed, rows, vent) {
  const { point, panel, band } = f;
  const n = Math.round((r - l) / 0.51), dx = (r - l) / n;
  panel(l, r, y, y + h, tires, -0.245);
  glass.panel(point(l + 0.06), point(r - 0.06), y + 0.06, y + h - 0.06,
    windows[seed % 3], -0.21, seed % 4 ? windows[3] : sky);
  for (let j = 1; j < n; j++) {
    const x = l + j * dx, half = j % 4 ? 0.021 : 0.043;
    panel(x - half, x + half, y, y + h, tires, -0.17);
  }
  for (let j = 1; j < rows; j++) {
    const t = y + h * j / rows;
    panel(l, r, t - 0.025, t + 0.025, tires, -0.152);
  }
  band(l - 0.08, r + 0.08, y - 0.105, y, 0.07, bronze, -0.32);
  if (vent) {
    const a = l + (seed % 2 ? 2 : n - 4) * dx;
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

function warehouseWall(mass, glass, washed, f, top, front) {
  const { band, point, length: w } = f;
  const pitch = (w - 1.36) / 3;
  const pier = front ? 0.78 : 1.18;
  const skin = (a, b, y, h, depth = 0) => {
    band(a, b, y, h, depth, masonry[1], -0.58);
    wash(washed, f, a, b, y, h, depth);
  };
  const parapet = top + 0.56;
  for (let i = 0; i <= 3; i++) {
    const x = 0.68 + i * pitch;
    skin(i ? x - pier / 2 : 0, i === 3 ? w : x + pier / 2, 0, parapet, front ? 0.16 : 0);
    if (i === 3) break;
    const l = x + pier / 2, r = x + pitch - pier / 2;
    const door = !front && i === 1;
    if (front || door || i === 0) {
      // Three deep shopfronts face the tracks. On the lot side the
      // entrance cuts only the lower half of a solid centre bay.
      const a = door ? l + 1.37 : l, b = door ? r - 1.37 : r;
      const head = door ? 3.32 : 4.78;
      if (door) {
        skin(l, a, 0, head);
        skin(b, r, 0, head);
      }
      // Full-height steel transoms wrap the track corner. The
      // two middle leaves sit back from the fixed lights, with
      // deep returns to the recess under the rolled lintel.
      const count = door ? 3 : 6, step = (b - a) / count;
      const rail = door ? 2.48 : 2.82;
      for (let k = 0; k < count; k++) {
        const u = a + step * k, v = u + step;
        const leaf = door ? k === 1 : k === 2 || k === 3;
        const d = leaf ? -0.47 : -0.21;
        band(u, v, 0, rail, d, tires, -0.55);
        glass.panel(point(u + 0.052), point(v - 0.052), leaf ? 0.14 : 0.36, rail - 0.08,
          tires, d + 0.024, windows[1]);
        band(u, v, rail, head, -0.21, slate, -0.53);
        glass.panel(point(u + 0.046), point(v - 0.046), rail + 0.08, head - 0.11,
          windows[2], -0.18, sky);
      }
      if (!door) band(a, b, 3.73, 3.81, -0.14, tires, -0.23);
      band(a - 0.12, b + 0.12, head - 0.08, head + 0.11, 0.073, bronze, -0.39);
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
      skin(l, r, base, y);
      factoryLight(mass, glass, f, l, r, y, h, 3 * i + k, h > 2 ? 4 : 3, (i + 2 * k) % 5 === 0);
      base = y + h;
    }
    skin(l, r, base, parapet);
  }
}

// 435 Monticello. Recess the core behind the two glazed elevations.
// The service side is a continuous party wall with a taller, unpainted
// stair shaft projecting into the aisle on the surveyed south return.
export function warehouse(mass, bricks, { ring, top }, glass, washed, decks) {
  const front = face(mass, ring[2], ring[3]), north = face(mass, ring[1], ring[2]);
  const core = [ring[0], north.point(0, -0.52), front.point(0.52, -0.52),
    front.point(front.length, -0.52), ...ring.slice(4)];
  mass.block(core, { top, tone: masonry[0], roof: lintel });
  warehouseWall(mass, glass, washed, north, top, false);
  warehouseWall(mass, glass, washed, front, top, true);
  roofSheets(decks, ring, top + 0.035, 1, 2.6);
  // Low paired banks of condensers leave the outer roof clear.
  for (const [start, end, depth] of [[7.1, 15.3, -9.6], [10.2, 16.5, -13.1]]) {
    north.band(start, end, top + 0.04, top + 0.23, depth, slate, depth - 1.25);
    for (let a = start + 0.15; a < end - 1; a += 1.63) {
      north.band(a, a + 1.17, top + 0.23, top + 0.93, depth - 0.08, cornice, depth - 1.17);
      north.band(a + 0.1, a + 1.07, top + 0.93, top + 1, depth - 0.18, slate, depth - 1.07);
    }
  }

  around(mass, ring, (f, i) => {
    const { length: w, band } = f;
    if (i !== 1 && i !== 2) {
      band(0, w, top, top + 0.56, 0, masonry[0], -0.39);
      if (i === 3) {
        band(0, w, 0, 3.46, 0.025, lintel, -0.27);
        brickFace(bricks, f.point(0, 0.025), f.point(w, 0.025), 3.46, paint[0]);
        wash(washed, f, 0, w, 3.46, top + 0.56);
      } else {
        brickFace(bricks, ring[i], ring[(i + 1) % ring.length], top + 0.56, masonry[0]);
      }
    }
    band(0, w, top + 0.56, top + 0.69, 0.1, cornice, -0.48);
  });

  // Broad, low gables over the end bays. Make the two copings
  // continuous across the flattened crests and return them down
  // the shoulders. Leave the roof between them open to the sky.
  const pitch = (front.length - 1.36) / 3;
  for (const x of [0.68 + pitch / 2, front.length - 0.68 - pitch / 2]) {
    const foot = pitch / 2 + 0.32, crown = pitch * 0.29;
    const plinth = top + 0.56, apex = plinth + 0.65;
    const course = span => front.rect(x - span, x + span, 0.16, -0.42);
    mass.loft(course(foot), course(crown), plinth, apex, masonry[1], { cap: true });
    wash(washed, front, x - crown, x + crown, plinth, apex, 0.16);
    front.band(x - crown, x + crown, apex, apex + 0.14, 0.24, cornice, -0.51);
    for (const side of [-1, 1]) {
      const strip = d => front.rect(x + side * d - 0.17, x + side * d + 0.17, 0.24, -0.51);
      mass.loft(strip(foot), strip(crown), plinth + 0.04, apex + 0.11, cornice, { cap: true });
    }
  }
  const stair = face(mass, ring[4], ring[5]);
  const shaft = stair.rect(-0.56, stair.length, -0.04, -5.28);
  mass.block(shaft, { base: top, top: top + 1.52, tone: masonry[0], roof: lintel });
  around(mass, shaft, wall => {
    brickFace(bricks, wall.point(0), wall.point(wall.length), top + 1.52, masonry[0], top + 0.7);
    wall.band(0, wall.length, top + 1.52, top + 1.68, 0.13, cornice, -0.27);
  });
  for (const x of [1.62, 4.17]) {
    for (let j = 0; j < 4; j++) {
      const y = 5.57 + j * 3.52;
      stair.panel(x - 0.46, x + 0.46, y, y + 2.47, tires, 0.046);
      glass.panel(stair.point(x - 0.38), stair.point(x + 0.38), y + 0.08, y + 2.39, slate, 0.07, windows[1]);
    }
  }
  stair.band(1.13, 4.79, 0, 3.04, 0.06, tires);
  for (let i = 0; i < 4; i++) {
    const x = 1.2 + 0.9 * i;
    glass.panel(stair.point(x), stair.point(x + 0.82), 0.16, 2.38, slate, 0.091, windows[1]);
    stair.panel(x, x + 0.82, 2.46, 2.95, windows[2], 0.091, sky);
  }
  stair.band(0.84, 5.08, 3.04, 3.27, 1.49, bronze);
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
  for (const [j, fraction] of [0.12, 0.36, 0.51, 0.68, 0.87].entries()) {
    const x = w * fraction;
    const a = x - 0.56, b = x + 0.56;
    pier(start, a);
    if (j === 1) {
      band(a, b, 0.05, 2.74, -0.34, FRONTAGE.masonry[3], -0.42);
      glass.panel(point(a + 0.14), point(b - 0.14), 0.56, 2.52, bronze, -0.31, windows[1]);
      band(a, b, 0, 0.055, -0.06, slate, -0.44);
      band(b - 0.12, b - 0.08, 0.89, 1.46, -0.25, bronze, -0.36);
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
