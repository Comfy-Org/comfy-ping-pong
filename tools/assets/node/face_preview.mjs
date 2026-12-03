/**
 * Front render of a character's face with its face morphs applied, to check them:
 *
 *   node face_preview.mjs <model.glb> <out.png> [blink] [jawOpen]
 *
 * Weights default to 0. 0.5 mm per pixel, with a 1 cm grid (red every 5 cm, x = 0 in red).
 */
import sharp from 'sharp';
import { readCharacter, renderFront } from './face_lib.mjs';

const [file, out, wb = '0', wj = '0', grid = '1'] = process.argv.slice(2);
const { prim, texel } = await readCharacter(file);
const pos = Float32Array.from(prim.getAttribute('POSITION').getArray());
const n = pos.length / 3;
const col = new Float32Array(n * 3).fill(1);
const weights = { blink: +wb, jawOpen: +wj };
for (const t of prim.listTargets()) {
  const w = weights[t.getName()] ?? 0;
  if (!w) continue;
  const p = t.getAttribute('POSITION')?.getArray();
  const c = t.getAttribute('COLOR_0')?.getArray();
  for (let i = 0; i < n * 3; i++) {
    if (p) pos[i] += w * p[i];
    if (c) col[i] += w * c[i];
  }
}
let mnY = Infinity, mxY = -Infinity;
for (let i = 0; i < n; i++) if (pos[i * 3 + 2] > 0.06 && Math.abs(pos[i * 3]) < 0.03) (mnY = Math.min(mnY, pos[i * 3 + 1])), (mxY = Math.max(mxY, pos[i * 3 + 1]));
const y1 = +(process.env.Y1 ?? 1.7), y0 = +(process.env.Y0 ?? 1.46);
const x0 = +(process.env.X0 ?? -0.1), x1 = +(process.env.X1 ?? 0.1);
const v = renderFront(prim, texel, { x0, x1, y0, y1, pos, col, minZ: 0, ppm: +(process.env.PPM ?? 2000), wire: +(process.env.WIRE ?? 0) });
if (grid === '1') {
  for (let py = 0; py < v.h; py++) for (let px = 0; px < v.w; px++) {
    const [x, y] = v.toWorld(px, py);
    const xm = Math.round(x * 2000), ym = Math.round(y * 2000);
    if (xm % 20 && ym % 20) continue;
    const k = (py * v.w + px) * 3;
    const strong = xm === 0 || ym % 100 === 0;
    v.rgb[k] = 255; v.rgb[k + 1] = strong ? 0 : 255; v.rgb[k + 2] = 0;
  }
}
await sharp(v.rgb, { raw: { width: v.w, height: v.h, channels: 3 } }).png().toFile(out);
