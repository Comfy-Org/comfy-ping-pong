import { FRONTAGE as t } from '../materials.js';
import { bar } from './NorthTrim.js';
import { brickFace, face, lights } from './StreetFront.js';
import { topLight } from './Yarmouth.js';

// Both short ends of the workshop share a shallow pitch. The rake
// follows the existing ridge and ends behind the projecting coping.
export function endGable(mass, f, top) {
  const { length, band, panel } = f, x = length / 2;
  for (const u of [0, length]) {
    bar(mass, f, u, top, x, top + 1.21, 0.116, 0.169, t.slate);
    bar(mass, f, u, top - 0.11, x, top + 1.1, 0.095, 0.128, t.precast);
  }
  band(x - 0.691, x + 0.691, top + 0.195, top + 0.775, 0.119, t.precast);
  panel(x - 0.613, x + 0.613, top + 0.26, top + 0.71, t.recess, 0.125);
  for (let j = 0; j < 4; j++) {
    const y = top + 0.285 + j * 0.105;
    band(x - 0.605, x + 0.605, y, y + 0.046, 0.19, t.bronze, 0.116);
  }
  band(x - 0.745, x + 0.745, top + 0.136, top + 0.211, 0.204, t.lintel);
}

// Stitch the canvas from the wall flashing down to the folded valance.
function awning(mass, { band, rect }, l, r, high) {
  const y = high - 0.29;
  band(l - 0.17, r + 0.17, high + 0.35, high + 0.407, 0.205, t.silver);
  band(l - 0.16, r + 0.16, y - 0.184, y - 0.147, 1.245, t.lintel, 1.213);
  for (let j = 1; j < 6; j++) {
    const u = l - 0.16 + j * (r - l + 0.32) / 6;
    const fold = d => rect(u - 0.012, u + 0.012, d, d - 0.04);
    mass.loft(fold(1.251), fold(0.161), y, high + 0.36, t.slate);
  }
}

// The smaller shop doors have narrower kick plates and separately
// glazed sidelights. Fit the rail heights to the low shop as well.
export function shopJoinery(mass, f, l, r, high, frame, panes, entry, inset) {
  const { band, panel } = f, x = (l + r) / 2;
  const rail = high - 0.69;
  for (let j = 1; j < panes; j++) {
    const u = l + j * (r - l) / panes;
    band(u - 0.033, u + 0.033, rail + 0.13, high, 0.143, frame);
  }
  if (!entry) {
    // The transom stays at the brick line. Below it the short bars
    // meet the recessed display rail, including on the Salter return.
    const back = inset?.displayWall;
    if (!back) panel(l, r, rail - 0.472, rail - 0.427, frame, 0.116);
    for (let j = 0; j < panes; j++) {
      const u = l + (j + 0.5) * (r - l) / panes;
      if (back) back.band(u - 0.02, u + 0.02, inset.displayRail, rail, 0.124, frame);
      else panel(u - 0.02, u + 0.02, rail - 0.427, rail, frame, 0.124);
    }
    return;
  }
  awning(mass, f, l, r, high);
  // The splayed entrance already has stays on its outer jambs.
  if (inset) return;
  const y = high - 0.29;
  for (const u of [l, r]) {
    const arm = d => f.rect(u - 0.029, u + 0.029, d, d - 0.067);
    mass.loft(arm(0.16), arm(1.136), y - 0.264, y - 0.054, t.bronze);
    band(u - 0.05, u + 0.05, y - 0.071, y, 1.19, t.bronze, 0.082);
  }
  for (const s of [-1, 1]) {
    const leaf = x + s * 0.485, jamb = x + s * 0.97;
    const a = s < 0 ? l : jamb, b = s < 0 ? jamb : r;
    band(leaf - 0.433, leaf + 0.433, 0.96, 1.045, 0.138, frame);
    panel(leaf - 0.419, leaf + 0.419, 0.109, 0.258, t.silver, 0.132);
    band(a, b, 0.09, 0.48, 0.147, frame);
    panel(a + 0.093, b - 0.093, 0.163, 0.401, t.recess, 0.16);
    band(a, b, 0.453, 0.543, 0.194, t.precast);
    band(a, b, 0.96, 1.045, 0.135, frame);
    band(jamb - 0.046, jamb + 0.046, high - 0.83, rail, 0.143, frame);
    const pier = s < 0 ? l - 0.074 : r + 0.074;
    band(pier - 0.068, pier + 0.068, 1.62, 2.19, 0.239, frame, 0.163);
    panel(pier - 0.044, pier + 0.044, 1.69, 2.12, t.shop, 0.247, t.lintel);
  }
}

// Three steel casements per masonry opening. The low roof monitors
// have just a transom above the fixed lights. Tip out alternate centre
// vents, keeping the lower ones above head height on the yard walls.
function factorySash(mass, glass, f, x, width, sill, height, index, monitor) {
  const { band, panel } = f;
  const l = x - width / 2, r = x + width / 2, head = sill + height;
  const rail = sill + height * (monitor ? 0.55 : 0.65);
  const pitch = width / 3;
  const open = index % 2 === 0;
  panel(l - 0.058, r + 0.058, sill, head, t.recess, 0.039);
  lights(glass, f, l, r, sill, head, 3, t.slate, index);
  for (let j = 0; j <= 3; j++) {
    const u = l + j * pitch;
    if (j === 0 || j === 3) band(u - 0.034, u + 0.034, sill, head, 0.131, t.slate);
    else panel(u - 0.034, u + 0.034, sill, head, t.slate, 0.117);
    if (j === 3) break;
    const mid = u + pitch / 2;
    panel(mid - 0.018, mid + 0.018, sill, open && j === 1 ? rail : head, t.slate, 0.092);
  }
  band(l, r, rail, rail + 0.071, 0.149, t.slate);
  if (open) {
    // Shade the glass behind the tipped sash, visible from below.
    panel(x - pitch / 2 + 0.03, x + pitch / 2 - 0.03, rail, head, t.recess, 0.085);
    topLight(mass, f, x, pitch / 2 - 0.054, rail, head);
  }
  if (!monitor) {
    const mid = (sill + rail) / 2;
    panel(l, r, mid, mid + 0.043, t.slate, 0.106);
  }
}

export function factoryLight(mass, glass, f, x, width, sill, height, index, monitor = false) {
  const { band } = f;
  const l = x - width / 2, r = x + width / 2, head = sill + height;
  factorySash(mass, glass, f, x, width, sill, height, index, monitor);
  band(l - 0.118, r + 0.118, sill - 0.135, sill, 0.224, t.lintel);
  band(l - 0.076, r + 0.076, sill - 0.19, sill - 0.135, 0.166, t.cornice);
  factoryHead(f, l, r, head, monitor);
}

function factoryHead({ band }, l, r, head, monitor, depth = 0) {
  band(l - 0.1, r + 0.1, head, head + 0.154, 0.172, t.precast, -depth);
  if (monitor) {
    band(l, r, head + 0.154, head + 0.211, 0.195, t.bronze);
  } else {
    // Paired bearing blocks at the ends of each lintel.
    for (const u of [l, r]) band(u - 0.113, u + 0.113, head - 0.048, head + 0.211, 0.206, t.lintel);
  }
}

// The Wilson and boulevard workshops use the same sloping stone
// section at the upper windows and the shorter roof casements.
function workshopLedge(mass, { rect, band }, l, r, foot, sill, depth) {
  const ledge = out => rect(l - 0.118, r + 0.118, out, -depth);
  band(l - 0.076, r + 0.076, sill - 0.19, sill - 0.135, 0.166, t.cornice);
  band(l - 0.118, r + 0.118, sill - 0.135, foot, 0.224, t.lintel);
  mass.loft(ledge(0.224), ledge(-depth + 0.097), foot, sill, t.lintel, { cap: true });
}

// The pitched monitors on Wilson and the boulevard have deeper
// brick reveals than the low shed. Keep the tipped centre vent just
// outside the brick line, between the projecting piers.
export function monitorLight(mass, glass, bricks, f, x, width, base, top, tone, index) {
  const { point, band, length } = f;
  const depth = 0.3, sill = base + 0.34, head = top - 0.52;
  const l = x - width / 2, r = x + width / 2;
  const a = point(l, -depth), b = point(r, -depth);
  const back = face(mass, a, b);
  factorySash(mass, glass, back, width / 2, width, sill, head - sill, index, true);

  // Turn the running bond from the pier cheeks into the jambs.
  const margin = 0.14;
  for (const u of [l - margin, r]) {
    brickFace(bricks, point(u), point(u + margin), top, tone, base, { offset: length - u - margin });
  }
  brickFace(bricks, point(l, 0.017), a, head, tone, sill, { offset: length - l - depth, rise: 0.34 });
  brickFace(bricks, b, point(r, 0.017), head, tone, sill, { offset: length - r - 0.017, rise: 0.34 });
  for (const [low, high] of [[base, sill - 0.06], [head, top]]) {
    band(l, r, low, high, 0, tone, -depth);
    brickFace(bricks, point(l), point(r), high, tone, low, { offset: length - r, rise: low - base });
  }
  factoryHead(f, l, r, head, true, depth);
  workshopLedge(mass, f, l, r, sill - 0.06, sill, depth);
  back.band(0, width, sill - 0.012, sill + 0.067, 0.142, t.slate);
  return [point(l), a, b, point(r)];
}

// The upper casements have a different rhythm from the shop below.
// Finish the displays at the underside of the sloping stone, then
// start a separate run of brick piers above the awnings.
const workshopSill = 4.74;
export const workshopFoot = workshopSill - 0.066;

export function workshopBlock(mass, bricks, glass, ring, top, tone, cuts, groundWalls) {
  const sill = workshopSill, foot = workshopFoot, head = top - 1.12, depth = 0.49;
  const walls = [];
  ring.forEach((a, i) => {
    const b = ring[(i + 1) % ring.length];
    walls.push(a);
    if (!cuts[i]) {
      brickFace(bricks, a, b, top, tone);
      return;
    }
    const wall = face(mass, a, b);
    const { length, point } = wall;
    const count = Math.round(length / 3.14), pitch = length / count;
    const width = pitch * 0.69;
    const back = face(mass, point(0, -depth), point(length, -depth));
    brickFace(bricks, a, b, top, tone, head, { rise: head });
    // The bond runs from the right jamb. Continue its courses along
    // the short returns until they meet the steel perimeter frame.
    const pier = (l, r) => brickFace(bricks, point(l), point(r), head, tone, foot,
      { offset: length - r, rise: foot });
    let start = 0;
    for (let j = 0; j < count; j++) {
      const x = pitch * (j + 0.5), l = x - width / 2, r = x + width / 2;
      const left = point(l, -depth), right = point(r, -depth);
      walls.push(point(l), left, right, point(r));
      pier(start, l);
      start = r;
      brickFace(bricks, point(l), left, head, tone, sill, { offset: length - l - depth, rise: sill });
      brickFace(bricks, right, point(r), head, tone, sill, { offset: length - r, rise: sill });
      factorySash(mass, glass, back, x, width, sill, head - sill, j, false);

      workshopLedge(mass, wall, l, r, foot, sill, depth);
      back.band(l, r, sill - 0.012, sill + 0.067, 0.142, t.slate);
      factoryHead(wall, l, r, head, false, depth);
    }
    pier(start, length);
  });
  mass.block(groundWalls, { top: foot, tone, edges: false });
  mass.block(walls, { base: foot, top: head, tone, edges: false });
  mass.block(ring, { base: head, top, tone, roof: t.roofs[1] });
}

// Carry the stone belt between the yard piers at the height of the
// shop cornice. Keep the green courses continuous on the curved shop.
export function yardBay(mass, glass, f, x, pitch, top, index) {
  const { band, panel } = f;
  const width = pitch * 0.68, a = x - pitch / 2, b = x + pitch / 2;
  factoryLight(mass, glass, f, x, width, 1.64, 1.76, index);
  if (top > 7) {
    factoryLight(mass, glass, f, x, width, 4.78, top - 5.76, index + 1);
    band(a, b, 3.56, 3.75, 0.122, t.cornice);
    band(a, b, 3.75, 3.81, 0.14, t.precast);
    // Recessed ventilation grille in the brick plinth.
    panel(x - 0.47, x + 0.47, 0.55, 1.04, t.masonry[2], 0.057);
    panel(x - 0.41, x + 0.41, 0.61, 0.98, t.recess, 0.069);
    for (let j = 0; j < 4; j++) {
      const y = 0.64 + j * 0.088;
      panel(x - 0.41, x + 0.41, y, y + 0.035, t.slate, 0.094, t.roofs[1]);
    }
  }
  if (index) {
    const y = top > 7 ? top - 0.45 : 3.71;
    band(a - 0.195, a + 0.195, y - 0.23, y - 0.102, 0.194, t.cornice);
    band(a - 0.223, a + 0.223, y - 0.102, y, 0.238, t.precast);
    band(a - 0.196, a + 0.196, 0.12, 0.53, 0.199, t.stone);
    band(a - 0.217, a + 0.217, 0.53, 0.604, 0.218, t.precast);
  }
}
