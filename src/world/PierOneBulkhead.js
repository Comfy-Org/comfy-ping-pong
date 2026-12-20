// Port district nomination, section 7 pp. 148–149, and the Washington
// Street elevation (Mike Hofmann, 2008). Vertical profiles, projection and
// window offsets are estimates scaled from the span of the west pavilion.
import * as THREE from 'three';
import { corniceMoulding, vaultLining } from './PierBulkhead.js';

export function bulkheadFinish(w,m){
  const plaster=new THREE.TextureLoader().load(new URL('./textures/pier-35-wing-plaster.webp',import.meta.url).href);
  plaster.wrapS=THREE.RepeatWrapping;
  plaster.colorSpace=THREE.SRGBColorSpace;
  plaster.repeat.set(1/12.8,1/16.2);
  plaster.offset.y=.014;
  plaster.anisotropy=4;
  m.stucco.map=plaster;
  m.stucco.emissiveMap=plaster;
  m.stucco.userData={wallTiling:true,wallBasis:[w.tx,w.tz]};
}

// The flat roofs sit below the coping. Two recessed groups face the
// street on either side of the arch, with a single bay around the corner.
export function pierOneWing(w,m,stations,{passage=false,corner=false}={}){
  const first=stations[0],last=stations.at(-1);
  const wall=(a,b,lo,hi)=>w.box(m.stucco,a,b,lo,hi,-.44,0);
  function row(a,b,upper,door){
    const count=upper?4:2,step=(b-a)*.68/count,half=upper ? .45 : .85;
    const bottom=upper?5.87:.87,top=upper?7.68:4.14;
    let edge=a;
    for(let j=0;j<count;j++){
      const x=(a+b)/2+(j-(count-1)*.5)*step;
      const left=x-half,right=x+half,entry=!upper && j===door;
      wall(edge,left,bottom,top);
      if(!upper)wall(edge,entry?left:right,.04,bottom);
      const lo=entry ? .05 : bottom,rail=upper?6.79:3.12;
      w.panel(m.metal,left,right,lo,top,-.41);
      for(const [y,h,n,shade] of [[entry?1.12:lo+.06,rail-.055,upper?2:4,.56],[rail+.055,top-.055,2,.38]]){
        const cols=upper?2:4;
        m.glazing.addPanel(w,[left+.055,right-.055],[y,h],{columns:[j*cols,(j+1)*cols],rows:[0,n],
          depth:-.385,filter:[shade,shade*.94,shade*.82]});
        for(let k=1;k<cols;k++){
          const u=left+.055+(right-left-.11)*k/cols;
          w.panel(m.metal,u-.019,u+.019,y,h,-.347);
        }
        for(let k=1;k<n;k++){
          const v=y+(h-y)*k/n;
          w.panel(m.metal,left,right,v-.018,v+.018,-.346);
        }
      }
      w.box(m.metal,left,right,rail-.055,rail+.055,-.4,-.30);
      if(entry){
        w.box(m.metal,x-.045,x+.045,.05,rail,-.41,-.30);
        for(const u of [x-half/2,x+half/2])w.panel(m.sill,u-.33,u+.33,.17,.96,-.385);
      }else if(!upper)w.box(m.trim,left-.06,right+.06,lo-.09,lo,-.42,.07);
      edge=right;
    }
    wall(edge,b,bottom,top);
    if(!upper)wall(edge,b,.04,bottom);
  }
  for(let i=1;i<stations.length;i++){
    const a=stations[i-1],b=stations[i];
    if(!passage || i>1){
      row(a,b,false,corner?0:passage?1:-1);
      wall(a,b,4.14,5.87);
    }
    row(a,b,true);
    wall(a,b,7.68,10.05);
    if(i>1 || !corner){
      const l=i>1?a-.72:a,r=a+.72;
      for(let k=0;k<11;k++){
        const y=1.32+.58*k;
        w.box(m.reveal,l,r,y,y+.58,-.02,.035);
        w.box(m.trim,l,r,y+.038,y+.58,.03,.145);
      }
    }
  }
  const cap=(lo,hi,d,mat)=>w.box(mat,first,corner?last+d:last,lo,hi,-.05,d);
  cap(5.71,5.87,.085,m.trim);
  cap(7.70,7.83,.105,m.trim);
  cap(8.83,9.02,.18,m.reveal);
  cap(9.02,9.23,.36,m.trim);
  cap(9.23,9.34,.44,m.trim);
  cap(9.98,10.11,.19,m.sill);
}

// The gable is a stepped parapet with a separate raking cornice below
// it. Keep a lower roof behind the masonry instead of extruding the crest.
export function pierOneCrown(batch,w,m,shoulder){
  const crest=[[-11.65,12.86],[-7.62,12.86],[-7.62,12.50],[-7.1,12.50],
    [-1.42,14.68],[-1.42,15.31],[1.42,15.31],[1.42,14.68],
    [7.1,12.50],[7.62,12.50],[7.62,12.86],[11.65,12.86]];
  const back=-1.06;
  for(let j=1;j<crest.length;j++){
    const [a,h]=crest[j-1],[b,k]=crest[j];
    if(a!==b){
      for(const d of [0,back])batch.quad(m.stucco,w.point(a,shoulder,d),w.point(b,shoulder,d),w.point(b,k,d),w.point(a,h,d));
    }
    batch.quad(m.stucco,w.point(a,h,back),w.point(b,k,back),w.point(b,k,0),w.point(a,h,0));
  }
  corniceMoulding(batch,w,crest,[[0,-1.09],[.09,-1.09],[.09,.09],[-.015,.09],[-.015,0]],
    [m.sill,m.roof,m.metal,m.sill,m.sill]);
  for(const sign of [-1,1]){
    const x=sign*11.65;
    w.box(m.stucco,x-.05,x+.05,9.18,12.86,back,0);
    w.box(m.stucco,x-.05,x+.05,9.18,shoulder,-12.8,back);
  }
  w.panel(m.stucco,-11.65,11.65,.04,shoulder,-12.8);
  w.box(m.roof,-11.65,11.65,shoulder-.14,shoulder,-12.8,back);
  const rake=[[-11.86,11.91],[-7.49,11.91],[0,14.62],[7.49,11.91],[11.86,11.91]];
  corniceMoulding(batch,w,rake,[[.06,-.03],[.06,.69],[-.05,.69],[-.11,.59],
    [-.28,.55],[-.33,.38],[-.67,.38],[-.69,.48],[-.78,.48],[-.83,-.02]],
    [m.trim,m.trim,m.trim,m.trim,m.reveal,m.metal,m.reveal,m.trim,m.stucco,m.stucco]);
  for(let i=1;i<rake.length;i++){
    const [a,h]=rake[i-1],[b,k]=rake[i],count=Math.round((b-a)/.267);
    for(let j=0;j<count;j++){
      const t=(j+.5)/count,x=a+(b-a)*t,y=h+(k-h)*t;
      w.box(m.trim,x-.078,x+.078,y-.605,y-.325,.374,.523);
    }
  }
}

export function pierOnePiers(batch,w,m,shoulder){
  for(const s of [-1,1]){
    const span=(l,r)=>s>0?[l,r]:[-r,-l];
    const point=(x,h,d)=>w.point(x*s,h,d);
    // Taper back from the plinth and leave a real opening in each pier.
    const depth=y=>.51-(y-1.75)*.032;
    function panel(a,b,lo,hi){
      batch.quad(m.stucco,point(a,lo,depth(lo)),point(b,lo,depth(lo)),
        point(b,hi,depth(hi)),point(a,hi,depth(hi)));
    }
    function jamb(x,lo,hi){
      batch.quad(m.reveal,point(x,lo,0),point(x,lo,depth(lo)),point(x,hi,depth(hi)),point(x,hi,0));
    }
    const l=7.46,r=11.65;
    for(const x of [l,r])jamb(x,1.75,11.15);
    panel(l,r,1.75,1.94);
    panel(l,8.84,1.94,3.84);
    panel(9.62,r,1.94,3.84);
    panel(l,r,3.84,11.15);
    for(const x of [8.84,9.62])jamb(x,1.94,3.84);
    w.panel(m.metal,...span(8.84,9.62),1.94,3.84,.012);
    w.box(m.trim,...span(8.79,9.67),1.88,1.94,0,.57);
    for(const [lo,hi,d] of [[.04,.36,.68],[.36,.81,.59],[.81,.91,.65],[.95,1.6,.54],[1.6,1.77,.63],
      [10.02,10.16,.38],[11.08,11.22,.44]])w.box(m.trim,...span(l-.09,r+.09),lo,hi,-.01,d);
    w.box(m.reveal,...span(l,r),.91,.95,-.01,.49);
    w.box(m.stucco,...span(l,r),11.17,shoulder,0,.19);
  }
}

// A flared lining narrows towards the fanlight. The first metre of
// the recess stays clear of the approach to the doors.
export const archSegments=48;
export const archInset=.74;
export const archDepth=1.56;
export function pierOneArch(batch,w,m,r,spring,rise){
  const lining=vaultLining(w,archDepth,[[0,'#d4cfc6'],[.2,'#aaa69d'],[.75,'#565454'],[1,'#343435']]);
  const at=(t,inset,d)=>w.point((r-inset)*Math.cos(t),spring+(rise-inset)*Math.sin(t),d);
  const section=[[0,.04],[.08,-.04],[.08,-.18],[.22,-.22],[archInset,-archDepth]];
  for(let j=1;j<section.length;j++){
    const [a,d]=section[j-1],[b,e]=section[j];
    for(let i=0;i<archSegments;i++){
      const t=i*Math.PI/archSegments,u=(i+1)*Math.PI/archSegments;
      batch.quad(lining,at(t,a,d),at(u,a,d),at(u,b,e),at(t,b,e));
    }
    for(const s of [-1,1]){
      const x=(r-a)*s,y=(r-b)*s;
      batch.quad(lining,w.point(x,.04,d),w.point(x,spring,d),w.point(y,spring,e),w.point(y,.04,e));
    }
  }
  const step=Math.PI/26;
  for(let j=-12;j<=12;j++){
    const a=Math.PI/2+(j<=0?j-1:j)*step;
    const b=a+(j===0?2:1)*step;
    const height=j===0?1.68:1.33,d=j===0?.27:.17;
    const ring=(l,h,z)=>[at(l,0,z),at(h,0,z),at(h,-height,z),at(l,-height,z)];
    batch.quad(m.reveal,...ring(a,b,.025));
    const face=ring(a+.005,b-.005,d),base=ring(a+.005,b-.005,.024);
    batch.quad(m.trim,...face);
    for(let k=0;k<4;k++)batch.quad(m.trim,base[k],base[(k+1)%4],face[(k+1)%4],face[k]);
  }
  for(const s of [-1,1]){
    const a=s<0?-r-1.33:r;
    w.panel(m.reveal,a,a+1.33,1.78,spring,.021);
    for(let i=0;i<4;i++){
      const y=1.78+i*(spring-1.78)/4;
      w.box(m.trim,a,a+1.33,y+.035,y+(spring-1.78)/4,-.02,.17);
    }
  }
}
