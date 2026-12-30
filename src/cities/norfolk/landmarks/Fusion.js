import { FRONTAGE as t } from '../materials.js';
import { openRail } from './FusionDuke.js';
import { colourFrames, graceStack, stairGlass } from './FusionGrace.js';
import { guard, terrace } from './FusionTerraces.js';
import { walkupBays } from './GraceWalkups.js';
import { circle } from './MemorialDome.js';
import { brickFace, lights } from './StreetFront.js';
import { doors, roundel } from './NorthTrim.js';

// Four residential storeys over a taller podium in the Virginia
// Housing exterior view. Keep the mapped roof and entry heights.
export function fusionLevels(top) {
  const podium = top / 4, step = (top - podium) / 4;
  return [0, podium, podium + step, podium + 2 * step, podium + 3 * step, top];
}

// Virginia Housing annual report, p. 43, and the NEON district's
// exterior views. Keep the dark podium continuous under the pale
// balcony frames. No setback or projection at the foot of a door.
function balconyStack(glass, f, a, b, y, head, seed) {
  const { band, panel } = f;
  const x = (a + b) / 2, l = a + 0.17, r = b - 0.17;
  panel(a, b, y, head, t.precast, 0.054);
  const offset = seed % 2 ? 0.12 : -0.12;
  const left = a + 0.79 + offset, right = b - 0.79 + offset;
  lights(glass, f, left, right, y + 0.13, head - 0.54, 3, t.tires, seed);
  band(left - 0.07, right + 0.07, head - 0.58, head - 0.45, 0.166, t.tires);
  for (let i = 0; i <= 3; i++) {
    const u = left + (right - left) * i / 3;
    panel(u - 0.047, u + 0.047, y + 0.14, head - 0.54, t.tires, 0.095);
  }
  panel(left, right, y + 2.02, y + 2.1, t.tires, 0.102);
  // Pale soffits with a thin dark fascia and a recessed light.
  band(l, r, y - 0.05, y + 0.14, 1.32, t.lintel);
  band(l, r, y - 0.065, y + 0.16, 1.35, t.tires, 1.29);
  band(x - 0.099, x + 0.099, y - 0.084, y - 0.049, 0.78, t.shop, 0.58);
  guard(f, l, r, y + 0.14, y + 1.23, 1.25, 3, t.tires);
}

// The exposed Olney stack in the corner view has a wider, aligned
// run of glass set back between charcoal cheeks on all four floors.
function olneyBalcony(mass, glass, f, a, b, y, head, seed) {
  const { band, point, rect } = f;
  const left = a + 0.55, right = b - 0.55, floor = y + 0.14, lintel = head - 0.41;
  band(a, left, y, head, 0.18, t.slate);
  band(right, b, y, head, 0.18, t.slate);
  band(left, right, lintel, head, 0.18, t.slate);
  lights(glass, f, left, right, floor, lintel, 4, t.tires, seed);
  for (let i = 0; i <= 4; i++) {
    const u = left + (right - left) * i / 4;
    band(u - 0.038, u + 0.038, floor, lintel, 0.129, t.tires);
  }
  band(left, right, lintel - 0.42, lintel - 0.35, 0.136, t.tires, 0.065);
  band(left, right, floor, floor + 0.072, 0.19, t.tires);

  // Cut the round downlight into the pale soffit and close the
  // recess from above with the continuous walking surface.
  const l = a + 0.17, r = b - 0.17, depth = 1.48;
  const centre = point((l + r) / 2, 0.84);
  const rim = circle(centre, 0.118, 12).reverse(), lens = circle(centre, 0.085, 12);
  mass.block(rect(l, r, depth, 0), {
    base: y - 0.05, top: y + 0.08, holes: [rim], tone: t.lintel, soffit: true, edges: false,
  });
  mass.loft(rim, [...lens].reverse(), y - 0.05, y - 0.018, t.slate);
  mass.block(lens, {
    base: y - 0.018, top: y + 0.04, tone: t.shop, soffit: true, edges: false,
  });
  band(l, r, y + 0.08, floor, depth, t.precast);

  // Fold the fascia and its projecting cap around both ends.
  const fascia = (lip, base, top, tone) => {
    const outline = [
      point(l - lip, depth + lip), point(r + lip, depth + lip),
      point(r + lip, 0.12), point(r, 0.12), point(r, depth),
      point(l, depth), point(l, 0.12), point(l - lip, 0.12),
    ];
    mass.block(outline, { base, top, tone, roof: tone, soffit: true, edges: false });
  };
  fascia(0.045, y - 0.07, floor - 0.035, t.slate);
  fascia(0.078, floor - 0.035, floor + 0.024, t.tires);
  const front = depth - 0.09;
  openRail(mass, point(l, front), point(r, front), floor, floor + 1.09, 3, t.tires);
  for (const u of [l, r]) {
    openRail(mass, point(u, 0.18), point(u, front - 0.04), floor, floor + 1.09, 1, t.tires);
  }
}

// The pale cladding wraps the corner above the two-storey shopfront.
// Measure its returns in bays so the glass stops at each inside edge.
const cornerReturn = 0.215, canopyReturn = 0.34;

// Mitre both canopies around the actual corner. The planes meet
// along the bisector of the two wall normals, even on the acute turn.
export function fusionCorner(mass, olney, side, top) {
  const w = olney.length, origin = olney.point(w);
  const a = olney.point(w, 1), b = side.point(0, 1);
  const bisector = a.map((v, i) => v + b[i] - 2 * origin[i]);
  const scale = 2 / (bisector[0] ** 2 + bisector[1] ** 2);
  const ledge = (base, high, depth, tone, bays, olneyBays = bays) => {
    const tip = origin.map((v, i) => v + depth * scale * bisector[i]);
    const l = w - olneyBays * w / 20, r = side.length * bays / 9;
    const ring = [olney.point(l, depth), tip, side.point(r, depth), side.point(r), origin, olney.point(l)];
    mass.block(ring, { base, top: high, tone, edges: false, soffit: true });
  };
  const levels = fusionLevels(top), [, podium, brow] = levels;
  // A narrow folded post closes the gap between the shop windows.
  ledge(0.02, brow - 0.41, 0.152, t.tires, 0.028);
  ledge(podium - 0.39, podium - 0.16, 1.21, t.tires, 1);
  ledge(podium - 0.16, podium - 0.08, 1.24, t.silver, 1);
  ledge(brow - 0.41, brow + 0.07, 1.74, t.slate, 1 + canopyReturn);
  ledge(brow + 0.07, brow + 0.19, 1.79, t.silver, 1 + canopyReturn);
  ledge(brow + 0.19, top - 0.26, 0.59, t.lintel, cornerReturn);
  for (const y of levels.slice(3, -1)) {
    ledge(y, y + 0.026, 0.598, t.cornice, cornerReturn - 0.001);
  }
  // The centre parapet sits below the taller Olney pier and above
  // the balcony wing. A thin dark coping follows the step.
  ledge(top - 0.26, top + 0.66, 0.59, t.lintel, 2, 1);
  ledge(top + 0.66, top + 0.74, 0.644, t.slate, 2, 1);
}

// In the Olney exterior view the tall white surround steps above the
// corner glazing. Its narrow paired lights sit behind the panel joints.
// The dark brick jamb ends under the projecting canopy.
function olneyPier(glass, bricks, f, a, b, levels) {
  const { band, panel, point } = f;
  const [, podium, brow] = levels, top = levels.at(-1);
  const l = a + 1.18, r = l + 1.6, high = top + 1.28;
  band(a, b, 0, podium, 0.23, t.cornice);
  brickFace(bricks, point(a, 0.23), point(b, 0.23), podium, t.masonry[4], 0.14);
  band(a, b, 0, 0.14, 0.27, t.roofs[1]);
  band(a, b, podium - 0.12, podium, 0.31, t.stone);
  band(r, b, podium, brow - 0.41, 0.28, t.tires);
  brickFace(bricks, point(r, 0.28), point(b, 0.28), brow - 0.41, t.slate, podium, { scale: 0.82 });

  // The end of the canopy folds down against the brick jamb. Keep
  // the metal return above the stone cap of the street-level plinth.
  const fold = b - (b - a) * canopyReturn;
  band(fold, fold + 0.22, podium, brow - 0.41, 1.74, t.slate, 0.28);
  band(fold + 0.22, fold + 0.278, podium, brow - 0.41, 1.74, t.tires, 1.61);
  band(fold - 0.065, fold, podium, brow + 0.07, 1.76, t.silver, 0.28);

  for (const [u, v, base] of [[a, l, podium], [r, b, brow - 0.41]]) {
    band(u, v, base, top, 0.63, t.lintel);
    for (const y of levels.slice(2, -1)) panel(u, v, y, y + 0.028, t.cornice, 0.637);
  }
  band(a, b, top, high, 0.63, t.lintel, -0.41);
  band(a - 0.036, b + 0.036, high, high + 0.083, 0.684, t.slate, -0.46);
  for (const u of [l, r, b - 0.87]) panel(u, u + 0.024, u === l ? top : brow, high, t.cornice, 0.638);
  for (let i = 1; i < levels.length - 1; i++) {
    const low = levels[i], head = levels[i + 1] - 0.49;
    lights(glass, f, l, r, low, head, 2, t.tires, i);
    for (const y of [low + 0.42, head - 0.32]) panel(l, r, y, y + 0.057, t.tires, 0.108);
    band(l, r, head, levels[i + 1], 0.172, t.tires);
    for (const y of [head + 0.14, head + 0.31]) panel(l, r, y, y + 0.018, t.slate, 0.18);
  }
}

// The lower glass turns the corner under the canopy. Above it, each
// three-light bank sits between the folded corner and a pale jamb.
function corner(glass, f, a, b, levels, edge, bay) {
  const { band, panel } = f;
  const olney = edge === 5, pier = bay === 1;
  const top = levels.at(-1), width = b - a;
  const reveal = pier ? width * canopyReturn : 0.105;
  const end = width * cornerReturn, jamb = width * 0.11;
  const upperLeft = a + (olney ? jamb : end), upperRight = b - (olney ? end : jamb);
  panel(a, b, 0.18, top - 0.15, t.tires, 0.047);
  if (!pier) {
    const u = olney ? a : upperRight, v = olney ? upperLeft : b;
    band(u, v, levels[2] + 0.19, top - 0.26, 0.59, t.lintel);
    for (const y of levels.slice(3, -1)) panel(u, v, y, y + 0.026, t.cornice, 0.598);
  }
  for (let i = 0; i < levels.length - 1; i++) {
    const inset = !pier && i >= 2;
    const l = inset ? upperLeft : a + reveal, r = inset ? upperRight : b - reveal;
    const panes = pier ? 2 : inset ? 3 : 4;
    const y = levels[i], head = levels[i + 1] - 0.37, sill = y + (i ? 0.21 : 0.31);
    lights(glass, f, l, r, sill, head, panes, t.tires, bay + i);
    if (inset) {
      // Fold the sill out over the dark spandrel, with a narrow drip.
      band(l, r, sill - 0.075, sill, 0.268, t.slate);
      band(l, r, sill - 0.096, sill - 0.075, 0.272, t.tires, 0.243);
    }
    band(l, r, head, head + 0.55, 0.164, t.tires);
    panel(l, r, head + 0.26, head + 0.29, t.slate, 0.172);
    for (const h of [sill + 0.45, head - 0.38]) panel(l, r, h, h + 0.063, t.tires, 0.115);
    for (let k = 0; k <= panes; k++) {
      const d = l + (r - l) * k / panes;
      band(d - 0.042, d + 0.042, sill, head, 0.147, t.tires);
    }
  }
  // A narrow vertical window separates the white corner blade from
  // the first balcony. The inner blade turns dark under the brow.
  if (pier) {
    for (const [u, v, inner] of [[a, a + reveal, true], [b - reveal, b, false]]) {
      const base = levels[inner ? 2 : 1];
      band(u, v, 0.06, base, 0.22, t.slate);
      band(u, v, base, top - 0.26, 0.54, t.lintel);
      for (const y of levels.slice(inner ? 3 : 2, -1)) panel(u, v, y, y + 0.035, t.cornice, 0.548);
    }
  }
}

// The public art programme has thirteen inset panels. These are original
// studies in intersecting coloured bands, with neither words nor logos.
function artPanel(mass, f, x, seed) {
  const { rect, band, panel } = f;
  const colors = t.studioPaint, tone = n => colors[(seed + n) % colors.length];
  const l = x - 1.55, r = x + 1.55;
  band(l - 0.15, r + 0.15, 0.08, 1.88, 0.456, t.precast);
  band(l - 0.19, r + 0.19, 1.88, 1.99, 0.49, t.lintel);
  panel(l, r, 0.24, 1.77, tone(0), 0.462);
  const cut = (a, b, depth) => rect(x + a, x + b, depth, depth - 0.006);
  const s = seed % 2 ? -1 : 1;
  if (seed % 3 === 1) {
    for (let i = 0; i < 4; i++) {
      roundel(mass, f, x + (i - 1.5) * 0.54, 1 + s * (i % 2 ? 0.16 : -0.16),
        0.53 - i * 0.05, 0.475 + i * 0.009, tone(i + 1), 10);
    }
    return;
  }
  if (seed % 3 === 2) {
    for (let j = 0; j < 5; j++) {
      const a = j * 0.61 - 1.22;
      const tip = cut(a - 0.01, a + 0.01, 0.478), base = cut(a - 0.3, a + 0.3, 0.478);
      mass.loft(j % 2 ? tip : base, j % 2 ? base : tip, 0.24, 1.77, tone(j + 1));
    }
    return;
  }
  for (let j = 0; j < 3; j++) {
    const a = -0.64 + j * 0.61, d = 0.47 + j * 0.008;
    const shift = (j === 1 ? -0.54 : 0.51) * s;
    const section = u => cut(a + u - 0.36, a + u + 0.36, d);
    mass.loft(section(-shift), section(shift), 0.24, 1.77, tone(j + 2));
  }
  const y = 0.58 + (seed % 4) * 0.25;
  panel(l + 0.22, r - 0.22, y, y + 0.097, t.lintel, 0.496);
}

// Only the three exposed street faces of the mapped Olney wing.
export function fusionFront(mass, glass, bricks, f, edge, top) {
  const { length: w, panel, band } = f;
  const n = edge === 5 ? 20 : edge === 6 ? 9 : 16;
  const pitch = w / n, olney = fusionLevels(top), podium = olney[1];
  // Three taller storeys of balconies face Grace. The five-storey
  // corner on Olney retains its own mullion and spandrel heights.
  const grace = [0, podium, podium + (top - podium) / 3, top - (top - podium) / 3, top];
  band(0, w, 0, podium, 0.043, t.tires);
  band(0, w, podium, top, 0.042, t.lintel);
  const start = edge === 6 ? 2 * pitch : edge === 7 ? 2.2 : 0;
  const end = edge === 7 ? 11 * pitch : w - (edge === 5 ? 3 : 2) * pitch;
  band(start, end, top - 0.26, top + 0.17, 0.72, t.lintel, -0.27);
  band(start, end, top + 0.17, top + 0.26, 0.76, t.slate, -0.31);
  if (edge !== 5) {
    stairGlass(mass, glass, f, edge, top);
    colourFrames(f, edge, grace, pitch);
  }
  if (edge === 7) walkupBays(mass, glass, bricks, f, pitch, grace);
  for (let j = 0; j < n; j++) {
    const a = pitch * j, b = a + pitch, x = (a + b) / 2;
    const levels = edge === 5 || (edge === 6 && j < 2) ? olney : grace;
    if (edge === 6 && j >= n - 2) continue;
    if (edge === 7 && j === 0) {
      const mid = (1.32 + b) / 2;
      band(1.32, 1.61, 0, podium, 0.29, t.slate);
      band(b - 0.37, b, 0, podium, 0.29, t.slate);
      lights(glass, f, 1.61, b - 0.37, 0.46, podium - 0.34, 3, t.tires);
      band(1.61, b - 0.37, 0.34, 0.46, 0.22, t.slate);
      band(1.61, b - 0.37, 2.56, 2.67, 0.21, t.tires);
      band(1.32, 1.61, podium, top - 0.26, 0.39, t.lintel);
      for (const y of levels.slice(1, -1)) {
        lights(glass, f, mid - 0.56, mid + 0.56, y + 0.61, y + 3.03, 1, t.tires);
        band(mid - 0.61, mid + 0.61, y + 0.54, y + 0.61, 0.134, t.slate);
        panel(1.61, b, y, y + 0.034, t.cornice, 0.055);
      }
      continue;
    }
    if (edge === 5 && j === n - 2) {
      olneyPier(glass, bricks, f, a, b, levels);
      continue;
    }
    if ((edge === 5 && j === n - 1) || (edge === 6 && j < 2)) {
      corner(glass, f, a, b, levels, edge, j);
      continue;
    }
    if (edge === 7 && j === 5) {
      graceStack(mass, glass, f, a, b, levels);
      continue;
    }
    if (edge === 7 && j >= 11) {
      // Keep the two stair flights aligned with the openings between
      // the brick bays and the six balcony slabs above them.
      if (j === 12 || j === 13) {
        terrace(mass, glass, bricks, f, a, b, podium, j === 12, false);
        for (let i = 1; i < levels.length - 1; i++) {
          balconyStack(glass, f, a, b, levels[i], levels[i + 1], j + i);
        }
      }
      continue;
    }
    const entry = edge === 7 && j === n / 2;
    const porch = j % 5 === 2 || j % 5 === 3 || (edge === 6 && j === 5);
    const open = edge === 5 && j === n - 3;
    const mural = edge === 5 && j < 13;
    // Paired walk-ups under the balcony stacks. The central entrance
    // and glazed corner both retain their original level approaches.
    const raised = edge !== 5 && (j === 2 || j === 3);
    const l = a + 0.21, r = b - 0.21;
    const sill = edge === 5 && !open ? 0.54 : 1.03;
    if (!raised) lights(glass, f, l, r, entry ? 0.06 : mural ? 2.12 : sill, podium - 0.52, 4, t.tires, j);
    band(a, a + 0.19, 0.02, podium, 0.19, t.slate);
    band(a, b, podium - 0.22, podium, 0.46, t.slate);
    if (raised) terrace(mass, glass, bricks, f, a, b, podium, j % 2 === 0, edge === 6);
    else if (mural) artPanel(mass, f, x, j);
    else if (entry) {
      const pane = (r - l) / 4;
      doors(f, x, pane, t.silver, 2.62);
      band(l, r, 2.62, 2.71, 0.153, t.silver);
      for (const s of [-1, 1]) {
        const side = x + s * pane * 1.5, leaf = x + s * pane / 2;
        const half = pane / 2;
        panel(side - half, side + half, 0.06, 0.32, t.slate, 0.103);
        band(side - half, side + half, 0.31, 0.387, 0.164, t.silver);
        band(side - half, side + half, 0.94, 1.01, 0.124, t.silver);
        band(leaf - half + 0.05, leaf + half - 0.05, 0.94, 1.01, 0.131, t.silver);
        band(leaf - half + 0.05, leaf + half - 0.05, 0.28, 0.37, 0.146, t.silver);
        const jamb = x + s * pane;
        band(jamb - 0.043, jamb + 0.043, 2.71, 3.02, 0.158, t.silver);
      }
      band(l - 0.35, r + 0.35, 3.02, 3.27, 2.29, t.tires);
      band(l - 0.37, r + 0.37, 3.27, 3.35, 2.32, t.silver);
      for (const u of [l + 0.18, r - 0.18]) {
        band(u - 0.18, u + 0.18, 0.04, 3.02, 0.23, t.slate);
        band(u - 0.103, u + 0.103, 1.41, 2.33, 0.281, t.tires, 0.22);
        panel(u - 0.077, u + 0.077, 1.51, 2.23, t.shop, 0.293, t.lintel);
      }
      for (let k = -4; k <= 4; k++) {
        const u = x + k * 0.49;
        band(u - 0.21, u + 0.21, 2.97, 3.02, 2.15, t.stone, 0.23);
      }
      for (const u of [x - 0.78, x + 0.78]) {
        band(u - 0.087, u + 0.087, 2.94, 2.98, 1.39, t.shop, 1.21);
      }
    } else {
      band(l, r, sill - 0.17, sill, 0.21, t.slate);
      if (edge === 5) panel(l, r, 2.54, 2.64, t.tires, 0.117);
      else {
        // A low concrete base and deep charcoal jambs below the frames.
        band(a, b, 0, 0.43, 0.23, t.cornice);
        for (const u of [l, r]) band(u - 0.092, u + 0.092, 0.43, podium - 0.22, 0.208, t.tires);
        for (const u of [l, (l + r) / 2, r]) panel(u - 0.012, u + 0.012, 0, 0.43, t.roofs[1], 0.238);
        // Recessed spandrel panels below the four shop lights. A
        // continuous flashing covers the joint with the concrete base.
        const pane = (r - l) / 4;
        for (let k = 0; k < 4; k++) {
          const u = l + k * pane;
          panel(u + 0.083, u + pane - 0.083, 0.497, sill - 0.212, t.slate, 0.118, t.roofs[1]);
          if (k) band(u - 0.034, u + 0.034, 0.43, podium - 0.52, 0.139, t.tires);
        }
        band(l, r, 0.43, 0.481, 0.243, t.slate);
        band(l, r, 2.54, 2.64, 0.151, t.tires, 0.109);
        band(l, r, podium - 0.52, podium - 0.445, 0.189, t.slate);
      }
    }
    // The last Olney balconies project past a recessed charcoal
    // parapet. Their exposed ends have rail returns in place of walls.
    if (open) {
      band(a, b, 0, 0.14, 0.27, t.roofs[1]);
      band(a, b, 0.14, 0.92, 0.23, t.cornice);
      brickFace(bricks, f.point(a, 0.23), f.point(b, 0.23), 0.92, t.masonry[4], 0.14);
      band(a, b, 0.92, sill, 0.31, t.stone);
      // Two small scuppers recessed in the brick base.
      for (const u of [a + 0.52, b - 0.52]) {
        band(u - 0.14, u + 0.14, 0.57, 0.74, 0.273, t.precast, 0.227);
        panel(u - 0.099, u + 0.099, 0.6, 0.71, t.recess, 0.28);
      }
      band(a, b, top - 0.12, top + 0.34, 0.084, t.slate, -0.29);
      band(a, b, top + 0.34, top + 0.413, 0.13, t.tires, -0.33);
    } else if (porch) {
      band(a, a + 0.15, podium, top, 1.31, t.lintel);
      // The paired white frames step down on alternate stacks.
      const base = levels[j % 5 === 2 ? 1 : 4];
      band(a, b, base - 0.24, base + 0.02, 1.43, t.lintel, 1.31);
      band(b - 0.15, b, podium, top, 1.31, t.lintel);
      band(a, b, top - 0.29, top + 0.17, 1.48, t.lintel);
      band(a, b, top + 0.17, top + 0.26, 1.51, t.slate);
    }
    for (let i = 1; i < levels.length - 1; i++) {
      const y = levels[i], head = levels[i + 1];
      if (open) olneyBalcony(mass, glass, f, a, b, y, head, j + i);
      else if (porch) balconyStack(glass, f, a, b, y, head, j + i);
      else {
        panel(a, b, y, y + 0.023, t.cornice, 0.052);
        for (const s of [-1, 1]) {
          const u = x + s * pitch * 0.224;
          panel(u - 0.53, u + 0.53, y + 0.32, head - 0.473, t.slate, 0.048);
          lights(glass, f, u - 0.45, u + 0.45, y + 0.38, head - 0.53, 1, t.tires, i + j);
          panel(u - 0.46, u + 0.46, head - 0.89, head - 0.83, t.tires, 0.097);
          panel(u - 0.46, u + 0.46, y + 0.77, y + 0.84, t.tires, 0.097);
          panel(u - 0.081, u + 0.081, head - 0.41, head - 0.3, t.slate, 0.077);
          band(u - 0.54, u + 0.54, y + 0.28, y + 0.38, 0.19, t.slate);
        }
      }
    }
  }
}

// The Duke Grace balconies have continuous dark glass guards around
// the two inside corners. Set each panel in a bronze shoe at the slab
// edge and carry the handrail round to the stone cheeks on both wings.
const rail = 0.97;
function courtDeck(glass, f, a, b, y, left, right, bays) {
  const { point, band } = f;
  const pitch = (right - left) / bays;
  band(a, b, y - 0.23, y + 0.18, rail + 0.07, t.stone);
  band(a, b, y - 0.221, y - 0.164, rail + 0.088, t.bronze, rail);
  band(left, right, y + 0.18, y + 0.26, rail + 0.04, t.bronze, rail - 0.04);
  band(left, right, y + 1.14, y + 1.215, rail + 0.045, t.bronze, rail - 0.045);
  for (let j = 0; j < bays; j++) {
    const l = left + j * pitch, r = l + pitch;
    glass.panel(point(l + 0.014), point(r - 0.014), y + 0.26, y + 1.14, t.recess, rail, t.windows[1]);
    if (j) band(l - 0.017, l + 0.017, y + 0.26, y + 1.14, rail + 0.02, t.bronze, rail - 0.02);
    if (j % 2 === 0) {
      const x = l + pitch / 2;
      band(x - 0.09, x + 0.09, y - 0.248, y - 0.23, 0.74, t.lintel, 0.56);
    }
  }
}

// The bronze frame returns under the canopy, leaving the centre of
// the landing flush with the path. Keep the sidelights full height.
function courtEntry(f, x, l, r) {
  const { band, panel } = f;
  doors(f, x, 0.9, t.bronze, 2.36);
  band(l, r, 2.36, 2.45, 0.156, t.bronze);
  band(l, r, 2.8, 2.91, 0.23, t.bronze);
  // The pale concrete brow has a dark reveal under its leading
  // edge. All of the trim stays above the existing level landing.
  band(l - 0.32, r + 0.32, 2.91, 3.11, 1.75, t.precast);
  band(l - 0.34, r + 0.34, 2.859, 2.927, 1.77, t.bronze, 1.656);
  band(l - 0.32, r + 0.32, 3.11, 3.21, 1.79, t.silver);
  band(l - 0.28, r + 0.28, 2.875, 2.91, 1.66, t.stone, 0.24);
  for (const s of [-1, 1]) {
    const edge = s < 0 ? l : r, u = edge + s * 0.14;
    const leaf = x + s * 0.45, lamp = x + s * 0.83, jamb = x + s * 0.9;
    band(leaf - 0.39, leaf + 0.39, 0.94, 1.016, 0.134, t.bronze);
    band(jamb - 0.04, jamb + 0.04, 2.45, 2.81, 0.147, t.bronze);
    const a = Math.min(edge, jamb), b = Math.max(edge, jamb);
    band(a, b, 0.05, 0.32, 0.151, t.bronze);
    panel(a + 0.083, b - 0.083, 0.11, 0.267, t.recess, 0.164);
    band(a, b, 0.944, 1.006, 0.14, t.bronze);
    band(leaf - 0.392, leaf + 0.392, 0.268, 0.352, 0.14, t.bronze);
    band(edge - 0.061, edge + 0.061, 0.05, 2.8, 0.204, t.bronze);
    band(u - 0.14, u + 0.14, 0.02, 2.91, 0.247, t.stone);
    band(u - 0.083, u + 0.083, 1.57, 2.27, 0.312, t.bronze);
    panel(u - 0.059, u + 0.059, 1.65, 2.19, t.shop, 0.323, t.lintel);
    band(u - 0.067, u + 0.067, 2.79, 2.91, 1.72, t.bronze, 0.22);
    band(lamp - 0.12, lamp + 0.12, 2.842, 2.877, 1.19, t.shop, 0.93);
  }
}

// The tall dark window banks continue around both returns of the
// Duke Grace court. Align the metal glazing bars with each pane so
// the corner posts and the repeated slab edges meet in side views.
function courtGlass(glass, f, a, b, y, dy, count, seed) {
  lights(glass, f, a, b, y + 0.21, y + dy - 0.46, count, t.bronze, seed);
  f.band(a, b, y + 2.49, y + 2.57, 0.141, t.bronze);
  f.band(a, b, y + dy - 0.46, y + dy - 0.36, 0.154, t.bronze);
  for (let i = 0; i <= count; i++) {
    const x = a + (b - a) * i / count;
    f.band(x - 0.038, x + 0.038, y + 0.21, y + dy - 0.46, 0.126, t.bronze);
  }
}

// At Duke Grace, the entrance lies in the right-hand bay of the
// recessed court. Frame the existing balcony glazing from slab to slab.
export function dukeCourt(glass, f, top) {
  const { length: w, band, panel } = f, x = w * 0.75, dy = top / 5;
  const l = w / 2 + 0.32, r = w - 0.32;
  panel(0, w, 0.05, dy - 0.19, t.stone, 0.029);
  lights(glass, f, 0.42, l - 0.85, 0.44, dy - 0.53, 3, t.bronze);
  band(0.32, l - 0.75, 0.32, 0.44, 0.21, t.precast);
  panel(0.42, l - 0.85, 2.49, 2.57, t.bronze, 0.103);
  // Glaze each sidelight separately so no mullion crosses a door leaf.
  lights(glass, f, l, x - 0.9, 0.11, 2.84, 1, t.bronze);
  lights(glass, f, x - 0.9, x + 0.9, 0.07, 2.84, 2, t.bronze);
  lights(glass, f, x + 0.9, r, 0.11, 2.84, 1, t.bronze);
  courtEntry(f, x, l, r);
  band(0, w, top - 0.29, top + 0.09, rail + 0.07, t.stone, -0.18);
  band(0, w, top + 0.09, top + 0.16, rail + 0.11, t.slate, -0.19);
  for (let i = 1; i < 5; i++) {
    const y = i * dy;
    for (const a of [0, w / 2]) {
      const b = a + w / 2;
      courtGlass(glass, f, a + 0.12, b - 0.12, y, dy, 3, i);
    }
    courtDeck(glass, f, 0, w, y, rail, w - rail, 6);
  }
}

// The long court return has five deep openings in warm stone. The
// inner pier carries on above the white brick wing (Virginia Housing,
// Tidewater Gardens B2, p. 119). Keep the glass on the building line.
function courtReveals(glass, f, l, r, top) {
  const { band } = f;
  const x = (l + r) / 2, half = (r - l) * 0.307;
  const a = x - half, b = x + half, dy = top / 5;
  const crown = top + 1.26;
  band(l, a, 0, top + 0.42, 0.34, t.stone);
  band(b, r, 0, top + 0.42, 0.34, t.stone);
  band(a, b, 0, 0.31, 0.34, t.stone);
  for (let j = 0; j < 5; j++) {
    const y = j * dy, sill = y + 0.31, head = y + dy - 0.59;
    const high = j === 4 ? top + 0.42 : y + dy + 0.31;
    band(a, b, head, high, 0.34, t.stone);
    lights(glass, f, a, b, sill, head, 2, t.bronze, j);
    for (const u of [a, x, b]) band(u - 0.044, u + 0.044, sill, head, 0.132, t.bronze);
    band(a, b, sill + 0.64, sill + 0.72, 0.117, t.bronze);
    band(a, b, head - 0.08, head, 0.19, t.bronze);
    band(a, b, sill - 0.058, sill, 0.37, t.precast);
    if (j) f.panel(l, r, y, y + 0.021, t.cornice, 0.347);
  }
  // The high stone return stops short of the white street wing.
  // Turn the cap along its rear edge, behind the balcony blade.
  band(l, r, top, top + 0.42, 0, t.stone, -0.34);
  band(l, b, top + 0.42, crown, 0.34, t.stone, -0.34);
  band(l, l + 0.42, top, crown, -0.34, t.stone, -2.86);
  band(l - 0.04, b + 0.04, crown, crown + 0.082, 0.401, t.precast, -0.39);
  band(l - 0.04, l + 0.46, crown, crown + 0.082, -0.39, t.precast, -2.91);
  band(b, r, top + 0.42, top + 0.49, 0.39, t.precast, -0.38);
}

// The stone cheeks of the notch turn in front of the bronze balcony
// rails. Stop the return at the outer blade, short of the public walk.
export function dukeReturn(glass, f, edge, top) {
  const { length: w, band, panel } = f;
  const dy = top / 5, left = edge === 3;
  const a = left ? w - 4.96 : 0, b = left ? w : 4.96;
  const l = left ? 0 : b, r = left ? a : w;
  // Close the ends of the glass guards from the first slab up.
  // The walk and planters pass beneath these returns at grade.
  const end = left ? a - 0.23 : b;
  band(end, end + 0.23, dy - 0.23, top + 0.42, rail + 0.07, t.stone, 0.21);
  band(end, end + 0.23, top + 0.42, top + 0.49, rail + 0.11, t.precast, 0.339);
  // The short stone return has a plain metal service door beside
  // the cycle stand. Keep the threshold behind the first planter.
  if (left) {
    band(l, r, 0.05, top + 0.04, 0.21, t.stone);
    const x = (l + r) / 2 + 0.18;
    band(x - 0.58, x + 0.58, 0, 2.36, 0.258, t.bronze, 0.204);
    panel(x - 0.517, x + 0.517, 0.06, 2.293, t.recess, 0.27, t.bronze);
    band(x + 0.396, x + 0.448, 0.91, 1.21, 0.339, t.silver, 0.258);
    band(x - 0.628, x + 0.628, 2.36, 2.414, 0.367, t.cornice, 0.201);
    band(x - 0.076, x + 0.076, 3.03, 3.31, 0.34, t.tires, 0.208);
    band(x - 0.056, x + 0.056, 3.004, 3.03, 0.326, t.lintel, 0.232);
    band(l, l + 0.39, 0.07, top + 0.42, 0.304, t.stone);
    band(l, r, top + 0.04, top + 0.42, 0.23, t.stone, -0.26);
    band(l, r, top + 0.42, top + 0.49, 0.339, t.precast, -0.31);
  } else courtReveals(glass, f, l, r, top);
  band(a, b, top - 0.29, top + 0.09, rail + 0.07, t.stone, -0.18);
  band(a, b, top + 0.09, top + 0.16, rail + 0.11, t.slate, -0.19);
  for (let j = 0; j < 5; j++) {
    const y = dy * j;
    courtGlass(glass, f, a, b, y, dy, 4, j);
    if (left) panel(l + 0.85, l + 0.873, y, y + dy, t.cornice, 0.222);
    if (!j) continue;
    if (left) panel(l, r, y, y + 0.034, t.cornice, 0.222);
    courtDeck(glass, f, a, b, y, left ? a : a + rail, left ? b - rail : b, 4);
  }
}
