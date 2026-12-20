// South end of Pier 27, from the Port's Cruise Terminal Plaza photo and the
// SF Public Works terminal gallery. OSM 262476981 supplies the footprint.
// The western colonnade setback, door reveals, curtain-wall bays and roof profiles are estimates.
import * as THREE from 'three';
import plan from './CruisePlazaPlan.json';
import {pierPoint as xy} from './PierOne.js';
import {registrationDoor, registrationZone, allowRegistration, buildRegistration} from './CruiseTerminalLobby.js';
import {allowPassengerWalk,buildPassengerWalk,passengerZone} from './CruisePassengerWalk.js';
import {allowWaitingCourt,buildWaitingCourt,waitingCourtZone} from './CruiseWaitingCourt.js';
import {allowParkingWalk,buildParkingWalk,parkingWalkZone} from './CruiseParkingWalk.js';
import {buildTerminalQuay} from './CruiseTerminalQuay.js';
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

function glassWall(w, materials, {sill, head, pitch, rows, spandrel}) {
  const {glass,seal,clamp} = materials;
  const count = Math.ceil(w.length/pitch);
  const bay = w.length/count, rise = (head-sill)/rows;
  w.panel(glass,0,w.length,spandrel ? sill+rise : sill,head);
  // The opaque backing stops at the first transom. A gap behind the outer
  // lite allows the framing to cast a separate line across the lower band.
  if (spandrel) {
    w.panel(spandrel,0,w.length,sill,sill+rise,-.16);
    w.panel(materials.lightGlass,0,w.length,sill,sill+rise);
  }
  for (let i=0; i<=count; i++) {
    const x = i*bay;
    w.box(seal,x-.023,x+.023,sill,head,-.096,.024);
    if (i%2===0 && i>0 && i<count) {
      w.box(clamp,x-.027,x+.027,sill,head,-.18,-.097);
    }
  }
  for (let j=1; j<rows; j++) {
    const y = sill+rise*j;
    w.box(seal,0,w.length,y-.023,y+.023,-.086,.025);
    for (let i=1; i<count; i++) {
      const x = i*bay;
      w.box(clamp,x-.056,x+.056,y-.052,y+.052,.025,.069);
    }
  }
}

// Public Works' view down the colonnade shows glass wrapping the short
// return. These doors are closed. The open pair at registration stays
// separate, with its existing floor and collision geometry.
function registrationCorner(local,frame,deck,materials,metal,shade) {
  const {seal,clamp,glass}=materials;
  const corner=29.22;
  const sill=deck+.05,head=11.53,doorTop=sill+(head-sill)/4;
  const panel=(w,pitch)=>glassWall(w,materials,{sill,head,pitch,rows:8});
  function portal(w,count){
    const L=w.length;
    glassWall(w,materials,{sill:doorTop,head,pitch:L/count+.01,rows:6});
    w.box(shade,-.07,L+.07,doorTop-.1,doorTop+.12,-.14,.15);
    w.box(metal,-.08,L+.08,doorTop+.04,doorTop+.12,-.15,.16);
    for(const u of [0,L])w.box(shade,u-.067,u+.067,sill,doorTop,-.12,.13);
    for(let i=0;i<count;i++){
      const a=i*L/count,b=(i+1)*L/count;
      w.panel(glass,a,b,sill+.14,doorTop-.1,-.046);
      for(const x of [a,b-.045])w.box(seal,x,x+.045,sill,doorTop-.1,-.086,.018);
      w.box(clamp,a,b,sill,sill+.15,-.07,.018);
      w.box(metal,a,b,sill+.96,sill+.998,-.072,-.048);
    }
  }
  const front=(a,b)=>local(glassLine,b,glassLine,a);
  panel(front(registrationDoor.end,23.65),1.68);
  portal(front(23.65,27.35),4);
  panel(front(27.35,corner),1.03);
  const back=(a,b)=>local(b,corner,a,corner);
  panel(back(glassLine,4.02),1);
  portal(back(4.02,5.94),2);
  panel(back(5.94,6.9),1);
  frame.box(shade,glassLine,6.9,head,11.8,-corner-.03,-corner+.12);
  frame.box(shade,glassLine,6.9,deck,sill,-29.26,-29.04);
  frame.box(metal,glassLine,6.9,sill-.045,sill,-29.28,-corner);
  frame.box(shade,glassLine-.06,glassLine+.09,deck,sill,-corner,-.25);
}

// Public Works' lawn view shows a folded cap, dark reveal and a second
// projecting lip on both roofs. Follow each roof pitch around the corners.
function roofEdge(batch, frame, bounds, metal, dark, trim, opening) {
  const [a,b,back,front,y,rise,folded] = bounds;
  const corners = [[a,back],[b,back],[b,front],[a,front]];
  const point = (i,h,inset=0) => {
    const [x,d] = corners[i];
    return frame.point(x+(x===a?inset:-inset),y+rise*(x-a)/(b-a)+h,d+(d===back?inset:-inset));
  };
  // Each point gives height, inset and the finish of the strip leading to it.
  const section = folded ? [
    [0,.17],[-.12,.17,dark],[-.12,0,metal],[-.06,0,trim],[-.06,.046,metal],
    [.24,.046,metal],[.24,.13,dark],[.33,.13,dark],[.33,.055,metal],
    [.396,.055,trim],[.396,.26,metal],[.24,.26,metal],
  ] : [[0,0],[.24,0,metal]];
  const ring = section.map(([h,inset])=>corners.map((_,i)=>point(i,h,inset)));
  // Split both skins around the daylight slot so no solid polygon
  // crosses the opening. Keep the continuous folded outer edge.
  function skin(mat,index){
    if(!opening){
      batch.quad(mat,...(index===0?ring[index]:ring[index].slice().reverse()));
      return;
    }
    const [h,inset]=section[index], [left,right,far,near]=opening;
    const p=(x,d)=>frame.point(x,y+rise*(x-a-inset)/(b-a-2*inset)+h,d);
    const strip=(l,r,f,n)=>batch.quad(mat,p(l,f),p(r,f),p(r,n),p(l,n));
    strip(a+inset,b-inset,back+inset,far);
    strip(a+inset,b-inset,near,front-inset);
    strip(a+inset,left,far,near);
    strip(right,b-inset,far,near);
  }
  skin(dark,0);
  skin(metal,ring.length-1);
  for (let j=1; j<ring.length; j++) {
    const prev = ring[j-1], curr = ring[j];
    for (let i=0; i<4; i++) {
      const next = (i+1)%4;
      batch.quad(section[j][2],prev[next],prev[i],curr[i],curr[next]);
    }
  }
}

// Recessed entrance on the plaza side. The two banks are separated by
// a metal pier and each has four narrow leaves below a continuous transom.
function plazaDoors(frame, deck, finishes) {
  const {sidingMetal,shade,dark,metal,doorGlass,clamp} = finishes;
  const start = 22.28, middle = 28.82, end = 35.36;
  const head = 4.86, transom = 3.84;
  frame.box(sidingMetal,17.6,start,deck,head,-4.4,-3.4);
  frame.box(sidingMetal,end,39,deck,head,-4.4,-3.4);
  frame.box(sidingMetal,17.6,39,head,5.82,-4.4,-3.4);
  for (let y=deck+.79; y<5.8; y+=.79) {
    frame.panel(shade,17.6,start,y,y+.024,-3.394);
    frame.panel(shade,end,39,y,y+.024,-3.394);
  }
  frame.box(dark,start,end,deck,head,-4.38,-4.16);
  frame.box(shade,start,end,head-.075,head,-4.2,-3.38);
  frame.box(metal,middle-.15,middle+.15,deck,head,-4.2,-3.42);
  for (const [a,b] of [[start,middle-.15],[middle+.15,end]]) {
    frame.box(shade,a,b,deck,deck+.052,-4.16,-3.39);
    frame.box(metal,a,b,transom-.12,transom,-4.16,-3.96);
    for (const x of [a,b-.08]) frame.box(shade,x,x+.08,deck,head,-4.16,-3.39);
    const pitch = (b-a-.16)/4;
    for (let i=0; i<4; i++) {
      const x=a+.08+i*pitch;
      frame.panel(doorGlass,x,x+pitch,deck+.06,transom-.12,-4.09);
      for (const u of [x,x+pitch-.067]) frame.box(metal,u,u+.067,deck+.05,transom-.12,-4.13,-3.99);
      frame.box(clamp,x,x+pitch,deck+.05,deck+.23,-4.12,-3.985);
      const pull = i%2===0 ? x+pitch-.16 : x+.16;
      frame.box(clamp,pull-.022,pull+.022,deck+.73,deck+1.52,-4.11,-3.91);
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
  const glazing=plaza.apply(new THREE.MeshStandardMaterial({color:'#10302f',roughness:.21,transparent:true,
    opacity:.67,side:THREE.DoubleSide,depthWrite:false}),{strength:.67,blur:.28,normalWeight:.020,backOpacity:.27});
  glazing.forceSinglePass=true;
  const sideGlazing=plaza.apply(new THREE.MeshStandardMaterial({color:'#487573',roughness:.23,
    transparent:true,opacity:.38,depthWrite:false,side:THREE.DoubleSide}),{strength:.51,blur:.32,normalWeight:.028,backOpacity:.45});
  sideGlazing.forceSinglePass=true;
  const materials={glass:glazing,lightGlass:sideGlazing,seal,clamp};
  const trim=solid('#d7dfdf',.38), spandrel=solid('#839d99');
  const fascia=solid('#899ba2',.44);
  const inside=solid('#182622'),ceiling=solid('#2f3a3b'),doorGlass=plaza.apply(solid('#162427',.24),{strength:.77,blur:.34});
  // Keep the dark interior floor within the occupied hall. The quay
  // and the open service court sit at the lower apron elevation.
  batch.floor(inside,[[3.05,.25],[15,.25],[15,3.4],[39,3.4],[39,70.5],[6.9,70.5],
    [6.9,29.26],[3.05,29.26]].map(([x,d])=>xy(site(x,d))),deck+.023);
  ground.floor(concrete,arcade.map(xy),deck+.045);
  const joint=solid('#898b82');
  for(let d=1.4;d<westDepth;d+=2.68)frame.box(joint,-.80,glassLine,deck+.045,deck+.047,-d-.011,-d+.011);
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
  buildTerminalQuay(batch,frame,local,solid,{metal,shade,dark,seal,trim,sidingMetal,plaza,concrete});
  const tactile=buildPassengerWalk(ground,frame,local,(x,d)=>xy(site(x,d)),parent,solid,plaza,deck,westDepth);
  const registrationGlass=plaza.apply(new THREE.MeshStandardMaterial({color:'#205559',roughness:.19,
    transparent:true,opacity:.46,side:THREE.DoubleSide,depthWrite:false}),
    {strength:.57,blur:.20,normalWeight:.12,backOpacity:.42});
  registrationGlass.forceSinglePass=true;
  const westMaterials={...materials,glass:registrationGlass};
  registrationCorner(local,frame,deck,westMaterials,metal,shade);
  buildParkingWalk(batch,ground,frame,local,(x,d)=>xy(site(x,d)),solid,apronAsphalt,tactile);
  buildWaitingCourt(batch,ground,frame,local,(x,d)=>xy(site(x,d)),solid,parent,instanceFixture,banner,deck,tactile);
  const westFront=local(glassLine,.25,15,.25);
  glassWall(westFront,westMaterials,{sill:deck+.04,head:11.53,pitch:1.8,rows:8});
  const {start,end}=registrationDoor;
  glassWall(local(glassLine,start,glassLine,.25),westMaterials,{sill:deck+.05,head:11.53,pitch:1.78,rows:8});
  const lintel=local(glassLine,end,glassLine,start);
  glassWall(lintel,westMaterials,{sill:3.58,head:11.53,pitch:1.78,rows:6});
  lintel.box(shade,0,lintel.length,3.46,3.58,-.19,.11);
  buildRegistration(batch,ground,frame,(x,d)=>xy(site(x,d)),solid,deck);
  // The link sits back between the two curtain walls, behind the low screen.
  frame.box(sidingMetal,15.04,19.10,deck,12.13,-3.5,-2.92);
  for(let y=5.8;y<11.98;y+=.84)frame.panel(clamp,15.04,19.08,y,y+.028,-2.91);
  frame.box(shade,14.98,15.08,deck,11.96,-2.94,-.22);
  frame.box(shade,19.10,19.27,11.95,14.08,-70.5,-3.39);
  frame.box(sidingMetal,18.30,19.11,deck,6.38,-3.48,-2.89);
  const eastFront=local(19.1,1.06,39.0,1.06),eastSide=local(39.0,1.06,39.0,21.5);
  const upperHall={sill:6.43,head:13.85,rows:3};
  glassWall(eastFront,materials,{...upperHall,pitch:1.26,spandrel});
  glassWall(eastSide,{...materials,glass:sideGlazing},{...upperHall,pitch:1.71});
  eastSide.box(shade,0,eastSide.length,deck,6.43,-.22,0);
  const fin=solid('#587a79');
  for(let d=1.4;d<eastSide.length;d+=2.24){
    eastSide.box(fin,d-.022,d+.022,6.48,13.73,-.51,-.09);
  }
  glassWall(local(19.1,3.4,19.1,1.06),materials,{...upperHall,pitch:1.42,spandrel});
  // The raised hall cantilevers over the recessed doors. Its folded edge
  // returns on both flanks and sits below the darker glazing shoe.
  frame.box(shade,18.99,39.18,5.83,6.43,-3.76,-.94);
  frame.box(dark,18.97,39.22,5.80,5.90,-3.79,-.91);
  frame.box(fascia,18.96,39.23,5.92,6.32,-.96,-.82);
  frame.box(metal,18.95,39.24,6.32,6.39,-.97,-.76);
  for (const x of [18.96,39.14]) frame.box(fascia,x,x+.09,5.92,6.32,-3.73,-.96);
  for (let i=1;i<8;i++) {
    const x=18.96+20.27*i/8;
    frame.panel(shade,x-.009,x+.009,5.92,6.32,-.81);
  }
  for (const d of posts) {
    frame.box(fascia,-.06,.32,deck,11.64,-d-.18,-d+.18);
    frame.box(shade,-.10,.36,11.55,11.81,-d-.21,-d+.21);
  }
  // One west eave from the registration arcade to the last pickup
  // bay. The higher passenger hall runs beyond the drop-off to the quay.
  roofEdge(batch,frame,[-1.25,15.7,-117.8,2.05,11.78,.14,true],metal,dark,trim,
    [3.85,6.9,-85.25,-62.5]);
  roofEdge(batch,frame,[15.7,19.1,-117.8,-2.9,11.9,.24],metal,dark,trim);
  roofEdge(batch,frame,[19.1,40.7,-133.2,-.15,13.96,.12,true],metal,dark,trim);
  // Close the clerestory heads under the pitched overhangs.
  frame.box(shade,3.00,15.09,11.51,11.94,-.42,-.19);
  frame.box(shade,2.94,3.17,11.51,11.82,-29.22,-.19);
  frame.box(shade,19.04,39.09,13.84,14.10,-1.19,-.99);
  frame.box(shade,19.04,19.19,13.84,14.10,-3.42,-1.18);
  frame.box(shade,38.93,39.08,13.84,14.10,-70.5,-1.18);
  const lamp=solid('#d6d7cb');
  // The arcade soffit has a row of transverse steel beams, with a single
  // recessed downlight centred between successive webs.
  frame.box(ceiling,-1.08,3.04,11.56,11.83,-westDepth,1.87);
  for (let i=0;i<12;i++) {
    const z=1.62-i*2.48;
    frame.box(shade,-1.06,3.04,11.33,11.56,z-.037,z+.037);
    frame.box(fascia,-1.06,3.04,11.305,11.34,z-.091,z+.091);
    frame.box(dark,1.22,1.47,11.43,11.56,z-1.35,z-1.13);
    frame.box(lamp,1.26,1.43,11.41,11.43,z-1.315,z-1.165);
  }
  frame.box(inside,13.14,31.8,deck,13.52,-21.8,-21.6);
  // The diagonal return meets the first transom, leaving the view through
  // the upper hall to the bay windows open between the columns.
  const transom=upperHall.sill+(upperHall.head-upperHall.sill)/upperHall.rows;
  batch.triangle(spandrel,frame.point(19.1,13.65,-1.22),frame.point(19.1,transom,-1.22),frame.point(25.15,transom,-1.22));
  frame.box(ceiling,15.2,38,5.6,5.82,-21.6,-5);
  for(let x=16.35;x<39;x+=3.75){
    frame.box(dark,x-.103,x+.103,deck,13.49,-9.50,-9.18);
    if(x>=18)frame.box(shade,x-.07,x+.07,12.71,13.04,-20,-3);
  }
  for(let d=4.5;d<20;d+=3.6){
    frame.box(shade,37.82,38.03,6.2,13.7,-d-.10,-d+.10);
    frame.box(dark,36.88,37.92,10.93,11.10,-d-.08,-d+.08);
  }
  plazaDoors(frame,deck,{sidingMetal,shade,dark,metal,doorGlass,clamp});
  frame.box(sidingMetal,8.1,18.3,deck,5.23,-.92,.57);
  frame.box(metal,8.07,18.33,5.23,5.30,-.96,.59);
  for(const x of [9.06,17.76])frame.box(clamp,x-.024,x+.024,deck,5.23,.57,.588);
  facadeLettering(parent,frame,'JAMES R. HERMAN CRUISE TERMINAL',13.2,5.49,.59,10.3,.48,'#929b9c','Arial');
  facadeLettering(parent,frame,'PIER',14.07,4.24,.60,1.54,.62,'#144778','Arial');
  facadeLettering(parent,frame,'27',16.37,3.71,.61,3.47,2.95,'#134c91','Arial');
  flaxBed(batch,frame,solid,deck);
}
