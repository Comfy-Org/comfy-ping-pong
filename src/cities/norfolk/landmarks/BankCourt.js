import { FRONTAGE } from '../materials.js';
import { edgeFrame } from './Frontage.js';
import { tube } from './NauticusSteel.js';
import { face } from './StreetFront.js';
import { canopyTrim, exitPair } from './BankPortals.js';

const { lintel, precast, cornice, slate, silver, windows, tires, roofs } = FRONTAGE;
const depth = 1.18;

// Two opposed entrances on the garden court and one facing Bank.
// The second bay on each wall supplies both the cut in the ground
// floor and the two ends of the flared landing on the public walk.
export function bankCourtDoors(ring) {
  return [3, 5, 6].map(i => {
    const { point, length } = edgeFrame(ring[i], ring[i + 1]);
    const pitch = length / Math.round(length / 5.7);
    const mid = pitch * 1.5, half = (pitch - 1.14) / 4;
    const left = mid - 2 * half, right = mid + 2 * half;
    const cut = [point(left), point(mid - half, -depth), point(mid + half, -depth), point(right)];
    return { mid, half, left, right, cut };
  });
}

// On the Bank court the closer arms fold out under a continuous
// transom. Keep the pivots on the jambs inside the angled returns.
function courtLeaves(mass, side, half) {
  const { point, band } = side;
  exitPair(side, half, half, 0.181, 2.75);
  for (const sign of [-1, 1]) {
    const jamb = half + sign * (half - 0.046);
    const pull = half + sign * 0.158;
    for (const y of [0.29, 1.54, 2.38]) {
      tube(mass, point(jamb, 0.192), y, point(jamb, 0.192), y + 0.132, 0.024, silver);
    }
    for (const y of [0.886, 1.486]) {
      tube(mass, point(pull, 0.081), y, point(pull, 0.121), y, 0.055, slate, 0.042);
    }
    const anchor = half + sign * half * 0.82;
    const elbow = point(half + sign * half * 0.62, 0.447);
    band(anchor - 0.062, anchor + 0.062, 2.751, 2.815, 0.253, slate, 0.081);
    tube(mass, point(anchor, 0.231), 2.78, elbow, 2.744, 0.015, silver);
    tube(mass, elbow, 2.744, point(half + sign * half / 2, 0.266), 2.681, 0.018, slate);
  }
}

// The sidelights fold back to a pair of doors. Run each rail along
// its own pane, with a low shoe following the glass to the threshold.
export function courtPortal(mass, glass, f, { mid, half, left, right, cut }) {
  const { band } = f;
  for (let i = 0; i < 3; i++) {
    const side = face(mass, cut[i], cut[i + 1]);
    const { length: w, point } = side;
    const doors = i === 1;
    side.panel(0, w, 0.04, 3.04, slate, 0.051);
    for (const [a, b] of doors ? [[0, half], [half, w]] : [[0, w]]) {
      glass.panel(point(a), point(b), doors ? 0.23 : 0.36, 2.67, windows[2], 0.086, FRONTAGE.officeGlass[1]);
    }
    glass.panel(point(0), point(w), 2.76, 2.965, windows[1], 0.086, FRONTAGE.sky);
    side.band(0, w, 2.965, 3.02, 0.144, slate);
    for (const u of [0, w - 0.064]) side.band(u, u + 0.064, 2.76, 2.965, 0.141, slate);
    if (doors) side.band(half - 0.04, half + 0.04, 2.76, 2.965, 0.141, slate);
    side.band(0, w, 2.65, 2.76, 0.156, slate, 0.05);
    if (doors) {
      courtLeaves(mass, side, half);
    } else {
      side.band(0, w, 0, 0.31, 0.138, slate);
      side.panel(0.086, w - 0.086, 0.064, 0.264, FRONTAGE.recess, 0.144);
      mass.loft(side.rect(0, w, 0.187, 0.05), side.rect(0, w, 0.115, 0.05),
        0.31, 0.36, silver, { cap: true, soffit: true });
      side.band(0, w, 0.96, 1.043, 0.128, slate, 0.069);
      // A round guard returns to the waist rail before the door swing.
      for (const u of [0.17, w - 0.17]) {
        tube(mass, point(u, 0.12), 1, point(u, 0.213), 1, 0.022, slate);
      }
      tube(mass, point(0.125, 0.213), 1, point(w - 0.125, 0.213), 1, 0.026, silver);
      for (const u of [0, w - 0.064]) side.band(u, u + 0.064, 0.36, 2.65, 0.161, slate);
    }
  }

  // Fit the scraper tray between the sill and the stone apron.
  // Separate the two apron flags on the axis of the door pair.
  const mat = half - 0.075;
  band(mid - mat, mid + mat, 0, 0.023, -0.11, silver, -0.858);
  band(mid - mat + 0.032, mid + mat - 0.032, 0.023, 0.026, -0.143, tires, -0.85);
  for (let i = 0; i < 10; i++) {
    const d = -0.18 - i * 0.069;
    band(mid - mat + 0.04, mid + mat - 0.04, 0.026, 0.031, d, slate, d - 0.029);
  }
  for (const sign of [-1, 1]) {
    const p = (u, d) => f.point(mid + sign * u, d);
    const flag = [p(0.008, 0.022), p(2 * half, 0.022), p(half, -depth), p(0.008, -depth)];
    mass.block(sign > 0 ? flag : flag.reverse(), { top: 0.016, tone: cornice, roof: precast, edges: false });
  }

  // Fold the metal roof back to the fanlight. Both suspension rods
  // land on the stone outside the opening, clear of the upper lights.
  band(left, right, 3.31, 4.45, 0.086, slate, -depth);
  for (let i = 0; i < 4; i++) {
    const start = left + i * half;
    glass.panel(f.point(start + 0.04), f.point(start + half - 0.04), 3.36, 4.12, windows[2], 0.11, FRONTAGE.sky);
    if (i) band(start - 0.037, start + 0.037, 3.36, 4.12, 0.177, slate, 0.081);
    band(start + 0.009, start + half - 0.009, 4.19, 4.45, 0.214, lintel);
  }
  band(left, right, 4.12, 4.19, 0.177, slate, 0.081);
  band(left - 0.28, right + 0.28, 3.04, 3.31, 1.83, slate, -depth);
  canopyTrim(f, mid, right - left + 0.56, 3.04, 1.83, -depth);
  band(left - 0.31, right + 0.31, 3.31, 3.36, 1.864, silver);
  // Turn the drip edge down at both ends and pick up the soffit grid.
  const tray = (right - left + 0.56) / 5;
  for (let i = 0; i < 5; i++) {
    const u = left - 0.28 + i * tray;
    if (i) band(u - 0.014, u + 0.014, 3.36, 3.393, 1.761, silver, 0.205);
    band(u + 0.012, u + tray - 0.012, 3.103, 3.292, 1.848, FRONTAGE.bronze, 1.829);
  }
  for (const sign of [-1, 1]) {
    const edge = mid + sign * half * 2, x = edge + sign * 0.14;
    band(x - 0.149, x + 0.149, 3.274, 3.315, 1.84, silver, 0.08);
    band(edge - 0.075, edge + 0.075, 0, 4.19, 0.178, slate);
    band(x - 0.1, x + 0.1, 4.54, 4.83, 0.151, slate);
    // Pin each stay through paired cheeks at the wall and roof shoe.
    band(x - 0.083, x + 0.083, 3.36, 3.405, 1.716, silver, 1.504);
    for (const [d, y, base, back] of [[1.61, 3.478, 3.405, 1.557], [0.226, 4.69, 4.636, 0.146]]) {
      for (const offset of [-0.045, 0.045]) {
        const u = x + offset;
        band(u - 0.014, u + 0.014, base, y + 0.054, d + 0.053, slate, back);
      }
      tube(mass, f.point(x - 0.075, d), y, f.point(x + 0.075, d), y, 0.026, silver);
    }
    tube(mass, f.point(x, 1.61), 3.478, f.point(x, 0.226), 4.69, 0.029, slate);
    for (let j = 0; j < 4; j++) {
      const y = 0.38 + j * 0.666;
      band(x - 0.116, x + 0.116, y, y + 0.65, 0.208, lintel, 0.015);
    }
    band(x - 0.125, x + 0.125, 0, 0.38, 0.229, roofs[1]);
  }
}

// The shallow metal trays hang at the transom line. Carry their rods
// to the stone piers beyond the glass, leaving the paving post-free.
function displayCanopy(mass, f, l, r) {
  const { band, rect } = f;
  const reach = 1.43, low = 3.24;
  band(l - 0.25, r + 0.25, low, 3.38, reach, slate, 0.14);
  canopyTrim(f, (l + r) / 2, r - l + 0.5, low, reach, 0.165);
  for (const t of [l - 0.15, r + 0.15]) {
    band(t - 0.086, t + 0.086, 4.19, 4.45, 0.38, slate);
    band(t - 0.056, t + 0.056, 4.26, 4.38, 0.427, silver, 0.37);
    band(t - 0.072, t + 0.072, 3.38, 3.46, reach - 0.07, silver, reach - 0.24);
    const rod = d => rect(t - 0.023, t + 0.023, d + 0.034, d - 0.034);
    mass.loft(rod(reach - 0.155), rod(0.392), 3.43, 4.32, slate);
  }
}

// Deep frames and a sloped stone sill on the court windows.
export function courtWindow(mass, f, l, r, count = 3) {
  const { band } = f;
  // Only the full street displays have shades. The narrow light at
  // the drive and the windows facing the garden court stay open.
  if (f.nx > 0.98 && count >= 3) displayCanopy(mass, f, l, r);
  const pitch = (r - l) / count;
  for (let k = 0; k <= count; k++) {
    const u = l + pitch * k;
    if (k < count) {
      const t = u + pitch / 2;
      band(t - 0.022, t + 0.022, 3.35, 4.04, 0.156, slate, 0.098);
    }
    band(u - 0.038, u + 0.038, 0.76, 4.04, 0.169, slate, 0.078);
    band(u - 0.018, u + 0.018, 0.76, 4.04, 0.183, silver, 0.163);
  }
  band(l, r, 0.785, 0.895, 0.186, slate, 0.08);
  band(l, r, 0.882, 0.909, 0.202, silver, 0.169);
  band(l, r, 3.26, 3.35, 0.176, slate, 0.106);
  band(l - 0.084, r + 0.084, 4.04, 4.19, 0.207, lintel);
  mass.loft(f.rect(l - 0.1, r + 0.1, 0.242, 0.017), f.rect(l - 0.1, r + 0.1, 0.132, 0.017),
    0.73, 0.792, lintel, { cap: true, soffit: true });
}
