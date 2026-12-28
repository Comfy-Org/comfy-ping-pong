import * as THREE from 'three';
import { GroundSunMask } from './GroundSunMask.js';
import { bulkheadFinish } from './PierOneBulkhead.js';
import { southPassage } from './PierHalf.js';
import { laMarFront } from './LaMar.js';
import { buildPierThreeShed } from './PierThreeShed.js';
import { RoomReflectionProbe } from './RoomReflectionProbe.js';
import { buildPierPavilion, corniceMoulding, streetLamp } from './PierBulkhead.js';
// Central Embarcadero Piers. Plan coordinates in metres from the Pier 1 doorway.
// © OpenStreetMap contributors: bulkhead 25489470, wharf 281428977, Herb Caen
// Way 659132373, building passages 1178140754 and 563105549. Heights, fenestration
// and street furniture estimated from Michael Rivera's street elevation (2012).
import { promenadeAsphalt, promenadePaving } from './PromenadePaving.js';
import { palmMedianPaving } from './WaterfrontPalms.js';
import { makeCar } from '../vehicles/Cars.js';
import { pierPoint as xy, pierCoordinates } from './PierOne.js';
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
  const membrane=new THREE.TextureLoader().load(new URL('./textures/observatory-roof-membrane.webp',import.meta.url).href);
  membrane.wrapS=membrane.wrapT=THREE.RepeatWrapping;
  membrane.colorSpace=THREE.SRGBColorSpace;
  membrane.repeat.setScalar(.14);
  m.roof.map=membrane;m.roof.userData.groundTiling=true;
  m.roof.color.set('#ccd0d2');
  m.plaster=m.stucco.clone();
  bulkheadFinish(front,{stucco:m.plaster});
  m.plaster.map.repeat.set(1/11.5,1/11.2);
  m.trim.color.set('#dfe4e6');m.reveal.color.set('#8e9296');
  const street=new RoomReflectionProbe(new URL('./textures/pier-35-street-probe.webp',import.meta.url).href,{
    origin:front.origin,axis:[front.tx,front.tz],min:[-70,-.2,-42],max:[70,28,42],capture:[0,3,0],
  });
  // The shaded upper fanlight picks up much less sky than the wings.
  m.fanGlass=street.apply(m.smoke.clone(),{strength:.26,normalWeight:.22,blur:.48});
  m.fanLight=street.apply(m.smoke.clone(),{strength:.43,normalWeight:.36,blur:.43});
  m.fanLight.emissive.set('#535b60');
  m.smoke=street.apply(m.smoke,{strength:.28,normalWeight:.22,blur:.55});
}

// Michael Rivera's street elevation shows a pair of glazed leaves beside
// each side of the pavilion. Keep both closed. The walk through the block
// is the separate passage to the north.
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
// bridge. The three wing stretches sit at slightly different mapped setbacks.
function wingCornice(w,m,a,b,bridge=false){
  if(!bridge){
    w.box(m.reveal,a,b,6.83,6.89,-.02,.064);
    w.box(m.trim,a,b,6.89,7.02,-.04,.13);
  }
  w.box(m.trim,a,b,9.10,9.21,-.045,.105);
  corniceMoulding(w.batch,w,[[a,10.12],[b,10.12]],
    [[0,-.05],[0,.16],[.095,.20],[.16,.39],[.36,.39],[.395,.48],
      [.49,.48],[.52,.24],[.69,.10],[.92,.10],[.92,-.05]],
    [m.reveal,m.trim,m.reveal,m.trim,m.trim,m.trim,m.trim,m.trim,m.stucco,m.roof,m.roof]);
  // Raised perimeter hides the membrane and equipment bases from the
  // promenade. Return a sloping wash from the projecting shelf to the cap.
  corniceMoulding(w.batch,w,[[a,11.04],[b,11.04]],
    [[-.04,-.36],[-.04,.10],[.13,.22],[.24,.22],[.33,.065],[.68,.065],[.68,-.36]],
    [m.stucco,m.reveal,m.trim,m.trim,m.stucco,m.reveal,m.stucco]);
  w.box(m.sash,a,b,11.72,11.81,-.39,.12);
}

function channelledPier(w,m,a,b){
  w.box(m.stucco,a,b,.05,1.31,0,.068);
  w.box(m.trim,a,b,1.31,1.40,0,.12);
  w.box(m.reveal,a,b,1.40,9.12,0,.045);
  for(let k=0;k<12;k++){
    const y=1.40+k*.642;
    w.box(m.trim,a,b,y,y+.609,.045,.162);
  }
}

function streetWing(w,m,doorBay,{start=0,stop=w.length,returnWall=false,count,upper=w}={}){
  const n=count??Math.max(1,Math.round(w.length/5)),pitch=w.length/n,head=5.17;
  // Leave the wall in the reveals instead of placing glass on the plaster.
  const wall=(l,r,lo,hi)=>w.box(m.stucco,l,r,lo,hi,-.28,0);
  for(let j=0;j<n;j++){
    // Retain the window axes away from the widened passage.
    const a=Math.max(start,j*pitch),b=Math.min(stop,(j+1)*pitch);
    const x=THREE.MathUtils.clamp((j+.5)*pitch,a+1.84,b-1.84);
    const door=j===doorBay,half=1.04,lo=door ? .05 : 1.02;
    wall(a,x-half,.05,head);
    wall(x+half,b,.05,head);
    if(!door)wall(x-half,x+half,.05,lo);
    wingWindow(w,m,x,half,lo,head,false,door,door&&!returnWall&&j===0 ? .51 : 0);
  }
  // The street elevation has close groups of four upper lights between
  // the rusticated piers. Recess the entire band behind the head course,
  // including the short two-light bay beside the main arch.
  for(let j=0;j<n;j+=2){
    const a=Math.max(start,j*pitch),b=Math.min(stop,(j+2)*pitch);
    const lights=Math.min(n-j,2)*2,step=Math.min((b-a)/(lights+1.55),2.04);
    let edge=a;
    for(let k=0;k<lights;k++){
      const x=(a+b)/2+(k-(lights-1)/2)*step;
      upper.box(m.stucco,edge,x-.53,7.02,9.10,-.28,0);
      wingWindow(upper,m,x,.53,7.02,9.10,true);
      edge=x+.53;
    }
    upper.box(m.stucco,edge,b,7.02,9.10,-.28,0);
  }
  wall(start,stop,head,7.02);
  wall(start,stop,9.10,11.04);
  // The wider paired bays are separated by channelled plaster piers.
  const width=Math.min(1.65,pitch-3.12);
  for(let j=0;j<=n;j++){
    if(j>0&&j<n&&j%2!==0)continue;
    const besidePassage=(j===n&&stop<w.length)||(j===0&&start>0);
    const half=besidePassage ? .36 : width/2;
    const axis=THREE.MathUtils.clamp(j*pitch,start,stop);
    const a=Math.max(start,axis-half),b=Math.min(stop,axis+half);
    if(upper!==w)w.box(m.stucco,a,b,7.02,9.10,-.14,0);
    channelledPier(w,m,a,b);
  }
  wingCornice(w,m,start,stop);
  if(!returnWall){
    w.box(m.roof,start,stop,10.95,11.06,-9.56,-.28);
    // The north wing has a separate quay elevation. Set the other
    // backing blocks clear of the passage glazing and the window reveals.
    if(stop===w.length)w.box(m.stucco,start+(start>0?.32:0),stop,.05,10.95,-9.30,-.46);
  }
}

// The Pier 3 cornice continues over the south passage and restaurant
// (OSM 25489470, A Space Development's Piers Project street photograph).
// Bay spacing, vault rise and the two curved roof hoods are estimates.
function southWing(batch,wall,m){
  const w=wall(xy([0,.7]),xy([1,.7])),first=-73,last=-29.73;
  const {axis,half}=southPassage;
  const stations=[first,-61.86,-50.95,-42.75,last];
  const skin=m.plaster;
  const lining=passageShade(skin,axis-half-.1,axis+half+.1,.7,13.3);
  lining.userData.wallBasis=[-w.tz,w.tx];
  for(const side of [-1,1]){
    const x=axis+side*(half-.008);
    batch.quad(lining,w.point(x,.05,-1.02),w.point(x,.05,-12.6),
      w.point(x,4.73,-12.6),w.point(x,4.73,-1.02));
  }
  const plane=(a,b,y,h)=>w.box(skin,a,b,y,h,-.32,0);
  const upper=wall(xy([0,.84]),xy([1,.84]));
  const spandrel=(a,b)=>upper.box(skin,a,b,7.02,9.10,-.32,0);
  // Four tall lights between each pair of channelled piers. Set the
  // backing wall behind the glazing and leave the coping proud of the deck.
  w.box(skin,first,last,5.32,10.64,-12.26,-.46);
  w.box(m.roof,first,last,10.64,10.76,-12.32,-.31);
  w.box(skin,first,last,5.32,7.02,-.46,0);
  // The clamped south edge of the street map carries the same cornice shadow.
  w.box(m.stucco,first,last,9.10,11.04,-.46,0);
  for(let i=1;i<stations.length;i++){
    const a=stations[i-1],b=stations[i],pitch=(b-a)*.181;
    let edge=a;
    for(let j=0;j<4;j++){
      const x=(a+b)/2+(j-1.5)*pitch;
      spandrel(edge,x-.53);
      wingWindow(upper,m,x,.53,7.02,9.10,true);
      edge=x+.53;
    }
    spandrel(edge,b);
    // Return the full-height piers to the inset upper window wall.
    if(i<stations.length-1)w.box(skin,b-.76,b+.76,7.02,9.10,-.14,0);
    if(i<stations.length-1)channelledPier(w,m,b-.76,b+.76);
  }
  w.box(skin,first,first+.70,7.02,9.10,-.14,0);
  w.box(skin,last-.36,last,7.02,9.10,-.14,0);
  channelledPier(w,m,first,first+.70);
  wingCornice(w,{...m,stucco:skin},first,last);

  // A shallow segmental opening over the public walk and a matching
  // recessed glazed bay. Splay the street reveal back to the existing
  // passage walls without impinging on the plaque or the walking strip.
  function opening(x,span,sill,pass){
    const spring=4.73,rise=.53;
    const depth=pass ? -1.02 : -.25;
    const inner=pass ? half : span;
    const head=(t,r,d)=>w.point(x+r*t,spring+rise*(1-t*t),d);
    const top=5.32;
    for(let j=0;j<20;j++){
      const l=j/10-1,r=(j+1)/10-1;
      const p=t=>head(t,span,0),q=t=>head(t,inner,depth);
      batch.quad(skin,p(l),p(r),w.point(x+r*span,top,0),w.point(x+l*span,top,0));
      batch.quad(m.reveal,p(l),p(r),q(r),q(l));
      if(pass){
        const end=t=>head(t,half,-12.6);
        batch.quad(lining,q(l),q(r),end(r),end(l));
        for(const d of [-12.6,depth])batch.quad(skin,head(l,half,d),head(r,half,d),
          w.point(x+r*half,5.32,d),w.point(x+l*half,5.32,d));
      }else{
        batch.quad(m.smoke,q(l),q(r),w.point(x+r*span,3.71,depth),w.point(x+l*span,3.71,depth));
      }
    }
    const arc=Array.from({length:21},(_,j)=>[x+(j/10-1)*span,spring+rise*(1-(j/10-1)**2)]);
    corniceMoulding(batch,w,arc,[[0,-.01],[0,.10],[.12,.16],[.22,.06],[.22,-.01]],
      [m.reveal,m.trim,m.trim,skin,skin]);
    for(const side of [-1,1]){
      const a=x+side*span,b=x+side*inner;
      batch.quad(skin,w.point(a,sill,0),w.point(a,spring,0),w.point(b,spring,depth),w.point(b,sill,depth));
      w.box(m.trim,Math.min(a,a+side*.18),Math.max(a,a+side*.18),sill,spring,-.012,.10);
    }
    if(!pass){
      w.panel(m.smoke,x-span,x+span,sill,3.71,depth);
      w.box(m.sash,x-span,x+span,3.64,3.77,depth,-.11);
      for(const t of [-1,-.46,.46,1]){
        const u=x+t*span;
        w.box(m.sash,u-.062,u+.062,sill,spring+rise*(1-t*t),depth,-.12);
      }
      w.box(m.trim,x-span-.18,x+span+.18,sill-.14,sill,-.32,.11);
    }
  }
  const shop=(stations[1]+stations[2])/2;
  plane(first,axis-3.08,.05,5.32);
  plane(axis+3.08,shop-3.24,.05,5.32);
  plane(shop-3.24,shop+3.24,.05,.95);
  plane(shop+3.24,laMarFront[0],.05,5.32);
  plane(laMarFront[1],last,.05,5.32);
  opening(axis,3.08,.05,true);
  opening(shop,3.24,.95,false);

  // Wrap the narrow return over the bay exit. Rear window positions
  // are inferred from the matching passage on the north side.
  const back=wall(xy([last,13.3]),xy([first,13.3]));
  // Carry the upper floor above the terrace as well as the passage.
  // Bay breaks and the height of the back cornice follow the street side.
  const rear=skin.clone();
  rear.userData.wallBasis=[back.tx,back.tz];
  const span=back.length;
  back.box(rear,0,span,5.32,6.52,-.28,.04);
  back.box(rear,0,span,9.10,11.04,-.28,.04);
  for(let i=1;i<stations.length;i++){
    const a=last-stations[i],b=last-stations[i-1];
    for(let j=0;j<4;j++){
      const l=a+(b-a)*j/4,r=a+(b-a)*(j+1)/4;
      const margin=Math.min(.58,(r-l)*.22);
      back.box(rear,l,l+margin,6.52,9.10,-.28,.04);
      back.box(rear,r-margin,r,6.52,9.10,-.28,.04);
      wingWindow(back,m,(l+r)/2,(r-l)/2-margin,6.52,9.10,true);
    }
    if(i>1)back.box(rear,b-.34,b+.34,5.32,10.12,-.16,.19);
  }
  back.box(m.trim,0,span,6.37,6.52,-.22,.15);
  wingCornice(back,{...m,stucco:rear},0,span,true);
  // Return the projecting courses around the short leg of the shed
  // and close the step to the higher roof above the passage.
  const turn=wall(xy([first,13.30]),xy([first,14.30]));
  turn.box(skin,0,turn.length,10.95,11.04,-.33,.015);
  wingCornice(turn,{...m,stucco:skin},0,turn.length,true);
  const corner=wall(xy([first,14.30]),xy([-76.15,14.39]));
  corner.box(skin,0,corner.length,11.36,11.68,-.4,.04);
  corner.box(m.sash,0,corner.length,11.68,11.81,-.4,.09);
  corner.box(m.trim,0,corner.length,9.88,10.14,-.13,.14);
  corner.box(m.reveal,0,corner.length,.05,.43,-.12,.045);
}

// North corner door and paired upper sash from the oblique street view.
// Rear window spacing is estimated from the street wing. The public
// passage follows OSM 1178140754 between the existing walk polygons.
const passLeft=-130.61,passRight=-126.23,passFront=1.16,quay=10.81;

function northWing(wall,m){
  const corner=[-151.24,quay];
  for(const [a,b,door,count] of [[corner,[-151.24,1.25],0,1],[[passLeft,quay],corner,-1,4]]){
    const w=wall(xy(a),xy(b)),stucco=m.plaster.clone();
    stucco.userData.wallBasis=[w.tx,w.tz];
    streetWing(w,{...m,stucco},door,{returnWall:true,count});
  }
}

// Contemporary street views show a glazed bridge above the pedestrian
// route. The span and 5.9 m soffit are photo estimates. The existing
// path continues between the two jambs to the northern apron.
function passage(wall,m){
  const a=passLeft,b=passRight,front=passFront,back=quay;
  for(const [v,left,right] of [[front,a,b],[back,b,a]]){
    const w=wall(xy([left,v]),xy([right,v])),width=w.length;
    w.box(m.plaster,0,width,5.90,6.45,-.38,0);
    w.box(m.trim,0,width,6.45,6.53,-.33,.07);
    w.box(m.sash,0,width,6.53,9.10,-.28,-.23);
    sashGrid(w,m,0,width,6.54,9.10,6,3);
    w.box(m.plaster,0,width,9.10,11.04,-.38,0);
    wingCornice(w,m,0,width,true);
    if(v===front){
      w.box(m.reveal,0,width,5.86,5.90,front-back,0);
      w.box(m.roof,0,width,10.95,11.09,front-back+.38,-.38);
    }
  }
  // The street photograph shows dark metal glazing down the passage.
  // Its extent is estimated. Both reveals stay behind the jamb line.
  for(const [u,start,stop] of [[a,front,back],[b,back,front]]){
    const w=wall(xy([u,start]),xy([u,stop]));
    const skin=m.plaster.clone();
    skin.userData.wallBasis=[w.tx,w.tz];
    const l=1.18,r=w.length-1.18;
    w.box(skin,0,w.length,4.72,10.98,-.23,0);
    w.box(skin,0,l,.05,4.72,-.23,0);
    w.box(skin,r,w.length,.05,4.72,-.23,0);
    w.box(m.reveal,0,w.length,.05,.48,-.23,.05);
    w.box(m.sash,l,r,.48,4.72,-.245,-.22);
    sashGrid(w,m,l,r,.48,4.72,6,4);
    for(let j=0;j<=3;j++){
      const x=l+(r-l)*j/3;
      w.box(m.iron,x-.055,x+.055,.48,4.72,-.22,-.05);
    }
    w.box(m.sash,l,r,2.54,2.66,-.22,-.045);
  }
  // Close the short dogleg between the bridge and the angled shed.
  const join=wall(xy([-125.64,10.74]),xy([b,back]));
  join.box(m.plaster,0,join.length,.05,11.04,-.55,0);
  wingCornice(join,m,0,join.length);
}

// Keep the paving joints continuous as daylight falls off from both ends
// of the covered walk. Limit the projection to the covered walk and its lining.
function passageShade(material,...bounds){
  return passageMask(...bounds).apply(material.clone(),[1,0,0]);
}
function passageMask(left=passLeft,right=passRight,start=passFront,end=quay,shade=[.29,.34,.43]){
  const canvas=document.createElement('canvas');
  canvas.width=64;canvas.height=128;
  const ctx=canvas.getContext('2d');
  const light=ctx.createLinearGradient(0,0,0,canvas.height);
  for(const [t,color] of [[0,'#000'],[.11,'#888'],[.37,'#fff'],[.63,'#fff'],[.89,'#888'],[1,'#000']])
    light.addColorStop(t,color);
  ctx.fillStyle=light;ctx.fillRect(0,0,canvas.width,canvas.height);
  const origin=xy([left,start-1.3]);
  const axis=(u,v)=>xy([left+u,start-1.3+v]).map((n,i)=>n-origin[i]);
  return new GroundSunMask(new THREE.CanvasTexture(canvas),{
    origin,axisU:axis(1,0),axisV:axis(0,1),size:[right-left,end-start+2.6],
    throwPerMetre:[0,0],referenceHeight:.049,shade,
  });
}

// Sweep the rolled curb and drainage strip together. Adjacent sections
// share a miter at each bend. The short painted ends meet the apron
// flares exactly, with the gutter tapering to road level at the cut.
function drivewayCurb(batch,ground,points,stone,red,gutter,paintFirst){
  const normals=points.slice(1).map(([u,v],i)=>{
    const [x,y]=points[i];
    return new THREE.Vector2(v-y,x-u).normalize();
  });
  const profile=[[-.24,.049],[-.22,.058],[-.003,.058],[.023,.048],
    [.036,.022],[.036,-.063],[.115,-.069],[.24,-.074],[.24,-.078]];
  let prev;
  for(const [i,[u,v]] of points.entries()){
    const next=normals[i]??normals.at(-1);
    const n=next.clone().add(normals[i-1]??next).normalize();
    n.divideScalar(n.dot(next));
    const atCut=paintFirst?i===0:i===points.length-1;
    const ring=profile.map(([d,y])=>{
      const [x,z]=xy([u+d*n.x,v+d*n.y]);
      return [x,atCut&&y<0?-.078:y,z];
    });
    if(prev){
      const paint=paintFirst?i===1:i===points.length-1;
      for(let j=1;j<ring.length;j++){
        const mat=j>5?gutter:paint?red:stone;
        // The riser is vertical. Register the cap and sloped gutter
        // with the same diagonal as the visible pavement.
        if(j===5 || j===8)batch.quad(mat,prev[j-1],ring[j-1],ring[j],prev[j]);
        else ground.quad(mat,prev[j-1],ring[j-1],ring[j],prev[j]);
      }
    }
    if(atCut){
      for(let j=1;j<5;j++)batch.triangle(red,ring[0],ring[j],ring[j+1]);
    }
    prev=ring;
  }
}

// The cycleway bends around the driveway (OSM 913953321, 1092462969).
// Curb offsets, painted buffer and island widths fit the aerial. Keep the
// whole pedestrian route level while the apron falls to the road.
function pierThreeRoad(batch,ground,wall,m,concrete,asphalt){
  const fill=(mat,ring,y)=>ground.floor(mat,ring.map(xy),y);
  const stripe=(a,b,width=.11)=>batch.strip(m.trim,[xy(a),xy(b)],width,-.055);
  const joint=[-72,-6.43];
  const curb=[[-151,-5.88],[-127.33,-6.04],[-121,-6.91],[-115.34,-9.16],
    [-108.4,-9.22],[-96,-9.3],[-90.73,-9.37],[-85.8,-7.13],[-80.02,-6.36],joint,[-39.56,-6.82],[-34.5,-9],[-28.83,-8.98]];
  const driveway=curb[4],exit=curb[5],run=1.20;
  const top=([u,v])=>[u,v+run];
  const throat=([u])=>[u,-.02];
  // Round the two changes of direction on either side of the drive.
  // Keep a straight length at each flare and share stations between
  // pavement and curb. The tangent runs are estimates from the aerial.
  const rounded=(a,b,c,tangent)=>{
    const toward=p=>{
      const t=tangent/Math.hypot(p[0]-b[0],p[1]-b[1]);
      return b.map((v,k)=>v+(p[k]-v)*t);
    };
    const start=toward(a),end=toward(c);
    return Array.from({length:7},(_,i)=>{
      const t=i/6;
      return b.map((v,k)=>start[k]*(1-t)**2+2*t*(1-t)*v+end[k]*t*t);
    });
  };
  const northEdge=[curb[0],curb[1],...rounded(curb[1],curb[2],curb[3],1.68),
    ...rounded(curb[2],curb[3],driveway,1.6),[driveway[0]-run,driveway[1]]];
  const southEdge=[[exit[0]+run,exit[1]],...rounded(exit,curb[6],curb[7],1.25),
    ...rounded(curb[6],curb[7],curb[8],1.58),...curb.slice(8)];
  const sidewalk=[...northEdge,top(driveway),throat(driveway),throat(exit),top(exit),...southEdge];
  // Carry the promenade out to the mapped cycle bend at Washington.
  // Split inside the solid pier between the two walks for independent shade.
  const split=sidewalk.indexOf(joint);
  const {axis,half}=southPassage;
  fill(passageShade(concrete,axis-half,axis+half,.7,13.3),
    [...sidewalk.slice(split),[-28.83,-6],[-64,-6],[-64,15.4],[-72,15.4]],.049);
  fill(passageShade(concrete),[...sidewalk.slice(0,split+1),[-72,15.4],[-74.51,15.48],[-128.24,19.32],[-160,16.7],
    [-160,-5.85]],.049);
  const red=m.trim.clone();red.color.set('#a84c41');
  const walkEdge=concrete.clone();walkEdge.color.set('#b6b2aa');
  // Flare the two painted ends down to the drive. Leave the pedestrian
  // slab level and begin the slope only beyond the existing walk.
  const apron=promenadePaving(concrete,wall(xy(driveway),xy(exit))).walk;
  apron.color.set('#e6e4de');
  fill(apron,[throat(driveway),throat(exit),top(exit),top(driveway)],.049);
  fill(apron,[top(driveway),top(exit),exit,driveway],(x,z)=>{
    const [u,v]=pierCoordinates(x,z);
    const t=(u-driveway[0])/(exit[0]-driveway[0]);
    return -.078+.127*(v-driveway[1]-t*(exit[1]-driveway[1]))/run;
  });
  for(const [end,outer,sign] of [[driveway,northEdge.at(-1),-1],[exit,southEdge[0],1]]){
    const [u,v]=end;
    fill(apron,[top(end),outer,end],(x,z)=>{
      const [px,pz]=pierCoordinates(x,z);
      return -.078+.127*(sign*(px-u)+pz-v)/run;
    });
    const flare=wall(xy(outer),xy(end));
    batch.triangle(red,flare.point(0,-.078,0),flare.point(0,.049,0),flare.point(flare.length,-.078,0));
  }
  const gutter=walkEdge.clone();
  gutter.color.set('#888786');
  drivewayCurb(batch,ground,northEdge,walkEdge,red,gutter,false);
  drivewayCurb(batch,ground,southEdge,walkEdge,red,gutter,true);
  // Set the track bed between the two raised palm islands. Their end
  // sections meet the existing rail heads at Pier 5.
  // Continue underneath the adjoining slabs to seal the two angled joins.
  const north=-161.18,south=-67.89;
  const band=(lo,hi,a,b)=>[[north,lo],[south,a],[south,b],[north,hi]];
  // Tie the Pacific curb into the oblique end of MarketApproach's
  // center apron. Its face lands at v = -46.05 and the walk at +.01.
  const {street,lane}=promenadeAsphalt(asphalt);
  const along=(u,a,b)=>a+(b-a)*(u-north)/(south-north);
  const edge=u=>along(u,-45.1,-46.13);
  const curbStart=-161;
  const curbAxis=wall(xy([south,edge(south)]),xy([curbStart,edge(curbStart)]));
  const pavement=promenadePaving(concrete,curbAxis);
  pavement.walk.color.set('#e9e6de');
  const walkGrade=(x,z)=>along(pierCoordinates(x,z)[0],.045,.010);
  fill(pavement.walk,[[curbStart,edge(curbStart)],[south,edge(south)],
    [south,-51.17],[curbStart,-53.6]],walkGrade);
  // Match each end section independently. The granite cap loses its
  // small upstand at the plaza while the drainage pan stays below it.
  const lip=[[-.19,.045,.01],[-.17,.051,.01],[.035,.051,.01],[.064,.041,.004],
    [.078,.017,-.012],[.078,-.059,-.071],[.18,-.069,-.071],[.32,-.069,-.071],[.37,-.075,-.075]];
  const at=(u,[offset,h,k])=>{
    const [x,z]=xy([u,edge(u)+offset]);
    return [x,along(u,h,k),z];
  };
  for(let i=1;i<lip.length;i++){
    const a=lip[i-1],b=lip[i];
    const mat=i<=2?pavement.cap:i<=5?pavement.face:gutter;
    const quad=[at(curbStart,a),at(south,a),at(south,b),at(curbStart,b)];
    if(a[0]===b[0])batch.quad(mat,...quad);
    else ground.quad(mat,...quad);
  }
  // The Pier 5 pan ends just beyond the road joint.
  fill(street,[[north,edge(north)],[curbStart,edge(curbStart)],
    [curbStart,edge(curbStart)+.37],[north,edge(north)+.37]],-.075);

  // One height query per carriageway. Split the visible asphalt at
  // each dash so paint and pavement share a plane, including the taper.
  function lanes(lo,hi,divider,start,step,y){
    const ring=(a,b,l,r)=>[[a,l(a)],[b,l(b)],[b,r(b)],[a,r(a)]].map(xy);
    ground.register(ring(north,south,lo,hi),y);
    const left=u=>divider(u)-.055,right=u=>divider(u)+.055;
    let from=north;
    for(let u=start;u+2.8<south;u+=step){
      const end=u+2.8;
      batch.floor(street,ring(from,u,lo,hi),y);
      batch.floor(street,ring(u,end,lo,left),y);
      batch.floor(m.trim,ring(u,end,left,right),y);
      batch.floor(street,ring(u,end,right,hi),y);
      from=end;
    }
    batch.floor(street,ring(from,south,lo,hi),y);
  }
  lanes(u=>edge(u)+.37,u=>along(u,-22,-22.7),
    u=>along(u,-40.3,-41.27),-157.6,8,-.075);
  // The Pier 5 asphalt continues under the first dash to u = -151.
  // Start just above it and ease back down toward Washington.
  const eastGrade=(x,z)=>along(pierCoordinates(x,z)[0],-.073,-.078);
  lanes(u=>along(u,-22.1,-23.2),()=>-13.55,
    u=>along(u,-17,-17.8),-157,8.4,eastGrade);
  // Close the taper under the outer edge of the cycle buffer.
  const seam=wall(xy([north,-13.55]),xy([south,-13.55]));
  batch.triangle(street,seam.point(0,-.073,0),seam.point(0,-.078,0),seam.point(seam.length,-.078,0));
  const paving=palmMedianPaving(concrete,pierThreePalms,{left:north,right:-67,near:-38,far:-19});
  // The tracks in the Barreira elevation sit in stone setts below
  // the concrete palm islands. Continue the Pier 5 gauge and texture
  // projection through the bend without shifting either street edge.
  const bed=m.trim.clone();
  bed.color.set('#b9b2ac');
  bed.map=new THREE.TextureLoader().load(new URL('./textures/pier-31-setts.webp',import.meta.url).href);
  bed.map.colorSpace=THREE.SRGBColorSpace;
  bed.map.wrapS=bed.map.wrapT=THREE.RepeatWrapping;
  bed.map.repeat.setScalar(.42);
  bed.map.rotation=-Math.atan2(11,63.9);
  bed.map.anisotropy=8;
  bed.userData.groundTiling=true;
  const west=[-31.95,-32.72],east=[-24.35,-25.45];
  fill(bed,band(west[0],east[0],west[1],east[1]),-.04);
  for(const [sign,[innerA,innerB],outerA,outerB,a,b] of [
    [-1,west,-35.5,-37.2,-30,-30.4],[1,east,-21.05,-22.33,-26.3,-27.7],
  ]){
    // Form both lips and the granite caps from the same sections as
    // the walking surface. The track edge has the shorter riser.
    const section=(d,h,e=d)=>[[north,innerA+sign*d],[south,innerB+sign*e]].map(([u,v])=>{
      const [x,z]=xy([u,v]);
      return [x,h,z];
    });
    const widthA=(outerA-innerA)*sign,widthB=(outerB-innerB)*sign;
    const outer=(d,h)=>section(widthA-d,h,widthB-d);
    const profile=[section(0,-.04),section(0,.035),section(.03,.065),section(.26,.065),
      outer(.26,.065),outer(.03,.065),outer(0,.035),outer(0,-.078)];
    if(sign<0)profile.reverse();
    for(let j=1;j<profile.length;j++){
      const [l,r]=profile[j-1],[p,q]=profile[j];
      if(j===1||j===7)batch.quad(gutter,l,r,q,p);
      else ground.quad(j===4?paving:walkEdge,l,r,q,p);
    }
    // Close the free end of each island beyond the last palm.
    const end=wall(xy([south,innerB]),xy([south,outerB]));
    end.panel(gutter,0,end.length,-.078,.035);
    batch.quad(walkEdge,profile[1][1],profile[2][1],profile[5][1],profile[6][1]);
    for(const shift of [-.7175,.7175]){
      const path=[[north,a+shift],[south,b+shift]].map(xy);
      batch.strip(m.sash,path,.166,-.032);
      batch.strip(m.iron,path,.07,-.024);
    }
  }
  fill(lane,[[-70,-6.3],[-39.56,-6.7],[-34.5,-8.85],[-28.83,-8.94],
    [-28.83,-16.54],[-70,-16.54]],-.073);
  // Low black and amber lane separator in the Hoodline street view.
  // Run it along the traffic side of the buffer, leaving the full
  // width of the driveway clear. Section and end offsets are estimated.
  const amber=m.trim.clone();amber.color.set('#edba62');
  for(const [u0,u1] of [[-126,-109.6],[-94.8,-78.4]]){
    const w=wall(xy([u0,-13.36]),xy([u1,-13.36]));
    const count=2*Math.round(w.length/.84)+1;
    const section=[[-.15,-.078],[-.105,.009],[.105,.009],[.15,-.078]];
    for(let j=0;j<count;j++){
      const a=j*w.length/count,b=(j+1)*w.length/count;
      const mat=j%2?amber:m.sash;
      const ring=x=>section.map(([d,h])=>w.point(x,h,d));
      const from=ring(a),to=ring(b);
      for(let k=1;k<section.length;k++)batch.quad(mat,from[k-1],to[k-1],to[k],from[k]);
      if(j===0)batch.quad(mat,...from);
      if(j===count-1)batch.quad(mat,...to);
    }
  }
  // Sweep the cycle lane, buffer and concrete approach through the same
  // bends. Break the actual asphalt at each painted block, so the white
  // borders and the green crossing share its grade even at grazing angles.
  const green=lane.clone();
  green.color.set('#a6dc9e');
  const entrance=driveway[0],leave=exit[0],tie=joint[0];
  const blend=(a,b,t)=>a+(b-a)*t;
  const bike=[[-151,-8.10],[-127.33,-8.32],[-115.34,-10.54],[entrance,-10.57],
    [leave,-10.65],[-90.73,-10.70],[-80.02,-8.50],[-39.56,-8.94],[-28.83,-10.54]];
  const [a,b,c,d,e,f,g,h,k]=bike;
  const join=[tie,blend(g[1],h[1],(tie-g[0])/(h[0]-g[0]))];
  const path=[a,...rounded(a,b,c,2.7),...rounded(b,c,d,2.55),d,e,
    ...rounded(e,f,g,2.48),...rounded(f,g,h,2.72),join];
  const inside=u=>along(u,-5.78,-5.9);
  const base=-.078;
  const patch=(mat,l,r,x,y,s=x,t=y)=>batch.floor(mat,[[l,x],[r,s],[r,t],[l,y]].map(xy),base);
  // One uninterrupted walking surface under the flush material splits.
  ground.register(band(-13.55,-5.78,-13.55,-5.9).map(xy),base);
  patch(lane,north,a[0],-13.55,inside(north),-13.55,inside(a[0]));
  patch(lane,tie,south,-13.55,inside(tie),-13.55,inside(south));
  for(let i=1;i<path.length;i++){
    const [u,v]=path[i-1],[x,z]=path[i],cut=u===entrance;
    const sections=[0];
    if(cut)for(let j=0;j<4;j++)sections.push((j+.22)/4,(j+.78)/4);
    sections.push(1);
    patch(lane,u,x,v+.93,inside(u),z+.93,inside(x));
    for(let j=1;j<sections.length;j++){
      const l=sections[j-1],r=sections[j];
      const paint=!cut||j%2===0;
      const a=blend(u,x,l),b=blend(u,x,r),p=blend(v,z,l),q=blend(v,z,r);
      patch(cut?lane:m.trim,a,b,-13.55,-13.44);
      patch(lane,a,b,-13.44,p-1.04,-13.44,q-1.04);
      patch(paint?m.trim:lane,a,b,p-1.04,p-.93,q-1.04,q-.93);
      patch(paint?green:lane,a,b,p-.93,p+.93,q-.93,q+.93);
    }
  }
  // Continue hatching into the adjoining block. Keep the turning
  // opening and the noses of both separators clear.
  for(const [l,r] of [[a[0],entrance],[leave,tie]]){
    for(let u=l+.65;u<r-1.52;u+=3.85){
      const x=u+1.46,i=path.findIndex(([end])=>end>=x);
      const [p,q]=path[i-1],[s,t]=path[i];
      stripe([u,-13.44],[x,blend(q,t,(x-p)/(s-p))-1.03]);
    }
  }
  // Preserve the Washington continuation beyond this block.
  for(const [[u,v],[x,z]] of [[join,h],[h,k]]){
    fill(green,[[u,v+.93],[x,z+.93],[x,z-.93],[u,v-.93]],-.066);
    stripe([u,v-.98],[x,z-.98]);
    if(u===tie){
      stripe([u,-13.55],[x,-13.55]);
      for(let p=u+.65;p<x-1.52;p+=3.85)stripe([p,-13.55],[p+1.46,blend(v,z,(p+1.46-u)/(x-u))-.98]);
    }
  }
}

// Look through the arch to the bay. The glazed service bays and deep
// transverse frames follow the SF Standard street view. The concealed
// bay spacing and the change in width beyond the pavilion are estimates.
function coveredDrive(batch,ground,wall,m,concrete,asphalt){
  const stations=[[2.16,-107.11,-97.27],[12.79,-106.36,-97.54],[47.46,-105.50,-96.52]];
  const shadow=passageMask(-108,-96,1.8,47.46,[.14,.18,.24]);
  const shade=mat=>shadow.apply(mat.clone(),[1,0,0]);
  const lining=shade(m.plaster);
  const axis=wall(xy([-102,2]),xy([-102,47]));
  lining.userData.wallBasis=[axis.tx,axis.tz];
  const beamFace=shade(m.reveal),ceiling=shade(concrete);
  const road=shade(promenadeAsphalt(asphalt).street);
  const apron=shade(promenadePaving(concrete,axis).walk);
  const steel=shade(m.iron);
  const panels={sash:m.sash,smoke:m.fanGlass};
  const at=(u,v,y)=>{
    const [x,z]=xy([u,v]);
    return [x,y,z];
  };
  // The mouth rises just 13 mm from promenade to asphalt. Continue
  // under the roof and down to the parking apron without a floating lip.
  const floor=(mat,[v,a,b],[z,c,d],h,k)=>ground.quad(mat,at(a,v,h),at(b,v,h),at(d,z,k),at(c,z,k));
  const mouth=[.06,-107.11,-97.27];
  floor(apron,[-.02,-107.11,-97.27],mouth,.049,.049);
  floor(road,mouth,stations[0],.049,.062);
  floor(apron,stations[2],[51.61,-105.5,-96.52],.062,.052);

  for(let i=1;i<stations.length;i++){
    const [v,a,b]=stations[i-1],[z,c,d]=stations[i];
    const count=i===1?2:5;
    batch.quad(ceiling,at(a,v,6.05),at(b,v,6.05),at(d,z,6.05),at(c,z,6.05));
    for(const [start,end] of [[[a,v],[c,z]],[[d,z],[b,v]]]){
      const w=wall(xy(start),xy(end)),length=w.length;
      w.box(lining,0,length,4.37,10.89,-.48,0);
      w.box(steel,0,length,.05,.62,-.48,.045);
      w.box(beamFace,0,length,.62,.87,-.48,.08);
      for(let j=0;j<count;j++){
        const l=length*j/count,r=length*(j+1)/count;
        w.box(lining,l,l+.55,.87,4.37,-.45,0);
        w.box(lining,r-.55,r,.87,4.37,-.45,0);
        w.box(m.sash,l+.55,r-.55,.87,4.37,-.33,-.25);
        sashGrid(w,panels,l+.55,r-.55,.92,4.32,6,4);
        w.box(steel,l+.55,r-.55,3.37,3.52,-.22,0);
        const mid=(l+r)/2;
        w.box(steel,mid-.065,mid+.065,.87,4.37,-.22,-.02);
      }
      w.box(beamFace,0,length,4.37,4.67,-.10,.19);
      w.box(steel,0,length,5.36,6.05,-.02,.49);
    }
    const section=t=>[v+(z-v)*t,a+(c-a)*t,b+(d-b)*t];
    const from=[v,a+.62,b-.62],to=[z,c+.62,d-.62];
    floor(road,from,to,.062,.062);
    // Raised side curbs support the frames inside the vehicle-only
    // area. The public pavement in front of the arch stays level.
    for(const side of [1,2]){
      const strip=(row,h,offset)=>at(row[side]+(side===1?offset:-offset),row[0],h);
      const profile=[[0,.21],[.56,.21],[.62,.15],[.62,.062]];
      for(let j=1;j<profile.length;j++){
        const [x,y]=profile[j-1],[u,h]=profile[j];
        const corners=[strip(stations[i-1],y,x),strip(stations[i],y,x),strip(stations[i],h,u),strip(stations[i-1],h,u)];
        (x===u?batch:ground).quad(beamFace,...corners);
      }
      const end=i===1?stations[0]:stations[2];
      const rim=profile.map(([x,y])=>strip(end,y,x));
      batch.quad(beamFace,...rim);
      batch.triangle(beamFace,rim[0],rim[3],strip(end,.062,0));
    }
    for(let j=0;j<=count;j++){
      if(i===2&&j===0)continue;
      const [s,l,r]=section(j/count);
      const w=wall(xy([l,s]),xy([r,s])),span=w.length;
      w.box(steel,0,span,5.23,6.05,-.20,.20);
      w.box(beamFace,0,span,5.17,5.27,-.26,.26);
      for(const sign of [-1,1]){
        const x=sign===1 ? .28 : span-.28;
        w.box(steel,x-.21,x+.21,.21,5.20,-.21,.21);
        w.box(beamFace,x-.26,x+.26,.21,1.05,-.27,.27);
        beam(batch,steel,w.point(x,4.07,0),w.point(x+sign*1.27,5.24,0),.22);
      }
    }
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
    // Open bents under the deck in the terrace view. Carry the same
    // estimated spacing around the existing wharf so it stays supported
    // beyond the shed. Positive depth here points inboard.
    w.box(m.drive,0,w.length,-.98,-.54,.24,.79);
    if(w.length<1)continue;
    const bays=Math.ceil(w.length/3.9);
    for(let j=0;j<bays;j++){
      const x=(j+.5)*w.length/bays;
      if(w.length>4)w.box(m.drive,x-.29,x+.29,-2.8,-.90,1.52,2.08);
      w.box(m.reveal,x-.28,x+.28,-2.8,-.54,.08,.64);
      w.box(m.iron,x-.45,x+.45,-.86,-.54,.04,.94);
    }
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
  // Continue the south wing clerestory setback on both sides of the arch.
  const street=(a,b,v)=>wall(xy([a,v]),xy([b,v]));
  const wing=(a,b,v,door,options)=>streetWing(street(a,b,v),m,door,{...options,upper:street(a,b,v+.14)});
  wing(-151.24,-129.66,1.25,-1,{stop:passLeft+151.24});
  wing(-126.86,-114.29,1.10,2,{start:passRight+126.86});
  wing(-89.09,-73,.70,0,{count:4});
  southWing(batch,wall,m);
  passage(wall,m);
  northWing(wall,m);
  buildPierThreeShed(batch,wall,solid,front,m,parent);
  coveredDrive(batch,ground,wall,m,concrete,asphalt);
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
