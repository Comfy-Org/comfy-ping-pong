import * as THREE from 'three';
import { RoomReflectionProbe } from './RoomReflectionProbe.js';
import { CurtainWallGlazing } from './CurtainWallGlazing.js';

// Bayside Plaza, OSM 32862467. Local x runs along Steuart toward Howard,
// d toward the bay. The Esri roof view shows a common street line and
// offset terraces on the other two elevations. Setbacks, radii and
// mechanical screen heights are estimates. The mapped roof is at 28.8 m.
function ribbonPlan(street,level) {
  const plan=[];
  const point=(x,d)=>{
    const [u,,v]=street.point(x,0,-d);
    plan.push([u,v]);
  };
  // The first glass band follows the podium. The deeper intermediate
  // terraces then pull the crown back from the Howard corner.
  const end=40.06-[0,1.72,4.32,7.18,9.76][level];
  const rear=35.93-[0,1.43,3.27,5.15,6.92][level];
  const slope=.38, angle=Math.atan(slope);
  const r=4.65+.49*level, radius=11.68;
  const center=rear-slope*end-radius*Math.tan((Math.PI/2-angle)/2);
  point(0,.10);
  for(let i=0;i<=7;i++){
    const t=i*Math.PI/14;
    point(end-r+r*Math.sin(t),.10+r-r*Math.cos(t));
  }
  for(let i=0;i<=12;i++){
    const t=i*(Math.PI/2-angle)/12;
    point(end-radius+radius*Math.cos(t),center+radius*Math.sin(t));
  }
  point(-.016*rear,rear);
  return plan;
}

// Fine granite grain and softer patches of different mineral colour.
// Project the tile in metres around the curved wall and into the reveals.
function granite(solid){
  const n=256,data=new Uint8Array(n*n*4);
  let seed=188;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const a=x*2*Math.PI/n,b=y*2*Math.PI/n;
    const grain=random(),v=224+5*Math.sin(3*a+Math.cos(4*b))+4*Math.sin(2*b-a)
      +27*(random()-.5)-(grain<.064?64:0);
    data.set([v,v-2,v-3,255],4*(x+y*n));
  }
  const tile=new THREE.DataTexture(data,n,n);
  tile.colorSpace=THREE.SRGBColorSpace;
  tile.wrapS=tile.wrapT=THREE.RepeatWrapping;
  tile.repeat.setScalar(.64);tile.generateMipmaps=true;
  tile.minFilter=THREE.LinearMipmapLinearFilter;
  tile.magFilter=THREE.LinearFilter;tile.anisotropy=4;tile.needsUpdate=true;
  const stone=solid('#d8c5bc',.58);
  stone.map=tile;stone.userData.wallTiling=true;
  stone.emissive.set('#635450');
  return stone;
}

// Two rows of circular bosses in the workshop photo (2022, slide 37).
function medallion(w,u,y,r,m){
  const p=(angle,scale,d)=>w.point(u+r*scale*Math.cos(angle),y+r*scale*Math.sin(angle),d);
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6,b=a+Math.PI/6;
    w.batch.quad(i<6?m.trim:m.joint,p(a,1,.018),p(b,1,.018),p(b,.74,.13),p(a,.74,.13));
    w.batch.triangle(m.edge,p(a,.74,.13),p(b,.74,.13),w.point(u,y,.155));
  }
}

function podium(w,m,base,bays){
  const L=w.length,span=L/bays,post=Math.min(.49,span*.153);
  const head=base*.575,sill=base*.738,top=base*.904;
  const shadow=m.shadow;
  // Project the continuous granite spandrel over the recessed storefront.
  // Keep the back of the display behind the original line of the piers.
  w.box(m.joint,0,L,head-.12,head,-.84,.034);
  w.box(m.edge,0,L,head,head+.11,-.01,.075);
  // Deep ground-floor openings, two punched lights above each shop bay.
  // The continuous recessed lining also closes the short corner returns.
  w.box(m.stone,0,L,head,sill,-.69,0);
  w.box(m.stone,0,L,top,base,-.69,0);
  w.panel(m.joint,0,L,base-.16,base-.12,.004);
  w.box(m.edge,0,L,base-.12,base,-.17,.035);
  for(let i=0;i<bays;i++){
    const left=i*span,right=left+span,a=left+post,b=right-post;
    for(const [u,v] of [[left,a],[b,right]]){
      w.box(m.stone,u,v,-.14,head,-.74,0);
      w.box(m.joint,u,v,-.14,.26,-.50,.008);
      for(let k=1;k<5;k++)w.panel(m.seam,u,v,k*head/5,k*head/5+.014,.003);
    }
    w.panel(m.seam,left,left+.015,.26,base,.006);
    w.box(shadow,a,b,head-.24,head-.12,-1.48,-.018);
    w.box(m.edge,a,b,-.12,.13,-1.48,.01);
    const panes=Math.max(1,Math.round((b-a)/1.39));
    const doors=w.tx<-.9 && i===1;
    const transom=doors?3.06:head*.65;
    // Two planes let the shaded backing move behind street reflections.
    // Return both jambs to it, including on the short corner facets.
    for(const x of [a,b]){
      w.batch.quad(m.joint,w.point(x,.13,-.72),w.point(x,.13,-1.48),
        w.point(x,head-.20,-1.48),w.point(x,head-.20,-.72));
    }
    m.glass.addPanel(w,[a,b],[.13,head-.20],{depth:-1.46,columns:[0,panes],
      rows:[0,2],filter:[.44,.62,.65],blindDrop:.29});
    w.panel(m.shop,a,b,.13,transom,-.65);
    w.panel(m.fanlight,a,b,transom,head-.21,-.65);
    for(let j=0;j<=panes;j++){
      const x=a+(b-a)*j/panes;
      const foot=doors && Math.abs(x-(a+b)/2)<1.14 ? 2.76 : .13;
      w.box(m.frame,x-.037,x+.037,foot,head-.15,-.675,-.56);
    }
    for(const h of [.13,transom,head-.27])w.box(m.frame,a,b,h,h+.105,-.68,-.54);
    w.box(m.trim,a,b,transom,transom+.035,-.55,-.51);
    if(doors){
      // Recess the closed entrance under a deeper bronze header.
      const mid=(a+b)/2;
      w.box(m.frame,a,b,2.76,transom,-.69,-.16);
      w.box(m.trim,a,b,transom-.075,transom,-.17,-.09);
      for(const side of [-1,1]){
        const x=mid+side*1.21;
        w.box(m.joint,x-.07,x+.07,.13,2.76,-.65,-.25);
      }
      for(const x of [mid-1.14,mid,mid+1.14])w.box(m.frame,x-.05,x+.05,.13,2.76,-.65,-.46);
      w.box(m.frame,mid-1.19,mid+1.19,2.61,2.76,-.65,-.46);
      w.box(m.frame,mid-1.19,mid+1.19,.13,.33,-.65,-.46);
    }
    const count=span>4?2:1;
    for(let j=0;j<count;j++){
      const mid=left+(j+.5)*span/count,half=span/count*.34;
      w.box(m.stone,mid-span/count/2,mid-half,sill,top,-.59,0);
      w.box(m.stone,mid+half,mid+span/count/2,sill,top,-.59,0);
      w.box(m.joint,mid-half,mid+half,sill,sill+.09,-.59,.012);
      w.box(shadow,mid-half,mid+half,top-.08,top,-.59,-.015);
      m.glass.addPanel(w,[mid-half,mid+half],[sill+.09,top-.08],
        {columns:[2*i+j,2*i+j+1],rows:[1,2],depth:-.51,filter:[.58,.64,.57]});
      medallion(w,mid,(head+sill)/2,Math.min(.39,half*.63),m);
    }
  }
}

// Offset the shared vertices along the corner bisectors. Sweeping one
// continuous section closes the reveals between the curved glass facets,
// the eased granite nose and the recessed terrace behind the parapet.
function ribbon(walls,m,level,lo,hi){
  const sill=lo+.13,head=lo+(hi-lo)*(level===4?.54:.635);
  const section=[[lo-.26,-.32],[lo-.26,0],[lo+.095,0],[sill,-.11],[sill,-.19],
    [head,-.19],[head,-.075],[head-.06,-.075],[head-.06,.035],
    [head+.045,.035],[head+.13,.012],[hi-.13,.012],[hi-.105,.05],
    [hi+.055,.05],[hi+.055,-.31],[hi-.27,-.31]];
  const materials=[m.shadow,m.frame,m.joint,m.frame,null,m.shadow,m.shadow,m.frame,
    m.joint,m.edge,m.stone,m.joint,m.edge,m.trim,m.joint];
  const slices=walls.map((w,i)=>{
    const prev=walls[(i+walls.length-1)%walls.length];
    const f=1/(1+prev.tx*w.tx+prev.tz*w.tz);
    return section.map(([y,d])=>[w.origin[0]-d*(prev.tz+w.tz)*f,y,w.origin[1]+d*(prev.tx+w.tx)*f]);
  });
  let first=0;
  for(const [i,w] of walls.entries()){
    const left=slices[i],right=slices[(i+1)%walls.length];
    const point=(t,y,d)=>w.point(t*w.length,y,d);
    const party=w.tz>.99;
    for(const [k,mat] of materials.entries()){
      if(mat||party)w.batch.quad(party?m.stone:mat,left[k],right[k],right[k+1],left[k+1]);
    }
    if(party)continue;
    // Horizontal joints continue through the curved faces, above the
    // ribbon windows and below the round bosses at the crown.
    w.panel(m.seam,0,w.length,head+.26,head+.28,.015);
    // The glass uses its own inset edge so adjacent panes touch exactly.
    const a=left[4],b=right[4];
    const inset={
      tx:w.tx,tz:w.tz,
      point:(t,y)=>[a[0]+(b[0]-a[0])*t,y,a[2]+(b[2]-a[2])*t],
    };
    const count=Math.max(1,Math.round(w.length/1.50));
    m.glass.addPanel(inset,[0,1],[sill,head],{columns:[first,first+count],rows:[level+2,level+3],
      depth:0,filter:[.76,1.10,1.09],blindDrop:0});
    for(let n=0;n<count;n++){
      const t=n/count;
      const [x,,z]=inset.point(t,sill);
      const u=(x-w.origin[0])*w.tx+(z-w.origin[1])*w.tz;
      w.box(m.frame,u-.024,u+.024,sill,head,-.21,-.13);
      const v=Math.min(.016/w.length,.02);
      w.batch.quad(m.seam,point(t,head+.13,.017),point(t+v,head+.13,.017),
        point(t+v,hi-.13,.017),point(t,hi-.13,.017));
      if(level===4&&(first+n)%2===0)medallion(w,(n+.5)*w.length/count,(head+hi)/2,.51,m);
    }
    first+=count;
  }
}

// Flat roof behind the curved crown. The aerial gives the equipment
// footprint. Heights of the louvres and service deck are estimates.
function serviceRoof(w,h,m){
  const screen=m.frame,cap=m.edge;
  w.box(m.joint,3.9,18.4,h-.25,h+.38,-17.7,-5.7);
  w.box(screen,4.08,18.22,h+.38,h+2.72,-17.52,-5.88);
  for(const x of [4.06,18.24]){
    for(let i=0;i<6;i++){
      const d=-17.52+i*1.94;
      w.box(m.joint,x-.05,x+.05,h+.38,h+2.72,d+.025,d+1.915);
    }
  }
  for(const d of [-17.56,-5.84]){
    for(let i=0;i<8;i++){
      const y=h+.50+i*.275;
      w.box(m.edge,4.08,18.22,y,y+.075,d-.075,d+.075);
    }
    for(let i=0;i<=6;i++){
      const x=4.08+i*14.14/6;
      w.box(cap,x-.055,x+.055,h+.38,h+2.72,d-.12,d+.12);
    }
  }
  w.box(cap,3.98,18.32,h+2.72,h+2.86,-17.68,-5.72);
  w.box(m.joint,5.6,11.8,h-.25,h+1.42,-21.1,-17.5);
  w.box(cap,5.52,11.88,h+1.42,h+1.54,-21.18,-17.5);
}

export function buildBaysidePlaza(batch,parent,ring,height,sides,solid,neighbors){
  // The two mapped spans along Steuart form a single structural run.
  const outline=sides(batch,ring);
  const footprint=outline.filter((w,i)=>w.tx<.99 || outline[(i+outline.length-1)%outline.length].tx<.99)
    .map(w=>w.origin);
  const walls=sides(batch,footprint);
  const street=walls.find(w=>w.tx>.99);
  const stone=granite(solid);
  // Captured from the game with this building hidden. Reproject the
  // neighbouring towers across the shopfronts as the viewer turns.
  const probe=new RoomReflectionProbe(new URL('./textures/bayside-plaza.webp',import.meta.url).href,{
    origin:[-57,-113],axis:[1,0],capture:[0,3.65,0],min:[-62,0,-68],max:[58,65,38],
  });
  const shop=probe.apply(solid('#345056',.24),{strength:.86,normalWeight:.41,blur:.34});
  shop.transparent=true;
  shop.opacity=.56;
  shop.depthWrite=false;
  shop.forceSinglePass=true;
  const fanlight=probe.apply(solid('#152228',.24),{strength:.55,normalWeight:.42,blur:.32});
  const m={stone,shop,fanlight,glass:new CurtainWallGlazing(neighbors,{waterLevel:-2.2}),
    trim:solid('#d5dadd',.36),frame:solid('#323d43'),joint:solid('#665951'),
    edge:solid('#b8a99c'),shadow:solid('#3c3434'),seam:solid('#94827b')};
  m.trim.emissive.set('#777e83');
  m.edge.emissive.set('#564d49');
  const base=height*.345,pitch=(height-base)/5;
  // Keep the shared wall against the YMCA solid.
  for(const w of walls){
    if(w.tz>.99)w.panel(stone,0,w.length,-.14,base);
    else podium(w,m,base,Math.max(1,Math.round(w.length/5.64)));
  }
  const deck=solid('#a7a8a5');
  deck.map=new THREE.TextureLoader().load(new URL('./textures/observatory-roof-membrane.webp',import.meta.url).href);
  deck.map.colorSpace=THREE.SRGBColorSpace;
  deck.map.wrapS=deck.map.wrapT=THREE.RepeatWrapping;
  deck.map.repeat.setScalar(.15);
  deck.userData.groundTiling=true;
  batch.floor(deck,footprint,base);
  for(let level=0;level<5;level++){
    const plan=ribbonPlan(street,level),lo=base+level*pitch,hi=lo+pitch;
    ribbon(sides(batch,plan),m,level,lo,hi);
    batch.floor(deck,plan,hi-.25);
  }
  serviceRoof(street,height,m);
  m.glass.finish(parent,'Bayside Plaza ribbon glazing');
}
