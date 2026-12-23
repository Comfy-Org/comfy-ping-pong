import * as THREE from 'three';

// Local +Z points out of the wall. The upright reader and the inclined
// touchscreen meet at the bend visible in the 201 Spear corridor photo.
export function liftTerminal(steel) {
  const terminal = new THREE.Group();
  const glass = new THREE.MeshStandardMaterial({
    color: '#13181b', emissive: '#111619', roughness: 0.21, metalness: 0.12,
  });
  const inset = new THREE.MeshStandardMaterial({color: '#25292a', roughness: 0.48});
  const mark = new THREE.MeshBasicMaterial({color: '#c0c4be'});
  function box(parent, width, height, depth, material, x, y, z) {
    const part = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), material);
    part.position.set(x, y, z);
    parent.add(part);
  }
  box(terminal, 0.134, 0.355, 0.012, steel, 0, 0.006, 0.006);
  // Side profile of the dark wedge, behind the floating silver lip.
  const profile = new THREE.Shape();
  profile.moveTo(0.012, 0.151);
  profile.lineTo(0.034, 0.151);
  profile.lineTo(0.034, 0.094);
  profile.lineTo(0.108, -0.139);
  profile.lineTo(0.012, -0.095);
  profile.closePath();
  const wedge = new THREE.ExtrudeGeometry(profile, {depth: 0.115, bevelEnabled: false});
  wedge.rotateY(-Math.PI / 2);
  wedge.translate(0.0575, 0, 0);
  terminal.add(new THREE.Mesh(wedge, inset));

  box(terminal, 0.174, 0.078, 0.015, steel, 0, 0.136, 0.032);
  box(terminal, 0.168, 0.075, 0.004, glass, 0, 0.135, 0.040);
  for (const k of [-1, 1]) {
    box(terminal, 0.008, 0.002, 0.001, mark, k * 0.005, 0.135 + k * 0.002, 0.0425);
    box(terminal, 0.002, 0.008, 0.001, mark, k * 0.002, 0.135 + k * 0.006, 0.0425);
  }
  const panel = new THREE.Group();
  panel.position.set(0, 0.097, 0.033);
  panel.rotation.x = -0.32;
  terminal.add(panel);
  box(panel, 0.174, 0.293, 0.016, steel, 0, -0.1465, 0);
  const display = new THREE.Mesh(new THREE.PlaneGeometry(0.167, 0.257),
    new THREE.MeshBasicMaterial({map: floorGrid()}));
  display.position.set(0, -0.129, 0.0085);
  panel.add(display);
  const button = new THREE.Mesh(new THREE.CircleGeometry(0.013, 20), inset);
  button.position.set(0, -0.275, 0.0086);
  panel.add(button);
  const cap = new THREE.Mesh(new THREE.CircleGeometry(0.0107, 20), steel);
  cap.position.set(0, -0.275, 0.0093);
  panel.add(cap);
  const symbol = new THREE.Shape();
  symbol.absarc(0, -0.0015, 0.004, 0, Math.PI * 2);
  const hole = new THREE.Path();
  hole.absarc(0, -0.0015, 0.0027, 0, Math.PI * 2, true);
  symbol.holes.push(hole);
  const ring = new THREE.Mesh(new THREE.ShapeGeometry(symbol, 12), inset);
  ring.position.set(-0.0008, -0.275, 0.0098);
  panel.add(ring);
  const stroke = new THREE.Mesh(new THREE.PlaneGeometry(0.0015, 0.012), inset);
  stroke.position.set(0.0007, -0.2745, 0.010);
  stroke.rotation.z = 0.42;
  panel.add(stroke);
  return terminal;
}

function floorGrid() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 384;
  const ctx = canvas.getContext('2d');
  const bg = ctx.createLinearGradient(0, 0, 90, 384);
  bg.addColorStop(0, '#10171b');
  bg.addColorStop(0.64, '#0e1620');
  bg.addColorStop(1, '#123252');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 256, 384);
  ctx.fillStyle = '#aebfc7';
  ctx.textAlign = 'center';
  ctx.font = '13px Helvetica, sans-serif';
  ctx.fillText('Select destination or swipe', 128, 36);
  for (const x of [61, 195]) {
    ctx.strokeStyle = '#c6d4da';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(x, 61, 13, 0, 2 * Math.PI); ctx.stroke();
  }
  ctx.fillText('−', 61, 66); ctx.fillText('+', 195, 66);
  const floors = [['16','17','18'], ['13','14','15'], ['10','11','12'],
    ['7','8','9'], ['4','5','6'], ['1R','2','3'], ['B','','☆1']];
  ctx.font = '30px "Arial Narrow", Helvetica, sans-serif';
  ctx.fillStyle = '#e3f4ff';
  floors.forEach((row, i) => row.forEach((label, j) => ctx.fillText(label, 49 + 79*j, 123 + 39*i)));
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}
