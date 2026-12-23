import * as THREE from 'three';
import { waterfrontReflectionUniforms, waterfrontReflectionShader } from './WaterfrontReflections.js';

// Shared by the surface and the distant strip below the surveyed hills.
export const bayHorizonColor=new THREE.Color('#94afbf');

export function createBayWater(reflectionGroups){
  const groups=reflectionGroups.filter(group=>group.faces.length);
  const waves=new THREE.TextureLoader().load(new URL('./textures/bay-wave-slopes.webp',import.meta.url).href);
  waves.wrapS=waves.wrapT=THREE.RepeatWrapping;
  waves.anisotropy=8;
  waves.flipY=false;
  // Linear RG stores the signed wave slopes. Blue stores shorter crosswind facets.
  // Mip filtering averages out unresolved ripples at oblique viewing angles.
  return new THREE.ShaderMaterial({
    name:'Embarcadero bay water',
    defines:{
      REFLECTION_GROUPS:groups.length,
      REFLECTION_FACES:groups.reduce((sum,g)=>sum+g.faces.length,0),
    },
    uniforms:{
      time:{value:0},waves:{value:waves},horizon:{value:bayHorizonColor},
      ...waterfrontReflectionUniforms(groups),
    },
    side:THREE.DoubleSide,
    vertexShader:/* glsl */ `
      varying vec3 world;
      void main(){
        world=(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
    fragmentShader:/* glsl */ `
      varying vec3 world;
      uniform float time;
      uniform sampler2D waves;
      uniform vec3 horizon;
      ${waterfrontReflectionShader}
      void main(){
        vec2 p=world.xz;
        vec3 viewRay=normalize(world-cameraPosition);
        float d=distance(world,cameraPosition);
        // Crosswind travels on a different heading from the longer wind waves.
        // Rotate sampled slopes back into world coordinates before combining.
        const mat2 crossWind=mat2(.8,.6,-.6,.8);
        const mat2 offshore=mat2(.6,-.8,.8,.6);
        vec2 swell=(texture2D(waves,offshore*p/84.+time*vec2(-.004,.002)).rg-.5)*offshore;
        vec3 wind=texture2D(waves,p/22.+time*vec2(-.009,.004)).rgb-.5;
        vec3 chop=texture2D(waves,p/5.8+time*vec2(-.021,.011)+.022*swell).rgb-.5;
        vec2 rill=(texture2D(waves,crossWind*p/1.9+time*vec2(.045,-.031)).rg-.5)*crossWind;
        vec2 slope=.17*swell+.25*wind.rg+.28*chop.rg+.19*rill;
        vec3 normal=normalize(vec3(slope.x,1.,slope.y));
        float facing=dot(slope,-viewRay.xz)*10.;
        float facet=facing*inversesqrt(1.+facing*facing);
        vec3 water=mix(vec3(.074,.146,.229),vec3(.099,.182,.290),smoothstep(8.,56.,d));
        water+=vec3(.085,.120,.163)*facet+vec3(.032,.040,.054)*facet*facet;
        float horizonMix=smoothstep(85.,620.,d);
        water=mix(water,horizon,horizonMix);
        // Even near the horizon, resolved wave slopes break up the skylight.
        water+=vec3(.048,.053,.055)*facet*horizonMix*(1.-smoothstep(370.,950.,d));
        water=waterfrontReflection(world,viewRay,normal,water);
        // Short crosswind facets catch sky light even across the shed reflection.
        float sparkle=wind.b*.75+chop.b*.82;
        water+=vec3(.17,.21,.24)*sparkle*(1.-smoothstep(110.,380.,d));
        gl_FragColor=vec4(water,1.);
        #include <colorspace_fragment>
      }`,
  });
}
