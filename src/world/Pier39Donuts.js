// Pier 39 leasing plan, B-01-A. The tile bands, two sliders and marquee
// follow Passport Eater's customer-side photograph. Fixture heights are estimated.
import * as THREE from 'three';
import {facadeLettering} from './FacadeLettering.js';
import {turned} from './WaterfrontFixtures.js';

export function buildDonutWindow(batch,parent,f,solid,glass){
  const span=f.length;
  const porcelain=solid('#e6e1d5'),red=solid('#b92c33'),black=solid('#242724');
  const nickel=solid('#abb8b4',.42),trim=solid('#ece7d9'),shadow=solid('#3d332c');
  const cladding=solid('#423a37'),bucket=solid('#71b4c8'),light=solid('#f9d49a');
  light.emissive.set('#f3a654');light.emissiveIntensity=.55;
  const text=(str,u,y,d,w,h,color,font,options)=>facadeLettering(parent,f,str,u,y,d,w,h,color,font,options);
  const backTile=solid('#ac8865'),grout=solid('#87705c'),steel=solid('#9a9990'),paper=solid('#dac59f');
  porcelain.emissive.set('#312f2d');trim.emissive.set('#39362f');nickel.emissive.set('#252a29');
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
  // Narrow, two-course tile borders above the sash and along the kick plate.
  const tiles=96,pitch=span/tiles;
  for(const y of [.15,2.34])for(let i=0;i<tiles;i++){
    const base=y+(i%2)*pitch;
    f.panel(black,i*pitch,(i+1)*pitch,base,base+pitch,.205);
  }
  f.box(nickel,0,span,.08,.135,.18,.24);
  const sash=glass.clone();
  sash.transparent=true;sash.opacity=.28;sash.depthWrite=false;
  const positions=[];
  for(const [index,[a,b]] of [[.17,2.88],[3.06,5.41]].entries()){
    const mid=(a+b)/2;
    f.box(nickel,a-.08,b+.08,.87,.97,-.77,.32);
    f.panel(sash,mid,b,.98,2.28,.09);
    for(const u of [a,mid,b])f.box(nickel,u-.022,u+.022,.96,2.32,.075,.125);
    text(index?'By the Bag':'By the Bucket!',(mid+b)/2,1.70,.137,b-mid-.14,.27,'#ffedca','Georgia, serif');
    for(let u=a+.16;u<b-.08;u+=.32){
      const [x,,z]=f.point(u,.97,-.12);
      turned(batch,bucket,x,z,[[.973,.079],[1.15,.11],[1.16,.11],[1.16,.087]],12);
      turned(batch,trim,x,z,[[1.09,.105],[1.12,.108]],12);
      for(let j=0;j<4;j++)positions.push([x+.044*Math.cos(j*1.57),1.16+(j%2)*.013,z+.04*Math.sin(j*1.57)]);
    }
  }
  const rings=new THREE.InstancedMesh(new THREE.TorusGeometry(.032,.014,7,12),solid('#b67b3c'),positions.length);
  const matrix=new THREE.Matrix4().makeRotationX(Math.PI/2);
  positions.forEach(([x,y,z],i)=>rings.setMatrixAt(i,matrix.setPosition(x,y,z)));
  rings.name='Mini donuts in the counter buckets';parent.add(rings);
  // The fryer below its hopper is visible through the open part of the first sash.
  f.box(nickel,.21,1.18,.98,1.21,-.83,-.36);
  const [hx,,hz]=f.point(.54,1,-.57);
  turned(batch,nickel,hx,hz,[[1.25,.036],[1.39,.045],[1.63,.17],[1.73,.17],[1.74,.14]],16);
  f.box(nickel,.77,.815,1.18,1.67,-.63,-.57);
  for(const u of [.07,2.97,5.51,span-.075]){
    f.box(nickel,u-.074,u+.074,.10,2.64,.19,.25);
    const [x,,z]=f.point(u,2.2,.30);
    turned(batch,nickel,x,z,[[2.14,.080],[2.19,.084],[2.19,.066]],12);
    turned(batch,light,x,z,[[2.19,.072],[2.36,.072]],12);
    turned(batch,nickel,x,z,[[2.35,.083],[2.39,.083],[2.40,.064]],12);
  }
  f.box(nickel,5.67,span-.21,.99,2.11,.20,.27);
  f.panel(trim,5.71,span-.25,1.04,2.06,.278);
  text('MINI DONUTS',6.02,1.86,.287,.62,.16,'#ad3a28','Georgia, serif');
  for(const [i,label] of ['BAG','BUCKET','TUB'].entries())text(label,6.02,1.67-i*.19,.288,.50,.11,'#47382a');
  f.box(cladding,0,span,2.63,6.74,-.15,.01);
  for(let y=3.49;y<6.7;y+=.20)f.panel(shadow,0,span,y,y+.014,.017);
  for(const u of [1.27,2.0,3.72,4.45]){
    f.box(trim,u,u+.71,4.20,5.73,.03,.11);
    f.panel(glass,u+.055,u+.655,4.26,5.67,.119);
    f.box(trim,u+.04,u+.67,5.23,5.26,.119,.14);
  }
  f.box(red,-.055,span+.055,2.61,3.33,-.05,.55);
  f.box(trim,-.064,span+.064,2.77,3.27,.18,.58);
  for(const [a,b] of [[.08,3.37],[3.57,span-.06]]){
    text('★ TRISH’S MINI DONUTS ★',(a+b)/2,3.026,.59,b-a,.30,'#a22130','Georgia, serif',{weight:800,strokeColor:'#60352d',strokeWidth:.025});
  }
  text('Gourmet Coffee  ★  Espresso Drinks',1.73,2.693,.56,3.10,.145,'#fff2cf');
  text('Fresh Squeezed Lemonade  ★  Sodas',5.06,2.693,.56,2.94,.145,'#fff2cf');
  // Two-sided blade sign projects perpendicular to the letterboard.
  f.box(red,3.38,3.49,2.64,3.72,.55,1.55);
  for(const [side,edge] of [[1,3.374],[-1,3.496]]){
    const blade={tx:-f.tz*side,tz:f.tx*side,point:(u,y,d)=>f.point(edge-side*d,y,1.05+side*u)};
    batch.quad(trim,blade.point(-.45,2.70,0),blade.point(.45,2.70,0),blade.point(.45,3.66,0),blade.point(-.45,3.66,0));
    facadeLettering(parent,blade,'TRISH’S',0,3.48,.012,.78,.25,'#982739','Georgia, serif',{archRise:.043});
    facadeLettering(parent,blade,'Mini Donuts',0,2.88,.012,.81,.19,'#982739','Georgia, serif');
    const pastry=solid('#d69651');
    for(let i=0;i<24;i++){
      const arc=(j,r)=>blade.point(r*Math.cos(j*Math.PI/12),3.16+r*Math.sin(j*Math.PI/12),.013);
      batch.quad(pastry,arc(i,.082),arc(i,.17),arc(i+1,.17),arc(i+1,.082));
    }
  }
}
