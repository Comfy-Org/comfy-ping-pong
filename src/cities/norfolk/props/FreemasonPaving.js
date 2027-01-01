import { AvenueSlabs } from './BrambletonWalk.js';
import { CORE } from '../frame.js';
import { edgeFrame } from '../landmarks/Frontage.js';

// The channels and the border of each brick table are cut into the
// setts, so they have to be painted after the carriageway. Use the same
// stone atlas and recessed joints as the adjoining sidewalk flags.
export function freemasonPaving() {
  const trim = new AvenueSlabs([]), drains = [], plates = [];

  // Four corners in plan, including the trapezoids around the turns.
  // Inset each corner along both edges to leave a constant-width joint.
  function flag([a, b, c, d], shade) {
    const turn = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    const ring = turn < 0 ? [d, c, b, a] : [a, b, c, d];
    const face = (cut, y, tone) => ring.map(([x, z], i) => {
      let u = x, v = z;
      for (const j of [1, 3]) {
        const [p, q] = ring[(i + j) % 4];
        const scale = cut / Math.hypot(p - x, q - z);
        u += (p - x) * scale;
        v += (q - z) * scale;
      }
      return [u, y, v, i === 0 || i === 3 ? 0.05 : 0.95, i < 2 ? 0.31 : 0.59, tone];
    });
    trim.bevel(face(0, -0.006, 0.19), face(0.014, 0, shade));
  }

  // A flush row of long keys across a change of paving.
  function sill(a, b) {
    const { point, length } = edgeFrame(a, b);
    const n = Math.round(length / 0.86);
    for (let i = 0; i < n; i++) {
      const l = i * length / n, r = (i + 1) * length / n;
      flag([point(l), point(r), point(r, 0.32), point(l, 0.32)], 0.66 + (i % 3) * 0.065);
    }
  }

  // Follow the actual mitres, with a long channel against the curb
  // and shorter, darker granite blocks against the cobbled street.
  // A catch basin replaces a full stone, clear of the lowered ends.
  function gutter({ stations }, { frameInlets = false, fitEnds = false } = {}) {
    for (let i = 1; i < stations.length; i++) {
      const a = stations[i - 1], b = stations[i];
      const [x, z] = a(0), [u, v] = b(0);
      const length = Math.hypot(u - x, v - z);
      const count = Math.max(1, Math.round(length / 1.55));
      const blocks = Math.max(1, Math.round(length / count / 0.39));
      const at = (j, offset) => {
        const [x, z] = a(-offset), [u, v] = b(-offset);
        return [x + (u - x) * j / count, z + (v - z) * j / count];
      };
      for (let j = 0; j < count; j++) {
        // Keep the clearance for inlet frames. At the edge of the
        // Mews a whole stone can still fit beyond the last inlet.
        const inlet = count >= 8 && (j === 2 || (count >= 22 && j === count - 3));
        if (Math.hypot(...at(j + 0.5, 0)) > 618) {
          if (!fitEnds || inlet) continue;
          const outside = k => Math.hypot(...at(k, 0)) >= 620 || Math.hypot(...at(k, 0.42)) >= 620;
          if (outside(j) || outside(j + 1)) continue;
        }
        if (inlet) {
          drains.push([...at(j + 0.5, 0.36), Math.atan2(z - v, u - x)]);
          // Squared end stones return around the iron frame where
          // the channel opens out onto the asphalt past the Mews.
          if (frameInlets) {
            for (const side of [-1, 1]) {
              const outer = j + 0.5 + side * 0.5;
              const inner = j + 0.5 + side * 0.58 * count / length;
              flag([at(outer, 0), at(inner, 0), at(inner, 0.7), at(outer, 0.42)], 0.64);
            }
          }
        } else if (Math.max(x, u) >= CORE.minX) {
          // Retain the continuous single course on the Duke approach.
          flag([at(j, 0), at(j + 1, 0), at(j + 1, 0.42), at(j, 0.42)], 0.55 + 0.07 * Math.sin(j * 7 + x));
        } else {
          const tone = 0.59 + 0.07 * Math.sin(j * 7 + x);
          flag([at(j, 0), at(j + 1, 0), at(j + 1, 0.24), at(j, 0.24)], tone);
          for (let k = 0; k < blocks; k++) {
            const l = j + k / blocks, r = j + (k + 1) / blocks;
            flag([at(l, 0.24), at(r, 0.24), at(r, 0.42), at(l, 0.42)],
              0.48 + 0.094 * Math.sin(3 * l + z));
          }
        }
      }
    }
  }

  // A swept gutter at a lane mouth. Cut both stone courses on the
  // same normals, shortening the channel blocks on the inside radius.
  function returnGutter(a, tip, b) {
    const chord = edgeFrame(a, b);
    const side = Math.sign((tip[0] - a[0]) * (b[1] - a[1]) - (tip[1] - a[1]) * (b[0] - a[0]));
    const count = Math.max(4, Math.round(chord.length / 0.34));
    const sections = Array.from({ length: count + 1 }, (_, i) => {
      const t = i / count;
      const p = a.map((v, k) => v + t * (tip[k] - v));
      const q = tip.map((v, k) => v + t * (b[k] - v));
      const tangent = edgeFrame(p, q);
      return d => tangent.point(t * tangent.length, side * d);
    });
    for (let i = 0; i < count; i++) {
      const l = sections[i], r = sections[i + 1];
      flag([l(0), r(0), r(0.24), l(0.24)], i % 2 ? 0.66 : 0.72);
      flag([l(0.24), r(0.24), r(0.42), l(0.42)], i % 2 ? 0.48 : 0.55);
    }
    return sections.map(at => at(0));
  }

  // The four arms meet just off square. Use both street axes for
  // the quarter fans, with the outer keys tucked inside the white bars.
  function corner(origin, along, across, run = 5.02, rise = 5.02, radius = 1.27) {
    const f = edgeFrame(origin, along), y = edgeFrame(origin, across);
    const key = (i, r) => {
      const angle = i * Math.PI / 12;
      const [x, z] = f.point(run - r * Math.cos(angle));
      const [u, v] = y.point(rise - r * Math.sin(angle));
      return [x + u - origin[0], z + v - origin[1]];
    };
    const arc = Array.from({ length: 7 }, (_, i) => key(i, radius));
    for (let i = 0; i < 6; i++) {
      flag([arc[i], arc[i + 1], key(i + 1, radius + 0.42), key(i, radius + 0.42)], i % 2 ? 0.71 : 0.62);
    }
    return arc;
  }

  // Rows of end-on brick behind the painted bars. Set the paired
  // warning panels back from the gutter, beyond the ends of the table.
  function crossing(point, distance, span, width, sides, setback = 0.52) {
    // On the four wide tables at Freemason and Yarmouth, carry the
    // two granite channels across the brickwork to the dropped curbs.
    // The staggered field stops at their inner edges, inside the paint.
    if (width >= 2.5) {
      const curb = span / 2 - 0.31, inner = curb - 0.32;
      const half = width / 2 - 0.16;
      trim.brickCrossing({
        at: (t, d) => point(distance - d, t - inner),
        length: inner * 2, half: half + 0.19,
      });
      for (const side of [-1, 1]) {
        const at = (j, d) => point(distance + (j / 2 - 1) * half, side * d);
        for (let j = 0; j < 4; j++) {
          flag([at(j, inner), at(j + 1, inner), at(j + 1, curb), at(j, curb)], j % 2 ? 0.58 : 0.64);
        }
      }
    } else {
      for (const side of [-1, 1]) {
        const station = distance + side * (width / 2 - 0.16);
        trim.curbBorder({ width: 0, stations: [-1, 1].map(end =>
          d => point(station - side * d, end * span / 2)) });
      }
    }
    const [x, z] = point(0), [u, v] = point(1);
    for (const side of sides) {
      plates.push([...point(distance + 0.4, side * (span / 2 + setback)), Math.atan2(z - v, u - x)]);
    }
  }
  return { trim, drains, plates, gutter, returnGutter, corner, crossing, sill };
}
