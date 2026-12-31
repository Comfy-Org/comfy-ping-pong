import { baylorFence, baylorSteps } from './FreemasonSteps.js';
import { roundel } from './NorthTrim.js';
import { cellar, panelDoor, rainLeader, shingleRoof } from './FreemasonJoinery.js';
import { FRONTAGE, leafTints } from '../materials.js';
import { STREET } from './Podium.js';
import { edgeFrame } from './Frontage.js';
import { brickPanel } from './parts.js';
import { around, brickBlock, brickFace, face, sash } from './StreetFront.js';

const { masonry, lintel, cornice, slate, bronze, precast, lancet, sky } = FRONTAGE;
const eaves = 6.98;

function lights(glass, f, x, sill, seed, height = 1.92) {
  const head = sill + height;
  sash(glass, f, x, 1.14, sill, head, seed);
  f.band(x - 0.72, x + 0.72, sill - 0.14, sill - 0.06, 0.16, precast);
  f.band(x - 0.68, x + 0.68, head + 0.08, head + 0.24, 0.12, masonry[1]);
  for (const dx of [-0.26, 0.26]) f.panel(x + dx - 0.015, x + dx + 0.015, sill, head, lintel, 0.12);
  for (const dy of [0.28, 0.795]) {
    const y = sill + height * dy;
    f.panel(x - 0.51, x + 0.51, y, y + 0.032, lintel, 0.128);
  }
}

// Both ends of the pitched roof are visible around the bend. Cut
// the brick sheet at the rake, keeping the mortar courses horizontal.
function gable(mass, bricks, glass, f, centre, width, rise, tone, base = eaves) {
  const half = width / 2;
  const { rect, point } = f;
  mass.loft(rect(centre - half, centre + half, 0, -0.26),
    rect(centre - 0.01, centre + 0.01, 0, -0.26), base, base + rise, tone);
  if (bricks) {
    const wall = brickPanel(width, rise, tone);
    const { position, uv } = wall.attributes;
    position.setX(0, 0);
    uv.setX(0, uv.getX(1) / 2);
    wall.setIndex([0, 2, 3]);
    const [x, z] = point(centre, 0.018);
    const [u, v] = point(centre + 1, 0.018);
    bricks.add(wall, x, base + rise / 2, z, Math.atan2(v - z, x - u));
  } else {
    for (let y = 0; y < rise; y += 0.19) {
      const span = half * (1 - (y + 0.19) / rise);
      if (span > 0) f.panel(centre - span, centre + span, base + y, base + y + 0.18, tone, 0.015, FRONTAGE.officeGlass[0]);
    }
  }
  if (glass) lights(glass, f, centre, base + 0.34, 1, 1.21);
  for (const side of [-1, 1]) {
    const bar = t => rect(t - 0.16, t + 0.16, 0.44, -0.14);
    mass.loft(bar(centre + side * (half + 0.12)), bar(centre), base - 0.18,
      base + rise + 0.07, lintel, { cap: true, soffit: true });
  }
}

// Two continuous shingled planes over each wing. Run the ridge of
// the projecting bays back into the main slope, above the porches.
function pitch(mass, shingles, f, centre, width, run, rise, wallTop = eaves) {
  const half = width / 2 + 0.32;
  const front = 0.48, rear = -run;
  const base = wallTop - 0.07, high = wallTop + rise + 0.24;
  const section = r => f.rect(centre - r, centre + r, -0.19, rear + 0.67);
  mass.loft(section(half), section(0.03), base - 0.16, high - 0.16, slate, { soffit: true, cap: true });
  shingleRoof(shingles, f, centre, half, front, rear, base, high);
  for (const side of [-1, 1]) {
    const x = centre + side * half;
    // Close the underside of the projecting rake at the street and rear.
    for (const d of [front, rear + 0.63]) {
      const trim = t => f.rect(t - 0.094, t + 0.094, d, d - 0.64);
      mass.loft(trim(x), trim(centre), base - 0.06, high - 0.06, cornice, { cap: true, soffit: true });
    }
    f.band(x - 0.07, x + 0.07, base - 0.28, base, front, lintel, rear);
  }
}

// Set the cheeks and ridges into the slope. The museum row has a
// deeper roof and a wider spacing between the middle two dormers.
function dormers(mass, glass, back, depth = 11.08, rise = 3.91, positions = [0.19, 0.5, 0.81]) {
  const { rect, band, length } = back;
  const slope = (rise + 0.31) / (depth / 2 + 0.32);
  const front = -0.92, base = eaves - 0.07 + (0.32 - front) * slope;
  const spring = base + 1.56, peak = spring + 0.82;
  const rear = front - (peak - base) / slope;
  for (const fraction of positions) {
    const x = length * fraction;
    const section = (half, d) => rect(x - half, x + half, d, rear);
    mass.block(section(0.93, front), { base: base - 0.13, top: spring, tone: lintel });
    mass.loft(section(0.93, front), section(0.025, front), spring, peak, lintel, { cap: true });
    const f = face(mass, back.point(x - 0.93, front), back.point(x + 0.93, front));
    sash(glass, f, 0.93, 1.08, base + 0.12, spring - 0.09, Math.round(x));
    band(x - 0.78, x + 0.78, base, base + 0.14, front + 0.14, cornice, front);
    for (const side of [-1, 1]) {
      const strip = t => rect(x + t - 0.096, x + t + 0.096, front + 0.21, rear - 0.1);
      mass.loft(strip(side * 1.12), strip(0), spring - 0.07, peak + 0.11,
        slate, { cap: true, soffit: true });
    }
  }
}

// Open galleries occupy the setbacks at the ends of the street wall.
// The door and sidelights stay behind the two railings.
function gallery(glass, f) {
  const { length: w, band, panel } = f;
  for (const floor of [0, 1]) {
    const y = 0.22 + floor * 3.24;
    band(0, w, y - 0.22, y, 1.93, cornice);
    panel(0.72, w - 0.72, y, y + 2.59, lintel, 0.06);
    for (let i = 0; i < 3; i++) {
      const a = 0.83 + (w - 1.57) * i / 3;
      glass.panel(f.point(a), f.point(a + (w - 1.87) / 3), y + 0.26, y + 2.48, lancet, 0.087, sky);
    }
    band(0, w, y + 0.93, y + 1.04, 1.83, lintel, 1.68);
    band(0, w, y + 0.11, y + 0.18, 1.8, lintel, 1.7);
    for (const a of [0.2, w - 0.26]) {
      band(a, a + 0.1, y + 0.93, y + 1.04, 1.72, lintel);
      for (let d = 0.08; d < 1.65; d += 0.18) band(a, a + 0.05, y, y + 0.93, d + 0.05, lintel, d);
    }
    for (let t = 0.28; t < w - 0.2; t += 0.18) {
      band(t, t + 0.048, y + 0.18, y + 0.93, 1.78, lintel, 1.72);
    }
  }
  for (const a of [0.12, w - 0.34]) band(a, a + 0.22, 0, eaves, 1.89, lintel, 1.62);
  band(0, w, eaves - 0.48, eaves, 2.03, lintel);
}

// The two recessed entries opposite the museum row have round posts,
// a glazed leaf between narrow sidelights and three brick nosings.
function recessedEntry(mass, glass, f, x, tone) {
  const { band, panel, point, rect } = f;
  for (const [half, depth, y, top] of [[1.78, 1.84, 0, 0.14], [1.7, 1.61, 0.14, 0.27], [1.63, 1.38, 0.27, 0.4]]) {
    band(x - half, x + half, y, top, depth, masonry[2]);
    const n = Math.round(2 * half / 0.118), pitch = 2 * half / n;
    for (let i = 0; i < n; i++) {
      const l = x - half + pitch * i;
      band(l + 0.005, l + pitch - 0.005, top - 0.083, top + 0.009,
        depth + 0.025, masonry[i % 5 ? 0 : 1], depth - 0.2);
    }
  }
  for (const s of [-1, 1]) {
    const t = x + s * 1.33;
    const ring = r => Array.from({ length: 14 }, (_, i) => {
      const a = i * Math.PI / 7;
      return point(t + r * Math.cos(a), 1.15 - r * Math.sin(a));
    });
    band(t - 0.2, t + 0.2, 0.405, 0.49, 1.35, precast, 0.95);
    mass.loft(ring(0.19), ring(0.142), 0.49, 0.57, lintel, { cap: true });
    mass.loft(ring(0.142), ring(0.114), 0.57, 2.83, lintel);
    mass.loft(ring(0.138), ring(0.183), 2.83, 2.93, precast, { soffit: true });
    band(t - 0.19, t + 0.19, 2.93, 3.01, 1.34, lintel, 0.96);
  }
  const pane = (l, r, a, b) => glass.panel(point(x + l), point(x + r), a, b, slate, 0.113, sky);
  band(x - 1, x + 1, 0.41, 2.91, 0.093, tone);
  pane(-0.93, 0.93, 2.54, 2.84);
  pane(-0.34, 0.34, 1.31, 2.35);
  // Sweep the head of the glass under a shallow segmental arch.
  const h = t => 2.35 - 0.94 * t * t;
  const arch = (l, r) => rect(x + l, x + r, 0.143, 0.098);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const a = s * i * 0.068, b = s * (i + 1) * 0.068;
      const l = Math.min(a, b), r = Math.max(a, b);
      mass.loft(arch(b - 0.001, b + 0.001), arch(l, r), h(b), h(a), tone);
      panel(x + l, x + r, h(a), 2.47, tone, 0.143);
    }
    const t = x + s * 0.77;
    pane(s * 0.77 - 0.11, s * 0.77 + 0.11, 1.31, 2.4);
    band(t - 0.15, t + 0.15, 0.59, 1.2, 0.119, FRONTAGE.recess, 0.085);
    band(t - 0.113, t + 0.113, 0.63, 1.16, 0.139, tone, 0.117);
    const stile = x + s * 0.54;
    band(stile - 0.047, stile + 0.047, 0.41, 2.5, 0.16, tone, 0.09);
  }
  band(x - 0.38, x + 0.38, 0.59, 1.2, 0.119, FRONTAGE.recess, 0.09);
  band(x - 0.34, x + 0.34, 0.63, 1.16, 0.139, tone, 0.117);
  band(x - 0.46, x - 0.385, 1.13, 1.37, 0.176, FRONTAGE.silver, 0.093);
  band(x - 0.451, x - 0.312, 1.23, 1.263, 0.224, precast, 0.161);
  band(x - 1.04, x + 1.04, 0.4, 0.45, 0.23, cornice);
}

function porch(mass, f, x, { lightDoor = false, doorTone = lightDoor ? precast : lancet, entryGlass, gabled = !!entryGlass }) {
  const { band, rect } = f;
  if (entryGlass) recessedEntry(mass, entryGlass, f, x, doorTone);
  else squareEntry(mass, f, x, lightDoor, doorTone);
  band(x - 1.66, x + 1.66, 3, 3.42, 1.58, lintel);
  band(x - 1.72, x + 1.72, 3.32, 3.415, 1.665, precast);
  band(x - 0.15, x + 0.15, 2.914, 3, 1.05, bronze, 0.75);
  band(x - 0.103, x + 0.103, 2.798, 2.914, 1.004, FRONTAGE.shop, 0.796);
  const rear = gabled ? 1.79 : 1.23;
  mass.loft(rect(x - 1.79, x + 1.79, 1.71, 0), rect(x - rear, x + rear, 0.16, 0),
    3.42, 3.98, slate, { cap: true, soffit: true });
  if (gabled) porchTrim(mass, f, x, !!entryGlass);
}

function squareEntry(mass, f, x, lightDoor, doorTone) {
  const { band, panel, rect } = f;
  band(x - 1.78, x + 1.78, 0, 0.16, 1.84, masonry[2]);
  band(x - 1.67, x + 1.67, 0.16, 0.31, 1.61, masonry[0]);
  band(x - 1.62, x + 1.62, 0.31, 0.4, 1.5, precast);
  panel(x - 1.09, x + 1.09, 0.4, 2.91, lightDoor ? lintel : bronze, 0.04);
  panel(x - 0.51, x + 0.51, 0.4, 2.54, doorTone, 0.08, lightDoor ? lintel : slate);
  panel(x - 0.43, x + 0.43, 1.37, 2.45, slate, 0.1, sky);
  panel(x - 0.98, x + 0.98, 2.59, 2.84, slate, 0.1, sky);
  for (const s of [-1, 1]) {
    const a = x + s * 0.78, c = x + s * 1.33;
    panel(a - 0.15, a + 0.15, 0.72, 2.46, slate, 0.09, sky);
    band(c - 0.13, c + 0.13, 0.4, 3.01, 1.38, lintel, 1.12);
    for (const h of [0.4, 2.87]) band(c - 0.2, c + 0.2, h, h + 0.16, 1.45, precast, 1.05);
  }
  // Glazed upper leaves, paired raised lower panels and a narrow
  // divided transom under the swept metal hood.
  const trim = lightDoor ? lintel : bronze;
  for (const dx of [-0.61, -0.203, 0.203, 0.61]) {
    panel(x + dx - 0.017, x + dx + 0.017, 2.59, 2.84, trim, 0.133);
  }
  panel(x - 0.02, x + 0.02, 1.37, 2.45, trim, 0.133);
  for (const y of [1.74, 2.095]) panel(x - 0.43, x + 0.43, y, y + 0.034, trim, 0.141);
  for (const sign of [-1, 1]) {
    const t = x + sign * 0.223;
    panel(t - 0.18, t + 0.18, 0.51, 1.26, trim, 0.101);
    panel(t - 0.146, t + 0.146, 0.557, 1.213, doorTone, 0.113);
    const a = x + sign * 1.33;
    const brace = r => rect(a - r, a + r, 1.346, 1.17);
    mass.loft(brace(0.107), brace(0.426), 2.48, 3.01, lintel, { soffit: true });
  }
  band(x + 0.385, x + 0.46, 1.269, 1.344, 0.201, FRONTAGE.shop, 0.073);
}

// At the bend the metal porch hoods have a standing seam and small
// triangular cheeks. Close the ends of the fascia over the columns.
function porchTrim(mass, { rect, band, panel }, x, roundPosts) {
  for (let i = -3; i <= 3; i++) {
    const rib = (t, d) => rect(t - 0.019, t + 0.019, d + 0.074, d - 0.028);
    mass.loft(rib(x + i * 0.47, 1.71), rib(x + i * 0.47, 0.16), 3.42, 3.98,
      FRONTAGE.windows[1], { cap: true });
  }
  band(x - 1.8, x + 1.8, 3.395, 3.457, 1.76, slate, 1.61);
  band(x - 1.67, x + 1.67, 3.075, 3.131, 1.623, cornice, 1.55);
  for (const s of [-1, 1]) {
    const u = x + s * 1.64;
    const cheek = (d, w) => rect(u - w, u + w, d, 0);
    mass.loft(cheek(1.62, 0.067), cheek(0.036, 0.067), 3.42, 3.98, lintel, { cap: true });
    if (roundPosts) continue;
    const c = x + s * 1.33;
    panel(c - 0.089, c + 0.089, 0.67, 2.73, cornice, 1.39);
    panel(c - 0.067, c + 0.067, 0.71, 2.69, lintel, 1.401);
    for (const y of [0.575, 2.818]) band(c - 0.17, c + 0.17, y, y + 0.055, 1.421, lintel, 1.072);
  }
}

// Narrow boards fill the peak above the attic sash. Run a stepped
// white rake down to the two boxed cornice returns at the eaves.
function gableTrim(mass, { band, rect, panel }, x, width, rise) {
  const half = width / 2;
  const courses = Math.floor((rise - 1.94) / 0.16);
  for (let i = 0; i < courses; i++) {
    const y = 1.94 + i * 0.16, r = half * (1 - y / rise);
    const course = (a, d) => rect(x - a, x + a, d, 0.022);
    mass.loft(course(r, 0.091), course(r - 0.15 * half / rise, 0.062),
      eaves + y, eaves + y + 0.15, precast, { soffit: true });
  }
  band(x - 0.83, x + 0.83, eaves + 1.79, eaves + 1.876, 0.178, lintel);
  for (const s of [-1, 1]) {
    const t = x + s * half;
    const lip = a => rect(x + s * a - 0.058, x + s * a + 0.058, 0.47, 0.404);
    mass.loft(lip(half + 0.12), lip(0), eaves - 0.18, eaves + rise + 0.07, cornice, { cap: true });
    const u = t - s * 0.16;
    band(u - 0.49, u + 0.49, eaves - 0.29, eaves - 0.13, 0.49, lintel);
    band(u - 0.54, u + 0.54, eaves - 0.13, eaves - 0.058, 0.54, precast);
    panel(x + s * 0.68 - 0.044, x + s * 0.68 + 0.044, eaves + 0.27, eaves + 1.79, lintel, 0.14);
  }
}

// The surveyed eave projects over the boulevard walk. Keep the wall,
// gallery and collision strips on the same line behind it.
export function bendFootprint({ id, ring }) {
  // Both steps of the Bute shop overlap the Yarmouth paving.
  // Retain the jog and clear the crossing even at the outer corners
  // of the collision strips on this diagonal street.
  if (id === 407402066) {
    const end = edgeFrame(ring[0], ring[1]), front = edgeFrame(ring[6], ring[7]);
    return [end.point(0, -1.25), end.point(end.length, -1.25), ...ring.slice(2, 6),
      front.point(0, -1.25), front.point(front.length, -1.25)];
  }
  if (id !== 407402217) return ring;
  const end = edgeFrame(ring[3], ring[4]);
  return [...ring.slice(0, 3), end.point(0, -0.87), end.point(end.length, -0.87), ...ring.slice(5)];
}

// Separate clipped shrubs under the gables. The first and last
// crowns stay inside the bed, short of both flights of brick steps.
export function gableBed(mass, shadows, p, l, r) {
  const soil = [p(l, 1.54), p(r, 1.54), p(r, 0.39), p(l, 0.39)];
  mass.block(soil, { top: 0.03, tone: bronze, roof: bronze, edges: false });
  const n = Math.ceil((r - l) / 0.88);
  for (let i = 0; i < n; i++) {
    const u = l + 0.53 + (r - l - 1.06) * i / (n - 1);
    const v = 0.96 + 0.068 * Math.cos(i * 3);
    const height = 0.69 + 0.095 * Math.sin(u * 2.31);
    const ring = scale => Array.from({ length: 8 }, (_, j) => {
      const a = i * 1.32 + j * Math.PI / 4;
      return p(u + 0.53 * scale * Math.cos(a), v - 0.49 * scale * Math.sin(a));
    });
    mass.loft(ring(0.64), ring(1), 0.03, height * 0.52, leafTints[4]);
    mass.loft(ring(1), ring(0.79), height * 0.52, height * 0.86, leafTints[2]);
    mass.loft(ring(0.79), ring(0.42), height * 0.86, height, leafTints[i % 2], { cap: true });
    const [x, z] = p(u, v);
    shadows.disc(x, STREET, z, 0.28, 0.51, 0.57, 12, 0.033);
  }
}

// Both houses have recessed end galleries. The smaller house has
// a single wing and an offset entrance.
export function freemasonBend(mass, bricks, glass, shingles, building) {
  const ring = bendFootprint(building);
  const corner = building.id === 407402217;
  const tone = masonry[corner ? 0 : 1];
  const front = corner ? 0 : 4, rear = corner ? 4 : 0;
  brickBlock(mass, bricks, ring, eaves, tone);
  around(mass, ring, (f, i) => {
    const { length: w, band } = f;
    band(0, w, 0, 0.37, 0.09, masonry[2]);
    band(0, w, eaves - 0.34, eaves, 0.28, lintel, -0.13);
    if (i === 2 || (corner && i === 6)) return gallery(glass, f);
    if (i === front || w < 3) return;
    const n = Math.round(w / 3.38);
    for (let j = 0; j < n; j++) {
      const x = (j + 0.5) * w / n;
      for (const y of [0.84, 4.13]) lights(glass, f, x, y, i + j);
    }
  });
  const back = face(mass, ring[rear], ring[rear + 1]);
  const side = face(mass, back.point(0, -11.08), back.point(0));
  const far = face(mass, back.point(back.length), back.point(back.length, -11.08));
  pitch(mass, shingles, side, 5.54, 11.08, back.length + 0.48, 3.91);
  if (corner) dormers(mass, glass, back);
  for (const end of [side, far]) gable(mass, bricks, glass, end, 5.54, 11.08, 3.91, tone);

  const f = face(mass, ring[front], ring[front + 1]);
  const door = corner ? f.length / 2 : f.length - 2;
  porch(mass, f, door, { gabled: true });
  for (const s of [-1, 1]) lights(glass, f, door + s * 0.76, 4.48, 3, 1.47);
  for (const x of corner ? [3.29, f.length - 3.29] : [3.52]) {
    const width = corner ? 6.58 : 7.04;
    pitch(mass, shingles, f, x, width, 8.02, 3.24);
    gable(mass, bricks, glass, f, x, width, 3.24, tone);
    gableTrim(mass, f, x, width, 3.24);
    for (const t of [-2.06, 0, 2.06]) {
      for (const y of [0.84, 4.13]) lights(glass, f, x + t, y, Math.round(x + t));
    }
  }
  f.band(door - 1.72, door + 1.72, eaves, eaves + 0.14, 0.23, cornice, -2.63);
  mass.loft(f.rect(door - 1.72, door + 1.72, 0.28, -2.45), f.rect(door - 1.72, door + 1.72, -2.83, -3),
    eaves + 0.14, eaves + 0.78, slate, { cap: true, soffit: true });
}

// East Freemason, from the museum towards the bend. The recessed
// gallery faces bracket each front. The blue house has two oriels
// and a narrower, inset doorway between them.
export const museumFronts = new Map([
  // left gallery, entrance edge, right gallery, rear, depth, ridge rise
  [407402079, [2, 4, 6, 0, 13.54, 4.51]],
  [407402111, [1, 3, 5, 7, 13.42, 4.21]],
  [407402129, [1, 9, 17, 19, 13.54, 4.37]],
]);

// Chamfer the mapped square projections, keeping the widest extent
// at the wall and the glass centres on the surveyed outer line.
function cantedBays(mass, glass, ring, entry) {
  const outline = ring.slice();
  // Widen the reveal around the paired stair windows, keeping
  // the doorway centred on the path and behind the two bay fronts.
  const door = edgeFrame(ring[entry], ring[entry + 1]);
  outline[entry - 1] = door.point(-0.51, 0.65);
  outline[entry] = door.point(-0.51);
  outline[entry + 1] = door.point(door.length + 0.51);
  outline[entry + 2] = door.point(door.length + 0.51, 0.65);
  for (const i of [entry - 4, entry + 4]) {
    const { point, length: w } = edgeFrame(ring[i], ring[i + 1]);
    outline[i] = point(0.88);
    outline[i + 1] = point(w - 0.88);
    for (let j = i - 1; j <= i + 1; j++) {
      const f = face(mass, outline[j], outline[j + 1]);
      const half = f.length / 2;
      f.band(0, f.length, 0.29, eaves - 0.21, 0.049, lintel, -0.15);
      for (const y of [0.72, 4.06]) {
        sash(glass, f, half, f.length - 0.23, y, y + 2.14, j, 0.052);
      }
      for (const y of [0.58, 2.96, 3.89, 6.32]) f.band(-0.05, f.length + 0.05, y, y + 0.12, 0.15, precast);
      f.panel(0.13, f.length - 0.13, 3.19, 3.78, cornice, 0.062);
      f.panel(0.18, f.length - 0.18, 3.24, 3.73, lintel, 0.077);
    }
  }
  return outline;
}

// Across the street the same galleries flank a narrower stair bay.
// The first house has projecting brick gables, the next has clapboard
// siding over the chamfered bays and dormers set back from the eaves.
export const facingFronts = new Map([
  // The main eave ends above the galleries, behind the twin gables.
  [407402137, [2, 6, 10, 0, 12.94, 4.24]],
  [407402149, [2, 10, 18, 0, 13.89, 4.24]],
]);

// Upright bricks across the heads and a shallow projecting rowlock
// below each sash. Return both edges of the painted window casing.
function gableSash(f, x, sill, h) {
  const head = sill + h;
  for (const s of [-1, 1]) {
    const t = x + s * 0.572;
    f.band(t - 0.039, t + 0.039, sill - 0.053, head + 0.036, 0.135, lintel, 0.055);
  }
  f.band(x - 0.61, x + 0.61, head, head + 0.055, 0.138, precast);
  f.band(x - 0.69, x + 0.69, head + 0.06, head + 0.306, 0.125, FRONTAGE.stone);
  for (let i = -6; i <= 6; i++) {
    const t = x + i * 0.106, tone = masonry[i % 3 ? 0 : 2];
    f.panel(t - 0.047, t + 0.047, head + 0.063, head + 0.302, tone, 0.132);
    f.panel(t - 0.047, t + 0.047, sill - 0.136, sill - 0.062, tone, 0.168);
  }
}

export function museumRow(mass, bricks, glass, shingles, { id, ring }) {
  const [west, entry, east, rear, depth, rise] = museumFronts.get(id) ?? facingFronts.get(id);
  const white = id === 407402149, paired = id === 407402137;
  const painted = id === 407402129 || white;
  const tone = painted ? FRONTAGE.paint[white ? 0 : 4] : masonry[id === 407402079 || paired ? 1 : 0];
  const walls = painted ? cantedBays(mass, glass, ring, entry) : ring;
  if (painted) mass.block(walls, { top: eaves, tone });
  else brickBlock(mass, bricks, walls, eaves, tone);
  around(mass, walls, (f, i) => {
    const { length: w, band } = f;
    band(0, w, 0, 0.31, 0.08, masonry[2]);
    if (!paired || Math.abs(i - entry) !== 2) band(0, w, eaves - 0.33, eaves, 0.21, lintel, -0.14);
    if (i === west || i === east) return gallery(glass, f);
    if (painted) {
      for (let y = 0.31; y < eaves - 0.33; y += 0.19) {
        f.panel(0, w, y, y + 0.18, tone, 0.015, FRONTAGE.officeGlass[0]);
      }
    }
    if (i > west && i < east) return;
    const n = i === rear ? 8 : 3;
    for (let j = 0; j < n; j++) {
      for (const y of [0.78, 4.14]) lights(glass, f, (j + 0.5) * w / n, y, i + j);
    }
  });

  const front = face(mass, ring[entry], ring[entry + 1]);
  const centre = front.length / 2;
  if (paired) brickFace(bricks, ring[entry], ring[entry + 1], eaves, tone, 0, { scale: 1 });
  porch(mass, front, centre, { lightDoor: painted, doorTone: white ? FRONTAGE.paint[3] : undefined,
    entryGlass: paired || white ? glass : null });
  for (const i of [west, east]) {
    const f = face(mass, ring[i], ring[i + 1]);
    const u = i === west ? 0.24 : f.length - 0.24;
    const edge = face(mass, f.point(0, 1.89), f.point(f.length, 1.89));
    rainLeader(mass, edge, u, eaves - 0.28, 0.13, lintel);
    for (const y of [3.25, 6.58]) {
      edge.band(0, f.length, y, y + 0.086, 0.116, precast, -0.21);
    }
  }
  for (const sign of [-1, 1]) {
    const x = centre + sign * 0.79;
    sash(glass, front, x, 0.83, 4.32, 5.88, 3);
    if (painted) continue;
    if (paired) {
      const i = entry + sign * 2;
      const bay = face(mass, ring[i], ring[i + 1]);
      const mid = bay.length / 2;
      for (const dx of [-2.12, 0, 2.12]) {
        for (const y of [0.78, 4.14]) {
          lights(glass, bay, mid + dx, y, i);
          gableSash(bay, mid + dx, y, 1.92);
        }
      }
      pitch(mass, shingles, bay, mid, bay.length, depth / 2, 3.61);
      gable(mass, bricks, glass, bay, mid, bay.length, 3.61, tone);
      gableTrim(mass, bay, mid, bay.length, 3.61);
      gableSash(bay, mid, eaves + 0.34, 1.21);
      for (const side of [-1, 1]) rainLeader(mass, bay, mid + side * (mid - 0.14), eaves - 0.23, 0.4, lintel);
      continue;
    }
    for (const t of [0.19, 0.316, 0.44]) {
      const at = centre + sign * front.length * t;
      for (const y of [0.78, 4.14]) lights(glass, front, at, y, Math.round(at));
    }
  }

  // A single shingle ridge spans both open wings. Close the area
  // above the railings with a soffit and return the fascia at the ends.
  const back = face(mass, ring[rear], ring[(rear + 1) % ring.length]);
  const { point, length: w } = back;
  const street = face(mass, point(w, -depth), point(0, -depth));
  const side = face(mass, point(0, -depth), point(0));
  const end = face(mass, point(w), point(w, -depth));
  back.band(0, w, eaves - 0.19, eaves, 0.15, cornice, -depth);
  pitch(mass, shingles, side, depth / 2, depth, w + 0.48, rise);
  for (const wall of [side, end]) {
    gable(mass, painted ? null : bricks, glass, wall, depth / 2, depth, rise, tone);
  }
  if (!paired) dormers(mass, glass, street, depth, rise, [0.225, 0.361, 0.639, 0.775]);
  dormers(mass, glass, back, depth, rise);
}

// Willoughby–Baylor. The wing behind the west wall is narrower and
// lower than the main house. Keep the entrance on the end bay and
// the pair of stacks on the opposite gable.
export function baylorHouse(mass, bricks, glass, shingles, { ring }) {
  const front = face(mass, ring[4], ring[5]);
  const { length: w, point, panel } = front;
  const depth = 11.65, top = 8.56, rise = 3.91;
  const tone = masonry[0];
  const rear = face(mass, ring[0], ring[1]);
  const west = face(mass, point(0, -depth), point(0));
  const east = face(mass, point(w), point(w, -depth));
  brickBlock(mass, bricks, ring, top, tone);
  pitch(mass, shingles, west, depth / 2, depth, w + 0.48, rise, top);
  for (const end of [west, east]) {
    gable(mass, bricks, null, end, depth / 2, depth, rise, tone, top);
    // A single attic light between the stacks, paired sashes and
    // a small circular vent on the lane gable facing the crossing.
    for (const dx of end === east ? [0] : [-1.64, 1.64]) {
      lights(glass, end, depth / 2 + dx, top + 0.14, 2, 1.42);
      gableSash(end, depth / 2 + dx, top + 0.14, 1.42);
    }
  }
  roundel(mass, west, depth / 2, top + 2.47, 0.38, 0.106, precast);
  roundel(mass, west, depth / 2, top + 2.47, 0.29, 0.135, slate);
  for (const i of [-2, -1, 0, 1, 2]) {
    const y = top + 2.47 + i * 0.093, r = Math.sqrt(0.27 ** 2 - (i * 0.093) ** 2);
    west.band(depth / 2 - r, depth / 2 + r, y, y + 0.036, 0.152, cornice, 0.125);
  }
  for (const d of [2.63, 8.83]) {
    const stack = front.rect(w - 0.99, w - 0.21, -d + 0.72, -d - 0.72);
    mass.block(stack, { base: top, top: 13.04, tone, roof: FRONTAGE.tires, edges: false });
    around(mass, stack, ({ point, length }) => {
      brickFace(bricks, point(0), point(length), 13.04, tone, top, { rise: top });
    });
    const flues = [-0.34, 0.34].map(v => front.rect(w - 0.83, w - 0.37, -d + v + 0.24, -d + v - 0.24).reverse());
    for (const [r, y, h] of [[0.035, 13.04, 13.15], [0.076, 13.15, 13.27], [0.052, 13.27, 13.32]]) {
      mass.block(front.rect(w - 0.99 - r, w - 0.21 + r, -d + 0.72 + r, -d - 0.72 - r),
        { base: y, top: h, holes: flues, tone: masonry[2], roof: tone, soffit: true, edges: false });
    }
  }
  // The short return has its own sloping roof below the rear cornice.
  const tail = face(mass, ring[2], ring[3]);
  const run = tail.length;
  mass.loft(tail.rect(-0.15, run + 0.15, 0.21, -3.16), tail.rect(-0.15, run + 0.15, -2.98, -3.16),
    top, top + 0.91, slate, { cap: true, soffit: true });
  for (const f of [front, rear, tail]) {
    f.band(-0.09, f.length + 0.09, top - 0.41, top - 0.18, 0.19, precast);
    f.band(-0.14, f.length + 0.14, top - 0.19, top, 0.34, lintel);
    for (let i = 0.12; i < f.length; i += 0.32) f.band(i, i + 0.14, top - 0.33, top - 0.18, 0.29, lintel);
  }
  const bay = (f, x, door = false) => {
    for (const sill of door ? [5.46] : [1.93, 5.46]) {
      const h = sill < 3 ? 2.14 : 1.91;
      lights(glass, f, x, sill, Math.floor(x), h);
      if (f !== tail && f !== rear) gableSash(f, x, sill, h);
    }
    if (!door) cellar(f, x, 0.47, slate);
  };
  const entry = 1.98;
  for (const x of [entry, w / 2, w - entry]) bay(front, x, x === entry);
  for (const x of [3.47, 8.18]) bay(west, x);
  for (const x of [1.38, 5.82]) bay(east, x);
  for (const f of [rear, tail]) for (const x of [1.21, f.length - 1.21]) bay(f, x);

  rainLeader(mass, front, w - 0.32, top, 0.31, cornice);
  baylorSteps(mass, front, entry);
  baylorFence(mass, bricks, front, entry + 1.95);
  panel(entry - 1.03, entry + 1.03, 1.08, 4.13, lintel, 0.07);
  panel(entry - 0.56, entry + 0.56, 1.08, 3.58, bronze, 0.096);
  panel(entry - 0.93, entry + 0.93, 3.66, 4.04, lancet, 0.096, sky);
  panelDoor(mass, front, entry, 0.55, 1.08, 3.58, 0.117);
  for (let j = -2; j <= 2; j++) {
    const u = entry + j * 0.31;
    panel(u - 0.018, u + 0.018, 3.66, 4.04, lintel, 0.125);
  }
  for (const side of [-1, 1]) {
    const x = entry + side * 0.797;
    panel(x - 0.129, x + 0.129, 1.3, 3.58, lancet, 0.102, sky);
    for (const y of [1.87, 2.44, 3.01]) panel(x - 0.14, x + 0.14, y, y + 0.03, lintel, 0.124);
  }
}
