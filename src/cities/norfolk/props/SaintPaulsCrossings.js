import { plan } from '../plan.js';
import { FRONTAGE } from '../materials.js';
import { STREET } from '../landmarks/Podium.js';
import { edgeFrame } from '../landmarks/Frontage.js';
import { gutter } from '../landmarks/NorfolkAcademy.js';
import { masts } from './Signals.js';
import { banks } from './WalkRuns.js';

// Stations in metres from the first mapped node, measured along each
// crossing. Kerbs in order, including both edges of the median
// on divided approaches. The narrow divider south of Wood has no waiting area.
export const saintPaulsCuts = new Map([
  [1018874680, [3.69, 14.55, 19.15, 33.37]], // Bute
  [1018874681, [11.5, 19.15]],
  [1324742399, [3.85, 14.91, 20.4, 31.27]], // Hall to Wood
  [1324742398, [5.52, 16.41, 18.5, 32.97]],
  [1324742400, [4.92, 13.51]], // Wood
  [1478676483, [4.8, 21.05]], // Charlotte
  [1477357009, [3, 13.84, 20.28, 31.13]], // Freemason
  [1477357008, [3.38, 14.24, 19.48, 33.03]],
  [1477357006, [7.43, 15.05]],
  [1324830700, [9.95, 17.49]], // East Freemason
]);

const sillFront = -0.208, sillHalf = 1.58;
const panelJoint = 0.3385, heel = 1.002, returnDepth = 0.22;
const panelJoints = inner => [-inner, -panelJoint, panelJoint, inner];

// Lay out the turn and the ladder from the same surveyed tangent.
// The south landing meets the diagonal boulevard walk at its centre.
export function olneyCrossing(road) {
  const bank = edgeFrame(road.pts[2], road.pts[3]);
  const half = road.width / 2;
  return { bank, half, landing: bank.point(1.6, -half - 2.35) };
}

// The radius is set by the distance from the west end of the ladder
// to the boulevard gutter. Keep the brick border concentric even at
// this acute corner, where offsetting a quadratic pinches the inner arc.
export function olneyReturn({ bank, half, landing }, next, width) {
  const walk = edgeFrame(landing, next);
  const [x, z] = bank.point(0, -half), [u, v] = bank.point(0, -half - 1);
  const [a, b] = walk.point(0, 1), nx = a - landing[0], nz = b - landing[1];
  const dot = (u - x) * nx + (v - z) * nz;
  const radius = ((x - landing[0]) * nx + (z - landing[1]) * nz + 1.2 + width) / (1 - dot);
  const angle = Math.atan2(v - z, u - x), sweep = Math.acos(dot);
  const cx = x + radius * (u - x), cz = z + radius * (v - z);
  return Array.from({ length: 9 }, (_, j) => {
    const t = angle - sweep * j / 8;
    return d => [cx + (d - radius) * Math.cos(t), cz + (d - radius) * Math.sin(t)];
  });
}

// Two ramps share each of the tight corners flanking the south
// boulevard crossing. Both run from the kerb towards the shared joint.
// Order them with the left edge of a facing the right edge of b.
function joinRamps(a, b, roadway, mass, shadows, clearance = 2.5) {
  if (!a || !b) return;
  const [x, z] = a.at(0, 0), [u, v] = b.at(0, 0);
  const angle = b.turn - a.turn;
  const project = turn => ((u - x) * Math.sin(turn) + (v - z) * Math.cos(turn)) / Math.sin(angle);
  a.length = project(b.turn);
  b.length = project(a.turn);
  a.endCut = 1 / Math.tan(angle / 2);
  b.endCut = -a.endCut;

  // From the end of one sill to the next, turn a fan of flush stones
  // around the mitre of the brick walks. Trim the square gutter and
  // grass beyond the curve, without extending the paint over the turn.
  const edge = sillHalf;
  const pivot = a.at(a.length + edge * a.endCut, edge);
  const left = a.at(sillFront, edge), right = b.at(sillFront, -edge);
  roadway.shape([a.at(0, edge), a.at(-clearance, edge), b.at(-clearance, -edge), b.at(0, -edge)]);
  // Use the same radial cuts for the kerb and the clay soldiers. The
  // Wood corner is much deeper than the two small turns beside it.
  const radius = Math.sqrt((a.length + edge * a.endCut - sillFront) *
    (b.length - edge * b.endCut - sillFront));
  const count = Math.round(radius * 1.62 / 0.38);
  const arc = Array.from({ length: count + 1 }, (_, i) => {
    const t = i / count;
    return pivot.map((p, k) => (1 - t * t) * (left[k] - p) + t * (2 - t) * (right[k] - p));
  });
  // Interpolate along the chords so even the narrowest brick butts
  // against the actual stone face, with no crescent of exposed bed.
  function point(i, t, r) {
    return pivot.map((p, k) => p + r / radius * (arc[i][k] * (1 - t) + arc[i + 1][k] * t));
  }
  const line = r => arc.map(([x, z]) => [pivot[0] + x * r / radius, pivot[1] + z * r / radius]);
  const bed = line(radius);
  mass.block([...bed, pivot], { top: 0.009, tone: FRONTAGE.cornice, roof: FRONTAGE.roofs[1], edges: false });
  // Flat city paint runs underneath the fan. Give the outside stones
  // a slight crown so the gutter cannot show through at walking height.
  const curb = radius - 0.31, field = curb - 0.214;
  const key = Math.min(0.42, field * 0.39);
  const courses = Math.ceil((field - key) / 1.1), step = (field - key) / courses;
  for (let i = 0; i < count; i++) {
    const length = Math.hypot(bed[i + 1][0] - bed[i][0], bed[i + 1][1] - bed[i][1]);
    function tile(l, r, outer, inner, tone, rise, gap) {
      // Convert the joint width to an angular cut at each end. Limit
      // the cut near the hub where the taper leaves a narrow toe.
      const shape = d => {
        const cut = y => Math.min((r - l) * 0.21, d * radius / (length * y));
        const end = outer - d, toe = inner + d;
        return [point(i, l + cut(end), end), point(i, r - cut(end), end),
          point(i, r - cut(toe), toe), point(i, l + cut(toe), toe)];
      };
      mass.loft(shape(0.003), shape(gap), 0.009, rise, tone, { cap: true });
    }
    tile(0, 1, radius, curb, FRONTAGE.precast, 0.023, 0.012);
    const bricks = Math.max(1, Math.round(length * (curb - 0.107) / (radius * 0.125)));
    for (let j = 0; j < bricks; j++) {
      tile(j / bricks, (j + 1) / bricks, curb, field, FRONTAGE.masonry[(i + j) % 3], 0.017, 0.007);
    }
    for (let j = 0; j < courses; j++) {
      const tone = (i + j) % 3 ? FRONTAGE.roofs[2] : FRONTAGE.masonry[4];
      tile(0, 1, field - j * step, field - (j + 1) * step, tone, 0.018, 0.009);
    }
  }
  const hub = r => [...line(r), pivot];
  mass.loft(hub(key - 0.003), hub(key - 0.011), 0.009, 0.018, FRONTAGE.precast, { cap: true });

  // Follow the cut edge on the asphalt and the joint behind the
  // kerb. Keep the contact shade below the stone caps on both sides.
  for (const [r, lift, fade] of [[radius, 0.001, 0.078], [curb, 0.018, 0.046]]) {
    const seam = d => [...line(r + d), ...line(r - d).reverse()];
    shadows.patch(0, STREET, 0, 0, [[seam(0.004), 0], [seam(0.01), 0.55],
      [seam(fade * 0.48), 0.17], [seam(fade), 0]], lift);
  }
}

// Terminate both rails at the outer faces of the first and last
// bars. Vary the pitch a little to make up the exact lane width.
export function paintLadder(roadway, bars, at, width, a, b, inset = 0) {
  const span = (l, r, side = 0) => [at(l, side), at(r, side)];
  // Cut back the skew gutter at the sill so no pale triangles
  // show through the first rung or between the bars at the last.
  roadway.ribbon(span(a, b), width + 0.16, false);
  const left = a + 0.28, right = b - 0.28, bar = 0.54;
  const rail = inset ? 0.16 : 0.13;
  const intervals = Math.max(1, Math.round((right - left - bar) / 1.18));
  for (let i = 0; i <= intervals; i++) {
    const t = left + bar / 2 + (right - left - bar) * i / intervals;
    if (!inset) {
      bars.ribbon([at(t, -width / 2), at(t, width / 2)], bar, false);
      continue;
    }
    // A narrow asphalt reveal separates the rails from the clipped
    // paint ends. Keep the first and last bars square to the sills.
    const u = t - bar / 2, v = t + bar / 2, h = width / 2 - rail - inset;
    const cut = 0.045;
    bars.shape([at(u, -h + cut), at(u + cut, -h), at(v - cut, -h), at(v, -h + cut),
      at(v, h - cut), at(v - cut, h), at(u + cut, h), at(u, h - cut)]);
  }
  for (const s of [-1, 1]) {
    bars.ribbon(span(left, right, s * (width - rail) / 2), rail, false);
  }
}

// Follow the cut faces all the way around the stone, including
// the angled ends. Keep the shade below even the flush caps.
function stoneShade(shadows, outline, fade, strength) {
  shadows.patch(0, STREET, 0, 0, [[outline(0.003), strength],
    [outline(-fade * 0.27), strength * 0.36], [outline(-fade), 0]], 0.001);
}

// Carry both clay borders into the mitre between adjacent ramps.
// Spread the skew over the run so no soldier crosses the next joint.
function apronEdging(mass, shadows, { at, half, length, endCut = 0 }, island = false) {
  for (const side of [-1, 1]) {
    const start = side * endCut < 0 ? 0.75 : 1.23;
    const outerEdge = endCut ? sillHalf : half;
    const innerEdge = 0.75 * half;
    const middle = (outerEdge + innerEdge) / 2;
    const end = endCut ? length + side * middle * endCut : length - (island ? start : returnDepth);
    // At the tightest turn the short face takes just one tapered key.
    const short = end - start - Math.abs(endCut) * (outerEdge - middle);
    if (short < 0.025) continue;
    const count = short < 0.24 ? 1 : Math.round((end - start) / 0.15);
    const pitch = (end - start) / count;
    const place = (t, offset) => at(t + (t - start) / (end - start) *
      side * (offset - middle) * endCut, side * offset);
    const strip = (a, b, d) => {
      const inner = innerEdge + d, outer = outerEdge - d;
      const ring = [place(a + d, inner), place(b - d, inner), place(b - d, outer), place(a + d, outer)];
      return side > 0 ? ring.reverse() : ring;
    };
    const bed = d => strip(start, end, d);
    mass.block(bed(0), { top: 0.003, tone: FRONTAGE.slate, roof: FRONTAGE.roofs[1], edges: false });
    stoneShade(shadows, bed, Math.min(0.043, short * 0.42), 0.38);
    for (let j = 0; j < count; j++) {
      const key = j === 0 || j === count - 1;
      const tone = key ? FRONTAGE.precast : FRONTAGE.masonry[(j + count) % 3];
      const block = d => strip(start + j * pitch, start + (j + 1) * pitch, d);
      mass.loft(block(0.004), block(0.009), 0.003, 0.007, tone, { cap: true });
    }
  }
}

function pavingBand(mass, shadows, at, start, end, half, top = 0.007) {
  // The apron frame measures offsets to the left. Wind the four
  // corners from the left edge to keep the top and shade facing up.
  const strip = (a, b, right, left) => d => [
    at(a + d, left - d), at(b - d, left - d),
    at(b - d, right + d), at(a + d, right + d),
  ];
  const bed = strip(start, end, -half, half);
  mass.block(bed(0), { top: 0.003, tone: FRONTAGE.recess, roof: FRONTAGE.roofs[1], edges: false });
  stoneShade(shadows, bed, 0.042, 0.43);
  const set = (a, b, right, left, tone) => {
    const tile = strip(a, b, right, left);
    mass.loft(tile(0.003), tile(0.008), 0.003, top, tone, { cap: true });
  };
  return { set, strip };
}

// Carry the plate seams back to the sidewalk. Paired ramps meet
// directly on their mitre, with no cross course on the short side.
function rampWalk(mass, shadows, run) {
  apronEdging(mass, shadows, run);
  const { at, length, half, endCut } = run;
  const inner = half * 0.75, joints = panelJoints(inner);
  const end = endCut ? length : length - returnDepth;
  run.crossingFlags = { heel, joints, spans: [[0, heel], [heel, end]] };
  if (endCut) return;

  // Turn the side borders across the walk on two granite keys.
  // Fit whole soldiers between the three files of broomed flags.
  const { set } = pavingBand(mass, shadows, at, end, length, half);
  set(end, length, -half, -inner, FRONTAGE.precast);
  set(end, length, inner, half, FRONTAGE.precast);
  for (let i = 1; i < joints.length; i++) {
    const start = joints[i - 1], width = joints[i] - start;
    const count = Math.round(width / 0.14), pitch = width / count;
    for (let j = 0; j < count; j++) {
      const tone = FRONTAGE.masonry[(i + j) % 3];
      set(end, length, start + j * pitch, start + (j + 1) * pitch, tone);
    }
  }
}

// Turn the clay across the middle of the refuge in pairs, with a
// cut stone on either side lining up with each warning panel. Use
// the same joints to set out the broom-finished flags on both sides.
function refugeWalk(mass, shadows, run) {
  const { at, half, length } = run;
  const inner = half * 0.75, mid = length / 2;
  const columns = Math.round(inner * 2 / 0.2);
  const pitch = inner * 2 / columns;
  const start = mid - pitch - 0.08, end = mid + pitch + 0.08;
  const joints = panelJoints(inner);
  run.crossingFlags = { heel, joints,
    spans: [[0, heel], [heel, start], [end, length - heel], [length - heel, length]] };

  // Keep the inset field visible above the depth bias of the street
  // batch at shallow viewing angles, still below the tactile studs.
  const top = 0.013;
  const { set, strip } = pavingBand(mass, shadows, at, start, end, inner, top);
  for (let i = 1; i < joints.length; i++) {
    set(start, mid - pitch, joints[i - 1], joints[i], FRONTAGE.precast);
    set(mid + pitch, end, joints[i - 1], joints[i], FRONTAGE.precast);
  }
  for (let i = 0; i < columns; i++) {
    const x = i * pitch - inner;
    for (let row = 0; row < 2; row++) {
      const t = mid + (row - 1) * pitch;
      const along = (i + row) % 2;
      for (let j = 0; j < 2; j++) {
        const a = t + (along ? 0 : j * pitch / 2);
        const d = x + (along ? j * pitch / 2 : 0);
        set(a, a + (along ? pitch : pitch / 2), d, d + (along ? pitch / 2 : pitch),
          FRONTAGE.masonry[(i + row * 2 + j) % 3]);
      }
    }
  }

  // The raised kerb casts across the tops of the edge bricks.
  // Stop the fade at the two flush cheeks beside the plate.
  for (const side of [-1, 1]) {
    const edge = side * (half + 0.05);
    const shade = d => strip(1.23 - d, length - 1.23 + d, edge - d, edge + d)(0);
    shadows.patch(0, STREET, 0, 0, [[shade(0.012), 0.56], [shade(0.078), 0.24],
      [shade(0.18), 0]], top + 0.001);
  }
}

// The rail casting and its mounting positions use the same flag height and span.
export const railFoot = 0.9, flagTop = 0.089;

function railSite({ rails, colliders }, shadows, point, fill) {
  // Centre each shoe on a whole flag. Cap the spread on the wide
  // Freemason island where the fan has an extra pair of radial cuts.
  const foot = Math.min(0.99, fill * 0.56), scale = foot / railFoot;
  const axis = t => point(t, 0.31);
  const [x, z] = axis(0), [u, v] = axis(foot);
  const turn = Math.atan2(z - v, u - x);
  rails.push([x, z, turn, scale]);
  // Keep the shade on the fan, below the flange and off the curb face.
  const strip = d => [[-foot, -d], [foot, -d], [foot, d], [-foot, d]];
  shadows.patch(x, STREET, z, turn, [[strip(0.03), 0.24], [strip(0.095), 0.09],
    [strip(0.22), 0]], flagTop + 0.001);
  for (const side of [-1, 1]) {
    const [a, b] = axis(side * foot);
    const shoe = r => Array.from({ length: 16 }, (_, i) => {
      const angle = i * Math.PI / 8;
      return [r * scale * Math.cos(angle), r * Math.sin(angle)];
    });
    shadows.patch(a, STREET, b, turn, [[shoe(0.108), 0.8], [shoe(0.134), 0.38],
      [shoe(0.2), 0]], flagTop + 0.002);
  }
  // Split the diagonal rail so the collision boxes stay behind the
  // kerb and a walker can use the full painted width of the crossing.
  const step = foot / 2;
  for (let i = -2; i < 2; i++) {
    const [a, b] = axis(i * step), [c, d] = axis((i + 1) * step);
    colliders.push({ name: 'railing', minX: Math.min(a, c) - 0.06, maxX: Math.max(a, c) + 0.06,
      minZ: Math.min(b, d) - 0.06, maxZ: Math.max(b, d) + 0.06 });
  }
}

// Wrap the back of each refuge kerb in a shallow half ellipse. Its
// width follows the median, while the projection along traffic stays
// short on both the paved dividers and the open Freemason junction.
function refugeEnd(mass, shadows, at, start, end, edge, side, fittings) {
  const { cornice, precast, lintel, masonry, roofs } = FRONTAGE;
  const mid = (start + end) / 2, radius = (end - start) / 2 - 0.18;
  const depth = 1.38;
  const point = (x, d) => at(mid + side * x, side * (edge + 0.18 + d));
  const arc = (t, inset) => point((radius - inset) * Math.cos(t * Math.PI),
    (depth - inset) * Math.sin(t * Math.PI));
  const count = 2 * Math.round(Math.PI * (radius + depth) / (4 * 0.46));
  const bed = d => Array.from({ length: count + 1 }, (_, i) => arc(i / count, d));
  mass.block(bed(0), { top: 0.076, tone: cornice, roof: roofs[1], edges: false });
  stoneShade(shadows, bed, 0.2, 0.73);
  // Fan the paving back from pairs of kerbstones to the straight
  // inside edge. End the two outer wedges on the chord itself.
  const fill = radius - 0.49;
  for (let i = 0; i < count; i += 2) {
    const flag = d => {
      const foot = (j, shift) => point(0.74 * fill * Math.cos(j * Math.PI / count) + shift, 0.012 + d);
      const gap = d / (Math.PI * (depth - 0.49));
      const ring = [arc(i / count + gap, 0.49 + d), arc((i + 1) / count, 0.49 + d),
        arc((i + 2) / count - gap, 0.49 + d)];
      if (i + 2 < count) ring.push(foot(i + 2, d));
      if (i > 0) ring.push(foot(i, -d));
      return ring;
    };
    mass.loft(flag(0.004), flag(0.013), 0.076, flagTop, i % 4 ? roofs[2] : precast, { cap: true });
  }
  // A tight shadow sits at the joint behind the raised straight kerb.
  const seam = d => [point(-fill, 0), point(fill, 0), point(fill, d), point(-fill, d)];
  shadows.patch(0, STREET, 0, 0, [[seam(0.013), 0.58], [seam(0.042), 0.18], [seam(0.095), 0]], 0.09);

  // Fit three clay soldiers to each granite block. Use chords of the
  // same polygon so the brick heads never cut into the bevelled kerb.
  for (let i = 0; i < count; i++) {
    const along = (t, d) => {
      const a = arc(i / count, d), b = arc((i + 1) / count, d);
      return a.map((v, j) => v + (b[j] - v) * t);
    };
    const unit = (l, r, outer, inner) => [along(l, outer), along(r, outer), along(r, inner), along(l, inner)];
    // Return a shallow drainage channel around the outside of the
    // island. Each pour uses the kerb joint above it. Keep the lip
    // inside the ends of the straight blocks and clear of the ladder.
    mass.loft(unit(0, 1, -0.174, 0), unit(0.012, 0.988, -0.166, 0),
      0, 0.012, roofs[1], { cap: true });
    mass.loft(unit(0.012, 0.988, -0.118, 0), unit(0.026, 0.974, -0.026, 0),
      0.012, 0.043, cornice, { cap: true });
    const shade = d => unit(0, 1, -d, 0.006);
    shadows.patch(0, STREET, 0, 0, [[shade(0.052), 0.51], [shade(0.13), 0.22],
      [shade(0.218), 0]], 0.013);
    mass.loft(unit(0.01, 0.99, 0, 0.28), unit(0.04, 0.96, 0.023, 0.266),
      0.076, 0.106, i % 3 ? lintel : precast, { cap: true });
    for (let k = 0; k < 3; k++) {
      const brick = unit((k + 0.043) / 3, (k + 0.957) / 3, 0.29, 0.484);
      const tone = masonry[(i + k * 2) % 3];
      mass.block(brick, { base: 0.076, top: 0.088, tone, roof: tone, edges: false });
    }
  }
  // A split cast-iron collar seats the marker across the panel joint.
  // Keep the flange inside the shortest radius, clear of the brick.
  const [x, z] = point(0, 0.47);
  const polar = (a, r) => point(r * Math.cos(a), 0.47 + r * Math.sin(a));
  const ring = r => Array.from({ length: 24 }, (_, i) => polar(i * Math.PI / 12, r));
  mass.loft(ring(0.323), ring(0.31), 0.076, 0.096, FRONTAGE.recess, { cap: true });
  for (let i = 0; i < 12; i++) {
    const flange = d => {
      const a = i * Math.PI / 6, b = a + Math.PI / 6;
      const gap = (i % 6 ? 0.016 : 0.037) + d;
      return [polar(a + gap, 0.302 - d), polar(a + Math.PI / 12, 0.302 - d),
        polar(b - 0.016 - d, 0.302 - d), polar(b - 0.016 - d, 0.217 + d), polar(a + gap, 0.217 + d)];
    };
    mass.loft(flange(0), flange(0.006), 0.096, 0.104, FRONTAGE.windows[1], { cap: true });
  }
  shadows.disc(x, STREET, z, 0.312, 0.114, 0.62, 24, 0.091);
  flexMarker(mass, shadows, x, z, 0.096);
  railSite(fittings, shadows, point, fill);
}

// Paired amber inserts on each end block face the approaching lanes.
// The chamfered housing stays on the kerb, outside the walking line.
function kerbReflector(mass, shadows, at, station, side, edge) {
  const plate = (x, z, cut, centre = 0) => [
    [-x + cut, -z], [x - cut, -z], [x, -z + cut], [x, z - cut],
    [x - cut, z], [-x + cut, z], [-x, z - cut], [-x, -z + cut],
  ].map(([u, v]) => at(station + u, side * edge + centre + v));
  const shoe = plate(0.084, 0.126, 0.029);
  mass.loft(shoe, plate(0.068, 0.11, 0.021), 0.106, 0.122, FRONTAGE.slate, { cap: true });
  for (const offset of [-0.049, 0.049]) {
    mass.loft(plate(0.052, 0.043, 0.013, offset), plate(0.042, 0.036, 0.008, offset),
      0.122, 0.136, FRONTAGE.theatreBlock, { cap: true });
  }
  shadows.patch(0, STREET, 0, 0, [[shoe, 0.67], [plate(0.114, 0.15, 0.042), 0]], 0.107);
}

// Flexible guide post on the island, well behind the cut-through.
// The broad mounting flange and twin reflective sleeves share the
// vertex-colour batch with the stone, including the recessed foot.
function flexMarker(mass, shadows, x, z, base) {
  const { tires, slate, theatreBlock, lintel, silver } = FRONTAGE;
  const ring = (r, cx = x, cz = z, n = 12) => Array.from({ length: n }, (_, i) => {
    const a = 2 * Math.PI * i / n;
    return [cx + r * Math.cos(a), cz + r * Math.sin(a)];
  });
  let y = base, lower = ring(0.202);
  for (const [height, radius, tone, cap = false] of [
    [0.032, 0.202, tires], [0.046, 0.185, slate], [0.069, 0.118, slate],
    [0.118, 0.094, tires], [0.15, 0.082, slate], [0.48, 0.07, slate],
    [0.565, 0.07, theatreBlock], [0.603, 0.07, slate], [0.688, 0.07, lintel],
    [0.742, 0.07, slate], [0.759, 0.055, tires, true],
  ]) {
    const upper = ring(radius);
    mass.loft(lower, upper, y, base + height, tone, { cap });
    lower = upper;
    y = base + height;
  }
  for (let i = 0; i < 4; i++) {
    const bolt = ring(0.017, x + 0.15 * Math.cos(i * Math.PI / 2), z + 0.15 * Math.sin(i * Math.PI / 2), 6);
    mass.loft(bolt, bolt, base + 0.05, base + 0.068, silver, { cap: true });
  }
  shadows.disc(x, STREET, z, 0.19, 0.088, 0.8, 16, base + 0.002);
  shadows.disc(x, STREET, z, 0.205, 0.25, 0.29, 16, base + 0.001);
}

// The long side of the inlet follows the gutter. Use the same frame
// as the iron grating instance, with depth measured across the lane.
export function inletSeat([x, z, turn], roadway, mass, shadows) {
  const c = Math.cos(turn), s = Math.sin(turn);
  const at = (d, w) => [x + s * d - c * w, z + c * d + s * w];
  const corner = (i, d, w) => at(i === 0 || i === 3 ? -d : d, i < 2 ? -w : w);
  const bed = (d, w) => [0, 1, 2, 3].map(i => corner(i, d, w));
  // Stop the edge stripe short of the inlet. The dark seat shows
  // through the four mitres, with the shadow below the stonework.
  roadway.shape(bed(0.412, 0.69));
  const seat = d => bed(0.324 - d, 0.561 - d);
  mass.block(seat(0), { holes: [bed(0.216, 0.453).reverse()],
    top: 0.004, tone: FRONTAGE.recess, roof: FRONTAGE.recess, edges: false });
  stoneShade(shadows, seat, 0.088, 0.6);
  for (let i = 0; i < 4; i++) {
    const jamb = d => {
      const j = (i + 1) % 4;
      // Pull both ends back along the edge to open the joints.
      const end = (k, inset) => corner(k, 0.324 - inset - (i % 2 ? 0 : d),
        0.561 - inset - (i % 2 ? d : 0));
      return [end(i, d), end(j, d), end(j, 0.1 - d), end(i, 0.1 - d)];
    };
    mass.loft(jamb(0.005), jamb(0.017), 0.004, 0.016, FRONTAGE.roofs[2], { cap: true });
  }
}

// At Wood the divider is too narrow for a waiting area. Keep the ladder
// continuous and round off both ends of the concrete outside its rails.
// The carriageways skew across the walk by about 16 cm per metre.
function woodDivider(mass, shadows, roadway, at, mid, half) {
  const { cornice, lintel, masonry, precast, roofs, slate } = FRONTAGE;
  for (const side of [-1, 1]) {
    const point = (x, d) => at(mid + side * (x - 0.16 * d), side * d);
    const start = half + 0.31, end = side < 0 ? 4.23 : 13.21;
    const radius = 1.01, a = start + radius, b = end - radius;
    // Cut back the square road shoulders, including the stripe stub
    // beyond the short nose. Leave the approaching lane lines intact.
    if (side < 0) {
      roadway.shape([point(-1.69, half), point(1.69, half), point(1.69, 4.55), point(-1.69, 4.55)]);
    } else {
      // Follow the offset nose of the planted island across the gap.
      roadway.shape([point(-1.19, half), point(1.19, half), point(1.19, 17.2),
        point(0.96, 17.2), point(0.86, 16.36), point(0.7, 15.67), point(0.5, 15.07),
        point(0.28, 14.59), point(0.04, 14.26), point(-0.21, 14.11), point(-0.45, 14.14),
        point(-0.66, 14.34), point(-0.81, 14.72), point(-0.92, 15.23), point(-1.19, 15.52)]);
    }

    // Two half circles joined by equal lengths of straight kerb. Each
    // station returns the same joint at any inset from the traffic face.
    const stations = [];
    const runs = Math.ceil((b - a) / 1.08);
    for (const sign of [-1, 1]) {
      const centre = sign < 0 ? a : b;
      for (let i = 0; i < 8; i++) {
        const angle = i * Math.PI / 8;
        stations.push(d => point(sign * (radius - d) * Math.cos(angle),
          centre + sign * (radius - d) * Math.sin(angle)));
      }
      for (let j = 0; j < runs; j++) {
        stations.push(d => point(-sign * (radius - d), centre - sign * j * (b - a) / runs));
      }
    }
    const outline = d => stations.map(station => station(d));
    mass.block(outline(0), { top: 0.072, tone: roofs[1], roof: slate, edges: false });
    stoneShade(shadows, outline, 0.21, 0.71);
    mass.block(outline(0.47), { base: 0.072, top: 0.091, tone: cornice, roof: precast, edges: false });
    for (let i = 0; i < stations.length; i++) {
      const left = stations[i], right = stations[(i + 1) % stations.length];
      const lerp = (t, d) => {
        const [x, z] = left(d), [u, v] = right(d);
        return [x + t * (u - x), z + t * (v - z)];
      };
      const tile = (l, r, front, back) => [lerp(l, front), lerp(r, front), lerp(r, back), lerp(l, back)];
      const [x, z] = left(0), [u, v] = right(0);
      const length = Math.hypot(u - x, v - z);
      const kerb = d => tile(d / length, 1 - d / length, d, 0.264 - d);
      mass.loft(kerb(0.005), kerb(0.024), 0.072, 0.109, i % 3 ? lintel : cornice, { cap: true });
      const bricks = Math.round(length / 0.127);
      for (let j = 0; j < bricks; j++) {
        const unit = tile((j + 0.047) / bricks, (j + 0.953) / bricks, 0.269, 0.465);
        const tone = masonry[(j + i) % 3];
        mass.block(unit, { base: 0.072, top: 0.093, tone, roof: tone, edges: false });
      }
    }
    for (let j = 1; j < runs; j++) {
      const t = a + (b - a) * j / runs;
      const joint = d => [point(-0.54, t + d), point(0.54, t + d)];
      mass.block([...joint(-0.009), ...joint(0.009).reverse()],
        { base: 0.091, top: 0.092, tone: roofs[1], roof: roofs[1], edges: false });
    }
    const [x, z] = point(0, a);
    flexMarker(mass, shadows, x, z, 0.091);
  }
}

// Return the station kerb behind the gutter grate. The last pair of
// sections meet the splayed kerb on the fire station lawn. The first
// stone drops to the height of the ramp cheek beside the warning strip.
function woodInlet(mass, shadows, roadway, at, end) {
  const p = (t, d) => at(end + t, d);
  // Stop the skew white edge line square against the stop bar.
  roadway.shape([p(-1.12, 1.6), p(0.12, 1.6), p(0.11, 3.07), p(-0.43, 3.29), p(-1.12, 3.29)]);
  // Paired inner and outer joint ends, in the crossing frame.
  const cuts = [
    [0.026, 1.61, 0.32, 1.61], [0.026, 2.02, 0.32, 2.02],
    [0.026, 2.52, 0.32, 2.52], [0.026, 2.93, 0.32, 3.08],
    [-0.16, 3.08, -0.06, 3.37], [-0.59, 3.26, -0.28, 3.31],
  ];
  for (let i = 1; i < cuts.length; i++) {
    const section = (t, d) => {
      const [x, z, u, v] = cuts[i - 1].map((q, k) => q + (cuts[i][k] - q) * t);
      return p(x + (u - x) * d, z + (v - z) * d);
    };
    const block = d => [section(d, d), section(d, 1 - d), section(1 - d, 1 - d), section(1 - d, d)];
    const h = i === 1 ? 0.043 : 0.105;
    mass.loft(block(0.012), block(0.034), 0, h - 0.019, FRONTAGE.cornice);
    mass.loft(block(0.034), block(0.078), h - 0.019, h, FRONTAGE.precast, { cap: true });
    stoneShade(shadows, block, 0.31, 0.66);
  }
}

// Use the same broomed flags and recessed joints as the public walk.
// Interpolate across both cut faces so the final granite course lands
// flush on the brick border of the crossing, even at an oblique angle.
function landingFlags(landings, a, b, c, d, files = 2) {
  const width = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const length = Math.hypot(c[0] + d[0] - a[0] - b[0], c[1] + d[1] - a[1] - b[1]) / 2;
  const mix = (p, q, t) => p.map((x, i) => x + (q[i] - x) * t);
  const at = (t, side) => mix(mix(a, c, t / length), mix(b, d, t / length), 0.5 - side / width);
  landings.push({ at, length, width, files });
}

// Three walks arrive at different angles behind the Wood crossing.
// Cut the last two bays to the outside faces of the two ramp borders.
// These flush stones stay below the warning plates and clear of the fan.
function woodLanding(paths, boulevard, wood, landings, shadows) {
  const walk = paths.find(p => p.id === 400696246);
  const entrance = paths.find(p => p.id === 1324742416);
  if (!walk || !entrance || !boulevard || !wood) return;
  const { pts, width } = walk;
  const back = edgeFrame(pts[22], pts[21]).point;
  const entry = edgeFrame(...entrance.pts).point;
  const along = edgeFrame(pts[23], pts[24]).point;
  const half = width / 2;
  const outside = t => boulevard.at(t, sillHalf);
  const corner = outside(boulevard.length + sillHalf * boulevard.endCut);
  const fork = outside(4.12);
  const junction = back(4.4, -half);

  // The two pieces share the diagonal cut from the last straight
  // slab to the ramp. Carry its contact shade into the granite keys.
  const seam = edgeFrame(junction, fork);
  const groove = w => [seam.point(0, w), seam.point(seam.length, w),
    seam.point(seam.length, -w), seam.point(0, -w)];
  shadows.patch(0, STREET, 0, 0, [[groove(0.008), 0.45], [groove(0.044), 0.15],
    [groove(0.106), 0]], 0.002);
  landingFlags(landings, junction, back(4.4, half), fork, outside(1.73), 2);
  landingFlags(landings, entry(4.08, -1.76), junction, corner, fork, 3);
  landingFlags(landings, along(3.72, -half), along(3.72, half), wood.at(2.98, -sillHalf), corner, 2);
}

function buteCorner({ last: across }, { first: north, last: south }, { walks, landings, borders }, roadway, mass) {
  const heel = ramp => [ramp.at(ramp.length, ramp.half), ramp.at(ramp.length, -ramp.half)];
  const joint = [153.2, -14.32];
  landingFlags(landings, ...heel(north), across.at(0.47, -sillHalf), joint);
  landingFlags(landings, ...heel(south), [169.96, 18.94], [167.99, 20.32]);
  // Split the fan at the heel of the ramp. The inner flags end on
  // the Bute walk, the last row runs along the turning curb.
  const elbow = north.at(north.length, -north.half);
  const verge = [159.87, -11.46];
  landingFlags(landings, joint, elbow, [159.87, -15.84], verge, 3);
  landingFlags(landings, elbow, north.at(0.36, -north.half), verge, [159.64, -9.6], 1);

  // The lowered ends stop at the outside corners of the tactile
  // panels. Sweep the brick headers back into the two Bute verges.
  const corner = (ramp, side) => ramp.at(sillFront, side * (sillHalf + 0.035));
  const west = [corner(across, -1), [149.43, -12.36], [151.31, -7.51], corner(north, 1)];
  const upper = [corner(north, -1), [157.88, -8.06], [159.83, -9.27]];
  const lower = [corner(south, 1), [161.57, -1.21], [163.02, -2.19], [164.46, -3.11]];
  walks.shape([...west, ...upper, [159.87, -13.28], joint, across.at(across.length, -sillHalf)]);
  roadway.shape([...west, north.at(sillFront, 3.2), across.at(-1.6, -sillHalf)]);
  banks(mass, borders, west, 0, [1]);
  banks(mass, borders, upper, 0, [1]);
  banks(mass, borders, lower, 0, [-1]);
}

// Start the longitudinal walk beyond the full width of the ramp,
// allowing for the slight skew of the sidewalk at the joint.
export function rotundaJoint({ pts }) {
  const { point } = edgeFrame(pts[1], pts[2]);
  return side => point(3.16, side);
}

function freemasonCurb(mass, shadows, borders, line, side) {
  banks(mass, borders, line, 0, [side]);
  const { stations } = borders.at(-1);
  for (let j = 1; j < stations.length; j++) {
    const a = stations[j - 1], b = stations[j];
    const [left, right] = side > 0 ? [b, a] : [a, b];
    gutter(mass, left, right, true);
    // Fade across the dished pan and onto the first clay course.
    // Each end uses the same mitre as the adjacent shaded strip.
    for (const [edge, lift, spread] of [[0, 0.028, 0.21], [0.31, 0.002, 0.103]]) {
      const seam = d => [left(edge - d), right(edge - d), right(edge + d), left(edge + d)];
      shadows.patch(0, STREET, 0, 0, [[seam(0.009), 0.55], [seam(spread * 0.36), 0.19],
        [seam(spread), 0]], lift);
    }
  }
  return stations;
}

// Continue the pavement between the straight clay borders. Where the
// curb turns, match every second joint with a radial cut to the pivot.
function cornerFlags(mass, landings, stations, side, start, end, pivot) {
  const edge = stations.map(at => at(0.53));
  const first = edge.shift();
  const across = (a, b) => side > 0 ? [a, b] : [b, a];
  const along = edgeFrame(first, edge[0]);
  const last = along.point(along.length - edgeFrame(end, pivot).length);
  landingFlags(landings, ...across(start, first), ...across(end, last), 1);

  const flag = (ring, tone) => {
    if (side > 0) ring.reverse();
    const [x, z] = ring.reduce(([a, b], [u, v]) =>
      [a + u / ring.length, b + v / ring.length], [0, 0]);
    const inset = s => ring.map(([u, v]) => [u + (x - u) * s, v + (z - v) * s]);
    // Clear the wall batch's depth bias at walking height. This fan
    // sits outside the ramp, against the raised part of the return.
    mass.loft(inset(0.008), inset(0.029), 0, 0.018, tone, { cap: true });
  };
  flag([pivot, end, last, edge[0]], FRONTAGE.roofs[2]);
  for (let i = 0; i < edge.length - 1; i += 2) {
    flag([pivot, edge[i], edge[i + 1], edge[i + 2]], i % 4 ? FRONTAGE.precast : FRONTAGE.roofs[2]);
  }
}

// At East Freemason the fourth crossing runs along the boulevard.
// Mirror the two corner returns in that crossing's frame. The straight
// portion meets the boulevard ramp, then turns through a quarter bend
// to the dropped stone beside the side street's warning plate.
function freemasonCorner(approach, leg, side, { borders, landings, walks }, roadway, mass, shadows) {
  const lip = sillHalf + 0.04;
  const near = approach.at(sillFront, -side * lip);
  const point = (t, d) => leg.at(t, side * d);
  const radius = 1.66;
  const line = [near];
  for (let j = 0; j <= 8; j++) {
    const a = j * Math.PI / 16;
    line.push(point(sillFront + radius * (1 - Math.sin(a)), lip + radius * Math.cos(a)));
  }
  // Cut away the square road shoulder around the bend. Continue the
  // gutter into the straight run without painting over either ladder.
  roadway.shape([...line, point(-1.26, lip), point(-1.26, 4.2), approach.at(-1.18, -side * lip)]);
  walks.shape([...line, point(leg.length, lip), point(leg.length, -lip),
    approach.at(approach.length, -side * lip)]);
  const stations = freemasonCurb(mass, shadows, borders, line, side);
  cornerFlags(mass, landings, stations, side, approach.at(approach.length, -side * approach.half),
    point(leg.length, leg.half), point(sillFront + radius, lip));

  // Beyond the opposite cheek the skew road moves away from the
  // square sill. Take the gutter back to the actual carriageway edge.
  const street = plan.roads.find(r => r.id === 20609629);
  const bank = edgeFrame(street.pts.at(-2), street.pts.at(-4)).point;
  const outer = [point(sillFront, -lip), bank(3.84, side * street.width / 2),
    bank(9.36, side * street.width / 2)];
  freemasonCurb(mass, shadows, borders, outer, side);
  walks.shape([...outer, bank(9.36, side * (street.width / 2 + 0.56)),
    bank(3.84, side * (street.width / 2 + 0.56)), point(0.58, -lip)]);

  // Carry the three files back from the side street to a T joint
  // across the heel of the boulevard ramp. Keep the tree side narrow.
  const joint = sign => {
    const toe = approach.at(approach.length, sign * side * approach.half);
    const back = approach.at(approach.length + 2.12, sign * side * approach.half);
    return side > 0 ? [back, toe] : [toe, back];
  };
  const end = joint(-1);
  landingFlags(landings, ...joint(1), ...end, 2);
  landingFlags(landings, ...end, leg.at(leg.length, -leg.half), leg.at(leg.length, leg.half), 3);
}

// Seat the four pedestrian masts at Wood and Charlotte. Pick up the
// existing shaft and pushbutton bearing without moving the signal or
// widening its square collision footprint. Only the paving extends out.
function signalFoot(mass, shadows, x, z, target) {
  const { slate, silver, tires, roofs, precast, windows } = FRONTAGE;
  const ring = (x, z, r, n = 16) => Array.from({ length: n }, (_, i) => {
    const a = i * 2 * Math.PI / n;
    return [x + r * Math.cos(a), z + r * Math.sin(a)];
  });
  const pad = r => ring(x, z, r, 24);
  mass.loft(pad(0.448), pad(0.431), 0, 0.012, precast, { cap: true });
  mass.loft(pad(0.38), pad(0.37), 0.012, 0.015, roofs[1], { cap: true });
  shadows.disc(x, STREET, z, 0.427, 0.093, 0.46, 24, 0.004);

  // The fluted socket is round. Clip the four corners of the shoe
  // just beyond the washers and leave a shadow over the grout joint.
  const shoe = d => {
    const r = 0.278 - d, t = 0.212 - d;
    return [[-r, -t], [-t, -r], [t, -r], [r, -t], [r, t], [t, r], [-t, r], [-r, t]]
      .map(([u, v]) => [x + u, z + v]);
  };
  mass.loft(shoe(0), shoe(0.006), 0.015, 0.047, slate, { cap: true });
  shadows.patch(0, STREET, 0, 0, [[shoe(0), 0.69], [shoe(-0.028), 0.26],
    [shoe(-0.08), 0]], 0.016);
  for (const dx of [-0.219, 0.219]) for (const dz of [-0.219, 0.219]) {
    const bolt = (r, n) => ring(x + dx, z + dz, r, n);
    mass.loft(bolt(0.032, 10), bolt(0.031, 10), 0.047, 0.054, tires, { cap: true });
    mass.loft(bolt(0.024, 6), bolt(0.021, 6), 0.054, 0.076, silver, { cap: true });
  }

  // A gasket and a bevelled service cover on the back of the taper,
  // opposite the call button. Follow the shaft radius at both ends.
  const { point } = edgeFrame([x, z], target);
  const cover = (y, half, depth) => {
    const v = -0.19 + 0.08 * y / 7.4 - depth;
    return [point(v, -half), point(v, half), point(v + 0.046, half), point(v + 0.046, -half)];
  };
  mass.loft(cover(1.34, 0.096, 0.008), cover(1.76, 0.096, 0.008), 1.34, 1.76, tires, { cap: true });
  mass.loft(cover(1.36, 0.084, 0.018), cover(1.74, 0.084, 0.018), 1.36, 1.74, windows[2], { cap: true });
  for (const y of [1.39, 1.71]) {
    mass.loft(cover(y, 0.012, 0.024), cover(y + 0.021, 0.012, 0.024), y, y + 0.021, silver, { cap: true });
  }
}

export function saintPaulsCrossings(paths, avenues, roadway, mass, shadows) {
  const { walks, bars } = avenues;
  const fittings = { rails: [], colliders: [] };
  const plates = [], drains = [], aprons = [];
  const ramps = new Map();
  for (const { id, pts, width } of paths) {
    const cuts = saintPaulsCuts.get(id);
    if (!cuts) continue;
    const start = cuts[0], end = cuts.at(-1);
    const [x, z] = pts[0], [u, v] = pts.at(-1);
    const length = Math.hypot(u - x, v - z);
    const dx = (u - x) / length, dz = (v - z) / length;
    const turn = Math.atan2(dx, dz);
    const at = (t, side = 0) => [x + dx * t - dz * side, z + dz * t + dx * side];
    const span = (a, b, side) => [at(a, side), at(b, side)];

    const bute = id === 1018874680 || id === 1018874681;
    const paint = (a, b) => {
      if (!bute) return paintLadder(roadway, bars, at, width, a, b, 0.085);
      roadway.ribbon(span(a, b), width + 0.16, false);
      for (const s of [-1, 1]) bars.ribbon(span(a + 0.28, b - 0.28, s * (width / 2 - 0.13)), 0.26, false);
    };

    // Follow the crossing instead of cutting the slabs on the world
    // grid. AvenueSlabs measures its transverse offset to the left.
    function apron(a, b) {
      const direction = Math.sign(b - a);
      const run = { at: (d, left) => at(a + direction * d, -direction * left),
        half: width / 2, length: Math.abs(b - a), turn: Math.atan2(-direction * dz, direction * dx) };
      aprons.push(run);
      return run;
    }

    // A lowered sill and a bronze seat surround the existing three
    // tactile panels. Keep the lip below the studded warning surface
    // at both ramps and at the two ends of each refuge.
    function landing(t, sign, inside = 0) {
      const inset = (d, side) => at(t - sign * d, side);
      const frame = (a, b, half, centre = 0) => {
        const l = centre - half, r = centre + half;
        const loop = [inset(a, l), inset(b, l), inset(b, r), inset(a, r)];
        return sign > 0 ? loop.reverse() : loop;
      };
      plates.push([...inset(0.44, 0), turn]);
      // A flush cast surround bears on the sloping cheek stones. Leave
      // the three studded panels and their bolt heads fully exposed.
      const surround = d => frame(0.093 + d, 0.787 - d, 1.059 - d);
      shadows.patch(0, STREET, 0, 0, [[surround(0.018), 0], [surround(0), 0.48],
        [surround(-0.024), 0.19], [surround(-0.057), 0]], 0.0085);
      mass.block(surround(0), { holes: [frame(0.13, 0.75, 1.02).reverse()],
        top: 0.008, tone: FRONTAGE.bronze, roof: FRONTAGE.recess, edges: false });
      // Return the two side rails across the ends of each casting,
      // leaving the drain gaps at the panel seams open.
      const rim = profile => mass.loft(profile(0), profile(0.004), 0.008, 0.011,
        FRONTAGE.roofs[1], { cap: true });
      for (const side of [-1, 1]) {
        rim(d => frame(0.098 + d, 0.782 - d, 0.015 - d, side * 1.04));
        const along = 0.44 + side * 0.328;
        for (let i = -1; i <= 1; i++) {
          rim(d => frame(along - 0.013 + d, along + 0.013 - d, 0.312 - d, i * 2 * panelJoint));
        }
      }
      // Slot the two end stones along the gutter. Recess the casting
      // inside a continuous stone rim, with the dark bed visible between
      // the ribs. Even the high edges stay level with the sill.
      function weep(front, back, half, centre) {
        const seat = d => frame(front + 0.033 + d, back - 0.033 - d, 0.216 - d, centre);
        mass.block(frame(front + 0.009, back - 0.009, half - 0.009, centre), {
          holes: [seat(0).reverse()], base: 0.006, top: 0.012,
          tone: FRONTAGE.roofs[1], roof: FRONTAGE.cornice, edges: false });
        mass.block(seat(0.004), { holes: [seat(0.024).reverse()], base: 0.006, top: 0.012,
          tone: FRONTAGE.tires, roof: FRONTAGE.slate, edges: false });
        shadows.patch(0, STREET, 0, 0, [[seat(0.043), 0.35], [seat(0.024), 0.82],
          [seat(0), 0]], 0.007);
        for (let i = -4; i <= 4; i++) {
          const rib = w => frame(front + 0.057, back - 0.057, w, centre + i * 0.04);
          mass.loft(rib(0.015), rib(0.012), 0.006, 0.012, FRONTAGE.windows[1], { cap: true });
        }
      }

      // Key the three centre stones to the joints in the warning panels.
      // Along the heel, cut two continuous grooves across all three,
      // with the same recessed bed under the cuts and the end joints.
      function header(front, back, tone, { wings = false, courses = 1 } = {}) {
        const edge = wings ? sillHalf : 1.059;
        const bed = d => frame(front + d, back - d, edge - d);
        mass.block(bed(0), { top: 0.006, tone: FRONTAGE.recess, roof: FRONTAGE.recess, edges: false });
        stoneShade(shadows, bed, 0.051, 0.44);
        const joints = wings ? [-edge, -1.059, -panelJoint, panelJoint, 1.059, edge] :
          [-edge, -panelJoint, panelJoint, edge];
        for (let j = 1; j < joints.length; j++) {
          const left = joints[j - 1], right = joints[j];
          const centre = (left + right) / 2, half = (right - left) / 2;
          if (wings && (j === 1 || j === joints.length - 1)) {
            weep(front, back, half, centre);
            continue;
          }
          const pitch = (back - front) / courses;
          for (let k = 0; k < courses; k++) {
            const stone = d => frame(front + k * pitch + (k ? d / 2 : d),
              front + (k + 1) * pitch - (k + 1 < courses ? d / 2 : d), half - d, centre);
            mass.loft(stone(0.004), stone(0.014), 0.006, wings ? 0.012 : 0.01, tone, { cap: true });
          }
        }
      }
      header(sillFront, 0.015, FRONTAGE.roofs[2], { wings: true });
      header(0.022, 0.092, FRONTAGE.lintel);
      header(0.795, heel, FRONTAGE.precast, { courses: 3 });

      // A mitred heel turns each cheek into the brick border. Drop the
      // heel towards the walk and keep both pieces flush on shared corners.
      const flush = Math.min(t, length - t) < 2.2;
      for (const s of [-1, 1]) {
        const tail = s === inside ? 0.73 : 1.21;
        const cut = tail * 0.52;
        // Taper back into the landing along the diagonal saw cut. The
        // last key fits the remaining triangular pocket at the heel.
        if (tail > heel) {
          const key = d => {
            const loop = [[tail * 0.68 + d, 1.064 + d], [tail - d, 1.064 + d],
              [tail - d, 1.39 - d]].map(([t, w]) => inset(t, s * w));
            return sign === s ? loop.reverse() : loop;
          };
          mass.loft(key(0.008), key(0.018), 0, 0.009, FRONTAGE.cornice, { cap: true });
        }
        // Keep the toe level with the panel. Splay the inner face
        // out to the high arris, falling away again towards the heel.
        const stone = (profile, height, tone) => {
          const outline = (d, rise = 0) => {
            const loop = profile(d).map(([along, across]) =>
              inset(along, s * (across + rise * (sillHalf - across))));
            return sign === s ? loop.reverse() : loop;
          };
          const arris = outline(0.006);
          const slope = flush ? 0 : (height - 0.01) * 9;
          mass.loft(outline(0), arris, 0, 0.01, FRONTAGE.cornice);
          mass.loft(arris, outline(0.018, slope), 0.01, height, tone, { cap: true });
          stoneShade(shadows, outline, 0.027 + height * 1.8, flush ? 0.32 : 0.62);
        };
        stone(d => [[0.025 + d, 1.064 + d], [cut - d, 1.064 + d],
          [cut - 0.14 - d, 1.58 - d], [0.13 + d, 1.58 - d], [0.025 + d, 1.475 - d]],
          flush ? 0.013 : 0.043, FRONTAGE.precast);
        stone(d => [[cut + 0.014 + d, 1.064 + d], [tail * 0.68 - d, 1.064 + d],
          [tail - d, 1.39 + d], [tail - d, 1.58 - d], [cut - 0.126 + d, 1.58 - d]],
          flush ? 0.013 : 0.022, FRONTAGE.roofs[2]);
      }
    }

    // Jointed granite edges enclose the waiting area without taking
    // any width from the through-walk. Clip the exposed corners of
    // the two end blocks, keeping them back from the traffic lanes.
    function refuge(a, b) {
      const run = apron(a, b);
      apronEdging(mass, shadows, run, true);
      refugeWalk(mass, shadows, run);
      const start = a + 0.27, end = b - 0.27;
      const n = Math.round((end - start) / 1.12), step = (end - start) / n;
      for (const s of [-1, 1]) {
        const edge = width / 2 + 0.24;
        refugeEnd(mass, shadows, at, start, end, edge, s, fittings);
        for (let j = 0; j < n; j++) {
          const l = start + step * j + 0.009, r = l + step - 0.018;
          const block = d => {
            const inner = edge - 0.19 + d, outer = edge + 0.19 - d;
            const cutA = j === 0 ? 0.17 : 0.02, cutB = j === n - 1 ? 0.17 : 0.02;
            const ring = [[l + d, inner], [r - d, inner], [r - d, outer - cutB],
              [r - d - cutB, outer], [l + d + cutA, outer], [l + d, outer - cutA]]
              .map(([t, side]) => at(t, s * side));
            return s < 0 ? ring.reverse() : ring;
          };
          mass.loft(block(0), block(0.006), 0, 0.081, FRONTAGE.cornice);
          mass.loft(block(0.006), block(0.031), 0.081, 0.106, FRONTAGE.lintel, { cap: true });
          stoneShade(shadows, block, 0.145, 0.68);
          if (j === 0 || j === n - 1) {
            kerbReflector(mass, shadows, at, j === 0 ? l + 0.31 : r - 0.31, s, edge);
          }
        }
      }
    }
    // Keep a full slab under each plate, even where the mapped
    // crossing ends just behind the gutter at Bute.
    const depth = d => Math.max(1.72, Math.min(2.68, d - 0.75));
    const first = apron(start, start - depth(start));
    const last = apron(end, end + depth(length - end));
    ramps.set(id, { first, last, landing, start, end });
    walks.ribbon(span(0, start), width, false);
    walks.ribbon(span(end, length), width, false);
    if (cuts.length === 2) {
      paint(start, end);
      // Stop only the westbound half of the side street.
      if (bute) bars.ribbon(span(start + 0.26, (start + end) / 2, 3.24), 0.36, false);
      continue;
    }
    const wood = id === 1324742398;
    const [, near, far] = cuts;
    if (far - near >= 3) {
      paint(start, near);
      walks.ribbon(span(near, far), width, false);
      refuge(near, far);
      landing(near, -1);
      landing(far, 1);
      paint(far, end);
    } else {
      roadway.ribbon(span(near - 1, far + 1), width + 0.54, false);
      paint(start, end);
      if (wood) {
        woodDivider(mass, shadows, roadway, at, (near + far) / 2, width / 2);
        woodInlet(mass, shadows, roadway, at, end);
      }
    }

    // Inlets and setback stop bars only on the approaching lanes.
    // The south Freemason crossing was surveyed in reverse.
    const side = wood ? 1 : -1;
    const a = wood ? far : start, b = wood ? end : near;
    bars.ribbon(span(a + 0.88, b - 0.88, side * 3.35), 0.38, false);
    // A shallow concrete rebate outside the ladder, clear of the stop bar.
    const station = wood ? end - 0.42 : start + 0.42, offset = side * 2.38;
    drains.push([...at(station, offset), turn]);
    inletSeat(drains.at(-1), roadway, mass, shadows);
  }
  const east = ramps.get(1324830700), northWalk = ramps.get(1477357009), southWalk = ramps.get(1477357008);
  if (east && northWalk && southWalk) {
    freemasonCorner(northWalk.last, east.first, 1, avenues, roadway, mass, shadows);
    freemasonCorner(southWalk.first, east.last, -1, avenues, roadway, mass, shadows);

    // Flare the short Rotunda landing into the through walk. The
    // promenade resumes at this same cut, clear of the warning plate.
    const path = paths.find(p => p.id === 392769158);
    const ramp = southWalk.last;
    const walk = rotundaJoint(path);
    const heel = d => [ramp.at(ramp.length, d), ramp.at(ramp.length + 1.68, d)];
    landingFlags(avenues.landings, ...heel(-ramp.half), ...heel(ramp.half));
    landingFlags(avenues.landings, ...heel(ramp.half), walk(path.width / 2), walk(-path.width / 2));
  }
  const boulevard = ramps.get(1018874680), bute = ramps.get(1018874681);
  if (boulevard && bute) buteCorner(boulevard, bute, avenues, roadway, mass);
  // The north pair share a landing outside the chamfered entrance.
  const north = ramps.get(1324742399)?.last, wood = ramps.get(1324742400)?.first;
  joinRamps(wood, north, roadway, mass, shadows, 6.3);
  woodLanding(paths, north, wood, avenues.landings, shadows);
  const south = ramps.get(1324742398);
  joinRamps(ramps.get(1478676483)?.last, south?.first, roadway, mass, shadows);
  joinRamps(south?.last, ramps.get(1324742400)?.last, roadway, mass, shadows);
  for (const { first, last, landing, start, end } of ramps.values()) {
    rampWalk(mass, shadows, first);
    rampWalk(mass, shadows, last);
    landing(start, 1, -Math.sign(first.endCut || 0));
    landing(end, -1, Math.sign(last.endCut || 0));
  }
  // Mast targets are rounded to decimetres in the signal survey.
  const ends = paths.filter(p => ramps.has(p.id)).flatMap(p => [p.pts[0], p.pts.at(-1)]);
  for (const [x, z, , , , target] of masts) {
    if (!target || !ends.some(([u, v]) => Math.hypot(target[0] - u, target[1] - v) < 0.15)) continue;
    signalFoot(mass, shadows, x, z, target);
  }
  return { plates, drains, aprons, ...fittings };
}
