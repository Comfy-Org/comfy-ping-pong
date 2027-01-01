import { BufferGeometry, Float32BufferAttribute } from 'three';
import { canvasMap } from './StreetTextures.js';

const slope = angle => Math.tan(angle * Math.PI / 180);

// An inward-facing piece of the sky, in degrees relative to a compass
// bearing. The parent sky already follows the camera. The horizontal
// radius is constant, so the artwork has no depth or ground footprint.
export function skyBand(toward, bearing, { left, right, bottom, top, radius }) {
  const segments = Math.ceil(right - left);
  const positions = [], uv = [], indices = [];
  for (let i = 0; i <= segments; i++) {
    const u = i / segments;
    const [x, , z] = toward(bearing + left + u * (right - left));
    for (const height of [bottom, top]) {
      positions.push(x * radius, slope(height) * radius, z * radius);
      uv.push(u, height === top ? 1 : 0);
    }
    const j = i * 2;
    if (i) indices.push(j - 2, j, j + 1, j - 2, j + 1, j - 1);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  geometry.setIndex(indices);
  return geometry;
}

// Draw once in angular coordinates. Match the vertical projection of the
// band and feather the exposed ends into whatever sky the city uses.
export function skyPainting({ left, right, bottom, top, width, height }, paint) {
  return canvasMap(width, height, g => {
    const x = angle => width * (angle - left) / (right - left);
    const y = angle => height * (slope(top) - slope(angle)) / (slope(top) - slope(bottom));
    paint(g, x, y);
    g.globalCompositeOperation = 'destination-in';
    const sides = g.createLinearGradient(0, 0, width, 0);
    sides.addColorStop(0, 'transparent');
    sides.addColorStop(.13, 'white');
    sides.addColorStop(.87, 'white');
    sides.addColorStop(1, 'transparent');
    g.fillStyle = sides;
    g.fillRect(0, 0, width, height);
    const base = g.createLinearGradient(0, y(0), 0, height);
    base.addColorStop(0, 'white');
    base.addColorStop(1, 'transparent');
    g.fillStyle = base;
    g.fillRect(0, 0, width, height);
  });
}
