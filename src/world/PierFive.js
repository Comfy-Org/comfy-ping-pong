// © OpenStreetMap contributors: bulkhead 91913148, coastline 43008440, public
// footway 1178140746, Herb Caen Way 659132373 and three mapped wooden benches.
// The Port's National Register nomination, section 7 p. 138–139, identifies the
// four wing bays and surviving rail door. Vertical dimensions are photographic estimates.
import { pierPoint as xy, pierCoordinates, archedBay, reflectionBox } from './PierOne.js';
import { CurtainWallGlazing } from './CurtainWallGlazing.js';
import { makeCar } from './Cars.js';
import { buildPierPavilion, streetLamp } from './PierBulkhead.js';
import { allowFootprint } from './WalkableFootprint.js';
import { turned } from './WaterfrontFixtures.js';
import { facadeLettering } from './FacadeLettering.js';

const center=-194.32,frontV=2.67;
const shore=[[-151.78,19.33],[-152.45,20.84],[-153.59,22.17],[-155.15,23.01],[-156.81,23.23],
  [-158.47,22.85],[-159.87,22.10],[-160.86,20.81],[-161.55,19.48],[-172.49,19.42],
  [-173.08,20.43],[-173.72,21.24],[-174.71,21.67],[-175.66,21.92],[-176.65,21.75],
  [-177.58,21.28],[-178.27,20.55],[-178.81,19.55],[-190.09,19.64],[-190.77,21.24],
  [-191.91,22.57],[-193.48,23.42],[-194.23,23.69],[-195.93,23.50],[-197.45,22.93],
  [-198.68,21.81],[-199.46,20.46],[-199.85,19.78],[-204.32,19.82],[-204.43,21.63],[-235,21.86]];
const rear=[[-227.23,17.91],[-211.70,17.84],[-211.79,13.67],[-161.10,13.36]];
const street=[[-155.9,-6.0],[-235,-5.8],[-235,3.0],[-227.38,2.87],[-161.26,2.48],[-155.9,2.05]];
const waterside=[[-151.8,15.4],...shore,[-235,1.6],[-227.38,1.6],...rear,[-161.26,1.6],[-156.2,1.6],[-156.2,15.4]];
const porch=[[center-4.85,1.7],[center+4.85,1.7],[center+4.85,4.65],[center-4.85,4.65]];
const seats=[[-156.85,18.73],[-175.87,18.74],[-194.81,18.83]];
const lampSites=[[-167.0,-4.85],[-189.4,-4.8]],hydrant=[-161.9,-4.88];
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
  for(const site of seats){
    const [x,z]=xy(site);
    colliders.push({name:'pier overlook bench',minX:x-1.13,maxX:x+1.13,minZ:z-1.13,maxZ:z+1.13});
  }
}

function sash(w,m,x,y,width,height,upper){
  const a=x-width/2,b=x+width/2;
  w.box(m.reveal,a-.10,b+.10,y-.11,y+height+.12,0,.075);
  w.panel(m.sash,a,b,y,y+height,.079);
  const split=y+height*(upper ? .51 : .70);
  const col=Math.round(x*4);
  m.glazing.addPanel(w,[a+.06,b-.06],[y+.07,split-.055],{columns:[col,col+1],rows:[0,1],
    depth:.083,filter:[.81,.95,.93],interiorGlow:.04});
  w.panel(upper?m.blinds:m.daylight,a+.06,b-.06,split+.057,y+height-.06,.083);
  const count=upper?2:3;
  for(let i=1;i<count;i++){
    const u=a+width*i/count;
    w.box(m.iron,u-.021,u+.021,y+.07,y+height-.06,.085,.12);
  }
  for(const bar of [split,y+height*.83])w.box(m.iron,a,b,bar-.023,bar+.023,.086,.126);
  if(upper){
    const blindDepth=.3+.48*(.5+.5*Math.sin(19*x));
    w.panel(m.shade,a+.065,b-.065,y+height-.10-blindDepth,y+height-.085,.089);
  }
  w.box(m.trim,a-.14,b+.14,y-.13,y-.055,.025,.21);
}

function pilaster(w,m,x){
  w.box(m.trim,x-.39,x+.39,.07,11.47,.00,.19);
  for(let y=.84;y<10.94;y+=.72)w.panel(m.reveal,x-.39,x+.39,y,y+.027,.195);
}

function cornice(w,m,a,b){
  for(const [lo,hi,d,material] of [[10.73,10.89,.19,m.reveal],[10.89,11.15,.28,m.trim],
    [11.45,11.67,.22,m.trim],[11.67,11.8,.32,m.roof]]){
    w.box(material,a,b,lo,hi,-.12,d);
  }
}

function wing(batch,w,m,a,b,loading){
  const x=(a+b)/2-(loading ? .68 : 0),garage=2.90;
  if(loading){
    w.box(m.stucco,a,x-garage,.05,11.62,-.45,0);
    w.box(m.stucco,x+garage,b,.05,11.62,-.45,0);
    archedBay(batch,w,m,x,garage,.64,4.25,11.62,.33,.23);
    w.panel(m.sash,x-garage,x+garage,.06,4.90,-.38);
    for(let j=0;j<18;j++){
      const edge=t=>w.point(x+garage*Math.cos(t),3.90+.53*Math.sin(t),-.365);
      const a=edge(j*Math.PI/18),b=edge((j+1)*Math.PI/18);
      batch.quad(m.shutter,[a[0],.06,a[2]],[b[0],.06,b[2]],b,a);
    }
    for(let h=.24;h<=4.40;h+=.12){
      const span=garage*Math.sqrt(1-(Math.max(0,h-3.90)/.53)**2);
      w.panel(m.reveal,x-span,x+span,h,h+.013,-.35);
    }
  }else{
    w.box(m.stucco,a,b,.05,11.62,-.45,0);
    for(const offset of [-2.37,2.37])sash(w,m,x+offset,.45,1.52,4.44,false);
  }
  for(const offset of [-2.85,-.95,.95,2.85])sash(w,m,(a+b)/2+offset,7.05,1.08,2.46,true);
  cornice(w,m,a,b);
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

export function buildPierFive(batch,ground,wall,solid,parent,glass,concrete,asphalt,buildings,project){
  const m={stucco:solid('#d9d8d4'),trim:solid('#ebe6dc'),reveal:solid('#a8a49d'),roof:solid('#83817a'),
    iron:solid('#425052',.48),sash:solid('#343c3d'),lamp:solid('#ebe5d7'),glass:glass.clone(),
    smoke:solid('#2e3938',.40),shutter:solid('#847a70'),wood:solid('#936e50')};
  const bounds=[reflectionBox([[-151,1.46],[-73,.9],[-73,13],[-151,11]].map(xy),11.8)];
  for(const b of buildings){
    if(b.part || !b.p.length)continue;
    const [u,v]=pierCoordinates(...project(b.p[0]));
    if(v<0 && Math.hypot(u-center,v-frontV)<210)bounds.push(reflectionBox(b.p.map(project),b.h));
  }
  m.glazing=new CurtainWallGlazing(bounds,{steelSash:true,waterLevel:-2.2});
  m.glass.color.set('#222924');m.glass.reflectivity=.10;

  m.daylight=solid('#63716e',.48);
  m.blinds=solid('#344d59',.44);
  m.shade=solid('#a49a83');
  m.stucco.emissive.set('#aaa9a5');m.stucco.emissiveIntensity=.52;
  m.trim.emissive.set('#b8b5aa');m.trim.emissiveIntensity=.47;
  const floor=(mat,ring,h)=>ground.floor(mat,ring.map(xy),h);
  floor(concrete,[[-158,-53],[-235,-50],[-235,3],[-158,3]],-.15);
  floor(concrete,[[-151.78,-10.8],[-235,-9.6],...shore.slice().reverse()],.051);
  for(const [start,end,width] of [[-17,-15.0,10.7],[-38.5,-36,13.2]]){
    ground.strip(asphalt,[xy([-161,start]),xy([-235,end])],width,-.075);
  }
  // Parked vehicles occupy the strip between the marked travel lane and the curb.
  const curb=wall(xy([-151,-5.88]),xy([-235,-5.65]));
  curb.box(m.reveal,0,curb.length,-.09,.083,-.08,.085);
  curb.box(m.trim,0,curb.length,.070,.085,-.13,.08);
  floor(asphalt,[[-151,-5.98],[-235,-5.75],[-235,-12.8],[-151,-13.6]],.059);
  const roadMark=solid('#dacfb7'),redCurb=solid('#a95449'),blueCurb=solid('#5184a7');
  curb.box(redCurb,10.2,15.8,.06,.089,-.10,.095);curb.box(blueCurb,15.8,23.3,.06,.089,-.10,.095);
  for(let u=-232;u<=-162;u+=7.6){
    batch.strip(roadMark,[xy([u,-8.85]),xy([u,-10.0])],.085,.068);
    batch.strip(roadMark,[xy([u,-10.0]),xy([u+2.8,-10.0])],.085,.068);
  }
  // The inset parking bay is pale pavement with a blue curb and wheelchair marking.
  const stall=wall(xy([-174.3,-6.0]),xy([-173.3,-6.0]));
  batch.floor(concrete,[[-174.3,-6],[-165.4,-6],[-165.4,-9.4],[-174.3,-9.4]].map(xy),.070);
  const ink=solid('#628bab');
  const mark=(a,b,width)=>batch.strip(ink,[a,b].map(([u,v])=>xy([u,v])),width,.078);
  const signU=-166.55,signV=-7.64;
  const circle=(a,r)=>[signU+r*Math.cos(a),signV+r*Math.sin(a)];
  for(let j=0;j<18;j++)mark(circle(1.08+j*.27,.45),circle(1.08+(j+1)*.27,.45),.078);
  mark([signU-.13,signV+.67],[signU+.02,signV+.12],.09);
  mark([signU+.02,signV+.12],[signU+.48,signV+.12],.09);
  mark([signU+.48,signV+.12],[signU+.70,signV-.34],.09);
  batch.floor(ink,Array.from({length:12},(_,i)=>xy([signU-.18+.12*Math.cos(i*Math.PI/6),
    signV+.84+.12*Math.sin(i*Math.PI/6)])),.078);
  stall.box(m.iron,.2,.26,.05,2.47,-.02,.035);
  stall.box(m.trim,.02,.45,1.73,2.42,-.035,.06);
  stall.panel(ink,.05,.42,1.96,2.38,.067);
  facadeLettering(parent,stall,'P',.235,2.17,.073,.21,.25,'#e5e9e9','Arial');
  const parked=makeCar(5,{kind:'suv',color:'#948b78',parked:true}).obj;
  const [carX,carZ]=xy([-169.8,-7.47]);
  parked.position.set(carX,.071,carZ);
  parked.rotation.y=Math.atan2(curb.tx,curb.tz);
  parent.add(parked);
  for(const [a,b] of [[-26.3,-24.1],[-30,-27.7]]){
    ground.strip(m.reveal,[xy([-161,a]),xy([-235,b])],3.0,-.040);
    for(const d of [-.72,.72])batch.strip(m.iron,[xy([-161,a+d]),xy([-235,b+d])],.065,-.028);
  }
  const front=wall(xy([center,frontV]),xy([center+1,frontV-.006]));
  buildPierPavilion(batch,front,parent,m,5);
  pavilionFlag(batch,front,solid);
  // Reflect the surrounding city across the fanlight while retaining the stone
  // vault and steel transoms in front of the individual panes.
  const rad=4.92;
  for(let j=0;j<24;j++){
    const a=rad*Math.cos((j+1)*Math.PI/24),b=rad*Math.cos(j*Math.PI/24);
    const head=x=>5.18+4.82*Math.sqrt(Math.max(0,1-(x/rad)**2));
    m.glazing.addPanel(front,[a,b],[4.28,10],{head:[head(a),head(b)],columns:[a/.72,b/.72],rows:[0,6],
      depth:-2.169,filter:[.97,1.19,.88],interiorGlow:.17});
  }
  // The glazed street doors enclose the ground floor of the arched pavilion.
  front.panel(m.glass,-4.90,4.90,.052,3.84,-2.06);
  for(const x of [-4.88,-3.30,-1.68,0,1.68,3.30,4.88])front.box(m.iron,x-.038,x+.038,.06,3.84,-2.08,-1.99);
  m.glazing.addPanel(front,[-4.89,4.89],[.14,3.82],{columns:[0,6],rows:[0,2],
    depth:-2.055,filter:[.69,.83,.84],interiorGlow:.04});
  front.box(m.iron,-4.90,4.90,2.45,2.54,-2.08,-2.00);
  for(const x of [-.17,.17])front.box(m.trim,x-.024,x+.024,.86,1.53,-2.0,-1.92);
  for(const x of [-6.43,6.43])facadeLettering(parent,front,'PIER 5',x,2.25,.15,.65,.24,'#e8e2cc','Arial');
  for(const x of [-5.2,5.2,24.2,30.7]){
    const [gx,,gz]=front.point(x,0,.35);
    turned(batch,m.reveal,gx,gz,[[.052,.26],[.18,.26],[.54,.16],[.76,.055]],12);
  }
  wing(batch,front,m,-33.06,-22.55,false);wing(batch,front,m,-22.55,-12.10,false);
  wing(batch,front,m,13.10,23.1,false);wing(batch,front,m,23.1,33.06,true);
  for(const x of [-32.67,-22.55,13.50,23.1,32.67])pilaster(front,m,x);
  const ring=[[-161.26,2.48],[-161.1,13.36],[-211.79,13.67],[-211.70,17.84],
    [-227.23,17.91],[-227.38,2.87]];
  batch.floor(m.roof,ring.map(xy),11.63);
  for(let i=1;i<ring.length;i++){
    const w=wall(xy(ring[i-1]),xy(ring[i])),len=w.length;
    w.box(m.stucco,0,len,.05,11.63,-.14,0);
    cornice(w,m,0,len);
    const bays=Math.round(len/4.3);
    for(let j=0;j<bays;j++){
      const x=(j+.5)*len/bays;
      sash(w,m,x,1.00,1.65,3.52,false);sash(w,m,x,7.05,1.06,2.23,true);
    }
  }
  for(let i=1;i<shore.length;i++){
    const w=wall(xy(shore[i-1]),xy(shore[i])),len=w.length;
    w.box(m.reveal,0,len,-.73,.051,-.08,.06);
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
  const [hx,hz]=xy(hydrant);
  turned(batch,m.trim,hx,hz,[[.054,.17],[.14,.19],[.19,.135],[.59,.13],[.63,.17],[.70,.17],
    [.76,.12],[.81,.07],[.85,.045]],12);
  const nozzle=wall(xy(hydrant),xy([hydrant[0]+1,hydrant[1]]));
  nozzle.box(m.trim,-.195,.195,.44,.59,-.067,.067);
  m.glazing.finish(parent,'Pier 5 bulkhead glazing');
  streetLamp(batch,wall,m,-180.3,-29.2,9.2);
}
