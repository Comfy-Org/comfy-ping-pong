// Plan in local metres, © OpenStreetMap contributors: wharf 575233151,
// terminal 262476981, lawn/planting 565797493–500 and footways 1217947929–32.
// Elevations, roof breaks and furniture sizes estimated from the Port's
// Cruise Terminal Plaza photograph and SF Public Works' Cruise Ship Terminal gallery.
import * as THREE from 'three';
import {buildArrivalPlaza,allowArrivalPlaza,arrivalZone} from './CruiseArrivalPlaza.js';
import {GroundSunMask} from './GroundSunMask.js';
import {buildCruiseTerminal, allowTerminalArcade, terminalZone} from './CruiseTerminalFacade.js';
import {buildOrnamentalBeds} from './OrnamentalBeds.js';
import plan from './CruisePlazaPlan.json';
import {pierPoint as xy, pierCoordinates} from './PierOne.js';
import {allowFootprint} from './WalkableFootprint.js';
import {facadeLettering} from './FacadeLettering.js';
import {beam, parkBench, turned} from './WaterfrontFixtures.js';

const deck=1.06, street=.055;
// Model-space calibration shared by the materials and the offline shadow bake.
// The bin and pylon shadows in the Public Works photograph set the direction.
const sunOrigin=xy([-1072,-2]);
const relativeAxis=point=>xy(point).map((value,index)=>value-sunOrigin[index]);
export const cruisePlazaSun={
  origin:sunOrigin,axisU:relativeAxis([-1071,-2]),axisV:relativeAxis([-1072,-1]),
  size:[168,120],throwPerMetre:[.20,2.03],referenceHeight:deck,
  // RGB stores occlusion above the deck, soil and lower sidewalk respectively.
  casterCutoffs:[deck+.035,deck+.173,street+.024],shade:[.14,.25,.41],
};
const curb=[[-907,5.54],[-992.55,6.23],[-1029.77,3.94],[-1056,.7]];
const bed=plan.streetBed;
const lower=[...curb,[-1056,11],...bed.slice(0,10),[-917.88,13.84],[-907,24.55]];
const upper=[[-920.36,19.85],[-935.95,33.36],[-1010.46,102.73],...plan.terminal.slice(16),
  plan.terminal[0],[-1037.34,64],[-1055,42.5],[-1064,30.4],[-1052.2,12],...bed.slice(10).reverse(),[-923.84,13.61],[-924.00,15.87]];
const steps=[[-920.68,16.49],[-922.18,17.86]];
const northRamp=[[-1048.62,4.83],[-1050.28,12.97]];
const zone={id:'cruise-terminal-plaza',name:'Pier 27 · Cruise Terminal Plaza'};
export const cruiseMedianPalms=plan.medianPalms.map(xy);
export function cruisePlazaZone(x,z) {
  const [u,v]=pierCoordinates(x,z);
  const terminal=terminalZone(u,v,zone);
  if(terminal)return terminal;
  if(u< -1064){
    const arrival=arrivalZone(u,v);
    if(arrival)return arrival;
  }
  return u < -908 && u > -1066 && v>0 && v<104 ? zone : null;
}
export const cruiseTerrainCut=[p=>pierCoordinates(p[0],p[2])[0]+1066,p=>-908-pierCoordinates(p[0],p[2])[0],
  p=>pierCoordinates(p[0],p[2])[1]+44,p=>104-pierCoordinates(p[0],p[2])[1]];

function strip(a,b,half,from=0,to=1){
  const dx=b[0]-a[0],dz=b[1]-a[1],scale=half/Math.hypot(dx,dz);
  return [[from,1],[to,1],[to,-1],[from,-1]].map(([t,k])=>[a[0]+dx*t-dz*scale*k,a[1]+dz*t+dx*scale*k]);
}
const entry=strip(...steps,2.7,-2.7,2),ramp=strip(...northRamp,2.05,-.1,1.17);
// The terminal and Embarcadero beds follow OSM. The low silver wedge
// and benches at the south tip are estimated from the Public Works view
// along the fence and the aerial outline relative to the first narrow bed.
const silverBed=[[-941.2,23.35],[-941.3,26.32],[-942.0,27.72],[-949.72,37.42],
  [-952.1,35.65],[-952.62,32.70],[-945.24,23.45]];
const raisedBeds=[silverBed,...plan.beds];
const plants=[
  {ring:bed,kind:'green',spacing:1.24},
  {ring:silverBed,kind:'silver',spacing:.63},
  {ring:plan.beds[0],kind:'bronze',spacing:.78},
  {ring:plan.beds[1],kind:'bronze',spacing:.85},
  {ring:plan.beds[2],kind:'straw',spacing:1.12},
  {ring:plan.beds[3],kind:'straw',spacing:1.02},
  {ring:plan.beds[4],kind:'green',spacing:1.07},
];
const walkBenches=[[-945.52,32.89],[-947.49,35.22],[-976.3,60.97],[-978.31,62.83]];
const benchGroups=[
  {sites:plan.benches,along:[-1,0]},
  {sites:walkBenches,along:[-.73,.683]},
];
const litterBin=[-943.68,30.90];
const pylon=[-925.4,17.05];
export function allowCruisePlaza(extend,colliders){
  allowTerminalArcade(extend,colliders);
  allowArrivalPlaza(extend,colliders);
  for(const ring of [lower,upper,entry,ramp])allowFootprint(ring.map(xy),extend,.15,.42);
  function block(p,radius,name){
    const [x,z]=xy(p);colliders.push({name,minX:x-radius,maxX:x+radius,minZ:z-radius,maxZ:z+radius});
  }
  for(const p of plan.lamps)block(p,.17,'Pier 27 light standard');
  for(const p of plan.trees)block(p,.32,'Plaza cypress');
  block(pylon,.43,'Pier 27 wayfinding');
  for(const {sites,along} of benchGroups)for(const [u,v] of sites){
    for(const d of [-1.16,-.76,-.38,0,.38,.76,1.16])block([u+d*along[0],v+d*along[1]],.28,'Plaza bench');
  }
  block(litterBin,.28,'Plaza litter bin');
  // The low beds stand above the paving. Follow each perimeter through the
  // L-shaped corner bed so its adjacent paved routes remain open.
  for(const ring of raisedBeds)for(let i=0;i<ring.length;i++){
    const a=ring[i],b=ring[(i+1)%ring.length],n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.60);
    for(let k=0;k<n;k++)block([a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n],.16,'Raised planting bed');
  }
}

function plazaPlants(batch,solid,parent){
  let seed=27231;
  const rand=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
  buildOrnamentalBeds(parent,[...plants,...plan.arrivalBeds.map((ring,i)=>({ring,kind:'green',accent:i%2?'straw':'bronze',spacing:i%2?.67:.73,height:1.61}))],xy,deck+.145);
  const bark=solid('#68594c'),needles=['#394f3b','#495e41','#55694b'].map(c=>solid(c));
  for(const p of plan.trees){
    const [x,z]=xy(p),h=5.4+rand()*1.6;
    turned(batch,bark,x,z,[[deck,.27],[h+deck,.085]],9);
    for(let j=0;j<105;j++){
      const a=rand()*Math.PI*2,t=rand(),r=(1-t)*2.4+.16,spread=.15+.46*(1-t);
      const c=Math.cos(a),s=Math.sin(a),y=deck+1.36+(h-1.05)*t;
      const tip=[x+(r+.35)*c,y+.35+rand()*.34,z+(r+.35)*s];
      const left=[x+c*r*.73-s*spread,y-.20,z+s*r*.73+c*spread],right=[x+c*r*.73+s*spread,y-.20,z+s*r*.73-c*spread];
      batch.quad(needles[j%3],[x,y+.53,z],left,tip,right);
    }
  }
}

// The south approach signs share a printed face. Draw the typography once,
// preserving the narrow proportions of the lettering in the Public Works view.
function pierSignFace(banner){
  const canvas=document.createElement('canvas');
  canvas.width=256;canvas.height=banner?640:1024;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle=banner?'#19609d':'#89919d';ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.fillStyle=banner?'#e3eef1':'#2177be';ctx.fillRect(0,0,banner?256:8,banner?155:1024);
  ctx.fillStyle='#104e96';ctx.textAlign='right';
  ctx.save();ctx.translate(banner?18:175,banner?126:302);ctx.rotate(Math.PI/2);
  ctx.font='bold '+(banner?37:67)+'px Arial';ctx.fillText('PIER',0,0,banner?111:149);ctx.restore();
  ctx.font='bold '+(banner?124:177)+'px Arial';ctx.fillText('27',banner?244:242,banner?120:456,banner?176:206);
  ctx.fillStyle='#f4f5f4';ctx.textAlign='center';
  const y=banner?238:705;
  ctx.font='bold 21px Arial';ctx.fillText('JAMES R. HERMAN',128,y,214);
  ctx.fillText('CRUISE TERMINAL',128,y+28,214);
  ctx.fillRect(22,y+44,212,2);
  ctx.font='16px Arial';ctx.fillText('PORT OF SAN FRANCISCO',128,y+67,212);
  const map=new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=8;
  return new THREE.MeshStandardMaterial({map,roughness:.72,side:THREE.DoubleSide});
}

export function buildCruisePlaza(batch,ground,wall,solid,parent,instanceFixture,{concrete,roads,paving}){
  const w=(a,b)=>wall(xy(a),xy(b)),fill=(ring,y,mat=concrete)=>ground.floor(mat,ring.map(xy),y);
  const iron=solid('#76817f'),edge=solid('#aaa99c'),blue=solid('#2f6893'),soil=solid('#ffffff');
  const grass=solid('#ffffff');
  const size=256,pixels=new Uint8Array(size*size*4);
  let seed=27005;
  for(let i=0;i<size*size;i++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const u=i%size*2*Math.PI/size,v=Math.floor(i/size)*2*Math.PI/size;
    const value=(seed/4294967296-.5)*43+4*Math.sin(u*3+Math.cos(v))+3*Math.cos(v*4+Math.sin(u))+3*Math.sin(u+v);
    pixels.set([114+value,137+value,78+value*.75,255],i*4);
  }
  const turf=new THREE.DataTexture(pixels,size,size);
  turf.colorSpace=THREE.SRGBColorSpace;turf.wrapS=turf.wrapT=THREE.RepeatWrapping;
  turf.generateMipmaps=true;turf.minFilter=THREE.LinearMipmapLinearFilter;turf.magFilter=THREE.LinearFilter;
  turf.repeat.setScalar(.11);turf.anisotropy=8;turf.needsUpdate=true;
  grass.map=turf;grass.userData.groundTiling=true;
  // Dark gravel shows between the separated crowns. Use a different
  // scale from the lawn so the aggregate is legible at the player's feet.
  const gravelPixels=new Uint8Array(128*128*4);
  for(let i=0;i<128*128;i++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const value=55+42*(seed/4294967296)**2;
    gravelPixels.set([value,value-2,value-6,255],i*4);
  }
  const gravel=new THREE.DataTexture(gravelPixels,128,128);
  gravel.colorSpace=THREE.SRGBColorSpace;gravel.wrapS=gravel.wrapT=THREE.RepeatWrapping;
  gravel.generateMipmaps=true;gravel.minFilter=THREE.LinearMipmapLinearFilter;gravel.magFilter=THREE.LinearFilter;
  gravel.repeat.setScalar(1.6);gravel.anisotropy=4;gravel.needsUpdate=true;
  soil.map=gravel;soil.userData.groundTiling=true;
  // Broad cool-grey pavers run with the bayside fence. Keep their joints
  // and fine aggregate in one repeating texture across the upper plaza.
  const pavement=solid('#ffffff'),paverSize=512,paverPixels=new Uint8Array(paverSize*paverSize*4);
  const finishes=[[156,162,173],[161,160,157],[156,159,170],[165,169,174],[154,163,174],[166,163,157]];
  const stones=Array.from({length:32},()=>{
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    return finishes[Math.floor(seed/4294967296*finishes.length)];
  });
  for(let y=0;y<paverSize;y++)for(let x=0;x<paverSize;x++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const row=Math.floor(y/64),col=Math.floor(x/128),tint=stones[row*4+col];
    const a=x*2*Math.PI/paverSize,b=y*2*Math.PI/paverSize;
    const mottling=3*Math.sin(5*a+2*b+Math.cos(3*b))+2*Math.cos(3*b+Math.sin(4*a));
    const grain=(seed/4294967296-.5)*15;
    const joint=(x%128===0 || y%64===0) ? .73 : 1;
    const i=(y*paverSize+x)*4;
    for(let k=0;k<3;k++)paverPixels[i+k]=(tint[k]+mottling+grain)*joint;
    paverPixels[i+3]=255;
  }
  const pavers=new THREE.DataTexture(paverPixels,paverSize,paverSize);
  pavers.colorSpace=THREE.SRGBColorSpace;pavers.wrapS=pavers.wrapT=THREE.RepeatWrapping;
  pavers.generateMipmaps=true;pavers.minFilter=THREE.LinearMipmapLinearFilter;pavers.magFilter=THREE.LinearFilter;
  const axis=w(plan.fence[0],plan.fence[1]);
  pavers.rotation=-Math.atan2(axis.tz,axis.tx);
  pavers.repeat.setScalar(1/9.6);pavers.anisotropy=8;pavers.needsUpdate=true;
  pavement.map=pavers;pavement.userData.groundTiling=true;
  const sun=new GroundSunMask(new URL('./textures/pier-27-sunmask.webp',import.meta.url).href,cruisePlazaSun);
  const deckMask=new THREE.Vector3(1,0,0),bedMask=new THREE.Vector3(0,1,0),lowerMask=new THREE.Vector3(0,0,1);
  sun.apply(pavement,deckMask);sun.apply(grass,deckMask);sun.apply(soil,bedMask);
  const lowerConcrete=sun.apply(concrete.clone(),lowerMask);
  const stairConcrete=sun.apply(concrete.clone(),deckMask);
  // Match the Pier 23 carriageway at the southern joint and follow the bend.
  for(let i=1;i<curb.length;i++){
    const a=curb[i-1],b=curb[i];
    const band=(lo,hi)=>[[a[0],a[1]+lo],[b[0],b[1]+lo],[b[0],b[1]+hi],[a[0],a[1]+hi]];
    fill(band(-48,0),-.09,roads);fill(band(-23,-10.9),-.08,paving);
    for(const offset of [-15.06,-18.74]){
      const f=w([a[0],a[1]+offset],[b[0],b[1]+offset]);
      for(const side of [-.7175,.7175])f.box(iron,0,f.length,-.08,-.055,side-.04,side+.04);
      beam(batch,iron,f.point(0,5.78,0),f.point(f.length,5.78,0),.02);
    }
  }
  batch.floor(solid('#71929b'),[[-908,6],[-1240,-1],[-1240,650],[-908,650]].map(xy),-2.2);
  for(let i=0;i<plan.apron.length;i++){
    const edgeWall=w(plan.apron[i],plan.apron[(i+1)%plan.apron.length]);
    edgeWall.box(iron,0,edgeWall.length,-1.92,street-.01,-.12,.12);
  }
  fill(plan.apron,street-.01,lowerConcrete);fill(entry,street,lowerConcrete);fill(lower,street,lowerConcrete);fill(upper,deck,pavement);
  fill(plan.grass,deck+.014,grass);
  for(const ring of [bed,...raisedBeds]){
    fill(ring,deck+.14,soil);
    ring.forEach((a,i)=>{const f=w(a,ring[(i+1)%ring.length]);f.box(edge,0,f.length,ring===bed?street:deck,deck+.16,-.055,.055);});
  }
  for(let i=0;i<6;i++){
    const ring=strip(...steps,2.7,i/6,(i+1)/6),y=street+(deck-street)*(i+1)/6;
    fill(ring,y,stairConcrete);const f=w(ring[3],ring[0]);f.box(edge,0,f.length,street,y,-.025,.025);
  }
  const cheek=w([-928.68,13.72],[-924.25,13.57]);
  cheek.box(edge,0,cheek.length,street,deck+.31,-.38,.07);
  facadeLettering(parent,cheek,'CRUISE TERMINAL PLAZA',cheek.length/2,.95,.081,4.03,.30,'#414440','Arial');
  facadeLettering(parent,cheek,'PORT OF SAN FRANCISCO',cheek.length/2,.67,.081,2.44,.16,'#4d504d','Arial');
  for(const side of [-2.52,2.52]){
    const f=w(...steps);beam(batch,iron,f.point(-.35,.87,side),f.point(f.length+.35,deck+.81,side),.052);
    for(const t of [0,1])beam(batch,iron,f.point(t*f.length,street+(deck-street)*t,side),f.point(t*f.length,.94+(deck-street)*t,side),.049);
  }
  const f=w(...northRamp);
  fill(ramp,(x,z)=>street+(deck-street)*Math.max(0,Math.min(1,((x-f.origin[0])*f.tx+(z-f.origin[1])*f.tz)/f.length)),stairConcrete);
  for(const i of [0,1]){
    const fence=w(plan.fence[i],plan.fence[i+1]);fence.box(iron,0,fence.length,deck+2.62,deck+2.68,-.035,.035);
    for(let x=0;x<fence.length;x+=.17)fence.box(iron,x,x+.017,deck,deck+2.62,-.018,.018);
    for(let x=0;x<fence.length;x+=2.42)fence.box(edge,x,x+.064,deck,deck+2.72,-.04,.04);
  }
  const sign=w(pylon,[pylon[0]+.68,pylon[1]+.73]);
  sign.box(iron,-.50,.50,deck,deck+.33,-.14,.14);
  sign.box(blue,-.485,.485,deck+.33,deck+4.28,-.12,.12);
  const printedFace=(frame,along,y,depth,width,height)=>{
    const pose=new THREE.Matrix4().makeRotationY(-Math.atan2(frame.tz,frame.tx));
    return pose.scale(new THREE.Vector3(width,height,1)).setPosition(...frame.point(along,y,depth));
  };
  const printPlane=new THREE.PlaneGeometry(1,1);
  const signFace=new THREE.Mesh(printPlane,pierSignFace(false));
  signFace.applyMatrix4(printedFace(sign,0,deck+2.31,.123,.966,3.94));parent.add(signFace);
  const benchM={iron,slats:['#91755a','#9f8061','#b29370'].map(c=>solid(c))};
  const matrices=[];
  for(const {sites,along} of benchGroups)for(const [u,v] of sites){
    const [x,z]=xy([u,v]),f=w([u,v],[u+along[0],v+along[1]]);
    const pose=new THREE.Matrix4().makeRotationY(-Math.atan2(f.tz,f.tx)).setPosition(x,deck,z);
    pose.scale(new THREE.Vector3(1.27,1,1));matrices.push(pose);
  }
  instanceFixture(parent,'Cruise plaza benches',matrices,(b,f)=>parkBench(b,f,benchM));
  const [bx,bz]=xy(litterBin);
  const profile=[[0,.22],[.08,.26],[.10,.30],[.85,.30],[.87,.31]].map(([h,r])=>[deck+h,r]);
  turned(batch,iron,bx,bz,profile,20);
  const cap=[[.85,.305],[.88,.23],[.88,.17],[1.04,.16],[1.06,.32],[1.09,.32],[1.15,.10],[1.15,0]];
  turned(batch,edge,bx,bz,cap.map(([h,r])=>[deck+h,r]),20);
  const banners=[],reverseBanner=solid('#759dc1');
  for(const [u,v] of plan.lamps){
    const f=w([u,v],[u+.68,v+.73]);f.box(edge,-.075,.075,deck,deck+7.3,-.065,.065);
    for(const s of [-1,1]){
      f.box(iron,Math.min(0,s*.87),Math.max(0,s*.87),deck+7.22,deck+7.32,-.16,.16);
    }
    if(v>23){
      banners.push(printedFace(f,-.42,deck+5.66,.03,.64,2.4));
      f.panel(reverseBanner,.10,.74,deck+4.91,deck+6.86,.03);
    }
  }
  const bannerMaterial=pierSignFace(true);
  const flags=new THREE.InstancedMesh(printPlane,bannerMaterial,banners.length);
  banners.forEach((matrix,i)=>flags.setMatrixAt(i,matrix));parent.add(flags);
  const apronAsphalt=buildArrivalPlaza(batch,ground,wall,solid,parent,{concrete,soil});
  plazaPlants(batch,solid,parent);
  buildCruiseTerminal(batch,ground,wall,parent,solid,concrete,deck,instanceFixture,bannerMaterial,apronAsphalt);
}
