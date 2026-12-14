// Cass Calder Smith's La Mar plan and the 2025 events packet, p. 4.
// Coordinates are metres across the frontage and toward the bay, from reception.
import * as THREE from 'three';
import { allowFootprint } from './WalkableFootprint.js';
import { beam, turned } from './WaterfrontFixtures.js';

export const lounge = { left:-13.55, right:6.38, front:8.72, back:17.28 };
const zone = { id:'cebiche-lounge', name:'La Mar · Cebiche Lounge' };
const counterStart=[-7.26,13.39], corner=[.72,14.13];
const faceAt=x=>counterStart[1]+(corner[1]-counterStart[1])*(x-counterStart[0])/(corner[0]-counterStart[0]);
const benches=[[-12.85,-2.03],[2.55,5.70]];
const tables=[[-11.78,10.57],[-9.12,10.57],[4.03,10.58]];
const frontSeats=Array.from({length:9},(_,i)=>counterStart[0]+.44+i*.82);
const sideSeats=[14.73,15.57,16.41];
export function cebicheZone(x,b){
  return x>lounge.left && x<lounge.right && b>=lounge.front && b<lounge.back ? zone:null;
}

export function allowCebiche(plan,extend,block){
  const {left,right,front,back}=lounge;
  for(const ring of [
    [[-.97,front-.72],[.97,front-.72],[.97,front+.72],[-.97,front+.72]],
    [[left+.12,front+.1],[right-.12,front+.1],[right-.12,back-.16],[corner[0]+.08,back-.16],
      [corner[0]+.08,corner[1]-.08],[counterStart[0]-.12,counterStart[1]-.08],
      [counterStart[0]-.12,back-.16],[left+.12,back-.16]],
  ])allowFootprint(ring.map(([x,b])=>plan(x,b)),extend,.16);
  for(const [x,b] of tables)block(x,b,.60,.60,'Cebiche lounge table');
  for(const x of frontSeats)block(x,faceAt(x)-.42,.20,.21,'Cebiche counter stool');
  for(const b of sideSeats)block(corner[0]+.44,b,.21,.20,'Cebiche counter stool');
  // The movement controller uses world-axis boxes. Split the long rotated bench
  // so its collider follows the upholstery along the narrow tile aisle.
  for(const [a,b] of benches){
    const pieces=Math.ceil((b-a)/1.4),width=(b-a)/pieces;
    for(let i=0;i<pieces;i++)block(a+(i+.5)*width,front+.55,width/2,.39,'Cebiche lounge banquette');
  }
}

export function buildCebiche(batch,ground,wall,solid,plan,m){
  const {left,right,front,back}=lounge;
  const frame=wall(plan(0,0),plan(1,0));
  const box=(mat,a,b,lo,hi,c,d)=>frame.box(mat,a,b,lo,hi,-d,-c);
  const ring=[[left,front],[right,front],[right,back],[left,back]].map(([x,b])=>plan(x,b));
  const wood=solid('#593b2b'),mahogany=solid('#704933',.35),ivory=solid('#cabfa9'),steel=solid('#818481',.39),
    charcoal=solid('#302c29'),seat=solid('#34617a'),glass=solid('#184c71',.22),lamp=solid('#eacd99'),
    strip=solid('#68c8f0'),tile=solid('#797877',.5),joint=solid('#69696a');
  strip.emissive.set('#419fe5');strip.emissiveIntensity=1.18;
  lamp.emissive.set('#f5c57d');lamp.emissiveIntensity=.65;
  glass.emissive.set('#144665');glass.emissiveIntensity=.38;
  // Light washes downward through the ribbed glass below the mahogany rail.
  const panel=document.createElement('canvas');panel.width=64;panel.height=128;
  const paint=panel.getContext('2d'),glow=paint.createLinearGradient(0,0,0,128);
  for(const [t,c] of [[0,'#65d8ff'],[.12,'#268dd1'],[.39,'#164f86'],[.78,'#183958'],[1,'#264357']])
    glow.addColorStop(t,c);
  paint.fillStyle=glow;paint.fillRect(0,0,64,128);
  paint.fillStyle='rgba(183,226,248,.10)';
  for(let x=0;x<64;x+=4)paint.fillRect(x,0,1,128);
  const glassMap=new THREE.CanvasTexture(panel);
  glassMap.colorSpace=THREE.SRGBColorSpace;glassMap.wrapS=glassMap.wrapT=THREE.RepeatWrapping;
  glassMap.repeat.set(2,1/.79);glassMap.offset.y=-.22/.79;
  glass.color.set('#8fc5ed');glass.map=glass.emissiveMap=glassMap;
  glass.emissive.set('#b6d9ff');glass.emissiveIntensity=.64;
  glass.userData.wallTiling=true;
  ground.floor(tile,ring,.074);
  // Large staggered, narrow grey tiles beneath the island and public aisles.
  for(let b=front+.32,row=0;b<back;b+=.42,row++){
    box(joint,left,right,.0745,.075,b,b+.010);
    for(let x=left+.30+(row%3)*.38;x<right;x+=1.22)box(joint,x,x+.009,.0745,.075,b-.41<front?front:b-.41,b);
  }
  batch.floor(wood,ring,5.17);
  for(const x of [left,right])box(ivory,x-.07,x+.07,.05,5.20,front,back);
  for(const [a,b] of [[left,-1.04],[1.04,right]])box(ivory,a,b,.075,5.19,front,front+.08);
  box(ivory,left,right,3.23,5.19,front,front+.08);
  for(const [a,b] of [[left,1.22],[5.70,right]])box(ivory,a,b,.05,5.20,back,back+.12);
  box(ivory,1.22,5.70,2.68,5.20,back,back+.12);
  // The dining-room transom above the side return has a dark frame and deep reveals.
  for(let x=1.12;x<right-.65;x+=1.18){
    box(m.glass,x,x+1.08,2.74,4.13,back-.12,back-.08);
    box(charcoal,x-.035,x+.015,2.70,4.20,back-.15,back-.06);
  }
  for(const h of [2.68,4.14])box(charcoal,.97,right-.25,h,h+.095,back-.19,back-.06);
  for(let x=left+.18;x<right;x+=2.45)box(charcoal,x,x+.10,5.00,5.18,front,back);
  const leftGlazing=wall(plan(left,front),plan(left,back));
  for(let i=0;i<4;i++){
    const a=.38+i*2.03;
    leftGlazing.panel(m.glass,a,a+1.76,.90,3.68,.085);
    leftGlazing.box(wood,a+.83,a+.87,.9,3.68,.08,.11);
  }
  for(const [a,b] of benches){
    box(wood,a,b,.08,.43,front+.20,front+.94);
    box(seat,a,b,.43,.56,front+.20,front+.93);
    box(seat,a,b,.54,1.11,front+.14,front+.32);
  }
  const post=(mat,x,b,y0,y1,r)=>{
    const [cx,cz]=plan(x,b);
    turned(batch,mat,cx,cz,[[y0,r],[y1,r]],12);
  };
  function stool(x,b){
    box(wood,x-.21,x+.21,.72,.79,b-.20,b+.20);
    for(const dx of [-.166,.166])for(const db of [-.151,.151])
      box(mahogany,x+dx-.025,x+dx+.025,.075,.73,b+db-.025,b+db+.025);
    for(const db of [-.15,.15])box(mahogany,x-.17,x+.17,.28,.31,b+db-.024,b+db+.024);
  }
  for(const x of frontSeats)stool(x,faceAt(x)-.42);
  for(const b of sideSeats)stool(corner[0]+.44,b);
  for(const [x,b] of tables){
    post(steel,x,b,.08,.92,.06);
    box(wood,x-.49,x+.49,.92,1.0,b-.39,b+.39);
  }
  // Each arm faces the diners. The recess, lit glass and overhanging wood top
  // share the same edge as the stool row and the suspended rack above it.
  function counterArm(start,finish){
    const w=wall(plan(...start),plan(...finish)),n=w.length;
    w.box(charcoal,0,n,.08,.22,-.86,-.08);
    w.box(glass,0,n,.22,1.01,-.80,0);
    w.box(strip,0,n,.965,1.015,.001,.018);
    w.box(steel,0,n,.21,.25,-.79,.023);
    w.box(mahogany,-.04,n+.04,1.018,1.14,-.91,.16);
    w.box(steel,0,n,.25,.278,.13,.17);
    for(let i=.35;i<n;i+=1.22)w.box(steel,i,i+.018,.23,.96,.006,.015);
    for(let i=.16;i<n;i+=.145)w.box(wood,i,i+.065,3.02,3.13,-.88,.45);
    for(const d of [-.91,.46])w.box(wood,0,n,3.0,3.17,d-.04,d+.04);
    for(let i=.44;i<n;i+=2.30){
      w.box(steel,i,i+.022,3.13,5.13,-.58,-.55);
      w.box(lamp,i,i+.073,2.98,3.02,.31,.38);
    }
  }
  counterArm(counterStart,corner);
  counterArm(corner,[corner[0],back-.16]);
  box(ivory,corner[0]-.32,corner[0]+.14,.08,1.16,corner[1]-.13,corner[1]+.28);
  // Bottles and display niches sit in the central service island.
  box(charcoal,-7.38,-.88,.075,1.01,15.74,16.65);
  box(steel,-7.48,-.81,1.01,1.09,15.65,16.69);
  const bottleColors=['#737c52','#a37543','#bca880','#537159'].map(c=>solid(c,.32));
  for(let tier=0;tier<3;tier++){
    const h=1.10+tier*.47;
    box(wood,-6.85,-2.18,h,h+.06,16.19,16.6);
    for(let j=0;j<23;j++){
      const x=-6.70+j*.20,[cx,cz]=plan(x,16.39),height=.24+.08*Math.sin(j*5.3+tier);
      turned(batch,bottleColors[(j+2*tier)%4],cx,cz,[[h+.061,.048],[h+height,.05],[h+height+.034,.024],[h+height+.09,.02]],8);
    }
  }
  for(const x of [-7.30,-4.15,-.94])box(ivory,x,x+.17,1.09,3.13,15.84,16.62);
  // The steel display holds glass shelves and a tall spray of orange flowers.
  box(steel,-2.43,-.60,1.12,1.63,15.42,16.54);
  box(ivory,-2.48,-.56,1.63,1.68,15.40,16.56);
  const pot=solid('#7e6947',.37),foliage=solid('#426548'),petal=solid('#d46832');
  const point=(x,b,h)=>{const [u,v]=plan(x,b);return [u,h,v];};
  const [cx,cz]=plan(-1.57,15.83);
  turned(batch,pot,cx,cz,[[1.68,.17],[1.99,.23],[2.02,.20]],16);
  for(let i=0;i<37;i++){
    const angle=i*2.40,spread=.22+.40*(i%5)/4,h=2.25+.53*(i%7)/6;
    const stem=point(-1.57,15.83,1.96);
    const at=(along,height,side=0)=>point(-1.57+spread*along*Math.cos(angle)-side*Math.sin(angle),
      15.83+spread*along*Math.sin(angle)+side*Math.cos(angle),height);
    beam(batch,foliage,stem,at(1,h),.012);
    batch.quad(foliage,at(.34,2.10),at(.80,h-.04,-.066),at(1.32,h+.12),at(.84,h-.03,.068));
    if(i%3===0)for(let j=0;j<5;j++){
      const a=angle+j*2*Math.PI/5,v=point(-1.57+spread*Math.cos(angle)+.09*Math.cos(a),
        15.83+spread*Math.sin(angle)+.09*Math.sin(a),h+.08);
      batch.quad(petal,at(1,h-.03),at(1.04,h+.03,.032),v,at(.95,h+.04,-.027));
    }
  }
  for(const x of [-11.5,-6.3,-1.1,4.1]){
    post(charcoal,x,12.32,4.05,5.16,.016);
    const [cx,cz]=plan(x,12.32);
    turned(batch,lamp,cx,cz,[[3.56,.22],[4.05,.22],[4.07,.01]],12);
  }
}
