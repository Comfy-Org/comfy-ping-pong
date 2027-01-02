import * as THREE from 'three';
import { edgeFrame } from '../frame.js';
import { Flat } from '../geometry.js';
import { STREET } from '../landmarks/Podium.js';
import { FRONTAGE, GREEN_STONE, flagColors, leafTints } from '../materials.js';

export const HALF_FIELD = 1.37, HALF_WALK = 1.54;
export const RIM = 6.25, SECTORS = 96;
const RING = RIM - (HALF_WALK - HALF_FIELD), PITCH = 2 * Math.PI / SECTORS;
const WEDGES = SECTORS / 2, WEDGE_ANGLE = 2 * PITCH;
// Fractional cuts across the outer file of each fan and its matching threshold.
const GRANITE_END = 0.44, SLATE_END = 0.59;
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

// Keep the aggregate's grain continuous through the cut stones. Vertex
// colours are linear multipliers over the same world-mapped stone.
const base = new THREE.Color(GREEN_STONE).toArray();
const tint = color => new THREE.Color(color).toArray().map((c, i) => c / base[i]);
const field = tint(GREEN_STONE), coping = tint(FRONTAGE.cornice);
const band = tint(FRONTAGE.stone), reveal = tint(FRONTAGE.roofs[1]);
const pale = tint(FRONTAGE.lintel), slate = tint(FRONTAGE.slate);
const clay = FRONTAGE.masonry.slice(0, 3).map(tint);

// Distances from the cinema end of the straight walk. The inset
// brick panels share these centres with both rows of seats.
export const seatOffsets = [10.6, 21.1];
const apronWidth = 0.33; // From the outside of the granite frame to the approach flags.
const seatHalf = 1.41; // Outer edge of the granite cheeks on each seat bay.

function contact(shadows, [x, z], [u, v], width, strength) {
  // Keep shade down in the joint. A lifted prop shadow separates from
  // the edge at the low viewing angle along a path.
  const half = Math.hypot(u - x, v - z) / 2;
  const strip = fade => {
    const a = half + fade * 0.35, b = width / 2 + fade;
    return [[-a, -b], [a, -b], [a, b], [-a, b]];
  };
  shadows.patch((x + u) / 2, STREET, (z + v) / 2, Math.atan2(z - v, u - x),
    [[strip(0), strength], [strip(0.024), strength * 0.38], [strip(0.083), 0]], 0.002);
}

export class GreenPaving extends Flat {
  tones = [];
  indices = [];
  openings = new Set();
  banks = [];

  // Continuous bed below the cut stones.
  _tri(...args) {
    const i = this.at.length / 3;
    super._tri(...args);
    this.indices.push(i, i + 1, i + 2);
    this.tones.push(...field, ...field, ...field);
  }

  geometry(tile) {
    const g = super.geometry(tile);
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.tones, 3));
    g.setIndex(this.indices);
    return g;
  }

  // All corners follow the cut, including on tapered stones. Feather
  // the contact shade out of each recessed joint onto the flush face.
  stone(corners, color, tone, bevel = 0.018, height = 0) {
    const rim = this.at.length / 3, n = corners.length, face = rim + n;
    const vertex = (x, y, z, light) => {
      this.at.push(x, y, z);
      this.tones.push(color[0] * light, color[1] * light, color[2] * light);
    };
    for (const [x, z] of corners) vertex(x, -0.005, z, tone * 0.34);
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      let [x, z] = corners[i];
      for (const k of [j, (i + n - 1) % n]) {
        const dx = corners[k][0] - corners[i][0], dz = corners[k][1] - corners[i][1];
        const f = bevel / Math.hypot(dx, dz);
        x += f * dx;
        z += f * dz;
      }
      vertex(x, height, z, tone);
      this.indices.push(rim + i, rim + j, face + j, rim + i, face + j, face + i);
    }
    for (let i = 2; i < n; i++) this.indices.push(face, face + i - 1, face + i);
  }

  // A pair of clay pavers per square, turned a quarter turn at
  // every joint. Stretch the pairs together so each run ends on
  // a full module, even on the splay at the lawn.
  basket(point, count, rows) {
    for (let i = 0; i < count; i++) {
      for (let j = 0; j < rows; j++) {
        for (let k = 0; k < 2; k++) {
          const across = (i + j) % 2;
          const a = i + (across ? 0 : k / 2), b = j + (across ? k / 2 : 0);
          const c = a + (across ? 1 : 0.5), d = b + (across ? 0.5 : 1);
          const index = 13 * i + 7 * j + k;
          this.stone([point(a, b), point(c, b), point(c, d), point(a, d)],
            clay[index % 3], 0.89 + 0.08 * Math.sin(index * 2.3), 0.009);
        }
      }
    }
  }

  // Extend the sidewalk's fourth-bay granite keys through the brick
  // margin. The offset varies along Freemason but the edging does not.
  verge(at, length, first, last, depth, shadows, [start, end] = []) {
    const pitch = length / Math.round(length / 2.1);
    const section = t => inset => at(t, depth(t) - inset);
    const header = t => {
      const n = Math.ceil(depth(t) / 0.94);
      const cut = (s, j) => at(t + s, j / n * depth(t + s));
      for (let j = 0; j < n; j++) {
        for (const [a, b, color, light] of [[0, 0.072, slate, 1.1], [0.072, 0.288, pale, 0.86], [0.288, 0.36, slate, 1.1]]) {
          this.stone([cut(a, j), cut(b, j), cut(b, j + 1), cut(a, j + 1)], color, light, 0.012);
        }
      }
    };
    for (let i = first; i < last; i++) {
      const a = pitch * i, b = pitch * (i + 1);
      const key = i === first ? !start : i % 4 === 0;
      if (key) header(a);
      const near = i === first && start ? start : section(key ? a + 0.36 : a);
      const far = i === last - 1 && end ? end : section(b);
      const point = (t, inset) => {
        const p = near(inset), q = far(inset);
        return p.map((v, k) => v + t * (q[k] - v));
      };
      const [x, z] = near(0.4), [u, v] = far(0.4);
      const count = Math.round(Math.hypot(x - u, z - v) / 0.22);
      this.basket((t, j) => point(t / count, 0.62 - j * 0.22), count, 2);
      for (let j = 0; j < 3; j++) {
        const l = j / 3, r = (j + 1) / 3;
        const slab = (lo, hi, color, tone, bevel) =>
          this.stone([point(l, hi), point(r, hi), point(r, lo), point(l, lo)], color, tone, bevel);
        slab(0.62, 0.68, slate, 1.08, 0.008);
        slab(0.12, 0.18, slate, 1.08, 0.008);
        slab(0, 0.12, coping, 1.1 + 0.06 * Math.cos(i + j), 0.012);
      }
      contact(shadows, key ? section(a)(0) : near(0), far(0), 0.024, 0.24);
    }
    if (!end) header(last * pitch);
  }

  // Lay the coping on the same 48 chords as the flower bed. The pale
  // stone rises just inside the planting edge and washes down to the
  // flush iron channel. Cut a shallow V at each radial joint.
  bedCoping(point, shadows) {
    const profile = [
      // Radius, height, finish and light on the cut face.
      [2.72, 0, slate, 0.56], [2.754, 0.006, slate, 1.13],
      [2.762, 0.014, coping, 0.7], [2.788, 0.018, pale, 1.03],
      [2.827, 0.018, pale, 0.94], [3.044, 0.006, coping, 1.28],
      [3.068, 0, coping, 0.82], [3.08, -0.003, slate, 0.88],
    ];
    const cuts = [0, 0.042, 0.958, 1];
    for (let i = 0; i < WEDGES; i++) {
      const a = i * WEDGE_ANGLE, b = (i + 1) * WEDGE_ANGLE;
      const light = 1 + 0.054 * Math.cos(i * 2.4);
      for (const [row, [r, h, color, tone]] of profile.entries()) {
        const start = this.at.length / 3;
        const l = point(r, a), end = point(r, b);
        for (const [j, t] of cuts.entries()) {
          const [x, z] = mix(l, end, t), joint = t === 0 || t === 1;
          const shade = tone * light * (joint ? 0.42 : 1);
          this.at.push(x, joint ? Math.max(-0.005, h - 0.006) : h, z);
          this.tones.push(color[0] * shade, color[1] * shade, color[2] * shade);
          if (!j || !row) continue;
          const outer = start + j, inner = outer - cuts.length;
          this.indices.push(inner - 1, inner, outer, inner - 1, outer, outer - 1);
        }
      }
    }
    // The shading follows the polygon under the stone, including at
    // the two sweeping slate joints through the walking surface.
    const ring = (r, alpha) => [Array.from({ length: WEDGES }, (_, i) => point(r, i * WEDGE_ANGLE)), alpha];
    shadows.patch(0, STREET, 0, 0, [
      ring(2.72, 0.32), ring(2.76, 0.14), ring(2.84, 0),
      ring(3.01, 0), ring(3.08, 0.23), ring(3.22, 0.2), ring(3.3, 0),
      ring(4.33, 0), ring(4.4, 0.16), ring(4.46, 0),
      ring(4.64, 0), ring(4.7, 0.16), ring(4.77, 0),
    ], 0.002);
  }

  roundel(point, shadows) {
    // Four soldier bricks per half-chord across each approach, with
    // pale keys at the ends. Leave granite against the lawn and seats.
    const rim = i => {
      const a = Math.floor(i / 2) * 2 * PITCH;
      const p = point(RING, a), q = point(RING, a + 2 * PITCH);
      return i % 2 ? mix(p, q, 0.5) : p;
    };
    for (let i = 0; i < SECTORS; i++) {
      const p = rim(i), q = rim(i + 1);
      const a = point(RIM, i * PITCH), b = point(RIM, (i + 1) * PITCH);
      if (!this.openings.has(i)) {
        this.stone([p, q, b, a], coping, 1.1 + 0.05 * Math.cos(i * 3.1), 0.014);
        contact(shadows, a, b, 0.025, 0.25);
      } else {
        // Carry each fan's granite cheek, slate fillet and clay strip
        // across the last chord. Mirror the cut at the opposite cheek.
        const first = !this.openings.has((i + SECTORS - 1) % SECTORS);
        const last = !this.openings.has((i + 1) % SECTORS);
        const cut = (s, t, f) => mix(s, t, last ? 1 - f : f);
        const course = (l, r, color, light, bevel) => {
          const corners = [cut(p, q, l), cut(p, q, r), cut(a, b, r), cut(a, b, l)];
          this.stone(last ? corners.reverse() : corners, color, light, bevel);
        };
        if (first || last) {
          course(0, GRANITE_END, pale, 1.06, 0.012);
          course(GRANITE_END, SLATE_END, slate, 1.16, 0.006);
          course(SLATE_END, 1, clay[i % 3], 0.97, 0.009);
          const seam = (GRANITE_END + SLATE_END) / 2;
          contact(shadows, cut(p, q, seam), cut(a, b, seam), 0.022, 0.24);
          continue;
        }
        for (let j = 0; j < 4; j++) {
          course(j / 4, (j + 1) / 4, clay[(i + j) % 3], 0.94, 0.009);
        }
      }
    }

    // The planting sits in the centre of the mapped loop. Keep a
    // flush stone rim and the full walking width around it.
    this.flowerCarpet(point);
    this.bedCoping(point, shadows);
    for (let i = 0; i < WEDGES; i++) {
      const a = i * WEDGE_ANGLE, b = (i + 1) * WEDGE_ANGLE;
      const course = (inner, outer, color, light, bevel) =>
        this.stone([point(inner, a), point(inner, b), point(outer, b), point(outer, a)],
          color, light * (1 + 0.055 * Math.cos(i * 2.4 + inner)), bevel);
      // Cross bars span the narrow drain between two continuous
      // metal lips. Cut the slots on the chord of the coping stone
      // so all six openings share its edges, even at the last joint.
      course(3.08, 3.103, slate, 1.59, 0.004);
      course(3.197, 3.22, slate, 1.59, 0.004);
      const chord = (r, t) => mix(point(r, a), point(r, b), t);
      // Half webs meet at each joint to keep the slot spacing even.
      for (let j = 0; j <= 12; j++) {
        const l = Math.max(0, (j - 0.5) / 12), r = Math.min(1, (j + 0.5) / 12);
        const slot = j % 2;
        this.stone([chord(3.103, l), chord(3.103, r), chord(3.197, r), chord(3.197, l)],
          slate, slot ? 0.24 : 1.68, 0.004, slot ? -0.004 : 0);
      }
      // Break the long radial joints at a shared polygon halfway
      // through each course. Reverse the sweep across the brick band.
      const flags = (inner, outer, skew, tone) => {
        const mid = (inner + outer) / 2;
        const l = point(mid, a + skew), r = point(mid, b + skew);
        this.stone([point(inner, a), point(inner, b), r, l], field, tone + 0.08 * Math.cos(i * 2.4));
        this.stone([l, r, point(outer, b), point(outer, a)], field, tone + 0.08 * Math.sin(i * 3.7));
      };
      flags(3.22, 4.39, (b - a) / 3, 1.12);
      course(4.39, 4.45, slate, 1.08, 0.009);
      course(4.65, 4.71, slate, 1.08, 0.009);
      flags(4.71, 5.92, (a - b) / 3, 1.04);
      course(5.92, RING, i % 6 ? band : coping, i % 6 ? 0.91 : 1.23, 0.018);
      // Three pairs per wedge. Subdivide each chord, keeping the
      // band tight to the slate even where the joint turns radially.
      this.basket((t, j) => chord(4.45 + 0.2 * j, t / 3), 3, 1);
    }
  }

  // Low, closely spaced annuals in concentric drifts. Draw the
  // shaded leaf canopy first, then the cupped blooms. All vertices
  // share the path buffer. Keep the stone surround at walk level.
  flowerCarpet(point) {
    const greens = leafTints.map(tint);
    const [gold, red, cream] = flagColors.slice(2).map(tint);
    const vertex = (x, z, h, color, light) => {
      this.at.push(x, h, z);
      this.tones.push(color[0] * light, color[1] * light, color[2] * light);
    };
    let seed = 1971;
    const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    const bloom = [];
    // Close the soil all the way to the chords of the slate rim.
    const centre = this.at.length / 3;
    vertex(...point(0, 0), 0, greens[4], 0.39);
    for (let i = 0; i < WEDGES; i++) {
      vertex(...point(2.72, i * WEDGE_ANGLE), 0, greens[4], 0.24);
      this.indices.push(centre, centre + 1 + (i + 1) % WEDGES, centre + 1 + i);
    }
    for (let row = 0; row < 15; row++) {
      const count = Math.max(1, Math.round(2 * Math.PI * row));
      for (let i = 0; i < count; i++) {
        const angle = (i + random() * 0.48) * Math.PI * 2 / count;
        const [x, z] = point(row * 0.18 + random() * 0.055, angle);
        const start = this.at.length / 3;
        const leaf = greens[Math.floor(random() * greens.length)];
        vertex(x, z, 0.021, leaf, 1.25);
        for (let k = 0; k < 8; k++) {
          const a = angle + k * Math.PI / 4;
          const r = k % 2 ? 0.088 : 0.144;
          vertex(x + r * Math.cos(a), z + r * Math.sin(a), 0, leaf, k % 2 ? 0.35 : 0.83);
          this.indices.push(start, start + 1 + (k + 1) % 8, start + 1 + k);
        }
        if (row === 14 || row === 9 || random() < 0.13) continue;
        const color = row >= 12 || row < 3 ? gold : row === 10 ? cream : red;
        bloom.push([x, z, color, angle]);
      }
    }
    for (const [x, z, color, angle] of bloom) {
      const start = this.at.length / 3;
      const radius = 0.074 + random() * 0.038;
      vertex(x, z, 0.022, gold, 1.32);
      for (let k = 0; k < 10; k++) {
        const a = angle + k * Math.PI / 5;
        const r = k % 2 ? radius * 0.67 : radius;
        vertex(x + r * Math.cos(a), z + r * Math.sin(a), k % 2 ? 0.025 : 0.036,
          color, k % 2 ? 0.91 : 1.57 + random() * 0.52);
        this.indices.push(start, start + 1 + (k + 1) % 10, start + 1 + k);
      }
    }
  }

  // Leave the straight walk at a common radius, beyond the bend on the
  // south spoke. Use that segment's tangent for both sides of the joint.
  flare(pts, cx, cz, tight, shadows) {
    const reach = RIM + 2.7;
    let start = 0, i = 0;
    while (Math.hypot(pts[i + 1][0] - cx, pts[i + 1][1] - cz) < reach) {
      start += Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]);
      i++;
    }
    const [x, z] = pts[i], [u, v] = pts[i + 1];
    const angle = Math.atan2(v - z, u - x);
    const dx = Math.cos(angle), dz = Math.sin(angle);
    const across = (cx - x) * dz - (cz - z) * dx;
    const length = (cx - x) * dx + (cz - z) * dz + Math.sqrt(reach ** 2 - across ** 2);

    // Each file lands on a half-bay of the roundel. Splay by less on
    // the two facing banks so the narrow crescent of lawn stays open.
    const end = side => {
      const bearing = angle - Math.asin((side * HALF_WALK - across) / RIM);
      return Math.round(bearing / PITCH - side * (side === tight ? 1 : 1.65));
    };
    const left = end(-1), right = end(1), files = left - right;
    for (let j = right; j < left; j++) this.openings.add((j + SECTORS) % SECTORS);

    // Bend each joint from its straight offset into the matching radial
    // cut. The middle control point keeps the tangent at the walk end.
    const joint = (file, d) => {
      const a = (left - file) * PITCH;
      const p = x + dx * length + dz * d, q = z + dz * length - dx * d;
      const ex = cx + RIM * Math.cos(a), ez = cz + RIM * Math.sin(a);
      const run = (ex - p) * dx + (ez - q) * dz;
      return t => [p + t * ((1 - t) * run * dx + t * (ex - p)),
        q + t * ((1 - t) * run * dz + t * (ez - q))];
    };
    const inner = HALF_FIELD - 0.12;
    const joints = [joint(0, -HALF_WALK)];
    for (let j = 1; j < files; j++) {
      joints.push(joint(j, inner * (2 * (j - 1) / (files - 2) - 1)));
    }
    joints.push(joint(files, HALF_WALK));

    // Keep all the edges on the same chords. Split only the clay
    // course into half lengths between successive transverse joints.
    const rows = 7;
    let near = joints.map(at => at(0));
    for (let k = 0; k < rows; k++) {
      const far = joints.map(at => at((k + 1) / rows));
      for (let j = 1; j < files - 1; j++) {
        this.stone([far[j], near[j], near[j + 1], far[j + 1]],
          field, 1.09 + 0.09 * Math.cos(j * 4 + k * 2.2), 0.015);
      }
      for (const side of [-1, 1]) {
        const edge = side < 0 ? 0 : files;
        const cut = (points, t) => mix(points[edge], points[edge - side], t);
        const block = (corners, color, light, bevel) =>
          this.stone(side < 0 ? corners : corners.reverse(), color, light, bevel);
        const p = cut(far, GRANITE_END), q = cut(near, GRANITE_END);
        const a = cut(far, SLATE_END), b = cut(near, SLATE_END);
        const c = near[edge - side], d = far[edge - side];
        block([far[edge], near[edge], q, p], coping, 1.12, 0.012);
        block([p, q, b, a], slate, 1.1, 0.006);
        const l = mix(a, b, 0.5), r = mix(c, d, 0.5);
        block([a, l, r, d], clay[k % 3], 0.96, 0.009);
        block([l, b, c, r], clay[(k + 1) % 3], 0.93, 0.009);
        contact(shadows, near[edge], far[edge], 0.024, 0.23);
      }
      near = far;
    }
    return start + length;
  }

  // Mitre the granite border and thin slate inset together. Walk the
  // convex outline in positive plan order so both normals point inward.
  // The inner polygon clips the staggered terrace flags.
  mitres(outline) {
    const normals = outline.map(([x, z], i) => {
      const [u, v] = outline[(i + 1) % outline.length];
      const span = Math.hypot(u - x, v - z);
      return [(z - v) / span, (u - x) / span];
    });
    return outline.map(([x, z], i) => {
      const [a, b] = normals.at(i - 1), [c, d] = normals[i];
      const scale = 1 / (1 + a * c + b * d);
      return inset => [x + (a + c) * inset * scale, z + (b + d) * inset * scale];
    });
  }

  frame(outline, corners = this.mitres(outline)) {
    const inner = 0.4;
    for (let i = 0; i < corners.length; i++) {
      const from = corners[i], to = corners[(i + 1) % corners.length];
      const [x, z] = from(0), [u, v] = to(0);
      const count = Math.max(1, Math.round(Math.hypot(u - x, v - z) / 0.88));
      const cut = (j, inset) => {
        const a = from(inset), b = to(inset);
        return a.map((v, k) => v + (b[k] - v) * j / count);
      };
      for (let j = 0; j < count; j++) {
        const block = (a, b) => [cut(j, a), cut(j, b), cut(j + 1, b), cut(j + 1, a)];
        this.stone(block(0, 0.3), coping, 1.12 + 0.07 * Math.sin(i + 2.3 * j), 0.023);
        this.stone(block(0.3, inner), slate, 1.16, 0.015);
      }
    }
    return corners.map(at => at(inner));
  }

  // Uneven mulch basins fade from deep shade at each trunk to a
  // narrow cut through the sod. All rings share the same radial cuts.
  treeBed(x, z, shadows) {
    const earth = tint(FRONTAGE.bronze), turf = tint(leafTints[3]);
    const count = 28;
    for (const [radius, color, light] of [[0.12, earth, 0.38], [0.72, earth, 0.98],
      [0.96, earth, 1.35], [1, earth, 0.62], [1.04, turf, 0.89]]) {
      const start = this.at.length / 3;
      for (let i = 0; i < count; i++) {
        const a = 2 * Math.PI * i / count;
        const r = radius * (1.12 + 0.045 * Math.sin(5 * a + x) + 0.025 * Math.cos(9 * a + z));
        const shade = light * (1 + 0.17 * Math.sin(i * 2.6 + z + radius * 16));
        this.at.push(x + r * Math.cos(a), 0, z + r * Math.sin(a));
        this.tones.push(color[0] * shade, color[1] * shade, color[2] * shade);
        const j = start + i, k = start + (i + 1) % count;
        if (radius === 0.12) {
          if (i >= 2) this.indices.push(start, j, j - 1);
        } else this.indices.push(j - count, k, j, j - count, k - count, k);
      }
    }
    shadows.disc(x, STREET, z, 0.96, 0.42, 0.24, count, 0.003);
  }

  // Fit the two grates to the planted centres. Split each iron sector
  // along its chords so the slot ends meet the hoops without scallops.
  treeWell([x, z], shadows) {
    const count = 48;
    const point = (i, r) => {
      const a = i * 2 * Math.PI / count;
      return [x + r * Math.cos(a), z + r * Math.sin(a)];
    };
    // One dark bed shows through both the trunk opening and the slots.
    const start = this.tones.length;
    this.shape(Array.from({ length: count }, (_, i) => point(i, 0.8)));
    for (let i = start; i < this.tones.length; i++) this.tones[i] = slate[i % 3] * 0.16;
    for (let i = 0; i < count; i++) {
      const cut = (r, t) => {
        const [x, z] = point(i, r), [u, v] = point(i + 1, r);
        return [x + t * (u - x), z + t * (v - z)];
      };
      const course = (a, b, color, light, bevel, l = 0, u = 1) =>
        this.stone([cut(a, l), cut(a, u), cut(b, u), cut(b, l)], color, light, bevel);
      course(0.29, 0.35, slate, 1.4, 0.005);
      for (const [a, b] of [[0.35, 0.56], [0.595, 0.8]]) {
        if (i % 6 === 0) {
          course(a, b, slate, 1.2, 0.005);
        } else {
          course(a, b, slate, 1.46, 0.005, 0.28, 0.72);
        }
      }
      course(0.56, 0.595, slate, 1.5, 0.004);
      course(0.8, 0.86, slate, 1.5, 0.005);
      course(0.86, 1.01, coping, 1.12, 0.012);
      course(1.01, 1.23, clay[i % 3], 0.92 + 0.08 * Math.sin(i * 4), 0.009);
    }
    shadows.disc(x, STREET, z, 0.28, 0.54, 0.48, 32, 0.002);
  }

  // Two runs of flags share the shoulder of each clipped landing.
  // Keep the cross-band straight as the outer joints turn to the walk.
  terraceLanding(outline, shadows) {
    const [a, b, c, d, e, f] = this.frame(outline);
    const axis = (b[1] + e[1]) / 2;
    const rows = Math.round((axis - b[1] - 0.26) / 0.87);
    const joint = (p, q, z) => mix(p, q, (z - p[1]) / (q[1] - p[1]));
    for (const [lo, hi, nextLo, nextHi] of [[a, f, b, e], [b, e, c, d]]) {
      const across = z => [joint(lo, hi, z), joint(nextLo, nextHi, z)];
      const [left, right] = across(axis);
      const count = Math.round((right[0] - left[0]) / 0.28);
      this.basket((i, j) => mix(...across(axis + 0.14 - j * 0.28), i / count), count, 1);
      for (const sign of [-1, 1]) {
        const end = sign < 0 ? [lo, nextLo] : [hi, nextHi];
        let [p, q] = across(axis + sign * 0.14);
        const lay = ([r, s], color, light, bevel) => {
          this.stone(sign < 0 ? [r, p, q, s] : [p, r, s, q], color, light, bevel);
          p = r;
          q = s;
        };
        const key = across(axis + sign * 0.26);
        lay(key, pale, 0.94, 0.012);
        for (let j = 1; j <= rows; j++) {
          lay(key.map((v, i) => mix(v, end[i], j / rows)), field, 1 + 0.06 * Math.cos(j * 4 + sign));
        }
      }
    }
    for (const i of [0, 1, 3, 4]) contact(shadows, outline[i], outline[i + 1], 0.04, 0.22);
  }

  // Mitre the coping, slate fillet and clay soldiers on one set of
  // normals. Slide end cuts along the adjoining granite borders.
  terraceEdge(line, shadows, { start, end } = {}) {
    const runs = line.slice(1).map((p, i) => edgeFrame(line[i], p));
    const cuts = line.map(([x, z], i) => {
      const prev = runs[i - 1], next = runs[i];
      const boundary = !prev ? start : !next ? end : null;
      const wall = next ?? prev;
      const [u, v] = wall.point(next ? 0 : wall.length, 1);
      const dx = u - x, dz = v - z;
      if (boundary) {
        const [a, b] = boundary(0), [c, e] = boundary(0.9);
        const scale = 1 / (dx * (c - a) + dz * (e - b));
        return d => [x + d * (c - a) * scale, z + d * (e - b) * scale];
      }
      if (!prev || !next) return d => [x + d * dx, z + d * dz];
      const [a, b] = prev.point(prev.length, 1);
      const scale = 1 / (1 + (a - x) * dx + (b - z) * dz);
      return d => [x + d * (a - x + dx) * scale, z + d * (b - z + dz) * scale];
    });
    for (const [i, run] of runs.entries()) {
      const left = cuts[i], right = cuts[i + 1];
      const count = Math.max(1, Math.round(run.length / 0.76));
      // Keep the long courses square. Only the first and last bays
      // absorb the skew of a landing or the mitre at a corner.
      const cut = j => {
        if (!j) return left;
        if (j === count) return right;
        if (count === 2) return d => mix(left(d), right(d), 0.5);
        return d => run.point(run.length * j / count, d);
      };
      for (let j = 0; j < count; j++) {
        const from = cut(j), to = cut(j + 1);
        const at = (t, d) => mix(from(d), to(d), t);
        const lay = (a, b, color, light, bevel, s = 0, e = 1) =>
          this.stone([at(s, a), at(e, a), at(e, b), at(s, b)], color, light, bevel);
        const light = 1.08 + 0.064 * Math.cos(2.3 * (i + j));
        lay(-0.02, 0.21, coping, light, 0.014);
        lay(-0.066, -0.02, slate, 1.18, 0.006);
        // Measure along the centre of the brick course around bends.
        const [x, z] = from(-0.176), [u, v] = to(-0.176);
        const units = Math.max(1, Math.round(Math.hypot(u - x, v - z) / 0.115));
        for (let k = 0; k < units; k++) {
          const key = count > 4 && j % 4 === 2 && k === 0;
          lay(-0.286, -0.066, key ? pale : clay[(k + j + i) % 3],
            key ? 0.93 : 0.92 + 0.06 * Math.sin(k + j), 0.008, k / units, (k + 1) / units);
        }
        lay(-0.338, -0.286, band, 0.87, 0.007);
      }
      contact(shadows, left(0.21), right(0.21), 0.029, 0.31);
      contact(shadows, left(-0.043), right(-0.043), 0.018, 0.16);
    }
  }

  // The fork almost doubles in width on its way to the diagonal.
  // Measure each end of a cross course on its own bank so the bricks
  // don't stretch around the outside of the bend.
  terraceFork(high, low, shadows) {
    this.shape([...high, ...low.slice().reverse()]);
    const cut = (a, b) => d => mix(a, b, d);
    for (let i = 1; i < high.length; i++) {
      const start = cut(high[i - 1], low[i - 1]), last = cut(high[i], low[i]);
      let first = start;
      if (i % 3 === 2) {
        const outer = edgeFrame(high[i - 1], high[i]), inner = edgeFrame(low[i - 1], low[i]);
        first = cut(outer.point(.32), inner.point(.32));
        const width = edgeFrame(high[i - 1], low[i - 1]).length;
        // Run each band all the way under the two mitred borders.
        // The adjacent walk and the fork share a key and brick bond.
        const at = (t, d) => {
          const u = .5 - d / width;
          return mix(start(u), first(u), t / .32);
        };
        this.walkBand(at, 0, false, shadows, width / 2);
      }
      for (let j = 0; j < 3; j++) {
        const a = j / 3, b = (j + 1) / 3;
        const tone = 1.06 + .08 * Math.cos(2.3 * i + j);
        // Break the broad flags towards the diagonal with a staggered
        // centre seam. Keep every cut on the shared bank chords.
        if ((i + j) % 2 && i > 3) {
          const l = mix(first(a), first(b), .5), r = mix(last(a), last(b), .5);
          this.stone([first(a), l, r, last(a)], field, tone);
          this.stone([l, first(b), last(b), r], field, tone * .95);
        } else this.stone([first(a), first(b), last(b), last(a)], field, tone);
      }
    }
  }

  // Splay the last three files of the diagonal into the terrace rim.
  terraceFan(throat, shadows) {
    const point = (t, d) => {
      const [x, z] = throat(d);
      // Reserve a constant width against the straight terrace edge.
      const rim = -50.45, width = 0.34;
      const u = t <= 0.9 ? x + (rim + width - x) * t / 0.9 : rim + width * (1 - t) / 0.1;
      return [u, z + t * (346.7 + d * 1.55 - z)];
    };
    const block = (a, b, l, r, color, light, bevel) =>
      this.stone([point(a, l), point(b, l), point(b, r), point(a, r)], color, light, bevel);
    // Carry the same running bond and dark line as the straight
    // walk. Each side has a different run to the terrace threshold.
    const inner = HALF_FIELD - 0.12;
    for (const side of [-1, 1]) {
      const strip = (a, b, l, r, color, tone, bevel) =>
        block(a, b, side < 0 ? -r : l, side < 0 ? -l : r, color, tone, bevel);
      const edge = side * HALF_WALK;
      const [x, z] = point(0, edge), [u, v] = point(0.9, edge);
      const bays = Math.round(Math.hypot(u - x, v - z) / 0.74);
      for (let j = 0; j < bays; j++) {
        const a = 0.9 * j / bays, b = 0.9 * (j + 1) / bays;
        strip(a, b, HALF_FIELD + 0.042, HALF_WALK, coping, 1.12, 0.014);
        strip(a, b, HALF_FIELD, HALF_FIELD + 0.042, slate, 1.1, 0.006);
        for (let k = 0; k < 3; k++) {
          strip(a + (b - a) * k / 3, a + (b - a) * (k + 1) / 3, inner, HALF_FIELD,
            clay[(j + k) % 3], 0.94, 0.009);
        }
      }
      strip(0.9, 1, HALF_FIELD, HALF_WALK, pale, 0.92, 0.012);
      contact(shadows, point(0, edge), point(0.9, edge), 0.025, 0.22);
      contact(shadows, point(0.9, edge), point(1, edge), 0.025, 0.2);
    }
    for (let i = 0; i < 3; i++) {
      const l = inner * (2 * i / 3 - 1), r = l + 2 * inner / 3;
      const rows = 2 + i;
      for (let j = 0; j < rows; j++) {
        block(j * 0.9 / rows, (j + 1) * 0.9 / rows, l, r, field, 1.05 + 0.07 * Math.sin(i + j * 4));
      }
    }
    block(0.9, 0.92, -HALF_FIELD, HALF_FIELD, slate, 1.13, 0.008);
    this.basket((i, j) => point(0.92 + j * 0.08, HALF_FIELD * (1 - i / 7)), 14, 1);
    contact(shadows, point(0.91, -HALF_FIELD), point(0.91, HALF_FIELD), 0.022, 0.2);
    return [-HALF_WALK, HALF_WALK].map(d => t => point(t, d));
  }

  // A flush slot between two files of granite. Widen it into a
  // framed iron grate on the centreline of each clipped landing.
  terraceDrain(left, right, north, south, wells, drains, shadows) {
    const mid = (left + right) / 2;
    const slab = (x, u, a, b, color, light, bevel = 0.014) =>
      this.stone([[x, a], [x, b], [u, b], [u, a]], color, light, bevel);
    const run = (a, b) => {
      const count = Math.round((b - a) / 0.92);
      const step = (b - a) / count;
      for (let i = 0; i < count; i++) {
        const z = a + step * i;
        const tone = 0.98 + 0.06 * Math.sin(2.3 * i + a);
        slab(left, mid - 0.05, z, z + step, field, tone);
        slab(mid + 0.05, right, z, z + step, field, 2 - tone);
      }
    };
    // The metal lips continue through the clay keys at the wells.
    const slot = (a, b) => {
      slab(mid - 0.05, mid - 0.02, a, b, slate, 1.48, 0.004);
      slab(mid - 0.02, mid + 0.02, a, b, slate, 0.28, 0.004);
      slab(mid + 0.02, mid + 0.05, a, b, slate, 1.48, 0.004);
      contact(shadows, [mid, a], [mid, b], 0.04, 0.18);
    };
    let start = north;
    for (const axis of drains) {
      const a = axis - 0.3, b = axis + 0.3;
      slot(start, a);
      slab(left, mid - 0.14, a, b, coping, 1.06);
      slab(mid + 0.14, right, a, b, coping, 1.06);
      for (const x of [mid - 0.14, mid + 0.11]) slab(x, x + 0.03, a, b, slate, 1.55, 0.004);
      for (let j = 0; j < 25; j++) {
        const z = a + 0.024 * j;
        slab(mid - 0.11, mid + 0.11, z, z + 0.024, slate, j % 2 ? 0.28 : 1.55, 0.004);
      }
      contact(shadows, [mid, a], [mid, b], 0.24, 0.21);
      start = b;
    }
    slot(start, south);

    // Each landing lies between two keys or an end apron. Fit whole
    // flags between its grate and the two neighbouring transverse cuts.
    for (const [i, axis] of drains.entries()) {
      run(i ? wells[i - 1] + 0.48 : north, axis - 0.3);
      run(axis + 0.3, i < wells.length ? wells[i] - 0.48 : south);
    }
    for (const well of wells) {
      for (const [x, u] of [[left, mid - 0.05], [mid + 0.05, right]]) {
        slab(x, u, well - 0.48, well - 0.32, pale, 0.88);
        this.basket((j, k) => [x + (u - x) * j / 2, well + 0.32 - k * 0.32], 2, 2);
        slab(x, u, well + 0.32, well + 0.48, pale, 0.88);
      }
    }
  }

  // Carry the tree-well bands across the court. The dark expansion
  // joint stays continuous between the two rows of dressed stone.
  // Set paired clay keys into the ends of each pour, in line with
  // the long saw cuts and the keys on the apron.
  terraceJoint(left, pitch, cols, axis, shadows) {
    const right = left + pitch * cols;
    const piece = (x, u, a, b, color, light, bevel, height = 0) => {
      this.stone([[x, axis + a], [x, axis + b], [u, axis + b], [u, axis + a]],
        color, light, bevel, height);
    };
    piece(left, right, -.018, .018, slate, .54, .004, -.003);
    contact(shadows, [left, axis], [right, axis], .032, .26);
    for (const side of [-1, 1]) {
      const lay = (x, u, a, b, color, light, bevel) =>
        piece(x, u, side < 0 ? -b : a, side < 0 ? -a : b, color, light, bevel);
      for (let i = 0; i < cols; i++) {
        const x = left + i * pitch, u = x + pitch;
        lay(x, u, .018, .053, slate, 1.61, .005);
        lay(x, u, .263, .32, pale, .87, .008);
        const edge = axis + (side > 0 ? .263 : -.053);
        for (const start of [x, u - .42]) {
          this.basket((j, k) => [start + .21 * j, edge - .21 * k], 2, 1);
        }
        const step = (pitch - .84) / 3;
        for (let j = 0; j < 3; j++) {
          const a = x + .42 + j * step;
          lay(a, a + step, .053, .263, coping, 1.01 + .07 * Math.cos(2.3 * j + i + side), .013);
        }
      }
      const z = axis + side * .32;
      contact(shadows, [left, z], [right, z], .018, .15);
    }
  }

  // The open pad is cast in broad strips. Stop the pours against the
  // two expansion bands, flush with the drains on either side.
  eventFloor(outline, wells, shadows) {
    const [[x, z], [u], [, v]] = this.frame(outline);
    const width = u - x, cols = 4, pitch = width / cols;
    // Continuous aggregate grain below the saw cuts. Vary the
    // exposure at metre scale across each pour, fading at the edges.
    const pour = (l, r, a, b, light) => {
      const first = this.at.length / 3;
      const cuts = [0, 0.006, 0.25, 0.5, 0.75, 0.994, 1];
      const n = cuts.length;
      for (let j = 0; j < n; j++) {
        for (let i = 0; i < n; i++) {
          const px = l + cuts[i] * (r - l), pz = a + cuts[j] * (b - a);
          const edge = !i || !j || i === n - 1 || j === n - 1;
          const grain = 0.042 * Math.sin(2.7 * px - pz) + 0.037 * Math.cos(3.1 * pz + px);
          const tone = edge ? 0.44 : light + grain;
          this.at.push(px, edge ? -0.005 : 0, pz);
          this.tones.push(reveal[0] * tone, reveal[1] * tone, reveal[2] * tone);
          if (!i || !j) continue;
          const k = first + j * n + i;
          this.indices.push(k - n - 1, k - 1, k, k - n - 1, k, k - n);
        }
      }
    };
    let start = z;
    for (const axis of [...wells, v]) {
      const end = axis === v ? v : axis - .32;
      const rows = Math.round((end - start) / pitch), step = (end - start) / rows;
      for (let j = 0; j < rows; j++) {
        for (let i = 0; i < cols; i++) {
          const l = x + i * pitch, a = start + j * step;
          pour(l, l + pitch, a, a + step, 1.19 + 0.082 * Math.sin(2.3 * i + a * 1.7));
        }
      }
      if (axis === v) break;
      this.terraceJoint(x, pitch, cols, axis, shadows);
      start = axis + .32;
    }
    return { left: x, pitch, cols };
  }

  // Cut a band out of each granite apron. Both ends follow the court
  // grid, even where the north-east corner clips the last stone.
  terraceApron(flags, outline, { left, pitch, cols }, shadows) {
    const [nw, start, end] = outline, sw = outline.at(-1);
    const mid = (nw[1] + sw[1]) / 2;
    const edge = d => mix(start, end, (mid + d - start[1]) / (end[1] - start[1]));
    const west = d => [nw[0], mid + d];
    flags.shape([nw, start, edge(-0.35), west(-0.35)]);
    flags.shape([west(0.35), edge(0.35), ...outline.slice(2)]);

    const at = x => d => [x, mid + d];
    const strip = (a, b, lo, hi, color, light) =>
      this.stone([a(lo), a(hi), b(hi), b(lo)], color, light, 0.009);
    const cuts = [west, ...Array.from({ length: cols + 1 }, (_, i) => at(left + pitch * i)), edge];
    for (let i = 1; i < cuts.length; i++) {
      const a = cuts[i - 1], b = cuts[i];
      for (const d of [-0.35, 0.29]) strip(a, b, d, d + 0.06, slate, 1.08);
      for (const d of [-0.29, 0.22]) strip(a, b, d, d + 0.07, pale, 0.89);
      if (i === 1 || i === cuts.length - 1) {
        strip(a, b, -0.22, 0.22, coping, 1.06);
        continue;
      }
      // Mirror the clay chevrons about each square key. Bring the
      // bond back to a straight cut at the key and the bay joint.
      const centre = (a(0)[0] + b(0)[0]) / 2;
      const pairs = Math.round((pitch / 2 - 0.22) / 0.15);
      const step = (pitch / 2 - 0.22) / pairs;
      for (const side of [-1, 1]) {
        const joint = j => d => {
          const inset = d === 0 && j > 0 && j < pairs ? 0.095 : 0;
          return [centre + side * (0.22 + j * step - inset), mid + d];
        };
        for (let j = 0; j < pairs; j++) {
          const l = joint(side < 0 ? j + 1 : j), r = joint(side < 0 ? j : j + 1);
          strip(l, r, -0.22, 0, clay[(i + j) % 3], 0.96);
          strip(l, r, 0, 0.22, clay[(i + j + 1) % 3], 0.92);
        }
      }
      const l = at(centre - 0.22), r = at(centre + 0.22);
      strip(l, r, -0.22, -0.16, slate, 1.12);
      strip(l, r, 0.16, 0.22, slate, 1.12);
      strip(l, at(centre - 0.16), -0.16, 0.16, slate, 1.12);
      strip(at(centre + 0.16), r, -0.16, 0.16, slate, 1.12);
      strip(at(centre - 0.16), at(centre + 0.16), -0.16, 0.16, pale, 0.94);
    }
    for (const d of [-0.32, 0.32]) contact(shadows, west(d), edge(d), 0.045, 0.22);
  }

  // A framed square of paired clay pavers turns the two granite runs.
  // The two outside edges meet brick, the others meet flush flags.
  galleryTurn(outline, shadows) {
    const [[x, z], [u], [, v]] = this.frame(outline);
    this.basket((i, j) => [x + i * (u - x) / 6, v - j * (v - z) / 6], 6, 6);
    for (const i of [1, 2]) contact(shadows, outline[i], outline[i + 1], 0.024, 0.22);
  }

  // Measure courses on the centreline. Share the two end cuts even
  // where the walk narrows and the stones fan around the lift hall.
  gallery([a, b], [c, d], shadows) {
    const distance = (p, q) => Math.hypot(q[0] - p[0], q[1] - p[1]);
    const length = distance(mix(a, b, 0.5), mix(c, d, 0.5));
    const point = (s, t) => mix(mix(a, c, s / length), mix(b, d, s / length), t);
    const slab = (s, e, l, r, color, tone, bevel = 0.016) =>
      this.stone([point(s, l), point(s, r), point(e, r), point(e, l)], color, tone, bevel);
    const bays = Math.max(1, Math.round(length / 5.9)), pitch = length / bays;
    const half = 0.16, edge = 0.11;
    for (let j = 0; j < bays; j++) {
      const start = j * pitch, end = (j + 1) * pitch;
      const from = j ? start + half : start;
      const to = j + 1 < bays ? end - half : end;

      // Return the garden's diamond course across the gallery. Alternate
      // paired inlets with pale end keys. Measure across each actual joint
      // so the grate frames stay square as the cinema walk widens.
      if (j) {
        const span = distance(point(start, 0), point(start, 1));
        const inlet = j % 2 === 1;
        const at = (s, offset) => point(s, 0.5 - offset / span);
        this.walkBand(at, start - half, inlet, shadows, span * (inlet ? 0.5 : 0.5 - edge));
        if (!inlet) {
          for (const l of [0, 1 - edge]) {
            slab(start - half, from, l, l + edge, pale, 0.94, 0.012);
            for (const s of [start - half, from]) {
              contact(shadows, point(s, l), point(s, l + edge), 0.018, 0.12);
            }
          }
        }
      }
      // Half bond on the straight stretches. On the bend the radial
      // cuts run right across, leaving a full stone at the short radius.
      const rows = Math.max(1, Math.round((to - from) / 1.29));
      const step = (to - from) / rows, cuts = rows > 1 ? 2 * rows : 1;
      const pitchSlate = (to - from) / cuts;
      for (const side of [0, 1]) {
        const l = side ? 0.5 : edge, r = side ? 1 - edge : 0.5;
        // Lay two slate lengths per flag and offset the limestone
        // joints by half a flag on either side of the walking line.
        const border = side ? 1 - edge : edge;
        const fillet = side ? 1 - 0.077 : 0.077;
        for (let k = 0; k < cuts; k++) {
          const s = from + k * pitchSlate;
          slab(s, s + pitchSlate, side ? fillet : 0, side ? 1 : fillet, slate,
            1.08 + 0.09 * Math.sin(j + k), 0.009);
        }
        for (let k = !side && rows > 1 ? -0.5 : 0; k < rows; k++) {
          slab(from + Math.max(0, k) * step, from + Math.min(k + 1, rows) * step,
            Math.min(fillet, border), Math.max(fillet, border), pale, 0.84, 0.009);
        }
        contact(shadows, point(from, border), point(to, border), 0.014, 0.15);
        for (let k = side && rows > 1 ? -0.5 : 0; k < rows; k++) {
          slab(from + Math.max(0, k) * step, from + Math.min(k + 1, rows) * step, l, r,
            coping, 1 + 0.067 * Math.sin(j * 4.1 + k * 2.3 + side));
        }
      }
    }
    contact(shadows, a, c, 0.024, 0.18);
    contact(shadows, b, d, 0.024, 0.22);
  }

  // Fit the lantern apron to the actual mitred edge of the flags.
  // Only the lawn side keeps the clipped corners. A pair of square
  // shoulders closes the strip of turf between the iron and the walk.
  lampCollar(x, z, shadows) {
    const half = 0.5;
    let gap = Infinity, nx, nz;
    for (const [[a, b], [u, v]] of this.banks) {
      const dx = u - a, dz = v - b;
      const t = ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz);
      // Both corners must land on this same straight edge.
      if (Math.min(t, 1 - t) * Math.hypot(dx, dz) < half) continue;
      const h = a + t * dx - x, k = b + t * dz - z;
      const distance = Math.hypot(h, k);
      if (distance >= gap) continue;
      gap = distance;
      nx = h / gap;
      nz = k / gap;
    }
    // Don't stretch a footing across the lawn if a lantern moves.
    if (!(gap > 0.3 && gap < 0.9)) return;
    const point = (u, v) => [x + nz * u + nx * v, z - nx * u + nz * v];
    const ring = r => Array.from({ length: 8 }, (_, i) => {
      const a = (i + 0.5) * Math.PI / 4;
      return point(r * Math.cos(a), r * Math.sin(a));
    });
    const socket = ring(0.19), lip = ring(0.254), arris = ring(0.282);
    const outline = inset => {
      const w = half - inset, rear = w - 0.21;
      return [point(w, 0.14), point(w, gap - inset), point(-w, gap - inset), point(-w, 0.14),
        point(-w, -rear), point(-rear, -w), point(rear, -w), point(w, -rear)];
    };
    const border = outline(0.078), edge = outline(0);
    this.shape(socket);
    shadows.disc(x, STREET, z, 0.203, 0.093, 0.52, 16, 0.002);
    for (let i = 0; i < 8; i++) {
      const j = (i + 1) % 8;
      const course = (a, b) => [a[i], a[j], b[j], b[i]];
      this.stone(course(socket, lip), slate, 0.86, 0.009);
      this.stone(course(lip, arris), pale, 0.98, 0.004);
      this.stone(course(arris, border), coping, i % 2 ? 1 : 1.1, 0.013);
      const cuts = i === 1 ? 4 : i % 2 ? 1 : 2;
      for (let k = 0; k < cuts; k++) {
        const cut = (line, n) => mix(line[i], line[j], n / cuts);
        this.stone([cut(border, k), cut(border, k + 1), cut(edge, k + 1), cut(edge, k)],
          i === 1 ? slate : band, k % 2 ? 0.94 : 1.06, 0.009);
      }
      contact(shadows, edge[i], edge[j], 0.02, 0.24);
    }
  }

  // The two rows of bearing stones sit under the cast feet. Clip the
  // rear returns inside the existing brick bay and stop at the walk edge.
  seatBay(point, shadows, { leg, feet, radius, reach }) {
    const block = (l, r, back, front, color, light) => this.stone([
      point(l, back), point(l, front), point(r, front), point(r, back),
    ], color, light, 0.015);
    const half = 1.16 - leg, inner = leg - half;
    const toe = u => point(u, radius ? radius - Math.sqrt(RIM ** 2 - u ** 2) : reach);
    for (let i = -2; i < 2; i++) block(i * 0.58, (i + 1) * 0.58, -0.66, -0.46, coping, 1.04);
    this.basket((i, j) => point(inner * (i / 2.5 - 1), 0.43 - j * 0.89 / 4), 5, 4);
    // Four sawn returns around each iron mounting plate. The recess
    // follows the cast foot, not the centre of the rectangular slab.
    for (const x of [-leg, leg]) {
      for (const v of feet) {
        const back = v < 0 ? -0.46 : 0, front = v < 0 ? 0 : 0.43;
        const edge = [point(x - half, back), point(x - half, front),
          point(x + half, front), point(x + half, back)];
        const bed = [point(x - 0.122, v - 0.1), point(x - 0.122, v + 0.1),
          point(x + 0.122, v + 0.1), point(x + 0.122, v - 0.1)];
        for (let i = 0; i < 4; i++) {
          const j = (i + 1) % 4;
          this.stone([edge[i], edge[j], bed[j], bed[i]], coping, i % 2 ? 1.04 : 0.94, 0.012);
        }
        this.stone(bed, slate, 1.17, 0.008);
      }
    }
    // Settle the exposed back and cheeks into the turf. The front
    // receives the running shadow along the walk itself.
    contact(shadows, point(-1.16, -0.72), point(1.16, -0.72), 0.09, 0.31);
    for (const side of [-1, 1]) {
      const corner = point(side * 1.47, -0.43);
      contact(shadows, point(side * 1.18, -0.72), corner, 0.09, 0.31);
      contact(shadows, corner, toe(side * 1.47), 0.09, 0.26);
      const mitre = [point(1.16 * side, -0.66), point(1.16 * side, -0.35),
        point(seatHalf * side, -0.35), point(seatHalf * side, -0.41)];
      this.stone(side > 0 ? mitre : mitre.reverse(), coping, 1.04, 0.014);
      const l = side < 0 ? -seatHalf : 1.16;
      for (const v of [-0.35, 0.04]) block(l, l + 0.25, v, v + 0.39, coping, 1.08);
    }
    block(-1.16, 1.16, 0.43, 0.51, slate, 1.2);
    // Scribe the front row to the flower circle. Straight benches
    // end on the same tangent as the path's outer granite course.
    for (let i = -6; i < 6; i++) {
      const l = i === -6 ? -seatHalf : i * 0.232, r = i === 5 ? seatHalf : (i + 1) * 0.232;
      const back = Math.abs(i + 0.5) > 5 ? 0.43 : 0.51;
      this.stone([point(l, back), toe(l), toe(r), point(r, back)], coping,
        1.04 + 0.1 * Math.sin(i * 2.3), 0.012);
      if (radius) contact(shadows, toe(l), toe(r), 0.012, 0.18);
    }
  }

  // Set a flush panel into each walk before the fan. Project both
  // edges onto its outer joint so that the skew is taken up gradually
  // across four rows, leaving the previous flag course square.
  threshold(from, to, a, b, shadows, { inlet = false } = {}) {
    const axis = edgeFrame(from, to), lip = edgeFrame(a, b);
    const [x, z] = lip.point(0, apronWidth);
    const gap = ([u, v]) => (u - x) * (b[1] - a[1]) - (v - z) * (b[0] - a[0]);
    const rate = gap(from) - gap(axis.point(1));
    const end = d => gap(axis.point(0, d)) / rate;
    const pitch = 0.42, half = 3 * pitch, depth = 4 * pitch + 0.56;
    const start = end(0) - depth;
    const at = (s, d) => axis.point(start + (end(d) - start) * s / depth, d);
    const strip = (l, r, u, v, color, light) =>
      this.stone([at(l, u), at(r, u), at(r, v), at(l, v)], color, light, 0.01);
    for (const side of [-1, 1]) {
      const d = side * HALF_WALK;
      const bank = [at(0, d), at(depth, d)];
      this.banks.push(bank);
      contact(shadows, ...bank, 0.025, 0.27);
      // Split the cheeks at the flag joints. The inner fillet runs
      // around the clipped stones, with a pale key at each corner.
      const edge = (l, r, u, v, color, light) =>
        strip(l, r, side < 0 ? -v : u, side < 0 ? -u : v, color, light);
      for (let i = 0; i < 4; i++) {
        const l = 0.28 + i * pitch, r = l + pitch;
        edge(l, r, half, half + 0.06, slate, 1.15);
        edge(l, r, half + 0.06, HALF_WALK, coping, 1.06 + (i % 2) * 0.08);
      }
      for (const l of [0, depth - 0.28]) edge(l, l + 0.28, half, HALF_WALK, pale, 0.96);
      contact(shadows, at(0.28, side * (half + 0.03)), at(depth - 0.28, side * (half + 0.03)), 0.02, 0.18);
    }
    // Use six granite headers where the apron or an inlet already
    // carries a brick course. Elsewhere close with narrow soldiers.
    for (const l of [0, depth - 0.22]) {
      const granite = l > 0 || inlet;
      const count = granite ? 6 : 24, width = 2 * half / count;
      for (let j = 0; j < count; j++) {
        const u = j * width - half;
        strip(l, l + 0.22, u, u + width, granite ? band : clay[j % 3], 0.93 + 0.06 * Math.sin(j * 2.3));
      }
      const s = l ? l - 0.06 : l + 0.22;
      strip(s, s + 0.06, -half, half, slate, 1.15);
      contact(shadows, at(s + 0.03, -half), at(s + 0.03, half), 0.02, 0.2);
    }

    // Clip just the inside corners of the granite. Four neighbouring
    // cuts receive one dark square on the diagonal, slightly recessed.
    const grid = (i, j) => at(0.28 + pitch * i, pitch * (j - 3));
    const cut = 0.19;
    for (let i = 0; i < 4; i++) {
      for (let j = 0; j < 6; j++) {
        const stone = [];
        for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
          const x = i + u, y = j + v;
          if (!x || !y || x === 4 || y === 6) stone.push(grid(x, y));
          else {
            const across = grid(x + (u ? -cut : cut), y), along = grid(x, y + (v ? -cut : cut));
            if (u === v) stone.push(along, across);
            else stone.push(across, along);
          }
        }
        this.stone(stone, coping, 1.08 + 0.08 * Math.sin(i * 3.7 + j * 2.3), 0.011);
        if (i && j) this.stone([grid(i - cut, j), grid(i, j - cut), grid(i + cut, j), grid(i, j + cut)],
          slate, 1.03, 0.007, -0.002);
      }
    }
    return axis.point(start);
  }

  // Turn a soldier course around all three exposed sides of the fan.
  // Both slate edges follow the same mitres as the granite frame.
  apronBorder(corners, shadows) {
    const trim = 0.055;
    for (let i = 1; i <= 3; i++) {
      const left = corners[i], right = corners[i + 1];
      const cut = (t, d) => mix(left(-d), right(-d), t);
      const count = Math.round(edgeFrame(left(0), right(0)).length / 0.11);
      for (let k = 0; k < count; k++) {
        const l = k / count, r = (k + 1) / count;
        const key = k === 0 || k === count - 1 || k % 12 === 6;
        this.stone([cut(l, trim), cut(r, trim), cut(r, apronWidth - trim), cut(l, apronWidth - trim)],
          key ? pale : clay[(i + k) % 3], key ? 0.92 : 0.9 + 0.07 * Math.sin(k * 3.1 + i), 0.008);
      }
      for (const d of [0, apronWidth - trim]) {
        const n = Math.ceil(count / 7);
        for (let k = 0; k < n; k++) {
          const l = k / n, r = (k + 1) / n;
          this.stone([cut(l, d), cut(r, d), cut(r, d + trim), cut(l, d + trim)], slate, 1.19, 0.007);
        }
        contact(shadows, left(-d - trim / 2), right(-d - trim / 2), 0.02, 0.22);
      }
    }
  }

  // Splay the side fields with the apron, but hold the middle three
  // rows of granite to the width of the approach. Each row spans from
  // one mitred border to the other, including at the turn into the sill.
  landing(outline, shadows, { crossCourse = false } = {}) {
    const corners = this.mitres(outline);
    this.apronBorder(corners, shadows);
    const [a, b, c, d, e, f] = this.frame(outline, corners);
    const distance = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
    const section = (l, r) => {
      const half = distance(l, r) / 2;
      return { half, at: x => mix(l, r, (1 + x / half) / 2) };
    };
    const slab = (near, far, l, r, color, tone, bevel = 0.018) =>
      this.stone([near.at(l), far.at(l), far.at(r), near.at(r)], color, tone, bevel);

    // Split the paving at both lips of the canopy drain. Measure back
    // from the sill so the flags meet the grate even on the skewed fan.
    const run = distance(mix(a, f, 0.5), mix(b, e, 0.5));
    const line = m => [mix(a, b, m / run), mix(f, e, m / run)];
    const lip = line(1.66), heel = line(1.36);
    const cuts = [[c, d], [b, e], lip, heel, [a, f]];
    let near = section(c, d), row = 0;
    for (let i = 1; i < cuts.length; i++) {
      const [left, right] = cuts[i - 1], [endLeft, endRight] = cuts[i];
      const drain = cuts[i] === heel;
      const bend = left === b;
      const first = near;
      const depth = distance(mix(left, right, 0.5), mix(endLeft, endRight, 0.5));
      const rows = Math.max(1, Math.round(depth / 0.78));
      for (let j = 1; j <= rows; j++, row++) {
        const finish = crossCourse && bend && j === 1 ? slate : coping;
        const far = section(mix(left, endLeft, j / rows), mix(right, endRight, j / rows));
        // Stagger the transverse joints in the wings. Interpolate both
        // ends independently so the last wedge lands on the angled edge.
        const rail = HALF_WALK + 0.21;
        const n = Math.max(1, Math.round(((near.half + far.half) / 2 - rail) / 1.18));
        for (const side of [-1, 1]) {
          const cut = (s, t) => s.at(side * (rail + (s.half - rail) * t));
          for (let k = row % 2 ? -0.5 : 0; k < n; k++) {
            const l = Math.max(0, k / n), r = Math.min(1, (k + 1) / n);
            const stone = [cut(near, l), cut(far, l), cut(far, r), cut(near, r)];
            this.stone(side > 0 ? stone : stone.reverse(), finish, 0.91 + 0.08 * Math.sin(k * 3 + row * 2));
          }
          const x = side < 0 ? -rail : HALF_WALK, r = x + 0.21;
          if (drain) {
            slab(near, far, x, r, pale, 0.94);
            continue;
          }
          // Fit whole clay soldiers between the flag joints. A pale
          // key turns the border at the bend and every third course.
          const count = Math.max(1, Math.round(distance(near.at(x), far.at(x)) / 0.11));
          const edge = (u, k) => mix(near.at(u), far.at(u), k / count);
          for (let k = 0; k < count; k++) {
            const key = k === 0 && (row % 3 === 0 || (bend && j === 1));
            this.stone([edge(x, k), edge(x, k + 1), edge(r, k + 1), edge(r, k)],
              key ? pale : clay[(row + k) % 3], key ? 0.94 : 0.93 + 0.07 * Math.sin(k * 2.3 + row), 0.009);
          }
          const y = side < 0 ? -HALF_WALK : HALF_FIELD;
          slab(near, far, y, y + HALF_WALK - HALF_FIELD, slate, 1.28, 0.014);
        }
        if (!drain) {
          for (let k = 0; k < 3; k++) {
            const x = HALF_FIELD * (2 * k / 3 - 1);
            slab(near, far, x, x + HALF_FIELD * 2 / 3, finish, 1.1 + 0.07 * Math.cos(k * 4 + row));
          }
        }
        near = far;
      }
      // One continuous contact strip per straight run, stopping at the grate.
      if (!drain) {
        for (const x of [-HALF_WALK, HALF_WALK]) contact(shadows, first.at(x), near.at(x), 0.018, 0.16);
      }
    }

    // Two grate panels per flag. The bars, slots and frame share edges
    // and finish against the slate borders on both sides of the walk.
    const start = section(...lip), end = section(...heel);
    const front = section(...line(1.61)), back = section(...line(1.41));
    slab(start, end, -HALF_WALK, -HALF_FIELD, slate, 1.52, 0.01);
    slab(start, end, HALF_FIELD, HALF_WALK, slate, 1.52, 0.01);
    const pitch = HALF_FIELD / 3, step = pitch / 17;
    for (let i = -3; i < 3; i++) {
      const x = i * pitch;
      slab(start, front, x, x + pitch, slate, 1.52, 0.006);
      slab(back, end, x, x + pitch, slate, 1.52, 0.006);
      for (let j = 0; j < 17; j++) {
        const l = x + j * step;
        slab(front, back, l, l + step, j % 2 ? slate : reveal, j % 2 ? 0.2 : 0.95, 0.005);
      }
    }
    for (const edge of [start, end]) contact(shadows, edge.at(-HALF_WALK), edge.at(HALF_WALK), 0.036, 0.26);
  }

  // Rotate the last course from the diagonal walk into the straight
  // Freemason sidewalk. Interpolate the two ends independently so the
  // stones share edges on the short and long sides of the fan.
  entrance(pts, mouth, shadows) {
    const [x, z] = pts.at(-1), [u, v] = pts.at(-2);
    const length = Math.hypot(x - u, z - v);
    const sill = 0.54, span = HALF_FIELD - 0.065;
    const point = (t, d) => {
      const [a, b] = mouth(d, sill);
      const s = x + (z - v) * d / length, h = z - (x - u) * d / length;
      return [s + (a - s) * t, h + (b - h) * t];
    };
    const course = (near, far) => (l, r, color, light, bevel = 0.015) =>
      this.stone([near(l), far(l), far(r), near(r)], color, light, bevel);
    const border = set => {
      set(-HALF_WALK, -HALF_FIELD, coping, 1.1);
      set(HALF_FIELD, HALF_WALK, coping, 1.1);
      set(-HALF_FIELD, -span, slate, 1.16, 0.009);
      set(span, HALF_FIELD, slate, 1.16, 0.009);
    };
    const rows = 7;
    for (let i = 0; i < rows; i++) {
      const set = course(d => point(i / rows, d), d => point((i + 1) / rows, d));
      border(set);
      const cut = j => span * (2 * j / 6 - 1);
      for (let j = i % 2 ? -0.5 : 0; j < 6; j++) {
        set(cut(Math.max(0, j)), cut(Math.min(6, j + 1)),
          i === 0 ? band : coping, 0.94 + 0.07 * Math.sin(i * 2.4 + j * 3));
      }
    }
    for (const d of [-HALF_WALK, HALF_WALK]) contact(shadows, point(0, d), point(1, d), 0.025, 0.18);

    // Square the last course to the sidewalk so the drain keeps a
    // constant width. Each panel lines up with one granite header.
    const line = inset => d => mouth(d, inset);
    const grate = course(line(sill), line(0.32));
    const rib = course(line(0.51), line(0.35));
    const header = course(line(0.32), line(0));
    border(course(line(sill), line(0)));
    grate(-span, span, slate, 0.54);
    contact(shadows, mouth(-span, 0.43), mouth(span, 0.43), 0.17, 0.3);
    const panels = 8, pitch = 2 * span / panels;
    for (let j = 0; j < panels; j++) {
      const l = -span + j * pitch;
      header(l, l + pitch, pale, 0.83 + 0.04 * (j % 2));
      for (let k = 0; k < 9; k++) {
        const r = l + pitch * (k + 0.34) / 9;
        rib(r, r + pitch * 0.54 / 9, reveal, 0.95, 0.006);
      }
    }
    return [-HALF_WALK, HALF_WALK].map(d => [point(0, d), point(1, d)]);
  }

  // Return the granite to the narrower sidewalk, then carry a clay
  // basket course around the bend against the gallery's slate edge.
  crossingFan(turn, sill, walk, shadows) {
    this.stone([walk[0], sill[0], sill[1], walk[1]], band, 1.06);
    const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
    // Measure the border across each local chord, not along the
    // oblique joints. Both neighbouring bays share the same end cut.
    const inset = (edge, opposite, i) => {
      const a = edge[Math.max(0, i - 1)], b = edge[Math.min(edge.length - 1, i + 1)];
      const [x, z] = edge[i], [u, v] = opposite[i];
      const depth = Math.abs((b[0] - a[0]) * (v - z) - (b[1] - a[1]) * (u - x)) / distance(a, b);
      return d => mix(edge[i], opposite[i], d / depth);
    };
    const rays = turn.map((p, i) => {
      const outer = inset(sill, turn, i), inner = inset(turn, sill, i);
      return [sill[i], outer(0.26), outer(0.32), inner(0.36), inner(0.30), inner(0.06), p];
    });
    for (let i = 1; i < rays.length; i++) {
      const a = rays[i - 1], b = rays[i];
      const strip = (k, color, light, bevel) =>
        this.stone([a[k], a[k + 1], b[k + 1], b[k]], color, light, bevel);
      strip(0, pale, 0.92);
      strip(1, slate, 1.12, 0.008);
      strip(3, pale, 0.95, 0.008);
      strip(5, pale, 0.95, 0.008);
      // Whole two-square repeats keep the weave turning across joints.
      const pairs = 2 * Math.round(distance(a[5], b[5]) / 0.48);
      this.basket((j, k) => mix(mix(a[5], a[4], k), mix(b[5], b[4], k), j / pairs), pairs, 1);
      contact(shadows, a[3], b[3], 0.018, 0.17);
      contact(shadows, a[1], b[1], 0.022, 0.21);

      // Insert extra courses as the fan opens towards the crossing.
      const depth = (distance(a[2], a[3]) + distance(b[2], b[3])) / 2;
      const rows = Math.max(2, Math.round(depth / 0.73));
      const cut = (ray, j) => mix(ray[2], ray[3], j / rows);
      for (let j = 0; j < rows; j++) {
        this.stone([cut(a, j), cut(a, j + 1), cut(b, j + 1), cut(b, j)],
          coping, 1 + 0.065 * Math.cos(i * 3.7 + j * 2.3));
      }
    }
  }

  // The mitred surround meets the clipped cheeks of the two bench
  // bays. Set the bricks inside its slate fillet, all flush with the walk.
  seatPanel(point, start, end, shadows) {
    const outline = [point(start, HALF_WALK), point(end, HALF_WALK),
      point(end, -HALF_WALK), point(start, -HALF_WALK)];
    const [a, b, c, d] = this.frame(outline);
    const cols = 16, rows = 18;
    const at = (i, j) => mix(mix(d, c, i / cols), mix(a, b, i / cols), j / rows);
    // In each diagonal repeat two cells run lengthwise and two
    // across. Start one cell outside the frame to cut half bricks
    // at the leading edges without disturbing the bond.
    for (let j = -1; j < rows; j++) {
      for (let i = -1; i < cols; i++) {
        const phase = (i - j + 4 * rows) % 4;
        if (phase !== 0 && phase !== 3) continue;
        const l = Math.max(0, i), r = Math.min(cols, i + (phase === 0 ? 2 : 1));
        const near = Math.max(0, j), far = Math.min(rows, j + (phase === 3 ? 2 : 1));
        if (l === r || near === far) continue;
        // Keep the colour variation independent of the diagonal repeat.
        const key = 17 * l + 7 * near + start;
        const shade = Math.sin(key * 2.3);
        const color = shade > 0.88 ? clay[1] : shade < -0.88 ? clay[2] : clay[0];
        this.stone([at(l, near), at(r, near), at(r, far), at(l, far)],
          color, 0.96 + 0.065 * Math.cos(key), 0.009);
      }
    }
    for (const [p, q] of [[a, b], [b, c], [c, d], [d, a]]) contact(shadows, p, q, 0.018, 0.17);
  }

  // Cut the cross course around a limestone key. Pair the small iron
  // inlets at the head of each run, outside the central walking line.
  walkBand(point, start, drain, shadows, half = HALF_FIELD) {
    const at = (t, d) => point(start + 0.16 + t, d);
    const key = 0.16, end = drain ? half - 0.32 : half;
    const pairs = Math.round((end - key) / 0.22);
    for (const side of [-1, 1]) {
      const left = side < 0 ? -end : key, right = side < 0 ? -key : end;
      this.basket((u, v) => at(-0.11 + v * 0.22, right - (right - left) * u / pairs), pairs, 1);
      for (const t of [-key, 0.11]) {
        this.stone([at(t, left), at(t + 0.05, left), at(t + 0.05, right), at(t, right)], slate, 1.13, 0.008);
        contact(shadows, at(t + 0.025, left), at(t + 0.025, right), 0.018, 0.13);
      }
      if (drain) this.walkInlet((t, d) => at(t, d + side * (end + key)), shadows);
    }

    // Split the corners on their mitres so each narrow end meets
    // the slate diamond, including on a skewed course.
    const corners = [at(-key, -key), at(key, -key), at(key, key), at(-key, key)];
    const diamond = corners.map((p, i) => mix(at(0, 0), mix(p, corners[(i + 1) % 4], 0.5), 0.61));
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4, k = (i + 2) % 4;
      const mid = mix(diamond[i], diamond[j], 0.5);
      this.stone([mix(corners[i], corners[j], 0.5), corners[j], mid, diamond[i]], coping, 1.16, 0.007);
      this.stone([corners[j], mix(corners[j], corners[k], 0.5), diamond[j], mid], pale, 0.91, 0.007);
    }
    this.stone(diamond, slate, 1.2, 0.009);
  }

  walkInlet(at, shadows) {
    const strip = (a, b, l, r, color, tone, depth = 0) =>
      this.stone([at(a, l), at(b, l), at(b, r), at(a, r)], color, tone, 0.003, depth);
    for (const [a, b] of [[-0.16, -0.121], [0.121, 0.16]]) {
      strip(a, b, -0.16, 0.16, coping, 1.04);
      strip(-0.121, 0.121, a, b, coping, 1.04);
    }
    for (const [a, b] of [[-0.121, -0.1], [0.1, 0.121]]) {
      strip(a, b, -0.121, 0.121, slate, 1.71);
      strip(-0.1, 0.1, a, b, slate, 1.71);
    }
    // Six narrow slots between the cast webs, 4 mm below grade.
    for (let i = 0; i < 13; i++) {
      const t = -0.1 + i * 0.2 / 13;
      strip(t, t + 0.2 / 13, -0.1, 0.1, slate, i % 2 ? 0.22 : 1.45, i % 2 ? -0.004 : 0);
    }
    contact(shadows, at(-0.12, 0), at(0.12, 0), 0.23, 0.27);
  }

  walk(pts, start, shadows, seatCentres) {
    // Start clear of both fillets. At bends, share the same mitre between
    // runs. Sharp returns are concealed by the granite terrace landings.
    const angles = pts.slice(1).map(([x, z], i) => Math.atan2(z - pts[i][1], x - pts[i][0]));
    const cut = angle => Math.abs(angle) < 0.5 ? Math.tan(angle / 2) : 0;
    let sinceBand = Infinity, firstBand = true;
    for (const [i, angle] of angles.entries()) {
      const [x, z] = pts[i], [u, v] = pts[i + 1];
      const length = Math.hypot(u - x, v - z);
      const begin = start;
      start = Math.max(0, start - length);
      if (length - begin < 0.5) continue;
      const dx = Math.cos(angle), dz = Math.sin(angle);
      const inCut = begin || !i ? 0 : cut(angle - angles[i - 1]);
      const outCut = i + 1 < angles.length ? cut(angles[i + 1] - angle) : 0;
      const point = (t, d) => {
        const offset = (t - begin) / (length - begin);
        const s = t + d * (outCut * offset - inCut * (1 - offset));
        return [x + dx * s + dz * d, z + dz * s - dx * d];
      };
      const slab = (a, b, l, r, color, tone, bevel) =>
        this.stone([point(a, l), point(b, l), point(b, r), point(a, r)], color, tone, bevel);

      for (const d of [-HALF_WALK, HALF_WALK]) {
        const bank = [point(begin, d), point(length, d)];
        this.banks.push(bank);
        contact(shadows, ...bank, 0.025, 0.27);
      }
      const runs = [];
      if (seatCentres && i === angles.length - 1) {
        // Fit the two panels to the bench widths and centre the
        // intervening cross course on the paired lanterns.
        const [first, last] = seatCentres;
        const middle = (first + last) / 2 - 0.16;
        for (const centre of seatCentres) this.seatPanel(point, centre - seatHalf, centre + seatHalf, shadows);
        runs.push([begin, first - seatHalf, 0], [first + seatHalf, middle, 0],
          [middle, last - seatHalf, 0.32], [last + seatHalf, length, 0]);
      } else {
        // One cross course every four flags. Carry the bond through
        // short chords of a bend until there is room for another band.
        const bays = Math.max(1, Math.round((length - begin) / 6));
        const step = (length - begin) / bays;
        for (let j = 0; j < bays; j++) {
          const joint = sinceBand < 4 ? 0 : 0.32;
          runs.push([begin + j * step, begin + (j + 1) * step, joint]);
          sinceBand = joint ? step : sinceBand + step;
        }
      }
      for (const [j, [a, b, joint]] of runs.entries()) {
        const count = Math.max(1, Math.round((b - a) / 1.5));
        const inner = HALF_FIELD - 0.12;
        const run = b - a - joint;
        const bricks = Math.max(1, Math.round(run / 0.24));
        // Carry the slate line out of the flares. The lighter granite
        // keys line up with the transverse brick bands on both sides.
        for (const side of [-1, 1]) {
          const strip = (s, t, l, r, color, tone, bevel) =>
            slab(s, t, side < 0 ? -r : l, side < 0 ? -l : r, color, tone, bevel);
          const fillet = HALF_FIELD + 0.042;
          if (joint) strip(a, a + joint, HALF_FIELD, HALF_WALK, pale, 1.15, 0.016);
          for (let k = 0; k < count * 2; k++) {
            const s = a + joint + k * run / (count * 2), t = s + run / (count * 2);
            strip(s, t, fillet, HALF_WALK, coping, 1.12 + 0.065 * Math.cos(k * 2.3), 0.016);
            strip(s, t, HALF_FIELD, fillet, slate, 1.1, 0.007);
          }
          // Fit full stretchers between the two headers, even on the
          // short runs at the bend. Leave the walking plane continuous.
          for (let k = 0; k < bricks; k++) {
            const s = a + joint + k * run / bricks;
            strip(s, s + run / bricks, inner, HALF_FIELD, clay[(k + j) % 3],
              0.94 + 0.075 * Math.cos(2.3 * k + j), 0.009);
          }
        }
        if (joint) {
          this.walkBand(point, a, firstBand, shadows);
          firstBand = false;
        }
        const size = run / count;
        for (let row = -1; row <= 1; row++) {
          const width = 2 * inner / 3, l = (row - 0.5) * width;
          for (let k = row ? 0 : -0.5; k < count; k++) {
            const s = a + joint + k * size;
            slab(Math.max(s, a + joint), Math.min(s + size, b), l, l + width,
              field, 1.05 + 0.07 * Math.sin(k * 2.3 + row * 3.7 + j), 0.022);
          }
        }
      }
    }
  }
}
