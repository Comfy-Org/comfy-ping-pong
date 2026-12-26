import * as THREE from 'three';
import { FRONTAGE as t, foam, pool, spray } from '../materials.js';
import { strips } from '../plan.js';
import { Parts } from './parts.js';

const TAU = Math.PI * 2;
// Fit the two water features to the existing apron between paths.
// Downtown Norfolk describes the gate seat wall and the 28 landing jets.
const gate = [-382, 898.6], landing = [-74.8, 1037.7];
const polar = ([x, z], r, a) => [x + r * Math.cos(a), z + r * Math.sin(a)];
const circle = (p, r, n = 48) => Array.from({ length: n }, (_, i) => polar(p, r, TAU * i / n));

// Narrow clay soldiers and cut stone laid radially in the park's
// existing paving mesh. Reuse its two UV bands, even at the keystone.
function course(slabs, centre, inner, outer, count, brick, light = 1) {
  const start = brick ? 0 : 0.125, end = brick ? 0.125 : 0.875;
  const repeat = brick ? TAU * outer / (2.1 * count) : 1;
  for (let i = 0; i < count; i++) {
    const tone = light * (0.98 + 0.055 * Math.sin(3.1 * inner + i * 1.8));
    const vertex = (j, r, v) => {
      const [x, z] = polar(centre, r, TAU * (i + j) / count);
      return [x, 0, z, (brick ? i + j : j) * repeat, v, tone];
    };
    slabs.quad(vertex(0, outer, start), vertex(1, outer, start),
      vertex(1, inner, end), vertex(0, inner, end));
  }
}

export function parkCircles(slabs) {
  for (const p of [gate, landing]) {
    for (let i = 0; i < 5; i++) {
      const r = i * 1.41, n = 8 * (i + 1);
      course(slabs, p, r, r + 1.16, n, false, p === landing ? 0.78 : 1);
      course(slabs, p, r + 1.16, r + 1.41, n, true);
    }
  }
  // The circular brick figures on the river side of the festival oval.
  const overlook = [-350.5, 1017.9];
  for (let i = 0; i < 6; i++) {
    const r = i * 1.23;
    for (let j = 0; j < 4; j++) course(slabs, overlook, r + j * 0.25, r + (j + 1) * 0.25, 40, true);
    course(slabs, overlook, r + 1, r + 1.23, 40, false);
  }
  return slabs;
}

function basin({ mass, colliders, shadows, street, group }) {
  const rim = circle(gate, 4.32);
  colliders.push(...strips(rim, { step: 0.38, name: 'fountain' }));
  shadows.disc(gate[0], street, gate[1], 4.21, 0.79, 0.6, 48);
  mass.block(rim, { top: 0.36, tone: t.roofs[1], edges: false });
  for (let j = 0; j < 32; j++) {
    const a = TAU * j / 32, b = a + TAU / 32 - 0.004;
    const cap = (l, r) => [polar(gate, r, a), polar(gate, r, b), polar(gate, l, b), polar(gate, l, a)];
    mass.block(cap(3.64, 4.38), { base: 0.36, top: 0.53, tone: t.precast, roof: t.lintel, edges: false });
    mass.loft(cap(3.64, 4.38), cap(3.67, 4.35), 0.53, 0.56, t.lintel, { cap: true });
  }
  const surface = new THREE.CircleGeometry(3.69, 64).rotateX(-Math.PI / 2);
  const rgb = [1.19, 1.56, 1.6];
  for (let i = 1; i < surface.attributes.position.count; i++) rgb.push(0.57, 0.8, 0.89);
  surface.setAttribute('color', new THREE.Float32BufferAttribute(rgb, 3));
  const water = new THREE.Mesh(surface, pool());
  water.name = 'North Gate pool';
  water.position.set(gate[0], street + 0.406, gate[1]);
  water.receiveShadow = true;
  group.add(water);
  // An abstract split tail in weathered metal above the central drum.
  mass.block(circle(gate, 0.84, 16), { base: 0.36, top: 0.86, tone: t.slate });
  mass.block(circle(gate, 0.93, 16), { base: 0.86, top: 0.99, tone: t.stone });
  const fin = (x, r, z) => circle([gate[0] + x, gate[1]], r, 16)
    .map(([u, v]) => [u, gate[1] + z + (v - gate[1]) * 0.46]);
  function sweep(rows) {
    let [y, ...p] = rows[0];
    for (const [h, ...q] of rows.slice(1)) {
      mass.loft(fin(...p), fin(...q), y, h, t.patina);
      y = h;
      p = q;
    }
  }
  const fork = [2.13, -0.15, 0.19, 0];
  sweep([[0.99, 0, 0.53, 0], [1.25, -0.05, 0.46, 0.07],
    [1.61, -0.23, 0.33, 0.11], [1.91, -0.26, 0.22, 0.05], fork]);
  for (const s of [-1, 1]) {
    sweep([fork, [2.33, 0.28 * s - 0.06, 0.32, s * 0.07],
      [2.61, 0.59 * s, 0.42, s * 0.13], [2.85, 0.81 * s, 0.32, s * 0.15],
      [3.02, 0.93 * s, 0.18, s * 0.12], [3.36 + 0.14 * s, 1.19 * s, 0.003, 0]]);
  }
}

// Ballistic streams, suspended drops and low splash crowns. A static
// core keeps both fountains legible from across the inlet. Only update
// the spray when the camera is nearby, holding it still for photos.
function jets({ mass, group, street }, site, count, base, nozzle) {
  const streams = new Parts(), drops = [];
  for (let i = 0; i < count; i++) {
    const { at, to, height } = nozzle(i);
    mass.block(circle(at, 0.17, 12), { base, top: base + 0.026, tone: t.silver, roof: t.slate, edges: false });
    mass.block(circle(at, 0.094, 10), { base: base + 0.026, top: base + 0.037, tone: t.shop, edges: false });
    const start = new THREE.Vector3(at[0], base + 0.04, at[1]);
    const end = new THREE.Vector3(to[0], base + 0.04, to[1]);
    const peak = start.clone().lerp(end, 0.5).setY(base + 0.04 + 2 * height);
    const path = new THREE.QuadraticBezierCurve3(start, peak, end);
    streams.add(new THREE.TubeGeometry(path, 18, 0.044, 5));
    streams.add(new THREE.SphereGeometry(0.23, 8, 5).scale(1, 0.34, 1), to[0], base + 0.045, to[1]);
    for (let j = 0; j < 34; j++) {
      const h = height * (0.79 + 0.29 * Math.sin(i + j * 3.91));
      drops.push({ at, h, period: Math.sqrt(8 * h / 9.81), phase: j / 34,
        dx: to[0] - at[0] + 0.43 * Math.sin(j * 4.1), dz: to[1] - at[1] + 0.43 * Math.cos(j * 4.1) });
    }
  }
  const water = streams.mesh(foam(), 'Town Point water jets');
  water.position.y = street;
  water.castShadow = false;
  const geo = new THREE.BufferGeometry();
  const pos = new THREE.BufferAttribute(new Float32Array(3 * drops.length), 3).setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('position', pos);
  const mist = new THREE.Points(geo, spray());
  mist.name = 'Town Point spray';
  mist.position.set(site[0], street + base, site[1]);
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 8);
  group.add(water, mist);
  const update = time => {
    for (let i = 0; i < drops.length; i++) {
      const { at, h, period, dx, dz, phase } = drops[i];
      const k = (time / period + phase) % 1;
      pos.setXYZ(i, at[0] - site[0] + dx * k, 0.04 + 4 * h * k * (1 - k), at[1] - site[1] + dz * k);
    }
    pos.needsUpdate = true;
  };
  update(0);
  return (time, camera) => {
    if (time === 0 || camera.distanceToSquared(mist.position) < 180 ** 2) update(time);
  };
}

export function fountains(park) {
  basin(park);
  const north = jets(park, gate, 16, 0.406, i => {
    const a = i * TAU / 16;
    return { at: polar(gate, 3.33, a), to: polar(gate, 1.23, a + 0.19), height: i % 2 ? 1.38 : 0.76 };
  });
  // Waterside Landing's 28 sprays stay flush with the accessible plaza.
  const east = jets(park, landing, 28, 0, i => {
    const at = polar(landing, i < 10 ? 2.08 : 4.37, i < 10 ? i * TAU / 10 : i * TAU / 18);
    return { at, to: [at[0] + 0.18, at[1] + 0.08], height: i < 10 ? 3.48 : 1.59 + 0.59 * Math.sin(2.1 * i) };
  });
  return (time, camera) => {
    north(time, camera);
    east(time, camera);
  };
}
