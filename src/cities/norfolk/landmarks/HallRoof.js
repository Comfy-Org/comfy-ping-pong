import * as THREE from 'three';
import { FRONTAGE, roofDeck } from '../materials.js';
import { ROOF } from './HallColonnade.js';
import { casting } from './parts.js';

// The stage house clears the auditorium even from the low side
// approaches. The highest points are the ridges of the smoke vents.
export const STAGE_TOP = 30.85;
const TERRACE = ROOF - 0.31;
// Bury the rear return of the auditorium inside the stage walls.
// Only the two short shoulders remain exposed beside the fly loft.
const LAP = 0.84;
// The centre leaf bears on the stage wall below. The shoulders
// project beyond it, with a straight beam spanning the gap above.
const RECESS = 1.86, SPLAY = 1.14;
const metal = new THREE.Color(FRONTAGE.patina).lerp(new THREE.Color(FRONTAGE.silver), 0.29);

// Fold the patinated sheet over the outer beam and turn it down to
// the low point of the terrace. Each station is a complete rectangle
// so the sloping wash meets on a mitre at all four corners.
function parapet(panels, x, z, w, d) {
  const profile = [
    [0.28, -0.16, 0.44], [0.41, -0.16, 0.58], [0.41, -0.034, 1],
    [0.36, 0, 1.18], [-0.38, -0.054, 1], [-0.49, -0.11, 0.63],
    [-0.49, -0.31, 0.41], [-0.66, -0.36, 0.56], [-0.66, -0.42, 0.31],
  ];
  for (let side = 0; side < 4; side++) {
    const half = (side % 2 ? d : w) / 2, reach = (side % 2 ? w : d) / 2;
    const strip = new THREE.PlaneGeometry(1, 1, 1, profile.length - 1);
    const p = strip.attributes.position, colors = [];
    for (const [out, height, tone] of profile) {
      for (const sign of [-1, 1]) {
        p.setXYZ(colors.length / 3, -sign * (half + out), ROOF + height, reach + out);
        colors.push(metal.r * tone, metal.g * tone, metal.b * tone);
      }
    }
    strip.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    strip.computeVertexNormals();
    panels.add(strip, x, 0, z, side * Math.PI / 2);
  }
}

// Keep a metre-wide roll on all three roofs. A single UV square on
// each box stretched the joints to three different scales. Run the
// sheets along the barrel and across the surrounding flat terrace.
function membrane(decks, g, x, y, z, cross, tone) {
  const { position, uv } = g.attributes;
  const light = [];
  for (let i = 0; i < position.count; i++) {
    const u = position.getX(i), v = position.getZ(i);
    uv.setXY(i, (cross ? v : u) / 32, (cross ? u : v) / 32);
    // The mineral surface weathers across the width of a roll.
    // Break up the long runs where lengths of felt overlap.
    const across = cross ? v : u, along = cross ? u : v;
    const sheet = Math.floor(across), lap = Math.floor((along + sheet * 3.7) / 10);
    const grain = 0.084 * Math.sin(sheet * 4.73 + lap * 1.37)
      + 0.055 * Math.sin(u * 0.78 + v * 0.37) * Math.cos(v * 1.12 - u * 0.46);
    const k = tone(u, v) * (1 + grain);
    light.push(k * 0.94, k, k * 1.07);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(light, 3));
  decks.add(g, x, y, z);
}

function barrelSection(half, rise) {
  if (!rise) return () => 0;
  const radius = (half ** 2 + rise ** 2) / (2 * rise);
  return v => Math.sqrt(radius ** 2 - v ** 2) - radius + rise;
}

// A shallow barrel over the auditorium. In plan only the end facing
// Scope bows out. Keep the rear straight where the fly tower meets it.
// Use the same section for the stone courses, roof membrane and coping
// so their joints stay aligned right round the curved front.
function enclosure({ panels, shade, trim }, decks, shadows, { x, z, w, d, top, bow = 0, rise = 0, stageHalf = 0 }) {
  const a = w / 2, b = d / 2;
  // A circular segment across the clear span. The vertical tangents
  // of the front wall follow their own, much tighter radius in plan.
  const crownAt = barrelSection(b, rise);
  // Sweep the plaza wall in plan independently of the much flatter
  // roof section. Keep the wall thickness constant through its returns.
  const sweepAt = barrelSection(b, bow);
  // The lower walk follows the folds at the foot of the loft. Return
  // the centre bay to the line of the shoulders under the head beam.
  const head = top - 0.15;
  const bearing = head - 1.76;
  const inner = b / 3 - SPLAY, outer = b / 3 + SPLAY;
  const folds = [-outer, -inner, inner, outer];
  const fold = v => THREE.MathUtils.clamp((outer - Math.abs(v)) / (outer - inner), 0, 1);
  // The battered foot continues vertically to the head of the
  // recess. Fold the soffit out beneath a straight full-width beam.
  const setback = (v, y) => RECESS * fold(v) * (1 - THREE.MathUtils.smoothstep(y - bearing, 0, 0.52));
  const span = (u, v, y = top) => {
    if (bow) return u - sweepAt(v) * THREE.MathUtils.smoothstep(a - u, 0, w - 1.6);
    return u - setback(v, y) * THREE.MathUtils.clamp(u / (a - 1.39), 0, 1);
  };
  function piece(batch, left, right, from, to, base, head, curveBase = false, curveHead = true, tint) {
    const cuts = !bow && right > 0 && base < bearing ? [from, ...folds.filter(t => t > from && t < to), to] : null;
    const slices = bow ? Math.max(1, Math.ceil((to - from) / 0.75)) : (cuts ? cuts.length - 1 : 1);
    const g = new THREE.BoxGeometry(right - left, 1, to - from, 1, 1, slices);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const u = (left + right) / 2 + p.getX(i);
      const v = cuts ? cuts[Math.round((p.getZ(i) / (to - from) + 0.5) * slices)]
        : (from + to) / 2 + p.getZ(i);
      const y = p.getY(i) > 0 ? head + (curveHead ? crownAt(v) : 0) : base + (curveBase ? crownAt(v) : 0);
      p.setXYZ(i, span(u, v, y), y, v);
    }
    if (tint) {
      const colors = new THREE.BufferAttribute(new Float32Array(p.count * 3), 3);
      const color = new THREE.Color(tint);
      for (let i = 0; i < p.count; i++) colors.setXYZ(i, color.r, color.g, color.b);
      g.setAttribute('color', colors);
    }
    g.computeVertexNormals();
    batch.add(g, x, 0, z);
  }

  // Sweep one folded coping from the inner upstand round the drip
  // and back under the stone. Shared mitres keep the end of the
  // barrel closed where the sweep in plan meets its curved section.
  function coping(side, end) {
    const profile = [
      [-0.54, -0.41, 0.31], [-0.54, -0.17, 0.47], [-0.42, -0.09, 0.73],
      [-0.36, -0.06, 0.93], [0.28, 0, 1.21], [0.35, -0.03, 0.91],
      [0.35, -0.16, 0.62], [0.32, -0.2, 0.39], [0.26, -0.2, 0.24],
      [0.26, -0.29, 0.28], [0.15, -0.29, 0.19],
    ];
    const n = bow && end ? Math.ceil(d / 0.56) : 1;
    const g = new THREE.PlaneGeometry(1, 1, n, profile.length - 1);
    const { position, uv } = g.attributes, tint = [];
    for (const [out, level, light] of profile) {
      for (let i = 0; i <= n; i++) {
        const t = 2 * i / n - 1;
        const u = side * (a + out) * (end ? 1 : t);
        const v = side * (b + out) * (end ? -t : 1);
        const j = tint.length / 3;
        position.setXYZ(j, span(u, v), top + crownAt(v) + level, v);
        uv.setXY(j, (end ? v : u) / 4, out - level);
        tint.push(light * metal.r, light * metal.g, light * metal.b);
      }
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(tint, 3));
    g.computeVertexNormals();
    panels.add(g, x, 0, z);
  }

  // Continuous stone around the auditorium, with the same bowed
  // leading edge as the membrane. At the stage the wall rises from
  // a battered base and divides into broad leaves with deep reveals.
  // Mitre the four faces at each change in the wall section.
  // Courses below the spring line stay level. The top stones take
  // up the changing height under the curved cap. Use narrow, recessed
  // beds in the same mesh so the shaded joints follow both sweeps.
  const plinth = bow ? 0.24 : 0.72;
  const doorLeft = 3.27, doorRight = 4.58;
  const section = [
    [head, 0.19, 0.39], [head - 0.14, 0.19, 0.65], [head - 0.23, 0.16, 1],
  ];
  // A continuous lintel spans the three folded leaves. Closely
  // spaced courses either side of the soffit keep its shadow off
  // the two shoulders. Set the tall panels below on equal beds.
  const face = bow ? 0.16 : 0.08;
  if (!bow) {
    section.push([head - 0.32, 0.04, 0.51], [head - 0.39, face, 0.91],
      [bearing + 0.65, face, 1], [bearing + 0.52, face, 1, 0.83],
      [bearing + 0.43, face, 1, 0.46], [bearing + 0.09, face, 1, 0.36],
      [bearing, face, 1, 0.53], [bearing - 0.12, face, 1, 0.82]);
    for (let i = 1; i < 3; i++) {
      const y = THREE.MathUtils.lerp(bearing, TERRACE + 1.44, i / 3);
      section.push([y + 0.09, face, 1], [y + 0.023, face, 0.96],
        [y, face - 0.017, 0.6], [y - 0.023, face, 0.88], [y - 0.09, face, 1]);
    }
  }
  if (bow) {
    // Roll the metal skirt out onto the terrace, following the bow
    // through the toe and both returns to the edge of the slab walk.
    const bed = TERRACE + 1.44, field = head - 0.53 - bed;
    section.push([head - 0.36, 0.084, 0.48], [head - 0.53, face, 0.91]);
    // Three broad courses wrap the end of the vault. Return each
    // bed into the wall to catch the light under the upper stones.
    for (const row of [2, 1]) {
      const y = bed + field * row / 3;
      section.push([y + 0.055, face, 1], [y + 0.013, face, 0.96],
        [y, face - 0.028, 0.53], [y - 0.022, face, 0.85], [y - 0.09, face, 1]);
    }
    section.push([bed, face, 1], [TERRACE + 0.89, face, 0.95],
      [TERRACE + 0.83, plinth, 0.76], [TERRACE + 0.79, plinth, 0.54],
      [TERRACE + 0.76, 0.12, 0.35], [TERRACE + 0.58, 0.12, 0.48],
      [TERRACE + 0.24, 0.46, 0.82], [TERRACE + 0.135, 0.68, 0.92],
      [TERRACE - 0.06, 0.68, 0.41]);
  } else {
    section.push([TERRACE + 1.74, face, 1], [TERRACE + 1.44, face, 0.89],
      [TERRACE + 0.78, plinth, 1.04], [TERRACE + 0.68, plinth, 0.82],
      [TERRACE + 0.56, plinth - 0.06, 0.57], [TERRACE + 0.44, 0.04, 0.34],
      [TERRACE - 0.1, 0.04, 0.28]);
  }

  function screen(side, end) {
    const half = end ? b : a;
    // A single sweep faces the pool. On the street side the two
    // shoulders flank a recessed bay over the lower entrance.
    const street = !bow && end && side > 0;
    const leaves = bow ? 1 : street ? 3 : 2;
    const panelsPerLeaf = Math.round(2 * half / leaves / 2.4);
    const count = panelsPerLeaf * leaves, pitch = 2 * half / count;
    const stations = [[-half, 0, 1]];
    for (let i = 1; i <= count; i++) {
      // Keep the chord short across the bowed wall, including the last
      // stone on each side. Recess the full expansion joints on the loft.
      const t = half * (2 * i / count - 1);
      if (bow && end) stations.push([t - pitch * 0.67, 0, 1], [t - pitch * 0.33, 0, 1]);
      if (i === count) break;
      if (i % panelsPerLeaf) {
        stations.push([t - 0.11, 0, 1], [t - 0.023, 0, 0.97], [t, 0.012, 0.63],
          [t + 0.023, 0, 0.94], [t + 0.11, 0, 1]);
      } else if (street) {
        // Closely spaced cuts either side of each arris keep the
        // bevels crisp without smoothing the entire return.
        for (const fold of [t - SPLAY, t + SPLAY]) {
          stations.push([fold - 0.045, 0, 1], [fold, 0, 0.78], [fold + 0.045, 0, 1]);
        }
      } else {
        // Keep the shadow joint at the back of each return. The
        // two close stations either side keep the stone faces flat.
        const depth = 0.34;
        stations.push([t - 0.48, 0, 1], [t - 0.31, 0, 0.96], [t - 0.27, 0.04, 0.84],
          [t - 0.11, depth, 0.37], [t + 0.11, depth, 0.37],
          [t + 0.27, 0.04, 0.84], [t + 0.31, 0, 0.96], [t + 0.48, 0, 1]);
      }
    }
    stations.push([half, 0, 1]);
    // Return the skirt behind the door frame instead of running
    // its sloped metal face through the lower part of the opening.
    const entry = bow && end && side < 0;
    if (entry) {
      for (const t of [doorLeft - 0.04, doorLeft, doorRight, doorRight + 0.04]) stations.push([t, 0, 1]);
      stations.sort((a, b) => a[0] - b[0]);
    }
    const g = new THREE.PlaneGeometry(1, 1, stations.length - 1, section.length - 1);
    const colors = [], { position: p, uv } = g.attributes;
    for (const [level, out, light, soffit = light] of section) {
      // The joints die into the continuous coping and splayed foot.
      const relief = THREE.MathUtils.smoothstep(level, TERRACE + 0.83, TERRACE + 1.44)
        * THREE.MathUtils.smoothstep(head - level, 0.23, 0.52);
      // Spread the camber over the upper courses so the top stones
      // stay close to the depth of those below.
      const camber = THREE.MathUtils.smoothstep(level, TERRACE + 1.44, head - 0.23);
      let run = 0, prev;
      for (const [t, recess, tone] of stations) {
        const offset = Math.abs(t) === half ? t + Math.sign(t) * out : t;
        const inset = recess * relief;
        const depth = entry && t >= doorLeft && t <= doorRight && level < TERRACE + 0.78 ? 0.12 : out;
        const u = side * (end ? a + depth - inset : offset);
        const v = side * (end ? -offset : b + out - inset);
        const y = level + camber * crownAt(v);
        // Carry the vertical grain of the lower travertine up the
        // loft. Measure along each return to avoid stretching the cut.
        const index = colors.length / 3;
        const px = span(u, v, y);
        if (prev) run += Math.hypot(px - prev[0], v - prev[1]);
        prev = [px, v];
        p.setXYZ(index, px, y, v);
        // Keep the mineral grain plumb. A longer cut on the loft
        // avoids the same vertical stripe repeating in every bay.
        uv.setXY(index, run / (bow ? 4.6 : 5.8), y / 3.8);
        // Keep the mineral bands vertical through the arch. The two
        // end walls take a little more sky than the long side returns.
        const cut = Math.floor(count * (t / half + 1) / 2);
        const wash = (end && bow ? 0.96 : 0.91) + 0.047 * Math.cos(cut * 4.1)
          + 0.033 * Math.sin(y * 2.1 + t * 0.32);
        const foot = THREE.MathUtils.smoothstep(y, TERRACE, TERRACE + 1.85);
        const reveal = street ? setback(v, y) / RECESS : 0;
        // Shade the underside of the projection only within the fold.
        const exposure = street ? THREE.MathUtils.lerp(light, soffit, fold(v)) : light;
        // The short wings flank the stage. The higher loft blocks
        // the sky at each return, right down to the flashing.
        const corner = bow && end && side > 0 ? 1 - THREE.MathUtils.smoothstep(
          Math.abs(v) - stageHalf, 0, 3.15) : 0;
        const k = exposure * (1 - relief * (1 - tone)) * wash * (0.43 + 0.57 * foot)
          * (1 - reveal * 0.28) * (1 - 0.36 * corner);
        // Cooler reflected light below the coping and in the folds.
        if (bow && level < TERRACE + 0.78) {
          colors.push(k * metal.r, k * metal.g, k * metal.b);
        } else colors.push(k * (0.96 - 0.09 * reveal), k * 0.91, k * (0.84 + 0.06 * reveal));
      }
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    g.computeVertexNormals();
    panels.add(g, x, 0, z);
  }
  for (const side of [-1, 1]) {
    screen(side, true);
    screen(side, false);
    coping(side, true);
    coping(side, false);
  }
  if (bow) {
    for (const side of [-1, 1]) {
      // The dark vertical closures are visible against the sky at
      // both ends of the crown. Turn the metal round the corner and
      // bury its lower end in the skirt.
      const v = side * (b - 0.11);
      piece(panels, -a - 0.27, -a + 0.08, v - 0.32, v + 0.32,
        TERRACE + 0.44, top - 0.074, false, true, FRONTAGE.slate);
      piece(panels, -a, -a + 0.54, side * b - 0.22, side * b + 0.22,
        TERRACE + 0.44, top - 0.074, false, true, FRONTAGE.slate);
    }
  }

  // Lay the rolls on the curved surface itself. A graduated edge band
  // follows the parapet, so the perimeter stays the same width even
  // where the western wall sweeps outward over the foyer.
  // Sample the changes of slope at the high point, the edges of the
  // slab walks and the two collectors, including their narrow beds.
  const rows = [0];
  // Fold the leading edge of each metre-wide sheet over its
  // neighbour downslope. Carry the same seams through the UVs and
  // normals instead of interpolating one tint over several rolls.
  const fieldEnd = b - 2.42;
  for (let i = 1; i < fieldEnd - 0.12; i++) {
    if (bow) rows.push(i - 0.07);
    rows.push(i);
    if (bow) rows.push(i + 0.04);
  }
  rows.push(fieldEnd);
  rows.push(b - 2.03, b - 1.93, b - 1.71, b - 1.61, b - 1.38, b - 0.54, b);
  const stations = [...rows.slice(1).reverse().map(v => -v), ...rows];
  const runs = 2 * Math.ceil(a / (bow ? 2.2 : 1));
  const surface = new THREE.PlaneGeometry(w, d, runs, stations.length - 1).rotateX(-Math.PI / 2);
  const p = surface.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i), v = stations[Math.floor(i / (surface.parameters.widthSegments + 1))];
    // The two falls drain to shallow channels inside the perimeter
    // walk. The loft drains across the short axis between its hatches.
    const px = span(u, v);
    const fall = bow ? 0 : 0.058 * (1 - Math.abs(px) / a);
    const trough = 1 - THREE.MathUtils.smoothstep(Math.abs(b - Math.abs(v) - 1.82), 0.11, 0.21);
    const lap = bow && v !== 0 && Number.isInteger(v) && Math.abs(v) < fieldEnd ? 0.018 : 0;
    p.setXYZ(i, px, top - 0.31 + crownAt(v) + fall + lap - 0.09 * trough, v);
  }
  surface.computeVertexNormals();
  membrane(decks, surface, x, 0, z, !!bow, (u, v) => {
    const edge = Math.min(b - Math.abs(v), span(a, v) - u, u - span(-a, v));
    const light = THREE.MathUtils.smoothstep(edge, 0, 2.8);
    // The broad field falls into parallel drainage strips at the
    // two low sides, just inside the perimeter walk.
    const gutter = 1 - THREE.MathUtils.smoothstep(Math.abs(b - Math.abs(v) - 1.82), 0.11, 0.57);
    // Broad differences in the finish of the two falls, with a
    // lighter crown and darker runs where they meet the collectors.
    const field = bow ? 1.09 + 0.37 * Math.cos(v * Math.PI / d) ** 4 : 1.43;
    // The long seams run from the bowed front to the stage.
    // Keep their centre lines parallel even as the end sweeps out.
    const across = bow ? v : u;
    const roll = 0.056 * Math.sin(across * 1.4) + 0.049 * Math.cos(across * 0.76)
      + 0.034 * Math.sin(0.19 * u - 0.28 * v);
    // Carry the shade from the taller stage across the sloping roof.
    // Fade out beyond the two jambs, leaving the shoulders exposed.
    const loft = bow ? 1 - THREE.MathUtils.smoothstep(Math.hypot(Math.max(0, a - LAP - u),
      Math.max(0, Math.abs(v) - stageHalf)), 0.2, 4.2) : 0;
    // The darker cap sheet is laid across the auditorium in long
    // runs. Break the finish at the staggered ends of replacement rolls.
    const run = Math.floor(Math.abs(across) - 0.01);
    const end = Math.floor((u + 4.1 * run) / 11.8);
    const overlap = bow ? 0.09 * Math.sin(5.42 * run + 3.8 * end) : 0;
    return (field + roll + overlap) * (0.48 + 0.52 * light) * (1 - 0.64 * gutter) * (1 - 0.57 * loft);
  });

  // Slab walks around the upper membrane and the foot of the drum.
  // Split the courses at their real joints rather than tiling a box
  // across the curve. Stop the lower walk at the stage returns.
  function paving(inset, width, height, follow) {
    const slab = (l, r, start, end) => piece(panels, l, r, start, end, height - 0.16, height,
      follow, follow, follow ? FRONTAGE.roofs[2] : FRONTAGE.roofs[1]);
    const dx = a - inset, dz = b - inset;
    const pitch = follow ? 1.52 : 0.96, joint = follow ? 0.026 : 0.075;
    const n = Math.round(2 * dz / pitch), m = Math.round(2 * (dx - width) / pitch);
    for (const side of [-1, 1]) {
      const u = side * (dx - width / 2), v = side * (dz - width / 2);
      if (follow || side === (bow ? -1 : 1)) {
        for (let i = 0; i < n; i++) {
          const start = -dz + i * 2 * dz / n;
          slab(u - width / 2, u + width / 2, start + joint, start + 2 * dz / n - joint);
        }
      }
      for (let i = 0; i < m; i++) {
        const length = 2 * (dx - width) / m, start = width - dx + i * length;
        // At deck level the fly loft meets the auditorium instead of
        // running its slab walk through the adjoining screen.
        const left = !follow && !bow ? Math.max(start, -a + LAP + 0.24) : start;
        if (start + length - left > 2 * joint)
          slab(left + joint, start + length - joint, v - width / 2, v + width / 2);
      }
    }
  }
  paving(0.66, 0.73, top - 0.236, true);
  paving(bow ? -1.12 : -1.48, 0.72, TERRACE + 0.072, false);

  // The access opening faces the lower terrace, just south of the
  // centre line of the bowed end. Its threshold sits on the slab walk.
  if (bow) {
    const left = doorLeft, right = doorRight;
    piece(trim, -a - 0.69, -a, left, right, TERRACE - 0.04, TERRACE + 0.093, false, false);
    piece(trim, -a - 0.29, -a, left, right, TERRACE + 0.06, TERRACE + 2.42, false, false);
    piece(panels, -a - 0.31, -a - 0.28, left + 0.09, right - 0.09,
      TERRACE + 0.1, TERRACE + 2.32, false, false, FRONTAGE.stationBrick);
    piece(shade, -a - 0.38, -a, left, right, TERRACE + 2.42, TERRACE + 2.57, false, false);
  }

  // Follow the bowed wall with the contact shade on the lower deck.
  const contour = pad => {
    // Fan the concave loft shadow from midspan of the straight back
    // wall so the triangles stay inside both splayed shoulders.
    if (!bow) return [
      [-a - pad, 0], [-a - pad, -b - pad], [a + pad, -b - pad],
      ...folds.map(v => [span(a, v, TERRACE) + pad, v]), [a + pad, b + pad], [-a - pad, b + pad],
    ];
    const points = [[a + pad, -b - pad], [a + pad, b + pad]];
    const n = 20;
    for (let i = 0; i <= n; i++) {
      const v = b * (1 - 2 * i / n);
      points.push([span(-a, v) - pad, v * (b + pad) / b]);
    }
    return points;
  };
  shadows.patch(x, TERRACE, z, 0, [[contour(0.86), 0.52], [contour(1.37), 0.22], [contour(3.1), 0]]);
}

export function hallRoof(structure, { x, z, w, d, stageInset }, shadows) {
  const { group, shade, trim, caps, decks, panels } = structure;
  // The loft takes about a fifth of the roof length in the aerial
  // view. Hold its projecting shoulders over the street wall and
  // let the wider auditorium wrap behind it at the pool end.
  const sw = w * 0.204, sd = d * 0.458;
  const face = x + w / 2 - stageInset + RECESS - sw;
  // In the pool elevation the bowed wall spans just under three
  // fifths of the visible cornice. Set the spring line high enough
  // to clear the beam, keeping the rise of the barrel shallow.
  const front = x - w * 0.294, joint = face + LAP;
  const width = joint - front, depth = d * 0.718;
  const crown = ROOF + 6.36, rise = 0.38, bow = w * 0.034;
  const sx = face + sw / 2, top = STAGE_TOP - 0.18;
  const sweep = barrelSection(depth / 2, bow);

  // The pale lower deck falls to collectors behind the outer cornice.
  // Turn the sheet runs across the barrel and follow each pier bay
  // with a shallow drainage valley along the two long edges.
  parapet(panels, x, z, w, d);
  shade.box(w - 0.84, 0.13, d - 0.84, x, TERRACE - 0.26, z);
  const terrace = new THREE.PlaneGeometry(w - 0.84, d - 0.84, 90, 70).rotateX(-Math.PI / 2);
  const distance = (u, v) => Math.min(w / 2 - Math.abs(u), d / 2 - Math.abs(v));
  // Pairs of shallow diagonal falls meet at the outlets between
  // piers. Carry the same low lines into the finish of the sheet.
  const valley = (u, v) => {
    const along = w / 2 - Math.abs(u) < d / 2 - Math.abs(v);
    const pitch = along ? (d - 5.2) / 7 : (w - 5.2) / 9;
    const bay = (along ? v : u) / pitch;
    const run = Math.abs(bay - Math.round(bay)) * pitch;
    const edge = distance(u, v);
    return Math.max(0, 1 - Math.abs(edge - 1.48 - 0.54 * run) / 4.6) * (1 - 0.14 * run);
  };
  const vertices = terrace.attributes.position;
  for (let i = 0; i < vertices.count; i++) {
    const u = vertices.getX(i), v = vertices.getZ(i);
    const edge = distance(u, v);
    const fall = 1 - THREE.MathUtils.smoothstep(edge, 1.2, 7.8);
    vertices.setY(i, -0.047 * fall - 0.067 * valley(u, v));
  }
  terrace.computeVertexNormals();
  membrane(decks, terrace, x, TERRACE, z, false, (u, v) => {
    const light = THREE.MathUtils.smoothstep(distance(u, v), 0.4, 2.7);
    // Cool the deck under the tall stage returns. Measure from the
    // actual corners so the shade falls away around the new setback.
    const gap = Math.hypot(Math.max(0, Math.abs(x + u - sx) - sw / 2),
      Math.max(0, Math.abs(v) - sd / 2));
    // The pool-facing wall shades a curved band. Use the distance
    // to the two returns beyond the ends of the circular segment.
    const end = front - sweep(Math.min(depth / 2, Math.abs(v)));
    const barrel = Math.hypot(Math.max(0, end - x - u, x + u - joint),
      Math.max(0, Math.abs(v) - depth / 2));
    const exposure = THREE.MathUtils.smoothstep(Math.min(gap, barrel), 0.55, 5.6);
    const sheet = 0.08 * Math.sin(u * 1.33) + 0.09 * Math.cos(u * 0.92);
    const streak = Math.sin(u * 0.67 + 0.25 * Math.sin(v * 0.46)) * Math.cos(v * 0.29);
    return (1.94 + sheet + 0.19 * streak + 0.11 * Math.sin(v * 0.42 + u * 0.23))
      * (0.66 + 0.34 * light) * (0.46 + 0.54 * exposure) * (1 - 0.58 * valley(u, v));
  });

  enclosure(structure, decks, shadows, {
    x: joint - width / 2, z, w: width, d: depth, top: crown, bow, rise, stageHalf: sd / 2,
  });

  // Turn the metal up the wall at the junction, following the barrel.
  enclosure(structure, decks, shadows, { x: sx, z, w: sw, d: sd, top });
  const crownAt = barrelSection(depth / 2, rise);
  const flashing = new THREE.BoxGeometry(0.36, 0.52, sd - 0.26, 1, 1, 40);
  const p = flashing.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + crownAt(p.getZ(i)));
  flashing.computeVertexNormals();
  trim.add(flashing, face + 0.03, crown - 0.12, z);

  // Seat each bank of smoke hatches on the two falls of the fly
  // roof. Two pitched leaves meet above an insulated raised curb.
  for (let i = -1; i <= 1; i++) {
    for (let j = -1; j <= 1; j++) {
      const px = sx + i * sw * 0.263, pz = z + j * sd * 0.263;
      const sill = top - 0.31 + 0.058 * (1 - Math.abs(px - sx) / (sw / 2));
      trim.box(2.14, 0.14, 3.85, px, sill - 0.04, pz);
      shade.pier(px, pz, 0, [
        [sill + 0.1, 1.98, 3.71], [sill + 0.24, 1.98, 3.71], [STAGE_TOP - 0.083, 0.04, 3.71],
      ]);
      for (const side of [-1, 1]) {
        const leaf = new THREE.BoxGeometry(1.04, 0.073, 3.8);
        const vertices = leaf.attributes.position;
        for (let k = 0; k < vertices.count; k++) {
          const t = 0.5 + side * vertices.getX(k) / 1.04;
          vertices.setY(k, vertices.getY(k) + THREE.MathUtils.lerp(STAGE_TOP - 0.061, sill + 0.256, t));
        }
        leaf.computeVertexNormals();
        caps.add(leaf, px + side * 0.52, 0, pz);
      }
      trim.box(0.063, 0.118, 3.81, px, STAGE_TOP - 0.118, pz);
      shadows.pad(px, sill + 0.014, pz, 2.14, 3.85, 0, 0.85);
    }
  }
  // Low ventilators with folded copper surrounds. Splay the curb
  // into the membrane and pitch the blades into a dark opening.
  function ventBank(px, pz, count, y = TERRACE) {
    const length = count * 2.64, width = 1.51;
    const curb = casting([
      [-0.14, length + 0.24, width + 0.24, 0, 0],
      [0.06, length, width, 0, 0],
      [0.17, length, width, 0, 0],
      [0.19, length + 0.09, width + 0.09, 0, 0],
    ], 0.06, [0.35, 0.65, 0.94, 1.2]);
    const tint = curb.attributes.color;
    for (let i = 0; i < tint.count; i++) {
      const k = tint.getX(i);
      tint.setXYZ(i, k * metal.r, k * metal.g, k * metal.b);
    }
    panels.add(curb, px, y, pz);
    trim.box(length - 0.26, 0.07, width - 0.23, px, y + 0.13, pz);
    for (let i = 0; i < count * 7; i++) {
      const u = (length - 0.3) * ((i + 0.5) / (count * 7) - 0.5);
      const blade = new THREE.BoxGeometry(0.26, 0.034, width - 0.25).rotateZ(0.52);
      shade.add(blade, px + u, y + 0.25, pz);
    }
    if (y === TERRACE) shadows.pad(px, y, pz, length, width, 0, 0.82);
  }
  for (const side of [-1, 1]) {
    const pz = z + side * (d / 2 - 3.32);
    // Two vents along the pool edge run back from the parapet.
    for (const inset of [3.8, 10.24])
      ventBank(x - w / 2 + 4.1, z + side * (d / 2 - inset), 1);
    ventBank(x + 0.36 * w, pz, 1);
    ventBank(sx, z + side * (sd / 2 + 2.64), 2);
  }
  const offset = depth / 2 - 3.4;
  ventBank(joint - 3.1, z - offset, 1, crown + crownAt(offset) - 0.31);
  group.add(decks.mesh(roofDeck(), 'Chrysler roof decks'));
}
