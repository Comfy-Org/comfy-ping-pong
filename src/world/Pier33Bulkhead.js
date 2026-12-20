import { PlaneGeometry } from 'three';
import { archedBay } from './PierOne.js';
import { facadeLettering } from './FacadeLettering.js';
import { beam, turned } from './WaterfrontFixtures.js';
import { northPointArchStones, northPointEntrancePier } from './Pier31Facade.js';
import { dentilledPediment, pier29Wing } from './Pier29Stonework.js';

// Port historic district nomination, section 7, p.103. The curved parapet,
// tapered piers, six north and four south bays and converted rail portal are
// documented. Recess, heights and bay widths are estimates from the Port
// leasing photo, Reel SF's waterfront view and the overhead footprint.
const axis=62.8, half=12.55;
const recess=x=>1.08*Math.max(0,1-(x/7.95)**2);

function sample(edge){
  const points=[edge[0]];
  for(let i=1;i<edge.length;i++){
    const [a,y]=edge[i-1],[b,h]=edge[i];
    const n=Math.ceil((b-a)/.55);
    for(let j=1;j<n;j++)points.push([a+(b-a)*j/n,y+(h-y)*j/n]);
    points.push(edge[i]);
  }
  return points;
}

function pavilion(batch,front,parent,m){
  // Carry the hollow curve through the plaster, arch ring and cornice.
  // The vault straightens out at the plane of the recessed steel gate.
  const w=Object.create(front);
  w.point=(x,y,d)=>front.point(x,y,d-recess(x)*Math.max(0,1+Math.min(0,d)/2.47));
  archedBay(batch,w,m,0,5.83,6.05,4.85,12.90,.14,0);
  northPointArchStones(batch,w,m,{count:31,keyWidth:1.55,keyHeight:1.80});
  for(const side of [-1,1]){
    northPointEntrancePier(batch,w,m,side,(4.85-1.96)/4);
    const span=(a,b)=>side<0?[-b,-a]:[a,b];
    w.box(m.stucco,...span(5.83,8.2),1.96,12.89,-.32,0);
    w.panel(m.glass,...span(9.98,10.58),2.17,4.07,-.174);
    w.box(m.edge,...span(9.86,10.70),2.08,2.14,-.20,.33);
  }

  const crest=sample([[-half,13.94],[-8,13.94],[-8,13.47],[-1.44,15.97],
    [-1.44,16.48],[1.44,16.48],[1.44,15.97],[8,13.47],[8,13.94],[half,13.94]]);
  const rake=[[-12.65,12.93],[-8.10,12.93],[-7.93,12.80],[0,15.78],
    [7.93,12.80],[8.10,12.93],[12.65,12.93]];
  dentilledPediment(batch,w,m,crest,rake,sample(rake));
  const [x,,z]=front.point(0,0,-1.44);
  turned(batch,m.lip,x,z,[[15.9,.068],[23.55,.035],[23.61,.07],[23.72,.018]],10);

  // Follow the concave face with the existing pier identifier.
  const sign=facadeLettering(parent,w,'· PIER 33 ·',0,13.66,.052,5.35,1.46,'#434345','Georgia',{archRise:.28,weight:500});
  sign.geometry.dispose();
  sign.geometry=new PlaneGeometry(5.35,1.46,20);
  const pos=sign.geometry.attributes.position;
  for(let i=0;i<pos.count;i++)pos.setZ(i,recess(0)-recess(pos.getX(i)));
  sign.geometry.computeVertexNormals();

  // A raised corrugated transom above the dark screened gate. Close the
  // sightline inside the bulkhead, short of the shed behind it.
  front.panel(m.entryShade,-5.83,5.83,.04,6.10,-5.9);
  front.box(m.entryShade,-5.36,5.36,5.84,6.06,-5.92,-2.48);
  // The cross-braced frame is visible in silhouette behind the gate.
  for(const u of [-4.8,-1.6,1.6,4.8]){
    front.box(m.iron,u-.09,u+.09,.06,5.85,-5.7,-5.5);
    if(u<4.8)beam(batch,m.iron,front.point(u,3.1,-5.6),front.point(u+3.2,5.84,-5.6),.11);
  }
  front.box(m.iron,-5.38,5.38,5.81,10.5,-2.65,-2.51);
  for(let y=6.15;y<10.4;y+=.12){
    const r=5.23*Math.sqrt(1-((y-4.85)/5.55)**2);
    front.panel(m.shutter,-r,r,y,y+.105,-2.50);
  }
  front.box(m.frame,-5.32,5.32,5.82,6.13,-2.57,-2.35);
  for(const side of [-1,1]){
    const u=side*5.24;
    front.box(m.entryShade,u-.08,u+.08,.05,6.1,-5.92,-2.46);
  }
  for(const u of [-4,-2,0,2,4])
    front.box(m.iron,u-.065,u+.065,.05,5.84,-3.15,-2.95);
  for(const y of [.12,1.42,4.42,5.67])
    front.box(m.iron,-5.22,5.22,y,y+.086,-3.08,-2.99);
  front.box(m.reveal,-5.32,5.32,.02,.056,-5.92,-2.40);
}

function awning(batch,w,cloth,a,b){
  batch.quad(cloth,w.point(a,3.84,0),w.point(b,3.84,0),
    w.point(b,3.12,1.78),w.point(a,3.12,1.78));
  w.panel(cloth,a,b,2.94,3.12,1.78);
}

function railStorefront(batch,w,m,glass,parent,a,b){
  const mid=(a+b)/2, r=(b-a)/2-1.05;
  const head=t=>4.57+.76*(1-t*t);
  w.box(m.stucco,a,mid-r,.055,6.52,-.46,0);
  w.box(m.stucco,mid+r,b,.055,6.52,-.46,0);
  for(let i=0;i<8;i++){
    const t=i/4-1,l=mid+t*r,h=l+r/4;
    const y=head(t),z=head(t+.25);
    batch.quad(m.stucco,w.point(l,y,0),w.point(h,z,0),w.point(h,6.52,0),w.point(l,6.52,0));
    batch.quad(m.edge,w.point(l,y,0),w.point(h,z,0),w.point(h,z,-.4),w.point(l,y,-.4));
    glass.addPanel(w,[l,h],[.12,5.33],{columns:[i,i+1],rows:[0,4],head:[y,z],depth:-.32,filter:[.49,.58,.60]});
    w.box(m.frame,l,l+.072,.06,y,-.35,-.23);
  }
  w.panel(m.iron,mid-r,mid+r,.05,5.34,-.43);
  w.box(m.frame,mid-r,mid+r,3.05,3.23,-.34,-.21);
  facadeLettering(parent,w,'ALCATRAZ LANDING',mid,5.87,.11,6,.59,'#454a48','Arial');
}

export function buildPier33Bulkhead(batch,wall,solid,parent,b,finish,glass,concrete){
  const front=wall(b.at(-1),b[0]), end=wall(b[0],b[2]);
  const at=(s,d)=>{const [x,,z]=front.point(s,0,d);return [x,z];};
  function aligned(w){
    const stucco=finish.stucco.clone();
    stucco.userData.wallBasis=[w.tx,w.tz];
    return {...finish,stucco};
  }
  const m=aligned(front);
  pavilion(batch,wall(at(axis,0),at(axis+1,0)),parent,m);
  const left=axis-half,right=axis+half;
  const north=Array.from({length:6},(_,i)=>(left-4.85)*i/5);
  pier29Wing(front,m,glass,[...north,left]);
  const wide=(front.length-right-4.85)/3;
  const south=[right,right+4.85,front.length-2*wide,front.length-wide,front.length];
  pier29Wing(front,m,glass,south,{corner:true,storefront:{
    bay:2,build:(a,b)=>railStorefront(batch,front,m,glass,parent,a,b)
  }});
  const cloth=solid('#a49886');
  for(let i=1;i<=3;i++)awning(batch,front,cloth,south[i]+.68,south[i+1]-.68);
  pier29Wing(end,aligned(end),glass,[0,end.length],{returnWall:true});

  // Fit the flat roof behind the curved wall and follow the two bends
  // of the landing return. The coping continues around the court side.
  const lip=sample([[-8,0],[8,0]]).map(([x])=>at(axis+x,-.36-recess(x)));
  batch.floor(m.roof,[at(0,-.35),...lip,at(front.length,-.35),b[2],b[3],b[4],b[11],b[12]],10.95);
  for(const [i,j] of [[2,3],[3,4],[4,11],[11,12]]){
    const back=wall(b[i],b[j]);
    back.box(m.stucco,0,back.length,i===4?8.28:.055,11.08,-.24,.01);
    back.box(m.edge,0,back.length,10.76,10.88,-.24,.075);
    back.box(m.stone,-.08,back.length+.08,11.04,11.17,-.30,.13);
  }
  for(const [i,j] of [[9,10],[10,11]]){
    const back=wall(b[i],b[j]);
    back.box(m.stucco,0,back.length,.055,10.95,-.1,.1);
  }
  // Render-only infill under the inset walk edge and recessed gate.
  batch.floor(concrete,[at(0,.85),at(front.length,.85),at(front.length,-.6),
    at(right,-.6),at(right,-2.55),at(left,-2.55),at(left,-.6),at(0,-.6)],.049);
}
