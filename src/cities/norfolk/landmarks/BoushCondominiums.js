import { FRONTAGE } from '../materials.js';
import { brickPanel, roofSheets } from './parts.js';
import { bar } from './NorthTrim.js';
import { MEWS } from '../plan.js';
import { face, around, lights, brickFace, sash, balcony } from './StreetFront.js';

const { lintel, cornice, precast, masonry, bronze, slate, recess, roofs, patina, awnings, stone } = FRONTAGE;
const podium = 5.55, eaves = 12.95, sills = [6.23, 9.81, 13.39];
const setback = 1.72, endInset = 0.72;

// Run the cornice around the whole plan, with an open centre above
// the felt. The two ledges cast a shadow over the pale brick head.
function crown(mass, bricks, decks, outline, base, height) {
  around(mass, outline(0), ({ point, length }) => {
    brickFace(bricks, point(0), point(length), height - 0.65, masonry[3], base + 0.16, { rise: base });
  });
  mass.block(outline(0), { base, top: height - 0.31, tone: precast, roof: roofs[1] });
  mass.block(outline(0.14), { base, top: base + 0.16, tone: lintel, soffit: true });
  mass.loft(outline(0), outline(0.31), height - 0.65, height - 0.39, lintel);
  const inside = outline(-0.29).reverse();
  mass.block(outline(0.31), { base: height - 0.39, top: height - 0.12, tone: cornice,
    holes: [inside], edges: false });
  mass.block(outline(0.37), { base: height - 0.12, top: height, tone: slate,
    holes: [inside], soffit: true, edges: false });
  roofSheets(decks, outline(-0.24), height - 0.27, 0, 0.88);
}

// Run the standing seams square to each eave, cutting them on the
// hips of both the octagonal lantern and the smaller square bay.
function copperCap(mass, edge, peak, base, rise) {
  mass.block(edge, { base: base - .18, top: base, tone: slate, edges: false, soffit: true });
  const tip = edge.map(p => p.map((x, i) => peak[i] + .02 * (x - peak[i])));
  mass.loft(edge, tip, base, base + rise, patina, { cap: true });
  around(mass, edge, ({ point, rect, length }) => {
    const [x, z] = point(0), [u, v] = point(1);
    const mid = (peak[0] - x) * (u - x) + (peak[1] - z) * (v - z);
    const run = (peak[1] - z) * (u - x) - (peak[0] - x) * (v - z);
    const n = Math.ceil(length / .55);
    for (let j = 1; j < n; j++) {
      const t = j * length / n;
      const h = Math.min(1, t / mid, (length - t) / (length - mid));
      const rib = d => rect(t - .027, t + .027, .031 - d, -.035 - d);
      mass.loft(rib(0), rib(.98 * run * h), base + .045, base + rise * h + .045, slate);
    }
    const hip = t => rect(t * mid - .08, t * mid + .08, .09 - t * run, -.09 - t * run);
    mass.loft(hip(0), hip(.98), base + .06, base + rise + .06, slate, { cap: true });
  });
}

// Recess each bank of white sashes into the buff brick. The broad
// spandrel at the foot turns the corner above the shop glazing.
function lantern(mass, bricks, glass, ring) {
  const octagon = [...ring.slice(6, 12), [-278.1, 289.4], [-281.7, 292.9]];
  const outline = d => octagon.map(([x, z]) => [x + d * (x + 284) / 6, z + d * (z - 286.9) / 6]);
  mass.block(outline(-.33), { top: 16.08, tone: masonry[3] });
  mass.block(outline(.04), { base: 16.06, top: 17.46, tone: precast, edges: false });
  mass.block(outline(.12), { base: 16.92, top: 17.02, tone: cornice, edges: false });
  mass.loft(outline(.04), outline(.32), 17.46, 17.75, cornice);
  copperCap(mass, outline(.38), [-284, 286.9], 17.92, 2.12);
  around(mass, octagon, ({ length: w, point, band }, i) => {
    const brick = (l, r, base, top) => {
      band(l, r, base, top, 0, masonry[3], -.49);
      brickFace(bricks, point(l), point(r), top, masonry[3], base, { rise: base, offset: l });
    };
    if (i > 4) return brick(0, w, 0, 16.06);
    const l = .53, r = w - l, panes = 3;
    brick(0, l, 0, 16.06);
    brick(r, w, 0, 16.06);
    const inset = face(mass, point(l, -.24), point(r, -.24));
    const bank = (y, head, seed) => {
      band(l, r, y, head, -.25, lintel, -.49);
      lights(glass, inset, 0, r - l, y, head, panes, lintel, seed);
      for (let j = 0; j <= panes; j++) {
        const x = l + j * (r - l) / panes;
        band(x - 0.043, x + 0.043, y, head, -0.092, lintel, -0.25);
      }
      band(l, r, y + .71, y + .81, -.105, lintel, -.25);
    };
    let base = 0;
    for (const [k, y] of [.68, ...sills].entries()) {
      brick(l, r, base, y);
      const head = k ? y + 2.12 : 5.34;
      if (k) bank(y, head, i + k);
      else {
        bank(y, 3.12, i);
        band(l, r, 3.12, 3.76, -.09, lintel, -.49);
        for (const h of [3.12, 3.69]) band(l, r, h, h + 0.07, 0.015, precast, -0.11);
        bank(3.76, head, i + 1);
      }
      band(l - .06, r + .06, y - .12, y, .11, precast, -.24);
      base = head;
    }
    brick(l, r, base, 16.06);
  });
}

// The long Boush elevation is mostly flat-roofed. Tall brick piers
// separate the projecting white bays from open stacks of balconies.
// Close the wall behind the reveals, keeping the running bond aligned
// across the piers and the bands between floors.
function residentialFront(mass, bricks, glass, f, a, b, decks, kind) {
  const { band, point, rect } = f;
  const centre = (a + b) / 2;
  const bridge = kind === 'bridge', projecting = kind === 'oriel';
  const depth = projecting ? 0.31 : bridge ? 0.08 : -0.12;
  const height = projecting ? 18.08 : bridge ? 17.96 : 17.68;
  const outline = d => rect(a - d, b + d, depth + d, -11.74 - d);
  mass.block(rect(a === 0 ? endInset : a, b, -0.58, -11.74), { base: eaves, top: 16.52, tone: masonry[0] });
  crown(mass, bricks, decks, outline, 16.52, height);

  function pier(l, r, base = podium, top = 16.52) {
    if (r <= l) return;
    const tone = bridge ? precast : masonry[0];
    band(l, r, base, top, depth, tone, -0.6);
    if (!bridge) brickFace(bricks, point(l, depth), point(r, depth), top, tone, base, { offset: l, rise: base });
  }
  function pairedSashes(l, r) {
    const step = (r - l) / 2;
    const x = l + step / 2, y = x + step;
    pier(l, x - 0.53);
    opening(x - 0.53, x + 0.53, 1);
    pier(x + 0.53, y - 0.53);
    opening(y - 0.53, y + 0.53, 1);
    pier(y + 0.53, r);
  }
  // Inset ribbons of painted panels below the sash. The balcony doors
  // sit farther back, with the slab and its iron returns inside the piers.
  function opening(l, r, panes, gallery = false) {
    const back = gallery ? -0.52 : depth - 0.24;
    const wall = face(mass, point(l, back), point(r, back));
    const w = r - l;
    band(l, r, podium, 16.52, back, gallery ? slate : lintel, -0.61);
    for (const [k, y] of sills.entries()) {
      const sill = gallery ? y - 0.47 : y;
      lights(glass, wall, 0.06, w - 0.06, sill, y + 2.3, panes, lintel, k + panes);
      wall.band(0.05, w - 0.05, y + (gallery ? 1.66 : 0.72), y + (gallery ? 1.76 : 0.82), 0.12, lintel);
      if (gallery) {
        balcony(wall, w / 2, w - 0.18, sill, 1.35);
      } else {
        wall.band(0, w, sill - 0.12, sill, 0.29, lintel);
        if (!bridge) wall.panel(0, w, y - 0.63, y - 0.59, cornice, 0.04);
      }
    }
  }
  if (projecting) {
    const bay = rect(centre - 2.28, centre + 2.28, 1.39, 0.25);
    band(centre - 2.28, centre + 2.28, podium, 16.52, 0.26, lintel, -0.61);
    mass.block(bay, { base: podium - 0.25, top: 17.53, tone: lintel, soffit: true, edges: false });
    band(centre - 2.42, centre + 2.42, 17.53, 17.76, 1.56, precast, 0.22);
    band(centre - 2.48, centre + 2.48, 17.76, 17.87, 1.62, slate, 0.22);
    around(mass, bay, (side, i) => {
      if (i === 2) return;
      const end = side.length;
      for (const [k, y] of sills.entries()) {
        lights(glass, side, 0.15, end - 0.15, y - 0.24, y + 2.35, i ? 1 : 4, lintel, k + i);
        side.band(0.15, end - 0.15, y + 0.55, y + 0.66, 0.13, lintel);
        side.band(0, end, y - 0.4, y - 0.24, 0.14, precast);
        side.band(0, end, y + 2.35, y + 2.51, 0.11, lintel);
      }
    });
    pairedSashes(a, centre - 2.28);
    pairedSashes(centre + 2.28, b);
  } else {
    const w = bridge ? 3.91 : 3.54;
    const left = a + 0.53, right = b - 0.53;
    pier(a, left);
    opening(left, left + w, 3, !bridge);
    if (bridge) pier(left + w, right - w);
    else pairedSashes(left + w, right - w);
    opening(right - w, right, 3, !bridge);
    pier(right, b);
    if (bridge) {
      band(centre - 0.58, centre + 0.58, podium, 16.52, depth + 0.15, lintel, depth);
    }
  }
}

// The end of the block faces College Place. Stop all three backing
// walls on the same line behind the window reveals. The short tail
// beyond the attic meets the lower roof next door at an angle.
function collegeReturn(mass, bricks, glass, f, corner) {
  const end = face(mass, f.point(0, -11.74), f.point(0));
  const { point, band, rect, length: w } = end;
  const tail = face(mass, corner, point(0));
  for (const [base, top, tone] of [[0, podium, masonry[3]], [podium, eaves, masonry[0]]]) {
    brickFace(bricks, corner, point(0), top, tone, base, { scale: base ? 1 : 3, rise: base });
  }
  tail.band(0, tail.length, podium - 0.16, podium + 0.19, 0.19, precast);
  tail.band(0, tail.length, eaves - 0.17, eaves + 0.19, 0.25, lintel, -0.26);

  // Each pier returns into the shaded window stack. Keep the buff
  // base flush with the stoops, inside the edge of the public walk.
  const pier = (l, r, base, top, tone) => {
    band(l, r, base, top, 0, tone, -endInset);
    const [a, b, c, d] = rect(l, r, 0, -endInset);
    for (const [u, v, offset] of [[a, b, l], [b, c, r], [d, a, l - endInset]]) {
      brickFace(bricks, u, v, top, tone, base, { offset, rise: base, scale: base ? 1 : 3 });
    }
  };
  const centre = w / 2;
  const bays = [[0.78, 3.12], [centre - 1.72, centre + 1.72], [w - 3.12, w - 0.78]];
  // The side of the first stoop already closes the last stretch.
  const jamb = w - setback;
  brickFace(bricks, point(jamb), point(w), podium, masonry[3], 0, { offset: jamb, scale: 3 });
  for (let j = 0; j <= bays.length; j++) {
    const a = j ? bays[j - 1][1] : 0, b = j < bays.length ? bays[j][0] : w;
    if (j === bays.length) pier(jamb - 0.31, jamb, 0, podium, masonry[3]);
    else pier(a, b, 0, podium, masonry[3]);
    pier(a, b, podium, 16.52, masonry[0]);
  }
  band(0, w, podium - 0.16, podium + 0.19, 0.19, precast, -endInset);
  band(0, jamb, 0, 0.45, 0, cornice, -endInset);
  for (const [j, [a, b]] of bays.entries()) {
    const r = Math.min(b, jamb - 0.31);
    const wall = face(mass, point(a, -0.51), point(r, -0.51));
    const n = Math.round(wall.length / 1.1);
    band(a, r, 0.45, podium - 0.16, -0.51, stone, -endInset);
    lights(glass, wall, 0.08, wall.length - 0.08, 0.94, 4.79, n, lintel, j);
    wall.band(0, wall.length, 3.49, 3.64, 0.14, lintel);
    band(a, r, 0.79, 0.94, 0, precast, -0.52);
    if (j === 1) continue;
    band(a, b, podium, 16.52, -0.42, masonry[0], -endInset);
    brickFace(bricks, point(a, -0.42), point(b, -0.42), 16.52, masonry[0], podium,
      { offset: a, rise: podium });
    for (const [k, y] of sills.entries()) {
      sash(glass, end, (a + b) / 2, b - a - 0.25, y, y + 2.29, j + k, -0.42);
      band(a, b, y - 0.15, y, 0.08, precast, -0.43);
    }
  }

  // A three-sided bay picks up the white window walls on Boush.
  // Its folded metal roof rises through the flat parapet behind it.
  const bay = rect(centre - 1.83, centre + 1.83, 1.06, -endInset);
  mass.block(bay, { base: podium, top: 17.32, tone: lintel, soffit: true });
  around(mass, bay, (wall, i) => {
    if (i === 2) return;
    const a = i === 3 ? endInset + 0.1 : 0.14;
    const b = wall.length - (i === 1 ? endInset + 0.1 : 0.14);
    for (const [k, y] of sills.entries()) {
      lights(glass, wall, a, b, y - 0.2, y + 2.35, i ? 1 : 4, lintel, k + i);
      wall.band(a, b, y + 0.54, y + 0.65, 0.12, lintel);
      wall.band(a - 0.14, b + 0.14, y - 0.36, y - 0.2, 0.16, precast);
    }
  });
  const hood = rect(centre - 2.06, centre + 2.06, 1.36, -2.76);
  mass.loft(bay, hood, 17.32, 17.61, precast, { soffit: true });
  copperCap(mass, hood, point(centre, -0.7), 17.79, 1.48);
}

function mansard(mass, bricks, glass, f, a, b, decks, depth = 11.74) {
  const { band, point } = f;
  const n = Math.round((b - a) / 5.4);
  const brick = (l, r, y, head) => {
    band(l, r, y, head, 0, masonry[0], -0.53);
    brickFace(bricks, point(l), point(r), head, masonry[0], y, { rise: y, offset: l });
  };
  for (let j = 0; j < n; j++) {
    const pitch = (b - a) / n, x = a + (j + 0.5) * pitch;
    const l = x - 1.175, r = x + 1.175;
    brick(x - pitch / 2, l, podium, eaves);
    brick(r, x + pitch / 2, podium, eaves);
    let base = podium;
    for (const y of sills.slice(0, 2)) {
      brick(l, r, base, y);
      base = y + 2.23;
      band(l, r, y, base, -0.25, lintel, -0.58);
      sash(glass, f, x, 2.35, y, base, j + 2, -0.25);
      band(l - 0.07, r + 0.07, y - 0.14, y, 0.12, precast, -0.31);
    }
    brick(l, r, base, eaves);
  }
  band(a, b, eaves - 0.49, eaves - 0.39, 0.14, cornice);
  mass.loft(f.rect(a, b, 0.14, -0.03), f.rect(a, b, 0.43, -0.03), eaves - 0.39, eaves - 0.24, lintel);
  copperRoof(mass, glass, decks, f, a, b, depth, n);
}

// The copper roof turns from Boush onto the garage wing. Both slopes
// share the same eave line and paired lights under projecting gables.
export function copperRoof(mass, glass, decks, f, a, b, depth, n) {
  const { band, point, rect } = f;
  const top = 16.89, pitch = 1.83;
  mass.loft(rect(a, b, 0.48, -pitch), rect(a, b, -pitch + 0.1, -pitch), eaves, top, patina, { cap: true });
  const attic = rect(a, b, -pitch, -depth);
  mass.block(attic, { base: eaves, top, tone: masonry[0], roof: roofs[1] });
  roofSheets(decks, attic, top + 0.036, 0, 0.97);
  band(a, b, top, top + 0.15, -pitch + 0.22, slate, -pitch - 0.14);
  band(a, b, eaves - 0.24, eaves, 0.56, lintel, -0.1);
  // Standing seams climb with the roof, interrupted at each window.
  const width = (b - a) / n;
  for (let j = 0; j < n; j++) {
    const x = a + (j + 0.5) * width;
    for (const sign of [-1, 1]) {
      const count = Math.max(1, Math.round((width / 2 - 1.27) / 0.53));
      for (let k = 0; k < count; k++) {
        const t = x + sign * (width / 2 - (k + 0.5) * (width / 2 - 1.27) / count);
        const seam = d => rect(t - 0.025, t + 0.025, d + 0.081, d - 0.01);
        mass.loft(seam(0.48), seam(-pitch + 0.1), eaves, top, slate);
      }
    }
    band(x - 1.24, x + 1.24, eaves, 15.71, 0.39, patina, -pitch);
    const window = face(mass, point(x - 1.08, 0.39), point(x + 1.08, 0.39));
    lights(glass, window, 0, 2.16, 13.22, 15.55, 2, lintel, j);
    window.band(0, 2.16, 14.06, 14.17, 0.16, lintel);
    window.band(-0.08, 2.24, 13.09, 13.22, 0.19, lintel);
    const ridge = r => rect(x - r, x + r, 0.51, -pitch);
    mass.loft(ridge(1.25), ridge(0.04), 15.71, 16.77, lintel, { cap: true });
    for (const sign of [-1, 1]) {
      const fold = u => rect(x + sign * u - 0.085, x + sign * u + 0.085, 0.73, -pitch - 0.04);
      mass.loft(fold(1.46), fold(0), 15.62, 16.94, patina, { cap: true, soffit: true });
    }
  }
}

// A segmental head, open all the way through at Madison Mews and
// shallow at the pedestrian vestibule beside the corner tower.
function arch(mass, f, a, b, spring, crown, back) {
  const mid = (a + b) / 2, half = (b - a) / 2;
  for (const side of [-1, 1]) {
    const course = angle => {
      const edge = mid + side * half * Math.cos(angle);
      const outer = mid + side * (half + 0.025);
      return f.rect(Math.min(edge, outer), Math.max(edge, outer), 0.125, back);
    };
    const height = angle => spring + (crown - spring) * Math.sin(angle);
    const step = Math.PI / 24;
    for (let j = 0; j < 12; j++) {
      const u = j * step, v = (j + 1) * step;
      mass.loft(course(u), course(v), height(u), height(v), precast);
    }
  }
  f.band(a, b, crown, podium, 0.13, precast, back);
}

// Five stone treads climb into the recess. The open side of each
// small stoop gets a rake rail, the wider entrance has a pair.
// Measure every post from the nosing so none lands on the walk.
function flight(mass, { band, rect }, l, r, rails) {
  const rise = 0.18, run = 0.27, foot = -0.055;
  for (let i = 0; i < 5; i++) {
    const d = foot - i * run, y = (i + 1) * rise;
    band(l, r, i * rise, y, d, FRONTAGE.roofs[1], -setback);
    band(l, r, y - 0.035, y, d + 0.022, FRONTAGE.silver, d);
  }
  for (const x of rails) {
    const post = (d, w) => rect(x - w, x + w, d + w, d - w);
    const start = foot - 0.06, end = start - 4 * run;
    for (const h of [0.3, 1.05]) {
      const w = h > 1 ? 0.032 : 0.019;
      mass.loft(post(start, w), post(end, w), h, h + 4 * rise, FRONTAGE.tires, { cap: true, soffit: true });
    }
    for (let i = 0; i <= 8; i++) {
      const d = start - i * run / 2, y = rise * i / 2;
      const endPost = i === 0 || i === 8, w = endPost ? 0.03 : 0.013;
      band(x - w, x + w, y + (endPost ? 0.16 : 0.3), y + 1.06, d + w, FRONTAGE.tires, d - w);
    }
  }
}

// Cut the buff brick skin to the same chords as the vault. Align the
// bond across the cuts, including the two short shoulders at the crown.
function archFace(bricks, f, centre, radius, spring) {
  const count = 24;
  const edge = i => {
    const a = Math.PI * i / count;
    return [centre + radius * Math.cos(a), spring + radius * Math.sin(a)];
  };
  for (let i = 0; i < count; i++) {
    const [r, right] = edge(i), [l, left] = edge(i + 1);
    const g = brickPanel(r - l, podium, masonry[3], { offset: -r });
    const { position, uv } = g.attributes;
    const topV = uv.getY(0);
    for (let j = 0; j < position.count; j++) {
      const x = position.getX(j) < 0 ? r : l;
      const y = position.getY(j) > 0 ? podium : x === r ? right : left;
      const [u, v] = f.point(x, 0.147);
      position.setXYZ(j, u, y, v);
      uv.setY(j, topV * y / podium);
    }
    g.computeVertexNormals();
    bricks.add(g);
  }
}

// The entry beside the corner drum has a white barrel soffit and a
// warm half-round light above a separate rectangular transom. Seat
// both in the existing recess, leaving the Mews drive independent.
function vestibule(mass, bricks, glass, f, gate) {
  const left = gate + 0.68, right = gate + 3.62;
  const { point } = f;
  const spring = 3.78, radius = (right - left) / 2;
  arch(mass, f, left, right, spring, spring + radius, -setback);
  archFace(bricks, f, left + radius, radius, spring);
  // Pale mortar joints radiate across the outer course of the arch.
  for (let i = 1; i < 40; i++) {
    const a = i * Math.PI / 40;
    const at = r => [left + radius + r * Math.cos(a), spring + r * Math.sin(a)];
    bar(mass, f, ...at(radius), ...at(radius + 0.23), 0.017, 0.158, precast);
  }
  for (const x of [gate, right]) {
    f.band(x, x + 0.68, 0, podium, 0.13, masonry[3], -setback);
    brickFace(bricks, point(x, 0.13), point(x + 0.68, 0.13), podium, masonry[3], 0, { offset: x });
    const a = x === gate ? point(left, 0.13) : point(right, -setback);
    const b = x === gate ? point(left, -setback) : point(right, 0.13);
    brickFace(bricks, a, b, spring, masonry[3], 0, { scale: 1 });
    for (const y of [0.81, 1.62, 2.43, 3.24, 4.05, 4.86]) {
      f.band(x - 0.016, x + 0.696, y - 0.045, y, 0.158, masonry[2], -setback);
    }
  }
  flight(mass, f, left, right, [left + 0.09, right - 0.09]);
  const entry = face(mass, point(left, -setback), point(right, -setback));
  const { band, panel, length: w } = entry;
  band(0, w, 0.9, spring, 0.046, lintel);
  panel(0.08, w - 0.08, 3.08, 3.43, FRONTAGE.shop, 0.067, precast);
  for (const sign of [-1, 1]) {
    const door = radius + sign * 0.49, side = radius + sign * 1.21;
    band(door - 0.48, door + 0.48, 0.91, 3.03, 0.104, lintel);
    glass.panel(entry.point(door - 0.316), entry.point(door + 0.316), 1.19, 2.88, recess, 0.13, FRONTAGE.shop);
    panel(side - 0.17, side + 0.17, 1.11, 3.43, bronze, 0.07, FRONTAGE.shop);
    for (const y of [1.69, 3.01]) band(side - 0.18, side + 0.18, y, y + 0.065, 0.098, lintel);
    const pull = radius + sign * 0.116;
    for (const y of [1.74, 2.04]) band(pull - 0.02, pull + 0.02, y, y + 0.04, 0.2, bronze, 0.1);
    band(pull - 0.021, pull + 0.021, 1.74, 2.08, 0.225, bronze, 0.19);
  }
  // Nest the two arched glazing bars and warm panes on a common
  // centre. Horizontal cuts keep the trim continuous at the crown.
  for (const [r, depth, tone] of [[radius, 0.07, lintel], [radius - 0.08, 0.084, FRONTAGE.wainwrightBrick],
    [1.01, 0.1, lintel], [0.93, 0.113, FRONTAGE.wainwrightBrick]]) {
    const cut = angle => {
      const half = Math.max(0.002, r * Math.cos(angle));
      return entry.rect(radius - half, radius + half, depth, 0.01);
    };
    for (let i = 0; i < 14; i++) {
      const a = i * Math.PI / 28, b = (i + 1) * Math.PI / 28;
      mass.loft(cut(a), cut(b), spring + r * Math.sin(a), spring + r * Math.sin(b), tone);
    }
  }
  band(0, w, spring - 0.07, spring + 0.045, 0.156, lintel);
  for (let i = 1; i < 4; i++) {
    const a = i * Math.PI / 4, r = radius - 0.04;
    bar(mass, entry, radius, spring, radius + r * Math.cos(a), spring + r * Math.sin(a), 0.074, 0.15, lintel);
  }
}

// The buff brick is scored in broad courses. Wrap the reveal at
// each pier, stopping at the window box or the back of the stoop.
function arcadePier(bricks, f, l, r, left, right) {
  const face = 0.055;
  f.band(l, r, 0, 4.87, face, stone, -setback);
  const skins = [[f.point(l, face), f.point(r, face), l]];
  if (left) skins.push([f.point(l, left), f.point(l, face), l + left - face]);
  if (right) skins.push([f.point(r, face), f.point(r, right), r]);
  for (const [p, q, offset] of skins) {
    brickFace(bricks, p, q, 4.87, masonry[3], 0, { offset });
  }
  for (let y = 0.81; y < 4.87; y += 0.81) {
    f.band(l - 0.014, r + 0.014, y - 0.045, y, face + 0.032, masonry[2], -setback);
  }
}

// A painted two-light bay stands forward of the deep entry. Set the
// fixed heads and moving sashes behind the stiles, above a brick base.
function windowBox(mass, bricks, glass, f, l, r, seed) {
  const depth = -0.59, front = -0.37, mid = (l + r) / 2;
  const a = l + 0.48, b = r - 0.48;
  const { band, point } = f;
  band(l, r, 0, 0.74, front, masonry[3], -setback);
  brickFace(bricks, point(l, front), point(r, front), 0.74, masonry[3], 0, { offset: l });
  band(a, b, 0.74, 4.87, depth, recess, -setback);
  for (const [u, v] of [[l, a], [b, r]]) {
    band(u, v, 0.74, 4.87, front, lintel, -setback);
    band(u + 0.052, v - 0.052, 0.83, 4.87, front + 0.027, precast, front);
  }
  const window = face(mass, point(a, depth), point(b, depth));
  for (const [y, head] of [[1.09, 3.32], [3.69, 4.83]]) {
    lights(glass, window, 0, b - a, y, head, 2, lintel, seed);
    band(mid - 0.046, mid + 0.046, y, head, front - 0.035, lintel, depth);
  }
  for (const y of [1.91, 2.72]) band(a, b, y, y + 0.073, front - 0.069, lintel, depth);
  band(a, b, 0.74, 1.09, front, lintel, depth);
  band(l, r, 0.71, 0.81, front + 0.082, precast, depth);
  band(a - 0.035, b + 0.035, 1.015, 1.09, front + 0.057, lintel, depth);
  band(a, b, 3.32, 3.69, front, lintel, depth);
}

function stoopDoor(mass, glass, f, x, left, seed) {
  const door = face(mass, f.point(x - 0.73, -setback), f.point(x + 0.73, -setback));
  const { band } = door;
  band(0, 1.46, 0.9, 4.87, 0.04, precast);
  band(0.105, 1.355, 0.9, 3.23, 0.11, lintel);
  band(0.175, 1.285, 0.91, 3.15, 0.147, recess);
  band(0.2, 1.26, 0.93, 3.13, 0.18, awnings[0]);
  const pane = face(mass, door.point(0.35, 0.18), door.point(1.11, 0.18));
  lights(glass, pane, 0, pane.length, 1.26, 2.94, 1, bronze, seed);
  band(0.345, 1.115, 1.22, 1.26, 0.26, bronze, 0.18);
  const latch = left ? 0.271 : 1.189;
  band(latch - 0.038, latch + 0.038, 1.83, 2, 0.217, bronze, 0.18);
  band(latch - 0.082, latch + 0.082, 1.88, 1.92, 0.275, FRONTAGE.silver, 0.212);
  band(0.12, 1.34, 0.9, 0.94, 0.29, cornice);
  flight(mass, f, x - 0.73, x + 0.73, [x + (left ? 0.64 : -0.64)]);
}

// Pair the stoops about a single rusticated pier. Carry the fabric
// down over a thin steel edge and leave the soffit open above the steps.
function stoops(mass, bricks, glass, f, a, b) {
  const { band, rect, point } = f;
  const count = Math.round((b - a) / 6), pitch = (b - a) / count;
  const jamb = 0.67;
  band(a, b, 4.87, podium, 0.055, stone, -setback);
  brickFace(bricks, point(a, 0.055), point(b, 0.055), podium, masonry[3], 4.87, { offset: a, rise: 4.87 });
  band(a, b, 4.87, 4.98, 0.089, stone, -setback);
  band(a, b, podium - 0.24, podium - 0.2, 0.087, masonry[2]);
  for (let j = 0; j <= count; j++) {
    const x = a + j * pitch, left = j % 2 === 0;
    const depth = left ? -setback : -0.37;
    arcadePier(bricks, f, Math.max(a, x - jamb), Math.min(b, x + jamb),
      j ? depth : null, j < count ? depth : null);
    if (j === count) break;
    const l = x + jamb, r = x + pitch - jamb;
    const door = left ? l + 0.73 : r - 0.73;
    windowBox(mass, bricks, glass, f, left ? l + 1.46 : l, left ? r : r - 1.46, j);
    stoopDoor(mass, glass, f, door, left, j);
    mass.loft(rect(l, r, 0.34, 0.29), rect(l, r, -0.37, -0.42),
      3.45, 3.71, awnings[0], { cap: true, soffit: true });
    band(l, r, 3.31, 3.45, 0.34, awnings[0], 0.28);
    band(l, r, 3.29, 3.35, 0.28, bronze, 0.21);
    for (const t of [l + 0.055, r - 0.055, door + (left ? 0.69 : -0.69)]) {
      band(t - 0.025, t + 0.025, 3.29, 3.35, 0.28, bronze, -setback);
    }
    band(door - 0.73, door + 0.73, 3.65, 3.71, -0.4, awnings[0], -setback);
  }
}

// Only the entrance projects to the walk here. The red brick turns
// back to a pair of dormers above the tall glass beside the lantern.
function entranceTerrace(mass, bricks, glass, decks, ring, f, gate, link, rear) {
  const { length: end, point, band } = f;
  const cheek = face(mass, ring[4], ring[5]);
  const side = face(mass, point(gate, 0.31), rear.point(0));
  brickFace(bricks, side.point(0), side.point(side.length), 16.52, masonry[0], podium, { rise: podium });
  side.band(0, side.length, podium, 16.52, 0, masonry[0], -0.17);
  mansard(mass, bricks, glass, rear, 0, rear.length, decks, 7.72);

  const floor = podium + 0.12;
  band(gate, end, podium, floor, 0.17, precast, -4.12);
  roofSheets(decks, f.rect(gate, end, 0, -4), floor + 0.02, 0);
  cheek.band(0, cheek.length, podium, floor + 0.97, 0.09, stone, -0.32);
  brickFace(bricks, cheek.point(0, 0.09), cheek.point(cheek.length, 0.09),
    floor + 0.97, masonry[3], podium, { rise: podium });
  cheek.band(0, cheek.length, floor + 0.97, floor + 1.09, 0.15, cornice, -0.39);
  for (const x of [gate, end - 0.68]) {
    band(x, x + 0.68, floor, floor + 1.06, 0.13, stone, -0.54);
    brickFace(bricks, point(x, 0.13), point(x + 0.68, 0.13), floor + 1.06, masonry[3], floor, { rise: floor });
    band(x - 0.065, x + 0.745, floor + 1.06, floor + 1.18, 0.21, cornice, -0.62);
  }
  const l = gate + 0.68, r = end - 0.68;
  band(l, r, floor, floor + 0.17, 0.19, cornice, -0.42);
  for (const y of [0.24, 0.98]) band(l, r, floor + y, floor + y + 0.06, 0.07, slate, -0.04);
  for (let i = 1; i < 18; i++) {
    const u = l + i * (r - l) / 18;
    band(u - 0.018, u + 0.018, floor + 0.17, floor + 0.98, 0.036, slate, -0.003);
  }

  // The lobby side lights sit behind the brick reveal, on the same
  // stone sill and meeting rails as the octagonal corner windows.
  const w = link.length;
  for (const x of [0, w - 0.43]) {
    link.band(x, x + 0.43, 0, podium, 0, masonry[3], -0.55);
    brickFace(bricks, link.point(x), link.point(x + 0.43), podium, masonry[3], 0, { offset: x });
  }
  link.band(0.43, w - 0.43, 0, 0.69, 0, masonry[3], -0.54);
  brickFace(bricks, link.point(0.43), link.point(w - 0.43), 0.69, masonry[3]);
  link.band(0.35, w - 0.35, 0.69, 0.81, 0.11, precast, -0.54);
  link.band(0, w, 5.01, podium, 0.18, precast, -0.54);
  const inset = face(mass, link.point(0, -0.31), link.point(w, -0.31));
  lights(glass, inset, 0.43, w - 0.43, 0.81, 5.01, 3, lintel, 3);
  for (const y of [1.65, 3.18, 3.65]) inset.band(0.43, w - 0.43, y, y + 0.1, 0.15, lintel);
}

export function condominiums(mass, bricks, { ring }, glass, decks) {
  // Work north along Boush. Split the podium around the mapped drive,
  // then carry the residential floors continuously over the opening.
  const f = face(mass, ring[1], ring[4]);
  const { point, band, length } = f;
  const station = z => length * (ring[1][1] - z) / (ring[1][1] - ring[4][1]);
  const a = station(MEWS.south), b = station(MEWS.north);
  const end = [ring[0], point(0, -11.74), point(endInset, -11.74)];
  const south = [...end, point(endInset, -setback), point(a, -setback), [-275.69, MEWS.south], ring[17]];
  const gate = length - 4.3;
  const link = face(mass, ring[5], ring[6]);
  const north = [point(b, -setback), point(length, -setback), link.point(0, -0.52),
    link.point(link.length, -0.52), ...ring.slice(11, 16), [-276.31, MEWS.north]];
  for (const base of [north, south]) mass.block(base, { top: podium, tone: stone });
  // The dormer pair is on the recessed link to the lantern. Keep
  // the open terrace over the arch clear of the residential shell.
  const rear = face(mass, point(gate, -4), ring[6]);
  const upper = [...end, point(endInset, -0.58), point(gate, -0.58),
    rear.point(0, -0.52), rear.point(rear.length, -0.52), ...ring.slice(11)];
  mass.block(upper, { base: podium, top: eaves, tone: masonry[0], roof: roofs[1], soffit: true });
  lantern(mass, bricks, glass, ring);
  collegeReturn(mass, bricks, glass, f, ring[0]);

  stoops(mass, bricks, glass, f, 0, a - 1);
  stoops(mass, bricks, glass, f, b + 1, gate);
  for (const [l, r] of [[a - 1, a], [b, b + 1]]) {
    band(l, r, 0, podium, 0.13, precast, -setback);
  }
  arch(mass, f, a, b, 3.87, 5.27, -14);
  vestibule(mass, bricks, glass, f, gate);
  for (const d of [-1.6, -5.2, -8.8, -12.4]) band(a + 2.9, b - 2.9, 5.04, 5.31, d, lintel, d - 0.21);
  band(0, gate, podium, podium + 0.19, 0.31, precast, -0.12);

  // Tie the attic rooms together with the continuous court elevation.
  const court = face(mass, point(length - 0.26, -11.74), point(0.32, -11.74));
  brickFace(bricks, court.point(0), court.point(court.length), 16.27, masonry[0], eaves);
  for (let x = 2.7; x < court.length - 1; x += 5.4) sash(glass, court, x, 1.94, 13.47, 15.7, 2);
  court.band(0, court.length, 16.28, 16.52, 0.24, precast, -0.43);
  // Break the long roof at the paired dormers before the entrance.
  let start = 0;
  for (const [end, kind] of [[12.9, 'oriel'], [25, 'gallery'], [a - 1, 'oriel'],
    [b + 1, 'bridge'], [61, 'gallery'], [75, 'oriel'], [85, 'copper'],
    [97.4, 'gallery'], [106.7, 'copper'], [gate, 'oriel']]) {
    if (kind === 'copper') {
      mansard(mass, bricks, glass, f, start, end, decks);
    } else {
      residentialFront(mass, bricks, glass, f, start, end, decks, kind);
    }
    start = end;
  }
  entranceTerrace(mass, bricks, glass, decks, ring, f, gate, link, rear);

  // Carry the buff courses into the passage. Keep its wall faces
  // behind the granite kerbs on both sides of the covered walks.
  for (const [p, q] of [[point(a, -setback), [-275.69, MEWS.south]],
    [[-276.31, MEWS.north], point(b, -setback)]]) {
    brickFace(bricks, p, q, 3.87, masonry[3], 0, { scale: 3 });
    const side = face(mass, p, q);
    side.band(0, side.length, 0, 0.44, 0.08, cornice);
    side.band(0, side.length, 3.63, 3.86, 0.09, lintel);
  }
  // The low hall shares the south court wall up to its roof.
  around(mass, ring, (wall, i) => {
    if (![4, 12, 15, 16, 17].includes(i)) return;
    const w = wall.length, n = Math.max(1, Math.round(w / 4.6));
    if (i === 4) {
      brickFace(bricks, wall.point(0), wall.point(w), podium, masonry[3], 0);
      wall.band(0, w, 0, 0.44, 0.11, cornice);
      wall.band(0, w, podium - 0.13, podium + 0.19, 0.19, precast);
      return;
    }
    brickFace(bricks, wall.point(0), wall.point(w), eaves, masonry[0], podium, { rise: podium });
    wall.band(0, w, eaves - 0.17, eaves + 0.19, 0.25, lintel, -0.26);
    for (let j = 0; j < n; j++) {
      const x = (j + 0.5) * w / n;
      for (const y of sills.slice(0, 2)) {
        if (i === 17 && y === sills[0]) continue;
        sash(glass, wall, x, 2.12, y, y + 2.29, j + i);
      }
      if (i === 12) {
        sash(glass, wall, x, 2.34, 1.23, 4.32, j);
        wall.band(x - 1.29, x + 1.29, 1.09, 1.23, 0.18, precast);
      }
    }
  });
}
