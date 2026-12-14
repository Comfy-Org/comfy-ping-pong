import * as THREE from 'three';

/**
 * Filtered sunlight projected from static scenery. The RGB masks record
 * occlusion above three different receiver heights using the same sun rays.
 * Origin and axes describe the lower-left corner and edges of the bake in
 * world XZ. Throw is the horizontal displacement per metre of caster height
 * along those two axes. Colour textures and their repeating UVs stay intact.
 */
export class GroundSunMask {
  // Orthographically project a small set of static, batched triangles. Layer
  // opacity models the difference between a translucent screen and solid metal.
  static fromTriangles(layers,frame,pixelsPerMetre=24){
    const {origin,axisU,axisV,size,throwPerMetre,referenceHeight}=frame;
    const canvas=document.createElement('canvas');
    canvas.width=Math.ceil(size[0]*pixelsPerMetre);canvas.height=Math.ceil(size[1]*pixelsPerMetre);
    const ctx=canvas.getContext('2d');
    ctx.fillStyle='#000';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.lineWidth=.45;
    const unit=axis=>new THREE.Vector2(...axis).normalize(),u=unit(axisU),v=unit(axisV);
    for(const [vertices,ink] of layers){
      ctx.fillStyle=ctx.strokeStyle=ink;
      for(let i=0;i<vertices.length;i+=9){
        ctx.beginPath();
        for(let j=i;j<i+9;j+=3){
          const x=vertices[j]-origin[0],z=vertices[j+2]-origin[1],h=vertices[j+1]-referenceHeight;
          const a=(x*u.x+z*u.y+throwPerMetre[0]*h)/size[0]*canvas.width;
          const b=(1-(x*v.x+z*v.y+throwPerMetre[1]*h)/size[1])*canvas.height;
          if(j===i)ctx.moveTo(a,b);else ctx.lineTo(a,b);
        }
        ctx.closePath();ctx.fill();ctx.stroke();
      }
    }
    return new GroundSunMask(new THREE.CanvasTexture(canvas),frame);
  }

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
