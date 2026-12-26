import { FRONTAGE as t } from '../materials.js';
import { bar, doors, fanlight, roundel } from './NorthTrim.js';

// Virginia DHR survey 122-0067 and the theatre's historic entrance
// photographs. The curved, suspended marquee projects from the tower.
// Keep the face and the poster cases blank.
function marquee(mass, f, centre) {
  const { point, rect } = f;
  const width = 4.85, count = 24;
  const front = u => 2.26 + 0.98 * (1 - (u / width) ** 2);
  for (let i = 0; i < count; i++) {
    const a = width * (2 * i / count - 1), b = a + 2 * width / count;
    const lip = (out, back) => [point(centre + a, front(a) + out), point(centre + b, front(b) + out),
      point(centre + b, back ?? front(b) - 0.12), point(centre + a, back ?? front(a) - 0.12)];
    mass.block(lip(0, 1.94), { base: 3.31, top: 3.84, tone: t.bronze, soffit: true, edges: false });
    for (const h of [3.28, 3.76]) {
      mass.block(lip(0.072), { base: h, top: h + 0.1, tone: t.precast, edges: false, soffit: true });
    }
    const x = (a + b) / 2, u = centre + x, z = front(x);
    const tip = r => rect(u - r, u + r, z + r, z - r);
    mass.loft(tip(0.021), tip(0.117), 3.08, 3.29, t.shop);
    f.band(u - 0.067, u + 0.067, 3.44, 3.58, z + 0.047, t.lintel, z - 0.043);
  }
  for (const offset of [-4.22, -2.02, 2.02, 4.22]) {
    const x = centre + offset;
    const link = z => rect(x - 0.028, x + 0.028, z + 0.039, z - 0.039);
    mass.loft(link(front(offset) - 0.12), link(0.37), 3.82, 7.18, t.bronze);
    roundel(mass, f, x, 7.18, 0.19, 0.406, t.precast, 10);
  }
}

function bracket(mass, f, x, y, out) {
  const part = d => f.rect(x - 0.095, x + 0.095, d, 0.08);
  mass.loft(part(0.28), part(out), y - 0.72, y - 0.16, t.precast);
  f.band(x - 0.137, x + 0.137, y - 0.16, y, out + 0.04, t.lintel);
}

export function wellsFront(mass, f, left, top) {
  const { length: w, rect, band, panel } = f;
  const pitch = left / 11, tower = (w - left) / 3;
  for (let i = 0; i < 11; i++) {
    const x = (i + 0.5) * pitch;
    if (i % 4 === 2) doors(f, x, 0.79, t.bronze);
    fanlight(mass, f, x, 6.31, 0.77, t.precast);
    for (const y of [4.79, 5.48]) panel(x - 0.78, x + 0.78, y, y + 0.048, t.bronze, 0.194);
    for (const s of [-1, 1]) {
      const a = x + s * 0.824;
      band(a - 0.058, a + 0.058, 4.12, 6.35, 0.218, t.lintel);
      band(a - 0.102, a + 0.102, 6.25, 6.4, 0.254, t.precast);
      panel(x + s * 0.27 - 0.021, x + s * 0.27 + 0.021, 4.18, 6.31, t.bronze, 0.19);
      bracket(mass, f, x + s * 0.927, 7.83, 0.72);
    }
    band(x - 0.94, x + 0.94, 4.02, 4.17, 0.29, t.lintel);
  }
  // Exposed rolls along the shallow tiled roof above the loggia.
  for (let i = 0; i < 88; i++) {
    const x = (i + 0.5) * left / 88;
    const roll = z => rect(x - 0.052, x + 0.052, z, z - 0.1);
    mass.loft(roll(1.01), roll(0.2), 8.06, 8.88, t.masonry[0], { cap: true });
  }

  const centre = (w + left) / 2;
  // Recessed upper loggia, stone balcony and pierced guard.
  band(left, w, 7.76, 8.13, 0.55, t.stone);
  for (let j = 0; j < 3; j++) {
    const x = left + (j + 0.5) * tower;
    doors(f, x, 0.92, t.bronze);
    for (const y of [4.2, 8.09]) {
      fanlight(mass, f, x, y + 2, 1.3, t.bronze);
      for (const d of [-0.63, 0, 0.63]) panel(x + d - 0.035, x + d + 0.035, y, y + 2, t.bronze, 0.186);
      panel(x - 1.29, x + 1.29, y + 1.29, y + 1.35, t.bronze, 0.191);
    }
    for (let k = -6; k <= 6; k++) {
      const a = x + k * 0.2;
      panel(a - 0.036, a + 0.036, 8.1, 8.81, t.bronze, 0.422);
    }
    band(x - 1.36, x + 1.36, 8.77, 8.86, 0.46, t.bronze, 0.36);
    roundel(mass, f, x, 8.98, 0.16, 0.449, t.lintel, 10);
  }
  for (let j = 0; j <= 3; j++) {
    const x = left + j * tower;
    for (const d of [-0.147, 0.147]) bracket(mass, f, x + d, top, 0.92);
    for (const y of [4.5, 5.74, 7.17]) {
      const diamond = r => rect(x - r, x + r, 0.428, 0.3);
      mass.loft(diamond(0.008), diamond(0.26), y - 0.26, y, t.lintel);
      mass.loft(diamond(0.26), diamond(0.008), y, y + 0.26, t.precast);
    }
  }
  // Hipped tower cap in front of the taller auditorium ridge.
  band(left - 0.55, w + 0.5, top, top + 0.26, 1.03, t.cornice, -5.7);
  const hip = rect(left - 0.54, w + 0.48, 1.06, -5.76);
  mass.loft(hip, rect(left + 2.12, w - 2.12, -2.26, -2.42), top + 0.26, top + 2.8, t.masonry[2], { cap: true });
  for (let j = -13; j <= 13; j++) {
    const rib = (x, d) => rect(x - 0.055, x + 0.055, d, d - 0.116);
    mass.loft(rib(centre + j * 0.422, 1.12), rib(centre + j * 0.224, -2.18),
      top + 0.26, top + 2.8, t.masonry[0], { cap: true });
  }
  marquee(mass, f, centre);
}
