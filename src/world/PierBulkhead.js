// The monumental pavilions at Piers 3 and 5 share a classical arch and pediment.
import * as THREE from 'three';
import { archedBay, reflectionBox, pierCoordinates, pierPoint as xy } from './PierOne.js';
import { CurtainWallGlazing } from './CurtainWallGlazing.js';
import { facadeLettering } from './FacadeLettering.js';
import { buildPierNineGate } from './PierNineGate.js';
import { turned, beam } from './WaterfrontFixtures.js';

// Both pavilions are outside the live sun shadow camera. Project the cornice,
// leaning piers and arch onto the street wall in metres. Keep these
// shadows off the projecting stone itself and the side returns.
function portalPlaster(w,base,ledge,spring,width,rise,pierThree){
  const canvas=document.createElement('canvas');
  canvas.width=1024;canvas.height=640;
  const ctx=canvas.getContext('2d');
  ctx.setTransform(canvas.width/28,0,0,-canvas.height/17.5,canvas.width/2,canvas.height);
  const light=ctx.createLinearGradient(0,0,0,17.5);
  for(const [t,c] of [[0,'#adaeb0'],[.14,'#ebe9e5'],[.63,'#faf9f6'],[1,'#eeeae4']])light.addColorStop(t,c);
  ctx.fillStyle=light;
  ctx.fillRect(-14,0,28,17.5);
  const cast=(line,dx,dy,opacity)=>{
    ctx.fillStyle='rgba(38,45,67,'+opacity+')';
    ctx.beginPath();
    for(const [u,y] of line)ctx.lineTo(u,y);
    for(let i=line.length-1;i>=0;i--)ctx.lineTo(line[i][0]+dx,line[i][1]+dy);
    ctx.fill();
  };
  for(const sign of [-1,1]){
    if(pierThree){
      const x=sign*8.12;
      cast([[x,2.20],[x,11.76]],-.36,-.52,.29);
      cast([[x,11.76],[sign*12.1,11.76]],-.25,-.56,.35);
    }else{
      cast([[sign*7.27,2.02],[sign*7.67,11.08]],-.40,-.58,.32);
      cast([[sign*7.58,11.28],[sign*13.1,11.28]],-.32,-.48,.36);
    }
  }
  const arch=[[width,2]];
  for(let i=0;i<=40;i++){
    const a=i*Math.PI/40;
    arch.push([width*Math.cos(a),spring+rise*Math.sin(a)]);
  }
  arch.push([-width,2]);
  cast(arch,-.17,-.25,.26);
  cast(ledge,-.60,pierThree?-1.22:-1.54,pierThree ? .30 : .41);
  cast(ledge,-.32,-.75,.19);
  const pixels=ctx.getImageData(0,0,canvas.width,canvas.height);
  let seed=3;
  for(let i=0;i<pixels.data.length;i+=4){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const grain=14*(seed/4294967296-.5);
    for(let c=0;c<3;c++)pixels.data[i+c]+=grain;
  }
  ctx.putImageData(pixels,0,0);
  const map=new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace;
  map.anisotropy=8;
  map.repeat.set(1/28,1/17.5);
  map.offset.x=.5-(w.origin[0]*w.tx+w.origin[1]*w.tz)/28;
  const material=base.clone();
  material.map=material.emissiveMap=map;
  return material;
}

export function buildPierPavilion(batch,front,parent,m,number){
  const pierThree=number===3;
  // Alex Barreira's 2023 street view and Rivera's earlier elevation:
  // the stone surround spans just under three fifths of the pavilion.
  // Widen the mouth while keeping the original clear vehicle throat.
  const entryHalf=pierThree?5.76:4.92,spring=pierThree?5.56:5.18,rise=pierThree?5.62:4.82,shoulder=12.4;
  const band=pierThree?1.62:1.45;
  const shoulderX=pierThree?6.62:7.88, shelf=pierThree?13.24:13.01;
  const ledge=[[-12.1,shelf],[-shoulderX,shelf],[0,pierThree?16.44:15.81],[shoulderX,shelf],[13.1,shelf]];
  const faceMat=portalPlaster(front,m.stucco,ledge,spring,entryHalf+band,rise+band,pierThree);
  const lining=vaultLining(front,2.1,pierThree
    ? [[0,'#ebe6de'],[.2,'#c5c5bd'],[.63,'#a2a098'],[1,'#747571']]
    : [[0,'#eae7df'],[.08,'#aaa49e'],[.12,'#ddd8ce'],[.19,'#b3aea7'],
      [.52,'#8e8981'],[.85,'#605c59'],[1,'#393636']]);
  const throat=pierThree?4.79:entryHalf-.78;
  const sections=pierThree ? [
    [entryHalf,rise,.135],[5.69,5.55,.13],[5.62,5.48,.07],[5.58,5.44,-.028],
    [5.58,5.44,-.14],[5.48,5.36,-.23],[4.94,4.92,-1.29],
    [4.86,4.85,-1.37],[throat,rise-.84,-1.50],[throat,rise-.84,-2.23],
  ] : [[entryHalf,rise,.158],[4.84,4.74,.075],[4.84,4.74,-.11],
    [4.77,4.67,-.17],[4.77,4.67,-.25],[4.70,4.60,-.31],
    [4.70,4.60,-.40],[throat,rise-.84,-1.91],[throat,rise-.84,-2.19]];
  const face=(a,b,y,h,d=0)=>front.box(faceMat,a,b,y,h,-.27,d);
  archedBay(batch,front,{...m,stucco:faceMat,reveal:lining},0,entryHalf,rise,spring,shoulder,2.1,0);
  // Dark mortar between the light radial stones, and a bevel returning into the vault.
  for(let j=0;j<24;j++){
    const angle=j*Math.PI/24, next=(j+1)*Math.PI/24;
    const edge=(a,r,h,d)=>front.point(r*Math.cos(a),spring+h*Math.sin(a),d);
    batch.quad(m.reveal,edge(angle,entryHalf,rise,.02),edge(next,entryHalf,rise,.02),
      edge(next,entryHalf+band,rise+band,.02),edge(angle,entryHalf+band,rise+band,.02));
    // Close all four returns of each stone, including the outer rake
    // seen from the oblique Pacific Avenue approach.
    const ring=(gap,inset,d)=>[edge(angle+gap,entryHalf+inset,rise+inset,d),
      edge(next-gap,entryHalf+inset,rise+inset,d),
      edge(next-gap,entryHalf+band-inset,rise+band-inset,d),
      edge(angle+gap,entryHalf+band-inset,rise+band-inset,d)];
    const back=ring(.002,0,.032);
    const stone=pierThree?ring(.005,.018,.144):ring(.0065,.026,.174);
    batch.quad(m.trim,...stone);
    for(let i=0;i<4;i++)batch.quad(m.reveal,back[i],back[(i+1)%4],stone[(i+1)%4],stone[i]);
    for(let k=1;k<sections.length;k++){
      const from=sections[k-1],to=sections[k];
      batch.quad(k===1?m.trim:lining,edge(angle,...from),edge(next,...from),edge(next,...to),edge(angle,...to));
    }
  }
  for(const s of [-1,1]){
    const a=s<0?-12.1:entryHalf,b=s<0?-entryHalf:13.1;
    face(a,b,.05,shoulder);
    const plaque=s*(pierThree?6.65:6.43);
    front.box(m.reveal,plaque-.43,plaque+.43,2.04,2.47,.04,.13);
    front.panel(m.sash,plaque-.39,plaque+.39,2.08,2.43,.14);
    front.box(m.reveal,s*entryHalf-.035,s*entryHalf+.035,.05,spring,-2.1,0);
    // Continue the arch profile vertically to avoid a step at the spring.
    for(let k=1;k<sections.length;k++){
      const [r,,d]=sections[k-1],[t,,e]=sections[k];
      batch.quad(lining,front.point(s*r,.05,d),front.point(s*r,spring,d),
        front.point(s*t,spring,e),front.point(s*t,.05,e));
    }
    if(pierThree){
      front.box(m.stucco,a,b,.05,1.85,0,.24);
      front.box(m.trim,a,b,.91,1.08,0,.35);
      front.box(m.trim,a,b,1.85,2.01,0,.31);
    }else{
      pavilionPier(batch,front,m,s,entryHalf,s<0?-a:b);
    }
    const pitch=(spring-(pierThree?2.01:2.58))/5;
    for(let y=pierThree?2.01:2.58;y<spring-.001;y+=pitch){
      const lo=s<0?-entryHalf-band:entryHalf;
      front.box(m.trim,lo,lo+band,y,Math.min(spring,y+pitch-.04),-.04,pierThree ? .10 : .174);
    }
  }
  // The stepped street crest is a parapet, independent of the pitch
  // behind it. Keep the full return along each outer wall.
  const depth=pierThree?4.45:3.25,backHeight=pierThree?12.84:10.90;
  const crown=pierThree?[[-12.1,14.62],[-8.12,14.62],[-7.95,14.31],[-6.62,14.31],
    [-1.54,17.11],[-1.49,17.51],[1.49,17.51],[1.54,17.11],[6.62,14.31],
    [7.95,14.31],[8.12,14.62],[13.1,14.62]]:[[-12.1,13.92],[-8.03,13.92],[-7.90,13.59],[-1.46,16.03],[-1.42,16.61],
    [1.42,16.61],[1.46,16.03],[7.90,13.59],[8.03,13.92],[13.1,13.92]];
  if(pierThree)threePavilionRoof(batch,front,m,depth,backHeight);
  const back=pierThree?-.42:-depth;
  for(let i=1;i<crown.length;i++){
    const [a,h]=crown[i-1],[b,k]=crown[i];
    batch.quad(faceMat,front.point(a,shoulder,0),front.point(b,shoulder,0),front.point(b,k,0),front.point(a,h,0));
    batch.quad(m.stucco,front.point(a,backHeight,back),front.point(b,backHeight,back),
      front.point(b,k,back),front.point(a,h,back));
    batch.quad(pierThree?m.trim:m.roof,front.point(a,h,back),front.point(b,k,back),front.point(b,k,0),front.point(a,h,0));
  }
  // The projecting entablature has its own continuous rake under the stepped parapet.
  for(let j=1;j<ledge.length;j++){
    const [a,h]=ledge[j-1],[b,k]=ledge[j],count=Math.round((b-a)/.28);
    for(let n=0;n<count;n++){
      const t=(n+.5)/count,x=a+(b-a)*t,y=h+(k-h)*t;
      front.box(m.trim,x-.071,x+.071,y-.47,y-.26,.015,.22);
    }
  }
  if(pierThree)for(const sign of [-1,1])threeShoulder(front,m,sign,faceMat);
  const foot=spring+rise-.10,head=foot+1.79;
  const key=[[-.60,foot],[.60,foot],[.78,head],[-.78,head]];
  batch.quad(m.trim,...key.map(([x,y])=>front.point(x,y,.22)));
  for(let j=0;j<4;j++){
    const a=key[j],b=key[(j+1)%4];
    batch.quad(m.reveal,front.point(...a,.04),front.point(...b,.04),front.point(...b,.22),front.point(...a,.22));
  }
  // Sweep both profiles back to the lower roof with mitred
  // corners. The same edge stations keep the rake above the dentils.
  const left=crown[0][0],right=crown.at(-1)[0];
  const rim={point(x,y,d){
    const sign=Math.sign(x);
    if(x===left-depth || x===right+depth)return front.point((x<0?left:right)+sign*(.045+d),y,-depth);
    if(x===left || x===right)x+=sign*(.045+d);
    return front.point(x,y,d);
  }};
  const returns=edge=>[[left-depth,edge[0][1]],...edge,[right+depth,edge.at(-1)[1]]];
  if(pierThree){
    // Barreira's elevation shows a deep shadow over the dentils and
    // a second projecting lip under the tall, plain coping.
    corniceMoulding(batch,rim,returns(ledge),
      [[-.29,-.04],[-.29,.25],[-.19,.34],[-.10,.53],[.08,.56],
        [.13,.72],[.235,.72],[.235,.32],[.42,.11],[.42,-.04]],
      [m.reveal,m.trim,m.reveal,m.trim,m.reveal,m.trim,m.trim,m.trim,m.stucco,m.stucco]);
  }else corniceMoulding(batch,rim,returns(ledge),[[-.27,-.015],[-.27,.20],[-.17,.39],[-.12,.65],
    [0,.67],[.09,.52],[.09,.02]],[m.trim,m.reveal,m.reveal,m.trim,m.trim,m.roof,m.stucco]);
  corniceMoulding(batch,rim,returns(crown),[[-.12,-.04],[-.12,.13],[.015,.15],[.055,-.04]],
    [m.reveal,pierThree?m.trim:m.iron,m.roof,m.stucco]);
  for(const [x,h] of [crown[0],crown.at(-1)]){
    front.box(m.stucco,x-.045,x+.045,.05,h,-depth,0);
  }
  facadeLettering(parent,front,'· P I E R · '+number+' ·',0,pierThree?14.28:13.77,.025,4.70,1.07,'#474746');
  const [fx,,fz]=front.point(0,0,-1.59);
  turned(batch,m.iron,fx,fz,[[16.35,.065],[23.2,.045],[23.28,.075],[23.34,.01]],10);
  if(pierThree)pierThreeFanlight(batch,front,m,throat,spring,rise-.84);
}

// The dark band above the vault ends well before the shed monitor
// in the Esri plan. Estimate the hip behind the flagstaff and drain
// the lower shoulders back to the pale membrane inside the parapet.
function threePavilionRoof(batch,w,m,depth,deck){
  const zinc=m.roof.clone();
  zinc.color.set('#636e75');
  const at=(x,d,y)=>w.point(x,y,-d);
  const ridge=17.02,eave=13.68,half=7.12;
  const start=.42,hip=2.36;
  const fall=d=>.18*(depth-d)/(depth-start);
  const peak=at(0,hip,ridge+fall(hip));
  w.box(m.plaster,-12.1,13.1,10.90,deck-.12,-11.8,-depth);
  // The rear membrane drains into two valleys behind the shoulders.
  // Keep their low ends below the cap on the bay side. The shoulders
  // extend farther back than the centre of the dark roof in plan.
  const rear=11.8,lip=rear-.26;
  const drains=[[-12.1,.13],[-8.12,.01],[0,.16],[8.12,.01],[13.1,.13]];
  for(let i=1;i<drains.length;i++){
    const [x,y]=drains[i-1],[u,v]=drains[i];
    const startA=at(x,depth,deck+y+.17),startB=at(u,depth,deck+v+.17);
    batch.quad(m.roof,startA,startB,at(u,lip,deck+v),at(x,lip,deck+y));
    batch.quad(m.reveal,at(x,lip,deck+y),at(u,lip,deck+v),at(u,lip,deck-.12),at(x,lip,deck-.12));
  }
  w.box(m.stucco,-12.1,13.1,deck-.12,deck+.20,-rear,-lip);
  w.box(m.trim,-12.1,13.1,deck+.20,deck+.30,-rear-.08,-lip+.04);
  for(const x of [-12.1,13.1]){
    const sign=Math.sign(x),edge=sign*half;
    const a=Math.min(x,x-sign*.38),b=Math.max(x,x-sign*.38);
    w.box(m.plaster,a,b,10.90,14.62,-depth,-start);
    w.box(m.stucco,a,b,deck,13.15,-11.8,-depth);
    w.box(m.iron,a-.07,b+.07,13.15,13.23,-11.86,-depth);
    w.box(m.reveal,a-.12,b+.12,12.65,12.82,-11.82,-depth);
    w.box(m.trim,a-.24,b+.24,12.82,13.08,-11.85,-depth);
    // Keep the hip and its two adjoining planes on shared vertices.
    const toe=at(edge,depth,eave),corner=at(x,depth,eave);
    batch.quad(zinc,at(0,start,ridge+fall(start)),peak,toe,at(edge,start,eave+fall(start)));
    batch.quad(zinc,at(edge,start,eave+fall(start)),toe,corner,at(x,start,eave+fall(start)));
    beam(batch,m.iron,peak,toe,.086);
    // Return the zinc over the rear corners and close its sloped ends.
    const inner=sign*8.12,outer=x-sign*.38;
    const hood=(u,t)=>at(u,depth+1.25*t,eave-.34*t);
    batch.quad(zinc,hood(inner,0),hood(outer,0),hood(outer,1),hood(inner,1));
    for(const u of [inner,outer]){
      batch.quad(m.iron,hood(u,0),hood(u,1),at(u,depth+1.25,deck),at(u,depth,deck));
    }
    batch.quad(m.iron,hood(inner,1),hood(outer,1),at(outer,depth+1.25,deck),at(inner,depth+1.25,deck));
    // Each standing seam terminates on the hip shared by both pitches.
    for(let i=1;i<10;i++){
      const t=i/10,d=hip+t*(depth-hip);
      const p=at(t*edge,d,ridge+fall(d)-t*(ridge-eave));
      beam(batch,m.iron,p,at(t*edge,depth,eave),.034);
    }
    for(let i=1;i<7;i++){
      const d=start+(depth-start)*i/7;
      const t=Math.max(0,(d-hip)/(depth-hip));
      beam(batch,m.iron,at(t*edge,d,ridge+fall(d)-t*(ridge-eave)),at(edge,d,eave+fall(d)),.034);
    }
  }
  beam(batch,m.iron,at(0,start,ridge+fall(start)),peak,.105);
  batch.triangle(zinc,at(-half,depth,eave),peak,at(half,depth,eave));
  w.box(m.iron,-11.72,12.72,eave-.13,eave,-depth-.10,-depth);
  w.box(m.reveal,-11.72,12.72,eave-.23,eave-.13,-depth-.055,-depth);
  w.panel(m.plaster,-11.72,12.72,deck,eave,-depth);
}

// The street photograph shows the full corner blocks rising to the flat
// shoulders, with the narrow lights just above the continuous base course.
// Keep the projecting feet inside the old plinth depth.
function threeShoulder(w,m,sign,faceMat){
  const outside=sign<0?-12.1:13.1;
  const inside=sign*8.12,axis=sign*9.64;
  const slab=(a,b,lo,hi,d,mat=m.stucco)=>w.box(mat,Math.min(a,b),Math.max(a,b),lo,hi,-.02,d);
  slab(outside,inside,.05,.91,.58);
  slab(outside,inside,.91,1.08,.66,m.trim);
  slab(outside,inside,1.08,2.04,.48);
  slab(outside,inside,2.04,2.20,.57,m.trim);
  slab(outside,axis+sign*.35,2.20,4.18,.34);
  slab(axis-sign*.35,inside,2.20,4.18,.34);
  slab(axis-.35,axis+.35,2.20,4.18,.14,m.sash);
  for(let i=0;i<4;i++){
    const y=2.28+i*.46;
    w.panel(m.smoke,axis-.28,axis+.28,y,y+.409,.17);
  }
  // The tall blocks pick up the same mineral finish as the wings.
  slab(outside,inside,4.18,11.46,.34,m.plaster);
  slab(outside,inside,11.46,11.58,.43,m.reveal);
  slab(outside,inside,11.58,11.76,.50,m.trim);
  slab(outside,inside,11.76,12.97,.24,faceMat);
}

// Pier 5. Rivera's elevation shows two broad, battered shoulders running
// to the corners. Estimate the setbacks from the oblique street view.
// Sweep the courses around the offsets, inside the old 76 cm projection.
function pavilionPier(batch,w,m,sign,mouth,outer){
  const base=2.02,top=11.08,x=sign*9.34;
  const inner=y=>7.27+.40*(y-base)/(top-base);
  const depth=y=>.59-.40*(y-base)/(top-base);
  const sweep=(plan,profile,materials)=>{
    const wall={point(i,y,d){
      const [u,v,du,dv]=plan[i];
      return w.point(sign*(u+d*du),y,v+d*dv);
    }};
    corniceMoulding(batch,wall,plan.map((_,i)=>[i,0]),profile,materials);
  };
  const {trim,stucco,reveal,baseStone}=m;
  sweep([[mouth,0,0,1],[7.38,0,-1,1],[7.38,.40,-1,1],[outer,.40,0,1],[outer,-.37,0,1]],
    [[.05,0],[.05,.31],[.16,.31],[.23,.36],[.72,.36],[.80,.24],
      [.86,.21],[1.58,.21],[1.66,.24],[1.75,.35],[1.91,.35],[base,.20],[base,0]],
    [reveal,reveal,baseStone,baseStone,trim,reveal,stucco,reveal,reveal,trim,trim,trim,stucco]);
  // Return the foot below the upright arch stones into the continuous belt.
  const jamb=sign*(mouth+.75);
  w.box(trim,jamb-.75,jamb+.75,base,2.58,-.01,.105);
  const at=(u,y)=>w.point(x+u,y,depth(y));
  for(const [lo,hi] of [[base,2.12],[2.12,3.93],[3.93,top]]){
    for(const side of [-1,1]){
      const end=y=>sign*(sign===side?outer:inner(y));
      const a=end(lo),b=end(hi),edge=lo===2.12?side*.33:0;
      const l=w.point(a,lo,depth(lo)),h=w.point(b,hi,depth(hi));
      batch.quad(stucco,l,at(edge,lo),at(edge,hi),h);
      batch.quad(sign===side?stucco:baseStone,l,h,w.point(b,hi,0),w.point(a,lo,0));
    }
  }
  sweep([[7.79,-.36,-1,1],[7.79,0,-1,1],[outer,0,0,1],[outer,-.36,0,1]],
    [[top,0],[top,.19],[11.16,.34],[11.31,.34],[11.37,.20],[11.37,0]],
    [reveal,reveal,trim,trim,trim,stucco]);
  w.box(m.sash,x-.34,x+.34,2.115,3.935,.085,.115);
  w.panel(m.smoke,x-.28,x+.28,2.17,3.87,.121);
  w.box(m.sash,x-.32,x+.32,3.32,3.37,.121,.16);
  for(const side of [-1,1]){
    const u=side*.33;
    batch.quad(m.reveal,at(u,2.12),at(u,3.93),w.point(x+u,3.93,.11),w.point(x+u,2.12,.11));
  }
  for(const y of [2.12,3.93])batch.quad(m.trim,at(-.33,y),at(.33,y),w.point(x+.33,y,.11),w.point(x-.33,y,.11));
}

// The 2012 street elevation and the Port nomination (section 7, p.143)
// show heavy wood mullions over the vehicle portal and a deep transom rail.
function pierThreeFanlight(batch,w,m,r,spring,rise){
  const head=x=>spring+rise*Math.sqrt(Math.max(0,1-(x/r)**2));
  const rail=6.03,sill=4.66;
  // Reflected daylight is strongest on the bottom row of square lights.
  // Continue the deep wood divisions across the brighter band.
  for(let j=0;j<12;j++){
    const a=(j-6)*r/6,b=a+r/6;
    w.panel(m.fanLight,a+.11,b-.11,rail+.21,6.87,-2.17);
  }
  w.box(m.sash,-r,r,sill,rail,-2.42,-2.085);
  w.box(m.iron,-r,r,sill-.055,sill+.076,-2.43,-1.995);
  w.box(m.iron,-r,r,rail-.10,rail,-2.26,-2.01);
  for(let i=-5;i<=5;i++){
    const x=i*r/6;
    w.box(m.sash,x-.044,x+.044,sill+.076,rail-.10,-2.085,-2.03);
  }
  const extent=r*Math.sqrt(1-((rail-spring)/rise)**2);
  for(let j=0;j<32;j++){
    const a=extent*(j/16-1),b=extent*((j+1)/16-1);
    batch.quad(m.fanGlass,w.point(a,rail,-2.22),w.point(b,rail,-2.22),
      w.point(b,head(b),-2.22),w.point(a,head(a),-2.22));
  }
  for(let i=-5;i<=5;i++){
    const x=i*r/6;
    w.box(m.sash,x-.097,x+.097,rail,head(x),-2.23,-2.045);
  }
  for(const h of [rail,7.02,8.10,9.15]){
    const width=r*Math.sqrt(1-(Math.max(0,h+.12-spring)/rise)**2);
    w.box(m.sash,-width,width,h,h+.12,-2.23,-2.035);
  }
}

export function curbLantern(batch,[x,z],enamel,glass,scale=1){
  const profile=points=>points.map(([y,r])=>[.055+(y-.055)*scale,r*scale]);
  turned(batch,enamel,x,z,profile([[.055,.29],[.16,.29],[.20,.24],[.46,.19],[.59,.21],
      [.70,.15],[1.12,.115],[1.17,.145],[1.25,.103],[5.86,.071],[6.01,.13],[6.09,.17]]),16);
  turned(batch,glass,x,z,profile([[6.09,.12],[6.20,.20],[6.47,.22],[6.60,.16]]),12);
  turned(batch,enamel,x,z,profile([[6.60,.23],[6.65,.23],[6.75,.10],[6.86,.028]]),16);
}

// Sweep a continuous round casting through the bend. Adjacent sections
// share the same ring, including the tight turn into the pendant socket.
function pendantArm(batch,paint,w,side,height){
  const curve=[[.055,-.34],[.24,-.267],[.40,-.16],[.56,.007],[.72,.19],
    [.83,.263],[.95,.294],[1.045,.278],[1.12,.216],[1.15,.132],[1.15,.07]];
  let previous;
  for(let i=0;i<curve.length;i++){
    const [x,y]=curve[i],a=curve[Math.max(0,i-1)],b=curve[Math.min(curve.length-1,i+1)];
    const tilt=Math.atan2(b[1]-a[1],b[0]-a[0]);
    const ring=Array.from({length:6},(_,j)=>{
      const t=j*Math.PI/3,offset=.037*Math.cos(t);
      return w.point(side*(x-offset*Math.sin(tilt)),height+y+offset*Math.cos(tilt),.037*Math.sin(t));
    });
    if(previous)for(let j=0;j<6;j++){
      const next=(j+1)%6;
      batch.quad(paint,previous[j],previous[next],ring[next],ring[j]);
    }
    previous=ring;
  }
}

export function streetLamp(batch,wall,m,u,v,height,acrossTracks=false){
  const end=acrossTracks ? [u,v+1] : [u+1,v];
  const w=wall(xy([u,v]),xy(end)),[x,z]=xy([u,v]);
  // A swept pair of arms carries pendant globes, as seen from the
  // Embarcadero opposite Pier 3. Keep the surveyed shaft and wire heights.
  const foot=acrossTracks ? [[.69,.17]] : [[0,.34],[.19,.36],[.25,.29],
    [.48,.24],[.54,.27],[.68,.20]];
  turned(batch,m.iron,x,z,[...foot,[1.12,.15],[1.16,.17],[1.22,.17],[1.25,.134],
    [height-.43,.087],[height-.405,.132],[height-.35,.132],[height-.32,.106],
    [height-.065,.106],[height-.043,.149],[height+.022,.149],
    [height+.084,.064],[height+.145,0]],12);
  for(const s of [-1,1]){
    const at=(a,h)=>w.point(s*a,height+h,0);
    pendantArm(batch,m.iron,w,s,height);
    beam(batch,m.iron,at(.09,-.025),at(.36,-.025),.042);
    beam(batch,m.iron,at(.36,-.025),at(.65,.109),.042);
    const [lx,,lz]=at(1.15,0);
    const pendant=(mat,profile)=>turned(batch,mat,lx,lz,profile.map(([h,r])=>[height+h,r]),12);
    pendant(m.iron,[[.14,0],[.14,.046],[.078,.061],[.063,.114],[.027,.114],[-.014,.089],
      [-.127,.152],[-.185,.215],[-.20,.241],[-.246,.241],[-.262,.19]]);
    pendant(m.lamp,[[-.25,.188],[-.316,.202],[-.439,.192],[-.577,.14],
      [-.652,.087],[-.70,.024],[-.70,0]]);
    pendant(m.iron,[[-.29,.2],[-.29,.208],[-.32,.208],[-.32,.197]]);
  }
}

// The 2012 west elevation of Pier 9 shows a lower shoulder and a continuous
// sloping ledge below the flagpole. Sections are estimated from the photograph.
// Scale the rakes and the flagstaff block together from the existing
// 9.32 m opening. The plaster above the shelf is wider than the fascia.
// In the west view the two level shelves align with the keystone
// and the top of the rake sits about one opening radius above the arch.
const pier9Cornice = [[-10.55,11.03],[-6.65,11.03],[-6.46,10.98],
  [0,13.24],[6.46,10.98],[6.65,11.03],[10.55,11.03]];
const pier9Crest = [[-10.55,12.32],[-6.65,12.32],[-6.59,12.12],[-1.01,14.36],
  [-.99,14.96],[.99,14.96],[1.01,14.36],[6.59,12.12],[6.65,12.32],[10.55,12.32]];
const pier9Ring=1.54;

// Scale the outer sweep to the roughly 250:188 outside-to-inside span
// in Rivera's elevation. The inner roll projects beyond a hollow band.
// Keep the clear opening and the reveals beneath the gate unchanged.
function pierNinePortal(batch,w,m,r,spring,rise){
  const section=[[0,-.01],[0,.11],[.09,.24],[.21,.34],[.31,.37],
    [.38,.34],[.51,.20],[.61,.16],[1.14,.16],[1.20,.23],[1.25,.32],
    [1.36,.34],[1.45,.29],[pier9Ring,.16],[pier9Ring,-.01]];
  const {trim,cast,reveal}=m;
  sweepArch(batch,w,r,spring,rise,2.04,section,
    [cast,cast,trim,trim,trim,cast,cast,trim,cast,trim,trim,trim,cast,reveal]);

  // A deep rectangular cap overhangs the tapered keystone. Sweep the
  // stone back into the spandrel so the side faces close over the ring.
  const rows=[[9.33,.50,.45],[9.45,.53,.51],[10.18,.69,.70],
    [10.25,.80,.79],[10.42,.80,.79],[10.47,.73,.71],[10.90,.73,.71],
    [10.99,.90,.86],[11.18,.90,.86],[11.22,.80,.75]];
  const ring=([y,a,d])=>[w.point(-a,y,.01),w.point(-a,y,d),w.point(a,y,d),w.point(a,y,.01)];
  let prev=ring(rows[0]);
  batch.quad(reveal,...prev);
  for(const row of rows.slice(1)){
    const next=ring(row);
    for(let j=0;j<3;j++)batch.quad(j===1?trim:cast,prev[j],prev[j+1],next[j+1],next[j]);
    prev=next;
  }
  batch.quad(trim,...prev);
}

// One fascia wraps the projecting entrance. Mitre the front and side
// sections at their common corner so the soffit stays closed in profile.
function pierNineShelf(batch,w,m,edge) {
  corniceMoulding(batch,w,edge,
    [[.25,-.02],[.29,.81],[.23,.95],[.13,.95],[.09,.87],[-.19,.87],
      [-.23,.79],[-.23,.52],[-.31,.40],[-.36,.28],[-.36,-.02]],
    [m.cast,m.trim,m.trim,m.reveal,m.trim,m.cast,m.reveal,m.cast,m.trim,m.reveal,m.stucco]);
}
// The Greenwich view places the deep raking shelf just under the
// square shoulders. Estimate the pitch against the 9.32 m arch.
const pier23Cornice = [[-10.55,11.17],[-6.59,11.17],[-6.45,10.91],
  [0,13.39],[6.45,10.91],[6.59,11.17],[10.55,11.17]];

// Scale the west photograph to the existing 9.32 m opening. The
// flagstaff block sits about 5.6 m above the arch crown. The parapet
// is taller at the shoulders, stepping down where it meets the rake.
const pier19Cornice = [[-10.55,11.13],[-6.68,11.13],[-6.47,10.94],
  [0,13.34],[6.47,10.94],[6.68,11.13],[10.55,11.13]];
const pier19Crest = [[-10.55,12.36],[-6.65,12.36],[-6.62,12.04],[-.96,14.19],[-.94,14.71],
  [.94,14.71],[.96,14.19],[6.62,12.04],[6.65,12.36],[10.55,12.36]];
const pier19Ring = 1.45;
// Scale the wing separately from the projecting arch. In the west view
// the windows start one course above the dado and the hoppers finish
// just above the transom on the adjacent doors. Heights are estimates.
const pier19Sill=1.61, pier19Head=5.81;
const pier19Lights=halfWidth=>[halfWidth-5.32,halfWidth-2.39];

// Sweep a closed moulding section along the elevation, including its underside
// and end returns, so a pedestrian sees the projection when approaching obliquely.
export function corniceMoulding(batch, wall, edge, section, materials) {
  const ring = ([u, height]) => section.map(([dy, depth]) => wall.point(u, height + dy, depth));
  for (let i = 1; i < edge.length; i++) {
    const a = ring(edge[i - 1]), b = ring(edge[i]);
    for (let j = 0; j < section.length; j++) {
      const next = (j + 1) % section.length;
      batch.quad(materials[j], a[j], b[j], b[next], a[next]);
    }
  }
  for (const end of [edge[0], edge.at(-1)]) {
    const cap = ring(end);
    for (let i = 2; i < cap.length; i++) batch.triangle(materials[0], cap[0], cap[i - 1], cap[i]);
  }
}

// Blend the jambs into the semicircular head with the same stepped section.
export function mouldedArch(batch, wall, r, spring, rise, stone, bevel, reveal, sill = 2.04, breadth = .94) {
  const section = [[0, .021], [0, .15], [.08, .25], [.15, .265],
    [.21, .16], [.73, .16], [.80, .22], [.90, .22], [.94, .12], [.94, -.01]];
  for(const row of section)row[0]*=breadth/.94;
  const finishes = [reveal, bevel, stone, reveal, stone, bevel, stone, bevel, reveal];
  sweepArch(batch,wall,r,spring,rise,sill,section,finishes);
}

function sweepArch(batch,wall,r,spring,rise,sill,section,finishes){
  const foot = side => section.map(([offset, depth]) => wall.point(side * (r + offset), sill, depth));
  let previous = foot(1);
  function connect(next) {
    for (let j = 0; j < finishes.length; j++) {
      batch.quad(finishes[j], previous[j], next[j], next[j + 1], previous[j + 1]);
    }
    previous = next;
  }
  for (let i = 0; i <= 48; i++) {
    const a = Math.PI * i / 48;
    connect(section.map(([offset, depth]) =>
      wall.point((r + offset) * Math.cos(a), spring + (rise + offset) * Math.sin(a), depth)));
  }
  connect(foot(-1));
}

// A broad recessed grey band lies between two pale projecting edges.
// The outer edge returns to the spandrel before the paired pilasters.
function pier19Portal(batch,w,m,r,spring,rise){
  const pale=m.trim,grey=m.cast,shade=m.reveal;
  // Carry the recessed grey band between the pale rings down to the granite.
  // Leave a strip of plaster before the shafts and flare the
  // middle band out to the second roll.
  const section=[[0,-.006],[0,.08],[.075,.18],[.26,.22],[.32,.18],
    [.37,.085],[1.02,.14],[1.065,.28],[1.14,.36],[1.31,.36],
    [1.39,.26],[pier19Ring,.26],[pier19Ring,-.012]];
  sweepArch(batch,w,r,spring,rise,2.22,section,
    [shade,grey,pale,grey,shade,grey,shade,pale,pale,grey,pale,shade]);

  // Continuous granite foot, with a separate projecting pedestal beneath
  // each pair of shafts. Keep the doorway and previous maximum projection.
  for(const sign of [-1,1]){
    for(const [a,b,step] of [[r,6.54,0],[6.54,10.55,.087]]){
      const edge=sign>0 ? [[a,0],[b,0]] : [[-b,0],[-a,0]];
      corniceMoulding(batch,w,edge,
        [[.045,-.03],[.045,.35+step],[.82,.35+step],[.91,.29+step],
          [.98,.29+step],[1.05,.37+step],[1.22,.37+step],[1.28,.28+step],
          [1.69,.28+step],[1.75,.39+step],[1.91,.39+step],[1.97,.31+step],
          [2.23,.31+step],[2.23,-.03]],
        [shade,m.granite,pale,shade,shade,pale,grey,m.granite,shade,pale,pale,grey,pale,shade]);
    }
  }
}

function freightStucco(w, halfWidth, cornice) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 384;
  const width = 2 * halfWidth, height = 15.2;
  const ctx = canvas.getContext('2d');
  ctx.setTransform(canvas.width / width, 0, 0, -canvas.height / height, canvas.width / 2, canvas.height);
  ctx.fillStyle = '#efefed';
  ctx.fillRect(-halfWidth, 0, width, height);

  // Project the ledge onto the plaster in facade coordinates. This part of
  // the waterfront is outside the lobby sun's real-time shadow camera.
  function cast(edge, dx, dy, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(...edge[0]);
    for (const [u, y] of edge.slice(1)) ctx.lineTo(u, y);
    for (let i = edge.length - 1; i >= 0; i--) ctx.lineTo(edge[i][0] + dx, edge[i][1] + dy);
    ctx.closePath();
    ctx.fill();
  }
  const is19=cornice===pier19Cornice,is23=cornice===pier23Cornice;
  const ledge=is19 ? 8.53 : 7.78;
  for (const edge of [cornice, [[-halfWidth, ledge], [-10.55, ledge]],
    [[10.55, ledge], [halfWidth, ledge]]]) {
    if(is19){
      const drop=edge===cornice ? 1.68 : 1.37;
      cast(edge,-.64,-drop,'#9899a3');
      cast(edge,-.56,-drop+.09,'#818394');
      cast(edge,-.21,-drop*.49,'#757889');
    }else if(cornice===pier9Cornice){
      // The projecting rake shades the lettering and upper arch.
      // Soften its lower edge independently of the shallow wing ledges.
      const scale=edge===cornice ? 1.07 : .67;
      cast(edge,-.84*scale,-1.76*scale,'#c4c3ca');
      cast(edge,-.78*scale,-1.64*scale,'#94949e');
      cast(edge,-.26*scale,-.56*scale,'#71717a');
    }else if(is23){
      const drop=edge===cornice?1.63:1.09;
      cast(edge,-.56,-drop,'#c1c1c7');
      cast(edge,-.49,.12-drop,'#a1a1ad');
      cast(edge,-.24,-drop*.45,'#848495');
    }
  }
  for (const side of [-1, 1]) {
    if(is19){
      cast([[side*6.56,2.22],[side*6.56,10.78]],-.31,-.55,'rgba(45,48,66,.32)');
      // Recess between the two shafts, with the neck casting across it.
      cast([[side*8.55-.30,9.44],[side*8.55+.30,9.44]],0,-7.21,'rgba(36,39,53,.25)');
      // The lower sill and the end of each pilaster cast short bands
      // on the plaster. Keep the parking return clear of window shadows.
      if(side<0)cast([[-10.55,0],[-10.55,8.46]],-.77,-1.21,'rgba(35,37,53,.27)');
      for(const x of pier19Lights(halfWidth)){
        const u=side*x;
        cast([[u-1.01,pier19Sill-.06],[u+1.01,pier19Sill-.06]],-.13,-.24,'rgba(42,44,59,.34)');
      }
      // Stronger return shadow from the deep head and each jamb.
      for(const x of [12.72,...pier19Lights(halfWidth)]){
        const u=side*x;
        cast([[u-1.08,pier19Head+.12],[u+1.08,pier19Head+.12]],-.10,-.25,'#79798080');
        cast([[u-1.03,x===12.72 ? .16 : pier19Sill],[u-1.03,pier19Head+.12]],-.13,-.15,'#57596955');
      }
      const end=side*14.92-.73;
      cast([[end,2.02],[end,7.55]],-.18,-.36,'rgba(47,48,65,.22)');
      cast([[side*6.56,9.54],[side*10.54,9.54]],-.16,-.30,'#afb0b6');
      continue;
    }
    const edge = side * (cornice===pier9Cornice ? 6.65 : 6.44);
    cast([[edge, 2.03], [edge, 10.87]], -.43, -.76, '#b5b6bd');
    if(cornice===pier9Cornice){
      cast([[side*6.65,9.48],[side*10.55,9.48]],-.24,-.39,'#92959d');
      const u=side*8.595;
      cast([[u-.225,9.48],[u+.225,9.48]],0,-7.22,'rgba(51,52,70,.19)');
    }
    for (const axis of [7.8, 9.53]) {
      const left = side * axis - .72;
      cast([[left, 2.05], [left, 10.9]], -.16, -.39, '#c0c1c7');
    }
  }

  if(is23 || cornice===pier9Cornice || is19){
    // The wing piers stand proud of the infill. Return shadows are
    // baked in wall space, outside the real-time shadow camera.
    if(is23)cast([[-10.55,0],[-10.55,8.62]],-.87,-1.46,'rgba(36,37,50,.32)');
    if(cornice===pier9Cornice)for(const side of [-1,1]){
      // The projecting entrance shades the adjoining wing.
      if(side<0){
        cast([[-10.55,0],[-10.55,9.26]],-1.14,-1.68,'rgba(44,43,59,.26)');
        cast([[-10.55,8.63],[-10.55,10.77]],-1.78,-3.26,'rgba(44,43,59,.23)');
      }
      for(const axis of [halfWidth-5.63,halfWidth-2.45]){
        const x=side*axis;
        cast([[x-1.1,nineHead],[x+1.1,nineHead]],-.16,-.26,'rgba(52,47,60,.28)');
        cast([[x-1.1,nineSill],[x+1.1,nineSill]],-.18,-.3,'rgba(52,47,60,.20)');
      }
      const door=side*12.72;
      cast([[door-1,5.82],[door+1,5.82]],-.22,-.38,'rgba(42,43,56,.32)');
      if(side>0)cast([[door-1.14,3.98],[door+1.14,3.98]],-.57,-1.62,'rgba(33,35,46,.44)');
      const outer=side*15.74-.66;
      cast([[outer,1.68],[outer,7.6]],-.26,-.49,'rgba(62,57,67,.25)');
    }
    // Trace the arch's outer edge, including the straight jamb below the
    // spring. The projecting ring casts leftwards like the shoulder above.
    const breadth=is19 ? pier19Ring : is23 ? 1.18 : pier9Ring;
    const ring=[[-4.66-breadth,2.04]];
    for(let i=0;i<=24;i++){
      const t=i*Math.PI/24;
      ring.push([-(4.66+breadth)*Math.cos(t),4.8+(4.47+breadth)*Math.sin(t)]);
    }
    cast(ring,-.18,-.30,'rgba(47,46,57,.23)');
    const foot=ctx.createLinearGradient(0,0,0,2.2);
    foot.addColorStop(0,'rgba(43,37,34,.46)');
    foot.addColorStop(.16,'rgba(43,37,34,.17)');
    foot.addColorStop(1,'rgba(43,37,34,0)');
    ctx.fillStyle=foot;
    ctx.fillRect(-halfWidth,0,width,2.2);
  }

  // Fine scored ashlar joints are visible from the sidewalk, especially
  // across the spandrel. Draw at facade scale so the mortar filters at distance.
  ctx.strokeStyle = (is19 || cornice === pier9Cornice) ? 'rgba(92,96,98,.18)' : 'rgba(92,96,98,.35)';
  ctx.lineWidth = .016;
  ctx.beginPath();
  for (let row = 0; row * .65 < height; row++) {
    const y = row * .65;
    ctx.moveTo(-halfWidth, y);
    ctx.lineTo(halfWidth, y);
    for (let u = -halfWidth + (row % 2) * .83; u < halfWidth; u += 1.66) {
      ctx.moveTo(u, y);
      ctx.lineTo(u, y + .65);
    }
  }
  ctx.stroke();

  const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
  let seed = 1919;
  const runoffScale=is19 ? 33 : cornice===pier9Cornice ? 8 : 27;
  const crestSlope = (cornice[4][1] - cornice[3][1]) / cornice[4][0];
  for (let j = 0; j < canvas.height; j++) {
    const y = height * (1 - j / canvas.height);
    for (let i = 0; i < canvas.width; i++) {
      const u = width * (i / canvas.width - .5), distance = Math.abs(u);
      const crest = distance < cornice[4][0]
        ? cornice[3][1] + distance * crestSlope
        : cornice[5][1];
      const above = distance < 10.55 && y > crest;
      const runoff = above ? Math.max(0, Math.sin(u * 5.9 + Math.sin(u * 18 + y * .75)) *
        Math.cos(u * 2.8) * (.6 + .4 * Math.sin(y * 3.5 + u))) : 0;
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const grain = 12 * (seed / 4294967296 - .5) + 3 * Math.sin(u * 2.3 + Math.sin(y * 1.8));
      const wear = 13 * Math.max(0, 1 - y / .55) + runoffScale * runoff;
      const n = (j * canvas.width + i) * 4;
      for (let channel = 0; channel < 3; channel++) pixels.data[n + channel] += grain - wear;
    }
  }
  ctx.putImageData(pixels, 0, 0);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  map.repeat.set(1 / width, 1 / height);
  map.offset.x = .5 - (w.origin[0] * w.tx + w.origin[1] * w.tz) / width;
  return map;
}

// Map distance into the vault along its axis. The exposed stone lip catches
// daylight, while the long inner jambs fall into the shadow of the freight shed.
export function vaultLining(w, depth, stops) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 2;
  const ctx = canvas.getContext('2d');
  const light = ctx.createLinearGradient(0, 0, canvas.width, 0);
  for (const [stop,tone] of stops ?? [[0,'#d6cfc2'], [.04,'#bab5a8'], [.16,'#727579'],
    [.30,'#3d4044'], [.64,'#27292b'], [1,'#191c1f']]) light.addColorStop(stop,tone);
  ctx.fillStyle = light;
  ctx.fillRect(0,0,canvas.width,canvas.height);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const nx = -w.tz, nz = w.tx;
  map.repeat.x = -1/depth;
  map.offset.x = (nx*w.origin[0] + nz*w.origin[1])/depth;
  const mat = new THREE.MeshStandardMaterial({map, emissiveMap:map, emissive:0xffffff,
    emissiveIntensity:.16, roughness:.91, side:THREE.DoubleSide});
  mat.userData.wallBasis = [nx,nz];
  mat.userData.wallTiling = true;
  return mat;
}

// Fit the recessed shutter to the curved opening. In the street
// photograph the lower curtain catches daylight while the upper
// courses and both ends disappear into the shadow of the barrel.
function pier19Shutter(batch,w,solid,r,spring,rise,depth,dark){
  const foot=5.88,head=7.12;
  const halfSpan=y=>r*Math.sqrt(Math.max(0,1-((y-spring)/rise)**2));
  const face=-(depth+.17);
  // Bake the barrel shadow in wall coordinates so the daylight
  // tapers at the jambs and follows the folds up to the crown.
  const canvas=document.createElement('canvas');
  canvas.width=256;canvas.height=128;
  const ctx=canvas.getContext('2d');
  const light=ctx.createLinearGradient(0,128,0,0);
  for(const [y,color] of [[foot,'#464d5e'],[6.35,'#737988'],[head,'#454956'],
    [head+.13,'#202331'],[spring+rise,'#080b11']]){
    light.addColorStop((y-foot)/(spring+rise-foot),color);
  }
  ctx.fillStyle=light;
  ctx.fillRect(0,0,256,128);
  const shadow=ctx.createLinearGradient(0,0,256,0);
  for(const t of [0,1]){
    shadow.addColorStop(t,'rgba(2,4,11,.9)');
    shadow.addColorStop(.23+.54*t,'rgba(2,4,11,0)');
  }
  ctx.fillStyle=shadow;
  ctx.fillRect(0,0,256,128);
  const slat=solid('#e2e6eb',.63);
  slat.map=new THREE.CanvasTexture(canvas);
  slat.map.colorSpace=THREE.SRGBColorSpace;
  slat.map.repeat.set(.5/r,1/(spring+rise-foot));
  slat.map.offset.set(.5-(w.origin[0]*w.tx+w.origin[1]*w.tz)*.5/r,-foot/(spring+rise-foot));
  slat.userData.wallTiling=true;
  slat.userData.wallBasis=[w.tx,w.tz];
  const point=(x,y,z)=>w.point(x*halfSpan(y),y,face+z);
  // Follow the arch with horizontal folds. The top rolls away
  // behind the head instead of forming a vertical rectangular cap.
  function strip(mat,y0,y1,z0,z1){
    batch.quad(mat,point(-1,y0,z0),point(1,y0,z0),point(1,y1,z1),point(-1,y1,z1));
  }
  for(let i=0;i<12;i++){
    const y=foot+(head-foot)*i/12,next=foot+(head-foot)*(i+1)/12;
    strip(dark,y,y+.012,-.02,-.02);
    strip(slat,y+.012,next-.016,-.02,.015);
    strip(dark,next-.016,next,.015,-.02);
  }
  const steps=18;
  const h=t=>head+(spring+rise-head)*Math.sin(t*Math.PI/2);
  const z=t=>-.02-.56*Math.sin(t*Math.PI/2);
  for(let i=0;i<steps;i++){
    const t=i/steps,u=(i+1)/steps;
    strip(slat,h(t),h(u),z(t),z(u));
  }
  // The back of the curtain seals the head of the shed behind it.
  const span=halfSpan(foot);
  w.box(dark,-span,span,5.81,foot,face-.26,face+.06);
  w.box(dark,-span,span,foot,5.92,face-.23,face-.035);
}

// January 2025 Street View at Pier 19 shows a raised shutter, a pair of
// screened gates and an illuminated longitudinal roof monitor behind them.
function screenedFreightEntry(batch,w,solid,r,gateDepth,number,spring,rise){
  const steel=solid(number===19 ? '#17191e' : '#393d40');
  const dark=solid(number===19 ? '#15161a' : '#232528'),rail=solid('#697175'),notice=solid('#bfc1b9');
  if(number===19){
    pier19Shutter(batch,w,solid,r,spring,rise,gateDepth,dark);
  }else{
    w.panel(steel,-r,r,5.88,9.40,-2.72);
    for(let y=5.94;y<9.40;y+=.087)w.panel(dark,-r,r,y,y+.018,-2.707);
    w.box(dark,-r,r,5.81,5.9,-2.82,-2.66);
    w.box(dark,-r,r,7.15,7.24,-2.73,-2.66);
  }
  const canvas=document.createElement('canvas');canvas.width=canvas.height=64;
  const pen=canvas.getContext('2d');pen.strokeStyle='#889094';pen.lineWidth=3.5;
  pen.beginPath();pen.moveTo(0,0);pen.lineTo(64,64);pen.moveTo(64,0);pen.lineTo(0,64);pen.stroke();
  const mesh=new THREE.CanvasTexture(canvas);mesh.wrapS=mesh.wrapT=THREE.RepeatWrapping;
  mesh.colorSpace=THREE.SRGBColorSpace;mesh.repeat.set(13,13);mesh.anisotropy=8;
  const fence=new THREE.MeshBasicMaterial({map:mesh,transparent:true,depthWrite:false,side:THREE.DoubleSide});
  fence.forceSinglePass=true;fence.userData.wallTiling=true;fence.userData.wallBasis=[w.tx,w.tz];
  const cloth=new THREE.MeshStandardMaterial({color:number===19 ? '#191921' : '#272d31',
    transparent:true,opacity:.81,depthWrite:false,side:THREE.DoubleSide});
  cloth.forceSinglePass=true;
  const depth=-gateDepth;
  if(number===19){
    // Keep the screened gate legible in the shade of the freight hall.
    dark.color.set('#101116');
    rail.color.set('#494d50');
    cloth.color.set('#101117');
    fence.color.set('#757779');
  }
  for(const [a,b] of [[-r+.07,-.04],[.04,r-.07]]){
    w.panel(cloth,a,b,.14,2.49,depth-.033);
    w.panel(fence,a,b,.13,2.75,depth-.012);
    for(const y of [.13,1.30,2.49,2.74])w.box(rail,a,b,y-.019,y+.019,depth-.035,depth+.024);
    for(const x of [a,(a+b)/2,b])w.box(rail,x-.023,x+.023,.12,2.8,depth-.036,depth+.03);
    beam(batch,steel,w.point(a+.04,.20,depth+.027),w.point(b-.04,2.47,depth+.027),.032);
    const mid=(a+b)/2;
    w.panel(notice,mid-.13,mid+.13,1.55,1.74,depth+.034);
  }
  for(const side of [-1,1]){
    const [x,,z]=w.point(side*(r+.16),0,.14);
    turned(batch,dark,x,z,[[.06,.29],[.15,.28],[.32,.17],[.59,.10],[.77,.095],[.81,.06]],12);
  }
  // Only the volume seen through the street gates is reconstructed.
  const floor=solid('#383834'),shade=solid('#171c20'),light=solid('#e3ddc9');
  light.emissive.set('#c1b79e');light.emissiveIntensity=.58;
  const room=(a,b,lo,hi,back,front)=>w.box(shade,a,b,lo,hi,back,front);
  w.box(floor,-r-.05,r+.05,.01,number===19 ? .028 : .052,depth-.04,.02);
  w.box(floor,-7.8,7.8,.01,.057,-35,depth);
  // The distant end receives almost no direct light through the arch.
  const endWall=number===19 ? new THREE.MeshBasicMaterial({color:'#07090d',side:THREE.DoubleSide})
    : solid('#101317');
  w.box(endWall,-7.8,7.8,.05,8.2,-35.1,-35);
  for(const side of [-1,1]){
    const x=side*6.96;
    room(x-.12,x+.12,.06,7.8,-35,depth-.12);
    for(let z=-6;z>=-31;z-=4.8){
      w.box(steel,x-.10,x+.10,.06,7.45,z-.10,z+.10);
      const pane=side===1?light:rail;
      for(let j=0;j<5;j++)w.box(pane,x-.15,x+.15,5.65,6.62,z-j*.85-.77,z-j*.85);
    }
  }
  // The Port entrance view shows a continuous dark soffit from the
  // shutter to the shed. The truss depth and light spacing are estimates.
  room(-7.1,7.1,7.46,7.68,-35,number===19?-3.33:-2.78);
  if(number===19)room(-r,r,5.92,7.50,-3.48,-3.32);
  else room(-r,r,5.92,7.50,-3.10,-2.81);
  for(const side of [-1,1]){
    const x=side*(r-.12);
    w.box(dark,x-.10,x+.10,6.31,7.48,-10.67,-2.79);
  }
  for(let z=-5;z>=-34;z-=5.1){
    const span=z>-10.55 ? r-.09 : 6.96;
    const halfBays=z>-10.55 ? 4 : 6;
    const end=i=>w.point(i*span/halfBays,i%2?7.39:6.51,z);
    w.box(dark,-span,span,6.44,6.59,z-.12,z+.12);
    w.box(dark,-span,span,7.34,7.47,z-.12,z+.12);
    for(let j=-halfBays;j<halfBays;j++)beam(batch,dark,end(j),end(j+1),.079);
    w.box(dark,-.29,.29,6.29,6.46,z-.16,z+.16);
    w.box(light,-.21,.21,6.24,6.30,z-.105,z+.105);
  }
}

// Street photographs show a short black fabric awning over the office door
// on the right. Its projection and slope are estimates from the front view.
function pierNineAwning(batch, w, solid, center) {
  const cloth = solid('#252930',.95), hem = solid('#393d43',.85);
  const half = 1.14, back = .07, nose = .73, head = 3.98, lip = 3.28;
  const at = (side, y, d) => w.point(center + side*half,y,d);
  batch.quad(cloth,at(-1,head,back),at(1,head,back),at(1,lip,nose),at(-1,lip,nose));
  for (const side of [-1,1])
    batch.triangle(cloth,at(side,lip,back),at(side,head,back),at(side,lip,nose));
  w.box(cloth,center-half,center+half,lip-.36,lip,back,nose);
  w.box(hem,center-half,center+half,lip-.37,lip-.34,nose-.03,nose+.012);
}

// Pier 19's west photograph resolves eleven courses between the pedestal
// and capital of each entrance pier. The narrow bevel is visible in raking
// light on the south corner. All offsets are estimates in metres.
function rusticatedPier(batch,w,m,a,b,sill,head,count,depth){
  const pitch=(head-sill)/count, arris=.027, joint=.031;
  w.box(m.reveal,a,b,sill,head,.01,depth-.065);
  for(let i=0;i<count;i++){
    const lo=sill+i*pitch+joint,hi=sill+(i+1)*pitch;
    const face=[w.point(a+arris,lo+arris,depth),w.point(b-arris,lo+arris,depth),
      w.point(b-arris,hi-arris,depth),w.point(a+arris,hi-arris,depth)];
    const back=[w.point(a,lo,depth-.062),w.point(b,lo,depth-.062),
      w.point(b,hi,depth-.062),w.point(a,hi,depth-.062)];
    batch.quad(m.trim,...face);
    for(let j=0;j<4;j++){
      const k=(j+1)%4;
      batch.quad(m.trim,back[j],back[k],face[k],face[j]);
    }
  }
}

// Rivera's Pier 9 elevation shows eleven courses, a common neck and a
// broad capital below each parapet shoulder. Sections estimated in metres.
function pierNineShoulder(batch,w,wing,m,interval,halfWidth,side,flank,setback){
  // Turn the plinth back to the recessed wing, but carry the upper
  // capital to the back of the raised shoulder above the wing roof.
  const front=mitredWing(w,side*10.55,side);
  function wrap(edge,section,materials,depth){
    const y=edge[0][1],start=side>0?0:flank.length-depth;
    corniceMoulding(batch,front,edge,section,materials);
    corniceMoulding(batch,flank,[[start,y],[start+depth,y]],section,materials);
  }
  // One continuous dado under both shafts, with two recessed joints.
  // The lower courses stay behind the old 48 cm projection.
  const foot=interval(4.68,10.55).map(x=>[x,0]);
  wrap(foot,[[.045,-.015],[.045,.40],[.24,.40],[.32,.32],
    [.84,.32],[.92,.41],[1.05,.41],[1.10,.29],[1.76,.29],[1.83,.37],
    [1.89,.37],[1.95,.48],[2.07,.48],[2.07,-.015]],
    [m.reveal,m.cast,m.trim,m.stucco,m.cast,m.trim,m.reveal,m.stucco,
      m.trim,m.cast,m.cast,m.trim,m.trim,m.stucco],setback);
  for(const [a,b] of [[6.83,8.37],[8.82,10.39]])
    rusticatedPier(batch,w,m,...interval(a,b),2.26,9.48,11,.29);
  const span=interval(6.65,10.55);
  w.box(m.trim,...span,2.06,2.26,-.02,.35);
  // Continue the eleven courses around the projecting corner.
  const start=side>0?0:flank.length-setback;
  rusticatedPier(batch,flank.wall,m,start,start+setback,2.26,9.48,11,.15);
  flank.wall.box(m.trim,start,start+setback,2.06,2.26,-.02,.15);
  const edge=span.map(x=>[x,9.48]);
  wrap(edge,[[0,-.01],[0,.30],[.055,.39],[.15,.39],[.18,.27],
    [.25,.26],[.32,.30],[.83,.30],[.90,.44],[.98,.44],[1.04,.36],[1.04,-.01]],
    [m.reveal,m.trim,m.trim,m.reveal,m.reveal,m.trim,m.trim,m.trim,m.trim,m.reveal,m.trim,m.stucco],flank.length);
  // A continuous stop below each panel ties the courses into the dado.
  for(const [a,b] of [[15.08,16.40],[halfWidth-1.19,halfWidth+.14]]){
    rusticatedPier(batch,wing,m,...interval(a,b),1.68,7.61,9,.17);
    wing.box(m.trim,...interval(a,b),1.29,1.68,-.02,.15);
  }
}

// The Esri roof plan shows the dark central run shifting toward the
// shed ridge. Carry that gable over the vault, then step down on both
// sides to the low roofs. Heights behind the street crest are estimates.
function pierNineLanding(w,m,felt,parapetDepth){
  const batch=w.batch;
  const zinc=felt.clone();
  zinc.color.set('#848a8b');
  zinc.roughness=.56;
  const apron=felt.clone();
  apron.color.set('#696b68');
  // Carry the vault into the offset monitor. Take the two outer
  // pitches down to their own gutters, leaving a raised central spine.
  // The hip breaks and metal laps behind the crest are estimates.
  const rows=[
    [-parapetDepth,0,6.65,12.59,11.72,11.72,11.72],
    [-3.50,0,6.65,12.59,11.72,11.72,11.72],
    [-4.67,0,6.65,12.59,11.72,11.72,11.72],
    [-6.14,.46,6.48,12.1075,11.26,10.61,10.21],
    [-9.08,1.38,6.14,11.1425,10.34,9.23,8.86],
    [-10.55,1.84,5.965,10.66,9.88,8.74,8.74]
  ];
  for(const sign of [-1,1]){
    const stations=rows.map(([d,x,half,ridge,eave,low,gutter])=>{
      const at=(u,y)=>w.point(u,y,d);
      const edge=x+sign*half;
      return {
        peak:at(x,ridge),lip:at(edge,eave),foot:at(edge,low),
        outer:at(sign*10.55,gutter),base:at(sign*10.55,8.46),
        hem:at(edge+sign*.055,eave-.12),cap:at(x+sign*.16,ridge+.026),
        drip:at(x+sign*.16,ridge-.16*(ridge-eave)/half),fold:at(x,ridge+.084),
        pan:at(edge+sign*.18,low-.008),flashing:at(edge+sign*.06,low+Math.min(.18,eave-low)),
        coping:at(sign*10.55,gutter+.084),inset:at(sign*10.29,gutter+.084)
      };
    });
    for(let i=1;i<stations.length;i++){
      const a=stations[i-1],b=stations[i];
      // Taper the sheet widths as the centre line shifts. Give each
      // folded lap a lit and a shaded face along the actual roof pitch.
      const rib=(row,t,h)=>row.peak.map((v,k)=>v+(row.lip[k]-v)*t+(k===1?h:0));
      for(let k=0;k<8;k++){
        const l=k/8,r=(k+1)/8;
        batch.quad(zinc,rib(a,l,0),rib(a,r,0),rib(b,r,0),rib(b,l,0));
        if(k)for(const side of [-1,1]){
          const edge=l+side*.004;
          batch.quad(m.reveal,rib(a,l,.044),rib(b,l,.044),rib(b,edge,0),rib(a,edge,0));
        }
      }
      batch.quad(m.reveal,a.fold,a.cap,b.cap,b.fold);
      batch.quad(m.reveal,a.cap,a.drip,b.drip,b.cap);
      batch.quad(apron,a.foot,a.outer,b.outer,b.foot);
      if(i<=2){
        batch.quad(m.cast,w.point(sign*10.55,10.92,rows[i-1][0]),a.outer,b.outer,w.point(sign*10.55,10.92,rows[i][0]));
        continue;
      }
      batch.quad(m.cast,a.lip,b.lip,b.foot,a.foot);
      batch.quad(m.cast,a.base,a.outer,b.outer,b.base);
      batch.quad(m.trim,a.lip,b.lip,b.hem,a.hem);
      batch.quad(m.reveal,a.pan,b.pan,b.flashing,a.flashing);
      batch.quad(m.cast,a.outer,b.outer,b.coping,a.coping);
      batch.quad(m.trim,a.coping,b.coping,b.inset,a.inset);
    }
    const tail=stations.at(-1);
    batch.quad(m.reveal,tail.fold,tail.cap,tail.drip,tail.peak);
    const base=p=>[p[0],8.46,p[2]];
    const peak=base(tail.peak),jamb=base(tail.lip);
    batch.quad(m.cast,peak,tail.peak,tail.lip,jamb);
    batch.quad(m.cast,jamb,tail.foot,tail.outer,tail.base);
  }
  w.box(m.cast,-10.55,10.55,8.46,9.86,-4.67,-4.59);
}

// The wing membrane sits below the front and return copings. The
// outer bays drain back to a recessed longitudinal channel. Stop the
// taller abutment flashing against the sloping hip at the shed joint.
function pierNineWing(w,m,felt,halfWidth,setback,sign){
  const front=-setback-.49,back=-10.48;
  const slope=[[10.55,8.97],[10.64,8.97],[10.82,8.69],[18.28,8.46],
    [18.38,8.415],[18.61,8.415],[18.71,8.46],[halfWidth-.72,8.60],[halfWidth-.46,8.82]];
  const at=([x,y],d)=>w.point(sign*x,y,d);
  for(let j=1;j<slope.length;j++){
    const a=slope[j-1],b=slope[j];
    const sheet=j===3 || j===7;
    w.batch.quad(sheet?felt:m.reveal,at(a,front),at(b,front),at(b,back),at(a,back));
    w.batch.quad(m.cast,at(a,back),at(b,back),at([b[0],8.32],back),at([a[0],8.32],back));
  }
}

// Piers 9, 19 and 23 have short street parapets. Use a dark
// roof behind the shoulders and a lower flat roof on each side. The
// step depths and flashing heights are estimates, in facade coordinates.
function steppedFreightRoof(w,m,halfWidth,setback,parapetDepth,number){
  const felt=new THREE.MeshStandardMaterial({color:number===19?'#777773':'#45494a',roughness:.93,side:THREE.DoubleSide});
  felt.map=new THREE.TextureLoader().load(new URL('./textures/observatory-roof-membrane.webp',import.meta.url).href);
  felt.map.colorSpace=THREE.SRGBColorSpace;
  felt.map.wrapS=felt.map.wrapT=THREE.RepeatWrapping;
  felt.map.repeat.setScalar(.16);
  felt.map.anisotropy=4;
  felt.userData.groundTiling=true;

  // Carry the high entrance roof back just far enough to cover the vault.
  // Clear the head of the shed monitor, including the metal ridge cap.
  // The taller Pier 9 ridge would pierce the lower landing used elsewhere.
  w.box(m.stucco,-10.55,10.55,10.95,11.62,-4.65,-.05);
  w.box(m.reveal,-10.54,10.54,9.86,11.57,-4.67,-4.45);
  const landing=10.13;
  if(number===9){
    felt.color.set('#555858');
    felt.map.rotation=Math.atan2(-w.tz,w.tx);
    felt.map.repeat.set(.19,.105);
    pierNineLanding(w,m,felt,parapetDepth);
  }
  else{
    w.box(felt,-10.55,10.55,11.62,11.72,-4.67,-parapetDepth);
    w.box(m.reveal,-10.55,10.55,8.46,landing-.11,-10.55,-4.59);
    w.box(felt,-10.55,10.55,landing-.11,landing,-10.55,-4.64);
    w.box(m.trim,-10.59,10.59,landing,landing+.11,-10.6,-10.36);
  }
  for(const sign of [-1,1]){
    const span=(a,b)=>sign>0?[a,b]:[-b,-a];
    const side=span(10.55,halfWidth-.30);
    if(number===19){
      // Drain the low wings away from the raised portal. Fit the
      // falls and the abutment flashing between the existing walls.
      const start=-.26-setback,end=-10.47;
      const deck=[[10.55,8.94],[10.79,8.94],[10.98,8.72],[halfWidth-.78,8.46],
        [halfWidth-.56,8.46],[halfWidth-.34,8.69]];
      const pt=([x,h],d)=>w.point(sign*x,h,d);
      for(let i=1;i<deck.length;i++){
        const a=deck[i-1],b=deck[i];
        w.batch.quad(i===3?felt:m.reveal,pt(a,start),pt(b,start),pt(b,end),pt(a,end));
        w.batch.quad(m.granite,pt(a,end),pt(b,end),pt([b[0],8.32],end),pt([a[0],8.32],end));
      }
    }else if(number===9)pierNineWing(w,m,felt,halfWidth,setback,sign);
    else w.box(felt,...side,8.32,8.46,-10.54,-.24-setback);
    w.box(m.reveal,...side,8.46,8.63,-10.54,-10.32);
    w.box(m.trim,...side,8.63,8.74,-10.56,-10.26);
    if(number!==9)w.box(m.trim,...span(10.34,10.59),landing,landing+.11,-10.4,-4.63);
    w.box(m.trim,...span(10.34,10.59),11.72,11.82,-4.7,-3.48);
  }
}

// Esri roof plan, scaled to the width of the freight opening. Only
// the two square shoulders return the full 3.5 m. The pitched facade
// stands clear of the dark flat roof between them. Thicknesses estimated.
// Use the same estimated return depth behind Pier 19's taller crest.
function freightShoulders(w,m,depth,top){
  for(const sign of [-1,1]){
    const span=(a,b)=>sign>0?[a,b]:[-b,-a];
    w.box(m.cast,...span(6.65,10.55),11.72,top-.12,-3.5,-depth);
    w.box(m.trim,...span(6.65,10.55),top-.12,top,-3.5,-depth);
    const x=sign*10.55;
    w.batch.quad(m.cast,w.point(x,11.62,0),w.point(x,top,0),
      w.point(x,top,-depth),w.point(x,11.62,-depth));
  }
}

// The two low wings in Rivera's west view have a continuous rendered
// plinth, swept sill and a broad fascia below the metal coping. Use the
// same sections around the corners. Projections are photo estimates.
// Both runs end on the same 45-degree plane at the street corner. A
// straight extrusion would leave a square tab at the end of each ledge.
function mitredWing(w,corner,sign){
  return {point:(x,y,d)=>w.point(x===corner ? x+sign*d : x,y,d)};
}

// Keep the wing roofs low behind the street parapet. The photograph
// puts the coping just below the arch crown, above a deep plain frieze.
function pierNineEave(batch,w,m,plaster,a,b){
  corniceMoulding(batch,w,[[a,0],[b,0]],
    [[7.28,-.01],[7.28,.12],[7.44,.12],[7.52,.25],[7.62,.25],
      [7.76,.63],[8.09,.63],[8.15,.71],[8.24,.71],[8.30,.06],
      [8.93,.06],[8.97,.18],[9.09,.18],[9.14,-.53],[8.44,-.53],[8.44,-.01]],
    [m.reveal,m.cast,m.trim,m.trim,m.reveal,m.trim,m.cast,m.trim,m.trim,
      plaster,m.reveal,m.trim,m.trim,m.cast,m.cast,plaster]);
}

function pierNinePlinth(batch,w,m,plaster,a,b){
  corniceMoulding(batch,w,[[a,0],[b,0]],
    [[.05,-.025],[.05,.27],[.22,.27],[.31,.19],[.42,.19],[.45,.14],
      [1.09,.14],[1.12,.20],[1.22,.20],[1.29,.11],[1.29,-.025]],
    [m.reveal,plaster,plaster,m.trim,m.reveal,plaster,m.reveal,m.trim,m.trim,m.trim,plaster]);
}

// Estimate the parapet from the arch and tall windows in Rivera's
// west elevation. A broad stone band caps the recessed frieze and
// returns along the parking apron. The coping falls toward the roof.
function pier19Eave(batch,w,m,plaster,a,b){
  corniceMoulding(batch,w,[[a,0],[b,0]],
    [[7.55,-.04],[7.55,.085],[7.64,.115],[7.70,.055],[7.70,.012],
      [8.31,.012],[8.35,.18],[8.47,.39],[8.51,.45],[8.58,.45],
      [8.63,.37],[9.23,.37],[9.27,.29],[9.41,.29],[9.44,.41],
      [9.53,.41],[9.47,-.49],[9.34,-.49],[9.34,-.39],[8.43,-.39],[8.43,-.04]],
    [m.reveal,m.cast,m.cast,m.reveal,plaster,m.reveal,m.cast,m.reveal,m.cast,
      m.granite,m.limestone,m.cast,m.limestone,m.reveal,m.trim,m.limestone,
      m.cast,m.reveal,m.granite,m.cast,plaster]);
}

function freightEave(batch,w,m,plaster,a,b){
  corniceMoulding(batch,w,[[a,0],[b,0]],
    [[7.55,-.03],[7.55,.10],[7.63,.14],[7.70,.14],[7.70,.05],
      [8.17,.05],[8.24,.33],[8.31,.47],[8.59,.47],[8.64,.12],
      [9.29,.12],[9.29,.21],[9.40,.21],[9.43,-.56],[8.45,-.56],[8.45,-.03]],
    [m.reveal,m.trim,m.trim,m.reveal,plaster,m.reveal,m.reveal,m.trim,
      m.trim,plaster,m.reveal,m.trim,m.trim,m.reveal,m.reveal,plaster]);
}

// The upper hopper and five-light steel grid are set inside a splayed
// plaster reveal. Reuse the assembly on the returns at their shallower
// glazing line. All dimensions estimated from the west elevation.
// Scale the clear lights to the 9.32 m opening in the west view.
const nineSill=1.32, nineHead=5.86, nineWidth=2.04;
// In the west photograph diffuse light fills the lower lights but
// stops below the hopper. Paint two different banks of pale shades
// behind the moving reflections. The top and jambs stay in shadow.
function pierNineShades(){
  const canvas=document.createElement('canvas');
  canvas.width=512;canvas.height=512;
  const ctx=canvas.getContext('2d');
  for(const x of [0,256]){
    const light=ctx.createLinearGradient(0,0,0,512);
    light.addColorStop(0,'rgba(33,32,44,.52)');
    light.addColorStop(x ? .13 : .34,'rgba(66,63,72,.31)');
    light.addColorStop(x ? .16 : .37,'rgba(156,165,166,.58)');
    light.addColorStop(.85,'rgba(157,161,159,.58)');
    light.addColorStop(1,'rgba(83,87,99,.51)');
    ctx.fillStyle=light;ctx.fillRect(x,0,256,512);
    // The lower shades diffuse the sky in vertical folds. Leave the
    // upper hopper clear and retain the moving street reflection.
    for(let i=0;i<256;i++){
      const fold=Math.sin(i*.36+.9*Math.sin(i*.13))+Math.sin(i*.17);
      ctx.fillStyle='rgba(40,44,53,'+(.06+.03*fold)+')';
      ctx.fillRect(x+i,x?82:190,1,512);
    }
    const edge=ctx.createLinearGradient(x,0,x+256,0);
    for(const [t,a] of [[0,.82],[.12,.48],[.29,0],[.91,0],[1,.5]])
      edge.addColorStop(t,'rgba(22,22,34,'+a+')');
    ctx.fillStyle=edge;ctx.fillRect(x,0,256,512);
  }
  const map=new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;
  return map;
}

// The two dark entries read as single tall openings in the west view.
// Recess the paired leaves and transom together, behind plaster returns.
function pierNineDoor(w,m,glass,iron,bronze,x,width,lo){
  const a=x-width/2,b=x+width/2,d=-.52;
  w.panel(iron,a,b,lo,nineHead,d-.02);
  w.box(m.reveal,a-.1,b+.1,nineHead-.095,nineHead,d-.03,.01);
  w.box(m.trim,a-.15,b+.15,nineHead,nineHead+.14,-.04,.09);
  w.box(m.cast,a-.1,b+.1,.045,lo,d-.03,.06);
  for(const [j,sign] of [[a,-1],[b,1]]){
    const lip=j+sign*.1;
    w.batch.quad(m.cast,w.point(lip,lo,0),w.point(lip,nineHead,0),
      w.point(j,nineHead,d-.02),w.point(j,lo,d-.02));
    w.box(m.trim,lip-.046,lip+.046,lo,nineHead,-.02,.06);
  }
  const top=nineHead-.095,rail=2.46;
  glass.addPanel(w,[a+.06,b-.06],[rail,top],{columns:[0,5],rows:[0,5],
    depth:d,filter:[.47,.47,.45]});
  for(let i=1;i<5;i++){
    const u=a+.06+(width-.12)*i/5,y=rail+(top-rail)*i/5;
    w.box(iron,u-.017,u+.017,rail,top,d,d+.055);
    w.box(iron,a,b,y-.022,y+.022,d,d+.06);
  }
  glass.addPanel(w,[a+.06,b-.06],[.81,2.33],{columns:[0,2],rows:[0,2],
    depth:d,filter:[.28,.30,.31]});
  for(const [left,right] of [[a,x-.01],[x+.01,b]]){
    w.box(bronze,left,right,lo,.81,d,d+.06);
    w.box(iron,left+.085,right-.085,lo+.09,.72,d+.06,d+.075);
    w.box(bronze,left+.13,right-.13,lo+.135,.675,d+.075,d+.096);
    for(const u of [left,right-.076])w.box(bronze,u,u+.076,.81,2.33,d,d+.08);
    w.box(bronze,left,right,1.55,1.60,d,d+.074);
  }
  w.box(bronze,a,b,2.32,rail,d,d+.09);
}

function pierNineWindow(batch,w,m,glass,iron,x,depth,outer){
  const a=x-nineWidth/2,b=x+nineWidth/2;
  const l=a+.07,r=b-.07,rail=4.64;
  const frame=depth+.06;
  const start=outer ? .5 : 0;
  w.panel(iron,a,b,nineSill,nineHead,depth-.01);
  for(const [u,sign] of [[a,-1],[b,1]]){
    const lip=u+sign*.10;
    batch.quad(m.reveal,w.point(lip,nineSill,0),w.point(lip,nineHead,0),
      w.point(u,nineHead,depth-.01),w.point(u,nineSill,depth-.01));
    w.box(m.trim,lip-.048,lip+.048,nineSill,nineHead,-.035,.065);
  }
  w.box(m.trim,a-.18,b+.18,nineHead,nineHead+.14,depth-.02,.09);
  w.box(m.reveal,a-.10,b+.10,nineHead-.05,nineHead,depth-.02,.025);
  // Drain the full depth of the recess across a sloping stone sill.
  corniceMoulding(batch,w,[[a-.14,nineSill],[b+.14,nineSill]],
    [[-.09,depth-.02],[-.09,.17],[-.055,.235],[.012,.235],[.075,depth-.02]],
    [m.reveal,m.cast,m.trim,m.trim,m.cast]);
  w.box(iron,a,b,rail-.065,rail+.065,depth-.02,frame+.049);
  for(const [lo,hi,rows,filter] of [
    [nineSill+.07,rail-.065,5,[.84,.84,.79]],
    [rail+.065,nineHead-.065,2,[.46,.43,.44]]
  ]){
    const column=outer ? 5 : 0;
    glass.addPanel(w,[l,r],[lo,hi],{columns:[column,column+5],rows:[0,rows],depth,filter,
      backingRect:lo<rail ? [start+.002,0,start+.498,1] : undefined});
    for(let i=1;i<5;i++){
      const u=l+i*(r-l)/5;
      w.box(iron,u-.017,u+.017,lo,hi,depth,frame-.012);
    }
    for(let i=1;i<rows;i++){
      const y=lo+i*(hi-lo)/rows;
      w.box(iron,l,r,y-.019,y+.019,depth,frame);
    }
  }
}

// Section 7, p.136 of the Port district nomination describes one bay on
// each return. Repeat the west window pair here as an estimate. Reverse
// the north frame so both sets of sash reflect the exterior.
function pierNineReturn(batch,wall,front,m,glass,iron,side,halfWidth,setback){
  const length=10.53-setback;
  const corners=[0,-length].map(d=>{
    const [x,,z]=front.point(side*halfWidth,0,d);
    return [x,z];
  });
  if(side<0)corners.reverse();
  const w=wall(...corners);
  // Register the first sash with the matching window in the street
  // elevation so the lintel and sill shadows turn the corner too.
  const plaster=m.stucco.clone();
  plaster.map=m.stucco.map.clone();
  const first=halfWidth-5.63-(length/2-1.62);
  plaster.map.wrapS=THREE.MirroredRepeatWrapping;
  plaster.map.offset.x=.5+(first-w.origin[0]*w.tx-w.origin[1]*w.tz)/(2*halfWidth);
  plaster.userData.wallBasis=[w.tx,w.tz];
  let start=0;
  for(const x of [length/2-1.62,length/2+1.62]){
    const a=x-nineWidth/2-.10,b=x+nineWidth/2+.10;
    w.box(plaster,start,a,.045,8.63,-.53,0);
    w.box(plaster,a,b,.045,nineSill,-.53,0);
    w.box(plaster,a,b,nineHead,8.63,-.53,0);
    pierNineWindow(batch,w,m,glass,iron,x,-.197,side>0 ? x<length/2 : x>length/2);
    start=b;
  }
  w.box(plaster,start,length,.045,8.63,-.53,0);
  for(const [a,b] of [[-.14,1.19],[length-1.19,length]]){
    rusticatedPier(batch,w,m,a,b,1.68,7.61,9,.17);
    w.box(m.trim,a,b,1.29,1.68,-.02,.15);
  }
  const corner=mitredWing(w,side>0?0:length,-side);
  pierNinePlinth(batch,corner,m,plaster,0,length);
  pierNineEave(batch,corner,m,plaster,0,length);
}

// Port leasing front view and south approach. The tall side bays have a
// separate top sash and a deeper reveal than the other freight bulkheads.
// Sizes and the steel grid pitch are estimated from the masonry courses.
// Low continuous rendered dado below the recessed sashes, mitred around
// the parking apron. Only the central arch has a stepped stone pedestal.
function freightBase(batch,w,m,plaster,a,b){
  if(m.limestone){
    // The stone base has two setbacks. Stop at the door jambs but
    // return the sloping upper bed beneath both windows.
    corniceMoulding(batch,w,[[a,0],[b,0]],
      [[.045,-.025],[.045,.13],[.26,.13],[.33,.105],[1.03,.105],
        [1.10,.065],[1.43,.065],[1.51,.12],[1.55,.12],[1.55,-.025]],
      [m.reveal,m.cast,m.cast,m.granite,m.limestone,m.cast,m.limestone,m.trim,m.cast,plaster]);
    return;
  }
  corniceMoulding(batch,w,[[a,0],[b,0]],
    [[.045,-.02],[.045,.11],[.30,.11],[.36,.065],[1.41,.065],[1.48,.10],[1.48,-.02]],
    [m.reveal,m.granite??plaster,m.trim,m.granite??plaster,m.trim,m.trim,plaster]);
}

// In Rivera's west elevation, borrowed light breaks through the upper
// panes toward the exposed corner. Keep the street reflections over it.
// Three strips share a texture, from the shaded entry to the outside sash.
function pier19Daylight(){
  const canvas=document.createElement('canvas');
  canvas.width=384;canvas.height=384;
  const ctx=canvas.getContext('2d');
  for(let i=0;i<3;i++){
    const x=i*128;
    const light=ctx.createLinearGradient(x,0,x,384);
    for(const [y,color] of [[0,'#161a20bf'],[.07,'#8994a351'],[.26,'#565d6433'],
      [.29,'#27252670'],[.40,'#44444743'],[.83,'#897c6440'],[1,'#191b2061']])
      light.addColorStop(y,color);
    ctx.fillStyle=light;ctx.fillRect(x,0,128,384);
    // Light from the side return reaches across the two outer windows.
    // Keep the far glazing behind the heavier foreground steel grid.
    if(i){
      const width=i===1 ? 42 : 105;
      ctx.fillStyle='#acbcc376';
      ctx.fillRect(x+118-width,15,width,59);
      ctx.fillStyle='#272c36ac';
      for(let u=116;u>118-width;u-=13)ctx.fillRect(x+u,15,2,59);
      for(let y=23;y<74;y+=16)ctx.fillRect(x+118-width,y,width,2);
      if(i===2){
        ctx.fillStyle='#c1c4af64';
        ctx.fillRect(x+13,103,103,13);
        ctx.fillRect(x+65,119,51,25);
      }
    }
    const edge=ctx.createLinearGradient(x,0,x+128,0);
    for(const [u,color] of [[0,'#161923ad'],[.21,'#16192300'],[.89,'#16192300'],[1,'#1619238c']])
      edge.addColorStop(u,color);
    ctx.fillStyle=edge;ctx.fillRect(x,0,128,384);
  }
  const map=new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;
  return map;
}

function freightSash(batch,w,m,glass,iron,bronze,x,width,sill,head,door,recess,cols=5){
  const a=x-width/2,b=x+width/2,d=-recess+.04;
  // The sash sits within a second, lighter rebate visible from across
  // the tracks. Turn the head down over both bevelled jambs.
  for(const u of [a-.10,b+.10])w.box(m.cast,u-.054,u+.054,sill,head+.13,-.04,.043);
  w.box(m.cast,a-.154,b+.154,head+.13,head+.24,-.03,.063);
  w.box(m.reveal,a-.10,b+.10,head+.08,head+.13,-.07,.035);
  const bottom=door ? 2.34 : sill+.08;
  const left=a+.06,right=b-.06;
  w.box(iron,a-.10,b+.10,sill-.055,head+.09,-recess,d);
  for(const [jamb,lip] of [[a,a-.10],[b,b+.10]]){
    batch.quad(m.reveal,w.point(jamb,sill,d),w.point(jamb,head,d),
      w.point(lip,head+.09,0),w.point(lip,sill,0));
  }
  batch.quad(m.reveal,w.point(a,head,d),w.point(b,head,d),
    w.point(b+.10,head+.09,0),w.point(a-.10,head+.09,0));
  w.box(m.cast,a-.10,b+.10,sill-.06,sill,d,door ? .04 : .14);
  if(door){
    for(const [start,end] of [[a,x-.012],[x+.012,b]]){
      w.box(bronze,start,end,sill,.55,d,d+.073);
      for(const u of [start,end-.075])w.box(iron,u,u+.075,.55,bottom,d,d+.075);
      glass.addPanel(w,[start+.075,end-.075],[.55,bottom-.10],{columns:[0,1],rows:[0,2],
        depth:d+.01,filter:[.32,.31,.30],interiorGlow:.02});
      for(const y of [1.35,bottom-.10])w.box(iron,start,end,y,y+.10,d,d+.08);
    }
  }
  // The short opening lights project in front of the fixed lower sash.
  // Keep the steel meeting rail continuous through the angled jambs.
  // Estimate the outward swing at the foot of Pier 19's upper lights.
  const meeting=4.62,swing=cols===5 ? .135 : 0;
  const strip=door ? 0 : Math.abs(x)<19 ? 1 : 2;
  for(const [lo,hi,rows] of [[bottom,meeting-.07,door?4:5],[meeting+.07,head-.06,2]]){
    const hopper=lo>meeting;
    const dz=hopper ? d+.085 : d+.012;
    let sash=w;
    if(hopper && swing){
      sash=Object.create(w);
      sash.point=(u,y,z)=>w.point(u,y,z+swing*(hi-y)/(hi-lo));
    }
    if(hopper)sash.box(iron,a,b,lo-.01,head,d,dz);
    const backingRect=cols===5 ? [(strip+.01)/3,hopper ? .75 : 0,(strip+.99)/3,hopper ? 1 : .75] : undefined;
    glass.addPanel(sash,[left,right],[lo,hi],{columns:[0,cols],rows:[0,rows],backingRect,
      depth:dz+.004,filter:hopper ? [.24,.25,.32] : [.27,.24,.22]});
    for(let i=1;i<cols;i++){
      const u=left+(right-left)*i/cols;
      sash.box(iron,u-.019,u+.019,lo,hi,dz,dz+.046);
    }
    for(let i=1;i<rows;i++){
      const y=lo+(hi-lo)*i/rows;
      sash.box(iron,left,right,y-.021,y+.021,dz,dz+.052);
    }
  }
  // Rivera's Pier 23 elevation shows a short inset vent centered
  // above the meeting rail, flanked by the two fixed outer lights.
  if(cols===4){
    const l=left+(right-left)/4,r=right-(right-left)/4;
    for(const u of [l,r])w.box(m.cast,u-.034,u+.034,meeting+.075,head-.12,d+.13,d+.165);
    for(const y of [meeting+.105,head-.15])w.box(m.cast,l,r,y-.03,y+.03,d+.13,d+.165);
  }
  w.box(iron,a,b,meeting-.07,meeting+.07,d,d+.136+swing);
}

// The connector hides the facing ends of 19 and 23. The two outside
// bays retain the street detailing (Port survey, §7). Fit the north
// return at 23 to the Coit view using 19's exposed sash as a scale.
function exposedFreightBay(batch,w,m,glass,iron,north){
  const len=w.length,sill=.105,head=north?5.64:pier19Head;
  const interval=(a,b)=>north?[len-b,len-a]:[a,b];
  const [a,b]=interval(1.98,3.92);
  const plaster=north ? m.stucco.clone() : m.trim.clone();
  if(north){
    plaster.map=m.stucco.map.clone();
    plaster.userData.wallBasis=[-w.tx,-w.tz];
    plaster.map.repeat.x*=.24;
    plaster.map.offset.x=.814+(w.origin[0]*w.tx+w.origin[1]*w.tz)*plaster.map.repeat.x;
  }else{
    // The south wall has one opening. Project its own cornice shadow
    // over the cast finish so the street windows never repeat here.
    plaster.userData.wallBasis=[w.tx,w.tz];
    plaster.color.set('#c4bfb3');
    plaster.customProgramCacheKey=()=>'pier19-south-return';
    plaster.onBeforeCompile=shader=>{
      shader.uniforms.returnBasis={value:new THREE.Vector4(...w.origin,w.tx,w.tz)};
      shader.vertexShader='uniform vec4 returnBasis; varying vec2 returnPos;\n'+shader.vertexShader.replace(
        '#include <begin_vertex>',`#include <begin_vertex>
          returnPos=vec2(dot(position.xz-returnBasis.xy,returnBasis.zw),position.y);`);
      shader.fragmentShader='varying vec2 returnPos;\n'+shader.fragmentShader.replace(
        '#include <opaque_fragment>',`
          float u=returnPos.x,h=returnPos.y;
          float eave=smoothstep(7.04,7.43,h)*(1.-smoothstep(8.30,8.57,h));
          float panel=smoothstep(4.13,4.27,u)*(1.-smoothstep(8.41,8.52,u))
            *smoothstep(2.02,2.16,h)*(1.-smoothstep(7.47,7.56,h));
          outgoingLight*=1.-panel*(.12+.25*smoothstep(6.83,7.55,h));
          float jamb=smoothstep(1.88,2.04,u)*(1.-smoothstep(4.04,4.36,u));
          float header=smoothstep(5.68,5.98,h)*(1.-smoothstep(5.98,6.08,h));
          float apron=smoothstep(1.48,1.94,h);
          outgoingLight*= (1.-.48*eave)*(1.-.45*header*jamb)*mix(.75,1.,apron);
          #include <opaque_fragment>`);
    };
  }
  // Return the steel grid and parapet around the exposed corner.
  // Rays through either bank see daylight through the other.
  const cols=north?4:5,recess=north ? .41 : .43;
  w.box(plaster,0,a-.10,.05,8.63,-.49,0);
  if(north)w.box(plaster,b+.10,len,.05,8.63,-.49,0);
  else {
    // Recess the broad rendered panel into the parking return. Keep
    // the solid wall behind it and carry the corner courses to the
    // junction with the lower shed. Depth estimated from the jamb.
    const l=b+.10,r=len-1.26;
    w.box(plaster,l,r,.05,8.63,-.49,-.15);
    w.box(plaster,l,r,.05,2.02,-.15,0);
    w.box(plaster,l,r,7.55,8.63,-.15,0);
    w.box(plaster,r,len,.05,8.63,-.49,0);
    for(const x of [l,r-.24])w.box(plaster,x,x+.24,2.02,7.55,-.15,0);
    rusticatedPier(batch,w,m,r,len,2.02,7.55,9,.17);
    corniceMoulding(batch,w,[[l+.24,2.02],[r-.24,2.02]],
      [[0,-.16],[0,.04],[.065,.04],[.14,-.16]],[m.cast,m.granite,m.trim,m.reveal]);
  }
  w.box(plaster,a-.10,b+.10,.05,head+.09,-.49,-recess);
  w.box(plaster,a-.10,b+.10,head+.09,8.63,-.49,0);
  freightSash(batch,w,m,glass,iron,iron,(a+b)/2,b-a,sill,head,true,recess,cols);
  glass.addDaylightOpening(w,a+.06,b-.06,2.34,head-.06,cols,6,.052-recess);
  const turn=mitredWing(w,north?len:0,north?1:-1);
  if(north)freightEave(batch,turn,m,plaster,0,len);
  else pier19Eave(batch,turn,m,plaster,0,len);
  if(north)rusticatedPier(batch,w,m,...interval(-.157,1.24),1.48,7.55,9,.18);
  else rusticatedPier(batch,w,m,-.157,1.26,2.02,7.55,9,.17);
  freightBase(batch,turn,m,plaster,0,a-.10);
  freightBase(batch,turn,m,plaster,b+.10,len);
}

// Classical timber-framed and stucco-faced bulkheads at Piers 9, 19 and 23.
export function buildFreightBulkhead(batch,wall,solid,parent,buildings,project,site){
  const {center,face,faceAt,number,halfWidth,rollerDoor}=site;
  const w=wall(xy([center,face]),xy([center+1,faceAt(center+1)]));
  const m={stucco:solid('#c6c8cd'),trim:solid('#dcdce0'),reveal:solid('#777a82')};
  for(const mat of [m.stucco,m.trim]){
    mat.emissive.set('#c6cad4');mat.emissiveIntensity=.27;
  }
  const cornice = number === 9 ? pier9Cornice : number === 19 ? pier19Cornice : pier23Cornice;
  m.stucco.map = freightStucco(w, halfWidth, cornice);
  m.stucco.userData.wallTiling = true;
  m.stucco.userData.wallBasis = [w.tx, w.tz];
  m.stucco.emissiveIntensity = .035;
  m.trim.emissiveIntensity = .055;
  m.trim.color.set('#e0e1e3');
  if(number===9 || number===19 || number===23){
    // Project the cast aggregate obliquely so the deep returns and
    // projecting courses keep the same grain as the forward faces.
    const grain=new THREE.TextureLoader().load(new URL('./textures/pier-29-cast-concrete.webp',import.meta.url).href);
    grain.wrapS=grain.wrapT=THREE.RepeatWrapping;
    grain.repeat.set(.27,.31);
    grain.colorSpace=THREE.SRGBColorSpace;
    grain.anisotropy=8;
    m.trim.map=grain;
    m.trim.userData.wallTiling=true;
    m.trim.userData.wallBasis=[w.tx-.73*w.tz,w.tz+.73*w.tx];
  }
  if(number===9){
    m.stucco.color.set('#dbdee2');
    m.trim.color.set('#f8fbff');
    m.trim.emissiveIntensity=.16;
    m.reveal.color.set('#838691');
    m.cast=m.trim.clone();
    m.cast.color.set('#c6c9d1');
    m.cast.emissiveIntensity=.095;
  }
  if(number===19 || number===23){
    m.trim.color.set('#e1e6f0');
    m.trim.emissiveIntensity=.145;
    m.reveal.color.set('#9195a0');
    m.cast=m.trim.clone();
    m.cast.color.set('#bec1ca');
    m.cast.emissiveIntensity=.09;
  }
  if(number===19){
    // A warmer stone base and cool outer rings read separately from
    // the cast wall at the far curb. Reuse the skewed aggregate mapping.
    m.granite=m.cast.clone();
    m.stucco.color.set('#c9c7c2');
    m.limestone=m.trim.clone();
    m.limestone.color.set('#cbc3b1');
    m.limestone.emissiveIntensity=.068;
    m.granite.color.set('#a5a49f');
    m.granite.emissiveIntensity=.048;
    m.cast.color.set('#aca99f');
    m.trim.color.set('#dadbd8');
    m.trim.emissiveIntensity=.105;
  }
  const iron=solid(number===19 ? '#292c2e' : '#3c4647',.38),bronze=solid('#463f36');
  const glass=new CurtainWallGlazing(buildings.filter(b=>!b.part && b.p.length).filter(b=>{
    const [u,v]=pierCoordinates(...project(b.p[0]));return v<0 && Math.hypot(u-center,v)<170;
  }).map(b=>reflectionBox(b.p.map(project),b.h)),{steelSash:true,waterLevel:-2.2,
    backingMap:number===9 ? pierNineShades() : number===19 ? pier19Daylight() : undefined});
  const recess = number===19 ? .43 : number===23 ? .41 : .24;
  // Keep the vault at its surveyed threshold. Both flanking window walls
  // sit behind its shoulders in the street view. Keep the rear seam fixed.
  const setback=site.wingSetback ?? 0;
  const offset=u=>{
    const [x,,z]=w.point(u,0,-setback);
    return [x,z];
  };
  const wingFace=setback ? wall(offset(0),offset(1)) : w;
  function shoulderReturn(hand){
    const ends=[0,-3.5].map(d=>{
      const [x,,z]=w.point(hand*10.55,0,d);
      return [x,z];
    });
    if(hand<0)ends.reverse();
    const flank=wall(...ends);
    return {length:flank.length,wall:flank,...mitredWing(flank,hand>0?0:flank.length,-hand)};
  }
  const steppedRoof=number===9 || number===19 || number===23;
  const r=4.66,spring=4.8,rise=4.47,shoulder=11.62;
  const lining = vaultLining(w,rollerDoor ? 10.55 : 4.59,number===9
    ? [[0,'#fff9ed'],[.08,'#ede9e2'],[.21,'#b7b2a8'],[.36,'#696768'],[.70,'#27292c'],[1,'#191b20']]
    : number===19
    ? [[0,'#fffaf1'],[.035,'#a8a8aa'],[.09,'#504f53'],[.21,'#1e1e27'],[.55,'#19191e'],[1,'#111218']]
    : undefined);
  archedBay(batch,w,{...m,reveal:lining},0,r,rise,spring,shoulder,4.59,0);
  // Three concentric mouldings share a smooth, recessed barrel vault.
  if(number===9)pierNinePortal(batch,w,m,r,spring,rise);
  else if(number===19)pier19Portal(batch,w,m,r,spring,rise);
  else{
    const archStone=steppedRoof ? solid('#f1f1ee') : m.trim;
    mouldedArch(batch,w,r,spring,rise,archStone,solid('#b7bbc3'),m.reveal,2.04,1.18);
  }
  for(const side of [-1,1]){
    const interval=(a,b)=>[Math.min(side*a,side*b),Math.max(side*a,side*b)];
    if(steppedRoof)w.box(m.stucco,...interval(r,10.55),.045,8.46,-10.55,-4.59);
    w.box(m.stucco,...interval(r,10.55),.045,shoulder,steppedRoof?-4.59:-10.55,0);
    // Fill the spaces between the openings and leave their jambs exposed.
    const openings = number===9
      ? [[12.72,1.78,.10,true],[halfWidth-5.63,nineWidth,nineSill,false],[halfWidth-2.45,nineWidth,nineSill,false]]
      : number===19
      ? [[12.72,1.83,.12,true],...pier19Lights(halfWidth).map(x=>[x,1.82,pier19Sill,false])]
      : [[12.72,1.78,.10,true], [halfWidth-5.63,1.68,1.50,false], [halfWidth-2.45,1.68,1.50,false]];
    const exposedEnd=(number===19 && side===1) || (number===23 && side===-1);
    const coreEnd=exposedEnd||number===9 ? halfWidth-.52 : halfWidth;
    const backing=number===9 ? .66 : recess;
    wingFace.box(m.stucco,...interval(10.55,coreEnd),.045,steppedRoof?8.32:8.63,-10.53+setback,-backing);
    if(exposedEnd)wingFace.box(m.stucco,...interval(coreEnd,halfWidth),8.48,8.63,-10.53+setback,-recess);
    let previous = 10.55;
    for (const [x,width,sill,door] of openings) {
      const left = x-width/2-.10, right = x+width/2+.10;
      wingFace.box(m.stucco,...interval(previous,left),.045,8.63,-backing,0);
      if(!door || number!==9)wingFace.box(m.stucco,...interval(left,right),.045,sill-.06,-backing,0);
      const head=number===19 ? pier19Head+.09 : number===9 ? nineHead : 5.67;
      wingFace.box(m.stucco,...interval(left,right),head,8.63,-backing,0);
      previous = right;
    }
    wingFace.box(m.stucco,...interval(previous,halfWidth),.045,8.63,-backing,0);
    const wing=steppedRoof ? mitredWing(wingFace,side*halfWidth,side) : w;
    if(number===9)pierNineEave(batch,wing,m,m.stucco,...interval(10.55,halfWidth));
    else if(number===19)pier19Eave(batch,wing,m,m.stucco,...interval(10.55,halfWidth));
    else if(steppedRoof)freightEave(batch,wing,m,m.stucco,...interval(10.55,halfWidth));
    else for(const [lo,hi,d] of [[7.64,7.83,.25],[7.83,8.12,.36],[8.55,8.77,.23]])
      wingFace.box(m.trim,...interval(10.5,halfWidth+.15),lo,hi,-.14,d);
    if(number!==9 && number!==19)for(const [a,b,lo,hi,d] of [[r,10.55,.12,.56,.25],[r,10.55,.65,.89,.20],
      [r,10.55,1.35,1.5,.21]])w.box(m.trim,...interval(a,b),lo,hi,-.14,d);
    if(number===9){
      pierNineShoulder(batch,w,wingFace,m,interval,halfWidth,side,shoulderReturn(side),setback);
    }else if(number===19){
      // Eleven short courses flank a continuous central fillet. The
      // necking above them lines up with the crown of the clear opening.
      const shaftBase=2.23,shaftTop=9.44;
      w.box(m.stucco,...interval(6.56,10.54),shaftBase,shaftTop,-.015,.105);
      for(const [near,far] of [[6.61,8.28],[8.82,10.49]]){
        rusticatedPier(batch,w,m,...interval(near,far),shaftBase,shaftTop,11,.34);
      }
      // Wrap the capitals back to the wing wall. The former flat
      // ends left a bare rectangle under both projecting shoulders.
      const neck=[[0,.025],[0,.36],[.10,.45],[.22,.45],[.28,.22],
        [.48,.22],[1.10,.51],[1.19,.54],[1.26,.43],[1.69,.43],[1.69,-.01]];
      const finish=[m.cast,m.trim,m.trim,m.reveal,m.cast,m.reveal,m.trim,m.cast,m.stucco,m.trim,m.stucco];
      const cap=interval(6.56,10.55).map(x=>[x,shaftTop]);
      corniceMoulding(batch,mitredWing(w,side*10.55,side),cap,neck,finish);
      const flank=shoulderReturn(side);
      corniceMoulding(batch,flank,[[0,shaftTop],[flank.length,shaftTop]],neck,finish);
      rusticatedPier(batch,wingFace,m,...interval(14.19,15.65),2.02,7.55,9,.17);
      rusticatedPier(batch,wingFace,m,...interval(halfWidth-1.26,halfWidth+(exposedEnd ? .155 : 0)),2.02,7.55,9,.17);
    }else{
      // Greenwich platform view, May 2019. The paired shafts rise
      // into a broad unbroken capital below the projecting shoulder.
      for(const [a,b] of [[6.75,8.35],[8.82,10.49]])
        rusticatedPier(batch,w,m,...interval(a,b),2.08,9.82,12,.28);
      w.box(m.trim,...interval(6.68,10.55),9.82,10.08,0,.43);
      w.box(m.stucco,...interval(6.75,10.52),10.08,11.22,0,.24);
      rusticatedPier(batch,wingFace,m,...interval(15.32,16.76),1.48,7.55,9,.18);
      rusticatedPier(batch,wingFace,m,...interval(halfWidth-1.24,halfWidth+(exposedEnd ? .155 : 0)),1.48,7.55,9,.18);
    }
    // Rusticated bases stop at the side door. The plinth steps out below each pier.
    for(const [a,b] of [[r+.03,10.5],[10.56,11.67],[13.77,halfWidth]]){
      if(number===19 || (number===23 && a>10.55)){
        if(a>10.55)freightBase(batch,wing,m,m.stucco,...interval(a,b));
        continue;
      }
      if(number===9){
        if(a>10.55)pierNinePlinth(batch,wing,m,m.stucco,...interval(a,b));
        continue;
      }
      for(const [lo,hi,d] of [[.12,.54,.31],[.55,.67,.28],[.70,1.38,.22],[1.38,1.48,.28]]){
        const course=steppedRoof && lo<.55 ? m.stucco : m.trim;
        w.box(course,...interval(a,b),lo,hi,-.05,d);
      }
    }
    if(!steppedRoof)w.box(m.reveal,...interval(10.55,halfWidth),7.32,7.63,.02,.05);
    for (const [x,width,lo,door] of openings) {
      if(number===19 || number===23){
        const head=number===23?5.58:pier19Head,cols=number===23?4:5;
        freightSash(batch,wingFace,m,glass,iron,bronze,side*x,width,lo,head,door,recess,cols);
        if(exposedEnd && !door)glass.addDaylightOpening(wingFace,side*x-width/2+.06,side*x+width/2-.06,
          lo+.08,head-.06,cols,7,-recess+.052);
      }
      else if(number===9 && !door)pierNineWindow(batch,wingFace,m,glass,iron,side*x,-.36,x>halfWidth-4);
      else pierNineDoor(wingFace,m,glass,iron,bronze,side*x,width,lo);
    }
    const u=center+side*halfWidth;
    const start=number===9 ? xy([u,faceAt(u)]) : offset(side*halfWidth);
    const back=xy([u,faceAt(u)+10.5]);
    const returnWall=exposedEnd && side<0?wall(back,start):wall(start,back);
    if(number===9)pierNineReturn(batch,wall,wingFace,m,glass,iron,side,halfWidth,setback);
    else if(exposedEnd)exposedFreightBay(batch,returnWall,m,glass,iron,side<0);
    else{
      // Turn the higher north parapet above the freight connector.
      if(number===19){
        const flank=wall(back,start);
        pier19Eave(batch,mitredWing(flank,flank.length,1),m,m.cast,0,flank.length);
      }
      // Close the short step back to the adjoining connector at Pier 19.
      const startDepth=-setback;
      returnWall.box(m.stucco,startDepth,returnWall.length,.04,8.64,-.1,.12);
      if(number!==19)returnWall.box(m.trim,startDepth,returnWall.length,7.83,8.12,-.27,.27);
    }
    if (rollerDoor) {
      const x = side*(r-.025);
      // The vault ends below the lower landing. Stop the lining there
      // so that the jamb does not protrude through the stepped roof.
      const head=number===19 || number===23 ? spring+rise : shoulder;
      batch.quad(lining,w.point(x,.05,-.008),w.point(x,head,-.008),
        w.point(x,head,-10.55),w.point(x,.05,-10.55));
      w.box(iron,...interval(r-.11,r+.02),.12,1.09,-.41,.035);
    } else {
      // Keep the shaded jamb clear of the coplanar stucco behind it.
      w.box(lining,...interval(r-.018,r+.10),.05,spring,-4.59,-.008);
    }
  }
  // Bridge the two wings behind the gable; the vault encloses the recess.
  // The rakes on 19 and 23 belong to thin street parapets. Return its end
  // walls to the roof step, leaving the membrane exposed behind it.
  // The thickness and depth of the returns are estimates.
  const parapetDepth=number===9 ? .54 : number===23 ? .62 : .48;
  if(steppedRoof)steppedFreightRoof(w,m,halfWidth,setback,parapetDepth,number);
  else w.box(m.stucco,-10.55,10.55,10.95,shoulder,-10.53,-.05);
  // The Port front view has a shallow rake nearly parallel to the
  // projecting cornice, with a short raised block at the flagstaff.
  const crest=number===19
    ? pier19Crest
    : number===9
    ? pier9Crest
    : [[-10.55,12.54],[-6.65,12.54],[-6.48,12.04],[-1.02,14.18],[-.93,14.76],
    [.93,14.76],[1.02,14.18],[6.48,12.04],[6.65,12.54],[10.55,12.54]];
  for(let i=1;i<crest.length;i++){
    const [a,lo]=crest[i-1],[b,hi]=crest[i];
    batch.quad(m.stucco,w.point(a,shoulder,0),w.point(b,shoulder,0),w.point(b,hi,0),w.point(a,lo,0));
    const d=-parapetDepth;
    batch.quad(number===9?m.cast:m.stucco,w.point(a,shoulder,d),w.point(a,lo,d),w.point(b,hi,d),w.point(b,shoulder,d));
    batch.quad(m.trim,w.point(a,lo,d),w.point(b,hi,d),w.point(b,hi,0),w.point(a,lo,0));
  }
  const shoulderTop=crest[0][1];
  if(number===9 || number===19){
    freightShoulders(w,m,parapetDepth,shoulderTop);
    // Set the flagstaff back on a masonry spine below the raised block.
    const cap=number===9 ? 14.90 : crest[4][1];
    w.box(m.cast,-.53,.53,11.72,cap-.44,-1.18,-parapetDepth);
    w.box(m.trim,-.61,.61,cap-.44,cap,-1.24,-parapetDepth);
  }else if(number===23){
    for(const side of [-1,1]){
      const ends=(a,b)=>side>0 ? [a,b] : [-b,-a];
      w.box(m.cast,...ends(10.12,10.54),11.70,shoulderTop,-3.5,-parapetDepth);
      w.box(m.reveal,...ends(6.71,10.12),11.70,shoulderTop-.42,-3.5,-3.21);
      w.box(m.trim,...ends(6.67,10.12),shoulderTop-.42,shoulderTop-.34,-3.54,-3.17);
    }
    w.box(m.cast,-.27,.27,11.70,14.46,-.90,-parapetDepth);
  }
  const coping = solid(steppedRoof ? '#a5a6a2' : '#797e80');
  const parapet=steppedRoof ? mitredWing(mitredWing(w,-10.55,-1),10.55,1) : w;
  corniceMoulding(batch, parapet, crest, [[-.13, -.04], [-.13, .13], [0, .17], [.045, -.04]],
    [m.reveal, coping, m.trim, m.stucco]);
  // Rivera's elevation shows the light raking fascia continuing across
  // the two capitals, with a deep shadow below its projecting soffit.
  function freightShelf(face,edge){
    if(number===19){
      corniceMoulding(batch,face,edge,
        [[.15,-.025],[.15,.61],[.08,.84],[-.29,.84],[-.34,.71],[-.39,.66],[-.45,.28],[-.45,-.025]],
        [m.cast,m.trim,m.trim,m.cast,m.reveal,m.cast,m.reveal,m.stucco]);
      return;
    }
    corniceMoulding(batch,face,edge,
      [[.12,-.02],[.12,.57],[.05,.68],[-.27,.68],[-.32,.48],[-.38,.29],[-.38,-.02]],
      [m.trim,m.trim,m.trim,m.reveal,m.trim,m.reveal,m.stucco]);
  }
  if(number===19 || number===23)freightShelf(parapet,cornice);
  else if(number===9){
    pierNineShelf(batch,parapet,m,cornice);
  }
  else corniceMoulding(batch, w, cornice, [[.045, -.02], [.045, .59], [-.085, .60], [-.17, .47], [-.28, .21], [-.28, -.02]],
    [m.trim, m.trim, m.trim, m.reveal, m.reveal, m.stucco]);

  if(steppedRoof){
    const eave=cornice[0][1];
    // Carry the projecting cornice and metal coping around the short
    // sides of the raised parapet; both are visible from the promenade.
    for(const hand of [-1,1]){
      const side=shoulderReturn(hand);
      const edge=[[0,eave],[side.length,eave]];
      if(number===9)pierNineShelf(batch,side,m,edge);
      else freightShelf(side,edge);
      corniceMoulding(batch,side,[[0,shoulderTop],[side.length,shoulderTop]],
        [[-.13,-.04],[-.13,.13],[0,.17],[.045,-.04]],[m.reveal,coping,m.trim,m.stucco]);
    }
  }
  if(number!==9){
    // The keystone has a sloped face and a projecting cap. Its wider top
    // interrupts the curved moulding, immediately below the pier lettering.
    const front = number===19
      ? [[-.44,9.30,.44],[.44,9.30,.44],[.68,10.68,.66],[-.68,10.68,.66]]
      : [[-.46, 9.48, .43], [.46, 9.48, .43], [.68, 10.87, .70], [-.68, 10.87, .70]];
    batch.quad(m.trim, ...front.map(p => w.point(...p)));
    for (let j = 0; j < front.length; j++) {
      const a = front[j], b = front[(j + 1) % front.length];
      batch.quad(m.reveal, w.point(...a), w.point(...b), w.point(b[0], b[1], .17), w.point(a[0], a[1], .17));
    }
    if(number===19){
      // Set the cap on the narrower outer ring below the inscription.
      corniceMoulding(batch,w,[[-.78,10.68],[.78,10.68]],
        [[-.01,.12],[-.01,.62],[.11,.77],[.24,.77],[.24,.12]],
        [m.reveal,m.cast,m.trim,m.trim,m.cast]);
    }else{
      w.box(m.reveal, -.71, .71, 10.86, 10.96, .12, .71);
      w.box(m.trim, -.75, .75, 10.96, 11.12, .10, .79);
    }
  }
  if(number!==9 && number!==19)for (const side of [-1, 1]) {
    const edge = [side * (r + .08), side * 10.58].sort((a,b) => a-b);
    for (const [lo, hi, depth, mat] of [[.82, .96, .40, m.reveal], [.96, 1.10, .46, m.trim],
      [1.10, 1.81, .32, m.stucco], [1.81, 1.92, .37, m.reveal], [1.92, 2.08, .48, m.trim]]) {
      w.box(mat, ...edge, lo, hi, .08, depth);
    }
  }
  for(const x of [-10.55,10.55])w.box(m.stucco,x-.04,x+.04,shoulder,shoulderTop,-3.5,0);
  if (rollerDoor) {
    facadeLettering(parent,w,'· P I E R · '+String(number).split('').join(' ')+' ·',0,11.57,.29,4.95,1.46,'#353637','Georgia, serif',{archRise:.37, weight:500});
  } else {
    facadeLettering(parent,w,'P I E R   9',0,11.67,.30,4.20,1.08,'#363837',
      'Georgia, serif',{archRise:.28,weight:500});
  }
  if(!rollerDoor){
    pierNineAwning(batch,wingFace,solid,12.72);
    const plaque=solid('#49524f',.53),rim=solid('#918672',.38);
    // The directory occupies a single stack on the inner south shaft.
    for(const y of [2.59,3.26,3.93]){
      w.box(rim,6.86,8.34,y,y+.58,.275,.328);
      w.box(plaque,6.90,8.30,y+.04,y+.54,.328,.348);
    }
  }
  const [fx,,fz]=w.point(0,0,-.65);
  turned(batch,m.trim,fx,fz,[[number===19 ? crest[4][1]-.12 : number===9 ? pier9Crest[4][1]-.12 : 14.60,.09],[21.83,.042],[21.9,.067],[22.0,.018]],10);
  const cloth=(u,v)=>w.point(u*1.22,21.68-u*.56-v*.77,-.65+u*.32+.12*Math.sin(u*10+v));
  for(let j=0;j<9;j++)batch.quad(m.trim,cloth(j/9,0),cloth((j+1)/9,0),cloth((j+1)/9,1),cloth(j/9,1));
  // Through the arch the old central aisle is several tones darker than the
  // street. Put the joinery and return walls behind the vault so they have depth.
  if(rollerDoor){
    screenedFreightEntry(batch,w,solid,r,site.gateDepth,number,spring,rise);
  }else{
    buildPierNineGate(batch,w,solid,glass,r,spring,rise);
  }
  glass.finish(parent,'Pier '+number+' steel sash and entrance');
}
