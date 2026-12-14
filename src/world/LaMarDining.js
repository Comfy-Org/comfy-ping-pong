// Layout scaled from La Mar's 2025 events plan (p. 5) and Cass Calder Smith's
// original plan to the mapped pier pavilion. Coordinates use the reception origin.
import * as THREE from 'three';
import { allowFootprint } from './WalkableFootprint.js';
import { beam, turned } from './WaterfrontFixtures.js';

export const patioDoor = -3.35;
const rear = 39.61, entry = 17.28, right = 6.90;
const returns = [[-.90,25.72],[.42,22.72],[.42,entry],[5.97,entry],
  [5.97,22.05],[right,22.05],[right,rear],[-5.08,rear],[-5.08,37.10],[-.90,37.10]];
const rect=(a,b,c,d)=>[[a,c],[b,c],[b,d],[a,d]];
const deck=rect(-11.54,4.17,rear+.09,50.29);
const diningZone={id:'la-mar-dining',name:'La Mar · Main dining room'};
const patioZone={id:'la-mar-patio',name:'La Mar · Waterfront patio'};
const benchX=b=>.56+(b-25.80)*.095;
const benchTables=[26.35,28.25,30.15,32.05,33.95,35.85];
const windowTables=[23.50,26.15,29.05,31.95,34.85,37.56];

export function diningArea(x,b){
  if(b>=rear && b<=50.29 && x>=deck[0][0] && x<=deck[1][0])return patioZone;
  if(b<entry || b>=rear || x>right || x< -5.08)return null;
  const left=b>37.10 ? -5.08 : b>=25.72 ? -.90 : b>=22.72 ? .42-(b-22.72)*1.32/3 : .42;
  return x>=left && (b>=22.05 || x<=5.97) ? diningZone:null;
}

export function allowDining(plan,extend,block){
  const add=ring=>allowFootprint(ring.map(([x,b])=>plan(x,b)),extend,.18);
  add(returns);
  add(deck);
  add(rect(1.22,5.70,entry-1.65,entry+1.65));
  add(rect(patioDoor-1.08,patioDoor+1.08,rear-1.55,rear+1.55));
  for(const b of benchTables)block(benchX(b)+.67,b,1.05,.58,'upholstered booth and table');
  for(let b=26.10;b<36.70;b+=.8)block(benchX(b),b,.38,.40,'curved banquette');
  for(const b of windowTables)block(5.53,b,.76,.77,'window dining table');
  for(const x of [1.10,5.55])block(x,38.95,1.28,.44,'rear dining booth');
  block(.16,25.03,.67,.34,'dining sideboard');
  for(const x of [-9.95,-5.65,-1.35,2.95])for(const b of [42.60,47.30])
    block(x,b,.70,1.02,'waterfront patio table');
}

function wovenBlue(solid,frame){
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=128;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#213e56';ctx.fillRect(0,0,128,128);
  for(let row=0;row<8;row++)for(let col=0;col<8;col++){
    const x=col*16,y=row*16,vertical=(row+col)%2===0;
    const ribbon=ctx.createLinearGradient(x,y,x+(vertical?14:0),y+(vertical?0:14));
    ribbon.addColorStop(0,vertical?'#397aa8':'#286694');
    ribbon.addColorStop(.42,vertical?'#74a6d0':'#6094bf');
    ribbon.addColorStop(1,vertical?'#32688b':'#24587d');
    ctx.fillStyle=ribbon;ctx.fillRect(x+1,y+1,vertical?13:15,vertical?15:13);
  }
  const map=new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace;map.wrapS=map.wrapT=THREE.RepeatWrapping;map.repeat.set(5.1,5.1);
  const material=solid('#e6eaf0',.48);material.map=map;material.userData.wallTiling=true;
  material.userData.wallBasis=[frame.tx-frame.tz,frame.tx+frame.tz];
  return material;
}

export function buildDining(batch,ground,wall,solid,plan,m){
  const frame=wall(plan(0,0),plan(1,0));
  const box=(mat,a,b,h1,h2,c,d)=>frame.box(mat,a,b,h1,h2,-d,-c);
  const point=(x,b,y)=>{const [wx,wz]=plan(x,b);return [wx,y,wz];};
  const ivory=solid('#ddd7c9'),trim=solid('#f2ebda'),wood=solid('#624434',.42),tabletop=solid('#694f41',.33),
    leather=solid('#276675',.4),piping=solid('#437d87'),plate=solid('#e4dfd2',.29),
    windowBase=solid('#6e6a65'),blue=wovenBlue(solid,frame);
  const floor=solid('#584235',.4);
  const boards=document.createElement('canvas');boards.width=512;boards.height=256;
  const ctx=boards.getContext('2d');
  ctx.fillStyle='#a79f96';ctx.fillRect(0,0,512,256);
  for(let j=0;j<16;j++)for(let i=-1;i<3;i++){
    const x=i*256+(j%4)*64,c=192+(j*7+(i+4)*3)%32;
    ctx.fillStyle='rgb('+[c,c-3,c-6].join(',')+')';ctx.fillRect(x,j*16+1,255,15);
    ctx.fillStyle='rgba(105,86,72,.12)';ctx.fillRect(x+12,j*16+6,178,1);
  }
  floor.map=new THREE.CanvasTexture(boards);floor.map.wrapS=floor.map.wrapT=THREE.RepeatWrapping;
  floor.map.colorSpace=THREE.SRGBColorSpace;floor.map.repeat.set(.38,.58);
  floor.map.rotation=Math.atan2(frame.tx,frame.tz);floor.userData.groundTiling=true;
  ground.floor(floor,returns.map(([x,b])=>plan(x,b)),.076);
  // Glazed serving pass along the open kitchen, behind the central seating.
  const pass=wall(plan(-.90,25.72),plan(-.90,37.10));
  pass.box(wood,0,pass.length,.076,1.03,-.35,.01);
  pass.box(tabletop,0,pass.length,1.03,1.13,-.72,.12);
  pass.box(ivory,0,pass.length,3.18,5.33,-.30,.015);
  pass.box(m.alloy,.04,pass.length-.04,2.96,3.18,-1.42,.09);
  pass.box(ivory,0,pass.length,.076,4.99,-2.15,-2.05);
  pass.box(m.alloy,0,pass.length,.95,1.12,-2.04,-1.44);
  for(let b=26.1;b<37;b+=2.73)box(trim,-1.08,-.86,1.10,3.18,b,b+.105);
  // Solid partitions separate the service rooms on the inside of the L.
  for(const [start,end] of [[returns[0],returns[1]],[returns[1],returns[2]],[returns[8],returns[9]],
    [returns[7],returns[8]],[returns[3],returns[4]],[returns[4],returns[5]]]){
    const w=wall(plan(...start),plan(...end));
    w.box(ivory,0,w.length,.074,5.33,-.095,0);
    w.box(windowBase,0,w.length,.076,.23,-.12,.025);
  }
  // Painted roof trusses and ceiling panels seen from the dining aisle.
  const ceiling=solid('#dedbd5');
  ceiling.emissive.set('#aca8a1');ceiling.emissiveIntensity=.32;
  batch.floor(ceiling,returns.map(([x,b])=>plan(x,b)),5.34);
  for(let x=-.65;x<right;x+=.32)box(ivory,x,x+.019,5.30,5.33,23.55,rear-.06);
  box(trim,6.85,7.02,.08,.58,22.05,rear-.25);
  for(const h of [.15,.46,.58])box(ivory,6.80,6.87,h,h+.045,22.05,rear-.25);
  for(const b of [23.8,27.65,31.5,35.35,38.9]){
    const lo=b<25.72?.15:b>37.1?-4.95:-.86,mid=(lo+right)/2;
    box(trim,lo,right,4.42,4.57,b-.09,b+.09);
    for(const x of [lo,mid,right])beam(batch,ivory,point(x,b,4.53),point(x,b,5.33),.117);
    for(const [a,c] of [[lo,mid],[mid,right]]){
      beam(batch,trim,point(a,b,5.28),point((a+c)/2,b,4.53),.115);
      beam(batch,trim,point((a+c)/2,b,4.53),point(c,b,5.28),.115);
    }
  }
  for(const x of [1.1,3.55,6.0])box(ivory,x-.06,x+.06,5.09,5.33,22.15,rear-.05);
  const chair=(x,b,angle)=>{
    const cs=Math.cos(angle),sn=Math.sin(angle);
    const seatPoint=(u,v,h)=>point(x+cs*u-sn*v,b+sn*u+cs*v,h);
    for(const u of [-.195,.195])for(const v of [-.185,.185])
      beam(batch,wood,seatPoint(u*1.1,v*1.13,.077),seatPoint(u,v,.51),.038);
    batch.quad(blue,seatPoint(-.22,-.21,.50),seatPoint(.22,-.21,.50),seatPoint(.22,.21,.5),seatPoint(-.22,.21,.50));
    for(const u of [-.22,.22])beam(batch,wood,seatPoint(u,-.19,.49),seatPoint(u,-.255,.90),.032);
    batch.quad(blue,seatPoint(-.217,-.2,.54),seatPoint(.217,-.2,.54),seatPoint(.217,-.25,.89),seatPoint(-.217,-.25,.89));
  };
  const place=(x,b)=>{
    const [cx,cz]=plan(x,b);
    turned(batch,plate,cx,cz,[[.852,.105],[.864,.12],[.878,.128],[.879,.118],[.870,.001]],12);
    box(m.alloy,x+.145,x+.16,.852,.859,b-.068,b+.076);
  };
  function table(x,b){
    box(tabletop,x-.47,x+.47,.78,.85,b-.51,b+.51);
    box(m.iron,x-.055,x+.055,.085,.78,b-.055,b+.055);
    box(m.iron,x-.27,x+.27,.078,.106,b-.21,b+.21);
    place(x,b-.29);place(x,b+.29);
  }
  const booth=wall(plan(benchX(25.8),25.8),plan(benchX(36.65),36.65));
  booth.box(wood,0,booth.length,.08,.38,-.28,.35);
  booth.box(leather,0,booth.length,.37,.54,-.29,.40);
  booth.box(leather,0,booth.length,.53,1.19,-.29,-.05);
  for(let i=.03;i<booth.length;i+=.15)booth.box(piping,i,i+.015,.54,1.17,-.045,-.03);
  for(const b of benchTables){
    const x=benchX(b)+.77;table(x,b);chair(x+.65,b,Math.PI/2);
  }
  for(const b of windowTables){
    table(5.53,b);chair(5.48,b-.69,0);chair(5.58,b+.69,Math.PI);
  }
  // Small sideboard and planting at the street-facing end of the banquette.
  box(wood,-.48,.80,.077,.89,24.72,25.35);
  box(tabletop,-.53,.85,.89,.95,24.66,25.42);
  for(const x of [1.10,5.55]){
    box(wood,x-1.28,x+1.28,.08,.40,38.55,39.40);
    box(tabletop,x-1.28,x+1.28,.40,.55,38.55,39.40);
    box(wood,x-1.28,x+1.28,.55,1.12,39.19,39.41);
    for(let u=x-1.25;u<x+1.25;u+=.14)box(tabletop,u,u+.012,.55,1.105,39.18,39.20);
  }
  const [cx,cz]=plan(.1,25.02);
  turned(batch,plate,cx,cz,[[.95,.12],[1.26,.15],[1.30,.14]],16);
  const leaf=solid('#487652');
  for(let i=0;i<24;i++){
    const a=i*2.4,h=1.52+.27*Math.sin(i*1.2),r=.22+.15*Math.sin(i*3.1);
    const tip=point(.1+r*Math.cos(a),25.02+r*Math.sin(a),h);
    batch.quad(leaf,[cx,1.24,cz],[cx+.11*Math.cos(a+.5),h-.08,cz+.11*Math.sin(a+.5)],tip,
      [cx+.11*Math.cos(a-.5),h-.08,cz+.11*Math.sin(a-.5)]);
  }
}
