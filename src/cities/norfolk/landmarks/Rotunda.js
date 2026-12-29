import { roofSheets } from './parts.js';
import { drumSill, entryPaving, pierLights } from './RotundaBase.js';
import { STREET } from './Podium.js';
import { FRONTAGE } from '../materials.js';
import { brickFace, face } from './StreetFront.js';

const { tires, recess, slate, windows, officeGlass, sky, silver, cornice, masonry, roofs, bronze } = FRONTAGE;

// The painted shafts and the rolled edges are a warmer grey than
// the infill panels. The latter sit back behind the column line.
const concrete = roofs[1];

// Split each tall opening into two sashes with narrow fixed sidelights.
// Carry the meeting post through the vents and out to the reveal.
function pairedWindows(glass, f, bottom, top, seed, terrace = false) {
  const { length: w, point, panel, band } = f;
  const mid = w / 2, jamb = w * 0.146;
  const low = bottom + 0.095, high = top - 0.078;
  const rail = top - 0.54;
  panel(0, w, bottom, top, tires, 0);
  for (const [a, b] of [[0, jamb], [jamb, mid], [mid, w - jamb], [w - jamb, w]]) {
    const tint = officeGlass[(seed + (a < mid ? 0 : 1)) % 4];
    glass.panel(point(a + 0.026), point(b - 0.026), low, high, tint, 0.039, sky);
  }
  for (const x of [jamb, w - jamb]) panel(x - 0.029, x + 0.029, low, high, tires, 0.069);
  for (const x of [0, w]) band(x - 0.051, x + 0.051, bottom, top, 0.135, tires);
  band(mid - 0.086, mid + 0.086, bottom, top, 0.145, tires);
  panel(mid - 0.058, mid + 0.058, bottom, top, slate, 0.152);
  band(0, w, rail, rail + 0.078, 0.094, tires);
  if (!terrace) {
    const sill = bottom + 0.526;
    band(0, w, sill, sill + 0.079, 0.105, tires);
    for (const [a, b] of [[jamb, mid], [mid, w - jamb]]) {
      for (const x of [a + 0.066, b - 0.066]) panel(x - 0.024, x + 0.024, sill + 0.078, rail, slate, 0.084);
      panel(a, b, rail - 0.042, rail, slate, 0.084);
    }
  }
}

// Beam ends on either side of the tall centre light. Turn the cast
// stone around the reveal and slope the lower arris back to a drip.
function beamEnd(mass, { rect, band }, l, r, front, back) {
  const trim = rect(l, r, front, back);
  mass.loft(rect(l + 0.031, r - 0.031, front - 0.046, back), trim,
    4.08, 4.139, FRONTAGE.stone, { soffit: true });
  band(l, r, 4.139, 4.495, front, FRONTAGE.precast, back);
  band(l, r, 4.495, 4.52, front - 0.023, cornice, back);
  band(l, r, 4.52, 4.62, front + 0.015, FRONTAGE.precast, back);
  band(l + 0.032, r - 0.032, 4.061, 4.08, front - 0.049, cornice, front - 0.094);
}

// The boulevard lobby has a single tall screen behind the brick
// returns. Split the fanlight above the doors, leaving the sides fixed.
function boulevardEntry(mass, glass, f, doors, depth) {
  const { band, length: w } = f;
  const { length, rect } = doors;
  const mid = length / 2, leaf = length / 4;
  doors.panel(0, length, 0.05, 4.08, tires, 0);
  for (let i = 0; i < 4; i++) {
    const a = i * leaf, b = a + leaf;
    glass.panel(doors.point(a + 0.057), doors.point(b - 0.057), 0.15, 3.98,
      windows[2], 0.036, i ? officeGlass[(i + 2) % 4] : sky);
    if (i % 2) doors.band(a - 0.045, a + 0.045, 0.08, 4.05, 0.114, tires);
  }
  // Set the two leaves inside the taller fixed panes. The header
  // projects just beyond their meeting stiles below the transom.
  doors.band(leaf, length - leaf, 2.36, 2.47, 0.189, recess, 0.074);
  for (const u of [leaf, length - leaf]) {
    doors.band(u - 0.053, u + 0.053, 0.15, 2.39, 0.163, tires);
    doors.panel(u - 0.014, u + 0.014, 0.15, 2.39, slate, 0.17);
  }
  for (const u of [0, length]) doors.band(u - 0.065, u + 0.065, 0.05, 4.08, 0.14, tires);
  doors.band(0, length, 2.41, 2.51, 0.128, tires);
  doors.band(0, length, 2.77, 2.816, 0.11, recess);
  doors.band(mid - 0.093, mid + 0.093, 0.15, 4.08, 0.136, tires);
  doors.panel(mid - 0.012, mid + 0.012, 0.15, 4.08, slate, 0.14);
  doors.band(mid - leaf, mid + leaf, 0.13, 0.158, 0.31, silver);
  for (const side of [-1, 1]) {
    const x = mid + side * leaf / 2, u = mid + side * 0.196;
    const a = x - leaf / 2 + 0.058, b = x + leaf / 2 - 0.058;
    doors.band(a, b, 0.15, 0.32, 0.094, slate);
    doors.panel(a, b, 0.16, 0.28, silver, 0.106);
    // Short bent pulls return into the wide meeting stiles.
    const grip = (v, d) => rect(v - 0.018, v + 0.018, d + 0.019, d - 0.019);
    for (const sign of [-1, 1]) {
      const y = 1.17 + sign * 0.162;
      const ends = [grip(u, 0.23), grip(u - side * 0.096, 0.123)];
      if (sign < 0) ends.reverse();
      mass.loft(...ends, y - 0.026, y + 0.026, silver, { cap: true, soffit: true });
    }
    doors.band(u - 0.018, u + 0.018, 1.034, 1.306, 0.249, silver, 0.211);
  }

  // Paired pale beam ends bound the higher ceiling over the centre.
  band(0, w, 4.08, 4.62, depth + 0.03, FRONTAGE.stone, -2.48);
  band(1.19, w - 1.19, 4.52, 4.62, 0.15, FRONTAGE.precast, depth);
  for (const a of [0.18, w - 1.19]) beamEnd(mass, f, a, a + 1.01, 0.135, depth + 0.032);
  // The raised centre soffit lines up with the two door leaves.
  doors.band(leaf, length - leaf, 4.01, 4.093, 0.165, tires);
  for (const a of [leaf, mid]) doors.band(a + 0.014, a + leaf - 0.014, 4.479, 4.52,
    0.11 - depth, cornice, 0.035);
  for (const wall of [
    face(mass, f.point(0.18, 0), f.point(0.18, depth)),
    face(mass, f.point(w - 0.18, depth), f.point(w - 0.18, 0)),
  ]) {
    const u = wall.length / 2;
    wall.band(u - 0.089, u + 0.089, 1.79, 2.1, 0.075, tires);
    wall.band(u - 0.071, u + 0.071, 1.825, 2.07, 0.2, FRONTAGE.lintel, 0.071);
    for (const y of [1.81, 1.93, 2.035]) wall.band(u - 0.094, u + 0.094, y, y + 0.045, 0.23, tires, 0.06);
  }
  entranceBlade(mass, f);
}

// Fold the dark blade back into the brick piers. Lay out the metal
// trays from the same chords as the curved front so the seams meet.
function entranceBlade(mass, { point, length: w, band }) {
  const bow = (j, d) => {
    const u = j / 8 - 1;
    return point(w / 2 + u * (w / 2 + 0.46), 0.21 + 0.58 * (1 - u * u) + d);
  };
  const arc = d => Array.from({ length: 17 }, (_, j) => bow(j, d));
  const back = j => point(-0.46 + (w + 0.92) * j / 16, -0.24);
  const shell = (ring, base, top, tone) =>
    mass.block(ring, { base, top, tone, soffit: true, edges: false });
  shell([...arc(-0.056), back(16), back(0)], 3.028, 3.343, tires);
  // Eight separate soffit panels within the hem, with a dark gap
  // between panels. Set the two recessed lights on the wider trays.
  for (let i = 0; i < 16; i += 2) {
    const l = i + 0.021, r = i + 2 - 0.021;
    shell([bow(l, -0.13), bow(i + 1, -0.13), bow(r, -0.13), back(r), back(l)],
      3.008, 3.028, slate);
    if (i === 4 || i === 10) {
      const u = w / 2 + (i - 7) * (w + 0.92) / 16;
      band(u - 0.147, u + 0.147, 2.982, 3.008, 0.367, tires, 0.073);
      band(u - 0.113, u + 0.113, 2.977, 2.982, 0.333, silver, 0.107);
      band(u - 0.088, u + 0.088, 2.971, 2.977, 0.308, FRONTAGE.lintel, 0.132);
    }
  }
  for (const [base, top, lip, tone] of [
    [2.99, 3.034, 0.015, tires], [3.034, 3.066, -0.022, recess],
    [3.066, 3.326, 0, slate], [3.326, 3.355, -0.022, recess], [3.355, 3.39, 0.015, tires],
  ]) shell([...arc(lip), ...arc(-0.156).reverse()], base, top, tone);
}

// The court side has an offset glazed leaf, a pair of shallow enamel
// panels and a solid service door beneath the same standing-seam hood.
function courtEntry(mass, bricks, glass, f, doors, depth) {
  const { band, rect, length: w } = f;
  const { length, point } = doors;
  // The chord runs right to left as seen from the court.
  const glazed = length - 1.19;
  doors.band(0, length, 0.13, 2.72, 0.01, masonry[0], -0.9);
  brickFace(bricks, point(0, 0.01), point(length, 0.01), 2.68, masonry[1], 0.13);
  doors.band(glazed, glazed + 1.12, 0.13, 2.44, 0.086, tires);
  glass.panel(point(glazed + 0.093), point(glazed + 1.027), 0.29, 2.325, tires, 0.099, windows[2]);
  doors.panel(glazed + 0.09, glazed + 1.03, 0.16, 0.29, slate, 0.104);
  doors.band(0.06, 1.18, 0.13, 2.44, 0.084, bronze);
  doors.band(0.11, 1.13, 0.165, 2.39, 0.098, masonry[0]);
  for (const [u, sign] of [[glazed + 0.08, 1], [1.02, -1]]) {
    doors.band(u - 0.033, u + 0.033, 0.96, 1.16, 0.136, slate, 0.084);
    const handle = u + sign * 0.051;
    doors.band(handle - 0.073, handle + 0.073, 1.03, 1.055, 0.195, silver, 0.13);
  }
  for (const u of [0.06, glazed]) {
    const frame = u === glazed ? slate : masonry[2];
    for (const a of [u, u + 1.12]) doors.band(a - 0.032, a + 0.032, 0.13, 2.44, 0.146, frame);
    doors.band(u - 0.032, u + 1.152, 2.39, 2.458, 0.154, frame);
    doors.band(u, u + 1.12, 0.13, 0.153, 0.27, silver);
    for (const d of [0.175, 0.22]) doors.band(u, u + 1.12, 0.153, 0.158, d, slate, d - 0.016);
  }
  const mid = length / 2;
  for (const d of [-0.24, -0.08, 0.08, 0.24]) {
    doors.band(mid + d - 0.036, mid + d + 0.036, 0.13, 0.69, 0.146, masonry[2], 0.03);
  }
  doors.band(mid - 0.41, mid + 0.41, 0.66, 1.87, 0.275, bronze);
  for (const u of [mid - 0.4, mid + 0.01]) doors.band(u, u + 0.39, 0.68, 1.85, 0.31, masonry[0], 0.27);

  // Two small lamps on the brick below the hood, over the glazed
  // leaf and the folded panels. The service leaf stays in shadow.
  for (const u of [mid + 0.27, length - 0.22]) {
    doors.band(u - 0.091, u + 0.091, 2.485, 2.638, 0.147, bronze, 0.101);
    doors.band(u - 0.056, u + 0.056, 2.505, 2.613, 0.201, FRONTAGE.lintel, 0.146);
    doors.band(u - 0.098, u + 0.098, 2.612, 2.651, 0.223, tires, 0.117);
  }
  const l = -0.37, r = w + 0.37;
  mass.loft(rect(l, r, 2.07, depth), rect(-0.08, w + 0.08, 0.15, depth),
    2.91, 4.87, FRONTAGE.paint[2], { cap: true, soffit: true });
  band(l, r, 2.69, 2.91, 2.07, tires, depth);
  for (let j = 0; j <= 8; j++) {
    const a = l + 0.06 + (r - l - 0.12) * j / 8, b = -0.02 + (w + 0.04) * j / 8;
    mass.loft(rect(a - 0.018, a + 0.018, 2.11, 2.048), rect(b - 0.018, b + 0.018, 0.19, 0.129),
      2.91, 4.87, tires, { cap: true });
    band(a - 0.018, a + 0.018, 2.69, 2.91, 2.102, slate, 2.063);
    if (j < 8) band(a + 0.012, a + (r - l - 0.12) / 8 - 0.012, 2.661, 2.69, 2.03, recess, depth - 0.09);
    if (j % 3 === 1) {
      band(a - 0.14, a + 0.14, 2.654, 2.69, 0.59, slate, 0.31);
      band(a - 0.1, a + 0.1, 2.646, 2.654, 0.55, FRONTAGE.lintel, 0.35);
    }
  }
  band(l, r, 2.66, 2.705, 2.12, tires, 2.03);
  doors.band(0, length, 2.445, 2.66, 0.105, masonry[2]);
}

// Narrow side panes flank the broad centre panes on both levels
// of the brick drum. The lintel steps back between the end blocks.
function brickWindows(glass, f, seed, upper) {
  const { length: w, band, panel, point } = f;
  const low = upper ? 5.16 : 0.31, high = upper ? 7.38 : 4.62;
  const divisions = upper ? [0, 0.14, 0.5, 0.86, 1] : [0, 0.1, 0.25, 0.5, 0.75, 0.9, 1];
  panel(0, w, low, high, tires, 0);
  for (const [j, t] of divisions.entries()) {
    const x = t * w;
    const half = t === 0.5 ? 0.081 : t === 0 || t === 1 ? 0.058 : 0.027;
    band(x - half, x + half, low, high, t === 0.5 ? 0.146 : 0.102, tires);
    if (j) glass.panel(point(w * divisions[j - 1] + 0.021), point(x - 0.021),
      low + 0.066, high - 0.058, windows[2], 0.036, officeGlass[(seed + j) % 4]);
  }
  if (upper) {
    band(0, w, 5.68, 5.75, 0.116, tires);
    band(0, w, high - 0.06, high + 0.06, 0.188, tires);
    band(0, w, high, 7.74, 0.249, masonry[2], -0.38);
    panel(0.027, w - 0.027, high + 0.026, 7.74, FRONTAGE.stone, 0.26);
  } else {
    for (const y of [0.75, 2.16, 2.55]) band(0, w, y, y + 0.071, 0.119, tires);
  }
}

// The original structure has a brick and storefront base with an
// inserted mezzanine. The street-facing bays alternate glass and solid
// infill above it. Set out both from the same radial column grid.
export function rotunda(mass, bricks, glass, { box, top }, shadows, decks, formwork) {
  const x = (box.minX + box.maxX) / 2, z = (box.minZ + box.maxZ) / 2;
  const radius = (box.maxX - box.minX + box.maxZ - box.minZ) / 4;
  const bays = 32, step = 2 * Math.PI / bays;
  const at = (i, offset) => [x + (radius + offset) * Math.cos(i * step), z + (radius + offset) * Math.sin(i * step)];
  const chord = (i, span, offset) => face(mass, at(i - span / 2, offset), at(i + span / 2, offset));
  const circle = offset => Array.from({ length: bays * 3 }, (_, i) => at(i / 3, offset));
  const course = (offset, base, high, tone, roof = tone) =>
    mass.block(circle(offset), { base, top: high, tone, roof, soffit: true, edges: false });
  const shoulder = 8.36, rim = top - 4.04;
  shadows.disc(x, STREET, z, radius - 0.1, 1.48, 0.48, 64, 0.007);
  // Behind the two deep entrances the drum is cut back to the
  // vestibule. Close the opening overhead beneath the mezzanine.
  course(-2.67, 0, 4.62, recess);
  course(-0.73, 4.62, shoulder, recess);

  // Curved brick piers return to deeply set flat shopfronts. Continue
  // the running bond around the cylinder instead of restarting each bay.
  function brickArc(from, to, low, high) {
    const n = Math.ceil((to - from) * 3);
    const outer = Array.from({ length: n + 1 }, (_, i) => at(from + (to - from) * i / n, -0.06));
    // Return each ground pier parallel to the adjacent opening.
    // Radial returns would converge through the recessed door jambs.
    const backAt = (pt, bay) => [
      pt[0] - 2.8 * Math.cos(bay * step), pt[1] - 2.8 * Math.sin(bay * step),
    ];
    const back = low ? [at(to, -2.8), at(from, -2.8)]
      : [backAt(outer[n], Math.ceil(to)), backAt(outer[0], Math.floor(from))];
    mass.block([...outer, ...back],
      { base: low, top: high, tone: masonry[1], edges: false, soffit: true });
    for (let i = 0; i < n; i++) {
      const offset = ((from + (to - from) * i / n) * step * radius) % 1.76;
      brickFace(bricks, outer[i], outer[i + 1], high, masonry[1], low, { offset, rise: low });
    }
  }
  // The canopy over the boulevard is a thin horizontal blade. The
  // entrance across the court has a steep hood and brick returns.
  function entrance(i, street) {
    const f = chord(i, 1.32, -0.24);
    const { band, point, length: w } = f;
    const depth = street ? -1.94 : -1.18;
    const left = street ? 0.18 : 0.51, right = w - left;
    const doors = face(mass, point(left, depth), point(right, depth));
    const head = street ? 4.53 : 2.69;
    brickFace(bricks, point(left, 0.16), point(left, depth), head, masonry[1], 0, {});
    brickFace(bricks, point(right, depth), point(right, 0.16), head, masonry[1], 0, {});
    const distance = Math.sqrt((radius - 0.24) ** 2 - (w / 2) ** 2) + depth;
    entryPaving(mass, bricks, doors, distance, radius, street);
    for (const [a, b] of [[0, left], [right, w]]) {
      band(a, b, 0, 4.62, 0.16, masonry[2], -2.46);
      brickFace(bricks, point(a, 0.16), point(b, 0.16), 4.62, masonry[1], 0, {});
    }
    if (street) boulevardEntry(mass, glass, f, doors, depth);
    else {
      courtEntry(mass, bricks, glass, f, doors, depth);
      // The intake is flush with the curved brick pier beyond the hood.
      const vent = chord(i - 0.89, 0.16, -0.06);
      const width = vent.length;
      vent.band(0, width, 0.41, 2.96, 0.042, bronze);
      for (let j = 0; j < 24; j++) {
        const y = 0.44 + j * 0.104;
        mass.loft(vent.rect(0.025, width - 0.025, 0.093, 0.05),
          vent.rect(0.025, width - 0.025, 0.063, 0.034), y, y + 0.068, masonry[0], { cap: true });
      }
    }
    for (const side of [-1, 1]) pierLights(mass, chord(i + side, 0.28, -0.06), street);
    const [ax, az] = point(w / 2, 0.24);
    shadows.pad(ax, STREET, az, w, 0.48, Math.PI / 2 - i * step, 1.48, 0.16);
  }

  for (let i = 0; i < bays; i++) {
    if (i % 2 === 0) brickArc(i + 0.64, i + 1.36, 0, 4.62);
    if (i === 14 || i === 30) entrance(i, i === 30);
    else if (i % 2 === 0) {
      const f = chord(i, 1.32, -0.48);
      brickWindows(glass, f, i, false);
      drumSill(bricks, f, i);
      const { length: w, band, point } = f;
      band(0, w, 4.54, 4.62, 0.41, tires, -0.55);
      // Turn the brick into each reveal. Seat the glazing bars in a
      // continuous dark frame from the sill up to the stepped head.
      for (const side of [1, -1]) {
        const u = side > 0 ? 0 : w, a = side > 0 ? 0 : 0.74 * w;
        beamEnd(mass, f, a, a + 0.26 * w, 0.446, -0.45);
        band(u - 0.13, u + 0.13, 0.12, 4.08, 0.34, masonry[2], -0.42);
        const jamb = u + side * 0.13;
        brickFace(bricks, point(jamb, side > 0 ? 0.34 : 0.09), point(jamb, side > 0 ? 0.09 : 0.34),
          4.08, masonry[1], 0.356, { rise: 0.356 });
        const post = u + side * 0.184;
        band(post - 0.044, post + 0.044, 0.356, 4.08, 0.168, tires);
        band(a, a + 0.26 * w, 4.014, 4.08, 0.151, tires);
      }
    }
    brickArc(i - 0.5, i + 0.5, 4.62, 5.16);
    brickArc(i + 0.33, i + 0.67, 5.16, 7.74);
    brickArc(i - 0.5, i + 0.5, 7.74, shoulder);
    const loft = chord(i, 0.69, -0.32);
    brickWindows(glass, loft, i, true);
    loft.band(0, loft.length, 5.08, 5.18, 0.33, masonry[2]);
    // Upright brick heads and projecting rowlock sills follow the
    // chord of each flat window rather than the arc of the backing.
    loft.band(-0.14, loft.length + 0.14, 7.74, 8.02, 0.34, masonry[2]);
    const unit = (loft.length + 0.28) / 21;
    for (let j = 0; j < 21; j++) {
      const a = j * unit - 0.14;
      loft.panel(a + 0.008, a + unit - 0.008, 7.75, 8.012, masonry[1], 0.356);
    }
    loft.band(-0.047, loft.length + 0.047, 5.15, 5.212, 0.397, masonry[1], 0.06);
  }
  course(0.04, 4.75, 4.86, masonry[2]);
  course(0.06, shoulder - 0.24, shoulder - 0.11, masonry[1]);
  course(0.11, shoulder - 0.11, shoulder, slate);
  course(0.235, shoulder, shoulder + 0.142, concrete);

  // The boulevard elevation has two distinct rings of columns. The
  // heavy shafts finish under the flared terrace. Slender posts pick
  // up the roof further in, in front of the penthouse glazing.
  function shaft(i, offset, r, base, high) {
    const [px, pz] = at(i - 0.5, offset);
    const column = Array.from({ length: 12 }, (_, k) => {
      const a = k * Math.PI / 6;
      return [px + r * Math.cos(a), pz + r * Math.sin(a)];
    });
    mass.block(column, { base, top: high, tone: concrete, edges: false });
  }

  // Five equal tiers between the brick and the terrace. Set the
  // concrete infill behind the shafts and alternate with deeper,
  // paired window reveals. Keep the panel joints in register.
  const tiers = 5, pitch = (rim - shoulder) / tiers;
  course(-1.48, shoulder, rim, tires);
  for (let i = 0; i < bays; i++) {
    shaft(i, -0.45, 0.392, shoulder, rim - 0.61);
    const solid = i % 2 === 1;
    const f = chord(i, 1, solid ? -0.66 : -1.04);
    const w = f.length;
    if (solid) f.band(0, w, shoulder, rim, 0.025, slate, -1.02);
    for (let j = 0; j < tiers; j++) {
      const y = shoulder + j * pitch;
      const head = y + pitch - (j === tiers - 1 ? 0.66 : 0.29);
      if (solid) {
        const low = y + 0.16, joint = low + 0.36 * (head - low);
        // Three cool grey panels between shafts. The blue tint
        // offsets the warm grain of the shared board-form surface.
        const width = (w - 0.28) / 3;
        for (let k = 0; k < 3; k++) {
          const l = 0.14 + k * width + 0.011, r = l + width - 0.022;
          f.band(l, r, low, head, 0.097, slate);
          for (const [a, b] of [[low, joint - 0.018], [joint + 0.018, head]]) {
            brickFace(formwork, f.point(l, 0.1), f.point(r, 0.1), b, FRONTAGE.wilsonBlue, a,
              { scale: 1.86, offset: l, rise: a });
          }
        }
      } else {
        const inset = 0.22;
        const frame = face(mass, f.point(inset), f.point(w - inset));
        pairedWindows(glass, frame, y + 0.14, head, i + j * 3);
        f.band(0, w, y + 0.12, y + 0.22, 0.72, recess, -0.56);
        f.band(0, w, head - 0.09, head + 0.08, 0.57, tires, -0.56);
        for (const t of [0, w - inset]) f.band(t, t + inset, y, head, 0.62, tires, -0.56);
      }
    }
  }
  for (let j = 1; j < tiers; j++) {
    const y = shoulder + j * pitch;
    course(0.074, y - 0.31, y - 0.214, slate);
    mass.loft(circle(0.074), circle(0.224), y - 0.214, y - 0.124, concrete);
    course(0.224, y - 0.124, y + 0.064, concrete);
    course(0.276, y + 0.064, y + 0.14, concrete, FRONTAGE.paint[1]);
  }

  // Sweep the concave haunch out to the broad lip visible against
  // the sky. The parapet above rolls back toward the roof membrane.
  const profile = sections => {
    for (let j = 1; j < sections.length; j++) {
      const [r, y] = sections[j - 1], [s, h, tone] = sections[j];
      mass.loft(circle(r), circle(s), y, h, tone);
    }
  };
  course(0.08, rim - 0.69, rim - 0.57, slate);
  profile([[0.08, rim - 0.57], [0.21, rim - 0.39, concrete],
    [0.48, rim - 0.27, concrete], [1.32, rim - 0.14, concrete],
    [1.39, rim + 0.055, FRONTAGE.paint[1]], [1.31, rim + 0.17, concrete]]);
  course(1.31, rim + 0.17, rim + 0.22, concrete, slate);

  const sill = rim + 0.22, head = top - 1.09;
  const penthouse = [];
  for (let i = 0; i < bays; i++) {
    const open = i % 4 === 0, depth = open ? -3.92 : -1.26;
    shaft(i, -0.79, 0.185, sill, head);
    const f = chord(i, 1, depth);
    penthouse.push(at(i - 0.5, depth - 0.12));
    if (open || (i + 1) % 4 === 0) penthouse.push(at(i + 0.5, depth - 0.12));
    pairedWindows(glass, f, sill, head, 3 * i, true);
    if (!open) continue;
    for (const side of [-1, 1]) {
      const j = i + side * 0.5;
      const outside = at(j, -1.24), inside = at(j, depth);
      const wall = side < 0 ? face(mass, outside, inside) : face(mass, inside, outside);
      wall.panel(0, wall.length, sill, head, slate, 0.02, FRONTAGE.paint[1]);
      wall.band(0, wall.length, sill, sill + 0.123, 0.073, recess);
      wall.band(0, wall.length, head - 0.126, head, 0.104, slate);
      const jamb = side < 0 ? 0.072 : wall.length - 0.072;
      wall.band(jamb - 0.06, jamb + 0.06, sill, head, 0.077, concrete);
    }
    const rail = chord(i, 1, -0.78);
    // The roof terraces have an open slot below the glass, with a
    // pale handrail and slim dark posts set just inside the columns.
    const w = rail.length, mid = w / 2;
    rail.band(0, w, sill, sill + 0.06, 0.116, slate, -0.183);
    for (const u of [0.18, mid, w - 0.18]) {
      rail.band(u - 0.034, u + 0.034, sill, sill + 1.08, 0.058, tires, -0.052);
      rail.band(u - 0.083, u + 0.083, sill + 0.055, sill + 0.096, 0.09, silver, -0.083);
    }
    for (const [l, r] of [[0.22, mid - 0.04], [mid + 0.04, w - 0.22]]) {
      glass.panel(rail.point(l), rail.point(r), sill + 0.19, sill + 1.04, windows[2], 0.015, officeGlass[1]);
      rail.band(l, r, sill + 0.163, sill + 0.205, 0.048, slate, -0.041);
    }
    rail.band(0.14, w - 0.14, sill + 1.04, sill + 1.105, 0.086, silver, -0.069);
    // Recessed soffit behind the curved eave. Stop its fascia inside
    // the column heads, so the shadow line continues into both returns.
    rail.band(0.18, w - 0.18, head - 0.112, head, -0.11, FRONTAGE.paint[1], -2.68);
    rail.band(0.18, w - 0.18, head - 0.163, head - 0.11, -0.098, slate, -0.238);
    for (const x of [mid - 0.79, mid + 0.79]) {
      rail.band(x - 0.102, x + 0.102, head - 0.149, head - 0.112, -0.363, tires, -0.568);
      rail.band(x - 0.067, x + 0.067, head - 0.154, head - 0.149, -0.4, FRONTAGE.lintel, -0.531);
    }
  }
  mass.block(penthouse, { base: sill, top: head, tone: tires, edges: false });
  course(-0.24, head, head + 0.16, slate);
  profile([[-0.24, head + 0.16], [0.08, head + 0.29, concrete],
    [0.12, head + 0.42, FRONTAGE.paint[1]], [-0.16, head + 0.5, concrete]]);
  course(-0.16, head + 0.5, top - 0.31, concrete);
  course(-0.194, top - 0.31, top - 0.25, recess);
  course(-0.133, top - 0.25, top - 0.23, FRONTAGE.paint[1]);
  mass.block(circle(-0.16), { holes: [circle(-0.57).reverse()], base: top - 0.23,
    top, tone: concrete, roof: silver, edges: false });
  roofSheets(decks, circle(-0.55), top - 0.21, 0, 0.31);
  rotundaRoof(mass, decks, at, circle, radius, top);
}

// The central drum and the annular plant deck are visible from above
// the boulevard. Leave a service gap between banks of condensers.
function rotundaRoof(mass, decks, at, circle, radius, top) {
  const drum = circle(7.63 - radius);
  mass.block(drum, { base: top - 0.23, top: top + 0.92, tone: slate, edges: false });
  mass.block(circle(7.76 - radius), { base: top + 0.87, top: top + 1.01, tone: roofs[1], edges: false });
  roofSheets(decks, drum, top + 1.025, 0, 0.36);

  const radial = (station, r, width) => {
    const a = station - width / 2, b = station + width / 2;
    return face(mass, at(a, r - radius), at(b, r - radius));
  };
  for (let i = 0; i < 8; i++) {
    const light = radial(i * 4 + 1, 16.45, 0.58);
    const w = light.length;
    mass.loft(light.rect(0, w, 0, -1.44), light.rect(0.19, w - 0.19, -0.52, -1.23),
      top - 0.22, top + 0.29, silver, { cap: true });
    // Split the raised rooflights at a central glazing bar.
    for (const u of [0.23, w / 2 + 0.035]) {
      light.band(u, u + w / 2 - 0.265, top + 0.29, top + 0.324, -0.577, windows[1], -1.17);
    }
    for (let j = -2; j <= 2; j++) {
      const unit = radial(i * 4 + j * 0.65, 10.75, 0.55);
      const span = unit.length;
      unit.band(-0.04, span + 0.04, top - 0.23, top - 0.05, 0.04, tires, -1.32);
      unit.band(0, span, top - 0.05, top + 0.86, 0, FRONTAGE.paint[1], -1.19);
      unit.panel(0.13, span - 0.13, top + 0.09, top + 0.75, slate, 0.016);
      for (let k = 0; k < 5; k++) {
        const h = top + 0.15 + k * 0.12;
        unit.panel(0.13, span - 0.13, h, h + 0.037, roofs[1], 0.039);
      }
      const [x, z] = unit.point(span / 2, -0.59);
      const grille = Array.from({ length: 10 }, (_, k) =>
        [x + 0.4 * Math.cos(k * Math.PI / 5), z + 0.4 * Math.sin(k * Math.PI / 5)]);
      mass.block(grille, { base: top + 0.85, top: top + 0.93, tone: recess, roof: tires, edges: false });
      for (let k = -2; k <= 2; k++) {
        const half = Math.sqrt(0.16 - (0.132 * k) ** 2), d = -0.59 + 0.132 * k;
        unit.band(span / 2 - half, span / 2 + half, top + 0.93, top + 0.962, d + 0.016, roofs[1], d - 0.016);
      }
    }
  }
}
