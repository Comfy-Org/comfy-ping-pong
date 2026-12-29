import { CircleGeometry } from 'three';
import { FRONTAGE as t } from '../materials.js';
import { tinted } from '../props/MonticelloPlanters.js';
import { bar, roundel } from './NorthTrim.js';
import { brickFace } from './StreetFront.js';

const { bronze, cornice, masonry, roofs, stationBrick, tires } = t;
const sandstone = masonry[2];

// The circular opening is bricked in. Keep its small running bond
// level inside the red stone ring, independent of the large wall courses.
export function blindRose(mass, bricks, f, x, y) {
  roundel(mass, f, x, y, 1.93, 0.18, sandstone, 32);
  const radius = 1.59;
  const disc = tinted(new CircleGeometry(radius, 64), t.brick[2]);
  const { position, uv } = disc.attributes;
  for (let i = 0; i < position.count; i++) {
    uv.setXY(i, position.getX(i) / 1.76, position.getY(i) / 0.88);
  }
  const [u, v] = f.point(x, 0.188), [a, b] = f.point(x + 1, 0.188);
  bricks.add(disc, u, y, v, Math.atan2(b - v, u - a));
  for (let i = 0; i < 24; i++) {
    const angle = i * Math.PI / 12;
    const at = (r, a) => [x + r * Math.cos(a), y + r * Math.sin(a)];
    const joint = angle + Math.PI / 24;
    bar(mass, f, ...at(radius, joint), ...at(1.92, joint), 0.018, 0.196, t.stone);
    if (i % 3) continue;
    const [p, q] = at(i % 6 ? 1.81 : 1.93, angle);
    f.band(p - 0.235, p + 0.235, q - 0.235, q + 0.235, 0.172, sandstone);
  }
}

// Each strap curls back on itself above and below its hinge pin.
function strap(mass, f, x, y, sign) {
  const at = t => x + sign * t;
  f.band(at(0.63) - 0.26, at(0.63) + 0.26, y - 0.024, y + 0.024, 0.173, tires, 0.119);
  for (const up of [1, -1]) {
    const scroll = i => {
      const a = i * Math.PI / 6, r = 0.114 - i * 0.006;
      return [at(0.37 - r * Math.sin(a)), y + up * (0.114 - r * Math.cos(a))];
    };
    for (let i = 0; i < 10; i++) bar(mass, f, ...scroll(i), ...scroll(i + 1), 0.024, 0.162, tires);
  }
}

// Two circular arcs spring from the jambs. Each half of the stone
// opening narrows towards the centre, with the joints cut on radii.
function portal(mass, f, x) {
  const { band, rect } = f;
  const spring = 3.04, radius = 0.91, width = 0.265;
  const at = (angle, d) => (2 * radius + d) * Math.cos(angle) - radius;
  const height = (angle, d) => spring + (2 * radius + d) * Math.sin(angle);
  const apex = d => Math.acos(radius / (2 * radius + d));
  const tip = height(apex(0), 0);
  const half = (y, d) => Math.sqrt(Math.max(0, (2 * radius + d) ** 2 - (y - spring) ** 2)) - radius;
  band(x - radius, x + radius, 0.28, spring, 0.102, bronze);
  const backing = y => {
    const w = Math.max(0.004, half(y, 0));
    return rect(x - w, x + w, 0.102, 0.034);
  };
  for (let i = 0; i < 12; i++) {
    const y = height(apex(0) * i / 12, 0), h = height(apex(0) * (i + 1) / 12, 0);
    mass.loft(backing(y), backing(h), y, h, bronze);
  }
  for (const sign of [-1, 1]) {
    const near = x + sign * radius, far = near + sign * width;
    const post = (bottom, top, d, tone) => band(Math.min(near, far), Math.max(near, far), bottom, top, d, tone);
    post(0, spring, 0.263, bronze);
    const jamb = x + sign * (radius + width + 0.08);
    band(jamb - 0.08, jamb + 0.08, 0.4, 3.51, 0.252, masonry[4]);
    const pitch = (spring - 0.28) / 6;
    for (let j = 0; j < 6; j++) {
      post(0.28 + j * pitch, 0.27 + (j + 1) * pitch, j % 2 ? 0.344 : 0.338, stationBrick);
    }
    const arch = y => {
      const a = x + sign * Math.max(0, half(y, 0)), b = x + sign * Math.max(0.003, half(y, width));
      return rect(Math.min(a, b), Math.max(a, b), 0.344, 0.032);
    };
    for (let i = 0; i < 12; i++) {
      const y = height(apex(0) * i / 12, 0), h = height(apex(0) * (i + 1) / 12, 0);
      mass.loft(arch(y), arch(h), y, h, stationBrick);
      if (i % 2) continue;
      const a = apex(0) * i / 12;
      const end = d => [x + sign * at(a, d), height(a, d)];
      bar(mass, f, ...end(0), ...end(width), 0.019, 0.356, t.brick[1]);
    }
    mass.loft(arch(tip), arch(height(apex(width), width)), tip, height(apex(width), width), stationBrick);

    // Recessed boards follow the curve up to the point. The two
    // leaves meet below a fixed head, with iron straps on each leaf.
    for (let i = 0; i < 6; i++) {
      const a = i * radius / 6, b = (i + 1) * radius / 6;
      const l = x + sign * (a + 0.006), r = x + sign * (b - 0.006);
      const crown = d => spring + Math.sqrt((2 * radius) ** 2 - (radius + d) ** 2);
      const plank = end => rect(Math.min(l, end), Math.max(l, end), 0.124, 0.027);
      const red = i % 2 ? t.awnings[0] : t.paint[3];
      band(Math.min(l, r), Math.max(l, r), 0.28, crown(b), 0.124, red);
      mass.loft(plank(r), plank(l + sign * 0.002), crown(b), crown(a), red);
    }
    for (const y of [0.61, 2.48]) strap(mass, f, x, y, sign);
  }
  band(x - radius, x + radius, 2.74, 2.84, 0.174, bronze);
  band(x - 0.027, x + 0.027, 0.28, 2.74, 0.159, tires);
  band(x - 0.23, x - 0.078, 1.29, 1.354, 0.21, t.stone, 0.126);
}

// The low wall and iron panels stop at the two treads and turn back
// beside the tower. Keep the whole assembly on the building apron.
export function abbeyEntrance(mass, bricks, f) {
  const { length: w, band, point, rect } = f;
  const x = w - 1.54;
  portal(mass, f, x);
  for (const side of [-1, 1]) {
    const rake = u => rect(u - 0.115, u + 0.115, 0.43, -0.035);
    mass.loft(rake(x + side * 1.58), rake(x), 3.47, 5.97, sandstone, { cap: true, soffit: true });
  }
  for (let j = 0; j < 2; j++) {
    const d = 1.12 - j * 0.36;
    band(x - 0.98, x + 0.98, j * 0.14, j * 0.14 + 0.106, d, roofs[1]);
    band(x - 0.98, x + 0.98, j * 0.14 + 0.106, (j + 1) * 0.14, d + 0.02, cornice);
  }
  // Continue the plinth around the corner below the side lancet.
  band(w - 0.06, w + 0.43, 0, 0.319, 0.94, roofs[0], -3.03);
  band(w - 0.06, w + 0.48, 0.319, 0.399, 0.02, cornice, -3.03);
  brickFace(bricks, point(w + 0.43, 0.94), point(w + 0.43, -3.03),
    0.319, masonry[4], 0, { scale: 2.25 });
  for (const [l, r] of [[0.1, x - 0.98], [x + 0.98, w + 0.48]]) {
    band(l, r, 0, 0.319, 0.94, roofs[0]);
    brickFace(bricks, point(l, 0.94), point(r, 0.94), 0.319, masonry[4], 0, { scale: 2.25 });
    const bays = Math.ceil((r - l) / 1.78);
    for (let i = 0; i < bays; i++) {
      const a = l + (r - l) * i / bays, b = l + (r - l) * (i + 1) / bays;
      band(a + 0.007, b - 0.007, 0.319, 0.399, 0.996, cornice, 0.02);
      const n = Math.round((b - a) / 0.14);
      for (let j = 0; j <= n; j++) {
        if (j === 0 && i) continue;
        const u = a + (b - a) * j / n, post = j === 0 || j === n;
        const d = post ? 0.026 : 0.012;
        band(u - d, u + d, 0.399, post ? 1.28 : 1.19, 0.83 + d, tires, 0.83 - d);
      }
    }
    for (const y of [0.51, 1, 1.135]) band(l, r, y, y + 0.035, 0.853, tires, 0.807);
    for (const u of [l, r]) band(u - 0.022, u + 0.022, 1.135, 1.17, 0.83, tires, 0.1);
  }
}
