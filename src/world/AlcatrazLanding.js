// OSM 91913158, 314191289, 1420095188 and associated railings, checked
// against the NPS embarkation site plan. Heights and furnishings estimated
// from the August 2024 Embarcadero panorama and the NPS visitor-area photo.
import * as THREE from 'three';
import {RoomReflectionProbe} from './RoomReflectionProbe.js';
import {landingFerry,floatHead,floatTip} from './LandingFerry.js';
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
const counterDepth=.18;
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
  function barrier(a,b,padding=.065){
    const count=Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/1.4);
    for(let j=0;j<count;j++)block(blend(a,b,j/count),blend(a,b,(j+1)/count),padding,'Alcatraz Landing railing');
  }
  for(const ring of [...plan.fences,quay])for(let j=1;j<ring.length;j++)barrier(ring[j-1],ring[j]);
  // The two serving ledges project past the walls at torso height.
  // Allow 2 cm at the angled corners where the axis-aligned boxes meet.
  for(let i=0;i<booth.length;i++){
    barrier(booth[i],booth[(i+1)%booth.length],i===1 || i===2 ? counterDepth+.02 : .07);
  }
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

function courtSunlight(wing31){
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
  // Project the two angled court walls onto the same receiver as the
  // tables. Close the end at the shed and follow the actual plan kink.
  const rear=plan.building.slice(2,5);
  shade([...rear,...rear.slice().reverse().map(([u,v])=>[u,v,11.23])],.057,'rgb(211 211 0)');
  // Cast the opposite Pier 31 wing across the service court. Include
  // the return so the shadow follows the parapet around the corner.
  const south=wing31.slice(0,3);
  shade([...south,...south.slice().reverse().map(([u,v])=>[u,v,11.17])],.057,'rgb(211 211 0)');
  shade(canopyShadowOutline,0,'rgb(246 246 0)');
  // Expand the wall polygon to the edges of the projecting roof.
  const roof=booth.map(([u,v],i)=>{
    const p=booth[(i+1)%4],q=booth[(i+3)%4];
    const a=eave/Math.hypot(p[0]-u,p[1]-v),b=eave/Math.hypot(q[0]-u,q[1]-v);
    return [u+a*(u-p[0])+b*(u-q[0]),v+a*(v-p[1])+b*(v-q[1])];
  });
  shade(roof,fascia,'rgb(228 228 0)');
  for(let i=0;i<4;i++){
    const j=(i+1)%4;
    shade([booth[i],booth[j],[...roof[j],soffit],[...roof[i],soffit]],.06,'rgb(228 228 0)');
  }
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
  for(let i=0;i<booth.length;i++){
    const a=booth[i],b=booth[(i+1)%4],n=Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/.23);
    for(let j=0;j<n;j++)contact(blend(a,b,j/n),.34,.34,.64);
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
    // Translucent sailcloth lets more daylight through than the kiosk.
    boarding:new GroundSunMask(mask,{...frame,shade:[.35,.38,.42]}),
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
    facadeLettering(parent,w,['ALCATRAZ ISLAND','DEPARTURES','BOARDING'][i],w.length/2,.73,.026,
      Math.min(3.2,w.length-.4),.29,'#f3f6d9','Arial');
    w.panel(m.white,.12,w.length-.12,.32,.34,.021);
  }
}

// NPS embarkation EIS photo 11 and the Chronicle's August 2020 end view.
// Keep the mapped wall line. The overhang, pitch and glazing depths are
// estimated from the counter and the width of the street-facing end.
const eave=.78,soffit=2.48,fascia=2.99;
function ticketOffice(batch,wall,solid,parent){
  const w=wall(xy(booth[2]),xy(booth[1])),len=w.length;
  // Square the two returns to the counter. The mapped corners differ
  // by a few centimetres, enough to detach the ribs from the cladding.
  const width=Math.hypot(booth[3][0]-booth[2][0],booth[3][1]-booth[2][1]);
  const [ex,,ez]=w.point(0,0,-width);
  const end=wall([ex,ez],w.origin);
  const point=(x,d,h)=>w.point(x,h,d);
  const bronze=solid('#403d3b',.48),cap=solid('#746f6d',.43),dark=solid('#222327');
  const teal=solid('#365954'),edge=solid('#507a73',.42),sash=solid('#433432',.48);
  const metal=solid('#9fa2a1',.37);
  const sheet=new THREE.TextureLoader().load(new URL('./textures/bay-stop-aluminium.webp',import.meta.url).href);
  sheet.wrapS=sheet.wrapT=THREE.RepeatWrapping;
  sheet.repeat.set(.55,.55);
  sheet.colorSpace=THREE.SRGBColorSpace;
  sheet.anisotropy=4;
  const basis=[w.tx-w.tz,w.tz+w.tx];
  for(const material of [bronze,metal,teal]){
    material.map=sheet;
    material.userData={wallTiling:true,wallBasis:basis};
  }
  cap.map=sheet;
  cap.userData.groundTiling=true;

  // Capture from the game looking over the counter at the Pier 31 shed.
  const probe=new RoomReflectionProbe(new URL('./textures/landing-ticket-reflection.webp',import.meta.url).href,{
    origin:w.origin,axis:[w.tx,w.tz],capture:[len/2,1.65,.42],min:[-16,0,-.22],max:[24,10,26],
  });
  const glass=probe.apply(solid('#283239',.27),{strength:.83,normalWeight:.64,blur:.45});
  // The photo shows a dark fold beneath the hip flashing and a much
  // lighter soffit. Sweep the folds around all four corners in one frame.
  const rim=(d,y)=>[point(-d,d,y),point(len+d,d,y),point(len+d,-width-d,y),point(-d,-width-d,y)];
  let lower=rim(.02,soffit+.058);
  function fold(material,d,y){
    const upper=rim(d,y);
    for(let i=0;i<4;i++){
      const j=(i+1)%4;
      batch.quad(material,lower[i],lower[j],upper[j],upper[i]);
    }
    lower=upper;
  }
  fold(metal,eave-.065,soffit+.058);
  fold(dark,eave-.065,soffit);
  fold(bronze,eave,soffit);
  fold(bronze,eave,fascia-.096);
  fold(dark,eave-.045,fascia-.096);
  fold(dark,eave-.045,fascia-.038);
  fold(metal,eave+.012,fascia-.038);
  fold(cap,eave+.012,fascia);
  fold(cap,eave,fascia);
  const labelY=(soffit+fascia-.096)/2;

  // Four standing-seam planes. Clip the ribs to the hips, then cover
  // their ends with the same raised section as the short ridge.
  const left=-eave,right=len+eave,mid=-width/2,run=width/2+eave;
  // The short end is foreshortened from the queue. Leave enough rise
  // for the seam tops to show above the drip edge at walking height.
  const a=left+run,b=right-run,peak=fascia+.96;
  const ridgeL=point(a,mid,peak),ridgeR=point(b,mid,peak);
  beam(batch,bronze,ridgeL,ridgeR,.094);
  function ribs(start,finish,at){
    const n=Math.round((finish-start)/.65);
    for(let i=1;i<n;i++){
      const t=i*(finish-start)/n;
      const rise=Math.min(t,finish-start-t,run);
      beam(batch,cap,at(start+t,0,fascia),at(start+t,rise,fascia+(peak-fascia)*rise/run),.045);
    }
  }
  for(const sign of [-1,1]){
    const x=sign<0?left:right,d=mid+sign*run,tip=sign<0?ridgeL:ridgeR;
    batch.quad(cap,point(left,d,fascia),point(right,d,fascia),ridgeR,ridgeL);
    batch.triangle(cap,point(x,eave,fascia),point(x,-width-eave,fascia),tip);
    for(const side of [-1,1])beam(batch,bronze,point(x,mid+side*run,fascia),tip,.078);
    ribs(left,right,(u,t,y)=>point(u,d-sign*t,y));
    ribs(-width-eave,eave,(v,t,y)=>point(x-sign*t,v,y));
  }

  // Recess the glazing into the shell. Leave the corner open behind
  // both banks so the two views share one continuous deep window reveal.
  w.box(dark,.045,len-.045,.057,.176,-width+.045,-.045);
  w.box(teal,0,len,.176,.94,-width,0);
  w.box(dark,0,len,.94,.963,-width,.035);
  w.box(edge,-counterDepth,len+.044,.963,1.047,-width-.045,counterDepth);
  w.box(metal,-.155,len+.022,1.047,1.061,-width-.024,.16);
  w.box(dark,-.028,len+.028,2.396,soffit+.062,-width-.028,.026);
  w.box(bronze,.85,len-.14,1.061,2.396,-width+.13,-.88);
  w.box(dark,.8,len-.14,1.061,1.31,-width+.13,-.83);
  w.box(dark,len/2-.05,len/2+.05,1.061,2.396,-.88,-.29);
  w.box(teal,.13,len,1.061,2.396,-width,-width+.13);
  w.box(teal,len-.14,len,1.061,2.396,-width+.13,-.29);

  // Vertical metal pans below the sill continue around the closed
  // sides. The raised folds share the wall line at the bottom of each rib.
  function siding(face,span,count,fullHeight=false){
    for(let j=1;j<count;j++){
      const x=span*j/count;
      face.box(teal,x-.036,x+.036,.176,.94,0,.031);
      if(fullHeight)face.box(teal,x-.036,x+.036,1.061,2.396,0,.031);
    }
  }
  const [bx,,bz]=w.point(len,0,-width);
  siding(w,len,17);
  siding(end,width,8);
  siding(wall([bx,bz],end.origin),len,17,true);
  siding(wall(xy(booth[1]),[bx,bz]),width,8,true);

  // Two shutter housings over bronze sliding lights, as in the oblique
  // NPS view. Separate tracks let the meeting rails overlap in depth.
  for(const x of [.078,len/2,len-.078]){
    w.box(metal,x-.078,x+.078,1.061,2.396,-.29,.016);
  }
  for(let i=0;i<2;i++){
    const l=i*len/2+(i===0 ? .156 : .078),r=(i+1)*len/2-(i===0 ? .078 : .156);
    w.box(metal,l,r,2.236,2.396,-.24,.016);
    w.box(dark,l,r,2.213,2.236,-.23,.008);
    w.box(sash,l,r,1.061,1.104,-.22,-.064);
    for(let j=0;j<6;j++){
      const a=l+(r-l)*j/6,b=l+(r-l)*(j+1)/6,d=j%2?-.188:-.124;
      w.panel(glass,a,b,1.104,2.213,d);
      for(const x of [a+.018,b-.018])w.box(sash,x-.018,x+.018,1.104,2.213,d-.018,d+.035);
      w.box(sash,a,b,1.91,1.929,d-.01,d+.02);
      w.box(bronze,a,b,1.104,1.162,d-.012,d+.025);
    }
    const letters=facadeLettering(parent,w,i?'TICKETS':'WILL CALL',(l+r)/2,labelY,eave+.01,2.34,.452,'#f4f4eb','Arial');
    letters.material.emissiveMap=letters.material.map;
    letters.material.emissive.set('#87837d');
  }
  // The approach faces the street at right angles to the long counter.
  // Use its own in-game view so the reflection follows that sightline.
  const street=new RoomReflectionProbe(new URL('./textures/landing-ticket-street.webp',import.meta.url).href,{
    origin:end.origin,axis:[end.tx,end.tz],capture:[end.length/2,1.68,.35],
    min:[-10,0,-.31],max:[17,11,23],
  });
  const display=street.apply(solid('#172832',.32),{strength:.64,normalWeight:.62,blur:.55});
  for(const pane of [glass,display]){
    pane.transparent=true;
    pane.opacity=.64;
    pane.depthWrite=false;
    pane.forceSinglePass=true;
  }
  // Retain the broad display opening without the temporary vinyl banner.
  end.panel(display,.13,width-.29,1.142,2.339,-.153);
  end.box(metal,0,.13,1.061,2.396,-.29,.02);
  end.box(metal,.13,width-.29,1.061,1.142,-.21,-.052);
  end.box(sash,.13,width-.29,2.339,2.396,-.2,-.062);
  facadeLettering(parent,end,'TICKETS',width/2,labelY,eave+.02,2.12,.46,'#f4f4eb','Arial');
}

// OSM ways 314191288 and 740486822. The boarding float and its ramp
// are scenery in the slip, beyond the continuous public railing. Freeboard,
// truss depth and guide heights are estimates from the dock photograph.
function boardingFloat(batch,wall,solid,m){
  const hinge=[-1369.33,-.85];
  const ramp=wall(xy(hinge),xy(floatHead)),dock=wall(xy(floatHead),xy(floatTip));
  landingFerry(batch,dock,solid,m);
  const dark=solid('#303437'), tread=solid('#938976'),white=m.white;
  const length=dock.length,level=-1.24,half=3.35;
  dock.box(dark,0,length,-2.48,level-.25,-half,half);
  dock.box(m.steel,0,length,level-.25,level-.06,-half,half);
  dock.box(tread,0,length,level-.06,level,-half+.08,half-.08);
  // A raised central passenger lane separates the two berth edges.
  dock.box(m.steel,0,length-.45,level,level+.14,-1.28,1.28);
  for(const sign of [-1,1]){
    const edge=sign*(half-.22);
    for(const x of [1.54,length-.96]){
      const [u,,v]=dock.point(x,0,edge);
      turned(batch,m.steel,u,v,[[-2.5,.32],[1.57,.32]],12);
      turned(batch,white,u,v,[[1.57,.335],[1.77,.335],[2.02,0]],12);
      turned(batch,dark,u,v,[[level-.07,.49],[level+.23,.49],[level+.23,.33]],12);
    }
    for(const x of [4,9.5,15,20.5]){
      const d=sign*half;
      dock.box(dark,x-.23,x+.23,-2.46,level+.08,d-.14,d+.14);
    }
    for(const [a,b] of [[0,6.2],[9.45,16.7],[19.95,length-.45]]){
      const d=sign*1.2;
      const count=Math.ceil((b-a)/1.65);
      for(let i=0;i<=count;i++){
        const u=a+(b-a)*i/count;
        dock.box(m.rail,u-.034,u+.034,level+.14,level+1.24,d-.04,d+.04);
      }
      for(const h of [.52,.87,1.24])dock.box(m.rail,a,b,level+h-.046,level+h,d-.04,d+.04);
    }
  }
  // Sloping aluminium gangway. Start seaward of the barrier and meet
  // the raised walkway without extending the navigation surface.
  const point=(t,y,d)=>ramp.point(t*ramp.length,THREE.MathUtils.lerp(.057,level+.14,t)+y,d);
  const width=1.19;
  batch.quad(m.rail,point(0,0,-width),point(0,0,width),point(1,0,width),point(1,0,-width));
  batch.quad(dark,point(0,-.26,-width),point(0,-.26,width),point(1,-.26,width),point(1,-.26,-width));
  for(const d of [-width,width]){
    batch.quad(m.steel,point(0,-.26,d),point(1,-.26,d),point(1,0,d),point(0,0,d));
    for(const h of [.055,.59,1.11])beam(batch,m.rail,point(0,h,d),point(1,h,d),h===.59?.042:.092);
    for(let i=0;i<10;i++){
      const a=i/10,b=(i+1)/10;
      beam(batch,m.rail,point(a,i%2?1.08:.08,d),point(b,i%2?.08:1.08,d),.08);
      beam(batch,m.rail,point(b,0,d),point(b,1.11,d),.064);
    }
  }
}

// The boarding photograph shows transverse planks in the queue and
// aggregate around the picnic tables. Estimate the deck limits from
// the canopy column rows. Keep all five faces flush with the approach.
function boardingCourt(ground,wall,solid,mask,court,aggregate){
  const span=wall(xy(canopyPoint(0,0)),xy(canopyPoint(37,0)));
  const {tx,tz,origin:[x,z]}=span;
  const boards=new THREE.TextureLoader().load(new URL('./textures/pier-39-deck-boards.webp',import.meta.url).href);
  boards.wrapS=boards.wrapT=THREE.RepeatWrapping;
  boards.colorSpace=THREE.SRGBColorSpace;
  boards.anisotropy=8;
  // Ground UVs are (x,-z). Twelve boards per repeat along the aisle.
  const width=4.08,run=2.04;
  boards.matrixAutoUpdate=false;
  boards.matrix.set(-tz/width,-tx/width,.5+(tz*x-tx*z)/width,
    tx/run,-tz/run,-(tx*x+tz*z)/run,0,0,1);
  const timber=solid('#edede9',.78);
  timber.map=timber.emissiveMap=boards;
  timber.emissive.set('#817971');
  timber.userData.groundTiling=true;
  const inner=[[0,3.57],[0,-3.57],[span.length,-3.57],[span.length,3.57]].map(([s,d])=>xy(canopyPoint(s,d)));
  const outer=court.map(xy);
  ground.floor(mask.apply(timber,[.93,0,.07]),inner,.057);
  for(let i=0;i<4;i++){
    const j=(i+1)%4;
    ground.floor(aggregate,[outer[i],outer[j],inner[j],inner[i]],.057);
  }
}

export function buildAlcatrazLanding(batch,ground,wall,solid,parent,concrete,paint,curb,wing31){
  const m={white:paint,steel:solid('#69777b'),navy:solid('#304d77'),fabric:solid('#f1eee1'),
    parasol:solid('#43434b'),banner:solid('#708744'),rail:solid('#bec5c8',.48)};
  m.fabric.emissive.set('#c2bfb2');m.fabric.emissiveIntensity=.57;
  m.rail.emissive.set('#676f76');m.rail.emissiveIntensity=.34;
  const {furniture:sunlight,paving:pavingLight,boarding}=courtSunlight(wing31);
  // Street View shows slab joints at the entry. The NPS court photograph
  // shows exposed aggregate at the tables. The picnic court boundary is estimated.
  const northJoint=blend(deck[5],deck[6],.34),southJoint=blend(deck[7],deck[8],.70);
  const entry=[...deck.slice(0,6),northJoint,southJoint,...deck.slice(8)];
  const picnicCourt=[northJoint,deck[6],deck[7],southJoint];
  const aggregate=new THREE.TextureLoader().load(new URL('./textures/herb-caen-asphalt.webp',import.meta.url).href);
  aggregate.colorSpace=THREE.SRGBColorSpace;aggregate.wrapS=aggregate.wrapT=THREE.RepeatWrapping;
  aggregate.repeat.setScalar(.63);aggregate.anisotropy=8;
  const asphalt=solid('#fcf7ef');asphalt.map=aggregate;
  asphalt.emissive.set('#8b8075');asphalt.emissiveIntensity=.42;
  asphalt.userData.groundTiling=true;
  // Keep one walk plane beneath the scored sidewalk and the darker
  // aggregate around the counters visible in the Chronicle street view.
  const forecourt=asphalt.clone();
  forecourt.color.set('#cecfd1');
  forecourt.emissiveIntensity=.24;
  ground.floor(pavingLight.apply(forecourt,[.93,0,.07]),entry.map(xy),.057);
  boardingCourt(ground,wall,solid,boarding,picnicCourt,boarding.apply(asphalt,[.93,0,.07]));
  buildLandingPaving(parent,pavingLight,entry,curb);
  const quayWall=wall(...quay.map(xy));
  // Keep the same outer line and deck height. Carry the edge beam
  // over recessed pile bays instead of closing the slip with a slab.
  const shadow=solid('#20282a'),cast=solid('#99978c');
  const bays=Math.round(quayWall.length/4.5),pitch=quayWall.length/bays;
  // The slip water ends exactly at this wall. Close the waterline
  // behind the piles with a shaded continuation under the wharf.
  const tide=solid('#284046');
  batch.quad(tide,quayWall.point(0,-2.18,-.06),quayWall.point(quayWall.length,-2.18,-.06),
    quayWall.point(quayWall.length,-2.18,2.84),quayWall.point(0,-2.18,2.84));
  quayWall.box(shadow,0,quayWall.length,-2.35,-.45,2.76,3.05);
  quayWall.box(m.steel,0,quayWall.length,-.56,.054,.02,2.77);
  for(let i=0;i<bays;i++){
    const a=i*pitch;
    quayWall.box(cast,a+.012,a+pitch-.012,-.39,.054,-.10,.03);
    quayWall.box(shadow,a+.03,a+pitch-.03,-.51,-.39,-.04,.04);
    const u=a+pitch/2;
    quayWall.box(m.steel,u-.52,u+.52,-.78,-.54,.05,2.81);
    quayWall.box(shadow,u-.33,u+.33,-2.35,-.78,.24,.91);
  }
  for(const u of [0,quayWall.length-.15])
    quayWall.box(shadow,u,u+.15,-2.35,-.55,.02,2.77);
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
        facadeLettering(parent,w,['FERRY BOARDING','PIER 33','ALCATRAZ LANDING'][i],(a+b)/2,.68,.045,b-a-.36,.27,i===1?'#28416a':'#ffffff','Arial');
      }
    }
  }
  for(const line of plan.fences)for(let j=1;j<line.length;j++)railing(line[j-1],line[j],line===plan.fences[1]&&j===1);
  railing(...quay,false);
  boardingFloat(batch,wall,solid,m);
  buildAlcatrazCanopy(batch,m);
  visitorQueue(batch,wall,parent,m);
  ticketOffice(batch,wall,solid,parent);
  buildOrientationSign(batch,wall(...exhibit.map(xy)),parent,m);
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
