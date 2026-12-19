import * as THREE from 'three';
import { concrete, concreteDeep, foam, granite, planting, pool, spray, ripples, hedge } from '../materials.js';
import { Parts } from './parts.js';
import { Flat } from '../geometry.js';

const TAU = Math.PI * 2;
const LEVEL = 0.49;

/** Three plumes, each surrounded by a ring of lower parabolic streams.
 * Moving drops follow the same trajectories with a little spread at the crest. */
function fountain(group, x, z) {
  const streams = new Parts();
  const jets = [], splash = [];
  for (const station of [-1, 0, 1]) {
    const cx = x + station * 11.5;
    const h = station ? 3.65 : 6.2;
    // Stagger the heights and azimuths of the inner jets so the plume
    // breaks up into spray instead of ending on a flat cap.
    splash.push([cx, z, 1.4]);
    streams.add(new THREE.SphereGeometry(0.94, 14, 6).scale(1, 0.22, 1), cx, LEVEL, z);
    for (let i = 0; i < 16; i++) {
      const a = TAU * i / 16;
      const ring = i % 2;
      const height = ring ? h * 0.48 : h * (0.91 + 0.12 * Math.cos(i * 2.8));
      const start = ring ? 1.15 : 0.06;
      const range = ring ? 3.5 : 0.42 + (i % 5) * 0.19;
      const dx = Math.cos(a), dz = Math.sin(a);
      const at = (t) => new THREE.Vector3(cx + dx * (start + range * t), LEVEL + height * 4 * t * (1 - t), z + dz * (start + range * t));
      jets.push({ cx, dx, dz, height, start, range, duration: Math.sqrt(8 * height / 9.81) });
      const curve = new THREE.QuadraticBezierCurve3(at(0), at(0.5).setY(LEVEL + height * 2), at(1));
      streams.add(new THREE.TubeGeometry(curve, 24, ring ? 0.046 : 0.073, 5));
      if (!ring) continue;
      const end = at(1);
      splash.push([end.x, end.z, 0.49]);
      streams.add(new THREE.SphereGeometry(0.33, 10, 5).scale(1, 0.34, 1), end.x, LEVEL, end.z);
    }
  }
  const water = streams.mesh(foam(), 'Fountain jets');
  water.castShadow = false;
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
  group.add(water, drops, rings);
  // Fixed offsets for each droplet, so a held view can always show the same instant.
  const seeds = Array.from({ length: count }, (_, i) => ({
    phase: (i * 0.618034) % 1, dx: Math.sin(i * 27.1), dz: Math.cos(i * 43.7), rise: 0.85 + 0.3 * ((i * 0.371) % 1),
  }));
  return (time) => {
    for (let i = 0; i < count; i++) {
      const j = jets[i % jets.length], seed = seeds[i];
      const t = (time / j.duration + seed.phase) % 1;
      const r = j.start + t * j.range;
      const drift = t * (j.start > 1 ? 0.37 : 1.25);
      pos.setXYZ(i, j.cx + j.dx * r + drift * seed.dx, LEVEL + 4 * j.height * seed.rise * t * (1 - t), z + j.dz * r + drift * seed.dz);
    }
    pos.needsUpdate = true;
    for (let i = 0; i < rings.count; i++) {
      const [px, pz, size] = splash[Math.floor(i / 2)];
      const phase = (time * 0.56 + (i % 2) / 2 + Math.floor(i / 2) * 0.29) % 1;
      const r = size * (0.53 + 1.77 * phase);
      rings.setMatrixAt(i, m.makeScale(r, 1, r).setPosition(px, LEVEL + 0.016, pz));
    }
    rings.instanceMatrix.needsUpdate = true;
  };
}

/** Fit the pool to the rectangular opening in the OSM paving. The other
 * opening is the arena. Leave the walks between the pool and both venues free. */
export function buildScopePlaza(plaza, arena) {
  const opening = plaza.holes.find((h) => h.length === 4);
  if (!opening) return null;
  const bounds = new THREE.Box2().setFromPoints(opening.map(([x, z]) => new THREE.Vector2(x, z)));
  const { x, y: z } = bounds.getCenter(new THREE.Vector2());
  const { x: w, y: d } = bounds.getSize(new THREE.Vector2());
  const group = new THREE.Group();
  group.name = 'Scope Plaza gardens';
  const stone = new Parts(), dark = new Parts(), green = new Parts();
  const bands = new Flat(), brick = new Flat();
  const shrubs = new Parts();
  const colliders = [], trees = [];
  const barrier = (x, z, w, d, name) => colliders.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2, name });
  const border = (width, depth, thickness) => {
    const a = width / 2, b = depth / 2;
    bands.ribbon([[x - a, z - b], [x + a, z - b], [x + a, z + b], [x - a, z + b], [x - a, z - b]], thickness);
  };
  border(w + 3.6, d + 3.6, 0.65);
  border(w + 5.1, d + 5.1, 0.16);
  // Paving courses pick up the pool edges, the broad stair and the
  // spacing of the bays on the drum. Keep the middle of the walk open.
  for (const side of [-1, 1]) {
    const pz = z + side * (d / 2 + 1.8);
    brick.ribbon([[x - w / 2 - 1.8, pz], [48.5, pz]], 0.44, false);
    bands.ribbon([[x + w / 2 + 2.7, pz + side * 0.69], [48.5, pz + side * 0.69]], 0.22, false);
    brick.ribbon([[x + side * (w / 2 + 1.8), z - d / 2 - 1.8], [x + side * (w / 2 + 1.8), z + d / 2 + 1.8]], 0.44, false);
  }
  if (arena) {
    const { centre, reach } = arena;
    for (let i = 0; i < 24; i++) {
      const a = (i + 0.5) * TAU / 24;
      const radial = (r) => [centre.x + r * Math.cos(a), centre.z + r * Math.sin(a)];
      bands.ribbon([radial(arena.radius), radial(reach + 2.6)], 0.42, false);
    }
    for (const r of [reach - 3.3, reach + 2.6, reach + 3.3]) {
      const points = Array.from({ length: 145 }, (_, i) => [centre.x + r * Math.cos(i * TAU / 144), centre.z + r * Math.sin(i * TAU / 144)]);
      (r > reach + 3 ? brick : bands).ribbon(points, r > reach + 3 ? 0.24 : 0.5, false);
    }
  }

  // Two walkable terraces around a low granite edge and pale overhanging coping.
  const steps = new Parts();
  steps.box(w + 1.5, 0.13, d + 1.5, x, 0, z);
  stone.box(w + 0.58, 0.13, d + 0.58, x, 0.13, z);
  dark.box(w - 0.5, 0.18, d - 0.5, x, 0.26, z);
  for (const side of [-1, 1]) {
    dark.box(w - 0.5, 0.09, 0.46, x, 0.44, z + side * (d / 2 - 0.48));
    dark.box(0.46, 0.09, d - 1.42, x + side * (w / 2 - 0.48), 0.44, z);
    stone.box(w - 0.3, 0.16, 0.62, x, 0.53, z + side * (d / 2 - 0.46));
    stone.box(0.62, 0.16, d - 1.54, x + side * (w / 2 - 0.46), 0.53, z);
  }
  barrier(x, z, w - 0.3, d - 0.3, 'pool');
  const groundAt = (px, pz) => {
    const outside = Math.max(Math.abs(px - x) - w / 2, Math.abs(pz - z) - d / 2);
    return outside <= 0.29 ? 0.26 : outside <= 0.75 ? 0.13 : 0;
  };
  const surface = new THREE.Mesh(new THREE.PlaneGeometry(w - 1.4, d - 1.4), pool());
  surface.name = 'Reflecting pool';
  surface.rotation.x = -Math.PI / 2;
  surface.position.set(x, LEVEL, z);
  surface.receiveShadow = true;
  group.add(surface);
  const jets = fountain(group, x, z);
  const uv = surface.geometry.attributes.uv;
  const update = (time) => {
    for (let i = 0; i < 4; i++) uv.setXY(i, (i % 2) * 4 + (time * 0.021) % 1, (i < 2 ? 3 : 0) + (time * 0.034) % 1);
    uv.needsUpdate = true;
    jets(time);
  };
  update(0);

  // Paired rows frame the water, with breaks along the paths to Charlotte
  // and Monticello. Additional groves wrap the open edges of the plaza.
  const tree = (px, pz, size = 1) => {
    trees.push({ id: -1 - trees.length, at: [px, pz], size });
    stone.box(3.6, 0.42, 3.6, px, 0, pz);
    green.box(3.14, 0.18, 3.14, px, 0.42, pz);
    barrier(px, pz, 3.6, 3.6, 'planter');
  };
  // Low, stepped planting beds along Charlotte. Gaps line up with the
  // mapped stairs from the sidewalk and the central approach to the water.
  const bed = (px, pz, width, depth) => {
    steps.box(width, 0.18, depth, px, 0, pz);
    stone.box(width - 0.6, 0.28, depth - 0.6, px, 0.18, pz);
    green.box(width - 1.1, 0.32, depth - 1.1, px, 0.46, pz);
    const n = Math.floor(Math.max(width, depth) / 1.8);
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n - 0.5;
      const crown = new THREE.IcosahedronGeometry(1, 0).scale(1.3, 0.35 + 0.12 * Math.sin(i * 6.9), 1.2);
      shrubs.add(crown, px + (width > depth ? u * (width - 1) : 0), 0.77, pz + (depth > width ? u * (depth - 1) : 0), i);
    }
    barrier(px, pz, width, depth, 'planter');
  };
  for (const side of [-1, 1]) {
    const px = x + side * (w / 2 + 6.4);
    for (const j of [-2, 2]) tree(px, z + j * 8.3, 0.86);
    for (const j of [-1, 1]) bed(px, z + j * 8.5, 3.6, 9);
    bed(x + side * 15, 94.7, 23, 4.8);
  }
  for (let i = 0; i < 4; i++) tree(26 + i * 8, 89, 1.04);
  for (let i = 0; i < 4; i++) tree(-69 + i * 1.85, 17 + i * 9.6, 0.94);
  tree(-58, 84, 1.08);
  bed(46, 96, 40, 4.8);
  bed(99, 96, 37, 4.8);

  // Lawns between the slanted plaza edge and the Monticello sidewalk,
  // split at the path up from the crossing.
  const lawns = new Flat()
    .shape([[-88, 10], [-81, 10], [-71, 54], [-85, 57], [-88, 42]])
    .shape([[-82, 69], [-68, 66], [-62, 95], [-76, 95]]);
  for (const [ax, az, bx, bz] of [[-81, 10, -71, 54], [-68, 66, -62, 95]]) {
    const length = Math.hypot(bx - ax, bz - az);
    const turn = Math.atan2(bx - ax, bz - az);
    stone.box(0.65, 0.48, length, (ax + bx) / 2, 0, (az + bz) / 2, turn);
    const count = Math.ceil(length / 2);
    for (let i = 0; i < count; i++) {
      const f = (i + 0.5) / count;
      barrier(ax + (bx - ax) * f, az + (bz - az) * f, 0.84, length / count, 'planter');
    }
  }
  for (let i = 0; i < 6; i++) tree(48 + i * 8.7, 10 - i * 3.6, 1.1);
  for (let i = 0; i < 10; i++) tree(57, -105 + i * 10, 1.09);
  for (let i = 0; i < 6; i++) tree(2 + i * 9, -106 - i * 2.2, 1.1);
  group.add(shrubs.mesh(hedge(), 'Plaza hedges'), stone.mesh(concrete(), 'Pool coping and planters'), steps.mesh(concreteDeep(), 'Pool terrace'),
    dark.mesh(granite(), 'Basin'), green.mesh(planting(), 'Garden beds'));
  return { group, colliders, trees, bands, brick, lawns, groundAt, update, surface };
}
