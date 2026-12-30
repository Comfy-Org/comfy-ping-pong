import { FRONTAGE as t } from '../materials.js';
import { bar, doors } from './NorthTrim.js';
import { brickFace, face, lights } from './StreetFront.js';
import { terraceHip } from './Yarmouth.js';

// The York soldier courses turn onto the narrower end windows. Splay
// the centre stone and leave the joints on either side of it exposed.
export function brickHead(mass, { rect, panel, band }, x, head) {
  band(x - 0.94, x + 0.94, head + 0.075, head + 0.295, 0.118, t.masonry[2]);
  for (let j = 1; j <= 5; j++) {
    for (const s of [-1, 1]) {
      const a = x + s * j * 0.169;
      panel(a - 0.011, a + 0.011, head + 0.079, head + 0.291, t.stone, 0.126);
    }
  }
  const cut = w => rect(x - w, x + w, 0.171, 0.035);
  mass.loft(cut(0.089), cut(0.147), head + 0.032, head + 0.343, t.precast, { cap: true, soffit: true });
}

function flutedJambs({ band, panel }, x, half, sill, head) {
  for (const s of [-1, 1]) {
    const a = x + s * (half + 0.083);
    band(a - 0.076, a + 0.076, sill - 0.08, head + 0.083, 0.148, t.lintel);
    panel(a - 0.021, a + 0.021, sill, head, t.cornice, 0.154);
  }
}

// Fluted reveals frame the four-light windows in the rusticated base.
export function baseWindow(f, x, sill, head) {
  const { band, panel } = f;
  flutedJambs(f, x, 0.825, sill, head);
  for (const s of [-1, 1]) {
    const u = x + s * 0.414;
    panel(u - 0.018, u + 0.018, sill + 0.061, head - 0.064, t.lintel, 0.133);
  }
  band(x - 1.025, x + 1.025, head + 0.075, head + 0.202, 0.187, t.lintel);
  band(x - 0.996, x + 0.996, sill - 0.14, sill - 0.077, 0.185, t.cornice);
}

// Continue the six stone courses around from the ends. The York
// windows are wider, with their own brick heads and projecting sills.
export function yorkBase(f, dy, pitch, door) {
  const { length, panel, band } = f;
  for (const [l, r] of [[0, door * pitch], [(door + 1) * pitch, length]]) {
    band(l, r, 0, 0.32, 0.105, t.cornice);
    band(l, r, 0.32, 0.39, 0.142, t.precast);
    for (let k = 1; k < 6; k++) {
      const y = k * dy / 6;
      panel(l, r, y, y + 0.029, t.cornice, 0.035);
    }
    band(l, r, dy - 0.16, dy, 0.1, t.cornice);
    band(l, r, dy, dy + 0.075, 0.184, t.lintel);
  }
}

export function yorkWindow(f, x, half, head) {
  const { band, panel } = f;
  flutedJambs(f, x, half, 0.87, head);
  for (const s of [-1, 1]) {
    const u = x + s * (half - 0.056);
    band(u - 0.108, u + 0.108, 0.572, 0.747, 0.157, t.precast);
    band(u - 0.137, u + 0.137, 0.679, 0.747, 0.182, t.lintel);
  }
  panel(x - half + 0.11, x + half - 0.11, 0.567, 0.73, t.stone, 0.051);
  panel(x - half + 0.18, x + half - 0.18, 0.604, 0.73, t.precast, 0.063);
}

// The projecting ochre pairs have inset panels between floors and
// louvred side panels. The deeper heads line up with the loggia lintels.
export function towerWindow({ band, panel }, x, sill, head, first) {
  for (const s of [-1, 1]) {
    const u = x + s * 1.2;
    panel(u - 0.16, u + 0.16, sill, head, t.masonry[1], 0.048);
    for (let j = 1; j < 12; j++) {
      const y = sill + j * (head - sill) / 12;
      panel(u - 0.124, u + 0.124, y, y + 0.037, t.masonry[2], 0.06);
    }
  }
  band(x - 1.01, x + 1.01, head + 0.074, head + 0.19, 0.172, t.precast);
  if (first) return;
  panel(x - 0.911, x + 0.911, sill - 0.925, sill - 0.123, t.stone, 0.043);
  panel(x - 0.818, x + 0.818, sill - 0.829, sill - 0.219, t.masonry[3], 0.056);
}

// The Duke end in the Clancy & Theys exterior view has a raised
// doorway. Fit all four risers inside the recess so the approach
// between the planted beds remains flush with the public walk.
export function dukeSteps(mass, glass, f, depth, ceiling) {
  const { point, band, length: w } = f, x = w / 2;
  const rise = 0.14, run = 0.32, landing = depth - 3 * run, sill = 4 * rise;
  for (let j = 0; j < 4; j++) {
    const y = (j + 1) * rise, nose = depth - j * run;
    band(0, w, y - rise, y - 0.046, nose - 0.028, t.cornice);
    band(0, w, y - 0.046, y, nose, t.lintel);
  }
  band(x - 1.225, x + 1.225, 0, 0.015, depth + 0.18, t.precast, depth - 0.026);
  lights(glass, f, x - 0.9, x + 0.9, sill, ceiling - 0.17, 2, t.bronze);
  band(x - 0.91, x + 0.91, sill + 2.11, sill + 2.2, 0.14, t.bronze);
  band(0, w, ceiling - 0.17, ceiling, 0.22, t.lintel);
  band(0, w, ceiling - 0.09, ceiling, depth + 0.085, t.cornice, depth - 0.56);
  band(x - 0.91, x + 0.91, sill, sill + 0.19, 0.109, t.bronze);
  for (const u of [x - 0.88, x, x + 0.88]) {
    band(u - 0.037, u + 0.037, sill, ceiling - 0.17, 0.127, t.bronze);
  }
  for (const side of [-1, 1]) {
    const jamb = x + side * 0.99, pull = x + side * 0.13;
    band(jamb - 0.097, jamb + 0.097, sill, ceiling - 0.17, 0.176, t.lintel);
    band(pull - 0.026, pull + 0.026, sill + 0.84, sill + 1.44, 0.183, t.bronze, 0.064);
    const cheek = side < 0 ? face(mass, point(0, depth), point(0))
      : face(mass, point(w), point(w, depth));
    for (let j = 1; j < 6; j++) {
      const y = j * ceiling / 6;
      cheek.panel(0, depth, y, y + 0.029, t.cornice, 0.011);
    }
    const lamp = x + side * 0.73;
    band(lamp - 0.13, lamp + 0.13, ceiling - 0.024, ceiling, 1.12, t.lintel, 0.86);

    // Returned bronze handrails follow the nosings, then run level
    // on the upper landing. The posts stay tight to the cheeks.
    const u = x + side * 1.18;
    const rail = face(mass, point(u), point(u, depth));
    const foot = depth - 0.08, head = landing - 0.08;
    for (const [d, y] of [[foot, rise], [head, sill], [0.38, sill]]) {
      band(u - 0.025, u + 0.025, y, y + 0.89, d + 0.025, t.bronze, d - 0.025);
    }
    bar(mass, rail, head, sill + 0.89, foot, rise + 0.89, 0.058, 0.029, t.bronze);
    bar(mass, rail, 0.35, sill + 0.89, head, sill + 0.89, 0.058, 0.029, t.bronze);
  }
}

// On Yarmouth the paired doors sit level with the deeper brick apron.
export function endPortal(glass, f) {
  const { band, panel, length } = f, x = length / 2;
  lights(glass, f, x - 0.8, x + 0.8, 0.06, 2.84, 2, t.bronze);
  doors(f, x, 0.76, t.bronze, 2.31);
  panel(x - 0.034, x + 0.034, 2.32, 2.84, t.bronze, 0.13);
  band(x - 0.92, x + 0.92, 0, 0.046, 0.31, t.cornice);
  band(x - 1.14, x + 1.14, 2.84, 3.04, 0.65, t.lintel);
  band(x - 1.21, x + 1.21, 3.04, 3.13, 0.72, t.cornice);
  for (const s of [-1, 1]) {
    const a = x + s * 0.91;
    band(a - 0.111, a + 0.111, 0.04, 2.84, 0.21, t.lintel);
    band(a - 0.15, a + 0.15, 0.05, 0.41, 0.25, t.precast);
    band(a - 0.15, a + 0.15, 2.68, 2.84, 0.36, t.precast);
    band(a - 0.075, a + 0.075, 1.61, 1.98, 0.33, t.bronze, 0.2);
    panel(a - 0.053, a + 0.053, 1.67, 1.93, t.shop, 0.342);
  }
}

// The Yarmouth doors open onto a deeper apron. Spring the two brackets
// from the stone jambs so the shelter needs no posts on the approach.
export function yarmouthHood(mass, { length, band, rect, panel }) {
  const x = length / 2;
  for (const s of [-1, 1]) {
    const a = x + s * 0.91;
    const knee = (w, d) => rect(a - w, a + w, d, 0.19);
    band(a - 0.12, a + 0.12, 2.29, 2.41, 0.39, t.precast, 0.18);
    mass.loft(knee(0.087, 0.32), knee(0.117, 1.17), 2.41, 2.78, t.lintel, { soffit: true });
    band(a - 0.144, a + 0.144, 2.78, 2.86, 1.32, t.precast, 0.33);
    const u = x + s * 0.39;
    panel(u - 0.021, u + 0.021, 2.39, 2.84, t.bronze, 0.128);
    band(u - 0.15, u + 0.15, 2.814, 2.86, 1.19, t.shop, 0.96);
  }
  band(x - 1.21, x + 1.21, 2.85, 2.97, 1.51, t.lintel, 0.63);
  band(x - 1.31, x + 1.31, 2.97, 3.05, 1.61, t.bronze);
  // The side hips cut the outer seams short. Keep the flashing below
  // the second-storey sills and close the underside over the lintel.
  mass.loft(rect(x - 1.28, x + 1.28, 1.58, 0), rect(x - 0.69, x + 0.69, 0.12, 0),
    3.05, 3.57, t.slate, { cap: true, soffit: true });
  for (let i = -3; i <= 3; i++) {
    const u = x + i * 0.32, rise = Math.min(1, (1.28 - Math.abs(i * 0.32)) / 0.59);
    const fold = d => rect(u - 0.016, u + 0.016, d + 0.047, d - 0.024);
    mass.loft(fold(1.58), fold(1.58 - rise * 1.46), 3.05, 3.05 + rise * 0.52, t.bronze);
  }
  band(x - 0.73, x + 0.73, 3.54, 3.62, 0.18, t.bronze);
}

// The two high cornices turn down York to the second pier. Close
// each one with a low metal hip behind the white fascia, keeping the
// ridge below the neighbouring slate mansard.
export function yorkCrowns(mass, f, h) {
  const { length, band, rect } = f;
  const pitch = length / Math.round(length / 4.35);
  const pier = length - 2 * pitch, end = pier - 6 * pitch;
  band(end, pier, h - 0.16, h + 0.41, 0.13, t.lintel, -0.36);
  band(end - 0.09, pier, h + 0.41, h + 0.52, 0.22, t.precast, -0.47);
  for (const [l, r] of [[0, 2 * pitch], [pier, length]]) {
    const left = l === 0;
    band(l, r, h - 0.12, h + 1.22, 0.18, t.masonry[3], -0.68);
    band(l - 0.19, r + 0.19, h + 0.38, h + 0.53, 0.33, t.lintel, -0.06);
    band(left ? l + 0.8 : l - 0.33, left ? r + 0.33 : r - 0.8,
      h + 1.22, h + 1.55, 0.68, t.lintel, -0.8);
    crownBrackets(mass, f, l, r, h);

    const eave = h + 1.56, rise = 0.76;
    mass.block(rect(l + 0.09, r - 0.09, -0.09, -8.82),
      { base: h, top: eave, tone: t.roofs[1], edges: false });
    const skirt = rect(l - 0.28, r + 0.28, 0.28, -9.12);
    const dx = (r - l + 0.56) / 2 - 0.29, dz = 4.41;
    const cap = rect(l - 0.28 + dx, r + 0.28 - dx, 0.28 - dz, -9.12 + dz);
    mass.loft(skirt, cap, eave, eave + rise, t.slate, { cap: true, soffit: true });
    terraceHip(mass, skirt, dx, dz, eave, rise);
  }
}

export function crownBrackets(mass, { rect, band }, l, r, h) {
  for (let x = l + 0.5; x < r; x += 1.42) {
    const corbel = d => rect(x - 0.14, x + 0.14, d, 0.16);
    // The corbel curls out from a narrow heel to the bearing block.
    mass.loft(corbel(0.29), corbel(0.33), h + 0.53, h + 0.8, t.lintel);
    mass.loft(corbel(0.33), corbel(0.44), h + 0.8, h + 0.97, t.lintel);
    mass.loft(corbel(0.44), corbel(0.61), h + 0.97, h + 1.11, t.lintel);
    band(x - 0.18, x + 0.18, h + 1.11, h + 1.22, 0.64, t.precast, 0.16);
  }
}

// The Duke and Yarmouth views show narrow paired lights with pale
// arched heads. Run the dark cheeks and flashing into the roof pitch.
export function mansardDormer(mass, glass, { band, rect, point }, x, base, slope) {
  const sill = base + 0.76, head = base + 2.43, foot = sill - 0.13;
  const pitch = y => -(y - base) * slope;
  const l = x - 0.47, r = x + 0.47;
  const back = face(mass, point(l, -0.47), point(r, -0.47));
  lights(glass, back, 0, back.length, sill, head, 2, t.lintel);
  for (const u of [l, x, r]) band(u - 0.033, u + 0.033, sill, head, -0.357, t.lintel, -0.47);

  for (const side of [-1, 1]) {
    const u = x + side * 0.54;
    const cheek = y => rect(u - 0.062, u + 0.062, -0.33, pitch(y) - 0.04);
    mass.loft(cheek(foot), cheek(head), foot, head, t.slate);
    const fold = y => rect(u - 0.12, u + 0.12, pitch(y) + 0.074, pitch(y) - 0.03);
    mass.loft(fold(foot), fold(head), foot, head, t.tires);
    band(u - 0.071, u + 0.071, sill, head, -0.264, t.lintel, -0.46);
  }
  // Flash the foot of the opening over the standing seams and pitch
  // the sill out from the inset frame to the projecting drip.
  const section = (half, front, rear) => rect(x - half, x + half, front, rear);
  mass.loft(section(0.65, -0.19, -0.32), section(0.65, -0.29, -0.5),
    base + 0.42, sill - 0.08, t.slate, { soffit: true });
  band(x - 0.64, x + 0.64, sill - 0.08, sill, -0.182, t.precast, -0.5);
  mass.loft(section(0.62, -0.182, -0.47), section(0.62, -0.353, -0.47),
    sill, sill + 0.054, t.lintel, { cap: true });

  // A shallow barrel returns to the slate behind the pale arch.
  // Leave a narrow flat at the crown so the last face has width.
  const spring = head + 0.087;
  band(x - 0.635, x + 0.635, head, spring, -0.224, t.lintel, pitch(spring) - 0.02);
  const arch = (half, rise, front, rear, tone) => {
    const curve = p => section(half * p, front, rear);
    const height = p => spring + rise * (1 - p * p);
    const steps = [1, 0.75, 0.5, 0.25, 0.035];
    for (let i = 1; i < steps.length; i++) {
      const p = steps[i - 1], q = steps[i];
      mass.loft(curve(p), curve(q), height(p), height(q), tone, { soffit: i === 1, cap: i === steps.length - 1 });
    }
  };
  arch(0.64, 0.166, -0.224, -0.244, t.lintel);
  arch(0.68, 0.202, -0.244, pitch(spring + 0.202) - 0.05, t.slate);
}

// Standing seams run up the slope, ending against the diagonal
// hip where the available width narrows before the ridge.
export function mansardSeams(mass, { length, rect, band }, base, top, inset) {
  const n = Math.round(length / 0.54);
  band(0, length, base, base + 0.09, 0.11, t.tires, -0.13);
  for (let i = 1; i < n; i++) {
    const x = i * length / n, run = Math.min(x, length - x, inset);
    const fold = d => rect(x - 0.023, x + 0.023, 0.042 - d, -0.018 - d);
    mass.loft(fold(0), fold(run), base, base + (top - base) * run / inset, t.tires);
  }
  const hip = d => rect(d - 0.072, d + 0.072, 0.072 - d, -0.072 - d);
  mass.loft(hip(0), hip(inset), base, top, t.slate, { cap: true });
}

// The York walk runs tight to the doors. Hang the deeper canopy from
// the brick piers, with a folded edge and lights under the outer beam.
export function yorkCanopy(mass, { band, panel, rect }, x, pitch) {
  const w = pitch / 2;
  // A narrow glazed strip runs above the paired bronze doors. Line
  // the soffit from the back beam to the folded outer edge.
  for (let i = -3; i <= 3; i++) {
    const u = x + i * 0.433;
    panel(u - 0.019, u + 0.019, 2.39, 2.92, t.bronze, 0.126);
    if (Math.abs(i) !== 2) band(u - 0.026, u + 0.026, 2.878, 2.915, 1.52, t.cornice, 0.21);
  }
  band(x - 0.92, x + 0.92, 2.28, 2.415, 0.17, t.bronze);
  for (const s of [-1, 1]) {
    const jamb = x + s * 0.86, side = x + s * 1.32;
    band(jamb - 0.052, jamb + 0.052, 0.06, 2.33, 0.164, t.bronze);
    panel(side - 0.395, side + 0.395, 0.86, 0.941, t.bronze, 0.125);
    panel(side - 0.395, side + 0.395, 0.234, 0.85, t.lancet, 0.113, t.windows[2]);
    band(side - 0.408, side + 0.408, 0.19, 0.26, 0.176, t.silver);
  }
  band(x - w, x + w, 2.97, 3.13, 1.62, t.bronze, 0.93);
  band(x - w, x + w, 3.13, 3.22, 1.67, t.silver, 0.96);
  band(x - w, x + w, 2.914, 2.98, 1.58, t.precast, 0.19);
  for (const s of [-1, 1]) {
    const u = x + s * (w - 0.37);
    const strut = d => rect(u - 0.034, u + 0.034, d, d - 0.081);
    mass.loft(strut(1.52), strut(0.185), 3.21, 3.87, t.bronze);
    band(u - 0.081, u + 0.081, 3.78, 3.97, 0.205, t.silver);
    band(u - 0.073, u + 0.073, 3.22, 3.29, 1.56, t.bronze, 1.37);
    const lamp = x + s * (w - 0.22);
    band(lamp - 0.082, lamp + 0.082, 1.66, 2.19, 0.296, t.slate, 0.153);
    panel(lamp - 0.055, lamp + 0.055, 1.73, 2.12, t.shop, 0.308);
    const light = x + s * 0.83;
    band(light - 0.22, light + 0.22, 2.89, 2.92, 1.27, t.shop, 1.068);
  }
}

const reveal = 0.33;

// The four-light casements sit behind a soldier course. The sill
// slopes out from the frame to a narrow projecting stone drip.
function pairedSash(mass, glass, f, back, l, r, sill, head, seed, brick) {
  const { band, panel, rect } = f, x = (l + r) / 2;
  lights(glass, back, l, r, sill, head, 2, t.lintel, seed);
  for (const u of [l + 0.033, x, r - 0.033]) {
    back.band(u - 0.034, u + 0.034, sill, head, 0.124, t.lintel);
  }
  const middle = (sill + head) / 2;
  back.band(l, r, middle - 0.034, middle + 0.034, 0.128, t.lintel);
  back.band(l, r, head - 0.069, head, 0.122, t.lintel);
  band(l - 0.048, r + 0.048, sill - 0.068, sill, 0.115, t.precast, -reveal);
  mass.loft(rect(l, r, 0.115, -reveal), rect(l, r, 0.13 - reveal, -reveal),
    sill, sill + 0.069, t.lintel, { cap: true });
  if (!brick) return;
  band(l - 0.054, r + 0.054, head, head + 0.206, 0.043, t.masonry[2], -reveal);
  for (let j = -8; j <= 8; j++) {
    const u = x + j * 0.1;
    panel(u - 0.006, u + 0.006, head, head + 0.206, t.stone, 0.051);
  }
}

// Tilt each blade out towards the street. The shorter ground vents
// have one fewer blade and no spandrel beneath the opening.
function louvres(mass, { rect, band }, l, r, bottom, head, count) {
  band(l, r, bottom, head, -0.22, t.bronze, -reveal);
  const toe = rect(l, r, -0.062, -0.09), heel = rect(l, r, -0.192, -0.22);
  for (let j = 0; j < count; j++) {
    const y = bottom + 0.023 + j * 0.115;
    mass.loft(toe, heel, y, y + 0.084, t.masonry[2], { cap: true, soffit: true });
  }
}

// Keep the four-light windows and vent stacks behind the ochre
// face. Cut the deeper balcony bays in the same order along the wall.
export function endOpenings(mass, glass, f, bays, dy, railDepth) {
  const { point, band, length } = f;
  const back = face(mass, point(0, -reveal), point(length, -reveal));
  const cuts = [];
  for (const { x, rail, vent } of bays) {
    if (rail) {
      cuts.push([x - 1, x + 1, railDepth]);
      continue;
    }
    const half = vent ? 0.23 : 0.84;
    const l = x - half, r = x + half;
    cuts.push([l, r, reveal]);
    let start = 3 * dy;
    for (let k = 3; k < 7; k++) {
      const y = k * dy;
      const sill = y + (vent ? 0.83 : 0.66);
      const head = vent ? y + 1.98 : y + dy - (k === 6 ? 0.85 : 0.53);
      band(l, r, start, sill, 0.02, t.masonry[3], -reveal);
      if (vent) {
        band(l, r, sill, sill + 0.32, -0.018, t.stone, -reveal);
        louvres(mass, f, l, r, sill + 0.32, head, 7);
      } else pairedSash(mass, glass, f, back, l, r, sill, head, k, false);
      start = head;
    }
    band(l, r, start, 7 * dy, 0.02, t.masonry[3], -reveal);
  }
  return cuts;
}

// The light stone storey has taller paired lights with an extra
// transom. Continue the joints around the jambs into the recess,
// stopping them at the smaller grille between each pair of windows.
function stoneOpening(mass, glass, f, back, l, r, dy, vent, seed) {
  const { band, point } = f;
  const sill = vent ? 0.81 : 0.57, head = vent ? 1.58 : dy - 0.28;
  band(l, r, 0, sill, 0, t.precast, -reveal);
  band(l, r, head, dy, 0, t.precast, -reveal);
  for (let k = 1; k < 6; k++) {
    const y = k * dy / 6;
    if (y < sill || y > head) {
      f.panel(l, r, y, y + 0.029, t.cornice, 0.009);
    } else {
      mass.panel(point(l, 0.009), point(l, -reveal), y, y + 0.029, t.cornice, 0.007);
      mass.panel(point(r, -reveal), point(r, 0.009), y, y + 0.029, t.cornice, 0.007);
    }
  }
  if (vent) {
    louvres(mass, f, l, r, sill, head, 6);
    band(l - 0.028, r + 0.028, sill - 0.047, sill, 0.05, t.cornice, -reveal);
  } else {
    pairedSash(mass, glass, f, back, l, r, sill, head, seed, false);
    back.band(l, r, head - 0.61, head - 0.554, 0.127, t.lintel);
    band(l - 0.046, r + 0.046, head, head + 0.084, 0.064, t.lintel, -reveal);
  }
}

// Keep the casements and narrow vent on one vertical line through
// the stone and both brick storeys, including below the rails.
export function endWindows(mass, bricks, glass, f, bays, dy, offset, tone) {
  const { length, point, band } = f;
  const cuts = [];
  // The brick plane sits just proud of the backing wall. Extend
  // each pier to meet the perpendicular skin at the jamb or corner.
  const lip = 0.017;
  const bond = x => offset + length - x;
  const skin = (l, r, base, top) => brickFace(bricks, point(l), point(r), top, tone, base,
    { offset: bond(r), rise: base - dy });
  const pier = (l, r) => {
    skin(l - lip, r + lip, dy, 3 * dy);
    for (let k = 1; k < 6; k++) {
      const y = k * dy / 6;
      f.panel(Math.max(0, l - 0.007), Math.min(length, r + 0.007), y, y + 0.029, t.cornice, 0.009);
    }
  };
  band(0, length, 0, 0.32, 0.105, t.cornice);
  band(0, length, dy - 0.16, dy, 0.1, t.cornice);
  band(0, length, 3 * dy - 0.18, 3 * dy + 0.1, 0.23, t.lintel, -0.19);
  const back = face(mass, point(0, -reveal), point(length, -reveal));
  let start = 0;
  for (const [i, { x, vent }] of bays.entries()) {
    const half = vent ? 0.244 : 0.84;
    const l = x - half, r = x + half;
    pier(start, l);
    cuts.push(point(l), point(l, -reveal), point(r, -reveal), point(r));
    stoneOpening(mass, glass, f, back, l, r, dy, vent, i);
    let base = dy;
    for (const k of [1, 2]) {
      const sill = k * dy + (vent ? 0.86 : 0.69);
      const head = vent ? sill + 1.16 : (k + 1) * dy - 0.44;
      band(l, r, base, sill, 0, tone, -reveal);
      skin(l + lip, r - lip, base, sill);
      const rise = sill - dy;
      brickFace(bricks, point(l, lip), point(l, -reveal), head, tone, sill,
        { offset: bond(l + lip) - reveal - lip, rise });
      brickFace(bricks, point(r, -reveal), point(r, lip), head, tone, sill,
        { offset: bond(r - lip), rise });
      if (vent) {
        band(l, r, sill, sill + 0.32, -0.028, t.masonry[2], -reveal);
        louvres(mass, f, l, r, sill + 0.32, head, 7);
      } else pairedSash(mass, glass, f, back, l, r, sill, head, i + k, true);
      base = head;
    }
    band(l, r, base, 3 * dy, 0, tone, -reveal);
    skin(l + lip, r - lip, base, 3 * dy);
    start = r;
  }
  pier(start, length);
  return cuts;
}
