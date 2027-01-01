import * as THREE from 'three';
import { Flat } from '../geometry.js';
import { platformPaving, shelterApron } from './TransitPlatform.js';
import { STREET } from './Podium.js';
import { carriagewayEdges } from '../Median.js';
import { sidewalkCurb } from '../PlazaApproach.js';
import { panels } from '../props/WalkRuns.js';
import { edgeFrame } from './Frontage.js';
import { FRONTAGE, garageConcrete, leafTints } from '../materials.js';
import { platformCrossings, streetShelterId, transitIslandId } from '../TransitLayout.js';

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
  return (border, courses, minRun = 0) => {
    const runs = border.slice(1).map((b, i) => edgeFrame(border[i], b));
    kerbs.ribbon(border, 0.62, false);
    for (let i = 1; i < border.length; i++) {
      const { point, length } = runs[i - 1];
      const paved = courses && length >= minRun;
      const n = Math.ceil(length / 0.4);
      const at = j => d => point(length * j / n, -d);
      let start = 0;
      for (let j = 0; j <= n; j++) {
        const p = at(j)(0.14), drop = cuts.some(near => near(p));
        if (j < n && !drop) continue;
        const end = drop ? j - 1 : n;
        if (end > start) {
          const left = paved && !start && i > 1 ? mitre(runs[i - 2], runs[i - 1], border[i - 1]) : at(start);
          const right = paved && end === n && i < runs.length ? mitre(runs[i - 1], runs[i], border[i]) : at(end);
          sidewalkCurb(mass, [left, right], .28, start > 0, end < n);
          const span = length * (end - start) / n;
          if (paved) courses.push({ left, right, span });
          // Carry the paint around the island returns but stop before
          // the sloping stones on either side of a crossing.
          const a = paved && start === 0 ? .012 : .78;
          const b = span - (paved && end === n ? .012 : .78);
          if (b > a && (paved || length > 6)) {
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

// The same flush red inlay turns both sides of the arrival lane.
// Share the end cuts with the curb ramps and the adjoining slabs.
function inlay(mass, start, end, count) {
  const at = between(start, end, count);
  for (let i = 0; i < count; i++) {
    const strip = (l, r, cut) => [at(i + cut, l), at(i + 1 - cut, l),
      at(i + 1 - cut, r), at(i + cut, r)];
    mass.loft(strip(.01, .79, 0), strip(.018, .782, .009), 0, .021, FRONTAGE.precast, { cap: true });
    mass.loft(strip(.139, .708, .012), strip(.147, .7, .021), .021, .031, FRONTAGE.paint[3], { cap: true });
  }
}

function arrivalEdge(mass, kerbs, a, bend, b) {
  const left = edgeFrame(a, bend), right = edgeFrame(bend, b);
  kerbs.ribbon([a, bend, b], .62, false);
  const corner = mitre(left, right, bend);
  inlay(mass, d => left.point(1.95, -d), corner, 5);
  inlay(mass, corner, d => right.point(right.length - .09, -d), 8);
}

// The crossing sills are skew to one another. Fan the pours from
// the two straight walks behind the shelter to the curved red edge.
// Split at the elbow of the walks so no slab bridges the mitre.
function arrivalFan(mass, kerbs, turn, north, south, entry, link) {
  kerbs.ribbon(turn, .62, false);
  const cuts = turn.map((p, i) => {
    if (!i) return d => north.sill(1.6, d);
    if (i === turn.length - 1) return d => south.sill(-1.6, d);
    return mitre(edgeFrame(turn[i - 1], p), edgeFrame(p, turn[i + 1]), p);
  });
  const foot = north.walk(1.6, 1.2), elbow = entry.point(entry.length + .66, 1.2);
  const back = cuts.map((_, i) => {
    if (i <= 2) return foot.map((x, j) => x + (elbow[j] - x) * i / 2);
    return link.point((link.length - 2.7) * (i - 3) / (cuts.length - 4), 1.2);
  });
  const front = cuts.map(at => at(.79));
  for (let i = 1; i < cuts.length; i++) inlay(mass, cuts[i - 1], cuts[i], 2);
  return slabs => {
    const station = (i, t) => front[i].map((x, j) => x + (back[i][j] - x) * t);
    for (let i = 1; i < cuts.length; i++) {
      const at = between(t => station(i - 1, t), t => station(i, t), 1);
      for (let j = 0; j < 3; j++) {
        const panel = (gap, y, tone) => [[0, 0], [1, 0], [1, 1], [0, 1]].map(([u, v]) => {
          const [x, z] = at(u ? 1 - gap : gap, (j + (v ? 1 - gap : gap)) / 3);
          return [x, y, z, u, .125 + .75 * v, tone];
        });
        slabs.bevel(panel(0, -.006, .34), panel(.012, 0, j === 1 ? .99 : .95));
      }
    }
  };
}

// Align the large joints with the loop. Slip this single concrete batch
// between the asphalt and its markings, below all platform and ramp tops.
function busPaving(loop, south, turn, courses) {
  const slab = new Flat();
  slab.shape(loop);
  slab.shape([...turn, ...loop.slice(8, 16)]);
  slab.ribbon(loop, 5.85);
  slab.ribbon(south, 5.94);
  slab.shape([...south, loop[7], loop[6], loop[5]]);
  const [x, z] = loop[16], [u, v] = loop[18];
  const length = Math.hypot(u - x, v - z);
  const rgb = [], uv = [];
  for (let j = 0; j < slab.at.length; j += 3) {
    const a = slab.at[j] - x, b = slab.at[j + 2] - z;
    uv.push((a * (u - x) + b * (v - z)) / (4.6 * length), (b * (u - x) - a * (v - z)) / (3.8 * length));
    rgb.push(.48, .5, .54);
  }

  // The reinforced bus pads are poured parallel to each sawtooth,
  // independently of the lane grid. Fan the short returns between
  // pads on the same mitres as the kerb. The through lane stays clear.
  for (const { left, right, span } of courses) {
    const panels = Math.max(1, Math.round(span / 3.65));
    const at = between(left, right, panels);
    const pour = (j, inner, outer, light, shade) => {
      // Negative offsets run out from the curb. Start a new texture
      // cell on each joint, including the narrow drainage channel.
      for (const [s, d] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) {
        const [px, pz] = at(j + s, -(d ? outer : inner));
        const value = d ? shade : light;
        slab.at.push(px, 0, pz);
        uv.push(s, d);
        rgb.push(value, value * 1.025, value * 1.055);
      }
    };
    for (let j = 0; j < panels; j++) {
      const tint = j % 2 ? .615 : .645;
      pour(j, 0, .45, .28, .48);
      pour(j, .45, 3.42, tint, tint - .026);
      pour(j, 3.42, 3.47, .29, .4);
    }
  }
  const g = slab.geometry();
  g.attributes.uv.array.set(uv);
  g.setAttribute('color', new THREE.Float32BufferAttribute(rgb, 3));
  const concrete = new THREE.Mesh(g, garageConcrete());
  concrete.receiveShadow = true;
  concrete.name = 'Transit boarding lanes';
  concrete.position.y = STREET;
  return concrete;
}

function arc(a, b, c) {
  return Array.from({ length: 9 }, (_, i) => {
    const u = i / 8, v = 1 - u;
    return a.map((x, k) => v * v * x + 2 * v * u * b[k] + u * u * c[k]);
  });
}

// The secondary platform faces the long south side of the loop.
// Turn the two noses into the crossing sills and share the inside
// curb with the return from the exit lane to the east approach.
function southPlatform({ walks, landings }, paths, edge, asphalt, mass, shrubs, shadows) {
  const path = id => paths.find(p => p.id === id);
  const crossing = id => {
    const { pts, width } = path(id);
    const { point } = edgeFrame(pts[0], pts.at(-1));
    return platformCrossings.get(id).map(t => [point(t, -width / 2), point(t, width / 2)]);
  };
  const [[lower, upper], [south, north]] = crossing(1324740274);
  const [[west, east]] = crossing(1324830713);
  const [, middle] = crossing(1324830715);
  const [[outer, inner]] = crossing(1324740277);
  const island = [
    [313.64, 145.1], ...middle, ...arc([390.75, 118.86], [394.2, 117.69], upper),
    lower, ...arc([392.51, 124.48], [391.14, 125.8], [387, 127.4]),
    ...arc([325, 149.7], [321.9, 150.72], east), west,
    ...arc([312.05, 147.12], [310.82, 146.06], [312.08, 145.63]),
  ];
  walks.shape(island);
  // Carry the reinforced bus pads and clay edge to the long faces
  // on the second island. The short noses turn through the traffic
  // lane, so finish the pours before the arcs and crossing ramps.
  const courses = [];
  edge([...island, island[0]], courses, 10);

  // The two curb returns stop on the sides of the tactile plates.
  // Close the triangular gap between the concrete loop and the
  // diverging lane without extending the asphalt across the walk.
  const corner = [south, north, ...arc([400.84, 117.4], [401.35, 114.36], [404.42, 113.19]),
    inner, outer, ...arc([416.16, 108.69], [418.63, 107.73], [419.21, 110.3])];
  asphalt.shape([[391, 115], [412, 106], [419.45, 105], ...corner.slice().reverse(), [398.8, 124], [390, 129]]);
  walks.shape([...corner, [419.7, 113], [417.4, 118.1], [409.1, 124.86], [405.92, 125.6], [401.7, 125.62]]);
  edge(corner);

  // Return the low planting along the inside of the bend. The two
  // rows taper out before either ramp and leave the diagonal walk free.
  const bed = [...arc([403.22, 117.84], [403.47, 115.97], [405.29, 115.26]),
    ...arc([410.85, 113.09], [413.7, 112.03], [411.88, 114.61]),
    ...arc([406.68, 119.04], [402.75, 122.37], [403.22, 117.84])];
  bed.pop();
  mass.block(bed, { top: .055, tone: FRONTAGE.bronze, roof: FRONTAGE.bronze, edges: false });
  const lip = bed.map((p, i) => mitre(edgeFrame(bed.at(i - 1), p),
    edgeFrame(p, bed[(i + 1) % bed.length]), p));
  sidewalkCurb(mass, [...lip, lip[0]], .19, false, false);
  for (const [a, b, count] of [
    [[404.46, 116.87], [411.24, 113.95], 9], [[404.29, 118.92], [409.33, 115.67], 7],
  ]) {
    const { point, length } = edgeFrame(a, b);
    for (let i = 0; i < count; i++) {
      const [x, z] = point(i * length / (count - 1), .095 * Math.sin(4.7 * i));
      const h = .31 + .09 * Math.cos(2.2 * x);
      shrubs.add(new THREE.IcosahedronGeometry(1, 1).scale(.59, h, .56), x, STREET + .05 + h * .67, z, 2.4 * i);
      shadows.disc(x, STREET, z, .32, .51, .56, 12, .059);
    }
  }

  // Mitre the flags through the dogleg, connecting the warning
  // strips on both crossings without narrowing the mapped path.
  const { pts, width } = path(1477357015);
  const runs = pts.slice(1).map((b, i) => edgeFrame(pts[i], b));
  const cuts = pts.map((p, i) => {
    if (i === 0) return d => runs[0].point(-.93, d);
    if (i === runs.length) return d => runs.at(-1).point(runs.at(-1).length, d);
    const join = mitre(runs[i - 1], runs[i], p);
    return d => join(-d);
  });
  runs.forEach((run, i) => {
    const length = run.length + (i ? 0 : .93);
    landings.push({ at: between(cuts[i], cuts[i + 1], length), length, width });
  });
  return courses;
}

// The outer walk is closer to the loop at the two transfer ramps.
// Follow the surveyed path rather than widening the lane into it.
function northWalk({ downtown, borders, white }, paths, mass, kerbs) {
  const west = paths.find(p => p.id === 1324830704);
  const east = paths.find(p => p.id === 1324740280);
  // The east flags belong to the adjoining court. Turn the west run
  // to meet them at the common landing, without doubling that walk.
  panels(downtown, west.pts, west.width);
  // Leave the short dogleg at the east landing inside the flare.
  // Both sides stop short of the full-width transfer ramp.
  for (const [line, width, startCut, endCut] of [[west.pts.slice(4), west.width, 0, 2.42],
    [east.pts.slice(2).reverse(), east.width, 2.42, 0]]) {
    const last = line.length - 1;
    const first = edgeFrame(line[0], line[1]), end = edgeFrame(line[last - 1], line[last]);
    const curb = .26, offset = width / 2 + .04 + curb;
    const stations = line.slice(1, -1).map((p, i) => {
      const at = mitre(edgeFrame(line[i], p), edgeFrame(p, line[i + 2]), p);
      return d => at(offset - d);
    });
    stations.unshift(d => first.point(startCut, d - offset));
    stations.push(d => end.point(end.length - endCut, d - offset));
    sidewalkCurb(mass, stations, curb);
    kerbs.ribbon(stations.map(at => at(.13)), .59, false);
    borders.push({ stations, width: curb });
    white.ribbon(stations.map(at => at(-.32)), .115, false);
  }
}

// Mitre the white concrete wall over the curb and rake the two
// exposed ends back into the bed below the continuous bevel.
function gardenReturn(mass, shadows, stations) {
  for (let i = 1; i < stations.length; i++) {
    const a = stations[i - 1], b = stations[i];
    const { length } = edgeFrame(a(0), b(0));
    const at = between(a, b, length);
    const section = (joint, inset, rake) => {
      const l = joint + (i === 1 ? rake : 0), r = length - joint - (i === stations.length - 1 ? rake : 0);
      return [at(l, inset), at(r, inset), at(r, .21 - inset), at(l, .21 - inset)];
    };
    const top = section(.004, .012, .14);
    mass.loft(section(.004, .012, 0), top, .052, .465, FRONTAGE.paint[0]);
    mass.loft(top, section(.009, .03, .15), .465, .486, FRONTAGE.lintel, { cap: true });
    const [x, z] = a(0), [u, v] = b(0);
    shadows.pad((x + u) / 2, STREET, (z + v) / 2, length, .06, Math.atan2(z - v, u - x), .16, .32);
  }
}

// A low curving border follows the outside of the arrival walk. Keep
// the planting on the lawn side of both branches of the diagonal path.
function arrivalGarden(mass, shrubs, shadows, grass) {
  const rim = [
    ...arc([275.2, 151.4], [279.9, 150.08], [283.8, 150.68]),
    ...arc([284.3, 150.8], [285.68, 151.1], [285.44, 153.64]),
    ...arc([285.46, 154.2], [285.54, 155.27], [286.92, 157.16]),
    [292.85, 166.45], [291.62, 167.37], [284.02, 156.58],
    ...arc([283.43, 155.65], [282.36, 153.14], [279.84, 153.1]),
    [275.32, 153.31], [274.8, 152.64],
  ];
  // Run the lawn into the inside of the border so no triangular
  // fragments of turf protrude into the surrounding brick apron.
  grass.shape([rim[0], [284.5, 151.4], [284.77, 155.43], [292.16, 166.67],
    ...arc([291.35, 167.48], [290.08, 169.16], [288.44, 167.38])]);
  mass.block(rim, { top: .052, tone: FRONTAGE.bronze, roof: FRONTAGE.bronze, edges: false });
  const edge = rim.map((p, i) => mitre(edgeFrame(rim.at(i - 1), p), edgeFrame(p, rim[(i + 1) % rim.length]), p));
  sidewalkCurb(mass, [...edge, edge[0]], .17, false, false);
  gardenReturn(mass, shadows, edge.slice(4, 27));
  for (const [a, b, count] of [
    [[275.88, 152.23], [284.31, 151.68], 11],
    [[279.04, 152.58], [284.23, 152.59], 7],
    [[284.13, 153.23], [284.93, 156.12], 5],
    [[285.56, 156.73], [292.06, 165.99], 14],
    [[285.26, 157.13], [291.66, 166.18], 13],
  ]) {
    const { length, point } = edgeFrame(a, b);
    for (let j = 0; j < count; j++) {
      const [x, z] = point(j * length / (count - 1), .095 * Math.sin(j * 2.2));
      const h = .27 + .085 * Math.cos(j * 1.74) + .05 * Math.sin(x);
      shrubs.add(new THREE.IcosahedronGeometry(1, 1).scale(.54, h, .48), x, STREET + .05 + h * .67, z, 2.4 * j);
      shadows.disc(x, STREET, z, .3, .46, .52, 10, .057);
    }
  }
}

// The approach view shows a ribbon of wine-red foliage between
// green shrubs and fine straw-coloured grasses. Fold each spray from
// its shaded root to a lighter tip in the existing street batch.
const red = new THREE.Color(FRONTAGE.stationBrick).multiplyScalar(.64);
const russet = red.clone().lerp(new THREE.Color(FRONTAGE.studioPaint[3]), .6);
const straw = new THREE.Color(leafTints[3]).lerp(new THREE.Color(FRONTAGE.churchGold), .62);
const sage = new THREE.Color(leafTints[0]);
function sprays(mass, x, z, h, grass = false) {
  const seed = x * 3 + z;
  const root = grass ? sage : red, light = grass ? straw : russet;
  const n = grass ? 13 : 29;
  const normal = new THREE.Vector3(), edge = new THREE.Vector3();
  const facet = (a, b, c, tip) => {
    normal.subVectors(b, a).cross(edge.subVectors(c, a)).normalize();
    for (const p of [a, b, c]) mass._corner(p.x, p.y, p.z, normal.x, normal.y, normal.z, p === tip ? light : root);
  };
  for (let j = 0; j < n; j++) {
    const angle = seed + 2.4 * j, u = Math.cos(angle), v = Math.sin(angle);
    const spread = Math.sqrt((j + 1) / n);
    const reach = (grass ? .21 : .57) * spread;
    const rise = h * (1.17 - .54 * spread * spread + .13 * Math.sin(3 * angle));
    const width = grass ? .018 : .061;
    const at = (r, y, w) => new THREE.Vector3(x + u * reach * r - v * w, .052 + rise * y, z + v * reach * r + u * w);
    const base = grass ? at(.09, 0, 0) : at(.36, .48, 0);
    const tip = at(1, 1 + .12 * Math.cos(5 * angle), 0), fold = at(.69, .98, 0);
    const left = at(.77, .79, -width), right = at(.77, .79, width);
    facet(base, fold, left, fold);
    facet(base, right, fold, fold);
    facet(tip, left, fold, tip);
    facet(tip, fold, right, tip);
    if (!grass) {
      facet(base, left, at(.86, .95, -width * 1.9), left);
      facet(right, base, at(.86, .95, width * 1.9), right);
    }
  }
}

// Slim blade lights face the diagonal walk. The bowed diffuser and
// overhanging cap stay on the mulch side of the narrow border.
function pathLight(mass, shadows, { point }, s) {
  const section = (r, back, front) => [point(s - r, front), point(s + r, front),
    point(s + r, back), point(s - r, back)];
  const foot = section(.129, -.51, -.25), stem = section(.093, -.454, -.306);
  const lip = section(.093, -.424, -.258);
  mass.loft(foot, foot, .05, .086, FRONTAGE.slate, { cap: true });
  mass.loft(stem, stem, .086, .58, FRONTAGE.windows[3]);
  mass.loft(stem, lip, .58, 1.04, FRONTAGE.silver);
  const lens = section(.078, -.469, -.252);
  mass.loft(section(.071, -.456, -.304), lens, .56, .76, FRONTAGE.lintel);
  mass.loft(lens, section(.071, -.441, -.255), .76, 1.003, FRONTAGE.lintel, { cap: true });
  mass.loft(lip, section(.093, -.424, -.246), 1.04, 1.071, FRONTAGE.windows[3], { cap: true });
  const [x, z] = point(s, -.38);
  shadows.disc(x, STREET, z, .12, .26, .66, 10, .057);
}

// Three walks fan out around the low planting at the southern
// approach. Inset each side from the path centre before rounding
// the corners so even the narrow tip stays behind the brick border.
function transferGarden(paths, mass, shrubs, shadows, landings) {
  const path = id => paths.find(p => p.id === id);
  const { pts, width } = path(1324830708);
  const corners = [...path(1324830709).pts, pts.at(-1), path(1324830696).pts[0]];
  const edges = corners.map((p, i) => edgeFrame(p, corners[(i + 1) % corners.length]));
  const cuts = corners.map((p, i) => mitre(edges.at(i - 1), edges[i], p));
  const border = cuts.map(at => at(width / 2 + .65));
  const rim = border.flatMap((p, i) => {
    const trim = q => {
      const { point, length } = edgeFrame(p, q);
      return point(Math.min(1.51, .37 * length));
    };
    return arc(trim(border.at(i - 1)), p, trim(border[(i + 1) % border.length])).filter((_, j) => j % 2 === 0);
  });
  mass.block(rim, { top: .052, tone: FRONTAGE.bronze, roof: FRONTAGE.bronze, edges: false });
  const stations = rim.map((p, i) => mitre(edgeFrame(rim.at(i - 1), p), edgeFrame(p, rim[(i + 1) % rim.length]), p));
  sidewalkCurb(mass, [...stations, stations[0]], .17, false, false);
  // Stagger the clumps in rows parallel to the long diagonal. Each
  // row ends short of both returns, preserving the sightline at the fork.
  const { point, length } = edgeFrame(border[0], border[1]);
  for (let row = 0; row < 5; row++) {
    for (let j = 0; j < length; j += .86) {
      const [x, z] = point(j + (row % 2) * .43, -.89 - .86 * row);
      if (edges.some(({ point, length }) => {
        const [a, b] = point(0), [u, v] = point(length);
        return ((u - a) * (z - b) - (v - b) * (x - a)) / length < 2.69;
      })) continue;
      const h = .27 + .052 * row + .067 * Math.cos(3.2 * x);
      // Keep the rear hedge green. A lower leaf skirt under the red
      // sprays fills the gaps between their arching outer branches.
      const rise = row ? h * .49 : h;
      shrubs.add(new THREE.IcosahedronGeometry(1, 1).scale(.58, rise, .54), x, STREET + .05 + rise * .66, z, z);
      if (row) sprays(mass, x, z, h * 1.23);
      shadows.disc(x, STREET, z, .31, .55, .52, 10, .057);
    }
  }
  const walk = edgeFrame(border[2], border[3]);
  const lights = [.17, .5, .83].map(t => t * walk.length);
  for (const s of lights) pathLight(mass, shadows, walk, s);
  // Turn the grass fringe around the broad end of the bed.
  const fringe = (run, gap) => {
    for (let s = .96; s < run.length - .96; s += .34) {
      if (gap.some(l => Math.abs(s - l) < .34)) continue;
      const [x, z] = run.point(s, -.51 + .08 * Math.cos(s * 8));
      sprays(mass, x, z, .32 + .071 * Math.sin(4 * s), true);
      shadows.disc(x, STREET, z, .12, .22, .48, 8, .057);
    }
  };
  fringe(walk, lights);
  fringe(edgeFrame(border[1], border[2]), []);
  // Complete the scored link to the outer crossing. The join with the
  // diagonal walk lands on a full slab joint at the mapped bend.
  const first = edgeFrame(pts[0], pts[1]), last = edgeFrame(pts[1], pts[2]);
  const join = mitre(first, last, pts[1]);
  const ends = [d => first.point(0, d), d => join(-d), d => last.point(last.length, d)];
  for (const [i, run] of [first, last].entries()) {
    landings.push({ width, length: run.length, at: between(ends[i], ends[i + 1], run.length) });
  }
}

// Connect the divided boulevard to the two crossings at the nose of
// the bus island. The through walk fans out around the shelter base,
// with its street edge set back behind the existing tree grates.
function arrivalCourt({ walks, landings, borders, saintPauls }, bank, paths, edge, mass, kerbs) {
  const path = id => paths.find(p => p.id === id).pts;
  const ramp = id => {
    const pts = path(id);
    const { point, length } = edgeFrame(pts[0], pts.at(-1));
    const [, end] = platformCrossings.get(id);
    return { sill: (d, inset = 0) => point(end + inset, d), walk: (d, offset) => point(length - offset, d) };
  };
  const north = ramp(1324830711), south = ramp(1324830712);
  // The loop turns between the two skew crossings. Follow their exact
  // cuts with the gutter, platform and concrete lane on the same arc.
  const start = arc([292.75, 119.12], north.sill(-5.9), north.sill(-1.6));
  const turn = arc(north.sill(1.6), [288.08, 135.53], south.sill(-1.6));
  const end = arc(south.sill(1.6), south.sill(5.6), [300.18, 147.05]);
  const lip = [...start, ...turn, ...end];
  edge(start);
  edge(end);
  walks.shape([...lip, [298.2, 149.67], [289.31, 147.42], [282.2, 143.02],
    [279.6, 133.4], [283.1, 124.24], [289.7, 117.93]]);
  // Join each warning strip to the edge of the through walk, without
  // laying a second set of slabs across it. Continue the north branch
  // from the mitre at the shelter up to the bend past the crossing.
  const link = edgeFrame(...path(1324830694));
  const pave = (from, to, width, files) => {
    const { length } = edgeFrame(from(0), to(0));
    landings.push({ length, width, files, at(s, d) {
      // The cuts run right to left as seen from the boarding lane.
      const [x, z] = from(-d), [u, v] = to(-d);
      return [x + (u - x) * s / length, z + (v - z) * s / length];
    } });
  };
  const entry = edgeFrame(...path(1324830693).slice(-2));
  const branch = path(1324830703);
  const bend = edgeFrame(branch[1], branch[2]);
  pave(d => entry.point(entry.length - .54 + d, 1.2), d => north.walk(1.6, d), 2.4, 2);
  pave(d => north.walk(1.6, d), d => north.walk(-1.6, d), 2.4, 2);
  pave(d => north.walk(-1.6, d), d => bend.point(bend.length, -d), 2.4, 2);
  pave(d => north.walk(d, 1.2), north.sill, 3.2, 3);
  pave(d => link.point(link.length - 1.1 + d, 1.2), south.sill, 3.2, 3);

  // Pick up the actual trimmed end of the boulevard slabs and finish
  // flush against the side of the diagonal walk at the south crossing.
  const [x, z] = path(1324830691)[0];
  const walk = saintPauls.runs.find(({ at }) => {
    const [a, b] = at(0, 0);
    return Math.hypot(x - a, z - b) < .01;
  });
  const outer = [walk.at(walk.length, -walk.half), [263.8, 143.05], [266.1, 145.85],
    [269.7, 147.95], [273.6, 149.3], [280.96, 148.78], link.point(link.length, -1.2)];
  const inner = [walk.at(walk.length, walk.half), [266.02, 140.65], [269.07, 142.81],
    [271.87, 144.17], [275.29, 145.05], [280.35, 144.38], link.point(link.length - 4.5, -1.2)];
  walks.shape([...outer, ...inner.slice().reverse()]);
  const station = (j, d) => {
    const [x, z] = outer[j], [u, v] = inner[j];
    return [x + (u - x) * d, z + (v - z) * d];
  };
  // Splay the stone courses toward the wide end of the island. Share
  // each end cut so there are no open triangles on the two bends.
  for (let i = 1; i < outer.length; i++) {
    const length = edgeFrame(station(i - 1, .5), station(i, .5)).length;
    landings.push({ length, width: 4, files: 3, at(s, d) {
      const u = .5 + d / 4;
      const [x, z] = station(i - 1, u), [a, b] = station(i, u);
      return [x + (a - x) * s / length, z + (b - z) * s / length];
    } });
  }
  borders.push({ stations: bank.slice(6, 18), width: .32 });
  return { lip, pave: arrivalFan(mass, kerbs, turn, north, south, entry, link) };
}

export function transitAprons(avenues,
  { buildings, roads, paths }, asphalt, kerbs, mass, shrubs, shadows) {
  const { brick, walks, grass, trees, white, bars } = avenues;
  const plates = [];
  const { ring } = buildings.find(b => b.id === transitIslandId);
  const shelter = buildings.find(b => b.id === streetShelterId).ring;
  const stops = paths.filter(p => p.pts.some(([x, z]) => x > 278 && x < 420 && z > 72 && z < 163));
  const edge = boardingKerbs(mass, kerbs, stops);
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
  const courses = [];
  edge([...island.slice(32), ...island.slice(0, 31)], courses);
  arrivalEdge(mass, kerbs, island[30], island[31], island[32]);
  const south = roads.find(r => r.id === 624554691).pts;
  courses.push(...southPlatform(avenues, stops, edge, asphalt, mass, shrubs, shadows));
  // Reconnect the two end landings to the Posey approach.
  walks.shape([[406, 97], [411.6, 99.2], [412.6, 101.9], [409.42, 103.7], [405, 103]]);
  walks.shape([[401, 91.4], [403.96, 89.44], [406.95, 88.53], [410, 95.6]]);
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
  northWalk(avenues, stops, mass, kerbs);
  for (const [i, j] of [[4, 5], [5, 6]]) {
    const { point, length } = edgeFrame(loop[i], loop[j]);
    white.ribbon([point(2.1, 2.54), point(length - 2.1, 2.54)], 0.115, false);
  }

  // Return the platform paving to the boulevard around the small
  // arrival hall. The street edge tapers with the extra turn lane.
  const { right } = carriagewayEdges(roads.find(r => r.id === 1477357010));
  const bank = right.filter(at => at(0)[1] > 123 && at(0)[1] < 168);
  sidewalkCurb(mass, bank, 0.32);
  const street = bank.map(at => at(0));
  brick.shape([...street, [254, 120.3], [274, 126], [287, 124], [288, 139],
    [312, 154], [298, 170]]);
  const court = arrivalCourt(avenues, bank, paths, edge, mass, kerbs);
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
  arrivalGarden(mass, shrubs, shadows, grass);
  transferGarden(stops, mass, shrubs, shadows, avenues.landings);
  // Stagger the crowns along the back walk and leave both landings open.
  for (const [a, b] of [[[325, 162], [351, 152.7]], [[360, 149.5], [389, 139.2]]]) {
    const { length, point } = edgeFrame(a, b);
    const n = Math.ceil(length / .96);
    for (let i = 0; i < n; i++) {
      const [x, z] = point(length * i / n, .19 * Math.sin(i * 2.3));
      const h = .38 + .13 * Math.cos(1.64 * i);
      shrubs.add(new THREE.IcosahedronGeometry(1, 1).scale(.67, h, .63), x, STREET + h * .62, z, 2.4 * i);
      shadows.disc(x, STREET, z, .48, .57, .55);
    }
  }
  return { plates, concrete: busPaving(loop, south, court.lip, courses), paveIsland(slabs) {
    boardingPavers(slabs, courses);
    platformPaving(slabs, edgeFrame(ring[32], ring[16]), ring);
    shelterApron(slabs, edgeFrame(shelter[1], shelter[6]));
    court.pave(slabs);
  } };
}
