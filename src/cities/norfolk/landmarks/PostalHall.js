import { FRONTAGE as t } from '../materials.js';
import { roofSheets } from './parts.js';
import { around, brickFace, face, lights } from './StreetFront.js';

// Keep the two landings on the surveyed approach. A narrow light
// at either end closes the colonnade against the solid brick wings.
export function postalBays(length) {
  const pitch = (length - 14) / 8;
  const start = 3, left = 0.34, right = start + 6.5 * pitch;
  const post = i => i < 0 ? left : i === 7 ? right : start + i * pitch;
  return { pitch, centre: post(5), start, left, right, post, inset: 0.38, projection: 1.54 };
}

// Splay the sidelights from the white posts back to the aluminium
// door frames. Both pairs meet the existing walk at a flush apron.
function postalEntry(mass, glass, f, x, pane) {
  const { point, band, panel } = f;
  const jamb = side => point(x + side * pane, -0.84);
  const pair = face(mass, jamb(-1), jamb(1));
  const rail = 1.04, head = 2.37;
  pair.band(0, pair.length, 0.018, 0.04, 0.245, t.silver);
  lights(glass, pair, 0, 2 * pane, 0.17, 2.41, 2, t.tires);
  pair.band(0, 2 * pane, 2.41, 2.74, 0.143, t.slate);
  pair.band(0, 2 * pane, head, head + 0.08, 0.185, t.silver);
  band(x - 2 * pane, x + 2 * pane, 2.68, 2.76, 0.16, t.silver, -0.89);
  band(x - 0.62, x + 0.62, 2.63, 2.68, -0.21, t.lintel, -0.42);

  for (const s of [-1, 1]) {
    const l = s < 0 ? 0 : pane, r = l + pane;
    pair.panel(l + 0.065, r - 0.065, 2.49, 2.69, t.lancet, 0.157, t.windows[1]);
    pair.band(l + 0.01, r - 0.01, 0.04, 0.33, 0.134, t.silver);
    pair.band(l + 0.01, r - 0.01, rail, rail + 0.08, 0.133, t.silver);
    pair.panel(l + 0.08, r - 0.08, 0.08, 0.27, t.roofs[2], 0.141);
    for (const u of [l + 0.045, r - 0.045]) {
      pair.band(u - 0.034, u + 0.034, 0.04, head, 0.14, t.silver);
    }
    // Stand the grip clear of the horizontal rail on two short shoes.
    const pull = pane + s * 0.156;
    pair.band(pull - 0.063, pull + 0.063, 0.78, 1.6, 0.145, t.slate, 0.062);
    for (const y of [0.86, 1.52]) {
      pair.band(pull - 0.052, pull + 0.052, y - 0.043, y + 0.043, 0.21, t.silver, 0.144);
    }
    pair.band(pull - 0.029, pull + 0.029, 0.803, 1.577, 0.25, t.shop, 0.196);

    const post = x + s * (2 * pane - 0.18);
    const end = point(post, 0);
    const side = s < 0 ? face(mass, end, jamb(s)) : face(mass, jamb(s), end);
    const w = side.length;
    lights(glass, side, 0, w, 0.33, 2.68, 1, t.slate);
    side.band(0, w, 0.018, 0.33, 0.124, t.slate);
    for (const y of [0.33, rail, head]) side.band(0, w, y, y + 0.08, 0.143, t.silver);
    const u = x + s * pane;
    band(u - 0.068, u + 0.068, 0.018, 2.68, -0.642, t.silver, -0.89);
    band(post - 0.072, post + 0.072, 1.61, 2.37, 0.49, t.slate, 0.44);
    panel(post - 0.05, post + 0.05, 1.702, 2.28, t.shop, 0.501, t.lintel);
  }
  // Ribbed grille between the sill and the brick band of the landing.
  band(x - 2 * pane, x + 2 * pane, 0, 0.018, 0.31, t.cornice, -0.92);
  band(x - pane, x + pane, 0.018, 0.026, 0.21, t.slate, -0.58);
  for (let k = 0; k < 10; k++) {
    const d = 0.18 - k * 0.078;
    band(x - pane + 0.045, x + pane - 0.045, 0.026, 0.03, d, t.roofs[1], d - 0.033);
  }
}

function colonnade({ band }, { left, post }) {
  // A folded beam runs behind the lip on either side of the lower
  // entrance hood. Stop short of the stays that tie back to the fascia.
  for (const [first, end] of [[0, 4], [6, 7]]) {
    const a = first ? post(first) : left, b = post(end);
    band(a, b, 3.88, 4.08, 1.94, t.paint[0], 1.51);
    band(a, b, 4.03, 4.14, 2.04, t.lintel, 1.46);
    band(a, b, 3.94, 4.03, 1.97, t.silver, 1.9);
    for (let i = first; i < end; i++) {
      const x = (post(i) + post(i + 1)) / 2;
      band(x - 1.23, x + 1.23, 3.98, 4.07, 1.15, t.slate, 0.83);
      band(x - 1.15, x + 1.15, 3.95, 3.98, 1.09, t.lintel, 0.89);
    }
  }
}

// Turn the folded fascia into the brick end walls. The dark blue
// strip continues down each jamb behind a slim white corner post.
function endReveal({ band }, edge, side, fascia) {
  const strip = (a, b, y, h, depth, tone) => {
    const x = edge + side * a, u = edge + side * b;
    band(Math.min(x, u), Math.max(x, u), y, h, depth, tone);
  };
  strip(0.08, 0.32, 0.39, 4.08, 0.16, t.awnings[2]);
  strip(0.14, 0.21, 0.39, 4.08, 0.312, t.silver);
  strip(0.2, 0.31, 4.14, 6.51, fascia + 0.053, t.paint[0]);
  strip(0.04, 0.31, 3.89, 4.08, 1.942, t.lintel);
  strip(0.05, 0.32, 0.32, 0.48, 0.336, t.precast);
}

// White square posts carry the beam at the hedge line. At the two
// edges of the landing, keep the whole base plate outside the paving.
function postalPost({ band }, x) {
  band(x - 0.102, x + 0.102, 0, 3.92, 1.65, t.paint[0], 1.43);
  band(x - 0.145, x + 0.145, 0, 0.48, 1.7, t.cornice, 1.38);
  band(x - 0.152, x + 0.152, 0.48, 0.55, 1.711, t.silver, 1.369);
  band(x - 0.136, x + 0.136, 3.84, 3.96, 1.73, t.silver, 1.36);
}

// The dark blue transoms and lower glass share a plane behind the
// white posts. Return the precast sill across the reveal.
function postalWindow(glass, wall, back, a, b, panes, seed, inset) {
  const { band, panel } = back;
  lights(glass, back, a, b, 0.69, 2.85, panes, t.slate, seed);
  panel(a, b, 2.85, 3.91, t.slate, 0.049);
  wall.band(a, b, 0, 0.47, 0.08, t.slate, -inset);
  wall.band(a, b, 0.47, 0.69, 0.19, t.precast, -inset);
  band(a, b, 1.08, 1.14, 0.136, t.silver, 0.074);
  band(a, b, 2.74, 2.85, 0.19, t.silver);
  const step = (b - a) / panes;
  for (let k = 0; k < panes; k++) {
    const u = a + step * k;
    panel(u + 0.04, u + step - 0.04, 0.76, 1.08, t.glass, 0.091);
    if (k) band(u - 0.034, u + 0.034, 0.69, 3.91, 0.118, t.slate);
  }
}

// Church Street photographs in the Virginia Housing Aspire study, p. 22.
// The narrow white piers run right up to the deep fascia. Its shadow
// line turns the corner, but the adjacent long brick wall stays solid.
export function postalFront(mass, glass, f, bays) {
  const { band, panel, point, rect } = f;
  const { left, right, post, pitch, centre, inset } = bays;
  const back = face(mass, point(0, -inset), point(f.length, -inset));
  colonnade(f, bays);
  const fascia = 1.92;
  band(left - 0.2, right + 0.3, 4.14, 6.57, fascia, t.paint[0], -0.4);
  endReveal(f, left, -1, fascia);
  endReveal(f, right, 1, fascia);
  // Close the soffit all the way back to the glass. Run a recessed
  // roof pan inside the folded front and end caps.
  band(left - 0.24, right + 0.31, 4.06, 4.16, 1.54, t.windows[1], -inset);
  band(left - 0.26, right + 0.33, 4.13, 4.26, fascia + 0.061, t.lintel, 0.91);
  band(left - 0.24, right + 0.31, 6.5, 6.62, fascia + 0.11, t.lintel, fascia - 0.15);
  band(left - 0.2, right + 0.3, 6.57, 6.59, fascia - 0.15, t.roofs[1], -0.46);
  for (const x of [left - 0.15, right + 0.19]) band(x - 0.09, x + 0.09, 6.57, 6.62, fascia - 0.15, t.lintel, -0.46);
  band(left - 0.2, right + 0.3, 4.26, 4.341, fascia + 0.047, t.roofs[1], fascia - 0.02);
  band(left - 0.2, right + 0.3, 6.383, 6.47, fascia + 0.074, t.paint[0], fascia - 0.02);
  band(left, right, 3.91, 4.08, 0.36, t.tires, -inset);
  // Bay -1 is the shorter light against the return. Set the posts
  // flanking the doors just outside the projecting hood's end caps.
  for (let j = -1; j <= 7; j++) {
    const x = post(j);
    if (j >= 0 && j !== 5) postalPost(f, x + (j === 4 ? -0.32 : j === 6 ? 0.32 : 0));
    band(x - 0.052, x + 0.052, 0.47, 3.91, 0.035, t.slate, -inset);
    band(x - 0.097, x + 0.097, 3.94, 4.07, 1.53, t.silver, 0.29);
    band(x - 0.043, x + 0.043, 4.341, 6.383, fascia + 0.072, t.lintel, fascia - 0.02);
    band(x - 0.034, x + 0.034, 6.59, 6.623, fascia - 0.15, t.silver, -0.46);
    if (j === 7) break;

    const a = x, b = post(j + 1);
    const door = j === 4 || j === 5, panes = j < 0 || j === 6 ? 2 : 4;
    if (door) {
      band(a, b, 2.76, 4.14, 0.049, t.slate);
      band(a, b, 2.74, 2.85, 0.143, t.slate);
      postalEntry(mass, glass, f, (a + b) / 2, pitch / 4);
    } else postalWindow(glass, f, back, a, b, panes, Math.max(0, j), inset);
    const transom = door ? f : back;
    for (let k = 0; k < panes; k++) {
      const u = a + (b - a) * k / panes, v = u + (b - a) / panes;
      transom.panel(u + 0.04, v - 0.04, 2.85, 3.91, t.studioPaint[0], 0.103, t.awnings[2]);
      if (door && k) band(u - 0.034, u + 0.034, 2.85, 3.91, 0.118, t.slate);
    }
    for (let k = 1; k <= panes; k++) {
      const u = a + (b - a) * k / (panes + 1);
      panel(u, u + 0.023, 4.29, 6.47, t.cornice, fascia + 0.011);
    }
  }
  // Retain both entry bays over the centreline of the plaza walk.
  // The projecting aluminium hood is hung clear of the landing.
  const l = centre - pitch, r = centre + pitch;
  // Both inner sidelights share one wider pier under the hood.
  for (const [x, half] of [[l + 0.18, 0.09], [centre, 0.27], [r - 0.18, 0.09]]) {
    band(x - half, x + half, 0, 3.38, 0.45, t.lintel);
    band(x - half - 0.03, x + half + 0.03, 0, 0.42, 0.48, t.cornice);
  }
  band(l, r, 3.38, 3.61, 3.24, t.silver);
  band(l - 0.12, r + 0.12, 3.58, 3.69, 3.32, t.lintel);
  band(l, r, 3.34, 3.44, 3.27, t.slate, 3.04);
  // A shallow box fascia wraps both ends of the suspended hood.
  // Keep the centre face unlettered and above the full door opening.
  band(l - 0.08, r + 0.08, 3.39, 3.593, 3.301, t.paint[0], 3.226);
  band(l - 0.085, r + 0.085, 3.313, 3.39, 3.314, t.awnings[2], 3.204);
  for (const edge of [l, r]) {
    band(edge - 0.081, edge + 0.081, 3.39, 3.59, 3.29, t.paint[0], 0.319);
    band(edge - 0.086, edge + 0.086, 3.312, 3.39, 3.31, t.awnings[2], 0.316);
  }
  for (const i of [0, 1, 2]) {
    const x = l + i * pitch;
    band(x - 0.116, x + 0.116, 3.244, 3.37, 3.166, t.silver, 0.231);
    band(x - 0.146, x + 0.146, 3.203, 3.26, 3.191, t.slate, 0.218);
  }
  for (let j = 0; j <= 8; j++) {
    const x = l + j * pitch / 4;
    band(x - 0.042, x + 0.042, 3.29, 3.39, 3.16, t.slate, 0.1);
    if (j % 2) band(x - 0.124, x + 0.124, 3.26, 3.31, 2.42, t.lintel, 0.81);
    else {
      const pin = d => rect(x - 0.025, x + 0.025, d, d - 0.07);
      mass.loft(pin(3.09), pin(fascia + 0.067), 3.67, 4.38, t.silver);
      band(x - 0.098, x + 0.098, 3.69, 3.775, 3.124, t.slate, 2.856);
      band(x - 0.105, x + 0.105, 4.281, 4.459, fascia + 0.116, t.silver, fascia - 0.03);
    }
  }
}

// In the second Church Street view (Aspire, p. 22) the brick end
// comes forward to the post line. The thin pale cap turns the corner
// below the canopy. Leave the wide field of running bond unlettered.
export function postalEnd(mass, brick, { point, length }, { right, projection }, end, top) {
  const jamb = point(right + 0.39), step = point(right + 0.39, projection);
  const corner = point(length, projection);
  const front = face(mass, step, corner), side = face(mass, corner, end);
  const reveal = face(mass, jamb, step);

  // Fold each course of the cap around both corners as one piece.
  const rim = (out, back, base, high, colour) => {
    const w = front.length;
    const ring = [front.point(-out, out), front.point(w + out, out),
      side.point(side.length, out), side.point(side.length, -back),
      front.point(w - back, -back), front.point(back, -back),
      front.point(back, -projection), front.point(-out, -projection)];
    mass.block(ring, { base, top: high, tone: colour, soffit: true, edges: false });
  };
  rim(0.048, 0.34, top - 0.11, top + 0.035, t.bronze);
  rim(0.129, 0.41, top + 0.035, top + 0.178, t.paint[0]);
  rim(0.157, 0.45, top + 0.178, top + 0.213, t.silver);
  // Wrap the brown bond and concrete toe around both returns.
  let offset = 0;
  for (const f of [side, front, reveal]) {
    brickFace(brick, f.point(0), f.point(f.length), top, t.bronze, 0, { offset });
    offset += f.length;
    f.band(0, f.length, 0, 0.36, 0.055, t.cornice);
    f.band(0, f.length, 0.36, 0.431, 0.094, t.precast);
    const count = Math.ceil(f.length / 7);
    for (let i = 1; i < count; i++) {
      const u = f.length * i / count;
      f.panel(u - 0.023, u + 0.023, 0.431, top - 0.11, t.bronze, 0.026);
    }
  }
  rainHead(mass, side, side.length / 2 - 0.08);
  return [jamb, step, corner];
}

// On the long return the approach is open to the parking lot.
// Carry the shelter on ties at the piers, clear of the dock lanes.
// The depth and apron pours here are inferred from the bay spacing.
function dockApron(mass, { length, band, rect }, count, pitch) {
  const start = 0.52, end = length - start;
  band(start, end, 4.47, 4.65, 2.91, t.roofs[1]);
  band(start, end, 4.39, 4.69, 2.97, t.awnings[2], 2.81);
  band(start, end, 4.69, 4.77, 3.03, t.lintel, 2.73);
  for (let i = 0; i <= count; i++) {
    const x = Math.max(start + 0.16, Math.min(end - 0.16, i * pitch));
    band(x - 0.094, x + 0.094, 4.31, 4.47, 2.81, t.slate);
    band(x - 0.136, x + 0.136, 5.37, 5.72, 0.12, t.silver);
    const tie = d => rect(x - 0.039, x + 0.039, d, d - 0.116);
    mass.loft(tie(2.66), tie(0.14), 4.65, 5.58, t.slate);
    if (i === count) break;

    // Leave a flush joint at the steel sill and split the apron
    // lengthwise on each door axis. Stop short of the return wall.
    for (const d of [0.22, 3.34]) for (const half of [0, 0.5]) {
      const a = (i + half) * pitch, b = Math.min(a + pitch / 2, length - 0.09);
      const slab = gap => rect(a + gap, b - gap, d + 3.12 - gap, d + gap);
      mass.loft(slab(0.005), slab(0.016), 0, 0.019, t.roofs[2], { cap: true });
    }
  }
}

const dockCount = length => Math.round(length / 6.4);

// Recess both rows of sectional doors and bumpers, leaving the lamps
// and individual drip edges on the brick face.
export function postalDocks(mass, brick, glass, wall, top, tone, sheltered) {
  const { length, point, band } = wall;
  const count = dockCount(length), pitch = length / count;
  if (sheltered) dockApron(mass, wall, count, pitch);
  const half = 1.88, jamb = half + 0.16, head = 3.97, depth = 0.92;
  const back = face(mass, point(0, -depth), point(length, -depth));
  const returns = [];
  const pier = (l, r) => {
    brickFace(brick, point(l), point(r), top, tone, 0, { offset: length - r });
    band(l, r, 0, 0.38, 0.055, t.cornice);
  };
  let start = 0;
  for (let i = 0; i < count; i++) {
    const x = (i + 0.5) * pitch, l = x - jamb, r = x + jamb;
    const a = point(l), b = point(l, -depth), c = point(r, -depth), d = point(r);
    returns.push(a, b, c, d);
    pier(start, l);
    start = r;
    mass.block([a, d, c, b], { base: head, top, tone, edges: false, soffit: true });
    brickFace(brick, a, d, top, tone, head, { offset: length - r, rise: head });
    for (const [p, q] of [[a, b], [c, d]]) {
      brickFace(brick, p, q, head, tone, 0, { offset: 0 });
    }
    band(l, r, head - 0.06, head, 0.03, t.slate, -depth);
    loadingDoor(glass, back, x, half, wall);

    // Wrap the steel corner guards into the opening. Drain each
    // concrete sill across the mouth, clear of the rubber door seal.
    for (const s of [-1, 1]) {
      const u = x + s * jamb;
      band(u - 0.06, u + 0.06, 0.025, 1.09, 0.095, t.slate, -0.46);
      band(u - 0.089, u + 0.089, 0.025, 0.42, 0.131, t.tires, -0.34);
    }
    band(l, r, 0, 0.024, 0.22, t.roofs[2], -depth);
    back.band(x - half, x + half, 0.024, 0.068, 0.21, t.tires);
    band(x - half, x + half, 0.024, 0.028, 0.131, t.slate, -0.058);
    for (let j = 0; j < 4; j++) {
      const u = x - half + j * half / 2;
      for (const z of [0, 0.076]) {
        band(u + 0.04, u + half / 2 - 0.04, 0.028, 0.031, z + 0.025, t.silver, z - 0.025);
      }
    }
  }
  pier(start, length);
  return returns;
}

export function loadingDoor(glass, f, x, half, wall = f) {
  const { panel } = f;
  panel(x - half, x + half, 0.05, 3.96, t.recess, 0.084);
  panel(x - half + 0.21, x + half - 0.21, 0.17, 3.78, t.cornice, 0.097, t.silver);
  panel(x - half + 0.31, x + half - 0.31, 2.22, 2.67, t.windows[2], 0.12);
  wall.band(x - half - 0.18, x + half + 0.18, 3.97, 4.23, 0.58, t.lintel);
  shutter(f, x, half, wall);
  dockFrame(glass, f, x, half, wall);
}

// Sectional doors at both service courts. Narrow vision lights between
// the rails, side tracks, dock pads, and a folded drip edge at the head.
const shutterRail = i => 0.17 + i * 0.409;

function shutter(f, x, half, wall) {
  const { band, panel } = f;
  const w = half - 0.21;
  for (let i = 1; i <= 8; i++) {
    const y = shutterRail(i);
    if (y < 2.22 || y > 2.67) panel(x - w, x + w, y, y + 0.028, t.roofs[1], 0.117);
  }
  for (let i = -1; i <= 1; i++) {
    const a = x + i * (w - 0.1) / 2;
    panel(a - 0.057, a + 0.057, 2.2, 2.69, t.silver, 0.131);
  }
  for (const s of [-1, 1]) {
    const a = x + s * (half - 0.1);
    band(a - 0.066, a + 0.066, 0.06, 3.91, 0.181, t.slate);
    band(a - 0.124, a + 0.124, 0.16, 0.88, 0.26, t.tires);
  }
  wall.band(x - half - 0.21, x + half + 0.21, 4.19, 4.29, 0.64, t.silver);
  wall.band(x - 0.51, x + 0.51, 3.91, 3.98, 0.49, t.shop, 0.24);
}

// The postal and workshop doors each have four separate vision lights.
// Seat their gaskets ahead of the sectional joints.
function dockFrame(glass, f, x, half, wall) {
  const { band, panel } = f;
  const w = half - 0.21, pitch = (w - 0.1) / 2;
  for (let j = -2; j < 2; j++) {
    const l = x + j * pitch + 0.052, r = l + pitch - 0.104;
    panel(l, r, 2.216, 2.677, t.tires, 0.143);
    glass.panel(f.point(l + 0.048), f.point(r - 0.048), 2.258, 2.635, t.windows[2], 0.156, t.sky);
    // Pressed panels follow the four lights, inside each shutter rail.
    for (let i = 0; i < 9; i++) {
      if (i === 5) continue;
      const y = shutterRail(i);
      panel(l, r, y + 0.072, y + 0.34, t.lintel, 0.108, t.roofs[1]);
      panel(l + 0.035, r - 0.035, y + 0.107, y + 0.305, t.cornice, 0.122, t.silver);
    }
  }
  for (const s of [-1, 1]) {
    const u = x + s * (half + 0.032);
    band(u - 0.107, u + 0.107, 0.11, 3.97, 0.237, t.roofs[1]);
    band(u - 0.044, u + 0.044, 0.92, 3.95, 0.266, t.silver, 0.21);
    const pad = u - s * 0.142;
    band(pad - 0.086, pad + 0.086, 0.88, 3.76, 0.324, t.tires, 0.14);
    for (const y of [0.27, 0.49, 0.71]) band(pad - 0.105, pad + 0.105, y, y + 0.113, 0.294, t.tires, 0.221);
    band(u - 0.116, u + 0.116, 3.78, 3.976, 0.48, t.slate, 0.154);
    const lamp = u + s * 0.35;
    wall.band(lamp - 0.106, lamp + 0.106, 2.8, 3.34, 0.179, t.slate);
    wall.panel(lamp - 0.068, lamp + 0.068, 2.887, 3.254, t.lintel, 0.193, t.shop);
  }
  band(x - w, x + w, 0.068, 0.176, 0.213, t.tires);
  band(x - half, x + half, 3.73, 3.89, 0.343, t.tires, 0.12);
  wall.band(x - half - 0.22, x + half + 0.22, 4.067, 4.189, 0.662, t.awnings[2], 0.572);
}

// Fold the blades out from a dark backing. The centre post and side
// channels cover their ends both on the roof and in the brick court.
function intake(mass, { panel, band, rect }, x, y, half, inset = 0) {
  const l = x - half, r = x + half;
  panel(l, r, y, y + 1.07, t.recess, 0.056);
  for (let j = 0; j < 6; j++) {
    const h = y + 0.04 + j * 0.168;
    mass.loft(rect(l, r, 0.205, 0.152), rect(l, r, 0.102, 0.049),
      h, h + 0.104, t.silver, { cap: true, soffit: true });
  }
  for (const u of [l, x, r]) band(u - 0.04, u + 0.04, y, y + 1.07, 0.226, t.slate);
  band(l - 0.11, r + 0.11, y - 0.09, y, inset + 0.269, t.cornice);
  band(l - 0.11, r + 0.11, y + 1.07, y + 1.17, inset + 0.247, t.lintel);
}

// The three open docks face the end of a parking rank. Keep the
// outer joint parallel to the shutters and inside the wheel stops.
// Turn the paving into the recess on the actual two wall bearings.
function courtPaving(mass, dock, wall, count) {
  const pitch = dock.length / count;
  const slab = (near, far, l, r, tone) => {
    const cut = d => [far(l + d), far(r - d), near(r - d), near(l + d)];
    mass.loft(cut(0.004), cut(0.014), 0, 0.019, tone, { cap: true });
  };
  const edge = d => u => dock.point(u, d);
  for (let i = 0; i < count; i++) {
    const x = i * pitch, mid = x + pitch / 2;
    for (const [l, r] of [[x, mid], [mid, x + pitch]]) {
      slab(edge(0.22), edge(1.85), l, r, t.roofs[2]);
      slab(edge(2.06), edge(2.29), l, r, t.cornice);
    }
    // A flush channel crosses the loading pad, in removable sections.
    dock.band(x, x + pitch, 0, 0.014, 2.06, t.tires, 1.85);
    for (let k = 0; k < 6; k++) {
      const a = x + k * pitch / 6, b = a + pitch / 6;
      for (const d of [1.87, 1.955, 2.04]) {
        dock.band(a + 0.013, b - 0.013, 0.014, 0.019, d + 0.017, t.silver, d - 0.017);
      }
    }
  }
  // One continuous clear landing under the door hood. The intermediate
  // joint lines up with the dock corner, where the court narrows.
  const atWall = u => wall.point(u, 0.02);
  const landing = u => wall.point(u, 1.83);
  const corner = u => dock.point(dock.length + u);
  const shoulder = u => dock.point(dock.length + u, 2.06);
  const outside = u => dock.point(dock.length + u, 2.29);
  for (let i = 0; i < 8; i++) {
    const l = wall.length * i / 8, r = wall.length * (i + 1) / 8;
    slab(atWall, landing, l, r, t.precast);
    slab(landing, corner, l, r, t.roofs[2]);
    slab(corner, shoulder, l, r, t.roofs[2]);
    slab(shoulder, outside, l, r, t.cornice);
  }
}

// Both high intakes and the paired service doors sit in the brickwork.
// Keep the existing axes, with the rainwater head between the vents.
export function serviceCourt({ mass, brick }, glass, ring, top, tone) {
  const end = face(mass, ring[0], ring[1]), dock = face(mass, ring[1], ring[2]);
  const wall = face(mass, ring[3], ring[4]);
  const { length: w, point, band } = wall;
  intake(mass, end, end.length / 2, 4.06, 1.65);
  courtPaving(mass, dock, wall, dockCount(dock.length));
  postalReturn(mass, wall);

  const cuts = [], x = w * 0.75, half = 1.56, recess = 0.84, vent = 0.34;
  const skin = (l, r, y, h) => brickFace(brick, point(l), point(r), h, tone, y, { offset: w - r, rise: y });
  let start = 0;
  for (const u of [w / 4, x]) {
    const l = u - half, r = u + half, entry = u === x, depth = entry ? recess : vent;
    const a = point(l), b = point(l, -depth), c = point(r, -depth), d = point(r);
    cuts.push(a, b, c, d);
    skin(start, l, 0, top);
    const pier = (y, h) => {
      band(l, r, y, h, 0, tone, -depth);
      skin(l, r, y, h);
    };
    if (entry) {
      for (const [p, q] of [[a, b], [c, d]]) brickFace(brick, p, q, 2.81, tone, 0, { offset: 0 });
      pier(2.81, 3.97);
      band(l, r, 3.97, 5.23, -vent, tone, -depth);
    } else pier(0, 3.97);
    pier(5.23, top);
    const back = face(mass, point(l, -vent), point(r, -vent));
    intake(mass, back, half, 4.06, 1.4);
    band(l - 0.09, r + 0.09, 3.89, 3.97, 0.17, t.precast, -vent);
    band(l, r, 5.23, 5.32, 0.094, t.bronze);
    start = r;
  }
  skin(start, w, 0, top);
  band(0, x - half, 0, 0.38, 0.055, t.cornice);
  band(x + half, w, 0, 0.38, 0.055, t.cornice);
  serviceDoors(mass, glass, wall, x, half, recess);
  return cuts;
}

// Suspend the hood from the lintel. Return its soffit and the flush
// threshold all the way to the doors without posts in the approach.
function serviceDoors(mass, glass, wall, x, half, depth) {
  const { band, rect, point } = wall;
  const back = face(mass, point(0, -depth), point(wall.length, -depth));
  back.panel(x - half, x + half, 0.018, 2.81, t.recess, 0.07);
  band(x - half, x + half, 0, 0.02, 0.02, t.precast, -depth);
  back.band(x - 1.14, x + 1.14, 0.02, 0.034, 0.23, t.silver);
  back.band(x - 1.14, x + 1.14, 0.02, 0.023, depth, t.slate, 0.23);
  for (let i = 0; i < 7; i++) {
    const d = 0.26 + 0.088 * i;
    back.band(x - 1.11, x + 1.11, 0.023, 0.026, d + 0.039, t.roofs[1], d);
  }
  for (const s of [-1, 1]) {
    const leaf = x + s * 0.51, jamb = x + s * 1.08, pull = x + s * 0.128;
    const strip = x + s * 1.35;
    back.band(strip - 0.19, strip + 0.19, 0.02, 2.76, 0.125, t.awnings[2]);
    back.band(strip - 0.19, strip + 0.19, 0.02, 0.39, 0.143, t.cornice);
    back.band(jamb - 0.061, jamb + 0.061, 0.034, 2.62, 0.19, t.silver);
    back.panel(leaf - 0.49, leaf + 0.49, 0.034, 2.49, t.slate, 0.104, t.awnings[2]);
    back.panel(leaf - 0.446, leaf + 0.446, 0.11, 0.41, t.silver, 0.12);
    back.band(leaf - 0.27, leaf + 0.27, 1.29, 2.18, 0.145, t.tires);
    glass.panel(back.point(leaf - 0.22), back.point(leaf + 0.22), 1.34, 2.13, t.windows[2], 0.16, t.sky);
    back.band(pull - 0.027, pull + 0.027, 0.93, 1.39, 0.23, t.silver, 0.19);
    for (const h of [0.96, 1.34]) back.band(pull - 0.034, pull + 0.034, h, h + 0.047, 0.2, t.silver, 0.1);
    const u = x + s * (half - 0.08);
    const stay = d => rect(u - 0.029, u + 0.029, d, d - 0.06);
    mass.loft(stay(1.36), stay(0.071), 3.03, 3.76, t.slate);
    band(u - 0.08, u + 0.08, 3.66, 3.84, 0.106, t.silver);
  }
  back.band(x - 1.14, x + 1.14, 2.51, 2.64, 0.194, t.silver);
  band(x - 1.72, x + 1.72, 2.81, 2.96, 1.52, t.awnings[2]);
  band(x - half, x + half, 2.76, 2.81, 1.46, t.slate, -depth);
  band(x - 1.76, x + 1.76, 2.96, 3.04, 1.57, t.lintel);
  band(x - 1.72, x + 1.72, 2.76, 2.81, 1.54, t.slate, 1.46);
  band(x - 0.52, x + 0.52, 2.727, 2.76, 0.49, t.shop, 0.26);
}

// The raised hall behind the Church Street parapet has eight bays
// on either side. Set the glass behind the pale posts and turn the
// metal hood back to the head of each group of three lights.
function clerestoryBays(mass, glass, f, back) {
  const { length: w, band, rect } = f;
  const pitch = (w - 2) / 8;
  lights(glass, back, 1, w - 1, 6.53, 7.56, 24, t.slate);
  back.band(1, w - 1, 6.49, 6.598, 0.13, t.slate);
  back.band(1, w - 1, 7.492, 7.56, 0.13, t.slate);
  for (let i = 0; i <= 8; i++) {
    const x = 1 + pitch * i;
    band(x - 0.08, x + 0.08, 6.49, 7.71, 0.24, t.lintel, -monitorInset);
    if (i === 8) break;
    const l = x + 0.08, r = x + pitch - 0.08;
    for (const u of [x + pitch / 3, x + 2 * pitch / 3]) {
      back.band(u - 0.034, u + 0.034, 6.55, 7.56, 0.139, t.silver);
    }
    // Drain the sill over the base flashing. Separate the folded
    // drip from the soffit, with a thin cheek at each end.
    mass.loft(rect(l, r, 0.269, -monitorInset), rect(l, r, -0.18, -monitorInset),
      6.49, 6.576, t.silver, { cap: true });
    const hood = d => rect(l, r, d, d - 0.105);
    mass.loft(hood(0.48), hood(0.054), 7.56, 7.71, t.silver, { cap: true, soffit: true });
    band(l, r, 7.49, 7.56, 0.48, t.slate, 0.41);
    for (const a of [l, r - 0.044]) {
      mass.loft(rect(a, a + 0.044, 0.24, -0.04), rect(a, a + 0.044, 0.467, -0.04),
        7.32, 7.56, t.lintel, { soffit: true });
    }
  }
}

// Keep the roof sheets and fan plinths on their existing levels.
// One continuous upstand replaces the four overlapping corner caps.
const monitorInset = 0.34;
export function clerestory(mass, glass, decks, front) {
  const rim = d => front.rect(6 - d, 57 + d, -8 + d, -36 - d);
  const upper = rim(0), outline = [];
  around(mass, upper, (f, i) => {
    const { length: w, point } = f;
    const back = face(mass, point(0, -monitorInset), point(w, -monitorInset));
    outline.push(upper[i]);
    const opening = (l, r) => outline.push(point(l), point(l, -monitorInset),
      point(r, -monitorInset), point(r));
    if (i % 2 === 0) {
      opening(1, w - 1);
      clerestoryBays(mass, glass, f, back);
    } else {
      for (const x of [w * 0.25, w * 0.75]) {
        opening(x - 2.2, x + 2.2);
        intake(mass, back, x, 6.49, 2.1, monitorInset);
      }
    }
  });
  const course = (ring, base, top, tone, options) =>
    mass.block(ring, { base, top, tone, edges: false, ...options });
  course(rim(0.205), 6.28, 6.49, t.slate);
  course(outline, 6.49, 7.56, t.cornice);
  course(upper, 7.56, 7.71, t.slate, { soffit: true });
  course(rim(0.26), 7.71, 7.91, t.precast, { soffit: true });
  course(rim(0.26), 7.91, 8.04, t.precast, { holes: [rim(-0.33).reverse()] });
  course(rim(0.31), 8.04, 8.091, t.silver, { holes: [rim(-0.38).reverse()], soffit: true });
  roofSheets(decks, upper, 7.94, 0);
  // Short protective pads bridge the gap between the two fan banks.
  for (let i = 0; i < 20; i++) {
    const x = 19.8 + i * 1.17;
    front.band(x, x + 1.145, 7.94, 7.976, -21.53, t.slate, -22.47);
  }
}

// Keep the long brick return blind. Rain heads and narrow straps sit
// on alternate expansion joints, below the pale folded parapet cap.
export function postalReturn(mass, f) {
  const { band, length } = f;
  band(0, length, 5.73, 5.85, 0.17, t.masonry[1]);
  band(0, length, 5.85, 5.91, 0.24, t.bronze);
  for (let x = 8; x < length; x += 8) band(x, x + 0.16, 0.38, 5.89, 0.1, t.bronze);
  for (let x = 8; x < length - 1; x += 16) rainHead(mass, f, x);
}

function rainHead(mass, { band, rect, panel }, x) {
  band(x - 0.04, x + 0.2, 0.29, 5.14, 0.244, t.bronze);
  for (const h of [0.45, 2.25, 4.65]) band(x - 0.085, x + 0.245, h, h + 0.083, 0.27, t.roofs[1]);
  mass.loft(rect(x - 0.04, x + 0.2, 0.24, 0), rect(x - 0.34, x + 0.5, 0.41, 0),
    5.12, 5.46, t.bronze);
  // Recess the overflow between the side folds of the collector.
  band(x - 0.34, x + 0.5, 5.46, 5.83, 0.29, t.bronze);
  panel(x - 0.18, x + 0.34, 5.55, 5.69, t.recess, 0.296);
  for (const a of [x - 0.34, x + 0.34]) band(a, a + 0.16, 5.55, 5.69, 0.41, t.bronze, 0.29);
  band(x - 0.34, x + 0.5, 5.46, 5.55, 0.41, t.bronze, 0.29);
  band(x - 0.34, x + 0.5, 5.69, 5.77, 0.41, t.bronze, 0.29);
  band(x - 0.23, x + 0.39, 5.528, 5.55, 0.455, t.silver, 0.29);
  band(x - 0.38, x + 0.54, 5.77, 5.85, 0.44, t.cornice);
}

// The long Church return has no openings. Break the brickwork at the
// movement joints and fit a protective boot below each rainwater head.
export function postalPlinth(mass, brick, { length, band, rect, point }) {
  band(0, length, 0.04, 0.42, 0.119, t.cornice);
  band(0, length, 0.42, 0.49, 0.147, t.precast);
  for (let x = 8; x < length - 1; x += 8) {
    if (x % 16 === 0) {
      // Two masonry nibs leave the vertical seal visible between them.
      for (const dx of [-0.12, 0.28]) {
        const a = x + dx, l = a - 0.128, r = a + 0.128;
        band(l, r, 0.49, 5.73, 0.137, t.masonry[2]);
        // Allow for the brick skin on all three faces. Carry the bond
        // from the wall around both corners, measured from the right.
        const bond = (p, q, offset) =>
          brickFace(brick, p, q, 5.57, t.masonry[2], 0.59, { offset, rise: 0.59 });
        bond(point(l + 0.017, 0.017), point(l + 0.017, 0.154), length - l);
        bond(point(l, 0.137), point(r, 0.137), length - r);
        bond(point(r - 0.017, 0.154), point(r - 0.017, 0.017), length - r - 0.137);
        band(a - 0.164, a + 0.164, 0.35, 0.59, 0.193, t.precast);
        band(a - 0.164, a + 0.164, 5.57, 5.76, 0.196, t.masonry[1]);
      }
      continue;
    }
    const shoe = (w, d) => rect(x + 0.08 - w, x + 0.08 + w, d, 0.07);
    mass.loft(shoe(0.21, 0.45), shoe(0.148, 0.291), 0.06, 0.32, t.slate, { cap: true });
    band(x - 0.164, x + 0.324, 0, 0.079, 0.49, t.roofs[1]);
    band(x - 0.084, x + 0.244, 0.292, 0.39, 0.323, t.bronze);
  }
}
