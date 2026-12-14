// Embarcadero Plaza. OSM steps 196667180/181 descend to court loop 196662083.
// Stone dimensions and the east landing are estimated from Dead.rabbit's
// Steuart Tower and Spear Tower photograph (April 2021).
import * as THREE from 'three';
import { turned } from './WaterfrontFixtures.js';
import { allowFootprint } from './WalkableFootprint.js';

const lawnEnd = [[-349.6,-129],[-334.1,-128.6],[-334.6,-109.3],[-350.0,-109.7]];
const flights = [
  {from:[-333.67,-106.575], to:[-384.3,-107.44], center:25.53, link:[[-359.2,-104.4],[-359.2,-109.7]]},
  {from:[-383.8,-132.42], to:[-333.17,-131.555], center:24.6, link:[[-359.2,-134.1],[-359.2,-129]]},
  {from:[-333.17,-131.555], to:[-333.67,-106.575], center:12.54},
];
const sphere = {x:-336.9,z:-118.6,radius:.62};
const low = .024, rise = .15, top = low + 3*rise, tread = .44, halfWidth = 1.85;

export function allowBocceTerrace(extend, colliders) {
  allowFootprint(lawnEnd,extend,.1);
  for (const {from,to,center,link} of flights) {
    if (link) {
      const [[x,z],[,endZ]] = link;
      extend(x-halfWidth+.38,x+halfWidth-.38,Math.min(z,endZ)-.2,Math.max(z,endZ)+.2);
    }
    // Short sections follow the curb angle without cutting into either path.
    const dx=to[0]-from[0], dz=to[1]-from[1], length=Math.hypot(dx,dz);
    for (const [start,end] of [[0,center-halfWidth],[center+halfWidth,length]]) {
      for (let a=start;a<end;a+=2) {
        const b=Math.min(a+2,end);
        const x0=from[0]+dx*a/length,x1=from[0]+dx*b/length;
        const z0=from[1]+dz*a/length,z1=from[1]+dz*b/length;
        colliders.push({minX:Math.min(x0,x1)-.21,maxX:Math.max(x0,x1)+.21,
          minZ:Math.min(z0,z1)-.21,maxZ:Math.max(z0,z1)+.21,name:'terrace curb'});
      }
    }
  }
  const {x,z,radius} = sphere;
  colliders.push({minX:x-radius,maxX:x+radius,minZ:z-radius,maxZ:z+radius,name:'stone sphere'});
}

// Pale mineral flecks on the stone, and fine blades mixed with clover in the grass.
function stippledSurface(solid,base,colors,repeat,grass=false) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = base;
  ctx.fillRect(0,0,256,256);
  let seed = 196667180;
  const random = () => ((seed = (Math.imul(seed,1664525)+1013904223) >>> 0) / 4294967296);
  for (let i=0; i<15500; i++) {
    ctx.fillStyle = colors[Math.floor(random()*colors.length)];
    const x=random()*256, y=random()*256;
    ctx.fillRect(x,y,grass ? .55+random()*2.4 : 1,grass ? 1+random()*3.2 : 1);
  }
  if (grass) {
    ctx.fillStyle='#d2d1ac';
    for (let i=0;i<100;i++) {
      const x=random()*256,y=random()*256;
      for (let j=0;j<4;j++) ctx.fillRect(x+random()*7,y+random()*4,1.2,1.5);
    }
  }
  const mat=solid('#ffffff');
  mat.map=new THREE.CanvasTexture(canvas);
  mat.map.colorSpace=THREE.SRGBColorSpace;
  mat.map.wrapS=mat.map.wrapT=THREE.RepeatWrapping;
  mat.map.repeat.setScalar(repeat);
  mat.map.anisotropy=4;
  mat.userData.groundTiling=true;
  return mat;
}

function buildEdge(w,center,ground,stone,cap,rail) {
  const ring = (a,b,d0,d1) => [[a,d0],[b,d0],[b,d1],[a,d1]].map(([u,d])=>{
    const [x,,z]=w.point(u,0,d);
    return [x,z];
  });
  // The outer pavement rises gently to the rim, leaving the central loop level.
  const apronDepth=2.5;
  const heightAt=(x,z)=>{
    const d=-(x-w.origin[0])*w.tz+(z-w.origin[1])*w.tx;
    return low+(top-low)*Math.max(0,Math.min(1,(d+apronDepth)/apronDepth));
  };
  ground.floor(stone,ring(0,w.length,-apronDepth,0),heightAt);
  for (const [start,end] of [[0,center-halfWidth],[center+halfWidth,w.length]]) {
    const blocks=Math.ceil((end-start)/1.65);
    for (let i=0;i<blocks;i++) {
      const a=start+(end-start)*i/blocks,b=start+(end-start)*(i+1)/blocks;
      w.box(stone,a+.008,b-.008,-.025,top+.08,-.16,.23);
      w.box(cap,a+.011,b-.011,top+.08,top+.13,-.19,.26);
    }
  }
  const a=center-halfWidth,b=center+halfWidth;
  for (let step=0;step<3;step++) {
    const front=step*tread, h=top-step*rise;
    ground.floor(stone,ring(a,b,front,front+tread),h);
    w.panel(stone,a,b,h-rise,h,front+tread);
    w.panel(cap,a,b,h-.025,h,front+tread+.002);
  }
  if (rail) {
    for (const u of [a+.10,b-.10]) {
      for (const [d,h] of [[-.14,top],[1.24,low+rise]]) {
        w.box(rail,u-.023,u+.023,h,h+.83,d-.023,d+.023);
      }
      const upright = wallHeight => [w.point(u-.027,top+wallHeight,-.29),
        w.point(u+.027,top+wallHeight,-.29),w.point(u+.027,low+rise+wallHeight,1.39),
        w.point(u-.027,low+rise+wallHeight,1.39)];
      const bot=upright(.80),upper=upright(.85);
      w.batch.quad(rail,...bot);
      w.batch.quad(rail,...upper);
      for (let i=0;i<4;i++) w.batch.quad(rail,bot[i],bot[(i+1)%4],upper[(i+1)%4],upper[i]);
    }
  }
  // Close the triangular ends of the graded apron, including the west returns.
  for (const u of [0,w.length]) {
    w.batch.triangle(stone,w.point(u,low,-apronDepth),w.point(u,low,0),w.point(u,top,0));
  }
}

export function buildBocceTerrace(batch,ground,wall,solid,lawn) {
  const stone=stippledSurface(solid,'#929694',['#777e7b','#b0b3ad','#858b87'],2);
  const cap=solid('#adb0a8');
  const turf=stippledSurface(solid,'#72805a',['#697d54','#859660','#9aa379','#5b704e'],.42,true);
  ground.floor(turf,lawn,.045);
  const rail=solid('#959f9e',.40);
  for (const {from,to,center,link} of flights) buildEdge(wall(from,to),center,ground,stone,cap,link && rail);
  const {x,z,radius}=sphere;
  const base=wall([x-.76,z],[x+.76,z]);
  base.box(stone,0,base.length,.045,.14,-.76,.76);
  const profile=Array.from({length:17},(_,i)=>{
    const angle=i*Math.PI/16;
    return [.12+radius*(1-Math.cos(angle)),radius*Math.sin(angle)];
  });
  const paleStone=stippledSurface(solid,'#b6b9ae',['#8c9388','#c9ccc0','#a1a697'],1.6);
  paleStone.emissive.set('#848a80');
  paleStone.emissiveIntensity=.36;
  turned(batch,paleStone,x,z,profile,48);
}
