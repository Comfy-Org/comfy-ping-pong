import * as THREE from 'three';

/** Capture a static reflection once. All panes sharing this probe sample the same cube map. */
export function captureEnvironment(renderer, group, position, { resolution = 128, far = 32, exclude = [] } = {}) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#c9d3d8');
  const target = new THREE.WebGLCubeRenderTarget(resolution, { type: THREE.HalfFloatType });
  const camera = new THREE.CubeCamera(0.10, far, target);
  camera.position.copy(position);
  const parent = group.parent;
  const visible = group.visible;
  const shadows = renderer.shadowMap.enabled;
  const previousTarget = renderer.getRenderTarget();
  const visibility = exclude.map(item => item.visible);
  try {
    for (const item of exclude) item.visible = false;
    scene.add(group);
    group.visible = true;
    renderer.shadowMap.enabled = false;
    camera.update(renderer, scene);
  } finally {
    exclude.forEach((item, index) => { item.visible = visibility[index]; });
    group.removeFromParent();
    parent?.add(group);
    group.visible = visible;
    renderer.shadowMap.enabled = shadows;
    renderer.setRenderTarget(previousTarget);
  }
  return target;
}
