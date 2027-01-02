import { edgeFrame } from '../frame.js';
import { FRONTAGE as t, leafTints } from '../materials.js';
import { plan } from '../plan.js';
import { sidewalkCurb } from '../PlazaApproach.js';
import { doors } from './NorthTrim.js';
import { brickFace, face, lights, sash } from './StreetFront.js';
import { gardenPlanting } from './StudioGarden.js';

const { lintel, precast, masonry, slate, cornice } = t;

// A shallow Juliet rail fits between the two brick jambs. Return
// the top rail to the wall, leaving the divided transom unobstructed.
export function woodGuard({ band, panel }, l, r, y) {
  band(l - 0.09, r + 0.09, y - 0.15, y, 0.39, precast, -0.24);
  for (const h of [y + 0.11, y + 1.04]) band(l, r, h, h + 0.068, 0.34, lintel, 0.269);
  for (const u of [l, r]) {
    band(u - 0.034, u + 0.034, y, y + 1.108, 0.34, lintel, 0.269);
    band(u - 0.034, u + 0.034, y + 1.04, y + 1.108, 0.269, lintel);
  }
  for (let u = l + 0.15; u < r - 0.08; u += 0.15) panel(u - 0.016, u + 0.016, y + 0.17, y + 1.05, lintel, 0.31);
}

// Virginia Housing's Aspire study, exterior photographs on PDF pages 28 and 146.
// The light frames project on the upper floors only. Stop the cladding
// short of the brick heads below and turn its sides back to the wall.
function whiteBay({ band, panel }, l, r) {
  const x = (l + r) / 2;
  // A pair of boxed cheeks carries the cap. The centre stays open
  // down to the recessed sashes, including under the projecting head.
  for (const [a, b] of [[l - 0.16, l + 0.06], [r - 0.06, r + 0.16]]) {
    band(a, b, 3.97, 10.13, 0.45, lintel, -0.29);
  }
  for (const u of [l, r]) band(u - 0.066, u + 0.066, 3.97, 10.13, 0.59, lintel, 0.44);
  for (const y of [3.86, 10.13]) band(l - 0.22, r + 0.22, y, y + 0.11, 0.61, precast, -0.29);
  band(l + 0.06, r - 0.06, 9.87, 10.13, 0.45, lintel, -0.29);
  band(l - 0.18, r + 0.18, 10.24, 10.29, 0.58, t.slate, -0.09);

  // Two recessed panels between the rails, split on the sash axis.
  for (const [base, top] of [[3.97, 4.77], [6.73, 7.91]]) {
    band(l + 0.06, r - 0.06, base, top - 0.11, 0.36, precast, -0.29);
    band(l, r, base, base + 0.11, 0.55, lintel, 0.36);
    band(l, r, top - 0.14, top - 0.11, 0.48, lintel, 0.36);
    band(x - 0.048, x + 0.048, base + 0.11, top - 0.14, 0.48, lintel, 0.36);
    for (const u of [l, x]) {
      panel(u + 0.105, u + (r - l) / 2 - 0.105, base + 0.16, top - 0.19, t.paint[0], 0.378);
    }
  }
}

function yardWindows({ mass, brick }, glass, f, x, top, style, seed) {
  const { point, band } = f;
  const bay = style === 'white', rail = style === 'guard';
  const half = rail ? 1.26 : 1.04, l = x - half, r = x + half, depth = 0.29;
  const back = face(mass, point(0, -depth), point(f.length, -depth));
  const wall = (low, high) => {
    band(l, r, low, high, 0, masonry[2], -depth);
    brickFace(brick, point(l), point(r), high, masonry[2], low, { offset: -r, rise: low });
  };
  if (bay) whiteBay(f, l, r);
  let base = 0;
  for (const head of [3.03, 6.73, 9.87]) {
    const upper = head > 4, guard = upper && rail, white = upper && bay;
    const sill = head - (guard ? 2.41 : 1.96);
    if (white) {
      // The white projecting surround is deeper than the sash.
      // Slope the exposed stool from the frame to the outer drip.
      sash(glass, f, x, 2 * half - 0.12, sill, head, seed, 0.15);
      const rail = sill + (head - sill) * 0.56;
      band(l + 0.06, r - 0.06, rail, rail + 0.068, 0.3, lintel, 0.216);
      for (const u of [l + 0.09, x, r - 0.09]) {
        band(u - 0.034, u + 0.034, sill, head, 0.329, lintel, 0.202);
      }
      if (head > 9) band(l, r, head, head + 0.11, 0.55, lintel, 0.45);
      band(l, r, sill - 0.11, sill - 0.047, 0.61, lintel, -0.29);
      const stool = d => f.rect(l, r, d, -0.29);
      mass.loft(stool(0.61), stool(0.26), sill - 0.047, sill, lintel, { cap: true });
    } else {
      wall(base, sill);
      brickFace(brick, point(l), back.point(l), head, masonry[2], sill, { offset: -l - depth, rise: sill });
      brickFace(brick, back.point(r), point(r), head, masonry[2], sill, { offset: -r, rise: sill });
      sash(glass, back, x, 2 * half, sill, head, seed);
      for (const u of [l, x, r]) back.band(u - 0.045, u + 0.045, sill, head, 0.15, lintel);
      if (guard) woodGuard(f, l, r, sill);
      else band(l - 0.07, r + 0.07, sill - 0.11, sill, 0.14, precast, -depth);
      band(l - 0.085, r + 0.085, head, head + 0.16, 0.067, precast, -depth);
    }
    base = head + 0.16;
  }
  if (bay) wall(3.19, 3.86);
  wall(bay ? 10.13 : base, top);
  return [point(l), back.point(l), back.point(r), point(r)];
}

// The two short OSM branches end just off the brick line. Meet the
// full width of each path squarely, then fan out to the door jambs.
function landing(mass, f, path, end) {
  const { pts, width } = plan.paths.find(p => p.id === path);
  const edge = edgeFrame(pts.at(end), pts.at(end === 0 ? 1 : -2));
  const [a, b] = f.point(0), [u, v] = f.point(1), [x, z] = edge.point(0);
  const axis = (x - a) * (u - a) + (z - b) * (v - b);
  const at = (s, d) => {
    const [p, q] = f.point(axis + s * 1.53);
    const [m, n] = edge.point(0.06, -s * width / 2);
    return [p + d * (m - p), q + d * (n - q)];
  };
  for (const s of [-1, 0]) {
    for (let j = 0; j < 2; j++) {
      const l = s + 0.006, r = s + 0.994, front = (j + 0.993) / 2, back = (j + 0.007) / 2;
      mass.block([at(l, front), at(r, front), at(r, back), at(l, back)],
        { top: 0.019, tone: slate, roof: precast, edges: false });
    }
  }
  return axis;
}

// A buff brick stair rises above each end wing. Keep the upper lights
// behind the outer face and the doors deeper still under the hood.
function stair({ mass, brick }, glass, f, x, top) {
  const { point, band } = f;
  const l = x - 1.1, r = x + 1.1, depth = 0.88, tone = masonry[3];
  const back = face(mass, point(0, -depth), point(f.length, -depth));
  const cap = top + 1.04;
  const pier = (a, b, lo, hi) => {
    band(a, b, lo, hi, 0.42, tone, -depth);
    brickFace(brick, point(a, 0.42), point(b, 0.42), hi, tone, lo, { offset: -b, rise: lo });
  };
  pier(x - 1.76, l, 0, cap);
  pier(r, x + 1.76, 0, cap);
  // Wrap the bond around the jambs and the three exposed roof faces.
  const left = x - 1.76, right = x + 1.76;
  brickFace(brick, point(l, 0.42), back.point(l), 2.86, tone, 0, { offset: -l - depth - 0.42 });
  brickFace(brick, back.point(r), point(r, 0.42), 2.86, tone, 0, { offset: -r });
  brickFace(brick, point(left), point(left, 0.42), cap, tone, 0, { offset: -left });
  brickFace(brick, point(right, 0.42), point(right), cap, tone, 0, { offset: -right - 0.42 });
  const roof = [point(right), point(right, -2.28), point(left, -2.28), point(left)];
  for (let i = 1; i < roof.length; i++) {
    brickFace(brick, roof[i - 1], roof[i], cap, tone, top, { rise: top });
  }
  band(l, r, 0, 0.019, 0, precast, -depth);
  lights(glass, back, l, r, 0.02, 2.86, 2, slate);
  doors(back, x, 1.05, slate);
  band(l, r, 2.86, 2.99, 1.78, slate, -depth);
  band(x - 1.56, x + 1.56, 2.99, 3.15, 1.83, t.bronze, -depth);
  band(x - 1.6, x + 1.6, 3.15, 3.21, 1.86, precast, -depth);
  for (const u of [x - 1.32, x + 1.32]) {
    const stay = d => f.rect(u - 0.026, u + 0.026, d, d - 0.067);
    mass.loft(stay(1.71), stay(0.47), 3.2, 4.09, slate);
    band(u - 0.072, u + 0.072, 3.99, 4.17, 0.49, t.bronze, 0.42);
  }
  band(l, r, 3.21, top, 0, tone, -depth);
  let low = 3.21;
  for (const y of [4.58, 7.72]) {
    pier(l, r, low, y);
    sash(glass, f, x, r - l, y, y + 2.04, 1);
    band(l - 0.085, r + 0.085, y - 0.12, y, 0.57, lintel);
    band(x - 0.053, x + 0.053, y, y + 2.04, 0.17, lintel);
    low = y + 2.04;
  }
  pier(l, r, low, cap);
  band(left, right, top, cap, -depth, tone, -2.28);
  band(x - 1.81, x + 1.81, cap, cap + 0.12, 0.49, slate, -2.34);
  return [point(l), back.point(l), back.point(r), point(r)];
}

// Short returns keep each planted strip within its own wall run.
// The bevel drops to grade at both ends beside the landing flags.
function verge(mass, { point }, l, r, depth) {
  const corner = 0.48;
  const stations = [
    d => point(l + d, 0.12), d => point(l + d, depth - corner),
    d => point(l + corner - (corner - d) * Math.SQRT1_2, depth - corner + (corner - d) * Math.SQRT1_2),
    d => point(l + corner, depth - d), d => point(r - corner, depth - d),
    d => point(r - corner + (corner - d) * Math.SQRT1_2, depth - corner + (corner - d) * Math.SQRT1_2),
    d => point(r - d, depth - corner), d => point(r - d, 0.12),
  ];
  sidewalkCurb(mass, stations, 0.17);
  mass.block(stations.map(at => at(0.16)), { top: 0.083, tone: t.bronze, roof: leafTints[3], edges: false });
  const count = Math.round((r - l) / 4.2), pitch = (r - l) / count;
  for (let i = 0; i < count; i++) {
    const start = l + i * pitch;
    gardenPlanting(mass, point, start + 0.53, start + pitch - 0.53, 0.31, depth - 0.51, 0.083, 0.71);
  }
}

export function woodYard(shops, glass, ring, top) {
  const { mass, brick } = shops, insets = {};
  for (const i of [0, 2, 4]) {
    const f = face(mass, ring[i], ring[i + 1]);
    const { point, band, length: w } = f;
    const openings = [];
    let entry;
    if (i === 0) entry = landing(mass, f, 1324825491, 0);
    if (i === 4) entry = landing(mass, f, 1324744813, -1);
    const l = i === 4 ? entry + 1.84 : 0, r = i === 0 ? entry - 1.84 : w;
    const styles = i === 2 ? ['white', 'guard', 'guard', 'white'] : ['brick', 'brick'];
    if (i === 4) openings.push(stair(shops, glass, f, entry, top));
    for (const [j, style] of styles.entries()) {
      const x = l + (j + 0.5) * (r - l) / styles.length;
      openings.push(yardWindows(shops, glass, f, x, top, style, i + j));
    }
    if (i === 0) openings.push(stair(shops, glass, f, entry, top));
    insets[i] = openings.flat();

    // Close the remaining piers on the same running bond as the heads.
    let start = point(0);
    for (const opening of openings) {
      const end = opening[0], offset = -Math.hypot(end[0] - ring[i][0], end[1] - ring[i][1]);
      brickFace(brick, start, end, top, masonry[2], 0, { offset });
      start = opening.at(-1);
    }
    brickFace(brick, start, point(w), top, masonry[2], 0, { offset: -w });
    band(l, r, 0, 0.33, 0.09, cornice);
    band(l, r, 3.57, 3.72, 0.12, precast);
    if (i === 4) {
      // The tall parapet on Wood already wraps the last 1.12 m.
      band(0, w - 1.12, top - 0.39, top + 0.18, 0.14, precast, -0.28);
      band(0, w - 1.12, top + 0.18, top + 0.29, 0.21, slate, -0.35);
    }
    verge(mass, f, l + 0.15, r - 0.15, i === 2 ? 2.03 : 1.47);
  }
  return insets;
}
