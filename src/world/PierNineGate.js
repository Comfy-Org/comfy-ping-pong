import * as THREE from 'three';
import { beam, turned } from './WaterfrontFixtures.js';

// Rivera's elevation and Tfinc's oblique view show a raised slatted door
// and flared guards at the arch feet. Retain the game's glazed closure at
// the back of the recess. Sections and small hardware are estimates.
const floor=.054, gate=-4.55;
const stiles=[-4.52,-2.33,-.97,0,.97,2.33,4.52];

// The waterfront sits outside the dynamic shadow camera. One local mask
// shades the original paving and its joints without changing foot height.
function gateShade(batch,w,r){
  const width=512,height=256,reach=1.25;
  const pixels=new Uint8Array(width*height*4);
  for(let j=0;j<height;j++){
    const d=gate+(reach-gate)*(j+.5)/height;
    const light=THREE.MathUtils.smoothstep(d,gate,reach);
    for(let i=0;i<width;i++){
      const x=(2*(i+.5)/width-1)*(r+.45);
      const edge=r-Math.abs(x);
      const jamb=Math.hypot(Math.max(0,edge),Math.max(0,d));
      const foot=Math.hypot(edge-.08,Math.max(0,d-.09,-.51-d));
      let transmission=1-.76*(1-light)*(1-THREE.MathUtils.smoothstep(-edge,0,.4));
      transmission*=1-.6*Math.exp(-jamb*5.5);
      transmission*=1-.78*Math.exp(-foot*11);
      const sill=d-gate;
      if(sill<.65){
        transmission*=1-.82*Math.exp(-sill*8);
        for(const x0 of stiles){
          const offset=Math.hypot(x-x0,Math.max(0,sill-.13));
          transmission*=1-.8*Math.exp(-offset*16);
        }
      }
      pixels[4*(j*width+i)+3]=Math.round(255*(1-transmission));
    }
  }
  const map=new THREE.DataTexture(pixels,width,height);
  map.generateMipmaps=true;
  map.magFilter=THREE.LinearFilter;
  map.minFilter=THREE.LinearMipmapLinearFilter;
  map.needsUpdate=true;
  const shade=new THREE.MeshBasicMaterial({map,transparent:true,depthWrite:false,
    polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
  batch.surfaceUVs ??= new Map();
  batch.surfaceUVs.set(shade,[0,0,0,1,1,1,0,0,1,1,1,0]);
  const p=(x,d)=>w.point(x,floor+.006,d);
  batch.quad(shade,p(-r-.45,gate),p(-r-.45,reach),p(r+.45,reach),p(r+.45,gate));
}

// A low cast wheel guard with a flared skirt and radiused shoulders.
// The skirt sits inside the gate foot colliders in allowPierNine.
function guard(batch,w,side,r,iron,edge){
  const profile=[[floor,.16,.37],[.11,.16,.37],[.14,.15,.35],
    [.22,.113,.25],[.31,.087,.165],[.52,.087,.165],[.565,.075,.14],[.59,.043,.085]];
  const rings=profile.map(([y,width,length])=>{
    const at=(x,d)=>w.point(side*(r-x),y,d-.20);
    return [at(0,-length),at(width*.68,-length),at(width,-length*.71),
      at(width,length*.71),at(width*.68,length),at(0,length)];
  });
  for(let i=1;i<rings.length;i++){
    const a=rings[i-1],b=rings[i];
    for(let k=0;k<5;k++)batch.quad(i===2||i===6?edge:iron,a[k],a[k+1],b[k+1],b[k]);
  }
  const top=rings.at(-1);
  for(let i=1;i<5;i++)batch.triangle(iron,top[0],top[i],top[i+1]);
}

export function buildPierNineGate(batch,w,solid,glass,r,spring,rise){
  const steel=solid('#20272a',.52),iron=solid('#333a3d',.56);
  const edge=solid('#818989',.44),rubber=solid('#171b1e',.86);
  const slat=solid('#44484e',.65);
  gateShade(batch,w,r);

  // Folded shutter courses run into the vault. Each lip narrows with
  // the arch, and the bottom channel projects ahead of the dark transom.
  w.panel(steel,-r,r,5.16,9.48,gate-.02);
  for(let y=6.48;y<spring+rise-.08;y+=.092){
    const span=r*Math.sqrt(1-((y+.08-spring)/rise)**2);
    w.panel(iron,-span,span,y,y+.078,gate+.04);
    batch.quad(steel,w.point(-span,y,gate+.04),w.point(span,y,gate+.04),
      w.point(span,y+.022,gate+.074),w.point(-span,y+.022,gate+.074));
  }
  w.box(steel,-r,r,5.37,6.48,gate-.02,gate+.28);
  w.box(slat,-r,r,6.13,6.47,gate+.28,gate+.35);
  w.box(edge,-r,r,6.45,6.49,gate+.33,gate+.38);
  w.box(iron,-r,r,5.37,5.49,gate+.25,gate+.34);
  w.box(rubber,-r,r,5.29,5.38,gate+.23,gate+.31);
  w.box(steel,-.13,.13,6.37,6.49,gate+.35,gate+.4);

  // Set the glass back from the frame and keep the centre seam closed.
  w.panel(rubber,-r,r,floor,5.18,gate-.04);
  glass.addPanel(w,[-4.52,4.52],[.18,5.16],{columns:[0,6],rows:[0,2],
    depth:gate,filter:[.028,.031,.033],interiorGlow:.002});
  for(const x of stiles){
    if(!x)continue;
    w.box(steel,x-.046,x+.046,floor,5.24,gate-.025,gate+.096);
    w.box(iron,x-.025,x+.025,.17,5.21,gate+.096,gate+.112);
    w.box(iron,x-.074,x+.074,floor,.094,gate-.03,gate+.15);
  }
  for(const y of [2.46,3.89,5.16]){
    w.box(steel,-r,r,y,y+.097,gate-.036,gate+.081);
    w.box(iron,-r,r,y+.076,y+.097,gate+.081,gate+.102);
  }
  for(const side of [-1,1]){
    const span=(a,b)=>side===1?[a,b]:[-b,-a];
    const bar=(mat,a,b,y,h,back,front)=>w.box(mat,...span(a,b),y,h,gate+back,gate+front);
    guard(batch,w,side,r,iron,edge);
    bar(iron,4.53,r,floor,5.32,0,.17);
    bar(edge,4.52,4.55,.15,5.26,.17,.19);
    bar(steel,.009,.064,.09,2.46,0,.12);
    bar(steel,.009,4.53,.09,.25,0,.097);
    bar(iron,.009,4.53,.23,.26,.097,.115);
    bar(iron,.009,.97,.94,1.035,0,.105);
    for(const y of [.32,1.17,2.15]){
      bar(iron,.857,.99,y,y+.085,.096,.133);
      const [hx,,hz]=w.point(side*.947,y,gate+.145);
      turned(batch,edge,hx,hz,[[y-.024,.016],[y-.012,.024],[y,.019],
        [y+.085,.019],[y+.089,.022],[y+.099,.022],[y+.105,0]],8);
    }
    const point=(y,offset)=>w.point(side*.145,y,gate+offset);
    const [px,,pz]=point(1,.185);
    turned(batch,edge,px,pz,[[.977,0],[.98,.015],[.99,.019],
      [1.39,.019],[1.399,.015],[1.401,0]],10);
    for(const y of [1,1.38]){
      bar(iron,.101,.189,y-.044,y+.044,0,.12);
      beam(batch,edge,point(y,.12),point(y,.185),.035);
    }
    // A slim shutter guide follows each jamb down to the flared casting.
    w.box(steel,...span(r-.071,r),.15,4.88,-.33,-.19);
    w.box(iron,...span(r-.084,r-.07),.19,4.85,-.22,-.18);
    for(const y of [.84,2.02,3.20,4.38]){
      w.box(iron,...span(r-.09,r),y,y+.074,-.41,-.13);
      for(const d of [-.37,-.165])w.box(edge,...span(r-.097,r-.09),y+.022,y+.052,d-.015,d+.015);
    }
  }
  w.box(steel,-.064,.064,2.46,5.23,gate,gate+.12);
  w.box(iron,-.14,.14,floor,.097,gate-.025,gate+.16);
}
