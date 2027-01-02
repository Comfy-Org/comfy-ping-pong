import { FRONTAGE as t } from '../materials.js';
import { around, brickFace, face, lights } from './StreetFront.js';
import { banks } from '../props/WalkRuns.js';
import { civicDepth, civicLayout } from './CityHallFronts.js';
import { visitorHalf, visitorPost } from './VisitorEntry.js';
import { doors } from './NorthTrim.js';
import { circle } from './MemorialDome.js';

// The short City Hall frontage has one entrance bay. Use the same
// four corners for the brick opening, the glazing and the threshold.
const mouth = 1.91, canopyBase = 3.29;
function vestibule({ point }, x) {
  return [point(x - mouth), point(x - 1.21, -0.78), point(x + 1.21, -0.78), point(x + mouth)];
}

export function civicShell(mass, bricks, ring, top, tone, spans) {
  const outline = [];
  for (const [i, a] of ring.entries()) {
    outline.push(a);
    if (i < 1 || i > 3) continue;
    const b = ring[i + 1], span = spans[i];
    const wall = face(mass, a, b);
    wall.panel(0, wall.length, top - 0.44, top, t.cornice, 0.056, t.lintel);
    if (i !== 2) wall.panel(0, wall.length, 0, 0.58, t.bronze, 0.056, t.stone);
    // Brick UVs run from the far end of each street face.
    const skin = (l, r, base, head) => brickFace(bricks, wall.point(l), wall.point(r),
      head, tone, base, { offset: wall.length - r, rise: base });
    let start = 0;
    for (const bay of civicLayout(span.wall.length)) {
      const x = span.start + bay.x, l = x - bay.half, r = x + bay.half;
      const depth = i === 2 ? 0.84 : civicDepth;
      const [left, right, backRight, backLeft] = wall.rect(l, r, 0, -depth);
      outline.push(left, backLeft, backRight, right);
      skin(start, l, 0, top);
      start = r;

      // The vestibule steps farther in than the triplet above it.
      // Close the difference behind the upper frame and retain the
      // original splayed returns below the canopy.
      const base = i === 2 ? canopyBase : 0;
      if (i === 2) {
        mass.block([left, ...vestibule(wall, x), right, backRight, backLeft], { top: base, tone, edges: false });
        wall.band(l, r, 4.66, top - 0.57, -civicDepth, tone, -depth);
        for (const [u, v] of [[0, x - mouth], [x + mouth, wall.length]]) {
          wall.panel(u, v, 0, 0.58, t.bronze, 0.056, t.stone);
          skin(Math.max(l, u), Math.min(r, v), 0, base);
        }
      }
      wall.band(l, r, base, 4.66, 0, tone, -depth);
      wall.band(l, r, top - 0.57, top, 0, tone, -depth);
      skin(l, r, base, 4.66);
      skin(l, r, top - 0.57, top);
    }
    skin(start, wall.length, 0, top);
  }
  mass.block(outline, { top, tone, roof: t.roofs[1] });

  // Turn the four coping courses together over the avenue corners.
  // Stop the returns where the detailed bays meet the survey rim.
  const last = spans[3].wall;
  const run = [spans[1].wall.point(0), ring[2], ring[3], last.point(last.length)];
  const edges = [];
  banks(mass, edges, run, 0, [1], false);
  const { stations } = edges[0];
  for (const [base, head, front, back, finish] of [
    [-0.57, -0.28, 0.22, 0, t.precast], [-0.28, -0.19, 0.31, 0, t.bronze],
    [-0.19, 0.16, 0.42, -0.32, t.lintel], [0.16, 0.24, 0.46, -0.38, t.slate],
  ]) {
    const rim = [...stations.map(at => at(front)), ...stations.map(at => at(back)).reverse()];
    mass.block(rim, { base: top + base, top: top + head, tone: finish, edges: false, soffit: true });
  }
}

// Carry the transom and kick plates around both splayed returns.
// The separate faces let each pane pick up its own reflection.
export function entranceLights(mass, glass, f, x, pitch) {
  const { point, band, panel } = f, half = pitch / 2, metal = t.slate;
  const [l, a, b, r] = vestibule(f, x);
  const back = face(mass, a, b), mid = back.length / 2;
  lights(glass, back, 0, back.length, 0.04, 2.47, 2, metal);
  lights(glass, back, 0, back.length, 2.47, canopyBase, 2, metal, 2);
  doors(back, mid, 1.13, t.bronze);
  back.band(0, back.length, 2.48, 2.61, 0.188, metal);
  for (const sign of [-1, 1]) {
    const u = x + sign * (half - 0.253);
    band(u - 0.091, u + 0.091, 1.58, 2.19, 0.347, metal, 0.187);
    panel(u - 0.063, u + 0.063, 1.67, 2.1, t.shop, 0.356);
    for (const y of [1.62, 2.1]) band(u - 0.121, u + 0.121, y, y + 0.043, 0.379, metal, 0.205);
    const d = mid + sign * 0.565;
    back.panel(d - 0.51, d + 0.51, 0.29, 0.416, metal, 0.128);
    back.panel(d - 0.51, d + 0.51, 0.89, 0.962, metal, 0.132);
  }
  const jamb = half - 0.394;
  const sides = [[point(x - jamb), l, 2], [l, a, 1], [b, r, 1], [r, point(x + jamb), 2]];
  for (const [i, [start, end, panes]] of sides.entries()) {
    const side = face(mass, start, end), w = side.length;
    lights(glass, side, 0, w, 0.54, 2.5, panes, metal, i);
    lights(glass, side, 0, w, 2.5, canopyBase, panes, metal, i + 1);
    side.band(0, w, 0, 0.56, 0.145, metal);
    side.panel(0.062, w - 0.062, 0.145, 0.486, t.recess, 0.156);
    side.band(0, w, 0.544, 0.602, 0.17, t.silver);
    side.band(0, w, 2.482, 2.61, 0.158, metal);
    for (let k = 0; k <= panes; k++) {
      const u = w * k / panes;
      side.band(u - 0.041, u + 0.041, 0.56, canopyBase, 0.132, metal);
    }
  }
  mass.block([r, b, a, l], { top: 0.052, tone: t.cornice, roof: t.precast, edges: false });
  // Three stone flags lead to a shallow scraper grille under cover.
  const slab = 2 * mouth / 3;
  for (let i = 0; i < 3; i++) {
    const u = x - mouth + i * slab;
    mass.loft(f.rect(u, u + slab, 0.76, 0), f.rect(u + 0.009, u + slab - 0.009, 0.75, 0.01),
      0, 0.036, t.precast, { cap: true });
  }
  band(x - 1.09, x + 1.09, 0.052, 0.059, -0.058, metal, -0.586);
  for (let i = 0; i < 9; i++) {
    const d = -0.092 - i * 0.055;
    band(x - 1.064, x + 1.064, 0.059, 0.066, d, t.silver, d - 0.023);
  }

  // Box the underside of the canopy between bronze ribs, with a
  // recessed light in each of the three central coffers.
  mass.block([r, b, a, l], { base: 3.247, top: canopyBase, tone: t.lintel, soffit: true, edges: false });
  const bay = (pitch * 0.82 + 0.32) / 7;
  for (let i = -3; i <= 3; i++) {
    const u = x + i * bay;
    band(u - bay / 2 + 0.034, u + bay / 2 - 0.034, 3.246, canopyBase, 1.144, t.lintel, 0.1);
    if (Math.abs(i) > 1) continue;
    band(u - 0.135, u + 0.135, 3.224, 3.246, 0.756, metal, 0.486);
    band(u - 0.091, u + 0.091, 3.216, 3.224, 0.712, t.shop, 0.53);
  }
}

// The entry glazing projects beyond the panelled wings and continues
// above their copings. Turn the outer lights around both corners, then
// carry the shorter panes back to the rear of the roof monitor.
const projection = 0.62, monitorBack = -3.38;
function clerestory(mass, glass, wall, eaves, top) {
  const x = wall.length / 2, left = x - visitorHalf, right = x + visitorHalf;
  const f = face(mass, wall.point(0, projection), wall.point(wall.length, projection));
  const { band } = f;
  const ring = wall.rect(left, right, projection, monitorBack);
  mass.block(ring, { base: eaves, top: top - 0.19, tone: t.slate, edges: false });
  wall.band(left, right, 5.18, eaves, projection, t.slate);
  for (const [a, b] of [[ring[1], ring[2]], [ring[3], ring[0]], [ring[2], ring[3]]]) {
    const side = face(mass, a, b);
    const n = Math.round(side.length / 0.8);
    lights(glass, side, 0, side.length, eaves, top - 0.19, n, t.slate, 2);
    for (let j = 0; j <= n; j++) {
      const u = side.length * j / n;
      side.band(u - 0.032, u + 0.032, eaves, top - 0.19, 0.112, t.silver);
    }
    for (const y of [eaves, top - 0.73, top - 0.278]) {
      side.band(0, side.length, y, y + 0.075, 0.124, t.silver);
    }
  }
  for (const u of [left, right]) {
    const front = wall.point(u, projection), back = wall.point(u, 0.105);
    const side = u === left ? face(mass, back, front) : face(mass, front, back);
    lights(glass, side, 0, side.length, 5.18, eaves, 1, t.slate, 1);
    for (const y of [5.18, 5.64]) side.band(0, side.length, y, y + 0.075, 0.124, t.silver);
    wall.band(u - 0.053, u + 0.053, 5.18, top - 0.19, projection + 0.13, t.silver, projection - 0.08);
  }
  lights(glass, f, left, right, 5.18, top - 0.18, 8, t.silver, 1);
  for (const y of [5.64, top - 0.73]) band(left, right, y, y + 0.075, 0.15, t.silver);
  for (let j = 0; j <= 8; j++) {
    const u = left + (right - left) * j / 8;
    band(u - 0.031, u + 0.031, 5.18, top - 0.19, 0.158, t.silver);
  }
  clerestoryPortal(f, x, top);
  for (const s of [-1, 1]) {
    const post = x + s * visitorPost;
    band(post - 0.108, post + 0.108, 5.18, top - 0.19, 0.751, t.paint[0], 0.534);
    band(post - 0.151, post + 0.151, 5.18, 5.302, 0.801, t.silver, 0.467);
    for (const y of [5.64, top - 0.73]) {
      band(post - 0.049, post + 0.049, y, y + 0.075, 0.572, t.silver, 0.107);
    }
  }
}

// The visitor centre photographs show an uninterrupted metal roof
// above a glazed clerestory. The long ridge behind it is a separate
// volume. Keep the tip and the rear corners inside the survey.
export function annexRoof(mass, glass, wall, eaves) {
  const { length, rect, band } = wall;
  const base = eaves + 1.38;
  clerestory(mass, glass, wall, eaves, base);
  const x = length / 2;
  const half = 5.23, front = 3.09, back = -4.22;
  const rim = d => rect(x - half - d, x + half + d, front + d, back - d);
  mass.loft(rim(0), rim(0.36), base - 0.19, base + 0.13, t.wilsonSage, { soffit: true });
  mass.block(rim(0.36), { base: base + 0.13, top: base + 0.24, tone: t.patina, edges: false });
  band(x - 5.59, x + 5.59, base + 0.16, base + 0.214, 3.486, t.silver, 3.42);
  // Each soffit corner has a diagonal joint from the folded edge
  // to the glazing. Pair the two cuts at the same point along that
  // diagonal, even on the shallower overhang behind the glass.
  const fold = (foot, head) => mass.loft(foot, head, base - 0.204, base + 0.13, t.patina);
  const seam = (l, r, near, far) => band(l, r, base - 0.204, base - 0.187, near, t.patina, far);
  const overhang = half - visitorHalf;
  for (let j = -12; j <= 12; j++) {
    const side = Math.max(0, Math.abs(j) - 8) / 5;
    const u = x + (side ? Math.sign(j) * (visitorHalf + overhang * side) : j * visitorHalf / 8);
    const near = projection + (front - projection) * side;
    const far = monitorBack + (back - monitorBack) * side;
    seam(u - 0.009, u + 0.009, front, near);
    seam(u - 0.009, u + 0.009, far, back);
    band(u - 0.014, u + 0.014, base + 0.238, base + 0.279, 3.38, t.patina, -4.51);
    const strip = d => rect(u - 0.009, u + 0.009, d, d - 0.021);
    fold(strip(front), strip(front + 0.37));
    fold(strip(back + 0.021), strip(back - 0.35));
  }
  for (const sign of [-1, 1]) {
    const edge = x + sign * half, post = x + sign * visitorHalf;
    const strip = (u, v) => rect(u - 0.013, u + 0.013, v + 0.009, v - 0.009);
    const across = (v, run) => {
      const u = edge - sign * run;
      seam(Math.min(u, edge), Math.max(u, edge), v + 0.009, v - 0.009);
      fold(strip(edge, v), strip(edge + sign * 0.36, v));
    };
    for (const [v, d, out] of [[front, projection, 0.36], [back, monitorBack, -0.36]]) {
      const mitre = face(mass, wall.point(edge, v), wall.point(post, d));
      mitre.band(0, mitre.length, base - 0.21, base - 0.187, 0.014, t.patina, -0.014);
      fold(strip(edge, v), strip(edge + sign * 0.36, v + out));
      for (let i = 1; i < 5; i++) across(v + (d - v) * i / 5, overhang * i / 5);
    }
    for (let i = 0; i <= 10; i++) across(monitorBack + (projection - monitorBack) * i / 10, overhang);
    const hem = edge + sign * 0.378;
    band(hem - 0.018, hem + 0.018, base + 0.16, base + 0.214, 3.486, t.silver, -4.58);
  }
  // The two deeper ribs land on the white clerestory posts. Taper
  // their undersides towards the folded lip of the cantilever.
  for (const sign of [-1, 1]) {
    const u = x + sign * visitorPost;
    const rib = d => rect(u - 0.082, u + 0.082, d, projection + 0.136);
    mass.loft(rib(projection + 0.8), rib(2.974), base - 0.52, base - 0.259, t.paint[0], { soffit: true });
    band(u - 0.119, u + 0.119, base - 0.26, base - 0.185, 2.99, t.silver, projection + 0.121);
    band(u - 0.166, u + 0.166, base - 0.567, base - 0.482, projection + 0.831, t.silver, projection + 0.446);
  }
}

// The white portal stands forward of the continuous glass screen.
// Return the jambs and head to the mullions, leaving a dark reveal
// around the centre lights and a narrow glazed strip on either side.
function clerestoryPortal({ band, panel }, x, top) {
  const span = visitorPost, head = top - 0.5;
  band(x - span - 0.146, x + span + 0.146, head - 0.32, head, 0.823, t.lintel, 0.122);
  band(x - span, x + span, head - 0.394, head - 0.32, 0.654, t.slate, 0.084);
  band(x - span, x + span, 5.19, 5.31, 0.557, t.silver, 0.1);
  for (const sign of [-1, 1]) {
    const post = x + sign * span, inner = post - sign * 0.146;
    band(post - 0.101, post + 0.101, 5.28, head - 0.32, 0.546, t.paint[0], 0.083);
    band(inner - 0.045, inner + 0.045, 5.31, head - 0.394, 0.49, t.slate, 0.089);
    const stile = x + sign * 1.605;
    panel(stile - 0.041, stile + 0.041, 5.31, head - 0.394, t.slate, 0.175);
  }
}

// The tall cases project individually from the pale wall. Set the
// unlettered glass into dark gaskets between the folded metal returns.
function displayCase(glass, { band, point }, l, r, tint) {
  band(l, r, 0.58, 0.92, 0.282, t.precast);
  band(l - 0.034, r + 0.034, 0.58, 0.65, 0.337, t.lintel);
  band(l, r, 4.13, 4.53, 0.291, t.paint[0]);
  band(l - 0.018, r + 0.018, 4.53, 4.586, 0.347, t.silver);
  band(l, r, 4.085, 4.13, 0.338, t.silver, 0.179);
  band(l + 0.092, r - 0.092, 4.069, 4.085, 0.313, t.shop, 0.261);
  for (const x of [l, r - 0.047]) {
    band(x, x + 0.047, 0.92, 4.13, 0.263, t.silver, 0.052);
  }
  band(l + 0.047, r - 0.047, 0.92, 4.13, 0.21, t.slate, 0.08);
  glass.panel(point(l + 0.072), point(r - 0.072), 0.954, 4.057,
    t.windows[2], 0.226, t.officeGlass[tint]);
}

function displayWing(glass, f, end) {
  const { band, panel } = f;
  const pitch = end / 3, split = 2 * pitch;
  band(0, end, 0.04, 0.48, 0.119, t.recess);
  band(0, split, 0.48, 4.89, 0.086, t.paint[0]);
  for (let i = 0; i < 2; i++) {
    const mid = (i + 0.5) * pitch;
    displayCase(glass, f, mid - 0.59, mid + 0.59, i);
  }
  panel(pitch - 0.012, pitch + 0.012, 0.48, 4.89, t.cornice, 0.093);

  // The bay beside the stair is continuous with the glazed return.
  // Carry its transom and sill round the corner, behind the stair rail.
  band(split, end, 0.48, 0.96, 0.194, t.precast);
  band(split, end, 0.86, 0.96, 0.268, t.lintel);
  lights(glass, f, split, end, 0.96, 4.76, 2, t.silver, 2);
  for (const u of [split + 0.035, (split + end) / 2, end - 0.035]) {
    band(u - 0.035, u + 0.035, 0.96, 4.76, 0.151, t.paint[0]);
  }
  band(split, end, 3.52, 3.62, 0.14, t.paint[0]);
  band(split, end, 4.76, 4.89, 0.183, t.silver);
}

// From the forecourt the solid panelled wing is on the viewer's left
// (the high end of the wall). Keep the pale field free of lettering.
// Opposite it the tall display cases stand off the recessed plinth.
function forecourtWings(glass, f, left, right, w, top) {
  const { band, panel } = f;
  for (const [a, b] of [[0, left], [right, w]]) {
    // Carry the folded edge around the smooth soffits flanking the
    // ribbed entrance. Centre a downlight over each display position.
    band(a, b, 4.823, 4.895, 1.56, t.paint[0], 1.472);
    for (let j = 0; j < 3; j++) {
      const u = a + (j + 0.5) * (b - a) / 3;
      band(u - 0.24, u + 0.24, 4.854, 4.894, 0.964, t.silver, 0.771);
      band(u - 0.19, u + 0.19, 4.845, 4.861, 0.922, t.shop, 0.813);
    }
    band(a, b, 5.18, top - 0.09, 0.124, t.paint[0]);
    band(a, b, top - 0.09, top + 0.07, 0.186, t.silver, -0.14);
    for (let i = 1; i < 4; i++) {
      const u = a + (b - a) * i / 4;
      panel(u - 0.014, u + 0.014, 5.18, top - 0.09, t.cornice, 0.136);
    }
  }
  band(right, w, 0.05, 4.89, 0.178, t.paint[0]);
  band(right, w, 0.04, 0.28, 0.214, t.cornice);
  for (let i = 1; i < 4; i++) {
    const u = right + (w - right) * i / 4;
    panel(u - 0.012, u + 0.012, 0.28, 4.89, t.cornice, 0.19);
  }
  displayWing(glass, f, left);
}

// The upper portal bridges the recessed stairs. The display cases
// either side of the entrance stay on the original building line.
export function visitorFront(glass, f, front, top) {
  const { length: w, band, panel } = f, x = w / 2;
  const left = x - visitorHalf, right = x + visitorHalf;
  panel(0, w, front ? 4.89 : 0.04, top, t.paint[0], 0.029);
  band(0, w, 4.89, 5.08, front ? 1.57 : 0.291, t.lintel);
  band(0, w, 5.08, 5.18, front ? 1.61 : 0.322, t.silver);
  if (!front) {
    const count = Math.max(1, Math.round(w / 2.27)), pitch = w / count;
    band(0, w, 0.07, 0.53, 0.159, t.cornice);
    band(0, w, 5.18, top - 0.09, 0.124, t.precast);
    band(0, w, top - 0.09, top + 0.07, 0.186, t.silver, -0.14);
    for (let j = 0; j < count; j++) {
      const u = j * pitch, l = u + 0.215, r = u + pitch - 0.215;
      lights(glass, f, l, r, 0.64, 4.51, 2, t.silver, j);
      band(l - 0.076, r + 0.076, 0.51, 0.658, 0.29, t.lintel);
      band(l - 0.076, r + 0.076, 4.49, 4.601, 0.252, t.precast);
      const mid = (l + r) / 2;
      band(mid - 0.032, mid + 0.032, 0.66, 4.5, 0.118, t.silver);
      band(l, r, 3.894, 3.96, 0.147, t.silver);
      band(l - 0.089, l, 0.66, 4.53, 0.144, t.lintel);
      band(r, r + 0.089, 0.66, 4.53, 0.144, t.lintel);
      for (const d of [u, u + pitch / 2]) panel(d, d + 0.028, 5.19, top - 0.09, t.cornice, 0.136);
    }
    return;
  }
  forecourtWings(glass, f, left, right, w, top);
  // Ribbed metal soffit with a folded edge and inset downlights.
  band(left, right, 4.872, 4.895, 1.48, t.roofs[1], 0.23);
  for (let i = -16; i <= 16; i++) {
    const u = x + i * 0.19;
    band(u - 0.012, u + 0.012, 4.854, 4.876, 1.47, t.silver, 0.235);
  }
  band(left, right, 4.823, 4.895, 1.56, t.paint[0], 1.472);
  for (const s of [-1, 1]) {
    for (const d of [0.81, 2.19]) {
      const u = x + s * d;
      band(u - 0.101, u + 0.101, 4.807, 4.879, 1.14, t.slate, 0.929);
      band(u - 0.077, u + 0.077, 4.798, 4.81, 1.112, t.shop, 0.957);
    }
  }
}

// Keep the hotel plant back from the street parapet, on the short
// return of the L. The far wing continues beyond the modelled area.
export function hotelRoof(mass, { rect, point, band }, top) {
  // A run of removable pavers along the access side of the screen.
  for (let i = 0; i < 14; i++) {
    const x = 5.42 + i * 0.7;
    band(x, x + 0.68, top + 0.038, top + 0.101, -7.58, t.cornice, -8.45);
  }
  const rim = d => rect(5.7 - d, 14.9 + d, -3.4 + d, -7.16 - d);
  mass.block(rim(0.18), { base: top, top: top + 0.19, tone: t.slate, edges: false });
  mass.block(rim(0), { base: top + 0.19, top: top + 1.79, tone: t.recess, roof: t.roofs[1], edges: false });
  around(mass, rim(0), ({ length: w, band }) => {
    for (let i = 0; i < 8; i++) {
      const h = top + 0.29 + i * 0.18;
      band(0, w, h, h + 0.09, 0.082, t.silver);
    }
    const n = Math.round(w / 2);
    for (let i = 0; i < n; i++) {
      const x = i * w / n;
      band(x - 0.067, x + 0.067, top + 0.18, top + 1.77, 0.107, t.cornice, -0.11);
    }
    band(-0.12, w + 0.12, top + 1.71, top + 1.84, 0.13, t.precast, -0.13);
  });

  // Three round exhaust guards sit just above the louvred housing.
  for (const x of [7.4, 10.3, 13.2]) {
    const centre = point(x, -5.28);
    const disk = (r, base, high, tone) => mass.block(circle(centre, r, 20),
      { base: top + base, top: top + high, tone, edges: false });
    disk(1.09, 1.79, 1.94, t.silver);
    disk(0.99, 1.94, 1.96, t.tires);
    for (let i = -4; i <= 4; i++) {
      const d = i * 0.21, half = Math.sqrt(1 - d * d);
      band(x - half, x + half, top + 1.96, top + 2.01, d - 5.25, t.slate, d - 5.31);
    }
    disk(0.22, 2.01, 2.07, t.silver);
  }
}
