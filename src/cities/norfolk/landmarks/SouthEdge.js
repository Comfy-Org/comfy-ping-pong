import { FRONTAGE } from '../materials.js';
import { endGable, workshopBlock, workshopFoot } from './BoulevardTrim.js';
import { edgeFrame } from './Frontage.js';
import {
  addisonBays, boulevardDisplays, boulevardYard, brickGable, chapelGable, chapelOpenings, granbyBays, granbyRoof,
  roundedShop, workshopEntry, workshopYard,
} from './SouthShops.js';
import { gardenWalls, longRows, nicholsonPlan, nicholsonWalls, saintPaulRows, salterRows } from './NicholsonRows.js';
import { stairRoof, stairWalls } from './SouthStairs.js';
import { attic, boulevardRows, courtGutter, courtOutlet, rowRoof } from './SouthRows.js';
import { interval, shopEntry, southFronts, upperLights } from './SouthFronts.js';
import { salterOpenings, salterShop } from './SalterShop.js';
import { brickFace, face } from './StreetFront.js';
import { brickPanel, roofSheets } from './parts.js';

const { masonry, brick, slate, roofs, cornice, lintel, bronze, stone, precast } = FRONTAGE;
const [red, clay, brown, buff] = masonry;

// The two-storey rows beyond the finished Olney frontages. Keep the
// short walk-to-walk blocks and the long courts at the same eave line.
export const southRows = new Set([
  407246944, 407246980, 407246928, 407247150, 407247006, 407247434, 407247145, 407247203,
  407247186, 407246969, 407246884, 407247095, 407246864, 407247416, 407247134, 407247012,
  407246889, 407246949, 407247165, 407247041, 407247078, 407247131, 407247126, 407247194,
  407247181, 407247199, 407247113, 407247082, 407247157, 407247167, 407247154,
]);

// Untagged eaves estimated by use. The rounded shop, staggered
// workshops and two large halls each keep their original returns.
const blocks = new Map([
  [407401841, [8.24, clay]], [407401734, [5.14, buff]], [407402634, [5.38, red]],
  [407402631, [4.82, brown]], [407402789, [5.82, clay]], [407403164, [3.92, brown]],
  [407401767, [5.16, red]], [407403058, [3.82, buff]], [407402639, [7.68, brick[0]]],
  [407403049, [4.96, brown]], [407247287, [4.1, clay]], [407246516, [4.68, buff]],
  [407246519, [5.36, red]],
]);

// Put a short end first. Interpolate across the two actual end walls
// so neither plane of the gable projects beyond a skew footprint.
export function rowPlan(ring) {
  const [a, b, c, d] = ring;
  return edgeFrame(a, b).length < edgeFrame(b, c).length ? ring : [b, c, d, a];
}

function gable(mass, ring, base, rise, tone) {
  const [a, b, c, d] = ring;
  const ridge = (p, q) => p.map((v, i) => v * 0.506 + q[i] * 0.494);
  const top = [ridge(a, b), ridge(b, a), ridge(c, d), ridge(d, c)];
  mass.loft(ring, top, base, base + rise, slate, { cap: true });
  // Brick triangles close the end walls just in front of the slate.
  for (const [p, q] of [[a, b], [c, d]]) {
    const { length, rect } = face(mass, p, q);
    mass.loft(rect(0, length, 0.017, -0.04), rect(length / 2 - 0.04, length / 2 + 0.04, 0.017, -0.04),
      base, base + rise - 0.06, tone);
  }
}

// The small shop beside Salter has a complete ridge but only one
// eave inside the survey. Centre the vents on the actual ridge line,
// independently of the offset entrance and the clipped shopfront.
function salterGables(mass, bricks, shingles, ring, top, tone) {
  const rise = 1.92;
  gable(mass, ring, top, rise, tone);
  rowRoof(shingles, ring, top, interval, rise, { clipRafters: true });
  const ridge = [];
  for (const i of [0, 2]) {
    const a = ring[i], b = ring[i + 1], f = face(mass, a, b);
    const { start, end } = interval(a, b);
    brickGable(mass, bricks, f, top, rise, start, end, tone);
    attic(f, top + 0.49, 0.18);
    const x = f.length / 2;
    f.band(x - 0.704, x + 0.704, top + 0.17, top + 0.27, 0.29, lintel);
    ridge.push(f.point(x));
  }
  const cap = face(mass, ...ridge);
  cap.band(0, cap.length, top + rise - 0.047, top + rise + 0.101, 0.145, slate, -0.145);
  const eave = face(mass, ring[1], ring[2]);
  courtGutter(mass, eave, top);
  for (const u of [0.28, eave.length - 0.28]) courtOutlet(mass, eave, u, top);
}

// Two banks of pitched lights over the deep boulevard shop. Keep
// the flashing inside the upper parapet, with a clear strip between
// the banks. Each glazing bar folds over both slopes of the ridge.
function workshopRoof(mass, { length, rect, band }, y) {
  for (const x of [length * 0.29, length * 0.71]) {
    const strip = (r, a, b) => rect(x - r, x + r, -a, -b);
    band(x - 1.55, x + 1.55, y, y + 0.26, -3.44, slate, -17.56);
    band(x - 1.62, x + 1.62, y + 0.26, y + 0.34, -3.36, cornice, -17.64);
    mass.loft(strip(1.48, 3.5, 17.5), strip(0.09, 3.5, 17.5),
      y + 0.34, y + 1.08, FRONTAGE.windows[2], { cap: true });
    for (let i = 0; i <= 8; i++) {
      const d = 3.5 + 1.75 * i;
      const rib = r => strip(r, d - 0.047, d + 0.047);
      mass.loft(rib(1.55), rib(0.12), y + 0.34, y + 1.12, slate, { cap: true });
    }
    band(x - 0.156, x + 0.156, y + 1.08, y + 1.18, -3.4, slate, -17.6);
  }
}

// The two projecting wings step up above the continuous stone belt.
// Keep the courses aligned across the shoulders of each parapet.
function yardParapets(mass, bricks, ring, top, tone) {
  for (const [i, rise] of [[2, 0.84], [6, 0.58]]) {
    const { length: w, band, point } = face(mass, ring[i], ring[i + 1]);
    for (const [l, r, h] of [[0, w / 4, 0.34], [w / 4, 3 * w / 4, rise], [3 * w / 4, w, 0.34]]) {
      const y = top + h;
      band(l, r, top, y, 0, tone, -0.32);
      brickFace(bricks, point(l), point(r), y, tone, top, { offset: w - r, rise: top });
      band(l, r, y, y + 0.065, 0.082, bronze, -0.36);
      band(l, r, y + 0.065, y + 0.18, 0.13, precast, -0.41);
    }
  }
}

// Cap the long clerestory with a shallow ridge. The two sheet runs
// start at opposite eaves and meet under the same folded ridge cap.
function monitorRoof(mass, decks, outline, high, tone) {
  const [a, b, c, d] = outline;
  const end = face(mass, b, c), half = end.length / 2;
  const y = high + 0.11, rise = 1.21;
  gable(mass, [b, c, d, a], y, rise, tone);
  endGable(mass, end, y);
  endGable(mass, face(mass, d, a), y);
  const ridge = face(mass, a, b);
  for (const wall of [ridge, face(mass, c, d)]) {
    roofSheets(decks, wall.rect(0, wall.length, 0, -half), y + 0.026, 0, 0.91, rise / half);
  }
  ridge.band(-0.09, ridge.length + 0.09, y + rise - 0.04, y + rise + 0.104, -half + 0.16, slate, -half - 0.16);
}

// Return the brick courses into each display recess, stopping at
// the bronze frames. The entrance has glazed splays instead.
function brickDisplays(mass, glass, bricks, layout, top, tone, depth = 0.43) {
  const shop = boulevardDisplays(mass, glass, bricks, layout, top, tone, depth);
  const { point, start, end, pitch } = layout;
  const count = Math.round((end - start) / pitch);
  for (let j = 0; j < count; j++) {
    if (layout.x != null && j === Math.floor(count / 2)) continue;
    const mid = start + (j + 0.5) * pitch;
    const l = mid - pitch / 2 + 0.26, r = mid + pitch / 2 - 0.26;
    brickFace(bricks, point(l), point(l, -depth), shop.head, tone, 0.54, { offset: -l - depth, rise: 0.54 });
    brickFace(bricks, point(r, -depth), point(r), shop.head, tone, 0.54, { offset: -r, rise: 0.54 });
  }
  return shop;
}

// Carry the two files of flags from the end of the walk to the
// recessed landing. The shallow bevel meets the paving at grade.
function shopThreshold(mass, front, x) {
  for (const side of [-1, 1]) {
    const mid = x + side * 0.545;
    const slab = d => front.rect(mid - 0.537, mid + 0.537, d, 0);
    mass.loft(slab(0.14), slab(0.08), 0, 0.023, precast, { cap: true });
  }
}

// Two slatted panels meet beneath the centre stile. Keep the frame
// inside the landing joints and behind the lip of the public walk.
function laneGrille({ band }, x) {
  band(x - 0.59, x + 0.59, 0.023, 0.029, -0.29, bronze, -1.04);
  for (const side of [-1, 1]) {
    const mid = x + side * 0.29;
    band(mid - 0.267, mid + 0.267, 0.029, 0.031, -0.32, FRONTAGE.tires, -1.01);
    for (let i = 0; i < 9; i++) {
      const d = -0.34 - i * 0.076;
      band(mid - 0.266, mid + 0.266, 0.031, 0.036, d, slate, d - 0.042);
    }
  }
}

// The two-storey workshop turns from a two-bay front to five displays.
// Keep the side frames shallow enough to clear the entrance splay and
// preserve the narrow brick pier below the first pair of upper sills.
function workshopCorner(mass, glass, bricks, building, tone) {
  const front = shopEntry(building), side = shopEntry(building, 1);
  const displays = {}, cuts = {};
  for (const run of [front, side]) {
    const depth = run === front ? 0.43 : 0.31;
    const shop = brickDisplays(mass, glass, bricks, run, workshopFoot, tone, depth);
    displays[run.edge] = shop;
    cuts[run.edge] = shop.returns;
  }
  const wall = face(mass, front.point(0), front.point(front.end));
  shopThreshold(mass, wall, front.x);
  laneGrille(wall, front.x);

  // Wrap one chamfered shoe around both jambs. Take each leg from
  // its own wall so the metal post meets the two transoms on the skew.
  const corner = (width, out) => [
    front.point(front.end - width, out), front.point(front.end + out - 0.077, out),
    side.point(0.077 - out, out), side.point(width, out), side.point(width, -width),
  ];
  const shoe = corner(0.253, 0.229), post = corner(0.113, 0.183);
  mass.loft(shoe, shoe, 0, 0.41, stone);
  mass.loft(shoe, corner(0.24, 0.218), 0.41, 0.462, precast, { cap: true });
  mass.loft(post, post, 0.462, 3.41, slate);
  mass.loft(post, corner(0.25, 0.283), 3.41, 3.56, precast, { cap: true });
  return { displays, cuts };
}

function moseleyFront(mass, glass, bricks, building, top, tone) {
  const layout = shopEntry(building);
  const front = face(mass, building.ring[0], building.ring[1]);
  const opening = boulevardDisplays(mass, glass, bricks, layout, top, tone, 0.38);
  const { x, pitch } = layout;
  shopThreshold(mass, front, x);

  // Carry the bond over the projecting centre pier between the
  // two metal frames, with a plinth and a cap under the lintel.
  const l = pitch - 0.18, r = pitch + 0.18;
  brickFace(bricks, front.point(l, 0.16), front.point(r, 0.16), 3.42, tone, 0.41,
    { offset: -r, rise: 0.41 });
  front.band(l, r, 0, 0.41, 0.211, FRONTAGE.stone);
  front.band(l, r, 3.42, 3.56, 0.218, precast);

  // Wrap the stone into both display jambs. Stop the returns short
  // of the recessed frame, leaving a dark seam beside the glass.
  for (const u of [0.26, pitch - 0.26]) {
    const side = u < pitch / 2 ? 1 : -1;
    const mid = u + side * 0.038;
    for (const [base, head] of [[0.59, 1.1], [1.115, 1.66], [1.675, 2.22], [2.235, 2.775]]) {
      front.band(mid - 0.038, mid + 0.038, base, head, 0.054, cornice, -0.214);
    }
  }
  return opening;
}

// The shallow Moseley roof has two runs of standing seams. Set the
// roof lights between folds on the window side, clear of the gutter
// and ridge. The short ends already carry their own rakes and vents.
function moseleyRoof(mass, bricks, ring, top, tone) {
  const rise = 1.21, width = edgeFrame(ring[0], ring[1]).length;
  const run = width * 0.494;
  gable(mass, ring, top, rise, tone);
  // Cut the running bond to the rakes behind each louvred vent.
  // Move the upper corner and its texture coordinate to the ridge
  // together so the courses keep their pitch across the triangle.
  for (const i of [0, 2]) {
    const a = ring[i], b = ring[i + 1];
    const { length, point } = edgeFrame(a, b);
    const wall = brickPanel(length, rise, tone, { rise: top });
    const { position, uv } = wall.attributes;
    position.setX(0, 0);
    uv.setX(0, (uv.getX(0) + uv.getX(1)) / 2);
    wall.setIndex([0, 2, 3]);
    const [x, z] = point(length / 2, 0.036);
    bricks.add(wall, x, top + rise / 2, z, Math.atan2(b[1] - a[1], a[0] - b[0]));
  }
  for (const i of [1, 3]) {
    const wall = face(mass, ring[i], ring[(i + 1) % 4]);
    const { length, rect, band } = wall;
    courtGutter(mass, wall, top);
    if (i === 1) {
      for (const x of [0.31, length - 0.31]) courtOutlet(mass, wall, x, top);
      band(0, length, top + rise - 0.022, top + rise + 0.084, -run + 0.11, bronze, run - width - 0.11);
    }

    // Extend the back of each raised strip to meet the pitched roof.
    const strip = (l, r, start, end, lift, finish) => {
      const section = d => rect(l, r, 0.067 - d, -d - lift * run / rise);
      const height = d => top + rise * d / run + lift;
      mass.loft(section(start), section(end), height(start), height(end), finish, { cap: true, soffit: true });
    };
    const pitch = length / 30;
    for (let j = 1; j < 30; j++) {
      const x = j * pitch;
      strip(x - 0.023, x + 0.023, 0.16, run, 0.022, bronze);
    }
    if (i !== 1) continue;
    for (const centre of [5, 15, 25]) {
      const l = (centre - 2) * pitch, r = (centre + 2) * pitch;
      strip(l, r, 0.97, 3.92, 0.083, bronze);
      for (let j = 0; j < 4; j++) {
        const x = l + j * pitch;
        strip(x + 0.049, x + pitch - 0.049, 1.09, 3.8, 0.113, FRONTAGE.windows[1]);
      }
      for (const d of [1.04, 2.42, 3.8]) strip(l, r, d, d + 0.09, 0.137, cornice);
    }
  }
}

// The boulevard walk grazes the first corner. Tuck the shop under
// the original roof line by sliding both jambs along their own returns.
function steppedShop(mass, glass, bricks, b, ring, top, tone) {
  const yard = workshopYard(mass, bricks, ring, top, tone);
  const cuts = { [yard.edge]: yard.returns }, displays = {};
  for (let side = 0; side < 4; side++) {
    const layout = shopEntry({ id: b.id, ring }, side);
    // The first display backs onto the last one around the corner.
    // Leave a solid pier between them and shorten the entrance splay
    // where it passes the first rolling door on the service lane.
    if (!side) layout.entryDepth = 1.04;
    const shop = brickDisplays(mass, glass, bricks, layout, top, tone, side ? 0.46 : 0.2);
    cuts[layout.edge] = shop.returns;
    displays[layout.edge] = shop;
  }
  const [a, c] = b.ring.slice(10);
  mass.block([a, c, ring[11], ring[10]], { base: 3.76, top, tone, soffit: true, edges: false });
  brickFace(bricks, a, c, top, tone, 3.76, { rise: 3.76 });
  const front = face(mass, a, c);
  displays[10].headWall = front;
  front.band(0, front.length, 3.71, 3.8, 0.07, lintel, -0.62);
  front.band(-0.18, front.length + 0.18, top - 0.44, top - 0.18, 0.18, cornice, -0.6);
  front.band(-0.28, front.length + 0.28, top - 0.17, top + 0.09, 0.28, lintel, -0.6);
  front.band(0, front.length, 0, 0.019, 0, precast, -0.61);
  return { ...yard, cuts, displays };
}

// The Auto Row survey describes low roofs falling to the rear,
// with brick parapets and projecting caps. Hold the coping above
// the high edge of each run and drop it beside the service lane.
function shopRoof(mass, bricks, decks, outline, high, tone) {
  const [a, b, c, d] = outline;
  const rear = face(mass, a, b), depth = edgeFrame(b, c).length;
  const slope = 0.022;
  roofSheets(decks, outline, high + 0.032, 0, 0.94, slope);
  const lip = (wall, l, r, rise) => {
    const y = high + rise;
    wall.band(l, r, high, y, 0, tone, -0.28);
    brickFace(bricks, wall.point(l), wall.point(r), y, tone, high, { offset: l, rise: high });
    wall.band(l, r, y, y + 0.064, 0.049, bronze, -0.32);
    wall.band(l, r, y + 0.064, y + 0.176, 0.114, lintel, -0.36);
  };
  lip(rear, 0, rear.length, 0.16);
  const front = face(mass, c, d), w = front.length;
  for (const [wall, right] of [[face(mass, b, c), true], [face(mass, d, a), false]]) {
    for (let i = 0; i < 3; i++) {
      const j = right ? i : 2 - i;
      lip(wall, i * depth / 3, (i + 1) * depth / 3, 0.16 + (j + 1) * depth * slope / 3);
    }
  }
  const rise = 0.16 + depth * slope;
  lip(front, 0, 0.85, rise);
  lip(front, 0.85, w - 0.85, rise + 0.27);
  lip(front, w - 0.85, w, rise);
  for (let j = 0; j < 17; j++) {
    const x = 1.06 + j * (w - 2.12) / 16;
    front.band(x - 0.085, x + 0.085, high + rise + 0.084, high + rise + 0.23, 0.092, tone);
  }
}

export function southEdge(mass, bricks, decks, b, glass, shingles) {
  const { id } = b;
  const row = southRows.has(id);
  const spec = blocks.get(id);
  if (!row && !spec) return false;
  const garden = gardenWalls(id, b.ring);
  if (longRows.has(id) || salterRows.has(id) || garden) {
    const walls = garden ?? rowPlan(b.ring);
    const layout = longRows.has(id) ? nicholsonPlan(walls, id) : { walls };
    const top = 5.96, rise = 1.08, tone = id % 2 ? red : brown;
    nicholsonWalls(mass, glass, bricks, layout, tone, top, id);
    gable(mass, layout.walls, top, rise, tone);
    stairRoof(mass, bricks, shingles, layout.walls, top, rise, tone, interval);
    // Stop the shade at the cut gables. Keep the plan and collision
    // strips on the original survey lines.
    return saintPaulRows.includes(id) ? { shadowWalls: walls } : true;
  }
  const boulevard = boulevardRows.includes(id);
  const stepped = id === 407402631, granby = id === 407402634;
  let ring = boulevard ? stairWalls(rowPlan(b.ring)) : b.ring;
  if (granby) {
    // The Granby footway runs just inside the surveyed shop edge.
    // Slide the two corners along their returns, keeping the brick
    // jambs and sills behind the full width of the through walk.
    ring = ring.slice();
    ring[3] = edgeFrame(ring[3], ring[2]).point(1.58);
    ring[4] = edgeFrame(ring[4], ring[5]).point(1.58);
  }
  if (stepped) {
    ring = ring.slice();
    ring[10] = edgeFrame(ring[10], ring[9]).point(0.6);
    ring[11] = edgeFrame(ring[11], ring[0]).point(0.6);
  }
  const [top, tone] = row ? [boulevard ? 5.96 : 6.7, [red, brick[2], red, brown][id % 4]] : spec;
  // Recess the openings in the shell. The roof and continuous
  // crown still follow the original mapped frontage.
  let entry;
  const cornerShop = id === 407401841, loopShop = id === 407402789, laneShop = id === 407403058;
  if (id === 407402639) entry = workshopCorner(mass, glass, bricks, b, tone);
  if (cornerShop) {
    const display = brickDisplays(mass, glass, bricks, shopEntry(b), workshopFoot, tone);
    entry = boulevardYard(mass, bricks, ring, display, workshopFoot, tone);
    yardParapets(mass, bricks, ring, top, tone);
  }
  if (loopShop || laneShop) {
    const layout = shopEntry(b);
    entry = brickDisplays(mass, glass, bricks, layout, top, tone);
    const front = face(mass, layout.point(0), layout.point(layout.end));
    shopThreshold(mass, front, layout.x);
    if (laneShop) laneGrille(front, layout.x);
  }
  if (id === 407401734) {
    const layouts = [0, 1, 2].map(side => shopEntry(b, side));
    entry = roundedShop(mass, glass, bricks, decks, ring, layouts, top, tone);
  }
  if (id === 407401767 || id === 407403164) {
    const display = id === 407401767 ? workshopEntry(mass, glass, bricks, shopEntry(b), top, tone) : null;
    entry = addisonBays(mass, bricks, b, display, top, tone);
  }
  if (granby) {
    entry = granbyBays(mass, bricks, glass, ring, top, tone);
    for (const side of [0, 1]) {
      const layout = shopEntry({ id, ring }, side);
      const shop = brickDisplays(mass, glass, bricks, layout, top, tone, side ? 0.32 : 0.54);
      entry.displays[layout.edge] = shop;
      entry.cuts[layout.edge] = shop.returns;
    }
  }
  if (stepped) entry = steppedShop(mass, glass, bricks, b, ring, top, tone);
  if (id === 407403049) entry = moseleyFront(mass, glass, bricks, b, top, tone);
  if (id === 407247287) {
    const layout = shopEntry(b);
    entry = workshopEntry(mass, glass, bricks, layout, top, tone);
    shopThreshold(mass, face(mass, ring[1], ring[2]), layout.x);
  }
  if (id === 407246516) entry = salterOpenings(mass, glass, bricks, ring, shopEntry(b), top, tone);
  if (id === 407246519) entry = chapelOpenings(mass, bricks, glass, ring, top, tone);
  const cuts = entry?.cuts ?? (entry ? { [entry.edge]: entry.returns } : null);
  const walls = cuts ? ring.flatMap((p, i) => cuts[i] ? [p, ...cuts[i]] : [p]) : ring;
  const factory = id === 407402639 || cornerShop;
  if (factory) workshopBlock(mass, bricks, glass, ring, top, tone, cuts, walls);
  else mass.block(walls, { top, tone, roof: row ? slate : roofs[1] });
  // The shops close up above their awnings. The coping follows the
  // original street line while the plinth turns into the doorway.
  const whole = factory || entry?.loading || id === 407401734 || loopShop || laneShop || id === 407247287;
  const crown = stepped ? b.ring : whole ? ring : walls;
  walls.forEach((a, i) => {
    const end = walls[(i + 1) % walls.length];
    if (!factory) brickFace(bricks, a, end, top, tone);
    mass.panel(a, end, 0, 0.38, bronze, 0.034, stone);
    if (i < crown.length && !boulevard) {
      mass.panel(crown[i], crown[(i + 1) % crown.length], top - (row ? 0.19 : 0.34), top, cornice, 0.034, row ? bronze : lintel);
    }
  });
  const outline = row && !boulevard ? rowPlan(ring) : ring;
  southFronts(mass, glass, outline, id, top, row, entry);
  if (row) {
    const rise = boulevard ? 1.08 : 1.78;
    gable(mass, outline, top, rise, tone);
    if (boulevard) stairRoof(mass, bricks, shingles, outline, top, rise, tone, interval);
    else rowRoof(shingles, outline, top, interval, rise);
    return true;
  }
  if (granby) {
    granbyRoof(mass, bricks, decks, ring, top, tone, shopEntry(b));
    return { shadowWalls: ring };
  }
  if (b.area > 180 || laneShop || id === 407403164) roofSheets(decks, b.ring, top + 0.024, 0, 0.94);

  // Dimensions along a mapped wall and back into its footprint.
  const bay = (i, left, right, near, far) =>
    face(mass, b.ring[i], b.ring[(i + 1) % b.ring.length]).rect(left, right, -near, -far);
  const step = (outline, high, finish) => {
    mass.block(outline, { base: top, top: high, tone: finish, roof: roofs[0] });
    outline.forEach((p, i) => {
      const q = outline[(i + 1) % outline.length];
      if (finish !== precast) brickFace(bricks, p, q, high, finish, top);
      mass.panel(p, q, high - 0.24, high, cornice, 0.035, lintel);
    });
    upperLights(mass, glass, outline, top, high, id, bricks, finish);
    if (cornerShop) monitorRoof(mass, decks, outline, high, finish);
    else if (stepped) shopRoof(mass, bricks, decks, outline, high, finish);
    else roofSheets(decks, outline, high + 0.024, 0);
  };
  switch (id) {
    case 407401841: step(bay(10, 3, 39, 2, 10), 10.26, brown); break;
    case 407402631: // The three bays step down to the shallow end.
      step(bay(11, 10.8, 18.2, 0.5, 12.6), 6.52, clay);
      step(bay(11, 21.1, 28.5, 0.5, 15.7), 7.44, buff);
      break;
    case 407402789: step(bay(6, 0.4, 18.8, 0.6, 8.6), 8.2, red); break;
    case 407401767:
      step(bay(7, 1.2, 16.4, 0.8, 19.6), 8.48, buff);
      workshopRoof(mass, face(mass, ring[5], ring[6]), 8.48);
      break;
    case 407402639: step(bay(3, 1.4, 14.7, 1.2, 8.3), 9.46, brown); break;
    case 407403049: moseleyRoof(mass, bricks, rowPlan(ring), top, tone); break;
    case 407247287: salterGables(mass, bricks, shingles, rowPlan(ring), top, tone); break;
    case 407246516: salterShop(mass, bricks, decks, ring, top, tone); break;
    case 407246519: { // A long lower wing behind the sanctuary.
      const nave = rowPlan(bay(11, 0.2, 26.5, 0.2, 17.35));
      const rise = 4.34;
      gable(mass, nave, top, rise, red);
      rowRoof(shingles, nave, top, interval, rise);
      const front = face(mass, nave[2], nave[3]);
      const end = interval(nave[2], nave[3]).end;
      chapelGable(mass, bricks, front, top, rise, end);
      const ridge = face(mass, nave[1], nave[2]);
      const mid = front.length / 2;
      ridge.band(0, ridge.length, top + rise - 0.03, top + rise + 0.11, -mid + 0.148, slate, -mid - 0.148);
      step(bay(11, 27.1, 39.7, 1.7, 15), 7.41, buff);
      break;
    }
  }
  return true;
}
