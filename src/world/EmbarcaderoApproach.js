// Ferry Building approach. Local metres from OpenStreetMap contributors
// (ODbL), cycle track 1435896595 / 913953321 and roadways 850162146–148.
// Widths, curb heights and paint are estimates from the plaza aerials.
import * as THREE from 'three';
import { beam, turned } from './WaterfrontFixtures.js';
import {GroundSunMask} from './GroundSunMask.js';
import { marketLanding, plazaLimits, plazaRoadEdge, plazaPalms } from './HarryBridgesPlaza.js';
import {hotelTrees} from './SteuartStreetTrees.js';
import {missionBikeLink,missionLandingY,offsetPath} from './MissionCrossing.js';
import {missionHotelWalk,missionCrosswalks} from './MissionSteuart.js';
import {warningPanel} from './CurbWarnings.js';

const survey=[
  missionBikeLink[0],[-233.9,-192.1],[-246.3,-196.7],[-259.9,-197.9],
  [-293.7,-201],[-301.2,-199.8],[-307.1,-198.9],[-311.6,-199.4],
  [-315.9,-199.9],[-320.8,-200.5],[-332.1,-205.1],[-348.7,-206.9],
  [-353.7,-207.5],[-368.1,-209.3],[-384.7,-212.6],[-398.7,-211.7],
  [-404,-212.7],[-417.5,-215],[-432.3,-217.6],[-436.2,-218.3],
  [-447,-223],[-450.3,-224.4],[-502.9,-233.8],[-515.6,-232.5],
  [-519.8,-233.3],[-524.8,-234.2],[-535.9,-239.7],[-558.7,-241.397],
];
// The WETA and Ferry loading pockets and the Don Chee turn have swept returns.
// Blend the survey chords over a few metres, keeping the original
// station for the parking stripes. The ramps retain their straight
// bearings. Drive the curb mesh, walk heights and apron from one line.
const cycle=survey.flatMap(([x,z],i)=>{
  if(![-233.9,-246.3,-293.7,-301.2,-307.1,-320.8,-332.1,-384.7,-398.7,-436.2,-450.3,-502.9,-515.6,-524.8,-535.9].includes(x))return [[x,z]];
  const [ax,az]=survey[i-1],[bx,bz]=survey[i+1];
  // Stop the north bends at the ends of the 1.35 m crossing flares.
  const limit=x===-515.6 ? .75 : x===-524.8 ? 1.55 : 3.8;
  const span=Math.min(limit,.4*(ax-x),.4*(x-bx));
  const left=span*(az-z)/(ax-x),right=span*(bz-z)/(x-bx);
  return Array.from({length:7},(_,j)=>{
    const t=j/6;
    return [x+span*(1-2*t),z+left*(1-t)**2+right*t*t];
  });
});
const roadY=-.079, walkY=.031;
export const northRoadJoin=cycle.at(-1)[0];
const market=[-418,11.9];
const crossings=[[-315.9,2.05],market,[-519.8,2.1]];
const lip=1.58, run=1.62;

// From the Ferry Building and Pier 1 the upper downtown facades are
// several hundred metres behind the hotel. Feather the longer sightline
// along the waterfront and back to the usual street haze inland.
export function promenadeVisibility({x,z}){
  const {smoothstep}=THREE.MathUtils;
  const along=smoothstep(x,-835,-650)*(1-smoothstep(x,-305,-142));
  const inland=z-(.17*x-145);
  return along*(1-smoothstep(inland,55,165));
}

// All survey lines run north (decreasing x). Intersect each at the same
// stations so the sloping gutter never cuts diagonally across a bike bend.
function pathZ(path,x){
  const i=path.findIndex(([a])=>a<=x);
  if(i<0)return path.at(-1)[1];
  if(!i)return path[0][1];
  const [a,b]=path[i-1],[c,d]=path[i];
  return b+(d-b)*(x-a)/(c-a);
}
// The continuous bed below covers the main tracks south of the plaza.
// Resume the generic strips beyond the island, allowing for the skew.
export function northTrackBed(path){
  const north=plazaLimits[0]+.4;
  return [[north,pathZ(path,north)],...path.filter(([x])=>x<north)];
}
const edge=x=>pathZ(cycle,x)-lip;
// Return the protected lane to the Pier 1 apron at the next road vertex.
// The apron must stop at the same bend or it covers the asphalt. Keep the
// back of the flare clear at the northern crossing. Offsets are estimates.
const apronStart=-524.8;
export const northApronEdge=cycle.filter(([x])=>x<=apronStart).reverse()
  .map(([x],i)=>[x,edge(x)-(i===0?0:.46)]);
export const southApronEdge=cycle.filter(([x])=>x>=-310).map(([x])=>[x,edge(x)-run]);
southApronEdge.push([-310,edge(-310)-run]);

// WETA Plaza looking inland. OSM palm nodes 13605369993–96 sit on
// the road side of the tracks, between Mission and the Don Chee turn.
export const approachPalms=[[-250.9,-182.8],[-264.3,-184.1],[-278.1,-185.2],[-291.6,-186.4]];
const medianEnds=[-239,-243,-295,-299];
function medianWidth(x){
  const [a,b,c,d]=medianEnds;
  return 2.35*Math.max(0,Math.min(1,(a-x)/(a-b),(x-d)/(c-d)));
}

// Shade the apron under the projecting street wall and dining canopy.
// The mask stays on the pavement, independent of its scored concrete UVs.
function hotelPaving(concrete){
  const pavement=concrete.clone();
  pavement.color.set('#d2d1d0');
  pavement.map=concrete.map.clone();
  pavement.map.repeat.setScalar(1/2.1);
  pavement.map.rotation=.029;
  const sheet=document.createElement('canvas');
  sheet.width=1024;sheet.height=512;
  const pen=sheet.getContext('2d');
  pen.fillStyle='#000';
  pen.fillRect(0,0,1024,512);
  pen.setTransform(14,0,0,-14,14*300,512-14*166);
  // Project the four window stacks across the terrace. Keep the shade
  // parallel to the brick wall so it fades before the clear curb walk.
  pen.save();
  pen.translate(-237.2,-146.13);
  pen.rotate(.028);
  const shade=pen.createLinearGradient(0,-6,0,0);
  shade.addColorStop(0,'#000');
  shade.addColorStop(.65,'#737373');
  shade.addColorStop(1,'#ccc');
  pen.fillStyle=shade;
  pen.fillRect(-34.2,-6,34.2,6.3);
  for(const mid of [-3.82,-11.45,-20,-29.44]){
    const shadow=pen.createLinearGradient(0,-3.5,0,0);
    shadow.addColorStop(0,'rgba(255,255,255,0)');
    shadow.addColorStop(1,'rgba(255,255,255,.68)');
    pen.fillStyle=shadow;
    pen.fillRect(mid-2.8,-3.5,5.6,3.5);
  }
  pen.restore();
  for(const [x,z] of hotelTrees){
    const canopy=pen.createRadialGradient(x,z,0,x,z,3.8);
    canopy.addColorStop(0,'#eee');
    canopy.addColorStop(.35,'#757575');
    canopy.addColorStop(1,'rgba(0,0,0,0)');
    pen.fillStyle=canopy;
    pen.fillRect(x-4,z-4,8,8);
  }
  const mask=new GroundSunMask(new THREE.CanvasTexture(sheet),{
    origin:[-300,-166],axisU:[1,0],axisV:[0,1],size:[1024/14,512/14],
    throwPerMetre:[0,0],referenceHeight:.016,shade:[.31,.37,.44],
  });
  return mask.apply(pavement,new THREE.Vector3(1,0,0));
}

// Carry the inland carriageway around the same bend as footway
// 669627685. Estimated corner radii return to the Mission ramp and
// the Don Chee platform. Leave the turning tracks outside the curb.
function hotelFrontage(batch,ground,landward,{asphalt,concrete,white,stone,gutter}){
  const inner=x=>landward(x)+5.4;
  // Cubic returns tangent to the existing long curb and the end walks.
  // Preserve the crossing and platform endpoints and the surveyed bend.
  const knots=[-236,-252.2,-269.4,-285.4,-289.9].map(x=>[x,inner(x)]);
  const bend=(a,b,c,d)=>Array.from({length:11},(_,j)=>{
    const t=j/11,u=1-t;
    return a.map((v,i)=>v*u**3+3*b[i]*u*u*t+3*c[i]*u*t*t+d[i]*t**3);
  });
  // Round off the chords either side of the hotel without shifting the
  // mapped corners. The edge line follows the carriageway through the
  // bend, ending at the tangencies rather than curling up the returns.
  const frontage=[knots[0]];
  for(let i=1;i<knots.length-1;i++){
    const a=knots[i-1],b=knots[i],c=knots[i+1];
    const toward=p=>b.map((v,j)=>v+(p[j]-v)*Math.min(.4,3.6/Math.abs(p[0]-b[0])));
    const from=toward(a),to=toward(c);
    for(let j=0;j<=6;j++){
      const t=j/6,u=1-t;
      frontage.push(b.map((v,k)=>from[k]*u*u+2*v*u*t+to[k]*t*t));
    }
  }
  frontage.push(knots.at(-1));
  batch.strip(white,offsetPath(frontage,2.27),.11,-.059);
  // Use the full landing width of markedCrossing, leaving its inclined
  // surface exposed between the two returns. Positive d faces Steuart.
  const crossing=missionCrosswalks.find(([start])=>start===missionHotelWalk.at(-1));
  const [near]=offsetPath(crossing,1.85),[far]=offsetPath(crossing,-1.85);
  const [a,b]=offsetPath(missionHotelWalk.slice(0,2),1.88);
  const mission=[[a[0]+.045*(b[0]-a[0]),a[1]+.045*(b[1]-a[1])],
    ...bend(b,[b[0]+.03,-153.7],[-227.8,-154.05],near),near];
  const lip=[
    ...bend(far,[-229.45,-161.06],[-232.32,inner(-236)+.43],frontage[0]),
    ...frontage.slice(0,-1),
    ...bend(frontage.at(-1),[-294.3,inner(-289.9)+.39],[-296,-162.24],[-296.2,-158.3]),
    [-296.2,-158.3],[-296.37,-153.2],
  ];
  const grade=.016;
  // Join a continuous slab to the hotel base, following the hotel
  // service recess. Only the existing footways grant player access.
  const paving=hotelPaving(concrete);
  ground.strip(paving,missionHotelWalk.slice(0,2),4.3,.012);
  ground.floor(paving,[...mission.slice(1),...lip,[-292,-153.2],[-292.2,-145],[-282,-144],
    [-277,-123],[-271,-122],[-270,-143],[-231,-142],[-229.2,-146],[-229.5,-152.26]],grade);
  // Sweep the same rolled edge down Mission and around the block.
  // Fold the curb and gutter into the ramp at both end stations.
  function returnCurb(path,landing){
    const sections=[[0,grade],[.28,.022],[.31,.004],[.325,-.073],[.68,-.078]]
      .map(([d,y])=>offsetPath(path,d).map(([x,z],i)=>{
        const t=Math.min(1,Math.abs(i-landing)/4);
        const [u,v]=path[i];
        return [u+(x-u)*t,grade+(y-grade)*t,v+(z-v)*t];
      }));
    for(let i=1;i<path.length;i++)for(let j=1;j<sections.length;j++){
      const a=sections[j-1],b=sections[j];
      ground.quad(j===4?gutter:stone,a[i-1],a[i],b[i],b[i-1]);
    }
  }
  returnCurb(mission,mission.length-1);
  returnCurb(lip,0);
  for(let i=1;i<lip.length;i++){
    const [x,z]=lip[i-1],[u,v]=lip[i];
    // Back the variable-width returns below the normal road surface.
    ground.floor(asphalt,[[x,z],[u,v],[u,landward(u)],[x,landward(x)]],-.084);
  }
  // Cover the gap between Mission's perpendicular road end and the
  // oblique Embarcadero strip, beneath the ramp and zebra crossing.
  ground.floor(asphalt,[far,[-229.2,-164],[-215,-163],[-215,-152],b,near],-.094);
  // The planting strip marks the outer edge of the restaurant
  // terrace. Leave the footway and the Mission corner at their old widths.
  const bed=asphalt.clone();
  bed.color.set('#a39078');
  for(const [x,z] of hotelTrees){
    batch.floor(bed,[[x-1.24,z-.86],[x+1.24,z-.86],[x+1.24,z+.86],[x-1.24,z+.86]],grade+.006);
  }
  for(let x=-240;x>-290;x-=9){
    batch.strip(white,[[x,landward(x)-.6],[x-3,landward(x-3)-.6]],.125,-.058);
  }
}

// The pale standards in the Steuart Tower aerial stand on the
// road side of the tracks, clear of the Market crossing. Fit the
// crossarms to both surveyed track axes rather than a constant gauge.
// Pole spacing, wire height and deflection between supports are estimates.
function plazaOverhead(batch,tracks,solid){
  const enamel=solid('#dddcd4',.43),wire=solid('#3b4244',.44),lens=solid('#ebe8d7');
  lens.emissive.set('#828381');
  const sites=[-503,-467,-433,-403,-371,-341];
  const contact=5.72;
  const rows=sites.map(x=>tracks.slice(0,2).map(path=>pathZ(path,x)));
  for(const [i,x] of sites.entries()){
    // Keep the entire foot inside the stripe 1.94 m off the track axis.
    const [outer,inner]=rows[i],z=outer-1.62;
    turned(batch,wire,x,z,[[roadY,.235],[-.016,.235],[.012,.205]],16);
    turned(batch,enamel,x,z,[[.012,.205],[.15,.205],[.25,.174],[1.06,.166],
      [1.18,.146],[6.04,.108],[6.22,.134],[6.31,.098],[8.18,.088],[8.27,.15],[8.37,0]],16);
    const reach=inner+.42;
    beam(batch,enamel,[x,6.18,z],[x,6.18,reach],.112);
    beam(batch,enamel,[x,7.87,z],[x,6.18,reach-.26],.058);
    for(const side of [-1,1]){
      const tip=x+side*1.26;
      beam(batch,enamel,[x,8.05,z],[x+side*.57,8.05,z],.069);
      beam(batch,enamel,[x+side*.57,8.05,z],[tip,8.37,z],.069);
      turned(batch,enamel,tip,z,[[8.04,.189],[8.10,.196],[8.27,.114],[8.44,.068],[8.47,0]],12);
      turned(batch,lens,tip,z,[[7.71,0],[7.75,.091],[7.94,.159],[8.04,.139]],12);
    }
    for(const [j,d] of rows[i].entries()){
      beam(batch,wire,[x,contact,d],[x,6.18,d],.046);
      if(!i)continue;
      const point=t=>[THREE.MathUtils.lerp(sites[i-1],x,t),
        contact-.32*t*(1-t),THREE.MathUtils.lerp(rows[i-1][j],d,t)];
      for(let n=0;n<6;n++)beam(batch,wire,point(n/6),point((n+1)/6),.026);
    }
  }
}

export function buildEmbarcaderoApproach(batch,ground,solid,[road,inland],tracks,{asphalt,concrete,paving,white,roadbed,shade}){
  // Lighter pavement through the Market crossing in the Hyatt view.
  // Keep the material change between the two cycle-lane tapers.
  const marketRoad=asphalt.clone();
  marketRoad.map=new THREE.TextureLoader().load(new URL('./textures/herb-caen-asphalt.webp',import.meta.url).href);
  marketRoad.map.colorSpace=THREE.SRGBColorSpace;
  marketRoad.map.wrapS=marketRoad.map.wrapT=THREE.RepeatWrapping;
  marketRoad.map.repeat.setScalar(.19);
  marketRoad.map.anisotropy=8;
  marketRoad.color.setRGB(1.28,1.25,1.19);
  // In the overhead plaza photograph the pale rectangle ends at
  // the two Market side lines. Keep the flanking travel lanes dark.
  const crossingSurface=marketRoad.clone();
  crossingSurface.color.setRGB(1.83,1.81,1.78);
  // Carry the textured wearing course up to the plaza. Keep the
  // south lane darker than the concrete through the Market crossing.
  const flankRoad=marketRoad.clone();
  flankRoad.color.multiplyScalar(.47);
  const green=flankRoad.clone(),gutter=solid('#928e84'),stone=solid('#b7b2a4');
  green.color.setRGB(.65,1.88,1.32);
  green.emissive.set('#35614c');
  green.emissiveIntensity=.56;
  const ballast=concrete.clone();
  ballast.color.set('#ceae91');
  const start=cycle[0][0],end=northRoadJoin;
  const apronLine=northApronEdge.toReversed();
  const landward=x=>pathZ(inland,x);
  const bike=x=>pathZ(cycle,x);
  const axis=x=>pathZ(road,x);
  const railEdge=x=>pathZ(tracks[0],x)-1.72;
  const dividerEdge=x=>railEdge(x)-medianWidth(x);
  const clearance=x=>Math.min(...crossings.map(([c,w])=>Math.abs(x-c)-w));
  const curbHeight=x=>{
    const distance=clearance(x);
    if(distance<.001)return roadY;
    if(distance>1.349)return walkY;
    return roadY+(walkY-roadY)*distance/1.35;
  };
  // A flush stone edge continues across the Market landing. Taper it
  // before the tactile panels and follow the same grade as the walk.
  const capWidth=.29, flushWidth=.095;
  const marketDistance=x=>Math.abs(x-market[0])-market[1];
  const stoneWidth=x=>flushWidth+(capWidth-flushWidth)*Math.min(1,Math.max(0,marketDistance(x)/1.35));
  const sideLine=.16;
  // Loading bays beside the two Ferry arcades. Split the road mesh at
  // the parking limits and at both tips of each striped approach.
  const pockets=[[-332.1,-384.7],[-450.3,-502.9]];
  const taper=6,drop=x=>axis(x)-4.38;
  const ferryFront=x=>x>pockets[1][1]-taper && x<pockets[0][0]+taper;
  const loading=flankRoad.clone();
  loading.color.multiplyScalar(1.28);
  const stations=new Set([start,end,-310,...plazaLimits,...medianEnds]);
  for(const [a,b] of pockets)for(const x of [a+taper,a,b,b-taper])stations.add(x);
  for(const sign of [-1,1])stations.add(market[0]+sign*(market[1]-sideLine));
  for(const line of [cycle,road,...tracks.slice(0,2)]){
    for(const [x] of line)if(x<start && x>end)stations.add(x);
  }
  for(const crossing of crossings){
    const [c,w]=crossing;
    // Split where the inner stone edge meets level pavement. On the
    // Market flares it widens linearly as the ramp narrows to zero.
    const toe=crossing===market ? flushWidth : capWidth;
    const join=1.35*(run-toe)/(run+capWidth-toe);
    for(const sign of [-1,1])for(const d of [0,join,1.35])stations.add(c+sign*(w+d));
  }
  const stops=[...stations].sort((a,b)=>b-a);
  const ring=(a,b,lo,hi)=>[[a,lo(a)],[b,lo(b)],[b,hi(b)],[a,hi(a)]];
  const paint=(mat,a,b,lo,hi,y)=>batch.floor(mat,ring(a,b,lo,hi),y);
  const line=(a,b,path,offset,width,y)=>paint(white,a,b,
    x=>path(x)+offset-width/2,x=>path(x)+offset+width/2,y);

  // Split the wearing course at both edge stripes instead of
  // floating the green surface and paint above the road. The inner
  // white line begins at the gutter. Keep a single ground polygon
  // across the material seams for feet and the sloped curb returns.
  const laneBands=[[gutter,0,.17],[white,.17,.275],[green,.275,2.9475],
    [white,2.9475,3.0525]];
  const fromEdge=d=>x=>edge(x)+d;

  // Carry the white line around the taper, keeping the parking
  // surface between it and the bike lane even through a curb bend.
  const bikeEdge=fromEdge(3.0525);
  function loadingSection(a,b,[start,end],roadway){
    const boundary=x=>{
      const base=THREE.MathUtils.clamp(x,end,start);
      const t=Math.abs(x-base)/taper;
      return THREE.MathUtils.lerp(drop(base),bikeEdge(x)+.065,t);
    };
    const inside=x=>boundary(x)-.065, outside=x=>boundary(x)+.065;
    const bay=ring(a,b,bikeEdge,inside);
    if(a===start+taper)bay.pop();
    if(b===end-taper)bay.splice(1,1);
    batch.floor(loading,bay,roadY);
    paint(white,a,b,inside,outside,roadY);
    paint(roadway,a,b,outside,railEdge,roadY);
  }

  // The Steuart oblique shows narrow white bars framed by two continuous
  // lines across the pale roadway. Cut them into the wearing course at grade.
  // Each section follows both the ramp and the diverging track alignment.
  function marketSection(a,b){
    const at=t=>x=>edge(x)+.35+t*(railEdge(x)-edge(x)-.55);
    const band=(mat,lo,hi)=>paint(mat,a,b,at(lo),at(hi),roadY);
    ground.register(ring(a,b,edge,railEdge),roadY);
    paint(gutter,a,b,edge,at(0),roadY);
    paint(crossingSurface,a,b,at(1),railEdge,roadY);
    if(marketDistance((a+b)/2)>-sideLine){
      band(white,0,1);
      return;
    }
    let last=0;
    for(let j=0;j<10;j++){
      const lo=(j+.38)/10,hi=(j+.62)/10;
      band(crossingSurface,last,lo);
      band(white,lo,hi);
      last=hi;
    }
    band(crossingSurface,last,1);
  }

  // The boarding platform sits between the two tracks and the road, so
  // follow the rail alignment rather than broadening a constant road strip.
  for(let i=1;i<stops.length;i++){
    const a=stops[i-1],b=stops[i],mid=(a+b)/2;
    const byMarket=mid>=-447 && mid<=-384.7;
    // Stop the new wearing course at the Mission track joint. The
    // short overlap south of it is paved by the Mission road strips.
    const byHotel=mid> -384.7 && mid< -235;
    // Continue the wearing course and rolled curb to the Pier 1 crossing.
    const byNorthWing=mid< -447;
    const roadway=byMarket ? marketRoad :
      byHotel || byNorthWing ? flankRoad : asphalt;
    const crossing=clearance(mid)<=0;
    // The short Mission overlap has a separate raised bike bed.
    const integrated=mid < -235;
    const onMarket=marketDistance(mid)<=0;
    if(onMarket){
      marketSection(a,b);
    }else if(integrated && !crossing){
      ground.register(ring(a,b,edge,railEdge),roadY);
      for(const [mat,lo,hi] of laneBands)paint(mat,a,b,fromEdge(lo),fromEdge(hi),roadY);
      const pocket=pockets.find(([hi,lo])=>mid<hi+taper && mid>lo-taper);
      if(pocket)loadingSection(a,b,pocket,roadway);
      else paint(roadway,a,b,bikeEdge,railEdge,roadY);
    }else ground.floor(roadway,ring(a,b,edge,railEdge),roadY);
    if(medianWidth(mid)>0){
      // Taper both ends before the switches. Scale the curb width too,
      // so the cap never crosses itself or overlaps the running rails.
      const profile=x=>{
        const z=railEdge(x), w=medianWidth(x);
        return [[x,roadY,z],[x,.046,z-.012*w],[x,.046,z-.115*w],
          [x,.034,z-.12*w],[x,.034,z-.88*w],[x,.046,z-.885*w],
          [x,.046,z-.988*w],[x,roadY,z-w]];
      };
      const left=profile(a),right=profile(b);
      for(let j=1;j<left.length;j++){
        ground.quad(j===4?ballast:stone,left[j-1],right[j-1],right[j],left[j]);
      }
    }
    if(mid<-235 && mid>plazaLimits[1]){
      const back=x=>pathZ(tracks[1],x)+1.66;
      ground.floor(roadbed,ring(a,b,railEdge,back),-.075);
      // Back the widening inland shoulder below the curved rail turnout.
      ground.floor(asphalt,ring(a,b,back,x=>landward(x)-4.6),-.084);
    }else if(mid<plazaLimits[0]){
      ground.floor(ballast,ring(a,b,railEdge,x=>pathZ(tracks[1],x)+1.66),-.064);
    }
    const h0=curbHeight(a),h1=curbHeight(b);
    const za=edge(a),zb=edge(b);
    const grade=(x,z)=>{
      const base=h0+(h1-h0)*(x-a)/(b-a);
      const curb=za+(zb-za)*(x-a)/(b-a);
      return Math.min(walkY,base+(walkY-roadY)*(curb-z)/run);
    };
    const top=x=>edge(x)-run*(walkY-curbHeight(x))/(walkY-roadY);
    if(onMarket){
      // Seat the stone threshold in the ramp. One continuous slope supports
      // the full crossing, including the joints at both changes of finish.
      const toe=fromEdge(-flushWidth);
      ground.register(ring(a,b,top,edge),grade);
      paint(stone,a,b,toe,edge,grade);
      paint(paving,a,b,top,toe,grade);
    }else if(h0<walkY || h1<walkY){
      // The flares are triangular. Eliminate the coincident vertex at their tips.
      const ramp=ring(a,b,top,edge);
      if(h0===walkY)ramp.pop();
      if(h1===walkY)ramp.splice(1,1);
      ground.floor(paving,ramp,grade);
    }
    // The north quay already has a concrete deck. Only fill the strip
    // behind the curb, avoiding double paving under the broad apron.
    const back=mid<apronStart ? x=>pathZ(apronLine,x) : x=>edge(x)-7.5;
    // Inlay the stone cap in the level frontage. Retain the graded
    // ramps and their triangular ends on either side of Market.
    const flushCap=ferryFront(mid) && h0===walkY && h1===walkY;
    if(flushCap){
      ground.register(ring(a,b,back,top),walkY);
      const joint=fromEdge(-capWidth);
      paint(paving,a,b,back,joint,walkY);
      paint(stone,a,b,joint,edge,walkY);
    }else ground.floor(paving,ring(a,b,back,top),walkY);
    if(h0>roadY || h1>roadY){
      if(integrated){
        // Roll the curb face into the gutter. Its projection falls to
        // zero at each end of the existing flush accessible crossing.
        const lip=(x,h)=>{
          const rise=h-roadY, z=edge(x);
          return [[x,h,z],[x,h-.13*rise,z+.25*rise],[x,h-.92*rise,z+.31*rise],[x,roadY,z+.54*rise]];
        };
        const l=lip(a,h0),r=lip(b,h1);
        for(let j=1;j<l.length;j++)batch.quad(j===3?gutter:stone,l[j-1],r[j-1],r[j],l[j]);
      }else{
        batch.quad(stone,[a,roadY,edge(a)],[b,roadY,edge(b)],[b,h1,edge(b)],[a,h0,edge(a)]);
      }
    }
    if(!flushCap && (h0>roadY || h1>roadY)){
      const pan=byMarket ? .32 : .17;
      if(!integrated || crossing)paint(gutter,a,b,edge,fromEdge(pan),roadY+.004);
      // Follow the loading pockets south of Don Chee Way as well.
      // Carry the cap down the flares to each flush crossing.
      const cap=(x,z)=>[x,grade(x,z)+.004,z];
      // Align the quad diagonal with the triangular end of the flare.
      if(h1===walkY && h0<walkY){
        batch.quad(stone,cap(b,zb),cap(b,zb-stoneWidth(b)),cap(a,za-stoneWidth(a)),cap(a,za));
      } else {
        batch.quad(stone,cap(a,za),cap(b,zb),cap(b,zb-stoneWidth(b)),cap(a,za-stoneWidth(a)));
      }
    }
    if(crossing)continue;
    // The protected lane shifts behind loading bays and returns to the
    // carriageway at crossings. Leave the gutter exposed along the curb.
    if(!integrated){
      paint(green,a,b,x=>bike(x)-1.36,x=>bike(x)+1.42,-.069);
      for(const offset of [-1.36,1.42])line(a,b,bike,offset,.105,-.057);
    }
    line(a,b,dividerEdge,-.22,.12,-.057);
  }

  // Join the tapered Pier 14 apron at Mission. Its edge cuts diagonally
  // from the back of the Ferry curb to the bike lane at the ramp flare.
  // Split at the surveyed bend and keep both ends at the adjacent grades.
  const [x0,z0]=southApronEdge[0];
  const [x1,z1]=missionBikeLink.at(-1);
  const backZ=x=>z0+(z1-1.60-z0)*(x-x0)/(x1-x0);
  const section=([x,z])=>{
    const t=(x-x0)/(x1-x0), curb=z-lip-.02*t;
    const h=x===x0?walkY:missionLandingY;
    return {
      back:[x,missionLandingY,backZ(x)], edge:[x,h,curb],
      cap:[x,h+.004,curb-.29], surface:[x,h+.004,curb],
      bottom:[x,-.085,curb], drain:[x,-.064,curb], pan:[x,-.064,curb+.17],
      near:z-1.36-.20*t,far:z+1.42+.14*t,
    };
  };
  for(let i=1;i<missionBikeLink.length;i++){
    const a=section(missionBikeLink[i-1]),b=section(missionBikeLink[i]);
    if(i===missionBikeLink.length-1){
      ground.floor(paving,[a.back,a.edge,b.edge].map(([x,,z])=>[x,z]),missionLandingY);
    }else ground.quad(paving,a.back,a.edge,b.edge,b.back);
    batch.quad(stone,a.bottom,b.bottom,b.edge,a.edge);
    batch.quad(stone,a.cap,a.surface,b.surface,b.cap);
    batch.quad(gutter,a.drain,a.pan,b.pan,b.drain);
    const x=a.edge[0],u=b.edge[0];
    batch.floor(green,[[x,a.near],[x,a.far],[u,b.far],[u,b.near]],-.061);
    for(const side of ['near','far']){
      batch.strip(white,[[x,a[side]],[u,b[side]]],.10,-.055);
    }
  }

  // Across from the Center the surveyed road and rails diverge. Carry
  // asphalt under both Washington crossings to the edge of the track bed,
  // following every bend instead of tapering back to a constant width.
  const north=inland.at(-1)[0];
  // Leave the PierOne crossing bars and their margins clear of paint.
  const landings=[[-608.5,-612.8],[-643.8,-648.1]];
  const stationsNorth=new Set([end,north,...landings.flat()]);
  for(const [x] of [...road,...tracks[0]])if(x<end && x>north)stationsNorth.add(x);
  const sections=[...stationsNorth].sort((a,b)=>b-a);
  for(let i=1;i<sections.length;i++){
    const a=sections[i-1],b=sections[i];
    // Overlap the skew cut at the join, then stay inside the existing lane.
    ground.floor(asphalt,ring(a,b,x=>axis(x)+(x===end ? -1 : 4.9),railEdge),roadY);
    if(!landings.some(([l,r])=>a<=l && b>=r)){
      line(a,b,railEdge,-.22,.12,-.057);
    }
  }

  // At Don Chee the track diverges just before the island tip. Bridge
  // the exposed subgrade on both sides of the triangular refuge.
  for(const [a,b,k] of [[-320.5,-318.1,1.5/3.5],[-318.1,-315.7,1.4/4.6]]){
    const rim=x=>-178.1+(x+318.1)*k;
    ground.floor(concrete,ring(a,b,x=>rim(x)-1.7,rim),
      (x,z)=>.05+.123*(z-rim(x))/1.7);
  }
  for(const [a,b,k] of [[-319.1,-317.1,-1/5.2],[-317.1,-315.1,-1.4/3.6]]){
    const rim=x=>-175.3+(x+317.1)*k;
    ground.floor(concrete,ring(a,b,rim,x=>rim(x)+1.5),
      (x,z)=>.05-.112*(z-rim(x))/1.5);
  }
  ground.floor(paving,[[-314,-158.4],[-309.4,-158.4],[-308.8,-156.5],[-313.4,-156.5]],
    (x,z)=>.012+.074*(z+156.5)/1.9);

  // Carry the warning strip around changes in the surveyed curb bearing.
  // Panel depths and side margins are visual estimates.
  for(const [c,w] of crossings){
    const ends=[c+w-.12,...cycle.map(([x])=>x).filter(x=>Math.abs(x-c)<w-.12),c-w+.12];
    const at=(x,d)=>[x,edge(x)-d];
    for(let i=1;i<ends.length;i++){
      const a=ends[i-1],b=ends[i];
      warningPanel(batch,[at(a,.12),at(b,.12),at(b,.72),at(a,.72)],
        (x,z)=>roadY+(walkY-roadY)*(edge(x)-z)/run);
    }
  }
  // Keep stripe ends on the tapered road and stop the bars before the rails.
  // Offset the paint in depth so it sits close to the asphalt at eye level.
  const stripe=white.clone();
  stripe.polygonOffset=true;
  stripe.polygonOffsetFactor=-1;
  stripe.polygonOffsetUnits=-1;
  for(const [c,w] of crossings){
    const left=c+w,right=c-w;
    paint(white,left+1.1,left+.77,x=>bike(x)+1.61,x=>railEdge(x)-.19,-.054);
    if(c===market[0])continue;
    const n=Math.round((railEdge(c)-edge(c)-.4)/1.28);
    const at=t=>x=>edge(x)+.2+t*(railEdge(x)-edge(x)-.4);
    const split=[left,...stops.filter(x=>x<left && x>right),right];
    for(let i=1;i<split.length;i++){
      const a=split[i-1],b=split[i];
      for(let j=0;j<n;j++)paint(stripe,a,b,at((j+.23)/n),at((j+.68)/n),roadY+.003);
    }
  }
  // Two through lanes, with a third lane at the main entrance. The solid
  // line along the parking pockets bends back toward the green track.
  for(let x=start-3;x>end+3;x-=9){
    if(x>-235 || clearance(x-1.45)<3.4)continue;
    // Ease the divider onto the straight lanes well before the island
    // tips, instead of following the sharp nose of the concrete cap.
    const divider=u=>railEdge(u)-3.52-2.35*Math.max(0,Math.min(1,(-u-231)/13,(u+307)/13));
    line(x,x-2.9,divider,0,.135,-.055);
    if(x<-391 && x>-448)line(x,x-2.9,divider,-3.18,.135,-.055);
  }
  for(const [a,b] of [[-246.3,-293.7],...pockets]){
    const inset=ferryFront(a);
    const marking=inset ? stripe : white;
    // Diagonal painted buffers taper into the curbside loading pockets.
    for(const [base,sign] of [[a,1],[b,-1]]){
      const tip=base+sign*taper;
      if(!inset)batch.strip(white,[[base,drop(base)],[tip,bike(tip)+1.45]],.13,-.054);
      for(let d=1;d<5;d+=1.45){
        const x=base+sign*d;
        const high=THREE.MathUtils.lerp(drop(base),inset ? bikeEdge(x)+.065 : bike(tip)+1.45,d/taper);
        batch.strip(marking,[[x,high],[x-sign*.65,bike(x-sign*.65)+1.48]],.12,inset ? roadY : -.055);
      }
    }
    if(!inset){
      const knots=stops.filter(x=>x<=a && x>=b);
      for(let j=1;j<knots.length;j++)line(knots[j-1],knots[j],drop,0,.13,-.057);
    }
    for(let x=a;x>=b;x-=6.6){
      batch.strip(marking,[[x,drop(x)],[x-.42,bike(inset ? x-.42 : x)+1.52]],.105,inset ? roadY : -.057);
    }
  }

  hotelFrontage(batch,ground,landward,{asphalt,concrete,white,stone,gutter});

  // The aerial from Steuart Tower shows a continuous sweep between
  // the palm walk and the island. Split at every change in either rim.
  const curb=x=>landward(x)+5.4;
  const plaza=x=>pathZ(plazaRoadEdge,x);
  const south=-325,northEnd=-523,streetY=.05-marketLanding.drop;
  const corner=1.55,west=marketLanding.left-1,east=marketLanding.right+1;
  const breaks=new Set([south,northEnd,west-corner,west,marketLanding.left,marketLanding.right,east,east+corner]);
  for(const [x] of [...inland,...plazaRoadEdge])if(x<south&&x>northEnd)breaks.add(x);
  // Match the perpendicular end cuts of the unchanged road strips.
  function tie(path,x){
    ground.strip(asphalt,path,10.8,streetY);
    const [a,b]=path.at(-1),[u,v]=path.at(-2);
    const k=5.4*Math.sign(u-a)/Math.hypot(u-a,v-b);
    const edge=t=>[a+(b-v)*k*t,b+(u-a)*k*t];
    ground.floor(asphalt,[edge(-1),edge(1),[x,curb(x)],[x,plaza(x)]],streetY);
  }
  tie(inland.filter(([x])=>x>south),south);
  // Skip the vertex just 0.7 m beyond the north cut. Its skew end
  // crosses back over the cut and would leave a folded road polygon.
  tie(inland.filter(([x])=>x<northEnd-5.4).reverse(),northEnd);

  const red=new THREE.Vector3(1,0,0);
  const shaded=mat=>shade.apply(mat.clone(),red);
  const pavement=shaded(paving),cap=shaded(stone),drain=shaded(gutter);
  pavement.color.set('#edf0f1');
  pavement.bumpMap=pavement.map;
  pavement.bumpScale=.0025;
  const landing=shaded(concrete),lane=shaded(marketRoad),crossing=shaded(crossingSurface);
  lane.color.multiplyScalar(.78);
  const height=x=>streetY+(.012-streetY)*Math.min(1,Math.max(0,x-east,west-x)/corner);
  // The sloping forecourt and the palm strip share their last edge.
  // Leave the basin apron and court paths on the inland side intact.
  const back=x=>Math.min(-141.4,curb(x)+13.25);
  // All paint through the palm walk lies in the wearing course.
  // Split at dash ends as well as survey knots. Keep a continuous
  // support polygon at street grade beneath each set of strips.
  const dashes=[];
  for(let x=-327;x>northEnd+3;x-=9){
    if(x>=west-1 && x-3<=east+1)continue;
    dashes.push(x);
    breaks.add(x);
    breaks.add(x-3);
  }
  for(const x of [west-1.12,west-.78,east+.78,east+1.12])breaks.add(x);
  const cuts=[...breaks].sort((a,b)=>b-a);
  for(let i=1;i<cuts.length;i++){
    const a=cuts[i-1],b=cuts[i],mid=(a+b)/2;
    const mouth=mid>west&&mid<east;
    const ramp=mid>marketLanding.left && mid<marketLanding.right;
    const start=x=>plaza(x)+(ramp?marketLanding.run:0);
    const end=x=>curb(x)-.38;
    ground.register(ring(a,b,start,curb),streetY);
    const band=(mat,lo,hi)=>batch.quad(mat,[a,streetY,lo(a)],[b,streetY,lo(b)],
      [b,streetY,hi(b)],[a,streetY,hi(a)]);
    const at=t=>x=>THREE.MathUtils.lerp(start(x),curb(x),t);
    if(ramp){
      let last=start;
      for(let j=0;j<6;j++){
        const from=at((j+.25)/6),to=at((j+.68)/6);
        band(crossing,last,from);
        band(white,from,to);
        last=to;
      }
      band(crossing,last,end);
    }else if((mid>west-1.12 && mid<west-.78)||(mid>east+.78 && mid<east+1.12)){
      const from=x=>plaza(x)+.25,to=x=>curb(x)-.45;
      band(lane,start,from);
      band(white,from,to);
      band(lane,to,end);
    }else{
      let from=start;
      const mark=(axis,d,h)=>{
        const lo=x=>axis(x)+d-h,hi=x=>axis(x)+d+h;
        band(lane,from,lo);
        band(white,lo,hi);
        from=hi;
      };
      if(dashes.some(x=>mid<x&&mid>x-3))mark(landward,.5,.065);
      if(mid<west-corner||mid>east+corner)mark(curb,-1.97,.0525);
      band(mouth?crossing:lane,from,end);
    }
    // Join the gutter pan to a rolled stone nose. The pan tapers to
    // a level strip at the ramp mouth. The upper walk stays at +12 mm.
    const section=x=>{
      const z=curb(x),y=height(x),rise=y-streetY;
      return [[x,streetY,z-.38],[x,streetY+.028*rise,z-.12],
        [x,streetY+.06*rise,z-.52*rise],[x,y-.24*rise,z-.36*rise],
        [x,y,z],[x,y,z+.26],[x,.012,z+run],[x,.012,back(x)]];
    };
    const l=section(a),r=section(b);
    for(let j=1;j<l.length;j++){
      const mat=j<3?drain:j<6?cap:j===6&&mouth?landing:pavement;
      if(mouth&&(j===3||j===4))continue;
      ground.quad(mat,l[j-1],r[j-1],r[j],l[j]);
    }
  }
  plazaOverhead(batch,tracks,solid);
  palmLawns(batch,ground,shaded,solid,curb,northEnd);
  // The station paving meets the same surveyed roadway as the cycle lane.
  return stops.filter(x=>x>=plazaLimits[0] && x<=plazaLimits[1]).map(x=>[x,railEdge(x)]);
}

// In the Steuart Tower aerial the inland row divides the lawn into
// scalloped panels. Fit each to its actual pair of palms. Estimated
// widths, flush stone border and shallow cutbacks, all off the crossing.
function palmLawns(batch,ground,shaded,solid,curb,northEnd){
  const turf=shaded(solid('#d6d2a5',.98));
  turf.map=new THREE.TextureLoader().load(new URL('./textures/bocce-lawn.webp',import.meta.url).href);
  turf.map.colorSpace=THREE.SRGBColorSpace;
  turf.map.wrapS=turf.map.wrapT=THREE.RepeatWrapping;
  turf.map.repeat.setScalar(.42);turf.map.anisotropy=8;
  turf.userData.groundTiling=true;
  const border=shaded(solid('#c8bda4'));
  const row=plazaPalms.filter(([x,z])=>z-curb(x)>8);
  for(let i=1;i<row.length;i++){
    const [x,z]=row[i-1],[u,v]=row[i];
    const length=Math.hypot(u-x,v-z);
    if(length>11 || u<northEnd)continue;
    const point=(s,d)=>[x+(s*(u-x)-d*(v-z))/length,z+(s*(v-z)+d*(u-x))/length];
    const outline=inset=>{
      const points=[];
      for(const side of [1,-1]){
        for(let j=0;j<=8;j++){
          const t=j*Math.PI/8,d=1.64+side*(1.43-inset)*Math.cos(t);
          const cut=.24+inset+1.22*Math.sin(t);
          points.push(point(side>0?cut:length-cut,d));
        }
      }
      return points;
    };
    const outer=outline(0),inner=outline(.14);
    for(let j=0;j<outer.length;j++){
      const k=(j+1)%outer.length;
      batch.floor(border,[outer[j],outer[k],inner[k],inner[j]],.016);
    }
    batch.floor(turf,inner,.016);
    // One level support per panel, including its flush stone edging.
    ground.register(outer,.016);
  }
}
