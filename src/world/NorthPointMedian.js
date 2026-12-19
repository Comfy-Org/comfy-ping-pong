// Tree centres estimated on the Esri World Imagery orthophoto in pier metres.
// The two planting strips start separately at the end of the Chestnut turn pocket.
import * as THREE from 'three';
import {GroundSunMask} from './GroundSunMask.js';
import {pierPoint} from './PierOne.js';
import {palmShadowStamp} from './WaterfrontPalms.js';

const bayside=[[-1236.75,-45.50],[-1264.50,-51.50],[-1293.75,-57.25],[-1322.50,-64.25]];
const cityside=[[-1261.25,-61.25],[-1291.00,-67.50],[-1318.25,-74.00]];
export const northPointPalms=[...bayside,...cityside].map(pierPoint);

function palmShade(){
  const left=-1330,near=-82,width=117,height=44;
  const canvas=document.createElement('canvas');
  canvas.width=2048;canvas.height=768;
  const ctx=canvas.getContext('2d'),step=canvas.width/width;
  ctx.fillStyle='#000';ctx.fillRect(0,0,canvas.width,canvas.height);
  const stamp=palmShadowStamp('#fff');
  for(const [u,v] of [...bayside,...cityside]){
    const x=(u-left)*step,y=(near+height-v)*canvas.height/height;
    const dx=-5.6*step,dy=-4.2*step;
    ctx.strokeStyle='#fff';ctx.lineWidth=.56*step;
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+dx,y+dy);ctx.stroke();
    ctx.drawImage(stamp,x+dx-4.8*step,y+dy-4.5*step,9.6*step,9*step);
  }
  const origin=pierPoint([left,near]);
  const axis=(u,v)=>pierPoint([left+u,near+v]).map((x,i)=>x-origin[i]);
  return new GroundSunMask(new THREE.CanvasTexture(canvas),{origin,axisU:axis(1,0),axisV:axis(0,1),
    size:[width,height],throwPerMetre:[0,0],referenceHeight:0,shade:[.32,.34,.42]});
}

export function buildNorthPointMedian(ground,wall,paving,curb){
  // Separate the local sun mask from the two-metre repeat so individual stones
  // stay sharp when the camera is beside the planting strip.
  const shade=palmShade(),loader=new THREE.TextureLoader();
  function finish(url){
    const material=paving.clone(),map=loader.load(url);
    map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=8;
    map.wrapS=map.wrapT=THREE.RepeatWrapping;map.repeat.setScalar(.5);
    map.rotation=-.37;material.map=map;
    material.emissive.set('#3d3834');
    return shade.apply(material,[1,0,0]);
  }
  const surface=finish(new URL('./textures/pier-31-setts.webp',import.meta.url).href);
  const gravel=finish(new URL('./textures/pier-31-gravel.webp',import.meta.url).href);
  function strip(tip,trees,end,bayWidth,cityWidth){
    const stations=[tip,...trees,end];
    // Offset the sides in waterfront coordinates so adjacent segments meet as the road bends.
    const left=stations.map(([u,v],i)=>[u,v+(i===0 ? .31 : bayWidth)]);
    const right=stations.map(([u,v],i)=>[u,v-(i===0 ? .31 : cityWidth)]);
    const ring=[...left,...right.toReversed()].map(pierPoint);
    ground.floor(surface,ring,.13);
    for(const [i,[u,v]] of trees.entries()){
      const [nextU,nextV]=stations[i+2];
      const slope=(nextV-v)/(nextU-u);
      const bed=[[-2.2,-cityWidth+.09],[2.2,-cityWidth+.09],[2.2,bayWidth-.09],[-2.2,bayWidth-.09]];
      ground.floor(gravel,bed.map(([along,across])=>pierPoint([u+along,v+slope*along+across])),.134);
    }
    for(let i=0;i<ring.length;i++){
      const edge=wall(ring[i],ring[(i+1)%ring.length]);
      edge.box(curb,0,edge.length,-.085,.132,-.045,.045);
    }
    return {left,right};
  }
  const bay=strip([-1216.2,-41.4],bayside,[-1328.65,-66.16],1.95,1.18);
  const city=strip([-1241.6,-57.35],cityside,[-1328.65,-77.28],1.15,3.35);
  // Continue the cobbles under the flush rails between the planting strips.
  const tracksideTip=[bay.right[0][0],bay.right[0][1]-7.5];
  ground.floor(surface,[...bay.right,...city.left.toReversed(),tracksideTip].map(pierPoint),-.072);
}
