import { FRONTAGE } from '../materials.js';

const { lintel, cornice, silver, slate, precast } = FRONTAGE;
const post = 0.143, mullion = 0.043;
const rails = [0.27, 1.07, 2.49, 3.08], height = 0.09;

// The posts close the two outer lights. Share these clear spans with
// the etching so that the flight stays centred in the narrower panes.
export function screenBays(span) {
  return Array.from({ length: 4 }, (_, i) => [
    i * span / 4 + (i === 0 ? post : mullion),
    (i + 1) * span / 4 - (i === 3 ? post : mullion),
  ]);
}

// Work along the skewed post line. Both faces of the frame stay inside
// the existing 140 mm screen envelope, including the projecting sill.
export function stationWindbreak(mass, screens, at, x, start, span, rise) {
  const point = (d, t) => at(x + d, start + t);
  const rect = (l, r, d) => [point(-d, l), point(d, l), point(d, r), point(-d, r)];
  const block = (ring, base, top, tone) =>
    mass.block(ring, { base: rise + base, top: rise + top, tone, edges: false, soffit: true });

  // Sloping shoulders shed water on either side. Leave a recessed
  // shadow line below each cap and a deeper skirt under the sill.
  const section = d => rect(post, span - post, d);
  for (const y of rails) {
    const lip = y === rails[0] ? 0.069 : 0.064;
    block(section(0.049), y, y + 0.016, cornice);
    block(section(lip), y + 0.016, y + 0.067, lintel);
    mass.loft(section(lip), section(0.032), rise + y + 0.067, rise + y + height, precast, { cap: true });
  }
  block(section(0.042), 0.243, rails[0], slate);
  block(section(0.059), 0.228, 0.243, silver);

  const bays = screenBays(span);
  for (let j = 1; j < rails.length; j++) {
    const lo = rails[j - 1] + height, hi = rails[j];
    for (const [l, r] of bays) {
      if (l > post) {
        // Eight-sided stile with a narrow crown facing each platform edge.
        const t = l - mullion;
        block([point(-0.039, t - mullion), point(0.039, t - mullion),
          point(0.062, t - 0.026), point(0.062, t + 0.026),
          point(0.039, t + mullion), point(-0.039, t + mullion),
          point(-0.062, t + 0.026), point(-0.062, t - 0.026)], lo, hi, lintel);
      }
      // Each pane beds into four dark seals behind the pale glazing stops.
      screens.block(rect(l + 0.012, r - 0.012, 0.017), {
        base: rise + lo + 0.012, top: rise + hi - 0.012, tone: silver, edges: false,
      });
      for (const u of [l, r - 0.023]) {
        block(rect(u, u + 0.023, 0.029), lo, hi, slate);
      }
      for (const y of [lo, hi - 0.022]) block(rect(l + 0.023, r - 0.023, 0.031), y, y + 0.022, slate);
      if (j === 3) continue;
      const mid = (l + r) / 2, y = j === 1 ? lo : hi - 0.075;
      block(rect(mid - 0.044, mid + 0.044, 0.045), y, y + 0.075, slate);
      block(rect(mid - 0.016, mid + 0.016, 0.051), y + 0.022, y + 0.053, silver);
    }
  }
}
