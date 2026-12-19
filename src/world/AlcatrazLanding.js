// OSM 91913158, 314191289, 1420095188 and associated railings, checked
// against the NPS embarkation site plan. Heights and furnishings estimated
// from the August 2024 Embarcadero panorama and the NPS visitor-area photo.
import * as THREE from 'three';
import {buildLandingPaving} from './AlcatrazLandingPaving.js';
import {GroundSunMask} from './GroundSunMask.js';
import {pierPoint as xy} from './PierOne.js';
import {allowFootprint} from './WalkableFootprint.js';
import {facadeLettering} from './FacadeLettering.js';
import {beam,turned,waterfrontSeatTimber} from './WaterfrontFixtures.js';
import {buildAlcatrazCanopy,canopyColumns,canopyShadowOutline,canopyPoint} from './AlcatrazCanopy.js';
import {buildOrientationSign} from './AlcatrazOrientationSign.js';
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
const booth=plan.ticketBooth;
const lantern=[-1347.41,-56.80],bin=[-1346.98,-58.01];
const blend=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
const tables=[[-1382.51,-40.29],[-1376.47,-38.15],[-1385.19,-41.33],[-1372.54,-36.84],
  [-1367.7,-17.5],[-1371.6,-18.9],[-1375.5,-20.3],[-1379.4,-21.7],
  canopyPoint(28,1.94),canopyPoint(15,1.94),canopyPoint(42.84,8.11),canopyPoint(43.83,5.72),canopyPoint(39.9,7.15),[-1361.0,-1.7],[-1356.8,-.15],[-1353.2,1.2]];
const tableLength=Math.hypot(1,.36);
function tablePoint([u,v],along,depth){
  return [u+(along+.36*depth)/tableLength,v+(.36*along-depth)/tableLength];
}
const exhibit=[canopyPoint(45.148,7.364),canopyPoint(46.357,6.836)];
const parasols=[canopyPoint(15,4.30),canopyPoint(22,-1.98)];
const queueRails=[[9,17],[17.9,24],[30.5,35]].map(([a,b])=>[canopyPoint(a,4.45),canopyPoint(b,4.45)]);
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
  for(const p of canopyColumns)block(p,p,.14,'Canopy column');
  for(const center of tables){
    // Short sections follow the angle of the bench ends beside the aisle.
    for(const start of [-1,0]){
      const corners=[start,start+1].flatMap(s=>[-.81,.81].map(d=>xy(tablePoint(center,s,d))));
      const xs=corners.map(p=>p[0]),zs=corners.map(p=>p[1]);
      colliders.push({name:'Landing picnic table',minX:Math.min(...xs),maxX:Math.max(...xs),
        minZ:Math.min(...zs),maxZ:Math.max(...zs)});
    }
  }
  for(const p of signs)block(p,p,.30,'Visitor sign');
  block(...exhibit,.10,'Island exhibit');
  for(const p of parasols)block(p,p,.21,'Parasol base');
  for(const [a,b] of queueRails)barrier(a,b);
  block(lantern,lantern,.23,'Landing curb lantern');block(bin,bin,.42,'Landing waste basket');
}

function courtSunlight(){
  const origin=xy([-1410,-62]),size=[100,80],scale=12;
  const canvas=document.createElement('canvas');
  canvas.width=size[0]*scale;canvas.height=size[1]*scale;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#000';ctx.fillRect(0,0,canvas.width,canvas.height);
  function shade(ring,height,strength){
    ctx.fillStyle=strength;
    ctx.beginPath();
    ring.forEach(([u,v,h=height],i)=>{
      const x=(u+1410-.73*h)*scale,y=canvas.height-(v+62+.35*h)*scale;
      if(i)ctx.lineTo(x,y);else ctx.moveTo(x,y);
    });
    ctx.closePath();ctx.fill();
  }
  ctx.globalCompositeOperation='lighten';
  shade(canopyShadowOutline,0,'rgb(246 246 0)');shade(booth,2.9,'rgb(228 228 0)');
  for(const center of tables){
    const project=([s,d,h])=>[...tablePoint(center,s,d),h];
    const silhouette=points=>shade(points.map(project),0,'rgb(244 0 0)');
    for(const [d,width,h] of [[0,.77,.81],[-.66,.30,.46],[.66,.30,.46]]){
      silhouette([[-1,d-width/2,h],[1,d-width/2,h],[1,d+width/2,h],[-1,d+width/2,h]]);
    }
    for(const s of [-.67,.67]){
      silhouette([[s,-.793,.262],[s,.793,.262],[s,.793,.415],[s,-.793,.415]]);
      for(const side of [-1,1])
        silhouette([[s,side*.60,.057],[s,side*.45,.057],[s,side*.16,.724],[s,side*.31,.724]]);
    }
  }
  for(const [u,v] of parasols)shade(Array.from({length:8},(_,i)=>
    [u+1.45*Math.cos(i*Math.PI/4),v+1.45*Math.sin(i*Math.PI/4)]),2.4,'rgb(225 225 0)');
  function panelShadow([a,b],bottom,top){
    shade([[...a,bottom],[...b,bottom],[...b,top],[...a,top]],0,'rgb(246 0 0)');
  }
  panelShadow(exhibit,.86,2.81);
  for(const [u,v] of exhibit)panelShadow([[u-.06,v],[u+.06,v]],.057,2.92);
  for(const rail of queueRails)panelShadow(rail,.27,1.08);
  // Blue stores short-range contact occlusion for paving only. Keep it
  // separate from the red cast shadows and the green furniture receiver.
  function contact([u,v],rx,ry,strength){
    ctx.save();ctx.globalCompositeOperation='screen';
    ctx.translate((u+1410)*scale,canvas.height-(v+62)*scale);
    ctx.rotate(-Math.atan(.36));ctx.scale(rx*scale,ry*scale);
    const falloff=ctx.createRadialGradient(0,0,0,0,0,1);
    falloff.addColorStop(0,'rgba(115,0,255,'+strength+')');
    falloff.addColorStop(.42,'rgba(115,0,255,'+(strength*.70)+')');
    falloff.addColorStop(1,'rgba(115,0,255,0)');
    ctx.fillStyle=falloff;ctx.fillRect(-1,-1,2,2);ctx.restore();
  }
  for(const center of tables){
    contact(center,1.13,.83,.44);
    for(const s of [-.67,.67])for(const d of [-.53,.53])
      contact(tablePoint(center,s,d),.26,.28,1);
  }
  for(const p of canopyColumns){
    panelShadow([[p[0]-.095,p[1]],[p[0]+.095,p[1]]],.057,3.14);
    contact(p,.36,.36,1);
  }
  for(const p of exhibit)contact(p,.26,.26,1);
  for(const p of parasols)contact(p,.45,.45,1);
  for(const rail of queueRails)for(const p of rail)contact(p,.35,.43,.95);
  for(const [u,v] of signs)for(const dx of [-.40,.40])
    contact([u+dx/Math.hypot(1,.32),v+.32*dx/Math.hypot(1,.32)],.17,.20,.95);
  contact(lantern,.51,.51,1);contact(bin,.69,.65,1);
  const binCorners=[[-.37,-.34],[.37,-.34],[.37,.34],[-.37,.34]].map(([a,b])=>tablePoint(bin,a,b));
  shade(binCorners,1.16,'rgb(230 0 0)');
  for(let i=0;i<4;i++)panelShadow([binCorners[i],binCorners[(i+1)%4]],.06,1.16);
  const [lx,lv]=lantern;
  for(const [width,lo,hi] of [[.19,.06,.96],[.073,.96,5.17],[.17,5.17,5.70]])
    panelShadow([[lx-width,lv],[lx+width,lv]],lo,hi);
  const axis=(u,v)=>xy([-1410+u,-62+v]).map((x,i)=>x-origin[i]);
  const mask=new THREE.CanvasTexture(canvas);
  const frame={origin,axisU:axis(1,0),axisV:axis(0,1),size,throwPerMetre:[-.73,.35],referenceHeight:.057};
  return {furniture:new GroundSunMask(mask,{...frame,shade:[.35,.41,.52]}),
    paving:new GroundSunMask(mask,{...frame,shade:[.07,.09,.14]})};
}

// Three broad tabletop boards and single-plank seats are visible in the NPS
// visitor-court photograph. Section sizes and bolt positions are estimates.
function picnicTable(batch,w,wood,frame,bolts){
  function plank(center,top,width,material){
    const half=width/2,base=top-.045,bevel=.0035;
    const section=[[-half,base+bevel],[-half+bevel,base],[half-bevel,base],[half,base+bevel],
      [half,top-bevel],[half-bevel,top],[-half+bevel,top],[-half,top-bevel]];
    const point=(end,[d,y])=>w.point(end,y,center+d);
    for(let i=0;i<section.length;i++){
      const a=section[i],b=section[(i+1)%section.length];
      batch.quad(material,point(-1,a),point(1,a),point(1,b),point(-1,b));
    }
    for(const end of [-1,1]){
      for(let i=1;i<section.length-1;i++)
        batch.triangle(material,point(end,section[0]),point(end,section[i]),point(end,section[i+1]));
    }
  }
  const width=(.77-.008)/3;
  for(let i=0;i<3;i++)plank((i-1)*(width+.004),.81,width,wood[i]);
  for(const side of [-1,1])plank(side*.66,.46,.30,wood[side===1?1:0]);

  // Flat-cut feet and heads keep the black legs below the tabletop.
  for(const station of [-.67,.67]){
    for(const side of [-1,1]){
      const corners=[[.057,.60],[.057,.45],[.724,.16],[.724,.31]];
      const at=(along,[y,d])=>w.point(station+along,y,side*d);
      for(let i=0;i<4;i++){
        const a=corners[i],b=corners[(i+1)%4];
        batch.quad(frame,at(-.052,a),at(.052,a),at(.052,b),at(-.052,b));
      }
      for(const along of [-.052,.052])batch.quad(frame,...corners.map(q=>at(along,q)));
    }
    w.box(frame,station-.068,station+.068,.678,.765,-.34,.34);
    w.box(frame,station-.078,station+.078,.262,.415,-.793,.793);
    for(const d of [-.46,-.38,.38,.46]){
      const bolt=(i,r,x)=>w.point(station+x,.342+r*Math.sin(i*Math.PI/3),d+r*Math.cos(i*Math.PI/3));
      for(let i=0;i<6;i++)batch.triangle(bolts,bolt(i,.012,Math.sign(station)*.079),
        bolt(i+1,.012,Math.sign(station)*.079),bolt(0,0,Math.sign(station)*.083));
    }
  }
  w.box(frame,-.67,.67,.248,.324,-.047,.047);
}

// The August 2024 curb view shows a pale aggregate body and dark openings
// in the sloping hood. The unseen sides repeat the visible casting.
function landingWasteBin(batch,w,solid){
  const stone=solid('#f6f3e5',.93);
  const chip=new THREE.TextureLoader().load(new URL('./textures/rincon-terrazzo-chip.webp',import.meta.url).href);
  chip.colorSpace=THREE.SRGBColorSpace;chip.wrapS=chip.wrapT=THREE.RepeatWrapping;
  chip.repeat.set(1.8,1.8);chip.anisotropy=4;
  stone.map=stone.bumpMap=chip;stone.bumpScale=.0035;
  stone.userData={wallTiling:true,wallBasis:[w.tx-w.tz,w.tz+w.tx]};
  const lip=solid('#d6d3c7',.82),liner=solid('#343937',.92);
  // Each cross section has clipped corners so both the edge highlights
  // and the shadow inside the openings follow the change in slope.
  const section=(x,z,chamfer)=>[[-x+chamfer,z],[x-chamfer,z],[x,z-chamfer],[x,-z+chamfer],
    [x-chamfer,-z],[-x+chamfer,-z],[-x,-z+chamfer],[-x,z-chamfer]];
  function ring(x,z,y){
    return section(x,z,.024).map(([u,d])=>w.point(u,y,d));
  }
  function band(lower,upper,material){
    for(let i=0;i<8;i++){
      const j=(i+1)%8;
      batch.quad(material,lower[i],lower[j],upper[j],upper[i]);
    }
  }
  const plinth=ring(.366,.337,.061),base=ring(.375,.347,.092),rim=ring(.392,.364,.947);
  const lower=ring(.385,.357,.971),upper=ring(.292,.268,1.185),cap=ring(.282,.258,1.222);
  band(plinth,base,lip);band(base,rim,stone);band(rim,lower,lip);
  const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
  for(let i=0;i<8;i++){
    const j=(i+1)%8;
    if(i%2){
      batch.quad(stone,lower[i],lower[j],upper[j],upper[i]);
      continue;
    }
    const opening=[mix(lower[i],lower[j],.116),mix(lower[i],lower[j],.884),
      mix(upper[i],upper[j],.91),mix(upper[i],upper[j],.09)];
    batch.quad(stone,lower[i],opening[0],opening[3],upper[i]);
    batch.quad(stone,opening[1],lower[j],upper[j],opening[2]);
    const inside=opening.map(([x,y,z])=>[w.origin[0]+(x-w.origin[0])*.91,y-.019,w.origin[1]+(z-w.origin[1])*.91]);
    for(let k=0;k<4;k++){
      const n=(k+1)%4;
      batch.quad(lip,opening[k],opening[n],inside[n],inside[k]);
    }
    // A recessed, inward-facing baffle hides the far opening behind each slot.
    const baffle=inside.map(([x,y,z])=>[w.origin[0]+(x-w.origin[0])*.79,y-.028,w.origin[1]+(z-w.origin[1])*.79]);
    for(let k=0;k<4;k++){
      const n=(k+1)%4;
      batch.quad(liner,inside[k],inside[n],baffle[n],baffle[k]);
    }
    batch.quad(liner,...baffle);
  }
  band(upper,cap,lip);
  for(let i=1;i<7;i++)batch.triangle(lip,cap[0],cap[i],cap[i+1]);
}

function visitorQueue(batch,wall,parent,m){
  for(const p of parasols){
    const [x,z]=xy(p),peak=[x,2.71,z],base=[x,2.32,z];
    turned(batch,m.steel,x,z,[[.057,.22],[.11,.22],[.14,.032],[2.71,.032]],10);
    const edge=i=>[x+1.45*Math.cos(i*Math.PI/4),2.38,z+1.45*Math.sin(i*Math.PI/4)];
    for(let i=0;i<8;i++){
      batch.triangle(m.parasol,peak,edge(i),edge(i+1));
      beam(batch,m.steel,base,edge(i),.018);
    }
  }
  for(const [i,[a,b]] of queueRails.entries()){
    const w=wall(xy(a),xy(b));
    for(const u of [.05,w.length-.05]){
      w.box(m.steel,u-.14,u+.14,.059,.10,-.27,.27);
      w.box(m.rail,u-.023,u+.023,.09,1.12,-.023,.023);
    }
    w.box(m.rail,0,w.length,1.09,1.135,-.028,.028);
    w.box(m.banner,.10,w.length-.10,.27,1.08,-.015,.015);
    facadeLettering(parent,w,['ALCATRAZ ISLAND','DEPARTURES','ALCATRAZ CRUISES'][i],w.length/2,.73,.026,
      Math.min(3.2,w.length-.4),.29,'#f3f6d9','Arial');
    w.panel(m.white,.12,w.length-.12,.32,.34,.021);
  }
}

export function buildAlcatrazLanding(batch,ground,wall,solid,parent,concrete,paint,curb){
  const m={white:paint,steel:solid('#69777b'),navy:solid('#304d77'),fabric:solid('#f1eee1'),
    parasol:solid('#43434b'),banner:solid('#708744'),wood:solid('#b4834c'),roof:solid('#746b55'),glass:solid('#516268'),rail:solid('#bec5c8',.48)};
  m.fabric.emissive.set('#c2bfb2');m.fabric.emissiveIntensity=.57;
  m.rail.emissive.set('#676f76');m.rail.emissiveIntensity=.34;
  const {furniture:sunlight,paving:pavingLight}=courtSunlight();
  sunlight.apply(m.wood,[0,1,0]);
  // Street View shows slab joints at the entry. The NPS court photograph
  // shows exposed aggregate at the tables. The joint behind the kiosk is estimated.
  const northJoint=blend(deck[5],deck[6],.34),southJoint=blend(deck[7],deck[8],.70);
  const entry=[...deck.slice(0,6),northJoint,southJoint,...deck.slice(8)];
  const picnicCourt=[northJoint,deck[6],deck[7],southJoint];
  const aggregate=new THREE.TextureLoader().load(new URL('./textures/herb-caen-asphalt.webp',import.meta.url).href);
  aggregate.colorSpace=THREE.SRGBColorSpace;aggregate.wrapS=aggregate.wrapT=THREE.RepeatWrapping;
  aggregate.repeat.setScalar(.63);aggregate.anisotropy=8;
  const asphalt=solid('#fcf7ef');asphalt.map=aggregate;
  asphalt.emissive.set('#8b8075');asphalt.emissiveIntensity=.42;
  asphalt.userData.groundTiling=true;
  ground.floor(pavingLight.apply(concrete.clone(),[1,0,0]),entry.map(xy),.057);
  ground.floor(pavingLight.apply(asphalt,[.93,0,.07]),picnicCourt.map(xy),.057);
  buildLandingPaving(parent,pavingLight,entry,curb);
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
  buildAlcatrazCanopy(batch,m);
  visitorQueue(batch,wall,parent,m);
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
  buildOrientationSign(batch,wall(...exhibit.map(xy)),parent,m);
  kiosk.box(m.navy,.04,kiosk.length-.04,2.17,2.55,-.02,.06);
  facadeLettering(parent,kiosk,'ALCATRAZ  ·  TICKETS',kiosk.length/2,2.36,.068,5.74,.32,'#ffffff','Arial');
  const tableWood=waterfrontSeatTimber(solid);
  for(const wood of tableWood)sunlight.apply(wood,[0,1,0]);
  const tableFrame=sunlight.apply(solid('#292927',.76),[0,1,0]);
  const bolts=sunlight.apply(solid('#777773',.46),[0,1,0]);
  const tablePoses=tables.map(([u,v])=>{
    const [x,z]=xy([u,v]),[ax,az]=xy(tablePoint([u,v],1,0));
    return new THREE.Matrix4().makeRotationY(-Math.atan2(az-z,ax-x)).setPosition(x,0,z);
  });
  batch.instanceFixture(parent,'Alcatraz Landing picnic tables',tablePoses,
    (parts,frame)=>picnicTable(parts,frame,tableWood,tableFrame,bolts));
  for(const [i,p] of signs.entries()){
    const w=wall(xy(p),xy([p[0]+1,p[1]+.32]));
    for(const s of [-.40,.40])w.box(m.steel,s-.035,s+.035,.06,2.14,-.045,.045);
    w.box(m.navy,-.47,.47,.51,2.15,-.04,.04);
    facadeLettering(parent,w,['TICKETS','ALCATRAZ','CHECK IN'][i],0,1.84,.052,.83,.18,'#ffffff','Arial');
    for(const y of [1.62,1.54,1.46])w.panel(m.white,-.31,.30,y,y+.018,.052);
  }
  curbLantern(batch,xy(lantern),solid('#486879'),m.fabric,.85);
  const waste=wall(xy(bin),xy([bin[0]+1,bin[1]+.32]));
  landingWasteBin(batch,waste,solid);
}
