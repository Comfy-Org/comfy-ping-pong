import { FRONTAGE } from '../materials.js';
import { collegeShop, collegeDoors, adamsShop, paintedShop, displayInset, shopCuts, loraineBays, awningShop, displayDoor } from './GranbyCollege.js';
import { sidewalkCurb } from '../PlazaApproach.js';
import { plantScreen } from './GranbyRow.js';
import { courtBays, roofLight } from './Tazewell.js';
import { brickPanel, roofSheets } from './parts.js';
import { around, face, brickFace, lights, sash, canopy, windowBay } from './StreetFront.js';
import { bar, doors, fanlight, roundel } from './NorthTrim.js';

const { lintel, precast, bronze, cornice, slate, recess, stone, patina, masonry, roofs, windows } = FRONTAGE;
const [red, clay, brown, buff] = masonry;
const belt = 8.35, pitch = 3.22, eaves = belt + 5 * pitch;

// Both hotels stop their bays below the attic. Splay the
// two side lights back into the brick and taper the seat into the belt.
function oriel(mass, glass, f, x, floors, start = belt) {
  const outline = (d, reach = 0.86) => [
    f.point(x - 1.68 - d), f.point(x - 1.08 - d, reach + d),
    f.point(x + 1.08 + d, reach + d), f.point(x + 1.68 + d),
  ];
  const shell = outline(0);
  mass.loft(outline(-0.24, 0.49), shell, start - 0.17, start + 0.38, precast, { soffit: true });
  mass.block(shell, { base: start + 0.38, top: start + pitch * floors, tone: bronze });
  for (let i = 0; i < floors; i++) {
    const y = start + pitch * i;
    for (let j = 0; j < 3; j++) {
      const w = face(mass, shell[j], shell[j + 1]);
      lights(glass, w, 0.055, w.length - 0.055, y + 0.49, y + 2.84, j === 1 ? 2 : 1, bronze, i + j);
      w.panel(0, w.length, y + 1.71, y + 1.8, bronze, 0.1);
      if (i) w.panel(0.09, w.length - 0.09, y - 0.16, y + 0.33, stone, 0.035);
    }
    mass.block(outline(0.095), { base: y + 0.36, top: y + 0.51, tone: bronze, soffit: true });
    mass.block(outline(0.065), { base: y + 2.82, top: y + 2.97, tone: bronze });
  }
  const head = start + floors * pitch;
  mass.loft(shell, outline(0.21), head - 0.16, head + 0.1, bronze, { cap: true });
}

function arch(mass, glass, f, x, r, entry) {
  const y = 3.1;
  lights(glass, f, x - r, x + r, entry ? 0 : 0.47, y, 2, bronze);
  if (entry) doors(f, x, r - 0.07, bronze);
  else f.band(x - r - 0.09, x + r + 0.09, 0.33, 0.49, 0.17, cornice);
  const cut = a => {
    const w = Math.max(0.005, r * Math.cos(a));
    return f.rect(x - w, x + w, 0.088, 0);
  };
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 12, b = (i + 1) * Math.PI / 12;
    const low = y + r * Math.sin(a), high = y + r * Math.sin(b);
    mass.loft(cut(a), cut(b), low, high, windows[2]);
    for (const s of [-r, r]) {
      bar(mass, f, x + s * Math.cos(a), low, x + s * Math.cos(b), high, 0.12, 0.18, bronze);
    }
  }
  fanlight(mass, f, x, y, r, bronze);
  mass.loft(f.rect(x - 0.11, x + 0.11, 0.21, 0), f.rect(x - 0.18, x + 0.18, 0.21, 0),
    y + r - 0.07, y + r + 0.28, lintel, { cap: true, soffit: true });
}

// The corner photograph shows two separate canvas hoods, a panelled
// timber base and a continuous pale cornice. Keep the fascia blank.
function shopWindow(mass, glass, a, b, seed) {
  const f = face(mass, a, b), w = f.length;
  const n = Math.max(1, Math.round(w / 1.04));
  lights(glass, f, 0, w, 0.81, 2.65, n, precast, seed);
  lights(glass, f, 0, w, 2.65, 3.34, n, precast, seed + 1);
  f.band(0, w, 0, 0.81, 0.08, precast);
  for (let i = 0; i < n; i++) f.panel(i * w / n + 0.07, (i + 1) * w / n - 0.07, 0.14, 0.71, bronze, 0.092);
  f.band(0, w, 0.76, 0.85, 0.134, lintel);
}

function streetBase(mass, bricks, glass, f, granby, base) {
  const { length: w, point, band, rect } = f;
  const bays = granby ? loraineBays(w) : [{ l: 0.34, r: 5.42, inset: 0.2 }];
  if (!granby) {
    const pitch = (w - 6.22) / 7;
    for (let i = 0; i < 7; i++) bays.push({ l: 6 + pitch * i, r: 5.42 + pitch * (i + 1), side: true, inset: 0.38 });
  }
  const pier = (a, b) => {
    brickFace(bricks, point(a), point(b), 4.65, precast, 0, { offset: -b });
    for (let i = 1; i < 10; i++) band(a, b, i * 0.46, i * 0.46 + 0.042, 0.046, cornice);
  };
  let last = 0;
  for (const { l, r, door, depth, half, splay, inset, portal, side } of bays) {
    pier(last, l);
    last = r;
    base.push(point(l));
    if (portal) {
      const wall = face(mass, point(l, -depth), point(r, -depth));
      base.push(point(l, -depth), point(r, -depth));
      lights(glass, wall, 0, r - l, 0.04, 3.48, 4, bronze);
      doors(wall, door - l, 0.98, bronze, 2.61);
      for (const x of [l - 0.48, r]) {
        band(x, x + 0.48, 0, 3.58, 0.15, stone);
        band(x - 0.04, x + 0.52, 3.58, 3.82, 0.26, precast);
      }
      band(l, r, 3.48, 3.82, 0.12, stone, -depth);
      band(l - 0.57, r + 0.57, 3.82, 4.65, 0.34, cornice, -depth);
      base.push(point(r));
      continue;
    }
    const a = point(l, -inset), b = point(r, -inset);
    base.push(a);
    if (side) {
      const window = face(mass, a, b);
      lights(glass, window, 0, r - l, 1.02, 3.21, 3, bronze);
      lights(glass, window, 0, r - l, 3.21, 4.12, 3, bronze, 1);
      band(l, r, 0, 1.02, 0, precast, -inset);
      band(l, r, 0.88, 1.03, 0.14, lintel, -inset);
      band(l, r, 4.12, 4.65, 0, precast, -inset);
    } else {
      if (door) {
        const fold = [point(door - half - splay, -inset), point(door - half, -depth),
          point(door + half, -depth), point(door + half + splay, -inset)];
        base.push(...fold);
        const entry = face(mass, fold[1], fold[2]);
        lights(glass, entry, 0, entry.length, 0.05, 3.34, 2, bronze);
        doors(entry, entry.length / 2, 0.72, bronze);
        for (const [p, q] of [[a, fold[0]], [fold[0], fold[1]], [fold[2], fold[3]], [fold[3], b]])
          shopWindow(mass, glass, p, q, 1);
      } else shopWindow(mass, glass, a, b, 2);
      band(l, r, 3.34, 4.65, 0.11, precast, -(depth ?? inset));
      for (const x of [l, r]) band(x - 0.1, x + 0.1, 0, 4.23, 0.14, lintel, -inset);
      canopy(mass, f, l, r, 2.79, 3.44, 1.35, FRONTAGE.tires);
      band(l, r, 4.04, 4.21, 0.24, lintel);
      mass.loft(rect(l, r, 0.24, 0), rect(l, r, 0.43, 0), 4.21, 4.37, cornice, { cap: true });
      band(l, r, 4.37, 4.44, 0.46, patina);
    }
    base.push(b, point(r));
  }
  pier(last, w);
  band(0, w, 4.65, 4.87, 0.21, cornice, -0.36);
  band(0, w, 4.87, 5, 0.31, lintel, -0.36);
}

// Build the brickwork around the openings, with the sash plane on
// the recessed core. Keep running bond aligned across each storey.
function elevation(mass, bricks, glass, f, granby) {
  const { length: w, band, point, rect } = f;
  const count = granby ? 5 : 11, step = (w - 1.2) / count;
  const axis = i => 0.6 + (i + 0.5) * step;
  const back = -0.36;
  function leaf(l, r, y, h, tone) {
    band(l, r, y, h, 0, tone, back);
    brickFace(bricks, point(l), point(r), h, tone, y, { offset: -r, rise: y });
  }
  for (let k = -1; k < 5; k++) {
    const low = k < 0 ? 5 : belt + pitch * k;
    const high = belt + (k + 1) * pitch;
    const tone = k < 0 ? precast : granby && !k ? buff : red;
    const sill = low + 0.46, head = high - (k < 0 ? 0.85 : 0.6);
    leaf(0, w, low, sill, tone);
    leaf(0, w, head, high, tone);
    let last = 0;
    for (let j = 0; j < count; j++) {
      const x = axis(j), bay = j === 1 || j === count - 2;
      if (bay && k >= (granby ? 1 : 0) && k < 4) continue;
      const half = granby && j === 2 ? 0.89 : 0.69;
      const l = x - half, r = x + half;
      leaf(last, l, sill, head, tone);
      last = r;
      const reveal = face(mass, point(l, back), point(r, back));
      lights(glass, reveal, 0, 2 * half, sill, head, 1, bronze, j + k + 1);
      reveal.band(0, 2 * half, sill + 1.04, sill + 1.11, 0.104, bronze);
      band(l - 0.09, r + 0.09, sill - 0.12, sill, 0.13, lintel, back);
      if (k === 4 || k === -1) {
        mass.loft(rect(x - 0.12, x + 0.12, 0.16, 0), rect(x - 0.2, x + 0.2, 0.16, 0),
          head, head + 0.31, lintel, { cap: true });
      }
    }
    leaf(last, w, sill, head, tone);
  }
  for (const j of [1, count - 2]) oriel(mass, glass, f, axis(j), granby ? 3 : 4, granby ? belt + pitch : belt);
  if (granby) {
    // The central balcony stands between the higher pair of bays.
    const mid = w / 2, y = belt + pitch;
    for (const x of [mid - 1.03, mid + 1.03]) {
      mass.loft(rect(x - 0.15, x + 0.15, 0.23, 0), rect(x - 0.24, x + 0.24, 0.94, 0),
        y - 0.86, y - 0.12, precast, { soffit: true });
    }
    band(mid - 1.39, mid + 1.39, y - 0.12, y + 0.14, 1.12, lintel);
    band(mid - 1.31, mid + 1.31, y + 1.09, y + 1.18, 1.04, bronze, 0.94);
    for (let i = -7; i <= 7; i++) band(mid + i * 0.18 - 0.025, mid + i * 0.18 + 0.025,
      y + 0.14, y + 1.09, 1.02, bronze, 0.96);
    for (const x of [mid - 1.26, mid + 1.26]) band(x - 0.04, x + 0.04, y + 1.09, y + 1.18, 1.04, bronze);
  }
  band(0, w, belt - 0.33, belt, 0.28, lintel);
  for (let i = 0; i < 28; i++) {
    const y = belt + i * 0.55, d = i % 2 ? 0.54 : 0.86;
    for (const x of [0, w - d]) band(x, x + d, y, y + 0.51, 0.11, lintel);
  }
  // The bracketed cornice turns the corner as one projecting metal cap.
  const l = granby ? 0 : -1.12, r = granby ? w : w + 0.14;
  band(0, w, eaves - 0.53, eaves - 0.31, 0.31, precast);
  band(0, w, eaves - 0.31, eaves + 0.14, 0.38, bronze);
  for (let x = 0.4; x < w; x += 0.82) mass.loft(rect(x - 0.1, x + 0.1, 0.51, 0.35),
    rect(x - 0.14, x + 0.14, 0.97, 0.35), eaves - 0.28, eaves + 0.14, stone, { soffit: true });
  band(l, r, eaves + 0.14, eaves + 0.37, 1.12, bronze, -0.38);
  band(l, r, eaves + 0.37, eaves + 0.47, 1.16, cornice, -0.38);
  band(0, w, eaves + 0.47, eaves + 0.81, 0, red, -0.31);
  band(0, w, eaves + 0.81, eaves + 0.92, 0.08, bronze, -0.38);
}

function loraine(mass, bricks, decks, ring, glass) {
  const base = ring.slice(0, 5);
  for (const i of [5, 6]) {
    const f = face(mass, ring[i], ring[i + 1]);
    base.push(ring[i]);
    streetBase(mass, bricks, glass, f, i === 5, base);
    elevation(mass, bricks, glass, f, i === 5);
  }
  mass.block([...base, ring[7]], { top: 4.65, tone: precast, edges: false });
  const front = face(mass, ring[5], ring[6]), side = face(mass, ring[6], ring[7]);
  const core = [...ring.slice(0, 5), front.point(0, -0.36), front.point(front.length - 0.36, -0.36),
    side.point(side.length, -0.36)];
  mass.block(core, { base: 4.65, top: eaves + 0.22, tone: recess, roof: roofs[1], edges: false });
  roofSheets(decks, ring, eaves + 0.255, 6);
  around(mass, ring, (f, i) => {
    if (i === 5 || i === 6) return;
    brickFace(bricks, ring[i], ring[(i + 1) % ring.length], eaves, red);
    f.band(0, f.length, eaves, eaves + 0.55, 0.12, cornice, -0.32);
    const n = Math.floor(f.length / 3);
    for (let k = 0; k < 5; k++) for (let j = 0; j < n; j++) {
      const y = belt + k * pitch;
      windowBay(f, (j + 0.5) * f.length / n, 1.39, y + 0.53, 2.12, j + k);
    }
    if (i === 7) for (let j = 0; j < n; j++) {
      windowBay(f, (j + 0.5) * f.length / n, 1.6, 1.02, 2.2, j);
      windowBay(f, (j + 0.5) * f.length / n, 1.39, 5.42, 2.11, j);
    }
    // The iron return stair clears the low shop roof next door.
    if (i !== 4) return;
    const x = f.length - 4.6;
    for (let k = 0; k < 4; k++) {
      const y = belt + (k + 1) * pitch;
      f.band(x, x + 4.5, y - 0.19, y, 1.38, slate);
      f.band(x, x + 4.5, y + 0.95, y + 1.03, 1.39, slate, 1.27);
      for (let j = 0; j <= 15; j++) f.band(x + j * 0.3, x + j * 0.3 + 0.04, y, y + 0.96, 1.34, slate, 1.29);
      for (const end of [x, x + 4.45]) f.band(end, end + 0.05, y + 0.95, y + 1.03, 1.37, slate);
      if (k === 3) break;
      for (const h of [0, 0.93]) bar(mass, f, x + 0.6, y + h, x + 3.9, y + pitch + h, 0.12, 1.06, slate);
      for (let j = 1; j < 16; j++) {
        const t = x + 0.6 + j * 3.3 / 16, level = y + j * pitch / 16;
        f.band(t - 0.12, t + 0.12, level - 0.05, level, 1.05, slate, 0.31);
      }
    }
  });
  const f = face(mass, ring[6], ring[7]);
  // Keep the tall stair against the court and the low screened plant
  // behind the street parapet. Leave the OSM light well open to the sky.
  const deck = eaves + 0.22;
  plantScreen(mass, decks, f.rect(11.6, 22.8, -5.3, -8.37), deck, 1.04);
  const stair = f.rect(5.05, 9.78, -7.28, -12.83);
  const head = deck + 2.51;
  mass.block(stair, { base: deck, top: head, tone: brown, edges: false });
  around(mass, stair, (wall, i) => {
    brickFace(bricks, stair[i], wall.point(wall.length), head, brown, deck);
    wall.band(0, wall.length, head - 0.18, head, 0.084, bronze);
    if (!i) wall.panel(1.1, 2.37, deck, deck + 2.1, slate, 0.04);
  });
  mass.loft(f.rect(4.9, 9.93, -7.13, -12.98), f.rect(5.15, 9.68, -7.38, -12.73),
    head, head + 0.24, bronze, { cap: true, soffit: true });
  roofLight(mass, f, 28.2, deck);
}

// The west row from College Place to the Loraine. The shop mezzanines
// sit behind the high transoms. The roof deck stops below the street
// parapet, so each step exposes the brick return of the next building.
const row = new Map([
  [adamsShop.id, { shop: adamsShop, front: adamsShop.front, deck: 13.43, tone: red, draw: adams }],
  [paintedShop.id, { shop: paintedShop, front: paintedShop.front, deck: 12.66, tone: red, draw: paintedFront }],
]);

function display(glass, f, l, r, trim, entry) {
  const x = (l + r) / 2;
  const pane = (a, b) => {
    lights(glass, f, a, b, 0.46, 2.74, Math.ceil((b - a) / 1.56), trim);
    f.panel(a, b, 0, 0.46, trim, 0.09);
    f.panel(a + 0.09, b - 0.09, 0.12, 0.38, precast, 0.1);
  };
  if (entry) {
    pane(l, x - 1);
    pane(x + 1, r);
    lights(glass, f, x - 1, x + 1, 0, 2.74, 2, trim);
    doors(f, x, 0.94, trim);
  } else pane(l, r);
  f.band(l, r, 2.69, 2.8, 0.14, trim);
}

// College Place, looking down Granby from the campus court. The
// street-lighting photographs show a tall shop with a second band
// of lights above the door, then two storeys of projecting sashes.
function collegeGlass(mass, glass, f, left, right, entry) {
  const { length: w, point, band } = f;
  const frame = FRONTAGE.paint[2];
  // Mitre the casings all the way round the cut corner, including
  // the back of the cornice visible above the lower shop roof.
  const strip = (d, a = 0, b = w) =>
    [point(a === 0 ? -left * d : a, d), point(b === w ? w + right * d : b, d)];
  const course = (y, h, d, tone, back = -0.47) =>
    mass.block([...strip(d), ...strip(back).reverse()], { base: y, top: h, tone, soffit: true, edges: false });
  const post = 0.25, l = post, r = w - post;
  for (const [a, b] of [[0, post], [w - post, w]]) {
    mass.block([...strip(0.08, a, b), ...strip(-0.46, a, b).reverse()],
      { top: 12.08, tone: frame, edges: false });
  }
  const pane = d => face(mass, point(0, -d), point(w, -d));
  const n = entry || w < 5 ? 3 : 4;
  if (entry) {
    const { x, half, depth } = entry;
    const door = pane(depth);
    lights(glass, door, x - half, x + half, 0, 2.91, 2, frame);
    doors(door, x, half - 0.06, frame, 2.34);
    for (const [a, b] of [[l, x - half], [x + half, r]]) {
      band(a, b, 0, 2.91, -0.1, frame, -depth);
    }
  } else {
    lights(glass, pane(0.27), l, r, 0.52, 2.91, n, frame, 2);
    band(l, r, 0, 0.52, 0, frame, -0.43);
    f.panel(l, r, 0.19, 0.41, lintel, 0.014);
  }
  course(2.91, 3.62, 0.045, frame, -0.88);
  f.panel(l + 0.09, r - 0.09, 3.04, 3.49, lintel, 0.06);
  course(5.53, 6.05, 0.18, frame);
  course(5.68, 5.99, 0.21, lintel);
  course(8.94, 9.03, 0.24, frame);
  course(9.03, 9.68, 0.21, lintel);
  course(9.68, 9.75, 0.24, frame);
  for (const [low, head, rail] of [[3.62, 5.53, 4.91], [6.05, 8.94, 8.53], [9.75, 12.08, 11.43]]) {
    const upper = low > 6;
    const sash = pane(upper ? 0.14 : 0.27);
    const sill = low + (upper ? 0.38 : 0);
    lights(glass, sash, l, r, sill, rail, n, frame, 3);
    lights(glass, sash, l, r, rail, head, 2 * n, frame, 1);
    band(l, r, rail - 0.06, rail + 0.06, 0.045, frame, -0.29);
    if (upper) {
      band(l, r, low, sill, 0.02, frame, -0.44);
      band(l, r, low + 0.07, sill - 0.07, 0.035, lintel);
    }
    for (let j = 1; j < n; j++) {
      const t = l + (r - l) * j / n;
      band(t - 0.052, t + 0.052, low, head, 0.062, frame, -0.29);
    }
    if (upper) band(l, r, sill + 0.69, sill + 0.77, 0.024, frame, -0.13);
  }
  // The leaded top lights sit in shadow under a deep metal cornice.
  const pitch = (r - l) / (2 * n);
  for (let j = 0; j < 2 * n; j++) {
    const a = l + j * pitch, b = a + pitch;
    bar(mass, f, a, 11.51, b, 12.01, 0.03, 0, frame);
    bar(mass, f, b, 11.51, a, 12.01, 0.03, 0, frame);
  }
  course(12.08, 12.23, 0.17, frame);
  course(12.23, 12.39, 0.34, slate);
  course(12.39, 12.48, 0.45, frame);
  course(12.48, 12.56, 0.46, FRONTAGE.silver);
}

// The side facing College Place is brick, with narrow recessed windows
// and continuous pale vertical surrounds above the high masonry base.
function collegeWing(mass, bricks, glass, side, run, entry) {
  const { point, band } = side;
  const { bays, doorBay } = collegeShop;
  const pitch = run / bays, back = -0.42;
  const wall = face(mass, point(0, -0.26), point(run, -0.26));
  const bond = (l, r, y, h) => {
    band(l, r, y, h, 0, clay, back);
    brickFace(bricks, point(l), point(r), h, clay, y, { offset: l, rise: y });
  };
  const { x, half, depth } = entry;
  bond(0, x - half, 0, 2.38);
  bond(x + half, run, 0, 2.38);
  const door = face(mass, point(x - half, -depth), point(x + half, -depth));
  lights(glass, door, 0, 2 * half, 0, 2.76, 2, bronze);
  doors(door, half, half - 0.08, bronze, 2.26);
  for (const a of [x - half - 0.22, x + half - 0.05]) band(a, a + 0.27, 0, 2.76, 0.08, lintel, -depth);
  band(x - half - 0.22, x + half + 0.22, 2.76, 2.99, 0.15, lintel, -depth);
  band(x - half, x + half, 2.99, 3.3, 0, clay, -depth);
  for (let j = 0; j < bays; j++) {
    const mid = (j + 0.5) * pitch, l = mid - 0.64, r = mid + 0.64;
    const a = j * pitch, b = a + pitch;
    bond(a, l, j === doorBay ? 3.3 : 2.38, 11.58);
    bond(r, b, j === doorBay - 1 ? 3.3 : 2.38, 11.58);
    if (j === doorBay) bond(x + half, l, 2.38, 3.3);
    if (j === doorBay - 1) bond(r, x - half, 2.38, 3.3);
    for (const t of [l - 0.15, r - 0.03]) band(t, t + 0.18, 2.38, 11.58, 0.086, precast, back);
    let bottom = 2.38;
    for (const [sill, head] of [[2.56, 4.61], [5.86, 7.99], [9.41, 11.46]]) {
      bond(l, r, bottom, sill);
      lights(glass, wall, l, r, sill, head, 1, bronze, j);
      wall.band(l, r, sill + 1.01, sill + 1.09, 0.13, bronze);
      band(l, r, sill - 0.15, sill, 0.13, precast, back);
      band(l, r, head, head + 0.12, 0.085, precast, back);
      bottom = head + 0.12;
    }
  }
  bond(0, run, 11.58, 13.03);
  band(0, run, 11.58, 11.78, 0.09, precast, back);
  band(0, run, 12.82, 13.07, 0.18, precast, back);
  band(-0.06, run, 13.07, 13.23, 0.32, lintel, -0.5);
}

function collegeCorner(mass, bricks, decks, glass, ring) {
  const side = face(mass, ring[1], ring[2]), cut = face(mass, ring[2], ring[3]);
  const [service, entry] = collegeDoors(side, cut);
  const run = side.length - collegeShop.turn;
  const turn = [side.point(run), ring[2], ring[3], ring[5]];
  const walls = [face(mass, turn[0], turn[1]), cut, face(mass, turn[2], turn[3])];
  const angle = ([x, z], [u, v]) => Math.atan2(v - z, u - x);
  const joints = turn.map((p, i) => !i || i === 3 ? 0 :
    Math.tan((angle(p, turn[i + 1]) - angle(turn[i - 1], p)) / 2));
  // Cut back the shell at both entrances. Keep the deeper returns
  // beneath the window wall and bridge the recesses at transom height.
  const wrap = d => [...walls.map((f, i) => f.point(joints[i] * d, -d)),
    walls[2].point(walls[2].length, -d)];
  const outline = d => [ring[0], side.point(0, -d), ...wrap(d)];
  const base = outline(0.42);
  for (const [i, { wall, x, half, depth }] of [[4, entry], [2, service]]) {
    base.splice(i, 0, wall.point(x - half, -0.42), wall.point(x - half, -depth),
      wall.point(x + half, -depth), wall.point(x + half, -0.42));
  }
  mass.block(base, { top: 3.3, tone: recess, edges: false });
  mass.block(outline(0.42), { base: 3.3, top: 12.15, tone: clay, roof: roofs[1], edges: false });
  collegeWing(mass, bricks, glass, side, run, service);
  walls.forEach((f, i) => collegeGlass(mass, glass, f, joints[i], joints[i + 1], i === 1 && entry));
  roofSheets(decks, ring, 12.18, 1);
  const rear = face(mass, ring[0], ring[1]);
  brickFace(bricks, ring[0], ring[1], 12.15, clay);
  for (let j = 0; j < 2; j++) {
    for (const y of [1.08, 5.48, 9.18]) windowBay(rear, (j + 0.5) * rear.length / 2, 1.34, y, 2.12, j);
  }
  // Return the high attic behind the lower iron shopfront. The
  // stone coping follows the diagonal instead of bridging the corner.
  rear.band(0, rear.length, 12.15, 13.03, 0, clay, -0.42);
  brickFace(bricks, ring[0], ring[1], 13.03, clay, 12.15);
  rear.band(0, rear.length, 12.82, 13.07, 0.18, precast, -0.42);
  rear.band(0, rear.length + 0.32, 13.07, 13.23, 0.32, lintel, -0.5);
  const rim = (out, back, base, top, tone) => {
    mass.block([...wrap(out), ...wrap(back).reverse()], { base, top, tone, edges: false, soffit: true });
  };
  rim(0.68, 1.1, 12.15, 12.82, clay);
  rim(0.5, 1.1, 12.82, 13.07, precast);
  rim(0.36, 1.18, 13.07, 13.23, lintel);
  const attic = wrap(0.68);
  for (let i = 1; i < attic.length; i++) brickFace(bricks, attic[i - 1], attic[i], 12.82, clay, 12.15, {});
}

// Cut the two lower fronts back to the thresholds. Turn the display
// glass into the centre door and keep the side doors under solid jambs.
function shopRecess(mass, glass, f, shop, trim) {
  const { length: w, point, band } = f;
  const { depth, head, jamb } = shop;
  const cuts = shopCuts(f, shop);
  for (const { x, half } of cuts) {
    const door = face(mass, point(x - half, -depth), point(x + half, -depth));
    lights(glass, door, 0, 2 * half, 0, head, 2, trim);
    doors(door, half, half - 0.09, trim);
  }
  const { x, half, splay } = cuts.find(cut => cut.splay);
  const end = shop.sideDoors ? jamb + 2 : jamb;
  for (const side of [-1, 1]) {
    const shoulder = x + side * (half + splay);
    const limit = side < 0 ? end : w - end;
    const outline = [point(limit, -displayInset), point(shoulder, -displayInset),
      point(x + side * half, -depth), point(limit, -depth)];
    if (side > 0) outline.reverse();
    mass.block(outline, { top: head, tone: trim, edges: false });
    for (const i of side < 0 ? [0, 1] : [1, 2]) {
      const pane = face(mass, outline[i], outline[i + 1]);
      display(glass, pane, 0, pane.length, trim, false);
      lights(glass, pane, 0, pane.length, 2.8, head, Math.ceil(pane.length / 1.6), trim);
    }
    band(shoulder - 0.064, shoulder + 0.064, 0, head, -0.048, trim, -0.23);
    if (shop.sideDoors) band(limit - 0.075, limit + 0.075, 0, head, 0.024, trim, -depth);
  }
}

// Return the fluted piers and buff brick spandrels to the steel
// windows. The upper parapet steps back behind the three pier caps.
function adams(mass, bricks, glass, f) {
  const { length: w, point, band } = f;
  shopRecess(mass, glass, f, adamsShop, recess);
  const { jamb, head, depth } = adamsShop;
  for (const x of [0, w - jamb]) band(x, x + jamb, 0, head, 0.12, precast, -depth);
  band(0, w, head, 4.78, 0.33, cornice, -depth);
  for (const x of [0.54, w / 2, w - 0.54]) {
    band(x - 0.51, x + 0.51, 4.55, 14.33, 0.29, precast, -0.56);
    for (let i = -2; i <= 2; i++) {
      band(x + i * 0.17 - 0.05, x + i * 0.17 + 0.05, 4.9, 12.31, 0.36, lintel, 0.28);
    }
    band(x - 0.54, x + 0.54, 14.33, 14.57, 0.39, lintel, -0.82);
  }
  for (const [l, r] of [[1.05, w / 2 - 0.51], [w / 2 + 0.51, w - 1.05]]) {
    const bay = face(mass, point(l, -0.49), point(r, -0.49));
    for (const y of [6.35, 10.16]) {
      lights(glass, bay, 0, bay.length, y, y + 2.19, 3, slate, 1);
      bay.panel(0, bay.length, y + 1.62, y + 1.71, slate, 0.091);
      band(l, r, y - 0.12, y, 0.25, slate, -0.56);
      band(l, r, y + 2.19, y + 2.33, 0.26, cornice, -0.56);
    }
    for (const [base, top] of [[4.78, 6.23], [8.68, 10.04]]) {
      band(l, r, base, top, 0.08, buff, -0.56);
      brickFace(bricks, point(l, 0.08), point(r, 0.08), top, buff, base);
    }
    band(l, r, 12.49, 14.13, 0.12, precast, -0.75);
    band(l, r, 14.13, 14.28, 0.23, lintel, -0.82);
  }
  band(0.28, w - 0.28, 4.27, 4.33, 1.92, FRONTAGE.glass);
  band(0.22, w - 0.22, 4.12, 4.38, 1.98, FRONTAGE.silver, 1.89);
  for (let j = 0; j < 7; j++) {
    const x = 0.44 + j * (w - 0.88) / 6;
    f.band(x - 0.05, x + 0.05, 4.14, 4.29, 1.91, slate);
    mass.loft(f.rect(x - 0.03, x + 0.03, 1.84, 1.76),
      f.rect(x - 0.03, x + 0.03, 0.19, 0.11), 4.31, 5.48, FRONTAGE.silver);
  }
}

function paintedFront(mass, bricks, glass, f) {
  const w = f.length, trim = FRONTAGE.stationBrick;
  shopRecess(mass, glass, f, paintedShop, trim);
  const { jamb } = paintedShop;
  const bay = face(mass, f.point(jamb, -0.33), f.point(w - jamb, -0.33));
  for (const [y, top] of [[4.49, 5.66], [6.86, 9.05], [9.92, 12.08]]) {
    lights(glass, bay, 0, bay.length, y, top, 5, trim, 2);
    if (y > 6) bay.panel(0, bay.length, top - 0.64, top - 0.56, trim, 0.11);
    f.band(jamb, w - jamb, y - 0.13, y, 0.19, lintel, -0.56);
  }
  for (const [base, top] of [[paintedShop.head, 4.36], [5.66, 6.73], [9.05, 9.79], [12.08, 13]]) {
    f.band(jamb, w - jamb, base, top, 0.012, precast, base === paintedShop.head ? -paintedShop.depth : -0.56);
    brickFace(bricks, f.point(jamb, 0.012), f.point(w - jamb, 0.012), top, lintel, base);
  }
  for (const x of [0, w - jamb]) f.band(x, x + jamb, 0, 13, 0.18, precast, -paintedShop.depth);
  f.band(0, w, 12.22, 12.41, 0.32, trim);
  mass.loft(f.rect(0, w, 0.19, -0.61), f.rect(0, w, 0.51, -0.61),
    12.74, 13.14, lintel, { soffit: true });
  f.band(0, w, 13.14, 13.34, 0.54, lintel, -0.66);
}

// The rear lane runs between the long wall and the parking deck.
// Set the two loading bays back from the lane, dropping the stone
// curb to a flush apron at each pair of doors.
function emporiumCourt(mass, bricks, decks, glass, ring, lane, top) {
  const { point, length: w, band } = lane;
  const rear = [point(0), point(w)];
  for (const [a, b] of [[ring[1], rear[0]], [rear[1], ring[4]], [ring[4], ring[0]]]) {
    const wall = face(mass, a, b);
    brickFace(bricks, a, b, top, red);
    wall.band(0, wall.length, top, top + 0.26, 0.025, cornice, -0.26);
  }
  brickFace(bricks, ...rear, 3.53, brown);
  for (const a of [0, w / 2]) {
    const end = a + w / 2, door = (a + end) / 2;
    const wall = face(mass, point(a), point(end));
    courtBays(mass, bricks, glass, wall, top, { bays: 3, loading: true, tone: red });
    band(a, end, 0, 0.022, 1.54, roofs[2]);
    band(door - 1.54, door + 1.54, 0.022, 0.032, 1.76, precast, 0.24);
    for (const [l, r] of [[a, door - 1.54], [door + 1.54, end]]) {
      const edge = [l, r].map(x => d => point(x, 1.54 + d));
      sidewalkCurb(mass, edge, 0.22, l !== w / 2, r !== w / 2);
      for (let j = 1; j < 3; j++) {
        const x = l + (r - l) * j / 3;
        band(x - 0.012, x + 0.012, 0.022, 0.024, 1.54, slate);
      }
    }
  }
  roofSheets(decks, [ring[0], ring[1], ...rear, ring[4]], top + 0.034, 0);
  // Low paired roof lights leave the party walls and street parapet clear.
  for (const d of [-6, -15]) {
    const axis = face(mass, point(0, d), point(w, d));
    for (const x of [w / 4, w * 0.75]) roofLight(mass, axis, x, top);
  }
}

// Four displays flank a narrower stair entrance. In the exterior
// photographs the cream piers have fired-clay panels and round bosses.
// Divide the transoms into three frames, each with six small lights.
function emporiumShops(mass, glass, f) {
  const { length: w, band, point } = f;
  const frame = FRONTAGE.tires, tile = FRONTAGE.awnings[3];
  const pitch = (w - 2.64) / 4;
  const piers = [0.24, 0.24 + pitch, w / 2 - 1.08, w / 2 + 1.08, w - 0.24 - pitch, w - 0.24];
  for (const x of piers) {
    band(x - 0.24, x + 0.24, 0, 4.62, 0.13, lintel, -0.91);
    band(x - 0.24, x + 0.24, 0, 0.24, 0.16, cornice, 0.12);
    f.panel(x - 0.176, x + 0.176, 0.33, 3.53, tile, 0.152);
    roundel(mass, f, x, 4.09, 0.166, 0.186, tile, 8);
  }
  for (let j = 0; j < piers.length - 1; j++) {
    const l = piers[j] + 0.24, r = piers[j + 1] - 0.24, x = (l + r) / 2;
    const stair = j === 2, inset = stair ? 0.9 : 0.26;
    const bay = face(mass, point(l, -inset), point(r, -inset));
    if (stair) {
      lights(glass, bay, 0, r - l, 0, 3.58, 2, frame);
      doors(bay, (r - l) / 2, (r - l) / 2 - 0.07, frame);
    } else {
      band(l, r, 0, 2.76, -inset, frame, -0.91);
      display(glass, bay, 0, r - l, frame, true);
      band(l, r, 2.74, 3.61, -0.07, frame, -0.91);
      f.panel(l + 0.084, r - 0.084, 2.82, 3.52, lintel, -0.05);
    }
    band(l, r, 0, 0.025, 0.14, precast, -inset);
    band(l, r, 3.61, 4.62, -0.14, frame, -0.91);
    const rail = face(mass, point(l, -0.14), point(r, -0.14));
    const frames = stair ? 1 : 3, span = (r - l) / frames;
    for (let k = 0; k < frames; k++) {
      const a = k * span, b = a + span;
      lights(glass, rail, a + 0.036, b - 0.036, 3.63, 4.59, 3, frame, j);
      rail.panel(a, b, 4.08, 4.13, frame, 0.084);
    }
    if (j !== 3) continue;
    // The short fabric hood has a curved top and a straight valance.
    const y = i => 2.84 + 0.94 * Math.sin(i * Math.PI / 20);
    const arch = i => {
      const half = Math.max(0.006, 1.27 * Math.cos(i * Math.PI / 20));
      return f.rect(x - half, x + half, 1.04, -0.07);
    };
    band(x - 1.27, x + 1.27, 2.64, 2.84, 1.04, slate, -0.07);
    band(x - 1.27, x + 1.27, 2.65, 2.678, 1.06, cornice, 1.035);
    for (let i = 0; i < 10; i++) {
      mass.loft(arch(i), arch(i + 1), y(i), y(i + 1), slate, { cap: i === 9 });
    }
  }
}

// Diagonal face brick in the two long panels below the dentils. Turn
// the bond on the panel itself, keeping the horizontal stone surround.
function diagonalBond(bricks, f, l, r) {
  const panel = brickPanel(r - l, 0.84, red);
  const { position, uv } = panel.attributes;
  for (let i = 0; i < position.count; i++) {
    const a = position.getX(i), b = position.getY(i);
    uv.setXY(i, (a + b) * Math.SQRT1_2 / 1.76, (b - a) * Math.SQRT1_2 / 0.88);
  }
  const [x, z] = f.point((l + r) / 2, 0.098);
  const [a, b] = f.point(l), [u, v] = f.point(r);
  bricks.add(panel, x, 12.98, z, Math.atan2(v - b, a - u));
}

// Keep both masonry returns on the mapped lot. Set the backing wall
// behind the glass, then bring the brickwork out between the lights.
function brickEmporium(mass, bricks, glass, decks, ring) {
  const f = face(mass, ring[0], ring[1]), w = f.length, pitch = w / 4;
  const top = 13.22;
  const rear = face(mass, ring[2], ring[3]);
  const lane = face(mass, rear.point(0, -0.28), rear.point(rear.length, -0.28));
  const shell = depth => [f.point(0, -depth), f.point(w, -depth), lane.point(0), lane.point(lane.length), ring[4]];
  mass.block(shell(0.91), { top: 4.62, tone: recess, edges: false });
  mass.block(shell(0.36), { base: 4.62, top, tone: red, roof: roofs[1], soffit: true, edges: false });
  emporiumShops(mass, glass, f);
  const back = face(mass, f.point(0, -0.36), f.point(w, -0.36));
  const facing = (a, b, y, h) => {
    f.band(a, b, y, h, 0, red, -0.36);
    brickFace(bricks, f.point(a), f.point(b), h, red, y, { offset: w - b, rise: y });
  };
  for (let i = 0; i < 4; i++) {
    const l = i * pitch + 0.35, r = (i + 1) * pitch - 0.35;
    facing(i ? i * pitch - 0.35 : 0, l, 4.62, top);
    if (i === 3) facing(r, w, 4.62, top);
    let base = 4.62;
    for (const y of [6.08, 9.39]) {
      facing(l, r, base, y);
      lights(glass, back, l, r, y, y + 2.37, 4, bronze, i);
      for (let k = 1; k <= 3; k++) {
        const x = l + k * (r - l) / 4;
        back.band(x - 0.068, x + 0.068, y, y + 2.37, 0.15, bronze, 0.046);
      }
      f.band(l - 0.05, r + 0.05, y - 0.092, y, 0.13, precast, -0.36);
      f.band(l, r, y + 2.37, y + 2.49, 0.075, clay, -0.36);
      base = y + 2.49;
    }
    facing(l, r, base, top);
    for (const x of [l - 0.1, r + 0.1]) f.panel(x - 0.026, x + 0.026, 6, 11.89, precast, 0.047);
  }
  emporiumCourt(mass, bricks, decks, glass, ring, lane, top);
  f.band(0, w, 4.58, 4.8, 0.26, lintel, -0.36);
  f.band(0, w, 5.83, 6.08, 0.43, precast);
  for (const y of [5.12, 8.7, 9.15, 11.87, 12.27]) f.band(0, w, y, y + 0.072, 0.12, precast);
  f.band(0, w, 13.21, 13.7, 0.012, red, -0.43);
  for (const x of [0, w / 2]) {
    const l = x + 0.55, r = x + w / 2 - 0.55;
    f.band(l, r, 12.46, 13.51, 0.084, clay);
    diagonalBond(bricks, f, l + 0.13, r - 0.13);
  }
  for (const x of [0.24, w / 2, w - 0.24]) {
    mass.loft(f.rect(x - 0.15, x + 0.15, 0.19, 0), f.rect(x - 0.23, x + 0.23, 0.72, 0),
      12.37, 13.73, precast);
  }
  f.band(0, w, 13.62, 13.78, 0.47, cornice, -0.46);
  for (let j = 0; j < 68; j++) {
    const x = (j + 0.5) * w / 68;
    f.band(x - 0.095, x + 0.095, 13.77, 13.95, 0.59, lintel, -0.14);
  }
  f.band(0, w, 13.94, 14.2, 0.76, lintel, -0.47);
  f.band(0, w, 14.2, 14.58, 0.14, red, -0.44);
  f.band(0, w, 14.58, 14.72, 0.23, precast, -0.52);
}

function collegeRow(mass, bricks, decks, glass, ring, { front, deck, tone, draw, shop }) {
  const f = face(mass, ring[front], ring[(front + 1) % ring.length]);
  // The upper wall overhangs the entrances. Keep the mapped party
  // walls and close the underside of the projection over the doors.
  const shell = depth => {
    const outline = ring.slice();
    outline.splice(front + 1, 0, f.point(0.22), f.point(0.22, -depth),
      f.point(f.length - 0.22, -depth), f.point(f.length - 0.22));
    return outline;
  };
  mass.block(shell(shop.depth), { top: shop.head, tone: recess, edges: false });
  mass.block(shell(0.56), { base: shop.head, top: deck, tone, roof: roofs[1], soffit: true });
  roofSheets(decks, ring, deck + 0.034, front);
  around(mass, ring, (w, i) => {
    if (i === front) return;
    brickFace(bricks, ring[i], ring[(i + 1) % ring.length], deck, tone);
    w.band(0, w.length, deck, deck + 0.26, 0.025, cornice, -0.26);
    if (w.nx > -0.85) return;
    const n = Math.round(w.length / 3.9);
    for (let j = 0; j < n; j++) {
      for (const y of [1.08, 5.48, 9.18]) windowBay(w, (j + 0.5) * w.length / n, 1.34, y, 2.12, j);
    }
  });
  draw(mass, bricks, glass, f, ring);
}

function shop(mass, glass, f, x, span, trim, shade) {
  const { half, depth, splay } = displayDoor;
  const l = x - span / 2 + 0.23, r = x + span / 2 - 0.23;
  // Cut the shop window back to a pair of inset doors. Each cheek
  // faces across the entrance, with a continuous transom overhead.
  const entry = [f.point(x - half - splay), f.point(x - half, -depth), f.point(x + half, -depth), f.point(x + half + splay)];
  const wall = face(mass, entry[1], entry[2]);
  lights(glass, wall, 0, half * 2, 0, 3.12, 2, trim);
  doors(wall, half, half - 0.07, trim);
  for (const [a, b] of [[f.point(l), entry[0]], [entry[0], entry[1]], [entry[2], entry[3]], [entry[3], f.point(r)]]) {
    const w = face(mass, a, b);
    lights(glass, w, 0, w.length, 0.46, 3.12, w.length > 1.6 ? 2 : 1, trim);
    w.band(0, w.length, 0.36, 0.46, 0.115, precast);
    w.panel(0, w.length, 0.02, 0.36, recess, 0.056, trim);
  }
  lights(glass, f, l, r, 3.12, 4.04, 9, trim);
  for (const p of [l, r]) f.band(p - 0.086, p + 0.086, 0, 4.1, 0.17, trim);
  if (shade) canopy(mass, f, l, r, 3.04, 3.92, 1.31, trim);
  else f.band(l, r, 3.03, 3.14, 0.54, trim);
  return entry;
}

export function granbyTazewell(mass, bricks, decks, { id, ring }, glass) {
  if (id === collegeShop.id) {
    collegeCorner(mass, bricks, decks, glass, ring);
    return true;
  }
  if (id === 408624585) {
    loraine(mass, bricks, decks, ring, glass);
    return true;
  }
  if (id === 408624575) {
    tazewell(mass, bricks, decks, ring, glass);
    return true;
  }
  if (id === 408624576) {
    merchantRow(mass, bricks, decks, ring, glass);
    return true;
  }
  if (id === 408624589) {
    brickEmporium(mass, bricks, glass, decks, ring);
    return true;
  }
  if (row.has(id)) {
    collegeRow(mass, bricks, decks, glass, ring, row.get(id));
    return true;
  }
  if (id !== awningShop.id) return false;
  // The narrow awning shop against the Loraine keeps its inset entry.
  const f = face(mass, ring[2], ring[3]), w = f.length;
  const entry = shop(mass, glass, f, w / 2, w, patina, true);
  mass.block([...ring.slice(0, 3), ...entry, ...ring.slice(3)], { top: 3.12, tone: stone });
  const inset = [ring[0], ring[1], f.point(0, -0.39), f.point(w, -0.39), ...ring.slice(4)];
  mass.block(inset, { base: 3.12, top: 8.17, tone: clay, roof: roofs[1], soffit: true });
  roofSheets(decks, ring, 8.205, 2);
  around(mass, ring, (wall, i) => {
    if (i === 2) return;
    brickFace(bricks, ring[i], ring[(i + 1) % ring.length], 8.17, clay);
    wall.band(0, wall.length, 8.12, 8.49, 0.03, cornice, -0.28);
  });
  const rear = face(mass, ring[0], ring[1]);
  for (let j = 0; j < 2; j++) windowBay(rear, (j + 0.5) * rear.length / 2, 1.36, 5.15, 2.09, j);
  const step = (w - 0.88) / 3;
  const leaf = (a, b, bottom, head) => {
    f.band(a, b, bottom, head, 0, clay, -0.39);
    brickFace(bricks, f.point(a), f.point(b), head, clay, bottom, { offset: -b, rise: bottom });
  };
  leaf(0, w, 4.04, 5.04);
  leaf(0, w, 7.49, 8.17);
  let last = 0;
  for (const d of [-step, 0, step]) {
    const x = w / 2 + d;
    leaf(last, x - step * 0.32, 5.04, 7.49);
    last = x + step * 0.32;
    sash(glass, f, x, step * 0.64, 5.04, 7.49, 0, -0.39);
    f.band(x - step * 0.32 - 0.17, x + step * 0.32 + 0.17, 7.58, 7.8, 0.22, precast);
  }
  leaf(last, w, 5.04, 7.49);
  for (const x of [0, w - 0.28]) {
    for (const [front, back, height] of [[0, -3.62, 9.05], [-3.62, -7.64, 8.71]]) {
      f.band(x, x + 0.28, 8.17, height, front, clay, back);
      f.band(x - 0.035, x + 0.315, height, height + 0.11, front, precast, back);
    }
  }
  f.band(0, w, 4.04, 4.35, 0.34, patina);
  f.band(0, w, 4.35, 4.47, 0.46, lintel);
  f.band(0.36, w - 0.36, 4.83, 5.04, 0.28, lintel);
  f.band(0, w, 8.17, 9.06, 0.12, clay, -0.45);
  f.band(0, w, 9.06, 9.22, 0.23, lintel, -0.5);
  f.band(0, w, 7.89, 8.17, 0.54, patina);
  f.band(0, w, 8.17, 8.3, 0.62, precast, 0.12);
  for (const x of [0.16, w - 0.16]) {
    f.band(x - 0.15, x + 0.15, 4.32, 9.27, 0.29, clay);
    f.band(x - 0.16, x + 0.16, 9.27, 9.44, 0.34, precast, -0.3);
  }
  return true;
}

// At Brooke the top storey belongs to the street wall. The bronze bays
// stop below it and the bracketed cornice turns the full corner above.
function tazewell(mass, bricks, decks, ring, glass) {
  const high = belt + 4 * pitch;
  const base = [];
  around(mass, ring, (f, i) => {
    base.push(ring[i]);
    const w = f.length;
    if (i !== 0 && i !== 4) {
      brickFace(bricks, ring[i], ring[i + 1], high, red, 0, {});
      f.band(0, w, high, high + 0.57, 0.05, bronze, -0.34);
      // The upper return clears the lower row of shops to the north.
      if (i === 1) return;
      const bays = i === 2 ? 7 : 9;
      for (let k = i === 2 ? -1 : 1; k < 4; k++) {
        const sill = i === 3 && k === 1 ? 12.92 : belt + k * pitch + 0.5;
        for (let j = 0; j < bays; j++) {
          windowBay(f, w * (j + 0.5) / bays, 1.29, sill, Math.min(2.05, belt + (k + 1) * pitch - sill - 0.36), j + k + 1);
        }
      }
      return;
    }
    const granby = i === 4, n = granby ? 7 : 10;
    const span = (w - 1.44) / n;
    const axis = j => 0.72 + span * (j + 0.5);
    if (granby) {
      for (let j = 0; j < 3; j++) {
        base.push(...shop(mass, glass, f, w * (j + 0.5) / 3, w / 3, bronze, j !== 1));
      }
    } else {
      // The side wall changes from the corner display to tall arched
      // openings and a recessed pair of doors half way along Brooke.
      const end = axis(4);
      base.push(...shop(mass, glass, f, end / 2, end, bronze, true));
      for (let j = 5; j < n; j++) arch(mass, glass, f, axis(j), 0.96, j === 6);
      for (let j = 0; j < 5; j++) {
        const l = end + j * span;
        f.band(l, l + span - 1.12, 0, 4.27, 0.042, precast);
      }
    }
    brickFace(bricks, ring[i], ring[(i + 1) % ring.length], high, red, 4.3);
    f.band(0, w, 4.04, 4.34, 0.32, bronze);
    f.band(0, w, 4.34, 4.65, 0.5, lintel);
    // Limestone courses stop in the reveals of the striped piano nobile.
    for (let j = 0; j <= n; j++) {
      const l = j ? axis(j - 1) + 0.83 : 0, r = j === n ? w : axis(j) - 0.83;
      for (let k = 0; k < 5; k++) {
        const y = 4.79 + k * 0.67;
        f.band(l, r, y, y + 0.27, 0.12, precast);
      }
    }
    f.band(0, w, belt - 0.32, belt, 0.38, lintel);
    for (let j = 0; j < n; j++) {
      const x = axis(j), bay = j === 1 || j === n - 2;
      if (bay) oriel(mass, glass, f, x, 3);
      for (let k = -1; k < 4; k++) {
        if (bay && k >= 0 && k < 3) continue;
        const y = belt + k * pitch;
        const centre = granby && j === 3;
        const bottom = y + (k < 0 ? -0.03 : 0.52);
        const half = centre ? 0.94 : 0.71;
        if (centre) f.band(x - 1.23, x + 1.23, y, y + pitch, 0.032, precast);
        lights(glass, f, x - half, x + half, bottom, y + 2.54, centre ? 2 : 1, bronze, k + 1 + j);
        f.panel(x - half, x + half, y + 1.51, y + 1.6, bronze, 0.092);
        f.band(x - half - 0.13, x + half + 0.13, bottom - 0.13, bottom, 0.21, cornice);
        if (centre || k < 0 || (bay && k === 3)) {
          mass.loft(f.rect(x - half, x + half, 0.16, 0), f.rect(x - half - 0.24, x + half + 0.24, 0.22, 0),
            y + 2.54, y + 2.86, precast, { cap: true });
          f.band(x - 0.16, x + 0.16, y + 2.5, y + 2.96, 0.26, lintel);
        }
      }
    }
    for (const end of [0, w]) {
      for (let j = 0; j < 24; j++) {
        const y = belt + j * pitch / 6, d = j % 2 ? 0.56 : 0.91;
        f.band(end ? w - d : 0, end || d, y, y + 0.50, 0.14, lintel);
      }
    }
    f.band(0, w, high - 0.36, high - 0.18, 0.38, precast);
    f.band(0, w, high - 0.18, high + 0.37, 0.43, bronze);
    const count = Math.round(w / 0.92);
    for (let j = 0; j < count; j++) {
      const x = w * (j + 0.5) / count;
      mass.loft(f.rect(x - 0.12, x + 0.12, 0.55, 0.4), f.rect(x - 0.15, x + 0.15, 1.08, 0.4),
        high - 0.11, high + 0.37, bronze, { soffit: true });
    }
    const l = granby ? 0 : -1.26;
    f.band(l, w, high + 0.37, high + 0.67, 1.26, bronze, -0.32);
    f.band(l, w, high + 0.67, high + 0.78, 1.31, slate, -0.38);
  });
  mass.block(base, { top: 3.12, tone: precast });
  mass.block(ring, { base: 3.12, top: high, tone: precast, roof: roofs[1], soffit: true });
  roofSheets(decks, ring, high + 0.028, 0);
  const rear = face(mass, ring[2], ring[3]);
  const head = rear.rect(4.2, 11, -2.4, -7.5);
  mass.block(head, { base: high, top: high + 2.18, tone: brown });
  head.forEach((a, i) => brickFace(bricks, a, head[(i + 1) % head.length], high + 2.18, brown, high));
  mass.block(rear.rect(4, 11.2, -2.2, -7.7), { base: high + 2.18, top: high + 2.39, tone: slate });
}

// The four entrances share their axes with the flags across the brick walk.
// Keep the end piers full width where the wall steps out towards Tazewell.
export function merchantShops(width) {
  const pitch = (width - 0.48) / 4;
  return Array.from({ length: 4 }, (_, i) => {
    const x = 0.24 + pitch * (i + 0.5);
    return { x, half: 1, depth: 0.39, left: x - pitch / 2 + 0.24, right: x + pitch / 2 - 0.24 };
  });
}

function merchantFront(mass, glass, f, shops) {
  const trim = FRONTAGE.paint[6], terra = FRONTAGE.paint[3];
  const outline = [f.point(0)];
  for (const { x, half, depth, left, right } of shops) {
    // Inset the double doors behind the display cases. The three-part
    // transom and pale fascia bridge the opening at the shop line.
    const a = f.point(x - half, -depth), b = f.point(x + half, -depth);
    outline.push(f.point(x - half), a, b, f.point(x + half));
    const entry = face(mass, a, b);
    lights(glass, entry, 0, 2 * half, 0, 2.43, 2, trim);
    doors(entry, half, half - 0.06, trim);
    for (const [l, r] of [[left, x - half], [x + half, right]]) {
      lights(glass, f, l, r, 0.43, 2.43, 1, trim);
      f.panel(l, r, 0.08, 0.43, precast, 0.06, lintel);
      f.band(l, r, 0.39, 0.46, 0.12, trim);
    }
    f.band(left, right, 2.43, 2.54, 0.19, trim);
    f.panel(left, right, 2.54, 3.41, lintel, 0.04);
    lights(glass, f, left, right, 3.41, 4.23, 3, trim);
    for (let j = 1; j < 9; j++) {
      const t = left + j * (right - left) / 9, half = j % 3 ? 0.017 : 0.055;
      f.panel(t - half, t + half, 3.41, 4.23, trim, 0.1);
    }
    f.panel(left, right, 3.8, 3.84, trim, 0.104);
  }
  for (const l of [0, ...shops.map(shop => shop.right)]) {
    f.band(l, l + 0.48, 0, 4.23, 0.14, lintel);
    f.panel(l + 0.066, l + 0.414, 0.16, 3.3, terra, 0.159);
    roundel(mass, f, l + 0.24, 3.8, 0.145, 0.18, terra, 10);
  }
  // A single barrel hood at the Brooke end, clear of the through walk.
  const centre = shops.at(-1).x;
  const section = a => {
    const half = Math.max(0.01, 1.19 * Math.cos(a));
    return f.rect(centre - half, centre + half, 1.08, 0);
  };
  for (let j = 0; j < 8; j++) {
    const a = j * Math.PI / 16, b = a + Math.PI / 16;
    mass.loft(section(a), section(b), 2.55 + Math.sin(a), 2.55 + Math.sin(b), trim,
      { soffit: j === 0, cap: j === 7 });
  }
  return outline;
}

function merchantRow(mass, bricks, decks, ring, glass) {
  const f = face(mass, ring[0], ring[1]), w = f.length;
  const shops = merchantShops(w);
  const front = merchantFront(mass, glass, f, shops);
  mass.block([...front, ...ring.slice(1)], { top: 2.43, tone: slate });
  mass.block(ring, { base: 2.43, top: 4.23, tone: slate, soffit: true });
  mass.block([f.point(0, -0.29), f.point(w, -0.29), ...ring.slice(2)],
    { base: 4.23, top: 12.34, tone: red, roof: roofs[0] });
  roofSheets(decks, ring, 12.37, 0);

  // Continuous brick spandrels and outlined piers stand forward of
  // the glazing. Wide centre lights below, four equal panes above.
  const brick = (l, r, base, top) => {
    f.band(l, r, base, top, 0, red, -0.41);
    brickFace(bricks, f.point(l), f.point(r), top, red, base, { offset: w - r, rise: base });
  };
  for (const [base, top] of [[4.23, 5.68], [7.98, 8.86], [11.16, 13.31]]) {
    brick(0, w, base, top);
  }
  for (const [base, top, wideCentre] of [[5.68, 7.98, true], [8.86, 11.16, false]]) {
    for (const l of [0, ...shops.map(shop => shop.right)]) {
      brick(l, l + 0.48, base, top);
      for (const t of [l, l + 0.42]) f.panel(t, t + 0.06, base, top, precast, 0.04);
    }
    for (const { left, right } of shops) {
      const bay = face(mass, f.point(left, -0.29), f.point(right, -0.29));
      if (wideCentre) {
        const q = bay.length / 4;
        lights(glass, bay, 0, q, base, top, 1, bronze, 2);
        lights(glass, bay, q, 3 * q, base, top, 1, bronze, 1);
        lights(glass, bay, 3 * q, bay.length, base, top, 1, bronze, 2);
      } else {
        lights(glass, bay, 0, bay.length, base, top, 4, bronze);
      }
      for (const t of [left, right]) f.band(t - 0.035, t + 0.035, base, top, 0.06, precast, -0.29);
      f.band(left, right, base - 0.09, base, 0.12, precast, -0.29);
    }
  }

  // Carry the projecting cornice over the full frontage. Behind it
  // the brick parapet rises above the lower membrane and side copings.
  f.band(0, w, 4.23, 4.42, 0.27, lintel);
  f.band(0, w, 4.42, 4.51, 0.34, bronze);
  for (const y of [4.66, 8.23, 8.61, 11.46, 12.08]) f.band(0, w, y, y + 0.065, 0.07, precast);
  for (const y of [5.68, 12.72]) {
    f.band(0, w, y - 0.47, y - 0.39, 0.19, bronze);
    mass.loft(f.rect(0, w, 0.2, 0), f.rect(0, w, 0.51, 0), y - 0.39, y - 0.17, cornice);
    f.band(0, w, y - 0.17, y - 0.08, 0.56, lintel);
    f.band(0, w, y - 0.08, y, 0.59, bronze);
  }
  f.band(0, w, 13.31, 13.45, 0.12, cornice, -0.48);
  around(mass, ring, (wall, j) => {
    if (!j) return;
    brickFace(bricks, ring[j], ring[(j + 1) % ring.length], 12.34, red, 0, {});
    wall.band(0, wall.length, 12.34, 12.68, 0.032, brown, -0.31);
    wall.band(0, wall.length, 12.68, 12.79, 0.08, cornice, -0.36);
  });
  const rear = face(mass, ring[3], ring[4]);
  for (const y of [1, 5.68, 8.86]) for (let i = 0; i < 6; i++) {
    windowBay(rear, (i + 0.5) * rear.length / 6, 1.55, y, 2.18, i);
  }
}
