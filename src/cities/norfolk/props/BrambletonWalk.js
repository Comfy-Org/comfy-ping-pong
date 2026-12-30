import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { cycleStand, litterBasket, marginSites, sidewalkGrate } from './BoulevardWalk.js';
import { treeGrate, planterBed, bollard } from './GranbyWalk.js';
import { refugeRail } from './SaintPaulsCrossings.js';
import { casting } from './Casting.js';
import { Parts } from '../landmarks/parts.js';
import { tuft } from './MonticelloPlanters.js';
import { Flat } from '../geometry.js';
import { avenueKerb, walkMetal, lampBrass, avenueLeafTips, flagColors, FRONTAGE } from '../materials.js';
import { STREET } from '../landmarks/Podium.js';

// Share the same bay stations between the pavement and the ironwork.
// Side borders occupy the outer eighths of the paving texture.
const bayCount = length => Math.round(length / 2.1);
const BORDER = 1 / 8;
const fanHalf = 0.68;
const valveHalf = 0.36;
const plateRim = { halfWidth: 1.38, halfDepth: 0.49, clip: 0.13 };
const header = (i, n) => i > 0 && i % 4 === 0 && i < n - 1;

// The stone socket and its iron lid must stay concentric. Use whole
// bays away from the ramps, driveway cuts and transverse courses.
function valveSites({ length, kerbs, half, side }, place) {
  const n = bayCount(length), pitch = length / n;
  for (let j = 6; j < n - 2; j += 16) {
    const t = (j + 0.5) * pitch;
    if (kerbs.some(([a, b]) => t > a + 2 && t < b - 2)) {
      place(t, side * (half * (1 - 2 * BORDER) - valveHalf), j);
    }
  }
}

// Set each drain opposite a full kerb stone. Its surround shares the
// stone's end joints, clear of the dropped ends and the walking line.
const kerbCount = length => Math.max(2, Math.round(length / 1.54));
function inletSites({ at, half, side, kerbs, turn }, place) {
  for (const [a, b] of kerbs) {
    const count = Math.round((b - a) / 24);
    const n = kerbCount(b - a), step = (b - a) / n;
    for (let j = 0; j < count; j++) {
      const index = Math.floor((j + 0.5) * n / count);
      const centre = at(a + (index + 0.5) * step, side * (half + 0.55));
      place(...centre, turn, step);
    }
  }
}

// Share the actual ironwork stations with the cut stones below.
// Carry the interval around bends and clear the brick headers.
function lidSites({ runs, occupied }, framed, place) {
  let next = 5, wide = true;
  for (const { at, length, turn, half, side } of runs) {
    const bays = bayCount(length), pitch = length / bays;
    for (let j = 1; j < bays - 1; j++) {
      const t = (j + 0.5) * pitch;
      if (t < next || j % 4 === 0) continue;
      const inset = (wide ? 0.33 : 0.26) + (framed ? 0.11 : 0);
      const [x, z] = at(t, side * (half * (1 - 2 * BORDER) - inset));
      if (occupied?.(x, z)) continue;
      place(x, z, turn, wide);
      next = t + 12;
      wide = !wide;
    }
    next -= length;
  }
}

export class AvenueSlabs extends Flat {
  constructor(runs, margins = [], plates = [], { corners = [], shadows, boulevard } = {}) {
    super();
    this.uv = [];
    this.tones = [];
    // Lay the outer flags first, using the same end faces as the
    // kerb. The brick course cuts them back to the walking line.
    for (const margin of margins) this.boulevardMargin(margin);
    // Both sides of a bend cut their last slab on the same bisector.
    // An unmatched end gets a transverse return into the corner paving.
    const matches = ([x, z], [u, v]) => Math.hypot(u - x, v - z) < 0.001;
    for (const run of runs) {
      const { at, half, length, turn, endCut, kerbs, promenade, driveStart, driveEnd } = run;
      if (run.sill) {
        this.crossingApron(run, shadows);
        if (run.fan) this.landingFan(run, shadows);
        continue;
      }
      const boulevardSide = boulevard?.runs.includes(run) && run.side;
      const driveway = driveStart || driveEnd;
      const keyed = kerbs || promenade || boulevardSide || driveway;
      const first = at(0, 0), last = at(length, 0);
      const prev = runs.find(r => matches(first, r.at(r.length, 0)));
      const next = runs.find(r => matches(last, r.at(0, 0)));
      const cutA = run.startCut ?? (prev ? Math.tan((turn - prev.turn) / 2) : 0);
      // A pair of crossing ramps can also meet end to end.
      const cutB = endCut ?? (next ? Math.tan((turn - next.turn) / 2) : 0);
      const n = bayCount(length), step = length / n;
      const inner = half * (1 - 2 * BORDER);
      // Carry the scored files around the bends. The straight eastern
      // link instead shares its last two bays with a driveway.
      if (corners.includes(run) && !driveway) {
        // On the west bends the last mitre runs under the tactile sill.
        // Put the full transverse course at the clear end of that panel.
        const west = last[0] < -100;
        const atRamp = west && next?.kerbs && plates.some(([x, z]) => Math.hypot(last[0] - x, last[1] - z) < 2);
        const startKey = !!prev?.kerbs || atRamp || (west && !prev);
        this.cornerPaving(run, inner, cutA, cutB, startKey, !!next?.kerbs && !atRamp, shadows);
        continue;
      }
      // On paired Saint Pauls ramps keep the sill square and spread
      // the mitre over the remaining flags, even at the short corner.
      const taper = run.crossingFlags && endCut ? length - run.crossingFlags.heel : step;
      const point = (t, offset, u, v, tone = 1, y = 0) => {
        const cut = cutA * Math.max(0, 1 - t / step) + cutB * Math.max(0, 1 - (length - t) / taper);
        const [x, z] = at(t + offset * cut, offset);
        return [x, y, z, u, v, tone];
      };
      const valves = kerbs && new Map();
      if (kerbs) valveSites(run, (t, d, i) => valves.set(i, [t, d]));
      // Set the two brick fans and the centre diamond from the same
      // full bay. Keep the ends, driveway cuts and valve seats clear.
      const inlays = kerbs && new Set();
      if (kerbs) {
        for (let i = 1; i < n - 1; i += 4) {
          if ((driveStart && i === 1) || (driveEnd && i === n - 2) || valves.has(i)) continue;
          const mid = (i + 0.5) * step;
          if (kerbs.some(([a, b]) => mid > a + 1.6 && mid < b - 1.6)) inlays.add(i);
        }
      }
      // Turn the granite and clay together on the long walks.
      // Short bends and crossing ramps elsewhere keep a plain course.
      for (const side of [-1, 1]) {
        if (keyed) {
          const paired = i => side === run.side && kerbs && i % 4 === 2 && i < n - 1 &&
            !valves.has(i) && !(driveEnd && i === n - 2) &&
            kerbs.some(([a, b]) => i * step > a && (i + 1) * step < b);
          this.edging(point, inner, half, side, n, step, inlays, shadows, paired);
          continue;
        }
        const a = side > 0 ? half : -inner, b = side > 0 ? inner : -half;
        const v = side > 0 ? 0 : 1 - BORDER;
        this.quad(point(0, a, 0, v), point(length, a, n, v),
          point(length, b, n, v + BORDER), point(0, b, 0, v + BORDER));
      }
      // The same files line up across both approaches and the refuge.
      // Leave the clay courses between spans free of underlying slabs.
      if (run.crossingFlags) {
        const { spans, joints } = run.crossingFlags;
        for (const [a, b] of spans) {
          const rows = Math.max(1, Math.round((b - a) / 1.16));
          const pitch = (b - a) / rows;
          for (let i = 1; i < joints.length; i++) {
            const offset = (t, d, ...args) => point(t, d + joints[i - 1], ...args);
            for (let j = 0; j < rows; j++) {
              this.flag(offset, a + pitch * j, a + pitch * (j + 1), joints[i] - joints[i - 1],
                1, (i + j) % 2 ? 0.99 : 0.94);
            }
          }
        }
        continue;
      }
      // Carry the fourth joint across the field between the end stones.
      const band = (a, b) => this.quad(point(a, inner, 0, 0), point(b, inner, 0, BORDER),
        point(b, -inner, 1, BORDER), point(a, -inner, 1, 0));
      let stagger = 0;
      for (let i = 0; i < n; i++) {
        // The inlay occupies the end bay and part of its neighbour.
        // Keep the existing transverse header on the far side.
        if ((driveStart && i === 0) || (driveEnd && i === n - 1)) continue;
        let start = i * step, end = (i + 1) * step;
        const joint = header(i, n);
        if (joint && keyed) {
          // Mark each fourth pour on the avenue with a pair of stone
          // keys. Leave the shorter ramp and corner panels uninterrupted.
          this.keyedJoint(point, start, inner, !!kerbs, boulevardSide);
          if ((kerbs || boulevardSide) && shadows) this.jointShade(shadows, at, start, inner, half);
          start += 0.36;
        } else if ((i === 0 && !prev) || joint) {
          band(start, start + 0.22);
          start += 0.22;
        }
        if (i === n - 1 && !next && endCut === undefined) {
          band(end - 0.22, end);
          end -= 0.22;
        }
        const atStart = driveStart && i === 1;
        if (atStart || (driveEnd && i === n - 2)) {
          if (atStart) {
            start = driveStart;
            this.drivePaving(point, 0, start, true, inner, shadows);
          } else {
            end = length - driveEnd;
            this.drivePaving(point, end, length, false, inner, shadows);
          }
          this.brambletonPanel(point, start, end, inner, i, { divisions: Math.max(1, Math.round((end - start) / 0.95)) });
          continue;
        }
        if (kerbs || driveway) {
          if (inlays?.has(i)) {
            this.inlaidPanel(point, start, end, inner, i, at, shadows);
          } else {
            this.brambletonPanel(point, start, end, inner, i, {
              valve: valves?.get(i), curb: kerbs && i < n - 1 && run.side, at, shadows,
            });
          }
          continue;
        }
        if (promenade) {
          this.promenadePanel(point, start, end, inner, i);
          continue;
        }
        if (boulevardSide) {
          // Keep the lids centred in full flags on the curb side. Stagger
          // the other file by half a bay, closing it at each brick band.
          if (!i || joint) stagger = start;
          const mid = (start + end) / 2;
          const light = (j, side) => 0.94 + 0.054 * Math.sin(2.1 * j + side);
          this.flag(point, start, end, inner, boulevardSide, light(i, boulevardSide));
          this.flag(point, stagger, mid, inner, -boulevardSide, light(i, -boulevardSide));
          if (i === n - 1 || header(i + 1, n)) {
            this.flag(point, mid, end, inner, -boulevardSide, light(i + 1, -boulevardSide));
          }
          stagger = mid;
          continue;
        }
        // The top stays at street level. A narrow bevel drops 6 mm to
        // the darker bottom of each saw cut, including at the corners.
        const tone = 0.94 + 0.055 * Math.cos(start * 1.51);
        const loop = (inset, uv, light, y) => {
          const a = start + inset, b = end - inset, r = inner - inset;
          const v = BORDER + uv;
          return [point(a, r, uv, v, light, y), point(b, r, 1 - uv, v, light, y),
            point(b, -r, 1 - uv, 1 - v, light, y), point(a, -r, uv, 1 - v, light, y)];
        };
        this.bevel(loop(0, 0, 0.42, -0.006), loop(0.016, 0.007, tone, 0));
      }
      if (run.hotelVerge) this.hotelPaving(run, shadows);
      if (kerbs) inletSites(run, (...site) => this.inletApron(...site));
    }
    if (boulevard) this.boulevardSeats(boulevard, shadows);
    for (const plate of plates) this.threshold(...plate);
  }

  bevel(seam, face) {
    this.quad(...face);
    for (let j = 0; j < 4; j++) {
      const k = (j + 1) % 4;
      this.quad(seam[j], seam[k], face[k], face[j]);
    }
  }

  // Fit the Brambleton landings around the clipped warning surround.
  // All courses end at the rim. Only the iron plate fills its centre.
  crossingApron({ at, length, half, sill }, shadows) {
    const { depth: plateAt, joints } = sill;
    const { halfWidth, halfDepth, clip } = plateRim;
    const front = plateAt - halfDepth, back = plateAt + halfDepth;
    const shoulder = halfWidth - clip;
    const point = (t, d, u, v, tone, y) => {
      const [x, z] = at(t, d);
      return [x, y, z, u, v, tone];
    };
    // The five front flags pick up the joints in the sill and drains.
    const cuts = [-half, ...joints, half];
    for (let i = 1; i < cuts.length; i++) {
      const offset = (t, d, ...args) => point(t, d + cuts[i - 1], ...args);
      this.flag(offset, 0, front, cuts[i] - cuts[i - 1], 1, i % 2 ? 0.94 : 0.88);
    }

    // Cut each end stone to the diagonal of the rim. Return the two
    // clay files across the heel between narrow granite strips.
    const stone = (a, b, left, right, light) => {
      // Offset the diagonal as well as the end cuts so the bevel
      // keeps its width through both acute and obtuse corners.
      const outline = s => {
        const edge = ([l, r], sign) => {
          const slope = (r - l) / (b - a), inset = sign * s * Math.hypot(1, slope);
          return [[a + s, l + slope * s + inset], [b - s, r - slope * s + inset]];
        };
        return [...edge(left, -1), ...edge(right, 1).reverse()];
      };
      const face = (s, tone, y) => outline(s).map(([t, d]) =>
        point(t, d, 0.5 + (t - plateAt) * 0.36, 0.5 + d * 0.21, tone, y));
      this.bevel(face(0, 0.2, -0.006), face(0.007, light, 0));
      if (shadows) {
        const rim = s => outline(s).map(([t, d]) => at(t, d));
        shadows.patch(0, STREET, 0, 0, [[rim(0.012), 0], [rim(0), 0.32], [rim(-0.027), 0]], 0.001);
      }
    };
    const span = joints.at(-1), trim = 0.06;
    for (const side of [-1, 1]) {
      const key = (a, b, l, r) => {
        if (side > 0) stone(a, b, [half, half], [l, r], 0.81);
        else stone(a, b, [-l, -r], [-half, -half], 0.81);
      };
      key(front, front + clip, shoulder, halfWidth);
      this.runningBond(point, front + clip, back - clip, halfWidth, half, side, 0);
      key(back - clip, back, halfWidth, shoulder);
      key(back, length, span, span);
    }
    stone(back, back + trim, [span, span], [-span, -span], 0.58);
    stone(length - trim, length, [span, span], [-span, -span], 0.58);
    const across = (t, d, ...args) => point(d, -t, ...args);
    this.runningBond(across, -span, span, back + trim, length - trim, 1, 4);
  }

  // The curb file starts with a half stone after each fan. Return to
  // aligned joints at the headers, bends and driveway aprons.
  brambletonPanel(point, start, end, inner, index, { valve, curb, at, shadows, divisions = 2 }) {
    for (const side of [-1, 1]) {
      const light = i => 0.93 + 0.054 * Math.sin(3.7 * index + 1.9 * i + side);
      if (valve && valve[1] * side > 0) {
        const [t, d] = valve;
        this.flag(point, start, t - valveHalf, inner, side, light(0));
        this.valvePaving(point, t, d);
        this.flag(point, t + valveHalf, end, inner, side, light(1));
        continue;
      }
      const stagger = side === curb && index % 4 === 2;
      const pitch = (end - start) / divisions;
      let a = start;
      for (let i = 0; i < divisions + (stagger ? 1 : 0); i++) {
        const b = Math.min(end, start + (i + (stagger ? 0.5 : 1)) * pitch);
        this.flag(point, a, b, inner, side, light(i));
        if (stagger && i && shadows) {
          const hi = Math.max(0, side * inner), lo = hi - inner;
          const cut = r => [at(a - r, hi), at(a + r, hi), at(a + r, lo), at(a - r, lo)];
          shadows.patch(0, STREET, 0, 0, [[cut(0.003), 0.22], [cut(0.033), 0]], 0.001);
        }
        a = b;
      }
    }
  }

  // Seat four quadrant stones directly between the cut flags. A short
  // row of clay soldiers closes the gap to the centre joint on either walk.
  valvePaving(point, t, d) {
    this.socket(point, t, d, true);
    const edge = d - Math.sign(d) * valveHalf;
    const pitch = 2 * valveHalf / 8;
    for (let i = 0; i < 8; i++) {
      const a = t - valveHalf + i * pitch;
      const brick = (s, light, y) => {
        const p = (u, v) => point(a + s + u * (pitch - 2 * s),
          Math.max(0, edge) - s - v * (Math.abs(edge) - 2 * s),
          (i + 0.08 + 0.84 * u) / 20, (0.16 + 0.68 * v) * BORDER, light, y);
        return [p(0, 0), p(1, 0), p(1, 1), p(0, 1)];
      };
      this.bevel(brick(0, 0.22, -0.005), brick(0.005, 1, 0));
    }
  }

  // Flush herringbone between two files of granite. The paired half
  // stones at the drive axis follow the same mitre as the outer walk.
  drivePaving(point, start, end, atStart, inner, shadows) {
    const a = start + (atStart ? 0.07 : 0.2);
    const b = end - (atStart ? 0.2 : 0.07);
    const rows = 10, pitch = 0.105, span = rows * pitch / 2;
    const cols = Math.round((b - a) / pitch);
    const stone = (l, r, top, bottom, light) => {
      const edge = (s, tone, y) => {
        const p = (t, d) => point(t, d, 0.5 + (t - (l + r) / 2) * 0.4, 0.5 + d * 0.34, tone, y);
        return [p(l + s, top - s), p(r - s, top - s), p(r - s, bottom + s), p(l + s, bottom + s)];
      };
      this.bevel(edge(0, 0.19, -0.006), edge(0.008, light, 0));
    };
    stone(start, a, inner, -inner, atStart ? 0.46 : 0.74);
    stone(b, end, inner, -inner, atStart ? 0.74 : 0.46);
    const count = Math.round((b - a) / 0.65);
    for (let i = 0; i < count; i++) {
      const l = a + i * (b - a) / count, r = a + (i + 1) * (b - a) / count;
      const tone = i % 2 ? 0.79 : 0.86;
      stone(l, r, inner, span, tone);
      stone(l, r, -span, -inner, tone);
    }

    // Each diagonal repeats two stretchers and two headers. Include
    // the half bricks cut by the frame on all four sides.
    for (let j = -1; j < rows; j++) for (let i = -1; i < cols; i++) {
      if ((i + j) % 2) continue;
      const along = (i + j) % 4 === 0;
      const left = Math.max(0, i), right = Math.min(cols, i + (along ? 2 : 1));
      const top = Math.max(0, j), bottom = Math.min(rows, j + (along ? 1 : 2));
      if (left === right || top === bottom) continue;
      const brick = (s, tone, y) => {
        const p = (u, v) => {
          const x = u ? right : left, z = v ? bottom : top;
          const short = along ? v : u, long = along ? x - i : z - j;
          return point(a + x * (b - a) / cols + (u ? -s : s), span - z * pitch + (v ? s : -s),
            (i + 3 * j + 0.08 + short * 0.84) / 20, (0.16 + long * 0.34) * BORDER, tone, y);
        };
        return [p(0, 0), p(1, 0), p(1, 1), p(0, 1)];
      };
      this.bevel(brick(0, 0.27, -0.005), brick(0.005, 1, 0));
    }
    if (shadows) {
      const rim = s => [[a - s, span + s], [b + s, span + s], [b + s, -span - s], [a - s, -span - s]]
        .map(([t, d]) => {
          const [x, , z] = point(t, d);
          return [x, z];
        });
      shadows.patch(0, STREET, 0, 0, [[rim(-0.024), 0], [rim(0), 0.38], [rim(0.045), 0]], 0.001);
    }
  }

  // Clip the four adjoining flags to the same diamond. The extra
  // point on the far edge divides each face into two convex quads.
  inlaidPanel(point, start, end, inner, index, at, shadows) {
    const mid = (start + end) / 2, half = mid - start, radius = 0.286;
    for (const along of [-1, 1]) for (const side of [-1, 1]) {
      const outline = (s, tone, y) => {
        const cut = radius + (Math.SQRT2 - 1) * s;
        const corners = [[s, cut], [cut, s], [half - s, s], [half - s, inner / 2],
          [half - s, inner - s], [s, inner - s]];
        if (along === side) corners.reverse();
        return corners.map(([t, d]) => point(mid + along * t, side * d,
          t / half, BORDER + d / inner * (1 - 2 * BORDER), tone, y));
      };
      const light = 0.93 + 0.054 * Math.sin(3.7 * index + (along > 0 ? 1.9 : 0) + side);
      const seam = outline(0, 0.27, -0.005), face = outline(0.009, light, 0);
      this.quad(face[0], face[1], face[2], face[3]);
      this.quad(face[3], face[4], face[5], face[0]);
      for (let i = 0; i < 6; i++) {
        const j = (i + 1) % 6;
        this.quad(seam[i], seam[j], face[j], face[i]);
      }
    }

    // Four mitred granite pieces enclose a three-by-three module.
    // Rotate each two-unit clay stretcher around a single slate sett.
    const seat = 0.222, unit = seat * Math.SQRT1_2 / 3;
    for (let i = 0; i < 4; i++) {
      const a = (i + 0.5) * Math.PI / 2, c = Math.cos(a), s = Math.sin(a);
      const tile = (x, z, u, v, tone, y) =>
        point(mid + x * c - z * s, x * s + z * c, u, v, tone, y);
      const rim = (gap, tone, y) => {
        const r = radius * Math.SQRT1_2 - gap, h = 3 * unit + gap;
        const corner = (x, z) => tile(x, z, 0.5 + x, 0.5 + z, tone, y);
        return [corner(-r + gap, r), corner(r - gap, r), corner(h - gap, h), corner(-h + gap, h)];
      };
      this.bevel(rim(0, 0.2, -0.005), rim(0.008, i % 2 ? 0.74 : 0.81, 0));
      const brick = (gap, tone, y) => {
        const corner = (u, v) => tile((4 * u - 3) * unit + (1 - 2 * u) * gap,
          (3 - 2 * v) * unit + (2 * v - 1) * gap, (i + 0.08 + v * 0.84) / 20,
          (0.16 + u * 0.68) * BORDER, tone, y);
        return [corner(0, 0), corner(1, 0), corner(1, 1), corner(0, 1)];
      };
      this.bevel(brick(0, 0.22, -0.005), brick(0.005, 1, 0));
    }
    const diamond = r => [[mid - r, 0], [mid, r], [mid + r, 0], [mid, -r]];
    const centre = (r, tone, y) => diamond(r).map(([t, d]) => point(t, d, 0.5 + t - mid, 0.5 + d, tone, y));
    this.bevel(centre(seat / 3, 0.13, -0.005), centre(seat / 3 - 0.008, 0.26, 0));
    if (shadows) {
      const edge = r => diamond(r).map(([t, d]) => at(t, d));
      shadows.patch(0, STREET, 0, 0, [[edge(radius - 0.018), 0],
        [edge(radius), 0.4], [edge(radius + 0.048), 0]], 0.001);
    }
  }

  // Pave the strip between the hotel walk and the parking row. Keep
  // the transverse keys on the same stations as the main walk, except
  // where a tree replaces the whole joint with a fitted stone surround.
  hotelPaving({ at, half, length, turn, hotelVerge }, shadows) {
    const { start, end, depth, wells, narrow } = hotelVerge;
    const outer = t => depth[0] + (depth[1] - depth[0]) * (t - start) / (end - start);
    const [x0, z0] = at(0, 0), c = Math.cos(turn), s = Math.sin(turn);
    const cut = [];
    for (const [sites, radius] of [[wells, fullRadius], [narrow, narrowRadius]]) {
      for (const [x, z] of sites) {
        const t = (x - x0) * c - (z - z0) * s;
        const d = (x0 - x) * s + (z0 - z) * c;
        if (t < start || t > end || d < half || d > outer(t)) continue;
        cut.push({ a: t - radius - 0.17, b: t + radius + 0.17, t, d, radius });
      }
    }
    const n = bayCount(length), step = length / n;
    for (let j = 4; j < n - 1; j += 4) {
      const a = j * step, b = a + 0.36;
      if (a < start + 0.42 || b > end - 0.42 || cut.some(q => a < q.b + 0.42 && b > q.a - 0.42)) continue;
      cut.push({ a, b });
    }

    const point = (t, d, u, v, tone, y) => {
      const [x, z] = at(t, d);
      return [x, y, z, u, v, tone];
    };
    // The outside course follows the skew apron edge. Split each
    // remaining interval into full flags, without slivers at the wells.
    const stone = (a, b, lo, hi, light) => {
      const flag = (k, tone, y) => {
        const p = (t, r, u, v) => point(t, half + (outer(t) - half) * r + k * (v ? 1 : -1),
          u, BORDER + v * (1 - 2 * BORDER), tone, y);
        return [p(a + k, hi, 0, 0), p(b - k, hi, 1, 0), p(b - k, lo, 1, 1), p(a + k, lo, 0, 1)];
      };
      this.bevel(flag(0, 0.27, -0.005), flag(0.011, light, 0));
    };
    const flags = (a, b) => {
      const count = Math.max(1, Math.round((b - a) / (step / 2)));
      for (let j = 0; j < count; j++) {
        const l = a + (b - a) * j / count, r = a + (b - a) * (j + 1) / count;
        const tone = 0.86 + 0.05 * Math.sin(l * 2.3);
        stone(l, r, 0, 0.44, tone);
        stone(l, r, 0.44, 0.88, 1.72 - tone);
        stone(l, r, 0.88, 1, 0.52);
      }
    };
    let cursor = start;
    for (const key of cut.sort((a, b) => a.a - b.a)) {
      const { a, b, t, d, radius } = key;
      flags(cursor, a);
      if (radius) {
        // Follow the iron facets to the four corners of the surrounding
        // flags. A contact crease marks the outer perimeter of the seat.
        const corners = [[a, outer(a)], [b, outer(b)], [b, half], [a, half]];
        this.grateSeat(point, corners, t, d, radius);
        const [x, z] = at(t, d);
        const edge = k => corners.map(([u, v], i) =>
          [u - t + (i === 0 || i === 3 ? -k : k), d - v + (i < 2 ? -k : k)]);
        shadows.patch(x, STREET, z, turn, [[edge(-0.045), 0], [edge(0), 0.34], [edge(0.07), 0]], 0.001);
      } else {
        stone(a, a + 0.07, 0, 1, 0.44);
        stone(b - 0.07, b, 0, 1, 0.44);
        const count = Math.round((outer(a) - half) / 0.105);
        const brick = (k, tone, y) => {
          const p = (u, v) => {
            const x = a + 0.07 + k + v * (0.22 - 2 * k);
            return point(x, outer(x) - k - u * (outer(x) - half - 2 * k),
              u * count / 20, (0.1 + 0.8 * v) * BORDER, tone, y);
          };
          return [p(0, 0), p(0, 1), p(1, 1), p(1, 0)];
        };
        this.bevel(brick(0, 0.34, -0.006), brick(0.007, 1, 0));
      }
      cursor = b;
    }
    flags(cursor, end);
  }

  grateSeat(point, corners, t, d, radius) {
    const count = radius === fullRadius ? 32 : 24, perStone = count / 8;
    const p = (u, v, light, y) => point(u, v, 0.5 + (u - t) * 0.4, 0.5 + (v - d) * 0.28, light, y);
    for (let j = 0; j < count; j++) {
      const i = Math.floor(4 * j / count);
      const [x, z] = corners[i], [a, b] = corners[(i + 1) % 4];
      // Eight wedge stones, each with an eased outside arris and
      // two recessed radial joints. Leave the inner edge under the lip.
      const joint = (k, gap, inset, tone, y) => {
        const r = 4 * (k + gap) / count - i;
        const angle = (k + gap) * 2 * Math.PI / count - 3 * Math.PI / 4;
        const u = t + radius * Math.cos(angle), v = d - radius * Math.sin(angle);
        // Bevel along the line to the rim, even when the grate is
        // off centre. Adjacent stones then meet on the same cut.
        const dx = x + r * (a - x) - u, dz = z + r * (b - z) - v;
        const scale = 1 - inset / Math.hypot(dx, dz);
        return [p(u, v, tone, y), p(u + dx * scale, v + dz * scale, tone, y)];
      };
      const start = j % perStone === 0, end = (j + 1) % perStone === 0;
      const light = i % 2 ? 0.76 : 0.83;
      const [l, u] = joint(j, start ? 0.04 : 0, 0.012, light, 0);
      const [r, v] = joint(j + 1, end ? -0.04 : 0, 0.012, light, 0);
      const [il, ol] = joint(j, 0, 0, 0.24, -0.005);
      const [ir, or] = joint(j + 1, 0, 0, 0.24, -0.005);
      this.quad(u, v, r, l);
      this.quad(ol, or, v, u);
      if (start) this.quad(il, ol, u, l);
      if (end) this.quad(or, ir, r, v);
    }
  }

  // The ramp is square to the crossing, but the sidewalk turns away
  // from it. Split the fan at the middle mitre so each file meets a
  // straight edge. Keep the narrow end out of the warning plate seat.
  landingFan({ at, half, length, fan }, shadows) {
    const [x, z] = at(length, 0);
    const depth = Math.hypot(fan[1][0] - x, fan[1][1] - z);
    const plan = (t, d) => {
      const edge = fan[d > 0 ? 0 : 2];
      const start = at(length, d);
      return start.map((a, i) => {
        const end = fan[1][i] + (edge[i] - fan[1][i]) * Math.abs(d) / half;
        return a + (end - a) * t / depth;
      });
    };
    this.cornerPaving({ at: plan, length: depth, half }, half - 0.3, 0, 0, false, false, shadows);
  }

  // Fan each row between the two mitres. The outer edge of the bend
  // takes more bricks than the inner one, without stretching the bond.
  cornerPaving({ at, length, half }, inner, cutA, cutB, startKey, endKey, shadows) {
    const plan = (t, d) => at(t + d * (cutA + (cutB - cutA) * t / length), d);
    const point = (t, d, u, v, tone = 1, y = 0) => {
      const [x, z] = plan(t, d);
      return [x, y, z, u, v, tone];
    };
    // Turn the transverse clay course into the granite edging where
    // the bend meets a long walk. Keep every walking face at grade.
    const a = startKey ? 0.36 : 0, b = length - (endKey ? 0.36 : 0);
    const headerAt = t => {
      this.keyedJoint(point, t, inner, true);
      this.jointShade(shadows, plan, t, inner, half);
    };
    if (startKey) headerAt(0);
    if (endKey) headerAt(b);
    const flags = Math.max(1, Math.round((b - a) / 1.02));
    this.brambletonPanel(point, a, b, inner, flags, { divisions: flags });

    for (const side of [-1, 1]) {
      const strip = inner + 0.074;
      const stone = (from, to, width, light) => {
        const l = side > 0 ? width : -inner, r = side > 0 ? inner : -width;
        const outline = s => [[from + s, l - s], [to - s, l - s], [to - s, r + s], [from + s, r + s]];
        const edge = (s, tone, y) => outline(s).map(([t, d]) =>
          point(t, d, 0.5 + (t - (from + to) / 2) * 0.35, 0.5 + d - side * inner, tone, y));
        this.bevel(edge(0, 0.2, -0.006), edge(0.008, light, 0));
        // Centre the falloff on the recessed joint, not on the stone.
        const seat = s => outline(s).map(([t, d]) => plan(t, d));
        shadows.patch(0, STREET, 0, 0, [[seat(0.015), 0], [seat(0), 0.36], [seat(-0.035), 0]], 0.001);
      };
      if (startKey) stone(0, a, half, 0.75);
      if (endKey) stone(b, length, half, 0.75);
      for (let i = 0; i < flags; i++) {
        stone(a + (b - a) * i / flags, a + (b - a) * (i + 1) / flags, strip, i % 2 ? 0.59 : 0.52);
      }

      const mid = side * (half + strip) / 2;
      const [x, z] = plan(a, mid), [u, v] = plan(b, mid);
      const count = Math.round(Math.hypot(u - x, v - z) / 0.105);
      const pitch = (b - a) / count;
      const l = side > 0 ? half : -strip, r = side > 0 ? strip : -half;
      for (let i = 0; i < count; i++) {
        // Sample just the clay in the texture. The cut sides provide
        // the mortar line, including the tapered ends of the course.
        const brick = (s, tone, y) => {
          const corner = (j, k) => point(a + (i + j) * pitch + (1 - 2 * j) * s,
            k ? r + s : l - s, (i + 0.08 + j * 0.84) / 20, (0.16 + k * 0.68) * BORDER, tone, y);
          return [corner(0, 0), corner(1, 0), corner(1, 1), corner(0, 1)];
        };
        this.bevel(brick(0, 0.31, -0.006), brick(0.005, 1, 0));
      }
    }
  }

  // Four flush, mitred stones meet the iron frame. Draw the dark bed
  // below the bars so neither lane paint nor brick shows through.
  inletApron(x, z, turn, pitch) {
    const c = Math.cos(turn), s = Math.sin(turn);
    const corner = (i, depth, du, dv, light, y) => {
      const w = 0.45 + (pitch / 2 - 0.45) * depth, d = 0.213 + 0.111 * depth;
      const u = (i === 0 || i === 3 ? -1 : 1) * (w - du);
      const v = (i < 2 ? -1 : 1) * (d - dv);
      return [x + c * u + s * v, y, z - s * u + c * v, 0.5 + 0.48 * u, 0.5 + v, light];
    };
    this.quad(...[0, 1, 2, 3].map(i => corner(i, 0, 0, 0, 0.09, -0.005)));
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      // Cut back both ends of each face along its own long axis.
      const stone = (inset, trim, light, y) => {
        const end = (k, depth) => corner(k, depth, i % 2 ? 0 : trim, i % 2 ? trim : 0, light, y);
        return [end(i, 1 - inset), end(j, 1 - inset), end(j, inset), end(i, inset)];
      };
      this.bevel(stone(0, 0, 0.17, -0.005), stone(0.1, 0.015, i % 2 ? 0.65 : 0.56, 0));
    }
  }

  // A soldier course immediately behind the granite curb. Use the
  // curb's own cross sections so the back edge stays continuous around
  // the flared shoulders. Keep brick spacing through the short arcs.
  curbBorder({ stations, width }) {
    let u = 0;
    for (let i = 1; i < stations.length; i++) {
      const a = stations[i - 1], b = stations[i];
      const [x, z] = a(width), [dx, dz] = b(width), [px, pz] = a(width + 0.22);
      const end = u + Math.hypot(dx - x, dz - z) / 2.1;
      const outer = (at, t) => {
        const [cx, cz] = at(width + 0.22);
        return [cx, 0, cz, t, BORDER, 0.72];
      };
      const corners = [[x, 0, z, u, 0, 0.72], [dx, 0, dz, end, 0, 0.72], outer(b, end), outer(a, u)];
      if ((dx - x) * (pz - z) < (dz - z) * (px - x)) corners.reverse();
      this.quad(...corners);
      u = end;
    }
  }

  // A fine centre score separates two continuous files of warm
  // concrete. Share the bottom of the cut and keep the top at grade,
  // including at the mitred ends of the bays round the theatre.
  promenadePanel(point, start, end, inner, index) {
    for (const side of [-1, 1]) {
      const light = 0.97 + 0.046 * Math.sin(index * 1.51 + side);
      const panel = (s, tone, y) => {
        const a = start + s, b = end - s;
        const l = side > 0 ? inner - s : -s, r = side > 0 ? s : s - inner;
        const v = side > 0 ? BORDER : 0.5;
        return [point(a, l, 0, v, tone, y), point(b, l, 1, v, tone, y),
          point(b, r, 1, v + 0.375, tone, y), point(a, r, 0, v + 0.375, tone, y)];
      };
      this.bevel(panel(0, 0.31, -0.005), panel(0.012, light, 0));
    }
  }

  // A dark keystone opposite the clay diamond. Fan four full bricks
  // out to either side and close the splay with two cut granite ends.
  // Each pair gives the distance along the walk at the inner and outer
  // edges. Adjoining stones share the same low edge, even on the rake.
  brickFan(point, mid, inner, half, side, index, shadows) {
    const span = half - inner;
    const cuts = [[0.079, 0.126], [0.157, 0.241], [0.235, 0.356],
      [0.313, 0.471], [0.391, 0.586], [fanHalf, fanHalf]];
    const key = cuts[0];
    const tile = (left, right, tone, clay) => {
      const outline = (s, light, y) => {
        const corner = ([a, b], sign, outer) => {
          const v = outer ? 1 - s / span : s / span;
          const t = a + (b - a) * v + sign * s;
          const d = side * (inner + span * v);
          // Sample only the clay face. The bevel provides the mortar.
          const u = clay ? ((index * 3 + clay) % 20 + (sign > 0 ? 0.09 : 0.91)) / 20 : 0.5 + t * 0.6;
          const tex = clay ? (outer ? 0.82 : 0.18) * BORDER : 0.36 + v * 0.28;
          return point(mid + t, d, u, tex, light, y);
        };
        return [corner(left, 1, side > 0), corner(right, -1, side > 0),
          corner(right, -1, side < 0), corner(left, 1, side < 0)];
      };
      this.bevel(outline(0, 0.18, -0.006), outline(clay ? 0.005 : 0.009, tone, 0));
    };
    tile(key.map(t => -t), key, 0.34);
    for (let i = 1; i < cuts.length; i++) {
      const a = cuts[i - 1], b = cuts[i];
      const clay = i < cuts.length - 1;
      tile(a, b, clay ? 1 : 0.84, clay && i);
      tile(b.map(t => -t), a.map(t => -t), clay ? 1 : 0.84, clay && i + 4);
    }
    if (!shadows) return;
    // Follow the two sloping seams of the keystone. Fade out before
    // the next brick and leave the middle of the stone in full light.
    const rim = pad => {
      const edge = (sign, outer) => {
        const d = outer ? span + pad : -pad;
        const t = key[0] + (key[1] - key[0]) * d / span + pad;
        const [x, , z] = point(mid + sign * t, side * (inner + d));
        return [x, z];
      };
      return [edge(-1, side > 0), edge(1, side > 0), edge(1, side < 0), edge(-1, side < 0)];
    };
    shadows.patch(0, STREET, 0, 0, [[rim(-0.016), 0], [rim(0), 0.48], [rim(0.037), 0]], 0.001);
  }

  // Turn the soldiers lengthwise in two files between the granite
  // ends. Cut the outer file on half bricks to stagger the mortar.
  runningBond(point, start, end, inner, half, side, index) {
    const count = Math.max(2, Math.round((end - start) / 0.21));
    const pitch = (end - start) / count, width = (half - inner) / 2;
    for (let row = 0; row < 2; row++) {
      const d = side * (inner + (row + 0.5) * width);
      for (let j = 0; j < count + row; j++) {
        const origin = start + (j - row / 2) * pitch;
        const l = Math.max(start, origin), r = Math.min(end, origin + pitch);
        const tile = (s, tone, y) => {
          const corner = (t, v) => point(t, d + (0.5 - v) * (width - 2 * s),
            ((index + j + row * 7) % 20 + 0.09 + v * 0.82) / 20,
            (0.16 + 0.68 * (t - origin) / pitch) * BORDER, tone, y);
          return [corner(l + s, 0), corner(r - s, 0), corner(r - s, 1), corner(l + s, 1)];
        };
        this.bevel(tile(0, 0.22, -0.006), tile(0.005, 1, 0));
      }
    }
  }

  // A narrow granite course between the concrete and the brick. Cut
  // the stone at each slab, then turn it out to the kerb at the headers.
  // The field and the groove share their low edge, six mm below grade.
  edging(point, inner, half, side, n, step, inlays, shadows, paired) {
    const width = 0.074, stoneEdge = inner + width;
    const stone = (a, b, lo, hi, tone, shade = false) => {
      const centre = (a + b) / 2;
      const edge = (s, light, y) => {
        const vertex = (t, r) => point(t, r, 0.5 + (t - centre) * 0.34, 0.5 + r - side * inner, light, y);
        const l = side > 0 ? hi : -lo, r = side > 0 ? lo : -hi;
        return [vertex(a + s, l - s), vertex(b - s, l - s), vertex(b - s, r + s), vertex(a + s, r + s)];
      };
      this.bevel(edge(0, 0.19, -0.006), edge(0.009, tone, 0));
      if (shade && shadows) {
        const rim = inset => edge(inset).map(([x, , z]) => [x, z]);
        shadows.patch(0, STREET, 0, 0, [[rim(0.014), 0], [rim(0), 0.43], [rim(-0.03), 0]], 0.001);
      }
    };
    const straight = (a, b, i) => {
      stone(a, b, inner, stoneEdge, i % 2 ? 0.59 : 0.52);
      // Keep whole bricks between returns. The texture contains twenty
      // soldiers, each just over a hand wide at the standard bay pitch.
      const count = Math.round((b - a) / 0.105);
      const u = (i % 5) / 5, v = side > 0 ? 0 : 1 - BORDER;
      const l = side > 0 ? half : -stoneEdge, r = side > 0 ? stoneEdge : -half;
      const brick = (s, light, y) => {
        const vertex = (t, d, tex) => point(t, d, u + (t - a) * count / (20 * (b - a)), tex, light, y);
        return [vertex(a + s, l - s, v), vertex(b - s, l - s, v),
          vertex(b - s, r + s, v + BORDER), vertex(a + s, r + s, v + BORDER)];
      };
      this.bevel(brick(0, 0.46, -0.006), brick(0.008, 1, 0));
    };
    for (let i = 0; i < n; i++) {
      let a = i * step;
      const b = (i + 1) * step;
      if (header(i, n)) {
        stone(a, a + 0.072, inner, half, 0.4);
        stone(a + 0.072, a + 0.288, inner, half, 0.92);
        stone(a + 0.288, a + 0.36, inner, half, 0.4);
        a += 0.36;
      }
      if (inlays?.has(i)) {
        const mid = (a + b) / 2;
        straight(a, mid - fanHalf, i);
        this.brickFan(point, mid, inner, half, side, i, shadows);
        straight(mid + fanHalf, b, i);
      } else if (paired?.(i)) {
        // Centre the two keys on the staggered flag joints. Their
        // bedding shadow fades into the clay without tinting the tops.
        const left = a + step / 4, right = b - step / 4, key = 0.06;
        straight(a, left - key, i);
        straight(right + key, b, i);
        stone(left + key, right - key, inner, stoneEdge, 0.52);
        this.runningBond(point, left + key, right - key, stoneEdge, half, side, i);
        for (const x of [left, right]) {
          stone(x - key, x + key, inner, half, 0.86, true);
        }
      } else straight(a, b, i);
    }
  }

  // Keep the saw cut the same width on full and closing half flags.
  flag(point, a, b, inner, side, light) {
    const left = side > 0 ? inner : 0, right = left - inner;
    const ring = (s, tone, y) => {
      const u = s / (b - a), v = BORDER + s / inner * (1 - 2 * BORDER);
      return [point(a + s, left - s, u, v, tone, y), point(b - s, left - s, 1 - u, v, tone, y),
        point(b - s, right + s, 1 - u, 1 - v, tone, y), point(a + s, right + s, u, 1 - v, tone, y)];
    };
    this.bevel(ring(0, 0.27, -0.005), ring(0.009, light, 0));
  }

  // Saint Pauls has a separate strip for the street fittings. Return
  // the curb-side granite into the brick keys every fourth stone and
  // at the ends of each group of stands. Leave their pads uncut.
  boulevardMargin({ bank, start, end, racks = [] }) {
    const fillet = start + 0.094;
    for (let i = 1; i < bank.length; i++) {
      const a = bank[i - 1], b = bank[i];
      const [x, z] = a(start), [u, v] = b(start);
      const length = Math.hypot(u - x, v - z);
      // Interpolate along each edge separately to share the mitres
      // on the curved sections of the boulevard.
      const panel = (lo, hi, left, right, light, brick = false) => {
        const ring = (inset, tone, y) => {
          const point = (t, d, s, r) => {
            const [ax, az] = a(d), [bx, bz] = b(d);
            const tex = brick ? [r * Math.round((right - left) / 0.105) / 20, s * BORDER]
              : [s, BORDER + r * (1 - 2 * BORDER)];
            return [ax + (bx - ax) * t / length, y, az + (bz - az) * t / length, ...tex, tone];
          };
          return [point(lo + inset, left + inset, 0, 0), point(hi - inset, left + inset, 1, 0),
            point(hi - inset, right - inset, 1, 1), point(lo + inset, right - inset, 0, 1)];
        };
        this.bevel(ring(0, 0.23, -0.005), ring(0.009, light, 0));
      };
      const rack = racks.includes(i), prev = racks.includes(i - 1);
      const key = rack !== prev || (!rack && (i - 1) % 4 === 0);
      panel(0, length, start, fillet, i % 2 ? 0.58 : 0.65);
      const headerWidth = key ? 0.18 : 0;
      if (key) panel(0, headerWidth, fillet, end, 0.94, true);
      panel(headerWidth, length, fillet, end, 0.88 + 0.045 * Math.cos(2.1 * i));
    }
  }

  // Clip the corners of the furniture pads inside the verge slab.
  // A dark stone border returns to a lighter bed at paving level.
  boulevardSeats(boulevard, shadows) {
    const frame = (x, z, angle) => {
      const c = Math.cos(angle), s = Math.sin(angle);
      return (t, d, u, v, light, y) => [x + c * t - s * d, y, z - s * t - c * d, u, v, light];
    };
    const pad = (x, z, angle, w, d, cut) => {
      const point = frame(x, z, angle);
      const border = (r, tone, y) => sill(w - r, d - r, cut - r * 0.56).map(([t, v]) =>
        point(t, -v, 0.5 + t * 0.55, 0.5 + v * 0.74, tone, y));
      const contours = [border(0, 0.17, -0.006), border(0.014, 0.51, 0),
        border(0.082, 0.44, 0), border(0.09, 0.21, -0.005), border(0.1, 0.79, 0)];
      for (let k = 1; k < contours.length; k++) {
        const a = contours[k - 1], b = contours[k];
        for (let i = 0; i < 8; i++) {
          const j = (i + 1) % 8;
          this.quad(a[i], a[j], b[j], b[i]);
        }
      }
      // Fan the remaining octagon into three flush quads.
      const bed = contours.at(-1);
      for (let i = 1; i < 7; i += 2) this.quad(bed[0], bed[i], bed[i + 1], bed[i + 2]);
      shadows.patch(x, STREET, z, angle, [[sill(w - 0.02, d - 0.02, cut), 0],
        [sill(w, d, cut), 0.35], [sill(w + 0.035, d + 0.035, cut + 0.02), 0]], 0.001);
    };
    for (const margin of boulevard.margins) {
      const { stands, baskets } = marginSites(margin);
      for (const site of stands) pad(...site, 0.68, 0.29, 0.13);
      for (const site of baskets) pad(...site, 0.49, 0.4, 0.16);
    }
    lidSites(boulevard, true, (x, z, angle, wide) => {
      if (wide) pad(x, z, angle, 0.55, 0.375, 0.123);
      else this.socket(frame(x, z, angle), 0, 0);
    });
  }

  // Keep the diagonal samples at the exact corners of a square seat.
  // The clipped surrounds on Saint Pauls also split at the diagonals.
  socket(point, t, offset, square = false) {
    const sector = square ? 8 : 4;
    const profile = (i, gap, tone) => {
      const angle = i * Math.PI / 16 + gap;
      const x = Math.sin(angle), z = Math.cos(angle);
      const axis = Math.max(Math.abs(x), Math.abs(z));
      const outer = square ? valveHalf / axis : Math.min(0.31 / axis, 0.515 / (Math.abs(x) + Math.abs(z)));
      const vertex = (r, light, y) => point(t + r * x, offset + r * z, 0.5 + r * x, 0.5 + r * z, light, y);
      return [vertex(outer, 0.2, -0.005), vertex(outer - 0.014, tone, 0),
        vertex(0.218, tone, 0), vertex(0.195, 0.19, -0.004)];
    };
    for (let i = 0; i < 32; i++) {
      const tone = Math.floor(i / sector) % 2 ? 0.78 : 0.64;
      const a = profile(i, i % sector === 0 ? 0.016 : 0, tone);
      const b = profile(i + 1, (i + 1) % sector === 0 ? -0.016 : 0, tone);
      for (let k = 0; k < 3; k++) this.quad(a[k], b[k], b[k + 1], a[k + 1]);
      if ((i + 1) % sector === 0) {
        const c = profile(i + 1, 0.016, tone);
        this.quad(b[0], c[0], c[3], b[3]);
      }
    }
  }

  // Shade only the bedding at the edge of each key and the two
  // expansion cuts across the walk. Follow the mitres at the bends.
  jointShade(shadows, plan, start, inner, half) {
    const x = start + 0.18;
    for (const side of [-1, 1]) {
      const d = side * (inner - 0.18);
      const rim = r => [plan(x - r, d + r), plan(x + r, d + r), plan(x + r, d - r), plan(x - r, d - r)];
      shadows.patch(0, STREET, 0, 0, [[rim(0.166), 0], [rim(0.18), 0.33], [rim(0.214), 0]], 0.001);
      const t = x + side * 0.18;
      const line = r => [plan(t - r, half), plan(t + r, half), plan(t + r, -half), plan(t - r, -half)];
      shadows.patch(0, STREET, 0, 0, [[line(0.004), 0.28], [line(0.033), 0]], 0.001);
    }
  }

  // A brick header framed by two narrow granite fillets and a square
  // end stone at each border. Sample the plain centre of the existing
  // map for the granite. Both the bevels and the inlays finish flush.
  keyedJoint(point, start, inner, weave = false, grateSide) {
    const x = start + 0.18, span = inner - 0.36;
    const stone = (t, d, light, y = 0) => point(x + t, d, 0.5 + t * 0.8, 0.5 + d * 0.29, light, y);
    // Brambleton's basket weave turns each second pair a quarter
    // turn. Fit whole pairs to the clear span between the two keys.
    const count = weave ? 2 * Math.round(2 * span / 0.22) : Math.round(2 * span / 0.1);
    const pitch = 2 * span / count;
    for (let i = 0; i < count; i++) {
      const across = weave && i % 4 >= 2;
      const width = across ? 0.11 : 0.22, depth = across ? 2 * pitch : pitch;
      const left = -0.11 + (across ? (i % 2) * width : 0);
      const edge = span - pitch * (across ? i - i % 2 : i);
      const brick = (s, light, y) => {
        const p = (u, v) => point(x + left + s + v * (width - 2 * s), edge - s - u * (depth - 2 * s),
          (i + 0.08 + 0.84 * (across ? v : u)) / 20, (0.16 + 0.68 * (across ? 1 - u : v)) * BORDER, light, y);
        return [p(0, 0), p(0, 1), p(1, 1), p(1, 0)];
      };
      this.bevel(brick(0, weave ? 0.22 : 0.34, -0.006), brick(0.006, 1, 0));
    }
    for (const side of [-1, 1]) {
      const t = side * 0.145;
      const fillet = (s, light, y) => {
        const a = t - 0.035 + s, b = t + 0.035 - s, d = span - s;
        return [stone(a, d, light, y), stone(b, d, light, y),
          stone(b, -d, light, y), stone(a, -d, light, y)];
      };
      this.bevel(fillet(0, 0.25, -0.006), fillet(0.008, 0.69, 0));
      const centre = side * (inner - 0.18);
      const square = (r, light, y) => [stone(-r, centre + r, light, y), stone(r, centre + r, light, y),
        stone(r, centre - r, light, y), stone(-r, centre - r, light, y)];
      const joint = square(0.18, 0.18, -0.006), rim = square(0.165, 0.76, 0);
      const diamond = (r, light, y) => [stone(-r, centre, light, y), stone(0, centre + r, light, y),
        stone(r, centre, light, y), stone(0, centre - r, light, y)];
      // A pale cut edge slopes down to the dark joint. The slate
      // insert comes back up to grade, without a coplanar overlay.
      const rings = side === grateSide
        ? [joint, rim, square(0.143, 0.89, 0), square(0.133, 0.16, -0.005)]
        : weave
        ? [joint, rim, diamond(0.134, 0.93, 0), diamond(0.119, 0.13, -0.006), diamond(0.107, 0.24, 0)]
        : [joint, rim, diamond(0.113, 0.6, 0)];
      for (let i = 1; i < rings.length; i++) {
        const a = rings[i - 1], b = rings[i];
        for (let j = 0; j < 4; j++) {
          const k = (j + 1) % 4;
          this.quad(a[j], a[k], b[k], b[j]);
        }
      }
      if (side === grateSide) this.quad(...rings.at(-1));
      else this.quad(...diamond(weave ? 0.107 : 0.113, 0.21, 0));
    }
  }

  // Divide the landing into equal concrete flags, edged with brick.
  // The last 30 cm are flush granite, cut square to the first stripe.
  landing({ at, width, length, files = 2 }) {
    const point = (t, d, u, v, tone, y) => {
      const [x, z] = at(t, d);
      return [x, y, z, u, v, tone];
    };
    const flag = (start, end, left, right, light, v0 = BORDER, v1 = 1 - BORDER) => {
      const ring = (inset, tone, y) => [
        point(start + inset, left - inset, 0, v0, tone, y),
        point(end - inset, left - inset, 1, v0, tone, y),
        point(end - inset, right + inset, 1, v1, tone, y),
        point(start + inset, right + inset, 0, v1, tone, y),
      ];
      this.bevel(ring(0, 0.29, -0.006), ring(0.014, light, 0));
    };
    const half = width / 2, inner = half - 0.24;
    const n = Math.max(1, Math.round((length - 0.3) / 1.7));
    for (let i = 0; i < n; i++) {
      const a = i * (length - 0.3) / n, b = (i + 1) * (length - 0.3) / n;
      flag(a, b, half, inner, 1, 0, BORDER);
      const pitch = 2 * inner / files;
      for (let j = 0; j < files; j++) {
        flag(a, b, inner - j * pitch, inner - (j + 1) * pitch, j % 2 ? 0.94 : 0.97);
      }
      flag(a, b, -inner, -half, 1, 0, BORDER);
    }
    for (let j = 0; j < files; j++) {
      flag(length - 0.3, length, half - j * width / files, half - (j + 1) * width / files, 0.67);
    }
  }

  // Fit the granite to the tactile plates in the paving mesh. The
  // slight depth bias of the building mesh would hide a millimetre
  // bevel at grazing angles. Use the existing trowelled field for stone.
  threshold(x, z, turn) {
    const c = Math.cos(turn), s = Math.sin(turn);
    const vertex = (u, v, light, y = 0) =>
      [x + c * u + s * v, y, z - s * u + c * v, 0.5 + u * 0.29, 0.5 + v * 0.6, light];
    const surround = (w, d, cut, tone, y) => sill(w, d, cut).map(([u, v]) => vertex(u, v, tone, y));
    const edge = surround(plateRim.halfWidth, plateRim.halfDepth, plateRim.clip, 0.21, -0.005);
    const lip = surround(1.356, 0.466, 0.12, 0.94, 0);
    const seat = surround(1.055, 0.345, 0.03, 0.72, 0);
    const joint = surround(1.015, 0.305, 0.02, 0.14, -0.003);
    for (let i = 0; i < 8; i++) {
      const j = (i + 1) % 8;
      this.quad(edge[i], edge[j], lip[j], lip[i]);
      this.quad(lip[i], lip[j], seat[j], seat[i]);
      this.quad(seat[i], seat[j], joint[j], joint[i]);
    }
  }

  quad(a, b, c, d) {
    for (const [x, y, z, u, v, tone] of [a, c, b, a, d, c]) {
      this.at.push(x, y, z);
      this.uv.push(u, v);
      this.tones.push(tone, tone, tone);
    }
  }

  geometry() {
    const g = super.geometry();
    g.attributes.uv.array.set(this.uv);
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.tones, 3));
    g.computeVertexNormals();
    return g;
  }
}

const { slate, silver, windows, tires } = FRONTAGE;

const top = (w, d, y) => new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2).translate(0, y, 0);
const box = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);

// Small unmarked valve boxes set into the curb-side margin of a slab.
// The dark seat shows through the joint around the removable lid.
function valveCover() {
  const parts = [];
  const ring = (a, b, y, color) => parts.push([
    new THREE.RingGeometry(a, b, 32).rotateX(-Math.PI / 2).translate(0, y, 0), color,
  ]);
  ring(0.155, 0.196, 0.002, tires);
  ring(0.166, 0.187, 0.004, windows[2]);
  ring(0.18, 0.185, 0.005, silver);
  parts.push([new THREE.CircleGeometry(0.156, 32).rotateX(-Math.PI / 2).translate(0, 0.004, 0), slate]);
  for (let i = -4; i <= 4; i++) {
    const z = i * 0.03, width = 2 * Math.sqrt(0.14 ** 2 - z ** 2);
    parts.push([top(width, 0.012, 0.005).translate(0, 0, z), windows[0]]);
  }
  for (const side of [-1, 1]) {
    parts.push([top(0.022, 0.044, 0.006).translate(side * 0.112, 0, 0), tires]);
  }
  return casting(parts);
}

// Shallow ribbed drain in a recessed bed with four pin heads.
function inlet() {
  const parts = [[box(0.87, 0.014, 0.4, 0, 0.007, 0), tires]];
  for (const s of [-1, 1]) {
    parts.push([box(0.9, 0.033, 0.042, 0, 0.017, s * 0.192), slate]);
    parts.push([box(0.047, 0.033, 0.342, s * 0.425, 0.017, 0), slate]);
    for (const t of [-1, 1]) parts.push([
      new THREE.CircleGeometry(0.012, 6).rotateX(-Math.PI / 2).translate(s * 0.42, 0.036, t * 0.19), silver,
    ]);
  }
  for (let i = -7; i <= 7; i++) parts.push([top(0.026, 0.35, 0.033).translate(i * 0.053, 0, 0), windows[0]]);
  return casting(parts);
}

const fullRadius = 0.73, narrowRadius = 0.39, flushRadius = 0.48;
const compactFoot = 0.319;
const ironRadius = fullRadius - 0.105, openRim = flushRadius - 0.086;

// A radial brick course between the cast stone and the turf on broad
// verges. The eight lighter keys follow the guard feet. The outer
// bevel meets the grass and the joint bed sits below the headers.
const borderRadius = 0.99;
const headerPitch = Math.PI / 24;

// Three headers between successive stone keys give way to a pocket
// of soil. Leave the outer soldier course intact. Both fans share
// their planting centres with the contact shadows under the leaves.
const pockets = Array.from({ length: 8 }, (_, i) => {
  const angle = (6 * i + 3) * headerPitch;
  return [-1, 1].map(side => {
    const a = angle + side * 0.084;
    const r = 0.843 + 0.016 * side;
    const size = 0.126 + 0.019 * Math.sin(2.4 * i + side);
    return { x: r * Math.sin(a), z: r * Math.cos(a), size, seed: i * 2.7 + side,
      flower: side > 0 && i % 3 === 0 ? flagColors[4] : null };
  });
}).flat();

function vergePlanting() {
  const plants = new Parts();
  for (const { x, z, size, seed, flower } of pockets) tuft(plants, x, 0, z, size, seed, flower);
  return mergeGeometries(plants.list).scale(1, 1.34, 1).translate(0, 0.003, 0);
}

function wellBorder() {
  const parts = [[new THREE.RingGeometry(fullRadius - 0.009, borderRadius - 0.012, 48)
    .rotateX(-Math.PI / 2).translate(0, 0.003, 0), FRONTAGE.bronze]];
  const profile = [[fullRadius + 0.003, 0.004], [fullRadius + 0.018, 0.014],
    [borderRadius - 0.021, 0.014], [borderRadius, 0]];
  const edging = [[0.938, 0.003], [0.946, 0.014], ...profile.slice(2)];
  for (let i = 0; i < 48; i++) {
    const section = i % 6 >= 2 && i % 6 <= 4 ? edging : profile;
    const header = new THREE.PlaneGeometry(1, 1, 1, 3);
    const p = header.attributes.position;
    for (const [j, [r, height]] of section.entries()) {
      const a = headerPitch / 2 - 0.004 / r;
      p.setXYZ(j * 2, -r * Math.sin(a), height, r * Math.cos(a));
      p.setXYZ(j * 2 + 1, r * Math.sin(a), height, r * Math.cos(a));
    }
    header.computeVertexNormals();
    const tone = i % 6 === 0 ? FRONTAGE.precast : FRONTAGE.masonry[[0, 1, 0, 2, 1][i % 5]];
    parts.push([header.rotateY(i * headerPitch), tone]);
  }
  return casting(parts);
}

// The full-size grille has eight cast panels. A pair of curved ribs
// opens out from each shoe, with the two bevels sunk into the slot bed.
// The straight spine carries the guard load out to the binding hoop.
function grateRib(side, leaf = false) {
  // Radius, angular offset and half width. Between shoes, two
  // lighter ribs spring from the collar and meet again at the hoop.
  const rows = leaf
    ? [[0.297, 0.024, 0.012], [0.345, 0.106, 0.013], [0.39, 0.123, 0.011],
      [0.438, 0.077, 0.012], [0.49, 0.014, 0.011]]
    : [[0.297, 0.06, 0.024], [0.35, 0.116, 0.018],
      [0.405, 0.145, 0.015], [0.455, 0.215, 0.016], [0.49, 0.325, 0.022]];
  const rib = new THREE.PlaneGeometry(1, 1, 3, rows.length - 1);
  const p = rib.attributes.position;
  for (const [i, [r, offset, half]] of rows.entries()) {
    const a = side * offset, s = Math.sin(a), c = Math.cos(a);
    const w = side ? half : 0.028;
    for (const [j, u] of [-w, 0.006 - w, w - 0.006, w].entries()) {
      const y = j === 0 || j === 3 ? 0.009 : side ? 0.023 : 0.026;
      p.setXYZ(i * 4 + j, s * r + c * u, y, c * r - s * u);
    }
  }
  const faces = rib.toNonIndexed();
  faces.computeVertexNormals();
  return faces;
}

// On the narrow grates the braces rise from the sides of the shoe,
// meeting the lower hoop midway between staves. Keep the clear space
// behind each arch open to the trunk.
function shoeBrace(side) {
  // Height, radius, sweep from the bolt, half width and ridge depth.
  const rows = [
    [0.04, 0.303, 0.052, 0.019, 0.012],
    [0.067, 0.302, 0.082, 0.022, 0.016],
    [0.112, 0.289, 0.132, 0.013, 0.012],
    [0.166, 0.275, 0.196, 0.011, 0.01],
    [0.194, 0.272, 0.275, 0.014, 0.011],
    [0.219, 0.27, Math.PI / 8, 0.029, 0.014],
  ];
  const brace = new THREE.CylinderGeometry(1, 1, 1, 4, rows.length - 1, true);
  const p = brace.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const [y, r, sweep, w, d] = rows[Math.round((p.getY(i) + 0.5) * (rows.length - 1))];
    const angle = side * sweep + p.getX(i) * w / r;
    const radius = r + p.getZ(i) * d;
    p.setXYZ(i, radius * Math.sin(angle), y, radius * Math.cos(angle));
  }
  const faces = brace.toNonIndexed();
  faces.computeVertexNormals();
  return faces;
}

function guard(radius, upright = true) {
  const parts = [];
  const collar = (profile, color, segments = 16) => {
    parts.push([new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), segments), color]);
  };
  const brass = lampBrass().color;
  const compact = radius < fullRadius;
  const rim = upright ? (compact ? radius : ironRadius) : openRim;
  const lip = rim - (compact ? 0.024 : 0.054);
  const facets = radius === narrowRadius ? 24 : 32;
  const ring = (a, b, h, color) => {
    parts.push([new THREE.RingGeometry(a, b, facets).rotateX(-Math.PI / 2).translate(0, h, 0), color]);
  };
  // Seat a recessed fastener on every main rib. On the open
  // grilles these stay level with the outer hoop.
  const fastener = (angle, r, h) => {
    for (const [size, y, color] of [[0.021, h, tires], [0.013, h + 0.001, brass]]) {
      parts.push([new THREE.CircleGeometry(size, 6).rotateX(-Math.PI / 2)
        .translate(0, y, r).rotateY(angle), color]);
    }
  };
  // The eight main ribs align with the feet of the cage. Chamfer
  // their edges down to the dark slot bed so the gaps read at eye level.
  ring(0.065, 0.249, 0.007, FRONTAGE.bronze);
  ring(0.224, rim, 0.009, tires);
  collar([[rim, 0], [rim, 0.009], [rim - 0.012, 0.023], [lip, 0.023]], slate, facets);
  const spokes = (inner, outer, count) => {
    const pitch = 2 * Math.PI / count;
    for (let i = 0; i < count; i++) {
      const main = i % (count / 8) === 0;
      const g = new THREE.PlaneGeometry(1, 1, main ? 3 : 1).rotateX(-Math.PI / 2);
      const p = g.attributes.position;
      for (let j = 0; j < p.count; j++) {
        const r = p.getZ(j) > 0 ? outer : inner;
        const edge = main && Math.abs(p.getX(j)) > 0.4;
        const half = pitch * r * (main ? 0.37 : 0.27);
        const width = main && !edge ? half - 0.006 : half;
        p.setXYZ(j, Math.sign(p.getX(j)) * width, edge ? 0.009 : main ? 0.026 : 0.022, r);
      }
      g.computeVertexNormals();
      parts.push([g.rotateY(i * pitch), main ? windows[1] : windows[2]]);
    }
  };
  // Seat both castings in eight radial stone cuts. A recessed
  // backing closes the saw joints and the reveal beside the iron.
  if (rim < radius) {
    ring(rim - 0.01, radius - 0.006, 0.006, FRONTAGE.recess);
    collar([[radius, 0], [radius - 0.009, 0.017], [radius - 0.016, 0.021]], FRONTAGE.cornice, facets);
    for (let i = 0; i < 8; i++) {
      const angle = i * Math.PI / 4;
      // Follow the chord of the lip at both ends of the joint.
      const stone = new THREE.RingGeometry(rim + 0.009, radius - 0.016, facets / 8, 1,
        angle + 0.009, Math.PI / 4 - 0.018);
      parts.push([stone.rotateX(-Math.PI / 2).translate(0, 0.021, 0),
        i % 2 ? FRONTAGE.cornice : FRONTAGE.precast]);
      if (upright) parts.push([new THREE.CircleGeometry(0.013, 6).rotateX(-Math.PI / 2)
        .translate(0, 0.025, rim - 0.031).rotateY(angle), brass]);
    }
  }
  if (!upright) {
    // Keep the outer stone within the original grille footprint.
    // Bind the shorter spokes with a bevelled hoop and recess the
    // eight locks halfway between the joints in the surround.
    spokes(0.249, lip, 32);
    collar([[0.268, 0.01], [0.263, 0.026], [0.235, 0.026], [0.224, 0.007]], slate, facets);
    ring(0.237, 0.248, 0.027, brass);
    collar([[0.347, 0.01], [0.341, 0.028], [0.296, 0.028], [0.29, 0.01]], windows[1], facets);
    ring(0.365, 0.374, 0.024, windows[1]);
    for (let i = 0; i < 8; i++) fastener((i + 0.5) * Math.PI / 4, 0.318, 0.029);
    return casting(parts);
  }
  if (compact) {
    spokes(0.3, lip, 24);
    const braces = [shoeBrace(-1), shoeBrace(1)];
    for (let i = 0; i < 8; i++) {
      for (const brace of braces) parts.push([brace.clone().rotateY(i * Math.PI / 4), windows[2]]);
    }
  } else {
    const ribs = [-1, 0, 1].map(side => grateRib(side));
    const leaves = [-1, 1].map(side => grateRib(side, true));
    for (let i = 0; i < 8; i++) {
      const angle = i * Math.PI / 4;
      for (const [j, rib] of ribs.entries()) {
        parts.push([rib.clone().rotateY(angle), j === 1 ? windows[1] : windows[3]]);
      }
      for (const leaf of leaves) parts.push([leaf.clone().rotateY(angle + Math.PI / 8), windows[2]]);
      fastener(angle, 0.5, 0.031);
    }
    collar([[0.518, 0.009], [0.512, 0.03], [0.488, 0.03], [0.482, 0.009]], slate, facets);
    spokes(0.513, lip, 48);
    ring(rim - 0.034, rim - 0.024, 0.024, windows[1]);
  }
  collar([[0.304, 0.01], [0.29, 0.073], [0.237, 0.073], [0.225, 0.008]], slate);
  // Roll the top lip of the shoe ring. Catch the light on its
  // exposed shoulders between the eight square staves.
  collar([[0.278, 0.072], [0.273, 0.082], [0.257, 0.082], [0.251, 0.072]], brass, facets);
  // Eight cast uprights turn in below a row of arched openings.
  // Each shoe, bowed stave and moulding fits the 32 cm trunk radius.
  const arch = new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(-0.106, 0.69, 0.253), new THREE.Vector3(0, 1.02, 0.266),
    new THREE.Vector3(0.106, 0.69, 0.253)), 4, 0.016, 3);
  // Turn the bottom of each opening up from the shoe, leaving a
  // long open slot between the upper and lower arches.
  const bow = new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(-0.101, 0.435, 0.247), new THREE.Vector3(0, 0.09, 0.258),
    new THREE.Vector3(0.101, 0.435, 0.247)), 4, 0.013, 3);
  for (let i = 0; i < 8; i++) {
    const angle = i * Math.PI / 4;
    // A square section swept between the two collars. Both ends
    // are buried in the casting, so only the sides are needed.
    const stave = new THREE.CylinderGeometry(0.026, 0.026, 1, 4, 3, true).rotateY(Math.PI / 4);
    const p = stave.attributes.position;
    for (let j = 0; j < p.count; j++) {
      const k = Math.round((p.getY(j) + 0.5) * 3);
      p.setY(j, [0.07, 0.23, 0.69, 1.02][k]);
      p.setZ(j, p.getZ(j) + [0.279, 0.256, 0.274, 0.294][k]);
    }
    stave.computeVertexNormals();
    if (compact) {
      // A short gusset transfers the load into the wide spoke.
      // Tuck the octagonal pad and its bolt inside the outer lip.
      const pad = new THREE.CylinderGeometry(0.042, 0.051, 0.027, 8)
        .scale(0.81, 1, 1).translate(0, 0.0345, compactFoot);
      parts.push([pad.rotateY(angle), windows[1]]);
      const rib = new THREE.CylinderGeometry(0.022, 0.042, 0.116, 4, 1, true)
        .rotateY(Math.PI / 4);
      const pos = rib.attributes.position;
      for (let k = 0; k < pos.count; k++) {
        const t = pos.getY(k) / 0.116 + 0.5;
        pos.setZ(k, pos.getZ(k) + 0.297 - 0.03 * t);
      }
      rib.computeVertexNormals();
      parts.push([rib.translate(0, 0.105, 0).rotateY(angle), slate]);
      fastener(angle, 0.338, 0.049);
    } else {
      const pad = new THREE.CylinderGeometry(0.058, 0.068, 0.03, 6)
        .scale(0.81, 1, 1.12).translate(0, 0.039, 0.312);
      parts.push([pad.rotateY(angle), windows[2]]);
      fastener(angle, 0.348, 0.055);
    }
    parts.push([new THREE.CylinderGeometry(0.028, 0.055, 0.16, 4, 1, true)
      .rotateY(Math.PI / 4).translate(0, 0.132, 0.271).rotateY(angle), windows[1]]);
    parts.push([stave.rotateY(angle), slate]);
    // Tapered sockets fasten the upper hoop to each stave. Leave
    // the clear opening above the arch and bury the rivet shanks.
    parts.push([new THREE.CylinderGeometry(0.046, 0.026, 0.085, 4, 1, true)
      .rotateY(Math.PI / 4).translate(0, 0.933, 0.284).rotateY(angle), windows[1]]);
    parts.push([new THREE.CylinderGeometry(0.016, 0.023, 0.019, 6)
      .rotateX(Math.PI / 2).translate(0, 0.938, 0.309).rotateY(angle), brass]);
    parts.push([bow.clone().rotateY(angle + Math.PI / 8), windows[2]]);
    parts.push([arch.clone().rotateY(angle + Math.PI / 8), windows[2]]);
    parts.push([new THREE.OctahedronGeometry(0.041).scale(1, 1.88, 0.74)
      .translate(0, 0.688, 0.285).rotateY(angle), brass]);
  }
  for (const [y, r] of [[0.205, 0.284], [0.845, 0.308]]) {
    collar([[r - 0.048, y], [r + 0.009, y], [r + 0.009, y + 0.016],
      [r, y + 0.024]], windows[1], 12);
    collar([[r, y + 0.024], [r, y + 0.052], [r - 0.048, y + 0.052],
      [r - 0.048, y]], slate, 12);
  }
  collar([[0.301, 0.897], [0.307, 0.919], [0.28, 0.919]], brass);
  collar([[0.266, 0.965], [0.308, 0.965], [0.319, 1.023]], slate);
  collar([[0.319, 1.023], [0.309, 1.054], [0.27, 1.054]], brass);
  collar([[0.27, 1.054], [0.266, 0.965]], slate);
  return casting(parts);
}

// A fluted casting on the street-facing side of each stave. The rib
// flares out of the lower hoop and meets the existing diamond boss.
// Leave the openings between the eight staves clear.
function guardFlutes() {
  const parts = [];
  const profile = [
    // height, radius, half-width, ridge depth
    [0.249, 0.275, 0.035, 0.01], [0.285, 0.275, 0.044, 0.024],
    [0.33, 0.277, 0.024, 0.019], [0.49, 0.28, 0.014, 0.012],
    [0.59, 0.283, 0.028, 0.018], [0.626, 0.285, 0.038, 0.022],
    [0.681, 0.287, 0.012, 0.014],
  ];
  const rib = new THREE.CylinderGeometry(1, 1, 1, 4, profile.length - 1, true);
  const p = rib.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const [y, r, w, d] = profile[Math.round((p.getY(i) + 0.5) * (profile.length - 1))];
    p.setXYZ(i, p.getX(i) * w, y, r + p.getZ(i) * d);
  }
  const folded = rib.toNonIndexed();
  folded.computeVertexNormals();
  const bead = new THREE.CylinderGeometry(0.036, 0.031, 0.022, 8, 1, true)
    .scale(1, 1, 0.74).translate(0, 0.31, 0.276);
  const brass = lampBrass().color;
  for (let i = 0; i < 8; i++) {
    const angle = i * Math.PI / 4;
    parts.push([folded.clone().rotateY(angle), windows[1]]);
    parts.push([bead.clone().rotateY(angle), brass]);
  }
  return casting(parts);
}

// Both avenues use the three-panel casting with rolled edges,
// inset fasteners and truncated domes.
function tactilePlate() {
  const studs = new THREE.CylinderGeometry(0.011, 0.021, 0.008, 6, 1, true);
  const profile = [[studs, FRONTAGE.masonry[1]]];
  // Close only the exposed top with four triangles.
  const cap = new THREE.CircleGeometry(0.011, 6, Math.PI / 2).rotateX(-Math.PI / 2);
  cap.setIndex([1, 2, 3, 1, 3, 4, 1, 4, 5, 1, 5, 6]);
  profile.push([cap.translate(0, 0.004, 0), FRONTAGE.masonry[3]]);
  const parts = [[box(2.04, 0.009, 0.62, 0, 0.0045, 0), FRONTAGE.bronze]];
  for (let i = -1; i <= 1; i++) {
    const centre = i * 0.677;
    parts.push([top(0.667, 0.602, 0.011).translate(centre, 0, 0), FRONTAGE.awnings[3]]);
    for (const s of [-1, 1]) {
      parts.push([box(0.644, 0.005, 0.012, centre, 0.012, s * 0.287), FRONTAGE.masonry[1]]);
      parts.push([box(0.012, 0.005, 0.557, centre + s * 0.319, 0.012, 0), FRONTAGE.masonry[1]]);
      for (const k of [-1, 1]) {
        const x = centre + s * 0.289, z = k * 0.251;
        parts.push([new THREE.CylinderGeometry(0.025, 0.028, 0.004, 10).translate(x, 0.012, z), FRONTAGE.bronze]);
        parts.push([new THREE.CylinderGeometry(0.016, 0.018, 0.004, 6).translate(x, 0.016, z), silver]);
      }
    }
    for (let j = -4; j <= 4; j++) for (let k = 0; k < 8; k++) {
      if (Math.abs(j) === 4 && (k === 0 || k === 7)) continue;
      for (const [piece, tint] of profile) {
        parts.push([piece.clone().translate(centre + j * 0.071, 0.015, (k - 3.5) * 0.071), tint]);
      }
    }
  }
  return casting(parts, { keepIndex: true });
}

// Unit length, with the two long edges eased and a narrow joint between
// adjacent castings. Nothing projects onto the 2.4 m walking strip.
function kerb(ramp = false) {
  const section = [[-0.106, 0], [0.106, 0], [0.106, 0.054], [0.085, 0.075], [-0.085, 0.075], [-0.106, 0.054]];
  const profile = new THREE.Shape(section.map(([z, y]) => new THREE.Vector2(z, y)));
  const unit = new THREE.ExtrudeGeometry(profile, { depth: 1, steps: ramp ? 2 : 1, bevelEnabled: false })
    .translate(0, 0, -0.5).rotateY(-Math.PI / 2);
  if (ramp) {
    // The left half of the end stone slopes down to the landing.
    // Rotate the same unit half a turn at the other end of the run.
    const p = unit.attributes.position;
    for (let i = 0; i < p.count; i++) {
      if (p.getX(i) < -0.49) p.setY(i, 0);
    }
    unit.computeVertexNormals();
  }
  return unit;
}

// Clipped corners shared by the sill and its contact shadow.
function sill(w, d, cut) {
  return [[-w + cut, -d], [w - cut, -d], [w, -d + cut], [w, d - cut],
    [w - cut, d], [-w + cut, d], [-w, d - cut], [-w, -d + cut]];
}

// Flush two-leaf utility covers on St Paul's. A continuous dark seat
// shows between the bevelled frame and the two ribbed iron panels.
function accessCover() {
  const parts = [];
  const outline = (w, d, cut) => new THREE.Shape(sill(w, d, cut).map(([u, v]) => new THREE.Vector2(u, v)));
  const cast = (shape, x, height, tone) => {
    const piece = new THREE.ExtrudeGeometry(shape, { depth: height - 0.003,
      bevelThickness: 0.0015, bevelSize: 0.004, bevelSegments: 1 });
    parts.push([piece.rotateX(-Math.PI / 2).translate(x, 0.0015, 0), tone]);
  };
  parts.push([new THREE.ShapeGeometry(outline(0.43, 0.255, 0.046)).rotateX(-Math.PI / 2).translate(0, 0.002, 0), tires]);
  const frame = outline(0.416, 0.241, 0.039);
  frame.holes.push(outline(0.394, 0.219, 0.033));
  cast(frame, 0, 0.008, windows[0]);
  for (const s of [-1, 1]) {
    const x = s * 0.197;
    cast(outline(0.184, 0.207, 0.024), x, 0.006, slate);
    for (let i = -4; i <= 4; i++) {
      const rib = box(0.236, 0.003, 0.018, 0, 0.0075, 0).rotateY(s * 0.16);
      parts.push([rib.translate(x + s * 0.033, 0, i * 0.038), windows[0]]);
    }
    parts.push([top(0.045, 0.124, 0.008).translate(s * 0.065, 0, 0), tires]);
    parts.push([top(0.015, 0.096, 0.009).translate(s * 0.055, 0, 0), silver]);
    for (const t of [-1, 1]) {
      const pin = new THREE.CircleGeometry(0.012, 8).rotateX(-Math.PI / 2);
      parts.push([pin.translate(s * 0.329, 0.01, t * 0.177), silver]);
    }
  }
  return casting(parts);
}

export function buildSidewalkDetails({ runs, wells, narrow, flush, wellBorders, plates }, crossings, shadows, boulevard, granby) {
  const group = new THREE.Group();
  group.name = 'Downtown sidewalk fittings';
  group.position.y = STREET;
  const stones = [], ramps = [], valves = [], covers = [], drains = [];
  function lids(walk, framed) {
    lidSites(walk, framed, (x, z, turn, wide) => {
      if (wide) {
        covers.push([x, z, turn]);
        shadows.patch(x, STREET, z, turn, [[sill(0.421, 0.246, 0.04), 0.69],
          [sill(0.449, 0.274, 0.055), 0.24], [sill(0.495, 0.32, 0.08), 0]], 0.001);
      } else {
        valves.push([x, z, turn]);
        shadows.disc(x, STREET, z, 0.19, 0.047, 0.48, 24, 0.001);
      }
    });
  }
  lids(boulevard, true);
  lids(granby, false);
  // One small drain in the curb-side stone of each Saint Pauls header.
  const grates = [];
  for (const { at, length, half, side, turn } of boulevard.runs) {
    const n = bayCount(length), step = length / n;
    for (let i = 1; i < n; i++) {
      if (!header(i, n)) continue;
      const [x, z] = at(i * step + 0.18, side * (half * (1 - 2 * BORDER) - 0.18));
      grates.push([x, z, turn]);
      const edge = r => sill(r, r, 0.012);
      shadows.patch(x, STREET, z, turn, [[edge(0.129), 0.64], [edge(0.14), 0.27], [edge(0.163), 0]], 0.001);
    }
  }
  for (const run of runs) {
    const { at, side, half, turn, kerbs } = run;
    valveSites(run, (t, d) => {
      const [x, z] = at(t, d);
      valves.push([x, z, turn]);
      shadows.disc(x, STREET, z, 0.193, 0.048, 0.61, 32, 0.001);
      const rim = s => sill(valveHalf + s, valveHalf + s, 0.006 + Math.max(0, s));
      shadows.patch(x, STREET, z, turn, [[rim(-0.02), 0], [rim(0), 0.36], [rim(0.038), 0]], 0.001);
    });
    for (const [a, b] of kerbs) {
      const n = kerbCount(b - a), step = (b - a) / n;
      const offset = side * (half + 0.12);
      for (let i = 0; i < n; i++) {
        const end = i === n - 1;
        const sites = i === 0 || end ? ramps : stones;
        sites.push([...at(a + (i + 0.5) * step, offset), end ? turn + Math.PI : turn, step - 0.019]);
      }
      const [x, z] = at((a + b) / 2, offset);
      // Keep the contact core at the foot of the kerb. Its short
      // falloff reaches just into the first row of brick.
      const extent = (b - a) / 2;
      shadows.patch(x, STREET, z, turn, [[sill(extent, 0.106, 0.016), 0.69],
        [sill(extent + 0.036, 0.142, 0.034), 0.27], [sill(extent + 0.15, 0.256, 0.09), 0]], 0.001);
    }
    inletSites(run, (x, z, yaw, pitch) => {
      drains.push([x, z, yaw]);
      shadows.patch(x, STREET, z, yaw, [[sill(0.45, 0.213, 0.01), 0.78],
        [sill(0.48, 0.243, 0.025), 0.26], [sill(0.54, 0.303, 0.06), 0]], 0.001);
      shadows.patch(x, STREET, z, yaw, [[sill(pitch / 2 - 0.02, 0.304, 0.012), 0],
        [sill(pitch / 2, 0.324, 0.018), 0.45], [sill(pitch / 2 + 0.08, 0.404, 0.06), 0]], 0.001);
    });
  }
  // The crossing and boulevard inlets already have contact shade around their stone seats.
  drains.push(...crossings.drains, ...boulevard.drains);
  const thresholds = [...plates, ...granby.plates];
  for (const [x, z, turn] of thresholds) {
    shadows.patch(x, STREET, z, turn, [[sill(1.34, 0.45, 0.12), 0], [sill(1.38, 0.49, 0.13), 0.38],
      [sill(1.42, 0.53, 0.15), 0.13], [sill(1.51, 0.62, 0.2), 0]], 0.001);
  }
  // Fade outwards from the rebate below the metal. A pad floating
  // above the plate would shade the tops of all the raised domes.
  const panels = [...thresholds, ...crossings.plates];
  for (const [x, z, turn] of panels) {
    shadows.patch(x, STREET, z, turn, [[sill(1.02, 0.31, 0.007), 0],
      [sill(1.055, 0.345, 0.015), 0.52], [sill(1.086, 0.376, 0.029), 0.15],
      [sill(1.146, 0.436, 0.063), 0]], 0.001);
  }
  // Let the eight shoes cast short lobes across the adjoining ribs.
  // The contact core sits on the collar and fades over the slot bed.
  const feet = (r, toe) => Array.from({ length: 32 }, (_, i) => {
    const d = i % 4 ? r : r + toe;
    return [Math.cos(i * Math.PI / 16) * d, Math.sin(i * Math.PI / 16) * d];
  });
  // Let the brick meet the stone in a narrow shadow, fading out
  // over the header faces. Keep the centre of the grate clear.
  const joint = [[feet(fullRadius - 0.017, 0), 0], [feet(fullRadius, 0), 0.52],
    [feet(fullRadius + 0.066, 0), 0]];
  for (const [x, z, turn] of wellBorders) {
    shadows.disc(x, STREET, z, borderRadius - 0.014, 0.112, 0.48, 48, 0.002);
    shadows.patch(x, STREET, z, turn, joint, 0.015);
    const c = Math.cos(turn), s = Math.sin(turn);
    for (const { x: u, z: v, size } of pockets) {
      shadows.disc(x + c * u + s * v, STREET, z - s * u + c * v,
        size * 0.36, size * 0.86, 0.6, 8, 0.016);
    }
  }
  const rimShade = r => [[feet(r - 0.023, 0), 0], [feet(r, 0), 0.62], [feet(r + 0.053, 0), 0]];
  const reveal = rimShade(ironRadius), compactReveal = rimShade(narrowRadius), openReveal = rimShade(openRim);
  const flutes = [];
  // Follow the anchor pads with eight short, feathered
  // shadows. The high points reach the rib tops but stay below the bolts.
  const shoe = [[sill(0.041, 0.054, 0.016), 0.58], [sill(0.059, 0.076, 0.024), 0.33],
    [sill(0.086, 0.115, 0.032), 0]];
  // The wide grille drops back down between the iron shoes and
  // the binding hoop. Feather both edges of the hoop onto the ribs.
  const hoop = [[feet(0.453, 0), 0], [feet(0.482, 0), 0.51],
    [feet(0.518, 0), 0.51], [feet(0.541, 0), 0]];
  // Shade the recessed bed between the two leaves. Let the bevels
  // rise through the falloff so the iron keeps its highlight.
  const recess = (w, d) => [[0, -d], [w, -0.04], [w, 0.01], [0, d], [-w, 0.01], [-w, -0.04]];
  const leafShade = [[recess(0.024, 0.077), 0.22], [recess(0.045, 0.09), 0.56],
    [recess(0.074, 0.101), 0]];
  // The twin braces start wider than the bolt pad. Let the shade
  // spread sideways across the two short spokes but stop at the rim.
  const shortShoe = [[sill(0.031, 0.04, 0.015), 0.64], [sill(0.053, 0.048, 0.021), 0.31],
    [sill(0.089, 0.06, 0.038), 0]];
  for (const [sites, radius] of [[wells, fullRadius], [narrow, narrowRadius], [flush, flushRadius]]) {
    // Carry the shadow past the end of each bolted toe. The open
    // grilles have just the short reveal around their root ring.
    const toe = sites === wells ? 0.084 : 0.054;
    const shade = sites === flush
      ? [[feet(0.25, 0), 0], [feet(0.264, 0), 0.57], [feet(0.306, 0), 0]]
      : [[feet(0.294, toe), 0.68], [feet(0.317, toe), 0.33], [feet(0.368, toe), 0]];
    for (const [x, z, turn] of sites) {
      if (sites !== flush && Math.abs(x) < 300) flutes.push([x, z, turn]);
      if (sites === wells) shadows.patch(x, STREET, z, turn, hoop, 0.027);
      if (sites === flush) shadows.patch(x, STREET, z, turn, openReveal, 0.025);
      else {
        const compact = sites === narrow, r = compact ? compactFoot : 0.322;
        // The compact rim meets the paving directly. The full grate
        // seats on a raised stone ring, so its crease sits higher.
        shadows.patch(x, STREET, z, turn, compact ? compactReveal : reveal, compact ? 0.002 : 0.025);
        for (let i = 0; i < 8; i++) {
          const a = turn + i * Math.PI / 4;
          shadows.patch(x + r * Math.sin(a), STREET, z + r * Math.cos(a), a, compact ? shortShoe : shoe, 0.028);
          if (!compact) {
            const mid = a + Math.PI / 8;
            shadows.patch(x + 0.39 * Math.sin(mid), STREET, z + 0.39 * Math.cos(mid), mid, leafShade, 0.011);
          }
        }
      }
      shadows.patch(x, STREET, z, turn, shade, 0.03);
      // Hard contact at the iron rim, then a wider penumbra. Keep
      // both below the grate and darken only the mulch at the stem.
      shadows.disc(x, STREET, z, radius - 0.012, 0.079, 0.74, 32, 0.005);
      shadows.disc(x, STREET, z, radius, 0.34, 0.34, 20, 0.004);
      shadows.disc(x, STREET, z, 0.161, 0.106, 0.7, 16, 0.012);
    }
  }
  // CityChunks culls each plate separately, so both avenues can use
  // one draw. Cap only castings whose later tiers repeat the same indices.
  const matrix = new THREE.Matrix4(), scale = new THREE.Vector3();
  for (const [sites, geometry, material, name, lodLimit] of [
    [stones, kerb(), avenueKerb(), 'Jointed kerbs'],
    [ramps, kerb(true), avenueKerb(), 'Brambleton dropped kerbs'],
    [valves, valveCover(), walkMetal(), 'Avenue valve covers', 'far'],
    [covers, accessCover(), walkMetal(), 'Downtown access covers'],
    [drains, inlet(), walkMetal(), 'Gutter grates'],
    [wellBorders, wellBorder(), walkMetal(), 'Brambleton radial brick tree borders', 'far'],
    [wellBorders, vergePlanting(), avenueLeafTips(), 'Brambleton tree well planting', false],
    [wells, guard(fullRadius), walkMetal(), 'Tree grates and guards'],
    [narrow, guard(narrowRadius), walkMetal(), 'Compact tree guards'],
    [flutes, guardFlutes(), walkMetal(), 'Central Brambleton guard flutes', 'far'],
    [flush, guard(flushRadius, false), walkMetal(), 'Brambleton open tree grates'],
    [boulevard.racks, cycleStand(), walkMetal(), 'Saint Pauls bicycle stands'],
    [boulevard.baskets, litterBasket(), walkMetal(), 'Saint Pauls litter baskets'],
    [grates, sidewalkGrate(), walkMetal(), 'Saint Pauls sidewalk drains'],
    [granby.wells, treeGrate(), walkMetal(), 'Granby tree grates', 'far'],
    [granby.beds, planterBed(), walkMetal(), 'Granby planter cutouts'],
    [granby.posts, bollard(), walkMetal(), 'Granby bollards', 'far'],
    [panels, tactilePlate(), walkMetal(), 'Tactile crossing plates'],
    [crossings.rails, refugeRail(), walkMetal(), 'Saint Pauls refuge rails'],
  ]) {
    const mesh = new THREE.InstancedMesh(geometry, material, sites.length);
    sites.forEach(([x, z, turn, width = 1], i) => {
      matrix.makeRotationY(turn).scale(scale.set(width, 1, 1)).setPosition(x, 0, z);
      mesh.setMatrixAt(i, matrix);
    });
    mesh.name = name;
    if (lodLimit !== undefined) mesh.userData.lodLimit = lodLimit;
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
  }
  return group;
}
