import * as THREE from 'three';
import { Flat } from '../geometry.js';
import { STREET } from './Podium.js';
import { carriagewayEdges } from '../Median.js';
import { sidewalkCurb } from '../PlazaApproach.js';
import { pastEngineApron } from '../props/SaintPaulsApron.js';
import { edgeFrame } from './Frontage.js';
import { FRONTAGE, garageConcrete } from '../materials.js';

// First and last metres of asphalt on each mapped crossing. Paint a
// single ladder across both halves, even where the path kinks mid-lane.
export const platformCrossings = new Map([
  [1324740274, [2.9, 9.3]], [1324740277, [0.8, 7.7]], [1324740279, [0.6, 10.14]],
  [1324830711, [0.95, 7.18]], [1324830712, [1.75, 8.68]], [1324830713, [0.48, 7.59]],
  [1324830714, [1, 7.14]], [1324830715, [0.7, 9.38]],
]);

// Intersect the two inset lines at each sawtooth so the curb, paint
// and paver courses turn together, including on the short returns.
function mitre(left, right, bend) {
  const [x, z] = left.point(left.length, -1), [u, v] = right.point(0, -1);
  const dx = x + u - 2 * bend[0], dz = z + v - 2 * bend[1];
  const scale = 2 / (dx * dx + dz * dz);
  return d => [bend[0] + d * dx * scale, bend[1] + d * dz * scale];
}

function between(start, end, length) {
  return (t, d) => {
    const [x, z] = start(d), [u, v] = end(d);
    return [x + (u - x) * t / length, z + (v - z) * t / length];
  };
}

// Run the paving lengthwise along each berth, alternating half bricks.
// Sample only the clay part of the sidewalk atlas, leaving its concrete
// border out of the joints between files. All six rows share the mitres.
function boardingPavers(slabs, courses) {
  for (const { left, right, span } of courses) {
    const pitch = Math.round(span / .21) / 20; // twenty bricks per repeat
    for (let row = 0; row < 6; row++) {
      const u = (row % 2) * .025, outside = .28 + row * .105;
      const corner = (at, t, inner) => {
        const [x, z] = at(outside + inner * .105);
        return [x, 0, z, u + t, inner ? .111 : .014, 1.42];
      };
      slabs.quad(corner(left, 0, 0), corner(right, pitch, 0), corner(right, pitch, 1), corner(left, 0, 1));
    }
  }
}

// Follow the sawtooth edge with a continuous concrete apron. Each
// station measures back from the gutter. Drop the kerb wherever a
// crossing or a connecting walk reaches the edge of the island.
function boardingKerbs(mass, kerbs, paths) {
  const cuts = [];
  for (const { pts, width } of paths) {
    for (let i = 1; i < pts.length; i++) {
      const [x, z] = pts[i - 1], dx = pts[i][0] - x, dz = pts[i][1] - z;
      const length2 = dx * dx + dz * dz;
      if (!length2) continue;
      cuts.push(([a, b]) => {
        const t = Math.max(0, Math.min(1, ((a - x) * dx + (b - z) * dz) / length2));
        return (a - x - t * dx) ** 2 + (b - z - t * dz) ** 2 < (width / 2 + 0.53) ** 2;
      });
    }
  }
  return (border, courses) => {
    const runs = border.slice(1).map((b, i) => edgeFrame(border[i], b));
    kerbs.ribbon(border, 0.62, false);
    for (let i = 1; i < border.length; i++) {
      const { point, length } = runs[i - 1];
      const n = Math.ceil(length / 0.4);
      const at = j => d => point(length * j / n, -d);
      let start = 0;
      for (let j = 0; j <= n; j++) {
        const p = at(j)(0.14), drop = cuts.some(near => near(p));
        if (j < n && !drop) continue;
        const end = drop ? j - 1 : n;
        if (end > start) {
          const left = courses && !start && i > 1 ? mitre(runs[i - 2], runs[i - 1], border[i - 1]) : at(start);
          const right = courses && end === n && i < runs.length ? mitre(runs[i - 1], runs[i], border[i]) : at(end);
          sidewalkCurb(mass, [left, right], .28, start > 0, end < n);
          const span = length * (end - start) / n;
          if (courses) courses.push({ left, right, span });
          // Carry the paint around the island returns but stop before
          // the sloping stones on either side of a crossing.
          const a = courses && start === 0 ? .012 : .78;
          const b = span - (courses && end === n ? .012 : .78);
          if (b > a && (courses || length > 6)) {
            const mark = between(left, right, span);
            const lip = [mark(a, .04), mark(b, .04), mark(b, .12), mark(a, .12)];
            mass.block(lip, { base: .108, top: .112, tone: FRONTAGE.theatreBlock, edges: false });
          }
        }
        start = j + 1;
      }
    }
  };
}

// A flush red band turns the west end between the two crossing
// plates. Mitre both edges at the bend and leave the bollards inboard.
function arrivalEdge(mass, kerbs, a, bend, b) {
  const left = edgeFrame(a, bend), right = edgeFrame(bend, b);
  kerbs.ribbon([a, bend, b], .62, false);
  const corner = mitre(left, right, bend);
  const run = (start, end, count) => {
    const at = between(start, end, count);
    for (let i = 0; i < count; i++) {
      const strip = (l, r, cut) => [at(i + cut, l), at(i + 1 - cut, l),
        at(i + 1 - cut, r), at(i + cut, r)];
      mass.loft(strip(.01, .79, 0), strip(.018, .782, .009), 0, .021, FRONTAGE.precast, { cap: true });
      mass.loft(strip(.139, .708, .012), strip(.147, .7, .021), .021, .031, FRONTAGE.paint[3], { cap: true });
    }
  };
  run(d => left.point(1.95, -d), corner, 5);
  run(corner, d => right.point(right.length - .09, -d), 8);
}

// Align the large joints with the loop. Slip this single concrete batch
// between the asphalt and its markings, below all platform and ramp tops.
function busPaving(loop, south) {
  const slab = new Flat();
  slab.shape(loop);
  slab.ribbon(loop, 5.85);
  slab.ribbon(south, 5.94);
  slab.shape([...south, loop[7], loop[6], loop[5]]);
  const g = slab.geometry();
  const { position, uv } = g.attributes;
  const [x, z] = loop[16], [u, v] = loop[18];
  const length = Math.hypot(u - x, v - z);
  const rgb = [];
  for (let j = 0; j < position.count; j++) {
    const a = position.getX(j) - x, b = position.getZ(j) - z;
    uv.setXY(j, (a * (u - x) + b * (v - z)) / (4.6 * length), (b * (u - x) - a * (v - z)) / (3.8 * length));
    rgb.push(.48, .5, .54);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(rgb, 3));
  const concrete = new THREE.Mesh(g, garageConcrete());
  concrete.receiveShadow = true;
  concrete.name = 'Transit boarding lanes';
  concrete.position.y = STREET;
  return concrete;
}

export function transitAprons({ brick, walks, grass, trees, white, bars },
  { buildings, roads, paths }, asphalt, kerbs, mass, shrubs, shadows) {
  const plates = [], courses = [];
  const { ring } = buildings.find(b => b.id === 624555760);
  const stops = paths.filter(p => p.pts.some(([x, z]) => x > 278 && x < 420 && z > 72 && z < 163));
  const edge = boardingKerbs(mass, kerbs, stops);
  const platform = outline => {
    walks.shape(outline);
    edge([...outline, outline[0]]);
  };
  const loop = roads.find(r => r.id === 624554688).pts;
  // Offset the island onto the tarmac, preserving the short diagonal
  // returns between the bus berths as well as the rounded end bays.
  const island = ring.map(([x, z], i) => {
    const prev = ring[(i + ring.length - 1) % ring.length], next = ring[(i + 1) % ring.length];
    const [a, b] = edgeFrame(prev, [x, z]).point(0, 1);
    const [c, d] = edgeFrame([x, z], next).point(0, 1);
    const u = a - prev[0] + c - x, v = b - prev[1] + d - z;
    const k = 1.54 / Math.hypot(u, v);
    return [x + u * k, z + v * k];
  });
  walks.shape(island);
  edge([...island.slice(32), ...island.slice(0, 31)], courses);
  arrivalEdge(mass, kerbs, island[30], island[31], island[32]);
  const south = roads.find(r => r.id === 624554691).pts;
  platform([[311, 146], [361, 129], [394.4, 117.7],
    [393.6, 121.8], [391.6, 124.9], [387, 127.4], [325, 149.7], [317, 149.12], [313, 148.51]]);
  // Reconnect the two end landings to the Posey approach and round
  // the return into the secondary lane. Keep the bus exit open.
  walks.shape([[406, 97], [411.6, 99.2], [412.6, 101.9], [409.42, 103.7], [405, 103]]);
  walks.shape([[401, 91.4], [403.96, 89.44], [406.95, 88.53], [410, 95.6]]);
  walks.shape([[399.7, 124.5], [401.22, 115.7], [413.32, 110.16], [417.6, 115.4],
    [415.6, 118.3], [408, 124.1], [403, 125.2]]);
  asphalt.shape([[391, 115], [412, 107], [404, 113], [402, 114.8], [399, 124], [390, 129]]);
  for (const { id, pts, width } of stops) {
    if (!platformCrossings.has(id)) continue;
    const [a, b] = platformCrossings.get(id);
    const { point, length } = edgeFrame(pts[0], pts.at(-1));
    walks.ribbon([point(0), point(a)], width, false);
    walks.ribbon([point(b), point(length)], width, false);
    // Face the existing studded castings across the direction of travel.
    const turn = Math.atan2(pts.at(-1)[0] - pts[0][0], pts.at(-1)[1] - pts[0][1]);
    for (const d of [a - .5, b + .5]) plates.push([...point(d), turn]);
    bars.stripes([point(a + 0.27), point(b - 0.27)], width - 0.16, 0.47, 0.52);
  }
  // The outer stripe runs along the through side of the boarding loop.
  for (const [i, j] of [[4, 5], [5, 6], [16, 17], [17, 18]]) {
    const { point, length } = edgeFrame(loop[i], loop[j]);
    white.ribbon([point(2.1, 2.54), point(length - 2.1, 2.54)], 0.115, false);
  }

  // Return the platform paving to the boulevard around the small
  // arrival hall. The street edge tapers with the extra turn lane.
  const { right } = carriagewayEdges(roads.find(r => r.id === 1477357010));
  const bank = right.filter(at => at(0)[1] > 123 && at(0)[1] < 168);
  // The engine apron owns the lowered end through the station lawn.
  // Keep the brick underlay continuous beneath the joint.
  sidewalkCurb(mass, bank.filter(pastEngineApron), 0.32, true, false);
  const street = bank.map(at => at(0));
  brick.shape([...street, [254, 120.3], [274, 126], [287, 124], [288, 139],
    [312, 154], [298, 170]]);
  grass.shape([[274, 151], [279.9, 150.2], [284.8, 150.4], [285.9, 151.5],
    [285.8, 154.6], [293.9, 166.5], [290.2, 169.7], [288.3, 169.3]]);
  walks.shape([[282, 128], [287.2, 123.2], [289.34, 123.8], [287.5, 128.4],
    [288.28, 134.1], [292.82, 141.36], [289.4, 145.3], [279.32, 141.4]]);
  walks.shape([[261, 138], [268, 132], [281, 130.8], [287, 134.5], [292.5, 142],
    [285, 148.5], [272, 149.4]]);
  // Continuous concrete on the back of the south platform.
  const outside = [[309.7, 153.7], [321, 155.6], [325.3, 155.9], [327.1, 155.43],
    [388.4, 133.55], [391.96, 131.76], [394.2, 130.12], [396.96, 127.36], [398.8, 124]];
  edge(outside);
  walks.shape([[305, 158.6], ...outside, [401.7, 126.4], [398.5, 131],
    [391, 136.3], [326.1, 159.2], [316, 159.6]]);
  // Join the verges across the open ground between the loop and
  // Freemason, leaving the short service drives clear at either end.
  grass.shape([[301, 169], [309, 161], [324, 160], [391, 136], [398, 132],
    [405, 136], [416, 178], [410, 183], [397, 179], [392, 194], [339, 222],
    [331, 219], [307, 189], [306, 181], [299, 178]]);
  // Shade the outer edge of the concourse. The planted strips stop
  // clear of the crosswalks at the pavilion and at Freemason.
  const verges = [
    [[324, 161], [391, 137], 6],
    [[339, 220], [388, 195], 5],
    [[300, 107], [343, 93], 4],
  ];
  for (const [[x, z], [u, v], n] of verges) {
    grass.ribbon([[x, z], [u, v]], 8.4);
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1);
      const at = [x + (u - x) * t, z + (v - z) * t];
      trees.push({ id: -1000 - trees.length, at, clearance: 3.92 });
    }
  }
  // Low planting beside the street shelter and along the shaded back
  // walk. Stagger the crowns within the turf and leave both landings open.
  for (const [a, b] of [[[276, 152], [284, 151.9]], [[284.3, 153.4], [291.3, 166.3]],
    [[325, 162], [351, 152.7]], [[360, 149.5], [389, 139.2]]]) {
    const { length, point } = edgeFrame(a, b);
    const n = Math.ceil(length / .96);
    for (let i = 0; i < n; i++) {
      const [x, z] = point(length * i / n, .19 * Math.sin(i * 2.3));
      const h = .38 + .13 * Math.cos(1.64 * i);
      shrubs.add(new THREE.IcosahedronGeometry(1, 1).scale(.67, h, .63), x, STREET + h * .62, z, 2.4 * i);
      shadows.disc(x, STREET, z, .48, .57, .55);
    }
  }
  return { plates, concrete: busPaving(loop, south), paveIsland: slabs => boardingPavers(slabs, courses) };
}
