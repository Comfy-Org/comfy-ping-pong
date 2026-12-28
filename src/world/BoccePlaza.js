// Court end of Embarcadero Plaza, in world metres. © OpenStreetMap
// contributors (ODbL), forecourt 196662099, Steuart bend 680402690 and
// crossing via 196662077. Paving widths, tree centres and curb elevations
// estimated from Esri World Imagery, aligned to the two crosswalks.
import * as THREE from 'three';
import {GroundSunMask} from './GroundSunMask.js';
import {offsetPath} from './MissionCrossing.js';
import {beam} from './WaterfrontFixtures.js';
import {islandShelter} from './BayStreetStop.js';
import {palmShadowStamp} from './WaterfrontPalms.js';

// Leave the middle clear from Steuart to the existing Embarcadero ramps.
// The side groups sit in brick, separate from the two waterfront rows.
export const courtPlazaPalms=[
  [-404.3,-129.4],[-395.4,-129.2],[-404.6,-119.3],[-395.8,-119.1],
  [-397.1,-110.8],[-425.2,-129.8],[-433.4,-129.9],[-425.5,-113.1],[-433.7,-113.3],
];

// One projection across the court, the double palm walk and its curb.
export function plazaShade(palms){
  const canvas=document.createElement('canvas');
  canvas.width=2048;canvas.height=1024;
  const ctx=canvas.getContext('2d'),stamp=palmShadowStamp('#fff');
  ctx.fillStyle='#000';
  ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.strokeStyle='#bbb';
  ctx.lineWidth=6;
  for(const [x,z] of [...courtPlazaPalms,...palms]){
    const u=(x+540)*10,v=(-90-z)*10;
    const h=1+.12*Math.sin(x*.34-z*.22);
    ctx.beginPath();ctx.moveTo(u,v);ctx.lineTo(u-51*h,v-29*h);ctx.stroke();
    ctx.drawImage(stamp,u-51*h-45,v-29*h-45,90,90);
    const contact=ctx.createRadialGradient(u,v,3,u,v,14);
    contact.addColorStop(0,'white');contact.addColorStop(1,'rgba(255,255,255,0)');
    ctx.fillStyle=contact;ctx.fillRect(u-14,v-14,28,28);
  }
  return new GroundSunMask(new THREE.CanvasTexture(canvas),{
    origin:[-540,-192.4],axisU:[1,0],axisV:[0,1],size:[204.8,102.4],
    referenceHeight:.04,throwPerMetre:[0,0],shade:[.34,.41,.50]
  });
}

// The bands across the court approach are about two metres deep. Fit
// two courses per band and twelve stones between the two brick wings.
// The aggregate, joint widths and individual stone sizes are estimates.
function plazaStone(concrete){
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=512;
  const ctx=canvas.getContext('2d'),pixels=ctx.createImageData(512,512);
  let seed=196662099;
  for(let j=0;j<512;j++)for(let i=0;i<512;i++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const u=i%64,v=j%64,key=(i>>6)+8*(j>>6);
    const fleck=(seed>>>24)/255;
    const aggregate=fleck<.06?-42:(fleck-.5)*30;
    const seam=u===0||v===0?-50:u===1||v===1?12:0;
    const value=222+aggregate+seam+6*Math.sin(key*33.47)+3*Math.cos(i*.23+j*.17);
    const k=4*(j*512+i);
    pixels.data[k]=pixels.data[k+1]=pixels.data[k+2]=value;
    pixels.data[k+3]=255;
  }
  ctx.putImageData(pixels,0,0);
  const mat=concrete.clone(),map=new THREE.CanvasTexture(canvas);
  map.wrapS=map.wrapT=THREE.RepeatWrapping;
  map.anisotropy=8;
  map.colorSpace=THREE.SRGBColorSpace;
  // Ground UVs are (x,-z). Shear the courses along the promenade axis.
  map.matrixAutoUpdate=false;
  map.matrix.set(1/8.64,-.019/8.64,(414.7+.019*105.4+6.48)/8.64,
    0,1/8,-103.7/8,0,0,1);
  mat.map=map;
  mat.bumpMap=map;
  mat.bumpScale=.003;
  return mat;
}

function promenade(ground,brick,concrete,mask){
  const red=new THREE.Vector3(1,0,0);
  const stone=colour=>{
    const material=concrete.clone();
    material.color.set(colour);
    return mask.apply(material,red);
  };
  const dark=stone('#969c99'),light=stone('#e9eae4');
  const clay=mask.apply(brick.clone(),red);
  // OSM 196662072/089. Follow the stepped concrete apron around the
  // brick field, using the park edge rather than filling past the plaza.
  const path=[[-440.4,-135.6],[-440.6,-120.8],[-458,-101.7],[-488.3,-101.5],
    [-494.2,-94.2],[-518,-94.5],[-534.1,-106.7],[-538.4,-106.4],[-555.5,-117.5]];
  ground.floor(light,[...path,[-559.1,-119.8],[-563.3,-114],[-534.7,-92.6],
    [-525.3,-85.4],[-524.4,-84.9],[-522.4,-85],[-485,-85.4],[-470,-85.5],
    [-461,-85.3],[-447.4,-84.9],[-437.5,-84.5],[-437.6,-88.2],
    [-437.5,-103.9],[-437.4,-107.5],[-436.9,-135.5]],.016);
  ground.floor(concrete,[...path,[-559.1,-119.8],[-549.4,-126.6],[-547.855,-124.783],
    [-551.9,-118.9],[-538.2,-109.7],[-533.9,-109.9],[-533.1,-109.3],
    [-519.3,-98.5],[-495.5,-97.7],[-490.1,-104.4],[-466.7,-105],[-458.8,-105.2],
    [-443.9,-121.6],[-443.9,-135.6]],.024);
  // The two brick wings stop short of the court loop. The west return
  // meets the cutout in the existing paving around the dry basin.
  const axis=z=>-414.7-(z+105.4)*.019;
  const edge=(z,side)=>[axis(z)+side*6.48,z];
  ground.floor(clay,[[-437.5,-103.9],[-436.8,-136.3],[-436.8,-137.7],
    edge(-137.4,-1),edge(-103.7,-1)],.04);
  ground.floor(clay,[edge(-103.7,1),edge(-137,1),[-391.2,-136.4],[-392,-103.2]],.04);
  // Alternating full-width courses on the Market axis, ending at the
  // head of the crossing. Let the last course drop to the ramp landing.
  for(let i=0;i<25;i++){
    const a=-103.7-2*i,b=a-2;
    ground.floor(i%2?dark:light,[edge(a,-1),edge(a,1),edge(b,1),edge(b,-1)],
      i===24 ? (x,z)=>.012+.014*(z-b) : .04);
  }
  for(const [x,z] of courtPlazaPalms){
    ground.floor(dark,[[x-1,z-1],[x+1,z-1],[x+1,z+1],[x-1,z+1]],.046);
  }
}

// Quarter ellipses meet the surveyed crossing at a common tangent. Both
// wheel bands follow the same sweep, including the wider outside radius.
function bend(t){
  const x=-422.1+11.05*t,z=-100.42+11.07*t;
  return Array.from({length:25},(_,i)=>{
    const a=i*Math.PI/48;
    return [-403.25+(x+403.25)*Math.cos(a),-80+(z+80)*Math.sin(a)];
  });
}
const outer=bend(0),inner=bend(1);
const roadY=-.081,walkY=.019;

// Sweep the wearing course between the two curb ellipses. The
// concrete ribbons are part of the road section, with shallow seams
// on both sides. Ease the crown out before each pedestrian crossing.
function paveBend(ground,road,concrete){
  const poured=concrete.clone(),joint=road.clone(),lane=road.clone();
  poured.color.set('#aaa9a1');
  joint.color.set('#777877');
  lane.color.set('#b6bec5');
  const half=[0,.55,1.56,1.62,2.38,2.44];
  const offsets=[...half,11.05/2,...half.toReversed().map(d=>11.05-d)];
  const finishes=[road,lane,joint,poured,joint,lane];
  const paths=offsets.map(d=>bend(d/11.05));
  let last;
  for(let i=0;i<outer.length;i++){
    const rise=THREE.MathUtils.smoothstep(i,9,14)*(1-THREE.MathUtils.smoothstep(i,19,24));
    const row=paths.map((path,k)=>{
      const [x,z]=path[i],d=Math.min(offsets[k],11.05-offsets[k]);
      return [x,roadY+rise*.045*d/(11.05/2),z];
    });
    if(last)for(let k=1;k<row.length;k++){
      const m=finishes[Math.min(k-1,row.length-1-k)];
      ground.quad(m,last[k-1],last[k],row[k],row[k-1]);
    }
    last=row;
  }
}

// Keep the recessed entrances anchored to the brick apron. The two lines
// are the court-facing edges of the mapped Southern Pacific footprint.
function arcadeShade(){
  const canvas=document.createElement('canvas'),scale=10;
  canvas.width=72*scale;canvas.height=92*scale;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#000';ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.setTransform(scale,0,0,-scale,407*scale,4*scale);
  ctx.lineJoin='round';
  for(const [width,value] of [[4.8,32],[3.2,56],[1.9,86],[1.2,133]]){
    ctx.lineWidth=width;
    ctx.strokeStyle=`rgb(${value},0,0)`;
    ctx.beginPath();
    ctx.moveTo(-398.62,1.4);
    ctx.lineTo(-396.76,-80.89);
    ctx.lineTo(-331,-79.46);
    ctx.stroke();
  }
  return new GroundSunMask(new THREE.CanvasTexture(canvas),{
    origin:[-407,-88],axisU:[1,0],axisV:[0,1],size:[72,92],
    referenceHeight:.021,throwPerMetre:[0,0],shade:[.25,.31,.37],
  });
}

// Resurface the existing slab beside the Market walk. Stop at the end
// of the mapped arcade. These faces do not register any walking area.
function arcadePaving(batch,curb,brick,concrete,asphalt,white,solid,outerRamp,innerRamp){
  const clay=brick.clone();
  clay.map=brick.map.clone();
  clay.map.rotation=.0216;
  clay.color.set('#bdadb3');
  arcadeShade().apply(clay,new THREE.Vector3(1,0,0));
  const line=x=>[[x,-80],[x-1.76,1.4]];
  const a=line(-422.1),b=line(-411.05);
  batch.floor(asphalt,[...a,...b.toReversed()],roadY);
  curb([outerRamp.toe,a[1]],1);
  curb([innerRamp.toe,b[1]],-1);
  batch.floor(concrete,[a[1],[-429,1.4],[-427.3,-80],outerRamp.head,outerRamp.toe],walkY);
  batch.floor(concrete,[b[1],[-405,1.4],[-403.25,-80],innerRamp.head,innerRamp.toe],walkY);
  // Carry the red paving to the actual angled hotel wall and under
  // its recessed glass. The old rectangular apron left a strip of sky.
  const west=brick.clone();
  west.color.set('#cbb9b4');
  const shade=document.createElement('canvas');
  shade.width=256;shade.height=16;
  const ctx=shade.getContext('2d');
  const falloff=ctx.createLinearGradient(0,0,256,0);
  falloff.addColorStop(0,'#f00');falloff.addColorStop(.21,'#b00');
  falloff.addColorStop(.36,'#400');falloff.addColorStop(1,'#000');
  ctx.fillStyle=falloff;ctx.fillRect(0,0,256,16);
  new GroundSunMask(new THREE.CanvasTexture(shade),{
    origin:[-438.93,-84.49],axisU:[1,.0315],axisV:[-.0315,1],size:[10,87],
    referenceHeight:walkY,throwPerMetre:[0,0],shade:[.28,.34,.41],
  }).apply(west,new THREE.Vector3(1,0,0));
  batch.floor(west,[[-427.3,-80],[-429,1.4],[-441.64,1.4],[-439.07,-80]],walkY);
  batch.floor(west,[[-427.3,-80],[-439.07,-80],[-447,-82.8],[-447,-84.92],[-437.5,-84.5],[-427.2,-84.5]],walkY);
  // Muted red tiles turn onto Steuart beside the dark storefronts.
  batch.floor(clay,[[-405,1.4],[-403.25,-80],[-403.25,-86.03],
    [-338.55,-84.66],[-338.55,-79.51],[-396.5,-80.76],[-398.4,1.4]],.021);
  const paint=solid('#c3a45d');
  for(const d of [-.11,.11]){
    batch.strip(paint,[[-418.24+d,-79.95],[-419.95+d,1.4]],.1,roadY+.012);
  }
  // Short parking divider at the inside of the turn in the aerial.
  batch.strip(white,[[-413.5,-78.1],[-414.8,-18.4],[-412.66,-15.6]],.12,roadY+.012);
}

// The street widens slightly past the courts. Fit both parking
// shoulders between the pans and the bus lanes. The shallow crown
// and shoulder widths are estimates. Use the same triangles underfoot.
function courtRoad(ground,road,start,bend,end,loadingZ){
  const lane=road.clone();
  lane.color.set('#b6bec5');
  const shoulder=road.clone();
  shoulder.color.set('#939ca2');
  const seam=road.clone();
  seam.color.set('#72787b');
  const stations=[];
  const section=([x,z],rise)=>{
    const back=loadingZ(x);
    stations.push({x,z,back,rise});
    const at=(v,h)=>[x,roadY+rise*h,v];
    const edge=(v,dir)=>[at(v,0),at(v+dir*.55,.006),at(v+dir*.61,.011),
      at(v+dir*2.22,.021),at(v+dir*2.29,.021)];
    return [...edge(z,1),at((z+back)/2,.045),...edge(back,-1).reverse()];
  };
  const transition=(a,b)=>{
    const t=2.4/Math.abs(b[0]-a[0]);
    return a.map((v,i)=>v+t*(b[i]-v));
  };
  let prev=section(start,0);
  for(const p of [transition(start,bend),bend,transition(end,bend),end]){
    const next=section(p,p===end?0:1);
    for(let i=1;i<next.length;i++){
      const strip=Math.min(i,next.length-i);
      const mat=strip===5 ? lane : strip===2 || strip===4 ? seam : shoulder;
      ground.quad(mat,prev[i-1],prev[i],next[i],next[i-1]);
    }
    prev=next;
  }
  return stations;
}

export function buildCourtPlaza(batch,ground,wall,solid,brick,{asphalt,concrete,white,shade},westTrack,eastTrack){
  const plaza=plazaStone(concrete);
  promenade(ground,brick,plaza,shade);
  buildCourtStop(batch,ground,wall,concrete,plaza,solid,westTrack,eastTrack);
  const lip=solid('#b0aa9d'),gutter=concrete.clone();
  gutter.color.set('#96948e');
  const aggregate=new THREE.TextureLoader().load(new URL('./textures/herb-caen-asphalt.webp',import.meta.url).href);
  aggregate.colorSpace=THREE.SRGBColorSpace;
  aggregate.wrapS=aggregate.wrapT=THREE.RepeatWrapping;
  aggregate.repeat.setScalar(.19);
  aggregate.anisotropy=8;
  const road=asphalt.clone();
  road.userData.groundTiling=true;
  road.map=aggregate;
  road.color.set('#c8c6c1');
  const surround=plaza.clone();
  surround.color.set('#e6e4da');
  const west=-403.25,east=-397.45,low=-100.42,high=-89.35,run=1.48;
  // One shared cross-section at each station keeps the battered face,
  // rounded lip and shallow concrete pan connected through the bend.
  // The existing ground triangles still own both grades and ramp ends.
  const curb=(path,side,flare,stations)=>{
    if(stations){
      // Sample the curb and asphalt at the same cuts. Keep the original
      // tangents wherever the road returns to the level intersections.
      path=[...path.filter(([x])=>x<stations[0].x),
        ...stations.map(({x,z,back,rise})=>[x,side<0?z:back,rise]),
        ...path.filter(([x])=>x>stations.at(-1).x)];
    }
    let previous;
    for(const [i,[x,z,rise=0]] of path.entries()){
      const a=path[Math.max(0,i-1)],b=path[Math.min(path.length-1,i+1)];
      const dx=z===-80?0:b[0]-a[0],dz=x===west || x===east?0:b[1]-a[1];
      const scale=side/Math.hypot(dx,dz);
      const at=(d,y)=>[x+dz*scale*d,y,z-dx*scale*d];
      // Bring the entire curb section down to the crossing. Narrow the
      // back of the cap too, so it doesn't bury the edge of the flare.
      const t=flare ? flare(x,z) : 1;
      const top=roadY+(walkY-roadY)*t;
      const section=[
        at(-.16*t,top+.002),at(.028,top+.006),at(.052,top-.012*t+.003*(1-t)),
        at(.068+.024*rise,roadY+.014*t+.001*(1-t)),
        at(.14+.06*rise,roadY+.005-.004*rise),at(.53,roadY+.012),
        at(.55,roadY+.006*rise),
      ];
      if(previous){
        for(let k=1;k<section.length;k++){
          batch.quad(k<=3?lip:gutter,previous[k-1],previous[k],section[k],section[k-1]);
        }
      }
      previous=section;
    }
  };
  // The side crossing cuts both curbs near the start of the bend.
  // Share the actual ellipse samples with the ramp fan and gutter,
  // including the short flare on the straight side of the corner.
  function crossingRamp(path,side,last){
    const head=[path[0][0]+side*1.55,-80];
    const toe=[path[0][0]-.032,-78.52];
    const top=path.slice(0,last+1).map(([x,z])=>[x+side*1.55,z]);
    const at=([x,z],y)=>[x,y,z];
    const low=roadY+.012;
    ground.floor(surround,[toe,head,path[0]],(x,z)=>{
      const t=(z+80)/1.48;
      return low+(walkY-low)*(t+(x-path[0][0]+.032*t)/(side*1.55));
    });
    batch.quad(lip,at(toe,walkY),at(toe,roadY),at(path[0],roadY),at(path[0],low));
    let left=at(path[0],low),right=at(head,walkY);
    for(let i=1;i<=last;i++){
      const y=i===last ? walkY : roadY+.012;
      const foot=at(path[i],y),crest=at(top[i],walkY);
      ground.quad(surround,left,right,crest,foot);
      batch.quad(gutter,at(path[i-1],roadY),left,foot,at(path[i],roadY));
      left=foot;right=crest;
    }
    return {head,toe,edge:[...top,...path.slice(last)],curb:path.slice(last)};
  }
  const outside=crossingRamp(outer,-1,5),inside=crossingRamp(inner,1,11);
  arcadePaving(batch,curb,brick,surround,road,white,solid,outside,inside);
  paveBend(ground,road,concrete);
  // Keep the full width of the marked crossing. Cut triangular wings
  // from the adjacent sidewalks, using the bend's actual edge vertices.
  // The flare widths (about 1.1 m) and the ramp run are estimates.
  function flare(path,side){
    const [x,z]=path[0], [u,v]=path.at(-1);
    const crest=[x,z+side*run];
    const fraction=(a,b)=>(a-x)/(u-x)*(1-(v-z)/(side*run))+(b-z)/(side*run);
    ground.floor(concrete,[...path,crest],(a,b)=>roadY+(walkY-roadY)*fraction(a,b));
    return {
      crest,
      curb:(a,b)=>Math.abs(a-x)>=Math.abs(u-x) ? 1 : fraction(a,b),
    };
  }
  const outerFan=flare(outer.slice(-2).reverse(),-1);
  const innerFan=flare(inner.slice(-3).reverse(),1);
  ground.floor(surround,[...outside.edge.slice(0,-1),outerFan.crest,[west,-103.7],
    [-437.5,-103.9],[-437.5,-84.5],[-427.2,-84.5],[-427.3,-80]],walkY);
  ground.floor(surround,[...inside.edge.slice(0,-2),innerFan.crest,[west,-80]],walkY);
  curb(outside.curb,-1,outerFan.curb);curb(inside.curb,1,innerFan.curb);
  for(let i=0;i<8;i++){
    // The crossing bars stay straight even as both curbs turn away.
    const t=(i+.5)/8;
    batch.strip(white,[[-422.1+11.05*t,-80.12],[-421.58+11.56*t,-84.7]],.56,roadY+.002);
  }

  // Keep paint on the road. The original crossing ran up onto both
  // sidewalks and the nominal walk surface hid the bottom of the ramps.
  const strip=(a,b)=>[[west,a],[east,a],[east,b],[west,b]];
  // Inlay the bars between two narrow asphalt margins. Both ramp
  // toes meet this plane, including the small skew of the paint.
  const x0=west+.16,x1=east-.16;
  ground.floor(road,[[west,low],[x0,low],[x0,high],[west,high]],roadY);
  ground.floor(road,[[x1,low],[east,low],[east,high],[x1,high]],roadY);
  let previous=[[x0,low],[x1,low]];
  function course(mat,z,skew){
    const next=[[x0,z],[x1,z+skew]];
    ground.floor(mat,[...previous,next[1],next[0]],roadY);
    previous=next;
  }
  for(let i=0;i<9;i++){
    const z=low+.61+i*1.23;
    course(road,z-.28,.09);
    course(white,z+.28,.09);
  }
  course(road,high,0);
  for(const [z,side,back] of [[low,-1,-103.7],[high,1,-80]]){
    ground.floor(concrete,strip(z,z+side*run),(x,v)=>roadY+(walkY-roadY)*side*(v-z)/run);
    ground.floor(surround,strip(z+side*run,back),walkY);
  }

  // Match the existing Steuart junction and the opposite loading curb.
  const near=[[east,low],[-395.3,-100.36],[-360,-99.58],[-331.2,-98.95],
    [-316,-98.61],[-314,-98.75],[-312.5,-99.22],[-311.25,-100.02],[-309.9,-101.85]];
  // Continue the paired curbs past the tram stop to the west leg of
  // the Mission crossing. The last returns stop short of its ramp lips.
  // The court and Don Chee photographs put the loading lane directly
  // beside the brick walk. Keep the curb 1.23 m out from the mapped
  // tree row to clear the grates. Width and end tapers are estimates.
  const loadingZ=x=>-86.7+(x+390)*.020-1.23;
  const far=[[east,high],[-395.3,-89.29],[-393.8,-89.15],[-392.6,-88.90],
    [-389.1,-88.18],[-387.7,-87.99],[-386,loadingZ(-386)],
    [-295,loadingZ(-295)],[-293.5,-86.12],[-292.3,-86.36],[-289.6,-86.92],[-288.2,-87.01],
    [-236,-85.53],[-233.6,-85.2],[-232.35,-84.56],[-231.4,-83.46],[-230.95,-82.35]];
  // Sweep the curb into both ramp shoulders. Keep the opening between
  // them at street grade and carry the court asphalt up to the tram fork.
  const returnCurb=[[-295.1,-101.55],[-294.42,-100],[-293.2,-98.76],[-291.7,-97.94],[-288.2,-97.8],
    [-235.9,-96.84],[-233.65,-97.08],[-232.2,-97.79],[-231.3,-98.98],[-230.65,-100.24]];
  // Replace the flat reach opposite the two courts. Cut both ends
  // square to X on the surveyed curb lines, clear of the flares and
  // the switch apron. Keep the existing tapers beyond those cuts.
  const left=far[6],right=near[3];
  const nearLeft=[left[0],THREE.MathUtils.lerp(near[1][1],near[2][1],
    (left[0]-near[1][0])/(near[2][0]-near[1][0]))];
  const farRight=[right[0],loadingZ(right[0])];
  ground.floor(road,[near[0],near[1],nearLeft,...far.filter(([x])=>x<=left[0]).reverse()],roadY);
  ground.floor(road,[...near.filter(([x])=>x>=right[0]),[-309.9,-105.6],[-295.1,-105.25],
    ...returnCurb,...far.filter(([x])=>x>right[0]).reverse(),farRight],roadY);
  const stations=courtRoad(ground,road,nearLeft,near[2],right,loadingZ);
  // Blend the curb apron into the hotel walk over the last 60 cm.
  // The straight joint stays clear of the ramp at either end.
  const start=[-295.1,-102.24],end=[-230.65,-101.4];
  const shoulder=([x,z])=>[x,z+.6];
  ground.floor(surround,[...returnCurb,shoulder(end),shoulder(start)],walkY);
  const edge=([x,z])=>[x,.012,z],crest=([x,z])=>[x,walkY,z+.6];
  ground.quad(surround,edge(start),crest(start),crest(end),edge(end));
  curb(returnCurb,-1);
  for(const [path,side,back] of [
    [near,-1,[[-309.9,-102.8],[-331.2,-103.15],[-391.9,-103.2],[east,-103.7]]],
    [far,1,[[-230.95,-82.16],[-331.2,-84.48],[east,-85.91]]],
  ]){
    const [a,b]=path;
    const shoulder=[(a[0]+b[0])/2,(a[1]+b[1])/2];
    const wing=flare([a,shoulder],side);
    ground.floor(surround,[wing.crest,shoulder,...path.slice(1),...back],walkY);
    curb([a,shoulder,...path.slice(1)],side,wing.curb,stations);
  }
  // Follow the curb bevel down to the gutter, clear of its top surface.
  const paint=solid('#cbbb72');
  for(const [a,b] of [[-338.55,-333.46],[-333.43,-327.62],[-327.57,-320.95],[-320.92,-313.85]]){
    const point=(x,d,y)=>[x,y,loadingZ(x)-d];
    const profile=[[-.12,walkY+.009],[.03,walkY+.009],[.056,walkY-.011],[.072,roadY+.017]];
    for(let i=1;i<profile.length;i++){
      const p=profile[i-1],q=profile[i];
      batch.quad(paint,point(a,...p),point(b,...p),point(b,...q),point(a,...q));
    }
  }

  // Don Chee junction photographs show a continuous concrete apron
  // around the switchwork. Estimated saw cuts and outer radii follow
  // the two running curves, below the grooves and both crossing ramps.
  const slab=concrete.clone();
  slab.color.set('#bcb9b2');
  const throat=[[-324.8,-96.92],[-319,-96.85],[-315,-97.29],[-311.98,-98.39],
    [-309.65,-100.1],[-307.9,-102.13],[-306.11,-105.6],[-297.52,-105.6],
    [-297.88,-102],[-298.48,-99.4],[-299.33,-97.9],[-297.5,-95.26],
    [-294.68,-93.31],[-290.44,-91.37],[-290.51,-88.23],[-316.6,-88.79],
    [-319.53,-89.37],[-322.49,-91.39],[-324.8,-93.49]];
  ground.floor(slab,throat,-.067);
  const joint=solid('#75736d');
  for(const cut of [[throat[1],throat[16]],[throat[2],throat[15]],
      [throat[3],[-311.8,-88.69]],[throat[4],[-307.1,-88.59]],
      [throat[10],[-299.5,-88.43]],[throat[12],[-294.8,-88.33]],
      [throat[5],throat[9]]]){
    batch.strip(joint,cut,.044,-.061);
  }
  batch.strip(white,[[-396.4,-99.72],[-396.4,-89.73]],.32,-.059);
}

// Don Chee Way, looking inland in the 2017 station photograph. The
// rounded stones are set into the bed on both sides of each flangeway.
// One repeating relief map keeps the stones flush with the running rails.
function trackStones(concrete){
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=512;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#c2bcb4';
  ctx.fillRect(0,0,512,512);
  let seed=669627686;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  // Small aggregate in the exposed cement between stones.
  for(let i=0;i<24000;i++){
    ctx.fillStyle=i%2?'rgba(66,56,48,.19)':'rgba(251,247,238,.29)';
    ctx.fillRect(rand()*512,rand()*512,1.5,1.5);
  }
  // Separate the rounded relief from the albedo so dark cobbles rise
  // out of the concrete. Keep the mortar visible between staggered rows.
  const relief=document.createElement('canvas');
  relief.width=relief.height=512;
  const height=relief.getContext('2d');
  height.fillStyle='#303030';
  height.fillRect(0,0,512,512);
  for(let row=0;row<16;row++)for(let col=0;col<14;col++){
    const x=(col+.28+.44*(row%2)+.12*(rand()-.5))*512/14;
    const y=12+(row+.5+.15*(rand()-.5))*30.5;
    const r=10+rand()*4,angle=rand()*Math.PI;
    const tone=rand()>.48?'#58585d':'#777570';
    for(const cx of x<16?[x,x+512]:x>496?[x,x-512]:[x]){
      for(const g of [ctx,height]){
        g.save();
        g.translate(cx,y);
        g.rotate(angle);
        g.scale(r,r*.79);
        // Keep the light on the same side as the stones rotate.
        const dx=.32*Math.cos(angle)-.42*Math.sin(angle);
        const dy=-.42*Math.cos(angle)-.32*Math.sin(angle);
        const shade=g===ctx ? g.createRadialGradient(dx,dy,.06,0,0,1)
          : g.createRadialGradient(0,0,.05,0,0,1);
        shade.addColorStop(0,g===ctx?'#dbd8d2':'#f0f0f0');
        shade.addColorStop(.41,g===ctx?'#949599':'#dadada');
        shade.addColorStop(.76,g===ctx?tone:'#a3a3a3');
        shade.addColorStop(1,g===ctx?'#413f42':'#303030');
        g.fillStyle=shade;
        g.beginPath();
        g.arc(0,0,1,0,Math.PI*2);
        g.fill();
        g.restore();
      }
    }
  }
  // Transverse cast strips at the panel breaks, visible across the
  // full track bed in the stop photograph. Keep the rails continuous.
  ctx.fillStyle='#afaba5';ctx.fillRect(0,0,512,9);ctx.fillRect(0,502,512,10);
  ctx.fillStyle='#78736e';ctx.fillRect(0,0,512,3);
  ctx.fillStyle='#d1cac1';ctx.fillRect(0,3,512,2);
  const mat=concrete.clone(),map=new THREE.CanvasTexture(canvas);
  mat.map=map;
  mat.bumpMap=new THREE.CanvasTexture(relief);
  for(const texture of [map,mat.bumpMap]){
    texture.wrapS=texture.wrapT=THREE.RepeatWrapping;
    texture.anisotropy=8;
    texture.repeat.setScalar(1/2.6);
  }
  map.colorSpace=THREE.SRGBColorSpace;
  mat.color.set('#e0e1df');
  mat.bumpScale=.032;
  return mat;
}

// Don Chee Way, looking towards Steuart and back towards the ferry.
// Platform nodes and ramp ways 675498894/895 © OpenStreetMap contributors.
// Both ramps rise away from their shelters, clear of the two crossing
// walks. The concrete runs, lip projections and rise are photo estimates.
// Negative depth on both ramps faces the rails.
function boardingRamp(batch,w,length,m){
  const toe=.016,pad=.71,breakAt=length-2.12;
  const top=s=>toe+(pad-toe)*Math.min(1,s/breakAt);
  const point=(s,h,d)=>w.point(s,top(s)+h,d);
  for(const [a,b] of [[0,breakAt],[breakAt,length]]){
    const deck=(s,d)=>point(s,0,d);
    batch.quad(m.slab,deck(a,-.76),deck(a,.76),deck(b,.76),deck(b,-.76));
    for(const side of [-.76,.76]){
      const foot=s=>w.point(s,toe,side);
      const rim=s=>point(s,-.105,side);
      if(a===0){
        const start=breakAt*.105/(pad-toe);
        batch.triangle(m.base,foot(start),foot(b),rim(b));
        batch.quad(m.slab,deck(a,side),deck(b,side),rim(b),foot(start));
      }else{
        batch.quad(m.base,foot(a),foot(b),rim(b),rim(a));
        batch.quad(m.slab,deck(a,side),deck(b,side),rim(b),rim(a));
      }
    }
    const spans=Math.ceil((b-a)/1.78);
    for(const side of [-.7,.7]){
      // Leave the high loading edge open to the streetcar.
      if(side<0 && a===breakAt)continue;
      for(let i=0;i<spans;i++){
        const s=a+i*(b-a)/spans;
        beam(batch,m.rail,point(s,0,side),point(s,.99,side),.055);
      }
      for(const h of [.46,.84,.99])beam(batch,m.rail,point(a,h,side),point(b,h,side),.054);
    }
  }
  beam(batch,m.rail,point(breakAt,0,-.7),point(breakAt,.99,-.7),.055);
  const end=(d,h)=>w.point(length,h,d);
  batch.quad(m.base,end(-.76,toe),end(.76,toe),end(.76,pad),end(-.76,pad));
  for(const d of [-.7,0,.7])beam(batch,m.rail,point(length,0,d),point(length,.99,d),.059);
  for(const h of [.46,.84,.99])beam(batch,m.rail,point(length,h,-.7),point(length,h,.7),.054);
  w.box(m.base,breakAt,length,pad-.2,pad-.12,-1.03,-.76);
  w.box(m.edge,breakAt,length,pad-.12,pad,-1.07,-.76);
}

function courtPlatforms(batch,wall,solid,concrete){
  const slab=concrete.clone();
  slab.color.set('#c8c3b9');
  const base=solid('#b7bbb9');
  const curb=new THREE.TextureLoader().load(new URL('./textures/transit-curb.webp',import.meta.url).href);
  curb.colorSpace=THREE.SRGBColorSpace;
  curb.wrapS=THREE.RepeatWrapping;
  curb.repeat.set(1/2.7,1/.7);
  curb.anisotropy=4;
  base.userData={wallTiling:true,wallBasis:[1,1]};
  base.map=curb;
  const roof=solid('#c6dcda',.51);
  roof.emissive.set('#9cb3af');
  roof.emissiveIntensity=.55;
  roof.transparent=true;
  roof.opacity=.89;
  roof.depthWrite=false;
  const glass=new THREE.MeshBasicMaterial({color:'#b6d3d4',transparent:true,opacity:.34,
    side:THREE.DoubleSide,depthWrite:false});
  // Diagonal frit across the windbreak. Average the stripes when
  // their projected widths shrink below a pixel.
  glass.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec2 screenUV;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\nscreenUV=vec2(position.x+position.z,position.y);');
    shader.fragmentShader='varying vec2 screenUV;\n'+shader.fragmentShader.replace(
      '#include <opaque_fragment>',`
        float t=(screenUV.x+screenUV.y)*13.;
        float stripe=mix(step(.52,fract(t)),.48,smoothstep(.15,.65,fwidth(t)));
        float frit=stripe*smoothstep(.95,1.52,screenUV.y);
        diffuseColor.a=.20+.65*frit;
        outgoingLight=mix(outgoingLight,vec3(.83,.9,.88),frit);
        #include <opaque_fragment>
      `);
  };
  const m={slab,roof,glass,metal:solid('#abb6b8',.48),seat:solid('#969fa0',.47),
    frame:solid('#5a6566'),rail:solid('#26454d'),base,edge:solid('#edc148')};
  // The landing is at the far end of the mapped ramp. Start both
  // inclines on the existing platform, outside the walk rectangles.
  for(const [a,b] of [[[-306.9,-117.3],[-307.1,-108.1]],[[-295.9,-132.6],[-295.8,-140.8]]]){
    const w=wall(a,b);
    boardingRamp(batch,w,w.length,m);
  }
  for(const [x,z,sign] of [[-306.7,-128.6,1],[-295,-128.1,-1]]){
    const w=wall([x,z],[x+.02*sign,z-sign]);
    islandShelter(batch,w,m,.016);
    // The Steuart canopy has a glazed rear windbreak and a short
    // amber header above each end panel. Keep both ends unlettered.
    w.panel(glass,-1.86,1.86,.18,2.135,-.765);
    for(const u of [-1.93,1.93]){
      w.box(m.metal,u-.04,u+.04,.14,.21,-.75,.75);
      w.box(m.frame,u-.052,u+.052,2.13,2.35,-.77,.77);
      w.box(m.edge,u-.058,u+.058,2.15,2.24,-.76,.76);
    }
  }
  const layers=[[glass,'#333'],[roof,'#999'],[slab,'#fff'],[m.base,'#fff'],
    [m.metal,'#fff'],[m.frame,'#fff'],[m.rail,'#fff'],[m.seat,'#fff']];
  return GroundSunMask.fromTriangles(layers.map(([mat,ink])=>[batch.parts.get(mat),ink]),{
    origin:[-313,-144],axisU:[1,0],axisV:[0,1],size:[23,40],referenceHeight:.016,
    throwPerMetre:[-.64,.37],shade:[.34,.39,.46],
  });
}

// Fit the platform faces to the existing two track curves. Stop before
// the crossing ramp at Steuart. Widths and curb profiles are estimates.
function buildCourtStop(batch,ground,wall,concrete,plaza,solid,westTrack,eastTrack){
  const shadow=courtPlatforms(batch,wall,solid,concrete);
  const red=new THREE.Vector3(1,0,0);
  const stone=shadow.apply(trackStones(concrete),red);
  const lip=solid('#aaa6a0'),shade=solid('#746e64');
  shadow.apply(lip,red);
  const trackX=(path,z)=>{
    const i=path.findIndex(p=>p[1]>=z);
    const [x0,z0]=path[i-1],[x1,z1]=path[i];
    return x0+(x1-x0)*(z-z0)/(z1-z0);
  };
  const stations=[-153.2,-142.7,-136,-132.1,-121.6,-116.8,-109.6,-106.9,-105.6];
  const rows=stations.map(z=>{
    const west=trackX(westTrack,z),east=trackX(eastTrack,z);
    return {z,west,east,left:west-1.58,right:east+1.62};
  });
  const bed=-.066,level=.018;
  // Use MarketApproach's exact offset rail lines through the curve.
  // Slope each concrete shoulder up to the existing 14 cm channel.
  const channels=[westTrack,eastTrack].flatMap(path=>
    [-.7175,.7175].map(offset=>offsetPath(path,offset)));
  const edgeProfile=[[-.205,bed],[-.17,-.059],[-.089,-.054],[-.069,-.061],
    [.069,-.061],[.089,-.054],[.17,-.059],[.205,bed]];
  for(let i=1;i<rows.length;i++){
    const a=rows[i-1],b=rows[i];
    ground.floor(stone,[[a.left,a.z],[a.right,a.z],[b.right,b.z],[b.left,b.z]],bed);
    for(const path of channels){
      const x=trackX(path,a.z),u=trackX(path,b.z);
      const atA=([d,h])=>[x+d,h,a.z],atB=([d,h])=>[u+d,h,b.z];
      for(let j=1;j<edgeProfile.length;j++){
        const p=edgeProfile[j-1],q=edgeProfile[j];
        if(j===4)continue; // The running rail and groove own the centre.
        ground.quad(j===3||j===5?shade:lip,atA(p),atB(p),atB(q),atA(q));
      }
    }
    for(const [edge,sign] of [['left',-1],['right',1]]){
      const point=(row,d,h)=>[row[edge]+sign*d,h,row.z];
      const section=[[-.16,bed],[-.014,bed+.009],[.005,level-.019],[.036,level],[.29,level],[.31,.016]];
      for(let j=1;j<section.length;j++){
        const p=section[j-1],q=section[j];
        ground.quad(j===2?shade:lip,point(a,...p),point(b,...p),point(b,...q),point(a,...q));
      }
    }
  }
  // The court approach ends in a broad pale fan of concrete. Stay
  // clear of the terrace stair and the graded ramps at both ends.
  const finish=plaza.clone();
  finish.color.set('#e0ded9');
  // The platform walk is poured in broad concrete panels parallel
  // to the rails. Keep the smaller stone module on the palm walk.
  finish.map=plaza.map.clone();
  finish.map.matrix.set(1/14.4,-.02/14.4,307.9/14.4,0,1/17.6,-132.5/17.6,0,0,1);
  finish.bumpMap=finish.map;
  shadow.apply(finish,red);
  const left=rows.map(r=>[r.left-.30,r.z]);
  const right=rows.map(r=>[r.right+.30,r.z]);
  ground.floor(finish,[...left,[-331.2,-105.6],[-330.7,-138.72],[-327.6,-149],[-310.8,-153.2]],.016);
  ground.floor(finish,[...right,[-292.5,-105.6],[-292,-153.2]],.016);
  // Return the platform ends to the road grade below the last stones.
  for(const r of [rows[0],rows.at(-1)])for(const [edge,sign] of [['left',-1],['right',1]]){
    const x=r[edge];
    batch.quad(shade,[x,-.081,r.z],[x+.31*sign,-.081,r.z],
      [x+.31*sign,level,r.z],[x,level,r.z]);
  }
}

// Pale granular playing surfaces with darker compressed margins. Fit one
// non-repeating texture to each surveyed court so the wear follows the boards.
export function buildPlayingSurfaces(ground,wall,solid,courts){
  const board=solid('#817969'),endBoard=solid('#534f44');
  const width=1024,height=192;
  let seed=27146;
  const random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
  for(const [index,outline] of courts.entries()){
    // Both outlines start at a different corner of the shared divider.
    const a=outline[0],b=outline.at(-4),c=outline.at(-3);
    const surface=solid('#ffffff',.98);
    const pixels=new Uint8Array(width*height*4);
    for(let y=0;y<height;y++){
      const sweep=3*Math.cos(.23*y)+2*Math.sin(y*.52);
      for(let x=0;x<width;x++){
        const edge=Math.min(x,width-1-x,y,height-1-y);
        const worn=28*Math.exp(-edge*.21)+8*Math.exp(-edge*.05);
        const dust=4*Math.sin(x*.028+y*.13)+3*Math.cos(y*.056-x*.041);
        const grain=sweep-worn+dust+(random()-.5)*36;
        const i=(y*width+x)*4;
        pixels[i]=211+grain;pixels[i+1]=204+grain;pixels[i+2]=185+grain;pixels[i+3]=255;
      }
    }
    const map=new THREE.DataTexture(pixels,width,height);
    map.colorSpace=THREE.SRGBColorSpace;
    map.generateMipmaps=true;map.minFilter=THREE.LinearMipmapLinearFilter;
    map.magFilter=THREE.LinearFilter;map.anisotropy=8;
    // SurfaceBatch uses (x, -z). Project along the long axis of the court.
    const [x,z]=b,dx=c[0]-x,dz=c[1]-z,ex=a[0]-x,ez=a[1]-z;
    const det=dx*ez-dz*ex;
    map.matrixAutoUpdate=false;
    map.matrix.set(ez/det,ex/det,(z*ex-x*ez)/det,
      -dz/det,-dx/det,(x*dz-z*dx)/det,0,0,1);
    map.needsUpdate=true;
    surface.map=map;surface.userData.groundTiling=true;
    ground.floor(surface,outline,.075);
    for(let i=1;i<outline.length;i++){
      if(index && i===outline.length-1)continue; // Shared centre board.
      const f=wall(outline[i-1],outline[i]);
      const end=f.length<10;
      f.box(end?endBoard:board,0,f.length,.04,end ? .224 : .18,-.065,.065);
    }
  }
}
