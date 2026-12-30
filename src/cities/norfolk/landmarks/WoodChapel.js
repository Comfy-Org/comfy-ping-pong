import { FRONTAGE as t } from '../materials.js';
import { bar, doors, roundel } from './NorthTrim.js';
import { roofSheets } from './parts.js';
import { brickFace, face, lights } from './StreetFront.js';

// Keep the rake above the side wing on the axis of the nave. The
// rear wall steps out to one side beyond the ridge line.
export function chapelRoof(mass, decks, front) {
  const { length: w, point, rect, band } = front;
  const x = w / 2, span = x + 0.32, back = -23.4;
  const gable = r => rect(x - r, x + r, 0.43, back);
  mass.loft(gable(span), gable(0.08), 6.27, 10.13, t.slate, { cap: true, soffit: true });
  const slope = (10.13 - 6.27) / (span - 0.08);
  for (const side of [-1, 1]) {
    const eave = x + side * span;
    const pitch = rect(Math.min(eave, x), Math.max(eave, x), 0.43, back);
    roofSheets(decks, pitch, 6.309, side < 0 ? 3 : 1, 0.81, slope);
    band(eave - 0.084, eave + 0.084, 6.113, 6.27, 0.46, t.lintel, back);
    band(eave - 0.107, eave + 0.107, 6.266, 6.34, 0.46, t.slate, back);

    // Fold the gutter below the drip edge, with a short return to
    // the hopper on the front wall. Stop it over the flat wing.
    const end = side < 0 ? -8.93 : back;
    const trough = r => rect(eave - r, eave + r, 0.395, end);
    mass.loft(trough(0.086), trough(0.164), 5.94, 6.105, t.bronze, { soffit: true });
    band(eave - 0.18, eave + 0.18, 6.105, 6.15, 0.422, t.slate, end);
    const pipe = x + side * (x - 0.36);
    band(Math.min(pipe, eave), Math.max(pipe, eave), 5.955, 6.102, 0.403, t.bronze, 0.251);
  }
  mass.loft(gable(0.23), gable(0.044), 10.115, 10.285, t.slate, { cap: true });

  const rear = face(mass, point(w, back), point(0, back));
  for (const [f, d] of [[front, 0.48], [rear, 0.04]]) {
    mass.loft(f.rect(0, w, d, -0.1), f.rect(x - 0.08, x + 0.08, d, -0.1), 6.27, 9.99, t.precast);
    for (const s of [-1, 1]) {
      bar(mass, f, x, 10.07, x + s * (x + 0.29), 6.24, 0.19, d + 0.104, t.lintel);
      bar(mass, f, x, 9.73, x + s * (x - 0.64), 6.42, 0.067, d + 0.071, t.cornice);
    }
    f.band(-0.21, w + 0.21, 6.14, 6.34, d + 0.11, t.lintel);
    f.band(-0.32, w + 0.32, 6.33, 6.421, d + 0.162, t.cornice);
    roundel(mass, f, x, 7.54, 0.951, d + 0.051, t.lintel, 24);
    roundel(mass, f, x, 7.54, 0.812, d + 0.084, t.recess, 24);
    for (let j = -4; j <= 4; j++) {
      const y = 7.54 + j * 0.16, r = Math.sqrt(0.79 ** 2 - (y - 7.54) ** 2);
      f.band(x - r, x + r, y - 0.047, y + 0.047, d + 0.135, t.lintel, d + 0.054);
    }
  }
}

// A narrow leaded border follows the panes around the bronze centre
// bar. Set the coloured glass behind the projecting stone.
function chapelLight(mass, glass, f, x, half, sill, head, depth) {
  const { band } = f;
  const back = face(mass, f.point(0, -depth), f.point(f.length, -depth));
  const l = x - half, r = x + half;
  band(l, r, sill - 0.068, sill, 0.24, t.lintel, -depth);
  band(l, r, head - 0.046, head, 0.19, t.cornice, -depth);
  leadedPane(mass, glass, back, x, half, sill, head);
  const pane = (l, r, low, high, tone, d, upper) => f.panel(l, r, low, high, tone, d - depth, upper);
  const rows = head - sill < 2 ? 3 : 6;
  const h = (head - sill) / rows;
  band(x - half - 0.129, x + half + 0.129, sill - 0.17, sill - 0.031, 0.259, t.precast, -depth);
  band(x - half - 0.084, x + half + 0.084, head, head + 0.107, 0.201, t.lintel, -depth);
  band(x - 0.118, x + 0.118, head - 0.031, head + 0.19, 0.23, t.precast);
  for (const s of [-1, 1]) {
    const u = x + s * half;
    band(u - 0.046, u + 0.046, sill - 0.034, head, 0.187, t.cornice, -depth);
    const lead = u - s * 0.145, edge = u - s * 0.087;
    pane(lead - 0.017, lead + 0.017, sill, head, t.bronze, 0.174);
    for (let j = 0; j < rows; j++) {
      const y = sill + j * h;
      pane(edge - 0.038, edge + 0.038, y + 0.056, y + h - 0.014,
        j % 2 ? t.patina : t.lancet, 0.165, t.sky);
    }
  }
  for (let j = 1; j < rows; j++) pane(x - half, x + half, sill + h * j, sill + h * j + 0.046, t.bronze, 0.175);
}

// Match the diamonds on the Wood elevation. The bronze frame and
// the inset coloured pieces are both behind the stone reveal.
function leadedPane(mass, glass, f, x, half, sill, head) {
  f.panel(x - half, x + half, sill, head, t.bronze, 0.116);
  glass.panel(f.point(x - half + 0.062), f.point(x + half - 0.062), sill + 0.06, head - 0.06,
    t.lancet, 0.147, t.sky);
  f.band(x - 0.033, x + 0.033, sill, head, 0.18, t.bronze, 0.119);
  // Thin two-sided panes share the existing glass and trim batches.
  const scale = half / 0.665;
  const piece = (batch, y, radius, height, d, tone) => {
    const slice = r => [f.point(x - r * scale, d), f.point(x + r * scale, d)];
    batch.loft(slice(0.014), slice(radius), y - height, y, tone);
    batch.loft(slice(radius), slice(0.014), y, y + height, tone);
  };
  const centres = head - sill < 2 ? [(sill + head) / 2] : [sill + 1.16, head - 1.16];
  for (const y of centres) {
    piece(mass, y, 0.449, 0.524, 0.188, t.bronze);
    piece(glass, y, 0.396, 0.46, 0.197, t.patina);
    piece(mass, y, 0.193, 0.264, 0.206, t.bronze);
    piece(glass, y, 0.151, 0.209, 0.215, t.shop);
  }
}

// Cut the backing wall in frontage order. The brick plane runs from
// right to left, so measure the bond from the far end of each piece.
function chapelWall(mass, bricks, glass, f, openings, top, tone) {
  const { point, band, length } = f;
  const skin = (l, r, low, high) => brickFace(bricks, point(l), point(r), high, tone, low,
    { offset: length - r, rise: low });
  const cuts = [];
  let start = 0;
  for (const { x, half, depth, sill, head, wing } of openings) {
    const l = x - half, r = x + half;
    cuts.push(point(l), point(l, -depth), point(r, -depth), point(r));
    skin(start, l, 0, top);
    skin(l, r, head, top);
    band(l, r, head, top, 0, tone, -depth);
    start = r;
    if (sill === 0) {
      const pane = face(mass, point(0, -depth), point(length, -depth));
      // Break the plinth at both entrances. The mat and threshold
      // stop at the original building line where the walk begins.
      band(0, l, 0, 0.38, 0.055, t.cornice);
      band(r, length, 0, 0.38, 0.055, t.cornice);
      band(l, r, 0, 0.036, 0, t.precast, -depth);
      const mat = wing ? half - 0.11 : half / 2;
      band(x - mat, x + mat, 0.036, 0.042, -0.12, t.slate, -depth + 0.18);
      if (wing) chapelWing(mass, glass, f, pane, x, half, depth, head);
      else portal(glass, f, pane, x, half, depth, head);
      continue;
    }
    skin(l, r, 0, sill);
    band(l, r, 0, sill, 0, tone, -depth);
    chapelLight(mass, glass, f, x, half, sill, head, depth);
  }
  skin(start, length, 0, top);
  return cuts;
}

export function chapelWindows(mass, bricks, glass, f, wing, top, tone) {
  const count = Math.round(f.length / 3.3), pitch = f.length / count;
  const openings = [];
  if (wing) openings.push({ x: pitch / 2, half: 0.96, depth: 0.78, sill: 0, head: 4.75, wing });
  for (let j = wing ? 1 : 0; j < count; j++) {
    openings.push({ x: pitch * (j + 0.5), half: 0.665, depth: 0.39, sill: 1.27, head: 4.75 });
  }
  return chapelWall(mass, bricks, glass, f, openings, top, tone);
}

// The upper light shares the adjacent window's reveal. Step the doors
// farther back below the suspended hood, on the axis of the side walk.
function chapelWing(mass, glass, f, back, x, half, depth, head) {
  const { band, rect } = f;
  const l = x - half, r = x + half, reveal = 0.39, sill = 3.34, light = 0.665;
  band(l, r, 3.09, head, -reveal, t.bronze, -depth);
  band(l, r, 3.09, sill, 0, t.precast, -reveal);
  band(l, x - light, sill, head, 0.045, t.precast, -reveal);
  band(x + light, r, sill, head, 0.045, t.precast, -reveal);
  chapelLight(mass, glass, f, x, light, sill, head, reveal);

  lights(glass, back, x - 0.92, x + 0.92, 0.06, 2.93, 2, t.bronze);
  doors(back, x, 0.92, t.bronze, 2.39);
  back.band(l, r, 0.036, 0.123, 0.153, t.bronze);
  back.band(l, r, 2.85, 2.93, 0.143, t.bronze);
  band(x - 1.29, x + 1.29, 2.93, 3.09, 1.26, t.slate, -depth);
  band(x - 1.33, x + 1.33, 3.09, 3.16, 1.31, t.cornice);
  band(x - 1.31, x + 1.31, 3.045, 3.09, 1.299, t.lintel, 1.25);
  band(x - 0.14, x + 0.14, 2.89, 2.93, 0.87, t.lintel, 0.62);
  for (const side of [-1, 1]) {
    const u = x + side * 1.024;
    const leaf = x + side * 0.46;
    const edge = x + side * 0.92;
    back.band(edge - 0.044, edge + 0.044, 2.39, 2.93, 0.128, t.bronze);
    back.band(leaf - 0.419, leaf + 0.419, 0.83, 0.918, 0.132, t.bronze);
    back.band(leaf - 0.022, leaf + 0.022, 2.475, 2.85, 0.104, t.bronze);
    band(u - 0.085, u + 0.085, 0, 2.93, 0.21, t.lintel, -depth);
    band(u - 0.139, u + 0.139, 0, 0.41, 0.26, t.precast, -depth);
    band(u - 0.086, u + 0.086, 3.16, 3.205, 1.19, t.bronze, 1.018);
    const stay = d => rect(u - 0.027, u + 0.027, d, d - 0.063);
    mass.loft(stay(1.14), stay(0.088), 3.16, 4.18, t.bronze);
    band(u - 0.082, u + 0.082, 4.06, 4.26, 0.103, t.bronze);
  }
}

// The plinth stops at the porch. Return the stone jambs and canopy
// to the door frame, with the threshold entirely behind the walk.
function portal(glass, f, back, x, half, depth, canopyTop) {
  const head = canopyTop - 0.28;
  const l = x - half, r = x + half;
  f.band(x - 2.55, x + 2.55, head, canopyTop, 1.54, t.precast, -depth);
  lights(glass, back, l, r, 0.06, head, 4, t.bronze);
  doors(back, x, half / 2, t.bronze, 2.67);
  back.band(l, r, 2.67, 2.78, 0.172, t.bronze);
  back.band(l, r, 0.036, 0.123, 0.153, t.bronze);
  for (const s of [-1, 1]) {
    const edge = x + s * half;
    f.band(edge - 0.051, edge + 0.051, 0, head, 0.23, t.lintel, -depth);
    f.band(edge - 0.09, edge + 0.09, 0, 0.43, 0, t.precast, -depth);
    f.band(edge - 0.09, edge + 0.09, 3.08, head, 0, t.precast, -depth);
    back.band(edge - 0.106, edge + 0.106, 0.036, head, 0.156, t.bronze);
    const leaf = x + s * half / 4;
    back.band(leaf - 0.47, leaf + 0.47, 0.28, 0.36, 0.148, t.bronze);
    for (const u of [leaf, x + s * half * 0.75]) {
      back.panel(u - 0.027, u + 0.027, 2.78, head, t.bronze, 0.135);
      back.band(u - 0.504, u + 0.504, 0.83, 0.935, 0.139, t.bronze);
    }
  }
}

export function chapelFront(mass, bricks, glass, f, top, tone) {
  const { length: w, band, panel } = f;
  const x = w / 2;
  const sidelight = { half: 0.49, depth: 0.39, sill: 1.37, head: 4.78 };
  const cuts = chapelWall(mass, bricks, glass, f, [
    { x: x - 4.29, ...sidelight },
    { x, half: 2.15, depth: 0.96, sill: 0, head: 3.6 },
    { x: x + 4.29, ...sidelight }
  ], top, tone);
  // Return the gable cornice onto a row of small dentils. The
  // two rain leaders discharge outside the planted entrance beds.
  const count = Math.round(w / 0.43);
  for (let j = 0; j < count; j++) {
    const u = (j + 0.5) * w / count;
    band(u - 0.101, u + 0.101, 5.97, 6.15, 0.396, t.lintel, 0.12);
  }
  band(x - 2.67, x + 2.67, 3.57, 3.68, 1.62, t.slate);
  for (const s of [-1, 1]) {
    const a = x + 2.34 * s;
    const pipe = x + s * (x - 0.36);
    const elbow = d => f.rect(pipe - 0.063, pipe + 0.063, d, d - 0.126);
    band(pipe - 0.063, pipe + 0.063, 0.24, 5.68, 0.22, t.bronze, 0.094);
    mass.loft(elbow(0.22), elbow(0.39), 5.68, 5.87, t.bronze);
    band(pipe - 0.139, pipe + 0.139, 5.87, 6.14, 0.466, t.bronze, 0.21);
    mass.loft(elbow(0.46), elbow(0.22), 0.107, 0.24, t.bronze);
    band(pipe - 0.154, pipe + 0.154, 0, 0.057, 0.74, t.precast);
    for (const y of [0.62, 3.04, 5.57]) band(pipe - 0.087, pipe + 0.087, y, y + 0.06, 0.241, t.cornice);
    const leaf = x + s * 0.538;
    band(leaf - 0.43, leaf + 0.43, 3.278, 3.32, 1.18, t.lintel, 0.97);
    band(a - 0.18, a + 0.18, 0, 3.35, 0.29, t.lintel);
    band(a - 0.28, a + 0.28, 0, 0.43, 0.34, t.precast);
    band(a - 0.25, a + 0.25, 3.08, 3.34, 0.39, t.precast);
    const lamp = x + s * 2.92;
    band(lamp - 0.113, lamp + 0.113, 1.72, 2.48, 0.174, t.bronze);
    panel(lamp - 0.078, lamp + 0.078, 1.81, 2.39, t.shop, 0.184, t.lintel);
    const brace = d => f.rect(a - 0.05, a + 0.05, d, d - 0.109);
    mass.loft(brace(0.33), brace(1.28), 2.76, 3.31, t.bronze);
    band(a - 0.128, a + 0.128, 3.23, 3.33, 1.43, t.lintel);
  }
  band(x - 2.63, x + 2.63, 3.282, 3.371, 1.59, t.cornice, 1.5);
  band(x - 2.49, x + 2.49, 3.442, 3.512, 1.572, t.lintel, 1.511);
  return cuts;
}
