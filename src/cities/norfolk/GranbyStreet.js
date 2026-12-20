import { FRONTAGE } from './materials.js';

// The two campus courts meet at the diagonal crossing. Carry the brick
// past the tree wells, with stone bands turning towards each entrance.
function campusWalk({ brick, walks, grass }) {
  brick.shape([[-224, 388], [-173, 387.8], [-171.6, 424], [-225, 424.1]]);
  brick.shape([[-164.2, 390.7], [-148, 390.7], [-148, 395.4], [-125.3, 394.4], [-117, 396],
    [-111, 399.6], [-105.8, 405], [-95, 405], [-95, 410.8], [-164.2, 410.9]]);
  // Follow the curved glass with two concentric arcs, flush with the court.
  const arc = r => Array.from({ length: 25 }, (_, i) => {
    const a = i * 0.91 / 24;
    return [-125.7 + r * Math.sin(a), 420.6 - r * Math.cos(a)];
  });
  for (const r of [22.28, 23.04]) {
    walks.ribbon([[-158.9, 420.6 - r], ...arc(r)], 0.32, false);
  }
  walks.ribbon([[-136.9, 395.1], [-136.9, 402.1]], 3.52, false);
  walks.ribbon([[-184, 394], [-184, 404.5], [-201, 410]], 2.6);
  walks.ribbon([[-210, 388], [-210, 394.6]], 3.22, false);
  grass.shape([[-215.1, 396.1], [-189.4, 396], [-189.1, 403.1], [-213.1, 410.4]]);
  grass.shape([[-183.5, 416.2], [-177.4, 414.4], [-177.6, 420.9], [-196.2, 420.7]]);
}

export function granbyStreet(roads, avenues, kerbs, asphalt, mass) {
  campusWalk(avenues);
  // Granite edges run parallel to the mapped lanes. Stop short of the
  // marked crossings, the loading drives and the lane beside the James.
  function edge(a, b, side) {
    const dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz);
    const offset = ([x, z], d) => [x + dz * d / len, z - dx * d / len];
    const strip = (l, r) => [offset(a, r), offset(b, r), offset(b, l), offset(a, l)];
    const d = 3.75 * side;
    kerbs.shape(strip(d - 0.41, d + 0.41));
    mass.block(strip(d + Math.min(0, side * 0.31), d + Math.max(0, side * 0.31)),
      { top: 0.108, tone: FRONTAGE.cornice, roof: FRONTAGE.lintel, edges: false });
  }
  const granby = roads.find(r => r.id === 1217201552);
  for (const side of [-1, 1]) {
    const runs = side < 0 ? [[208, 262], [284, 311.9], [320.6, 409.1]] : [[232, 262], [284, 403.4]];
    for (const [start, end] of runs) {
      for (let i = 1; i < granby.pts.length; i++) {
        const [x, z] = granby.pts[i], [u, v] = granby.pts[i - 1];
        const a = Math.max(start, z), b = Math.min(end, v);
        if (a >= b) continue;
        const at = t => [x + (t - z) * (u - x) / (v - z), t];
        edge(at(a), at(b), side);
      }
    }
  }
  // East and West Freemason are different widths. Each turn meets the
  // corresponding tangent outside the lane, below the crossing paint.
  for (const side of [-1, 1]) {
    const x = -168.4 + side * 3.75, half = side < 0 ? 3.5 : 3.75;
    for (const dir of [-1, 1]) {
      const z = 273.9 + dir * half, radius = 4.76;
      const corner = [x - side * 0.4, z - dir * 0.4];
      const arc = r => Array.from({ length: 13 }, (_, i) => {
        const a = i * Math.PI / 24;
        return [x + side * (radius - r * Math.cos(a)), z + dir * (radius - r * Math.sin(a))];
      });
      kerbs.shape([corner, ...arc(radius - 0.46)]);
      asphalt.shape([corner, ...arc(radius)]);
    }
  }
  for (const side of [-1, 1]) edge([-154.1, 273.92], [-112.34, 274.16], side);
  const { brick, walks } = avenues;
  brick.shape([[-220, 264], [-95, 265.9], [-95, 281.2], [-220, 281.1]]);
  walks.ribbon([[-145.2, 266.2], [-145.2, 270.2]], 4.2, false);
  brick.shape([[-164.9, 230], [-141.1, 230], [-138.2, 233.6], [-138.2, 236.3], [-164.9, 236.3]]);
}
