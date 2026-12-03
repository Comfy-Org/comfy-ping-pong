/**
 * Shared bits for the face tools: read a character GLB's skinned mesh (bind-pose
 * positions are world metres on these rigs), its base colour texture, and a front
 * orthographic render of the face (colour + depth), which both finds landmarks and
 * previews morphs.
 */
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import sharp from 'sharp';

export const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);

export async function readCharacter(path) {
  const doc = await io.read(path);
  const node = doc.getRoot().listNodes().find((n) => n.getSkin() && n.getMesh());
  const prim = node.getMesh().listPrimitives()[0];
  const tex = prim.getMaterial().getBaseColorTexture();
  const img = sharp(Buffer.from(tex.getImage()));
  const meta = await img.metadata();
  const texel = { w: meta.width, h: meta.height, data: await img.ensureAlpha().raw().toBuffer() };
  return { doc, node, prim, texel };
}

/** Base colour (0..255 rgb) at a uv. */
export function sample(texel, u, v, out = [0, 0, 0]) {
  const x = Math.min(texel.w - 1, Math.max(0, Math.floor(u * texel.w)));
  const y = Math.min(texel.h - 1, Math.max(0, Math.floor(v * texel.h)));
  const o = (y * texel.w + x) * 4;
  out[0] = texel.data[o];
  out[1] = texel.data[o + 1];
  out[2] = texel.data[o + 2];
  return out;
}

/**
 * Render the front (+Z) of the mesh, orthographic, in a window of world x/y.
 * `pos` (Float32Array xyz) and `col` (optional per-vertex rgb multiplier 0..1) let a
 * caller render a morphed mesh. Returns { rgb, depth, w, h, toPx, toWorld }.
 */
export function renderFront(prim, texel, { x0, x1, y0, y1, ppm = 2000, pos, col, minZ = 0, wire = 0 }) {
  const P = pos ?? prim.getAttribute('POSITION').getArray();
  const UV = prim.getAttribute('TEXCOORD_0').getArray();
  const I = prim.getIndices().getArray();
  const w = Math.round((x1 - x0) * ppm);
  const h = Math.round((y1 - y0) * ppm);
  const rgb = Buffer.alloc(w * h * 3, 30);
  const depth = new Float32Array(w * h).fill(-Infinity);
  const sx = (x) => (x - x0) * ppm;
  const sy = (y) => (y1 - y) * ppm;
  const c = [0, 0, 0];
  for (let t = 0; t < I.length; t += 3) {
    const v = [I[t], I[t + 1], I[t + 2]];
    if (P[v[0] * 3 + 2] < minZ && P[v[1] * 3 + 2] < minZ) continue;
    const X = v.map((i) => sx(P[i * 3]));
    const Y = v.map((i) => sy(P[i * 3 + 1]));
    const Z = v.map((i) => P[i * 3 + 2]);
    const area = (X[1] - X[0]) * (Y[2] - Y[0]) - (X[2] - X[0]) * (Y[1] - Y[0]);
    if (Math.abs(area) < 1e-9) continue;
    const ax = Math.max(0, Math.floor(Math.min(...X))), bx = Math.min(w - 1, Math.ceil(Math.max(...X)));
    const ay = Math.max(0, Math.floor(Math.min(...Y))), by = Math.min(h - 1, Math.ceil(Math.max(...Y)));
    for (let py = ay; py <= by; py++) {
      for (let px = ax; px <= bx; px++) {
        const w0 = ((X[1] - px) * (Y[2] - py) - (X[2] - px) * (Y[1] - py)) / area;
        const w1 = ((X[2] - px) * (Y[0] - py) - (X[0] - px) * (Y[2] - py)) / area;
        const w2 = 1 - w0 - w1;
        if (w0 < -1e-4 || w1 < -1e-4 || w2 < -1e-4) continue;
        const z = w0 * Z[0] + w1 * Z[1] + w2 * Z[2];
        const k = py * w + px;
        if (z <= depth[k]) continue;
        depth[k] = z;
        const bw = [w0, w1, w2];
        let u = 0, vv = 0;
        for (let j = 0; j < 3; j++) (u += bw[j] * UV[v[j] * 2]), (vv += bw[j] * UV[v[j] * 2 + 1]);
        sample(texel, u, vv, c);
        let m = [1, 1, 1];
        if (col) {
          m = [0, 0, 0];
          for (let j = 0; j < 3; j++) for (let q = 0; q < 3; q++) m[q] += bw[j] * col[v[j] * 3 + q];
        }
        for (let q = 0; q < 3; q++) rgb[k * 3 + q] = Math.max(0, Math.min(255, c[q] * m[q]));
        if (wire) {
          // Pixel distance to each edge: barycentric × 2·area / opposite edge length.
          const len = (a, b) => Math.hypot(X[b] - X[a], Y[b] - Y[a]);
          const d = Math.min((w0 * Math.abs(area)) / len(1, 2), (w1 * Math.abs(area)) / len(2, 0), (w2 * Math.abs(area)) / len(0, 1));
          if (d < wire) (rgb[k * 3] = 0), (rgb[k * 3 + 1] = 255), (rgb[k * 3 + 2] = 0);
        }
      }
    }
  }
  return {
    rgb, depth, w, h, ppm,
    toPx: (x, y) => [Math.round(sx(x)), Math.round(sy(y))],
    toWorld: (px, py) => [x0 + px / ppm, y1 - py / ppm],
    /** Depth of the front surface at a world x/y (nearest pixel; -Infinity off the mesh). */
    zAt(x, y) {
      const px = Math.round(sx(x)), py = Math.round(sy(y));
      if (px < 0 || py < 0 || px >= w || py >= h) return -Infinity;
      return depth[py * w + px];
    },
    lum(x, y) {
      const px = Math.round(sx(x)), py = Math.round(sy(y));
      if (px < 0 || py < 0 || px >= w || py >= h) return 255;
      const k = (py * w + px) * 3;
      return 0.3 * rgb[k] + 0.59 * rgb[k + 1] + 0.11 * rgb[k + 2];
    },
  };
}
