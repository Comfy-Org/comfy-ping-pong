import * as THREE from 'three';
import { castStone, poolPlume, granite, planting, pool, galleryShrubs, globe, aluminium, ribbed, flagColors, flagCloth, aeration, bronze, FRONTAGE } from '../materials.js';
import { stairLawn } from '../PlazaApproach.js';
import { STREET } from './Podium.js';
import { northGarden } from './NorthPlaza.js';
import { exhibition } from './ExhibitionCanopy.js';
import { garageVerge } from './ScopeGarage.js';
import { flagCovers, flagMount, globeStandard } from './PlazaFittings.js';
import { jetStream, jetSpray } from './PoolJets.js';
import { COPING_DEPTH, treeWell } from './PlazaStone.js';
import { tuft } from '../props/MonticelloPlanters.js';
import { Parts } from './parts.js';
import { Terrace, podiumLights, hallLanding, poolTerrace, seatApron, flagWalk, exhibitionGrove, terracePaving, westTerrace, arenaLanding, SEAT_PITCH, POOL_STEP, POOL_APRON, FLAG_COUNT, FLAG_SPACING } from './Terrace.js';
import { BENCH_DEPTH } from '../props/ChryslerBenches.js';
import { Flat } from '../geometry.js';

const TAU = Math.PI * 2;
const LEVEL = 0.33;

// Fit the overflow grilles to individual stones, clear of the joints.
// The bottom of each bronze throat disappears below the waterline.
function overflow(courses, x, z, metal, trim) {
  const width = courses[0].length - 2 * COPING_DEPTH, depth = courses[1].length;
  for (const [end, { length, span }] of courses.entries()) {
    const count = Math.round(length / span);
    const turn = end ? Math.PI / 2 : 0;
    const offset = (end ? width : depth) / 2;
    const grilles = Math.round(count / 5);
    for (let i = 0; i < grilles; i++) {
      const stone = Math.floor((i + 0.5) * count / grilles);
      const u = (stone + 0.5) * span - length / 2;
      for (const sign of [-1, 1]) {
        const cx = x + (end ? sign * offset : u), cz = z + (end ? u : sign * offset);
        function piece(batch, along, inward, h, w, height, d) {
          batch.box(w, height, d, cx + (end ? -sign * inward : along), LEVEL + h,
            cz + (end ? along : -sign * inward), turn);
        }
        piece(metal, 0, 0.004, -0.012, 0.58, 0.074, 0.012);
        piece(trim, 0, 0.021, 0.062, 0.61, 0.012, 0.05);
        for (let j = -3; j <= 3; j++) piece(trim, j * 0.096, 0.017, -0.012, 0.012, 0.074, 0.038);
      }
    }
  }
  return { width, depth };
}

// Tight rows along the inner face carry the wet shadow under
// the coping. Leave the main reflecting apron broad and still.
function reflectingPool(w, d, a, b) {
  const g = new THREE.PlaneGeometry(2, 2, 52, 36);
  const { position, uv } = g.attributes;
  const colors = [];
  function margin(t, span) {
    // Ease the grid towards each wall, finishing 2 cm under the stone.
    return (span / 2 + 0.02) * t * (1.5 - 0.5 * t * t);
  }
  for (let i = 0; i < position.count; i++) {
    const x = margin(position.getX(i), w), z = margin(position.getY(i), d);
    position.setXY(i, x, z);
    const u = Math.abs(x), v = Math.abs(z);
    const edge = Math.min(w * 0.5 - u, d * 0.5 - v);
    const wake = Math.max(u - a, v - b) + 1.14;
    const scatter = Math.exp(-wake * wake / 2.7);
    const light = THREE.MathUtils.smoothstep(edge, 0, 1.95);
    // Shade under the lip and a broad, lighter aquamarine return
    // below the aerated water. Only the normal field moves over it.
    colors.push(0.16 + 0.48 * light + scatter, 0.24 + 0.83 * light + 1.3 * scatter,
      0.31 + 1.28 * light + 0.97 * scatter);
    uv.setXY(i, x / 4.8, z / 4.8);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  const surface = new THREE.Mesh(g, pool());
  surface.name = 'Reflecting pool';
  surface.rotation.x = -Math.PI / 2;
  surface.receiveShadow = true;
  return surface;
}

function fountain(group, x, z, w, d, trim, courses, dark) {
  const streams = new Parts(), nozzles = new Parts(), froth = new Parts();
  const jets = [];
  const a = w * 0.32, b = d * 0.295;
  const { width, depth } = overflow(courses, x, z, nozzles, trim);
  const surface = reflectingPool(width, depth, a, b);
  surface.position.set(x, LEVEL, z);
  group.add(surface);
  // Give the plume and the spray the same ballistic path, including
  // the drop from the nozzle to the waterline. The streams open into
  // plumes near the crest and break up on the way down.
  function jet(cx, cz, dx, dz, peak, range) {
    const rise = 0.21;
    const duration = Math.sqrt(2 * peak / 9.81) + Math.sqrt(2 * (peak + rise) / 9.81);
    const height = 9.81 * duration ** 2 / 8;
    const size = 0.45 + 0.06 * peak;
    const stream = { cx, cz, dx, dz, height, range, rise, size };
    jets.push(stream);
    // A straight, dark standpipe with a narrow foot and brass bell.
    nozzles.add(new THREE.CylinderGeometry(0.047, 0.049, rise, 12), cx, LEVEL + rise / 2, cz);
    nozzles.add(new THREE.CylinderGeometry(0.055, 0.082, 0.038, 12), cx, LEVEL + 0.015, cz);
    trim.add(new THREE.CylinderGeometry(0.064, 0.051, 0.069, 12), cx, LEVEL + rise - 0.035, cz);
    trim.add(new THREE.CylinderGeometry(0.069, 0.069, 0.015, 12), cx, LEVEL + rise - 0.012, cz);
    jetStream(streams, stream, LEVEL, jets.length);
    froth.add(new THREE.PlaneGeometry(size * 3.9, size * 5.1).rotateX(-Math.PI / 2),
      cx + dx * range, LEVEL + 0.011, cz + dz * range, Math.atan2(dx, dz));
  }
  // Keep the outer curtain below the gallery transom from the flag
  // walk. A wide, still margin picks up the dome and colonnade.
  for (const side of [-1, 1]) {
    for (const alongX of [false, true]) {
      const half = (alongX ? a : b) - 0.52;
      const count = Math.round(half * 2 / 1.04) + 1;
      for (let i = 0; i < count; i++) {
        const u = 2 * i / (count - 1) - 1;
        const cx = x + (alongX ? half * u : side * a);
        const cz = z + (alongX ? side * b : half * u);
        const crest = 1 - u * u;
        const peak = 1.56 + 0.54 * crest + 0.18 * Math.sin(i * 2.31 + side);
        const range = 0.83 + 0.42 * crest + 0.32 * Math.cos(i * 2.7);
        jet(cx, cz, alongX ? 0 : -side, alongX ? -side : 0, peak, range);
      }
    }
    for (let i = -6; i <= 6; i++) {
      jet(x + i * 1.03, z + side * 1.32, 0, -side, 2.94 - 0.025 * i * i, 1.14);
    }
  }
  // Keep the nozzle triangles first in the shared granite draw, ahead
  // of the basin courses, flag mounts and seat walls.
  dark.list.unshift(...nozzles.list);
  const water = streams.mesh(poolPlume(), 'Fountain jets', { keepIndex: true });
  water.castShadow = false;
  const churn = froth.mesh(aeration(), 'White water');
  churn.castShadow = false;
  // Keep the two transparent water layers interleaved with the
  // expanding rings and spray from either side of the pool.
  churn.renderOrder = 1;
  water.renderOrder = 3;
  group.add(churn, water);
  const updateSpray = jetSpray(group, jets, LEVEL);
  const { uv } = surface.geometry.attributes;
  uv.setUsage(THREE.DynamicDrawUsage);
  const still = uv.array.slice();
  function update(time) {
    const du = (time * 0.021) % 1, dv = (time * 0.034) % 1;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, still[2 * i] + du, still[2 * i + 1] + dv);
    uv.needsUpdate = true;
    updateSpray(time);
  }
  return { surface, update };
}

// A shared grid for the row of cloth flags. Pin each hoist to its staff,
// propagating the gust along the free edge with a little sag at the tip.
function flags(group, { poles, trim, dark }, shadows, barrier, x, z) {
  // Narrow strips for the woven hoist and doubled hems, all in the
  // same moving mesh so the stitched edges follow the cloth.
  const across = [0, 0.026, 0.031, ...Array.from({ length: 11 }, (_, i) => (i + 1) / 12), 0.98, 1];
  const drop = [0, 0.024, ...Array.from({ length: 5 }, (_, i) => (i + 1) / 6), 0.976, 1];
  const count = FLAG_COUNT, cols = across.length - 1, rows = drop.length - 1;
  const tape = new THREE.Color(FRONTAGE.lintel);
  const colors = [], indices = [], mounts = [];
  for (let i = 0; i < count; i++) {
    const px = x + (i - (count - 1) / 2) * FLAG_SPACING;
    flagMount(poles, trim, dark, px, z);
    if (i) flagCovers(poles, dark, px - FLAG_SPACING / 2, z, FLAG_SPACING);
    poles.add(new THREE.CylinderGeometry(0.047, 0.096, 10.6, 16), px, 5.3, z);
    poles.add(new THREE.SphereGeometry(0.115, 8, 5), px, 10.64, z);
    barrier(px, z, 0.21, 0.21, 'post');
    shadows.disc(px, 0, z, 0.274, 0.41, 0.52, 32, 0.003);
    mounts.push(px);
    const color = new THREE.Color(flagColors[i % flagColors.length]);
    for (let r = 0; r <= rows; r++) for (let c = 0; c <= cols; c++) {
      const a = colors.length / 3;
      const tint = c < 2 ? tape : color;
      const shade = c === cols || !r || r === rows ? 0.64 : 1;
      colors.push(tint.r * shade, tint.g * shade, tint.b * shade);
      if (c && r) indices.push(a - cols - 2, a - 1, a, a, a - cols - 1, a - cols - 2);
    }
  }
  const g = new THREE.BufferGeometry();
  const pos = new THREE.BufferAttribute(new Float32Array(colors.length), 3).setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('position', pos);
  g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  g.setIndex(indices);
  const mesh = new THREE.Mesh(g, flagCloth());
  mesh.name = 'Plaza flags';
  mesh.castShadow = true;
  group.add(mesh);
  return (time) => {
    let i = 0;
    for (const px of mounts) {
      const gust = time * 3.7 - px * 0.53;
      const wind = 0.4 + 0.14 * Math.cos(gust * 0.35);
      // Integrate along each row at fixed arc length. A gust rolls
      // the fabric without stretching the fly away from the hoist.
      for (const v of drop) {
        let fx = px + 0.061, fy = 10.38 - v * 1.28, fz = z;
        pos.setXYZ(i++, fx, fy, fz);
        for (let c = 1; c <= cols; c++) {
          const u = (across[c] + across[c - 1]) / 2;
          const length = 1.94 * (across[c] - across[c - 1]);
          const curl = Math.sin(7 * u - gust + v);
          const yaw = wind + 0.5 * curl + 0.19 * u * Math.sin(14 * u - 1.43 * gust + v);
          const fall = 0.21 + 0.2 * u + 0.115 * curl;
          const reach = length * Math.cos(fall);
          fx += reach * Math.cos(yaw);
          fy -= length * Math.sin(fall);
          fz += reach * Math.sin(yaw);
          pos.setXYZ(i++, fx, fy, fz);
        }
      }
    }
    pos.needsUpdate = true;
    g.computeVertexNormals();
  };
}

function exhibitionApron(paving) {
  // Carry the octagonal clay apron between the two stone landings.
  // Joint the border in line with the stair cheeks and entrance bays.
  const { stairs, start, end, point: edge, landing } = exhibition;
  const border = 0.42, back = -landing - border / 2;
  const [first, last] = stairs;
  const a = first.t - first.width / 2 - border / 2, b = last.t + last.width / 2 + border / 2;
  paving.brick.shape([edge(a), edge(b), edge(b, back), edge(a, back)]);
  // Turn the stone band from each stair head into the grove. Pull
  // both corners in before the first tree wells and close the frame
  // on the line of the cross aisle between the octagonal aprons.
  for (const [stair, side] of [[first, -1], [last, 1]]) {
    const half = stair.width / 2 + border / 2;
    const at = (u, d) => edge(stair.t + side * u, -d);
    const path = [at(half, 0), at(half, landing), at(2.22, 4.9), at(2.22, 7.5),
      at(-2.22, 7.5), at(-2.22, 4.9), at(-half, landing)];
    paving.brick.shape([...path, at(-half, 0)]);
    paving.slabs.ribbon(path, border, false);
    paving.seams.ribbon(path, .026, false);
    for (const sign of [-1, 1]) {
      for (const d of [1.17, 2.34, 5.8, 6.65]) {
        const x = sign * (d < landing ? half : 2.22);
        paving.seams.ribbon([at(x - border / 2, d), at(x + border / 2, d)], .022, false);
      }
    }
  }
  const frame = [edge(start - border / 2, back), edge(end + border / 2, back)];
  paving.slabs.ribbon(frame, border, false);
  paving.seams.ribbon(frame, .032, false);
  for (const t of [start - border / 2, end + border / 2]) {
    paving.slabs.ribbon([edge(t), edge(t, back)], border, false);
  }
  // Set the four bay thresholds into the clay, with the stone course
  // against the parapet and a clear landing at either stair.
  paving.slabs.ribbon([edge(start, -0.49), edge(end, -0.49)], 0.52, false);
  for (let i = 0; i <= 16; i++) {
    const t = start + (end - start) * i / 16;
    if (i % 4 === 0) {
      paving.slabs.ribbon([edge(t, back), edge(t, -0.75)], 0.21, false);
    } else {
      paving.seams.ribbon([edge(t, -0.75), edge(t, -0.23)], 0.018, false);
    }
    paving.seams.ribbon([edge(t, back - border / 2), edge(t, i % 4 ? -landing : -0.22)], 0.026, false);
  }
}

// The evergreen border under the west retaining wall turns onto the
// grand stair wing. Keep it against the two inner edges of the lawn,
// opening out to grass between the trunks and the diagonal walk.
function stairBorder(shrubs, shadows) {
  const edge = stairLawn.slice(8, 19);
  const span = edge.slice(1).reduce((s, [x, z], i) => s + Math.hypot(x - edge[i][0], z - edge[i][1]), 0);
  let run = 0;
  for (let i = 1; i < edge.length; i++) {
    const [x, z] = edge[i - 1], [u, v] = edge[i];
    const length = Math.hypot(u - x, v - z);
    const dx = (u - x) / length, dz = (v - z) / length;
    const turn = Math.atan2(-dz, dx);
    const count = Math.max(1, Math.round(length / 1.08));
    for (let j = 0; j < count; j++) {
      const t = (j + 0.5) * length / count;
      const phase = run + t;
      const taper = Math.min(1, phase / 3, (span - phase) / 3);
      for (const row of [0, 1]) {
        const d = 0.74 + row * (0.6 + 0.25 * Math.sin(phase * 0.74));
        const a = x + dx * (t + 0.24 * row) - dz * d;
        const b = z + dz * (t + 0.24 * row) + dx * d;
        const h = (0.2 + taper * (row ? 0.12 : 0.37)) * (1 + 0.16 * Math.cos(phase * 2.5));
        const crown = new THREE.IcosahedronGeometry(1, 1).rotateY(phase).scale(0.75, h, 0.58);
        shrubs.add(crown, a, STREET + h * 0.59, b, turn);
        shadows.pad(a, STREET, b, 1.12, 0.85, turn, 0.57, 0.48);
      }
    }
    run += length;
  }
}

/** Fit the pool to the rectangular opening in the OSM paving. The other
 * opening is the arena. Leave the walks between the pool and both venues free. */
export function buildScopePlaza(plaza, arena, shadows, benches) {
  const opening = plaza.holes.find((h) => h.length === 4);
  if (!opening) return null;
  const bounds = new THREE.Box2().setFromPoints(opening.map(([x, z]) => new THREE.Vector2(x, z)));
  const { x, y: z } = bounds.getCenter(new THREE.Vector2());
  const { x: w, y: d } = bounds.getSize(new THREE.Vector2());
  const group = new THREE.Group();
  group.name = 'Scope Plaza gardens';
  const stone = new Parts(), dark = new Parts(), green = new Parts();
  const bands = new Flat();
  const shrubs = new Parts();
  const colliders = [], trees = [];
  const barrier = (x, z, w, d, name) => colliders.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2, name });
  const terrace = new Terrace();
  const flagsZ = 84.4;
  // Flush sawn stone follows the toes of the arena. Six stones to
  // each bay with a narrow aggregate border outside the last joint.
  const point = arena && ((i, d) => [arena.centre.x + (arena.reach + d) * Math.cos(i * TAU / 144),
    arena.centre.z + (arena.reach + d) * Math.sin(i * TAU / 144)]);
  const trim = new Parts();
  const paving = terracePaving(x, z, w, d, flagsZ, shadows, point, trim, terrace.stone);
  exhibitionApron(paving);
  garageVerge(paving, point);
  if (arena) {
    westTerrace(plaza.ring, point, paving);
    arenaLanding(arena, point, paving);
    for (let i = 0; i < 144; i++) {
      const strip = (flat, a, b) => flat.shape([point(i, a), point(i + 1, a), point(i + 1, b), point(i, b)]);
      strip(bands, 1.84, 2.49);
      strip(paving.slabs, 1.91, 2.42);
      paving.seams.ribbon([point(i, 1.91), point(i, 2.42)], i % 3 ? 0.023 : 0.048, false);
    }
  }
  const courses = poolTerrace(x, z, w, d, terrace, dark, shadows);
  barrier(x, z, w - 0.3, d - 0.3, 'pool');
  const landing = hallLanding(terrace);
  const groundAt = (px, pz) => {
    const outside = Math.max(Math.abs(px - x) - w / 2, Math.abs(pz - z) - d / 2);
    return outside <= POOL_APRON ? POOL_STEP : landing(px, pz);
  };
  const poles = new Parts(), lamps = new Parts();
  const basin = fountain(group, x, z, w, d, trim, courses, dark);
  const wave = flags(group, { poles, trim, dark }, shadows, barrier, x, flagsZ);
  const update = (time) => {
    basin.update(time);
    wave(time);
  };
  update(0);

  const planters = new Parts();
  const tree = (px, pz, size = 1, clearance = 0, options) => {
    trees.push({ id: -1 - trees.length, at: [px, pz], size, clearance, spreading: true, ...options });
  };
  const planter = (px, pz, outer) => {
    treeWell({ planters, dark, stone: terrace.stone, green }, px, pz);
    barrier(px, pz, 3.25, 3.25, 'planter');
    // Small crowns above a continuous low skirt of foliage. Keep the
    // edge of the skirt inside the coping, clear of the cross aisles.
    const seed = px * 1.7 + pz * 0.86;
    tree(px, pz, (outer ? 0.72 : 0.53) + 0.085 * Math.sin(seed), 3.25 + 0.25 * Math.cos(seed));
    shrubs.add(new THREE.IcosahedronGeometry(1, 1).scale(1.23, 0.47, 1.23), px, 1.06, pz, seed);
    for (let i = 0; i < 9; i++) {
      const a = seed + i * TAU / 9;
      const h = 0.34 + 0.09 * Math.cos(4 * a);
      const lobe = new THREE.IcosahedronGeometry(1, 1).scale(0.45, h, 0.4);
      shrubs.add(lobe, px + 0.77 * Math.cos(a), 0.99 + h * 0.31, pz + 0.77 * Math.sin(a), a);
      // Fold strap leaves into the scallops between crowns. Keep the
      // outer tips inside the stone rim and vary the bloom by tree.
      const t = a + Math.PI / 9, size = 0.32 + 0.049 * Math.sin(5 * t);
      const bloom = i % 3 === 0 ? flagColors[Math.cos(seed) > 0 ? 3 : 4] : null;
      tuft(terrace.flowers, px + 1.146 * Math.cos(t), 0.835, pz + 1.146 * Math.sin(t), size, t, bloom);
    }
  };
  // Low, stepped planting beds along Charlotte. Gaps line up with the
  // mapped stairs from the sidewalk and the central approach to the water.
  const bed = (px, pz, width, depth) => {
    terrace.bed(px, pz, width, depth, { dark, green, shrubs, shadows, planters });
    barrier(px, pz, width, depth, 'planter');
  };
  const gardenLights = [[22.5, 49, true], [22.5, 84, true]];
  // Paired groves flank the walk to the hall, leaving the axis clear.
  for (const side of [-1, 1]) {
    const pz = side < 0 ? 47 : 86;
    // Pair seats under the three trees. Keep the back of the south
    // bed as a seat wall where the Charlotte planting comes up to it.
    const faces = side < 0 ? [-1, 1] : [-1];
    const offset = side < 0 ? 0 : BENCH_DEPTH / 2;
    terrace.bed(32, pz + offset, 22, 7.2 - faces.length * BENCH_DEPTH,
      { dark, green, shrubs, planters, shadows }, faces);
    barrier(32, pz, 22, 7.2, 'planter');
    for (const face of faces) seatApron(32, pz + face * 3.6, face, paving, shadows);
    // Low spreading, multi-stem trees make a single canopy over each
    // seat wall. Keep the stems inside the bed and the centre aisle open.
    for (const px of [32 - SEAT_PITCH, 32, 32 + SEAT_PITCH]) {
      const lamp = px < 32 ? gardenLights[side < 0 ? 0 : 1] : null;
      tree(px, pz, 0.87, 3.52, { grove: true, lamp });
      for (const face of faces) {
        for (const dx of [-1.38, 1.38]) benches.push([px + dx, pz + face * 3.6, face]);
      }
    }
  }
  bed(-62, 35, 5.7, 20);
  for (const pz of [29, 35, 41]) tree(-62, pz);
  bed(45, 92, 22, 4.4);
  for (const [px, pz, width, depth] of [[-27, 93, 26, 3.7], [0, 93.3, 19, 3.3]]) {
    bed(px, pz, width, depth);
    flagWalk(paving, shadows, px, pz - depth / 2, width, x, flagsZ);
  }

  const lawns = new Flat().shape(stairLawn);
  stairBorder(shrubs, shadows);
  exhibitionGrove(paving, shadows, arena, planter);

  // Shade trees stop at the ends of the stepped beds. Leave the
  // view across all three landings open from the Bute crossing.
  for (const [px, pz, size] of [[-81, 19, 1.18], [-79, 28, 1.37], [-77.5, 37, 1.26],
    [-71.5, 83, 1.32], [-70, 91, 1.21]]) {
    tree(px, pz, size, 3.48, { boulevard: { verge: true, radius: 0.83, turn: 0 } });
  }

  // The row beside the garage follows the diagonal retaining wall
  // at street level. Stagger the outer crowns where the verge widens.
  for (const [px, pz, size] of [[68, 12.34, 0.91], [73.7, 10.6, 1.12],
    [80.6, 8.38, 1.22], [87, 5.83, 1.15], [93.4, 2.6, 1.31],
    [99.7, 0.05, 1.19], [105.1, -1.53, 1.02], [103.8, 3.1, 0.95]]) {
    tree(px, pz, size, 4.24);
  }

  northGarden(plaza, paving, { terrace, dark, planters, green, shrubs }, tree, STREET);

  // Repeat the Monticello globe standards in the two planters framing
  // the approach to Chrysler Hall. Their bases sit inside the seat walls.
  for (const [px, pz, inBed] of [...podiumLights, ...gardenLights]) {
    shadows.disc(px, 0, pz, 0.44, 1.54, 0.65);
    globeStandard({ stone, trim, dark, lamps }, px, pz, inBed);
    if (!inBed) barrier(px, pz, 0.85, 0.85, 'post');
  }
  group.add(planters.mesh(ribbed(), 'Fluted planters'),
    trim.mesh(bronze(), 'Plaza bronze fittings'), poles.mesh(aluminium(), 'Fountain flagpoles'), lamps.mesh(globe(), 'Podium globes'));
  terrace.build(group);
  group.add(shrubs.mesh(galleryShrubs(), 'Plaza hedges'), stone.mesh(castStone(), 'Plaza light standards'),
    dark.mesh(granite(), 'Basin and seat walls'), green.mesh(planting(), 'Garden beds'));
  return { group, colliders, trees, bands, lawns, paving, groundAt, update, surface: basin.surface };
}
