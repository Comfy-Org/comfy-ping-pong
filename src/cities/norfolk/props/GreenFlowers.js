import * as THREE from 'three';
import { flagColors, leafTints, planterFinish } from '../materials.js';

const TAU = Math.PI * 2;
const greens = leafTints.map(t => new THREE.Color(t));
const [gold, red, cream] = flagColors.slice(2).map(t => new THREE.Color(t));

// The planting at the five-way junction needs its own depth-tested
// surface. Ordered paving would paint the back flowers over the front.
export function flowerBed([x, z], street, radius) {
  const points = [], colors = [], faces = [];
  let seed = 1971;
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  function vertex(u, y, v, color, shade) {
    colors.push(color.r * shade, color.g * shade, color.b * shade);
    points.push(u, y, v);
    return points.length / 3 - 1;
  }

  // Close the dark underplanting down to the 48 chords of the slate
  // surround. Roll the outer leaves down to the stone, clear of the drain.
  const height = r => 0.024 + 0.17 * (1 - (r / radius) ** 2);
  const centre = vertex(0, height(0), 0, greens[4], 0.47);
  for (let j = 1; j <= 6; j++) {
    const r = radius * j / 6;
    for (let i = 0; i < 48; i++) {
      const angle = TAU * i / 48;
      const a = vertex(r * Math.cos(angle), j === 6 ? 0 : height(r), r * Math.sin(angle),
        greens[4], 0.26 + random() * 0.23);
      const b = i === 47 ? a - 47 : a + 1;
      if (j === 1) faces.push(centre, b, a);
      else faces.push(a - 48, b - 48, b, a - 48, b, a);
    }
  }

  // Fold broad leaves over each other. The raised centres hide the
  // stems, with the leaf tips falling into the neighbouring clumps.
  function plant(u, v, h, phase, bloom) {
    const r = Math.hypot(u, v);
    const margin = THREE.MathUtils.smoothstep(r, radius - 0.38, radius - 0.12);
    const spread = Math.min(0.15 + margin * 0.056, radius - r - 0.01);
    const root = vertex(u, Math.max(0.002, height(r) - 0.029), v, greens[4], 0.36);
    for (let i = 0; i < 7; i++) {
      const a = phase + i * 2.4, c = Math.cos(a), s = Math.sin(a);
      const leaf = greens[Math.floor(random() * greens.length)];
      const reach = spread * (0.68 + 0.32 * random());
      const outward = Math.max(0, (u * c + v * s) / radius);
      const tip = Math.max(0.008, h + (random() - 0.52 - margin * outward * 0.8) * reach);
      const side = w => vertex(u + reach * (0.52 * c - w * s), h + reach * 0.18,
        v + reach * (0.52 * s + w * c), leaf, 1.14);
      const left = side(-0.29), right = side(0.29);
      const end = vertex(u + c * reach, tip, v + s * reach, leaf, 0.74);
      faces.push(root, right, left, left, right, end);
    }
    if (!bloom) return;
    // Tilt the cups in different directions so the colour reads from
    // bench height as well as from above. A gold disc joins the petals.
    const size = 0.054 + random() * 0.037, y = h + 0.04 + random() * 0.038;
    const tilt = 0.31 + 0.56 * random();
    const rim = (a, r, lift, shade) => vertex(u + r * Math.cos(a),
      y + lift * size - tilt * r * Math.cos(a - phase), v + r * Math.sin(a), bloom, shade);
    // A pair of narrow stem faces meets the underside of the cup.
    const base = y - size * 0.28;
    for (const [du, dv] of [[0.005, 0], [0, 0.005]]) {
      const l = vertex(u - du, base + 0.006, v - dv, greens[1], 1.12);
      const r = vertex(u + du, base + 0.006, v + dv, greens[1], 1.12);
      faces.push(root, l, r);
    }
    const cup = vertex(u, base, v, greens[2], 0.74);
    const eye = vertex(u, y + size * 0.29, v, gold, 2.1);
    const throat = Array.from({ length: 5 }, (_, i) =>
      rim(phase + TAU * (i - 0.5) / 5, size * 0.31, 0, 0.94));
    for (let i = 0; i < 5; i++) {
      const a = phase + TAU * i / 5;
      const l = throat[i], r = throat[(i + 1) % 5];
      const p = rim(a - 0.51, size * 0.81, 0.32, 1.52);
      const q = rim(a + 0.51, size * 0.81, 0.32, 1.52);
      const tip = rim(a, size, 0.39 + 0.14 * Math.cos(3 * a), 2.05);
      faces.push(cup, l, r, eye, r, l, l, r, tip, l, tip, p, r, q, tip);
    }
  }

  // A low gold border, a broken cream ring and taller red drifts
  // around the centre. Stagger the planting across successive rows.
  for (let row = 0; row < 15; row++) {
    const n = Math.max(1, Math.round(TAU * row)), offset = random();
    for (let i = 0; i < n; i++) {
      const a = TAU * (i + offset + 0.55 * random()) / n;
      const r = 0.18 * row + random() * 0.044 + (row === 14 ? 0.034 : 0);
      const u = Math.cos(a) * r, v = Math.sin(a) * r;
      const drift = 0.5 * Math.sin(5 * a + r) + 0.28 * Math.sin(9 * a);
      const h = height(r) + (row === 14 ? 0.012 : 0.047) + 0.036 * drift + 0.036 * random();
      const color = row >= 12 || row < 3 ? gold : row === 10 ? cream : red;
      const bare = row === 14 || row === 9 || random() < 0.13;
      plant(u, v, h, a + TAU * random(), bare ? null : color);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(faces);
  geometry.computeVertexNormals();
  const mesh = new THREE.Mesh(geometry, planterFinish());
  mesh.name = 'MacArthur Green central flower bed';
  mesh.position.set(x, street, z);
  mesh.receiveShadow = true;
  return mesh;
}
