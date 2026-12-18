// Street View POdqR4iEvb7byPO2-Ao_Kw (December 2024) and the CAST
// frontage photo. Positions are metres along the facade and out onto the walk.
import * as THREE from 'three';
import {beam,turned} from './WaterfrontFixtures.js';

export const pedestrianDoor = 15.04;
export const entranceLantern = [11.28, -6.92];
const callBox = [12.34,-7.56], pipe = [13.83,-.43];
export const entranceObstacles = [
  [...callBox,.17,'Pier 29 street call box'], [...pipe,.14,'Pier 29 standpipe'],
];

function tsunamiSign(parent,w,x,depth) {
  const canvas=document.createElement('canvas');
  canvas.width=256; canvas.height=160;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#225197';ctx.fillRect(0,0,256,160);
  ctx.strokeStyle=ctx.fillStyle='#f5f3e8';
  ctx.lineWidth=3;ctx.strokeRect(3,3,250,154);
  ctx.textAlign='center';ctx.font='bold 17px Arial';
  ctx.fillText('TSUNAMI HAZARD ZONE',128,24);
  ctx.fillRect(4,29,248,2);ctx.fillRect(4,119,248,2);
  ctx.beginPath();ctx.moveTo(6,75);ctx.bezierCurveTo(62,10,84,53,108,58);
  ctx.bezierCurveTo(70,45,54,91,85,99);ctx.bezierCurveTo(132,118,174,86,245,97);
  ctx.lineTo(245,115);ctx.lineTo(6,115);ctx.fill();
  // Running figures above the rising ground on the right of the wave.
  for(const [px,py] of [[150,79],[199,65]]){
    ctx.beginPath();ctx.arc(px+7,py-16,5,0,Math.PI*2);ctx.fill();
    ctx.lineWidth=5;ctx.lineCap='round';ctx.lineJoin='round';
    for(const line of [[[-1,-5],[4,-10],[9,-5],[17,-9]],[[4,-10],[-3,4],[-11,5],[-16,15]],[[-3,4],[4,9],[0,19]]]){
      ctx.beginPath();line.forEach(([dx,dy],i)=>i?ctx.lineTo(px+dx,py+dy):ctx.moveTo(px+dx,py+dy));ctx.stroke();
    }
  }
  ctx.font='bold 10px Arial';ctx.fillText('IN CASE OF EARTHQUAKE GO',128,135);
  ctx.fillText('TO HIGH GROUND OR INLAND',128,148);
  const map=new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=8;
  const face=new THREE.Mesh(new THREE.PlaneGeometry(.81,.50),new THREE.MeshStandardMaterial({map,roughness:.68}));
  face.rotation.y=-Math.atan2(w.tz,w.tx);face.position.fromArray(w.point(x,3.39,depth+.096));
  face.name='Pier 29 tsunami zone sign';parent.add(face);
}

export function streetCallBox(batch,w,x,d,red,iron,pale){
  const offset=-d,[cx,,cz]=w.point(x,0,offset);
  turned(batch,red,cx,cz,[[.054,.065],[.12,.072],[.20,.052],[.99,.052],[1.05,.09]],12);
  w.box(red,x-.13,x+.13,1,1.54,offset-.10,offset+.10);
  w.box(red,x-.16,x+.16,1.51,1.56,offset-.13,offset+.13);
  for(const side of [-1,1]){
    const u=x+side*.17;
    batch.quad(red,w.point(u,1.55,offset-.13),w.point(u,1.55,offset+.13),
      w.point(x,1.65,offset+.13),w.point(x,1.65,offset-.13));
  }
  for(const edge of [-.13,.13])batch.triangle(red,w.point(x-.17,1.55,offset+edge),
    w.point(x+.17,1.55,offset+edge),w.point(x,1.65,offset+edge));
  w.box(red,x-.097,x+.097,1.075,1.43,offset+.10,offset+.113);
  w.panel(pale,x-.054,x+.054,1.29,1.32,offset+.116);
  w.box(iron,x+.063,x+.081,1.14,1.20,offset+.114,offset+.125);
}

export function entranceFixtures(batch,w,solid,parent){
  const silver=solid('#9ea396'),iron=solid('#585b54'),red=solid('#b34336');
  red.emissive.set('#701e16');
  const blue=solid('#336778'),pale=solid('#ceccb8');
  const [post,postD]=entranceLantern,signDepth=-postD;
  w.box(silver,post-.409,post+.409,3.13,3.65,signDepth+.055,signDepth+.09);
  tsunamiSign(parent,w,post,signDepth);
  for(const y of [3.23,3.55])w.box(blue,post-.12,post+.12,y,y+.035,signDepth-.12,signDepth+.06);

  streetCallBox(batch,w,...callBox,red,iron,pale);

  const [r,rd]=pipe,[rx,,rz]=w.point(r,0,-rd);
  turned(batch,silver,rx,rz,[[.055,.065],[.53,.067],[.59,.12],[.75,.14],[.82,.105],[.92,.09]],12);
  const [sx,,sz]=w.point(r+.22,0,-rd+.015);
  turned(batch,silver,sx,sz,[[.055,.045],[.47,.047],[.52,.070],[.76,.072],[.79,.059]],10);
  for(const side of [-1,1]){
    beam(batch,iron,w.point(r,.74,-rd),w.point(r+side*.14,.68,-rd+.08),.115);
    w.box(silver,r+side*.14-.058,r+side*.14+.058,.62,.74,-rd+.065,-rd+.12);
  }
}

export function sidewalkCovers(w,solid){
  const iron=solid('#69695f'),steel=solid('#aaa99c'),slab=solid('#a6a296'),joint=solid('#77756e');
  // Two narrow longitudinal concrete bands and the transverse group of flush lids.
  const rough=solid('#b6a997');
  rough.map=new THREE.TextureLoader().load(new URL('./textures/pier-29-cast-concrete.webp',import.meta.url).href);
  rough.map.wrapS=rough.map.wrapT=THREE.RepeatWrapping;
  rough.map.colorSpace=THREE.SRGBColorSpace;rough.map.repeat.set(1/1.35,1/1.35);
  rough.userData.groundTiling=true;
  // The concrete around the service lids was recast separately from the walk.
  for(const [near,far] of [[3.62,5.35],[5.37,6.79],[6.81,7.67]]){
    w.box(rough,12.59,15.98,.055,.061,near,far);
  }
  for(const d of [1.95,2.39])w.box(joint,8.6,37.8,.055,.061,d,d+.032);
  w.box(slab,8.6,37.8,.055,.060,1.99,2.39);
  function lid(x,d,width,length){
    const left=x-width/2,right=x+width/2,back=d-length/2,front=d+length/2;
    w.box(iron,left,right,.055,.067,back,front);
    w.box(steel,left+.016,right-.016,.067,.071,back+.016,front-.016);
    for(const u of [left+.070,right-.070])w.box(iron,u-.012,u+.012,.071,.074,d-.025,d+.025);
  }
  for(const x of [13.21,13.76,14.31,14.86])lid(x,7.34,.47,.64);
  for(const x of [13.73,14.98])lid(x,6.23,.78,.43);
  for(const x of [14.0,14.79])lid(x,4.27,.78,.61);
  for(const x of [12.89,15.56])lid(x,6.48,.19,.47);
}
