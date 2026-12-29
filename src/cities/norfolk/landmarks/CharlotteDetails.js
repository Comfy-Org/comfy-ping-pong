import { brickFace } from './StreetFront.js';
import { FRONTAGE, flagColors } from '../materials.js';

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
function pierCourses(stone, f, x, end, count, base) {
  const { band } = f;
  band(x, end, base, 0.46, 0.16, slate, -1.98);
  band(x - 0.018, end + 0.018, 0.46, 0.535, 0.19, cornice, -1.98);
  const head = 0.535 + count * pierRise;
  band(x + 0.023, end - 0.023, 0.535, head, 0.095, recess, -1.98);
  for (let i = 0; i < count; i++) {
    const lo = 0.535 + i * pierRise, hi = lo + pierRise - 0.018;
    band(x, end, lo, hi, 0.12, lintel, -1.98);
    pierFacing(stone, f, x, end, 0.12, lo, hi, i * pierRise, -1.85);
  }
  return head;
}

export function garagePier(mass, stone, f, x, end) {
  const head = pierCourses(stone, f, x, end, 4, 0);
  const cap = out => f.rect(x, end, out, -1.98);
  mass.loft(cap(0.12), cap(0.21), head, 4.12, FRONTAGE.precast);
  f.band(x, end, 4.12, 4.21, 0.21, lintel, -1.98);
  pierLight(f, (x + end) / 2, 0.12);
}

export function arcadePier(mass, stone, f, x, end, lamp) {
  const { band, rect } = f;
  pierCourses(stone, f, x, end, 5, 0.04);
  band(x - 0.045, end + 0.045, 4.79, 4.86, 0.21, cornice, -2.01);
  mass.loft(rect(x - 0.035, end + 0.035, 0.19, -2),
    rect(x - 0.12, end + 0.12, 0.48, -2.1), 4.86, 5.11, FRONTAGE.precast);
  band(x - 0.12, end + 0.12, 5.11, 5.21, 0.48, lintel, -2.1);
  if (lamp) pierLight(f, (x + end) / 2, 0.12);
}

export function pierLight({ band, panel }, c, back) {
  band(c - 0.115, c + 0.115, 2.25, 2.97, 0.19, bronze, back);
  band(c - 0.078, c + 0.078, 2.33, 2.89, 0.278, lintel, 0.19);
  panel(c - 0.051, c + 0.051, 2.34, 2.88, shop, 0.286, lintel);
  for (const y of [2.29, 2.89]) band(c - 0.102, c + 0.102, y, y + 0.05, 0.31, bronze, 0.19);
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

export function arcadeBay(mass, f, a, b, entry) {
  const { band } = f, pitch = (b - a) / 4;
  arcadePaving(f, a, pitch, 4, entry, 0.043, -1.85);
  for (let i = 0; i < 4; i++) {
    if (entry && (i === 1 || i === 2)) continue;
    const l = a + i * pitch, r = l + pitch;
    band(l, r, 0.475, 0.553, -1.58, silver, -1.85);
    band(l + 0.064, r, 2.53, 2.586, -1.735, slate, -1.85);
  }
  if (entry) {
    soffit(f, a, b, 0.65, -1.74, 3.32, 5);
    arcadeEntry(mass, f, a, pitch, 4, -1.85, 3.26, 0.055);
  }
}

// On the Charlotte face a short amber light sits under each fluted
// bronze spandrel. Keep the reveals behind the stone and carry the
// two vertical glazing bars through the coloured glass below.
export function pairedSpandrel({ panel, band }, a, b, transom, sill, head) {
  panel(a, b, transom, sill, FRONTAGE.theatreBlock, 0.12, flagColors[4]);
  panel(a, b, transom - 0.045, transom + 0.045, slate, 0.24);
  panel(a, b, sill, head, tires, 0.17);
  const step = (head - sill) / 5;
  for (let i = 0; i < 5; i++) {
    const y = sill + i * step;
    panel(a, b, y + 0.027, y + step, bronze, 0.22, FRONTAGE.hotelGlass[0]);
  }
  band(a, b, sill - 0.045, sill + 0.024, 0.31, bronze, 0.09);
  band(a, b, head - 0.045, head + 0.024, 0.32, FRONTAGE.hotelGlass[0], 0.09);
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
  band(x - 0.19, x + 0.19, 0.27, 3.78, -6.35, FRONTAGE.roofs[1], -7.1);
  for (const y of [0.62, 1.06]) panel(x - 0.19, x + 0.19, y, y + 0.12, lintel, -6.33);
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

// Separate the four recessed vents at the stone piers. A sloping
// blade tucks under the one above it, behind the three frame uprights.
export function garageVent(mass, { band, rect }, l, r) {
  band(l, r, 4.49, 4.54, 0.085, silver, -0.27);
  band(l, r, 5.325, 5.37, 0.06, slate, -0.27);
  for (const x of [l, (l + r) / 2 - 0.029, r - 0.058]) {
    band(x, x + 0.058, 4.54, 5.325, 0.055, slate, -0.27);
  }
  const blade = d => rect(l + 0.058, r - 0.058, d, d - 0.031);
  for (let j = 0; j < 5; j++) {
    const y = 4.558 + j * 0.155;
    mass.loft(blade(0.03), blade(-0.124), y, y + 0.102, silver, { cap: true, soffit: true });
    band(l + 0.058, r - 0.058, y - 0.014, y + 0.012, 0.033, FRONTAGE.roofs[1], -0.008);
  }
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

// Bed the plinth stones on a dark shoe. Line each joint up with
// the mullion above it on both sides of the stair and studio.
function plinth({ band }, l, r, count, top) {
  band(l, r, 0.012, 0.114, 0.096, slate, 0.072);
  band(l, r, 0.114, top, 0.097, recess, 0.072);
  const pitch = (r - l) / count;
  for (let i = 0; i < count; i++) {
    band(l + i * pitch + 0.012, l + (i + 1) * pitch - 0.012, 0.114, top - 0.007, 0.118, FRONTAGE.paint[5], 0.086);
  }
}

function plinthCorner({ band, length }, top) {
  band(length, length + 0.096, 0.012, 0.114, 0.096, slate);
  band(length, length + 0.118, 0.114, top - 0.007, 0.118, FRONTAGE.paint[5]);
}

// The studio turns from Bank onto Charlotte. Mitre the dark footing,
// ashlar beds and folded sill at the corner post, all on one datum.
function studioBase(mass, formwork, f, l, count, depth, head) {
  const { band, point, rect, length: r } = f;
  const corner = l === 0 ? 0 : r;
  const end = (x, d) => x === corner ? x + (corner === 0 ? -d : d) : x;
  const wrap = (a, b, front, back) => [
    point(end(a, front), front), point(end(b, front), front),
    point(end(b, back), back), point(end(a, back), back),
  ];
  const course = (base, top, foot, face, tone) => {
    mass.loft(wrap(l, r, foot, 0), wrap(l, r, face, 0), base, top, tone, { cap: true, soffit: true });
  };
  course(0, 0.076, 0.159, 0.159, slate);
  course(0.076, 0.116, 0.159, 0.115, bronze);
  course(0.116, 0.771, 0.099, 0.099, recess);
  course(0.771, 0.833, 0.155, 0.155, slate);
  course(0.833, 0.855, 0.2, 0.2, silver);
  course(0.855, 0.876, 0.2, 0.072, silver);
  band(l, r, 3.22, 3.33, 0.186, bronze);
  const slab = (a, b, y, top) => {
    const ring = wrap(a, b, 0.136, 0.099);
    mass.block(ring, { base: y, top, tone: FRONTAGE.precast, edges: false, soffit: true });
    brickFace(formwork, point(end(a, 0.136), 0.121), point(end(b, 0.136), 0.121),
      top, FRONTAGE.exchangeStone, y, { scale: 1.8, offset: a, rise: y });
  };
  const pitch = (r - l) / count;
  for (let i = 0; i < count; i++) {
    const x = l + pitch * i;
    const a = i ? x + 0.009 : l, b = i === count - 1 ? r : x + pitch - 0.009;
    slab(a, b, 0.116, 0.438);
    band(x + 0.046, x + pitch - 0.046, 2.552, 2.608, 0.125, silver, 0.09);
    if (i % 3 === 1) {
      // Set the blades back between stone jambs and pitch them out
      // over the lower bed. The central support sits behind the lips.
      const left = x + 0.128, right = x + pitch - 0.128, mid = (left + right) / 2;
      slab(a, left, 0.455, 0.762);
      slab(right, b, 0.455, 0.762);
      for (const y of [0.455, 0.732]) band(left, right, y, y + 0.03, 0.132, slate, 0.099);
      band(mid - 0.014, mid + 0.014, 0.485, 0.732, 0.117, slate, 0.099);
      for (let j = 0; j < 4; j++) {
        const y = 0.494 + j * 0.062;
        mass.loft(rect(left, right, 0.136, 0.124), rect(left, right, 0.112, 0.1),
          y, y + 0.038, silver, { cap: true, soffit: true });
      }
    } else slab(a, b, 0.455, 0.762);
    band(x + 0.013, x + pitch - 0.013, head - 0.034, head, depth - 0.046, cornice, 0.19);
    if (i % 2 === 0) {
      band(x + 0.1, x + pitch - 0.1, head - 0.071, head - 0.034, depth - 0.17, slate, depth - 0.31);
      band(x + 0.14, x + pitch - 0.14, head - 0.082, head - 0.071, depth - 0.2, lintel, depth - 0.28);
    }
  }
}

// Three slender fittings above the studio and three below, each
// held clear of the stone on two short stand-offs. Turn the lenses
// towards the opening so they read from opposite sides of the street.
function studioLights({ band }, left, right) {
  const pitch = (right - left) / 3;
  for (let i = 0; i < 3; i++) {
    const l = left + (i + 0.1) * pitch, r = left + (i + 0.9) * pitch;
    for (const [y, sign] of [[3.98, 1], [13.49, -1]]) {
      for (const x of [l + 0.19, r - 0.19]) {
        band(x - 0.086, x + 0.086, y - 0.138, y + 0.138, 1.59, bronze, 1.5);
        band(x - 0.041, x + 0.041, y - 0.044, y + 0.044, 1.84, slate, 1.58);
      }
      band(l, r, y - 0.072, y + 0.072, 1.94, slate, 1.79);
      band(l + 0.045, r - 0.045, y - 0.043, y + 0.043, 1.958, silver, 1.937);
      const lens = y + sign * 0.082;
      band(l + 0.09, r - 0.09, lens - 0.012, lens + 0.012, 1.92, lintel, 1.81);
    }
  }
}

export function festivalCorner(mass, formwork, north, bank, doors, stair, turn, rails) {
  const w = bank.length, end = w - 1.07;
  studioBase(mass, formwork, bank, 23.18, 12, 1.52, 3.33);
  studioBase(mass, formwork, north, 0, 11, 1.12, 3.43);
  // Carry the underside of the stone frame across the change in depth.
  bank.band(w, w + 0.14, 0.876, 3.33, 0.14, slate);
  bank.band(w, w + 1.12, 3.296, 3.43, 1.474, cornice);
  bank.band(w - 0.01, w + 1.14, 3.303, 3.425, 1.534, cornice, 1.47);
  studioLights(bank, 24.25, end);
  soffit(bank, 13.38, 20.86, 0.77, -1.21, 3.19, 7);
  doorPair(doors, doors.length / 2, doors.length / 6, 0.055, 2.53, 0.035);

  // Return the bronze jambs into the picture frame, with a bright
  // folded edge and separate pressure caps at the double mullions.
  for (const y of [4.48, 12.8]) bank.band(24.18, end + 0.07, y, y + 0.058, 1.56, bronze, 1.29);
  for (let i = 1; i < 5; i++) {
    const x = 24.25 + (end - 24.25) * i / 5;
    bank.band(x - 0.025, x + 0.025, 4.69, 12.65, 0.84, bronze, 0.79);
    for (const y of rails) {
      bank.band(x - 0.126, x + 0.126, y - 0.044, y + 0.044, 0.87, silver, 0.62);
    }
  }
  // Metal sun shelves wrap the glazed stair. Taper their
  // brackets back to the vertical rails below each projecting nose.
  plinthCorner(stair, 0.416);
  stair.band(stair.length, stair.length + 0.169, 0.416, 0.513, 0.169, slate);
  // Box the exposed corner between the two curtain walls. Carry each
  // cover strip up to the underside of the next shade, clear of the fins.
  const step = (14.89 - 0.48) / 7;
  for (let i = 0; i < 7; i++) {
    const low = i ? 0.48 + i * step + 0.065 : 0.513;
    const high = 0.48 + (i + 1) * step - 0.09;
    stair.band(stair.length, stair.length + 0.14, low, high, 0.14, slate);
    stair.band(stair.length + 0.036, stair.length + 0.131, low, high, 0.157, silver, 0.133);
    turn.band(-0.13, -0.03, low, high, 0.155, silver, 0.12);
  }
  // The two glass faces meet slightly off square. Project both wings
  // to the same bisector so the metal folds meet at every depth.
  const [x, z] = stair.point(stair.length);
  const [a, b] = stair.point(stair.length, 1), [c, d] = turn.point(0, 1);
  const dx = a + c - 2 * x, dz = b + d - 2 * z;
  const scale = 2 / (dx * dx + dz * dz);
  const mitre = depth => [x + dx * scale * depth, z + dz * scale * depth];
  for (const [f, bays] of [[stair, 3], [turn, 4]]) {
    plinth(f, 0, f.length, bays, 0.416);
    const left = f === stair ? 0 : -0.17;
    const right = f.length + (f === stair ? 0.17 : 0);
    f.band(left, right, 2.51, 2.567, 0.189, silver, 0.163);
    f.band(left, right, 0.513, 0.544, 0.184, silver, 0.11);
    const strip = (front, back) => f === stair
      ? [f.point(-0.12, front), mitre(front), mitre(back), f.point(-0.12, back)]
      : [mitre(front), f.point(f.length, front), f.point(f.length, back), mitre(back)];
    const pitch = f.length / bays;
    for (let i = 1; i <= 7; i++) {
      const y = 0.48 + i * step;
      const course = (ring, base, top, tone) =>
        mass.block(ring, { base: y + base, top: y + top, tone, edges: false, soffit: true });
      // Only the narrow transom projects over the walk at the first landing.
      course(strip(i === 1 ? 0.12 : 0.68, 0), -0.09, 0.065, slate);
      if (i === 1) continue;
      // Pitch the silver cover out from the glass and fold the nose
      // under it. The recessed drip and soffit trays follow the same turn.
      mass.loft(strip(0.71, 0.15), strip(0.18, 0.15), y + 0.065, y + 0.108,
        silver, { cap: true });
      course(strip(0.71, 0.68), -0.04, 0.065, silver);
      course(strip(0.65, 0.61), -0.117, -0.09, bronze);
      for (let j = 0; j < bays; j++) {
        const tray = f.rect(j * pitch + 0.04, (j + 1) * pitch - 0.04, 0.58, 0.16);
        if (f === stair && j === bays - 1) {
          tray[1] = mitre(0.58);
          tray[2] = mitre(0.16);
        } else if (f === turn && j === 0) {
          tray[0] = mitre(0.58);
          tray[3] = mitre(0.16);
        }
        course(tray, -0.106, -0.09, FRONTAGE.roofs[1]);
      }
      for (let j = 1; j < bays; j++) {
        const x = f.length * j / bays;
        const rib = d => f.rect(x - 0.043, x + 0.043, d, 0.11);
        mass.loft(rib(0.186), rib(0.621), y - 0.42, y - 0.09, slate, { soffit: true });
      }
    }
    f.band(0, f.length, 0.416, 0.513, 0.169, slate);
  }
}
