import { Color, CylinderGeometry, Quaternion, Vector3 } from 'three';

// Horizontal and raking round stock, in the same vertex-colour batch
// as the upright steelwork. The two ends are plan points with elevations
// measured from the waterline. Only the circular sections need a mesh.
const up = new Vector3(0, 1, 0);
export function tube(mass, [x, z], y, [u, v], h, radius, tone, end = radius, sides = 8) {
  const axis = new Vector3(u - x, h - y, v - z);
  const section = new CylinderGeometry(end, radius, axis.length(), sides);
  section.applyQuaternion(new Quaternion().setFromUnitVectors(up, axis.normalize()));
  section.translate((x + u) / 2, (y + h) / 2, (z + v) / 2);
  const { position: p, normal: n } = section.attributes, color = new Color(tone);
  for (const i of section.index.array) {
    mass._corner(p.getX(i), p.getY(i), p.getZ(i), n.getX(i), n.getY(i), n.getZ(i), color);
  }
}
