// © OpenStreetMap contributors: Pier 9 (25478417), Herb Caen Way (659132373),
// west sidewalk (774711632), entrance, bicycle racks and palm survey nodes.
// Bay proportions and vertical dimensions are estimated from Michael Rivera's
// 2012 elevation and the Port's June 2024 retrofit presentation, slide 20.
import * as THREE from 'three';
import { pierPoint as xy, pierCoordinates, archedBay, reflectionBox } from './PierOne.js';
import { allowFootprint } from './WalkableFootprint.js';
import { facadeLettering } from './FacadeLettering.js';
import { CurtainWallGlazing } from './CurtainWallGlazing.js';
import { beam, turned } from './WaterfrontFixtures.js';
import { streetLamp } from './PierBulkhead.js';

const center=-429.78,face=6.79;
const faceAt=u=>face-(u-center)*.0216;
const curbAt=u=>-3.74-(u+374)*.02;
const westAt=u=>-42.88-(u+358.73)*.0195;
const end=-466;
const racks=[[-414.84,4.89],[-443.27,5.58]];
const lampSite=[-443.37,-2.56];
export const pierNinePalms=[[-403.14,-16.53],[-403.74,-27.8],[-421.3,-17.12],
  [-421.89,-27.88],[-451.43,-14.80],[-451.67,-25.80]].map(xy);
const zone={id:'pier-nine',name:'Pier 9 · The Embarcadero'};
const frontage=[[-372.8,curbAt(-372.8)],[end,curbAt(end)],[end,18.82],
  [-454.55,18.62],[-454.55,faceAt(-454.55)], [center-4.51,faceAt(center-4.51)],
  [center-4.51,faceAt(center-4.51)+4.20],[center+4.51,faceAt(center+4.51)+4.20],
  [center+4.51,faceAt(center+4.51)],[-405.20,faceAt(-405.20)],[-405.52,16.9],
  [-400.20,17.15],[-372.8,16.82]];
const westWalk=[[-371,westAt(-371)-2.15],[end,westAt(end)-2.15],
  [end,westAt(end)+2.15],[-371,westAt(-371)+2.15]];
const platformLink=[[-386.4,-16.15],[-398.36,-15.91],[-400.82,-15.83],[-400.89,-18.99],
  [-398.46,-18.97],[-398.40,-17.53],[-386.4,-17.78]];
export function pierNineZone(x,z){
  const [u,v]=pierCoordinates(x,z);
  if(u>=-389 && v< -6 && v> -40)return null;
  return u>=end && u< -373.7 && v>=-50 && v<=19.4 ? zone:null;
}
export function allowPierNine(extend,colliders){
  for(const ring of [frontage,westWalk,platformLink])allowFootprint(ring.map(xy),extend,.15,.24);
  for(const [u,v] of racks){
    for(const delta of [-.44,.44]){
      const [x,z]=xy([u+delta,v]);
      colliders.push({name:'Pier 9 bicycle stand',minX:x-.12,maxX:x+.12,minZ:z-.46,maxZ:z+.46});
    }
  }
  const [x,z]=xy(lampSite);
  colliders.push({name:'Pier 9 streetlight',minX:x-.32,maxX:x+.32,minZ:z-.32,maxZ:z+.32});
}

function bulkhead(batch,wall,solid,parent,buildings,project){
  const w=wall(xy([center,face]),xy([center+1,faceAt(center+1)]));
  const m={stucco:solid('#c6c8cd'),trim:solid('#dcdce0'),reveal:solid('#777a82')};
  for(const mat of [m.stucco,m.trim]){
    mat.emissive.set('#c6cad4');mat.emissiveIntensity=.27;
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
    w.box(m.stucco,...interval(10.55,24.34),.045,8.63,-10.53,0);
    for(const [a,b,lo,hi,d] of [[10.5,24.49,7.64,7.83,.25],[10.5,24.49,7.83,8.12,.36],
      [10.5,24.49,8.55,8.77,.23],[r,10.55,.12,.56,.25],[r,10.55,.65,.89,.20],
      [r,10.55,1.35,1.5,.21]])w.box(m.trim,...interval(a,b),lo,hi,-.14,d);
    for(const [x,width,hi] of [[7.8,1.52,11.04],[9.53,1.37,11.04],[15.82,1.04,7.73],[23.92,.70,7.73]])courses(x*side,width,hi);
    // Rusticated bases stop at the side door. The plinth steps out below each pier.
    for(const [a,b] of [[r+.03,10.5],[10.56,11.67],[13.77,24.34]]){
      for(const [lo,hi,d] of [[.12,.54,.31],[.55,.67,.28],[.70,1.38,.22],[1.38,1.48,.28]]){
        w.box(m.trim,...interval(a,b),lo,hi,-.05,d);
      }
    }
    w.box(m.reveal,...interval(10.55,24.34),7.32,7.63,.02,.05);
    for(const x of [18.71,21.89])sash(side*x,1.68,1.36,5.58);
    sash(side*12.72,1.78,.10,5.58,true);
    const returnWall=wall(xy([center+side*24.34,faceAt(center+side*24.34)]),
      xy([center+side*24.34,faceAt(center+side*24.34)+10.5]));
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
  facadeLettering(parent,w,'P I E R  9',0,11.46,.29,4.30,1.22,'#444441');
  const plaque=solid('#49524f',.53),rim=solid('#918672',.38);
  for(const x of [5.92,7.46,9.02]){
    w.box(rim,x-.65,x+.65,2.24,2.96,.17,.23);
    w.box(plaque,x-.59,x+.59,2.29,2.91,.23,.25);
    for(const y of [2.45,2.57,2.71])w.panel(rim,x-.41,x+.41,y,y+.016,.254);
  }
  const [fx,,fz]=w.point(0,0,-.65);
  turned(batch,m.trim,fx,fz,[[14.60,.09],[21.83,.042],[21.9,.067],[22.0,.018]],10);
  const cloth=(u,v)=>w.point(u*1.22,21.68-u*.56-v*.77,-.65+u*.32+.12*Math.sin(u*10+v));
  for(let j=0;j<9;j++)batch.quad(m.trim,cloth(j/9,0),cloth((j+1)/9,0),cloth((j+1)/9,1),cloth(j/9,1));
  // Through the arch the old central aisle is several tones darker than the
  // street. Put the joinery and return walls behind the vault so they have depth.
  w.box(shadow,-r,r,5.50,6.52,-4.61,-2.74);
  w.box(iron,-r,r,6.09,6.48,-2.75,-2.71);
  w.panel(shadow,-r,r,5.17,9.48,-4.57);
  w.panel(iron,-r,r,.05,5.24,-4.59);
  glass.addPanel(w,[-r+.10,r-.10],[.13,5.16],{columns:[0,6],rows:[0,2],depth:-4.55,filter:[.13,.15,.15],interiorGlow:.008});
  for(const x of [-4.52,-2.33,-.97,0,.97,2.33,4.52])w.box(iron,x-.045,x+.045,.06,5.26,-4.56,-4.47);
  for(const y of [.16,2.46,3.89])w.box(iron,-r,r,y,y+.09,-4.57,-4.47);
  glass.finish(parent,'Pier 9 steel sash and entrance glass');
}

// Lay the same paving image across the planting strips and the lower track bed.
function medianPaving(paving){
  const left=end,right=-389,near=-32,far=-12;
  const canvas=document.createElement('canvas');
  canvas.width=2048;canvas.height=512;
  const ctx=canvas.getContext('2d');
  const x=u=>(u-left)*canvas.width/(right-left),y=v=>(far-v)*canvas.height/(far-near);
  const tile=paving.map.image,step=18;
  for(let j=0;j<canvas.height;j+=step)for(let i=0;i<canvas.width;i+=step){
    ctx.drawImage(tile,i,j,step,step);
    ctx.fillStyle='rgba(72,73,75,.24)';
    for(let row=0;row<4;row++){
      const yy=j+row*step/4;
      ctx.fillRect(i,yy,step,.8);
      for(let xx=i+(row%2)*step/4;xx<i+step;xx+=step/2)ctx.fillRect(xx,yy,.8,step/4);
    }
  }
  const shade=document.createElement('canvas');
  shade.width=shade.height=256;
  const pen=shade.getContext('2d');
  pen.translate(128,128);pen.fillStyle='#202431';pen.strokeStyle=pen.fillStyle;
  // One silhouette per crown so overlapping leaflets do not accumulate opacity.
  for(let i=0;i<39;i++){
    const angle=i*2.40,reach=74+39*Math.sin(i*8.1)**2,curve=17*Math.sin(i*2.7);
    pen.save();pen.rotate(angle);
    pen.beginPath();pen.moveTo(0,0);pen.quadraticCurveTo(reach*.5,0,reach,curve);pen.lineWidth=1.2;pen.stroke();
    for(let j=0;j<25;j++){
      const t=j/25,base=t*reach,mid=curve*t*t;
      for(const side of [-1,1]){
        pen.beginPath();pen.moveTo(base,mid);
        pen.lineTo(base+10,mid+side*(2+10*Math.sin(t*Math.PI)));
        pen.lineTo(base+5,mid);pen.fill();
      }
    }
    pen.restore();
  }
  for(const world of pierNinePalms){
    const [u,v]=pierCoordinates(...world),cx=x(u),cy=y(v),crownX=x(u-6.1),crownY=y(v+.5);
    ctx.save();ctx.globalAlpha=.65;ctx.strokeStyle='#282932';ctx.lineWidth=8;
    ctx.beginPath();ctx.moveTo(cx,cy);ctx.lineTo(crownX,crownY);ctx.stroke();
    ctx.drawImage(shade,crownX-97,crownY-83,194,166);ctx.restore();
    ctx.fillStyle='#958a77';ctx.beginPath();ctx.ellipse(cx,cy,23,22,0,0,2*Math.PI);ctx.fill();
  }
  const map=new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=8;map.matrixAutoUpdate=false;
  const [u0,v0]=pierCoordinates(0,0),[ux,vx]=pierCoordinates(1,0),[uz,vz]=pierCoordinates(0,-1);
  map.matrix.set((ux-u0)/(right-left),(uz-u0)/(right-left),(u0-left)/(right-left),
    (vx-v0)/(far-near),(vz-v0)/(far-near),(v0-near)/(far-near),0,0,1);
  const material=paving.clone();material.color.set('#e0dfdd');material.map=map;
  return material;
}

export function buildPierNine(batch,ground,wall,solid,parent,concrete,roads,buildings,project,paving){
  bulkhead(batch,wall,solid,parent,buildings,project);
  const iron=solid('#535f60',.4),edge=solid('#9b9990'),joint=solid('#8a8981');
  const strip=(material,a,b,width,y)=>batch.strip(material,[xy(a),xy(b)],width,y);
  // Close the existing paving at its survey joint and carry it to the next quay.
  ground.floor(concrete,[[-389,curbAt(-389)],[end,curbAt(end)],[end,18.82],[-451.5,18.57],
    [-405.83,16.79],[-400.13,17.27],[-389,17.07]].map(xy),.054);
  ground.floor(concrete,westWalk.map(xy),.051);
  ground.floor(concrete,platformLink.map(xy),.122);
  ground.floor(roads,[[-389,-56],[end,-56],[end,curbAt(end)+.1],[-389,curbAt(-389)+.1]].map(xy),-.09);
  for(const v of [-26.4,-22.78]){
    const a=[-389,v],b=[end,v+1.56];
    for(const d of [-.7175,.7175]){
      strip(joint,[a[0],a[1]+d],[b[0],b[1]+d],.145,-.067);
      strip(iron,[a[0],a[1]+d],[b[0],b[1]+d],.064,-.06);
    }
    beam(batch,iron,[xy(a)[0],5.75,xy(a)[1]],[xy(b)[0],5.75,xy(b)[1]],.018);
  }
  const setts=medianPaving(paving);
  ground.floor(setts,[[-389,-28.65],[end,-26.55],[end,-16.2],[-389,-18.90]].map(xy),-.08);
  for(const v of [-28.20,-17.18]){
    const a=[-401.25,v],b=[end,v+2.10],w=wall(xy(a),xy(b));
    w.box(edge,0,w.length,-.09,.075,-1.95,1.95);
    const top=[w.point(0,0,-1.88),w.point(w.length,0,-1.88),w.point(w.length,0,1.88),w.point(0,0,1.88)];
    ground.floor(setts,top.map(([x,,z])=>[x,z]),.085);
  }
  const curb=wall(xy([-374,curbAt(-374)]),xy([end,curbAt(end)]));
  curb.box(edge,0,curb.length,-.09,.082,-.09,.09);
  for(let u=-376;u>end;u-=3.05){
    strip(joint,[u,curbAt(u)],[u,faceAt(u)],.018,.059);
  }
  for(const [u,v] of racks){
    for(const delta of [-.44,.44]){
      const w=wall(xy([u+delta,v]),xy([u+delta,v+1]));
      const tube=t=>w.point(.42*Math.cos(t),.67+.31*Math.sin(t),0);
      for(let i=0;i<9;i++)beam(batch,iron,tube(Math.PI*i/9),tube(Math.PI*(i+1)/9),.056);
      for(const off of [-.42,.42])beam(batch,iron,w.point(off,.06,0),w.point(off,.67,0),.056);
    }
  }
  streetLamp(batch,wall,{iron,lamp:solid('#ebe7ce')},...lampSite,12.45);
  for(const [a,b] of [[[-373.5,16.85],[-400.13,17.27]],[[-454.55,18.62],[end,18.82]]]){
    const w=wall(xy(a),xy(b));w.box(edge,0,w.length,-.68,.055,-.12,.10);
    w.box(iron,0,w.length,.95,1.01,-.03,.03);
    for(let u=0;u<w.length;u+=.18)w.box(iron,u,u+.025,.08,.95,-.02,.02);
  }
}
