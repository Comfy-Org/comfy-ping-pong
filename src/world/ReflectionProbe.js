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

/** Sample a room probe at the intersection of the reflected ray and its enclosing walls.
 * This keeps a doorway or a cove in its own bay as the viewer walks along the hall.
 * For static architecture and rigid meshes with standard or physical materials.
 */
export function applyRoomProbe(material, texture, center, bounds, interiorLightBands = null) {
  material.envMap = texture;
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, {
      probeCenter: { value: center }, probeMin: { value: bounds.min }, probeMax: { value: bounds.max },
    });
    shader.vertexShader = 'varying vec3 vProbePosition;\n' + shader.vertexShader.replace('#include <worldpos_vertex>',
      '#include <worldpos_vertex>\n#ifdef USE_ENVMAP\n vProbePosition = worldPosition.xyz;\n#endif');
    let sample = THREE.ShaderChunk.envmap_physical_pars_fragment.replace('envMapRotation * reflectVec',
      'envMapRotation * roomReflection(reflectVec)');
    if (interiorLightBands) {
      shader.uniforms.interiorLightBands = { value: interiorLightBands };
      // The static cube averages the narrow glints on the door rails into a
      // single texel. Sample their higher-frequency radiance in room space.
      sample = 'uniform sampler2D interiorLightBands;\n' + sample.replace(
        'return envMapColor.rgb * envMapIntensity;',
        `vec3 ray = roomReflection(reflectVec);
         float u = atan(ray.x, -ray.z) / 6.2831853 + 0.5;
         float v = clamp(ray.y * 0.5 + 0.5, 0.0, 1.0);
         float indoor = smoothstep(0.03, 0.30, -reflectVec.z);
         float band = texture2D(interiorLightBands, vec2(u, v)).r;
         envMapColor.rgb += vec3(0.98, 0.70, 0.31) * band * indoor;
         return envMapColor.rgb * envMapIntensity;`
      );
    }
    shader.fragmentShader = shader.fragmentShader.replace('#include <envmap_physical_pars_fragment>', `
      varying vec3 vProbePosition;
      uniform vec3 probeCenter, probeMin, probeMax;
      vec3 roomReflection(vec3 ray) {
        vec3 start = clamp(vProbePosition, probeMin + 0.001, probeMax - 0.001);
        vec3 toWall = mix(start - probeMin, probeMax - start, step(vec3(0.0), ray));
        vec3 travel = toWall / max(abs(ray), vec3(0.00001));
        return normalize(start + ray * min(min(travel.x, travel.y), travel.z) - probeCenter);
      }
      ${sample}`);
  };
  material.customProgramCacheKey = () => interiorLightBands ? 'room-probe-bands' : 'room-probe';
  material.needsUpdate = true;
}
