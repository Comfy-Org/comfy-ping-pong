// © OpenStreetMap contributors: bulkhead 91913148, coastline 43008440, public
// footway 1178140746, Herb Caen Way 659132373 and three mapped wooden benches.
// The Port's National Register nomination, section 7 p. 138–139, identifies the
// four wing bays and surviving rail door. Vertical dimensions are photographic estimates.
import * as THREE from 'three';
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
const porch=[[center-4.85,1.7],[center+4.85,1.7],[center+4.83,2.67],[center+4.14,4.65],[center-4.14,4.65],[center-4.83,2.67]];
const seats=[[-156.85,18.73],[-175.87,18.74],[-194.81,18.83]];
const lampSites=[[-167.0,-4.85],[-189.4,-4.8]],hydrant=[-161.9,-4.88];
// Metres along the street face. The curved casting sits against the jamb
// at all four positions in the two street elevations.
const guardStations=[-5.2,5.2,24.38,30.41];
function guardSite(station){
  const scale=1/Math.hypot(1,.006),depth=.18;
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
  for(const station of guardStations){
    const [x,z]=xy(guardSite(station));
    colliders.push({name:'Pier 5 wheel guard',minX:x-.27,maxX:x+.27,minZ:z-.27,maxZ:z+.27});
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

function loadingDoor(batch,w,m,x,r){
  const spring=4.25,rise=.64,back=-.56;
  // The street photo shows a continuous painted moulding and a deep,
  // shaded reveal above the shutter. The moulding sections are estimates.
  archedBay(batch,w,m,x,r,rise,spring,11.62,-back,0);
  const profile=[[0,.015],[0,.075],[.042,.099],[.165,.099],[.19,.064],[.208,.064],[.22,.021],[.22,.004]];
  for(let i=1;i<profile.length;i++){
    const [a,da]=profile[i-1],[b,db]=profile[i];
    const at=(angle,offset,d)=>w.point(x+(r+offset)*Math.cos(angle),spring+(rise+offset)*Math.sin(angle),d);
    for(let j=0;j<24;j++){
      const t=j*Math.PI/24,u=(j+1)*Math.PI/24;
      batch.quad(m.trim,at(t,a,da),at(u,a,da),at(u,b,db),at(t,b,db));
    }
    for(const side of [-1,1]){
      const left=x+side*(r+a),right=x+side*(r+b);
      batch.quad(m.trim,w.point(left,.055,da),w.point(right,.055,db),
        w.point(right,spring,db),w.point(left,spring,da));
    }
  }
  // Folded steel laths interlock across the opening. Clip each fold to the
  // segmental head so the same profile continues around the two shoulders.
  const crown=spring+rise;
  const span=y=>r*Math.sqrt(Math.max(0,1-Math.max(0,(y-spring)/rise)**2));
  const finish=new THREE.TextureLoader().load(new URL('./textures/pier-five-shutter-finish.webp',import.meta.url).href);
  finish.colorSpace=THREE.SRGBColorSpace;
  finish.anisotropy=4;
  const [sx,,sz]=w.point(x-r,0,0);
  finish.repeat.set(1/(2*r),1/crown);
  finish.offset.x=-(sx*w.tx+sz*w.tz)/(2*r);
  m.shutter.map=finish;
  m.shutter.userData={wallTiling:true,wallBasis:[w.tx,w.tz]};
  const slats=m.shutter.clone();
  const pitch=.076;
  // When several folds fit in a pixel, shade their mean plane. Individual
  // facet normals otherwise make a moving moiré pattern across the street.
  slats.onBeforeCompile=shader=>{
    shader.uniforms.shutterNormal={value:new THREE.Vector3(-w.tz,0,w.tx)};
    shader.vertexShader=shader.vertexShader
      .replace('#include <common>','#include <common>\nvarying float shutterHeight;')
      .replace('#include <begin_vertex>','#include <begin_vertex>\nshutterHeight=position.y;');
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <common>','#include <common>\nvarying float shutterHeight;\nuniform vec3 shutterNormal;')
      .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
        float coverage=smoothstep(0.12,0.55,fwidth(shutterHeight)/${pitch});
        normal=normalize(mix(normal,mat3(viewMatrix)*shutterNormal,coverage));`);
  };
  for(let y=.095;y<crown;y+=pitch){
    const fold=[[0,.005],[.012,.024],[.055,.019],[pitch,.005]];
    for(let j=1;j<fold.length;j++){
      const [lo,d0]=fold[j-1],[hi,d1]=fold[j];
      if(y+lo>=crown)break;
      const low=y+lo,high=Math.min(y+hi,crown),a=span(low),b=span(high);
      batch.quad(slats,w.point(x-a,low,back+d0),w.point(x+a,low,back+d0),
        w.point(x+b,high,back+d1),w.point(x-b,high,back+d1));
    }
  }
  for(const side of [-1,1]){
    const jamb=x+side*r;
    batch.quad(m.reveal,w.point(jamb,.055,-.45),w.point(jamb,.055,back),
      w.point(jamb,spring,back),w.point(jamb,spring,-.45));
    const edge=x+side*(r-.045);
    w.box(m.sash,edge-.045,edge+.045,.055,spring,back-.01,back+.055);
    w.box(m.shutter,edge-.025,edge+.025,.055,spring,back+.055,back+.067);
  }
  w.box(m.sash,x-r+.07,x+r-.07,.052,.10,back-.01,back+.045);
}

function wing(batch,w,m,a,b,loading){
  const x=(a+b)/2-(loading ? .68 : 0),garage=2.90;
  if(loading){
    w.box(m.stucco,a,x-garage,.05,11.62,-.45,0);
    w.box(m.stucco,x+garage,b,.05,11.62,-.45,0);
    loadingDoor(batch,w,m,x,garage);
  }else{
    w.box(m.stucco,a,b,.05,11.62,-.45,0);
    for(const offset of [-2.37,2.37])sash(w,m,x+offset,.45,1.52,4.44,false);
  }
  for(const offset of [-2.85,-.95,.95,2.85])sash(w,m,(a+b)/2+offset,7.05,1.08,2.46,true);
  cornice(w,m,a,b);
}

// The two Embarcadero views put a deep bronze spandrel between the doors
// and the arched steel sash. The reveal depth and frame sections are estimates.
function pavilionEntrance(w,m,solid){
  const radius=4.14,spring=5.18,rise=3.98,rail=4.18,doorHead=2.52;
  const bronze=solid('#635b4f',.50),lip=solid('#827969',.46),recess=solid('#49443d',.65);
  const head=x=>spring+rise*Math.sqrt(Math.max(0,1-(x/radius)**2));
  for(let j=0;j<24;j++){
    const a=-radius*Math.cos(j*Math.PI/24),b=-radius*Math.cos((j+1)*Math.PI/24);
    m.glazing.addPanel(w,[a,b],[rail,spring+rise],{head:[head(a),head(b)],
      columns:[a/radius*5,b/radius*5],rows:[0,5],depth:-2.18,
      filter:[.58,.77,.62],interiorGlow:.045});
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
    depth:-2.07,filter:[.38,.44,.45],interiorGlow:.025});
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
  // Facade-scale plaster grain and shade under the projecting west cornice.
  const plaster=m.stucco.clone();
  const finish=new THREE.TextureLoader().load(new URL('./textures/pier-five-pavilion-stucco.webp',import.meta.url).href);
  finish.colorSpace=THREE.SRGBColorSpace;
  finish.anisotropy=4;
  finish.repeat.set(1/27,1/17.4);
  finish.offset.x=(13-front.origin[0]*front.tx-front.origin[1]*front.tz)/27;
  plaster.map=finish;
  plaster.color.set('#cdd0d6');
  plaster.userData={wallTiling:true,wallBasis:[front.tx,front.tz]};
  buildPierPavilion(batch,front,parent,{...m,stucco:plaster},5);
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
  for(const station of guardStations){
    const [x,z]=xy(guardSite(station));
    turned(batch,cast,x,z,[[.049,.30],[.063,.32],[.101,.31],[.13,.284],
      [.22,.236],[.32,.171],[.41,.135],[.51,.125],[.54,.139],
      [.598,.138],[.615,.122],[.63,.062],[.63,0]],24);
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
  curbHydrant(batch,wall,solid);
  m.glazing.finish(parent,'Pier 5 bulkhead glazing');
  streetLamp(batch,wall,m,-180.3,-29.2,9.2);
}
