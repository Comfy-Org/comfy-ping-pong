// Broadway at the Embarcadero. Local metres from OSM ways 32016321 (building),
// 43008440 (shore), 196831110 / 196831122 (crossings) and 659132373 (promenade).
// Heights and trim follow Michael Rivera’s 2012 street photograph and the 2025
// SF Legacy Business application, pp. 10–13. The restaurant closed in 2025.
import {warningPanel} from './CurbWarnings.js';
import * as THREE from 'three';
import { pierCoordinates, pierPoint as xy, reflectionBox } from './PierOne.js';
import { beam, parkBench, turned } from './WaterfrontFixtures.js';
import { allowFootprint } from './WalkableFootprint.js';
import { CurtainWallGlazing } from './CurtainWallGlazing.js';
import { broadwayStorefront, broadwayEnds, broadwayTerrace, broadwayRoof, broadwayWindowBacking } from './BroadwayStorefront.js';
import { arcadePaving, buildBroadwayCorner, commonsKey, pierSevenBank } from './BroadwayCorner.js';
import { GroundSunMask } from './GroundSunMask.js';
import { makeCar } from '../vehicles/Cars.js';

const footprint=[[-356.64,3.35],[-356.64,16.33],[-347.3,16.32],[-347.3,24.54],
  [-331.97,24.54],[-331.96,16.22],[-323.96,16.28],[-323.95,3.29]];
const shore=[[-262.69,14.65],[-317.84,15.5],[-317.87,19.25],[-329.19,19.54],
  [-329.03,24.54],[-331.7,25.9],[-334.19,26.79],[-336.82,27.35],[-336.76,28.18],
  [-343.7,28.4],[-343.65,27.5],[-351.69,25.91],[-351.73,20.22],[-364.49,20.66],
  [-364.62,16.69],[-373.5,16.85]];
const curb=u=>-5.52-(u+263)*.016;
// Use the apron edge at both ends of the Pier 7 bend.
const pierSevenCurb=u=>-5.52-(u+263)*.13/28;
const roadHeight=u=>-.09+.016*THREE.MathUtils.clamp((u+261)/26,0,1);
const rect=(a,b,v,w)=>[[a,v],[b,v],[b,w],[a,w]];
const quayOrigin=xy([-572.18,-56]),along=xy([-571.18,-56]),out=xy([-572.18,-55]);
const quayU=([x,,z])=>(x-quayOrigin[0])*(along[0]-quayOrigin[0])+(z-quayOrigin[1])*(along[1]-quayOrigin[1]);
const quayV=([x,,z])=>(x-quayOrigin[0])*(out[0]-quayOrigin[0])+(z-quayOrigin[1])*(out[1]-quayOrigin[1]);
// Cut the coarse hillside only under the paved approach. Carry the grade
// back to the face of the existing block so it does not crest at the ramp.
export const broadwayTerrainCuts=[
  [quayU,p=>337.18-quayU(p),quayV,p=>96-quayV(p)],
  // The terrain also crests through the forecourt behind the rear
  // apron. Stop under the plinth, between the same two end stations.
  [p=>quayU(p)-11.09,p=>86.18-quayU(p),p=>-quayV(p),p=>quayV(p)+7+.22*quayU(p)],
  // At the south join, the same coarse cell rises through the road
  // on the Pier 5 side. Stop the cut at its existing inland pavement.
  [p=>quayU(p)-337.18,p=>411.18-quayU(p),p=>quayV(p)-6,p=>51-quayV(p)],
  [p=>quayU(p)-183.18,p=>260.18-quayU(p),p=>quayV(p)+22,p=>-quayV(p)],
];
// Keep the front sidewalk and both public bayside pockets in one polygon.
const promenadeWalk=[[-260.8,curb(-260.8)],[-374,curb(-374)],[-374,16.82],[-364.62,16.69],
  [-364.49,20.66],[-357.25,20.42],[-357.25,3.35],[-305.5,3.29],[-305.5,15.31],
  [-262.69,14.65],[-260.8,14.65]];
const southCross=[[-330.75,-1.22],[-330.72,-7.51],[-330.83,-14.54],[-330.97,-21.97],[-330.99,-24.2],[-331.1,-28.28],[-331.2,-35.4],[-331.34,-44.56]];
const northCross=[[-357.96,-.74],[-358.08,-5.93],[-358.15,-9.09],[-358.37,-17.86],[-358.48,-23.66],[-358.72,-34.66],[-358.7,-40.64],[-358.73,-42.88]];
// Landing centres and inland curb lines shared by the ramps and
// their paint. The north return has only a short flare beside Broadway.
const northPads={east:-358.04,west:-359.29,limit:-40.75};
const southPads={east:-330.75,west:-331.34,limit:-42.7};
// Use the same landings and grade for the ramp, its flares and the stripes.
const broadwayRamps=[{u:-357.25,v:-43.08,dir:1,pad:northPads},{u:-337,v:-45.89,dir:-1,pad:southPads}];
const broadwayRampRun=1.55, broadwayRampSkew=.215;
const rampGrade=(u,dir)=>(x,z)=>.045-.13*dir*(pierCoordinates(x,z)[0]-u)/broadwayRampRun;
const westWalk=[[-373,-42.5],[-358.73,-42.88],[-346.11,-44.87],[-336.7,-45.89],[-331.34,-44.56],[-313,-44.83]];
const platforms=[
  [[-364.48,-17.69],[-364.49,-16.47],[-387.29,-16.04],[-387.41,-19.51],[-364.5,-19.93]],
  [[-326.81,-28.46],[-326.77,-27.53],[-302.41,-28.11],[-302.53,-30.97],[-326.88,-30.4]],
];
const seats=[[-290.02,13.09],[-290,12.38],[-292.77,13.12],[-292.73,12.32],
  [-280.73,12.76],[-280.83,12.13],[-283.60,12.88],[-283.56,12.07],[-274.60,11.89],
  [-274.63,12.69],[-271.87,11.95],[-271.77,12.58]];
const pots=[-354.8,-345.35,-334.58];
// Keep the pole base on the level island, between the boarding strip
// and the clear 1.7 m walk. The old location straddled the incline.
const platformLamp=[-365.7,-19.10];
const zone={id:'broadway-waterfront',name:'Broadway · The Embarcadero'};
export function broadwayWaterfrontZone(x,z){
  const [u,v]=pierCoordinates(x,z);
  return u< -260.8 && u>=-389 && v>=-50 && v<=21 ? zone:null;
}

function pathFootprint(extend,path,width){
  for(let i=1;i<path.length;i++){
    const [a,b]=path[i-1],[c,d]=path[i],length=Math.hypot(c-a,d-b);
    const x=(c-a)/length,z=(d-b)/length;
    const edge=(u,v,dir,side)=>[u+x*dir-z*side,v+z*dir+x*side];
    allowFootprint([edge(a,b,-.55,width),edge(c,d,.55,width),edge(c,d,.55,-width),edge(a,b,-.55,-width)].map(xy),extend,.09);
  }
}

export function allowBroadwayWaterfront(extend,colliders){
  for(const ring of [promenadeWalk,...platforms])allowFootprint(ring.map(xy),extend,.17,.28);
  for(const path of [southCross,northCross,westWalk])pathFootprint(extend,path,1.56);
  pathFootprint(extend,[[-331.1,-28.28],[-326.50,-28.46]],.81);
  pathFootprint(extend,[[-358.37,-17.86],[-365,-17.69]],.83);
  for(const [u,v,r,t] of [[...platformLamp,.22,.22],...seats.map(([u,v])=>[u,v,1,.30]),...pots.map(u=>[u,2.55,.49,.49]),[-286.45,12.38,.36,.36]]){
    const [x,z]=xy([u,v]);
    colliders.push({name:'Broadway promenade fixture',minX:x-r-.05,maxX:x+r+.05,minZ:z-t-r*.17,maxZ:z+t+r*.17});
  }
}

export function broadwaySignals(mast,head){
  function arm(site,end,length,label){
    const [x,z]=xy(site),[bx,bz]=xy(end),l=Math.hypot(bx-x,bz-z);
    const dx=(bx-x)/l,dz=(bz-z)/l;
    mast(x,z,[{dx,dz,len:length,streetName:label,heads:[[length*.71,dz,-dx,'H'],[length,dz,-dx,'H']]}]);
    head(x,4.6,z,-dx,-dz,'S');
  }
  arm([-324.0,-27.88],[-334.4,-31.55],11.4,'Embarcadero');
  arm([-327.37,-7.55],[-327.55,-15.5],8.2,'Broadway');
}

function facade(batch,wall,solid,parent,buildings,project){
  const [left,right]=[footprint[0],footprint.at(-1)];
  const center=(left[0]+right[0])/2,frontV=(left[1]+right[1])/2;
  const f=wall(xy([center,frontV]),xy(right));
  const plaster=solid('#bdb9b1'),stone=solid('#c2bcb2'),recess=solid('#787569');
  const sash=solid('#302f30'),cloth=solid('#252329'),iron=solid('#48483f'),roof=solid('#aca598');
  const finish=new THREE.TextureLoader().load(new URL('./textures/belt-office-stucco.webp',import.meta.url).href);
  finish.colorSpace=THREE.SRGBColorSpace;
  finish.wrapS=THREE.RepeatWrapping;
  finish.repeat.set(1/4.8,1/9.55);
  finish.anisotropy=4;
  plaster.map=plaster.emissiveMap=finish;
  plaster.userData={wallTiling:true,wallBasis:[f.tx-f.tz,f.tz+f.tx]};
  for(const mat of [plaster,stone]){mat.emissive.set('#bfc8dc');mat.emissiveIntensity=.26;}
  const boxes=buildings.filter(b=>b.p.length&&!b.part).filter(b=>{
    const [u,v]=pierCoordinates(...project(b.p[0]));return v<0 && Math.hypot(u-center,v)<140;
  }).map(b=>reflectionBox(b.p.map(project),b.h));

  const glass=new CurtainWallGlazing(boxes,{steelSash:true,waterLevel:-2.2,backingMap:broadwayWindowBacking()});
  function pane(w,a,b,lo,hi,panes,depth=.012,filter=[.46,.48,.54]){
    w.panel(sash,a,b,lo,hi,depth);
    glass.addPanel(w,[a+.065,b-.065],[lo+.065,hi-.065],{columns:[Math.floor(a),Math.floor(a)+panes],rows:[0,1],
      depth:depth+.035,filter});
    for(let j=1;j<panes;j++){
      const x=a+(b-a)*j/panes;w.box(sash,x-.028,x+.028,lo,hi,depth+.025,depth+.106);
    }
  }
  broadwayStorefront(batch,f,solid,glass,{sash,cloth,stone,iron});

  // One hipped coping runs around the entire bulkhead. Use the same corners
  // for each course so the sloping stone returns meet on a mitre.
  const corners=(y,d)=>[[-16.35-d,d],[16.35+d,d],[16.35+d,-13-d],[-16.35-d,-13-d]]
    .map(([x,z])=>f.point(x,y,z));
  function course(mat,y,d,h,e){
    const low=corners(y,d),high=corners(h,e);
    for(let i=0;i<4;i++){
      const j=(i+1)%4;
      batch.quad(mat,low[i],low[j],high[j],high[i]);
    }
  }
  course(recess,9.32,0,9.48,.34);
  course(stone,9.48,.34,9.91,.55);
  course(recess,9.91,.55,9.98,.55);
  course(stone,9.98,.55,10.09,.64);
  // A bright pitched cap and a recessed flat roof behind the rim.
  // Keep the roof plant at its existing bearing elevation.
  const coping=plaster.clone();
  coping.color.set('#ded5c4');
  coping.emissiveIntensity=.4;
  course(coping,10.09,.64,10.91,-.11);
  course(stone,10.91,-.11,10.99,-.15);
  course(coping,10.99,-.15,10.99,-.42);
  course(recess,10.99,-.42,10.81,-.42);
  const membrane=roof.clone();
  membrane.map=new THREE.TextureLoader().load(new URL('./textures/observatory-roof-membrane.webp',import.meta.url).href);
  membrane.map.wrapS=membrane.map.wrapT=THREE.RepeatWrapping;
  membrane.map.colorSpace=THREE.SRGBColorSpace;
  membrane.map.repeat.setScalar(.12);
  membrane.userData.groundTiling=true;
  batch.quad(membrane,...corners(10.81,-.42));
  broadwayRoof(batch,f,iron,roof,sash);

  const edge=(x,d)=>{const [u,,v]=f.point(x,0,d);return [u,v];};
  const south=wall(edge(16.35,0),edge(16.35,-13));
  const north=wall(edge(-16.35,-13),edge(-16.35,0));
  const bay=wall(edge(16.35,-13),edge(-16.35,-13));
  broadwayEnds(south,north,solid,pane,{iron,sash,stone});

  // The Pier 7 view in the Legacy Business application shows three
  // separated pairs of picture windows. Keep the upper piers visible
  // between the projecting steel frames and return the glass at the hip.
  const length=bay.length,span=length/3;
  const sky=[1.58,2.04,2.52];
  // The pale spandrels and deep concrete piers pick up light from the bay.
  // Keep the darker street finish on the other side of the parapet.
  const cast=plaster.clone();
  cast.color.set('#d4d3ce');
  cast.emissive.set('#dae5f3');
  cast.emissiveIntensity=.52;
  cast.userData.wallBasis=[bay.tx,bay.tz];
  const jamb=stone.clone();
  jamb.color.set('#d8d6d1');
  jamb.emissive.set('#b7c6d6');
  jamb.emissiveIntensity=.52;
  const shade=solid('#535564'),seam=solid('#343d4b',.56);
  const metal=solid('#253041',.52);
  metal.emissive.set('#253451');
  metal.emissiveIntensity=.36;
  bay.box(cast,.04,length-.04,8.55,9.33,-.55,0);
  bay.box(cast,.04,length-.04,4.76,6.23,-.55,0);
  bay.box(cast,.04,length-.04,.05,.58,-.55,0);
  for(let i=0;i<=3;i++){
    const x=span*i;
    bay.box(jamb,Math.max(.018,x-.55),Math.min(length-.018,x+.55),.05,9.32,-.53,.06);
    if(i===3)break;
    const a=x+.55,b=x+span-.55,mid=(a+b)/2;
    bay.box(cast,a,b,6.23,8.55,-.5,-.02);
    for(const [l,r] of [[a+.34,mid-.29],[mid+.29,b-.34]]){
      pane(bay,l,r,6.23,8.55,2,.30,sky);
      bay.box(sash,l-.07,r+.07,8.42,8.64,-.03,.74);
      bay.box(jamb,l-.06,r+.06,6.16,6.29,-.04,.47);
      for(const j of [l,r])bay.box(iron,j-.066,j+.066,6.23,8.55,-.04,.44);
    }
    for(let j=0;j<4;j++){
      const l=a+j*(b-a)/4,r=l+(b-a)/4;
      if(i===0 && j<2)continue; // enclosed by the projecting corner below
      // The lower factory lights are tall slots between substantial piers.
      // Keep a continuous cast sill, with the upper glass under the hood.
      const inset=.25;
      for(const [u,v] of [[l,l+inset],[r-inset,r]])
        bay.box(cast,u,v,.58,4.76,-.43,.055);
      pane(bay,l+inset,r-inset,3.10,4.76,2,-.32,[.31,.40,.46]);
      // Let the two central doors pick up daylight through the two
      // tiers of actual openings on the far side of the building.
      if(i===1){
        glass.addDaylightOpening(bay,l+inset,r-inset,3.10,4.76,2,1,-.32);
        glass.addDaylightOpening(bay,l+inset,r-inset,.58,1.86,1,1,-.30);
      }
      pane(bay,l+inset,r-inset,.58,1.86,1,-.30,[.28,.36,.42]);
      bay.box(cast,l+inset,r-inset,1.86,3.10,-.43,.01);
      bay.box(jamb,l+inset,r-inset,3.01,3.10,-.32,.08);
    }
  }

  // Lower bay and hood share a continuous eave. The corner projects
  // farther at the south end, above the shallow covered entrance. Fit
  // estimated depths inside the existing quay and outside the walk.
  const corner=span/2;
  const low=x=>bay.point(x,4.98,x<=corner?2.83:1.79);
  const high=x=>bay.point(THREE.MathUtils.clamp(x,.89,length-.89),6.24,.42);
  const below=x=>{const [u,,v]=low(x);return [u,4.76,v];};
  const stations=[0,corner,corner+1.02,length];
  for(let i=1;i<stations.length;i++){
    const a=stations[i-1],b=stations[i];
    batch.quad(metal,low(a),low(b),high(b),high(a));
    batch.quad(jamb,below(a),below(b),low(b),low(a));
    batch.quad(shade,below(a),below(b),bay.point(b,4.76,0),bay.point(a,4.76,0));
    beam(batch,seam,low(a),low(b),.085);
    const n=Math.ceil((b-a)/.56);
    const along=(p,q)=>t=>p.map((v,k)=>THREE.MathUtils.lerp(v,q[k],t));
    const toe=along(low(a),low(b)),head=along(high(a),high(b));
    for(let j=0;j<n;j++){
      const t=j/n;
      beam(batch,seam,toe(t),head(t),.028);
    }
  }
  for(const [x,inset] of [[0,.89],[length,length-.89]]){
    batch.quad(jamb,below(x),low(x),bay.point(x,4.98,0),bay.point(x,4.76,0));
    batch.triangle(metal,low(x),high(x),bay.point(x,4.98,0));
    batch.triangle(seam,bay.point(x,4.98,0),high(x),bay.point(inset,6.24,0));
  }
  bay.box(shade,.89,length-.89,4.98,6.22,-.06,.414);

  // Wrap both floors around the corner. Orient the end glass toward
  // Pier 7 so it reflects the slip independently of the bay elevation.
  const end=wall(edge(16.35,-13),edge(16.35,-15.4));
  const cream=solid('#d4cab7');
  cream.emissive.set('#dbbfa0');cream.emissiveIntensity=.38;
  // Solid jambs meet at the outside corner. Leave the cap free of
  // overlapping cheek faces when looking up from the south walkway.
  bay.box(jamb,0,.24,.055,4.755,2.16,2.40);
  bay.box(jamb,corner-.24,corner,.055,4.755,-.04,2.40);
  end.box(stone,0,.24,.055,4.755,-.24,0);
  for(const [w,width,d] of [[end,end.length,0],[bay,corner,2.40]]){
    w.box(cast,.24,width-.24,.055,.33,d-(w===bay ? .78 : .23),d);
    w.box(cast,.24,width-.24,2.16,3.02,d-.23,d);
    pane(w,.24,width-.24,3.02,4.76,w===bay?3:1,d-.17,[.31,.40,.48]);
    const recess=w===bay ? .78 : .19;
    const stop=w===bay ? width-.24 : width-.78;
    pane(w,.24,stop,.33,2.16,w===bay?4:2,d-recess,[.38,.42,.50]);
    if(w===end)w.box(jamb,stop,width-.24,.33,2.16,-.24,0);
    if(w===bay){
      for(const x of [.24,width-.30])w.box(shade,x,x+.06,.33,2.16,d-recess,d);
    }
    w.box(cream,.18,width-.18,2.92,3.03,d-.24,d+.045);
  }
  // Recess the south entrance beneath a separate projecting flat slab.
  bay.box(cream,-.28,corner+.14,2.14,2.42,0,3.35);
  bay.box(seam,-.31,corner+.17,2.42,2.49,0,3.39);
  {
    const terrace=wall(xy(footprint[4]),xy(footprint[3]));
    // In the Pier 7 photograph a low dark link precedes the pale hip.
    // Estimate the split and the rise within the mapped terrace. Leave
    // a clear sightline through the corner to the opposite window wall.
    const width=terrace.length,depth=8.22,link=3.42;
    const fabric=solid('#afaeb1'),valance=solid('#222835');
    fabric.emissive.set('#82899a');fabric.emissiveIntensity=.36;
    const glazing=solid('#386186',.28);
    glazing.transparent=true;glazing.opacity=.41;glazing.depthWrite=false;
    glazing.emissive.set('#366493');glazing.emissiveIntensity=.78;
    const screen=(w,start,end,count,head=3.06)=>{
      const pitch=(end-start)/count;
      w.box(valance,start,end,.055,.37,-.18,.02);
      w.panel(glazing,start,end,.37,head,-.065);
      for(const y of [1.01,head-.29])w.box(iron,start,end,y,y+.045,-.11,-.01);
      for(let i=0;i<=count;i++){
        const x=start+i*pitch;
        w.box(sash,x-.046,x+.046,.055,head,-.18,.04);
      }
    };
    screen(terrace,link,width,7);
    const side=wall(xy(footprint[3]),xy(footprint[2]));
    screen(side,0,side.length,5);
    const entry=wall(xy(footprint[5]),xy(footprint[4]));
    // The short passage has a lower glazed head than the main screen.
    screen(entry,0,entry.length,4,2.56);
    terrace.box(valance,0,width,.055,.13,-depth,0);
    terrace.box(valance,-.20,link,2.55,2.87,-depth,.22);
    // Open structural bays admit daylight from the opposite wall.
    for(const d of [-depth,-depth*.5,-.68]){
      terrace.box(sash,link-.09,link+.09,.13,3.04,d-.08,d+.08);
      terrace.box(iron,link,width,2.88,3.04,d-.07,d+.07);
    }
    terrace.box(valance,0,link,.13,2.55,-.84,-.78);
    pane(terrace,.22,link-.22,.14,2.48,2,-.76,[.28,.32,.38]);
    for(const x of [0,link])terrace.box(iron,x-.058,x+.058,.055,2.58,-.18,.08);
    // Continue the deep fascia around the open frame. The passage
    // canopy finishes below the hip, with a short vertical return.
    terrace.box(valance,link-.26,width+.26,3.04,3.28,-depth-.12,.24);
    terrace.box(valance,link-.14,link,2.87,3.04,-depth,.04);
    const eaves=[[link-.26,-depth-.12],[width+.26,-depth-.12],[width+.26,.24],[link-.26,.24]]
      .map(([x,z])=>terrace.point(x,3.28,z));
    const ridge=[-.54,.54].map(x=>terrace.point((width+link)/2+x,5.49,-depth/2));
    eaves.forEach((p,i)=>{
      const q=eaves[(i+1)%4];
      const a=ridge[i===1||i===2?1:0],b=ridge[i===0||i===1?1:0];
      // Broad tensioned panels dip between the seams. End slopes meet
      // at a point while the two long slopes share the short ridge.
      const line=(p,q,t)=>p.map((n,k)=>THREE.MathUtils.lerp(n,q[k],t));
      const panels=i%2?4:6;
      const at=(t,h)=>{
        const v=line(line(p,q,t),line(a,b,t),h);
        v[1]-=Math.sin(h*Math.PI)*(.105+.031*Math.sin(t*panels*Math.PI)**2);
        return v;
      };
      for(let j=0;j<panels*2;j++){
        const t=j/(panels*2),u=(j+1)/(panels*2);
        for(let k=0;k<4;k++){
          const h=k/4,y=(k+1)/4;
          if(y===1 && a===b)batch.triangle(fabric,at(t,h),at(u,h),a);
          else batch.quad(fabric,at(t,h),at(u,h),at(u,y),at(t,y));
        }
      }
    });
  }
  glass.finish(parent,'Broadway restaurant glazing');
  const leaves=[solid('#51603e'),solid('#63714b')];
  for(const u of pots){
    const [x,z]=xy([u,2.55]);
    turned(batch,stone,x,z,[[.05,.44],[.18,.45],[.27,.37],[.7,.52],[.92,.52],[.96,.48]],12);
    turned(batch,iron,x,z,[[.92,.044],[1.46,.046]],8);
    for(let i=0;i<14;i++){
      const ang=i*2.4,r=.41*Math.sqrt(i/14),h=1.60+.23*Math.cos(i*1.9);
      turned(batch,leaves[i%2],x+Math.cos(ang)*r,z+Math.sin(ang)*r,
        [[h-.25,.05],[h-.17,.22],[h+.04,.32],[h+.21,.24],[h+.29,.03]],8);
    }
  }
}

function promenade(batch,ground,wall,solid,parent,concrete,instanceFixture){
  const paving=solid('#bfafa0'),metal=solid('#4a5956'),rail=solid('#84918a'),edge=solid('#88847a');
  // The wharf and the later terrace have different structural depths.
  // Reuse the adjacent pier's variegated finish on the concrete and
  // carry a darker tidal band around the lower part of each pile.
  const salt=new THREE.TextureLoader().load(new URL('./textures/pier-seven-cast-paint.webp',import.meta.url).href);
  salt.wrapS=salt.wrapT=THREE.RepeatWrapping;
  salt.colorSpace=THREE.SRGBColorSpace;
  salt.repeat.set(.53,.68);salt.anisotropy=4;
  function marineConcrete(color,bounce){
    const mat=solid(color);
    mat.map=mat.emissiveMap=salt;
    mat.userData.wallTiling=true;
    mat.emissive.set(bounce);
    return mat;
  }
  const bearing=marineConcrete('#76828d','#586276');
  const tidal=marineConcrete('#354055','#2d384d');
  const fascia=marineConcrete('#afb4be','#748197');
  const underDeck=solid('#1c2530');
  const slats=['#a18562','#857251','#977d5b'].map(t=>solid(t));
  const groundRing=(mat,ring,y)=>ground.floor(mat,ring.map(xy),y);
  groundRing(concrete,[[-373.4,curb(-373.4)],[-389,curb(-389)],[-389,17.07],[-373.4,16.84]],.054);
  groundRing(paving,[[-263,4.4],[-317.85,5.1],[-317.84,15.5],[-263,14.65]],.057);
  for(let u=-265;u>-318;u-=3.1)batch.strip(edge,[xy([u,4.8]),xy([u,14.8])],.019,.061);
  for(let i=0;i<shore.length-1;i++){
    const a=shore[i],b=shore[i+1],w=wall(xy(a),xy(b));
    // Thin slab on the projecting terrace, deep cast edge on the quay.
    // The surveyed returns at either side set the limits of the extension.
    const terrace=i>=2 && i<=10;
    const slab=terrace?-.23:-.40, beamBottom=terrace?-.47:-.68;
    w.box(fascia,0,w.length,slab,.054,-.23,.065);
    w.box(bearing,0,w.length,beamBottom,slab,-.94,-.12);
    w.box(underDeck,0,w.length,slab-.06,slab,-3.2,-.18);
    w.box(metal,0,w.length,.90,.96,-.036,.036);
    w.box(rail,0,w.length,.945,.977,-.052,.052);
    w.box(metal,0,w.length,.125,.18,-.032,.032);
    for(let j=0;j<w.length;j+=.15)w.box(metal,j,j+.018,.16,.91,-.01,.014);
    for(let j=0;j<w.length;j+=1.85)w.box(metal,j,j+.047,.055,1.01,-.024,.025);
    // Estimate the spacing from the Pier 7 photo. Carry each support
    // across to the inner beam, leaving the gaps open to the water.
    const count=Math.max(1,Math.round(w.length/(terrace?3.55:2.85)));
    for(let k=0;k<count;k++){
      const j=(k+.5)*w.length/count;
      const [x,,z]=w.point(j,0,-.52);
      const r=terrace ? .304 : .425;
      turned(batch,tidal,x,z,[[-2.95,r],[-1.69,r+.018],[-1.52,r]],12);
      turned(batch,bearing,x,z,[[-1.52,r],[-1.34,r+.026],[-1.27,r],
        [beamBottom-.21,r],[beamBottom-.08,r+.094],[beamBottom,r+.094]],12);
      w.box(underDeck,j-r,j+r,beamBottom-.15,slab,-3.2,-.76);
    }
    // Pull the shaded backing in to the main quay under the terrace.
    const inset=([u,v])=>[u-(u+340)*.085,Math.min(v,20.5)-2.85];
    const back=wall(xy(inset(a)),xy(inset(b)));
    back.panel(underDeck,0,back.length,-2.95,.05);

  }
  const heading=Math.atan2(11,63.9);
  const placements=seats.map(([u,v],i)=>{
    const [x,z]=xy([u,v]);
    return new THREE.Matrix4().makeRotationY(-heading+(i%2?0:Math.PI)).setPosition(x,.057,z);
  });
  instanceFixture(parent,'Broadway promenade benches',placements,(b,w)=>parkBench(b,w,{iron:metal,slats}));
  const bin=wall(xy([-286.45,12.38]),xy([-285.45,12.38]));
  bin.box(metal,-.37,.37,.06,1.19,-.32,.32);bin.box(edge,-.41,.41,1.16,1.24,-.34,.34);
  const car=makeCar(5,{kind:'suv',color:'#383d39',parked:true}).obj,[x,z]=xy([-321.6,curb(-321.6)-1.16]);
  car.position.set(x,-.081,z);car.rotation.y=Math.PI/2-heading-Math.atan(.016);parent.add(car);
}

// Keep the mapped curb line. Cut the sidewalk itself at the two crossings
// so the rendered slopes and the walker's height use the same triangles.
// The 1.8 m run, side flares and gutter widths are estimates.
function sidewalk(batch,ground,wall,solid,concrete,frontage){
  const lip=solid('#b7b3a9'),gutter=solid('#898880'),joint=solid('#514e49');
  function run(a,b,grade,cuts,back,level,sign){
    const point=(u,d=0)=>[u,grade(u)+sign*d];
    const outline=[point(a)];
    function raised(l,r){
      const w=wall(xy(point(l)),xy(point(r)));
      // Roll the curb crown into a battered face. Slope the gutter
      // pan back to the toe, tapering it flush at each ramp flare.
      const profile=[[-.10,level],[.05,level+.008],[.086,level-.016],
        [.11,-.076],[.15,-.076],[.56,-.064],[.59,-.09]];
      const finishes=[lip,lip,lip,joint,gutter,joint];
      // At Pier 7 carry the pan through to the Pier 5 section over the
      // final six metres. All driveway flares elsewhere stay flush.
      const join=b===-235;
      const pierFive=[[-.19,.057],[.035,.057],[.064,.047],[.078,-.059],
        [.18,-.069],[.32,-.069],[.37,-.074]];
      const taper=Math.min(.7,w.length/3);
      const section=(x,j)=>{
        const [d,y]=profile[j];
        if(join){
          const t=THREE.MathUtils.smoothstep(x,w.length-6,w.length);
          const [offset,h]=pierFive[j];
          // The asphalt starts rising two metres into the run. Keep
          // the drain and outer arris at their offsets from that surface
          // while the upper stones follow the level promenade.
          const u=THREE.MathUtils.lerp(l,r,x/w.length);
          const height=j<3 ? THREE.MathUtils.lerp(y,h,t)
            : roadHeight(u)+THREE.MathUtils.lerp(y+.09,h+.074,t);
          return w.point(x,height,sign*THREE.MathUtils.lerp(d,offset,t));
        }
        const fade=Math.min(1,x/taper,(w.length-x)/taper);
        const u=THREE.MathUtils.lerp(l,r,x/w.length);
        const [px,pz]=xy([u,grade(u)-sign*d]);
        return [px,d>.11 && d<.59?-.076+(y+.076)*fade:y,pz];
      };
      // Use the same triangles for the rendered curb and walking
      // surface. End each pan exactly on the flare's station line.
      const stations=join?[0,2,w.length-6,w.length-3,w.length]:[0,taper,w.length-taper,w.length];
      for(let i=1;i<stations.length;i++){
        const a=stations[i-1],b=stations[i];
        for(let j=0;j<finishes.length;j++){
          ground.quad(finishes[j],section(a,j),section(b,j),section(b,j+1),section(a,j+1));
        }
      }
      for(const x of [0,w.length]){
        const base=w.point(x,-.09,0);
        for(let j=1;j<profile.length;j++){
          batch.triangle(lip,base,section(x,j-1),section(x,j));
        }
      }
    }
    let previous=a;
    for(const u of cuts){
      const l=u-1.5,r=u+1.5,end=Math.min(b,r+1);
      raised(previous,l-1);
      outline.push(point(l-1),point(l,1.8),point(r,1.8),point(end));
      const slope=(x,z)=>{
        const [s,t]=pierCoordinates(x,z);
        return THREE.MathUtils.lerp(-.076,level,sign*(t-grade(s))/1.8);
      };
      const band=(a,b)=>[point(l,a),point(r,a),point(r,b),point(l,b)].map(xy);
      ground.floor(concrete,band(0,1.8),slope);
      // Continue the gutter across the dropped curb and both flares.
      // Carry the ramp grade through to the asphalt without moving the curb.
      const toe=(x,d,y)=>{
        const [px,pz]=xy(point(x,-d));
        return [px,y,pz];
      };
      const low=-.076;
      for(const [from,to,h,mat] of [[0,.15,low,joint],[.15,.56,low,gutter],[.56,.59,-.09,joint]]){
        ground.quad(mat,toe(l-1,from,low),toe(end,from,low),toe(end,to,h),toe(l-1,to,h));
      }
      warningPanel(batch,band(.14,.71),slope);
      for(const [edge,dir] of [[l,-1],[r,end-r]]){
        const wing=[point(edge),point(edge,1.8),point(edge+dir)].map(xy);
        ground.floor(lip,wing,(x,z)=>{
          const [s]=pierCoordinates(x,z);
          return slope(x,z)+(level+.076)*(s-edge)/dir;
        });
        const [x,z]=wing[0],[ex,ez]=wing[2];
        batch.triangle(lip,[x,low,z],[ex,level,ez],[ex,low,ez]);
      }
      previous=end;
    }
    if(previous<b)raised(previous,b);
    if (!back) return; // Pier 7 already supplies the walking surface.
    if(previous<b)outline.push(point(b));
    outline.push(...back);
    ground.floor(sign===1?frontage:concrete,outline.map(xy),level);
  }
  run(-374,-263,curb,[northPads.east,southPads.east],
    [...shore,[-374,16.84]],.054,1);
  run(-374,-357.25,()=>northPads.limit,[northPads.west],[[-357.25,-49],[-374,-49]],.045,-1);
  run(-337,-312,()=>southPads.limit,[southPads.west],[[-312,-49],[-337,-49]],.045,-1);

  // Carry the rolled curb and concrete pan through the full pier mouth.
  // Match the apron endpoints between the Broadway and Pier 5 curb lines.
  run(-263,-235,pierSevenCurb,[],null,.054,1);
  for(const [a,b] of [[-352,-337],[-388,-364]]){
    const lane=wall(xy([a,curb(a)-6.2]),xy([b,curb(b)-6.2]));
    for(let x=0;x+3<lane.length;x+=9)lane.box(lip,x,x+3,-.089,-.078,-.057,.057);
  }
}

// Keep landscaping and pavement on the same slope behind the crossing.
function approachGrade(u,v){
  if(v>=-78){
    // Fan the pavement around the chamfer. The rear edge climbs from
    // the Broadway slope to the higher campus grade over the last bay.
    const depth=-49-v;
    const fan=Math.min(depth,Math.max(0,u+312)*7/17);
    return .045+(depth-fan)*1.255/29+fan*1.175/7;
  }
  return 1.30+(-v-78)*.13/38.8;
}

// The aerial shows a narrow Davis carriageway and a row of perpendicular
// spaces in front of the lot. Turn the walk around the warehouse onto
// Vallejo. Use the existing asphalt grade, all behind the playable curb.
function davisFrontage(batch,at,lotGrade,concrete,border,line,junction,asphalt) {
  const length=Math.hypot(37.38,19.21), c=37.38/length, s=19.21/length;
  // Station along Davis from the corner, offset toward the waterfront.
  function point(a,d,h) {
    const u=-458.91+c*a+s*d, v=-86.05-s*a+c*d;
    return at(u,v,lotGrade(u,v)+h);
  }
  function band(mat,a,b,d,e,h,k=h) {
    batch.quad(mat,point(a,d,h),point(b,d,h),point(b,e,k),point(a,e,k));
  }
  // The two pavement planes meet along a diagonal across the first
  // stalls. Break the curb there so it follows the slope into the lot.
  // Grade the walk to the Davis storefronts, including the inset
  // service bay. Return to the warehouse and Broadway sections at
  // either end. This street is scenery outside the promenade route.
  const stations=[1,4,9,13,17,35,41,42.37,48,54,60,65,68];
  function profile(a){
    const blend=Math.min(1,Math.max(0,(a-35)/7),Math.max(0,(68-a)/3));
    const edge=point(a,-.5-blend*.58,.17);
    // The Davis door plane sits on the mapped block's terrain datum.
    edge[1]+=(1.599-edge[1])*blend;
    const at=(d,h)=>point(a,d,h);
    return [edge,at(4.07,.142),at(4.30,.14),at(4.35,.14-.032*blend),
      at(4.42,.024),at(4.86,.024),at(8.64,.024+.064*blend),at(12.72,.015)];
  }
  const sections=stations.map(profile);
  for(let i=1;i<stations.length;i++){
    const a=stations[i-1], b=stations[i];
    if(b<=35){
      band(concrete,a,b,-.5,4.35,.17,.14);
      band(border,a,b,4.35,4.42,.14,.024);
      band(concrete,a,b,4.42,4.86,.024);
    }else{
      // Taper the raised crown before the crossing. Run the granite
      // lip and concrete drainage pan parallel to the parking row.
      const left=sections[i-1],right=sections[i];
      const surfaces=[concrete,border,concrete,border,concrete,asphalt,asphalt];
      for(const [j,mat] of surfaces.entries())
        batch.quad(mat,left[j],right[j],right[j+1],left[j+1]);
      if(a===35 || b===68){
        const end=a===35?left:right;
        for(let k=5;k<7;k++){
          const toe=([x,y,z])=>[x,y-.04,z];
          batch.quad(border,end[k],end[k+1],toe(end[k+1]),toe(end[k]));
        }
      }
    }
    if(b<=65){
      band(border,a,b,12.7,12.78,-.02,.12);
      band(concrete,a,b,12.78,18.2,.12,.052);
      band(border,a,b,18.2,18.2,.052,-.03);
    }
  }
  for(let i=0;i<=24;i++)band(line,1+2.65*i,1.1+2.65*i,12.92,18.1,.15,.08);
  function end(a,d,e,h,k) {
    batch.quad(border,point(a,d,h),point(a,e,k),point(a,e,-.03),point(a,d,-.03));
  }
  end(1,12.78,18.2,.12,.052);
  // Continue the parking apron to the Broadway sidewalk. Its two
  // corners meet courtEdge at v=-108.10 and -103.21 respectively.
  const landing=[[65,.12],[68,.12],[69.4,.024],[72.8,.024]];
  for(let i=1;i<landing.length;i++){
    const [a,h]=landing[i-1],[b,k]=landing[i];
    batch.quad(border,point(a,12.7,-.02),point(b,12.7,-.02),point(b,12.78,k),point(a,12.78,h));
    batch.quad(concrete,point(a,12.78,h),point(b,12.78,k),point(b,18.2,.052),point(a,18.2,.052));
  }
  batch.quad(concrete,point(72.8,12.78,.024),point(72.956,12.7,0),
    point(72.963,18.2,0),point(72.8,18.2,.052));
  band(border,65,72.8,18.2,18.2,.052,-.03);
  // Carry the Davis sidewalk past the court to the angled service
  // frontage. Meet the Broadway turn at its actual joint, where the
  // painted gutter ends. The corner radius and driveway fall are estimates.
  const [joint,toe]=junction;
  const inside=point(76.24,-2.75,.18);
  const apron=point(69,-3.45,.18);
  batch.triangle(concrete,point(68,-.5,.17),point(65,-.5,.17),apron);
  batch.triangle(concrete,point(68,-.5,.17),apron,inside);
  // The Davis crossing in the aerial lines up with the end of the
  // parking row. Drop the lip over its width and flare back to the turn.
  const turn=[];
  for(const [a,h] of [[68,.14],[69.4,.024],[72.8,.024],[74.55,.14]]){
    turn.push([point(a,4.35,h),point(a,4.42,.024),point(a,4.86,.024)]);
  }
  for(let i=0;i<7;i++){
    const d=5.05+i*1.12;
    band(line,69.4,72.8,d,d+.52,.013);
  }
  for(let i=1;i<4;i++){
    const angle=i*Math.PI/8;
    const q=(dist,h)=>point(74.55+(1.69+dist)*Math.sin(angle),3.03+(1.32+dist)*Math.cos(angle),h);
    turn.push([q(0,.14),q(.07,.024),q(.51,.024)]);
  }
  turn.push([joint,toe,point(76.75,3.03,.024)]);
  const back=point(68,-.5,.17);
  for(let i=1;i<turn.length;i++){
    const [a,b,c]=turn[i-1],[d,e,f]=turn[i];
    batch.triangle(concrete,back,a,d);
    batch.quad(border,a,b,e,d);
    batch.quad(concrete,b,c,f,e);
  }
  batch.triangle(concrete,back,joint,inside);
  batch.quad(border,joint,inside,point(76.24,-2.75,-.22),toe);
  // Carry the Davis crown and sloping gutter around Vallejo. Close the
  // short straight before the tangent along the warehouse return.
  const corner=point(1,-.5,.17);
  function curb(i){
    const t=i*Math.PI/20;
    const q=(r,h)=>i===11 ? point(1-r,-.5,h) : point(1-r*Math.sin(t),.1+r*Math.cos(t),h);
    return [q(4.25,.14),q(4.32,.024),q(4.76,.024)];
  }
  for(let i=1;i<=11;i++){
    const [a,b,c]=curb(i-1),[d,e,f]=curb(i);
    batch.triangle(concrete,corner,a,d);
    batch.quad(border,a,b,e,d);
    batch.quad(concrete,b,c,f,e);
  }
  batch.quad(concrete,point(-3.25,-.5,.14),corner,point(1,-41.5,.17),point(-3.25,-41.5,.14));
  batch.quad(border,point(-3.25,-.5,.14),point(-3.32,-.5,.024),
    point(-3.32,-41.5,.024),point(-3.25,-41.5,.14));
  band(border,-3.25,1,-41.5,-41.5,.17,-.03);
  band(concrete,-3.76,-3.32,-.5,-41.5,.024);
}

function studioFrontage(batch,at,rear,lotGrade,concrete,border) {
  // Close the terrain wedge between the promenade and the broadcast
  // block. Match the rear apron stations exactly, then turn the sidewalk
  // up Vallejo opposite the warehouse. Widths and grades are estimates.
  const studio=rear.filter(([u])=>u>=-561.09 && u<=-486);
  const inner=(u,h)=>at(u,-86,h+30*.019);
  for(let i=1;i<studio.length;i++){
    const [a,ha]=studio[i-1], [b,hb]=studio[i];
    batch.quad(concrete,at(a,-56,ha),at(b,-56,hb),inner(b,hb),inner(a,ha));
  }
  // Round the forecourt into Vallejo. The end station is the .90
  // sidewalk return on the first cross section of the uphill road.
  // Use the curve tangent for the granite face and the drainage pan.
  const pad=(u,v,lift)=>at(u,v,lotGrade(u,v)+lift);
  const corner=pad(-486,-86,0);
  const curve=new THREE.CubicBezierCurve(
    new THREE.Vector2(-479.5,-64.9),new THREE.Vector2(-474.9,-71.2),
    new THREE.Vector2(-474.5,-74.5),new THREE.Vector2(-478,-81.42));
  const profile=(point,tangent,lift)=>{
    const normal=new THREE.Vector2(-tangent.y,tangent.x).normalize();
    const edge=(d,h)=>pad(point.x+d*normal.x,Math.min(-56,point.y+d*normal.y),h*lift);
    return [edge(0,.14),edge(.17,.14),edge(.21,.108),edge(.21,.012),
      edge(.35,.009),edge(.68,.018)];
  };
  const sections=[profile(new THREE.Vector2(-486,-56),curve.getTangent(0),0)];
  for(let i=0;i<=14;i++)sections.push(profile(curve.getPoint(i/14),curve.getTangent(i/14),1));
  sections.push(profile(new THREE.Vector2(-495.1,-115.9),new THREE.Vector2(-.452,-.892),1));
  const finishes=[concrete,border,border,concrete,concrete];
  for(let i=1;i<sections.length;i++){
    const a=sections[i-1],b=sections[i];
    batch.triangle(concrete,corner,a[0],b[0]);
    for(let j=0;j<finishes.length;j++)batch.quad(finishes[j],a[j],b[j],b[j+1],a[j+1]);
  }
  batch.triangle(concrete,corner,sections.at(-1)[0],pad(-505,-112,.17));
}

// Keep the coarse asphalt grain on the bend but carry the lighter
// running surface around the turn. UVs are metres from the centre line
// and along the roadway, so the darker parking strips follow the curbs.
function approachAsphalt(batch,roads,length){
  const width=256,rows=32,texels=new Uint8Array(width*rows*4);
  for(let i=0;i<width;i++){
    const x=Math.abs((i+.5)/width-.5)*20;
    const track=Math.cos((x-1.9)*Math.PI/1.88);
    const fall=THREE.MathUtils.smoothstep(x,7.1,7.7);
    const shoulder=THREE.MathUtils.smoothstep(x,9.35,10);
    const band=(59+track*7)*(1-.55*fall-.42*shoulder);
    for(let j=0;j<rows;j++){
      // Blend back to the original asphalt at both intersections.
      const light=Math.round(band*THREE.MathUtils.smoothstep(Math.min(j,rows-1-j),0,4));
      texels.set([light,light,light,255],4*(width*j+i));
    }
  }
  const map=new THREE.DataTexture(texels,width,rows);
  map.colorSpace=THREE.SRGBColorSpace;
  map.minFilter=map.magFilter=THREE.LinearFilter;
  map.matrixAutoUpdate=false;
  map.matrix.set(.05,0,.5,0,1/length,0,0,0,1);
  map.needsUpdate=true;
  const surface=roads.clone(),uv=[];
  surface.emissiveMap=map;
  surface.emissive.set('#ffffff');
  batch.surfaceUVs??=new Map();
  batch.surfaceUVs.set(surface,uv);
  return (l,r,s,t)=>{
    uv.push(l,s,l,t,r,t,l,s,r,t,r,s);
    return surface;
  };
}

// Local metres from the northeast end of the pad, x along the walk,
// y inland. Estimate the stagger and open aisle from the Esri aerial.
// Both the paint and stationary cars follow this layout across the fold.
const stallPitch=2.72, stallDepth=5.3;
const parkingRows=[
  // x, y, bays, rake, occupied bays
  [12,.45,6,1.35,[1,2,5]],
  [37,.45,18,1.35,[0,3,4,11,14,16]],
  [29,12.6,20,-1.35,[1,8,9,14,18]],
  [40,17.9,15,1.35,[2,5,9,12]],
  [62,30,5,-1.35,[1,3]],
];

function stripeCourt(ctx){
  // Transform the lot layout into the Davis street texture.
  const angle=Math.atan2(19.21,37.38), c=Math.cos(angle), s=Math.sin(angle);
  ctx.save();
  ctx.transform(c,s,s,-c,-.09*c-30.05*s,-.09*s+30.05*c);
  ctx.lineWidth=.135;
  ctx.strokeStyle='#ccc9bb';
  for(const [x,y,n,rake] of parkingRows){
    const width=n*stallPitch;
    ctx.beginPath();
    ctx.moveTo(x,y);ctx.lineTo(x+width,y);
    ctx.lineTo(x+width+rake,y+stallDepth);ctx.lineTo(x+rake,y+stallDepth);
    ctx.closePath();
    ctx.fillStyle='#505154';ctx.fill();
    for(let i=1;i<n;i++){
      const u=x+stallPitch*i;
      ctx.moveTo(u,y);ctx.lineTo(u+rake,y+stallDepth);
    }
    ctx.stroke();
  }
  ctx.restore();
}

function parkingCourt(parent,at,grade){
  const point=(u,v)=>new THREE.Vector3(...at(u,v,grade(u,v)));
  const poses=[];
  for(const [x,y,,rake,occupied] of parkingRows){
    for(const slot of occupied){
      const u=-459+x+(slot+.5)*stallPitch+rake/2, v=-56-y-stallDepth/2;
      const p=point(u,v);
      const across=point(u+1,v).sub(p), inland=point(u,v-1).sub(p);
      const up=inland.clone().cross(across).normalize();
      const forward=across.multiplyScalar(rake).addScaledVector(inland,stallDepth).normalize();
      if(slot%3)forward.negate();
      const right=new THREE.Vector3().crossVectors(up,forward);
      poses.push(new THREE.Matrix4().makeBasis(right,up,forward).setPosition(p));
    }
  }
  const colors=['#dad8d2','#343740','#81898c','#424a54','#ebeae7','#733a3b','#b4b8bd'];
  const {obj}=makeCar(3,{kind:'compact',color:'#ffffff',parked:true});
  for(const part of obj.children){
    // Turn the outer wheel faces out without reflecting instance matrices.
    if(part.scale.x<0){part.scale.x=1;part.rotateY(Math.PI);}
    part.updateMatrix();
    const mesh=new THREE.InstancedMesh(part.geometry,part.material,poses.length);
    mesh.name='Broadway parking court';
    mesh.renderOrder=part.renderOrder;
    poses.forEach((pose,i)=>{
      mesh.setMatrixAt(i,new THREE.Matrix4().multiplyMatrices(pose,part.matrix));
      if(part.name==='paint')mesh.setColorAt(i,new THREE.Color(colors[i%colors.length]));
    });
    parent.add(mesh);
  }
}

// Give the two grades of the triangular lot a single continuous asphalt
// finish. The Davis lane bends into Vallejo inside the parking rows in
// the Esri aerial. Widths and wheel bands are visual estimates.
function davisAsphalt(roads){
  const canvas=document.createElement('canvas');
  canvas.width=1024;canvas.height=1024;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#59595a';ctx.fillRect(0,0,canvas.width,canvas.height);
  // Eight texels per metre, aligned to the local Davis frontage.
  ctx.setTransform(8,0,0,8,256,384);
  function bend(radius,width,color){
    ctx.beginPath();ctx.moveTo(75,.1+radius);ctx.lineTo(1,.1+radius);
    ctx.arc(1,.1,radius,Math.PI/2,Math.PI);ctx.lineTo(1-radius,-42);
    ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
  }
  bend(8.45,8.4,'#404247');
  bend(8.45,7.2,'#505358');
  for(const r of [5.8,7.6,9.4,11.2])bend(r,.62,'#494c50');
  bend(12.42,.15,'#cac7b6');
  // Blend into the incoming Vallejo pavement behind the warehouse.
  const join=ctx.createLinearGradient(0,-41,0,-33);
  join.addColorStop(0,'#5b5754');join.addColorStop(1,'rgba(91,87,84,0)');
  ctx.fillStyle=join;ctx.fillRect(-14,-48,13,15);
  stripeCourt(ctx);
  const raster=ctx.getImageData(0,0,canvas.width,canvas.height);
  let seed=25478371;
  for(let i=0;i<raster.data.length;i+=4){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const grain=(seed/4294967296-.5)*21;
    for(let j=i;j<i+3;j++)raster.data[j]+=grain;
  }
  ctx.putImageData(raster,0,0);
  const mat=roads.clone(),map=new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;
  const [x,z]=xy([-458.91,-86.05]),[endX,endZ]=xy([-421.53,-105.26]);
  const length=Math.hypot(endX-x,endZ-z),c=(endX-x)/length,s=(endZ-z)/length;
  // SurfaceBatch tiles the ground in world (x,-z). The canvas starts
  // at upper left, while texture v increases from the bottom.
  map.matrixAutoUpdate=false;
  map.matrix.set(c/128,-s/128,.25-(c*x+s*z)/128,
    -s/128,-c/128,.625+(s*x-c*z)/128,0,0,1);
  mat.map=map;
  return mat;
}

// Meet the existing terrain behind the Broadway curb without extending
// the navigation polygons. The north pad fronts OSM parking area 25478371.
function westFrontage(batch,ground,wall,solid,parent,concrete,roads){
  const border=solid('#98958a'),line=solid('#d7d4c1'),yellow=solid('#be994d'),turf=solid('#768157');
  const rise=(x,z)=>approachGrade(...pierCoordinates(x,z));
  const fill=(mat,points,y)=>batch.floor(mat,points.map(xy),y);
  // Grade the parking apron up from the landward edge of the existing
  // Pier 9 / Pier 15 walk. Estimated rear elevations follow the DEM at
  // the -56 cut. Keep the rendered slope entirely behind the walk.
  const rear=[[-572.18,1.08],[-565.3,1.12],[-561.09,1.17],[-532,1.51],
    [-510,1.46],[-486,1.229],[-466,1.089],[-459,1.04],[-389,1.04]];
  const backWalk=u=>u<=-565.3?-41.9:u< -466?-41.31-(u+561.09)*1.63/95.09:-42.94-(u+466)*.0195;
  const at=(u,v,y)=>{const [x,z]=xy([u,v]);return [x,y,z];};
  for(let i=1;i<rear.length;i++){
    const [a,ha]=rear[i-1],[b,hb]=rear[i];
    const apron=a< -486?concrete:roads;
    const front=u=>at(u,backWalk(u),u<=-466 ? .052 : .051);
    if (b===-389) {
      // Continue the level sidewalk past the curb return. Match the old
      // ramp at the far joint with the approach from Vallejo.
      const seam=at(a,-49,.051+(ha-.051)*(-49-backWalk(a))/(-56-backWalk(a)));
      const toe=at(-448,-49,.045);
      batch.quad(concrete,front(a),front(-448),toe,seam);
      batch.quad(concrete,front(-448),front(b),at(b,-49,.045),toe);
      batch.quad(apron,seam,toe,at(-448,-56,hb),at(a,-56,ha));
    } else batch.quad(apron,front(a),front(b),at(b,-56,hb),at(a,-56,ha));
    batch.quad(border,at(a,-56,ha),at(b,-56,hb),at(b,-56,-.15),at(a,-56,-.15));
    // Pier 15 now carries its graded curb through to the Pier 9 joint.
    if(b<=-466)continue;
    const w=wall(xy([a,backWalk(a)+4.3]),xy([b,backWalk(b)+4.3]));
    w.box(border,0,w.length,-.09,.052,-.04,.12);
  }
  // Surface the triangular lot and the existing gap up Vallejo. From
  // the promenade, the asphalt previously stopped at the terrain cut.
  // Fold the lot on its diagonal to meet Broadway at Davis. The old
  // single slope left a 0.77 m vertical seam across the asphalt.
  const lotGrade=(u,v)=>{
    if(u< -459)return 1.04+(-56-v)*.019+(-459-u)*.007;
    const rise=-56-v, hinge=Math.max(0,-389-u)*31/70;
    const excess=Math.max(0,rise-hinge);
    return 1.04+rise*.019-excess*(.019-.39/60.8);
  };
  const lot=[[-459,-56],[-389,-56],[-389,-123],[-459,-87]];
  const lotHeight=(x,z)=>lotGrade(...pierCoordinates(x,z));
  const asphalt=davisAsphalt(roads);
  fill(asphalt,[lot[0],lot[1],lot[3]],lotHeight);
  fill(asphalt,[lot[1],lot[2],lot[3]],lotHeight);
  fill(asphalt,[[-486,-56],[-459,-56],[-459,-87],[-478,-124],[-497,-115],[-478,-76]],lotHeight);
  // The asphalt across from the studio meets bare terrain partway
  // along the Cove block. Continue the same cross section to the far
  // corner of its existing footprint. This remains background scenery.
  // Widths and fall to the DEM are estimates from the LMS aerial.
  function vallejo(s,d,h){
    const u=-478-.452*s-19*d, v=-124-.892*s+9*d;
    const grade=lotGrade(-478-19*d,-124+9*d);
    const t=s/41;
    return at(u,v,grade+(1.94-grade)*t+.36*t*(1-t)+h);
  }
  // Match the warehouse and studio returns at the near seam. Round
  // the exposed corner, then sink the last section under the terrain.
  const stations=[[0,.155,.90,.14],[3,.19,.86,.14],[6,.23,.83,.14],
    [8,.25,.82,.14],[34,.25,.82,.14],[36,.23,.84,.13],
    [38,.18,.88,.07],[41,.14,.92,0]];
  for(let i=1;i<stations.length;i++){
    const [a,l,r,h]=stations[i-1], [b,m,n,k]=stations[i];
    batch.quad(roads,vallejo(a,l,0),vallejo(a,r,0),vallejo(b,n,0),vallejo(b,m,0));
    for(const [d,e,edge,dir] of [[l,m,0,1],[r,n,1,-1]]){
      batch.quad(concrete,vallejo(a,edge,h),vallejo(a,d,h),vallejo(b,e,k),vallejo(b,edge,k));
      batch.quad(border,vallejo(a,d,h),vallejo(a,d,0),vallejo(b,e,0),vallejo(b,e,k));
      batch.quad(concrete,vallejo(a,d,.014),vallejo(a,d+dir*.02,.014),
        vallejo(b,e+dir*.02,.014),vallejo(b,e,.014));
      batch.quad(border,vallejo(a,edge,h),vallejo(b,edge,k),vallejo(b,edge,-.65),vallejo(a,edge,-.65));
    }
  }
  // Section through the low retaining curb and planted bank. Drop the
  // lip into a flared driveway opposite the break in the first row.
  const bank=[[-448,0],[-446,1],[-431,1],[-430,0],[-422,0],[-421,1],[-367,1],[-365,0]];
  function profile([u,k]){
    const edge=(d,h)=>at(u,-49-d,.045+d*.995/7+h*k);
    return [edge(0,0),edge(.18,0),edge(.21,.47),edge(.54,.47),edge(7,0)];
  }
  for(let i=1;i<bank.length;i++){
    const a=profile(bank[i-1]),b=profile(bank[i]);
    const drive=bank[i-1][1]===0 && bank[i][1]===0;
    const materials=[concrete,border,concrete,turf];
    materials.forEach((mat,j)=>batch.quad(drive?roads:mat,a[j],b[j],b[j+1],a[j+1]));
  }
  parkingCourt(parent,at,lotGrade);
  // The existing Broadway skyline is on the rotated Davis / Front grid.
  // Turn the perspective lines through the Davis junction instead of
  // ending the road at the terrain seam. Scenery only, behind westWalk.
  const junction=broadwayBackdrop(batch,at,roads,concrete,border,yellow,line);
  davisFrontage(batch,at,lotGrade,concrete,border,line,junction,asphalt);

  studioFrontage(batch,at,rear,lotGrade,concrete,border);
  // Return the exposed edges to the sloping terrain.
  for(const [a,b] of [[[-389,-116.8],lot[2]],[lot[2],lot[3]]]){
    const [x,z]=xy(a),[r,s]=xy(b);
    batch.quad(border,[x,lotHeight(x,z),z],[r,lotHeight(r,s),s],[r,0,s],[x,0,z]);
  }
  // The terrain grid stops at easting -450. It cuts diagonally across
  // the block behind Pier 7, leaving water between the west pavement and
  // the Commons. Tie the verge to the existing Pier 5 shoulder and tuck
  // its inland edge under the terrain. Scenery only.
  const shoulder = at(-161,-53,approachGrade(-235,-53));
  const corner = at(-161,-102,.58);
  batch.quad(turf,at(-235,-56,approachGrade(-235,-56)),shoulder,corner,at(-235,-61,.58));
  // Continue across the exposed wedge behind the adjoining road slab
  // visible on the south sightline. Stop at that slab's existing end.
  const end = at(-67,-55,.58);
  batch.quad(turf,shoulder,end,at(-67,-170,.58),corner);
  batch.quad(border,shoulder,at(-161,-53,-.14),at(-67,-55,-.14),end);
  fill(concrete,rect(-312,-235,-49,-42.7),.045);
  // Match the skew and grade of the Pier 9 sidewalk. A rectangular
  // infill here left a wedge of exposed asphalt along the diagonal.
  const walkEdge=u=>at(u,-42.88-(u+358.73)*.0195-2.15,.051);
  batch.quad(concrete,walkEdge(-389),walkEdge(-374),at(-374,-49,.045),at(-389,-49,.045));
  // Broadway turns along the south edge of the triangular parking lot.
  // Follow the angle of the NorthPark arcade in the JLL aerial, ending
  // at its far corner. Widths and the transition off the DEM are estimates.
  // Everything behind the crossing is scenery, outside the walk polygons.
  const controls = [
    // v, lot curb, yellow line, arcade curb
    [-49, -357.25, -346.215, -337],
    [-56, -357.8, -346.65, -335.5],
    [-63, -359, -348, -335.95],
    [-69, -361, -350.3, -337.95],
    [-78, -365.7, -355, -343.1],
    [-116.8, -385.7, -375, -363.1],
  ];
  // Round the short changes of heading on the approach. Evaluate
  // both curbs and the paint at the same stations. Hold the two grade
  // breaks and the Davis end section fixed.
  const sections=[controls[0]];
  const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
  for(let i=1;i<controls.length-2;i++){
    const pivot=controls[i];
    const toward=q=>mix(pivot,q,2.7/Math.abs(q[0]-pivot[0]));
    const a=toward(controls[i-1]), b=toward(controls[i+1]);
    for(const t of [0,.25,.5,.75,1]){
      sections.push(mix(mix(a,pivot,t),mix(pivot,b,t),t));
    }
  }
  // Keep the parking stripe and gutter on the crown as it flattens
  // at Davis. The outer lane follows the angle of the brick arcade.
  const [bend,davis]=controls.slice(-2);
  sections.push(bend);
  // The last 18 m twist as the crown drops. Short panels keep the
  // asphalt under the parking stripe on both diagonals of each quad.
  for(let remaining=18;remaining>0;remaining-=3)
    sections.push(mix(bend,davis,1-remaining/(bend[0]-davis[0])));
  // Split the verge at the ends of the Davis landing, and where
  // the parking court plane meets the straight edge of the lot.
  for(const v of [-103.21,-108.10,-109.622])
    sections.push(mix(bend,davis,(v-bend[0])/(davis[0]-bend[0])));
  sections.push(davis);
  sections.sort((a,b)=>b[0]-a[0]);
  // Join each cross section exactly at the curb faces. Use the same
  // longitudinal slope for paint, carriageway, gutter and sidewalk.
  const point=([v],u,lift)=>{
    const [x,z]=xy([u,v]);
    return [x,approachGrade(u,v)+lift,z];
  };
  const low=s=>s[1], high=s=>s[3];
  const outer=()=>-389, inner=()=>-312;
  // Estimated shallow crown through the bend. Return to the existing
  // flat sections at the crossing and at Davis. Paint follows the same
  // two carriageway planes, including through the grade breaks.
  const center=s=>s[2];
  const roadPoint=(s,u,offset=0)=>{
    const crown=.095*Math.min(1,(-49-s[0])/10,(s[0]+116.8)/18);
    const edge=u<center(s)?low(s):high(s);
    return point(s,u,-.13+crown*(edge-u)/(edge-center(s))+offset);
  };
  // A shared tangent at each station keeps the parking lane and
  // gutter a constant width perpendicular to the diagonal curb.
  function scaleAt(i,edge){
    if(i===0)return 1;
    const l=sections[i-1],r=sections[Math.min(sections.length-1,i+1)];
    return Math.hypot(1,(edge(r)-edge(l))/(r[0]-l[0]));
  }
  const bendDistances=[0];
  for(const [i,b] of sections.entries()){
    if(!i)continue;
    const a=sections[i-1];
    bendDistances.push(bendDistances[i-1]+Math.hypot(b[0]-a[0],center(b)-center(a)));
  }
  const courtEdge=([v,u])=>{
    const x=THREE.MathUtils.clamp(u-7,-389,-365);
    return at(x,v,v>=-56 ? .045+(-49-v)*.995/7 : lotGrade(x,v));
  };
  const sidewalk=s=>point(s,low(s)-3.1,0);
  const surface=approachAsphalt(batch,roads,bendDistances.at(-1));
  for (let i=1; i<sections.length; i++) {
    const a=sections[i-1], b=sections[i];
    const start=bendDistances[i-1],distance=bendDistances[i];
    const band=(mat,left,right,lo=0,hi=lo)=>{
      batch.quad(mat,point(a,left(a),lo),point(b,left(b),lo),
        point(b,right(b),hi),point(a,right(a),hi));
    };
    const pavement=(mat,left,right,lift=0)=>{
      batch.quad(mat,roadPoint(a,left(a),lift),roadPoint(b,left(b),lift),
        roadPoint(b,right(b),lift),roadPoint(a,right(a),lift));
    };
    pavement(surface(-10,0,start,distance),low,center);
    pavement(surface(0,10,start,distance),center,high);
    band(concrete,high,inner);
    band(concrete,s=>low(s)-3.1,low);
    // Continue the same asphalt plane around the corner. Only the
    // planted strip now takes up the fall to the Broadway sidewalk.
    const edgeA=courtEdge(a),edgeB=courtEdge(b);
    if(b[0]<-56){
      const joint=([v])=>at(-389,v,lotGrade(-389,v));
      batch.quad(asphalt,joint(a),joint(b),edgeB,edgeA);
    }
    batch.quad(a[0]<=-103.20 ? concrete : turf,edgeA,edgeB,sidewalk(b),sidewalk(a));
    for (const [edge,dir] of [[low,1],[high,-1]]) {
      // Continue the rolled crossing curb into the bend, with a separate
      // concrete gutter and a continuous reveal at the asphalt joint.
      const widthA=scaleAt(i-1,edge),widthB=scaleAt(i,edge);
      const inset=d=>s=>edge(s)+dir*d*(s===a ? widthA : widthB);
      band(border,inset(-.19),edge,.007);
      band(border,edge,inset(.055),.007,-.027);
      band(border,inset(.055),inset(.09),-.027,-.119);
      const gutter=s=>inset(s===sections[0] ? .42 : .54)(s);
      pavement(concrete,inset(.09),gutter,.011);
      pavement(line,inset(2.4),inset(2.52),.013);
    }
    // The NorthPark view shows a broken yellow centre stripe. Keep
    // the solid pair at the crossing, then clip each estimated 3 m
    // dash to the same grade breaks as the asphalt beneath it.
    if(b[0]>=-60){
      for(const offset of [-.135,.135])
        pavement(yellow,s=>s[2]+offset-.055,s=>s[2]+offset+.055,.013);
    }else{
      const edge=(station,side)=>{
        const t=(station-start)/(distance-start);
        const at=s=>roadPoint(s,center(s)+.078*side,.014);
        return mix(at(a),at(b),t);
      };
      for(let d=15;d<distance;d+=9){
        const l=Math.max(d,start),r=Math.min(d+3,distance);
        if(r>l)batch.quad(yellow,edge(l,-1),edge(r,-1),edge(r,1),edge(l,1));
      }
    }
    // Return the campus shoulder to the backdrop at Davis.
    const bottom=s=>at(inner(),s[0],-.2);
    batch.quad(border,bottom(a),bottom(b),point(b,inner(),0),point(a,inner(),0));
    if(i===sections.length-1){
      for(const [l,r,h] of [[outer,low,0],[low,high,-.13],[high,inner,0]]){
        batch.quad(border,point(b,l(b),h),point(b,r(b),h),point(b,r(b),-.65),point(b,l(b),-.65));
      }
    }
  }
  // Split on the grade break used by approachGrade, from the level
  // walk at the chamfer to the high rear edge of the next terrace.
  fill(concrete,[[-312,-49],[-312,-56],[-295,-56]],rise);
  fill(concrete,[[-312,-49],[-295,-56],[-295,-49]],rise);
  fill(concrete,rect(-295,-235,-56,-49),rise);
  // Roll the Broadway returns down into the diagonal crossing. Keep
  // both throats at full width and taper the pan outside each ramp.
  for(const {u,v,dir,pad} of broadwayRamps){
    const center=49+v;
    const end=49+pad.limit;
    const w=wall(xy([u,-49]),xy([u,-41]));
    for(const [a,b,ramp] of [[0,center-1.45,1],[center+1.45,end,-1]]){
      const section=[[0,.045],[.055,.018],[.09,-.074],[.42,-.074],[.45,-.09]];
      const joint=ramp>0?b-.65:a+.65;
      const base=ramp>0?a:b, toe=ramp>0?b:a;
      const face=(s,k)=>w.point(s,section[k][1],dir*section[k][0]);
      // Splay the gutter into the low corners and register each
      // sloping cheek at the same grade as the diagonal ramp.
      const endPoint=w.point(toe-dir*broadwayRampSkew,-.085,dir*broadwayRampRun);
      const plan=([x,,z])=>[x,z];
      ground.floor(concrete,[face(joint,0),face(toe,0),endPoint].map(plan),rampGrade(u,dir));
      for(let j=1;j<section.length;j++){
        const mat=j===3?concrete:border;
        batch.quad(mat,face(base,j-1),face(base,j),face(joint,j),face(joint,j-1));
        batch.triangle(mat,face(joint,j-1),face(joint,j),endPoint);
      }
      w.panel(border,Math.min(base,joint),Math.max(base,joint),-.09,.045,0);
      if(ramp>0)continue;
      // Turn the pan through a quarter circle from the Broadway lip
      // to the Embarcadero. At the north flare it meets a dropped curb.
      const dropped=pad===northPads;
      const target=dropped?[[0,.045],[0,-.076],[.15,-.076],[.56,-.076],[.59,-.09]]
        :[[0,.045],[.086,.029],[.15,-.076],[.56,-.076],[.59,-.09]];
      let prev=section.map((_,i)=>face(end,i));
      for(let j=1;j<=6;j++){
        const t=j/6,angle=t*Math.PI/2;
        const next=section.map(([d,y],i)=>{
          const [radius,height]=target[i];
          return w.point(end+radius*Math.sin(angle),THREE.MathUtils.lerp(y,height,t),dir*d*Math.cos(angle));
        });
        batch.triangle(border,prev[0],prev[1],next[1]);
        for(let i=2;i<next.length;i++)
          batch.quad(i===3?concrete:border,prev[i-1],prev[i],next[i],next[i-1]);
        prev=next;
      }
    }
  }
  for(const u of [-346.35,-346.08])
    batch.strip(yellow,[xy([u,-48.99]),xy([u,-46.6])],.11,-.074);
  for(const [a,b] of [[-388,-362],[-327,-263]]){
    for(const offset of [0,3.45]){
      const v=u=>-35.34-(u+331)*.018+offset;
      const w=wall(xy([a,v(a)]),xy([b,v(b)]));
      for(let s=1;s+3<w.length;s+=9)w.box(line,s,s+3,-.09,-.078,-.054,.054);
    }
  }
  // Lawn and paving follow the diagonal face of the existing complex.
  fill(turf,[[-308,-49],[-295,-49],[-295,-52.7],[-303,-51.8]],(x,z)=>rise(x,z)+.014);
  fill(turf,rect(-293,-267,-55.95,-49.1),(x,z)=>rise(x,z)+.014);

  // Behind Pier 7 the coarse hillside left a flat grey wedge between
  // the sidewalk and the stepped arcade. Follow the podium setbacks,
  // with a path between the two lawns. Everything here is off the walk.
  const lawnPoint=(u,v)=>at(u,v,pierSevenBank(v));
  for(const [l,r,farL,farR,mat] of [
    [-272,-249,-63.6,-75.5,turf],[-249,-245,-75.5,-77.5,concrete],[-245,-239.03,-77.5,-79.81,turf]
  ]){
    batch.quad(mat,lawnPoint(l,-56),lawnPoint(r,-56),lawnPoint(r,farR),lawnPoint(l,farL));
  }
  for(const [u,v] of [[-272,-63.6],[-239.03,-79.81]])
    batch.quad(border,lawnPoint(u,-56),lawnPoint(u,v),at(u,v,.58),at(u,-56,.58));

  // Return the foot of the arcade along the planted court seen through
  // the break in the skyline. The paving climbs from the verge to the
  // podium, then meets the existing hillside at the back of the block.
  const court=wall(xy([-239.03,-79.81]),xy([-277.93,-155]));
  const courtPoint=(u,d)=>court.point(u,pierSevenBank(-79.81)+.003*u-.03*d,-d);
  const bands=[[-2.6,0,concrete],[0,2.5,concrete],[2.5,2.75,border],
    [2.75,5.5,turf],[5.5,5.75,border],[5.75,10.6,concrete]];
  for(const [a,b,mat] of bands){
    const l=courtPoint(0,a),r=courtPoint(0,b);
    batch.quad(mat,l,r,courtPoint(court.length,b),courtPoint(court.length,a));
    const start=d=>at(-239.03+d,-56,pierSevenBank(-56));
    if(a>=0)batch.quad(mat,start(a),start(b),r,l);
  }

  // Ground tree trunks and their contact patches on the two actual
  // triangles of each verge section, including the bend at the corner.
  return (u,v)=>{
    if(v<-116.8 && u>-352){
      const d=(u+375)*davisCos-(v+116.8)*davisSin;
      return 1.43+davisRise(d);
    }
    if(u>-360)return approachGrade(u,v);
    if(u<=-365 && v>=-56){
      const t=(-49.54-v)/6.46;
      return (.045+.54*.995/7+.47)*(1-t)+1.04*t;
    }
    const [x,z]=xy([u,v]);
    const p=new THREE.Vector3(x,0,z);
    const planar=([x,,z])=>new THREE.Vector3(x,0,z);
    for(let i=1;i<sections.length;i++){
      const a=sections[i-1],b=sections[i];
      if(v>a[0] || v<b[0])continue;
      const l=courtEdge(a),r=courtEdge(b),m=sidewalk(b),n=sidewalk(a);
      for(const [A,B,C] of [[l,r,m],[l,m,n]]){
        const weights=THREE.Triangle.getBarycoord(p,...[A,B,C].map(planar),new THREE.Vector3());
        if(weights && Math.min(weights.x,weights.y,weights.z)>=-1e-5)
          return weights.dot(new THREE.Vector3(A[1],B[1],C[1]));
      }
    }
    return approachGrade(u,v);
  };
}

// The Davis block between NorthPark and the Commons rises over the
// middle of the terrain grid. Share the near sidewalk with the shops.
const davisCos=1/Math.hypot(1,20/38.8), davisSin=20/38.8*davisCos;
const davisStart=24*davisCos;
const davisRise=d=>.51*Math.max(0,Math.min((d-davisStart)/(60-davisStart),(104-d)/44));

// Continue the existing intersection onto the rotated Davis grid.
// Widths estimated from the two mapped building lines. These faces
// stay in the scenery batch behind the Broadway walking boundary.
function davisBlock(batch,section,start,junction,roads,concrete,border,yellow,line){
  const near=-24*davisSin,far=junction.s;
  const center=-.6,half=6.54;
  const surface=approachAsphalt(batch,roads,104-davisStart);
  function profile(d,flare,lip,crown){
    const point=(s,h)=>{
      const t=THREE.MathUtils.clamp((s-near)/(far-near),0,1);
      const y=1.43+.2*t+davisRise(d);
      return section(s,y).point(d,h);
    };
    const row=[point(center,-.13+crown)];
    for(const side of [-1,1]){
      const width=half+flare;
      const lane=(offset,h)=>point(center+side*offset,h);
      const edge=side<0 ? Math.max(-14,-d*davisSin/davisCos) : 12.4;
      row.push([
        lane(width-.46,-.13+crown*.46/width),
        lane(width-.07,-.118),
        lane(width,lip),
        lane(width+.2,lip),
        point(edge,0),
      ]);
    }
    return row;
  }
  // Turn both sidewalk edges over the old diagonal shoulder. Fan the
  // asphalt from the Broadway seam to the gutter, leaving a full-depth
  // landing against each building and lowering only the crossing lip.
  const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
  const mouth=profile(davisStart,0,-.116,0);
  const pivot=mix(start.point(start.right,-.13),junction.point(junction.right,-.13),.5);
  for(const [j,corner,turns] of [
    [1,start,[[12,-5.93],[14,-6.57],[16,-7.02],[18,center-half]]],
    [2,junction,[[18.08,7.19],[18.67,6.52],[19.48,6.09],[20.32,center+half]]],
  ]){
    const edge=mouth[j];
    const foot=corner.point(corner.right,0);
    let top=foot,base=corner.point(corner.right,-.13);
    for(const [d,s] of turns){
      const y=foot[1];
      const row=section(s,y);
      const a=row.point(d,0),b=row.point(d,-.13);
      batch.triangle(roads,pivot,base,b);
      batch.quad(border,base,b,a,top);
      batch.triangle(concrete,top,a,corner.point(davisStart,0));
      top=a;
      base=b;
    }
    const back=corner.point(davisStart,0);
    batch.triangle(concrete,top,back,edge[3]);
    batch.triangle(concrete,top,edge[3],edge[2]);
    batch.triangle(border,top,edge[2],edge[1]);
    batch.triangle(border,top,edge[1],base);
    batch.triangle(concrete,base,edge[1],edge[0]);
    batch.triangle(roads,pivot,base,edge[0]);
    batch.triangle(roads,pivot,edge[0],mouth[0]);

  }
  // Subdivide the two changes of crown. Otherwise the long diagonal
  // of each asphalt quad can cut through the narrower painted strips.
  const transition=(a,b,rising)=>Array.from({length:7},(_,i)=>{
    const t=i/6;
    return [a+(b-a)*t,0,0,.064*(rising ? t : 1-t)];
  });
  const stations=[[davisStart,0,-.116,0],[25.5,0,-.116,0],
    ...transition(27.16,32,true),[60,0,0,.064],...transition(94,100,false),
    [102,.35,-.06,0],[104,1.82,-.13,0]];
  const lift=p=>[p[0],p[1]+.012,p[2]];
  let prev=mouth;
  for(let i=1;i<stations.length;i++){
    const station=stations[i],next=profile(...station);
    const start=stations[i-1][0],end=station[0];
    for(const j of [1,2]){
      const a=prev[j],b=next[j],side=j===1 ? -1 : 1;
      batch.quad(surface(0,side*10,start-davisStart,end-davisStart),prev[0],next[0],b[0],a[0]);
      for(const [k,mat] of [concrete,border,border,concrete].entries())
        batch.quad(mat,a[k],b[k],b[k+1],a[k+1]);
      if(i===1){
        for(let k=0;k<5;k++){
          const x=(k+.24)/5,y=(k+.7)/5;
          batch.quad(line,lift(mix(prev[0],a[0],x)),lift(mix(next[0],b[0],x)),
            lift(mix(next[0],b[0],y)),lift(mix(prev[0],a[0],y)));
        }
      }
      if(start>=27.16 && end<=100){
        const stripe=(mat,offset,w)=>{
          const mark=(row,x)=>mix(row[0],row[j][0],x/(half-.46));
          batch.quad(mat,lift(mark(prev,offset)),lift(mark(next,offset)),
            lift(mark(next,offset+w)),lift(mark(prev,offset+w)));
        };
        stripe(yellow,.075,.11);
        stripe(line,4.12,.11);
      }
    }
    prev=next;
  }
  // Let the unmarked intersection run down into the existing terrain.
  const [x,,z]=section(center,0).point(111,0);
  const dx=x-prev[0][0],dz=z-prev[0][2];
  const lower=([x,,z])=>[x+dx,.96,z+dz];
  for(const side of prev.slice(1)){
    let a=prev[0];
    for(const b of side){
      batch.quad(roads,a,b,lower(b),lower(a));
      a=b;
    }
  }
}

// Estimated curb returns and grades from the campus aerial, mapped
// building corners and terrain samples. Cross-sections are perpendicular
// to Broadway after the oblique join to the last approach section.
function broadwayBackdrop(batch,at,roads,concrete,border,yellow,line) {
  const cos=davisCos, sin=davisSin;
  const section=(s,y,left,right)=>({
    s,y,
    point:(d,h)=>at(-375-s*sin+d*cos,-116.8-s*cos-d*sin,y+h),
    left,right,
  });
  const start={
    point:(d,h)=>at(-375+d/cos,-116.8,1.43+h),
    left:-10.7*cos, right:11.9*cos,
  };
  const junction=section(8,1.63,-1.9,17.8);
  davisBlock(batch,section,start,junction,roads,concrete,border,yellow,line);
  // The aerial shows the striped crossing just beyond the Davis turn.
  // Ease the curb returns into the narrower block using a common grade.
  const turn=section(9,1.655,-1.28,17.13);
  const tangent=section(10.3,1.6875,-1.02,16.81);
  const near=section(12,1.73,-.95,16.7);
  // Round the two corners at Front inside the existing crossing.
  // Each side follows the approach grade to the tangent, then drops
  // flush with the asphalt. Keep the painted lanes straight.
  const far=section(94,3,-.95,16.7);
  const end=section(97,3.05,-3.95,19.7);
  const back=section(111,3.29,-3.95,19.7);
  const inland=section(114,3.31,-.95,16.7);
  // Feather the last section into the terrain behind the skyline.
  const last=section(132,2.52,-.95,16.7);
  function strip(mat,a,b,l,r,h,k=h) {
    batch.quad(mat,a.point(l(a),h),b.point(l(b),h),b.point(r(b),k),a.point(r(a),k));
  }
  const north=s=>s.left,south=s=>s.right;
  const outside=()=>-14*cos,inside=()=>davisStart;
  // Continue the crowned approach past the Davis crosswalk. Fade it
  // out at both ends so the transverse paint and the Front turn stay
  // on their original planes. Use the same profile for the gutter,
  // lane stripes and running surface.
  const length=far.s-near.s;
  const asphalt=approachAsphalt(batch,roads,length);
  function straight(a,b) {
    const middle=(near.left+near.right)/2,half=(near.right-near.left)/2;
    const point=(s,d,lift)=>{
      const rise=.084*Math.min(1,(s.s-near.s)/10,(far.s-s.s)/10);
      return s.point(d,-.13+rise*(1-Math.abs(d-middle)/half)+lift);
    };
    const band=(mat,l,r,h=0,k=h)=>{
      batch.quad(mat,point(a,l,h),point(b,l,h),point(b,r,k),point(a,r,k));
    };
    const surface=(l,r)=>asphalt(l,r,a.s-near.s,b.s-near.s);
    band(surface(-10,0),a.left,middle);
    band(surface(0,10),middle,a.right);
    for(const [edge,dir] of [[a.left,1],[a.right,-1]]){
      band(border,edge,edge+dir*.07,.13,.014);
      band(concrete,edge+dir*.07,edge+dir*.48,.014,.009);
      band(line,edge+dir*2.35,edge+dir*2.47,.013);
      band(yellow,middle+dir*.08,middle+dir*.20,.013);
    }
  }
  const along=s=>section(s,near.y+(s-near.s)*(far.y-near.y)/length,near.left,near.right);
  const approach=along(near.s+10),exit=along(far.s-10);
  for(const [a,b] of [[start,junction],[junction,turn],[turn,tangent],[tangent,near],
    [near,approach],[approach,exit],[exit,far],[end,back],[inland,last]]){
    const crossing=a===start||a===end;
    const ramp=a===junction||a===turn||a===tangent;
    const run=a===near||a===approach||a===exit;
    // Short strips through each changing crown keep the paint on
    // the triangles below it. The constant middle needs just one.
    if(run){
      const n=a===approach?1:8;
      let prev=a;
      for(let i=1;i<=n;i++){
        const next=i===n?b:along(a.s+(b.s-a.s)*i/n);
        straight(prev,next);
        prev=next;
      }
    }else strip(roads,a,b,north,south,-.13);
    const shoulder=crossing?roads:concrete;
    const h=crossing?-.13:0;
    for(const [edge,limit,dir] of [[north,outside,1],[south,inside,-1]]){
      if(a===start && limit===inside)continue; // Davis curb returns
      strip(border,a,b,limit,limit,h,-1);
      if(ramp){
        // Lower just the ramp at each end of the zebra crossing.
        // Keep the sidewalk against the buildings at full height.
        const row=s=>{
          const lip=s===turn||s===tangent?-.116:0;
          return [s.point(limit(s),0),s.point(edge(s)-1.85*dir,0),s.point(edge(s),lip),
            s.point(edge(s)+.07*dir,-.116),s.point(edge(s)+.48*dir,-.121)];
        };
        const left=row(a),right=row(b);
        for(let i=0;i<4;i++)batch.quad(i===2?border:concrete,left[i],right[i],right[i+1],left[i+1]);
      }else strip(shoulder,a,b,limit,edge,h);
    }
    if(crossing||run)continue;
    if(ramp){
      for(let x=-.45;x<16;x+=1.22)strip(line,a,b,()=>x,()=>x+.56,-.118);
      continue;
    }
    for(const [edge,dir] of [[north,1],[south,-1]]){
      strip(border,a,b,edge,edge,-.13,0);
      strip(border,a,b,edge,s=>edge(s)+dir*.42,-.122);
      strip(line,a,b,s=>edge(s)+dir*2.35,s=>edge(s)+dir*2.47,-.11);
    }
    for(const offset of [-.14,.14]){
      const middle=s=>(s.left+s.right)*.5+offset;
      strip(yellow,a,b,s=>middle(s)-.06,s=>middle(s)+.06,-.11);
    }
  }
  function corner(a,b) {
    // The sidewalk stays at full height along the frontage. Only the
    // final part of the radius slopes down toward the crossing.
    const seam=[a.point(outside(a),0)];
    let prev=a,h=0;
    for(let j=1;j<=6;j++){
      const angle=j*Math.PI/12,t=Math.sin(angle),flare=3*(1-Math.cos(angle));
      const next=j===6 ? b : section(a.s+(b.s-a.s)*t,a.y+(b.y-a.y)*t,
        a.left-flare,a.right+flare);
      const k=-.13*Math.max(0,(j-3)/3);
      strip(roads,prev,next,north,south,-.13);
      for(const [edge,limit,dir] of [[north,outside,1],[south,inside,-1]]){
        const p=prev.point(edge(prev),h),q=next.point(edge(next),k);
        batch.quad(concrete,prev.point(limit(prev),h),p,q,next.point(limit(next),k));
        batch.quad(border,p,q,next.point(edge(next),-.13),prev.point(edge(prev),-.13));
        batch.quad(border,prev.point(limit(prev),h),next.point(limit(next),k),
          next.point(limit(next),-1),prev.point(limit(prev),-1));
        strip(border,prev,next,edge,s=>edge(s)+dir*.42,-.122);
      }
      seam.push(next.point(outside(next),k));
      prev=next;
      h=k;
    }
    return seam;
  }
  const east=corner(far,end),west=corner(inland,back);

  // The base terrain showed through between the Broadway and Vallejo
  // paving limits. Resurface just the interstitial strip against the
  // existing Cove facade. This is skyline geometry outside navigation.
  // Share the exact rolled edges above, then pick up the two curbs.
  const front=(s,d,y)=>section(s,y,0,0).point(d,0);
  const profiles=[[east,west]];
  for(const [d,y,z] of [[-16,3.01,3.36],[-48,2.59,2.86],[-85,2.27,2.64],[-90.91,2.15,2.48]]){
    const curb=(s,dir,h)=>{
      const lift=d===-90.91?0:.13;
      return [front(s+dir*3,d,h),front(s,d,h),front(s,d,h-lift)];
    };
    profiles.push([curb(97,-1,y),curb(111,1,z)]);
  }
  const lower=([x,y,z])=>[x,y-1.25,z];
  for(let i=1;i<profiles.length;i++){
    const prev=profiles[i-1],next=profiles[i];
    for(let j=0;j<2;j++){
      const a=prev[j],b=next[j];
      batch.quad(border,a[0],b[0],lower(b[0]),lower(a[0]));
      if(i===1){
        for(let k=1;k<a.length;k++)batch.triangle(concrete,a[k-1],a[k],b[0]);
        batch.triangle(concrete,a.at(-1),b[0],b[1]);
        batch.triangle(border,a.at(-1),b[1],b[2]);
      }else{
        batch.quad(concrete,a[0],a[1],b[1],b[0]);
        batch.quad(border,a[1],a[2],b[2],b[1]);
      }
    }
    batch.quad(roads,prev[0].at(-1),prev[1].at(-1),next[1][2],next[0][2]);
  }
  const [left,right]=profiles.at(-1);
  for(const [a,b] of [[left[0],left[1]],[left[1],right[1]],[right[1],right[0]]])
    batch.quad(border,a,b,lower(b),lower(a));
  for (const [a,b] of [[outside(junction),junction.left],[junction.right,inside(junction)]]) {
    batch.quad(border,junction.point(a,-.13),junction.point(b,-.13),junction.point(b,0),junction.point(a,0));
  }
  return [junction.point(outside(junction),0),junction.point(outside(junction),-.13)];
}

// OSM tram ways 122595702 and 706534251. The two stops sit on
// opposite sides of Broadway. Ease back to the Pier 9 rail endpoints.
const railStations=[
  [-235,-24.1,-27.7],[-261,-23.22,-27.08],[-304.27,-22.04,-26.11],[-330.97,-21.97,-25.83],
  [-345.95,-21.60,-25.47],[-358.38,-21.31,-25.07],[-368,-21.46,-25.22],[-389,-22.78,-26.4],
];
const bedHalf=1.32, shoulder=.65, crossingHalf=1.66;
function trackLimits(station){
  const i=railStations.findIndex(([u])=>u<=station);
  const [u,a,b]=railStations[i-1],[v,c,d]=railStations[i];
  const t=(station-u)/(v-u);
  return [THREE.MathUtils.lerp(a,c,t)+bedHalf+shoulder,THREE.MathUtils.lerp(b,d,t)-bedHalf-shoulder];
}

function broadwayTracks(batch,ground,wall,solid,concrete,warning){
  const rail=solid('#adafa7',.36),groove=solid('#403d39'),edge=solid('#8f8c81');
  // The photograph shows a smooth concrete crossing through the
  // cobbled right of way. Split at the walking axes so paint, panels
  // and joints stop at the rail bed. Keep the original rail profiles.
  const bed=solid('#b9b2ac'),panel=concrete.clone();
  bed.map=new THREE.TextureLoader().load(new URL('./textures/pier-31-setts.webp',import.meta.url).href);
  bed.map.colorSpace=THREE.SRGBColorSpace;
  bed.map.wrapS=bed.map.wrapT=THREE.RepeatWrapping;
  bed.map.repeat.setScalar(.42);
  bed.map.rotation=-Math.atan2(11,63.9);
  bed.map.anisotropy=8;
  bed.userData.groundTiling=true;
  panel.color.set('#d5d1ca');
  const crossingAxes=[northCross[4][0],southCross[4][0]];
  function trackSurface(u,a,b,v,c,d,atPierSeven){
    const level=atPierSeven?railGrade:-.086;
    const breaks=[0,1];
    for(const axis of crossingAxes)for(const offset of [-crossingHalf,crossingHalf]){
      const t=(axis+offset-u)/(v-u);
      if(t>0&&t<1)breaks.push(t);
    }
    // End the bevels within three metres instead of stretching the
    // taper over an entire station interval.
    for(const station of [-386,crossingAxes[0]-4,crossingAxes[1]+4,-265]){
      if(station<u && station>v)breaks.push((station-u)/(v-u));
    }
    breaks.sort((l,r)=>l-r);
    const x=t=>THREE.MathUtils.lerp(u,v,t);
    const near=t=>THREE.MathUtils.lerp(a,c,t)+bedHalf;
    const far=t=>THREE.MathUtils.lerp(b,d,t)-bedHalf;
    for(let j=1;j<breaks.length;j++){
      const i=breaks[j-1],k=breaks[j];
      const crossing=crossingAxes.findIndex(axis=>Math.abs(x((i+k)/2)-axis)<crossingHalf);
      const cross=crossing!==-1;
      const strip=(mat,from,to)=>ground.floor(mat,[
        [x(i),from(i)],[x(k),from(k)],[x(k),to(k)],[x(i),to(i)]
      ].map(xy),level);
      strip(cross?panel:bed,near,far);
      for(const [limit,sign] of [[near,1],[far,-1]]){
        strip(edge,limit,t=>limit(t)+sign*.21);
        // The boarding side is poured as part of the landing below.
        if(cross && (crossing===0?sign===1:sign===-1))continue;
        if(atPierSeven){
          // The Pier 5 bed is 1.95 m from each track axis and stands
          // above the road. Roll the shoulder into the asphalt instead
          // of leaving daylight under the last 26 m of the track bed.
          const section=t=>{
            const station=x(t),y=railGrade(...xy([station,limit(t)]));
            const width=THREE.MathUtils.lerp(1.95-bedHalf,shoulder,t);
            const vertex=(d,h)=>{
              const [px,pz]=xy([station,limit(t)+sign*d]);
              return [px,h,pz];
            };
            // Reach full width at the adjoining flat concrete shoulder
            // and leave the same small reveal as the bed at Broadway.
            return [vertex(.21,y),vertex(width,y),
              vertex(width+.10*(1-t),roadHeight(station))];
          };
          const [a,b,c]=section(i),[d,e,f]=section(k);
          ground.quad(panel,a,d,e,b);
          ground.quad(edge,b,e,f,c);
        }else strip(panel,t=>limit(t)+sign*.21,t=>limit(t)+sign*shoulder);
        // Low separator opposite each platform, tapering to the flush
        // shoulder before the crossing. The junction itself stays flat.
        const middle=x((i+k)/2);
        const north=middle<crossingAxes[0]-crossingHalf && sign<0;
        const south=middle>crossingAxes[1]+crossingHalf && sign>0 && middle< -261;
        if(!north && !south)continue;
        const axis=north?crossingAxes[0]:crossingAxes[1];
        const height=t=>.115*THREE.MathUtils.smoothstep(Math.abs(x(t)-axis),crossingHalf,4)
          *THREE.MathUtils.smoothstep(x(t),-389,-386)*THREE.MathUtils.smoothstep(-x(t),261,265);
        const vertex=(t,offset,lift)=>{
          const [px,pz]=xy([x(t),limit(t)+sign*offset]);
          return [px,(typeof level==='function'?level(px,pz):level)+lift*height(t),pz];
        };
        const rim=[[.22,0],[.26,.84],[.31,1],[.57,1],[.64,0]];
        for(let m=1;m<rim.length;m++){
          const a=rim[m-1],b=rim[m];
          batch.quad(m===3?panel:edge,vertex(i,...a),vertex(k,...a),vertex(k,...b),vertex(i,...b));
        }
      }
    }
  }

  const railGrade=(x,z)=>-.086+.046*(pierCoordinates(x,z)[0]+261)/26;
  for(let i=1;i<railStations.length;i++){
    const [u,a,b]=railStations[i-1],[v,c,d]=railStations[i];
    const atPierSeven=i===1;
    trackSurface(u,a,b,v,c,d,atPierSeven);
    for(const [start,end] of [[a,c],[b,d]]){
      const w=wall(xy([u,start]),xy([v,end]));
      for(const offset of [-.7175,.7175]){
        if(atPierSeven){
          for(const [mat,width,lo,hi] of [[groove,.088,-.033,-.067],[rail,.035,-.025,-.061]]){
            batch.quad(mat,w.point(0,lo,offset-width),w.point(0,lo,offset+width),
              w.point(w.length,hi,offset+width),w.point(w.length,hi,offset-width));
          }
          continue;
        }
        w.box(groove,0,w.length,-.093,-.067,offset-.088,offset+.088);
        w.box(rail,0,w.length,-.069,-.061,offset-.035,offset+.035);
      }
      beam(batch,groove,w.point(0,5.75,0),w.point(w.length,5.75,0),.018);
    }
  }
  for(const ring of platforms){
    ground.floor(concrete,ring.map(xy),.12);
    for(let i=0;i<ring.length;i++){
      const w=wall(xy(ring[i]),xy(ring[(i+1)%ring.length]));
      w.panel(edge,0,w.length,-.09,.12);
    }
  }
  for(const [a,b] of [[[-364.5,-19.66],[-387.4,-19.24]],[[-326.77,-27.80],[-302.41,-28.38]]])
    batch.strip(warning,[xy(a),xy(b)],.36,.126);
  // The street photo shows a continuous concrete table across the
  // tracks. Keep the whole crossing flat. The grade up to the island
  // starts at the edge of that table, clear of the through walk.
  for(const [index,path] of [northCross,southCross].entries()){
    const dir=index===0?-1:1, axis=path[4][0],at=axis+dir*crossingHalf;
    const v=path[index===0?3:5][1],landing=v-dir*.95;
    const limit=x=>trackLimits(x)[index]+dir*(shoulder-.21);
    // Split the landing at the same change in rail tangent as the bed.
    const stations=[axis-crossingHalf,axis+crossingHalf];
    for(const [x] of railStations)if(Math.abs(x-axis)<crossingHalf)stations.push(x);
    stations.sort((a,b)=>a-b);
    for(let i=1;i<stations.length;i++){
      const a=stations[i-1],b=stations[i];
      // Match the ramp toe vertex for vertex to avoid a hairline
      // crack when the world positions are rounded to GPU precision.
      const section=x=>[limit(x),v+dir*.85,v,v-dir*.85,landing].map(d=>xy([x,d]));
      const left=section(a),right=section(b);
      for(let j=1;j<left.length;j++)
        ground.floor(panel,[left[j-1],right[j-1],right[j],left[j]],-.086);
    }

    // Land on the two surveyed edges either side of the platform
    // centre. Follow their skew rather than overlapping the platform.
    const island=platforms[index],tip=island[0];
    const point=([x,d],h)=>{const [px,pz]=xy([x,d]);return [px,h,pz];};
    const center=point([at,v],-.086),end=point(tip,.12);
    for(const side of [-1,1]){
      const p=side>0?island[1]:island.at(-1);
      const width=.85*side;
      const start=point([at,v+width],-.086);
      const finish=point([tip[0]+width*(p[0]-tip[0])/(p[1]-tip[1]),tip[1]+width],.12);
      ground.quad(concrete,center,start,finish,end);
      // Fill the strip between the north ramp and the track shoulder.
      // Match the existing crossing and taper into the island's nose.
      if(index===0 && side<0){
        const toe=point([at,trackLimits(at)[index]],-.086);
        const corner=point(island.at(-1),.12);
        ground.quad(concrete,start,toe,corner,finish);
        batch.quad(edge,point([at,trackLimits(at)[index]],-.09),point(island.at(-1),-.09),corner,toe);
      }else{
        const foot=([x,,z])=>[x,-.09,z];
        batch.quad(edge,foot(start),foot(finish),finish,start);
      }
    }
  }
}

// Sun-bleached asphalt across the Broadway junction. Preserve the
// original aggregate map and grade. The lighter running lanes and seams
// are fitted to the Broadway street photograph, fading at both joins.
function broadwayAsphalt(roads){
  // Continue the wheel bands across the graded Pier 7 section. Bring
  // the aggregate up to the lighter Pier 5 mix over the last few metres.
  const length=389-235;
  const canvas=document.createElement('canvas');
  canvas.width=length*8;canvas.height=512;
  const ctx=canvas.getContext('2d');
  ctx.setTransform(8,0,0,-8,389*8,0);
  const shade=ctx.createLinearGradient(0,-49,0,-4);
  shade.addColorStop(0,'#000');
  for(const y of [-39,-35.7,-32.25,-15.45,-12,-8.55]){
    for(const [d,color] of [[-1.7,'#363533'],[-.93,'#383736'],[0,'#41403e'],[.93,'#393837'],[1.7,'#363533']])
      shade.addColorStop((y+d+49)/45,color);
  }
  shade.addColorStop(1,'#000');
  ctx.fillStyle=shade;ctx.fillRect(-389,-56,length,56);
  // Carry the lighter aggregate through the intersection. Tie the
  // wheel bands to the promenade's skew and shade the curbside strip.
  ctx.save();
  ctx.transform(1,-.016,0,1,0,-.016*263-5.52);
  const paving=ctx.createLinearGradient(0,0,0,-15);
  for(const [d,tint] of [[0,'#14191b'],[.8,'#232428'],[2.4,'#38383c'],[3,'#5c5c5c'],
    [4,'#3e3e42'],[4.9,'#595859'],[5.85,'#3d3e42'],[6.6,'#56565a'],
    [7.5,'#414145'],[8.4,'#585759'],[9.3,'#414145'],[10.2,'#57565a'],
    [11,'#434345'],[11.9,'#555459'],[12.8,'#404045'],[15,'#30303100']])
    paving.addColorStop(d/15,tint);
  ctx.fillStyle=paving;ctx.fillRect(-389,-15,length,15);
  ctx.restore();
  const fade=ctx.createLinearGradient(-389,0,-235,0);
  fade.addColorStop(0,'#000');fade.addColorStop(.16,'#0000');
  fade.addColorStop(.93,'#0000');fade.addColorStop(1,'#403b34');
  ctx.fillStyle=fade;ctx.fillRect(-389,-56,length,56);
  // Break up the continuous wheel bands with fine, deterministic grain.
  const pixels=ctx.getImageData(0,0,canvas.width,canvas.height);
  let state=196831110;
  for(let i=0;i<pixels.data.length;i+=4){
    state=(Math.imul(state,1664525)+1013904223)>>>0;
    const scale=.75+.5*state/4294967296;
    for(let j=i;j<i+3;j++)pixels.data[j]*=scale;
  }
  ctx.putImageData(pixels,0,0);
  const map=new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace;
  const [x,z]=xy([-389,-64]),[a,b]=xy([-388,-64]);
  const c=a-x,s=b-z;
  map.matrixAutoUpdate=false;
  map.matrix.set(c/length,-s/length,-(x*c+z*s)/length,
    s/64,c/64,(z*c-x*s)/64,0,0,1);
  const mat=roads.clone();
  mat.emissive.set('#ffffff');mat.emissiveMap=map;
  mat.emissiveIntensity=.72;
  return mat;
}

function crossing(batch,ground,wall,solid,concrete,roads,frontage){
  const white=solid('#dbd9cb'),warning=solid('#c5ab5d');
  const asphalt=broadwayAsphalt(roads);
  ground.floor(asphalt,rect(-389,-261,-56,-3.30).map(xy),-.09);
  // Close the 26 m gap where the former terrain cut met the end of
  // Pier 5. The tracks above interpolate between the two existing pairs
  // of rail heads. Leave the road outside the walking polygons.
  const grade=(x,z)=>roadHeight(pierCoordinates(x,z)[0]);
  // Follow the curb skew instead of cutting horizontally across the
  // lower lip. Terminate the asphalt beneath the stone return.
  const approach=[[-261,-42.7],[-235,-42.7],[-235,pierSevenCurb(-235)+.02],
    [-261,pierSevenCurb(-261)+.02]].map(xy);
  ground.floor(asphalt,approach,grade);
  const border=solid('#98958a');
  // Carry the inland gutter from the Broadway walk to the start of
  // the Pier 5 curb. Match the graded asphalt along its whole length.
  const edge=(u,d,h)=>{const [x,z]=xy([u,-42.7+d]);return [x,h,z];};
  // Interpolate the full curb section, including the top arris and
  // battered face. The old gutter floated on the square curb box.
  const start=[[-.09,.055],[.04,.055],[.068,.044],[.09,.019],
    [.10,-.074],[.15,-.076],[.52,-.067],[.56,-.09]];
  const end=[[-.19,.051],[.035,.051],[.064,.041],[.078,.017],
    [.078,-.059],[.18,-.069],[.32,-.069],[.37,-.074]];
  const pan=u=>{
    const t=THREE.MathUtils.smoothstep(u,-249,-235);
    return start.map(([d,y],i)=>{
      const [offset,h]=end[i];
      const height=i<4 ? THREE.MathUtils.lerp(y,h,t)
        : roadHeight(u)+THREE.MathUtils.lerp(y+.09,h+.074,t);
      return edge(u,THREE.MathUtils.lerp(d,offset,t),height);
    });
  };
  // Follow the same gutter back to the Broadway ramp. The earlier
  // square kerb left a break in the drainage channel north of Pier 7.
  const tie=[[-.10,.045],[-.025,.049],[.05,.053],[.086,.029],
    [.11,-.076],[.15,-.076],[.56,-.064],[.59,-.09]];
  let left=tie.map(([d,h])=>edge(-312,d,h));
  for(const u of [-306,-261,-249,-245.5,-242,-238.5,-235]){
    const right=pan(u);
    for(let i=1;i<left.length;i++)
      ground.quad(i===6?concrete:border,left[i-1],right[i-1],right[i],left[i]);
    left=right;
  }
  const rear=wall(xy([-261,-56]),xy([-235,-56]));
  rear.panel(border,0,rear.length,-2.3,approachGrade(-261,-56));
  // Paint the actual graded surface through the bend. Use a depth
  // bias for distant views instead of lifting the paint above the road.
  const stripe=white.clone();
  stripe.polygonOffset=true;
  stripe.polygonOffsetFactor=-1;
  stripe.polygonOffsetUnits=-1;
  for(const v of [-36.6,-33.15,-14.2]){
    const slope=v===-14.2?-.031:.016;
    for(let u=-259;u<-238;u+=8){
      const end=xy([u+2.8,v+slope*(u+263.8)]);
      const lane=wall(xy([u,v+slope*(u+261)]),end);
      const y=grade(...lane.origin),h=grade(...end);
      batch.quad(stripe,lane.point(0,y,-.055),lane.point(lane.length,h,-.055),
        lane.point(lane.length,h,.055),lane.point(0,y,.055));
    }
  }
  // OSM 913953321 follows the bend from the Broadway stop line to
  // Pier 5. Match its buffer there and split at the change in road grade.
  // Width and hatch spacing are estimates shared with the adjacent lane.
  const cycle=[[-327.37,-7.55],[-303.48,-7.8],[-261,-8.465],[-235,-8.87]];
  for(let i=1;i<cycle.length;i++){
    const [a,v]=cycle[i-1],[b,z]=cycle[i];
    const mark=(u,d)=>{
      const [x,depth]=xy([u,v+(z-v)*(u-a)/(b-a)+d]);
      return [x,roadHeight(u),depth];
    };
    // Shape the parking strip between the concrete gutter and cycle
    // stripe. Fade the cross slope out at the stop bar and Pier 7.
    // Preserve the bottom of the channel and the flush lane markings.
    if(b<=-261){
      const parking=u=>{
        const edge=curb(u)-.59;
        const lane=v+(z-v)*(u-a)/(b-a)+1.035;
        const lift=.019*Math.min(1,(u-cycle[0][0])/3,(-261-u)/3);
        return [0,.18,.88,1].map((t,j)=>{
          const [x,y]=xy([u,THREE.MathUtils.lerp(edge,lane,t)]);
          return [x,-.09+lift*[0,.32,1,0][j],y];
        });
      };
      let previous=parking(a);
      for(const u of [cycle[0][0]+3,-264,b].filter(u=>u>a&&u<=b)){
        const next=parking(u);
        for(let j=1;j<next.length;j++)
          ground.quad(asphalt,previous[j-1],next[j-1],next[j],previous[j]);
        previous=next;
      }
    }
    for(const d of [-2.07,-.98,.98])
      batch.quad(stripe,mark(a,d-.055),mark(a,d+.055),mark(b,d+.055),mark(b,d-.055));
    for(let u=b-3.2;u>a;u-=3.2)
      batch.quad(stripe,mark(u,-2.07),mark(u+.2,-2.07),mark(u+1.58,-.98),mark(u+1.38,-.98));
  }
  sidewalk(batch,ground,wall,solid,concrete,frontage);
  // OSM 196831110/122 are ladder crossings. Fit each half separately
  // between the dropped curb and its concrete rail panel. Leave the
  // platform connectors clear and keep the markings flush with the road.
  function ladder(a,b){
    const w=wall(xy(a),xy(b));
    const paint=(l,r,near,far)=>{
      const p=(u,d)=>w.point(u,-.086,d);
      batch.quad(white,p(l,near),p(r,near),p(r,far),p(l,far));
    };
    const count=Math.round(w.length/1.14),pitch=w.length/count;
    for(let j=0;j<count;j++){
      const x=(j+.5)*pitch;
      paint(x-.24,x+.24,-1.32,1.32);
    }
    for(const d of [-1.38,1.38])paint(0,w.length,d-.06,d+.06);
  }
  for(const [path,pads] of [[southCross,southPads],[northCross,northPads]]){
    const u=path[4][0],[near,far]=trackLimits(u);
    // Stop 15 cm short of the 1.7 m wide boarding ramps.
    ladder([pads.east,curb(pads.east)-.66],[u,path===northCross ? northCross[3][1]+1.05 : near+.16]);
    ladder([u,path===southCross ? southCross[5][1]-1.05 : far-.16],[pads.west,pads.limit+.72]);
  }
  // Stop bars on the two approaches, clear of the tram shoulders.
  for(const [u,v,w] of [[-361.4,-39.3,-28.1],[-328,-19.35,-7.6]])
    batch.strip(white,[xy([u,v]),xy([u,w])],.32,-.076);
  // The diagonal crossing connects the two west pads. Follow its axis
  // for the grade as well as the paint so the ends meet both curbs.
  for(const {u,v,dir} of broadwayRamps){
    const end=u+dir*broadwayRampRun,delta=-dir*broadwayRampSkew;
    const ramp=[[u,v-1.45],[end,v-1.45+delta],[end,v+1.45+delta],[u,v+1.45]].map(xy);
    ground.floor(concrete,ramp,rampGrade(u,dir));
  }
  const crossBroadway=wall(...broadwayRamps.map(({u,v})=>xy([u,v])));
  for(let j=2;j<crossBroadway.length-2.2;j+=1.14)
    crossBroadway.box(white,j,j+.48,-.083,-.072,-1.36,1.36);
  broadwayTracks(batch,ground,wall,solid,concrete,warning);
  const lamp=solid('#637776'),plate=solid('#dad8cd');
  for(const [u,v,base] of [[-350.2,1.35,.054],[...platformLamp,.12]]){
    const [x,z]=xy([u,v]);
    turned(batch,lamp,x,z,[[base,.23],[base+.085,.27],[base+.205,.18],[.8,.14],[3.72,.082],[3.90,.11]],12);
    const w=wall(xy([u,v]),xy([u+1,v]));
    w.box(lamp,-.37,.37,3.7,4.05,-.054,.054);
    w.panel(plate,-.29,.29,3.78,3.96,.057);
  }
}

// Esri aerial opposite Pier 7. The longer court follows the street,
// while the six smaller courts turn with the brick podium. Distances
// to the existing sidewalk and screen heights are estimates. All of
// these faces sit behind the public walk and are scenery only.
function pierSevenCourts(batch,wall,solid,concrete,commons){
  const apron=solid('#74855a'), playing=solid('#465f7a'), edge=solid('#9f9c89');
  const rail=solid('#354443'), line=solid('#e0dfce');
  // Keep the stripes and painted fields separate at long viewing distances.
  for(const [mat,bias] of [[playing,-1],[line,-2]]){
    mat.polygonOffset=true;
    mat.polygonOffsetFactor=bias;
    mat.polygonOffsetUnits=bias;
  }
  const screen=rail.clone();
  screen.transparent=true;
  screen.opacity=.26;
  screen.depthWrite=false;
  // The 50 m terrain grid crests at 2 m near the south fence.
  // Carry the podium apron over that crest, with a small step up
  // to the playing surface. The northern court meets the lower bank.
  const row=wall(commons[3],commons[0]);
  const project=(s,d)=>{const [x,,z]=row.point(s,0,-d);return [x,z];};
  // A continuous path between the raised courts and the arcade.
  const path=wall(project(0,0),project(48.9,0));
  const shade=solid('#716e63');
  path.box(concrete,0,path.length,.42,2.04,-5.6,0);
  path.box(apron,0,path.length,.42,2.08,-9.5,-5.6);
  path.box(edge,0,path.length,2.08,2.16,-5.92,-5.6);
  path.box(shade,0,path.length,2.04,2.055,-.69,0);
  function courts(w,depth,n,m,top){
    const L=w.length;
    const pt=(u,d,y)=>w.point(u,y,d);
    const panel=(mat,l,r,near,far,h)=>batch.quad(mat,pt(l,near,h),pt(r,near,h),pt(r,far,h),pt(l,far,h));
    w.box(edge,0,L,.44,top-.09,0,depth);
    w.box(apron,0,L,top-.09,top,0,depth);
    // The dark windscreen turns around both banks, broken by the
    // posts at the court divisions. Keep a break onto the access path.
    function fence(x,d,u,v,bays){
      const start=pt(x,d,0),end=pt(u,v,0);
      const run=wall([start[0],start[2]],[end[0],end[2]]);
      const len=run.length;
      run.panel(screen,0,len,top,top+2.92);
      run.box(rail,0,len,top+2.9,top+2.96,-.03,.03);
      for(let i=0;i<=bays;i++){
        const p=len*i/bays;
        run.box(rail,p-.047,p+.047,top,top+3.02,-.047,.047);
      }
    }
    fence(0,0,L,0,9);
    fence(0,depth,L,depth,9);
    fence(0,0,0,depth,3*m);
    fence(L,1.5,L,depth,3*m);
    for(let i=0;i<n;i++)for(let j=0;j<m;j++){
      const x=L*(i+.5)/n,d=depth*(j+.5)/m;
      const half=n===1?11.88:6.7, width=n===1?5.48:3.05;
      const service=n===1?6.4:2.13;
      panel(playing,x-half,x+half,d-width,d+width,top+.012);
      const stripe=(l,r,a,b)=>panel(line,x+l,x+r,d+a,d+b,top+.024);
      for(const side of [-1,1]){
        for(const u of [half,service])stripe(side*u-.04,side*u+.04,-width,width);
        stripe(-half,half,side*width-.04,side*width+.04);
        if(n===1)stripe(-half,half,side*4.12-.04,side*4.12+.04);
        w.box(rail,x-.04,x+.04,top,top+1,d+side*(width+.3)-.04,d+side*(width+.3)+.04);
      }
      if(n===1)stripe(-service,service,-.04,.04);
      else for(const l of [-half,service])stripe(l,l+half-service,-.04,.04);
      const net=(k,h)=>pt(x,d+k*(width+.3),top+h);
      for(const k of [-1,1]){
        batch.quad(screen,net(0,.05),net(k,.05),net(k,.99),net(0,.86));
        batch.quad(line,net(0,.86),net(k,.99),net(k,1.04),net(0,.91));
      }
    }
  }
  courts(wall(xy([-228,-56.35]),xy([-201,-56.35])),12.2,1,1,1.52);
  courts(wall(project(16.9,36.5),project(48.9,36.5)),27,2,3,2.18);
}

export function buildBroadwayWaterfront(batch,ground,wall,solid,parent,concrete,roads,buildings,project,instanceFixture){
  promenade(batch,ground,wall,solid,parent,concrete,instanceFixture);
  const paving=arcadePaving(concrete);
  const frontage=concrete.clone();
  crossing(batch,ground,wall,solid,paving,roads,frontage);
  const frontageGrade=westFrontage(batch,ground,wall,solid,parent,paving,roads);
  const commons=buildings.find(b=>!b.part && !b.n && b.p[0].join(',')===commonsKey)?.p.slice(0,-1).map(project);
  buildBroadwayCorner(batch,wall,solid,parent,footprint.map(xy),frontageGrade,commons);
  if(commons)pierSevenCourts(batch,wall,solid,concrete,commons);
  // Stay behind the existing walk notch at the former terrace gate.
  // The warmer court slab follows the outside edges of the glass.
  const deck=paving.clone();
  deck.color.set('#dbb897');
  ground.floor(deck,rect(-323.64,-306.12,4.76,14.96).map(xy),.065);
  // The facade and open arches sit beyond the dynamic shadow map.
  // Project their opaque surfaces onto both the apron and the patio.
  const existing=new Set(batch.parts.keys());
  broadwayTerrace(batch,parent,wall(xy([-306.12,4.76]),xy([-306.12,14.96])),solid);
  facade(batch,wall,solid,parent,buildings,project);
  const layers=[];
  for(const [mat,vertices] of batch.parts){
    if(!existing.has(mat)&&!mat.transparent)layers.push([vertices,'#fff']);
  }
  const axis=wall(xy([-368,-6]),xy([-367,-6]));
  const sun=GroundSunMask.fromTriangles(layers,{
    origin:axis.origin,axisU:[axis.tx,axis.tz],axisV:[axis.tz,-axis.tx],
    size:[64,36],throwPerMetre:[-.52,-.18],referenceHeight:.054,shade:[.45,.49,.59]
  },16);
  sun.apply(frontage,[1,0,0]);
  sun.apply(deck,[1,0,0]);
}
