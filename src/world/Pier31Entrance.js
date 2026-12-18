import * as THREE from 'three';
import {facadeLettering} from './FacadeLettering.js';
import {turned} from './WaterfrontFixtures.js';

// Signed station and outward depth in the portal's wall frame.
export const pier31WheelGuards=[[-5.78,-.08],[-5.19,-2.31],[5.78,-.08],[5.19,-2.31]];

// Model the shade from the arch on the recessed metalwork. The waterfront
// lies outside the lobby sun's shadow camera. Project the actual light through
// the outer arch so only direct sunlight changes at the edge of the opening.
function inArchLight(w,base,color) {
  const material=base.clone();
  material.color.set(color);
  material.roughness=.73;
  material.onBeforeCompile=shader=>{
    shader.uniforms.pierFace={value:new THREE.Vector4(...w.origin,w.tx,w.tz)};
    shader.vertexShader=shader.vertexShader.replace('#include <common>',`
      #include <common>
      uniform vec4 pierFace;
      varying vec3 vPierOpening;
    `).replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vec2 faceOffset=position.xz-pierFace.xy;
      vPierOpening=vec3(dot(faceOffset,pierFace.zw),position.y,
                        dot(faceOffset,vec2(-pierFace.w,pierFace.z)));
    `);
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`
      #include <common>
      uniform vec4 pierFace;
      varying vec3 vPierOpening;
    `).replace('#include <lights_fragment_end>',`
      #include <lights_fragment_end>
      #if NUM_DIR_LIGHTS > 0
        vec3 sun=inverseTransformDirection(directionalLights[0].direction,viewMatrix);
        float incidence=dot(sun.xz,vec2(-pierFace.w,pierFace.z));
        float distanceToFace=max(-vPierOpening.z,0.0)/max(incidence,0.01);
        vec2 atFace=vPierOpening.xy+distanceToFace*vec2(dot(sun.xz,pierFace.zw),sun.y);
        vec2 arch=vec2(atFace.x/5.83,max(atFace.y-4.85,0.0)/6.05);
        float lit=step(0.0,incidence)*(1.0-smoothstep(.986,1.014,length(arch)));
        reflectedLight.directDiffuse*=lit;
        reflectedLight.directSpecular*=lit;
      #endif
    `);
  };
  return material;
}

// September 2026 shows two independent shutters with the left one raised.
// Only model the visible reveal. Depths, slat pitch and guard radii are estimates.
export function pier31Entrance(batch,w,m,parent) {
  const steel=inArchLight(w,m.shutter,'#88877d');
  const transom=inArchLight(w,m.iron,'#545756');
  const iron=inArchLight(w,m.frame,'#5d605b');
  const width=5.26,head=6.04,back=-4.68;
  w.box(m.entryShade,-width,.07,.058,4.60,back-.05,back);
  w.box(m.entryShade,-width,-width+.05,.058,4.60,back,-2.45);
  w.box(m.entryShade,-.03,.04,.058,4.60,back,-2.45);
  w.box(m.entryShade,-width,.04,4.55,4.60,back,-2.45);
  const floor=inArchLight(w,m.vault,'#514f47');
  w.box(floor,-width,width,.045,.061,back,-2.44);

  // Rolled sheet has a broad face, rounded heel and a narrow interlocking lip.
  // Keep the two bottom rails at their respective shutter heights.
  for(const [left,right,sill] of [[-width,-.035,4.54],[.035,width,.082]]){
    w.panel(iron,left,right,sill,head,-2.52);
    for(let top=head;top>sill;top-=.105){
      const bottom=Math.max(sill,top-.105),pitch=top-bottom;
      const profile=[[top,-2.482],[bottom+.30*pitch,-2.480],
        [bottom+.12*pitch,-2.474],[bottom,-2.486]];
      for(let i=1;i<profile.length;i++){
        const [a,d]=profile[i-1],[b,e]=profile[i];
        batch.quad(steel,w.point(left,b,e),w.point(right,b,e),w.point(right,a,d),w.point(left,a,d));
      }
    }
    w.box(iron,left,right,sill,sill+.063,-2.51,-2.424);
  }
  for(const u of [-width,0,width])
    w.box(iron,u-.04,u+.04,.063,head,-2.54,-2.398);
  w.box(iron,-width,width,head-.048,head+.071,-2.52,-2.37);

  // Segment the dark infill at the crown to follow the curved soffit.
  const spring=4.85,rise=5.45,extent=width*Math.sqrt(1-((head-spring)/rise)**2);
  const topAt=u=>spring+rise*Math.sqrt(Math.max(0,1-(u/width)**2));
  for(let i=0;i<32;i++){
    const a=extent*(2*i/32-1),b=extent*(2*(i+1)/32-1);
    batch.quad(transom,w.point(a,head,-2.49),w.point(b,head,-2.49),
      w.point(b,topAt(b)+.035,-2.49),w.point(a,topAt(a)+.035,-2.49));
  }
  for(const u of [-3,-1,1,3])
    w.box(iron,u-.014,u+.014,head,topAt(u),-2.51,-2.464);

  // Square pale lettering sits inside the raised outer lip of the black plate.
  const plate=m.iron.clone();plate.color.set('#393b39');plate.roughness=.56;
  w.box(plate,-7.66,-5.94,2.15,2.77,.143,.195);
  for(const y of [2.20,2.70])w.box(m.lip,-7.61,-5.99,y,y+.018,.194,.211);
  for(const u of [-7.61,-6.008])w.box(m.lip,u,u+.018,2.20,2.717,.194,.211);
  facadeLettering(parent,w,'PIER - 31',-6.80,2.46,.214,1.41,.32,'#e3dfd1','Arial, sans-serif');
  // The 2012 photograph resolves the bell-shaped cast wheel guards in pairs.
  const cast=m.iron.clone();cast.color.set('#656568');cast.metalness=.32;cast.roughness=.49;
  for(const [station,depth] of pier31WheelGuards){
    const [x,,z]=w.point(station,0,depth);
    turned(batch,cast,x,z,[[.056,.24],[.086,.245],[.14,.207],[.28,.134],
      [.42,.097],[.50,.091],[.539,.071],[.558,.034],[.560,0]],16);
  }
}
