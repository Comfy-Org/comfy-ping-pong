import { CanvasTexture } from 'three';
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

export function buildPier29Stonework(batch,w,m,radius,rise,spring){
  archedBay(batch,w,m,0,radius,rise,spring,12.90,.14,0);
  northPointArchStones(batch,w,m,{count:29,keyWidth:1.34,keyHeight:1.68});
  for(const side of [-1,1]){
    northPointEntrancePier(batch,w,m,side);
    const x=side*10.28;
    const ends=(a,b)=>side<0?[-b,-a]:[a,b];
    // Return the spandrel into the shoulder. The face carries past the
    // end of the arched mesh when viewed obliquely from the doorway.
    w.box(m.stucco,...ends(radius,8.28),1.96,12.89,-.31,0);
    w.box(m.edge,...ends(radius,12.55),1.747,1.778,.31,.326);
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
      w.panel(m.shutter,a+.68,b-.68,.06,8.37,-.41);
      for(let y=.23;y<8.35;y+=.16)w.panel(m.frame,a+.68,b-.68,y,y+.017,-.39);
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
