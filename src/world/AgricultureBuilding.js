// National Register 78000756: granite plinth, pressed Flemish-bond brick,
// ochre entrance surrounds, copper cornice and tiled hip roofs. OSM 104599975.
import * as THREE from 'three';
import {beam} from './WaterfrontFixtures.js';

export const AGRICULTURE_BUILDING='Ferry Station Post Office Building';

function finishTexture(solid,roof=false) {
  const canvas=document.createElement('canvas');canvas.width=384;canvas.height=192;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle=roof?'#784e3e':'#bfa082';ctx.fillRect(0,0,384,192);
  let seed=104599975;
  function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
  const rows=roof?6:12,height=192/rows;
  for(let row=0;row<rows;row++)for(let j=-1;j<7;j++){
    const x=j*64+(row%2)*32,y=row*height;
    for(const [dx,width] of roof?[[0,16],[16,16],[32,16],[48,16]]:[[0,42],[42,22]]){
      const shade=Math.floor((roof?67:32)*random());
      const base=roof?[85,45,33]:[170,97,56];
      ctx.fillStyle='rgb('+base.map(v=>v+shade).join(',')+')';
      ctx.fillRect(x+dx+1,y+1,width-1,height-1);
      if(roof){ctx.fillStyle='#be8861';ctx.fillRect(x+dx+2,y+1,3,height-2);}
      for(let k=0;k<12;k++){ctx.fillStyle='rgba(62,35,25,.11)';ctx.fillRect(x+dx+random()*width,y+random()*height,2,1);}
    }
  }
  const map=new THREE.CanvasTexture(canvas);map.wrapS=map.wrapT=THREE.RepeatWrapping;
  map.colorSpace=THREE.SRGBColorSpace;map.repeat.setScalar(roof?.45:.64);
  const mat=solid('#ffffff');mat.map=map;
  if(roof){
    mat.userData.groundTiling=true;
    map.anisotropy=4;
  }else{
    mat.userData.wallTiling=true;
    mat.emissiveMap=map;
    mat.emissive.set('#73706d');
  }
  return mat;
}

export function buildAgricultureBuilding(batch,wall,solid) {
  const datum=wall([-200.8,-201],[-250.9,-209.9]);
  const xyz=(u,d,y)=>datum.point(u,y,d);
  const xy=(u,d)=>{const [x,,z]=xyz(u,d,0);return [x,z];};
  const brick=finishTexture(solid), tile=finishTexture(solid,true), ochre=solid('#c39965');
  const stone=solid('#a8a198'), copper=solid('#665549'), window=solid('#405158',.30), iron=solid('#53504b');
  // Paired upper sash and a deep cornice read above the ferry roofs.
  const recess=solid('#302a28'), sash=solid('#afa993');
  function facade(a,b,height,bays,entry=false) {
    const w=wall(xy(...a),xy(...b)),pitch=w.length/bays;
    w.panel(brick,0,w.length,.40,height);
    w.box(stone,0,w.length,0,.54,-.11,.02);
    w.box(ochre,0,w.length,height-.32,height-.14,-.16,.03);
    w.box(copper,-.15,w.length+.15,height-.14,height+.1,-.33,.22);
    if(height>9){
      w.box(recess,0,w.length,height-.64,height-.32,-.06,.01);
      w.box(ochre,0,w.length,6.85,7.08,-.15,.04);
      for(const edge of [0,w.length-.86]){
        w.box(ochre,edge,edge+.86,.54,height-.32,-.11,0);
      }
    }
    for(let i=0;i<bays;i++) {
      const mid=(i+.5)*pitch,door=entry && [0,Math.floor(bays/2),bays-1].includes(i);
      const width=Math.min(pitch*(door?.65:.52),3.02),left=mid-width/2,right=mid+width/2;
      const base=door?.13:1.05,top=5.68;
      for(const x of [left-.13,right])w.box(door?ochre:brick,x,x+.13,base,top+.18,-.18,-.04);
      w.box(ochre,left-.17,right+.17,top,top+.15,-.18,0);
      w.box(ochre,left-.18,right+.18,base-.1,base+.05,-.19,.01);
      w.panel(window,left,right,base,top,-.035);
      w.panel(iron,mid-.04,mid+.04,base,top,-.057);
      for(const y of [3.12,4.65])w.panel(iron,left,right,y,y+.06,-.058);
      if(height<9)continue;
      const topWidth=Math.min(1.76,width);
      w.box(ochre,mid-topWidth/2-.1,mid+topWidth/2+.1,7.62,7.77,-.16,0);
      w.panel(window,mid-topWidth/2,mid+topWidth/2,7.77,9.52,-.031);
      w.panel(sash,mid-.055,mid+.055,7.77,9.52,-.055);
      w.panel(sash,mid-topWidth/2,mid+topWidth/2,8.86,8.94,-.061);
      if(door)for(const side of [-1,1]){
        const edge=mid+side*(width/2+.36);w.box(ochre,edge-.19,edge+.19,.53,height-.32,-.21,-.065);
      }
    }
  }
  // Front range and the projecting south wing flank the lower rear service roof.
  const width=datum.length, frontDepth=16.7, wing=11.2, depth=47.2;
  facade([0,0],[width,0],10.75,11,true);
  facade([width,0],[width,frontDepth],10.75,3);
  facade([width,frontDepth],[wing,frontDepth],10.75,8);
  facade([wing,frontDepth],[wing,depth],10.75,7);
  facade([wing,depth],[0,depth],10.75,3);
  facade([0,depth],[0,0],10.75,10);
  facade([width,frontDepth],[width,39.1],6.45,5);
  facade([width,39.1],[wing,39.1],6.45,8);
  batch.floor(copper,[xy(wing,frontDepth),xy(width,frontDepth),xy(width,39.1),xy(wing,39.1)],6.47);
  // One continuous L-shaped hip as seen from Pier 14 and in the
  // South Basin aerial. Intersect the two equal pitches at the inside
  // corner. Pitch and the pale mortar cap width are photo estimates.
  const lip=.34, eave=10.86, pitch=.44;
  const rim=(u,d)=>xyz(u,d,eave);
  const a=rim(-lip,-lip), b=rim(-lip,depth+lip);
  const c=rim(wing+lip,depth+lip), d=rim(wing+lip,frontDepth+lip);
  const e=rim(width+lip,frontDepth+lip), f=rim(width+lip,-lip);
  const ridge=(u,v,run)=>xyz(u,v,eave+(run+lip)*pitch);
  const main=frontDepth/2, side=wing/2;
  const p=ridge(main,main,main), q=ridge(width-main,main,main);
  const r=ridge(side,depth-side,side), s=ridge(side,frontDepth-side,side);
  batch.quad(tile,a,f,q,p);
  batch.triangle(tile,f,e,q);
  batch.quad(tile,e,d,s,q);
  batch.triangle(tile,q,s,p);
  batch.quad(tile,d,c,r,s);
  batch.triangle(tile,c,b,r);
  batch.quad(tile,b,a,s,r);
  batch.triangle(tile,a,p,s);
  const cap=solid('#c1a08a');
  for(const [from,to] of [[a,p],[p,q],[f,q],[e,q],[b,r],[c,r],[r,s]]){
    beam(batch,cap,from,to,.17);
  }
  beam(batch,copper,d,s,.16);
  batch.floor(stone,[[-251.3,-217.7],[-191.5,-214.8],[-185.8,-246.3],[-244.3,-256.8]],.035);
}
