import * as THREE from 'three';

/** Bake a static interior once, before attaching exterior scenery or moving actors. */
export function captureRoomReflections(renderer, room, position) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#c9d3d8');
  const target = new THREE.WebGLCubeRenderTarget(128, { type: THREE.HalfFloatType });
  const camera = new THREE.CubeCamera(0.10, 32, target);
  camera.position.copy(position);
  const parent = room.parent;
  const visible = room.visible;
  const shadows = renderer.shadowMap.enabled;
  const previousTarget = renderer.getRenderTarget();
  try {
    scene.add(room);
    room.visible = true;
    renderer.shadowMap.enabled = false;
    camera.update(renderer, scene);
  } finally {
    room.removeFromParent();
    parent?.add(room);
    room.visible = visible;
    renderer.shadowMap.enabled = shadows;
    renderer.setRenderTarget(previousTarget);
  }
  return target;
}
