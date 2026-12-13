import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { ROSTER, PICKS } from '/src/characters/roster.js';

/**
 * Portraits for the character select: each model's head with a cheesy grin. The models have no
 * smile (only `blink` and `jawOpen`), so this bends the mouth, lifts the cheeks, squints, and
 * lays a row of teeth between the lips. Units are metres in the bind pose, face toward +Z.
 */
const SIZE = 256;
const GRIN = {
  wide: 1.4, // how far the corners pull out, × the mouth's own width
  lift: 0.0105, // how far the corners rise above the middle
  open: 0.0155, // height of the teeth in the middle
  squint: 0.1, // of a full blink
  tilt: 0.09, // head tilt (rad)
};
const { smoothstep } = THREE.MathUtils;

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
renderer.setSize(SIZE * 2, SIZE * 2); // drawn at 2x, then scaled down
const loader = new GLTFLoader();

const result = { portraits: {} };
try {
  for (const id of PICKS) {
    const img = new Image();
    img.src = result.portraits[id] = await portrait(ROSTER[id]);
    document.body.append(img);
  }
} catch (e) {
  console.error(e);
  result.error = e.stack;
}
// Opened by scripts/render-portraits.mjs: hand the pictures over to be saved.
if (new URLSearchParams(location.search).has('save')) await fetch('/__portraits', { method: 'POST', body: JSON.stringify(result) });

async function portrait(def) {
  const { scene: model } = await loader.loadAsync(def.model);
  let mesh;
  model.traverse((o) => o.isMesh && o.morphTargetDictionary?.jawOpen !== undefined && (mesh = o));
  const { geometry, teeth } = grin(mesh);
  const head = new THREE.Group();
  const face = new THREE.Mesh(geometry, mesh.material);
  head.add(face, teeth);

  geometry.computeBoundingBox();
  const top = geometry.boundingBox.max.y;
  const chinToTop = 0.29;
  const midY = top - chinToTop * 0.53;
  head.position.y = -midY;
  const tilt = new THREE.Group();
  tilt.add(head);
  tilt.rotation.z = GRIN.tilt * (def.handedness === 'left' ? 1 : -1);

  const scene = new THREE.Scene();
  const key = new THREE.DirectionalLight('#fff4e6', 2.6);
  key.position.set(-1.2, 1.4, 2.4);
  const rim = new THREE.DirectionalLight('#cfe0ff', 2.2);
  rim.position.set(1.6, 1, -1.4);
  scene.add(tilt, key, rim, new THREE.HemisphereLight('#ffffff', '#8d7f78', 1.7));
  const camera = new THREE.PerspectiveCamera(16, 1, 0.1, 10);
  camera.position.z = (chinToTop * 1.16) / 2 / Math.tan(THREE.MathUtils.degToRad(8));
  renderer.render(scene, camera);

  const out = Object.assign(document.createElement('canvas'), { width: SIZE, height: SIZE });
  const ctx = out.getContext('2d');
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(renderer.domElement, 0, 0, SIZE, SIZE);
  return out.toDataURL('image/webp', 0.9);
}

/** A copy of the model's geometry, grinning, and the teeth to go with it. */
function grin(mesh) {
  const src = mesh.geometry;
  const d = mesh.morphTargetDictionary;
  const blink = src.morphAttributes.position[d.blink];
  const P = src.attributes.position;
  const { seam, half } = findMouth(src, d.jawOpen);
  const A = half * GRIN.wide;
  const upper = (x) => seam(0) + 0.0012 + GRIN.lift * Math.min(1.4, (x / A) ** 2);
  const lower = (x) => upper(x) - GRIN.open * Math.sqrt(Math.max(0, 1 - (x / A) ** 2));

  const pos = new Float32Array(P.count * 3);
  for (let i = 0; i < P.count; i++) {
    let x = P.getX(i);
    let y = P.getY(i) + blink.getY(i) * GRIN.squint;
    let z = P.getZ(i) + blink.getZ(i) * GRIN.squint;
    const front = smoothstep(z, 0.005, 0.05);
    if (front > 0) {
      const dy = y - seam(x);
      const near = front * (1 - smoothstep(Math.abs(x), half * 1.2, half * 2.3));
      // Above the seam follows the upper lip up, below follows the lower one, fading out with distance.
      const fade = dy >= 0 ? 1 - smoothstep(dy, 0.004, 0.03) : 1 - smoothstep(-dy, 0.006, 0.045);
      const wider = x * GRIN.wide;
      const target = dy >= 0 ? upper(wider) : lower(wider);
      const k = near * fade;
      y += (target - seam(x)) * k;
      // Cheeks: pushed up and out by the corners of the mouth.
      const cheek = front * Math.exp(-(((Math.abs(x) - A * 1.15) / 0.014) ** 2) - ((dy - 0.026) / 0.014) ** 2);
      y += 0.0035 * cheek;
      z += 0.0045 * cheek;
      x += (wider - x) * k;
    }
    pos.set([x, y, z], i * 3);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setIndex(src.index);
  for (const name of ['normal', 'uv', 'color']) if (src.attributes[name]) geometry.setAttribute(name, src.attributes[name]);
  geometry.setAttribute('position', new THREE.BufferAttribute(pos, 3));

  return { geometry, teeth: makeTeeth(geometry, A, upper, lower) };
}

/** The lip seam (y along x) and the mouth's half-width, from the vertices jawOpen darkens. */
function findMouth(geo, jaw) {
  const P = geo.attributes.position;
  const dark = geo.morphAttributes.color[jaw];
  let half = 0;
  const S = [[0, 0, 0], [0, 0, 0]]; // least squares for y = c + a·x² (a grin is symmetric)
  for (let i = 0; i < P.count; i++) {
    const w = -dark.getX(i);
    if (w < 0.2) continue;
    const x = P.getX(i);
    half = Math.max(half, Math.abs(x));
    const f = [1, x * x];
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 2; c++) S[r][c] += w * w * f[r] * f[c];
      S[r][2] += w * w * f[r] * P.getY(i);
    }
  }
  const det = S[0][0] * S[1][1] - S[0][1] * S[1][0];
  const c = (S[0][2] * S[1][1] - S[0][1] * S[1][2]) / det;
  const a = (S[0][0] * S[1][2] - S[1][0] * S[0][2]) / det;
  return { half, seam: (x) => c + a * Math.min(x * x, half * half) };
}

/** A strip between the lips, laid just proud of the face, with teeth painted on it. */
function makeTeeth(face, A, upper, lower) {
  const mesh = new THREE.Mesh(face, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
  const ray = new THREE.Raycaster();
  const zAt = (x, y) => {
    ray.set(new THREE.Vector3(x, y, 1), new THREE.Vector3(0, 0, -1));
    return ray.intersectObject(mesh)[0]?.point.z ?? 0;
  };
  const NX = 40, NY = 6;
  const pos = [], uv = [], idx = [];
  // One smooth curve round the face, so the strip doesn't pick up the lips' bumps.
  const zs = Array.from({ length: NX + 1 }, (_, i) => {
    const x = A * 0.97 * ((i / NX) * 2 - 1);
    return Math.max(...[0, 0.5, 1].map((t) => zAt(x, upper(x) + (lower(x) - upper(x)) * t)));
  });
  for (let i = 0; i <= NX; i++) {
    const x = A * 0.97 * ((i / NX) * 2 - 1);
    const near = zs.slice(Math.max(0, i - 3), i + 4);
    const z = near.reduce((s, v) => s + v, 0) / near.length + 0.0012;
    for (let j = 0; j <= NY; j++) {
      const t = j / NY;
      pos.push(x, upper(x) + (lower(x) - upper(x)) * t, z);
      uv.push(i / NX, 1 - t);
      if (i < NX && j < NY) {
        const a = i * (NY + 1) + j, b = a + NY + 1;
        idx.push(a, a + 1, b, b, a + 1, b + 1);
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  const map = new THREE.CanvasTexture(paintTeeth());
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  return new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map, side: THREE.DoubleSide, toneMapped: false }));
}

function paintTeeth() {
  const c = Object.assign(document.createElement('canvas'), { width: 1024, height: 256 });
  const g = c.getContext('2d');
  g.fillStyle = '#3a1416';
  g.fillRect(0, 0, 1024, 256);
  // Upper teeth, widest in the middle; foreshortened toward the corners.
  const widths = [0.15, 0.125, 0.11, 0.085, 0.065];
  for (const side of [-1, 1]) {
    let x = 0;
    widths.forEach((w, i) => {
      const px = 512 + side * x * 900 - (side < 0 ? w * 900 : 0);
      const shade = 252 - i * 13;
      g.fillStyle = `rgb(${shade}, ${shade - 3}, ${shade - 12})`;
      g.beginPath();
      g.roundRect(px + 3, -30, w * 900 - 6, 262 - i * 4, 26);
      g.fill();
      x += w;
    });
  }
  const shadow = g.createLinearGradient(0, 0, 0, 70); // under the upper lip
  shadow.addColorStop(0, 'rgba(60, 20, 20, 0.55)');
  shadow.addColorStop(1, 'rgba(60, 20, 20, 0)');
  g.fillStyle = shadow;
  g.fillRect(0, 0, 1024, 70);
  return c;
}
