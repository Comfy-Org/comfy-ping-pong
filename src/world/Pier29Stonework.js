import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from 'three';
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
  ctx.fillStyle=portal?'#6c6b69':'#777873';
  ctx.fillRect(-width/2,0,width,height);
  if(portal){
    ctx.fillStyle='#525459';
    ctx.fillRect(-width/2,6.05,width,height-6.05);
  }
  for(let y=0;y<height;y+=.107){
    ctx.fillStyle='rgba(25,20,16,.31)';
    ctx.fillRect(-width/2,y,width,.015);
    ctx.fillStyle='rgba(244,242,230,.10)';
    ctx.fillRect(-width/2,y+.015,width,.013);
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
    ctx.beginPath();ctx.rect(-width/2,4.85,width,height);ctx.clip();
    shade(ctx.createRadialGradient(0,4.85,3.55,0,4.85,5.44),.78);
    ctx.restore();
    ctx.save();
    ctx.beginPath();ctx.rect(-width/2,0,width,6.05);ctx.clip();
    shade(ctx.createLinearGradient(0,5.44,0,6.05),.39);
    shade(ctx.createRadialGradient(0,3,.04,0,3,5.2),.16);
    ctx.restore();
  }else shade(ctx.createLinearGradient(0,7.41,0,8.37),.55);
  const mat=metal.clone(), map=new CanvasTexture(canvas);
  map.colorSpace=SRGBColorSpace;
  map.wrapS=RepeatWrapping;
  map.repeat.set(1/width,1/height);
  map.offset.x=-((w.origin[0]*w.tx+w.origin[1]*w.tz+left)/width)%1;
  map.anisotropy=4;
  mat.color.set('#ffffff');
  mat.map=map;
  mat.userData.wallBasis=[w.tx,w.tz];
  mat.userData.wallTiling=true;
  return mat;
}

export function pier29Facade(w,shared,truckStart,truckPitch){
  // Keep the shared Pier 33 finish independent. The lower stone courses
  // and the sheltered strip beneath the cornice read darker along Pier 29.
  const stucco=shared.stucco.clone();
  const canvas=document.createElement('canvas');
  canvas.width=512;canvas.height=768;
  const ctx=canvas.getContext('2d');
  for(let i=0;i<3;i++)ctx.drawImage(shared.stucco.map.image,0,i*256);
  const shadow=ctx.createLinearGradient(0,768,0,0);
  for(const [y,alpha] of [[0,.26],[.22,.13],[1,.045],[3,0],[8.5,.04],[9.55,.24],[10,0],[19.2,0]])
    shadow.addColorStop(y/19.2,'rgba(56,49,42,'+alpha+')');
  ctx.fillStyle=shadow;
  ctx.fillRect(0,0,512,768);
  const map=new CanvasTexture(canvas);
  map.colorSpace=SRGBColorSpace;
  map.wrapS=RepeatWrapping;
  map.repeat.set(shared.stucco.map.repeat.x,1/19.2);
  map.anisotropy=8;
  stucco.map=stucco.emissiveMap=map;
  stucco.color.set('#dddde0');
  stucco.emissive.set('#c7c4c2');
  const joint=shared.joint.clone();
  joint.color.set('#797873');
  joint.emissiveIntensity=.08;
  const portalPlaster=shared.stucco.clone();
  portalPlaster.color.set('#d9dadd');
  return {...shared,stucco,joint,portalPlaster,
    gate:shutterFinish(w,shared.shutter,-5.83,11.66,true),
    freight:shutterFinish(w,shared.shutter,truckStart,truckPitch,false)};
}

function recessedPortal(w,m,radius) {
  // The crown is one recessed curtain. The paired leaves below sit
  // farther forward, with their centre guide at the existing walk limit.
  w.panel(m.gate,-radius,radius,6.05,11.1,-2.57);
  w.box(m.iron,-5.26,5.26,5.97,6.10,-2.62,-2.29);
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

export function buildPier29Stonework(batch,w,m,radius,rise,spring){
  archedBay(batch,w,m,0,radius,rise,spring,12.90,.14,0);
  // A rounded lip, a broad splay and a second arch against the doors.
  // Keep the existing clear width below the spring line.
  northPointArchStones(batch,w,m,{
    count:29,keyWidth:1.34,keyHeight:1.68,
    profile:[[.065,.16],[.028,.18],[-.036,.155],[-.078,.093],[-.09,.032],
      [-.09,-.06],[-.057,-.08],[-.08,-.13],[-.12,-.18],[-.17,-.39],
      [-.26,-1.55],[-.28,-1.6],[-.49,-1.67],[-.57,-1.74],[-.60,-1.86],[-.60,-2.59]],
    liningStops:[[0,'#efebe1'],[.13,'#d7d4ce'],[.6,'#99969a'],[.72,'#68676d'],[1,'#353439']],
  });
  recessedPortal(w,m,radius);
  for(const side of [-1,1]){
    northPointEntrancePier(batch,w,m,side);
    const x=side*10.28;
    const ends=(a,b)=>side<0?[-b,-a]:[a,b];
    // Return the spandrel into the shoulder. The face carries past the
    // end of the arched mesh when viewed obliquely from the doorway.
    w.box(m.stucco,...ends(radius,8.28),1.96,12.89,-.31,0);
    // Projecting shoulders continue behind the thin front parapet.
    w.box(m.stucco,...ends(8.13,12.54),10.93,14.01,-3.44,-.62);
    w.box(m.stucco,...ends(8.13,12.54),10.93,12.89,-.62,-.40);
    w.box(m.stone,...ends(8.08,12.59),13.95,14.055,-3.50,-.69);
    w.box(m.edge,...ends(8.06,12.61),12.62,12.87,-3.54,-.62);
    w.box(m.joint,...ends(8.10,12.57),12.47,12.62,-3.47,-.62);
    for(const [lo,hi,d] of [[.91,.96,.26],[1.58,1.64,.195],[1.735,1.78,.325]])
      w.panel(m.joint,...ends(radius,12.55),lo,hi,d);
    for(let i=1;i<=4;i++){
      const y=1.96+i*.69;
      w.panel(m.joint,...ends(radius+.06,radius+1.56),y-.035,y,.03);
    }
    w.panel(m.glass,x-.285,x+.285,2.20,4.04,-.17);
    w.box(m.frame,x-.024,x+.024,2.20,4.04,-.17,-.14);
    for(const y of [2.69,3.51])w.box(m.frame,x-.29,x+.29,y,y+.038,-.17,-.14);
    w.box(m.stone,x-.40,x+.40,2.055,2.12,-.26,.32);
  }

  const crest=[[-12.55,14.03],[-8.13,14.03],[-7.89,13.63],[-1.48,16.02],[-1.48,16.47],
    [1.48,16.47],[1.48,16.02],[7.89,13.63],[8.13,14.03],[12.55,14.03]];
  const rake=[[-12.63,12.91],[-8.14,12.91],[-7.89,12.72],[0,15.64],
    [7.89,12.72],[8.14,12.91],[12.63,12.91]];
  dentilledPediment(batch,w,m,crest,rake);
}

// Both bulkheads use a capped parapet and a separate dentilled rake.
// Pier 33 samples the curves for the masonry, but spaces teeth by full run.
export function dentilledPediment(batch,w,m,crest,rake,profile=rake){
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

// Section 7, pp.112–113 of the district nomination describes the two-bay
// end, hopper transoms, double-hung upper sash and two converted truck bays.
// Heights and projections estimated from the CAST elevation and December
// 2024 pedestrian-door view. The end uses the narrow street bay as a model.
export function pier29Wing(w,m,glass,stations,{door,truckBays=[],corner=false,returnWall=false,storefront}={}){
  const first=stations[0],last=stations.at(-1);
  const wall=(a,b,lo,hi)=>w.box(m.stucco,a,b,lo,hi,-.46,0);
  function window(x,upper,entry,id,lo,hi,half){
    const a=x-half,b=x+half;
    const rail=upper?7.55:3.47;
    w.panel(m.iron,a,b,lo,hi,-.44);
    for(const u of [a,b-.065])w.box(m.frame,u,u+.065,lo,hi,-.43,-.31);
    for(const [bottom,top,rows,shade] of [
      [lo+.06,rail-.06,upper?2:5,upper ? .62 : .92],
      [rail+.06,hi-.06,2,upper ? .41 : .47]
    ]){
      const cols=upper?2:5,l=a+.065,r=b-.065;
      glass.addPanel(w,[l,r],[bottom,top],{columns:[id,id+cols],rows:[0,rows],
        depth:-.405,filter:[shade,shade*.97,shade*.86]});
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
    if(!upper){
      // Shallow plaster surround, with the sill broken at the service leaf.
      w.box(m.stone,a-.14,b+.14,hi,hi+.14,-.43,.05);
      for(const [l,r] of [[a-.14,a],[b,b+.14]])w.box(m.stone,l,r,lo,hi,-.02,.05);
      const spans=entry?[[a,x-.54],[x+.54,b]]:[[a,b]];
      for(const [l,r] of spans)w.box(m.edge,l,r,lo-.075,lo,-.43,.08);
    }
  }
  for(let i=0;i<stations.length-1;i++){
    const a=stations[i],b=stations[i+1],mid=(a+b)*.5;
    const entry=door!==undefined && door>a && door<b;
    const truck=truckBays.includes(i);
    wall(a,b,8.53,11.12);
    if(truck){
      wall(a,a+.58,.055,8.53);
      wall(b-.58,b,.055,8.53);
      w.panel(m.iron,a+.58,b-.58,.055,8.53,-.45);
      w.panel(m.freight,a+.68,b-.68,.055,8.37,-.41);
      for(const x of [a+.58,b-.70])w.box(m.frame,x,x+.12,.055,8.37,-.46,-.21);
      w.box(m.iron,a+.58,b-.58,.055,.19,-.45,-.31);
      w.box(m.reveal,a+.58,b-.58,8.37,8.53,-.45,-.08);
    }else{
      const shop=storefront?.bay===i;
      if(shop)storefront.build(a,b);
      else{
        const base=(l,r)=>w.box(m.stucco,l,r,.055,.94,-.46,.035);
        if(entry){base(a,door-.54);base(door+.54,b);}
        else base(a,b);
        wall(a,b,4.62,6.52);
      }
      for(const upper of shop?[true]:[false,true]){
        const count=(b-a<6?1:2)*(upper?2:1);
        const pitch=count===1?0:(b-a<6?1.78:(b-a)*.70/count);
        const lo=upper?6.52:.94,hi=upper?8.53:4.62,half=upper ? .48 : .97;
        let edge=a;
        for(let j=0;j<count;j++){
          const x=mid+(j-(count-1)/2)*pitch;
          wall(edge,x-half,lo,hi);
          window(x,upper,entry,i*12+j*(upper?2:5),lo,hi,half);
          edge=x+half;
        }
        wall(edge,b,lo,hi);
      }
      w.box(m.stone,a,b,6.42,6.52,-.37,.075);
    }
    // Keep the widened freight portals clear of the original pilasters.
    if(i>0 && !truck && !truckBays.includes(i-1))pilaster(a-.78,a+.78);
  }
  function pilaster(a,b){
    for(let j=0;j<11;j++){
      const y=1.34+j*.655;
      w.box(m.joint,a,b,y,y+.655,-.02,.025);
      w.box(m.stone,a,b,y+.039,y+.655,.024,.145);
    }
  }
  if(returnWall)pilaster(last-.95,last);
  if(corner)pilaster(last-1.11,last+.145);
  else pilaster(first,first+.95);
  // Return the projecting coping and the shadow under the fascia around
  // the corner. Extend only the street run to cap the end mouldings.
  for(const [lo,hi,d,mat] of [
    [8.53,8.71,.12,m.stone],[9.44,9.56,.15,m.edge],[9.56,9.67,.20,m.joint],
    [9.67,9.94,.35,m.stone],[9.94,10.06,.43,m.edge],[10.06,10.15,.43,m.stone],
    [11.03,11.17,.19,m.stone]
  ])w.box(mat,first,corner?last+d:last,lo,hi,-.07,d);
}
