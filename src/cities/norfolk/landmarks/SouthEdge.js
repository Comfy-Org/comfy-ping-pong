import { FRONTAGE } from '../materials.js';
import { endGable, workshopBlock, workshopFoot } from './BoulevardTrim.js';
import { curvedBands } from './BoulevardShops.js';
import { edgeFrame } from './Frontage.js';
import {
  addisonBays, boulevardDisplays, boulevardYard, brickGable, chapelGable, chapelOpenings, granbyBays, granbyRoof,
  recessedLights, roundedShop, workshopCourt, workshopEntry, workshopYard, yardWindows,
} from './SouthShops.js';
import { gardenWalls, longRows, nicholsonPlan, nicholsonWalls, saintPaulRows, salterRows } from './NicholsonRows.js';
import { stairRoof, stairWalls } from './SouthStairs.js';
import { attic, boulevardRows, courtGutter, courtOutlet, rowRoof } from './SouthRows.js';
import { boulevardWalls, interval, shopEntry, shopMonitor, southFronts, storefront, upperLights } from './SouthFronts.js';
import { salterOpenings, salterShop } from './SalterShop.js';
import { brickFace, face } from './StreetFront.js';
import { roofLight } from './Tazewell.js';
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
  [407402631, [4.82, brown]], [407402789, [5.68, clay]], [407403164, [3.92, brown]],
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

// Addison's two long roof lights sit over the paired window bays.
// Set out both on the upper walls so the passage between them stays
// parallel to the ridges. The deck falls to the rear under level curbs.
function addisonRoof(mass, glass, bricks, decks, outline, top, tone) {
  shopRoof(mass, bricks, decks, outline, top, tone, 0.012);
  const [a, b, c] = outline;
  const { length, rect, band } = face(mass, a, b);
  const start = 2.4, end = edgeFrame(b, c).length - start;
  const eave = top + 0.44, rise = 0.92, ridge = eave + rise;
  const half = 1.48, cap = 0.09, pitch = (end - start) / 8;
  const radius = h => half - (half - cap) * h / rise;
  for (const x of [length / 4, 3 * length / 4]) {
    const strip = (r, l, h) => rect(x - r, x + r, -l, -h);
    band(x - 1.53, x + 1.53, top, eave - 0.11, -start, slate, -end);
    band(x - 1.61, x + 1.61, eave - 0.11, eave - 0.047, -start + 0.08, cornice, -end - 0.08);
    band(x - 1.56, x + 1.56, eave - 0.047, eave, -start + 0.03, bronze, -end - 0.03);

    // Eight pairs of reflective panes. The narrow steel bars stand
    // above the glass and return under the folded ridge flashing.
    for (let j = 0; j < 8; j++) {
      const l = start + j * pitch;
      const pane = r => strip(r, l + 0.01, l + pitch - 0.01);
      glass.loft(pane(half), pane(cap), eave, ridge, FRONTAGE.windows[j % 3 ? 1 : 3]);
    }
    for (const side of [-1, 1]) {
      const slope = (r, w, l, h) => rect(x + side * r - w, x + side * r + w, -l, -h);
      for (let j = 0; j <= 8; j++) {
        const d = start + j * pitch, width = j === 0 || j === 8 ? 0.08 : 0.032;
        const bar = r => slope(r + 0.015, 0.056, d - width, d + width);
        mass.loft(bar(half), bar(cap), eave, ridge, slate, { cap: true });
      }
      const rail = h => slope(radius(h), 0.039, start, end);
      const mid = rise / 2;
      mass.loft(rail(mid - 0.016), rail(mid + 0.016), eave + mid - 0.016, eave + mid + 0.016,
        slate, { cap: true, soffit: true });
    }
    // Set the sloping louvres between the end rafters. Each blade
    // narrows as the two rakes close in above the vent.
    for (const side of [-1, 1]) {
      const d = side < 0 ? start : end;
      const cheek = (r, out) => strip(r, d + side * out - 0.036, d + side * out + 0.036);
      mass.loft(cheek(half - 0.03, 0), cheek(cap - 0.015, 0), eave, ridge, FRONTAGE.recess);
      for (let j = 0; j < 5; j++) {
        const low = 0.064 + j * 0.158, high = low + 0.104;
        mass.loft(cheek(radius(low) - 0.1, 0.127), cheek(radius(high) - 0.1, 0.054), eave + low, eave + high,
          FRONTAGE.paint[1], { cap: true, soffit: true });
      }
    }
    band(x - 0.14, x + 0.14, ridge - 0.042, ridge + 0.064, -start + 0.12, slate, -end - 0.12);
    mass.loft(strip(0.19, start - 0.14, end + 0.14), strip(0.043, start - 0.14, end + 0.14),
      ridge + 0.064, ridge + 0.132, FRONTAGE.paint[1], { cap: true, soffit: true });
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
function monitorRoof(mass, bricks, decks, outline, high, tone) {
  const [a, b, c, d] = outline;
  const end = face(mass, b, c), half = end.length / 2;
  const y = high + 0.11, rise = 1.21;
  gable(mass, [b, c, d, a], y, rise, tone);
  for (const gableEnd of [end, face(mass, d, a)]) {
    brickGable(mass, bricks, gableEnd, y, rise, 0, gableEnd.length, tone, []);
    endGable(mass, gableEnd, y);
  }
  const ridge = face(mass, a, b);
  for (const wall of [ridge, face(mass, c, d)]) {
    roofSheets(decks, wall.rect(0, wall.length, 0, -half), y + 0.026, 0, 0.91, rise / half);
    // Three pans above each group of steel casements. The seams
    // climb both slopes to the same stations under the ridge cap.
    const pans = 3 * Math.round(wall.length / 3.89);
    for (let j = 1; j < pans; j++) {
      const x = wall.length * j / pans;
      const seam = d => wall.rect(x - 0.021, x + 0.021, d, d - 0.21);
      mass.loft(seam(0), seam(0.1 - half), y + 0.077, y + rise + 0.077 - 0.1 * rise / half, slate, { soffit: true });
    }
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
function workshopCorner(mass, glass, bricks, building, top, tone) {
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
  const windows = workshopCourt(mass, bricks, glass, building.ring, cuts, top, tone, workshopFoot);
  return { displays, cuts, windows };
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
function shopRoof(mass, bricks, decks, outline, high, tone, slope = 0.022) {
  const [a, b, c, d] = outline;
  const rear = face(mass, a, b), depth = edgeFrame(b, c).length;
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
      lip(wall, i * wall.length / 3, (i + 1) * wall.length / 3, 0.16 + (j + 1) * depth * slope / 3);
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

// Cut the deep shop at the survey circle, joining the two surviving
// returns with one skew wall. Keep the cornice on the mapped frontage
// and bring the glass back behind the full width of the loop footway.
function slipLaneShop(mass, glass, bricks, decks, b, top, tone) {
  const entry = shopEntry(b), { point, end: w, x, pitch } = entry;
  const left = interval(b.ring[5], b.ring[6]), right = interval(b.ring[7], b.ring[8]);
  const roof = [point(0), point(w), right.point(right.end), left.point(left.start)];
  // Leave 0.86 m above the transoms, as on the other boulevard shops.
  const setback = 1.56, soffit = 4.4;
  const walls = [point(0, -setback), point(w, -setback), roof[2], roof[3]];
  const front = face(mass, walls[0], walls[1]);
  const display = brickDisplays(mass, glass, bricks, { ...entry, point: front.point }, soffit, tone);
  const street = face(mass, roof[0], roof[1]);
  display.headWall = street;
  storefront(mass, glass, front, top, b.id, true, display);

  const outline = [walls[0], ...display.returns];
  for (const i of [1, 2, 3]) {
    const a = walls[i], c = walls[(i + 1) % 4];
    outline.push(a);
    if (i === 2) brickFace(bricks, a, c, soffit, tone);
    else outline.push(...recessedLights(mass, bricks, glass, face(mass, a, c), soffit, tone, i === 1 ? 2 : 1));
    mass.panel(a, c, 0, 0.38, bronze, 0.034, stone);
  }
  mass.block(outline, { top: soffit, tone, edges: false });

  // Join the existing approach at grade. Continue the landing seams
  // between the door jambs, with larger flags beneath the displays.
  const joints = [0, pitch / 2, pitch, 1.5 * pitch, 2 * pitch, x - 1.09, x, x + 1.09,
    3 * pitch, 3.5 * pitch, w];
  street.band(0, w, 0, 0.015, 0.09, cornice, -setback);
  for (let i = 1; i < joints.length; i++) {
    street.band(joints[i - 1] + 0.009, joints[i] - 0.009, 0.015, 0.023, 0.08, precast, -setback);
  }

  // Corbel the fascia out from the masonry piers. Carry the steel
  // beam over the door without a post in the public walk.
  for (const u of [0.15, pitch, 2 * pitch, 3 * pitch, w - 0.15]) {
    const bracket = d => front.rect(u - 0.14, u + 0.14, d, -0.04);
    mass.loft(bracket(0.18), bracket(setback - 0.16), 3.37, soffit - 0.12, stone, { soffit: true });
    front.band(u - 0.18, u + 0.18, soffit - 0.12, soffit, setback, lintel, -0.04);
  }
  street.band(0, w, soffit - 0.21, soffit, 0.051, bronze, -0.18);
  mass.block(roof, { base: soffit, top, tone, edges: false, soffit: true });
  const runs = roof.map((p, i) => ({ wall: face(mass, p, roof[(i + 1) % 4]) }));
  runs.forEach(({ wall }, i) => {
    const { point, length } = wall, wrap = curvedBands(mass, runs, i);
    brickFace(bricks, point(0), point(length), top, tone, soffit, { rise: soffit });
    wrap(0, length, soffit, soffit + 0.14, 0.14, lintel, -0.14);
    // Seat the cornice on the bronze strip and cover the corbel tops.
    wrap(0, length, top - 0.42, top - 0.25, 0.26, cornice, -0.22);
    wrap(0, length, top, top + 0.33, 0, tone, -0.26);
    brickFace(bricks, point(0), point(length), top + 0.33, tone, top, { rise: top });
    wrap(0, length, top + 0.33, top + 0.39, 0.061, bronze, -0.31);
    wrap(0, length, top + 0.39, top + 0.51, 0.142, lintel, -0.36);
  });
  for (const u of [0.22, w - 0.22]) {
    street.band(u - 0.21, u + 0.21, soffit + 0.14, top + 0.53, 0.17, red, -0.21);
    street.band(u - 0.27, u + 0.27, top + 0.53, top + 0.66, 0.23, lintel, -0.29);
  }
  roofSheets(decks, roof, top + 0.03, 2, 0.91, 0.024);
  slipLaneMonitor(mass, glass, bricks, decks, street, top);
  return { shadowWalls: walls };
}

// A bank of steel lights faces the approach. Drop the shed roof down
// behind it, short of the narrow end of the diagonal rear parapet.
function slipLaneMonitor(mass, glass, bricks, decks, street, base) {
  const l = 1.54, r = street.length - 1.54;
  const f = face(mass, street.point(l, -1.18), street.point(r, -1.18));
  const { rect, band, length: w } = f;
  const depth = 2.4, back = 0.42, ridge = 0.48, high = base + 2.28, low = base + 0.28;
  // Leave solid masonry behind the recessed sashes before the shed
  // starts to fall. The narrow end still clears the diagonal parapet.
  mass.block(rect(0, w, 0, -depth), { base, top: low, tone: slate, edges: false });
  const wall = rect(0, w, 0, -back), cuts = [wall[0]];
  shopMonitor(mass, glass, bricks, f, low, high, red, 5, cuts);
  mass.block([...cuts, ...wall.slice(1)], { base: low, top: high - 0.26, tone: red, edges: false });
  band(-0.09, w + 0.09, high - 0.26, high - 0.08, 0.27, lintel, -back);
  band(-0.15, w + 0.15, high - 0.08, high + 0.11, 0.31, slate, -ridge - 0.09);
  mass.loft(rect(0, w, -back, -depth), rect(0, w, -back, -ridge), low, high, slate);

  // Trim the two brick cheeks to the rake without stretching the bond.
  for (const right of [false, true]) {
    const x = right ? w : 0;
    const a = f.point(x, right ? 0 : -depth), b = f.point(x, right ? -depth : 0);
    const cheek = brickPanel(depth, high - low, red);
    const { position, uv } = cheek.attributes;
    const rear = right ? 0 : 1, side = right ? 1 : -1;
    position.setX(rear, side * (depth / 2 - ridge));
    uv.setX(rear, uv.getX(1 - rear) - side * uv.getX(1) * ridge / depth);
    const [cx, cz] = edgeFrame(a, b).point(depth / 2, 0.017);
    bricks.add(cheek, cx, (low + high) / 2, cz, Math.atan2(b[1] - a[1], a[0] - b[0]));
  }

  // Four pans per window bay. Fold the two outside seams down over
  // the brick ends and catch the low edge in a narrow box gutter.
  const pitch = (high - low) / (depth - ridge);
  roofSheets(decks, rect(-0.06, w + 0.06, -ridge, -depth), low + 0.038, 2, 0.71, pitch);
  for (let i = 0; i <= 20; i++) {
    const end = i === 0 || i === 20;
    const x = w * i / 20, half = end ? 0.084 : 0.022;
    const seam = d => rect(x - half, x + half, 0.024 - d, -d - (end ? 0.17 : 0.073));
    mass.loft(seam(depth), seam(ridge), low, high, bronze, { cap: true, soffit: true });
  }
  band(-0.09, w + 0.09, low - 0.085, low - 0.014, -depth, slate, -depth - 0.21);
  // Leave a spillway at each end onto the falling shop roof.
  band(0.12, w - 0.12, low - 0.014, low + 0.054, -depth - 0.16, bronze, -depth - 0.21);
  for (const x of [-0.09, w + 0.05]) {
    band(x, x + 0.04, low - 0.014, low + 0.054, -depth, bronze, -depth - 0.21);
  }
}

export function southEdge(mass, bricks, decks, b, glass, shingles) {
  const { id } = b;
  const row = southRows.has(id);
  const spec = blocks.get(id);
  if (!row && !spec) return false;
  const rowTone = row && [red, brick[2], red, brown][id % 4];
  const garden = gardenWalls(id, b.ring);
  const boulevard = boulevardRows.includes(id);
  if (boulevard || longRows.has(id) || salterRows.has(id) || garden) {
    const walls = boulevard ? stairWalls(rowPlan(b.ring)) : garden ?? rowPlan(b.ring);
    const layout = longRows.has(id) ? nicholsonPlan(walls, id) : { walls };
    const top = 5.96, rise = 1.08;
    const tone = boulevard ? rowTone : (id % 2 ? red : brown);
    if (boulevard) boulevardWalls(mass, glass, bricks, walls, tone, top, id);
    else nicholsonWalls(mass, glass, bricks, layout, tone, top, id);
    gable(mass, layout.walls, top, rise, tone);
    stairRoof(mass, bricks, shingles, layout.walls, top, rise, tone, interval);
    // Stop the shade at the cut gables. Keep the plan and collision
    // strips on the original survey lines.
    return saintPaulRows.includes(id) ? { shadowWalls: walls } : true;
  }
  const stepped = id === 407402631, granby = id === 407402634;
  let ring = b.ring;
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
  const [top, tone] = row ? [6.7, rowTone] : spec;
  // Recess the openings in the shell. The roof and continuous
  // crown still follow the original mapped frontage.
  let entry;
  if (id === 407402789) return slipLaneShop(mass, glass, bricks, decks, b, top, tone);
  const cornerShop = id === 407401841, laneShop = id === 407403058, garage = id === 407403164;
  const wilson = id === 407402639, addison = id === 407401767;
  if (wilson) entry = workshopCorner(mass, glass, bricks, b, top, tone);
  if (cornerShop) {
    const display = brickDisplays(mass, glass, bricks, shopEntry(b), workshopFoot, tone);
    entry = boulevardYard(mass, bricks, ring, display, workshopFoot, tone);
    yardParapets(mass, bricks, ring, top, tone);
  }
  if (laneShop) {
    const layout = shopEntry(b);
    entry = brickDisplays(mass, glass, bricks, layout, top, tone);
    const front = face(mass, layout.point(0), layout.point(layout.end));
    shopThreshold(mass, front, layout.x);
    laneGrille(front, layout.x);
  }
  if (id === 407401734) {
    const layouts = [0, 1, 2].map(side => shopEntry(b, side));
    entry = roundedShop(mass, glass, bricks, decks, ring, layouts, top, tone);
  }
  if (addison || garage) {
    const display = garage ? null : brickDisplays(mass, glass, bricks, shopEntry(b), top, tone, 0.23);
    entry = addisonBays(mass, bricks, b, display, top, tone);
    if (display) {
      // At the outside corner each jamb ends 0.26 m from the
      // adjacent wall. Keep both recesses inside that distance.
      const side = brickDisplays(mass, glass, bricks, shopEntry(b, 1), top, tone, 0.23);
      entry.displays = { [side.edge]: side };
      entry.cuts[side.edge] = side.returns;
      entry.windows = workshopCourt(mass, bricks, glass, ring, entry.cuts, top, tone);
    }
  }
  if (laneShop || garage) entry = yardWindows(mass, bricks, glass, ring, top, tone, entry, garage);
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
  const factory = wilson || cornerShop;
  if (factory) workshopBlock(mass, bricks, glass, ring, top, tone, cuts, walls);
  else mass.block(walls, { top, tone, roof: row ? slate : roofs[1] });
  // The shops close up above their awnings. The coping follows the
  // original street line while the plinth turns into the doorway.
  const whole = factory || entry?.loading || id === 407401734 || laneShop || id === 407247287;
  const crown = stepped ? b.ring : whole ? ring : walls;
  // The Addison openings already carry running bond on their
  // piers and returns. Only the two solid wall sections need a skin.
  if (addison) ring.forEach((a, i) => {
    if (!cuts[i]) brickFace(bricks, a, ring[(i + 1) % ring.length], top, tone);
  });
  walls.forEach((a, i) => {
    const end = walls[(i + 1) % walls.length];
    if (!factory && !addison) brickFace(bricks, a, end, top, tone);
    mass.panel(a, end, 0, 0.38, bronze, 0.034, stone);
    if (i < crown.length) {
      mass.panel(crown[i], crown[(i + 1) % crown.length], top - (row ? 0.19 : 0.34), top, cornice, 0.034, row ? bronze : lintel);
    }
  });
  const outline = row ? rowPlan(ring) : ring;
  southFronts(mass, glass, outline, id, top, row, entry);
  if (row) {
    gable(mass, outline, top, 1.78, tone);
    rowRoof(shingles, outline, top, interval);
    return true;
  }
  if (granby) {
    granbyRoof(mass, bricks, decks, ring, top, tone, shopEntry(b));
    return { shadowWalls: ring };
  }
  if (laneShop) {
    shopRoof(mass, bricks, decks, ring, top, tone);
    return true;
  }
  if (garage) {
    // The low edge drains to the parking side. Centre the bank of
    // pitched lights between the two short walls, behind the coping.
    roofSheets(decks, ring, top + 0.024, 3, 0.94, 0.021);
    const end = face(mass, ring[0], ring[1]);
    const offset = 4.37 - edgeFrame(ring[1], ring[2]).length / 2;
    const axis = face(mass, end.point(0, offset), end.point(end.length, offset));
    roofLight(mass, axis, axis.length / 2, top);
    return true;
  }
  // Keep the high side of the Wilson roof below the monitor sills.
  if (wilson) shopRoof(mass, bricks, decks, ring, top, tone, 0.009);
  else if (b.area > 180) roofSheets(decks, b.ring, top + 0.024, 0, 0.94);

  // Dimensions along a mapped wall and back into its footprint.
  const bay = (i, left, right, near, far) =>
    face(mass, b.ring[i], b.ring[(i + 1) % b.ring.length]).rect(left, right, -near, -far);
  const step = (outline, high, finish) => {
    if (cornerShop || wilson || addison || stepped) {
      const cuts = [];
      upperLights(mass, glass, outline, top, high, id, bricks, finish, cuts);
      mass.block(cuts, { base: top, top: high, tone: finish, roof: roofs[0], edges: false });
      if (stepped) shopRoof(mass, bricks, decks, outline, high, finish);
      else if (addison) addisonRoof(mass, glass, bricks, decks, outline, high, finish);
      else monitorRoof(mass, bricks, decks, outline, high, finish);
      return;
    }
    mass.block(outline, { base: top, top: high, tone: finish, roof: roofs[0] });
    outline.forEach((p, i) => {
      const q = outline[(i + 1) % outline.length];
      if (finish !== precast) brickFace(bricks, p, q, high, finish, top);
      mass.panel(p, q, high - 0.24, high, cornice, 0.035, lintel);
    });
    upperLights(mass, glass, outline, top, high, id, bricks, finish);
    roofSheets(decks, outline, high + 0.024, 0);
  };
  switch (id) {
    case 407401841: step(bay(10, 3, 39, 2, 10), 10.26, brown); break;
    case 407402631: // The three bays step down to the shallow end.
      step(bay(11, 10.8, 18.2, 0.5, 12.6), 6.52, clay);
      step(bay(11, 21.1, 28.5, 0.5, 15.7), 7.44, buff);
      break;
    case 407401767: step(bay(7, 1.2, 16.4, 0.8, 19.6), 8.48, buff); break;
    case 407402639: step(bay(3, 1.4, 17.58, 1.2, 8.3), 9.75, brown); break;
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
