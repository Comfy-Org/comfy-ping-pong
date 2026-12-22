import * as THREE from 'three';
import { Flat } from '../geometry.js';
import { FRONTAGE, GREEN_STONE } from '../materials.js';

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

    // Each petal is a single pale stone with a darker inset. Cut the
    // centre from the same radial bearings so no sidewalk seams show.
    for (let i = 0; i < 16; i++) {
      const a = i * Math.PI / 8;
      const kite = (root, shoulder, tip, angle) => [point(root, a), point(shoulder, a + angle),
        point(tip, a), point(shoulder, a - angle)];
      this.stone(kite(0.44, 1.68, 2.69, 0.18), pale, 0.9, 0.023);
      this.stone(kite(1.02, 1.84, 2.51, 0.098), i % 2 ? field : slate, 1.07, 0.023);
    }
    for (let i = 0; i < 16; i++) {
      const a = i * Math.PI / 8, b = a + Math.PI / 8;
      const arc = (lo, hi) => [point(lo, a), point(lo, b), point(hi, b), point(hi, a)];
      this.stone(arc(0.37, 0.55), coping, i % 2 ? 1 : 1.12);
      this.stone(arc(0.29, 0.37), slate, 0.89, 0.014);
    }
    const disc = Array.from({ length: 16 }, (_, i) => point(0.29, i * Math.PI / 8));
    this.shape(disc);

    // Three cuts per petal. Use the same angles through every course
    // so their chords meet exactly, even at the narrow dark reveal.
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
        for (let k = -2; k < 2; k++) slab(a, a + 0.2, k * HALF_FIELD / 2, (k + 1) * HALF_FIELD / 2, band, 0.93, 0.027);
        const size = (step - 0.2) / count;
        for (let row = -1; row <= 1; row++) {
          const width = 2 * HALF_FIELD / 3, l = (row - 0.5) * width;
          for (let k = row ? 0 : -0.5; k < count; k++) {
            const s = a + 0.2 + k * size;
            slab(Math.max(s, a + 0.2), Math.min(s + size, b), l, l + width,
              field, 1.05 + 0.07 * Math.sin(k * 2.3 + row * 3.7 + j), 0.022);
          }
        }
      }
    }
  }
}
