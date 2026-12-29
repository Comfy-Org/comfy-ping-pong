import { FRONTAGE, flagColors } from '../materials.js';
import { face, lights } from './StreetFront.js';

const { bronze, cornice, lintel, patina, precast, recess, silver, slate, tires } = FRONTAGE;

// The four short walks arrive off centre, especially beside the turn
// into the forecourt. Set the doors and trench grates out together.
export const shopAprons = [342.1, 349.3, 357.56, 364.19];

function display(mass, panes, f, l, r, seed) {
  const { band, point, rect } = f;
  const count = Math.max(1, Math.round((r - l) / 1.36));
  const screen = face(mass, point(l, 0.099), point(r, 0.099));
  lights(panes, screen, 0, r - l, 0.44, 3.2, count, tires, seed);
  lights(panes, screen, 0, r - l, 3.2, 3.72, count, slate, seed);
  band(l, r, 0, 0.44, 0.2, cornice);
  band(l, r, 0, 0.088, 0.216, recess);
  for (let j = 0; j < count; j++) {
    const a = l + j * (r - l) / count, b = l + (j + 1) * (r - l) / count;
    mass.loft(rect(a + 0.01, b - 0.01, 0.259, 0), rect(a + 0.01, b - 0.01, 0.226, 0),
      0.413, 0.481, precast, { cap: true, soffit: true });
    if (j) band(a - 0.031, a + 0.031, 0.48, 3.72, 0.206, slate, 0.123);
  }
  band(l, r, 3.164, 3.251, 0.224, silver, 0.121);
  band(l, r, 0.481, 0.529, 0.203, tires, 0.124);
}

// Paired leaves sit behind the display glass. Fold the dark frame
// back to the transom, keeping the stone sill below the jambs.
function shopDoors(mass, panes, f, mid, seed) {
  const { band, rect } = f;
  const l = mid - 1.04, r = mid + 1.04;
  lights(panes, f, l, r, 0.041, 2.48, 2, tires, seed);
  lights(panes, f, l, r, 2.48, 3.19, 2, bronze, seed);
  lights(panes, f, l, r, 3.19, 3.72, 2, slate, seed);
  for (const x of [l, r]) {
    band(x - 0.058, x + 0.058, 0, 3.72, 0.261, slate);
    band(x - 0.025, x + 0.025, 0, 3.72, 0.27, recess, 0.26);
  }
  band(l, r, 3.164, 3.251, 0.163, silver);
  band(l, r, 2.405, 2.534, 0.241, tires);
  band(mid - 0.038, mid + 0.038, 2.534, 3.72, 0.13, slate);
  for (const side of [-1, 1]) {
    const x = mid + side * 0.52, pull = mid + side * 0.16;
    band(x - 0.468, x + 0.468, 0.042, 0.247, 0.11, slate);
    band(x - 0.446, x + 0.446, 0.068, 0.199, 0.117, silver, 0.109);
    const stile = mid + side * 0.031;
    band(stile - 0.027, stile + 0.027, 0.044, 2.405, 0.131, tires);
    band(pull - 0.054, pull + 0.054, 0.881, 1.51, 0.107, bronze, 0.061);
    for (const y of [0.932, 1.413]) band(pull - 0.022, pull + 0.022, y, y + 0.038, 0.191, bronze, 0.106);
    band(pull - 0.019, pull + 0.019, 0.915, 1.469, 0.218, flagColors[4], 0.181);
    const sill = mid + side * 0.491;
    const tread = d => rect(sill - 0.487, sill + 0.487, d, 0);
    mass.loft(tread(0.42), tread(0.263), 0, 0.042, cornice, { cap: true });
    band(sill - 0.481, sill + 0.481, 0.042, 0.05, 0.244, silver, 0.11);
  }
}

// Keep the original pitch and projection. Turn the standing seams
// over the folded eave and line the underside with inset panels.
function copperHood(mass, { rect, band }, l, r) {
  mass.loft(rect(l, r, 1.75, 0), rect(l, r, 0.16, 0), 3.79, 4.74, patina, { soffit: true });
  band(l, r, 3.56, 3.8, 1.75, patina, 1.64);
  band(l, r, 3.546, 3.594, 1.784, slate, 1.618);
  band(l, r, 3.737, 3.788, 1.787, patina, 1.718);
  const pitch = (r - l - 0.056) / 10;
  for (let j = 0; j <= 10; j++) {
    const a = l + 0.028 + j * pitch;
    const rib = d => rect(a - 0.018, a + 0.018, d + 0.055, d - 0.008);
    mass.loft(rib(1.75), rib(0.16), 3.79, 4.74, patina, { cap: true });
    band(a - 0.018, a + 0.018, 3.595, 3.79, 1.786, patina, 1.743);
    if (j % 2) {
      const half = pitch - 0.012;
      band(a - half, a + half, 3.678, 3.79, 1.64, cornice, 0.182);
      if (j === 3 || j === 7) {
        band(a - 0.143, a + 0.143, 3.651, 3.678, 1.047, bronze, 0.761);
        band(a - 0.104, a + 0.104, 3.644, 3.651, 1.008, lintel, 0.8);
      }
    }
  }
}

export function marketShop(mass, panes, f, l, r, i) {
  // Project the centre of the walk onto the slightly skewed wall.
  const z = f.point(0)[1], mid = (shopAprons[i] - z) / (f.point(1)[1] - z);
  display(mass, panes, f, l, mid - 1.04, i);
  display(mass, panes, f, mid + 1.04, r, i + 1);
  shopDoors(mass, panes, f, mid, i);
  copperHood(mass, f, l, r);
}
