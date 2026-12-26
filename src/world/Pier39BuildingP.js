import * as THREE from 'three';
import {beam,finishPierTimber} from './WaterfrontFixtures.js';
import {pier39Courses} from './Pier39WestEntrance.js';

// Building P, OSM 128240146. The view from the crossbridge towards
// the cafe shows an open timber gable, pale fascia and blue counter.
// Roof pitches, shop divisions, setbacks and unseen returns are estimates.
// The lower fronts stay on the surveyed line. Only the upper storey
// steps back to make room for the covered gallery.
const deck=3.53,eave=6.45;
function roof(batch,f,index,m){
  const p=(x,y,d)=>f.point(x,y,d),n=f.length;
  const {shingle,cream,beamWood,siding}=m;
  // Separate short ridge runs at the changes in the building line.
  // The transverse roof spans the projecting bay opposite the cafe.
  const cross=index===15;
  const front=index===10?2.98:index===12?1.42:1.18;
  const rear=index===10?-12.50:index===15?-16.18:-14.10;
  const peak=cross?8.94:index===12?7.87:8.24;
  const apex=cross?n/2:(front+rear)/2;
  const at=cross ? (u,h,d)=>p(u,h,d) : (u,h,d)=>p(d,h,u);
  const ends=cross?[rear,front]:[0,index===17?n+1.08:n];
  const [start,end]=ends;
  const ridge=d=>at(apex,peak,d);
  for(const side of cross?[0,n]:[rear,front]){
    const edge=d=>at(side,eave,d);
    const under=d=>at(side,eave-.17,d);
    batch.quad(shingle,edge(start),edge(end),ridge(end),ridge(start));
    batch.quad(cream,under(start),under(end),edge(end),edge(start));
    batch.quad(beamWood,under(start),under(end),at(apex,peak-.17,end),at(apex,peak-.17,start));
    for(const d of ends){
      beam(batch,cream,edge(d),ridge(d),.16);
      beam(batch,beamWood,under(d),at(apex,peak-.17,d),.15);
    }
    beam(batch,cream,edge(start),edge(end),.095);
  }
  beam(batch,shingle,ridge(start),ridge(end),.16);
  if(cross){
    for(const d of [rear,-1.18]){
      batch.triangle(siding,p(0,eave,d),p(n,eave,d),ridge(d));
    }
    // Recess the triangular wall behind the open truss, leaving the
    // rafters and tie visible from the opposite end of the boardwalk.
    const d=front-.20;
    f.box(beamWood,0,n,eave-.24,eave,d+.03,d+.15);
    beam(batch,beamWood,p(apex,eave,d),ridge(d),.18);
    for(const x of [0,n])beam(batch,beamWood,p(x,eave,d),p((x+apex)/2,eave+1.08,d),.16);
  }else{
    for(const x of [0,n]){
      batch.triangle(siding,p(x,eave,rear),p(x,eave,front),ridge(x));
    }
  }
}

// Low-contrast display silhouettes and pools of warm light behind the
// reflections. One continuous unlettered strip wraps the shop corners.
function shopGlass(glass,axis){
  const strip=document.createElement('canvas');
  strip.width=768;strip.height=256;
  const ctx=strip.getContext('2d');
  ctx.fillStyle='#1f1816';ctx.fillRect(0,0,768,256);
  for(let bay=0;bay<6;bay++){
    const x=bay*128;
    const glow=ctx.createRadialGradient(x+64,54,8,x+64,54,112);
    glow.addColorStop(0,bay%3===1?'#ab7851':'#78533a');
    glow.addColorStop(1,'#211b19');
    ctx.fillStyle=glow;ctx.fillRect(x,0,128,256);
    ctx.fillStyle='#efcf9d';ctx.fillRect(x+37,58,54,3);
    if(bay===1||bay===4)continue;
    for(const y of [113,147,181]){
      for(let j=0;j<9;j++){
        const t=Math.sin(740*bay+73*j+y);
        ctx.fillStyle=t>.63?'#79513b':t<-.44?'#475052':'#392a22';
        ctx.fillRect(x+10+j*12,y,8+3*t,-14-9*t);
      }
      ctx.fillStyle='#231914';ctx.fillRect(x+4,y,120,6);
    }
  }
  const map=new THREE.CanvasTexture(strip);
  map.wrapS=map.wrapT=THREE.RepeatWrapping;
  map.colorSpace=THREE.SRGBColorSpace;
  map.repeat.set(1/14,1/deck);
  const panes=glass.clone();
  panes.reflectivity=.18;
  panes.color.set('#241e1a');
  panes.emissive.set('#ccbbab');
  panes.map=panes.emissiveMap=map;
  panes.userData={wallTiling:true,wallBasis:[axis.tx-axis.tz,axis.tz+axis.tx]};
  return panes;
}

function shop(f,a,b,base,top,setback,paint,m,door=false){
  const {glass,beamWood,cream}=m;
  const d=-setback,lo=base+(door ? .06 : .39),head=top-.42;
  f.box(paint,a,b,base,lo,d-.22,d);
  f.box(paint,a,b,head,top,d-.22,d);
  for(const x of [a,b-.15])f.box(paint,x,x+.15,lo,head,d-.22,d);
  f.panel(glass,a+.14,b-.14,lo,head,d-.17);
  f.box(cream,a+.08,b-.08,lo-.055,lo+.035,d-.20,d+.024);
  const panes=door?2:3;
  for(let j=1;j<panes;j++){
    const u=a+.15+(b-a-.30)*j/panes;
    f.box(beamWood,u-.033,u+.033,lo,head,d-.19,d-.055);
  }
  f.box(beamWood,a+.14,b-.14,head-.46,head-.39,d-.19,d-.05);
  if(!door)f.box(cream,a+.15,b-.15,lo+.07,lo+.12,d-.18,d-.09);
}

// A recessed counter with angled returns and vertical boards across
// its blue apron. All three faces sit inside the original shop line.
function counter(batch,f,m){
  const {blue,beamWood,cream,glass}=m,n=f.length;
  const path=[[.17,-.44],[.86,0],[n-.86,0],[n-.17,-.44]];
  f.panel(beamWood,0,n,.05,3.32,-1.04);
  f.panel(glass,.17,n-.17,1.11,2.62,-.99);
  for(const h of [1.48,2.30])f.box(beamWood,.17,n-.17,h,h+.085,-1,-.75);
  for(let j=0;j<4;j++){
    const x=n*(j+.5)/4;
    f.box(cream,x-.79,x+.79,2.50,2.56,-1,-.92);
  }
  for(const x of [0,n-.18])f.box(beamWood,x,x+.18,.05,3.27,-1.10,0);
  for(let i=1;i<path.length;i++){
    const [a,d]=path[i-1],[b,e]=path[i];
    const panel=(mat,lo,hi,offset)=>{
      batch.quad(mat,f.point(a,lo,d+offset),f.point(b,lo,e+offset),
        f.point(b,hi,e+offset),f.point(a,hi,d+offset));
    };
    panel(blue,.048,1.08,-.04);
    panel(beamWood,.05,.17,-.032);
    panel(cream,1.04,1.12,0);
    batch.quad(beamWood,f.point(a,1.12,d),f.point(b,1.12,e),
      f.point(b,1.12,-1.04),f.point(a,1.12,-1.04));
    const count=Math.ceil((b-a)/.18);
    for(let j=0;j<count;j++){
      const u=a+(b-a)*j/count,v=d+(e-d)*j/count;
      f.box(blue,u,u+.023,.17,1.04,v-.066,v-.018);
    }
  }
  for(let i=0;i<=4;i++){
    const x=.16+i*(n-.32)/4;
    f.box(beamWood,x-.078,x+.078,1.12,3.22,-.62,-.42);
  }
  f.box(blue,.18,n-.18,2.59,3.25,-.55,-.01);
  batch.quad(blue,f.point(.16,2.95,0),f.point(n-.16,2.95,0),
    f.point(n-.16,2.65,.74),f.point(.16,2.65,.74));
  f.panel(blue,.16,n-.16,2.51,2.65,.74);
}

// Follow the outer corners of the projecting shop and return around
// the end wall. The gap aligns with the existing cafe bridge at 3.53 m.
// Its 1.84 m width and endpoint are projected into the first facade.
function gallery(batch,axis,wall,xy,ring,rail,timber,beamWood){
  const edge=(i,along,out)=>{
    const [x,z]=xy(ring[i]);
    return [x+along*axis.tx-out*axis.tz,z+along*axis.tz+out*axis.tx];
  };
  const a=edge(10,0,2.78),b=edge(13,-.87,1.21);
  const path=[a,b,edge(15,-.87,.87),edge(16,.87,.87),edge(17,.87,.87),
    edge(18,.87,.87),edge(0,.87,0)];
  const outline=[...ring.slice(10).map(xy),xy(ring[0]),...path.toReversed()];
  batch.floor(timber,outline,deck);
  batch.floor(beamWood,outline,3.22);
  const spans=[[a,edge(10,7.46,2.78)],[edge(10,9.30,2.78),b]];
  for(let i=1;i<path.length-1;i++)spans.push([path[i],path[i+1]]);
  spans.push([xy(ring[10]),a],[path.at(-1),xy(ring[0])]);
  for(const [start,end] of spans){
    const f=wall(start,end);
    f.box(beamWood,0,f.length,3.17,deck,-.075,.045);
    rail(f,0,f.length,deck,0,timber,beamWood,1.12);
  }
}

// The boardwalk already has a wear gradient. Modulate it only along
// the foot of this gallery, using the same frame as the mapped steps.
function shadeGallery(boards,axis){
  const compile=boards.onBeforeCompile;
  boards.onBeforeCompile=(shader,renderer)=>{
    compile.call(boards,shader,renderer);
    shader.uniforms.galleryOrigin={value:axis.origin};
    shader.uniforms.galleryAxis={value:[axis.tx,axis.tz]};
    shader.vertexShader='uniform vec2 galleryOrigin, galleryAxis; varying vec2 galleryPosition;\n'
      +shader.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        vec2 q=position.xz-galleryOrigin;
        galleryPosition=vec2(dot(q,galleryAxis),dot(q,vec2(-galleryAxis.y,galleryAxis.x)));
      `);
    shader.fragmentShader='varying vec2 galleryPosition;\n'
      +shader.fragmentShader.replace('#include <opaque_fragment>',`
        float u=galleryPosition.x,d=galleryPosition.y;
        float edge=max(d-3.68,max(23.-u,u-32.77));
        edge=min(edge,min(max(d-1.6,10.14-u),d));
        float cover=1.-smoothstep(0.,2.15,edge);
        outgoingLight*=1.-.53*cover*smoothstep(-.4,.3,u)*(1.-smoothstep(49.2,50.,u));
        #include <opaque_fragment>`);
  };
}

export function buildPier39BuildingP(batch,wall,xy,solid,ring,glass,cream,rail,boards){
  const face=i=>wall(xy(ring[i]),xy(ring[(i+1)%ring.length]));
  const axis=face(10);
  const shingle=pier39Courses(solid,axis,true),siding=pier39Courses(solid,axis,false,true);
  siding.color.set('#a79983');siding.emissive.set('#736657');
  const timber=solid('#ae8968'),beamWood=solid('#745241');
  finishPierTimber(axis,timber,beamWood);
  const blue=solid('#399bad'),ochre=solid('#da913e'),oxide=solid('#a64434');
  blue.emissive.set('#225d70');ochre.emissive.set('#77401c');oxide.emissive.set('#542621');
  const m={glass:shopGlass(glass,axis),cream,shingle,siding,beamWood,blue};
  gallery(batch,axis,wall,xy,ring,rail,timber,beamWood);
  shadeGallery(boards,axis);
  batch.floor(shingle,ring.map(xy),eave-.03);
  for(let i=0;i<10;i++){
    const f=face(i);
    f.panel(siding,0,f.length,.048,eave);
  }
  // Continue the finish around the short returns, including the two
  // collinear survey segments at the north end of the projecting bay.
  for(const i of [11,13,14,16]){
    const f=face(i);
    f.panel(siding,0,f.length,.048,eave);
    f.box(beamWood,0,f.length,3.16,deck,-.07,.04);
  }
  for(const [i,bays,paint] of [[10,3,ochre],[12,4,oxide],[15,3,blue],[17,5,oxide],[18,4,siding]]){
    const f=face(i),n=f.length,w=n/bays,depth=i===10?2.78:i===12?1.21:.87;
    if(i!==18)roof(batch,f,i,m);
    const inset=i===15?1.18:.93;
    // Extend the upper deck back to the recessed glazing, with a
    // continuous soffit and solid jambs closing the reveal at each end.
    f.box(beamWood,0,n,3.17,deck,-inset-.24,0);
    for(const x of [0,n-.14])f.box(siding,x,x+.14,deck-.04,eave,-inset-.24,0);
    if(i===15)counter(batch,f,m);
    for(let j=0;j<bays;j++){
      const a=j*w,b=a+w;
      if(i!==15)shop(f,a,b,.05,3.19,0,j===1?timber:paint,m,j===1);
      shop(f,a,b,deck,eave,inset,timber,m,j===1);
      f.box(beamWood,a,b,5.96,6.31,-inset+.01,depth-.08);
      if(i===12||i===15)f.box(i===12?siding:timber,a,b,5.98,6.27,depth-.08,depth);
      if(i===15)continue;
      const fabric=i===10||i===12 ? ochre : i===17 ? oxide : blue;
      const l=a+.19,r=b-.19;
      batch.quad(fabric,f.point(l,2.97,0),f.point(r,2.97,0),
        f.point(r,2.64,.68),f.point(l,2.64,.68));
      f.panel(fabric,l,r,2.52,2.64,.68);
    }
    for(let j=0;j<=bays;j++){
      const x=.09+(n-.18)*j/bays;
      f.box(beamWood,x-.082,x+.082,deck,eave-.10,depth-.24,depth-.07);
      if(i!==15)beam(batch,beamWood,f.point(x,2.44,0),f.point(x,3.23,depth-.08),.14);
    }
  }
}
