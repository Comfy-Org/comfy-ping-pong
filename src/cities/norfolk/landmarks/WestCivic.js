import { Color, Float32BufferAttribute, Shape, ShapeGeometry } from 'three';
import { gardenGallery, gardenWalk } from './StudioGarden.js';
import { topLight } from './Yarmouth.js';
import { bar, doors } from './NorthTrim.js';
import { strips } from '../plan.js';
import { sidewalkCurb } from '../PlazaApproach.js';
import { roofSheets } from './parts.js';
import { around, brickFace, face, lights } from './StreetFront.js';
import { FRONTAGE as t, leafTints } from '../materials.js';

// The entry roof stands proud of the flat side wings. Cut the inner
// gable all the way back to the transom, leaving a plain recessed face.
function hallGable(mass, { band, rect }, x) {
  const red = t.paint[3];
  const back = r => rect(x - r, x + r, 1.36, 0);
  band(x - 1.5, x + 1.5, 3.33, 4.46, 1.36, t.precast);
  mass.loft(back(1.5), back(0.01), 4.46, 5.51, t.precast);
  for (const s of [-1, 1]) {
    const section = (inner, outer, depth, tail = 0) => s < 0
      ? rect(x - outer, x - inner, depth, tail)
      : rect(x + inner, x + outer, depth, tail);
    const cheek = (inner, outer, d) => {
      const plan = section(inner, outer, d);
      mass.block(plan, { base: 3.22, top: 4.08, tone: t.lintel, soffit: true, edges: false });
      mass.block(section(inner, outer, d - 0.037), { base: 4.08, top: 4.125, tone: t.cornice, edges: false });
    };
    cheek(3, 4.46, 1.39);
    cheek(1.5, 3, 2.28);
    mass.block(section(3, 4.46, 1.39), { base: 4.125, top: 4.92, tone: t.lintel, edges: false });
    mass.block(section(3, 4.49, 1.42), { base: 4.92, top: 5, tone: red, edges: false });
    const light = x + s * 3.72;
    band(light - 0.19, light + 0.19, 4.49, 4.66, 1.48, t.stationBrick, 1.38);
    band(light - 0.14, light + 0.14, 4.54, 4.61, 1.49, t.lintel, 1.46);
    const wing = (inner, outer) => section(inner, outer, 2.28);
    mass.block(wing(1.5, 3), { base: 4.125, top: 4.46, tone: t.lintel, edges: false });
    mass.loft(wing(1.5, 3), wing(0.7, 3), 4.46, 5.02, t.lintel);
    mass.loft(wing(0.7, 3), wing(0, 2.3), 5.02, 5.51, t.lintel);
    mass.loft(wing(0, 2.3), wing(0, 0.01), 5.51, 7.12, t.lintel);

    const trim = u => section(u - 0.025, u + 0.025, 1.4, 1.34);
    mass.loft(trim(1.48), trim(0), 4.45, 5.49, t.bronze);
    const reveal = x + s * 1.48;
    band(reveal - 0.025, reveal + 0.025, 3.33, 4.47, 1.4, t.bronze, 1.34);

    // The two downlights sit flush with the sloping soffit. Follow
    // the same pitch as the reveal all the way across each bezel.
    const lamp = (r, drop, tone) => {
      const cut = u => section(u - 0.04, u + 0.04, 1.78 + r, 1.78 - r);
      const y = u => 5.51 - u * 0.7 - drop;
      mass.loft(cut(0.76 + r), cut(0.76 - r), y(0.76 + r), y(0.76 - r), tone,
        { cap: true, soffit: true });
    };
    lamp(0.105, 0.014, t.bronze);
    lamp(0.071, 0.026, t.lintel);

    // Fold the red metal over the rake and carry the raised seams
    // down to the side eaves. The inner returns stay pale underneath.
    const roof = (u, d, tail) => section(u - 0.09, u + 0.09, d, tail);
    mass.loft(roof(3, 2.34, 0), roof(0, 2.34, 0), 5.02, 7.12, red, { cap: true, soffit: true });
    for (let i = 1; i <= 5; i++) {
      const d = i * 0.43;
      mass.loft(roof(3.055, d, d - 0.042), roof(0.055, d, d - 0.042), 5.02, 7.12, t.stationBrick);
    }
  }
  // A narrow drip below the plain inset face, with a pale soffit
  // returning to the transom at the back of the porch.
  band(x - 1.5, x + 1.5, 3.24, 3.33, 1.36, t.lintel);
  band(x - 1.5, x + 1.5, 3.23, 3.29, 1.39, t.bronze, 1.32);
  band(x - 0.12, x + 0.12, 7.12, 7.21, 2.35, red);
}

// The sidelights turn back twice, once beside the paired doors and
// again behind the columns. Run the tile joints and sill round both folds.
function hallSidelight(mass, glass, { point, band }, x, side) {
  // Use a single cut stone over each plinth. Bring the last tile on
  // each face right up to the mitre, including the short end at the wall.
  const outline = coords => {
    const ring = coords.map(([u, d]) => point(x + side * u, d));
    return side > 0 ? ring : ring.reverse();
  };
  const plinth = outline([[0.954, 0.127], [1.294, 0.464], [2.199, 0.464], [2.904, 0]]);
  const sill = outline([[0.918, 0.163], [1.273, 0.515], [2.214, 0.515], [2.997, 0], [0.918, 0]]);
  mass.block([...plinth, point(x + side * 0.954)], { top: 0.63, tone: t.cornice, edges: false });
  mass.block(sill, { base: 0.63, top: 0.705, tone: t.precast, edges: false, soffit: true });
  for (let i = 1; i < plinth.length; i++) {
    const tile = face(mass, plinth[i - 1], plinth[i]);
    const count = Math.round(tile.length / 0.288), pitch = tile.length / count;
    for (let j = 0; j < count; j++) {
      for (const y of [0.012, 0.32]) {
        tile.panel(j * pitch + 0.006, (j + 1) * pitch - 0.006, y, y + 0.296, t.masonry[2], 0.009);
      }
    }
  }
  const nodes = [[1, 0.082], [1.32, 0.4], [2.18, 0.4], [2.75, 0.025]];
  const corners = outline(nodes);
  for (let i = 1; i < corners.length; i++) {
    const pane = face(mass, corners[i - 1], corners[i]);
    const w = pane.length;
    const reveal = i === (side > 0 ? 1 : 3);
    lights(glass, pane, 0, w, 0.705, reveal ? 2.38 : 3.22, 1, t.bronze, i);
    if (reveal) continue;
    pane.band(0, w, 2.38, 2.47, 0.104, t.bronze);
    pane.band(0, w, 2.98, 3.035, 0.098, t.bronze);
    pane.band(0, w, 3.17, 3.22, 0.112, t.bronze);
  }
  for (const [u, d] of nodes) {
    const a = x + side * u;
    band(a - 0.05, a + 0.05, 0.705, u === 1 ? 2.38 : 3.22, d + 0.11, t.bronze, d - 0.04);
  }
}

// Bent metal pulls stand off the push rails. Keep the ends of each
// mounting plate on the rail or stile, clear of the reflective panes.
function hallDoor(mass, { band, point }, x, side) {
  const centre = x + side * 0.47;
  const rail = (bottom, top, depth, tone) =>
    band(centre - 0.46, centre + 0.46, bottom, top, depth, tone, 0.05);
  rail(0.025, 0.235, 0.13, t.bronze);
  rail(1.025, 1.14, 0.127, t.bronze);
  rail(2.26, 2.38, 0.13, t.bronze);
  for (const u of [0.044, 0.9]) {
    const a = x + side * u;
    band(a - 0.036, a + 0.036, 0.025, 2.38, 0.139, t.bronze, 0.05);
  }
  band(centre - 0.36, centre + 0.36, 0.081, 0.188, 0.14, t.silver, 0.127);
  const mount = x + side * 0.045;
  const section = (u, d) => Array.from({ length: 8 }, (_, i) => {
    const a = i * Math.PI / 4;
    return point(mount + side * u + 0.019 * Math.cos(a), d - 0.019 * Math.sin(a));
  });
  for (const y of [0.84, 1.08]) {
    band(mount - 0.029, mount + 0.029, y - 0.033, y + 0.033, 0.17, t.silver, 0.135);
  }
  band(centre - 0.4, centre + 0.4, 1.06, 1.1, 0.167, t.silver, 0.124);
  const foot = section(0, 0.15), grip = section(0.068, 0.225);
  mass.loft(foot, grip, 0.827, 0.881, t.silver);
  mass.loft(grip, grip, 0.881, 1.043, t.silver);
  mass.loft(grip, foot, 1.043, 1.097, t.silver);
}

function hallPorch(mass, glass, f) {
  const { band, point, length } = f, x = length / 2;
  hallGable(mass, f, x);
  // Bridge the angled reveals with a single wide transom and a
  // continuous soffit over the recessed pair of leaves.
  const screen = face(mass, point(x - 1.32, 0.4), point(x + 1.32, 0.4));
  lights(glass, f, x - 0.94, x + 0.94, 0.016, 2.38, 2, t.bronze);
  lights(glass, screen, 0, screen.length, 2.47, 3.22, 1, t.bronze, 2);
  band(x - 1.32, x + 1.32, 2.38, 2.47, 0.504, t.bronze);
  band(x - 1.32, x + 1.32, 3.17, 3.22, 0.512, t.bronze);
  band(x - 0.95, x + 0.95, 0, 0.022, 0.33, t.silver);
  for (const d of [0.18, 0.22, 0.26]) band(x - 0.94, x + 0.94, 0.022, 0.026, d, t.slate, d - 0.012);
  const column = (x, z, r) => Array.from({ length: 14 }, (_, i) => {
    const a = i * Math.PI / 7;
    return point(x + r * Math.cos(a), z - r * Math.sin(a));
  });
  const red = t.paint[3];
  for (const s of [-1, 1]) {
    // Straight painted shafts under the outer wing and the deeper
    // gable. Keep the foot rings inside the brick apron.
    for (const [d, out, r] of [[2.29, 1.28, 0.27], [3.96, 0.93, 0.21]]) {
      const a = x + s * d;
      mass.block(column(a, out, r), { base: 0.09, top: 3.17, tone: red, edges: false });
      for (const [base, top] of [[0, 0.09], [3.17, 3.22]]) {
        mass.block(column(a, out, r + 0.024), { base, top, tone: t.stationBrick, edges: false });
      }
    }
    hallSidelight(mass, glass, f, x, s);
    hallDoor(mass, f, x, s);
  }
}

// Repeat the four-light rhythm of the high court windows. Carry the
// piers through the belt course to a folded cap on the roof upstand.
export function hallClerestory(mass, f, base, top) {
  const { length, band, panel } = f;
  const bays = Math.round(length / 5.9), pitch = length / bays;
  band(0, length, base + 0.02, base + 0.24, 0.17, t.slate);
  band(0, length, top - 2.87, top - 2.75, 0.19, t.cornice);
  band(0, length, top + 0.08, top + 0.53, 0.13, t.masonry[2], -0.28);
  band(-0.09, length + 0.09, top + 0.53, top + 0.62, 0.21, t.slate, -0.37);
  for (let j = 0; j < bays; j++) {
    const x = (j + 0.5) * pitch, half = pitch / 2 - 0.63;
    const rail = top - 1.52, head = top - 0.81;
    band(x - half - 0.11, x + half + 0.11, head, head + 0.17, 0.218, t.precast);
    band(x - half, x + half, rail, rail + 0.074, 0.123, t.bronze);
    for (let k = -2; k <= 2; k++) {
      const u = x + k * half / 2;
      band(u - 0.037, u + 0.037, top - 2.61, head, 0.115, t.bronze);
    }
    if (j % 2) topLight(mass, f, x, half / 2 - 0.041, rail, head);
    if (j === 0) continue;
    const u = j * pitch;
    band(u - 0.29, u + 0.29, base, top - 0.42, 0.26, t.masonry[2]);
    panel(u - 0.17, u + 0.17, base + 0.48, top - 0.81, t.stationBrick, 0.268);
    band(u - 0.36, u + 0.36, top - 0.68, top - 0.43, 0.32, t.precast);
  }
}

// Only the public walls either side of the link lie inside the survey.
export const hallCourt = edge => [0, 4, 5, 37, 38].includes(edge);

function hallBays({ length }, draw) {
  const n = Math.max(1, Math.round(length / 6.3)), pitch = length / n;
  for (let j = 0; j < n; j++) draw(j * pitch + 0.52, (j + 1) * pitch - 0.52, j);
}

const depth = 0.34, sill = 1.42, head = 5.29, lintelTop = 5.49;

// Cut the bays into the wall while leaving the plinth, roof and mapped
// walking boundary in place. Turn the red courses back to the bronze frame.
export function hallOutline(mass, bricks, ring, base, top, foot, tone) {
  const outline = [];
  ring.forEach((a, i) => {
    outline.push(a);
    if (!hallCourt(i)) return;
    const f = face(mass, a, ring[(i + 1) % ring.length]);
    const { point, length, band } = f;
    // Meet the two brick skins at their offset planes around each corner.
    const skin = 0.017;
    const pier = (l, r) => brickFace(bricks, point(l), point(r), base, foot, 0, { offset: length - r });
    let start = 0;
    hallBays(f, (l, r) => {
      const left = point(l), right = point(r), p = point(l, -depth), q = point(r, -depth);
      outline.push(left, p, q, right);
      pier(start, l + skin);
      start = r - skin;
      band(l, r, 0, 1.31, 0, foot, -depth);
      band(l, r, lintelTop, top, 0, tone, -depth);
      brickFace(bricks, point(l + skin), point(r - skin), 1.31, foot, 0, { offset: length - r + skin });
      brickFace(bricks, point(l, skin), p, base, foot, sill, { rise: sill, offset: length - l - depth - 2 * skin });
      brickFace(bricks, q, point(r, skin), base, foot, sill, { rise: sill, offset: length - r + skin });
    });
    pier(start, length);
  });
  return outline;
}

function hallWindow(mass, glass, f, l, r, seed) {
  const { band, panel, point, rect } = f;
  const x = (l + r) / 2;
  const back = face(mass, point(l, -depth), point(r, -depth));
  lights(glass, back, 0, r - l, sill, head, 4, t.bronze, seed);
  // Four fixed panes below the transom, paired lights above it.
  for (let i = 0; i <= 8; i++) {
    const u = (r - l) * i / 8, half = i % 2 ? 0.027 : 0.045;
    back.band(u - half, u + half, i % 2 ? 3.87 : sill, head, i % 2 ? 0.11 : 0.137, t.bronze, 0.05);
  }
  back.band(0, r - l, 3.73, 3.87, 0.167, t.bronze, 0.06);
  back.band(0, r - l, 4.49, 4.54, 0.121, t.bronze, 0.06);
  // Fall away from the glass to a projecting stone nose and drip.
  const cap = d => rect(l - 0.11, r + 0.11, d, -depth);
  band(l - 0.11, r + 0.11, 1.21, 1.31, 0.21, t.cornice);
  band(l - 0.11, r + 0.11, 1.31, 1.37, 0.19, t.precast, -depth);
  mass.loft(cap(0.19), cap(-0.24), 1.37, sill, t.precast, { cap: true });
  band(l - 0.14, r + 0.14, head, lintelTop, 0.22, t.stationBrick, -depth);
  band(l - 0.17, r + 0.17, lintelTop, 5.57, 0.27, t.precast);
  for (const s of [-1, 1]) {
    const u = x + s * (r - l) * 0.37;
    band(u - 0.18, u + 0.18, 5.57, 6.96, 0.114, t.precast);
    panel(u - 0.105, u + 0.105, 5.75, 6.77, t.stone, 0.121);
  }
  panel(x - 0.86, x + 0.86, 5.92, 6.64, t.bronze, 0.055);
  const blade = d => rect(x - 0.81, x + 0.81, d, d - 0.023);
  for (let j = 0; j < 6; j++) {
    const y = 5.96 + 0.11 * j;
    mass.loft(blade(0.146), blade(0.069), y, y + 0.071, t.masonry[2], { cap: true, soffit: true });
  }
  band(x - 0.94, x + 0.94, 5.84, 5.93, 0.158, t.precast);
}

// The gabled porch fits in the return beside the pedestrian link to York.
export function recreation(mass, glass, f, front, edge) {
  if (front) return hallPorch(mass, glass, f);
  const { band, panel } = f;
  const { bronze, precast, stationBrick, masonry: [red, , brown] } = t;
  const court = hallCourt(edge);
  hallBays(f, (l, r, j) => {
    if (j) band(l - 0.71, l - 0.33, 0.36, 7.18, 0.176, red);
    if (court) return hallWindow(mass, glass, f, l, r, j);
    lights(glass, f, l, r, 1.42, 5.29, 4, bronze, j);
    panel(l, r, 3.76, 3.87, bronze, 0.104);
    band(l, r, 1.29, 1.42, 0.14, precast);
    band(l - 0.14, r + 0.14, 5.29, 5.5, 0.22, stationBrick);
    for (const x of [l, r]) band(x - 0.075, x + 0.075, 1.42, 5.29, 0.123, brown);
    for (let k = 1; k < 8; k++) {
      const a = l + (r - l) * k / 8;
      panel(a - 0.027, a + 0.027, 3.86, 5.28, bronze, 0.113);
    }
  });
}

// Intersect offset wall planes so each fold meets the next on its mitre.
function mitre(left, right) {
  const origin = right.point(0);
  const a = left.point(left.length, 1), b = right.point(0, 1);
  const bisector = a.map((v, i) => v + b[i] - 2 * origin[i]);
  const scale = 2 / (bisector[0] ** 2 + bisector[1] ** 2);
  return depth => origin.map((v, i) => v + depth * scale * bisector[i]);
}

// Continue the two ceramic bands across the open outside corner.
export function studioCorner(mass, duke, garden) {
  const origin = garden.point(0), corner = mitre(duke, garden);
  function joint(base, top, depth, tone) {
    const tip = corner(depth);
    const ring = [duke.point(duke.length, depth), tip, garden.point(0, depth), origin];
    mass.block(ring, { base, top, tone, edges: false, soffit: true });
  }
  joint(3.21, 3.28, 0.5, t.recess);
  joint(3.28, 3.89, 0.49, t.lintel);
  joint(6.64, 7.21, 0.49, t.lintel);
  joint(7.21, 7.29, 0.52, t.silver);
}

// Dark folded screens alternate with the low windows behind the
// rain garden. Keep the paired entry flush with the gap in the beds.
export function studioBay(glass, f, x, pitch, entrance, j) {
  const { band, panel } = f;
  if (entrance) {
    const l = x - 1.92, r = x + 1.92;
    lights(glass, f, l, r, 0.065, 2.95, 4, t.slate);
    doors(f, x, 0.96, t.silver, 2.32);
    band(l, r, 2.32, 2.41, 0.136, t.silver);
    band(l - 0.32, r + 0.32, 2.94, 3.13, 1.65, t.slate);
    band(l - 0.36, r + 0.36, 3.13, 3.21, 1.7, t.silver);
    for (const s of [-1, 1]) {
      const u = x + s * 2.09, lamp = x + s * 0.92;
      band(u - 0.17, u + 0.17, 0.035, 2.94, 0.207, t.slate);
      band(u - 0.054, u + 0.054, 1.46, 2.22, 0.238, t.shop, 0.2);
      band(lamp - 0.19, lamp + 0.19, 2.91, 2.94, 1.32, t.shop, 1.17);
    }
  } else if (j % 4 === 1) {
    const l = x - pitch / 2, r = x + pitch / 2;
    panel(l, r, 0.36, 3.21, t.recess, 0.063);
    for (let k = 0; k < 24; k++) {
      const a = l + pitch * k / 24;
      panel(a, a + pitch / 32, 0.36, 3.21, t.slate, 0.089, t.windows[2]);
    }
    for (const u of [l, x, r]) band(u - 0.036, u + 0.036, 0.36, 3.21, 0.157, t.tires);
  } else {
    lights(glass, f, x - 1.73, x + 1.73, 0.52, 3.12, 3, t.tires, j);
    band(x - 1.81, x + 1.81, 0.41, 0.52, 0.16, t.slate);
    panel(x - 1.73, x + 1.73, 2.42, 2.5, t.tires, 0.098);
    for (const s of [-1, 1]) {
      const u = x + s * 1.75;
      band(u - 0.048, u + 0.048, 0.52, 3.21, 0.133, t.tires);
    }
  }
}

// The terracotta frame is open at the Duke / garden corner. On the
// other elevations both ends turn down over the charcoal cladding.
export function studioFrame(mass, glass, f, i, start, end) {
  const { band, panel, length: w } = f;
  const duke = i === 2, garden = i === 3;
  const a = i === 1 || i === 5 ? w * 0.15 : 0;
  const b = duke || garden ? w : w * 0.85;
  const l = garden ? start : a + 2.6, r = duke ? end : b - (garden ? 1.12 : 2.6);
  const n = Math.round((r - l) / 1.48);
  panel(start, end, 0.36, 7.16, t.slate, 0.03);
  band(a, b, 3.28, 3.89, 0.49, t.lintel);
  band(a, b, 6.64, 7.21, 0.49, t.lintel);
  lights(glass, f, l, r, 3.89, 6.64, n, t.slate, i);
  if (!garden) band(a, l, 3.89, 6.64, 0.49, t.lintel);
  if (!duke) band(r, b, 3.89, 6.64, 0.49, t.lintel);
  // The shallow horizontal courses continue across the corner,
  // above and below the openings. Keep the same gauge at the jambs.
  const joints = (l, r, base, high, rows) => {
    for (let j = 1; j < rows; j++) {
      const y = base + (high - base) * j / rows;
      panel(l, r, y - 0.008, y + 0.008, t.cornice, 0.499);
    }
  };
  joints(a, b, 3.28, 3.89, 3);
  joints(a, b, 6.64, 7.21, 3);
  if (!garden) joints(a, l, 3.89, 6.64, 14);
  if (!duke) joints(r, b, 3.89, 6.64, 14);
  const count = Math.ceil((b - a) / 0.92);
  for (let j = 1; j < count; j++) {
    const x = a + j * (b - a) / count;
    if ((x < l && !garden) || (x > r && !duke)) panel(x - 0.014, x + 0.014, 3.28, 7.21, t.cornice, 0.497);
    else {
      panel(x - 0.014, x + 0.014, 3.28, 3.89, t.cornice, 0.497);
      panel(x - 0.014, x + 0.014, 6.64, 7.21, t.cornice, 0.497);
    }
  }
  band(a, b, 7.21, 7.29, 0.52, t.silver, 0.28);
  band(a, b, 3.21, 3.28, 0.5, t.recess);
  if (garden) gardenGallery(mass, f, r, (r - l) / n);
  for (let j = 1; j < n; j++) {
    const x = l + j * (r - l) / n;
    band(x - 0.034, x + 0.034, 3.89, 6.64, j % 4 ? 0.148 : 0.39, t.slate, 0.051);
  }
  if (!duke && !garden) {
    // Fold the sill into the reveal. Dark fins finish the strips
    // between the ends of the frame and the building corners.
    band(l, r, 3.89, 3.96, 0.37, t.silver);
    band(l, r, 6.56, 6.64, 0.32, t.slate);
    for (const [start, end] of [[0, a], [b, w]]) {
      const fins = Math.ceil((end - start) / 0.65);
      for (let j = 0; j < fins; j++) {
        const x = start + (j + 0.5) * (end - start) / fins;
        band(x - 0.032, x + 0.032, 3.21, 7.08, 0.158, t.tires);
      }
    }
    return;
  }
  // Low terrace walls stay tight against the Duke frontage. Leave
  // the entrance bay and its neighbouring lights free of planting.
  const pitch = w / Math.round(w / 4.7);
  if (duke) studioBeds(mass, f, [[0.4, 3 * pitch], [3 * pitch + 1, 6 * pitch]], 0.87);
  else {
    studioBeds(mass, f, [[start + 0.18, 12], [16, 24]], 1.68);
    gardenWalk(mass, f, w - pitch);
  }
}

export function studioBeds(mass, f, bays, depth) {
  const { band } = f;
  for (const [l, r] of bays) {
    band(l, r, 0, 0.44, depth, t.cornice);
    band(l, r, 0.44, 0.49, depth + 0.04, t.precast);
    band(l + 0.12, r - 0.12, 0.49, 0.51, depth - 0.09, t.bronze, 0.1);
    const count = Math.floor((r - l) / 0.68);
    for (let j = 0; j < count; j++) {
      const x = l + 0.48 + j * (r - l - 0.96) / (count - 1);
      const outline = scale => Array.from({ length: 7 }, (_, k) => {
        const a = 2 * Math.PI * k / 7 + j;
        return f.point(x + 0.47 * scale * Math.cos(a), depth * (0.5 - 0.38 * scale * Math.sin(a)));
      });
      const high = 0.83 + 0.17 * Math.sin(2.4 * j);
      mass.loft(outline(0.82), outline(1), 0.5, high - 0.11, leafTints[4]);
      mass.loft(outline(1), outline(0.48), high - 0.11, high, leafTints[j % 4], { cap: true });
    }
  }
}

// The ventilation screen has a folded metal cap, narrow horizontal
// louvers and a regular grid of dark supports.
export function studioScreen(mass, { length: w, band, rect }, bottom, top) {
  const bays = Math.ceil(w / 3);
  band(0, w, bottom + 0.05, bottom + 0.15, 0.21, t.slate);
  for (let j = 0; j <= bays; j++) {
    const a = w * j / bays;
    band(a - 0.051, a + 0.051, bottom + 0.15, top - 0.27, 0.235, t.slate);
  }
  const clear = top - bottom - 0.57;
  const rows = Math.round(clear / 0.205), pitch = clear / rows;
  const lip = rect(0, w, 0.21, 0.165), heel = rect(0, w, 0.116, 0.071);
  for (let j = 0; j < rows; j++) {
    const y = bottom + 0.15 + j * pitch;
    mass.loft(lip, heel, y, y + 0.114, t.roofs[1], { cap: true, soffit: true });
  }
}

// Cut the recessed floor and the narrower apron as one slab, with
// a ribbed mat between the sidewalk and the silver door saddle.
function boushEntry(mass, { point, band }, back, l, r, depth) {
  const x = (l + r) / 2, width = r - l;
  doors(back, width / 2, width / 4, t.slate);
  mass.block([
    point(l), point(x - 1.29), point(x - 1.29, 0.49), point(x + 1.29, 0.49),
    point(x + 1.29), point(r), point(r, -depth), point(l, -depth),
  ], { top: 0.026, tone: t.precast, edges: false });
  band(l, r, 0.026, 0.05, -depth + 0.18, t.silver, -depth);
  band(x - 1.19, x + 1.19, 0.026, 0.033, -0.04, t.tires, -depth + 0.18);
  for (let j = 0; j < 8; j++) {
    const d = -0.068 - j * 0.064;
    band(x - 1.17, x + 1.17, 0.033, 0.039, d, t.slate, d - 0.027);
  }
  band(l - 0.21, r + 0.21, 3.06, 3.23, 1.26, t.slate, -depth);
  band(l - 0.23, r + 0.23, 3.23, 3.29, 1.29, t.silver);
  for (const u of [x - 0.85, x + 0.85]) {
    band(u - 0.31, u + 0.31, 3.039, 3.06, 0.67, t.tires, 0.46);
    band(u - 0.26, u + 0.26, 3.03, 3.039, 0.63, t.lintel, 0.5);
  }
}

// Boush at Grace. The red brick base steps back under a pale upper
// floor. Broad windows at grade have dark heads and metal drip sills.
function boushWindows(mass, bricks, glass, f, outline, belt, shop) {
  const { band, point, rect, length: w } = f;
  const count = shop ? 5 : Math.round(w / 5.4), pitch = w / count, brick = t.masonry[0];
  const skin = (l, r, base, top) => brickFace(bricks, point(l), point(r), top, brick, base,
    { offset: w - r, rise: base });
  let start = 0;
  for (let j = 0; j < count; j++) {
    const l = j * pitch + 0.42, r = (j + 1) * pitch - 0.42;
    const entry = shop && j === 2;
    const depth = entry ? 0.74 : 0.32, sill = entry ? 0.05 : 0.58, panes = entry ? 4 : 3;
    const a = point(l, -depth), b = point(r, -depth);
    outline.push(point(l), a, b, point(r));
    skin(start, l, 0, belt);
    skin(l, r, 3.19, belt);
    band(l, r, 3.19, belt, 0, brick, -depth);
    brickFace(bricks, point(l, 0.017), a, 3.08, brick, sill, { offset: w - l - depth, rise: sill });
    brickFace(bricks, b, point(r, 0.017), 3.08, brick, sill, { offset: w - r - 0.017, rise: sill });
    start = r;

    // Recess the transom with the display. Run each vertical cap
    // through both lights, keeping the paired door hardware in front.
    const back = face(mass, a, b), width = r - l;
    lights(glass, back, 0, width, sill, 2.48, panes, t.slate, j);
    lights(glass, back, 0, width, 2.48, 3.08, panes, t.slate, j + 1);
    for (let k = 0; k <= panes; k++) {
      const u = k * width / panes;
      back.band(u - 0.038, u + 0.038, sill, 3.08, 0.123, t.slate);
    }
    back.band(0, width, 2.42, 2.54, 0.111, t.slate);
    if (entry) {
      band(0, l, 0, 0.26, 0.052, t.masonry[2]);
      band(r, w, 0, 0.26, 0.052, t.masonry[2]);
      boushEntry(mass, f, back, l, r, depth);
    } else {
      band(l - 0.08, r + 0.08, 3.08, 3.19, 0.135, t.masonry[2], -depth);
      band(l, r, 0, 0.46, 0, brick, -depth);
      skin(l, r, 0, 0.46);
      band(l - 0.084, r + 0.084, 0.46, 0.535, 0.19, t.precast, -depth);
      const stone = d => rect(l - 0.084, r + 0.084, d, -depth);
      mass.loft(stone(0.19), stone(0.12 - depth), 0.535, sill, t.precast, { cap: true });
      back.band(0, width, sill, sill + 0.065, 0.135, t.slate);
    }
  }
  skin(start, w, 0, belt);
}

// The parking aisle ends under the Grace return. Keep the planters
// inside the two reveals and run a flush drain across the apron.
function gracePorch(mass, glass, f, depth) {
  const { length: w, band } = f;
  const x = w / 2;
  band(0, w, 0, 0.024, depth, t.cornice);
  band(0, w, 0.024, 0.031, depth, t.slate, depth - 0.12);
  for (let i = 1; i < 6; i++) {
    const u = w * i / 6;
    band(u - 0.012, u + 0.012, 0.024, 0.028, depth - 0.12, t.stone);
  }
  lights(glass, f, x - 2, x + 2, 0.04, 2.48, 4, t.slate);
  lights(glass, f, x - 2, x + 2, 2.48, 3.32, 4, t.slate, 2);
  doors(f, x, 1, t.slate);
  for (const a of [x - 2, x + 2]) band(a - 0.09, a + 0.09, 0.03, 3.32, 0.14, t.silver);
  studioBeds(mass, f, [[0.065, 1.61], [w - 1.61, w - 0.065]], 0.82);
}

// The head of the parking court is slightly skew to the brick wall.
// Fit each stone to that taper and stop both gutters at the flat apron.
function graceCurb(mass, f, left, right) {
  const lip = x => 0.43 - 0.018 * x;
  for (const [a, b] of [[0.76, left], [right, f.length]]) {
    const at = (u, v, front, back) => [
      f.point(u, lip(u) + front), f.point(v, lip(v) + front),
      f.point(v, lip(v) + back), f.point(u, lip(u) + back),
    ];
    mass.block(at(a, b, 0.29, 0), { top: 0.019, tone: t.cornice, edges: false });
    const n = Math.ceil((b - a) / 1.25);
    for (let j = 0; j < n; j++) {
      const u = a + j * (b - a) / n + 0.009, v = a + (j + 1) * (b - a) / n - 0.009;
      const stone = at(u, v, 0.04, -0.12);
      mass.block(stone, { top: 0.103, tone: t.cornice, edges: false });
      mass.loft(stone, at(u, v, 0.014, -0.12), 0.103, 0.138, t.precast, { cap: true });
    }
    const x = a === right ? a + 0.43 : b - 0.43;
    mass.block(at(x - 0.27, x + 0.27, 0.276, 0.056), { base: 0.019, top: 0.024, tone: t.slate, edges: false });
    for (let j = -3; j <= 3; j++) {
      const u = x + j * 0.066;
      f.band(u - 0.011, u + 0.011, 0.024, 0.029, lip(u) + 0.26, t.cornice, lip(u) + 0.07);
    }
  }
}

// Fold the metal spandrels around all four short chords of the
// surveyed corner. Continue the glass through the turn without a pier.
function graceUpper(mass, glass, f, i, corners, outline) {
  const { length: w, point } = f;
  const turn = i >= 3 && i <= 6;
  const count = Math.max(1, Math.round(w / 5.1)), pitch = w / count;
  for (let j = 0; j < count; j++) {
    const left = turn || (i === 7 && j === 0);
    const right = turn || (i === 2 && j === count - 1);
    const l = j * pitch + 0.54, r = (j + 1) * pitch - 0.54;
    const start = left ? corners[i] : d => point(l, d);
    const end = right ? corners[i + 1] : d => point(r, d);
    // The previous chord already supplied the shared inside corner.
    if (!left) outline.push(point(l), start(-0.22));
    outline.push(end(-0.22));
    if (!right) outline.push(point(r));

    const back = face(mass, start(-0.22), end(-0.22)), width = back.length;
    const n = Math.max(1, Math.round(width / 1.28));
    lights(glass, back, 0, width, 4.67, 6.78, n, t.slate, i + j);
    const fold = (base, top, depth, tone) => mass.block([
      start(depth), end(depth), end(-0.22), start(-0.22),
    ], { base, top, tone, soffit: true, edges: false });
    fold(4.13, 4.56, 0.078, t.silver);
    fold(4.56, 4.67, 0.136, t.slate);
    fold(6.19, 6.27, -0.1, t.slate);
    fold(6.78, 6.91, 0.21, t.cornice);
    for (let k = 0; k <= n; k++) {
      const u = width * k / n;
      back.band(u - 0.038, u + 0.038, 4.67, 6.78, 0.148, t.slate);
      if (k < n && (k || left)) back.band(u - 0.019, u + 0.019, 4.13, 4.56, 0.318, t.slate);
    }
  }
}

export function boushGrace(mass, bricks, glass, decks, ring) {
  const grace = face(mass, ring[2], ring[3]), boush = face(mass, ring[7], ring[8]);
  const left = 2.51, right = 10.01, depth = 2.52;
  const belt = 3.72, roof = 7.54;
  // The mapped sidewalk laps the Boush wall by nearly 0.4 m. Pull
  // back the entire lower wall, including the shop door and the bend.
  const base = [
    ...ring.slice(0, 3), grace.point(left), grace.point(left, -depth),
    grace.point(right, -depth), grace.point(right), ring[3],
    boush.point(-1.35, -0.92), boush.point(boush.length - 0.01, -0.92), ring[9],
  ];
  graceCurb(mass, grace, left, right);
  const brick = t.masonry[0];
  const lower = [];
  around(mass, base, (f, i) => {
    lower.push(base[i]);
    const { point, length: w } = f;
    if (i === 4 || w <= 3.1) brickFace(bricks, point(0), point(w), belt, brick, 0, { offset: 0 });
    if (i === 4) return gracePorch(mass, glass, f, depth);
    // The shop plinth stops at both jambs of the middle bay.
    if (i !== 8) f.band(0, w, 0, 0.26, 0.052, t.masonry[2]);
    if (w > 3.1) boushWindows(mass, bricks, glass, f, lower, belt, i === 8);
  });
  mass.block(lower, { top: belt, tone: brick, edges: false });

  const shell = { tone: t.lintel, edges: false };
  mass.block(ring, { ...shell, base: belt, top: 4.13, soffit: true });
  roofSheets(decks, ring, roof + 0.027, 7);
  const walls = ring.map((p, i) => face(mass, p, ring[(i + 1) % ring.length]));
  const corners = walls.map((f, i) => mitre(walls.at(i - 1), f));
  const rim = (bottom, top, d, tone) => mass.block(corners.map(c => c(d)), {
    base: bottom, top, tone, holes: [corners.map(c => c(-0.24)).reverse()], soffit: true, edges: false,
  });
  // Drop the metal drip just below the exposed soffit of the overhang.
  rim(belt - 0.025, belt + 0.11, 0.16, t.slate);
  rim(belt + 0.11, 4.13, 0.22, t.precast);
  const upper = [];
  walls.forEach((f, i) => {
    if (i < 3 || i > 7) upper.push(ring[i]);
    graceUpper(mass, glass, f, i, corners, upper);
  });
  mass.block(upper, { ...shell, base: 4.13, top: 6.91 });
  mass.block(ring, { ...shell, base: 6.91, top: roof, roof: t.roofs[1] });
  rim(roof - 0.21, roof + 0.18, 0.13, t.precast);
  rim(roof + 0.18, roof + 0.28, 0.19, t.slate);
}

// Draw from left to right as seen from the yard. Keep the bond under
// painted masonry, or sample one flat texel for the metal shutters.
function wallPaint(bricks, lane, scale = 1) {
  const { point, length: w } = lane;
  const [a, b] = point(0), [x, z] = point(w);
  const turn = Math.atan2(z - b, a - x);
  return (shape, tone, layer) => {
    const g = new ShapeGeometry(shape, 16);
    const { position, uv } = g.attributes;
    const color = new Color(tone), rgb = [];
    for (let i = 0; i < position.count; i++) {
      if (scale) uv.setXY(i, (position.getX(i) - w) / (1.76 * scale), position.getY(i) / (0.88 * scale));
      else uv.setXY(i, 0.1, 0.05);
      rgb.push(color.r, color.g, color.b);
    }
    g.setAttribute('color', new Float32BufferAttribute(rgb, 3));
    const [u, v] = point(w, 0.026 + layer * 0.006);
    bricks.add(g, u, 0, v, turn);
  };
}

// Grace Street, east of the tall white brick court. In the exterior
// photos the lane is almost entirely painted masonry. Draw an original
// tide pattern in the brick batch, keeping the mortar aligned across it.
function tideWall(bricks, lane) {
  const paint = wallPaint(bricks, lane);
  const [blue, green, gold, coral, orange, violet] = t.studioPaint;
  const disc = (u, y, radius, tone, layer) => {
    const shape = new Shape();
    shape.absarc(u, y, radius, 0, 2 * Math.PI);
    paint(shape, tone, layer);
  };
  for (const [u, y, r, tone] of [[3.7, 2.41, 0.91, gold], [6.5, 3.07, 0.23, orange],
    [7.14, 3.37, 0.13, green], [10.56, 2.02, 1.31, coral], [13.36, 2.37, 0.31, gold]]) {
    disc(u, y, r, t.tires, 0);
    disc(u, y, r - 0.065, tone, 1);
    if (r > 0.5) {
      const glint = new Shape();
      glint.absarc(u, y, r - 0.18, 0.65, 1.94);
      glint.absarc(u, y, r - 0.27, 1.94, 0.65, true);
      paint(glint, t.lintel, 2);
    }
  }
  // Each crest carries a narrow dark outline. Taper the last one
  // down below the sill before the corner window.
  const wave = (layer, tone, start, curves) => {
    for (const lift of [0.075, 0]) {
      const shape = new Shape();
      shape.moveTo(0.1, 0.16);
      shape.lineTo(0.1, start + lift);
      for (const [a, b, c, d, e, h] of curves) shape.bezierCurveTo(a, b + lift, c, d + lift, e, h + lift);
      shape.lineTo(curves.at(-1)[4], 0.16);
      paint(shape, lift ? t.tires : tone, layer + (lift ? 0 : 1));
    }
  };
  wave(2, violet, 2.98, [[2, 3.77, 2.7, 0.61, 5.36, 2.29], [8.8, 4.46, 8.4, 1.22, 11.39, 1.76],
    [13.17, 2.08, 13.82, 0.65, 15.64, 0.29]]);
  wave(4, t.rotundaGreen, 2.54, [[2.28, 3.24, 2.93, 0.39, 5.7, 2.05], [9.02, 4.06, 8.26, 0.7, 11.27, 1.43],
    [13.15, 1.88, 13.32, 0.62, 15.05, 0.22]]);
  wave(6, blue, 0.71, [[2.95, 0.42, 4.74, 2.16, 7.26, 1.16], [10, 0.07, 10.87, 1.25, 13.22, 0.24]]);
  wave(8, green, 0.36, [[3.48, 0.23, 4.95, 1.72, 7.04, 0.94], [8.6, 0.35, 9.21, 0.56, 10.81, 0.2]]);
}

// The bench sits under the display light, clear of the recessed
// single door and the turn from the pavement into the narrow lane.
function cafeBench({ band }, x) {
  const blue = t.studioPaint[0];
  for (const u of [x - 0.73, x + 0.73]) {
    for (const d of [0.18, 0.51]) band(u - 0.03, u + 0.03, 0, 0.44, d, t.tires, d - 0.06);
    band(u - 0.03, u + 0.03, 0.38, 0.91, 0.16, t.tires, 0.1);
    band(u - 0.03, u + 0.03, 0.39, 0.44, 0.55, t.tires, 0.13);
  }
  for (const d of [0.24, 0.35, 0.46, 0.57]) band(x - 0.96, x + 0.96, 0.44, 0.49, d, blue, d - 0.092);
  for (const y of [0.61, 0.77]) band(x - 0.96, x + 0.96, y, y + 0.14, 0.2, blue, 0.16);
}

export function graceCafe(mass, bricks, glass, decks, ring) {
  const walls = ring.map((p, i) => face(mass, p, ring[(i + 1) % ring.length]));
  const [lane, rear, , front] = walls;
  const { band, length: w } = front;
  const head = 2.85, deck = 3.76;
  // Cut the window returns and door into the surveyed footprint.
  // The front and side lights leave one full pier at the corner.
  const bond = (a, b, offset) => brickFace(bricks, a, b, head, t.lintel, 0, { offset });
  function opening(f, start, l, r, depth, sill, panes) {
    const a = f.point(l), b = f.point(l, -depth), c = f.point(r, -depth), d = f.point(r);
    bond(f.point(start), a, -l);
    bond(a, b, -depth);
    bond(c, d, 0);
    const back = face(mass, b, c);
    lights(glass, back, 0, r - l, sill, head, panes, t.tires);
    back.band(0, r - l, 2.26, 2.34, 0.11, t.tires);
    if (panes === 1) {
      back.band(0, r - l, sill, 0.23, 0.105, t.tires);
      back.band(0.14, 0.18, 0.87, 1.47, 0.17, t.silver, 0.09);
      f.band(l, r, 0, sill, 0.07, t.precast, -depth);
    } else {
      f.band(l, r, 0, sill - 0.09, 0, t.lintel, -depth);
      brickFace(bricks, a, d, sill - 0.09, t.lintel, 0, { offset: -r });
      f.band(l - 0.045, r + 0.045, sill - 0.09, sill, 0.079, t.lintel, -depth);
    }
    return [a, b, c, d];
  }
  const outline = [ring[0], ...opening(lane, 0, 0.87, 3.2, 0.27, 0.89, 2), ...ring.slice(1),
    ...opening(front, 0, 0.42, 2.92, 0.31, 0.61, 3), ...opening(front, 2.92, 3.29, w - 0.34, 0.52, 0.04, 1)];
  mass.block(outline, { top: head, tone: t.lintel, edges: false });
  mass.block(ring, { base: head, top: deck, tone: t.lintel, roof: t.roofs[0], soffit: true, edges: false });
  bond(lane.point(3.2), ring[1], -lane.length);
  bond(front.point(w - 0.34), ring[0], -w);
  for (const f of walls) {
    const base = f === front || f === lane ? head : 0;
    brickFace(bricks, f.point(0), f.point(f.length), deck, t.lintel, base, { offset: -f.length, rise: base });
  }
  tideWall(bricks, lane);
  cafeBench(front, 1.67);
  band(0.34, 3.0, head, head + 0.12, 0.23, t.tires);
  band(3.15, w - 0.23, 2.46, 2.54, 0.38, t.slate, -0.49);
  band(3.14, w - 0.22, 2.42, 2.54, 0.4, t.tires, 0.36);
  for (const x of [3.1, w - 0.17]) {
    band(x - 0.045, x + 0.045, 2.21, 2.42, 0.16, t.tires);
    band(x - 0.072, x + 0.072, 2.15, 2.26, 0.21, t.shop, 0.09);
  }
  // Stone toe and drain at the service edge. Stop before the brick
  // turn so the only step at the entrance is the low door sill.
  const curb = (l, r, out) => lane.rect(l, lane.length - r, out, 0);
  mass.loft(curb(0.24, 0.09, 0.14), curb(0.78, 0.32, 0.13), 0, 0.15, t.cornice);
  mass.loft(curb(0.78, 0.32, 0.14), curb(0.87, 0.36, 0.12), 0.15, 0.18, t.precast, { cap: true });
  rear.band(0.55, 1.82, 0.03, 2.42, 0.046, t.slate);
  rear.panel(0.64, 1.73, 0.1, 2.3, t.recess, 0.06);
  rear.band(1.52, 1.57, 0.86, 1.24, 0.121, t.silver);
  for (const x of [3.68, lane.length - 0.49]) {
    lane.band(x - 0.055, x + 0.055, 0.18, deck + 0.11, 0.129, t.silver, 0.012);
    for (const y of [0.46, 2.87]) lane.band(x - 0.073, x + 0.073, y, y + 0.05, 0.15, t.slate);
  }

  roofSheets(decks, ring, deck + 0.025, 0);
  const corners = walls.map((f, i) => mitre(walls.at(i - 1), f));
  const rim = (base, top, depth, tone) => mass.block(corners.map(c => c(depth)), {
    holes: [corners.map(c => c(-0.21)).reverse()], base, top, tone, edges: false,
  });
  rim(deck, 4.06, 0, t.lintel);
  rim(4.06, 4.15, 0.073, t.silver);
  band(-0.02, w + 0.02, 4.14, 4.44, 0.024, t.lintel, -0.24);
  band(-0.08, w + 0.08, 4.44, 4.52, 0.09, t.slate, -0.29);
  for (const [x, y] of [[4.31, 5.34], [12.4, 5.09], [15.7, 5.51]]) {
    const pipe = r => Array.from({ length: 10 }, (_, i) => {
      const angle = i * Math.PI / 5;
      return lane.point(x + r * Math.cos(angle), -0.68 - r * Math.sin(angle));
    });
    lane.band(x - 0.26, x + 0.26, deck, deck + 0.22, -0.43, t.slate, -0.94);
    mass.loft(pipe(0.21), pipe(0.14), deck + 0.22, deck + 0.36, t.cornice);
    mass.loft(pipe(0.14), pipe(0.14), deck + 0.36, y - 0.2, t.silver);
    mass.loft(pipe(0.15), pipe(0.15), y - 0.2, y - 0.11, t.recess);
    mass.loft(pipe(0.23), pipe(0.08), y - 0.11, y, t.silver, { cap: true, soffit: true });
  }
}

// The district's photos show two different door heights and painted
// block returns. An original harbour scene spans the ribbed shutters.
// Keep the sail shapes, sky and water in the existing facade batch.
function harbourShutter(bricks, f, high, sunny) {
  const { length: w, panel } = f;
  const [blue, green, gold, coral, orange, violet] = t.studioPaint;
  const paint = wallPaint(bricks, f, 0);
  const polygon = (pts, colour, layer) => {
    const shape = new Shape();
    shape.moveTo(...pts[0]);
    for (const p of pts.slice(1)) shape.lineTo(...p);
    paint(shape, colour, layer);
  };
  panel(0, w, 0.04, high, sunny ? blue : t.paint[4], 0.02, sunny ? t.sky : t.slate);
  if (sunny) {
    const sun = new Shape();
    sun.absarc(2.07, 1.83, 1.24, 0, 2 * Math.PI);
    paint(sun, gold, 1);
    for (const y of [1.35, 1.62, 1.89]) {
      polygon([[0.87, y], [3.27, y], [3.26, y + 0.07], [0.87, y + 0.07]], orange, 2);
    }
  } else {
    // Stagger the rain beneath a long bank of clouds.
    for (let i = 0; i < 11; i++) {
      const x = 0.55 + i * 0.58, y = 2.41 - 0.18 * (i % 3);
      polygon([[x, y], [x + 0.086, y], [x - 0.22, y - 0.59], [x - 0.306, y - 0.59]], t.sky, 1);
    }
  }
  const shape = new Shape();
  const x = sunny ? 3.45 : 0.29, y = sunny ? 2.61 : 2.49;
  shape.moveTo(x, y);
  shape.bezierCurveTo(x, y + 0.32, x + 0.41, y + 0.44, x + 0.69, y + 0.29);
  shape.bezierCurveTo(x + 1.17, y + 0.97, x + 1.98, y + 0.66, x + 2.08, y + 0.27);
  shape.quadraticCurveTo(x + 2.93, y + 0.44, x + 3.18, y);
  paint(shape, sunny ? t.lintel : t.silver, 2);

  for (const [level, tone, layer] of [[1.03, violet, 3], [0.73, green, 4], [0.41, t.slate, 5]]) {
    const water = new Shape();
    water.moveTo(0, 0.1);
    water.lineTo(0, level);
    const h = (sunny ? 1 : -1) * (layer === 4 ? -0.56 : 0.44);
    water.bezierCurveTo(w * 0.34, level + h, w * 0.69, level - h, w, level);
    water.lineTo(w, 0.1);
    paint(water, tone, layer);
  }
  const boat = (u, v, size, colour) => {
    const cut = (pts, tint) => polygon(pts.map(([a, b]) => [u + a * size, v + b * size]), tint, 6);
    cut([[-1, 0], [0.94, 0], [0.59, -0.26], [-0.68, -0.26]], t.tires);
    cut([[-0.91, 0.08], [0, 1.68], [0, 0.08]], t.lintel);
    cut([[0.08, 0.08], [0.08, 1.35], [0.79, 0.08]], colour);
  };
  if (sunny) boat(4.87, 0.8, 0.92, coral);
  else {
    boat(1.57, 0.88, 0.62, gold);
    boat(4.62, 0.71, 1.17, orange);
  }
  for (let y = 0.18; y < high; y += 0.138) panel(0, w, y, y + 0.009, t.slate, 0.069);
  f.band(0, w, 0.022, 0.104, 0.087, t.tires);
}

// Stand the doors back from the jambs, keeping the full pier between
// the two lintels. The lamps and leaders sit above the drive apron.
export function paintedGarage(mass, bricks, decks, ring) {
  const walls = ring.map((p, i) => face(mass, p, ring[(i + 1) % ring.length]));
  const [end, rear, side, front] = walls;
  const { point, length: w, band } = front;
  const eave = 4.08, depth = 0.39, block = t.paint[0];
  const skin = (a, b, top, base, tone, offset = 0) =>
    brickFace(bricks, a, b, top, tone, base, { offset, rise: base, scale: 2 });
  const shell = [...ring];
  let edge = 0;
  for (const [l, r, head, sunny] of [[0.61, w / 2 - 0.3, 3.15, false], [w / 2 + 0.3, w - 0.57, 3.51, true]]) {
    const [a, b, c, d] = front.rect(l, r, 0, -depth);
    shell.push(a, d, c, b);
    const colour = sunny ? t.sky : t.paint[4];
    skin(point(edge), a, eave, 0, colour, w - l);
    skin(a, b, eave, head, colour, w - r);
    skin(a, d, head, 0, t.windows[1]);
    skin(c, b, head, 0, t.windows[1]);
    band(l, r, head, eave, 0, colour, -depth);
    band(l, r, head - 0.052, head, 0.018, t.slate, -depth);
    for (const u of [l, r]) band(u - 0.028, u + 0.028, 0.02, head, -0.21, t.slate, -depth);
    harbourShutter(bricks, face(mass, d, c), head, sunny);
    band(l, r, 0, 0.023, 0.26, t.precast, -depth);
    const x = (l + r) / 2;
    band(x - 0.21, x + 0.21, 3.62, 3.94, 0.19, t.tires);
    band(x - 0.175, x + 0.175, 3.65, 3.78, 0.205, t.lintel);
    edge = r;
  }
  skin(point(edge), ring[0], eave, 0, t.sky);
  mass.block(shell, { top: eave, tone: block, roof: t.roofs[1], edges: false });
  for (const wall of [end, rear, side]) {
    skin(wall.point(0), wall.point(wall.length), eave, 0, wall === side ? t.studioPaint[5] : block);
    wall.band(0, wall.length, 0, 0.19, 0.048, t.roofs[1]);
  }
  garageReturn(bricks, side);
  garageRoof(mass, decks, ring, walls, eave);
  garageApron(mass, walls);
}

// Carry the colour round the short wall in a fan above the service
// door. Keep the hinges and jamb behind the two corner rain pipes.
function garageReturn(bricks, f) {
  const { length: w, band, panel } = f;
  const paint = wallPaint(bricks, f, 2);
  const [blue, green, gold, coral] = t.studioPaint;
  for (const [i, colour] of [blue, t.rotundaGreen, green, gold, coral].entries()) {
    const a = i * w / 5;
    const ray = new Shape();
    ray.moveTo(a, 4.06);
    ray.lineTo(a + w / 5, 4.06);
    ray.lineTo(w * 0.38, 2.42);
    paint(ray, colour, 1);
  }
  const x = w * 0.62;
  panel(x - 0.62, x + 0.62, 0, 2.32, t.slate, 0.042);
  panel(x - 0.52, x + 0.52, 0.059, 2.22, t.studioPaint[5], 0.061);
  band(x - 0.65, x + 0.65, 2.32, 2.39, 0.15, t.silver);
  band(x - 0.51, x + 0.51, 0.07, 0.24, 0.073, t.slate);
  band(x - 0.45, x - 0.41, 0.86, 1.14, 0.131, t.silver, 0.06);
  band(x - 0.68, x + 0.68, 0, 0.032, 0.41, t.precast);
}

function garageRoof(mass, decks, ring, walls, eave) {
  const [end, rear, side, front] = walls;
  const corners = walls.map((wall, i) => mitre(walls.at(i - 1), wall));
  const course = (base, top, depth, tone) => mass.block(corners.map(c => c(depth)), {
    holes: [corners.map(c => c(-0.19)).reverse()], base, top, tone, edges: false,
  });
  roofSheets(decks, ring, eave + 0.021, 3, 0.93);
  course(eave, eave + 0.065, 0.085, t.slate);
  course(eave + 0.065, eave + 0.19, 0.14, t.silver);
  for (const wall of [end, side]) {
    wall.band(0, wall.length, eave + 0.19, eave + 0.41, 0, t.paint[1], -0.18);
    wall.band(-0.12, wall.length + 0.12, eave + 0.41, eave + 0.49, 0.048, t.slate, -0.23);
  }
  for (const wall of [front, rear]) {
    for (const x of [0.18, wall.length - 0.18]) {
      wall.band(x - 0.065, x + 0.065, 0.15, eave + 0.1, 0.143, t.paint[1], 0.025);
      for (const y of [0.46, 2.68]) wall.band(x - 0.076, x + 0.076, y, y + 0.042, 0.159, t.slate);
    }
  }
  // Pair the rear louvres with short stacks on square flashing.
  for (const x of [3.25, 11.86]) {
    rear.band(x - 0.72, x + 0.72, 2.61, 3.49, 0.063, t.slate);
    rear.band(x - 0.76, x + 0.76, 3.49, 3.55, 0.18, t.silver);
    for (let i = 0; i < 7; i++) {
      const y = 2.69 + i * 0.115;
      rear.panel(x - 0.66, x + 0.66, y, y + 0.048, t.roofs[2], 0.09);
    }
    const pipe = r => Array.from({ length: 10 }, (_, i) => {
      const a = i * Math.PI / 5;
      return rear.point(x + r * Math.cos(a), -1.16 - r * Math.sin(a));
    });
    rear.band(x - 0.37, x + 0.37, eave, eave + 0.13, -0.78, t.slate, -1.54);
    mass.loft(pipe(0.27), pipe(0.18), eave + 0.13, eave + 0.29, t.silver);
    mass.loft(pipe(0.18), pipe(0.18), eave + 0.29, eave + 0.65, t.paint[1]);
    mass.loft(pipe(0.26), pipe(0.12), eave + 0.65, eave + 0.76, t.slate, { cap: true, soffit: true });
  }
}

// The mapped drive turns directly in front of the shorter shutter.
// Widen the apron only beyond the turn and stop its curb before the
// tree island. The parking bays behind the garage keep their full depth.
function garageApron(mass, [end, rear, side, front]) {
  const left = 9.18, right = front.length + 0.46;
  for (let i = 0; i < 3; i++) {
    const a = left + (right - left) * i / 3, b = a + (right - left) / 3;
    for (const [near, far] of [[0.25, 2.71], [2.74, 5.38]]) {
      front.band(a + 0.012, b - 0.012, 0, 0.018, far, t.roofs[2], near);
    }
    front.band(a, b, 0, 0.016, 5.59, t.slate, 5.38);
    for (const d of [5.42, 5.51]) front.band(a + 0.047, b - 0.047, 0.016, 0.021, d + 0.046, t.tires, d);
  }
  const corner = mitre(end, rear);
  const stations = [d => end.point(-5.5, 0.56 + d), d => corner(0.56 + d),
    d => rear.point(rear.length - 0.21, 0.56 + d)];
  sidewalkCurb(mass, stations, 0.26);
  mass.block([end.point(end.length, 0.56), corner(0.56), rear.point(0, 0.56), rear.point(0)],
    { top: 0.018, tone: t.roofs[2], edges: false });
  // Widen the paving at the pedestrian door, flush with the lot.
  for (const f of [end, rear, side]) {
    const n = Math.round(f.length / 1.6);
    const width = f === side ? 1.42 : 0.56;
    for (let i = 0; i < n; i++) {
      f.band(i * f.length / n + 0.009, (i + 1) * f.length / n - 0.009, 0, 0.018, width, t.roofs[2]);
    }
  }
}

// Boush at the boulevard. The five pairs of short mapped drives
// terminate at opposite edges of the canopy. The cross arm covers
// the walk to the shop, so only the islands should stop the walker.
export function boushCanopy(mass, bricks, decks, ring) {
  const f = face(mass, ring[16], ring[10]);
  const { point, band, rect } = f;
  const colliders = [];
  mass.block(ring, { base: 4.63, top: 5.46, tone: t.paint[0], soffit: true, edges: false });
  roofSheets(decks, ring, 5.48, 16);
  around(mass, ring, ({ length, band }) => {
    band(0, length, 4.62, 4.73, 0.035, t.slate, -0.12);
    band(0, length, 5.43, 5.56, 0.045, t.silver, -0.16);
  });

  // Joint the apron across the pump rows. Keep the broad cross
  // aisle behind it flat and the path under the link uninterrupted.
  const centres = [1.84, 9.92, 19.84, 29.04, 35.62, 44.13];
  const cuts = [-0.62, ...centres, 48.56];
  for (let i = 1; i < cuts.length; i++) {
    const a = cuts[i - 1], b = cuts[i];
    const n = Math.ceil((b - a) / 5);
    for (let j = 0; j < n; j++) {
      const l = a + j * (b - a) / n, r = a + (j + 1) * (b - a) / n;
      for (const d of [-3.4, 0.7, 4.8, 8.9]) {
        band(l + 0.014, r - 0.014, 0, 0.03, d + 4.07, t.roofs[0], d);
      }
    }
    if (i === 1 || i === cuts.length - 1) continue;
    for (const d of [2.1, 7.12]) {
      const x = (a + b) / 2;
      band(x - 0.62, x + 0.62, 4.57, 4.63, d + 0.32, t.silver, d - 0.32);
      band(x - 0.55, x + 0.55, 4.55, 4.57, d + 0.26, t.lintel, d - 0.26);
    }
  }

  // The cross aisle runs between the pump slab and the shop.
  // Keep the path under the projecting arm level across that drive.
  for (let i = 0; i < 5; i++) {
    const d = 13 + i * 1.83;
    band(17.92, 21.76, 0, 0.029, d + 1.81, t.roofs[2], d);
  }
  for (const x of centres) {
    const island = inset => {
      const r = 0.74 - inset, a = 0.84 + inset, b = 8.14 - inset;
      return [point(x - r, b - 0.36), point(x - r + 0.36, b), point(x + r - 0.36, b),
        point(x + r, b - 0.36), point(x + r, a + 0.36), point(x + r - 0.36, a),
        point(x - r + 0.36, a), point(x - r, a + 0.36)];
    };
    const rim = island(0);
    colliders.push(...strips(rim, { step: 0.3 }));
    mass.loft(rim, island(0.045), 0, 0.15, t.cornice, { cap: true });
    mass.loft(island(0.16), island(0.19), 0.15, 0.18, t.roofs[1], { cap: true });
    const pier = rect(x - 0.4, x + 0.4, 5.08, 4.28);
    mass.block(pier, { base: 0.18, top: 1.32, tone: t.masonry[3], edges: false });
    around(mass, pier, (_, i) => brickFace(bricks, pier[i], pier[(i + 1) % 4], 1.32,
      t.masonry[3], 0.18, { rise: 0.18 }));
    band(x - 0.46, x + 0.46, 1.32, 1.43, 5.14, t.precast, 4.22);
    band(x - 0.31, x + 0.31, 1.43, 4.63, 4.99, t.paint[0], 4.37);
    band(x - 0.52, x + 0.52, 4.42, 4.63, 5.2, t.silver, 4.16);
    for (const d of [2.51, 6.62]) {
      const pump = face(mass, point(x, d + 1), point(x, d - 1));
      dispenser(mass, pump);
      const end = d < 4 ? 1.27 : 7.76;
      band(x - 0.38, x + 0.38, 0.72, 0.81, end + 0.05, t.theatreBlock, end - 0.05);
      for (const u of [x - 0.37, x + 0.37]) {
        band(u - 0.05, u + 0.05, 0.18, 0.81, end + 0.05, t.theatreBlock, end - 0.05);
      }
    }
  }
  return colliders;
}

// Leave both faces unlettered. The hose hangs between the top
// rail and the recess alongside the dark payment panel.
function dispenser(mass, f) {
  f.band(0.36, 1.64, 0.18, 0.29, 0.39, t.tires, -0.39);
  f.band(0.41, 1.59, 0.29, 1.09, 0.32, t.slate, -0.32);
  f.band(0.41, 1.59, 1.09, 1.82, 0.32, t.paint[0], -0.32);
  f.band(0.28, 1.72, 2.14, 2.31, 0.45, t.silver, -0.45);
  const hose = [[1.62, 2.15], [1.84, 1.61], [1.91, 0.59], [1.82, 0.42], [1.68, 0.5], [1.52, 1.36]];
  for (const side of [f, face(mass, f.point(2), f.point(0))]) {
    side.band(0.41, 0.49, 1.82, 2.14, 0.26, t.silver, -0.26);
    side.panel(0.66, 1.34, 1.16, 1.72, t.tires, 0.33);
    side.panel(0.73, 1.27, 1.36, 1.65, t.glass, 0.34, t.sky);
    side.band(1.45, 1.56, 1.05, 1.46, 0.39, t.tires, 0.32);
    for (let i = 1; i < hose.length; i++) bar(mass, side, ...hose[i - 1], ...hose[i], 0.045, 0.37, t.tires);
  }
}

// The district directory's wash photo shows pale brick piers,
// a dark opening and horizontal bands below a projecting cap.
// Keep the translucent shutters down at both mapped drive ends.
export function boushStation(mass, bricks, glass, decks, ring, wash) {
  const head = wash ? 3.48 : 3.16, roof = wash ? 4.35 : 4.76;
  const tone = t.masonry[3];
  const walls = ring.map((p, i) => face(mass, p, ring[(i + 1) % ring.length]));
  const outline = [];
  for (const [i, f] of walls.entries()) {
    // The wash lane nodes split both end walls down the middle.
    if (wash && (i === 6 || i === 9)) continue;
    const bay = wash && (i === 5 || i === 8);
    const door = !wash && i === 0;
    const shop = !wash && (i === 2 || i === 14);
    const wall = bay ? face(mass, ring[i], ring[(i + 2) % ring.length]) : f;
    const { length: w, point, band } = wall;
    const bond = (a, b, base = 0) => brickFace(bricks, a, b, roof, tone, base, { rise: base });
    outline.push(ring[i]);
    if (!bay && !door && !shop) {
      bond(point(0), point(w));
      band(0, w, 0, 0.42, 0.04, t.masonry[2]);
      if (!wash && i === 10) {
        // The back of the shop faces the service lane. Keep the
        // metal doors and rain leaders tight against the wall.
        for (const x of [4.02, w - 4.18]) {
          band(x - 0.82, x + 0.82, 0, 2.52, 0.075, t.recess);
          band(x - 0.74, x + 0.74, 0.04, 2.45, 0.096, t.slate);
          wall.panel(x - 0.7, x + 0.7, 0.08, 0.38, t.windows[0], 0.102);
          band(x + 0.48, x + 0.54, 0.92, 1.32, 0.16, t.silver, 0.096);
          band(x - 0.95, x + 0.95, 2.52, 2.64, 0.49, t.cornice);
        }
        for (const x of [0.64, w / 2, w - 0.64]) {
          band(x - 0.068, x + 0.068, 0, roof - 0.42, 0.16, t.slate);
          band(x - 0.21, x + 0.21, roof - 0.76, roof - 0.42, 0.24, t.slate);
        }
      }
      if (w > 6) {
        band(0, w, 2.82, 3.04, 0.055, t.masonry[2]);
        for (let x = 1.7; x < w - 1; x += 4.6) {
          if (!wash && i === 10 && Math.abs(x - w / 2) < 1) continue;
          wall.panel(x - 0.7, x + 0.7, 2.05, 2.74, t.recess, 0.04);
          for (let j = 0; j < 5; j++) {
            const y = 2.08 + j * 0.13;
            band(x - 0.68, x + 0.68, y, y + 0.052, 0.09, t.slate);
          }
        }
      }
      continue;
    }
    const l = bay ? (w - 4.88) / 2 : 0.52, r = w - l;
    const depth = bay ? 0.61 : door ? 0.84 : 0.28;
    const a = point(l), b = point(l, -depth), c = point(r, -depth), d = point(r);
    outline.push(a, b, c, d);
    bond(point(0), a);
    bond(d, point(w));
    bond(a, d, head);
    const back = face(mass, b, c);
    const sill = shop ? 0.58 : 0.035;
    band(l, r, 0, sill, shop ? 0.075 : 0, t.precast, -depth);
    if (bay) {
      back.band(0, r - l, sill, head, 0.08, t.slate);
      for (let j = 0; j < 6; j++) {
        const y = 0.16 + j * 0.53;
        back.panel(0.08, r - l - 0.08, y, y + 0.48, t.windows[0], 0.1, t.windows[3]);
      }
    } else {
      lights(glass, back, 0, r - l, sill, head, door ? 4 : 6, t.slate, i);
      back.band(0, r - l, 2.39, 2.48, 0.115, t.slate);
      if (door) doors(back, (r - l) / 2, (r - l) / 4, t.slate, 2.39);
      else {
        band(l, r, 0, 0.49, 0.015, t.masonry[2]);
        band(l, r, head, head + 0.17, 1.1, t.slate);
      }
    }
    if (door || bay) {
      const out = door ? 1.56 : 0.17;
      band(-0.11, w + 0.11, roof - 0.56, roof + 0.31, out, t.lintel, -0.22);
      band(-0.17, w + 0.17, roof + 0.31, roof + 0.44, out + 0.08, t.slate, -0.27);
      for (const x of [l, r]) band(x - 0.065, x + 0.065, 0.04, head, 0.07, t.cornice, -depth);
    }
  }
  mass.block(outline, { top: head, tone, edges: false });
  mass.block(ring, { base: head, top: roof, tone, roof: t.roofs[1], soffit: true, edges: false });
  roofSheets(decks, ring, roof + 0.021, wash ? 7 : 10);
  const corners = walls.map((f, i) => mitre(walls.at(i - 1), f));
  const rim = (base, top, depth, tone) => mass.block(corners.map(c => c(depth)), {
    holes: [corners.map(c => c(-0.19)).reverse()], base, top, tone, edges: false,
  });
  rim(roof - 0.52, roof - 0.34, 0.086, t.slate);
  rim(roof - 0.34, roof + 0.16, 0.12, t.lintel);
  rim(roof + 0.16, roof + 0.25, 0.175, t.silver);

  if (!wash) {
    // The canopy link stops just short of the entry. Fit a flush
    // apron between the flanking walks and taper both curb ends.
    for (const i of [2, 0, 14]) {
      const { band, length, point } = walls[i];
      const n = i === 0 ? 3 : 5, depth = i === 0 ? 1.86 : 3.42;
      for (let j = 0; j < n; j++) {
        band(length * j / n + 0.01, length * (j + 1) / n - 0.01, 0, 0.021, depth, t.roofs[2]);
      }
      if (i !== 0) {
        const stations = [0.06, length - 0.06].map(x => d => point(x, depth - d));
        sidewalkCurb(mass, stations, 0.26);
      }
    }
  }
}
