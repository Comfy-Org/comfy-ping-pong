import * as THREE from 'three';

/** A soft rounded-rectangle blob for the contact shadow under each car. */
export function vehicleShadowTexture(width, length, wheelOffset, axleStations) {
  if (typeof document === 'undefined') return null; // node (tests): no canvas
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const x = c.getContext('2d');
  x.filter = 'blur(7px)';
  x.fillStyle = '#fff';
  x.beginPath();
  x.roundRect(12, 12, 40, 40, 12);
  x.fill();
  // Project each contact patch onto the same plane as the soft chassis shadow.
  x.filter = 'none';
  for (const axle of axleStations) for (const side of [-1, 1]) {
    const u = 32 + side * wheelOffset * 64 / (width + 0.7);
    const v = 32 + axle * 64 / (length + 0.9);
    const fade = x.createRadialGradient(u, v, 1, u, v, 5);
    fade.addColorStop(0, '#fff');
    fade.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = fade;
    x.fillRect(u - 5, v - 5, 10, 10);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.NoColorSpace;
  return t;
}

/** The ground blob under a car, slightly larger than its footprint. */
export function vehicleShadowGeometry(k) {
  const g = new THREE.PlaneGeometry(k.W + 0.7, k.L + 0.9);
  g.rotateX(-Math.PI / 2);
  g.translate(0, 0.012, 0);
  return g;
}
