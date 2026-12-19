import * as THREE from 'three';
import {facadeLettering} from './FacadeLettering.js';
import {turned} from './WaterfrontFixtures.js';

// Signed station and outward depth in the portal's wall frame.
export const pier31WheelGuards=[[-5.78,-.08],[-5.19,-2.31],[5.78,-.08],[5.19,-2.31]];

// Model the shade from the arch on the recessed metalwork. The waterfront
// lies outside the lobby sun's shadow camera. Project the actual light through
// the outer arch so only direct sunlight changes at the edge of the opening.
function inArchLight(w,base,color,foldPitch=0) {
  const material=base.clone();
  material.color.set(color);
  material.roughness=.73;
  material.onBeforeCompile=shader=>{
    shader.uniforms.foldPitch={value:foldPitch};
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
      uniform float foldPitch;
    `).replace('#include <normal_fragment_maps>',`
      #include <normal_fragment_maps>
      // Blend to the sheet normal when a fold falls below pixel scale.
      // This keeps the ribs from shimmering across the median.
      if(foldPitch>0.){
        vec3 sheet=mat3(viewMatrix)*vec3(-pierFace.w,0.,pierFace.z);
        float coverage=smoothstep(.14,.58,fwidth(vPierOpening.y)/foldPitch);
        normal=normalize(mix(normal,sheet,coverage*step(abs(vPierOpening.z+2.49),.024)));
      }
    `).replace('#include <lights_fragment_end>',`
      #include <lights_fragment_end>
      #if NUM_DIR_LIGHTS > 0
        vec3 sun=inverseTransformDirection(directionalLights[0].direction,viewMatrix);
        float incidence=dot(sun.xz,vec2(-pierFace.w,pierFace.z));
        float distanceToFace=max(-vPierOpening.z,0.0)/max(incidence,0.01);
        vec2 atFace=vPierOpening.xy+distanceToFace*vec2(dot(sun.xz,pierFace.zw),sun.y);
        vec2 arch=vec2(atFace.x/5.83,max(atFace.y-4.85,0.0)/6.05);
        float lit=step(0.0,incidence)*(1.0-smoothstep(.986,1.014,length(arch)));
        // The raised leaf still shades the top of the reveal. Project
        // to the shutter plane as well as to the outer face of the arch.
        float behind=max(0.,-vPierOpening.z-2.48);
        vec2 gate=vPierOpening.xy+behind*vec2(dot(sun.xz,pierFace.zw),sun.y)/max(.01,incidence);
        float through=(1.-smoothstep(4.38,4.54,gate.y))*(1.-smoothstep(-.15,0.,gate.x))
                      *smoothstep(-5.26,-5.11,gate.x);
        lit*=mix(1.,through,smoothstep(.04,.14,behind));
        reflectedLight.directDiffuse*=lit;
        reflectedLight.directSpecular*=lit;
      #endif
    `).replace('#include <opaque_fragment>',`
      // Indirect daylight falls off behind the shutter and at the
      // junction between the steel and the splayed arch lining.
      float recess=smoothstep(2.51,4.68,-vPierOpening.z);
      vec2 radial=vec2(vPierOpening.x/5.23,max(0.,vPierOpening.y-4.85)/5.45);
      float edge=1.-.55*smoothstep(.92,1.,length(radial));
      outgoingLight*=edge*mix(vec3(1.),vec3(.055,.072,.095),recess);
      float bounce=1.-smoothstep(.2,4.55,vPierOpening.y);
      outgoingLight+=vec3(.006,.008,.012)*bounce*edge*smoothstep(2.55,3.30,-vPierOpening.z);
      #include <opaque_fragment>
    `);
  };
  return material;
}

// The upward photograph resolves narrow horizontal leaves, running right
// into the arch. Each fold ends on the ellipse rather than a vertical trim.
function crownShutter(batch,w,m,head,pitch) {
  const spring=4.85,rise=5.45,radius=5.23;
  const span=y=>radius*Math.sqrt(Math.max(0,1-((y-spring)/rise)**2))+.025;
  for(let y=head;y<spring+rise;y+=pitch){
    const top=Math.min(y+pitch,spring+rise);
    const fold=(a,b,d,e)=>{
      const l=span(a),r=span(b);
      batch.quad(m,w.point(-l,a,d),w.point(l,a,d),w.point(r,b,e),w.point(-r,b,e));
    };
    const hem=y+(top-y)*.19;
    fold(y,hem,-2.512,-2.484);
    fold(hem,top,-2.484,-2.512);
  }
}

// Only the first shadowed reveal is visible below the raised leaf. Stop at
// the existing backing plane. The jamb returns and header depths are estimates.
function shutterRecess(w,m,iron,width,sill,back){
  const lining=inArchLight(w,m.entryShade,'#4e5256');
  const floor=inArchLight(w,m.vault,'#6e6a62');
  w.box(lining,-width,.04,.058,sill,back-.05,back);
  w.box(lining,-width,-width+.05,.058,sill,back,-2.45);
  w.box(lining,-.03,.04,.058,sill,back,-2.45);
  w.box(lining,-width,.04,sill,sill+.09,back,-2.45);
  w.box(floor,-width,width,.045,.061,back,-2.44);
  for(const d of [-2.68,-4.24]){
    w.box(iron,-width,0,sill-.19,sill,d-.20,d);
    for(const x of [-width+.13,-.095]){
      w.box(iron,x-.065,x+.065,.062,sill-.19,d-.18,d);
      w.box(iron,x-.075,x+.075,sill-.32,sill-.19,d-.23,d+.05);
    }
  }
  for(let i=1;i<5;i++){
    const x=-width+i*width/5;
    w.box(iron,x-.044,x+.044,sill-.085,sill,-4.24,-2.83);
  }
}

// September 2026 shows two independent shutters with the left one raised.
// Only model the visible reveal. Depths, slat pitch and guard radii are estimates.
export function pier31Entrance(batch,w,m,parent) {
  const slatPitch=.105,crownPitch=.086;
  const steel=inArchLight(w,m.shutter,'#88877d',slatPitch);
  const transom=inArchLight(w,m.iron,'#555965',crownPitch);
  const iron=inArchLight(w,m.frame,'#555753');
  const width=5.26,head=6.38,raised=4.54;
  shutterRecess(w,m,iron,width,raised,-4.68);
  // Rolled sheet has a broad face, rounded heel and a narrow interlocking lip.
  // Keep the two bottom rails at their respective shutter heights.
  for(const [left,right,sill] of [[-width,-.035,raised],[.035,width,.082]]){
    w.panel(iron,left,right,sill,head,-2.52);
    for(let top=head;top>sill;top-=slatPitch){
      const bottom=Math.max(sill,top-slatPitch),pitch=top-bottom;
      const profile=[[top,-2.482],[bottom+.30*pitch,-2.480],
        [bottom+.12*pitch,-2.474],[bottom,-2.486]];
      for(let i=1;i<profile.length;i++){
        const [a,d]=profile[i-1],[b,e]=profile[i];
        batch.quad(steel,w.point(left,b,e),w.point(right,b,e),w.point(right,a,d),w.point(left,a,d));
      }
    }
    w.box(iron,left,right,sill,sill+.074,-2.58,-2.424);
    w.box(steel,left,right,sill+.064,sill+.095,-2.435,-2.404);
  }
  // Paired channels capture the shutter edges. The centre guide stays
  // behind the public walk, in the same plane as the original post.
  for(const u of [-width,0,width]){
    w.box(iron,u-.065,u+.065,.063,head,-2.54,-2.417);
    for(const side of [-1,1]){
      const x=u+side*.052;
      w.box(steel,x-.012,x+.012,.063,head,-2.418,-2.396);
    }
  }
  w.box(iron,-width,width,head-.085,head+.09,-2.55,-2.38);
  w.box(steel,-width,width,head+.03,head+.095,-2.40,-2.345);
  crownShutter(batch,w,transom,head,crownPitch);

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
