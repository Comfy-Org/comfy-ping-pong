import { BufferGeometry, Color, Float32BufferAttribute, IcosahedronGeometry, LatheGeometry, Vector2 } from 'three';
import { FRONTAGE, flagColors, leafTints } from '../materials.js';
import { edgeFrame } from '../landmarks/Frontage.js';
import { tinted, tuft } from './MonticelloPlanters.js';

const { bronze, lintel, slate, tires } = FRONTAGE;
const greens = leafTints.map(t => new Color(t));
const straw = new Color(flagColors[4]);

// The court lamps have a narrow fluted foot and a single ribbed opal
// glass with a turned finial. Keep them in the court's colour batch.
function courtLamp(pieces, x, z) {
  const turn = (profile, tone, groove = 0) => {
    const g = new LatheGeometry(profile.map(([r, y]) => new Vector2(r, y)), groove ? 32 : 16);
    if (groove) {
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const row = i % profile.length;
        if (row === 0 || row === profile.length - 1 || Math.floor(i / profile.length) % 2 === 0) continue;
        const k = 1 - groove / profile[row][0];
        p.setXYZ(i, k * p.getX(i), p.getY(i), k * p.getZ(i));
      }
      g.computeVertexNormals();
    }
    pieces.add(tinted(g, tone), x, 0, z);
  };
  turn([[0.27, 0], [0.27, 0.083], [0.237, 0.115], [0, 0.115]], slate);
  turn([[0.22, 0.11], [0.22, 0.16], [0.194, 0.18], [0.184, 0.235],
    [0.172, 0.28], [0.139, 0.71], [0.139, 0.74]], tires, 0.014);
  turn([[0.14, 0.73], [0.162, 0.746], [0.162, 0.781], [0.13, 0.804],
    [0.122, 0.86], [0.091, 0.89], [0.071, 3.48], [0.116, 3.53],
    [0.12, 3.64], [0.177, 3.71], [0.177, 3.76], [0, 3.76]], slate);
  turn([[0.134, 3.75], [0.187, 3.84], [0.215, 3.98], [0.21, 4.08],
    [0.177, 4.165], [0.09, 4.23], [0.078, 4.24]], lintel, 0.009);
  turn([[0.082, 4.225], [0.094, 4.25], [0.068, 4.29], [0.058, 4.335], [0, 4.36]], lintel);
}

// A low spray of grass, with fine straw-coloured tips catching light
// above the broad leaves. Each blade broadens at the fold.
function grassSpray(batch, x, z, size, seed) {
  const vertices = [], colours = [];
  const vertex = (point, c, light) => {
    vertices.push(...point);
    colours.push(c.r * light, c.g * light, c.b * light);
  };
  for (let i = 0; i < 18; i++) {
    const angle = seed + i * 2.4, u = Math.cos(angle), v = Math.sin(angle);
    const reach = 0.31 + (i % 5) * 0.157, high = 1.54 - 0.64 * reach + 0.17 * Math.sin(i * 5 + seed);
    const at = (r, y, w = 0) => [(u * reach * r - v * w) * size, size * y, (v * reach * r + u * w) * size];
    const green = greens[i % greens.length];
    const tip = i % 4 ? green : straw;
    const l = at(0.54, high * 0.81, -0.055), r = at(0.54, high * 0.81, 0.055);
    vertex(at(0.18, 0), green, 0.37);
    vertex(l, green, 1.05);
    vertex(r, green, 1.36);
    vertex(r, green, 1.36);
    vertex(l, green, 1.05);
    vertex(at(1, high), tip, 1.32);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(vertices, 3));
  g.setAttribute('color', new Float32BufferAttribute(colours, 3));
  g.setAttribute('uv', new Float32BufferAttribute(new Float32Array(vertices.length / 3 * 2), 2));
  g.computeVertexNormals();
  batch.add(g, x, 0.023, z);
}

// Bed centres stay inside the lawns, parallel to the diagonal flags.
// The narrow strips use the same stations as the median hedge, leaving
// the planted noses and their low sight lines open at both ends.
export function marketGardens(pieces, { shrubs, shadows, street }, inset) {
  const beds = [
    [[254, 349], [265.61, 357.78]],
    [[262.1, 363.38], [266.56, 358.31]],
    [[272.82, 363.6], [286.82, 377.3]],
    [[264.13, 374.93], [272.14, 384.19]],
    [[268.21, 389.61], [271.91, 384.95]],
    // Break the last strip around the existing stone tree well.
    [[279.05, 389.4], [278.2, 392.64]],
    [[277.37, 395.72], [276.17, 400]],
  ];
  const lampSites = [[259, 352.45], beds[1][0], ...beds[2], beds[3][0], beds[4][0], beds[5][0], beds[6][1]];
  for (const [x, z] of lampSites) {
    courtLamp(pieces, x, z);
    shadows.disc(x, street, z, 0.28, 0.61, 0.62, 16);
  }

  function border(a, b, width, median) {
    const { length, point } = edgeFrame(a, b);
    const count = Math.ceil(length / (median ? 0.61 : 0.73));
    const along = (t, d) => point(t * length / count, d);
    const rim = sign => Array.from({ length: count + 1 }, (_, i) =>
      along(i, sign * width * (0.62 + 0.31 * Math.sin(Math.PI * i / count) + 0.06 * Math.cos(i * 1.5))));
    inset(pieces, [...rim(1), ...rim(-1).reverse()], 0.018, bronze);
    for (let i = 0; i < count; i++) {
      const [x, z] = along(i + 0.5, 0);
      shadows.disc(x, street, z, width * 0.52, width * 1.13, 0.43);
      if (!median && !lampSites.some(([u, v]) => Math.hypot(x - u, z - v) < 0.78)) {
        const h = 0.31 + 0.14 * Math.cos(i * 1.7 + x);
        shrubs.add(new IcosahedronGeometry(1, 1).scale(0.56, h, 0.48), x, street + h * 0.7, z, i);
      }
      for (const side of [-1, 1]) {
        const seed = i * 1.72 + side + z;
        const [u, v] = along(i + (side > 0 ? 0.29 : 0.71), side * width * (0.68 + 0.11 * Math.sin(seed)));
        const size = (median ? 0.26 : 0.4) + 0.055 * Math.sin(2 * seed);
        if ((i + side) % 3) grassSpray(pieces, u, v, size, seed);
        else tuft(pieces, u, 0.024, v, size, seed, i % 2 ? flagColors[4] : null);
      }
    }
  }
  for (const [a, b] of beds) border(a, b, 0.94, false);
  for (const [a, b] of [
    [[263.5, 334.9], [268.86, 338.32]],
    [[268.86, 338.32], [280.11, 347.91]],
    [[280.11, 347.91], [293.73, 361.08]],
  ]) border(a, b, 0.83, true);
}
