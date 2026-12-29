import { FRONTAGE as t } from '../materials.js';
import { brickFace, face, lights } from './StreetFront.js';

// At the Duke end of Grace the white wall is pierced by runs of narrow
// vertical lights. The two projecting surrounds each enclose two floors,
// but only the lower one wraps a single light beside the balconies.
function windowRow(mass, glass, f, a, pitch, count, floor, finish) {
  const { band, panel, point } = f;
  const { y, head, cap, seed } = floor;
  const sill = y + 0.73, lintel = head - 0.69, step = pitch / count;
  const depth = finish === t.lintel ? 1.25 : 1.52;
  const inset = depth - 0.23;
  const back = face(mass, point(a, inset), point(a + pitch, inset));
  band(a, a + pitch, y, sill, depth, finish);
  band(a, a + pitch, lintel, cap, depth, finish);
  let jamb = a;
  for (let j = 0; j < count; j++) {
    // The central pair in the blue frame shares a slim mullion.
    const paired = finish === t.neonHouse && (j === 1 || j === 2);
    const x = paired ? pitch / 2 + (j === 1 ? -0.41 : 0.41) : (j + 0.5) * step;
    const l = x - 0.37, r = x + 0.37;
    band(jamb, a + l, sill, lintel, depth, finish);
    jamb = a + r;
    lights(glass, back, l, r, sill, lintel, 1, t.tires, seed + j);
    back.band(l, r, sill + 0.34, sill + 0.4, 0.103, t.tires);
    band(a + l, a + r, sill - 0.044, sill, depth + 0.036, t.silver, inset);
    if (j % 2 === 0) {
      for (const dx of [-0.093, 0.093]) {
        panel(a + x + dx - 0.058, a + x + dx + 0.058, lintel + 0.18, lintel + 0.26, t.slate, depth + 0.012);
      }
    }
  }
  band(jamb, a + pitch, sill, lintel, depth, finish);
  panel(a, a + pitch, y, y + 0.023, t.silver, depth + 0.009);
}

// One tall divided window between deep charcoal brick piers. Return
// the bond down the jambs, leaving the low pale foundation exposed.
function brickBay(bricks, glass, f, a, b, podium) {
  const { band, point } = f;
  const l = a + 0.86, r = b - 0.86, base = 0.47, sill = 1.04, head = podium - 0.51;
  const brick = (u, v, y, h) => {
    band(u, v, y, h, 0.29, t.paint[2]);
    brickFace(bricks, point(u, 0.29), point(v, 0.29), h, t.paint[2], y, { offset: u, rise: y });
  };
  band(a, b, 0, base, 0.26, t.precast);
  brick(a, l, base, podium);
  brick(r, b, base, podium);
  brick(l, r, base, sill);
  brick(l, r, head, podium);
  for (const u of [l, r]) {
    const jamb = [point(u, 0.29), point(u, 0.06)];
    if (u === r) jamb.reverse();
    brickFace(bricks, jamb[0], jamb[1], head, t.paint[2], sill, { offset: u, rise: sill });
  }
  lights(glass, f, l, r, sill, head, 3, t.tires);
  band(l, r, sill - 0.083, sill, 0.35, t.slate);
  for (const y of [sill + 0.38, head - 0.41]) band(l, r, y, y + 0.062, 0.14, t.tires);
  for (const u of [l, l + (r - l) / 3, r - (r - l) / 3, r]) {
    band(u - 0.037, u + 0.037, sill, head, 0.155, t.tires);
  }
}

export function walkupBays(mass, glass, bricks, f, pitch, levels) {
  const { band, length: w } = f;
  const [, podium, middle, upper, top] = levels;
  const start = 11 * pitch;
  const frameHead = top - 0.31;
  // The high white parapet runs behind the turquoise frame and across
  // both open stacks. A thin folded dark coping closes the roof edge.
  band(start, w, top - 0.52, top + 0.42, 1.31, t.lintel, -0.33);
  band(start, w, top + 0.42, top + 0.502, 1.36, t.slate, -0.39);
  band(start, w, podium - 0.23, podium, 1.31, t.paint[2]);
  for (const j of [11, 14, 15]) {
    const a = j * pitch;
    brickBay(bricks, glass, f, a, a + pitch, podium);
    for (let i = 1; i <= 3; i++) {
      const head = levels[i + 1];
      const floor = { y: levels[i], head, cap: Math.min(head, frameHead), seed: i + j };
      const row = (left, width, count, tone) => windowRow(mass, glass, f, left, width, count, floor, tone);
      if (j === 14 && i < 3) {
        row(a, pitch / 3, 1, t.silver);
        row(a + pitch / 3, 2 * pitch / 3, 2, t.lintel);
      } else if (j === 11) row(a, pitch, 4, i > 1 ? t.neonHouse : t.lintel);
      else row(a, pitch, 3, t.lintel);
    }
  }

  for (const u of [12, 13, 14]) band(u * pitch - 0.14, u * pitch + 0.14, podium, top - 0.52, 1.31, t.lintel);
  function surround(l, r, base, head, tone) {
    for (const x of [l, r - 0.17]) band(x, x + 0.17, base, head, 1.8, tone, 1.25);
    band(l, r, base - 0.1, base + 0.15, 1.8, tone, 1.25);
    band(l, r, head - 0.16, head, 1.8, tone, 1.25);
    band(l, r, head, head + 0.046, 1.83, t.slate, 1.24);
  }
  surround(start, 13 * pitch, middle, frameHead, t.neonHouse);
  surround(13 * pitch, 14 * pitch + pitch / 3, podium, upper, t.silver);
}
