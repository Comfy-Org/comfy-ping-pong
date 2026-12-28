// © OpenStreetMap contributors (ODbL). Harry Bridges Plaza relation 2642389,
// granite bases 196670579/580 and platforms 196670575/577. Dimensions above
// grade estimated from Olaf Meister's April 2023 photograph and the 2009 aerial
// by BrokenSphere. ROMA's two millennium lights are approximately 65 feet high.
import * as THREE from 'three';
import { buildPlazaBenches, addPlazaBenchCollisions } from './HarryBridgesBenches.js';
import { GroundSunMask } from './GroundSunMask.js';
import { turned } from './WaterfrontFixtures.js';
import { allowFootprint } from './WalkableFootprint.js';

const island = [[-524.3,-209.8],[-420.3,-192.1],[-403.3,-189.0],[-403.7,-186.5],[-380.2,-182.3],[-367.2,-179.8],[-366.6,-182.9],[-354.6,-181.6],[-328.8,-180.4],[-321.6,-179.6],[-318.1,-178.1],[-313.5,-176.7],[-317.1,-175.3],[-322.3,-174.3],[-346.4,-169.4],[-379.2,-164.6],[-396.5,-164.4],[-413.3,-165.8],[-419.6,-166.2],[-439.2,-170.0],[-467.6,-178.7],[-482.8,-185.3],[-526.1,-205.1],[-528.7,-207.6],[-530.4,-211.1]];
const towers = [[[-397.2,-173.4],[-396.2,-179.1],[-391.7,-182.2],[-386.1,-181.1],[-382.9,-176.6],[-383.9,-171.2],[-388.3,-168.0],[-394.2,-169.0]],[[-440.4,-181.0],[-439.4,-186.4],[-442.9,-191.2],[-448.5,-192.1],[-453.0,-188.8],[-453.7,-183.2],[-450.6,-178.8],[-445.0,-177.8]]];
const platforms = [[[-403.7,-186.5],[-403.3,-189.0],[-379.8,-184.8],[-380.1,-183.1],[-380.2,-182.3]],[[-436.5,-204.2],[-436.1,-206.4],[-458.9,-210.4],[-459.1,-209.0],[-459.4,-207.5]]];

// Derive each landing from the plaza edge. Split at every change of
// bearing so the bedding, stone tops and crossing paint meet on grade.
function landing(left,right,run,drop){
  const sections=[];
  for(let i=0;i<island.length;i++){
    const [x,z]=island[i],[u,v]=island[(i+1)%island.length];
    if((run>0)!==(u<x))continue;
    const a=Math.max(left,Math.min(x,u)),b=Math.min(right,Math.max(x,u));
    if(a<b)sections.push({a,b,rim:t=>z+(t-x)*(v-z)/(u-x)});
  }
  const sides=[left,right].map(x=>[x,sections.find(({a,b})=>a<=x&&x<=b).rim(x)]);
  return {left,right,run,drop,sections,sides};
}
// Inland rim between the two pointed ends, ordered south to north.
export const plazaRoadEdge=island.slice(13,23);
export const marketLanding=landing(-420,-408,1.45,.131);
const trackLanding=landing(-425,-414,-1.4,.123);

// The palm allée runs along the inland curb. The two lines and spacing
// are estimated from the aerial, and follow the bend of the mapped curb.
export const plazaPalms = [];
const inlandCurb = [[-342,-153.1],[-378,-150],[-398,-150.7],[-413,-151.7],[-432,-154.7],[-452,-159.1],[-472,-165.6],[-504,-178.1],[-529,-187.3]];
for (const offset of [0,7.4]) {
  let next = offset ? 4.6 : 0;
  for (let i=1;i<inlandCurb.length;i++) {
    const [x,z]=inlandCurb[i-1], dx=inlandCurb[i][0]-x, dz=inlandCurb[i][1]-z;
    const length=Math.hypot(dx,dz);
    while (next<length) {
      const u=x+dx*next/length, v=z+dz*next/length+offset;
      if (Math.abs(u+414)>5.2) plazaPalms.push([u,v]);
      next+=9.2;
    }
    next-=length;
  }
}

function center(ring) {
  return ring.reduce(([x,z],[u,v]) => [x+u/ring.length,z+v/ring.length],[0,0]);
}

export function onHarryBridgesPlaza(x,z) {
  if (x < -531 || x > -313 || z < -212 || z > -164) return false;
  let inside=false;
  for (let i=0,j=island.length-1;i<island.length;j=i++) {
    const [u,v]=island[i],[a,b]=island[j];
    if ((v>z)!==(b>z) && x<(a-u)*(z-v)/(b-v)+u) inside=!inside;
  }
  return inside;
}

export function allowHarryBridgesPlaza(extend,colliders) {
  allowFootprint(island,extend);
  // The coarse rows leave sawtooth gaps along the sloping platform
  // edge. Fit a second, finer strip inside the same island and inset.
  const [a,b]=platformFace;
  const strip=clip(clip(island,station(a)-3,1),station(b)+5,-1);
  allowFootprint(clip(strip,-5,-1,across),extend,.35,.18);
  addPlazaBenchCollisions(colliders,benches);
  for(const ring of towers) {
    const [x,z]=center(ring);
    colliders.push({minX:x-1.70,maxX:x+1.70,minZ:z-1.70,maxZ:z+1.70,name:'millennium light'});
  }
}

// Aligned to the centreline of the two lights. Distances estimated from
// Esri World Imagery. The return bands repeat about every 2.35 m, twice
// as often as the broad changes from grey to pale stone.
const origin=[-418.74,-180.19],angle=.174;
const cs=Math.cos(angle),sn=Math.sin(angle);
const station=([x,z])=>(x-origin[0])*cs+(z-origin[1])*sn;
const across=([x,z])=>(z-origin[1])*cs-(x-origin[0])*sn;
// The fifth survey vertex is on a short end. Centre both roofs on
// the four corners, with the high eave facing the tracks on each side.
const shelters=platforms.map((ring,i)=>({
  centre:center([ring[0],ring[1],ring[2],ring[4]]), facing:i ? 1 : -1,
}));
const posts=[-9,-6,-3,0,3,6,9];
const halfRoof=11.1, slices=20;
// The Steuart Tower view shows broad alternating bands, with a dark
// panel at each tip. The primary ribs run through the pale panels.
const bays=Array.from({length:16},(_,i)=>i===0?-halfRoof:i===15?halfRoof:1.5*(i-7.5));
const taper=(u,facing)=>THREE.MathUtils.smoothstep(u*facing,5.3,8.3);
const columnOffset=(u,facing)=>-.38+1.05*taper(u,facing);

// The Ferry Terminal view shows a shallow barrel with a high cantilever
// over the rail. Turn both corners in plan and lift the short end over
// the crossing. The shadow and the metal skin use the same section.
function canopy(u,t,facing){
  const s=2*t/Math.PI,narrow=taper(u,facing)*(1-s)*.5;
  const tip=Math.max(0,Math.abs(u)-9)/(halfRoof-9);
  const turn=1-Math.sqrt(Math.max(0,1-s*s));
  const h=4.06+.36*s-.83*s*s-.14*s**4+.74*narrow;
  return [u-Math.sign(u)*tip*1.62*turn,h,facing*(.34+1.96*s+1.90*narrow)];
}

// BrokenSphere, Embarcadero from Steuart Tower 1, shows three bench
// pairs south of the shelter. Fit the row to the granite bands and the
// bend of the track-side edge. Centres and the 1.08 m gaps are estimates.
const outerPitch=8.76;
const benches=[];
for(let i=0;i<3;i++)for(const offset of [-1.48,1.48]){
  const distance=outerPitch*i+offset;
  const u=58.45+distance,v=-6-.09*distance;
  benches.push({x:origin[0]+cs*u-sn*v,z:origin[1]+sn*u+cs*v,yaw:angle-Math.atan(.09)});
}

// Meister's tower view shows three light keys in one row and long
// tails crossing the colour change in the next. The field stones are
// broader, with staggered ends. Sizes estimated from the 29 cm keys.
// Use one bond for the repeating finish and the close-up crossing mesh.
const period=9.74, rowPitch=2.35, rowOffset=.30;
function stoneBand(band,row,block){
  const dark=band%2===0, u=band*16, v=row*8;
  // The inland view shows a single square between long inlays at the
  // cover. In the next row, short keys break up the two long tails.
  const swap=dark===(row%2===0) ? [2,3,4,5,8,11,12,13,14] : [0,1,2,6,9,13,14,15];
  for(let k=0;k<16;k++)block(u+k,v,1,1,dark!==swap.includes(k));
  for(let i=0;i<8;i++){
    // Two stretchers fit between key rows. Start alternate courses
    // with a half stone and keep the joints on the same pitch.
    const ends=i%2 ? [1,2.75,6.25,8] : [1,4.5,8];
    for(let j=1;j<ends.length;j++)
      block(u+i*2,v+ends[j-1],2,ends[j]-ends[j-1],dark);
  }
}

function stoneTile(warm=false){
  const unit=32,width=32*unit,height=16*unit;
  const color=new Uint8ClampedArray(width*height*4),relief=new Uint8Array(width*height);
  let seed=warm ? 196670575 : 2642389;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  function block(col,row,wide,span,dark){
    // The pale slabs have coarse salt-and-pepper inclusions. The
    // darker courses read smoother, with a little blue in the grain.
    const tone=(warm ? (dark?119:164) : (dark?118:192))+(dark?22:24)*(random()-.5);
    const red=warm ? 28 : dark ? -5 : 3;
    const blue=warm ? (dark?-18:-31) : dark ? 6 : -4;
    const tilt=(random()-.5)*10,phase=random()*Math.PI*2;
    const crown=208+random()*18;
    for(let v=0;v<span*unit;v++){
      const start=(row*unit+v)*width+col*unit;
      const wash=Math.sin(phase+.19*v)*3+tilt*(v/(span*unit)-.5);
      for(let u=0;u<wide*unit;u++){
        const i=start+u;
        // Centre the joint on the mesh valley, about 9 mm wide.
        const dx=Math.min(u,wide*unit-1-u),dy=Math.min(v,span*unit-1-v);
        const joint=dx===0||dy===0;
        const bevel=dx===1||dy===1;
        const fleck=random();
        const speck=dark ? (fleck<.035?-25:fleck>.98?18:0) : (fleck<.065?-58:fleck>.97?32:0);
        const grit=(random()+random()-1)*(dark?19:38)+speck;
        // A softer mineral cloud under the sharp grains breaks up the
        // long honed faces without blurring the narrow inlay joints.
        const cloud=Math.sin(.14*u+.07*v+phase)*Math.cos(.11*v-.05*u+phase);
        // Each edge texel covers half mortar and half eased stone.
        const light=joint ? tone*.79+((u===0||v===0)?6:-6) : tone+wash+(u===1||v===1?9:bevel?-5:0);
        const value=light+grit+cloud*(dark?4:7);
        color[i*4]=value+red;
        color[i*4+1]=value;
        color[i*4+2]=value+blue;
        color[i*4+3]=255;
        relief[i]=joint?65:bevel?192:crown+grit*.32;
      }
    }
  }
  for(const band of [0,1])for(const row of [0,1])stoneBand(band,row,block);
  const stone=new THREE.DataTexture(new Uint8Array(color.buffer),width,height);
  const cuts=new THREE.DataTexture(relief,width,height,THREE.RedFormat);
  stone.colorSpace=THREE.SRGBColorSpace;
  for(const map of [stone,cuts]){
    map.wrapS=map.wrapT=THREE.RepeatWrapping;
    map.generateMipmaps=true;
    map.minFilter=THREE.LinearMipmapLinearFilter;
    map.magFilter=THREE.LinearFilter;
    map.anisotropy=8;
    map.needsUpdate=true;
  }
  return {stone,cuts};
}

// The narrow end runs start at the lights. Keep all three
// sections at the original walking grade.
function clip(ring,at,sign,axis=station){
  const result=[];
  for(let i=0;i<ring.length;i++){
    const a=ring[i],b=ring[(i+1)%ring.length];
    const da=(axis(a)-at)*sign,db=(axis(b)-at)*sign;
    if(da>=0)result.push(a);
    if(da*db<0)result.push(a.map((v,j)=>v+(b[j]-v)*da/(da-db)));
  }
  return result;
}

// The public crossing between the two ramps gets real eased edges.
// Replace just this rectangle of the surface, with no overlapping base.
// Keep one continuous support polygon, including the 4 mm joint valleys.
function crossingStones(batch,mat,ring,mask){
  const pitch=period/32, depth=rowPitch/8, half=24*pitch, reach=4*rowPitch;
  const point=(u,v,h)=>[origin[0]+cs*u-sn*v,h,origin[1]+sn*u+cs*v];
  const throat=clip(clip(ring,-half,1),half,-1);
  // Carry the two centre courses towards both lights. End on full
  // bands beside the octagons, leaving the same continuous foot plane.
  const run=72*pitch;
  function seam(a,b){
    batch.quad(mat,point(...a,.046),point(...b,.046),point(...b,.05),point(...a,.05));
  }
  for(const side of [-1,1]){
    const walk=clip(clip(ring,side*half,side),side*run,-side);
    const end=clip(ring,side*run,side);
    if(side===1){
      shelterWalk(batch,clip(ring,half,1),mat,mask,half,pitchChange,0);
      batch.floor(mat,clip(end,-rowPitch-rowOffset,1,across),.05);
    }else batch.floor(mat,end,.05);
    batch.floor(mat,clip(throat,side*reach-rowOffset,side,across),.05);
    seam([side*run,-rowPitch-rowOffset],[side*run,rowPitch-rowOffset]);
    seam([-half,side*reach-rowOffset],[half,side*reach-rowOffset]);
    for(const sign of [-1,1]){
      const v=sign*rowPitch-rowOffset;
      const shelter=side===1 && sign===-1;
      if(!shelter){
        batch.floor(mat,clip(walk,v,sign,across),.05);
        seam([side*half,v],[side*run,v]);
      }
      seam([side*half,shelter?toe:v],[side*half,sign*reach-rowOffset]);
    }
  }
  const {u,v,seat,segments}=cover;
  // Cut only the faces touching the iron seat. Clip the broad tops and
  // the sloped joints against exactly the same polygon as the rim.
  const [x,,z]=point(u,v,0);
  const planes=Array.from({length:segments},(_,i)=>{
    // Visit opposite quadrants early to reject outlying bevels in full.
    const side=Math.floor(i/4)+(i%4)*segments/4;
    const theta=(side+.5)*2*Math.PI/segments, nx=Math.cos(theta),nz=Math.sin(theta);
    return ([a,,b])=>(a-x)*nx+(b-z)*nz;
  });
  const inset=seat*Math.cos(Math.PI/segments);
  function fitted(face){
    for(const distance of planes){
      if(face.every(p=>distance(p)<=inset))continue;
      const outer=clip(face,inset,1,distance);
      for(let j=2;j<outer.length;j++)batch.triangle(mat,outer[0],outer[j-1],outer[j]);
      face=clip(face,inset,-1,distance);
      if(face.length<3)break;
    }
  }
  function stone(col,row,wide,span){
    const a=(col-8)*pitch,b=a+wide*pitch,c=row*depth-rowOffset,d=c+span*depth;
    const corners=(s,h)=>[point(a+s,c+s,h),point(a+s,d-s,h),point(b-s,d-s,h),point(b-s,c+s,h)];
    const top=corners(.009,.05),joint=corners(0,.046);
    const cut=a<u+seat&&b>u-seat&&c<v+seat&&d>v-seat;
    if(cut)fitted(top);
    else batch.quad(mat,...top);
    for(let i=0;i<4;i++){
      const j=(i+1)%4;
      if(cut)fitted([joint[i],joint[j],top[j],top[i]]);
      else batch.quad(mat,joint[i],joint[j],top[j],top[i]);
    }
  }
  for(let row=-4;row<4;row++){
    const bands=row===-1 || row===0 ? 4 : 1;
    for(let band=-bands;band<=bands;band++)stoneBand(band,row,stone);
  }
}

// Use the same joint positions on both sides of the curb, including
// the narrower bands past the lights. SurfaceBatch projects (x,-z).
const pitchChange=3*period;
function pavingSection(ring,side){
  const cut=pitchChange;
  return side ? clip(ring,side*cut,side) : clip(clip(ring,-cut,1),cut,-1);
}
function pavingMaterial(solid,tile,side){
  const span=side===0?period:outerPitch;
  const mat=solid('#ffffff',.91);
  mat.map=tile.stone.clone();
  mat.bumpMap=tile.cuts.clone();
  for(const map of [mat.map,mat.bumpMap]){
    map.matrixAutoUpdate=false;
    map.matrix.set(cs/span,-sn/span,.25+(station([0,0])-side*pitchChange)/span,
      -sn/(2*rowPitch),-cs/(2*rowPitch),(across([0,0])+rowOffset)/(2*rowPitch),0,0,1);
  }
  mat.bumpScale=.0035;
  mat.userData.groundTiling=true;
  return mat;
}

// The six benches follow the narrowing end of the island. Begin on a
// full colour change, so the mesh joints line up with the flat tile.
const benchStart=pitchChange+2.75*outerPitch;
function benchWalk(batch,section,mat,mask){
  const ring=clip(section,benchStart,1);
  const end=benchStart+3*outerPitch;
  const near=-4*rowPitch-rowOffset,far=rowPitch-rowOffset;
  const field=clip(ring,end,-1);
  const red=new THREE.Vector3(1,0,0);
  // Shade the pitched sides of the joint with the same foot and seat
  // projection as the top, keeping the grain continuous through the cut.
  const edge=mat.clone();
  edge.color.multiplyScalar(.61);
  mask.apply(edge,red);
  mask.apply(mat,red);
  // A recessed mortar bed bridges the staggered T joints. Carry it
  // just past the cut lines so rounding world vertices to float32
  // cannot open hairline gaps where a long edge meets several keys.
  const bed=clip(clip(section,benchStart-.02,1),end+.02,-1);
  batch.floor(edge,clip(clip(bed,near-.02,1,across),far+.02,-1,across),.046);
  batch.floor(mat,clip(ring,end,1),.05);
  batch.floor(mat,clip(field,near,-1,across),.05);
  batch.floor(mat,clip(field,far,1,across),.05);

  // Both inland curb segments turn inwards here. Trim tops and bevels
  // against their half planes, including the short stones at the bend.
  const boundaries=[13,14].map(i=>{
    const [x,z]=island[i],[u,v]=island[i+1];
    return ([a,,b])=>(u-x)*(b-z)-(v-z)*(a-x);
  });
  paverField(batch,mat,edge,benchStart,end,near,far,outerPitch,benchStart,boundaries);
}

// Keep the geometry on the same grid as the texture, even where the
// module changes mid-band. Trim before insetting so cut ends get a bevel.
function paverField(batch,mat,edge,start,end,near,far,span,offset,boundaries=[]){
  const point=(u,v,y)=>[origin[0]+cs*u-sn*v,y,origin[1]+sn*u+cs*v];
  function face(material,vertices){
    for(const distance of boundaries){
      if(vertices.every(p=>distance(p)>=0))continue;
      vertices=clip(vertices,0,1,distance);
      if(vertices.length<3)return;
    }
    for(let i=2;i<vertices.length;i++)
      batch.triangle(material,vertices[0],vertices[i-1],vertices[i]);
  }
  const pitch=span/32,depth=rowPitch/8;
  function stone(col,row,width,height){
    const u=offset+col*pitch,v=row*depth-rowOffset;
    const a=Math.max(start,u),b=Math.min(end,u+width*pitch);
    const c=Math.max(near,v),d=Math.min(far,v+height*depth);
    if(b-a<.001 || d-c<.001)return;
    const corners=(s,y)=>[point(a+s,c+s,y),point(a+s,d-s,y),
      point(b-s,d-s,y),point(b-s,c+s,y)];
    const top=corners(.011,.05),joint=corners(0,.046);
    face(mat,top);
    for(let i=0;i<4;i++){
      const j=(i+1)%4;
      face(edge,[joint[i],joint[j],top[j],top[i]]);
    }
  }
  const first=Math.floor((start-offset)/(span/2));
  for(let band=first;band*span/2+offset<end;band++)
    for(let row=Math.floor((near+rowOffset)/rowPitch);row*rowPitch-rowOffset<far;row++)
      stoneBand(band,row,stone);
  // Close the four millimetre drop where the field meets a flat course.
  for(const u of [start,end]){
    if(u===pitchChange)continue; // Two bevelled fields meet here.
    face(edge,[point(u,near,.05),point(u,far,.05),point(u,far,.046),point(u,near,.046)]);
  }
  for(const v of [near,far])
    face(edge,[point(start,v,.05),point(end,v,.05),point(end,v,.046),point(start,v,.046)]);
}

// The passage narrows between the octagon and the platform. End the
// staggered slabs at a half-stretcher joint beside the platform toe.
const platformFace=[platforms[0][0],platforms[0][4]];
const toe=-3*rowPitch-rowOffset-3.5*rowPitch/8;
function shelterWalk(batch,ring,mat,mask,start,end,section){
  const span=section ? outerPitch : period;
  const far=-rowPitch-rowOffset;
  const edge=mat.clone();
  edge.color.multiplyScalar(.54);
  mask.apply(edge,new THREE.Vector3(1,0,0));
  const bed=clip(clip(ring,toe,1,across),far,-1,across);
  batch.floor(edge,bed,.046);
  paverField(batch,mat,edge,start,end,toe,far,span,section*pitchChange-span/4);

  // Leave a single strip for the fitted course. Outside the two ends
  // the original field continues all the way to the track apron.
  const apron=clip(ring,toe,-1,across);
  const [a,b]=platformFace;
  const side=section ? 1 : -1;
  batch.floor(mat,clip(apron,station(section ? b : a),side),.05);
}

// Follow the actual skew of the platform face. Two cut granite blocks
// per platform bay with an open, shaded joint on the recessed bed.
function platformToe(batch,mask,m){
  const [a,b]=platformFace,left=station(a),right=station(b);
  const width=toe-(across(a)+across(b))/2;
  const red=new THREE.Vector3(1,0,0);
  const cap=mask.apply(m.light.clone(),red);
  cap.color.multiplyScalar(.68);
  const edge=mask.apply(m.step.clone(),red);
  const joint=mask.apply(m.joint.clone(),red);
  const point=([u,t,h])=>{
    const v=THREE.MathUtils.lerp(across(a),across(b),(u-left)/(right-left));
    const d=THREE.MathUtils.lerp(v,toe,t/width);
    return [origin[0]+cs*u-sn*d,.047+h,origin[1]+sn*u+cs*d];
  };
  const face=(mat,points)=>batch.quad(mat,...points.map(point));
  face(joint,[[left,0,0],[left,width,0],[right,width,0],[right,0,0]]);
  stoneCourse(face,cap,edge,left,right,0,width,2*Math.round((right-left)/1.2),false);
}

function plazaPavement(batch,ground,solid,mask,benchMask){
  const tile=stoneTile();
  for(const side of [-1,0,1]){
    const mat=pavingMaterial(solid,tile,side);
    const ring=pavingSection(island,side);
    // Switch masks beyond the shelter without changing grade or stone UVs.
    const red=new THREE.Vector3(1,0,0);
    if(side===1){
      ground.register(clip(ring,benchStart,1),.05);
      benchWalk(batch,ring,mat.clone(),benchMask);
    }
    mask.apply(mat,red);
    if(side===0){
      ground.register(ring,.05);
      crossingStones(batch,mat,ring,mask);
    }else if(side===1){
      const approach=clip(ring,benchStart,-1);
      ground.register(approach,.05);
      const end=pitchChange+1.25*outerPitch;
      const field=clip(approach,end,-1);
      batch.floor(mat,clip(approach,end,1),.05);
      batch.floor(mat,clip(field,-rowPitch-rowOffset,1,across),.05);
      shelterWalk(batch,field,mat,mask,pitchChange,end,1);
    }else ground.floor(mat,ring,.05);
  }
}

// Aos.1905's view inland from the plaza shows a round iron cover
// set between the square key rows. Centre and diameter are estimates.
// Cast the repeating grip into a filtered tile, keeping only the
// concentric edges in geometry. No raised collision on the crossing.
const cover={u:.94,v:-1.33,r:.48,seat:.535,segments:64};
function crossingCover(batch,solid,m){
  const {u,v,r,seat,segments}=cover;
  const x=origin[0]+cs*u-sn*v,z=origin[1]+sn*u+cs*v;
  const tile=document.createElement('canvas');
  tile.width=tile.height=512;
  const ctx=tile.getContext('2d');
  ctx.fillStyle='#29262b';ctx.fillRect(0,0,512,512);
  // Recessed cells with two broad ribs. The small rim lever slots
  // interrupt the grip, without adding lettering or raised hardware.
  for(let i=0;i<512;i+=16)for(let j=0;j<512;j+=16){
    ctx.fillStyle='#5d555c';ctx.fillRect(i,j,16,16);
    ctx.fillStyle='#928b89';ctx.fillRect(i,j,16,2);
    ctx.fillStyle='#211d25';ctx.fillRect(i+2,j+3,12,11);
    ctx.fillStyle='#493739';ctx.fillRect(i+3,j+11,10,3);
  }
  for(const j of [192,304]){
    ctx.fillStyle='#302e32';ctx.fillRect(0,j,512,16);
    ctx.fillStyle='#5c5555';ctx.fillRect(0,j,512,10);
    ctx.fillStyle='#857c77';ctx.fillRect(0,j,512,2);
  }
  for(const i of [48,464]){
    ctx.fillStyle='#80746d';ctx.fillRect(i-14,235,28,42);
    ctx.fillStyle='#191a21';ctx.fillRect(i-10,239,20,34);
    ctx.fillStyle='#aea69b';ctx.fillRect(i-8,263,16,8);
  }
  // Recess the outer cells in the shade of the ring. The 46 cm map
  // radius is shared with the UV transform below.
  const radius=.46;
  const shade=ctx.createRadialGradient(256,256,256*(r-.095)/radius,256,256,256*(r-.057)/radius);
  shade.addColorStop(0,'rgba(19,16,20,0)');
  shade.addColorStop(1,'rgba(19,16,20,.64)');
  ctx.fillStyle=shade;ctx.fillRect(0,0,512,512);
  const iron=solid('#ffffff',.85);
  iron.metalness=.28;
  const map=new THREE.CanvasTexture(tile);
  map.colorSpace=THREE.SRGBColorSpace;
  map.anisotropy=8;
  map.matrixAutoUpdate=false;
  const a=Math.cos(angle+.38)/(2*radius),b=Math.sin(angle+.38)/(2*radius);
  map.matrix.set(a,-b,.5-a*x-b*z,-b,-a,.5+b*x-a*z,0,0,1);
  iron.map=map;
  iron.bumpMap=map;
  iron.bumpScale=.0018;
  iron.userData.groundTiling=true;
  // A narrow worn crown flanks the recessed seat. Keep both the crown
  // and the iron face at walking grade and close the cut granite edges.
  const worn=solid('#a7a5a2',.53);
  const cast=solid('#413d40',.76);
  const edge=[
    [seat,.046],[seat,.05,m.joint],[seat-.008,.046,m.step],
    [r+.029,.046,m.joint],[r+.022,.05,cast],[r+.014,.05,worn],
    [r+.01,.048,cast],[r-.023,.048,cast],[r-.028,.046,m.joint],
    [r-.035,.046,m.joint],[r-.041,.05,worn],[r-.049,.05,worn],
    [r-.057,.05,cast],
  ];
  const ring=i=>{
    const theta=2*Math.PI*i/segments;
    return edge.map(([radius,h])=>[x+radius*Math.cos(theta),h,z+radius*Math.sin(theta)]);
  };
  let prev=ring(0);
  for(let i=1;i<=segments;i++){
    const next=ring(i);
    for(let j=1;j<edge.length;j++){
      const finish=i%8===0 && edge[j][2]===cast ? m.joint : edge[j][2];
      batch.quad(finish,prev[j-1],prev[j],next[j],next[j-1]);
    }
    batch.triangle(iron,prev.at(-1),next.at(-1),[x,.05,z]);
    prev=next;
  }
}

// One local mask for both tower landings and station roofs. Red shades
// the walk, green shades the platforms and blue shades the stepped stone.
// Each height receives contact only from the courses above it.
function pavingShade(){
  const canvas=document.createElement('canvas'),scale=18;
  const length=112;
  canvas.width=length*scale;canvas.height=40*scale;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#000';ctx.fillRect(0,0,canvas.width,canvas.height);
  const path=ring=>{
    ctx.beginPath();
    for(const p of ring)ctx.lineTo((station(p)+56)*scale,(17-across(p))*scale);
    ctx.closePath();
  };
  ctx.lineJoin='round';
  for(const ring of [...towers,...platforms]){
    path(ring);
    for(const [width,red] of [[1.06,14],[.68,32],[.42,59],[.27,97],[.17,137],[.11,196],[.065,245]]){
      ctx.strokeStyle=`rgb(${red},0,0)`;ctx.lineWidth=width*scale;ctx.stroke();
    }
  }
  // Darken the cut ends of the surrounding granite up to the iron seat.
  const cx=(cover.u+56)*scale,cy=(17-cover.v)*scale;
  const seat=ctx.createRadialGradient(cx,cy,(cover.seat-.018)*scale,cx,cy,(cover.seat+.095)*scale);
  seat.addColorStop(0,'#c00000');seat.addColorStop(.38,'#3a0000');seat.addColorStop(1,'#000');
  ctx.fillStyle=seat;
  ctx.fillRect(cx-scale,cy-scale,2*scale,2*scale);
  // Cast the first riser and the platform lip onto the flat walk,
  // using the same local sun direction as the bench feet. Keep this
  // in the red channel so the treads don't shadow themselves.
  ctx.globalCompositeOperation='lighten';
  const cast=(ring,h,tone='#ab0000')=>{
    const du=-.52*h,dv=-.66*h;
    path(ring.map(([x,z])=>[x+cs*du-sn*dv,z+sn*du+cs*dv]));
    ctx.fillStyle=tone;ctx.fill();
  };
  for(const ring of towers)cast(ring,.155);
  for(const ring of platforms){
    cast(ring,.10);
    // The track apron shares its mask channel with the platform.
    // Clip the contact shadow to the lower side of the stone lip.
    ctx.save();
    path(ring);
    ctx.rect(0,0,canvas.width,canvas.height);
    ctx.clip('evenodd');
    path(ring);
    for(const [width,green] of [[.46,29],[.29,61],[.17,113],[.09,186]]){
      ctx.strokeStyle=`rgb(0,${green},0)`;ctx.lineWidth=width*scale;ctx.stroke();
    }
    ctx.restore();
  }
  // A narrow contact line behind the new stone course. Fade it
  // across the tops, leaving the edge facing the public walk lit.
  const [a,b]=platformFace;
  const left=station(a),right=station(b);
  path([a,b,...[right,left].map(u=>[origin[0]+cs*u-sn*toe,origin[1]+sn*u+cs*toe])]);
  const fade=ctx.createLinearGradient(0,(17-across(a))*scale,0,(17-toe)*scale);
  fade.addColorStop(0,'#fa0000');
  fade.addColorStop(.42,'#600000');
  fade.addColorStop(1,'#000');
  ctx.fillStyle=fade;ctx.fill();
  // Keep the toe of the crossing bright. The two upright curb faces
  // cast a narrow contact band on the apron only, fading at the mask ends.
  ctx.save();
  path(island);ctx.rect(0,0,canvas.width,canvas.height);ctx.clip('evenodd');
  const [north,south]=trackLanding.sides;
  ctx.beginPath();
  for(const edge of [[island[0],north],[south,island[2]],[island[4],island[5],island[6],island[7]]]){
    ctx.moveTo((station(edge[0])+56)*scale,(17-across(edge[0]))*scale);
    for(const p of edge.slice(1))ctx.lineTo((station(p)+56)*scale,(17-across(p))*scale);
  }
  for(const [width,value] of [[.46,22],[.26,56],[.17,117],[.09,196]]){
    const fade=ctx.createLinearGradient(0,0,canvas.width,0);
    for(const t of [0,.06,.94,1])fade.addColorStop(t,t===0||t===1?'#000':`rgb(0,${value},0)`);
    ctx.strokeStyle=fade;ctx.lineWidth=width*scale;ctx.stroke();
  }
  ctx.restore();
  // Contact fades as the exposed sides taper down to the street.
  // Green shades the track apron and stones, red the adjoining walk.
  for(const {left,run,sides} of [marketLanding,trackLanding]){
    for(const [x,z] of sides){
      const sign=x===left?-1:1;
      for(const [spread,value] of [[.22,28],[.13,66],[.07,128],[.035,193]]){
        path([[x-sign*.025,z],[x+sign*spread,z],[x,z+run]]);
        ctx.fillStyle=`rgb(${value},${value},0)`;ctx.fill();
      }
    }
  }
  // Contact along the three inner risers and the plinth on the compass.
  for(const ring of towers){
    const [x,z]=center(ring);
    for(const r of [.953,.906,.859,.266]){
      const rim=scaled(ring,x,z,r);
      // Project each lip only onto the stone below it. Clipping the
      // inside also keeps the bevel at the front of the upper slab lit.
      ctx.save();
      path(rim);
      ctx.rect(0,0,canvas.width,canvas.height);
      ctx.clip('evenodd');
      const height=r===.266 ? .50 : .155;
      cast(rim,height,'#00008a');
      path(rim);
      const spread=r===.266?2.8:1;
      for(const [width,blue] of [[.34,25],[.23,57],[.15,99],[.09,155],[.05,211]]){
        ctx.lineWidth=width*scale*spread;
        ctx.strokeStyle=`rgb(0,0,${blue})`;
        ctx.stroke();
      }
      ctx.restore();
    }
    // Project the granite shaft, pin and square cap towards the tracks.
    const u=station([x,z]),v=across([x,z]);
    ctx.save();
    ctx.translate((u+56)*scale,(17-v)*scale);
    ctx.scale(scale,scale);
    ctx.strokeStyle=ctx.fillStyle='#a900a9';
    ctx.lineWidth=2.25;
    ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(-3.4,4.3);ctx.stroke();
    ctx.lineWidth=.76;
    ctx.beginPath();ctx.moveTo(-3.4,4.3);ctx.lineTo(-8.6,10.9);ctx.stroke();
    ctx.fillRect(-8.6-1.82,10.9-1.82,3.64,3.64);
    ctx.restore();
  }
  for(const {centre,facing} of shelters){
    ctx.save();
    ctx.translate((station(centre)+56)*scale,(17-across(centre))*scale);
    ctx.scale(scale,scale);
    ctx.fillStyle='#999900';
    ctx.beginPath();
    const project=(x,t)=>{
      const [u,y,d]=canopy(x,t,facing),h=y-.15;
      ctx.lineTo(u-.52*h,.66*h-d);
    };
    for(const end of [-1,1]){
      for(let i=0;i<=slices;i++)project(end*halfRoof,end*(i/slices-.5)*Math.PI);
      for(const u of bays)project(-end*u,end*Math.PI/2);
    }
    ctx.closePath();ctx.fill();
    for(const u of posts){
      ctx.save();
      ctx.translate(0,-facing*columnOffset(u,facing));
      ctx.beginPath();ctx.moveTo(u,0);ctx.lineTo(u-1.8,2.3);
      ctx.lineWidth=.25;ctx.strokeStyle='#999900';ctx.stroke();
      const contact=ctx.createRadialGradient(u,0,.17,u,0,.55);
      contact.addColorStop(0,'#ffff00');contact.addColorStop(1,'#000');
      ctx.fillStyle=contact;ctx.fillRect(u-.55,-.55,1.1,1.1);
      ctx.restore();
    }
    ctx.restore();
  }
  return new GroundSunMask(new THREE.CanvasTexture(canvas),{
    origin:[origin[0]-56*cs+23*sn,origin[1]-56*sn-23*cs],
    axisU:[cs,sn],axisV:[-sn,cs],size:[length,40],
    throwPerMetre:[0,0],referenceHeight:.05,shade:[.25,.28,.35],
  });
}

// Work in metres in the bed plane. Each stone rises 3 mm from the
// registered bed with four mitred bevels and an 8 mm open joint.
function stoneCourse(face,cap,edge,left,right,near,far,count,stagger){
  const pitch=(right-left)/count,offset=stagger ? .5 : 0;
  const blocks=stagger ? count+1 : count;
  for(let i=0;i<blocks;i++){
    const l=Math.max(left,left+(i-offset)*pitch);
    const r=Math.min(right,left+(i+1-offset)*pitch);
    const corners=(s,h)=>[[l+s,near+s,h],[l+s,far-s,h],[r-s,far-s,h],[r-s,near+s,h]];
    const bed=corners(.004,0),top=corners(.013,.003);
    face(cap,top);
    for(let k=0;k<4;k++){
      const j=(k+1)%4;
      face(edge,[bed[k],bed[j],top[j],top[k]]);
    }
  }
}

// The PoSF view shows a light border around darker granite. Carry the
// same estimated half bond through every bearing change. Split faces
// there so even a stone straddling the bend follows the registered slope.
function landingCourses(batch,ground,m,{left,right,run,drop,sections,sides}){
  const depth=Math.abs(run),axis=p=>p[0];
  for(const {a,b,rim} of sections){
    const grade=(x,z)=>.05-drop*(z-rim(x))/run;
    ground.floor(m.joint,[[a,rim(a)],[b,rim(b)],[b,rim(b)+run],[a,rim(a)+run]],grade);
  }
  // Close the exposed wedge between the sloping bed and road.
  for(const [x,z] of sides){
    batch.triangle(m.base,[x,.05,z],[x,.05-drop,z],[x,.05-drop,z+run]);
  }
  function face(mat,points){
    for(const {a,b,rim} of sections){
      if(points.every(([x])=>x<=a)||points.every(([x])=>x>=b))continue;
      const piece=points.every(([x])=>x>=a&&x<=b) ? points : clip(clip(points,a,1,axis),b,-1,axis);
      const vertices=piece.map(([x,d,h])=>[x,.05-drop*d/depth+h,rim(x)+Math.sign(run)*d]);
      for(let i=2;i<vertices.length;i++)batch.triangle(mat,vertices[0],vertices[i-1],vertices[i]);
    }
  }
  const bays=Math.round((right-left)/1.2);
  for(let row=0;row<5;row++){
    const border=row===0||row===4;
    stoneCourse(face,border?m.light:m.field,m.edge,left,right,row*depth/5,(row+1)*depth/5,
      border?bays:2*bays,row%2===1);
  }
}

// Dress the exposed island edges with flush cut stones. Skip the two
// platform returns and leave the four existing ramp mouths uninterrupted.
function curbCourses(batch,wall,m){
  const ramps=[[trackLanding.left,trackLanding.right,-195,-190],
    [marketLanding.left,marketLanding.right,-167,-164],[-321,-313,-180,-173]];
  // Intersect adjacent offsets so the two cap stones share a mitre.
  // Each end of a ramp is instead cut square to its own course.
  const edges=island.map((a,i)=>wall(a,island[(i+1)%island.length]));
  const mitres=edges.map((f,i)=>{
    // The platform side doesn't have an adjoining curb cap.
    if(i===2 || i===6)return 0;
    const prev=edges[(i+edges.length-1)%edges.length];
    return (prev.tx*f.tz-prev.tz*f.tx)/(1+prev.tx*f.tx+prev.tz*f.tz);
  });
  for(const [i,f] of edges.entries()){
    const a=island[i],b=island[(i+1)%island.length];
    const stops=[0,f.length];
    for(const [left,right] of ramps){
      for(const x of [left,right]){
        if((a[0]-x)*(b[0]-x)<0)stops.push((x-a[0])/f.tx);
      }
    }
    stops.sort((p,q)=>p-q);
    for(let j=1;j<stops.length;j++){
      const u=stops[j-1],v=stops[j];
      const [x,,z]=f.point((u+v)/2,0,0);
      if(ramps.some(([l,r,lo,hi])=>x>=l && x<=r && z>=lo && z<=hi))continue;
      if(i===2 || i===3)continue;
      f.panel(m.joint,u,v,-.17,.05,.003);
      const start=u===0 ? mitres[i] : 0;
      const end=v===f.length ? -mitres[(i+1)%edges.length] : 0;
      const point=(t,d,h)=>f.point(u+(v-u)*t+d*(start+(end-start)*t),h,d);
      const strip=(mat,l,r,d,h,e,y)=>batch.quad(mat,point(l,d,h),point(l,e,y),point(r,e,y),point(r,d,h));
      // Narrow dark setting course behind the eased granite edge.
      // Keep all relief within 5 mm of the original walk.
      strip(m.step,0,1,.286,.053,.35,.051);
      const count=Math.max(1,Math.round((v-u)/1.2));
      const half=.006/(v-u);
      for(let k=0;k<count;k++){
        const l=k/count+half,r=(k+1)/count-half;
        f.panel(m.base,u+(v-u)*l,u+(v-u)*r,-.17,.05);
        strip(m.rimStone,l,r,0,.05,.018,.055);
        strip(m.light,l,r,.018,.055,.272,.055);
        strip(m.rimStone,l,r,.272,.055,.286,.053);
        // Cut the bed into the same modules as the vertical curb face.
        strip(m.joint,l-half,l,.01,.052,.286,.052);
        strip(m.joint,r,r+half,.01,.052,.286,.052);
      }
    }
  }
}

function scaled(ring,x,z,r) {
  return ring.map(([a,b])=>[x+r*(a-x),z+r*(b-z)]);
}

function tier(batch,material,lower,upper,y0,y1) {
  for(let i=0;i<lower.length;i++) {
    const j=(i+1)%lower.length;
    const point=([x,z],y)=>[x,y,z];
    batch.quad(material,point(lower[i],y0),point(lower[j],y0),point(upper[j],y1),point(upper[i],y1));
  }
  batch.floor(material,upper,y1);
}

// A cut stone on the octagonal landings. Intersect the inset edges so
// even the pointed ends of the compass have a constant-width bevel.
// Adjacent sides meet at the bottom of the joint, 3 mm below foot grade.
function towerStone(batch,material,edge,outline,y,nosing){
  const n=outline.length;
  const corners=outline.map(([x,z])=>new THREE.Vector2(x,z));
  if(THREE.ShapeUtils.area(corners)<0)corners.reverse();
  const normals=corners.map((p,i)=>{
    const v=corners[(i+1)%n].clone().sub(p).normalize();
    return new THREE.Vector2(-v.y,v.x);
  });
  const top=corners.map((p,i)=>{
    const a=normals[(i+n-1)%n],b=normals[i];
    const inset=.009/(1+a.dot(b));
    // The leading edge of each tread is honed wider. Slide its two
    // corners along the end joints so the outer mitres still meet.
    const v=p.clone().addScaledVector(a,inset).addScaledVector(b,inset);
    if(nosing && i<2){
      const along=i===0 ? a : b;
      const dir=new THREE.Vector2(along.y,-along.x);
      v.addScaledVector(dir,.029/dir.dot(normals[0]));
    }
    return [v.x,y,v.y];
  });
  const bed=corners.map(p=>[p.x,y-.003,p.y]);
  for(let i=0;i<n;i++){
    const j=(i+1)%n;
    batch.quad(i===0 && nosing ? nosing : edge,bed[i],bed[j],top[j],top[i]);
  }
  for(let i=2;i<n;i++)batch.triangle(material,top[0],top[i-1],top[i]);
}

const between=(a,b,t)=>[a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])];

// The Steuart Tower aerial gives the eight rays. Estimate the cuts
// from the walking view, with smaller stones against the central plinth.
function compass(batch,ring,x,z,m,y){
  const inner=scaled(ring,x,z,.40),outer=scaled(ring,x,z,.77);
  const foot=scaled(ring,x,z,.266);
  for(let i=0;i<8;i++){
    const j=(i+1)%8;
    const tip=between(outer[i],outer[j],.5);
    const root=between(inner[i],inner[j],.5);
    for(const k of [i,j]){
      towerStone(batch,m.step,m.edge,[foot[k],inner[k],root,between(foot[i],foot[j],.5)],y);
      // Carry the joints across the rays and pale wedges at the same
      // radial stations. No painted lines or overlapping inlay faces.
      const ray=k===i ? m.inlay : m.step;
      for(const [a,b,mat] of [[inner[k],root,ray],[inner[k],outer[k],m.light]]){
        const p=between(a,tip,.5),q=between(b,tip,.5);
        towerStone(batch,mat,m.edge,[a,b,q,p],y);
        towerStone(batch,mat,m.edge,[p,q,tip],y);
      }
    }
  }
}

// Face the four sides along the plaza axes. The photographs show a cruciform
// support under an open-topped, louvred reflector, with a continuous centre pin.
function beacon(batch,wall,x,z,m) {
  turned(batch,m.metal,x,z,[[6.28,1.10],[6.40,1.10],[6.52,1.01],[6.58,.88],
    [6.62,.88],[6.69,.70],[6.79,.67],[6.83,.60],[6.90,.58]],24);
  turned(batch,m.flute,x,z,[[6.84,.51],[10.04,.51]],24);
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6;
    turned(batch,m.metal,x+.50*Math.cos(a),z+.50*Math.sin(a),[[6.84,.089],[10.05,.089]],8);
  }
  turned(batch,m.metal,x,z,[[9.98,.59],[10.04,.66],[10.13,.66],[10.25,.53],
    [10.65,.51],[10.68,.55],[10.79,.55],[10.81,.48]],24);
  turned(batch,m.flute,x,z,[[10.75,.22],[13.66,.22],[13.71,.46],[13.78,.46]],16);
  const corner=(i,r)=>{
    const a=.174+Math.PI/4+i*Math.PI/2;
    return [x+r*Math.SQRT2*Math.cos(a),z+r*Math.SQRT2*Math.sin(a)];
  };
  const square=r=>[0,1,2,3].map(i=>corner(i,r));
  batch.floor(m.flute,square(1.09),13.77);
  tier(batch,m.flute,square(1.09),square(1.09),13.77,13.95);
  tier(batch,m.metal,square(1.13),square(1.13),13.95,14.02);
  batch.floor(m.rim,square(1.82),16.04);
  tier(batch,m.rim,square(1.82),square(1.82),16.04,16.14);
  batch.floor(m.joint,square(1.73),16.15);
  for(let i=0;i<4;i++) {
    const a=.174+i*Math.PI/2, dx=Math.cos(a), dz=Math.sin(a);
    const side=wall([x,z],[x+dx,z+dz]);
    // Thin radial webs widen into the collar and leave daylight at the head.
    const web=(u,v)=>[[u,-.058],[v,-.058],[v,.058],[u,.058]].map(([s,d])=>{
      const [px,,pz]=side.point(s,0,d);return [px,pz];
    });
    tier(batch,m.metal,web(.13,.46),web(.13,.76),10.76,12.46);
    tier(batch,m.metal,web(.48,.76),web(.74,1.04),12.46,13.78);
    side.box(m.rim,.20,.25,10.79,13.73,-.046,.046);

    // Coordinates on the pitched skin, measured from the centre of each face.
    const face=(u,t,offset=0)=>side.point(1.01+.77*t+offset,14.02+2.02*t,u*(1.01+.77*t));
    const panel=(material,l,r,b,h,d=0)=>batch.quad(material,
      face(l,b,d),face(l,h,d),face(r,h,d),face(r,b,d));
    panel(m.metal,-1,1,0,1);
    panel(m.flute,-.018,.018,0,1,.022);
    panel(m.flute,-1,1,.787,.802,.018);
    for(const sign of [-1,1]) {
      panel(m.flute,sign*.976,sign,0,1,.012);
      for(let j=0;j<3;j++) {
        const t=.087+j*.061;
        panel(m.joint,sign*.103,sign*.77,t,t+.036,.022);
        panel(m.rim,sign*.103,sign*.77,t+.036,t+.047,.029);
      }
    }
  }
  turned(batch,m.rim,x,z,[[16.13,.113],[16.70,.094],[16.83,.052],[20,.024],[20,0]],12);
}

function lightTower(batch,ground,wall,ring,m) {
  const [x,z]=center(ring);
  // Both stair rims need inward-facing tread joints. The source outlines
  // wind in opposite directions, so normalise only the stair copy.
  const stairs=ring.slice();
  if(THREE.ShapeUtils.area(stairs.map(p=>new THREE.Vector2(...p)))<0)stairs.reverse();
  // Keep one uninterrupted support polygon at each original height.
  // Only the exposed band is drawn. Each joint turns from the vertical
  // face across the tread, even on the shorter diagonal sides.
  for(let i=0;i<4;i++){
    const face=scaled(stairs,x,z,1-i*.047),y=.05+i*.155;
    const back=scaled(stairs,x,z,i===3 ? .77 : 1-(i+1)*.047);
    const height=y+.155;
    ground.register(face,height);
    for(let j=0;j<face.length;j++){
      const next=(j+1)%face.length;
      const w=wall(face[j],face[next]);
      // Four blocks per face keep the middle seam aligned
      // with each compass point from the pavement to the upper ring.
      const count=4;
      w.panel(m.joint,0,w.length,y-.003,height-.003,.005);
      for(let k=0;k<count;k++){
        const left=k/count,right=(k+1)/count;
        const a=between(face[j],face[next],left),b=between(face[j],face[next],right);
        const c=between(back[j],back[next],right),d=between(back[j],back[next],left);
        const lo=left*w.length+.005,hi=right*w.length-.005;
        w.panel(m.base,lo,hi,y+.014,y+.126);
        w.panel(m.rimStone,lo,hi,y+.133,height-.003);
        towerStone(batch,m.step,m.edge,[a,b,c,d],height,m.rimStone);
      }
    }
  }
  compass(batch,stairs,x,z,m,.67);
  const outline=r=>scaled(ring,x,z,r);
  tier(batch,m.base,outline(.266),outline(.266),.667,1.17);
  tier(batch,m.rimStone,outline(.266),outline(.256),1.17,1.22);
  tier(batch,m.base,outline(.204),outline(.204),1.22,1.59);
  tier(batch,m.rimStone,outline(.204),outline(.181),1.59,1.67);
  const shaft=outline(.172);
  if (THREE.ShapeUtils.area(shaft.map(([u,v])=>new THREE.Vector2(u,v)))>0) shaft.reverse();
  // Six courses of ribbed grey granite with recessed dark joints.
  tier(batch,m.joint,shaft,shaft,1.67,6.32);
  for(let i=0;i<shaft.length;i++) {
    const w=wall(shaft[i],shaft[(i+1)%shaft.length]);
    for(let j=0;j<6;j++) {
      const y=1.67+j*.775;
      w.box(m.stone,.008,w.length-.008,y+.008,y+.767,-.012,.026);
    }
    for(let j=1;j<5;j++){
      const u=w.length*j/5;
      w.panel(m.base,u-.009,u+.009,1.68,6.31,.031);
    }
  }
  beacon(batch,wall,x,z,m);
}

// The two mapped platforms taper and wind in opposite directions.
// Preserve the short return at ring[3]. Lead one course joint to that
// corner and taper the other rows between the two measured end widths.
function platformCourses(batch,wall,ring,m){
  const length=(wall(ring[1],ring[2]).length+wall(ring[0],ring[4]).length)/2;
  const start=wall(ring[1],ring[0]),first=wall(ring[2],ring[3]),last=wall(ring[3],ring[4]);
  const width=first.length+last.length;
  function point([u,v,h]){
    const a=start.point(start.length*v/width,.15+h,0);
    const b=v<=first.length ? first.point(v,.15+h,0) : last.point(v-first.length,.15+h,0);
    return a.map((x,i)=>x+(b[i]-x)*u/length);
  }
  const face=(mat,points)=>batch.quad(mat,...points.map(point));
  const bays=Math.round(length/1.2);
  const rows=[0,.24];
  for(const stop of [first.length,width-.24]){
    const from=rows.at(-1),n=Math.max(1,Math.round((stop-from)/.58));
    for(let i=1;i<=n;i++)rows.push(from+(stop-from)*i/n);
  }
  rows.push(width);
  for(let i=0;i<rows.length-1;i++){
    const border=i===0||i===rows.length-2;
    stoneCourse(face,border?m.rim:m.field,m.edge,0,length,rows[i],rows[i+1],bays,i%2===1);
  }
}

// Roll the fascia around the entire perimeter. Each bay shares the
// same curved section at the seam, including the narrow crossing end.
function shelter(batch,w,m,facing){
  const point=(u,t,h)=>{
    const [x,y,d]=canopy(u,t,facing);
    return w.point(x,y+h,d);
  };
  const arc=i=>(i/slices-.5)*Math.PI;
  function rim(a,b){
    const layers=[[-.055,0,m.flute],[0,.105,m.metal],[.105,.14,m.rim]];
    for(const [low,high,mat] of layers){
      batch.quad(mat,point(...a,low),point(...b,low),point(...b,high),point(...a,high));
    }
  }
  const seams=bays.slice(1,-1);
  for(let j=0;j<slices;j++){
    const a=arc(j),b=arc(j+1);
    for(let i=1;i<bays.length;i++){
      const l=bays[i-1],r=bays[i],c=(l+r)/2;
      // Sample the crown at each rib as the end bay narrows.
      for(const [x,y] of [[l,c],[c,r]]){
        batch.quad(i%2?m.copper:m.bronze,point(x,a,.14),point(y,a,.14),point(y,b,.14),point(x,b,.14));
        batch.quad(m.soffit,point(x,b,0),point(y,b,0),point(y,a,0),point(x,a,0));
        if(!j)rim([x,a],[y,a]);
        if(j===slices-1)rim([x,b],[y,b]);
      }
    }
    for(const u of [-halfRoof,halfRoof])rim([u,a],[u,b]);
    for(const u of seams){
      // Fold the standing seam into both panels.
      for(const side of [-1,1]){
        const edge=u+side*.027;
        batch.quad(m.flute,point(edge,a,.13),point(u,a,.168),point(u,b,.168),point(edge,b,.13));
      }
    }
  }

  // Deep, paired webs carry the shell on a circular pivot at each
  // existing column. Follow the asymmetric sweep above the last post.
  for(const u of posts){
    const d=facing*columnOffset(u,facing);
    const [x,,z]=w.point(u,0,d),head=3.09+.53*taper(u,facing);
    turned(batch,m.flute,x,z,[[.15,.181],[.44,.181],[.49,.145]],12);
    turned(batch,m.metal,x,z,[[.49,.145],[head-.48,.132],[head-.31,.18],[head,.18]],16);
    const pivot=(i,offset,r)=>{
      const angle=i*Math.PI/10;
      return w.point(u+offset,head+r*Math.sin(angle),d+r*Math.cos(angle));
    };
    for(let j=0;j<20;j++){
      batch.quad(m.flute,pivot(j,-.205,.267),pivot(j,.205,.267),pivot(j+1,.205,.267),pivot(j+1,-.205,.267));
      for(const side of [-1,1]){
        const face=side*.205;
        batch.quad(m.metal,pivot(j,face,.267),pivot(j+1,face,.267),pivot(j+1,face,.13),pivot(j,face,.13));
        batch.triangle(m.bronze,pivot(j,face,.13),pivot(j+1,face,.13),w.point(u+face,head,d));
      }
    }
    const depth=t=>{
      const [,h,v]=canopy(u,t,facing);
      const weight=Math.max(0,1-Math.abs(v-d)/(facing*(v-d)>0?2.65:1.24));
      return -.07-(h-head-.10)*weight*weight;
    };
    for(let j=0;j<slices;j++){
      const a=arc(j),b=arc(j+1),low=depth(a),high=depth(b);
      const l=u-.115,r=u+.115;
      if(!j)batch.quad(m.metal,point(l,a,low),point(r,a,low),point(r,a,0),point(l,a,0));
      if(j===slices-1)batch.quad(m.metal,point(l,b,high),point(r,b,high),point(r,b,0),point(l,b,0));
      batch.quad(m.flute,point(l,a,low),point(r,a,low),point(r,b,high),point(l,b,high));
      for(const x of [l,r])batch.quad(m.metal,point(x,a,.025),point(x,b,.025),point(x,b,high),point(x,a,low));
    }
  }
}

// Continue the granite band spacing through the warm concrete track
// panels in the Steuart Tower aerial. Match the toe of the stone ramp.
export const plazaLimits=[island[0][0],island[9][0]];

// A flush setting course at the foot of the curb turns around the
// platform and both ramp cheeks. Width and roughly 60 cm bond estimated.
// Intersect adjoining offsets so the fan of stones closes at each corner.
function apronCourse(batch,wall,edge,m){
  const spans=edge.slice(1).map((b,i)=>wall(edge[i],b));
  const mitre=(a,b)=>(a.tx*b.tz-a.tz*b.tx)/(1+a.tx*b.tx+a.tz*b.tz);
  for(const [i,f] of spans.entries()){
    // At both ends cut the stones on the same x plane as the track bed.
    const start=i ? -mitre(spans[i-1],f) : -f.tz/f.tx;
    const end=i+1<spans.length ? mitre(f,spans[i+1]) : -f.tz/f.tx;
    const point=([u,d,h])=>f.point(u+d*(start+(end-start)*u/f.length),-.073+h,-d);
    const face=(mat,points)=>batch.quad(mat,...points.map(point).reverse());
    stoneCourse(face,m.rim,m.edge,0,f.length,0,.29,Math.max(1,Math.round(f.length/.61)),false);
  }
}

function trackApron(batch,ground,wall,solid,shade,roadEdge,m){
  const {left,right,sections,run}=trackLanding;
  const curb=[island[0],[left,sections[0].rim(left)],[left,sections[0].rim(left)+run]];
  for(const {b,rim} of sections)curb.push([b,rim(b)+run]);
  curb.push([right,sections.at(-1).rim(right)],island[2]);
  // Follow the exposed lip of the boarding island, leaving the original
  // support polygon intact underneath the platform and the eased joints.
  apronCourse(batch,wall,[...curb,...platforms[0].slice(2),...island.slice(5,10)],m);
  const ring=[...curb,...island.slice(3,10),...roadEdge],tile=stoneTile(true);
  ground.register(ring,-.073);
  for(const side of [-1,0,1]){
    const area=pavingSection(ring,side);
    const mat=pavingMaterial(solid,tile,side);
    batch.floor(shade.apply(mat,new THREE.Vector3(0,1,0)),area,-.073);
  }
}

export function buildHarryBridgesPlaza(batch,ground,wall,solid,parent,roadEdge) {
  const grain=new THREE.TextureLoader().load(new URL('./textures/bocce-terrace-stone.webp',import.meta.url).href);
  grain.wrapS=grain.wrapT=THREE.RepeatWrapping;
  grain.colorSpace=THREE.SRGBColorSpace;
  grain.repeat.setScalar(1.45);
  grain.anisotropy=4;
  function granite(tint,vertical=false) {
    const mat=solid(tint);
    mat.map=grain;
    if(vertical) {
      mat.userData.wallTiling=true;
      mat.userData.wallBasis=[1.19,.76];
    } else mat.userData.groundTiling=true;
    // The shared aggregate sample is mid-grey in sRGB. Compensate in linear space.
    mat.color.multiplyScalar(4);
    return mat;
  }
  const m={
    step:granite('#77746f'),light:granite('#c7c3ba'),inlay:granite('#494846'),
    base:granite('#686562',true),stone:granite('#ada9a2',true),rimStone:solid('#89867d'),
    joint:solid('#373837'),metal:solid('#b2b0a5',.40),flute:solid('#777974',.46),
    bronze:solid('#c8b197',.43),copper:solid('#655455',.54),soffit:solid('#e0cfb0'),rim:solid('#d7d7cd',.36),
  };
  const metal=new THREE.TextureLoader().load(new URL('./textures/bay-stop-aluminium.webp',import.meta.url).href);
  metal.colorSpace=THREE.SRGBColorSpace;
  metal.wrapS=metal.wrapT=THREE.RepeatWrapping;
  metal.repeat.setScalar(.27);metal.anisotropy=4;
  for(const mat of [m.copper,m.bronze]){
    mat.map=metal;mat.userData.groundTiling=true;mat.color.multiplyScalar(1.33);
  }
  m.stone.emissive.set('#7e7c75');m.stone.emissiveIntensity=.42;
  m.flute.emissive.set('#555c57');m.flute.emissiveIntensity=.35;
  m.metal.emissive.set('#605e54');m.metal.emissiveIntensity=.30;
  // Long folded soffit sheets, aligned to the shelter axes. Filter the
  // grooves into a continuous warm underside from across the tracks.
  const sheet=document.createElement('canvas');
  sheet.width=1;sheet.height=64;
  const ctx=sheet.getContext('2d'),fold=ctx.createLinearGradient(0,0,0,64);
  for(const [t,color] of [[0,'#786c65'],[.14,'#998c80'],[.24,'#fffdf0'],[.46,'#e8e5de'],[.96,'#dfdcd2'],[1,'#867b74']])
    fold.addColorStop(t,color);
  ctx.fillStyle=fold;ctx.fillRect(0,0,1,64);
  const map=new THREE.CanvasTexture(sheet);
  map.wrapT=THREE.RepeatWrapping;map.anisotropy=8;map.colorSpace=THREE.SRGBColorSpace;
  map.matrixAutoUpdate=false;
  map.matrix.set(0,0,.5,-sn/.088,-cs/.088,0,0,0,1);
  m.soffit.map=map;m.soffit.userData.groundTiling=true;
  m.soffit.emissive.set('#655543');m.soffit.emissiveIntensity=.42;
  const shade=pavingShade();
  const benchShade=buildPlazaBenches(batch,parent,solid,benches,angle);
  plazaPavement(batch,ground,solid,shade,benchShade);
  platformToe(batch,shade,m);
  crossingCover(batch,solid,m);
  curbCourses(batch,wall,m);
  const green=new THREE.Vector3(0,1,0);
  const paving={
    field:shade.apply(m.step.clone(),green),light:shade.apply(m.light.clone(),green),
    rim:shade.apply(granite('#a9a69c'),green),edge:shade.apply(granite('#605e59'),green),
    joint:shade.apply(m.joint.clone(),green),base:m.base,
  };
  trackApron(batch,ground,wall,solid,shade,roadEdge,paving);
  for(const ramp of [marketLanding,trackLanding])landingCourses(batch,ground,paving,ramp);
  const blue=new THREE.Vector3(0,0,1);
  const landing={...m,edge:shade.apply(granite('#575552'),blue)};
  for(const key of ['step','light','inlay','rimStone']){
    landing[key]=shade.apply(m[key].clone(),blue);
  }
  landing.rimStone.color.set('#aaa69d');
  for(const ring of towers) lightTower(batch,ground,wall,ring,landing);
  for(const ring of platforms) {
    ground.floor(paving.joint,ring,.15);
    platformCourses(batch,wall,ring,paving);
    for(let i=0;i<ring.length;i++){
      const f=wall(ring[i],ring[(i+1)%ring.length]);
      f.panel(m.base,0,f.length,-.10,.137);
      f.panel(m.rimStone,0,f.length,.137,.15);
    }
  }
  for(const {centre:[x,z],facing} of shelters){
    shelter(batch,wall([x,z],[x+cs,z+sn]),m,facing);
  }
}
