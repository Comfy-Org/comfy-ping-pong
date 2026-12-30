import * as THREE from 'three';
import { casting, sidewalkFittings } from './Casting.js';
import { grateHalf as half, bedHalf as long } from './GranbyWalk.js';
import { FRONTAGE, lampIron, lampBrass, leafTints, walkMetal } from '../materials.js';
import { STREET } from '../landmarks/Podium.js';

const strip = (w, d, x, y, z) =>
  new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2).translate(x, y, z);
const ring = (a, b, y) =>
  new THREE.RingGeometry(a, b, 48).rotateX(-Math.PI / 2).translate(0, y, 0);

function frame(length) {
  const parts = [[strip(2 * length, 2 * half, 0, 0.002, 0), FRONTAGE.tires]];
  for (const side of [-1, 1]) {
    for (const [inset, width, y, tone] of [
      [0.012, 0.063, 0.006, FRONTAGE.cornice], [0.086, 0.034, 0.008, FRONTAGE.windows[2]],
    ]) {
      const station = inset + width / 2;
      parts.push([strip(2 * (length - inset), width, 0, y, side * (half - station)), tone]);
      parts.push([strip(width, 2 * (half - inset - width), side * (length - station), y, 0), tone]);
    }
  }
  return parts;
}

function treeGrate() {
  const parts = frame(half);
  // Stop the parallel slots at the circular root opening. Leave a
  // split down both axes so the four sections read independently.
  const iron = FRONTAGE.windows[0];
  for (let i = -12; i < 12; i++) {
    const z = (i + 0.5) * 0.046;
    const start = Math.sqrt(Math.max(0.01 ** 2, 0.341 ** 2 - z * z));
    const end = 0.55;
    for (const side of [-1, 1]) {
      const x = side * (start + end) / 2;
      parts.push([strip(end - start, 0.031, x, 0.006, z), iron]);
      parts.push([strip(end - start, 0.006, x, 0.007, z - 0.012), FRONTAGE.roofs[0]]);
    }
  }
  parts.push([ring(0, 0.305, 0.004), FRONTAGE.bronze],
    [ring(0.297, 0.383, 0.008), FRONTAGE.slate],
    [ring(0.302, 0.317, 0.01), FRONTAGE.roofs[1]],
    [ring(0.366, 0.377, 0.01), FRONTAGE.windows[1]]);
  return casting(parts, { keepIndex: true });
}

function planterBed() {
  const parts = frame(long);
  parts.push([strip(1.82, 1.1, 0, 0.004, 0), FRONTAGE.bronze]);
  // Low spreading ground cover at the two ends, clear of the root flare.
  for (const side of [-1, 1]) {
    for (let i = 0; i < 13; i++) {
      const x = side * (0.49 + 0.114 * (i % 3));
      const z = (i - 6) * 0.066;
      const h = 0.09 + 0.024 * ((i * 3) % 5);
      const plant = new THREE.SphereGeometry(1, 7, 3, 0, 2 * Math.PI, 0, Math.PI / 2)
        .scale(0.17, h, 0.13).rotateY(i * 0.4).translate(x, 0.004, z);
      parts.push([plant, leafTints[i % leafTints.length]]);
    }
  }
  return casting(parts, { keepIndex: true });
}

function bollard() {
  const profile = [
    [0.16, 0], [0.16, 0.045], [0.138, 0.065], [0.127, 0.17], [0.135, 0.185],
    [0.135, 0.207], [0.102, 0.238], [0.085, 0.68], [0.115, 0.707], [0.115, 0.73],
    [0.084, 0.748], [0.084, 0.79], [0.121, 0.808], [0.121, 0.836], [0.107, 0.85],
    [0.096, 0.882], [0.066, 0.911], [0.031, 0.925], [0, 0.928],
  ];
  return casting([
    [new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), 16), lampIron().color],
    [new THREE.CylinderGeometry(0.087, 0.087, 0.018, 16, 1, true).translate(0, 0.769, 0), lampBrass().color],
  ], { keepIndex: true });
}

export function granbyFittings({ wells, beds, posts }) {
  // The indexed foliage already shares all matching corners. The bollards
  // only need the collapsed faces at the crown removed at mid distance.
  const group = sidewalkFittings('Granby sidewalk fittings', STREET, [
    [wells, treeGrate(), walkMetal(), 'Granby tree grates', 'far'],
    [beds, planterBed(), walkMetal(), 'Granby planter cutouts', false],
    [posts, bollard(), walkMetal(), 'Granby bollards', 'mid'],
  ]);
  return { group };
}
