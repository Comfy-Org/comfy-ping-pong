import * as THREE from 'three';
import { FRONTAGE, roofDeck, transitAluminium } from '../materials.js';
import { Parts } from './parts.js';
import { ROOF } from './HallColonnade.js';

export const STAGE_TOP = 28.65;
const TERRACE = ROOF - 0.31;

// Keep a metre-wide roll on all three roofs. A single UV square on
// each box stretched the joints to three different scales. Run the
// sheets down the barrel slope, across the surrounding flat terrace.
function membrane(decks, g, x, y, z, cross, tone) {
  const { position, uv } = g.attributes;
  const light = [];
  for (let i = 0; i < position.count; i++) {
    const u = position.getX(i), v = position.getZ(i);
    uv.setXY(i, (cross ? v : u) / 32, (cross ? u : v) / 32);
    const k = tone(u, v);
    light.push(k, k, k);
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
function enclosure({ panels, shade, trim }, decks, metal, shadows, { x, z, w, d, top, bow = 0, rise = 0, stageHalf = 0 }) {
  const a = w / 2, b = d / 2;
  // A circular segment across the clear span. The vertical tangents
  // of the front wall follow their own, much tighter radius in plan.
  const crownAt = barrelSection(b, rise);
  // Sweep the plaza wall in plan independently of the much flatter
  // roof section. Keep the wall thickness constant through its returns.
  const sweepAt = barrelSection(b, bow);
  const span = (u, v) => {
    if (!bow) return u;
    return u - sweepAt(v) * THREE.MathUtils.smoothstep(a - u, 0, w - 1.6);
  };
  function piece(batch, left, right, from, to, base, head, curveBase = false, curveHead = true, tint) {
    const slices = bow ? Math.max(1, Math.ceil((to - from) / 0.75)) : 1;
    const g = new THREE.BoxGeometry(right - left, 1, to - from, 1, 1, slices);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const u = (left + right) / 2 + p.getX(i), v = (from + to) / 2 + p.getZ(i);
      const y = p.getY(i) > 0 ? head + (curveHead ? crownAt(v) : 0) : base + (curveBase ? crownAt(v) : 0);
      p.setXYZ(i, span(u, v), y, v);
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

  const leftJamb = 3.27, rightJamb = 4.58;
  function rim(batch, width, offset, base, head, curved) {
    const outer = offset + width / 2;
    for (const side of [-1, 1]) {
      const u = side * (a + offset), v = side * (b + offset);
      const along = (from, to) => piece(batch, u - width / 2, u + width / 2, from, to, base, head, curved, curved);
      // Only the level plinth meets the door. The curved head runs through.
      if (bow && side < 0 && !curved) {
        along(-b - outer, leftJamb);
        along(rightJamb, b + outer);
      } else along(-b - outer, b + outer);
      piece(batch, -a - outer + width, a + outer - width, v - width / 2, v + width / 2, base, head, curved, curved);
    }
  }

  // Continuous stone around the auditorium, with the same bowed
  // leading edge as the membrane. At the stage the wall rises from
  // a battered base and divides into broad leaves with deep reveals.
  // Mitre the four faces at each change in the wall section.
  const head = top - 0.15;
  // Courses below the spring line stay level. The top stones take
  // up the changing height under the curved cap. Use narrow, recessed
  // beds in the same mesh so the shaded joints follow both sweeps.
  const plinth = bow ? 0.23 : 0.58;
  const section = [
    [head, 0.19, 0.39], [head - 0.14, 0.19, 0.65], [head - 0.23, 0.16, 1],
  ];
  // The tall stage box has a separate upper course. Step its
  // lower wall back under the cap and flare the foot to the deck.
  if (!bow) section.push([head - 0.88, 0.16, 1], [head - 0.98, -0.09, 0.37]);
  const face = bow ? 0.16 : -0.09;
  const courses = bow ? 3 : 5;
  for (let i = 1; i < courses; i++) {
    const y = THREE.MathUtils.lerp(head, TERRACE + 1.44, i / courses);
    section.push([y + 0.04, face, 1], [y, face - 0.022, 0.53], [y - 0.04, face, 0.95]);
  }
  // The last level bed joint is also the lintel of the roof access.
  const lintel = section.length - 1;
  section.push([TERRACE + 1.44, face, 1], [TERRACE + 0.74, plinth, 0.93],
    [TERRACE + 0.42, plinth, 0.67], [TERRACE + 0.31, 0.04, 0.42]);

  // Turn the same mitre through the cladding and the folded green
  // coping. Both surfaces follow the barrel in elevation and in plan.
  function station(side, end, half, t, out, recess = 0) {
    const offset = Math.abs(t) === half ? t + Math.sign(t) * out : t;
    const u = side * (end ? a + out - recess : offset);
    const v = side * (end ? -offset : b + out - recess);
    return [span(u, v), v];
  }

  // Inboard upstand, sloped top, drip fold and undercut. Put each
  // raised lap halfway between stone joints or directly over one.
  function flashing(side, end, half, count) {
    const profile = [
      [-0.382, -0.284, 0.02, 0.58], [-0.382, -0.041, 0.21, 0.87],
      [-0.357, -0.018, 0.24, 1.08], [0.249, 0, 0.76, 1],
      [0.286, -0.028, 0.8, 1.18], [0.286, -0.118, 0.9, 0.86],
      [0.302, -0.141, 0.93, 1.07], [0.269, -0.146, 0.96, 0.49],
      [0.228, -0.109, 0.98, 0.44],
    ];
    const n = count * 2, pitch = half * 2 / n;
    const breaks = [[-half, 0]];
    for (let i = 1; i < n; i++) {
      const t = i * pitch - half;
      breaks.push([t - 0.026, 0], [t - 0.012, 0.024], [t + 0.012, 0.024], [t + 0.026, 0]);
    }
    breaks.push([half, 0]);
    const g = new THREE.PlaneGeometry(1, 1, breaks.length - 1, profile.length - 1);
    const { position, uv } = g.attributes, colors = [];
    const tint = new THREE.Color(FRONTAGE.patina);
    for (const [out, y, across, light] of profile) {
      for (const [t, lap] of breaks) {
        const [u, v] = station(side, end, half, t, out + (out > 0.26 ? lap : 0));
        const k = colors.length / 3;
        position.setXYZ(k, u, top + crownAt(v) + y + (y > -0.05 ? lap : 0), v);
        uv.setXY(k, (t + half) / pitch, across);
        const tone = light * (lap ? 0.82 : 1);
        colors.push(tint.r * tone, tint.g * tone, tint.b * tone);
      }
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    const folded = g.toNonIndexed();
    folded.computeVertexNormals();
    metal.add(folded, x, 0, z);
  }

  function screen(side, end) {
    const half = end ? b : a;
    const leaves = bow ? 1 : end ? 3 : 2;
    const panelsPerLeaf = Math.round(2 * half / leaves / 2.4);
    const count = panelsPerLeaf * leaves, pitch = 2 * half / count;
    flashing(side, end, half, count);
    const stations = [[-half, 0, 1]];
    for (let i = 1; i <= count; i++) {
      // Keep the chord short across the bowed wall, including the last
      // stone on each side. Recess the full expansion joints on the loft.
      const t = half * (2 * i / count - 1);
      if (bow && end) stations.push([t - pitch * 0.67, 0, 1], [t - pitch * 0.33, 0, 1]);
      if (i === count) break;
      if (i % panelsPerLeaf) {
        stations.push([t - 0.031, 0, 1], [t, 0.006, 0.68], [t + 0.031, 0, 1]);
      } else {
        stations.push([t - 0.22, 0, 1], [t - 0.09, 0, 0.89],
          [t - 0.05, 0.24, 0.26], [t + 0.05, 0.24, 0.26],
          [t + 0.09, 0, 0.89], [t + 0.22, 0, 1]);
      }
    }
    stations.push([half, 0, 1]);
    const doorway = bow && end && side < 0;
    if (doorway) {
      stations.push([leftJamb, 0, 0.84], [rightJamb, 0, 0.84]);
      stations.sort((l, r) => l[0] - r[0]);
    }
    const cols = stations.length - 1;
    const g = new THREE.PlaneGeometry(1, 1, cols, section.length - 1);
    if (doorway) {
      // Cut complete quads down to the foot of the battered plinth.
      // Keep the course above continuous across the opening.
      const indices = [];
      for (let i = 0; i < g.index.count; i += 6) {
        const col = i / 6 % cols;
        if (i >= lintel * cols * 6 && stations[col][0] >= leftJamb && stations[col][0] < rightJamb) continue;
        indices.push(...g.index.array.subarray(i, i + 6));
      }
      g.setIndex(indices);
    }
    const colors = [], { position: p, uv } = g.attributes;
    for (const [row, [level, out, light]] of section.entries()) {
      for (const [t, recess, tone] of stations) {
        const [u, v] = station(side, end, half, t, out, recess);
        const y = level + (row < 3 ? crownAt(v) : 0);
        // Bed the long cuts horizontally, measuring along the face
        // even where the reveal normals turn through a right angle.
        const index = colors.length / 3;
        p.setXYZ(index, u, y, v);
        uv.setXY(index, (y + 0.065 * Math.sin(t * 0.36)) / 5.6, (t + side * recess) / 3.9);
        const cut = Math.floor(count * (t / half + 1) / 2);
        const wash = 0.92 + 0.076 * Math.cos(cut * 4.1 + row * 0.64) + 0.026 * Math.sin(t * 1.3);
        const foot = THREE.MathUtils.smoothstep(y, TERRACE, TERRACE + 1.85);
        const k = light * tone * wash * (0.64 + 0.36 * foot);
        // The warm cut stone continues above the cooler concrete cornice.
        colors.push(k, k * 0.96, k * 0.88);
      }
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    g.computeVertexNormals();
    panels.add(g, x, 0, z);
  }
  for (const side of [-1, 1]) {
    screen(side, true);
    screen(side, false);
  }
  rim(trim, 0.41, -0.14, TERRACE, TERRACE + 0.32, false);
  rim(shade, 0.61, -0.055, head, top - 0.074, true);
  rim(shade, 0.25, -0.43, top - 0.37, top - 0.12, true);

  // Lay the rolls on the curved surface itself. A graduated edge band
  // follows the parapet, so the perimeter stays the same width even
  // where the western wall sweeps outward over the foyer.
  const surface = new THREE.PlaneGeometry(w, d, Math.ceil(w), Math.ceil(d)).rotateX(-Math.PI / 2);
  const p = surface.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i), v = p.getZ(i);
    // The two falls drain to shallow channels inside the perimeter
    // walk. The loft drains across the short axis between its hatches.
    const fall = bow ? 0 : 0.058 * (1 - Math.abs(u) / a);
    const trough = Math.max(0, 1 - Math.abs(b - Math.abs(v) - 1.85));
    p.setXYZ(i, span(u, v), top - 0.31 + crownAt(v) + fall - 0.07 * trough, v);
  }
  surface.computeVertexNormals();
  membrane(decks, surface, x, 0, z, true, (u, v) => {
    const edge = Math.min(b - Math.abs(v), a - u, u - span(-a, v));
    const light = THREE.MathUtils.smoothstep(edge, 0, 2.8);
    // The broad field falls into parallel drainage strips at the
    // two low sides, just inside the perimeter walk.
    const gutter = Math.max(0, 1 - Math.abs(b - Math.abs(v) - 1.8) / 1.1);
    // Broad differences in the finish of the two falls, with a
    // lighter crown and darker runs where they meet the collectors.
    const field = bow ? 0.69 + 0.39 * Math.cos(v * Math.PI / d) ** 4 : 1.41;
    const roll = 0.094 * Math.sin(v * 1.4 + u * 0.12) + 0.056 * Math.cos(u * 0.76 - v * 2.5)
      + 0.092 * Math.cos(v * 0.56 + u * 0.04) * Math.sin(u * 0.26);
    const lap = 0.056 * Math.cos(1.98 * u) + 0.068 * Math.sin(0.8 * u + 0.08 * v);
    // Carry the shade from the taller stage across the sloping roof.
    // Fade out beyond the two jambs, leaving the shoulders exposed.
    const loft = bow ? 1 - THREE.MathUtils.smoothstep(Math.hypot(a - u,
      Math.max(0, Math.abs(v) - stageHalf)), 0.2, 4.2) : 0;
    return (field + roll + lap) * (0.48 + 0.52 * light) * (1 - 0.32 * gutter) * (1 - 0.57 * loft);
  });

  // Slab walks around the upper membrane and the foot of the drum.
  // Split the courses at their real joints rather than tiling a box
  // across the curve. Stop the lower walk at the stage returns.
  function paving(inset, width, height, follow) {
    const dx = a - inset, dz = b - inset;
    const n = Math.round(2 * dz / 1.52), m = Math.round(2 * (dx - width) / 1.52);
    for (const side of [-1, 1]) {
      const u = side * (dx - width / 2), v = side * (dz - width / 2);
      if (follow || side === (bow ? -1 : 1)) {
        for (let i = 0; i < n; i++) {
          const start = -dz + i * 2 * dz / n;
          piece(shade, u - width / 2, u + width / 2, start + 0.026, start + 2 * dz / n - 0.026,
            height - 0.16, height, follow, follow);
        }
      }
      for (let i = 0; i < m; i++) {
        const length = 2 * (dx - width) / m, start = width - dx + i * length;
        piece(shade, start + 0.026, start + length - 0.026, v - width / 2, v + width / 2,
          height - 0.16, height, follow, follow);
      }
    }
  }
  paving(0.66, 0.73, top - 0.236, true);
  paving(bow ? -1.22 : -1.58, 0.9, TERRACE + 0.072, false);

  // The access opening faces the lower terrace, just south of the
  // centre line of the bowed end. Its threshold sits on the slab walk.
  if (bow) {
    const head = section[lintel][0], sill = TERRACE + 0.112;
    const jamb = (batch, outer, inner, l, r, low, high, tint) =>
      piece(batch, -a - outer, -a - inner, l, r, low, high, false, false, tint);
    // The returns meet the widest projection of the stone. Set the
    // painted leaf behind the door stop, above a full-depth saddle.
    jamb(trim, -0.088, -0.14, leftJamb + 0.084, rightJamb - 0.084, sill, head - 0.098);
    jamb(metal, -0.064, -0.088, leftJamb + 0.101, rightJamb - 0.101,
      sill + 0.014, head - 0.116, FRONTAGE.stationBrick);
    for (const l of [leftJamb, rightJamb - 0.084]) {
      jamb(trim, 0.244, -0.11, l, l + 0.084, sill, head - 0.098);
      jamb(shade, 0.258, 0.24, l + 0.008, l + 0.076, sill, head - 0.098);
    }
    jamb(trim, 0.242, -0.11, leftJamb, rightJamb, head - 0.098, head);
    jamb(shade, 0.32, -0.11, leftJamb, rightJamb, TERRACE - 0.02, sill);
    jamb(shade, 0.316, 0.133, leftJamb - 0.074, rightJamb + 0.074, head, head + 0.082);
  }

  // Follow the bowed wall with the contact shade on the lower deck.
  const contour = pad => {
    const points = [[a + pad, -b - pad], [a + pad, b + pad]];
    const n = bow ? 20 : 1;
    for (let i = 0; i <= n; i++) {
      const v = b * (1 - 2 * i / n);
      points.push([span(-a, v) - pad, v * (b + pad) / b]);
    }
    return points;
  };
  shadows.patch(x, TERRACE, z, 0, [[contour(0.86), 0.52], [contour(1.37), 0.22], [contour(3.1), 0]]);
}

export function hallRoof(structure, { x, z, w, d }, shadows) {
  const { group, shade, trim, caps, decks } = structure;
  const metal = new Parts();
  // The pale lower deck falls to collectors behind the outer cornice.
  // Turn the sheet runs across the barrel and follow each pier bay
  // with a shallow drainage valley along the two long edges.
  shade.box(w - 0.84, 0.13, d - 0.84, x, TERRACE - 0.22, z);
  const terrace = new THREE.PlaneGeometry(w - 0.84, d - 0.84, 72, 60).rotateX(-Math.PI / 2);
  const distance = (u, v) => Math.min(w / 2 - Math.abs(u), d / 2 - Math.abs(v));
  const vertices = terrace.attributes.position;
  for (let i = 0; i < vertices.count; i++) {
    const u = vertices.getX(i), v = vertices.getZ(i);
    const edge = distance(u, v);
    const bay = Math.cos(Math.PI * u * 9 / (w - 5.2)) ** 2;
    const fall = 1 - THREE.MathUtils.smoothstep(edge, 1, 6.5);
    vertices.setY(i, -0.085 * fall * (0.68 + 0.32 * bay));
  }
  terrace.computeVertexNormals();
  membrane(decks, terrace, x, TERRACE, z, false, (u, v) => {
    const light = THREE.MathUtils.smoothstep(distance(u, v), 0.4, 2.7);
    const across = Math.abs(u) > w / 2 - 11 ? v : u;
    const sheet = 0.17 * Math.sin(across * 1.33) + 0.11 * Math.cos(across * 0.92);
    return (1.74 + sheet + 0.09 * Math.sin(v * 0.42 + u * 0.23)) * (0.5 + 0.5 * light);
  });

  // Proportions from the plaza aerial, using the rectangular cornice
  // as datum. The bowed wall is well behind the pool-side arcade.
  // The long arc is mostly in plan. Keep the crown shallow in
  // elevation so the band reads almost level across the pool.
  const joint = x + w * 0.224;
  const width = w * 0.536;
  const crown = ROOF + 4.31, depth = d * 0.704, rise = 0.48;
  const sd = d * 0.476;
  enclosure(structure, decks, metal, shadows, {
    x: joint - width / 2, z, w: width, d: depth, top: crown, bow: 3.14, rise, stageHalf: sd / 2,
  });

  // Leave the wider fly roof a narrow terrace at the boulevard end.
  // A lower saddle closes the joint between the two independently
  // flashed walls. Its sloping top follows the barrel, including the
  // exposed shoulders either side of the stage.
  const sw = w * 0.222, gap = 1.02;
  const sx = joint + gap + sw / 2, top = STAGE_TOP - 0.09;
  enclosure(structure, decks, metal, shadows, { x: sx, z, w: sw, d: sd, top });
  const crownAt = barrelSection(depth / 2, rise);
  const saddle = new THREE.BoxGeometry(gap + 0.78, 1, sd - 0.64, 1, 1, 36);
  const p = saddle.attributes.position;
  for (let i = 0; i < p.count; i++) {
    p.setY(i, p.getY(i) < 0 ? TERRACE - 0.05 : crown - 0.18 + crownAt(p.getZ(i)));
  }
  saddle.computeVertexNormals();
  trim.add(saddle, joint + gap / 2, 0, z);

  // Three banks of low twin-leaf smoke vents. The long ridges run
  // parallel to the stage wall and meet at a narrow standing seam.
  for (let i = -1; i <= 1; i++) {
    for (let j = -1; j <= 1; j++) {
      const px = sx + i * sw * 0.288, pz = z + j * sd * 0.285;
      const sill = top - 0.31;
      trim.box(1.63, 0.1, 3.31, px, sill, pz);
      shade.box(1.52, 0.12, 3.2, px, sill + 0.1, pz);
      for (const side of [-1, 1]) {
        caps.pier(px, pz, 0, [
          [sill + 0.22, 0.83, 3.25, side * 0.425],
          [STAGE_TOP, 0.055, 3.25, side * 0.0375],
        ]);
      }
      shadows.pad(px, sill + 0.06, pz, 1.63, 3.31, 0, 0.76);
    }
  }
  // The ventilators sit near the edges of the flat roof. One smaller
  // bank sits on the barrel itself, with its sill let into the slope.
  function ventBank(px, pz, count, y = TERRACE) {
    const length = count * 2.64;
    shade.box(length, 0.42, 1.73, px, y - 0.1, pz);
    trim.box(length - 0.28, 0.09, 1.44, px, y + 0.31, pz);
    for (let j = 0; j < count * 4; j++) {
      const t = px + (j + 0.5) * 0.66 - length / 2;
      caps.box(0.17, 0.11, 1.43, t, y + 0.39, pz);
    }
    if (y === TERRACE) shadows.pad(px, y, pz, length, 1.73, 0, 1.17);
  }
  for (const side of [-1, 1]) {
    const pz = z + side * (d / 2 - 3.32);
    ventBank(x - 0.43 * w, pz, 1);
    ventBank(x - 0.36 * w, pz, 1);
    ventBank(x + 0.36 * w, pz, 1);
  }
  ventBank(sx, z + sd / 2 + 3.89, 2);
  const offset = depth / 2 - 3.4;
  ventBank(joint - 3.1, z - offset, 1, crown + crownAt(offset) - 0.31);
  group.add(decks.mesh(roofDeck(), 'Chrysler roof decks'),
    metal.mesh(transitAluminium(), 'Hall roof flashing and access panel'));
}
