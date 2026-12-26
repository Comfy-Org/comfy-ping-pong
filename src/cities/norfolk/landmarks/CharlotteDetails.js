import { FRONTAGE } from '../materials.js';

const { bronze, cornice, lintel, recess, shop, silver, slate, tires, windows } = FRONTAGE;

// Fold the canopy skin over the edge. The recessed lamps sit in the
// middle of alternate soffit trays, clear of the longitudinal seams.
function soffit({ band }, l, r, front, back, y, count) {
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
function doorPair({ band, panel }, centre, pitch, depth, head, floor) {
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

// Run the bed joints around the full reveal, including the returns
// seen at walking height. Each light is fixed to a stone pier.
export function arcadePier({ band, panel }, x, end, lamp) {
  band(x - 0.018, end + 0.018, 0.46, 0.535, 0.19, cornice, -1.98);
  for (let i = 1; i < 5; i++) {
    const y = 0.51 + 4.38 * i / 5;
    panel(x, end, y, y + 0.021, cornice, 0.149);
    for (const u of [x, end]) band(u - 0.008, u + 0.008, y, y + 0.021, 0.12, cornice, -1.98);
  }
  band(x - 0.065, end + 0.065, 4.79, 4.89, 0.3, cornice, -2.01);
  if (!lamp) return;
  const c = (x + end) / 2;
  band(c - 0.115, c + 0.115, 2.25, 2.97, 0.19, bronze, 0.12);
  band(c - 0.078, c + 0.078, 2.33, 2.89, 0.278, lintel, 0.19);
  panel(c - 0.051, c + 0.051, 2.34, 2.88, shop, 0.286, lintel);
  for (const y of [2.29, 2.89]) band(c - 0.102, c + 0.102, y, y + 0.05, 0.31, bronze, 0.19);
}

export function arcadeBay(f, a, b, entry) {
  const { band } = f, pitch = (b - a) / 4;
  for (let i = 0; i < 4; i++) {
    if (entry && (i === 1 || i === 2)) continue;
    const l = a + i * pitch, r = l + pitch;
    band(l, r, 0.475, 0.553, -1.58, silver, -1.85);
    band(l + 0.064, r, 2.53, 2.586, -1.735, slate, -1.85);
  }
  if (entry) {
    soffit(f, a, b, 0.65, -1.74, 3.32, 5);
    doorPair(f, (a + b) / 2, pitch, -1.85, 3.26, 0.043);
  }
}

export function arcadePortal(f, pitch) {
  const w = f.length;
  soffit(f, -0.32, w + 0.32, 3.02, -1.75, 4.16, 9);
  doorPair(f, w / 2, pitch, -1.81, 2.98, 0.055);
  for (let j = 0; j <= 6; j++) {
    const x = 0.53 + j * pitch;
    f.band(x - 0.023, x + 0.023, 4.16, 4.59, 3.044, slate, 3.01);
  }
  for (const side of [-1, 1]) {
    const x = w / 2 + side * 0.17;
    for (const y of [0.77, 1.76]) f.band(x - 0.026, x + 0.026, y, y + 0.05, -1.58, silver, -1.81);
  }
  for (const x of [0.53, w / 2 + pitch]) {
    f.band(x, x + 2 * pitch, 0.055, 0.32, -1.64, slate, -1.98);
    f.band(x, x + 2 * pitch, 0.32, 0.376, -1.59, silver, -1.83);
  }
}

// Recess the sectional doors behind folded guides. Divide the vision
// strip into individual rubber-gasketed lights and fit a bottom seal.
export function loadingDoor({ band, panel }, l, r) {
  for (const x of [l, r - 0.11]) band(x, x + 0.11, 0.05, 4.21, -0.45, slate, -0.68);
  band(l, r, 0.048, 0.165, -0.55, tires, -0.68);
  band(l + 0.11, r - 0.11, 2.47, 2.86, -0.59, tires, -0.68);
  const dx = (r - l - 0.22) / 5;
  for (let i = 0; i < 5; i++) {
    const x = l + 0.11 + i * dx;
    panel(x + 0.054, x + dx - 0.054, 2.523, 2.807, windows[2], -0.573, silver);
  }
  for (const x of [l + 0.32, r - 0.32]) {
    for (let j = 1; j < 10; j++) {
      const y = 0.07 + j * 0.4;
      band(x - 0.047, x + 0.047, y - 0.064, y + 0.064, -0.555, cornice, -0.68);
    }
  }
}

// Under the studio's stone overhang, turn the sill and shadow line
// continuously around the corner. Fit the vents between the jambs.
function studioBase({ band, panel }, l, r, count, sill, depth, head) {
  band(l, r, sill - 0.087, sill, 0.173, slate);
  band(l, r, sill, sill + 0.036, 0.2, silver);
  band(l, r, 3.22, 3.33, 0.186, bronze);
  const pitch = (r - l) / count;
  for (let i = 0; i < count; i++) {
    const x = l + pitch * i;
    panel(x + 0.052, x + pitch - 0.052, 1.29, 1.336, silver, 0.074);
    if (i % 3 === 1) {
      panel(x + 0.14, x + pitch - 0.14, 0.49, sill - 0.134, recess, 0.039);
      for (const y of [0.52, 0.577, 0.634]) {
        band(x + 0.14, x + pitch - 0.14, y, y + 0.022, 0.08, cornice, 0.03);
      }
    }
    if (i % 2 === 0) band(x + 0.12, x + pitch - 0.12, head - 0.036, head, depth - 0.16, lintel, depth - 0.23);
  }
}

export function festivalCorner(mass, north, bank, doors, stair, turn) {
  const end = bank.length - 1.07;
  studioBase(bank, 23.18, bank.length, 12, 0.84, 1.52, 3.33);
  studioBase(north, 0, north.length, 11, 0.8, 0.87, 3.43);
  soffit(bank, 13.38, 20.86, 0.77, -1.21, 3.19, 7);
  doorPair(doors, doors.length / 2, doors.length / 6, 0.055, 2.53, 0.035);

  // Return the bronze jambs into the picture frame, with a bright
  // folded edge and separate pressure caps at the double mullions.
  for (const y of [4.48, 12.8]) bank.band(24.18, end + 0.07, y, y + 0.058, 1.56, bronze, 1.29);
  for (let i = 1; i < 5; i++) {
    const x = 24.25 + (end - 24.25) * i / 5;
    bank.band(x - 0.025, x + 0.025, 4.69, 12.65, 0.84, bronze, 0.79);
    for (let j = 1; j <= 3; j++) {
      const y = 4.51 + (12.83 - 4.51) * j / 4;
      bank.band(x - 0.126, x + 0.126, y - 0.044, y + 0.044, 0.87, silver, 0.62);
    }
  }
  for (const y of [6.03, 10.31]) {
    north.band(2.03, north.length - 2.02, y - 0.056, y + 0.025, 0.969, silver, 0.85);
    north.band(2.08, north.length - 2.07, y + 1.21, y + 1.25, 0.76, cornice, 0.12);
  }

  // Metal sun shelves wrap the glazed stair. Taper their
  // brackets back to the vertical rails below each projecting nose.
  for (const [f, bays] of [[stair, 3], [turn, 4]]) {
    for (let i = 2; i <= 7; i++) {
      const y = 0.48 + i * (14.89 - 0.48) / 7;
      f.band(0, f.length + (f === stair ? 0.68 : 0), y - 0.04, y + 0.038, 0.702, silver, 0.67);
      for (let j = 1; j < bays; j++) {
        const x = f.length * j / bays;
        const rib = d => f.rect(x - 0.043, x + 0.043, d, 0.11);
        mass.loft(rib(0.186), rib(0.621), y - 0.42, y - 0.09, slate, { soffit: true });
      }
    }
    f.band(0, f.length, 0.416, 0.513, 0.169, slate);
  }
}
