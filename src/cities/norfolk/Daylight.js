import * as THREE from 'three';
import { quality } from '../../render/Quality.js';
import { toward } from './frame.js';

/**
 * Where the sun is: its compass bearing and how high (degrees). About seven on an evening in June:
 * it's come round north of west, so it lights the arena and Chrysler Hall's front across the plaza,
 * and the bank's tower south of the plaza throws its shadow along Charlotte Street and not over them.
 */
const SUN = { bearing: 285, elevation: 26 };

// Build the light and sky together so the shader uses the direction of
// the shadow caster. Keep the shadow camera aligned as we walk.
export function createDaylight(haze) {
  const hemi = new THREE.HemisphereLight('#d8e6f8', '#c4b5a6', 1.23);
  const sun = new THREE.DirectionalLight('#ffead4', 3.15);
  const sunDir = new THREE.Vector3(...toward(SUN.bearing, SUN.elevation)).normalize();
  sun.castShadow = true;
  const size = quality.name === 'high' ? 4096 : 2048;
  sun.shadow.mapSize.set(size, size);
  sun.shadow.bias = -0.0004;
  // Snap the shadow square to whole texels to keep its edges stable.
  let at;
  function aim(x, z, span) {
    const dot = (span * 2) / sun.shadow.mapSize.x;
    if (at && at.span === span && Math.abs(at.x - x) < 6 && Math.abs(at.z - z) < 6) return;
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

  return { hemi, sun, aim, sky: skyDome(sunDir, haze) };
}

function skyDome(sunDir, haze) {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: { uSun: { value: sunDir.clone() }, uHaze: { value: new THREE.Color(haze).convertLinearToSRGB() } },
    vertexShader: `varying vec3 vDir; void main() { vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    // A clear sky an hour or two before sunset: blue overhead, paling to haze at the horizon, and warm toward the sun.
    fragmentShader: `
      varying vec3 vDir; uniform vec3 uSun; uniform vec3 uHaze;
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
        vec3 low = mix(uHaze, vec3(1.0, 0.86, 0.66), pow(toSun, 3.0) * (1.0 - smoothstep(0.0, 0.5, h)));
        vec3 c = mix(low, vec3(0.15, 0.43, 0.79), pow(h, 0.4));
        if (h > 0.015) {
          vec2 p = d.xz * vec2(1.7, 3.1) / (h + 0.04);
          float field = 0.51 * noise2d(p) + 0.26 * noise2d(2.1*p) + 0.13 * noise2d(4.4*p)
                      + 0.07 * noise2d(9.3*p) + 0.03 * noise2d(18.9*p);
          float cloud = smoothstep(0.5, 0.78, field) * smoothstep(0.015, 0.14, h);
          c = mix(c, vec3(1.0, 0.97, 0.94), cloud * (0.43 + 0.33 * toSun));
        }
        float s = max(dot(d, uSun), 0.0);
        c += vec3(1.0, 0.86, 0.62) * (pow(s, 900.0) * 2.4 + pow(s, 14.0) * 0.26);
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
