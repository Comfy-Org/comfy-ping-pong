import { PlaneGeometry } from 'three';
import { FRONTAGE } from '../materials.js';
import { courtTrim, lincolnFlank, lincolnFlight, rowDoors, stairGable } from './LincolnRows.js';
import { brickFace, face } from './StreetFront.js';
import { bar } from './NorthTrim.js';
import { brickPanel } from './parts.js';
import { edgeFrame } from './Frontage.js';

const { masonry, brick, slate, lintel, cornice, windows, bronze, sky, recess } = FRONTAGE;
const eaves = 5.96, landing = 2.94;
// The long rows perpendicular to East Brambleton, in street order.
export const avenueRows = [407246978, 407247067, 407247103, 407247050, 407247019,
  407247032, 407246934, 407247183, 407247120, 407247076];
// The four staggered rows west of the school loop have a stair on
// the boulevard end and a deep ground-floor porch facing the court.
export const bendRows = new Set([407247021, 407247034, 407247099, 407247036]);
export const terraceRows = new Set([...bendRows, ...avenueRows]);

// Both gables face public paths on the Saint Pauls bend. The shorter
// row across Olney has one fewer pair of entrances on each side.
export const boulevardRows = new Set([407246908, 407247073, 407247039, 407247014]);

// Four complete rows behind the east bend face the interior courts.
export const courtRows = new Set([407246942, 407246967, 407247063, 407247124]);

// The two pairs along the school loop have porches on both gables.
// Their long walls share the avenue's hip roofs and divided lights.
export const schoolRows = new Set([407247111, 407246951, 407246926, 407246953]);

export { rowDoors };

function sash({ panel, band }, x, y, w, h, tone, divided = false) {
  const l = x - w / 2, r = x + w / 2;
  const inset = divided ? 0.055 : 0;
  panel(l, r, y, y + h, lintel, 0.07);
  panel(l + 0.075, r - 0.075, y + 0.075, y + h - 0.075, recess, 0.09, tone);
  panel(l + inset, r - inset, y + h * 0.48, y + h * 0.48 + 0.06, lintel, 0.116);
  if (w > 1.2) panel(x - 0.04, x + 0.04, y + inset, y + h - inset, lintel, 0.12);
  if (w > 1.2 || divided) {
    for (const t of [0.24, 0.74]) panel(l + inset, r - inset, y + t * h, y + t * h + 0.035, lintel, 0.117);
  }
  if (divided) {
    // Three lights across each sash. The narrower singles have the
    // same meeting rail as the pairs on either side of the court.
    const panes = w > 1.2 ? 6 : 3;
    for (let i = 1; i < panes; i++) {
      if (i * 2 === panes) continue;
      const u = l + w * i / panes;
      panel(u - 0.014, u + 0.014, y + 0.07, y + h - 0.07, lintel, 0.113);
    }
  }
  // The recessed court lights have their own projecting stone sill.
  if (divided) return;
  panel(l - 0.06, r + 0.06, y + h, y + h + 0.12, masonry[2], 0.07);
  band(l - 0.07, r + 0.07, y - 0.105, y, 0.18, cornice);
}

// Keep the darker bond between the upper double lights on the same
// courses as the brick beside it, including on the recessed east row.
function terracePanel(bricks, { point, band }, x, span) {
  brickFace(bricks, point(x - span, 0.028), point(x + span, 0.028), eaves - 0.12,
    FRONTAGE.stationBrick, 3.83, { offset: x - span, rise: 3.83 });
  band(x - span, x + span, 3.74, 3.83, 0.09, masonry[2]);
}

// NRHA's Young Terrace courtyard photo shows a dark gutter above
// the pale fascia, with offsets under the soffit between window bays.
function courtGutter(mass, { band, rect, length: w }, count) {
  const metal = FRONTAGE.tires;
  band(-0.35, w + 0.35, eaves - 0.16, eaves, 0.63, metal, 0.48);
  for (let i = 0; i <= count; i++) {
    const x = Math.max(0.19, Math.min(w - 0.19, w * i / count));
    const pipe = d => rect(x - 0.052, x + 0.052, d, d - 0.11);
    band(x - 0.052, x + 0.052, 0.24, 5.51, 0.18, metal, 0.07);
    mass.loft(pipe(0.18), pipe(0.61), 5.51, eaves - 0.16, metal);
    mass.loft(pipe(0.42), pipe(0.18), 0.09, 0.24, metal, { soffit: true });
    band(x - 0.14, x + 0.14, 0, 0.067, 0.67, cornice);
  }
}

// A few of the ground-floor sashes have a small air conditioner
// resting on the sill. Keep the other half of the pair clear.
function sillUnit({ band, panel }, x) {
  band(x - 0.39, x + 0.39, 0.91, 1.41, 0.5, FRONTAGE.paint[1], -0.15);
  band(x - 0.422, x + 0.422, 1.41, 1.47, 0.18, lintel, -0.15);
  panel(x - 0.34, x + 0.34, 0.957, 1.36, recess, 0.512);
  for (let i = 0; i < 5; i++) {
    const y = 0.982 + i * 0.078;
    panel(x - 0.34, x + 0.34, y, y + 0.027, FRONTAGE.silver, 0.524);
  }
}

// The dark hoods are hipped on three sides. Carry the roof's shingle
// courses around both hips, measured along each slope in metres.
function courtHood(shingles, { point, band }, x, half = 1.18) {
  const base = 2.74, top = 3.47;
  const rim = (half, d) => [[-half, 0], [-half, d], [half, d], [half, 0]];
  const reach = 1.38, cap = 0.24, back = 0.08;
  const lower = rim(half, reach), upper = rim(cap, back);
  band(x - half, x + half, 2.61, base, reach, FRONTAGE.tires);
  for (let i = 0; i < 3; i++) {
    const sheet = new PlaneGeometry();
    const { position, uv } = sheet.attributes;
    const slope = Math.hypot(top - base, i === 1 ? reach - back : half - cap);
    for (const [j, [t, d]] of [upper[i], upper[i + 1], lower[i], lower[i + 1]].entries()) {
      const [u, v] = point(x + t, d);
      position.setXYZ(j, u, j < 2 ? top : base, v);
      uv.setXY(j, (i === 1 ? t : d) / 4, j < 2 ? slope / 2 : 0);
    }
    sheet.setIndex([0, 1, 2, 2, 1, 3]);
    sheet.computeVertexNormals();
    shingles.add(sheet);
  }
  band(x - cap - 0.03, x + cap + 0.03, top - 0.012, top + 0.046, back + 0.03, bronze);
}

const bay = 1.46, inset = 1.13;
// Set the wall behind both storeys. Cut the brick skin around the
// openings and turn its courses into each jamb. Keeping the bond in
// wall coordinates avoids restarting the pattern at every window.
function courtFace(mass, bricks, shingles, f, tone, outline, depth) {
  const { point, length: w, band, panel, rect } = f;
  const lower = [], upper = [];
  const frame = face(mass, point(0, -0.224), point(w, -0.224));
  const corner = 0.46;
  outline.push(point(corner), point(corner, -depth), point(w - corner, -depth), point(w - corner));
  const lay = (a, b, y, h) => {
    if (b - a > 0.001) brickFace(bricks, point(a), point(b), h, tone, y, { offset: a, rise: y });
  };
  const opening = (x, half, sill, head, back) => {
    const a = x - half, b = x + half;
    const openings = sill < landing ? lower : upper;
    openings.push({ a, b, sill, head });
    // brickFace offsets its skin 17 mm. Return to the outer face,
    // not just the backing plane, to close both edges at grazing angles.
    const skin = 0.017;
    brickFace(bricks, point(a - skin, skin), point(a - skin, -back), head, tone, sill, { offset: a, rise: sill });
    brickFace(bricks, point(b + skin, -back), point(b + skin, skin), head, tone, sill, { offset: b - back, rise: sill });
    band(a, b, head, head + 0.075, 0, masonry[2], -back);
  };
  const light = (x, y, width, height, tint) => {
    opening(x, width / 2, y, y + height, 0.17);
    sash(frame, x, y, width, height, tint, true);
    const rim = d => rect(x - width / 2 - 0.055, x + width / 2 + 0.055, d, -0.17);
    mass.loft(rim(0.116), rim(0.092), y - 0.094, y + 0.008, cornice, { cap: true, soffit: true });
  };
  const entrance = (x, side, half = 0.76, hood) => {
    const a = x - half, b = x + half;
    opening(x, half, 0, 2.61, depth);
    if (half > 1) brickFace(bricks, point(a, -depth), point(b, -depth), 2.61, tone, 0, { offset: a });
    else panel(a, b, 0.035, 2.61, recess, 0.02 - depth);
    band(x - 0.61, x + 0.61, 0.035, 2.43, 0.05 - depth, lintel, -depth);
    panel(x - 0.55, x + 0.55, 0.06, 2.39, FRONTAGE.tires, 0.093 - depth);
    panel(x - 0.43, x + 0.43, 1.06, 2.23, recess, 0.11 - depth, windows[2]);
    panel(x - 0.43, x + 0.43, 0.21, 0.94, slate, 0.11 - depth);
    const latch = x - side * 0.47;
    panel(latch - 0.032, latch + 0.032, 0.94, 1.13, FRONTAGE.silver, 0.126 - depth);
    mass.loft(rect(a, b, 0.22, -depth), rect(a, b, 0.16, -depth), 0, 0.047, cornice, { cap: true });
    courtHood(shingles, f, x, hood);
  };
  const finish = () => {
    for (const [openings, base, top] of [[lower, 0, landing], [upper, landing, eaves]]) {
      let start = 0, plinth = 0;
      for (const { a, b, sill, head } of openings.sort((a, b) => a.a - b.a)) {
        lay(start, a, base, top);
        if (sill > base) lay(a, b, base, sill);
        else {
          band(plinth, a, 0, 0.19, 0.078, masonry[2]);
          plinth = b;
        }
        lay(a, b, head, top);
        start = b;
      }
      lay(start, w, base, top);
      if (!base) band(plinth, w, 0, 0.19, 0.078, masonry[2]);
    }
  };
  return { light, entrance, opening, finish };
}

// Short knees carry the hipped shingle hoods on the long rows.
// The pale screen sits inside the brick pocket, behind the braces.
function porchFrame(mass, { rect, panel, band }, x, side, depth) {
  for (const sign of [-1, 1]) {
    const u = x + sign * 0.94;
    const arm = d => rect(u - 0.043, u + 0.043, d, d - 0.116);
    mass.loft(arm(0.106), arm(1.053), 2.07, 2.615, bronze);
    band(u - 0.072, u + 0.072, 1.994, 2.245, 0.071, slate);
    const rail = x + sign * 0.462;
    panel(rail - 0.03, rail + 0.03, 0.096, 2.294, lintel, 0.137 - depth);
  }
  band(x - 1.18, x + 1.18, 2.61, 2.69, 1.397, cornice, 1.376);
  for (const y of [0.12, 0.965, 2.23]) panel(x - 0.432, x + 0.432, y, y + 0.067, lintel, 0.137 - depth);
  panel(x - 0.391, x + 0.391, 1.113, 2.177, windows[2], 0.122 - depth, sky);
  const latch = x - side * 0.462;
  panel(latch - 0.039, latch + 0.039, 0.935, 1.153, bronze, 0.148 - depth);
  const grip = latch + side * 0.048;
  band(grip - 0.073, grip + 0.073, 1.041, 1.084, 0.205 - depth, FRONTAGE.silver, 0.145 - depth);
}

// On the long greens, the hoods stand in pairs below a dark brick
// panel. The lower lights and the narrower upstairs singles flank it.
function courtWall(mass, bricks, shingles, f, tone, outline, seed) {
  const depth = 0.42;
  const { light, entrance, opening, finish } = courtFace(mass, bricks, shingles, f, tone, outline, depth);
  const pairs = rowDoors(f.length), half = f.length / pairs.length / 2;
  courtGutter(mass, f, pairs.length);
  for (const [j, x] of pairs.entries()) {
    // Keep a strip of face brick between the inset and each sash.
    insetPanel(mass, bricks, f, opening, x, half * 0.39 - 0.147);
    const tint = (j + seed) % 3 ? sky : windows[3];
    for (const side of [-1, 1]) {
      const lower = x + side * half * 0.72;
      light(lower, 0.91, 1.91, 1.43, tint);
      if ((seed + j * 2 + side) % 3 === 0) sillUnit(f, lower - side * 0.478);
      light(x + side * (half * 0.39 + 0.89), 3.96, 1.78, 1.57, tint);
      light(x + side * half * 0.82, 4.08, 0.87, 1.45, windows[1]);
      const door = x + side * half * 0.36;
      entrance(door, side);
      porchFrame(mass, f, door, side, depth);
    }
  }
  finish();
}

// Keep the upper brick infill behind the cheeks. Use the same
// opening as a window so the running bond turns into both jambs.
function insetPanel(mass, bricks, f, opening, x, span) {
  const { band } = f;
  opening(x, span, 3.82, 5.72, 0.21);
  brickFace(bricks, f.point(x - span, -0.21), f.point(x + span, -0.21),
    5.72, FRONTAGE.stationBrick, 3.82, { offset: x - span, rise: 3.82 });
  const wash = d => f.rect(x - span - 0.04, x + span + 0.04, d, -0.21);
  mass.loft(wash(0.108), wash(0.074), 3.73, 3.83, masonry[2], { cap: true, soffit: true });
  band(x - span - 0.05, x + span + 0.05, 5.72, 5.81, 0.083, masonry[2], -0.21);
}

function gablePorch(mass, bricks, f, opening, x, span) {
  const { band } = f;
  insetPanel(mass, bricks, f, opening, x, span);
  // Fold the pale barge trim under the deep shingle overhang.
  // Each half of the soffit runs from the boxed return to the peak.
  for (const side of [-1, 1]) {
    const rake = t => f.rect(x + side * t - 0.19, x + side * t + 0.19, 0.358, -0.02);
    mass.loft(rake(x + 0.31), rake(0), eaves - 0.14, eaves + 0.84, lintel, { soffit: true });
    const edge = x + side * (span - 0.107);
    const seam = (t, d) => f.rect(x + side * t - 0.033, x + side * t + 0.033, d + 0.04, d - 0.04);
    mass.loft(seam(span, 1.38), seam(0.24, 0.08), 2.749, 3.484, FRONTAGE.tires, { cap: true });
    band(edge - 0.054, edge + 0.054, 2.52, 2.61, 1.28, bronze, 0.048);
    const arm = d => f.rect(edge - 0.046, edge + 0.046, d, d - 0.115);
    mass.loft(arm(0.16), arm(1.12), 2.04, 2.54, bronze);
    band(edge - 0.076, edge + 0.076, 1.96, 2.22, 0.123, slate, 0.048);
  }
  // Pale storm frame and lower screen inside the shaded porch.
  f.panel(x - 0.403, x + 0.403, 1.083, 2.184, windows[2], 0.12 - inset, sky);
  band(x - 0.485, x - 0.415, 0.93, 1.16, 0.164 - inset, bronze, 0.13 - inset);
  band(x - 0.47, x - 0.318, 1.036, 1.079, 0.206 - inset, FRONTAGE.shop, 0.156 - inset);
  band(x - 0.53, x + 0.53, 0.044, 0.094, 0.189 - inset, FRONTAGE.silver, 0.066 - inset);
  for (const d of [-0.47, 0.47]) band(x + d - 0.024, x + d + 0.024,
    0.12, 2.29, 0.138 - inset, FRONTAGE.paint[0], 0.09 - inset);
  for (const y of [0.13, 0.97, 2.23]) band(x - 0.49, x + 0.49, y, y + 0.064,
    0.133 - inset, FRONTAGE.paint[0], 0.09 - inset);
}

// The school loop faces the deep porch ends. Carry the upper floor
// across each porch and set the hood beneath the darker brick panel.
function loopEnd(mass, bricks, shingles, f, tone, outline, seed) {
  const { light, entrance, opening, finish } = courtFace(mass, bricks, shingles, f, tone, outline, inset);
  const { band, panel, length: w } = f;
  const x = w / 2;
  const framed = terraceRows.has(seed) || schoolRows.has(seed);
  const hood = framed ? bay + 0.214 : 1.18;
  entrance(x, 1, bay, hood);
  // Wrap the porch in brick below the upper pair. A pale fascia
  // turns back to the soffit behind the dark hipped shingles.
  for (const sign of [-1, 1]) {
    const u = x + sign * (bay + 0.107);
    band(u - 0.107, u + 0.107, 0.19, 2.61, 0.052, masonry[2]);
    brickFace(bricks, f.point(u - 0.107, 0.052), f.point(u + 0.107, 0.052),
      2.61, brick[2], 0.19, { offset: u - 0.107, rise: 0.19 });
    const edge = x + sign * hood;
    band(edge - 0.027, edge + 0.027, 2.61, 2.68, 1.38, lintel);
  }
  band(x - hood - 0.026, x + hood + 0.026, 2.61, 2.68, 1.404, lintel, 1.38);
  band(x - 0.495, x + 0.495, 1.58, 1.642, 0.141 - inset, lintel, 0.098 - inset);
  const centre = (x + bay) / 2;
  if (framed) gablePorch(mass, bricks, f, opening, x, hood);
  else terracePanel(bricks, f, x, centre - 1.91 / 2);
  band(x - bay, x + bay, 2.51, 2.61, 0.074, FRONTAGE.precast, -inset);
  band(x - 0.205, x + 0.205, 2.455, 2.51, -0.35, bronze, -0.67);
  band(x - 0.16, x + 0.16, 2.431, 2.455, -0.387, FRONTAGE.shop, -0.633);
  for (const side of [-1, 1]) {
    const mid = x + side * centre;
    light(mid, 0.91, 1.91, 1.43, seed % 2 ? sky : windows[3]);
    if ((seed + side) % 3 === 0) sillUnit(f, mid + side * 0.478);
    light(mid, 3.96, 1.91, 1.57, windows[3]);
    const tip = x + side * (x + 0.36);
    bar(mass, f, tip, eaves - 0.136, x, eaves + 0.929, 0.076, 0.412, lintel);
    const edge = x + side * (x - 0.02);
    band(Math.min(tip, edge), Math.max(tip, edge), 5.72, 5.84, 0.365, lintel, -0.35);
  }
  finish();
  // Lap the boards between the dark rakes, trimming the ends of each
  // course to the roof pitch. The louvres sit forward of the laps.
  for (let i = 0; i < 6; i++) {
    const y = eaves + i * 0.14;
    const lap = (k, d) => {
      const span = x * (1 - k / 6);
      return f.rect(x - span, x + span, d, 0.018);
    };
    mass.loft(lap(i, 0.086), lap(i + 0.98, 0.054), y, y + 0.14, cornice, { soffit: true });
  }
  band(x - 0.51, x + 0.51, 6.046, 6.556, 0.115, lintel);
  panel(x - 0.45, x + 0.45, 6.107, 6.50, recess, 0.128);
  for (const y of [6.13, 6.23, 6.33, 6.43]) band(x - 0.45, x + 0.45, y, y + 0.047, 0.175, FRONTAGE.paint[0], 0.125);
}

// Measure the two roof slopes in metres so the courses keep their scale
// as the rows turn and the long ridges step back from the avenue.
function roof(mass, bricks, shingles, sides, tone, terrace, folded) {
  const ridge = eaves + (terrace ? 0.94 : 1.83);
  const ends = [sides[1], sides[3]];
  const points = ends.map(({ length: w, point }) => {
    const x = w / 2;
    return [point(-0.48, 0.37), point(x, 0.37), point(w + 0.48, 0.37)];
  });
  const run = edgeFrame(points[0][1], points[1][1]);
  const strip = d => [run.point(0, d), run.point(run.length, d), run.point(run.length, -d), run.point(0, -d)];
  if (folded) {
    // Roll the cap over both pitches. Its dark lower lip follows
    // the long ridge and closes the shingle ends at the two verges.
    mass.loft(strip(0.29), strip(0.25), ridge - 0.073, ridge - 0.016, FRONTAGE.tires);
    mass.loft(strip(0.25), strip(0.055), ridge - 0.016, ridge + 0.064, slate, { cap: true });
  } else mass.loft(strip(0.21), strip(0.05), ridge - 0.08, ridge + 0.045, slate, { cap: true });
  // Close the gables and the soffits under the two shingled faces.
  const gables = ends.map(f => {
    const d = terrace ? 0 : 0.37;
    return radius => [-1, 1].map(sign => f.point(f.length / 2 + sign * radius, d));
  });
  const base = gables.map((at, i) => at(ends[i].length / 2 + 0.48));
  const foot = [base[1][1], base[0][0], base[0][1], base[1][0]];
  const peak = gables.map(at => at(0.04));
  mass.loft(foot, [peak[1][1], peak[0][0], peak[0][1], peak[1][0]], eaves - 0.08, ridge - 0.08,
    tone, { soffit: true, cap: true });
  for (const end of ends) {
    const { length: w, band, rect, point } = end;
    const x = w / 2;
    if (terrace) {
      // Cut the running bond at the two rakes. Keep the brick courses
      // aligned to the wall and leave the shingle verge projecting.
      const height = ridge - eaves - 0.08;
      const gable = brickPanel(w + 0.96, height, tone, { offset: -0.48, rise: eaves });
      const { position, uv } = gable.attributes;
      position.setX(0, 0);
      uv.setX(0, (uv.getX(0) + uv.getX(1)) / 2);
      gable.setIndex([0, 2, 3]);
      const [u, v] = point(0), [a, b] = point(w);
      const [cx, cz] = point(x, 0.017);
      bricks.add(gable, cx, eaves + height / 2, cz, Math.atan2(b - v, u - a));
    } else band(x - bay, x + bay, eaves - 0.33, eaves, 0, tone, -inset);
    for (const s of [-1, 1]) {
      const rake = t => rect(x + t * s - 0.18, x + t * s + 0.18, 0.39, -0.02);
      if (folded) {
        // Keep the upper face of the bargeboard below the shingles.
        // A folded drip runs past the ends of the pale soffit.
        mass.loft(rake(x + 0.31), rake(0), eaves - 0.089, ridge - 0.052, bronze, { cap: true, soffit: true });
        bar(mass, end, x + s * (x + 0.31), eaves - 0.039, x, ridge - 0.043, 0.103, 0.439, FRONTAGE.tires);
      } else mass.loft(rake(x + 0.38), rake(0), eaves - 0.14, ridge, bronze, { cap: true, soffit: true });
    }
  }
  for (const i of [0, 1]) {
    const { length: w, band } = sides[i * 2];
    if (terrace) band(-0.37, w + 0.37, eaves - 0.24, eaves - 0.11, 0.49, lintel);
    else band(-0.35, w + 0.35, eaves - 0.21, eaves - 0.09, 0.46, cornice);
    band(-0.37, w + 0.37, eaves - 0.11, eaves, 0.51, bronze);
    const a = points[i], b = points[1 - i];
    const plane = new PlaneGeometry();
    const { position, uv } = plane.attributes;
    for (const [k, [x, z]] of [b[1], a[1], b[2], a[0]].entries()) {
      position.setXYZ(k, x, k < 2 ? ridge : eaves, z);
      uv.setXY(k, uv.getX(k) * (w + 0.74) / 4, uv.getY(k) * 2.75);
    }
    plane.setIndex([0, 1, 2, 2, 1, 3]);
    plane.computeVertexNormals();
    shingles.add(plane);
  }
}

// The last Olney row crosses the survey limit. Retain two complete
// pairs of flats and square off the gable, roof and court together.
export function eastRow({ id, ring }) {
  if (id !== 407247163) return ring;
  const [a, b, c, d] = ring;
  return [a, b, edgeFrame(b, c).point(20.9), edgeFrame(a, d).point(20.9)];
}

// The upper entry on the avenue is reached from the lawn by an
// exposed flight across the gable. Reserve its depth *inside* the
// mapped footprint. The court paths use the same shortened walls.
export function rowLayout({ ring, id }) {
  const setback = 1.45;
  const east = id === 407247097 || id === 407247163;
  if (boulevardRows.has(id) || east) {
    // Shorten along the two long edges so the stair feet and landings
    // stay inside the original footprint even on skewed end walls.
    const walls = ring.map((p, i) => edgeFrame(p, ring[3 - i]).point(setback));
    // Count the pairs before setting back the Lincoln gables. The
    // clipped row at Olney still needs both pairs on each court.
    const layout = { walls, stairEnds: [0, 2], setback, direction: id % 2 ? 1 : -1 };
    if (east) {
      const pairs = Math.round(edgeFrame(ring[1], ring[2]).length / 13.72);
      // Keep a brick reveal between the short row's windows and doors.
      const pitch = edgeFrame(walls[1], walls[2]).length / pairs;
      layout.lincoln = { pairs, lowerWidth: Math.min(1.91, pitch * 0.36 - 1.93) };
    }
    return layout;
  }
  if (!terraceRows.has(id)) return { walls: ring, stairEnds: [] };
  const ends = ring.map((a, i) => edgeFrame(a, ring[(i + 1) % 4]));
  const front = ends.reduce((best, f) => {
    if (f.length > 20) return best;
    return !best || f.point(f.length / 2)[1] > best.point(best.length / 2)[1] ? f : best;
  }, null);
  const walls = ring.slice(), stair = ends.indexOf(front);
  walls[stair] = front.point(0, -setback);
  walls[(stair + 1) % 4] = front.point(front.length, -setback);
  return { walls, stairEnds: [stair], setback, direction: id % 2 ? 1 : -1 };
}

// A straight flight stands clear of the brick at the avenue end.
// Cut both doors into the shell and carry the upper landing back to
// the jambs. Everything stays within the original stair setback.
function avenueEnd(mass, bricks, f, tone, dir, outline, lincoln) {
  const { length: w, point, band, rect, panel } = f;
  const x = w / 2, l = x - 0.71, r = x + 0.71, back = -0.43;
  for (const [a, b] of [[0, l], [r, w]]) {
    band(a, b, 0, 0.19, 0.05, masonry[2]);
    const mid = (a + b) / 2, lower = (mid - x) * dir > 0;
    if (lincoln) {
      lincolnFlank(f, { bricks, tone, outline, eaves }, a, b, lower);
    } else {
      brickFace(bricks, point(a), point(b), eaves, tone, 0, { offset: a });
      sash(f, mid, 4.1, 1.96, 1.22, windows[3]);
      if (lower) sash(f, mid, 1.06, 1.96, 1.25, sky);
    }
    // Insert the stacked doors between the two window cuts in wall order.
    if (b === l) outline.push(point(l), point(l, back), point(r, back), point(r));
  }
  for (const y of [0, landing]) {
    const top = y ? eaves : landing;
    band(l, r, y + 2.38, top, 0, tone, back);
    brickFace(bricks, point(l), point(r), top, tone, y + 2.38, { rise: y + 2.38 });
    band(x - 0.58, x + 0.58, y, y + 2.38, back + 0.11, lintel, back);
    panel(x - 0.49, x + 0.49, y + 0.13, y + 2.27, bronze, back + 0.13);
    panel(x - 0.44, x + 0.44, y + 1.04, y + 2.21, recess, back + 0.15, windows[3]);
    panel(x - 0.44, x + 0.44, y + 0.92, y + 1.04, lintel, back + 0.16);
  }
  // Cast landings carried by two brick cheeks and inclined stringers.
  const toe = x - dir * 0.92, edge = x + dir * 0.92;
  const span = (a, b) => [Math.min(a, b), Math.max(a, b)];
  for (const p of [toe, edge]) {
    band(p - 0.12, p + 0.12, 0, landing - 0.17, 1.17, tone);
    const cheek = rect(p - 0.12, p + 0.12, 1.17, 0);
    for (const i of [3, 0, 1]) {
      brickFace(bricks, cheek[i], cheek[(i + 1) % 4], landing - 0.17, tone, 0, { offset: i === 0 ? p - 0.12 : 0 });
    }
  }
  band(x - 1.05, x + 1.05, landing - 0.17, landing, 1.3, cornice, back);
  band(x - 1.11, x + 1.11, 5.43, 5.56, 1.35, bronze);
  mass.loft(rect(x - 1.11, x + 1.11, 1.35, 0), rect(x - 0.28, x + 0.28, 0.18, 0),
    5.56, 6.07, slate, { cap: true });
  const rise = landing / 17, pitch = (x - 1.04) / 16;
  const at = i => toe + (i - 16) * dir * pitch;
  const slope = (d, width, y, thickness) => {
    const slice = t => rect(t - thickness / 2, t + thickness / 2, d + width, d);
    mass.loft(slice(at(0)), slice(toe), rise + y, landing + y, slate, { cap: true, soffit: true });
  };
  band(...span(at(0), at(1)), 0, rise - 0.096, 1.22, slate, 0.07);
  slope(0.1, 0.09, -0.13, 0.19);
  slope(1.11, 0.09, -0.13, 0.19);
  slope(1.14, 0.07, 1.01, 0.11);
  // Keep the wall rail parallel to the outer guard. Tie the brackets
  // to every fourth tread.
  lincolnFlight(mass, f, at, rise, landing, edge);
  slope(0.136, 0.058, 0.912, 0.081);
  for (let i = 0; i <= 16; i += 4) {
    const u = at(i), y = (i + 1) * rise + 0.912;
    band(u - 0.049, u + 0.049, y - 0.067, y + 0.059, 0.075, bronze);
    band(u - 0.027, u + 0.027, y - 0.029, y + 0.029, 0.168, slate);
  }
  for (let i = 0; i < 16; i++) {
    const y = (i + 1) * rise, t = at(i);
    band(...span(t, at(i + 1)), y - 0.096, y, 1.26, cornice, 0.04);
    band(t - 0.022, t + 0.022, y, y + 1.03, 1.2, slate, 1.15);
  }
  band(...span(toe, edge), landing + 0.98, landing + 1.05, 1.21, slate, 1.14);
  for (let i = 0; i <= 10; i++) {
    const t = toe + dir * 0.184 * i;
    band(t - 0.02, t + 0.02, landing, landing + 1, 1.2, slate, 1.15);
  }
  for (let j = 1; j < 7; j++) {
    band(edge - 0.021, edge + 0.021, landing, landing + 1, j * 0.165 + 0.045, slate, j * 0.165);
  }
  band(edge - 0.04, edge + 0.04, landing + 0.98, landing + 1.05, 1.15, slate);
}

export function youngTerrace(mass, bricks, shingles, building, glass = mass) {
  const { id } = building;
  const { walls: ring, stairEnds, direction, lincoln } = rowLayout(building);
  const length = i => edgeFrame(ring[i], ring[i + 1]).length;
  const loop = length(0) > length(1) ? ring : [...ring.slice(1), ring[0]];
  const sides = loop.map((a, i) => face(mass, a, loop[(i + 1) % 4]));
  const tone = [masonry[0], brick[2], masonry[0], masonry[2]][id % 4];
  const outline = [];
  const boulevard = boulevardRows.has(id), inner = courtRows.has(id);
  const folded = avenueRows.includes(id) || schoolRows.has(id);
  const terrace = folded || inner;
  const pairedLights = id === 407247076 || bendRows.has(id) || inner;
  for (const [i, f] of sides.entries()) {
    outline.push(loop[i]);
    if (stairEnds.some(end => loop[i] === ring[end])) {
      avenueEnd(mass, bricks, f, tone, direction, outline, lincoln);
      stairGable(mass, f, direction, glass, lincoln);
    } else if (i % 2) {
      loopEnd(mass, bricks, shingles, f, tone, outline, id);
    } else if (pairedLights || boulevard || lincoln) {
      // Over Lincoln and Saint Pauls the double sash lines up with
      // the hood. Fit the darker brick between the two inner jambs.
      const pairs = rowDoors(f.length, lincoln?.pairs);
      const half = f.length / pairs.length / 2;
      const panelHalf = pairedLights ? half * 0.39 : half * 0.36 - 0.89;
      for (const x of pairs) terracePanel(bricks, f, x, panelHalf);
      // Leave a solid return between the deep gable porch and the
      // first single sash, including the skew end beside Lincoln.
      const corner = inner ? 0.62 : 0.22;
      courtTrim(mass, f, pairs, id + i, {
        bricks, tone, outline, eaves, panelHalf: boulevard ? 0 : panelHalf, corner, lincoln, glass,
      });
    } else courtWall(mass, bricks, shingles, f, tone, outline, id + i);
  }
  mass.block(outline, { top: eaves, tone, edges: false });
  // The low ridge continues across the Lincoln stair gables, as
  // on the Young Terrace frontage in the Aspire study (p. 22).
  roof(mass, bricks, shingles, sides, tone, terrace || stairEnds.length > 0, folded);
}
