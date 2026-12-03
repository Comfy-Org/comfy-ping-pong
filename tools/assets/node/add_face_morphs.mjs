/**
 * Give a character two face morph targets, since the rig has no face bones:
 *
 *   blink    the upper eyelid slides down over the eye: the skin between the lash line and
 *            the brow is stretched down to the lower lash line and the eye itself is squashed
 *            into the lash line. Vertices slide over the face's own surface, so the shape of
 *            the head doesn't change.
 *   jawOpen  the chin and lower lip turn down about a jaw pivot (below the ears). The open
 *            seam between the lips is darkened with a colour morph (COLOR_0), so the mouth
 *            reads as open rather than as stretched lip.
 *
 *   node add_face_morphs.mjs <in.glb> <out.glb> [character]
 *
 * Landmarks come from LANDMARKS below (world metres in the bind pose, read off the front
 * renders that face_preview.mjs makes); the lip seam is found from the texture. Running it
 * again on its own output replaces the morphs.
 */
import path from 'path';
import { readCharacter, renderFront, sample, io } from './face_lib.mjs';

/**
 * Per character: eyes (centre y, |x|, half-width, the lash lines above and below the centre,
 * how far above the centre the lid skin reaches, and how much the eye's line rises toward
 * the outer corner), mouth (seam y at the middle, half-width) and chin y. `glasses`: leave
 * the frames (pale, unsaturated texels outside the eye opening) where they are. The jaw pivot sits `pivot` above the seam and at z = pivotZ.
 */
export const LANDMARKS = {
  matt: {
    eye: { y: 1.6335, x: 0.0345, a: 0.0195, up: 0.004, low: 0.0042, top: 0.012, tilt: 0.15 },
    mouth: { y: 1.5645, a: 0.029, search: 0.0012 }, chin: 1.516,
  },
  deep: {
    eye: { y: 1.5815, x: 0.0335, a: 0.016, up: 0.006, low: 0.006, top: 0.011, tilt: 0.08 },
    mouth: { y: 1.5175, a: 0.027 }, chin: 1.478, glasses: true,
  },
  steven: {
    eye: { y: 1.599, x: 0.0325, a: 0.0165, up: 0.005, low: 0.0055, top: 0.012, tilt: 0.2 },
    mouth: { y: 1.535, a: 0.03 }, chin: 1.49,
  },
};
const PIVOT_UP = 0.03; // jaw pivot above the lip seam (m)
const PIVOT_Z = -0.005;
const JAW_ANGLE = 0.13; // rad at jawOpen = 1

const [inPath, outPath, who = path.basename(inPath, '.glb')] = process.argv.slice(2);
const L = LANDMARKS[who];
if (!L) throw new Error(`no landmarks for "${who}" (have: ${Object.keys(LANDMARKS).join(', ')})`);

const { doc, node, prim, texel } = await readCharacter(inPath);
const mesh = node.getMesh();
for (const t of prim.listTargets()) {
  for (const a of t.listAttributes()) a.dispose();
  t.dispose();
}
const P = prim.getAttribute('POSITION').getArray();
const n = P.length / 3;
// The front of the face, for sliding vertices over it and finding the lip seam.
const view = renderFront(prim, texel, { x0: -0.1, x1: 0.1, y0: L.chin - 0.06, y1: L.eye.y + 0.06, minZ: 0 });

const smooth = (e0, e1, x) => {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
};

// ---- lip seam: the darkest line across the mouth, sampled per millimetre of x, then
// fitted with a parabola (y = c + b·x + a·x²) so a stray dark texel can't kink it.
const pts = [];
for (let x = -L.mouth.a; x <= L.mouth.a + 1e-6; x += 0.001) {
  let best = L.mouth.y;
  let bl = Infinity;
  const win = L.mouth.search ?? 0.004;
  for (let y = L.mouth.y - win; y <= L.mouth.y + win; y += 0.0002) {
    const l = view.lum(x - 0.001, y) + view.lum(x, y) + view.lum(x + 0.001, y);
    if (l < bl) (bl = l), (best = y);
  }
  pts.push([x, best]);
}
const fit = (ps) => {
  // Least squares for [c, b, a] via the 3×3 normal equations.
  const S = Array.from({ length: 3 }, () => [0, 0, 0, 0]);
  for (const [x, y] of ps) {
    const f = [1, x, x * x];
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) S[r][c] += f[r] * f[c];
      S[r][3] += f[r] * y;
    }
  }
  for (let r = 0; r < 3; r++) {
    for (let k = r + 1; k < 3; k++) {
      const m = S[k][r] / S[r][r];
      for (let c = r; c < 4; c++) S[k][c] -= m * S[r][c];
    }
  }
  const q = [0, 0, 0];
  for (let r = 2; r >= 0; r--) {
    let v = S[r][3];
    for (let c = r + 1; c < 3; c++) v -= S[r][c] * q[c];
    q[r] = v / S[r][r];
  }
  return (x) => q[0] + q[1] * x + q[2] * x * x;
};
let seamAt = fit(pts);
seamAt = fit(pts.filter(([x, y]) => Math.abs(y - seamAt(x)) < 0.001)); // drop outliers, refit
console.log(`${who}: lip seam y ${seamAt(-L.mouth.a).toFixed(4)} … ${seamAt(0).toFixed(4)} … ${seamAt(L.mouth.a).toFixed(4)}`);

// ---- blink
const blink = new Float32Array(n * 3);
let nBlink = 0;
const E = L.eye;
const UV = prim.getAttribute('TEXCOORD_0').getArray();
const rgb = [0, 0, 0];
const isFrame = (i) => {
  sample(texel, UV[i * 2], UV[i * 2 + 1], rgb);
  const mx = Math.max(...rgb), mn = Math.min(...rgb);
  return mx > 140 && (mx - mn) / mx < 0.22;
};
for (let i = 0; i < n; i++) {
  const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2];
  if (z < 0) continue;
  const side = x < 0 ? -1 : 1;
  const out = (x - side * E.x) * side; // + toward the outer corner
  const dx = Math.abs(out) / E.a;
  if (dx > 1.3) continue;
  // The eye's line (rising toward the outer corner); the opening narrows toward the corners.
  const yc = E.y + E.tilt * out;
  const s = Math.sqrt(Math.max(0, 1 - Math.min(1, dx) ** 2));
  const yLow = yc - E.low * s - 0.0008;
  const yUp = yc + E.up * s;
  const yTop = yc + E.top * (0.75 + 0.25 * s);
  if (y < yLow || y > yTop) continue;
  if (L.glasses && y > yUp + 0.0005 && isFrame(i)) continue;
  const shut = yLow + 0.0006; // where the lids meet
  let ny;
  if (y <= yUp) ny = yLow + ((y - yLow) / Math.max(1e-5, yUp - yLow)) * (shut - yLow);
  else ny = shut + ((y - yUp) / (yTop - yUp)) * (yTop - shut);
  const k = 1 - smooth(0.85, 1.3, dx);
  ny = y + (ny - y) * k;
  const z0 = view.zAt(x, y), z1 = view.zAt(x, ny);
  const dz = Number.isFinite(z0) && Number.isFinite(z1) ? z1 - z0 : 0;
  blink[i * 3 + 1] = ny - y;
  blink[i * 3 + 2] = Math.abs(dz) < 0.004 ? dz : 0; // ignore depth jumps (glasses rims)
  if (ny !== y) nBlink++;
}

// ---- jaw
const jaw = new Float32Array(n * 3);
const dark = new Float32Array(n * 3);
let nJaw = 0;
const py = L.mouth.y + PIVOT_UP;
const ca = Math.cos(JAW_ANGLE), sa = Math.sin(JAW_ANGLE);
for (let i = 0; i < n; i++) {
  const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2];
  if (z < PIVOT_Z + 0.01 || y > L.mouth.y + 0.012 || y < L.chin - 0.06) continue;
  const ax = Math.abs(x);
  if (ax > 0.075) continue;
  const sy = seamAt(x);
  // Inside the mouth the lower lip parts cleanly from the upper; beyond the corners the
  // cheek stretches over a couple of centimetres instead.
  const outside = smooth(L.mouth.a - 0.004, L.mouth.a + 0.012, ax);
  const ramp = 0.0005 + 0.02 * outside;
  let w = 1 - smooth(sy - ramp, sy + 0.0002, y);
  w *= 1 - smooth(0.05, 0.075, ax); // the jaw's sides
  w *= smooth(L.chin - 0.055, L.chin - 0.01, y); // under the chin into the neck
  w *= smooth(PIVOT_Z + 0.01, PIVOT_Z + 0.045, z); // fade toward the ears
  if (w <= 0) continue;
  const ry = y - py, rz = z - PIVOT_Z;
  jaw[i * 3 + 1] = w * (ry * ca - rz * sa - ry);
  jaw[i * 3 + 2] = w * (ry * sa + rz * ca - rz);
  nJaw++;
}
for (let i = 0; i < n; i++) {
  const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2];
  if (z < 0.03 || Math.abs(x) > L.mouth.a + 0.002) continue;
  // Mostly the lower lip's inner edge (it's what turns away and opens the gap), hardly the upper.
  const d = y - seamAt(x);
  if (d > 0.0012 || d < -0.003) continue;
  const k = (d > 0 ? 1 - d / 0.0012 : 1 + d / 0.003) * (1 - smooth(L.mouth.a - 0.008, L.mouth.a + 0.002, Math.abs(x)));
  dark[i * 3] = dark[i * 3 + 1] = dark[i * 3 + 2] = -0.85 * k;
}
console.log(`${who}: blink moves ${nBlink} vertices, jaw ${nJaw}`);

// ---- write: base COLOR_0 (white) so the colour morph has something to darken.
const buffer = doc.getRoot().listBuffers()[0];
const acc = (array, type, sparse = false) => doc.createAccessor().setType(type).setArray(array).setBuffer(buffer).setSparse(sparse);
const white = new Uint8Array(n * 4).fill(255);
prim.setAttribute('COLOR_0', acc(white, 'VEC4').setNormalized(true));
const blinkT = doc.createPrimitiveTarget('blink').setAttribute('POSITION', acc(blink, 'VEC3', true));
const jawT = doc.createPrimitiveTarget('jawOpen').setAttribute('POSITION', acc(jaw, 'VEC3', true)).setAttribute('COLOR_0', acc(dark, 'VEC3', true));
// glTF wants every target to have the same attributes.
blinkT.setAttribute('COLOR_0', acc(new Float32Array(n * 3), 'VEC3', true));
prim.addTarget(blinkT).addTarget(jawT);
mesh.setWeights([0, 0]).setExtras({ ...mesh.getExtras(), targetNames: ['blink', 'jawOpen'] });
await io.write(outPath, doc);
console.log(`wrote ${outPath}`);
