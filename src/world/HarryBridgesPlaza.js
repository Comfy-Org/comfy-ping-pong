// © OpenStreetMap contributors (ODbL). Harry Bridges Plaza relation 2642389,
// granite bases 196670579/580 and platforms 196670575/577. Dimensions above
// grade estimated from Olaf Meister's April 2023 photograph and the 2009 aerial
// by BrokenSphere. ROMA's two millennium lights are approximately 65 feet high.
import * as THREE from 'three';
import { turned } from './WaterfrontFixtures.js';
import { allowFootprint } from './WalkableFootprint.js';

const island = [[-524.3,-209.8],[-420.3,-192.1],[-403.3,-189.0],[-403.7,-186.5],[-380.2,-182.3],[-367.2,-179.8],[-366.6,-182.9],[-354.6,-181.6],[-328.8,-180.4],[-321.6,-179.6],[-318.1,-178.1],[-313.5,-176.7],[-317.1,-175.3],[-322.3,-174.3],[-346.4,-169.4],[-379.2,-164.6],[-396.5,-164.4],[-413.3,-165.8],[-419.6,-166.2],[-439.2,-170.0],[-467.6,-178.7],[-482.8,-185.3],[-526.1,-205.1],[-528.7,-207.6],[-530.4,-211.1]];
const towers = [[[-397.2,-173.4],[-396.2,-179.1],[-391.7,-182.2],[-386.1,-181.1],[-382.9,-176.6],[-383.9,-171.2],[-388.3,-168.0],[-394.2,-169.0]],[[-440.4,-181.0],[-439.4,-186.4],[-442.9,-191.2],[-448.5,-192.1],[-453.0,-188.8],[-453.7,-183.2],[-450.6,-178.8],[-445.0,-177.8]]];
const platforms = [[[-403.7,-186.5],[-403.3,-189.0],[-379.8,-184.8],[-380.1,-183.1],[-380.2,-182.3]],[[-436.5,-204.2],[-436.1,-206.4],[-458.9,-210.4],[-459.1,-209.0],[-459.4,-207.5]]];

// The palm allée runs along the inland curb. The two lines and spacing
// are estimated from the aerial, and follow the bend of the mapped curb.
export const plazaPalms = [];
const inlandCurb = [[-342,-153.1],[-378,-150],[-398,-150.7],[-413,-151.7],[-432,-154.7],[-452,-159.1],[-472,-165.6],[-504,-178.1],[-529,-187.3]];
for (const offset of [0,7.4]) {
  let next = offset ? 4.6 : 0;
  for (let i=1;i<inlandCurb.length;i++) {
    const [x,z]=inlandCurb[i-1], dx=inlandCurb[i][0]-x, dz=inlandCurb[i][1]-z;
    const length=Math.hypot(dx,dz);
    while (next<length) {
      const u=x+dx*next/length, v=z+dz*next/length+offset;
      if (Math.abs(u+414)>5.2) plazaPalms.push([u,v]);
      next+=9.2;
    }
    next-=length;
  }
}

function center(ring) {
  return ring.reduce(([x,z],[u,v]) => [x+u/ring.length,z+v/ring.length],[0,0]);
}

export function onHarryBridgesPlaza(x,z) {
  if (x < -531 || x > -313 || z < -212 || z > -164) return false;
  let inside=false;
  for (let i=0,j=island.length-1;i<island.length;j=i++) {
    const [u,v]=island[i],[a,b]=island[j];
    if ((v>z)!==(b>z) && x<(a-u)*(z-v)/(b-v)+u) inside=!inside;
  }
  return inside;
}

export function allowHarryBridgesPlaza(extend,colliders) {
  allowFootprint(island,extend);
  for(const ring of towers) {
    const [x,z]=center(ring);
    colliders.push({minX:x-1.70,maxX:x+1.70,minZ:z-1.70,maxZ:z+1.70,name:'millennium light'});
  }
}

function plazaPavement(solid) {
  const tile=document.createElement('canvas'); tile.width=tile.height=256;
  const ctx=tile.getContext('2d'),pixels=ctx.createImageData(256,256);
  let seed=2642389;
  for (let y=0;y<256;y++) for(let x=0;x<256;x++) {
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const seam=x%32===0 || y%32===0;
    const dark=(x<120)!==(y<16 && x%48<20);
    const stone=(dark?125:184)+(seed/4294967296-.5)*20-(seam?11:0);
    const k=(y*256+x)*4;
    pixels.data.set([stone+3,stone+1,stone-2,255],k);
  }
  ctx.putImageData(pixels,0,0);
  const m=solid('#ffffff');
  m.map=new THREE.CanvasTexture(tile);
  m.map.wrapS=m.map.wrapT=THREE.RepeatWrapping;
  m.map.repeat.set(1/9,1/5.5);m.map.rotation=-.174;
  m.map.colorSpace=THREE.SRGBColorSpace;m.map.anisotropy=4;
  m.userData.groundTiling=true;
  return m;
}

function scaled(ring,x,z,r) {
  return ring.map(([a,b])=>[x+r*(a-x),z+r*(b-z)]);
}

function tier(batch,material,lower,upper,y0,y1) {
  for(let i=0;i<lower.length;i++) {
    const j=(i+1)%lower.length;
    const point=([x,z],y)=>[x,y,z];
    batch.quad(material,point(lower[i],y0),point(lower[j],y0),point(upper[j],y1),point(upper[i],y1));
  }
  batch.floor(material,upper,y1);
}

function lightTower(batch,ground,wall,ring,m) {
  const [x,z]=center(ring);
  // Four shallow octagonal courses retain the surveyed outline at the bottom.
  for(let i=0;i<4;i++) {
    const face=scaled(ring,x,z,1-i*.047),y=.05+i*.155;
    for(let j=0;j<face.length;j++) {
      const w=wall(face[j],face[(j+1)%face.length]);w.panel(m.step,0,w.length,y,y+.155);
    }
    ground.floor(m.step,face,y+.155);
  }
  const shaft=scaled(ring,x,z,.18);
  if (THREE.ShapeUtils.area(shaft.map(([u,v])=>new THREE.Vector2(u,v)))>0) shaft.reverse();
  tier(batch,m.base,scaled(ring,x,z,.266),scaled(ring,x,z,.266),.67,1.22);
  tier(batch,m.stone,scaled(ring,x,z,.212),scaled(ring,x,z,.205),1.22,1.67);
  tier(batch,m.stone,shaft,shaft,1.67,6.87);
  // Fluting and horizontal joints on the eight tall granite faces.
  for(let i=0;i<shaft.length;i++) {
    const w=wall(shaft[i],shaft[(i+1)%shaft.length]);
    for(let j=1;j<10;j++) w.panel(m.joint,w.length*j/10-.009,w.length*j/10+.009,1.70,6.84,.012);
    for(let j=1;j<6;j++) w.panel(m.joint,0,w.length,1.67+j*.87,1.69+j*.87,.014);
  }
  turned(batch,m.metal,x,z,[[6.80,1.21],[7.02,1.18],[7.12,.88],[7.30,.77],[7.38,.65],
    [11.0,.61],[11.10,.78],[11.26,.79],[11.35,.65],[11.9,.63],[12.05,.73]],20);
  for(let i=0;i<10;i++){
    const a=i*Math.PI/5;
    turned(batch,m.flute,x+.608*Math.cos(a),z+.608*Math.sin(a),[[7.36,.092],[11.05,.085]],7);
  }
  // Four open, flared supports surround the lamp beneath its square hood.
  const square=(r,y)=>Array.from({length:4},(_,i)=>{
    const angle=.174+Math.PI/4+i*Math.PI/2;
    return [x+r*Math.cos(angle),y,z+r*Math.sin(angle)];
  });
  const lower=square(.52,12),upper=square(1.62,14.95);
  for(let i=0;i<4;i++) {
    const leg=(p,w)=>[[p[0]-w,p[2]-w],[p[0]+w,p[2]-w],[p[0]+w,p[2]+w],[p[0]-w,p[2]+w]];
    tier(batch,m.metal,leg(lower[i],.16),leg(upper[i],.23),12,14.95);
  }
  turned(batch,m.lens,x,z,[[14.25,.13],[14.45,.49],[14.93,.52]],16);
  const hood=r=>square(r,0).map(([u,,v])=>[u,v]);
  tier(batch,m.base,hood(1.74),hood(1.74),14.92,15.19);
  tier(batch,m.metal,hood(1.77),hood(2.70),15.19,16.62);
  tier(batch,m.rim,hood(2.74),hood(2.74),16.62,16.79);
  turned(batch,m.flute,x,z,[[16.79,.085],[17.17,.08],[20.0,.047]],10);
}

export function buildHarryBridgesPlaza(batch,ground,wall,solid) {
  const m={step:solid('#71716d'),base:solid('#676961'),stone:solid('#a2a19a'),
    joint:solid('#706e66'),metal:solid('#b2b0a5',.40),flute:solid('#858982',.46),
    lens:solid('#dadccc'),rim:solid('#9a9d91',.40)};
  m.stone.emissive.set('#7e7c75');m.stone.emissiveIntensity=.42;
  m.flute.emissive.set('#555c57');m.flute.emissiveIntensity=.35;
  m.metal.emissive.set('#605e54');m.metal.emissiveIntensity=.30;
  ground.floor(plazaPavement(solid),island,.05);
  for(const ring of towers) lightTower(batch,ground,wall,ring,m);
  // Barrel-vaulted shelters follow the long edge of each mapped streetcar stop.
  const roof=solid('#919a96',.50);
  for(const ring of platforms) {
    const [x,z]=center(ring);
    ground.floor(m.step,ring,.15);
    const w=wall([x-10*.985,z-10*.174],[x+10*.985,z+10*.174]);
    for(const u of [1,7,13,19]) w.box(m.flute,u-.06,u+.06,.15,2.73,-.08,.08);
    for(let bay=0;bay<10;bay++) for(let j=0;j<14;j++) {
      const lip=k=>{const a=(k/14-.5)*Math.PI;return [Math.sin(a)*1.35,2.34+Math.cos(a)*.70];};
      const [d,h]=lip(j),[e,v]=lip(j+1);
      const u=bay*2;
      batch.quad(bay%2?m.flute:roof,w.point(u,h,d),w.point(u+2,h,d),w.point(u+2,v,e),w.point(u,v,e));
    }
  }
}
