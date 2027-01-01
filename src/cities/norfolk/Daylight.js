import * as THREE from 'three';
import { quality } from '../../render/Quality.js';
import { toward } from './frame.js';
import { clamp, fair, sunPosition } from './EnvironmentData.js';

const ramp = (value, a, b) => {
  const t = clamp((value - a) / (b - a));
  return t * t * (3 - 2 * t);
};

// Build the light and sky together so the shader uses the direction of
// the shadow caster. Keep the shadow camera aligned as we walk.
export function createDaylight(haze) {
  const hemi = new THREE.HemisphereLight('#d8e6f8', '#c4b5a6', 1.23);
  const sun = new THREE.DirectionalLight('#ffead4', 3.15);
  const sunDir = new THREE.Vector3();
  const blue = hemi.color.clone(), bounce = hemi.groundColor.clone();
  const baseHaze = new THREE.Color(haze), noon = new THREE.Color('#fff2de');
  const sky = skyDome(sunDir, haze);
  const u = sky.material.uniforms;
  const horizon = new THREE.Color(), overcast = new THREE.Color('#a7b5bf');
  const moon = new THREE.Color('#a3caff'), warm = new THREE.Color('#ffae67');
  const twilight = new THREE.Color('#e99976'), mist = new THREE.Color('#263957');
  let last = -Infinity, solar;
  function update(now, weather, scene) {
    // The visible sun goes below the horizon. Fade the directional
    // source into a cool fill from above instead of lighting from below.
    if (Math.abs(now - last) >= 5000) {
      last = now;
      solar = sunPosition(now);
      u.uSun.value.set(...toward(solar.bearing, solar.elevation));
      const angle = Math.max(7, solar.elevation, -solar.elevation * 0.76);
      sunDir.set(...toward(solar.bearing, angle));
      if (at) aim(at.x, at.z, at.span, true);
    }
    const day = ramp(solar.elevation, -7, 8), dusk = 1 - ramp(Math.abs(solar.elevation), 0, 14);
    const fog = 1 - ramp(weather.visibility, 150, 6000);
    const cloud = Math.max(weather.cloud, weather.rain ** 0.5, fog);
    const direct = (1 - 0.92 * cloud) * (1 - 0.91 * fog);
    hemi.color.copy(blue).lerp(moon, 1 - day);
    hemi.groundColor.copy(bounce).lerp(mist, 1 - day);
    hemi.intensity = 0.53 + day * (0.67 + 0.56 * cloud);
    sun.color.copy(noon).lerp(warm, dusk).lerp(moon, 1 - day);
    sun.intensity = direct * (0.52 * (1 - day) + 3.08 * ramp(solar.elevation, -3, 19));
    horizon.copy(baseHaze).lerp(overcast, cloud).lerp(mist, 1 - day).lerp(twilight, dusk * 0.56 * direct);
    u.uHaze.value.copy(horizon).convertLinearToSRGB();
    u.uCloud.value = cloud;
    u.uDay.value = day;
    u.uDusk.value = dusk;
    if (scene) {
      scene.fog.color.copy(horizon);
      scene.background.copy(horizon);
      scene.fog.near = 3 + 227 * (1 - fog);
      scene.fog.far = 74 + 1576 * (1 - fog) ** 1.6;
    }
    return 1 - day;
  }
  sun.castShadow = true;
  const size = quality.name === 'high' ? 4096 : 2048;
  sun.shadow.mapSize.set(size, size);
  sun.shadow.bias = -0.0004;
  // Snap the shadow square to whole texels to keep its edges stable.
  let at;
  function aim(x, z, span, force = false) {
    const dot = (span * 2) / sun.shadow.mapSize.x;
    if (!force && at && at.span === span && Math.abs(at.x - x) < 6 && Math.abs(at.z - z) < 6) return;
    const fx = Math.round(x / dot) * dot;
    const fz = Math.round(z / dot) * dot;
    at = { x: fx, z: fz, span };
    sun.target.position.set(fx, 0, fz);
    sun.position.copy(sun.target.position).addScaledVector(sunDir, 900);
    Object.assign(sun.shadow.camera, { left: -span, right: span, top: span, bottom: -span, near: 100, far: 1900 });
    sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.normalBias = dot * 1.7;
    sun.target.updateMatrixWorld();
    sun.updateMatrixWorld();
    sun.shadow.updateMatrices(sun); // make the new shadow frustum available before the next draw
  }

  update(Date.now(), fair);
  return { hemi, sun, aim, sky, update };
}

function skyDome(sunDir, haze) {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: { uCloud: { value: 0 }, uDay: { value: 1 }, uDusk: { value: 0 }, uSun: { value: sunDir.clone() }, uHaze: { value: new THREE.Color(haze).convertLinearToSRGB() } },
    vertexShader: `varying vec3 vDir; void main() { vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    // Match the fog exactly at the horizon. The sky outputs display-space colour.
    fragmentShader: `
      varying vec3 vDir; uniform float uCloud, uDay, uDusk; uniform vec3 uSun; uniform vec3 uHaze;
      // Project one fixed bank of high clouds onto the sky. Value noise
      // in the horizontal plane keeps it continuous at the azimuth seam.
      float hash(vec2 p) {
        vec3 t = fract(p.xyx * vec3(0.1031, 0.1030, 0.0973));
        t += dot(t, t.yzx + 33.33);
        return fract((t.x + t.y) * t.z);
      }
      float noise2d(vec2 p) {
        vec2 q = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(q), hash(q + vec2(1,0)), f.x),
                   mix(hash(q + vec2(0,1)), hash(q + vec2(1,1)), f.x), f.y);
      }
      void main() {
        vec3 d = normalize(vDir);
        float h = max(d.y, 0.0);
        float toSun = max(dot(normalize(vec3(d.x, 0.0, d.z)), normalize(vec3(uSun.x, 0.0, uSun.z))), 0.0);
        float clear = (1.0 - uCloud) * smoothstep(-0.08, 0.08, uSun.y);
        float glow = pow(toSun, 4.0) * smoothstep(0.0, 0.06, h) * (1.0 - smoothstep(0.06, 0.55, h));
        vec3 low = mix(uHaze, vec3(1.0, 0.73, 0.51), glow * (0.18 + uDusk * 0.71) * (1.0 - uCloud) * uDay);
        vec3 high = mix(vec3(0.028, 0.052, 0.13), vec3(0.13, 0.41, 0.76), uDay);
        vec3 c = mix(low, mix(high, uHaze * 0.77, uCloud), pow(h, 0.46));
        if (h > 0.015) {
          vec2 p = d.xz * vec2(1.7, 3.1) / (h + 0.04);
          float field = 0.51 * noise2d(p) + 0.26 * noise2d(2.1*p) + 0.13 * noise2d(4.4*p)
                      + 0.07 * noise2d(9.3*p) + 0.03 * noise2d(18.9*p);
          float cloud = smoothstep(0.72, 0.97, field + uCloud * 0.59) * smoothstep(0.015, 0.14, h);
          c = mix(c, mix(uHaze * 0.68, vec3(1.0, 0.97, 0.94), uDay * (1.0 - uCloud * 0.8)), cloud * (0.56 + 0.32 * toSun));
        }
        float s = max(dot(d, uSun), 0.0);
        c += clear * vec3(1.0, 0.86, 0.62) * (pow(s, 900.0) * 2.4 + pow(s, 14.0) * 0.26);
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
  // It follows the camera (see update), inside the camera's far plane.
  const sky = new THREE.Mesh(new THREE.SphereGeometry(2400, 32, 16), mat);
  sky.name = 'sky';
  sky.renderOrder = -100;
  sky.frustumCulled = false;
  return sky;
}
