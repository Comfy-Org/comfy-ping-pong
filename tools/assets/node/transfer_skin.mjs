/**
 * Put a new, unrigged T-pose mesh onto an existing rigged character, keeping its
 * skeleton and animations: the new mesh is scaled and centred onto the old one, and
 * each new vertex takes its skin weights from the nearest old vertices.
 *
 *   node transfer_skin.mjs <rigged.glb> <new_mesh.glb> <out.glb>
 *
 * Both meshes must be in the same pose (T-pose) and face the same way (+Z).
 * The new mesh's texture replaces the old base colour texture.
 */
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';

const [riggedPath, meshPath, outPath] = process.argv.slice(2);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const rig = await io.read(riggedPath);
const src = await io.read(meshPath);

const rigNode = rig.getRoot().listNodes().find((n) => n.getMesh() && n.getSkin());
const rigPrim = rigNode.getMesh().listPrimitives()[0];
const srcNode = src.getRoot().listNodes().find((n) => n.getMesh());
const srcPrim = srcNode.getMesh().listPrimitives()[0];

const rp = rigPrim.getAttribute('POSITION').getArray();
const rj = rigPrim.getAttribute('JOINTS_0').getArray();
const rw = rigPrim.getAttribute('WEIGHTS_0').getArray();

// New mesh into world space.
const m = srcNode.getWorldMatrix();
const sp0 = srcPrim.getAttribute('POSITION').getArray();
const n = sp0.length / 3;
const sp = new Float32Array(sp0.length);
for (let i = 0; i < n; i++) {
  const x = sp0[i * 3], y = sp0[i * 3 + 1], z = sp0[i * 3 + 2];
  sp[i * 3] = m[0] * x + m[4] * y + m[8] * z + m[12];
  sp[i * 3 + 1] = m[1] * x + m[5] * y + m[9] * z + m[13];
  sp[i * 3 + 2] = m[2] * x + m[6] * y + m[10] * z + m[14];
}

const bbox = (a) => {
  const mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < a.length; i += 3) for (let k = 0; k < 3; k++) (mn[k] = Math.min(mn[k], a[i + k])), (mx[k] = Math.max(mx[k], a[i + k]));
  return { mn, mx };
};
const rb = bbox(rp);
const sb = bbox(sp);
// Height sets the scale; width (arm span) gets its own scale so the hands meet the hand bones.
const sy = (rb.mx[1] - rb.mn[1]) / (sb.mx[1] - sb.mn[1]);
const sx = (rb.mx[0] - rb.mn[0]) / (sb.mx[0] - sb.mn[0]);
const rc = [(rb.mn[0] + rb.mx[0]) / 2, rb.mn[1], (rb.mn[2] + rb.mx[2]) / 2];
const sc = [(sb.mn[0] + sb.mx[0]) / 2, sb.mn[1], (sb.mn[2] + sb.mx[2]) / 2];
for (let i = 0; i < n; i++) {
  sp[i * 3] = (sp[i * 3] - sc[0]) * sx + rc[0];
  sp[i * 3 + 1] = (sp[i * 3 + 1] - sc[1]) * sy + rc[1];
  sp[i * 3 + 2] = (sp[i * 3 + 2] - sc[2]) * sy + rc[2];
}
console.log(`scale x ${sx.toFixed(3)} y/z ${sy.toFixed(3)} (x/y ratio ${(sx / sy).toFixed(3)})`);

// Spatial hash of the rigged vertices.
const CELL = 0.03;
const grid = new Map();
const key = (x, y, z) => `${Math.floor(x / CELL)},${Math.floor(y / CELL)},${Math.floor(z / CELL)}`;
for (let i = 0; i < rp.length / 3; i++) {
  const k = key(rp[i * 3], rp[i * 3 + 1], rp[i * 3 + 2]);
  (grid.get(k) ?? grid.set(k, []).get(k)).push(i);
}
const K = 6;
function nearest(x, y, z) {
  const cx = Math.floor(x / CELL), cy = Math.floor(y / CELL), cz = Math.floor(z / CELL);
  for (let r = 1; r < 40; r++) {
    const found = [];
    for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) for (let c = -r; c <= r; c++) {
      const list = grid.get(`${cx + a},${cy + b},${cz + c}`);
      if (!list) continue;
      for (const i of list) {
        const d = (rp[i * 3] - x) ** 2 + (rp[i * 3 + 1] - y) ** 2 + (rp[i * 3 + 2] - z) ** 2;
        found.push([d, i]);
      }
    }
    if (found.length >= K) return found.sort((p, q) => p[0] - q[0]).slice(0, K);
  }
  return [];
}

const joints = new Uint16Array(n * 4);
const weights = new Float32Array(n * 4);
let far = 0;
for (let v = 0; v < n; v++) {
  const near = nearest(sp[v * 3], sp[v * 3 + 1], sp[v * 3 + 2]);
  if (Math.sqrt(near[0][0]) > 0.04) far++;
  const acc = new Map();
  for (const [d, i] of near) {
    const w = 1 / (Math.sqrt(d) + 1e-4);
    for (let k = 0; k < 4; k++) {
      const wk = rw[i * 4 + k];
      if (wk <= 0) continue;
      const j = rj[i * 4 + k];
      acc.set(j, (acc.get(j) ?? 0) + w * wk);
    }
  }
  const top = [...acc].sort((a, b) => b[1] - a[1]).slice(0, 4);
  const sum = top.reduce((s, t) => s + t[1], 0) || 1;
  top.forEach(([j, w], k) => ((joints[v * 4 + k] = j), (weights[v * 4 + k] = w / sum)));
}
console.log(`${n} vertices, ${far} more than 4 cm from the old surface`);

// Swap the rigged primitive's geometry for the new one.
const acc = (arr, type) => rig.createAccessor().setType(type).setArray(arr).setBuffer(rig.getRoot().listBuffers()[0]);
const normals = srcPrim.getAttribute('NORMAL').getArray().slice();
for (let i = 0; i < n; i++) {
  normals[i * 3] /= sx;
  normals[i * 3 + 1] /= sy;
  normals[i * 3 + 2] /= sy;
  const l = Math.hypot(normals[i * 3], normals[i * 3 + 1], normals[i * 3 + 2]) || 1;
  for (let k = 0; k < 3; k++) normals[i * 3 + k] /= l;
}
for (const s of rigPrim.listSemantics()) rigPrim.setAttribute(s, null);
rigPrim.setAttribute('POSITION', acc(sp, 'VEC3'));
rigPrim.setAttribute('NORMAL', acc(normals, 'VEC3'));
rigPrim.setAttribute('TEXCOORD_0', acc(srcPrim.getAttribute('TEXCOORD_0').getArray().slice(), 'VEC2'));
rigPrim.setAttribute('JOINTS_0', acc(joints, 'VEC4'));
rigPrim.setAttribute('WEIGHTS_0', acc(weights, 'VEC4'));
rigPrim.setIndices(acc(new Uint32Array(srcPrim.getIndices().getArray()), 'SCALAR'));

// Texture: copy the new mesh's base colour image into the rigged file.
const srcTex = srcPrim.getMaterial().getBaseColorTexture();
const tex = rig.createTexture('Hy3D').setImage(srcTex.getImage()).setMimeType(srcTex.getMimeType());
rigPrim.getMaterial().setBaseColorTexture(tex).setBaseColorFactor([1, 1, 1, 1]);

// Drop what nothing uses any more.
for (const a of rig.getRoot().listAccessors()) if (!a.listParents().some((p) => p !== rig.getRoot())) a.dispose();
for (const t of rig.getRoot().listTextures()) if (!t.listParents().some((p) => p !== rig.getRoot())) t.dispose();
await io.write(outPath, rig);
console.log('wrote', outPath);
