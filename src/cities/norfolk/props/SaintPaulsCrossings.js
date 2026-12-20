import { FRONTAGE } from '../materials.js';
import { STREET } from '../landmarks/Podium.js';

// Stations in metres from the first mapped node, measured along each
// crossing. Kerbs in order, including both edges of the median
// on divided approaches. The narrow divider south of Wood has no waiting area.
export const saintPaulsCuts = new Map([
  [1018874680, [3.69, 14.55, 19.15, 33.37]], // Bute
  [1018874681, [11.5, 19.15]],
  [1324742399, [3.85, 14.91, 20.4, 31.27]], // Hall to Wood
  [1324742398, [5.52, 16.41, 18.5, 32.97]],
  [1324742400, [4.92, 13.51]], // Wood
  [1478676483, [4.8, 21.05]], // Charlotte
  [1477357009, [3, 13.84, 20.28, 31.13]], // Freemason
  [1477357008, [3.38, 14.24, 19.48, 33.03]],
  [1477357006, [7.43, 15.05]],
]);

export function saintPaulsCrossings(paths, { walks, bars }, roadway, mass, shadows) {
  const plates = [], drains = [];
  for (const { id, pts, width } of paths) {
    const cuts = saintPaulsCuts.get(id);
    if (!cuts) continue;
    const start = cuts[0], end = cuts.at(-1);
    const [x, z] = pts[0], [u, v] = pts.at(-1);
    const length = Math.hypot(u - x, v - z);
    const dx = (u - x) / length, dz = (v - z) / length;
    const turn = Math.atan2(dx, dz);
    const at = (t, side = 0) => [x + dx * t - dz * side, z + dz * t + dx * side];
    const span = (a, b, side) => [at(a, side), at(b, side)];

    // One cadence from kerb to kerb, independent of the intermediate
    // lane-centre nodes. Leave a clear joint before each landing.
    function ladder(a, b) {
      bars.stripes(span(a + 0.24, b - 0.24), width, 0.54, 0.64);
      for (const s of [-1, 1]) {
        bars.ribbon(span(a + 0.18, b - 0.18, s * (width / 2 - 0.065)), 0.13, false);
      }
    }
    function landing(t, sign, refuge = false) {
      plates.push([...at(t - sign * 0.44), turn]);
      if (refuge) return;
      // Chamfered ends of the dropped kerb flank the two-metre
      // detectable strip. The walk between them remains at grade.
      for (const s of [-1, 1]) {
        const rim = (inset) => {
          const a = t - sign * (0.82 - inset), b = t - sign * (0.06 + inset);
          const inner = s * (1.06 + inset), outer = s * (1.59 - inset);
          const ring = [at(a, inner), at(b, inner), at(b, outer), at(a, outer)];
          return s === sign ? ring : ring.reverse();
        };
        mass.loft(rim(0), rim(0.035), 0, 0.048, FRONTAGE.lintel, { cap: true });
        const [px, pz] = at(t - sign * 0.44, s * 1.325);
        shadows.pad(px, STREET, pz, 0.53, 0.76, turn, 0.12, 0.46);
      }
    }
    walks.ribbon(span(0, start), width, false);
    walks.ribbon(span(end, length), width, false);
    landing(start, 1);
    landing(end, -1);
    if (cuts.length === 2) {
      ladder(start, end);
      continue;
    }
    const [, near, far] = cuts;
    if (far - near >= 3) {
      ladder(start, near);
      walks.ribbon(span(near, far), width, false);
      landing(near, -1, true);
      landing(far, 1, true);
      ladder(far, end);
    } else {
      roadway.ribbon(span(near - 1, far + 1), width + 0.54, false);
      ladder(start, end);
    }

    // Inlets and setback stop bars only on the approaching lanes.
    // The south Freemason crossing was surveyed in reverse.
    const south = id === 1324742398;
    const side = south ? 1 : -1;
    const a = south ? far : start, b = south ? end : near;
    bars.ribbon(span(a + 0.55, b - 0.55, side * 3.35), 0.38, false);
    drains.push([...at(south ? end - 0.42 : start + 0.42, side * 2.38), turn]);
  }
  return { plates, drains };
}
