import * as THREE from 'three';
import { merge } from './Parts.js';
import { deform } from './Shell.js';

// Running and braking share one draw and the same shaped lamp surfaces. Only
// the color buffer differs, so queued cars can brake independently.
export function lampGeometry(fixed, stops, k) {
  const lenses = merge(stops);
  const lights = deform(merge([...fixed, lenses]), k);
  const colors = lights.attributes.color.clone();
  const on = new THREE.Color('#ff4636');
  for (let i = colors.count - lenses.attributes.position.count; i < colors.count; i++) {
    colors.setXYZ(i, on.r, on.g, on.b);
  }
  const brakingLights = new THREE.BufferGeometry();
  brakingLights.setAttribute('position', lights.attributes.position);
  brakingLights.setAttribute('normal', lights.attributes.normal);
  brakingLights.setAttribute('color', colors);
  brakingLights.boundingSphere = lights.boundingSphere;
  return { lights, brakingLights };
}
