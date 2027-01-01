import { BoxGeometry, BufferGeometry, CylinderGeometry, Float32BufferAttribute, Vector3 } from 'three';
import { FRONTAGE as t } from '../materials.js';
import { indexedCasting } from '../props/Casting.js';

// One bidirectional S70. The two outer cars use the same casting, facing
// away from the short centre truck. Coordinates are metres above rail.
const white = t.paint[0], black = t.tires, blue = t.studioPaint[0];

function casting() {
  const pieces = [];
  function box(color, x, y, z, w, h, d) {
    pieces.push([new BoxGeometry(w, h, d).translate(x, y, z), color]);
  }
  function rod(color, a, b, r, sides = 6) {
    const start = new Vector3(...a), delta = new Vector3(...b).sub(start);
    const g = new CylinderGeometry(r, r, delta.length(), sides);
    const mid = start.addScaledVector(delta, 0.5);
    g.rotateX(Math.PI / 2).lookAt(delta).translate(...mid.toArray());
    pieces.push([g, color]);
  }
  function panel(color, a, b, c, d, reverse = false) {
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute([...a, ...b, ...c, ...d], 3));
    g.setAttribute('uv', new Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2));
    g.setIndex(reverse ? [2, 1, 0, 3, 2, 0] : [0, 1, 2, 0, 2, 3]);
    g.computeVertexNormals();
    pieces.push([g, color]);
  }
  function truck(z) {
    box(black, 0, 0.34, z, 1.94, 0.42, 2.38);
    for (const dz of [-0.84, 0.84]) {
      rod(black, [-0.8, 0.315, z + dz], [0.8, 0.315, z + dz], 0.31, 12);
      for (const s of [-1, 1])
        rod(t.slate, [s * 0.79, 0.315, z + dz], [s * 0.85, 0.315, z + dz], 0.21, 10);
    }
  }
  return { box, rod, panel, truck, bake: () => indexedCasting(pieces) };
}

// Sweep the side and nose together. Each row is height, half-width,
// forward reach and the colour of the band below it. The two chamfers
// turn the raked windshield into the cab quarter lights.
function cab(level) {
  const { box, rod, panel, truck, bake } = casting();
  const rows = [
    [0.25, 1.18, 10.24], [0.36, 1.3, 10.58, blue], [0.55, 1.32, 10.81, blue],
    [0.79, 1.32, 10.91, white], [1.3, 1.32, 10.93, white],
    [1.51, 1.32, 10.9, white], [2.74, 1.32, 10.48, black],
    [3.03, 1.32, 10.32, black], [3.26, 1.28, 10.13, white],
    [3.43, 1.18, 9.89, white], [3.49, 1.02, 9.6, white],
  ];
  function ring([y, w, z]) {
    return [[-w, y, 0], [-w, y, z - 0.68], [-w + 0.1, y, z - 0.24],
      [-w + 0.31, y, z], [w - 0.31, y, z], [w - 0.1, y, z - 0.24], [w, y, z - 0.68], [w, y, 0]];
  }
  let a = ring(rows[0]);
  for (const row of rows.slice(1)) {
    const b = ring(row);
    for (let i = 0; i < 7; i++) {
      let color = row[3];
      if (color === black && i !== 0 && i !== 3 && i !== 6) color = white;
      if (row[0] <= 0.55 && i === 3) color = black;
      panel(color, a[i], a[i + 1], b[i + 1], b[i]);
    }
    a = b;
  }
  for (let i = 0; i < 3; i++) panel(white, a[i], a[i + 1], a[6 - i], a[7 - i]);
  box(t.slate, 0, 0.29, 5.1, 2.26, 0.15, 10.2);
  box(black, 0, 1.83, 0, 2.44, 3.16, 0.06);
  box(t.silver, 0, 3.53, 3.45, 1.82, 0.23, 5.1);
  box(black, 0, 0.48, 10.94, 0.49, 0.32, 0.56);
  for (const s of [-1, 1]) box(t.slate, s * 0.77, 1.05, 10.94, 0.45, 0.25, 0.06);
  if (!level) return bake();

  panel(t.glass, [-0.91, 1.58, 10.886], [0.91, 1.58, 10.886], [0.9, 2.43, 10.597], [-0.9, 2.43, 10.597]);
  panel(t.windows[1], [-0.89, 2.69, 10.507], [0.89, 2.69, 10.507], [0.9, 2.43, 10.597], [-0.9, 2.43, 10.597], true);
  rod(black, [0, 3.18, 10.19], [0, 3.18, 10.28], 0.118, 12);
  for (const s of [-1, 1]) {
    const x = 1.328 * s;
    const side = (color, z0, z1, lo, hi, offset = 0) =>
      box(color, x + s * offset, (lo + hi) / 2, (z0 + z1) / 2, 0.012, hi - lo, z1 - z0);
    for (const [lo, hi] of [[0.06, 0.73], [2.26, 3.58], [3.64, 4.98], [6.52, 7.66], [7.72, 8.85]]) {
      side(t.glass, lo, hi, 1.58, 2.88);
      side(t.windows[2], lo, hi, 2.48, 2.87, 0.005);
    }
    panel(t.glass, [x, 1.59, 8.97], [x, 1.59, 10.09], [x, 2.83, 9.67], [x, 2.83, 8.97], s > 0);
    // Low-floor door pairs cut into the dark ribbon down to the sill.
    for (const z of [1.49, 5.75]) {
      side(black, z - 0.73, z + 0.73, 0.32, 2.98);
      for (const h of [-1, 1]) {
        const c = z + h * 0.355;
        side(white, c - 0.336, c + 0.336, 0.39, 1.03, 0.009);
        side(blue, c - 0.336, c + 0.336, 0.39, 0.55, 0.018);
        side(t.glass, c - 0.286, c + 0.286, 1.1, 2.77, 0.01);
      }
      side(t.silver, z - 0.69, z + 0.69, 0.32, 0.37, 0.023);
    }
    // Two flowing bands, with a crest between doorways.
    const wave = [[2.24, 0.57], [3.22, 0.61], [3.9, 0.72], [4.34, 0.88], [4.61, 0.98], [4.55, 0.76], [4.72, 0.61], [5, 0.57]];
    for (let i = 1; i < wave.length; i++) {
      const [u, h] = wave[i - 1], [v, k] = wave[i];
      panel(blue, [x, 0.53, u], [x, 0.53, v], [x, k, v], [x, h, u], s > 0);
      panel(t.neonHouse, [x, h, u], [x, k, v], [x, k + 0.045, v], [x, h + 0.045, u], s > 0);
    }
    side(t.neonHouse, 6.51, 10.01, 0.58, 0.63);
    if (level === 2) {
      side(t.silver, 8.87, 8.91, 0.55, 3.15);
      side(t.studioPaint[2], 9.32, 9.48, 0.97, 1.02);
      box(t.paint[3], s * 0.88, 1.05, 10.98, 0.09, 0.12, 0.03);
      for (let i = 0; i < 9; i++) box(t.slate, s * 0.92, 3.56, 1.24 + i * 0.17, 0.028, 0.105, 0.09);
    }
  }
  truck(8.28);
  if (level === 2) {
    rod(black, [0.08, 1.56, 10.95], [0.66, 2.22, 10.703], 0.018);
    rod(black, [0.49, 1.89, 10.81], [0.84, 2.55, 10.598], 0.022);
    box(t.slate, 0, 0.49, 11.23, 0.38, 0.22, 0.06);
    box(t.silver, 0, 3.54, 7.98, 1.74, 0.15, 2.03);
    for (const z of [7.49, 8.43]) rod(t.windows[2], [0, 3.61, z], [0, 3.66, z], 0.42, 12);
  }
  return bake();
}

function centre(level) {
  const { box, rod, truck, bake } = casting();
  box(white, 0, 1.89, 0, 2.61, 3.12, 4.48);
  box(blue, 0, 0.44, 0, 2.63, 0.21, 4.48);
  box(black, 0, 2.25, 0, 2.64, 1.56, 4.5);
  box(t.silver, 0, 3.49, 0, 2.18, 0.18, 4.38);
  for (const s of [-1, 1]) {
    box(t.recess, 0, 1.85, s * 2.88, 2.31, 3.05, 1.36);
    if (level) {
      for (const z of [-1.47, 0, 1.47])
        box(t.glass, s * 1.326, 2.22, z, 0.016, 1.3, 1.4);
      for (let i = 0; i < (level === 2 ? 7 : 3); i++)
        box(black, 0, 1.86, s * (2.28 + i * (level === 2 ? 0.13 : 0.39)), 2.49, 3.15, 0.064);
    }
    // Single-arm collector, parallel upper links and a twin contact shoe.
    rod(black, [s * 0.33, 3.65, -0.57], [s * 0.31, 4.61, 0.82], 0.055);
    rod(t.slate, [s * 0.31, 4.61, 0.82], [s * 0.49, 5.71, -0.39], 0.037);
    rod(black, [-0.86, 5.77, -0.39 + s * 0.11], [0.86, 5.77, -0.39 + s * 0.11], 0.027);
    if (level) {
      rod(t.slate, [s * 0.49, 5.71, -0.39], [s * 0.49, 5.77, -0.28], 0.034);
      rod(black, [s * 0.86, 5.77, -0.28], [s * 1.02, 5.58, -0.28], 0.025);
    }
  }
  box(t.slate, 0, 3.64, -0.57, 1.48, 0.16, 0.41);
  if (level) truck(0);
  return bake();
}

export function tideCar(level) {
  const lamps = casting();
  for (const s of [-1, 1]) lamps.box(white, s * 0.72, 1.05, 10.98, 0.165, 0.125, 0.045);
  lamps.rod(white, [0, 3.18, 10.26], [0, 3.18, 10.3], 0.083, 10);
  return { cab: cab(level), centre: centre(level), lamps: lamps.bake() };
}
