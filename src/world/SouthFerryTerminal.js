// South Basin: © OpenStreetMap contributors (ODbL), wharf 661723975,
// float outlines 661723971/3, roofs 979811981/7 and footways 740435241, 780026878.
// Above-deck dimensions are estimated from ROMA and the Gate G opening photographs.
import * as THREE from 'three';
import { turned } from './WaterfrontFixtures.js';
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
      const a=axis.at(u-.98,.56),b=axis.at(u+.98,1.54);
      colliders.push({minX:a[0]-.13,maxX:b[0]+.13,minZ:a[1],maxZ:b[1]});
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

function beam(batch,mat,a,b,width) {
  const axis=new THREE.Vector3(...b).sub(new THREE.Vector3(...a)).normalize();
  const v=new THREE.Vector3(-axis.z,0,axis.x);
  if(v.lengthSq()<.001)v.set(1,0,0);
  v.normalize().multiplyScalar(width/2);
  const w=v.clone().cross(axis).normalize().multiplyScalar(width/2);
  const points=p=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([s,t])=>new THREE.Vector3(...p).addScaledVector(v,s).addScaledVector(w,t).toArray());
  const lo=points(a),hi=points(b);
  for(let i=0;i<4;i++)batch.quad(mat,lo[i],hi[i],hi[(i+1)%4],lo[(i+1)%4]);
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

function buildBoardingFloat(w,{batch,white,dark,stone}){
  const length=w.length;
  // The boarding gangways descend from the fixed wharf to the covered float.
  const h=u=>deckHeight-(deckHeight+.58)*u/length;
  for(const side of [-1,1]){
    const d=side*1.55;
    for(const y of [0,2.62])beam(batch,white,w.point(.72,h(.72)+y,d),w.point(length,h(length)+y,d),.14);
    for(let i=0;i<12;i++){
      const u=.72+(length-.72)*i/12, v=.72+(length-.72)*(i+1)/12;
      beam(batch,white,w.point(u,h(u)+(i%2)*2.62,d),w.point(v,h(v)+((i+1)%2)*2.62,d),.105);
    }
  }
  const plane=(m,y,half)=>batch.quad(m,w.point(.72,h(.72)+y,-half),w.point(length,h(length)+y,-half),
    w.point(length,h(length)+y,half),w.point(.72,h(.72)+y,half));
  plane(dark,0,1.68);
  for(const side of [-1,1]){
    batch.quad(white,w.point(.72,h(.72)+2.72,side*1.79),w.point(.72,h(.72)+2.92,0),
      w.point(length,h(length)+2.92,0),w.point(length,h(length)+2.72,side*1.79));
  }
  w.box(dark,length-.5,length+40,-2.05,-.58,-6.5,6.5);
  w.box(stone,length-.5,length+40,-.58,-.51,-6.42,6.42);
  for(let i=0;i<=6;i++)for(const d of [-2.5,2.5])w.box(white,length+1.1+i*6,length+1.25+i*6,-.51,2.52,d-.07,d+.07);
  for(const u of [length+1,length+38])for(const d of [-6,6]){
    const [x,,z]=w.point(u,0,d);
    turned(batch,dark,x,z,[[-2.45,.29],[1.78,.29]],12);
    turned(batch,white,x,z,[[1.78,.29],[1.94,.27],[2.0,.01]],12);
  }
  for(let j=0;j<8;j++){
    const arch=t=>w.point(length+.5,2.75+1.08*Math.sin(t*Math.PI),-4.45+8.90*t);
    const far=t=>w.point(length+39,2.75+1.08*Math.sin(t*Math.PI),-4.45+8.90*t);
    const a=j/8,b=(j+1)/8;batch.quad(white,arch(a),far(a),far(b),arch(b));
    beam(batch,white,arch(a),arch(b),.13);
    beam(batch,white,arch(a),w.point(length+.5,2.64,-4.45+8.9*b),.064);
  }
}

function waitingCanopy(a,b,ctx) {
  const {batch,wall,white,steel,glazing,timber}=ctx, w=fixedWharfFrame(wall(a,b));
  const span=w.length/8;
  for(let i=0;i<8;i++){
    const u=i*span,v=(i+1)*span;
    batch.quad(glazing,w.point(u,3.85,0),w.point(v,3.85,0),w.point(v,4.12,5.05),w.point(u,4.12,5.05));
    for(let j=0;j<3;j++){
      const rib=u+j*span/3;
      beam(batch,white,w.point(rib,3.82,0),w.point(rib,4.08,5.05),.075);
    }
    const mid=(u+v)/2;
    const [x,,z]=w.point(mid,0,.7);
    turned(batch,white,x,z,[[deckHeight,.17],[deckHeight+.08,.17],[deckHeight+.08,.14],[deckHeight+3.54,.14]],16);
    for(let k=0;k<5;k++)w.box(timber,mid-.97,mid+.97,.74,.80,1.11+k*.084,1.18+k*.084);
    for(let k=0;k<4;k++)w.box(timber,mid-.97,mid+.97,.85+k*.10,.93+k*.10,1.07,1.15);
    for(const foot of [-.68,.68])w.box(steel,mid+foot-.045,mid+foot+.045,.32,.77,1.07,1.49);
  }
  for(const d of [0,.7,5.05])w.box(white,0,w.length,3.80+d*.052,3.91+d*.052,d-.065,d+.065);
}

export function buildSouthFerryTerminal(parent,batch,ground,wall,solid,paving) {
  const steel=solid('#a7afad',.36), white=solid('#ecece4',.55), dark=solid('#464a47');
  const stone=solid('#b4afa1'), timber=solid('#ab7951'), glazing=solid('#bdcecc',.4), glass=solid('#4c666c',.32);
  glass.transparent=true;glass.opacity=.40;glass.depthWrite=false;
  glazing.transparent=true;glazing.opacity=.58;glazing.depthWrite=false;
  glazing.emissive.set('#9bb5bd');glazing.emissiveIntensity=.35;
  const ctx={parent,batch,wall,steel,white,dark,stone,timber,glazing,glass,flagRed:solid('#a55554'),flagBlue:solid('#49576e')};
  ground.floor(stone,bridgeCorners,rise);ground.floor(paving,deck,deckHeight);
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
  railing(wall(deck[0],deck[1]),steel,deckHeight);
  for(const [start,end] of canopies)waitingCanopy(start,end,ctx);
  buildGranitePlaza(batch,ground,wall,solid,paving);
  for(const g of gates)ferryGate(g,ctx);
}
