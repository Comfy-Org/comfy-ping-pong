import { buildPierPavilion, streetLamp } from './PierBulkhead.js';
// Central Embarcadero Piers. Plan coordinates in metres from the Pier 1 doorway.
// © OpenStreetMap contributors: bulkhead 25489470, wharf 281428977, Herb Caen
// Way 659132373, building passages 1178140754 and 563105549. Heights, fenestration
// and street furniture estimated from Michael Rivera's street elevation (2012).
import { makeCar } from './Cars.js';
import { pierPoint as xy, pierCoordinates, archedBay } from './PierOne.js';
import { allowFootprint } from './WalkableFootprint.js';
import { facadeLettering } from './FacadeLettering.js';
import { turned } from './WaterfrontFixtures.js';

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

export function buildPierThree(batch,ground,wall,solid,parent,glass,concrete,asphalt){
  const m={stucco:solid('#cecfd1'),trim:solid('#e1e0dc'),reveal:solid('#a3a4a3'),roof:solid('#79786e'),
    iron:solid('#455052',.49),sash:solid('#32393a'),smoke:solid('#232c30',.36),drive:solid('#595a58'),lamp:solid('#e4dfce'),glass:glass.clone()};
  m.glass.color.set('#46515a');
  const floor=(material,ring,y)=>ground.floor(material,ring.map(xy),y);
  floor(concrete,[[-67,-55],[-161,-53.6],[-161,16.7],[-128.24,19.32],[-74.51,15.48],[-67,15.40]],-.14);
  floor(concrete,[[-70,-11.7],[-160,-10.8],[-160,16.7],[-128.24,19.32],[-74.51,15.48],[-70,15.4]],.049);
  floor(concrete,wharf,.052);
  for(let i=0;i<wharf.length;i++){
    if(i===11)continue;
    const w=wall(xy(wharf[i]),xy(wharf[(i+1)%wharf.length]));
    w.box(m.reveal,0,w.length,-.55,.052,-.06,.06);
  }
  for(const [v,end] of [[-17.8,-17.0],[-40.7,-37.5]])ground.strip(asphalt,[xy([-68,v]),xy([-161,end])],10.7,-.080);
  // The southbound lanes widen at the palm median.
  ground.strip(asphalt,[xy([-68,-42.1]),xy([-161,-39.25])],11.8,-.075);
  for(const [near,far] of [[-35.9,-32.5],[-23.1,-22.0]]){
    const median=[[-68,near],[-161,near+2.0],[-161,far+2.0],[-68,far]];
    floor(concrete,median,.065);
    for(const j of [0,2]){
      const curb=wall(xy(median[j]),xy(median[j+1]));
      curb.box(m.reveal,0,curb.length,-.085,.068,-.035,.035);
    }
  }
  for(let u=-157;u < -71;u+=8.4){
    const v=-17.8+(u+68)*(-.8/93);
    batch.strip(m.trim,[xy([u,v]),xy([u+2.8,v-.025])],.10,-.070);
  }
  for(const v of [-27.3,-30.0]){
    const path=[[ -68,v-.4],[-161,v+.45]];
    ground.strip(m.reveal,path.map(xy),2.9,-.04);
    for(const shift of [-.72,.72])batch.strip(m.iron,path.map(([u,d])=>xy([u,d+shift])),.065,-.028);
  }
  // Keep the parking surface visible through the vehicle arch. The waterfront
  // promenade and the pedestrian passage have independent walking boundaries.
  floor(asphalt,[[-114.42,51.64],[-85.03,51.57],[-84.31,208.62],[-114.8,212.2]],.059);
  for(let v=60;v<210;v+=2.65){
    for(const u of [-113,-91])batch.strip(m.trim,[xy([u,v]),xy([u+4.6,v])],.075,.065);
  }
  const center=-102.19,front=wall(xy([center,.06]),xy([center+1,.06]));
  buildPierPavilion(batch,front,parent,m,3);
  // Paired clerestories sit above tall, recessed lower windows in the wings.
  const pass=-128.26;
  function wing(a,b,v){
    const w=wall(xy([a,v]),xy([a+1,v]));
    const len=b-a;
    w.box(m.stucco,0,len,.05,10.95,-9.30,0);
    w.box(m.reveal,0,len,10.27,10.42,-.1,.13);
    w.box(m.trim,0,len,10.43,10.68,-.1,.22);
    w.box(m.roof,0,len,10.88,11.05,-9.35,.31);
    const n=Math.max(1,Math.round(len/5.0)),width=len/n;
    for(let j=0;j<n;j++){
      const x=(j+.5)*width;
      if(j%2===0){
        w.box(m.trim,x-width/2,x-width/2+.42,.05,9.9,-.04,.11);
        for(let y=.85;y<9.9;y+=.71)w.panel(m.reveal,x-width/2,x-width/2+.42,y,y+.026,.12);
      }
      for(const dx of [-.78,.78]){
        w.box(m.reveal,x+dx-.46,x+dx+.46,7.03,8.8,-.04,.05);
        w.panel(m.smoke,x+dx-.4,x+dx+.4,7.10,8.75,.058);
      }
      w.box(m.trim,x-1.02,x+1.02,.46,4.45,-.06,.11);
      w.panel(m.smoke,x-.83,x+.83,.55,4.31,.12);
      w.panel(m.sash,x-.022,x+.022,.55,4.31,.14);
      w.panel(m.sash,x-.83,x+.83,3.52,3.58,.14);
    }
  }
  wing(-151.24,pass-1.4,1.25);wing(pass+1.4,center-12.1,1.10);wing(center+13.1,-73,.93);
  const pedestrian=wall(xy([pass,1.16]),xy([pass+1,1.16]));
  archedBay(batch,pedestrian,m,0,1.4,.5,3.12,11.05,9.7,.16);
  for(const x of [-1.4,1.4])pedestrian.box(m.reveal,x-.035,x+.035,.04,3.13,-9.7,0);
  // Warehouse walls alongside the covered drive follow the mapped building ring.
  const halves=[
    [[-125.64,10.74],[-124.62,13.05],[-118.58,28.09],[-118.57,47.47],[-105.5,47.47],[-106.36,12.79],[-107.11,2.16]],
    [[-97.27,2.16],[-97.54,12.79],[-96.52,47.46],[-81.65,47.54],[-81.64,21.56],[-76.15,14.39],[-73,14.30],[-73,9.9]]
  ];
  for(const ring of halves){
    batch.floor(m.roof,ring.map(xy),8.1);
    for(let j=1;j<ring.length;j++){
      const w=wall(xy(ring[j-1]),xy(ring[j]));
      const internal=Math.abs(ring[j][0]-center)<7 && Math.abs(ring[j-1][0]-center)<7;
      w.box(internal?m.drive:m.stucco,0,w.length,.05,8.1,-.08,0);
      if(internal){
        w.box(m.sash,0,w.length,.06,.52,-.11,.05);
        continue;
      }
      for(let u=1.15;u<w.length-1.05;u+=3.05){
        w.panel(m.glass,u-.70,u+.70,2.0,5.32,.018);
        w.panel(m.glass,u-.70,u+.70,2.0,5.32,-.095);
      }
    }
  }
  floor(asphalt,[[-107.11,.06],[-97.27,.06],[-96.52,47.46],[-105.5,47.47]],.062);
  batch.floor(m.reveal,[[-107.11,2.16],[-97.27,2.16],[-96.52,47.46],[-105.5,47.47]].map(xy),6.05);
  for(let v=7;v<47;v+=7.6){
    const w=wall(xy([center+v*.024,v]),xy([center+1+v*.024,v]));
    w.box(m.sash,-4.7,4.7,5.64,6.05,-.11,.11);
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
