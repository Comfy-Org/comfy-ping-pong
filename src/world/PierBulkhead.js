// The monumental pavilions at Piers 3 and 5 share a classical arch and pediment.
import * as THREE from 'three';
import { archedBay, reflectionBox, pierCoordinates, pierPoint as xy } from './PierOne.js';
import { CurtainWallGlazing } from './CurtainWallGlazing.js';
import { facadeLettering } from './FacadeLettering.js';
import { turned, beam } from './WaterfrontFixtures.js';

export function buildPierPavilion(batch,front,parent,m,number){
  const entryHalf=4.92,spring=5.18,rise=4.82,shoulder=12.4;
  const face=(a,b,y,h,d=0)=>front.box(m.stucco,a,b,y,h,-.27,d);
  archedBay(batch,front,m,0,entryHalf,rise,spring,shoulder,2.1,1.45);
  // Dark mortar between the light radial stones, and a bevel returning into the vault.
  for(let j=0;j<24;j++){
    const angle=j*Math.PI/24, next=(j+1)*Math.PI/24;
    const edge=(a,r,h,d)=>front.point(r*Math.cos(a),spring+h*Math.sin(a),d);
    batch.quad(m.reveal,edge(angle,entryHalf,rise,.02),edge(next,entryHalf,rise,.02),
      edge(next,entryHalf+1.45,rise+1.45,.02),edge(angle,entryHalf+1.45,rise+1.45,.02));
    batch.quad(m.trim,edge(angle,entryHalf,rise,.08),edge(next,entryHalf,rise,.08),
      edge(next,entryHalf-.18,rise-.18,-.23),edge(angle,entryHalf-.18,rise-.18,-.23));
  }
  for(const s of [-1,1]){
    const a=s<0?-12.1:entryHalf,b=s<0?-entryHalf:13.1;
    face(a,b,.05,shoulder);
    const pilaster=s<0?a:b-.47;
    front.box(m.trim,pilaster,pilaster+.47,.1,13.13,-.04,.17);
    front.box(m.reveal,a,b,10.89,11.06,.01,.10);
    front.box(m.trim,a,b,11.06,11.22,.01,.21);
    const field=s*9.19;
    front.box(m.trim,field-1.45,field+1.45,.85,1.20,0,.22);
    const plaque=s*6.43;
    front.box(m.reveal,plaque-.43,plaque+.43,2.04,2.47,.04,.13);
    front.panel(m.sash,plaque-.39,plaque+.39,2.08,2.43,.14);
    front.box(m.reveal,s*entryHalf-.035,s*entryHalf+.035,.05,spring,-2.1,0);
    for(let y=.15;y<spring;y+=.53){
      const lo=s<0?-entryHalf-1.45:entryHalf;
      front.box(m.trim,lo,lo+1.45,y,Math.min(spring,y+.49),-.04,.10);
    }
    front.box(m.trim,a,b,.52,.73,-.02,.17);
    front.panel(m.glass,s*9.25-.32,s*9.25+.32,1.99,3.72,.025);
  }
  const crown=[[-12.1,13.55],[-8.5,13.55],[-7.1,13.36],[-1.40,16.48],[-1.31,16.75],
    [1.31,16.75],[1.40,16.48],[7.1,13.36],[8.5,13.55],[13.1,13.55]];
  for(let i=1;i<crown.length;i++){
    const [a,h]=crown[i-1],[b,k]=crown[i];
    batch.quad(m.stucco,front.point(a,shoulder,0),front.point(b,shoulder,0),front.point(b,k,0),front.point(a,h,0));
    batch.quad(m.roof,front.point(a,h,-11.8),front.point(b,k,-11.8),front.point(b,k,0),front.point(a,h,0));
    for(const [lo,hi,d,mat] of [[-.85,-.69,.19,m.reveal],[-.45,-.18,.28,m.trim],[-.17,.05,.35,m.roof]]){
      batch.quad(mat,front.point(a,h+lo,d),front.point(b,k+lo,d),front.point(b,k+hi,d),front.point(a,h+hi,d));
    }
    const n=Math.floor((b-a)/.28);
    for(let j=0;j<n;j++){
      const t=(j+.5)/n,x=a+t*(b-a),y=h+t*(k-h);
      front.box(m.trim,x-.075,x+.075,y-.69,y-.45,.04,.17);
    }
  }
  for(const [x,h] of [crown[0],crown.at(-1)]){
    front.box(m.stucco,x-.045,x+.045,10.8,h,-11.8,0);
  }
  facadeLettering(parent,front,'· P I E R · '+number+' ·',0,13.77,.025,4.70,1.07,'#474746');
  const [fx,,fz]=front.point(0,0,-1.59);
  turned(batch,m.iron,fx,fz,[[16.35,.065],[23.2,.045],[23.28,.075],[23.34,.01]],10);
  // The recessed steel transom spans the opening in both bulkheads.
  front.box(m.sash,-entryHalf,entryHalf,3.84,4.28,-2.19,-2.1);
  front.panel(m.smoke,-entryHalf,entryHalf,4.27,spring,-2.18);
  for(let j=0;j<32;j++){
    const rim=k=>front.point(entryHalf*Math.cos(k*Math.PI/32),spring+rise*Math.sin(k*Math.PI/32),-2.18);
    batch.triangle(m.smoke,front.point(0,spring,-2.18),rim(j),rim(j+1));
  }
  for(let j=-6;j<=6;j++){
    const x=j*.72,h=spring+rise*Math.sqrt(1-(x/entryHalf)**2);
    front.box(m.iron,x-.056,x+.056,4.25,h,-2.16,-2.1);
  }
  for(let y=4.9;y<spring+rise;y+=.68){
    const span=entryHalf*Math.sqrt(1-(Math.max(0,y-spring)/rise)**2);
    front.box(m.iron,-span,span,y,y+.068,-2.16,-2.1);
  }
}

export function streetLamp(batch,wall,m,u,v,height){
  const w=wall(xy([u,v]),xy([u+1,v])),[x,z]=xy([u,v]);
  turned(batch,m.iron,x,z,[[0,.34],[.19,.36],[.25,.29],[.48,.24],[.54,.27],[.68,.20],
    [1.12,.15],[height-.35,.095],[height,.12],[height+.14,.07]],12);
  for(const s of [-1,1]){
    const arm=[[0,height-.32],[s*.54,height+.18],[s*1.03,height+.25],[s*1.15,height+.12]];
    for(let i=1;i<arm.length;i++)beam(batch,m.iron,w.point(...arm[i-1],0),w.point(...arm[i],0),.075);
    const [lx,,lz]=w.point(s*1.15,height+.12,0);
    turned(batch,m.iron,lx,lz,[[height-.25,.21],[height-.16,.24],[height+.02,.10],[height+.17,.055]],12);
    turned(batch,m.lamp,lx,lz,[[height-.70,.060],[height-.61,.16],[height-.38,.218],[height-.25,.20]],12);
  }
}

// Facade-space texture keeps the sun shadow tucked under the projecting
// gable and cornices. The same stucco grain continues across the static batches.
function freightStucco(w,halfWidth){
  const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=384;
  const width=halfWidth*2,height=15.2,ctx=canvas.getContext('2d');
  const pixels=ctx.createImageData(canvas.width,canvas.height);
  let seed=1919;
  function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
  for(let j=0;j<canvas.height;j++)for(let i=0;i<canvas.width;i++){
    const u=width*(i/canvas.width-.5),y=height*(1-j/canvas.height);
    const apron=Math.abs(u);
    let cornice=7.65;
    if(apron<10.55)cornice=apron<6.5 ? 14.38-(Math.max(0,apron-1)*.47) : 11.78;
    const fall=cornice-y;
    const shade=(fall>.07 && fall<.75) ? 40*(1-Math.max(0,fall-.5)/.25) : 0;
    const grain=7*(random()-.5)+2.4*Math.sin(u*2.3+1.2*Math.sin(y*.71))+2*Math.sin(y*1.4-u*.6);
    const streak=Math.max(0,Math.sin(u*11.2)*Math.sin(u*2.3))*
      Math.max(0,1-Math.abs(y-cornice+.55)/1.15);
    const grey=246+grain-shade-13*streak-11*Math.max(0,1-y/.52);
    const n=(j*canvas.width+i)*4;
    pixels.data.set([grey+1,grey,grey-2,255],n);
  }
  ctx.putImageData(pixels,0,0);
  const map=new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=8;
  map.repeat.set(1/width,1/height);
  map.offset.x=.5-(w.origin[0]*w.tx+w.origin[1]*w.tz)/width;
  return map;
}

// January 2025 Street View at Pier 19 shows a raised shutter, a pair of
// screened gates and an illuminated longitudinal roof monitor behind them.
function screenedFreightEntry(batch,w,solid,r,gateDepth){
  const steel=solid('#404345'),dark=solid('#27292b'),rail=solid('#697175');
  w.panel(steel,-r,r,5.88,9.40,-2.72);
  for(let y=5.94;y<9.40;y+=.087)w.panel(dark,-r,r,y,y+.018,-2.707);
  w.box(dark,-r,r,5.81,5.9,-2.82,-2.66);
  const canvas=document.createElement('canvas');canvas.width=canvas.height=64;
  const pen=canvas.getContext('2d');pen.strokeStyle='#889094';pen.lineWidth=3.5;
  pen.beginPath();pen.moveTo(0,0);pen.lineTo(64,64);pen.moveTo(64,0);pen.lineTo(0,64);pen.stroke();
  const mesh=new THREE.CanvasTexture(canvas);mesh.wrapS=mesh.wrapT=THREE.RepeatWrapping;
  mesh.colorSpace=THREE.SRGBColorSpace;mesh.repeat.set(13,13);mesh.anisotropy=8;
  const fence=new THREE.MeshBasicMaterial({map:mesh,transparent:true,depthWrite:false,side:THREE.DoubleSide});
  fence.forceSinglePass=true;fence.userData.wallTiling=true;fence.userData.wallBasis=[w.tx,w.tz];
  const cloth=new THREE.MeshStandardMaterial({color:'#272d31',transparent:true,opacity:.81,depthWrite:false,side:THREE.DoubleSide});
  cloth.forceSinglePass=true;
  const depth=-gateDepth;
  for(const [a,b] of [[-r+.07,-.04],[.04,r-.07]]){
    w.panel(cloth,a,b,.14,2.49,depth-.033);
    w.panel(fence,a,b,.13,2.75,depth-.012);
    for(const y of [.13,1.30,2.49,2.74])w.box(rail,a,b,y-.019,y+.019,depth-.035,depth+.024);
    for(const x of [a,(a+b)/2,b])w.box(rail,x-.023,x+.023,.12,2.8,depth-.036,depth+.03);
    beam(batch,steel,w.point(a+.04,.20,depth+.027),w.point(b-.04,2.47,depth+.027),.032);
    const mid=(a+b)/2;
    w.panel(solid('#bfc1b9'),mid-.13,mid+.13,1.55,1.74,depth+.034);
  }
  for(const side of [-1,1]){
    const [x,,z]=w.point(side*(r+.16),0,.14);
    turned(batch,dark,x,z,[[.06,.29],[.15,.28],[.32,.17],[.59,.10],[.77,.095],[.81,.06]],12);
  }
  // Only the volume seen through the street gates is reconstructed.
  const floor=solid('#524e47'),shade=solid('#323332'),light=solid('#e3ddc9');
  light.emissive.set('#c1b79e');light.emissiveIntensity=.58;
  const room=(a,b,lo,hi,back,front)=>w.box(shade,a,b,lo,hi,back,front);
  w.box(floor,-7.8,7.8,.01,.057,-35,depth);
  room(-7.8,7.8,.05,8.2,-35.1,-35);
  for(const side of [-1,1]){
    const x=side*6.96;
    room(x-.12,x+.12,.06,7.8,-35,depth-.12);
    for(let z=-6;z>=-31;z-=4.8){
      w.box(steel,x-.10,x+.10,.06,7.45,z-.10,z+.10);
      const pane=side===1?light:rail;
      for(let j=0;j<5;j++)w.box(pane,x-.15,x+.15,5.65,6.62,z-j*.85-.77,z-j*.85);
    }
  }
  for(let z=-6.5;z>=-33;z-=5.1){
    w.box(steel,-7,7,6.96,7.06,z-.08,z+.08);
    for(let u=-6.75;u<6.5;u+=2.25)beam(batch,rail,w.point(u,7.05,z),w.point(u+2.25,7.62,z),.055);
    w.box(light,.78,1.36,5.15,5.21,z-.11,z+.11);
  }
}

// Classical timber-framed and stucco-faced bulkheads at Piers 9 and 19.
export function buildFreightBulkhead(batch,wall,solid,parent,buildings,project,site){
  const {center,face,faceAt,number,halfWidth,rollerDoor}=site;
  const w=wall(xy([center,face]),xy([center+1,faceAt(center+1)]));
  const m={stucco:solid('#c6c8cd'),trim:solid('#dcdce0'),reveal:solid('#777a82')};
  for(const mat of [m.stucco,m.trim]){
    mat.emissive.set('#c6cad4');mat.emissiveIntensity=.27;
  }
  if(rollerDoor){
    const surface=freightStucco(w,halfWidth);
    for(const mat of [m.stucco,m.trim]){
      mat.map=surface;mat.userData.wallTiling=true;mat.userData.wallBasis=[w.tx,w.tz];
      mat.emissiveIntensity=.12;
    }
  }
  const iron=solid('#3c4647',.38),bronze=solid('#463f36'),shadow=solid('#393c3b');
  const glass=new CurtainWallGlazing(buildings.filter(b=>!b.part && b.p.length).filter(b=>{
    const [u,v]=pierCoordinates(...project(b.p[0]));return v<0 && Math.hypot(u-center,v)<170;
  }).map(b=>reflectionBox(b.p.map(project),b.h)),{steelSash:true,waterLevel:-2.2});
  function sash(x,width,lo,hi,door=false){
    const a=x-width/2,b=x+width/2;
    w.box(m.reveal,a-.12,b+.12,lo-.09,hi+.1,-.01,.065);
    w.panel(iron,a,b,lo,hi,.068);
    glass.addPanel(w,[a+.06,b-.06],[lo+.10,hi-.06],{columns:[0,2],rows:[0,1],
      depth:.074,filter:[.50,.54,.55],interiorGlow:.032});
    w.box(iron,x-.025,x+.025,lo,hi,.08,.123);
    for(let y=lo+.74;y<hi;y+=.72)w.box(iron,a,b,y,y+.044,.08,.125);
    if(door){
      w.box(bronze,a,b,lo,lo+.64,.078,.14);
      w.box(bronze,a,b,2.32,2.46,.078,.14);
    }
    w.box(m.trim,a-.15,b+.15,lo-.115,lo-.055,.04,.19);
  }
  function courses(x,width,hi){
    w.box(m.trim,x-width/2,x+width/2,.15,hi,-.02,.16);
    w.box(m.reveal,x-width/2-.06,x+width/2+.06,hi-.19,hi-.07,.16,.25);
    w.box(m.trim,x-width/2-.09,x+width/2+.09,hi-.07,hi+.08,.16,.30);
    for(let y=1.68;y<hi-.2;y+=.58)w.panel(m.reveal,x-width/2,x+width/2,y,y+.039,.165);
  }
  const r=4.66,spring=4.8,rise=4.47,shoulder=11.62;
  archedBay(batch,w,m,0,r,rise,spring,shoulder,4.59,0);
  // Three concentric mouldings share a smooth, recessed barrel vault.
  for(const [inside,outside,depth,mat] of [[0,.18,.10,m.reveal],[.18,.46,.18,m.trim],[.46,.54,.07,m.reveal],[.54,.9,.16,m.trim]]){
    for(let j=0;j<36;j++){
      const rim=(k,off)=>w.point((r+off)*Math.cos(k*Math.PI/36),spring+(rise+off)*Math.sin(k*Math.PI/36),depth);
      batch.quad(mat,rim(j,inside),rim(j+1,inside),rim(j+1,outside),rim(j,outside));
    }
    for(const s of [-1,1])w.box(mat,Math.min(s*(r+inside),s*(r+outside)),Math.max(s*(r+inside),s*(r+outside)),.08,spring,0,depth);
  }
  batch.quad(m.trim,w.point(-.46,spring+rise+.30,.21),w.point(.46,spring+rise+.30,.21),
    w.point(.69,11.18,.23),w.point(-.69,11.18,.23));
  for(const side of [-1,1]){
    const interval=(a,b)=>[Math.min(side*a,side*b),Math.max(side*a,side*b)];
    w.box(m.stucco,...interval(r,10.55),.045,shoulder,-10.55,0);
    w.box(m.stucco,...interval(10.55,halfWidth),.045,8.63,-10.53,0);
    for(const [a,b,lo,hi,d] of [[10.5,halfWidth+.15,7.64,7.83,.25],[10.5,halfWidth+.15,7.83,8.12,.36],
      [10.5,halfWidth+.15,8.55,8.77,.23],[r,10.55,.12,.56,.25],[r,10.55,.65,.89,.20],
      [r,10.55,1.35,1.5,.21]])w.box(m.trim,...interval(a,b),lo,hi,-.14,d);
    for(const [x,width,hi] of [[7.8,1.52,11.04],[9.53,1.37,11.04],[10.55+(halfWidth-10.55)*.38216,1.04,7.73],[halfWidth-.42,.70,7.73]])courses(x*side,width,hi);
    // Rusticated bases stop at the side door. The plinth steps out below each pier.
    for(const [a,b] of [[r+.03,10.5],[10.56,11.67],[13.77,halfWidth]]){
      for(const [lo,hi,d] of [[.12,.54,.31],[.55,.67,.28],[.70,1.38,.22],[1.38,1.48,.28]]){
        w.box(m.trim,...interval(a,b),lo,hi,-.05,d);
      }
    }
    w.box(m.reveal,...interval(10.55,halfWidth),7.32,7.63,.02,.05);
    for(const x of [halfWidth-5.63,halfWidth-2.45])sash(side*x,1.68,1.36,5.58);
    sash(side*12.72,1.78,.10,5.58,true);
    const returnWall=wall(xy([center+side*halfWidth,faceAt(center+side*halfWidth)]),
      xy([center+side*halfWidth,faceAt(center+side*halfWidth)+10.5]));
    returnWall.box(m.stucco,0,10.5,.04,8.64,-.1,.12);
    returnWall.box(m.trim,0,10.5,7.83,8.12,-.27,.27);
    w.box(m.reveal,...interval(r,r+.10),.05,spring,-4.43,.015);
    w.box(iron,...interval(r-.11,r+.02),.12,1.09,-.41,.035);
  }
  // Bridge the two wings behind the gable; the vault encloses the recess.
  w.box(m.stucco,-10.55,10.55,10.95,shoulder,-10.53,-.05);
  const crest=[[-10.55,12.12],[-6.65,12.12],[-6.48,11.91],[-1.02,14.47],[-.93,14.76],
    [.93,14.76],[1.02,14.47],[6.48,11.91],[6.65,12.12],[10.55,12.12]];
  for(let i=1;i<crest.length;i++){
    const [a,lo]=crest[i-1],[b,hi]=crest[i];
    batch.quad(m.stucco,w.point(a,shoulder,0),w.point(b,shoulder,0),w.point(b,hi,0),w.point(a,lo,0));
    batch.quad(m.stucco,w.point(a,shoulder,-3.5),w.point(a,lo,-3.5),w.point(b,hi,-3.5),w.point(b,shoulder,-3.5));
    batch.quad(m.trim,w.point(a,lo,-3.5),w.point(b,hi,-3.5),w.point(b,hi,0),w.point(a,lo,0));
    for(const [offset,thickness,d,mat] of [[-.88,.27,.12,m.reveal],[-.63,.15,.15,m.reveal],[-.48,.28,.24,m.trim],[-.09,.13,.31,m.trim]]){
      batch.quad(mat,w.point(a,lo+offset,d),w.point(b,hi+offset,d),w.point(b,hi+offset+thickness,d),w.point(a,lo+offset+thickness,d));
    }
  }
  for(const x of [-10.55,10.55])w.box(m.stucco,x-.04,x+.04,shoulder,12.12,-3.5,0);
  facadeLettering(parent,w,rollerDoor?'P I E R · '+number+' ·':'P I E R  '+number,0,11.46,.29,4.30,1.22,'#444441');
  if(!rollerDoor){
    const plaque=solid('#49524f',.53),rim=solid('#918672',.38);
    for(const x of [5.92,7.46,9.02]){
      w.box(rim,x-.65,x+.65,2.24,2.96,.17,.23);
      w.box(plaque,x-.59,x+.59,2.29,2.91,.23,.25);
      for(const y of [2.45,2.57,2.71])w.panel(rim,x-.41,x+.41,y,y+.016,.254);
    }
  }
  const [fx,,fz]=w.point(0,0,-.65);
  turned(batch,m.trim,fx,fz,[[14.60,.09],[21.83,.042],[21.9,.067],[22.0,.018]],10);
  const cloth=(u,v)=>w.point(u*1.22,21.68-u*.56-v*.77,-.65+u*.32+.12*Math.sin(u*10+v));
  for(let j=0;j<9;j++)batch.quad(m.trim,cloth(j/9,0),cloth((j+1)/9,0),cloth((j+1)/9,1),cloth(j/9,1));
  // Through the arch the old central aisle is several tones darker than the
  // street. Put the joinery and return walls behind the vault so they have depth.
  if(rollerDoor){
    screenedFreightEntry(batch,w,solid,r,site.gateDepth);
  }else{
    w.box(shadow,-r,r,5.50,6.52,-4.61,-2.74);
    w.box(iron,-r,r,6.09,6.48,-2.75,-2.71);
    w.panel(shadow,-r,r,5.17,9.48,-4.57);
    w.panel(iron,-r,r,.05,5.24,-4.59);
    glass.addPanel(w,[-r+.10,r-.10],[.13,5.16],{columns:[0,6],rows:[0,2],depth:-4.55,filter:[.13,.15,.15],interiorGlow:.008});
    for(const x of [-4.52,-2.33,-.97,0,.97,2.33,4.52])w.box(iron,x-.045,x+.045,.06,5.26,-4.56,-4.47);
    for(const y of [.16,2.46,3.89])w.box(iron,-r,r,y,y+.09,-4.57,-4.47);
  }
  glass.finish(parent,'Pier '+number+' steel sash and entrance');
}
