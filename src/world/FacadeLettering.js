import * as THREE from 'three';

export function facadeLettering(parent, wall, text, u, y, depth, width, height, color = '#e2cba0', family = 'Georgia, serif', {archRise = 0, weight = 600, strokeColor, strokeWidth = 0} = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = Math.max(56, Math.round(512 * height / width));
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const rise = Math.max(0,Math.min(archRise / height, .45)) * canvas.height;
  ctx.font = weight + ' ' + Math.floor((canvas.height - rise) * 0.81) + 'px ' + family;
  if (rise > 0) {
    const half = canvas.width * .47;
    const radius = (half * half + rise * rise) / (2 * rise);
    const halfAngle = Math.asin(half / radius);
    const widths = Array.from(text, letter => ctx.measureText(letter).width);
    const total = widths.reduce((sum, n) => sum+n, 0);
    let angle = -halfAngle;
    Array.from(text).forEach((letter,i) => {
      const step = 2 * halfAngle * widths[i] / total;
      ctx.save();
      ctx.translate(canvas.width / 2, (canvas.height - rise) / 2 + radius);
      ctx.rotate(angle + step / 2);
      ctx.fillText(letter, 0, -radius, step * radius);
      ctx.restore();
      angle += step;
    });
  } else {
    if (strokeColor && strokeWidth > 0) {
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = canvas.height * strokeWidth;
      ctx.lineJoin = 'round';
      ctx.strokeText(text, canvas.width / 2, canvas.height / 2, canvas.width * .96);
    }
    ctx.fillText(text, canvas.width / 2, canvas.height / 2, canvas.width * .96);
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(width, height),
    new THREE.MeshStandardMaterial({ map, transparent: true, depthWrite: false, roughness: 0.72 }));
  sign.position.fromArray(wall.point(u, y, depth));
  sign.rotation.y = -Math.atan2(wall.tz, wall.tx);
  parent.add(sign);
  return sign;
}
