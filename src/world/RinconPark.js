import { PATIO_AISLE, WATERBAR_PATHS } from './Waterbar.js';
import { piazzaPoint } from './RinconPiazza.js';
// © OpenStreetMap contributors, ODbL. Compacted footway 25560254 and concrete
// return 548762878 meet Herb Caen Way at both ends. Widths and rise are estimated.
import * as THREE from 'three';

import { meetPromenade, parkPaving, walkSection } from './RinconPaving.js';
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
function groundGrain(material, base, seed, contrast=34) {
  const size=128, data=new Uint8Array(size*size*4);
  for(let i=0;i<data.length;i+=4) {
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const value=(seed/4294967296-.5)*contrast;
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
  map.anisotropy=4;
  map.needsUpdate=true;
  material.map=map;
  material.userData.groundTiling=true;
}

export function buildRinconPark(parent,batch,ground,materials) {
  const {stone,gravel,lawn,concrete}=materials;
  groundGrain(gravel,[158,157,146],9105,74);
  groundGrain(lawn,[121,143,77],405);
  const paving=parkPaving(batch,ground,stone);
  const cast=gravel.clone();
  groundGrain(cast,[158,158,155],2136,22);
  materials.straw.emissive.set('#80623b');
  const arc=walkSection(ARC,1.42).slice(0,-2);
  const back=walkSection(RETURN,1.33).slice(2);
  const spur=meetPromenade(PARK_TO_BAY,SOUTH_PROMENADE[2],2.45);
  const descent=spur.rows.slice(2);
  const grade=(x,z)=>pathHeight(x,z)+.033;
  paving.pave(arc,gravel,grade,1.84,{start:1,city:.48,lawn:.108,scored:false});
  // Flatten the full width at the return, including the higher uphill
  // corner. The tangent is perpendicular to the last section's cut line.
  const [tx,tz]=RETURN.at(-1),[px,pz]=RETURN.at(-2);
  const run=Math.hypot(px-tx,pz-tz);
  const returnGrade=(x,z)=>{
    const distance=((x-tx)*(px-tx)+(z-tz)*(pz-tz))/run;
    const blend=THREE.MathUtils.clamp(distance/4.8,0,1);
    return .052+(grade(x,z)-.052)*blend;
  };
  paving.pave(back,cast,returnGrade,1.84,{end:3.8});
  for(const path of [SOUTH_PROMENADE,BAY_WALK])ground.strip(concrete,path,4.9,.052);
  // Round only the landscaped frontage. Preserve the square turn into
  // the restaurant court and the clear access to the EPIC entrance.
  const approach=walkSection(RESTAURANT_WALK.slice(0,-1),1.4);
  paving.pave(approach,cast,()=>.053,2.45,{start:4,end:4,lawn:.42,city:.31});
  ground.strip(concrete,RESTAURANT_WALK.slice(-2),4.9,.052);
  ground.strip(concrete,EPIC_ENTRY,3.8,.051);
  // Descend from the sculpture landing to the flat waterside promenade.
  const spurHeight=(x,z)=>Math.min(grade(x,z),.052+.027*Math.max(0,spur.remaining(x,z)));
  paving.pave(descent,cast,spurHeight,1.95,{end:1});
  // The three cut lines form the perimeter of a single landing. No
  // coplanar overlapping strips or wedges of grass between their ends.
  const entry=arc.at(-1),exit=back[0],slope=descent[0];
  ground.floor(cast,[entry.offset(-1.84),entry.offset(1.84),
    exit.offset(1.84),exit.offset(-1.84),slope.offset(1.95),slope.offset(-1.95)],grade);
  // Support the entire coping on a level verge before sloping down
  // to the park. Close the exposed shoulders where the three paths meet.
  function verge(rows,half,height,outer,inner){
    for(const sign of [-1,1]){
      const rim=half+(sign<0?outer:inner)+.025;
      const section=row=>{
        const points=[half-.01,rim,3.9].map(w=>{
          const [x,z]=row.offset(sign*w);
          return [x,w>3 ? -.017 : height(x,z)-.014,z];
        });
        return points;
      };
      let prev=section(rows[0]);
      for(const row of rows.slice(1)){
        const next=section(row);
        for(let j=0;j<2;j++)batch.quad(lawn,prev[j],next[j],next[j+1],prev[j+1]);
        prev=next;
      }
    }
  }
  verge(arc,1.84,grade,.48,.108);
  verge(back,1.84,returnGrade,.18,.18);
  verge(descent,1.95,spurHeight,.18,.18);
  const apron=(a,b)=>{
    const top=([x,z])=>[x,grade(x,z),z],foot=([x,z])=>[x,-.017,z];
    batch.quad(stone,top(a),top(b),foot(b),foot(a));
  };
  apron(entry.offset(1.84),exit.offset(1.84));
  apron(exit.offset(-1.84),slope.offset(1.95));
  apron(slope.offset(-1.95),entry.offset(-1.84));
  paving.finish(parent);
  for(const [x,z] of [PIAZZA_JUNCTION,BAY_WALK.at(-1),RESTAURANT_WALK.at(-1)]){
    const ring=Array.from({length:12},(_,i)=>[x+2.45*Math.cos(i*Math.PI/6),z+2.45*Math.sin(i*Math.PI/6)]);
    ground.floor(concrete,ring,.054);
  }
  const span=buildCupidsSpan();
  span.position.set(116.1,1.25,-147.9);
  parent.add(span);
  // Sweep the raised lawn between the two paths, tapering into the promenade.
  // The mound stops at the inner lip. A fan reaching the centreline
  // would climb through the gravel before it reached the grass verge.
  const boundary=[...arc,...back].map(row=>row.offset(1.96));
  const center=[115,-158], rings=6;
  const vertex=(p,t)=>{
    const x=center[0]+(p[0]-center[0])*t, z=center[1]+(p[1]-center[1])*t;
    const rise=Math.min(1,Math.max(0,(1-t)*Math.hypot(p[0]-center[0],p[1]-center[1])));
    return [x,pathHeight(x,z)-.02+2.15*(1-t*t)*rise,z];
  };
  for(let i=0;i<boundary.length;i++){
    const a=boundary[i],b=boundary[(i+1)%boundary.length];
    for(let j=0;j<rings;j++) {
      batch.quad(lawn,vertex(a,j/rings),vertex(b,j/rings),vertex(b,(j+1)/rings),vertex(a,(j+1)/rings));
    }
  }
  // Keep the tussock bases in the verge, clear of the junctions.
  for(let i=10;i<=arc.length-5;i++){
    const a=arc[i-1],b=arc[i];
    for(let k=0;k<4;k++){
      const phase=i*37+k*11,inset=2.28+.17*Math.sin(phase);
      const [x,z]=a.offset(inset),[u,v]=b.offset(inset);
      const bx=x+(u-x)*k/4,bz=z+(v-z)*k/4;
      const y=pathHeight(bx,bz)-.012;
      for(let blade=0;blade<14;blade++){
        const angle=blade*2.4+phase,dx=Math.cos(angle),dz=Math.sin(angle);
        batch.triangle(materials.straw,[bx+.13*dx-.048*dz,y,bz+.13*dz+.048*dx],
          [bx+.13*dx+.048*dz,y,bz+.13*dz-.048*dx],
          [bx+.40*dx,y+.43+.11*Math.cos(i*.31)+.14*Math.cos(angle+phase),bz+.40*dz]);
      }
    }
  }
}
