// Court end of Embarcadero Plaza, in world metres. © OpenStreetMap
// contributors (ODbL), forecourt 196662099, Steuart bend 680402690 and
// crossing via 196662077. Paving widths, tree centres and curb elevations
// estimated from Esri World Imagery, aligned to the two crosswalks.
import * as THREE from 'three';
import {GroundSunMask} from './GroundSunMask.js';
import {palmShadowStamp} from './WaterfrontPalms.js';

// Leave the middle clear from Steuart to the existing Embarcadero ramps.
// The side groups sit in brick, separate from the two waterfront rows.
export const courtPlazaPalms=[
  [-404.3,-129.4],[-395.4,-129.2],[-404.6,-119.3],[-395.8,-119.1],
  [-397.1,-110.8],[-425.2,-129.8],[-433.4,-129.9],[-425.5,-113.1],[-433.7,-113.3],
];

function palmShade(){
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=1024;
  const ctx=canvas.getContext('2d'),stamp=palmShadowStamp('#fff');
  ctx.fillStyle='#000';
  ctx.fillRect(0,0,1024,1024);
  ctx.strokeStyle='#999';
  ctx.lineWidth=9;
  for(const [x,z] of courtPlazaPalms){
    const u=(x+448)*16,v=(-95-z)*16;
    ctx.beginPath();ctx.moveTo(u,v);ctx.lineTo(u-81,v-46);ctx.stroke();
    ctx.drawImage(stamp,u-153,v-118,144,144);
  }
  return new GroundSunMask(new THREE.CanvasTexture(canvas),{
    origin:[-448,-159],axisU:[1,0],axisV:[0,1],size:[64,64],
    referenceHeight:.04,throwPerMetre:[0,0],shade:[.48,.55,.63]
  });
}

function promenade(ground,brick,concrete){
  const mask=palmShade(),red=new THREE.Vector3(1,0,0);
  const stone=colour=>{
    const material=concrete.clone();
    material.color.set(colour);
    return mask.apply(material,red);
  };
  const dark=stone('#8e9089'),light=stone('#d2d3ca');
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

// Paired curb returns. The outer edge of the bend wraps the striped
// forecourt while the inner edge meets the corner of the arcade.
const outer=[[-422.1,-80],[-421.1,-85.9],[-419.1,-90.55],[-415.6,-94.7],
  [-411.5,-97.65],[-407.25,-99.3],[-403.25,-100.42]];
const inner=[[-411.05,-80],[-410.45,-82.93],[-409.1,-85.45],[-407.34,-87.25],
  [-405.53,-88.51],[-403.25,-89.35]];
const roadY=-.081,walkY=.019;

export function buildCourtPlaza(batch,ground,wall,solid,brick,{asphalt,concrete,white}){
  promenade(ground,brick,concrete);
  const lip=solid('#b0aa9d'),gutter=solid('#84827d');
  const surround=concrete.clone();
  surround.color.set('#dad4c6');
  const curb=path=>{
    for(let i=1;i<path.length;i++){
      const f=wall(path[i-1],path[i]);
      f.box(lip,0,f.length,roadY,walkY+.003,-.087,.087);
    }
    batch.strip(gutter,path,.65,roadY+.009);
  };
  ground.floor(asphalt,[...outer,...inner.toReversed()],roadY);
  ground.floor(surround,[...outer,[-403.25,-103.7],[-437.5,-103.9],[-437.5,-84.5],[-435,-84.5],[-435,-80]],walkY);
  ground.floor(surround,[...inner,[-403.25,-80]],walkY);
  curb(outer);curb(inner);
  // Two lighter poured bands follow the wheel paths through the bend.
  for(const line of [
    [[-413,-80],[-412.4,-83.6],[-410.9,-86.47],[-408.48,-89],[-406.46,-90.3],[-403.25,-91.45]],
    [[-420,-80],[-419.1,-85.2],[-417.4,-89.32],[-414.25,-93.12],[-410.6,-95.7],[-406.8,-97.23],[-403.25,-98.3]],
  ])batch.strip(concrete,line,.73,-.066);
  for(let i=0;i<8;i++){
    const x=-421.65+i*1.39;
    batch.strip(white,[[x,-80.32],[x+.54,-84.52]],.56,-.052);
  }

  // Keep paint on the road. The original crossing ran up onto both
  // sidewalks and the nominal walk surface hid the bottom of the ramps.
  const west=-403.25,east=-397.45,low=-100.42,high=-89.35,run=1.48;
  const strip=(a,b)=>[[west,a],[east,a],[east,b],[west,b]];
  ground.floor(asphalt,strip(low,high),roadY);
  for(const [z,side,back] of [[low,-1,-103.7],[high,1,-80]]){
    ground.floor(concrete,strip(z,z+side*run),(x,v)=>roadY+(walkY-roadY)*side*(v-z)/run);
    ground.floor(surround,strip(z+side*run,back),walkY);
    for(const x of [west,east]){
      batch.triangle(lip,[x,roadY,z],[x,walkY,z],[x,walkY,z+side*run]);
    }
  }
  for(let i=0;i<9;i++){
    const z=low+.61+i*1.23;
    batch.strip(white,[[west+.16,z],[east-.16,z+.09]],.56,-.06);
  }

  // Match the existing Steuart junction and the opposite loading curb.
  const near=[[east,low],[-395.3,-100.36],[-360,-99.58],[-331.2,-98.4]];
  const far=[[east,high],[-395.3,-89.29],[-360,-88.51],[-331.2,-88.4]];
  ground.floor(asphalt,[...near,...far.toReversed()],roadY);
  ground.floor(surround,[...near,[-331.2,-103.15],[-391.9,-103.2],[east,-103.7]],walkY);
  ground.floor(surround,[...far,[-331.2,-86.32],[-395.3,-87.6],[east,-87.65]],walkY);
  curb(near);curb(far);
  batch.strip(white,[[-396.4,-99.72],[-396.4,-89.73]],.32,-.059);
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
