import * as THREE from 'three';
import { Flat } from '../geometry.js';
import { FRONTAGE, GREEN_STONE } from '../materials.js';

export const HALF_FIELD = 1.37, HALF_WALK = 1.54;

// Keep the aggregate's grain continuous through the cut stones. Vertex
// colours are linear multipliers over the same world-mapped stone.
const base = new THREE.Color(GREEN_STONE).toArray();
const tint = color => new THREE.Color(color).toArray().map((c, i) => c / base[i]);
const field = tint(GREEN_STONE), coping = tint(FRONTAGE.cornice);
const band = tint(FRONTAGE.stone), reveal = tint(FRONTAGE.roofs[1]);

export class GreenPaving extends Flat {
  tones = [];
  indices = [];

  // Uncut aggregate in the curved flares and the petals.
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
    // Three cuts per petal. Use the same angles through every course
    // so their chords meet exactly, even at the narrow dark reveal.
    for (let i = 0; i < 48; i++) {
      const a = i * Math.PI / 24, b = (i + 1) * Math.PI / 24;
      const course = (inner, outer, color, light, bevel) =>
        this.stone([point(inner, a), point(inner, b), point(outer, b), point(outer, a)],
          color, light * (1 + 0.055 * Math.cos(i * 2.4 + inner)), bevel);
      course(2.81, 3.11, coping, 1.1);
      course(3.11, 3.22, reveal, 0.54, 0.032);
      course(3.22, 4.55, field, 1.1);
      course(4.55, 5.92, field, 1);
      course(5.92, 6.08, band, 0.83, 0.026);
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
