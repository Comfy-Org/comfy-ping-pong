// © OpenStreetMap contributors (ODbL). Harry Bridges Plaza relation 2642389,
// granite bases 196670579/580 and platforms 196670575/577. Dimensions above
// grade estimated from Olaf Meister's April 2023 photograph and the 2009 aerial
// by BrokenSphere. ROMA's two millennium lights are approximately 65 feet high.
import * as THREE from 'three';
import { buildPlazaBenches, addPlazaBenchCollisions, shadePlazaBench } from './HarryBridgesBenches.js';
import { GroundSunMask } from './GroundSunMask.js';
import { turned } from './WaterfrontFixtures.js';
import { allowFootprint } from './WalkableFootprint.js';

const island = [[-524.3,-209.8],[-420.3,-192.1],[-403.3,-189.0],[-403.7,-186.5],[-380.2,-182.3],[-367.2,-179.8],[-366.6,-182.9],[-354.6,-181.6],[-328.8,-180.4],[-321.6,-179.6],[-318.1,-178.1],[-313.5,-176.7],[-317.1,-175.3],[-322.3,-174.3],[-346.4,-169.4],[-379.2,-164.6],[-396.5,-164.4],[-413.3,-165.8],[-419.6,-166.2],[-439.2,-170.0],[-467.6,-178.7],[-482.8,-185.3],[-526.1,-205.1],[-528.7,-207.6],[-530.4,-211.1]];
const towers = [[[-397.2,-173.4],[-396.2,-179.1],[-391.7,-182.2],[-386.1,-181.1],[-382.9,-176.6],[-383.9,-171.2],[-388.3,-168.0],[-394.2,-169.0]],[[-440.4,-181.0],[-439.4,-186.4],[-442.9,-191.2],[-448.5,-192.1],[-453.0,-188.8],[-453.7,-183.2],[-450.6,-178.8],[-445.0,-177.8]]];
const platforms = [[[-403.7,-186.5],[-403.3,-189.0],[-379.8,-184.8],[-380.1,-183.1],[-380.2,-182.3]],[[-436.5,-204.2],[-436.1,-206.4],[-458.9,-210.4],[-459.1,-209.0],[-459.4,-207.5]]];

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
const posts=[1,7,13,19];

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

function stoneTile(){
  // Olaf Meister's south view shows staggered stretchers and a single
  // course of square keys at the seams, with longer runs at the ends.
  const tile=document.createElement('canvas'),unit=40;
  tile.width=24*unit;tile.height=12*unit;
  const ctx=tile.getContext('2d');
  let seed=2642389;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  for(let row=0;row<12;row++){
    for(let col=0;col<24;){
      const i=col%12,key=row%6===0;
      const span=key || (i===0 && row%2) || i===11 ? 1 : 2;
      const swap=key && (i<3 || i===5 || i===7 || i>=10);
      const dark=(col<12)!==swap;
      const shade=(dark?106:189)+Math.round(17*random()-8);
      const x=col*unit,y=row*unit,w=span*unit;
      ctx.fillStyle=dark?'#444346':'#797870';
      ctx.fillRect(x,y,w,unit);
      ctx.fillStyle=dark?`rgb(${shade-3},${shade},${shade+5})`:`rgb(${shade+3},${shade+1},${shade-4})`;
      ctx.fillRect(x+1,y+1,w-1,unit-1);
      ctx.fillStyle='rgba(255,255,250,.16)';
      ctx.fillRect(x+1,y+1,w-1,1);ctx.fillRect(x+1,y+1,1,unit-1);
      col+=span;
    }
  }
  const pixels=ctx.getImageData(0,0,tile.width,tile.height);
  for(let k=0;k<pixels.data.length;k+=4){
    const grit=(random()+random()-1)*28+(random()<.032?-38:0);
    for(let i=0;i<3;i++)pixels.data[k+i]+=grit;
  }
  ctx.putImageData(pixels,0,0);
  const map=new THREE.CanvasTexture(tile);
  map.wrapS=map.wrapT=THREE.RepeatWrapping;
  map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=8;
  return map;
}

// The narrow end runs start at the lights. Keep all three
// sections at the original walking grade.
function clip(ring,at,sign){
  const result=[];
  for(let i=0;i<ring.length;i++){
    const a=ring[i],b=ring[(i+1)%ring.length];
    const da=(station(a)-at)*sign,db=(station(b)-at)*sign;
    if(da>=0)result.push(a);
    if(da*db<0)result.push(a.map((v,j)=>v+(b[j]-v)*da/(da-db)));
  }
  return result;
}

function plazaPavement(ground,solid,mask){
  const tile=stoneTile(),period=9.74,cut=3*period;
  // SurfaceBatch projects (x,-z). Centre a dark band on the main walk
  // and carry the same square keys continuously over each change of pitch.
  for(const side of [-1,0,1]){
    const span=side===0?period:outerPitch;
    const map=tile.clone();
    map.matrixAutoUpdate=false;
    map.matrix.set(cs/span,-sn/span,.25+(station([0,0])-side*cut)/span,
      -sn/4.7,-cs/4.7,(across([0,0])+.3)/4.7,0,0,1);
    const mat=solid('#ffffff',.91);
    mat.map=map;mat.bumpMap=map;mat.bumpScale=.002;
    mat.userData.groundTiling=true;
    mask.apply(mat,new THREE.Vector3(1,0,0));
    const ring=side ? clip(island,side*cut,side) : clip(clip(island,-cut,1),cut,-1);
    ground.floor(mat,ring,.05);
  }
}

// One local mask for both tower landings and station roofs. Red shades
// the walk, green shades the platform top without darkening its own edge.
function pavingShade(){
  const canvas=document.createElement('canvas'),scale=18;
  const length=138; // Include the last bench without moving the tower masks.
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
    for(const [width,red] of [[.78,29],[.38,59],[.18,101],[.09,161]]){
      ctx.strokeStyle=`rgb(${red},0,0)`;ctx.lineWidth=width*scale;ctx.stroke();
    }
  }
  ctx.globalCompositeOperation='lighten';
  for(const ring of towers){
    const [x,z]=center(ring);
    // Project the granite shaft, pin and square cap towards the tracks.
    const u=station([x,z]),v=across([x,z]);
    ctx.save();
    ctx.translate((u+56)*scale,(17-v)*scale);
    ctx.scale(scale,scale);
    ctx.strokeStyle=ctx.fillStyle='#a90000';
    ctx.lineWidth=2.25;
    ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(-3.4,4.3);ctx.stroke();
    ctx.lineWidth=.76;
    ctx.beginPath();ctx.moveTo(-3.4,4.3);ctx.lineTo(-8.6,10.9);ctx.stroke();
    ctx.fillRect(-8.6-1.82,10.9-1.82,3.64,3.64);
    ctx.restore();
  }
  for(const ring of platforms){
    const p=center(ring);
    ctx.save();
    ctx.translate((station(p)+56)*scale,(17-across(p))*scale);
    ctx.scale(scale,scale);
    ctx.fillStyle='#999900';ctx.fillRect(-11.6,.69,20,2.7);
    for(const u of posts){
      ctx.beginPath();ctx.moveTo(u-10,0);ctx.lineTo(u-11.6,2);
      ctx.lineWidth=.15;ctx.strokeStyle='#999900';ctx.stroke();
      const contact=ctx.createRadialGradient(u-10,0,.08,u-10,0,.46);
      contact.addColorStop(0,'#ffff00');contact.addColorStop(1,'#000');
      ctx.fillStyle=contact;ctx.fillRect(u-10.5,-.5,1,1);
    }
    ctx.restore();
  }
  for(const {x,z,yaw} of benches){
    ctx.save();
    ctx.translate((station([x,z])+56)*scale,(17-across([x,z]))*scale);
    ctx.scale(scale,-scale);
    shadePlazaBench(ctx,yaw-angle);
    ctx.restore();
  }
  return new GroundSunMask(new THREE.CanvasTexture(canvas),{
    origin:[origin[0]-56*cs+23*sn,origin[1]-56*sn-23*cs],
    axisU:[cs,sn],axisV:[-sn,cs],size:[length,40],
    throwPerMetre:[0,0],referenceHeight:.05,shade:[.25,.28,.35],
  });
}

// Dress the exposed island edges with flush cut stones. Skip the two
// platform returns and leave the four existing ramp mouths uninterrupted.
function curbCourses(batch,wall,m){
  const ramps=[[-425,-414,-195,-190],[-421,-408,-167,-164],[-321,-313,-180,-173]];
  for(let i=0;i<island.length;i++){
    const a=island[i],b=island[(i+1)%island.length];
    const f=wall(a,b);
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
      if(x>=-403.7 && x<=-366.6 && z< -179.7)continue;
      f.panel(m.base,u,v,-.17,.05);
      const count=Math.max(1,Math.round((v-u)/1.2));
      for(let k=0;k<count;k++){
        const start=u+(v-u)*k/count+.006,end=u+(v-u)*(k+1)/count-.006;
        batch.quad(m.step,f.point(start,.05,0),f.point(start,.055,.018),
          f.point(end,.055,.018),f.point(end,.05,0));
        batch.quad(m.rimStone,f.point(start,.055,.018),f.point(start,.055,.285),
          f.point(end,.055,.285),f.point(end,.055,.018));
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

// Granite compass inlays on the two raised landings in the aerial. Split
// each ray down the middle so the polished and honed halves alternate.
function compass(batch,ring,x,z,m) {
  const inner=scaled(ring,x,z,.40), outer=scaled(ring,x,z,.77);
  for(let i=0;i<8;i++) {
    const j=(i+1)%8;
    const mid=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];
    const root=mid(inner[i],inner[j]), tip=mid(outer[i],outer[j]);
    batch.floor(m.inlay,[inner[i],root,tip],.676);
    batch.floor(m.step,[root,inner[j],tip],.676);
    batch.floor(m.light,[outer[i],inner[i],tip],.676);
    batch.floor(m.light,[outer[j],tip,inner[j]],.676);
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
  // Keep the four existing walk surfaces in sync with their visible risers.
  for(let i=0;i<4;i++) {
    const face=scaled(stairs,x,z,1-i*.047),y=.05+i*.155;
    for(let j=0;j<face.length;j++) {
      const w=wall(face[j],face[(j+1)%face.length]);
      w.panel(m.base,0,w.length,y,y+.128);
      w.panel(m.rimStone,0,w.length,y+.128,y+.155);
      // Recessed toe, cut joints and a thin honed nosing along each tread.
      w.panel(m.joint,0,w.length,y,y+.025,-.003);
      batch.quad(m.rimStone,w.point(0,y+.157,0),w.point(0,y+.157,.038),
        w.point(w.length,y+.157,.038),w.point(w.length,y+.157,0));
      const blocks=Math.round(w.length/1.14);
      for(let k=1;k<blocks;k++){
        const u=k*w.length/blocks;
        w.panel(m.joint,u-.005,u+.005,y+.025,y+.155,-.003);
        batch.quad(m.joint,w.point(u-.005,y+.158,0),w.point(u+.005,y+.158,0),
          w.point(u+.005,y+.157,.305),w.point(u-.005,y+.157,.305));
      }
    }
    ground.floor(m.step,face,y+.155);
  }
  compass(batch,ring,x,z,m);
  const outline=r=>scaled(ring,x,z,r);
  tier(batch,m.base,outline(.266),outline(.266),.67,1.17);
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

// Alternating bays above the platforms. The pale soffit follows the ribs,
// while the thin folded eaves hide the ends of the darker outer sheets.
function shelter(batch,w,m) {
  const arc=(u,t,r)=>w.point(u,2.61+(.83+r)*Math.cos(t), (1.27+r)*Math.sin(t));
  const span=(mat,u,v,r,s,a,b)=>batch.quad(mat,arc(u,a,r),arc(v,a,s),arc(v,b,s),arc(u,b,r));
  for(let j=0;j<16;j++) {
    const a=(j/16-.5)*Math.PI, b=a+Math.PI/16;
    span(m.soffit,0,20,0,0,a,b);
    for(let i=0;i<10;i++)span(i%2?m.flute:m.metal,i*2,i*2+2,.08,.08,a,b);
    // The structural ribs land on the posts. Intermediate ribs subdivide
    // the three main spans, and the two end ribs close the roof section.
    for(const station of [0,1,3,5,7,9,11,13,15,17,19,20]) {
      const half=posts.includes(station) ? .085 : .046;
      const u=Math.max(0,station-half),v=Math.min(20,station+half);
      span(m.flute,u,v,-.102,-.102,a,b);
      span(m.flute,u,u,-.102,u===0 ? .08 : 0,a,b);
      span(m.flute,v,v,-.102,v===20 ? .08 : 0,a,b);
    }
  }
  for(const sign of [-1,1]) {
    const edge=sign*1.26;
    w.box(m.rim,0,20,2.58,2.70,edge-.10,edge+.10);
  }
  w.box(m.flute,0,20,3.19,3.45,-.092,.092);
  for(const u of posts) {
    w.box(m.flute,u-.06,u+.06,.15,3.22,-.08,.08);
    w.box(m.metal,u-.11,u+.11,3.08,3.22,-.14,.14);
  }
}

export function buildHarryBridgesPlaza(batch,ground,wall,solid,parent) {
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
    soffit:solid('#c7c5bb'),rim:solid('#d7d7cd',.36),
  };
  m.stone.emissive.set('#7e7c75');m.stone.emissiveIntensity=.42;
  m.flute.emissive.set('#555c57');m.flute.emissiveIntensity=.35;
  m.metal.emissive.set('#605e54');m.metal.emissiveIntensity=.30;
  const shade=pavingShade();
  plazaPavement(ground,solid,shade);
  curbCourses(batch,wall,m);
  buildPlazaBenches(batch,parent,solid,benches);
  const platform=shade.apply(m.step.clone(),new THREE.Vector3(0,1,0));
  for(const ring of towers) lightTower(batch,ground,wall,ring,m);
  for(const ring of platforms) {
    const [x,z]=center(ring);
    ground.floor(platform,ring,.15);
    for(let i=0;i<ring.length;i++){
      const f=wall(ring[i],ring[(i+1)%ring.length]);
      f.panel(m.base,0,f.length,-.10,.137);
      f.panel(m.rimStone,0,f.length,.137,.15);
    }
    const frame=wall([x-10*cs,z-10*sn],[x+10*cs,z+10*sn]);
    shelter(batch,frame,m);
  }
}
