import { FRONTAGE as t, leafTints } from '../materials.js';
import { brickFace, face, lights } from './StreetFront.js';

// Open metal guards. Only the posts and rails need solid returns.
// Align the pickets between posts, even on the shorter court balconies.
export function guard({ band, panel }, l, r, base, top, depth, bays, tone) {
  const span = (r - l) / bays, n = Math.ceil(span / 0.135);
  band(l, r, top - 0.068, top, depth + 0.04, tone, depth - 0.04);
  band(l, r, base + 0.065, base + 0.11, depth + 0.026, tone, depth - 0.026);
  for (let j = 0; j <= bays; j++) {
    const u = l + span * j;
    band(u - 0.028, u + 0.028, base, top - 0.05, depth + 0.031, tone, depth - 0.031);
    if (j === bays) break;
    for (let k = 1; k < n; k++) {
      const x = u + span * k / n;
      panel(x - 0.014, x + 0.014, base + 0.11, top - 0.068, tone, depth + 0.014);
    }
  }
}

// The two flights face the street with a low cheek at the foot.
// Match the rake of the steel rails to the tread noses and turn
// the inner rail back along the end of the landing.
function stair(mass, f, x, depth, run, rise) {
  const { band, rect } = f;
  for (let j = 0; j < 4; j++) {
    const d = depth + j * run, h = (4 - j) * rise;
    band(x - 0.66, x + 0.66, 0, h, d + run, t.cornice, d);
    band(x - 0.66, x + 0.66, h - 0.034, h, d + run + 0.02, t.precast, d + run);
  }
  for (const s of [-1, 1]) {
    const u = x + s * 0.61;
    const post = (d, y, h) => band(u - 0.026, u + 0.026, y, h, d + 0.026, t.tires, d - 0.026);
    const cut = d => rect(u - 0.027, u + 0.027, d + 0.063, d - 0.063);
    const top = 5 * rise + 0.93;
    // The top posts belong to the guards on the landing.
    post(depth + 3.8 * run, rise, top - 3.8 * rise);
    mass.loft(cut(depth + 3.97 * run), cut(depth), top - 3.97 * rise, top, t.tires,
      { cap: true, soffit: true });
    band(u - 0.028, u + 0.028, top - 0.053, top, depth + 0.022, t.tires, depth - 0.26);
    const cheek = x + s * 0.728;
    band(cheek - 0.068, cheek + 0.068, 0, 0.35, depth + 4 * run, t.precast, depth);
    band(cheek - 0.08, cheek + 0.08, 0.35, 0.41, depth + 4 * run + 0.012, t.lintel, depth);
  }
}

// Narrow planted boxes in front of the solid parts of the plinth.
// Keep the sprays and the coping inside the ends of the stair cheeks.
function grassBox(mass, { band, point }, a, b, depth, run) {
  const d = depth + run * 2;
  band(a, b, 0, 0.29, d + 0.31, t.precast, d - 0.31);
  band(a + 0.082, b - 0.082, 0.29, 0.304, d + 0.23, t.bronze, d - 0.23);
  for (let i = 0; i < 9; i++) {
    const x = a + (b - a) * (i + 0.5) / 9;
    const z = d + 0.101 * Math.sin(i * 7);
    for (let j = -2; j <= 2; j++) {
      const u = x + j * 0.066, v = z + 0.09 * Math.cos(i * 5 + j);
      const tip = 0.68 + 0.096 * Math.sin(i + j * 3) - Math.abs(j) * 0.062;
      mass.loft([point(x - 0.049, z), point(x + 0.049, z)],
        [point(u - 0.011, v), point(u + 0.011, v)], 0.301, tip, leafTints[(i + j + 2) % 5]);
    }
  }
}

// The Grace exterior has deep, dark openings behind a charcoal brick
// base. Mirror the door and stair together, keeping the planting at
// the opposite end. Shorter treads fit the narrower side street.
export function terrace(mass, glass, bricks, f, a, b, podium, first, narrow) {
  const { point, band, panel } = f;
  const depth = narrow ? 1.25 : 1.49, run = narrow ? 0.25 : 0.284;
  const rise = 0.172, floor = rise * 5, head = podium - 0.39;
  const l = a + 0.08, r = b - 0.08, x = first ? l + 1 : r - 1;
  const brick = (left, right, d, base, top) =>
    brickFace(bricks, point(left, d), point(right, d), top, t.paint[2], base, { offset: left, rise: base });

  band(l, r, 0, 0.33, depth, t.cornice);
  band(l, r, 0.33, floor, depth, t.tires);
  brick(l, r, depth, 0.33, floor);
  band(l, r, floor - 0.064, floor, depth + 0.032, t.precast, depth - 0.06);
  // A masonry return closes the knee wall between adjoining porches.
  if (first) {
    band(b - 0.097, b + 0.097, 0, floor + 0.87, depth, t.paint[2]);
    band(b - 0.149, b + 0.149, floor + 0.87, floor + 0.93, depth + 0.026, t.slate);
  }
  const start = first ? x + 0.61 : l + 0.063, end = first ? r - 0.063 : x - 0.61;
  guard(f, start, end, floor, floor + 0.93, depth - 0.05, 2, t.tires);
  const outside = x + (first ? -0.61 : 0.61);
  const side = face(mass, point(outside, 0.42), point(outside, depth - 0.05));
  guard(side, 0, side.length, floor, floor + 0.93, 0, 1, t.tires);
  stair(mass, f, x, depth, run, rise);
  grassBox(mass, f, start + 0.25, end - 0.25, depth, run);

  // A single glazed leaf beside three fixed lights, with the head
  // and the short transom continuing across the whole opening.
  const left = l + 0.456, right = r - 0.456;
  const split = first ? x + 0.544 : x - 0.544;
  lights(glass, f, x - 0.544, x + 0.544, floor, head, 1, t.tires);
  lights(glass, f, first ? split : left, first ? right : split, floor + 0.13, head, 3, t.tires, 1);
  band(left, right, floor + 2.07, floor + 2.15, 0.125, t.tires);
  panel(x - 0.54, x + 0.54, floor, floor + 0.19, t.slate, 0.109);
  const pull = split + (first ? -0.116 : 0.116);
  band(pull - 0.023, pull + 0.023, floor + 0.84, floor + 1.36, 0.164, t.silver, 0.062);
  for (const u of [l, right]) {
    band(u, u + 0.456, floor, head, 0.42, t.tires);
    brick(u, u + 0.456, 0.42, floor, head);
    band(u + 0.176, u + 0.28, floor + 1.42, floor + 1.99, 0.502, t.tires, 0.42);
    panel(u + 0.201, u + 0.255, floor + 1.48, floor + 1.93, t.shop, 0.514);
  }
  band(l, r, head, podium - 0.22, 1.29, t.tires);
  brick(l, r, 1.29, head, podium - 0.22);
  band(x - 0.1, x + 0.1, head - 0.025, head, 0.93, t.lintel, 0.73);
}
