// OSM covered sidewalk 1217947939, terminal footprint 262476981 and the
// April 2022 Street View at the passenger pickup (joR_Yvbv9fABakBXpQiwZw).
// The footprint follows the outer columns. The wall setback, canopy height,
// post spacing and cladding modules are estimates from the curbside view.
import * as THREE from 'three';
import {allowFootprint} from './WalkableFootprint.js';
import {facadeLettering} from './FacadeLettering.js';

const curb=-2.15,wallX=6.9;
export const passengerEnd=117.55;
const posts=Array.from({length:15},(_,i)=>28.8+6*i);
const bollards=Array.from({length:49},(_,i)=>29.55+1.78*i).filter(d=>d<43 || d>46.3);
const zone={id:'pier-27-passenger-walk',name:'Pier 27 · Passenger pick-up and drop-off'};
const apron=[[-8.6,22],[-6.5,22],[1.3,27.9],[1.3,29.9],[curb,30.6],[-4.6,27.2],[-8.6,24.5]];
const walk=[[curb,27.6],[3.05,27.6],[3.05,29.26],[wallX,29.26],[wallX,passengerEnd],[curb,passengerEnd]];
export function passengerZone(x,d){
  return x>=curb && x<=(d<29.26?3.05:wallX) && d>=27.6 && d<=passengerEnd ? zone : null;
}
export function allowPassengerWalk(extend,point,obstacle){
  for(const ring of [apron,walk])allowFootprint(ring.map(([x,d])=>point(x,d)),extend,.18,.31);
  for(const d of posts)obstacle(.15,d,.16,'Passenger canopy column');
  for(const d of bollards)obstacle(curb+.25,d,.12,'Passenger curb bollard');
}

function warningTile(solid){
  const n=32,data=new Uint8Array(n*n*4);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const dx=x%16-8,dy=y%16-8,r=Math.hypot(dx,dy);
    const lift=r<4 ? (4-r)*3-dx*2-dy*2 : 0;
    data.set([198+lift,163+lift,84+lift,255],4*(y*n+x));
  }
  const map=new THREE.DataTexture(data,n,n);
  map.colorSpace=THREE.SRGBColorSpace;map.wrapS=map.wrapT=THREE.RepeatWrapping;
  map.repeat.setScalar(10);map.generateMipmaps=true;map.minFilter=THREE.LinearMipmapLinearFilter;
  map.magFilter=THREE.LinearFilter;map.anisotropy=4;map.needsUpdate=true;
  const mat=solid('#ffffff');mat.map=map;mat.userData.groundTiling=true;return mat;
}

export function buildPassengerWalk(ground,frame,local,point,parent,solid,siding,probe,deck,start){
  const end=passengerEnd,base=deck+.05,canopy=11.56;
  const steel=solid('#77899e'),soffit=solid('#627489'),joint=solid('#586575'),trim=solid('#b9c2d0');
  soffit.emissive.set('#252e39');
  const sign=solid('#374250'),slabs=solid('#78869a'),road=solid('#a5b9d7'),paint=solid('#dadad5');
  const asphalt=new THREE.TextureLoader().load(new URL('./textures/herb-caen-asphalt.webp',import.meta.url).href);
  asphalt.colorSpace=THREE.SRGBColorSpace;asphalt.wrapS=asphalt.wrapT=THREE.RepeatWrapping;
  asphalt.repeat.setScalar(.26);asphalt.anisotropy=4;road.map=asphalt;road.userData.groundTiling=true;
  const windows=['#365975','#436580','#345572','#466a83'].map(tint=>
    probe.apply(solid(tint,.24),{strength:.43,blur:.20,normalWeight:.50}));
  const under=probe.apply(solid('#142339',.26),{strength:.19,blur:.22});
  const slot=probe.apply(solid('#454c49',.26),{strength:.75,blur:.18,normalWeight:.39});
  const floor=(mat,ring,h)=>ground.floor(mat,ring.map(([x,d])=>point(x,d)),h);
  const box=(mat,x1,x2,d1,d2,y1,y2)=>frame.box(mat,x1,x2,y1,y2,-d2,-d1);
  // Mipmapped grain and patch-to-patch changes keep the scored pavement
  // readable at walking height and filter out at the end of the colonnade.
  const size=128,pixels=new Uint8Array(size*size*4);
  let seed=2711;
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const v=220+Math.sin(x*.12+Math.sin(y*.09))*2+((seed>>>24)/255-.5)*23;
    pixels.set([v,v,v,255],4*(y*size+x));
  }
  const grain=new THREE.DataTexture(pixels,size,size);
  grain.colorSpace=THREE.SRGBColorSpace;grain.wrapS=grain.wrapT=THREE.RepeatWrapping;
  grain.repeat.setScalar(.61);grain.generateMipmaps=true;grain.minFilter=THREE.LinearMipmapLinearFilter;
  grain.magFilter=THREE.LinearFilter;grain.anisotropy=4;grain.needsUpdate=true;
  slabs.map=grain;slabs.userData.groundTiling=true;
  floor(slabs,apron,base);
  floor(slabs,walk,base);
  road.emissive.set('#1e2634');
  // The one-way drive continues past the terminal to its turning apron.
  // Retain the raised lane along its existing perimeter. The turning
  // apron previously ended in a paper-thin edge above the lower lot.
  const drive=[[-15.45,start],[curb,start],[curb,156],[-5.6,164.2],[-9.5,167],
    [-17.3,168.1],[-17.3,162.4],[-13.8,159.6],[-15.45,152]];
  floor(road,drive,deck+.004);
  for(let i=1;i<drive.length;i++){
    const a=drive[i],b=drive[(i+1)%drive.length];
    const side=local(...a,...b);
    side.panel(joint,0,side.length,-2.24,deck+.004);
    if(i>=2 && i<drive.length-1)side.box(trim,0,side.length,deck,deck+.115,-.08,.08);
  }
  // Close the exposed edge between the covered walk and service wing.
  frame.box(slabs,curb,9.32,.041,deck-.01,-156,-end);
  // Lower service pavement beneath the inside of the turn, outside nav.
  frame.batch.floor(road,[[curb,155],[9.32,155],[9.32,168.1],[-10,168.1]]
    .map(([x,d])=>point(x,d)),.054);
  frame.box(joint,curb,9.32,.041,deck+.05,-end,-end+.03);
  box(solid('#a6aeb9'),curb-1.05,curb,start,end,deck+.005,deck+.015);
  box(trim,curb-.09,curb+.04,start,end,deck+.013,base+.004);
  const tactile=warningTile(solid);
  box(tactile,curb+.10,curb+.80,start+.3,end-.3,base,base+.009);
  box(tactile,-14.16,-13.47,43.12,46.03,base,base+.009);
  for(const [a,b] of [[start,42.7],[46.6,112]])box(paint,-10.69,-10.60,a,b,deck+.005,deck+.009);
  for(let d=48;d<110;d+=6.1)box(paint,-5.42,-5.33,d,d+2.1,deck+.005,deck+.009);
  for(let d=48;d<110;d+=6.1)box(paint,-13.75,-13.66,d,d+2.1,deck+.005,deck+.009);
  // Far crossing and taper visible at the canopy break in the aerial.
  box(paint,-15.28,curb-.22,112,112.34,deck+.005,deck+.009);
  for(let x=-15.05;x<curb-.42;x+=.92)box(paint,x,x+.42,114,117.10,deck+.005,deck+.009);
  for(let d=119;d<150;d+=6.1)box(paint,-5.42,-5.33,d,d+2.1,deck+.005,deck+.009);
  const taper=local(-13.7,119,-10.65,136);
  taper.box(paint,0,taper.length,deck+.005,deck+.009,-.05,.05);
  box(paint,-10.69,-10.60,136,155,deck+.005,deck+.009);
  const roadMark=local(0,0,1,0);
  for(const [word,x,d] of [['ONLY',-12.85,72],['MERGE',-12.85,52.6]]){
    const label=facadeLettering(parent,roadMark,word,x,deck+.023,-d,1.43,3.54,'#dfdfd9','Arial',{weight:800});
    label.rotateX(-Math.PI/2);
  }
  for(const d of [52.3,94.2])for(const x of [-4.03,-8.31]){
    const w=local(x,d,x,d+1);
    w.box(paint,0,1.65,deck+.006,deck+.014,-.116,.116);
    w.batch.triangle(paint,w.point(1.56,deck+.014,-.42),w.point(1.56,deck+.014,.42),w.point(2.65,deck+.014,0));
  }
  for(let d=start;d<end;d+=1.82)box(joint,curb+.82,wallX,d,d+.012,base,base+.004);
  for(let x=curb+2.25;x<wallX;x+=2.25)box(joint,x,x+.012,start,end,base,base+.004);

  // The Public Works view across the steps shows a continuous high
  // soffit. Only the window bank has an open strip between roof and wall.
  const slotStart=62.5,slotEnd=85.25;
  box(soffit,-1.08,3.85,start,end,canopy,11.81);
  for(const [a,b] of [[start,slotStart],[slotEnd,end]])
    box(soffit,3.85,wallX,a,b,canopy,11.86);
  box(joint,3.79,3.85,slotStart,slotEnd,canopy,12.07);
  box(steel,wallX,wallX+.12,start,end,11.59,11.87);
  for(const d of [slotStart,slotEnd])box(joint,3.85,wallX,d-.06,d+.06,canopy,12.09);
  for(let d=start+.45;d<end-.12;d+=1.48){
    const span=d>slotStart && d<slotEnd?3.83:wallX;
    box(steel,-1.06,span,d-.035,d+.035,canopy-.14,canopy);
  }
  const lamp=solid('#efe5c9');
  for(const d of posts){
    box(steel,.01,.29,d-.15,d+.15,base,canopy);
    box(joint,-1.06,wallX,d-.052,d+.052,canopy-.31,canopy+.035);
    box(steel,-1.06,wallX,d-.13,d+.13,canopy-.35,canopy-.30);
    box(joint,1.45,1.65,d+1.72,d+1.94,canopy-.16,canopy);
    box(lamp,1.46,1.64,d+1.73,d+1.93,canopy-.18,canopy-.16);
  }
  for(const d of bollards)box(steel,curb+.14,curb+.36,d-.11,d+.11,base,base+.94);
  // Work in the outward-facing wall frame so lettering reads left-to-right
  // from the vehicle lane. Reflect the canopy as a continuous dark ribbon.
  const face=local(wallX,end,wallX,start);
  const u=d=>end-d;
  const cladding=siding.clone();cladding.color.set('#b8c4d5');
  face.box(cladding,0,face.length,deck,11.60,-.16,0);
  for(let d=start+.4;d<end;d+=6)face.box(trim,u(d)-.025,u(d)+.025,base,11.58,.01,.033);
  // Deep flutes alternate with smooth, shallow horizontal bands. Both are
  // visible at eye level under the blue skylight reflected from the curb.
  const silver=siding.clone();silver.color.set('#b9c5d4');
  const flute=solid('#a3b0c2'),whiteEdge=solid('#c7cfd8');
  for(let y=deck+.18;y<11.44;y+=.72){
    face.box(silver,0,face.length,y,y+.37,.003,.021);
    for(let j=0;j<5;j++)face.panel(flute,0,face.length,y+j*.071,y+j*.071+.021,.024);
    face.panel(whiteEdge,0,face.length,y+.36,y+.38,.026);
  }
  const sky=probe.apply(solid('#325782',.25),{strength:.42,blur:.22,normalWeight:.42});
  for(let d=slotStart;d<slotEnd;d+=1.75){
    const a=u(d+1.75)+.016,b=u(d)-.016,i=Math.round((d-slotStart)/1.75);
    face.panel(windows[i%4],a,b,deck+3.88,deck+4.95,.056);
    face.panel(under,a,b,deck+4.97,deck+6.65,.056);
    face.panel(windows[(i+1)%4],a,b,deck+6.67,10.18,.056);
    face.panel(sky,a,b,10.20,10.70,.056);
  }
  for(const y of [deck+3.83,deck+6.64,10.18,10.72])face.box(trim,u(slotEnd),u(slotStart),y,y+.055,.037,.093);
  for(const d of [42,63.5,78.3,93]){
    const a=u(d+5.95),b=u(d);
    face.box(sign,a,b,deck+1.89,deck+2.46,.03,.085);
    face.panel(slot,a+.065,b-.065,deck+1.95,deck+2.40,.091);
    for(let x=a+1.55;x<b;x+=1.55)face.box(steel,x,x+.035,deck+1.94,deck+2.42,.088,.105);
  }
  for(const d of [44.2,75.9,99.4]){
    const x=u(d);
    face.box(sign,x-1.7,x+1.7,deck+2.02,deck+2.40,.09,.13);
    facadeLettering(parent,face,'Passenger Pick-up & Drop-off',x,deck+2.21,.14,3.29,.27,'#eff1f3','Arial');
  }
  for(let i=0;i<posts.length;i+=2){
    const d=posts[i],w=local(-.01,d+.18,-.01,d-.18);
    w.box(sign,-.02,.38,deck+1.98,deck+2.29,0,.045);
    facadeLettering(parent,w,String(3+i/2),.18,deck+2.135,.053,.27,.24,'#f3f4f5','Arial');
  }
  const marker=local(-.01,76.8+.21,-.01,76.8-.21);
  marker.box(sign,-.08,.50,deck+2.40,deck+2.96,0,.046);
  for(const [line,y] of [['Pick-up',2.81],['Drop-off',2.54]])
    facadeLettering(parent,marker,line,.21,deck+y,.052,.54,.22,'#eff1f3','Arial');
  for(const d of [38.2,95.4,108]){
    const a=u(d+1.18),b=u(d);
    face.box(steel,a,b,base,base+2.27,.025,.058);
    face.panel(soffit,a+.055,b-.055,base+.025,base+2.21,.064);
    face.box(trim,b-.19,b-.15,base+.88,base+1.12,.068,.103);
  }
  return tactile;
}
