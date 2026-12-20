// Retained portion of the Pier 3 transit shed, OSM 25489470. The Port
// nomination (section 7, p. 142) identifies the wood-framed roof monitor.
// Heights and setbacks estimated from the view across La Mar's terrace
// (media.eventective.com/4410879_lg.jpg) and the shadow in the aerial.
import * as THREE from 'three';
import { pierPoint as xy } from './PierOne.js';
import { RoomReflectionProbe } from './RoomReflectionProbe.js';

const north=[-118.57,47.47],south=[-81.65,47.54];
const left=[-105.5,47.47],right=[-96.52,47.46];
const parapet=11.4, deck=10.94, spring=12.35, ridge=14.14;
const panes=[[.64,3.68,5],[4.06,5.29,2],[6.47,9.13,4]];

function finish(mat,url,scale){
  const map=new THREE.TextureLoader().load(url);
  map.wrapS=map.wrapT=THREE.RepeatWrapping;
  map.colorSpace=THREE.SRGBColorSpace;
  map.anisotropy=4;
  map.repeat.setScalar(scale);
  mat.map=map;
  return mat;
}

function shedMaterials(solid,front,m){
  const skin=finish(solid('#d6d4cf'),new URL('./textures/pier-35-wing-plaster.webp',import.meta.url).href,.18);
  skin.userData.wallTiling=true;
  skin.emissive.set('#555457');
  const cap=finish(solid('#dce2e3'),new URL('./textures/observatory-roof-membrane.webp',import.meta.url).href,.14);
  cap.userData.groundTiling=true;
  const slip=new RoomReflectionProbe(new URL('./textures/pier-27-plaza-probe.webp',import.meta.url).href,{
    origin:front.origin,axis:[front.tx,front.tz],min:[-65,-1,-95],max:[65,31,0],capture:[0,4,-37],
  });
  const glazing=slip.apply(solid('#36454e',.37),{strength:.34,normalWeight:.21,blur:.58});
  glazing.emissive.set('#1c2830');
  const upper=slip.apply(solid('#45535c',.32),{strength:.48,normalWeight:.30,blur:.48});
  upper.emissive.set('#25313a');
  return {...m,skin,cap,glazing,upper,frame:solid('#293337'),panel:solid('#444f58',.42)};
}

// Recess the industrial sash into the wall. Even the projecting jambs
// are inside the surveyed face to protect the narrow water-side walks.
function windowGrid(w,m,a,b,lo,hi,cols,rows){
  w.panel(lo>6 ? m.upper : m.glazing,a,b,lo,hi,-.235);
  for(let i=0;i<=cols;i++){
    const x=a+(b-a)*i/cols,r=(i===0||i===cols) ? .055 : .024;
    w.panel(m.frame,x-r,x+r,lo,hi,-.197);
  }
  for(let j=0;j<=rows;j++){
    const h=lo+(hi-lo)*j/rows,r=(j===0||j===rows) ? .053 : .022;
    w.panel(m.frame,a,b,h-r,h+r,-.191);
  }
}

function elevation(w,m,count){
  const pitch=w.length/count;
  const span=pitch*.336;
  for(let j=0;j<count;j++){
    const x=(j+.5)*pitch,a=x-span,b=x+span;
    w.box(m.skin,j*pitch,a,.05,parapet,-.36,-.055);
    w.box(m.skin,b,(j+1)*pitch,.05,parapet,-.36,-.055);
    let y=.05;
    for(const [lo,hi,rows] of panes){
      w.box(m.skin,a,b,y,lo,-.36,-.055);
      windowGrid(w,m,a,b,lo,hi,5,rows);
      w.box(m.reveal,a-.06,b+.06,lo-.085,lo,-.24,-.015);
      y=hi;
    }
    w.box(m.skin,a,b,y,parapet,-.36,-.055);
  }
  for(let j=0;j<=count;j++){
    const a=Math.max(0,j*pitch-.255),b=Math.min(w.length,j*pitch+.255);
    w.box(m.reveal,a-.035,b+.035,.42,10.04,-.07,-.043);
    w.box(m.skin,a,b,.05,10.04,-.065,0);
    w.box(m.trim,a,b,10.04,10.17,-.08,.025);
  }
  w.box(m.reveal,0,w.length,.05,.42,-.09,.008);
  w.box(m.reveal,0,w.length,10.12,10.17,-.09,-.036);
  w.box(m.skin,0,w.length,10.17,10.25,-.10,-.012);
  w.box(m.metal,0,w.length,parapet-.10,parapet+.025,-.42,.02);
}

function gable(batch,w,m,glazed){
  const width=w.length,mid=width/2;
  const p=(x,y,d)=>w.point(x,y,d);
  const rake=(material,a,b,h,k,lo,hi,d)=>batch.quad(material,
    p(a,h+lo,d),p(b,k+lo,d),p(b,k+hi,d),p(a,h+hi,d));
  if(glazed){
    w.box(m.skin,0,width,6.02,6.59,-.4,0);
    w.box(m.reveal,.12,width-.12,6.12,6.43,-.1,.045);
    windowGrid(w,m,0,width,6.57,spring,10,7);
    for(const x of [0,width])w.box(m.frame,x-.11,x+.11,6.54,spring,-.33,.03);
    w.box(m.frame,0,width,9.28,9.54,-.26,-.065);
    w.box(m.frame,0,width,11.58,11.78,-.26,-.065);
    for(let j=1;j<10;j++){
      const x=width*j/10;
      w.panel(m.frame,x-.032,x+.032,spring,spring+(ridge-spring)*(1-Math.abs(j-5)/5),-.19);
    }
  }else w.box(m.skin,0,width,deck-.12,spring,-.27,.03);
  batch.triangle(glazed?m.upper:m.skin,p(0,spring,-.235),p(mid,ridge,-.235),p(width,spring,-.235));
  for(const [a,b,h,k] of [[0,mid,spring,ridge],[mid,width,ridge,spring]]){
    rake(m.frame,a,b,h,k,-.46,0,-.14);
    rake(m.skin,a,b,h,k,-.26,0,.36);
    const [x,y]=a===0 ? [a,h] : [b,k];
    batch.quad(m.skin,p(x,y-.26,-.24),p(x,y-.26,.36),p(x,y+.09,.42),p(x,y+.09,-.24));
    rake(m.metal,a,b,h,k,0,.09,.42);
    batch.quad(m.frame,p(a,h-.26,.36),p(b,k-.26,.36),p(b,k-.26,-.24),p(a,h-.26,-.24));
    batch.quad(m.cap,p(a,h+.09,.42),p(b,k+.09,.42),p(b,k+.09,-.24),p(a,h+.09,-.24));
  }
}

// The three dark gridded roof fields follow the aerial. Their mounting
// height and panel divisions are estimates.
function roofField(batch,m,point,cols,rows){
  const patch=(x,y,w,h,lift,mat)=>{
    batch.quad(mat,point(x,y,lift),point(w,y,lift),point(w,h,lift),point(x,h,lift));
  };
  patch(0,0,1,1,.065,m.metal);
  for(let i=0;i<cols;i++)for(let j=0;j<rows;j++)
    patch((i+.023)/cols,(j+.018)/rows,(i+.977)/cols,(j+.982)/rows,.078,m.panel);
}

function monitor(batch,wall,m,northFoot,southFoot){
  gable(batch,wall(xy(right),xy(left)),m,true);
  gable(batch,wall(xy(northFoot),xy(southFoot)),m,false);
  for(const [a,b] of [[left,northFoot],[southFoot,right]]){
    const w=wall(xy(a),xy(b));
    windowGrid(w,m,0,w.length,deck,spring,36,2);
    w.box(m.frame,0,w.length,deck-.12,deck+.10,-.29,.02);
    for(let j=0;j<=9;j++){
      const x=w.length*j/9;
      w.box(m.frame,x-.073,x+.073,deck,spring,-.27,0);
    }
    w.box(m.frame,0,w.length,spring-.17,spring+.08,-.28,.18);
  }
  // Parametrize the pitched planes and their panel rows in the same frame.
  for(const sign of [-1,1]){
    const point=(t,s,h)=>{
      const [x,z]=xy([-101.37+.36*s+sign*4.49*t,21.56+25.905*s]);
      return [x,ridge+.09+(spring-ridge)*t+h,z];
    };
    batch.quad(m.cap,point(0,0,0),point(1,0,0),point(1,1,0),point(0,1,0));
    roofField(batch,m,(u,v,h)=>point(.04+.79*u,.075+.88*v,h),4,15);
  }
}

export function buildPierThreeShed(batch,wall,solid,front,materials){
  const m=shedMaterials(solid,front,materials);
  const northBend=[-118.58,28.09],southBend=[-81.64,21.56];
  const northJoin=[-124.62,13.05],southJoin=[-76.15,14.39];
  const start=[-125.64,10.74],corner=[-73,14.30],end=[-73,9.9];
  // Keep the roof out of the glass, returning around the raised centre.
  const southFoot=[-96.88,21.56],northFoot=[-105.86,21.56];
  const corners=[start,northJoin,northBend,north,left,northFoot,southFoot,right,south,southBend,southJoin,corner,end];
  batch.floor(m.cap,corners.map(xy),deck);
  for(const [a,b,n] of [[left,north,3],[south,right,3],
    [north,northBend,5],[northBend,northJoin,4],[southBend,south,6],[southJoin,southBend,2]]){
    elevation(wall(xy(a),xy(b)),m,n);
  }
  for(const [a,b] of [[northJoin,start],[end,corner],[corner,southJoin]]){
    const w=wall(xy(a),xy(b));
    w.box(m.skin,0,w.length,.05,parapet,-.32,0);
    w.box(m.metal,0,w.length,parapet-.10,parapet+.025,-.38,.02);
  }
  // The covered lane stays open through the middle, including the sightline
  // to the surface lot. The gable starts above the existing cross beams.
  for(const path of [[[-107.11,2.16],[-106.36,12.79],left],[[-97.27,2.16],[-97.54,12.79],right]]){
    for(let i=1;i<path.length;i++){
      const w=wall(xy(path[i-1]),xy(path[i]));
      w.box(m.drive,0,w.length,.05,deck,-.08,0);
      w.box(m.sash,0,w.length,.06,.52,-.11,.05);
    }
  }
  monitor(batch,wall,m,northFoot,southFoot);
  for(const [u,v,width,length,cols,rows] of [[-117.69,29,3.16,17.3,3,12],[-91.8,36,9.03,10.38,8,7]]){
    roofField(batch,m,(s,t,h)=>{
      const [x,z]=xy([u+s*width,v+t*length]);
      return [x,deck+h,z];
    },cols,rows);
  }
}
