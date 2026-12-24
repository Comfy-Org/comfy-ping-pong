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
  // Cast the lip and the inclined trestles toward the sheltered side.
  // Keep the open spaces between the feet visible on the same sheet.
  function cast(corners,blur,opacity){
    ctx.save();
    ctx.beginPath();
    for(const [u,d] of corners)ctx.lineTo(u,d);
    ctx.closePath();
    ctx.fillStyle='rgba(27,17,11,'+opacity+')';
    // Pixel units give both runs the same penumbra.
    ctx.shadowColor=ctx.fillStyle;
    ctx.shadowBlur=blur;
    ctx.fill();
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
  return {contact,cast,runner,finish};
}

// Pier Market's patio and balcony photographs show stepped pale boards,
// open metal trestles and a coopered corner pot. Dimensions are estimates
// fitted to the four existing collision strips, including the return.
export function buildMarketPlanters(batch,parent,f,solid,beds,deck){
  const p=(u,y,d)=>f.point(u,y,d);
  const wood=solid('#d6cbb8'),cap=solid('#f0e7ce'),oak=solid('#c47a30');
  finishPierTimber(f,wood,cap,oak);
  // Use the long grain of the timber atlas for the fascia. The last
  // third is end grain, so map the 0.516–0.768 m boards into u=0.11–0.41.
  const boards=wood.map.clone();
  boards.rotation=Math.PI/2;
  boards.repeat.set(1.2,.38);boards.offset.x=-.51;
  wood.map=cap.map=boards;
  // Modulate the ambient fill with the same grain as the sunlit faces.
  for(const mat of [wood,cap,oak])mat.emissiveMap=mat.map;
  wood.emissive.set('#ddcdb5');cap.emissive.set('#fff4d9');oak.emissive.set('#e48a2e');
  oak.userData.wallBasis=oak.userData.wallBasis.map(v=>v*2.5);
  const iron=solid('#74795f',.53),soil=solid('#37281e');
  iron.emissive.set('#474435');
  const shade=deckShade(parent,f,deck);
  // Project in the same deck coordinates on both arms of the L.
  const project=([u,d],height)=>[u+.44*height,d-.31*height];
  const plants=pierBedding(p,.731);
  const colors=values=>values.map(c=>new THREE.Color(c));
  const foliage=colors(['#9ebd48','#638332','#c9d956','#81a83a']);
  const lime=new THREE.Color('#bad954');
  const flowers=colors(['#ff1744','#b78cff','#fff2d2','#ff4694']);
  for(const color of flowers)color.multiplyScalar(1.55);
  let seed=39;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  function clump(u,d,h,petal,base){
    const spin=random()*Math.PI*2;
    for(let j=0;j<7;j++){
      const a=spin+j*2.4;
      plants.sprig(u,d,a,.06+.085*random(),h*(.38+.41*random()),.069+.04*random(),
        null,foliage[j%4],0,base);
    }
    if(!petal)return;
    for(let j=0;j<3;j++){
      const a=spin+j*2.094,top=h*(.82+.23*random());
      const x=u+.044*Math.cos(a),z=d+.044*Math.sin(a);
      for(const dir of [a,a+1.52])plants.sprig(x,z,dir,.048,top,.041+top*.12,petal,foliage[j],0,base);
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
      shadow((a+b)/2,mid,pitch*.72,.45,.49);
      shade.cast([[a,near],[b,near],[b,far],[a,far]].map(([s,t])=>project(at(s,t),.63)),7,.21);
      // A pale lower board and overhanging cap sandwich the dark metal
      // channel. The ledge catches the light on both faces of each run.
      box(iron,a+.034,b-.034,.50,.526,near+.036,far-.036);
      box(wood,a+.023,b-.023,.526,.643,near+.025,far-.025);
      // Inset drainage channel under the projecting upper board.
      box(soil,a+.014,b-.014,.642,.657,near+.013,far-.013);
      box(cap,a+.015,b-.015,.624,.642,near+.015,far-.015);
      box(iron,a+.012,b-.012,.657,.68,near+.013,far-.013);
      box(soil,a+.027,b-.027,.68,.732,near+.027,far-.027);
      for(const t of [near+.005,far-.05])box(cap,a,b,.68,.753,t,t+.045);
      for(const s of [a,b-.036])box(cap,s,s+.036,.68,.768,near+.05,far-.05);
      for(const t of [near,far-.05])box(cap,a,b,.753,.768,t,t+.05);
      for(const s of [a+.122,b-.122]){
        box(iron,s-.028,s+.028,deck,deck+.029,near+.008,far-.008);
        box(iron,s-.034,s+.034,.476,.493,near+.016,far-.016);
        box(iron,s-.031,s+.031,.491,.523,near+.022,far-.022);
        shade.runner(...at(s,mid),side,far-near-.032);
        for(const sign of [-1,1]){
          const t=mid+sign*((far-near)/2-.033);
          const edge=t-sign*.056;
          shade.cast([at(s-.023,t),at(s+.023,t),project(at(s+.023,edge),.41),
            project(at(s-.023,edge),.41)],2,.30);
          // Fold the shoe up over each sloping leg, with the mounting
          // tab and pin seated against the lower timber course.
          box(iron,s-.029,s+.029,deck+.028,deck+.075,t-.025,t+.025);
          const face=mid+sign*((far-near)/2-.021);
          box(iron,s-.026,s+.026,.482,.608,face-.009,face+.009);
          box(cap,s-.009,s+.009,.57,.588,face-.014,face+.014);
          beam(batch,iron,point(s,deck+.025,t),point(s,.51,edge),.044);
          // Short gussets support the head rail, tucked behind the fascia.
          beam(batch,iron,point(s,.392,t-sign*.043),point(s,.506,t-sign*.154),.026);
          shadow(s,t,.093,.096,.73);
        }
      }
      // Low, bright cascades interrupt the line of taller bedding plants
      // on the walk side. Vary the spacing along the long and return rows.
      for(const frac of [k%2 ? .24 : .34,.74+.05*Math.sin(a)]){
        const [u,d]=at(a+(b-a)*frac,side?near+.102:far-.102);
        const angle=side?Math.PI:Math.PI/2;
        for(let j=0;j<15;j++){
          const v=angle+.85*Math.sin(j*2.4);
          const trail=.5+.5*Math.cos(3*j+frac*9);
          plants.sprig(u,d,v,.169+.035*trail,.127+.025*Math.sin(j),.049,
            j%5===0?flowers[k%2 ? 3 : 2]:null,j%3?lime:foliage[1],.081+.144*trail);
        }
      }
      const n=Math.ceil((b-a-.17)/.132);
      for(let i=0;i<=n;i++){
        const s=a+.085+(b-a-.17)*i/n;
        const peak=.5+.5*Math.sin(6*s+near+random());
        // The front edge in the gallery photo has a low, lime-green
        // border, broken by the trailing clumps above.
        const [u,d]=at(s,side?near+.114:far-.114);
        for(let j=0;j<4;j++){
          const turn=2.4*(i+j)+s;
          plants.sprig(u,d,turn,.072,.078+.018*Math.sin(turn),.054,null,j%2?lime:foliage[0]);
        }
        const red=peak>.44 && random()>.2;
        clump(...at(s,mid-.05-.06*random()),.17+.115*peak+.054*random(),red?flowers[0]:null);
        const tint=flowers[1+(Math.floor(i/3)+k)%3];
        clump(...at(s,mid+.053+.08*random()),.13+.074*(1-peak)+.085*random(),random()<.52?tint:null);
      }
    }
  }

  // Staves bow out between the hoops. Keep the widest point inside
  // the end of the front bed, clear of the diagonal boardwalk approach.
  const u=-2.425,d=4.595,[x,,z]=p(u,0,d);
  shade.cast(Array.from({length:20},(_,i)=>{
    const a=i*Math.PI/10;
    return project([u+.235*Math.cos(a),d+.235*Math.sin(a)],.49);
  }),5,.34);
  shade.contact(u,d,.355,.355,.71);
  shade.contact(u,d,.268,.268,.98);
  // Match the squat barrel in the patio view. The shadowed foot,
  // staves and rolled hoops follow one profile, including the taper.
  const rim=.68, fill=rim-.025;
  const profile=[[.141,.193],[.207,.214],[.31,.234],[.43,.243],[.55,.234],[rim,.21]];
  const brass=solid('#827044',.49);
  brass.emissive.set('#594127');
  turned(batch,soil,x,z,[[deck,.169],[.113,.169],[.122,.188],[.153,.188]],24);
  turned(batch,soil,x,z,[...profile.slice(0,-1).map(([y,r])=>[y,r-.004]),[fill,.206],[fill,0]],24);
  // Keep all 24 stave edges on the same radial axes as the turned hoops.
  const edge=(s,r,y)=>[x+r*Math.cos(s),y,z+r*Math.sin(s)];
  for(let i=0;i<24;i++){
    const a=i*Math.PI/12,b=a+Math.PI/12-.012;
    for(let j=1;j<profile.length;j++){
      const [lo,r]=profile[j-1],[hi,R]=profile[j];
      batch.quad(oak,edge(a,r,lo),edge(a,R,hi),edge(b,R,hi),edge(b,r,lo));
    }
    batch.quad(oak,edge(a,.21,rim),edge(a,.192,fill),edge(b,.192,fill),edge(b,.21,rim));
  }
  // Interpolate the hoop seats on the same stave sections.
  const radius=y=>{
    const j=profile.findIndex(([h])=>h>=y);
    const [lo,r]=profile[j-1],[hi,R]=profile[j];
    return THREE.MathUtils.lerp(r,R,(y-lo)/(hi-lo));
  };
  for(const [lo,hi] of [[.146,.20],[.238,.258],[.289,.316],[.631,.664]]){
    const a=radius(lo),b=radius(hi);
    turned(batch,brass,x,z,[[lo,a-.004],[lo+.004,a+.005],[hi-.004,b+.005],[hi,b-.004]],24);
  }
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6;
    clump(u+.146*Math.cos(a),d+.146*Math.sin(a),.098+.043*random(),i%4?null:flowers[1],fill);
  }
  for(let j=0;j<28;j++){
    const angle=j*2.4;
    plants.sprig(u,d,angle,.03+j*.004,.15-j*.002,.066,j%6?null:flowers[1],lime,0,fill);
  }
  plants.finish(parent,'Pier Market patio flowers');
  shade.finish();
}
