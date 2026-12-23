import * as THREE from 'three';
import {beam,turned} from './WaterfrontFixtures.js';

// The curb lantern beside the Pier 29 call box has a fluted skirt, a
// narrow socket and an pointed finial. Section sizes are photo estimates.
// Each row reuses one mesh per finish, including the shadow at the foot.
function flutedSkirt(batch,paint){
  // Three facets per flute: two shoulders around a recessed channel.
  const ring=(y,r,cut)=>Array.from({length:36},(_,i)=>{
    const a=i*Math.PI/18,radius=r-(i%3===0?cut:0);
    return [radius*Math.cos(a),y,radius*Math.sin(a)];
  });
  let prev=ring(.39,.196,0);
  for(const next of [ring(.45,.181,.014),ring(1.13,.117,.009),ring(1.18,.112,0)]){
    for(let i=0;i<prev.length;i++){
      const j=(i+1)%prev.length;
      batch.quad(paint,prev[i],prev[j],next[j],next[i]);
    }
    prev=next;
  }
}

// Local UVs keep the soft occlusion centred on each instance. The platform
// foot nearly reaches the edge of the island, so its falloff is shorter.
function footShade(batch,radius,extent){
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=128;
  const ctx=canvas.getContext('2d');
  const shade=ctx.createRadialGradient(64,64,64*radius/extent,64,64,64);
  for(const [t,alpha] of [[0,.75],[.12,.44],[.32,.16],[.67,.036],[1,0]])
    shade.addColorStop(t,'rgba(29,24,23,'+alpha+')');
  ctx.fillStyle=shade;
  ctx.fillRect(0,0,128,128);
  const map=new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace;
  map.repeat.setScalar(.5/extent);
  map.offset.set(.5,.5);
  const material=new THREE.MeshBasicMaterial({map,transparent:true,depthWrite:false,
    polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
  material.userData.groundTiling=true;
  const e=extent;
  batch.quad(material,[-e,.003,-e],[-e,.003,e],[e,.003,e],[e,.003,-e]);
}

export function promenadeLanterns(batch,parent,sites,enamel,glass){
  const poses=sites.map(([x,z,height=1,width=height])=>new THREE.Matrix4()
    .makeScale(width,height,width).setPosition(x,.055,z));
  const paint=enamel.clone(),lens=glass.clone();
  paint.roughness=.48;
  lens.roughness=.32;
  lens.emissive.set('#aaa997');
  lens.emissiveIntensity=.5;
  batch.instanceFixture(parent,'Embarcadero curb lanterns',poses,parts=>{
    const lathe=(profile,n=16)=>turned(parts,paint,0,0,profile,n);
    footShade(parts,.267,.54);
    lathe([[0,.268],[.048,.268],[.066,.258],[.09,.253],[.255,.25],[.28,.244],
      [.298,.258],[.326,.258],[.345,.227],[.375,.204],[.39,.196]],36);
    flutedSkirt(parts,paint);
    lathe([[1.175,.108],[1.18,.112],[1.203,.14],[1.25,.14],[1.27,.11],[1.3,.114],
      [1.337,.091],[5.88,.070],[5.91,.092],[5.97,.092],[6.04,.144],
      [6.085,.16],[6.114,.16],[6.13,.141],[6.13,0]]);
    // Octagonal diffusing glass with a narrow bead and mullion at each joint.
    turned(parts,lens,0,0,[[6.11,.133],[6.17,.171],[6.45,.208],[6.52,.183]],8);
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4;
      const pt=(r,y)=>[r*Math.cos(a),y,r*Math.sin(a)];
      beam(parts,paint,pt(.146,6.105),pt(.179,6.17),.021);
      beam(parts,paint,pt(.179,6.17),pt(.218,6.49),.021);
    }
    lathe([[6.10,.14],[6.16,.182],[6.18,.182],[6.18,.16]],8);
    lathe([[6.464,.194],[6.464,.227],[6.497,.227],[6.512,.214],
      [6.55,.195],[6.613,.116],[6.634,.047]],8);
    lathe([[6.624,.052],[6.66,.052],[6.698,.024],[6.736,.050],[6.77,.043],[6.84,0]],10);
  });
}

export function platformFeet(batch,parent,sites,paint){
  const poses=sites.map(([x,z])=>new THREE.Matrix4().makeTranslation(x,.13,z));
  batch.instanceFixture(parent,'Greenwich lamp feet',poses,parts=>{
    footShade(parts,.31,.365);
    turned(parts,paint,0,0,[[0,.323],[.048,.323],[.072,.295],[.10,.287],[.335,.236],
      [.38,.222],[.40,.25],[.439,.25],[.46,.204],[.535,.204],[.59,.17]],12);
  });
}
