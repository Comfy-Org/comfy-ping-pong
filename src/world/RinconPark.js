import { PATIO_AISLE, WATERBAR_PATHS } from './Waterbar.js';
import { piazzaPoint } from './RinconPiazza.js';
// © OpenStreetMap contributors, ODbL. Compacted footway 25560254 and concrete
// return 548762878 meet Herb Caen Way at both ends. Widths and rise are estimated.
import * as THREE from 'three';

import { buildCupidsSpan } from './CupidsSpan.js';

const ARC = [[55.4,-181.6],[59.1,-175.1],[64,-169.8],[74.8,-160.9],[89.1,-150.4],
  [99.5,-144.9],[107.5,-141.8],[116.2,-139.9],[125.8,-138.6],[132.5,-138.7],
  [140.4,-139.5],[148.7,-141.5],[157.4,-144.7],[164.8,-148.9],[170.1,-153.3]];
const RETURN = [[170.1,-153.3],[163.4,-162.5],[158.9,-167.1],[145.2,-177.5]];
// OSM footways 548762877 and 104600001 and the bend of Herb Caen Way (196662074).
const PARK_TO_BAY = [RETURN[0],[193.6,-172.6]];
const SOUTH_PROMENADE = [RETURN.at(-1),[159.7,-176.7],[181.8,-175.2],PARK_TO_BAY[1],[207.8,-167.4]];
const PIAZZA_JUNCTION = SOUTH_PROMENADE.at(-1);
// The promenade turns southeast at the projecting seawall (OSM 196662074).
const BAY_WALK = [PIAZZA_JUNCTION,[213.4,-165],[271,-140.6]];
const RESTAURANT_WALK = [PIAZZA_JUNCTION,[210.9,-161.1],[216.1,-155.2],
  [221.7,-150.2],[228.2,-146.2],[239.9,-141.7],[232,-113.3]];
const EPIC_ENTRY = [RESTAURANT_WALK.at(-1),piazzaPoint(35,-3.5),piazzaPoint(13,-3.5),piazzaPoint(13,-2.76)];
export const PARK_PROMENADE_END = 149;
export const PARK_ZONE = {id:'rincon-park',name:'Rincon Park'};

function pathHeight(x,z) {
  const reach=Math.min(1, Math.max(0,(z+178)/30));
  return .035+.64*reach;
}

export function allowParkWalk(extend) {
  function allowPath(path,halfWidth) {
    for(let i=1;i<path.length;i++) {
      const [x,z]=path[i-1], [u,v]=path[i];
      const n=Math.ceil(Math.hypot(u-x,v-z)/halfWidth);
      for(let j=0;j<=n;j++){
        const cx=x+(u-x)*j/n, cz=z+(v-z)*j/n;
        extend(cx-halfWidth,cx+halfWidth,cz-halfWidth,cz+halfWidth);
      }
    }
  }
  for (const path of [ARC,RETURN,PARK_TO_BAY,SOUTH_PROMENADE,BAY_WALK,RESTAURANT_WALK,EPIC_ENTRY,...WATERBAR_PATHS]) {
    allowPath(path,1.1);
  }
  allowPath(PATIO_AISLE,.54);
}

// One small repeat tile per surface. Mipmaps smooth the fine grains at walking distance.
function groundGrain(material, base, seed) {
  const size=128, data=new Uint8Array(size*size*4);
  for(let i=0;i<data.length;i+=4) {
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const value=(seed/4294967296-.5)*34;
    for(let c=0;c<3;c++) data[i+c]=base[c]+value;
    data[i+3]=255;
  }
  const map=new THREE.DataTexture(data,size,size);
  map.colorSpace=THREE.SRGBColorSpace;
  map.wrapS=map.wrapT=THREE.RepeatWrapping;
  map.generateMipmaps=true;
  map.minFilter=THREE.LinearMipmapLinearFilter;
  map.magFilter=THREE.LinearFilter;
  map.repeat.setScalar(.8);
  map.needsUpdate=true;
  material.map=map;
  material.userData.groundTiling=true;
}

export function buildRinconPark(parent,batch,ground,materials) {
  const {stone,gravel,lawn,concrete}=materials;
  groundGrain(gravel,[163,161,148],9105);
  groundGrain(lawn,[121,143,77],405);
  for(const path of [SOUTH_PROMENADE,RESTAURANT_WALK,BAY_WALK])ground.strip(concrete,path,4.9,.052);
  ground.strip(concrete,EPIC_ENTRY,3.8,.051);
  // Descend from the sculpture landing to the flat waterside promenade.
  const spurHeight=(x,z)=>.05+.65*Math.min(1,Math.max(0,(193.6-x)/23.5));
  ground.strip(concrete,PARK_TO_BAY,3.9,spurHeight);
  for(const [x,z] of [PARK_TO_BAY[1],PIAZZA_JUNCTION,BAY_WALK.at(-1),RESTAURANT_WALK.at(-1)]){
    const ring=Array.from({length:12},(_,i)=>[x+2.45*Math.cos(i*Math.PI/6),z+2.45*Math.sin(i*Math.PI/6)]);
    ground.floor(concrete,ring,.054);
  }
  const span=buildCupidsSpan();
  span.position.set(116.1,1.25,-147.9);
  parent.add(span);
  // Sweep the raised lawn between the two paths, tapering into the promenade.
  const boundary=[...ARC,...RETURN.slice(1)];
  const center=[115,-158], rings=6;
  const vertex=(p,t)=>{
    const x=center[0]+(p[0]-center[0])*t, z=center[1]+(p[1]-center[1])*t;
    const rise=Math.min(1,Math.max(0,(1-t)*Math.hypot(p[0]-center[0],p[1]-center[1])-2.3));
    return [x,pathHeight(x,z)-.02+2.15*(1-t*t)*rise,z];
  };
  for(let i=0;i<boundary.length;i++){
    const a=boundary[i],b=boundary[(i+1)%boundary.length];
    for(let j=0;j<rings;j++) {
      batch.quad(lawn,vertex(a,j/rings),vertex(b,j/rings),vertex(b,(j+1)/rings),vertex(a,(j+1)/rings));
    }
  }
  // Tawny tufts follow the inside of the gravel arc in the landscape architect's photos.
  const straw=materials.straw;
  for(let i=2;i<ARC.length-1;i++) {
    const [x,z]=ARC[i], [u,v]=ARC[i+1], length=Math.hypot(u-x,v-z);
    for(let k=0;k<length;k+=.48) {
      const phase=i*37+k*11, inset=2.7+.7*Math.sin(phase);
      const bx=x+(u-x)*k/length+(v-z)*inset/length;
      const bz=z+(v-z)*k/length-(u-x)*inset/length;
      for(let blade=0;blade<10;blade++) {
        const angle=blade*2.4+phase, dx=Math.cos(angle), dz=Math.sin(angle);
        const y=pathHeight(bx,bz)+.06;
        batch.triangle(straw,[bx+.14*dx-.06*dz,y,bz+.14*dz+.06*dx],
          [bx+.14*dx+.06*dz,y,bz+.14*dz-.06*dx],
          [bx+.41*dx,y+.41+.12*Math.cos(angle+phase),bz+.41*dz]);
      }
    }
  }
  // The paths share a paved landing. Cap the cut ends at the three-way junction.
  const [jx,jz]=RETURN[0];
  const landing=Array.from({length:16},(_,i)=>{
    const angle=i*Math.PI/8;
    return [jx+1.98*Math.cos(angle),jz+1.98*Math.sin(angle)];
  });
  ground.floor(concrete,landing,(x,z)=>pathHeight(x,z)+.038);
  for(const [path,mat] of [[ARC,gravel],[RETURN,concrete]]){
    for(let i=1;i<path.length;i++){
      const a=path[i-1],b=path[i],len=Math.hypot(b[0]-a[0],b[1]-a[1]);
      for(const side of [-1,1]) {
        const shoulder=(p,w,y)=>[p[0]+side*w*(b[1]-a[1])/len,y,p[1]-side*w*(b[0]-a[0])/len];
        batch.quad(lawn,shoulder(a,1.97,pathHeight(...a)),shoulder(b,1.97,pathHeight(...b)),
          shoulder(b,3.9,-.017),shoulder(a,3.9,-.017));
      }
    }
    ground.strip(stone,path,3.98,(x,z)=>pathHeight(x,z)+.023);
    ground.strip(mat,path,3.68,(x,z)=>pathHeight(x,z)+.033);
  }
}
