// South end of Pier 27, from the Port's Cruise Terminal Plaza photo and the
// SF Public Works terminal gallery. OSM 262476981 supplies the footprint.
// The western colonnade setback, curtain-wall bays and roof heights are estimates.
import * as THREE from 'three';
import plan from './CruisePlazaPlan.json';
import {pierPoint as xy} from './PierOne.js';
import {registrationDoor, registrationZone, allowRegistration, buildRegistration} from './CruiseTerminalLobby.js';
import {allowPassengerWalk,buildPassengerWalk,passengerZone,passengerEnd} from './CruisePassengerWalk.js';
import {allowWaitingCourt,buildWaitingCourt,waitingCourtZone} from './CruiseWaitingCourt.js';
import {allowParkingWalk,buildParkingWalk,parkingWalkZone} from './CruiseParkingWalk.js';
import {RoomReflectionProbe} from './RoomReflectionProbe.js';
import {facadeLettering} from './FacadeLettering.js';
import {allowFootprint} from './WalkableFootprint.js';

const shell=plan.terminal;
const origin=shell[0], length=Math.hypot(shell[1][0]-origin[0],shell[1][1]-origin[1]);
const along=[(shell[1][0]-origin[0])/length,(shell[1][1]-origin[1])/length];
const across=[along[1],-along[0]];
function site(x,d){
  return [origin[0]+x*across[0]+d*along[0],origin[1]+x*across[1]+d*along[1]];
}
const glassLine=3.05,westDepth=length,posts=[.7,7.9,15.1,22.3,27.3];
const flowerBed={minX:3.65,maxX:14.25,near:-2.15,far:-.79};
const arcade=[[-.82,-1.4],[glassLine,-1.4],[glassLine,westDepth],[-.82,westDepth]].map(([x,d])=>site(x,d));
export function terminalZone(u,v,plazaZone){
  const x=(u-origin[0])*across[0]+(v-origin[1])*across[1];
  const d=(u-origin[0])*along[0]+(v-origin[1])*along[1];
  return registrationZone(x,d) || passengerZone(x,d) || waitingCourtZone(x,d) || parkingWalkZone(x,d) || (x>=-.90 && x<=glassLine && d>=-1.5 && d<=westDepth ? plazaZone : null);
}
export function allowTerminalArcade(extend,colliders){
  allowFootprint(arcade.map(xy),extend,.17,.35);
  function obstacle(x,d,r,name){
    const [cx,cz]=xy(site(x,d));colliders.push({name,minX:cx-r,maxX:cx+r,minZ:cz-r,maxZ:cz+r});
  }
  allowParkingWalk(extend,(x,d)=>xy(site(x,d)),obstacle);
  allowWaitingCourt(extend,(x,d)=>xy(site(x,d)),obstacle);
  allowPassengerWalk(extend,(x,d)=>xy(site(x,d)),obstacle);
  allowRegistration(extend,(x,d)=>xy(site(x,d)),obstacle);
  for(const d of posts)obstacle(.13,d,.19,'Terminal canopy column');
  for(let x=flowerBed.minX+.32;x<flowerBed.maxX;x+=.52)
    for(const d of [-1.74,-1.19])obstacle(x,d,.36,'Pier 27 flax bed');
}

function glassWall(w,materials,{sill,head,pitch,side=0}){
  const {glass,seal,clamp}=materials,count=Math.ceil(w.length/pitch);
  w.panel(glass,0,w.length,sill,head,side);
  for(let i=0;i<=count;i++){
    const x=w.length*i/count;
    w.box(seal,x-.021,x+.021,sill,head,side-.045,side+.019);
  }
  const rows=Math.max(1,Math.round((head-sill)/2.1));
  for(let j=1;j<rows;j++){
    const y=sill+(head-sill)*j/rows;
    w.box(seal,0,w.length,y-.02,y+.02,side-.07,side+.020);
    for(let i=1;i<count;i++){
      const x=w.length*i/count;w.box(clamp,x-.055,x+.055,y-.052,y+.052,side+.021,side+.069);
    }
  }
}

function flaxBed(batch,frame,solid,deck){
  const {minX,maxX,near,far}=flowerBed;
  frame.box(solid('#5f6060'),minX,maxX,deck,deck+.16,-far,-near);
  const tones=['#513e30','#6c542e','#866b34','#49362b','#96814a'].map(c=>solid(c));
  let seed=27123;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  // Folded flax leaves rise in fans and curl forward over the lip.
  for(let i=0;i<27;i++){
    const x=minX+.22+(maxX-minX-.44)*i/26,d=1.04+.77*rand(),h=1.38+1.07*rand(),axis=rand()*Math.PI;
    for(let j=0;j<20;j++){
      const a=axis+(j%2)*Math.PI+(rand()-.5)*1.35,c=Math.cos(a),s=Math.sin(a);
      const reach=.24+rand()*.69,height=h*(.48+.62*rand()),w=.050+.068*rand(),tint=tones[Math.floor(rand()*tones.length)];
      function leaf(t,k){
        const r=reach*t*t,width=Math.sin(Math.PI*t)*w;
        return frame.point(x+r*c+width*k*s,deck+.16+height*(1.94*t-1.27*t*t)+(k===0?width*.55:0),d+r*s-width*k*c);
      }
      for(let n=0;n<4;n++){
        const a=n/4,b=(n+1)/4;
        batch.quad(tint,leaf(a,-1),leaf(a,0),leaf(b,0),leaf(b,-1));
        batch.quad(tint,leaf(a,0),leaf(a,1),leaf(b,1),leaf(b,0));
      }
    }
  }
}

export function buildCruiseTerminal(batch,ground,wall,parent,solid,concrete,deck,instanceFixture,banner,apronAsphalt){
  const edge=(a,b)=>wall(xy(a),xy(b));
  const local=(x,d,u,v)=>edge(site(x,d),site(u,v));
  const frame=local(0,0,1,0);
  const metal=solid('#a6b1b3'),shade=solid('#4b595c'),dark=solid('#262f31'),seal=solid('#202a2a'),clamp=solid('#899694');
  const plaza=new RoomReflectionProbe(new URL('./textures/pier-27-plaza-probe.webp',import.meta.url).href,{
    origin:xy([-1014,73.5]),axis:[1,0],min:[-170,deck,-160],max:[170,50,160],capture:[0,7.1,0],
  });
  const glazing=plaza.apply(new THREE.MeshStandardMaterial({color:'#071714',roughness:.21,transparent:true,
    opacity:.74,side:THREE.DoubleSide,depthWrite:false}),{strength:.67,blur:.28,normalWeight:.020,backOpacity:.27});
  glazing.forceSinglePass=true;
  const sideGlazing=plaza.apply(new THREE.MeshStandardMaterial({color:'#487573',roughness:.23,
    transparent:true,opacity:.38,depthWrite:false,side:THREE.DoubleSide}),{strength:.51,blur:.32,normalWeight:.028,backOpacity:.45});
  sideGlazing.forceSinglePass=true;
  const materials={glass:glazing,seal,clamp};
  const inside=solid('#182622'),ceiling=solid('#2f3a3b'),doorGlass=plaza.apply(solid('#162427',.24),{strength:.77,blur:.34});
  const upperGlass=solid('#283b3d');
  batch.floor(inside,shell.map(xy),deck+.023);
  ground.floor(concrete,arcade.map(xy),deck+.045);
  const joint=solid('#898b82');
  for(let d=1.4;d<westDepth;d+=2.68)frame.box(joint,-.80,glassLine,deck+.045,deck+.047,-d-.011,-d+.011);
  // Close the remote footprint without continuing the atrium through the
  // entire freight apron. The surveyed changes of width remain in the roof.
  const depthAt=([u,v])=>(u-origin[0])*along[0]+(v-origin[1])*along[1];
  const rearRoof=[];
  for(let i=0;i<shell.length;i++){
    const a=shell[i],b=shell[(i+1)%shell.length],da=depthAt(a),db=depthAt(b);
    if(da>=70 && i!==4)rearRoof.push(i===3 ? site(6.9,da) : a);
    if((da>=70)!==(db>=70)){
      const t=(70-da)/(db-da);rearRoof.push(i===2 ? site(6.9,70) : [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]);
    }
  }
  batch.floor(metal,rearRoof.map(xy),11.55);
  for(let i=5;i<=14;i++){
    const f=i===14 ? local(39.0,21.5,39.0,71.2) : edge(shell[i],shell[i+1]);
    const head=i===14 ? 13.85 : 11.55;
    f.panel(i===14?glazing:upperGlass,0,f.length,deck,head);
    const count=Math.ceil(f.length/3.0);
    for(let j=0;j<=count;j++){
      const x=f.length*j/count;f.box(shade,x-.035,x+.035,deck,head,-.045,.045);
    }
    for(const y of [3.52,6.03,8.58])f.box(shade,0,f.length,y,y+.051,-.035,.035);
  }
  // Transparent return faces allow the bay to read through the eastern
  // corner; the actual steel columns are set inside the glass.
  // The western arcade opens onto the paved passenger drop-off. The
  // nearest drive aisle and its turn follow OSM ways 562991038/562991041.
  const forecourt=[[-1034.69,71.92],[-1120.62,152.23],site(-19.40,117.58),site(-19.40,32.05),
    site(-12,29.4),site(-12,-6.2),[-1037.34,64]];
  ground.floor(concrete,forecourt.map(xy),deck-.008);
  // Fine horizontal aluminum ribs shrink to a single brushed surface
  // in the lawn view. A mipmapped tile avoids shimmer and extra fins.
  const ribPixels=new Uint8Array(4*64);
  for(let i=0;i<64;i++){
    const wave=Math.cos(i*Math.PI/32),value=Math.round(221+19*wave-8*Math.sin(i*Math.PI/16));
    ribPixels.set([value,value,value,255],i*4);
  }
  const ribs=new THREE.DataTexture(ribPixels,1,64);ribs.colorSpace=THREE.SRGBColorSpace;
  ribs.wrapS=ribs.wrapT=THREE.RepeatWrapping;ribs.repeat.set(1,13.4);
  ribs.generateMipmaps=true;ribs.minFilter=THREE.LinearMipmapLinearFilter;ribs.magFilter=THREE.LinearFilter;ribs.needsUpdate=true;
  const sidingMetal=solid('#c3cdd0',.48);sidingMetal.map=ribs;sidingMetal.userData.wallTiling=true;
  const tactile=buildPassengerWalk(ground,frame,local,(x,d)=>xy(site(x,d)),parent,solid,sidingMetal,plaza,deck,westDepth);
  frame.box(sidingMetal,glassLine,6.9,deck,11.70,-29.26,-29.22);
  frame.box(sidingMetal,6.9,9.40,deck,11.70,-passengerEnd-.07,-passengerEnd+.07);
  buildParkingWalk(batch,ground,frame,local,(x,d)=>xy(site(x,d)),solid,apronAsphalt,tactile);
  buildWaitingCourt(batch,ground,frame,local,(x,d)=>xy(site(x,d)),solid,parent,instanceFixture,banner,deck);
  const westFront=local(glassLine,.25,15,.25);
  glassWall(westFront,materials,{sill:deck+.04,head:11.53,pitch:2.05});
  const {start,end}=registrationDoor;
  for(const [near,far] of [[.25,start],[end,westDepth]]){
    glassWall(local(glassLine,far,glassLine,near),materials,{sill:deck+.04,head:11.53,pitch:2.45});
  }
  const lintel=local(glassLine,end,glassLine,start);
  glassWall(lintel,materials,{sill:3.58,head:11.53,pitch:2.45});
  lintel.box(shade,0,lintel.length,3.46,3.58,-.19,.11);
  buildRegistration(batch,ground,frame,(x,d)=>xy(site(x,d)),solid,deck);
  local(glassLine,29.05,glassLine,westDepth).panel(shade,0,29.05-westDepth,deck,11.75);
  frame.box(sidingMetal,14.98,19.25,deck,12.04,-3.5,-.28);
  const eastFront=local(19.1,1.06,39.0,1.06),eastSide=local(39.0,1.06,39.0,21.5);
  glassWall(eastFront,materials,{sill:6.43,head:13.85,pitch:1.96});
  glassWall(eastSide,{...materials,glass:sideGlazing},{sill:6.43,head:13.85,pitch:2.4});
  eastSide.box(shade,0,eastSide.length,deck,6.43,-.22,0);
  const fin=solid('#587a79');
  for(let d=1.4;d<eastSide.length;d+=2.24){
    eastSide.box(fin,d-.022,d+.022,6.48,13.73,-.51,-.09);
  }
  glassWall(local(19.1,3.4,19.1,1.06),materials,{sill:6.43,head:13.85,pitch:1.9});
  frame.box(shade,18.99,39.18,5.83,6.43,-3.76,-.94);
  frame.box(dark,18.97,39.22,5.8,5.90,-3.79,-.91);
  for(const d of posts)frame.box(metal,-.06,.32,deck,11.74,-d-.18,-d+.18);
  for(const [a,b,back,front,y,rise] of [[-1.25,15.7,-westDepth,2.05,11.78,.14],[6.9,15.7,-117.8,-westDepth,11.85,.07],[15.7,19.1,-70.5,-2.9,11.9,.24],[19.1,40.7,-70.5,-.15,13.96,.12]]){
    const corners=[[a,back],[b,back],[b,front],[a,front]];
    const roof=(i,h)=>frame.point(corners[i][0],y+rise*(corners[i][0]-a)/(b-a)+h,corners[i][1]);
    batch.quad(metal,roof(3,.24),roof(2,.24),roof(1,.24),roof(0,.24));
    batch.quad(dark,roof(0,0),roof(1,0),roof(2,0),roof(3,0));
    for(let i=0;i<4;i++){const j=(i+1)%4;batch.quad(metal,roof(i,0),roof(j,0),roof(j,.24),roof(i,.24));}
  }
  const siding=local(glassLine,22.7,glassLine,11.8);
  siding.box(sidingMetal,0,siding.length,deck+.045,5.44,-.17,.045);
  const vent=solid('#3f4c4d');
  siding.box(vent,3.42,5.36,3.69,4.04,.05,.069);
  for(let y=3.73;y<4.04;y+=.07)siding.panel(metal,3.43,5.35,y,y+.021,.073);
  const sideEntry=local(glassLine,27.35,glassLine,24.0);
  sideEntry.box(shade,0,sideEntry.length,deck+.045,3.58,-.18,.03);
  for(const x of [.11,1.72]){
    sideEntry.panel(doorGlass,x,x+1.48,deck+.15,3.44,.041);
    sideEntry.box(clamp,x+.14,x+.19,deck+.68,deck+1.51,.046,.12);
  }
  const lamp=solid('#c4c2af');
  for(let z=-.75;z>=-westDepth;z-=2.66){
    frame.box(ceiling,-1.06,glassLine,11.69,11.84,z-.046,z+.046);
    frame.box(lamp,1.28,1.40,11.66,11.70,z-.14,z+.14);
  }
  frame.box(inside,13.14,31.8,deck,13.52,-21.8,-21.6);
  // High side windows are visible through the east hall. Preserve the
  // daylight between the columns instead of closing it with an opaque end.
  frame.box(shade,19.1,23.7,6.38,13.78,-3.3,-3.16);
  batch.triangle(solid('#8ba297'),frame.point(19.1,13.65,-3.15),frame.point(23.7,6.43,-3.15),frame.point(19.1,6.43,-3.15));
  frame.box(ceiling,15.2,38,5.6,5.82,-21.6,-5);
  for(let x=16.35;x<39;x+=3.75){
    frame.box(dark,x-.103,x+.103,deck,13.49,-9.50,-9.18);
    if(x>=18)frame.box(shade,x-.07,x+.07,12.71,13.04,-20,-3);
  }
  for(let d=4.5;d<20;d+=3.6){
    frame.box(shade,37.82,38.03,6.2,13.7,-d-.10,-d+.10);
    frame.box(dark,36.88,37.92,10.93,11.10,-d-.08,-d+.08);
  }
  // Horizontal reveal lines and the recessed pair of entrance banks are
  // visible below the upper glass from both plaza reference viewpoints.
  frame.box(shade,17.6,39,deck,5.84,-4.4,-3.40);
  for(let y=deck+.53;y<5.8;y+=.76)frame.panel(metal,17.6,39,y,y+.025,-3.39);
  frame.box(dark,21.85,35.80,deck,4.74,-3.42,-3.36);
  for(let j=0;j<6;j++){
    const x=22.04+2.24*j;
    frame.panel(doorGlass,x+.12,x+2.04,deck+.14,4.19,-3.31);
    frame.box(shade,x+.07,x+.13,deck+.06,4.24,-3.38,-3.29);
    frame.box(clamp,x+.24,x+.28,deck+.73,deck+1.53,-3.29,-3.18);
  }
  frame.box(sidingMetal,8.1,18.3,deck,5.23,-.92,.57);
  facadeLettering(parent,frame,'JAMES R. HERMAN CRUISE TERMINAL',13.2,5.49,.59,10.3,.48,'#929b9c','Arial');
  facadeLettering(parent,frame,'PIER',14.07,4.24,.60,1.54,.62,'#144778','Arial');
  facadeLettering(parent,frame,'27',16.37,3.71,.61,3.47,2.95,'#134c91','Arial');
  flaxBed(batch,frame,solid,deck);
}
