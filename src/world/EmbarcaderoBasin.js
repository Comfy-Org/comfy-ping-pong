import * as THREE from 'three';
import { allowFootprint } from './WalkableFootprint.js';
import { beam, turned } from './WaterfrontFixtures.js';

// © OpenStreetMap contributors. Way 27146056 is the surviving basin. The
// surrounding apron is fitted inside park 27146063 using paths 196662103/104/107.
// SF Rec Park's June 2026 completion photo shows the dry basin behind chain link.
// Coping widths, basin depth, planter positions and fence height are photo estimates.
const basin = [[-502.4,-145.5],[-504.9,-132.8],[-522.2,-121.7],[-540.5,-128.8],[-528.1,-147.6]];
const apron = [[-497,-151],[-503,-130.7],[-522,-111],[-549.2,-125.5],[-531,-155]];
const approach = [[-413.7,-138.5],[-423.5,-138.7],[-440.8,-138.9],[-460.7,-139.3],
  [-474,-141.1],[-497,-148],[-502,-150.3]];
const grade=.035, floorY=-.85, fenceHeight=1.85;
const next=(i)=>(i+1)%basin.length;
const edges=basin.map(([x,z],i)=>{
  const [u,v]=basin[next(i)],length=Math.hypot(u-x,v-z);
  return ([px,,pz])=>((u-x)*(pz-z)-(v-z)*(px-x))/length;
});
export const basinTerrainCut=[...edges,([,y])=>y-floorY+.02,([,y])=>2-y];

// Cross-sections of convex polygons. Rectangles are fitted inside the outer
// pavement and outside the enclosed void, including at its five angled corners.
function span(ring,z) {
  const xs=[];
  for(let i=0;i<ring.length;i++){
    const [x,a]=ring[i],[u,b]=ring[(i+1)%ring.length];
    if((a>z)!==(b>z))xs.push(x+(u-x)*(z-a)/(b-a));
  }
  return xs.length ? [Math.min(...xs),Math.max(...xs)] : null;
}
export function inBasinPlaza(x,z) {
  if(x< -550 || x> -410 || z < -156 || z> -110)return false;
  const width=span(apron,z);
  if(width && x>=width[0] && x<=width[1])return true;
  return approach.slice(1).some(([u,v],i)=>{
    const [a,b]=approach[i],dx=u-a,dz=v-b;
    const t=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz)));
    return Math.hypot(x-a-t*dx,z-b-t*dz)<3;
  });
}
export function allowBasinPlaza(extend,colliders) {
  const heights=[...new Set([...basin,...apron].map(p=>p[1]))].sort((a,b)=>a-b);
  for(let i=1;i<heights.length;i++){
    const end=heights[i];
    for(let a=heights[i-1];a<end;a+=.45){
      const b=Math.min(a+.45,end);
      const [o,p]=[a+.00001,b-.00001].map(z=>span(apron,z));
      const lo=Math.max(o[0],p[0]),hi=Math.min(o[1],p[1]);
      const holes=[a+.00001,b-.00001].map(z=>span(basin,z)).filter(Boolean);
      const add=(x,u)=>{if(u>x)extend(x,u,a,b);};
      if(!holes.length)add(lo,hi);
      else {
        add(lo,Math.min(...holes.map(s=>s[0]))-.08);
        add(Math.max(...holes.map(s=>s[1]))+.08,hi);
      }
    }
  }
  approach.slice(1).forEach(([u,v],i)=>{
    const [x,z]=approach[i],len=Math.hypot(u-x,v-z);
    const dx=(v-z)/len*2.65,dz=(x-u)/len*2.65;
    allowFootprint([[x+dx,z+dz],[u+dx,v+dz],[u-dx,v-dz],[x-dx,z-dz]],extend,0);
    if(i)extend(x-1,x+1,z-1,z+1);
  });
  basin.forEach(([x,z],i)=>{
    const [u,v]=basin[next(i)],steps=Math.ceil(Math.hypot(u-x,v-z)/.65);
    for(let j=0;j<steps;j++){
      const a=j/steps,b=(j+1)/steps;
      const x0=x+(u-x)*a,x1=x+(u-x)*b,z0=z+(v-z)*a,z1=z+(v-z)*b;
      colliders.push({name:'former fountain perimeter',minX:Math.min(x0,x1)-.07,maxX:Math.max(x0,x1)+.07,
        minZ:Math.min(z0,z1)-.07,maxZ:Math.max(z0,z1)+.07});
    }
  });
}

function fencing(parent,wall,batch,solid) {
  const silver=solid('#a8aaa3',.51);
  const tile=document.createElement('canvas');tile.width=tile.height=64;
  const ctx=tile.getContext('2d');
  ctx.strokeStyle='#8c8e89';ctx.lineWidth=3.8;
  for(let x=-64;x<=128;x+=64){
    for(const direction of [-1,1]){
      ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x+64*direction,64);ctx.stroke();
    }
  }
  const map=new THREE.CanvasTexture(tile);
  map.colorSpace=THREE.SRGBColorSpace;map.wrapS=map.wrapT=THREE.RepeatWrapping;
  map.anisotropy=4;
  const wire=new THREE.MeshStandardMaterial({map,alphaTest:.16,side:THREE.DoubleSide,roughness:.68});
  const pos=[],uv=[];
  basin.forEach((a,i)=>{
    const f=wall(a,basin[next(i)]),count=Math.ceil(f.length/2.95),bottom=grade+.20,top=bottom+fenceHeight;
    const offsets=[[0,bottom],[f.length,bottom],[f.length,top],[0,bottom],[f.length,top],[0,top]];
    for(const [u,y] of offsets){pos.push(...f.point(u,y,0));uv.push(u/.098,(y-bottom)/.098);}
    for(let j=0;j<count;j++){
      const u=j*f.length/count,[x,,z]=f.point(u,0,0);
      turned(batch,silver,x,z,[[grade+.085,.025],[top+.035,.025],[top+.043,0]],8);
    }
    for(const y of [bottom,top])beam(batch,silver,f.point(0,y,0),f.point(f.length,y,0),.031);
  });
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geometry.computeVertexNormals();
  const mesh=new THREE.Mesh(geometry,wire);mesh.name='Former fountain perimeter mesh';parent.add(mesh);
}

export function buildBasinPlaza(batch,ground,wall,solid,paving,parent) {
  const brick=paving.clone();
  brick.map=paving.map.clone();brick.map.repeat.setScalar(2.35);brick.map.rotation=.34;
  brick.color.set('#b98374');
  const cement=solid('#aaa498'),coping=solid('#bdb8a7'),bed=solid('#8f8b80');
  // Excise the blanket waterfront ground so the basin is visibly below grade.
  batch.cutPlanes(basinTerrainCut);
  ground.strip(brick,approach,5.85,grade);
  basin.forEach((a,i)=>{
    const j=next(i),f=wall(a,basin[j]);
    ground.floor(brick,[a,basin[j],apron[j],apron[i]],grade);
    f.panel(cement,0,f.length,floorY,grade+.12,0);
    f.box(coping,0,f.length,grade,grade+.12,-.27,.085);
  });
  batch.floor(bed,basin,floorY);
  fencing(parent,wall,batch,solid);
}
