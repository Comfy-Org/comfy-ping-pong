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
    // Keep the runner dark at deck level with a tight penumbra.
    contact(u,d,side ? .31 : .093,side ? .093 : .31,.54);
  }
  function finish(){
    const map=new THREE.CanvasTexture(canvas);
    map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;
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
  const wood=solid('#d6cbb8'),cap=solid('#f0e7ce'),oak=solid('#db9945');
  finishPierTimber(f,wood,cap,oak);
  // Use the long grain of the timber atlas for the fascia. The last
  // third is end grain, so map the 0.516–0.768 m boards into u=0.11–0.41.
  const boards=wood.map.clone();
  boards.rotation=Math.PI/2;
  boards.repeat.set(1.2,.38);boards.offset.x=-.51;
  wood.map=cap.map=boards;
  // Modulate the ambient fill with the same grain as the sunlit faces.
  for(const mat of [wood,cap,oak])mat.emissiveMap=mat.map;
  wood.emissive.set('#ddcdb5');cap.emissive.set('#fff4d9');oak.emissive.set('#da9135');
  const iron=solid('#636956',.53),soil=solid('#37281e');
  const edgeMetal=solid('#9b9e8a',.43);
  edgeMetal.emissive.set('#555642');
  iron.emissive.set('#474435');
  const shade=deckShade(parent,f,deck);
  // Project in the same deck coordinates on both arms of the L.
  const project=([u,d],height)=>[u+.44*height,d-.31*height];
  const plants=pierBedding(p,.731);
  const colors=values=>values.map(c=>new THREE.Color(c));
  const foliage=colors(['#9ebd48','#638332','#c9d956','#81a83a']);
  const lime=new THREE.Color('#c9df59');
  lime.multiplyScalar(1.55);
  const flowers=colors(['#f32141','#af86e6','#fff5da','#ff5697']);
  for(const color of flowers)color.multiplyScalar(1.44);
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
    // Small heads at different heights keep the green border visible
    // between the red and violet groups in the view from the gallery.
    for(let j=0;j<4;j++){
      const a=spin+j*2.4,top=h*(.69+.36*random());
      const x=u+.044*Math.cos(a),z=d+.044*Math.sin(a);
      for(const dir of [a,a+1.52])plants.sprig(x,z,dir,.034+.042*random(),top,.03+top*.074,petal,foliage[j],0,base);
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
      // Trace the two exposed faces in deck coordinates so the
      // projected shadow falls the same way around the corner.
      const [left,back]=at(a,near),[right,front]=at(b,far);
      const top=.768-deck,base=.50-deck;
      shade.cast([project([left,back],top),project([right,back],top),project([right,front],top),
        project([right,front],base),project([left,front],base),project([left,back],base)],5,.34);
      // A pale lower board and overhanging cap sandwich the dark metal
      // channel. The ledge catches the light on both faces of each run.
      box(iron,a+.034,b-.034,.50,.512,near+.036,far-.036);
      box(wood,a+.023,b-.023,.53,.642,near+.025,far-.025);
      box(iron,a+.027,b-.027,.512,.53,near+.022,far-.022);
      // Inset drainage channel under the projecting upper board.
      box(soil,a+.02,b-.02,.654,.666,near+.020,far-.020);
      box(cap,a+.015,b-.015,.642,.654,near+.015,far-.015);
      box(iron,a+.012,b-.012,.666,.674,near+.013,far-.013);
      box(edgeMetal,a+.011,b-.011,.674,.68,near+.012,far-.012);
      box(soil,a+.027,b-.027,.68,.732,near+.027,far-.027);
      // Join four mitred rails at each change of section. Leave a
      // small bevel to pick up the light along both sides of the turn.
      const rim=(inset,y)=>[
        point(a+inset,y,near+inset),point(b-inset,y,near+inset),
        point(b-inset,y,far-inset),point(a+inset,y,far-inset)];
      let last=rim(.013,.68);
      for(const [inset,y] of [[.005,.689],[.005,.749],[0,.753],[0,.762],
        [.006,.768],[.044,.768],[.05,.762],[.05,.724]]){
        const next=rim(inset,y);
        for(let i=0;i<4;i++){
          const j=(i+1)%4;
          batch.quad(cap,last[i],last[j],next[j],next[i]);
        }
        last=next;
      }
      for(const s of [a+.122,b-.122]){
        const crossbar=[[s-.034,near+.016],[s+.034,near+.016],[s+.034,far-.016],[s-.034,far-.016]];
        shade.cast(crossbar.map(([i,j])=>project(at(i,j),.48-deck)),2,.32);
        // Short pads bear the load at the ends of the folded runner.
        // Turn the bright flange up at the shoe and over the head rail.
        box(iron,s-.028,s+.028,deck+.006,deck+.031,near+.008,far-.008);
        box(edgeMetal,s-.03,s+.03,deck+.031,deck+.036,near+.008,far-.008);
        box(iron,s-.034,s+.034,.476,.493,near+.016,far-.016);
        box(iron,s-.031,s+.031,.491,.523,near+.022,far-.022);
        shade.runner(...at(s,mid),side,far-near-.016);
        for(const sign of [-1,1]){
          const t=mid+sign*((far-near)/2-.033);
          const edge=t-sign*.056;
          shade.cast([at(s-.023,t),at(s+.023,t),project(at(s+.023,edge),.51-deck),
            project(at(s-.023,edge),.51-deck)],3,.38);
          // Fold the shoe up over each sloping leg, with the mounting
          // tab and pin seated against the lower timber course.
          const pad=t-sign*.011;
          box(soil,s-.036,s+.036,deck,deck+.009,pad-.041,pad+.041);
          box(iron,s-.029,s+.029,deck+.034,deck+.075,t-.025,t+.025);
          box(edgeMetal,s-.03,s+.03,deck+.072,deck+.079,t-.026,t+.026);
          const face=mid+sign*((far-near)/2-.021);
          box(iron,s-.026,s+.026,.482,.608,face-.009,face+.009);
          // Bevel the rim of each through-bolt against its mounting tab.
          const bolt=(angle,r,offset)=>point(s+r*Math.cos(angle),.578+r*Math.sin(angle),face+sign*offset);
          const center=bolt(0,0,.016);
          for(let n=0;n<8;n++){
            const l=n*Math.PI/4,r=(n+1)*Math.PI/4;
            batch.quad(edgeMetal,bolt(l,.013,.009),bolt(r,.013,.009),bolt(r,.008,.016),bolt(l,.008,.016));
            batch.triangle(iron,center,bolt(l,.008,.016),bolt(r,.008,.016));
          }
          beam(batch,iron,point(s,deck+.025,t),point(s,.51,edge),.044);
          // Short gussets support the head rail, tucked behind the fascia.
          beam(batch,iron,point(s,.392,t-sign*.043),point(s,.506,t-sign*.154),.026);
          shadow(s,t,.093,.096,.73);
        }
      }
      // Low, bright cascades interrupt the line of taller bedding plants
      // on the walk side. Vary the spacing along the long and return rows.
      const phase=Math.sin(4.1*a+near);
      const cascades=phase>.25 ? [.23,.67+.11*phase] : [.44+.23*phase];
      for(const frac of cascades){
        const angle=side?Math.PI:Math.PI/2;
        const tint=phase>0?flowers[3]:flowers[2];
        // Fan short, rooted sprays over a section of rail. Stagger their
        // tips so the outer leaves drape between the little flower heads.
        for(let j=0;j<18;j++){
          const offset=j/17-.5;
          const [u,d]=at(a+(b-a)*frac+.24*offset,side?near+.084:far-.084);
          const turn=angle+(side?1:-1)*offset*.94+.46*Math.sin(j*2.4);
          const trail=(.52+.48*Math.cos(2.4*j+frac*9))*(1-3*offset*offset);
          const bloom=j%3===1;
          if(bloom){
            // Hold the heads above the drooping stems at the rail.
            plants.sprig(u,d,turn,.115+.04*trail,.132+.025*Math.sin(j),.039,tint,foliage[0]);
          }else{
            plants.sprig(u,d,turn,.139+.056*trail,.126+.02*Math.sin(j),.043,
              null,j%3?lime:foliage[1],.054+.112*trail);
          }
        }
      }
      const n=Math.ceil((b-a-.17)/.132);
      for(let i=0;i<=n;i++){
        const s=a+.085+(b-a-.17)*i/n;
        // In the balcony view the bright rear flowers are broken by
        // lower lime foliage and purple clusters at the joints.
        const peak=.5+.5*Math.sin(5.3*s+near+phase+.44*random());
        // The front edge in the gallery photo has a low, lime-green
        // border, broken by the trailing clumps above.
        const [u,d]=at(s,side?near+.114:far-.114);
        for(let j=0;j<4;j++){
          const turn=2.4*(i+j)+s;
          plants.sprig(u,d,turn,.092,.113+.029*Math.sin(turn),.055,null,j%3?lime:foliage[0]);
        }
        const red=peak>.38 && random()>.14;
        const row=side?1:-1;
        clump(...at(s,mid+row*(.05+.06*random())),.135+.128*peak+.045*random(),red?flowers[0]:null);
        const tint=i<2 || i>n-2 ? flowers[1] : flowers[phase>.1 ? 2 : 3];
        clump(...at(s,mid-row*(.053+.062*random())),.118+.073*(1-peak)+.058*random(),random()<.58?tint:null);
      }
    }
  }

  // Staves bow out between the hoops. Keep the widest point inside
  // the end of the front bed, clear of the diagonal boardwalk approach.
  const u=-2.425,d=4.595,[x,,z]=p(u,0,d);
  // The patio photograph puts the lip a little below the trough cap.
  // Keep the belly inside the original collision strip.
  const rim=.645, fill=rim-.026;
  const profile=[[.145,.198],[.215,.217],[.33,.239],[.436,.243],[.55,.239],[rim,.228]];
  const lip=profile.at(-1)[1];
  const ring=r=>Array.from({length:20},(_,i)=>{
    const a=i*Math.PI/10;
    return [u+r*Math.cos(a),d+r*Math.sin(a)];
  });
  shade.cast(ring(lip).map(pt=>project(pt,rim-deck)),6,.29);
  shade.contact(u+.095,d-.065,.39,.33,.46);
  shade.contact(u,d,.298,.298,.78);
  shade.contact(u,d,.213,.213,.98);
  const brass=solid('#665b41',.46);
  brass.emissive.set('#4e402d');
  // The shadow of the short plinth joins the barrel to the deck.
  shade.cast(ring(.194),3,.72);
  turned(batch,iron,x,z,[[deck,.182],[.102,.186],[.11,.194],[.145,.194],[.153,.198]],24);
  turned(batch,soil,x,z,[...profile.slice(0,-1).map(([y,r])=>[y,r-.004]),[fill,.22],[fill,0]],24);
  // Map each stave along the grain independently so the texture
  // doesn't pinch on the quarter turns or run across the hoop seats.
  const uv=[];
  batch.surfaceUVs??=new Map();
  batch.surfaceUVs.set(oak,uv);
  // Keep all 24 stave edges on the same radial axes as the turned hoops.
  const edge=(s,r,y)=>[x+r*Math.cos(s),y,z+r*Math.sin(s)];
  for(let i=0;i<24;i++){
    const a=i*Math.PI/12,b=a+Math.PI/12-.006;
    const left=.014+(i*7%11)*.054,right=left+.052;
    const stave=(lo,r,hi,R,v0=lo,v1=hi)=>{
      batch.quad(oak,edge(a,r,lo),edge(a,R,hi),edge(b,R,hi),edge(b,r,lo));
      uv.push(left,v0,left,v1,right,v1,left,v0,right,v1,right,v0);
    };
    for(let j=1;j<profile.length;j++)stave(...profile[j-1],...profile[j]);
    stave(rim,lip,rim,lip-.018,rim,rim+.018);
    stave(rim,lip-.018,fill,lip-.018);
  }
  // Interpolate the hoop seats on the same stave sections.
  const radius=y=>{
    const j=profile.findIndex(([h])=>h>=y);
    const [lo,r]=profile[j-1],[hi,R]=profile[j];
    return THREE.MathUtils.lerp(r,R,(y-lo)/(hi-lo));
  };
  for(const [lo,hi] of [[.146,.181],[.219,.249],[.295,.328],[rim-.049,rim-.012]]){
    const a=radius(lo),b=radius(hi);
    turned(batch,brass,x,z,[[lo,a-.003],[lo+.005,a+.005],[hi-.004,b+.005]],24);
    turned(batch,edgeMetal,x,z,[[hi-.004,b+.005],[hi,b-.002]],24);
  }
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6;
    clump(u+.123*Math.cos(a),d+.123*Math.sin(a),.113+.032*random(),null,fill);
    for(let k=0;k<2;k++){
      const turn=a+.18*k;
      plants.sprig(u+.14*Math.cos(turn),d+.14*Math.sin(turn),turn,.096,.094,.049,
        null,k===0?foliage[0]:lime,.058+.033*Math.sin(a*3+k),fill);
    }
  }
  for(let j=0;j<28;j++){
    const angle=j*2.4;
    plants.sprig(u,d,angle,.035+j*.004,.163-j*.002,.067,null,lime,0,fill);
  }
  clump(u+.053,d-.074,.212,flowers[1],fill);
  plants.finish(parent,'Pier Market patio flowers');
  shade.finish();
}
