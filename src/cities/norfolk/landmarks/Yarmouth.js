import { FRONTAGE as t, leafTints } from '../materials.js';
import { bar } from './NorthTrim.js';

// The brick rows at the Mews and the detached houses around the bend.
// Only the inner three fronts of the long Yarmouth row have room in
// the survey for new trim. Leave its outer end and the far ells alone.
const houses = new Set([407403176, 407401937, 407401941, 407403066, 407401918,
  407401913, 407401914, 407401917, 407401919, 407401920, 407401926, 407403087]);

export function yarmouthWall(id, side) {
  return houses.has(id) || (id === 407401933 && (side <= 6 || side >= 14));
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
export function transom(mass, f, x, half, head, trim, hood) {
  const { band, panel, rect } = f;
  const spring = 2.175, rise = head - spring - 0.062, radius = half - 0.131;
  const section = a => {
    const r = Math.max(0.005, radius * Math.cos(a));
    return rect(x - r, x + r, 0.178, 0.145);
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
  if (hood) {
    // Fold the slate over a painted fascia and carry the standing seams
    // up to the flashing. The braces meet the back of the fascia.
    band(x - half - 0.16, x + half + 0.16, head - 0.084, head + 0.009, 0.815, trim, 0.67);
    for (let k = -2; k <= 2; k++) {
      const a = x + k * (half + 0.19) / 2.5;
      const seam = d => rect(a - 0.014, a + 0.014, d + 0.04, d - 0.025);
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
  if (sill > 1) return;
  panel(x - 0.39, x + 0.39, 0.115, 0.432, t.cornice, 0.095);
  panel(x - 0.34, x + 0.34, 0.156, 0.393, t.tires, 0.106);
  for (let j = -3; j <= 3; j++) {
    const u = x + j * 0.09;
    panel(u - 0.014, u + 0.014, 0.155, 0.395, t.bronze, 0.124);
  }
}

// Fine joinery and a single tapered coach lantern on the latch side
// of the stoop. Keep the fixture inside the existing hood projection.
export function stoopTrim(mass, f, x, half, head, gabled, trim) {
  const { band, panel, rect } = f;
  for (const s of [-1, 1]) {
    const u = x + s * 0.23;
    panel(u - 0.181, u + 0.181, 1.58, 1.62, trim, 0.16);
    panel(u - 0.016, u + 0.016, 1.21, 2.01, trim, 0.161);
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
export function rowDormer(mass, gable, sill, head) {
  const { panel, rect, band } = gable;
  const y = sill + 0.28, h = head - 0.15 - y;
  for (const p of [0.28, 0.78]) panel(0.22, 1.42, y + h * p, y + h * p + 0.032, t.lintel, 0.138);
  for (const s of [-1, 1]) {
    bar(mass, gable, 0.82 + s * 0.87, head, 0.82, head + 0.706, 0.105, 0.179, t.lintel);
    bar(mass, gable, 0.82 + s * 0.58, head + 0.036, 0.82, head + 0.49, 0.054, 0.143, t.cornice);
  }
  band(-0.053, 1.693, head - 0.048, head + 0.029, 0.194, t.precast, 0.09);
  mass.loft(rect(-0.043, 1.683, 0.36, 0.15), rect(-0.043, 1.683, 0.166, -0.018),
    sill + 0.051, sill + 0.187, t.slate, { cap: true });
}
