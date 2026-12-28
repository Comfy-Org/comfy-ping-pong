// Pier 39 level-one plan F-1, OSM building 128240107 and boardwalk 128240121.
// The canopy, patio and window dimensions are estimated from Pier Market's
// street and balcony photographs. u runs north along the long restaurant face.
import {pier39Courses} from './Pier39WestEntrance.js';
import {buildMarketPlanters} from './Pier39Planters.js';
import {diningAccess} from './CrabHouseDining.js';
import {buildSwissLouisPatio,swissPatioBounds,swissPatioTables} from './SwissLouisPatio.js';
import {addStageObstacles,buildBayEndStage,stageDeckMaterial} from './Pier39BayEndStage.js';
import {addBayViewObstacles,bayViewEdge,buildBayView} from './Pier39BayView.js';
import {buildCarouselCourt,addCarouselObstacles} from './Pier39Carousel.js';
import {buildEnlightenment} from './Pier39Enlightenment.js';
import {buildSockMarket} from './Pier39SockMarket.js';
import {buildKeychainFrontage} from './Pier39Keychain.js';
import plan from './Pier39EntrancePlan.json';
import {facadeLettering} from './FacadeLettering.js';
import {beam,finishPierTimber,pierGallerySpan,turned} from './WaterfrontFixtures.js';
import {allowFootprint} from './WalkableFootprint.js';

const outline=plan.buildingF, origin=outline[4];
const dx=outline[7][0]-outline[6][0], dz=outline[7][1]-outline[6][1];
const length=Math.hypot(dx,dz), tx=dx/length, tz=dz/length;
const local=(u,d)=>[origin[0]+tx*u-tz*d,origin[1]+tz*u+tx*d];
const ring=coords=>coords.map(([u,d])=>local(u,d));
export const crabHouseDining=diningAccess(local);
// Surveyed upper footways 1232081317 and 555717465 along Building C.
export const crabHouseApproach=ring([[-83.26,-7.14],[-74.04,-21.04],[-59.04,-11.75],
  [-59.12,-8.36],[-57.12,-7.19],[-50.71,-7.14],[-46.04,-7.27],[-43.39,-9.37],[-26.00,-9.40]]);
// Both the collision outline and the fitted deck panels share the mapped edges.
const courtEdge = [[100.3,10.08],[107.92,9.10],[119.1,10.10],[120.59,14.02],
  [120.59,31.96],[110.32,32.22],[107.92,32.28],[98.10,36.24]];
const approachEdge = [[-10.25,-3.12],[-3.20,-3.12],[-2.56,-6.45],[-.46,-6.45],
  [-.46,.43],[3.78,.47],[4.06,2.0],[31.98,1.63],[31.98,6.76],[35.27,6.76],[35.27,3.76],[37.84,3.76],[37.84,5.62],[37.70,5.62],[37.70,6.76],[44.91,6.76],
  [44.91,5.68],[43.24,5.68],[43.24,3.02],[48.52,3.02],[48.52,5.68],[46.86,5.68],[46.86,6.76],
  [48.64,6.76],[50.20,7.11],[55.50,12.88],[73.37,12.79],[86.62,10.07]];
const returnEdge = [[89.55,36.24],[82.06,29.94],
  [79.57,25.34],[57.07,24.90],[50.20,24.77],[49.46,17.72],[36.71,16.42],
  [33.39,16.42],[33.37,16.10],[20.48,16.06],[20.48,16.96],[18.48,16.96],
  [17.08,12.82],[15.67,12.16],
  [4.90,18.28],[2.46,18.52],[-2.44,13.80],[-10.27,13.55]];
export const marketWalk=ring([...approachEdge,...courtEdge.slice(0,4),...bayViewEdge,...courtEdge.slice(4),...returnEdge]);

// OSM stair 1232081333 and upper connector 1232081332. The photos
// establish the intermediate landing and blue rails. Width, rise and tread
// count are estimated against the height of the restaurant gallery.
const stairFoot=18.46, stairHead=26.50, landingEnd=31.98;
const inner=1.88, outer=3.84, balconyEdge=7.35, baseY=.088, upperY=3.53;
// Upper boardwalk way 555717467 bends west between buildings F and G.
export const swissGalleryWalk=ring([[27.05,-3.32],[35.25,-3.32],[35.25,6.67],
  [31.74,6.67],[31.74,2.13],[27.05,2.13]]);
const midStart=22.11, midEnd=22.85, flightSteps=10;
const heaterFeet=[[-.25,2.80],[5.49,3.85]];
const tables=[[-1.56,1.18],[-1.45,3.30],[1.85,2.94],[4.29,3.18],[6.56,3.25]];
const beds=[[-2.68,.58,-2.25,4.33],[-2.68,4.35,1.23,4.84],
  [1.31,4.35,4.76,4.84],[4.85,4.35,7.63,4.84]];

export function addMarketFurniture(project,colliders){
  const blockPolygon=(name,outline,step=.16)=>{
    allowFootprint(ring(outline).map(project),(minX,maxX,minZ,maxZ)=>colliders.push({name,minX,maxX,minZ,maxZ}),0,step);
  };
  const block=(name,x0,d0,x1,d1,step)=>blockPolygon(name,[[x0,d0],[x1,d0],[x1,d1],[x0,d1]],step);
  addCarouselObstacles(block,blockPolygon);
  addStageObstacles(block,blockPolygon);
  addBayViewObstacles(block,blockPolygon);
  block('Enlightenment corner column',33.69,6.51,34.71,7.34);
  // Narrow slices follow each open door leaf along its diagonal swing.
  for(const [hinge,side] of [[35.25,-1],[37.70,1]]){
    for(let i=0;i<8;i++){
      const u=hinge+side*.73*(i+.5)/8,d=6.77+.97*(i+.5)/8;
      block('Enlightenment open door',u-.05,d-.068,u+.05,d+.068);
    }
  }
  block('Sock Market freestanding rack',44.60,4.35,45.28,4.92);
  for(const [u,d] of heaterFeet)block('Patio heater',u-.18,d-.18,u+.18,d+.18);
  for(const side of [inner,outer])block('Pier Market stair stringer',stairFoot,side-.10,stairHead,side+.10);
  block('Gallery inside corner',stairHead,inner-.10,27.04,inner+.10);
  block('Gallery return rail',landingEnd-.14,6.65,landingEnd,balconyEdge);
  for(const [name,u0,d0,u1,d1] of swissPatioBounds)block(name,u0,d0,u1,d1);
  for(const [u,d] of swissPatioTables)block('Patio table and chairs',u-.58,d-.78,u+.58,d+.78);
  block('Gallery cross rail',stairHead,balconyEdge-.14,landingEnd,balconyEdge);
  block('Gallery front rail',stairHead-.10,outer,stairHead+.10,balconyEdge);
  for(const bed of beds)block('Pier Market flower box',...bed);
  for(const [u,d] of tables)block('Pier Market patio seating',u-.43,d-.69,u+.43,d+.69);
}

export function buildPierMarket(batch,parent,wall,project,solid,glass,decking,ground,display){
  const f=wall(project(local(0,0)),project(local(1,0))),p=(u,y,d)=>f.point(u,y,d);
  const [near, left, leftCorner, leftEnd, rightEnd, rightCorner, right, far] = courtEdge;
  // End the market boards under the bridge. The cross-planks beyond
  // it turn at the clipped corner opposite the carousel. The three
  // fields share their seam vertices and the same walking elevation.
  const bridge=approachEdge.slice(-4),bend=returnEdge.slice(1,4);
  ground.floor(decking,ring([...approachEdge.slice(0,-3),...returnEdge.slice(3)]).map(project),.088);

  // Looking back from the audience, the stage corners mark the change from
  // diagonal side planks to the crosswise audience deck. Joint positions
  // and board widths are estimated from the elevated performance-court view.
  const leftJoint = [109.65,20.3], rightJoint = [109.65,26.12];
  const point = (u,d)=>project(local(u,d));
  const deckPanel = (corners, along, across, tint) => {
    const material = stageDeckMaterial(decking,point,along,across,tint);
    ground.floor(material,ring(corners).map(project),.088);
  };
  deckPanel([bridge[0],bridge[1],bridge[2],bend[1],bend[2]],0,1,'#d7b997');
  deckPanel([bridge[2],bridge[3],bend[0],bend[1]],.82,.58,'#dbbfa0');
  deckPanel([near,left,leftCorner,leftJoint],1,-.64,'#d6c7b6');
  const carouselBoards = stageDeckMaterial(decking,point,1,0,'#d5c7b9');
  buildBayView(batch,parent,f,wall,point,ground,carouselBoards,solid,glass);
  const carouselFloor = [approachEdge.at(-1),near,leftJoint,rightJoint,far,...returnEdge.slice(0,2)];
  ground.floor(carouselBoards,ring(carouselFloor).map(project),.088);
  deckPanel([far,rightJoint,rightCorner,right],1,.64,'#dbc9b5');
  deckPanel([leftJoint,leftCorner,leftEnd,rightEnd,rightCorner,rightJoint],.90,1,'#efe5d7');

  const siding=solid('#e0e0d4'), trim=solid('#f5f1dd'), cedar=solid('#ad6138'), rust=solid('#854226');
  const roof=solid('#514e4e'),shadow=solid('#4a3931'),iron=solid('#4e5051'),silver=solid('#afada6',.32);
  const timber=solid('#93816a'),blue=solid('#0878ab');
  for(const [mat,color] of [[siding,'#777b72'],[trim,'#8a887d'],[cedar,'#683c24'],[blue,'#075880']])mat.emissive.set(color);
  finishPierTimber(f,timber);
  const sign=(frame,text,u,y,d,w,h,color)=>{
    const mesh=facadeLettering(parent,frame,text,u,y,d,w,h,color,'Arial, sans-serif');
    mesh.material.emissiveMap=mesh.material.map;mesh.material.emissive.set('#b5ad97');
  };
  // Behind the public frontage the roof and outer walls follow the mapped jogs.
  batch.floor(decking,ring([[-10.5,-10.0],[.05,-10.0],[.05,-15.7],[14.74,-15.7],
    [27,-3],[27.1,10.4],[15.67,12.30],[4.90,18.45],[-9.6,13.9]]).map(project),.068);
  batch.floor(roof,outline.map(project),6.96);
  for(let i=0;i<outline.length;i++){
    const side=wall(project(outline[i]),project(outline[(i+1)%outline.length]));
    side.panel(i>=2&&i<=6?shadow:siding,0,side.length,.07,6.96);
  }
  // Mapped upper walk 1232081330 links the gallery to the south gable.
  const crosswalk=[[-29.37,-135.53],[-34.03,-144.05],outline[3]];
  const fascia=solid('#715a47');
  finishPierTimber(f,fascia);
  for(let i=1;i<crosswalk.length;i++){
    const span=wall(project(crosswalk[i-1]),project(crosswalk[i]));
    pierGallerySpan(span,.91,[-1,1],timber,fascia);
  }
  const gable=wall(project(outline[2]),project(outline[4]));
  const peak=gable.length*.5;
  batch.triangle(siding,gable.point(0,6.95,0),gable.point(gable.length,6.95,0),gable.point(peak,9.12,0));
  for(const side of [0,gable.length]){
    batch.quad(roof,gable.point(side,7.0,.16),gable.point(peak,9.17,.16),
      gable.point(peak,9.17,-14.0),gable.point(side,7.0,-14.0));
    beam(batch,trim,gable.point(side,7.0,.17),gable.point(peak,9.17,.17),.16);
  }
  // The glass sits back in the white upper gallery. The timber handrail
  // runs behind the square columns with a low clapboard apron below it.
  function gallery(frame,start,end,face,step){
    frame.box(siding,start,end,3.53,4.12,face-.38,face);
    for(let y=3.63;y<4.12;y+=.17)frame.box(trim,start,end,y,y+.027,face,face+.035);
    frame.box(trim,start,end,6.76,7.01,face-.35,face+.055);
    frame.box(timber,start,end,4.52,4.60,face-.23,face-.09);
    const n=Math.ceil((end-start)/step);
    for(let i=0;i<=n;i++){
      const u=start+(end-start)*i/n;
      frame.box(trim,u-.105,u+.105,4.1,6.81,face-.31,face+.012);
      if(i<n)frame.panel(glass,u+.12,u+(end-start)/n-.12,4.15,6.68,face-.17);
    }
  }
  gallery(gable,.12,gable.length+2.32,.38,3.25);
  gable.box(cedar,.05,gable.length+2.33,3.27,3.53,-.12,.37);
  for(let u=.38;u<gable.length;u+=2.7){
    const end=Math.min(u+2.49,gable.length-.08);
    gable.panel(glass,u,end,.37,2.63,.082);
    gable.box(cedar,u-.12,u,.09,3.28,.08,.21);
    gable.box(rust,u,end,.08,.38,.02,.13);
    gable.box(cedar,u,end,2.30,2.37,.08,.15);
  }
  // The projecting gallery wraps the south corner where the patio meets
  // the restaurant. Its roof cheek closes the gap above the blade sign.
  gable.box(trim,gable.length-.08,gable.length+2.34,6.78,7.03,-.01,.39);
  batch.triangle(siding,gable.point(gable.length,6.98,.18),
    gable.point(gable.length+2.32,6.98,.18),gable.point(peak,9.13,.18));
  batch.quad(roof,p(0,7.0,2.34),p(26.85,7.0,2.34),
    p(26.85,8.15,-2.25),p(0,8.15,-2.25));
  gallery(f,.1,stairFoot,2.34,3.07);
  gallery(f,stairFoot,26.7,1.74,3.07);
  // Orange-painted columns, recessed shop windows and the dark service fascia.
  for(const [a,b,depth] of [[.08,4.0,.17],[4.41,26.78,1.71]]){
    const bays=Math.ceil((b-a)/2.8), span=(b-a)/bays;
    for(let i=0;i<bays;i++){
      const x=a+i*span;
      f.box(cedar,x,x+.14,.09,3.43,depth,depth+.18);
      f.panel(glass,x+.17,x+span-.05,.60,2.62,depth+.05);
      f.box(rust,x+.14,x+span,.10,.60,depth,depth+.13);
      f.box(cedar,x+.14,x+span,2.25,2.32,depth+.055,depth+.13);
      f.box(cedar,x+span*.51,x+span*.51+.06,.60,2.62,depth+.06,depth+.13);
    }
  }
  f.box(rust,.04,stairFoot-.2,2.84,3.51,.08,2.38);
  f.box(cedar,.04,stairFoot-.2,3.42,3.54,.08,2.46);
  sign(f,'FRESH FISH     •     OYSTER BAR     •     SOURDOUGH',12.3,3.14,2.395,11.25,.39,'#ffeacc');
  f.box(silver,15.48,stairFoot-.22,1.03,1.11,1.75,2.53);
  const stairWood=solid('#dfc69f'),riser=solid('#cfb796'),railBlue=solid('#175080');
  finishPierTimber(f,stairWood,riser);
  stairWood.emissive.set('#988264');riser.emissive.set('#8b7558');railBlue.emissive.set('#0e3659');
  function tread(a,b,y,lo,hi){
    ground.floor(stairWood,ring([[a,lo],[b,lo],[b,hi],[a,hi]]).map(project),y);
  }
  const halfY=(baseY+upperY)/2;
  function flight(a,b,bottom,top){
    for(let i=0;i<flightSteps;i++){
      const start=a+(b-a)*i/flightSteps,end=a+(b-a)*(i+1)/flightSteps;
      const y=bottom+(top-bottom)*(i+1)/flightSteps;
      tread(start,end,y,inner,outer);
      batch.quad(riser,p(start,y-(top-bottom)/flightSteps,inner),p(start,y-(top-bottom)/flightSteps,outer),p(start,y,outer),p(start,y,inner));
    }
  }
  flight(stairFoot,midStart,baseY,halfY);
  tread(midStart,midEnd,halfY,inner,outer);
  flight(midEnd,stairHead,halfY,upperY);

  const profile=[[stairFoot,baseY],[midStart,halfY],[midEnd,halfY],[stairHead,upperY]];
  for(const side of [inner,outer]){
    for(let j=1;j<profile.length;j++){
      const [a,y0]=profile[j-1],[b,y1]=profile[j];
      batch.quad(timber,p(a,baseY-.02,side),p(b,baseY-.02,side),p(b,y1+.09,side),p(a,y0+.09,side));
      for(const h of [.57,.98])beam(batch,railBlue,p(a,y0+h,side),p(b,y1+h,side),h>.9?.058:.033);
      beam(batch,timber,p(a,y0+.07,side),p(b,y1+.07,side),.14);
      const posts=Math.ceil((b-a)/1.85);
      for(let k=0;k<posts;k++){
        const u=a+(b-a)*k/posts,y=y0+(y1-y0)*k/posts;
        beam(batch,railBlue,p(u,y+.06,side),p(u,y+.98,side),.049);
      }
    }
    beam(batch,railBlue,p(stairHead,upperY,side),p(stairHead,upperY+.98,side),.049);
  }
  // Boxed concession frontage under the timber overlook seen from the court.
  f.box(shadow,stairHead,landingEnd,baseY,upperY-.30,inner,balconyEdge-.08);
  f.box(timber,stairHead-.04,landingEnd+.04,upperY-.30,upperY-.012,inner-.04,balconyEdge+.04);
  const front=wall(project(local(stairHead,outer)),project(local(stairHead,outer+1)));
  const width=balconyEdge-outer;
  front.panel(glass,.18,width-.2,.62,2.62,.015);
  for(const u of [.06,width*.51,width-.10])front.box(timber,u,u+.09,.13,3.22,.018,.12);
  front.box(trim,.12,width-.12,2.63,2.79,.015,.19);
  front.box(timber,.12,width-.12,.53,.63,.015,.17);
  const lip=.83;
  batch.quad(roof,front.point(.02,2.81,.07),front.point(width-.02,2.81,.07),
    front.point(width-.02,2.54,lip),front.point(.02,2.54,lip));
  front.box(trim,.02,width-.02,2.48,2.55,lip-.045,lip);
  for(const u of [.12,width-.12])
    beam(batch,iron,front.point(u,2.16,.05),front.point(u,2.53,lip-.075),.035);
  // The concession turns under the same overhang as the stair
  // window. Stop the recessed glazing inside the existing fascia.
  const kioskFace=balconyEdge-.08;
  f.panel(glass,stairHead+.22,landingEnd-.22,.60,2.64,kioskFace+.01);
  f.panel(rust,stairHead,landingEnd,.095,.61,kioskFace+.025);
  f.panel(cedar,stairHead,landingEnd,2.64,3.23,kioskFace+.024);
  for(let i=0;i<=4;i++){
    const u=stairHead+.14+i*(landingEnd-stairHead-.28)/4;
    f.box(timber,u-.07,u+.07,.09,3.24,kioskFace,kioskFace+.08);
  }
  for(const h of [.56,2.57])f.box(trim,stairHead,landingEnd,h,h+.085,kioskFace,kioskFace+.09);
  const guard=(a,b)=>{
    const dist=Math.hypot(a[0]-b[0],a[1]-b[1]),n=Math.ceil(dist/.24);
    const at=(t,h)=>p(a[0]+t*(b[0]-a[0]),upperY+h,a[1]+t*(b[1]-a[1]));
    beam(batch,timber,at(0,.16),at(1,.16),.085);
    beam(batch,timber,at(0,1.0),at(1,1.0),.12);
    for(let i=0;i<=n;i++)beam(batch,timber,at(i/n,.02),at(i/n,1),i%6===0?.10:.049);
  };
  guard([stairHead,outer],[stairHead,balconyEdge]);
  guard([stairHead,balconyEdge],[landingEnd-.06,balconyEdge]);
  guard([landingEnd-.06,balconyEdge],[landingEnd-.06,6.70]);
  guard([27.04,inner],[stairHead,inner]);
  // Building G, way 128240116. Swiss Louis faces the stairhead on level two.
  // The roof profile and the surround are estimated from the boardwalk view.
  const buildingG=ring([[70.52,-5.38],[64.33,-5.39],[64.33,-3.02],[48.67,-3.07],
    [48.64,6.74],[31.96,6.70],[31.98,-3.44],[27.24,-8.57],[27.27,-13.16],
    [17.43,-13.18],[17.45,-18.62],[17.56,-21.16],[42.66,-20.91],[42.70,-16.16],[70.55,-16.07]]).map(project);
  // Cut back the old flat lid over the stair-facing dining bays. The
  // projecting corner and the lower pitched roof close this strip.
  const shingles=pier39Courses(solid,f,true);
  const clapboard=pier39Courses(solid,f,false);
  clapboard.color.set('#c7a684');clapboard.emissive.set('#927558');
  batch.floor(roof,[...buildingG.slice(0,4),point(48.65,2.45),
    point(34.16,2.45),point(34.16,-3.44),...buildingG.slice(6)],6.95);
  const honey=solid('#bb9868');honey.emissive.set('#897454');
  for(let i=0;i<buildingG.length;i++){
    const side=wall(buildingG[i],buildingG[(i+1)%buildingG.length]);
    if(i===4){
      // The patio corner is open above the shop. Keep the two
      // existing doorways either side of the central display bay.
      const face=wall(buildingG[5],buildingG[4]);
      marketRow(batch,face,{clapboard,trim,timber,glass,shadow,shingles});
    }else if(i===3){
      // Face the return outwards and step its head down under the shed.
      const end=wall(buildingG[4],buildingG[3]);
      end.panel(clapboard,0,end.length,.06,4.36);
      diningLights(end,0,3,clapboard,glass,trim);
      end.panel(clapboard,0,end.length,6.12,6.48);
      end.panel(clapboard,4.40,end.length,6.48,6.95);
      end.box(timber,0,end.length,3.53,3.78,-.02,.10);
      end.box(timber,0,end.length,.08,.34,-.02,.055);
    }else if(i>=9 && i<=12){
      // The west gallery bridges the public footway through the building.
      side.panel(honey,0,side.length,upperY,6.95);
      if(i===9)side.panel(honey,0,2.54,.06,upperY);
    }else side.panel(honey,0,side.length,.06,i===5?upperY:6.95);
  }
  const enlightenmentFront=wall(project(local(31.98,6.70)),project(local(38.18,6.715)));
  buildEnlightenment(batch,parent,enlightenmentFront,wall,solid,glass);
  const sockFront=wall(project(local(43.14,6.73)),project(local(48.64,6.74)));
  buildSockMarket(batch,parent,sockFront,solid,glass);
  const shop=wall(project(local(31.96,-3.44)),project(local(31.96,-2.44)));
  const galleryBoards=decking.clone();
  galleryBoards.color.set('#baa388');
  galleryBoards.emissive.set('#43382e');
  ground.floor(galleryBoards,ring([[stairHead,inner],[landingEnd,inner],
    [landingEnd,balconyEdge],[stairHead,balconyEdge]]).map(project),upperY);
  const entranceReturn=wall(project(local(27.24,-8.57)),project(local(31.98,-3.44)));
  entranceReturn.box(trim,.03,entranceReturn.length,5.79,6.01,.025,.10);
  for(let start=.27;start<entranceReturn.length-.86;start+=1.53){
    entranceReturn.panel(glass,start,start+1.29,upperY+.07,5.79,.038);
    entranceReturn.box(trim,start-.081,start,upperY,5.83,.036,.105);
  }
  batch.quad(roof,entranceReturn.point(0,5.93,.39),entranceReturn.point(entranceReturn.length,5.93,.39),
    entranceReturn.point(entranceReturn.length,6.99,-2.40),entranceReturn.point(0,6.99,-2.40));
  buildSwissLouisPatio({batch,frame:f,shop,ground,projectRing:coords=>ring(coords).map(project),
    decking:galleryBoards,timber,trim,honey,shingles,clapboard,glass,solid});
  // The blue pier banner marks the stair foot beside the weathered rail.
  const banner=wall(project(local(stairFoot+.25,outer)),project(local(stairFoot+.25,outer+1)));
  banner.box(railBlue,.0,.052,baseY,2.9,-.026,.026);
  banner.box(blue,.03,.49,1.85,2.56,-.013,.013);
  sign(banner,'PIER',.26,2.43,.021,.35,.135,'#f2efe0');
  sign(banner,'39',.26,2.16,.021,.40,.38,'#f2efe0');
  // The blue blade hangs broadside to walkers approaching from the shops.
  const blade=wall(project(local(3.55,2.38)),project(local(3.55,3.38)));
  blade.box(blue,0,.86,2.73,5.99,-.12,.12);
  const back=wall(project(local(3.55,3.24)),project(local(3.55,2.38)));
  for(const side of [0,.84])blade.box(silver,side,side+.024,2.73,5.99,-.125,.13);
  for(const face of [blade,back])for(const [i,ch] of Array.from('PIERMARKET').entries())
    sign(face,ch,.43,5.75-i*.303,.132,.43,.32,'#fff5d6');
  const fish=solid('#aacfd8'),fin=solid('#397ba8');
  function fishSide(a,b,c,mat){batch.triangle(mat,...[a,b,c].map(([u,y])=>blade.point(u,y,.15)));}
  fishSide([.20,5.93],[.80,6.25],[1.36,6.08],fish);
  fishSide([.20,5.93],[1.36,6.08],[.71,5.86],fin);
  fishSide([1.12,6.05],[1.50,6.31],[1.45,5.90],fish);
  timber.emissive.set('#695d4d');
  rust.emissive.set('#63382a');
  buildMarketPlanters(batch,parent,f,solid,beds,baseY);
  buildBayEndStage(batch,parent,f,wall,solid,point,decking);
  ground.carousel=buildCarouselCourt(batch,parent,f,wall,solid,glass,point,carouselBoards,display);
  buildKeychainFrontage(batch,parent,wall,(u,d)=>project(local(u,d)),solid,glass);
  const heater=solid('#9b9c97',.38),heaterCap=solid('#e2d9bc',.35);
  for(const [u,d] of heaterFeet){
    const [x,,z]=p(u,0,d);
    turned(batch,heater,x,z,[[.09,.22],[.13,.23],[.72,.18],[.85,.055],
      [1.86,.047],[1.88,.13],[2.11,.13],[2.14,.06]],12);
    turned(batch,heaterCap,x,z,[[2.15,.49],[2.18,.49],[2.27,.07],[2.27,0]],18);
  }
  const oak=solid('#cc9555');oak.emissive.set('#71502a');
  for(const [u,d] of tables){
    const [x,,z]=p(u,0,d);
    turned(batch,iron,x,z,[[.09,.29],[.12,.29],[.16,.065],[.78,.06]],10);
    turned(batch,timber,x,z,[[.76,.40],[.80,.41],[.81,0]],16);
    for(const side of [-1,1]){
      const back=d+side*.65,seated=d+side*.48;
      f.box(oak,u-.20,u+.20,.45,.50,seated-.18,seated+.18);
      f.box(oak,u-.19,u+.19,.64,.84,back-.028,back+.028);
      for(const edge of [-.17,.17]){
        beam(batch,silver,p(u+edge,.10,back),p(u+edge,.85,back),.035);
        beam(batch,silver,p(u+edge,.10,seated-side*.13),p(u+edge,.48,seated-side*.13),.035);
      }
    }
  }
}

// Building G along the market walk. The store photos show the
// projecting timber floor over both openings. Estimate the side bay
// spacing and depth from the stair photo and the mapped 16.68 m face.
function marketRow(batch,w,{clapboard,trim,timber,glass,shadow,shingles}){
  const L=w.length,corner=3.25,display=6.22,end=L-5.50;
  const p=(x,y,d)=>w.point(x,y,d);
  // Solid shop boundary between the two existing walk-in interiors.
  w.panel(clapboard,display,end,.07,.73);
  w.panel(clapboard,display,end,2.70,3.54);
  w.panel(glass,display,end,.73,2.70,-.18);
  for(let j=0;j<=4;j++){
    const x=display+.07+j*(end-display-.14)/4;
    w.box(timber,x-.066,x+.066,.71,2.72,-.19,.035);
  }
  for(const y of [.69,2.63])w.box(trim,display,end,y,y+.10,-.20,.08);
  w.box(shadow,0,L,3.53,3.71,.025,1.08);
  w.box(timber,0,L,3.54,3.78,1.02,1.16);
  for(let j=0;j<=16;j++){
    const x=.08+j*(L-.16)/16;
    w.box(timber,x-.055,x+.055,3.43,3.54,.15,1.10);
  }

  // Recess the upper lights behind white-painted reveals. Stop the
  // apron at the open return over the patio rail.
  w.panel(clapboard,corner,L,3.60,4.36);
  w.panel(clapboard,corner,L,6.12,6.48);
  diningLights(w,corner,5,clapboard,glass,trim);
  w.box(trim,L-.12,L,3.74,6.57,-.12,.045);
  // Sloping lower eave below the raised central roof.
  batch.quad(shingles,p(corner,6.48,.63),p(L,6.48,.63),
    p(L,7.38,-4.40),p(corner,7.38,-4.40));
  w.box(trim,corner,L,6.36,6.49,.51,.64);
  w.box(shadow,corner,L,6.35,6.38,-.05,.55);
  for(const x of [corner,L]){
    batch.triangle(clapboard,p(x,6.48,.63),p(x,7.38,-4.40),p(x,6.48,-4.40));
  }
}

function diningLights(w,corner,count,clapboard,glass,trim){
  const span=(w.length-corner)/count;
  for(let j=0;j<count;j++){
    const a=corner+j*span,b=a+span;
    w.panel(clapboard,a,a+.24,4.36,6.12);
    w.panel(clapboard,b-.24,b,4.36,6.12);
    w.panel(glass,a+.24,b-.24,4.36,6.12,-.14);
    for(const x of [a+.24,(a+b)/2,b-.24])
      w.box(trim,x-.048,x+.048,4.32,6.16,-.17,.035);
    for(const y of [4.30,6.08])w.box(trim,a+.15,b-.15,y,y+.11,-.16,.08);
    w.box(trim,a+.24,b-.24,5.69,5.75,-.15,-.045);
  }
}
