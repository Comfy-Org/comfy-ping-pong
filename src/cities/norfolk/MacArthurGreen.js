import { Flat } from './geometry.js';
import { FRONTAGE } from './materials.js';

export const GREEN = 407973532;
export const CIRCLE = 407973521;
const CX = -33.1, CZ = 326.17;
const spokes = new Set([407973523, 407973525, 407973528, 407973530, 1055784497]);

// The mapped loop surrounds the flower bed. Set its colours into the paving
// so a walker cutting straight across the circle still has a level surface.
function roundel({ brick, walks }, paving) {
  const point = (r, a) => [CX + r * Math.cos(a), CZ + r * Math.sin(a)];
  const ring = r => Array.from({ length: 80 }, (_, i) => point(r, i * Math.PI / 40));
  brick.shape(ring(3.4));
  walks.shape(ring(6.25), [ring(2.87).reverse()]);
  paving.shape(ring(6.08), [ring(3.18).reverse()]);
  paving.shape(ring(2.95), [ring(2.81).reverse()]);
  for (let i = 0; i < 16; i++) {
    const a = i * Math.PI / 8;
    const petal = (r, h, w) => [point(r, a), point(h, a - w), point(2.64, a), point(h, a + w)];
    walks.shape(petal(0.48, 1.68, 0.18));
    paving.shape(petal(1.05, 1.85, 0.093));
  }
  walks.disc(CX, CZ, 0.51, 40);
}

// Fillet both sides of each spoke into the circle. In path coordinates
// the centre of the fillet is one radius beyond both pavement edges.
function mouth(flat, [x, z], [u, v], half, radius) {
  const len = Math.hypot(u - x, v - z);
  const dx = (u - x) / len, dz = (v - z) / len;
  const point = (t, d) => [x + dx * t + dz * d, z + dz * t - dx * d];
  const along = (CX - x) * dx + (CZ - z) * dz;
  const across = (CX - x) * dz - (CZ - z) * dx;
  const r = 8.9 - radius;
  for (const side of [-1, 1]) {
    const d = side * (half + r);
    const angle = Math.acos(side * (d - across) / (radius + r));
    const t = along + (radius + r) * Math.sin(angle);
    const arc = Array.from({ length: 13 }, (_, i) => {
      const a = angle * i / 12;
      return point(t - r * Math.sin(a), d - side * r * Math.cos(a));
    });
    flat.shape([[x, z], point(t, 0), ...arc]);
  }
}

export function greenPaths(paths, avenues) {
  const { walks, brick } = avenues, paving = new Flat();
  roundel(avenues, paving);
  for (const { id, pts } of paths) {
    if (!spokes.has(id)) continue;
    const approach = id === 407973523 || id === 407973528 ? pts.slice().reverse() : pts.slice();
    if (id === 1055784497) approach.push([-55, 349.9]);
    if (id === 407973525) approach.push([4.8, 280.4]);
    for (const [flat, half, radius] of [[walks, 1.54, 6.25], [paving, 1.37, 6.08]]) {
      flat.ribbon(approach, half * 2, false);
      mouth(flat, approach[0], approach[1], half, radius);
    }
  }
  // Tie the two branches at the mall doors into one arrival.
  walks.disc(-28.12, 364.83, 2.79, 32);
  paving.disc(-28.12, 364.83, 2.62, 32);
  // Broad paved landing at the end of the short southwest spoke. Leave
  // the Monticello sidewalk continuous across its open side.
  const edge = [[-71.7, 334], [-54, 334], [-51.5, 336.5], [-51.3, 358.6], [-56.4, 364.1], [-71, 364.3]];
  brick.shape(edge);
  const apron = [[-71.7, 335], [-54.6, 335], [-52.5, 337.1], [-52.3, 358.2], [-56.8, 363.1], [-71, 363.3]];
  paving.shape(apron);
  walks.ribbon(apron, 0.42, false);
  return paving;
}

// Rounded returns at Freemason, with brick bordering the mapped sidewalks.
// Keep the crosswalks, service entrances and tracks at grade.
export function greenStreets({ brick, walks }, kerbs, roadway, mass) {
  brick.shape([[-94, 278], [-69.6, 278], [-69.9, 336], [-69.2, 371], [-66, 371],
    [-66, 409], [-95.9, 405], [-96.5, 281]]);
  brick.shape([[-73, 277], [13, 278], [13, 318], [9, 318], [8.3, 288], [-3, 289.4],
    [-2, 284.2], [-67, 284], [-71, 289]]);
  walks.ribbon([[-3.03, 289.28], [8, 288.26], [10.35, 285.25]], 2.4);
  // The outer edges of the two five-metre carriageways taper back
  // towards the tracks as they pass the theatre.
  const { lintel, cornice } = FRONTAGE;
  function curb(line, side) {
    const offset = (d) => line.map(([x, z]) => [x + side * d, z]);
    const strip = (a, b) => [...offset(a), ...offset(b).reverse()];
    kerbs.shape(strip(-0.12, 0.48));
    mass.block(side > 0 ? strip(0.32, 0) : strip(0, 0.32), { top: 0.105, tone: cornice, roof: lintel, edges: false });
    roadway.shape(strip(-0.72, 0));
  }
  curb([[-73.7, 284.3], [-75.38, 329.38], [-75.13, 369.4]], 1);
  curb([[-93.98, 280.65], [-92.01, 333.44], [-91.81, 349.7]], -1);
  curb([[-91.72, 357.8], [-91.17, 403.4]], -1);
  const bend = (x, z, r, side) => Array.from({ length: 13 }, (_, i) => {
    const a = Math.PI * i / 24;
    return [x - side * r * Math.cos(a), z - r * Math.sin(a)];
  });
  for (const [x, z, r, side] of [[-68.35, 281.9, 5.35, 1], [-98, 280.9, 4, -1]]) {
    const corner = [x - side * (r + 0.4), z - r - 0.4];
    kerbs.shape([corner, ...bend(x, z, r - 0.36, side)]);
    roadway.shape([corner, ...bend(x, z, r, side)]);
  }
  // Continuous granite edge on the long north boundary of the lawn.
  const lip = [[-65.2, 276.46], [-10.05, 276.34], [-5.98, 276.5], [-2.82, 276.81]];
  mass.block([...lip, ...lip.map(([x, z]) => [x, z + 0.29]).reverse()],
    { top: 0.105, tone: cornice, roof: lintel, edges: false });
}
