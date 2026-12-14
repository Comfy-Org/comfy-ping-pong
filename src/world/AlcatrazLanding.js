// OSM 91913158, 314191289, 1420095188 and associated railings, checked
// against the NPS embarkation site plan. Heights and furnishings estimated
// from the August 2024 Embarcadero panorama and the NPS visitor-area photo.
import * as THREE from 'three';
import {GroundSunMask} from './GroundSunMask.js';
import {pierPoint as xy} from './PierOne.js';
import {allowFootprint} from './WalkableFootprint.js';
import {facadeLettering} from './FacadeLettering.js';
import {beam} from './WaterfrontFixtures.js';
import {curbLantern} from './PierBulkhead.js';
import plan from './AlcatrazLandingPlan.json';

const deck=[[-1327.8,-48.9],[-1357.32,-57.22],plan.building[0],plan.building[2],
  plan.building[3],plan.building[4],[-1406.8,-14.3],[-1330.4,13.1],
  [-1317.7,-19.6],[-1313.1,-30.8],[-1327.8,-34.5]];
const publicCourt=[[-1328.65,-50.2],[-1356.85,-57.4],plan.building[0],plan.building[2],
  plan.building[3],plan.building[4],[-1405.9,-14.55],[-1344.2,7.96],
  [-1343.19,6.47],[-1332.79,-17.01],[-1327.19,-34.3],[-1326.49,-44.01]];
// Use the inland face of the float access as the end of the public walk.
const quay=[[-1406.8,-14.3],[-1330.4,13.1]];
const booth=plan.ticketBooth,fly=plan.canopy;
const lantern=[-1347.41,-56.80],bin=[-1346.98,-58.01];
const blend=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
const posts=Array.from({length:6},(_,i)=>blend(blend(fly[0],fly[1],.50),blend(fly[2],fly[4],.50),i/5));
const tables=[[-1382.51,-40.29],[-1376.47,-38.15],[-1385.19,-41.33],[-1372.54,-36.84],
  [-1367.7,-17.5],[-1371.6,-18.9],[-1375.5,-20.3],[-1379.4,-21.7],
  [-1374.7,-10.1],[-1386.6,-14.6],[-1361.0,-1.7],[-1356.8,-.15],[-1353.2,1.2]];
const exhibit=[-1361.35,-19.25];
const signs=[[-1344.8,-46.9],[-1340.0,-43.6],[-1354.8,-45.6]];
const zone={id:'alcatraz-landing',name:'Pier 33 · Alcatraz Landing'};
export function landingZone(u,v){
  if(u< -1465 || u> -1327.95 || v>13.4 || v< -15.39+(u+1179.97)*.32-54)return null;
  return zone;
}
export function allowAlcatrazLanding(extend,colliders){
  allowFootprint(publicCourt.map(xy),extend,.23,.34);
  function block(a,b,r,name){
    const [x,z]=xy(a),[endX,endZ]=xy(b);
    colliders.push({name,minX:Math.min(x,endX)-r,maxX:Math.max(x,endX)+r,
      minZ:Math.min(z,endZ)-r,maxZ:Math.max(z,endZ)+r});
  }
  function barrier(a,b){
    const count=Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/1.4);
    for(let j=0;j<count;j++)block(blend(a,b,j/count),blend(a,b,(j+1)/count),.065,'Alcatraz Landing railing');
  }
  for(const ring of [...plan.fences,quay])for(let j=1;j<ring.length;j++)barrier(ring[j-1],ring[j]);
  for(let i=0;i<booth.length;i++)barrier(booth[i],booth[(i+1)%booth.length]);
  for(const p of posts)block(p,p,.14,'Canopy column');
  for(const p of tables)block([p[0]-.69,p[1]-.22],[p[0]+.69,p[1]+.22],.47,'Landing picnic table');
  for(const p of signs)block(p,p,.30,'Visitor sign');
  block(exhibit,exhibit,.50,'Island exhibit');
  block(lantern,lantern,.23,'Landing curb lantern');block(bin,bin,.42,'Landing waste basket');
}

function canopy(batch,wall,m){
  const centre=wall(xy(posts[0]),xy(posts.at(-1)));
  const length=centre.length,halfSpan=5.08;
  // Six branched centre columns support a tensioned fabric roof.
  const h=(along,d)=>4.41+.46*(d/halfSpan)**2-.32*Math.sin(along*Math.PI*5/length)**2;
  const at=(s,d)=>centre.point(s,h(s,d),d);
  for(const [i,p] of posts.entries()){
    const [x,z]=xy(p),post=wall([x,z],[x+centre.tx,z+centre.tz]);
    post.box(m.white,-.12,.12,.06,3.32,-.12,.12);
    for(const side of [-1,1])for(const dir of [-1,1]){
      const s=Math.max(0,Math.min(length,length*i/5+dir*1.7));
      beam(batch,m.white,post.point(0,2.75,0),at(s,side*4.68),.083);
    }
  }
  for(let i=0;i<30;i++){
    const a=length*i/30,b=length*(i+1)/30;
    for(let j=0;j<6;j++){
      const d=-halfSpan+2*halfSpan*j/6,e=d+2*halfSpan/6;
      batch.quad(m.fabric,at(a,d),at(b,d),at(b,e),at(a,e));
    }
    for(const edge of [-halfSpan,halfSpan])beam(batch,m.white,at(a,edge),at(b,edge),.078);
  }
  for(let i=0;i<=5;i++)beam(batch,m.white,at(length*i/5,-halfSpan),at(length*i/5,halfSpan),.095);
}

function courtPavement(concrete){
  const origin=xy([-1410,-62]),size=[100,80],scale=8;
  const canvas=document.createElement('canvas');
  canvas.width=size[0]*scale;canvas.height=size[1]*scale;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#000';ctx.fillRect(0,0,canvas.width,canvas.height);
  function shade(ring,height,strength){
    ctx.fillStyle='rgb('+strength+' '+strength+' '+strength+')';
    ctx.beginPath();
    ring.forEach(([u,v],i)=>{
      const x=(u+1410-.73*height)*scale,y=canvas.height-(v+62+.35*height)*scale;
      if(i)ctx.lineTo(x,y);else ctx.moveTo(x,y);
    });
    ctx.closePath();ctx.fill();
  }
  shade(fly,4.6,212);shade(booth,2.9,228);
  for(const [u,v] of tables)shade([[-.72,-.99],[1.12,-.32],[.72,.99],[-1.12,.32]].map(([x,y])=>[u+x,v+y]),.8,187);
  const axis=(u,v)=>xy([-1410+u,-62+v]).map((x,i)=>x-origin[i]);
  const mask=new GroundSunMask(new THREE.CanvasTexture(canvas),{origin,axisU:axis(1,0),axisV:axis(0,1),size,
    throwPerMetre:[0,0],referenceHeight:.057,shade:[.46,.52,.62]});
  return mask.apply(concrete.clone(),[1,0,0]);
}

// Two silver posts carry an orientation panel at the approach to the canopy.
// The island illustration is schematic; the NPS photograph establishes the sign type.
function islandExhibit(w,parent,m){
  const canvas=document.createElement('canvas');canvas.width=384;canvas.height=512;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#343d42';ctx.fillRect(0,0,384,512);
  ctx.fillStyle='#277f8a';ctx.fillRect(0,0,384,58);
  ctx.textAlign='center';ctx.fillStyle='#f4f1e5';ctx.font='bold 33px Georgia';
  ctx.fillText('A L C A T R A Z',192,42);
  for(const [i,label] of ['ISLAND MAP','VISITOR INFORMATION','FERRY LANDING'].entries()){
    ctx.fillStyle='#a53c4c';ctx.fillRect(12,74+i*32,360,26);
    ctx.fillStyle='#fff';ctx.font='15px Arial';ctx.fillText(label,192,92+i*32);
  }
  ctx.save();ctx.translate(192,325);ctx.rotate(-.56);
  ctx.beginPath();
  for(const [i,[x,y]] of [[-153,11],[-131,-28],[-87,-52],[-20,-67],[93,-58],[151,-30],[146,9],[101,44],
    [19,63],[-57,58],[-126,41]].entries()){if(i)ctx.lineTo(x,y);else ctx.moveTo(x,y);}
  ctx.closePath();ctx.fillStyle='#acb99c';ctx.fill();ctx.strokeStyle='#e6dbc4';ctx.lineWidth=8;ctx.stroke();
  ctx.strokeStyle='#dcd2aa';ctx.lineWidth=5;
  ctx.beginPath();ctx.moveTo(-125,26);ctx.bezierCurveTo(-65,-48,54,46,132,-20);ctx.stroke();
  for(const [x,y,a,b] of [[-48,-22,85,29],[-92,-7,33,16],[60,-35,40,21],[39,21,33,19],[-22,32,23,12]]){
    ctx.fillStyle='#6c756e';ctx.fillRect(x+4,y+5,a,b);ctx.fillStyle='#ded7bb';ctx.fillRect(x,y,a,b);
  }
  ctx.restore();
  const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=8;
  const face=new THREE.Mesh(new THREE.PlaneGeometry(1.34,1.88),new THREE.MeshBasicMaterial({map}));
  face.position.fromArray(w.point(0,1.62,.068));face.rotation.y=-Math.atan2(w.tz,w.tx);parent.add(face);
  w.box(m.steel,-.71,.71,.64,2.60,-.07,.060);
  for(const u of [-.72,.72])w.box(m.rail,u-.040,u+.04,.06,2.66,-.075,.075);
}

export function buildAlcatrazLanding(batch,ground,wall,solid,parent,concrete,paint){
  const m={white:paint,steel:solid('#69777b'),navy:solid('#304d77'),fabric:solid('#e2dfca'),
    wood:solid('#a97947'),roof:solid('#746b55'),glass:solid('#516268'),rail:solid('#a0a4a1')};
  m.fabric.emissive.set('#a09e90');m.fabric.emissiveIntensity=.43;
  ground.floor(courtPavement(concrete),deck.map(xy),.057);
  const quayWall=wall(...quay.map(xy));quayWall.box(m.steel,0,quayWall.length,-2.25,.054,-.10,.1);
  function railing(a,b,banner){
    const w=wall(xy(a),xy(b)),n=Math.ceil(w.length/1.8);
    for(let j=0;j<=n;j++){
      const u=w.length*j/n;w.box(m.rail,u-.026,u+.026,.058,1.14,-.03,.03);
    }
    for(const y of [.23,.68,1.12])w.box(m.rail,0,w.length,y,y+.042,-.023,.023);
    if(banner){
      for(let i=0;i<3;i++){
        const a=w.length*i/3+.08,b=w.length*(i+1)/3-.08;
        w.box(i===1?m.white:m.navy,a,b,.27,1.07,-.035,.035);
        facadeLettering(parent,w,['ALCATRAZ CITY CRUISES','PIER 33','ALCATRAZ LANDING'][i],(a+b)/2,.68,.045,b-a-.36,.27,i===1?'#28416a':'#ffffff','Arial');
      }
    }
  }
  for(const line of plan.fences)for(let j=1;j<line.length;j++)railing(line[j-1],line[j],line===plan.fences[1]&&j===1);
  railing(...quay,false);
  canopy(batch,wall,m);
  // Three-metre kiosk on the mapped footprint. The roof ridge follows its long axis.
  const kiosk=wall(xy(booth[2]),xy(booth[1])),wide=3.71;
  kiosk.box(m.steel,0,kiosk.length,.06,2.62,-wide,0);
  for(let j=0;j<3;j++){
    const u=(j+.5)*kiosk.length/3;
    kiosk.box(m.glass,u-.96,u+.96,1.04,2.13,.003,.042);
    kiosk.box(m.wood,u-1.1,u+1.1,1.0,1.07,0,.20);
    kiosk.box(m.white,u-.027,u+.027,1.05,2.14,.042,.065);
  }
  for(const d of [-wide-.36,.36]){
    batch.quad(m.roof,kiosk.point(-.34,2.52,d),kiosk.point(kiosk.length+.34,2.52,d),
      kiosk.point(kiosk.length+.34,3.14,-wide/2),kiosk.point(-.34,3.14,-wide/2));
  }
  for(const end of [-.02,kiosk.length+.02]){
    batch.triangle(m.wood,kiosk.point(end,2.52,.33),kiosk.point(end,3.14,-wide/2),kiosk.point(end,2.52,-wide-.33));
  }
  const streetEnd=wall(xy(booth[3]),xy(booth[2]));
  streetEnd.box(m.navy,.17,streetEnd.length-.17,1.92,2.50,0,.05);
  facadeLettering(parent,streetEnd,'TICKETS',streetEnd.length/2,2.22,.065,2.54,.40,'#ffffff','Arial');
  islandExhibit(wall(xy(exhibit),xy([exhibit[0]+1,exhibit[1]+.36])),parent,m);
  kiosk.box(m.navy,.04,kiosk.length-.04,2.17,2.55,-.02,.06);
  facadeLettering(parent,kiosk,'ALCATRAZ  ·  TICKETS',kiosk.length/2,2.36,.068,5.74,.32,'#ffffff','Arial');
  for(const p of tables){
    const [u,v]=p,w=wall(xy(p),xy([u+1,v+.36]));
    for(const [d,y,width] of [[0,.81,.77],[-.66,.46,.30],[.66,.46,.30]]){
      const slats=d===0?5:2;
      for(let j=0;j<slats;j++){
        const edge=d-width/2+width*j/slats;
        w.box(m.wood,-1,1,y-.055,y,edge,edge+width/slats-.012);
      }
    }
    for(const s of [-.67,.67]){
      for(const side of [-1,1])beam(batch,m.steel,w.point(s,.06,side*.68),w.point(s,.78,-side*.28),.085);
      w.box(m.steel,s-.064,s+.064,.34,.41,-.78,.78);
    }
  }
  for(const [i,p] of signs.entries()){
    const w=wall(xy(p),xy([p[0]+1,p[1]+.32]));
    for(const s of [-.40,.40])w.box(m.steel,s-.035,s+.035,.06,2.14,-.045,.045);
    w.box(m.navy,-.47,.47,.51,2.15,-.04,.04);
    facadeLettering(parent,w,['TICKETS','ALCATRAZ','CHECK IN'][i],0,1.84,.052,.83,.18,'#ffffff','Arial');
    for(const y of [1.62,1.54,1.46])w.panel(m.white,-.31,.30,y,y+.018,.052);
  }
  curbLantern(batch,xy(lantern),solid('#486879'),m.fabric,.85);
  const waste=wall(xy(bin),xy([bin[0]+1,bin[1]+.32]));
  waste.box(concrete,-.39,.39,.06,1.15,-.36,.36);
  waste.box(m.steel,-.37,.37,1.14,1.26,-.33,.33);
  waste.panel(m.glass,-.25,.25,.85,1.05,.361);
}
