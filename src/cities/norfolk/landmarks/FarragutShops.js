import { FRONTAGE as t } from '../materials.js';
import { factoryLight } from './BoulevardTrim.js';
import { curvedBands } from './BoulevardShops.js';
import { rainLeader } from './FreemasonJoinery.js';
import { plantScreen } from './GranbyRow.js';
import { roofSheets } from './parts.js';
import { doors } from './NorthTrim.js';
import { brickFace, canopy, face, lights } from './StreetFront.js';
import { topLight } from './Yarmouth.js';

// The six green hoods face the lawn. Align the seams to the window
// divisions, with a shallow valance and a stay inside each end.
export function parkAwning(mass, f, x, pitch, span) {
  const { band, rect } = f, half = pitch / 2 - 0.17;
  canopy(mass, f, x - half, x + half, 3.13, 3.58, 0.95, t.patina);
  band(x - half, x + half, 2.958, 2.989, 0.961, t.lintel, 0.927);
  for (const u of [x - span / 4, x, x + span / 4]) {
    const fold = d => rect(u - 0.015, u + 0.015, d, d - 0.043);
    mass.loft(fold(0.97), fold(0.16), 3.13, 3.58, t.slate);
  }
  for (const s of [-1, 1]) {
    const u = x + s * (half - 0.08);
    const brace = d => rect(u - 0.028, u + 0.028, d, d - 0.062);
    mass.loft(brace(0.127), brace(0.91), 2.623, 3.039, t.bronze);
    band(u - 0.05, u + 0.05, 3.046, 3.132, 0.882, t.bronze);
  }
}

// The shop bays narrow towards York. Keep both leaves the same width
// and take the difference up in the sidelights, including the transom.
export function shopDoor(mass, glass, f, x, span, head) {
  const { band, panel, rect } = f, half = span / 2, leaf = 0.86;
  lights(glass, f, x - leaf, x + leaf, 0.07, head, 2, t.bronze);
  doors(f, x, leaf, t.bronze, 2.29);
  band(x - half, x + half, 0.958, 1.035, 0.123, t.bronze);
  band(x - half, x + half, 2.375, 2.421, 0.155, t.bronze);
  panel(x - 0.036, x + 0.036, 2.42, head, t.bronze, 0.111);
  for (const s of [-1, 1]) {
    const jamb = x + s * leaf, end = x + s * half;
    const a = Math.min(jamb, end), b = Math.max(jamb, end);
    lights(glass, f, a, b, 0.48, head, 1, t.bronze, 1);
    band(jamb - 0.046, jamb + 0.046, 2.42, head, 0.143, t.bronze);
    band(a, b, 0.06, 0.48, 0.14, t.bronze);
    panel(a + 0.085, b - 0.085, 0.135, 0.39, t.recess, 0.151);
    band(a, b, 0.43, 0.513, 0.175, t.lintel);
    band(end - 0.1, end + 0.1, 0, head, 0.13, t.bronze);
    band(end - 0.071, end + 0.071, 1.54, 2.135, 0.213, t.slate, 0.108);
    panel(end - 0.048, end + 0.048, 1.605, 2.072, t.shop, 0.221);
    const u = end - s * 0.173;
    const tie = d => rect(u - 0.027, u + 0.027, d, d - 0.064);
    mass.loft(tie(0.927), tie(0.136), head + 0.26, head + 0.651, t.bronze);
    band(u - 0.079, u + 0.079, head + 0.576, head + 0.732, 0.268, t.silver);
  }
  // Fold the rim back under the hood. The two stays carry the load
  // above the glass without uprights on the brick approach.
  band(x - half - 0.32, x + half + 0.32, head, head + 0.18, 0.97, t.slate);
  band(x - half - 0.34, x + half + 0.34, head + 0.18, head + 0.26, 1, t.silver);
  band(x - half - 0.32, x + half + 0.32, head - 0.046, head, 0.97, t.bronze, 0.867);
  band(x - leaf, x + leaf, head - 0.03, head, 0.719, t.shop, 0.593);
}

// A narrow opening light above each fixed pane. The shop windows
// meet a low panelled base, while the parking side has higher sills.
export function shopLight({ band, panel }, x, span, sill, head, front, { panels = front } = {}) {
  const n = Math.round(span), pitch = span / n, l = x - span / 2, r = x + span / 2;
  if (!front) {
    band(l - 0.089, r + 0.089, sill - 0.124, sill, 0.182, t.precast);
    band(l - 0.09, r + 0.09, head, head + 0.151, 0.14, t.masonry[2]);
  }
  for (let j = 0; j < n; j++) {
    const a = l + pitch * j, mid = a + pitch / 2;
    if (j) band(a - 0.04, a + 0.04, sill, head, 0.135, t.slate);
    panel(mid - 0.019, mid + 0.019, head - 0.69, head, t.slate, 0.117);
    if (panels) {
      panel(a, a + pitch, 0.037, 0.324, t.bronze, 0.083);
      panel(a + 0.083, a + pitch - 0.083, 0.104, 0.259, t.slate, 0.096);
    }
  }
  band(l, r, head - 0.78, head - 0.69, 0.158, t.slate, 0.101);
}

// Three steel casements below a soldier course. Sill ends project
// past the jambs, stopping short of the pale piers between bays.
function casements(glass, f, x, width, sill, head, seed) {
  const { band, panel } = f, l = x - width / 2, r = x + width / 2;
  lights(glass, f, l, r, sill, head, 3, t.slate, seed);
  for (let j = 0; j <= 3; j++) {
    const u = l + width * j / 3;
    band(u - 0.044, u + 0.044, sill, head, 0.128, t.slate);
  }
  const rail = sill + (head - sill) * 0.66;
  band(l, r, rail, rail + 0.084, 0.148, t.slate);
  panel(l, r, sill + 0.68, sill + 0.719, t.slate, 0.098);
  return rail;
}

function soldierCourse({ band, panel }, x, width, head, depth = 0) {
  const l = x - width / 2, r = x + width / 2;
  band(l - 0.146, r + 0.146, head, head + 0.213, 0.126, t.masonry[2], -depth);
  const count = Math.round((width + 0.292) / 0.186);
  for (let i = 1; i < count; i++) {
    const u = l - 0.146 + i * (width + 0.292) / count;
    panel(u - 0.009, u + 0.009, head, head + 0.213, t.cornice, 0.138);
  }
  band(l - 0.18, r + 0.18, head + 0.213, head + 0.288, 0.187, t.precast);
}

export function shopSash(glass, f, x, width, dy, seed) {
  const sill = dy + 0.73, head = 2 * dy - 0.73;
  const l = x - width / 2, r = x + width / 2;
  casements(glass, f, x, width, sill, head, seed);
  f.band(l - 0.11, r + 0.11, sill - 0.13, sill, 0.18, t.lintel);
  soldierCourse(f, x, width, head);
}

// Cut only the storey above the Bute displays. The narrower openings
// share their axes with the storefronts and leave the awning stays
// on the solid strip of brick below the sills.
function buteUpper(mass, bricks, glass, ring, f, { base, top, tone, count, width }) {
  const { point, length, rect, band } = f;
  const pitch = length / count, depth = 0.46;
  const sill = top / 2 + 0.73, foot = sill - 0.064, head = top - 0.73;
  const back = face(mass, point(0, -depth), point(length, -depth));
  const outline = [ring[0]];
  const pier = (l, r) => brickFace(bricks, point(l), point(r), head, tone, foot,
    { rise: foot, offset: length - r });
  let start = 0;
  for (let j = 0; j < count; j++) {
    const x = (j + 0.5) * pitch, l = x - width / 2, r = x + width / 2;
    const a = point(l), b = back.point(l), c = back.point(r), d = point(r);
    outline.push(a, b, c, d);
    pier(start, l);
    start = r;
    brickFace(bricks, a, b, head, tone, sill, { rise: sill, offset: length - l - depth });
    brickFace(bricks, c, d, head, tone, sill, { rise: sill, offset: length - r });
    const rail = casements(glass, back, x, width, sill, head, j);
    back.band(l, r, head - 0.067, head, 0.147, t.slate);
    if (j % 2 === 0) {
      const half = width / 6 - 0.056;
      back.panel(x - half, x + half, rail, head, t.recess, 0.085);
      topLight(mass, back, x, half, rail, head);
    }
    soldierCourse(f, x, width, head, depth);

    // Each stone falls from the steel frame to a projecting drip.
    // Keep the two joints directly under the vertical mullions.
    for (let k = 0; k < 3; k++) {
      const left = l + k * width / 3 + (k === 0 ? -0.11 : 0.009);
      const right = l + (k + 1) * width / 3 + (k === 2 ? 0.11 : -0.009);
      const slab = out => rect(left, right, out, -depth);
      band(left, right, sill - 0.16, foot, 0.18, t.lintel);
      mass.loft(slab(0.18), slab(0.1 - depth), foot, sill, t.lintel, { cap: true });
    }
    back.band(l, r, sill, sill + 0.07, 0.143, t.slate);
  }
  pier(start, length);
  mass.block(ring, { base, top: foot, tone, soffit: true, edges: false });
  mass.block([...outline, ...ring.slice(1)], { base: foot, top: head, tone, edges: false });
  mass.block(ring, { base: head, top, tone, roof: t.roofs[1], edges: false });
  brickFace(bricks, ring[0], ring[1], foot, tone, base, { rise: base });
  brickFace(bricks, ring[0], ring[1], top, tone, head, { rise: head });
}

// Splay the two sidelights into the recess and hang the hood from
// the brickwork, leaving the full width of the sidewalk below it.
function recessedEntry(mass, glass, f, opening, x, half, head) {
  const { band, rect } = f;
  const [a, b, c, d] = opening;
  const door = face(mass, b, c);
  const leaf = door.length / 2;
  lights(glass, door, 0, door.length, 0.055, head, 2, t.bronze);
  doors(door, leaf, leaf, t.bronze);
  door.band(0, door.length, 0.94, 1.025, 0.119, t.bronze);
  door.band(0, door.length, 2.375, 2.43, 0.146, t.bronze);
  for (const side of [face(mass, a, b), face(mass, c, d)]) {
    const { length: w, band, panel } = side;
    lights(glass, side, 0, w, 0.45, head, 1, t.bronze);
    band(0, w, 0.025, 0.47, 0.103, t.bronze);
    panel(0.095, w - 0.095, 0.1, 0.35, t.slate, 0.116);
    band(0, w, 2.29, 2.43, 0.114, t.bronze);
    for (const u of [0, w]) band(u - 0.044, u + 0.044, 0.04, head, 0.128, t.bronze);
  }

  // A flush stone fan fills the cut in the footprint. Keep the
  // threshold grille behind the original building line.
  mass.block([f.point(x - half, 0), f.point(x + half, 0), d, c, b, a],
    { base: 0, top: 0.021, tone: t.precast, edges: false });
  band(x - 0.93, x + 0.93, 0.021, 0.034, -0.31, t.slate, -1.06);
  for (let j = 0; j < 8; j++) {
    const z = -0.368 - j * 0.089;
    band(x - 0.87, x + 0.87, 0.034, 0.04, z, t.silver, z - 0.027);
  }
  const l = x - half - 0.22, r = x + half + 0.22;
  band(l, r, head - 0.08, head + 0.12, 1.24, t.patina, -1.22);
  band(l - 0.04, r + 0.04, head + 0.12, head + 0.18, 1.29, t.bronze, -0.32);
  band(l, r, head - 0.09, head - 0.04, 1.25, t.lintel, 1.16);
  for (const u of [x - 0.83, x + 0.83]) {
    band(u - 0.39, u + 0.39, head - 0.125, head - 0.08, 0.51, t.bronze, 0.18);
    band(u - 0.33, u + 0.33, head - 0.139, head - 0.125, 0.46, t.shop, 0.23);
  }
  for (const u of [l + 0.22, r - 0.22]) {
    const tie = z => rect(u - 0.029, u + 0.029, z, z - 0.061);
    mass.loft(tie(1.17), tie(0.14), head + 0.18, head + 0.78, t.bronze);
    band(u - 0.091, u + 0.091, head + 0.71, head + 0.86, 0.19, t.silver);
    band(u - 0.043, u + 0.043, head - 0.14, head - 0.08, 1.18, t.bronze, -0.21);
  }
}

// Both brick fronts keep the upper windows over the original display
// bays. The Duke workshop has wider piers and a centre entrance.
function shopFront(mass, bricks, glass, ring, top, tone, { count, pier, bute = false }) {
  const f = face(mass, ring[0], ring[1]);
  const { band, point, length: w } = f;
  const pitch = w / count, half = pitch / 2 - pier, dy = top / 2;
  const door = Math.floor(count / 2);
  const head = 3.14, inset = 0.32, x = (door + 0.5) * pitch;
  const opening = [point(x - half, -inset), point(x - 0.97, -1.2),
    point(x + 0.97, -1.2), point(x + half, -inset)];
  const lower = [ring[0], point(0.24), point(0.24, -inset), ...opening,
    point(w - 0.24, -inset), point(w - 0.24), ...ring.slice(1)];
  mass.block(lower, { top: head, tone, edges: false });
  if (bute) buteUpper(mass, bricks, glass, ring, f, { base: head, top, tone, count, width: half * 1.58 });
  else {
    mass.block(ring, { base: head, top, tone, roof: t.roofs[1], soffit: true, edges: false });
    brickFace(bricks, ring[0], ring[1], top, tone, head, { rise: head });
  }
  recessedEntry(mass, glass, f, opening, x, half, head);

  const display = face(mass, point(0, -inset), point(w, -inset));
  for (let j = 0; j < count; j++) {
    const mid = pitch * (j + 0.5), l = mid - half, r = mid + half;
    if (!bute) factoryLight(mass, glass, f, mid, half * 1.58, dy + 0.73, dy - 1.46, j);
    if (j === door) continue;
    lights(glass, display, l, r, 0.42, head, 4, t.slate, j);
    shopLight(display, mid, 2 * half, 0.42, head, true);
    // Close the strip of ground exposed by setting the glass back.
    band(l, r, 0, 0.074, 0.024, t.cornice, -inset);
    band(l, r, 0.32, 0.42, 0.035, t.precast, -inset);
    band(l, r, head - 0.08, head, 0, t.bronze, -inset);
  }
  for (let j = 0; j <= count; j++) {
    const u = j * pitch, l = Math.max(0, u - pier), r = Math.min(w, u + pier);
    band(l, r, 0, head, 0, tone, -inset);
    brickFace(bricks, point(l), point(r), head, tone, 0, { offset: l });
    band(l, r, 0, 0.39, 0.04, t.cornice, -inset);
    if (j && j < count) {
      band(u - 0.16, u + 0.16, 0.39, 2.86, 0.038, t.precast);
      band(u - 0.22, u + 0.22, 2.86, head, 0.143, t.cornice);
      band(u - 0.16, u + 0.16, head, top - 0.23, 0.128, t.cornice);
    }
  }
  band(0, w, dy - 0.16, dy + 0.04, 0.25, t.precast);
  band(0, w, top - 0.23, top - 0.12, 0.19, t.cornice);
  band(0, w, top - 0.12, top + 0.04, 0.26, t.precast, -0.18);
  return f;
}

export function buteShops(mass, bricks, glass, ring, top, tone) {
  const { point, length: w } = shopFront(mass, bricks, glass, ring, top, tone, {
    count: 6, pier: 0.355, bute: true,
  });
  // The back wall is slightly skewed. Cut the two long sides of
  // the coping between the front and rear corners in one piece.
  const rear = face(mass, ring[2], ring[3]);
  const rim = d => [point(-d, d), point(w + d, d), rear.point(-d, d), rear.point(rear.length + d, d)];
  mass.block(rim(0.07), { holes: [rim(-0.18).reverse()], base: top + 0.04, top: top + 0.49, tone, edges: false });
  mass.block(rim(0.13), { holes: [rim(-0.23).reverse()], base: top + 0.49, top: top + 0.59,
    tone: t.slate, edges: false, soffit: true });
}

// Low roof lights over the two inner display bays, clear of the
// raised rear wing. The folded bars follow the fall to the front.
function roofLights(mass, { rect, band }, pitch, top) {
  for (const x of [1.5 * pitch, 3.5 * pitch]) {
    const curb = (r, near, far) => rect(x - r, x + r, -near, -far);
    band(x - 1.3, x + 1.3, top, top + 0.19, -4.8, t.slate, -15.2);
    band(x - 1.36, x + 1.36, top + 0.19, top + 0.26, -4.74, t.silver, -15.26);
    mass.loft(curb(1.24, 4.86, 15.14), curb(1.24, 15.02, 15.14),
      top + 0.26, top + 0.79, t.windows[2], { cap: true });
    for (let i = 0; i <= 6; i++) {
      const d = 4.86 + i * 10.16 / 6;
      const y = top + 0.26 + i * 0.53 / 6;
      band(x - 1.27, x + 1.27, y - 0.025, y + 0.055, 0.04 - d, t.slate, -d - 0.04);
    }
    for (const u of [x - 1.24, x, x + 1.24]) {
      const rib = (a, b) => rect(u - 0.038, u + 0.038, -a, -b);
      mass.loft(rib(4.82, 5.52), rib(14.99, 15.18), top + 0.26, top + 0.829, t.slate, { cap: true });
    }
  }
}

// The Duke sidewalk converges on the first pier. Pull the facade
// inside both returns, leaving the five bay axes on the same bearing.
export function dukeShops(mass, bricks, glass, outline, top, tone) {
  const street = face(mass, outline[0], outline[1]);
  const setback = 0.52, half = 1.98, pitch = street.length / 5;
  const ring = [street.point(0, -setback), street.point(street.length, -setback), ...outline.slice(2)];
  const f = shopFront(mass, bricks, glass, ring, top, tone, {
    count: 5, pier: pitch / 2 - half,
  });

  // A short stone landing joins the recessed pair to the old wall line.
  const x = f.length / 2;
  f.band(x - half, x + half, 0, 0.021, setback, t.precast);
  for (let j = 1; j < 5; j++) {
    const u = j * pitch;
    f.band(u - 0.23, u + 0.23, top - 0.72, top - 0.49, 0.186, t.masonry[2]);
    f.band(u - 0.28, u + 0.28, top - 0.49, top - 0.23, 0.231, t.cornice);
  }
  roofLights(mass, f, pitch, top);
  // Turn the brick parapet at each setback in the service yard.
  const runs = ring.map((a, i) => ({ wall: face(mass, a, ring[(i + 1) % ring.length]) }));
  runs.forEach(({ wall }, i) => {
    const band = curvedBands(mass, runs, i);
    band(0, wall.length, top + 0.04, top + 0.48, 0, tone, -0.27);
    brickFace(bricks, wall.point(0), wall.point(wall.length), top + 0.48, tone, top + 0.04, { rise: top + 0.04 });
    band(0, wall.length, top + 0.48, top + 0.58, 0.104, t.slate, -0.36);
  });
  return ring;
}

// The West Freemason district inventory describes one-storey brick
// shops with divided transoms on Bute. The two shop widths and the
// lower service wing follow the jogs in the Yarmouth footprint.
function buteDisplays(mass, bricks, glass, f, bays, tone, head, service) {
  const { point, band, length: w } = f;
  const depth = 0.39, back = face(mass, point(0, -depth), point(w, -depth));
  const cuts = [];
  const pier = (l, r) => {
    brickFace(bricks, point(l), point(r), head, tone, 0, { offset: w - r });
    band(l, r, 0, 0.26, 0.058, t.cornice);
  };
  let start = 0;
  for (const [j, [l, r, door]] of bays.entries()) {
    const x = (l + r) / 2, half = (r - l) / 2;
    pier(start, l);
    start = r;
    const a = point(l), b = back.point(l), c = back.point(r), d = point(r);
    for (const [p, q] of [[a, b], [c, d]]) brickFace(bricks, p, q, head, tone, 0, { offset: w - r });
    if (door) {
      const opening = [b, point(x - 0.97, -1.2), point(x + 0.97, -1.2), c];
      cuts.push(a, ...opening, d);
      recessedEntry(mass, glass, f, opening, x, half, head);
      continue;
    }
    cuts.push(a, b, c, d);
    const sill = service ? 1.45 : 0.52;
    if (service) {
      const rail = casements(glass, back, x, r - l, sill, head, j);
      const vent = half / 3 - 0.056;
      back.panel(x - vent, x + vent, rail, head, t.recess, 0.085);
      topLight(mass, back, x, vent, rail, head);
      soldierCourse(f, x, r - l, head, depth);
    } else {
      lights(glass, back, l, r, sill, head, Math.round(r - l), t.slate, j);
      shopLight(back, x, r - l, sill, head, true, { panels: false });
      for (const u of [l, r]) back.band(u - 0.041, u + 0.041, sill, head, 0.16, t.slate);
    }
    band(l, r, 0, sill - 0.12, 0, tone, -depth);
    band(l, r, 0, 0.26, 0.058, t.cornice);
    brickFace(bricks, a, d, sill - 0.12, tone, 0, { offset: w - r });
    band(l - 0.07, r + 0.07, sill - 0.12, sill, 0.13, t.precast, -depth);
    band(l, r, head - 0.09, head, 0, t.bronze, -depth);
  }
  pier(start, w);
  return cuts;
}

// Joint the stone from the display base to the herringbone. Turn it
// through the setback by the crossing without lifting the ramp.
function buteApron(mass, runs) {
  const flags = (i, near, far, left, right) => {
    const { length, point } = runs[i].wall;
    const n = Math.ceil(length / 1.55);
    const at = (t, d) => point(length * t + d * (left * (1 - t) + right * t), d * (near * (1 - t) + far * t));
    for (let j = 0; j < n; j++) {
      const l = (j + 0.008) / n, r = (j + 0.992) / n;
      mass.block([at(l, 1), at(r, 1), at(r, 0), at(l, 0)],
        { top: 0.017, tone: t.roofs[2], edges: false });
    }
  };
  flags(3, 1.23, 1.23, 0, 2.35);
  flags(4, 2.35, 2.35, -1.23, 1.43);
  flags(5, 1.43, 1.19, -2.35, 0.72);
  flags(6, 0.72, 0.61, -1.19, 0);
  flags(0, 1.02, 0.87, 0, 0);

  // Drop the parking curb before the brick walk and rear landing.
  const { length, rect } = runs[4].wall;
  const lip = (l, r) => rect(l, r, 2.56, 2.34);
  mass.loft(lip(-0.74, length), lip(0, length - 0.74), 0, 0.13, t.precast, { cap: true });
}

export function yarmouthShops(mass, bricks, glass, decks, ring) {
  const runs = ring.map((a, i) => ({ wall: face(mass, a, ring[(i + 1) % ring.length]) }));
  const street = runs[5].wall, mid = street.length / 2;
  const head = 3.26, roof = 3.69, tone = t.masonry[2];
  const bays = new Map([
    [5, [[0.64, mid - 3.93], [mid - 3.37, mid - 0.42, true],
      [mid + 0.42, mid + 3.37, true], [mid + 3.93, street.length - 0.64]]],
    [6, [[0.64, 3.21], [3.69, 6.21]]],
    [0, [[1.18, 5.54]]],
    [1, [[0.87, 3.94], [4.51, 6.87]]],
    [2, [[1.31, 4.58]]],
    [3, [[2.61, 5.95, true]]],
    [4, [[1.08, 3.64], [4.26, 6.89]]],
  ]);
  const outline = [];
  for (const [i, { wall }] of runs.entries()) {
    const { length: w, point } = wall;
    outline.push(ring[i]);
    if (bays.has(i)) outline.push(...buteDisplays(mass, bricks, glass, wall, bays.get(i), tone, head, i === 2 || i === 4));
    else brickFace(bricks, point(0), point(w), head, tone, 0, { offset: 0 });

    // Keep the rear coping low. Return the higher street parapet
    // around both public faces and step down at the side entrance.
    const top = i >= 4 ? 4.48 : 4.15;
    const band = curvedBands(mass, runs, i);
    band(0, w, roof, top, 0, tone, -0.25);
    brickFace(bricks, point(0), point(w), top, tone, head, { rise: head });
    band(0, w, top, top + 0.084, 0.066, t.bronze, -0.29);
    band(0, w, top + 0.084, top + 0.197, 0.128, t.precast, -0.33);
  }
  mass.block(outline, { top: head, tone: t.recess, edges: false });
  mass.block(ring, { base: head, top: roof, tone, roof: t.roofs[1], soffit: true, edges: false });
  roofSheets(decks, ring, roof + 0.024, 5);
  plantScreen(mass, decks, street.rect(3.2, 6.64, -4.17, -6.14), roof, 1.13);
  for (const i of [2, 4]) rainLeader(mass, runs[i].wall, 0.53, roof, 0.22, t.bronze);
  buteApron(mass, runs);
}
