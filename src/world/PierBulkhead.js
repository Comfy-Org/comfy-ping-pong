// The monumental pavilions at Piers 3 and 5 share a classical arch and pediment.
import { archedBay, pierPoint as xy } from './PierOne.js';
import { facadeLettering } from './FacadeLettering.js';
import { turned, beam } from './WaterfrontFixtures.js';

export function buildPierPavilion(batch,front,parent,m,number){
  const entryHalf=4.92,spring=5.18,rise=4.82,shoulder=12.4;
  const face=(a,b,y,h,d=0)=>front.box(m.stucco,a,b,y,h,-.27,d);
  archedBay(batch,front,m,0,entryHalf,rise,spring,shoulder,2.1,1.45);
  // Dark mortar between the light radial stones, and a bevel returning into the vault.
  for(let j=0;j<24;j++){
    const angle=j*Math.PI/24, next=(j+1)*Math.PI/24;
    const edge=(a,r,h,d)=>front.point(r*Math.cos(a),spring+h*Math.sin(a),d);
    batch.quad(m.reveal,edge(angle,entryHalf,rise,.02),edge(next,entryHalf,rise,.02),
      edge(next,entryHalf+1.45,rise+1.45,.02),edge(angle,entryHalf+1.45,rise+1.45,.02));
    batch.quad(m.trim,edge(angle,entryHalf,rise,.08),edge(next,entryHalf,rise,.08),
      edge(next,entryHalf-.18,rise-.18,-.23),edge(angle,entryHalf-.18,rise-.18,-.23));
  }
  for(const s of [-1,1]){
    const a=s<0?-12.1:entryHalf,b=s<0?-entryHalf:13.1;
    face(a,b,.05,shoulder);
    const pilaster=s<0?a:b-.47;
    front.box(m.trim,pilaster,pilaster+.47,.1,13.13,-.04,.17);
    front.box(m.reveal,a,b,10.89,11.06,.01,.10);
    front.box(m.trim,a,b,11.06,11.22,.01,.21);
    const field=s*9.19;
    front.box(m.trim,field-1.45,field+1.45,.85,1.20,0,.22);
    const plaque=s*6.43;
    front.box(m.reveal,plaque-.43,plaque+.43,2.04,2.47,.04,.13);
    front.panel(m.sash,plaque-.39,plaque+.39,2.08,2.43,.14);
    front.box(m.reveal,s*entryHalf-.035,s*entryHalf+.035,.05,spring,-2.1,0);
    for(let y=.15;y<spring;y+=.53){
      const lo=s<0?-entryHalf-1.45:entryHalf;
      front.box(m.trim,lo,lo+1.45,y,Math.min(spring,y+.49),-.04,.10);
    }
    front.box(m.trim,a,b,.52,.73,-.02,.17);
    front.panel(m.glass,s*9.25-.32,s*9.25+.32,1.99,3.72,.025);
  }
  const crown=[[-12.1,13.55],[-8.5,13.55],[-7.1,13.36],[-1.40,16.48],[-1.31,16.75],
    [1.31,16.75],[1.40,16.48],[7.1,13.36],[8.5,13.55],[13.1,13.55]];
  for(let i=1;i<crown.length;i++){
    const [a,h]=crown[i-1],[b,k]=crown[i];
    batch.quad(m.stucco,front.point(a,shoulder,0),front.point(b,shoulder,0),front.point(b,k,0),front.point(a,h,0));
    batch.quad(m.roof,front.point(a,h,-11.8),front.point(b,k,-11.8),front.point(b,k,0),front.point(a,h,0));
    for(const [lo,hi,d,mat] of [[-.85,-.69,.19,m.reveal],[-.45,-.18,.28,m.trim],[-.17,.05,.35,m.roof]]){
      batch.quad(mat,front.point(a,h+lo,d),front.point(b,k+lo,d),front.point(b,k+hi,d),front.point(a,h+hi,d));
    }
    const n=Math.floor((b-a)/.28);
    for(let j=0;j<n;j++){
      const t=(j+.5)/n,x=a+t*(b-a),y=h+t*(k-h);
      front.box(m.trim,x-.075,x+.075,y-.69,y-.45,.04,.17);
    }
  }
  for(const [x,h] of [crown[0],crown.at(-1)]){
    front.box(m.stucco,x-.045,x+.045,10.8,h,-11.8,0);
  }
  facadeLettering(parent,front,'· P I E R · '+number+' ·',0,13.77,.025,4.70,1.07,'#474746');
  const [fx,,fz]=front.point(0,0,-1.59);
  turned(batch,m.iron,fx,fz,[[16.35,.065],[23.2,.045],[23.28,.075],[23.34,.01]],10);
  // The recessed steel transom spans the opening in both bulkheads.
  front.box(m.sash,-entryHalf,entryHalf,3.84,4.28,-2.19,-2.1);
  front.panel(m.smoke,-entryHalf,entryHalf,4.27,spring,-2.18);
  for(let j=0;j<32;j++){
    const rim=k=>front.point(entryHalf*Math.cos(k*Math.PI/32),spring+rise*Math.sin(k*Math.PI/32),-2.18);
    batch.triangle(m.smoke,front.point(0,spring,-2.18),rim(j),rim(j+1));
  }
  for(let j=-6;j<=6;j++){
    const x=j*.72,h=spring+rise*Math.sqrt(1-(x/entryHalf)**2);
    front.box(m.iron,x-.056,x+.056,4.25,h,-2.16,-2.1);
  }
  for(let y=4.9;y<spring+rise;y+=.68){
    const span=entryHalf*Math.sqrt(1-(Math.max(0,y-spring)/rise)**2);
    front.box(m.iron,-span,span,y,y+.068,-2.16,-2.1);
  }
}

export function streetLamp(batch,wall,m,u,v,height){
  const w=wall(xy([u,v]),xy([u+1,v])),[x,z]=xy([u,v]);
  turned(batch,m.iron,x,z,[[0,.34],[.19,.36],[.25,.29],[.48,.24],[.54,.27],[.68,.20],
    [1.12,.15],[height-.35,.095],[height,.12],[height+.14,.07]],12);
  for(const s of [-1,1]){
    const arm=[[0,height-.32],[s*.54,height+.18],[s*1.03,height+.25],[s*1.15,height+.12]];
    for(let i=1;i<arm.length;i++)beam(batch,m.iron,w.point(...arm[i-1],0),w.point(...arm[i],0),.075);
    const [lx,,lz]=w.point(s*1.15,height+.12,0);
    turned(batch,m.iron,lx,lz,[[height-.25,.21],[height-.16,.24],[height+.02,.10],[height+.17,.055]],12);
    turned(batch,m.lamp,lx,lz,[[height-.70,.060],[height-.61,.16],[height-.38,.218],[height-.25,.20]],12);
  }
}
