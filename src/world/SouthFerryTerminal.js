// South Basin: © OpenStreetMap contributors (ODbL), wharf 661723975,
// float outlines 661723971/3, roofs 979811981/7 and footways 740435241, 780026878.
// Above-deck dimensions are estimated from ROMA and the Gate G opening photographs.
import * as THREE from 'three';
import { beam, turned, waterfrontSeatTimber } from './WaterfrontFixtures.js';
import { allowFootprint } from './WalkableFootprint.js';

import { PLAZA_HEIGHT, allowPlazaWalk, buildGranitePlaza } from './GranitePlaza.js';

const bridgeStart=[-179.8,-214.2], bridgeEnd=[-174.2,-246.05];
const deckHeight=PLAZA_HEIGHT;
const gateG=[-173.9,-250.3], gateF=[-223.4,-258.8];
const gates=[
  {letter:'G',start:gateG,portal:[-170.8,-266.6],float:[-164.9,-301.2]},
  {letter:'E',portal:[-269.4,-284.4],float:[-263.6,-318.7]},
  {letter:'F',start:gateF,portal:[-220.2,-275.3],float:[-214.4,-309.4]},
];

const zone={id:'south-basin',name:'Downtown Ferry Terminal'};
const deck=[[-246.3,-258.2],[-176.2,-246.5],[-165.7,-244.5],[-164,-244.4],
  [-162.4,-245.1],[-161.2,-246.3],[-160.5,-247.9],[-160.6,-249.6],[-161.3,-251.2],
  [-162.6,-252.4],[-164.3,-252.9],[-169,-253.7],[-166.9,-265.9],[-174.4,-267.2],
  [-176.5,-255],[-218.5,-262.2],[-216.4,-274.7],[-223.9,-275.9],[-226,-263.5],
  [-267.9,-270.7],[-265.7,-283.7],[-273.7,-285.1],[-276,-272.1],[-291.2,-275],
  [-291.2,-266.6],[-277.4,-264.2],[-273,-263.4],[-251,-259.7]];

// All offsets across/along a structure are in metres in its own bearing.
function frame(a,b) {
  const length=Math.hypot(b[0]-a[0],b[1]-a[1]);
  const dx=(b[0]-a[0])/length,dz=(b[1]-a[1])/length;
  return {length,at:(u,d=0)=>[a[0]+dx*u-dz*d,a[1]+dz*u+dx*d]};
}
const approach=frame(bridgeStart,bridgeEnd);
const rise=(x,z)=>.043+(deckHeight-.043)*Math.min(1,Math.max(0,(bridgeStart[1]-z)/(bridgeStart[1]-bridgeEnd[1])));
const bridgeCorners=[approach.at(-.45,-2),approach.at(-.45,2),approach.at(approach.length+.5,2),approach.at(approach.length+.5,-2)];
const canopies=[
  [[-216.2,-261.8],[-178.4,-255.3]],
  [[-266,-270.4],[-228.1,-263.8]]
];

export function allowFerryWalk(extend,colliders) {
  allowFootprint(bridgeCorners,extend);
  allowFootprint(deck,extend,.37);
  // Bridge and concourse overlap across the angled joint at the quay.
  for(const u of [-1.70,-.35,approach.length-.35,approach.length+.3]){
    const [x,z]=approach.at(u);extend(x-1.1,x+1.1,z-.85,z+.85);
  }
  allowPlazaWalk(extend,colliders);
  for(const [start,end] of canopies){
    const axis=frame(start,end);
    for(let i=0;i<8;i++){
      const u=(i+.5)*axis.length/8;
      // The two seats share a support. Include the waterside seat and
      // all four rotated corners of the frame in its collision footprint.
      const corners = [-.98,.98].flatMap(x => [.00,1.54].map(d => axis.at(u+x,d)));
      const xs=corners.map(([x])=>x), zs=corners.map(([,z])=>z);
      colliders.push({name:'South terminal waiting seats',minX:Math.min(...xs),maxX:Math.max(...xs),
        minZ:Math.min(...zs),maxZ:Math.max(...zs)});
    }
  }
  for(const g of gates){
    const f=frame(g.portal,g.float), a=f.at(-.82,-2.18),b=f.at(-.82,2.18);
    colliders.push({minX:Math.min(a[0],b[0])-.18,maxX:Math.max(a[0],b[0])+.18,
      minZ:Math.min(a[1],b[1])-1.30,maxZ:Math.max(a[1],b[1])+.08});
  }
}

export function ferryZone(x,z) {
  if(x< -245 && x>=-295 && z<=-218 && z>=-285.2)return zone;
  if (z> -214.3 || z< -276 || x> -160 || x< -248) return null;
  if(z> -246.2 && Math.abs(x-(bridgeStart[0]+(bridgeStart[1]-z)*.176))>2.1)return null;
  return zone;
}

function railing(w,mat,y0,y1=y0) {
  const y=u=>y0+(y1-y0)*u/w.length;
  for(const h of [.2,.4,.6,.8,1.06]){
    const r=h===1.06?.032:.016;
    w.batch.quad(mat,w.point(0,y0+h-r,0),w.point(w.length,y1+h-r,0),
      w.point(w.length,y1+h+r,0),w.point(0,y0+h+r,0));
    w.batch.quad(mat,w.point(0,y0+h,-r),w.point(w.length,y1+h,-r),
      w.point(w.length,y1+h,r),w.point(0,y0+h,r));
  }
  const spans=Math.ceil(w.length/1.85);
  for(let j=0;j<=spans;j++){
    const u=w.length*j/spans;w.box(mat,u-.024,u+.024,y(u),y(u)+1.07,-.026,.026);
  }
}

// Green pickets along the landward concourse in the ROMA photograph.
function landwardRail(parent,w,paint,stone) {
  const panels=Math.ceil(w.length/1.82), pitch=w.length/panels;
  const poses=[];
  for(let j=0;j<panels;j++){
    const matrix=new THREE.Matrix4().makeRotationY(-Math.atan2(w.tz,w.tx));
    matrix.setPosition(...w.point(j*pitch,deckHeight,0));
    poses.push(matrix);
  }
  w.batch.instanceFixture(parent,'South concourse picket railing',poses,(batch,panel)=>{
    panel.box(paint,0,pitch,.115,.142,-.018,.018);
    panel.box(paint,0,pitch,1.067,1.102,-.028,.028);
    for(let k=1;k<16;k++){
      const u=pitch*k/16;
      panel.box(paint,u-.008,u+.008,.142,1.067,-.009,.009);
    }
    turned(batch,paint,0,0,[[.005,.074],[.026,.074],[.035,.045],[.052,.035],
      [1.106,.035],[1.117,.039],[1.127,.030]],12);
  });
  const [x,,z]=w.point(w.length,deckHeight,0);
  turned(w.batch,paint,x,z,[[deckHeight,.072],[deckHeight+.024,.072],[deckHeight+.037,.036],
    [deckHeight+1.125,.036]],12);
  w.box(stone,0,w.length,.002+deckHeight,.012+deckHeight,-.116,.116);
}

function gateSign(parent,w,label,u,y,width,height) {
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=96;
  const ctx=canvas.getContext('2d');ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.fillStyle='#353930';ctx.font='58px Georgia';ctx.fillText(label,256,52,500);
  const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;
  const sign=new THREE.Mesh(new THREE.PlaneGeometry(width,height),new THREE.MeshBasicMaterial({map,transparent:true,depthWrite:false}));
  sign.position.fromArray(w.point(u,y,0));
  sign.rotation.y=Math.atan2(-w.tx,-w.tz);parent.add(sign);
}

// Portal stonework and canopy details use the original local drawing datum.
function fixedWharfFrame(w){
  const raised=Object.create(w);
  raised.point=(u,y,d)=>w.point(u,y+deckHeight-.32,d);
  return raised;
}

function ferryGate(g,ctx) {
  const {parent,batch,wall,steel,white,stone,glass,dark}=ctx;
  const gangway=wall(g.portal,g.float),w=fixedWharfFrame(gangway);
  w.box(stone,-.80,.70,.32,3.52,-2.20,-1.52);
  w.box(stone,-.80,.70,.32,3.52,1.52,2.20);
  w.box(stone,-.80,.70,2.65,3.58,-2.22,2.22);
  // Rusticated cheeks and the projecting stone hood cast relief around the doors.
  w.box(stone,-1.11,-.57,2.60,2.79,-1.67,1.67);
  for(const d of [-1.88,1.88]){
    w.box(stone,-.91,.82,3.39,3.55,d-.44,d+.44);
    w.box(stone,-.94,.85,3.55,3.65,d-.45,d+.45);
  }
  for(const side of [-1,1]) {
    batch.quad(stone,w.point(-.80,3.56,0),w.point(-.80,3.56,2.32*side),
      w.point(-.80,3.62,2.32*side),w.point(-.80,4.04,0));
    batch.quad(stone,w.point(-.92,4.04,0),w.point(-.92,3.62,2.36*side),
      w.point(.8,3.62,2.36*side),w.point(.8,4.04,0));
    for(const y of [.94,1.62,2.3,3.04]) {
      const d=side*1.86;
      batch.quad(dark,w.point(-.803,y,d-.34),w.point(-.803,y,d+.34),w.point(-.803,y+.012,d+.34),w.point(-.803,y+.012,d-.34));
    }
    beam(batch,stone,w.point(-.93,4.04,0),w.point(-.93,3.62,2.36*side),.12);
    const center=.75*side;
    w.box(steel,-.62,-.55,.33,1.02,center-.74,center+.74);
    w.box(steel,-.62,-.55,2.38,2.66,center-.74,center+.74);
    for(const edge of [-.665,.665])w.box(steel,-.62,-.55,1.02,2.38,center+edge-.075,center+edge+.075);
    batch.quad(glass,w.point(-.625,1.02,center-.59),w.point(-.625,1.02,center+.59),
      w.point(-.625,2.38,center+.59),w.point(-.625,2.38,center-.59));
    w.box(dark,-.68,-.62,1.12,1.16,center-.46,center+.46);
  }
  for(let u=3;u<16;u+=6)for(const d of [-2.6,2.6]){
    const [x,,z]=w.point(-u,0,d);
    turned(batch,stone,x,z,[[-2.45,.28],[deckHeight-.28,.28]],12);
  }
  gateSign(parent,w,'G A T E  '+g.letter,-.81,3.08,3.35,.63);
  gateSign(parent,w,'S A N   F R A N C I S C O',-1.115,2.70,2.72,.20);
  if(g.letter==='E'){
    const [x,,z]=w.point(0,0,0);
    turned(batch,steel,x,z,[[deckHeight+3.68,.034],[deckHeight+4.83,.023]],8);
    const red=ctx.flagRed,blue=ctx.flagBlue;
    for(let j=0;j<13;j++){
      const y=5.10-j*.038;
      batch.quad(j%2?white:red,w.point(0,y,0),w.point(.28,y-.03,.45),w.point(.28,y-.068,.45),w.point(0,y-.038,0));
      batch.quad(j%2?white:red,w.point(.28,y-.03,.45),w.point(.13,y-.10,.88),w.point(.13,y-.138,.88),w.point(.28,y-.068,.45));
    }
    batch.quad(blue,w.point(-.005,5.10,0),w.point(.272,5.07,.45),w.point(.272,4.81,.45),w.point(-.005,4.84,0));
  }
  buildBoardingFloat(gangway,ctx);
}

// The Pier 14 view looks across the open sides of the floats. The
// WETA aerial fixes the guide piles at the ends and shows a broader
// barrel roof than the pitched gangway. Section heights are estimated.
function buildBoardingFloat(w,{batch,white,dark,steel,seal,liner}){
  const length=w.length, deck=-.51;
  const h=u=>THREE.MathUtils.lerp(deckHeight,deck,(u-.72)/(length-.72));
  const slope=(mat,y0,d0,y1,d1)=>batch.quad(mat,
    w.point(.72,h(.72)+y0,d0),w.point(length,h(length)+y0,d0),
    w.point(length,h(length)+y1,d1),w.point(.72,h(.72)+y1,d1));
  slope(dark,0,-1.68,0,1.68);
  slope(seal,-.31,-1.68,-.31,1.68);
  for(const side of [-1,1]){
    const d=side*1.57;
    slope(white,-.31,side*1.68,.09,side*1.68);
    slope(white,2.77,side*1.86,2.99,0);
    slope(white,2.45,side*1.86,2.77,side*1.86);
    slope(liner,2.45,side*1.86,2.67,0);
    for(const y of [0,2.51])beam(batch,white,w.point(.72,h(.72)+y,d),w.point(length,deck+y,d),.24);
    for(let i=0;i<16;i++){
      const u=.72+(length-.72)*i/16, v=.72+(length-.72)*(i+1)/16;
      beam(batch,white,w.point(u,h(u)+(i%2)*2.51,d),w.point(v,h(v)+((i+1)%2)*2.51,d),.17);
    }
  }

  // Inset the dark hull below the projecting rubbing strake. Keep the
  // fenders and guides inside the original 13 m beam of the float.
  const hull=[[-.5,-4.84],[.8,-6.13],[38.7,-6.13],[40,-4.84],
    [40,4.84],[38.7,6.13],[.8,6.13],[-.5,4.84]];
  const section=([u,d],y,inset)=>w.point(length+u+Math.sign(20-u)*inset,y,d-Math.sign(d)*inset);
  batch.floor(steel,hull.map(([u,d])=>{
    const [x,,z]=w.point(length+u,deck,d);
    return [x,z];
  }),deck);
  for(let i=0;i<hull.length;i++){
    const a=hull[i],b=hull[(i+1)%hull.length];
    const strip=(mat,y,z,lo,hi)=>batch.quad(mat,section(a,y,lo),section(b,y,lo),
      section(b,z,hi),section(a,z,hi));
    strip(dark,-2.36,deck-.32,.63,.20);
    strip(seal,deck-.32,deck-.14,.20,0);
    strip(steel,deck-.14,deck,0,0);
  }
  for(const side of [-1,1]){
    const d=side*5.87;
    for(const u of [length+1,length+38]){
      const [x,,z]=w.point(u,0,d);
      turned(batch,dark,x,z,[[-2.44,.49],[.6,.49]],10);
      turned(batch,white,x,z,[[.60,.49],[3.33,.49],[3.43,.53],[4.06,.02]],10);
    }
    for(let i=0;i<7;i++){
      const u=length+4.2+i*5.1;
      w.box(dark,u-.25,u+.25,-2.35,.66,d-.41,d+.41);
      w.box(seal,u-.17,u+.17,-2.32,.52,side*6.32-.13,side*6.32+.13);
      w.box(seal,u-.24,u+.24,.66,.82,d-.53,d+.53);
    }
  }
  // The vaulted skin bears on two longitudinal chords. Spring the
  // ribs from the sloping frames, with an open trussed end at the bay.
  const near=length+.5,far=length+39,half=4.85;
  const arch=(u,t)=>w.point(u,2.98+1.52*4*t*(1-t),half*(2*t-1));
  for(let j=0;j<12;j++){
    const a=j/12,b=(j+1)/12;
    batch.quad(white,arch(near,a),arch(far,a),arch(far,b),arch(near,b));
    for(const u of [near,far]){
      beam(batch,white,arch(u,a),arch(u,b),.18);
      const foot=t=>w.point(u,2.77,half*(2*t-1));
      beam(batch,white,j%2?arch(u,a):foot(a),j%2?foot(b):arch(u,b),.11);
    }
  }
  for(const side of [-1,1]){
    const d=side*half;
    w.box(white,near,far,2.66,3.01,d-.10,d+.10);
    w.box(liner,near,far,2.61,2.82,side*3.65-.13,side*3.65+.13);
  }
  for(let i=0;i<=8;i++){
    const u=near+(far-near)*i/8;
    w.box(white,u-.1,u+.1,2.67,2.88,-half,half);
    for(const side of [-1,1]){
      const base=w.point(u,deck,side*3.26);
      beam(batch,white,base,w.point(u,2.78,side*3.65),.25);
      beam(batch,white,w.point(u,1.23,side*3.47),w.point(u,2.78,side*4.64),.17);
    }
  }
}

// ROMA's landward view of the concourse shows timber seats on both sides
// of the posts. The timber section, arm height and concealed shoes are estimates.
function terminalSeats(batch, frame, materials) {
  const {slats, aluminum, gasket} = materials;
  for (const side of [-1,1]) {
    // The waterside seat is tucked closer to the wharf edge.
    const reach = side === 1 ? .83 : .70;
    const depth = d => side * d;
    function plank(d,h,angle,width,material) {
      const c=Math.cos(angle), s=Math.sin(angle), t=.031;
      const profile=[[-width/2,0],[width/2,0],[width/2,t-.005],
        [width/2-.006,t],[-width/2+.006,t],[-width/2,t-.005]];
      const at=(x,[across,up])=>[x,h+across*s+up*c,depth(d+across*c-up*s)];
      for(let j=0;j<profile.length;j++){
        const a=profile[j],b=profile[(j+1)%profile.length];
        batch.quad(material,at(-.97,a),at(.97,a),at(.97,b),at(-.97,b));
      }
      for (const x of [-.97,.97]) {
        for(let j=1;j<profile.length-1;j++)batch.triangle(material,at(x,profile[0]),at(x,profile[j]),at(x,profile[j+1]));
      }
    }
    for (let k=0;k<6;k++){
      const d=reach-.042-k*.075;
      plank(d,.435-.018*Math.sin(k*Math.PI/5),.035*(2.5-k),.069,slats[k%3]);
    }
    const heel=reach-.46;
    for(let k=0;k<6;k++)plank(heel-.017*k,.498+.072*k,-1.34,.069,slats[(k+1)%3]);
    for (const x of [-.91,0,.91]){
      const point=(d,h)=>[x,h,depth(d)];
      beam(batch,aluminum,point(reach-.013,.412),point(heel,.378),.035);
      beam(batch,aluminum,point(heel,.378),point(heel-.113,.887),.035);
      // The arms leave open space above the seat. Their outer ends roll
      // down and meet the steel stretcher below the wooden nose.
      const arm=[[heel-.041,.65],[reach-.14,.653],[reach-.063,.633],
        [reach-.037,.605],[reach-.039,.571],[reach-.078,.451]];
      for(let j=1;j<arm.length;j++)beam(batch,aluminum,point(...arm[j-1]),point(...arm[j]),.022);
    }
    for (const x of [-.62,.62]) {
      const post=depth(heel+.16);
      frame.box(aluminum,x-.033,x+.033,.025,.401,post-.050,post+.050);
      frame.box(gasket,x-.087,x+.087,.003,.021,post-.082,post+.082);
      frame.box(aluminum,x-.078,x+.078,.021,.030,post-.071,post+.071);
    }
  }
}

// Cross-section in the local depth/height plane. The long tubular members
// and the strip lenses pass through the regularly spaced tapered outriggers.
function canopyTube(batch, wall, material, start, end, d, y, radius, sides=16) {
  const edge=(u,i)=>wall.point(u,y+radius*Math.cos(i*2*Math.PI/sides),d+radius*Math.sin(i*2*Math.PI/sides));
  for(let i=0;i<sides;i++)batch.quad(material,edge(start,i),edge(end,i),edge(end,i+1),edge(start,i+1));
}

function canopyRib(batch,w,u,ctx){
  const {white,steel,seal}=ctx;
  const top=d=>3.84+.054*d;
  const profile=[[0,top(0)-.15],[.47,top(.47)-.18],[.71,top(.71)-.44],
    [1.02,top(1.02)-.39],[4.96,top(4.96)-.061],[4.96,top(4.96)],
    [1.02,top(1.02)],[.71,top(.71)],[.47,top(.47)],[0,top(0)]];
  for (const side of [-1,1]) {
    const along=u+side*.019;
    for(let j=0;j<4;j++){
      const pt=i=>w.point(along,profile[i][1],profile[i][0]);
      batch.quad(white,pt(j),pt(j+1),pt(8-j),pt(9-j));
    }
    // Three button heads fasten the web at the longitudinal bearer.
    for (const [d,drop] of [[.82,.107],[.88,.214],[.95,.314]]) {
      const center=w.point(along+side*.013,top(d)-drop,d);
      const ring=i=>w.point(along+side*.001,top(d)-drop+.027*Math.cos(i*Math.PI/4),d+.027*Math.sin(i*Math.PI/4));
      for(let i=0;i<8;i++)batch.triangle(steel,ring(i),ring(i+1),center);
    }
  }
  for (let j=0;j<profile.length;j++){
    const [d,h]=profile[j], [next,k]=profile[(j+1)%profile.length];
    batch.quad(white,w.point(u-.019,h,d),w.point(u+.019,h,d),w.point(u+.019,k,next),w.point(u-.019,k,next));
  }
  beam(batch,seal,w.point(u,top(.05)+.016,.05),w.point(u,top(4.97)+.016,4.97),.023);
}

function waitingCanopy(a,b,ctx) {
  const {batch,wall,white,steel,glazing,seal,lens,seatPlacements}=ctx;
  const w=fixedWharfFrame(wall(a,b)), span=w.length/8, pitch=span/3;
  // The etched panes are separated by narrow gaskets above the webs.
  for(let j=0;j<24;j++){
    const u=j*pitch+.012, v=(j+1)*pitch-.012;
    batch.quad(glazing,w.point(u,3.87,0),w.point(v,3.87,0),w.point(v,4.14,5.05),w.point(u,4.14,5.05));
    canopyRib(batch,w,j*pitch,ctx);
    // Segmented tubular fitting about midway out from the support line.
    const y=3.79,d=2.78;
    canopyTube(batch,w,steel,u,v,d,y,.073,14);
    w.box(lens,u+.049,v-.049,y-.078,y-.068,d-.041,d+.041);
    canopyTube(batch,w,seal,u-.019,u+.046,d,y,.080,14);
  }
  canopyRib(batch,w,w.length,ctx);
  canopyTube(batch,w,white,0,w.length,.70,3.57,.163,24);
  for(const d of [0,5.05])w.box(steel,0,w.length,3.81+d*.054,3.89+d*.054,d-.035,d+.035);
  for(let i=0;i<8;i++){
    const mid=(i+.5)*span;
    const [x,,z]=w.point(mid,0,.7);
    turned(batch,white,x,z,[[deckHeight,.17],[deckHeight+.055,.17],[deckHeight+.07,.145],
      [deckHeight+3.23,.145],[deckHeight+3.26,.155]],20);
    beam(batch,steel,w.point(mid,3.44,.78),w.point(mid+span*.45,3.94,2.57),.041);
    const pose=new THREE.Matrix4().makeRotationY(-Math.atan2(w.tz,w.tx));
    seatPlacements.push(pose.setPosition(x,deckHeight,z));
  }
}

// Map both slab joints and shade in the fixed wharf's coordinate frame.
// The cast shadows in the photograph soften under the translucent roof.
function concourseConcrete(solid){
  const [[a,b]]=canopies, axis=frame(a,b);
  const c=(b[0]-a[0])/axis.length, s=(b[1]-a[1])/axis.length;
  const datumU=c*a[0]+s*a[1], datumD=-s*a[0]+c*a[1];
  function project(map,width,depth,u0,d0){
    map.matrixAutoUpdate=false;
    map.matrix.set(c/width,-s/width,-(datumU+u0)/width,
      -s/depth,-c/depth,-(datumD+d0)/depth,0,0,1);
  }
  const map=new THREE.TextureLoader().load(new URL('./textures/ferry-concourse-concrete.webp',import.meta.url).href);
  map.colorSpace=THREE.SRGBColorSpace;map.wrapS=map.wrapT=THREE.RepeatWrapping;
  map.anisotropy=8;
  project(map,9.6,5.4,0,.42);
  const field=document.createElement('canvas');field.width=2048;field.height=512;
  const ctx=field.getContext('2d');
  ctx.fillStyle='white';ctx.fillRect(0,0,field.width,field.height);
  const width=160,depth=42,u0=-90,d0=-22;
  ctx.setTransform(field.width/width,0,0,-field.height/depth,-u0*field.width/width,field.height*(1+d0/depth));
  function pool(u,d,rx,rz,opacity){
    ctx.save();ctx.translate(u,d);ctx.scale(rx,rz);
    const g=ctx.createRadialGradient(0,0,0,0,0,1);
    g.addColorStop(0,`rgba(0,0,0,${opacity})`);g.addColorStop(.5,`rgba(0,0,0,${opacity*.69})`);g.addColorStop(1,'rgba(0,0,0,0)');
    ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore();
  }
  for(const [start,end] of canopies){
    const base=c*start[0]+s*start[1]-datumU, offset=-s*start[0]+c*start[1]-datumD;
    const pitch=frame(start,end).length/8;
    for(let i=0;i<8;i++){
      const u=base+(i+.5)*pitch;
      pool(u,offset+1.34,pitch*.93,3.25,.115);
      pool(u,offset+.81,1.52,1.42,.52);
      pool(u,offset+.70,.32,.45,.42);
      for(const side of [-.62,.62])for(const d of [.30,1.23])pool(u+side,offset+d,.20,.22,.48);
    }
  }
  const ao=new THREE.CanvasTexture(field);
  project(ao,width,depth,u0,d0);
  ao.channel=0;
  const mat=solid('#fffdf7',.86);
  mat.map=map;mat.aoMap=ao;mat.userData.groundTiling=true;
  mat.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <aomap_fragment>',`
      #include <aomap_fragment>
      reflectedLight.directDiffuse*=mix(vec3(.29,.32,.37),vec3(1.),ambientOcclusion);
    `);
  };
  return mat;
}

export function buildSouthFerryTerminal(parent,batch,ground,wall,solid,paving) {
  const steel=solid('#a7afad',.36), white=solid('#ecece4',.55), dark=solid('#464a47');
  // Skylight on the shaded steel facing the pier.
  white.emissive.set('#626773');
  const stone=solid('#b4afa1'), glazing=solid('#c6d9d7',.61), glass=solid('#4c666c',.32);
  glass.transparent=true;glass.opacity=.40;glass.depthWrite=false;
  glazing.transparent=true;glazing.opacity=.89;glazing.depthWrite=false;
  glazing.emissive.set('#a4c4c7');glazing.emissiveIntensity=.55;
  const slats=waterfrontSeatTimber(solid);
  const seatMaterials={slats,aluminum:solid('#a7aaa8',.37),gasket:solid('#595a56',.76)};
  const seatPlacements=[];
  const ctx={parent,batch,wall,steel,white,dark,stone,seatPlacements,glazing,glass,
    liner:solid('#73808a'),
    seal:solid('#545c5c',.63),lens:solid('#e5e2d6',.39),flagRed:solid('#a55554'),flagBlue:solid('#49576e')};
  ground.floor(stone,bridgeCorners,rise);ground.floor(concourseConcrete(solid),deck,deckHeight);
  for(const d of [-2,2]){
    const a=approach.at(0,d),b=approach.at(approach.length,d),w=wall(a,b);
    railing(w,steel,.043,deckHeight);
    batch.quad(dark,w.point(0,-.42,0),w.point(w.length,deckHeight-.46,0),w.point(w.length,deckHeight,0),w.point(0,.043,0));
  }
  for(let u=.3;u<approach.length;u+=.36){
    const a=approach.at(u,-1.97),b=approach.at(u,1.97);
    const y=rise(...approach.at(u))+.002;
    batch.strip(steel,[a,b],.025,y);
  }
  for(let i=1;i<deck.length;i++){
    const a=deck[i],b=deck[(i+1)%deck.length],w=wall(a,b);
    w.panel(stone,0,w.length,-.48,deckHeight);
    // Leave the three portals and the plaza side of the promenade open.
    if([12,16,20].includes(i) || i>=23)continue;
    // Inside edge of the rounded lookout joins the south pedestrian bridge.
    if(i===1) {
      railing(wall([-172.2,-245.6],b),steel,deckHeight);
    }else railing(w,steel,deckHeight);
  }
  landwardRail(parent,wall(deck[0],deck[1]),solid('#345448',.48),solid('#c7c5ba'));
  for(const [start,end] of canopies)waitingCanopy(start,end,ctx);
  batch.instanceFixture(parent,'South terminal waiting seats',seatPlacements,
    (fixture,local)=>terminalSeats(fixture,local,seatMaterials));
  buildGranitePlaza(batch,ground,wall,solid,paving,parent);
  for(const g of gates)ferryGate(g,ctx);
}
