// © OpenStreetMap contributors. Plaza paths 28518695, 364406250 and 128240123.
// Origin is artwork node 5455625122. Building outlines follow ways 466623895,
// 128240149 and 288396171. Heights, fixtures and finish dimensions are estimates.
import * as THREE from 'three';
import plan from './Pier39EntrancePlan.json';
import {offsetPath} from './MissionCrossing.js';
import {allowFootprint} from './WalkableFootprint.js';
import {StreetReflections} from './StreetReflections.js';
import {facadeLettering} from './FacadeLettering.js';
import {beam,finishPierTimber,weatheredDecking} from './WaterfrontFixtures.js';
import {buildCrepeCafe,cafeBoardwalk,cafeEntry} from './Pier39CrepeCafe.js';
import {addMagicIsland,buildMagicShop,magicWalk} from './Pier39MagicShop.js';
import {addLolaFixtures,buildLola,lolaWalk} from './Pier39Lola.js';
import {buildApparelCorner} from './Pier39Apparel.js';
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

export function buildPier39Entrance(batch,ground,wall,solid,parent,point,roads){
  const xy=q=>point(toAquarium(q)),w=wall(xy([0,0]),xy([1,0]));
  const p=(x,y,d)=>w.point(x,y,d);
  const slab=(ring,y,mat)=>batch.floor(mat,ring.map(xy),y);
  const letters=(f,...args)=>facadeLettering(parent,f,...args);
  const pave=solid('#acb1b5'),wood=solid('#88705a'),edge=solid('#644d3e'),cream=solid('#e2ddcb');
  const roof=solid('#646d70'),frame=solid('#4f5653');
  const environment=new THREE.TextureLoader().load(new URL('./textures/pier-39-plaza-probe.webp',import.meta.url).href);
  environment.colorSpace=THREE.SRGBColorSpace;environment.mapping=THREE.EquirectangularReflectionMapping;
  const glass=StreetReflections.tintedGlass(environment,{color:'#40505b',reflectivity:.27,side:THREE.DoubleSide});
  const honey=solid('#d5b36c'),navy=solid('#254f77'),red=solid('#843f36'),gold=solid('#c39b51');
  const tiles=new THREE.TextureLoader().load(new URL('./textures/pier-31-setts.webp',import.meta.url).href);
  tiles.colorSpace=THREE.SRGBColorSpace;tiles.wrapS=tiles.wrapT=THREE.RepeatWrapping;
  tiles.repeat.set(.39,.39);tiles.anisotropy=8;pave.map=tiles;pave.userData.groundTiling=true;
  // Carry the visible curb and carriageway past the previous end of the
  // aquarium frontage. The tram rails and asphalt already meet it on the east.
  const curb=[[-33.0,4.16],[5.92,6.49],[48.67,9.23]];
  slab([...curb,[50.2,48.4],[-34,43.0]],-.102,roads);
  slab([[-33.0,-3.2],[49,2.4],...curb.toReversed()],.045,pave);
  ground.floor(pave,plaza.map(xy),.077);
  slab([[-28,1.25],[49,9.31],[50,-6],[-8,-31],[-29,-17]],.048,pave);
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
  shell(plan.buildingD,6.82,cedar,[5]);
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
  shell(plan.buildingB,6.74,cedar,[9]);shell(plan.buildingP,7.52,paint);
  slab([[-17,-69],[26,-69],[25,-87],[17,-112],[7,-135],[-17,-134],[-19,-102]],.052,weatheredBoards);
  const trishWall=wall(xy(plan.buildingB[9]),xy(plan.buildingB[10]));
  buildDonutWindow(batch,parent,trishWall,solid,glass);
  const pierRail=solid('#85735f'),pierBeam=solid('#715e51');
  finishPierTimber(w,pierRail,pierBeam);
  for(const [ring,indices] of [[plan.buildingB,[3,4,5,6,7,8,11]],[plan.buildingP,[10,11,12,13,14,15,16,17,18]]]){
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
  shell(plan.eagle,6.15,cream);
  shell(plan.east,6.85,honey);
  shell(plan.west,7.75,cream);
  const eagle=wall(xy(plan.eagle[2]),xy(plan.eagle[3]));
  gable(eagle,-.12,eagle.length+.14,6.16,1.68,14,roof);
  for(let u=.40;u<eagle.length-2;u+=2.32){
    windows(eagle,u,u+2.12,.48,2.87,.08);
    windows(eagle,u,u+2.12,3.99,5.68,.08);
  }
  balcony(eagle,-.10,eagle.length+.08,3.50,1.10);
  eagle.box(cream,1.48,eagle.length-1.48,2.88,3.43,.09,.30);
  letters(eagle,'Only in San Francisco',eagle.length*.50,3.17,.31,8.71,.42,'#71392e');
  letters(eagle,'EAGLE CAFE',eagle.length*.53,6.56,.17,5.32,.64,'#425154');
  const west=wall(xy([-11.01,-16]),xy([-10.04,-30.46]));
  for(let u=.31;u<west.length-2;u+=2.55){
    windows(west,u,u+2.35,.30,2.94,.07);
    windows(west,u,u+2.35,4.05,5.76,.07);
  }
  balcony(west,0,west.length,3.5,1.13);
  const fog=wall(xy([-20.56,-36.15]),xy([-9.61,-35.27]));
  windows(fog,.41,fog.length-.4,4.51,7.27,.06);
  gable(fog,2.4,8.65,7.76,1.67,7.3,roof);
  letters(fog,'FOG HARBOR',5.47,7.96,.19,4.34,.53,'#354756');
  // The red entrance faces diagonally out between the front wall and shop row.
  const cafe=wall(xy([12.71,-11.54]),xy([16.80,-7.60]));
  cafe.box(red,-.13,cafe.length+.13,.08,5.28,-.07,.16);
  windows(cafe,cafe.length/2-.81,cafe.length/2+.81,.08,2.54,.19,true);
  cafe.box(navy,-.14,cafe.length+.14,4.54,5.40,.17,.24);
  letters(cafe,'PIER 39',cafe.length/2,4.97,.25,5.14,.84,'#f5edd6');
  // The two gold guitars are mounted to either side of the glazed doors.
  for(const side of [-1,1]){
    const base=cafe.length/2+side*1.87;
    const gp=(u,y)=>cafe.point(base+u-side*.18*(y-.87),y,.22);
    const outline=[[-.08,.27],[-.33,.32],[-.43,.53],[-.36,.78],[-.22,.91],[-.30,1.13],[-.22,1.35],[-.08,1.42],[.08,1.42],[.23,1.37],[.28,1.18],[.20,.95],[.35,.82],[.43,.60],[.34,.38],[.15,.28]];
    for(let i=0;i<outline.length;i++)batch.triangle(gold,gp(0,.79),gp(...outline[i]),gp(...outline[(i+1)%outline.length]));
    beam(batch,gold,gp(0,1.21),gp(0,2.94),.093);
    beam(batch,gold,gp(0,2.86),gp(.033,3.20),.19);
  }
  letters(cafe,'ALL IS ONE',cafe.length/2,4.12,.185,4.60,.49,'#dfbd70');
  cafe.box(frame,cafe.length/2-1.20,cafe.length/2+1.20,2.65,3.32,.21,.77);
  letters(cafe,'Hard Rock',cafe.length/2,2.99,.79,1.98,.43,'#ecd287','Georgia, serif');
  const front=wall(xy([16.8,-7.6]),xy([39.39,-5.42]));
  for(let u=.42;u+2.4<front.length;u+=3.15){
    windows(front,u,u+2.82,.45,3.09,.07);
    windows(front,u+.1,u+2.72,4.18,6.37,.07);
  }
  const shop=wall(xy([15.54,-29.75]),xy([14.28,-13.15]));
  for(let u=.22;u+2.28<shop.length;u+=2.61)windows(shop,u,u+2.40,.34,2.96,.075);
  balcony(shop,.1,shop.length-.08,3.45,.85);
  // The lane side of Building Q has pale siding and blue trim over a dark
  // balcony. Its short hipped roof breaks the silhouette beside the escalator.
  const siding=solid('#d9ddd1'),lap=solid('#b9c2b8'),teal=solid('#427b85');
  shop.box(siding,0,shop.length,3.60,6.96,.05,.12);
  for(let y=3.73;y<6.91;y+=.19)shop.panel(lap,0,shop.length,y,y+.014,.129);
  const roofStart=.30,roofEnd=10.7;
  const roofPoint=(u,y,d)=>shop.point(u,y,d);
  const hip=[roofPoint(roofStart,6.98,.31),roofPoint(roofEnd,6.98,.31),
    roofPoint(roofEnd,6.98,-5.0),roofPoint(roofStart,6.98,-5.0)];
  const ridgeA=roofPoint(roofStart+2.2,8.47,-2.33),ridgeB=roofPoint(roofEnd-2.2,8.47,-2.33);
  batch.quad(roof,hip[0],hip[1],ridgeB,ridgeA);batch.triangle(roof,hip[1],hip[2],ridgeB);
  batch.quad(roof,hip[2],hip[3],ridgeA,ridgeB);batch.triangle(roof,hip[3],hip[0],ridgeA);
  shop.box(teal,0,shop.length,6.85,7.0,.09,.27);
  for(let u=.75;u<9;u+=2.65)windows(shop,u,u+2.04,4.38,5.95,.15);
  for(const u of [.41,5.72,10.51]){
    shop.box(cream,u-.06,u+.06,3.61,6.83,.12,.20);
  }
  shop.box(navy,.43,9.93,4.29,4.49,.22,1.19);
  for(const u of [.62,5.10,9.78]){
    beam(batch,frame,shop.point(u,4.96,.21),shop.point(u,4.45,1.16),.032);
  }
  letters(shop,'ROCK SHOP',shop.length*.70,3.17,.13,4.55,.38,'#54412b');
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
    beam(batch,edge,st(x,.077,run+1.9),st(x,rise+3.1,run+1.9),.14);
  }
  stairs.box(navy,-1.55,1.55,rise+2.25,rise+2.9,-run-.36,-run-.18);
  letters(stairs,'FOG HARBOR',0,rise+2.57,-run-.15,2.86,.41,'#ede7cd');
  gable({point:(u,y,d)=>stairs.point(u,y,d-run-.18)},-1.68,1.68,rise+2.92,.86,2.28,roof);
  ground.floor(wood,deckRing.map(xy),.077+rise);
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
  const westShops=wall(xy([-5.56,-36.56]),xy([-4.91,-44.83]));
  westShops.box(bridgeTimber,0,westShops.length,3.32,3.61,-.05,1.04);
  for(let u=.25;u+1.8<westShops.length;u+=2.26)windows(westShops,u,u+2.04,.51,2.99,.07);
  const chowders=wall(xy([-2.25,-44.62]),xy([-.97,-60.83]));
  chowders.box(bridgeTimber,0,chowders.length,3.47,3.835,-.05,1.12);
  for(let u=.33;u+2.24<chowders.length;u+=2.66){
    windows(chowders,u,u+2.24,.40,2.78,.13);
    windows(chowders,u+.11,u+2.14,4.21,5.91,.16);
  }
  chowders.box(cream,7.02,13.71,2.78,3.30,.15,.39);
  letters(chowders,'CHOWDERS',10.37,3.03,.403,5.94,.46,'#453733');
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
}
