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
  // A skirt of broad leaves fills the space below the upright blades.
  // Fold each side down off the midrib, then turn the point out over
  // the mulch. The short leaves also fill gaps along the stair beds.
  for (let j = 0; j < 7; j++) {
    const t = seed + j * TAU / 7, u = Math.cos(t), v = Math.sin(t);
    const len = size * (0.85 + 0.13 * Math.sin(4 * t));
    const at = (d, h, w) => [len * (u * d - v * w), size * h, len * (v * d + u * w)];
    const tint = greens[(j + 2) % greens.length];
    const root = at(0, 0.035, 0), fold = at(0.54, 0.62, 0);
    const end = at(1, 0.32 + 0.16 * Math.cos(t * 3), 0);
    for (const side of [-1, 1]) {
      const edge = at(0.55, 0.45, side * 0.23);
      vertex(root, tint, 0.22);
      vertex(edge, tint, 0.84);
      vertex(fold, tint, 1.35);
      vertex(fold, tint, 1.35);
      vertex(edge, tint, 0.84);
      vertex(end, tint, 1.09);
    }
  }
  if (bloom) {
    const petal = new THREE.Color(bloom), centre = new THREE.Color(flagColors[2]);
    for (let j = 0; j < 3; j++) {
      const angle = seed + j * TAU / 3;
      const u = Math.cos(angle), v = Math.sin(angle);
      const h = size * (1.46 + j * 0.134 + 0.15 * u);
      const a = u * size * 0.46, b = v * size * 0.46;
      const heart = [a, h, b];
      // Cross the stem planes so a flower has support from either walk.
      for (const [dx, dz] of [[0.008, 0], [0, 0.008]]) {
        vertex([0, 0, 0], greens[4], 0.5);
        vertex([a - dx, h, b - dz], greens[1], 1);
        vertex([a + dx, h, b + dz], greens[1], 1);
      }
      // Tip the five petals away from the clump, varying the spread
      // and lift per stem so that the flowers also read in profile.
      const radius = size * (0.279 + 0.038 * v);
      const rim = (t, r, lift) => [a + Math.cos(t) * r,
        h + (lift - 0.72 * Math.cos(t - angle)) * r, b + Math.sin(t) * r];
      for (let k = 0; k < 5; k++) {
        const t = angle + k * TAU / 5;
        const tip = rim(t, radius, 0.23 + 0.12 * Math.sin(3 * t));
        const l = rim(t - 0.58, radius * 0.78, 0.4), r = rim(t + 0.58, radius * 0.78, 0.4);
        vertex([a, h + radius * 0.26, b], centre, 1.58);
        vertex(rim(t - TAU / 10, radius * 0.24, 0.32), centre, 0.87);
        vertex(rim(t + TAU / 10, radius * 0.24, 0.32), centre, 0.87);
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

// Four flutes per capstone. Run the grooves out into solid shoulders
// at each end and shade their valleys even outside the sun shadow map.
function bowl() {
  const profile = [[0.773, 0.105], [0.813, 0.151], [0.823, 0.176],
    [0.882, 0.411], [0.895, 0.435], [0.895, 0.456], [0.853, 0.468]];
  const path = profile.map(([r, h]) => new THREE.Vector2(r, h));
  const shade = [0.48, 0.9, 1, 0.92, 0.82, 0.62, 0.46];
  const shell = tinted(new THREE.LatheGeometry(path, 32 * 4), precast);
  const { position, color } = shell.attributes;
  for (let i = 0; i < position.count; i++) {
    const level = i % path.length;
    const groove = Math.floor(i / path.length) % 4 === 0 && (level === 2 || level === 3);
    const k = groove ? 1 - 0.034 / path[level].x : 1;
    position.setX(i, position.getX(i) * k);
    position.setZ(i, position.getZ(i) * k);
    const light = (groove ? 0.51 : 1) * shade[level];
    color.setXYZ(i, color.getX(i) * light, color.getY(i) * light, color.getZ(i) * light);
  }
  const flat = shell.toNonIndexed();
  flat.computeVertexNormals();
  return flat;
}

export function monticelloWells(sites, groundAt, shadows) {
  const pieces = new Parts(), casting = bowl();
  for (const { at: [x, z], id, guardRadius: r } of sites) {
    const base = groundAt(x, z), soil = base + 0.536;
    const ring = (section, tint, start = 0, span = TAU, n = 48) => {
      const path = section.map(([radius, h]) => new THREE.Vector2(radius, h));
      const lathe = new THREE.LatheGeometry(path, n, start, span).toNonIndexed();
      lathe.computeVertexNormals();
      pieces.add(tinted(lathe, tint), x, base, z);
    };
    // A recessed foot, a bevel at the toe and a narrow shadow line
    // under the coping echo the courses on the Monticello stairs.
    ring([[0.72, 0], [0.736, 0.04], [0.736, 0.092], [0.78, 0.105]], slate);
    ring([[0.732, 0.06], [0.784, 0.086], [0.784, 0.111], [0.772, 0.118]], cornice);
    pieces.add(casting.clone(), x, base, z);
    ring([[0.853, 0.468], [0.853, 0.49], [r - 0.017, 0.522], [r - 0.017, 0.584],
      [r - 0.031, 0.603], [0.748, 0.603], [0.73, 0.585], [0.73, 0.51]], bronze);
    // Return both cut ends of every stone into the recessed mortar.
    const cap = [[0.84, 0.49], [r, 0.513], [r, 0.594], [r - 0.022, 0.62],
      [0.745, 0.62], [0.72, 0.597], [0.72, 0.51]];
    const section = new THREE.Shape(cap.map(([radius, h]) => new THREE.Vector2(radius, h)));
    const end = tinted(new THREE.ShapeGeometry(section), cornice);
    const pitch = TAU / 8, joint = 0.014;
    for (let i = 0; i < 8; i++) {
      const start = i * pitch + joint / 2;
      ring(cap, lintel, start, pitch - joint, 6);
      for (const angle of [start, start + pitch - joint]) {
        pieces.add(end.clone(), x, base, z, angle - Math.PI / 2);
      }
    }
    pieces.add(tinted(new THREE.CircleGeometry(0.735, 48).rotateX(-Math.PI / 2), bronze), x, soil, z);
    shadows.disc(x, base, z, 0.727, 0.23, 0.83, 32, 0.014);
    shadows.disc(x, base, z, r - 0.09, 0.62, 0.44, 24);
    shadows.disc(x, soil, z, 0.27, 0.45, 0.73, 18, 0.009);

    // Stagger low pairs of flowers around an inner ring of taller
    // foliage. Shift the colour groups from tree to tree along the walk.
    for (let j = 0; j < 16; j++) {
      const t = j * TAU / 16 + id, inner = j % 2 === 1;
      const radius = inner ? 0.39 : 0.564;
      const px = x + Math.cos(t) * radius, pz = z + Math.sin(t) * radius;
      const size = (inner ? 0.389 : 0.26) + 0.023 * Math.cos(3 * t);
      shadows.disc(px, soil, pz, 0.081, 0.152, 0.49, 8, 0.011);
      tuft(pieces, px, soil - 0.002, pz, size, id + 3.7 * j, inner ? null : flagColors[j % 8 < 4 ? 3 : 4]);
    }
  }
  return pieces.mesh(planterFinish(), 'Monticello tree planters');
}
