import * as THREE from 'three';
import { Flat } from '../geometry.js';
import { STREET } from '../landmarks/Podium.js';
import { FRONTAGE, GREEN_STONE, flagColors, leafTints } from '../materials.js';

export const HALF_FIELD = 1.37, HALF_WALK = 1.54;
const RING = 6.08;

// Keep the aggregate's grain continuous through the cut stones. Vertex
// colours are linear multipliers over the same world-mapped stone.
const base = new THREE.Color(GREEN_STONE).toArray();
const tint = color => new THREE.Color(color).toArray().map((c, i) => c / base[i]);
const field = tint(GREEN_STONE), coping = tint(FRONTAGE.cornice);
const band = tint(FRONTAGE.stone), reveal = tint(FRONTAGE.roofs[1]);
const pale = tint(FRONTAGE.lintel), slate = tint(FRONTAGE.slate);

export class GreenPaving extends Flat {
  tones = [];
  indices = [];
  openings = [];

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

  // All four corners follow the cut, including on tapered stones. Feather
  // the contact shade out of each recessed joint onto the flush face.
  stone(corners, color, tone, bevel = 0.018) {
    const rim = this.at.length / 3, face = rim + 4;
    const vertex = (x, y, z, light) => {
      this.at.push(x, y, z);
      this.tones.push(color[0] * light, color[1] * light, color[2] * light);
    };
    for (const [x, z] of corners) vertex(x, -0.005, z, tone * 0.34);
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      let [x, z] = corners[i];
      for (const k of [j, (i + 3) % 4]) {
        const dx = corners[k][0] - corners[i][0], dz = corners[k][1] - corners[i][1];
        const f = bevel / Math.hypot(dx, dz);
        x += f * dx;
        z += f * dz;
      }
      vertex(x, 0, z, tone);
      this.indices.push(rim + i, rim + j, face + j, rim + i, face + j, face + i);
    }
    this.indices.push(face, face + 1, face + 2, face, face + 2, face + 3);
  }

  roundel(point) {
    // Cut the coping between consecutive tangent points at the benches.
    const openings = this.openings.sort(([a], [b]) => a - b);
    for (let i = 0; i < openings.length; i++) {
      const start = openings[i][1];
      const end = i + 1 < openings.length ? openings[i + 1][0] : openings[0][0] + Math.PI * 2;
      const n = Math.max(1, Math.round((end - start) * RING / 0.48));
      const outer = RING + HALF_WALK - HALF_FIELD;
      for (let j = 0; j < n; j++) {
        const a = start + (end - start) * j / n, b = start + (end - start) * (j + 1) / n;
        this.stone([point(RING - 0.02, a), point(RING - 0.02, b), point(outer, b), point(outer, a)],
          coping, 1.1 + 0.05 * Math.cos(j * 3.1), 0.014);
      }
    }

    // The planting sits in the centre of the mapped loop. Keep a
    // flush stone rim and the full walking width around it.
    this.flowerCarpet(point);
    for (let i = 0; i < 48; i++) {
      const a = i * Math.PI / 24, b = (i + 1) * Math.PI / 24;
      const course = (inner, outer, color, light, bevel) =>
        this.stone([point(inner, a), point(inner, b), point(outer, b), point(outer, a)],
          color, light * (1 + 0.055 * Math.cos(i * 2.4 + inner)), bevel);
      course(2.72, 2.81, slate, 0.88, 0.014);
      course(2.81, 3.11, coping, 1.1);
      course(3.11, 3.22, reveal, 0.54, 0.032);
      course(3.22, 4.55, field, 1.1);
      course(4.55, 5.92, field, 1);
      course(5.92, RING, band, 0.91, 0.026);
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
    for (let i = 0; i < 48; i++) {
      vertex(...point(2.72, i * Math.PI / 24), 0, greens[4], 0.24);
      this.indices.push(centre, centre + 1 + (i + 1) % 48, centre + 1 + i);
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

  // Tangent fillets run from the straight walk to the outer ring.
  // Measure each side independently because the paths miss the centre.
  flare([[x, z], [u, v], next], cx, cz, tight) {
    const len = Math.hypot(u - x, v - z);
    const dx = (u - x) / len, dz = (v - z) / len;
    const along = (cx - x) * dx + (cz - z) * dz;
    const across = (cx - x) * dz - (cz - z) * dx;
    // The mall walk bends before its first full slab. Follow the next
    // segment past that bend so the last course meets the slab exactly.
    const turn = next && Math.atan2(next[1] - v, next[0] - u);
    const point = (t, d) => {
      if (t <= len || !next) return [x + dx * t + dz * d, z + dz * t - dx * d];
      const c = Math.cos(turn), s = Math.sin(turn);
      return [u + (t - len) * c + s * d, v + (t - len) * s - c * d];
    };
    const edges = [-1, 1].map(side => {
      const radius = side === tight ? 1.65 : 2.82;
      const d = side * (HALF_FIELD + radius);
      const angle = Math.acos(side * (d - across) / (RING + radius));
      const t = along + (RING + radius) * Math.sin(angle);
      return { side, radius, d, angle, t };
    });
    const start = Math.max(...edges.map(edge => edge.t));
    // Carry the coping around both curves. Each transverse course
    // shares the ends of those stones, including on the skew approaches.
    const rows = 10, cols = 6;
    const section = (j) => {
      const k = j / rows;
      const ends = edges.map(({ side, radius, d, angle, t }) => {
        const at = r => point(start + (t - start) * k - r * Math.sin(angle * k),
          d - side * r * Math.cos(angle * k));
        return [at(radius), at(radius - (HALF_WALK - HALF_FIELD))];
      });
      const [[left, outerLeft], [right, outerRight]] = ends;
      const cut = i => left.map((v, n) => v + (right[n] - v) * i / cols);
      return { cut, outerLeft, outerRight };
    };
    let near = section(0);
    for (let j = 0; j < rows; j++) {
      const far = section(j + 1);
      this.stone([far.outerLeft, near.outerLeft, near.cut(0), far.cut(0)], coping, 1.1);
      this.stone([far.cut(cols), near.cut(cols), near.outerRight, far.outerRight], coping, 1.1);
      for (let i = j % 2 ? -0.5 : 0; i < cols; i++) {
        const l = Math.max(0, i), r = Math.min(cols, i + 1);
        this.stone([far.cut(l), near.cut(l), near.cut(r), far.cut(r)],
          field, 1.09 + 0.09 * Math.cos(i * 4 + j * 2.2), 0.016);
      }
      near = far;
    }
    const angle = ([px, pz]) => Math.atan2(pz - cz, px - cx);
    this.openings.push([angle(near.cut(cols)), angle(near.cut(0))]);
    return start;
  }

  // Mitre the granite border and thin slate inset together. Walk the
  // convex outline in positive plan order so both normals point inward.
  // The inner polygon clips the staggered terrace flags.
  frame(outline) {
    const normals = outline.map(([x, z], i) => {
      const [u, v] = outline[(i + 1) % outline.length];
      const span = Math.hypot(u - x, v - z);
      return [(z - v) / span, (u - x) / span];
    });
    const corners = outline.map(([x, z], i) => {
      const [a, b] = normals.at(i - 1), [c, d] = normals[i];
      const scale = 1 / (1 + a * c + b * d);
      return inset => [x + (a + c) * inset * scale, z + (b + d) * inset * scale];
    });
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

  // Broad pours in the event apron with saw cuts running through
  // from the west walk. Keep the whole floor in the path batch.
  eventFloor(outline) {
    const [[x, z], [u], [, v]] = this.frame(outline);
    const cols = 5, rows = 12;
    const corner = (i, j) => [x + (u - x) * i / cols, z + (v - z) * j / rows];
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < cols; i++) {
        this.stone([corner(i, j), corner(i, j + 1), corner(i + 1, j + 1), corner(i + 1, j)],
          field, 0.84 + 0.06 * Math.sin(i * 1.9 + j * 3.2), 0.022);
      }
    }
  }

  // The lantern footing sits on a dark socket surrounded by eight
  // flush wedge stones. Leave the iron's contact shade over both courses.
  lampCollar(x, z) {
    const point = (i, r) => {
      const a = (i + 0.5) * Math.PI / 4;
      return [x + r * Math.cos(a), z + r * Math.sin(a)];
    };
    this.shape(Array.from({ length: 8 }, (_, i) => point(i, 0.26)));
    for (let i = 0; i < 8; i++) {
      const course = (r, s) => [point(i, r), point(i + 1, r), point(i + 1, s), point(i, s)];
      this.stone(course(0.19, 0.26), slate, 0.86, 0.01);
      this.stone(course(0.26, 0.49), coping, i % 2 ? 1 : 1.1, 0.016);
    }
  }

  // The two rows of bearing stones sit under the cast feet. Clip the
  // rear returns inside the existing brick bay and stop at the walk edge.
  seatBay(point) {
    const block = (l, r, back, front, color, light) => this.stone([
      point(l, back), point(l, front), point(r, front), point(r, back),
    ], color, light, 0.015);
    for (let i = 0; i < 4; i++) {
      const l = (i - 2) * 0.58;
      block(l, l + 0.58, -0.66, -0.46, coping, 1.04);
      block(l, l + 0.58, -0.46, 0, band, i % 2 ? 0.83 : 0.91);
      block(l, l + 0.58, 0, 0.43, band, i % 2 ? 0.94 : 0.86);
    }
    for (const side of [-1, 1]) {
      const mitre = [point(1.16 * side, -0.66), point(1.16 * side, -0.35),
        point(1.41 * side, -0.35), point(1.41 * side, -0.41)];
      this.stone(side > 0 ? mitre : mitre.reverse(), coping, 1.04, 0.014);
      const l = side < 0 ? -1.41 : 1.16;
      for (const v of [-0.35, 0.19]) block(l, l + 0.25, v, v + 0.54, coping, 1.08);
    }
    block(-1.16, 1.16, 0.43, 0.51, slate, 1.2);
    for (let i = -5; i < 5; i++) block(i * 0.232, (i + 1) * 0.232, 0.51, 0.73,
      coping, 1.04 + 0.1 * Math.sin(i * 2.3));
  }

  // Splay the side fields with the apron, but hold the middle three
  // rows of granite to the width of the approach. Each row spans from
  // one mitred border to the other, including at the turn into the sill.
  landing(outline, shadows) {
    const [a, b, c, d, e, f] = this.frame(outline);
    const mix = (p, q, t) => p.map((v, i) => v + (q[i] - v) * t);
    const distance = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
    const section = (l, r) => {
      const half = distance(l, r) / 2;
      return { half, at: x => mix(l, r, (1 + x / half) / 2) };
    };
    const slab = (near, far, l, r, color, tone, bevel = 0.018) =>
      this.stone([near.at(l), far.at(l), far.at(r), near.at(r)], color, tone, bevel);

    let near = section(c, d), row = 0;
    for (const [left, right, endLeft, endRight] of [[c, d, b, e], [b, e, a, f]]) {
      const depth = distance(mix(left, right, 0.5), mix(endLeft, endRight, 0.5));
      const rows = Math.round(depth / 0.78);
      for (let j = 1; j <= rows; j++, row++) {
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
            this.stone(side > 0 ? stone : stone.reverse(), coping, 0.91 + 0.08 * Math.sin(k * 3 + row * 2));
          }
          const x = side < 0 ? -rail : HALF_WALK;
          slab(near, far, x, x + 0.21, band, 0.91);
          const y = side < 0 ? -HALF_WALK : HALF_FIELD;
          slab(near, far, y, y + HALF_WALK - HALF_FIELD, slate, 1.28, 0.014);
        }
        for (let i = 0; i < 3; i++) {
          const x = HALF_FIELD * (2 * i / 3 - 1);
          slab(near, far, x, x + HALF_FIELD * 2 / 3, coping, 1.1 + 0.07 * Math.cos(i * 4 + row));
        }
        near = far;
      }
    }

    // A flush trench drain below the canopy drip line. Recess the
    // slotted bed under short runs of ribs with dark expansion joints.
    const run = distance(mix(a, f, 0.5), mix(b, e, 0.5));
    const line = m => section(mix(a, b, m / run), mix(f, e, m / run));
    const start = line(1.61), end = line(1.41);
    const axis = line(1.51);
    const [x, z] = axis.at(0), [u, v] = axis.at(1);
    shadows.pad(x, STREET, z, 2 * HALF_WALK, 0.3, Math.atan2(z - v, u - x), 0.12, 0.24);
    slab(line(1.66), line(1.36), -HALF_WALK, HALF_WALK, slate, 0.52, 0.034);
    for (let i = -3; i < 3; i++) {
      const offset = i * 0.5;
      for (let j = 0; j < 8; j++) {
        const l = offset + j * 0.06 + 0.021;
        slab(start, end, l, l + 0.038, reveal, 1.06, 0.008);
      }
    }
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
    const shade = ([a, b], [c, d], width, strength) =>
      shadows.pad((a + c) / 2, STREET, (b + d) / 2, Math.hypot(c - a, d - b), width,
        Math.atan2(b - d, c - a), 0.095, strength);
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
    for (const d of [-HALF_WALK, HALF_WALK]) shade(point(0, d), point(1, d), 0.025, 0.18);

    // Square the last course to the sidewalk so the drain keeps a
    // constant width. Each panel lines up with one granite header.
    const line = inset => d => mouth(d, inset);
    const grate = course(line(sill), line(0.32));
    const rib = course(line(0.51), line(0.35));
    const header = course(line(0.32), line(0));
    border(course(line(sill), line(0)));
    grate(-span, span, slate, 0.54);
    shade(mouth(-span, 0.43), mouth(span, 0.43), 0.17, 0.3);
    const panels = 8, pitch = 2 * span / panels;
    for (let j = 0; j < panels; j++) {
      const l = -span + j * pitch;
      header(l, l + pitch, pale, 0.83 + 0.04 * (j % 2));
      for (let k = 0; k < 9; k++) {
        const r = l + pitch * (k + 0.34) / 9;
        rib(r, r + pitch * 0.54 / 9, reveal, 0.95, 0.006);
      }
    }
  }

  walk(pts, start) {
    // Start clear of both fillets. At bends, share the same mitre between
    // runs. Sharp returns are concealed by the granite terrace landings.
    const angles = pts.slice(1).map(([x, z], i) => Math.atan2(z - pts[i][1], x - pts[i][0]));
    const cut = angle => Math.abs(angle) < 0.5 ? Math.tan(angle / 2) : 0;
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

      // One cross course every four flags, with a half bond down the centre.
      const bays = Math.max(1, Math.round((length - begin) / 6));
      const step = (length - begin) / bays;
      for (let j = 0; j < bays; j++) {
        const a = begin + j * step, b = a + step;
        const count = Math.max(1, Math.round(step / 1.5));
        for (let k = 0; k < count * 2; k++) {
          const s = a + k * step / (count * 2), t = a + (k + 1) * step / (count * 2);
          const tone = 1.12 + 0.065 * Math.cos(k * 2.3);
          slab(s, t, -HALF_WALK, -HALF_FIELD, coping, tone, 0.032);
          slab(s, t, HALF_FIELD, HALF_WALK, coping, tone, 0.032);
        }
        // Short warm setts with a light key at each third, aligned
        // with the three runs of flags. Slate isolates each cut edge.
        const joint = 0.32;
        for (const t of [a, a + joint - 0.05]) {
          slab(t, t + 0.05, -HALF_FIELD, HALF_FIELD, slate, 1.13, 0.009);
        }
        const pitch = 2 * HALF_FIELD / 12;
        for (let k = 0; k < 12; k++) {
          const l = -HALF_FIELD + k * pitch;
          slab(a + 0.05, a + joint - 0.05, l, l + pitch,
            k % 4 === 0 || k % 4 === 3 ? band : coping, 0.92 + 0.08 * Math.sin(k * 4), 0.014);
        }
        const size = (step - joint) / count;
        for (let row = -1; row <= 1; row++) {
          const width = 2 * HALF_FIELD / 3, l = (row - 0.5) * width;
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
