// © OpenStreetMap contributors, covered way 1232081358, stair 1232081353,
// upper way 555717469 and fence 555946321. The timber seating, balcony
// construction and vertical dimensions are estimated from Jill Loeffler's
// photograph looking across K-Dock from the upper viewing area.
import * as THREE from 'three';
import {facadeLettering} from './FacadeLettering.js';
import {beam, pierGallerySpan, turned} from './WaterfrontFixtures.js';

const floor=.088, upper=3.53;
const head=94.04, foot=99.83, outer=-15.40, inner=-13.53;
const landingEnd=92.08, galleryEnd=108.38, galleryFront=-13.40, galleryBack=-11.70;
const posts=[113.26,118.75,124.24,129.73,135.22];
const seats=[[106.2,112.3],[115.4,122.5],[126.4,133.7]];

export function addViewingDeckObstacles(block){
  for(const u of posts)block('K-Dock gallery support',u-.13,-20.52,u+.13,-20.26);
  for(const [a,b] of seats)block('K-Dock tiered seats',a,-21.36,b,-19.90);
  const guard=(name,u0,d0,u1,d1)=>block(name,u0,d0,u1,d1,.045);
  for(const u of [111.63,112.52])block('Viewing-deck bin',u-.31,-19.44,u+.31,-18.82);
  for(const d of [outer,inner])guard('K-Dock stair stringer',head,d-.065,foot,d+.065);
  guard('Overlook front rail',landingEnd,outer-.075,head,outer+.075);
  guard('Overlook end rail',landingEnd-.065,outer,landingEnd+.065,galleryBack);
  guard('Overlook back rail',landingEnd,galleryBack-.065,galleryEnd,galleryBack+.065);
  guard('Overlook gallery rail',head,galleryFront-.065,galleryEnd,galleryFront+.065);
  guard('Overlook gallery end',galleryEnd-.065,galleryFront,galleryEnd+.065,galleryBack);
}

// Mipmapped diamond wire keeps the view through the railing open at a distance.
export function viewingRailMesh(frame){
  const tile=document.createElement('canvas');
  tile.width=tile.height=64;
  const ctx=tile.getContext('2d');
  ctx.strokeStyle='#585d58';ctx.lineWidth=2.8;
  ctx.beginPath();ctx.moveTo(-1,-1);ctx.lineTo(65,65);ctx.moveTo(65,-1);ctx.lineTo(-1,65);ctx.stroke();
  const wire=new THREE.CanvasTexture(tile);
  wire.colorSpace=THREE.SRGBColorSpace;
  wire.wrapS=wire.wrapT=THREE.RepeatWrapping;wire.repeat.set(9,9);wire.anisotropy=4;
  const material=new THREE.MeshStandardMaterial({map:wire,transparent:true,depthWrite:false,side:THREE.DoubleSide,roughness:.9});
  material.userData.wallTiling=true;
  material.userData.wallBasis=[frame.tx,frame.tz];
  return material;
}

export function buildViewingDeck({batch,parent,front,point,wall,ground,boards,timber,darkWood,iron,silver,solid,paving}){
  const p=(u,y,d)=>front.point(u,y,d);
  const deck=(corners,h)=>ground.floor(boards,corners.map(([u,d])=>point(u,d)),h);
  const rectangle=(start,end,near,far)=>[[start,near],[end,near],[end,far],[start,far]];
  // The strip by the fence is planked. The passage beneath the balcony is paved.
  deck([[96.91,-20.39],[99.52,-25.12],[143.40,-24.65],[141.4,-20.08],[100.5,-20.52]],floor+.005);
  const balcony=wall(point(113.08,-17.35),point(135.38,-17.22));
  pierGallerySpan(balcony,3.08,[-1],timber,darkWood);
  // Carry the paving up to the recessed storefront and shade the area
  // sheltered by the cantilever. Vertex alpha softens its three open edges.
  batch.floor(paving,rectangle(112.98,135.52,-15.2,-13.88).map(([u,d])=>point(u,d)),floor+.002);
  const shadePositions=[],shadeColors=[],shadeIndices=[];
  for(const [u,fade] of [[112.4,0],[114.1,1],[134.3,1],[136.1,0]]){
    for(const [d,alpha] of [[-21.75,0],[-20.32,.15],[-17.5,.27],[-14.15,.40]]){
      shadePositions.push(...p(u,floor+.012,d));shadeColors.push(1,1,1,alpha*fade);
    }
  }
  for(let i=0;i<3;i++)for(let j=0;j<3;j++){
    const k=i*4+j;shadeIndices.push(k,k+1,k+4,k+4,k+1,k+5);
  }
  const shade=new THREE.BufferGeometry();
  shade.setAttribute('position',new THREE.Float32BufferAttribute(shadePositions,3));
  shade.setAttribute('color',new THREE.Float32BufferAttribute(shadeColors,4));
  shade.setIndex(shadeIndices);
  parent.add(new THREE.Mesh(shade,new THREE.MeshBasicMaterial({color:'#292829',vertexColors:true,transparent:true,depthWrite:false,side:THREE.DoubleSide})));
  for(const u of posts){
    front.box(darkWood,u-.13,u+.13,floor,upper-.26,-20.52,-20.26);
    for(const sign of [-1,1]){
      beam(batch,timber,p(u,2.53,-20.39),p(u+sign*.81,upper-.24,-20.39),.11);
    }
    front.box(silver,u-.14,u+.14,2.87,2.94,-20.54,-20.25);
  }
  const lamp=solid('#eee3c6');lamp.emissive.set('#c2bba5');
  for(const u of [116.0,122.0,128.0,133.0]){
    front.box(iron,u-.32,u+.32,3.16,3.23,-17.74,-17.53);
    front.box(lamp,u-.29,u+.29,3.15,3.16,-17.71,-17.56);
  }
  const signFace=wall(point(113.26,-20.40),point(113.26,-21.40));
  const enamel=solid('#dddacf'),recycle=solid('#336d9b');
  signFace.box(enamel,-.15,.22,1.09,1.68,-.183,-.137);
  // The readable side faces the stair approach.
  const face=wall(point(113.26,-20.47),point(113.26,-19.47));
  for(const [text,y,w,h] of [['SPEED',1.56,.29,.076],['LIMIT',1.46,.29,.076],['5',1.26,.23,.22]]){
    facadeLettering(parent,face,text,.035,y,.187,w,h,'#282924','Arial, sans-serif');
  }
  for(const [u,body] of [[111.63,iron],[112.52,recycle]]){
    const [x,z]=point(u,-19.13);
    turned(batch,body,x,z,[[floor,.28],[.15,.31],[.90,.32],[.94,.36],[1.01,.36],[1.04,.17]],24);
    turned(batch,darkWood,x,z,[[.99,0],[.99,.175]],24);
    for(let j=0;j<18;j++){
      const theta=j*2*Math.PI/18,dx=.317*Math.cos(theta),dz=.317*Math.sin(theta);
      beam(batch,body,[x+dx,.18,z+dz],[x+dx,.86,z+dz],.018);
    }
    for(const y of [.19,.84])turned(batch,iron,x,z,[[y,.32],[y+.026,.32]],24);
  }
  // Two continuous rows in each bench section, with aisles between sections.
  for(const [a,b] of seats){
    for(let tier=0;tier<2;tier++){
      const d=-21.36+tier*.72,h=floor+(tier+1)*.37;
      for(const edge of [d+.085,d+.63]){
        front.box(darkWood,a+.06,b-.06,h-.18,h-.064,edge-.046,edge+.046);
        const bays=Math.ceil((b-a)/1.6);
        for(let j=0;j<=bays;j++){
          const u=a+.13+(b-a-.26)*j/bays;
          front.box(darkWood,u-.05,u+.05,floor,h-.14,edge-.045,edge+.045);
        }
      }
      front.box(timber,a+.10,b-.10,floor+.12,floor+.20,d+.59,d+.68);
      for(let plank=0;plank<4;plank++){
        front.box(darkWood,a,b,h-.07,h-.005,d+plank*.18,d+plank*.18+.173);
        batch.floor(boards,rectangle(a,b,d+plank*.18,d+plank*.18+.173).map(([u,v])=>point(u,v)),h);
      }
    }
  }
  const steps=20;
  for(let i=0;i<steps;i++){
    const a=foot-(foot-head)*i/steps,b=foot-(foot-head)*(i+1)/steps;
    const y=floor+(upper-floor)*(i+1)/steps;
    deck(rectangle(a,b,outer,inner),y);
    front.box(darkWood,b,a,y-(upper-floor)/steps-.01,y-.006,outer,inner);
  }
  function rail(a,b,topA,topB,slats){
    const length=Math.hypot(b[0]-a[0],b[1]-a[1]);
    const at=(t,dy)=>p(a[0]+(b[0]-a[0])*t,topA+(topB-topA)*t+dy,a[1]+(b[1]-a[1])*t);
    beam(batch,timber,at(0,1.04),at(1,1.04),.10);
    beam(batch,slats?timber:iron,at(0,slats ? .15 : .58),at(1,slats ? .15 : .58),slats ? .075 : .041);
    const n=Math.ceil(length/(slats ? .155 : 1.3));
    for(let j=0;j<=n;j++)beam(batch,darkWood,at(j/n,.012),at(j/n,1.04),slats && j%8!==0 ? .045 : .086);
  }
  // Balusters return across the exposed ends of Building K's upper balcony.
  for(const [u,d] of [[113.08,-17.35],[135.38,-17.22]]){
    rail([u,d-3.08],[u,d+3.08],upper,upper,true);
  }
  for(const d of [outer,inner]){
    batch.quad(darkWood,p(foot,floor,d),p(head,floor,d),p(head,upper+.04,d),p(foot,floor+.04,d));
    rail([foot,d],[head,d],floor,upper,false);
  }
  const top=[[landingEnd,outer],[head,outer],[head,galleryFront],[galleryEnd,galleryFront],[galleryEnd,galleryBack],[landingEnd,galleryBack]];
  deck(top,upper);
  for(let i=0;i<top.length;i++){
    const a=top[i],b=top[(i+1)%top.length],f=wall(point(...a),point(...b));
    f.box(darkWood,0,f.length,upper-.28,upper-.008,-.09,.09);
    if(i!==1)rail(a,b,upper,upper,true);
  }
  for(const u of [92.31,96.1,101.9,108.16]){
    front.box(darkWood,u-.13,u+.13,floor,upper-.17,galleryFront+.1,galleryFront+.36);
  }
}
