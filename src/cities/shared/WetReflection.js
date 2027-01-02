import { DataTexture, LinearFilter, RepeatWrapping } from 'three';

// A single row of radial distances, one direction per texel. Reflect the
// camera below grade and intersect the reflected rays with these silhouettes
// in the pavement shader. No second scene draw or camera-dependent assets.
const range = 85;
const tau = Math.PI * 2;
const wrap = angle => angle - tau * Math.round(angle / tau);
export function wetProfile({ buildings, trees, lamps }, size = 1024) {
  const scale = size / tau;
  const dx = new Float32Array(size), dz = new Float32Array(size);
  for (let i = 0; i < size; i++) {
    dx[i] = Math.cos((i + .5) / scale);
    dz[i] = Math.sin((i + .5) / scale);
  }
  // R/G = wall distance and height, B = crown distance, A = lantern distance.
  const data = new Uint8Array(size * 4);
  const texture = new DataTexture(data, size, 1);
  texture.wrapS = RepeatWrapping;
  texture.minFilter = texture.magFilter = LinearFilter;
  let x, z;
  function wall(a, b, top) {
    const u = a[0] - x, v = a[1] - z;
    const w = b[0] - x, h = b[1] - z;
    const start = Math.atan2(v, u);
    const end = start + wrap(Math.atan2(h, w) - start);
    const lo = Math.ceil(Math.min(start, end) * scale - .5);
    const hi = Math.floor(Math.max(start, end) * scale - .5);
    const cross = u * h - v * w;
    for (let j = lo; j <= hi; j++) {
      const i = (j + size) % size;
      const distance = cross / (dx[i] * (h - v) - dz[i] * (w - u));
      const value = Math.round(distance * 255 / range);
      if (distance > 0 && value < data[4*i]) {
        data[4*i] = value;
        data[4*i + 1] = Math.min(255, Math.round(top * 10));
      }
    }
  }
  function mark(u, v, radius, channel) {
    const distance = Math.hypot(u, v);
    if (distance >= range || distance < .5) return;
    const center = Math.atan2(v, u) * scale;
    const width = Math.asin(Math.min(1, radius / distance)) * scale;
    const value = Math.round(distance * 255 / range);
    for (let j = Math.ceil(center - width - .5); j <= center + width - .5; j++) {
      const i = 4 * ((j + size) % size) + channel;
      data[i] = Math.min(data[i], value);
    }
  }
  function update(camera) {
    if (x !== undefined && Math.hypot(camera.x - x, camera.z - z) < .18) return;
    x = camera.x;
    z = camera.z;
    data.fill(255);
    for (const { ring, box, top } of buildings) {
      if (x < box.minX - range || x > box.maxX + range || z < box.minZ - range || z > box.maxZ + range) continue;
      for (let i = 0; i < ring.length; i++) wall(ring[i], ring[(i + 1) % ring.length], top);
    }
    for (const { at, size = 1 } of trees) mark(at[0] - x, at[1] - z, 2.8 * size, 2);
    for (const { at } of lamps) mark(at[0] - x, at[1] - z, .45, 3);
    texture.needsUpdate = true;
  }
  return { texture, update };
}

export const filmVertex = `
  vStreet = (modelMatrix * vec4(transformed, 1.)).xyz;
  #include <project_vertex>`;

export const filmFragment = `
  if (wetness > .01) {
    vec2 delta = vStreet.xz - cameraPosition.xz;
    float meters = max(.1, length(delta));
    float slope = max(.05, cameraPosition.y - vStreet.y) / meters;
    // Wind breaks up the reflected edges. A stationary, larger pattern
    // leaves shallow pools in the low spots as the surface dries.
    vec2 p = vStreet.xz;
    vec3 textureA = texture2D(filmGrain, p * .073).rgb;
    vec3 textureB = texture2D(filmGrain, p * .235 + rainDrift).rgb;
    float pool = textureA.r;
    float ripple = textureB.g * .46 + textureB.r * .54 - .5;
    float distortion = (textureA.g - .5) * .004 + ripple * shower * .012;
    // Short-lived concentric rings in nearby pools. Each impact starts
    // at a different phase in world space and dies before the cell edge.
    float crest = 0.;
    if (shower > .04 && meters < 11.) {
      vec2 tile = p * 1.6;
      vec3 seed = textureLod(filmGrain, (floor(tile) + .5) / 128., 0.).rgb;
      float age = fract(drift * (.84 + .38 * seed.r) + seed.g);
      vec2 offset = fract(tile) - .5 + .39 * (seed.gb - .5);
      float wave = abs(length(offset) - .48 * age);
      float life = (1. - smoothstep(.06, .54, age)) * smoothstep(0., .06, age);
      crest = (1. - smoothstep(.008, .047, wave)) * life * shower
            * smoothstep(.29, .65, pool) * (1. - smoothstep(4., 11., meters));
      distortion += crest * .012;
    }
    float az = atan(delta.y,delta.x) / 6.2831853 + distortion;
    vec4 profile = texture2D(silhouette, vec2(az, .5));
    vec3 dist = profile.rba * ${range}.;
    vec3 height = (dist - meters) * slope * (1. + distortion * 12.);
    vec3 valid = (1. - smoothstep(vec3(66.), vec3(84.), dist)) * smoothstep(vec3(0.), vec3(.45), height);
    float wall = valid.x * (1. - smoothstep(profile.g * 25.5 - .5, profile.g * 25.5 + .5, height.x));
    float leaf = valid.y * smoothstep(2.6, 4.3, height.y) * (1. - smoothstep(7., 9., height.y));
    float lamp = valid.z * (1. - smoothstep(.18, 1.45, abs(height.z - 3.5)));
    vec2 hit = cameraPosition.xz + dist.x * delta / meters;
    float bay = smoothstep(.08, .19, abs(fract(dot(hit, vec2(.29,.25))) - .5));
    float windowLight = bay * (1. - smoothstep(3., 4., height.x));
    #ifdef LOCAL_POWER
    windowLight *= powerAt(hit);
    lamp *= powerAt(cameraPosition.xz + dist.z * delta / meters);
    #endif
    vec3 reflection = reflectedSky;
    vec3 facade = mix(vec3(.065,.079,.087), vec3(.013,.017,.024) + windowLight * vec3(.72,.35,.11), night);
    reflection = mix(reflection, facade, wall);
    reflection = mix(reflection, vec3(.013,.029,.021), leaf * step(dist.y, dist.x));
    reflection += vec3(1.,.58,.24) * (1.9 * lamp * night * step(dist.z, dist.x));
    reflection += crest * (vec3(.13,.15,.18) + reflectedSky);
    float coverage = smoothstep(.93, 1.44, wetness + pool * .68);
    float sheen = .08 + .39 * coverage * (.62 + .66*textureA.b);
    float grazing = pow(1. - clamp(slope, .0, 1.), 1.8);
    outgoingLight = mix(outgoingLight, reflection, wetness * sheen * (.19 + .81*grazing));
  }
  if (tremor.w > .0) {
    // World-space wavefronts keep their bearing as the walker turns.
    float along = dot(vStreet.xz,tremor.xy);
    float wave = sin(along*1.62 - tremor.z*18.);
    float fine = sin(along*3.17 - tremor.z*33.);
    float nearField = 1. - smoothstep(10.,40.,length(vStreet.xz-cameraPosition.xz));
    outgoingLight *= 1. + tremor.w * nearField * (.49*wave + .21*fine) * (1.+.55*wetness);
  }
  #include <opaque_fragment>`;
