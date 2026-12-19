// BCV's Acme storefront photographs show the carved pale marble counter,
// paired timber shelving, folding metal grilles and a white pendant in the arch.
import * as THREE from 'three';
import {beam,turned} from './WaterfrontFixtures.js';

function bakerySign(parent,face) {
  const canvas=document.createElement('canvas');canvas.width=320;canvas.height=432;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#eee6d3';ctx.fillRect(0,0,320,432);
  ctx.strokeStyle='#65513c';ctx.lineWidth=4;ctx.strokeRect(9,9,302,414);
  ctx.fillStyle='#302b24';ctx.textAlign='center';ctx.font='bold 53px Georgia';ctx.fillText('A C M E',160,87);
  ctx.fillStyle='#546346';ctx.beginPath();ctx.ellipse(160,218,94,97,0,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#c98b4c';ctx.beginPath();ctx.ellipse(158,220,79,90,-.24,0,Math.PI*2);ctx.fill();
  ctx.strokeStyle='#f2da96';ctx.lineWidth=8;ctx.lineCap='round';
  for(const y of [177,207,237]){ctx.beginPath();ctx.moveTo(122,y+19);ctx.quadraticCurveTo(151,y-2,179,y-11);ctx.stroke();}
  ctx.fillStyle='#362a20';ctx.font='bold 45px Georgia';ctx.fillText('B R E A D',160,371);
  const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;
  const ink=new THREE.MeshStandardMaterial({map,roughness:.74,emissiveMap:map,emissive:'#aaa295',emissiveIntensity:.44});
  const panel=new THREE.PlaneGeometry(.67,.91);
  for(const sign of [-1,1]){
    const mesh=new THREE.Mesh(panel,ink);
    mesh.position.fromArray(face.point(.65,3.19,sign*.038));
    mesh.rotation.y=-Math.atan2(face.tz,face.tx)+(sign<0?Math.PI:0);
    parent.add(mesh);
  }
}

export function hangBakerySign(batch,parent,face,iron) {
  face.box(iron,-.025,.028,3.43,4.04,-.054,.054);
  face.box(iron,0,1.08,3.81,3.845,-.025,.025);
  const brace=t=>face.point(.05+t*.90,3.82+.19*Math.sin(Math.PI*t),0);
  for(let i=1;i<=12;i++)beam(batch,iron,brace((i-1)/12),brace(i/12),.023);
  for(const x of [.38,.92])face.box(iron,x-.012,x+.012,3.63,3.82,-.012,.012);
  face.box(iron,.30,1,2.72,3.66,-.034,.034);
  bakerySign(parent,face);
}

function loaves(parent,face,sites){
  // Reuse one scored boule mesh; scaling creates the oval and longer batards.
  const crust=new THREE.SphereGeometry(1,32,20),verts=crust.attributes.position,colors=[];
  const dark=new THREE.Color('#91451b'),gold=new THREE.Color('#d49a58'),flour=new THREE.Color('#e2c697');
  for(let i=0;i<verts.count;i++){
    const x=verts.getX(i),y=verts.getY(i),z=verts.getZ(i);
    const grain=.5+.5*Math.sin(87*x+15*y)*Math.cos(45*z-39*y);
    const slash=Math.min(...[-.48,0,.48].map(k=>Math.abs(x-.28*z-k)));
    const score=Math.max(0,1-slash/.10)*Math.max(0,y);
    verts.setXYZ(i,x,Math.max(-.40,y-.13*score),z);
    const c=dark.clone().lerp(gold,.25+.50*grain).lerp(flour,score*.92);colors.push(c.r,c.g,c.b);
  }
  crust.computeVertexNormals();crust.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  const bread=new THREE.InstancedMesh(crust,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.92}),sites.length);
  const pose=new THREE.Object3D();
  sites.forEach(([u,d,h,len,r],i)=>{
    pose.scale.set(len,r,r);pose.rotation.y=-Math.atan2(face.tz,face.tx)+(i%5-2)*.12;
    pose.position.fromArray(face.point(u,h+.4*r,d));pose.updateMatrix();
    bread.setMatrixAt(i,pose.matrix);
  });
  bread.name='Acme shelf and counter loaves';bread.computeBoundingSphere();parent.add(bread);
}

export function buildBakery(batch,parent,face,left,right,solid,iron,light) {
  const width=right-left,mid=(left+right)/2,oak=solid('#b38352'),back=solid('#72523d');
  oak.emissive.set('#795632');oak.emissiveIntensity=.42;
  const plaster=solid('#d2bea2');plaster.emissive.set('#bb9966');plaster.emissiveIntensity=.42;
  face.box(plaster,left,right,.055,4.32,-3.22,-3.14);
  face.box(plaster,mid-.54,mid+.54,1.10,2.43,-3.12,-3.07);
  for(const y of [1.12,1.63,2.16])face.box(iron,mid-.48,mid+.48,y,y+.045,-3.04,-2.61);
  face.box(oak,left,left+.10,.055,4.26,-3.2,-.12);
  face.box(oak,right-.10,right,.055,4.26,-3.2,-.12);
  face.box(oak,left,right,.054,.065,-3.22,-.06);
  face.box(plaster,left,right,4.23,4.30,-3.22,-.24);
  const sites=[];
  for(const side of [-1,1]){
    const a=side<0?left+.18:mid+.64,b=side<0?mid-.64:right-.18;
    face.box(oak,a,b,.065,.70,-2.06,-1.40);
    face.box(back,a,b,.71,2.91,-2.03,-1.99);
    for(const x of [a,(a+b)/2,b-.064])face.box(oak,x,x+.064,.70,2.92,-2.05,-1.4);
    for(const y of [.70,1.20,1.72,2.25,2.86]){
      face.box(oak,a,b,y,y+.05,-2.03,-1.4);
      if(y<2.8)for(let k=0;k<6;k++){
        const x=a+(b-a)*(k+.5)/6;
        sites.push([x,-1.62,y+.05,.15+.033*(k%3),.11+.018*(k%2)]);
      }
    }
    // Open lattice leaves fold against the jambs, inside the public aisle line.
    const x=side<0?left+.11:right-.11;
    face.box(iron,x-.024,x+.024,.09,.27,-1.22,-.015);
    for(let j=0;j<=8;j++){
      const d=-1.22+j*.15;face.box(iron,x-.02,x+.02,.27,2.68,d-.012,d+.012);
    }
    for(let j=0;j<=14;j++){
      const y=.27+j*.17;face.box(iron,x-.019,x+.019,y,y+.023,-1.22,-.015);
    }
  }
  const stone=solid('#e3dcd0',.35);
  stone.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 marblePoint;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n marblePoint=position;');
    shader.fragmentShader='varying vec3 marblePoint;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      float u=dot(marblePoint,vec3(1.73,2.17,-.41));
      float vein=abs(sin(u+.31*sin(3.7*u+marblePoint.y)+.08*sin(11.*u)));
      diffuseColor.rgb*=1.-.19*(1.-smoothstep(.014,.12,vein));`);
  };
  const ticket=solid('#e5d9b9'),ticketInk=solid('#665849');
  const a=left+width*.15,b=right-width*.15;
  face.box(stone,a+.09,b-.09,.06,.92,-.92,-.24);
  face.box(stone,a,b,.93,1.03,-1.01,-.16);
  face.box(stone,a+.045,b-.045,.88,.94,-.98,-.20);
  face.box(stone,a+.045,b-.045,.06,.15,-.95,-.20);
  const cover=solid('#e5e8e0',.23);cover.transparent=true;cover.opacity=.16;cover.depthWrite=false;
  face.panel(cover,a+.16,b-.16,1.035,1.40,-.24);
  face.box(iron,a+.15,b-.15,1.39,1.406,-.27,-.24);
  for(let k=0;k<9;k++){
    const u=a+.40+(b-a-.8)*k/8;
    sites.push([u,-.58,1.03,.16+.026*(k%3),.115]);
    if(k%2===0){
      face.panel(ticket,u-.085,u+.085,1.04,1.15,-.36);
      face.panel(ticketInk,u-.064,u+.064,1.12,1.128,-.357);
      face.panel(ticketInk,u-.040,u+.040,1.085,1.090,-.357);
    }
  }
  loaves(parent,face,sites);
  const [x,,z]=face.point(mid,0,-1.03);
  turned(batch,iron,x,z,[[3.51,.012],[4.24,.012]],8);
  turned(batch,light,x,z,[[3.23,.27],[3.52,.18],[3.53,.11]],22);
  turned(batch,light,x,z,[[3.23,0],[3.23,.27]],22);
}
