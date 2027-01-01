import { FRONTAGE } from '../materials.js';
import { around, brickFace, face, lights } from './StreetFront.js';
import { plantScreen } from './GranbyRow.js';
import { roofSheets } from './parts.js';

const { masonry, bronze, precast, lintel, cornice, slate, roofs, recess, silver } = FRONTAGE;
const terrace = 4.75, upper = 11.95;

// Set the backing wall behind the glass. The two jambs return to the
// original wall line, so the terrace and the mapped corners stay put.
function reveal(mass, outline, { point }, l, r, depth) {
  const a = point(l, -depth), b = point(r, -depth);
  outline.push(point(l), a, b, point(r));
  return face(mass, a, b);
}

// Two glazed leaves between fixed sidelights. The bronze stiles share
// their axes with the transom bars. Keep the pulls inside the reveal.
function courtDoors(mass, glass, wall, outline) {
  const { length: w, band, rect } = wall;
  const l = 0.42, r = 5.5, depth = 0.56;
  const frame = reveal(mass, outline, wall, l, r, depth);
  const width = r - l, mid = width / 2;
  band(0, l, 0, 3.55, 0.04, precast);
  band(l, r, 3.55, terrace, 0, masonry[0], -depth);
  band(l, r, 3.38, 3.55, 0.04, precast, -depth);
  for (const x of [l, r]) {
    band(x - 0.096, x + 0.096, 0, 3.55, 0.098, lintel, -depth);
  }
  mass.loft(rect(l, r, 0.088, -depth), rect(l, r, -0.12, -depth),
    0, 0.031, cornice, { cap: true });
  lights(glass, frame, 0, width, 0.05, 2.54, 4, bronze);
  lights(glass, frame, 0, width, 2.54, 3.38, 4, bronze);
  frame.band(0, width, 2.46, 2.62, 0.192, bronze);
  frame.band(0, width, 3.29, 3.38, 0.14, bronze);
  for (let i = 0; i <= 4; i++) {
    const x = i * width / 4;
    frame.band(x - 0.048, x + 0.048, 0.03, 3.29, 0.144, bronze);
    frame.band(x - 0.022, x + 0.022, 2.62, 3.29, 0.157, cornice, 0.144);
    if (i === 2) frame.band(x - 0.007, x + 0.007, 0.031, 2.46, 0.148, recess, 0.144);
  }
  for (const side of [-1, 1]) {
    const door = mid + side * width / 8, fixed = mid + side * width * 3 / 8;
    const half = width / 8 - 0.048, pull = mid + side * 0.165;
    frame.band(fixed - half, fixed + half, 0.03, 0.36, 0.146, bronze);
    frame.band(fixed - half, fixed + half, 0.36, 0.4, 0.17, cornice);
    frame.band(fixed - half, fixed + half, 0.98, 1.05, 0.122, bronze);
    frame.band(door - half, door + half, 0.031, 0.24, 0.13, bronze);
    frame.panel(door - half + 0.039, door + half - 0.039, 0.055, 0.21, silver, 0.137);
    frame.band(door - half, door + half, 0.96, 1.07, 0.136, bronze);
    frame.band(door - half, door + half, 2.36, 2.46, 0.132, bronze);
    const hinge = door + side * (half - 0.046);
    for (const h of [0.32, 1.88]) frame.band(hinge - 0.036, hinge + 0.036, h, h + 0.134, 0.159, cornice);
    frame.band(door - 0.175, door + 0.175, 2.38, 2.444, 0.192, cornice, 0.132);
    for (const h of [1, 1.58]) frame.band(pull - 0.024, pull + 0.024, h, h + 0.05, 0.23, bronze, 0.066);
    frame.band(pull - 0.022, pull + 0.022, 0.89, 1.74, 0.26, silver, 0.218);
  }

  // Return the pale wall finish into the smaller opening and carry
  // its base course to the corner beneath the sloping sill.
  const a = 6.48, b = 8.22, inset = 0.27;
  const side = reveal(mass, outline, wall, a, b, inset);
  band(r, a, 0, 3.55, 0.04, precast);
  band(b, w, 0, 3.55, 0.04, precast);
  band(a, b, 0, 1.03, 0.04, precast, -inset);
  band(a, b, 3.04, 3.55, 0.04, precast, -inset);
  band(a, b, 3.55, terrace, 0, masonry[0], -inset);
  band(5.6, w, 0, 0.63, 0.14, cornice);
  band(5.6, w, 0.63, 0.73, 0.17, lintel);
  lights(glass, side, 0, side.length, 1.12, 2.94, 2, bronze);
  for (const x of [a, b]) band(x - 0.058, x + 0.058, 1.12, 2.94, 0.06, precast, -inset);
  side.band(side.length / 2 - 0.04, side.length / 2 + 0.04, 1.12, 2.94, 0.14, bronze);
  mass.loft(rect(a - 0.1, b + 0.1, 0.182, -inset), rect(a - 0.1, b + 0.1, 0.098, -inset),
    1.03, 1.12, lintel, { cap: true, soffit: true });
  band(a - 0.1, b + 0.1, 2.94, 3.04, 0.14, cornice, -inset);
}

// A low, open porte cochere. The edge of the mapped return fixes the
// depth of the entry. Leave the centre of the slab open to the sky.
function entrance(mass, glass, front, back, outline) {
  const { rect, band } = front;
  const canopy = rect(0.44, 11.8, 0, -7.73);
  const light = rect(1.87, 10.37, -1.4, -6.4).reverse();
  mass.block(canopy, { holes: [light], base: 3.55, top: 5.38, tone: lintel, roof: roofs[2], soffit: true });
  around(mass, light, ({ length: w, band }) => {
    band(0, w, 3.59, 3.8, 0.16, precast);
    band(0, w, 5.29, 5.44, 0.09, lintel, -0.12);
  });
  for (let i = 1; i < 9; i++) {
    const x = 1.87 + i * 8.5 / 9;
    band(x - 0.055, x + 0.055, 3.95, 4.17, -1.4, lintel, -6.4);
    band(x - 0.083, x + 0.083, 3.91, 3.95, -1.4, cornice, -6.4);
    for (const end of [-1.4, -6.14]) {
      band(x - 0.11, x + 0.11, 3.79, 3.91, end, precast, end - 0.26);
    }
  }
  around(mass, canopy, ({ length: w, band }, i) => {
    if (i === 2) return;
    band(0, w, 3.61, 3.73, 0.07, cornice);
    band(0, w, 4.4, 4.46, 0.065, precast);
    band(-0.12, w + 0.12, 5.01, 5.22, 0.13, precast);
    band(-0.23, w + 0.23, 5.22, 5.46, 0.23, lintel, -0.21);
  });
  for (const x of [1.17, 11.05]) {
    band(x - 0.38, x + 0.38, 0, 3.55, -0.36, lintel, -1.12);
    band(x - 0.46, x + 0.46, 0, 0.82, -0.28, precast, -1.2);
    band(x - 0.5, x + 0.5, 0.82, 0.91, -0.24, lintel, -1.24);
    band(x - 0.43, x + 0.43, 3.38, 3.55, -0.31, precast, -1.17);
  }
  // Line the sheltered strips on either side of the open well.
  for (const d of [-0.7, -7.07]) {
    for (let i = 0; i < 7; i++) {
      const x = 1.87 + (i + 0.5) * 8.5 / 7;
      band(x - 0.596, x + 0.596, 3.511, 3.55, d + 0.55, precast, d - 0.55);
      if (i % 2 === 0) continue;
      band(x - 0.28, x + 0.28, 3.466, 3.511, d + 0.124, bronze, d - 0.124);
      band(x - 0.237, x + 0.237, 3.45, 3.466, d + 0.085, lintel, d - 0.085);
    }
  }
  courtDoors(mass, glass, back, outline);
}

// Line both sides of the reveal in running bond. The lower sash
// rests behind the sloping outer edge of the stone sill.
function sashReturn(mass, bricks, { point, rect }, bay, l, r, depth, sill, head, panes) {
  brickFace(bricks, point(l), point(l, -depth), head, masonry[0], sill, { offset: l, rise: sill });
  brickFace(bricks, point(r, -depth), point(r), head, masonry[0], sill, { offset: r - depth, rise: sill });
  for (let k = 0; k <= panes; k++) {
    const t = k * bay.length / panes;
    bay.band(t - 0.046, t + 0.046, sill, head, 0.147, lintel);
  }
  bay.band(0, bay.length, head - 0.664, head - 0.536, 0.166, precast);
  bay.band(0, bay.length, sill, sill + 0.08, 0.158, lintel);
  mass.loft(rect(l - 0.12, r + 0.12, 0.17, -depth), rect(l - 0.12, r + 0.12, 0.083, -depth),
    sill - 0.12, sill, precast, { cap: true, soffit: true });
}

// Ground-floor triplets and shorter pairs upstairs share the brick
// pier spacing. Project only the upper piers out over the Duke walk.
function elevation(mass, bricks, glass, wall, base, top, court, outline) {
  const { length: w, point, band } = wall;
  const foot = base === 0;
  const tone = masonry[0];
  const depth = outline ? 0.31 : 0;
  const brick = (a, b, low, high) => brickFace(bricks, point(a), point(b), high, tone, low,
    { rise: low, offset: a });
  let last = 0;
  const projection = foot ? 0.14 : 0.34;
  const bays = Math.round(w / (court ? 4.15 : 5.05));
  if (foot) {
    band(0, w, 0, 0.54, 0.084, cornice, -depth);
    band(0, w, 0.54, 0.65, 0.12, precast, -depth);
  }
  if (w > 3.4) {
    const pitch = w / bays;
    for (let i = 0; i < bays; i++) {
      const x = pitch * i;
      const inset = pitch * (foot ? 0.18 : 0.22);
      const l = x + inset, r = x + pitch - inset;
      if (i && !court) {
        band(x - 0.36, x + 0.36, base + (foot ? 0.65 : 0), top - 0.48, projection, tone);
        brickFace(bricks, point(x - 0.36, projection), point(x + 0.36, projection),
          top - 0.48, tone, base + (foot ? 0.65 : 0), { offset: x - 0.36, rise: foot ? 0.65 : base });
      }
      // Only cut the two street elevations. Keep the running bond
      // continuous across the spandrels and turn it into each jamb.
      const bay = outline ? reveal(mass, outline, wall, l, r, depth) : wall;
      const a = outline ? 0 : l, b = outline ? bay.length : r;
      let course = foot ? 0.65 : base;
      const fill = high => {
        if (!outline || high <= course) return;
        band(l, r, course, high, 0, tone, -depth);
        brick(l, r, course, high);
      };
      if (outline) {
        brick(last, l, base, top);
        last = r;
      }
      for (let j = 0; j < (foot ? 1 : 2); j++) {
        const sill = base + (foot ? 0.77 : 0.67 + j * 3.33);
        const head = sill + (foot ? 2.8 : 2.13);
        const panes = foot ? 3 : 2;
        lights(glass, bay, a, b, sill, head - 0.6, panes, lintel, i + j);
        lights(glass, bay, a, b, head - 0.6, head, panes, lintel, i + j);
        if (outline) {
          fill(sill - 0.12);
          course = head + 0.19;
          sashReturn(mass, bricks, wall, bay, l, r, depth, sill, head, panes);
        } else band(l - 0.12, r + 0.12, sill - 0.12, sill, 0.17, precast);
        band(l - 0.14, r + 0.14, head, head + 0.19, 0.13, foot ? lintel : cornice, -depth);
      }
      fill(top);
    }
  }
  brick(last, w, base, top);
  band(0, w, top - 0.48, top - 0.39, projection + 0.02, recess);
  band(0, w, top - 0.39, top - 0.14, projection + 0.04, precast);
  band(-0.05, w + 0.05, top - 0.14, top + 0.09, projection + 0.1, lintel, -0.22);
}

export function brambletonCourt(mass, bricks, { ring, holes }, glass, decks) {
  const front = face(mass, ring[1], ring[2]);
  const { point, rect } = front;
  const low = [ring[0], point(11.8, -7.73), point(11.8), ...ring.slice(2)];
  const high = [point(0.39, -18), point(22, -18), point(22, -1.9),
    point(52.6, -1.9), point(53.72, -3), ...ring.slice(4)];
  for (const [loop, base, top] of [[low, 0, terrace], [high, terrace, upper]]) {
    const outline = [];
    around(mass, loop, (wall, i) => {
      outline.push(loop[i]);
      if (loop === low && i === 0) entrance(mass, glass, front, wall, outline);
      else if (loop === low && i === 1) brickFace(bricks, low[1], low[2], terrace, masonry[0]);
      else elevation(mass, bricks, glass, wall, base, top, false, i === 2 ? outline : null);
    });
    mass.block(outline, { base, top, holes, tone: masonry[0], roof: roofs[1], edges: false });
    around(mass, holes[0], wall => elevation(mass, bricks, glass, wall, base, top, true));
  }

  // Split the membrane at the two short sides of the surveyed light court.
  const [a, b, c, d] = holes[0];
  roofSheets(decks, [high[0], high[1], high[2], high[3], c, d, a, ring[5], ...ring.slice(6)], upper + 0.015, 0);
  roofSheets(decks, [high[3], high[4], high[5], ring[5], a, b, c], upper + 0.015, 1);
  roofSheets(decks, rect(11.8, 52.58, 0, -1.9), terrace + 0.015, 0);
  roofSheets(decks, rect(11.8, 22, -1.9, -7.73), terrace + 0.015, 0);
  roofSheets(decks, rect(0.4, 22, -7.73, -18), terrace + 0.015, 0);
  plantScreen(mass, decks, rect(12, 26, -28, -35), upper, 1.55);
  const head = rect(41.6, 49.2, -10, -17.4);
  mass.block(head, { base: upper, top: upper + 2.56, tone: masonry[0], roof: slate });
  around(mass, head, ({ point, band, length: w }) => {
    brickFace(bricks, point(0), point(w), upper + 2.56, masonry[0], upper);
    band(-0.16, w + 0.16, upper + 2.32, upper + 2.62, 0.16, precast, -0.24);
  });
}
