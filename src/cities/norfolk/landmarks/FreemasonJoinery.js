import { PlaneGeometry } from 'three';
import { brickPanel } from './parts.js';
import { FRONTAGE } from '../materials.js';

const { masonry, lintel, precast, cornice, bronze, recess, slate, tires, shop } = FRONTAGE;

// Match the shingle gauge from the large pediments down to the door hoods.
export function shingleRoof(shingles, f, centre, half, front, rear, base, high) {
  for (const side of [-1, 1]) {
    const roof = new PlaneGeometry();
    const { position, uv } = roof.attributes;
    const x = centre + side * half;
    const [a, b] = side > 0 ? [front, rear] : [rear, front];
    for (const [i, [u, v]] of [f.point(centre, a), f.point(centre, b), f.point(x, a), f.point(x, b)].entries()) {
      position.setXYZ(i, u, i < 2 ? high : base, v);
      uv.setXY(i, uv.getX(i) * (front - rear) / 4, uv.getY(i) * Math.hypot(half, high - base) / 2.6);
    }
    roof.setIndex([0, 1, 2, 2, 1, 3]);
    roof.computeVertexNormals();
    shingles.add(roof);
  }
}

// Lay each hip from its own eave. Project the ridge onto that edge
// so the shingle courses stay level through the triangular ends.
export function shingleHip(shingles, foot, ridge, base, high) {
  foot.forEach(([x, z], i) => {
    const j = (i + 1) % foot.length;
    const dx = foot[j][0] - x, dz = foot[j][1] - z, length = Math.hypot(dx, dz);
    const roof = new PlaneGeometry();
    const { position, uv } = roof.attributes;
    [ridge[i], ridge[j], foot[i], foot[j]].forEach(([u, v], k) => {
      const along = ((u - x) * dx + (v - z) * dz) / length;
      const across = ((v - z) * dx - (u - x) * dz) / length;
      position.setXYZ(k, u, (k < 2 ? high : base) + .014, v);
      uv.setXY(k, along / 4, k < 2 ? Math.hypot(across, high - base) / 2.6 : 0);
    });
    roof.setIndex([2, 0, 1, 2, 1, 3]);
    roof.computeVertexNormals();
    shingles.add(roof);
  });
}

// Each pair of rakes meets in one mitred crown. Stop the two
// sloping strips at their intersection and fill the triangle once.
export function gableRakes(mass, { rect }, x, radius, base, peak) {
  const slope = (peak - base) / radius;
  return function rake(low, high, out, back, tone) {
    const w = (high - low) / slope;
    for (const side of [-1, 1]) {
      const section = r => rect(x + side * (r + w / 2) - w / 2,
        x + side * (r + w / 2) + w / 2, out, back);
      mass.loft(section(radius + low / slope), section(0), base, peak + low, tone, { soffit: true });
    }
    mass.loft(rect(x - w, x + w, out, back), rect(x - 0.004, x + 0.004, out, back),
      peak + low, peak + high, tone, { cap: true });
  };
}

// Clip the two upper corners and their UVs to the ridge so that the
// brick courses stay horizontal all the way up to the raking cornice.
export function gableBrick(bricks, f, x, half, eave, rise, tone, depth = 0.21) {
  const wall = brickPanel(2 * half, rise, tone, { rise: eave });
  const { position, uv } = wall.attributes;
  wall.setIndex([0, 2, 3]);
  position.setX(0, 0);
  uv.setX(0, uv.getX(3) / 2);
  const [u, v] = f.point(x, depth), [a, b] = f.point(x + 1, depth);
  bricks.add(wall, u, eave + rise / 2, v, Math.atan2(b - v, u - a));
}

// The red brick heads flare above the opening. Turn the last course
// back to the sash and keep the joints visible against the mortar.
export function jackArch(mass, f, x, half, head, depth, tone) {
  f.band(x - half, x + half, head, head + 0.245, 0.028, cornice, -depth);
  const count = Math.round(half / 0.106) * 2 + 1;
  const accent = tone === masonry[0] ? masonry[2] : masonry[0];
  for (let j = 0; j < count; j++) {
    const cut = r => f.rect(x - r + (j + 0.045) * 2 * r / count,
      x - r + (j + 0.955) * 2 * r / count, 0.064, 0.012);
    mass.loft(cut(half), cut(half + 0.105), head, head + 0.25,
      j % 3 ? tone : accent, { cap: true, soffit: true });
  }
}

// Five wedge stones, with a proud central key. Keep the narrow bed
// visible at both ends of each joint as the lintel spreads out.
export function flatArch(mass, f, x, y, half, depth) {
  for (let i = -2; i <= 2; i++) {
    const course = w => f.rect(x + (i - 0.47) * w, x + (i + 0.47) * w,
      depth + (i ? 0 : 0.04), 0.02);
    mass.loft(course(half / 2.5), course((half + 0.23) / 2.5), y, y + (i ? 0.36 : 0.425),
      i ? precast : lintel, { cap: true, soffit: true });
  }
}

export function dentils({ band }, l, r, y, depth, pitch = 0.29) {
  const count = Math.round((r - l) / pitch), step = (r - l) / count;
  band(l, r, y - 0.055, y, depth - 0.055, cornice, depth - 0.21);
  for (let i = 0; i < count; i++) {
    const x = l + (i + 0.5) * step;
    band(x - step * 0.26, x + step * 0.26, y, y + 0.13, depth, lintel, depth - 0.18);
  }
}

// Basement openings have paired grilles below the first-floor sills.
export function cellar({ band, panel }, x, half, tone = lintel) {
  const l = x - half, r = x + half;
  panel(l, r, 0.16, 0.91, tone, 0.083);
  panel(l + 0.064, r - 0.064, 0.22, 0.86, tires, 0.098);
  for (let j = 1; j <= 4; j++) {
    const y = 0.21 + 0.13 * j;
    panel(l + 0.06, r - 0.06, y, y + 0.037, tone, 0.113);
  }
  band(x - 0.047, x + 0.047, 0.18, 0.9, 0.13, tone, 0.07);
  band(l - 0.065, r + 0.065, 0.91, 0.982, 0.155, cornice);
}

// Raised panels with a narrow bevel on all four sides. The warmer
// upper edge catches light even under a deep porch.
export function panelDoor(mass, f, x, half, base, head, depth, tone = bronze) {
  const { band, rect } = f, h = head - base;
  const painted = tone === lintel;
  band(x - half, x + half, base, head, depth, tone);
  for (const side of [-1, 1]) {
    const mid = x + side * half / 2, r = half * 0.36;
    for (const [lo, hi] of [[0.07, 0.34], [0.41, 0.76], [0.82, 0.945]]) {
      const a = base + h * lo, b = base + h * hi;
      const outer = rect(mid - r, mid + r, depth + 0.014, depth);
      const inner = rect(mid - r + 0.036, mid + r - 0.036, depth + 0.044, depth);
      if (painted) f.panel(mid - r - 0.021, mid + r + 0.021, a - 0.021, b + 0.021, cornice, depth + 0.008);
      mass.loft(outer, inner, a, a + 0.035, painted ? cornice : recess);
      mass.loft(inner, inner, a + 0.035, b - 0.035, tone);
      mass.loft(inner, outer, b - 0.035, b, painted ? precast : slate);
    }
  }
  const pull = x + half - 0.095;
  band(pull - 0.039, pull + 0.039, base + 0.87, base + 1.08, depth + 0.047, tires, depth);
  band(pull - 0.048, pull + 0.048, base + 0.95, base + 1.033, depth + 0.124, shop, depth + 0.047);
  band(x - half - 0.09, x + half + 0.09, base, base + 0.045, depth + 0.19, cornice);
}

// The swan neck clears the fascia, then drops tight against the brick.
export function rainLeader(mass, f, x, top, depth, tone) {
  const pipe = d => f.rect(x - 0.056, x + 0.056, d + 0.055, d - 0.055);
  mass.loft(pipe(0.22), pipe(0.104), 0.09, 0.33, tone, { soffit: true });
  mass.loft(pipe(0.104), pipe(0.104), 0.33, top - 0.62, tone);
  mass.loft(pipe(0.104), pipe(depth), top - 0.62, top - 0.21, tone);
  mass.loft(pipe(depth), pipe(depth), top - 0.21, top, tone, { cap: true });
  for (let y = 0.52; y < top - 0.65; y += 2.48) {
    f.band(x - 0.092, x + 0.092, y, y + 0.06, 0.176, cornice);
  }
}
