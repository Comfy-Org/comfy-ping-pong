import { museumSteps, myersGardenPorch, myersSteps } from './FreemasonSteps.js';
import { bar } from './NorthTrim.js';
import { fanBars, landingRail, vaultedHood } from './FreemasonPortico.js';
import { cellar, dentils, flatArch, gableBrick, gableRakes, jackArch, panelDoor, rainLeader, shingleHip, shingleRoof } from './FreemasonJoinery.js';
import { FRONTAGE } from '../materials.js';
import { around, brickBlock, brickFace, face } from './StreetFront.js';

const { masonry, lintel, cornice, slate, recess, windows, awnings, bronze } = FRONTAGE;

// Both pediments have a semicircular light. Keep the arch, glazing and
// radial bars in the wall batch, independent of the rectangular sashes.
function fanlight(mass, f, x, y, radius, depth, trim) {
  for (const [r, d, tone] of [[radius, depth, lintel], [radius * 0.88, depth + 0.025, windows[2]]]) {
    const slice = a => {
      const w = Math.max(0.006, r * Math.cos(a));
      return f.rect(x - w, x + w, d, depth - 0.06);
    };
    for (let i = 0; i < 10; i++) {
      const a = i * Math.PI / 20, b = (i + 1) * Math.PI / 20;
      mass.loft(slice(a), slice(b), y + r * Math.sin(a), y + r * Math.sin(b), tone);
    }
  }
  if (trim) {
    fanBars(mass, f, x, y, radius, depth + 0.063, trim);
  } else {
    // Plain spokes terminate on a half-round hub at the museum.
    const at = (a, r) => [x + radius * r * Math.cos(a), y + radius * r * Math.sin(a)];
    for (let i = 0; i < 12; i++) {
      bar(mass, f, ...at(i * Math.PI / 12, 0.26), ...at((i + 1) * Math.PI / 12, 0.26), 0.033, depth + 0.058, lintel);
    }
    for (let i = 1; i < 6; i++) {
      const a = i * Math.PI / 6;
      bar(mass, f, ...at(a, 0.26), ...at(a, 0.89), 0.033, depth + 0.05, lintel);
    }
  }
  f.band(x - radius, x + radius, y - 0.1, y, depth + 0.06, lintel);
}

function pediment(mass, bricks, f, x, half, eave, rise, run, tone, keyed = false) {
  const span = w => f.rect(x - w, x + w, 0.18, -run);
  mass.loft(span(half), span(0.04), eave, eave + rise, slate, { cap: true, soffit: true });
  gableBrick(bricks, f, x, half, eave, rise, tone);
  const peak = eave + rise + .15, runout = half + .18;
  const rake = gableRakes(mass, f, x, runout, eave, peak);
  rake(-.207, -.153, .404, .18, cornice);
  rake(-.153, -.064, .475, .18, lintel);
  rake(-.064, -.038, .492, .18, FRONTAGE.precast);
  rake(-.038, 0, .531, .18, lintel);
  f.band(x - half - .23, x + half + .23, eave - .19, eave + .06, .53, lintel, -.26);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 28; i++) {
      const t = runout * (i + .5) / 28, u = x + side * t;
      const y = peak - (peak - eave) * t / runout - .325;
      if (y > eave + .06) f.band(u - .061, u + .061, y, y + .15, .387, lintel, .201);
    }
  }
  const spring = eave + (keyed ? .49 : .38), radius = rise * (keyed ? .42 : .46);
  fanlight(mass, f, x, spring, radius, 0.33, keyed ? lintel : null);
  if (keyed) {
    // A second curved glazing bar crosses the spokes of the attic
    // light, below the scalloped leadwork at the rim.
    const arc = i => [x + radius * .59 * Math.cos(i * Math.PI / 24),
      spring + radius * .59 * Math.sin(i * Math.PI / 24)];
    for (let i = 0; i < 24; i++) bar(mass, f, ...arc(i), ...arc(i + 1), .029, .4, lintel);
    // Project the keystone above the arch. The radial joints stop
    // at the inside of the stone ring, clear of the leadwork.
    const key = r => f.rect(x - r, x + r, 0.414, 0.19);
    mass.loft(key(0.126), key(0.19), spring + radius * 0.88, spring + radius + 0.135,
      lintel, { cap: true, soffit: true });
    for (const sign of [-1, 1]) for (let i = 1; i < 5; i++) {
      const a = i * Math.PI / 10;
      const cut = r => {
        const u = x + sign * r * Math.cos(a);
        return f.rect(u - 0.009, u + 0.009, 0.345, 0.32);
      };
      mass.loft(cut(radius * 0.89), cut(radius), spring + radius * 0.89 * Math.sin(a),
        spring + radius * Math.sin(a), cornice);
    }
  }
}

function bay(glass, f, x, sill, h, seed) {
  const head = sill + h;
  f.panel(x - 0.72, x + 0.72, sill, head, lintel, 0.05);
  glass.panel(f.point(x - 0.62), f.point(x + 0.62), sill + 0.09, head - 0.09,
    windows[seed % 3], 0.082, FRONTAGE.sky);
  for (const t of [x - 0.21, x + 0.21]) f.panel(t - 0.019, t + 0.019, sill, head, lintel, 0.11);
  f.panel(x - 0.64, x + 0.64, sill + h / 2 - 0.04, sill + h / 2 + 0.04, lintel, 0.12);
  f.band(x - 0.8, x + 0.8, sill - 0.14, sill, 0.18, lintel);
  f.band(x - 0.83, x + 0.83, sill + h, sill + h + 0.21, 0.13, lintel);
  for (const t of [0.19, 0.35, 0.65, 0.81]) {
    f.panel(x - 0.62, x + 0.62, sill + t * h, sill + t * h + 0.035, lintel, 0.113);
  }
}

// Eight cut stones surround a dark, unlettered casting in the
// brick court. Fit the whole inset between the paired stair walks.
export function myersCourt(mass, buildings) {
  const { ring } = buildings.find(b => b.id === 407401982);
  const { east: f, mid: x } = myersFrame(mass, ring);
  const point = (i, r) => {
    const a = (i + 0.5) * Math.PI / 4;
    return f.point(x + r * Math.cos(a), 3.83 - r * Math.sin(a));
  };
  const octagon = r => Array.from({ length: 8 }, (_, i) => point(i, r));
  mass.block(octagon(1.365), { top: 0.003, tone: recess, roof: recess, edges: false });
  for (let i = 0; i < 8; i++) {
    const slab = gap => [point(i + gap, 1.35 - gap), point(i + 1 - gap, 1.35 - gap),
      point(i + 1 - gap, 1.116 + gap), point(i + gap, 1.116 + gap)];
    mass.loft(slab(0.004), slab(0.012), 0.003, 0.008, i % 3 ? lintel : FRONTAGE.paint[0], { cap: true });
  }
  // Use a low-contrast, unlettered compass rose for the relief.
  // The light and dark facets meet on each spoke of the casting.
  const { windows, roofs } = FRONTAGE;
  for (const [r, h, tone] of [[1.105, 0.005, bronze], [1.075, 0.006, roofs[1]],
    [1.054, 0.007, slate], [0.982, 0.008, windows[3]]]) {
    mass.block(octagon(r), { base: 0.003, top: h, tone, roof: tone, edges: false });
  }
  const middle = point(0, 0);
  for (let i = 0; i < 8; i++) {
    const tip = point(i - 0.5, i % 2 ? 0.69 : 0.85);
    for (const side of [-1, 1]) {
      const notch = point(i - 0.5 + side * 0.5, 0.31);
      const tone = side === 1 ? roofs[0] : windows[0];
      mass.block([middle, tip, notch], { base: 0.008, top: 0.011, tone, roof: tone, edges: false });
    }
  }
}

function portico(mass, bricks, shingles, f, x, paint) {
  f.band(x - 1.36, x + 1.36, 0, 0.76, 1.31, masonry[2]);
  f.band(x - 1.4, x + 1.4, 0.76, 0.9, 1.35, lintel);
  f.band(x - 1, x + 1, 0.9, 3.58, 0.16, lintel);
  f.panel(x - 0.79, x + 0.79, 0.9, 3.46, recess, 0.18);
  brickFace(bricks, f.point(x - 1.36, 1.31), f.point(x + 1.36, 1.31), 0.76, masonry[2], 0, {});
  for (const [dx, y] of [[0, 0.29], [-0.11, 0.39], [0.11, 0.39], [0, 0.49]]) {
    f.panel(x + dx - 0.087, x + dx + 0.087, y, y + 0.076, FRONTAGE.tires, 1.34);
  }
  panelDoor(mass, f, x, 0.77, 0.9, 3.46, 0.202, paint);
  myersSteps(mass, bricks, f, x);
  landingRail(mass, f, x);
  fanlight(mass, f, x, 3.56, 0.91, 0.21, FRONTAGE.shop);
  vaultedHood(mass, f, x);
  shingleRoof(shingles, f, x, 1.775, 1.646, 0, 4.835, 5.642);
  f.band(x - 0.075, x + 0.075, 5.585, 5.667, 1.659, slate);
}

// The kitchen shutters have two banks of louvres hung on a common
// frame. Pitch each blade out at its foot so the edge catches the sky.
function shutter(mass, { band, rect }, x, sill, head) {
  const mid = (sill + head) / 2;
  band(x - 0.325, x + 0.325, sill, head, 0.085, FRONTAGE.tires, 0.028);
  for (const s of [-1, 1]) {
    const u = x + s * 0.292;
    band(u - 0.033, u + 0.033, sill, head, 0.158, slate, 0.08);
  }
  const blade = d => rect(x - 0.26, x + 0.26, d, d - 0.016);
  for (const y of [sill + 0.052, mid, head - 0.052]) {
    band(x - 0.26, x + 0.26, y - 0.052, y + 0.052, 0.153, slate, 0.08);
  }
  for (const [a, b] of [[sill + 0.104, mid - 0.052], [mid + 0.052, head - 0.104]]) {
    const n = Math.round((b - a) / 0.09), step = (b - a) / n;
    for (let i = 0; i < n; i++) {
      const y = a + i * step;
      mass.loft(blade(0.148), blade(0.103), y, y + step * 0.88, recess, { soffit: true });
    }
  }
}

// The upper sash runs in front of the lower one. Stop each set of
// glazing bars at the meeting rail and return the casing to the brick.
function myersSash(glass, f, x, sill, head, seed, rows) {
  const { band, panel, point } = f;
  const mid = (sill + head) / 2;
  panel(x - 0.74, x + 0.74, sill, head, recess, 0.044);
  for (const s of [-1, 1]) {
    const u = x + s * 0.68;
    band(u - 0.058, u + 0.058, sill, head, 0.137, lintel, 0.03);
    band(u - 0.022, u + 0.022, sill, head, 0.157, FRONTAGE.precast, 0.136);
  }
  for (const [a, b, d] of [[sill + 0.09, mid - 0.042, 0.065], [mid + 0.042, head - 0.08, 0.1]]) {
    glass.panel(point(x - 0.625), point(x + 0.625), a, b, windows[seed % 3], d, FRONTAGE.sky);
    for (const t of [x - 0.208, x + 0.208]) panel(t - 0.016, t + 0.016, a, b, lintel, d + 0.019);
    for (let i = 1; i < rows; i++) {
      const y = a + (b - a) * i / rows;
      panel(x - 0.623, x + 0.623, y - 0.016, y + 0.016, lintel, d + 0.023);
    }
  }
  band(x - 0.625, x + 0.625, mid - 0.043, mid + 0.043, 0.14, lintel, 0.05);
  band(x - 0.625, x + 0.625, sill, sill + 0.09, 0.109, lintel, 0.05);
  band(x - 0.625, x + 0.625, head - 0.08, head, 0.134, lintel, 0.05);
}

function myersWindow(mass, glass, f, x, upper, seed, shutters) {
  const [sill, head] = upper ? [6.39, 8.51] : [1.81, 4.28];
  myersSash(glass, f, x, sill, head, seed, upper ? 2 : 3);
  flatArch(mass, f, x, head, 0.734, 0.166);
  if (shutters) {
    for (const s of [-1, 1]) shutter(mass, f, x + s * 1.085, sill, head);
  }
  f.band(x - 0.795, x + 0.795, sill - 0.146, sill - 0.06, 0.152, FRONTAGE.precast);
  f.band(x - 0.824, x + 0.824, sill - 0.06, sill, 0.208, lintel);
}

// The three canted faces and the garden elevation share the tall
// hall sashes. The lower kitchen wing has shorter six-over-six lights
// with brick heads. Cut each pair into the plan and close the masonry
// between floors, keeping the bond aligned around the jambs.
function myersGardenWall(mass, bricks, glass, outline, f, centres, seed, { top, kitchen, porch }) {
  const { band, rect, point } = f;
  const half = 0.76, depth = kitchen ? 0.255 : 0.32;
  const tone = kitchen ? masonry[2] : masonry[0];
  const skin = (l, r, y, h) => brickFace(bricks, point(l), point(r), h, tone, y, { offset: l, rise: y });
  let start = 0;
  for (const [j, x] of centres.entries()) {
    const l = x - half, r = x + half;
    skin(start, l, 0, top);
    const a = point(l, -depth), b = point(r, -depth);
    outline.push(point(l), a, b, point(r));
    const back = face(mass, a, b);
    let base = 0;
    const fill = high => {
      band(l, r, base, high, 0, tone, -depth);
      skin(l, r, base, high);
    };
    const sash = (sill, head, rows) => {
      fill(sill - 0.065);
      brickFace(bricks, point(l, 0.017), a, head, tone, sill, { offset: l, rise: sill });
      brickFace(bricks, b, point(r, 0.017), head, tone, sill, { offset: r - depth, rise: sill });
      myersSash(glass, back, half, sill, head, kitchen ? seed : seed + j, rows);

      // Run the sloped stone from the sash to a projecting drip edge.
      const lip = d => rect(l - 0.04, r + 0.04, d, -depth);
      band(l - 0.04, r + 0.04, sill - 0.14, sill - 0.065, 0.151, FRONTAGE.precast);
      mass.loft(lip(0.18), lip(0.18), sill - 0.065, sill - 0.035, lintel, { soffit: true });
      mass.loft(lip(0.18), lip(-0.083), sill - 0.035, sill, lintel, { cap: true });
      if (kitchen) {
        jackArch(mass, f, x, half, head, depth, tone);
        base = head + 0.245;
      } else {
        flatArch(mass, f, x, head, half, 0.128);
        base = head;
      }
    };
    // The garden porch occupies the first lower opening.
    if (!porch || j > 0) {
      if (kitchen) sash(0.92, 2.56, 2);
      else sash(1.81, 4.28, 3);
    }
    if (kitchen) sash(3.93, 5.57, 2);
    else sash(6.39, 8.51, 2);
    fill(top);
    start = r;
  }
  skin(start, f.length, 0, top);
}

// Both flues open through the projecting courses of the brick stack.
function stack(mass, bricks, north, x, eave, tone) {
  const course = d => north.rect(x - 0.84 - d, x + 0.84 + d, -1.62 + d, -2.56 - d);
  const flues = [-0.41, 0.41].map(t => north.rect(x + t - 0.31, x + t + 0.31, -1.77, -2.41).reverse());
  for (const [d, base, top] of [[0, eave, 13.59], [0.044, 13.59, 13.72], [0.092, 13.72, 13.89]]) {
    const ring = course(d);
    mass.block(ring, { base, top, tone, holes: d ? flues : [], roof: d ? tone : FRONTAGE.tires,
      soffit: d > 0, edges: false });
    around(mass, ring, (_, i) => brickFace(bricks, ring[i], ring[(i + 1) % 4], top, tone, base, { rise: base }));
  }
  mass.block(course(0.068), { base: 13.89, top: 13.95, tone: masonry[2], holes: flues, edges: false });
}

// The Myers House faces the old line of Bank Street, gable end first.
// Separate the dining bay and the lower kitchen from the main ridge.
function myersFrame(mass, r) {
  const north = face(mass, r[0], r[1]), run = 20.64;
  const corner = north.point(run), east = face(mass, corner, r[10]);
  return { north, run, corner, east, mid: east.length / 2 };
}

export function myersHouse(mass, bricks, glass, shingles, { ring: r }) {
  const { north, run, corner, east, mid } = myersFrame(mass, r);
  const eave = 9.56, tone = masonry[0];
  const hall = [r[0], corner, r[10], r[15], east.point(7.36, -15.8), ...r.slice(21)];
  // Recess the side entrance into the plan, clear of the tight north walk.
  const entry = north.rect(9.35, 14.55, 0, -1.31);
  const outline = [];
  // Meet the two brick skins at the exposed corner, including the
  // lower return where the side door steps back from the frontage.
  const joint = north.point(run + 0.017);
  around(mass, hall, (f, i) => {
    const w = f.length;
    outline.push(hall[i]);
    f.band(0, w, 5.64, 5.82, 0.12, lintel);
    f.band(-0.08, w + 0.08, eave - 0.38, eave - 0.19, 0.23, cornice);
    f.band(-0.14, w + 0.14, eave - 0.19, eave, 0.4, lintel, -0.2);
    if (i === 2 || i >= 5) {
      const centres = i === 2 ? [2.6, 6.41, 10.25, 13.83] : [w / 2];
      myersGardenWall(mass, bricks, glass, outline, f, centres, i, { top: eave, porch: i === 2 });
      return;
    }
    const base = i === 0 ? 5.63 : 0;
    const a = i === 1 ? east.point(-0.017) : hall[i];
    const b = i === 0 ? joint : hall[(i + 1) % hall.length];
    brickFace(bricks, a, b, eave, tone, base, { rise: base });
    if (i === 3 || i === 4) return;
    const centres = i === 0 ? [2.03, 5.42, 8.57, 11.95, 15.46, 18.8] : [2.38, mid, w - 2.38];
    dentils(f, 0, w, eave - 0.32, 0.368);
    for (const [j, x] of centres.entries()) {
      const shutters = i === 0 && j < 2;
      if (j !== (i ? 1 : 3)) myersWindow(mass, glass, f, x, false, i + j, shutters);
      myersWindow(mass, glass, f, x, true, i + j, shutters);
    }
  });
  const lower = [r[0], entry[0], entry[3], entry[2], entry[1], ...outline.slice(1)];
  mass.block(lower, { top: 5.63, tone });
  mass.block(outline, { base: 5.63, top: eave, tone, soffit: true });
  for (let i = 0; i < 5; i++) brickFace(bricks, lower[i], i === 4 ? joint : lower[i + 1], 5.63, tone, 0, {});
  // The cellar grilles and bricked-in opening sit under the
  // shuttered end. Keep the main corner as uninterrupted running bond.
  for (const x of [2.03, 5.42, 8.57]) cellar(north, x, 0.64);
  north.panel(2.94, 4.51, 0.15, 1.04, FRONTAGE.precast, 0.05);
  brickFace(bricks, north.point(3.08, 0.043), north.point(4.37, 0.043), 0.9, masonry[2], 0.28, { rise: 0.28 });
  for (const x of [0.32, 6.99]) rainLeader(mass, north, x, eave, 0.39, lintel);
  north.band(run - 0.92, run + 0.056, 4.74, 4.922, 0.054, slate);
  east.band(0, 0.64, 4.74, 4.922, 0.056, slate, 0.017);
  portico(mass, bricks, shingles, face(mass, entry[3], entry[2]), 2.6, lintel);
  portico(mass, bricks, shingles, east, mid, slate);
  myersGardenPorch(mass, bricks, face(mass, r[10], r[15]));

  // The rear hip only covers the dining room. Close the exposed
  // half-gable above the kitchen with its own masonry return.
  pediment(mass, bricks, east, mid, mid + 0.38, eave, 3.67, 15.95, tone, true);
  const rear = face(mass, east.point(2 * mid, -15.76), east.point(0, -15.76));
  gableBrick(bricks, rear, mid, mid + 0.38, eave, 3.67, tone);
  for (const t of [-0.38, 2 * mid + 0.38]) {
    const rake = x => rear.rect(x - 0.18, x + 0.18, 0.34, 0.14);
    mass.loft(rake(t), rake(mid), eave, 13.28, lintel, { cap: true });
  }
  const hip = [east.point(-0.38, -15.41), east.point(7.73, -15.41), east.point(7.73, -20.88),
    east.point(5.35, -23.18), east.point(2.05, -23.18), east.point(-0.38, -20.91)];
  const peak = east.point(3.68, -16.48);
  const crest = hip.map(p => p.map((v, i) => peak[i] + .012 * (v - peak[i])));
  mass.loft(hip, crest, eave, 11.97, slate, { cap: true, soffit: true });
  shingleHip(shingles, hip, crest, eave, 11.97);
  shingleRoof(shingles, east, mid, mid + 0.46, 0.54, -16.12, eave + 0.04, eave + 3.84);
  east.band(mid - 0.126, mid + 0.126, eave + 3.755, eave + 3.88, 0.56, slate, -16.15);
  for (const x of [2.37, 14.67]) stack(mass, bricks, north, x, eave, tone);

  const kitchen = [r[18], north.point(4.51, -7.83), r[16], r[17]];
  const wing = [], kitchenEave = 6.52;
  around(mass, kitchen, (f, i) => {
    const w = f.length;
    wing.push(kitchen[i]);
    f.band(-0.08, w + 0.08, 6.31, kitchenEave, 0.24, lintel);
    if (!i) return brickFace(bricks, kitchen[0], kitchen[1], kitchenEave, masonry[2]);
    const centres = i === 1 ? [w - 2.35] : i === 2 ? [1.71, w - 1.71] : [1.87, 5.67, 9.4];
    myersGardenWall(mass, bricks, glass, wing, f, centres, i, { top: kitchenEave, kitchen: true });
  });
  mass.block(wing, { top: kitchenEave, tone: masonry[2], roof: FRONTAGE.roofs[1] });
  const k = face(mass, r[16], r[17]);
  const skirt = k.rect(-.27, k.length + .27, .28, -11.67), ridge = k.rect(3.25, 3.37, -2.89, -8.81);
  mass.loft(skirt, ridge, kitchenEave, 8.92, slate, { cap: true, soffit: true });
  shingleHip(shingles, skirt, ridge, kitchenEave, 8.92);
}

// The column pairs share a beam, with narrow round necks below
// the square caps. Keep the outer shafts behind the edge of the porch.
function museumPorch(mass, f, mid) {
  const { length: w, band, rect, point } = f;
  for (const pair of [0.62, mid - 3.93, mid + 3.93, w - 0.62]) {
    for (const x of [pair - 0.295, pair + 0.295]) {
      const ring = r => Array.from({ length: 12 }, (_, i) => {
        const a = i * Math.PI / 6;
        return point(x + r * Math.cos(a), -0.33 - r * Math.sin(a));
      });
      band(x - 0.24, x + 0.24, 0.67, 0.76, -0.09, lintel, -0.57);
      mass.loft(ring(0.227), ring(0.184), 0.76, 0.87, lintel);
      mass.loft(ring(0.184), ring(0.155), 0.87, 3.91, lintel);
      mass.loft(ring(0.18), ring(0.161), 3.91, 3.98, cornice, { soffit: true });
      mass.loft(ring(0.161), ring(0.237), 3.98, 4.096, lintel);
      band(x - 0.25, x + 0.25, 4.096, 4.17, -0.08, lintel, -0.58);
    }
  }
  // The folded metal edge projects beyond the dentil course. Run
  // the seams back up the low pitch to the flashing on the brick.
  band(-0.24, w + 0.24, 4.17, 4.57, 0.17, lintel, -2.42);
  dentils(f, -0.24, w + 0.24, 4.405, 0.312, 0.32);
  band(-0.33, w + 0.33, 4.535, 4.61, 0.384, lintel, -2.42);
  band(-0.39, w + 0.39, 4.61, 4.67, 0.47, slate, -2.42);
  const roof = d => rect(-0.39, w + 0.39, d, -2.42);
  mass.loft(roof(0.47), roof(-0.045), 4.67, 4.82, FRONTAGE.roofs[1], { cap: true });
  const count = Math.round(w / 0.51);
  for (let i = 0; i <= count; i++) {
    const x = -0.35 + (w + 0.7) * i / count;
    const seam = d => rect(x - 0.016, x + 0.016, d + 0.04, d - 0.041);
    mass.loft(seam(0.47), seam(0), 4.678, 4.824, slate, { cap: true });
  }
  band(-0.04, w + 0.04, 4.79, 4.88, 0.089, slate);
}

// Six-over-six sashes above the porch, taller nine-over-nine below.
// The brick heads splay out over a narrow painted reveal.
function museumSash(mass, glass, f, x, upper) {
  const { band, panel, point, rect } = f;
  const sill = upper ? 5.48 : 1.52, head = upper ? 7.39 : 3.76;
  const rows = upper ? 4 : 6;
  band(x - 0.743, x + 0.743, sill, head, 0.058, cornice);
  panel(x - 0.682, x + 0.682, sill + 0.044, head - 0.045, lintel, 0.071);
  glass.panel(point(x - 0.617), point(x + 0.617), sill + 0.111, head - 0.108, windows[0], 0.083, FRONTAGE.sky);
  for (const d of [-0.206, 0.206]) panel(x + d - 0.017, x + d + 0.017, sill + 0.08, head - 0.08, lintel, 0.103);
  for (let i = 1; i < rows; i++) {
    const y = sill + 0.11 + (head - sill - 0.22) * i / rows;
    if (i === rows / 2) band(x - 0.67, x + 0.67, y - 0.036, y + 0.036, 0.134, lintel, 0.068);
    else panel(x - 0.63, x + 0.63, y - 0.016, y + 0.016, lintel, 0.108);
  }
  band(x - 0.786, x + 0.786, sill - 0.088, sill, 0.138, lintel);
  for (let j = -8; j <= 8; j++) {
    const cut = pitch => rect(x + (j - 0.456) * pitch, x + (j + 0.456) * pitch, 0.049, 0.012);
    mass.loft(cut(0.09), cut(0.109), head, head + 0.302, j % 4 ? masonry[0] : masonry[2], { cap: true });
  }
}

function museumDoors(glass, { band, panel, point }, x) {
  band(x - 1.19, x + 1.19, 0.67, 3.74, 0.13, lintel);
  band(x - 1.12, x + 1.12, 0.68, 3.62, 0.144, bronze);
  band(x - 1.12, x + 1.12, 3.43, 3.62, 0.169, cornice);
  for (const side of [-1, 1]) {
    const u = x + side * 0.554, pull = x + side * 0.087;
    band(u - 0.54, u + 0.54, 0.696, 3.41, 0.174, awnings[0]);
    panel(u - 0.437, u + 0.437, 1.916, 3.237, FRONTAGE.stationBrick, 0.183);
    glass.panel(point(u - 0.402), point(u + 0.402), 1.957, 3.201, windows[2], 0.196, windows[3]);
    panel(u - 0.431, u + 0.431, 1.016, 1.79, FRONTAGE.stationBrick, 0.186);
    panel(u - 0.39, u + 0.39, 1.055, 1.746, FRONTAGE.paint[3], 0.194);
    band(pull - 0.047, pull + 0.047, 1.59, 2.042, 0.204, FRONTAGE.silver);
    for (const y of [1.648, 1.96]) band(pull - 0.018, pull + 0.018, y, y + 0.036, 0.289, bronze, 0.2);
    band(pull - 0.021, pull + 0.021, 1.646, 2.002, 0.3, FRONTAGE.silver, 0.264);
  }
}

// The Police and Fire-Rescue Museum has a full-width gallery below
// a five-bay facade. Set the ground floor back behind the column line.
export function rescueMuseum(mass, bricks, glass, { ring: r }) {
  const front = face(mass, r[1], r[2]);
  const { rect, length: w } = front;
  const mid = w / 2, eave = 8.34;
  const main = [r[1], r[2], r[3], r[4], r[5], r[6]];
  const porch = [front.point(0, -2.41), front.point(w, -2.41), ...main.slice(2)];
  mass.block(porch, { top: 4.65, tone: masonry[0] });
  mass.block(main, { base: 4.65, top: eave, tone: masonry[0], soffit: true });
  porch.forEach((a, i) => brickFace(bricks, a, porch[(i + 1) % porch.length], 4.65, masonry[0]));
  main.forEach((a, i) => brickFace(bricks, a, main[(i + 1) % main.length], eave, masonry[0], 4.65, { rise: 4.65 }));
  const projection = rect(mid - 3.83, mid + 3.83, 0.21, 0);
  mass.block(projection, { base: 4.65, top: eave, tone: masonry[0] });
  const centre = face(mass, projection[0], projection[1]);
  brickFace(bricks, projection[0], projection[1], eave, masonry[0], 4.65, { rise: 4.65 });
  const entry = face(mass, porch[0], porch[1]);
  for (let i = 0; i < 5; i++) {
    const t = mid + (i - 2) * 2.62;
    const outside = i === 0 || i === 4;
    museumSash(mass, glass, outside ? front : centre, outside ? t : t - mid + 3.83, true);
    if (i !== 2) museumSash(mass, glass, entry, t, false);
  }
  museumDoors(glass, entry, mid);
  museumPorch(mass, front, mid);
  museumSteps(mass, bricks, front, mid);
  around(mass, main, (f, i) => {
    f.band(-0.15, f.length + 0.15, eave - 0.31, eave, 0.34, lintel, -0.19);
    if (!i || i === 3) return;
    const start = i === 1 ? 2.41 : 0;
    if (i === 5) {
      for (const x of [1.36, 4.6, 8.7, 13.81]) bay(glass, f, x, 6.76, 1.02, i);
      bay(glass, f, 1.36, 1.36, 1.89, i);
      return;
    }
    const end = f.length;
    const count = Math.round((end - start) / 2.99);
    for (let j = 0; j < count; j++) {
      const x = start + (end - start) * (j + 0.5) / count;
      for (const y of [1.36, 5.59]) bay(glass, f, x, y, 1.89, i + j);
    }
  });
  mass.loft(rect(-0.36, w + 0.36, 0.36, -13.53), rect(3.85, w - 3.85, -6.43, -6.83),
    eave, 11.39, slate, { cap: true, soffit: true });
  mass.loft(rect(-0.35, 8.72, -11.32, -15.91), rect(2.84, 6.14, -9.8, -9.96),
    eave, 9.91, slate, { cap: true, soffit: true });
  pediment(mass, bricks, centre, 3.83, 4.05, eave, 2.72, 7.41, masonry[0]);

  dentils(centre, -0.31, 7.97, eave - 0.32, 0.458, 0.275);
  for (const [a, b] of [[0, mid - 3.83], [mid + 3.83, w]]) dentils(front, a, b, eave - 0.44, 0.289);

  // The west annex steps back from the portico, below the main hip.
  const wing = [r[9], r[0], r[7], r[8]];
  brickBlock(mass, bricks, wing, 4.29, masonry[2], 1);
  around(mass, wing, (f, i) => {
    if (i === 1) return;
    f.band(-0.1, f.length + 0.1, 4.02, 4.29, 0.31, lintel);
    const count = i === 3 ? 4 : 2;
    for (let j = 0; j < count; j++) bay(glass, f, (j + 0.5) * f.length / count, 1.18, 2.29, i + j);
  });
  mass.loft(rect(-5.65, 0.07, -1.43, -13.46), rect(-0.11, 0.07, -3.68, -11.42),
    4.29, 6.42, slate, { cap: true, soffit: true });
}
