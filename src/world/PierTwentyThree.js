// © OpenStreetMap contributors. Buildings 91913151/91913152, beer garden
// 1262788320, Herb Caen Way 659132373 and the Greenwich Street platforms.
// Elevations and furniture positions are estimates from the street photographs.
import {warningPanel} from './CurbWarnings.js';
import * as THREE from 'three';
import {promenadeAsphalt,promenadePaving} from './PromenadePaving.js';
import {pierPoint as xy, pierCoordinates, reflectionBox} from './PierOne.js';
import {pier19NorthCorner,freightFrontageShade} from './PierNineteen.js';
import {quayCurbSection} from './PierSeventeen.js';
import {buildPier23Shed,pier23LoadingSpan} from './PierTransitSheds.js';
import {allowFootprint} from './WalkableFootprint.js';
import {promenadeLanterns,platformFeet} from './EmbarcaderoLamps.js';
import {buildFreightBulkhead, streetLamp} from './PierBulkhead.js';
import {muniShelter,beam,turned} from './WaterfrontFixtures.js';
import {CurtainWallGlazing} from './CurtainWallGlazing.js';
import {facadeLettering} from './FacadeLettering.js';
import {RoomReflectionProbe} from './RoomReflectionProbe.js';
import {addPromenadeRibbon} from './PromenadeRibbon.js';
import {addPottedShrubs} from './EntrancePlanters.js';
import {palmMedianPaving} from './WaterfrontPalms.js';

const join=-780, end=-908, arch=-843.87, halfWidth=24.93;
// Greenwich platform view. Estimate the wing recess from the width of
// the shadow beside the projecting portal. The existing gate stays put.
const wingSetback=.66,gateDepth=2.55;
const face=u=>13.07-(u-arch)*.004;
const curb=u=>2.99-(u-join)*.020;
const west=u=>-34.08-(u-join)*.032;
const cafeFace=u=>13.92-(u+873.21)*.02335;
const garden=[[-905.9,26.43],[-906.18,21.86],[-903.68,14.95],[-893.34,14.39],[-893.13,23.76],[-893.09,25.97]];
const cafe=[[-873.21,13.92],[-873.62,29.08],[-877.42,29.05],[-877.43,33.33],
  [-883.33,33.47],[-883.50,27.27],[-884.47,27.20],[-884.78,23.59],[-893.13,23.76],[-893.34,14.39]];
// Overlap existing walking footprints at the joint. Keep the shore, gates
// and the cafe shell as boundaries even where the sidewalk opens out.
const sidewalk=[[join+1,curb(join+1)],[end,curb(end)],[end,23.55],[-906.18,21.86],
  [-903.68,14.95],[-893.34,14.39],[-873.21,13.92],[-868.8,13.17],
  [arch-4.52,face(arch-4.52)],[arch-4.52,15.44],[arch+4.52,15.44],[arch+4.52,face(arch+4.52)],[join+1,face(join+1)]];
const westSide=[[join+1,west(join+1)-1.9],[end,west(end)-1.9],[end,west(end)+1.9],[join+1,west(join+1)+1.9]];
const platformEast=[[-862.54,-8.98],[-885.12,-8.59],[-885.06,-4.93],[-862.48,-5.33]];
const platformWest=[[-856.28,-19.22],[-879.17,-18.81],[-879.1,-15.37],[-856.22,-15.77]];
const crossing=[[-855.48,9.87],[-855.77,-6.47],[-849.78,-6.58],[-849.96,-17.05],[-843.37,-17.16],[-843.68,-31.90]];
const seating=[[-895.4,17.2],[-899.1,17.6],[-895.6,22.0],[-901.9,22.8]];
const shrubs=[[-872.68,13.04],[-877.58,13.36],[-881.81,13.33],[-885.61,13.32],[-888.42,13.36]];
// Counter stations measured along the existing waterside railing. The spacing
// and number outside the photographed run are estimated.
const counterRuns=[[.82,4.43],[6.87,10.46]];
const counterSeats=[1.32,2.18,3.04,3.90,7.38,8.24,9.10,9.96];
const counterDepth=.68;
function counterSite(along,depth){
  const [u,v]=garden[0],du=garden[5][0]-u,dv=garden[5][1]-v,len=Math.hypot(du,dv);
  return [u+(du*along+dv*depth)/len,v+(dv*along-du*depth)/len];
}
const palmPots=[[-905,21.4],[-894.70,24.78]];
export const cafeGardenPalms=palmPots.map(xy);
const lanterns=[[-794.4,4.01],[-813.2,4.45],[-835.5,4.80],[-899.9,6.17]];
// Paired pendant standards seen past the shelter roofs in the 2019 Greenwich
// platform photograph. Offsets from the traffic-side edges are estimated.
const platformLamps=[[-870.4,-5.56],[-869.7,-18.57]];
const platformRails=[[platformEast[3],platformEast[2]],[platformWest[0],platformWest[1]]];
// Run along the traffic edge, leaving the ends open to the pedestrian crossings.
function railPosts(a,b){
  const count=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/1.70);
  return Array.from({length:count+1},(_,i)=>[a[0]+(b[0]-a[0])*i/count,a[1]+(b[1]-a[1])*i/count]);
}
const shelters=[[-876.7,-6.4],[-871.9,-17.72]];
const palms=[[-806.46,-8.10],[-806.95,-18.54],[-828.18,-6.09],[-845.76,-5.77],[-839.03,-17.71],[-904.77,-4.75],[-905.46,-16.67]];
export const pier23Palms=palms.map(xy);
const zones=[{id:'pier-23',name:'Pier 23 · Herb Caen Way'},{id:'pier-23-cafe',name:'Pier 23 Café'},
  {id:'greenwich-station',name:'The Embarcadero & Greenwich'}];
export function pier23Zone(x,z) {
  const [u,v]=pierCoordinates(x,z);
  if (u>end-1 && u<join && v>west(u)-2.2 && v<27) return zones[v<curb(u) ? 2 : u < -870 ? 1 : 0];
  return null;
}
export const pier23TerrainCuts=[[p=>pierCoordinates(p[0],p[2])[0]-end,p=>join-pierCoordinates(p[0],p[2])[0],
  p=>pierCoordinates(p[0],p[2])[1]+43,p=>30-pierCoordinates(p[0],p[2])[1]],
  // Existing water between the Pier 23 quay and the diagonal Pier 27 seawall.
  [p=>{const [u,v]=pierCoordinates(p[0],p[2]);return -823.74-.0105*(v-74.9)-u;},
   p=>{const [u,v]=pierCoordinates(p[0],p[2]);return u+905.9+1.073*(v-26.43);},
   p=>pierCoordinates(p[0],p[2])[1]-30,p=>282-pierCoordinates(p[0],p[2])[1]]];

function pathRing(a,b,width) {
  const [u,v]=a,du=b[0]-u,dv=b[1]-v,len=Math.hypot(du,dv);
  const x=width*dv/(2*len),y=-width*du/(2*len),duEnd=.32*du/len,dvEnd=.32*dv/len;
  return [[u+x-duEnd,v+y-dvEnd],[b[0]+x+duEnd,b[1]+y+dvEnd],
    [b[0]-x+duEnd,b[1]-y+dvEnd],[u-x-duEnd,v-y-dvEnd]];
}
export function allowPier23(extend,colliders) {
  const rings=[sidewalk,westSide,platformEast,platformWest,garden,
    pathRing([-901,13.5],[-901,16.2],2.4),pathRing([-855.77,-6.47],[-863.0,-6.40],1.60),
    pathRing([-849.96,-17.05],[-857.0,-17.0],1.60)];
  for (let i=1;i<crossing.length;i++) rings.push(pathRing(crossing[i-1],crossing[i],2.4));
  for (const ring of rings) allowFootprint(ring.map(xy),extend,.16,.30);
  const obstacle=(site,r,s,name)=>{
    const corners=[[-r,-s],[-r,s],[r,-s],[r,s]].map(([a,b])=>xy([site[0]+a,site[1]+b]));
    const xs=corners.map(p=>p[0]),zs=corners.map(p=>p[1]);
    colliders.push({name,minX:Math.min(...xs),maxX:Math.max(...xs),minZ:Math.min(...zs),maxZ:Math.max(...zs)});
  };
  for(const [a,b] of platformRails){
    const posts=railPosts(a,b);
    for(let i=1;i<posts.length;i++){
      const [u,v]=posts[i-1],[x,z]=posts[i];
      obstacle([(u+x)/2,(v+z)/2],Math.abs(x-u)/2,.042,'Greenwich platform railing');
    }
  }
  for (const p of platformLamps) obstacle(p,.34,.34,'Greenwich platform lamp');
  for (const p of shrubs) obstacle(p,.34,.33,'Café planter');
  for (const p of seating) obstacle(p,.94,.70,'Beer garden table and chairs');
  for (const p of lanterns) obstacle(p,.27,.27,'Embarcadero lantern');
  for (const [u,v] of shelters){
    obstacle([u,v],2.0,.32,'Greenwich shelter bench');
    obstacle([u-1.95,v-.22],.056,.53,'Greenwich shelter end screen');
    obstacle([u-1.95,v-.92],.052,.052,'Greenwich stop marker');
  }
  for (const station of counterSeats) obstacle(counterSite(station,counterDepth),.21,.21,'Waterside bar stool');
  for (const p of palmPots) obstacle(p,.60,.60,'Beer garden palm pot');
  obstacle([-905.15,22.4],.045,.045,'Beer garden light post');
  for(const [a,b] of counterRuns){
    const pieces=Math.ceil((b-a)/.70),step=(b-a)/pieces;
    for(let i=0;i<pieces;i++)obstacle(counterSite(a+(i+.5)*step,.295),step/2,.205,'Waterside counter');
  }
  obstacle([-875.16,13.64],2.15,.26,'Café window bench');
}

function cafeSign(batch,w,parent,metal) {
  // The circular neon cabinet faces along the sidewalk. Its cantilever is
  // open steelwork, so the gap between the sign and fascia shows from below.
  const axis=-878.75,base=3.52,y=4.89,d=2.15,r=.78;
  for (const side of [-.071,.071]) {
    const u=axis+side;
    beam(batch,metal,w.point(u,3.08,.05),w.point(u,y+.06,.05),.070);
    beam(batch,metal,w.point(u,base,.05),w.point(u,base+.42,d),.064);
    beam(batch,metal,w.point(u,base+.42,d),w.point(u,y+.74,d),.052);
    beam(batch,metal,w.point(u,base+.37,.05),w.point(u,y+.74,d),.055);
    beam(batch,metal,w.point(u,y+.06,.05),w.point(u,y+.74,d),.048);
  }
  // The weathered lettering and neon tubes are rectified from Benoît
  // Prieur's CC0 photograph. Both directions use the same readable face.
  const map=new THREE.TextureLoader().load(new URL('./textures/pier-23-enamel.webp',import.meta.url).href);
  map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=8;
  const enamel=new THREE.MeshStandardMaterial({map,roughness:.54,emissiveMap:map,emissive:0x666666});
  for (const sign of [-1,1]) {
    const front=new THREE.Mesh(new THREE.CircleGeometry(r,48),enamel);
    front.position.fromArray(w.point(axis+sign*.135,y,d));
    front.rotation.y=Math.atan2(sign*w.tx,sign*w.tz); parent.add(front);
  }
  for(let i=0;i<48;i++){
    const rim=(j,u)=>w.point(u,y+r*Math.sin(j*Math.PI/24),d+r*Math.cos(j*Math.PI/24));
    batch.quad(metal,rim(i,axis-.133),rim(i,axis+.133),rim(i+1,axis+.133),rim(i+1,axis-.133));
  }
  const cable=new THREE.MeshStandardMaterial({color:'#424642'});
  for(const lift of [-.46,.64]){
    beam(batch,cable,w.point(axis+.14,y+lift,d-.5),w.point(axis+4.8,3.48,-.35),.008);
  }
  const cream=new THREE.MeshStandardMaterial({color:'#d6d0bd'});
  for(const h of [-.19,0,.19])w.box(cream,axis-.105,axis+.105,y+h-.045,y+h+.045,d+.62,d+1.11);
}

// The July street view places the US flag south of the projecting sign and
// the yellow pennant north of it. The short poles are fixed behind the fascia.
function cafeRoofFlags(batch,w,parent,polePaint) {
  const textile=document.createElement('canvas');textile.width=384;textile.height=208;
  const ctx=textile.getContext('2d');
  ctx.fillStyle='#e9dfcc';ctx.fillRect(0,0,384,208);
  ctx.fillStyle='#a74b45';
  for(let row=0;row<13;row+=2)ctx.fillRect(0,row*16,384,16);
  ctx.fillStyle='#34415d';ctx.fillRect(0,0,154,112);
  ctx.fillStyle='#ebe8d9';
  for(let row=0;row<9;row++) {
    for(let col=0;col<(row%2?5:6);col++) {
      const cx=(col+.5+(row%2)*.5)*154/6, cy=(row+1)*11.2;
      ctx.beginPath();
      for(let k=0;k<10;k++){
        const radius=k%2?1.35:3.6, a=(k/5-.5)*Math.PI;
        const x=cx+radius*Math.cos(a),y=cy+radius*Math.sin(a);
        if(k)ctx.lineTo(x,y);else ctx.moveTo(x,y);
      }
      ctx.closePath();ctx.fill();
    }
  }
  const map=new THREE.CanvasTexture(textile);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;
  for(const [u,top,width,height,paint,print] of [
    [-876.64,4.03,.79,.416,'#ffffff',map],[-882.0,4.0,.69,.40,'#e8be48',null],
    [-887.8,3.81,.55,.32,'#d5c7ac',null]]) {
    beam(batch,polePaint,w.point(u,3.11,-.14),w.point(u,top+.045,-.14),.024);
    const geo=new THREE.PlaneGeometry(1,1,12,3);
    const vertices=geo.attributes.position;
    for(let i=0;i<vertices.count;i++){
      const t=vertices.getX(i)+.5, v=vertices.getY(i)+.5;
      const drop=.12*t+.028*t*Math.sin(t*6+v);
      const fold=t*(.096*Math.sin(t*8+.65*v)+.025*Math.sin(t*16+v));
      vertices.setXYZ(i,...w.point(u+width*t*.42,top-height*(1-v)-drop,-.14-width*t*.88+fold));
    }
    geo.computeVertexNormals();
    const fabric=new THREE.MeshStandardMaterial({color:paint,map:print,side:THREE.DoubleSide,roughness:1});
    parent.add(new THREE.Mesh(geo,fabric));
  }
}

// The July 2022 CC0 sidewalk photograph by Benoît Prieur shows the wall cases and a folded canopy. Their depths are estimated from that view.
function cafeEntrance(batch,w,solid,parent,door,blue,cream,iron) {
  const dark=solid('#242a2c'), paintedSteel=solid('#324765',.56);
  const interior=solid('#898377'), timber=solid('#765e48');
  for(const side of [-1,1]){
    const jamb=door+side*.625;
    w.box(blue,jamb-.055,jamb+.055,.06,2.58,-.11,.132);
  }
  w.box(blue,door-.68,door+.68,2.47,2.6,-.10,.135);
  w.box(interior,door-.58,door+.58,.06,2.49,-.53,-.50);
  w.box(timber,door+.34,door+.57,.06,2.48,-.49,-.47);
  w.box(dark,door-.58,door+.58,.056,.079,-.53,.132);
  for(const side of [-1,1]){
    const edge=door+side*.58;
    w.box(interior,edge-.015,edge+.015,.077,2.48,-.51,-.08);
  }
  w.box(interior,door-.59,door+.59,2.46,2.50,-.52,-.09);

  // Two sloping sheets share a ridge. The back edge pitches up slightly
  // toward the wall, exposing the blue underside to a pedestrian.
  const canopy=solid('#28374a',.70);
  for(const side of [-1,1]){
    const eave=door+side*.87;
    const corners=[w.point(door,2.94,.06),w.point(eave,2.68,.06),
      w.point(eave,2.63,.97),w.point(door,2.88,.97)];
    const lower=corners.map(([x,y,z])=>[x,y-.026,z]);
    batch.quad(canopy,...corners);
    batch.quad(paintedSteel,...lower.slice().reverse());
    for(const i of [1,2]){
      const j=i+1;
      batch.quad(blue,corners[i],corners[j],lower[j],lower[i]);
    }
    w.box(iron,eave-.022,eave+.022,2.54,2.71,.045,.10);
    beam(batch,iron,w.point(eave,2.57,.10),w.point(eave,2.633,.68),.023);
  }

  // Only the display faces use rectified photo pixels. The cases, trim
  // and double-sided folded canopy have their own geometry and shading.
  function display(url,name,u,y,d,width,height){
    const map=new THREE.TextureLoader().load(url);
    map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=8;
    const face=new THREE.Mesh(new THREE.PlaneGeometry(width,height),
      new THREE.MeshStandardMaterial({map,roughness:.76}));
    face.name=name;face.position.fromArray(w.point(u,y,d));
    face.rotation.y=-Math.atan2(w.tz,w.tx);
    parent.add(face);
  }
  for(const offset of [-.83,.83]){
    w.box(iron,door+offset-.031,door+offset+.031,3.08,3.37,-.042,.025);
  }
  w.box(dark,door-1.06,door+1.06,3.24,3.72,-.083,.075);
  display(new URL('./textures/pier-23-waterside-sign.webp',import.meta.url).href,
    'Waterside Dining sign',door,3.48,.078,2.10,.47);

  const menu=door-.863;
  w.box(timber,menu-.166,menu+.166,1.11,1.98,.018,.124);
  w.box(dark,menu-.149,menu+.149,1.144,1.947,.124,.13);
  display(new URL('./textures/pier-23-menu-display.webp',import.meta.url).href,
    'Pier 23 sidewalk menu',menu,1.545,.132,.278,.757);
  const cabinet=door+.91;
  w.box(dark,cabinet-.18,cabinet+.18,1.25,1.83,.02,.173);
  w.box(iron,cabinet-.155,cabinet+.155,1.271,1.8,.172,.181);
  w.box(cream,cabinet-.143,cabinet-.129,1.524,1.542,.18,.185);

  // The two notices are visible on the wall just inside the reveal.
  w.box(dark,door-.46,door+.13,1.11,2.02,-.505,-.463);
  display(new URL('./textures/pier-23-entry-notices.webp',import.meta.url).href,
    'Notices inside the Pier 23 doorway',door-.165,1.565,-.46,.55,.874);
}

function buildCafe(batch,ground,wall,solid,parent,m,buildings,project) {
  const wallAt=(a,b)=>wall(xy(a),xy(b));
  const south=cafe[0],north=cafe.at(-1);
  const w=wallAt(north,south);
  // Facade stations below are pier coordinates, measured from the survey
  // origin. Move the frame back along its own axis to keep the ends aligned.
  const [x,z]=xy(south);
  w.origin=[x-w.tx*south[0],z-w.tz*south[0]];
  const stucco=solid('#f1ebd6'),blue=solid('#194c77'),red=solid('#87453e'),roof=solid('#4b4a45');
  const frame=solid('#27383b'),cream=solid('#d7cfb7');
  ground.floor(m.concrete,cafe.map(xy),.056);
  const door=-878.73;
  const wallMap=new THREE.TextureLoader().load(new URL('./textures/pier-23-painted-masonry.webp',import.meta.url).href);
  wallMap.colorSpace=THREE.SRGBColorSpace;wallMap.wrapS=wallMap.wrapT=THREE.RepeatWrapping;
  wallMap.repeat.set(1/1.6,1/1.2);wallMap.anisotropy=8;
  const masonry=solid('#fffef9',.91);
  masonry.map=masonry.bumpMap=wallMap;masonry.bumpScale=.009;
  masonry.userData={wallTiling:true,wallBasis:[w.tx,w.tz]};
  // Split the existing frontage around the shallow entrance reveal.
  for(let i=0;i<cafe.length-1;i++){
    const side=wallAt(cafe[i],cafe[(i+1)%cafe.length]); side.box(stucco,0,side.length,.06,3.09,-.10,.01);
  }
  w.box(masonry,south[0]-w.length,door-.58,.06,3.09,-.10,.01);
  w.box(masonry,door+.58,south[0],.06,3.09,-.10,.01);
  w.box(masonry,door-.58,door+.58,2.48,3.09,-.10,.01);
  const frontNorth=-888.94,frontSouth=-873.21;
  batch.floor(roof,cafe.map(xy),3.1);
  for(const [v,h,nextV,nextH] of [[0,3.14,3.60,4.05],[3.60,4.05,8.9,3.08]]) {
    batch.quad(roof,w.point(frontNorth,h,-v),w.point(frontSouth,h,-v),w.point(frontSouth,nextH,-nextV),w.point(frontNorth,nextH,-nextV));
    for(let j=0;j<7;j++){
      const z=v+(nextV-v)*j/7,y=h+(nextH-h)*j/7;
      beam(batch,frame,w.point(frontNorth,y+.014,-z),w.point(frontSouth,y+.014,-z),.023);
    }
  }
  for(const u of [frontNorth,frontSouth]){
    batch.triangle(stucco,w.point(u,3.08,0),w.point(u,4.05,-3.6),w.point(u,3.08,-8.9));
  }
  w.box(frame,frontNorth-.06,frontSouth+.06,2.98,3.11,-.06,.29);
  w.box(blue,frontNorth-.08,frontSouth+.09,3.10,3.18,-.075,.32);
  const soffit=solid('#714437'), sashLight=solid('#416489'), sashShadow=solid('#182c40');
  w.box(soffit,frontNorth,frontSouth,2.975,3.025,.055,.285);
  const shade=solid('#ebe7d5');
  for(const u of [-873.67,-880.09,-886.21]){
    const [x,,z]=w.point(u,2.98,.16);
    turned(batch,shade,x,z,[[2.88,.035],[2.90,.070],[2.98,.079]],12);
  }
  const glass=new CurtainWallGlazing(buildings.filter(b=>!b.part && b.p?.length).filter(b=>{
    const [u,v]=pierCoordinates(...project(b.p[0]));return Math.abs(u+883)<130 && v<0;
  }).map(b=>reflectionBox(b.p.map(project),b.h)),{steelSash:true,waterLevel:-2});
  // Street glass sees the actual opposite tree line, buildings and sky from
  // a baked game panorama. Reproject its ground and distant facades as the eye moves.
  const streetProbe=new RoomReflectionProbe(new URL('./textures/pier-23-street-probe.webp',import.meta.url).href,{
    origin:xy([-880,12.75]),axis:[1,0],min:[-85,.055,-75],max:[85,40,75],capture:[0,1.74,0]
  });
  const upperGlass=streetProbe.apply(solid('#303536',.23),{strength:.99,blur:.18,normalWeight:.68});
  const lowerGlass=streetProbe.apply(solid('#171b1c',.25),{strength:.88,blur:.27,normalWeight:.20});
  for(const u of [-874.47,-876.56,-880.56,-882.76,-885.12,-887.55]){
    // Double-hung sash: the upper pane sits behind the moving lower sash.
    w.box(blue,u-.79,u+.79,.88,2.70,.025,.101);
    w.panel(upperGlass,u-.683,u+.683,1.80,2.59,.105);
    w.panel(lowerGlass,u-.683,u+.683,.988,1.79,.132);
    for(const edge of [u-.70,u+.686]){
      w.box(sashShadow,edge,edge+.014,.975,2.605,.102,.144);
    }
    w.box(sashShadow,u-.705,u+.705,2.591,2.614,.103,.134);
    w.box(blue,u-.711,u+.711,1.765,1.827,.13,.176);
    w.box(sashLight,u-.710,u+.710,1.824,1.837,.135,.176);
    w.box(blue,u-.84,u+.84,.874,.947,.055,.207);
    batch.quad(sashLight,w.point(u-.84,.947,.207),w.point(u+.84,.947,.207),
      w.point(u+.84,.974,.106),w.point(u-.84,.974,.106));
  }
  const patio=wallAt(cafe[8],cafe[9]);
  for(const u of [1.55,4.15]) {
    patio.box(blue,u-.88,u+.88,.91,2.62,.02,.09);
    glass.addPanel(patio,[u-.78,u+.78],[1.03,2.50],{columns:[u,u+1],rows:[0,2],depth:.10});
    patio.box(blue,u-.8,u+.8,1.74,1.80,.09,.128);
    patio.box(blue,u-.95,u+.95,.88,.96,.02,.18);
  }
  patio.box(blue,6.25,7.58,.08,2.58,.01,.09);
  patio.box(red,6.36,7.47,.08,2.49,.09,.12);
  patio.panel(frame,6.48,7.34,1.03,2.31,.134);
  glass.finish(parent,'Pier 23 Café double-hung windows');
  cafeEntrance(batch,w,solid,parent,door,blue,cream,m.iron);
  // A painted plank seat sits between the planters. Its blue nosing and
  // diagonal brackets are visible along the sidewalk in the July photograph.
  const seatPaint=solid('#dfdecb'),bracket=solid('#abaea1');
  w.box(blue,-877.53,-873.23,.435,.503,.045,.57);
  for(let j=0;j<4;j++){
    const back=.058+.125*j;
    w.box(seatPaint,-877.52,-873.24,.504,.517,back,back+.119);
  }
  for(const u of [-877.38,-876.38,-875.38,-874.38,-873.36]){
    w.box(bracket,u-.024,u+.024,.14,.439,.035,.076);
    beam(batch,bracket,w.point(u,.16,.065),w.point(u,.433,.50),.038);
  }
  cafeSign(batch,w,parent,frame);
  cafeRoofFlags(batch,w,parent,frame);
  w.box(blue,-892.9,-889.22,2.19,2.99,.02,.12);
  w.panel(cream,-892.83,-889.29,2.25,2.93,.128);
  facadeLettering(parent,w,'PIER 23   CAFE',-891.06,2.65,.14,3.25,.39,'#373b36');
  const clay=solid('#9a674e'),stone=solid('#d2cccc'),soil=solid('#403b30');
  const mottling=new THREE.TextureLoader().load(new URL('./textures/pier-23-planter.webp',import.meta.url).href);
  mottling.colorSpace=THREE.SRGBColorSpace;
  mottling.wrapS=mottling.wrapT=THREE.RepeatWrapping;
  mottling.repeat.set(2,2);
  stone.map=mottling;stone.userData.wallTiling=true;
  const plantSites=[];
  shrubs.forEach(([u,v],i)=>{
    const [x,z]=xy([u,v]);
    const square=i<2;
    const rim=square ? .55 : .52;
    if(square){
      const pot=wallAt([u,v],[u+1,v]),foot=.28,lip=.37;
      const profile=[[-1,-1],[-1,1],[1,1],[1,-1]];
      profile.forEach(([a,b],j)=>{
        const [c,d]=profile[(j+1)%4];
        batch.quad(stone,pot.point(a*foot,.062,b*foot),pot.point(c*foot,.062,d*foot),
          pot.point(c*lip,rim,d*lip),pot.point(a*lip,rim,b*lip));
      });
      pot.box(stone,-lip,lip,rim-.022,rim,-lip,lip);
      pot.box(soil,-lip+.021,lip-.021,rim,rim+.003,-lip+.021,lip-.021);
    }else{
      turned(batch,clay,x,z,[[.06,.24],[.13,.24],[rim-.06,.34],[rim,.35],[rim,.30]],18);
      turned(batch,soil,x,z,[[rim-.01,.30],[rim-.01,.01]],18);
    }
    plantSites.push([x,rim,z]);
  });
  addPottedShrubs(parent,plantSites);
  const [benchX,,benchZ]=w.point(-875.38,.06,.28);
  addContactPatches(parent,[
    [benchX,benchZ,5.40,1.36,-Math.atan2(w.tz,w.tx)],
    ...plantSites.map(([x,,z])=>[x,z,1.54,1.39,0]),
  ]);
}

// One shared draw for the soft occlusion at the foot of the bench and pots.
function addContactPatches(parent,sites){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=64;
  const ctx=canvas.getContext('2d');
  const fade=ctx.createRadialGradient(32,32,5,32,32,32);
  fade.addColorStop(0,'rgba(28,25,18,.46)');
  fade.addColorStop(.53,'rgba(28,25,18,.23)');
  fade.addColorStop(1,'rgba(28,25,18,0)');
  ctx.fillStyle=fade;ctx.fillRect(0,0,64,64);
  const material=new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(canvas),
    transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
  const patches=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),material,sites.length);
  const pose=new THREE.Object3D();
  sites.forEach(([x,z,width,depth,yaw],i)=>{
    pose.position.set(x,.069,z);pose.rotation.y=yaw;pose.scale.set(width,1,depth);
    pose.updateMatrix();patches.setMatrixAt(i,pose.matrix);
  });
  patches.name='Café bench and planter contact shadows';parent.add(patches);
}

// The café's waterside dining photograph shows black pressed-steel stools
// with splayed feet and an open loop around the backrest, facing the bay.
function counterStool(batch,w,metal,u) {
  const d=counterDepth,at=(x,y,z)=>w.point(u+x,y,d+z);
  w.box(metal,u-.171,u+.171,.787,.816,d-.164,d+.156);
  for(const side of [-1,1]){
    for(const end of [-1,1]){
      beam(batch,metal,at(side*.207,.081,end*.201),at(side*.144,.787,end*.134),.026);
    }
    beam(batch,metal,at(side*.185,.36,-.175),at(side*.185,.36,.175),.018);
    beam(batch,metal,at(-.185,.36,side*.175),at(.185,.36,side*.175),.018);
    const bend=[at(side*.133,.809,.126),at(side*.193,1.016,.191),
      at(side*.175,1.069,.207),at(side*.135,1.085,.210)];
    for(let i=1;i<bend.length;i++)beam(batch,metal,bend[i-1],bend[i],.017);
  }
  beam(batch,metal,at(-.135,1.085,.21),at(.135,1.085,.21),.017);
  batch.quad(metal,at(-.055,.819,.146),at(.055,.819,.146),
    at(.087,1.078,.212),at(-.087,1.078,.212));
}

// Bake the soft strip below each rail into the actual paving. The deck
// clips it at the waterline and both platform edges clip it at the road.
// SurfaceBatch supplies world (x,-z) UVs for ground materials.
function railPaving(concrete,runs){
  const points=runs.flat(),xs=points.map(p=>p[0]),zs=points.map(p=>p[1]);
  const left=Math.min(...xs)-.5,near=Math.min(...zs)-.5;
  const width=Math.max(...xs)-left+.5,height=Math.max(...zs)-near+.5;
  const tile=document.createElement('canvas');
  tile.width=Math.ceil(width*64);tile.height=Math.ceil(height*64);
  const ctx=tile.getContext('2d');
  ctx.fillStyle='white';ctx.fillRect(0,0,tile.width,tile.height);
  ctx.scale(tile.width/width,tile.height/height);
  ctx.translate(-left,-near);
  for(const run of runs){
    for(let i=0;i<run.length;i++){
      const [x,z]=run[i];
      if(i){
        const [a,b]=run[i-1];
        ctx.save();ctx.translate(a,b);ctx.rotate(Math.atan2(z-b,x-a));
        const strip=ctx.createLinearGradient(0,-.24,0,.24);
        strip.addColorStop(0,'transparent');strip.addColorStop(.5,'rgba(0,0,0,.28)');
        strip.addColorStop(1,'transparent');
        ctx.fillStyle=strip;ctx.fillRect(0,-.24,Math.hypot(x-a,z-b),.48);
        ctx.restore();
      }
      const foot=ctx.createRadialGradient(x,z,.048,x,z,.26);
      foot.addColorStop(0,'rgba(0,0,0,.84)');foot.addColorStop(.4,'rgba(0,0,0,.40)');
      foot.addColorStop(1,'transparent');
      ctx.fillStyle=foot;ctx.fillRect(x-.26,z-.26,.52,.52);
    }
  }
  const paving=concrete.clone(),ao=new THREE.CanvasTexture(tile);
  ao.repeat.set(1/width,1/height);
  ao.offset.set(-left/width,1+near/height);
  ao.anisotropy=4;
  paving.aoMap=ao;
  paving.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <aomap_fragment>',
      '#include <aomap_fragment>\nreflectedLight.directDiffuse *= ambientOcclusion;');
  };
  return paving;
}

// The café photo shows a white cap, clear infill and a continuous low
// channel. Keep the steel return on the garden boundary. Space pickets
// within each bay so the last one never lands inside a corner post.
function gardenRails(wall,solid,m,counter,white,steel){
  const clear=solid('#9fbdc2',.28);
  clear.transparent=true;clear.opacity=.17;clear.depthWrite=false;
  const runs=[];
  const foot=(w,u,metal,depth)=>{
    w.box(steel,u-.077,u+.077,.08,.094,depth-.068,depth+.068);
    w.box(metal,u-.066,u+.066,.094,.116,depth-.058,depth+.058);
    w.box(metal,u-.046,u+.046,.116,.171,depth-.045,depth+.045);
    const [x,,z]=w.point(u,0,depth);
    return [x,z];
  };
  const bays=Math.ceil(counter.length/1.4),first=.075,last=counter.length-.075;
  const pitch=(last-first)/bays;
  const feet=[];
  for(let i=0;i<=bays;i++){
    const u=first+i*pitch;
    feet.push(foot(counter,u,white,.044));
    counter.box(white,u-.033,u+.033,.17,1.202,.008,.08);
    counter.box(white,u-.051,u+.051,1.157,1.195,.002,.086);
    if(i===bays)break;
    const a=u+.033,b=u+pitch-.033;
    counter.panel(clear,a,b,.212,1.185,.045);
    counter.box(white,a,b,.149,.207,.015,.073);
    counter.box(m.iron,a,b,.207,.218,.028,.062);
    counter.box(m.iron,a,b,1.178,1.195,.029,.061);
  }
  runs.push(feet);
  counter.box(white,0,counter.length,1.19,1.237,0,.09);
  counter.box(white,.003,counter.length-.003,1.237,1.25,.009,.081);

  // Share one corner standard between the two raked runs.
  const side=wall(xy(garden[0]),xy(garden[1]));
  const [x,,z]=side.point(side.length-.065,0,-.062);
  const end=wall(xy(garden[1]),xy(garden[2]));
  const [u,,v]=end.point(end.length-.085,0,-.062);
  const corner=[x,z];
  for(const w of [wall(feet[0],corner),wall(corner,[u,v])]){
    const n=Math.ceil(w.length/1.62),span=w.length/n;
    const intervals=Math.round(span/.122);
    const anchors=[];
    for(let i=0;i<=n;i++){
      const a=i*span;
      if(i===0)anchors.push(w.origin);
      else{
        anchors.push(foot(w,a,m.iron,0));
        w.box(m.iron,a-.034,a+.034,.17,1.079,-.034,.034);
        w.box(steel,a-.045,a+.045,1.005,1.04,-.039,.039);
      }
      if(i===n)break;
      for(let j=1;j<intervals;j++){
        const p=a+j*span/intervals;
        w.box(m.iron,p-.011,p+.011,.212,1.043,-.011,.011);
      }
    }
    runs.push(anchors);
    w.box(steel,0,w.length,.173,.215,-.025,.025);
    w.box(steel,0,w.length,1.035,1.055,-.043,.043);
    w.box(m.iron,0,w.length+.034,1.055,1.098,-.048,.048);
    w.box(m.iron,0,w.length+.034,1.098,1.108,-.034,.034);
  }
  return runs;
}

// Greenwich station, May 2019. Sweep one tube around both end
// bends. The lower rails and welded supports stay on the same line as
// the collision segments, leaving the mouths of the platforms clear.
function platformRail(w,posts,blue,base){
  const {batch,length}=w,top=1.18,bend=.16;
  function tube(path,r){
    const ring=([x,y,nx,ny])=>Array.from({length:8},(_,i)=>{
      const angle=i*Math.PI/4,k=r*Math.cos(angle);
      return w.point(x+nx*k,y+ny*k,r*Math.sin(angle));
    });
    let last=ring(path[0]);
    for(const p of path.slice(1)){
      const next=ring(p);
      for(let i=0;i<8;i++){
        const j=(i+1)%8;
        batch.quad(blue,last[i],next[i],next[j],last[j]);
      }
      last=next;
    }
  }
  const path=[[0,.18,-1,0]];
  for(const end of [false,true]){
    for(let i=0;i<=5;i++){
      const angle=(end ? .5 : 1)*Math.PI-i*Math.PI/10;
      const x=Math.cos(angle),y=Math.sin(angle);
      path.push([(end?length-bend:bend)+bend*x,top-bend+bend*y,x,y]);
    }
  }
  path.push([length,.18,1,0]);
  tube(path,.034);
  for(const y of [.36,.883])tube([[0,y,0,1],[length,y,0,1]],.018);
  posts.forEach(([x,z],i)=>{
    turned(batch,base,x,z,[[.13,.079],[.148,.079],[.158,.061],[.16,.048]],10);
    turned(batch,blue,x,z,[[.156,.049],[.187,.049],[.2,.034]],10);
    if(!i||i===posts.length-1)return;
    turned(batch,blue,x,z,[[.19,.031],[top-.062,.031],[top-.05,.039],[top-.021,.039]],8);
    const a=i*length/(posts.length-1);
    w.box(base,a+.022,a+.134,.755,.774,-.011,.011);
    w.box(base,a+.115,a+.134,.774,.884,-.011,.011);
  });
}

function beerGarden(batch,ground,wall,solid,m) {
  const teak=solid('#89694e'),light=solid('#bba082'),chairPaint=solid('#313334',.36),canvas=solid('#354563');
  // The venue photos show an outdoor counter parallel to the bay railing
  // and a strand of bulbs slung from the eave over the northern tables.
  const counter=wall(xy(garden[0]),xy(garden[5]));
  const white=solid('#e7e6de'),steel=solid('#282d30',.36);
  const timber=solid('#986c47'),edge=solid('#815c40'),china=solid('#ece8dc',.30);
  const runs=gardenRails(wall,solid,m,counter,white,steel);
  const deck=railPaving(m.concrete,runs);
  deck.color.set('#a6a7a4');
  ground.floor(deck,garden.map(xy),.080);
  for(const [a,b] of counterRuns){
    for(let slat=0;slat<3;slat++){
      const d=.10+slat*.131;
      counter.box(slat===1?teak:timber,a,b,1.038,1.087,d,d+.128);
    }
    counter.box(edge,a,b,.998,1.06,.469,.49);
    for(const u of [a+.22,b-.22]){
      counter.box(steel,u-.033,u+.033,.08,1.038,.25,.315);
      beam(batch,steel,counter.point(u,.75,.29),counter.point(u,1.04,.467),.024);
    }
  }
  for(const u of counterSeats){
    counterStool(batch,counter,steel,u);
    const [x,,z]=counter.point(u,1.087,.315);
    turned(batch,china,x,z,[[1.088,.071],[1.096,.095],[1.10,.099],[1.101,.091],[1.094,.061],[1.094,0]],18);
  }
  for(const u of [1.64,3.54,7.72,9.62]){
    const [x,,z]=counter.point(u,1.087,.188);
    turned(batch,light,x,z,[[1.087,.044],[1.099,.048],[1.225,.055],[1.228,.048]],14);
    counter.box(china,u-.032,u+.025,1.198,1.251,.169,.175);
  }
  const cable=solid('#393c3b'),bulb=solid('#fff0c5');
  const span=wall(xy([-893.32,22.8]),xy([-905.15,22.4]));
  const height=t=>3.22-.40*Math.sin(Math.PI*t);
  for(let i=0;i<10;i++){
    const a=span.length*i/10,b=span.length*(i+1)/10,h=height(i/10);
    beam(batch,cable,span.point(a,h,0),span.point(b,height((i+1)/10),0),.012);
    if(i===0)continue;
    const [x,,z]=span.point(a,h,0);
    turned(batch,bulb,x,z,[[h-.12,.014],[h-.09,.043],[h-.055,.036],[h-.036,.012]],8);
    beam(batch,cable,[x,h-.043,z],[x,h,z],.012);
  }
  beam(batch,m.iron,span.point(span.length,.08,0),span.point(span.length,3.23,0),.044);
  const amber=solid('#d99825'),sunlit=solid('#ebb946'),rib=solid('#63513b');
  for(const [u,v] of seating) {
    const w=wall(xy([u,v]),xy([u+1,v]));
    for(let plank=0;plank<4;plank++){
      const d=-.39+.195*plank;
      w.box(plank%2?teak:timber,-.78,.78,.835,.89,d,d+.193);
    }
    w.box(edge,-.78,.78,.796,.838,-.388,.388);
    for(const x of [-.60,.60])w.box(m.iron,x-.041,x+.041,.08,.82,-.31,.31);
    for(const side of [-1,1]) for(const x of [-.42,.42]) {
      const d=side*.57;
      w.box(chairPaint,x-.19,x+.19,.46,.50,d-.19,d+.19);
      for(const h of [.62,.72,.82])w.box(chairPaint,x-.18,x+.18,h,h+.049,d+side*.18-.012,d+side*.18+.012);
      for(const offset of [-.16,.16])for(const end of [-1,1]){
        const z=d+end*.18;
        w.box(chairPaint,x+offset-.014,x+offset+.014,.08,end===side?.884:.46,z-.014,z+.014);
      }
      const [px,,pz]=w.point(x,.89,side*.236);
      turned(batch,china,px,pz,[[.891,.067],[.897,.09],[.903,.097],[.904,.086],[.897,0]],18);
    }
    const [x,z]=xy([u,v]);
    turned(batch,light,x,z,[[.89,.022],[2.53,.022]],10);
    if(u===seating[2][0]){
      // The open ochre umbrella has taut triangular panels and dipped seams.
      const spoke=(n,r,h)=>w.point(r*Math.cos(n*Math.PI/4),h,r*Math.sin(n*Math.PI/4));
      for(let i=0;i<8;i++){
        const cloth=i%2?amber:sunlit;
        const a=spoke(i,1.15,2.12),b=spoke(i+1,1.15,2.12),mid=spoke(i+.5,1.06,2.17);
        const crown=w.point(0,2.54,0);
        batch.triangle(cloth,crown,a,mid);batch.triangle(cloth,crown,mid,b);
        batch.quad(cloth,a,spoke(i,1.15,2.064),spoke(i+.5,1.06,2.102),mid);
        batch.quad(cloth,mid,spoke(i+.5,1.06,2.102),spoke(i+1,1.15,2.064),b);
        beam(batch,rib,w.point(0,2.514,0),spoke(i,1.14,2.104),.014);
        beam(batch,rib,w.point(0,2.17,0),spoke(i,.59,2.31),.012);
      }
    }else{
      turned(batch,canvas,x,z,[[1.42,.055],[1.62,.15],[1.85,.115],[2.00,.072],[2.37,.09],[2.52,.008]],10);
      turned(batch,rib,x,z,[[1.987,.077],[2.013,.077]],10);
    }
  }
  for(const site of palmPots){
    const [x,z]=xy(site);turned(batch,m.concrete,x,z,[[.08,.48],[.16,.56],[.82,.67],[.87,.58]],16);
  }
}

// The May 2019 platform view shows curved translucent roofs, metal-framed
// end windscreens and a red stop marker above a dark passenger-information panel.
function greenwichShelterEnd(batch,w,wall,parent,materials,routeMap){
  const {iron,screen}=materials;
  const end=(u,d)=>{const [x,,z]=w.point(u,0,d);return [x,z]};
  const f=wall(end(-1.95,-.31),end(-1.95,.75)),width=f.length;
  f.box(iron,0,.046,.13,2.44,-.046,.046);
  f.box(iron,width-.046,width,.13,2.44,-.046,.046);
  f.panel(screen,.046,width-.046,.21,2.40,0);
  for(const y of [.22,.48,1.94,2.39])f.box(iron,0,width,y,y+.032,-.035,.035);
  const panel=new THREE.Mesh(new THREE.PlaneGeometry(width-.14,1.40),routeMap);
  panel.position.fromArray(f.point(width*.5,1.21,.045));
  panel.rotation.y=-Math.atan2(f.tz,f.tx);
  parent.add(panel);
  const u=width+.17;
  f.box(iron,u-.028,u+.028,.13,3.21,-.024,.024);
  f.box(iron,u-.14,u+.14,2.39,3.39,-.029,.029);
  const badge=new THREE.Mesh(new THREE.CircleGeometry(.124,20),materials.red);
  badge.position.fromArray(f.point(u,3.23,.031));badge.rotation.copy(panel.rotation);parent.add(badge);
  facadeLettering(parent,f,'MUNI',u,3.23,.034,.21,.082,'#f4e7d5','Arial, sans-serif');
  facadeLettering(parent,f,'F',u,2.91,.034,.13,.17,'#f4e7d5','Arial, sans-serif');
}

// The track panels opposite the shelters have small staggered recesses,
// distinct from the brick median beyond the stop. Dimensions are estimated.
function greenwichTrackConcrete(solid){
  const c=document.createElement('canvas');c.width=c.height=192;
  const g=c.getContext('2d'),pixels=g.createImageData(192,192);
  let seed=23;
  const random=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
  for(let i=0;i<pixels.data.length;i+=4){
    const grain=random()*26-13;
    pixels.data[i]=174+grain;pixels.data[i+1]=167+grain;pixels.data[i+2]=154+grain;pixels.data[i+3]=255;
  }
  g.putImageData(pixels,0,0);
  for(let row=0;row<4;row++)for(let col=-1;col<4;col++){
    const x=12+48*col+24*(row%2),y=12+48*row;
    g.fillStyle='#c9c2ae';g.beginPath();g.ellipse(x,y+1,4,4.1,0,0,Math.PI*2);g.fill();
    g.fillStyle='#918b7d';g.beginPath();g.ellipse(x,y,3.6,3.3,0,0,Math.PI*2);g.fill();
    g.fillStyle='#787468';g.fillRect(x-1.8,y-2,3.6,1.3);
  }
  const map=new THREE.CanvasTexture(c);
  map.wrapS=map.wrapT=THREE.RepeatWrapping;map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=8;
  const [u,v]=pierCoordinates(0,0),[ux,vx]=pierCoordinates(1,0),[uz,vz]=pierCoordinates(0,-1);
  map.matrixAutoUpdate=false;map.matrix.set((ux-u)/.62,(uz-u)/.62,0,(vx-v)/.62,(vz-v)/.62,0,0,0,1);
  const material=solid('#fffaf0',.92);material.map=map;material.userData.groundTiling=true;
  return material;
}

function greenwichRoutePanel(){
  const c=document.createElement('canvas');c.width=160;c.height=240;
  const g=c.getContext('2d');g.fillStyle='#d7d7ca';g.fillRect(0,0,160,240);
  g.fillStyle='#374956';g.fillRect(0,0,160,52);g.fillStyle='#f4ede1';
  g.font='bold 16px Arial';g.fillText('GREENWICH',9,21);
  g.font='12px Arial';g.fillText('Market & Wharves',9,40);
  g.strokeStyle='#abb3ad';g.lineWidth=2;
  for(let x=0;x<170;x+=13){g.beginPath();g.moveTo(x,58);g.lineTo(x-45,206);g.stroke()}
  for(let y=66;y<206;y+=11){g.beginPath();g.moveTo(0,y);g.lineTo(160,y+14);g.stroke()}
  g.fillStyle='#9cbdc6';g.beginPath();g.moveTo(91,56);g.lineTo(160,56);
  g.lineTo(160,209);g.lineTo(138,209);g.closePath();g.fill();
  g.strokeStyle='#97623f';g.lineWidth=4;g.beginPath();g.moveTo(27,76);g.lineTo(82,82);g.lineTo(119,185);g.stroke();
  for(const [x,y] of [[27,76],[63,80],[84,90],[91,108],[99,128],[107,150],[119,185]]){
    g.fillStyle='#f2ecdd';g.beginPath();g.arc(x,y,3,0,2*Math.PI);g.fill();g.stroke();
  }
  g.fillStyle='#374956';g.fillRect(0,210,160,30);g.fillStyle='#f4ede1';g.font='12px Arial';
  g.fillText('F   THE EMBARCADERO',7,229);
  const map=new THREE.CanvasTexture(c);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;
  return new THREE.MeshBasicMaterial({map,side:THREE.DoubleSide});
}

// Greenwich, inland side. Match the Pier 19 section at the splice and
// taper to the narrower walk at the cruise terminal. Keep the overlap
// in westSide for movement only. Both ends share a single paving edge.
function inlandGreenwich(batch,ground,wall,solid,concrete,asphalt,green,paint,street,top){
  const half=u=>1.90+.04*(u-end)/(join-end);
  const edge=u=>west(u)+half(u);
  const station=(u,d,h)=>{
    const [x,z]=xy([u,edge(u)+d]);
    return [x,h,z];
  };
  const finish=promenadePaving(concrete,wall(xy([end,edge(end)]),xy([join,edge(join)])));
  const [u0,v0]=crossing.at(-1),[u1,v1]=crossing.at(-2);
  const center=u0+(u1-u0)*(edge(u0)-v0)/(v1-v0);
  const a=center-1.48,b=center+1.48,run=1.72,flare=1.04,toe=-.077;
  const row=(u,rise)=>{
    const h=y=>THREE.MathUtils.lerp(toe,y,rise);
    // Maintain the south curb profile and shift the painted edge
    // to bare asphalt before the Pier 27 joint.
    const width=THREE.MathUtils.lerp(1.87,2.34,Math.min(1,(join-u)/32));
    return [station(u,-2*half(u),top),station(u,-run,top),station(u,0,h(top)),
      station(u,.15,h(top)),station(u,.19,h(.024)),station(u,.20,h(-.060)),
      station(u,.25,h(-.086)),station(u,.47,toe),station(u,width,toe),
      station(u,width+.32,street)];
  };
  const {walk,cap,face}=finish;
  const cuts=[[end,1],[end+12,1],[a-flare,1],[a,0],[b,0],[b+flare,1],[join-32,1],[join,1]];
  for(let i=1;i<cuts.length;i++){
    const left=row(...cuts[i-1]),right=row(...cuts[i]);
    const landing=cuts[i-1][1]===0 && cuts[i][1]===0;
    const cycle=landing || i===1 ? asphalt : green;
    const skin=landing ? walk : cap;
    const materials=[walk,walk,skin,skin,landing?walk:face,concrete,concrete,cycle,asphalt];
    // Put the diagonal of each flare from the ramp back to
    // the outer curb end. The remainder stays level across the walk.
    materials.forEach((mat,j)=>{
      const [lo,hi]=cuts[i-1][1] ? [right,left] : [left,right];
      ground.quad(mat,lo[j],lo[j+1],hi[j+1],hi[j]);
    });
    if(cycle===green){
      const mark=([x,,z])=>[x,z];
      batch.strip(paint,[mark(left[8]),mark(right[8])],.095,toe+.005);
    }
  }
  // Fit the final three crossing bars to the level portions of
  // the travel lane and cycle strip, clear of the sloping joint.
  for(const d of [.62,1.83,3.36]){
    const mark=(u,offset)=>station(u,offset,(d<2.34 ? toe : street)+.003);
    const l=center-1.03,r=center+1.03;
    batch.quad(paint,mark(l,d),mark(r,d),mark(r,d+.49),mark(l,d+.49));
  }
  const pad=[a+.08,b-.08].flatMap((u,i)=>(i?[-.73,-.13]:[-.13,-.73]).map(d=>[u,edge(u)+d]));
  warningPanel(batch,pad.map(xy),(x,z)=>{
    const [u,v]=pierCoordinates(x,z);
    return toe+(top-toe)*(edge(u)-v)/run;
  });
  const divider=u=>xy([u,west(u)+7.25]);
  for(let u=-783;u>=end;u-=12){
    if(u<b && u+3>a)continue;
    batch.strip(paint,[divider(u),divider(u+3)],.12,street+.006);
  }

  // Return the grass bank to the existing hill cut. The heights
  // sample the terrain just behind v = -43, outside the public walk.
  const bank=solid('#bfcca8');
  bank.map=new THREE.TextureLoader().load(new URL('./textures/bocce-lawn.webp',import.meta.url).href);
  bank.map.colorSpace=THREE.SRGBColorSpace;
  bank.map.wrapS=bank.map.wrapT=THREE.RepeatWrapping;
  bank.map.repeat.setScalar(.12);
  bank.userData.groundTiling=true;
  const crest=[[end,1.60],[-894,1.15],[-876,1.1],[-870,1.21],[-858,1.87],
    [-852,1.86],[-846,1.77],[-840,1.62],[-834,1.28],[-828,1.08],[-822,1],[join,1]];
  const foot=u=>station(u,-2*half(u),top);
  const ridge=(u,y)=>station(u,-43-edge(u),y);
  for(let i=1;i<crest.length;i++){
    const [u,h]=crest[i-1],[v,k]=crest[i];
    batch.quad(bank,foot(u),foot(v),ridge(v,k),ridge(u,h));
    batch.quad(face,ridge(u,h-.20),ridge(v,k-.20),ridge(v,k+.07),ridge(u,h+.07));
  }
  for(const [u,h] of [crest[0],crest.at(-1)])
    batch.triangle(face,foot(u),ridge(u,h),ridge(u,street));
}

export function buildPier23(batch,ground,wall,solid,parent,concrete,roads,paving,buildings,project) {
  const m={concrete,iron:solid('#566462'),edge:solid('#b7b7ac'),globe:solid('#e2e4d8')};
  const fill=(mat,ring,y)=>ground.floor(mat,ring.map(xy),y);
  const quad=(a,b,near,far)=>[[a,near(a)],[b,near(b)],[b,far(b)],[a,far(a)]];
  // Three interruptions in the curb: Greenwich crossing, arch and
  // freight link. Fit the last drop between the existing standards.
  // The sidewalk and the sampled grade share the same ramp triangles.
  const finish=promenadePaving(concrete,wall(xy([join,curb(join)]),xy([join+1,curb(join+1)])));
  const joint=solid('#756e63');
  // Align the driveway with the 9.32 m arch. The second cut flares
  // to the south jamb of the connector, short of the north lamp base.
  const link=wall(xy(pier19NorthCorner),xy([arch+halfWidth,face(arch+halfWidth)]));
  const [south,north]=pier23LoadingSpan(link).map(u=>{
    const [x,,z]=link.point(u,0,0);
    return pierCoordinates(x,z);
  });
  const loading=[-812.30,south[0]];
  const cuts=[[-857.1,-854], [arch-4.66,arch+4.66], loading];
  const drive=finish.walk.clone();
  drive.color.multiplyScalar(.81);
  const edgePoints=[];
  const street=-.088,top=.055,run=1.62,flare=.56;
  for(const [a,b] of cuts){
    const foot=u=>[u,curb(u)],back=u=>[u,curb(u)+run];
    const slope=(x,z)=>{
      const [u,v]=pierCoordinates(x,z);
      return street+(top-street)*(v-curb(u))/run;
    };
    const paving=a===cuts[0][0]?finish.walk:drive;
    fill(paving,[foot(a),foot(b),back(b),back(a)],slope);
    // Only Greenwich is a pedestrian crossing. Leave the freight cuts clear.
    if(a===cuts[0][0]){
      const pad=quad(a+.08,b-.08,u=>curb(u)+.12,u=>curb(u)+.72);
      warningPanel(batch,pad.map(xy),slope);
    }
    for(const [u,sign] of [[a,-1],[b,1]]){
      fill(paving,[foot(u),back(u),foot(u+sign*flare)],(x,z)=>
        slope(x,z)+(top-street)*sign*(pierCoordinates(x,z)[0]-u)/flare);
    }
    // Trace the grade breaks with narrow isolation joints. The kerf follows
    // the ramp, including each diagonal shoulder, without a raised lip.
    const rim=[foot(a-flare),back(a),back(b),foot(b+flare)];
    batch.strip(joint,rim.map(xy),.017,top+.002);
    for(const u of [a,b]){
      batch.strip(joint,[xy(foot(u)),xy(back(u))],.013,(x,z)=>slope(x,z)+.002);
    }
    edgePoints.push(...rim);
  }
  // Only the movement rectangles overlap Pier 19. Butt the rendered pours
  // at the survey joint to avoid a metre of coplanar scoring.
  // Fan the loading apron from the existing curb cut to the full
  // opening. Split the sidewalk at these edges so there is only one
  // walking surface under the promenade ribbon, level at both joins.
  const [left,backLeft,backRight,right]=edgePoints.splice(-4);
  // Carry the central vehicle cut to the gate as three full-depth pours.
  // Use the actual jamb stations so the apron stops at the same gate as
  // the walk polygon. The ribbon still owns the raised strip across it.
  const [lo,hi]=cuts[1];
  const [toeL,rampL,rampR,toeR]=edgePoints.splice(-4);
  const [jambL,gateL,gateR,jambR]=sidewalk.slice(-5,-1);
  const edgeL=[lo,face(lo)],edgeR=[hi,face(hi)];
  fill(finish.walk,[rampL,toeL,...edgePoints.reverse(),...sidewalk.slice(1,-5),edgeL],top);
  fill(drive,[rampL,rampR,edgeR,jambR,gateR,gateL,jambL,edgeL],top);
  fill(finish.walk,[backLeft,left,toeR,rampR,edgeR,north],top);
  for(const t of [0,1/3,2/3,1]){
    const u=lo+t*(hi-lo);
    batch.strip(joint,[xy([u,curb(u)+run]),xy([u,face(u)])],.022,top+.002);
  }
  // Close the new returns behind the promenade without extending access.
  for(const sign of [-1,1]){
    const a=arch+sign*10.55,b=arch+sign*halfWidth;
    fill(finish.walk,quad(a,b,face,u=>face(u)+wingSetback+.45),top);
  }
  freightFrontageShade(batch,top,{center:arch,halfWidth,gateDepth,wingSetback,faceAt:face});
  fill(drive,[backLeft,backRight,south,north],top);
  fill(finish.walk,[[join,curb(join)],right,backRight,south,[join,face(join)]],top);
  for(const t of [0,1/3,2/3,1]){
    const across=(a,b)=>xy(a.map((v,i)=>v+(b[i]-v)*t));
    batch.strip(joint,[across(backLeft,backRight),across(north,south)],.024,top+.002);
  }
  const track=u=>-11.72-(u-join)*.0173;
  const asphalt=promenadeAsphalt(roads).street;
  fill(asphalt,quad(end,join,u=>west(u)-1.86,curb),street);
  const bed=palmMedianPaving(paving,pier23Palms,{left:end,right:join,near:-24,far:-3});
  fill(bed,quad(end,join,u=>track(u)-7.95,u=>track(u)+4.3),-.080);
  const stripe=(mat,a,b,width,y)=>batch.strip(mat,[xy(a),xy(b)],width,y);
  // The green lane in the Greenwich photograph continues past the shed.
  // Break the outer stripe at the driveway and retain the existing grades.
  const green=roads.clone();green.color.set('#97e6c2').multiplyScalar(1.55);
  green.emissive.set('#244538');
  const paint=solid('#e0ddd2');
  inlandGreenwich(batch,ground,wall,solid,concrete,asphalt,green,paint,street,top);
  const laneLine=u=>[u,curb(u)-1.92];
  const bikeLane=(a,b)=>fill(green,quad(a,b,u=>curb(u)-1.87,u=>curb(u)-.18),-.074);
  for(const [a,b] of cuts.slice(1)){
    const pitch=(b-a+2*flare)/4;
    for(let i=0;i<4;i++){
      const u=a-flare+i*pitch;
      bikeLane(u,u+pitch/2);
      stripe(paint,laneLine(u),laneLine(u+pitch/2),.11,-.065);
    }
  }
  // Continue the lane divider from Pier 19 at the same phase and
  // offset, interrupted at the Greenwich pedestrian crossing.
  const divider=u=>[u,curb(u)-6.55];
  for(let u=-783;u>=end;u-=12){
    if(u<crossing[0][0]+1.1 && u+3>crossing[1][0]-1.1)continue;
    stripe(paint,divider(u),divider(u+3),.12,-.063);
  }
  const pieces=[];
  let start=end;
  for(const [a,b] of cuts){
    pieces.push([start,a-flare]);
    start=b+flare;
  }
  pieces.push([start,join]);
  // Carry the adjoining quay section up to each flare. Narrow the
  // gutter pan to meet the bike lane without overlaying the ramps.
  const section=quayCurbSection(concrete,{
    trim:m.edge,joint:solid('#878782'),reveal:solid('#676760')
  },finish);
  const point=(u,d,h)=>{
    const [x,z]=xy([u,curb(u)-d]);
    return [x,h,z];
  };
  // Carry the curb nose down each flare to the ramp toe. The old
  // triangular end caps left a square drop and no gutter across the cuts.
  // Keep the pan inside the 18 cm margin of the green cycle lane.
  const profile=(u,rise)=>section.map(([d,h])=>{
    const offset=d<=.115 ? d : .115+(d-.115)*.065/(.326-.115);
    const back=offset<0;
    const toe=back ? street : street+.003;
    return point(u,back ? 0 : offset,THREE.MathUtils.lerp(toe,back ? top : h,rise));
  });
  const curbBand=(lo,hi,pour)=>{
    for(let i=1;i<section.length;i++)
      ground.quad(pour ?? section[i][2],
        lo[i-1],lo[i],hi[i],hi[i-1]);
  };
  for(const [a,b] of pieces){
    bikeLane(a,b);
    stripe(paint,laneLine(a),laneLine(b),.11,-.065);
    curbBand(profile(a,1),profile(b,1));
  }
  for(const [a,b] of cuts){
    curbBand(profile(a-flare,1),profile(a,0));
    curbBand(profile(b,0),profile(b+flare,1));
    curbBand(profile(a,0),profile(b,0),concrete);
  }
  const wornSteel=solid('#bcbab2',.35);
  for(const off of [0,-3.68]){
    const a=[end,track(end)+off],b=[join,track(join)+off],w=wall(xy(a),xy(b));
    for(const d of [-.7175,.7175]){
      const inner=d-Math.sign(d)*.034;
      w.box(m.iron,0,w.length,-.082,-.062,inner-.028,inner+.028);
      w.box(wornSteel,0,w.length,-.082,-.055,d-.031,d+.031);
    }
    beam(batch,m.iron,w.point(0,5.78,0),w.point(w.length,5.78,0),.019);
  }
  const transitBlue=solid('#647f90',.47);
  const rails=platformRails.map(([a,b])=>railPosts(a,b).map(xy));
  const platformDeck=railPaving(concrete,rails);
  for(const posts of rails)platformRail(wall(posts[0],posts.at(-1)),posts,transitBlue,m.iron);
  for(const ring of [platformEast,platformWest]){
    fill(platformDeck,ring,.13);
    // Give the raised island an exposed nosing against the recessed rail bed.
    for(let i=0;i<ring.length;i++){
      const f=wall(xy(ring[i]),xy(ring[(i+1)%ring.length]));
      f.box(m.edge,0,f.length,-.075,.127,-.03,.03);
    }
  }
  const trackSlab=greenwichTrackConcrete(solid);
  const trackEdge=u=>track(u)+2.12;
  const farEdge=u=>track(u)-5.82;
  for(let u=-885.12;u< -862.54;u+=3.18){
    const end=Math.min(u+3.18,-862.54);
    fill(trackSlab,quad(u+.009,end-.009,farEdge,trackEdge),-.076);
  }
  const crossingPaint=solid('#d2af5c');
  for(const off of [0,-3.68]){
    const u=-880.9,v=track(u)+off;
    stripe(crossingPaint,[u,v-.60],[u,v+.60],.20,-.064);
  }
  // Rise from rail-bed grade after the crosswalk and meet the skewed ends
  // of the islands exactly. Keep the existing approach widths and bounds.
  for(const [toe,platform] of [[crossing[1],platformEast],[crossing[3],platformWest]]){
    const [a,,,b]=platform;
    const at=v=>[a[0]+(b[0]-a[0])*(v-a[1])/(b[1]-a[1]),v];
    const [u,v]=toe;
    // The outer edge of the east ramp starts on asphalt 8 mm below the
    // rail bed. Sample both edges and the centre of the 1.73 m approach.
    const section=offset=>{
      const [x,z]=xy([u-1.06,v+offset]),[px,pz]=xy(at(v+offset));
      return [[x,ground.heightAt(x,z),z],[px,.13,pz]];
    };
    const [low,high]=section(0);
    for(const offset of [-.865,.865]){
      const [start,stop]=section(offset);
      ground.quad(finish.walk,low,start,stop,high);
      batch.triangle(m.edge,start,stop,[stop[0],start[1],stop[2]]);
    }
  }
  for(let i=1;i<crossing.length;i++) {
    const [a,b]=[crossing[i-1],crossing[i]];
    if(Math.abs(b[1]-a[1])<5)continue;
    const w=wall(xy(a),xy(b));
    // The first stripes sit on the asphalt at the toe, clear of the
    // sloped paving. Keep the paint over the embedded rails further on.
    for(let j=0;j<w.length;j+=1.30){
      const s=Math.min(j+.49,w.length);
      const [x,,z]=w.point(j,0,0),[u,v]=pierCoordinates(x,z);
      if(i===1 && v>curb(u))continue;
      if(i===crossing.length-1 && v<west(u)+7)continue;
      if(i===1 && v>track(u)+4.3+.49){
        const mark=(d,side)=>w.point(d,street+.003,side);
        batch.quad(m.edge,mark(j,-1.03),mark(s,-1.03),mark(s,1.03),mark(j,1.03));
      }else w.box(m.edge,j,s,-.074,-.058,-1.03,1.03);
    }
  }
  const windbreak=new THREE.MeshBasicMaterial({
    color:'#b2dad9',transparent:true,opacity:.22,side:THREE.DoubleSide,depthWrite:false});
  const platformEnamel=solid('#4c5a60',.59);
  platformFeet(batch,parent,platformLamps.map(xy),platformEnamel);
  for(const [u,v] of platformLamps){
    streetLamp(batch,wall,{iron:platformEnamel,lamp:m.globe},u,v,7.05,true);
  }
  const roofSkin=solid('#c6cfc6',.55);
  roofSkin.emissive.set('#82918a');roofSkin.emissiveIntensity=.32;
  const shelterMats={iron:m.iron,rail:transitBlue,screen:windbreak,roof:roofSkin,red:solid('#ab3547')};
  const routeMap=greenwichRoutePanel();
  for(const [u,v] of shelters){
    const w=wall(xy([u,v]),xy([u+1,v]));
    muniShelter(batch,w,parent,shelterMats,'GREENWICH',true);
    greenwichShelterEnd(batch,w,wall,parent,shelterMats,routeMap);
  }
  promenadeLanterns(batch,parent,lanterns.map(xy),m.iron,m.globe);
  // The Coit Tower photograph shows a continuous panel wall and parapet
  // to Pier 19. The freight opening is stationed from the Pier 23 end.
  buildFreightBulkhead(batch,wall,solid,parent,buildings,project,{center:arch,face:face(arch),faceAt:face,
    number:23,halfWidth,wingSetback,rollerDoor:true,gateDepth});
  const shed=[[-780,72.75],[-828.13,72.92],[-830.07,266.01],[-864.99,266.19],[-861.39,67.78],[-861.28,58.35],
    [-858.05,47.22],[-865.45,47.09],[-865.55,23.67],[-868.59,23.68],[-868.8,23.50],[-780,23.15]];
  buildPier23Shed(batch,wall,shed,solid,link);
  buildCafe(batch,ground,wall,solid,parent,m,buildings,project);
  beerGarden(batch,ground,wall,solid,m);
  // The artwork carries across the freight frontage. Its bearings use the
  // mapped promenade and the near edge photographed beside the café bench.
  const ribbon=[[-780,7.90],[-843.87,9.37],[-868.95,10.39],[-893.34,9.98],[-908,9.89]];
  addPromenadeRibbon(parent,ground,ribbon.map(xy),.067);
  const innerEdge=u=>10.39+(u+868.95)*.01681+.762;
  const aggregate=new THREE.TextureLoader().load(new URL('./textures/herb-caen-asphalt.webp',import.meta.url).href);
  aggregate.colorSpace=THREE.SRGBColorSpace;
  aggregate.wrapS=aggregate.wrapT=THREE.RepeatWrapping;
  aggregate.repeat.setScalar(1/1.65);
  aggregate.anisotropy=8;
  const apron=solid('#f8f9f8',.94);
  apron.map=aggregate;
  apron.userData.groundTiling=true;
  fill(apron,quad(-893.34,-868.95,innerEdge,cafeFace),.061);
  const cafeJoint=solid('#44453d');
  function expansionJoint(a,b,width){
    const edge=wall(xy(a),xy(b)),p=(s,d)=>edge.point(s,.064,d);
    batch.quad(cafeJoint,p(0,-width/2),p(edge.length,-width/2),p(edge.length,width/2),p(0,width/2));
  }
  expansionJoint([-893.34,innerEdge(-893.34)],[-868.95,innerEdge(-868.95)],.015);
  for(let u=-892.55;u<-869;u+=1.524){
    expansionJoint([u,innerEdge(u)],[u-.048,cafeFace(u)],.009);
  }
}
