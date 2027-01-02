import { Color, IcosahedronGeometry, Vector3 } from 'three';
import { FRONTAGE, leafTints } from '../materials.js';

const petal = new Color(FRONTAGE.studioPaint[3]);
const blush = petal.clone().lerp(new Color(FRONTAGE.lintel), 0.18);
const throat = new Color(FRONTAGE.stationBrick);
const bud = petal.clone().lerp(new Color(FRONTAGE.paint[3]), 0.48);

// Two fans share a five-lobed rim. Tip the cup out towards the
// edge of the shrub so the flowers also read from the brick walk.
function bloom(mass, x, y, z, angle, tilt, size) {
  const c = Math.cos(angle), s = Math.sin(angle);
  const axis = new Vector3(c * Math.sin(tilt), Math.cos(tilt), s * Math.sin(tilt));
  const origin = new Vector3(x, y, z);
  const base = origin.clone().addScaledVector(axis, -size);
  const rim = Array.from({ length: 15 }, (_, i) => {
    const a = angle + i * 2 * Math.PI / 15, r = size * (i % 3 ? 1 : 0.71);
    const u = r * Math.cos(a), v = r * Math.sin(a);
    return new Vector3(x + c * u * axis.y - s * v, y - u * Math.sin(tilt), z + s * u * axis.y + c * v)
      .addScaledVector(axis, r * 0.42);
  });
  const normal = new Vector3(), edge = new Vector3();
  const fan = (a, b, d, centre, lip) => {
    normal.subVectors(b, a).cross(edge.subVectors(d, a)).normalize();
    for (const p of [a, b, d]) mass._corner(p.x, p.y, p.z, normal.x, normal.y, normal.z, p === a ? centre : lip);
  };
  for (let i = 0; i < rim.length; i++) {
    const a = rim[i], b = rim[(i + 1) % rim.length];
    fan(base, a, b, throat, bud);
    fan(origin, b, a, throat, i % 3 === 1 ? blush : petal);
  }
}

export function azaleas(mass, x, z, centre, h, seed) {
  for (let i = 0; i < 6; i++) {
    const a = seed + i * 2.4, r = 0.13 + 0.056 * i;
    const y = centre + h * Math.sqrt(1 - (r / 0.56) ** 2);
    for (const side of [-1, 1]) {
      const b = a + side * 0.059 / r;
      bloom(mass, x + r * Math.cos(b), y + 0.012, z + r * Math.sin(b),
        b, r * 2.25, side > 0 ? 0.077 : 0.057);
    }
  }
}

// A smaller, uneven crown in each portico bowl. Sink the outer
// branches into the soil, then tilt the flowers towards the steps.
// Keep these in the portico batch so the pots and plants load together.
export function porticoAzaleas(mass, [x, z], soil, seed) {
  const greens = leafTints.map(tone => new Color(tone));
  const crown = new IcosahedronGeometry(1, 1);
  const { position, normal } = crown.attributes;
  const tint = new Color();
  const shoots = greens.map(g => g.clone().lerp(new Color(FRONTAGE.theatreBlock), .19));
  for (let i = 0; i < 7; i++) {
    const a = seed + i * Math.PI / 3 + .055 * Math.sin(seed + i * 4);
    const spread = i ? .206 + .014 * Math.sin(3 * a) : 0;
    const cx = x + spread * Math.cos(a), cz = z + spread * Math.sin(a);
    const r = i ? .152 : .19, h = i ? .157 + .037 * Math.sin(4 * a) : .211;
    const y = soil + (i ? .108 : .165) + .026 * Math.cos(5 * a);
    for (let j = 0; j < position.count; j++) {
      const v = position.getY(j);
      const light = .85 + .36 * v + .17 * Math.sin(11 * position.getX(j) + 16 * position.getZ(j) + a);
      tint.copy(greens[4]).lerp(greens[i % 4], (1 + v) / 2).multiplyScalar(light);
      mass._corner(cx + r * position.getX(j), y + h * v, cz + r * position.getZ(j),
        normal.getX(j), normal.getY(j), normal.getZ(j), tint);
    }
    // Fold a skirt of paired leaves over the shoulder of each cluster.
    // The outside tips reach over the soil but stay inside the stone lip.
    for (let j = 0; j < 15; j++) {
      const angle = a + j * 2.4, c = Math.cos(angle), s = Math.sin(angle);
      const tilt = .38 + (j % 5) * .26, u = Math.sin(tilt), v = Math.cos(tilt);
      const leaf = (reach, rise, across) => new Vector3(cx + c * r * reach - s * across,
        y + h * rise, cz + s * r * reach + c * across);
      const root = leaf(.82 * u, .82 * v, 0);
      const fold = leaf(1.14 * u, 1.14 * v, 0);
      const tip = leaf(1.25 * u + .23 * v, 1.25 * v - .23 * u, 0);
      const green = greens[(i + j) % 4], fresh = shoots[(i + j) % 3];
      for (const side of [-1, 1]) {
        const edge = leaf(u + .09 * v, v - .09 * u, side * .029);
        for (const end of [root, tip]) {
          const normal = edge.clone().sub(fold).cross(end.clone().sub(fold)).normalize();
          const vertex = (p, color) => mass._corner(p.x, p.y, p.z, normal.x, normal.y, normal.z, color);
          vertex(fold, fresh); vertex(edge, green); vertex(end, green);
          normal.negate();
          vertex(fold, fresh); vertex(end, green); vertex(edge, green);
        }
      }
    }
    // Group the cupped blossoms in threes, nesting their narrow
    // throats in the same ellipsoid that carries the leaf colour.
    for (let j = -1; j <= 1; j++) {
      const angle = a + j * (i ? .91 : 2.1) + .23 * Math.sin(6 * i + j + seed);
      const tilt = i ? 1.09 - .42 * Math.abs(j) + .14 * Math.cos(i * 7 + j) : .44;
      const d = (r + .014) * Math.sin(tilt);
      bloom(mass, cx + d * Math.cos(angle), y + (h + .014) * Math.cos(tilt), cz + d * Math.sin(angle),
        angle, tilt, j ? .041 : .054);
    }
  }
  crown.dispose();
}
