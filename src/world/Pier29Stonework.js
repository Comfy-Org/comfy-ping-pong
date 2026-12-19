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

  const rake=[[-12.63,12.91],[-8.14,12.91],[-7.89,12.72],[0,15.64],
    [7.89,12.72],[8.14,12.91],[12.63,12.91]];
  const moulding=[[.07,-.03],[.07,.54],[0,.60],[-.14,.60],[-.21,.46],[-.26,.36],
    [-.29,.27],[-.50,.16],[-.54,.22],[-.63,.21],[-.66,-.03]];
  corniceMoulding(batch,w,rake,moulding,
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
