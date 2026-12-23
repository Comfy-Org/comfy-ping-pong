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
  const end=40.06-2.44*level, rear=35.93-1.73*level;
  const slope=.38, angle=Math.atan(slope);
  const r=4.08+.38*level, radius=10.35;
  const center=rear-slope*end-radius*Math.tan((Math.PI/2-angle)/2);
  point(0,.10);
  for(let i=0;i<=5;i++){
    const t=i*Math.PI/10;
    point(end-r+r*Math.sin(t),.10+r-r*Math.cos(t));
  }
  for(let i=0;i<=9;i++){
    const t=i*(Math.PI/2-angle)/9;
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
  stone.emissive.set('#514747');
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
  const L=w.length,span=L/bays,post=Math.min(.54,span*.18);
  const head=base*.575,sill=base*.738,top=base*.904;
  const shadow=m.shadow;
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
    w.box(shadow,a,b,head-.16,head,-.73,-.018);
    w.box(m.edge,a,b,-.12,.13,-.70,.01);
    const panes=Math.max(1,Math.round((b-a)/1.39));
    const transom=head*.65,doors=w.tx<-.9 && i===1;
    // A pale inner shade shows through the recessed shopfront, below
    // the dark transom. Both surfaces reflect the actual street scene.
    w.panel(m.shop,a,b,.13,transom,-.65);
    w.panel(m.fanlight,a,b,transom,head-.15,-.65);
    for(let j=0;j<=panes;j++){
      const x=a+(b-a)*j/panes;
      const foot=doors && Math.abs(x-(a+b)/2)<1.14 ? 2.76 : .13;
      w.box(m.frame,x-.037,x+.037,foot,head-.15,-.675,-.56);
    }
    for(const h of [.13,transom,head-.27])w.box(m.frame,a,b,h,h+.105,-.68,-.54);
    w.box(m.trim,a,b,transom,transom+.035,-.55,-.51);
    if(doors){
      // Paired closed leaves in the bay-facing elevation.
      const mid=(a+b)/2;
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

function ribbon(w,m,level,lo,hi,first){
  const L=w.length,panes=Math.max(1,Math.round(L/1.51));
  const sill=lo+.13,head=lo+(hi-lo)*(level===4?.46:.535);
  // Glass meets glass at the turns. Keep the narrow metal joints
  // on the outside of the panes and recess the head under the stone.
  m.glass.addPanel(w,[0,L],[sill,head],{columns:[first,first+panes],rows:[level+2,level+3],
    depth:0,filter:[.68,.93,.88],blindDrop:0});
  w.box(m.frame,0,L,lo,sill,-.18,.042);
  w.box(m.shadow,0,L,head-.065,head,-.18,.16);
  w.box(m.stone,0,L,head,hi,-.21,.018);
  w.box(m.trim,0,L,hi-.16,hi-.088,-.07,.06);
  w.panel(m.joint,0,L,hi-.205,hi-.16,.022);
  for(let i=0;i<panes;i++){
    const u=i*L/panes;
    w.panel(m.frame,u,u+.04,sill,head,.012);
    w.panel(m.seam,u,u+.012,head,hi,.021);
    if(level===4 && (first+i)%2===0)medallion(w,u+L/panes/2,(head+hi)/2,.51,m);
  }
  return panes;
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
  const shop=probe.apply(solid('#344346',.24),{strength:.82,normalWeight:.49,blur:.22});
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
  batch.floor(m.edge,footprint,base);
  for(let level=0;level<5;level++){
    const plan=ribbonPlan(street,level),lo=base+level*pitch,hi=lo+pitch;
    let first=0;
    for(const w of sides(batch,plan)){
      if(w.tz>.99)w.panel(stone,0,w.length,lo,hi);
      else first+=ribbon(w,m,level,lo,hi,first);
    }
    batch.floor(m.edge,plan,hi);
  }
  // Set the service penthouse back from the two curved parapets.
  // SF Planning 2011.1122E gives an overall height of about 104 ft.
  const roof=solid('#adafa8'),screen=solid('#888c89');
  street.box(screen,3.9,18.4,height,height+2.72,-17.7,-5.7);
  street.box(roof,3.78,18.52,height+2.72,height+2.86,-17.82,-5.58);
  street.box(screen,5.6,11.8,height,height+1.54,-21.1,-17.7);
  m.glass.finish(parent,'Bayside Plaza ribbon glazing');
}
