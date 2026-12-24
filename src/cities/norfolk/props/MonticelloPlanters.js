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
    const end = at(1, 0.49 + 0.1 * Math.cos(t * 3), 0);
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
      // Cross the stem planes so a flower has support from either walk.
      for (const [dx, dz] of [[0.008, 0], [0, 0.008]]) {
        vertex([0, 0, 0], greens[4], 0.5);
        vertex([a - dx, h, b - dz], greens[1], 1);
        vertex([a + dx, h, b + dz], greens[1], 1);
      }
      // Tilt the flower out towards the walk. Each petal has a narrow
      // throat and a cupped, folded edge around the raised pollen disc.
      const radius = size * (0.238 + 0.039 * v);
      const rim = (t, r, lift) => [a + Math.cos(t) * r,
        h + lift * radius - 0.68 * Math.cos(t - angle) * r, b + Math.sin(t) * r];
      const tipOfStem = [a, h, b], pollen = [a, h + radius * 0.31, b];
      for (let k = 0; k < 6; k++) {
        const t = angle + k * TAU / 6;
        const tip = rim(t, radius * (1 + 0.08 * Math.sin(3 * t)), 0.23);
        const left = rim(t - TAU / 12, radius * 0.29, 0.11);
        const right = rim(t + TAU / 12, radius * 0.29, 0.11);
        vertex(pollen, centre, 1.85);
        vertex(left, centre, 0.71);
        vertex(right, centre, 0.71);
        vertex(tipOfStem, greens[1], 0.54);
        vertex(right, petal, 0.91);
        vertex(left, petal, 0.91);
        vertex(left, petal, 0.93);
        vertex(right, petal, 0.93);
        vertex(tip, petal, 1.38);
        for (const side of [-1, 1]) {
          const fold = rim(t + side * 0.53, radius * 0.61, 0.31);
          vertex(side < 0 ? left : right, petal, 0.93);
          vertex(fold, petal, 1.71);
          vertex(tip, petal, 1.38);
          vertex(fold, petal, 1.71);
          vertex(rim(t + side * 0.29, radius * 0.96, 0.34), petal, 1.52);
          vertex(tip, petal, 1.38);
        }
      }
    }
  }
  batch.add(coloredGeometry(points, colors), x, y, z);
}

function coloredGeometry(points, colors) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(points.length / 3 * 2), 2));
  g.computeVertexNormals();
  return g;
}

// Clip a soldier course into the brick verge. The eight groups of
// tapered pavers follow the cap joints, with narrow stone keys between
// them. Only the bevel rises above the surrounding walk.
function settingBed() {
  const points = [], colors = [];
  const joint = new THREE.Color(bronze), stone = new THREE.Color(cornice);
  const brick = FRONTAGE.brick.map(tone => new THREE.Color(tone));
  const pitch = TAU / 64;
  for (let i = 0; i < 64; i++) {
    const tone = i % 8 === 0 ? stone : brick[(i * 5 + Math.floor(i / 8)) % 3];
    const face = (cut, y, color) => {
      const point = (r, a) => [Math.sin(a) * r, y, Math.cos(a) * r, color];
      const a = (i - 0.5) * pitch + cut, b = (i + 0.5) * pitch - cut;
      return [point(0.84 + cut, a), point(1.17 - cut, a), point(1.17 - cut, b), point(0.84 + cut, b)];
    };
    const triangle = (...vertices) => {
      for (const [x, y, z, c] of vertices) {
        points.push(x, y, z);
        colors.push(c.r, c.g, c.b);
      }
    };
    const bed = face(0, 0.001, joint), top = face(0.006, 0.005, tone);
    triangle(top[0], top[1], top[2]);
    triangle(top[0], top[2], top[3]);
    for (let j = 0; j < 4; j++) {
      const k = (j + 1) % 4;
      triangle(bed[j], bed[k], top[k]);
      triangle(bed[j], top[k], top[j]);
    }
  }
  return coloredGeometry(points, colors);
}

// Three stems pass over each diagonal joint. The longer middle stem
// turns down the face, leaving the walk-facing stones and flutes visible.
function runners(pieces, shadows, x, y, z, phase) {
  const points = [], colors = [];
  for (let j = 0; j < 4; j++) {
    const t = (j + 0.5) * TAU / 4, u = Math.cos(t), v = Math.sin(t);
    const vertex = (r, h, offset, tint, light) => {
      points.push(u * r - v * offset, h, v * r + u * offset);
      colors.push(tint.r * light, tint.g * light, tint.b * light);
    };
    for (const strand of [-1, 0, 1]) {
      const seed = phase * 2 + j * 3 + strand * 2.3;
      const drop = 0.062 * Math.sin(seed), bend = Math.cos(seed);
      const stem = [[0.55, 0.532], [0.67, 0.728 + drop], [0.79, 0.68 + drop * 0.55],
        [0.903, 0.648 + bend * 0.014], [0.962, 0.58 + drop * 0.33], [0.956, 0.488 + drop * 0.86]];
      if (!strand) stem.push([0.941, 0.407 + drop], [0.926, 0.327 + drop]);
      else if (drop < 0) stem.push([0.924, 0.409 + drop]);
      const offset = i => strand * (0.05 + 0.015 * i) + 0.034 * Math.sin(i * 1.21 + seed);
      for (let i = 1; i < stem.length; i++) {
        const [a, lo] = stem[i - 1], [b, hi] = stem[i];
        const axis = offset(i);
        const stalk = (k, w) => vertex(...stem[k], offset(k) + w, greens[4], 0.78);
        stalk(i - 1, -0.006); stalk(i, -0.006); stalk(i, 0.006);
        stalk(i - 1, -0.006); stalk(i, 0.006); stalk(i - 1, 0.006);

        // Rotate the leaves with the stem as it rounds the coping.
        const length = Math.hypot(b - a, hi - lo);
        const dr = (b - a) / length, dh = (hi - lo) / length;
        for (const side of [-1, 1]) {
          const tint = greens[(j + i + strand + side + greens.length) % greens.length];
          const size = (0.143 - i * 0.008) * (1 + 0.19 * Math.sin(seed + side * i));
          const reach = 0.73 + 0.31 * Math.cos(seed + side * i * 1.6);
          const leaf = (along, across, lift, shade) => vertex(
            b + size * (dr * along - dh * lift), hi + size * (dh * along + dr * lift),
            axis + side * size * across, tint, shade);
          for (const edge of [-1, 1]) {
            const shoulder = () => leaf(0.21 + edge * 0.31, 0.42 - edge * 0.14, 0.14, 0.98);
            const fold = () => leaf(0.32, 0.46, 0.36, 1.68);
            const edgePoint = () => leaf(reach * 0.67 + edge * 0.22, 0.66 - edge * 0.21, 0.19, 1.19);
            leaf(0, 0, 0, 0.47); shoulder(); fold();
            fold(); shoulder(); edgePoint();
            fold(); edgePoint(); leaf(reach, 0.88, 0.13, 1.36);
          }
        }
      }
      const at = offset(3);
      shadows.disc(x + u * 0.83 - v * at, y + 0.62, z + v * 0.83 + u * at, 0.032, 0.064, 0.38, 12, 0.004);
    }
  }
  pieces.add(coloredGeometry(points, colors), x, y, z);
}

// Four round-bottomed flutes per capstone. The recess tapers out
// below the shoulder, with a short shadow return under the coping.
function bowl() {
  const profile = [[0.767, 0.117], [0.816, 0.151], [0.827, 0.178],
    [0.884, 0.407], [0.896, 0.434], [0.896, 0.453], [0.854, 0.468]];
  const path = profile.map(([r, h]) => new THREE.Vector2(r, h));
  const shade = [0.46, 0.87, 1, 0.98, 0.88, 0.69, 0.39];
  const recess = [0.038, 0.029, 0.006, 0, 0, 0.006, 0.029];
  const shell = tinted(new THREE.LatheGeometry(path, 32 * recess.length), precast);
  const { position, color } = shell.attributes;
  for (let i = 0; i < position.count; i++) {
    const level = i % path.length;
    const flute = Math.floor(i / path.length) % recess.length;
    const inset = level === 2 || level === 3 ? recess[flute] : 0;
    const k = 1 - inset / path[level].x;
    position.setX(i, position.getX(i) * k);
    position.setZ(i, position.getZ(i) * k);
    const light = (1 - 13 * inset) * shade[level];
    color.setXYZ(i, color.getX(i) * light, color.getY(i) * light, color.getZ(i) * light);
  }
  const flat = shell.toNonIndexed();
  flat.computeVertexNormals();
  return flat;
}

export function monticelloWells(sites, groundAt, shadows) {
  const pieces = new Parts(), casting = bowl(), bed = settingBed();
  for (const [index, { at: [x, z], id, guardRadius: r }] of sites.entries()) {
    const base = groundAt(x, z), soil = base + 0.536;
    const ring = (section, tint, start = 0, span = TAU, n = 48) => {
      const path = section.map(([radius, h]) => new THREE.Vector2(radius, h));
      const lathe = new THREE.LatheGeometry(path, n, start, span).toNonIndexed();
      lathe.computeVertexNormals();
      pieces.add(tinted(lathe, tint), x, base, z);
    };
    pieces.add(bed.clone(), x, base, z);
    // A recessed foot, a bevel at the toe and a narrow shadow line
    // under the coping echo the courses on the Monticello stairs.
    ring([[0.853, 0], [0.853, 0.035], [0.826, 0.044]], slate);
    ring([[0.85, 0.028], [0.877, 0.041], [0.877, 0.085], [0.854, 0.103], [0.744, 0.103]], cornice);
    ring([[0.749, 0.1], [0.749, 0.119], [0.773, 0.121]], bronze);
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
    // A tight contact line at the plinth falls off into the softer
    // shade of the overhanging cap. Match the 48-sided foot exactly.
    const contour = r => Array.from({ length: 48 }, (_, i) => [r * Math.cos(i * TAU / 48), r * Math.sin(i * TAU / 48)]);
    shadows.patch(x, base, z, 0, [[contour(0.853), 0.94], [contour(0.883), 0.74],
      [contour(0.946), 0.34], [contour(1.07), 0.12], [contour(1.23), 0]], 0.008);
    shadows.disc(x, soil, z, 0.27, 0.45, 0.73, 18, 0.009);

    // Stagger low pairs of flowers around an inner ring of taller
    // foliage. Shift the colour groups from tree to tree along the walk.
    runners(pieces, shadows, x, base, z, index);
    for (let j = 0; j < 20; j++) {
      const t = j * TAU / 20 + index * TAU / 8, inner = j % 2 === 1;
      const radius = inner ? 0.367 : 0.536;
      const px = x + Math.cos(t) * radius, pz = z + Math.sin(t) * radius;
      const wave = Math.cos(4 * t + index * Math.PI);
      const size = inner ? 0.434 + 0.064 * wave : 0.296 + 0.048 * wave;
      shadows.disc(px, soil, pz, 0.081, 0.152, 0.49, 8, 0.011);
      const flower = flagColors[3 + (Math.floor((j + 2) / 5) + index) % 2];
      tuft(pieces, px, soil - 0.002, pz, size, id + 3.7 * j, inner ? null : flower);
    }
  }
  return pieces.mesh(planterFinish(), 'Monticello tree planters');
}
