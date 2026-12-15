// Pier 39 level-one plan F-1, OSM building 128240107 and boardwalk 128240121.
// The canopy, patio and window dimensions are estimated from Pier Market's
// street and balcony photographs. u runs north along the long restaurant face.
import plan from './Pier39EntrancePlan.json';
import {facadeLettering} from './FacadeLettering.js';
import {beam,finishPierTimber,pierGallerySpan,turned} from './WaterfrontFixtures.js';
import {allowFootprint} from './WalkableFootprint.js';

const outline=plan.buildingF, origin=outline[4];
const dx=outline[7][0]-outline[6][0], dz=outline[7][1]-outline[6][1];
const length=Math.hypot(dx,dz), tx=dx/length, tz=dz/length;
const local=(u,d)=>[origin[0]+tx*u-tz*d,origin[1]+tz*u+tx*d];
const ring=coords=>coords.map(([u,d])=>local(u,d));
export const marketWalk=ring([[-10.25,-3.12],[-3.20,-3.12],[-2.56,-6.45],[-.46,-6.45],
  [-.46,.43],[3.78,.47],[4.06,2.0],[26.77,2.01],[26.76,10.18],[15.67,12.16],
  [4.90,18.28],[2.46,18.52],[-2.44,13.80],[-10.27,13.55]]);

const heaterFeet=[[-.25,2.80],[5.49,3.85]];
const tables=[[-1.56,1.18],[-1.45,3.30],[1.85,2.94],[4.29,3.18],[6.56,3.25]];
const beds=[[-2.68,.58,-2.25,4.33],[-2.68,4.35,1.23,4.84],
  [1.31,4.35,4.76,4.84],[4.85,4.35,7.63,4.84]];

export function addMarketFurniture(project,colliders){
  const block=(name,x0,d0,x1,d1)=>{
    const shape=ring([[x0,d0],[x1,d0],[x1,d1],[x0,d1]]).map(project);
    allowFootprint(shape,(minX,maxX,minZ,maxZ)=>colliders.push({name,minX,maxX,minZ,maxZ}),0,.16);
  };
  for(const [u,d] of heaterFeet)block('Patio heater',u-.18,d-.18,u+.18,d+.18);
  for(const bed of beds)block('Pier Market flower box',...bed);
  for(const [u,d] of tables)block('Pier Market patio seating',u-.43,d-.69,u+.43,d+.69);
}

export function buildPierMarket(batch,parent,wall,project,solid,glass,decking){
  const f=wall(project(local(0,0)),project(local(1,0))),p=(u,y,d)=>f.point(u,y,d);
  const siding=solid('#e0e0d4'), trim=solid('#f5f1dd'), cedar=solid('#ad6138'), rust=solid('#854226');
  const roof=solid('#514e4e'),shadow=solid('#4a3931'),iron=solid('#4e5051'),silver=solid('#afada6',.32);
  const timber=solid('#93816a'),foliage=solid('#537942'), blue=solid('#0878ab');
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
  gallery(f,.1,26.7,2.34,3.07);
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
  f.box(rust,.04,26.8,2.84,3.51,.08,2.38);
  f.box(cedar,.04,26.8,3.42,3.54,.08,2.46);
  sign(f,'FRESH FISH     •     OYSTER BAR     •     SOURDOUGH',15.3,3.14,2.395,15.5,.39,'#ffeacc');
  f.box(silver,15.48,22.25,1.03,1.11,1.75,2.53);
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
  for(const [material,color] of [[timber,'#695d4d'],[rust,'#63382a'],[foliage,'#3e5b23']])
    material.emissive.set(color);
  const blossom=['#d95168','#ed9666','#dfcb67'].map(c=>solid(c));
  for(const petal of blossom)petal.emissive.copy(petal.color).multiplyScalar(.64);
  for(const [x0,d0,x1,d1] of beds){
    f.box(timber,x0,x1,.39,.72,d0,d1);
    for(const u of [x0+.09,x1-.09])for(const d of [d0+.08,d1-.08])
      f.box(timber,u-.044,u+.044,.09,.41,d-.044,d+.044);
    const n=Math.ceil(Math.max(x1-x0,d1-d0)*4);
    for(let i=0;i<n;i++){
      const t=(i+.5)/n, u=x0+.10+(x1-x0-.20)*t,d=d0+.1+(d1-d0-.20)*(x1-x0>d1-d0?.50+.25*Math.sin(i*8):t);
      const [x,,z]=p(u,0,d),y=.79+.05*Math.sin(i*3.7);
      turned(batch,foliage,x,z,[[.68,.06],[y,.14],[y+.045,.04]],6);
      turned(batch,blossom[i%3],x+.035,z,[[y+.027,.025],[y+.074,.070],[y+.092,.035]],5);
    }
  }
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
