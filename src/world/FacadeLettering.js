import * as THREE from 'three';

export function facadeLettering(parent, wall, text, u, y, depth, width, height, color = '#e2cba0', family = 'Georgia, serif') {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = Math.max(56, Math.round(512 * height / width));
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '600 ' + Math.floor(canvas.height * 0.81) + 'px ' + family;
  ctx.fillText(text, canvas.width / 2, canvas.height / 2, canvas.width * 0.96);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(width, height),
    new THREE.MeshStandardMaterial({ map, transparent: true, depthWrite: false, roughness: 0.72 }));
  sign.position.fromArray(wall.point(u, y, depth));
  sign.rotation.y = -Math.atan2(wall.tz, wall.tx);
  parent.add(sign);
  return sign;
}
