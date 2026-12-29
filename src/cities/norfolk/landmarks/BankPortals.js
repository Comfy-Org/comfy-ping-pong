import { FRONTAGE } from '../materials.js';

const { cornice, lintel, recess, silver, slate, tires, theatreBlock: amber, windows, roofs } = FRONTAGE;

// Centre a pair of metal doors in the existing glazing. Keep the rail
// and push plates on the same face as the underlying reflected panes.
export function exitPair({ band, panel }, centre, half, depth, head) {
  const l = centre - half, r = centre + half;
  band(l - 0.09, r + 0.09, 0, 0.047, depth + 0.14, cornice);
  band(l, r, head - 0.12, head, depth + 0.05, slate);
  for (const u of [l, centre, r]) {
    band(u - 0.052, u + 0.052, 0.045, head, depth, slate);
    panel(u - 0.026, u + 0.026, 0.06, head - 0.09, silver, depth + 0.011);
  }
  for (const s of [-1, 1]) {
    const x = centre + s * half / 2, handle = centre + s * 0.158;
    const a = x - half / 2 + 0.052, b = x + half / 2 - 0.052;
    band(a, b, 0.047, 0.23, depth - 0.012, silver);
    panel(a, b, 0.96, 1.043, slate, depth - 0.018);
    for (const y of [0.86, 1.46]) band(handle - 0.021, handle + 0.021, y, y + 0.052,
      depth + 0.065, slate, 0.052);
    band(handle - 0.024, handle + 0.024, 0.78, 1.6, depth + 0.099, silver, depth + 0.06);
    band(x - 0.18, x + 0.18, head - 0.098, head - 0.041, depth + 0.103, silver, depth + 0.05);
  }
}

// A folded fascia, separate underside trays and shielded lamps.
export function canopyTrim({ band }, centre, width, y, depth, back = 0) {
  const l = centre - width / 2, r = centre + width / 2;
  band(l, r, y - 0.038, y + 0.047, depth + 0.029, silver, depth - 0.08);
  for (let i = 0; i < 5; i++) {
    const x = l + (i + 0.5) * width / 5;
    band(x - width / 10 + 0.016, x + width / 10 - 0.016, y - 0.03, y,
      depth - 0.09, roofs[1], back);
    if (i % 2 === 0) continue;
    band(x - 0.2, x + 0.2, y - 0.089, y - 0.03, depth - 0.38, slate, depth - 0.62);
    band(x - 0.152, x + 0.152, y - 0.098, y - 0.089, depth - 0.427, lintel, depth - 0.573);
  }
}

// The tiled return sits above a dark rub rail. Set each course back
// into the jamb, leaving the painted lane clear all the way to the gate.
function driveLining({ band }, centre, half, depth, bank) {
  const inset = half - (bank ? 0.09 : 0.29);
  const start = bank ? 0.49 : 0.6, pitch = (depth - start) / 5;
  for (const sign of [-1, 1]) {
    const wall = centre + sign * inset;
    const trim = (a, b, low, high, projection, tone) => {
      const edge = wall - sign * projection;
      band(Math.min(wall, edge), Math.max(wall, edge), low, high, -a, tone, -b);
    };
    for (let i = 0; i < 5; i++) {
      const a = start + i * pitch, b = a + pitch;
      trim(a + 0.015, b - 0.015, 1.24, 2.04, 0.047, cornice);
      trim(a + 0.015, b - 0.015, 2.07, 2.87, 0.047, FRONTAGE.precast);
      trim(a + 0.09, a + 0.24, 0.71, 1.13, 0.136, slate);
      trim(a + 0.12, a + 0.21, 0.86, 1.03, 0.148, amber);
    }
    trim(start, depth, 0.79, 1.07, 0.103, tires);
    trim(start, depth, 1.07, 1.12, 0.112, silver);
    trim(start, depth, 2.9, 3.04, 0.076, silver);
  }
}

// Joint the approach slab on the door axis. Keep the wearing surface
// below the guide lines and end each run at the recessed drain frame.
function portalFloor({ band }, l, r, floor, depth) {
  const centre = (l + r) / 2;
  const pitch = (depth - 0.8) / 4;
  for (const [a, b] of [[l, centre], [centre, r]]) {
    for (let i = 0; i < 4; i++) {
      const start = 0.55 + i * pitch;
      band(a + 0.012, b - 0.012, floor, floor + 0.006, -start - 0.012,
        i % 2 ? roofs[3] : roofs[0], -start - pitch + 0.012);
    }
    band(a + 0.012, b - 0.012, floor, floor + 0.006, 0, cornice, -0.212);
  }
  // The two end rails pick up the removable castings. A dark break
  // at each bearing separates adjacent sections across the opening.
  band(l, r, floor, floor + 0.008, -0.212, tires, -0.55);
  for (const d of [0.212, 0.514]) band(l, r, floor + 0.008, floor + 0.016, -d, silver, -d - 0.036);
  const count = Math.round((r - l) / 1.1), span = (r - l) / count;
  for (let i = 0; i < count; i++) {
    const x = l + i * span;
    for (const u of [x + 0.011, x + span - 0.046]) {
      band(u, u + 0.035, floor + 0.008, floor + 0.016, -0.248, slate, -0.514);
    }
    for (let j = 1; j < 10; j++) {
      const u = x + j * span / 10;
      band(u - 0.022, u + 0.022, floor + 0.008, floor + 0.016, -0.261, roofs[1], -0.501);
    }
  }
}

// Bank has a narrow stone arch. The wider Freemason pair have a
// suspended beam. All equipment stays inside the cut in the plinth.
export function garagePortal(f, centre, half, depth, bank) {
  const { band, panel } = f;
  const clear = half - (bank ? 0.33 : 0.44), floor = bank ? 0.025 : 0.034;
  const l = centre - clear, r = centre + clear;
  const bar = bank ? 3.22 : 3.472, ceiling = bank ? 3.45 : 3.68;
  driveLining(f, centre, half, depth, bank);

  // Keep the hanging bar clear of the jambs. Two small eyes pick it
  // up from the beam, with contrasting bands near either end.
  band(l + 0.23, r - 0.23, bar, bar + 0.14, -0.91, amber, -1.047);
  for (const s of [-1, 1]) {
    const eye = centre + s * (clear - 0.65);
    band(eye - 0.023, eye + 0.023, bar + 0.14, ceiling, -0.948, silver, -0.996);
    if (!bank) band(eye - 0.045, eye + 0.045, 3.89, 4.45, -0.96, slate, -1.05);
    for (const offset of [-0.234, 0, 0.234]) {
      const a = eye + offset;
      band(a - 0.058, a + 0.058, bar - 0.008, bar + 0.148, -0.9, tires, -1.057);
    }
    const pier = centre + s * half, face = bank ? 0.08 : 0.16;
    for (let j = 1; j < 6; j++) {
      const y = j * 0.684;
      panel(pier - 0.319, pier + 0.319, y, y + 0.022, cornice, face + 0.014);
    }
    // Hooded wall lights in the stone course above eye level.
    band(pier - 0.117, pier + 0.117, 2.17, 2.64, face + 0.064, slate, face);
    band(pier - 0.082, pier + 0.082, 2.22, 2.56, face + 0.132, lintel, face + 0.064);
    band(pier - 0.128, pier + 0.128, 2.56, 2.648, face + 0.167, slate, face + 0.058);
    // Protective shoes on the inside edges. Reflectors face the
    // driveway, with no freestanding posts across the footway.
    const u = centre + s * (clear + 0.039);
    band(u - 0.071, u + 0.071, floor, 1.32, -0.085, slate, -0.83);
    for (const y of [0.91, 1.108]) band(u - 0.08, u + 0.08, y, y + 0.087, -0.076, amber, -0.849);
    const guide = centre + s * (clear - 0.287);
    band(guide - 0.048, guide + 0.048, floor, floor + 0.009, -0.683, lintel, -depth + 0.16);
  }

  portalFloor(f, l, r, floor, depth);
  for (const d of bank ? [1.52, 4.36, 7.15] : [2.7, 4.61, 6.53]) {
    const h = bank ? 3.51 : 3.95;
    band(centre - 1.24, centre + 1.24, h - 0.081, h, -d + 0.1, recess, -d - 0.1);
    band(centre - 1.15, centre + 1.15, h - 0.096, h - 0.081, -d + 0.06, lintel, -d - 0.06);
  }
  // Recess the lattice between folded guides. A lighter leading edge
  // picks out the drum cover and the weather seal at the threshold.
  const back = -depth + 0.138;
  for (const x of [l, r]) {
    band(x - 0.086, x + 0.086, floor, 3.24, back + 0.114, slate, back - 0.083);
    panel(x - 0.05, x + 0.05, floor, 3.24, silver, back + 0.125);
  }
  band(l, r, floor, 0.16, back + 0.073, slate, back - 0.044);
  band(l, r, 0.16, 0.216, back + 0.081, silver, back - 0.044);
  for (let i = 0; i <= 18; i++) {
    const x = l + i * (r - l) / 18;
    panel(x - 0.022, x + 0.022, floor, 3.3, recess, back, windows[1]);
  }
  for (let i = 1; i <= 10; i++) {
    panel(l, r, i * 0.302, i * 0.302 + 0.041, windows[2], back + 0.014, silver);
  }
  band(l, r, 3.24, 3.48, back + 0.34, slate, back - 0.025);
  band(l, r, 3.2, 3.265, back + 0.36, silver, back + 0.25);
}
