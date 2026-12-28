// © OpenStreetMap contributors: bulkhead 91913148, coastline 43008440, public
// footway 1178140746, Herb Caen Way 659132373 and three mapped wooden benches.
// The Port's National Register nomination, section 7 p. 138–139, identifies the
// four wing bays and surviving rail door. Vertical dimensions are photographic estimates.
import * as THREE from 'three';
import { pierPoint as xy, pierCoordinates, reflectionBox } from './PierOne.js';
import { CurtainWallGlazing } from './CurtainWallGlazing.js';
import { RoomReflectionProbe } from './RoomReflectionProbe.js';
import { makeCar } from '../vehicles/Cars.js';
import { buildPierPavilion, corniceMoulding, streetLamp } from './PierBulkhead.js';
import { allowFootprint } from './WalkableFootprint.js';
import { promenadeAsphalt, promenadePaving } from './PromenadePaving.js';
import { palmMedianPaving } from './WaterfrontPalms.js';
import { beam, turned } from './WaterfrontFixtures.js';
import { facadeLettering } from './FacadeLettering.js';

const center=-194.32,frontV=2.67;
const shore=[[-151.78,19.33],[-152.45,20.84],[-153.59,22.17],[-155.15,23.01],[-156.81,23.23],
  [-158.47,22.85],[-159.87,22.10],[-160.86,20.81],[-161.55,19.48],[-172.49,19.42],
  [-173.08,20.43],[-173.72,21.24],[-174.71,21.67],[-175.66,21.92],[-176.65,21.75],
  [-177.58,21.28],[-178.27,20.55],[-178.81,19.55],[-190.09,19.64],[-190.77,21.24],
  [-191.91,22.57],[-193.48,23.42],[-194.23,23.69],[-195.93,23.50],[-197.45,22.93],
  [-198.68,21.81],[-199.46,20.46],[-199.85,19.78],[-204.32,19.82],[-204.43,21.63],[-235,21.86]];
const rear=[[-227.23,17.91],[-211.70,17.84],[-211.79,13.67],[-161.10,13.36]];
const street=[[-155.9,-6.0],[-235,-5.8],[-235,3.0],[-227.38,2.87],
  // Trace the outer edge of the stepped base. The porch overlaps
  // this inset at the arch, keeping the full throat accessible.
  facadeSite(-12.1,0),facadeSite(-12.1,.76),facadeSite(-7.02,.76),facadeSite(-7.02,.36),
  facadeSite(7.02,.36),facadeSite(7.02,.76),facadeSite(13.1,.76),facadeSite(13.1,0),
  [-161.26,2.48],[-155.9,2.05]];
// Overlap the two rectangle fits within the existing paved passage.
// An inset at v=1.6 on both edges left a snag at the south corner.
const waterside=[[-151.8,15.4],...shore,[-235,1.6],[-227.38,1.6],...rear,[-161.26,.6],[-156.2,.6],[-156.2,15.4]];
const porch=[[center-4.85,1.7],[center+4.85,1.7],[center+4.83,2.67],[center+4.14,4.65],[center-4.14,4.65],[center-4.83,2.67]];
const seats=[[-156.85,18.73],[-175.87,18.74],[-194.81,18.83]];
const lampSites=[[-167.0,-4.85],[-189.4,-4.8]],hydrant=[-161.9,-4.88];
// Metres along the street face. The curved casting sits against the jamb
// at all four positions in the two street elevations.
const guardStations=[-5.2,5.2,24.38,30.41];
const guardSites=guardStations.map(u=>facadeSite(u,Math.abs(u)<6 ? .48 : .18));
function facadeSite(station,depth){
  const scale=1/Math.hypot(1,.006);
  return [center+(station-.006*depth)*scale,frontV-(.006*station+depth)*scale];
}
const zone={id:'pier-five',name:'Pier 5 · Bayside Walk'};
export function pierFiveZone(x,z){
  const [u,v]=pierCoordinates(x,z);
  const beyondPierThree=u< -156.45 || (u< -151.8 && v>16.7);
  return u>=-235 && beyondPierThree && v>=-6 && v<24 ? zone:null;
}

export function allowPierFive(extend,colliders){
  for(const ring of [street,waterside])allowFootprint(ring.map(xy),extend,.15);
  allowFootprint(porch.map(xy),extend,.13,.12);
  for(const site of [...lampSites,hydrant]){
    const [x,z]=xy(site);colliders.push({name:'pier sidewalk fixture',minX:x-.15,maxX:x+.15,minZ:z-.15,maxZ:z+.15});
  }
  for(const site of guardSites){
    const [x,z]=xy(site);
    colliders.push({name:'Pier 5 wheel guard',minX:x-.27,maxX:x+.27,minZ:z-.27,maxZ:z+.27});
  }
  for(const site of seats){
    const [x,z]=xy(site);
    colliders.push({name:'pier overlook bench',minX:x-1.13,maxX:x+1.13,minZ:z-1.13,maxZ:z+1.13});
  }
}

// Bay elevation seen from Pier 7 (Mike Peel, At San Francisco 2015, 019 and
// 021). The former transit shed connection has a six-bay glazed infill.
// Depths and heights are estimated from the adjoining masonry wings.
const bayStart=20.12,bayPitch=4.2,bayEnd=bayStart+6*bayPitch;
const bayRoofBack=-7.76;
function bayReflection(w,m){
  // A second skin reflects the in-game apron, Pier 7 and the horizon over
  // the transmitted light from the west arch. Local +X runs toward Pier 7.
  const probe=new RoomReflectionProbe(new URL('./textures/pier-five-bay.webp',import.meta.url).href,{
    origin:xy([-193.82,14.8]),axis:[w.tx,w.tz],min:[-37,-2.2,-5],max:[37,35,65],capture:[0,3.82,0],
  });
  const outer=m.smoke.clone();
  outer.transparent=true;
  outer.depthWrite=false;
  outer.forceSinglePass=true;
  outer.opacity=.52;
  outer.color.set('#17202a');
  probe.apply(outer,{strength:1.06,blur:.19,normalWeight:.052});
  return outer;
}

// The Pier 7 view shows two lighter stacks flanking a dark central
// screen. Set those lights into the back of the frame so the reveals
// occlude them naturally when walking past. Depths are photo estimates.
function galleryBacking(w,m,i,j,a,b,y,heads,inside){
  const panel=(l,r,lo,hi,filter,depth=inside,head)=>{
    m.glazing.addPanel(w,[l,r],[lo,hi],{head,columns:[(l-bayStart)*4/bayPitch,(r-bayStart)*4/bayPitch],
      rows:[j*2,j*2+2],filter,depth});
  };
  if((i===1||i===4) && (j===0||j===2)){
    const l=a+1.04,r=b-1.04,lo=y+.16,hi=heads[0]-.32;
    const back=inside-.72;
    for(const [x,z] of [[a,l],[r,b]])w.box(m.lining,x,z,y,heads[0],back,inside);
    w.box(m.sash,l,r,y,lo,back,inside);
    w.box(m.sash,l,r,hi,heads[0],back,inside);
    panel(l,r,lo,hi,j===0?[1.6,1.53,1.37]:[1.4,1.33,1.17],back);
    const mid=(a+b)/2;
    w.box(m.sash,mid-.058,mid+.058,lo,hi,back,back+.14);
    w.box(m.sash,l,r,hi-.66,hi-.56,back,back+.14);
  }else{
    const tint=j===3?[.34,.38,.41]:j===2?[.12,.14,.16]:[.065,.08,.097];
    panel(a,b,y,heads[0],tint,inside,heads);
  }
}

// The roof in the Pier 7 elevation has three independent rakes. The
// high eaves project over the two narrow shoulders, leaving a recessed
// strip of dark cladding between the roofs. Dimensions estimated from
// the six column bays, retaining the wall line at the promenade.
function galleryRoof(batch,w,m,station,high,step){
  const back=bayRoofBack;
  for(const [a,b,drop] of [[0,1,step],[1,5,0],[5,6,step]]){
    const fly=drop ? .31 : .57;
    const rake=x=>high(x)-drop;
    const start=a===5?0:fly,end=b===1?0:fly;
    const edge=[[station(a)-start,rake(a-start/bayPitch)]];
    if(!drop)edge.push([station(3),rake(3)]);
    edge.push([station(b)+end,rake(b+end/bayPitch)]);
    // Fold the fascia under the rakes and close the ends with the
    // same dark metal. The short eaves die into the wing parapets.
    const depth=drop ? 1.07 : 1.36;
    const section=[[0,back],[0,depth],[-.09,depth],[-.14,depth-.07],[-.48,depth-.07],
      [-.52,depth-.03],[-.65,depth-.03],[-.70,depth-.22],[-.72,back]];
    const faces=[m.roof,m.iron,m.sash,m.fascia,m.iron,m.fascia,m.sash,m.lining,m.sash];
    const cuts=edge.map(([x,h])=>section.map(([y,d])=>w.point(x,h+y,d)));
    for(let i=1;i<cuts.length;i++){
      const l=cuts[i-1],r=cuts[i];
      faces.forEach((mat,j)=>{
        const k=(j+1)%faces.length;
        batch.quad(mat,l[j],r[j],r[k],l[k]);
      });
    }
    // A single cut face at either end avoids overlapping the membrane
    // and the metal in side views of the two projecting eaves.
    const ends=THREE.ShapeUtils.triangulateShape(section.map(([y,d])=>new THREE.Vector2(d,y)),[]);
    for(const cut of [cuts[0],cuts.at(-1)]){
      for(const tri of ends)batch.triangle(m.fascia,...tri.map(k=>cut[k]));
    }
  }
  for(const j of [1,5]){
    const x=station(j),y=high(j)-step;
    w.box(m.lining,x-.09,x+.09,y-.72,y+step-.69,back,.04);
    // Turn the standing seams back towards the street ridge.
    for(let k=0;k<=6;k++){
      const d=-k*1.23;
      w.box(m.iron,x-.13,x+.13,y,y+step-.72,d-.04,d+.025);
    }
  }
}

function bayPavilion(batch,w,m){
  const levels=[.06,3.08,6.32,9.39];
  // The aerial puts the street ridge over the front third of the block.
  // Run the bay roof back to the masonry, including the two lower hips.
  const back=bayRoofBack;
  // A recessed gallery spans the middle four bays in the Pier 7 view.
  // Its estimated depth leaves the outer steel frame on the building line.
  const left=bayStart+bayPitch,right=bayEnd-bayPitch,recess=-2.28;
  const deck=levels[2],ceiling=levels[3];
  w.box(m.sash,left,right,deck-.11,deck+.12,recess,.12);
  w.box(m.iron,left,right,deck+.12,deck+.18,recess,.14);
  w.box(m.sash,left,right,ceiling-.04,ceiling+.14,recess,.1);
  for(const x of [left,right])w.box(m.lining,x-.09,x+.09,deck+.18,ceiling-.31,recess,-.27);
  // Glazed guard spans the open gallery in front of the recessed wall.
  w.panel(m.outer,left,right,deck+.23,deck+1.23,.052);
  for(const y of [deck+.23,deck+1.23])w.box(m.aluminum,left,right,y,y+.055,.02,.09);
  for(let j=1;j<16;j++){
    const x=left+j*bayPitch/4;
    w.box(m.iron,x-.021,x+.021,deck+.23,deck+1.23,.028,.074);
  }
  // Leave the crown of the pale street parapet visible behind the
  // ridge. Keep the low eaves at their existing masonry spring line.
  const step=1.61,high=j=>14.90-.76*Math.abs(j-3);
  const station=j=>bayStart+j*bayPitch;
  galleryRoof(batch,w,m,station,high,step);
  // Set the inner lights one structural bay behind the reflective skin.
  const inside=-bayPitch;
  // The apron reflects in a continuous outer screen. Behind it, short
  // returns and transverse beams catch light in the deep lower bays.
  for(let i=1;i<6;i++){
    const x=station(i);
    for(const y of [levels[1],deck]){
      w.box(m.iron,x-.10,x+.10,y-.47,y-.31,inside,-.81);
    }
    w.box(m.lining,x-.13,x+.13,.06,deck-.31,inside,-2.94);
  }
  // Give the exposed slab edges a continuous steel fascia and carry
  // the deep shade of the deck through the full width of the curtain.
  for(const y of levels){
    if(y>levels[0]){
      w.box(m.lining,bayStart,bayEnd,y-.31,y-.015,inside,-.55);
      w.box(m.fascia,bayStart,bayEnd,y-.15,y+.06,-.55,.03);
    }
    // The balcony slab already fills the central recess at deck level.
    const depth=y===deck?recess:-.52;
    w.box(m.sash,bayStart,bayEnd,y-.015,y+.095,inside,depth);
    if(y===deck){
      w.box(m.sash,bayStart,left,y-.015,y+.095,recess,-.52);
      w.box(m.sash,right,bayEnd,y-.015,y+.095,recess,-.52);
    }
  }
  for(let i=0;i<=6;i++){
    const x=station(i),outerEnd=i===0||i===6;
    const top=high(i)-(outerEnd?step:0);
    if(outerEnd){
      const side=(y,d)=>w.point(x,y,d);
      batch.quad(m.lining,side(.05,inside),side(.05,0),side(top,0),side(top,inside));
    }else{
      // The inner frame returns to the street pavilion. Tie the floor
      // plates to the outer columns, leaving long views down the gallery.
      w.box(m.sash,x-.16,x+.16,.05,top-.72,-2.94,-2.56);
      w.box(m.lining,x-.14,x+.14,top-1.06,top-.70,inside,.14);
    }
  }
  for(let i=0;i<6;i++){
    const a=station(i),b=station(i+1);
    const drop=i===0||i===5 ? step : 0;
    const h=high(i)-drop,k=high(i+1)-drop;
    // A dark rectangular roof field covers the south slope in the
    // overhead view. Its construction is unclear, so keep it unmarked.
    if(i===1||i===2){
      const l=i===1?.36:0,r=i===2?.24:0;
      const slope=(k-h)/bayPitch;
      batch.quad(m.sash,w.point(a+l,h+l*slope+.028,-7.17),w.point(b-r,k-r*slope+.028,-7.17),
        w.point(b-r,k-r*slope+.028,.54),w.point(a+l,h+l*slope+.028,.54));
    }
    if(i===0||i===5){
      const end=i===0?a:b;
      w.box(m.stucco,end-.05,end+.05,Math.min(h,k)-.56,11.63,back,0);
    }
    for(let j=0;j<levels.length;j++){
      const gallery=j===2 && i>0 && i<5;
      const y=levels[j],top=levels[j+1];
      const depth=gallery?recess:j===0?-.78:j===3?-.42:-.24;
      const heads=top?[top,top]:[h-.69,k-.69];
      galleryBacking(w,m,i,j,a,b,y,heads,inside);
      const face=(x,y)=>w.point(x,y,depth+.034);
      batch.quad(m.outer,face(a,y),face(b,y),face(b,heads[1]),face(a,heads[0]));
      if(!gallery){
        w.box(m.sash,a,b,y-.015,y+(j===0?.11:.15),depth-.04,.018);
        w.box(m.iron,a,b,y+.02,y+.08,.018,.058);
      }
      for(let n=1;n<4;n++){
        const x=a+n*bayPitch/4,head=heads[0]+(heads[1]-heads[0])*n/4;
        const half=n===2 ? .056 : .028;
        w.box(m.sash,x-half,x+half,y+.07,head,depth,depth+(n===2 ? .145 : .085));
      }
      // One uninterrupted horizontal division crosses the raised gable.
      // The outer transoms drop under the two short slopes.
      const rail=j===3 && !drop ? 11.96 : Math.min(y+(j===0?2.18:1.62),...heads.map(h=>h-.40));
      w.box(m.sash,a,b,rail,rail+.115,depth,depth+.126);
    }
  }
  for(let i=0;i<=6;i++){
    const x=station(i);
    const head=high(i)-(i===0||i===6 ? step : 0);
    w.box(m.sash,x-.14,x+.14,.05,head-.17,-.84,.055);
    w.box(m.fascia,x-.105,x+.105,levels[1]-.06,head-.34,.055,.14);
    if(i>1 && i<5)w.box(m.sash,x-.065,x+.065,deck+.18,ceiling,recess,recess+.1);
  }
}

// Two long mechanical banks on the flat wings. The aerial establishes
// their plan, the views from Pier 7 show bright folded elbows against
// darker intake boxes. Sections and equipment heights are estimates.
function roofPlant(batch,w,m,solid){
  const zinc=solid('#bbc3c9',.46),steel=solid('#89949f',.57);
  // The two light duct runs stand free of the darker recessed housings.
  zinc.emissive.set('#91a3b5');
  zinc.emissiveIntensity=.43;
  const deck=11.63;
  for(const [start,dir] of [[8.4,1],[57.8,-1]]){
    const span=(a,b)=>dir>0?[start+a,start+b]:[start-b,start-a];
    const box=(mat,a,b,lo,hi,back,front)=>w.box(mat,...span(a,b),deck+lo,deck+hi,back,front);
    // From across the tracks the end cabinets stand above the connecting
    // trunk, with a lower setback between them. Heights are photo estimates.
    box(m.sash,0,10.74,0,.22,-7.86,-4.26);
    box(steel,3.21,7.18,.22,1.49,-7.15,-4.44);
    box(zinc,3.21,7.18,1.49,1.57,-7.23,-4.39);
    for(const [a,b,top] of [[.36,3.21,1.95],[7.18,10.38,2.08]]){
      box(steel,a,b,.22,top,-7.75,-4.42);
      box(zinc,a-.07,b+.07,top,top+.10,-7.82,-4.36);
      for(const side of [-7.78,-4.39]){
        const x=a+.24;
        box(m.iron,x,x+1.53,.43,1.76,side-.04,side+.04);
        for(let j=0;j<6;j++)box(steel,x,x+1.53,.46+j*.21,.51+j*.21,side-.07,side+.07);
      }
    }
    // Sweep a rectangular trunk from the roof through both changes
    // of direction. Its short end returns sit clear of the central gable.
    const profile=[[.76,0],[.76,.66],[1.12,1.24],[1.76,1.56],
      [9.53,1.56],[10.16,1.27],[10.52,.77],[10.52,0],
      [9.37,0],[9.37,.59],[1.91,.59],[1.91,0]];
    const point=([x,y],d)=>w.point(start+dir*x,deck+y,d);
    for(let i=0;i<profile.length;i++){
      const a=profile[i],b=profile[(i+1)%profile.length];
      batch.quad(i<7?zinc:steel,point(a,-4.46),point(b,-4.46),point(b,-2.25),point(a,-2.25));
    }
    const face=profile.map(([x,y])=>new THREE.Vector2(x,y));
    for(const tri of THREE.ShapeUtils.triangulateShape(face,[])){
      batch.triangle(zinc,...tri.map(i=>point(profile[i],-2.25)));
    }
    for(const x of [2.1,3.95,5.8,7.65,9.26])
      box(steel,x,x+.052,.58,1.58,-4.46,-2.23);
    box(steel,10.84,11.54,0,1.32,-6.08,-2.36);
  }
}

// Projecting steel landing and escape at the south end of the bay wall.
// The lower flight stops overhead. Its run and the 1.2 m depth are estimates.
function southLanding(w,m,x){
  const a=x-1.55,b=x+1.55,level=6.52;
  const brace=(u,y,d,v,z,e,width)=>beam(w.batch,m.iron,w.point(u,y,d),w.point(v,z,e),width);
  w.box(m.sash,a,b,level-.14,level,0,1.2);
  for(const u of [a+.1,x,b-.1]){
    brace(u,level-.86,0,u,level-.14,1.12,.083);
    w.box(m.iron,u-.032,u+.032,level,level+1.08,1.12,1.19);
  }
  for(const y of [level+.52,level+1.05]){
    w.box(m.iron,a,b,y,y+.05,1.12,1.19);
    w.box(m.iron,b-.07,b,y,y+.05,0,1.13);
  }
  // The fixed ladder turns over the parapet above the upper door.
  for(const u of [b-.64,b-.09]){
    w.box(m.iron,u-.022,u+.022,level,12.41,.32,.38);
    for(const y of [6.83,9.71,11.71,12.36])w.box(m.iron,u-.022,u+.022,y,y+.05,-.06,.33);
  }
  for(let i=1;i<=18;i++)w.box(m.iron,b-.64,b-.09,level+i*.29,level+i*.29+.035,.33,.37);
  for(const d of [.24,1.08]){
    brace(a,level,d,a-1.62,3.16,d,.08);
    brace(a,level+.96,d,a-1.62,4.12,d,.046);
    for(const t of [0,.5,1]){
      const u=a-1.62*t,y=level-3.36*t;
      brace(u,y,d,u,y+.96,d,.048);
    }
  }
  for(let i=1;i<=12;i++){
    const u=a-1.62*i/12,y=level-3.36*i/12;
    w.box(m.iron,u-.09,u+.09,y-.044,y,.24,1.08);
  }
}

// In the Pier 7 elevation each opening reads as paired sash, with a
// continuous transom and a much heavier meeting stile than the muntins.
// Recess the two halves behind a common steel surround. Section depths
// are estimates. The outer reflection stays aligned across the frames.
function wharfSash(w,m,l,r,sill,head,depth,upper,paired){
  const pairs=paired?2:1;
  const split=upper?(sill+head)/2:head-1.14;
  const frame=(a,b,y,z,projection)=>w.box(m.sash,a,b,y,z,depth-.02,depth+projection);
  const stile=.064;
  frame(l,r,sill,sill+.086,.115);
  frame(l,r,head-.084,head,.115);
  frame(l,r,split-.068,split+.068,.145);
  for(let j=0;j<=pairs*2;j++){
    const x=l+(r-l)*j/(pairs*2);
    const half=(j===2 && paired) ? .108 : stile;
    frame(Math.max(l,x-half),Math.min(r,x+half),sill,head,j%2 ? .14 : .12);
  }
  const lights=(a,b,lo,hi,rows,filter)=>{
    const d=depth+(lo>split ? .04 : 0);
    const col=Math.round(a*3),row=Math.round(lo*2);
    m.glazing.addPanel(w,[a,b],[lo,hi],{columns:[col,col+3],rows:[row,row+rows],depth:d,filter});
    w.panel(m.outer,a,b,lo,hi,d+.015);
    for(let i=1;i<3;i++){
      const u=a+(b-a)*i/3;
      w.panel(m.sash,u-.017,u+.017,lo,hi,d+.054);
    }
    for(let i=1;i<rows;i++){
      const y=lo+i*(hi-lo)/rows;
      w.panel(m.sash,a,b,y-.018,y+.018,d+.055);
    }
  };
  for(let i=0;i<pairs*2;i++){
    const a=l+(r-l)*i/(pairs*2),b=l+(r-l)*(i+1)/(pairs*2);
    lights(a,b,sill+.06,split-.045,upper?2:5,upper?[.44,.43,.42]:[.26,.27,.26]);
    lights(a,b,split+.045,head-.06,2,upper?[.73,.76,.75]:[.50,.53,.52]);
  }
}

function bayWing(w,m,a,b,count,{service=false,corner=false}={}){
  const pitch=(b-a)/count;
  if(service)southLanding(w,m,a+pitch/2);
  // The Pier 7 photograph shows a pale base interrupted by low dark
  // openings under the north windows. Keep the return and the door
  // threshold behind the existing sill line.
  const base=corner?1.04:.54;
  w.box(m.reveal,a,b,.05,.24,-.27,.03);
  w.box(m.stucco,a,b,.24,base-.06,-.27,.04);
  w.box(m.trim,a,b,base-.06,base,-.27,.065);
  // The low concrete parapet runs under a narrow folded coping.
  // Keep a continuous shadow line where the cap overhangs the stucco.
  w.box(m.sash,a,b,11.51,11.59,-.27,.028);
  w.box(m.reveal,a,b,11.59,11.72,-.33,.115);
  w.box(m.roof,a,b,11.72,11.78,-.34,.14);
  for(let i=0;i<count;i++){
    const start=a+i*pitch,mid=start+pitch/2,end=start+pitch;
    const door=service&&i===1;
    // Paired, square upper lights over taller industrial sashes. Cut real
    // openings so the reveals stay visible down the length of the apron.
    for(const upper of [false,true]){
      const lo=upper?6.1:base,hi=upper?11.51:6.1;
      if(corner&&!upper){
        const vent=mid-pitch*.29;
        w.box(m.reveal,vent-.38,vent+.38,.34,.91,.04,.068);
        w.panel(m.lining,vent-.33,vent+.33,.39,.86,.069);
        for(const y of [.5,.62,.74])w.box(m.sash,vent-.33,vent+.33,y,y+.035,.07,.086);
      }
      const landing=service&&i===0&&upper;
      const entry=door&&!upper;
      const sill=upper ? (landing ? 6.52 : 7.28) : (entry ? .48 : 1.35),head=upper?9.34:5.14;
      // At the north corner the two upper pairs share one opening.
      // Offset it inward to leave room for the rusticated return.
      const paired=corner&&upper&&i===count-1;
      const axis=paired?mid-.48:mid,half=paired?2.04:entry?1.49:1.07;
      const inset=entry ? .91 : upper ? .36 : .43;
      const l=axis-half,r=axis+half;
      w.panel(m.stucco,start,l,lo,hi);
      w.panel(m.stucco,r,end,lo,hi);
      if(sill>lo){
        w.box(m.stucco,l,r,lo,sill,-inset,0);
        w.box(m.reveal,l-.055,r+.055,sill-.12,sill-.04,0,.042);
        w.box(m.trim,l-.08,r+.08,sill-.045,sill+.015,-.26,.105);
      }
      w.box(m.stucco,l,r,head,hi,-inset,0);
      for(const x of [l,r]){
        w.batch.quad(m.jamb,w.point(x,sill,-inset),w.point(x,sill,0),
          w.point(x,head,0),w.point(x,head,-inset));
      }
      const depth=.03-inset;
      if(!entry){
        wharfSash(w,m,l,r,sill,head,depth,upper,paired);
        continue;
      }
      // Closed double service doors under a recessed transom.
      w.panel(m.outer,l,r,sill,head,depth+.018);
      m.glazing.addPanel(w,[l,r],[sill,head],{columns:[0,2],rows:[0,2],depth,filter:[.20,.20,.22]});
      w.box(m.reveal,l,r,.44,base,-inset,0);
      for(const x of [l,mid,r])w.box(m.sash,x-.07,x+.07,sill,head,depth-.01,depth+.12);
      for(const [lo,hi] of [[sill,.94],[2.64,2.82],[head-.12,head]])
        w.box(m.sash,l,r,lo,hi,depth-.01,depth+.11);
      for(const y of [3.58,4.36])w.panel(m.sash,l,r,y-.03,y+.03,depth+.065);
    }
  }
}

function loadingDoor(batch,w,m,x,r){
  // The old rail opening has a low segmental head, including the outer
  // wash. Carry concentric arcs all the way out to the two jambs.
  const spring=4.48,rise=.49,back=-.98,crown=spring+rise;
  const radius=(r*r+rise*rise)/(2*rise),cy=crown-radius;
  const height=(u,offset)=>cy+Math.sqrt((radius+offset)**2-u*u);
  const point=(t,offset,d)=>{
    const u=t*(r+offset);
    return w.point(x+u,height(u,offset),d);
  };
  const segments=32;
  for(let i=0;i<segments;i++){
    const a=2*i/segments-1,b=2*(i+1)/segments-1;
    batch.quad(m.stucco,point(a,0,0),point(b,0,0),w.point(x+r*b,belt,0),w.point(x+r*a,belt,0));
  }
  // Roll the dark vault into a narrow bevel and stepped stone archivolt.
  // Each section also defines the returns, with no extra rectangular lintel.
  const profile=[[0,back],[0,-.22,m.vault],[0,.035,m.jamb],[.045,.10,m.trim],
    [.206,.10,m.trim],[.22,.066,m.reveal],[.242,.066,m.trim],
    [.26,.11,m.trim],[.305,.11,m.trim],[.305,0,m.reveal]];
  for(let i=1;i<profile.length;i++){
    const [a,da]=profile[i-1],[b,db,mat]=profile[i];
    for(let j=0;j<segments;j++){
      const t=2*j/segments-1,u=2*(j+1)/segments-1;
      batch.quad(mat,point(t,a,da),point(u,a,da),point(u,b,db),point(t,b,db));
    }
    for(const side of [-1,1]){
      const foot=(o,d)=>w.point(x+side*(r+o),.051,d);
      batch.quad(mat,foot(a,da),foot(b,db),point(side,b,db),point(side,a,da));
    }
  }
  // Invert the same arc for the shutter folds. A dark backing closes
  // the small chord gaps where the laths meet the vault.
  w.panel(m.vault,x-r,x+r,.051,crown,back-.015);
  const span=y=>Math.sqrt(Math.max(0,radius**2-(Math.max(y,spring)-cy)**2));
  const finish=new THREE.TextureLoader().load(new URL('./textures/pier-five-shutter-finish.webp',import.meta.url).href);
  finish.colorSpace=THREE.SRGBColorSpace;
  finish.anisotropy=4;
  const [sx,,sz]=w.point(x-r,0,0);
  finish.repeat.set(1/(2*r),1/crown);
  finish.offset.x=-(sx*w.tx+sz*w.tz)/(2*r);
  m.shutter.map=finish;
  m.shutter.userData={wallTiling:true,wallBasis:[w.tx,w.tz]};
  const slats=m.shutter.clone();
  // Fade daylight across the shutter at its actual curved head. Work
  // in shutter UVs so this stays aligned with every folded steel lath.
  const pitch=.092;
  // When several folds fit in a pixel, shade their mean plane. Individual
  // facet normals otherwise make a moving moiré pattern across the street.
  slats.onBeforeCompile=shader=>{
    shader.uniforms.shutterNormal={value:new THREE.Vector3(-w.tz,0,w.tx)};
    shader.vertexShader=shader.vertexShader
      .replace('#include <common>','#include <common>\nvarying float shutterHeight;')
      .replace('#include <begin_vertex>','#include <begin_vertex>\nshutterHeight=position.y;');
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <common>','#include <common>\nvarying float shutterHeight;\nuniform vec3 shutterNormal;')
      .replace('#include <map_fragment>',`#include <map_fragment>
        #ifdef USE_MAP
        float x=2.*vMapUv.x-1.;
        float top=(${cy}+sqrt(max(0.,${radius*radius}-${r*r}*x*x)))/${crown};
        float side=smoothstep(0.,.11,1.-abs(x));
        float shade=smoothstep(.018,.102,top-vMapUv.y);
        diffuseColor.rgb*=mix(.075,1.,side*shade)*mix(.53,1.,smoothstep(.01,.10,vMapUv.y));
        #endif`)
      .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
        float coverage=smoothstep(0.12,0.55,fwidth(shutterHeight)/${pitch});
        normal=normalize(mix(normal,mat3(viewMatrix)*shutterNormal,coverage));`);
  };
  for(let y=.095;y<crown;y+=pitch){
    const fold=[[0,.005],[.014,.017],[.073,.015],[pitch,.005]];
    for(let j=1;j<fold.length;j++){
      const [lo,d0]=fold[j-1],[hi,d1]=fold[j];
      if(y+lo>=crown)break;
      const low=y+lo,high=Math.min(y+hi,crown),a=span(low),b=span(high);
      batch.quad(slats,w.point(x-a,low,back+d0),w.point(x+a,low,back+d0),
        w.point(x+b,high,back+d1),w.point(x-b,high,back+d1));
    }
  }
  for(const side of [-1,1]){
    const edge=x+side*(r-.045);
    w.box(m.sash,edge-.045,edge+.045,.055,spring,back-.01,back+.055);
    w.box(m.shutter,edge-.025,edge+.025,.055,spring,back+.055,back+.067);
  }
  w.box(m.sash,x-r+.07,x+r-.07,.052,.10,back-.01,back+.045);
}

// The street photographs show four double-hung units over each bay. Model the
// returns to the sash so the visible width changes on the oblique approach.
// Opening depths, bar sections and the transom heights are estimates in metres.
function recessedSash(w,m,a,b,sill,head,upper,door){
  const inset=upper ? .39 : .46;
  const p=(x,y)=>w.point(x,y,0),q=(x,y)=>w.point(x,y,-inset);
  // The masonry reveal steps into a dark steel subframe. Keep the
  // glass on the same plane as the daylight openings across the shed.
  const stop=-inset+.13;
  for(const x of [a,b]){
    w.batch.quad(m.jamb,p(x,sill),p(x,head),q(x,head),q(x,sill));
    const edge=x+(x===a ? .043 : -.043);
    w.box(m.vault,Math.min(x,edge),Math.max(x,edge),sill,head,-inset,stop);
  }
  w.box(m.vault,a,b,head-.072,head,-inset,stop);
  w.box(m.paint,a,b,sill,sill+.055,-inset,stop);
  w.batch.quad(m.sash,p(a,head),p(b,head),q(b,head),q(a,head));
  w.batch.quad(m.reveal,p(a,sill),p(b,sill),q(b,sill),q(a,sill));
  if(!upper){
    for(const x of [a,b])w.box(m.trim,x-.085,x+.085,sill,head+.12,-.04,.052);
    w.box(m.trim,a-.085,b+.085,head,head+.13,-.04,.06);
    if(!door)w.box(m.trim,a-.11,b+.11,sill-.12,sill,-.04,.105);
  }
  const left=a+.075,right=b-.075,lo=sill+.08,hi=head-.08;
  const frame=(l,r,y,z)=>w.box(m.paint,l,r,y,z,-inset,-inset+.074);
  w.panel(m.sash,a,b,sill,head,-inset-.01);
  frame(a,left,sill,head);
  frame(right,b,sill,head);
  frame(left,right,sill,lo);
  frame(left,right,hi,head);
  function lights(bottom,top,cols,rows,filter){
    const col=Math.round(a*5),row=Math.round(bottom*3);
    m.glazing.addPanel(w,[left,right],[bottom,top],{columns:[col,col+cols],
      rows:[row,row+rows],depth:-inset,filter});
    for(let i=1;i<cols;i++){
      const x=left+(right-left)*i/cols;
      w.panel(m.paint,x-.014,x+.014,bottom,top,-inset+.043);
    }
    for(let i=1;i<rows;i++){
      const y=bottom+(top-bottom)*i/rows;
      w.panel(m.paint,left,right,y-.014,y+.014,-inset+.046);
    }
  }
  const split=upper?(lo+hi)/2:2.37;
  frame(left,right,split-.055,split+.055);
  if(door){
    // Paired panelled leaves beneath the glazed transom. This bay stays closed.
    const mid=(a+b)/2;
    lights(lo+.56,split-.055,2,1,[.84,1.03,.98]);
    frame(left,right,lo,lo+.56);
    frame(mid-.074,mid+.074,lo+.56,split-.055);
    for(const x of [left,mid])w.panel(m.sash,x+.09,x+(right-left)/2-.09,lo+.075,lo+.48,-inset+.08);
  }else{
    lights(lo,split-.055,3,upper?2:3,[.68,.86,1.05]);
  }
  if(upper){
    lights(split+.055,hi,3,2,[1.08,1.19,1.19]);
    const drop=.62+.37*Math.sin(9*a);
    w.panel(m.linen,left,right,hi-drop,hi,-inset+.014);
    w.box(m.sash,left,right,hi-.105,hi,-inset+.019,stop-.02);
    w.panel(m.paint,left,right,hi-drop,hi-drop+.026,-inset+.02);
  }else{
    const hopper=3.72;
    lights(split+.055,hopper-.065,3,2,[1.27,1.52,1.38]);
    frame(left,right,hopper-.065,hopper+.065);
    w.box(m.jamb,left,right,hopper-.085,hopper-.057,-inset+.074,-inset+.12);
    lights(hopper+.065,hi,3,2,[.65,.69,.63]);
  }
}

const belt=7.03;
function wing(batch,w,m,a,b,kind){
  const mid=(a+b)/2,longEnd=kind==='north';
  function course(bottom,top,sill,head,offsets,width,upper){
    let start=a;
    for(const offset of offsets){
      const left=mid+offset-width/2,right=left+width;
      const door=!upper&&(kind==='end'||(kind==='entry'&&offset>0)||(longEnd&&offset===0));
      const foot=door?bottom:sill;
      w.panel(m.stucco,start,left,bottom,top);
      if(foot>bottom)w.panel(m.stucco,left,right,bottom,foot);
      w.panel(m.stucco,left,right,head,top);
      // Admit light through the west sash opposite the waterside bays.
      if(upper && kind!=='end' && !longEnd){
        // The upper blinds mask the top of the west windows. Only the
        // uncovered lower sash transmits light to the opposite gallery.
        m.glazing.addDaylightOpening(w,left+.075,right-.075,foot+.08,(foot+head)/2,3,2,-.39);
      }else if(!upper && (kind==='fixed'||kind==='entry')){
        m.glazing.addDaylightOpening(w,left+.075,right-.075,foot+.08,head-.08,3,6,-.46);
      }
      recessedSash(w,m,left,right,foot,head,upper,door);
      start=right;
    }
    w.panel(m.stucco,start,b,bottom,top);
  }
  // The longer north return has three lower openings and a six-light
  // row. Spacing and the centre door are inferred from the Pier 7 view.
  if(kind==='rail'){
    const x=mid-.68,r=2.90;
    w.panel(m.stucco,a,x-r,.05,belt);
    w.panel(m.stucco,x+r,b,.05,belt);
    loadingDoor(batch,w,m,x,r);
  }else{
    course(.05,belt,.66,5.03,longEnd?[-3.96,0,3.96]:kind==='end'?[0]:[-2.04,2.04],2.12,false);
  }
  const pairs=longEnd?3:2;
  const offsets=Array.from({length:pairs*2},(_,i)=>(i-pairs+.5)*1.98);
  course(belt,11.63,7.19,9.59,offsets,1.22,true);
  w.box(m.reveal,a,b,belt-.055,belt,-.02,.047);
  w.box(m.trim,a,b,belt,7.19,-.03,.12);
}

function wingTrim(w,m,a,b,piers,projection=.16){
  // Broad rusticated strips terminate at the continuous lintel. Keep the
  // plinth behind the original pilaster line throughout the public walk.
  for(const [left,right] of piers){
    w.box(m.reveal,left,right,.055,9.67,0,.065);
    w.box(m.stucco,left,right,.055,1.79,.065,projection-.03);
    for(let i=0;i<11;i++){
      const y=1.82+i*.71;
      w.box(m.stucco,left,right,y,y+.67,.065,projection);
    }
  }
  w.box(m.reveal,a,b,9.63,9.68,-.01,.086);
  w.box(m.trim,a,b,9.68,9.81,-.01,.18);
  w.panel(m.reveal,a,b,10.63,10.81,.008);
}

// Carry the profile around the rail bay with a mitred corner, so even the
// outermost drip meets its return when looking up from the sidewalk.
function wingCrown(batch,w,m,a,b,end,returnWall){
  const path={point(u,y,d){
    if(u===0)return w.point(a,y,d);
    if(u===1)return w.point(end?b+d:b,y,d);
    if(u===3)return returnWall.point(1.21,y,d);
    return end.point(returnWall?end.length+d:end.length,y,d);
  }};
  const edge=[[0,10.81],[1,10.81]];
  if(end)edge.push([2,10.81]);
  if(returnWall)edge.push([3,10.81]);
  corniceMoulding(batch,path,edge,
    [[0,-.06],[0,.19],[.08,.23],[.08,.44],[.31,.44],[.37,.54],
      [.46,.54],[.48,.28],[.66,.12],[.96,.12],[.96,.16],[1.04,.16],[1.04,-.18]],
    [m.reveal,m.trim,m.reveal,m.stucco,m.trim,m.trim,m.trim,m.trim,m.stucco,
      m.roof,m.roof,m.roof,m.roof]);
}

// The two Embarcadero views put a deep bronze spandrel between the doors
// and the arched steel sash. The reveal depth and frame sections are estimates.
function pavilionEntrance(w,m,solid){
  const radius=4.14,spring=5.18,rise=3.98,rail=4.18,doorHead=2.52;
  // Light visible through the recessed street doors from the bay.
  m.glazing.addDaylightOpening(w,-radius,radius,.052,doorHead,6,1,-2.07);
  // Approximate the clear portion of the arch seen through the bay windows.
  m.glazing.addDaylightOpening(w,-3.34,3.34,rail,7.54,8,3,-2.18);
  const bronze=solid('#352f28',.50),lip=solid('#54493b',.46),recess=solid('#28241f',.65);
  const head=x=>spring+rise*Math.sqrt(Math.max(0,1-(x/radius)**2));
  for(let j=0;j<24;j++){
    const a=-radius*Math.cos(j*Math.PI/24),b=-radius*Math.cos((j+1)*Math.PI/24);
    m.glazing.addPanel(w,[a,b],[rail,spring+rise],{head:[head(a),head(b)],
      columns:[a/radius*5,b/radius*5],rows:[0,5],depth:-2.18,
      filter:[.19,.30,.23],interiorGlow:.012});
  }
  for(let i=-5;i<=5;i++){
    const x=i*radius/5;
    w.box(bronze,x-.046,x+.046,rail,head(x),-2.20,-2.065);
  }
  for(const y of [rail,5.18,6.33,7.55,8.54]){
    const span=radius*Math.sqrt(1-(Math.max(0,y+.08-spring)/rise)**2);
    w.box(bronze,-span,span,y,y+.08,-2.21,-2.04);
  }
  w.box(bronze,-radius,radius,doorHead,rail,-2.23,-2.07);
  for(const y of [doorHead,doorHead+.19,rail-.16]){
    w.box(lip,-radius,radius,y,y+.075,-2.08,-1.99);
  }
  for(const x of [-1.46,0,1.46]){
    w.panel(recess,x-.60,x+.60,doorHead+.42,rail-.30,-2.064);
    w.panel(bronze,x-.52,x+.52,doorHead+.48,rail-.36,-2.058);
  }
  m.glazing.addPanel(w,[-radius,radius],[.052,doorHead],{columns:[0,6],rows:[0,1],
    depth:-2.07,filter:[.21,.23,.23],interiorGlow:.012});
  for(let i=-3;i<=3;i++){
    const x=i*radius/3;
    w.box(m.sash,x-.037,x+.037,.052,doorHead,-2.10,-2.00);
  }
  for(const x of [-.17,.17])w.box(lip,x-.024,x+.024,.86,1.53,-2.01,-1.92);
}

function pavilionFlag(batch,w,solid){
  // Narrow cloth billow and a sagging fly end, as in both street photographs.
  const red=solid('#af4945'),white=solid('#e4dfcd'),blue=solid('#354868');
  const pt=(u,v,lift=0)=>w.point(u*1.8,23.19-v*.96-u*.22+.06*Math.sin(u*6)*v,
    -1.59+u*.58+.125*Math.sin(u*11)+lift);
  for(let j=0;j<13;j++)for(let k=0;k<12;k++){
    const a=k/12,b=(k+1)/12,top=j/13,bottom=(j+1)/13;
    batch.quad(j<7 && k<5 ? blue : j%2 ? white : red,pt(a,top),pt(b,top),pt(b,bottom),pt(a,bottom));
  }
  for(let j=0;j<9;j++)for(let k=0;k<(j%2 ? 5 : 6);k++){
    const u=(k+.5+(j%2)*.5)/6*5/12,v=(j+.5)/9*7/13;
    batch.quad(white,pt(u-.008,v,.002),pt(u,v-.015,.002),pt(u+.008,v,.002),pt(u,v+.015,.002));
  }
}

function overlookBench(batch,m,site){
  const [x,z]=xy(site);
  // An open octagonal arc of backless seat slats follows each surveyed bench.
  for(let i=0;i<7;i++){
    const a=i*Math.PI/4+.32,b=a+Math.PI/4;
    const at=(angle,r,h)=>[x+r*Math.cos(angle),h,z+r*Math.sin(angle)];
    for(let j=0;j<4;j++){
      const r=.84+j*.107,outer=r+.094;
      batch.quad(m.wood,at(a,r,.48),at(b,r,.48),at(b,outer,.48),at(a,outer,.48));
      batch.quad(m.wood,at(a,outer,.48),at(b,outer,.48),at(b,outer,.425),at(a,outer,.425));
    }
    const [lx,,lz]=at(a,1.03,.05);
    turned(batch,m.iron,lx,lz,[[.052,.047],[.43,.047]],8);
  }
}

// The oblique elevation resolves a pale barrel, flanged foot, two hose
// outlets and a bonnet with a low nut. The cap sections are photo estimates.
function curbHydrant(batch,wall,solid){
  const [x,z]=xy(hydrant),w=wall([x,z],xy([hydrant[0]+1,hydrant[1]]));
  const paint=solid('#e6e8de',.53),seam=solid('#798583',.62);
  paint.emissive.set('#67716b');paint.emissiveIntensity=.22;
  turned(batch,paint,x,z,[[.052,.166],[.062,.187],[.105,.187],[.119,.156],
    [.17,.144],[.23,.132],[.45,.123],[.56,.139],[.625,.155],[.646,.166]],24);
  turned(batch,seam,x,z,[[.645,.168],[.658,.169]],24);
  turned(batch,paint,x,z,[[.657,.175],[.683,.175],[.696,.16],[.727,.154],
    [.759,.136],[.785,.103],[.799,.060],[.800,0]],24);
  turned(batch,paint,x,z,[[.795,.036],[.828,.036],[.838,.025],[.838,0]],5);
  for(const side of [-1,1]){
    const neck=[[.104,.081],[.151,.093],[.167,.093],[.175,.078],[.186,.091],
      [.209,.087],[.229,.051],[.229,0]];
    for(let j=1;j<neck.length;j++){
      const at=(section,k)=>w.point(side*section[0],.49+section[1]*Math.cos(k*Math.PI/8),
        section[1]*Math.sin(k*Math.PI/8));
      for(let k=0;k<16;k++)
        batch.quad(j===4?seam:paint,at(neck[j-1],k),at(neck[j-1],k+1),at(neck[j],k+1),at(neck[j],k));
    }
    const nut=(depth,k)=>w.point(side*depth,.49+.033*Math.cos(k*Math.PI/3),.033*Math.sin(k*Math.PI/3));
    for(let k=0;k<6;k++){
      batch.quad(paint,nut(.229,k),nut(.250,k),nut(.250,k+1),nut(.229,k+1));
      batch.triangle(paint,nut(.250,k),nut(.250,k+1),w.point(side*.250,.49,0));
    }
  }
}

// Two pairs visible in the Pacific Avenue aerial. Stations and the
// crossing offset are estimates fitted between the existing rail joins.
export const pierFivePalms=[[-230,-21.05],[-230,-30.98],[-201,-21.97],[-201,-31.96]].map(xy);

// Carry the neighbouring asphalt through the two joins. The inland lane
// reaches Pier 3 ten metres before the cycle lane. Fade the coarser
// aggregate separately at the two ends rather than across a straight seam.
function approachAsphalt(asphalt,aggregate){
  const mat=asphalt.clone();
  const [x,z]=xy([0,0]),[a,b]=xy([1,0]);
  mat.onBeforeCompile=shader=>{
    shader.uniforms.aggregate={value:aggregate};
    shader.uniforms.pierFrame={value:new THREE.Vector4(x,z,a-x,b-z)};
    shader.uniforms.northLight={value:new THREE.Color('#403b34').multiplyScalar(.72)};
    shader.vertexShader='uniform vec4 pierFrame; varying vec2 road; varying vec2 grainUV;\n'+
      shader.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        vec2 delta=position.xz-pierFrame.xy;
        road=vec2(dot(delta,pierFrame.zw),dot(delta,vec2(pierFrame.w,-pierFrame.z)));
        grainUV=uv*.105;
      `);
    shader.fragmentShader='uniform sampler2D aggregate; uniform vec3 northLight; varying vec2 road; varying vec2 grainUV;\n'+
      shader.fragmentShader.replace('#include <map_fragment>',`
        #include <map_fragment>
        float end=mix(-161.18,-151.,smoothstep(-23.,-20.,road.y));
        float blend=smoothstep(-235.,-223.,road.x)*(1.-smoothstep(end-13.,end,road.x));
        vec3 coarse=texture2D(aggregate,grainUV).rgb*vec3(.67,.66,.65);
        diffuseColor.rgb=mix(diffuseColor.rgb,coarse,blend*.68);
        totalEmissiveRadiance+=northLight*(1.-smoothstep(-235.,-220.,road.x));
      `);
  };
  return mat;
}

function pierFiveRoad(batch,ground,wall,solid,concrete,paint){
  const paving=palmMedianPaving(concrete,pierFivePalms,{left:-235,right:-161,near:-36,far:-18});
  const axis=wall(xy([-235,-27.7]),xy([-161.18,-30]));
  const {walk,cap,face}=promenadePaving(concrete,axis);
  walk.color.set('#d7d5cf');
  const groove=solid('#474749'),rail=solid('#aba79e',.34);
  const stripe=(a,b,width=.11)=>batch.strip(paint,[xy(a),xy(b)],width,-.058);
  // Keep both rail pairs continuous from Pier 3 to the Broadway approach.
  const track=(u,west)=>west ? -27.7-(u+235)*2.3/73.82 : -24.1-(u+235)*2.2/73.82;
  const trackBed=solid('#b9b2ac');
  trackBed.map=new THREE.TextureLoader().load(new URL('./textures/pier-31-setts.webp',import.meta.url).href);
  trackBed.map.colorSpace=THREE.SRGBColorSpace;
  trackBed.map.wrapS=trackBed.map.wrapT=THREE.RepeatWrapping;
  trackBed.map.repeat.setScalar(.42);
  trackBed.map.rotation=-Math.atan2(11,63.9);
  trackBed.map.anisotropy=8;
  trackBed.userData.groundTiling=true;
  const bed=(a,b,mat)=>ground.floor(mat,[[a,track(a,true)-1.95],[b,track(b,true)-1.95],
    [b,track(b,false)+1.95],[a,track(a,false)+1.95]].map(xy),-.04);
  bed(-235,-179.2,trackBed);
  bed(-179.2,-172.4,walk);
  bed(-172.4,-161.18,trackBed);
  for(const west of [false,true]){
    const w=wall(xy([-235,track(-235,west)]),xy([-161.18,track(-161.18,west)]));
    for(const d of [-.7175,.7175]){
      w.box(groove,0,w.length,-.049,-.033,d-.088,d+.088);
      w.box(rail,0,w.length,-.04,-.025,d-.035,d+.035);
    }
    beam(batch,groove,w.point(0,5.75,0),w.point(w.length,5.75,0),.018);
    // Taper the curbs at the north join. A flush strip crosses each
    // island at the offset refuge, without extending the walk polygons.
    const sign=west?-1:1,outer=west?5.5:5.25;
    const section=(u,width)=>[u,track(u,west)+sign*width];
    const a=west?-179.2:-185,b=west?-166:-172.4;
    for(const [l,r] of [[-235,a],[b,-161.18]]){
      // Round the traffic-side noses into the staggered refuge.
      // Share the arc with the curb face and the edge of the raised paving.
      const nose=l===b?l:r,dir=l===b?1:-1;
      const rim=inset=>{
        const radius=.78-inset;
        const arc=[];
        for(let j=0;j<=6;j++){
          const t=j*Math.PI/12;
          arc.push(section(nose+dir*(.78-radius*Math.cos(t)),outer-.78+radius*Math.sin(t)));
        }
        arc.push(section(dir>0?r:-232,outer-inset));
        return arc;
      };
      const outside=rim(0),inside=rim(.19);
      const ends=[section(nose,1.95),section(dir>0?r:l,1.95)];
      if(dir<0)ends.push(section(l,1.97));
      const ring=[...ends,...outside.slice().reverse()];
      ground.floor(paving,[...ends,...inside.slice().reverse()].map(xy),.065);
      // One continuous granite strip between concentric curves. Run
      // it to the joint at Pier 3 and taper it into the Pier 7 nose.
      const tip=dir<0?[ends.at(-1)]:[];
      ground.floor(cap,[ends[0],...outside,...tip,...inside.reverse()].map(xy),.065);
      for(let j=0;j<ring.length;j++){
        const curb=wall(xy(ring[j]),xy(ring[(j+1)%ring.length]));
        curb.panel(face,0,curb.length,-.076,.065);
      }
    }
    // Roll the last 60 cm of the refuge down to the actual lane
    // elevation. Share the slope with groundAt through ground.floor.
    const landing=(inside,outside,height)=>ground.floor(walk,
      [section(a-.78,inside),section(b+.78,inside),
        section(b+.78,outside),section(a-.78,outside)].map(xy),height);
    const lip=outer-.60;
    landing(1.95,lip,-.04);
    landing(lip,outer,(x,z)=>{
      const [u,v]=pierCoordinates(x,z);
      const t=THREE.MathUtils.clamp((sign*(v-track(u,west))-lip)/.60,0,1);
      return THREE.MathUtils.lerp(-.04,west?-.075:-.074,t);
    });
  }
  // OSM cycleway 913953321 bends past the parking bay. Keep it clear
  // of the parked car before returning to Pier 3's protected alignment.
  // Ease out of the parking lane with tangents parallel to both
  // straight runs. Use shared cross sections for paint and pavement.
  const bike=[[-235,-8.87],[-215.97,-9.17],[-192,-9.82],[-184.77,-10.01],
    [-177.77,-10.44],[-176.45,-10.58],[-165.4,-10.58]];
  for(let i=1;i<=12;i++){
    const t=i/12;
    bike.push([-165.4+9.4*t,-10.58+2.44*THREE.MathUtils.smoothstep(t,0,1)]);
  }
  bike.push([-151,-8.10]);
  const green=concrete.clone();
  green.map=new THREE.TextureLoader().load(new URL('./textures/transit-concrete.webp',import.meta.url).href);
  green.map.colorSpace=THREE.SRGBColorSpace;
  green.map.wrapS=green.map.wrapT=THREE.RepeatWrapping;
  green.map.repeat.setScalar(.5);
  green.map.anisotropy=4;
  green.color.set('#85ae82');
  // Keep a continuous hatch pitch through the bend. Stop the entire
  // buffer at the zebra, restarting on the other side of the stop bar.
  const bikeEdge=u=>{
    const i=bike.findIndex(([end])=>end>=u);
    const [a,v]=bike[i-1],[b,z]=bike[i];
    return v+(z-v)*(u-a)/(b-a);
  };
  for(const [start,end,north] of [[-234.78,-184.77,true],[-173.8,-151,false]]){
    for(let u=start;u+1.46<=end;u+=3.85){
      stripe([u,north?bikeEdge(u)-2.07:-13.55],[u+1.46,bikeEdge(u+1.46)-.98],.145);
    }
  }
  for(let i=1;i<bike.length;i++){
    const [a,v]=bike[i-1],[b,z]=bike[i];
    if(a===-184.77)continue;
    const ribbon=(mat,offset,half,y)=>batch.floor(mat,[
      [a,v+offset+half],[b,z+offset+half],[b,z+offset-half],[a,v+offset-half]].map(xy),y);
    for(const d of [-.98,.98])ribbon(paint,d,.055,-.058);
    if(a>=-192)ribbon(green,0,.93,-.067);
    if(a<-184.77)ribbon(paint,-2.07,.055,-.058);
  }
  stripe([-177.77,-13.55],[-151,-13.55]);
  stripe([-175.45,-13.55],[-175.45,-20.40],.32);
  // Pier 3 supplies the first dash at -157, before the cycleway join.
  for(let u=-233;u<-161;u+=8.4){
    const lane=-17-(u+161)*2/74;
    if(u+2.8<-185||u>-177.5)stripe([u,lane],[u+2.8,lane-.076]);
  }
  // Estimate the taper from the Broadway lane ends into two lanes past the island.
  // Follow the slanted curb to the crossing, keeping the zebra clear.
  const divider=u=>-37.98-(u+235)*2.32/73.82
    +1.8*(1-THREE.MathUtils.smoothstep(u,-235,-213));
  for(let u=-233;u+2.8<-173.6;u+=8)
    stripe([u,divider(u)],[u+2.8,divider(u+2.8)]);
  stripe([-165.6,divider(-165.6)],[-162.8,divider(-162.8)]);
  // The aerial shows an offset crossing through the track bed. Mark
  // the edges of the concrete refuge up to, but never over, each rail.
  for(const u of [-179.2,-172.4]){
    const lo=track(u,true),hi=track(u,false);
    for(const [a,b] of [[lo-1.95,lo-.82],[lo-.61,lo+.61],
      [lo+.82,hi-.82],[hi-.61,hi+.61],[hi+.82,hi+1.95]])
      batch.strip(paint,[xy([u,a]),xy([u,b])],.14,-.032);
  }
  // Continue from the toe of the east curb cut across the whole
  // cycle track to the median. Clear the flared sides of the ramp.
  for(let j=0;j<9;j++){
    const v=-8.89-j*1.41;
    stripe([-184.77,v],[-177.77,v],.5);
  }
  for(let j=0;j<7;j++){
    // West ramp toe is at -42.18 m on the north edge. Keep paint
    // between that line and the flush refuge beside the palm island.
    const westV=-35.58-j;
    stripe([-173.24,westV],[-166.24,westV],.5);
  }
}

// Anchor the deep vault shadow to the paving. The map is white beyond
// the two wings, including the quay and the parking bay. UVs are (X,-Z).
function apronShade(){
  const canvas=document.createElement('canvas');
  canvas.width=2048;canvas.height=768;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='white';
  ctx.fillRect(0,0,2048,768);
  ctx.setTransform(2048/70,0,0,32,1024,128);
  const shade=ctx.createLinearGradient(0,-1.35,0,2.25);
  for(const [d,c] of [[0,'#ffffff'],[.38,'#c7c6c6'],[.65,'#777777'],[1,'#292929']])
    shade.addColorStop(d,c);
  ctx.fillStyle=shade;
  ctx.fillRect(-4.94,-1.35,9.88,3.6);
  ctx.lineJoin='round';
  for(const sign of [-1,1]){
    ctx.beginPath();
    for(const [u,v] of [[33.06,-.06],[sign<0?12.1:13.1,-.06],[11.55,-.71],
      [7.16,-.71],[7.16,-.16],[4.86,-.16],[4.14,2.1]])ctx.lineTo(sign*u,v);
    for(const [width,alpha] of [[1.78,.10],[.87,.17],[.36,.31],[.12,.47]]){
      ctx.strokeStyle='rgba(0,0,0,'+alpha+')';ctx.lineWidth=width;ctx.stroke();
    }
  }
  const [x,z]=xy([center,frontV]),[u,v]=xy([center+1,frontV-.006]);
  const a=u-x,b=v-z,scale=Math.hypot(a,b);
  // Extend the apron shade around the two stepped waterfront walls.
  // Project the same footprint used for walking into the porch basis.
  ctx.beginPath();
  for(const site of [street.at(-2),...rear.slice().reverse(),street[3]]){
    const [px,pz]=xy(site);
    ctx.lineTo(((px-x)*a+(pz-z)*b)/scale,((px-x)*b-(pz-z)*a)/scale);
  }
  for(const [width,alpha] of [[3.1,.075],[1.6,.11],[.81,.16],[.36,.24],[.16,.36]]){
    ctx.strokeStyle='rgba(0,0,0,'+alpha+')';ctx.lineWidth=width;ctx.stroke();
  }
  // A deeper shadow falls across the lower screen, ending under
  // the projecting rafters. Fade the two shoulders onto the same slab.
  const under=ctx.createLinearGradient(0,10.68,0,12.54);
  under.addColorStop(0,'rgba(25,30,41,.55)');
  under.addColorStop(.65,'rgba(32,37,43,.23)');
  under.addColorStop(1,'rgba(32,37,43,0)');
  ctx.fillStyle=under;
  ctx.fillRect(-12.1,10.68,25.2,1.86);
  const map=new THREE.CanvasTexture(canvas);
  map.matrixAutoUpdate=false;
  map.matrix.set(a/(70*scale),-b/(70*scale),.5-(a*x+b*z)/(70*scale),
    -b/(24*scale),-a/(24*scale),5/6+(b*x-a*z)/(24*scale),0,0,1);
  map.anisotropy=4;
  return map;
}

export function buildPierFive(batch,ground,wall,solid,parent,glass,concrete,asphalt,buildings,project){
  const m={stucco:solid('#d9d8d4'),trim:solid('#ebe6dc'),reveal:solid('#a8a49d'),roof:solid('#83817a'),
    iron:solid('#425052',.48),sash:solid('#343c3d'),lamp:solid('#ebe5d7'),glass:glass.clone(),
    smoke:solid('#2e3938',.40),shutter:solid('#998e84'),wood:solid('#936e50')};
  const bounds=[reflectionBox([[-151,1.46],[-73,.9],[-73,13],[-151,11]].map(xy),11.8)];
  for(const b of buildings){
    if(b.part || !b.p.length)continue;
    const [u,v]=pierCoordinates(...project(b.p[0]));
    if(v<0 && Math.hypot(u-center,v-frontV)<210)bounds.push(reflectionBox(b.p.map(project),b.h));
  }
  m.glazing=new CurtainWallGlazing(bounds,{steelSash:true,waterLevel:-2.2});
  m.glass.color.set('#222924');m.glass.reflectivity=.10;

  m.fascia=solid('#413637',.54);
  m.aluminum=solid('#a5adb1',.39);
  m.stucco.emissive.set('#aaa9a5');m.stucco.emissiveIntensity=.52;
  m.trim.emissive.set('#b8b5aa');m.trim.emissiveIntensity=.47;
  const floor=(mat,ring,h)=>ground.floor(mat,ring.map(xy),h);
  const eastV=u=>-5.65-(u+235)*.23/84;
  floor(concrete,[[-158,-53],[-235,-50],[-235,3],[-158,3]],-.15);
  // Keep the existing grade. Align the slab joints to the long sides
  // of the bulkhead instead of running the world grid through the quay.
  const texture=(url,scale)=>{
    const map=new THREE.TextureLoader().load(url);
    map.wrapS=map.wrapT=THREE.RepeatWrapping;
    map.repeat.setScalar(scale);
    map.colorSpace=THREE.SRGBColorSpace;
    map.anisotropy=8;
    return map;
  };
  const apron=concrete.clone();
  apron.map=texture(new URL('./textures/ferry-promenade-concrete.webp',import.meta.url).href,.17);
  const aggregate=texture(new URL('./textures/herb-caen-asphalt.webp',import.meta.url).href,1);
  const roadway=approachAsphalt(asphalt,aggregate);
  apron.aoMap=apronShade();
  apron.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <aomap_fragment>',
      `#include <aomap_fragment>
       #ifdef USE_AOMAP
         reflectedLight.directDiffuse*=mix(vec3(.13,.15,.18),vec3(1.),ambientOcclusion);
       #endif`);
  };
  floor(apron,[[-151,eastV(-151)],[-235,eastV(-235)],...shore.slice().reverse()],.051);
  const joint=solid('#877f75');
  // A 22 mm joint is below the polygon cleaner's 40 mm threshold.
  const score=(a,b,from=.055,to=from)=>{
    const seam=wall(xy(a),xy(b));
    batch.quad(joint,seam.point(0,from,-.011),seam.point(0,from,.011),
      seam.point(seam.length,to,.011),seam.point(seam.length,to,-.011));
  };
  const joints=Array.from({length:28},(_,i)=>-233.5+3*i);
  for(const u of joints){
    score([u,eastV(u)],[u,frontV-.006*(u-center)]);
    if(u< -161)score([u,u< -211.79?17.84:13.36],[u,u< -204.43?21.55:19.32]);
  }
  for(const v of [-3.65,-1.55,.55])score([-235,v+.20],[-151,v]);
  for(const v of [15.18,17.26])score([-211.76,v+.32],[-161.10,v]);
  score([-235,19.79],[-204.43,19.64]);
  // The parking lane now meets the Pier 7 carriageway at road grade.
  // Continue Pier 3's lighter cycle apron up to the parking bay.
  // Split the pavement under the stripe, keeping one collision plane.
  const {lane}=promenadeAsphalt(asphalt);
  const split=[-177.77,THREE.MathUtils.lerp(-5.63,-5.86,(235-177.77)/84)];
  ground.register([[-151,-5.86],[-235,-5.63],[-235,-20.6],[-161,-22.18],[-151,-22]].map(xy),-.074);
  batch.floor(roadway,[[-151,-13.55],[-177.77,-13.55],split,
    [-235,-5.63],[-235,-20.6],[-161,-22.18],[-151,-22]].map(xy),-.074);
  batch.floor(lane,[[-151,-5.86],split,[-177.77,-13.55],[-151,-13.55]].map(xy),-.074);
  // Continue both lanes under the track bed to the west curb. Rise
  // behind it to the surveyed block without adding a new walking area.
  floor(roadway,[[-235,-20.6],[-161.18,-22.18],[-161.18,-45.1],[-235,-42.7]],-.075);
  const westV=u=>-42.7-(u+235)*2.4/74;
  const inland=promenadePaving(concrete,wall(xy([-161,-45.1]),xy([-235,-42.7])));
  inland.walk.color.set('#e9e6de');
  floor(inland.walk,[[-235,-42.7],[-161,-45.1],[-161,-49],[-235,-49]],.045);
  batch.floor(inland.walk,[[-235,-49],[-161,-49],[-161,-53],[-235,-56]].map(xy),
    (x,z)=>.045+(-pierCoordinates(x,z)[1]-49)*1.175/7);
  // Roll the curb face into the drainage strip. Terminate the
  // sections at the same stations as the ramp lips on both sides.
  const roadMark=solid('#dacfb7'),redCurb=solid('#a95449'),blueCurb=solid('#5184a7');
  const gutter=concrete.clone();
  gutter.map=apron.map;
  gutter.color.set('#9a9894');
  function curbRun(line,sign,level,a,b,stone){
    const edge=wall(xy([b,line(b)]),xy([a,line(a)]));
    const profile=[[-.08,.19],[level-.008,.19],[level+.006,.17],[level+.006,-.035],
      [level-.004,-.064],[level-.028,-.078],[-.059,-.078],[-.069,-.18],
      [-.069,-.32],[-.074,-.37]].map(([y,d])=>[y,sign*d]);
    corniceMoulding(batch,edge,[[0,0],[edge.length,0]],profile,
      [m.reveal,stone,stone,stone,stone,stone,gutter,gutter,gutter,m.reveal]);
    return edge;
  }
  // Break the curb at the start of each curved return. The widths and
  // tangent runs at Pacific are estimates within the existing road bed.
  const eastCut=[-184.77,-177.77],westCut=[-173.24,-166.24],turn=.54;
  const curb=curbRun(eastV,1,.051,-235,eastCut[0]-turn,m.trim);
  curbRun(eastV,1,.051,eastCut[1]+turn,-174.30,m.trim);
  curbRun(eastV,1,.051,-174.30,-166.80,blueCurb);
  curbRun(eastV,1,.051,-166.80,-161.20,redCurb);
  curbRun(eastV,1,.051,-161.20,-151,m.trim);
  curbRun(westV,-1,.045,-235,westCut[0]-turn,inland.cap);
  curbRun(westV,-1,.045,westCut[1]+turn,-161,inland.cap);
  // Sloping concrete lips meet the staggered crossing on the road side
  // of both curb lines. The original promenade stays level throughout.
  for(const [[l,r],line,sign,height,road] of [[eastCut,eastV,-1,.051,-.074],[westCut,westV,1,.045,-.075]]){
    const run=2.52;
    const lip=(u,d)=>[u,line(u)+sign*d];
    const slope=(x,z)=>{
      const [u,v]=pierCoordinates(x,z);
      return height+(road-height)*sign*(v-line(u))/run;
    };
    // The curb top and the ramp share one plane, including the flares.
    // Sweep the exposed face down to the asphalt along the same curve.
    const side=(u,dir)=>{
      const edge=[],inside=[];
      // Start at the projecting nose of the straight curb. Turn both
      // edges together so the stone keeps its width around the bend.
      const radius=turn+.078;
      for(let i=0;i<=6;i++){
        const angle=i*Math.PI/12;
        const rim=(r)=>lip(u+dir*(r*Math.sin(angle)-turn),radius-r*Math.cos(angle));
        edge.push(rim(turn));
        inside.push(rim(radius+.112*(1-Math.cos(angle))));
      }
      edge.push(lip(u+dir*.65,run));
      inside.push(lip(u+dir*.84,run));
      floor(sign<0?m.trim:inland.cap,[...edge,...inside.slice().reverse()],slope);
      const point=(site,h)=>{const [x,z]=xy(site);return [x,h??slope(x,z),z]};
      for(let i=1;i<edge.length;i++){
        const a=edge[i-1],b=edge[i];
        const lo=point(a,road);
        if(i===edge.length-1)batch.triangle(m.reveal,point(a),point(b),lo);
        else batch.quad(m.reveal,point(a),point(b),point(b,road),lo);
      }
      return inside;
    };
    const left=side(l,1),right=side(r,-1);
    floor(sign<0?apron:inland.walk,[...left,...right.reverse()],slope);
    for(const u of joints){
      if(u>l+.84&&u<r-.84)score(lip(u,0),lip(u,run),height+.004,road+.004);
    }
  }
  // The inset parking bay is pale pavement with a blue curb and wheelchair marking.
  const stall=wall(xy([-174.3,-6.0]),xy([-173.3,-6.0]));
  // Follow the actual curb skew. Meet the gutter at the inner edge,
  // then taper the concrete to the asphalt ahead of the cycle stripe.
  // Keep the established parking grade under the wheels and sign.
  const bayEdge=u=>[u,eastV(u)-.37];
  const bayLine=u=>[u,eastV(u)-.55];
  const parkingSlope=(a,b,c,d,y0,y1)=>{
    const at=([u,v],h)=>{const [x,z]=xy([u,v]);return [x,h,z]};
    batch.quad(gutter,at(a,y0),at(b,y0),at(c,y1),at(d,y1));
  };
  const l=-174.3,r=-165.4;
  // Taper the two ends back to road grade as well. The slab no longer
  // leaves an open vertical edge against the asphalt at either end.
  const bevel=.14;
  floor(apron,[bayLine(l+bevel),bayLine(r-bevel),[r-bevel,-9.33],[l+bevel,-9.33]],-.064);
  parkingSlope(bayEdge(l),bayEdge(r),bayLine(r-bevel),bayLine(l+bevel),-.074,-.064);
  parkingSlope([l+bevel,-9.33],[r-bevel,-9.33],[r,-9.47],[l,-9.47],-.064,-.074);
  for(const [end,inner] of [[l,l+bevel],[r,r-bevel]])
    parkingSlope(bayEdge(end),[end,-9.47],[inner,-9.33],bayLine(inner),-.074,-.064);
  for(const u of [l+2.97,r-2.97])score(bayLine(u),[u,-9.33],-.061);
  const ink=solid('#628bab');
  const mark=(a,b,width)=>batch.strip(ink,[a,b].map(([u,v])=>xy([u,v])),width,-.056);
  const signU=-166.55,signV=-7.64;
  const circle=(a,r)=>[signU+r*Math.cos(a),signV+r*Math.sin(a)];
  for(let j=0;j<18;j++)mark(circle(1.08+j*.27,.45),circle(1.08+(j+1)*.27,.45),.078);
  mark([signU-.13,signV+.67],[signU+.02,signV+.12],.09);
  mark([signU+.02,signV+.12],[signU+.48,signV+.12],.09);
  mark([signU+.48,signV+.12],[signU+.70,signV-.34],.09);
  batch.floor(ink,Array.from({length:12},(_,i)=>xy([signU-.18+.12*Math.cos(i*Math.PI/6),
    signV+.84+.12*Math.sin(i*Math.PI/6)])),-.056);
  stall.box(m.iron,.2,.26,-.064,2.47,-.02,.035);
  stall.box(m.trim,.02,.45,1.73,2.42,-.035,.06);
  stall.panel(ink,.05,.42,1.96,2.38,.067);
  facadeLettering(parent,stall,'P',.235,2.17,.073,.21,.25,'#e5e9e9','Arial');
  const parked=makeCar(5,{kind:'suv',color:'#948b78',parked:true}).obj;
  const [carX,carZ]=xy([-169.8,-7.47]);
  parked.position.set(carX,-.063,carZ);
  parked.rotation.y=Math.atan2(curb.tx,curb.tz);
  parent.add(parked);
  pierFiveRoad(batch,ground,wall,solid,concrete,roadMark);
  const front=wall(xy([center,frontV]),xy([center+1,frontV-.006]));
  // Facade-scale plaster grain and shade under the projecting west cornice.
  const plaster=m.stucco.clone();
  const finish=new THREE.TextureLoader().load(new URL('./textures/pier-five-pavilion-stucco.webp',import.meta.url).href);
  finish.colorSpace=THREE.SRGBColorSpace;
  finish.anisotropy=4;
  finish.repeat.set(1/27,1/17.4);
  finish.offset.x=(13-front.origin[0]*front.tx-front.origin[1]*front.tz)/27;
  plaster.map=finish;
  plaster.color.set('#b5b6bc');
  plaster.emissiveMap=finish;
  plaster.emissiveIntensity=.32;
  plaster.userData={wallTiling:true,wallBasis:[front.tx,front.tz]};
  const stone=solid('#deddd9'),shadow=solid('#726f6b');
  stone.emissive.set('#888682');stone.emissiveIntensity=.24;
  buildPierPavilion(batch,front,parent,{...m,stucco:plaster,trim:stone,reveal:shadow,baseStone:solid('#949398')},5);
  pavilionFlag(batch,front,solid);
  pavilionEntrance(front,m,solid);
  for(const x of [-6.43,6.43])facadeLettering(parent,front,'PIER 5',x,2.25,.15,.65,.24,'#e8e2cc','Arial');
  const cast=solid('#8e8980',.47);
  const patina=new THREE.TextureLoader().load(new URL('./textures/pier-39-cast-metal.webp',import.meta.url).href);
  patina.colorSpace=THREE.SRGBColorSpace;
  patina.wrapS=patina.wrapT=THREE.RepeatWrapping;
  patina.repeat.setScalar(1.5);
  cast.map=patina;cast.userData.wallTiling=true;
  // Flared foot, narrow waist and rolled collar follow the cast-iron silhouette.
  for(const site of guardSites){
    const [x,z]=xy(site);
    turned(batch,cast,x,z,[[.049,.30],[.063,.32],[.101,.31],[.13,.284],
      [.22,.236],[.32,.171],[.41,.135],[.51,.125],[.54,.139],
      [.598,.138],[.615,.122],[.63,.062],[.63,0]],24);
  }
  const grain=new THREE.TextureLoader().load(new URL('./textures/pier-29-cast-concrete.webp',import.meta.url).href);
  grain.wrapS=grain.wrapT=THREE.RepeatWrapping;
  grain.repeat.set(.31,.38);
  grain.colorSpace=THREE.SRGBColorSpace;
  const stucco=m.stucco.clone();
  stucco.map=grain;
  stucco.userData={wallTiling:true,wallBasis:[front.tx,front.tz]};
  stucco.color.set('#cccbd0');
  stucco.emissive.set('#d2d1d2');
  stucco.emissiveMap=grain;
  stucco.emissiveIntensity=.28;
  // The deep fascia shades the full run of both wings, beyond the
  // shadow camera. Use elevation so the falloff turns both corners.
  stucco.onBeforeCompile=shader=>{
    shader.vertexShader='varying float elevation;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\n elevation=position.y;');
    shader.fragmentShader='varying float elevation;\n'+shader.fragmentShader.replace(
      '#include <map_fragment>',`#include <map_fragment>
        float base=mix(.53,1.,smoothstep(.04,.52,elevation));
        float ledge=smoothstep(6.68,7.04,elevation)*(1.-step(7.04,elevation));
        float hood=smoothstep(9.24,10.65,elevation)*(1.-step(10.81,elevation));
        diffuseColor.rgb=mix(diffuse, diffuseColor.rgb, .55)*base*(1.-.46*ledge-.77*hood);`);
  };
  const wings={...m,stucco,trim:stone,jamb:solid('#665d55'),vault:solid('#2b2629'),
    paint:solid('#716650'),linen:solid('#c6ccc0')};
  wing(batch,front,wings,-33.06,-22.55,'fixed');
  wing(batch,front,wings,-22.55,-12.10,'fixed');
  wing(batch,front,wings,13.10,23.1,'entry');
  wing(batch,front,wings,23.1,33.06,'rail');
  wingTrim(front,wings,-33.06,-12.10,[[-33.06,-31.58],[-23.4,-21.7],[-13.62,-12.1]]);
  wingTrim(front,wings,13.10,33.06,[[13.1,14.42],[22.01,24.15],[31.76,33.22]]);
  wingCrown(batch,front,wings,-33.06,-12.10);
  const ring=[[-161.26,2.48],[-161.1,13.36],[-211.79,13.67],[-211.70,17.84],
    [-227.23,17.91],[-227.38,2.87]];
  // Stop the flat deck at the stepped infill instead of slicing through
  // its clerestory. Use the same wall basis for the notch and the glazing.
  const bay=wall(xy(ring[1]),xy(ring[2]));
  // Align the grain with each wall and soften the bay-side light.
  const bayStucco=stucco.clone();
  bayStucco.userData={wallTiling:true,wallBasis:[bay.tx,bay.tz]};
  bayStucco.color.set('#d4d3cf');
  bayStucco.emissive.set('#b6b3bc');
  bayStucco.emissiveIntensity=.32;
  // Shade the foot of the two long stucco walls and the parapet reveal
  // even outside the shadow camera. Keep the sides on their own UV axes.
  const shadeWall=shader=>{
    shader.vertexShader='varying float wallHeight;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\nwallHeight=position.y;');
    shader.fragmentShader='varying float wallHeight;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      float y = wallHeight;
      outgoingLight *= (.5+.5*smoothstep(.5,1.58,y))*(1.-.45*smoothstep(11.1,11.52,y));
      #include <opaque_fragment>`);
  };
  bayStucco.onBeforeCompile=shadeWall;
  // Light through the two short returns breaks up the window banks
  // nearest the corners, without brightening the solid central piers.
  for(const [i,offsets] of [[0,[0]],[4,[-3.96,0,3.96]]]){
    const end=wall(xy(ring[i]),xy(ring[i+1]));
    for(const offset of offsets){
      const x=end.length/2+offset;
      m.glazing.addDaylightOpening(end,x-.98,x+.98,.75,4.95,4,6,-.46);
    }
  }
  const lining=solid('#232129');
  lining.emissive.set('#292526');
  const waterfront={...wings,trim:m.trim,stucco:bayStucco,lining,outer:bayReflection(bay,m)};
  const membrane=new THREE.TextureLoader().load(new URL('./textures/observatory-roof-membrane.webp',import.meta.url).href);
  membrane.colorSpace=THREE.SRGBColorSpace;
  membrane.wrapS=membrane.wrapT=THREE.RepeatWrapping;
  membrane.repeat.setScalar(.14);
  m.roof.map=membrane;
  m.roof.userData.groundTiling=true;
  m.roof.color.set('#c1c5c6');
  const notch=[[bayStart,0],[bayStart,bayRoofBack+.11],[bayEnd,bayRoofBack+.11],[bayEnd,0]].map(([x,d])=>{
    const [u,,v]=bay.point(x,0,d);
    return [u,v];
  });
  batch.floor(m.roof,[...ring.slice(0,2).map(xy),...notch,...ring.slice(2).map(xy)],11.63);
  roofPlant(batch,bay,m,solid);
  for(let i=1;i<ring.length;i++){
    const w=wall(xy(ring[i-1]),xy(ring[i])),len=w.length;
    if(i===1 || i===5){
      // Turn the shaded plaster and grain with the street-facing returns.
      const side={...wings,stucco:stucco.clone()};
      side.stucco.onBeforeCompile=stucco.onBeforeCompile;
      side.stucco.userData.wallBasis=[w.tx,w.tz];
      wing(batch,w,side,0,len,i===1?'end':'north');
      wingTrim(w,side,0,len,[[0,1.69],[len-1.69,len]]);
      // Carry the street cornice around both south corners in a single
      // run. The short return ends before the escape in the Pier 7 view.
      if(i===1)wingCrown(batch,front,wings,13.1,33.06,w,bay);
    }else if(i===2){
      bayWing(w,waterfront,0,bayStart,4,{service:true});
      // Keep the low return within the existing 105 mm sill projection.
      wingTrim(w,waterfront,0,1.21,[[0,1.21]],.10);
      bayPavilion(batch,w,waterfront);
      bayWing(w,waterfront,bayEnd,len,1);
    }else{
      const finish=bayStucco.clone();
      finish.onBeforeCompile=shadeWall;
      finish.userData.wallBasis=[w.tx,w.tz];
      const side={...waterfront,stucco:finish};
      bayWing(w,side,0,len,i===3?1:3,{corner:i===4});
      if(i===4){
        // Carry the stepped end cornice and corner courses onto the bay.
        wingTrim(w,side,len-1,len,[[len-1,len]]);
        wingCrown(batch,w,side,len-1,len,wall(xy(ring[4]),xy(ring[5])));
      }
    }
  }
  // Port district survey §7 p.138: reinforced concrete deck, pile caps
  // and piles. Estimate the support pitch from the three round overlooks.
  const pile=solid('#706b61'),cap=solid('#857f74'),shade=solid('#262729');
  for(const finish of [pile,cap]){
    finish.map=grain;
    finish.userData.wallTiling=true;
  }
  batch.floor(shade,[...shore,[-235,15],[-151.78,15]].map(xy),-.52);
  for(const [a,b,count] of [[8,28,10],[29,30,7]]){
    const edge=wall(xy(shore[a]),xy(shore[b]));
    edge.box(shade,0,edge.length,-2.45,-.51,-3.1,-2.95);
    for(let i=0;i<count;i++){
      const x=(i+.5)*edge.length/count;
      // Taper the transverse pile caps into the continuous edge beam.
      // Keep the bearing above high water and the toe behind the fascia.
      const section=[[-.85,-.52],[.85,-.52],[.85,-.91],[.42,-1.28],
        [-.42,-1.28],[-.85,-.91]];
      const bearing=(j,d)=>edge.point(x+section[j][0],section[j][1],d);
      for(let j=0;j<section.length;j++){
        const k=(j+1)%section.length;
        batch.quad(j===3?shade:cap,bearing(j,-3.12),bearing(k,-3.12),bearing(k,-.33),bearing(j,-.33));
        if(j>0&&k>0)batch.triangle(cap,bearing(0,-.33),bearing(j,-.33),bearing(k,-.33));
      }
      edge.box(pile,x-.30,x+.30,-2.5,-1.27,-1.12,-.52);
    }
  }
  // The curved overlooks project beyond the straight edge beams.
  for(const [i,[u,v]] of seats.entries()){
    const [x,z]=xy([u,v+1.3]);
    const radius=[2.63,1.76,2.79][i];
    turned(batch,pile,x,z,[[-2.5,.46],[-1.42,.46],[-1.28,.66],[-1.23,.86],
      [-.92,radius],[-.50,radius]],24);
  }
  // A continuous pale edge beam is visible even on the shaded side.
  // Miter the concrete around the overlooks with shared section rings.
  // The walking surface remains at .051 and the rail stays on its axis.
  const concreteFace=bayStucco.clone();
  concreteFace.userData={wallTiling:true,wallBasis:[bay.tx,bay.tz]};
  concreteFace.color.set('#b9b0a1');
  concreteFace.emissive.set('#a79f91');
  concreteFace.emissiveIntensity=.21;
  const edges=shore.slice(1).map((p,i)=>wall(xy(shore[i]),xy(p)));
  const profile=[[-.18,.045],[-.17,.055],[.018,.055],[.06,.021],[.06,-.105],
    [.042,-.13],[.042,-.81],[-.025,-.92],[-.16,-.92],[-.16,-1.02],[-.79,-1.02],[-.79,-.47]];
  const faces=[cap,concreteFace,m.trim,m.trim,cap,concreteFace,cap,shade,shade,shade,shade];
  const sections=shore.map((site,i)=>{
    const [x,z]=xy(site),a=edges[i-1]??edges[0],b=edges[i]??edges.at(-1);
    const scale=1/(1+a.tx*b.tx+a.tz*b.tz);
    return profile.map(([d,y])=>[x-d*(a.tz+b.tz)*scale,y,z+d*(a.tx+b.tx)*scale]);
  });
  const ends=THREE.ShapeUtils.triangulateShape(profile.map(p=>new THREE.Vector2(...p)),[]);
  for(const end of [sections[0],sections.at(-1)]){
    for(const tri of ends)batch.triangle(cap,...tri.map(j=>end[j]));
  }
  for(const [i,w] of edges.entries()){
    const len=w.length,a=sections[i],b=sections[i+1];
    faces.forEach((mat,j)=>batch.quad(mat,a[j],a[j+1],b[j+1],b[j]));
    w.box(m.wood,0,len,1.08,1.14,-.062,.062);
    w.box(m.iron,0,len,.15,.20,-.04,.04);
    const pickets=Math.ceil(len/.14);
    for(let j=0;j<pickets;j++)w.box(m.iron,j*len/pickets,j*len/pickets+(j%12===0?.045:.017),.16,1.08,-.014,.014);
  }
  for(const site of seats)overlookBench(batch,m,site);
  const lampPaint=solid('#7296a3',.46);
  for(const site of lampSites){
    const [x,z]=xy(site);
    turned(batch,lampPaint,x,z,[[.05,.16],[.26,.17],[.31,.13],[.73,.10],[5.70,.064],[5.85,.16]],12);
    turned(batch,m.lamp,x,z,[[5.82,.11],[5.94,.20],[6.15,.19],[6.23,.08]],12);
    turned(batch,m.iron,x,z,[[6.20,.18],[6.30,.09],[6.39,.023]],12);
  }
  curbHydrant(batch,wall,solid);
  m.glazing.finish(parent,'Pier 5 bulkhead glazing');
  streetLamp(batch,wall,m,-186.6,-32.94,9.2);
}
