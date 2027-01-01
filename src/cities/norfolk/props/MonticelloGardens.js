import { IcosahedronGeometry } from 'three';
import { FRONTAGE, flagColors, leafTints } from '../materials.js';
import { edgeFrame } from '../frame.js';
import { face } from '../landmarks/StreetFront.js';
import { STREET } from '../landmarks/PodiumLevels.js';

const { bronze, cornice, lintel, precast, slate } = FRONTAGE;
const soil = 0.46;

// Cut both faces of each stone on the same mitres. The long runs
// divide into equal bays, leaving a whole stone on each short return.
function coping(mass, rim) {
  const outer = rim(0), inner = rim(0.27);
  const lipFront = rim(-0.04), lipBack = rim(0.31);
  const topFront = rim(-0.013), topBack = rim(0.283);
  for (let j = 1; j < outer.length; j++) {
    const span = Math.hypot(outer[j][0] - outer[j - 1][0], outer[j][1] - outer[j - 1][1]);
    const count = Math.max(1, Math.round(span / 1.28));
    const strip = (front, back) => [front[j - 1], front[j], back[j], back[j - 1]];
    const course = (a, b) => strip(rim(a), rim(b));
    // Recess the foot and the bed joint so the face catches light
    // between two shadow lines, even on the shaded side of the walk.
    mass.loft(course(0.036, 0.25), course(0.036, 0.25), 0, 0.083, slate);
    mass.loft(course(0.036, 0.25), strip(outer, inner), 0.083, 0.11, cornice);
    mass.loft(strip(outer, inner), course(0.015, 0.255), 0.11, 0.425, precast, { cap: true });
    mass.loft(course(0.034, 0.24), course(0.034, 0.24), 0.425, 0.534, bronze, { cap: true });

    // A small bronze weep outlet sits just above the plinth on
    // each return. Keep its flange inside the overhang of the cap.
    if (j === 1 || j === outer.length - 1) {
      const { band } = face(mass, outer[j - 1], outer[j]);
      const x = span / 2;
      band(x - 0.098, x + 0.098, 0.142, 0.221, 0.012, bronze, -0.013);
      band(x - 0.077, x + 0.077, 0.158, 0.196, 0.015, slate, 0.01);
      band(x - 0.099, x + 0.099, 0.202, 0.224, 0.033, cornice, 0.01);
    }

    const along = (line, t) => line[j - 1].map((x, k) => x + t * (line[j][k] - x));
    for (let i = 0; i < count; i++) {
      const cut = (front, back, gap) => {
        const a = i / count + gap / span, b = (i + 1) / count - gap / span;
        return [along(front, a), along(front, b), along(back, b), along(back, a)];
      };
      const lip = cut(lipFront, lipBack, 0.008);
      mass.loft(lip, lip, 0.456, 0.553, cornice, { soffit: true });
      mass.loft(lip, cut(topFront, topBack, 0.019), 0.553, 0.58, lintel, { cap: true });
      // Continue the joint down the face, following the slight batter.
      if (i) {
        const t = i / count, w = 0.008 / span;
        const joint = d => [along(rim(d), t - w), along(rim(d), t + w)];
        mass.loft(joint(-0.004), joint(0.011), 0.11, 0.425, cornice);
      }
    }
  }
}

// Narrow fans fold towards the coping. Taller flower stems lean out
// through the leaves in loose groups, with a warm centre to each bloom.
function border(mass, point, x, d, seed, bloom) {
  const height = 0.31 + 0.068 * Math.cos(2.4 * seed);
  for (let j = 0; j < 7; j++) {
    const angle = 2.4 * j + seed, u = Math.cos(angle), v = Math.sin(angle);
    const blade = (r, w) => [-w, w].map(s => point(x + u * r - v * s, d + v * r + u * s));
    const h = soil + height * (1 - j * 0.057);
    const knee = blade(0.099 + j * 0.011, 0.061);
    const tip = blade(0.225 + j * 0.021, 0.002);
    const rise = 0.187 - j * 0.049;
    mass.loft(blade(0.023, 0.017), knee, soil, h, leafTints[(seed + j) % 3]);
    if (rise > 0) mass.loft(knee, tip, h, h + rise, leafTints[3]);
    else mass.loft(tip, knee, h + rise, h, leafTints[1]);
  }
  if (!bloom) return;
  for (let k = 0; k < 3; k++) {
    const a = seed + Math.PI * 2 * k / 3, u = Math.cos(a), v = Math.sin(a);
    const y = soil + height + 0.26 + 0.104 * u;
    const stem = (reach, r, n) => Array.from({ length: n }, (_, j) => {
      const t = a - j * Math.PI * 2 / n;
      return point(x + u * reach + r * Math.cos(t), d + v * reach + r * Math.sin(t));
    });
    mass.loft(stem(0, 0.011, 3), stem(0.169, 0.007, 3), soil, y, leafTints[4]);
    // Raise the outer petals on the hedge side and drop the front
    // ones towards the pavement, exposing the centre to passers-by.
    for (let j = 0; j < 6; j++) {
      const t = a + j * Math.PI / 3, c = Math.cos(t), s = Math.sin(t);
      const petal = (r, w) => [-w, w].map(b =>
        point(x + u * 0.169 + c * r - s * b, d + v * 0.169 + s * r + c * b));
      mass.loft(petal(0.012, 0.009), petal(0.089, 0.033), y, y + 0.046 - s * 0.04, bloom);
    }
    mass.loft(stem(0.169, 0.029, 5), stem(0.169, 0.017, 5), y - 0.005, y + 0.036,
      flagColors[2], { cap: true });
  }
}

// The four beds follow the south anchor walls. Keep the existing
// outer limits and the clear gaps either side of the door landings.
export function anchorGardens({ walks }, mass, shrubs, shadows, ring) {
  for (const [i, start, end] of [[11, 1.5, 11.8], [7, 1.8, 1.5], [5, 1.5, 1.6], [1, 1.8, 1.5]]) {
    const { point, length } = edgeFrame(ring[i], ring[i + 1]);
    const last = length - end;
    const rim = d => {
      const m = (Math.SQRT2 - 1) * d;
      return [point(start + d, 0.16), point(start + d, 1.36 - m),
        point(start + 0.74 + m, 2.1 - d), point(last - 0.74 - m, 2.1 - d),
        point(last - d, 1.36 - m), point(last - d, 0.16)];
    };
    coping(mass, rim);
    mass.block(rim(0.21), { top: soil, tone: bronze, roof: bronze, edges: false });
    walks.ribbon(rim(0), 0.38, false);
    shadows.patch(0, STREET, 0, 0, [[rim(0.036), 0.85], [rim(-0.025), 0.56],
      [rim(-0.15), 0.24], [rim(-0.46), 0]], 0.009);

    const n = Math.round((last - start - 1.6) / 1.56), pitch = (last - start - 1.6) / n;
    const turn = Math.atan2(ring[i][1] - ring[i + 1][1], ring[i + 1][0] - ring[i][0]);
    for (let j = 0; j < n; j++) {
      const centre = start + 0.8 + (j + 0.5) * pitch;
      const [x, z] = point(centre, 0.84);
      const h = 0.54 + 0.14 * Math.cos(j * 1.84);
      shrubs.add(new IcosahedronGeometry(1, 1).scale(0.97, h, 0.59), x, STREET + soil + 0.17, z, turn);
      // A single soft shadow per group ties the hedge and the
      // border together without stacking a disc under every blade.
      const [u, v] = point(centre, 1.04);
      shadows.pad(u, STREET + soil, v, 1.18, 0.88, turn, 0.33, 0.65);
      const tone = flagColors[3 + Math.floor(j / 3) % 2];
      border(mass, point, centre - pitch * 0.24, 1.49, i + j * 2, j % 3 !== 2 ? tone : null);
      border(mass, point, centre + pitch * 0.24, 1.51, i + j * 2 + 1, null);
    }
    // Wrap the planting round the clipped ends, below the sightline
    // between the avenue and the two entrances.
    for (const x of [start + 0.66, last - 0.66]) {
      border(mass, point, x, 1.09, i, flagColors[4]);
      const [u, v] = point(x, 1.09);
      shadows.disc(u, STREET + soil, v, 0.1, 0.23, 0.6);
    }
  }
}

// Two matching L-shaped beds frame the entrance off Monticello.
// Measure from the walk corner into each lawn. The first vertex can
// see both arms, so the contact shadow fan never cuts across the turf.
export function courtPlanter(mass, shrubs, shadows, west, aisle, length, direction) {
  const point = (u, v) => [west + u, aisle + direction * v];
  const outline = d => {
    const m = (Math.SQRT2 - 1) * d;
    const near = 0.18 + d, far = 2.4 - d;
    const ring = [
      point(near, 0.94 + m), point(0.94 + m, near),
      point(8.23 - m, near), point(8.69 - d, 0.64 + m),
      point(8.69 - d, 1.94 - m), point(8.23 - m, far),
      point(3.02 - m, far), point(far, 3.02 - m),
      point(far, length - 0.67 - m), point(1.91 - m, length - near),
      point(0.94 + m, length - near), point(near, length - 0.94 - m),
    ];
    return direction > 0 ? ring : [ring[0], ...ring.slice(1).reverse()];
  };
  coping(mass, d => {
    const ring = outline(d);
    return [...ring, ring[0]];
  });
  mass.block(outline(0.21), { top: soil, tone: bronze, roof: bronze, edges: false });
  shadows.patch(0, STREET, 0, 0, [[outline(0.04), 0.84], [outline(-0.025), 0.52],
    [outline(-0.13), 0.22], [outline(-0.36), 0]], 0.009);
  // A second, narrow gradient darkens the mulch under the overhang.
  shadows.patch(0, STREET + soil, 0, 0, [[outline(0.49), 0], [outline(0.34), 0.28],
    [outline(0.25), 0.76]], 0.006);

  // Turn the border round the three clipped ends. Use the same
  // orientation for the leaves and stems on both sides of the aisle.
  const plant = ([x, z], seed, bloom) => {
    border(mass, (u, v) => [x + u, z - v], 0, 0, seed, bloom);
    shadows.disc(x, STREET + soil, z, 0.082, 0.21, 0.62, 6, 0.01);
  };
  plant(point(0.94, 0.94), 19 + direction, null);
  plant(point(7.96, 1.19), 21 + direction, flagColors[4]);
  plant(point(1.13, length - 0.87), 23 + direction, flagColors[4]);

  // Share the corner shrub between runs. Pair a low fan with each
  // taller spray and keep the flowering edge on the pavement side.
  for (const along of [true, false]) {
    const end = along ? length - 1.34 : 7.57;
    const count = Math.round((end - 1.52) / 1.19);
    const pitch = (end - 1.52) / count;
    const at = (s, d) => along ? point(d, s) : point(s, d);
    const turn = along ? Math.PI / 2 : 0;
    for (let j = along ? 0 : 1; j <= count; j++) {
      const s = 1.52 + j * pitch;
      const seed = j * 2 + (along ? 1 : 31) + direction;
      const [x, z] = at(s, 1.5 + 0.052 * Math.sin(seed));
      const h = 0.36 + 0.065 * Math.cos(seed);
      shrubs.add(new IcosahedronGeometry(1, 1).scale(pitch * 0.59, h, 0.55),
        x, STREET + soil + 0.16, z, turn);
      shadows.pad(x, STREET + soil, z, pitch * 0.78, 0.68, turn, 0.39, 0.61);
    }
    for (let j = 0; j <= 2 * count; j++) {
      const s = 1.41 + j * pitch / 2;
      const seed = j + (along ? 5 : 41) + direction;
      const bloom = j % 2 ? null : flagColors[3 + Math.floor(j / 4) % 2];
      plant(at(s, 0.8 + 0.047 * Math.sin(seed)), seed, bloom);
    }
  }
}
