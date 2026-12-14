// West frontage of Pier 17. Shed corners: OSM way 25489458. Herb Caen Way
// and the north vehicle crossing: ways 659132373 / 563105574. Elevation and
// door sizes are photo fits to Benoît Prieur's July 2022 street photograph.
import * as THREE from 'three';
import { pierPoint as xy, pierCoordinates } from './PierOne.js';
import { allowFootprint } from './WalkableFootprint.js';
import { StreetReflections } from './StreetReflections.js';
import { facadeLettering } from './FacadeLettering.js';
import { beam, turned } from './WaterfrontFixtures.js';

const left=[-655.22,23.69],right=[-611.97,23.01];
const curb=u=>.21-(u+613)*.018;
const walk=[[-572.18,curb(-572.18)],[-669.25,curb(-669.25)],[-669.25,8.22],
  [-655.44,8.1],left,right,[-611.7,20.75],[-612.1,8],[-572.18,6.15]];
const apron=[[-655.44,8.1],[-655.22,23.69],[-611.97,23.01],[-612.1,8]];
const boardRack=[-624.25,20.65];
const bins=[[-651.9,9.45],[-651.45,11.47]];
const zone={id:'pier-seventeen-front',name:'Pier 17 · Embarcadero frontage'};
export const pier17TerrainCut=[
  ([x,,z])=>pierCoordinates(x,z)[0]+669.25,([x,,z])=>-594-pierCoordinates(x,z)[0],
  ([x,,z])=>pierCoordinates(x,z)[1]-curb(pierCoordinates(x,z)[0]),([x,,z])=>23.8-pierCoordinates(x,z)[1]
];
export function pier17FrontZone(u,v){
  return u>=-669.25 && u<=-610 && v>=curb(u) && v<24 ? zone:null;
}
export function allowPier17Front(extend,colliders){
  allowFootprint(walk.map(xy),extend,.25,.4);
  const [rackX,rackZ]=xy(boardRack);
  colliders.push({name:'Pier 17 paddleboard rack',minX:rackX-1.90,maxX:rackX+1.90,minZ:rackZ-.60,maxZ:rackZ+.60});
  for(const pos of bins){
    const [x,z]=xy(pos);
    colliders.push({name:'Pier 17 refuse bin',minX:x-.99,maxX:x+.99,minZ:z-.71,maxZ:z+.71});
  }
}

// Generate repeatable, filtered surface maps once when the district loads.
function surfaceMap(size,paint) {
  const canvas=document.createElement('canvas');canvas.width=canvas.height=size;
  const ctx=canvas.getContext('2d'),image=ctx.createImageData(size,size);
  let seed=1712;
  const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  const sample=paint(random);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const i=(y*size+x)*4,shade=sample(x/size,y/size);
    image.data[i]=image.data[i+1]=image.data[i+2]=shade;image.data[i+3]=255;
  }
  ctx.putImageData(image,0,0);
  const map=new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace;map.wrapS=map.wrapT=THREE.RepeatWrapping;map.anisotropy=8;
  return map;
}

function apronFinish(roads){
  const m=roads.clone();m.color.set('#ffffff');
  m.map=surfaceMap(512,random=>{
    const lattice=Float32Array.from({length:256},random);
    const value=(x,y)=>lattice[(x&15)+16*(y&15)];
    function noise(u,v){
      const x=Math.floor(u),y=Math.floor(v),s=u-x,t=v-y;
      return THREE.MathUtils.lerp(THREE.MathUtils.lerp(value(x,y),value(x+1,y),s),
        THREE.MathUtils.lerp(value(x,y+1),value(x+1,y+1),s),t);
    }
    return (u,v)=>{
      const patch=noise(u*16,v*16)+noise(u*32,v*32)*.35;
      return 82+17*(patch-.7)+32*(random()-.5)+(random()>.95?31:0)+(patch>.91?5:0);
    };
  });
  m.map.repeat.setScalar(1/6.2);
  return m;
}

function slidingLeaf(batch,w,a,b,wood,rim){
  const lo=.18,hi=4.87,step=(b-a)/19;
  for(let i=0;i<19;i++){
    const start=a+i*step;
    w.box(wood[(i*7+Math.floor(i/4))%wood.length],start,start+step-.012,lo,hi,-.10,.045);
  }
  for(const y of [lo+.12,1.34,3.15,hi-.12])w.box(rim,a+.06,b-.06,y-.061,y+.061,.046,.095);
  for(const at of [a+.06,(a+b)/2,b-.06])w.box(rim,at-.058,at+.058,lo,hi,.05,.107);
  for(const [bottom,top] of [[lo+.2,1.29],[3.22,hi-.16]]){
    const mid=(a+b)/2;
    beam(batch,rim,w.point(a+.15,bottom,.091),w.point(mid-.09,top,.091),.095);
    beam(batch,rim,w.point(mid+.09,top,.091),w.point(b-.15,bottom,.091),.095);
  }
}

// The photograph shows a rolling rack of stacked blue, yellow and green
// paddleboards outside the low wing. Each hull narrows and rises at the nose.
function boardStorage(batch,wall,solid,m){
  const [u,v]=boardRack,w=wall(xy([u,v]),xy([u+1,v]));
  const hues=['#59a3a3','#d9bd63','#80aa5b','#448aa9','#55a9bd','#478dbe','#7aaebd'].map(c=>solid(c));
  for(const t of [-1.24,1.24]){
    for(const d of [-.49,.49])w.box(m.sash,t-.030,t+.030,.13,2.42,d-.03,d+.03);
    w.box(m.sash,t-.1,t+.1,.07,.22,-.47,.47);
  }
  w.box(m.iron,-1.35,1.35,.21,.29,-.52,.52);
  for(let k=0;k<hues.length;k++){
    const level=.32+k*.255;
    const stations=[[-1.87,.06,.075],[-1.62,.28,.026],[-1.13,.37,0],[.67,.43,0],[1.30,.34,.03],[1.73,.14,.11],[1.84,.025,.145]];
    const section=([a,r,lift])=>[[-r*.80,0],[-r,.055],[-r*.88,.147],[r*.88,.147],[r,.055],[r*.80,0]]
      .map(([d,h])=>w.point(a+(k%3)*.042,level+lift+h,d));
    for(let i=1;i<stations.length;i++){
      const left=section(stations[i-1]),right=section(stations[i]);
      for(let j=0;j<6;j++)batch.quad(hues[k],left[j],right[j],right[(j+1)%6],left[(j+1)%6]);
    }
    for(const t of [-1.24,1.24])w.box(m.iron,t-.035,t+.035,level-.036,level,-.48,.48);
  }
}

export function buildPier17Front(batch,ground,wall,solid,parent,m,concrete,roads,buildings,project){
  // The public frontage remains connected to the museum plaza at its south end.
  ground.floor(concrete,[[-572.18,curb(-572.18)],[-669.25,curb(-669.25)],[-669.25,8.22],[-655.44,8.10],[-612.1,8],[-572.18,6.15]].map(xy),.056);
  const asphalt=apronFinish(roads);
  ground.floor(asphalt,apron.map(xy),.061);
  // The loading driveway crosses the concrete promenade in front of the doors.
  ground.floor(asphalt,[[-654.4,4.65],[-629.5,4.23],[-626.4,8.18],[-655.3,8.22]].map(xy),.062);
  ground.floor(roads,[[-669.25,8.22],[-655.44,8.1],left,[-669.25,23]].map(xy),.059);
  ground.floor(roads,[[-572.18,-42],[-669.25,-40],[-669.25,curb(-669.25)],[-572.18,curb(-572.18)]].map(xy),-.09);
  const curbWall=wall(xy([-572.18,curb(-572.18)]),xy([-669.25,curb(-669.25)]));
  curbWall.box(m.trim,0,90,-.10,.056,-.06,.07);

  const w=wall(xy(left),xy(right)),gable=29.74,peak=12.05,eave=6.65,mid=gable/2;
  const p=(s,y,d)=>w.point(s,y,d);
  const plaster=solid('#d9d4c2'),edge=solid('#c7c6be'),white=solid('#d8d9ce'),frame=solid('#454742');
  plaster.emissive.set('#b0a999');plaster.emissiveIntensity=.12;
  const render=surfaceMap(256,random=>(u,v)=>{
    const mottling=2.1*Math.cos(6.28*u)+2.8*Math.sin(12.57*v+1.9*Math.cos(6.28*u));
    return 246+mottling+12*(random()-.5);
  });
  render.repeat.setScalar(.37);
  plaster.map=render;plaster.userData.wallTiling=true;plaster.userData.wallBasis=[w.tx,w.tz];
  const wood=['#916443','#775941','#9c795b','#72513b','#816f57','#986d50'].map(c=>solid(c));
  const grain=surfaceMap(256,random=>(u,v)=>{
    const twist=.012*Math.sin(2*Math.PI*v)+.004*Math.sin(6*Math.PI*v+6.28*u);
    const fibres=Math.cos((u+twist)*Math.PI*86)+.5*Math.cos((u-twist*.4)*Math.PI*146);
    return 214+18*fibres+23*(random()-.5);
  });
  grain.repeat.set(.82,.37);
  for(const finish of wood){
    finish.map=grain;finish.userData.wallTiling=true;finish.userData.wallBasis=[w.tx,w.tz];
  }
  const trimWood=solid('#705943'),shutter=solid('#62635a');
  const opening=[mid-7.45,mid+7.45],header=7.88;
  // Exposed wood freight leaves frame the later recessed rolling shutter.
  w.box(plaster,0,opening[0],.05,eave,-.21,0);
  w.box(plaster,opening[1],gable,.05,eave,-.21,0);
  w.box(plaster,opening[0],opening[1],5.08,eave,-.24,0);
  batch.triangle(plaster,p(0,eave,0),p(gable,eave,0),p(mid,peak,0));
  for(const [a,b,ya,yb] of [[0,mid,eave,peak],[mid,gable,peak,eave]]){
    beam(batch,edge,p(a,ya,.015),p(b,yb,.015),.105);
    // The historical longitudinal roof rises to a glazed monitor. Its end
    // sits behind the stucco false front and follows the mapped shed angle.
    const inn=a===0?mid-2.25:mid+2.25,outer=a===0?0:gable;
    batch.quad(m.roof,p(outer,6.62,-.07),p(inn,9.2,-.07),p(inn,9.2,-237.3),p(outer,6.62,-237.3));
    batch.triangle(m.shed,p(outer,6.62,-237.3),p(inn,6.62,-237.3),p(inn,9.2,-237.3));
    batch.quad(m.industrial,p(inn,9.16,-.1),p(inn,10.8,-.1),p(inn,10.8,-237.3),p(inn,9.16,-237.3));
    batch.quad(m.roof,p(inn,10.8,-.12),p(mid,11.54,-.12),p(mid,11.54,-237.3),p(inn,10.8,-237.3));
  }
  const rear=-237.3;
  w.panel(m.shed,mid-2.25,mid+2.25,6.62,9.2,rear);
  w.panel(m.industrial,mid-2.25,mid+2.25,9.2,10.8,rear);
  batch.triangle(m.shed,p(mid-2.25,10.8,rear),p(mid,11.54,rear),p(mid+2.25,10.8,rear));
  w.box(frame,...opening,.07,5.09,-.43,-.32);
  slidingLeaf(batch,w,opening[0]+.13,mid-3.76,wood,trimWood);
  slidingLeaf(batch,w,mid+3.76,opening[1]-.13,wood,trimWood);
  w.panel(shutter,mid-3.71,mid+3.71,.11,4.96,-.237);
  for(const side of [-1,1]){
    const at=mid+side*3.59;
    w.box(trimWood,at-.08,at+.08,.12,4.94,-.235,-.16);
    w.box(edge,at-.028,at+.028,.12,4.94,-.16,-.12);
  }
  w.box(frame,mid-3.51,mid+3.51,.09,.21,-.24,-.15);
  w.box(m.shadow,mid-3.50,mid+3.50,4.62,4.93,-.234,-.19);
  for(let y=.22;y<4.95;y+=.097)w.panel(m.shadow,mid-3.71,mid+3.71,y,y+.014,-.225);
  for(const at of opening)w.box(white,at-.20,at+.20,.08,header,-.11,.26);
  w.box(white,opening[0]-.20,opening[1]+.20,header-.32,header,-.09,.27);
  w.box(white,...opening,4.91,5.13,-.22,.21);
  for(const at of [mid-3.2,mid+3.35,gable-1.2]){
    beam(batch,frame,p(at,5.80,.03),p(at,5.91,.38),.04);
    w.box(white,at-.17,at+.17,5.72,5.81,.29,.52);
  }
  w.box(frame,mid-1.63,mid+1.63,9.34,10.17,.015,.095);
  w.panel(white,mid-1.55,mid+1.55,9.42,10.09,.104);
  facadeLettering(parent,w,'✦ PIER 17 ✦',mid,9.75,.12,3.07,.77,'#242624');
  beam(batch,m.trim,p(mid,peak,.0),p(mid,peak+4.05,0),.062);
  const flag=solid('#ae493f'),cross=solid('#eee8d6');
  const flagPoint=(s,h)=>p(mid-s*.69,peak+3.82-h*1.14-s*.53,.02+.12*Math.sin(5*s)-.20*s);
  for(let i=0;i<8;i++){
    const a=i/8,b=(i+1)/8;batch.quad(flag,flagPoint(a,0),flagPoint(b,0),flagPoint(b,1),flagPoint(a,1));
  }
  function crossPanel(a,b,lo,hi){
    for(let start=a;start<b;){
      const end=Math.min(b,(Math.floor(start*8+.00001)+1)/8);
      const lifted=(s,h)=>{
        const q=flagPoint(s,h);q[0]-=.025*w.tz;q[2]+=.025*w.tx;return q;
      };
      batch.quad(cross,lifted(start,lo),lifted(end,lo),lifted(end,hi),lifted(start,hi));
      start=end;
    }
  }
  crossPanel(.41,.56,.23,.76);crossPanel(.23,.74,.41,.58);

  // Smaller office lights and doors to the right of the freight opening.
  const [px,,pz]=p(gable,2.9,.2);
  const nearby=buildings.filter(b=>!b.part && b.p?.length && b.p.some(pt=>{
    const [x,z]=project(pt);return Math.hypot(x-px,z-pz)<260;
  }));
  const reflections=new StreetReflections({buildings:nearby},project,
    {freight:{position:{x:px,y:2.9,z:pz},exclude:[25489458]}});
  const pane=reflections.glass('freight',{color:'#323e3b',reflectivity:.42});
  function window(a,b,lo,hi,count){
    w.box(frame,a,b,lo,hi,.012,.084);w.panel(pane,a+.065,b-.065,lo+.07,hi-.07,.093);
    for(let i=1;i<count;i++){const u=a+(b-a)*i/count;w.box(edge,u-.035,u+.035,lo,hi,.093,.135);}
  }
  window(opening[1]+.54,gable-.65,3.19,4.85,4);
  for(const at of [24.2,27.25]){
    window(at,at+1.18,.10,2.45,1);
    w.box(edge,at+.18,at+.23,.88,1.23,.095,.15);
  }
  facadeLettering(parent,w,'RECEIVING',24.72,2.75,.11,1.53,.24,'#363e38','Arial, sans-serif');
  w.box(m.shadow,gable,w.length,.055,eave,-.18,0);
  window(gable+.4,w.length-.63,.18,4.70,8);
  w.box(m.roof,gable,w.length,6.48,6.75,-.30,.12);
  boardStorage(batch,wall,solid,m);
  const binBody=solid('#848982'),lid=solid('#42624d');
  for(const [u,v] of bins){
    const side=wall(xy([u,v]),xy([u+1,v]));
    for(const t of [-.78,.78])for(const d of [-.43,.43]){
      const [x,,z]=side.point(t,0,d);turned(batch,frame,x,z,[[.065,.079],[.22,.095]],8);
    }
    side.box(binBody,-.99,.99,.23,1.28,-.64,.64);
    side.box(lid,-1.03,1.03,1.28,1.38,-.67,.67);
    side.box(m.green,-1.035,1.035,1.32,1.36,.667,.68);
    for(const at of [-.87,-.53,-.19,.15,.49,.83])side.box(lid,at-.035,at+.035,1.375,1.41,-.57,.58);
    for(const [at,y,length,mat] of [[-.63,.74,.24,m.white],[.72,1.08,.20,m.white],[.56,.65,.17,m.navy],[-.32,.93,.10,m.red]]){
      side.panel(mat,at,at+length,y,y+.070,.672);
    }
    for(const t of [-.90,-.40,.40,.90])side.box(edge,t-.027,t+.027,.28,1.19,.641,.662);
    side.box(frame,-.62,.62,1.18,1.22,.646,.675);
    for(const t of [-.61,-.12,.35,.81])side.box(frame,t-.07,t+.07,1.35,1.391,-.62,-.52);
    for(const t of [-.63,.63])side.box(edge,t-.15,t+.15,.62,.72,.65,.67);
  }
}
