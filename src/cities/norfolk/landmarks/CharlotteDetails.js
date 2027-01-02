import { brickFace, face } from './StreetFront.js';
import { FRONTAGE } from '../materials.js';

const { bronze, cornice, lintel, recess, shop, silver, slate, tires, windows } = FRONTAGE;

// Fold the canopy skin over the edge. The recessed lamps sit in the
// middle of alternate soffit trays, clear of the longitudinal seams.
export function soffit({ band }, l, r, front, back, y, count) {
  const pitch = (r - l) / count;
  band(l, r, y - 0.075, y + 0.024, front + 0.035, slate, front - 0.075);
  band(l, r, y - 0.036, y + 0.013, front + 0.054, silver, front + 0.03);
  for (let i = 0; i < count; i++) {
    const x = l + (i + 0.5) * pitch;
    band(x - pitch / 2 + 0.018, x + pitch / 2 - 0.018, y - 0.034, y,
      front - 0.09, cornice, back);
    if (i % 2) continue;
    const d = front - 0.67;
    band(x - 0.19, x + 0.19, y - 0.059, y - 0.034, d + 0.102, slate, d - 0.102);
    band(x - 0.15, x + 0.15, y - 0.066, y - 0.059, d + 0.064, lintel, d - 0.064);
  }
}

// The centre pair swings separately from the fixed sidelights.
// Keep the rail, closer and push plates behind the existing pulls.
export function doorPair({ band, panel }, centre, pitch, depth, head, floor) {
  // A ribbed mat sits in a thin metal tray within the recess.
  const left = centre - pitch, right = centre + pitch;
  band(left, right, floor, floor + 0.009, depth + 1.16, silver, depth);
  band(left + 0.025, right - 0.025, floor + 0.009, floor + 0.014, depth + 1.13, tires, depth + 0.16);
  for (let i = 0; i < 11; i++) {
    const d = depth + 0.212 + i * 0.086;
    band(left + 0.035, right - 0.035, floor + 0.014, floor + 0.018, d, slate, d - 0.026);
  }
  band(centre - 0.044, centre + 0.044, 0.065, head, depth + 0.109, bronze, depth);
  for (const side of [-1, 1]) {
    const x = centre + side * pitch / 2, l = x - pitch / 2, r = x + pitch / 2;
    band(l, r, 0.065, 0.26, depth + 0.063, slate, depth);
    panel(l + 0.06, r - 0.06, 0.095, 0.224, silver, depth + 0.075);
    band(l, r, head - 0.1, head, depth + 0.08, slate, depth);
    const hinge = x + side * (pitch / 2 - 0.085);
    band(hinge - 0.038, hinge + 0.038, 0.26, head, depth + 0.065, bronze, depth);
    const closer = hinge - side * 0.23;
    band(closer - 0.18, closer + 0.18, head - 0.087, head - 0.015, depth + 0.14, silver, depth + 0.08);
  }
}

const pierRise = (4.79 - 0.535) / 5;

// Bond the stone through the reveal as far as the glass. At the
// central portal only the inner return is exposed to the walk.
function pierFacing(stone, { point }, left, right, front, lo, hi, rise, back, side = 0) {
  const skin = (a, b, offset) => brickFace(stone, a, b, hi, FRONTAGE.exchangeStone,
    lo, { scale: 2.5, rise, offset });
  // brickFace projects 17 mm from its baseline.
  skin(point(left, front - 0.011), point(right, front - 0.011), 0);
  if (side >= 0) skin(point(left + 0.011, back), point(left + 0.011, front), back - front);
  if (side <= 0) skin(point(right - 0.011, front), point(right - 0.011, back), right - left);
}

// Continue the arcade bond around the lower garage openings. The
// short piers stop one course earlier, below the ventilation grille.
function pierCourses(stone, f, x, end, count, front, back) {
  const { band } = f;
  const head = 0.535 + count * pierRise;
  band(x + 0.023, end - 0.023, 0.535, head, front - 0.025, recess, back);
  for (let i = 0; i < count; i++) {
    const lo = 0.535 + i * pierRise, hi = lo + pierRise - 0.018;
    band(x, end, lo, hi, front, lintel, back);
    pierFacing(stone, f, x, end, front, lo, hi, i * pierRise, back + 0.13);
  }
  return head;
}

function arcadeCourses(stone, f, x, end, count, base) {
  const { band } = f;
  band(x, end, base, 0.46, 0.16, slate, -1.98);
  band(x - 0.018, end + 0.018, 0.46, 0.535, 0.19, cornice, -1.98);
  return pierCourses(stone, f, x, end, count, 0.12, -1.98);
}

export function garagePier(mass, stone, f, x, end) {
  const head = arcadeCourses(stone, f, x, end, 4, 0);
  const cap = out => f.rect(x, end, out, -1.98);
  mass.loft(cap(0.12), cap(0.21), head, 4.12, FRONTAGE.precast);
  f.band(x, end, 4.12, 4.21, 0.21, lintel, -1.98);
  pierLight(mass, f, (x + end) / 2, 0.12);
}

export function arcadePier(mass, stone, f, x, end, lamp) {
  const { band, rect } = f;
  arcadeCourses(stone, f, x, end, 5, 0.04);
  band(x - 0.045, end + 0.045, 4.79, 4.86, 0.21, cornice, -2.01);
  mass.loft(rect(x - 0.035, end + 0.035, 0.19, -2),
    rect(x - 0.12, end + 0.12, 0.48, -2.1), 4.86, 5.11, FRONTAGE.precast);
  band(x - 0.12, end + 0.12, 5.11, 5.21, 0.48, lintel, -2.1);
  if (lamp) pierLight(mass, f, (x + end) / 2, 0.12);
}

// The arcade and fork share a half-round lantern. Sink the flat
// back of each casting into the plate and return the two bronze
// guards around the diffuser, inside the original lamp projection.
export function pierLight(mass, { band, point }, c, back) {
  const bow = r => Array.from({ length: 13 }, (_, i) => {
    const a = (i - 6) * Math.PI / 12;
    return point(c + r * Math.sin(a), 0.19 + r * Math.cos(a));
  });
  band(c - 0.115, c + 0.115, 2.25, 2.97, 0.17, bronze, back);
  band(c - 0.104, c + 0.104, 2.274, 2.946, 0.193, slate, 0.17);
  const glass = bow(0.086), rim = bow(0.112), collar = bow(0.096);
  for (let i = 1; i < glass.length; i++) {
    mass.panel(glass[i - 1], glass[i], 2.34, 2.88, shop, 0, lintel);
  }
  mass.loft(bow(0.071), rim, 2.286, 2.314, bronze, { soffit: true });
  mass.loft(rim, rim, 2.314, 2.34, bronze, { cap: true });
  mass.loft(rim, rim, 2.88, 2.906, bronze, { soffit: true });
  mass.loft(rim, bow(0.071), 2.906, 2.944, bronze, { cap: true });
  for (const y of [2.414, 2.79]) {
    mass.loft(collar, collar, y, y + 0.016, bronze, { cap: true, soffit: true });
  }
  for (const sign of [-1, 1]) {
    const x = c + sign * 0.073;
    band(x - 0.008, x + 0.008, 2.34, 2.88, 0.247, bronze, 0.19);
  }
}

// Continue the sidewalk joints through the recess. The centre flags
// meet the mat tray, while the side runs stop at the window plinths.
function arcadePaving({ band }, a, pitch, count, entry, floor, depth) {
  const middle = count / 2;
  for (let i = 0; i < count; i++) {
    const l = a + i * pitch, r = l + pitch;
    const door = entry && (i === middle - 1 || i === middle);
    const field = door ? FRONTAGE.precast : FRONTAGE.roofs[0];
    band(l + 0.008, r - 0.008, floor, floor + 0.012, 0.072, field, depth + 1.174);
    if (!door) {
      band(l + 0.008, r - 0.008, floor, floor + 0.012, depth + 1.158, field, -1.61);
    }
  }
  if (entry) {
    const mid = a + middle * pitch;
    band(mid - pitch, mid + pitch, floor, floor + 0.012, depth + 1.16, slate, depth);
  }
}

// The four Charlotte entrance hoods bear on the stone returns.
// Run folded seams back from the fascia to the transom flashing.
function arcadeHood(mass, f, left, right) {
  const { band, rect } = f;
  const pitch = (right - left) / 5;
  band(left, right, 3.57, 3.665, -1.674, slate, -1.754);
  for (let i = 0; i < 5; i++) {
    const u = left + i * pitch;
    band(u + 0.009, u + pitch - 0.009, 3.358, 3.479, 0.666, bronze, 0.649);
    if (i) band(u - 0.014, u + 0.014, 3.57, 3.606, 0.648, silver, -1.674);
  }
  for (const sign of [-1, 1]) {
    const x = sign < 0 ? left + 0.08 : right - 0.08;
    const plate = (half, end) => rect(x - half, x + half, end, -1.66);
    // Taper the web from the wall plate into the outer lip. The
    // wider shoe sits below the soffit, clear of the lamp trays.
    band(x - 0.085, x + 0.085, 3.025, 3.29, 0.057, bronze, -1.67);
    mass.loft(plate(0.038, 0.057), plate(0.038, 0.535), 3.025, 3.238, slate);
    band(x - 0.073, x + 0.073, 3.238, 3.292, 0.557, silver, -1.68);
    band(x - 0.078, x + 0.078, 3.57, 3.626, 0.67, silver, -1.68);
  }
}

// The granite strip at the back of the sidewalk rises to the recess
// in individual bevelled stones. Leave the through walk completely flat.
function arcadeEntry(mass, f, left, pitch, count, depth, head, floor) {
  const { rect, point, band } = f;
  for (let i = 0; i < count; i++) {
    const l = left + pitch * i, r = l + pitch;
    mass.loft(rect(l + 0.006, r - 0.006, 0.3, 0.06),
      rect(l + 0.01, r - 0.01, 0.088, 0.072), 0.003, floor, FRONTAGE.roofs[0], { cap: true });
  }
  // Two circular grips on short stand-offs. Return both ends to
  // the glass, with a bronze escutcheon beneath each mounting foot.
  const centre = left + pitch * count / 2;
  doorPair(f, centre, pitch, depth, head, floor);
  for (const side of [-1, 1]) {
    const x = centre + side * 0.17;
    const grip = Array.from({ length: 10 }, (_, i) => {
      const a = i * Math.PI / 5;
      return point(x + 0.029 * Math.sin(a), depth + 0.193 + 0.029 * Math.cos(a));
    });
    mass.block(grip, { base: 0.738, top: 1.836, tone: silver, edges: false, soffit: true });
    for (const h of [0.802, 1.772]) {
      band(x - 0.052, x + 0.052, h - 0.052, h + 0.052, depth + 0.037, bronze, depth);
      band(x - 0.021, x + 0.021, h - 0.022, h + 0.022, depth + 0.192, silver, depth + 0.037);
    }
  }
}

// Each fixed light stands on a separate plinth panel. Recess the foot
// above the paving and return the sill across the top of the panel,
// leaving a narrow joint between the folded ends.
function arcadeSill(mass, { band, panel, rect }, l, r) {
  band(l, r, 0.04, 0.066, -1.61, recess, -2);
  band(l, r, 0.066, 0.535, -1.652, tires, -2);
  const a = l + 0.009, b = r - 0.009;
  const slab = d => rect(a, b, d, -1.66);
  mass.loft(slab(-1.635), slab(-1.62), 0.101, 0.122, recess, { soffit: true });
  mass.loft(slab(-1.62), slab(-1.62), 0.122, 0.458, slate);
  mass.loft(slab(-1.62), slab(-1.635), 0.458, 0.47, recess, { cap: true });
  const sill = d => rect(a, b, d, -1.88);
  mass.loft(sill(-1.58), sill(-1.58), 0.47, 0.508, silver, { soffit: true });
  mass.loft(sill(-1.58), sill(-1.761), 0.508, 0.553, silver, { cap: true });
  band(a, b, 0.553, 0.606, -1.766, slate, -1.876);
  for (const x of [a + 0.137, b - 0.137]) {
    panel(x - 0.039, x + 0.039, 0.565, 0.58, tires, -1.762);
  }
}

export function arcadeBay(mass, f, a, b, entry) {
  const { band, panel } = f, pitch = (b - a) / 4;
  arcadePaving(f, a, pitch, 4, entry, 0.043, -1.85);
  // Centre the caps on the glass joints, with a full jamb at both
  // stone returns. Keep the two door leaves free below the header.
  for (let i = 0; i <= 4; i++) {
    const x = Math.max(a + 0.039, Math.min(b - 0.039, a + i * pitch));
    const l = x - 0.039, r = x + 0.039;
    const jamb = entry && (i === 1 || i === 3);
    const base = entry && i === 2 ? 3.38 : jamb ? 0.065 : 0.553;
    band(l, r, base, 5.19, -1.75, slate, -1.95);
    band(l + 0.008, r - 0.008, base, 5.19, -1.728, silver, -1.75);
  }
  band(a, b, 3.26, 3.38, -1.77, silver, -1.98);
  for (let i = 0; i < 4; i++) {
    if (entry && (i === 1 || i === 2)) continue;
    const l = a + i * pitch, r = l + pitch;
    arcadeSill(mass, f, l, r);
    band(l + 0.039, r - 0.039, 2.53, 2.586, -1.747, slate, -1.86);
    panel(l + 0.039, r - 0.039, 2.548, 2.578, silver, -1.739);
  }
  if (!entry) {
    // Roll the exposed edge of the four fixed bays down to the
    // brick apron. Joint the stone on the glazing grid and collect
    // runoff just inside the shadow of the arcade.
    for (let i = 0; i < 4; i++) {
      const l = a + i * pitch, r = l + pitch;
      mass.loft(f.rect(l + 0.005, r - 0.005, 0.32, 0.06),
        f.rect(l + 0.01, r - 0.01, 0.103, 0.071), 0.003, 0.055, cornice, { cap: true });
    }
    slotDrain(f, a, b, 0.055);
  } else {
    arcadeHood(mass, f, a, b);
    soffit(f, a, b, 0.65, -1.74, 3.32, 5);
    arcadeEntry(mass, f, a, pitch, 4, -1.85, 3.26, 0.055);
  }
}

// At the end of the pavilion aisle the two centre lights are doors.
// Keep the stone returns, mat and door leaves behind the walk. Only
// the bevel at the threshold runs out onto the existing apron.
export function pavilionEntry(mass, glass, stone, f, a, b, top) {
  const { point, band } = f;
  const jamb = 0.29, left = a + jamb, right = b - jamb, pitch = (right - left) / 4;
  const depth = -1.64, floor = 0.05, head = 2.72, hood = 3.55, lintelY = 4.96;
  band(a, b, lintelY, top, 0, slate, -2.07);
  band(left, right, 0, floor, 0.067, slate, -2.07);
  arcadePaving(f, left, pitch, 4, true, floor, depth);
  arcadeEntry(mass, f, left, pitch, 4, depth, head, floor + 0.012);

  // Return the front bond down both cheeks to the fixed sidelights.
  const facing = (u, v, offset) => brickFace(stone, u, v, lintelY, lintel, 0.45, { scale: 4, offset });
  for (const x of [a, right]) {
    band(x, x + jamb, 0.45, lintelY, 0, FRONTAGE.precast, -2.07);
    band(x, x + jamb, 0, 0.45, 0.06, slate, -2.07);
    facing(point(x), point(x + jamb), x);
  }
  facing(point(left), point(left, depth), left);
  facing(point(right, depth), point(right), right + depth);
  for (let i = 0; i < 4; i++) {
    const l = left + i * pitch, r = l + pitch;
    const fixed = i === 0 || i === 3;
    if (fixed) {
      band(l, r, floor, 0.37, depth + 0.126, slate, depth - 0.12);
      band(l, r, 0.37, 0.414, depth + 0.154, silver, depth - 0.12);
    }
    const pane = (base, y, tint, high) => glass.panel(point(l), point(r), base, y, tint, depth, high);
    pane(fixed ? 0.414 : 0.08, head, recess, fixed ? windows[3] : FRONTAGE.sky);
    pane(head + 0.09, hood, windows[2], silver);
    pane(3.86, lintelY, windows[1], FRONTAGE.sky);
  }
  band(left, right, head, head + 0.09, depth + 0.145, silver, depth - 0.12);
  for (let i = 0; i <= 4; i++) {
    const x = left + i * pitch;
    const base = i === 2 ? head + 0.09 : floor;
    band(x - 0.043, x + 0.043, base, lintelY, depth + 0.092, bronze, depth - 0.12);
    band(x - 0.017, x + 0.017, base, lintelY, depth + 0.107, silver, depth + 0.092);
  }

  // The outer corners hang from the narrow stone piers. Fold the
  // metal edge back to the wall above a row of recessed lights.
  band(a + 0.052, b - 0.052, hood, 3.78, 1.61, bronze, depth);
  band(a, b, 3.78, 3.86, 1.69, silver, depth);
  soffit(f, a, b, 1.61, depth + 0.11, hood, 5);
  const foot = 3.925, reach = 1.35, run = reach - 0.131, rise = 4.72 - foot;
  const stretch = Math.hypot(run, rise) / rise;
  for (const side of [-1, 1]) {
    const end = side < 0 ? a : b, x = end - side * jamb / 2;
    const l = side < 0 ? a : b - 0.052;
    band(l, l + 0.052, hood - 0.07, 3.78, 1.63, slate, 0);
    const rim = end + side * 0.01;
    band(rim - 0.014, rim + 0.014, hood - 0.032, hood + 0.012, 1.644, silver, 0.02);
    band(x - 0.107, x + 0.107, 4.56, 4.88, 0.068, bronze);
    band(x - 0.046, x + 0.046, 4.64, 4.79, 0.184, silver, 0.068);
    band(x - 0.093, x + 0.093, 3.86, 3.94, 1.47, slate, 1.23);
    // Elliptical cuts keep the inclined rods round. Flare both
    // sockets on the same axis as the span between their plates.
    const cut = (u, r) => Array.from({ length: 8 }, (_, i) => {
      const angle = i * Math.PI / 4;
      return point(x + r * Math.sin(angle), reach - run * u + r * stretch * Math.cos(angle));
    });
    const tie = (u, v, r, s, tone) => mass.loft(cut(u, r), cut(v, s),
      foot + rise * u, foot + rise * v, tone, { cap: true, soffit: true });
    tie(0, 0.12, 0.054, 0.04, bronze);
    tie(0.12, 0.9, 0.027, 0.027, silver);
    tie(0.9, 1, 0.04, 0.054, bronze);
  }
}

// The folded silver screen sits between the stone returns. Four
// slots on either side of the centre blade open into a dark reveal.
// The blade projects over the canopy, clear of the glass behind it.
export function portalScreen(mass, { length: w, point, band, panel }) {
  const mid = w / 2, foot = 4.91, base = 6.33, pitch = 1.29;
  const top = base + 4 * pitch;
  band(-0.32, w + 0.32, 4.16, 4.84, 3.02, slate, -2.54);
  band(-0.34, w + 0.34, 4.84, foot, 3.07, silver, -2.54);
  const tray = (w + 0.64) / 8;
  for (let i = 0; i < 8; i++) {
    const t = -0.32 + i * tray;
    band(t + 0.012, t + tray - 0.012, 4.21, 4.84, 3.046, silver, 3.02);
  }
  for (const edge of [-0.345, w + 0.32]) {
    for (let i = 0; i < 3; i++) {
      const d = 3.02 - i * 1.06;
      band(edge, edge + 0.025, 4.21, 4.84, d, silver, d - 1.04);
    }
  }
  band(0.54, w - 0.54, foot, top, -0.57, tires, -1.99);
  band(0.54, w - 0.54, foot, base, -0.18, FRONTAGE.windows[3], -0.58);
  for (const [l, r] of [[0.54, mid - 0.16], [mid + 0.16, w - 0.54]]) {
    for (let i = 0; i < 4; i++) {
      const y = base + i * pitch;
      const left = l + 0.31, right = r - 0.31;
      band(l, r, y + 0.41, y + pitch - 0.035, -0.12, silver, -0.61);
      for (const a of [l, right]) band(a, a + 0.31, y, y + 0.41, -0.12, silver, -0.61);
      // The throat is shallow enough to see its dark lining from
      // the near sidewalk, even looking up at the highest slot.
      panel(left, right, y + 0.095, y + 0.41, tires, -0.23);
      band(left, right, y + 0.045, y + 0.11, -0.17, slate, -0.58);
      band(l, r, y, y + 0.045, -0.07, silver, -0.61);
    }
  }
  band(0.49, w - 0.49, top, top + 0.078, 0, silver, -2.81);
  band(mid - 0.16, mid + 0.16, foot, top + 0.39, 1.04, slate, -0.64);
  const step = (top + 0.39 - foot) / 6;
  for (let i = 0; i < 6; i++) {
    band(mid - 0.16, mid + 0.16, foot + i * step, foot + (i + 1) * step - 0.035, 1.07, silver, 1.04);
  }
  // Paired cylindrical uplights on the canopy deck. Their collars
  // and bases share the facade mesh, with no lights in the render loop.
  for (const x of [mid - 2.32, mid + 2.32]) {
    const ring = r => Array.from({ length: 12 }, (_, i) =>
      point(x + r * Math.sin(i * Math.PI / 6), 2.24 + r * Math.cos(i * Math.PI / 6)));
    for (const [lo, hi, r, tone] of [[0, 0.13, 0.42, slate], [0.13, 0.45, 0.33, silver],
      [0.45, 0.505, 0.36, slate], [0.505, 1.05, 0.33, silver], [1.05, 1.1, 0.35, lintel]]) {
      mass.block(ring(r), { base: foot + lo, top: foot + hi, tone, edges: false });
    }
  }
}

export function arcadePortal(mass, stone, f, jamb, pitch) {
  const { length: w, band } = f;
  arcadePaving(f, jamb, pitch, 6, true, 0.055, -1.81);
  arcadeEntry(mass, f, jamb, pitch, 6, -1.81, 2.98, 0.067);
  soffit(f, -0.32, w + 0.32, 3.02, -1.75, 4.16, 9);

  // Carry the arcade beds round both cheeks and up behind the hood.
  // Recess the backing so the narrow open joints remain in shadow.
  for (const side of [-1, 1]) {
    const l = side < 0 ? 0 : w - jamb, r = l + jamb;
    band(l, r, 0, 0.46, 0.16, slate, -2.03);
    band(l, r, 0.46, 0.535, 0.19, cornice, -2.03);
    band(l + 0.024, r - 0.024, 0.535, 10.01, 0.125, recess, -3.05);
    for (let i = 0; i < 11; i++) {
      const lo = 0.535 + i * pierRise, hi = i === 10 ? 10.01 : lo + pierRise - 0.018;
      band(l, r, lo, hi, 0.18, lintel, -3.05);
      pierFacing(stone, f, l, r, 0.18, lo, hi, i * pierRise, -1.81, side);
    }
    const x = side < 0 ? jamb : w / 2 + pitch;
    band(x, x + 2 * pitch, 0.055, 0.32, -1.64, slate, -1.98);
    band(x, x + 2 * pitch, 0.32, 0.376, -1.59, silver, -1.83);
  }
}

// The island begins behind the threshold. Round its concrete nose and
// seat the reader and guard post on top, inside the original lane lines.
function readerIsland(mass, { point, band, panel }, x) {
  const nose = r => [
    ...Array.from({ length: 11 }, (_, i) => {
      const a = i * Math.PI / 10;
      return point(x - r * Math.cos(a), -1.98 + r * Math.sin(a));
    }),
    point(x + r, -7.6), point(x - r, -7.6),
  ];
  mass.loft(nose(0.32), nose(0.32), 0.04, 0.228, cornice);
  mass.loft(nose(0.32), nose(0.284), 0.228, 0.27, FRONTAGE.precast, { cap: true });
  const post = r => Array.from({ length: 12 }, (_, i) =>
    point(x + r * Math.sin(i * Math.PI / 6), -1.99 + r * Math.cos(i * Math.PI / 6)));
  for (const [base, top, r, tone] of [
    [0.27, 0.33, 0.144, slate], [0.33, 0.86, 0.09, FRONTAGE.theatreBlock],
    [0.86, 0.94, 0.09, lintel], [0.94, 1.04, 0.09, FRONTAGE.theatreBlock],
  ]) mass.block(post(r), { base, top, tone, roof: tone, edges: false });

  band(x - 0.23, x + 0.23, 0.27, 0.39, -2.4, slate, -3.12);
  band(x - 0.2, x + 0.2, 0.39, 1.38, -2.44, silver, -3.08);
  band(x - 0.23, x + 0.23, 1.38, 1.45, -2.35, slate, -3.12);
  panel(x - 0.166, x + 0.166, 0.46, 1.33, recess, -2.425);
  panel(x - 0.125, x + 0.125, 1.08, 1.276, tires, -2.413, windows[1]);
  band(x - 0.116, x + 0.116, 0.955, 0.997, -2.388, silver, -2.438);
  for (const side of [-1, 1]) {
    const t = x + side * 0.209;
    band(t - 0.018, t + 0.018, 0.89, 1.3, -2.53, slate, -2.97);
    band(t - 0.038, t + 0.038, 0.98, 1.046, -2.62, tires, -2.88);
  }
}

// The second beam lands on the two reader islands. Keep the impact
// sleeves on the concrete and flare the capitals up under the beam.
function lanePier(mass, { rect, band }, x, depth, rear) {
  const base = rear ? 0.04 : 0.27;
  const section = (w, d) => rect(x - w, x + w, -depth + d, -depth - d);
  const concrete = rear ? windows[2] : FRONTAGE.roofs[1];
  const foot = section(0.251, 0.37), shaft = section(0.19, 0.286);
  mass.loft(foot, foot, base, 1.13, slate);
  mass.loft(foot, shaft, 1.13, 1.25, concrete);
  mass.loft(shaft, shaft, 1.25, 3.12, concrete);
  mass.loft(shaft, section(0.46, 0.286), 3.12, 3.46, concrete, { cap: true });
  band(x - 0.46, x + 0.46, 3.46, 3.51, -depth + 0.18, tires, -depth - 0.18);
  for (const y of [0.54, 0.94]) {
    const stripe = section(0.256, 0.375);
    mass.loft(stripe, stripe, y, y + 0.102, rear ? windows[3] : lintel, { cap: true, soffit: true });
  }
}

// Form the lining in pours between the overhead beams. The rub rail
// and its reflectors stay behind the white edge line on each side.
function laneWall(mass, { point }, edge, side, cuts) {
  const at = d => point(edge + side * 0.18, -d);
  const end = at(cuts.at(-1));
  const wall = side > 0 ? face(mass, at(0), end) : face(mass, end, at(0));
  const span = (a, b) => side > 0 ? [a, b] : [wall.length - b, wall.length - a];
  for (let i = 1; i < cuts.length; i++) {
    const a = cuts[i - 1], b = cuts[i], tone = [cornice, windows[3], windows[2]][i - 1];
    for (let j = 0; j < 2; j++) {
      const start = a + j * (b - a) / 2;
      const panel = span(start + 0.018, start + (b - a) / 2 - 0.018);
      wall.panel(...panel, 0.38, 1.19, tone, 0.024);
      wall.panel(...panel, 1.22, 3.75, tone, 0.024, tires);
    }
    wall.band(...span(a, b), 0.76, 1.02, 0.092, tires);
    wall.band(...span(a, b), 1.02, 1.066, 0.103, tone);
    wall.band(...span(a, a + 0.34), 1.19, 3.51, 0.127, tone);
    wall.band(...span(a + 0.09, a + 0.25), 0.814, 0.965, 0.108, FRONTAGE.theatreBlock, 0.09);
  }
}

// Line up the recessed light housings with the three driving lanes.
// The rear pair of columns leaves the cross aisle beyond the readers open.
function garageAisle(mass, f, l, r, lane) {
  const cuts = [2.8, 6.4, 10.2, 14.5];
  laneWall(mass, f, l, 1, cuts);
  laneWall(mass, f, r, -1, cuts);
  for (let i = 0; i < cuts.length - 1; i++) {
    const d = cuts[i];
    f.band(l, r, 3.51, 3.78, -d, windows[2], -d - 0.37);
    if (i) {
      for (const x of [l + lane, r - lane]) lanePier(mass, f, x, d + 0.185, i === 2);
    }
    for (let j = 0; j < 3; j++) {
      const x = l + (j + 0.5) * lane;
      f.band(x - 0.91, x + 0.91, 3.446, 3.51, -d + 0.012, tires, -d - 0.38);
      f.band(x - 0.84, x + 0.84, 3.418, 3.446, -d - 0.054, i === 2 ? silver : lintel, -d - 0.316);
    }
  }
}

// Recess a narrow slot drain behind each sill. Short lengths of
// stainless edging meet at the joints, clear of the door guides.
export function slotDrain({ band }, l, r, floor) {
  band(l, r, floor, floor + 0.009, -0.16, tires, -0.31);
  const n = Math.ceil((r - l) / 0.96);
  for (let i = 0; i < n; i++) {
    const a = l + (r - l) * i / n, b = l + (r - l) * (i + 1) / n;
    for (const d of [0.16, 0.256]) {
      band(a + 0.009, b - 0.009, floor + 0.009, floor + 0.017, -d, silver, -d - 0.054);
    }
  }
}

// Ease the guide kerbs up from the sill and close the space below
// the lining. The rubber returns stay behind the first drain.
function laneKerb(mass, { band, rect }, edge, side) {
  const span = (a, b) => side > 0 ? [edge + a, edge + b] : [edge - b, edge - a];
  band(...span(0, 0.18), 0.04, 0.38, -2.67, cornice, -14.5);
  for (let i = 0; i < 2; i++) {
    const start = i ? 1.42 : 0.12, end = i ? 2.67 : 1.42;
    const section = (rise, cut) => rect(...span(0, 0.18 - cut),
      -start - (i ? 0 : 0.53 * rise) - cut, -end + cut);
    mass.loft(section(0, 0), section(0.88, 0), 0.04, 0.338, cornice);
    mass.loft(section(0.88, 0), section(1, 0.034), 0.338, 0.38, FRONTAGE.precast, { cap: true });
  }
  band(...span(0, 0.068), 0.38, 1.38, -0.69, tires, -1.21);
  for (let j = 0; j < 5; j++) {
    const y = 0.46 + j * 0.19;
    band(...span(0.068, 0.098), y, y + 0.092, -0.7, slate, -1.2);
  }
}

// Keep the three soffit trays and the wheel guides on the same pitch
// as the opening. Everything below the head stays behind the jambs.
export function garageEntry(mass, f, l, r) {
  const { band, panel } = f;
  const lane = (r - l) / 3;
  garageAisle(mass, f, l, r, lane);
  laneKerb(mass, f, l, 1);
  laneKerb(mass, f, r, -1);
  for (let i = 0; i < 3; i++) {
    const a = l + i * lane, b = a + lane, x = (a + b) / 2;
    if (i) readerIsland(mass, f, a);
    slotDrain(f, a + 0.2, b - 0.2, 0.04);
    band(a + 0.027, b - 0.027, 3.69, 3.78, 0.13, slate, -2.72);
    band(a + 0.027, b - 0.027, 3.74, 4.16, 0.19, FRONTAGE.roofs[1], 0.12);
    band(a + 0.027, b - 0.027, 3.71, 3.76, 0.207, silver, 0.11);
    panel(a + 0.115, b - 0.115, 3.84, 4.062, recess, 0.2);
    for (const y of [3.871, 3.946, 4.021]) {
      band(a + 0.115, b - 0.115, y, y + 0.022, 0.235, slate, 0.191);
    }
    for (const d of [0.46, 1.88]) {
      band(x - 0.84, x + 0.84, 3.614, 3.69, -d, tires, -d - 0.26);
      band(x - 0.76, x + 0.76, 3.589, 3.614, -d - 0.035, lintel, -d - 0.225);
    }
    for (const t of [a + 0.42, b - 0.42]) {
      band(t - 0.048, t + 0.048, 0.04, 0.052, -0.48, lintel, -8.46);
    }
  }
}

// Use the same folded blades above the garage and in the taller
// screens facing the lawn. Keep the lips behind the frame uprights.
export function garageVent(mass, { band, rect }, l, r, base = 4.49, head = 5.37) {
  const low = base + 0.05, high = head - 0.045;
  band(l, r, base, low, 0.085, silver, -0.27);
  band(l, r, high, head, 0.06, slate, -0.27);
  for (const x of [l, (l + r) / 2 - 0.029, r - 0.058]) {
    band(x, x + 0.058, low, high, 0.055, slate, -0.27);
  }
  const blade = d => rect(l + 0.058, r - 0.058, d, d - 0.031);
  const count = Math.round((high - low) / 0.155);
  for (let j = 0; j < count; j++) {
    const y = low + 0.018 + j * (high - low - 0.01) / count;
    mass.loft(blade(0.03), blade(-0.124), y, y + 0.102, silver, { cap: true, soffit: true });
    band(l + 0.058, r - 0.058, y - 0.014, y + 0.012, 0.033, FRONTAGE.roofs[1], -0.008);
  }
}

// The shallow return shares the garage's stone coursing, but its
// piers must stop at the lane lining just behind the screens.
export function screenPier(mass, stone, f, l, r) {
  const head = pierCourses(stone, f, l, r, 4, 0.084, -0.51);
  const cap = d => f.rect(l, r, d, -0.51);
  mass.loft(cap(0.084), cap(0.19), head, 4.12, FRONTAGE.precast);
  f.band(l, r, 4.12, 4.21, 0.19, lintel, -0.51);
  f.band(l, r, 4.49, 5.37, 0.09, FRONTAGE.precast, -0.51);
}

// Recess the sectional doors behind folded guides. Divide the vision
// strip into individual rubber-gasketed lights and fit a bottom seal.
export function loadingDoor(mass, f, l, r) {
  const { band, panel, rect } = f;
  slotDrain(f, l + 0.21, r - 0.21, 0.047);
  // Folded head flashing, rubber jamb seals and short ribbed guards.
  band(l, r, 4.066, 4.21, -0.11, slate, -0.69);
  band(l, r, 4.151, 4.212, 0.04, silver, -0.14);
  for (const x of [l, r - 0.17]) {
    band(x, x + 0.17, 0.048, 1.23, -0.095, tires, -0.46);
    for (let i = 0; i < 6; i++) {
      const y = 0.16 + i * 0.18;
      band(x, x + 0.17, y, y + 0.083, -0.068, slate, -0.11);
    }
  }
  for (const x of [l, r - 0.11]) band(x, x + 0.11, 0.05, 4.21, -0.45, slate, -0.68);
  band(l, r, 0.048, 0.165, -0.55, tires, -0.68);
  // Fold the sheet back into each horizontal joint. The bottom
  // course sits on the rubber seal and the top runs into the hood.
  const left = l + 0.11, right = r - 0.11;
  const fold = d => rect(left, right, d, -0.68);
  for (let j = 0; j < 10; j++) {
    if (j === 6) continue; // glazed section
    const lo = j ? 0.082 + j * 0.4 : 0.165, hi = j === 9 ? 4.066 : 0.458 + j * 0.4;
    mass.loft(fold(-0.656), fold(-0.597), lo, lo + 0.034, slate);
    panel(left, right, lo + 0.034, hi - 0.034, FRONTAGE.roofs[1], -0.597, cornice);
    mass.loft(fold(-0.597), fold(-0.656), hi - 0.034, hi, silver);
    const mid = (lo + hi) / 2;
    panel(left, right, mid - 0.008, mid, slate, -0.594);
    panel(left, right, mid, mid + 0.008, silver, -0.594);
  }

  // Let the glazing sit behind the rubber lips. The end stiles
  // carry the hinge straps clear of both outside panes.
  band(left, right, 2.47, 2.87, -0.655, tires, -0.68);
  for (const y of [2.47, 2.816]) band(left, right, y, y + 0.054, -0.579, slate, -0.655);
  const step = (right - left - 0.42) / 5;
  for (let i = 0; i <= 5; i++) {
    const x = left + 0.21 + i * step;
    band(i ? x - 0.038 : left, i < 5 ? x + 0.038 : right, 2.524, 2.816, -0.579, slate, -0.655);
    if (i < 5) panel(x + 0.052, x + step - 0.052, 2.538, 2.802, windows[2], -0.632, silver);
  }
  for (const x of [left + 0.124, right - 0.124]) {
    for (let j = 1; j < 10; j++) {
      const y = 0.07 + j * 0.4;
      band(x - 0.047, x + 0.047, y - 0.064, y + 0.064, -0.562, silver, -0.66);
      band(x - 0.058, x + 0.058, y - 0.014, y + 0.014, -0.544, slate, -0.562);
    }
  }
}

// Fold the sill over the joints between plinth panels. A recessed
// grille sits under the centre pane of each group of three.
function studioBase(mass, { band, panel, rect }, l, r, count, sill, depth, head) {
  const pitch = (r - l) / count;
  band(l, r, 0, 0.105, 0.108, slate);
  band(l, r, 0.45, sill - 0.086, 0.052, recess);
  band(l, r, sill - 0.087, sill - 0.026, 0.186, slate);
  mass.loft(rect(l, r, 0.219, 0), rect(l, r, 0.087, 0), sill - 0.026, sill + 0.036, silver, { cap: true });
  band(l, r, 3.22, 3.33, 0.186, bronze);
  for (let i = 0; i < count; i++) {
    const x = l + pitch * i;
    const a = x + 0.014, b = x + pitch - 0.014;
    band(a, b, 0.105, 0.445, 0.119, cornice, 0.079);
    const bottom = 0.46, top = sill - 0.09;
    if (i % 3 === 1) {
      const left = x + 0.14, right = x + pitch - 0.14;
      for (const [u, v] of [[a, left], [right, b]]) band(u, v, bottom, top, 0.113, FRONTAGE.precast);
      for (const y of [bottom, top - 0.029]) band(left, right, y, y + 0.029, 0.121, slate);
      const blade = d => rect(left, right, d, d - 0.023);
      const step = (top - bottom - 0.058) / 3;
      for (let j = 0; j < 3; j++) {
        const y = bottom + 0.029 + j * step;
        mass.loft(blade(0.135), blade(0.08), y, y + step * 0.73, cornice, { cap: true, soffit: true });
      }
    } else band(a, b, bottom, top, 0.113, FRONTAGE.precast);
    panel(x + 0.052, x + pitch - 0.052, 1.29, 1.336, silver, 0.074);
    // Continue each mullion line into a separate folded soffit tray.
    band(a, b, head - 0.026, head, depth - 0.142, slate, 0.18);
    if (i % 2 === 0) {
      band(a + 0.08, b - 0.08, head - 0.06, head, depth - 0.125, bronze, depth - 0.29);
      band(a + 0.13, b - 0.13, head - 0.071, head - 0.06, depth - 0.156, lintel, depth - 0.26);
    }
  }
}

// A pair of short outriggers supports each light bar. The two runs
// share the five double-width bays of the studio curtain wall.
function studioLights({ band }, left, right) {
  const pitch = (right - left) / 5;
  for (const y of [3.96, 13.39]) {
    for (let i = 0; i < 5; i++) {
      const a = left + pitch * i + 0.22, b = left + pitch * (i + 1) - 0.22;
      for (const u of [a + 0.085, b - 0.085]) {
        band(u - 0.069, u + 0.069, y - 0.111, y + 0.111, 1.585, slate, 1.51);
        band(u - 0.029, u + 0.029, y - 0.032, y + 0.032, 1.896, silver, 1.58);
      }
      band(a, b, y - 0.047, y + 0.047, 1.974, bronze, 1.88);
      band(a + 0.057, b - 0.057, y - 0.056, y - 0.047, 1.958, lintel, 1.897);
    }
  }
}

export function festivalCorner(mass, north, bank, doors, stair, turn, studio) {
  const end = bank.length - 1.07;
  studioLights(bank, 24.25, end);
  studioBase(mass, bank, 23.18, bank.length, 12, 0.84, 1.52, 3.33);
  studioBase(mass, north, 0, north.length, 11, 0.8, 1.22, 3.365);
  soffit(bank, 13.38, 20.86, 0.77, -1.21, 3.19, 7);
  doorPair(doors, doors.length / 2, doors.length / 6, 0.055, 2.53, 0.035);

  // Return the bronze jambs into the picture frame, with a bright
  // folded edge and separate pressure caps at the double mullions.
  for (const y of [4.48, 12.8]) bank.band(24.18, end + 0.07, y, y + 0.058, 1.56, bronze, 1.29);
  for (let i = 1; i < 5; i++) {
    const x = studio.length * i / 5;
    studio.band(x - 0.025, x + 0.025, 4.69, 12.65, 0.282, bronze, 0.26);
    for (let j = 1; j <= 3; j++) {
      const y = 4.51 + (12.83 - 4.51) * j / 4;
      studio.band(x - 0.126, x + 0.126, y - 0.044, y + 0.044, 0.29, silver, 0.15);
    }
  }
  // Both folded sunshades meet on the bisector of the two mapped
  // faces. Taper the blade towards the silver nose, keeping the first
  // transom shallow where it passes over the walk.
  const w = stair.length;
  const [x, z] = stair.point(w), [a, b] = stair.point(w, 1), [u, v] = turn.point(0, 1);
  const divisor = 1 + (a - x) * (u - x) + (b - z) * (v - z);
  const mitre = d => [x + d * (a + u - 2 * x) / divisor, z + d * (b + v - 2 * z) / divisor];
  // Both halves of the pressure cap and the stone base share that
  // same mitre. The step at the foot stays inside the sill projection.
  for (const [f, bays, left] of [[stair, 3, true], [turn, 4, false]]) {
    const span = d => left ? [stair.point(-0.08, d), mitre(d)] : [mitre(d), turn.point(turn.length, d)];
    const strip = (front, back) => [...span(front), ...span(back).reverse()];
    const corner = d => left ? [f.point(w - 0.066, d), mitre(d)] : [mitre(d), f.point(0.066, d)];
    const cap = [...corner(0.16), ...corner(0.035).reverse()];
    mass.block(cap, { base: 0.47, top: 14.89, tone: slate, edges: false });
    const bead = d => left ? [f.point(w + 0.108, d), mitre(d)] : [mitre(d), f.point(-0.108, d)];
    mass.block([...bead(0.173), ...bead(0.151).reverse()],
      { base: 0.49, top: 14.89, tone: silver, edges: false });
    mass.block(strip(0.109, 0), { top: 0.104, tone: slate, edges: false });
    const pitch = f.length / bays;
    for (let j = 0; j < bays; j++) {
      const end = j + 1 === bays;
      const tile = d => [!left && !j ? mitre(d) : f.point(j * pitch + 0.012, d),
        left && end ? mitre(d) : f.point((j + 1) * pitch - 0.012, d)];
      mass.block([...tile(0.136), ...tile(0.073).reverse()],
        { base: 0.104, top: 0.415, tone: FRONTAGE.precast, edges: false });
    }
    mass.loft(strip(0.182, 0), strip(0.147, 0), 0.415, 0.51, slate, { cap: true, soffit: true });
    for (let i = 1; i <= 7; i++) {
      const y = 0.48 + i * (14.89 - 0.48) / 7;
      const lip = i === 1 ? 0.17 : 0.84;
      mass.loft(strip(lip - 0.07, 0), strip(lip, 0), y - 0.094, y + 0.046,
        slate, { cap: true, soffit: true });
      const nose = strip(lip + 0.023, lip - 0.05);
      mass.loft(nose, nose, y - 0.032, y + 0.041, silver, { cap: true, soffit: true });
      if (i === 1) continue;
      for (let j = 1; j < bays; j++) {
        const x = f.length * j / bays;
        const rib = d => f.rect(x - 0.043, x + 0.043, d, 0.11);
        mass.loft(rib(0.186), rib(0.621), y - 0.42, y - 0.09, slate, { soffit: true });
      }
    }
  }
}
