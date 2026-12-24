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
// Tall upper sash and a substantially shorter band above the lower lights.
const panes=[[.50,3.52,5],[4.09,5.42,2],[6.33,9.22,4]];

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
  skin.map.repeat.set(1/11.5,1/parapet);
  skin.userData={wallTiling:true,wallBasis:[front.tx,front.tz]};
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
  const flank=skin.clone();
  flank.userData.wallBasis=[-front.tz,front.tx];
  return {...m,skin,flank,cap,glazing,upper,frame:solid('#293337'),
    soffit:solid('#6c6257'),flashing:solid('#62696d',.56),panel:solid('#444f58',.42)};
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

function elevation(w,m,count,side){
  const pitch=w.length/count,span=pitch*.32;
  const plaster=side?m.flank:m.skin;
  // Recess the wall between the piers. Carry the frame returns into the
  // window openings without projecting onto either of the quay walks.
  for(let j=0;j<count;j++){
    const x=(j+.5)*pitch,a=x-span,b=x+span;
    w.box(plaster,j*pitch,a,.05,parapet,-.46,-.13);
    w.box(plaster,b,(j+1)*pitch,.05,parapet,-.46,-.13);
    let y=.05;
    for(const [lo,hi,rows] of panes){
      w.box(plaster,a,b,y,lo,-.46,-.13);
      windowGrid(w,m,a,b,lo,hi,5,rows);
      w.box(m.reveal,a-.06,b+.06,lo-.085,lo,-.24,-.052);
      w.box(m.frame,a,b,hi-.06,hi,-.24,-.135);
      y=hi;
    }
    w.box(plaster,a,b,y,parapet,-.46,-.13);
  }
  // In the south elevation the belt crosses the pier shafts and the
  // square heads step back into the parapet, just below the coping.
  for(let j=0;j<=count;j++){
    const a=Math.max(0,j*pitch-.32),b=Math.min(w.length,j*pitch+.32);
    w.box(plaster,a,b,.05,9.96,-.16,0);
    w.box(m.trim,a,b,9.96,10.12,-.16,.045);
    w.box(plaster,a,b,10.12,10.91,-.16,-.03);
    w.box(m.trim,a,b,10.91,11.01,-.16,0);
  }
  w.box(m.reveal,0,w.length,.05,.38,-.16,.008);
  w.box(m.reveal,0,w.length,9.89,9.96,-.15,-.075);
  w.box(m.trim,0,w.length,9.96,10.10,-.15,-.042);
  w.box(m.reveal,0,w.length,parapet-.16,parapet-.08,-.46,-.06);
  w.box(m.flashing,0,w.length,parapet-.08,parapet+.04,-.50,.018);
}

// The transom and the two main floors read separately from across the
// slip. Set a broad plaster spandrel over the clear vehicle throat.
function gable(batch,w,m,glazed){
  const width=w.length,mid=width/2;
  if(glazed){
    w.box(m.skin,0,width,6.05,7.50,-.46,.015);
    w.box(m.reveal,0,width,6.05,6.22,-.5,.10);
    w.box(m.flashing,0,width,7.45,7.55,-.46,.10);
    windowGrid(w,m,0,width,7.55,9.68,10,3);
    windowGrid(w,m,0,width,9.88,spring,10,3);
    for(const x of [0,width])w.box(m.frame,x-.15,x+.15,7.5,spring,-.33,.06);
    for(const h of [9.65,11.93])w.box(m.frame,0,width,h,h+.26,-.30,-.035);
    for(let j=1;j<10;j++){
      const x=width*j/10;
      w.panel(m.frame,x-.032,x+.032,spring,spring+(ridge-spring)*(1-Math.abs(j-5)/5),-.19);
    }
  }else w.box(m.skin,0,width,deck-.12,spring,-.27,.03);
  batch.triangle(glazed?m.upper:m.skin,w.point(0,spring,-.235),
    w.point(mid,ridge,-.235),w.point(width,spring,-.235));
}

// The dark gridded roof fields follow the aerial. Their mounting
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
  const bay=wall(xy(right),xy(left)),inland=wall(xy(northFoot),xy(southFoot));
  gable(batch,bay,m,true);
  gable(batch,inland,m,false);
  for(const [a,b] of [[left,northFoot],[southFoot,right]]){
    const w=wall(xy(a),xy(b));
    windowGrid(w,m,0,w.length,deck,spring-.28,36,2);
    w.box(m.frame,0,w.length,deck-.12,deck+.10,-.29,.02);
    for(let j=0;j<=9;j++){
      const x=w.length*j/9;
      w.box(m.frame,x-.073,x+.073,deck,spring-.28,-.27,0);
    }
    w.box(m.frame,0,w.length,spring-.51,spring-.20,-.28,.12);
  }
  // The terrace view shows a projecting gable with a dark underside
  // and a lighter bargeboard. Sweep one closed section between the two
  // surveyed end walls so the roof and its returns follow the same skew.
  const overhang=.68,projection=.95;
  const edge=1+overhang/(bay.length/2);
  for(const sign of [-1,1]){
    // t is lateral distance in half-spans. Extend the pitch past the
    // clerestory, keeping the solar fields inside the original roof.
    const point=(t,s,h)=>{
      const y=ridge+.09+(spring-ridge)*t+h;
      const a=inland.point(inland.length*(1+sign*t)/2,y,.32);
      const b=bay.point(bay.length*(1-sign*t)/2,y,projection);
      return [a[0]+(b[0]-a[0])*s,y,a[2]+(b[2]-a[2])*s];
    };
    const plane=(mat,t0,t1,lo,hi)=>batch.quad(mat,
      point(t0,0,lo),point(t1,0,hi),point(t1,1,hi),point(t0,1,lo));
    plane(m.cap,0,edge,0,0);
    plane(m.soffit,0,edge,-.48,-.48);
    for(const [lo,hi,mat] of [[-.48,-.39,m.frame],[-.39,-.105,m.skin],[-.105,0,m.flashing]]){
      plane(mat,edge,edge,lo,hi);
      for(const s of [0,1])batch.quad(mat,point(0,s,lo),point(edge,s,lo),
        point(edge,s,hi),point(0,s,hi));
    }
    roofField(batch,m,(u,v,h)=>point(.04+.79*u,.09+.83*v,h),4,15);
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
    elevation(wall(xy(a),xy(b)),m,n,Math.abs(a[1]-b[1])>Math.abs(a[0]-b[0]));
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
  // Two more dark banks sit across the north passage in the overhead
  // view. Use the wing slab elevation here, above the raised crossing.
  for(const [u,v,width,length,cols,rows,y] of [
    [-117.69,29,3.16,17.3,3,12,deck],[-91.8,36,9.03,10.38,8,7,deck],
    [-132.4,1.94,6.4,3.84,6,3,11.10],[-132.4,6.32,6.4,3.84,6,3,11.10],
  ]){
    roofField(batch,m,(s,t,h)=>{
      const [x,z]=xy([u+s*width,v+t*length]);
      return [x,y+h,z];
    },cols,rows);
  }
}
