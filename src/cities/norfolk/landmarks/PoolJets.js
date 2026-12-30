import * as THREE from 'three';
import { ripples, spray } from '../materials.js';

// Three intersecting fans share the droplets' flight. Feather their
// edges and let the moving spray take over as the column falls apart.
export function jetStream(streams, jet, level, index) {
  const { cx, cz, dx, dz, rise, range, height, size } = jet;
  const steps = 16;
  for (let j = 0; j < 3; j++) {
    const angle = index * 2.4 + j * Math.PI / 3;
    const fan = new THREE.PlaneGeometry(1, 1, 6, steps);
    const { position } = fan.attributes;
    const colors = [];
    for (let i = 0; i < position.count; i++) {
      const t = position.getY(i) + 0.5;
      const u = position.getX(i) * 2;
      const spread = 0.043 + size * t * (0.77 + 0.75 * t);
      const offset = u * spread;
      const y = (rise + 4 * height * t) * (1 - t);
      position.setXYZ(i, dx * range * t + offset * Math.cos(angle),
        y * (1 - u * u * t * 0.24), dz * range * t + offset * Math.sin(angle));
      const density = 0.49 * (1 - THREE.MathUtils.smoothstep(t, 0.06, 1));
      colors.push(1, 1, 1, density * (1 - Math.abs(u)) ** 1.6);
    }
    fan.setAttribute('color', new THREE.Float32BufferAttribute(colors, 4));
    streams.add(fan, cx, level, cz);
  }
}

// Vary the crest and fade each side of it into the reflection. The
// shared ring has a seamless but broken outline, turned at each impact.
function wavefront() {
  const segments = 40;
  const g = new THREE.RingGeometry(0.906, 1, segments, 2).rotateX(-Math.PI / 2);
  const { position } = g.attributes;
  const colors = [];
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), z = position.getZ(i), a = Math.atan2(z, x);
    const offset = 1 + 0.045 * Math.sin(5 * a) + 0.031 * Math.cos(9 * a);
    position.setXYZ(i, x * offset, 0, z * offset);
    const crest = Math.floor(i / (segments + 1)) === 1;
    const glint = 0.49 + 0.33 * Math.cos(7 * a) + 0.18 * Math.sin(13 * a);
    colors.push(1, 1, 1, crest ? glint : 0);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 4));
  return g;
}

export function jetSpray(group, jets, level) {
  const air = 68, rebound = 16;
  const airborneCount = air * jets.length;
  const count = (air + rebound) * jets.length;
  const geom = new THREE.BufferGeometry();
  const pos = new THREE.BufferAttribute(new Float32Array(3 * count), 3).setUsage(THREE.DynamicDrawUsage);
  geom.setAttribute('position', pos);
  const drops = new THREE.Points(geom, spray(0.265, 0.31));
  drops.name = 'Fountain spray';
  // Jets interleave within each layer. Expose the one contiguous cut
  // between the high arcs and the low splashes without reordering drops.
  drops.userData.airborneCount = airborneCount;
  const rings = new THREE.InstancedMesh(wavefront(), ripples(), 2 * jets.length);
  rings.name = 'Expanding ripples';
  rings.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  rings.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(3 * rings.count), 3)
    .setUsage(THREE.DynamicDrawUsage);
  rings.renderOrder = 2;
  drops.renderOrder = 4;
  group.add(drops, rings);

  // Fixed seeds give a held view the same instant on every visit.
  // The low second arc kicks droplets back out from each landing.
  const seeds = Array.from({ length: count }, (_, i) => {
    const jet = jets[i % jets.length];
    const splash = i >= airborneCount;
    const angle = i * 2.4, k = (i * 0.371) % 1;
    const spread = splash ? jet.size * (0.44 + 0.8 * k) : (0.26 + 0.09 * jet.height) * Math.sqrt(k);
    const height = splash ? 0.045 + 0.19 * k : jet.height * (1 + 0.106 * Math.cos(7.8 * i));
    return {
      phase: (i * 0.618034) % 1,
      x: jet.cx + (splash ? jet.dx * jet.range : 0), z: jet.cz + (splash ? jet.dz * jet.range : 0),
      dx: spread * Math.cos(angle) + (splash ? 0 : jet.dx * jet.range),
      dz: spread * Math.sin(angle) + (splash ? 0 : jet.dz * jet.range),
      rise: splash ? 0 : jet.rise, height,
      duration: Math.sqrt(8 * height / 9.81),
    };
  });
  const matrix = new THREE.Matrix4(), scale = new THREE.Vector3();
  // Both rings share a landing. At full expansion the largest radius is
  // 2.28 times the jet size, with another 7.6% for the broken crest.
  rings.boundingBox = new THREE.Box3();
  for (const j of jets) {
    const x = j.cx + j.dx * j.range, z = j.cz + j.dz * j.range;
    const radius = 2.46 * j.size;
    rings.boundingBox.expandByPoint(scale.set(x - radius, level + 0.015, z - radius));
    rings.boundingBox.expandByPoint(scale.set(x + radius, level + 0.017, z + radius));
  }
  return time => {
    for (let i = 0; i < count; i++) {
      const s = seeds[i], t = (time / s.duration + s.phase) % 1;
      pos.setXYZ(i, s.x + s.dx * t, level + (s.rise + 4 * s.height * t) * (1 - t), s.z + s.dz * t);
    }
    pos.needsUpdate = true;
    for (let i = 0; i < rings.count; i++) {
      const j = jets[Math.floor(i / 2)];
      const phase = (time * 0.56 + (i % 2) / 2 + Math.floor(i / 2) * 0.29) % 1;
      const r = j.size * (0.34 + 1.94 * phase);
      matrix.makeRotationY(i * 2.4 + 0.24 * phase).scale(scale.set(r, 1, r * 0.87));
      matrix.setPosition(j.cx + j.dx * j.range, level + 0.016, j.cz + j.dz * j.range);
      rings.setMatrixAt(i, matrix);
      const fade = 6.75 * phase * (1 - phase) ** 2;
      rings.instanceColor.setXYZ(i, fade, fade, fade);
    }
    rings.instanceMatrix.needsUpdate = rings.instanceColor.needsUpdate = true;
  };
}
