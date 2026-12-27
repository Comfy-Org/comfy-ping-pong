import { FRONTAGE as t } from '../materials.js';
import { around } from './StreetFront.js';
import { bar } from './NorthTrim.js';

// A second recessed curve follows the spokes of the annex fanlights.
// The radial joints stop at the spring blocks and the projecting key.
function archivolt(mass, f, x) {
  const y = 6.57;
  const pt = (r, a) => [x + r * Math.cos(a), y + r * Math.sin(a)];
  for (let j = 0; j < 12; j++) {
    const a = j * Math.PI / 12, b = (j + 1) * Math.PI / 12;
    bar(mass, f, ...pt(0.61, a), ...pt(0.61, b), 0.032, 0.213, t.lintel);
    if (j && j !== 6) bar(mass, f, ...pt(1.041, a), ...pt(1.194, a), 0.021, 0.143, t.cornice);
  }
  for (const s of [-1, 1]) {
    const u = x + s * 1.103;
    f.band(u - 0.075, u + 0.075, 4.52, 4.727, 0.211, t.precast);
    f.band(u - 0.106, u + 0.106, 6.438, 6.495, 0.216, t.cornice);
  }
}

// Stonework and joinery on the three approaches east of the memorial.
// The return walls are already shortened to the survey chord by NorthFronts.
export function entranceLights({ band, panel }, x, pitch, museum) {
  const half = pitch / 2, leaf = Math.min(1.13, half - 0.25);
  const metal = museum ? t.bronze : t.slate;
  for (const sign of [-1, 1]) {
    const u = x + sign * (half - 0.253);
    band(u - 0.091, u + 0.091, 1.58, 2.19, 0.347, metal, 0.187);
    panel(u - 0.063, u + 0.063, 1.67, 2.1, t.shop, 0.356);
    for (const y of [1.62, 2.1]) band(u - 0.121, u + 0.121, y, y + 0.043, 0.379, metal, 0.205);
    const d = x + sign * leaf / 2;
    panel(d - leaf * 0.45, d + leaf * 0.45, 0.29, 0.416, metal, 0.128);
    panel(d - leaf * 0.45, d + leaf * 0.45, 0.89, 0.962, metal, 0.132);
    if (museum) {
      panel(d - 0.021, d + 0.021, 0.4, 2.42, metal, 0.144);
      panel(d - leaf * 0.45, d + leaf * 0.45, 1.71, 1.755, metal, 0.137);
    }
    // Tall matching sidelights above a solid kickplate.
    const l = x + sign * (leaf + 0.03), r = x + sign * (half - 0.394);
    const a = Math.min(l, r), b = Math.max(l, r);
    if (b - a < 0.16) continue;
    band(a, b, 0.086, 0.56, 0.173, metal);
    panel(a + 0.065, b - 0.065, 0.171, 0.464, t.recess, 0.189);
    panel((a + b) / 2 - 0.026, (a + b) / 2 + 0.026, 0.55, 2.77, metal, 0.134);
  }
  for (let i = -2; i <= 2; i++) {
    const a = x + i * (pitch - 0.78) / 6;
    panel(a - 0.023, a + 0.023, 2.8, 3.45, metal, 0.144);
  }
  band(x - leaf - 0.14, x + leaf + 0.14, 0, 0.066, 0.53, t.cornice);
  band(x - leaf - 0.18, x + leaf + 0.18, 0, 0.036, 0.76, t.precast, 0.53);
}

// The tall arched lights of the annex take the same divided lower
// sashes as the memorial across the court. Fluted pilasters rise to
// a dentil course, with recessed panels below the display windows.
export function annexBay(mass, f, x, pitch, door) {
  const { band, panel, rect } = f;
  const half = pitch / 2;
  archivolt(mass, f, x);
  for (const s of [-1, 1]) {
    const d = x + s * 0.51;
    panel(d - 0.023, d + 0.023, 4.51, 6.56, t.lintel, 0.143);
    const u = x + s * (half - 0.277);
    band(u - 0.16, u + 0.16, 4.19, 8.14, 0.255, t.precast);
    for (const offset of [-0.081, 0, 0.081]) {
      panel(u + offset - 0.014, u + offset + 0.014, 4.61, 7.81, t.cornice, 0.264);
    }
    for (const h of [4.2, 7.92]) band(u - 0.205, u + 0.205, h, h + 0.168, 0.316, t.lintel);
    band(u - 0.224, u + 0.224, 8.09, 8.21, 0.35, t.cornice);
  }
  for (const y of [5.06, 6.09]) panel(x - 1.03, x + 1.03, y, y + 0.037, t.lintel, 0.144);
  for (let i = 0; i < 10; i++) {
    const u = x - half + pitch * (i + 0.5) / 10;
    band(u - 0.094, u + 0.094, 8.2, 8.38, 0.281, t.lintel, 0.089);
  }
  if (door) {
    // Tapered bronze brackets and small boxed lanterns beneath the
    // entrance hood. The steps and both door leaves stay clear.
    for (const s of [-1, 1]) {
      const u = x + s * (half - 0.427);
      const brace = d => rect(u - 0.067, u + 0.067, d, d - 0.143);
      mass.loft(brace(0.269), brace(1.109), 2.716, 3.292, t.bronze);
      band(u - 0.089, u + 0.089, 2.64, 3.31, 0.248, t.bronze);
      const lamp = x + s * 0.907;
      band(lamp - 0.21, lamp + 0.21, 3.215, 3.3, 1.04, t.bronze, 0.62);
      band(lamp - 0.161, lamp + 0.161, 3.163, 3.215, 0.991, t.shop, 0.669);
    }
    return;
  }
  const n = Math.max(2, Math.round((pitch - 0.78) / 1.42)), span = (pitch - 0.78) / n;
  for (let j = 0; j < n; j++) {
    const a = x - half + 0.39 + j * span, b = a + span;
    panel(a, b, 0.06, 0.43, t.bronze, 0.116);
    panel(a + 0.081, b - 0.081, 0.134, 0.36, t.stone, 0.128);
    panel(a + span / 2 - 0.021, a + span / 2 + 0.021, 0.5, 3.47, t.bronze, 0.14);
    for (const h of [1.21, 2.03]) panel(a, b, h, h + 0.045, t.bronze, 0.136);
  }
  band(x - half + 0.26, x + half - 0.26, 0.395, 0.528, 0.204, t.precast);
}

// A shallow folded-metal roof over the forward projection. The
// original higher hip continues inland behind the short return.
export function annexRoof(mass, { length, rect, band }, base) {
  const y = base + 0.19;
  mass.loft(rect(0.17, length - 0.17, 0.12, -4.58), rect(2.52, length - 2.52, -2.13, -2.33),
    y, y + 1.16, t.slate, { cap: true });
  band(0.08, length - 0.08, base + 0.04, y, -0.035, t.slate, -4.58);
  band(2.39, length - 2.39, y + 1.11, y + 1.23, -2.06, t.bronze, -2.39);
  for (let i = 0; i <= 14; i++) {
    const x = 2.52 + i * (length - 5.04) / 14;
    const fold = d => rect(x - 0.024, x + 0.024, d + 0.052, d - 0.042);
    for (const d of [0.12, -4.58]) {
      mass.loft(fold(d), fold(d > 0 ? -2.13 : -2.33), y + 0.016, y + 1.176, t.tires);
    }
  }
}

// Keep the hotel plant back from the street parapet, on the short
// return of the L. The far wing continues beyond the modelled area.
export function hotelRoof(mass, { rect }, top) {
  const rim = d => rect(5.7 - d, 14.9 + d, -3.4 + d, -7.16 - d);
  mass.block(rim(0.18), { base: top, top: top + 0.19, tone: t.slate, edges: false });
  mass.block(rim(0), { base: top + 0.19, top: top + 1.79, tone: t.recess, roof: t.roofs[1], edges: false });
  around(mass, rim(0), ({ length: w, band }) => {
    for (let i = 0; i < 8; i++) {
      const h = top + 0.29 + i * 0.18;
      band(0, w, h, h + 0.09, 0.082, t.silver);
    }
    const n = Math.round(w / 2);
    for (let i = 0; i < n; i++) {
      const x = i * w / n;
      band(x - 0.067, x + 0.067, top + 0.18, top + 1.77, 0.107, t.cornice, -0.11);
    }
    band(-0.12, w + 0.12, top + 1.71, top + 1.84, 0.13, t.precast, -0.13);
  });
}

// The hotel base has paired sash windows over larger display panes.
// Course the masonry around the piers without covering any glass.
export function hotelPodium({ band, panel }, x, pitch, door) {
  const a = x - pitch / 2, b = x + pitch / 2;
  for (const s of [-1, 1]) {
    const u = x + s * pitch * 0.2, r = pitch * 0.15;
    band(u - r - 0.12, u + r + 0.12, 4.604, 4.754, 0.176, t.precast);
    band(u - r - 0.11, u + r + 0.11, 7.08, 7.211, 0.164, t.lintel);
    const p = x + s * (pitch / 2 - 0.129);
    band(p - 0.126, p + 0.126, 4.17, 4.44, 0.243, t.cornice);
    band(p - 0.126, p + 0.126, 7.19, 7.42, 0.248, t.precast);
  }
  for (const y of [4.51, 7.32]) panel(a, b, y, y + 0.039, t.cornice, 0.043);
  if (door) return;
  band(a + 0.27, b - 0.27, 0.59, 0.692, 0.214, t.lintel);
  const n = Math.max(2, Math.round((pitch - 0.78) / 1.42));
  for (let k = 1; k < n; k++) {
    const u = a + 0.39 + k * (pitch - 0.78) / n;
    band(u - 0.039, u + 0.039, 0.66, 3.47, 0.133, t.bronze);
  }
  panel(a + 0.39, b - 0.39, 2.21, 2.26, t.bronze, 0.118);
}
