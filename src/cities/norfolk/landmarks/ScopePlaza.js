import * as THREE from 'three';
import { concrete, foam, granite, planting, pool, spray, ripples, galleryShrubs, globe, aluminium, ribbed, flagColors, flagCloth, aeration, bronze, FRONTAGE } from '../materials.js';
import { STREET } from './Podium.js';
import { northGarden } from './NorthPlaza.js';
import { exhibition } from './ExhibitionCanopy.js';
import { garageVerge } from './ScopeGarage.js';
import { flagMount, globeSocket } from './PlazaFittings.js';
import { treeWell } from './PlazaStone.js';
import { Parts } from './parts.js';
import { Terrace, podiumLights, poolTerrace, seatApron, flagWalk, groveAisle, grovePaving, groveCourses, terracePaving, SEAT_PITCH, POOL_STEP, POOL_APRON, FLAG_COUNT, FLAG_SPACING } from './Terrace.js';
import { BENCH_DEPTH } from '../props/ChryslerBenches.js';
import { Flat } from '../geometry.js';

const TAU = Math.PI * 2;
const LEVEL = 0.33;

// The outer rectangle of risers encloses a second, smaller rectangle
// of white water. Keep the broad reflecting apron clear on all sides.
function reflectingPool(w, d, a, b) {
  const g = new THREE.PlaneGeometry(w - 1.4, d - 1.4, 48, 32);
  const { position, uv } = g.attributes;
  const colors = [];
  for (let i = 0; i < position.count; i++) {
    const u = Math.abs(position.getX(i)), v = Math.abs(position.getY(i));
    const edge = Math.min(w * 0.5 - u, d * 0.5 - v);
    const wake = Math.max(u - a, v - b) + 0.94;
    const scatter = Math.exp(-wake * wake / 2.7);
    const light = THREE.MathUtils.smoothstep(edge, 0.67, 2.8);
    // Shade under the lip and a broad, lighter aquamarine return
    // below the aerated water. Only the normal field moves over it.
    colors.push(0.41 + 0.38 * light + scatter, 0.47 + 0.62 * light + 1.3 * scatter,
      0.54 + 0.71 * light + 0.97 * scatter);
    uv.setXY(i, position.getX(i) / 8, position.getY(i) / 8);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  const surface = new THREE.Mesh(g, pool());
  surface.name = 'Reflecting pool';
  surface.rotation.x = -Math.PI / 2;
  surface.receiveShadow = true;
  return surface;
}

function fountain(group, x, z, w, d, trim) {
  const streams = new Parts(), nozzles = new Parts(), froth = new Parts();
  const jets = [], splash = [];
  const a = w * 0.32, b = d * 0.295;
  const surface = reflectingPool(w, d, a, b);
  surface.position.set(x, LEVEL, z);
  group.add(surface);
  // Give the solid core and the spray the same ballistic path, including
  // the drop from the nozzle to the waterline. The streams open into
  // plumes near the crest and break up on the way down.
  function jet(cx, cz, dx, dz, peak, range) {
    const rise = 0.18;
    const duration = Math.sqrt(2 * peak / 9.81) + Math.sqrt(2 * (peak + rise) / 9.81);
    const height = 9.81 * duration ** 2 / 8;
    jets.push({ cx, cz, dx, dz, height, range, rise, duration });
    // Flared feet break the waterline. The two compression rings
    // frame the tapered riser beneath each stream.
    nozzles.add(new THREE.CylinderGeometry(0.102, 0.136, 0.05, 12), cx, LEVEL + 0.018, cz);
    nozzles.add(new THREE.CylinderGeometry(0.052, 0.075, rise, 12), cx, LEVEL + rise / 2, cz);
    trim.add(new THREE.CylinderGeometry(0.085, 0.093, 0.034, 12), cx, LEVEL + 0.058, cz);
    trim.add(new THREE.CylinderGeometry(0.062, 0.068, 0.028, 12), cx, LEVEL + rise - 0.015, cz);
    const start = new THREE.Vector3(cx, LEVEL + rise, cz);
    const end = new THREE.Vector3(cx + dx * range, LEVEL, cz + dz * range);
    const control = start.clone().lerp(end, 0.5).setY(LEVEL + rise / 2 + 2 * height);
    const curve = new THREE.QuadraticBezierCurve3(start, control, end);
    const tube = new THREE.TubeGeometry(curve, 16, 0.045, 5);
    const { position, normal } = tube.attributes;
    const offset = new THREE.Vector3();
    for (let i = 0; i < position.count; i++) {
      const h = (position.getY(i) - LEVEL) / height;
      offset.fromBufferAttribute(normal, i).multiplyScalar(0.065 * h ** 3);
      position.setXYZ(i, position.getX(i) + offset.x, position.getY(i) + offset.y, position.getZ(i) + offset.z);
    }
    streams.add(tube);
    const size = 0.45 + 0.06 * peak;
    splash.push([end.x, end.z, size]);
    froth.add(new THREE.PlaneGeometry(size * 3.9, size * 5.1).rotateX(-Math.PI / 2),
      end.x, LEVEL + 0.011, end.z, Math.atan2(dx, dz));
    streams.add(new THREE.SphereGeometry(size * 0.51, 7, 4).scale(1, 0.41, 1), end.x, LEVEL, end.z);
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
        const peak = 0.93 + 0.57 * crest + 0.14 * Math.sin(i * 2.31 + side);
        jet(cx, cz, alongX ? 0 : -side, alongX ? -side : 0, peak, 0.46 + 0.34 * crest);
      }
    }
    for (let i = -6; i <= 6; i++) {
      jet(x + i * 1.03, z + side * 1.32, 0, -side, 2.73 - 0.032 * i * i, 0.76);
    }
  }
  group.add(nozzles.mesh(granite(), 'Pool nozzles'));
  const water = streams.mesh(foam(), 'Fountain jets');
  water.castShadow = false;
  const churn = froth.mesh(aeration(), 'White water');
  churn.castShadow = false;
  group.add(churn);
  const count = 56 * jets.length;
  const geom = new THREE.BufferGeometry();
  const pos = new THREE.BufferAttribute(new Float32Array(3 * count), 3).setUsage(THREE.DynamicDrawUsage);
  geom.setAttribute('position', pos);
  const drops = new THREE.Points(geom, spray());
  drops.name = 'Fountain spray';
  const rings = new THREE.InstancedMesh(new THREE.RingGeometry(0.962, 1, 32).rotateX(-Math.PI / 2), ripples(), 2 * splash.length);
  rings.name = 'Expanding ripples';
  rings.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const m = new THREE.Matrix4();
  // Transparent layers must keep their order from both sides of the pool.
  churn.renderOrder = 1;
  rings.renderOrder = 2;
  water.renderOrder = 3;
  drops.renderOrder = 4;
  group.add(water, drops, rings);
  // Fixed offsets for each droplet, so a held view can always show the same instant.
  const seeds = Array.from({ length: count }, (_, i) => ({
    phase: (i * 0.618034) % 1, dx: Math.sin(i * 27.1), dz: Math.cos(i * 43.7), rise: 0.85 + 0.3 * ((i * 0.371) % 1),
  }));
  const { uv } = surface.geometry.attributes;
  uv.setUsage(THREE.DynamicDrawUsage);
  const still = uv.array.slice();
  function update(time) {
    const du = (time * 0.021) % 1, dv = (time * 0.034) % 1;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, still[2 * i] + du, still[2 * i + 1] + dv);
    uv.needsUpdate = true;
    for (let i = 0; i < count; i++) {
      const j = jets[i % jets.length], seed = seeds[i];
      const t = (time / j.duration + seed.phase) % 1;
      const r = t * j.range;
      const drift = t * (0.24 + 0.092 * j.height);
      pos.setXYZ(i, j.cx + j.dx * r + drift * seed.dx, LEVEL + (j.rise + 4 * j.height * seed.rise * t) * (1 - t), j.cz + j.dz * r + drift * seed.dz);
    }
    pos.needsUpdate = true;
    for (let i = 0; i < rings.count; i++) {
      const [px, pz, size] = splash[Math.floor(i / 2)];
      const phase = (time * 0.56 + (i % 2) / 2 + Math.floor(i / 2) * 0.29) % 1;
      const r = size * (0.53 + 1.77 * phase);
      rings.setMatrixAt(i, m.makeScale(r, 1, r).setPosition(px, LEVEL + 0.016, pz));
    }
    rings.instanceMatrix.needsUpdate = true;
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
    poles.add(new THREE.CylinderGeometry(0.047, 0.096, 10.6, 8), px, 5.3, z);
    poles.add(new THREE.SphereGeometry(0.115, 8, 5), px, 10.64, z);
    barrier(px, z, 0.21, 0.21, 'post');
    shadows.disc(px, 0, z, 0.2, 0.46, 0.58, 24, 0.008);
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
  const frame = [edge(a), edge(a, back), edge(b, back), edge(b)];
  paving.slabs.ribbon(frame, border, false);
  paving.seams.ribbon(frame, 0.032, false);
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
  const paving = terracePaving(x, z, w, d, flagsZ, shadows);
  exhibitionApron(paving);
  // Flush sawn stone follows the toes of the arena. Six stones to
  // each bay with a narrow aggregate border outside the last joint.
  const point = arena && ((i, d) => [arena.centre.x + (arena.reach + d) * Math.cos(i * TAU / 144),
    arena.centre.z + (arena.reach + d) * Math.sin(i * TAU / 144)]);
  garageVerge(paving, point);
  if (arena) {
    const { centre, reach } = arena;
    // Two stone joints run out between the rows of trees to St Paul's.
    groveAisle(paving, centre, reach + 2.42);
    paving.slabs.ribbon([point(-13, 2.42), [76.35, -78.9]], 0.32, false);
    for (let i = 0; i < 144; i++) {
      const strip = (flat, a, b) => flat.shape([point(i, a), point(i + 1, a), point(i + 1, b), point(i, b)]);
      strip(bands, 1.84, 2.49);
      strip(paving.slabs, 1.91, 2.42);
      paving.seams.ribbon([point(i, 1.91), point(i, 2.42)], i % 3 ? 0.023 : 0.048, false);
    }
  }
  poolTerrace(x, z, w, d, terrace, dark, shadows);
  barrier(x, z, w - 0.3, d - 0.3, 'pool');
  const groundAt = (px, pz) => {
    const outside = Math.max(Math.abs(px - x) - w / 2, Math.abs(pz - z) - d / 2);
    return outside <= POOL_APRON ? POOL_STEP : 0;
  };
  const poles = new Parts(), lamps = new Parts(), trim = new Parts();
  const basin = fountain(group, x, z, w, d, trim);
  const wave = flags(group, { poles, trim, dark }, shadows, barrier, x, flagsZ);
  const update = (time) => {
    basin.update(time);
    wave(time);
  };
  update(0);

  const planters = new Parts();
  const tree = (px, pz, size = 1, clearance = 0, grove = false) => {
    trees.push({ id: -1 - trees.length, at: [px, pz], size, clearance, spreading: true, grove });
  };
  const wells = [];
  const planter = (px, pz) => {
    wells.push([px, pz]);
    grovePaving(paving, shadows, px, pz);
    treeWell({ planters, dark, stone: terrace.stone, green }, px, pz);
    barrier(px, pz, 3.25, 3.25, 'planter');
    // Small crowns above a continuous low skirt of foliage. Keep the
    // edge of the skirt inside the coping, clear of the cross aisles.
    const seed = px * 1.7 + pz * 0.86;
    tree(px, pz, 0.43 + 0.09 * Math.sin(seed), 2.77 + 0.31 * Math.cos(seed));
    shrubs.add(new THREE.IcosahedronGeometry(1, 1).scale(1.23, 0.47, 1.23), px, 1.06, pz, seed);
    for (let i = 0; i < 9; i++) {
      const a = seed + i * TAU / 9;
      const h = 0.34 + 0.09 * Math.cos(4 * a);
      const lobe = new THREE.IcosahedronGeometry(1, 1).scale(0.56, h, 0.56);
      shrubs.add(lobe, px + 1.04 * Math.cos(a), 0.99 + h * 0.31, pz + 1.04 * Math.sin(a), a);
    }
  };
  // Low, stepped planting beds along Charlotte. Gaps line up with the
  // mapped stairs from the sidewalk and the central approach to the water.
  const bed = (px, pz, width, depth) => {
    terrace.bed(px, pz, width, depth, { dark, green, shrubs, shadows });
    barrier(px, pz, width, depth, 'planter');
  };
  // Paired groves flank the walk to the hall, leaving the axis clear.
  for (const side of [-1, 1]) {
    const pz = side < 0 ? 47 : 86;
    // Pair seats under the three trees. Keep the back of the south
    // bed as a seat wall where the Charlotte planting comes up to it.
    const faces = side < 0 ? [-1, 1] : [-1];
    const offset = side < 0 ? 0 : BENCH_DEPTH / 2;
    terrace.bed(32, pz + offset, 22, 7.2 - faces.length * BENCH_DEPTH,
      { dark, green, shrubs, shadows }, faces);
    barrier(32, pz, 22, 7.2, 'planter');
    for (const face of faces) seatApron(32, pz + face * 3.6, face, paving, shadows);
    // Low spreading, multi-stem trees make a single canopy over each
    // seat wall. Keep the stems inside the bed and the centre aisle open.
    for (const px of [32 - SEAT_PITCH, 32, 32 + SEAT_PITCH]) {
      tree(px, pz, 0.87, 3.52, true);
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

  // Lawn beyond the Monticello stair. The arena-side beds follow
  // the pavement and podium together in arenaGardens.
  const lawns = new Flat()
    .shape([[-82, 69], [-68, 66], [-62, 95], [-76, 95]]);
  // The planters on the St. Paul's side are a grid cut on the diagonal
  // by the street. Two cross aisles give access to the arena.
  for (const [px, first, count] of [[56, -98, 9], [64, -89, 8], [72, -71, 7], [80, -53, 5], [88, -35, 3]]) {
    for (let i = 0; i < count; i++) {
      const pz = first + i * 9 + (i >= count / 2 ? 9 : 0);
      planter(px, pz);
    }
  }

  groveCourses(paving, wells);

  // Shade trees stop at the ends of the stepped beds. Leave the
  // view across all three landings open from the Bute crossing.
  for (const [px, pz, size] of [[-81, 19, 1.46], [-79, 28, 1.68], [-77.5, 37, 1.56],
    [-71.5, 83, 1.62], [-70, 91, 1.48]]) {
    tree(px, pz, size, 4.96);
  }

  // The row beside the garage follows the diagonal retaining wall
  // at street level. Stagger the outer crowns where the verge widens.
  for (const [px, pz, size] of [[68, 12.34, 0.91], [73.7, 10.6, 1.12],
    [80.6, 8.38, 1.22], [87, 5.83, 1.15], [93.4, 2.6, 1.31],
    [99.7, 0.05, 1.19], [105.1, -1.53, 1.02], [103.8, 3.1, 0.95]]) {
    tree(px, pz, size, 4.24);
  }

  northGarden(plaza, paving, green, shrubs, tree, STREET);

  // Repeat the Monticello globe standards in the two planters framing
  // the approach to Chrysler Hall. Their bases sit inside the seat walls.
  for (const [px, pz, inBed] of [...podiumLights, [22.5, 49, true], [22.5, 84, true]]) {
    shadows.disc(px, 0, pz, 0.44, 1.54, 0.65);
    stone.pier(px, pz, 0, [[0, 0.88, 0.88], [0.7, 0.46, 0.46], [5.7, 0.34, 0.34]]);
    if (!inBed) barrier(px, pz, 0.85, 0.85, 'post');
    globeSocket(trim, dark, px, pz, 5.7, true);
    lamps.add(new THREE.SphereGeometry(0.5, 16, 10), px, 6.31, pz);
    for (let j = 0; j < 6; j++) {
      const angle = TAU * j / 6;
      stone.pier(px, pz, angle, [[3.7, 0.24, 0.22], [4.79, 0.24, 0.48, 0, 1.66], [5.01, 0.24, 0.48, 0, 1.66]]);
      const gx = px + 1.66 * Math.sin(angle), gz = pz + 1.66 * Math.cos(angle);
      globeSocket(trim, dark, gx, gz, 5.01);
      lamps.add(new THREE.SphereGeometry(0.44, 16, 10), gx, 5.56, gz);
    }
  }
  group.add(planters.mesh(ribbed(), 'Fluted planters'),
    trim.mesh(bronze(), 'Plaza bronze fittings'), poles.mesh(aluminium(), 'Fountain flagpoles'), lamps.mesh(globe(), 'Podium globes'));
  terrace.build(group);
  group.add(shrubs.mesh(galleryShrubs(), 'Plaza hedges'), stone.mesh(concrete(), 'Plaza light standards'),
    dark.mesh(granite(), 'Basin and seat walls'), green.mesh(planting(), 'Garden beds'));
  return { group, colliders, trees, bands, lawns, paving, groundAt, update, surface: basin.surface };
}
