import { CatmullRomCurve3, Vector3 } from 'three';

// Sample each span separately so stop bars remain exact stations.
export function carriageway(nodes, fleet, { y = 0, steps = 6, kerb = 'right' } = {}) {
  const curve = new CatmullRomCurve3(nodes.map(([x, z]) => new Vector3(x, 0, z)));
  const points = curve.getPoints(steps * (nodes.length - 1)).map(p => [p.x, p.z]);
  const stops = nodes.flatMap(([, , signal], i) => signal ? [{ index: i * steps, signal }] : []);
  return { points, stops, y, closed: false, kerb, fleet };
}
