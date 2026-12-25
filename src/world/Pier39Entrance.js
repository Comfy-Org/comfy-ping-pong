// © OpenStreetMap contributors. Plaza paths 28518695, 364406250 and 128240123.
// Origin is artwork node 5455625122. Building outlines follow ways 466623895,
// 128240149 and 288396171. Heights, fixtures and finish dimensions are estimates.
import * as THREE from 'three';
import {buildWestEntrance,buildStairFront,pier39Courses} from './Pier39WestEntrance.js';
import {buildWestGallery} from './Pier39WestGallery.js';
import {buildPlazaCorner} from './Pier39PlazaCorner.js';
import plan from './Pier39EntrancePlan.json';
import {promenadePaving} from './PromenadePaving.js';
import {offsetPath} from './MissionCrossing.js';
import {allowFootprint} from './WalkableFootprint.js';
import {StreetReflections} from './StreetReflections.js';
import {facadeLettering} from './FacadeLettering.js';
import {beam,finishPierTimber,weatheredDecking} from './WaterfrontFixtures.js';
import {buildCrepeCafe,cafeBoardwalk,cafeEntry} from './Pier39CrepeCafe.js';
import {addMagicIsland,buildMagicShop,magicWalk} from './Pier39MagicShop.js';
import {addLolaFixtures,buildLola,lolaWalk} from './Pier39Lola.js';
import {buildApparelCorner} from './Pier39Apparel.js';
import {buildBendShops} from './Pier39BendShops.js';
import {buildDonutWindow} from './Pier39Donuts.js';
import {buildPier39UpperWalk} from './Pier39UpperWalk.js';
import {buildPierMarket,marketWalk,crabHouseApproach,crabHouseDining,swissGalleryWalk,addMarketFurniture} from './Pier39Market.js';
import {curbLantern} from './PierBulkhead.js';
import {bakeryBalcony,bakeryFloor,bakeryObstacles,buildPier39Bakery} from './Pier39Bakery.js';
import {benchRadius,buildCrabTopiary,crabBedRing} from './CrabTopiary.js';

const bearing=Math.atan2(23.05,12.27),c=Math.cos(bearing),s=Math.sin(bearing);
const toAquarium=([x,d])=>[-14.37+c*x+s*d,56.94-s*x+c*d];
const plaza=[[-23,2.05],[5.85,6.25],[46.85,8.82],[49.8,6.99],[46,-3.8],[39.39,-5.27],
  [16.85,-7.43],[12.89,-11.54],[14.45,-13.24],[15.06,-21.30],
  [8.9,-22.3],[6.9,-25.7],[1.4,-25.7],[1.4,-22.4],[-6.2,-22.4],
  [-8.9,-18.8],[-9.52,-11.16],[-23,-12.35]];
// Way 128240117 reaches the first level at the Fog Harbor stairhead.
const foot=[-6.12,-24.42],run=Math.hypot(.74,8.57),rise=3.54,risers=21;
const stairXY=(across,up)=>[foot[0]+(8.57*across+.74*up)/run,foot[1]+(.74*across-8.57*up)/run];
const stairRing=(start,end)=>[stairXY(-1.39,start),stairXY(1.39,start),stairXY(1.39,end),stairXY(-1.39,end)];
// The uncovered stair (OSM 1232081305) runs alongside the covered escalator.
const eastFoot=[14.07,-23.01],eastRun=Math.hypot(.87,11.09),eastSteps=23;
const eastXY=(across,up)=>[eastFoot[0]+(11.09*across+.87*up)/eastRun,
  eastFoot[1]+(.87*across-11.09*up)/eastRun];
const eastRing=(start,end)=>[eastXY(-.82,start),eastXY(.82,start),eastXY(.82,end),eastXY(-.82,end)];
const eastApproach=[[5.65,-21.29],[14.82,-20.88],[15.00,-23.33],[13.18,-23.57],[12.91,-22.36],[5.72,-22.61]];
const landingPath=[[-5.04,-35.03],[-7.79,-33.43],[-8.50,-25.50]];
const deckRing=[...offsetPath(landingPath,.93),...offsetPath(landingPath,-.93).reverse()];
// Ground-level way 28518695 continues under the bridge to the cross path
// 1232081313. The wider apron joins the covered bakery seating from the lane.
const boardwalk=[[2.64,-21.79],[8.35,-21.79],[9.47,-34.96],[14.96,-38.07],
  [18.67,-40.77],[18.94,-42.91],[19.69,-53.87],[16.20,-55.64],
  [16.68,-60.41],[19.83,-60.28],[19.97,-62.80],[3.72,-64.28],
  [3.34,-54.84],[-.16,-54.93],[-.63,-43.86],[-2.92,-43.94],[-2.96,-34.88],[.63,-28.15]];
// Continuation of ways 28518695 and 128240121 around Building B. The inner
// edge follows the shopfronts with clearance for the projecting counter sill.
const bend=[[4.4,-62.75],[16.5,-61.64],[19.1,-68],[17.7,-74.7],
  [16.5,-78.8],[17.5,-83.8],[16.2,-86.5],[10.2,-96.85],[6.0,-100.45],
  [2.85,-98.2],[2.70,-95.1],[4.12,-94.01],[7.28,-88.12],[7.31,-87.53],
  [2.60,-85.0],[5.93,-78.58],[3.93,-72.55],[1.20,-69.3],[1.28,-65.18],[4.4,-65.05]];
export const pier39PlazaWalks=[plaza,stairRing(-3.18,run+2.02),deckRing,boardwalk,bend,cafeBoardwalk,cafeEntry,magicWalk,lolaWalk,marketWalk,swissGalleryWalk,bakeryFloor,eastApproach,eastRing(-1.70,eastRun+2.0)].map(ring=>ring.map(toAquarium));
const plazaLamp=[7.7,-11.9];
export function allowTopiary(point,colliders){
  addMarketFurniture(q=>point(toAquarium(q)),colliders);
  addLolaFixtures(q=>point(toAquarium(q)),colliders);
  addMagicIsland(q=>point(toAquarium(q)),colliders);
  bakeryObstacles(q=>point(toAquarium(q)),colliders);
  const [x,z]=point(toAquarium(plazaLamp));
  colliders.push({name:'Pier 39 plaza lantern',minX:x-.19,maxX:x+.19,minZ:z-.19,maxZ:z+.19});
  // The octagonal seating projects farther than the flower box on every face.
  const ring=crabBedRing(benchRadius).map(q=>point(toAquarium(q)));
  allowFootprint(ring,(minX,maxX,minZ,maxZ)=>colliders.push({name:'Crab Topiary bench',minX,maxX,minZ,maxZ}),0,.20);
}

export function buildPier39Entrance(batch,ground,wall,solid,parent,point,roads,streetEdge){
  const xy=q=>point(toAquarium(q)),w=wall(xy([0,0]),xy([1,0]));
  const p=(x,y,d)=>w.point(x,y,d);
  const slab=(ring,y,mat)=>batch.floor(mat,ring.map(xy),y);
  const letters=(f,...args)=>facadeLettering(parent,f,...args);
  const pave=solid('#acb1b5'),wood=solid('#88705a'),edge=solid('#644d3e'),cream=solid('#e2ddcb');
  const roof=solid('#646d70'),frame=solid('#4f5653');
  const environment=new THREE.TextureLoader().load(new URL('./textures/pier-39-plaza-probe.webp',import.meta.url).href);
  environment.colorSpace=THREE.SRGBColorSpace;environment.mapping=THREE.EquirectangularReflectionMapping;
  const glass=StreetReflections.tintedGlass(environment,{color:'#40505b',reflectivity:.27,side:THREE.DoubleSide});
  const navy=solid('#254f77'),teal=solid('#427b85'),gold=solid('#c39b51');
  const tiles=new THREE.TextureLoader().load(new URL('./textures/pier-31-setts.webp',import.meta.url).href);
  tiles.colorSpace=THREE.SRGBColorSpace;tiles.wrapS=tiles.wrapT=THREE.RepeatWrapping;
  tiles.repeat.set(.39,.39);tiles.anisotropy=8;pave.map=tiles;pave.userData.groundTiling=true;
  // Match the aquarium sidewalk's 3.1 m offset from the mapped path.
  // Carry the kerb face and gutter down to the asphalt without changing
  // the walk polygon or the track bed farther out in the road.
  const curb=[[-33,4.72],[5.92,7.05],[48.67,9.79]];
  slab([...curb,[50.2,48.4],[-34,43.0]],-.102,roads);
  // Scored concrete meets the plaza setts along the existing sidewalk.
  // Align the joints with the long tangent through the plaza entrance.
  const finish=promenadePaving(pave,wall(xy(curb[1]),xy(curb[2])));
  ground.floor(finish.walk,[[-33.0,-3.2],[49,2.4],...curb.toReversed()].map(xy),.055);
  // A single section through the mapped bend keeps the gutter, curb
  // nose and lane stripe aligned. Depths and paint intervals are estimates.
  const gutter=solid('#847d75'),joint=solid('#605b55');
  const section=[[-.29,.055],[-.27,.058,finish.cap],[-.026,.058,finish.cap],
    [.01,.027,finish.cap],[.026,-.056,finish.face],[.062,-.077,joint],[.46,-.085,gutter],[.48,-.097,joint]];
  // Keep the existing plaza slab. Continue its curb and lane through the
  // aquarium bend in the same frame, ending at the marina path.
  // Ease the hard kink toward the marina seen from the aquarium deck.
  // Keep the surveyed tangents. The 6 m run on either side of the
  // corner is estimated from the aerial, outside the existing walk.
  const approach=curb.map(toAquarium),corner=streetEdge[1];
  const along=q=>{
    const dx=q[0]-corner[0],dz=q[1]-corner[1],t=6/Math.hypot(dx,dz);
    return [corner[0]+dx*t,corner[1]+dz*t];
  };
  const entry=along(approach.at(-1)),exit=along(streetEdge[0]);
  const bendPoints=Array.from({length:9},(_,i)=>{
    const t=i/8;
    return entry.map((v,k)=>(1-t)**2*v+2*t*(1-t)*corner[k]+t*t*exit[k]);
  });
  const frontage=[...approach,...bendPoints,streetEdge[0]];
  batch.floor(finish.walk,[corner,...bendPoints].map(point),.052);
  const courses=section.map(([offset,y])=>offsetPath(frontage,offset).map(q=>{
    const [x,z]=point(q);
    return [x,y,z];
  }));
  for(let i=1;i<courses.length;i++){
    const a=courses[i-1],b=courses[i];
    for(let j=1;j<frontage.length;j++)(i<=3?ground:batch).quad(section[i][2],a[j-1],b[j-1],b[j],a[j]);
  }
  // Use the same bend on both edges of the lane paint. Carry the dash
  // distance across the short chords instead of restarting at each joint.
  const lane=offsetPath(frontage,5.9),edges=[5.8425,5.9575].map(d=>offsetPath(frontage,d));
  let distance=0;
  for(let i=1;i<lane.length;i++){
    const [x,z]=lane[i-1],len=Math.hypot(lane[i][0]-x,lane[i][1]-z);
    const at=(edge,d)=>{
      const a=edge[i-1],b=edge[i],t=(d-distance)/len;
      const [u,v]=point([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]);
      return [u,-.077,v];
    };
    for(let dash=1+9*Math.floor((distance-1)/9);dash<distance+len;dash+=9){
      const a=Math.max(distance,dash),b=Math.min(distance+len,dash+3);
      if(b>a)batch.quad(cream,at(edges[0],a),at(edges[0],b),at(edges[1],b),at(edges[1],a));
    }
    distance+=len;
  }
  ground.floor(pave,plaza.map(xy),.077);
  // Meet the back of the existing west curb and lap under the marina
  // decking. This is a visual infill behind the edge of the walk polygon.
  slab([[-33,1.25],[49,9.31],[50,-6],[-8,-31],[-29,-17],[-33,-9]],.048,pave);
  const decking=solid('#ebe7e1');
  const boards=new THREE.TextureLoader().load(new URL('./textures/pier-39-deck-boards.webp',import.meta.url).href);
  boards.colorSpace=THREE.SRGBColorSpace;boards.wrapS=boards.wrapT=THREE.RepeatWrapping;
  boards.repeat.set(1/4.6,1/2.0);boards.rotation=Math.atan2(-w.tz,w.tx);boards.anisotropy=8;
  decking.map=boards;decking.userData.groundTiling=true;
  slab([[-30,-14],[48,-6],[49,-38],[27,-69],[14,-90],[-20,-90]],.047,decking);
  ground.floor(decking,boardwalk.map(xy),.084);
  const weatheredBoards=weatheredDecking(decking,xy([11.2,-65.0]),xy([12.4,-84.0]));
  ground.floor(weatheredBoards,bend.map(xy),.086);
  const courtBoards=weatheredDecking(decking,xy([4.12,-94.01]),xy([-17,-128]),true);
  ground.floor(courtBoards,cafeBoardwalk.map(xy),.087);
  buildPierMarket(batch,parent,wall,xy,solid,glass,courtBoards,ground);
  buildPier39Bakery(batch,parent,wall,xy,solid,glass,ground,pave);
  buildCrabTopiary(batch,w,solid,parent,environment);
  curbLantern(batch,xy(plazaLamp),solid('#3b4743'),solid('#e3d0a4',.48),.84);

  function shell(ring,height,mat,openFaces=[]){
    slab(ring,height,roof);
    for(let i=0;i<ring.length;i++){
      const f=wall(xy(ring[i]),xy(ring[(i+1)%ring.length]));
      if(!openFaces.includes(i))f.panel(mat,0,f.length,.048,height);
      f.box(cream,0,f.length,height-.15,height+.025,-.05,.065);
    }
  }
  // Framed display windows with their own sill, transom and door hardware.
  function windows(f,a,b,lo,hi,depth,door=false){
    f.box(frame,a,b,lo,hi,depth-.04,depth+.03);
    f.panel(glass,a+.08,b-.08,lo+.10,hi-.11,depth+.045);
    const panes=Math.max(1,Math.round((b-a)/1.07));
    for(let i=1;i<panes;i++){
      const u=a+(b-a)*i/panes;
      f.box(frame,u-.025,u+.025,lo+.09,hi-.08,depth+.046,depth+.083);
    }
    f.box(cream,a-.05,b+.05,hi-.06,hi+.04,depth+.043,depth+.12);
    f.box(frame,a+.05,b-.05,hi-.57,hi-.52,depth+.044,depth+.09);
    if(door)f.box(gold,(a+b)/2+.12,(a+b)/2+.15,lo+.79,lo+1.08,depth+.05,depth+.14);
  }
  function balcony(f,a,b,y,depth,timber=wood,rail=edge){
    f.box(timber,a,b,y-.27,y,-.1,depth);
    f.box(rail,a,b,y+.93,y+1.01,depth-.08,depth+.025);
    f.box(rail,a,b,y+.11,y+.16,depth-.08,depth+.015);
    const n=Math.ceil((b-a)/.17);
    for(let i=0;i<=n;i++){
      const u=a+(b-a)*i/n,r=i%9===0?.037:.018;
      f.box(timber,u-r,u+r,y,y+.94,depth-.068,depth-.015);
    }
  }
  function gable(f,a,b,base,rise,depth,mat){
    const mid=(a+b)/2;
    batch.triangle(cream,f.point(a,base,0),f.point(b,base,0),f.point(mid,base+rise,0));
    for(const [x,y] of [[a,mid],[b,mid]]){
      batch.quad(mat,f.point(x,base+.025,.15),f.point(y,base+rise+.025,.15),
        f.point(y,base+rise+.025,-depth),f.point(x,base+.025,-depth));
      beam(batch,cream,f.point(x,base,.15),f.point(y,base+rise,.15),.12);
    }
  }
  // The centre lane bends beyond the bakery. Buildings B and P frame the
  // view under the bridge (OSM 128240115 and 128240146).
  const cedar=solid('#8a7161'),paint=solid('#bca789');
  // The back of D faces the upper walk at Building C. Retain the closed
  // service wall. Recess the siding between timber frames, with all the
  // relief inside the footprint. Bay spacing and belt heights estimated.
  const service=pier39Courses(solid,w,false);
  service.color.copy(cedar.color);
  service.emissive.set('#533f34');
  shell(plan.buildingD,6.82,service,[0,1,2,5]);
  for(const i of [0,1,2]){
    const f=wall(xy(plan.buildingD[i]),xy(plan.buildingD[i+1]));
    const bays=Math.max(1,Math.round(f.length/3.72));
    f.panel(service,0,f.length,.048,6.82,-.075);
    for(let j=0;j<=bays;j++){
      const x=f.length*j/bays;
      f.box(wood,Math.max(0,x-.082),Math.min(f.length,x+.082),.05,6.69,-.10,0);
    }
    for(const h of [3.85,6.42])f.box(cedar,0,f.length,h,h+.16,-.092,-.006);
  }
  shell(plan.buildingE,6.91,paint,[0,1,3,6,7,8,9,10,11,12]);
  // Layer-one Building E bridges the west-side footway at Gate I.
  for(let i=6;i<=12;i++){
    const side=wall(xy(plan.buildingE[i]),xy(plan.buildingE[i+1]));
    side.panel(paint,0,side.length,3.53,6.91);
    if(i===6)side.panel(paint,0,.52,.048,3.53);
    if(i===12)side.panel(paint,6.18,side.length,.048,3.53);
  }
  const dFront=wall(xy(plan.buildingD[4]),xy(plan.buildingD[5]));
  for(let u=.21;u+2.0<dFront.length;u+=2.28){
    windows(dFront,u,u+2.02,.42,2.64,.06);
    windows(dFront,u+.13,u+1.90,4.16,5.85,.06);
  }
  // Building E faces the lower lane beneath the timber upper-level walk.
  for(const i of [0,1,2,3,4]){
    const f=wall(xy(plan.buildingE[i+1]),xy(plan.buildingE[i]));
    if(i<2 || i===3){
      f.panel(paint,0,f.length,3.04,6.91);
    }
    const bays=Math.max(1,Math.round(f.length/2.4)),bay=f.length/bays;
    for(let j=0;j<bays;j++){
      if(i===2 || i===4)windows(f,j*bay+.12,(j+1)*bay-.12,.23,2.56,.065);
      windows(f,j*bay+.20,(j+1)*bay-.20,4.16,6.19,.07);
    }
  }
  buildApparelCorner(batch,parent,wall,xy,solid,glass);
  buildLola(batch,parent,ground,wall,xy,solid,glass,courtBoards);
  buildMagicShop(batch,parent,ground,wall,xy,solid,glass,courtBoards);
  buildCrepeCafe(batch,parent,wall,xy,solid,glass,ground,courtBoards);
  shell(plan.buildingP,7.52,paint);
  slab([[-17,-69],[26,-69],[25,-87],[17,-112],[7,-135],[-17,-134],[-19,-102]],.052,weatheredBoards);
  const trishWall=buildBendShops(batch,wall,xy,solid,plan.buildingB,plan.east,glass,cream);
  buildDonutWindow(batch,parent,trishWall,solid,glass);
  const pierRail=solid('#85735f'),pierBeam=solid('#715e51');
  finishPierTimber(w,pierRail,pierBeam);
  for(const [ring,indices] of [[plan.buildingB,[3,4,5,6,7,11]],[plan.buildingP,[10,11,12,13,14,15,16,17,18]]]){
    for(const i of indices){
      const a=xy(ring[i]),b=xy(ring[(i+1)%ring.length]);
      const f=wall(a,b);
      if(f.length<1.65)continue;
      if(ring===plan.buildingP){
        balcony(f,0,f.length,3.49,.87,pierRail,pierBeam);
        for(let u=.68;u<f.length-.10;u+=2.48){
          beam(batch,pierBeam,f.point(u,2.58,.09),f.point(u,3.26,.82),.115);
        }
      }else balcony(f,0,f.length,3.49,.52);
      const bays=Math.max(1,Math.round(f.length/2.74)),bay=f.length/bays;
      for(let j=0;j<bays;j++){
        windows(f,j*bay+.13,(j+1)*bay-.13,.43,2.86,.065);
        windows(f,j*bay+.25,(j+1)*bay-.25,4.28,6.26,.065);
      }
    }
  }
  // The recessed bay immediately beyond the donut marquee has the red Golden Gate
  // storefront visible in the same exterior photograph. Its red surround runs across the display bay.
  const end=trishWall.length,portal=end+2.27;
  const oxide=solid('#b84036'),display=solid('#393731');
  oxide.emissive.set('#692926');
  // The footprint steps back here. Set the display inside that recess and
  // span its mouth with the sign, as seen past the last serving window.
  trishWall.box(display,end+.04,portal,.09,2.84,-1.65,-1.55);
  for(let u=end+.12;u<portal-.16;u+=.48){
    trishWall.panel(glass,u,u+.43,.35,2.44,-1.54);
  }
  for(const [a,b] of [[end+.02,end+.16],[portal-.21,portal]]){
    trishWall.box(display,a,b,.09,3.01,-1.55,-.12);
    trishWall.box(oxide,a,b,.09,3.01,-.12,.08);
  }
  trishWall.box(oxide,end+.02,portal,2.52,3.08,-1.55,.08);
  letters(trishWall,'GOLDEN GATE',end+1.14,2.83,.10,2.08,.48,'#ffefd6','Georgia, serif',{archRise:.11});
  buildWestEntrance(wall,xy,solid,plan.eagle,glass);
  buildPlazaCorner(batch,wall,xy,solid,plan.east,environment,shell);
  buildWestGallery(plan.west,shell,wall,xy,solid,glass,decking,cream);
  const stairs=wall(xy(foot),xy(stairXY(1,0))),st=(x,y,up)=>stairs.point(x,y,-up);
  ground.floor(pave,stairRing(-3.18,.12).map(xy),.077);
  for(let i=0;i<risers;i++){
    const start=i*run/risers,end=(i+1)*run/risers,lo=.077+rise*i/risers,hi=.077+rise*(i+1)/risers;
    ground.floor(wood,stairRing(start,end).map(xy),hi);
    batch.quad(edge,st(-1.39,lo,start),st(1.39,lo,start),st(1.39,hi,start),st(-1.39,hi,start));
    beam(batch,cream,st(-1.38,hi,start),st(1.38,hi,start),.022);
    for(const x of [-1.39,1.39]){
      batch.quad(wood,st(x,lo-.21,start),st(x,hi-.21,end),st(x,hi,end),st(x,hi,start));
    }
  }
  ground.floor(wood,stairRing(run-.015,run+2.02).map(xy),.077+rise);
  stairs.box(edge,-1.39,1.39,rise-.14,rise+.07,-run-2.02,-run);
  for(const x of [-1.38,1.38]){
    for(const h of [.47,1.01]){
      beam(batch,edge,st(x,.077+h,0),st(x,rise+.077+h,run),.065);
      beam(batch,edge,st(x,rise+.077+h,run),st(x,rise+.077+h,run+.20),.065);
    }
    for(let i=0;i<=7;i++){
      const step=i*run/7,h=.077+rise*i/7;
      beam(batch,edge,st(x,h,step),st(x,h+1.02,step),.065);
    }
  }
  buildStairFront(batch,wall,xy,plan.west,solid,glass,stairs,run);
  ground.floor(wood,deckRing.map(xy),.077+rise);
  // Close the exposed end of the upper gallery at the existing walk limit.
  const endGuard=wall(xy(offsetPath(landingPath,-.93).at(-1)),xy(offsetPath(landingPath,.93).at(-1)));
  endGuard.box(edge,0,endGuard.length,rise+.99,rise+1.06,-.04,.04);
  for(let u=.06;u<endGuard.length;u+=.16)endGuard.box(wood,u-.022,u+.022,rise+.077,rise+1,-.025,.025);
  for(const sign of [-1,1]){
    const edgePath=offsetPath(landingPath,.93*sign);
    for(let i=1;i<edgePath.length;i++){
      const f=wall(xy(edgePath[i-1]),xy(edgePath[i]));
      f.box(edge,0,f.length,rise-.16,rise+.06,-.04,.04);
      // Leave the stairhead open where the walking surfaces meet.
      if(i===1 && sign===1)continue;
      f.box(wood,0,f.length,rise+.99,rise+1.06,-.040,.04);
      for(let u=.01;u<f.length;u+=.17)f.box(wood,u-.016,u+.016,rise+.077,rise+1,-.027,.027);
    }
  }
  ground.floor(pave,eastApproach.map(xy),.078);
  ground.floor(pave,eastRing(-1.70,.04).map(xy),.080);
  const eastStair=wall(xy(eastFoot),xy(eastXY(1,0)));
  const stairPoint=(x,y,up)=>eastStair.point(x,y,-up);
  const eastGrade=up=>.08+3.76*Math.min(1,Math.max(0,up/eastRun));
  for(let i=0;i<eastSteps;i++){
    const a=i*eastRun/eastSteps,b=(i+1)*eastRun/eastSteps,h=eastGrade(b);
    ground.floor(decking,eastRing(a,b).map(xy),h);
    batch.quad(edge,stairPoint(-.82,eastGrade(a),a),stairPoint(.82,eastGrade(a),a),
      stairPoint(.82,h,a),stairPoint(-.82,h,a));
    beam(batch,cream,stairPoint(-.80,h,a),stairPoint(.80,h,a),.022);
  }
  ground.floor(decking,eastRing(eastRun-.015,eastRun+2).map(xy),3.84);
  for(const x of [-.82,.82]){
    const railEnd=x>0?eastRun+.08:eastRun+1.96;
    for(const h of [.53,1.01]){
      beam(batch,frame,stairPoint(x,.08+h,0),stairPoint(x,3.84+h,eastRun),.053);
      beam(batch,frame,stairPoint(x,3.84+h,eastRun),stairPoint(x,3.84+h,railEnd),.053);
    }
    for(let i=0;i<=8;i++){
      const u=i*eastRun/8,h=eastGrade(u);
      beam(batch,frame,stairPoint(x,h,u),stairPoint(x,h+1.02,u),.054);
    }
    beam(batch,wood,stairPoint(x,-.005,0),stairPoint(x,3.72,eastRun),.17);
  }
  const bridgeTimber=solid('#ada18d');
  finishPierTimber(w,bridgeTimber);
  buildPier39UpperWalk(batch,ground,wall,xy,decking,bridgeTimber,frame,{
    balcony:bakeryBalcony, crabHouseApproach, crabHouseDining,
    rings:[deckRing,stairRing(run-1.1,run+2.02),eastRing(eastRun-1.1,eastRun+2)],
    enter:[stairRing(run+.36,run+1.80),eastRing(eastRun+.27,eastRun+1.76)],
    leave:[stairRing(run-1.18,run+.04),eastRing(eastRun-1.18,eastRun+.04)]
  });
  // The neighboring ground-floor frontage and enclosed escalator establish
  // the view down the centre lane. Its canopy follows mapped stair 1232081306.
  const e=wall(xy([10.82,-23.37]),xy([13.42,-23.17]));
  const enamel=solid('#327dab'),shade=solid('#1d526c');
  const crown=(u,t)=>e.point(u,2.70+t*3.64+1.02*Math.sqrt(Math.max(0,1-((u-1.30)/1.30)**2)),-t*10.90);
  for(let i=0;i<16;i++){
    const a=i*2.6/16,b=(i+1)*2.6/16;
    batch.quad(enamel,crown(a,0),crown(b,0),crown(b,1),crown(a,1));
    batch.quad(enamel,e.point(a,2.46,.012),e.point(b,2.46,.012),crown(b,0),crown(a,0));
  }
  e.box(shade,-.04,2.64,2.36,2.62,-.10,.08);
  letters(e,'ENTRANCE',1.30,2.97,.029,2.15,.42,'#fbf6e1','Arial, sans-serif');
  letters(e,'AQUARIUM OF THE BAY',1.30,2.50,.085,2.51,.17,'#f3ebcd','Arial, sans-serif');
  for(const u of [.1,2.5])for(const t of [.08,.48,.93])
    beam(batch,frame,e.point(u,.07+t*3.64,-t*10.9),crown(u,t),.065);
  for(let i=0;i<35;i++)e.box(shade,.30,2.30,.065+i*.104,.17+i*.104,-(i+1)*.311,-i*.311);
  // A blue street-level enclosure conceals the foot of the escalator in the reference.
  const kiosk=wall(xy([9.94,-23.77]),xy([12.24,-23.60]));
  kiosk.box(enamel,0,2.29,.08,2.72,-2.07,.0);
  windows(kiosk,.095,2.19,.88,2.22,.03);
  kiosk.box(enamel,-.12,2.41,2.34,2.84,-2.20,.19);
  letters(kiosk,'AQUARIUM',1.14,2.66,.207,2.10,.26,'#f2f3e6');
  letters(kiosk,'OF THE BAY',1.14,2.44,.207,1.84,.20,'#f2f3e6');
  kiosk.box(cream,-.09,2.38,.85,.94,-.03,.21);
  for(let i=0;i<3;i++){
    const u=.15+i*.71;
    kiosk.box(shade,u,u+.59,1.01,1.76,.079,.10);
    kiosk.panel(i===1?teal:navy,u+.045,u+.55,1.08,1.68,.109);
    kiosk.panel(cream,u+.09,u+.50,1.16,1.20,.113);
  }
  for(const x of [-.03,2.29])beam(batch,frame,kiosk.point(x,.08,.055),kiosk.point(x,2.33,.055),.06);
  const booth=wall(xy([-4.60,-25.44]),xy([-2.21,-25.28]));
  booth.box(wood,0,booth.length,.07,2.69,-2.1,0);
  windows(booth,.15,booth.length-.15,.94,2.22,.05);
  booth.box(navy,-.17,booth.length+.17,2.54,2.91,-2.24,.16);
  letters(booth,'TICKETS  •  INFORMATION',booth.length*.5,2.72,.18,2.95,.30,'#f2df9b');
  gable(booth,-.18,booth.length+.18,2.93,.72,2.24,roof);
  return {glass};
}
