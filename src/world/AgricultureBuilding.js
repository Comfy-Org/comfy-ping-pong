// National Register 78000756: granite plinth, pressed Flemish-bond brick,
// ochre entrance surrounds, copper cornice and tiled hip roofs. OSM 104599975.
import * as THREE from 'three';
import {beam} from './WaterfrontFixtures.js';

export const AGRICULTURE_BUILDING='Ferry Station Post Office Building';

// The same two endpoints bound the east edge of the public plaza.
export const postalQuayEdge=[[-251.3,-217.7],[-244.3,-256.8]];

function finishTexture(solid,roof=false) {
  const canvas=document.createElement('canvas');canvas.width=384;canvas.height=192;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle=roof?'#79533e':'#c8a888';ctx.fillRect(0,0,384,192);
  let seed=104599975;
  function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
  const rows=roof?6:12,height=192/rows;
  for(let row=0;row<rows;row++)for(let j=-1;j<7;j++){
    const x=j*64+(row%2)*32,y=row*height;
    for(const [dx,width] of roof?[[0,16],[16,16],[32,16],[48,16]]:[[0,42],[42,22]]){
      const shade=Math.floor((roof?52:36)*random());
      const base=roof?[90,60,35]:[123,65,39];
      ctx.fillStyle='rgb('+base.map(v=>v+shade).join(',')+')';
      ctx.fillRect(x+dx+1,y+1,width-2,height-2);
      if(roof){ctx.fillStyle='#be8861';ctx.fillRect(x+dx+2,y+1,3,height-2);}
      for(let k=0;k<12;k++){ctx.fillStyle='rgba(62,35,25,.11)';ctx.fillRect(x+dx+random()*width,y+random()*height,2,1);}
    }
  }
  const map=new THREE.CanvasTexture(canvas);map.wrapS=map.wrapT=THREE.RepeatWrapping;
  map.colorSpace=THREE.SRGBColorSpace;map.repeat.set(roof?.39:.53,roof?.46:1.06);
  map.anisotropy=4;
  const mat=solid('#ffffff');mat.map=map;
  if(roof){
    mat.userData.groundTiling=true;
  }else{
    mat.userData.wallTiling=true;
    mat.emissiveMap=map;
    mat.emissive.set('#73706d');
  }
  return mat;
}

// The street and return elevations follow NoeHill's Ferry Station Post Office
// photographs. These are drawn materials, with estimated reveal and sash depths.
function casements(batch,solid){
  const c=document.createElement('canvas');
  c.width=768;c.height=512;
  const g=c.getContext('2d');
  const rect=(color,x,y,w,h)=>{g.fillStyle=color;g.fillRect(x,y,w,h);};
  const trim='#c2baa8';
  for(let i=0;i<3;i++){
    const x=i*256;
    rect('#352e29',x,0,256,512);
    rect('#7c756b',x+6,6,244,500);
    const sky=g.createLinearGradient(0,0,0,512);
    sky.addColorStop(0,'#404448');
    sky.addColorStop(.21,'#a8b6bc');
    sky.addColorStop(.54,i===1?'#78838a':'#777671');
    sky.addColorStop(1,'#363c3d');
    rect(sky,x+16,15,224,480);
    for(let k=0;k<12;k++){
      const y=132+((k*47+i*21)%64);
      rect(k%3?'#2e343b49':'#f4f5ed29',x+17+k*18,y,18,486-y);
    }
    // Paired painted lights, transom, and dark double doors.
    const frame=i===2?'#504438':trim;
    for(const j of [13,122,232])rect(frame,x+j,12,11,490);
    for(const y of [12,492])rect(frame,x+13,y,225,10);

    if(i!==1)rect(trim,x+13,129,225,14);
    for(const j of [55,88,166,199])rect(trim,x+j,14,3,i===1?480:116);
    for(const y of i===1?[105,200,302,398]:[70,253,371])rect(frame,x+16,y,222,i===1?6:4);
    if(i===2){
      for(const j of [18,130]){
        rect(frame,x+j,143,104,350);
        rect('#373f40',x+j+11,162,81,204);
        rect('#302723',x+j+11,385,81,90);
        rect('#604c37',x+j+16,389,71,82);
      }
    }
    const shade=g.createLinearGradient(0,0,0,80);
    shade.addColorStop(0,'#181615a6');shade.addColorStop(1,'#18161500');
    rect(shade,x,0,256,80);
  }
  const map=new THREE.CanvasTexture(c);
  map.colorSpace=THREE.SRGBColorSpace;
  map.anisotropy=4;
  const glass=solid('#ffffff',.43),uv=[];
  glass.map=glass.emissiveMap=map;
  glass.emissive.set('#797976');
  batch.surfaceUVs??=new Map();
  batch.surfaceUVs.set(glass,uv);
  return (w,a,b,y,h,tile)=>{
    const left=(tile*256+2)/768,right=left+252/768;
    w.panel(glass,a,b,y,h,.28);
    uv.push(left,0,right,0,right,1,left,0,right,1,left,1);
  };
}

export function buildAgricultureBuilding(batch,wall,solid) {
  const datum=wall([-200.8,-201],[-250.9,-209.9]);
  const xyz=(u,d,y)=>datum.point(u,y,d);
  const xy=(u,d)=>{const [x,,z]=xyz(u,d,0);return [x,z];};
  const brick=finishTexture(solid), tile=finishTexture(solid,true), ochre=solid('#dba461');
  const stone=solid('#a9a198'), copper=solid('#493d34'), recess=solid('#392b23');
  const glass=casements(batch,solid);
  const light=solid('#ecc28a'),shade=solid('#8b5731');
  // Bevel each projecting terracotta course along its upper and lower edges.
  function courses(w,a,b,y,top,count){
    w.panel(shade,a,b,y,top,-.045);
    const point=(x,h,d)=>w.point(x,h,d);
    const pitch=(top-y)/count;
    for(let j=0;j<count;j++){
      const lo=y+j*pitch,hi=lo+pitch;
      w.panel(ochre,a,b,lo+.08,hi-.046,-.16);
      if(b-a>.9){
        const seam=a+(b-a)*(j%2?.33:.67);
        w.panel(shade,seam-.012,seam+.012,lo+.08,hi-.046,-.164);
      }
      batch.quad(light,point(a,hi-.046,-.16),point(b,hi-.046,-.16),
        point(b,hi,-.045),point(a,hi,-.045));
      batch.quad(shade,point(a,lo,-.045),point(b,lo,-.045),
        point(b,lo+.08,-.16),point(a,lo+.08,-.16));
    }
    for(const x of [a,b])batch.quad(shade,w.point(x,y,0),w.point(x,y,-.16),
      w.point(x,top,-.16),w.point(x,top,0));
  }
  // Leave actual holes in the masonry. The reveals sit inside the mapped
  // walls, with a continuous granite base interrupted only at the doors.
  function opening(w,a,b,lo,hi,tile){
    for(const x of [a,b])batch.quad(brick,w.point(x,lo,0),w.point(x,hi,0),
      w.point(x,hi,.29),w.point(x,lo,.29));
    for(const h of [lo,hi])batch.quad(h===lo?stone:recess,w.point(a,h,0),
      w.point(b,h,0),w.point(b,h,.29),w.point(a,h,.29));
    glass(w,a,b,lo,hi,tile);
  }
  function portal(w,left,right,head){
    for(const a of [left-.46,right])courses(w,a,a+.46,.78,head,7);
    // The splayed voussoirs are wider at the cornice than at the lintel.
    w.panel(shade,left-.46,right+.46,head,head+.77,-.04);
    const step=(j,t)=>w.point(left-.46*t+(right-left+.92*t)*j/7,head+.77*t,-.15);
    for(let j=0;j<7;j++)batch.quad(ochre,step(j+.04,0),step(j+.96,0),step(j+.96,1),step(j+.04,1));
    w.box(ochre,left-.56,right+.56,head+.77,head+.95,-.33,.01);
    w.panel(recess,left-.45,right+.45,head+.70,head+.77,-.17);
  }
  function facade(a,b,height,bays,{front=false,end=false}={}) {
    const w=wall(xy(...a),xy(...b)),pitch=w.length/bays;
    const upper=height>9;
    if(!upper)w.box(ochre,0,w.length,height-.32,height+.08,-.14,.05);
    if(upper){
      w.box(recess,-.08,w.length+.08,height-.55,height-.34,-.21,.02);
      w.box(copper,-.45,w.length+.45,height-.34,height+.1,-.45,.08);
      w.box(ochre,0,w.length,6.6,6.96,-.16,.04);
      w.box(ochre,0,w.length,height-.78,height-.55,-.15,.02);
      for(const x of [0,w.length-1.04]){
        courses(w,x,x+1.04,.78,6.6,10);
        courses(w,x,x+1.04,6.96,height-.78,5);
      }
    }
    for(let i=0;i<bays;i++){
      const start=i*pitch,stop=start+pitch;
      // The end portals clear the projecting corner blocks.
      const shift=front && i===0 ? .45 : front && i===bays-1 ? -.45 : 0;
      const mid=(start+stop)/2+shift;
      const door=front && (i===0||i===bays-1||i===Math.floor(bays/2));
      // The plaza return has a narrow slot between the two wide surrounds.
      const slot=end && i===1;
      const surround=door||(end && !slot);
      const half=slot?.32:door?1.05:Math.min(.97,pitch*.24);
      const left=mid-half,right=mid+half,sill=door?.09:.99,head=slot?4.28:surround?5.06:5.24;
      const strip=(x,z)=>{
        w.panel(stone,x,z,-.08,.78,-.03);
        w.panel(brick,x,z,.77,upper?6.64:height);
      };
      strip(start,left);strip(right,stop);
      if(door){
        w.box(stone,left,right,0,sill,-.03,.29);
      }else{
        w.panel(stone,left,right,0,.78,-.03);
        w.box(ochre,left-.08,right+.08,.78,sill,-.1,.01);
      }
      w.panel(brick,left,right,head,upper?6.64:height);
      opening(w,left,right,sill,head,door?2:0);
      if(surround)portal(w,left,right,head);
      else if(!slot)w.box(brick,left-.1,right+.1,head,head+.38,-.065,.02);
      if(!upper)continue;
      const l=mid-.78,r=mid+.78;
      w.panel(brick,start,l,6.9,height-.7);
      w.panel(brick,r,stop,6.9,height-.7);
      opening(w,l,r,6.96,height-.78,1);
      if(front && (i===1||i===bays-3))courses(w,stop-.64,stop+.64,6.96,height-.78,5);
      else if(front && (i===4||i===5)){
        w.box(ochre,stop-1.09,stop+1.09,7.3,9.54,-.11,.01);
        w.panel(shade,stop-.94,stop+.94,7.43,9.4,-.115);
        const point=(u,y)=>w.point(stop+u,8.42+y,-.129);
        batch.quad(ochre,point(-.88,0),point(0,.91),point(.88,0),point(0,-.91));
      }else if(i<bays-1){
        const point=(u,y)=>w.point(stop+u,8.39+y,-.025);
        batch.quad(ochre,point(-.28,0),point(0,.33),point(.28,0),point(0,-.33));
      }
    }
  }
  // Front range and the projecting south wing flank the lower rear service roof.
  const width=datum.length, frontDepth=16.7, wing=11.2, depth=47.2;
  facade([0,0],[width,0],10.75,11,{front:true});
  facade([width,0],[width,frontDepth],10.75,3,{end:true});
  facade([width,frontDepth],[wing,frontDepth],10.75,8);
  facade([wing,frontDepth],[wing,depth],10.75,7);
  facade([wing,depth],[0,depth],10.75,3);
  facade([0,depth],[0,frontDepth],10.75,6);
  facade([0,frontDepth],[0,0],10.75,3);
  facade([width,frontDepth],[width,39.1],6.45,5);
  facade([width,39.1],[wing,39.1],6.45,8);
  batch.floor(copper,[xy(wing,frontDepth),xy(width,frontDepth),xy(width,39.1),xy(wing,39.1)],6.47);
  // One continuous L-shaped hip as seen from Pier 14 and in the
  // South Basin aerial. Intersect the two equal pitches at the inside
  // corner. Pitch and the pale mortar cap width are photo estimates.
  const lip=.48, eave=10.85, pitch=.36;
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
  batch.floor(stone,[postalQuayEdge[0],[-191.5,-214.8],[-185.8,-246.3],postalQuayEdge[1]],.035);
}
