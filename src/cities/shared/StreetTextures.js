import * as THREE from 'three';

export function canvasMap(w, h, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  draw(canvas.getContext('2d'), w, h);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

/** Deterministic aggregate and weathering for the local masonry textures. */
export function grain(g, w, h, amplitude, pixels = g.getImageData(0, 0, w, h)) {
  let seed = 1971;
  for (let i = 0; i < pixels.data.length; i += 4) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const v = amplitude * (seed / 4294967296 - 0.5);
    for (let j = 0; j < 3; j++) pixels.data[i + j] += v;
  }
  g.putImageData(pixels, 0, 0);
}

// Sawn joints between concrete sidewalk panels.
let slabs;
export function scoredSlab() {
  slabs ??= canvasMap(256, 256, (g, w, h) => {
    g.fillStyle = '#dbd7cd';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#b4aa9a';
    g.lineWidth = 3;
    g.strokeRect(0, 0, w, h);
    grain(g, w, h, 19);
  });
  slabs.wrapS = slabs.wrapT = THREE.RepeatWrapping;
  return slabs;
}

// Staggered pavers. Wrap the half bricks across the tile seam, with
// four full lengths to a tile and a subtle change of tone per brick.
export function runningBond(tones, joint) {
  const map = canvasMap(256, 256, (g, w, h) => {
    g.fillStyle = joint;
    g.fillRect(0, 0, w, h);
    for (let row = 0; row < 8; row++) {
      for (let col = 0; col < 4; col++) {
        const x = col * 64 + (row % 2) * 32;
        g.fillStyle = tones[(row * 11 + col * 5 + row * col) % tones.length];
        g.fillRect(x + 1, row * 32 + 1, 62, 30);
        if (x + 64 > w) g.fillRect(x + 1 - w, row * 32 + 1, 62, 30);
      }
    }
    grain(g, w, h, 24);
  });
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  return map;
}
