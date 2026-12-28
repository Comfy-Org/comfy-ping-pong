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
  const wood=solid('#d6cbb8'),cap=solid('#f0e7ce'),oak=solid('#edac4e');
  finishPierTimber(f,wood,cap,oak);
  // The timber atlas has six grain samples and three end cuts in a
  // 3 × 3 grid. Stay inside one sample along each rail or stave.
  const grain=wood.map.clone();
  grain.repeat.set(1,1);
  batch.surfaceUVs??=new Map();
  for(const mat of [wood,cap,oak]){
    mat.map=mat.emissiveMap=grain;
    batch.surfaceUVs.set(mat,[]);
  }
  // Wrap a continuous strip around each mitred rail. Along the short
  // ends use a shorter grain sample so the boards have similar scale.
  function rail(mat,l,r,start,end,offset,height,index){
    batch.quad(mat,l,r,end,start);
    const length=Math.hypot(l[0]-r[0],l[2]-r[2]);
    const a=(index%2)/3+.023+.042*(index%4)+offset*.54, b=a+height*.54;
    const v=(index%3)/3+.013, w=v+Math.min(.306,length*.22);
    batch.surfaceUVs.get(mat).push(a,v,a,w,b,w,a,v,b,w,b,v);
  }
  wood.emissive.set('#ddcdb5');cap.emissive.set('#fff4d9');oak.emissive.set('#da9135');
  const iron=solid('#696b54',.53),soil=solid('#37281e');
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
      // The fascia, narrow reveal and cap turn together at each mitre.
      const rim=(inset,y)=>[
        point(a+inset,y,near+inset),point(b-inset,y,near+inset),
        point(b-inset,y,far-inset),point(a+inset,y,far-inset)];
      const board=(mat,section)=>{
        let [inset,y]=section[0],last=rim(inset,y),distance=0;
        for(const [nextInset,h] of section.slice(1)){
          const next=rim(nextInset,h);
          const width=Math.hypot(nextInset-inset,h-y);
          for(let i=0;i<4;i++){
            const j=(i+1)%4;
            rail(mat,last[i],last[j],next[i],next[j],distance,width,i+k+(side?2:0));
          }
          last=next;distance+=width;inset=nextInset;y=h;
        }
      };
      box(iron,a+.034,b-.034,.50,.512,near+.036,far-.036);
      box(iron,a+.027,b-.027,.512,.53,near+.022,far-.022);
      board(wood,[[.028,.53],[.024,.534],[.024,.639],[.027,.642]]);
      board(cap,[[.027,.642],[.015,.642],[.015,.654],[.02,.654]]);
      box(soil,a+.02,b-.02,.654,.666,near+.020,far-.020);
      box(iron,a+.012,b-.012,.666,.674,near+.013,far-.013);
      box(edgeMetal,a+.011,b-.011,.674,.68,near+.012,far-.012);
      box(soil,a+.027,b-.027,.68,.732,near+.027,far-.027);
      board(cap,[[.013,.68],[.005,.689],[.005,.749],[0,.753],[0,.762],
        [.006,.768],[.044,.768],[.05,.762],[.05,.724]]);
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
          const edge=t-sign*.032;
          // Use the full width of each diagonal footprint. The old
          // strip nearly disappeared when viewed along the return.
          const foot=at(s,t),head=project(at(s,edge),.513-deck);
          const axis=Math.atan2(head[1]-foot[1],head[0]-foot[0]);
          const flank=([u,d],r)=>[u-r*Math.sin(axis),d+r*Math.cos(axis)];
          shade.cast([flank(foot,-.032),flank(head,-.032),flank(head,.032),flank(foot,.032)],3,.40);
          // Fold the shoe up over each sloping leg, with the mounting
          // tab and pin seated against the lower timber course.
          const pad=t-sign*.011;
          box(soil,s-.036,s+.036,deck,deck+.009,pad-.041,pad+.041);
          box(iron,s-.029,s+.029,deck+.034,deck+.075,t-.025,t+.025);
          box(edgeMetal,s-.03,s+.03,deck+.072,deck+.079,t-.026,t+.026);
          const face=mid+sign*((far-near)/2-.021);
          box(iron,s-.026,s+.026,.479,.496,Math.min(face,edge),Math.max(face,edge));
          box(iron,s-.026,s+.026,.482,.608,face-.009,face+.009);
          // Bevel the rim of each through-bolt against its mounting tab.
          const bolt=(angle,r,offset)=>point(s+r*Math.cos(angle),.578+r*Math.sin(angle),face+sign*offset);
          const center=bolt(0,0,.016);
          for(let n=0;n<8;n++){
            const l=n*Math.PI/4,r=(n+1)*Math.PI/4;
            batch.quad(edgeMetal,bolt(l,.013,.009),bolt(r,.013,.009),bolt(r,.008,.016),bolt(l,.008,.016));
            batch.triangle(iron,center,bolt(l,.008,.016),bolt(r,.008,.016));
          }
          // Fold a light edge along the outer face of each strap.
          // The leg leans inward to meet the underside of the head
          // rail, leaving the deck visible through the open trestle.
          const leg=(y,c)=>[[-.025,-.02],[-.025,.017],[-.021,.021],
            [.021,.021],[.025,.017],[.025,-.02]].map(([offset,r])=>point(s+offset,y,c+sign*r));
          const lower=leg(deck+.071,t),upper=leg(.513,edge);
          for(let i=0;i<lower.length;i++){
            const j=(i+1)%lower.length;
            batch.quad(i===1||i===3?edgeMetal:iron,lower[i],lower[j],upper[j],upper[i]);
          }
          // Short gussets support the head rail, tucked behind the fascia.
          beam(batch,iron,point(s,.392,t-sign*.043),point(s,.506,t-sign*.154),.026);
          shadow(s,pad,.113,.106,.72);
          shadow(s,pad,.065,.072,.95);
        }
      }
      // Low, bright cascades interrupt the line of taller bedding plants
      // on the walk side. Vary the spacing along the long and return rows.
      const phase=Math.sin(4.1*a+near);
      const cascades=phase>.25 ? [.23,.67+.11*phase] : [.44+.23*phase];
      const outer=side?near:far,dir=side?-1:1;
      for(const frac of cascades){
        const angle=side?Math.PI:Math.PI/2;
        const center=a+(b-a)*frac;
        // White and pink heads spread along the cap in the patio
        // photo. Let the longest sprays fall between the iron straps.
        for(let j=0;j<19;j++){
          const offset=j/18-.5,fan=1-3*offset*offset;
          const s=center+.36*offset;
          const [u,d]=at(s,outer-dir*.084);
          const turn=angle-dir*offset*.91+.29*Math.sin(j*2.4);
          const trail=fan*(.62+.38*Math.cos(2.4*j+frac*9));
          const tint=phase>0 && j%4 ? flowers[3] : flowers[2];
          plants.sprig(u,d,turn,.144+.043*trail,.104+.021*Math.sin(j),.049,
            null,j%2?lime:foliage[1],.077+.133*trail);
          if(j%3===1){
            plants.sprig(u,d,turn,.115+.048*trail,.14,.042,tint,foliage[0],.17*trail);
            plants.sprig(u,d,turn+.22,.125+.035*trail,.11,.032,tint,foliage[1],.044+.147*trail);
          }
          // Break up the hard shadow of the timber edge directly below
          // each overhang. Project into deck space on both runs.
          const foot=project(at(s,outer+dir*(.046+.046*trail)),.76-deck-.12*trail);
          shade.contact(...foot,.093,.083,.18*fan);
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
  // The barrel in both patio photographs is about as high as it is
  // wide. Keep the hoops within the original 49 cm corner strip.
  const rim=.588,fill=rim-.026;
  const profile=[[.147,.206],[.214,.226],[.33,.239],[.418,.244],[.53,.239],[rim,.235]];
  const lip=profile.at(-1)[1];
  // Project the curved silhouette onto the same planks as the runners.
  // Join the two half circles at the tangents instead of leaving a gap
  // between the high rim shadow and the small footprint under the base.
  const arc=(start,r,h)=>Array.from({length:17},(_,i)=>{
    const a=start+i*Math.PI/16;
    return project([u+r*Math.cos(a),d+r*Math.sin(a)],h);
  });
  const [dx,dz]=project([0,0],1),angle=Math.atan2(dz,dx)-Math.PI/2;
  shade.cast([...arc(angle,lip,rim-deck),...arc(angle+Math.PI,.205,.147-deck)],5,.38);
  shade.contact(u+.075,d-.054,.39,.35,.54);
  shade.contact(u,d,.312,.312,.85);
  shade.cast([...arc(0,.19,0),...arc(Math.PI,.19,0)],2,.84);
  const brass=solid('#896331',.51);
  brass.emissive.set('#5f4320');
  // Recess the foot under the projecting bottom hoop. A folded edge
  // catches daylight while the narrow space below stays in shade.
  turned(batch,soil,x,z,[[deck,.174],[.104,.177],[.11,.193],[.148,.202]],24);
  turned(batch,iron,x,z,[[.108,.195],[.118,.205],[.142,.208],[.148,.206]],24);
  turned(batch,soil,x,z,[...profile.slice(0,-1).map(([y,r])=>[y,r-.004]),[fill,.22],[fill,0]],24);
  // Map each stave along the grain independently so the texture
  // doesn't pinch on the quarter turns or run across the hoop seats.
  const uv=batch.surfaceUVs.get(oak);
  // Keep all 24 stave edges on the same radial axes as the turned hoops.
  const edge=(s,r,y)=>[x+r*Math.cos(s),y,z+r*Math.sin(s)];
  for(let i=0;i<24;i++){
    const a=i*Math.PI/12,b=a+Math.PI/12-.003;
    const left=(i%2)/3+.018+(i*7%11)*.025,right=left+.044;
    const grainY=y=>(i%3)/3+.014+(y-.145)*.65;
    const stave=(lo,r,hi,R,v0=lo,v1=hi)=>{
      batch.quad(oak,edge(a,r,lo),edge(a,R,hi),edge(b,R,hi),edge(b,r,lo));
      v0=grainY(v0);v1=grainY(v1);
      uv.push(left,v0,left,v1,right,v1,left,v0,right,v1,right,v0);
    };
    for(let j=1;j<profile.length;j++){
      const [lo,r]=profile[j-1],[hi,R]=profile[j];
      stave(lo,r,hi,R);
      // Close the joint down to the backing between adjacent staves.
      batch.quad(soil,edge(b,r,lo),edge(b,R,hi),edge(b+.003,R,hi),edge(b+.003,r,lo));
    }
    const crown=rim+.004+.002*Math.sin(i*7);
    stave(rim,lip,crown,lip-.004);
    stave(crown,lip-.004,crown,lip-.017,crown,crown+.013);
    stave(crown,lip-.017,rim-.002,lip-.021);
    stave(rim-.002,lip-.021,fill,lip-.021);
  }
  // Interpolate the hoop seats on the same stave sections.
  const radius=y=>{
    const j=profile.findIndex(([h])=>h>=y);
    const [lo,r]=profile[j-1],[hi,R]=profile[j];
    return THREE.MathUtils.lerp(r,R,(y-lo)/(hi-lo));
  };
  for(const [lo,hi] of [[.148,.18],[.213,.238],[.282,.314],[rim-.043,rim-.009]]){
    const a=radius(lo),b=radius(hi);
    turned(batch,soil,x,z,[[lo,a-.001],[lo+.003,a+.005]],24);
    turned(batch,brass,x,z,[[lo+.003,a+.005],[hi-.003,b+.005]],24);
    turned(batch,edgeMetal,x,z,[[hi-.003,b+.005],[hi,b-.001]],24);
  }
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6;
    clump(u+.123*Math.cos(a),d+.123*Math.sin(a),.096+.028*random(),null,fill);
    for(let k=0;k<2;k++){
      const turn=a+.18*k;
      plants.sprig(u+.14*Math.cos(turn),d+.14*Math.sin(turn),turn,.113,.094,.046,
        null,k===0?foliage[0]:lime,.093+.035*Math.sin(a*3+k),fill);
    }
  }
  for(let j=0;j<28;j++){
    const angle=j*2.4;
    plants.sprig(u,d,angle,.035+j*.004,.163-j*.002,.067,null,lime,0,fill);
  }
  // Loose sprays of pink and cream at the front of the barrel. Start
  // each stem inside the rim and roll the tips out above the lip.
  for(const [angle,petal] of [[2.1,3],[2.8,2],[.7,3],[4.3,1]]){
    for(let j=0;j<12;j++){
      const turn=angle+.46*Math.sin(2.4*j),outer=j/11;
      const a=u+.128*Math.cos(turn),b=d+.128*Math.sin(turn);
      plants.sprig(a,b,turn,.024+.075*outer,.143-.049*outer+.022*Math.sin(j*4),
        .032,flowers[petal],foliage[j%4],0,fill);
    }
  }
  clump(u+.053,d-.074,.203,flowers[1],fill);
  plants.finish(parent,'Pier Market patio flowers');
  shade.finish();
}
