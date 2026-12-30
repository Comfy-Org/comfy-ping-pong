import { FRONTAGE as t, leafTints } from '../materials.js';
import { bar, doors } from './NorthTrim.js';
import { around, brickFace, face, lights } from './StreetFront.js';

// The brick rows at the Mews and the detached houses around the bend.
// Only the inner three fronts of the long Yarmouth row have room in
// the survey for new trim. Leave its outer end and the far ells alone.
const houses = new Set([407403176, 407401937, 407401941, 407403066, 407401918,
  407401913, 407401914, 407401917, 407401919, 407401920, 407401926, 407403087]);

export function yarmouthWall(id, side) {
  // Only the front and inner returns of the Mews corner are in the survey.
  if (id === 407402941) return side >= 3 && side <= 6;
  return houses.has(id) || (id === 407401933 && (side <= 6 || side >= 14));
}

// The projecting two-storey bay turns twice before the narrow return.
// Wrap the panelled apron around all three faces between the sash heads
// and upper sills. The corner boards stop under the bracketed eaves.
export function mewsBay({ length: w, band, panel }, h) {
  const y = h / 2, count = Math.round(w / 1.4);
  band(0, w, y - 0.34, y - 0.25, 0.148, t.lintel);
  band(0, w, y + 0.37, y + 0.48, 0.192, t.precast);
  panel(0, w, y - 0.25, y + 0.37, t.lintel, 0.056);
  for (let j = 0; j < count; j++) {
    const a = 0.16 + j * (w - 0.32) / count, b = a + (w - 0.32) / count;
    panel(a + 0.05, b - 0.05, y - 0.18, y + 0.3, t.cornice, 0.07);
    panel(a + 0.109, b - 0.109, y - 0.121, y + 0.241, t.precast, 0.083);
  }
  band(0, w, h - 0.345, h - 0.23, 0.172, t.lintel);
  for (const x of [0.104, w - 0.104]) {
    band(x - 0.084, x + 0.084, 0.49, h - 0.345, 0.11, t.precast);
    band(x - 0.106, x + 0.106, h - 0.55, h - 0.345, 0.205, t.lintel);
  }
}

// A top-hung sash tips out over the meeting rail on alternate bays.
export function topLight(mass, { band, rect }, x, half, rail, head) {
  const vent = (a, b, d) => rect(x + a, x + b, d, d - 0.038);
  mass.loft(vent(-half, half, 0.32), vent(-half, half, 0.113), rail + 0.074, head - 0.05, t.windows[2]);
  for (const u of [-half, 0, half]) {
    mass.loft(vent(u - 0.022, u + 0.022, 0.349), vent(u - 0.022, u + 0.022, 0.142),
      rail + 0.074, head - 0.05, t.slate);
  }
  band(x - half, x + half, rail + 0.064, rail + 0.129, 0.35, t.slate, 0.29);
}

// The closing edge of the workshop faces the brick walk. Fold the
// sidelights back to a pair of doors on the axis of the stone landing.
export function workshopEntry(mass, glass, bricks, f, top, tone) {
  const { length, point, panel, band } = f;
  const x = length * 0.75, half = 1.98, l = x - half, r = x + half;
  const leaf = 0.94, back = -0.96, head = 3.05;
  const cut = [point(l), point(x - leaf, back), point(x + leaf, back), point(r)];
  const pocket = [...cut].reverse();
  mass.block(pocket, { base: head, top, tone: t.slate, roof: t.roofs[1], edges: false, soffit: true });
  for (const [a, b] of [[0, l], [r, length]]) {
    brickFace(bricks, point(a), point(b), top, tone, 0, { offset: -b });
    panel(a, b, 0, 0.32, t.bronze, 0.042, t.cornice);
  }
  brickFace(bricks, point(l), point(r), top, tone, head, { offset: -r, rise: head });

  // Keep the transom continuous around the two bends. The angled
  // fixed lights sit on panelled plinths below a projecting sill.
  for (const i of [0, 1, 2]) {
    const bay = face(mass, cut[i], cut[i + 1]), w = bay.length;
    const centre = i === 1;
    lights(glass, bay, 0, w, centre ? 0.07 : 0.44, head, centre ? 2 : 1, t.bronze, i);
    if (centre) {
      doors(bay, leaf, leaf, t.bronze, 2.29);
      bay.band(leaf - 0.032, leaf + 0.032, 2.375, head, 0.115, t.bronze);
    } else {
      bay.band(0, w, 0, 0.44, 0.108, t.bronze);
      bay.panel(0.1, w - 0.1, 0.09, 0.35, t.slate, 0.122);
      bay.band(0, w, 0.4, 0.47, 0.159, t.lintel);
      bay.band(0, w, 2.29, 2.375, 0.141, t.bronze);
      bay.band(w / 2 - 0.026, w / 2 + 0.026, 2.375, head, 0.106, t.bronze);
    }
  }
  for (const s of [-1, 1]) {
    const end = x + s * half, jamb = x + s * leaf;
    band(end - 0.09, end + 0.09, 0, head, 0.13, t.bronze, -0.08);
    band(jamb - 0.067, jamb + 0.067, 0, head, back + 0.154, t.bronze, back);
  }
  // Carry the landing up to a ribbed shoe grate and metal door sill.
  mass.block(pocket, { top: 0.048, tone: t.lintel, edges: false });
  band(l, r, 0, 0.048, 0.13, t.lintel);
  band(x - leaf, x + leaf, 0.048, 0.055, -0.08, t.recess, back + 0.23);
  for (let i = 0; i < 10; i++) {
    const d = -0.108 - i * 0.063;
    band(x - leaf + 0.035, x + leaf - 0.035, 0.055, 0.062, d, t.slate, d - 0.039);
  }
  band(x - leaf, x + leaf, 0.048, 0.065, back + 0.23, t.silver, back);
  band(l - 0.32, r + 0.32, head, head + 0.18, 0.97, t.slate);
  band(l - 0.34, r + 0.34, head + 0.18, head + 0.26, 1, t.silver);
  for (const u of [x - 0.86, x + 0.86]) {
    band(u - 0.19, u + 0.19, head - 0.032, head, 0.55, t.bronze, 0.31);
    band(u - 0.15, u + 0.15, head - 0.047, head - 0.032, 0.51, t.shop, 0.35);
  }
  return cut;
}

// Steel factory lights on the yard and entrance elevations.
export function workshopBay(mass, glass, f, x, span, dy, front, door, index) {
  const { band, panel, rect } = f;
  const w = span * 0.79, l = x - w / 2, r = x + w / 2;
  const sill = dy + 0.73, head = dy * 2 - 0.73, rail = sill + (head - sill) * 0.66;
  lights(glass, f, l, r, sill, head, 3, t.slate, index);
  for (let j = 0; j <= 3; j++) {
    const a = l + j * w / 3;
    band(a - 0.041, a + 0.041, sill, head, 0.129, t.slate);
    if (j < 3) panel(a + w / 6 - 0.016, a + w / 6 + 0.016, sill, rail, t.slate, 0.103);
  }
  panel(l, r, (sill + rail) / 2, (sill + rail) / 2 + 0.038, t.slate, 0.109);
  band(l, r, rail, rail + 0.072, 0.15, t.slate);
  if (index % 2) panel(x - 0.021, x + 0.021, rail, head, t.slate, 0.123);
  else topLight(mass, f, x, w / 6 - 0.048, rail, head);
  band(l - 0.11, r + 0.11, sill - 0.13, sill, 0.18, t.lintel);
  band(l - 0.16, r + 0.16, head, head + 0.21, 0.132, t.masonry[2]);
  for (let j = -8; j <= 8; j++) {
    const u = x + j * (w + 0.32) / 18;
    panel(u - 0.01, u + 0.01, head, head + 0.21, t.cornice, 0.141);
  }
  band(l - 0.19, r + 0.19, head + 0.21, head + 0.28, 0.195, t.precast);

  if (door) {
    // Suspend the existing hood from the floor beam, clear of the walk.
    for (const s of [-1, 1]) {
      const u = x + s * span * 0.43;
      const tie = d => rect(u - 0.029, u + 0.029, d, d - 0.062);
      mass.loft(tie(0.932), tie(0.182), 3.31, dy - 0.06, t.bronze);
      band(u - 0.085, u + 0.085, dy - 0.15, dy + 0.022, 0.279, t.slate);
    }
    return;
  }
  const a = x - span / 2, b = x + span / 2, bottom = front ? 0.42 : 0.98;
  if (!front) {
    band(a - 0.1, b + 0.1, bottom - 0.126, bottom, 0.168, t.precast);
    band(a - 0.1, b + 0.1, dy - 0.7, dy - 0.52, 0.14, t.cornice);
  }
  for (let j = 0; j < 4; j++) {
    const u = a + (j + 0.5) * span / 4;
    panel(u - 0.021, u + 0.021, dy - 1.39, dy - 0.7, t.slate, 0.115);
  }
  panel(a, b, bottom + 0.52, bottom + 0.57, t.slate, 0.115);
}

// Painted boxes hang from the second-storey sills, clear of the
// basement vents and the stoop roofs. Taper the ends and the iron
// brackets back to the wall below the rolled lip.
export function sillBox(mass, { band, rect, point }, x, width, sill, seed) {
  const half = width / 2 + 0.045, y = sill - 0.12;
  const box = (w, d) => rect(x - w, x + w, d, 0.088);
  mass.loft(box(half - 0.068, 0.32), box(half, 0.41), y - 0.26, y, t.patina, { soffit: true });
  band(x - half - 0.03, x + half + 0.03, y - 0.044, y + 0.008, 0.432, t.slate, 0.079);
  for (const s of [-1, 1]) {
    const u = x + s * half * 0.67;
    const brace = d => rect(u - 0.036, u + 0.036, d, 0.024);
    mass.loft(brace(0.098), brace(0.34), y - 0.45, y - 0.26, t.tires);
  }
  for (let j = 0; j < 7; j++) {
    const u = x + (j - 3) * width / 7, h = y + 0.145 + 0.055 * Math.sin(3 * seed + 2 * j);
    const crown = (d, r) => Array.from({ length: 6 }, (_, k) => {
      const a = k * Math.PI / 3 + j;
      return point(u + r * Math.cos(a), d - r * Math.sin(a));
    });
    mass.loft(crown(0.25, 0.112), crown(0.31, 0.161), y, h - 0.068, leafTints[4]);
    mass.loft(crown(0.31, 0.161), crown(0.33, 0.084), h - 0.068, h, leafTints[j % 4], { cap: true });
    if ((seed + j) % 3) {
      mass.loft(crown(0.35, 0.034), crown(0.36, 0.066), h - 0.014, h + 0.048,
        seed % 2 ? t.paint[3] : t.lintel, { cap: true });
    }
  }
}

// A low elliptical fan fits between the door rail and the existing hood.
// Cut the glazing at equal angles so the outer panes stay narrow at the crown.
export function transom(mass, f, x, half, head, trim, porch) {
  const { band, panel } = f;
  const spring = 2.175, rise = head - spring - 0.062, radius = half - 0.131;
  const section = a => {
    const r = Math.max(0.005, radius * Math.cos(a));
    return f.rect(x - r, x + r, 0.178, 0.145);
  };
  band(x - half, x + half, 2.12, head, 0.158, trim, 0.12);
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 12, b = (i + 1) * Math.PI / 12;
    mass.loft(section(a), section(b), spring + rise * Math.sin(a), spring + rise * Math.sin(b), t.lancet);
  }
  for (let j = 1; j < 6; j++) {
    const a = j * Math.PI / 6;
    bar(mass, f, x, spring, x + radius * Math.cos(a), spring + rise * Math.sin(a), 0.026, 0.198, trim);
  }
  band(x - half, x + half, 2.111, spring, 0.215, trim, 0.123);
  band(x - 0.074, x + 0.074, spring, spring + 0.046, 0.208, t.shop, 0.171);
  for (const s of [-1, 1]) {
    const u = x + s * half;
    for (const dx of [-0.034, 0.034]) {
      panel(u + dx - 0.01, u + dx + 0.01, 0.715, head - 0.15, t.cornice, 0.179);
    }
    band(u - 0.106, u + 0.106, 0.665, 0.717, 0.207, trim);
  }
  if (porch) {
    // Fold the slate over a painted fascia and carry the standing seams
    // up to the flashing. The braces meet the back of the fascia.
    porch.band(x - half - 0.16, x + half + 0.16, head - 0.084, head + 0.009, 0.815, trim, 0.67);
    for (let k = -2; k <= 2; k++) {
      const a = x + k * (half + 0.19) / 2.5;
      const seam = d => porch.rect(a - 0.014, a + 0.014, d + 0.04, d - 0.025);
      mass.loft(seam(0.8), seam(0.14), head + 0.13, head + 0.42, t.tires, { cap: true });
    }
  }
}

// Keep the gutter and straps on the masonry piers. The drops on
// the longer terraces divide the units, clear of the entrance rails.
export function corniceDrops(mass, f, h, units) {
  const { band, rect, length } = f;
  band(0, length, h - 0.17, h - 0.036, 0.31, t.bronze, 0.18);
  band(0, length, h - 0.036, h + 0.018, 0.34, t.cornice, 0.25);
  for (let j = 0; j <= units; j++) {
    const x = Math.min(length - 0.172, Math.max(0.172, j * length / units));
    const section = (r, d) => rect(x - r, x + r, d, 0.096);
    band(x - 0.049, x + 0.049, 0.19, h - 0.59, 0.228, t.bronze, 0.098);
    for (const y of [0.46, h / 2, h - 0.82]) {
      f.panel(x - 0.072, x + 0.072, y, y + 0.061, t.tires, 0.248);
    }
    mass.loft(section(0.049, 0.228), section(0.151, 0.32), h - 0.59, h - 0.39, t.bronze);
    band(x - 0.151, x + 0.151, h - 0.39, h - 0.17, 0.32, t.bronze);
    band(x - 0.17, x + 0.17, h - 0.31, h - 0.25, 0.353, t.cornice, 0.27);
  }
}

// Splayed brick heads on the lane walls, basement grilles below the
// first sash. Keep the existing white keys and shutters on the street.
export function rowLight(mass, f, x, width, sill, head, front, trim) {
  const { panel, rect } = f;
  const r = width / 2;
  if (!front) {
    const cut = a => rect(x - r - a, x + r + a, 0.118, 0.025);
    mass.loft(cut(0.042), cut(0.19), head + 0.075, head + 0.297, t.masonry[2]);
    panel(x - 0.086, x + 0.086, head + 0.066, head + 0.31, trim, 0.128);
    for (const p of [0.28, 0.78]) {
      const y = sill + (head - sill) * p;
      panel(x - r, x + r, y, y + 0.032, trim, 0.119);
    }
  } else {
    for (const s of [-1, 1]) {
      const u = x + s * (r + 0.036);
      panel(u - 0.039, u + 0.039, sill, head + 0.07, trim, 0.126);
    }
  }
  if (sill <= 1) basementGrille(f, x);
}

export function basementGrille({ panel }, x) {
  panel(x - 0.39, x + 0.39, 0.115, 0.432, t.cornice, 0.095);
  panel(x - 0.34, x + 0.34, 0.156, 0.393, t.tires, 0.106);
  for (let j = -3; j <= 3; j++) {
    const u = x + j * 0.09;
    panel(u - 0.014, u + 0.014, 0.155, 0.395, t.bronze, 0.124);
  }
}

// Fine joinery and a single tapered coach lantern on the latch side
// of the stoop. Keep the fixture inside the existing hood projection.
export function stoopTrim(mass, f, x, half, head, gabled, trim, door) {
  const { band, rect } = f;
  for (const s of [-1, 1]) {
    const u = x + s * 0.23;
    door.panel(u - 0.181, u + 0.181, 1.58, 1.62, trim, 0.16);
    door.panel(u - 0.016, u + 0.016, 1.21, 2.01, trim, 0.161);
  }
  if (gabled) {
    const y = head + 0.32;
    for (const s of [-1, 1]) {
      bar(mass, f, x + s * (half + 0.017), y + 0.035, x, y + 0.363, 0.049, 0.785, t.cornice);
    }
    band(x - half, x + half, y, y + 0.054, 0.785, t.cornice, 0.74);
  } else {
    for (const u of [x - half, x + half]) {
      const arm = d => rect(u - 0.057, u + 0.057, d, d - 0.102);
      mass.loft(arm(0.21), arm(0.694), head - 0.249, head, trim);
    }
  }
  const u = x + half + 0.238;
  const lamp = r => rect(u - r, u + r, 0.273 + r, 0.273 - r);
  band(u - 0.079, u + 0.079, 1.59, 2.08, 0.124, t.tires);
  band(u - 0.031, u + 0.031, 1.97, 2.035, 0.29, t.bronze);
  mass.loft(lamp(0.081), lamp(0.137), 1.627, 1.91, t.shop);
  mass.loft(lamp(0.176), lamp(0.038), 1.91, 2.012, t.tires, { cap: true, soffit: true });
  band(u - 0.092, u + 0.092, 1.575, 1.627, 0.37, t.tires, 0.175);
  mass.loft(rect(u - 0.014, u + 0.014, 0.361, 0.345), rect(u - 0.014, u + 0.014, 0.418, 0.399),
    1.627, 1.91, t.bronze);
}

// White bargeboards and a shadow moulding below the two slate rakes.
// The flashing under each divided sash folds back into the main hip.
export function rowDormer(mass, gable, sill, head, inset) {
  const { panel, rect, band } = gable;
  if (!inset) {
    const y = sill + 0.28, h = head - 0.15 - y;
    for (const p of [0.28, 0.78]) panel(0.22, 1.42, y + h * p, y + h * p + 0.032, t.lintel, 0.138);
  }
  for (const s of [-1, 1]) {
    bar(mass, gable, 0.82 + s * 0.87, head, 0.82, head + 0.706, 0.105, 0.179, t.lintel);
    bar(mass, gable, 0.82 + s * 0.58, head + 0.036, 0.82, head + 0.49, 0.054, 0.143, t.cornice);
  }
  band(-0.053, 1.693, head - 0.048, head + 0.029, 0.194, t.precast, 0.09);
  mass.loft(rect(-0.043, 1.683, 0.36, 0.15), rect(-0.043, 1.683, 0.166, -0.018),
    sill + 0.051, sill + 0.187, t.slate, { cap: true });
}

// Standing seams rise straight from the eaves. Shorten the outer
// sheets where they meet the diagonal hip, including on the two ends.
export function terraceHip(mass, lower, dx, dz, eaves, rise) {
  around(mass, lower, ({ length, rect, band }, i) => {
    const inset = i % 2 ? dz : dx, run = i % 2 ? dx : dz;
    const seam = (x, d, w) => rect(x - w, x + w, -d + w * 2, -d - w * 2);
    const count = Math.round(length / 0.69);
    for (let k = 1; k < count; k++) {
      const along = k * length / count;
      const fraction = Math.min(along / inset, (length - along) / inset, 1);
      mass.loft(seam(along, 0, 0.016), seam(along, run * fraction, 0.016),
        eaves + 0.012, eaves + rise * fraction + 0.012, t.windows[2], { cap: true });
    }
    mass.loft(seam(0, 0, 0.069), seam(inset, run, 0.069),
      eaves + 0.024, eaves + rise + 0.024, t.slate, { cap: true });
    band(0, length, eaves - 0.02, eaves + 0.043, 0.16, t.slate, -0.09);
  });
}

// Wrap the exposed brickwork around the shaft, between the broad
// flashing at the pitch and the two oversailing courses below the pots.
export function terraceStack(mass, bricks, stack, roof, cap) {
  around(mass, stack(0.48, 0.32), ({ point, length }) => {
    brickFace(bricks, point(0), point(length), cap - 0.29, t.masonry[0], roof - 0.43, { rise: roof - 0.43 });
  });
  const course = (lip, base, top, tone) => {
    mass.block(stack(0.48 + lip, 0.32 + lip), { base, top, tone, edges: false, soffit: true });
  };
  course(0.057, roof - 0.46, roof + 0.22, t.slate);
  course(0.075, roof + 0.22, roof + 0.269, t.bronze);
  course(0.048, cap - 0.32, cap - 0.22, t.masonry[2]);
  course(0.114, cap - 0.06, cap + 0.024, t.precast);
}

// Keep the clapboards on a darker backing. Their cut ends disappear
// under the flashing that climbs from the sill to the dormer eave.
export function dormerCheeks(mass, { point, rect, band, length }, run, eaves, rise, head) {
  const foot = eaves + rise * 0.24, depth = (head - foot) * run / rise;
  const step = (head - foot) / 8;
  for (const x of [0, length]) {
    band(x - 0.033, x + 0.033, foot, head, 0.018, t.cornice, -depth);
    for (let i = 1; i <= 8; i++) {
      const a = point(x), b = point(x, -depth * i / 8);
      mass.panel(x ? a : b, x ? b : a, foot + step * (i - 1) + 0.019, foot + step * i, t.lintel, 0.042);
    }
    const fold = d => rect(x - 0.087, x + 0.087, 0.115 - d, -0.092 - d);
    mass.loft(fold(0), fold(depth), foot + 0.064, head + 0.064, t.slate, { cap: true });
    band(x - 0.094, x + 0.094, foot, head, 0.086, t.lintel, -0.102);
    band(x - 0.174, x + 0.174, head - 0.083, head, 0.123, t.cornice, -depth);
  }
  band(-0.074, length + 0.074, foot - 0.114, foot - 0.061, 0.368, t.windows[2], 0.244);
  band(length / 2 - 0.078, length / 2 + 0.078, head + 0.723, head + 0.807, 0.159, t.bronze, -run * 0.65);
}
