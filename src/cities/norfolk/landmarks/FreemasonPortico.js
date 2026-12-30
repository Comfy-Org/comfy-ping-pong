import { FRONTAGE } from '../materials.js';
import { bar, roundel } from './NorthTrim.js';

const { lintel, cornice, precast, slate, tires, shop } = FRONTAGE;

// The outer ends of the spokes meet a scalloped lead band. Leave
// the centre clear for the small half-round hub above the door rail.
export function fanBars(mass, f, x, y, radius, depth, tone) {
  const polar = (a, r) => [x + r * radius * Math.cos(a), y + r * radius * Math.sin(a)];
  const pitch = Math.PI / 6, width = 0.023 * radius;
  for (let i = 0; i < 6; i++) {
    const a = pitch * i;
    if (i) bar(mass, f, ...polar(a, 0.2), ...polar(a, 0.89), width, depth, tone);
    for (const r of [0.22, 0.88]) {
      const arc = t => polar(a + t * pitch, r - (r > 0.5 ? 0.093 * Math.sin(Math.PI * t) : 0));
      for (let j = 0; j < 4; j++) bar(mass, f, ...arc(j / 4), ...arc((j + 1) / 4), width, depth, tone);
    }
  }
}

// Double diamonds with opposed scrolls, centred on the three longer
// balusters of the landing. Keep all the iron behind the stone nosing.
export function landingRail(mass, f, x) {
  // Turn the cap into both side rails. Stop the outer pickets
  // short of the raised column plinths.
  f.band(x - 1.334, x + 1.334, 1.736, 1.783, 1.225, tires, 1.175);
  for (let i = -5; i <= 5; i++) {
    const u = x + i * .18;
    f.band(u - .012, u + .012, .9, 1.74, 1.212, tires, 1.188);
    if (i % 3) continue;
    f.band(u - .028, u + .028, .9, .948, 1.228, tires, 1.172);
    const rod = (a, b) => bar(mass, f, ...a, ...b, .014, 1.209, tires);
    for (const y of [1.135, 1.528]) for (const side of [-1, 1]) {
      for (const dir of [-1, 1]) {
        const curl = t => {
          const a = t * Math.PI * 1.63, r = 0.062 - t * 0.047;
          return [u + side * (0.075 - r * Math.cos(a)), y + dir * (0.138 + r * Math.sin(a))];
        };
        rod([u + side * 0.126, y], curl(0));
        for (let j = 0; j < 7; j++) rod(curl(j / 7), curl((j + 1) / 7));
      }
    }
  }
}

// Square plinth and abacus, with turned mouldings either side of
// the tapered flutes. The neck rings close the ends of the grooves.
function porchColumn(mass, f, u) {
  const center = 1.055;
  const square = (r, a, b, tone) => f.band(u - r, u + r, a, b, center + r, tone, center - r);
  square(.208, .9, 1.068, precast);
  square(.216, 1.068, 1.097, lintel);
  const ring = (r, fluted = false) => Array.from({ length: 48 }, (_, i) => {
    const angle = i * Math.PI / 24;
    const radius = fluted && i % 3 ? r - .009 : r;
    return f.point(u + radius * Math.cos(angle), center - radius * Math.sin(angle));
  });
  for (const [base, top, a, b, tone] of [
    [1.097, 1.127, .179, .2, lintel], [1.127, 1.162, .2, .17, lintel],
    [1.162, 1.188, .17, .164, cornice], [1.188, 1.214, .164, .176, lintel],
    [1.214, 1.25, .176, .159, lintel], [3.45, 3.48, .134, .151, lintel],
    [3.48, 3.516, .151, .141, cornice], [3.516, 3.57, .141, .19, lintel],
    [3.57, 3.61, .19, .205, lintel],
  ]) mass.loft(ring(a), ring(b), base, top, tone, { cap: top === 1.25, soffit: base === 3.45 });
  mass.loft(ring(.159, true), ring(.134, true), 1.25, 3.45, lintel);
  square(.222, 3.61, 3.65, precast);
  square(.246, 3.65, 3.695, lintel);
}

// Continue the dentils under the side eaves. The trim steps out
// from the spring of the vault to the underside of the shingles.
function hoodReturn({ band }, x, side) {
  const course = (inner, outer, y, h, tone, front = 1.478, back = 0) => {
    const a = x + side * inner, b = x + side * outer;
    band(Math.min(a, b), Math.max(a, b), y, h, front, tone, back);
  };
  course(1.02, 1.515, 3.758, 3.821, precast);
  course(1.01, 1.537, 3.821, 3.862, lintel, 1.495);
  course(1.464, 1.527, 4.59, 4.63, precast, 1.438);
  for (let j = 0; j < 10; j++) {
    const d = .074 + j * .151;
    course(1.474, 1.614, 4.63, 4.753, lintel, d + .042, d - .042);
  }
  course(1.44, 1.651, 4.753, 4.793, precast, 1.532);
  course(1.44, 1.709, 4.793, 4.833, lintel, 1.568);
  course(1.44, 1.724, 4.833, 4.85, slate, 1.628);
}

// The small gable shelters a barrel vault. Cut the two spandrels
// from the spring line up so the curved soffit is visible from below.
export function vaultedHood(mass, f, x) {
  const { rect, band, panel } = f;
  const spring = 3.76, radius = 1.02;
  // Stepped casing behind the leadwork, returning into the vault.
  band(x - radius, x + radius, 3.46, spring, 0.156, lintel);
  for (const [r, d, tone] of [[radius, 0.156, lintel], [0.969, 0.174, precast], [0.94, 0.19, lintel]]) {
    const back = a => rect(x - r * Math.cos(a), x + r * Math.cos(a), d, 0);
    for (let i = 0; i < 14; i++) {
      const a = i * Math.PI / 28, b = (i + 1) * Math.PI / 28;
      mass.loft(back(a), back(b), spring + r * Math.sin(a), spring + r * Math.sin(b), tone);
    }
  }
  for (const s of [-1, 1]) {
    const u = x + s * 1.17;
    porchColumn(mass, f, u);
    hoodReturn(f, x, s);
    // Recessed panels on the returns and a narrow back pilaster.
    band(u - 0.137, u + 0.137, 0.91, spring, 0.19, lintel);
    const jamb = x + s * 0.909;
    for (const [lo, hi] of [[1.05, 1.66], [1.79, 2.93], [3.05, 3.38]]) {
      panel(jamb - 0.087, jamb + 0.087, lo, hi, cornice, 0.19);
      panel(jamb - 0.069, jamb + 0.069, lo + 0.027, hi - 0.027, lintel, 0.203);
    }
    band(u - 0.29, u + 0.29, spring - 0.065, spring + 0.009, 1.456, lintel);
    const cut = a => {
      const r = radius * Math.cos(a);
      return rect(x + (s < 0 ? -1.49 : r), x + (s < 0 ? -r : 1.49), 1.438, 0);
    };
    for (let j = 0; j < 14; j++) {
      const a = j * Math.PI / 28, b = (j + 1) * Math.PI / 28;
      mass.loft(cut(a), cut(b), spring + radius * Math.sin(a), spring + radius * Math.sin(b),
        lintel, { soffit: j === 0 });
    }
    const rake = (t, r, d) => rect(x + s * t - r, x + s * t + r, d, 1.405);
    mass.loft(rake(1.61, 0.109, 1.61), rake(0, 0.109, 1.61), 4.756, 5.49, lintel, { soffit: true });
    for (let i = 0; i < 10; i++) {
      const t = 0.081 + i * 0.154, y = 5.327 - 0.456 * t;
      band(x + s * t - 0.044, x + s * t + 0.044, y, y + 0.105, 1.546, precast, 1.43);
    }
  }
  const end = w => rect(x - w, x + w, 1.438, 0);
  mass.loft(end(1.49), end(0.024), 4.78, 5.46, lintel, { cap: true });
  // Open at the centre below the ridge, with a dark metal drip on
  // each slope. No continuous slab across the mouth of the vault.
  for (const s of [-1, 1]) {
    const lip = t => rect(x + s * t - 0.086, x + s * t + 0.086, 1.634, -0.02);
    mass.loft(lip(1.685), lip(0), 4.813, 5.581, slate, { cap: true, soffit: true });
  }
  band(x - 0.036, x + 0.036, 0.954, 3.437, 0.26, tires, 0.208);
  roundel(mass, f, x + 0.32, 2.54, 0.046, 0.289, shop, 10);
  for (const s of [-1, 1]) {
    const bow = t => [x + 0.32 + s * 0.061 * Math.sin(t), 2.46 + 0.074 * Math.cos(t)];
    for (let i = 0; i < 6; i++) bar(mass, f, ...bow(i * Math.PI / 6), ...bow((i + 1) * Math.PI / 6), 0.015, 0.301, shop);
  }
}
