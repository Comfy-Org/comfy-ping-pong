import * as THREE from 'three';
import {beam,finishPierTimber,turned} from './WaterfrontFixtures.js';
import {pierBedding} from './Pier39Bedding.js';

// One translucent sheet over the planks. The soft trough shadows are wider
// than the short contacts where the skids and barrel actually touch down.
function deckShade(parent,f,y){
  const canvas=document.createElement('canvas');
  canvas.width=1024;canvas.height=512;
  const ctx=canvas.getContext('2d');
  const left=-3.25,right=8.25,back=0,front=5.5;
  ctx.scale(canvas.width/(right-left),canvas.height/(front-back));
  ctx.translate(-left,-back);
  function contact(u,d,w,h,alpha){
    ctx.save();
    ctx.translate(u,d);ctx.scale(w,h);
    const shade=ctx.createRadialGradient(0,0,0,0,0,1);
    shade.addColorStop(0,`rgba(24,15,11,${alpha})`);
    shade.addColorStop(.45,`rgba(24,15,11,${alpha*.72})`);
    shade.addColorStop(1,'rgba(24,15,11,0)');
    ctx.fillStyle=shade;ctx.fillRect(-1,-1,2,2);
    ctx.restore();
  }
  // Feather the actual footprint of a runner, with a short cast shadow
  // behind each trestle. Reuse the same sheet as the broad ambient shade.
  function runner(u,d,side,length){
    ctx.save();
    ctx.translate(u,d);
    if(side)ctx.rotate(Math.PI/2);
    const falloff=ctx.createLinearGradient(-.07,0,.07,0);
    for(const [t,a] of [[0,0],[.3,.68],[.7,.68],[1,0]])
      falloff.addColorStop(t,`rgba(27,17,11,${a})`);
    ctx.fillStyle=falloff;
    ctx.fillRect(-.07,-length/2,.14,length);
    ctx.restore();
    contact(u+.06,d-.08,side ? .34 : .15,side ? .15 : .34,.41);
  }
  function finish(){
    const map=new THREE.CanvasTexture(canvas);
    map.colorSpace=THREE.SRGBColorSpace;
    const geo=new THREE.PlaneGeometry(right-left,front-back);
    const mesh=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({map,transparent:true,depthWrite:false}));
    mesh.name='Pier Market planter contacts';
    mesh.position.set(...f.point((left+right)/2,y+.003,(back+front)/2));
    mesh.rotation.set(-Math.PI/2,-Math.atan2(f.tz,f.tx),0,'YXZ');
    mesh.raycast=()=>{};
    parent.add(mesh);
  }
  return {contact,runner,finish};
}

// Pier Market's patio and balcony photographs show stepped pale boards,
// open metal trestles and a coopered corner pot. Dimensions are estimates
// fitted to the four existing collision strips, including the return.
export function buildMarketPlanters(batch,parent,f,solid,beds,deck){
  const p=(u,y,d)=>f.point(u,y,d);
  const wood=solid('#c7bba4'),cap=solid('#ddd0af'),oak=solid('#bc742e');
  finishPierTimber(f,wood,cap,oak);
  // Use the long grain of the timber atlas for the fascia. The last
  // third is end grain, so map the 0.516–0.768 m boards into u=0.11–0.41.
  const boards=wood.map.clone();
  boards.rotation=Math.PI/2;
  boards.repeat.set(1.2,.38);boards.offset.x=-.51;
  wood.map=cap.map=boards;
  // Modulate the ambient fill with the same grain as the sunlit faces.
  for(const mat of [wood,cap,oak])mat.emissiveMap=mat.map;
  wood.emissive.set('#cfbfa3');cap.emissive.set('#fff4d9');oak.emissive.set('#e48a2e');
  oak.userData.wallBasis=oak.userData.wallBasis.map(v=>v*2.5);
  const iron=solid('#606251',.53),soil=solid('#37281e');
  iron.emissive.set('#474435');
  const shade=deckShade(parent,f,deck);
  const plants=pierBedding(p,.731);
  const colors=values=>values.map(c=>new THREE.Color(c));
  const foliage=colors(['#9ebd48','#638332','#c9d956','#81a83a']);
  const lime=new THREE.Color('#bad954');
  const flowers=colors(['#ff1744','#b78cff','#fff2d2','#ff4694']);
  for(const color of flowers)color.multiplyScalar(1.55);
  let seed=39;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  function clump(u,d,h,petal){
    const spin=random()*Math.PI*2;
    for(let j=0;j<7;j++){
      const a=spin+j*2.4;
      plants.sprig(u,d,a,.06+.085*random(),h*(.38+.41*random()),.069+.04*random(),
        null,foliage[j%4]);
    }
    if(!petal)return;
    for(let j=0;j<3;j++){
      const a=spin+j*2.094,top=h*(.82+.23*random());
      const x=u+.044*Math.cos(a),z=d+.044*Math.sin(a);
      for(const dir of [a,a+1.52])plants.sprig(x,z,dir,.048,top,.041+top*.12,petal,foliage[j]);
    }
  }

  // Divide each long run into separate manageable boxes. Work along
  // the long axis even where the row turns through ninety degrees.
  for(const [u0,d0,u1,d1] of beds){
    const side=d1-d0>u1-u0;
    const start=side?d0:Math.max(u0,-2.14),end=side?4.31:u1;
    const near=side?u0:d0,far=side?u1:d1;
    const at=(s,t)=>side?[t,s]:[s,t];
    const shadow=(s,t,w,h,a)=>shade.contact(...at(s,t),...at(w,h),a);
    const point=(s,y,t)=>side?p(t,y,s):p(s,y,t);
    const box=(m,a,b,y0,y1,c,d)=>side?f.box(m,c,d,y0,y1,a,b):f.box(m,a,b,y0,y1,c,d);
    const count=Math.ceil((end-start)/2),pitch=(end-start)/count;
    for(let k=0;k<count;k++){
      const a=start+k*pitch+.016,b=a+pitch-.032;
      const mid=(near+far)/2;
      shadow((a+b)/2,mid,pitch*.72,.47,.5);
      // A pale lower board and overhanging cap sandwich the dark metal
      // channel. The ledge catches the light on both faces of each run.
      box(iron,a+.034,b-.034,.50,.526,near+.036,far-.036);
      box(wood,a+.023,b-.023,.526,.643,near+.025,far-.025);
      box(cap,a+.015,b-.015,.624,.642,near+.015,far-.015);
      box(iron,a+.012,b-.012,.643,.68,near+.013,far-.013);
      box(soil,a+.027,b-.027,.68,.732,near+.027,far-.027);
      for(const t of [near+.005,far-.05])box(cap,a,b,.68,.753,t,t+.045);
      for(const s of [a,b-.036])box(cap,s,s+.036,.68,.768,near+.05,far-.05);
      for(const t of [near,far-.05])box(cap,a,b,.753,.768,t,t+.05);
      for(const s of [a+.122,b-.122]){
        box(iron,s-.025,s+.025,deck,deck+.041,near+.016,far-.016);
        box(iron,s-.031,s+.031,.491,.523,near+.022,far-.022);
        shade.runner(...at(s,mid),side,far-near-.032);
        for(const sign of [-1,1]){
          const t=mid+sign*((far-near)/2-.04);
          beam(batch,iron,point(s,deck+.025,t),point(s,.51,t-sign*.036),.044);
          // Short gussets support the head rail, tucked behind the fascia.
          beam(batch,iron,point(s,.392,t-sign*.026),point(s,.506,t-sign*.135),.023);
          shadow(s,t,.093,.096,.73);
        }
      }
      // Low, bright cascades interrupt the line of taller bedding plants
      // on the walk side. Vary the spacing along the long and return rows.
      for(const frac of [k%2 ? .24 : .34,.78]){
        const [u,d]=at(a+(b-a)*frac,side?near+.081:far-.081);
        const angle=side?Math.PI:Math.PI/2;
        for(let j=0;j<15;j++){
          const v=angle+1.25*Math.sin(j*2.4);
          plants.sprig(u,d,v,.129+.042*Math.cos(3*j),.133+.032*Math.sin(j),.045,
            j%5===0?flowers[2]:null,j%3?lime:foliage[1]);
        }
      }
      const n=Math.ceil((b-a-.17)/.132);
      for(let i=0;i<=n;i++){
        const s=a+.085+(b-a-.17)*i/n;
        const peak=.5+.5*Math.sin(6*s+near+random());
        const red=peak>.4 && random()>.2;
        clump(...at(s,mid-.05-.06*random()),.17+.115*peak+.054*random(),red?flowers[0]:null);
        const tint=flowers[1+(Math.floor(i/3)+k)%3];
        clump(...at(s,mid+.053+.08*random()),.13+.074*(1-peak)+.085*random(),random()<.52?tint:null);
      }
    }
  }

  // Staves bow out between the hoops. Keep the widest point inside
  // the end of the front bed, clear of the diagonal boardwalk approach.
  const u=-2.425,d=4.595,[x,,z]=p(u,0,d);
  shade.contact(u+.10,d-.08,.46,.39,.68);
  shade.contact(u,d,.37,.37,.78);
  shade.contact(u,d,.30,.30,.9);
  turned(batch,soil,x,z,[[deck,.185],[.135,.186],[.152,.218]],24);
  turned(batch,soil,x,z,[[.146,.211],[.424,.242],[.73,.221],[.732,0]],24);
  for(let i=0;i<24;i++){
    const edge=(s,r,y)=>p(u+r*Math.cos(s),y,d+r*Math.sin(s));
    const a=i*Math.PI/12,b=a+Math.PI/12-.008;
    for(const [lo,r,hi,R] of [[.144,.214,.424,.244],[.424,.244,.755,.222]])
      batch.quad(oak,edge(a,r,lo),edge(a,R,hi),edge(b,R,hi),edge(b,r,lo));
    batch.quad(oak,edge(a,.222,.755),edge(a,.196,.731),edge(b,.196,.731),edge(b,.222,.755));
  }
  const brass=solid('#8a683b',.42);
  brass.emissive.set('#614726');
  // A wide rolled band sits above the foot, with two narrower hoops
  // below the belly and a final lip tucked against the planted rim.
  for(const [y,r,h] of [[.144,.222,.066],[.246,.231,.025],[.335,.242,.043],[.713,.231,.032]]){
    turned(batch,brass,x,z,[[y,r-.009],[y+.003,r],[y+h,r],[y+h+.003,r-.009]],24);
  }
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6;
    clump(u+.146*Math.cos(a),d+.146*Math.sin(a),.14+.05*random(),i%4?null:flowers[2]);
  }
  for(let j=0;j<28;j++){
    const angle=j*2.4;
    plants.sprig(u,d,angle,.03+j*.004,.18-j*.002,.061,j%7?null:flowers[2],lime);
  }
  plants.finish(parent,'Pier Market patio flowers');
  shade.finish();
}
