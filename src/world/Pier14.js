import { buildApronRail } from './EmbarcaderoRailing.js';
import { missionCut, missionLandingY } from './MissionCrossing.js';
import { southApronEdge } from './EmbarcaderoApproach.js';
import { facadeLettering } from './FacadeLettering.js';
import { turned, beam } from './WaterfrontFixtures.js';
// © OpenStreetMap contributors (ODbL), pier 23605173 and approach 91911713.
// ROMA's Pier 14 photographs show the curved steel guard, articulated concrete
// paving and stainless swivel seats. Vertical dimensions and chair headings are estimates.
import * as THREE from 'three';

const deckY = .78;
const outline = [
  [-138,-206.1],[-137.1,-213],[-130,-212.6],[-98.8,-398.6],[-100.3,-402],
  [-100.1,-404.4],[-98.5,-406.8],[-95.7,-407.9],[-92.5,-406.7],[-91.1,-405.1],
  [-90.5,-402.5],[-91.3,-400.1],[-93.9,-398],[-125.7,-206.1],
];
// Round the mapped head without smoothing the two square shoulders of the shaft.
const head = new THREE.SplineCurve(outline.slice(3,13).map(([x,z])=>new THREE.Vector2(x,z)));
const headPoints = head.getPoints(32).map(p=>[p.x,p.y]);
const deck = [...outline.slice(0,3),...headPoints,outline.at(-1)];
// The bulkhead jogs outward here. The footway and pier meet halfway along the apron.
const apronEdge = [[-310,-219.5],[-251.3,-217.7],[-191.5,-214.8],[-181.7,-214.5],
  [-179.8,-214.2],[-177.6,-213.8],deck[1]];
// End the plaza at the promenade rather than covering the carriageway.
const plaza = [...apronEdge,deck[0],[-138.3,-196.2],[-138.5,-188],
  [-185.8,-189.1],...missionCut,[-208.4,-190.7],...southApronEdge];
const seats = [
  // Use the mapped stations along the deck, set back from the rail as in the photos.
  ...[[-335.3,-1.7],[-348,-1.2],[-359.4,-1.68],[-370,-1.1]].map(([z,angle]) =>
    [crossSection(z)[1]-.73,z,angle]),
  [-98.8,-402.8,.9],[-97,-405.6,1.7],[-94.1,-405.7,-2.4],[-92.3,-403.2,-1.6],
];
const bin = [crossSection(-393.9)[1]-.6,-393.9];
const PIER_ZONE = {id:'pier14', name:'Pier 14'};

function crossSection(z) {
  const intersections=[];
  for(let i=0;i<deck.length;i++) {
    const [x0,z0]=deck[i], [x1,z1]=deck[(i+1)%deck.length];
    if ((z0>z)!==(z1>z)) intersections.push(x0+(z-z0)*(x1-x0)/(z1-z0));
  }
  return [Math.min(...intersections),Math.max(...intersections)];
}

export function pierZone(x,z) {
  if(z>=-206.1 || z<=-407.9 || x < -138 || x > -90.5) return null;
  const [left,right]=crossSection(z);
  return x>=left && x<=right ? PIER_ZONE : null;
}

export function allowPierWalk(extend,colliders) {
  extend(-198.15,-138.8,-212.5,-189);
  extend(-200.1,-198.15,-202,-189);
  extend(-207.8,-200.1,-200.5,-189);
  extend(-140,-127,-211.8,-207);
  // Fit strips to both ends of each slice so a diagonal railing never cuts
  // across a walkable corner. Leave clearance for the player's shoulders.
  const apronClearance=.50, end=deck[0][1]-apronClearance;
  for(let z=-407.4;z<end;){
    const next=Math.min(end,z+(z< -397 || z> -215 ? .5 : 3));
    const [a,b]=crossSection(z), [c,d]=crossSection(next);
    // The apron doubles back between -213 and -212.6. A min/max slice
    // spans water there. Stay on the shaft until the strip clears the
    // diagonal return, allowing for the inset feet on both shoulders.
    const atApron=next>=oz+gate*tz;
    const clearance=atApron ? apronClearance : .37;
    const limit=atApron && z<oz+apronClearance ? ox+(z-oz)*tx/tz : -Infinity;
    const left=Math.max(a,c,limit)+clearance, right=Math.min(b,d)-clearance;
    if(left<right)extend(left,right,z,next+.001);
    z=next;
  }
  for(const [x,z] of posts){
    colliders.push({name:'Pier 14 portal',minX:x-.42,maxX:x+.42,minZ:z-.42,maxZ:z+.42});
  }
  for(const [x,z] of [...seats,bin]){
    colliders.push({minX:x-.28,maxX:x+.28,minZ:z-.28,maxZ:z+.28});
  }
}

export function waterfrontPavers() {
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=256;
  const ctx=canvas.getContext('2d');
  const pixels=ctx.createImageData(256,256);
  let seed=23605173;
  for(let y=0;y<256;y++)for(let x=0;x<256;x++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const offset=(y*256+x)*4;
    const course=Math.floor(y/64),col=Math.floor((x+64*(course%2))/128);
    const light=174+((col+course)%3)*3+(seed/4294967296-.5)*26;
    const joint=y%64===0 || (x+course%2*64)%128===0 ? .83 : 1;
    pixels.data[offset]=light*joint;
    pixels.data[offset+1]=(light-6)*joint;
    pixels.data[offset+2]=(light-13)*joint;
    pixels.data[offset+3]=255;
  }
  ctx.putImageData(pixels,0,0);
  const map=new THREE.CanvasTexture(canvas);
  map.wrapS=map.wrapT=THREE.RepeatWrapping;
  map.colorSpace=THREE.SRGBColorSpace;
  map.repeat.setScalar(.33);
  map.rotation=Math.atan2(.165,1);
  const mat=new THREE.MeshStandardMaterial({map,roughness:.88,side:THREE.DoubleSide});
  mat.userData.groundTiling=true;
  return mat;
}

function swivelChair(batch,metal,x,z,heading) {
  turned(batch,metal,x,z,[[deckY,.20],[deckY+.04,.20],[deckY+.06,.13],[deckY+.53,.088],[deckY+.56,.19]]);
  // Rolled stainless shell, shallow saddle and a curved back on a single spindle.
  const profile=[[-.29,.77],[-.245,.62],[-.16,.52],[.04,.48],[.22,.50],[.29,.53]];
  const point=(depth,height,t)=> {
    const side=.29*t, recession=depth+.072*t*t;
    return [x+side*Math.cos(heading)+recession*Math.sin(heading),deckY+height+.07*t*t,
      z-side*Math.sin(heading)+recession*Math.cos(heading)];
  };
  for(let j=1;j<profile.length;j++)for(let i=0;i<10;i++){
    const a=i/5-1,b=(i+1)/5-1;
    batch.quad(metal,point(...profile[j-1],a),point(...profile[j],a),point(...profile[j],b),point(...profile[j-1],b));
  }
}

// Stations run out from the north shoulder. The plan tapers slightly.
// ROMA's deck and overlook views and SFGate's two entrance photographs
// establish the sections. Portal opening, grade and pile spacing are estimates.
const [ox,oz]=outline[2];
const length=Math.hypot(outline[3][0]-ox,outline[3][1]-oz);
const tx=(outline[3][0]-ox)/length,tz=(outline[3][1]-oz)/length;
const station=([x,z])=>(x-ox)*tx+(z-oz)*tz;
const across=([x,z])=>-(x-ox)*tz+(z-oz)*tx;
const xy=(s,d)=>[ox+tx*s-tz*d,oz+tz*s+tx*d];
const start=outline.at(-1),southShoulder=outline[12];
const width=s=>THREE.MathUtils.lerp(across(start),across(southShoulder),
  (s-station(start))/(station(southShoulder)-station(start)));
// The boardwalk starts flush with the promenade. Take up the whole
// rise inside the concrete cheeks instead of stepping up at the turn.
const gate=2.4, level=22.4, apronY=missionLandingY;
const grade=s=>apronY+(deckY-apronY)*THREE.MathUtils.clamp((s-gate)/(level-gate),0,1);
// Seven guard bays per texture repeat keeps the projected fins at
// their actual stations all the way out to the shoulder.
const guardRun=length-gate-.37;
const guardPitch=guardRun/Math.ceil(guardRun/1.45);
const repeatLength=7*guardPitch;
const postOffsets=[.37,width(gate)-.37];
const posts=postOffsets.map(d=>xy(gate,d));
const portalHeight=.90*(width(gate)-.01),lintelDepth=.84;

// The downtown roofs remain in view over the portal on the return walk.
// Widen the sightline across the apron, easing back to street haze inland.
export function pierVisibility({x,z}) {
  const p=[x,z], s=station(p);
  if (s<=-66 || s>=length+30) return 0;
  const side=Math.abs(across(p)-width(s)/2);
  const {smoothstep}=THREE.MathUtils;
  const apron=smoothstep(s,-66,-5)*(1-smoothstep(s,20,150)) *
    (1-smoothstep(side,26,88));
  const span=smoothstep(s,20,150)*(1-smoothstep(side,8,24)) *
    (1-smoothstep(s,length+12,length+30));
  return span+.69*apron;
}

// The approach sits outside the moving shadow map. Bake the portal
// and guard shadows in pier coordinates, then drape them over both
// grades without registering a second walking surface.
function approachShade(batch,apron,ramp){
  const canvas=document.createElement('canvas');
  canvas.width=1024;canvas.height=384;
  const ctx=canvas.getContext('2d');
  ctx.setTransform(canvas.width/26,0,0,canvas.height/8,canvas.width*2/26,canvas.height/8);
  const stroke=(points,size)=>{
    ctx.lineWidth=size;
    ctx.beginPath();
    for(const [s,d] of points)ctx.lineTo(s,d);
    ctx.stroke();
  };
  // Project the eastward shadow of the header and the two uprights.
  const w=width(gate),run=.45*portalHeight,shift=.76*portalHeight;
  ctx.globalAlpha=.35;
  ctx.beginPath();
  for(const d of postOffsets){
    const x=gate-.365,y=d-.365;
    ctx.moveTo(x,y);ctx.lineTo(x+.73,y);ctx.lineTo(x+run+.73,y+shift);
    ctx.lineTo(x+run+.73,y+shift+.73);ctx.lineTo(x+run,y+shift+.73);
    ctx.lineTo(x,y+.73);ctx.closePath();
  }
  // Sweep the lintel from its underside to the crown along the same
  // light direction as the posts. Fill their union once at the joints.
  const x=gate+run-.365,y=shift,dx=.45*lintelDepth,dy=.76*lintelDepth;
  ctx.moveTo(x-dx,y-dy);ctx.lineTo(x-dx+.73,y-dy);
  ctx.lineTo(x+.73,y);ctx.lineTo(x+.73,y+w);
  ctx.lineTo(x,y+w);ctx.lineTo(x-dx,y+w-dy);ctx.closePath();
  ctx.fill();
  for(const d of postOffsets){
    ctx.globalAlpha=.65;
    ctx.shadowBlur=6;ctx.shadowColor='#000';
    ctx.fillRect(gate-.355,d-.355,.71,.71);
    ctx.shadowBlur=0;
  }
  ctx.globalAlpha=.32;
  const projection=(s,h)=>[s+h*.45,(deckY-grade(s)+h)*.76+railOffset(h)];
  for(const h of railHeights)stroke([projection(gate,h),projection(level,h)],h===1.16?.084:.033);
  for(let s=gate+.37;s<level;s+=guardPitch)stroke(railSection.map(([h])=>projection(s,h)),.047);
  ctx.globalAlpha=.24;
  stroke([[gate,.25],[level,0]],.51);
  ctx.globalAlpha=.18;
  stroke([[gate,w],[level,width(level)]],.51);
  const map=new THREE.CanvasTexture(canvas);
  map.flipY=false;
  map.matrixAutoUpdate=false;
  map.matrix.set(tx/26,-tz/26,(station([0,0])+2)/26,
    -tz/8,-tx/8,(across([0,0])+1)/8,0,0,1);
  const mat=new THREE.MeshBasicMaterial({map,transparent:true,depthWrite:false,
    side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
  mat.forceSinglePass=true;
  mat.userData.groundTiling=true;
  batch.floor(mat,apron,apronY);
  batch.floor(mat,ramp,(x,z)=>grade(station([x,z])));
}

// Continue the span's stamp across the flare. Project the guard in the
// same light as the portal, following the mitres around the whole head.
function overlookMap(canvas,edges){
  const tile=document.createElement('canvas');
  tile.width=tile.height=1024;
  const ctx=tile.getContext('2d'),scale=tile.width/12;
  const s0=length-1,d0=-3.5;
  ctx.setTransform(scale,0,0,-scale,-s0*scale,tile.height+d0*scale);
  ctx.save();
  ctx.scale(1,-1);
  const pitch=width(length);
  for(let j=-1;j<2;j++)for(let i=-1;i<=1;i++)
    ctx.drawImage(canvas,length+i*repeatLength,-(j+1)*pitch,repeatLength,pitch);
  ctx.restore();
  const rim=edges.map((_,i)=>joinedEdge(edges,i));
  const project=(w,u,d,h)=>{
    const [x,,z]=w.point(u,0,d);
    return [station([x,z])+.45*h,across([x,z])+.76*h];
  };
  function trace(d,h,size,alpha){
    ctx.beginPath();
    for(const w of rim)ctx.lineTo(...project(w,0,d,h));
    const last=rim.at(-1);
    ctx.lineTo(...project(last,last.length,d,h));
    ctx.strokeStyle='rgba(35,32,43,'+alpha+')';
    ctx.lineWidth=size;
    ctx.stroke();
  }
  trace(.05,0,.31,.15);
  trace(.22,0,.024,.42);
  for(const h of railHeights)trace(railOffset(h),h,h===1.16?.09:.032,.43);
  ctx.lineWidth=.052;
  for(const w of rim.slice(1)){
    ctx.beginPath();
    for(const [h,d] of railSection)ctx.lineTo(...project(w,0,d,h));
    ctx.stroke();
  }
  for(const [x,z] of seats.slice(-4)){
    const s=station([x,z]),d=across([x,z]);
    ctx.fillStyle='rgba(34,30,42,.48)';
    ctx.beginPath();
    ctx.ellipse(s,d,.16,.16,0,0,2*Math.PI);
    ctx.moveTo(s+.06,d);ctx.lineTo(s+.29,d+.41);
    ctx.lineTo(s+.16,d+.41);ctx.lineTo(s-.06,d);
    ctx.moveTo(s+.24+.34*Math.cos(.55),d+.44-.34*Math.sin(.55));
    ctx.ellipse(s+.24,d+.44,.34,.44,-.55,0,2*Math.PI);
    ctx.fill();
  }
  const map=new THREE.CanvasTexture(tile);
  map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=8;
  map.matrixAutoUpdate=false;
  map.matrix.set(tx/12,-tz/12,(station([0,0])-s0)/12,
    -tz/12,-tx/12,(across([0,0])-d0)/12,0,0,1);
  return map;
}

function concreteDeck(edges){
  // The stamped squares and expansion joints run with the pier, independent
  // of the promenade's staggered pavers. Bake the edge shade into each repeat.
  const canvas=document.createElement('canvas');
  canvas.width=1024;canvas.height=512;
  const ctx=canvas.getContext('2d'),pixels=ctx.createImageData(1024,512);
  let seed=14;
  for(let y=0;y<512;y++)for(let x=0;x<1024;x++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const joint=x%256<2?57:x%32===0||y%32===0?15:0;
    const stamp=Math.sin(Math.PI*(x%32)/32)*Math.sin(Math.PI*(y%32)/32);
    const slab=Math.sin(x*.028)*Math.cos(y*.037)*2.5;
    const tone=174+((seed>>>24)-128)*.16+stamp*16+slab-joint;
    const i=(y*1024+x)*4;
    pixels.data[i]=tone;pixels.data[i+1]=tone-5;pixels.data[i+2]=tone-12;pixels.data[i+3]=255;
  }
  ctx.putImageData(pixels,0,0);
  const plain=new THREE.CanvasTexture(canvas);
  // Use a repeating shadow along the straight run.
  const span=document.createElement('canvas');
  span.width=canvas.width;span.height=canvas.height;
  const shade=span.getContext('2d');
  shade.drawImage(canvas,0,0);
  const edge=shade.createLinearGradient(0,0,0,512);
  for(const [stop,alpha] of [[0,.25],[.08,0],[.92,0],[1,.25]])
    edge.addColorStop(stop,'rgba(39,37,34,'+alpha+')');
  shade.fillStyle=edge;shade.fillRect(0,0,1024,512);
  // Match the shadow spacing to the raked guard. The bend near the
  // foot compresses the lower bars and opens up the upper ones.
  shade.fillStyle='rgba(35,32,43,.43)';
  for(const h of railHeights){
    const size=h===1.16?9:3;
    shade.fillRect(0,512-(h*.76+railOffset(h))*512/width(length)-size/2,1024,size);
  }
  shade.strokeStyle='rgba(35,32,43,.43)';
  shade.lineWidth=5;
  for(let i=0;i<7;i++){
    shade.beginPath();
    for(const [h,d] of railSection)
      shade.lineTo((i*guardPitch+.45*h)*1024/repeatLength,512-(d+.76*h)*512/width(length));
    shade.stroke();
  }
  const map=new THREE.CanvasTexture(span);
  map.wrapS=map.wrapT=THREE.RepeatWrapping;map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=8;
  // SurfaceBatch supplies ground coordinates (x,-z).
  plain.matrixAutoUpdate=false;
  plain.matrix.set(tx/repeatLength,-tz/repeatLength,(station([0,0])-length)/repeatLength,
    -tz/5.2,-tx/5.2,across([0,0])/5.2,0,0,1);
  const mat=new THREE.MeshStandardMaterial({map,roughness:.92,side:THREE.DoubleSide});
  plain.wrapS=plain.wrapT=THREE.RepeatWrapping;plain.colorSpace=THREE.SRGBColorSpace;
  plain.anisotropy=8;
  const landing=mat.clone();landing.map=plain;landing.userData.groundTiling=true;
  const overlook=landing.clone();
  overlook.map=overlookMap(canvas,edges);
  return {landing,span:mat,overlook};
}

function entryPortal(batch,wall,parent,m){
  const face=wall(...posts),w=face.length;
  // The front elevation is nearly square. Scale the two tall courses
  // and the deep lintel to the existing post spacing (photo estimates).
  const crown=apronY+portalHeight,soffit=crown-lintelDepth;
  const joint=(.41+soffit)/2;
  const panel=(a,b,lo,hi)=>{
    // Fold the faces into the recessed joints on all four sides.
    const ring=(y,inset)=>[[a+inset,-.365+inset],[b-inset,-.365+inset],
      [b-inset,.365-inset],[a+inset,.365-inset]].map(([x,d])=>face.point(x,y,d));
    const layers=[ring(lo,.016),ring(lo+.016,0),ring(hi-.016,0),ring(hi,.016)];
    for(let i=1;i<layers.length;i++){
      const lower=layers[i-1],upper=layers[i];
      for(let j=0;j<4;j++){
        const k=(j+1)%4;
        batch.quad(m.clad,lower[j],lower[k],upper[k],upper[j]);
      }
    }
    batch.quad(m.clad,...layers[0]);
    batch.quad(m.clad,...layers[3]);
  };
  for(const d of [0,w]){
    face.box(m.shadow,d-.335,d+.335,apronY,crown-.04,-.335,.335);
    face.box(m.base,d-.361,d+.361,apronY,.39,-.361,.361);
    for(const [lo,hi] of [[.41,joint-.009],[joint+.009,soffit-.012],[soffit+.01,crown]])
      panel(d-.365,d+.365,lo,hi);
  }
  face.box(m.shadow,.33,w-.33,soffit-.07,crown-.04,-.30,.30);
  panel(.38,w-.38,soffit+.01,crown);
  face.box(m.base,.361,w-.361,soffit-.077,soffit-.068,-.19,.19);
  facadeLettering(parent,face,'PIER 14',w/2,crown-.42,.377,1.83,.44,'#464541','Georgia',{weight:500});
}

// Carry the light precast coping past the darker recessed spandrel and
// turn the bottom flange back under the span. The inside face stays at
// the existing ramp edge. Section depths are estimated from the bay view.
function spanEdge(w,m){
  const bottom=apronY-.48,top=deckY-.003;
  const run=(material,y0,y1,d0,d1)=>w.box(material,0,w.length,y0,y1,d0,d1);
  run(m.base,bottom,.012,.058,.25);
  run(m.cast,.012,.148,-.016,.25);
  run(m.base,.148,.18,.017,.25);
  run(m.cast,.18,top-.128,.003,.25);
  run(m.base,top-.128,top-.102,.018,.25);
  run(m.cast,top-.102,top,-.016,.25);
  const bays=Math.round(w.length/3.05);
  for(let i=1;i<bays;i++){
    const u=i*w.length/bays;
    w.panel(m.base,u-.013,u+.013,.18,top-.128,-.001);
    w.panel(m.base,u-.013,u+.013,top-.102,top,-.019);
    w.panel(m.base,u-.013,u+.013,.18,top,.252);
  }
}

// The waterline crosses the concrete panels below the overhang. Keep
// the gradient at the same absolute height on both sides of the wall.
function breakwaterMaterial(){
  const canvas=document.createElement('canvas');
  canvas.width=512;canvas.height=128;
  const ctx=canvas.getContext('2d'),image=ctx.createImageData(512,128);
  let seed=17;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)>>>24)/255;
  for(let x=0;x<512;x++){
    const wash=7*random()+4*Math.sin(x*.17)+3*Math.sin(x*.038);
    for(let y=0;y<128;y++){
      const wet=THREE.MathUtils.smoothstep(y+wash*.55+random()*4,61,81);
      const light=THREE.MathUtils.smoothstep(y,6,30);
      const tone=109+light*65-wet*89-wash+24*(random()-.5);
      const i=(y*512+x)*4;
      image.data.set([tone,tone-7+wet*9,tone-13-wet*11,255],i);
    }
  }
  ctx.putImageData(image,0,0);
  const map=new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace;map.wrapS=THREE.RepeatWrapping;
  map.repeat.set(1/11,1/2.27);map.offset.y=2.55/2.27;
  const mat=new THREE.MeshStandardMaterial({map,roughness:.93,side:THREE.DoubleSide});
  mat.userData={wallTiling:true,wallBasis:[tx,tz]};
  return mat;
}

// The outer lip is much thinner than the bearing depth in ROMA's
// oblique view. Return the chamfer into a recessed ring over the caps.
function overlookRim(batch,edges,m){
  const section=[
    [0,0],[-.016,.003],[-.016,.105],[.014,.13],[.014,.28],
    [.13,.39],[.31,.415],[.31,.59],[.59,.64],
  ];
  const plan=([x,,z])=>[x,z];
  const soffit=[];
  for(let i=1;i<edges.length-1;i++){
    const w=joinedEdge(edges,i);
    const profile=u=>section.map(([d,drop])=>w.point(u,deckY-drop,d));
    const a=profile(0),b=profile(w.length);
    for(let j=1;j<a.length;j++)
      batch.quad(j<=5?m.cast:m.base,a[j-1],b[j-1],b[j],a[j]);
    // Close the two cut ends where the ring meets the square girders.
    if(i===1||i===edges.length-2){
      const profileEnd=i===1?a:b;
      const [x,,z]=profileEnd[0],corner=[x,deckY-.64,z];
      for(let j=1;j<profileEnd.length;j++)
        batch.triangle(m.base,corner,profileEnd[j-1],profileEnd[j]);
    }
    soffit.push(plan(a.at(-1)));
    if(i===edges.length-2)soffit.push(plan(b.at(-1)));
    guard(batch,w,m,0,w.length,deckY,true);
  }
  batch.floor(m.shadow,[outline[3],...soffit,southShoulder],deckY-.64);
}

// The entry slab turns out over the water on two sides of the
// portal. Keep the cap at the surveyed edge and draw the girder
// back under it. Mitre the two pours around the inside corner.
function apronGirders(batch,wall,paths,m){
  const section=[[0,apronY-.003],[0,-.064],[.023,-.102],[.023,-.19],
    [.12,-.19],[.12,-.26],[.064,-.28],[.064,-.42],[.16,apronY-.48],[.34,apronY-.48]];
  const finish=[m.cast,m.cast,m.cast,m.base,m.shadow,m.base,m.base,m.base,m.shadow];
  for(const path of paths){
    const edges=path.slice(1).map((p,i)=>wall(path[i],p));
    for(let i=0;i<edges.length;i++){
      const w=joinedEdge(edges,i);
      const profile=u=>section.map(([d,h])=>w.point(u,h,d));
      const bays=Math.ceil(w.length/3.1);
      for(let j=0;j<bays;j++){
        const start=j*w.length/bays,end=(j+1)*w.length/bays;
        const a=profile(start),b=profile(end);
        for(const [k,mat] of finish.entries())batch.quad(mat,a[k],b[k],b[k+1],a[k+1]);
        if(j>0){
          w.panel(m.base,start-.012,start+.012,-.064,apronY-.003,-.002);
          w.panel(m.base,start-.012,start+.012,-.19,-.102,.021);
        }
      }
      // Close the return at the abutment and the portal pier.
      for(const u of [0,w.length]){
        if(u===0?i>0:i<edges.length-1)continue;
        const p=profile(u);
        for(let k=0;k<p.length-1;k++){
          const h=section[k][1],next=section[k+1][1];
          if(h!==next)batch.quad(finish[k],p[k],p[k+1],w.point(u,next,.34),w.point(u,h,.34));
        }
      }
    }
  }
}

function substructure(batch,wall,m){
  // The ferry terminal expansion study describes a 500 ft breakwater
  // with a separate open flushing span at the landward end.
  const first=length-152.4;

  // From the deck the promenade used to end at a paper-thin edge over
  // open water. Close the exposed face from the Agriculture Building
  // slip to the apron. Estimated cap depth and tidal stain, below grade.
  const tidal=breakwaterMaterial();
  const slip=[[-185.8,-246.3],...apronEdge.slice(2)];
  for(let i=1;i<slip.length;i++){
    const w=wall(slip[i-1],slip[i]);
    const top=i===1 ? .034 : .042;
    w.panel(tidal,0,w.length,-2.55,-.28);
    w.box(m.base,0,w.length,-.34,-.18,-.006,.28);
    w.box(m.cast,0,w.length,-.18,top,0,.28);
  }
  // The wider apron sits on a separate pile cap behind the portal.
  const cap=wall(xy(-3.7,-6.6),xy(-3.7,5.19));
  cap.box(m.base,0,cap.length,-.75,-.36,-.31,.31);
  for(const u of [.5,5.8,cap.length-.5]){
    const [x,,z]=cap.point(u,0,0);
    turned(batch,m.base,x,z,[[-2.55,.28],[-.84,.28],[-.72,.35]],10);
  }
  // The broad portal apron transfers to the first narrow bent. Inset
  // both longitudinal beams under the slab, clear of the outside face.
  for(const d of [.51,width(gate)-.51]){
    const beamLine=wall(xy(-3.7,d),xy(gate,d));
    beamLine.box(m.base,0,beamLine.length,-.78,-.37,-.24,.24);
  }
  const abutment=wall(deck[0],deck[1]);
  abutment.panel(m.base,0,abutment.length,-2.5,apronY);
  batch.floor(m.shadow,[...deck.slice(0,2),outline[2],xy(gate,0),xy(gate,width(gate)),start],apronY-.48);
  batch.floor(m.shadow,[xy(gate,0),outline[3],southShoulder,xy(gate,width(gate))],apronY-.48);
  for(const side of [0,1]){
    const edge=s=>xy(s,side*width(s));
    const base=wall(edge(first),edge(length));
    const inward=(a,b)=>side?[-b,-a]:[a,b];
    base.box(tidal,0,base.length,-2.55,-.28,...inward(.24,.59));
    const bays=36;
    for(let j=0;j<bays;j++){
      const u=base.length*j/bays;
      base.box(m.base,u,u+.16,-2.36,-.37,...inward(.17,.29));
    }
    const approach=wall(edge(gate),edge(first));
    approach.box(m.base,0,approach.length,-.78,-.36,...inward(.20,.68));
  }
  // In the oblique entrance photo the deck bears on transverse caps
  // between the paired piles, below the existing soffit. Keep the open
  // flushing span. Cap dimensions and tide stain heights are estimates.
  for(let j=0;j<=6;j++){
    const s=gate+(first-gate)*j/6;
    const crossbeam=wall(xy(s,0),xy(s,width(s)));
    crossbeam.box(m.cast,.12,crossbeam.length-.12,-.94,-.39,-.39,.39);
    crossbeam.box(m.base,.17,crossbeam.length-.17,-1.04,-.94,-.34,.34);
    for(const d of [.51,width(s)-.51]){
      const [x,z]=xy(s,d);
      turned(batch,m.wet,x,z,[[-2.55,.30],[-1.52,.30]],12);
      turned(batch,m.base,x,z,[[-1.52,.30],[-1.19,.30],[-1.04,.34]],12);
    }
  }
  // Five capped piles line the basin face in the WETA aerial and
  // Business Times view down the pier. Positions, diameter and height
  // are estimates. Keep the shafts outboard of the flared guard.
  for(let i=0;i<5;i++){
    const [x,z]=xy(84+12.5*i,-1.05);
    turned(batch,m.wet,x,z,[[-2.55,.58],[-1.45,.58]],16);
    // A broad conical cap over a shadowed neck, as in the return
    // photograph. Keep the peak and diameter within the old envelope.
    turned(batch,m.enamel,x,z,[[-1.45,.58],[4.78,.58],[4.82,.55]],20);
    turned(batch,m.base,x,z,[[4.82,.55],[4.87,.55],[4.87,.61]],20);
    turned(batch,m.enamel,x,z,[[4.87,.61],[4.98,.61],[5.67,.045],[5.69,0]],20);
  }
  const end=wall(xy(length,0),xy(length,width(length)));
  end.box(tidal,.23,end.length-.23,-2.55,-.38,0,.22);
  const throat=wall(outline[3],southShoulder);
  throat.box(m.base,0,throat.length,apronY-.48,deckY-.005,-.08,.11);
  const [cx,cz]=xy(length+4.45,2.44);

  for(const dir of [-1,1]){
    const x=cx+dir*2.12;
    const cap=wall([x,cz-2.52],[x,cz+2.52]);
    cap.box(m.base,0,cap.length,-.22,deckY-.62,-.39,.39);
    for(const side of [-1,1]){
      const z=cz+side*2.12;
      beam(batch,m.wet,[x,-.14,z],[x+dir*.53,-2.55,z+side*.53],.48);
    }
  }
}

// Mitre every offset at the common bisector, including the sharp turns
// where the two straight side girders meet the circular head.
function joinedEdge(edges,i){
  const w=edges[i],edge=Object.create(w);
  const halfTan=other=>other?(w.tx*other.tz-w.tz*other.tx)/(1+w.tx*other.tx+w.tz*other.tz):0;
  const left=halfTan(edges[i-1]),right=halfTan(edges[i+1]);
  edge.point=(u,y,d)=>w.point(u-d*(u===0?left:u===w.length?right:0),y,d);
  return edge;
}

// The steel fins kick out near the foot and turn back under the rolled cap.
const railHeights=[...Array.from({length:10},(_,i)=>.09+i*.108),1.16];
const railSection=[[0,.065],[.32,-.17],[1.16,.13]];
function railOffset(h){
  const i=h<.32?0:1,[lo,d]=railSection[i],[hi,e]=railSection[i+1];
  return THREE.MathUtils.lerp(d,e,(h-lo)/(hi-lo));
}
function guard(batch,w,m,a,b,y,head=false){
  const section=railSection;
  const count=head?1:Math.ceil((b-a)/1.45);
  for(let i=0;i<count;i++){
    const u=a+(b-a)*i/count;
    for(let k=1;k<section.length;k++){
      const [lo,d]=section[k-1],[hi,e]=section[k];
      const ring=(h,r)=>[w.point(u,y+h,r-.055),w.point(u+.038,y+h,r-.055),
        w.point(u+.038,y+h,r+.055),w.point(u,y+h,r+.055)];
      const p=ring(lo,d),q=ring(hi,e);
      for(let j=0;j<4;j++)batch.quad(m.plate,p[j],p[(j+1)%4],q[(j+1)%4],q[j]);
    }
  }
  for(const h of railHeights.slice(0,-1)){
    const d=railOffset(h);
    w.box(m.steel,a,b,y+h-.016,y+h+.016,d-.017,d+.017);
  }
  const cap=(x,j)=>w.point(x,y+1.16+.052*Math.cos(j*Math.PI/4),.13+.052*Math.sin(j*Math.PI/4));
  for(let i=0;i<8;i++)batch.quad(m.steel,cap(a,i),cap(b,i),cap(b,i+1),cap(a,i+1));
}

export function buildPier14(batch,ground,wall,{dark,paving,parent,shore}) {
  const finish=(color,metalness=0,roughness=.88)=>
    new THREE.MeshStandardMaterial({color,metalness,roughness,side:THREE.DoubleSide});
  const cast=finish('#c0b9ad');
  const grain=new THREE.TextureLoader().load(new URL('./textures/pier-29-cast-concrete.webp',import.meta.url).href);
  grain.wrapS=grain.wrapT=THREE.RepeatWrapping;grain.colorSpace=THREE.SRGBColorSpace;
  grain.repeat.set(.22,.53);cast.map=grain;cast.userData.wallTiling=true;cast.userData.wallBasis=[tx,tz];
  const m={steel:finish('#c5c5bf',.24,.34),plate:finish('#a8aaa8',.16,.47),
    clad:finish('#d2d8df'),base:finish('#716f64'),wet:finish('#4b4b40'),shadow:dark,cast};
  // Project the aggregate across the portal and along its returns.
  m.clad.map=grain;
  m.clad.userData={wallTiling:true,wallBasis:[tx-tz,tz+tx]};
  // Skylight on the exposed fascia above the darker tidal panels.
  cast.emissive.set('#585956');
  cast.emissiveMap=grain;
  m.enamel=finish('#d5d9dd',.09,.56);
  // Sky fill wraps around the exposed sides, fading near the tide line.
  m.enamel.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 axis=inverseTransformDirection(normal,viewMatrix);
      float height=(cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz).y;
      float rim=1.-abs(dot(normal,normalize(vViewPosition)));
      outgoingLight+=vec3(.20,.24,.29)*smoothstep(-1.5,2.5,height)
        *(.50+.40*axis.z+.32*rim*rim);
      #include <opaque_fragment>
    `);
  };
  const rim=[xy(gate,0),...headPoints,xy(gate,width(gate))];
  const edges=rim.slice(1).map((p,i)=>wall(rim[i],p));
  const {landing,span,overlook}=concreteDeck(edges);
  ground.floor(paving,plaza,missionLandingY);
  const apron=[deck[0],deck[1],deck[2],xy(gate,0),xy(gate,width(gate)),start];
  const ramp=[xy(gate,0),xy(level,0),xy(level,width(level)),xy(gate,width(gate))];
  ground.floor(landing,apron,apronY);
  ground.floor(landing,ramp,(x,z)=>grade(station([x,z])));
  approachShade(batch,apron,ramp);
  const spanRing=[xy(level,0),outline[3],southShoulder,xy(level,width(level))];
  ground.floor(span,spanRing,deckY);
  // Keep the edge shade on the curb as the mapped span narrows.
  const uv=[],vertices=batch.parts.get(span);
  for(let i=0;i<vertices.length;i+=3){
    const pt=[vertices[i],vertices[i+2]],s=station(pt);
    uv.push((s-length)/repeatLength,across(pt)/width(s));
  }
  batch.surfaceUVs??=new Map();
  batch.surfaceUVs.set(span,uv);
  ground.floor(overlook,headPoints,deckY);
  entryPortal(batch,wall,parent,m);
  substructure(batch,wall,m);

  // Follow the existing apron edges, with no span across the gateway.
  const north=[deck[1],deck[2],xy(gate,0)], south=[xy(gate,width(gate)),start,deck[0]];
  apronGirders(batch,wall,[north,south],m);
  // Inset the anchor plates from the water. Intersect the two
  // offset runs at each bend so a single cap covers both ends.
  function railLine(path){
    const sides=path.slice(1).map((p,i)=>wall(path[i],p));
    return path.map(([x,z],i)=>{
      const a=sides[i-1] ?? sides[0], b=sides[i] ?? a;
      const offset=.094/(1+a.tx*b.tx+a.tz*b.tz);
      return [x-(a.tz+b.tz)*offset,z+(a.tx+b.tx)*offset];
    });
  }
  // Only the water gaps take ironwork. The Ferry Building return covers
  // the first part of the quay and the postal building occupies the next
  // solid apron. Set the end plates back from the bridge and plaza walks.
  function gap(a,b,startX,endX){
    const at=x=>[x,a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0])];
    return railLine([at(startX),at(endX)]);
  }
  const basin=gap(apronEdge[0],apronEdge[1],-303.68,-295.15);
  const slip=gap(apronEdge[2],apronEdge[3],apronEdge[2][0],apronEdge[3][0]-.32);
  const approach=railLine([apronEdge.at(-2),...north]);
  const exit=railLine([...south,[-138.3,shore(-138.3)+.39]]);
  buildApronRail(parent,batch,wall,[
    {path:basin,y:missionLandingY,endPost:true},
    {path:slip,y:missionLandingY,endPost:true},
    {path:approach.slice(0,2),y:missionLandingY},
    {path:approach.slice(1),y:apronY},
    {path:exit.slice(0,3),y:apronY},
    {path:exit.slice(2),y:missionLandingY},
  ]);
  // The side girders stay level while the entrance path rises between them.
  for(const north of [true,false]){
    const w=joinedEdge(edges,north?0:edges.length-1);
    spanEdge(w,m);
    guard(batch,w,m,north ? .37:0,north?w.length:w.length-.37,deckY);
  }
  overlookRim(batch,edges,m);
  for(const [x,z,a] of seats)swivelChair(batch,m.steel,x,z,a);
  turned(batch,dark,...bin,[[deckY,.23],[deckY+.06,.28],[deckY+.83,.27],[deckY+.86,.31],[deckY+.91,.31],[deckY+.91,.15]]);
}
