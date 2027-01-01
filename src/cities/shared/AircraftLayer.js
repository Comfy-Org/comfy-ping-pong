import * as THREE from 'three';
import { aircraftTracks } from './AircraftFeed.js';

// Metres, nose along -Z, starboard +X. Cross-sections run from nose
// to tail. Keep each profile and its light sockets in the same frame.
function airframe(kind, tones) {
  const positions = [], colours = [], colour = new THREE.Color();
  const { paint, trim, glass } = tones;
  function tri(a, b, c, tone) {
    colour.set(tone);
    positions.push(...a, ...b, ...c);
    for (let i = 0; i < 3; i++) colours.push(colour.r, colour.g, colour.b);
  }
  function join(a, b, tone) {
    for (let i = 0; i < a.length; i++) {
      const j = (i + 1) % a.length;
      const tint = typeof tone === 'function' ? tone(i) : tone;
      tri(a[i], a[j], b[j], tint);
      tri(a[i], b[j], b[i], tint);
    }
  }
  function cap(ring, tone) {
    for (let i = 2; i < ring.length; i++) tri(ring[0], ring[i - 1], ring[i], tone);
  }
  function hull(sections, x = 0, inlet = false) {
    let prev;
    for (const [z, y, width, height, windshield] of sections) {
      const ring = Array.from({ length: 10 }, (_, i) => {
        const a = i * Math.PI / 5;
        return [x + width * Math.cos(a), y + height * Math.sin(a), z];
      });
      if (prev) join(prev, ring, i => windshield && i < 5 ? glass : i >= 6 && i <= 8 ? trim : paint);
      else cap(ring, inlet ? glass : paint);
      prev = ring;
    }
    cap(prev, inlet ? glass : trim);
  }
  // Swept, tapered lifting surfaces with a thick root and thin tip.
  function foil(root, tip, vertical = false, tone = paint) {
    const profile = ([x, y, z, chord, thick]) => {
      const point = (d, v) => vertical ? [x + v, y, z + d] : [x, y + v, z + d];
      return [point(0, 0), point(chord * 0.27, thick), point(chord, 0), point(chord * 0.27, -thick)];
    };
    const a = profile(root), b = profile(tip);
    join(a, b, tone);
    cap(a, tone);
    cap(b, tone);
  }
  let wing, tail, beacon;
  if (kind === 'helicopter') {
    hull([[-5, -0.3, 0.35, 0.5], [-4.5, -0.2, 1.13, 1], [-2.9, 0, 1.5, 1.52, true],
      [0.4, 0, 1.55, 1.48], [2.4, 0.4, 0.56, 0.66], [8, 1.2, 0.21, 0.3]]);
    foil([0, 1, 6.8, 1.3, 0.17], [0, 3, 7.6, 0.7, 0.08], true);
    foil([0, 1, -1.45, 0.5, 0.22], [0, 2.55, -1.36, 0.32, 0.13], true, trim);
    for (const s of [-1, 1]) {
      foil([0, 2.55, -1.45, 0.5, 0.085], [s * 7, 2.39, -1.4, 0.34, 0.04], false, trim);
      foil([0, 2.55, -1.2, 0.03, 0.19], [0, 2.46, -1.2 + s * 7, 0.04, 0.15], true, trim);
      foil([0, 1.05, 5.6, 1, 0.1], [s * 1.7, 1.1, 6, 0.55, 0.04]);
      hull([[-3.9, -1.48, 0.06, 0.06], [-3.4, -1.8, 0.11, 0.11], [1.5, -1.8, 0.1, 0.1]], s * 1.14);
      for (const z of [-2.6, 0.4]) foil([s * 0.72, -0.78, z, 0.22, 0.09], [s * 1.14, -1.82, z, 0.15, 0.08], true, trim);
    }
    wing = [1.54, 0.1, -0.7]; tail = [0, 1.2, 8]; beacon = [0, 3, 7.9];
  } else {
    const prop = kind === 'prop', fast = kind === 'military', regional = kind === 'regional';
    const length = prop ? 9 : fast ? 16 : regional ? 27 : 39;
    const span = prop ? 11 : fast ? 12 : regional ? 24 : 36;
    const r = prop ? 0.76 : fast ? 1.05 : regional ? 1.46 : 2;
    const nose = -length / 2, end = length / 2;
    hull([[nose, -0.18*r, 0.16*r, 0.19*r], [nose + 1.25*r, -0.12*r, 0.78*r, 0.66*r],
      [nose + 2.1*r, 0, r, r, true], [length*0.24, 0, r, r],
      [length*0.42, 0.31*r, r*0.52, r*0.53], [end, 0.6*r, 0.13*r, 0.15*r]]);
    const rise = prop ? r : -0.34*r, sweep = prop ? -0.1*length : fast ? 0.22*length : 0.14*length;
    wing = [span / 2, rise + 0.57*r, sweep + length*0.034];
    for (const s of [-1, 1]) {
      foil([0, rise, -0.14*length, length*(fast ? 0.51 : 0.24), 0.29*r],
        [s*span/2, wing[1], sweep, length*0.07, 0.055*r]);
      if (kind === 'airliner') {
        const tip = [s*wing[0], wing[1], sweep, length*0.07, 0.055*r];
        foil(tip, [s*(wing[0]+0.42), wing[1]+1.55, sweep+1.2, 0.91, 0.06], true, trim);
      }
      foil([0, r*0.45, 0.3*length, 0.17*length, 0.13*r],
        [s*span*0.19, 0.62*r, end - 0.06*length, 0.055*length, 0.05*r], false, trim);
      if (!prop) {
        const x = (fast ? 0.85 : regional ? 1.38 : 3.25) * r;
        const y = (fast ? -0.3 : regional ? 0.12 : -0.96) * r;
        const z = (fast ? 0.16 : regional ? 0.21 : -0.14) * length;
        hull([[z, y, 0.47*r, 0.47*r], [z + r, y, 0.53*r, 0.53*r], [z + 2.24*r, y, 0.34*r, 0.34*r]], s*x, true);
        if (!fast && !regional) foil([s*x, y, z + r, 1.9*r, 0.16*r], [s*x, rise + 0.24*r, z + 1.4*r, 1.4*r, 0.1*r], true, trim);
      } else {
        foil([0, 0, nose, 0.12, 0.1], [s*0.72, s*0.94, nose, 0.06, 0.06], true, glass);
      }
    }
    foil([0, 0.48*r, 0.25*length, 0.23*length, 0.16*r], [0, 0.23*length, 0.42*length, 0.075*length, 0.04*r], true);
    tail = [0, 0.6*r, end]; beacon = [0, -r, -0.08*length];
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  geometry.computeVertexNormals();
  return { geometry, sockets: [[-wing[0], wing[1], wing[2]], wing, tail, beacon].map(v => new THREE.Vector3(...v)) };
}

// Remap only distant eye-space depth along the same view ray. Preserve
// screen position, angular size and depth order behind all city geometry.
// The sky itself doesn't write depth. No camera or scene fog changes.
// Compress the distance to the centre once for the entire airframe.
// Compressing individual vertices would flatten the fuselage into
// the wings at long range. Lamps use their parent plane's centre too.
function skyMaterial(base, lamps = false) {
  const mat = base.clone();
  mat.customProgramCacheKey = () => lamps ? 'aircraft-lenses' : 'aircraft-depth';
  mat.onBeforeCompile = shader => {
    if (lamps) shader.vertexShader = 'attribute vec3 flightOrigin;\n' + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace('#include <project_vertex>', `
      #include <project_vertex>
      float centerZ = -(modelViewMatrix * ${lamps ? 'vec4(flightOrigin, 1.0)' : 'instanceMatrix[3]'}).z;
      if (centerZ > 2000.0) {
        float k = 1.0 - 2000.0 / centerZ;
        float depth = 2000.0 + 1600.0 * k + (-mvPosition.z - centerZ) * (1.0 + 3.0 * k);
        gl_Position = projectionMatrix * vec4(mvPosition.xyz * (depth / -mvPosition.z), 1.0);
      }`);
  };
  return mat;
}

export function aircraftLayer(group, camera, city, tones, limit) {
  const tracks = aircraftTracks(city), batches = new Map();
  const body = skyMaterial(tones.body), light = skyMaterial(tones.light, true);
  const objects = new THREE.Group();
  objects.name = 'Sky traffic';
  group.add(objects);
  function batch(geometry, material, count, name) {
    const mesh = new THREE.InstancedMesh(geometry, material, count);
    mesh.name = name;
    mesh.frustumCulled = false;
    mesh.count = 0;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    objects.add(mesh);
    return mesh;
  }
  const lights = batch(new THREE.IcosahedronGeometry(1, 0), light, limit * 4, 'Navigation lights');
  const origins = new THREE.InstancedBufferAttribute(new Float32Array(limit * 4 * 3), 3);
  lights.geometry.setAttribute('flightOrigin', origins.setUsage(THREE.DynamicDrawUsage));
  const colours = [tones.port, tones.starboard, tones.white, tones.port].map(c => new THREE.Color(c));
  const tint = new THREE.Color(), pose = new THREE.Object3D(), bulb = new THREE.Object3D();
  const visible = [];
  let pending, next = 0, left = false;
  async function poll() {
    if (left || pending) return pending;
    next = Date.now() + 12000;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);
    pending = fetch(city.snapshot, { cache: 'no-store', signal: controller.signal }).then(response =>
      response.ok && response.headers.get('content-type')?.includes('json') ? response.json() : null
    ).catch(() => null).then(data => {
      if (!left) tracks.accept(data, Date.now());
    }).finally(() => { clearTimeout(timeout); pending = null; });
    abort = () => controller.abort();
    return pending;
  }
  let abort;
  function update(night) {
    const now = Date.now();
    if (now >= next) void poll();
    visible.length = 0;
    for (const p of tracks.sample(now).values()) {
      p.distance = camera.position.distanceTo(p);
      visible.push(p);
    }
    if (visible.length > limit) visible.sort((a, b) => a.distance - b.distance);
    for (const mesh of objects.children) mesh.count = 0;
    for (let i = 0; i < Math.min(visible.length, limit); i++) {
      const p = visible[i];
      if (!batches.has(p.kind)) {
        const { geometry, sockets } = airframe(p.kind, tones);
        batches.set(p.kind, { mesh: batch(geometry, body, limit, p.kind), sockets });
      }
      const { mesh, sockets } = batches.get(p.kind);
      const [x, , z] = city.toward(p.heading);
      pose.position.copy(p);
      pose.rotation.set(p.pitch, Math.atan2(-x, -z), 0, 'YXZ');
      pose.scale.setScalar(1.1 + 3.4 * p.distance / (p.distance + 13000));
      pose.updateMatrix();
      mesh.setMatrixAt(mesh.count++, pose.matrix);
      if (night <= 0.01) continue;
      // Keep a small screen-space minimum without bloating the lenses
      // when the camera zooms in on a distant flight.
      const radius = Math.max(0.24 * pose.scale.x, p.distance * Math.min(32, camera.fov) * 0.000046);
      const phase = (now / 1200 + parseInt(p.id.slice(0, 4), 16) / 65536) % 1;
      for (let j = 0; j < sockets.length; j++) {
        if (j === 3 && phase > 0.13) continue;
        bulb.position.copy(sockets[j]).applyMatrix4(pose.matrix);
        bulb.scale.setScalar(radius * (j === 3 ? 1.4 : 1));
        bulb.updateMatrix();
        origins.setXYZ(lights.count, p.x, p.y, p.z);
        lights.setMatrixAt(lights.count, bulb.matrix);
        lights.setColorAt(lights.count++, tint.copy(colours[j]).multiplyScalar(night));
      }
    }
    for (const mesh of objects.children) {
      mesh.visible = mesh.count > 0;
      if (mesh.visible) mesh.instanceMatrix.needsUpdate = true;
    }
    if (lights.visible) {
      origins.needsUpdate = true;
      lights.instanceColor.needsUpdate = true;
    }
  }
  function dispose() {
    left = true;
    abort?.();
    group.remove(objects);
    for (const mesh of objects.children) {
      mesh.geometry.dispose();
      mesh.dispose();
    }
    body.dispose();
    light.dispose();
  }
  return { poll, update, dispose };
}
