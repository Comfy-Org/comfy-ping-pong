import { edgeFrame } from './landmarks/Frontage.js';
import { curb, sidewalkCurb } from './PlazaApproach.js';
import { FRONTAGE } from './materials.js';
import { medianIsland } from './Median.js';

// The two Olney legs converge on a single two-way road. Painting both
// centre lines to their common node puts an X across the southbound lane.
export const olneyFork = new Set([619538116, 1074513921]);

// The two-way avenue gains a centre pocket and two outside lanes
// before Brambleton. Use the same section for paint, asphalt and curbs.
export const starkeRoad = 1215394621;
const flareStart = -183.4, flareEnd = -162.316;
export function approachWidth(z) {
  const t = Math.min(1, Math.max(0, (z - flareStart) / (flareEnd - flareStart)));
  const ease = t * t * (3 - 2 * t);
  return { halfWidth: 4.75 + 4.025 * ease, turn: 1.755 * ease };
}

function starkeApproach(roads, { grass, walks, brick, borders }, kerbs, road, mass) {
  const { pts } = roads.find(r => r.id === starkeRoad);
  const z = pts[2][1]; // Starke Street
  const bank = (station, side, offset = 0) => {
    const i = pts.findIndex((p, index) => index > 0 && p[1] >= station);
    const [a, b] = pts[i - 1], [c, d] = pts[i];
    const m = (c - a) / (d - b);
    const dist = side * (approachWidth(station).halfWidth + offset) / Math.hypot(1, m);
    return [a + m * (station - b) + dist, station - dist * m];
  };
  const run = (a, b) => {
    // One strip per straight reach. Sample more closely on the flare.
    const stations = pts.map(p => p[1]);
    for (let t = flareStart; t < flareEnd; t += 1.25) stations.push(t);
    return [a, ...stations.filter(t => t > a && t < b).sort((l, r) => l - r), b];
  };
  const stations = run(pts[0][1], pts.at(-1)[1]);
  for (const [layer, lip] of [[kerbs, 0.33], [road, 0]]) {
    layer.shape([...stations.map(t => bank(t, -1, lip)), ...stations.map(t => bank(t, 1, lip)).reverse()]);
  }
  // The two banks share the road sections all the way down the
  // flare. Carry a clay soldier course behind each stone, turning it
  // into Starke on the west. The hotel side has no junction here.
  const edge = (sections, start = true, end = true) => {
    sidewalkCurb(mass, sections, 0.3, start, end);
    borders.push({ stations: sections, width: 0.3 });
  };
  const radius = 3.32, tangent = 3.75 + radius;
  const stretch = (side, a, b, start, end) =>
    edge(run(a, b).map(t => d => bank(t, side, d)), start, end);
  stretch(-1, -265.7, -247.9);
  stretch(-1, -243.44, z - tangent, true, false);
  stretch(-1, z + tangent, -162.7, false, true);
  stretch(1, -267, -248.62);
  stretch(1, -244.17, -170);

  for (const dir of [-1, 1]) {
    // Fillet between the two curb tangents. Blend the normal of
    // the sloping avenue into the straight Starke gutter.
    const t = z + dir * tangent;
    const [x0] = bank(t, -1);
    const arc = Array.from({ length: 13 }, (_, j) => {
      const angle = j * Math.PI / 24;
      return d => {
        const [x1, z1] = bank(t, -1, d);
        return [x0 - radius + (radius + x1 - x0) * Math.cos(angle),
          z1 + (z + dir * (3.75 + d) - z1) * Math.sin(angle)];
      };
    });
    const corner = [x0 + 0.5, z + dir * 3.35];
    kerbs.shape([corner, ...arc.map(at => at(0.39))]);
    road.shape([corner, ...arc.map(at => at(0))]);
    // Break the stone at the two ends of the north-south ladder.
    const lip = x => d => [x, z + 0.06 + dir * (3.75 + d)];
    edge([...arc, lip(-113.83)], false);
    // Continue west around the bend, stopping on the near side of
    // the service lane. The north curb carries on past the office.
    const returnEdge = [lip(-117.85), lip(-133.8), d => [-144.42, -213.05 + dir * (3.8 + d)]];
    if (dir < 0) returnEdge.push(d => [-159.8, -209.01 - (3.88 + d)]);
    edge(returnEdge);
  }

  // Round the lawns back from the four crossing heads. The narrow
  // ends open onto brick shoulders, leaving the whole ramp level.
  for (const [side, a, b, start, end] of [
    [-1, -265.7, -247.9, -117.42, -115.88], [-1, -243.44, -222, -115.55, -114.44],
    [-1, -206.6, -162.7, -114.54, -113.39], [1, -267, -248.62, -95.5, -95.06],
    [1, -244.17, -170, -95.04, -93.45],
  ]) {
    const verge = run(a, b).map(t => bank(t, side, 0.17));
    const bend = (x, t, sign) => {
      const [u, v] = bank(t, side, 0.17);
      const r = Math.min(1.56, Math.abs(x - u) * 0.43);
      return Array.from({ length: 9 }, (_, i) => {
        const angle = i * Math.PI / 16;
        return [x - side * r * (1 - Math.sin(angle)), v + sign * r * (1 - Math.cos(angle))];
      });
    };
    brick.shape([...verge, [end, b + 0.96], [start, a - 0.96]]);
    grass.shape([...verge, ...bend(end, b, -1), ...bend(start, a, 1).reverse()]);
  }
  // Pave the full forecourt, including the two wide Starke corners.
  brick.shape([[-122, -262.36], [-116.8, -262.18], [-113.6, -218], [-133.8, -218],
    [-145, -216.79], [-154.96, -214.32], [-155.67, -221.3], [-118.6, -224]]);
  brick.shape([[-139.6, -210.13], [-112, -210.7], [-114.09, -199.51], [-139.6, -199.51]]);
  walks.shape([[-119.95, -246.25], [-116.46, -246.58], [-115.96, -239.61], [-119.55, -239.29]]);
}

// Widen the last straight of the service lane into a turning court.
// The pavement, stone kerb and brick border share the same tangents.
function serviceCourt(roads, { brick, grass, walks, borders, landings }, kerbs, road, mass) {
  const lane = roads.find(r => r.id === 946203301);
  const { point, length } = edgeFrame(...lane.pts.slice(-2));
  const at = (t, d) => point(length + t, d);
  const half = lane.width / 2, radius = 2.3, wide = 4.57;
  const bank = side => {
    const straight = t => d => at(t, side * (wide + d));
    const flare = Array.from({ length: 11 }, (_, i) => {
      const u = i / 10;
      const width = half + (wide - half) * u * u * (3 - 2 * u);
      return d => at(-11 + 6 * u, side * (width + d));
    });
    const arc = Array.from({ length: 10 }, (_, i) => {
      const a = Math.PI * i / 18;
      return d => at((radius + d) * Math.sin(a), side * (wide - radius + (radius + d) * Math.cos(a)));
    });
    const approach = [d => at(-length, side * (half + d)), ...flare];
    const stations = [...approach, ...arc];
    const edge = run => {
      sidewalkCurb(mass, run, 0.26);
      borders.push({ stations: run, width: 0.26 });
    };
    if (side > 0) {
      const throat = t => d => at(t, half + d);
      edge([approach[0], throat(-14.54)]);
      edge([throat(-11.86), ...flare, ...arc]);
    } else {
      // Leave a level opening through the stone to the showroom.
      edge([...approach, straight(-3.9)]);
      edge([straight(-1.5), ...arc]);
    }
    return stations;
  };
  const outline = [...bank(1), ...bank(-1).reverse()];
  kerbs.ribbon(lane.pts.slice(1, -1), lane.width + 0.58, false);
  kerbs.shape(outline.map(section => section(0.26)));
  road.shape(outline.map(section => section(0)));
  const landing = (length, width, at) => {
    walks.ribbon([at(0, 0), at(length, 0)], width, false);
    landings.push({ length, width, at });
  };
  // The east tangent already meets the avenue's scored promenade.
  // Only the two paths perpendicular to the lane need new flags.
  landing(5.98, 2.4, (t, d) => at(-2.7 + d, -wide - t));
  landing(2.15, 2.68, (t, d) => at(-13.2 - d, half + t));
  brick.shape([[-145, -199.92], [-116.13, -199.61], [-116, -195.6], [-144.1, -195.88]]);
  walks.ribbon([[-143.62, -197.64], [-115.66, -197.32]], 1.78, false);
  walks.ribbon([[-132.31, -200.04], [-132.31, -196.91]], 2.64, false);

  brick.shape([[-128.57, -182.4], [-115.11, -182.4], [-115.05, -165.1], [-128.57, -165.1]]);
  grass.shape([[-139.42, -187.62], [-128.15, -187.62], [-125.35, -185.12],
    [-123.76, -185.12], [-123.76, -182.55], [-129.29, -182.55], [-129.29, -172.7],
    [-146.6, -172.7], [-146.6, -187.11], [-142.8, -187.11]]);
}

// Measure the angle parking from the diagonal footway. Each pair of
// stripes fixes the heading of the car and its matching collision box.
function parkingRow({ bays }, paint, line, count, occupied) {
  for (let i = 0; i <= count; i++) {
    paint.ribbon(line(i), 0.105, false);
    if (!occupied.includes(i)) continue;
    const [[x, z], [u, v]] = line(i + 0.5);
    bays.push({ x: (x + u) / 2, z: (z + v) / 2, yaw: Math.atan2(u - x, v - z), seed: 137 + 3 * i });
  }
}

// Monticello splits around a long, wedge-shaped refuge. The two
// sloping walks meet near Wilson. Leave the points at Olney flat
// for the three crossings of the southbound lanes and the slip road.
function olneyTriangle({ paths, areas }, avenues, kerbs, road, mass) {
  const { grass, walks, yellow, stalls } = avenues;
  const [a, b] = paths.find(p => p.id === 1272229019).pts;
  const { point } = edgeFrame(a, b);
  const lip = (t, d) => offset => point(t, d + offset);
  const north = [point(-8, -14.53), [-135.34, -416.49], [-133.53, -417.51],
    [-128.17, -418.53], [-125.71, -418.63], [-123.18, -418.01], [-121.42, -416.95], [-99.2, -398.25],
    [-95.77, -395.07], [-94.31, -393.29]];
  const east = [[-93.68, -389.14], [-94.06, -375.39], [-94.73, -372.87],
    [-99.71, -361.96]];
  // The outer verge wraps around the north end of the island.
  // Stop the raised concrete before the walk across the northbound leg.
  grass.shape([...north, ...east, point(51.2, 1.85), point(1, 0), point(0, -4.46)]);
  for (const edge of [north, east]) curb(edge, kerbs, mass);
  walks.shape([[-99, -393], [-94.57, -393.06], [-93.24, -390.48],
    [-93.42, -384.2], [-97.11, -388.24]]);
  // Broaden the southbound pavement beside the showroom and ease
  // the parking lane back into the fork before the pedestrian refuge.
  const shoulder = [
    north[0], point(-6.94, -10.2), point(-5.1, -6.92),
    point(-3.2, -5.17), point(-1.2, -4.56), point(40.7, -4.56),
    point(44.2, -4.19), point(48.6, -2.97), point(53, -0.59),
  ];
  road.shape([...shoulder, point(57.8, -0.95), point(54, -4.25),
    point(36.5, -14.16), point(22, -14.11), point(-3.6, -16.14)]);
  const bank = [lip(-1.2, -4.56), lip(40.7, -4.56), lip(44.2, -4.19), lip(48.6, -2.97)];
  sidewalkCurb(mass, bank, 0.32, false, true);
  curb(shoulder.slice(0, 5), kerbs, mass);
  kerbs.ribbon(shoulder.slice(4), 0.74, false);
  walks.shape([...shoulder.slice(4), point(53.1, 0.2), point(0, 0.2)]);
  parkingRow(avenues, yellow, i => {
    const t = -0.96 + 3.13 * i;
    return [point(t, -9.53), point(t + 2.93, -4.83)];
  }, 12, [1, 2, 5, 8, 10]);

  // Turn back onto the two sides of the paved refuge in the Y.
  // The mapped link between the crossing heads cuts right through it.
  const nose = [[-117.62, -362.39], [-117.52, -364.15], [-116.92, -364.71],
    [-115.88, -364.41], [-111.1, -360.04]];
  walks.shape([...nose, [-108.7, -357.85], [-110.5, -355.12],
    [-114.93, -354.22], [-116.49, -355.34]]);
  curb(nose, kerbs, mass);

  // Two rows facing the mapped aisle between the brick workshop
  // and the sidewalk. The apron along the glass stays continuous.
  const lot = areas.find(p => p.id === 1195338296).ring;
  const outer = edgeFrame(lot[1], lot[2]).point;
  const inner = edgeFrame(lot[0], lot[3]).point;
  for (const [at, side] of [[outer, -1], [inner, 1]]) {
    const line = i => [at(2.62 + i * 2.78, side * 6.02), at(2.62 + i * 2.78, side * 0.87)];
    parkingRow(avenues, stalls, line, 8, side < 0 ? [1, 2, 4, 7] : [0, 3, 4, 6]);
    sidewalkCurb(mass, [1.78, 25.6].map(t => d => at(t, side * (0.42 - d))), 0.29);
  }
  walks.shape([[-157.5, -373.2], [-134.81, -382.23], [-131.58, -380.23],
    [-134.49, -378.78], [-156.76, -371.42]]);
  // Keep the driveway level between the two returned curbs at Olney.
  for (const edge of [
    [inner(25.6, 0.3), inner(29.38, 0.3), [-141.56, -346.38]],
    [outer(25.6, -0.3), outer(28.46, -0.3), [-135.86, -349.18]],
  ]) curb(edge, kerbs, mass);
}

export function monticelloNorth(plan, avenues, kerbs, road, mass) {
  const { roads } = plan;
  olneyTriangle(plan, avenues, kerbs, road, mass);
  starkeApproach(roads, avenues, kerbs, road, mass);
  serviceCourt(roads, avenues, kerbs, road, mass);
  const { grass, walks, yellow, white } = avenues;
  // The island narrows as the lanes merge. Both carriageways terminate
  // at the same cross section of the 9.5 m avenue by the first driveway.
  const island = (z, scale) => {
    const t = (z + 353) / 20;
    const centre = -110.34 + 1.18 * (1 - t) ** 2;
    const half = (3.91 - 3.21 * t) * scale;
    return [[centre - half, z], [centre + half, z]];
  };
  const [west, east] = medianIsland(-353, -333, island, grass, kerbs, mass);
  const outside = [
    [[-121.31, -344], [-120.05, -337], [-117.52, -328.4], [-116.31, -323.2], [-115.45, -317.02]],
    [[-96.32, -351.27], [-98.02, -345.68], [-102.4, -332.6], [-104.8, -324.7], [-105.94, -317.86]],
  ];
  for (const [i, inner] of [west, east].entries()) {
    const outer = outside[i], s = i ? 1 : -1;
    const mouth = i ? [-100.01, -352.24] : [-116.21, -353.6];
    const bank = inner.map(([x, z]) => [x + s * 0.18, z]);
    // Continue across the median nose, then share a short overlap at
    // the centre of the road. No seam between the two asphalt polygons.
    const join = [[-110.34 - 0.29 * s, -332.8], [-110.77 - 0.29 * s, -317.42]];
    road.shape([...outer, ...join.reverse(), ...bank.reverse(), mouth]);
    kerbs.ribbon(outer, 0.56, false);
    yellow.ribbon(inner.slice(5, -3).map(([x, z]) => [x + s * 0.52, z]), 0.12, false);
    white.ribbon(outer.slice(1).map(([x, z]) => [x - s * 0.34, z]), 0.14, false);
    yellow.ribbon([[-110.34 + s * 0.18, -332.65], [-110.77 + s * 0.135, -317.59]], 0.115, false);
  }
  // Tie the two mouths into the existing paving north of the island.
  road.shape([[-116.6, -356.7], [-111.1, -357.46], [-107.8, -355.8], [-101.8, -352.5],
    [-105, -350.3], [-107.35, -353.02], [-109.16, -353.12], [-111.5, -352.94], [-116.8, -352.32]]);
  road.shape([[-104.05, -352.97], [-99.92, -355.22], [-96.32, -351.27], [-103.92, -348.75]]);

  // The concrete edge stays outside the asphalt and breaks at each
  // service drive, side street and crosswalk.
  function verge(points, side, width) {
    for (let i = 1; i < points.length; i++) {
      const [x, z] = points[i - 1], [a, b] = points[i];
      const len = Math.hypot(a - x, b - z);
      const at = (d, u) => [x + ((a - x) * u + side * (b - z) * d) / len,
        z + ((b - z) * u - side * (a - x) * d) / len];
      const strip = (l, r) => {
        const ring = [at(l, 0), at(r, 0), at(r, len), at(l, len)];
        return side > 0 ? ring : ring.reverse();
      };
      grass.shape(strip(0.18, width));
      kerbs.shape(strip(-0.26, 0.43));
      mass.loft(strip(0.02, 0.32), strip(0.045, 0.31), 0, 0.106, FRONTAGE.lintel, { cap: true });
    }
  }
  verge([[-141.49, -411.75], [-139.56, -407.6], [-130.1, -384.6], [-128.72, -379.5]], -1, 1.46);
  verge([[-126.66, -373.68], [-123.52, -358.7]], -1, 2.28);
  verge(outside[0].slice(1, -1), -1, 2.73);
  verge(outside[1].slice(2, -1), 1, 2.26);
  verge([[-115.05, -313.34], [-113.53, -296.22]], -1, 5.51);
  verge([[-113.19, -288.21], [-111.83, -273.62]], -1, 5.51);
  verge([[-105.66, -313.44], [-102.39, -279.3]], 1, 5.49);
  // Aprons from the service court to the dispatch office and workshop.
  walks.shape([[-146.27, -291.1], [-135.91, -292.27], [-134.09, -273.46],
    [-132.12, -273.57], [-134.1, -294.33], [-146.44, -292.89]]);
  walks.ribbon([[-158.06, -314.78], [-147.77, -273.84]], 2.1, false);
}
