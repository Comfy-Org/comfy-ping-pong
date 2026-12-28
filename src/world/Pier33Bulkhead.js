import { CanvasTexture, PlaneGeometry, TextureLoader, RepeatWrapping, SRGBColorSpace } from 'three';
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

// The street elevation shows a broad continuous sill below the two
// recessed lights. Follow the bow of the gate, including the short
// returns around each projecting shoulder. Section depths are estimates.
function landingPlinth(batch,w,m,side,radius,end){
  const path=sample([[radius,0],[7.95,0]]);
  const rim={point(u,y,d){
    if(u<end)return w.point(side*u,y,d);
    return w.point(side*(end-.37+d),y,u>end?-.40:d);
  }};
  corniceMoulding(batch,rim,[...path,[end,0],[end+1,0]],[
    [.055,-.32],[.055,.31],[.22,.31],[.30,.265],[.91,.265],
    [.99,.34],[1.08,.34],[1.14,.21],[1.58,.21],[1.67,.285],
    [1.78,.37],[1.89,.37],[1.96,.30],[1.96,-.32]],
    [m.joint,m.joint,m.stone,m.base,m.edge,m.stone,m.edge,m.stucco,
      m.joint,m.edge,m.stone,m.stone,m.stone,m.stucco]);
}

// The curved entrance is outside the moving shadow camera. Project
// the cornice and stone surround onto the plaster in elevation, using
// the rake stations so the cast follows the steps in the silhouette.
function entrancePlaster(w,source,rake){
  const canvas=document.createElement('canvas');
  canvas.width=1024;canvas.height=768;
  const ctx=canvas.getContext('2d');
  const tile=source.map.image;
  for(let i=0;i<2;i++)for(let j=0;j<3;j++)ctx.drawImage(tile,i*512,j*256,512,256);
  ctx.setTransform(40,0,0,-40,512,768);
  const cast=(line,dx,dy,alpha)=>{
    ctx.beginPath();
    for(const [u,y] of line)ctx.lineTo(u,y);
    for(let i=line.length-1;i>=0;i--)ctx.lineTo(line[i][0]+dx,line[i][1]+dy);
    ctx.fillStyle='rgba(39,47,67,'+alpha+')';
    ctx.fill();
  };
  const ledge=[[-14,12.93],...rake,[14,12.93]];
  cast(ledge,-.78,-1.53,.34);
  cast(ledge,-.46,-1.01,.18);
  for(const sign of [-1,1]){
    cast([[sign*7.96,10.86],[sign*13,10.86]],-.25,-.32,.27);
    cast([[sign*7.94,1.96],[sign*8.12,10.74]],-.24,-.34,.23);
  }
  const arch=[[7.40,1.96]];
  for(let j=0;j<=48;j++){
    const t=j*Math.PI/48;
    arch.push([7.40*Math.cos(t),4.85+7.62*Math.sin(t)]);
  }
  arch.push([-7.40,1.96]);
  cast(arch,-.23,-.32,.31);
  const map=new CanvasTexture(canvas);
  map.colorSpace=SRGBColorSpace;
  map.anisotropy=4;
  map.repeat.set(1/25.6,1/19.2);
  map.offset.x=.5-(w.origin[0]*w.tx+w.origin[1]*w.tz)/25.6;
  const plaster=source.clone();
  plaster.map=plaster.emissiveMap=map;
  plaster.color.set('#c9cbd1');
  plaster.emissiveIntensity=.24;
  return plaster;
}

function pavilion(batch,front,parent,finish,solid){
  // Carry the hollow curve through the plaster, arch ring and cornice.
  // The vault straightens out at the plane of the recessed steel gate.
  const w=Object.create(front);
  w.point=(x,y,d)=>front.point(x,y,d-recess(x)*Math.max(0,1+Math.min(0,d)/2.47));
  const crest=sample([[-half,14.18],[-8,14.18],[-8,13.47],[-1.44,15.97],
    [-1.44,16.64],[1.44,16.64],[1.44,15.97],[8,13.47],[8,14.18],[half,14.18]]);
  const rake=[[-12.65,12.93],[-8.10,12.93],[-7.93,12.80],[0,15.78],
    [7.93,12.80],[8.10,12.93],[12.65,12.93]];
  const m={...finish,stucco:entrancePlaster(w,finish.stucco,rake),base:solid('#c3c3c5')};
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
    northPointEntrancePier(batch,w,m,side,(4.85-1.96)/4,landingPlinth);
    const span=(a,b)=>side<0?[-b,-a]:[a,b];
    w.box(m.stucco,...span(5.83,8.2),1.96,12.89,-.32,0);
    w.panel(m.entryShade,...span(9.98,10.58),2.17,4.07,-.174);
    for(let i=1;i<6;i++){
      const y=2.14+i*.32;
      w.box(m.iron,...span(9.94,10.62),y,y+.043,-.17,-.083);
    }
    w.box(m.edge,...span(9.86,10.70),2.08,2.14,-.20,.33);
  }

  // Fold the complete raking profile around the outer corners. At
  // each mitre the projection along the face equals the overhang.
  const rim={point(x,y,d){
    if(Math.abs(x)<rake.at(-1)[0])return w.point(x,y,d);
    return front.point(Math.sign(x)*(half+d),y,Math.abs(x)>rake.at(-1)[0]?-2.48:d);
  }};
  const profile=[[-half-2.48,12.93],...sample(rake),[half+2.48,12.93]];
  dentilledPediment(batch,rim,m,crest,rake,profile);
  const [x,,z]=front.point(0,0,-1.44);
  turned(batch,m.lip,x,z,[[15.9,.068],[23.55,.035],[23.61,.07],[23.72,.018]],10);

  // Follow the concave face with the existing pier identifier.
  const sign=facadeLettering(parent,w,'· PIER 33 ·',0,13.66,.052,5.35,1.46,'#434345','Georgia',{archRise:.28,weight:500});
  sign.geometry.dispose();
  sign.geometry=new PlaneGeometry(5.35,1.46,20);
  const pos=sign.geometry.attributes.position;
  for(let i=0;i<pos.count;i++)pos.setZ(i,recess(0)-recess(pos.getX(i)));
  sign.geometry.computeVertexNormals();

  loadingPortal(batch,front,m,solid);
}

// The dated street views show a raised roll door in the shade of the
// arch. Bake the shadow and fine corrugations together so they filter
// down to one surface across the boulevard.
function rollDoor(w,solid){
  const canvas=document.createElement('canvas');
  canvas.width=512;
  canvas.height=256;
  const ctx=canvas.getContext('2d');
  const shade=ctx.createRadialGradient(256,256,66,256,256,270);
  shade.addColorStop(0,'#68696e');
  shade.addColorStop(.62,'#525359');
  shade.addColorStop(1,'#26262c');
  ctx.fillStyle=shade;
  ctx.fillRect(0,0,512,256);
  for(let y=0;y<256;y+=6){
    ctx.fillStyle='rgba(0,0,0,.30)';
    ctx.fillRect(0,y,512,1);
    ctx.fillStyle='rgba(255,255,255,.09)';
    ctx.fillRect(0,y+1,512,1);
  }
  const map=new CanvasTexture(canvas);
  map.colorSpace=SRGBColorSpace;
  map.repeat.set(1/10.76,1/4.68);
  map.offset.set(.5-(w.origin[0]*w.tx+w.origin[1]*w.tz)/10.76,-5.82/4.68);
  const mat=solid('#ffffff',.67);
  mat.map=map;
  mat.userData={wallBasis:[w.tx,w.tz],wallTiling:true};
  w.panel(mat,-5.38,5.38,5.82,10.50,-2.52);
  w.box(mat,-5.32,5.32,5.82,6.19,-2.57,-2.36);
}

function loadingPortal(batch,front,m,solid){
  // Close the view within the bulkhead, behind the cross-braced steel
  // and high lights. The depth to the back wall is estimated.
  const steel=solid('#475955'),dark=solid('#191c21'),back=solid('#10141a');
  const light=solid('#81929c');
  light.emissive.set('#546573');
  front.panel(back,-5.4,5.4,.04,6.10,-9.62);
  front.box(back,-5.36,5.36,5.84,6.06,-9.65,-2.48);
  for(const x of [-3.8,-1.92]){
    for(let i=0;i<3;i++)for(let j=0;j<2;j++){
      const u=x+i*.43,y=4.03+j*.54;
      front.panel(light,u,u+.37,y,y+.47,-9.58);
    }
    beam(batch,dark,front.point(x,4,-9.45),front.point(x+1.26,5.12,-9.45),.086);
  }
  for(const side of [-1,1]){
    const u=side*4.73;
    for(const d of [-8.85,-4.02])
      front.box(dark,u-.13,u+.13,.05,5.89,d-.14,d+.14);
    for(const h of [1.15,5.68])
      beam(batch,dark,front.point(u,h,-8.85),front.point(u,6.83-h,-4.02),.14);
  }
  rollDoor(front,solid);
  front.box(back,-5.32,5.32,6.19,6.26,-2.55,-2.39);
  // Set the screen behind the paired steel stanchions. The yellow
  // wheel guards in the frontal photo stop inside the existing portal.
  const guard=solid('#ae803a');
  // The frontal view shows a continuous yellow kick plate between
  // the uprights, interrupted at the end posts.
  front.box(guard,-2.88,2.88,.06,.58,-2.84,-2.73);
  for(const side of [-1,1]){
    const u=side*5.24,post=side*3.18;
    front.box(m.entryShade,u-.08,u+.08,.05,6.1,-9.64,-2.46);
    front.box(steel,post-.15,post+.15,.06,5.83,-2.94,-2.57);
    front.box(guard,post-.27,post+.27,.06,.91,-2.99,-2.48);
  }
  for(let i=0;i<=8;i++){
    const u=(i-4)*1.29;
    front.box(dark,u-.04,u+.04,.05,5.84,-3.15,-2.95);
    if(i<8)front.box(dark,u+.02,u+1.27,.08,.48,-3.1,-2.84);
  }
  for(const y of [.12,1.42,4.42,5.67])
    front.box(dark,-5.22,5.22,y,y+.086,-3.08,-2.99);
  front.box(m.reveal,-5.32,5.32,.02,.056,-9.64,-2.40);
}

// The former rail opening has a deep centre behind two shallow display bays.
// Dimensions from the Komoot and 4travel obliques are estimates, in metres.
function railStorefront(batch,w,m,glass,parent,a,b,sill){
  const mid=(a+b)/2, r=(b-a)/2-1.44, inner=r*.6;
  const left=mid-r,right=mid+r,back=-1.36;
  const head=t=>5.31-.59*t*t;
  const {canvas,entryShade:steel,edge}=m;
  w.box(m.stucco,a,left,.055,sill,-.46,0);
  w.box(m.stucco,right,b,.055,sill,-.46,0);
  // A continuous segmental soffit over the stepped transom. Keep the
  // reveal open between the projecting side lights and the back wall.
  for(let i=0;i<20;i++){
    const t=i/10-1,l=mid+t*r,h=mid+(t+.1)*r;
    const y=head(t),z=head(t+.1);
    const strip=(mat,y0,d0,y1,d1)=>batch.quad(mat,w.point(l,y+y0,d0),w.point(h,z+y0,d0),
      w.point(h,z+y1,d1),w.point(l,y+y1,d1));
    batch.quad(m.stucco,w.point(l,y,0),w.point(h,z,0),w.point(h,sill,0),w.point(l,sill,0));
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
  const light=[1.88,3.22,2.75];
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
    glass.addPanel(w,[l,h],[4.06,head(0)],{...pane,head:top});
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
      filter:side<0?[3.55,4.24,4.56]:[.67,.58,.43]});
    w.panel(m.reflection,l,h,.34,2.82,-.082);
    for(const x of [jamb,outer-side*.038])w.box(steel,x-.038,x+.038,.06,head((x-mid)/r),-.15,-.049);
    w.box(steel,jamb-.04,jamb+.04,.34,head(.6),back,back+.06);
    const start=mid+side*1.40;
    wingAwning(batch,w,m,Math.min(start,outer),Math.max(start,outer),true);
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
    // The paired leaves sit in shade. Carry the dark frame around
    // the whole group of inset lights instead of a flush solid slab.
    w.box(m.door,x-.505,x+.505,.07,2.54,back,back+.045);
    w.box(m.sash,x-.505,x+.505,.07,.39,back+.045,back+.104);
    for(const u of [x-.505,x+.425])
      w.box(m.sash,u,u+.08,.39,2.54,back+.045,back+.104);
    w.box(m.sash,x-.425,x+.425,2.39,2.54,back+.045,back+.104);
    const pull=mid+Math.sign(x-mid)*.106;
    w.box(m.edge,pull-.018,pull+.018,.85,1.32,back+.104,back+.16);
    for(const dx of [-.22,.22])for(let j=0;j<5;j++){
      const y=.445+j*.39;
      w.panel(steel,x+dx-.182,x+dx+.182,y,y+.345,back+.052);
      glass.addPanel(w,[x+dx-.156,x+dx+.156],[y+.028,y+.317],
        {columns:[0,1],rows:[0,1],depth:back+.059,filter:[.44,.58,.62]});
    }
  }
  // The centre vault springs from the sloping wing roofs, then
  // projects alone over the pavement. Use the same eave heights at
  // both seams to avoid a daylight gap above the doors.
  const arch=Array.from({length:17},(_,i)=>{
    const x=(i-8)*.175;
    return [mid+x,.52*(1-(x/1.4)**2)];
  });
  const {top,lip,depth,hem}=shopHood;
  const sections=[[-.02,top],[depth,lip],[2.36,lip]];
  for(let i=1;i<arch.length;i++){
    const [l,y]=arch[i-1],[h,z]=arch[i];
    for(let j=1;j<sections.length;j++){
      const [d,a]=sections[j-1],[e,b]=sections[j];
      batch.quad(canvas,w.point(l,a+y,d),w.point(h,a+z,d),w.point(h,b+z,e),w.point(l,b+y,e));
    }
    batch.quad(canvas,w.point(l,hem,2.36),w.point(h,hem,2.36),
      w.point(h,lip+z,2.36),w.point(l,lip+y,2.36));
  }
  for(const [d,h] of sections){
    corniceMoulding(batch,w,arch.map(([x,y])=>[x,y+h-.028]),
      [[0,d-.025],[0,d+.025],[-.055,d+.025],[-.055,d-.025]],
      [steel,steel,steel,steel]);
  }
  w.box(steel,mid-1.4,mid+1.4,hem-.04,hem,2.31,2.36);
  for(const x of [mid-1.4,mid+1.4])w.box(canvas,x-.01,x+.01,hem,lip,depth,2.36);
  facadeLettering(parent,w,'ALCATRAZ LANDING',mid,5.89,.11,6.74,.66,'#45413f','Arial');
}

// The landing return is blind below the four upper windows apart from
// two small, high openings by the queue. The old shop outlines remain.
function queueReturn(w,m,sill){
  const end=w.length;
  // The oblique queue view shows two filled openings ending before
  // the vents. Cut them into the wall so the perimeter stays visible
  // at grazing angles, even when the sun is behind the building.
  const vents=[end-3.06,end-1.62];
  const infill=m.stucco.clone();
  infill.color.set('#cdd0d4');
  const wall=(a,b,y,h)=>w.box(m.stucco,a,b,y,h,-.46,0);
  wall(0,end,4.84,sill);
  wall(0,end,.055,1.36);
  let edge=0;
  const breaks=[0];
  for(const x of [end*.285,end*.575]){
    const l=x-1.16,r=x+1.16;
    breaks.push(l,r);
    wall(edge,l,1.36,4.84);
    w.box(infill,l,r,1.36,4.84,-.46,-.107);
    w.box(m.joint,l,r,4.73,4.84,-.105,-.008);
    for(const u of [l,r])
      w.box(m.stone,u-.048,u+.048,1.36,4.84,-.11,.052);
    w.box(m.stone,l-.048,r+.048,4.84,4.93,-.02,.054);
    w.box(m.edge,l,r,1.36,1.44,-.11,.06);
    edge=r;
  }
  wall(edge,end,1.36,1.68);
  wall(edge,end,2.60,4.84);
  for(const x of vents){
    wall(edge,x-.34,1.68,2.60);
    w.panel(m.frame,x-.34,x+.34,1.68,2.60,-.32);
    w.panel(m.streetGlass,x-.29,x+.29,1.73,2.55,-.298);
    w.box(m.edge,x-.37,x+.37,1.62,1.68,-.32,.063);
    edge=x+.34;
  }
  wall(edge,end,1.68,2.60);
  w.box(m.edge,0,end,.055,.24,0,.065);
  w.box(m.stucco,0,end,.24,1.36,0,.045);
  for(const y of [.76,1.31])w.box(m.stone,0,end,y,y+.05,.04,.079);
  // Carry the scored course through the recessed panels.
  breaks.push(end);
  for(let i=1;i<breaks.length;i++)
    w.panel(m.joint,breaks[i-1],breaks[i],2.63,2.66,i%2 ? .006 : -.101);
}

// The bay view only partly exposes the back of the headhouse. Carry
// the steel sash and filled lower openings around the two surveyed
// faces. Pairing, recess depths and the closed service bay are estimates.
function courtElevation(w,m,glass,byShed){
  const finish=m.stucco.clone();
  finish.userData.wallBasis=[w.tx,w.tz];
  const inset=finish.clone();
  inset.color.set('#c4c3bd');
  const base=finish.clone();
  base.color.set('#a69f94');
  base.emissiveIntensity=.12;
  const end=w.length,mid=end/2;
  const wall=(a,b,lo,hi,d=0)=>w.box(finish,a,b,lo,hi,-.55,d);
  // Put the actual slip in the glass, independent of the street probe.
  function light(a,b,lo,hi,cols,rows,id){
    w.panel(m.entryShade,a,b,lo,hi,-.53);
    for(const x of [a,b-.065])w.box(m.sashReveal,x,x+.065,lo,hi,-.51,-.145);
    w.box(m.reveal,a,b,hi-.07,hi,-.51,-.10);
    w.box(m.edge,a,b,lo,lo+.06,-.51,-.075);
    glass.addPanel(w,[a+.065,b-.065],[lo+.06,hi-.07],{
      columns:[id,id+cols],rows:[0,rows],depth:-.45,filter:[.63,.62,.58]
    });
    for(let j=0;j<=cols;j++){
      const x=a+.065+(b-a-.13)*j/cols;
      w.box(m.sash,x-.021,x+.021,lo+.06,hi-.07,-.46,-.39);
    }
    for(let row=0;row<=rows;row++){
      const y=lo+.06+(hi-lo-.13)*row/rows;
      const t=row===2?.054:.023;
      w.box(m.sash,a+.04,b-.04,y-t,y+t,-.46,-.37);
    }
  }
  wall(0,end,8.53,11.08);
  for(const [a,b] of [[0,.86],[mid-.52,mid+.52],[end-.86,end]]){
    w.box(base,a,b,.055,.30,-.55,.01);
    w.box(m.stone,a,b,.30,1.31,-.55,.005);
    w.box(m.edge,a,b,1.31,1.34,-.55,.01);
    w.box(m.joint,a,b,1.34,8.53,-.55,-.085);
    for(let j=0;j<11;j++){
      const y=1.34+j*.655;
      w.box(m.stone,a,b,y+.039,Math.min(y+.655,8.53),-.09,.01);
    }
  }
  for(const [i,[a,b]] of [[.86,mid-.52],[mid+.52,end-.86]].entries()){
    const x=(a+b)/2,id=i*12;
    wall(a,b,4.84,6.27,-.065);
    w.box(m.edge,a,b,6.27,6.38,-.55,.01);
    let edge=a;
    for(const [j,u] of [x-1.04,x+1.04].entries()){
      wall(edge,u-.61,6.38,8.53,-.065);
      light(u-.61,u+.61,6.38,8.53,3,4,id+j*3);
      edge=u+.61;
    }
    wall(edge,b,6.38,8.53,-.065);
    const left=x-1.83,right=x+1.83;
    for(const [l,r] of [[a,left],[right,b]]){
      w.box(base,l,r,.055,.30,-.55,-.012);
      wall(l,r,.30,1.31,-.024);
      w.box(m.edge,l,r,1.31,1.36,-.55,.005);
      wall(l,r,1.36,4.84,-.045);
    }
    w.box(m.stone,left-.12,right+.12,4.78,4.93,-.55,.01);
    light(left,right,3.4,4.78,6,2,id+6);
    w.box(m.sashReveal,left,right,3.24,3.4,-.52,-.08);
    if(byShed && i===1){
      // Both leaves stop behind the wall line, including their threshold.
      w.panel(m.entryShade,left,right,.055,3.24,-.52);
      for(const sign of [-1,1]){
        const u=x+sign*.905;
        w.box(m.door,u-.89,u+.89,.08,3.22,-.50,-.394);
        for(const y of [.29,1.67,2.98])
          w.box(m.sash,u-.89,u+.89,y,y+.065,-.396,-.34);
      }
      w.box(m.edge,left,right,.055,.08,-.53,-.05);
    }else{
      w.box(base,left,right,.055,.30,-.54,-.012);
      w.box(finish,left,right,.30,1.31,-.54,-.024);
      w.box(m.edge,left,right,1.31,1.36,-.54,.005);
      w.box(inset,left,right,1.36,3.24,-.54,-.26);
      w.box(m.reveal,left,right,3.17,3.24,-.26,-.16);
      w.panel(m.joint,left,right,2.63,2.656,-.25);
    }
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

// The August street view shows a continuous pale top plane and a
// darker hanging edge under the transoms. Keep the walk clear below.
const shopHood={top:3.62,lip:3.06,hem:2.87,depth:1.78};
function wingAwning(batch,w,m,a,b,lined=false){
  const {top,lip,hem,depth}=shopHood;
  batch.quad(m.canvas,w.point(a,top,-.02),w.point(b,top,-.02),
    w.point(b,lip,depth),w.point(a,lip,depth));
  w.box(m.valance,a,b,hem,lip,depth-.04,depth);
  w.box(m.frame,a,b,hem-.038,hem,depth-.09,depth);
  // Close the two short wings at the entrance against the header.
  // The wider shop shades remain open underneath the pitched canvas.
  if(lined)
    w.box(m.entryShade,a,b,hem-.036,hem,-.02,depth-.09);
  for(const x of [a,b]){
    batch.quad(m.valance,w.point(x,top,-.02),w.point(x,hem,-.02),
      w.point(x,hem,depth-.04),w.point(x,lip,depth));
  }
  w.box(m.frame,a,b,top-.10,top,-.05,.06);
  for(const u of [a+.045,(a+b)/2,b-.045])
    beam(batch,m.frame,w.point(u,top-.036,0),w.point(u,lip-.056,depth),.046);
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

// The elevated street photograph shows a pale inset membrane, the
// taller shoulders of the pediment, and a low plant bank beside the shed.
// Roof depths and heights are estimates in the front wall's metre basis.
function landingRoof(batch,front,m,outline){
  const membrane=m.roof.clone();
  membrane.map=new TextureLoader().load(new URL('./textures/observatory-roof-membrane.webp',import.meta.url).href);
  membrane.map.colorSpace=SRGBColorSpace;
  membrane.map.wrapS=membrane.map.wrapT=RepeatWrapping;
  membrane.map.repeat.setScalar(.13);
  membrane.userData.groundTiling=true;
  membrane.color.set('#dad4c9');
  batch.floor(membrane,outline,10.71);
  // The elevated view shows a shallow roof well with two low strips
  // behind the coping. Keep their ridges below the street parapet.
  for(const [a,b] of [[front.length-21,front.length-15],[front.length-11,front.length-5]]){
    front.box(m.iron,a,b,10.71,10.88,-7.62,-5.68);
    for(const d of [-7.62,-5.68]){
      const point=(x,t)=>front.point(x,10.88+.31*t,d+(-6.65-d)*t);
      batch.quad(m.lip,point(a,0),point(b,0),point(b,1),point(a,1));
      for(let i=0;i<=5;i++){
        const x=a+(b-a)*i/5;
        beam(batch,m.edge,point(x,0),point(x,1),.054);
      }
    }
    for(const u of [a,b])batch.triangle(m.edge,front.point(u,10.88,-7.62),
      front.point(u,10.88,-5.68),front.point(u,11.19,-6.65));
  }
  // Cap the wall ends behind the stepped crest. The inner sides of the
  // piers are set back from the curved section at the street.
  for(const side of [-1,1]){
    const span=(l,r)=>side<0?[axis-r,axis-l]:[axis+l,axis+r];
    const limits=span(8.04,half);
    front.box(m.stucco,...limits,10.7,14.08,-2.48,-.57);
    front.box(m.stone,...span(8.04,half+.075),14.08,14.20,-2.55,-.58);
  }
  const start=axis+half;
  front.box(m.edge,start,front.length-.55,10.70,11.14,-.56,-.44);
  // Keep the ventilation housings low behind the parapet. The short
  // trunk turns toward the monitor on the shed side of the roof.
  const box=(mat,l,r,lo,hi,a,b)=>front.box(mat,start+l,start+r,lo,hi,a,b);
  box(m.iron,.53,12.6,10.70,10.88,-7.63,-3.42);
  for(const [l,r,h] of [[.62,3.56,12.12],[3.62,7.12,11.82],[8.21,11.86,11.69]]){
    box(m.edge,l,r,10.86,h,-7.42,-4.89);
    box(m.lip,l-.04,r+.04,h,h+.09,-7.47,-4.84);
    box(m.iron,l+.17,r-.17,11.05,h-.12,-4.90,-4.83);
  }
  box(m.lip,1.4,12.15,11.04,11.48,-4.25,-3.55);
  for(const l of [1.4,7.25,11.45])box(m.lip,l,l+.70,11.04,11.48,-5.47,-4.25);
  box(m.edge,7.23,7.98,10.71,12.54,-6.66,-5.99);
  box(m.iron,7.13,8.08,12.54,12.64,-6.73,-5.92);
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
  landing.canvas=solid('#80696a');
  landing.valance=solid('#503c42');
  landing.canvas.emissive.set('#32262a');
  landing.door=solid('#655e5d');
  landing.sash=solid('#342e2b');
  landing.sashReveal=solid('#8e8985');
  landing.wingBlock=streetStone;
  landing.shadowStone=m.edge;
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
  // The elevated view shows three vertical lights in each sash and a
  // strong shadow at the meeting rail. Reuse the recessed steel frame.
  landing.streetGlass=solid('#172026',.27);
  probe.apply(landing.streetGlass,{strength:.74,normalWeight:.18,blur:.54});
  pier29Wing(front,landing,glass,south,{corner:true,cornice:false,storefronts:{
    0:(a,b,sill)=>shoulderDoor(front,landing,glass,solid('#856247'),a,b,sill),
    1:(a,b,sill)=>landingShop(front,landing,glass,a,b,sill,false),
    2:(a,b,sill)=>railStorefront(batch,front,landing,glass,parent,a,b,sill),
    3:(a,b,sill)=>landingShop(front,landing,glass,a,b,sill,true)
  }});
  for(const i of [1,3])wingAwning(batch,front,landing,south[i]+1.48,south[i+1]-1.48);

  // The rusticated strips spring from full-height base blocks. Extend
  // them down to the plinth, staying within the existing pilaster line.
  for(const [x,width] of [...north.slice(1).map(x=>[x,.87]),...south.slice(1,-1).map(x=>[x,.87])]){
    front.box(streetStone,x-width,x+width,.055,1.34,0,.135);
    front.box(m.edge,x-width,x+width,.055,.23,.135,.145);
  }
  front.box(streetStone,front.length-1.11,front.length+.145,.055,1.34,0,.145);
  const side={...landing,stone:m.stone,wingBlock:m.stone,stucco:landing.stucco.clone()};
  side.stucco.userData.wallBasis=[end.tx,end.tz];
  pier29Wing(end,side,glass,[0,end.length],{returnWall:true,cornice:false,
    storefronts:{0:(a,b,sill)=>queueReturn(end,side,sill)}
  });

  // Fit the flat roof behind the curved wall and follow the two bends
  // of the landing return. The coping continues around the court side.
  const lip=sample([[-8,0],[8,0]]).map(([x])=>at(axis+x,-.36-recess(x)));
  landingRoof(batch,front,m,[at(0,-.35),...lip,at(front.length,-.35),b[2],b[3],b[4],b[11],b[12]]);
  const runs=[{wall:front,start:right,end:front.length},{wall:end,end:end.length}];
  for(const [i,j] of [[2,3],[3,4],[4,11],[11,12]]){
    const back=wall(b[i],b[j]);
    if(i===2 || i===3){
      courtElevation(back,landing,glass,i===3);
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
    [batch.parts.get(landing.canvas),'#fff'],[batch.parts.get(landing.valance),'#fff'],
    [batch.parts.get(redCanvas),'#fff'],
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
