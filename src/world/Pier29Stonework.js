import { CanvasTexture, TextureLoader, RepeatWrapping, SRGBColorSpace } from 'three';
import { RoomReflectionProbe } from './RoomReflectionProbe.js';
import { archedBay } from './PierOne.js';
import { corniceMoulding } from './PierBulkhead.js';
import { northPointArchStones, northPointEntrancePier } from './Pier31Facade.js';

// Zach Bruce's frontal photograph and the pedestrian-door street view show
// lightly scored stucco, pale arch blocks and a continuous dentilled cornice.
// Profiles and projections below are photo estimates in metres.
export function pier29Finishes(shared,solid){
  const stucco=shared.stucco.clone();
  // Retain the facade's metre-scaled scoring, with the low contrast of the
  // pale finish between the arch and the two recessed shoulder windows.
  const source=stucco.map.image, canvas=document.createElement('canvas');
  canvas.width=source.width;canvas.height=source.height;
  const ctx=canvas.getContext('2d');
  ctx.drawImage(source,0,0);ctx.fillStyle='rgba(246,245,241,.60)';
  ctx.fillRect(0,0,canvas.width,canvas.height);
  const finishMap=new CanvasTexture(canvas), original=shared.stucco.map;
  finishMap.colorSpace=original.colorSpace;finishMap.wrapS=original.wrapS;finishMap.wrapT=original.wrapT;
  finishMap.repeat.copy(original.repeat);finishMap.anisotropy=original.anisotropy;
  stucco.map=finishMap;stucco.emissiveMap=finishMap;
  stucco.color.set('#e0e3e8');stucco.emissive.set('#bcc7d4');stucco.emissiveIntensity=.31;
  function mineral(color){
    const mat=solid(color,.91);
    mat.emissive.set('#b4b9c0');mat.emissiveIntensity=.27;
    return mat;
  }
  const stone=mineral('#e7e8e8'), edge=mineral('#cad0d2'), joint=mineral('#989a9b');
  return {...shared,stucco,trim:stone,stone,edge,joint,
    archTones:[stone,mineral('#e1e3e4'),stone,mineral('#eaebea'),mineral('#e5e6e5')]};
}

// The CAST view shows a cool, shaded head over warmer paired curtains.
// Bake the slat rolls and edge falloff in wall coordinates so they filter
// down to a continuous surface across the tracks. One repeat per truck bay.
function shutterFinish(w, metal, left, width, portal) {
  const canvas=document.createElement('canvas');
  canvas.width=512;
  canvas.height=1024;
  const ctx=canvas.getContext('2d');
  const height=portal?11.1:8.53;
  ctx.scale(canvas.width/width,-canvas.height/height);
  ctx.translate(width/2,-height);
  // Reflected pavement light falls off towards the recessed head.
  // Keep each moving leaf continuous, with a darker fixed transom.
  const zinc=ctx.createLinearGradient(0,0,0,portal?6.05:height);
  zinc.addColorStop(0,portal?'#797776':'#726f6a');
  zinc.addColorStop(.23,portal?'#787776':'#73706d');
  zinc.addColorStop(.76,portal?'#65656a':'#595753');
  zinc.addColorStop(1,'#373536');
  ctx.fillStyle=zinc;
  ctx.fillRect(-width/2,0,width,height);
  if(portal){
    const transom=ctx.createLinearGradient(0,6.05,0,9.75);
    transom.addColorStop(0,'#3b3939');
    transom.addColorStop(.13,'#484957');
    transom.addColorStop(.58,'#282c39');
    transom.addColorStop(1,'#242631');
    ctx.fillStyle=transom;
    ctx.fillRect(-width/2,6.05,width,height-6.05);
  }
  // A broad vertical roll in each leaf, then the horizontal steel ribs.
  const leaves=portal?2:1;
  for(let i=0;i<leaves;i++){
    const x=width*(i/leaves-.5),span=width/leaves;
    const roll=ctx.createLinearGradient(x,0,x+span,0);
    roll.addColorStop(0,'rgba(21,20,24,.47)');
    roll.addColorStop(.32,'rgba(224,221,212,.06)');
    roll.addColorStop(.82,'rgba(140,136,129,.03)');
    roll.addColorStop(1,'rgba(21,20,24,.41)');
    ctx.fillStyle=roll;
    ctx.fillRect(x,0,span,portal?6.05:height);
  }
  // Rolled galvanized curtains. Shade the crown, flat pan and folded
  // underside of each slat before filtering the entire run at distance.
  // Keep broad reflections continuous across the rolls.
  const pitch=.103;
  for(let y=0;y<height;y+=pitch){
    const rib=ctx.createLinearGradient(0,y,0,y+pitch);
    rib.addColorStop(0,'rgba(13,16,23,.58)');
    rib.addColorStop(.16,'rgba(25,29,37,.28)');
    rib.addColorStop(.27,portal&&y>=6.05?'rgba(230,226,215,.045)':'rgba(230,226,215,.13)');
    rib.addColorStop(.64,'rgba(199,203,211,.016)');
    rib.addColorStop(1,'rgba(24,28,33,.16)');
    ctx.fillStyle=rib;
    ctx.fillRect(-width/2,y,width,pitch);
  }
  const shade=(gradient,alpha)=>{
    gradient.addColorStop(0,'rgba(19,16,17,0)');
    gradient.addColorStop(.68,'rgba(19,16,17,'+alpha*.38+')');
    gradient.addColorStop(1,'rgba(19,16,17,'+alpha+')');
    ctx.fillStyle=gradient;
    ctx.fillRect(-width/2,0,width,height);
  };
  const half=portal?5.23:width/2-.68;
  for(const edge of [-half,half])
    shade(ctx.createLinearGradient(edge*.75,0,edge,0),.52);
  shade(ctx.createLinearGradient(0,.65,0,0),.36);
  if(portal){
    ctx.save();
    ctx.beginPath();ctx.rect(-width/2,6.05,width,height);ctx.clip();
    // The recessed leaf follows the flatter rear ellipse. Offset the
    // cast shadow onto the right-hand return, below the steel seat.
    shade(ctx.createRadialGradient(-.72,4.85,2.04,-.50,4.85,5.07),.88);
    ctx.restore();
    ctx.save();
    ctx.beginPath();ctx.rect(-width/2,0,width,6.05);ctx.clip();
    shade(ctx.createLinearGradient(0,5.44,0,6.05),.39);
    // The splayed reveal shades most of the right curtain in the
    // frontal photograph. Let daylight reach the far foot of that leaf.
    const reveal=ctx.createLinearGradient(-.55,0,.65,.13);
    reveal.addColorStop(0,'rgba(201,198,194,.038)');
    reveal.addColorStop(.48,'rgba(167,166,161,.034)');
    reveal.addColorStop(.60,'rgba(39,39,52,.19)');
    reveal.addColorStop(1,'rgba(23,23,34,.29)');
    ctx.fillStyle=reveal;
    ctx.fillRect(-width/2,0,width,6.05);
    // Rolled ends darken beside the centre channel. Use the pitch of
    // the slats so the reflection stays continuous across both leaves.
    for(let y=0;y<6.05;y+=pitch){
      const run=.16+.19*(.5+.5*Math.sin(y*63))+.07*Math.cos(y*11);
      const edge=ctx.createLinearGradient(.1,y,run+.14,y);
      edge.addColorStop(0,'rgba(13,17,28,.49)');
      edge.addColorStop(1,'rgba(17,21,24,0)');
      ctx.fillStyle=edge;
      ctx.fillRect(.1,y,run+.04,pitch*.77);
    }
    ctx.restore();
  }else{
    // The deeper guide channels and folded head shelter the upper
    // curtain. Keep the wide reflections visible across the tracks.
    shade(ctx.createLinearGradient(0,5.10,0,7.88),.73);
    shade(ctx.createLinearGradient(0,1.08,0,.18),.41);
    for(const sign of [-1,1]){
      const edge=sign*(half-.16);
      shade(ctx.createLinearGradient(edge*.64,0,edge,0),.56);
    }
  }
  const mat=metal.clone(), map=new CanvasTexture(canvas);
  map.colorSpace=SRGBColorSpace;
  map.wrapS=RepeatWrapping;
  map.repeat.set(1/width,1/height);
  map.offset.x=-((w.origin[0]*w.tx+w.origin[1]*w.tz+left)/width)%1;
  map.anisotropy=4;
  mat.color.set('#ffffff');
  mat.roughness=.57;
  mat.map=map;
  mat.userData.wallBasis=[w.tx,w.tz];
  mat.userData.wallTiling=true;
  return mat;
}

// Separate street and court captures from the game. The arch is at
// station zero. The other camera faces out from the middle of the return.
export function pier29Glass(w,solid,court=false){
  const probe=new RoomReflectionProbe(court
    ? new URL('./textures/pier-29-court.webp',import.meta.url).href
    : new URL('./textures/pier-29-chestnut.webp',import.meta.url).href,{
    origin:w.origin,axis:[w.tx,w.tz],min:[-96,0,-1.4],max:[82,32,court?42:56],
    capture:court?[10,3.7,1.83]:[0,3.7,1.6],
  });
  // Under the moving reflection, carry the shaded heads and the lighter
  // lower lights across each bank. Map by elevation so the meeting rails
  // coincide on the two wings and the short court return.
  const canvas=document.createElement('canvas');
  canvas.width=256;canvas.height=512;
  const ctx=canvas.getContext('2d');
  const wash=ctx.createLinearGradient(0,canvas.height,0,0);
  for(const [y,c] of [
    [0,'#20252a'],[.94,'#1d2227'],[1.25,'#373939'],[2.58,'#454b4c'],
    [3.35,'#33393e'],[3.58,'#181c21'],[3.69,'#54585b'],[4.36,'#393e45'],
    [4.84,'#14181e'],[6.38,'#1e252a'],[6.56,'#52575a'],[7.22,'#343a3e'],
    [7.39,'#171b20'],[7.46,'#3e4244'],[8.14,'#292c30'],[8.53,'#10151c']
  ])wash.addColorStop(y/9,c);
  ctx.fillStyle=wash;
  ctx.fillRect(0,0,canvas.width,canvas.height);
  for(let i=0;i<canvas.width;i++){
    const a=2*Math.PI*i/canvas.width;
    ctx.fillStyle='rgba(10,16,20,'+(.19+.13*Math.sin(3*a)+.06*Math.cos(7*a))+')';
    ctx.fillRect(i,0,1,canvas.height);
  }
  const map=new CanvasTexture(canvas);
  map.colorSpace=SRGBColorSpace;
  map.wrapS=RepeatWrapping;
  map.repeat.set(1/15,1/9);
  map.anisotropy=4;
  const pane=solid('#ffffff',.4);
  pane.map=map;
  pane.userData={wallTiling:true,wallBasis:[w.tx,w.tz]};
  pane.name=court?'Pier 29 court glazing':'Pier 29 Chestnut glazing';
  return probe.apply(pane,{strength:.32,normalWeight:.21,blur:.78});
}

// The lower bank has a five-light hopper above the fixed section. The
// upper bank has narrower double-hung units with the top sash set back.
// Offsets and the inward swing are estimates from the December street view.
function steelWindow(w,m,a,b,lo,hi,upper,vent,sills){
  const rail=upper?7.39:3.58;
  const back=vent?-.99:-.46;
  w.panel(m.entryShade,a,b,lo,hi,back);
  if(m.splayed){
    // The street photograph shows flush scored surrounds with a bright
    // outer arris and dark steel deep in the opening. Splay the plaster
    // into the reveal, keeping the door opening clear below the sill.
    const section=[[0,.004],[.032,-.048],[.032,-.23],[.048,-.31],[.048,back]];
    const lining=[m.edge,m.sashReveal,m.shadowStone,m.iron];
    for(const side of [-1,1]){
      const point=([inset,d],y)=>w.point((side<0?a:b)-side*inset,y,d);
      for(let i=1;i<section.length;i++){
        const l=section[i-1],r=section[i];
        w.batch.quad(lining[i-1],point(l,lo),point(l,hi),point(r,hi),point(r,lo));
      }
    }
    w.box(m.iron,a,b,hi-.055,hi,back,-.15);
    w.batch.quad(m.shadowStone,w.point(a,hi,.004),w.point(b,hi,.004),
      w.point(b,hi-.055,-.15),w.point(a,hi-.055,-.15));
    for(const [x0,x1] of sills){
      w.batch.quad(m.edge,w.point(x0,lo+.047,back),w.point(x1,lo+.047,back),
        w.point(x1,lo,.014),w.point(x0,lo,.014));
    }
  }else{
    for(const x of [a,b-.048])w.box(m.sashReveal,x,x+.048,lo,hi,back,-.024);
    w.box(m.reveal,a,b,hi-.055,hi,back,-.018);
    for(const [x0,x1] of sills)w.box(m.edge,x0,x1,lo,lo+.047,back,-.024);
  }
  const l=a+.048,r=b-.048;
  function sash(bottom,top,rows,depth,swing){
    const cols=upper?3:5;
    const point=(x,y,d)=>w.point(x,y,depth+d-swing*(y-bottom)/(top-bottom));
    function face(mat,x0,x1,y0,y1,d0,d1=d0){
      w.batch.quad(mat,point(x0,y0,d0),point(x1,y0,d0),point(x1,y1,d1),point(x0,y1,d1));
    }
    // Slight differences in seating break up the image of the tracks
    // across the individual panes. All edges land behind the glazing bars.
    for(let i=0;i<cols;i++){
      const x0=l+(r-l)*i/cols,x1=l+(r-l)*(i+1)/cols;
      for(let j=0;j<rows;j++){
        const y0=bottom+(top-bottom)*j/rows,y1=bottom+(top-bottom)*(j+1)/rows;
        const tilt=.0015*Math.sin(41*x0+13*y0);
        face(m.streetGlass,x0,x1,y0,y1,-tilt,tilt);
      }
    }
    for(let i=0;i<=cols;i++){
      const x=l+(r-l)*i/cols,t=i===0||i===cols ? .052 : .018;
      const left=Math.max(l,x-t),right=Math.min(r,x+t);
      face(m.sash,left,right,bottom,top,.041);
      for(const u of [left,right])
        w.batch.quad(m.frame,point(u,bottom,0),point(u,bottom,.041),point(u,top,.041),point(u,top,0));
    }
    for(let i=0;i<=rows;i++){
      const y=bottom+(top-bottom)*i/rows,t=i===0||i===rows ? .052 : .018;
      const low=Math.max(bottom,y-t),high=Math.min(top,y+t);
      face(m.sash,l,r,low,high,.045);
      face(m.frame,l,r,low,low,0,.045);
      face(m.sashReveal,l,r,high,high,.045,0);
    }
  }
  sash(lo+.047,rail,upper?2:5,-.376,0);
  sash(rail,hi-(vent ? .205 : .055),2,upper?-.421:-.373,vent ? .50 : 0);
  w.box(m.frame,l,r,rail-.063,rail+.064,-.428,-.269);
  w.box(m.sash,l,r,rail-.037,rail+.041,-.269,-.247);
  // Folded head and bottom rail project over the recessed fixed lights.
  w.box(m.sashReveal,l,r,rail+.029,rail+.052,-.27,-.23);
  for(const [x0,x1] of sills)
    w.box(m.sash,x0,x1,lo+.05,lo+.12,-.39,-.28);
}

export function pier29Facade(w,shared,truckStart,truckPitch){
  // Keep the shared Pier 33 finish independent. The lower stone courses
  // and the sheltered strip beneath the cornice read darker along Pier 29.
  const stucco=shared.stucco.clone();
  const canvas=document.createElement('canvas');
  canvas.width=512;canvas.height=768;
  const ctx=canvas.getContext('2d');
  for(let i=0;i<3;i++)ctx.drawImage(shared.stucco.map.image,0,i*256);
  // Uneven limewash across the scored courses. Keep the variation broad
  // enough to read across the tracks and periodic across the wall UV seam.
  const wash=ctx.getImageData(0,0,512,768);
  for(let x=0;x<512;x++){
    const u=x*Math.PI/256;
    const streak=2*Math.sin(9*u)+1.6*Math.cos(17*u)+Math.sin(45*u);
    for(let y=0;y<768;y++){
      const i=4*(512*y+x),v=y*Math.PI/384;
      const tone=5+streak*(.6+.4*Math.sin(3*v))+4*Math.sin(2*u+v)+3*Math.cos(7*u-8*v);
      for(let c=0;c<3;c++)wash.data[i+c]-=tone;
    }
  }
  // The shoulders and the lower wings have different cornice heights.
  function plaster(source,stops){
    const paint=source.getContext('2d');
    for(let x=0;x<source.width;x+=wash.width)paint.putImageData(wash,x,0);
    const shade=paint.createLinearGradient(0,source.height,0,0);
    for(const [y,t] of stops)shade.addColorStop(y/19.2,'rgba(45,40,44,'+t+')');
    paint.fillStyle=shade;
    paint.fillRect(0,0,source.width,source.height);
    const map=new CanvasTexture(source);
    map.colorSpace=SRGBColorSpace;
    map.wrapS=RepeatWrapping;
    map.repeat.set(shared.stucco.map.repeat.x,1/19.2);
    map.anisotropy=8;
    return map;
  }
  stucco.map=stucco.emissiveMap=plaster(canvas,[
    [0,.62],[.18,.24],[.59,.10],[.84,.14],[1,.04],[3,0],[6.14,.025],[6.42,.31],[6.52,0],[8.44,.085],
    [8.59,.32],[8.73,.02],[9.06,.08],[9.33,.32],[9.44,.74],[10.07,.06],[10.96,.23],[11.16,0]
  ]);
  stucco.color.set('#e1dfda');
  stucco.emissive.set('#bec3cf');
  const joint=shared.joint.clone();
  joint.color.set('#797873');
  joint.emissiveIntensity=.08;
  // Cast the shadow of the belt courses into the broad masonry planes.
  // The lighter blocks on the arch retain their original mineral finish.
  const portalPlaster=stucco.clone();
  const face=canvas.cloneNode();
  face.width=2*canvas.width;
  const portalMap=plaster(face,[
    [0,.42],[.38,.12],[.89,.14],[.96,.32],[1.08,.03],[1.42,.08],
    [1.67,.35],[1.78,.04],[3,0],[9,0],[12.3,.07],[14,.045],[16.5,0]
  ]);
  // One 25.6 m field across the entire headhouse. Cast short shadows
  // from the tapered piers and follow the raking cornice up to the ridge.
  const paint=face.getContext('2d');
  paint.setTransform(face.width/25.6,0,0,-face.height/19.2,face.width/2,face.height);
  // Use the same station and height coordinates as the masonry.
  function shadow(x,y,dx,dy,width,depth){
    paint.save();
    paint.transform(dx,dy,-dy,dx,x,y);
    const falloff=paint.createLinearGradient(0,0,0,-depth);
    falloff.addColorStop(0,'rgba(32,33,42,.48)');
    falloff.addColorStop(.32,'rgba(32,33,42,.14)');
    falloff.addColorStop(1,'rgba(32,33,42,0)');
    paint.fillStyle=falloff;
    paint.fillRect(0,-depth,width,depth);
    paint.restore();
  }
  for(const side of [-1,1]){
    paint.save();
    paint.scale(side,1);
    shadow(0,14.78,1,-2.92/7.89,8.08,1.31);
    shadow(0,14.75,1,-2.92/7.89,8.08,.39);
    shadow(8.08,12.07,1,0,4.47,1.08);
    shadow(8.08,12.01,1,0,4.47,.44);
    shadow(7.96,10.80,1,0,4.59,.50);
    shadow(8.16,10.78,-.02,-1,8.82,.54);
    paint.restore();
  }
  // The projecting stone ring shelters the face above the arch.
  const halo=paint.createRadialGradient(0,4.85,7.30,0,4.85,7.88);
  halo.addColorStop(0,'rgba(56,51,53,.34)');
  halo.addColorStop(.47,'rgba(68,61,62,.11)');
  halo.addColorStop(1,'rgba(61,63,66,0)');
  paint.fillStyle=halo;
  paint.fillRect(-8,4.85,16,8);
  portalMap.repeat.x=1/25.6;
  portalMap.offset.x=.5-(w.origin[0]*w.tx+w.origin[1]*w.tz)/25.6;
  portalPlaster.color.set('#dce0e6');
  portalPlaster.map=portalPlaster.emissiveMap=portalMap;
  const sashReveal=shared.reveal.clone();
  sashReveal.color.set('#8d8b8c');
  const sash=shared.frame.clone();
  sash.color.set('#565750');
  sash.emissive.set('#575843');
  sash.emissiveIntensity=.13;
  const glass=shared.glass.clone();
  glass.color.set('#34353a');
  const shadowStone=shared.joint.clone();
  shadowStone.color.set('#454449');
  shadowStone.emissiveIntensity=.035;
  const wingBlock=shared.stone.clone();
  wingBlock.map=shared.stucco.map;
  wingBlock.userData={...stucco.userData};
  wingBlock.color.set('#e0e1e2');
  // The arch is cast in the same pale mineral finish as the bases.
  // Keep the recessed joints legible without a bright white ring.
  const archTones=shared.archTones.map(tone=>{
    const block=tone.clone();
    block.map=block.emissiveMap=shared.stucco.map;
    block.userData={...stucco.userData};
    block.color.multiplyScalar(.91);
    return block;
  });
  const roof=shared.roof.clone();
  roof.color.set('#c2bfb5');
  roof.map=new TextureLoader().load(new URL('./textures/observatory-roof-membrane.webp',import.meta.url).href);
  roof.map.colorSpace=SRGBColorSpace;
  roof.map.wrapS=roof.map.wrapT=RepeatWrapping;
  roof.map.repeat.setScalar(1/6.4);
  roof.map.rotation=-Math.atan2(w.tz,w.tx);
  roof.map.anisotropy=4;
  roof.userData={groundTiling:true};
  return {...shared,splayed:true,stucco,joint,shadowStone,portalPlaster,sashReveal,sash,glass,wingBlock,archTones,roof,
    gate:shutterFinish(w,shared.shutter,-5.83,11.66,true),
    freight:shutterFinish(w,shared.shutter,truckStart,truckPitch,false)};
}

// The street elevation shows the opening flattening at the back, with a
// pale north jamb and shaded south jamb. Depths are estimates. Keep the
// surveyed clear width at grade and bring the crown down to about 9.7 m.
function entranceVault(batch,w,m,radius,rise,spring){
  // Width inset, crown inset and depth from the street face.
  const profile=[
    [.088,.088,.106],[.10,.10,.035],[.10,.10,-.055],[.14,.14,-.10],
    [.18,.22,-.26],[.21,.29,-.43],[.19,.28,-.46],[.19,.29,-.51],
    [.235,.33,-.54],[.25,.38,-.66],[.34,.57,-1.14],[.43,.79,-1.61],
    [.51,.97,-1.95],[.55,1.065,-2.10],[.565,1.085,-2.17],
    [.565,1.085,-2.20],[.60,1.16,-2.24],[.60,1.16,-2.59],[.60,1.16,-2.82]
  ];
  // Unwrap from jamb to jamb via the crown. Let reflected pavement
  // light fade with height and carry the same shading around the curve.
  const map=document.createElement('canvas');
  map.width=128;map.height=256;
  const ctx=map.getContext('2d');
  for(let i=0;i<map.height;i++){
    const t=i/(map.height-1);
    const side=Math.cos(Math.PI*Math.max(0,Math.min(1,(t-.18)/.64)));
    const bounce=Math.pow(Math.abs(2*t-1),4);
    const light=129-92*side+38*bounce;
    const ramp=ctx.createLinearGradient(0,0,map.width,0);
    // A second, sharp shadow at the back of the lining picks out
    // the flatter steel seat visible inside the arch from Chestnut.
    for(const [stop,v] of [[0,205],[.10,light*.58+83],[.197,light*.65+62],
      [.211,light*.44],[.231,light*.56],[.24,light*.77+41],[.42,light],
      [.73,light*.85],[.82,light*.56],[.834,light*.22],[1,20]]){
      ramp.addColorStop(stop,'rgb('+v+','+v+','+(v+6-12*bounce)+')');
    }
    ctx.fillStyle=ramp;
    ctx.fillRect(0,i,map.width,1);
  }
  const liner=m.stone.clone();
  liner.map=liner.emissiveMap=new CanvasTexture(map);
  liner.map.colorSpace=SRGBColorSpace;
  liner.emissive.set('#e9dfd4');
  liner.emissiveIntensity=.74;
  const uv=[];
  batch.surfaceUVs??=new Map();
  batch.surfaceUVs.set(liner,uv);
  function section([dx,dy,z]){
    const side=radius-dx;
    const points=[w.point(side,.055,z)];
    for(let i=0;i<=64;i++){
      const a=i*Math.PI/64;
      points.push(w.point(side*Math.cos(a),spring+(rise-dy)*Math.sin(a),z));
    }
    points.push(w.point(-side,.055,z));
    return points;
  }
  const v=i=>i===0?1:i===66?0:.82-.64*(i-1)/64;
  const depth=i=>(.106-profile[i][2])/2.696;
  let prev=section(profile[0]);
  for(let i=1;i<profile.length;i++){
    const next=section(profile[i]);
    const steel=i===profile.length-1?m.shadowStone:i>=profile.length-3?m.iron:null;
    const a=depth(i-1),b=depth(i);
    for(let j=1;j<next.length;j++){
      batch.quad(steel??liner,prev[j-1],prev[j],next[j],next[j-1]);
      if(!steel)uv.push(a,v(j-1),a,v(j),b,v(j),a,v(j-1),b,v(j),b,v(j-1));
    }
    prev=next;
  }
}

function recessedPortal(w,m,radius) {
  // The fixed transom sits at the back of the steel arch. Keep the
  // two moving curtains and centre guide at the existing walk limit.
  w.panel(m.gate,-radius,radius,6.05,11.1,-2.81);
  // Recess the lintel into the cheeks. A deeper beam across the top
  // of the lower leaves should not project through the curved reveal.
  w.box(m.iron,-5.10,5.10,5.97,6.12,-2.83,-2.31);
  w.box(m.frame,-5.10,5.10,6.095,6.135,-2.54,-2.28);
  for(const side of [-1,1]){
    const a=side<0?-5.27:.11;
    const b=side<0?-.11:5.27;
    w.panel(m.gate,a,b,.055,6.05,-2.46);
    w.box(m.iron,a,b,.055,.14,-2.49,-2.40);
    w.box(m.frame,side*5.19-.05,side*5.19+.05,.055,6.05,-2.5,-2.38);
  }
  w.box(m.iron,-.15,.15,.055,6.02,-2.51,-2.39);
  w.box(m.shutter,-.082,.082,.055,6.02,-2.41,-2.35);
}

// The street view shows a battered base with a projecting lower
// foot and a deep, bevelled band returning into the shutter recess.
// Sweep each course around both corners inside the old plinth depth.
function portalBase(batch,w,m,side,radius,half){
  const section=[
    [.055,.35],[.18,.35,m.sashReveal],[.24,.32,m.joint],[.36,.26,m.joint],
    [.84,.26,m.stucco],[.92,.30,m.wingBlock],[.96,.30,m.stone],
    [.985,.17,m.shadowStone],[1.055,.17,m.joint],[1.11,.21,m.edge],
    [1.54,.21,m.stucco],[1.59,.18,m.joint],[1.62,.18,m.shadowStone],
    [1.70,.335,m.edge],[1.81,.37,m.wingBlock],[1.91,.37,m.stone],
    [1.96,.30,m.wingBlock]
  ];
  const row=([h,d])=>{
    const a=radius+.37-d,b=half-.37+d;
    return [[a,-.31],[a,d-.068],[a+.068,d],[b-.068,d],[b,d-.068],[b,-.31]]
      .map(([x,z])=>w.point(side*x,h,z));
  };
  let prev=row(section[0]);
  for(const course of section.slice(1)){
    const next=row(course);
    for(let j=1;j<next.length;j++)
      batch.quad(course[2],prev[j-1],prev[j],next[j],next[j-1]);
    prev=next;
  }
  batch.quad(m.stone,prev[0],prev[1],prev[4],prev[5]);
  batch.quad(m.stone,prev[1],prev[2],prev[3],prev[4]);
}

export function buildPier29Stonework(batch,w,m,radius,rise,spring){
  archedBay(batch,w,m,0,radius,rise,spring,12.90,.14,0);
  // The 29 radial joints and broad key follow the CAST front elevation.
  // Finish the stone bead here, then carry one continuous vault from
  // the lip to the shutter instead of overlapping two arched shells.
  const bevel=m.edge.clone();
  bevel.color.set('#a7a9ac');
  bevel.emissiveIntensity=.18;
  northPointArchStones(batch,w,{...m,joint:m.shadowStone,edge:bevel},{
    count:29,keyWidth:1.34,keyHeight:1.83,
    profile:[[.065,.16],[.024,.185],[-.042,.166],[-.088,.106]],
  });
  entranceVault(batch,w,m,radius,rise,spring);
  recessedPortal(w,m,radius);
  const course=(spring-1.96)/4;
  for(const side of [-1,1]){
    northPointEntrancePier(batch,w,m,side,course,portalBase);
    const x=side*10.28;
    const ends=(a,b)=>side<0?[-b,-a]:[a,b];
    // Return the spandrel into the shoulder. The face carries past the
    // end of the arched mesh when viewed obliquely from the doorway.
    w.box(m.stucco,...ends(radius,8.28),1.96,12.89,-.31,0);
    // Projecting shoulders continue behind the thin front parapet.
    w.box(m.stucco,...ends(8.13,12.54),10.93,12.96,-3.44,-.62);
    // Sweep the sloping coping back, closing both the outer return and
    // the short face above the wing roof without a projecting square box.
    const cap=[[8.13,12.96],[12.54,12.96],[12.54,13.03],
      [12.39,13.30],[12.28,13.76],[12.32,13.76],[12.32,13.87],[8.24,13.87],[8.13,13.71]];
    const outline=d=>cap.map(([u,y])=>w.point(u*side,y,d));
    const front=outline(-.62),rear=outline(-3.44);
    for(let i=1;i<cap.length;i++){
      batch.quad(i>=5 && i<=7?m.stone:m.stucco,front[i-1],front[i],rear[i],rear[i-1]);
      if(i>1 && i<=4)batch.triangle(m.stucco,rear[0],rear[i-1],rear[i]);
    }
    batch.quad(m.stucco,rear[0],rear[4],rear[7],rear[8]);
    batch.triangle(m.stone,rear[4],rear[5],rear[6]);
    batch.triangle(m.stone,rear[4],rear[6],rear[7]);
    w.box(m.stucco,...ends(8.13,12.54),10.93,12.89,-.62,-.40);
    for(let i=1;i<4;i++){
      const y=1.96+i*course;
      w.panel(m.shadowStone,...ends(radius+.06,radius+1.56),y-.035,y,.03);
    }
    w.panel(m.streetGlass,x-.285,x+.285,2.20,4.04,-.17);
    w.box(m.frame,x-.024,x+.024,2.20,4.04,-.17,-.14);
    for(const y of [2.69,3.51])w.box(m.frame,x-.29,x+.29,y,y+.038,-.17,-.14);
    w.box(m.stone,x-.40,x+.40,2.055,2.12,-.26,.32);
  }

  // Battered shoulder caps step in from the cornice. Keep the back
  // aligned with the return on the wing side of each projecting pier.
  // The flat at the flagstaff measures about an eighth of the
  // pavilion in the frontal view. Keep the roof below the coping.
  const halfCrest=[[1.50,16.47],[1.50,15.84],[7.89,13.42],[8.24,13.87],
    [12.29,13.87],[12.40,13.30],[12.55,13.03]];
  const crest=[...halfCrest.toReversed().map(([x,y])=>[-x,y]),...halfCrest];
  cappedParapet(batch,w,m,crest);

  // The projecting rake turns the corner below the shoulder caps. Unfold
  // both returns into the same run to mitre every course, including the
  // shadow bed. The oblique crossing view gives an estimated 3.44 m return.
  const half=12.54,back=half+3.44;
  const rake=[[-back,12.64],[-half,12.64],[-8.14,12.64],[-7.89,12.45],[0,15.37],
    [7.89,12.45],[8.14,12.64],[half,12.64],[back,12.64]];
  const folded={
    point(u,y,d){
      const turn=Math.abs(u)-half;
      if(turn<0)return w.point(u,y,d);
      return w.point(Math.sign(u)*(half+.5*d),y,turn===0?d:-turn);
    }
  };
  // The deep undercut is continuous across the rakes and both
  // returns. Keep the face of the teeth pale against the dark bed.
  dentilledCornice(batch,folded,{...m,joint:m.shadowStone,edge:m.sashReveal},rake,rake);

  // The aligned aerial shows the ridge running all the way to the
  // green freight roof. Keep the tall shoulders at the street and
  // step down to the wing deck on both sides of the full-depth vault.
  // Depth is fitted to the shed joint. Ridge and coping are estimates.
  const rear=-23.25,eave=13.04,peak=15.96,deck=10.95;
  const p=(x,y,d)=>w.point(x,y,d);
  for(const side of [-1,1]){
    const x=side*8.13;
    batch.quad(m.roof,p(x,eave,-.62),p(0,peak,-.62),p(0,peak,rear),p(x,eave,rear));
    batch.quad(m.stucco,p(x,deck,-3.44),p(x,eave,-3.44),p(x,eave,rear),p(x,deck,rear));
    w.box(m.edge,Math.min(x,x+side*.15),Math.max(x,x+side*.15),eave-.21,eave,rear,-3.44);
    batch.quad(m.stucco,p(x,eave,rear),p(0,peak,rear),p(0,deck,rear),p(x,deck,rear));
  }
}

// Both bulkheads use a capped parapet and a separate dentilled rake.
// Pier 33 samples the curves for the masonry, but spaces teeth by full run.
export function dentilledPediment(batch,w,m,crest,rake,profile=rake){
  cappedParapet(batch,w,m,crest);
  dentilledCornice(batch,w,m,rake,profile);
}

function cappedParapet(batch,w,m,crest){
  const thickness=.62;
  for(let i=1;i<crest.length;i++){
    const [a,h]=crest[i-1],[b,k]=crest[i];
    if(b>a){
      batch.quad(m.stucco,w.point(a,12.88,0),w.point(b,12.88,0),w.point(b,k,0),w.point(a,h,0));
      batch.quad(m.stucco,w.point(b,10.95,-thickness),w.point(a,10.95,-thickness),
        w.point(a,h,-thickness),w.point(b,k,-thickness));
    }
    batch.quad(m.stone,w.point(a,h,0),w.point(b,k,0),w.point(b,k,-thickness),w.point(a,h,-thickness));
  }
  for(const [x,h] of [crest[0],crest.at(-1)]){
    batch.quad(m.stucco,w.point(x,10.95,0),w.point(x,h,0),w.point(x,h,-thickness),w.point(x,10.95,-thickness));
  }
  corniceMoulding(batch,w,crest,[[.025,-.69],[.025,.09],[-.072,.11],[-.105,.015],[-.105,-.69]],
    [m.stone,m.stone,m.edge,m.stucco,m.roof]);
}

function dentilledCornice(batch,w,m,rake,profile){
  const moulding=[[.07,-.03],[.07,.54],[0,.60],[-.14,.60],[-.21,.46],[-.26,.36],
    [-.29,.27],[-.50,.16],[-.54,.22],[-.63,.21],[-.66,-.03]];
  corniceMoulding(batch,w,profile,moulding,
    [m.stone,m.stone,m.stone,m.edge,m.stone,m.edge,m.joint,m.edge,m.stone,m.edge,m.stucco]);
  // Centre the teeth along each run. Their undersides follow the rake,
  // and the recessed bed remains visible through the gaps.
  for(let i=1;i<rake.length;i++){
    const [a,ha]=rake[i-1],[b,hb]=rake[i], pitch=.30, count=Math.floor((b-a)/pitch);
    const height=u=>ha+(hb-ha)*(u-a)/(b-a);
    for(let j=0;j<count;j++){
      const center=a+(j+.5)*(b-a)/count, l=center-.086, r=center+.086;
      const top=[w.point(l,height(l)-.245,.24),w.point(r,height(r)-.245,.24),
        w.point(r,height(r)-.245,.395),w.point(l,height(l)-.245,.395)];
      const bottom=top.map(([x,y,z])=>[x,y-.237,z]);
      for(let k=0;k<4;k++)batch.quad(k===2?m.stone:m.edge,top[k],top[(k+1)%4],bottom[(k+1)%4],bottom[k]);
      batch.quad(m.edge,...bottom);
    }
  }
}

// The widened rail opening and the later truck opening lost their
// rusticated pilasters (Port survey §7, p. 113). Fold the scored wall
// into the pair of deep square portals. Reveal depths and head profiles
// are estimated, and all the steel sits behind the public wall line.
function truckPortal(w,m,a,b){
  const left=a+.58,right=b-.58,head=8.53,top=7.92;
  const depth=-1.26;
  const fold=([y,d],[h,t],mat)=>w.batch.quad(mat,w.point(left,y,d),w.point(right,y,d),
    w.point(right,h,t),w.point(left,h,t));
  for(const side of [-1,1]){
    const edge=side<0 ? left : right;
    const at=(inset,d,h)=>w.point(edge-side*inset,h,d);
    const block=(mat,start,end,lo,hi,back,front)=>{
      const x=edge-side*start,y=edge-side*end;
      w.box(mat,Math.min(x,y),Math.max(x,y),lo,hi,back,front);
    };
    block(m.stucco,-.58,0,.055,head,-1.46,0);
    // A splayed concrete cheek steps into a second, darker steel
    // reveal. The foot of each cheek returns to the full pier width.
    w.batch.quad(m.wingBlock,at(0,0,.055),at(.16,-.29,.055),
      at(.16,-.29,head),at(0,0,head));
    block(m.sashReveal,0,.16,.055,head,-1.43,-.29);
    block(m.shadowStone,.16,.29,.055,top,-1.41,-.80);
    block(m.frame,.19,.33,.055,top,-1.33,-1.04);
    block(m.wingBlock,-.58,.11,.055,.87,-.25,.036);
    block(m.stone,-.58,.11,.87,.97,-.25,.057);
  }
  // Continuous sloped soffit above a boxed steel lintel. The paired
  // openings share the existing frieze and parapet.
  fold([head,0],[8.24,-.35],m.sashReveal);
  w.box(m.reveal,left+.16,right-.16,8.23,head,-1.43,-.35);
  w.box(m.frame,left+.16,right-.16,8.01,8.24,-1.43,-.50);
  w.box(m.shadowStone,left+.16,right-.16,top,8.01,-1.43,-.47);
  // Roll the curtain back under the housing and forward onto its
  // bottom rail. Keep the slat pattern in the wall's metre coordinates.
  const profile=[[.21,depth+.05],[.42,depth],[7.55,depth],[7.84,depth-.06],[top,depth-.14]];
  for(let j=1;j<profile.length;j++){
    const [lo,l]=profile[j-1],[hi,h]=profile[j];
    w.batch.quad(m.freight,w.point(left+.29,lo,l),w.point(right-.29,lo,l),
      w.point(right-.29,hi,h),w.point(left+.29,hi,h));
  }
  w.box(m.iron,left+.29,right-.29,.055,.21,depth-.08,depth+.06);
  fold([.055,0],[.055,depth],m.sashReveal);
}

// Section 7, pp.112–113 of the district nomination describes the two-bay
// end, hopper transoms, double-hung upper sash and two converted truck bays.
// Heights and projections estimated from the CAST elevation and December
// 2024 pedestrian-door view. The end uses the narrow street bay as a model.
export function pier29Wing(w,m,glass,stations,{door,truckBays=[],corner=false,returnWall=false,storefronts,cornice=true}={}){
  const first=stations[0],last=stations.at(-1);
  const head=m.streetGlass?4.84:4.62;
  // Pier 33 shares the bay builder but retains its own section.
  const recessed=!!m.sashReveal;
  const upperSill=m.splayed ? 6.48 : recessed ? 6.38 : 6.52;
  const [lowerHalf,upperHalf]=m.splayed ? [1.08,.56] : m.streetGlass ? [1.045,.548] : [.97,.48];
  const pierHalf=recessed ? .87 :.78;
  const wall=(a,b,lo,hi)=>w.box(m.stucco,a,b,lo,hi,-.46,0);
  function window(x,upper,entry,id,lo,hi,half,vent){
    const a=x-half,b=x+half;
    const spans=entry&&!upper?[[a,x-.54],[x+.54,b]]:[[a,b]];
    if(m.streetGlass){
      steelWindow(w,m,a,b,lo,hi,upper,vent,spans);
    }else{
      wingGlass(a,b,upper,id,lo,hi);
    }
    if(upper)return;
    if(m.splayed){
      // Thin shadow joint outside the plaster frame. The old projecting
      // white boxes read as applied surrounds across the whole wing.
      for(const [l,r] of [[a-.14,a],[b,b+.14]])w.panel(m.wingBlock,l,r,lo,hi,.009);
      w.panel(m.wingBlock,a-.14,b+.14,hi,hi+.14,.009);
      w.panel(m.sashReveal,a-.14,b+.14,hi+.14,hi+.16,.008);
      for(const [l,r] of spans)w.box(m.edge,l,r,lo-.075,lo,-.43,.038);
      return;
    }
    // Keep the service leaf clear all the way down through the sill.
    w.box(m.stone,a-.14,b+.14,hi,hi+.14,-.43,.05);
    for(const [l,r] of [[a-.14,a],[b,b+.14]])w.box(m.stone,l,r,lo,hi,-.02,.05);
    for(const [l,r] of spans)w.box(m.edge,l,r,lo-.075,lo,-.43,.08);
  }
  function wingGlass(a,b,upper,id,lo,hi){
    const rail=upper?7.55:3.47;
    w.panel(m.iron,a,b,lo,hi,-.44);
    if(recessed){
      // Shaded masonry returns run back to the steel frames. Let the
      // hopper project beyond the fixed lights as in the street photo.
      for(const l of [a,b-.032])w.box(m.sashReveal,l,l+.032,lo,hi,-.43,-.035);
      w.box(m.reveal,a,b,hi-.046,hi,-.43,-.025);
      w.box(m.edge,a+.032,b-.032,lo,lo+.045,-.43,-.018);
      w.box(m.sashReveal,a,b,rail-.045,rail+.045,-.31,-.225);
    }
    for(const u of [a,b-.065])w.box(m.frame,u,u+.065,lo,hi,-.43,-.31);
    for(const [bottom,top,rows,shade] of [
      [lo+.06,rail-.06,upper?2:5,upper ? .62 : .92],
      [rail+.06,hi-.06,2,upper ? .41 : .47]
    ]){
      const cols=upper?2:5,l=a+.065,r=b-.065;
      glass.addPanel(w,[l,r],[bottom,top],{columns:[id,id+cols],rows:[0,rows],
        depth:-.405,filter:recessed?[shade*.55,shade*.45,shade*.40]:[shade,shade*.97,shade*.86]});
      for(let j=1;j<cols;j++){
        const u=l+(r-l)*j/cols;
        w.panel(m.frame,u-.021,u+.021,bottom,top,-.375);
      }
      for(let j=1;j<rows;j++){
        const y=bottom+(top-bottom)*j/rows;
        w.panel(m.frame,l,r,y-.02,y+.02,-.37);
      }
    }
    w.box(m.frame,a,b,rail-.06,rail+.06,-.42,-.305);
  }
  for(let i=0;i<stations.length-1;i++){
    const a=stations[i],b=stations[i+1],mid=(a+b)*.5;
    const entry=door!==undefined && door>a && door<b;
    const truck=truckBays.includes(i);
    wall(a,b,8.53,11.12);
    if(truck){
      truckPortal(w,m,a,b);
    }else{
      const shop=storefronts?.[i];
      if(shop)shop(a,b,upperSill);
      else{
        const base=(l,r)=>w.box(m.stucco,l,r,.055,.94,-.46,.035);
        if(entry){base(a,door-.54);base(door+.54,b);}
        else base(a,b);
        wall(a,b,head,upperSill);
      }
      for(const upper of shop?[true]:[false,true]){
        const count=(b-a<6?1:2)*(upper?2:1);
        const pitch=count===1?0:(b-a<6?1.78:(b-a)*.70/count);
        const lo=upper?upperSill:.94,hi=upper?8.53:head;
        const half=upper?upperHalf:lowerHalf;
        let edge=a;
        for(let j=0;j<count;j++){
          const x=mid+(j-(count-1)/2)*pitch;
          wall(edge,x-half,lo,hi);
          // Second lower opening past the pedestrian door in the street view.
          const vent=!upper && door>0 && i===1 && j===1;
          window(x,upper,entry,i*12+j*(upper?2:5),lo,hi,half,vent);
          edge=x+half;
        }
        wall(edge,b,lo,hi);
      }
      w.box(m.stone,a,b,upperSill-.10,upperSill,-.37,.075);
    }
    // Keep the widened freight portals clear of the original pilasters.
    if(i>0 && !truck && !truckBays.includes(i-1))pilaster(a-pierHalf,a+pierHalf);
  }
  function pilaster(a,b){
    for(let j=0;j<11;j++){
      const y=1.34+j*.655;
      w.box(m.joint,a,b,y,y+.655,-.02,.025);
      if(m.wingBlock){
        // Project the eleven rusticated courses with sloping shoulders.
        // Turn the profile down the ends so the blocks read in silhouette.
        const profile=[[0,.026],[.025,.027],[.055,.125],[.625,.125],[.655,.026]];
        const faces=[m.shadowStone,m.edge,m.wingBlock,m.stone];
        const row=x=>profile.map(([h,d])=>w.point(x,y+h,d));
        const l=row(a),r=row(b);
        for(let i=1;i<profile.length;i++)
          w.batch.quad(faces[i-1],l[i-1],r[i-1],r[i],l[i]);
        for(const end of [l,r])w.batch.quad(m.edge,end[1],end[2],end[3],end[4]);
      }else w.box(m.stone,a,b,y+.039,y+.655,.024,.145);
    }
  }
  // The shoulders hide most of the adjoining pilasters. Leave the
  // narrow ends of their courses visible beside the two service bays.
  if(m.streetGlass && door!==undefined){
    if(corner)pilaster(first,first+.49);
    else pilaster(last-.49,last);
  }
  if(returnWall)pilaster(last-.95,last);
  if(corner)pilaster(last-1.11,last+.145);
  else pilaster(first,first+.95);
  if(!cornice)return;
  if(m.streetGlass){
    // A thicker parapet with an inside upstand, sloping crown and drip.
    // Turn it around the south corner without extending the roof footprint.
    w.box(m.stucco,first,last,10.94,11.16,-.61,-.42);
    w.box(m.edge,first,last,11.115,11.17,-.65,-.07);
    w.batch.quad(m.stone,w.point(first,11.17,-.65),w.point(last,11.17,-.65),
      w.point(last,11.215,.17),w.point(first,11.215,.17));
    w.box(m.stone,first,last,11.17,11.215,.16,.19);
    // The long frieze steps out from the window heads, then recedes
    // under the coping. Carry both returns through the corner.
    const end=corner?last+.16:last;
    w.box(m.shadowStone,first,end,8.71,8.78,-.02,.07);
    w.box(m.stone,first,end,8.78,8.84,-.03,.16);
    w.box(m.stucco,first,corner?last+.08:last,8.84,9.44,-.02,.08);
    // Continuous shadow line and sloping drip under the projecting band.
    w.box(m.shadowStone,first,end,9.49,9.63,.06,.26);
    w.batch.quad(m.sashReveal,w.point(first,9.61,.26),w.point(end,9.61,.26),
      w.point(end,9.69,.35),w.point(first,9.69,.35));
  }
  // Return the projecting coping and the shadow under the fascia around
  // the corner. Extend only the street run to cap the end mouldings.
  for(const [lo,hi,d,mat] of [
    [8.53,8.71,.12,m.stone],[9.44,9.56,.15,m.edge],[9.56,9.67,.20,m.joint],
    [9.67,9.94,.35,m.stone],[9.94,10.06,.43,m.edge],[10.06,10.15,.43,m.stone],
    [11.03,11.17,.19,m.stone]
  ])w.box(mat,first,corner?last+d:last,lo,hi,-.07,d);
}
