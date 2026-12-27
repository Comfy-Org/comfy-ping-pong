import { FRONTAGE as t } from '../materials.js';
import { face, shopWindows, windowBay } from './StreetFront.js';

// Both entrances turn around a single tall glazed bay. Make one
// folded canopy and one coping, with a common point at the mitre.
export function marinerCorner(mass, ring, top) {
  const [a, b, c] = ring;
  const left = face(mass, a, b), right = face(mass, b, c);
  const l = left.length - 6.26;
  const p = left.point(left.length, 1), q = right.point(0, 1);
  const normal = p.map((v, i) => v + q[i] - 2 * b[i]);
  const scale = 2 / (normal[0] ** 2 + normal[1] ** 2);
  const mitre = d => b.map((v, i) => v + normal[i] * d * scale);
  const wrap = (base, high, depth, back, tone) => {
    const strip = [left.point(l, depth), mitre(depth), right.point(6.26, depth),
      right.point(6.26, back), mitre(back), left.point(l, back)];
    mass.block(strip, { base, top: high, tone, soffit: true, edges: false });
  };
  wrap(3.14, 3.23, 1.68, 0, t.patina);
  wrap(3.23, 3.58, 1.62, 0, t.bronze);
  wrap(3.58, 3.66, 1.69, 0, t.precast);
  wrap(3.66, top + 1.46, 0.33, -0.28, t.cornice);
  wrap(top + 1.46, top + 1.68, 0.51, -0.33, t.lintel);
  wrap(top + 1.68, top + 1.84, 0.61, -0.35, t.precast);
  wrap(top + 1.84, top + 1.93, 0.66, -0.4, t.slate);
  mass.block([left.point(l), b, right.point(6.26), left.point(l, -6.26)],
    { base: top, top: top + 1.55, tone: t.cornice, roof: t.roofs[1], edges: false });

  for (const f of [left, right]) {
    const { band, panel } = f, x = f === left ? l + 3.13 : 3.13;
    shopWindows(f, x, 5.36, true);
    band(x - 1.34, x + 1.34, 0, 0.078, 0.26, t.precast);
    panel(x - 1.34, x + 1.34, 0.09, 0.31, t.bronze, 0.142);
    for (const u of [x - 1.34, x, x + 1.34]) band(u - 0.052, u + 0.052, 0.07, 2.86, 0.161, t.bronze);
    for (const s of [-1, 1]) {
      const u = x + s * 2.87;
      band(u - 0.23, u + 0.23, 0, 3.14, 0.205, t.precast);
      band(u - 0.24, u + 0.24, 0, 0.51, 0.245, t.cornice);
      band(u - 0.102, u + 0.102, 1.6, 2.48, 0.279, t.bronze);
      panel(u - 0.077, u + 0.077, 1.69, 2.39, t.shop, 0.288, t.lintel);
      band(x + s * 1.31 - 0.15, x + s * 1.31 + 0.15, 3.109, 3.15, 1.22, t.shop, 0.9);
    }

    windowBay(f, x, 4.78, 4.39, 5.25, 0, 0.34, 4);
    // Bronze divisions and a lower spandrel frame the two tiers of
    // glazing. Fluted piers rise through the recessed head panel.
    for (let i = -2; i <= 2; i++) {
      const u = x + i * 1.195;
      band(u - 0.058, u + 0.058, 4.39, 9.68, 0.508, t.bronze, 0.33);
    }
    for (const y of [5.31, 7.82, 8.95]) band(x - 2.4, x + 2.4, y, y + 0.071, 0.483, t.bronze, 0.34);
    for (const s of [-1, 1]) {
      const u = x + s * 2.77;
      band(u - 0.244, u + 0.244, 3.66, top + 1.46, 0.46, t.precast);
      for (const dx of [-0.134, 0, 0.134]) band(u + dx - 0.04, u + dx + 0.04, 4.19, top + 1.14, 0.528, t.lintel);
      for (const y of [3.89, top + 1.13]) band(u - 0.29, u + 0.29, y, y + 0.21, 0.57, t.lintel);
    }
    band(x - 2.5, x + 2.5, 9.61, 9.82, 0.55, t.precast);
    panel(x - 2.4, x + 2.4, 10.03, 11.34, t.stone, 0.342);
    panel(x - 2.29, x + 2.29, 10.14, 11.23, t.precast, 0.359);
    for (let i = -5; i <= 5; i++) {
      const u = x + i * 0.389, r = 0.43 - Math.abs(i) * 0.058;
      band(u - 0.066, u + 0.066, 10.68 - r, 10.68 + r, 0.442, t.lintel, 0.33);
    }
  }
}

// Carry the same brick relief and divided transoms onto the two
// front walls. The narrower bays here follow the surviving end piers.
export function marinerFront({ band, panel }, x, pitch, top) {
  const l = x - pitch / 2, r = l + pitch;
  for (const u of [l + 0.08, r - 0.08]) {
    band(u - 0.069, u + 0.069, 0.06, top - 0.51, 0.17, t.masonry[2]);
    band(u - 0.082, u + 0.082, 0.02, 0.55, 0.216, t.precast);
    band(u - 0.081, u + 0.081, top - 1.04, top - 0.64, 0.25, t.cornice);
  }
  for (const y of [2.49, 6.48]) {
    for (const s of [-1, 1]) {
      const u = x + s * (pitch - 0.37) / 4;
      panel(u - 0.024, u + 0.024, y, y + 0.65, t.slate, 0.103);
    }
  }
  band(l + 0.11, r - 0.11, 7.18, 7.39, 0.194, t.lintel);
  panel(l + 0.23, r - 0.23, 7.86, top - 1.19, t.masonry[2], 0.082);
  panel(l + 0.37, r - 0.37, 7.99, top - 1.34, t.masonry[0], 0.101);
  for (let k = 0; k < 5; k++) {
    const u = l + (k + 0.5) * pitch / 5;
    band(u - 0.11, u + 0.11, top - 0.49, top - 0.23, 0.338, t.precast, 0.24);
  }
}
