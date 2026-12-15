import * as THREE from 'three';
import { beam, turned } from './WaterfrontFixtures.js';

// From SF Rec Park's photograph looking across the cleared basin. The tree
// positions and heights are estimates against the fence and waterfront palms.
const pine=[-539,-167.8], tallTree=[-546.4,-147.1];

export function buildBasinTrees(parent,batch,solid) {
  const [x,z]=pine;
  const bark=solid('#625a4d');
  turned(batch,bark,x,z,[[.005,.31],[1.2,.26],[7,.20],[13,.11],[17.6,.02]],10);
  let seed=197106;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  // Paint a needle-covered twig, then layer these cards over the bowed limbs.
  const tile=document.createElement('canvas');tile.width=256;tile.height=128;
  const ctx=tile.getContext('2d');
  for(let j=0;j<95;j++){
    const t=j/95,baseX=4+t*245,h=62+16*Math.sin(t*3);
    const side=j%2?-1:1;
    const len=(16+31*Math.sin(t*Math.PI))*(.65+.4*random());
    const dx=len*(.32+.45*random()),dy=side*len;
    ctx.lineWidth=1.8;ctx.strokeStyle='#414b32';
    ctx.beginPath();ctx.moveTo(baseX,h);ctx.lineTo(baseX+dx,h+dy);ctx.stroke();
    for(let k=0;k<18;k++){
      const f=k/18,s=k%2?1:-1;
      ctx.strokeStyle=['#42553b','#566744','#667a50','#354b39'][Math.floor(4*random())];
      ctx.lineWidth=2.4;ctx.beginPath();ctx.moveTo(baseX+dx*f,h+dy*f);
      ctx.lineTo(baseX+dx*f+4+s*(5+4*random()),h+dy*f+side*(3+5*random()));ctx.stroke();
    }
  }
  const map=new THREE.CanvasTexture(tile);map.colorSpace=THREE.SRGBColorSpace;
  map.anisotropy=4;
  const foliage=new THREE.MeshBasicMaterial({map,alphaTest:.22,side:THREE.DoubleSide});
  const pos=[],uv=[],indices=[];
  function spray(root,theta,len,width,lift){
    const k=pos.length/3,dx=Math.cos(theta),dz=Math.sin(theta);
    for(const [u,v] of [[0,-1],[1,-1],[1,1],[0,1]]){
      pos.push(root[0]+dx*u*len-dz*v*width,root[1]+u*lift+v*.31*width,
        root[2]+dz*u*len+dx*v*width);uv.push(u,(v+1)/2);
    }
    indices.push(k,k+1,k+2,k,k+2,k+3);
  }
  for(let tier=0;tier<14;tier++){
    const t=tier/14,h=3.8+13.4*t,r=(1-t)**.52*(3.8+1.2*Math.sin(tier*.94));
    const count=Math.round(10-5*t);
    for(let j=0;j<count;j++){
      const theta=2*Math.PI*(j+random()*.35)/count+tier*2.4;
      const len=r*(.79+.30*random()),dx=Math.cos(theta),dz=Math.sin(theta);
      const end=[x+dx*len,h-.28+random()*.52,z+dz*len];
      beam(batch,bark,[x,h+.45,z],end,.055+.07*(1-t));
      for(let k=0;k<14;k++){
        const u=.12+.84*k/14,side=k%2?1:-1;
        const root=[x+dx*len*u,h+.35-.49*Math.sin(u*2.5),z+dz*len*u];
        const reach=.53+1.05*(1-t)*(1.3-u);
        for(const pitch of [0,.40])
          spray(root,theta+side*(.4+.5*random()),reach*1.55,reach*(.37+.12*random()),reach*(pitch+.31*random()));
      }
    }
  }
  const needles=new THREE.BufferGeometry();
  needles.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  needles.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));needles.setIndex(indices);
  const tree=new THREE.Mesh(needles,foliage);tree.name='Plaza conifer';parent.add(tree);

  // Use the established two-view broadleaf atlas for the taller tree at the left edge.
  const atlas=new THREE.TextureLoader().load(new URL('./textures/telegraph-canopy.webp',import.meta.url).href);
  atlas.colorSpace=THREE.SRGBColorSpace;
  const cards=new THREE.BufferGeometry(),vertices=[],tex=[];
  // Shorter crowns screen the waterfront behind the conifer in the city photo.
  // Fit these trees into the mapped planting beds, clear of the walking surface.
  const grove=[
    [...tallTree,5.2,21,.27],[-532.4,-169.0,4.3,8.8,.75],
    [-524.7,-169.0,4.8,10.1,-.23],[-514.7,-165.8,3.1,6.9,.64],
    [-499.2,-157.6,4.4,8.2,-.48],[-490.1,-152.4,4.1,8.9,.91]
  ];
  for(const [cx,cz,radius,height,angle] of grove){
    for(const [i,theta] of [angle,Math.PI/2+angle].entries()){
      for(const [s,t] of [[-1,0],[1,0],[1,1],[-1,0],[1,1],[-1,1]]){
        vertices.push(cx+s*radius*Math.cos(theta),height*t,cz+s*radius*Math.sin(theta));
        tex.push(i*.5+(s+1)*.25,t);
      }
    }
  }
  cards.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  cards.setAttribute('uv',new THREE.Float32BufferAttribute(tex,2));
  parent.add(new THREE.Mesh(cards,new THREE.MeshBasicMaterial({map:atlas,alphaTest:.28,side:THREE.DoubleSide})));
}
