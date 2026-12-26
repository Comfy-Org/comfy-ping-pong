import * as THREE from 'three';
import { FRONTAGE as t, aluminium, flagCloth } from '../materials.js';
import { strips } from '../plan.js';
import { Parts } from './parts.js';

// The installation photographs from the park renovation (R.E.W.,
// Improvements to Town Point Park) show two peaks, an arched mouth
// and three smaller scallops over the service court. Local +Z faces
// the lawn. The two service houses flank the narrow end of the shell.
const X = -247, Z = 1024.6;
const point = (u, v) => [X - v, Z + u];
const rect = (l, r, front, back) => [point(l, back), point(r, back), point(r, front), point(l, front)];
const vec = (x, y, z) => new THREE.Vector3(x, y, z);

// Stretch fabric between the perimeter cable and the two mast heads.
// Independent edge and peak heights keep the wings low while opening
// the proscenium, with seam lines following the same curved surface.
function fabric(u, v) {
  const side = Math.abs(u), depth = Math.abs(v);
  const width = 9.8 + 2.35 * v;
  const mouth = 4.7 + 4.45 * (1 - u * u);
  const rear = 3.08 + 1.26 * Math.cos(1.5 * Math.PI * u) ** 2;
  const edge = v > 0 ? mouth : rear;
  const peak = Math.hypot(1.17 * (side - 0.66), v - 0.27);
  const crown = 8.55 - 3.2 * side ** 3 + 5.3 * Math.exp(-3.8 * peak);
  return vec(width * u, THREE.MathUtils.lerp(crown, edge, depth ** 2),
    10.7 * v - 1.25 * (1 - u * u) * v);
}

function shell() {
  const g = new THREE.PlaneGeometry(2, 2, 60, 44);
  const { position } = g.attributes;
  const colors = [], tint = new THREE.Color(t.lintel);
  for (let i = 0; i < position.count; i++) {
    const u = position.getX(i), v = position.getY(i);
    const p = fabric(u, v);
    position.setXYZ(i, p.x, p.y, p.z);
    const light = 0.97 + 0.055 * v + 0.026 * Math.cos(10 * Math.PI * u);
    colors.push(tint.r * light, tint.g * light, tint.b * light);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  g.computeVertexNormals();
  const mesh = new THREE.Mesh(g, flagCloth());
  mesh.name = 'Town Point tensile canopy';
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}

export function bandShell({ mass, group, colliders, shadows, street }) {
  const deck = rect(-9.72, 9.72, 9.45, -8.45);
  mass.block(deck, { top: 0.82, tone: t.recess, roof: t.roofs[1], edges: false });
  mass.block(rect(-9.82, 9.82, 9.55, -8.55), { base: 0.82, top: 0.96, tone: t.silver, roof: t.slate, edges: false });
  colliders.push(...strips(deck, { step: 0.25, name: 'stage' }));
  shadows.pad(X - 0.5, street, Z, 18, 19.5, 0, 1.25, 0.65);
  const box = (l, r, front, back, low, high, tone) =>
    mass.block(rect(l, r, front, back), { base: low, top: high, tone, roof: tone, edges: false, soffit: low > 0 });
  for (let i = 0; i < 16; i++) {
    const x = -9.66 + i * 1.21;
    box(x, x + 1.17, 9.51, 9.44, 0.11, 0.78, t.paint[6]);
  }
  for (let j = 0; j < 5; j++) {
    const end = 11.1 - j * 0.31, y = 0.165 * (j + 1);
    box(-3, 3, end, end - 0.31, 0, y, t.roofs[1]);
    box(-3, 3, end + 0.016, end - 0.044, y - 0.045, y + 0.003, t.lintel);
  }
  colliders.push(...strips(rect(-3, 3, 11.1, 9.45), { step: 0.25, name: 'step' }));
  box(-8.75, 8.75, -7.95, -8.24, 0.96, 4.12, t.paint[6]);
  for (let i = -20; i <= 20; i++) box(i * 0.42 - 0.09, i * 0.42 + 0.09, -7.84, -7.96, 0.96, 4.12, t.slate);

  const frame = new Parts();
  const tube = (a, b, radius) => {
    const bar = new THREE.CylinderGeometry(radius, radius, a.distanceTo(b), 6, 1, true);
    bar.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(vec(0, 1, 0), b.clone().sub(a).normalize()));
    frame.add(bar, ...a.clone().lerp(b, 0.5).toArray());
  };
  const seam = (at, radius) => {
    const path = new THREE.CatmullRomCurve3(Array.from({ length: 41 }, (_, i) => at(i / 20 - 1)));
    frame.add(new THREE.TubeGeometry(path, 48, radius, 5));
  };
  for (let i = -5; i <= 5; i++) seam(v => fabric(i / 5, v), Math.abs(i) === 5 ? 0.071 : 0.019);
  for (const s of [-1, 1]) {
    seam(u => fabric(u, s), 0.076);
    const rail = z => vec(s * 2.88, 1.9 - (z - 9.46) * 0.53, z);
    tube(rail(9.28), rail(11.16), 0.039);
    for (const z of [9.32, 10.98]) tube(rail(z), vec(s * 2.88, 0.14, z), 0.034);
    const head = fabric(s * 2 / 3, 0.27);
    tube(vec(s * 7.4, 0.96, 2.8), head, 0.14);
    tube(head, head.clone().add(vec(0, 0.34, 0)), 0.073);
    for (const v of [-1, 1]) {
      const tip = fabric(s, v), toe = vec(s * 9.48, 0.96, v * 8.17);
      tube(toe, tip, 0.104);
      tube(tip, vec(s * 7.8, 0.96, v * 8.17), 0.036);
    }
    // Open lattice side towers flank the stage. Four stacked sound
    // cabinets hang below each truss, leaving the deck clear.
    for (const z of [6.4, 7.13]) {
      for (const x of [8.25, 9.02]) tube(vec(s * x, 0.96, z), vec(s * x, 6.48, z), 0.053);
      for (let j = 0; j < 8; j++) {
        const y = 0.96 + j * 0.69;
        tube(vec(s * 8.25, y, z), vec(s * 9.02, y + 0.69, z), 0.027);
        tube(vec(s * 9.02, y, z), vec(s * 8.25, y + 0.69, z), 0.027);
      }
    }
    for (let j = 0; j < 4; j++) {
      const y = 3.65 + j * 0.59;
      box(s * 8.63 - 0.63, s * 8.63 + 0.63, 7.91, 7.15, y, y + 0.55, t.tires);
      box(s * 8.63 - 0.56, s * 8.63 + 0.56, 7.94, 7.9, y + 0.046, y + 0.49, t.recess);
    }
  }
  for (const z of [6.4, 7.13]) tube(vec(-9.08, 6.48, z), vec(9.08, 6.48, z), 0.084);
  for (let j = -7; j <= 7; j++) {
    tube(vec(j, 6.48, 6.4), vec(j, 6.48, 7.13), 0.036);
    box(j - 0.16, j + 0.16, 6.99, 6.53, 6.04, 6.46, t.slate);
    box(j - 0.12, j + 0.12, 7.01, 6.98, 6.09, 6.31, t.shop);
  }
  const canopy = new THREE.Group();
  canopy.position.set(X, street, Z);
  canopy.rotation.y = -Math.PI / 2;
  canopy.add(shell(), frame.mesh(aluminium(), 'Canopy masts, cables and rigging'));
  group.add(canopy);
}
