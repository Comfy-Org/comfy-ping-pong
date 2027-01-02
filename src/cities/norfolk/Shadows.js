import * as THREE from 'three';
import { groundShade } from './materials.js';

// The bevel splits each square corner into two points on the next ring.
// Consecutive entries with the same corner need only one triangle.
const padCorners = [0, 1, 1, 2, 2, 3, 3, 0];

// Diffuse contact shadows stay under the objects when the sun's shadow
// camera follows the player elsewhere. All the gradients share one mesh.
export class Shadows {
  positions = [];
  colors = [];
  indices = [];
  rangeSizes = [];
  _anchor = 0;

  // A sequence of concentric contours, innermost first. Positive winding
  // in the city plan, so the strip faces the sky.
  patch(x, y, z, turn, contours, lift = 0.028) {
    const first = this.indices.length, vertex = this.positions.length;
    const c = Math.cos(turn), s = Math.sin(turn);
    for (let row = 0; row < contours.length; row++) {
      const [points, alpha, inner] = contours[row];
      const n = points.length;
      const start = this.positions.length / 3;
      for (const [i, [u, v]] of points.entries()) {
        this.positions.push(x + c * u + s * v, y + lift, z - s * u + c * v);
        this.colors.push(0.01, 0.008, 0.018, alpha);
        const j = (i + 1) % n, a = start + i, b = start + j;
        if (inner) {
          const base = start - contours[row - 1][0].length;
          const left = base + inner[i], right = base + inner[j];
          this.indices.push(left, b, a);
          if (left !== right) this.indices.push(left, right, b);
        } else if (row) this.indices.push(a - n, b, a, a - n, b - n, b);
        else if (i >= 2) this.indices.push(start, a, a - 1);
      }
    }
    const triangles = (this.indices.length - first) / 3;
    if (!triangles) return;
    // Nearby fittings share one box. Compare the first world vertex to
    // the start of the run, since some contours use an absolute origin.
    const dx = this.positions[vertex] - this.positions[this._anchor];
    const dz = this.positions[vertex + 2] - this.positions[this._anchor + 2];
    if (first && dx * dx + dz * dz <= 4 * 4) {
      this.rangeSizes[this.rangeSizes.length - 1] += triangles;
    } else {
      this._anchor = vertex;
      this.rangeSizes.push(triangles);
    }
  }

  pad(x, y, z, w, d, turn = 0, fade = 1.6, strength = 0.53) {
    const box = (pad) => {
      const a = w / 2 + pad, b = d / 2 + pad;
      const k = pad * 0.55;
      return [[-a + k, -b], [a - k, -b], [a, -b + k], [a, b - k],
        [a - k, b], [-a + k, b], [-a, b - k], [-a, -b + k]];
    };
    const a = w / 2, b = d / 2;
    const core = [[-a, -b], [a, -b], [a, b], [-a, b]];
    this.patch(x, y, z, turn, [[core, strength], [box(fade * 0.32), strength * 0.38, padCorners], [box(fade), 0]]);
  }

  disc(x, y, z, radius, fade, strength, n = 10, lift) {
    const circle = (r) => Array.from({ length: n }, (_, i) => {
      const a = i * Math.PI * 2 / n;
      return [Math.cos(a) * r, Math.sin(a) * r];
    });
    this.patch(x, y, z, 0, [[circle(radius), strength], [circle(radius + fade * 0.29), strength * 0.47], [circle(radius + fade), 0]], lift);
  }

  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.positions, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.colors, 4));
    g.setIndex(this.indices);
    return g;
  }

  mesh() {
    const mesh = new THREE.Mesh(this.geometry(), groundShade());
    mesh.name = 'Contact shade';
    mesh.renderOrder = -1;
    return mesh;
  }
}
