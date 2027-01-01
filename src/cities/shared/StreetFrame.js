/** Measure metres along an edge and out from it, for both the map and the scene. */
export function edgeFrame(a, b) {
  const dx = b[0] - a[0], dz = b[1] - a[1], length = Math.hypot(dx, dz);
  const point = (t, out = 0) => [a[0] + (t * dx + out * dz) / length, a[1] + (t * dz - out * dx) / length];
  return { point, length, nx: dz / length };
}

// Turn the first few metres of an exposed side wall back into a
// display bay. Stop at party walls, deep lots and the end junctions.
export function* cornerReturns(ring, { distance, accepts, blocked, depth = 7.5, minSpan = 2.4 }) {
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length];
    const side = edgeFrame(a, b);
    if (side.length < minSpan) continue;
    const reverse = distance(a) > distance(b);
    const start = reverse ? b : a;
    if (!accepts(start, side)) continue;
    const at = (t, offset) => side.point(reverse ? side.length - t : t, offset);
    const limit = Math.min(side.length, depth);
    let span = 0;
    for (let t = .4; t < limit; t += .6) {
      if (blocked(at(t, .6))) break;
      span = Math.min(limit, t + .3);
    }
    if (span < minSpan) continue;
    yield reverse ? edgeFrame(at(span), b) : edgeFrame(a, at(span));
  }
}

export function streetFrame(BEARING) {
  const COS = Math.cos(BEARING);
  const SIN = Math.sin(BEARING);

  /** Metres [east, north] of the data's origin → the scene's [x, z]. */
  const toGame = ([e, n]) => [e * COS - n * SIN, -(e * SIN + n * COS)];

  /** A compass bearing (degrees, clockwise from north) and a height above the horizon (degrees) → the direction that way, as the scene has it: [x, y, z]. */
  function toward(bearing, elevation = 0) {
    const a = (bearing * Math.PI) / 180;
    const up = (elevation * Math.PI) / 180;
    const [x, z] = toGame([Math.sin(a) * Math.cos(up), Math.cos(a) * Math.cos(up)]);
    return [x, Math.sin(up), z];
  }

  return { toGame, toward };
}

/** Nearest point on a finite centre line, in metres. */
export function nearestOnPath(pts, x, z) {
  let distance = Infinity, px, pz;
  for (let i = 1; i < pts.length; i++) {
    const [a, b] = pts[i - 1], dx = pts[i][0] - a, dz = pts[i][1] - b;
    const t = Math.min(1, Math.max(0, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz || 1)));
    const u = a + dx * t, v = b + dz * t;
    const d = (x - u) ** 2 + (z - v) ** 2;
    if (d < distance) {
      distance = d;
      px = u;
      pz = v;
    }
  }
  return { x: px, z: pz, distance: Math.sqrt(distance) };
}

/** Equally spaced frames along a polyline. Each point() measures from
 * the station along the current segment, with a signed lateral offset. */
export function* stations(pts, spacing, start = spacing / 2) {
  if (!(spacing > 0) || start < 0) throw new RangeError('Invalid station spacing');
  let t = start;
  for (let i = 1; i < pts.length; i++) {
    const edge = edgeFrame(pts[i - 1], pts[i]);
    for (; t < edge.length; t += spacing) {
      const at = t;
      yield (u = 0, out = 0) => edge.point(at + u, out);
    }
    t -= edge.length;
  }
}

/** A crossing measured along the first path, preserving its tangent. */
export function crossingFrame(path, other) {
  for (let i = 1; i < path.length; i++) {
    const [x, z] = path[i - 1], dx = path[i][0] - x, dz = path[i][1] - z;
    for (let j = 1; j < other.length; j++) {
      const [u, v] = other[j - 1], du = other[j][0] - u, dv = other[j][1] - v;
      const det = dx * dv - dz * du;
      if (!det) continue;
      const t = ((u - x) * dv - (v - z) * du) / det;
      const s = ((u - x) * dz - (v - z) * dx) / det;
      if (s < 0 || s > 1 || t < 0 || t > 1) continue;
      const edge = edgeFrame(path[i - 1], path[i]);
      return (along, out) => edge.point(t * edge.length + along, out);
    }
  }
}
