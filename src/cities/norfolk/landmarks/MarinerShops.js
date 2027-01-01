import { FRONTAGE as t } from '../materials.js';
import { edgeFrame } from './Frontage.js';
import { brickFace, face } from './StreetFront.js';

// Share the bay centres with the paths to the alternating pairs of doors.
export const shopCount = width => Math.max(1, Math.round(width / 5.9));

// Raise the parapet over the two projecting shops on Wood. Fold the
// coping through both small jogs and return it onto the lower roof.
export function woodParapet(mass, bricks, ring, top) {
  const run = ring.slice(4, 12);
  const angles = run.slice(1).map(([x, z], i) => Math.atan2(z - run[i][1], x - run[i][0]));
  const joints = run.slice(1, -1).map(([x, z], i) => {
    const a = angles[i], b = angles[i + 1];
    const k = 1 / (1 + Math.cos(a - b));
    return d => [x + d * k * (Math.sin(a) + Math.sin(b)), z - d * k * (Math.cos(a) + Math.cos(b))];
  });
  const back = edgeFrame(ring[5], ring[4]), front = edgeFrame(ring[10], ring[11]);
  const line = d => [back.point(1.12, -d), ...joints.map(at => at(d)), front.point(1.12, d)];
  const course = (low, high, out, tone, inside = out) => {
    const loop = [...line(out), ...line(-inside).reverse()];
    mass.block(loop, { base: top + low, top: top + high, tone, edges: false, soffit: true });
  };
  course(-0.83, -0.53, 0.25, t.cornice);
  course(-0.53, 0.16, 0.18, t.precast, 0.29);
  course(0.16, 0.31, 0.29, t.slate, 0.36);
  course(0.31, 1.05, 0.16, t.masonry[2]);
  course(1.05, 1.17, 0.24, t.precast);
  course(1.17, 1.25, 0.28, t.slate);
  const wall = line(0.16);
  for (let i = 1; i < wall.length; i++) {
    brickFace(bricks, wall[i - 1], wall[i], top + 1.05, t.masonry[2], top + 0.31);
  }
}

// Deep transoms above the existing display glass. Carry the shade
// on thin steel stays and keep both ends above a walker's head.
export function displayBay(mass, f, x, width, door, frame, glass) {
  const { band, panel, rect } = f;
  const l = x - width / 2, r = l + width;
  const n = door ? 4 : Math.round(width / 1.4);
  for (let j = 0; j < n; j++) {
    const a = l + j * width / n, b = l + (j + 1) * width / n;
    const u = (a + b) / 2;
    // On Wood and Bute, fit the reflective panes inside the existing
    // coloured shop frames. Keep the kick panels and pulls in front.
    if (glass) {
      const leaf = door && (j === 1 || j === 2);
      glass.panel(f.point(a + 0.067), f.point(b - 0.067), leaf ? 0.29 : 0.49, 2.718,
        t.windows[j % 3], 0.116, t.sky);
      glass.panel(f.point(a + 0.067), f.point(b - 0.067), 2.86, 3.72, t.lancet, 0.116, t.sky);
      if (j) band(a - 0.04, a + 0.04, 0.08, 3.78, 0.159, frame, 0.06);
      band(a + 0.022, b - 0.022, 2.313, 2.406, 0.153, frame, 0.061);
      if (leaf) {
        const pull = j === 1 ? b - 0.18 : a + 0.18;
        band(pull - 0.027, pull + 0.027, 0.929, 1.56, 0.226, t.silver, 0.187);
        for (const y of [0.953, 1.476]) band(pull - 0.046, pull + 0.046, y, y + 0.057, 0.206, frame);
      }
    }
    panel(u - 0.026, u + 0.026, 2.85, 3.78, frame, 0.144);
    if (door && (j === 1 || j === 2)) {
      panel(a, b, 0.1, 0.28, t.silver, 0.137);
      panel(a, b, 0.91, 0.99, t.bronze, 0.14);
    } else {
      band(a, b, 0.04, 0.43, 0.149, frame);
      panel(a + 0.094, b - 0.094, 0.14, 0.35, t.recess, 0.158);
      band(a, b, 0.4, 0.49, 0.206, t.precast);
    }
  }
  band(l, r, 2.75, 2.84, 0.175, frame);
  const depth = door ? 1.64 : 0.89;
  for (const d of [l + 0.18, r - 0.18]) {
    const stay = z => rect(d - 0.031, d + 0.031, z, z - 0.075);
    mass.loft(stay(depth - 0.07), stay(0.128), 3.36, 3.97, t.slate);
    band(d - 0.09, d + 0.09, 3.03, 3.11, depth - 0.1, t.bronze);
  }
  if (glass) {
    band(l - 0.148, r + 0.148, 3.085, 3.141, depth + 0.018, t.silver, depth - 0.061);
    for (const a of [l, r]) {
      band(a - 0.069, a + 0.069, 0.086, 3.89, 0.191, frame);
      band(a - 0.093, a + 0.093, 0.021, 0.503, 0.229, t.precast);
    }
  }
  if (door) band(x - 0.44, x + 0.44, 3.057, 3.11, 1.21, t.lintel, 0.97);
}

export function pairedSills(f, x, pitch, sill, wood) {
  const { band, panel } = f;
  const radius = pitch * 0.343;
  band(x - radius - 0.12, x + radius + 0.12, sill - 0.14, sill, 0.204, t.precast);
  band(x - radius - 0.12, x + radius + 0.12, sill + 1.98, sill + 2.18, 0.168, wood ? t.masonry[1] : t.lintel);
  for (const s of [-1, 1]) {
    const a = x + s * pitch * 0.206;
    for (const u of [a - pitch * 0.132, a + pitch * 0.132]) {
      band(u - 0.038, u + 0.038, sill, sill + 1.99, 0.132, t.lintel);
    }
    if (wood) panel(a - 0.031, a + 0.031, sill, sill + 1.97, t.lintel, 0.134);
  }
}

// Turn the fixed glass and raised patina panels from the lamp piers
// back to the door jambs. Use each return's true width for the sill.
function sidelight(mass, glass, a, b) {
  const { length: w, band, panel, point } = face(mass, a, b);
  panel(0, w, 0.49, 2.34, t.bronze, 0.034);
  glass.panel(point(0.035), point(w - 0.035), 0.548, 2.31, t.windows[2], 0.056, t.sky);
  band(0, w, 1.9, 1.961, 0.093, t.bronze, 0.03);
  band(0, w, 0, 0.49, 0.089, t.bronze);
  panel(0.074, w - 0.074, 0.112, 0.389, t.patina, 0.098);
  band(0, w, 0.467, 0.548, 0.106, t.precast);
}

// Four bays on each return. The third bay facing Fenchurch has a
// wider, deeper entrance below an ordinary pair of windows. Use the
// same openings for the rendered shell, brickwork and glazing.
const windowBack = -0.245;
export function marinerLayout({ length }, hasEntry = false) {
  const pitch = length / 4, width = pitch - 0.59;
  const bays = Array.from({ length: 4 }, (_, i) => {
    const x = (i + 0.5) * pitch, l = x - width / 2, r = x + width / 2;
    const entry = hasEntry && i === 2
      ? { x, width: width + 0.08, l: l - 0.04, r: r + 0.04, back: -0.94 }
      : null;
    return { x, l, r, entry };
  });
  return { pitch, width, bays };
}

export function marinerFootprint(ring) {
  const side = edgeFrame(ring[2], ring[3]), court = edgeFrame(ring[3], ring[0]);
  const cuts = (f, hasEntry) => marinerLayout(f, hasEntry).bays.flatMap(bay => {
    const { l, r, back = windowBack } = bay.entry ?? bay;
    return [f.point(l), f.point(l, back), f.point(r, back), f.point(r)];
  });
  return [ring[0], ring[1], ring[2], ...cuts(side, true), ring[3], ...cuts(court)];
}

// A flush stone border and a dark inset run from the door saddle
// to the brick apron. Keep the entire pattern inside the lamp piers.
function entryPaving(mass, { band, point }, { x, l, r, back }) {
  band(l, r, 0, 0.012, 0.49, t.precast, back);
  band(l + 0.14, r - 0.14, 0.012, 0.016, 0.36, t.slate, back + 0.23);
  const d = (back + 0.23 + 0.36) / 2, step = (r - l) / 8;
  for (let i = -2; i <= 2; i++) {
    const u = x + i * step;
    const tile = [point(u, d + step), point(u + step * 0.46, d),
      point(u, d - step), point(u - step * 0.46, d)];
    mass.block(tile, { base: 0.016, top: 0.019, tone: i % 2 ? t.cornice : t.patina, edges: false });
  }
}

export function marinerEntry(mass, glass, f, entry) {
  const { band, panel, point, rect } = f;
  const { x, width, l, r, back } = entry;
  const pane = width / 4, reveal = 0.46;
  band(l, r, 2.34, 2.431, reveal + 0.09, t.bronze);
  band(l, r, 2.321, 2.34, reveal, t.cornice, back);
  // Line up the two inset soffit lights with the door leaves.
  for (const u of [x - pane / 2, x + pane / 2]) {
    band(u - 0.22, u + 0.22, 2.292, 2.321, -0.06, t.bronze, -0.51);
    band(u - 0.171, u + 0.171, 2.284, 2.292, -0.11, t.shop, -0.46);
  }
  entryPaving(mass, f, entry);
  band(l, r, 2.431, 3.1, reveal, t.bronze);
  band(l, r, 2.75, 2.815, reveal + 0.067, t.bronze, reveal);
  for (let i = 0; i < 4; i++) {
    const a = l + i * pane, b = a + pane, centre = (a + b) / 2;
    glass.panel(point(a + 0.051), point(b - 0.051), 2.431, 3.052, t.lancet, reveal + 0.019, t.sky);
    band(centre - 0.021, centre + 0.021, 2.431, 3.076, reveal + 0.049, t.bronze, reveal);
    if (i) band(a - 0.045, a + 0.045, 2.431, 3.1, reveal + 0.081, t.bronze, reveal);
  }
  const door = face(mass, point(0, back), point(f.length, back));
  door.panel(x - pane, x + pane, 0.016, 2.34, t.bronze, 0.046);
  door.band(x - 0.045, x + 0.045, 0.016, 2.34, 0.127, t.bronze);
  for (const s of [-1, 1]) {
    const jamb = x + s * pane, outer = x + s * (width / 2 - 0.071);
    const inner = point(jamb, back), end = point(outer, reveal);
    sidelight(mass, glass, s < 0 ? end : inner, s < 0 ? inner : end);
    band(outer - 0.048, outer + 0.048, 0, 3.1, reveal + 0.083, t.bronze);
    door.band(jamb - 0.049, jamb + 0.049, 0, 2.34, 0.122, t.bronze);
    const a = Math.min(x, jamb), b = Math.max(x, jamb);
    glass.panel(door.point(a + 0.051), door.point(b - 0.051), 0.383, 2.28, t.windows[2], 0.068, t.sky);
    door.band(a + 0.04, b - 0.04, 0.016, 0.383, 0.11, t.bronze);
    door.panel(a + 0.087, b - 0.087, 0.089, 0.314, t.silver, 0.121);
    door.band(a + 0.04, b - 0.04, 0.91, 0.993, 0.116, t.bronze);
    const pull = x + s * 0.143;
    for (const y of [0.954, 1.51]) {
      door.band(pull - 0.052, pull + 0.052, y - 0.044, y + 0.044, 0.121, t.bronze, 0.058);
    }
    door.band(pull - 0.03, pull + 0.03, 0.89, 1.574, 0.144, t.silver, 0.112);
  }
  door.band(x - pane, x + pane, 0, 0.021, 0.23, t.silver);

  // Fold the hood around the two lamp piers. Keep the ties and
  // recessed soffit lights between the door swing and the cornice.
  const half = width / 2 + 0.15;
  band(x - half, x + half, 3.1, 3.32, 1.62, t.slate);
  band(x - half, x + half, 3.32, 3.39, 1.64, t.cornice);
  band(x - half, x + half, 3.095, 3.163, 1.66, t.patina, 1.59);
  band(x - half, x + half, 3.217, 3.264, 1.643, t.precast, 1.616);
  for (const s of [-1, 1]) {
    const end = x + s * half, stay = x + s * (width / 2 - 0.18);
    band(end - 0.023, end + 0.023, 3.095, 3.163, 1.65, t.patina);
    const tie = d => rect(stay - 0.029, stay + 0.029, d, d - 0.067);
    mass.loft(tie(1.561), tie(0.508), 3.379, 3.747, t.bronze);
    band(stay - 0.092, stay + 0.092, 3.028, 3.1, 1.54, t.bronze);
    const light = x + s * pane;
    band(light - 0.237, light + 0.237, 3.049, 3.1, 1.24, t.bronze, 0.794);
    band(light - 0.174, light + 0.174, 3.021, 3.049, 1.182, t.shop, 0.852);
    const pier = x + s * (width / 2 + 0.072);
    band(pier - 0.137, pier + 0.137, 0.11, 3.09, reveal + 0.06, t.precast);
    band(pier - 0.164, pier + 0.164, 0, 0.5, reveal + 0.092, t.cornice);
    band(pier - 0.162, pier + 0.162, 2.93, 3.1, reveal + 0.113, t.cornice);
    band(pier - 0.091, pier + 0.091, 1.53, 2.39, reveal + 0.134, t.bronze, reveal);
    panel(pier - 0.064, pier + 0.064, 1.62, 2.3, t.shop, reveal + 0.146, t.lintel);
    for (const y of [1.58, 2.3]) {
      band(pier - 0.108, pier + 0.108, y, y + 0.04, reveal + 0.174, t.bronze, reveal + 0.06);
    }
  }
}

// A single mitre joins the two court elevations. Offset both faces
// by the same perpendicular distance, including behind the parapet.
export function returnBands(mass, side, court, top, { bays }) {
  const w = side.length, end = court.length;
  const { l, r } = bays.find(bay => bay.entry).entry;
  const { band } = side;
  const corner = court.point(0), p = side.point(w, 1), q = court.point(0, 1);
  const dx = p[0] + q[0] - 2 * corner[0], dz = p[1] + q[1] - 2 * corner[1];
  const scale = 2 / (dx * dx + dz * dz);
  const joint = d => [corner[0] + dx * scale * d, corner[1] + dz * scale * d];
  const fold = (base, high, depth, tone, back = 0, start = 0, finish = end) => {
    const strip = [side.point(start, depth), joint(depth), court.point(finish, depth),
      court.point(finish, back), joint(back), side.point(start, back)];
    mass.block(strip, { base, top: high, tone, soffit: true, edges: false });
  };
  // Close the seam between the two brick skins with a narrow pier.
  // Its foot stops short of both display sills.
  fold(0, 0.54, 0.235, t.cornice, 0, w - 0.21, 0.21);
  fold(0.54, top - 1.13, 0.205, t.masonry[2], 0, w - 0.147, 0.147);
  fold(top - 1.13, top - 0.72, 0.268, t.precast, 0, w - 0.22, 0.22);
  band(0, l, 0, 0.44, 0.1, t.cornice);
  fold(0, 0.44, 0.1, t.cornice, 0, r);
  fold(3.632, 3.68, 0.581, t.patina, 0.49);
  fold(3.68, 4.02, 0.55, t.slate);
  fold(4.02, 4.13, 0.59, t.precast);
  fold(7.41, 7.53, 0.183, t.cornice);
  fold(top - 0.88, top - 0.65, 0.24, t.masonry[2]);
  fold(top - 0.68, top - 0.55, 0.34, t.cornice);
  fold(top - 0.63, top + 0.12, 0.26, t.lintel, -0.29);
  fold(top + 0.12, top + 0.29, 0.36, t.slate, -0.36);

  // Step the two end bays up together at the Fenchurch corner.
  // Carry each coping round the skew joint, lower than the entrance
  // tower, and set its back flashing on the existing roof.
  fold(top + 0.025, top + 0.094, -0.29, t.slate, -0.58, w * 0.75, end * 0.25);
  const shoulder = (low, high, depth, tone, inset) =>
    fold(top + low, top + high, depth, tone, -depth, w * 0.75 + inset, end * 0.25 - inset);
  shoulder(0.29, 0.67, 0.186, t.masonry[0], 0);
  shoulder(0.67, 0.75, 0.255, t.precast, -0.058);
  shoulder(0.75, 0.82, 0.29, t.slate, -0.081);
  shoulder(0.82, 1.11, 0.174, t.masonry[2], 0.91);
  shoulder(1.11, 1.19, 0.231, t.precast, 0.87);
  shoulder(1.19, 1.26, 0.272, t.slate, 0.83);
  for (const [wall, start] of [[side, w * 0.75], [court, 0]]) {
    const pitch = wall.length / 4;
    for (let i = 1; i < 6; i++) {
      const u = start + i * pitch / 6;
      wall.band(u - 0.073, u + 0.073, top + 0.29, top + 0.67, 0.234, t.masonry[2], 0.18);
    }
  }
}

// Paired bronze frames sit between the canopy and the upstairs sill.
// Follow each wall's own bay spacing around the bend.
export function marinerSpandrel({ panel }, centre, pitch) {
  const quarter = (pitch - 0.82) / 4, half = quarter - 0.045;
  for (const s of [-1, 1]) {
    const u = centre + s * quarter;
    panel(u - half, u + half, 4.211, 4.827, t.bronze, 0.132);
    panel(u - half + 0.079, u + half - 0.079, 4.285, 4.754, t.patina, 0.143);
  }
}

// Keep the stall risers and spandrels on the street line. Return the
// bond down the jambs to the metal frames and slope each sill outwards.
function returnWall(mass, bricks, f, top, bays) {
  const { point, band, rect } = f, tone = t.masonry[0];
  const wall = (l, r, base, high, back = 0) => {
    if (back) band(l, r, base, high, 0, tone, back);
    brickFace(bricks, point(l), point(r), high, tone, base, { offset: -r, rise: base });
  };
  const opening = (l, r, sill, head) => {
    // Meet the outer face of the brick veneer at both arrises.
    brickFace(bricks, point(l, 0.017), point(l, windowBack), head, tone, sill,
      { offset: -l + windowBack, rise: sill });
    brickFace(bricks, point(r, windowBack), point(r, 0.017), head, tone, sill,
      { offset: -r - 0.017, rise: sill });
    const slab = d => rect(l - 0.11, r + 0.11, d, windowBack);
    band(l - 0.11, r + 0.11, sill - 0.13, sill - 0.044, 0.18, t.lintel, windowBack);
    mass.loft(slab(0.18), slab(windowBack + 0.057), sill - 0.044, sill, t.lintel, { cap: true });
    // A metal shoe seats the mullions on the sloping stone.
    band(l, r, sill - 0.014, sill + 0.061, windowBack + 0.15, t.slate, windowBack);
    band(l, r, head - 0.061, head, windowBack + 0.15, t.slate, windowBack);
  };
  let start = 0;
  for (const bay of bays) {
    const { l, r, entry } = bay;
    const cut = entry ?? bay;
    wall(start, cut.l, 0, top);
    if (entry) {
      wall(entry.l, entry.r, 2.34, 5, entry.back);
      wall(entry.l, l, 5, 7.18, entry.back);
      wall(r, entry.r, 5, 7.18, entry.back);
      band(l, r, 5, 7.18, windowBack, tone, entry.back);
    } else {
      wall(l, r, 0, 0.62, windowBack);
      opening(l, r, 0.74, 3.3);
      wall(l, r, 3.3, 5, windowBack);
    }
    opening(l, r, 5.12, 7.18);
    wall(cut.l, cut.r, 7.18, top, cut.back ?? windowBack);
    start = cut.r;
  }
  wall(start, f.length, 0, top);
  return face(mass, point(0, windowBack), point(f.length, windowBack));
}

// Brick piers and blind panels above the upper lights turn around
// the two Mariner returns. Keep the original corner tower intact.
export function marinerBays(mass, bricks, f, top, { pitch, bays }) {
  const inset = returnWall(mass, bricks, f, top, bays);
  const { band, point } = f;
  for (const [i, { x: centre }] of bays.entries()) {
    const a = i * pitch, b = a + pitch;
    // Recess the paired upper lights behind a deep brick reveal.
    band(a + 0.23, b - 0.23, 4.92, 5.05, 0.23, t.cornice);
    inset.band(centre - 0.055, centre + 0.055, 5.12, 7.18, 0.146, t.slate);
    for (const u of [a + 0.26, b - 0.26]) {
      band(u - 0.067, u + 0.067, 5.04, 7.18, 0.184, t.masonry[2]);
    }
    for (let k = 0; k < 6; k++) {
      const u = a + (k + 0.5) * pitch / 6;
      band(u - 0.11, u + 0.11, top - 0.49, top - 0.23, 0.338, t.precast, 0.24);
    }
    for (const x of [a + 0.36, b - 0.36]) {
      band(x - 0.13, x + 0.13, 3.38, 3.7, 0.46, t.slate);
      band(x - 0.08, x + 0.08, 4.13, 4.92, 0.145, t.masonry[2]);
    }
    marinerSpandrel(f, centre, pitch);
    band(a + 0.2, b - 0.2, 7.18, 7.4, 0.194, t.lintel);
    // Set the brick field behind a raised border. The fluted key
    // above each mullion repeats the relief on the main corner.
    const l = a + 0.37, r = b - 0.37, high = top - 1.19, mid = (7.86 + high) / 2;
    for (const y of [7.86, high - 0.13]) band(l, r, y, y + 0.13, 0.117, t.masonry[2]);
    for (const u of [l, r - 0.16]) band(u, u + 0.16, 7.99, high - 0.13, 0.117, t.masonry[2]);
    band(centre - 0.151, centre + 0.151, 7.23, 7.59, 0.237, t.precast);
    for (let k = -2; k <= 2; k++) {
      const u = centre + k * 0.23, h = 0.328 - Math.abs(k) * 0.084;
      band(u - 0.064, u + 0.064, mid - h, mid + h, 0.172, t.masonry[1]);
    }
    if (i) {
      band(a - 0.147, a + 0.147, 0.14, top - 0.52, 0.205, t.masonry[2]);
      brickFace(bricks, point(a - 0.147, 0.205), point(a + 0.147, 0.205),
        top - 1.13, t.masonry[2], 0.54, { rise: 0.54 });
      band(a - 0.21, a + 0.21, 0, 0.54, 0.235, t.cornice);
      band(a - 0.22, a + 0.22, top - 1.13, top - 0.72, 0.268, t.precast);
    }
  }
  return inset;
}
