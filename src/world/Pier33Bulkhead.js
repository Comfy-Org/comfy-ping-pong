import { PlaneGeometry } from 'three';
import { corniceMoulding } from './PierBulkhead.js';
import { RoomReflectionProbe } from './RoomReflectionProbe.js';
import { archedBay } from './PierOne.js';
import { GroundSunMask } from './GroundSunMask.js';
import { bulkheadFinish } from './PierOneBulkhead.js';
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

function pavilion(batch,front,parent,m,solid){
  // Carry the hollow curve through the plaster, arch ring and cornice.
  // The vault straightens out at the plane of the recessed steel gate.
  const w=Object.create(front);
  w.point=(x,y,d)=>front.point(x,y,d-recess(x)*Math.max(0,1+Math.min(0,d)/2.47));
  archedBay(batch,w,m,0,5.83,6.05,4.85,12.90,.14,0);
  // The street elevation shows two distinct shoulders inside the ring.
  // Carry both down the jambs, fading to the shadow of the raised shutter.
  northPointArchStones(batch,w,m,{
    count:31,keyWidth:1.55,keyHeight:1.80,
    profile:[[.065,.16],[.03,.19],[-.04,.16],[-.09,.09],[-.11,.02],
      [-.11,-.22],[-.16,-.27],[-.23,-.28],[-.28,-.35],[-.28,-.48],
      [-.21,-.52],[-.21,-1.36],[-.26,-1.44],[-.53,-1.49],[-.60,-1.57],[-.60,-2.47]],
    liningStops:[[0,'#e1e0dc'],[.46,'#cac8c5'],[.65,'#aba8a6'],[.81,'#716e71'],[1,'#313135']]
  });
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
  front.panel(solid('#11171e'),-5.83,5.83,.04,6.10,-5.9);
  front.box(m.entryShade,-5.36,5.36,5.84,6.06,-5.92,-2.48);
  // The cross-braced frame is visible in silhouette behind the gate.
  for(const u of [-4.8,-1.6,1.6,4.8]){
    front.box(m.entryShade,u-.09,u+.09,.06,5.85,-5.7,-5.5);
    if(u<4.8)beam(batch,m.entryShade,front.point(u,3.1,-5.6),front.point(u+3.2,5.84,-5.6),.11);
  }
  const steel=solid('#475955'), shutter=solid('#42444a'), dark=solid('#191c21');
  front.panel(dark,-5.38,5.38,5.82,10.5,-2.52);
  for(let y=6.15;y<10.4;y+=.12){
    const r=5.23*Math.sqrt(1-((y-4.85)/5.55)**2);
    front.panel(shutter,-r,r,y,y+.105,-2.50);
  }
  front.box(dark,-5.32,5.32,5.82,6.13,-2.57,-2.35);
  // Set the screen behind the paired steel stanchions. The yellow
  // wheel guards in the frontal photo stop inside the existing portal.
  const guard=solid('#ae803a');
  for(const side of [-1,1]){
    const u=side*5.24,post=side*3.18;
    front.box(m.entryShade,u-.08,u+.08,.05,6.1,-5.92,-2.46);
    front.box(steel,post-.15,post+.15,.06,5.83,-2.94,-2.57);
    front.box(guard,post-.27,post+.27,.06,.91,-2.99,-2.48);
  }
  for(let i=0;i<=8;i++){
    const u=(i-4)*1.29;
    front.box(dark,u-.04,u+.04,.05,5.84,-3.15,-2.95);
    if(i<8)front.box(guard,u+.02,u+1.27,.08,.78,-3.1,-2.84);
  }
  for(const y of [.12,1.42,4.42,5.67])
    front.box(dark,-5.22,5.22,y,y+.086,-3.08,-2.99);
  front.box(m.reveal,-5.32,5.32,.02,.056,-5.92,-2.40);
}

// The former rail opening has a deep centre behind two shallow display bays.
// Dimensions from the Komoot and 4travel obliques are estimates, in metres.
function railStorefront(batch,w,m,glass,parent,a,b){
  const mid=(a+b)/2, r=(b-a)/2-1.05, inner=r*.6;
  const left=mid-r,right=mid+r,back=-1.36;
  const head=t=>5.24-.64*t*t;
  const {canvas,entryShade:steel,edge}=m;
  w.box(m.stucco,a,left,.055,6.52,-.46,0);
  w.box(m.stucco,right,b,.055,6.52,-.46,0);
  // A continuous segmental soffit over the stepped transom. Keep the
  // reveal open between the projecting side lights and the back wall.
  for(let i=0;i<20;i++){
    const t=i/10-1,l=mid+t*r,h=mid+(t+.1)*r;
    const y=head(t),z=head(t+.1);
    const strip=(mat,y0,d0,y1,d1)=>batch.quad(mat,w.point(l,y+y0,d0),w.point(h,z+y0,d0),
      w.point(h,z+y1,d1),w.point(l,y+y1,d1));
    batch.quad(m.stucco,w.point(l,y,0),w.point(h,z,0),w.point(h,6.52,0),w.point(l,6.52,0));
    strip(edge,0,0,0,back-.04);
    // Deep head rail laps the straight chords of the five panes.
    strip(steel,0,back-.02,-.08,back-.02);
    strip(m.joint,0,.04,.055,.04);
    strip(m.stone,.055,.075,.14,.075);
    strip(edge,.14,.075,.16,0);
  }
  w.box(m.frame,left,right,.03,.061,back,-.01);
  w.box(steel,left,right,.06,3.06,back-.08,back);
  w.box(steel,left,right,2.82,3.06,back,.04);
  const light=[2.94,4.75,3.63];
  for(let i=0;i<5;i++){
    const t=i*.4-1,l=mid+t*r,h=l+.4*r;
    const d=i===0||i===4 ? -.105 : back;
    const top=[head(t),head(t+.4)];
    batch.quad(steel,w.point(l,top[0]-.05,d+.025),w.point(h,top[1]-.05,d+.025),
      w.point(h,top[1]+.035,d+.025),w.point(l,top[0]+.035,d+.025));
    const pane={columns:[i,i+1],rows:[0,1],depth:d,filter:light};
    glass.addPanel(w,[l,h],[3.06,4.06],pane);
    batch.quad(m.reflection,w.point(l,3.06,d+.02),w.point(h,3.06,d+.02),
      w.point(h,top[1],d+.02),w.point(l,top[0],d+.02));
    glass.addPanel(w,[l,h],[4.06,5.24],{...pane,head:top});
    w.box(steel,l,h,4.025,4.095,d-.03,d+.06);
    for(const x of [l+.025,h-.025])w.panel(steel,x-.025,x+.025,3.04,head((x-mid)/r),d+.036);
  }
  for(const side of [-1,1]){
    const jamb=mid+side*inner,outer=mid+side*r;
    const l=Math.min(jamb,outer),h=Math.max(jamb,outer);
    // Glazed returns at right angles to the street.
    const sideWall=Object.create(w);
    sideWall.tx=-side*w.tz;sideWall.tz=side*w.tx;
    sideWall.point=(u,y,d)=>w.point(jamb-side*d,y,side*u);
    const span=side===1?[back,-.105]:[.105,-back];
    for(const [lo,hi] of [[.34,2.82],[3.06,4.06],[4.06,head(.6)]]){
      glass.addPanel(sideWall,span,[lo,hi],{columns:[0,1],rows:[0,1],depth:0,filter:lo<3?[.6,1,1.1]:light});
    }
    sideWall.box(steel,...span,4.025,4.095,-.02,.04);
    w.box(steel,l,h,.06,.34,back,-.06);
    glass.addPanel(w,[l,h],[.34,2.82],{columns:[0,1],rows:[0,1],depth:-.105,
      filter:side<0?[2.48,3.25,3.13]:[.67,.58,.43]});
    w.panel(m.reflection,l,h,.34,2.82,-.082);
    for(const x of [jamb,outer-side*.038])w.box(steel,x-.038,x+.038,.06,head((x-mid)/r),-.15,-.049);
    w.box(steel,jamb-.04,jamb+.04,.34,head(.6),back,back+.06);
    // Sloping fabric wings close against the barrel canopy.
    const start=mid+side*1.39;
    batch.quad(canvas,w.point(start,3.52,0),w.point(outer,3.52,0),
      w.point(outer,2.88,1.64),w.point(start,2.88,1.64));
    for(const x of [start,outer])batch.triangle(canvas,w.point(x,3.52,0),
      w.point(x,2.88,0),w.point(x,2.88,1.64));
    w.box(steel,Math.min(start,outer),Math.max(start,outer),2.83,2.88,0,1.64);
  }
  // Closed paired doors beneath the recessed header. The returns step
  // forward beside the doors, leaving a shadow line around both leaves.
  for(const sign of [-1,1]){
    const x=mid+sign*1.20;
    w.box(steel,x-.15,x+.15,.06,2.82,back,back+.54);
    const a=mid+sign*1.35,b=mid+sign*inner;
    glass.addPanel(w,[Math.min(a,b),Math.max(a,b)],[.34,2.82],
      {columns:[0,1],rows:[0,1],depth:back+.015,filter:[.54,.63,.68]});
  }
  w.box(steel,mid-1.35,mid+1.35,2.55,2.82,back,back+.54);
  for(const x of [mid-.52,mid+.52]){
    w.box(m.shutter,x-.505,x+.505,.07,2.54,back,back+.06);
    const pull=mid+Math.sign(x-mid)*.106;
    w.box(m.frame,pull-.026,pull+.026,.85,1.32,back+.06,back+.13);
    for(const dx of [-.24,.24])for(let j=0;j<5;j++){
      const y=.53+j*.40;
      w.panel(steel,x+dx-.11,x+dx+.11,y,y+.21,back+.07);
      glass.addPanel(w,[x+dx-.09,x+dx+.09],[y+.02,y+.19],
        {columns:[0,1],rows:[0,1],depth:back+.08,filter:[1,1.5,1.65]});
    }
  }
  const arc=x=>3.16+.66*(1-(x/1.4)**2);
  const point=(x,d)=>w.point(mid+x,arc(x),d);
  for(let i=0;i<16;i++){
    const l=(i-8)*.175,h=(i-7)*.175;
    batch.quad(canvas,point(l,-.10),point(h,-.10),point(h,2.36),point(l,2.36));
    batch.quad(canvas,w.point(mid+l,2.81,2.36),w.point(mid+h,2.81,2.36),point(h,2.36),point(l,2.36));
  }
  w.box(steel,mid-1.40,mid+1.40,2.77,2.82,-.1,2.36);
  for(const x of [mid-1.40,mid+1.40])w.box(canvas,x-.01,x+.01,2.82,3.16,-.10,2.36);
  facadeLettering(parent,w,'ALCATRAZ LANDING',mid,5.89,.11,6.74,.66,'#45413f','Arial');
}

// The landing return is blind below the four upper windows apart from
// two small, high openings by the queue. The old shop outlines remain.
function queueReturn(w,m){
  const end=w.length;
  w.box(m.stucco,0,end,.055,1.68,-.46,0);
  w.box(m.stucco,0,end,2.60,6.52,-.46,0);
  let edge=0;
  for(const x of [end-3.06,end-1.62]){
    w.box(m.stucco,edge,x-.34,1.68,2.60,-.46,0);
    w.panel(m.frame,x-.34,x+.34,1.68,2.60,-.32);
    edge=x+.34;
  }
  w.box(m.stucco,edge,end,1.68,2.60,-.46,0);
  w.box(m.edge,0,end,.055,.84,-.06,.048);
  for(const x of [end*.32,end*.66]){
    w.panel(m.joint,x-1.19,x+1.19,3.46,4.78,.012);
    w.panel(m.stucco,x-1.16,x+1.16,3.49,4.75,.016);
  }
}

// In the August street view the last opening at the landing is a door.
// The paired lower openings have a splayed plaster throat behind a raised
// frame. Depths and the obscured bottom of the closed leaf are estimates.
function landingShop(w,m,glass,a,b,sill,corner){
  const mid=(a+b)/2,offset=(b-a)*.176,half=1.04;
  const first=mid-offset,last=mid+offset,head=4.83;
  const wall=(l,r,y,h)=>w.box(m.stucco,l,r,y,h,-.45,0);
  wall(a,b,head,sill);
  wall(a,first-half,.055,head);
  wall(first+half,last-half,.055,head);
  wall(last+half,b,.055,head);
  for(const x of [first,last]){
    const door=corner&&x===last,foot=door ? .055 : .92;
    const l=x-half,r=x+half,innerLeft=l+.15,innerRight=r-.15;
    if(!door){
      wall(l,r,.055,foot);
      w.box(m.edge,l-.13,r+.13,foot-.095,foot,-.48,.105);
    }
    // The bevels meet the glass behind the pilaster plane.
    for(const [u,v] of [[l,innerLeft],[r,innerRight]]){
      w.batch.quad(m.reveal,w.point(u,foot,0),w.point(v,foot,-.49),
        w.point(v,head-.14,-.49),w.point(u,head,0));
      w.box(m.stone,Math.min(u,2*u-v),Math.max(u,2*u-v),foot,head,-.02,.064);
    }
    w.batch.quad(m.entryShade,w.point(l,head,0),w.point(r,head,0),
      w.point(innerRight,head-.14,-.49),w.point(innerLeft,head-.14,-.49));
    w.box(m.stone,l-.15,r+.15,head,head+.145,-.02,.064);
    const split=door?2.58:3.09;
    const sash=(lo,hi,n,rows,tint)=>{
      glass.addPanel(w,[innerLeft,innerRight],[lo,hi],{columns:[0,n],rows:[0,rows],depth:-.49,filter:tint});
      w.panel(m.reflection,innerLeft,innerRight,lo,hi,-.465);
      for(let j=0;j<=n;j++){
        const u=innerLeft+(innerRight-innerLeft)*j/n;
        const bar=j===0||j===n||door ? .052 : .019;
        w.box(m.frame,u-bar,u+bar,lo,hi,-.51,-.41);
      }
      for(let j=1;j<rows;j++){
        const y=lo+(hi-lo)*j/rows;
        w.panel(m.frame,innerLeft,innerRight,y-.022,y+.022,-.40);
      }
    };
    if(door)w.box(m.frame,innerLeft,innerRight,foot,.60,-.5,-.40);
    sash(door ? .60 : foot,split,door?2:4,door?1:4,[.29,.29,.28]);
    sash(split,head-.14,4,3,[.42,.39,.34]);
    w.box(m.frame,innerLeft,innerRight,split-.06,split+.06,-.50,-.37);
  }
  // A low band of scored render ends at the door jamb.
  const stop=corner?last-half-.15:b;
  w.box(m.edge,a,stop,.056,.22,-.025,.057);
  for(const y of [.29,.78])w.panel(m.joint,a,stop,y,y+.018,.009);
}

function wingAwning(batch,w,m,a,b){
  const top=3.87,lip=3.02,depth=1.90;
  batch.quad(m.canvas,w.point(a,top,-.02),w.point(b,top,-.02),
    w.point(b,lip,depth),w.point(a,lip,depth));
  for(const x of [a,b])batch.triangle(m.canvas,w.point(x,top,-.02),
    w.point(x,lip,-.02),w.point(x,lip,depth));
  w.box(m.entryShade,a,b,lip-.075,lip,-.02,depth);
}

// One folded profile through each bend. Intersect the offset wall lines
// so the projecting fascia has no exposed box ends at the queue corner.
function landingCornice(batch,m,runs){
  const path={point(i,y,d){
    if(i===0)return runs[0].wall.point(runs[0].start,y,d);
    const {wall,end}=runs[i-1];
    if(i===runs.length)return wall.point(end,y,d);
    const next=runs[i].wall,k=d/(1+wall.tx*next.tx+wall.tz*next.tz);
    const [x,,z]=wall.point(end,y,0);
    return [x-k*(wall.tz+next.tz),y,z+k*(wall.tx+next.tx)];
  }};
  const edge=Array.from({length:runs.length+1},(_,i)=>[i,0]);
  corniceMoulding(batch,path,edge,
    [[8.53,-.04],[8.53,.15],[8.65,.15],[8.74,-.04]],
    [m.joint,m.stone,m.edge,m.edge]);
  corniceMoulding(batch,path,edge,
    [[9.37,-.05],[9.37,.10],[9.46,.15],[9.55,.15],[9.59,.29],
      [9.70,.32],[9.88,.49],[9.97,.61],[10.12,.61],[10.18,.14],[10.29,-.05]],
    [m.joint,m.edge,m.stone,m.joint,m.stone,m.edge,m.soffit,m.stone,m.edge,m.stone,m.edge]);
  corniceMoulding(batch,path,edge,
    [[10.87,-.04],[10.90,.13],[11.06,.17],[11.13,.21],[11.23,.21],[11.23,-.38],[10.94,-.38]],
    [m.joint,m.stone,m.edge,m.stone,m.roof,m.edge,m.edge]);
}

// The narrow bays at the two shoulders are entrances, with the same
// high transom as the window bays. Keep both closed inside the wall.
function shoulderDoor(w,m,glass,wood,a,b,sill){
  const x=(a+b)/2;
  const l=x-.99,r=x+.99;
  w.box(m.stucco,a,l,.055,4.62,-.46,0);
  w.box(m.stucco,r,b,.055,4.62,-.46,0);
  w.box(m.stucco,a,b,4.62,sill,-.46,0);
  w.box(m.stone,l-.14,r+.14,4.62,4.76,-.43,.05);
  for(const u of [l-.14,r])w.box(m.stone,u,u+.14,.055,4.62,-.43,.05);
  w.panel(m.entryShade,l,r,.055,4.62,-.45);
  glass.addPanel(w,[l+.06,r-.06],[2.52,4.56],{
    columns:[0,5],rows:[0,4],depth:-.41,filter:[.39,.36,.32]});
  for(let i=1;i<5;i++){
    const u=l+.06+i*(r-l-.12)/5;
    w.panel(m.frame,u-.024,u+.024,2.52,4.56,-.38);
  }
  for(const y of [3.01,3.52,4.03])w.box(m.frame,l,r,y-.03,y+.03,-.41,-.34);
  for(const u of [l,x]){
    w.box(wood,u,u+.985,.055,2.52,-.44,-.32);
    w.panel(m.entryShade,u+.095,u+.89,.96,2.40,-.31);
    w.box(wood,u+.10,u+.88,.19,.80,-.32,-.29);
  }
}

// Five projecting hoods in the street elevation. The single
// door hood is taller than the paired window hoods. Depths estimated.
function northAwnings(batch,w,solid,north,left){
  const cloth=solid('#b64250'),fold=solid('#842e40'),lining=solid('#432332');
  function hood(x,door){
    const a=x-1.19,b=x+1.19,top=door?5.12:4.74,lip=3.64,d=door?2.06:1.64;
    const profile=[[top,0],[lip+.11,d-.06],[lip,d],[lip-.24,d]];
    for(let i=1;i<profile.length;i++){
      const [y,z]=profile[i-1],[h,t]=profile[i];
      batch.quad(cloth,w.point(a,y,z),w.point(b,y,z),w.point(b,h,t),w.point(a,h,t));
    }
    for(const u of [a,b]){
      batch.quad(fold,w.point(u,top,0),w.point(u,lip+.11,d-.06),
        w.point(u,lip,d),w.point(u,lip,0));
    }
    w.box(lining,a,b,lip-.045,lip,0,d-.01);
    w.box(fold,a,b,lip-.27,lip-.24,d-.022,d);
  }
  for(const i of [3,4]){
    const width=north[i+1]-north[i],mid=north[i]+width/2;
    for(const side of [-1,1])hood(mid+side*width*.175,false);
  }
  hood((north.at(-1)+left)/2,true);
  return cloth;
}

export function buildPier33Bulkhead(batch,wall,solid,parent,b,finish,glass,frontageWalk){
  const front=wall(b.at(-1),b[0]), end=wall(b[0],b[2]);
  const at=(s,d)=>{const [x,,z]=front.point(s,0,d);return [x,z];};
  function aligned(w){
    const stucco=finish.stucco.clone();
    stucco.userData.wallBasis=[w.tx,w.tz];
    return {...finish,stucco};
  }
  const m=aligned(front);
  m.joint=solid('#808185');
  m.edge=solid('#a6a8ae');
  pavilion(batch,wall(at(axis,0),at(axis+1,0)),parent,m,solid);
  const left=axis-half,right=axis+half;
  const north=Array.from({length:6},(_,i)=>(left-4.85)*i/5);
  const streetStone=m.stone.clone();
  const restaurant={...m,stone:streetStone,sashReveal:solid('#85858a')};
  pier29Wing(front,restaurant,glass,[...north,left],{cornice:false,storefronts:{
    5:(a,b,sill)=>shoulderDoor(front,restaurant,glass,m.iron,a,b,sill)
  }});
  const redCanvas=northAwnings(batch,front,solid,north,left);
  const wide=(front.length-right-4.85)/3;
  const south=[right,right+4.85,front.length-2*wide,front.length-wide,front.length];
  const landing={...aligned(front),stone:streetStone};
  bulkheadFinish(front,landing);
  landing.stucco.map.repeat.set(1/11.5,1/11.4);
  landing.stucco.color.set('#e3e4e6');
  landing.stucco.emissiveIntensity=.21;
  landing.canvas=solid('#554b50');
  landing.soffit=solid('#9d9b99');
  // Baked from the public walk opposite the landing entrance. Keep the
  // reflected palm line in street space as the viewer passes the bays.
  const probe=new RoomReflectionProbe(new URL('./textures/landing-front-glass.webp',import.meta.url).href,{
    origin:at((south[2]+south[3])/2,0),axis:[front.tx,front.tz],
    min:[-29,.05,-3],max:[27,30,24],capture:[0,1.85,2.65]
  });
  landing.reflection=solid('#27292e',.24);
  Object.assign(landing.reflection,{transparent:true,opacity:.48,depthWrite:false,forceSinglePass:true});
  probe.apply(landing.reflection,{strength:.71,normalWeight:.24,blur:.45});
  pier29Wing(front,landing,glass,south,{corner:true,cornice:false,storefronts:{
    0:(a,b,sill)=>shoulderDoor(front,landing,glass,solid('#856247'),a,b,sill),
    1:(a,b,sill)=>landingShop(front,landing,glass,a,b,sill,false),
    2:(a,b)=>railStorefront(batch,front,landing,glass,parent,a,b),
    3:(a,b,sill)=>landingShop(front,landing,glass,a,b,sill,true)
  }});
  for(const i of [1,3])wingAwning(batch,front,landing,south[i]+.91,south[i+1]-.91);

  // The rusticated strips spring from full-height base blocks. Extend
  // them down to the plinth, staying within the existing pilaster line.
  for(const [x,width] of [...north.slice(1).map(x=>[x,.87]),...south.slice(1,-1).map(x=>[x,.78])]){
    front.box(streetStone,x-width,x+width,.055,1.34,0,.135);
    front.box(m.edge,x-width,x+width,.055,.23,.135,.145);
  }
  front.box(streetStone,front.length-1.11,front.length+.145,.055,1.34,0,.145);
  const side={...landing,stone:m.stone,stucco:landing.stucco.clone()};
  side.stucco.userData.wallBasis=[end.tx,end.tz];
  pier29Wing(end,side,glass,[0,end.length],{returnWall:true,cornice:false,
    storefronts:{0:()=>queueReturn(end,side)}
  });

  // Fit the flat roof behind the curved wall and follow the two bends
  // of the landing return. The coping continues around the court side.
  const lip=sample([[-8,0],[8,0]]).map(([x])=>at(axis+x,-.36-recess(x)));
  batch.floor(m.roof,[at(0,-.35),...lip,at(front.length,-.35),b[2],b[3],b[4],b[11],b[12]],10.95);
  const runs=[{wall:front,start:right,end:front.length},{wall:end,end:end.length}];
  for(const [i,j] of [[2,3],[3,4],[4,11],[11,12]]){
    const back=wall(b[i],b[j]);
    if(i===2 || i===3){
      // Continue the scored return and stepped fascia around the two
      // court bends. The back is obscured in the landing views, so use
      // estimated blind bays and keep the base on the existing wall line.
      const face=landing.stucco.clone();
      face.userData.wallBasis=[back.tx,back.tz];
      const span=back.length/2;
      back.box(landing.edge,0,back.length,.055,.84,-.24,.01);
      back.box(face,0,back.length,.84,1.34,-.24,.01);
      back.box(face,0,back.length,1.34,8.53,-.30,-.16);
      for(const [a,b] of [[0,.86],[span-.52,span+.52],[back.length-.86,back.length]]){
        back.box(landing.joint,a,b,1.34,8.53,-.17,-.03);
        for(let j=0;j<11;j++){
          const y=1.34+j*.655;
          back.box(landing.stone,a,b,y+.039,Math.min(y+.655,8.53),-.04,.01);
        }
      }
      back.box(landing.edge,0,back.length,6.42,6.52,-.18,-.05);
      back.box(face,0,back.length,8.53,11.08,-.24,.01);
      runs.push({wall:back,end:back.length});
    }else{
      back.box(m.stucco,0,back.length,i===4?8.28:.055,11.08,-.24,.01);
      back.box(m.edge,0,back.length,10.76,10.88,-.24,.075);
      back.box(m.stone,-.08,back.length+.08,11.04,11.17,-.30,.13);
    }
  }
  landingCornice(batch,side,runs);
  landingCornice(batch,side,[{wall:front,start:0,end:left}]);

  // Project the same shadow onto the broad plaster bays and the pavement.
  // Include the cove in the wall mask only. At this sun angle its shadow
  // falls above the upper sash. The oblique return is in open shade.
  const sun=GroundSunMask.fromTriangles([
    [batch.parts.get(landing.canvas),'#fff'],[batch.parts.get(redCanvas),'#fff'],
    [batch.parts.get(landing.soffit),'#0f0']
  ],{
    origin:at(-2,-8),axisU:[front.tx,front.tz],axisV:[-front.tz,front.tx],
    size:[front.length+3,11],throwPerMetre:[-.806,-.54],referenceHeight:.055,
    shade:[.49,.55,.67]
  });
  sun.apply(frontageWalk,[1,0,0]);
  sun.apply(landing.stucco,[0,1,0]);
  sun.apply(streetStone,[0,1,0]);
  sun.apply(restaurant.stucco,[0,1,0]);
  for(const [i,j] of [[9,10],[10,11]]){
    const back=wall(b[i],b[j]);
    back.box(m.stucco,0,back.length,.055,10.95,-.1,.1);
  }
  // Render-only infill under the inset walk edge and recessed gate.
  batch.floor(frontageWalk,[at(0,.85),at(front.length,.85),at(front.length,-.6),
    at(right,-.6),at(right,-2.55),at(left,-2.55),at(left,-.6),at(0,-.6)],.049);
}
