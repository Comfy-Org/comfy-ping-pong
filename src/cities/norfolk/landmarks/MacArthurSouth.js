import { FRONTAGE } from '../materials.js';
import { brickPanel } from './parts.js';
import { arch, deckLevel, glassBlocks, pediment, rampCuts } from './MacArthur.js';
import { around, brickFace, canopy, face, lights } from './StreetFront.js';
import { doors } from './NorthTrim.js';

const { masonry, roofs, precast, lintel, cornice, bronze, slate, silver, recess, tires, patina } = FRONTAGE;

// The west aisle follows City Hall, the east aisle follows the mall.
// Leave the two ends of each ramp clear and turn the formed panels
// and parking stripes with the aisle rather than the world axes.
function stalls(f, formwork, top, start, count, depths) {
  const pitch = 2.72, length = pitch * count;
  const [a, b] = f.point(0), [c, e] = f.point(1);
  for (const d of depths) {
    const [x, z] = f.point(start + length / 2, -d - 2.52);
    const mat = brickPanel(length, 5.04, silver, { scale: 6.2, offset: start, rise: d });
    formwork.add(mat.rotateX(-Math.PI / 2), x, top + 0.025, z, Math.atan2(b - e, c - a));
    for (let i = 0; i <= count; i++) {
      const t = start + pitch * i;
      f.band(t, t + 0.12, top, top + 0.052, -d, lintel, -d - 4.94);
    }
  }
}

// At Bank the brick gable straddles the drive. The two wings step
// in above the stone arch. Keep the passage open back to the ramp.
function bankGate(mass, bricks, glass, f, deck) {
  const { point, length: w, band, panel, rect } = f;
  const x = 7.6, peak = deck + 2.36;
  passage(mass, face(mass, point(x - 4.5), point(x + 4.5)), 10);
  const plan = [point(0), point(w), point(w - 3.48, -10), point(0, -10)];
  mass.block(plan, { base: 4.62, top: deck + 0.65, tone: cornice, roof: roofs[0], edges: false });
  for (const [l, r] of [[0, x - 4.5], [x + 4.5, w]]) {
    const depth = l ? 3.48 : 0;
    mass.block([point(l), point(r), point(r - depth, -10), point(l, -10)],
      { top: 4.62, tone: precast, edges: false });
    const door = (l + r) / 2;
    lights(glass, f, door - 0.98, door + 0.98, 0.03, 3.12, 2, bronze);
    band(door - 1.08, door + 1.08, 3.12, 3.56, 0.32, bronze);
  }
  band(0, w, 4.6, 5.37, 0.45, lintel);
  band(0, w, 5.37, 5.55, 0.56, cornice);
  for (const side of [-1, 1]) {
    const a = x + side * 5.34;
    const shoulder = width => rect(a - width, a + width, 0.33, -0.14);
    mass.loft(shoulder(1.94), shoulder(1.13), 5.55, 10.52, masonry[0], { cap: true });
  }
  const half = 5.66;
  const head = rect(x - half, x + half, 0.42, -8.65);
  mass.block(head, { base: 5.55, top: peak, tone: masonry[0], edges: false });
  around(mass, head, (wall, i) => brickFace(bricks, wall.point(0), wall.point(wall.length),
    peak, masonry[0], i ? deck + 0.65 : 5.55));
  band(x - 3.32, x + 3.32, 5.55, peak - 0.5, 0.53, lintel);
  glassBlocks(f, x, 3.04, 9.18, peak - 0.93, 0.67);
  panel(x - 3.04, x + 3.04, 5.92, 8.88, precast, 0.56, lintel);
  pediment(mass, f, x, half + 0.29, peak, 0.89, -8.94, 0.46);
  // Dark metal behind the stone rake.
  mass.loft(rect(x - 6.08, x + 6.08, 0.19, -9.16), rect(x - 0.09, x + 0.09, 0.19, -9.16),
    peak + 0.34, peak + 3.15, slate, { cap: true });
}

// The long pavilion at Court is a gable facing the street with a
// hip at the deck end. The return walls rise above both terraces.
function courtTower(mass, bricks, glass, f, deck, high) {
  const { length: w, band, rect } = f;
  const x = w / 2, depth = 17.2, half = 3.37;
  const shell = rect(0, w, 0, -depth);
  mass.block(shell, { top: high, tone: masonry[0], edges: false });
  around(mass, shell, (wall, i) => {
    const n = wall.length;
    brickFace(bricks, wall.point(0), wall.point(n), high, masonry[0], i === 2 ? deck : 0);
    wall.band(0, n, high - 0.78, high - 0.46, 0.27, precast);
    wall.band(0, n, high - 0.46, high, 0.54, lintel);
    if (i === 2) lights(glass, wall, x - 1.47, x + 1.47, deck, deck + 2.82, 2, bronze);
  });
  // A pair of recessed openings in the brick piers flank the lobby.
  for (const side of [-1, 1]) {
    const t = x + side * (x + half) / 2;
    for (const y of [6.06, 10.17, 14.28]) {
      band(t - 0.79, t + 0.79, y, y + 0.17, 0.23, precast);
      f.panel(t - 0.67, t + 0.67, y + 0.17, y + 2.52, bronze, 0.06, masonry[2]);
    }
  }
  band(x - half - 0.29, x + half + 0.29, 4.56, high - 0.45, 0.18, lintel);
  glassBlocks(f, x, half, 10.52, high - 0.94, 0.31);
  f.panel(x - half, x + half, 5.32, 10.23, precast, 0.22, lintel);
  lights(glass, f, x - half, x + half, 0.02, 4.67, 4, bronze);
  doors(f, x, half / 2, bronze, 2.76);
  band(0, w, 4.56, 5.12, 0.72, precast);
  for (const t of [0, w - 0.8]) band(t, t + 0.8, 0, 4.56, 0.12, lintel);
  const eave = x + 0.68, rise = eave * 0.44;
  pediment(mass, f, x, eave - 0.28, high, 0.5, -0.38, 0.44);
  const course = d => rect(x - d, x + d, 0.31, -depth - 0.68 + (eave - d) * 0.86);
  mass.loft(course(eave), course(0.09), high + 0.25, high + rise + 0.25, slate,
    { cap: true, soffit: true });
  band(x - 0.15, x + 0.15, high + rise + 0.24, high + rise + 0.38, 0.43, silver, -depth + 5.15);
}

// Above the display cases a tall limestone screen conceals the
// deck. The deep pilasters divide pairs of openings over each awning.
function gallery(mass, glass, formwork, f, top) {
  const { length: w, point, band, panel } = f;
  const bays = Math.round(w / 8.65), span = (w - 0.94) / bays;
  band(0, w, 0, top + 0.82, 0, precast, -0.46);
  band(0, w, 4.44, 5.14, 0.46, lintel);
  band(0, w, 5.14, 5.43, 0.56, cornice);
  for (let j = 0; j <= bays; j++) {
    const a = j * span;
    band(a, a + 0.94, 0, 4.44, 0.17, lintel);
    band(a, a + 0.94, 0, 0.95, 0.2, bronze);
    band(a, a + 0.94, 5.42, top + 0.56, 0.61, lintel);
    band(a - 0.17, a + 1.11, top - 0.86, top - 0.37, 0.84, precast);
    if (j === bays) break;
    const l = a + 0.94, r = a + span;
    lights(glass, f, l, r, 0.66, 3.99, 5, bronze, j);
    band(l, r, 0, 0.68, 0.13, precast);
    band(l, r, 0.65, 0.78, 0.18, patina);
    canopy(mass, f, l - 0.23, r + 0.23, 3.37, 4.41, 1.85, patina);
    brickFace(formwork, point(l), point(r), top, precast, 5.42, { scale: 2.4 });
    band(l, r, 5.4, 5.63, 0.38, lintel);
    for (let k = 0; k < 10; k++) {
      const x = l + k * (r - l) / 10;
      panel(x + 0.09, x + (r - l) / 10 - 0.09, 5.81, 6.54, recess, 0.06, cornice);
    }
    for (let k = 0; k < 2; k++) {
      const x = l + k * (r - l) / 2;
      band(x + 0.22, x + (r - l) / 2 - 0.22, 6.89, top - 0.95, 0.18, cornice);
      panel(x + 0.33, x + (r - l) / 2 - 0.33, 7.03, top - 1.12, precast, 0.19, lintel);
    }
  }
  band(0, w, top - 0.37, top + 0.55, 0.75, precast, -0.56);
  band(0, w, top + 0.55, top + 0.94, 1.06, lintel, -0.69);
}

// The crossing stays at grade. Recess the back wall and beams so
// the driveway runs into shadow instead of meeting a painted door.
function passage(mass, f, depth) {
  const { band, length: w } = f;
  band(0, w, 0, 0.026, 0, roofs[1], -depth);
  band(0, w, 0, 4.3, 0.02 - depth, tires, -depth - 0.08);
  for (const x of [0, w - 0.7]) {
    band(x, x + 0.7, 0, 4.3, 0.1, slate, -depth);
    band(x, x + 0.7, 0, 4.3, 0.14, lintel, -0.32);
  }
  for (const t of [0.84, depth / 2, depth - 0.3]) {
    band(0, w, 3.79, 4.31, -t, slate, -t - 0.26);
    band(w / 2 - 1.1, w / 2 + 1.1, 3.72, 3.79, -t, lintel, -t - 0.13);
  }
  arch(mass, f, w / 2, w / 2 - 0.64, 3.42, 0.81, 0.58, -0.32, precast);
  band(0, w, 4.55, 4.64, 0.71, lintel, -0.31);
}

// The floors are continuous around the bends. Keep the voids
// between them open right through to the second line of columns.
function openBays(f, formwork, top, first, last, entry = false) {
  const base = deckLevel(first, top), parapet = deckLevel(last, top);
  const { length: w, point, band, panel } = f;
  const n = Math.max(1, Math.round(w / 8.6)), dx = w / n;
  for (let i = 0; i <= n; i++) {
    const a = Math.max(0, Math.min(w - 0.79, i * dx - 0.395));
    band(a, a + 0.79, base, parapet + 1.15, 0.16, lintel, -0.87);
    band(a - 0.06, a + 0.85, parapet + 1.15, parapet + 1.39, 0.35, cornice, -0.93);
    if (i === n) break;
    const x = (i + 0.5) * dx;
    band(x - 0.44, x + 0.44, entry ? 4.64 : base, parapet - 0.36, -4.7, cornice, -5.56);
  }
  for (let i = entry ? 1 : first; i <= last; i++) {
    const y = deckLevel(i, top);
    band(0, w, y, y + 0.93, 0.082, precast, -0.43);
    brickFace(formwork, point(0, 0.083), point(w, 0.083), y + 0.92, precast, y + 0.06, { scale: 2.5 });
    band(0, w, y + 0.93, y + 1.12, 0.24, lintel, -0.48);
    if (i === last) break;
    const ceiling = deckLevel(i + 1, top);
    band(0, w, ceiling - 0.51, ceiling, 0.14, cornice, -0.37);
    panel(0, w, y + 1.34, y + 1.42, silver, 0.11);
    for (let j = 0; j < n; j++) {
      const x = (j + 0.5) * dx;
      band(x - 0.86, x + 0.86, ceiling - 0.55, ceiling - 0.37, -3.37, lintel, -3.53);
    }
  }
}

// The clear upper storeys stand one aisle behind the street wall.
// Span from the open face to the core, leaving the top slab to the
// roof outline so the ramp openings and painted bays stay continuous.
function upperDeck(mass, formwork, line, back, top) {
  const aisle = [...line, ...back.slice().reverse()];
  const y = deckLevel(4, top);
  mass.block(aisle, { base: y - 0.38, top: y, tone: slate, roof: roofs[1], soffit: true, edges: false });
  for (let i = 1; i < line.length; i++) {
    openBays(face(mass, line[i - 1], line[i]), formwork, top, 3, 5);
  }
}

// The change of deck height leaves a cross aisle beside the lift.
// Climb along the joint and turn through the gap in the coping.
function transferRamp(mass, seam, lower, top, setback) {
  const { band, rect, length } = seam;
  const start = 18, crest = 72, end = 85, width = 11.2;
  for (const [a, b] of [[setback, crest], [end, length]]) {
    band(a, b, top, top + 1.07, 0.15, precast, -0.29);
    band(a, b, top + 1.07, top + 1.24, 0.32, lintel, -0.41);
  }
  const wedge = (a, b, lift, tone) => mass.loft(rect(start, crest, b, a),
    rect(crest - 0.02, crest, b, a), lower + lift, top + lift, tone, { cap: true });
  wedge(0, width - 0.42, 0, roofs[1]);
  band(start, crest, lower, lower + 1.11, width, precast, width - 0.42);
  wedge(width - 0.42, width, 1.11, precast);
  wedge(width / 2 - 0.06, width / 2 + 0.06, 0.036, lintel);
  mass.block(rect(crest, end, width, 0), { base: lower, top, tone: cornice, roof: roofs[1] });
  band(crest, end, top, top + 1.11, width, lintel, width - 0.42);
  band(end - 0.42, end, top, top + 1.11, width, lintel);
}

// Split the two plates at the jog alongside the central lift lobby.
// Keep the original perimeter for the street and camera colliders.
export function southGarage(mass, bricks, glass, { ring, top }, formwork) {
  const wall = i => face(mass, ring[i], ring[i + 1]);
  const axis = face(mass, ring[26], ring[28]);
  const joint = wall(0).point(ring[23][0] - ring[0][0]);
  const lower = top - 2.6;
  const drive = wall(26).length;
  const cut = t => axis.point(drive + t);
  const length = drive - 7.6;
  const edge = depth => [axis.point(0, -depth), axis.point(length, -depth)];
  const westLine = edge(9.6), westBack = edge(17);
  const west = [joint, ...ring.slice(23, 26), ...westLine, cut(-7.6), ...ring.slice(28), ring[0]];
  // Chamfer the slab ends to follow the mouths of both driveways.
  const corner = wall(13).point(5.17);
  const left = wall(21).point(wall(21).length - 4.7), right = wall(22).point(4.7);
  const returns = [...ring.slice(10, 13), corner, ...ring.slice(14, 22), left, right, ring[23]];
  const westCore = [joint, ...ring.slice(23, 26), ...westBack, axis.point(length, -10),
    axis.point(axis.length - 3.48, -10), ...ring.slice(29), ring[0]];
  // Follow the long curve above the lower, sawtoothed perimeter.
  const recessed = [[248.2, 462], [249.1, 523.9], [218, 524.4], [194, 526.2],
    [170, 530.2], [150, 535.3], [138.06, 539.4]];
  const back = [[241, 462], [241, 516.4], [216, 517], [193, 519],
    [169, 523.1], [150, 528.4], [138.06, 532.3]];
  const east = [joint, ...ring.slice(1, 7), ...recessed];
  const eastCore = [joint, ...ring.slice(1, 7), ...back];
  const plate = (outline, core, y, ramp) => {
    const cuts = rampCuts(mass, y, deckLevel(4, y), [ramp]);
    mass.block(core, { holes: cuts.core, top: y - 0.38, tone: recess, edges: false });
    mass.block(outline, { holes: cuts.slab, base: y - 0.38, top: y, tone: cornice, roof: roofs[3], soffit: true });
  };
  plate(west, westCore, lower, face(mass, axis.point(19, -40), axis.point(76, -40)));
  plate(east, eastCore, top, face(mass, [161, 489], [221, 489]));
  stalls(axis, formwork, lower, 13, 27, [12, 23.6, 28.8, 54, 65.6, 70.8]);
  stalls(axis, formwork, lower, 4, 26, [82.4, 87.6]);
  const straight = face(mass, [138, 454], [246, 454]);
  stalls(straight, formwork, top, 11, 32, [9.3, 21, 26.2, 49, 59.6]);
  // Lighting spines between the double rows leave both ramps clear.
  for (const [aisle, y, depths] of [[axis, lower, [28.72, 70.72]], [straight, top, [26.12, 54.2]]]) {
    for (const d of depths) for (const x of [16, 35, 54, 73, 92]) {
      const shaft = r => aisle.rect(x - r, x + r, r - d, -d - r);
      mass.loft(shaft(0.31), shaft(0.24), y, y + 1.17, precast, { cap: true });
      mass.loft(shaft(0.095), shaft(0.064), y + 1.17, y + 6.13, silver);
      aisle.band(x - 0.72, x + 0.72, y + 6.13, y + 6.39, 0.29 - d, lintel, -d - 0.29);
    }
  }

  // The side facing the lower deck gets a brick skin.
  const seam = face(mass, ring[23], joint);
  brickFace(bricks, recessed.at(-1), joint, top, masonry[1], lower);
  transferRamp(mass, seam, lower, top, ring[23][1] - recessed.at(-1)[1]);
  for (let i = 1; i <= 7; i++) {
    const f = face(mass, east[i - 1], east[i]);
    f.band(0, f.length, top, top + 1.09, 0.03, precast, -0.38);
  }

  // West retail screen and the recessed parking levels behind it.
  const terrace = deckLevel(3, lower);
  const arcade = face(mass, ring[26], cut(-7.6));
  arcade.band(0, length, 0, terrace - 0.36, -0.46, recess, -17);
  mass.block(arcade.rect(0, length, 0, -17), { base: terrace - 0.36, top: terrace,
    tone: cornice, roof: roofs[0], edges: false });
  gallery(mass, glass, formwork, arcade, terrace);
  upperDeck(mass, formwork, westLine, westBack, lower);
  bankGate(mass, bricks, glass, face(mass, cut(-7.6), ring[28]), lower);
  courtTower(mass, bricks, glass, wall(24), lower, top + 3.32);

  // The bottom three storeys turn out to the pedestrian entrances.
  // Only their roof is exposed between the two parapet lines.
  upperDeck(mass, formwork, recessed, back, top);
  const aisle = [...ring.slice(6, 10), ...returns, ...back.slice().reverse()];
  mass.block(aisle, { top: 0.016, tone: slate, roof: roofs[1], edges: false });
  for (let k = 1; k <= 3; k++) {
    const y = deckLevel(k, top);
    mass.block(aisle, { base: y - 0.38, top: y, tone: slate, roof: k === 3 ? roofs[0] : roofs[1],
      soffit: true, edges: false });
  }
  const bays = (f, entry) => openBays(f, formwork, top, 0, 3, entry);
  const mouth = face(mass, left, right);
  passage(mass, mouth, 11);
  bays(mouth, true);
  bays(face(mass, ring[21], left));
  bays(face(mass, right, ring[23]));
  for (const i of [14, 15, 16, 17, 19, 20]) bays(wall(i));
  const low = deckLevel(3, top);
  gallery(mass, glass, formwork, wall(18), low);
  bays(wall(10));
  const jamb = wall(11);
  jamb.band(0, jamb.length, 0, low + 1.12, 0.05, precast, -0.68);
  const entry = face(mass, ring[12], corner);
  passage(mass, entry, 9.5);
  bays(entry, true);
  bays(face(mass, corner, ring[14]));
}
