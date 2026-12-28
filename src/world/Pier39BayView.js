// Lower passage (OSM 128240124), perimeter footway (128240120) and
// waterside fence (555683852). Local coordinates match the carousel court.
import * as THREE from 'three';
import {beam, finishPierTimber, pierGallerySpan, turned} from './WaterfrontFixtures.js';
import {buildViewingDeck, addViewingDeckObstacles, viewingRailMesh} from './Pier39ViewingDeck.js';
import {addWestMarinaObstacles,buildWestMarina,marinaGates} from './Pier39WestMarina.js';
import {addCrabHouseObstacles,buildCrabHouse} from './Pier39CrabHouse.js';
import {terminalPlazaEdge,addTerminalObstacles} from './Pier41MarineTerminal.js';
import {buildFranciscan,franciscanOutline} from './FranciscanCrabRestaurant.js';
import {buildPier43,ferryArchWalkEdge} from './Pier43FerryArch.js';
import {buildFerryLanding,ferryGates} from './Pier41FerryLanding.js';
import {buildKDock} from './Pier39KDock.js';
import {printedDisplay} from './ShopFixtures.js';

// The western perimeter follows Building K and the fence beside the haul-out.
const westWall=[[149.89,1],[146.70,1],[146.70,-7.85],[143.95,-7.85],
  [143.95,-11.66],[139.37,-16.16],[135.65,-16.16],[135.65,-14.31],
  [109.56,-14.43],[109.56,-14.90],[108.70,-14.90],[108.70,-11.54],
  [91.90,-11.54],[91.90,-15.65],[86.13,-15.45],[74.02,-15.41],
  [70.55,-16.07],[42.70,-16.16],[42.70,-15.77],[17.45,-15.78],[14.52,-15.64],[.03,-15.68],
  [-1.54,-15.28],[-18.80,-15.28],[-18.80,-14.64],[-23.77,-14.63],[-26.23,-15.1],[-26.77,-16.55],[-34.29,-16.47],[-55.32,-16.09],[-56.42,-14.91],
  [-60.92,-11.91],[-68.32,-12.02],[-68.24,-16.95],[-69.5,-16.97],
  [-71.48,-27.11],[-96.78,-43.87],[-98.98,-40.51],[-102.11,-42.59],[-104.45,-48.12],[-116.63,-55.98],
  [-122.83,-66.42],[-104,-89],[-85.4,-106],[-65,-129.5],...terminalPlazaEdge.slice(0,4),...ferryArchWalkEdge,...terminalPlazaEdge.slice(4),[4.5,-140.65],[6.05,-134.0]];
const westFence=[[.0,-131.2],[-8.39,-129.9],[-6.69,-118.78],[-19.56,-116.57],[-21.38,-127.58],[-58.04,-121.58],...ferryGates[0].ends,...ferryGates[1].ends,[-104.85,-55.07],[-69.5,-31.20],[-55.53,-21.77],[-38.29,-22.03],[-26.23,-21.65],...marinaGates.I,[17.56,-21.16],[42.66,-20.91],...marinaGates.J,[96.91,-20.39],[99.52,-25.12],[143.40,-24.65]];
const waterEdge=[...westFence,[146.41,-19.30],[160.67,-5.09],[160.60,1.0],[160.34,16.17],[160.38,22.96],[164.73,27.48],
  [164.59,44.80],[164.56,50.96],[159.97,55.67],[159.95,63.2]];
const seamLeft=[120.59,24.05],seamRight=[120.59,31.96];
const passage=[seamLeft,[141.8,24.05],[142.08,19.57],[149.89,19.58],
  [149.89,33.65],[137.0,34.49],[125.26,33.25],seamRight];
const apron=[...westWall,...waterEdge,[149.97,63.2],[149.97,46.1],[148.12,45.73],
  [137.0,34.49],[149.89,33.65],[149.89,19.58]];
// Insert the shared outline directly into the court so the movement solver
// has one continuous walking surface across the old end of the boardwalk.
export const bayViewEdge=[seamLeft,...passage.slice(1,4),...apron.slice(0,-3),...passage.slice(5,-1)];
const flagSites=[[163.28,26.89],[163.42,43.66]];
const scopeSites=[[163.48,32.72],[163.41,39.45]];
const lamp=[162.88,36.80];

export function addBayViewObstacles(block,blockPolygon){
  blockPolygon('Franciscan Crab Restaurant',franciscanOutline);
  addTerminalObstacles(blockPolygon);
  addViewingDeckObstacles(block);
  addWestMarinaObstacles(block);
  addCrabHouseObstacles(block);
  for(const [name,sites,r] of [['Pier 39 flagstaff',flagSites,.13],['Bay viewing scope',scopeSites,.26],['Bay View lamp',[lamp],.16]]){
    for(const [u,d] of sites)block(name,u-r,d-r,u+r,d+r);
  }
}

function pierFlag(){
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=288;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#1b519d';ctx.fillRect(0,0,512,288);
  ctx.fillStyle='#f6f4e9';ctx.fillRect(0,81,512,125);
  ctx.fillStyle='#20386b';ctx.font='bold 81px Georgia, serif';ctx.textAlign='center';
  ctx.fillText('PIER 39',256,173);
  return canvas;
}

// Replace the outer strip of the apron with cast panels and a flush
// curb. Leave the entire dock throat level, including its angled spur.
function westPromenade(ground,point,paving){
  const [left,,,right]=marinaGates.J;
  const start=westFence.findIndex(([u])=>u===17.56);
  const end=westFence.indexOf(right)+1;
  const run=[...westFence.slice(start,start+2),left,right,westFence[end]];
  const inner=run.map(([u,d])=>[u,d+4.06]);
  const field=[...apron.slice(0,apron.indexOf(run[0])+1),...inner,...apron.slice(apron.indexOf(run.at(-1)))];
  const floor=(m,ring)=>ground.floor(m,ring.map(([u,d])=>point(u,d)),.088);
  floor(paving,field);
  floor(paving,marinaGates.J);
  function finish(color){
    const m=paving.clone();
    m.color.set(color);
    return m;
  }
  const walk=finish('#d7d2c8'),shade=finish('#b3aca1'),joint=finish('#867f76'),curb=finish('#efe9dc');
  for(let i=1;i<run.length;i++){
    const [a,d0]=run[i-1],[b,d1]=run[i];
    const gate=run[i-1]===left;
    const n=Math.round((b-a)/2.8);
    const slab=i===1?shade:walk;
    // Explicit quads retain the 23 mm joints that floor's 40 mm
    // polygon simplification would drop from the rendered surface.
    const at=(u,v)=>{
      const [x,z]=point(u,d0+(d1-d0)*(u-a)/(b-a)+v);
      return [x,.088,z];
    };
    const strip=(m,l,r,x,y)=>ground.quad(m,at(l,x),at(l,y),at(r,y),at(r,x));
    if(gate){
      strip(curb,a,b,0,4.06);
      continue;
    }
    for(let j=0;j<n;j++){
      const l=a+(b-a)*j/n,r=a+(b-a)*(j+1)/n;
      strip(joint,l,l+.023,0,4.06);
      strip(curb,l+.023,r,0,.46);
      strip(joint,l+.023,r,.46,.49);
      strip(slab,l+.023,r,.49,4.03);
      strip(joint,l+.023,r,4.03,4.06);
    }
  }
}

export function buildBayView(batch,parent,front,wall,point,ground,boards,solid,glass){
  ground.floor(boards,passage.map(([u,d])=>point(u,d)),.088);
  const paving=solid('#aea79c'),timber=solid('#97734f'),darkWood=solid('#6d5141');
  const blue=solid('#447f89'),iron=solid('#304f52'),silver=solid('#deded7'),black=solid('#293335');
  const surface=new THREE.TextureLoader().load(new URL('./textures/transit-concrete.webp',import.meta.url).href);
  surface.colorSpace=THREE.SRGBColorSpace;
  surface.wrapS=surface.wrapT=THREE.RepeatWrapping;
  surface.repeat.set(.33,.33);
  surface.anisotropy=4;
  paving.map=surface;
  paving.color.set('#e4dfd4');
  paving.userData.groundTiling=true;
  finishPierTimber(front,timber,darkWood);
  westPromenade(ground,point,paving);
  const mesh=viewingRailMesh(front);
  buildCrabHouse(batch,parent,front,point,wall,solid,glass,timber,boards,paving);
  buildWestMarina(batch,parent,front,point,wall,solid,glass,timber,mesh,boards);
  buildFerryLanding(batch,parent,point,wall,solid,mesh,glass);
  buildFranciscan(batch,parent,wall,point,solid,glass);
  buildPier43(batch,point,wall,solid,boards,mesh);
  const gatedSpans=[...Object.values(marinaGates),...ferryGates.map(gate=>gate.ends)];
  for(let i=1;i<waterEdge.length;i++){
    // The gated spur supplies its own rails and gate.
    if(gatedSpans.some(corners=>corners.includes(waterEdge[i-1]) && corners.includes(waterEdge[i])))continue;
    const edge=wall(point(...waterEdge[i-1]),point(...waterEdge[i]));
    edge.box(darkWood,0,edge.length,-.88,.12,-.12,.12);
    edge.box(timber,0,edge.length,1.09,1.20,-.086,.086);
    edge.box(timber,0,edge.length,.16,.235,-.045,.045);
    const bays=Math.ceil(edge.length/2.05);
    for(let j=0;j<bays;j++){
      const start=j*edge.length/bays;
      edge.box(darkWood,start-.067,start+.067,-.89,1.16,-.068,.068);
      if(i<westFence.length){
        edge.panel(mesh,start+.065,(j+1)*edge.length/bays-.065,.217,1.105,.003);
        continue;
      }
      for(let picket=1;picket<13;picket++){
        const along=start+edge.length/bays*picket/13;
        edge.box(timber,along-.024,along+.024,.22,1.10,-.025,.025);
      }
    }
  }
  buildViewingDeck({batch,parent,front,point,wall,ground,boards,timber,darkWood,iron,silver,solid,paving});
  buildKDock(parent,batch,wall,point,front,solid);
  // Two upper crossings over the lower path, from mapped ways 1232081360/62.
  for(const [a,b] of [[[126.39,33.57],[126.43,25.81]],[[136.07,33.62],[141.23,27.03]],
    [[124.19,25.78],[142.0,25.84]],[[124.05,33.61],[136.6,33.62]]]){
    pierGallerySpan(wall(point(...a),point(...b)),.94,[-1,1],timber,darkWood);
  }
  const strips=12;
  const flags=printedDisplay(parent,pierFlag(),strips,1,'Pier 39 bay-view flags');
  const pennants=[solid('#ae4037'),solid('#ecd13e')];
  for(const [i,[u,d]] of flagSites.entries()){
    const [x,z]=point(u,d);
    turned(batch,silver,x,z,[[.088,.11],[.22,.11],[.24,.062],[4.90,.035],[4.95,0]],16);
    const cloth=(s,t)=>front.point(u+.30*s+.14*Math.sin(s*9)*s,3.24+1.11*t-.17*s+.055*s*Math.sin(s*12),d+.05+2.12*s);
    for(let strip=0;strip<strips;strip++){
      flags.add({point:cloth},strip/strips,0,0,1/strips,1,strip);
    }
    for(let j=0;j<8;j++){
      const start=j/8,end=(j+1)/8;
      const ribbon=(s,t)=>front.point(u+.18*s,4.82-.21*s+.07*Math.sin(s*8)+t*.17*(1-s),d+2.43*s);
      batch.quad(pennants[i],ribbon(start,0),ribbon(end,0),ribbon(end,1),ribbon(start,1));
    }
  }
  flags.finish();
  const [lx,lz]=point(...lamp);
  turned(batch,iron,lx,lz,[[.088,.17],[.25,.17],[.32,.105],[3.75,.088],[3.85,.055],[4.72,.042]],14);
  let tip=front.point(lamp[0],4.72,lamp[1]);
  for(let j=1;j<=14;j++){
    const a=j*Math.PI/14,next=front.point(lamp[0],4.72+.46*Math.sin(a),lamp[1]+.40*(1-Math.cos(a)));
    beam(batch,iron,tip,next,.051);tip=next;
  }
  turned(batch,iron,tip[0],tip[2],[[4.54,.28],[4.58,.28],[4.62,.15],[4.68,.087],[4.74,.063]],20);
  for(const [u,d] of scopeSites){
    const [x,z]=point(u,d);
    turned(batch,blue,x,z,[[.088,.245],[.15,.245],[.22,.115],[1.06,.077],[1.16,.13],[1.26,.10]],16);
    front.box(blue,u-.17,u+.16,1.23,1.49,d-.145,d+.145);
    for(const offset of [-.076,.076]){
      beam(batch,black,front.point(u-.22,1.39,d+offset),front.point(u+.24,1.44,d+offset),.096);
    }
  }
}
