// Plan in local metres, © OpenStreetMap contributors: wharf 575233151,
// terminal 262476981, lawn/planting 565797493–500 and footways 1217947929–32.
// Elevations, roof breaks and furniture sizes estimated from the Port's
// Cruise Terminal Plaza photograph and SF Public Works' Cruise Ship Terminal gallery.
import * as THREE from 'three';
import {buildCruiseTerminal, allowTerminalArcade, terminalZone} from './CruiseTerminalFacade.js';
import plan from './CruisePlazaPlan.json';
import {pierPoint as xy, pierCoordinates} from './PierOne.js';
import {allowFootprint} from './WalkableFootprint.js';
import {facadeLettering} from './FacadeLettering.js';
import {beam, parkBench, turned} from './WaterfrontFixtures.js';

const deck=1.06, street=.055;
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
  return u < -908 && u > -1066 && v>0 && v<104 ? zone : null;
}
export const cruiseTerrainCut=[p=>pierCoordinates(p[0],p[2])[0]+1066,p=>-908-pierCoordinates(p[0],p[2])[0],
  p=>pierCoordinates(p[0],p[2])[1]+44,p=>104-pierCoordinates(p[0],p[2])[1]];

function strip(a,b,half,from=0,to=1){
  const dx=b[0]-a[0],dz=b[1]-a[1],scale=half/Math.hypot(dx,dz);
  return [[from,1],[to,1],[to,-1],[from,-1]].map(([t,k])=>[a[0]+dx*t-dz*scale*k,a[1]+dz*t+dx*scale*k]);
}
const entry=strip(...steps,2.7,-2.7,2),ramp=strip(...northRamp,2.05,-.1,1.17);
const pylon=[-925.4,17.05];
export function allowCruisePlaza(extend,colliders){
  allowTerminalArcade(extend,colliders);
  for(const ring of [lower,upper,entry,ramp])allowFootprint(ring.map(xy),extend,.15,.42);
  function block(p,radius,name){
    const [x,z]=xy(p);colliders.push({name,minX:x-radius,maxX:x+radius,minZ:z-radius,maxZ:z+radius});
  }
  for(const p of plan.lamps)block(p,.17,'Pier 27 light standard');
  for(const p of plan.trees)block(p,.32,'Plaza cypress');
  block(pylon,.43,'Pier 27 wayfinding');
  for(const p of plan.benches)for(const dx of [-.76,-.25,.25,.76])block([p[0]+dx,p[1]],.28,'Plaza bench');
  // The low beds stand above the paving. Follow each perimeter through the
  // L-shaped corner bed so its adjacent paved routes remain open.
  for(const ring of plan.beds)for(let i=0;i<ring.length;i++){
    const a=ring[i],b=ring[(i+1)%ring.length],n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.60);
    for(let k=0;k<n;k++)block([a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n],.16,'Raised planting bed');
  }
}

function plazaPlants(batch,solid,parent){

  let seed=27231;
  const rand=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
  function inside(p,ring){
    let inRing=false;
    for(let i=0,j=ring.length-1;i<ring.length;j=i++){
      const [a,b]=ring[i],[c,d]=ring[j];
      if((b>p[1])!==(d>p[1]) && p[0]<(c-a)*(p[1]-b)/(d-b)+a)inRing=!inRing;
    }
    return inRing;
  }
  // Build a tuft once. Broad basal leaves arch down while seed heads
  // catch the light above them. Variation is deterministic per clump.
  const canvas=document.createElement('canvas');canvas.width=256;canvas.height=192;
  const ctx=canvas.getContext('2d');
  for(let i=0;i<230;i++){
    const tip=rand(),spread=rand()**.75,sign=rand()<.5?-1:1;
    const root=128+sign*rand()*29,end=128+sign*spread*125;
    const h=37+rand()*59+(1-spread)*75;
    ctx.fillStyle=['#677534','#7b853c','#909042','#aca253','#999a45','#b8aa68'][i%6];
    ctx.beginPath();ctx.moveTo(root-2.6,192);
    ctx.quadraticCurveTo(root+(end-root)*.48,192-h*1.44,end,192-h*(.54+.42*tip));
    ctx.quadraticCurveTo(root+(end-root)*.40,192-h*1.27,root+2.1,192);ctx.fill();
  }
  const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;
  const positions=[],uv=[];
  for(let j=0;j<3;j++){
    const a=j*Math.PI/3,c=Math.cos(a)*.56,s=Math.sin(a)*.56;
    for(const [k,h] of [[-1,0],[1,0],[1,1],[-1,0],[1,1],[-1,1]]){
      positions.push(k*c,h*.82,k*s);uv.push((k+1)/2,h);
    }
  }
  const transforms=[],dummy=new THREE.Object3D();
  for(const ring of [bed,...plan.beds]){
    const us=ring.map(p=>p[0]),vs=ring.map(p=>p[1]);
    for(let u=Math.min(...us);u<Math.max(...us);u+=.78)for(let v=Math.min(...vs);v<Math.max(...vs);v+=.76){
      const p=[u+rand()*.62,v+rand()*.59];if(!inside(p,ring))continue;
      const [x,z]=xy(p),scale=.74+.60*rand();
      dummy.position.set(x,deck+.14,z);dummy.rotation.y=rand()*6.28;
      dummy.scale.set(scale,scale*(.8+.66*rand()),scale);dummy.updateMatrix();
      transforms.push(dummy.matrix.clone());
    }
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  const sedges=new THREE.InstancedMesh(geometry,new THREE.MeshBasicMaterial({map,alphaTest:.40,side:THREE.DoubleSide}),transforms.length);
  transforms.forEach((matrix,i)=>sedges.setMatrixAt(i,matrix));
  sedges.name='Pier 27 ornamental grasses';sedges.computeBoundingSphere();parent.add(sedges);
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

export function buildCruisePlaza(batch,ground,wall,solid,parent,instanceFixture,{concrete,roads,paving}){
  const w=(a,b)=>wall(xy(a),xy(b)),fill=(ring,y,mat=concrete)=>ground.floor(mat,ring.map(xy),y);
  const iron=solid('#76817f'),edge=solid('#aaa99c'),blue=solid('#2f6893'),soil=solid('#757549');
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
  fill(plan.apron,street-.01);fill(entry,street);fill(lower,street);fill(upper,deck);
  fill(plan.grass,deck+.014,grass);
  for(const ring of [bed,...plan.beds]){
    fill(ring,deck+.14,soil);
    ring.forEach((a,i)=>{const f=w(a,ring[(i+1)%ring.length]);f.box(edge,0,f.length,ring===bed?street:deck,deck+.16,-.055,.055);});
  }
  for(let i=0;i<6;i++){
    const ring=strip(...steps,2.7,i/6,(i+1)/6),y=street+(deck-street)*(i+1)/6;
    fill(ring,y);const f=w(ring[3],ring[0]);f.box(edge,0,f.length,street,y,-.025,.025);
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
  fill(ramp,(x,z)=>street+(deck-street)*Math.max(0,Math.min(1,((x-f.origin[0])*f.tx+(z-f.origin[1])*f.tz)/f.length)));
  for(const i of [0,1]){
    const fence=w(plan.fence[i],plan.fence[i+1]);fence.box(iron,0,fence.length,deck+2.62,deck+2.68,-.035,.035);
    for(let x=0;x<fence.length;x+=.17)fence.box(iron,x,x+.017,deck,deck+2.62,-.018,.018);
    for(let x=0;x<fence.length;x+=2.42)fence.box(edge,x,x+.064,deck,deck+2.72,-.04,.04);
  }
  const sign=w(pylon,[pylon[0]+.68,pylon[1]+.73]);
  sign.box(edge,-.49,.49,deck,deck+4.28,-.12,.12);
  facadeLettering(parent,sign,'27',0,deck+3.05,.135,.85,.87,'#17539b','Arial');
  const benchM={iron,slats:['#91755a','#9f8061','#b29370'].map(c=>solid(c))};
  const matrices=plan.benches.map(([u,v])=>{
    const [x,z]=xy([u,v]),f=w([u,v],[u+1,v]);
    return new THREE.Matrix4().makeRotationY(-Math.atan2(f.tz,f.tx)).setPosition(x,deck,z);
  });
  instanceFixture(parent,'Cruise plaza benches',matrices,(b,f)=>parkBench(b,f,benchM));
  for(const [u,v] of plan.lamps){
    const f=w([u,v],[u+.68,v+.73]);f.box(edge,-.075,.075,deck,deck+7.3,-.065,.065);
    for(const s of [-1,1]){
      f.box(iron,Math.min(0,s*.87),Math.max(0,s*.87),deck+7.22,deck+7.32,-.16,.16);
    }
    if(v>24)f.box(blue,.10,.64,deck+4.32,deck+6.58,-.031,.031);
  }
  plazaPlants(batch,solid,parent);
  buildCruiseTerminal(batch,ground,wall,parent,solid,concrete,deck);
}
