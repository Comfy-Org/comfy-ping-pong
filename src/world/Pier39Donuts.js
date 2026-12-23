// Pier 39 leasing plan, B-01-A. The tile bands, two sliders and marquee
// follow Passport Eater's customer-side photograph. Fixture heights are estimated.
import * as THREE from 'three';
import {facadeLettering} from './FacadeLettering.js';
import {turned} from './WaterfrontFixtures.js';

// Folded metal returns on the uprights catch a different part of the sky on
// each facet. The folded sections use the same metal as the sill and sash.
function sconcePostMetal(nickel){
  const metal=nickel.clone(),canvas=document.createElement('canvas');
  canvas.width=32;canvas.height=256;
  const ctx=canvas.getContext('2d'),wash=ctx.createLinearGradient(0,0,0,256);
  // Sky at the top lip, warm light beside the sconce, shaded steel at the foot.
  for(const [stop,color] of [[0,'#abb3b1'],[.10,'#ece5d0'],[.19,'#ffdfa9'],
    [.33,'#dad1af'],[.55,'#a3a8a5'],[.77,'#989d9b'],[1,'#636c70']])wash.addColorStop(stop,color);
  ctx.fillStyle=wash;ctx.fillRect(0,0,32,256);
  for(let y=0;y<256;y+=2){
    ctx.fillStyle='rgba(55,56,54,'+(.025+.022*Math.sin(y*2.17))+')';
    ctx.fillRect(0,y,32,1);
  }
  const finish=new THREE.CanvasTexture(canvas);
  finish.colorSpace=THREE.SRGBColorSpace;finish.repeat.y=1/2.64;
  metal.map=finish;metal.emissiveMap=finish;metal.emissive.set('#939394');
  metal.envMapIntensity=.80;metal.userData.wallTiling=true;
  return metal;
}

function counterPost(batch,f,material,u){
  const profile=[[-.145,.19],[-.145,.234],[-.124,.263],[-.108,.27],[.108,.27],[.124,.263],[.145,.234],[.145,.19]];
  for(let i=1;i<profile.length;i++){
    const [a,back]=profile[i-1],[b,front]=profile[i];
    batch.quad(material,f.point(u+a,.10,back),f.point(u+b,.10,front),f.point(u+b,2.64,front),f.point(u+a,2.64,back));
  }
}

function projectingSign(batch,parent,f,red,trim,ink){
  // Section through the blade: a tall round outer shoulder and a narrower foot.
  const section=new THREE.Shape();
  section.moveTo(.48,2.57);
  section.lineTo(1.37,2.57);
  section.quadraticCurveTo(1.55,2.57,1.58,2.76);
  section.lineTo(1.73,3.66);
  section.quadraticCurveTo(1.77,3.94,1.51,3.92);
  section.lineTo(.48,3.77);
  section.closePath();
  const outline=section.getPoints(12);
  const centre=4.04,near=centre-.07,far=centre+.07;
  for(let i=1;i<outline.length;i++){
    const a=outline[i-1],b=outline[i];
    batch.quad(red,f.point(near,a.y+.14,a.x),f.point(far,a.y+.14,a.x),f.point(far,b.y+.14,b.x),f.point(near,b.y+.14,b.x));
  }
  const decal=new THREE.PlaneGeometry(.93,1.21);
  for(const [side,edge] of [[1,near],[-1,far]]){
    const point=(v,inset,offset)=>f.point(edge-side*offset,3.38+(v.y-3.24)*inset,1.06+(v.x-1.06)*inset);
    for(let i=1;i<outline.length;i++){
      const a=outline[i-1],b=outline[i];
      batch.triangle(red,f.point(edge,3.38,1.06),point(a,1,0),point(b,1,0));
      batch.triangle(trim,f.point(edge-side*.003,3.38,1.06),point(a,.94,.003),point(b,.94,.003));
    }
    const mesh=new THREE.Mesh(decal,ink);
    mesh.name='Trish’s projecting sign';mesh.position.fromArray(f.point(edge-side*.009,3.37,1.075));
    mesh.rotation.y=-Math.atan2(f.tx*side,-f.tz*side);
    parent.add(mesh);
  }
}

export function buildDonutWindow(batch,parent,f,solid,glass){
  const span=f.length;
  const boardwalk=new THREE.TextureLoader().load(new URL('./textures/pier-39-counter-probe.webp',import.meta.url).href);
  boardwalk.colorSpace=THREE.SRGBColorSpace;
  boardwalk.mapping=THREE.EquirectangularReflectionMapping;
  const art=new THREE.TextureLoader().load(new URL('./textures/trishs-baker.svg',import.meta.url).href);
  art.colorSpace=THREE.SRGBColorSpace;art.anisotropy=8;
  const ink=new THREE.MeshBasicMaterial({map:art,alphaTest:.35});
  const porcelain=solid('#e6e1d5'),red=solid('#b92c33'),black=solid('#242724');
  const nickel=new THREE.MeshStandardMaterial({color:'#d3d8d9',metalness:.76,roughness:.26,
    envMap:boardwalk,envMapIntensity:1.28,emissive:'#454b4d',side:THREE.DoubleSide});
  const postMetal=sconcePostMetal(nickel);
  const trim=solid('#ece7d9'),shadow=solid('#3d332c');
  const cladding=solid('#423a37'),bucket=solid('#71b4c8'),light=solid('#f9d49a');
  light.emissive.set('#ffe3a5');light.emissiveIntensity=1.00;
  const text=(str,u,y,d,w,h,color,font,options)=>{
    const {material}=facadeLettering(parent,f,str,u,y,d,w,h,color,font,options);
    material.emissiveMap=material.map;
    material.emissive.set('#b5bfcd');
  };
  const backTile=solid('#ac8865'),grout=solid('#87705c'),steel=solid('#9a9990'),paper=solid('#dac59f');
  porcelain.emissive.set('#96a4ad');trim.emissive.set('#a8b3b7');red.emissive.set('#802831');
  const joint=solid('#8d9798');joint.emissive.set('#899399');
  f.box(backTile,0,span,.05,2.59,-1.22,-1.16);
  for(let y=1.10;y<2.52;y+=.15)f.panel(grout,.09,span-.09,y,y+.009,-1.151);
  for(let u=.12;u<span;u+=.25)f.panel(grout,u,u+.008,1.05,2.52,-1.149);
  for(const y of [1.42,1.91]){
    f.box(steel,2.70,5.44,y-.04,y,-1.14,-.88);
    for(let u=2.95;u<5.30;u+=.29){
      const [x,,z]=f.point(u,y,-.99);
      turned(batch,paper,x,z,[[y,.067],[y+.15,.079],[y+.155,.061]],10);
    }
  }
  f.box(steel,.18,1.43,1.93,2.04,-1.14,-.66);
  f.box(light,.20,1.37,1.916,1.934,-.76,-.68);
  f.box(shadow,0,span,2.54,2.64,-1.18,.04);
  for(const u of [0,span-.09])f.box(porcelain,u,u+.09,.08,2.56,-1.18,.05);
  f.box(porcelain,0,span,.08,.90,-.71,.20);
  f.box(porcelain,0,span,2.30,2.60,-.09,.20);
  f.box(porcelain,span-1.06,span,.88,2.33,-.13,.19);
  // Porcelain field tiles continue behind both metal sills.
  for(let u=.30;u<span;u+=.30){
    for(const [bottom,top] of [[.135,.87],[2.31,2.59]]){
      f.panel(joint,u-.003,u+.003,bottom,top,.202);
    }
  }
  for(const y of [.35,.62])f.panel(joint,0,span,y,y+.005,.203);
  // Narrow, two-course tile borders above the sash and along the kick plate.
  const tiles=96,pitch=span/tiles;
  for(const y of [.15,2.34])for(let i=0;i<tiles;i++){
    const base=y+(i%2)*pitch;
    f.panel(black,i*pitch,(i+1)*pitch,base,base+pitch,.205);
  }
  f.box(nickel,0,span,.08,.135,.18,.24);
  const sash=glass.clone();
  sash.envMap=boardwalk;sash.reflectivity=.52;
  sash.transparent=true;sash.opacity=.35;sash.depthWrite=false;
  const cans=['#974044','#376a58','#787978','#354d68'].map(color=>solid(color,.31));
  const positions=[];
  for(const [index,[a,b]] of [[.17,2.88],[3.06,5.41]].entries()){
    const mid=(a+b)/2;
    f.box(nickel,a-.08,b+.08,.87,.97,-.77,.32);
    f.panel(sash,a,b,.97,1.20,.255);
    f.box(nickel,a-.016,b+.016,1.19,1.233,-.38,.28);
    f.panel(sash,mid,b,1.23,2.28,.09);
    for(const u of [a,mid,b])f.box(nickel,u-.022,u+.022,.96,2.32,.075,.125);
    for(const [line,label] of ['Buy ’em','by the',index?'Bag!':'Bucket!'].entries()){
      text(label,(mid+b)/2,1.95-line*.19,.137,(b-mid)*.73,.21,'#fff4d9','Georgia, serif');
    }
    const split=a+(b-a)*.52;
    for(let u=a+.12,i=0;u<split-.05;u+=.139,i++){
      const [x,,z]=f.point(u,.97,.10);
      turned(batch,cans[Math.floor(i/2)%cans.length],x,z,[[.974,.045],[.987,.051],[1.105,.051],[1.122,.045]],12);
      turned(batch,nickel,x,z,[[1.121,.045],[1.125,.047],[1.126,0]],12);
    }
    for(let u=split+.12;u<b-.08;u+=.23){
      const [x,,z]=f.point(u,.97,-.005);
      turned(batch,bucket,x,z,[[.973,.072],[1.15,.10],[1.16,.10],[1.16,.083]],12);
      turned(batch,trim,x,z,[[1.07,.091],[1.115,.096]],12);
      for(let j=0;j<4;j++)positions.push([x+.04*Math.cos(j*1.57),1.16+(j%2)*.013,z+.04*Math.sin(j*1.57)]);
    }
  }
  const rings=new THREE.InstancedMesh(new THREE.TorusGeometry(.032,.014,7,12),solid('#b67b3c'),positions.length);
  const matrix=new THREE.Matrix4().makeRotationX(Math.PI/2);
  positions.forEach(([x,y,z],i)=>rings.setMatrixAt(i,matrix.setPosition(x,y,z)));
  rings.name='Mini donuts in the counter buckets';parent.add(rings);
  // The fryer below its hopper is visible through the open part of the first sash.
  f.box(nickel,.21,1.18,1.12,1.37,-.88,-.40);
  const [hx,,hz]=f.point(.54,1,-.57);
  turned(batch,nickel,hx,hz,[[1.41,.036],[1.55,.045],[1.79,.17],[1.89,.17],[1.90,.14]],16);
  f.box(nickel,.77,.815,1.34,1.83,-.63,-.57);
  for(const u of [.07,2.97,5.51,span-.075]){
    counterPost(batch,f,postMetal,u);
    const [x,,z]=f.point(u,2.2,.30);
    turned(batch,nickel,x,z,[[2.14,.080],[2.19,.084],[2.19,.066]],12);
    turned(batch,light,x,z,[[2.19,.072],[2.36,.072]],12);
    for(const h of [2.206,2.332])turned(batch,nickel,x,z,[[h,.074],[h+.008,.074]],12);
    turned(batch,nickel,x,z,[[2.35,.083],[2.39,.083],[2.40,.064]],12);
  }
  f.box(nickel,5.67,span-.21,.99,2.11,.20,.27);
  f.panel(trim,5.71,span-.25,1.04,2.06,.278);
  const poster=new THREE.Mesh(new THREE.PlaneGeometry(.56,.66),ink);
  poster.name='Trish’s counter poster';poster.rotation.y=-Math.atan2(f.tz,f.tx);
  poster.position.fromArray(f.point((5.71+span-.25)/2,1.68,.288));parent.add(poster);
  text('By the Bag!    By the Bucket!',(5.71+span-.25)/2,1.28,.288,.57,.10,'#47382a');
  f.box(cladding,0,span,2.63,6.74,-.15,.01);
  for(let y=3.49;y<6.7;y+=.20)f.panel(shadow,0,span,y,y+.014,.017);
  for(const u of [1.27,2.0,3.72,4.45]){
    f.box(trim,u,u+.71,4.20,5.73,.03,.11);
    f.panel(glass,u+.055,u+.655,4.26,5.67,.119);
    f.box(trim,u+.04,u+.67,5.23,5.26,.119,.14);
  }
  f.box(red,-.055,span+.055,2.61,3.33,-.05,.55);
  f.box(trim,-.064,span+.064,2.77,3.27,.18,.58);
  for(const [a,b] of [[.10,3.83],[4.16,span-.08]]){
    text('★ TRISH’S MINI DONUTS ★',(a+b)/2+.016,3.009,.595,b-a,.31,'#4a2e2b','Georgia, serif',{weight:800,strokeColor:'#462c2d',strokeWidth:.055});
    text('★ TRISH’S MINI DONUTS ★',(a+b)/2,3.031,.625,b-a,.31,'#a22130','Georgia, serif',{weight:800,strokeColor:'#f4d8c6',strokeWidth:.045});
  }
  text('Gourmet Coffee  ★  Espresso Drinks',1.73,2.693,.56,3.10,.145,'#fff2cf');
  text('Fresh Squeezed Lemonade  ★  Sodas',5.06,2.693,.56,2.94,.145,'#fff2cf');
  projectingSign(batch,parent,f,red,trim,ink);
}
