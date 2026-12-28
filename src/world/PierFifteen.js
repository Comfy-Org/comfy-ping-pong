// Exploratorium frontage. Ground plan in metres from OSM 25478444, 1390720125,
// 659132373 and 405280553. Heights and setbacks are fitted to the Port's June
// 2024 street photograph (slide 18). NPS district nomination, section 7, p.133,
// records two bays per wing, the gabled pavilion and the industrial sash.
import { GroundSunMask } from './GroundSunMask.js';
import { frontagePaver, promenadeAsphalt, promenadePaving } from './PromenadePaving.js';
import {warningPanel} from './CurbWarnings.js';
import { surveyedTracks } from './ChestnutStreetcar.js';
import { corniceMoulding, vaultLining } from './PierBulkhead.js';
import { addTerraceLampColliders, buildTerraceRail } from './Pier15Terrace.js';
import { buildShadowHouse } from './ShadowHouse.js';
import { roofMembrane, buildPier15Roof, buildPier15BayEnd, pier15End } from './Pier15Roof.js';
import { buildPier15LoadingGallery } from './Pier15LoadingGallery.js';
import { allowMuseumEntrance, buildMuseumEntrance, museumEntranceZone } from './ExploratoriumEntrance.js';
import { greenStreetCurb as curb, quayCurbSection, allowPier17Front, buildPier17Front, pier17MedianPalms, pier17FrontZone } from './PierSeventeen.js';
import { addBuckyballColliders, buildBuckyball } from './Buckyball.js';
import { allowFogBridge, buildFogBridge, fogBridgeZone } from './FogBridge.js';
import { allowSeaglass, seaglassZone } from './Seaglass.js';
import { bayEndEdge, bayEndReturn, bayEndWalkReturn, northHeadWalk, pier17RailStart, harpBase, buildNorthHead, buildBayObservatory, lagoonFixtures } from './BayObservatory.js';
import * as THREE from 'three';
import { pierPoint as xy, pierCoordinates, reflectionBox } from './PierOne.js';
import { allowFootprint } from './WalkableFootprint.js';
import { StreetReflections } from './StreetReflections.js';
import { CurtainWallGlazing } from './CurtainWallGlazing.js';
import { facadeLettering } from './FacadeLettering.js';
import { turned, beam, pierGuardrail } from './WaterfrontFixtures.js';

const north=-572.18, join=-464.8;
const west=u=>-40.79-(u+466)*.0195;
const rightCorner=[-511.15,7.29],center=[-539.78,8.55],leftCorner=[-565.60,8.27];
const frontAt=u=>center[1]+(u-center[0])*(u>center[0]?-.044:.0108);
const archWidth=4.42,doorDepth=1.42;
const southEdge=[[-502.68,19.40],[-502.07,49.44],[-509.60,49.57],[-512.93,49.50],
  [-510.41,205.18],[-503.47,204.96],[-502.81,263.01]];
const apronTail=[[-518.11,58.35],[-520,48.69],[-523.67,37],[-516.04,36.89],[-516.22,19.10],[-510.25,18.61]];
const southApron=[...southEdge,...bayEndReturn,...apronTail];
// The June 2024 Port aerial shows an open mechanical court between the
// south wing and the slip. Trace the skirt in the aligned Esri view.
// The wall and navigation share these corners. Keep the quay outline.
const serviceCourt=[[-511.80,18.74],[-508.46,19.65],[-508.08,39.25],
  [-515.97,39.4],apronTail[3]];
// Run the screen back into the wing, but stop the walking surface at
// the corner of the white wall. The extra .18 m plus the shared .13 m
// footprint inset keeps the walker clear of the screen on the slip.
const courtWalk=serviceCourt.map(([u,v],i)=>{
  if(i===0)return apronTail.at(-1);
  return [u+(i<=2 ? .18 : -.18),v+(i===1 ? -.45 : i===4 ? 0 : .18)];
});
const southApronWalk=[...southEdge,...bayEndWalkReturn,...apronTail.slice(0,3),
  ...courtWalk.toReversed()];
const quay=[[join,curb(join)],[north,curb(north)],[north,16.5],[-565.7,16.5],leftCorner,
  [center[0]-archWidth,frontAt(center[0]-archWidth)],[center[0]-archWidth,center[1]+doorDepth-.16],
  [center[0]+archWidth,center[1]+doorDepth-.16],[center[0]+archWidth,frontAt(center[0]+archWidth)],
  rightCorner,[-510.25,18.61],[-502.68,19.40],[join,18.81]];
const apronEdge=[join,7.30];
// Centreline of the glass blocks in the Port slip view. Keep the two
// pours on the same cross section through the angled apron.
const lightStart=-506.1;
const lightPoint=(u,d)=>[u,4.83+.65*(u-lightStart)/(join-lightStart)+d];
const lightEdge=1.75;
const sidewalk=[[join,west(join)-2.15],[-561.09,-41.31],[-565.3,-41.9],[-565.3,-37.4],[-561.09,-36.9],[join,west(join)+2.15]];
const cross=[[-562.7,3.8],[-560.40,3.8],[-559.99,-39.45],[-562.32,-39.45]];
const island=[[-561.82,-22.04],[-556.03,-22.12],[-555.71,-21.49],[-532.82,-21.81],
  [-532.85,-23.22],[-522,-23.40],[-521.97,-22.38],[-519.42,-22.44],[-519.49,-24.99],
  [-522.02,-25.02],[-522,-24.57],[-532.9,-24.44],[-532.92,-24.77],[-555.81,-24.45],
  [-556.04,-23.4],[-561.82,-23.38]];
// The first lamp stands on the extended island in the street view.
// The two shorter lamps retain their positions on the promenade.
const loadingIslands=[[-523.60,-507.95],[-501.9,-494.3]];
const islandV=u=>curb(u)-1.08, loadingTop=.083;
const lamps=[[-522.29,islandV(-522.29),7.65,loadingTop],[-511.80,-.73,5.50,.055],[-497.86,-.18,5.69,.055]];
// The gutter and both painted edges turn together before the first
// loading island. Use the same stations through the S bend.
const cycleBend=Array.from({length:11},(_,i)=>-536+i*1.13);
const cycleShift=u=>THREE.MathUtils.smoothstep(u,-536,-524.7);
const panWidth=u=>.35+.22*cycleShift(u);
// Low faceted covers on the paved quay, estimated from the Port's two 2024 views.
const covers=[[-471.8,12.8,1.95],[-478.7,16.4,2.18],[-485.1,11.4,1.15],
  [-492.0,15.4,1.75],[-497.8,12.9,2.03]];
const pylon=[-502.41,7.95];
const headZone={id:'pier-seventeen',name:'Pier 17 · Bay walk'};
const zone={id:'pier-fifteen',name:'Pier 15 · Exploratorium'};
export const pierFifteenPalms=[[-481.17,-14.74],[-481.48,-25.35],[-512.68,-13.88]].map(xy).concat(pier17MedianPalms);

export function pierFifteenZone(x,z){
  const [u,v]=pierCoordinates(x,z);
  const forecourt=pier17FrontZone(u,v);if(forecourt)return forecourt;
  if(v>35 && v<42 && u> -571 && u< -558){
    const entry=museumEntranceZone(u,v);if(entry)return entry;
  }
  if(v>230 && v<257 && u> -583 && u< -551){
    const room=seaglassZone(u,v);if(room)return room;
  }
  if(u< -597.79 && u>=-658 && v>=255 && v<=266.1)return headZone;
  if(v<257 && u< -570){const fog=fogBridgeZone(u,v);if(fog)return fog;}
  const frontage=u>=north && u< -466 && v>=-44 && v<=263.5;
  const bayEnd=u>=-598 && u< -502 && v>=174 && v<=265;
  return frontage || bayEnd ? zone:null;
}
export function allowPierFifteen(extend,colliders){
  allowSeaglass(extend,colliders);
  allowFogBridge(extend);
  addBuckyballColliders(colliders);
  addTerraceLampColliders(colliders);
  allowPier17Front(extend,colliders);
  allowMuseumEntrance(extend,colliders);
  for(const ring of [quay,southApronWalk,northHeadWalk,sidewalk,cross,island])allowFootprint(ring.map(xy),extend,.13,.24);
  // Both quay footprints inset their common edge. The Fog Bridge
  // walk already overlaps them inland. Join the curb side on the
  // existing sidewalk too, clear of the gutter and bike lane.
  const seam=[north-1,north+1];
  allowFootprint([[seam[0],0],[seam[1],0],[seam[1],3.4],[seam[0],3.4]].map(xy),extend,.13,.24);
  allowFootprint([[-599,259],[-596.8,259],[-596.8,262.5],[-599,262.5]].map(xy),extend,.13);
  // Bridge the two paving polygons across their coincident survey edge.
  // The seam bridge must also stop short of the mechanical screen.
  allowFootprint([[-507.7,17.5],[-504,17.5],[-504,21.0],[-507.7,21.0]].map(xy),extend,.14);
  for(const [u,v,r] of [...lamps.map(([u,v])=>[u,v,.27]),[...pylon,.50],[...harpBase,.62],...lagoonFixtures,...covers.map(([u,v,r])=>[u,v,r*.78])]){
    const [x,z]=xy([u,v]);
    colliders.push({name:'Pier 15 promenade fixture',minX:x-r,maxX:x+r,minZ:z-r,maxZ:z+r});
  }
}

const archSteps=48;

// The straight-on Ellison Bronze photograph shows three bronze door
// pairs between sidelights, with an eight-light fan above. Keep the
// entire closed assembly behind the existing end of the public walk.
function westGlazing(batch,w,m,r,spring,rise,environment){
  const d=-doorDepth, head=2.93, fanBase=3.20;
  const glass=StreetReflections.tintedGlass(environment,{
    color:'#273338',reflectivity:.46,transparent:true,opacity:.61,
    side:THREE.DoubleSide,depthWrite:false
  });
  glass.forceSinglePass=true;
  const bronze=m.sash.clone();
  bronze.color.set('#64594f');
  bronze.roughness=.42;
  const lip=m.iron.clone();
  lip.color.set('#968575');
  const back=m.sash.clone();
  back.color.set('#1e2122');
  const warm=m.lamp.clone();
  warm.emissive.set('#ffce8b');
  warm.emissiveIntensity=.85;
  // Give the outer glass a real second plane to look into. The rails
  // and ceiling lights move independently of reflections at an angle.
  const rear=d-3.14;
  w.box(back,-r,r,.05,spring+rise,rear-.08,rear);
  w.box(m.reveal,-r,r,.018,.063,rear,d);
  for(const a of [-r,r-.08])w.box(back,a,a+.08,.06,spring+rise,rear,d);
  w.box(back,-r,r,4.67,4.85,rear,d-.52);
  for(let i=0;i<=6;i++){
    const x=(i-3)*1.02;
    w.box(bronze,x-.052,x+.052,.06,3.2,rear,rear+.19);
  }
  for(const z of [rear+.32,rear+1.40,rear+2.43]){
    w.box(m.iron,-r,r,4.51,4.67,z,z+.10);
    for(const x of [-2.08,0,2.08])w.box(warm,x-.15,x+.15,4.42,4.51,z-.11,z+.13);
  }
  // Follow the masonry stations exactly. The head narrows around the
  // bronze frame, but the full-width dressed threshold remains clear.
  const clear=r-.29, lift=rise-.29;
  const at=(i,offset,z)=>{
    const t=i*Math.PI/archSteps;
    return w.point((clear+offset)*Math.cos(t),spring+(lift+offset)*Math.sin(t),z);
  };
  for(let i=0;i<archSteps;i++){
    batch.triangle(glass,w.point(0,spring,d),at(i,0,d),at(i+1,0,d));
    batch.quad(bronze,at(i,0,d+.08),at(i+1,0,d+.08),at(i+1,.29,d+.08),at(i,.29,d+.08));
    batch.quad(m.sash,at(i,0,d+.08),at(i+1,0,d+.08),at(i+1,0,d-.03),at(i,0,d-.03));
  }
  for(const a of [-r,clear])w.box(bronze,a,a+.29,.06,spring,d-.08,d+.08);
  w.panel(glass,-clear,clear,fanBase,spring,d);
  for(let i=-3;i<=3;i++){
    const x=clear*i/4;
    w.box(m.sash,x-.024,x+.024,fanBase,spring+lift*Math.sqrt(1-(x/clear)**2),d-.02,d+.078);
  }
  const rail=1.24,span=clear*Math.sqrt(1-(rail/lift)**2);
  w.box(m.sash,-span,span,spring+rail-.025,spring+rail+.025,d-.02,d+.078);
  w.box(bronze,-clear,clear,head,fanBase,d-.11,d+.14);
  w.box(lip,-clear,clear,fanBase-.045,fanBase,d+.14,d+.17);
  w.box(m.bevel,-r,r,.05,.068,d-.07,d+.20);
  const leaf=1.02;
  w.panel(glass,-clear,clear,.068,head,d);
  for(const x of [-3*leaf,3*leaf])w.box(bronze,x-.082,x+.082,.068,head,d-.09,d+.10);
  for(let i=-3;i<3;i++){
    const a=i*leaf,b=a+leaf;
    for(const x of [a,b-.064])w.box(bronze,x,x+.064,.068,head,d-.07,d+.07);
    w.box(bronze,a+.064,b-.064,.068,.29,d-.065,d+.06);
    w.box(bronze,a+.064,b-.064,head-.15,head,d-.065,d+.06);
    w.box(lip,a+.064,b-.064,1.04,1.091,d+.044,d+.107);
  }
}

// The Port's June 2024 west view shows a battered face under each shoulder
// and recessed panels in the base. The taper and moulding depths are estimates.
function portalPier(batch,w,m,x){
  // Sweep the flared feet separately so the recessed panel stays open.
  // Heights, half widths and projections follow the street photograph.
  function cast(mid,profile){
    const ring=([y,r,d])=>[w.point(mid-r,y,0),w.point(mid-r,y,d),
      w.point(mid+r,y,d),w.point(mid+r,y,0)];
    let a=ring(profile[0]);
    batch.quad(m.reveal,...a);
    for(const row of profile.slice(1)){
      const b=ring(row);
      for(let j=0;j<3;j++)batch.quad(row[3],a[j],a[j+1],b[j+1],b[j]);
      a=b;
    }
    batch.quad(m.bevel,...a);
  }
  for(const side of [-1,1]){
    cast(x+side*1.08,[
      [.055,.54,.56],[.22,.54,.56,m.bevel],[.31,.49,.52,m.trim],
      [.76,.49,.52,m.stucco],[.86,.44,.42,m.trim],[.92,.44,.42,m.reveal],
      [.98,.50,.52,m.bevel],[1.46,.50,.52,m.stucco],[1.56,.46,.45,m.trim],
    ]);
  }
  // Recess the narrow service doors inside the battered bases.
  // Each jamb sits behind the two outer shoulders of the plinth.
  w.box(m.bevel,x-.62,x+.62,.055,2.26,0,.21);
  w.box(m.sash,x-.51,x+.51,.088,2.10,.21,.24);
  for(const u of [x-.50,x+.42])w.box(m.door,u,u+.08,.10,2.09,.24,.30);
  for(const [a,b] of [[.10,.24],[.66,.86],[1.91,2.09]])
    w.box(m.door,x-.42,x+.42,a,b,.24,.30);
  w.box(m.iron,x-.022,x+.022,.86,1.91,.24,.28);
  w.box(m.iron,x-.42,x+.42,1.35,1.39,.24,.28);
  for(const side of [-1,1]){
    const u=x+side*1.055;
    w.box(m.stucco,u-.51,u+.51,1.56,1.83,0,.54);
    w.box(m.bevel,u-.47,u+.47,1.83,1.92,0,.46);
    w.box(m.stucco,u-.47,u+.47,1.92,2.23,0,.39);
  }
  cast(x,[
    [2.23,1.49,.39],[2.34,1.43,.37,m.trim],[2.47,1.39,.31,m.bevel],
    [10.64,1.26,.105,m.stucco],[10.78,1.31,.19,m.bevel],[10.89,1.31,.19,m.trim],
  ]);
}

// Four window finishes in one atlas. The Port photograph shows a blue
// display between dark optical exhibits and pale light through the returns.
// These are original, unlettered light studies, painted behind the steel.
const windowTiles=['clear','prism','blue','frost'];
function windowFinishes(){
  const canvas=document.createElement('canvas');
  canvas.width=1024;canvas.height=384;
  const ctx=canvas.getContext('2d');
  for(const [index,kind] of windowTiles.entries()){
    ctx.save();
    ctx.translate(index*256,0);
    ctx.beginPath();ctx.rect(0,0,256,384);ctx.clip();
    const wash=ctx.createLinearGradient(0,0,0,384);
    wash.addColorStop(0,'rgba(6,11,22,.88)');
    wash.addColorStop(.24,'rgba(15,26,33,.25)');
    wash.addColorStop(.86,kind==='frost'?'rgba(152,167,162,.53)':'rgba(116,125,121,.28)');
    wash.addColorStop(1,'rgba(29,39,44,.44)');
    ctx.fillStyle=wash;ctx.fillRect(0,0,256,384);
    if(kind==='prism' || kind==='blue'){
      ctx.fillStyle=kind==='blue'?'rgba(9,73,136,.79)':'rgba(12,11,26,.85)';
      ctx.fillRect(0,76,256,231);
      const glow=ctx.createRadialGradient(130,170,6,130,170,118);
      glow.addColorStop(0,kind==='blue'?'#3095c2':'#332040');
      glow.addColorStop(1,'transparent');
      ctx.fillStyle=glow;ctx.fillRect(0,76,256,231);
      ctx.lineWidth=1.45;
      for(let i=0;i<38;i++){
        const t=i/37;
        ctx.strokeStyle=kind==='blue'?'rgba(117,206,239,.22)':`hsla(${196+202*t},62%,60%,.46)`;
        ctx.beginPath();
        ctx.ellipse(128,166,70-29*t,17+60*t,Math.PI*t,0,Math.PI*2);
        ctx.stroke();
      }
    }
    // The opaque displays sit behind the middle three rows of sash.
    // Leave the transom and lower wired glass translucent.
    for(const y of [0,307]){
      const pane=ctx.createLinearGradient(0,y,0,y+77);
      pane.addColorStop(0,'rgba(18,29,34,.40)');
      pane.addColorStop(1,'rgba(151,167,158,.19)');
      ctx.fillStyle=pane;ctx.fillRect(0,y,256,77);
      ctx.fillStyle='rgba(12,25,30,.09)';
      for(let x=0;x<256;x+=4)ctx.fillRect(x,y,1,77);
    }
    const shade=ctx.createLinearGradient(0,0,256,0);
    for(const [x,alpha] of [[0,.81],[.11,0],[.89,0],[1,.81]])shade.addColorStop(x,`rgba(6,10,16,${alpha})`);
    ctx.fillStyle=shade;ctx.fillRect(0,0,256,384);
    ctx.restore();
  }
  const map=new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;
  return map;
}

// The Port street elevation shows successive setbacks all the way
// through the arch. Sweep one stepped section down to the pavement on
// both sides, keeping its innermost face outside the surveyed exit.
function exitArch(batch,w,m,r,spring,rise,shoulder){
  const lining=vaultLining(w,doorDepth,[[0,'#dedcdb'],[.32,'#a29fa5'],[.72,'#57525c'],[1,'#242332']]);
  const section=[[1.02,0],[1.02,.21],[.92,.34],[.47,.34],[.38,.19],[.38,-.22],
    [.29,-.22],[.24,-.30],[.24,-.54],[.12,-.54],[.08,-.61],[.08,-.91],[0,-.91],[0,-doorDepth]];
  const finishes=[m.reveal,m.bevel,m.trim,m.bevel,lining,m.bevel,m.reveal,
    lining,m.bevel,m.reveal,lining,m.reveal,lining];
  const profile=(cos,sin,y)=>section.map(([offset,d])=>
    w.point((r+offset)*cos,y+(rise+offset)*sin,d));
  let last=profile(1,0,.05);
  function sweep(next){
    for(let j=0;j<finishes.length;j++)batch.quad(finishes[j],last[j],last[j+1],next[j+1],next[j]);
    last=next;
  }
  for(let i=0;i<=archSteps;i++){
    const t=i*Math.PI/archSteps;
    const next=profile(Math.cos(t),Math.sin(t),spring);
    // Share the contour between the spandrel and the moulding.
    if(i){
      const a=last[0],b=next[0];
      batch.quad(m.stucco,a,b,[b[0],shoulder,b[2]],[a[0],shoulder,a[2]]);
    }
    sweep(next);
  }
  sweep(profile(-1,0,.05));
}

// Project the same cross section around each skew corner of a wall.
function wallCourses(batch,wall,path,endMaterial){
  const edges=path.slice(1).map((p,i)=>wall(xy(path[i]),xy(p)));
  const sections=path.map((p,i)=>{
    const a=edges[i-1]??edges[0],b=edges[i]??a;
    const scale=1/(1+a.tx*b.tx+a.tz*b.tz);
    const [x,z]=xy(p);
    return (y,d)=>[x-d*(a.tz+b.tz)*scale,y,z+d*(a.tx+b.tx)*scale];
  });
  function course(profile,run=sections) {
    const rings=run.map(point=>profile.map(([y,d])=>point(y,d)));
    for(let i=1;i<rings.length;i++){
      const a=rings[i-1],b=rings[i];
      for(let j=1;j<profile.length;j++)
        batch.quad(profile[j][2],a[j-1],b[j-1],b[j],a[j]);
    }
    for(const end of [rings[0],rings.at(-1)])
      for(let j=2;j<end.length;j++)batch.triangle(endMaterial,end[0],end[j-1],end[j]);
  }
  return {edges,sections,course};
}

// Recessed wall fields in the Port's street view. Register the shade
// with the actual width of each bay, including both shorter returns.
// The exterior piers and projecting courses retain their lighter plaster.
function wingFinish(plaster){
  const canvas=document.createElement('canvas');
  canvas.width=640;canvas.height=512;
  const ctx=canvas.getContext('2d');
  const wash=ctx.createLinearGradient(0,0,0,512);
  for(const [height,tone] of [[8,'#777781'],[7.78,'#96959f'],[7.36,'#eeeef1'],
    [6.7,'#ffffff'],[5.22,'#f4f4f7'],[5.04,'#babac1'],[4.80,'#eeeef1'],
    [4.4,'#ffffff'],[1.1,'#eeeeef'],[.78,'#bcbcc0'],[0,'#aaa9a7']])
    wash.addColorStop(1-height/8,tone);
  ctx.fillStyle=wash;ctx.fillRect(0,0,640,512);
  // Each repeat is one recessed field. Shade the inner arrises and
  // the deep head below the overhang without darkening the piers.
  const shade=ctx.createLinearGradient(0,0,640,0);
  for(const [u,a] of [[0,.33],[.075,.24],[.13,.025],[.23,0],[.81,0],[.91,.08],[1,.28]])
    shade.addColorStop(u,`rgba(36,37,49,${a})`);
  ctx.fillStyle=shade;ctx.fillRect(0,0,640,512);
  // Faint form joints in the solid band above the tall windows.
  for(const y of [4.15,4.91]){
    ctx.fillStyle='rgba(63,65,80,.19)';ctx.fillRect(0,(8-y)*64,640,1.6);
    ctx.fillStyle='rgba(255,255,255,.65)';ctx.fillRect(0,(8-y)*64+1.6,640,1);
  }
  ctx.fillStyle='rgba(78,75,70,.075)';
  let seed=1531;
  for(let i=0;i<19000;i++){
    seed=(Math.imul(1664525,seed)+1013904223)>>>0;
    ctx.fillRect((seed&65535)*640/65536,(seed>>>16)/128,1.7,1.7);
  }
  const map=new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace;map.wrapS=THREE.RepeatWrapping;map.anisotropy=4;
  return (w,pitch)=>{
    const mat=plaster.clone(),texture=map.clone();
    texture.repeat.set(1/pitch,1/8);
    texture.offset.x=-(w.tx*w.origin[0]+w.tz*w.origin[1])/pitch;
    mat.userData.wallBasis=[w.tx,w.tz];
    mat.map=mat.emissiveMap=texture;
    return mat;
  };
}

// Dress the pavilion in the same pale plaster as the wings. The
// survey photo shows staggered form joints and deep shade just below
// the raking cornice. Dimensions are estimates in local metres.
function pavilionFinish(plaster,front){
  const stone=plaster.clone();
  stone.onBeforeCompile=shader=>{
    shader.uniforms.portalFrame={value:new THREE.Vector4(...front.origin,front.tx,front.tz)};
    shader.vertexShader='uniform vec4 portalFrame; varying vec2 portalPos;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>',`#include <begin_vertex>
        portalPos=vec2(dot(position.xz-portalFrame.xy,portalFrame.zw),position.y);`);
    shader.fragmentShader='varying vec2 portalPos;\n'+shader.fragmentShader.replace(
      '#include <opaque_fragment>',`
        float y=portalPos.y, x=abs(portalPos.x);
        float course=y/.62;
        float u=portalPos.x/1.58+.5*mod(floor(course),2.);
        vec2 joint=abs(fract(vec2(u,course)+.5)-.5)*vec2(1.58,.62);
        float dist=min(joint.x,joint.y);
        float aa=clamp(fwidth(y)+fwidth(portalPos.x),.006,.2);
        float seam=(1.-smoothstep(0.,aa,dist))*.009/aa;
        float eave=10.72+max(0.,4.65-x)*.42;
        float shade=smoothstep(eave-.53,eave+.07,y)*(1.-smoothstep(eave+.08,eave+.47,y));
        outgoingLight*=vec3(1.04,1.005,.97)*(1.-.17*seam)*(1.-.50*shade);
        #include <opaque_fragment>`);
  };
  return stone;
}

function renderBulkhead(batch,wall,parent,m,buildings,project){
  const glass=new CurtainWallGlazing(buildings.filter(b=>!b.part && b.p.length).filter(b=>{
    const [u,v]=pierCoordinates(...project(b.p[0]));return v<0 && Math.hypot(u-center[0],v)<190;
  }).map(b=>reflectionBox(b.p.map(project),b.h)),{steelSash:true,backingMap:windowFinishes()});
  const front=wall(xy(center),xy([center[0]+1,center[1]]));
  // Project diagonally in pier coordinates so both near-perpendicular
  // wing faces get the same plaster scale without a seam at the corner.
  const plaster=m.stucco.clone();
  const finish=new THREE.TextureLoader().load(new URL('./textures/pier-35-wing-plaster.webp',import.meta.url).href);
  finish.wrapS=finish.wrapT=THREE.RepeatWrapping;finish.colorSpace=THREE.SRGBColorSpace;
  // Keep the weathered bottom of the plaster at street level only.
  finish.repeat.set(1/8.8,1/15);finish.anisotropy=4;
  plaster.map=plaster.emissiveMap=finish;
  plaster.color.set('#c5c6cb');plaster.emissiveIntensity=.39;
  plaster.userData={wallTiling:true,wallBasis:[front.tx-front.tz,front.tz+front.tx]};
  const bevel=m.trim.clone();bevel.color.set('#bbbcb8');
  const trim=m.trim.clone();trim.color.set('#dbdadd');trim.emissiveIntensity=.13;
  m={...m,stucco:plaster,bevel,trim};
  const wingSkin=wingFinish(m.stucco);
  const joint=m.bevel.clone();joint.color.set('#91939a');
  // The district survey gives 25 lights below and nine above. Keep the
  // glass cell boundaries under the steel, including the heavier cross rail.
  // Frame widths, reveal depths and sill profiles are photographic estimates.
  // Port slides 17–18. The two floors share a recessed plane behind
  // the corner piers. The larger lower lights sit deeper in the wall.
  const field=-.105,back=-.68;
  const lowerRow={lo:.97,hi:4.12,count:3,bars:5,step:.254,span:.177,depth:.62};
  const upperRow={lo:5.22,hi:7.38,count:4,bars:3,step:.198,span:.115,depth:.54};
  function windowRow(w,bays,row,lining,skin){
    const {lo,hi,count,bars,step,span,depth}=row;
    const upper=lo===upperRow.lo,side=bays===1;
    // The short north return compresses the bays. Limit the width on
    // the longer south face so the plaster jambs keep their full depth.
    const pitch=w.length/bays, module=Math.min(pitch,10.7);
    // The south elevation has a wider bank of industrial sash.
    const scale=side && pitch>10 ? 1.06 : 1;
    const spacing=module*step*scale,width=module*span*scale;
    const finishes=side?['prism','blue','prism']:['clear','blue','prism'];
    // Keep the jambs open for the graded reveal. The continuous
    // courses above and below already close the horizontal faces.
    function infill(a,b){
      w.panel(skin,a,b,lo,hi,field);
      w.panel(m.stucco,a,b,lo,hi,back);
    }
    let last=0;
    for(let i=0;i<bays*count;i++){
      const col=i%count,mid=(Math.floor(i/count)+.5)*pitch;
      const at=mid+(col-(count-1)/2)*spacing;
      const a=at-width/2,b=at+width/2;
      infill(last,a);
      w.panel(m.sash,a,b,lo,hi,back);
      // Splay the opening slightly before the straight return to the
      // steel frame. Sweep the head across the same two sections.
      const throat=.055,lip=field-.095;
      for(const [x,dx] of [[a,throat],[b,-throat]]){
        const arris=(u,d)=>[w.point(u,lo,d),w.point(u,hi,d)];
        const [bottom,top]=arris(x+dx,lip);
        batch.quad(m.bevel,...arris(x,field),top,bottom);
        batch.quad(lining,bottom,top,w.point(x+dx,hi,back),w.point(x+dx,lo,back));
      }
      const headAt=(x,d)=>w.point(x,hi-.008,d);
      const l=a+throat,r=b-throat;
      batch.quad(m.reveal,headAt(a,field),headAt(b,field),headAt(r,lip),headAt(l,lip));
      batch.quad(m.shadow,headAt(l,lip),headAt(r,lip),headAt(r,back),headAt(l,back));
      const left=l+.049,right=r-.049,base=lo+.07,head=hi-.07;
      for(const [x0,x1] of [[l,left],[right,r]])w.box(m.sash,x0,x1,lo,hi,back,-depth+.09);
      for(const [y0,y1] of [[lo,base],[head,hi]])w.box(m.sash,left,right,y0,y1,back,-depth+.09);
      const display=!side && i<count ? count-1-col : col;
      const finish=row.finish ?? (upper?(side?'frost':'clear'):finishes[display]);
      const tile=windowTiles.indexOf(finish);
      const across=row.across ?? bars;
      const start=i*across;
      glass.addPanel(w,[left,right],[base,head],{columns:[start,start+across],rows:[0,bars],
        depth:-depth,filter:upper && !side?[.52,.58,.63]:[.84,.90,.92],
        backingRect:[(tile+.01)/4,0,(tile+.99)/4,1]});
      for(let j=1;j<across;j++){
        const x=left+(right-left)*j/across;
        const r=j===across/2 ? .046 : .014;
        w.box(m.sash,x-r,x+r,base,head,-depth,-depth+3*r);
      }
      for(let j=1;j<bars;j++){
        const y=base+(head-base)*j/bars;
        const rail=j===bars-1;
        const half=rail ? .028 : .015;
        w.box(m.sash,left,right,y-half,y+half,-depth,-depth+(rail ? .075 : .051));
      }
      // Lower sills project individually. The upper row shares a belt course.
      if(!upper){
        batch.quad(m.trim,w.point(a,lo+.01,-depth+.06),w.point(b,lo+.01,-depth+.06),
          w.point(b,lo-.032,.042),w.point(a,lo-.032,.042));
        w.box(m.bevel,a-.018,b+.018,lo-.092,lo-.032,field-.01,.042);
      }
      last=b;
    }
    infill(last,w.length);
  }
  const fields=[];
  const half=8.47,shoulder=10.54,spring=4.03,rise=4.09;
  // The Port street and south apron views show the same heavy shadow
  // band around both corners. Intersect adjacent offset lines at each
  // turn so the courses meet even where the surveyed walls aren't square.
  function wing(path, streetIndex) {
    const {edges,sections,course}=wallCourses(batch,wall,path,m.bevel);
    for(const [i,w] of edges.entries()){
      // The service return terminates at the lower shed roof.
      if(i===2){
        w.box(m.stucco,0,w.length,7.42,8.69,-.28,0);
        continue;
      }
      const bays=i===streetIndex?2:1;
      const pitch=w.length/bays,skin=wingSkin(w,pitch);
      fields.push(skin);
      for(const [lo,hi] of [[.04,lowerRow.lo],[lowerRow.hi,upperRow.lo],[upperRow.hi,7.79]])
        w.box(skin,0,w.length,lo,hi,back,field);
      w.box(m.stucco,0,w.length,7.79,8.52,back,0);
      const lining=vaultLining(w,-back,[[0,'#dddde0'],[.36,'#b5b4ba'],[.86,'#50515b'],[1,'#272934']]);
      // The museum's bridge view shows a single deep shop window
      // below two high lights on the short wall facing the plaza.
      const plaza=i===0 && streetIndex===1;
      const lower=plaza ? {...lowerRow,count:1,span:.63,across:8,depth:.65,finish:'clear'} : lowerRow;
      const upper=plaza ? {...upperRow,count:2,span:.20,step:.415,finish:'clear'} : upperRow;
      windowRow(w,bays,lower,lining,skin);
      windowRow(w,bays,upper,lining,skin);
      // Stop each projecting sill at the inside of its piers. A
      // narrower return keeps the short plaza wall clear of the sash.
      const pier=Math.min(.66,.076*pitch);
      for(let j=0;j<bays;j++){
        const ends=[j*pitch+pier,(j+1)*pitch-pier].map(x=>(y,d)=>w.point(x,y,d));
        course([[5.04,field-.01],[5.04,.045,m.reveal],[5.09,.15,m.bevel],
          [5.17,.15,m.trim],[upperRow.lo,field-.01,m.trim]],ends);
      }
      // Mitred concrete returns around the surveyed corners. The
      // recessed fields terminate behind the shoulders of these piers.
      for(let j=0;j<=bays;j++){
        const x=j*pitch,a=Math.max(0,x-pier),b=Math.min(w.length,x+pier);
        const start=j===0?sections[i]:(y,d)=>w.point(a,y,d);
        const end=j===bays?sections[i+1]:(y,d)=>w.point(b,y,d);
        const face=(mat,lo,hi)=>batch.quad(mat,start(lo,.075),end(lo,.075),end(hi,.075),start(hi,.075));
        for(const edge of [start,end])
          batch.quad(m.bevel,edge(.14,back),edge(7.91,back),edge(7.91,.075),edge(.14,.075));
        let low=.14;
        for(let y=.93;y<7.78;y+=.78){
          face(m.stucco,low,y);
          face(joint,y,y+.012);
          face(m.trim,y+.012,y+.024);
          low=y+.024;
        }
        face(m.stucco,low,7.91);
      }
    }
    // The plinth and belt stop at the last window. Only the upper
    // coping continues over the recessed service elevation.
    const windowRun=sections.slice(0,3);
    course([[.036,back],[.036,.18,m.shadow],[.15,.18,m.reveal],
      [.19,.15,m.bevel],[.78,.15,m.stucco],[.86,.115,m.trim],[.86,field-.01,m.bevel]],windowRun);
    // A broad soffit below the thin cap folds back into the flat roof.
    course([[7.79,field],[7.79,.105,m.reveal],[7.87,.105,m.bevel],
      [7.91,.18,m.trim],[7.99,.18,m.trim],[8.04,.34,m.reveal],
      [8.12,.34,m.bevel],[8.14,.50,m.shadow],[8.24,.50,m.trim],
      [8.29,.24,m.bevel],[8.57,.24,m.stucco],[8.62,.29,m.trim],
      [8.70,.29,m.trim],[8.73,.025,m.bevel],[8.87,.025,m.stucco],
      [8.92,.075,m.trim],[8.92,-.32,m.trim],[8.51,-.32,m.bevel]]);
  }
  const northJamb=center[0]-half,southJamb=center[0]+half;
  wing([[-565.62,15.47],leftCorner,[northJamb,frontAt(northJamb)]],1);
  wing([[southJamb,frontAt(southJamb)],rightCorner,[-510.25,18.61],[-516.22,19.10]],0);
  for(const outline of [[leftCorner,[-548.25,8.45],[-548.25,16],[-564.31,15.49],[-565.62,15.47]],
    [[-531.31,8.18],rightCorner,[-510.25,18.61],[-516.22,19.10],[-531.31,18.9]]]){
    batch.floor(m.membrane,outline.map(xy),8.51);
  }
  // In the Port street view the shoulder returns about half the depth
  // of the wing. The lower roof continues behind this raised parapet.
  const pavilionDepth=3.65;
  m={...m,stucco:pavilionFinish(plaster,front)};
  const shoulderCap=11.62;
  front.box(m.stucco,-half,half,10.15,shoulder,-pavilionDepth,-.07);
  // The raised monitor runs up to this wall from Pier15Roof.
  front.box(m.stucco,-half,half,8.50,10.15,-pavilionDepth,-pavilionDepth+.12);
  // The sidewalk follows the angled wings, while the portal is square
  // to the pier axis. Close the wedge beneath each jamb and plinth.
  front.box(m.shadow,-half,half,-.12,.049,-doorDepth-.15,.46);
  const r=archWidth;
  exitArch(batch,front,m,r,spring,rise,shoulder);
  for(const side of [-1,1]){
    const interval=(a,b)=>side<0?[-b,-a]:[a,b];
    front.box(m.stucco,...interval(r+1.02,half),.04,shoulder,-pavilionDepth,0);
    front.box(m.stucco,...interval(r,half),.04,8.50,-6.94,-pavilionDepth);
    const x=side*6.63;
    portalPier(batch,front,m,x);
    // In the frontal view the unlettered banners are seen edge-on.
    for(const y of [2.96,6.92])front.box(m.iron,x-.042,x+.042,y,y+.073,.12,1.31);
    batch.quad(m.banner,front.point(x,3.03,.39),front.point(x,3.03,1.26),
      front.point(x,6.92,1.26),front.point(x,6.92,.39));
  }
  // Behind the raking cornice the centre steps back and up, while
  // the two square shoulders have independent flat caps. Depths and
  // heights above the coping are estimated from the Port oblique view.
  // Each station gives the transverse offset, front and rear heights.
  const right=[[.86,13.26,13.28],[.90,13.02,13.12],[5.38,11.31,11.39],
    [5.48,shoulderCap,shoulderCap],[half,shoulderCap,shoulderCap]];
  const crest=[...right.map(([x,h,k])=>[-x,h,k]).reverse(),...right];
  for(let i=1;i<crest.length;i++){
    const [a,h,leftBack]=crest[i-1],[b,k,rightBack]=crest[i];
    const course=(left,right,depth)=>[front.point(a,left,depth),front.point(b,right,depth)];
    const face=course(h,k,0),coping=course(h,k,-.35);
    const back=course(leftBack,rightBack,-pavilionDepth);
    const step=course(leftBack,rightBack,-.35);
    batch.quad(m.stucco,...course(shoulder,shoulder,0),face[1],face[0]);
    batch.quad(m.trim,...face,coping[1],coping[0]);
    if(h!==leftBack && k!==rightBack)batch.quad(m.bevel,...coping,step[1],step[0]);
    else if(h!==leftBack)batch.triangle(m.bevel,...coping,step[0]);
    else if(k!==rightBack)batch.triangle(m.bevel,...coping,step[1]);
    batch.quad(m.roof,...step,back[1],back[0]);
    batch.quad(m.stucco,...course(shoulder,shoulder,-pavilionDepth),back[1],back[0]);
  }
  for(const side of [-1,1]){
    const x=side*6.94;
    front.box(m.stucco,x-1.41,x+1.41,11.60,11.86,-pavilionDepth+.14,-.38);
    front.box(m.trim,x-1.46,x+1.46,11.86,11.94,-pavilionDepth+.09,-.33);
  }
  front.box(m.stucco,-.89,.89,13.10,13.37,-pavilionDepth+.12,-.42);
  front.box(m.trim,-.94,.94,13.37,13.45,-pavilionDepth+.07,-.37);
  const profile=[[-.88,-.01],[-.88,.13],[-.81,.17],[-.76,.30],[-.67,.30],[-.61,.42],
    [-.46,.42],[-.41,.19],[-.10,.19],[-.075,.27],[.04,.27],[.04,-.04]];
  const courses=[m.stucco,m.bevel,m.reveal,m.bevel,m.reveal,m.trim,m.bevel,m.stucco,m.bevel,m.trim,m.trim,m.stucco];
  // Mitre the front course into each return by extending each
  // projecting step by its own depth on both faces of the corner.
  const rim={point:(u,y,d)=>front.point(Math.abs(u)===half ? u+Math.sign(u)*Math.max(0,d) : u,y,d)};
  corniceMoulding(batch,rim,crest,profile,courses);
  for(const x of [-half,half]){
    front.box(m.stucco,x-.04,x+.04,shoulder,shoulderCap,-pavilionDepth,0);
    const ends=[0,-pavilionDepth].map(d=>{
      const [wx,,wz]=front.point(x,0,d);return [wx,wz];
    });
    if(x<0)ends.reverse();
    const flank=wall(...ends);
    const corner=x<0 ? flank.length : 0;
    const turn={point:(u,y,d)=>flank.point(u===corner ? u-Math.sign(x)*Math.max(0,d) : u,y,d)};
    corniceMoulding(batch,turn,[[0,shoulderCap],[flank.length,shoulderCap]],profile,courses);
  }
  {
    const crown=spring+rise;
    const key=[[-.415,crown+.07],[.415,crown+.07],[.55,crown+1.35],[-.55,crown+1.35]];
    const face=key.map(([x,y])=>front.point(x,y,.48));
    batch.quad(m.trim,...face);
    for(let i=0;i<4;i++){
      const j=(i+1)%4;
      batch.quad(m.bevel,face[i],face[j],front.point(...key[j],.07),front.point(...key[i],.07));
    }
  }
  facadeLettering(parent,front,'· PIER · 15 ·',0,10.25,.18,4.30,.92,'#403f43');
  const [fx,,fz]=front.point(0,0,-2.45);
  turned(batch,m.iron,fx,fz,[[13.16,.065],[19.64,.04],[19.72,.069]],10);
  const flag=(t,y)=>front.point(t*.9,19.58-.43*t-y*.75,-2.45+.12*Math.sin(8*t+y));
  for(let i=0;i<9;i++)for(let j=0;j<7;j++){
    const a=i/9,b=(i+1)/9,lo=j/7,hi=(j+1)/7;
    const cloth=i<4 && j<4?m.navy:j%2?m.trim:m.red;
    batch.quad(cloth,flag(a,lo),flag(b,lo),flag(b,hi),flag(a,hi));
  }
  const [x,z]=front.origin;
  const nearby=buildings.filter(b=>!b.part && b.p?.length && b.p.some(p=>{
    const [a,c]=project(p);
    return Math.hypot(a-x,c-z)<245;
  }));
  const reflections=new StreetReflections({buildings:nearby},project,
    {street:{position:{x,y:3.3,z},exclude:[25478444]}});
  westGlazing(batch,front,m,r,spring,rise,reflections.environment('street'));
  glass.finish(parent,'Pier 15 recessed industrial sash');

  // Bake just this elevation before the shed and apron join the batch.
  // Include the recessed glass in the apron shadow at the door plane.
  const pane=(x,y)=>front.point(x,y,-doorDepth);
  const inset=[pane(-r,0),pane(r,0),pane(r,spring),pane(-r,0),pane(r,spring),pane(-r,spring)].flat();
  const casters=[plaster,...fields,m.stucco,trim,bevel,m.sash,m.roof].map(mat=>[batch.parts.get(mat),'#fff']);
  const scale=16, sun=[-.60,-.44];
  const shade=GroundSunMask.fromTriangles([...casters,[inset,'#fff']],{
    origin:xy([-579,-2]),axisU:[front.tx,front.tz],axisV:[front.tz,-front.tx],
    size:[116,54],referenceHeight:.055,throwPerMetre:sun,shade:[.53,.59,.67]
  },scale);
  quayShadows(shade.uniforms.sunMask.value.image,scale,sun);
  return shade;
}

// The Port's aerial shows pale translucent infill below the shaded
// transoms. Bake the falloff once, leaving water reflections to the sash.
function freightBacking(){
  const canvas=document.createElement('canvas');
  canvas.width=128;canvas.height=256;
  const ctx=canvas.getContext('2d');
  const wash=ctx.createLinearGradient(0,0,0,256);
  for(const [y,tone] of [[0,'#203a39'],[.21,'#658d85'],[.25,'#395952'],
    [.38,'#93b5a7'],[.68,'#adc5b3'],[.95,'#729185'],[1,'#43544f']])
    wash.addColorStop(y,tone);
  ctx.globalAlpha=.58;ctx.fillStyle=wash;ctx.fillRect(0,0,128,256);
  ctx.globalAlpha=1;
  const edge=ctx.createLinearGradient(0,0,128,0);
  for(const [t,alpha] of [[0,.75],[.08,.17],[.45,0],[.92,.09],[1,.65]])
    edge.addColorStop(t,'rgba(19,34,33,'+alpha+')');
  ctx.fillStyle=edge;ctx.fillRect(0,0,128,256);
  const map=new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace;
  return map;
}

// The Port's June 2024 slip and aerial views show scored precast panels,
// paired high lights and green glazed freight doors. Section 7, p. 132 of
// the historic district nomination identifies the gabled monitor and sash.
// Heights, recesses and the PV maintenance aisles are photographic estimates.
function southShedWall(w, m, glazing, kind) {
  const freight=kind==='freight',service=kind==='service',shutter=kind==='shutter';
  // Three high lights on the long olive wall and three across the splay.
  const count=shutter ? 1 : Math.max(1,Math.round(w.length/(freight ? 11.8 : service ? 5.9 : 4.15)));
  const pitch = w.length / count;
  function light(left, right, sill, head, columns, rows, tint) {
    w.box(m.sash, left, right, sill, head, -.24, -.19);
    glazing.addPanel(w, [left + .045, right - .045], [sill + .045, head - .045], {
      columns: [0, columns], rows: [0, rows], depth: -.18, filter: tint,
      backingRect:freight ? [0,.23,1,.67] : undefined,
    });
    for (let col = 1; col < columns; col++) {
      const x = left + (right - left) * col / columns;
      w.panel(m.sash, x - .022, x + .022, sill, head, -.13);
    }
    for (let row = 1; row < rows; row++) {
      const y = sill + (head - sill) * row / rows;
      w.panel(m.sash, left, right, y - .025, y + .025, -.13);
    }
    w.box(m.roof, left - .035, right + .035, sill - .075, sill, -.19, .045);
  }
  for (let bay = 0; bay < count; bay++) {
    const a = bay * pitch, b = a + pitch, mid = (a + b) / 2;
    // The three service lights sit high under the olive coping.
    // The bank over the shutter is narrower and shaded by the return.
    const sill = service ? 5.14 : 5.03, head = sill + (shutter ? .72 : .9);
    const face=freight && bay%3===1 ? m.patch : m.precast;
    // Narrow shadow joints remain visible in the oblique view down the slip.
    w.panel(m.sash, a-.002, b+.002, .055, 7.45, freight ? -.42 : -.26);
    if(bay)w.box(m.reveal,a-.023,a+.023,.38,7.42,-.05,-.018);
    const panel = (left, right, lo, hi) => w.box(face, left, right, lo, hi, freight ? -.41 : -.245, 0);
    panel(a + .022, b - .022, head, 7.47);
    const lights=shutter ? 3 : freight ? 4 : 1;
    for (let i = 0; i < lights; i++) {
      const l = a + i * pitch / lights, r = a + (i + 1) * pitch / lights;
      const margin = (r - l) * (service ? .30 : .14);
      panel(i===0 ? l+.022 : l, l+margin, sill, head);
      panel(r-margin, i===lights-1 ? r-.022 : r, sill, head);
      light(l + margin, r - margin, sill, head, service ? 5 : 4, 2,
        service ? [.94,1.04,.92] : shutter ? [.60,.63,.59] : [1.20,1.38,1.32]);
    }
    // The splayed bay has a closed roller shutter. The long wall has
    // green glazed openings with a broad transom over four tall leaves.
    // Fit the returns inside the wall and keep the full apron clearance.
    if (freight || shutter) {
      const radius=shutter ? 2.15 : 2.40;
      const l=mid-radius,r=mid+radius,lintel=3.96;
      panel(a+.022,l,.055,sill);
      panel(r,b-.022,.055,sill);
      panel(l,r,lintel,sill);
      w.box(m.sash,l,r,.056,.089,-.26,.02);
      w.box(m.sash,l-.09,r+.09,lintel-.05,lintel+.19,-.24,.09);
      // A pitched metal hood casts a deep reveal above each glazed
      // opening. Its projection is estimated from the slip photograph.
      const reach=shutter ? .28 : 1.03;
      const hood=(x,y,d)=>w.point(x,lintel+y,d);
      const left=l-.18,right=r+.18;
      function fold(mat,h0,d0,h1,d1){
        w.batch.quad(mat,hood(left,h0,d0),hood(right,h0,d0),hood(right,h1,d1),hood(left,h1,d1));
      }
      fold(m.roof,.44,-.06,.31,reach);
      fold(m.door,.31,reach,.17,reach);
      fold(m.sash,.17,reach,.22,-.06);
      for(const x of [left,right]){
        w.batch.quad(m.door,hood(x,.44,-.06),hood(x,.31,reach),hood(x,.17,reach),hood(x,.22,-.06));
      }
      for(const x of [l,r])w.box(m.sash,x-.075,x+.075,.06,lintel,-.25,.047);
      if(shutter){
        w.panel(m.shadow,l,r,.08,lintel,-.20);
        for(let y=.11;y<lintel;y+=.13)w.panel(m.door,l,r,y,y+.019,-.193);
      }else{
        const bar=2.84;
        // Return the jambs into the concrete. The hood and cheek plates
        // stay above the walk, both door tracks stay behind the wall.
        for(const x of [l,r]){
          w.box(m.door,x-.074,x+.074,3.41,lintel+.2,-.03,.30);
          w.box(m.shadow,x-.05,x+.05,.08,lintel,-.40,-.16);
        }
        for(const [lo,hi] of [[.23,bar],[bar+.13,lintel-.05]]){
          glazing.addPanel(w,[l+.06,r-.06],[lo,hi],{
            columns:[4*bay,4*bay+4],rows:[0,1],depth:-.36,filter:[.75,1.10,.98],
            backingRect:[0,lo/lintel,1,hi/lintel],
          });
        }
        for(let i=1;i<4;i++){
          const x=l+(r-l)*i/4;
          w.box(m.sash,x-.052,x+.052,.13,lintel,-.37,-.19);
        }
        w.box(m.door,l,r,.08,.24,-.37,-.12);
        w.box(m.sash,l,r,bar,bar+.13,-.37,-.12);
      }
      for(const [x,y] of [[a+.012,l-.07],[r+.07,b-.012]])
        w.box(m.base,x,y,.046,.38,-.02,.035);
    } else {
      // A darker lower pour steps back under the continuous high band.
      if(service){
        w.box(m.base,a+.022,b-.022,.055,3.61,-.245,-.065);
        w.box(m.reveal,a+.022,b-.022,3.61,3.69,-.245,-.045);
      }
      panel(a + .022, b - .022, service ? 3.69 : .055, sill);
      w.box(m.base,a+.012,b-.012,.046,.38,-.02,.035);
    }
    if(freight){
      // Paired panel joints and a recessed head distinguish the tall
      // glazed loading bays from the solid precast panels between them.
      for(const x of [a+.06,b-.06])w.box(m.base,x-.045,x+.045,.38,7.4,-.02,.065);
      // Keep the concrete visible up to the folded metal coping.
      w.box(m.reveal,a,b,7.38,7.43,-.03,.048);
    }
  }
}

// Port slide 17, looking down the slip and back from water level.
// A perforated grey enclosure hides the lower wall, leaving the high
// lights clear. Screen height, slot spacing and plant sizes are estimates.
function southServiceCourt(batch,wall,solid,m){
  const {course,edges}=wallCourses(batch,wall,serviceCourt,m.reveal);
  const top=3.68;
  // Continuous folded coping, kick plate and a narrow apron shadow.
  course([[.056,-.26],[.056,-.04,m.sash],[.18,-.04,m.door],[.18,-.26,m.iron]]);
  course([[top-.11,-.23],[top-.11,0,m.sash],[top,0,m.reveal],[top,-.25,m.roof]]);
  course([[.059,-.03],[.059,.10,m.shadow]]);
  // Filter the repeated perforations in a single map. The projected UV
  // basis runs across both the long panels and their short returns.
  const tile=document.createElement('canvas');
  tile.width=512;tile.height=512;
  const ctx=tile.getContext('2d');
  ctx.fillStyle='#e0dfd9';
  ctx.fillRect(0,0,512,512);
  for(let i=0;i<16;i++)for(let j=0;j<12;j++){
    const x=i*32+6,y=12+j*42;
    const width=(i+3*j)%7<3?11:19;
    ctx.fillStyle='#f6f5ee';ctx.fillRect(x,y,width,22);
    ctx.fillStyle='#797d78';ctx.fillRect(x,y,width,19);
    ctx.clearRect(x+2,y+3,width-4,16);
  }
  const screen=solid('#a6a79e',.72);
  screen.map=new THREE.CanvasTexture(tile);
  screen.map.colorSpace=THREE.SRGBColorSpace;
  screen.map.wrapS=screen.map.wrapT=THREE.RepeatWrapping;
  screen.map.repeat.set(.31,.40);
  screen.map.anisotropy=4;
  screen.emissiveMap=screen.map;
  screen.emissive.set('#96978d');
  screen.emissiveIntensity=.52;
  screen.alphaTest=.5;
  const side=edges[1];
  screen.userData={wallTiling:true,wallBasis:[side.tx-side.tz,side.tz+side.tx]};
  for(const w of edges){
    const count=Math.ceil(w.length/2.65),pitch=w.length/count;
    w.box(m.door,0,w.length,1.86,1.94,-.22,-.11);
    w.panel(screen,0,w.length,.17,top-.10,-.075);
    for(let j=0;j<=count;j++){
      const x=j*pitch;
      w.box(m.reveal,x-.046,x+.046,.06,top-.09,-.23,-.02);
    }
  }
  // Two distinct equipment pads and a connecting duct sit below the
  // coping. Leave the rest of the enclosure open to the sky.
  const pad=wall(xy([-515.98,19.3]),xy([-515.62,39]));
  for(const [a,b,h] of [[3.4,10.55,2.75],[12.2,18.45,3.18]]){
    pad.box(m.base,a,b,.055,.29,1.68,6.57);
    pad.box(m.door,a+.51,b-.51,.29,h,2.14,6.12);
    pad.box(m.roof,a+.42,b-.42,h,h+.16,2.04,6.22);
    pad.box(m.shadow,a+.85,b-.85,h+.16,h+.21,2.5,5.76);
  }
  // Shallow housings and the condenser bank visible above the screen
  // from the elevated approach. Keep them below the service windows.
  pad.box(m.shed,13.45,17.68,3.34,3.72,3.08,5.3);
  for(const x of [14.55,16.53]){
    const [u,,v]=pad.point(x,0,4.19);
    turned(batch,m.sash,u,v,[[3.72,.74],[3.81,.74],[3.81,0]],16);
  }
  pad.box(m.reveal,6.88,8.52,1.79,2.55,-.38,2.15);
}

// Exploratorium Store exterior with the Bay Bridge behind the pier.
// The diagonal link is lower than the white return. Five punched lights
// run above a bank of steel windows. Estimate the panel joints, lower
// openings and setbacks within the footprint of the closed shed.
function plazaShedWall(batch,w,m,precast,glass){
  const start=1.87,end=w.length,pitch=(end-start)/5;
  const lining=vaultLining(w,.55,[[0,'#d0ccbd'],[.46,'#86867e'],[1,'#363c41']]);
  const skirt=m.reveal.clone();
  skirt.color.set('#73766e');
  // Turn the entrance cladding into the skew wall. The portal hides
  // the first part of this return, including its junction with the roof.
  w.box(m.sash,0,start,.055,7.47,-.54,0);
  w.box(m.shadow,start,end,.055,.36,-.54,-.06);
  w.box(skirt,start,end,.36,.48,-.54,.012);
  w.panel(m.reveal,start,end,.48,7.47,-.59);
  function opening(mid,width,lo,hi,cols,rows,depth){
    const a=mid-width/2,b=mid+width/2,high=lo>5;
    const l=a+.09,r=b-.09,base=lo+.07,head=hi-.08;
    // Splay the concrete into the darker jambs and pitch the sill
    // down to the face. All changes in depth occur inside the wall.
    for(const [outer,inner] of [[a,l],[b,r]]){
      const edge=(x,d)=>[w.point(x,lo,d),w.point(x,hi,d)];
      const [bottom,top]=edge(inner,-.105);
      batch.quad(skirt,...edge(outer,0),top,bottom);
      batch.quad(lining,bottom,top,w.point(inner,hi,-depth),w.point(inner,lo,-depth));
    }
    w.box(m.shadow,a,b,head,hi,-depth,-.018);
    w.box(m.sash,l,r,lo,head,-depth-.045,-depth);
    batch.quad(m.roof,w.point(a,lo,.036),w.point(b,lo,.036),
      w.point(r,base,-depth),w.point(l,base,-depth));
    w.box(skirt,a-.03,b+.03,lo-.075,lo,-.10,.036);
    glass.addPanel(w,[l+.05,r-.05],[base,head-.055],{
      columns:[0,cols],rows:[0,rows],depth:.015-depth,
      filter:high?[.43,.53,.54]:[.58,.69,.68],
      backingRect:high?undefined:[0,0,1,1],
    });
    for(let i=0;i<=cols;i++){
      const x=l+.05+(r-l-.10)*i/cols;
      const main=i===0 || i===cols || i===cols/2,rad=main ? .045 : .018;
      w.box(m.sash,x-rad,x+rad,base,head,-depth,-depth+(main ? .145 : .074));
    }
    for(let i=0;i<=rows;i++){
      const y=base+(head-.055-base)*i/rows;
      const rad=i===0 || i===rows || i===rows-1 ? .047 : .018;
      w.box(m.sash,l,r,y-rad,y+rad,-depth,-depth+.103);
    }
  }
  const panel=(a,b,lo,hi)=>w.box(precast,a,b,lo,hi,-.14,0);
  for(let i=0;i<5;i++){
    const mid=start+(i+.5)*pitch;
    const a=mid-pitch/2+.016,b=mid+pitch/2-.016;
    const width=[2.36,2.36,3.28,1.75,1.75][i];
    const sill=i===2 ? .52 : .93;
    for(const [span,lo,hi] of [[width,sill,4.04],[1.77,5.38,6.62]]){
      panel(a,mid-span/2,lo,hi);
      panel(mid+span/2,b,lo,hi);
    }
    panel(a,b,.48,sill);
    panel(a,b,4.04,5.38);
    panel(a,b,6.62,7.47);
    opening(mid,width,sill,4.04,i===2?6:4,5,i===2 ? .52 : .39);
    opening(mid,1.77,5.38,6.62,3,2,.32);
  }
}

function transitShed(batch,wall,solid,m,parent){
  // Surveyed shoreline and shed perimeter. The stepped south wall and glass
  // sash are visible across the open slip from the approach at Pier 9.
  const ring=[[-565.62,15.47],[-564.31,15.49],[-555.95,36.51],[-564.32,36.86],
    [-561.28,219.36],[-561.10,231.15],[-552.67,231.03],
    [-552.33,255.78],...pier15End,[-518.11,58.35],[-520,48.69],
    [-523.67,37],[-516.04,36.89],[-516.22,19.10],[-510.25,18.61]];
  const grain = new THREE.TextureLoader().load(new URL('./textures/pier-29-cast-concrete.webp',import.meta.url).href);
  grain.wrapS = grain.wrapT = THREE.RepeatWrapping;
  grain.colorSpace = THREE.SRGBColorSpace;
  grain.repeat.set(.24,.34);
  grain.anisotropy = 4;
  const axis = wall(xy(ring[10]),xy(ring[9]));
  m.precast = m.shed.clone();
  m.precast.map = grain;
  m.precast.color.set('#d3c9b7');
  m.precast.userData.wallTiling = true;
  m.precast.userData.wallBasis = [axis.tx,axis.tz];
  // The Pier 9 bulkhead across the slip interrupts the water and sky reflections.
  const pierNine = [[-454.55,7.31],[-405.20,6.26],[-405.52,16.9],[-454.55,18.62]];
  const glass = new CurtainWallGlazing([reflectionBox(pierNine.map(xy),9.3)], {
    steelSash: true, waterLevel: -2.2, backingMap: freightBacking(),
  });
  // Reuse the loading gallery's concrete at the scale of a freight bay.
  // Project each face in metres with a common vertical origin.
  const finish=new THREE.TextureLoader().load(new URL('./textures/pier-15-gallery-concrete.webp',import.meta.url).href);
  finish.wrapS=finish.wrapT=THREE.RepeatWrapping;
  finish.colorSpace=THREE.SRGBColorSpace;
  finish.anisotropy=8;
  finish.repeat.set(1/11.76,1/7.42);
  finish.offset.y=-.055/7.42;
  function concrete(tint){
    const material=m.precast.clone();
    material.map=material.emissiveMap=finish;
    material.color.set(tint);
    material.emissive.set(tint);
    material.emissiveIntensity=.42;
    return material;
  }
  const apron=concrete('#d4d6c3'),freight=concrete('#c9bda7');
  const patch=concrete('#ddd4c6'),base=concrete('#aaa69e');
  base.userData.wallBasis=[axis.tx-axis.tz,axis.tz+axis.tx];
  southServiceCourt(batch,wall,solid,{...m,base});
  batch.floor(m.roof,ring.map(xy),7.47);
  for(let i=0;i<ring.length;i++){
    if(i===2)continue; // The public portal replaces this short end of the shed.
    const a=i===3?[-564.17,46.0]:ring[i],b=ring[(i+1)%ring.length];
    const w=wall(xy(b),xy(a)),len=w.length;
    if(i===1){
      const skin=apron.clone();
      skin.userData.wallBasis=[w.tx,w.tz];
      skin.color.set('#b2b4a2');
      skin.emissiveIntensity=.29;
      plazaShedWall(batch,w,m,skin,glass);
      continue;
    }
    if(i===8){
      const endWall=concrete('#d6d2c7');
      endWall.userData.wallBasis=[w.tx,w.tz];
      buildPier15BayEnd(batch,w,m,glass,endWall);
      continue;
    }
    if(i===3){
      // One continuous gallery with a short return to the observatory.
      buildPier15LoadingGallery(batch,w,wall(xy(ring[5]),xy(ring[4])),solid,parent);
      continue;
    }
    if(i===4)continue;
    // Stop the internal closing slab behind the exposed wing corners.
    const inset=i===ring.length-1 ? .45 : 0;
    if(i<9 || i>14)w.box(m.roof,inset-.04,len+.04-inset,7.42,7.63,-.29,.13);
    if(i>=9 && i<=14){
      const service=i>=12;
      // Score each wall in its own plane. The Port's two south views
      // show a pale olive return next to the darker long freight wall.
      const precast=(service ? apron : freight).clone();
      precast.userData.wallBasis=[w.tx,w.tz];
      const kind=service?'service':i===9?'freight':i===10?'shutter':'splay';
      southShedWall(w,{...m,precast,base,patch},glass,kind);
      if(service){
        for(const x of [0,len-.39])w.box(base,x,x+.39,.04,i===14 ? 7.42 : 8.15,-.16,.10);
      }
      continue;
    }
    w.box(m.precast,0,len,.055,7.47,-.12,.015);
    if(len<10)continue;
    const bays=Math.max(1,Math.round(len/10.8)),pitch=len/bays;
    for(let j=0;j<bays;j++){
      const x=pitch*(j+.5),span=Math.min(2.5,pitch*.28);
      w.box(m.shadow,j*pitch,j*pitch+.05,.15,7.4,.016,.037);
      if(len>80){
        w.box(m.shadow,x-span-.14,x+span+.14,.06,4.04,.017,.07);
        w.box(m.door,x-span+.05,x+span-.05,.08,3.31,.072,.095);
        w.box(m.sash,x-.045,x+.045,.08,3.31,.096,.12);
        w.box(m.roof,x-span-.20,x+span+.20,4.04,4.21,.0,.45);
      }
      for(const [lo,hi] of [[len>80?2.53:1.13,3.76],[5.93,6.58]]){
        w.panel(m.industrial,x-span,x+span,lo,hi,.05);
        for(let k=1;k<7;k++){
          const at=x-span+span*k/3.5;
          w.box(m.sash,at-.027,at+.027,lo,hi,.051,.071);
        }
        w.box(m.sash,x-span,x+span,(hi+lo)/2,(hi+lo)/2+.04,.05,.072);
      }
    }
  }
  // Project the coping over the three sides of the service wing
  // and step it down onto the shoulder. Stay behind the apron at grade.
  // The white pavilion already caps the transverse wall at ring[15].
  const {sections,course}=wallCourses(batch,wall,ring.slice(9,15).reverse(),m.reveal);
  function coping(h,face,run){
    course([[7.41,-.18],[7.41,.036,m.reveal],[h-.145,.036,face],[h-.12,.12,m.shadow],
      [h-.065,.12,m.sash],[h-.065,.18,m.reveal],[h,.18,m.roof],[h,-.24,m.roof],
      [7.41,-.24,m.reveal]],run);
  }
  coping(8.35,apron,sections.slice(0,3));
  coping(7.78,freight,sections.slice(2));
  buildPier15Roof(batch,wall,m,glass);
  glass.finish(parent,'Pier 15 slip-side industrial glazing');
}

// Paint in pier metres on the same receiver as the portal. Contact
// darkens at each foot, while the longer shadows follow the sun vector.
function quayShadows(canvas,scale,[du,dv]){
  const ctx=canvas.getContext('2d');
  ctx.save();
  ctx.setTransform(scale,0,0,-scale,579*scale,canvas.height-2*scale);
  ctx.globalCompositeOperation='lighten';
  const line=([x,y],[u,v],width,ink)=>{
    ctx.lineWidth=width;ctx.strokeStyle=ink;
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke();
  };
  function foot(x,y,r){
    const spread=r>.5?.48:.32;
    const shade=ctx.createRadialGradient(x,y,r*.96,x,y,r+spread);
    shade.addColorStop(0,'#fff');shade.addColorStop(.48,'#858585');shade.addColorStop(1,'#000');
    ctx.fillStyle=shade;
    ctx.fillRect(x-r-spread,y-r-spread,2*(r+spread),2*(r+spread));
  }
  ctx.lineCap='round';
  for(const [x,y,r] of covers){
    foot(x,y,r);
    line([x,y],[x+du*.53,y+dv*.53],1.56*r,'#c0c0c0');
  }
  for(const [x,y,h,base] of lamps){
    if(base!==.055)continue;
    foot(x,y,.30);
    line([x,y],[x+du*.77,y+dv*.77],.36,'#bcbcbc');
    line([x,y],[x+du*h,y+dv*h],.12,'#999');
  }
  const [x,y]=pylon;
  ctx.lineCap='square';
  for(const a of [-.44,0,.44])for(const b of [-.44,0,.44])foot(x+a,y+b,.25);
  ctx.beginPath();
  for(const [a,b,h] of [[-.59,.59,0],[.59,.59,0],[.59,-.59,0],
    [.59,-.59,4.3],[-.59,-.59,4.3],[-.59,.59,4.3]])ctx.lineTo(x+a+h*du,y+b+h*dv);
  ctx.fillStyle='#ccc';ctx.fill();
  for(let i=1;i<serviceCourt.length;i++){
    line(serviceCourt[i-1],serviceCourt[i],.56,'#444');
    line(serviceCourt[i-1],serviceCourt[i],.29,'#999');
  }
  const [a,b]=southEdge;
  const length=Math.hypot(b[0]-a[0],b[1]-a[1]);
  const rail=(s,h)=>[a[0]+s*(b[0]-a[0])/length+h*du,a[1]+s*(b[1]-a[1])/length+h*dv];
  line(rail(0,1),rail(length,1),.07,'#858585');
  for(let s=.12;s<length;s+=1.57){
    foot(...rail(s,0),.115);
    line(rail(s,0),rail(s,1),.07,'#888');
  }
  ctx.restore();
}

// Run a narrow flush drain beside the south rail. Cut it out of the
// existing pour, following both skew ends exactly. Keep the entire
// surface at the registered walk height, including the grate slots.
function slipPaving(batch,ground,wall,m,concrete,shade){
  const [a,b,c]=southEdge;
  const w=wall(xy(a),xy(b)),length=w.length;
  const inset=(p,q)=>[p[0]-.56,p[1]+.56*(q[1]-p[1])/(p[0]-q[0])];
  const innerA=inset(a,apronTail.at(-1)),innerB=inset(b,c);
  const {walk,cap}=promenadePaving(concrete,w);
  walk.color.set('#e0e0dc');
  cap.color.set('#dad9d3');
  for(const mat of [walk,cap,concrete])shade.apply(mat,[1,0,0]);
  ground.floor(walk,[innerA,innerB,...southApron.slice(2)].map(xy),.055);
  ground.register([a,b,innerB,innerA].map(xy),.055);
  function point(s,d){
    const v=THREE.MathUtils.lerp(a[1],b[1],s/length);
    const inner=THREE.MathUtils.lerp(innerA[1],innerB[1],s/length);
    const [x,z]=xy([THREE.MathUtils.lerp(a[0],b[0],s/length)-d,THREE.MathUtils.lerp(v,inner,d/.56)]);
    return [x,.055,z];
  }
  const pour=(mat,s,t,d,e)=>batch.quad(mat,point(s,d),point(t,d),point(t,e),point(s,e));
  const slot=m.sash,edge=m.iron;
  pour(cap,0,length,0,.17);
  pour(cap,0,length,.48,.54);
  pour(m.shadow,0,length,.54,.56);
  let last=0;
  for(let s=.12+1.57*1.5;s+.42<length;s+=4*1.57){
    const l=s-.42,r=s+.42;
    pour(concrete,last,l,.17,.48);
    pour(edge,l,r,.17,.21);pour(edge,l,r,.44,.48);
    for(let j=0;j<14;j++){
      const k=l+j*.06;
      pour(edge,k,k+.019,.21,.44);
      pour(slot,k+.019,k+.041,.21,.44);
      pour(edge,k+.041,k+.06,.21,.44);
    }
    last=r;
  }
  pour(concrete,last,length,.17,.48);
}

function southQuay(batch,ground,wall,m,roads,concrete,shade){
  // Port slide 17. Partition the quay at the wing corner instead of
  // overlaying asphalt on the concrete. Interpolate the margin back
  // to the skew wall so all three surfaces have exactly the same grade.
  const end=quay.at(-3); // Back corner of the windowed return.
  const along=t=>rightCorner.map((v,i)=>v+t*(end[i]-v));
  const seam=along(.88/(end[1]-rightCorner[1]));
  // The slip photograph shows a straight pale concrete band between
  // the inset glass and the asphalt. Match the grade at both edges.
  const w=wall(xy([join,5.48]),xy([-506.1,4.83]));
  const {walk,cap}=promenadePaving(concrete,w);
  const asphalt=promenadeAsphalt(roads).street.clone();
  asphalt.color.multiplyScalar(1.13);
  for(const mat of [asphalt,walk,cap])shade.apply(mat,[1,0,0]);
  const nose=along(.73/(end[1]-rightCorner[1]));
  ground.floor(walk,[rightCorner,apronEdge,[join,8.03],nose].map(xy),.055);
  ground.floor(cap,[nose,[join,8.03],[join,8.18],seam].map(xy),.055);
  ground.floor(asphalt,[seam,[join,8.18],...quay.slice(-3).reverse()].map(xy),.055);
  // Slide 17 shows a long pale concrete run with flush green lenses.
  // Cut the whole strip into the walk. Its single registered plane
  // runs through the glass joints and the two flush bronze margins.
  const outline=(a,b,d,e)=>[lightPoint(a,d),lightPoint(b,d),lightPoint(b,e),lightPoint(a,e)].map(xy);
  ground.register(outline(lightStart,join,-lightEdge,lightEdge),.055);
  // Polygon cleanup removes edges shorter than 4 cm. Emit these
  // narrow joints directly so they remain solid even at the ends.
  const pour=(mat,a,b,d,e)=>{
    const points=outline(a,b,Math.min(d,e),Math.max(d,e));
    batch.quad(mat,...points.map(([x,z])=>[x,.055,z]));
  };
  const band=(mat,d,e)=>pour(mat,lightStart,join,d,e);
  const pale=walk.clone();
  pale.color.setRGB(1.22,1.23,1.23);
  const bronze=m.iron.clone();
  bronze.color.set('#635c50');
  for(const side of [-1,1]){
    band(m.shadow,side*.29,side*.327);
    band(pale,side*.327,side*1.615);
    band(bronze,side*1.615,side*1.65);
    band(cap,side*1.65,side*lightEdge);
  }
  shade.apply(pale,[1,0,0]);
  const glass=m.glassPaver.clone();
  glass.roughness=.22;
  glass.color.set('#a4bcb1');
  // A dark rubber bed, narrow bronze rim and chamfered lens. All
  // edges fall into the joint, leaving the tops flush with the walk.
  const rim=glass.clone();
  rim.color.set('#c4d4c2');
  for(const mat of [glass,m.glassPaver,rim])shade.apply(mat,[1,0,0]);
  const count=Math.round((join-lightStart)/.68),pitch=(join-lightStart)/count;
  for(let i=0;i<count;i++){
    const a=lightStart+i*pitch,b=a+pitch;
    const ring=(inset,y)=>outline(a+inset,b-inset,inset-.29,.29-inset).map(([x,z])=>[x,y,z]);
    const frame=ring(0,.055),bed=ring(.017,.054),edge=ring(.028,.053),top=ring(.045,.055);
    for(const [outer,inner,mat] of [[frame,bed,bronze],[bed,edge,m.sash],[edge,top,rim]]){
      for(let j=0;j<4;j++){
        const k=(j+1)%4;
        batch.quad(mat,outer[j],outer[k],inner[k],inner[j]);
      }
    }
    batch.quad(i%3===1?glass:m.glassPaver,...top);
  }
  for(const [u,v,r] of covers){
    const [x,z]=xy([u,v]),n=12;
    const point=(i,scale,h)=>[x+r*scale*Math.cos(i*2*Math.PI/n),h,z+r*scale*Math.sin(i*2*Math.PI/n)];
    for(let i=0;i<n;i++){
      const face=i%3===1?m.trim:m.stucco;
      batch.quad(face,point(i,1,.059),point(i+1,1,.059),point(i+1,.75,.53),point(i,.75,.53));
      batch.triangle(m.trim,point(i,.75,.53),point(i+1,.75,.53),[x,.72,z]);
      beam(batch,m.joint,point(i,1,.067),point(i,.75,.53),.015);
    }
  }
}

// Inland end of the Green Street zebra. Keep the surveyed sidewalk
// jog and fold the granite edge down to the asphalt across the full
// crossing. The south section meets the Pier 9 curb and drainage pan.
const inlandCut=[-562.52,-559.82];
const inlandEdge=u=>{
  const [a,b]=u<sidewalk[4][0]?[sidewalk[3],sidewalk[4]]:[sidewalk[4],sidewalk[5]];
  return THREE.MathUtils.lerp(a[1],b[1],(u-a[0])/(b[0]-a[0]));
};

function inlandLanding(batch,ground,wall,concrete,m){
  const axis=wall(xy(sidewalk[4]),xy([-466,west(-466)+2.15]));
  const paving=promenadePaving(concrete,axis);
  paving.walk.color.set('#e9e6de');
  const cut=inlandCut, bend=sidewalk[4][0], run=1.78;
  const line=(u,a,b)=>a[1]+(b[1]-a[1])*(u-a[0])/(b[0]-a[0]);
  const edge=inlandEdge;
  const back=u=>u<bend?line(u,sidewalk[2],sidewalk[1]):line(u,sidewalk[1],sidewalk[0]);
  const stations=[sidewalk[3][0],cut[0]-.83,cut[0],bend,cut[1],cut[1]+.83,-466];
  const point=(u,d,h)=>{
    const [x,z]=xy([u,edge(u)+d]);
    return [x,h,z];
  };
  const profile=[[0,.052],[.045,.052],[.21,.052],[.245,.025],[.255,-.067],
    [.31,-.082],[.69,-.076],[.74,-.09]];
  const finishes=[m.joint,paving.cap,paving.cap,paving.face,m.joint,concrete,m.joint];
  const section=u=>{
    const rise=u>=cut[0]&&u<=cut[1]?0:1;
    return profile.map(([d,h])=>point(u,d,THREE.MathUtils.lerp(-.09,h,rise)));
  };
  for(let i=1;i<stations.length;i++){
    const a=stations[i-1],b=stations[i],left=section(a),right=section(b);
    const landing=u=>point(u,-run,.052);
    const inner=u=>point(u,back(u)-edge(u),.052);
    ground.quad(paving.walk,inner(a),inner(b),landing(b),landing(a));
    ground.quad(paving.walk,landing(a),landing(b),right[0],left[0]);
    const crossing=a>=cut[0] && b<=cut[1];
    if(crossing){
      // Split the warning strip at the same bend as the graded walk.
      const pad=(u,d)=>xy([u,edge(u)-d]);
      warningPanel(batch,[pad(a,.12),pad(b,.12),pad(b,.72),pad(a,.72)],(x,z)=>{
        const [u,v]=pierCoordinates(x,z);
        return -.09+.142*(edge(u)-v)/run;
      });
      continue;
    }
    for(let j=0;j<finishes.length;j++)
      ground.quad(finishes[j],left[j],right[j],right[j+1],left[j+1]);
  }
}

function boardingIsland(batch,ground,wall,concrete,m){
  const fill=(mat,ring,y)=>ground.floor(mat,ring.map(xy),y);
  // The Green Street stripe runs through the tip of the boarding island.
  // Leave a flush crossing, then rise in the direction of the platform.
  const low=-559.88,high=-557.22;
  const islandTop=u=>-.078+.199*THREE.MathUtils.clamp((u-low)/(high-low),0,1);
  const [a,b]=island,c=island.at(-2),d=island.at(-1);
  const along=(p,q,u)=>[u,p[1]+(q[1]-p[1])*(u-p[0])/(q[0]-p[0])];
  const footA=along(a,b,low),footB=along(d,c,low);
  const topA=along(a,b,high),topB=along(d,c,high);
  fill(concrete,[a,footA,footB,d],islandTop(low));
  ground.floor(concrete,[footA,topA,topB,footB].map(xy),(x,z)=>islandTop(pierCoordinates(x,z)[0]));
  fill(concrete,[topA,...island.slice(1,-1),topB],islandTop(high));
  // Concrete returns on the raised boarding island.
  const edges=[a,footA,topA,...island.slice(1,-1),topB,footB,d,a];
  for(let i=1;i<edges.length;i++){
    const side=wall(xy(edges[i-1]),xy(edges[i]));
    batch.quad(m.reveal,side.point(0,-.09,0),side.point(side.length,-.09,0),
      side.point(side.length,islandTop(edges[i][0]),0),side.point(0,islandTop(edges[i-1][0]),0));
  }
}

// In the aligned aerial the bike lane hugs the Green Street ramp before
// bending around the two loading islands. Keep each stripe on the same
// section as the green pavement. The taper lengths are photo estimates.
// Share a single pavement section across the lane paint, wearing course
// and roadway. Run both edges through the same bends as the curb pan.
function promenadeRoad(batch,ground,fill,m,roads,flare){
  const {street,lane}=promenadeAsphalt(roads);
  const green=lane.clone();
  green.color.setRGB(.49,1.59,1.12);
  green.emissive.set('#34664f');
  const sections=[north,flare[1][0],flare[0][0],...cycleBend,-466];
  const edge=d=>u=>curb(u)-1.19-1.67*cycleShift(u)-d;
  const gutter=u=>curb(u)-panWidth(u),seam=edge(1.09),rails=u=>curb(u)-17.9;
  const bands=[[m.white,edge(-.84),edge(-.76)],
    [green,edge(-.76),edge(.76)],[m.white,edge(.76),edge(.84)],[lane,edge(.84),seam]];
  for(let i=1;i<sections.length;i++){
    const a=sections[i-1],b=sections[i];
    const pour=(mat,inner,outer)=>fill(mat,[[a,inner(a)],[a,outer(a)],[b,outer(b)],[b,inner(b)]],-.09);
    if(a===flare[1][0])pour(lane,gutter,seam);
    else{
      // The stripe meets the pan north of the bend. Start the
      // asphalt shoulder as a wedge where the cycle lane turns out.
      if(cycleShift(b)>0)pour(lane,gutter,edge(-.84));
      for(const band of bands)pour(...band);
    }
  }

  // Carry the divider around the loading islands with the bike lane.
  // The camber dies away before the Green Street crossing and the
  // joint with Pier 9. Keep the rail slab and splitter on level ground.
  const stations=new Set([...sections,-557,-550,-544,-486,-476]);
  // The dash stations also cut the bend. Interpolate along the
  // cycle strip's straight chords so their shared edge cannot open.
  const cycleJoint=u=>{
    const i=sections.findIndex(x=>x>=u);
    if(u===sections[i])return seam(u);
    const a=sections[i-1],b=sections[i];
    return THREE.MathUtils.lerp(seam(a),seam(b),(u-a)/(b-a));
  };
  const carriageway=u=>{
    const rise=.057*THREE.MathUtils.smoothstep(u,-557,-544)*(1-THREE.MathUtils.smoothstep(u,-486,-466));
    const crown=curb(u)-6.04-1.41*cycleShift(u);
    const drain=curb(u)-11.14;
    const point=(v,h)=>{
      const [x,z]=xy([u,v]);
      return [x,-.09+h,z];
    };
    const joint=cycleJoint(u);
    return [point(joint,0),point(joint-.24,.05*rise),
      point(crown+.06,rise),point(crown-.06,rise),
      point(drain+.26,.06*rise),point(drain,0),point(rails(u),0)];
  };
  const paveLanes=frontagePaver(batch,ground,roads,m.white,-560);
  paveLanes(stations,carriageway,-466,()=>[lane,street]);

  // From the Green Street ramp to Pier 9, the inland carriageway
  // tapers between the boarding island and the surveyed granite pan.
  // Match the next two dividers and their 12 m repeat across the seam.
  const stop=inlandCut[1],end=-466;
  const pan=u=>inlandEdge(u)+.74;
  const trafficEdge=u=>-27.8-(u-end)*.0302;
  const stripe=(k,d)=>u=>THREE.MathUtils.lerp(inlandEdge(u),trafficEdge(u),k/3)+d;
  const edges=[pan,stripe(1,-.06),stripe(1,.06),stripe(2,-.06),stripe(2,.06),rails];
  const band=(mat,a,b,f,g)=>fill(mat,[[a,f(a)],[a,g(a)],[b,g(b)],[b,f(b)]],-.09);
  const limit=()=>-56;
  band(roads,north,stop,rails,limit);
  band(roads,stop,end,pan,limit);
  // Keep vertices paired across dash ends even on unpainted spans.
  const marks=[stop];
  for(let u=-555;u+3<end;u+=12)marks.push(u,u+3);
  marks.push(end);
  for(let i=1;i<marks.length;i++){
    for(let j=1;j<edges.length;j++){
      const paint=i%2===0 && j%2===0;
      band(paint?m.white:street,marks[i-1],marks[i],edges[j-1],edges[j]);
    }
  }
}

function greenStreetLanes(batch,ground,wall,m,paving,track){
  const stripe=(a,b,width)=>batch.strip(m.white,[xy(a),xy(b)],width,-.068);
  stripe([-559.68,curb(-559.68)-2.03],[-559.68,curb(-559.68)-12.05],.29);

  // Follow the surveyed bay-side rail. The narrow splitter flares into
  // the palm median and leaves the entire pedestrian crossing at grade.
  const [a,b]=track;
  const axis=u=>a[1]+(b[1]-a[1])*(u-a[0])/(b[0]-a[0]);
  const rim=[[-555.7,1.88],[-555.53,1.60],[-555.15,1.51],[-516,1.51],
    [-516,3.50],[-521,3.46],[-525,3.19],[-530,2.68],[-534,2.55],
    [-555.15,2.55],[-555.53,2.44],[-555.7,2.19]];
  const outline=rim.map(([u,d])=>[u,axis(u)+d]);
  outline.splice(4,0,[-466,-15.77],[-466,-13.73]);
  // Mitre the granite around the splitter nose. Repeat the adjacent
  // edges at the seam so the closing joint uses the same bisector.
  const ring=[outline.at(-1),...outline,outline[0],outline[1]];
  const {sections}=wallCourses(batch,wall,ring,m.reveal);
  const inset=sections.slice(1,-1);
  const profile=[[-.09,0],[.037,0],[.073,-.028],[.085,-.06],[.085,-.19]];
  const finishes=[m.reveal,m.trim,m.trim,m.roof];
  for(let i=1;i<inset.length;i++){
    const a=inset[i-1],b=inset[i];
    for(const [j,mat] of finishes.entries()){
      const lo=profile[j],hi=profile[j+1];
      if(j===0)batch.quad(mat,a(...lo),b(...lo),b(...hi),a(...hi));
      else ground.quad(mat,a(...lo),b(...lo),b(...hi),a(...hi));
    }
  }
  ground.floor(paving,inset.slice(0,-1).map(point=>{
    const [x,,z]=point(.085,-.19);
    return [x,z];
  }),.085);
  for(let i=4;i<9;i++){
    const line=([u,d])=>[u,axis(u)+d+.23];
    stripe(line(rim[i]),line(rim[i+1]),.13);
  }
}

export function buildPierFifteen(batch,ground,wall,solid,parent,concrete,roads,paving,buildings,project,waterTime){
  const mats={stucco:'#c6c6c8',trim:'#deddd8',reveal:'#88898c',shadow:'#74767a',iron:'#4b646b',sash:'#323e42',roof:'#9b9b96',
    banner:'#222833',lamp:'#e4e4d8',white:'#dedfd7',green:'#518c78',shed:'#adae9f',industrial:'#73817d',glassPaver:'#8eaa98',joint:'#93928a',navy:'#454e68',red:'#a95553',door:'#5b686a',pile:'#6a5c4d'};
  const m=Object.fromEntries(Object.entries(mats).map(([k,c])=>[k,solid(c)]));
  for(const mat of [m.stucco,m.trim,m.shed]){
    mat.emissive.set('#b9c0ca');mat.emissiveIntensity=.23;
  }
  m.membrane=roofMembrane(m);
  const bulkheadShade=renderBulkhead(batch,wall,parent,m,buildings,project);
  const plazaShade=buildMuseumEntrance(batch,ground,wall,parent,m,buildings,project);
  transitShed(batch,wall,solid,m,parent);
  buildBayObservatory(batch,ground,wall,solid,m,parent);
  ground.shadowHouse=buildShadowHouse(parent,solid,ground);
  const fill=(mat,ring,y)=>ground.floor(mat,ring.map(xy),y);
  const strip=(mat,a,b,width,h)=>batch.strip(mat,[xy(a),xy(b)],width,h);
  // Floor and walking bounds share the same surveyed outlines at their seam.
  const wharfConcrete=concrete.clone();
  wharfConcrete.color.set('#e6eaf4');
  southQuay(batch,ground,wall,m,roads,wharfConcrete,bulkheadShade);
  buildBuckyball(parent,waterTime);
  buildFogBridge(batch,ground,wall,solid,parent,m,plazaShade.apply(wharfConcrete.clone(),[1,0,0]),waterTime);
  buildPier17Front(batch,ground,wall,solid,parent,m,wharfConcrete,roads);
  buildNorthHead(batch,ground,wall,solid,m,wharfConcrete,parent);
  // Cut the Green Street ramp into the walking surface itself. The
  // raised corners flare out to the existing curb, clear of the bike lane.
  const cut=[-560.2,-562.9],run=1.74;
  const landing=cut.map(u=>[u,curb(u)+run]);
  const toe=cut.map(u=>[u,curb(u)]);
  const flare=[[-559.42,curb(-559.42)],[-563.68,curb(-563.68)]];
  // Follow the curb tangent across the broad approach to the portal.
  // The existing sidewalk and both ramp flares retain their ground planes.
  const apron=promenadePaving(wharfConcrete,wall(xy([north,curb(north)]),xy([-466,curb(-466)])));
  apron.walk.color.set('#efefee');
  bulkheadShade.apply(apron.walk,[1,0,0]);
  fill(apron.walk,[quay[0],flare[0],...landing,flare[1],...quay.slice(1,-3),apronEdge,
    lightPoint(join,lightEdge),lightPoint(lightStart,lightEdge),
    lightPoint(lightStart,-lightEdge),lightPoint(join,-lightEdge)],.055);
  // The slip-side apron is a darker concrete pour than the promenade.
  const apronConcrete=concrete.clone();
  apronConcrete.color.set('#b6bcc0');
  slipPaving(batch,ground,wall,m,apronConcrete,bulkheadShade);
  inlandLanding(batch,ground,wall,wharfConcrete,m);
  promenadeRoad(batch,ground,fill,m,roads,flare);
  boardingIsland(batch,ground,wall,concrete,m);
  const grade=(x,z)=>{
    const [u,v]=pierCoordinates(x,z);
    return -.085+.14*(v-curb(u))/run;
  };
  ground.floor(concrete,[toe[0],...landing,toe[1]].map(xy),grade);
  const pad=(i,d)=>[cut[i],curb(cut[i])+d];
  warningPanel(batch,[pad(0,.12),pad(1,.12),pad(1,.72),pad(0,.72)].map(xy),grade);
  for(const i of [0,1]){
    const u=cut[i];
    const direction=i===0?1:-1;
    ground.floor(wharfConcrete,[flare[i],toe[i],landing[i]].map(xy),(x,z)=>{
      const [a,b]=pierCoordinates(x,z);
      return -.085+.14*((b-curb(a))/run+direction*(a-u)/.78);
    });
  }
  // Roll the curb into a sloping pan just inside the cycle stripe.
  // The profile is estimated from the Port view. Keep both flares open.
  const curbSection=quayCurbSection(concrete,m,apron);
  // Widen the drainage pan only after the lane bends around
  // the loading islands. Match the adjoining Pier 9 pour at the seam.
  const profile=u=>{
    const shift=cycleShift(u);
    const point=(d,h)=>{
      const [x,z]=xy([u,curb(u)-d]);
      return [x,h,z];
    };
    // Drop the entire curb section through both flares to the toe.
    // Start at the actual apron edge so no lip projects across the ramp.
    const rise=Math.min(1,Math.max(0,u-cut[0],cut[1]-u)/.78);
    const graded=(d,h)=>point(d,THREE.MathUtils.lerp(-.085,h,rise));
    const section=curbSection.map(([d,h])=>graded(d,h));
    section[0]=graded(0,.055);
    section[section.length-1]=graded(.326+.204*shift,-.086-.001*shift);
    // Meet the edge of the wearing course exactly. Keep the ramp
    // toe at its surveyed grade and shed the last 5 mm into the lane.
    section.push(point(panWidth(u),-.09));
    return section;
  };
  const finishes=[...curbSection.map(row=>row[2]),m.joint];
  const path=[north,flare[1][0],cut[1],cut[0],flare[0][0],...cycleBend,-466];
  const rings=path.map(profile);
  for(let i=1;i<rings.length;i++){
    const a=rings[i-1],b=rings[i];
    const crossing=path[i]===cut[0];
    for(let j=1;j<a.length;j++)
      ground.quad(crossing?concrete:finishes[j],a[j-1],b[j-1],b[j],a[j]);
  }
  for(const i of [0,path.length-1]){
    const [x,z]=xy([path[i],curb(path[i])]),ring=rings[i];
    for(let j=1;j<ring.length;j++)batch.triangle(m.reveal,[x,-.09,z],ring[j-1],ring[j]);
  }
  // The two narrow concrete islands in the Port photograph have a
  // darker riser and sloping ends. Keep the ramp entirely off the walk.
  // The first island spans the south window bank. Leave a continuous
  // gutter between the white edge and the foot of both sloped ends.
  const boardingEdge=apron.cap.clone();
  boardingEdge.color.set('#d9ac59');
  for(const [a,b] of loadingIslands){
    const w=wall(xy([a,islandV(a)]),xy([b,islandV(b)]));
    const L=w.length;
    // The pale sloping noses round off in plan and die into the road.
    // Keep the cap under each lamp level and use it for foot placement.
    const nose=[[0,.05,-.09],[.06,.23,-.081],[.19,.36,-.057],[.38,.445,-.015],
      [.69,.48,.054],[.93,.48,loadingTop]];
    const section=[...nose,...nose.toReversed().map(([x,r,h])=>[L-x,r,h])];
    for(let i=1;i<section.length;i++){
      const [x,r,h]=section[i-1],[y,s,k]=section[i];
      // A narrow ochre lip runs along the rail. Keep it flush with the
      // granite and return to pale concrete at the two sloping ends.
      if(a===loadingIslands[0][0] && h===loadingTop && k===loadingTop){
        ground.quad(apron.cap,w.point(x,h,-r+.045),w.point(x,h,.25),w.point(y,k,.25),w.point(y,k,-s+.045));
        ground.quad(boardingEdge,w.point(x,h,.25),w.point(x,h,r-.045),w.point(y,k,s-.045),w.point(y,k,.25));
      }else{
        ground.quad(apron.cap,w.point(x,h,-r+.045),w.point(x,h,r-.045),w.point(y,k,s-.045),w.point(y,k,-s+.045));
      }
      for(const side of [-1,1]){
        const lo=Math.max(-.09,h-.037),hi=Math.max(-.09,k-.037);
        ground.quad(m.trim,w.point(x,h,(r-.045)*side),w.point(y,k,(s-.045)*side),
          w.point(y,hi,s*side),w.point(x,lo,r*side));
        batch.quad(m.reveal,w.point(x,-.09,r*side),w.point(y,-.09,s*side),
          w.point(y,hi,s*side),w.point(x,lo,r*side));
      }
    }
    if(a===loadingIslands[0][0]){
      // The rail occupies the northern stretch of the island. Terminate
      // it short of the second lamp as in the street photograph.
      const start=lamps[0][0]-a+.34,span=lamps[1][0]-a-.34-start,posts=Math.round(span/1.62);
      for(let j=0;j<=posts;j++){
        const x=start+span*j/posts;
        w.box(m.iron,x-.030,x+.030,.08,.94,-.035,.035);
      }
      for(const h of [.48,.94])w.box(m.iron,start-.03,start+span+.03,h,h+.045,-.035,.035);
    }
  }
  const road=wall(xy([-561.57,-2.20]),xy([-561.12,-36.62]));
  for(let d=.4;d<road.length-.55;d+=1.18){
    if(d>18.9 && d<21.3)continue; // Keep paint off the boarding island.
    road.box(m.white,d,d+.54,-.088,-.074,-1.22,1.22);
  }
  // The old straight lines cut across the raised island. Use the
  // streetcar's own centre lines, including through the Green crossing.
  const [inland,bay]=surveyedTracks(north,-466).map(line=>line.map(p=>pierCoordinates(...p)));
  const [a,b]=inland,[c,d]=bay;
  const bed=paving.clone();bed.color.set('#c4bab0');
  fill(bed,[[a[0],a[1]-1.65],[b[0],b[1]-1.65],[d[0],d[1]+1.4],[c[0],c[1]+1.4]],-.081);
  for(const [start,stop] of [inland,bay]){
    for(const off of [-.7175,.7175]){
      const from=[start[0],start[1]+off],to=[stop[0],stop[1]+off];
      strip(m.sash,from,to,.145,-.067);
      strip(m.joint,from,to,.065,-.059);
    }
    const wire=wall(xy(start),xy(stop));
    beam(batch,m.iron,wire.point(0,5.75,0),wire.point(wire.length,5.75,0),.017);
  }
  greenStreetLanes(batch,ground,wall,m,paving,bay);
  // The inland median still has a free, rounded nose.
  const median=[[-516,-.36],[-515.2,-1.4],[-514,-1.70],[-466,-1.70],
    [-466,1.70],[-514,1.70],[-515.2,1.4],[-516,.36]]
    .map(([u,d])=>[u,-24.59-1.51*(u+516)/50+d]);
  fill(paving,median,.085);
  for(let i=0;i<median.length;i++){
    const side=wall(xy(median[i]),xy(median[(i+1)%median.length]));
    side.panel(m.reveal,0,side.length,-.09,.043);
    side.panel(m.trim,0,side.length,.043,.085);
  }
  const terraceEnds=new Set(bayEndEdge.slice(3)), terraceRails=[];
  const shore=[[join,18.81],...southEdge,...bayEndEdge];
  // At water level the Port photo shows a deep cast fascia below the
  // service court, with a thinner timber-supported deck on either side.
  const skirt=m.precast.clone();
  skirt.color.set('#c1c3c0');
  const facing=wall(xy(southEdge[0]),xy(southEdge[1]));
  skirt.userData={wallTiling:true,wallBasis:[facing.tx-facing.tz,facing.tz+facing.tx]};
  for(let i=1;i<shore.length;i++){
    const a=shore[i-1],b=shore[i];
    if(a===bayEndEdge[0])continue; // The cross-pier walk meets this edge at grade.
    const w=wall(xy(a),xy(b));
    const heavy=a===southEdge[0] || a===southEdge[1];
    const soffit=heavy ? -1.30 : -.68;
    w.box(heavy?skirt:m.shadow,0,w.length,soffit,.054,-.16,.16);
    if(heavy){
      w.box(m.reveal,0,w.length,-.15,.05,-.18,.19);
      w.box(m.door,0,w.length,soffit-.08,soffit,-.48,.14);
    }
    // Pile-supported apron and timber fenders show through the guardrail.
    for(let at=1.45;at<w.length;at+=3.2){
      const [x,,z]=w.point(at,0,.015);
      if(heavy)turned(batch,skirt,x,z,[[-2.8,.34],[soffit,.34]],10);
      else turned(batch,m.pile,x,z,[[-2.8,.23],[soffit,.25]],8);
    }
    // The bay-facing rail seen through Seaglass has close vertical infill.
    if(b===bayEndEdge[0])pierGuardrail(wall(xy(a),xy(pier17RailStart)),m.iron,true);
    else if(terraceEnds.has(b))terraceRails.push(w);
    else pierGuardrail(w,heavy?m.reveal:m.iron,heavy);
  }
  buildTerraceRail(batch,parent,solid,terraceRails);
  for(const [u,v,h,base] of lamps){
    const [x,z]=xy([u,v]);
    turned(batch,m.iron,x,z,[[base,.27],[.16,.29],[.22,.23],[.65,.17],[.79,.20],[.86,.13],[h-.57,.073],[h-.53,.14]],12);
    turned(batch,m.lamp,x,z,[[h-.53,.09],[h-.40,.18],[h-.14,.19],[h-.095,.12]],10);
    turned(batch,m.iron,x,z,[[h-.17,.201],[h-.09,.18],[h,.048],[h+.12,.026]],10);
  }
  const [u,v]=pylon;
  const sign=wall(xy(pylon),xy([u+1,v]));
  sign.box(m.banner,-.59,.59,.055,4.35,-.58,.58);
  // The marker reads from the street and from the promenade to the south.
  const side=wall(xy([u+.59,v]),xy([u+.59,v+1]));
  for(const [face,d] of [[sign,.59],[side,.01]]){
    facadeLettering(parent,face,'PIERS',0,3.87,d,.91,.30,'#f4f4f0','Arial, sans-serif');
    for(const [number,y] of [['15',3.15],['17',2.18]])
      facadeLettering(parent,face,number,0,y,d,.96,.86,'#f4f4f0','Arial, sans-serif');
  }
}
