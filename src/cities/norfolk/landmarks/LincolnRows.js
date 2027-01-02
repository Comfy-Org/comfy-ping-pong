import { FRONTAGE as t } from '../materials.js';
import { brickFace } from './StreetFront.js';
import { bar } from './NorthTrim.js';
import { brickPanel } from './parts.js';

// Two mirrored doors under separate hoods per pair of flats. Share the
// spacing with the branches off the court walk, including the short row.
export function rowDoors(w, pairs = Math.round(w / 13.72)) {
  const pitch = w / pairs;
  return Array.from({ length: pairs }, (_, j) => (j + 0.5) * pitch);
}

// The court photographs show pale aluminium storm doors with two
// dark screens, a broad waist rail and a short solid kick plate.
// Mount the frame and latch behind the face of each brick opening.
function leaf(glass, { band, panel, point }, x, y, out, side) {
  const pull = x + side * 0.388;
  panel(x - 0.495, x + 0.495, y + 0.058, y + 2.34, t.paint[0], out + 0.019);
  for (const [bottom, top] of [[0.224, 0.943], [1.074, 2.231]]) {
    panel(x - 0.409, x + 0.409, y + bottom, y + top, t.slate, out + 0.033);
    panel(x - 0.374, x + 0.374, y + bottom + 0.035, y + top - 0.035, t.tires, out + 0.043, t.recess);
  }
  // The upper storm sash catches the sky. Keep the lower insect
  // screen dark and the two sliding channels inside the outer frame.
  glass.panel(point(x - 0.361), point(x + 0.361), y + 1.124, y + 2.18, t.windows[2], out + 0.054, t.sky);
  panel(x - 0.367, x + 0.367, y + 1.615, y + 1.66, t.paint[0], out + 0.068);
  for (const s of [-1, 1]) {
    const rail = x + s * 0.408;
    band(rail - 0.022, rail + 0.022, y + 0.218, y + 2.236, out + 0.079, t.silver, out + 0.019);
    const u = x + s * 0.506;
    panel(u - 0.029, u + 0.029, y + 0.048, y + 2.35, t.lintel, out + 0.077);
  }
  band(x - 0.54, x + 0.54, y + 2.31, y + 2.368, out + 0.101, t.lintel, out - 0.06);
  band(x - 0.503, x + 0.503, y + 0.048, y + 0.095, out + 0.106, t.silver, out - 0.04);
  band(pull - 0.034, pull + 0.034, y + 0.921, y + 1.134, out + 0.074, t.bronze, out);
  const handle = pull - side * 0.046;
  band(handle - 0.073, handle + 0.073, y + 1.001, y + 1.047, out + 0.121, t.shop, out + 0.068);
}

// The white paired sashes stand back from a soldier course. Carry
// the split between the two frames down onto the projecting sill.
function muntins({ panel, band }, x, y, w, h) {
  for (const u of [x - w / 2, x, x + w / 2]) {
    panel(u - 0.037, u + 0.037, y, y + h, t.paint[0], 0.144);
  }
  band(x - w / 2 - 0.05, x + w / 2 + 0.05, y + h - 0.064, y + h, 0.156, t.lintel, 0.054);
  panel(x - 0.012, x + 0.012, y - 0.103, y, t.stone, 0.191);
  for (const u of [x - w / 4, x + w / 4]) panel(u - 0.022, u + 0.022, y, y + h, t.lintel, 0.129);
}

// Pick up the actual tread stations, including on the shortened Olney
// row. The outer steel channel sits just beyond the cast tread ends
// and dies into the fascia of the landing, inside the stair setback.
export function lincolnFlight(mass, f, at, rise, landing, edge) {
  const { band, rect } = f;
  const foot = at(0), toe = at(16), pitch = at(1) - foot;
  const span = (a, b) => [Math.min(a, b), Math.max(a, b)];
  const channel = u => rect(...span(u - pitch * 0.16, u + pitch * 0.82), 1.28, 1.216);
  mass.loft(channel(foot), channel(toe), 0.056, landing - 0.17, t.slate, { cap: true, soffit: true });
  band(...span(foot - pitch * 0.27, at(1)), 0, 0.075, 1.306, t.tires, 0.046);
  for (let i = 0; i < 16; i++) {
    const u = at(i), y = (i + 1) * rise;
    band(...span(u - 0.028 * Math.sign(pitch), u), y - 0.044, y, 1.264, t.lintel, 0.038);
  }

  // Tie the pickets together at the foot and turn the lower rail
  // around the landing. Anchor the post shoes to the treads.
  bar(mass, f, foot, rise + 0.14, toe, landing + 0.14, 0.046, 1.205, t.slate);
  band(...span(toe, edge), landing + 0.117, landing + 0.163, 1.205, t.slate, 1.159);
  band(edge - 0.023, edge + 0.023, landing + 0.117, landing + 0.163, 1.17, t.slate, 0.044);
  for (const [u, y] of [[foot, rise], [at(8), 9 * rise], [toe, landing], [edge, landing]]) {
    band(u - 0.044, u + 0.044, y, y + 1.044, 1.224, t.slate, 1.136);
    band(u - 0.072, u + 0.072, y, y + 0.072, 1.252, t.tires, 1.108);
    band(u - 0.056, u + 0.056, y + 1.044, y + 1.08, 1.236, t.slate, 1.124);
  }

  // Keep the full lower walk between the brick cheeks. A recessed
  // light sits behind the drip edge of the upper slab.
  const x = (toe + edge) / 2;
  for (const u of [toe, edge]) {
    band(u - 0.133, u + 0.133, 0, 0.198, 1.222, t.masonry[2], 1.15);
    band(u - 0.158, u + 0.158, landing - 0.282, landing - 0.17, 1.237, t.precast);
  }
  band(x - 1.076, x + 1.076, landing - 0.096, landing - 0.012, 1.342, t.lintel, 1.265);
  band(x - 0.203, x + 0.203, landing - 0.219, landing - 0.17, 0.753, t.slate, 0.415);
  band(x - 0.157, x + 0.157, landing - 0.235, landing - 0.219, 0.705, t.shop, 0.463);
}

// Trim the stacked entries in the same frame as the cast landing
// and open steel flight. Leave the lower stair-side wall unglazed.
export function stairGable(mass, f, direction, glass, lincoln) {
  const { length: w, band, panel } = f;
  const x = w / 2;
  // Fold the drip edge down over the bargeboards and return the
  // eave trim above the two corner windows.
  for (const s of [-1, 1]) {
    const tip = x + s * (x + 0.36);
    bar(mass, f, tip, 5.824, x, 6.889, 0.076, 0.412, t.cornice);
    const centre = tip - s * 0.405;
    band(centre - 0.405, centre + 0.405, 5.722, 5.82, 0.386, t.precast);
    const u = x + s * 0.809;
    const arm = d => f.rect(u - 0.034, u + 0.034, d, d - 0.103);
    mass.loft(arm(0.143), arm(1.1), 5.089, 5.44, t.bronze);
    // Fold the two hip caps up to the flashing below the attic vent.
    const seam = (r, d) => f.rect(x + s * r - 0.029, x + s * r + 0.029, d + 0.036, d - 0.043);
    mass.loft(seam(1.11, 1.35), seam(0.28, 0.18), 5.56, 6.078, t.tires, { cap: true });
    band(u - 0.074, u + 0.074, 5.026, 5.238, 0.109, t.slate, 0.016);
    const rim = x + s * 1.11;
    band(rim - 0.03, rim + 0.03, 5.49, 5.564, 1.311, t.precast, 0.048);
  }
  band(x - 0.34, x + 0.34, 6.052, 6.119, 0.209, t.bronze);
  band(x - 0.173, x + 0.173, 5.392, 5.43, 0.84, t.slate, 0.56);
  band(x - 0.134, x + 0.134, 5.381, 5.392, 0.801, t.shop, 0.599);
  band(x - 1.115, x + 1.115, 5.49, 5.564, 1.373, t.precast, 1.311);
  for (const y of [0, 2.94]) {
    leaf(glass, f, x, y, -0.26, direction);
    band(x - 0.716, x + 0.716, y + 2.371, y + 2.445, 0.072, t.precast, -0.304);
    const lamp = x + direction * 0.63;
    band(lamp - 0.064, lamp + 0.064, y + 1.74, y + 2.13, -0.19, t.bronze, -0.4);
    panel(lamp - 0.046, lamp + 0.046, y + 1.8, y + 2.07, t.shop, -0.179);
  }
  // The shallow avenue pitch only clears two louvers above the hood.
  band(x - 0.46, x + 0.46, 6.18, 6.55, 0.107, t.lintel);
  panel(x - 0.38, x + 0.38, 6.25, 6.48, t.recess, 0.116);
  for (let j = 0; j < 2; j++) {
    const y = 6.26 + 0.12 * j;
    band(x - 0.374, x + 0.374, y, y + 0.059, 0.16, t.precast, 0.109);
  }
  if (lincoln) return; // The recessed court sashes include their own trim.
  for (const s of [-1, 1]) {
    const d = x + s * (x + 0.71) / 2;
    muntins(f, d, 4.1, 1.96, 1.22);
    if (s === direction) muntins(f, d, 1.06, 1.96, 1.25);
    band(d - 1.04, d + 1.04, 5.32, 5.49, 0.16, t.masonry[0]);
  }
}

// Folded seams follow the hips of the existing metal hoods, above
// the recessed doors. No post or plinth projects onto the paths.
function porchHood(mass, { rect, band }, x) {
  const seam = (u, d) => rect(x + u - 0.022, x + u + 0.022, d + 0.054, d - 0.036);
  for (const i of [-2, -1, 0, 1, 2]) {
    const u = i * 0.581;
    mass.loft(seam(u, 1.41), seam(Math.max(-0.39, Math.min(0.39, u)), 0.12),
      2.77, 3.458, t.tires, { cap: true });
  }
  band(x - 0.44, x + 0.44, 3.43, 3.514, 0.179, t.bronze);
  for (const s of [-1, 1]) {
    const u = x + s * 1.177;
    band(u - 0.027, u + 0.027, 2.68, 2.74, 1.416, t.lintel, 0.045);
  }
  band(x - 0.148, x + 0.148, 2.564, 2.614, 0.781, t.shop, 0.519);
}

// The gutter sits outboard of the fascia. Return each drop under
// the eaves and kick the foot out over a short concrete splash pad.
function rainwater(mass, { length: w, band, rect }, count) {
  band(-0.32, w + 0.32, 5.79, 5.91, 0.64, t.bronze, 0.44);
  band(-0.32, w + 0.32, 5.91, 5.95, 0.66, t.cornice, 0.6);
  for (let j = 0; j <= count; j++) {
    const a = Math.max(0.19, Math.min(j * w / count, w - 0.19));
    const elbow = d => rect(a - 0.052, a + 0.052, d, d - 0.121);
    band(a - 0.052, a + 0.052, 0.21, 5.61, 0.194, t.bronze, 0.073);
    mass.loft(elbow(0.194), elbow(0.61), 5.61, 5.81, t.bronze);
    mass.loft(elbow(0.46), elbow(0.194), 0.109, 0.21, t.bronze);
    band(a - 0.16, a + 0.16, 0, 0.063, 0.76, t.precast);
    for (const y of [0.52, 2.93, 5.51]) band(a - 0.072, a + 0.072, y, y + 0.064, 0.209, t.cornice);
  }
}

// Narrow window units sit on steel angles below the raised sash.
// The sleeve returns are visible from the paired door approaches.
function windowUnit(mass, { band, panel, rect }, x, back = 0) {
  band(x - 0.36, x + 0.36, 4.07, 4.54, 0.51, t.paint[0], back);
  band(x - 0.409, x + 0.409, 4.54, 4.609, 0.177, t.lintel, back);
  panel(x - 0.319, x + 0.319, 4.11, 4.49, t.recess, 0.522);
  for (let k = 0; k < 5; k++) {
    const y = 4.13 + k * 0.074;
    panel(x - 0.32, x + 0.32, y, y + 0.03, t.silver, 0.531);
  }
  for (const s of [-1, 1]) {
    const a = x + s * 0.269;
    const angle = d => rect(a - 0.024, a + 0.024, d, d - 0.061);
    mass.loft(angle(0.066), angle(0.488), 3.704, 4.032, t.slate);
    band(a - 0.031, a + 0.031, 4.018, 4.07, 0.524, t.slate);
    const side = x + s * 0.36;
    for (const d of [0.26, 0.338, 0.416]) {
      band(side - 0.013, side + 0.013, 4.14, 4.448, d, t.roofs[1], d - 0.044);
    }
  }
}

// Paired metal covers and surface conduit on the brick between the
// hoods, as in the north-facing court photographs (Aspire, p. 22).
function serviceBox({ band, panel }, x) {
  band(x - 0.034, x + 0.034, 0.16, 5.81, 0.214, t.bronze, 0.12);
  for (const y of [0.66, 2.13, 3.48, 5.29]) {
    band(x - 0.079, x + 0.079, y, y + 0.057, 0.228, t.silver, 0.137);
  }
  band(x - 0.277, x + 0.277, 1.19, 1.84, 0.33, t.roofs[1], 0.098);
  for (const u of [x - 0.133, x + 0.133]) {
    panel(u - 0.122, u + 0.122, 1.219, 1.814, t.silver, 0.345);
    panel(u - 0.018, u + 0.018, 1.27, 1.343, t.slate, 0.357);
    band(u - 0.022, u + 0.022, 1.89, 2.54, 0.147, t.silver, 0.081);
    band(u - 0.073, u + 0.073, 2.49, 2.658, 0.168, t.roofs[1]);
  }
  band(x - 0.303, x + 0.303, 1.84, 1.89, 0.38, t.slate);
}

// The Lincoln walks already have brick borders. Flare only the
// landing under the hood and taper it down to the existing flags.
function lincolnPorch(mass, { point, rect, band, panel }, door, light) {
  // Continue the one-eighth brick margins of avenuePaving around
  // the two clipped corners. Keep both returns below the sill.
  const walk = 1.35 / 2, border = walk / 4;
  const side = (s, inset) => [
    point(door + s * (walk - inset), 1.45),
    point(door + s * (1.04 - inset), 1.085),
    point(door + s * (1.04 - inset), 0.1),
  ];
  const pad = [...side(-1, border).reverse(), ...side(1, border)];
  mass.loft(pad, pad, 0, 0.026, t.precast, { cap: true });
  for (const s of [-1, 1]) {
    const outside = side(s, 0), inside = side(s, border);
    for (const i of [0, 1]) {
      const edge = [outside[i], outside[i + 1], inside[i + 1], inside[i]];
      if (s < 0) edge.reverse();
      mass.loft(edge, edge, 0, 0.031, t.masonry[2], { cap: true });
    }
  }
  band(door - 0.76, door + 0.76, 0, 0.035, 0.1, t.cornice);
  band(light - 0.42, light + 0.42, 0.33, 0.58, 0.081, t.recess);
  for (const y of [0.37, 0.46]) panel(light - 0.41, light + 0.41, y, y + 0.03, t.cornice, 0.09);
  band(door - 1.21, door + 1.21, 2.68, 2.74, 1.44, t.lintel, 1.36);
  // Fit each bracket to the brick pier between door and window.
  // Even on Olney the jamb spans 0.76 to 0.965 from the door axis.
  for (const d of [door - 0.86, door + 0.86]) {
    const arm = z => rect(d - 0.041, d + 0.041, z, z - 0.128);
    mass.loft(arm(0.135), arm(1.16), 2.18, 2.63, t.bronze);
  }
}

// The Young Terrace frontage in the Aspire study (p. 22) has pale
// screen doors under individual dark hoods. Keep both the jambs and
// the kick plate inside the opening, including at the deeper end porch.
function courtEntry(mass, f, x, depth, side, { wall = 0, glass = mass } = {}) {
  const { band, panel, rect } = f;
  leaf(glass, f, x, 0, 0.084 - depth, side);
  const lamp = x + side * 0.98;
  band(lamp - 0.074, lamp + 0.074, 1.84, 2.14, wall + 0.132, t.bronze, wall);
  panel(lamp - 0.054, lamp + 0.054, 1.9, 2.09, t.shop, wall + 0.145);
  band(x - 1.18, x + 1.18, 2.61, 2.77, 1.41, t.bronze);
  mass.loft(rect(x - 1.18, x + 1.18, 1.41, 0), rect(x - 0.39, x + 0.39, 0.12, 0),
    2.77, 3.45, t.slate, { cap: true });
  porchHood(mass, f, x);
}

// The porch pad and the two smaller concrete pours stop at the
// near edge of the 1.35 m court walk. Leave its surface uninterrupted.
function courtPath(mass, { rect }, door) {
  const flag = (half, a, b) => {
    const rim = cut => rect(door - half + cut, door + half - cut, b - cut, a + cut);
    mass.loft(rim(0.004), rim(0.018), 0, 0.014, t.precast, { cap: true });
  };
  flag(1.12, 0, 1.52);
  flag(0.675, 1.52, 2.72);
  flag(0.675, 2.72, 4.6 - 0.675);
}

// In the Lincoln courts the paired six-over-six frames sit back in
// the brickwork. The bottom sash slides behind the top one. Leave
// room for the sleeve where a unit occupies the lower opening.
function courtWindow({ panel, band }, x, sill, w, h, light, unit = 0) {
  const a = x - w / 2, b = x + w / 2, head = sill + h, mid = sill + h / 2;
  const paired = w > 1.2;
  panel(a, b, sill, head, t.paint[0], -0.154);
  const frames = paired ? [[a, x, -1], [x, b, 1]] : [[a, b, 0]];
  for (const [left, right, side] of frames) {
    const l = left + 0.054, r = right - 0.054;
    const sash = (y, top, out, tint, reflection) => {
      panel(l, r, y, top, tint, out, reflection);
      for (const k of [1, 2]) {
        const u = l + (r - l) * k / 3;
        panel(u - 0.012, u + 0.012, y, top, t.paint[0], out + 0.012);
      }
      const rail = (y + top) / 2;
      panel(l, r, rail - 0.013, rail + 0.013, t.paint[0], out + 0.014);
    };
    if (unit && side === unit) band(l, r, sill, mid - 0.034, -0.096, t.silver, -0.16);
    else sash(sill + 0.064, mid - 0.034, -0.139, t.recess, t.windows[2]);
    sash(mid + 0.034, head - 0.064, -0.114, t.windows[2], light);
  }
  band(a, b, mid - 0.034, mid + 0.034, -0.084, t.lintel, -0.156);
  if (paired) band(x - 0.045, x + 0.045, sill, head, -0.058, t.paint[0], -0.16);
  band(a - 0.055, b + 0.055, sill - 0.092, sill + 0.012, 0.105, t.cornice, -0.16);
  band(a, b, head - 0.058, head, -0.048, t.lintel, -0.16);
  return { l: a, r: b, sill, head };
}

// On the two Lincoln rows the paired court sashes turn the corner
// beside the stair. Keep solid brick behind the ascending flight.
export function lincolnFlank(f, { bricks, tone, outline, eaves }, a, b, lower) {
  const { length: w, point, band, panel } = f;
  const x = (a + b) / 2, l = x - 0.98, r = x + 0.98, back = -0.21;
  outline.push(point(l), point(l, back), point(r, back), point(r));
  const bond = (u, v, low, high) => brickFace(bricks, point(u), point(v), high, tone, low,
    { offset: w - v, rise: low });
  // Lap the face onto the returns, which stand one brick skin
  // clear of the backing wall on both sides of the opening.
  const skin = 0.017;
  bond(a, l + skin, 0, eaves);
  bond(r - skin, b, 0, eaves);
  let base = 0;
  const fill = high => {
    band(l, r, base, high, 0, tone, back);
    bond(l + skin, r - skin, base, high);
  };
  const pair = (sill, head, tint) => {
    fill(sill - 0.092);
    courtWindow(f, x, sill, r - l, head - sill, tint);
    brickFace(bricks, point(l, skin), point(l, back), head, tone, sill, { rise: sill });
    brickFace(bricks, point(r, back), point(r, skin), head, tone, sill, { rise: sill });
    for (const u of [l + 0.032, r - 0.032]) {
      band(u - 0.032, u + 0.032, sill + 0.012, head, -0.063, t.paint[0], back);
    }
    // Sample half a brick length across the head so the staggered
    // mortar joints never split an upright brick in two.
    band(l - 0.08, r + 0.08, head, head + 0.2, 0.049, tone, back);
    const soldiers = brickPanel(0.1, r - l + 0.16, t.masonry[0], { offset: 0.005 });
    soldiers.scale(2, 1, 1).rotateZ(Math.PI / 2);
    const [u, v] = point(l), [p, q] = point(r);
    const [cx, cz] = point(x, 0.066);
    bricks.add(soldiers, cx, head + 0.1, cz, Math.atan2(q - v, u - p));
    panel(x - 0.009, x + 0.009, sill - 0.092, sill + 0.012, t.stone, 0.109);
    band(l - 0.04, r + 0.04, sill - 0.113, sill - 0.092, 0.084, t.stone, 0.023);
    base = head + 0.2;
  };
  if (lower) pair(1.06, 2.31, t.sky);
  pair(4.1, 5.32, t.windows[3]);
  fill(eaves);
}

// Pull the backing wall inside the end returns and lay continuous
// courses around the actual openings. Use wall coordinates for the
// bond so the mortar beds line up across the piers and spandrels.
function courtMasonry({ point, length: w, band }, { bricks, tone, outline, eaves, corner }, lower, upper, depth) {
  outline.push(point(corner), point(corner, -depth), point(w - corner, -depth), point(w - corner));
  const lay = (l, r, bottom, top) => {
    band(Math.max(l, corner), Math.min(r, w - corner), bottom, top, 0, tone, -depth);
    brickFace(bricks, point(l), point(r), top, tone, bottom, { offset: l, rise: bottom });
  };
  const storey = (openings, bottom, top) => {
    let start = 0, plinth = 0;
    for (const { l, r, sill, head } of openings.sort((a, b) => a.l - b.l)) {
      lay(start, l, bottom, top);
      if (sill > bottom) lay(l, r, bottom, sill);
      if (head < top) lay(l, r, head, top);
      if (sill > 0) band(l, r, sill, head, -0.17, t.recess, -depth);
      else {
        band(plinth, l, 0, 0.29, 0.1, t.masonry[2]);
        plinth = r;
        band(l, r, 0, 0.035, 0, t.cornice, -depth);
        for (const [a, b] of [[point(l), point(l, -depth)], [point(r, -depth), point(r)]]) {
          brickFace(bricks, a, b, head, tone, 0, { offset: 0 });
        }
      }
      start = r;
    }
    lay(start, w, bottom, top);
    if (bottom === 0) band(plinth, w, 0, 0.29, 0.1, t.masonry[2]);
  };
  storey(lower, 0, 2.61);
  storey(upper, 2.61, eaves);
}

// Young Terrace in the Aspire neighbourhood photographs (p. 22).
// Keep the paired covers between the doors and the occasional window
// unit in one half of the upstairs sash, above the hip of the hood.
export function courtTrim(mass, f, pairs, seed, wall) {
  const half = f.length / pairs.length / 2;
  const lower = [], upper = [], depth = 0.42;
  rainwater(mass, f, pairs.length);
  for (const [j, x] of pairs.entries()) {
    serviceBox(f, x);
    f.band(x - 0.055, x + 0.055, 0.29, wall.panelHalf ? 3.74 : wall.eaves - 0.21, 0.087, t.masonry[2]);
    for (const s of [-1, 1]) {
      const door = x + s * half * 0.36;
      const upperCentre = wall.panelHalf ? x + s * (wall.panelHalf + 0.89) : door;
      const light = x + s * half * 0.72;
      const unit = (j * 2 + seed + s) % 3 === 0;
      if (wall.lincoln) lincolnPorch(mass, f, door, light);
      else courtPath(mass, f, door);
      const tint = (j + seed) % 3 ? t.sky : t.windows[3];
      lower.push({ l: door - 0.76, r: door + 0.76, sill: 0, head: 2.61 });
      lower.push(courtWindow(f, light, 0.91, wall.lincoln?.lowerWidth ?? 1.91, 1.43, tint));
      upper.push(courtWindow(f, upperCentre, 3.96, 1.78, 1.57, tint, unit ? s : 0));
      if (wall.panelHalf) upper.push(courtWindow(f, x + s * half * 0.82, 4.08, 0.87, 1.45, t.windows[1]));
      f.panel(door - 0.76, door + 0.76, 0.035, 2.61, t.recess, 0.02 - depth);
      f.panel(door - 0.61, door + 0.61, 0.035, 2.43, t.lintel, 0.05 - depth);
      courtEntry(mass, f, door, depth, -s, { glass: wall.glass });
      if (unit) windowUnit(mass, f, upperCentre + s * 0.445, -0.16);
    }
  }
  courtMasonry(f, wall, lower, upper, depth);
}

// The gable walk is particularly tight on Lincoln. Recess the light
// and the door in the porch and keep the canopy above the footway.
export function courtGable(mass, f, depth, bay) {
  const { length, band, panel } = f;
  const x = length / 2;
  courtEntry(mass, f, x, depth, 1, { wall: -depth });
  band(x - 0.61, x + 0.61, 0, 2.43, 0.051 - depth, t.lintel, -depth);
  band(x - 1.48, x + 1.48, 2.49, 2.61, 0.071, t.cornice, -depth);
  for (const s of [-1, 1]) {
    const mid = x + s * (x + bay) / 2;
    for (const y of [1.14, 4.11]) muntins(f, mid, y, 1.85, 1.21);
    const tip = x + s * (x + 0.38);
    bar(mass, f, tip, 5.82, x, 6.9, 0.074, 0.407, t.cornice);
    // Box the open eave at the corner. The pale return stops at the
    // outside of the brickwork, beneath the dark projecting rake.
    const edge = x + s * (x - 0.02);
    band(Math.min(tip, edge), Math.max(tip, edge), 5.72, 5.84, 0.365, t.lintel, -0.35);
    band(tip - 0.065, tip + 0.065, 5.76, 5.94, 0.405, t.bronze, -0.34);
  }
  // Shallow metal service cover with a vertical feed under the rake.
  band(x - 0.034, x + 0.034, 4.31, 6.01, 0.104, t.bronze);
  band(x - 0.258, x + 0.258, 3.68, 4.39, 0.175, t.roofs[1]);
  panel(x - 0.228, x + 0.228, 3.71, 4.36, t.silver, 0.183);
  band(x - 0.28, x + 0.28, 4.39, 4.43, 0.208, t.slate);
  band(x - 0.48, x + 0.48, 6.01, 6.55, 0.099, t.lintel);
  panel(x - 0.412, x + 0.412, 6.07, 6.49, t.recess, 0.11);
  for (let j = 0; j < 4; j++) {
    const y = 6.08 + j * 0.107;
    band(x - 0.407, x + 0.407, y, y + 0.052, 0.154, t.precast, 0.103);
  }
}
