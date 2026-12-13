/**
 * Builds the low black walking pad that sits beside the orange sofa, in metres, from the office
 * walkthrough video (0:32–0:35). The motor cover is the front: +Z, the way you face on it.
 *
 * Usage (from the repo root): node tools/assets/office/build_walking_pad.mjs [out.glb]
 *
 * Sizes are estimated from the video against the monitor box behind it: 1.40 long, 0.60 wide,
 * 0.135 high at the motor cover. The origin is on the floor, in the middle.
 */
import { writeFileSync } from 'node:fs';
import * as THREE from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { mergeGeometries, mergeVertices, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';

const OUT = process.argv[2] ?? 'public/assets/office/walking_pad.glb';

const LENGTH = 1.4;
const REAR = -LENGTH / 2;
const FRONT = LENGTH / 2;
const RAIL = { x0: 0.215, x1: 0.28, top: 0.108, bottom: 0.032 }; // either side of the belt
const COVER = { z0: 0.44, half: 0.3, top: 0.135, bottom: 0.022 }; // the motor, at the front
const BELT_Y = 0.1;

const material = (name, color, roughness, metalness = 0) => Object.assign(new THREE.MeshStandardMaterial({ color, roughness, metalness }), { name });
const MATERIALS = {
  gloss: material('gloss_black', '#0c0d0f', 0.22, 0.1), // rails and the top of the cover
  plastic: material('matte_black', '#17181a', 0.62),
  belt: material('belt', '#232426', 0.94),
  red: material('red', '#c40f26', 0.35),
  label: material('label', '#e8e4df', 0.7),
};
const parts = Object.fromEntries(Object.keys(MATERIALS).map((k) => [k, []]));
const add = (mat, geo) => parts[mat].push(geo.index ? geo.toNonIndexed() : geo);

/** A closed outline in (x, y), drawn out along z from z0 to z1 with softened ends. */
function extrude(points, z0, z1, bevel = 0.004, holes) {
  const shape = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
  if (holes) shape.holes.push(holes);
  const geo = new THREE.ExtrudeGeometry(shape, { depth: z1 - z0 - 2 * bevel, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 2, curveSegments: 6 });
  return geo.translate(0, 0, z0 + bevel);
}
/** A box with its long edges rounded (the outline is the one you see from above when `flat`). */
function pill(w, h, d, r) {
  const s = new THREE.Shape();
  const [x, y] = [w / 2, h / 2];
  s.moveTo(-x + r, -y).lineTo(x - r, -y).absarc(x - r, -y + r, r, -Math.PI / 2, 0).lineTo(x, y - r).absarc(x - r, y - r, r, 0, Math.PI / 2);
  s.lineTo(-x + r, y).absarc(-x + r, y - r, r, Math.PI / 2, Math.PI).lineTo(-x, -y + r).absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5);
  const b = Math.min(0.003, d / 3);
  return new THREE.ExtrudeGeometry(s, { depth: d - b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 2, curveSegments: 5 });
}

for (const side of [-1, 1]) {
  const at = (pts) => (side > 0 ? pts : pts.map(([x, y]) => [-x, y]).reverse());
  const { x0, x1, top, bottom } = RAIL;
  // The rail: a gently sloping top, then a side with a groove running the length of it.
  add('gloss', extrude(at([[x0, bottom], [x1 - 0.008, bottom], [x1, bottom + 0.01], [x1, 0.06], [x1 - 0.007, 0.063], [x1 - 0.007, 0.071], [x1, 0.074], [x1, top - 0.016], [x1 - 0.012, top - 0.003], [x0 + 0.004, top], [x0, top - 0.004]]), REAR + 0.05, COVER.z0 + 0.02));
  // Its end cap over the rear roller.
  add('plastic', extrude(at([[x0 - 0.006, 0.03], [x1 - 0.01, 0.03], [x1 + 0.004, 0.044], [x1 + 0.004, top - 0.018], [x1 - 0.012, top + 0.001], [x0 - 0.006, top + 0.003]]), REAR, REAR + 0.085, 0.008));
  add('label', new THREE.BoxGeometry(0.042, 0.0012, 0.05).rotateZ(-side * 0.05).translate(side * (x0 + 0.027), top + 0.0032, REAR + 0.044));
  add('plastic', new THREE.BoxGeometry(0.008, 0.0012, 0.02).rotateZ(-side * 0.05).translate(side * (x0 + 0.027), top + 0.0042, REAR + 0.044));
  // The red reflector on the side, and the red foot under the rear corner.
  add('red', pill(0.12, 0.034, 0.012, 0.016).rotateY((side * Math.PI) / 2).translate(side * (x1 - 0.005), 0.067, 0.1));
  add('red', pill(0.11, 0.034, 0.05, 0.014).rotateY((side * Math.PI) / 2).translate(side * (x1 - 0.052), 0.0172, REAR + 0.19));
  // The bracket where the rail runs in under the motor cover.
  add('plastic', extrude(at([[x0 + 0.002, 0.05], [x1 + 0.008, 0.05], [x1 + 0.008, top - 0.008], [x1 - 0.008, top + 0.01], [x0 + 0.002, top + 0.012]]), COVER.z0 - 0.03, COVER.z0 + 0.03, 0.006));
  // Transport wheels under the front.
  add('plastic', new THREE.CylinderGeometry(0.024, 0.024, 0.026, 14).rotateZ(Math.PI / 2).translate(side * 0.22, 0.024, FRONT - 0.07));
}

// The belt, going round its roller at the back, and the deck under it.
const R = 0.026;
const side = new THREE.Shape();
side.moveTo(COVER.z0 + 0.05, BELT_Y).lineTo(REAR + 0.02 + R, BELT_Y).absarc(REAR + 0.02 + R, BELT_Y - R, R, Math.PI / 2, Math.PI * 1.5).lineTo(COVER.z0 + 0.05, BELT_Y - 2 * R);
add('belt', new THREE.ExtrudeGeometry(side, { depth: 2 * RAIL.x0 - 0.008, bevelEnabled: false, curveSegments: 8 }).rotateY(-Math.PI / 2).translate(RAIL.x0 - 0.004, 0, 0));
add('plastic', new THREE.BoxGeometry(2 * RAIL.x0 + 0.02, 0.022, LENGTH - 0.22).translate(0, 0.04, 0.03));

// The motor cover: a wide shallow box, its glossy lid sloping down to the belt.
{
  const { z0, half, top, bottom } = COVER;
  const lip = 0.06;
  const profile = new THREE.Shape([[z0, 0.102], [z0 + lip, top - 0.004], [FRONT - 0.016, top - 0.004], [FRONT, top - 0.02], [FRONT, bottom + 0.014], [FRONT - 0.012, bottom], [z0 + 0.02, bottom]].map(([z, y]) => new THREE.Vector2(z, y)));
  add('plastic', new THREE.ExtrudeGeometry(profile, { depth: 2 * half - 0.016, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.006, bevelOffset: -0.006, bevelSegments: 3 }).rotateY(-Math.PI / 2).translate(half - 0.008, 0, 0));
  const lid = pill(2 * half - 0.03, FRONT - z0 - lip - 0.02, 0.006, 0.014).rotateX(-Math.PI / 2);
  add('gloss', lid.translate(0, top - 0.006, (z0 + lip + FRONT) / 2 - 0.002));
}
// The safety sticker on the left rail (as you stand on it: +X), next to the cover.
add('label', new THREE.BoxGeometry(0.034, 0.0012, 0.17).rotateZ(-0.05).translate(RAIL.x0 + 0.027, RAIL.top - 0.0005, 0.29));
for (const z of [0.235, 0.275, 0.315]) add('red', new THREE.BoxGeometry(0.026, 0.0012, 0.024).rotateZ(-0.05).translate(RAIL.x0 + 0.027, RAIL.top + 0.0004, z));

/** Without the zero-area triangles that bevelling leaves at sharp corners (they have no normal). */
function solid(geo) {
  const p = geo.attributes.position.array;
  const [a, b, c] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  const keep = [];
  for (let i = 0; i < p.length; i += 9) {
    a.fromArray(p, i);
    b.fromArray(p, i + 3).sub(a);
    c.fromArray(p, i + 6).sub(a);
    if (b.cross(c).length() > 1e-9) for (let k = 0; k < 9; k++) keep.push(p[i + k]);
  }
  return new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(keep, 3));
}

const root = new THREE.Group();
root.name = 'walking_pad';
let triangles = 0;
for (const [k, list] of Object.entries(parts)) {
  for (const g of list) for (const a of Object.keys(g.attributes)) if (a !== 'position') g.deleteAttribute(a);
  const geo = mergeVertices(toCreasedNormals(solid(mergeGeometries(list)), THREE.MathUtils.degToRad(35)), 1e-5);
  const mesh = new THREE.Mesh(geo, MATERIALS[k]);
  mesh.name = MATERIALS[k].name;
  root.add(mesh);
  triangles += geo.index.count / 3;
}
// Floor-centred: the lowest point is the floor, the middle is the middle.
const box = new THREE.Box3().setFromObject(root);
const mid = box.getCenter(new THREE.Vector3());
for (const m of root.children) m.geometry.translate(-mid.x, -box.min.y, -mid.z);

// GLTFExporter wants a browser's FileReader for binary output.
globalThis.FileReader ??= class {
  readAsArrayBuffer(blob) {
    blob.arrayBuffer().then((b) => ((this.result = b), this.onloadend?.()));
  }
};
const glb = await new GLTFExporter().parseAsync(root, { binary: true });
writeFileSync(OUT, Buffer.from(glb));
const size = new THREE.Box3().setFromObject(root).getSize(new THREE.Vector3());
console.log(`${OUT}: ${size.x.toFixed(3)} x ${size.y.toFixed(3)} x ${size.z.toFixed(3)} m (w, h, l), ${triangles} triangles, ${root.children.length} materials, ${(glb.byteLength / 1024).toFixed(0)} KB`);
