import * as THREE from 'three';
import { FRONTAGE, flagColors, leafTints, planterFinish } from '../materials.js';
import { Parts } from '../landmarks/parts.js';

const TAU = Math.PI * 2;
const greens = leafTints.map(t => new THREE.Color(t));
const { bronze, cornice, lintel, precast, slate } = FRONTAGE;

// Bake the colour into each piece so the whole row shares one mesh.
export function tinted(g, tone) {
  const color = new THREE.Color(tone);
  const rgb = new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3);
  for (let i = 0; i < rgb.count; i++) rgb.setXYZ(i, color.r, color.g, color.b);
  return g.setAttribute('color', rgb);
}

// Strap leaves rise from a dark centre, arch outwards and fold down
// at the tips. Colour the base of each blade in the shade of its neighbours.
export function tuft(batch, x, y, z, size, seed, bloom) {
  const points = [], colors = [];
  const vertex = ([a, b, c], tint, light) => {
    points.push(a, b, c);
    colors.push(tint.r * light, tint.g * light, tint.b * light);
  };
  for (let i = 0; i < 14; i++) {
    const angle = seed + i * 2.4, u = Math.cos(angle), v = Math.sin(angle);
    const reach = size * (0.48 + 0.04 * i);
    const h = size * (1.34 - 0.046 * i + 0.14 * Math.sin(angle * 3));
    const at = (r, rise, w) => [u * reach * r - v * size * w, h * rise, v * reach * r + u * size * w];
    const base = at(0.04, 0, 0), l = at(0.36, 0.86, -0.094), r = at(0.36, 0.86, 0.094);
    const mid = at(0.32, 0.94, 0), tip = at(1, 1.18 - i * 0.057 + 0.1 * Math.cos(angle), 0);
    const color = greens[i % greens.length];
    for (const [a, b, c, light] of [[base, l, mid, 0.31], [base, mid, r, 0.31],
      [tip, mid, l, 1.4], [tip, r, mid, 1.4]]) {
      vertex(a, color, light);
      vertex(b, color, b === mid ? 1.3 : 0.89);
      vertex(c, color, c === mid ? 1.3 : 0.89);
    }
  }
  if (bloom) {
    const petal = new THREE.Color(bloom), centre = new THREE.Color(flagColors[2]);
    for (let j = 0; j < 3; j++) {
      const angle = seed + j * TAU / 3;
      const u = Math.cos(angle), v = Math.sin(angle);
      const h = size * (1.36 + j * 0.134 + 0.15 * u);
      const a = u * size * 0.46, b = v * size * 0.46;
      const heart = [a, h, b];
      vertex([0, 0, 0], greens[4], 0.5);
      vertex([a - 0.01 * v, h, b + 0.01 * u], greens[1], 1);
      vertex([a + 0.01 * v, h, b - 0.01 * u], greens[1], 1);
      // Tip the five petals away from the clump, varying the spread
      // and lift per stem so that the flowers also read in profile.
      const radius = size * (0.25 + 0.038 * v);
      const rim = (t, r, lift) => [a + Math.cos(t) * r,
        h + (lift - 0.72 * Math.cos(t - angle)) * r, b + Math.sin(t) * r];
      for (let k = 0; k < 5; k++) {
        const t = angle + k * TAU / 5;
        const tip = rim(t, radius, 0.35), l = rim(t - 0.61, radius * 0.73, 0.36);
        const r = rim(t + 0.61, radius * 0.73, 0.36);
        for (const [p, q] of [[l, tip], [tip, r]]) {
          vertex(heart, centre, 1.38);
          vertex(p, petal, 1.59);
          vertex(q, petal, 1.36);
        }
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(points.length / 3 * 2), 2));
  g.computeVertexNormals();
  batch.add(g, x, y, z);
}

// The reveal beneath the oversailing coping follows the profile of
// the stepped beds. Eight separate sectors leave radial mortar joints.
export function monticelloWells(sites, groundAt, shadows) {
  const pieces = new Parts();
  for (const { at: [x, z], id, guardRadius: r } of sites) {
    const base = groundAt(x, z);
    const ring = (section, tint, start = 0, span = TAU, n = 48) => {
      const path = section.map(([radius, h]) => new THREE.Vector2(radius, h));
      const lathe = new THREE.LatheGeometry(path, n, start, span).toNonIndexed();
      lathe.computeVertexNormals();
      pieces.add(tinted(lathe, tint), x, base, z);
    };
    ring([[0.72, 0], [0.76, 0.05], [0.76, 0.13], [0.79, 0.15]], slate);
    ring([[0.75, 0.12], [0.81, 0.17], [0.88, 0.44]], precast);
    ring([[0.88, 0.44], [0.85, 0.46], [0.85, 0.52], [0.91, 0.56],
      [0.91, 0.595], [0.74, 0.595], [0.74, 0.51]], bronze);
    for (let i = 0; i < 8; i++) {
      const t = i * TAU / 8;
      ring([[0.84, 0.49], [r, 0.513], [r, 0.594], [r - 0.022, 0.62],
        [0.745, 0.62], [0.72, 0.597], [0.72, 0.51]], lintel, t + 0.009, TAU / 8 - 0.018, 6);
      ring([[0.792, 0.147], [0.82, 0.17], [0.89, 0.44], [0.86, 0.45]], cornice, t - 0.031, 0.062, 2);
    }
    pieces.add(tinted(new THREE.CircleGeometry(0.735, 48).rotateX(-Math.PI / 2), bronze), x, base + 0.536, z);
    shadows.disc(x, base, z, 0.77, 0.56, 0.69, 24);
    shadows.disc(x, base + 0.536, z, 0.27, 0.47, 0.73, 18, 0.009);
    for (let j = 0; j < 12; j++) {
      const t = j * TAU / 12, px = x + Math.cos(t) * 0.49, pz = z + Math.sin(t) * 0.49;
      shadows.disc(px, base + 0.536, pz, 0.081, 0.16, 0.46, 8, 0.011);
      tuft(pieces, px, base + 0.534, pz, j % 2 ? 0.31 : 0.273, id + 3.7 * j,
        j % 2 ? null : flagColors[j % 4 ? 3 : 4]);
    }
  }
  return pieces.mesh(planterFinish(), 'Monticello tree planters');
}
