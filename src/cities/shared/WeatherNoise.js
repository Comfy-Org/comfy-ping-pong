import { DataTexture, LinearFilter, LinearMipmapLinearFilter, MathUtils, RepeatWrapping } from 'three';

// A single seamless 64 KiB tile for fine cloud structure, water films
// and ripples. Mip filtering keeps the far road from sparkling on phones.
let tile;
export function weatherNoise() {
  if (tile) return tile;
  const size = 128, data = new Uint8Array(size * size * 4);
  let seed = 2257;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed >>> 24;
  }
  for (let i = 0; i < data.length; i += 4) {
    data[i + 1] = random();
    data[i + 2] = random();
    data[i + 3] = 255;
  }
  // Five scales of periodic value noise packed into red.
  for (let step = 16, gain = .38; step >= 1; step /= 2, gain *= .67) {
    const sample = (x, y) => data[4 * ((y % size) * size + x % size) + 1];
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const u = x % step, v = y % step, a = x - u, b = y - v;
      const lo = sample(a, b) * (step - u) + sample(a + step, b) * u;
      const hi = sample(a, b + step) * (step - u) + sample(a + step, b + step) * u;
      const i = 4 * (y * size + x);
      data[i] = Math.round(data[i] + gain * (lo * (step - v) + hi * v) / (step * step));
    }
  }
  tile = new DataTexture(data, size, size);
  tile.magFilter = LinearFilter;
  tile.minFilter = LinearMipmapLinearFilter;
  tile.wrapS = tile.wrapT = RepeatWrapping;
  tile.generateMipmaps = true;
  tile.needsUpdate = true;
  return tile;
}

// Match a bilinear red-channel lookup at the centre of the light source.
// No readback from WebGL. Only one direction needs sampling per frame.
function grain(x, y) {
  const { data, width } = weatherNoise().image;
  const a = x * width - .5, b = y * width - .5;
  const i = Math.floor(a), j = Math.floor(b);
  const u = a - i, v = b - j, mask = width - 1;
  const left = (i & mask) * 4, right = ((i + 1) & mask) * 4;
  const lo = (j & mask) * width * 4, hi = ((j + 1) & mask) * width * 4;
  return ((data[lo + left] * (1 - u) + data[lo + right] * u) * (1 - v)
        + (data[hi + left] * (1 - u) + data[hi + right] * u) * v) / 255;
}

const smooth = (a, b, x) => MathUtils.smoothstep(x, a, b);

// The same two projections and optical depths as the layered sky shader.
// The visible sky uses mip filtering at the horizon, where both banks fade.
export function cloudTransmission(direction, travel, cover, deck, echo = 0) {
  if (Math.max(cover,echo) <= 0 || direction.y <= .008) return 1;
  const x = direction.x / (direction.y + .075), z = direction.z / (direction.y + .075);
  const p = (x - travel.x) * 1.35, q = (z - travel.y) * 1.75;
  const veil = grain((x - travel.x * .31) * .21 + .37, (z - travel.y * .31) * .63 + .71);
  const density = .7 * grain(p * .12, q * .12) + .3 * grain(p * .63, q * .63) + cover * (.51 + .08 * deck) + .55 * echo;
  const rise = smooth(.008, .13, direction.y);
  const thin = rise * smooth(.63, .94, veil + .25 * cover) * smooth(0, .15, cover);
  const bank = rise * smooth(.72, .89, density) * smooth(0, .18, Math.max(cover,echo));
  return Math.max(0, 1 - bank * (.79 + .21 * smooth(.79, 1.09, density)) - thin * .38);
}
