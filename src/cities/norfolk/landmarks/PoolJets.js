import * as THREE from 'three';
import { ripples, spray } from '../materials.js';

// Sample at equal time intervals so the tube gets most of its
// sections through the tight turn at the top of the trajectory.
class Flight extends THREE.QuadraticBezierCurve3 {
  getUtoTmapping(t) { return t; }
}

// The round stream leaving the brass rim fans out at the crest. Pull
// thin strands away on the descending side, into the impact patch.
export function jetStream(streams, start, control, end, size, index) {
  const curve = new Flight(start, control, end);
  const phase = index * 2.4;
  const core = new THREE.TubeGeometry(curve, 24, 0.045, 6);
  const { position, normal } = core.attributes;
  for (let row = 0; row <= 24; row++) {
    const t = row / 24;
    const fan = Math.sin(Math.PI * t) ** 4;
    for (let i = 0; i <= 6; i++) {
      const k = row * 7 + i;
      const flute = Math.sin(phase + 2 * Math.PI * i / 3 + 8 * t);
      const dr = (0.035 + 0.016 * flute) * fan + t * t * (0.013 * flute - 0.016);
      position.setXYZ(k, position.getX(k) + normal.getX(k) * dr,
        position.getY(k) + normal.getY(k) * dr, position.getZ(k) + normal.getZ(k) * dr);
    }
  }
  core.computeVertexNormals();
  streams.add(core);
  for (let i = 0; i < 3; i++) {
    const a = phase + i * 2 * Math.PI / 3;
    const drift = new THREE.Vector3(Math.cos(a), 0, Math.sin(a)).multiplyScalar(size * 0.37);
    const landing = end.clone().add(drift);
    const bend = control.clone().addScaledVector(drift, 0.25);
    bend.y += size * 0.45 * Math.sin(a * 4);
    const thread = new Flight(start, bend, landing);
    streams.add(new THREE.TubeGeometry(thread, 16, 0.012, 3));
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
  const count = (air + rebound) * jets.length;
  const geom = new THREE.BufferGeometry();
  const pos = new THREE.BufferAttribute(new Float32Array(3 * count), 3).setUsage(THREE.DynamicDrawUsage);
  geom.setAttribute('position', pos);
  const drops = new THREE.Points(geom, spray(0.113, 0.81));
  drops.name = 'Fountain spray';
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
    const splash = i >= air * jets.length;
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
