// Pier 15 north loading gallery. EHDD's ground plan and section A (Architect,
// June 2013, pp. 286–289) establish the bay spacing and canopy section.
// The lower openings and steel sash are fitted to Bruce Damonte's lagoon
// photographs and NorCal Aerial Vision's 2025 Pier 17 view. Depths are estimates.
import * as THREE from 'three';
import { pierPoint, reflectionBox } from './PierOne.js';
import { CurtainWallGlazing } from './CurtainWallGlazing.js';
import { RoomReflectionProbe } from './RoomReflectionProbe.js';
import { beam } from './WaterfrontFixtures.js';

export function buildPier15LoadingGallery(batch, w, terrace, solid, parent) {
  const length=w.length, bays=14, pitch=length/bays;
  const concrete=solid('#e2ded3');
  const finish=new THREE.TextureLoader().load(new URL('./textures/pier-15-gallery-concrete.webp',import.meta.url).href);
  finish.wrapS=finish.wrapT=THREE.RepeatWrapping;
  finish.colorSpace=THREE.SRGBColorSpace;
  finish.anisotropy=8;
  finish.repeat.set(1/pitch,1/7.415);
  finish.offset.set(-(w.origin[0]*w.tx+w.origin[1]*w.tz)/pitch,-.055/7.415);
  concrete.map=concrete.emissiveMap=finish;
  concrete.userData={wallTiling:true,wallBasis:[w.tx,w.tz]};
  concrete.emissive.set('#625e54'); concrete.emissiveIntensity=.33;
  const frame=solid('#323b38'), flashing=solid('#909590'), doorFrame=solid('#424842');
  const inner=solid('#746d5e'), shutter=solid('#585b52'), reveal=solid('#5d5d52');
  const light=solid('#f4e1b4');
  light.emissive.set('#ffe1a3'); light.emissiveIntensity=.65;
  // The Port lagoon view (June 2024, slide 17) shows the sill just
  // above the canopy flashing, with a shallow lintel below the gutter.
  const upperSill=5.69, upperHead=7.14, doorHead=3.69;
  const pier17=[[-611.97,23.01],[-608.20,255.12],[-651.40,261.48],[-655.22,23.69]];
  const upperGlass=new CurtainWallGlazing([reflectionBox(pier17.map(pierPoint),7.5)],{steelSash:true,waterLevel:-2.2});
  const probe=new RoomReflectionProbe(new URL('./textures/pier-15-gallery-reflection.webp',import.meta.url).href,{
    origin:pierPoint([-565.14,139.5]),axis:[1,0],min:[-52,-2.2,-62],max:[52,28,62],capture:[0,2.35,0],
  });
  const doorGlass=solid('#62706d',.22);
  doorGlass.name='Pier 15 loading door glass';
  doorGlass.transparent=true; doorGlass.depthWrite=false; doorGlass.opacity=.74;
  doorGlass.forceSinglePass=true;
  probe.apply(doorGlass,{strength:.78,blur:.32,normalWeight:.50});

  // Continue the punched upper band over the terrace. The last bay
  // turns slightly and has no suspended canopy above its lower glazing.
  function clerestory(w,skin,count){
    const step=w.length/(4*count);
    w.box(skin,0,w.length,upperHead,7.47,-.31,0);
    for(let j=0;j<4*count;j++){
      const start=step*j, end=step*(j+1);
      const left=start+.245, right=end-.245;
      w.box(skin,start,left,upperSill,upperHead,-.31,0);
      w.box(skin,right,end,upperSill,upperHead,-.31,0);
      w.box(frame,left,right,upperSill,upperHead,-.27,-.205);
      upperGlass.addPanel(w,[left+.047,right-.047],[upperSill+.05,upperHead-.046],{
        columns:[j*5,j*5+5],rows:[0,2],depth:-.19,filter:[.97,1.11,1.10],
      });
      for(let k=1;k<5;k++){
        const bar=left+(right-left)*k/5;
        w.panel(frame,bar-.015,bar+.015,upperSill+.04,upperHead-.04,-.15);
      }
      const mid=(upperHead+upperSill)*.5;
      w.panel(frame,left+.04,right-.04,mid-.023,mid+.023,-.15);
      w.box(flashing,left-.026,right+.026,upperSill-.055,upperSill,-.21,.04);
    }
    // Recess the soffit under the outer fold of the continuous gutter.
    w.box(reveal,0,w.length,7.31,7.40,0,.085);
    w.box(flashing,0,w.length,7.39,7.48,0,.17);
    w.box(frame,0,w.length,7.46,7.58,-.08,.22);
    w.box(flashing,0,w.length,7.54,7.61,.22,.26);
  }
  clerestory(w,concrete,bays);
  clerestory(terrace,concrete,1);

  // Fixed steel sash at the junction with the observatory. Keep the
  // opening and sill within the old wall line. Reveal depths estimated.
  const span=terrace.length, left=span/2-2.5, right=span/2+2.5;
  terrace.box(concrete,0,span,.055,1.13,-.31,0);
  terrace.box(concrete,0,span,3.76,upperSill,-.31,0);
  terrace.box(concrete,0,left,1.13,3.76,-.31,0);
  terrace.box(concrete,right,span,1.13,3.76,-.31,0);
  terrace.box(frame,left,right,1.13,3.76,-.29,-.23);
  upperGlass.addPanel(terrace,[left,right],[1.13,3.76],{
    columns:[0,10],rows:[0,5],depth:-.19,filter:[.62,.78,.79],
  });
  for(let j=0;j<=10;j++){
    const x=left+j*.5;
    terrace.box(frame,x-.023,x+.023,1.13,3.76,-.22,-.13);
  }
  for(let j=0;j<=5;j++){
    const y=1.13+2.63*j/5;
    terrace.box(frame,left,right,y-.021,y+.021,-.22,-.14);
  }
  terrace.box(flashing,left-.06,right+.06,1.04,1.13,-.23,.04);

  const shaded=concrete.clone();
  // In the lagoon view each bay falls into shade behind the girder.
  // Preserve the concrete grain and the reflected light at apron level
  // outside the player's short-range shadow camera.
  shaded.onBeforeCompile=shader=>{
    shader.uniforms.galleryAxis={value:new THREE.Vector4(...w.origin,w.tx,w.tz)};
    shader.uniforms.galleryPitch={value:pitch};
    shader.vertexShader='uniform vec4 galleryAxis; varying vec2 galleryPos;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>',`#include <begin_vertex>
        galleryPos=vec2(dot(position.xz-galleryAxis.xy,galleryAxis.zw),position.y);`);
    shader.fragmentShader='varying vec2 galleryPos; uniform float galleryPitch;\n'+shader.fragmentShader.replace(
      '#include <opaque_fragment>',`
        float h=galleryPos.y;
        float distanceToDoor=abs(mod(galleryPos.x,galleryPitch)-galleryPitch*.5);
        float reveal=(1.-smoothstep(1.94,2.52,distanceToDoor))*(1.-smoothstep(3.66,4.04,h));
        float sky=smoothstep(0.,3.8,galleryPos.x);
        float cover=mix(.82,.32,smoothstep(.52,5.45,h));
        float bounce=mix(.44,1.,smoothstep(.05,.52,h));
        outgoingLight*=mix(cover,.88,(1.-sky)*.82)*bounce*(1.-.45*reveal);
        #include <opaque_fragment>`);
  };
  shaded.customProgramCacheKey=()=>'pier15-gallery-wall';
  const wallPanel=(a,b,lo,hi)=>w.box(shaded,a,b,lo,hi,-.31,0);
  wallPanel(0,length,doorHead,5.5);
  w.box(concrete,0,length,5.5,upperSill,-.31,0);
  for(let bay=0;bay<bays;bay++){
    const a=pitch*bay, b=pitch*(bay+1), mid=(a+b)/2;
    // The existing gallery lights sit on the wall at the sides of each door.
    for(const side of [.27,.73]){
      const x=a+side*pitch;
      w.box(flashing,x-.24,x+.24,4.29,4.41,-.01,.19);
      w.box(light,x-.20,x+.20,4.245,4.295,.035,.17);
    }
    const rolled=bay===3||bay===6||bay===10||bay===11;
    const radius=rolled?1.82:2.02, left=mid-radius, right=mid+radius;
    wallPanel(a,left,.055,doorHead);
    wallPanel(right,b,.055,doorHead);
    w.box(reveal,left,right,.049,.067,-1.24,.012);
    w.box(frame,left-.035,right+.035,doorHead-.035,doorHead+.07,-.29,.065);
    if(rolled){
      w.box(shutter,left,right,.067,doorHead,-.28,-.21);
      for(let y=.16;y<doorHead-.03;y+=.105)w.panel(reveal,left,right,y,y+.015,-.208);
      w.box(doorFrame,left-.02,right+.02,doorHead-.10,doorHead+.07,-.10,.055);
    }else{
      // Closed paired doors sit between fixed sidelights, beneath one transom.
      w.box(inner,left,right,.06,doorHead,-1.24,-1.20);
      for(const x of [left,right-.05])w.box(reveal,x,x+.05,.06,doorHead,-1.21,-.29);
      w.box(reveal,left,right,doorHead-.02,doorHead,-1.22,-.25);
      w.panel(doorGlass,left,mid-1.02,.18,doorHead-.06,-.225);
      w.panel(doorGlass,mid+1.02,right,.18,doorHead-.06,-.225);
      w.panel(doorGlass,mid-1.02,mid+1.02,2.46,doorHead-.06,-.225);
      w.panel(doorGlass,mid-1.02,mid+1.02,.19,2.46,-.34);
      for(const x of [left+.045,mid-1.02,mid+1.02,right-.045])
        w.box(doorFrame,x-.037,x+.037,.07,doorHead,-.26,-.17);
      w.box(doorFrame,mid-.050,mid+.050,.07,2.46,-.35,-.25);
      w.box(doorFrame,mid-1.02,mid+1.02,2.37,2.49,-.35,-.16);
      w.box(doorFrame,left,right,3.10,3.16,-.26,-.17);
      w.box(doorFrame,left,right,.07,.23,-.35,-.17);
      w.box(doorFrame,left,right,doorHead-.075,doorHead,-.26,-.17);
      for(const x of [mid-.14,mid+.14]){
        w.box(flashing,x-.019,x+.019,.88,1.36,-.27,-.24);
        for(const y of [.89,1.33])w.box(flashing,x-.018,x+.018,y,y+.024,-.34,-.25);
      }
    }
  }
  upperGlass.finish(parent,'Pier 15 north gallery clerestory');
  loadingCanopy(batch,w,solid,bays,pitch);
}

function loadingCanopy(batch,w,solid,bays,pitch){
  const roof=solid('#8e9696'), underside=solid('#d1d0be'), edge=solid('#c4c4b7'), steel=solid('#bac0b9');
  underside.emissive.set('#887e68'); underside.emissiveIntensity=.36;
  steel.emissive.set('#615e52'); steel.emissiveIntensity=.26;
  roof.map=new THREE.TextureLoader().load(new URL('./textures/observatory-roof-membrane.webp',import.meta.url).href);
  roof.map.wrapS=roof.map.wrapT=THREE.RepeatWrapping;
  roof.map.colorSpace=THREE.SRGBColorSpace;
  roof.map.repeat.set(.24,.24);
  roof.map.rotation=-Math.atan2(w.tz,w.tx);
  roof.userData.groundTiling=true;
  // Maintain the pitch and projection at the folded entrance canopy.
  // In the lagoon photo the light fascia drops well below the roof
  // skin. An inset steel beam carries it, with an open shadow line.
  const projection=5.20, top=5.56, end=w.length;
  // The entrance roof turns 1.35 m beyond the wall. End the outer
  // fascia at that fold, accounting for the skew of the shed axis.
  const join=end-1.35+projection*(564.17-561.28)/end;
  const at=(x,d,h)=>w.point(x,top+.045*d/projection+h,d);
  const girder=solid('#4e554f'), rim=solid('#dedbcc');
  const profile=[
    [-.02,0],[projection-.12,0,roof],[projection-.12,.04,edge],
    [projection+.03,.04,rim],[projection+.03,-.025,rim],
    [projection,-.025,girder],[projection,-.415,edge],
    [projection-.18,-.415,rim],[projection-.18,-.36,girder],
    [projection-.44,-.36,girder],[projection-.44,-.105,girder],
    [0,-.105,underside]
  ];
  for(let j=1;j<profile.length;j++){
    const [a,h]=profile[j-1],[b,k,mat]=profile[j];
    batch.quad(mat,at(0,a,h),at(0,b,k),at(join,b,k),at(join,a,h));
  }
  // Join the two roofs with a short folded sheet. The exposed
  // underside rises to the return of the plaza canopy.
  for(const [mat,h,k] of [[roof,0,0],[underside,-.105,-.21]]){
    const corner=at(join,projection+.032,k);
    const back=at(end,projection+.035,k+.113);
    batch.quad(mat,at(join,0,h),corner,back,at(end,0,h));
  }
  w.box(edge,join-.06,join,top-.36,top+.04,projection-.44,projection);
  batch.triangle(girder,at(join,0,-.105),at(join,projection,-.21),at(join,projection,-.105));
  // Close the terrace end and return the raised lip to the wall.
  w.box(edge,0,.11,top-.365,top-.026,0,projection-.18);
  w.box(rim,0,.13,top-.025,top+.047,0,projection-.12);
  w.box(edge,0,end,top-.11,top+.071,-.04,.09);
  const spacing=pitch/4;
  for(const d of [1.72,3.46]){
    const y=at(0,d,-.105)[1];
    w.box(steel,0,end,y-.125,y,d-.053,d+.053);
  }
  // Paired flanges and a recessed web give each suspended frame
  // its full depth in the view along the public walk.
  const reach=projection-.44;
  for(let i=0;i<=bays*4;i++){
    const x=i*spacing;
    for(const h of [-.125,-.315]){
      const width=.064;
      batch.quad(steel,at(x-width,0,h),at(x+width,0,h),at(x+width,reach,h),at(x-width,reach,h));
    }
    batch.quad(edge,at(x,0,-.105),at(x,0,-.315),at(x,reach,-.315),at(x,reach,-.105));
    if(i<bays*4){
      const first=i%2===0 ? .05 : reach-.05;
      beam(batch,steel,at(x,first,-.269),at(x+spacing,reach-first,-.269),.049);
    }
    if(i%4===0 && x<join){
      beam(batch,edge,w.point(x,7.28,.045),at(x,projection-.28,.012),.065);
      w.box(edge,x-.095,x+.095,7.17,7.37,-.01,.085);
    }
  }
}
