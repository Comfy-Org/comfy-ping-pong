// West frontage of Pier 17. Shed corners: OSM way 25489458. Herb Caen Way
// and the north vehicle crossing: ways 659132373 / 563105574. Elevation and
// door sizes are photo fits to Benoît Prieur's July 2022 street photograph.
import * as THREE from 'three';
import { pierPoint as xy, pierCoordinates } from './PierOne.js';
import { pier17EndRoof, pier17EndCorners, pier17RoofFinish } from './Pier17BayEnd.js';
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

function apronFinish(roads,w){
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
  // Long seams in the July photograph lead from the jambs to a patched
  // apron edge. Keep their estimated positions fixed to the loading door.
  const wear=new THREE.TextureLoader().load(new URL('./textures/pier-seventeen-apron-wear.webp',import.meta.url).href);
  const [x,z]=w.origin, {tx,tz}=w;
  wear.matrixAutoUpdate=false;
  wear.matrix.set(tx/44,-tz/44,-(tx*x+tz*z)/44,
    -tz/22,-tx/22,(tz*x-tx*z)/22,0,0,1);
  wear.anisotropy=4;
  m.roughnessMap=wear;
  m.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      vec3 apronWear=texture2D(roughnessMap,vRoughnessMapUv).rgb;
      diffuseColor.rgb*=apronWear.r*1.91;
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.43,.42,.39),apronWear.b);
    `);
  };
  return m;
}

// July 2022 and the view from the rack show three boarded panels above and
// below the waist rail. The corner boards are diagonal and flush with the
// vertical centre panel. Frame sections and fixing sizes are estimated.
function slidingLeaf(batch,w,a,b,map,half,solid,iron) {
  const lo=.18, hi=4.87, width=b-a;
  const timber=solid('#f6f1eb',.91);
  map.colorSpace=THREE.SRGBColorSpace;
  map.anisotropy=8;
  map.repeat.set(.5/width,1/(hi-lo));
  const origin=w.tx*w.origin[0]+w.tz*w.origin[1];
  map.offset.set(half*.5-(origin+a)*map.repeat.x,-lo*map.repeat.y);
  timber.map=timber.bumpMap=map;
  timber.bumpScale=.009;
  timber.userData={wallTiling:true,wallBasis:[w.tx,w.tz]};
  w.box(timber,a,b,lo,hi,-.10,.042);
  const stiles=[a+.064,a+width/3,a+2*width/3,b-.064];
  for(const x of stiles)
    w.box(timber,x-.063,x+.063,lo,hi,.039,.084);
  for(const y of [lo+.087,1.34,3.15,hi-.085]) {
    w.box(timber,a,b,y-.082,y+.082,.081,.127);
    for(const x of stiles) {
      const at=(i,d)=>w.point(x+.027*Math.cos(i*Math.PI/3),y+.027*Math.sin(i*Math.PI/3),d);
      for(let i=0;i<6;i++)
        batch.triangle(iron,at(i,.129),at(i+1,.129),w.point(x,y,.139));
    }
  }
}

// The three enamel lamps project from the wall on bent metal stems.
function freightLamp(batch,w,at,iron,enamel,lens) {
  const y=5.83;
  w.box(iron,at-.06,at+.06,y-.018,y+.14,-.015,.064);
  const stem=[[.05,.05],[.18,.135],[.38,.17],[.51,.135],[.55,.06],[.55,-.035]];
  for(let i=1;i<stem.length;i++) {
    const point=([d,h])=>w.point(at,y+h,d);
    beam(batch,iron,point(stem[i-1]),point(stem[i]),.028);
  }
  const [x,,z]=w.point(at,y,.55);
  turned(batch,enamel,x,z,[[y-.205,.205],[y-.17,.209],[y-.15,.157],
    [y-.084,.086],[y-.036,.063],[y+.002,.040],[y+.002,0]],20);
  turned(batch,lens,x,z,[[y-.215,0],[y-.209,.094],[y-.197,.198]],20);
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
  const w=wall(xy(left),xy(right));
  const asphalt=apronFinish(roads,w);
  ground.floor(asphalt,apron.map(xy),.061);
  // The loading driveway crosses the concrete promenade in front of the doors.
  ground.floor(asphalt,[[-654.4,4.65],[-629.5,4.23],[-626.4,8.18],[-655.3,8.22]].map(xy),.062);
  ground.floor(roads,[[-669.25,8.22],[-655.44,8.1],left,[-669.25,23]].map(xy),.059);
  ground.floor(roads,[[-572.18,-42],[-669.25,-40],[-669.25,curb(-669.25)],[-572.18,curb(-572.18)]].map(xy),-.09);
  const curbWall=wall(xy([-572.18,curb(-572.18)]),xy([-669.25,curb(-669.25)]));
  curbWall.box(m.trim,0,90,-.10,.056,-.06,.07);

  const gable=29.74,peak=12.05,eave=6.65,mid=gable/2;
  const p=(s,y,d)=>w.point(s,y,d);
  const plaster=solid('#d5d4c9'),edge=solid('#c7c6be'),white=solid('#eef1ed'),frame=solid('#454742');
  plaster.emissive.set('#b0a999');plaster.emissiveIntensity=.12;
  const render=surfaceMap(256,random=>(u,v)=>{
    const mottling=2.1*Math.cos(6.28*u)+2.8*Math.sin(12.57*v+1.9*Math.cos(6.28*u));
    return 246+mottling+12*(random()-.5);
  });
  render.repeat.setScalar(.37);
  plaster.map=render;plaster.userData.wallTiling=true;plaster.userData.wallBasis=[w.tx,w.tz];
  const timber=new THREE.TextureLoader().load(new URL('./textures/pier-seventeen-freight-timber.webp',import.meta.url).href);
  const shutter=solid('#636357',.73), jamb=solid('#5b5c50',.80);
  const opening=[mid-7.45,mid+7.45],header=7.88;
  // Exposed wood freight leaves frame the later recessed rolling shutter.
  w.box(plaster,0,opening[0],.05,eave,-.21,0);
  w.box(plaster,opening[1],gable,.05,eave,-.21,0);
  w.box(plaster,opening[0],opening[1],5.08,eave,-.24,0);
  batch.triangle(plaster,p(0,eave,0),p(gable,eave,0),p(mid,peak,0));
  const end=wall(xy(pier17EndCorners[3]),xy(pier17EndCorners[2]));
  const roof=pier17EndRoof, membrane=pier17RoofFinish(solid,w);
  // Join the two surveyed ends. The Embarcadero gable hides the start of the
  // monitor; the taller bay gable exposes its full profile in elevation.
  for(const hand of [-1,1]) {
    const outer=mid+hand*mid, inner=mid+hand*2.25;
    const farOuter=end.length*(1+hand)/2, farInner=end.length/2+hand*roof.halfMonitor;
    beam(batch,edge,p(outer,eave,.015),p(mid,peak,.015),.105);
    batch.quad(membrane,p(outer,6.62,-.07),p(inner,9.2,-.07),
      end.point(farInner,roof.shoulder,.04),end.point(farOuter,roof.eave,.04));
    // Continuous monitor sash is interrupted by louvered vents on a
    // three-bay rhythm, as recorded in the historic district survey.
    const footing=p(inner,9.2,-.07), farFoot=end.point(farInner,roof.shoulder,.04);
    const light=(t,row)=>{
      const height=9.2+1.6*row+(roof.shoulder-9.2+(roof.monitorEave-roof.shoulder-1.6)*row)*t;
      return [footing[0]+(farFoot[0]-footing[0])*t,height,footing[2]+(farFoot[2]-footing[2])*t];
    };
    const strip=(mat,a,b,lo,hi)=>batch.quad(mat,light(a,lo),light(b,lo),light(b,hi),light(a,hi));
    const lights=72;
    for(let i=0;i<lights;i++){
      const a=i/lights,b=(i+1)/lights, margin=.10/lights;
      strip(frame,a,a+margin,0,1);
      const l=a+margin;
      if(i%3===2){
        for(let row=0;row<7;row++){
          strip(frame,l,b,row/7,(row+.22)/7);
          strip(edge,l,b,(row+.22)/7,(row+1)/7);
        }
      } else {
        const step=(b-l)/4;
        for(let k=0;k<4;k++){
          const x=l+k*step, bar=.035*step;
          strip(m.industrial,x,x+step-bar,0,.57);
          strip(frame,x,x+step-bar,.57,.60);
          strip(m.industrial,x,x+step-bar,.60,1);
          strip(frame,x+step-bar,x+step,0,1);
        }
      }
    }
    batch.quad(membrane,p(inner,10.8,-.07),p(mid,11.54,-.07),
      end.point(end.length/2,roof.ridge,.04),end.point(farInner,roof.monitorEave,.04));
  }
  w.box(frame,...opening,.07,5.09,-.43,-.32);
  slidingLeaf(batch,w,opening[0]+.13,mid-3.76,timber,0,solid,frame);
  slidingLeaf(batch,w,mid+3.76,opening[1]-.13,timber.clone(),1,solid,frame);

  // The rolling portion sits between two fixed olive jamb panels. Its
  // steel guides and horizontal slats are recessed behind the timber.
  const halfRoll=2.49, deep=-.236;
  w.panel(shutter,mid-halfRoll,mid+halfRoll,.11,4.86,deep);
  for(let y=.25;y<4.79;y+=.095)
    w.panel(frame,mid-halfRoll,mid+halfRoll,y,y+.012,deep+.014);
  for(const side of [-1,1]) {
    const a=side<0?mid-3.71:mid+halfRoll, b=side<0?mid-halfRoll:mid+3.71;
    w.box(jamb,a,b,.10,4.89,-.307,deep+.033);
    w.box(frame,a,b,2.11,2.14,deep+.033,deep+.048);
    const guide=mid+side*halfRoll;
    w.box(frame,guide-.052,guide+.052,.10,4.86,deep-.02,deep+.092);
    w.box(edge,guide-.014,guide+.014,.12,4.79,deep+.092,deep+.101);
  }
  w.box(frame,mid-halfRoll,mid+halfRoll,.09,.18,deep-.03,deep+.10);
  w.box(m.shadow,mid-3.71,mid+3.71,4.64,4.97,-.31,-.144);
  // Bridge the narrow gap between the apron and the recessed shutter.
  w.box(jamb,...opening,.018,.076,-.52,.19);
  for(const at of opening)w.box(white,at-.20,at+.20,.08,header,-.11,.26);
  w.box(white,opening[0]-.20,opening[1]+.20,header-.32,header,-.09,.27);
  w.box(white,...opening,4.91,5.13,-.22,.21);
  const lens=solid('#dddccf',.49);
  for(const at of [mid-3.2,mid+3.35,gable-1.2])
    freightLamp(batch,w,at,frame,white,lens);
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
