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
  const inner=solid('#746d5e'), shutter=solid('#78796f'), reveal=solid('#5d5d52');
  const light=solid('#f4e1b4');
  light.emissive.set('#ffe1a3'); light.emissiveIntensity=.65;
  const upperSill=5.79, upperHead=6.99, doorHead=3.69;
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
      const left=start+.28, right=end-.28;
      w.box(skin,start,left,upperSill,upperHead,-.31,0);
      w.box(skin,right,end,upperSill,upperHead,-.31,0);
      w.box(frame,left,right,upperSill,upperHead,-.27,-.205);
      upperGlass.addPanel(w,[left+.047,right-.047],[upperSill+.05,upperHead-.046],{
        columns:[j*5,j*5+5],rows:[0,2],depth:-.19,filter:[.65,.76,.76],
      });
      for(let k=1;k<5;k++){
        const bar=left+(right-left)*k/5;
        w.panel(frame,bar-.015,bar+.015,upperSill+.04,upperHead-.04,-.15);
      }
      w.panel(frame,left+.04,right-.04,6.37,6.405,-.15);
      w.box(flashing,left-.026,right+.026,upperSill-.055,upperSill,-.21,.04);
    }
    // Recess the soffit under the outer fold of the continuous gutter.
    w.box(reveal,0,w.length,7.39,7.48,0,.17);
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
  shaded.color.set('#ada99d');
  shaded.emissiveIntensity=.19;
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
  const roof=solid('#b7bab5'), underside=solid('#d1d0be'), edge=solid('#a2a8a5'), steel=solid('#bac0b9');
  underside.emissive.set('#887e68'); underside.emissiveIntensity=.36;
  steel.emissive.set('#615e52'); steel.emissiveIntensity=.26;
  roof.map=new THREE.TextureLoader().load(new URL('./textures/observatory-roof-membrane.webp',import.meta.url).href);
  roof.map.wrapS=roof.map.wrapT=THREE.RepeatWrapping;
  roof.map.colorSpace=THREE.SRGBColorSpace;
  roof.map.repeat.set(.24,.24);
  roof.map.rotation=-Math.atan2(w.tz,w.tx);
  roof.userData.groundTiling=true;
  const projection=5.20, top=5.56;
  const at=(x,y,d)=>w.point(x,y,d);
  // The outer edge is almost level with the wall flashing in section A.
  batch.quad(roof,at(0,top,-.03),at(w.length,top,-.03),at(w.length,top+.045,projection),at(0,top+.045,projection));
  batch.quad(underside,at(0,top-.10,0),at(0,top-.055,projection),at(w.length,top-.055,projection),at(w.length,top-.10,0));
  // The long fascia stands proud of a recessed girder. Fold both
  // exposed edges over the pitch and close the cut end at the terrace.
  const girder=solid('#616862');
  w.box(girder,0,w.length,top-.255,top-.053,projection-.38,projection-.13);
  w.box(edge,0,w.length,top-.195,top+.055,projection-.11,projection+.032);
  w.box(steel,0,w.length,top+.055,top+.093,projection-.14,projection+.06);
  batch.quad(edge,at(0,top,0),at(0,top+.045,projection),
    at(0,top-.195,projection),at(0,top-.24,0));
  w.box(edge,0,w.length,top-.12,top+.10,-.04,.09);
  for(const d of [1.72,3.46])w.box(steel,0,w.length,top-.18,top-.07,d-.048,d+.048);
  const frames=bays*4, spacing=pitch/4;
  for(let i=0;i<=frames;i++){
    const x=i*spacing;
    w.box(steel,x-.045,x+.045,top-.24,top-.085,0,projection-.04);
    if(i<frames){
      const first=i%2===0?.05:projection-.14, last=projection-first;
      beam(batch,steel,at(x,top-.18,first),at(x+spacing,top-.18,last),.046);
    }
    if(i%2===0){
      beam(batch,edge,at(x,7.33,.045),at(x,top+.06,projection-.27),.050);
      w.box(edge,x-.10,x+.10,7.23,7.43,-.01,.085);
    }
  }
}
