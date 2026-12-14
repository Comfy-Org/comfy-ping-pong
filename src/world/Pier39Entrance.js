// © OpenStreetMap contributors. Plaza paths 28518695, 364406250 and 128240123.
// Origin is artwork node 5455625122. Building outlines follow ways 466623895,
// 128240149 and 288396171. Heights, fixtures and finish dimensions are estimates.
import * as THREE from 'three';
import plan from './Pier39EntrancePlan.json';
import {offsetPath} from './MissionCrossing.js';
import {allowFootprint} from './WalkableFootprint.js';
import {StreetReflections} from './StreetReflections.js';
import {facadeLettering} from './FacadeLettering.js';
import {beam} from './WaterfrontFixtures.js';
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
const landingPath=[[-5.37,-34.25],[-5.37,-34.84],[-7.79,-33.43],[-8.50,-25.50]];
const deckRing=[...offsetPath(landingPath,.93),...offsetPath(landingPath,-.93).reverse()];
export const pier39PlazaWalks=[plaza,stairRing(-3.18,run+2.02),deckRing].map(ring=>ring.map(toAquarium));
export function allowTopiary(point,colliders){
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
  slab([[-30,-14],[48,-6],[49,-38],[19,-53],[14,-71],[-20,-71]],.047,wood);
  buildCrabTopiary(batch,w,solid,parent,environment);

  function shell(ring,height,mat){
    slab(ring,height,roof);
    for(let i=0;i<ring.length;i++){
      const f=wall(xy(ring[i]),xy(ring[(i+1)%ring.length]));
      f.panel(mat,0,f.length,.048,height);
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
  function balcony(f,a,b,y,depth){
    f.box(wood,a,b,y-.27,y,-.1,depth);
    f.box(edge,a,b,y+.93,y+1.01,depth-.08,depth+.025);
    f.box(edge,a,b,y+.11,y+.16,depth-.08,depth+.015);
    const n=Math.ceil((b-a)/.17);
    for(let i=0;i<=n;i++){
      const u=a+(b-a)*i/n,r=i%9===0?.037:.018;
      f.box(wood,u-r,u+r,y,y+.94,depth-.068,depth-.015);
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
      beam(batch,edge,st(x,rise+.077+h,run),st(x,rise+.077+h,run+2),.065);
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
      if(i===1 || (i===2 && sign===1))continue;
      f.box(wood,0,f.length,rise+.99,rise+1.06,-.040,.04);
      for(let u=.01;u<f.length;u+=.17)f.box(wood,u-.016,u+.016,rise+.077,rise+1,-.027,.027);
    }
  }
  // The centre lane is framed by the elevated wood bridge on OSM way 1232081304.
  const bridge=wall(xy([.34,-57.85]),xy([18.31,-56.36]));
  bridge.box(wood,0,bridge.length,3.58,3.83,-1.03,1.03);
  for(const d of [-1,1]){
    bridge.box(edge,0,bridge.length,4.75,4.87,d-.05,d+.05);
    for(let u=.05;u<bridge.length;u+=.18)bridge.box(wood,u,u+.042,3.83,4.77,d-.035,d+.035);
  }
  for(const u of [.35,bridge.length-.35])bridge.box(edge,u-.10,u+.10,.065,3.62,-.78,.75);
  for(const [a,b] of [[[19.4,-42.01],[17,-57]], [[-4.91,-44.83],[-5.56,-36.56]]]){
    const f=wall(xy(a),xy(b));
    balcony(f,0,f.length,3.50,1.02);
    for(let u=.25;u+1.8<f.length;u+=2.26)windows(f,u,u+2.04,.51,2.99,.07);
  }
  // The neighboring ground-floor frontage and enclosed escalator establish
  // the view down the centre lane. Its canopy follows mapped stair 1232081306.
  const e=wall(xy([11.70,-23.14]),xy([14.28,-22.99]));
  const enamel=solid('#327dab'),shade=solid('#1d526c');
  const crown=(u,t)=>e.point(u,2.70+t*3.64+1.02*Math.sqrt(Math.max(0,1-((u-1.30)/1.30)**2)),-t*10.90);
  for(let i=0;i<16;i++){
    const a=i*2.6/16,b=(i+1)*2.6/16;
    batch.quad(enamel,crown(a,0),crown(b,0),crown(b,1),crown(a,1));
  }
  for(const u of [.1,2.5])for(const t of [.08,.48,.93])
    beam(batch,frame,e.point(u,.07+t*3.64,-t*10.9),crown(u,t),.065);
  for(let i=0;i<35;i++)e.box(shade,.12,2.48,.065+i*.104,.17+i*.104,-(i+1)*.311,-i*.311);
  // A blue street-level enclosure conceals the foot of the escalator in the reference.
  const kiosk=wall(xy([9.94,-23.77]),xy([12.24,-23.60]));
  kiosk.box(enamel,0,2.29,.08,2.72,-2.07,.0);
  windows(kiosk,.095,2.19,.88,2.22,.03);
  kiosk.box(enamel,-.12,2.41,2.34,2.84,-2.20,.19);
  letters(kiosk,'PIER 39',1.14,2.60,.207,1.91,.38,'#f2e8cf');
  for(const x of [-.03,2.29])beam(batch,frame,kiosk.point(x,.08,.055),kiosk.point(x,2.33,.055),.06);
  const booth=wall(xy([-4.60,-25.44]),xy([-2.21,-25.28]));
  booth.box(wood,0,booth.length,.07,2.69,-2.1,0);
  windows(booth,.15,booth.length-.15,.94,2.22,.05);
  booth.box(navy,-.17,booth.length+.17,2.54,2.91,-2.24,.16);
  letters(booth,'TICKETS  •  INFORMATION',booth.length*.5,2.72,.18,2.95,.30,'#f2df9b');
  gable(booth,-.18,booth.length+.18,2.93,.72,2.24,roof);
}
