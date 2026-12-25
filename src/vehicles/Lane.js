// Horizontal metres. Open roads recycle at their ends, never along an
// imaginary closing chord. Closed roads include the last-to-first segment.
export class Lane {
  constructor({ points, closed = true, y = 0, stops = [] }) {
    this.closed = closed;
    // A level street needs only a constant. A sloping lane can supply
    // its own grade without importing a city's terrain or collision map.
    this.heightAt = typeof y === 'function' ? y : () => y;
    this.length = 0;
    this.segments = [];
    if (points.length < (closed ? 3 : 2)) throw new Error('Too few lane points');
    for (let i = 0; i < points.length - (closed ? 0 : 1); i++) {
      const [x, z] = points[i], [a, b] = points[(i + 1) % points.length];
      const len = Math.hypot(a - x, b - z);
      if (!Number.isFinite(len) || len < .001) throw new Error('Invalid lane segment');
      this.segments.push({ x, z, dx: (a-x)/len, dz: (b-z)/len, len, start: this.length });
      this.length += len;
    }
    this.stops = stops.map(({ index, signal, setback = 0 }) => ({
      s: this.wrap(this.segments[index].start - setback), signal,
    }));
  }

  wrap(s) {
    return ((s % this.length) + this.length) % this.length;
  }

  at(s, out) {
    s = this.closed ? this.wrap(s) : Math.max(0, Math.min(this.length, s));
    let lo = 0, hi = this.segments.length;
    while (lo + 1 < hi) {
      const mid = (lo + hi) >> 1;
      if (this.segments[mid].start <= s) lo = mid;
      else hi = mid;
    }
    const seg = this.segments[lo];
    out.x = seg.x + (s - seg.start) * seg.dx;
    out.z = seg.z + (s - seg.start) * seg.dz;
    out.y = this.heightAt(out.x, out.z);
    return out;
  }

  // Only project onto the finite segment. On a bend the nearest point
  // can be shared by two segments. Keep a single stop per pedestrian.
  project(point, radius) {
    let best = radius * radius, station = null;
    for (const seg of this.segments) {
      const x = point.x - seg.x, z = point.z - seg.z;
      const t = Math.max(0, Math.min(seg.len, x * seg.dx + z * seg.dz));
      const d2 = (x - t * seg.dx) ** 2 + (z - t * seg.dz) ** 2;
      if (d2 <= best) {
        best = d2;
        station = seg.start + t;
      }
    }
    return station;
  }
}
