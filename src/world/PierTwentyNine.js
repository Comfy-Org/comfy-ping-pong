// Port historic district nomination, section 7: Piers 29 and 31 share a
// 610-foot bulkhead. OSM 91913149 fixes its footprint, 659132373 the walk.
// The entry elevations are estimated from Zach Bruce's CAST photograph
// and the December/August 2024 street panoramas of the two pavilions.
import {promenadePaving} from './PromenadePaving.js';
import {warningPanel} from './CurbWarnings.js';
import * as THREE from 'three';
import {pierPoint as xy,pierCoordinates,archedBay,reflectionBox} from './PierOne.js';
import {ferryReflections} from './LandingFerry.js';
import {uprightReflection} from './WaterfrontReflections.js';
import {allowFootprint} from './WalkableFootprint.js';
import {facadeLettering} from './FacadeLettering.js';
import {promenadeLanterns} from './EmbarcaderoLamps.js';
import {curbLantern,streetLamp} from './PierBulkhead.js';
import {CurtainWallGlazing} from './CurtainWallGlazing.js';
import {RoomReflectionProbe} from './RoomReflectionProbe.js';
import {StreetReflections} from './StreetReflections.js';
import {allowBeltOffice,beltOfficeZone,buildBeltOffice} from './BeltRailroadOffice.js';
import {pedestrianDoor,entranceLantern,entranceObstacles,entranceFixtures,sidewalkCovers,streetCallBox} from './Pier29Sidewalk.js';
import {buildNorthPointMedian} from './NorthPointMedian.js';
import {allowAlcatrazLanding,buildAlcatrazLanding,landingZone} from './AlcatrazLanding.js';
import landing from './AlcatrazLandingPlan.json';
import { buildPier33Bulkhead } from './Pier33Bulkhead.js';
import { buildSlipShed } from './Pier33Shed.js';
import { buildPier35Gates, passengerDoorSpan } from './Pier35Gates.js';
import { pier35Office, pier35Wharf } from './Pier35Office.js';
import { buildPier35Shed } from './Pier35Shed.js';
import {shedMaterials,freightWall,freightRoof,freightReturn,freightHall,freightEdge,freightQuay,freightDeck} from './PierFreightShed.js';
import plazaPlan from './CruisePlazaPlan.json';
import {allowBayStop,buildBayStop,bayStopZone} from './BayStreetStop.js';
import {allowAquarium,aquariumZone,buildAquarium} from './AquariumPlaza.js';
import marinaPlan from './EastMarinaPlan.json';
import {allowMarinaPark,buildMarinaPark,marinaParkZone} from './SidneyRudyPark.js';
import {surveyedTracks} from './ChestnutStreetcar.js';
import {pier31WheelGuards} from './Pier31Entrance.js';
import {buildPier29Stonework,pier29Glass,pier29Finishes,pier29Facade,pier29Wing} from './Pier29Stonework.js';
import {buildPier31Pavilion,pier31Finishes,pier31Wing,landingWing,northPointArchStones,northPointEntrancePier} from './Pier31Facade.js';
import {beam,turned,muniShelter} from './WaterfrontFixtures.js';

const axis=[.98091,.19448];
const site=(x,depth)=>[-1179.97+x*axis[0]-depth*axis[1],-15.39+x*axis[1]+depth*axis[0]];
// The openings and their driveway share the 11-bay survey grid.
const pitch29=(108.50-12.55)/11;
const joint29=-108.50+3*pitch29;
const truckNorth=joint29+3*pitch29,truckSouth=truckNorth+2*pitch29;
const portals=[{x:0,number:29},{x:-121.05,number:31}];
// Offset from the arch fitted to the 2012 street photo and September 2026 view.
const pier31CallBox=[-121.05+15.12,-7.28];
const path=[[-1055.4,3.69],[-1087.26,-1.64],[-1108.02,-4.69],[-1118.83,-6.3],
  [-1133.6,-9.60],[-1158.98,-15.33],[-1179.10,-19.63],[-1216.55,-27.02],
  [-1268.17,-37.22],[-1297.76,-43.01],[-1328.65,-49.29],
  [-1331.31,-49.84],[-1347.76,-54.15],[-1357.32,-57.22],[-1464.18,-97.03],
  [-1546.74,-129.46],[-1553.30,-134.67]];
// The red curb bows away from the lane around the entrance.
// Smooth just the two reversals visible from the bin, retaining
// straight tangents on the long approach and beyond the painted run.
const landingCurb=[[-1337.05,-58.04],[-1342.4,-59.94]];
function curbReturn(control,end){
  const start=landingCurb.at(-1);
  const arc=new THREE.QuadraticBezierCurve(new THREE.Vector2(...start),
    new THREE.Vector2(...control),new THREE.Vector2(...end));
  for(const p of arc.getPoints(6).slice(1))landingCurb.push(p.toArray());
}
curbReturn([-1343.04,-60.17],[-1344.52,-59.76]);
landingCurb.push([-1346.24,-59.31]);
curbReturn([-1347.35,-59.02],[-1348.5,-59.44]);
landingCurb.push([-1349.38,-59.76]);
const curb=path.flatMap(([u,v],i)=>u===-1347.76?landingCurb:[[u,v-(i===0?2.9:3.75)]]);
const platform=[[-1149.01,-32.02],[-1128.03,-27.78],[-1128.64,-24.72],[-1149.63,-28.98]];
const inboundPlatform=[[-1148.67,-38.77],[-1116.38,-32.22],[-1115.78,-35.17],[-1148.08,-41.72]];
const inboundRamp=[[-1155.30,-38.08],[-1147.58,-39.42],[-1147.20,-41.28],[-1154.55,-40.62]];
// Centres of the shelter benches fitted against their roof outlines in aerial imagery.
const shelters=[{centre:[-1138.8,-27.77],direction:1},{centre:[-1124.2,-35.91],direction:-1}];
const roadsideRails=[[platform[3],platform[2]],[inboundPlatform[3],inboundPlatform[2]]];
const platformWalk=[[-1160.3,-15.0],[-1157.2,-30.8],[-1156.9,-33.2],[-1148.1,-31.6],
  [-1148.6,-29.15],[-1154.5,-30.29],[-1157.4,-14.8]];
// Chestnut Street's turn island and the two legs of the marked crossing.
// The island outline and pole are estimated against the aerial and street view.
const westOffset=40.95,westWidth=9.18;
const westCurb=path.map(([u,v])=>[u,v-westOffset]);
const westWalk=[...westCurb,...westCurb.toReversed().map(([u,v])=>[u,v-3.50])];
const crossing=[[-1154.34,-30.76],[-1157.02,-31.33],[-1151.45,-58.85],[-1148.64,-58.36]];
const turnPole=site(-3.38,-33.52);
const northLanterns=[[-1077.3,-1.55],[-1090.6,-4.03]];
const doorLantern=site(...entranceLantern);
const pier31Lanterns=[site(-121.05-8.95,-6.9),site(-121.05+10.1,-6.9)];
// OSM 91913150. The original bulkhead is 316 by 33 ft in the Port's historic district survey.
const pier35Ring=[[-1761.34,25.67],[-1782.97,39.17],[-1756.64,80.33],[-1487.66,-91.29],
  [-1465.17,-82.54],[-1461.39,-92.08],[-1552.14,-126.70],[-1554.78,-120.39],[-1556.18,-117.06],
  [-1545.29,-112.73],[-1549.28,-111.04]];
const north35=pier35Ring[6],south35=pier35Ring[5];
const width35=Math.hypot(south35[0]-north35[0],south35[1]-north35[1]);
const along35=(south35[0]-north35[0])/width35, across35=(south35[1]-north35[1])/width35;
// Station zero is the middle of the arch. Positive depth is towards the street.
function site35(station,depth){
  return [(north35[0]+south35[0])/2+along35*station+across35*depth,
    (north35[1]+south35[1])/2+across35*station-along35*depth];
}
const point35=(s,d)=>xy(site35(s,d));
function relative35(u,v){
  const a=u-(north35[0]+south35[0])/2,b=v-(north35[1]+south35[1])/2;
  return [along35*a+across35*b,across35*a-along35*b];
}
// Join the new frontage to the measured face of the bulkhead, including its north corner.
const sidewalk=[...curb,[path.at(-1)[0],path.at(-1)[1]+4.05],
  [north35[0],north35[1]-.12],[south35[0],south35[1]-.12],
  ...path.filter(([u])=>u>south35[0]).toReversed().map(([u,v])=>
    [u,Math.min(v+4.05,-15.39+(u+1179.97)*axis[1]/axis[0]-.18)])];
// Positions and heights estimated from the March 2015 view across the tracks.
const pier35Lamps=[[23.18,6,.855],[47.14,6,.83],[45.27,19,1.06]];
const portico35=[[-5.2,2.8],[5.2,2.8],[5.2,-2.27],[-5.2,-2.27]].map(([s,d])=>site35(s,d));
const zone35={id:'pier-35-front',name:'Pier 35 · Cruise Terminal'};
const zone29={id:'pier-29-front',name:'Pier 29 · The Embarcadero'};
const zone31={id:'pier-31-front',name:'Pier 31 · The Embarcadero'};
export function northPointFrontZone(x,z){
  const [u,v]=pierCoordinates(x,z);
  if(u< -1553.30)return marinaParkZone(u,v) ?? aquariumZone(u,v);
  if(u< -1448 && u> -1530 && v< -96){
    const stop=bayStopZone(...relative35(u,v));
    if(stop)return stop;
  }
  if(u< -1464.1 && u>=path.at(-1)[0]-.1 && v< -88 && v> -15.39+(u+1179.97)*.38-62)return zone35;
  if(u< -1327.95)return landingZone(u,v);
  if(u> -1055.4 || u< -1331 || v< -15.39+(u+1179.97)*.198-55)return null;
  if(u> -1091 && u< -1070){
    const annex=beltOfficeZone(x,z);
    if(annex)return annex;
  }
  if(v>17)return null;
  return u< -1240?zone31:zone29;
}
export const northPointCut=[p=>pierCoordinates(p[0],p[2])[0]+1332,p=>-1056-pierCoordinates(p[0],p[2])[0],
  p=>{const [u,v]=pierCoordinates(p[0],p[2]);return v-(u+1179.97)*.198+69;},
  p=>50-pierCoordinates(p[0],p[2])[1]];

export function allowNorthPointFront(extend,colliders){
  allowMarinaPark(extend,colliders);
  allowAquarium(extend,colliders);
  allowBayStop(point35,extend,colliders);
  allowBeltOffice(extend,colliders);
  allowAlcatrazLanding(extend,colliders);
  allowFootprint(portico35.map(xy),extend,.18,.25);
  for(const ring of [sidewalk,platformWalk,platform,inboundPlatform,inboundRamp,westWalk,crossing])allowFootprint(ring.map(xy),extend,.13,.32);
  for(const {x} of portals){
    const ring=[[x-5.42,-1.2],[x+5.42,-1.2],[x+5.42,2.20],[x-5.42,2.20]].map(([u,d])=>site(u,d));
    allowFootprint(ring.map(xy),extend,.27,.23);
  }
  const threshold=[[pedestrianDoor-.52,-.98],[pedestrianDoor+.52,-.98],[pedestrianDoor+.52,.20],[pedestrianDoor-.52,.20]];
  allowFootprint(threshold.map(([u,d])=>xy(site(u,d))),extend,.07,.12);
  const block=(a,b,pad,name)=>{
    const [x,z]=xy(a),[u,v]=xy(b);
    colliders.push({name,minX:Math.min(x,u)-pad,maxX:Math.max(x,u)+pad,
      minZ:Math.min(z,v)-pad,maxZ:Math.max(z,v)+pad});
  };
  for(const [u,d,r,name] of entranceObstacles)block(site(u,d),site(u,d),r,name);
  for(const [station,depth] of pier31WheelGuards){
    const guard=site(-121.05+station,-depth);
    block(guard,guard,.22,'Pier 31 cast wheel guard');
  }
  const post=site(...pier31CallBox);
  block(post,post,.17,'Pier 31 street call box');
  for(const {centre:[u,v]} of shelters)
    block([u-1.99,v-.40],[u+1.99,v+.40],.32,'Chestnut shelter bench');
  for(const [a,b] of roadsideRails){
    const sections=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/2);
    const at=t=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
    for(let j=0;j<sections;j++)block(at(j/sections),at((j+1)/sections),.045,'Chestnut platform rail');
  }
  for(const [s,d] of pier35Lamps){
    const p=site35(s,d);
    block(p,p,.21,'Pier 35 lantern');
  }
  for(const p of [...northLanterns,doorLantern,...pier31Lanterns]){
    const [x,z]=xy(p);
    colliders.push({name:'North Point curb lantern',minX:x-.23,maxX:x+.23,minZ:z-.23,maxZ:z+.23});
  }
}
export function northPointSignals(mast,head){
  const [x,z]=xy(turnPole),[ax,az]=xy(site(0,0)),[bx,bz]=xy(site(1,0));
  const dx=bx-ax,dz=bz-az;
  // A post with heads in both directions stands on the yellow-edged island.
  mast(x,z,[],4.22);head(x+.24,4.18,z,-dz,dx,'H');head(x-.24,4.18,z,-dx,-dz,'S');
  const [cx,cz]=xy([-1156.85,-32.28]);
  mast(cx,cz,[],4.72);head(cx,4.65,cz,dx,dz,'S');
}
const shed29=[[-1146.88,14.8],[-1149.93,14.48],...freightEdge,
  [-1189.45,199.11],[-1207.31,216.01],[-1212.43,215.06],[-1242,209.24],[-1206.41,36.29],[-1201.9,14.4],site(-16,23.25)];
const shed31=[[-1290.65,19.2],[-1361.96,207.64],[-1394.07,195.66],[-1312.96,-17.54],[-1317.06,-19.34],[-1312.88,-30.97]];
export function alcatrazSlipReflections(){
  const b=landing.building;
  return [[b[4],b[6],8.3],[shed31[2],shed31[3],8.3]].flatMap(([a,end,roof])=>[
    uprightReflection(xy(a),xy(end),-2.2,.06,'#565753'),
    uprightReflection(xy(a),xy(end),.06,roof,'#a7a8a1'),
  ]).concat(ferryReflections(xy));
}
// Paint and glass sample the local waterfront skyline as the viewer moves.
export function chestnutCarGlass(){
  const [x,z]=xy(site(0,-27.5));
  const buildings=[[shed29,9.82],[shed31,9.82]];
  for(const [lo,hi,h] of [[-149.29,-133.6,11.17],[-133.6,-108.50,14.9],[-108.50,-12.55,11.17],
    [-12.55,12.55,14.9],[12.55,38.17,11.17]]){
    buildings.push([[site(lo,0),site(hi,0),site(hi,10.8),site(lo,10.8)],h]);
  }
  const reflections=new StreetReflections({buildings:buildings.map(([ring,h],id)=>({id,h,p:[...ring,ring[0]]}))},
    xy,{chestnut:{position:{x,y:2.2,z}}});
  return reflections.clearGlass('chestnut',{color:'#435756',opacity:.40,reflectivity:.23});
}
// Each station carries the direction of the profile in plan. At a 90-degree
// corner both components are unit length so the two returns share a mitre.
function terminalCourse(w,path,profile){
  const section=([s,h,d=0,ds=0,dd=1])=>profile.map(([y,r])=>w.point(s+ds*r,h+y,d+dd*r));
  let a=section(path[0]);
  for(const station of path.slice(1)){
    const b=section(station);
    for(let i=1;i<b.length;i++)w.batch.quad(profile[i][2],a[i-1],b[i-1],b[i],a[i]);
    a=b;
  }
}

// The arch is outside the moving shadow camera. Keep the shadow of
// the projecting stone on the plaster, even from the far platform.
function pier35Plaster(w,stucco,gable,radius,rise,spring){
  const canvas=document.createElement('canvas');
  canvas.width=768;canvas.height=512;
  const ctx=canvas.getContext('2d');
  ctx.setTransform(27,0,0,-27,384,512);
  ctx.fillStyle='white';
  ctx.fillRect(-15,0,30,19);
  const cast=(line,dx,dy,tone)=>{
    ctx.beginPath();
    for(const [x,y] of line)ctx.lineTo(x,y);
    for(let i=line.length-1;i>=0;i--)ctx.lineTo(line[i][0]+dx,line[i][1]+dy);
    ctx.fillStyle=tone;
    ctx.fill();
  };
  const arch=Array.from({length:49},(_,i)=>{
    const a=i*Math.PI/48;
    return [(radius+1.57)*Math.cos(a),spring+(rise+1.57)*Math.sin(a)];
  });
  cast(arch,-.21,-.22,'#aaa');
  cast(gable,-.52,-1.24,'#bbb');
  cast(gable,-.20,-.96,'#888');
  const shade=new THREE.CanvasTexture(canvas);
  shade.repeat.set(27/canvas.width,27/canvas.height);
  shade.offset.x=.5-(w.origin[0]*w.tx+w.origin[1]*w.tz)*shade.repeat.x;
  const plaster=stucco.clone();
  plaster.color.set('#d6d5cf');
  plaster.aoMap=shade;
  return plaster;
}

// Morales' 2015 elevation and the March 2026 Bay Street photograph.
// The piers lean back from the base. The ring contracts towards the
// original gate, with a broad, pale lip and a shaded inner vault.
function pier35Stonework(batch,w,m,radius,rise,spring){
  const shoulder=12.90, back=-4.65, parapet=-.68;
  const rake=[[-12.55,13.12],[-8.05,13.12],[-7.96,12.88],[0,16.01],
    [7.96,12.88],[8.05,13.12],[12.55,13.12]];
  // The wing texture has a darker foot. Keep it at grade instead
  // of repeating it through the much taller central elevation.
  const render=m.stucco.clone();
  render.map=m.stucco.map.clone();
  render.map.repeat.y=1/17;
  const plaster=pier35Plaster(w,render,rake,radius,rise,spring);
  archedBay(batch,w,{...m,stucco:plaster},0,radius,rise,spring,shoulder,.14,0);
  const stonework={...m,stucco:render,stone:m.trim,edge:m.lip,joint:m.reveal};
  northPointArchStones(batch,w,stonework,{
    count:25,keyWidth:1.39,keyHeight:1.78,
    profile:[[.065,.16],[.018,.175],[-.045,.14],[-.095,.055],[-.105,-.065],
      [-.09,-.11],[-.15,-.18],[-.17,-.36],[-.47,-1.91],[-.56,-2.02],[-.60,-2.47]],
    liningStops:[[0,'#ede8db'],[.15,'#c8c4b9'],[.54,'#958f88'],[1,'#48443f']],
  });
  // Keep the footing behind the sidewalk and the old shutter clearances.
  function base(_batch,w,m,side,radius,half){
    const span=side<0?[-half,-radius]:[radius,half];
    for(const [lo,hi,d] of [[.055,.31,.14],[.31,1.02,.08],[1.02,1.12,.14],
      [1.12,1.81,.07],[1.81,1.96,.14]])w.box(m.trim,...span,lo,hi,-.32,d);
  }
  for(const side of [-1,1]){
    const span=(a,b)=>side<0?[-b,-a]:[a,b];
    northPointEntrancePier(batch,w,stonework,side,(spring-1.96)/4,base);
    w.box(plaster,...span(radius,8.25),1.96,shoulder,-.28,0);
    w.box(render,...span(radius,12.55),.055,shoulder,back,-.34);
    w.box(m.lip,...span(9.88,10.68),2.08,2.14,-.20,.32);
    w.panel(m.streetGlass,...span(9.99,10.57),2.19,4.04,-.17);
    w.box(m.iron,...span(radius-.18,radius+.05),.055,.49,-2.47,.12);
  }

  // Narrow raised pediment in front of a lower pitched roof. Only
  // the flat shoulders carry the full coping back to the wing roofs.
  const crest=[[-12.55,14.28],[-8.15,14.28],[-7.92,13.73],[-1.32,16.32],[-1.32,16.75],
    [1.32,16.75],[1.32,16.32],[7.92,13.73],[8.15,14.28],[12.55,14.28]];
  function sweep(profile,base,front,rear,finish){
    for(let j=1;j<profile.length;j++){
      const [a,h]=profile[j-1],[b,k]=profile[j];
      if(a!==b){
        batch.quad(finish,w.point(a,base,front),w.point(b,base,front),w.point(b,k,front),w.point(a,h,front));
        batch.quad(render,w.point(b,base,rear),w.point(a,base,rear),w.point(a,h,rear),w.point(b,k,rear));
      }
      batch.quad(a===b?render:m.roof,w.point(a,h,front),w.point(b,k,front),w.point(b,k,rear),w.point(a,h,rear));
    }
  }
  sweep(crest,shoulder,0,parapet,plaster);
  sweep([[-8.15,13.06],[0,15.56],[8.15,13.06]],shoulder,parapet,back,render);
  for(const side of [-1,1]){
    const span=side<0?[-12.55,-8.15]:[8.15,12.55];
    w.box(render,...span,shoulder,14.28,back,parapet);
  }
  w.panel(render,-radius,radius,10.96,shoulder,back);
  const returns=(top,edge)=>[[-12.55,top,back,-1,0],[-12.55,top,0,-1,1],
    ...edge,[12.55,top,0,1,1],[12.55,top,back,1,0]];
  terminalCourse(w,returns(14.28,crest.slice(1,-1)),[
    [-.24,-.01],[-.205,.105,m.reveal],[-.16,.17,m.lip],[-.035,.17,m.trim],[0,0,m.trim]]);
  const gable=returns(13.12,rake.slice(1,-1));
  terminalCourse(w,gable,[
    [-.91,-.01],[-.86,.26,m.lip],[-.78,.26,m.trim],[-.75,.20,m.lip],[-.42,.20,m.iron],
    [-.38,.35,m.reveal],[-.31,.38,m.lip],[-.10,.38,m.trim],[-.055,.51,m.reveal],
    [.04,.51,m.trim],[.08,.39,m.lip],[.16,.265,m.lip],[.29,.17,m.trim],
    [.47,.12,m.trim],[.65,.12,m.trim],[.68,0,m.stucco]]);
  for(const side of [-1,1]){
    const pt=(y,d)=>w.point(side*12.55,y,d);
    batch.quad(m.lip,pt(shoulder,parapet),pt(shoulder,0),pt(14.28,0),pt(14.28,parapet));
  }
  for(let i=1;i<gable.length;i++){
    const [a,h,d=0]=gable[i-1],[b,k,e=0]=gable[i],n=Math.round(Math.hypot(b-a,e-d)/.32);
    for(let j=0;j<n;j++){
      const t=(j+.5)/n,u=a+(b-a)*t,y=h+(k-h)*t,z=d+(e-d)*t;
      if(a===b)w.box(m.trim,Math.min(a,a+Math.sign(a)*.33),Math.max(a,a+Math.sign(a)*.33),y-.70,y-.405,z-.09,z+.09);
      else w.box(m.trim,u-.09,u+.09,y-.70,y-.405,.19,.33);
    }
  }
}

function pavilion(batch,w,parent,m,number){
  const radius=5.83,rise=6.05,spring=4.85;
  if(number===29)buildPier29Stonework(batch,w,m,radius,rise,spring);
  else pier35Stonework(batch,w,m,radius,rise,spring);
  facadeLettering(parent,w,'· P I E R · '+number+' ·',0,13.38,.043,4.83,1.22,'#454541','Georgia',{archRise:.19,weight:500});
  w.box(m.reveal,-7.66,-5.94,2.15,2.77,.143,.184);
  w.box(m.lip,-7.60,-6.00,2.20,2.71,.184,.197);
  w.panel(m.iron,-7.54,-6.06,2.25,2.66,.205);
  facadeLettering(parent,w,'PIER·'+number,-6.8,2.46,.211,1.32,.34,'#eee8d9');
  const [fx,,fz]=w.point(0,0,-1.03);
  turned(batch,m.lip,fx,fz,[[number===35?15.46:16.0,.068],[23.55,.035],[23.61,.07],[23.72,.018]],10);
  if(number===29){
    const flag=(u,h)=>w.point(u,h,-1.03+Math.sin(u*4.5)*.14);
    for(let j=0;j<8;j++){
      const a=.04+j*.177,b=a+.177;
      batch.quad(m.trim,flag(a,23.18-.14*a),flag(b,23.18-.14*b),flag(b,22.33-.14*b),flag(a,22.33-.14*a));
    }
  }
}
function windowWing(w,m,glass,left,right,count,finishSash=null){
  const width=(right-left)/count;
  w.box(m.stucco,left,right,.055,11.12,-.45,-.34);
  function sashRow(a,b,bottom,top,n,aperture,bay,lower,margin){
    const pitch=(b-a-2*margin)/n;
    let previous=a;
    for(let j=0;j<n;j++){
      const x=a+margin+(j+.5)*pitch;
      const l=x-aperture/2,r=x+aperture/2;
      w.box(m.stucco,previous,l,bottom,top,-.34,0);
      if(finishSash){
        finishSash(w,m,l,r,bottom,top,lower);
        previous=r;
        continue;
      }
      w.panel(m.iron,l,r,bottom,top,-.332);
      glass.addPanel(w,[l+.06,r-.06],[bottom+.07,top-.07],{
        columns:[bay*4+j,bay*4+j+1],rows:[0,1],depth:-.318,filter:[.40,.43,.43],interiorGlow:.025});
      const cols=lower?4:2,rows=lower?8:3;
      for(let k=1;k<cols;k++){const u=l+k*aperture/cols;w.panel(m.frame,u-.017,u+.017,bottom,top,-.307);}
      for(let k=1;k<rows;k++){const y=bottom+(top-bottom)*k/rows;w.panel(m.frame,l,r,y,y+.032,-.305);}
      w.box(m.lip,l-.06,r+.06,bottom-.06,bottom,-.31,.07);
      previous=r;
    }
    w.box(m.stucco,previous,b,bottom,top,-.34,0);
  }
  for(let i=0;i<count;i++){
    const a=left+i*width,b=a+width;
    const head=finishSash?5.05:4.68;
    for(const [lo,hi] of [[.055,1.0],[head,6.55],[8.69,11.1]])w.box(m.stucco,a,b,lo,hi,-.34,0);
    const narrow=b-a<5.4;
    // Leave the full channelled pilasters clear at the terminal bays.
    const margin=finishSash ? .12 : 0;
    sashRow(a,b,1,head,narrow?1:2,finishSash ? 1.90 : 1.82,i,true,margin);
    sashRow(a,b,6.55,8.69,narrow?2:4,finishSash ? 1.10 : 1.02,i,false,margin);
    if(finishSash)continue;
    for(let y=1.35;y<8.61;y+=.69){
      w.box(m.trim,a-.31,a+.31,y,Math.min(y+.64,8.67),-.006,.06);
    }
  }
}

// Third bay on either side of the arch was a rail portal. The southern one
// now has glazed cruise-terminal doors (Morales 2015 and March 2026 street photographs).
function terminalOpening(w,m,parent,left,right,passenger){
  const mid=(left+right)/2;
  w.box(m.stucco,left,right,8.68,11.12,-.45,0);
  // Deep lintel below the parapet, with a sloped return to the glazing.
  w.box(m.stucco,left,right,7.80,8.68,-.44,-.065);
  terminalCourse(w,[[left,0],[right,0]],[
    [7.46,-.42],[7.65,-.19,m.reveal],[7.74,-.19,m.lip],[7.80,-.065,m.trim]]);
  if(passenger){
    // The back of the entrance is visible through the outer transom. Its depth
    // and the frame sections are photo estimates. The doors stay at the public walk boundary.
    const outer=m.probe.apply(new THREE.MeshStandardMaterial({
      color:'#162226',roughness:.2,transparent:true,opacity:.62,depthWrite:false,side:THREE.DoubleSide,
    }),{strength:.81,normalWeight:.32,blur:.26});
    outer.forceSinglePass=true;
    w.panel(m.entryShade,left,right,.06,7.64,-2.75);
    w.box(m.reveal,left,left+.09,.06,7.64,-2.74,-.39);
    w.box(m.reveal,right-.09,right,.06,7.64,-2.74,-.39);
    w.box(m.reveal,left,right,7.48,7.64,-2.74,-.39);
    // The inner sidelights and their narrower mullions show through the left bay.
    const third=(right-left)/3;
    w.panel(m.lip,left,left+third,.065,7.25,-2.56);
    for(const u of [left+.2,left+third*.48,left+third])w.box(m.frame,u-.031,u+.031,.065,7.28,-2.57,-2.49);
    for(const h of [2.35,4.05,5.79])w.box(m.frame,left,left+third,h,h+.054,-2.57,-2.49);
    // A few millimetres of mounting variation shift reflected edges at the mullions.
    const pane=(a,b,lo,hi,offset)=>{
      w.batch.quad(outer,w.point(a,lo,-.39-offset),w.point(b,lo,-.39+offset),
        w.point(b,hi,-.39+offset),w.point(a,hi,-.39-offset));
    };
    for(let j=0;j<3;j++){
      const a=left+j*third,b=a+third,offset=[.004,-.006,.003][j];
      pane(a,b,2.76,5.24,offset);pane(a,b,5.24,7.46,-offset*.7);
    }
    // Give each closed leaf its own reflection, inset behind the seals.
    const [start,end]=passengerDoorSpan(left,right),pitch=(end-start)/6;
    for(let j=0;j<6;j++){
      const u=start+j*pitch;
      pane(u+.10,u+pitch-.10,.26,2.19,j%2?.005:-.004);
    }
    for(let j=0;j<=3;j++){
      const u=left+j*third;
      w.box(m.trim,u-.048,u+.048,2.56,7.50,-.43,-.29);
    }
    w.box(m.trim,left,right,5.20,5.27,-.43,-.29);
    w.box(m.trim,left,right,2.38,2.78,-.43,-.25);
    facadeLettering(parent,w,'CRUISE  TERMINAL',mid,2.58,-.23,right-left-1.15,.49,'#343535','Arial',{weight:700});
    // Keep the dark vestibule floor visible behind the glass between the door rails.
    w.batch.quad(m.entryShade,w.point(left,.065,-2.75),w.point(right,.065,-2.75),
      w.point(right,.065,-.39),w.point(left,.065,-.39));
  }
  return [left,right];
}
// The 2015 facade elevation and the March 2026 Bay Street photograph show
// separate steel lights above a heavy meeting rail. Section sizes are estimated.
function pier35Sash(w,m,left,right,bottom,top,lower){
  const wide=lower && Math.abs((left+right)/2)<29;
  const cols=lower?(wide?6:4):3;
  const jamb=.052,back=-.314,front=-.229;
  const l=left+jamb,r=right-jamb;
  const pitch=(r-l)/cols;
  // Shadowed strip at the back of each return and a deep lintel.
  // The front edge of the wall stays flush with the plaster.
  for(const [a,b] of [[left,left+.012],[right-.012,right]]){
    w.box(m.reveal,a,b,bottom,top,back,-.12);
    w.box(m.lip,a,b,bottom,top,-.12,.001);
  }
  w.box(m.reveal,left,right,top-.018,top,back,-.006);
  w.box(m.sash,left,l,bottom,top,back-.035,front);
  w.box(m.sash,r,right,bottom,top,back-.035,front);
  const rail=(lo,hi)=>w.box(m.sash,l,r,lo,hi,back-.026,front);
  rail(bottom,bottom+.052);
  rail(top-.042,top);
  // The broad panes reflect the same street as the door transom.
  // Small changes of pitch break up the reflection at the steel divisions.
  const lights=(lo,hi,rows)=>{
    for(let i=0;i<cols;i++){
      const a=l+i*pitch,b=a+pitch;
      for(let j=0;j<rows;j++){
        const y=lo+(hi-lo)*j/rows,h=lo+(hi-lo)*(j+1)/rows;
        const tilt=.006*Math.sin(41*a+28*y);
        const pane=j===rows-1 && hi>top-.1 ? m.headGlass : m.streetGlass;
        w.batch.quad(pane,w.point(a,y,back-tilt),w.point(b,y,back-tilt),
          w.point(b,h,back+tilt),w.point(a,h,back+tilt));
      }
    }
    for(let i=1;i<cols;i++){
      const u=l+i*pitch;
      w.box(m.sash,u-.015,u+.015,lo,hi,back-.008,front-.027);
    }
    for(let i=1;i<rows;i++){
      const h=lo+(hi-lo)*i/rows;
      w.box(m.sash,l,r,h-.014,h+.014,back-.008,front-.030);
    }
  };
  if(lower){
    const split=bottom+(top-bottom)*.69;
    lights(bottom+.052,split-.062,5);
    rail(split-.062,split+.060);
    lights(split+.060,top-.042,3);
    // The broader windows have a dull, opaque bottom row below the putty line.
    if(wide){
      const h=bottom+.052+(split-.114-bottom)/5;
      for(let i=0;i<cols;i++)w.panel(m.infill,l+i*pitch+.016,l+(i+1)*pitch-.016,bottom+.053,h-.015,back+.009);
    }
  }else{
    lights(bottom+.052,top-.042,5);
  }
  // Raised stucco margin, sloping sill and its small drip edge at sidewalk scale.
  for(const [a,b] of [[left-.14,left],[right,right+.14]])w.box(m.stucco,a,b,bottom-.08,top+.12,-.016,.027);
  w.box(m.stucco,left,right,top,top+.12,-.015,.027);
  const a=left-.095,b=right+.095;
  w.batch.quad(m.lip,w.point(a,bottom,-.285),w.point(b,bottom,-.285),
    w.point(b,bottom-.033,.056),w.point(a,bottom-.033,.056));
  w.box(m.lip,a,b,bottom-.079,bottom-.033,-.01,.056);
}

// The aerial shows a pale ridge seam behind the high street parapet.
// Keep the shallow falls below its coping, including on the exposed end.
function terminalRoof35(batch,w,m,half,rear){
  const map=new THREE.TextureLoader().load(new URL('./textures/pier-17-roof-finish.webp',import.meta.url).href);
  map.wrapS=map.wrapT=THREE.RepeatWrapping;
  map.colorSpace=THREE.SRGBColorSpace;
  map.rotation=Math.atan2(-w.tz,w.tx);
  map.repeat.set(.11,.18);
  map.anisotropy=8;
  const sheet=m.frame.clone();
  sheet.map=map;
  sheet.userData.groundTiling=true;
  const ridge=-(rear+.45)/2;
  const front=-.45, back=.15-rear;
  for(const d of [front,back]){
    const edge=d===front?d-.21:d+.21;
    const p=(x,y,z)=>w.point(x,y,z);
    for(const [mat,y,z,h,t] of [[m.lip,11.11,d,10.86,edge],
      [sheet,10.86,edge,11.19,ridge]]){
      batch.quad(mat,p(-half,y,z),p(half,y,z),p(half,h,t),p(-half,h,t));
    }
  }
  w.box(m.roof,-half,half,11.17,11.24,ridge-.12,ridge+.12);
  for(const s of [-half,half]){
    const inner=s-Math.sign(s)*.46;
    w.box(m.lip,Math.min(s,inner),Math.max(s,inner),10.8,11.14,back,front);
    w.box(m.trim,Math.min(s,inner),Math.max(s,inner),11.14,11.26,back,front);
  }
}

function buildPier35(batch,ground,wall,parent,m,glass,concrete,solid){
  const at=(s,d)=>xy(site35(s,d));
  // The two wings sit behind the projecting headhouse in the Bay
  // Street elevation. Keep the portico and its walking limit fixed.
  const setback=.62;
  const arch=wall(at(0,0),at(1,0));
  const face=wall(at(0,-setback),at(1,-setback));
  const stucco=m.stucco.clone();
  const plaster=new THREE.TextureLoader().load(new URL('./textures/pier-35-wing-plaster.webp',import.meta.url).href);
  plaster.colorSpace=THREE.SRGBColorSpace;plaster.wrapS=plaster.wrapT=THREE.RepeatWrapping;
  plaster.repeat.set(1/11.5,1/11.4);plaster.anisotropy=8;
  stucco.map=plaster;stucco.userData={wallTiling:true,wallBasis:[face.tx,face.tz]};
  stucco.color.set('#e6e5e2');stucco.emissiveIntensity=.14;
  const sash=m.frame.clone();sash.color.set('#908f85');sash.roughness=.61;
  const infill=m.iron.clone();infill.color.set('#706e64');
  const trim=m.trim.clone();
  trim.color.set('#e3e1db');trim.emissiveIntensity=.14;
  // March 2026 Bay Street view. The channelled entrance piers are
  // nearly twice the width of the intermediate piers. Set the windows
  // out from the clear spans, including the continuous upper sill.
  // Widths and moulding projections are estimated from the photograph.
  const half=width35/2;
  const piers=[[12.55,13.22],[16.83,18.17],[27.45,29.65],[37.70,39.90],[half-.78,half]];
  // Reuse the passenger entrance capture for both wings. Keep the
  // capture centred at the southern door and include the north return.
  const [x,,z]=face.point((piers[2][1]+piers[3][0])/2,0,0);
  const probe=new RoomReflectionProbe(new URL('./textures/pier-35-street-probe.webp',import.meta.url).href,{
    origin:[x,z],axis:[face.tx,face.tz],min:[-94,-.2,-9],max:[72,27,42],capture:[0,3.3,0],
  });
  const pane=(color,strength)=>probe.apply(solid(color,.29),{strength,normalWeight:.32,blur:.64});
  const wing={...m,stucco,sash,infill,trim,probe,
    streetGlass:pane('#24323c',.67),headGlass:pane('#0d141d',.29)};
  pavilion(batch,arch,parent,wing,35);

  for(const [s,d,scale] of pier35Lamps)curbLantern(batch,at(s,d),m.enamel,m.lamp,scale);
  const flagPoint=(s,y)=>arch.point(s,y-.11*s,-1.03+Math.sin(s*5)*.14);
  for(let stripe=0;stripe<13;stripe++){
    const top=23.3-stripe*.065;
    for(let panel=0;panel<8;panel++){
      const a=.04+panel*.206,b=a+.206;
      const mat=panel<3 && stripe<7?m.enamel:(stripe%2?m.trim:m.flagRed);
      batch.quad(mat,flagPoint(a,top),flagPoint(b,top),flagPoint(b,top-.065),flagPoint(a,top-.065));
    }
  }
  const openings=[];
  for(const sign of [-1,1]){
    const span=(a,b)=>sign>0?[a,b]:[-b,-a];
    for(const i of [0,1,3]){
      const [l,r]=span(piers[i][1],piers[i+1][0]);
      windowWing(face,wing,glass,l,r,1,pier35Sash);
      face.box(stucco,l,r,.055,.597,-.007,.034);
      face.box(stucco,l,r,.606,.975,-.007,.021);
      terminalCourse(face,[[l,0],[r,0]],[
        [6.34,0],[6.38,.061,m.lip],[6.50,.061,trim],[6.55,0,trim]]);
      face.box(m.lip,l,r,.948,.986,.021,.072);
    }
    openings.push(terminalOpening(face,wing,parent,...span(piers[2][1],piers[3][0]),sign>0));
  }
  buildPier35Gates(arch,face,parent,m,glass,concrete,solid,width35/2,...openings);
  const rear=10.05-setback;
  terminalRoof35(batch,face,m,half,rear);
  // Continuous entablature over each rail opening, turning down the
  // short end wall. Use the return's own texture axis for the plaster.
  const end=stucco.clone();
  end.userData.wallBasis=[-face.tz,face.tx];
  for(const side of [-1,1]){
    const s=side*half;
    const edge=(a,b)=>side>0?[s+a,s+b]:[s-b,s-a];
    // Channelled pilasters flank both portals and terminate at the corners.
    for(const [a,b] of piers){
      const [l,r]=side>0?[a,b]:[-b,-a];
      face.box(stucco,l,r,.055,11.12,-.45,0);
      face.box(trim,l,r,.055,1,0,.107);
      face.box(m.reveal,l,r,1,8.86,0,.077);
      for(let j=0;j<11;j++){
        const y=1+j*(8.86-1)/11;
        face.box(trim,l,r,y,y+.663,.077,.145);
        if(b===half)face.box(trim,...edge(0,.07),y,y+.663,-.78,.145);
      }
    }
    // The plaster turns only as far as the office on the marina end.
    face.box(end,...edge(-.14,0),.055,11.12,side<0?-.78:-rear,-.45);
    face.box(trim,...edge(0,.07),.055,1,-rear,.107);
    face.box(m.reveal,...edge(0,.045),1,8.86,-.78,.077);
    const path=[[side*12.55,0],[s,0,0,side,1],[s,0,-rear,side,0]];
    terminalCourse(face,path,[
      [8.86,0],[8.91,.12,m.lip],[9.02,.12,trim],[9.06,0,trim]]);
    terminalCourse(face,path,[
      [9.49,0],[9.56,.20,m.lip],[9.66,.20,trim],[9.70,.42,m.reveal],
      [9.93,.42,trim],[10.09,.24,trim],[10.15,0,m.lip]]);
    terminalCourse(face,path,[
      [10.92,0],[10.98,.16,m.lip],[11.17,.16,trim],[11.17,-.44,trim],[11.12,-.44,m.lip]]);
  }
  // Continue the pavement under the inset bays, behind the walk polygon.
  for(const [a,b] of [[-half,-12.55],[12.55,half]]){
    batch.floor(concrete,[at(a,0),at(b,0),at(b,-setback),at(a,-setback)],.055);
  }
  const [west,east]=[9,3].map(i=>relative35(...pier35Ring[i])[0]);
  face.box(m.stucco,west,half,.05,11.12,-rear,.15-rear);
  pier35Office(batch,wall,solid,at,half,west,wing);
  pier35Wharf(batch,arch,half,west,east,wing);
  // The mapped sidewalk stops 12 cm short of the building in pier coordinates.
  // Carry the same concrete to the wall foot, including below the recessed sills.
  const apron=[north35,south35,[south35[0],south35[1]-.12],[north35[0],north35[1]-.12]];
  ground.floor(concrete,apron.map(xy),.055);
  // The marina edge and the surveyed north return diverge at the
  // corner. Close the triangular seam without changing the walk polygons.
  const [tip,join]=marinaPlan.publicApron;
  batch.floor(concrete,[xy(tip),xy(join),at(-half,-6.84),at(-half,0),xy(apron[3])],.056);
  // At the marina the seawall turns away from the office. Leave
  // the outer part of the return open below its pile-supported deck.
  face.box(m.reveal,half-.015,half+.015,-2.25,.055,-rear,0);
  const turn=relative35(...join)[1];
  face.box(m.reveal,-half-.015,-half+.015,-2.25,.055,turn+setback,0);
  const edge=[at(-half,turn),...marinaPlan.publicApron.slice(1,5).map(xy)];
  for(let i=1;i<edge.length;i++){
    const w=wall(edge[i-1],edge[i]);
    w.box(m.lip,0,w.length,-.39,.05,-.12,.12);
    w.box(m.reveal,0,w.length,-2.25,-.39,-.1,.1);
  }
  ground.floor(concrete,portico35.map(xy),.057);
  // Meet the rear wall exactly, retaining the surveyed shed stations.
  const near=[west,east].map(s=>at(s,-10.05));
  buildPier35Shed(batch,wall,parent,solid,near,
    [pier35Ring[1],pier35Ring[2]].map(xy));
}

// Surveyed curb vertices at the Pier 33 entrance. Intersect the offset edges
// at each bend to keep the painted top continuous in a walking-height view.
function landingCurbPaint(parent,solid,points,batch,stone,cap){
  const line=points.map(xy);
  const edges=line.slice(1).map((p,i)=>new THREE.Vector2(p[0]-line[i][0],p[1]-line[i][1]));
  const normals=edges.map(e=>new THREE.Vector2(-e.y,e.x).normalize());
  // Keep the original painted interval but miter the unpainted
  // approaches into the same sections on both sides of the bend.
  const start=points.indexOf(landingCurb[1]),end=points.indexOf(landingCurb.at(-1));
  const length=edges.slice(start,end).reduce((sum,e)=>sum+e.length(),0);
  const positions=[],uv=[];
  // The red return has a steeper face than the pale apron. Roll the
  // concrete nose back across the two unpainted spans at the driveway.
  const profile=[[-.070,-.09,0],[-.070,.041,.277],[-.067,.058,.309],
    [-.059,.064,.332],[.31,.064,1],[.31,-.09,1]];
  // August curb view looking into the court. Carry the light concrete
  // around the return with a draining crown and transverse joints. The
  // upright curb texture would stretch its last row across this face.
  function stoneRun(a,b,length){
    const count=Math.max(1,Math.round(length/1.52));
    const section=(t,drop)=>a.map(({p},j)=>p.map((v,k)=>{
      // Blend back into the level cap at the ends of the run.
      const fall=j===3 ? .003*Math.min(1,t*count,(1-t)*count) : 0;
      return v+t*(b[j].p[k]-v)-(k===1 && j>=2 && j<=4 ? drop+fall : 0);
    }));
    let last=section(0,0);
    const bevel=.014/length;
    for(let i=1;i<=count;i++){
      const t=i/count;
      const cuts=i===count ? [[1,0]] : [[t-bevel,0],[t,.004],[t+bevel,0]];
      for(const [u,drop] of cuts){
        const row=section(u,drop);
        for(let j=1;j<row.length;j++)
          batch.quad(j===4?cap:stone,last[j-1],last[j],row[j],row[j-1]);
        last=row;
      }
    }
  }
  let distance=0,previous;
  for(const [i,[x,z]] of line.entries()){
    const left=normals[Math.max(0,i-1)],right=normals[Math.min(i,normals.length-1)];
    const miter=left.clone().add(right).normalize();
    miter.multiplyScalar(1/miter.dot(right));
    const painted=i>start && i<=end;
    if(painted)distance+=edges[i-1].length();
    const apron=i===start-1;
    const ring=profile.map(([d,y,v],j)=>{
      const offset=apron ? [-.106,-.008,.01,.023,.31,.31][j] : d;
      return {p:[x+miter.x*offset,y,z+miter.y*offset],uv:[distance/length,v]};
    });
    if(i===0 || i===points.length-1){
      for(let j=1;j<ring.length-1;j++){
        const face=i===0?[ring[0],ring[j+1],ring[j]]:[ring[0],ring[j],ring[j+1]];
        batch.triangle(stone,...face.map(v=>v.p));
      }
    }
    if(previous && !painted)stoneRun(previous,ring,edges[i-1].length());
    if(previous && painted){
      for(let j=1;j<ring.length;j++){
        for(const vertex of [previous[j-1],previous[j],ring[j],previous[j-1],ring[j],ring[j-1]]){
          positions.push(...vertex.p);uv.push(...vertex.uv);
        }
      }
    }
    previous=ring;
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geometry.computeVertexNormals();
  const paint=solid('#ffffff',.88);
  paint.map=new THREE.TextureLoader().load(new URL('./textures/pier-33-curb-paint.webp',import.meta.url).href);
  paint.map.colorSpace=THREE.SRGBColorSpace;paint.map.anisotropy=8;
  const curbStrip=new THREE.Mesh(geometry,paint);curbStrip.name='Alcatraz Landing painted curb';
  curbStrip.receiveShadow=true;parent.add(curbStrip);
}

// Esri aerial at Chestnut. The diagonal hatching crosses the tramway
// at grade. Only the signal refuge inland of the tracks has a raised lip.
// Stations are relative to the arch, with positive distance inland.
function chestnutTurn(batch,ground,concrete,white,yellow){
  const ring=points=>points.map(([x,d])=>xy(site(x,-d)));
  const stripe=(a,b)=>batch.strip(white,ring([a,b]),.155,-.069);
  // Extend the concrete through the painted taper. Stay below the
  // rail heads (-.050) and stop at the existing cobbled median.
  ground.floor(concrete,ring([[-6.6,21.25],[-39.7,21.25],[-39.7,30.4],
    [-28.6,31.9],[-25.5,34.9],[1.3,34.9],[.2,28.1]]),-.077);
  stripe([-6.6,21.25],[-39.7,21.25]);
  stripe([-6.6,21.25],[.2,28.1]);
  stripe([.2,28.1],[1.3,34.9]);
  stripe([1.3,34.9],[-25.5,34.9]);
  for(let i=0;i<5;i++){
    const x=-12.5-6*i;
    stripe([x,21.25],[x+13.65,34.9]);
  }
  stripe([-39.7,24],[-32.4,31.3]);
  // Rounded nose with a continuous yellow curb. Width, radii and
  // height estimated from the frontal elevation and aerial image.
  const refuge=[[.03,29.55],[-.17,29.39],[-.46,29.43],[-5.08,34.04],
    [-5.12,34.33],[-4.89,34.51],[.49,34.51],[.74,34.26]];
  const edge=ring(refuge);
  const top=ring(refuge.map(([x,d])=>[x+.052*(-1.55-x),d+.077*(32.8-d)]));
  ground.floor(concrete,top,.097);
  const p=(path,k,h)=>[path[k][0],h,path[k][1]];
  for(let i=0;i<edge.length;i++){
    const j=(i+1)%edge.length;
    batch.quad(yellow,p(edge,i,-.087),p(edge,j,-.087),p(edge,j,.073),p(edge,i,.073));
    batch.quad(yellow,p(edge,i,.073),p(edge,j,.073),p(top,j,.097),p(top,i,.097));
  }
}

// Opposite the station, notch the existing inland sidewalk where the
// crossing centreline meets it. The flare and ramp lengths are estimates.
function chestnutWest(batch,ground,concrete,ramp,white,street){
  const index=westCurb.findIndex(([u])=>u===-1158.98);
  const [a,b]=westCurb[index],[c,e]=westCurb[index-1];
  const slope=(e-b)/(c-a);
  const half=1.54, flare=1.12, run=1.82, high=.055, low=-.081;
  const centre=(i,j)=>crossing[i].map((v,k)=>(v+crossing[j][k])/2);
  const [x,z]=centre(0,1),[endX,endZ]=centre(2,3);
  const skew=(endX-x)/(endZ-z);
  const u0=x+(b+(x-a)*slope-z)*skew/(1-slope*skew);
  const edge=u=>b+(u-a)*slope;
  const at=(s,d=0)=>[u0+s,edge(u0+s)-d];
  const lip=half+flare;
  const walk=westWalk.slice();
  walk.splice(index,0,at(lip),at(half,run),at(-half,run),at(-lip));
  ground.floor(concrete,walk.map(xy),high);
  const grade=(x,z)=>{
    const [u,v]=pierCoordinates(x,z);
    const climb=(edge(u)-v)/run+Math.max(0,Math.abs(u-u0)-half)/flare;
    return low+(high-low)*THREE.MathUtils.clamp(climb,0,1);
  };
  ground.floor(ramp,[at(half),at(-half),at(-half,run),at(half,run)].map(xy),grade);
  for(const side of [-1,1]){
    ground.floor(concrete,[at(side*half),at(side*lip),at(side*half,run)].map(xy),grade);
  }
  // Carry the granite reveal and concrete gutter around the west
  // landing. Use the same flare vertices as the walking surface and
  // flatten the pan with the curb at the pedestrian throat.
  const curb=[westCurb[index-2],westCurb[index-1],at(lip),at(half),at(-half),at(-lip),
    westCurb[index],westCurb[index+1],westCurb[index+2],westCurb[index+3]];
  const section=([u,v])=>{
    const h=grade(...xy([u,v]))-low;
    const point=(d,y)=>{
      const [x,z]=xy([u,v+d]);
      return [x,y,z];
    };
    return [point(0,low+h),point(.036,low+.9*h),point(.06,low),
      point(.16,low-.005*h/(high-low)),point(.53,low),point(.53,-.09)];
  };
  for(let i=1;i<curb.length;i++){
    const l=section(curb[i-1]),r=section(curb[i]);
    for(let k=1;k<l.length;k++)
      ground.quad(k<=2?concrete:ramp,l[k-1],r[k-1],r[k],l[k]);
  }
  // Carry the inland gutter and the second travel lane past the
  // widened freight doors. Follow the actual kink in the west curb,
  // tapering the crossfall back to street grade at either end.
  const westRun=westCurb.slice(index,index+4);
  const profile=([u,v],rise)=>{
    const at=(offset,y)=>{
      const [x,z]=xy([u,v+offset]);
      return [x,-.09+(y+.09)*rise,z];
    };
    return [at(.53,low),at(2.12,-.074),at(2.43,-.076),at(5.64,-.063),at(westWidth,-.09)];
  };
  for(let i=1;i<westRun.length;i++){
    const a=westRun[i-1],b=westRun[i];
    const from=profile(a,i===1 ? 0 : 1),to=profile(b,i===westRun.length-1 ? 0 : 1);
    for(let k=1;k<from.length;k++)
      ground.quad(street,from[k-1],to[k-1],to[k],from[k]);
    const length=Math.hypot(b[0]-a[0],b[1]-a[1]);
    const stripe=(d,offset)=>{
      const t=d/length;
      return from[3].map((x,j)=>x+t*(to[3][j]-x)+(j===1 ? .004 : 0)+
        offset*(from[3][j]-from[2][j])/3.21);
    };
    for(let d=2;d+3<length;d+=9)
      batch.quad(white,stripe(d,-.07),stripe(d,.07),stripe(d+3,.07),stripe(d+3,-.07));
  }
  // Stop the wearing course at the pan. The walk polygon continues
  // under the sidewalk, but drawing it there buried the flared gutter.
  const endAtPan=([u,v],[r,t])=>{
    const f=(edge(u)+.53-v)/(t-v-slope*(r-u));
    return xy([u+f*(r-u),v+f*(t-v)]);
  };
  const [nearL,nearR,farR,farL]=crossing;
  ground.floor(street,[xy(nearL),xy(nearR),endAtPan(nearR,farR),endAtPan(nearL,farL)],low);
  // Follow the surveyed crossing axis from the ramp to the platform.
  // The aerial shows parallel margins and seven broad, skewed bars.
  // Shear the stripes to meet the west curb without a triangular gap.
  const fromCurb=(offset,d)=>{
    const v=edge(u0)+slope*offset+d;
    return xy([x+(v-z)*skew+offset*(1-slope*skew),v]);
  };
  function paint(l,r,start,end){
    batch.floor(white,[fromCurb(l,start),fromCurb(r,start),
      fromCurb(r,end),fromCurb(l,end)],low+.016);
  }
  const length=-42.75-edge(u0);
  for(const side of [-1,1])paint(1.38*side,1.5*side,.56,length);
  for(let j=0;j<7;j++){
    const mid=1.02+j*(length-1.52)/6;
    paint(-1.38,1.38,mid-.24,mid+.24);
  }
}

const chestnutMouth=curb.find(([u])=>u===-1158.98);

// Chestnut crossing at the bend in the surveyed curb. The 3.1 m mouth
// follows the stripes. The 1.85 m run and flared returns are estimates.
function chestnutRamp(ground, batch, concrete, curbStone, reveal, apron, redCurb, paving, landingWalk, terminalWalk) {
  const index=curb.indexOf(chestnutMouth);
  const [u0,v0]=curb[index];
  const half=1.55, flare=1.12, run=1.85, low=-.063, high=.055;
  const edge=s=>{
    const [u,v]=curb[index+(s<0?1:-1)];
    return v0+s*(v-v0)/(u-u0);
  };
  const point=(s,d=0)=>[u0+s,edge(s)+d];
  // Notch just the rendered sidewalk. Its outline still governs navigation.
  const walk=sidewalk.slice();
  // Fit one driveway to the two freight bays north of the arch. The
  // curb cut, 2.1 m apron and flares are estimated from the door
  // positions and aerial. Retain a level walk behind the apron.
  const truck=curb.findIndex(([u])=>u===-1216.55);
  const [start,startZ]=curb[truck],[end,finish]=curb[truck+1];
  const slope=(finish-startZ)/(end-start);
  const at=(u,d=0)=>[u,startZ+slope*(u-start)+d];
  // Project the north jamb onto the curb. The south flare ends
  // at the survey bend. Splay the top back out to the full opening.
  const station=([u,v])=>(u+1179.97)*axis[0]+(v+15.39)*axis[1];
  const project=(x,d=0)=>start+(x-station(at(start,d)))/(axis[0]+slope*axis[1]);
  const depth=2.1,wing=1.08;
  const south=start-wing,north=project(truckNorth+.58);
  const back=(x,d)=>at(project(x,d),d);
  const cuts=[curb[truck],at(south),at(north),at(north-wing)];
  const southBack=at(south,depth),northBack=at(north,depth);
  // Insert at the original index before making the Chestnut notch.
  walk.splice(truck+1,0,southBack,northBack,cuts[3]);
  // The street photograph shows a broad dipped apron under the
  // arch, with a level walk behind it. Project the gate centre onto
  // the two curb tangents. Widths and run are photo estimates.
  const bend=curb[index+1], gateRun=2.35, gateHalf=5.62, splay=1.28;
  const gatePoint=(offset,d=0)=>{
    const next=offset<0?curb[index+2]:curb[index];
    const slope=(next[1]-bend[1])/(next[0]-bend[0]);
    return [bend[0]+offset,bend[1]+slope*offset+d];
  };
  const origin=site(0,0);
  const gateSlope=(v0-bend[1])/(u0-bend[0]);
  const gateCentre=((origin[0]-bend[0])*axis[0]+(origin[1]-bend[1])*axis[1])/
    (axis[0]+axis[1]*gateSlope);
  const gateSide=sign=>{
    const offset=gateCentre+sign*gateHalf;
    return {wing:gatePoint(offset+sign*splay),toe:gatePoint(offset),back:gatePoint(offset,gateRun)};
  };
  const left=gateSide(-1),right=gateSide(1),crown=gatePoint(0,gateRun);
  walk.splice(index+1,1,right.wing,right.back,crown,left.back,left.wing);
  const vertex=(point,h)=>{const [x,z]=xy(point);return [x,h,z];};
  const drivewayFinish=paving.walk.clone();
  drivewayFinish.color.set('#c8bcb0');
  for(const side of [left,right]){
    ground.quad(drivewayFinish,vertex(bend,low),vertex(side.toe,low),
      vertex(side.back,high),vertex(crown,high));
    const flarePlan=[side.wing,side.toe,side.back].map(xy);
    ground.floor(paving.walk,flarePlan,(x,z)=>{
      const [u,v]=pierCoordinates(x,z);
      const offset=u-bend[0];
      const rise=(v-gatePoint(offset)[1])/gateRun+Math.abs(u-side.toe[0])/splay;
      return low+(high-low)*THREE.MathUtils.clamp(rise,0,1);
    });
  }
  walk.splice(index,1,point(half+flare),point(half,run),point(0,run),
    point(-half,run),point(-half-flare));
  // Change finish only along the bulkhead. Split at the paired survey
  // vertices so the Chestnut and truck ramp notches stay exactly in place.
  const southEnd=curb[index-1],northEnd=curb[truck+1];
  const southLip=walk.indexOf(southEnd),northLip=walk.indexOf(northEnd);
  const northWall=walk.findLastIndex(([u])=>u===northEnd[0]);
  const southWall=walk.findLastIndex(([u])=>u===southEnd[0]);
  ground.floor(concrete,[...walk.slice(0,southLip+1),...walk.slice(southWall)].map(xy),high);
  // Cast the two truck approaches into the same level surface as the
  // sidewalk. Split the polygon at the back of the ramps rather than
  // drawing a second slab over the pedestrian route.
  const drive=walk.indexOf(southBack);
  const walkWidth=walk[northWall][1]-finish;
  const southSill=back(truckSouth,walkWidth),northSill=back(truckNorth,walkWidth);
  const backBend=walk.findLastIndex(([u])=>u===start);
  ground.floor(paving.walk,[...walk.slice(southLip,drive+1),southSill,
    ...walk.slice(backBend,southWall+1)].map(xy),high);
  ground.floor(paving.walk,[...walk.slice(drive+1,northLip+1),
    ...walk.slice(northWall,backBend),northSill].map(xy),high);
  const truckPaving=paving.walk.clone();
  truckPaving.color.set('#b7b0a5');
  ground.floor(truckPaving,[southBack,northBack,northSill,southSill].map(xy),high);
  // Split on the two surveyed ends of the Pier 33 block. Turn the slab
  // grid with the long street wall, including the recess at the gate.
  const landingStart=walk.findIndex(([u])=>u===-1357.32);
  const landingEnd=landingStart+1;
  const corner=walk.findLastIndex(([u])=>u===south35[0]);
  const entry=walk.findLastIndex(([u])=>u===walk[landingStart][0]);
  const approach=walk.findIndex(([u])=>u===-1297.76);
  const inside=walk.findLastIndex(([u])=>u===walk[approach][0]);
  ground.floor(concrete,[...walk.slice(northLip,approach+1),...walk.slice(inside,northWall+1)].map(xy),high);
  ground.floor(paving.walk,[...walk.slice(approach,landingStart+1),...walk.slice(entry,inside+1)].map(xy),high);
  // Turn the joint square to the Pier 35 wall at its south corner,
  // outside the crossing. Keep the surveyed bend in the sidewalk.
  const a=walk[landingStart],b=walk[landingEnd];
  const t=(width35/2-relative35(...a)[0])/(relative35(...b)[0]-relative35(...a)[0]);
  const joint=a.map((v,i)=>v+t*(b[i]-v));
  ground.floor(landingWalk,[a,joint,walk[corner],walk[entry]].map(xy),high);
  ground.floor(terminalWalk,[joint,...walk.slice(landingEnd,corner+1)].map(xy),high);
  const driveway=(x,z)=>{
    const [u,v]=pierCoordinates(x,z);
    const distance=v-at(u)[1],sideRise=Math.max(0,u-south,north-u)/wing;
    return low+(high-low)*THREE.MathUtils.clamp(distance/depth+sideRise,0,1);
  };
  for(const ring of [[cuts[0],cuts[1],at(south,depth)],
    [cuts[1],cuts[2],at(north,depth),at(south,depth)],[cuts[2],cuts[3],at(north,depth)]])
    ground.floor(apron,ring.map(xy),driveway);
  const grade=(x,z)=>{
    const [u,v]=pierCoordinates(x,z), s=u-u0;
    const t=(v-edge(s))/run+Math.max(0,Math.abs(s)-half)/flare;
    return low+(high-low)*THREE.MathUtils.clamp(t,0,1);
  };
  for(const side of [-1,1]){
    const width=side*half, end=side*(half+flare);
    ground.floor(apron,[point(0),point(width),point(width,run),point(0,run)].map(xy),grade);
    // Split at the bend in the Chestnut curb so both halves follow grade.
    const endPad=width-side*.065;
    warningPanel(batch,[point(0,.14),point(endPad,.14),point(endPad,.74),point(0,.74)].map(xy),grade);
    ground.floor(paving.walk,[point(width),point(end),point(width,run)].map(xy),grade);
  }
  // Roll the curb into the gutter and lower the cap across each flare.
  // All segments run in decreasing station order, facing the sidewalk.
  function lip(a,b,ya,yb,painted=false){
    // Offset parallel to the gutter stations, so the bevels share
    // vertices at each bend and meet the dropped pan at both ramps.
    // The curb rolls over into the pan. Fade the bevel at the bottom
    // of each flare so the surface meets the crossing without a step.
    const section=([u,v],y)=>{
      const h=y-low;
      const at=(d,t)=>{
        const [x,z]=xy([u,v-d]);
        return [x,low+h*t,z];
      };
      return [at(0,1),at(.177,.98),at(.201,.9),at(.214,.75),at(.22,.08),at(.254,0)];
    };
    const l=section(a,ya),r=section(b,yb);
    for(let i=0;i<l.length-1;i++){
      const material=i===4?reveal:painted?redCurb:i===0?paving.cap:curbStone;
      ground.quad(material,l[i],r[i],r[i+1],l[i+1]);
    }
  }
  return (a,b)=>{
    if(a===curb[truck]){
      lip(cuts[0],cuts[1],high,low);
      lip(cuts[1],cuts[2],low,low);
      lip(cuts[2],cuts[3],low,high);
      lip(cuts[3],b,high,high);
    }else if(b===curb[index]){
      // The street view shows a red curb south of the crossing. Its
      // length is estimated. Keep the flared ramp and its mouth clear.
      const stop=point(half+flare+5.4);
      lip(a,stop,high,high);
      lip(stop,point(half+flare),high,high,true);
      lip(point(half+flare),point(half),high,low);
    }else if(a===curb[index]){
      lip(point(-half),point(-half-flare),low,high);
      // The December view also shows a short red return on the
      // arch side, ending before the call box. Length is estimated.
      const stop=point(-half-flare-3.4);
      lip(point(-half-flare),stop,high,high,true);
      lip(stop,right.wing,high,high);
      lip(right.wing,right.toe,high,low);
    }else if(a===bend){
      lip(left.toe,left.wing,low,high);
      lip(left.wing,b,high,high);
    }else lip(a,b,high,high);
  };
}

// Loading zones and painted cycle buffers from the Bay Street aerial.
// Follow the terminal curb from the marina bend to the zebra crossing.
// All markings are flush scenery on the existing asphalt.
function terminalLanes35(batch,paint){
  const run=(s,d)=>point35(s,d-.01*s);
  const line=(a,b)=>batch.strip(paint,[run(...a),run(...b)],.125,-.068);
  const path=points=>{
    for(let i=1;i<points.length;i++)line(points[i-1],points[i]);
  };
  for(let s=-43;s<36;s+=7.5)line([s,21.52],[s+2.8,21.52]);
  // Two rounded end islands leave a broad opening in front of the arch.
  for(const sign of [-1,1]){
    const start=sign*7.8;
    const mark=(s,d)=>[start+sign*s,d];
    const nose=[[0,11.45],[0,16.88],[.21,17.64],[.73,18.15],[1.62,18.33],
      [2.41,18.12],[2.97,17.5],[3.18,16.62],[3.52,15.67],[4.18,15.21],[5.2,15.09]];
    path(nose.map(([s,d])=>mark(s,d)));
    if(sign<0){
      path([mark(5.2,15.09),[-30,15.09],[-36,15.52],[-44.7,17.03]]);
      path([mark(0,11.45),[-30,11.45],[-36,11.91],[-44.7,13.76]]);
    }else{
      line(mark(0,11.45),[40.98,11.45]);
      line(mark(5.2,15.09),[40.42,15.09]);
    }
  }
  // The northern buffer tapers with the bend. Both sets of chevrons
  // point south and finish before the pedestrian crossing.
  for(let s=8.9;s<39;s+=4.48) path([[s,11.48],[s+1.75,13.28],[s,15.06]]);
  path([[-25.6,11.45],[-25.6,18.38],[-22.1,18.38],[-22.1,15.09]]);
  path([[-25.6,17.74],[-22.1,15.09]]);
  path([[-41.6,13.13],[-39.4,14.34],[-41.1,16.37]]);
  path([[-36.4,11.99],[-34.3,13.65],[-36.1,15.53]]);
  path([[-30.9,11.56],[-29.1,13.31],[-30.8,15.15]]);
}

function landingMedian(fill,bed,ramp,start,bend,stop){
  // The track bed runs straight past the landing's curb returns. Continue
  // the two stone margins of the North Point palm median to Bay Street.
  // Taper to the platform approaches. Widths estimated from the aerial.
  const [inland,bay]=surveyedTracks(curb.at(-1)[0],start)
    .map(line=>line.map(p=>pierCoordinates(...p)));
  bed.map=new THREE.TextureLoader().load(new URL('./textures/pier-31-setts.webp',import.meta.url).href);
  bed.map.colorSpace=THREE.SRGBColorSpace;
  bed.map.wrapS=bed.map.wrapT=THREE.RepeatWrapping;
  bed.map.repeat.setScalar(.5);
  bed.map.rotation=-.37;
  bed.map.anisotropy=8;
  const edge=ramp.clone();
  edge.color.set('#c5b49c');
  const sections=bay.map(([u,v],i)=>{
    const inner=inland[i][1];
    const taper=THREE.MathUtils.smoothstep(u,stop,bend);
    const cityEdge=inner-2.15-taper*2.8, waterEdge=v+2.15+taper*4.25;
    // Align the butt joint exactly with the ends of the planting strips.
    const a=i===bay.length-1?-80.63:cityEdge,b=i===bay.length-1?-64.21:waterEdge;
    return [a,a+.25,inner-1.45,v+1.45,b-.25,b].map(d=>[u,d]);
  });
  const bands=[ramp,edge,bed,edge,ramp];
  for(let i=1;i<sections.length;i++){
    const a=sections[i-1],b=sections[i];
    // Leave the crossing and the boarding pads above the track bed.
    bands.forEach((mat,j)=>{
      fill([a[j],b[j],b[j+1],a[j+1]],-.083,mat);
    });
  }
}

function landingDivider(batch,trim,start,outside,stop){
  // Keep a continuous dash cadence through the bend, independent of the
  // number of chords in the cycle lane. Match the Chestnut lane spacing.
  const divider=[start,...outside.map(([u,v])=>[u,v+1.72]),stop]
    .map(([u,v])=>new THREE.Vector2(u,v-5.17));
  let distance=0;
  for(let i=1;i<divider.length;i++){
    const a=divider[i-1],b=divider[i],length=a.distanceTo(b);
    const along=d=>xy(a.clone().lerp(b,d/length).toArray());
    for(let d=-(distance%9);d<length;d+=9){
      if(d+3>0)batch.strip(trim,[along(Math.max(d,0)),along(Math.min(d+3,length))],.14,-.066);
    }
    distance+=length;
  }
}

export function buildNorthPointFront(batch,ground,wall,solid,parent,{roads,concrete,paving,sea}){
  const m={entryShade:solid('#20272a'),stucco:solid('#e1e4e9'),trim:solid('#eff0f0'),lip:solid('#ced1d6'),reveal:solid('#696d74'),vault:solid('#cacbd0'),
    flagRed:solid('#966368'),shutter:solid('#6e706c'),iron:solid('#444642'),frame:solid('#535950'),glass:solid('#758078'),
    roof:solid('#9d9e98'),enamel:solid('#3e5663'),lamp:solid('#dce1d6')};
  for(const mat of [m.stucco,m.trim]){mat.emissive.set('#c0cddd');mat.emissiveIntensity=.31;}
  // Lightly scored plaster reads across broad walls; the narrow, recessed
  // joints leave the arch stones and cornice as the strongest lines.
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=256;
  const ctx=canvas.getContext('2d'),pixels=ctx.createImageData(512,256);
  let seed=2931;
  for(let y=0;y<256;y++)for(let x=0;x<512;x++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const row=Math.floor(y/32),joint=y%32===0 || (x+row%2*35)%70===0;
    const value=(joint?211:246)+(seed/4294967296-.5)*11+2.4*Math.sin(x*.035+Math.cos(y*.071));
    const i=(y*512+x)*4;pixels.data[i]=pixels.data[i+1]=pixels.data[i+2]=value;pixels.data[i+3]=255;
  }
  ctx.putImageData(pixels,0,0);
  const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;
  map.wrapS=map.wrapT=THREE.RepeatWrapping;map.repeat.set(1/12.8,1/6.4);map.anisotropy=8;
  const basis=wall(xy(site(0,0)),xy(site(1,0)));
  m.stucco.map=map;m.stucco.userData.wallTiling=true;m.stucco.userData.wallBasis=[basis.tx,basis.tz];
  const fill=(ring,y,mat)=>ground.floor(mat,ring.map(xy),y);
  buildMarinaPark(batch,ground,wall,solid,parent,{roads,concrete,sea});
  buildAquarium(batch,ground,wall,solid,parent,{roads,concrete});
  const baySurface=buildBayStop(batch,ground,wall,point35,(x,z)=>relative35(...pierCoordinates(x,z)),parent,solid,{concrete,roads,paving,trim:m.trim});
  const cycleway=solid('#789782'),curbstone=solid('#b4ada1');
  // At the landing the lane fans out across the red curb return.
  // Fit the traffic side independently of the tight gutter bends. The
  // intermediate offsets are estimates from the August 2024 street view.
  const first=curb.indexOf(landingCurb[0]),last=first+landingCurb.length;
  const landingLane=concrete.clone();
  landingLane.map=new THREE.TextureLoader().load(new URL('./textures/transit-concrete.webp',import.meta.url).href);
  landingLane.map.wrapS=landingLane.map.wrapT=THREE.RepeatWrapping;
  landingLane.map.colorSpace=THREE.SRGBColorSpace;
  landingLane.map.anisotropy=4;
  landingLane.map.repeat.setScalar(.42);
  landingLane.color.set('#95c3a6');
  const ramp=landingLane.clone();
  ramp.color.set('#dbd6cc');
  const landingAxis=wall(xy(landing.building.at(-1)),xy(landing.building[0]));
  const frontageWalk=promenadePaving(concrete,landingAxis).walk;
  frontageWalk.color.set('#d7cdc0');
  const redCurb=solid('#ad4b40');
  // Use the stop's exposed concrete along the unpainted run to Bay.
  // Lay the joints along the street instead of the world axes.
  const curbFace=wall(xy(curb[last]),xy(curb[last+1]));
  const landingStone=solid('#e3dcd3');
  landingStone.map=new THREE.TextureLoader().load(new URL('./textures/transit-curb.webp',import.meta.url).href);
  landingStone.map.colorSpace=THREE.SRGBColorSpace;
  landingStone.map.wrapS=THREE.RepeatWrapping;
  landingStone.map.repeat.set(1/1.5,1/.154);
  landingStone.map.offset.y=.09/.154;
  landingStone.map.anisotropy=8;
  landingStone.userData={wallTiling:true,wallBasis:[curbFace.tx,curbFace.tz]};
  const bayStone=landingStone.clone();
  const terminalAxis=wall(point35(0,0),point35(1,0));
  const terminalWalk=promenadePaving(concrete,terminalAxis).walk;
  terminalWalk.color.copy(frontageWalk.color);
  bayStone.userData.wallBasis=[terminalAxis.tx,terminalAxis.tz];
  const chestnutStone=landingStone.clone();
  chestnutStone.userData.wallBasis=[basis.tx,basis.tz];
  const chestnutPaving=promenadePaving(concrete,basis);
  chestnutPaving.walk.color.set('#d4c7bb');
  const curbLip=chestnutRamp(ground,batch,concrete,chestnutStone,m.reveal,ramp,redCurb,chestnutPaving,frontageWalk,terminalWalk);
  const channel=ramp.clone();
  channel.color.set('#9e9992');
  const landingRoad=roads.clone();
  landingRoad.map=new THREE.TextureLoader().load(new URL('./textures/herb-caen-asphalt.webp',import.meta.url).href);
  landingRoad.map.colorSpace=THREE.SRGBColorSpace;
  landingRoad.map.wrapS=landingRoad.map.wrapT=THREE.RepeatWrapping;
  landingRoad.map.repeat.setScalar(.095);
  landingRoad.map.anisotropy=8;
  landingRoad.color.set('#dddcd9');
  baySurface.road.map=landingRoad.map;
  baySurface.road.color.set('#c4c3be');
  terminalLanes35(batch,m.trim);
  const street=landingRoad.clone();
  street.color.set('#c5c3c0');
  // Blend into the straight traffic stripe at each end. The outer
  // edge takes a wider arc past the entrance than the red curb does.
  // Keep the gutter on its surveyed line. Offsets are photo estimates.
  const knots=[curb[first-1],[-1337.05,-58.04],[-1342.4,-60.47],[-1349.38,-60.42],curb[last]];
  const slopes=knots.map(([u,v],i)=>{
    const [a,b]=i===0?curb[first-2]:i===knots.length-1?curb[last+1]:knots[i-1];
    if(i===0||i===knots.length-1)return (v-b)/(u-a);
    const [c,d]=knots[i+1];
    return (d-b)/(c-a);
  });
  const outside=[];
  for(let i=1;i<knots.length;i++){
    const [u,v]=knots[i-1],[x,z]=knots[i],span=(x-u)/3;
    const curve=new THREE.CubicBezierCurve(
      new THREE.Vector2(u,v),new THREE.Vector2(u+span,v+span*slopes[i-1]),
      new THREE.Vector2(x-span,z-span*slopes[i]),new THREE.Vector2(x,z));
    for(const p of curve.getPoints(10).slice(i===1?0:1))outside.push([p.x,p.y-1.72]);
  }
  // Continue the street cross section around the landing bend. The
  // cycle lane meets the concrete pan at the same grade at both ends.
  // Street view shows a pale concrete apron between the green lane
  // and red return. Widen the pan through the bend, tapering to the
  // original gutter at the two straight joints. Widths are estimates.
  const pan=ramp.clone();
  pan.color.set('#c4bdb0');
  const panEdge=i=>{
    const [u,v]=curb[i];
    // The exposed pan flares into the cutback at the red curb.
    // Ease the outer joint through both bends, leaving the lane stripe fixed.
    const flare=THREE.MathUtils.smoothstep(-u,1337.05,1344.52)
      *(1-THREE.MathUtils.smoothstep(-u,1346.24,1357.32));
    return [u,v-.38-.49*flare];
  };
  // The two edges have different radii. Split at the union of their
  // stations so the riding surface and both shoulders share each seam.
  const inside=curb.slice(first-1,last+1).map((_,i)=>panEdge(first-1+i));
  const stations=[...new Set([...inside,...outside].map(([u])=>u))].sort((a,b)=>b-a);
  function ordinate(line,u){
    const j=line.findIndex(([x])=>x<=u);
    if(j===0)return line[0][1];
    const [a,b]=line[j-1],[c,d]=line[j];
    return THREE.MathUtils.lerp(b,d,(u-a)/(c-a));
  }
  // Lift the traffic side through the curve, easing back to the
  // original grades on both straights. The gutter remains the low edge.
  const seal=pan.clone();
  seal.color.set('#817c73');
  // Carry the asphalt shoulder and both slopes of the stripe along
  // the actual curved edge instead of leaving a raised painted ribbon.
  let previous;
  function laneRow(u,outer,inner,blend){
    const high=-.077+.012*blend;
    const section=[[outer-.46,-.09],[outer-.13,high+.004,landingRoad],
      [outer,high+.004,m.trim],[outer+.07,high,landingLane],
      [inner-.037,-.077,landingLane],[inner,-.077,seal]];
    const row=section.map(([v,h])=>{const [x,z]=xy([u,v]);return [x,h,z];});
    if(previous)for(let j=1;j<row.length;j++)
      ground.quad(section[j][2],previous[j-1],row[j-1],row[j],previous[j]);
    previous=row;
  }
  // Grade the straight approach with the same section as the bend.
  // Share the final row at the spline joint, where both falls level out.
  const palmEnd=first-2, bayJoint=last+1;
  for(let i=first-2;i<first;i++){
    const [a,b]=curb[i-1],[x,z]=curb[i];
    const steps=Math.ceil((a-x)/1.5);
    for(let j=0;j<steps;j++){
      const u=THREE.MathUtils.lerp(a,x,j/steps),v=THREE.MathUtils.lerp(b,z,j/steps);
      const blend=THREE.MathUtils.smoothstep(curb[first-3][0]-u,0,5)
        *THREE.MathUtils.smoothstep(u-curb[first-1][0],0,6);
      laneRow(u,v-1.72,v-.38,blend);
    }
  }
  for(const u of stations){
    const blend=THREE.MathUtils.smoothstep(inside[0][0]-u,0,4)
      *THREE.MathUtils.smoothstep(u-inside.at(-1)[0],0,4);
    laneRow(u,ordinate(outside,u),ordinate(inside,u),blend);
  }
  landingMedian(fill,baySurface.median,ramp,curb[palmEnd][0],curb[last][0],curb[bayJoint][0]);
  // The curb changes direction inside the Bay Street ramp. Clip
  // the approach to the south jamb, including the green lane, gutter
  // and the stone return, without shortening the asphalt underneath.
  const bayCut=[41.78,45.58];
  const rampJamb=offset=>{
    const [u,v]=curb[last],[x,z]=curb[bayJoint];
    const start=relative35(u,v+offset)[0],end=relative35(x,z+offset)[0];
    const t=(start-bayCut[1])/(start-end);
    return [u+t*(x-u),v+offset+t*(z-v)];
  };
  landingDivider(batch,m.trim,curb[palmEnd],outside,rampJamb(0));
  function terminalCurb(a,b){
    const from=relative35(...a),to=relative35(...b);
    const section=(s,offset,y)=>{
      const t=(s-from[0])/(to[0]-from[0]);
      const [x,z]=point35(s,THREE.MathUtils.lerp(from[1],to[1],t)+offset);
      return [x,y,z];
    };
    // The shelter photograph shows a short green approach at the
    // passenger entrance. Its length and the pan width are estimates.
    const profile=[[-.21,.055],[-.21,.061,curbstone],[-.025,.061,curbstone],
      [-.006,.052,bayStone],[0,.033,bayStone],[0,-.056,bayStone],
      [.18,-.085,channel],[.37,-.079,channel],[.43,-.077,channel],
      [1.65,-.077,baySurface.road],[1.72,-.073,baySurface.road],
      [1.85,-.073,m.trim],[2.17,-.09,baySurface.road]];
    const run=(start,end,green)=>{
      if(start<=end)return;
      const row=s=>profile.map(([offset,y])=>section(
        Math.min(s,bayCut[0]-.1467*Math.max(0,offset)),offset,y));
      const left=row(start),right=row(end);
      for(let k=1;k<profile.length;k++){
        const [offset,,material]=profile[k];
        const mat=green && offset>.43 && offset<=1.72?landingLane:material;
        ground.quad(mat,left[k-1],right[k-1],right[k],left[k]);
      }
      if(start>bayCut[0]){
        batch.quad(bayStone,left[0],left[2],left[4],left[5]);
      }
    };
    const split=THREE.MathUtils.clamp(29.65,to[0],from[0]);
    run(from[0],split,true);
    run(split,to[0],false);
  }
  // The first two marina segments continue the same granite face,
  // drainage pan and cycle stripe. Share the terminal end section
  // so the return cannot leave an open wedge at the apron boundary.
  terminalCurb(marinaPlan.street[0],marinaPlan.street[1]);
  terminalCurb(marinaPlan.street[1],marinaPlan.street[2]);
  for(let i=1;i<curb.length;i++){
    const a=curb[i-1],b=curb[i];
    const band=(lo,hi)=>[[a[0],a[1]+lo],[b[0],b[1]+lo],[b[0],b[1]+hi],[a[0],a[1]+hi]];
    const pavingBand=(lo,hi)=>i===bayJoint
      ? [[a[0],a[1]+lo],rampJamb(lo),rampJamb(hi),[a[0],a[1]+hi]]
      : band(lo,hi);
    const course=(lo,y0,hi,y1,mat)=>ground.floor(mat,pavingBand(lo,hi).map(xy),(x,z)=>{
      const [u,v]=pierCoordinates(x,z);
      const offset=v-a[1]-(u-a[0])*(b[1]-a[1])/(b[0]-a[0]);
      return y0+(y1-y0)*(offset-lo)/(hi-lo);
    });
    const besidePier35=a[0]<=south35[0] && b[0]>=north35[0]-8;
    // Carry the asphalt cycle lane, gutter and through lanes past both
    // freight openings, up to the next survey bend by the north wing.
    const oppositeArch=a[0]>=-1216.55 && a[0]<=-1133.6;
    // Carry the same paved cross section to the straight joint south of
    // the curved station entrance. The spline meets it at first-1.
    const alongLanding=i===last+1 || (i>=first-2 && i<first);
    const road=oppositeArch ? street : (i>=first-2 && i<=last+1) ? landingRoad : roads;
    if(a[0]<=chestnutMouth[0] && a[0]>=-1216.55){
      // Butt the asphalt against the profiled inland lanes instead of
      // drawing flat triangles under their tapered ends.
      const west=3.75-westOffset;
      fill(band(-48,west),-.09,street);
      fill(band(west+westWidth,0),-.09,street);
    }else fill(band(-48,0),-.09,besidePier35?baySurface.road:road);
    if(i<=palmEnd)fill(band(-23,-10.9),-.08,paving);
    // Use the same shallow trough on the straight approach and around
    // the red landing return. Keep its toe inside the curb profile and
    // carry the lane grade to the joint without a raised outside lip.
    const landingBend=i>=first && i<=last;
    if(landingBend){
      // Drain the entire flared pan into the same trough as the
      // straight gutter. Share the exact outside edge with the lane.
      const row=j=>{
        const [u,v]=curb[j],[,outer]=panEdge(j);
        const point=(z,y)=>{
          const [x,d]=xy([u,z]);
          return [x,y,d];
        };
        return [point(outer,-.077),point(v-.33,-.079),
          point(v-.18,-.085),point(v,-.055)];
      };
      const prev=row(i-1),next=row(i);
      for(let j=1;j<prev.length;j++)
        ground.quad(pan,prev[j-1],next[j-1],next[j],prev[j]);
    }else if(alongLanding){
      course(-.38,-.077,-.33,-.079,channel);
      course(-.33,-.079,-.18,-.085,channel);
      course(-.18,-.085,0,-.055,channel);
    }
    if(!landingBend && !besidePier35){
      // At the landing bend the green lane already follows the spline.
      const lane=oppositeArch?street:cycleway;
      if(i===bayJoint){
        fill(pavingBand(-1.65,-.417),-.077,landingRoad);
        fill(pavingBand(-.417,-.38),-.077,seal);
      }else if(!alongLanding)fill(band(oppositeArch?-1.96:-1.72,oppositeArch?-.64:-.16),-.077,lane);
    }
    if(oppositeArch){
      // Trim the two stripes perpendicular to the Chestnut crossing.
      // The change of curb direction lies inside the unpainted interval.
      function crossingStripe(lo,hi,y){
        const ends=band(lo,hi);
        if(a[0]===-1158.98 || b[0]===-1158.98){
          const sign=a[0]===-1158.98 ? -1 : 1;
          const slope=(b[1]-a[1])/(b[0]-a[0]);
          for(const j of sign<0?[0,3]:[1,2]){
            const shift=(sign*2.04-(j<2?lo:hi)*.202)/(1+.202*slope);
            ends[j][0]+=shift;
            ends[j][1]+=shift*slope;
          }
        }
        fill(ends,y,m.trim);
      }
      // Carry the cycle lane down into the carriageway rather than
      // leaving a vertical step outside the edge stripe. The green
      // conflict patch lies in front of the lowered gate apron.
      course(-2.36,-.09,-1.96,-.077,street);
      crossingStripe(-1.96,-1.84,-.065);
      if(a===chestnutMouth){
        const at=(u,d)=>[u,a[1]+(b[1]-a[1])*(u-a[0])/(b[0]-a[0])-d];
        fill([at(-1177.8,.68),at(-1174.9,.68),at(-1174.9,1.81),at(-1177.8,1.81)],-.071,landingLane);
      }
      // Concrete drainage channel and asphalt seam along the bulkhead.
      // A shallow V returns the asphalt edge to the granite toe.
      // Keep the low point above the lane and the ramp landing flush.
      course(-.64,-.077,-.60,-.075,m.iron);
      course(-.60,-.075,-.36,-.076,channel);
      course(-.36,-.076,-.254,-.063,channel);
      fill(band(-.254,0),-.063,channel);
      // The white lane divider breaks into dashes beyond Chestnut.
      if(a[0]===-1216.55){
        const length=Math.hypot(b[0]-a[0],b[1]-a[1]);
        const stripe=d=>[a[0]+d*(b[0]-a[0])/length,a[1]+d*(b[1]-a[1])/length-5.17];
        for(let d=0;d+3<length;d+=9)
          batch.strip(m.trim,[stripe(d),stripe(d+3)].map(xy),.14,-.066);
      }else crossingStripe(-5.24,-5.10,-.066);
    }
    if(oppositeArch){
      curbLip(a,b);
    }else if(i===bayJoint){
      // Join the asphalt lane to the curb with a shallow concrete pan.
      // Match the existing grades at the gutter and lane. The white
      // stripe and asphalt taper sit outside the riding surface.
      course(-2.18,-.09,-1.85,-.073,landingRoad);
      fill(pavingBand(-1.85,-1.72),-.073,m.trim);
      course(-1.72,-.073,-1.65,-.077,landingRoad);
    }else if(besidePier35){
      // Sweep the granite, gutter, cycle lane and stripe together.
      // The same section at the survey vertex closes the north bend.
      // Cut each course on the diagonal of the Bay Street crossing.
      if(b===curb.at(-1)){
        // The sidewalk surveys overlap by half a metre. Ease into
        // the park vertex before the two pavement edges diverge.
        const splice=a.map((v,j)=>THREE.MathUtils.lerp(v,b[j],.8));
        terminalCurb(a,splice);
        terminalCurb(splice,marinaPlan.street[0]);
      }else terminalCurb(a,b);
    }else if(!alongLanding && !landingBend){
      const f=wall(xy(a),xy(b));
      f.box(m.lip,0,f.length,-.09,.056,-.07,.06);
    }
  }
  landingCurbPaint(parent,solid,[...curb.slice(first-3,bayJoint),rampJamb(0)],batch,landingStone,ramp);
  buildNorthPointMedian(ground,wall,paving,solid('#9b978e'));
  // Twin-arm median light and paired waterfront banners, September 2026 Street View.
  const pole=site(-134.55,-19.56);
  const post=wall(xy(pole),xy(site(-133.55,-19.56)));
  streetLamp(batch,wall,{iron:solid('#809694'),lamp:m.lamp},...pole,8.98);
  const [postX,postZ]=xy(pole);
  turned(batch,solid('#41689a'),postX,postZ,[[.13,.43],[.24,.46],[.35,.39],[.91,.28],[1.18,.20],[1.54,.15]],16);
  const navy=solid('#364b69'),vermillion=solid('#a44b32');
  for(const [a,b,cloth] of [[-.89,-.11,navy],[.11,.89,vermillion]]){
    post.box(cloth,a,b,4.23,6.15,-.018,.018);
    for(const h of [4.21,6.15])post.box(m.frame,a-.03,b+.03,h,h+.035,-.025,.025);
  }
  for(let j=0;j<3;j++){
    const y=5.16+.28*j;
    batch.quad(m.trim,post.point(-.89,y,.021),post.point(-.11,y+.29,.021),
      post.point(-.11,y+.42,.021),post.point(-.89,y+.13,.021));
  }
  for(const line of surveyedTracks(curb.at(-1)[0],curb[0][0])){
    for(let i=1;i<line.length;i++){
      const track=wall(line[i-1],line[i]);
      for(const s of [-.7175,.7175])track.box(m.iron,0,track.length,-.084,-.050,s-.035,s+.035);
      beam(batch,m.frame,track.point(0,5.78,0),track.point(track.length,5.78,0),.016);
    }
  }
  chestnutWest(batch,ground,concrete,ramp,m.trim,street);
  // Bridge the narrow render seam between the inset walking polygon and
  // the facade. Keep collision limits and all threshold elevations unchanged.
  batch.floor(chestnutPaving.walk,[site(-83,-.85),site(38.17,-.85),site(38.17,.65),site(-83,.65)].map(xy),.045);
  // Continue the existing service paving up to the freight shed behind
  // the south corner. Neither infill extends the walkable polygon.
  batch.floor(paving,[site(38,-1),site(75,-1),site(75,1),site(38,1)].map(xy),.028);
  batch.floor(paving,[site(37.9,0),site(40,0),shed29[0],shed29[1],site(37.9,10.8)].map(xy),.032);
  chestnutTurn(batch,ground,ramp,m.trim,solid('#e2b451'));
  // The cruise driveway leads past the small tile-roofed building. This
  // ground is outside the walking strip, as is the working yard behind it.
  fill([[-1055.5,8.1],[-1142.54,-7.53],[-1156.48,31.86],[-1189.45,199.11],[-1055.44,87.88],[-1055.5,41]],.035,paving);
  buildBeltOffice(batch,ground,wall,solid,concrete);
  const yellow=solid('#d7ad57');
  fill(inboundRamp,(x,z)=>{
    const [u]=pierCoordinates(x,z);
    return -.063+.188*THREE.MathUtils.clamp((u+1153.5)/4.9,0,1);
  },concrete);
  fill(platform,.125,concrete);fill(inboundPlatform,.125,concrete);fill(platformWalk,-.082,street);
  // Use one axis from the centre of the flared cut to the platform.
  // Trim the side lines to the two curb tangents. The bars stop inside
  // these lines rather than overlapping at their ends.
  const crossingFace=wall(xy(chestnutMouth),xy([-1156.94,-29.24]));
  const start=curb.indexOf(chestnutMouth);
  const paint=(a,b,x,y)=>batch.quad(m.trim,crossingFace.point(a,-.059,x),
    crossingFace.point(b,-.059,x),crossingFace.point(b,-.059,y),crossingFace.point(a,-.059,y));
  for(const side of [-1,1]){
    const [u,v]=xy(curb[start+side]),[x,z]=crossingFace.origin;
    const along=(u-x)*crossingFace.tx+(v-z)*crossingFace.tz;
    const across=(v-z)*crossingFace.tx-(u-x)*crossingFace.tz;
    paint(.38+1.52*along/Math.abs(across),crossingFace.length,side*1.46,side*1.58);
  }
  for(let j=0;j<7;j++){
    const center=.78+j*(crossingFace.length-1.34)/6;
    paint(center-.245,center+.245,-1.46,1.46);
  }
  for(const ring of [platform,inboundPlatform]){
    for(let i=0;i<ring.length;i++){
      if(ring===inboundPlatform && i===3)continue; // sloped approach meets this end
      const w=wall(xy(ring[i]),xy(ring[(i+1)%ring.length]));
      w.box(yellow,0,w.length,-.075,.125,-.07,.07);
    }
  }
  const rail=solid('#416c77'),canopy=solid('#bfcec0');
  const screen=new THREE.MeshBasicMaterial({color:'#b1cecc',transparent:true,opacity:.21,
    side:THREE.DoubleSide,depthWrite:false});
  for(const {centre:[u,v],direction} of shelters){
    const w=wall(xy([u,v]),xy([u+direction,v+.202*direction]));
    muniShelter(batch,w,parent,{iron:m.frame,rail,screen,roof:canopy},'CHESTNUT',true);
  }
  for(const [a,b] of roadsideRails){
    const w=wall(xy(a),xy(b)), spans=Math.ceil(w.length/3.5);
    for(let j=0;j<spans;j++){
      const left=j*w.length/spans+.08,right=(j+1)*w.length/spans-.08;
      for(const u of [left,right])beam(batch,rail,w.point(u,.13,0),w.point(u,1.07,0),.055);
      for(const h of [.80,1.07])beam(batch,rail,w.point(left,h,0),w.point(right,h,0),.055);
    }
  }
  for(let j=0;j<4;j++){
    const [x,z]=xy([-1157.1+j*.22,-32.45-j*.42]);
    turned(batch,yellow,x,z,[[.03,.075],[.96,.058]],8);
  }
  const entranceBlue=solid('#427589');
  entranceBlue.emissive.set('#204053');
  // Keep the skirt inside the existing 23 cm half-width of the obstacles.
  promenadeLanterns(batch,parent,[
    ...northLanterns.map(p=>[...xy(p),1,.85]),
    ...pier31Lanterns.map(p=>[...xy(p),.85])
  ],m.enamel,m.lamp);
  promenadeLanterns(batch,parent,[[...xy(doorLantern),.85]],entranceBlue,m.lamp);
  const facade=wall(xy(site(0,0)),xy(site(1,0)));
  const glass=new CurtainWallGlazing([reflectionBox(shed29.map(xy),9.8)],{steelSash:true,waterLevel:-2.2});
  const pier31=pier31Finishes(m,solid);
  const wing31=[site(-149.80,0),site(-149.80,11.28),site(-133.60,11.28),site(-133.60,0)];
  landingWing(batch,wall,wing31.map(xy),pier31,glass);
  // Three existing Pier 31 bays and eight Pier 29 bays share this run.
  // Keep the truck openings on their surveyed stations. Compress the bay
  // against the arch to the width of the pedestrian bay opposite.
  const joint=joint29;
  pier31Wing(facade,pier31,glass,[-108.50,-103.78,-93.06,joint],0);
  const sharedFinish=pier29Finishes(m,solid);
  const northBays=Array.from({length:6},(_,i)=>joint+i*pitch29);
  const pier29=pier29Facade(facade,sharedFinish,truckNorth,pitch29);
  pier29.streetGlass=pier29Glass(facade,solid);
  const jamb=2*pedestrianDoor-12.55;
  northBays.push((northBays.at(-1)-jamb)/2,-jamb,-12.55);
  // The crossing view shows a second closed service leaf in the narrow
  // north bay. Mirror the south station within the existing wall line.
  pier29Wing(facade,pier29,glass,northBays,{door:-pedestrianDoor,truckBays:[3,4]});
  pier29Wing(facade,pier29,glass,[12.55,jamb,27.86,38.17],{door:pedestrianDoor,corner:true});
  // The aerial shows the deeper street wing meeting the green shed
  // roof. Continue the return bays to that joint (spacing estimated).
  const end29=wall(xy(site(38.17,0)),xy(shed29[0]));
  const endPlaster=pier29.stucco.clone();
  endPlaster.userData.wallBasis=[end29.tx,end29.tz];
  pier29Wing(end29,{...pier29,stucco:endPlaster,streetGlass:pier29Glass(end29,solid,true)},glass,[0,5.40,10.8,17.02,end29.length],{returnWall:true});
  // The street wing closes the short blind return. Estimate the
  // stonework from the adjacent corner. The shed dies into this face.
  const rear=wall(xy(shed29[0]),xy(shed29.at(-1)));
  const masonry=sharedFinish.stucco.clone();
  masonry.userData.wallBasis=[rear.tx,rear.tz];
  const shoulder=rear.length,stop=Math.hypot(...shed29[1].map((v,i)=>v-shed29[0][i]));
  rear.box(masonry,0,shoulder,.04,11.12,-.46,0);
  rear.box(pier29.edge,0,shoulder,11.12,11.21,-.63,.18);
  rear.box(pier29.joint,0,shoulder,11.02,11.12,0,.07);
  rear.box(pier29.stone,0,stop,.055,1.34,-.04,.09);
  // A tall blind panel between the corner pier and the change of
  // wall material. Continue the sill and frieze over the lower roof.
  rear.box(pier29.shadowStone,.95,stop-.36,1.34,6.48,0,.024);
  rear.box(masonry,1.04,stop-.45,1.42,6.38,.024,.05);
  for(const [a,b] of [[-.12,.95],[stop-.36,stop+.06]]){
    rear.box(pier29.joint,a,b,1.34,8.55,-.04,.034);
    for(let i=0;i<11;i++){
      const y=1.34+.655*i;
      rear.box(pier29.wingBlock,a,b,y+.035,y+.643,.034,.127);
    }
  }
  rear.box(pier29.stone,.95,stop-.36,6.38,6.48,-.04,.12);
  // Step the projecting courses back into the coping behind the
  // first ridge. The wall beyond is the plain backing of the shed.
  for(const [lo,hi,d,mat] of [
    [8.53,8.71,.12,pier29.stone],[8.71,8.79,.07,pier29.shadowStone],
    [8.79,8.85,.16,pier29.edge],[8.85,9.44,.08,masonry],
    [9.44,9.56,.15,pier29.edge],[9.56,9.67,.25,pier29.shadowStone],
    [9.67,9.94,.35,pier29.stone],[9.94,10.06,.43,pier29.edge],[10.06,10.15,.43,pier29.stone]
  ])rear.box(mat,-d,stop+.45,lo,hi,-.02,d);
  rear.box(pier29.edge,stop+.45,shoulder,9.65,9.94,0,.14);
  const metal=solid('#797971'),gasket=solid('#424640');
  metal.emissive.set('#615f50');
  function serviceDoor(station){
    const door=wall(xy(site(station,0)),xy(site(station+1,0)));
    door.box(gasket,-.54,.54,.055,2.54,-.326,-.265);
    door.box(metal,-.484,.484,.076,2.49,-.261,-.242);
    door.box(gasket,-.344,.344,1.06,2.30,-.241,-.228);
    door.panel(pier29.streetGlass,-.315,.315,1.10,2.26,-.218);
    door.box(m.lip,-.418,-.365,.88,1.08,-.242,-.171);
    door.panel(gasket,-.365,.365,.19,.91,-.238);
    door.panel(metal,-.345,.345,.21,.89,-.231);
    door.box(m.lip,-.53,.53,.056,.067,-.27,.035);
    fill([[-.54,-1],[.54,-1],[.54,.28],[-.54,.28]].map(([u,d])=>site(station+u,d)),.058,concrete);
    return door;
  }
  serviceDoor(-pedestrianDoor);
  const door=serviceDoor(pedestrianDoor);
  // Bent gooseneck above the steel sash.
  const arm=[[4.72,.21],[5.05,.20],[5.16,.15],[5.19,.045],[5.13,-.014],[4.99,-.025]];
  for(let j=1;j<arm.length;j++)beam(batch,m.iron,door.point(0,...arm[j-1]),door.point(0,...arm[j]),.032);
  const [lx,,lz]=door.point(0,0,.21);
  turned(batch,m.frame,lx,lz,[[4.71,.15],[4.76,.13],[4.81,.073],[4.84,.045]],14);
  entranceFixtures(batch,facade,solid,parent);
  streetCallBox(batch,facade,...pier31CallBox,solid('#aa4037'),m.iron,m.trim);
  sidewalkCovers(facade,solid);
  glass.finish(parent,'North Point bulkhead sash');
  // The closed truck entrance has a darker concrete threshold. Project
  // the falloff into its local coordinates, independent of camera angle.
  const sill=ramp.clone();
  const tones=new Uint8Array(64*16);
  for(let j=0;j<16;j++)for(let i=0;i<64;i++){
    const depth=j/15,edge=Math.abs(i/31.5-1);
    tones[j*64+i]=255*(1-.69*depth**2-.27*edge**8);
  }
  const shade=new THREE.DataTexture(tones,64,16,THREE.RedFormat);
  shade.minFilter=shade.magFilter=THREE.LinearFilter;
  shade.matrixAutoUpdate=false;
  const {tx,tz,origin:[x0,z0]}=facade;
  shade.matrix.set(tx/11.7,-tz/11.7,.5-(x0*tx+z0*tz)/11.7,
    tz/2.92,tx/2.92,(.42-x0*tz+z0*tx)/2.92,0,0,1);
  shade.needsUpdate=true;
  sill.aoMap=shade;
  sill.color.set('#b4a99e');
  for(const {x,number} of portals){
    const portal=wall(xy(site(x,0)),xy(site(x+1,0)));
    if(number===31)buildPier31Pavilion(batch,portal,parent,pier31);
    else pavilion(batch,portal,parent,{...pier29,stucco:pier29.portalPlaster},number);
    fill([[x-5.85,-.42],[x+5.85,-.42],[x+5.85,2.50],[x-5.85,2.50]].map(([u,d])=>site(u,d)),.057,number===29?sill:concrete);
  }
  // The south end of the Pier 33 bulkhead faces the landing. Its narrow
  // return and awning are visible from the entry as well as the street.
  // The original Howard water sheet ends south of this boat slip.
  const bayEnd=landing.building[6],southEnd=shed31[2];
  // Tuck the water beneath the bearing caps at the two quay corners.
  batch.floor(sea,[landing.building[5],[-1406.8,-14.3],[-1330.4,13.1],southEnd,
    [southEnd[0]-88,southEnd[1]+225],[bayEnd[0]-88,bayEnd[1]+225],bayEnd].map(xy),-2.2);
  buildAlcatrazLanding(batch,ground,wall,solid,parent,concrete,m.trim,curb,wing31);
  const b=landing.building;
  const glass33=new CurtainWallGlazing([reflectionBox(shed31.map(xy),9.82)],{steelSash:true});
  buildPier33Bulkhead(batch,wall,solid,parent,b.map(xy),sharedFinish,glass33,frontageWalk);
  // Reuse the same concrete and corrugated steel on both sides of
  // the landing. Only Pier 33 tapers inland of the waterfront.
  const shed=shedMaterials(solid);
  const slip={...shed,apron:roads.clone(),concrete:shed.concrete.clone(),shutter:shed.shutter.clone()};
  // The landing sides are in open shade. Retain the cast aggregate
  // and rib maps without the warm courtyard bounce of Pier 29.
  slip.concrete.color.set('#aca99e');
  slip.concrete.emissive.set('#91908a');
  slip.concrete.emissiveIntensity=.38;
  slip.shutter.color.set('#77766d');
  slip.shutter.emissiveIntensity=.24;
  slip.apron.color.multiplyScalar(1.55);
  buildSlipShed(batch,wall,glass33,slip,[b[4],b[5],b[6]].map(xy),
    [b[11],b[8],b[7]].map(xy),xy([-1406.8,-14.3]));
  buildSlipShed(batch,wall,glass33,slip,[shed31[0],shed31[1]].map(xy),
    [shed31[3],shed31[2]].map(xy),xy([-1330.4,13.1]),[shed31[0],...shed31.slice(3)].map(xy));
  // Close the triangular gap between the apron and the fenced court.
  // This is a service surface only, outside the public walk.
  batch.floor(slip.apron,[[-1330.4,13.1],[-1317.7,-19.6],shed31[3]].map(xy),.051);
  // The rectangular bulkhead and the skewed service yard do not
  // share an edge. Back the paving up to the foundation and the shed
  // dogleg, below the walk grade and behind the existing fence.
  batch.floor(slip.apron,[site(-151,-1),site(-133,-1),shed31[5],
    shed31[4],shed31[3],[-1317.7,-19.6],[-1330,-34]].map(xy),.046);
  buildPier35(batch,ground,wall,parent,m,glass33,terminalWalk,solid);
  glass33.finish(parent,'Pier 33 and 35 bulkhead glazing');
  const yardGlass=new CurtainWallGlazing([reflectionBox(plazaPlan.terminal.map(xy),12.5)],{steelSash:true});
  // OSM 91913149 connects the two sheds across the head of the slip.
  // The rear hall stops at the street wing, behind the public frontage.
  const head=wall(xy(shed29[8]),xy(shed31[0]));
  const link=[shed29[8],shed31[0],site(-103,10.8),site(-16,10.8)].map(xy);
  freightHall(batch,head,link,shed,yardGlass);
  // Close the triangular roof between the skewed shed, storage hall
  // and the rear of the pavilion. Fall toward the shed's 8.94 m roof.
  const roofPoint=([u,v],y)=>{
    const [x,z]=xy([u,v]);
    return [x,y,z];
  };
  const heel=roofPoint(shed31[5],8.94), apex=roofPoint(shed31[0],8.94);
  const high=roofPoint(site(-103,10.8),9.82);
  batch.triangle(slip.roof,heel,apex,high);
  batch.quad(slip.concrete,heel,high,roofPoint(site(-103,10.8),.05),roofPoint(shed31[5],.05));

  // Return along OSM coastline 43008440. Stop at the existing terminal
  // apron, with no new walk polygon or change to the outside boundary.
  const end=[-1258.08,234.69], corner=[-1222.33,58.44], west=[-1294.26,44.32];
  const quay=[west,corner,end,plazaPlan.apron.at(-1)];
  // Tie the clipped south corner to the same edge as the terminal
  // pavement. The slight underlap hides the joint at oblique angles.
  const join=plazaPlan.apron.at(-2).map((x,i)=>x*.18+quay[3][i]*.82);
  const deck=[...quay,join,shed29[5],shed29[7],shed29[8],shed31[0]];
  freightDeck(batch,deck.map(xy),shed,wall(...freightEdge.map(xy)));
  for(let i=1;i<quay.length;i++){
    freightQuay(batch,wall(xy(quay[i-1]),xy(quay[i])),shed);
  }
  // Close the visible underside of the opposite side of the slip
  // where the water previously showed sky below the existing wall.
  const opposite=wall(xy(shed31[0]),xy(shed31[1]));
  opposite.panel(shed.reveal,0,opposite.length,-2.35,.055,0);
  // Close the uncovered part of the water between the two existing
  // piers, meeting the cruise plaza water sheet exactly at -1240.
  batch.floor(solid('#71929b'),[[-1240,18],shed31[0],shed31[1],
    [-1361.96,279.06],[-1240,279.06]].map(xy),-2.2);
  const roofPlan=[site(-133.60,10.8),site(-16,10.8),shed29.at(-1),shed29[0],
    site(38.17,.38),site(-133.60,.38)];
  for(const [ring,h] of [[roofPlan,10.95],[shed29,6.86]]){
    const isFreight=ring===shed29;
    if(isFreight){
      const side=wall(xy(ring[2]),xy(ring[3]));
      freightRoof(batch,side,ring.map(xy),shed,concrete);
    }else{
      // The lighter roof membrane ends at the joint between bulkheads.
      const front=site(joint,.38),back=site(joint,10.8);
      batch.floor(m.roof,[ring[0],back,front,ring[5]].map(xy),h);
      // The aerial separates the narrow street wing from the deeper
      // entry block and the storage hall. Drain the low membrane
      // toward the hall and turn the flashing up against both walls.
      const cut=site(-16,.38);
      batch.floor(pier29.roof,[...ring.slice(1,5),cut].map(xy),h);
      const flashing=pier29.roof.clone();
      flashing.color.set('#989893');
      const felt=pier29.roof.clone();
      felt.color.set('#d4d2cb');
      const strip=(d,y)=>[joint,-16].map(s=>{
        const [x,z]=xy(site(s,d));
        return [x,y,z];
      });
      const sections=[[.38,h],[.75,h,flashing],[8.95,10.77,felt],
        [10.33,10.85,pier29.roof],[10.63,h,flashing],[10.8,h,flashing]];
      for(let j=1;j<sections.length;j++){
        const [a,b]=strip(...sections[j-1]),[c,d]=strip(...sections[j]);
        if(j===2){
          // Fit the sheet laps across the narrow north wing, from
          // the flashing down to the drainage strip.
          const count=Math.round((-16-joint)/1.47);
          const mix=(l,r,t)=>l.map((v,i)=>v+(r[i]-v)*t);
          for(let i=0;i<count;i++){
            const start=i/count,seam=(i+.978)/count,end=(i+1)/count;
            const panel=(mat,l,r)=>batch.quad(mat,mix(a,b,l),mix(a,b,r),mix(c,d,r),mix(c,d,l));
            panel(felt,start,seam);
            panel(flashing,seam,end);
          }
        }else batch.quad(sections[j][2],a,b,d,c);
        for(const [l,r] of [[a,c],[b,d]]){
          const up=([x,,z])=>[x,h+.07,z];
          batch.quad(flashing,l,r,up(r),up(l));
        }
      }
    }
    for(let i=0;i<ring.length;i++){
      // The bulkhead back closes the shared seam with the freight shed.
      if(isFreight && (i===0 || i===ring.length-1))continue;
      // The outshore steelwork spans three edges in the roof frame.
      if(isFreight && i>=4 && i<=6)continue;
      // The front and south return are now built around the openings.
      if(ring===roofPlan && i>=2 && i<=4)continue;
      const w=wall(xy(ring[i]),xy(ring[(i+1)%ring.length]));
      if(isFreight && i===1){
        freightReturn(w,shed);
      }else if(isFreight && (i===2 || i===3 || i===7)){
        freightWall(batch,w,shed,yardGlass,i===2?'court':i===7?'slip':'return');
      }else{
        w.box(m.stucco,0,w.length,.055,h,-.09,.09);
        w.box(m.lip,0,w.length,h-.20,h+.08,-.15,.15);
      }
    }
  }
  yardGlass.finish(parent,'Pier 29 freight shed glazing');
}
