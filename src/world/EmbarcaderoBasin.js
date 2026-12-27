import { buildBasinTrees } from './EmbarcaderoBasinTrees.js';
import * as THREE from 'three';
import { allowFootprint } from './WalkableFootprint.js';
import { buildOrnamentalBeds } from './OrnamentalBeds.js';
import { GroundSunMask } from './GroundSunMask.js';
import { beam, turned } from './WaterfrontFixtures.js';

// © OpenStreetMap contributors. Way 27146056 is the surviving basin. The
// surrounding apron is fitted inside park 27146063 using paths 196662103/104/107.
// SF Rec Park's June 2026 completion photo shows the dry basin behind chain link.
// Coping widths, basin depth, planter positions and fence height are photo estimates.
const basin = [[-502.4,-145.5],[-504.9,-132.8],[-522.2,-121.7],[-540.5,-128.8],[-528.1,-147.6]];
const apron = [[-497,-151],[-503,-130.7],[-522,-111],[-549.2,-125.5],[-531,-155]];
const approach = [[-413.7,-138.5],[-423.5,-138.7],[-440.8,-138.9],[-460.7,-139.3],
  [-474,-141.1],[-497,-148],[-502,-150.3]];
// OSM brick pedestrian area 196662092, clipped against the basin apron
// and sports enclosure 1442051148. The straight division joins at z=-134.
const brickField = [
  [[-443.9,-135.6],[-443.8,-136.5],[-443.8,-137.7],[-444.8,-137.8],[-459.6,-138.0],[-459.7,-136.5],[-460.2,-135.0],[-460.791,-134.0],[-443.9,-134.0]],
  [[-474.9,-134.7],[-475.6,-137.1],[-475.6,-139.0],[-475.3,-140.4],[-494.5,-145.4],[-495.1,-144.1],[-498.4,-144.2],[-499.002,-144.227],[-502.025,-134.0],[-500.685,-134.0],[-499.4,-139.9],[-479.6,-135.6],[-479.961,-134.0],[-474.41,-134.0]],
  [[-458.8,-105.2],[-443.9,-121.6],[-443.9,-134.0],[-460.791,-134.0],[-461.5,-132.8],[-463.6,-131.1],[-465.8,-130.3],[-468.4,-130.1],[-470.6,-130.7],[-471.3,-131.0],[-473.5,-132.7],[-474.41,-134.0],[-479.961,-134.0],[-481.9,-125.4],[-501.6,-129.8],[-500.685,-134.0],[-502.025,-134.0],[-503.0,-130.7],[-522.0,-111.0],[-547.855,-124.783],[-551.9,-118.9],[-538.2,-109.7],[-533.9,-109.9],[-533.1,-109.3],[-519.3,-98.5],[-495.5,-97.7],[-490.1,-104.4],[-466.7,-105.0]]
];
// Park 27146063 north of the existing court path and its three mapped grass beds.
const northPaving=[[-534.7,-92.6],[-525.3,-85.4],[-524.4,-84.9],[-522.4,-85.0],[-485.0,-85.4],[-470.0,-85.5],[-466.7,-85.4],[-465.1,-85.4],[-461.0,-85.3],[-447.4,-84.9],[-437.5,-84.5],[-437.6,-88.2],[-437.5,-103.9],[-437.4,-107.5],[-414.0,-107.363],[-414.0,-147.847],[-426.4,-149.5],[-440.5,-152.6],[-460.0,-158.2],[-469.2,-161.2],[-483.7,-165.8],[-495.5,-171.0],[-518.6,-179.5],[-544.6,-187.0],[-546.3,-180.6],[-548.6,-180.0],[-549.5,-179.5],[-550.5,-177.6],[-551.5,-174.8],[-551.3,-172.5],[-550.8,-171.2],[-549.2,-169.8],[-547.5,-168.8],[-545.9,-168.7],[-543.9,-169.0],[-539.6,-162.2],[-543.0,-159.6],[-546.7,-154.7],[-548.7,-149.9],[-550.0,-145.5],[-550.6,-142.0],[-550.1,-138.9],[-547.7,-135.4],[-559.1,-119.8],[-560.3,-118.2],[-563.3,-114.0]];
const lawnBeds=[[[-453.4,-146.1],[-445.3,-144.1],[-445.3,-139.7],[-462.2,-140.5],[-462.8,-141.8],[-463.7,-142.9],[-465.7,-144.8],[-464.4,-149.8]],[[-515.6,-165.6],[-519.0,-166.5],[-522.8,-167.0],[-526.6,-167.0],[-530.4,-166.2],[-534.0,-165.1],[-537.0,-163.7],[-541.1,-169.9],[-539.6,-172.0],[-539.6,-173.9],[-533.9,-175.4],[-514.8,-168.0]],[[-498.3,-149.5],[-475.7,-142.4],[-474.8,-143.4],[-473.7,-144.3],[-471.2,-145.3],[-469.7,-145.5],[-468.3,-145.5],[-467.4,-150.2],[-511.5,-166.5],[-512.2,-164.7],[-508.9,-162.8],[-505.8,-160.4],[-503.3,-158.0],[-500.7,-154.5],[-499.2,-151.6]]];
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
function inPolygon(ring,x,z) {
  let inside=false;
  for(let i=0,j=ring.length-1;i<ring.length;j=i++){
    const [a,b]=ring[j],[u,v]=ring[i];
    if((b>z)!==(v>z) && x<a+(z-b)*(u-a)/(v-b))inside=!inside;
  }
  return inside;
}
export function inBasinPlaza(x,z) {
  if(x< -553 || x> -410 || z < -156 || z> -96)return false;
  if(brickField.some(ring=>inPolygon(ring,x,z)))return true;
  const width=span(apron,z);
  if(width && x>=width[0] && x<=width[1])return true;
  return approach.slice(1).some(([u,v],i)=>{
    const [a,b]=approach[i],dx=u-a,dz=v-b;
    const t=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz)));
    return Math.hypot(x-a-t*dx,z-b-t*dz)<3;
  });
}
export function allowBasinPlaza(extend,colliders) {
  for(const polygon of brickField)allowFootprint(polygon,extend,0);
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

function fencing(parent,wall,batch,solid,receivers) {
  const silver=solid('#a8aaa3',.51), plate=solid('#d7d5c9');
  const red=solid('#88483e'),ink=solid('#55534d');
  // The city photograph resolves red headers and small dark lines, but the
  // wording is illegible. Indicate the blocks of print at their visible scale.
  function fenceNotice(f,u){
    f.box(plate,u-.125,u+.125,.99,1.27,-.033,-.018);
    f.panel(red,u-.104,u+.104,1.175,1.246,-.035);
    for(const [y,width] of [[1.133,.15],[1.095,.17],[1.057,.12]]){
      f.panel(ink,u-width/2,u+width/2,y,y+.010,-.035);
    }
  }
  const tile=document.createElement('canvas');tile.width=tile.height=64;
  const ctx=tile.getContext('2d');
  ctx.strokeStyle='#b4b5aa';ctx.lineWidth=2.8;
  for(let x=-64;x<=128;x+=64){
    for(const direction of [-1,1]){
      ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x+64*direction,64);ctx.stroke();
    }
  }
  const map=new THREE.CanvasTexture(tile);
  map.colorSpace=THREE.SRGBColorSpace;map.wrapS=map.wrapT=THREE.RepeatWrapping;
  map.anisotropy=4;
  const wire=new THREE.MeshStandardMaterial({map,transparent:true,opacity:.81,depthWrite:false,side:THREE.DoubleSide,roughness:.68});
  const pos=[],uv=[],rails=[];
  function shadowQuad(a,b,c,d){
    rails.push(...a,...b,...c,...a,...c,...d);
  }
  basin.forEach((a,i)=>{
    const f=wall(a,basin[next(i)]),count=Math.ceil(f.length/2.95),bottom=grade+.20,top=bottom+fenceHeight;
    const offsets=[[0,bottom],[f.length,bottom],[f.length,top],[0,bottom],[f.length,top],[0,top]];
    for(const [u,y] of offsets){pos.push(...f.point(u,y,0));uv.push(u/.098,(y-bottom)/.098);}
    for(let j=0;j<count;j++){
      const u=j*f.length/count,[x,,z]=f.point(u,0,0);
      shadowQuad(f.point(u-.026,bottom,0),f.point(u+.026,bottom,0),
        f.point(u+.026,top,0),f.point(u-.026,top,0));
      turned(batch,silver,x,z,[[grade+.085,.025],[top+.035,.025],[top+.043,0]],8);
    }
    if(i===1 || i===2 || i===4){
      for(const t of (i===2?[.19,.62]:[.48]))fenceNotice(f,t*f.length);
    }
    for(const y of [bottom,top]){
      beam(batch,silver,f.point(0,y,0),f.point(f.length,y,0),.031);
      shadowQuad(f.point(0,y-.016,0),f.point(f.length,y-.016,0),
        f.point(f.length,y+.016,0),f.point(0,y+.016,0));
    }
  });
  // The rail and post shadows cross the coping and continue on the lower floor.
  // Keep their displacement tied to the receiver elevation.
  const mask=GroundSunMask.fromTriangles([[rails,'#c6c6c6']],{
    origin:[-549,-155],axisU:[1,0],axisV:[0,1],size:[55,43],
    referenceHeight:grade,throwPerMetre:[.78,1.08],shade:[.55,.61,.68]
  },18);
  for(const receiver of receivers)mask.apply(receiver,new THREE.Vector3(1,0,0));
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geometry.computeVertexNormals();
  const mesh=new THREE.Mesh(geometry,wire);mesh.name='Former fountain perimeter mesh';parent.add(mesh);
}

// Brick sizes and colours are estimates from the June completion photograph.
// The straight field changes direction in panels near the angles of the basin.
function plazaBrick(solid,herringbone) {
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=256;
  const ctx=canvas.getContext('2d');
  const patch=ctx.createImageData(256,256);
  let seed=91689;
  for(let y=0;y<256;y++)for(let x=0;x<256;x++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const row=y>>5,col=x>>5,phase=(row+col)%4;
    const across=!herringbone || phase<2;
    const u=across?x:y,v=across?y:x;
    const offset=herringbone?((phase%2)*32):((row%2)*32);
    const along=herringbone?(u%32)+offset:(u+offset)%64;
    const end=along<=1,cross=v%32<=1;
    const brickCol=herringbone?(col-(phase===1?1:0)+8)%8:Math.floor((x+offset)/64)%4;
    const brickRow=(row-(herringbone && phase===3?1:0)+8)%8;
    const variation=7*Math.sin(brickCol*48.97+brickRow*21.1);
    const grain=variation+((seed>>>16)/65535-.5)*20;
    const rgb=end||cross?[113,101,92]:[171,126,111];
    const k=(y*256+x)*4;
    for(let c=0;c<3;c++)patch.data[k+c]=rgb[c]+grain;
    patch.data[k+3]=255;
  }
  ctx.putImageData(patch,0,0);
  const mat=solid('#ffffff');
  mat.map=new THREE.CanvasTexture(canvas);mat.map.colorSpace=THREE.SRGBColorSpace;
  mat.map.wrapS=mat.map.wrapT=THREE.RepeatWrapping;
  mat.map.repeat.setScalar(1.22);mat.map.rotation=.28;mat.map.anisotropy=8;
  mat.userData.groundTiling=true;
  return mat;
}
function basinFinishes(batch,wall,solid,parent) {
  const metal=solid('#767c73',.65),soil=solid('#58554b');
  const shadow=solid('#827f72'),trim=solid('#c1bdad');
  const beds=[];
  // Low rectangular planters and a shelf against the near two basin walls.
  for(const [edge,start,length] of [[1,.24,3.1],[2,.16,3.4],[2,.56,3.0]]){
    const w=wall(basin[edge],basin[next(edge)]),u=w.length*start;
    w.box(shadow,u-.17,u+length+.17,floorY,grade-.28,.06,1.18);
    w.box(metal,u,u+length,grade-.28,grade+.07,.19,1.03);
    w.box(soil,u+.045,u+length-.045,grade+.07,grade+.08,.24,.98);
    const ring=[[u+.08,.28],[u+length-.08,.28],[u+length-.08,.95],[u+.08,.95]].map(([a,d])=>{
      const [x,,z]=w.point(a,0,d);return [x,z];
    });
    beds.push({ring,kind:'green',spacing:.32,scale:.71});
  }
  buildOrnamentalBeds(parent,beds,p=>p,grade+.08);
  // The photograph shows a lighter cap and a dark horizontal line on the far wall.
  for(const i of [3,4]){
    const w=wall(basin[i],basin[next(i)]);
    w.box(shadow,0,w.length,floorY,-.38,0,.72);
    w.box(trim,0,w.length,-.38,-.31,0,.75);
    for(let u=.8;u<w.length;u+=3.15)w.panel(shadow,u,u+.015,-.30,grade,.005);
  }
  // Mesh panels stand on discontinuous concrete feet above the coping.
  for(let i=0;i<basin.length;i++){
    const w=wall(basin[i],basin[next(i)]),count=Math.ceil(w.length/2.95);
    for(let j=0;j<count;j++){
      const u=j*w.length/count;
      w.box(trim,u+.02,u+.40,grade+.115,grade+.20,-.15,.15);
    }
  }
}

export function buildBasinPlaza(batch,ground,wall,solid,parent) {
  const brick=plazaBrick(solid,false), inlay=plazaBrick(solid,true);
  const cement=solid('#aaa498'),coping=solid('#bdb8a7'),bed=solid('#8f8b80');
  const cast=new THREE.TextureLoader().load(new URL('./textures/pier-29-cast-concrete.webp',import.meta.url).href);
  cast.colorSpace=THREE.SRGBColorSpace;cast.wrapS=cast.wrapT=THREE.RepeatWrapping;
  cast.repeat.setScalar(.41);cast.anisotropy=4;
  for(const material of [cement,coping,bed]){
    material.map=cast;
    material.userData[material===cement?'wallTiling':'groundTiling']=true;
  }
  // Triangulate the underlying plaza once, leaving the actual hole in its surface.
  const outer=northPaving.map(([x,z])=>new THREE.Vector2(x,z));
  const hole=basin.map(([x,z])=>new THREE.Vector2(x,z));
  const sites=[...northPaving,...basin];
  for(const tri of THREE.ShapeUtils.triangulateShape(outer,[hole])){
    const points=tri.map(i=>[sites[i][0],.004,sites[i][1]]);
    batch.triangle(brick,points[2],points[1],points[0]);
  }
  const turf=solid('#77855d');
  for(const ring of lawnBeds)batch.floor(turf,ring,.009);
  buildBasinTrees(parent,batch,solid);
  for(const polygon of brickField)ground.floor(brick,polygon,grade-.008);
  // Stop the brick link inside the west edge of the Market bands.
  // The old square end crossed the sloping stone joints at walking height.
  ground.strip(brick,[[-420.25,-138.65],...approach.slice(1)],5.85,grade);
  basin.forEach((a,i)=>{
    const j=next(i),f=wall(a,basin[j]);
    ground.floor(i===1 || i===3?inlay:brick,[a,basin[j],apron[j],apron[i]],grade);
    f.panel(cement,0,f.length,floorY,grade+.12,0);
    f.box(coping,0,f.length,grade,grade+.12,-.27,.085);
  });
  batch.floor(bed,basin,floorY);
  basinFinishes(batch,wall,solid,parent);
  fencing(parent,wall,batch,solid,[brick,inlay,bed,coping]);
  return brick;
}
