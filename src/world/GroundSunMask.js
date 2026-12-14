import * as THREE from 'three';

/**
 * Filtered sunlight projected from static scenery. The RGB masks record
 * occlusion above three different receiver heights using the same sun rays.
 * Origin and axes describe the lower-left corner and edges of the bake in
 * world XZ. Throw is the horizontal displacement per metre of caster height
 * along those two axes. Colour textures and their repeating UVs stay intact.
 */
export class GroundSunMask {
  constructor(source, {origin, axisU, axisV, size, throwPerMetre, referenceHeight, shade}) {
    const mask = source.isTexture ? source : new THREE.TextureLoader().load(source);
    mask.anisotropy = 8;
    this.uniforms = {
      sunMask: {value: mask},
      sunMaskOrigin: {value: new THREE.Vector2(...origin)},
      sunMaskU: {value: new THREE.Vector2(...axisU).normalize().divideScalar(size[0])},
      sunMaskV: {value: new THREE.Vector2(...axisV).normalize().divideScalar(size[1])},
      sunMaskThrow: {value: new THREE.Vector2(throwPerMetre[0] / size[0], throwPerMetre[1] / size[1])},
      sunMaskHeight: {value: referenceHeight},
      sunMaskShade: {value: new THREE.Vector3(...shade)},
    };
  }

  apply(material, channel) {
    const compile = material.onBeforeCompile;
    const cacheKey = material.customProgramCacheKey();
    material.customProgramCacheKey = () => cacheKey + '/ground-sun-mask';
    material.onBeforeCompile = (shader, renderer) => {
      compile.call(material, shader, renderer);
      Object.assign(shader.uniforms, this.uniforms, {sunMaskChannel: {value: channel}});
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', `
          #include <common>
          uniform vec2 sunMaskOrigin, sunMaskU, sunMaskV, sunMaskThrow;
          uniform float sunMaskHeight;
          varying vec2 vSunMaskUV;
        `)
        .replace('#include <project_vertex>', `
          #include <project_vertex>
          vec4 maskPosition = vec4(transformed, 1.0);
          #ifdef USE_INSTANCING
            maskPosition = instanceMatrix * maskPosition;
          #endif
          maskPosition = modelMatrix * maskPosition;
          vec2 ground = maskPosition.xz - sunMaskOrigin;
          vSunMaskUV = vec2(dot(ground, sunMaskU), dot(ground, sunMaskV))
                     + sunMaskThrow * (maskPosition.y - sunMaskHeight);
        `);
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `
          #include <common>
          uniform sampler2D sunMask;
          uniform vec3 sunMaskChannel, sunMaskShade;
          varying vec2 vSunMaskUV;
        `)
        .replace('#include <opaque_fragment>', `
          vec3 occlusion = texture2D(sunMask, vSunMaskUV).rgb;
          vec2 inside = step(vec2(0.0), vSunMaskUV) * step(vSunMaskUV, vec2(1.0));
          outgoingLight *= mix(vec3(1.0), sunMaskShade, dot(occlusion, sunMaskChannel) * inside.x * inside.y);
          #include <opaque_fragment>
        `);
    };
    material.needsUpdate = true;
    return material;
  }
}
