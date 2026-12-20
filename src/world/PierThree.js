import * as THREE from 'three';
import { buildPierThreeShed } from './PierThreeShed.js';
import { RoomReflectionProbe } from './RoomReflectionProbe.js';
import { buildPierPavilion, corniceMoulding, streetLamp } from './PierBulkhead.js';
// Central Embarcadero Piers. Plan coordinates in metres from the Pier 1 doorway.
// © OpenStreetMap contributors: bulkhead 25489470, wharf 281428977, Herb Caen
// Way 659132373, building passages 1178140754 and 563105549. Heights, fenestration
// and street furniture estimated from Michael Rivera's street elevation (2012).
import { palmMedianPaving } from './WaterfrontPalms.js';
import { makeCar } from './Cars.js';
import { pierPoint as xy, pierCoordinates, archedBay } from './PierOne.js';
import { allowFootprint } from './WalkableFootprint.js';
import { facadeLettering } from './FacadeLettering.js';
import { beam, turned } from './WaterfrontFixtures.js';

const streetWalk=[[-67,-5.8],[-157.8,-5.05],[-157.8,2],[-151.24,1.46],[-114.23,1.04],
  [-114.29,.21],[-89.09,-.01],[-89.06,1.01],[-67,.87]];
const northPassage=[[-129.62,-3.2],[-126.94,-3.2],[-126.88,10.8],[-125.55,13.0],
  [-124.62,13.05],[-118.58,28.09],[-118.57,47.47],[-121.6,49],[-123.81,31.35],
  [-128.24,19.32],[-130,16.25],[-157.75,16.7],[-157.75,-3.5],[-151.24,-3.5],
  [-151.16,11.02],[-129.62,10.81]];
const southApron=[[-66.7,14.25],[-76.15,14.39],[-81.64,21.56],[-81.65,47.54],
  [-82.1,49.1],[-79.41,49.1],[-79.28,22.58],[-74.51,15.48],[-68.60,15.38],[-66.5,15.65]];
const wharf=[[-121.34,224.47],[-121.96,224.56],[-121.83,226.11],[-121.24,227.43],[-120.08,228.34],
  [-118.83,228.76],[-82.48,228.62],[-81.24,227.92],[-80.37,226.96],[-80.13,225.58],[-79.28,22.58],
  [-74.51,15.48],[-128.24,19.32],[-123.81,31.35],[-122.32,44.49],[-121.69,135.72],[-121.69,147.49]];
const zone={id:'pier-three',name:'Pier 3 · The Embarcadero'};
export const pierThreePalms=[[-68.72,-24.01],[-91.97,-35.72],[-92.60,-22.64],[-121.89,-34.07],[-121.77,-22.38]].map(xy);
export function pierThreeZone(x,z){
  const [u,v]=pierCoordinates(x,z);
  return u< -70 && u>=-158 && v>=-6 && v<=50 ? zone:null;
}
export function allowPierThree(extend){
  for(const ring of [streetWalk,northPassage])allowFootprint(ring.map(xy),extend,.14);
  // Fine slices retain an unbroken walking strip along the metre-wide quay edge.
  allowFootprint(southApron.map(xy),extend,.12,.16);
}

function pierThreeFinishes(front,m){
  const finish=new THREE.TextureLoader().load(new URL('./textures/pier-three-street-plaster.webp',import.meta.url).href);
  finish.colorSpace=THREE.SRGBColorSpace;
  finish.anisotropy=8;
  finish.repeat.set(1/82,1/17.2);
  finish.offset.x=(51-front.tx*front.origin[0]-front.tz*front.origin[1])/82;
  m.stucco.map=finish;m.stucco.emissiveMap=finish;
  m.stucco.userData={wallTiling:true,wallBasis:[front.tx,front.tz]};
  m.stucco.color.set('#c2c8d2');m.stucco.emissive.set('#677489');m.stucco.emissiveIntensity=.28;
  m.trim.color.set('#dfe4e6');m.reveal.color.set('#8e9296');
  const street=new RoomReflectionProbe(new URL('./textures/pier-35-street-probe.webp',import.meta.url).href,{
    origin:front.origin,axis:[front.tx,front.tz],min:[-70,-.2,-42],max:[70,28,42],capture:[0,3,0],
  });
  // The shaded upper fanlight picks up much less sky than the wings.
  m.fanGlass=street.apply(m.smoke.clone(),{strength:.18,normalWeight:.14,blur:.48});
  m.smoke=street.apply(m.smoke,{strength:.28,normalWeight:.22,blur:.55});
}

// Michael Rivera's street elevation shows a pair of glazed leaves beside
// each side of the pavilion. Keep both closed. The walk through the block
// is the separate segmental arch to the north.
function pairedDoors(w,m,x,half,head){
  for(const side of [-1,1]){
    const mid=x+side*half/2,span=half/2-.105;
    w.box(m.sash,mid-half/2+.008,mid+half/2-.008,.055,head,-.235,-.151);
    w.panel(m.smoke,mid-span,mid+span,1.02,head-.10,-.143);
    w.box(m.iron,mid-span,mid+span,.18,.92,-.152,-.126);
    w.panel(m.sash,mid-span+.04,mid+span-.04,.22,.88,-.123);
    const pull=x+side*.071;
    w.box(m.metal,pull-.014,pull+.014,.89,1.21,-.15,-.075);
  }
}

// Thin painted muntins sit in front of the recessed glass. The transom
// above the southern door is propped out in the street photograph.
function sashGrid(w,m,a,b,lo,hi,cols,rows,tilt=0){
  const at=(u,y,d=0)=>w.point(u,y,-.216+tilt*(hi-y)/(hi-lo)+d);
  const pane=(mat,l,r,y,z,d)=>w.batch.quad(mat,at(l,y,d),at(r,y,d),at(r,z,d),at(l,z,d));
  pane(m.smoke,a,b,lo,hi,0);
  for(let j=1;j<cols;j++){
    const u=a+(b-a)*j/cols;
    pane(m.sash,u-.016,u+.016,lo,hi,.026);
  }
  for(let j=1;j<rows;j++){
    const y=lo+(hi-lo)*j/rows;
    pane(m.sash,a,b,y-.016,y+.016,.028);
  }
  if(tilt){
    for(const u of [a,b]){
      beam(w.batch,m.metal,at(u,lo),at(u,hi),.045);
      beam(w.batch,m.iron,at(u,lo),at(u,lo,-tilt),.027);
    }
    beam(w.batch,m.metal,at(a,lo),at(b,lo),.064);
  }
}

function wingWindow(w,m,x,half,lo,hi,upper,door=false,tilt=0){
  const left=x-half,right=x+half,a=left+.068,b=right-.068;
  w.box(m.sash,left,right,lo,hi,-.29,-.225);
  const rail=(y,h)=>w.box(m.sash,a,b,y-h,y+h,-.224,-.139);
  for(const u of [left,right-.068])w.box(m.sash,u,u+.068,lo,hi,-.225,-.158);
  if(upper){
    const split=(lo+hi)/2;
    sashGrid(w,m,a,b,lo+.066,split-.04,3,2);
    sashGrid(w,m,a,b,split+.04,hi-.066,3,2);
    rail(split,.04);
  }else{
    const head=2.27,transom=3.81;
    if(door){
      pairedDoors(w,m,x,half,head);
      rail(head,.063);
      sashGrid(w,m,a,b,head+.063,transom-.07,5,3);
    }else{
      sashGrid(w,m,a,b,lo+.07,transom-.07,5,5);
    }
    rail(transom,.07);
    sashGrid(w,m,a,b,transom+.07,hi-.07,5,2,tilt);
    w.box(m.trim,left-.10,right+.10,hi,hi+.115,-.06,.092);
    for(const u of [left-.088,right])w.box(m.trim,u,u+.088,lo,hi,-.22,.058);
    if(!door)w.box(m.trim,left-.11,right+.11,lo-.11,lo,-.28,.125);
  }
}

// Run the same flat-roof parapet and projecting courses over the pedestrian
// arch. The three wing stretches sit at slightly different mapped setbacks.
function wingCornice(w,m,a,b){
  w.box(m.reveal,a,b,6.83,6.89,-.02,.064);
  w.box(m.trim,a,b,6.89,7.02,-.04,.13);
  w.box(m.trim,a,b,9.10,9.21,-.045,.105);
  corniceMoulding(w.batch,w,[[a,10.12],[b,10.12]],
    [[0,-.05],[0,.16],[.095,.20],[.16,.39],[.36,.39],[.395,.48],
      [.49,.48],[.52,.24],[.69,.10],[.92,.10],[.92,-.05]],
    [m.reveal,m.trim,m.reveal,m.trim,m.trim,m.trim,m.trim,m.trim,m.stucco,m.roof,m.roof]);
  w.box(m.roof,a,b,11.04,11.12,-9.35,.145);
}

function streetWing(w,m,doorBay){
  const n=Math.max(1,Math.round(w.length/5)),pitch=w.length/n,head=5.17;
  // Leave the wall in the reveals instead of placing glass on the plaster.
  const wall=(l,r,lo,hi)=>w.box(m.stucco,l,r,lo,hi,-.28,0);
  for(let j=0;j<n;j++){
    const x=(j+.5)*pitch,a=j*pitch,b=(j+1)*pitch;
    const door=j===doorBay,half=1.04,lo=door ? .05 : 1.02;
    wall(a,x-half,.05,head);
    wall(x+half,b,.05,head);
    if(!door)wall(x-half,x+half,.05,lo);
    wingWindow(w,m,x,half,lo,head,false,door,door&&j===0 ? .51 : 0);
    wall(a,x-1.45,7.02,9.10);
    wall(x-.39,x+.39,7.02,9.10);
    wall(x+1.45,b,7.02,9.10);
    for(const dx of [-.92,.92])wingWindow(w,m,x+dx,.53,7.02,9.10,true);
  }
  wall(0,w.length,head,7.02);
  wall(0,w.length,9.10,11.04);
  w.box(m.stucco,0,w.length,.05,10.99,-9.30,-.30);
  // The wider paired bays are separated by channelled plaster piers.
  const width=Math.min(1.65,pitch-3.12);
  for(let j=0;j<=n;j++){
    if(j>0&&j<n&&j%2!==(doorBay===0?1:0))continue;
    const a=Math.max(0,j*pitch-width/2),b=Math.min(w.length,j*pitch+width/2);
    w.box(m.stucco,a,b,.05,1.31,0,.068);
    w.box(m.trim,a,b,1.31,1.40,0,.12);
    w.box(m.reveal,a,b,1.40,9.12,0,.045);
    for(let k=0;k<12;k++){
      const y=1.40+k*.642;
      w.box(m.trim,a,b,y,y+.609,.045,.162);
    }
  }
  wingCornice(w,m,0,w.length);
}

// The cycleway bends around the driveway (OSM 913953321, 1092462969).
// Curb offsets, painted buffer and island widths fit the aerial. Keep the
// whole pedestrian route level while the apron falls to the road.
function pierThreeRoad(batch,ground,wall,m,concrete,asphalt){
  const fill=(mat,ring,y)=>ground.floor(mat,ring.map(xy),y);
  const stripe=(a,b,width=.11)=>batch.strip(m.trim,[xy(a),xy(b)],width,-.055);
  const curb=[[-151,-5.88],[-127.33,-6.04],[-121,-6.91],[-115.34,-9.16],
    [-108.4,-9.22],[-96,-9.3],[-90.73,-9.37],[-85.8,-7.13],[-80.02,-6.36],[-72,-6.43],[-70,-8]];
  fill(concrete,[...curb,[-70,15.4],[-74.51,15.48],[-128.24,19.32],[-160,16.7],
    [-160,-10.8],[-151,-10.8]],.049);
  const driveway=curb[4];
  for(let j=1;j<curb.length;j++){
    const a=curb[j-1],b=curb[j];
    if(a===driveway){
      const lip=[a,b].map(([u,v])=>[u,v-1.2]);
      fill(concrete,[a,b,lip[1],lip[0]],(x,z)=>{
        const [u,v]=pierCoordinates(x,z);
        return .049+.10*(v-a[1]-(u-a[0])*(b[1]-a[1])/(b[0]-a[0]));
      });
    }else{
      const w=wall(xy(a),xy(b));
      w.box(m.reveal,0,w.length,-.09,.047,-.03,.095);
      w.box(m.trim,0,w.length,.042,.052,-.09,.095);
    }
  }
  // Set the track bed between the two raised palm islands. Their end
  // sections meet the existing rail heads at Pier 5.
  // Continue underneath the adjoining slabs to seal the two angled joins.
  const north=-161.18,south=-67.89;
  const band=(lo,hi,a,b)=>[[north,lo],[south,a],[south,b],[north,hi]];
  fill(asphalt,band(-45.1,-22,-48,-22.7),-.075);
  fill(asphalt,band(-22.1,-5.78,-23.2,-5.9),-.078);
  const paving=palmMedianPaving(concrete,pierThreePalms,{left:north,right:-67,near:-38,far:-19});
  fill(paving,band(-32.2,-23.8,-33,-25.15),-.04);
  for(const ring of [band(-35.5,-31.95,-37.2,-32.72),band(-24.28,-21.05,-25.45,-22.33)]){
    fill(paving,ring,.065);
    for(let j=0;j<4;j++){
      const w=wall(xy(ring[j]),xy(ring[(j+1)%4]));
      w.panel(m.reveal,0,w.length,-.09,.065);
    }
  }
  for(const [a,b] of [[-26.3,-27.7],[-30,-30.4]]){
    for(const shift of [-.72,.72]){
      const path=[[north,a+shift],[south,b+shift]].map(xy);
      batch.strip(m.sash,path,.145,-.032);
      batch.strip(m.iron,path,.068,-.024);
    }
  }
  const bike=[[-151,-8.10],[-127.33,-8.32],[-115.34,-10.22],[-108.4,-10.32],
    [-96,-10.47],[-90.73,-10.54],[-80.02,-8.50],[-70,-8.61]];
  const green=asphalt.clone();green.color.set('#a8ccb7');
  for(let i=1;i<bike.length;i++){
    const [a,v]=bike[i-1],[b,z]=bike[i];
    fill(green,[[a,v+.93],[b,z+.93],[b,z-.93],[a,v-.93]],-.066);
    if(a===driveway[0])continue;
    stripe([a,v-.98],[b,z-.98]);
    stripe([a,-13.55],[b,-13.55]);
    for(let u=a+.65;u<b-1.52;u+=3.85){
      stripe([u,-13.55],[u+1.46,v+(z-v)*(u+1.46-a)/(b-a)-.98]);
    }
  }
  for(let u=-157;u < -71;u+=8.4){
    const v=-17.8-(u+68)*.8/93;
    stripe([u,v],[u+2.8,v-.025]);
  }
}

export function buildPierThree(batch,ground,wall,solid,parent,glass,concrete,asphalt){
  const m={stucco:solid('#cecfd1'),trim:solid('#e1e0dc'),reveal:solid('#a3a4a3'),roof:solid('#79786e'),
    metal:solid('#999589',.42),iron:solid('#455052',.49),sash:solid('#323532'),smoke:solid('#151c21',.36),drive:solid('#373937'),lamp:solid('#e4dfce'),glass:glass.clone()};
  m.glass.color.set('#46515a');
  const floor=(material,ring,y)=>ground.floor(material,ring.map(xy),y);
  floor(concrete,[[-67,-55],[-161,-53.6],[-161,16.7],[-128.24,19.32],[-74.51,15.48],[-67,15.40]],-.14);
  pierThreeRoad(batch,ground,wall,m,concrete,asphalt);
  floor(concrete,wharf,.052);
  for(let i=0;i<wharf.length;i++){
    if(i===11)continue;
    const w=wall(xy(wharf[i]),xy(wharf[(i+1)%wharf.length]));
    w.box(m.reveal,0,w.length,-.55,.052,-.06,.06);
  }
  // Keep the parking surface visible through the vehicle arch. The waterfront
  // promenade and the pedestrian passage have independent walking boundaries.
  floor(asphalt,[[-114.42,51.64],[-85.03,51.57],[-84.31,208.62],[-114.8,212.2]],.059);
  for(let v=60;v<210;v+=2.65){
    for(const u of [-113,-91])batch.strip(m.trim,[xy([u,v]),xy([u+4.6,v])],.075,.065);
  }
  const center=-102.19,front=wall(xy([center,.06]),xy([center+1,.06]));
  pierThreeFinishes(front,m);
  buildPierPavilion(batch,front,parent,m,3);
  // Paired clerestories sit above tall, recessed lower windows in the wings.
  const pass=-128.26;
  for(const [a,b,v,door] of [[-151.24,pass-1.4,1.25,-1],[pass+1.4,center-12.1,1.10,2],[center+13.1,-73,.93,0]]){
    streetWing(wall(xy([a,v]),xy([b,v])),m,door);
  }
  const pedestrian=wall(xy([pass,1.16]),xy([pass+1,1.16]));
  archedBay(batch,pedestrian,m,0,1.4,.5,3.12,11.04,9.7,.16);
  wingCornice(pedestrian,m,-1.4,1.4);
  for(const x of [-1.4,1.4])pedestrian.box(m.reveal,x-.035,x+.035,.04,3.13,-9.7,0);
  buildPierThreeShed(batch,wall,solid,front,m);
  floor(asphalt,[[-107.11,.06],[-97.27,.06],[-96.52,47.46],[-105.5,47.47]],.062);
  batch.floor(m.drive,[[-107.11,2.16],[-97.27,2.16],[-96.52,47.46],[-105.5,47.47]].map(xy),6.05);
  // Frame the dark vehicle opening without closing the daylight sightline
  // to the lot. Post sections and the spacing behind the first bay are estimates.
  for(let v=2.63;v<47;v+=7.6){
    const w=wall(xy([center+v*.024,v]),xy([center+1+v*.024,v]));
    w.box(m.sash,-4.82,4.82,5.51,6.05,-.16,.16);
    for(const side of [-1,1]){
      const x=side*4.58;
      w.box(m.sash,x-.135,x+.135,.062,5.51,-.15,.15);
      w.box(m.iron,x-.175,x+.175,.062,.65,-.19,.19);
      beam(batch,m.sash,w.point(x,4.30,0),w.point(x-side*1.16,5.57,0),.16);
    }
  }
  const cone=solid('#c75e29'),stripe=solid('#ddd9c8');
  for(const x of [-3.9,4.1]){
    const [cx,cz]=xy([center+x,.18]);
    front.box(m.sash,x-.19,x+.19,.064,.095,-.34,.02);
    turned(batch,cone,cx,cz,[[.09,.14],[.49,.056],[.68,.028]],12);
    turned(batch,stripe,cx,cz,[[.34,.091],[.45,.068]],12);
  }
  // A waiting sedan leaves a view through to the parked cars on the public-facing lot.
  const alignment=Math.atan2(front.tz,front.tx);
  for(const [u,v,angle,color] of [[center+2.22,6.8,0,'#667277'],[-110.8,75.5,Math.PI/2,'#a7aba9'],
    [-89.4,92.5,-Math.PI/2,'#3f5064']]){
    const {obj}=makeCar(0,{kind:'sedan',color,parked:true});
    const [x,z]=xy([u,v]);
    obj.position.set(x,.065,z);
    obj.rotation.y=angle-alignment;
    parent.add(obj);
  }
  // Freestanding parking board visible inside the arch, clear of the sidewalk.
  front.box(m.iron,2.65,3.55,.11,1.44,-1.35,-1.26);
  front.panel(m.trim,2.72,3.48,.33,1.36,-1.25);
  facadeLettering(parent,front,'PARK',3.10,1.09,-1.24,.70,.25,'#32434d','Arial');
  streetLamp(batch,wall,m,-114.7,-9.15,8.35);
  streetLamp(batch,wall,m,-109.2,-36.5,10.55);
}
