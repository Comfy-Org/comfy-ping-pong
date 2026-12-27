import * as THREE from 'three';
import { RoomReflectionProbe } from './RoomReflectionProbe.js';
import { masonry } from './EmbarcaderoYMCA.js';

// 8 Mission Street. The seven OSM building parts establish the terrace outlines.
// Heller Manus' completed-building photos and the July 2020 WETA Plaza view
// show eight floors at the round corner. The extra 3.4 m above the mapped
// storey stack, window projection and screen depths are photographic estimates.
const base = 7.8, pitch = 3.4, brickTop = base + 4 * pitch;

function contains(ring, [x,z]) {
  let inside = false;
  for (let i=0,j=ring.length-1; i<ring.length; j=i++) {
    const [ax,az]=ring[i], [bx,bz]=ring[j];
    if ((az>z)!==(bz>z) && x<(bx-ax)*(z-az)/(bz-az)+ax) inside=!inside;
  }
  return inside;
}

// Fit the rounded Mission corner through the mapped end and middle points.
// The surrounding notches are the reveals on either side of the turret.
function roundCorner(points) {
  const arcStart=7, arcEnd=11;
  const [ax,az]=points[arcStart], [bx,bz]=points[9], [cx,cz]=points[arcEnd];
  const u=bx-ax,v=bz-az,s=cx-ax,t=cz-az, det=2*(u*t-v*s);
  const ox=ax+(t*(u*u+v*v)-v*(s*s+t*t))/det;
  const oz=az+(u*(s*s+t*t)-s*(u*u+v*v))/det;
  const radius=Math.hypot(ax-ox,az-oz), a=Math.atan2(az-oz,ax-ox);
  const sweep=(Math.atan2(cz-oz,cx-ox)-a+Math.PI*2)%(Math.PI*2);
  const arc=Array.from({length:31},(_,i)=>{
    const angle=a+sweep*i/30;
    return [ox+radius*Math.cos(angle),oz+radius*Math.sin(angle)];
  });
  return {points:[...points.slice(0,arcStart),...arc,...points.slice(arcEnd+1)],arc,center:[ox,oz]};
}

// Eight curtain positions in one atlas. Keep reflections continuous across
// the tall lights and put the blinds behind the dark steel grid.
function roomLights(batch){
  const canvas=document.createElement('canvas');
  canvas.width=1024;canvas.height=256;
  const ctx=canvas.getContext('2d');
  for(let i=0;i<8;i++){
    const x=i*128;
    const sky=ctx.createLinearGradient(0,0,0,256);
    sky.addColorStop(0,'#314352');
    sky.addColorStop(.09,'#6891aa');
    sky.addColorStop(.48,'#9dc9e1');
    sky.addColorStop(.94,'#86aec3');
    sky.addColorStop(1,'#33404b');
    ctx.fillStyle=sky;ctx.fillRect(x,0,128,256);
    ctx.fillStyle='rgba(26,45,55,'+[.07,.16,.09,.29,.06,.11,.14,.21][i]+')';
    ctx.fillRect(x,0,128,256);
    const width=[21,47,10,6,32,17,102,25][i];
    for(let j=0;j<width;j++){
      ctx.fillStyle='rgba(205,223,230,'+(.55+.18*Math.sin(j*.79)+.09*Math.cos(j*1.8))+')';
      ctx.fillRect(x+(i%2?127-j:j),8,1,246);
    }
    ctx.fillStyle='#324553';
    ctx.fillRect(x,0,128,5);ctx.fillRect(x,250,128,6);
    ctx.fillRect(x,0,4,256);ctx.fillRect(x+124,0,4,256);
  }
  const map=new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=8;
  const mat=new THREE.MeshLambertMaterial({map,emissiveMap:map,emissive:'#b2b8c2',side:THREE.DoubleSide});
  const uv=[];
  batch.surfaceUVs??=new Map();
  batch.surfaceUVs.set(mat,uv);
  // The inner rooms face the shaded courtyard. Share the same atlas
  // but attenuate the sky reflection behind the deeper brick reveals.
  const shaded=mat.clone(),shadeUV=[];
  shaded.color.set('#8e8585');
  shaded.emissive.set('#716767');
  batch.surfaceUVs.set(shaded,shadeUV);
  return (w,a,b,lo,hi,d,index,inShade=false)=>{
    w.panel(inShade?shaded:mat,a,b,lo,hi,d);
    const u=(index%8)/8,v=u+1/8;
    (inShade?shadeUV:uv).push(u,0,v,0,v,1,u,0,v,1,u,1);
  };
}

// The WETA Plaza view and the 2024 Embarcadero elevation show paired
// steel cases with glazed returns, a heavy sill and a narrow dark vent.
function glassBay(w,m,a,b,lo,hi,depth,bay){
  const mid=(a+b)/2,projected=depth>.4;
  const back=depth<0?depth-.09:0;
  // Keep the casing unbiased so it cannot obscure the glass at distance.
  w.box(m.frame,a,b,lo,hi,back,depth);
  const rows=Math.max(1,Math.round((hi-lo)/pitch));
  for(let row=0;row<rows;row++){
    const y=lo+row*(hi-lo)/rows,top=lo+(row+1)*(hi-lo)/rows;
    const sill=y+(!row && projected ? .49 : .10);
    // The solid mullion between rooms stands proud of the two frames.
    if(projected)w.box(m.sash,mid-.072,mid+.072,y,top,depth,depth+.15);
    for(const side of [-1,1]){
      const left=side<0?a+.085:mid+.105,right=side<0?mid-.105:b-.085;
      m.room(w,left,right,sill,top-.13,depth+.024,bay*3+row*3+(side+1)/2);
      // Narrow casement at the outer edge, louver at the inner edge.
      const split=side<0?left+.48:right-.48;
      const vent=mid+side*.37;
      w.panel(m.sash,split-.04,split+.04,sill,top-.13,depth+.058);
      w.panel(m.vent,vent-.23,vent+.23,top-.88,top-.14,depth+.05);
      for(const yBar of [sill+.48,top-.88])
        w.panel(m.sash,left,right,yBar,yBar+.08,depth+.076);
      if(projected){
        const at=(z,h,d=.022)=>w.point(side<0?a-d:b+d,h,z);
        w.batch.quad(m.lights[(row+bay)%2+1],at(.075,sill),at(depth-.08,sill),
          at(depth-.08,top-.14),at(.075,top-.14));
        for(const h of [sill+.48,top-.88])
          w.batch.quad(m.frame,at(.1,h,.044),at(depth-.1,h,.044),at(depth-.1,h+.08,.044),at(.1,h+.08,.044));
      }
    }
    w.box(m.sash,a,b,y,y+.09,depth,depth+.09);
    if(!projected)w.panel(m.vent,mid-.065,mid+.065,y+.1,top-.07,depth+.04);
  }
  if(projected)w.box(m.frame,a,b,lo-.23,lo,0,depth+.08);
  w.box(m.frame,a-.06,b+.06,hi,hi+.12,back,depth+.11);
}

// The waterfront photograph shows dark, deeply set shopfronts under the
// four projecting window stacks. Keep all reveals behind the lot line.
// One continuous reflection across the arches, with warm light behind it.
function arcadeGlass(batch){
  const canvas=document.createElement('canvas');
  canvas.width=2048;canvas.height=256;
  const ctx=canvas.getContext('2d');
  ctx.scale(2,2);
  const sky=ctx.createLinearGradient(0,0,0,128);
  for(const [t,c] of [[0,'#12202a'],[.42,'#243740'],[.59,'#58717b'],
    [.65,'#435155'],[.9,'#283238'],[1,'#141d22']])sky.addColorStop(t,c);
  ctx.fillStyle=sky;
  ctx.fillRect(0,0,1024,128);
  // A low reflected horizon breaks across the mullions, behind the
  // brighter sky band. The transom lights stay small in daylight.
  ctx.fillStyle='rgba(18,32,38,.54)';
  for(let i=0;i<90;i++){
    const y=63+7*Math.sin(i*.47)+3*Math.cos(i*1.7);
    ctx.fillRect(i*12,y,12,85-y);
  }
  for(let i=0;i<37;i++){
    const x=i*29+11*Math.sin(i*7);
    ctx.fillStyle='rgba(15,25,28,.42)';
    ctx.fillRect(x,0,4,128);
    ctx.fillStyle='rgba(188,210,219,.08)';
    ctx.fillRect(x+4,0,10,128);
    const y=43+9*Math.sin(4*i);
    const glow=ctx.createRadialGradient(x,y,0,x,y,6);
    glow.addColorStop(0,'#ffe8b7');
    glow.addColorStop(.19,'#f0c48e');
    glow.addColorStop(.27,'rgba(236,163,84,.24)');
    glow.addColorStop(1,'rgba(216,137,56,0)');
    ctx.fillStyle=glow;
    ctx.fillRect(x-12,y-12,24,24);
  }
  const map=new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace;
  map.anisotropy=8;
  const glass=new THREE.MeshLambertMaterial({map,emissiveMap:map,emissive:'#b4babd',side:THREE.DoubleSide});
  const uv=[];
  batch.surfaceUVs??=new Map();
  batch.surfaceUVs.set(glass,uv);
  return (w,a,b,depth)=>{
    // Sample a 35 m run starting at the round corner.
    const u=(-w.point(a,0,0)[0]-237)/35,v=u+(b-a)/35;
    w.panel(glass,a,b,0,3.43,depth);
    uv.push(u,0,v,0,v,1,u,0,v,1,u,1);
  };
}

// Actual openings in the two-storey plinth. The shallow arch is backed
// by recessed transom glass, with two square lights in the floor above.
function waterfrontBase(w,m,count,entrance=-1){
  const width=w.length/count;
  const waterfront=entrance<0;
  const depth=waterfront?-.56:-.22;
  const pier=(a,b,lo,hi)=>w.box(m.brick,a,b,lo,hi,depth-.04,0);
  for(let j=0;j<count;j++){
    const start=j*width, end=start+width, mid=start+width/2;
    const half=waterfront?Math.min(3.04,width*.37):.34*width,a=mid-half,b=mid+half;
    const spring=2.91, crown=u=>spring+.51*(1-((u-mid)/half)**2);
    pier(start,a,-.2,4);
    pier(b,end,-.2,4);
    if(waterfront){
      m.arcade(w,a,b,depth);
      w.box(m.frame,a,b,.01,.18,depth,-.1);
      w.box(m.cap,a,b,-.1,.025,depth,0);
    }else w.panel(m.glass[0],a,b,-.2,spring,depth);
    // Dark recessed vestibule under the barrel canopy.
    if(j===entrance){
      w.box(m.frame,mid-1.42,mid+1.42,0,2.73,-.21,-.05);
      for(const u of [mid-.65,mid+.65])
        w.panel(m.lights[0],u-.58,u+.58,.15,2.21,-.025);
    }
    for(let k=0;k<12;k++){
      const l=a+(b-a)*k/12,r=a+(b-a)*(k+1)/12;
      const edge=(x,d)=>w.point(x,crown(x),d);
      w.batch.quad(m.brick,edge(l,0),edge(r,0),w.point(r,4,0),w.point(l,4,0));
      w.batch.quad(m.frame,edge(l,0),edge(r,0),edge(r,depth),edge(l,depth));
      if(!waterfront)w.batch.triangle(m.glass[1],w.point(mid,spring,depth),edge(l,depth),edge(r,depth));
      else w.batch.quad(m.frame,edge(l,-.38),edge(r,-.38),
        w.point(r,crown(r)-.11,-.38),w.point(l,crown(l)-.11,-.38));
    }
    const front=depth+.13, panes=waterfront?6:5;
    w.box(m.frame,a,b,2.28,2.4,depth,front);
    for(let k=1;k<panes;k++){
      if(j===entrance && (k===2 || k===3))continue;
      const x=a+(b-a)*k/panes;
      w.box(m.sash,x-.043,x+.043,.01,crown(x),depth,front-.03);
    }
    if(j===entrance){
      // A broad brick spandrel behind the arch carries the canopy.
      pier(start,end,4,base);
      continue;
    }
    pier(start,end,4,4.77);
    pier(start,end,6.31,base);
    for(const side of [-1,1]){
      const x=mid+side*width*.205;
      const l=side<0?start:mid,r=side<0?mid:end;
      pier(l,x-.77,4.77,6.31);
      pier(x+.77,r,4.77,6.31);
      w.panel(m.frame,x-.77,x+.77,4.77,6.31,-.19);
      m.room(w,x-.68,x+.68,4.86,6.22,-.15,j*3+side+2);
    }
  }
}

// Low continuous terrace edges step down twice towards Don Chee Way.
// Keep the open screen behind the coping on both exposed returns.
function terrace(w,m,top){
  const l=w.length;
  w.box(m.cap,0,l,top-.11,top+.1,-.23,.08);
  w.box(m.frame,0,l,top+.92,top+.99,-.35,-.27);
  const n=Math.ceil(l/2.3);
  for(let i=0;i<=n;i++){
    const u=l*i/n;
    w.panel(m.sash,u-.036,u+.036,top,top+.94,-.31);
  }
}

// The museum photos show segmental brick heads and dark recessed
// transoms over a light stone base. Continue the module onto Steuart.
// Use the street reflection only on panes facing the opposite block.
function steuartArch(w,m,a,b,street){
  const mid=(a+b)/2,half=(b-a)/2,spring=3.03;
  const crown=x=>spring+.47*(1-((x-mid)/half)**2);
  const at=(u,y,d)=>w.point(u,y,d);
  const depth=street?-.34:-.22;
  const pane=street?m.shop:m.lights[0];
  w.panel(pane,a,b,.01,spring,depth);
  for(let i=0;i<12;i++){
    const u=a+(b-a)*i/12,v=a+(b-a)*(i+1)/12;
    const y=crown(u),h=crown(v);
    // Separate the row of header bricks from the running bond above.
    const rise=street?.18:0;
    if(street)w.batch.quad(m.brick,at(u,y,0),at(v,h,0),at(v,h+rise,0),at(u,y+rise,0));
    w.batch.quad(m.clay,at(u,y+rise,0),at(v,h+rise,0),at(v,4,0),at(u,4,0));
    w.batch.quad(m.frame,at(u,y,0),at(v,h,0),at(v,h,depth),at(u,y,depth));
    w.batch.triangle(street?pane:m.lights[1],at(mid,spring,depth),at(u,y,depth),at(v,h,depth));
  }
  w.box(m.frame,a,b,2.33,2.44,depth,depth+.13);
  for(const u of [a+.055,mid-half*.48,mid+half*.48,b-.055])
    w.box(m.frame,u-.05,u+.05,.01,crown(u),depth,depth+.11);
  w.box(m.frame,mid-.035,mid+.035,.01,2.34,depth,depth+.11);
  if(street){
    w.box(m.frame,a,b,.012,.14,depth,depth+.12);
    w.box(m.cap,a,b,-.13,.026,depth,0);
  }
}

// Three mapped steps between the museum and the Mission chamfer.
// Steuart opening widths, sill heights and setbacks are estimates from
// the Don Chee stop views and the hotel's adjoining Mission elevation.
function steuartWing(w,m,top){
  const L=w.length,count=Math.round(L/3.85),bay=L/count;
  const brick=m.clay;
  const pier=(a,b)=>{
    w.box(m.plinth,a,b,-.18,1,-.39,0);
    w.box(brick,a,b,1,4,-.39,0);
  };
  for(let i=0;i<count;i++){
    const mid=(i+.5)*bay,half=count===1?1.68:1.37,a=mid-half,b=mid+half;
    pier(i*bay,a);
    steuartArch(w,m,a,b,true);
    pier(b,(i+1)*bay);
  }

  // Punched windows with brick returns. The room texture and curtains
  // sit behind a continuous steel stop and a projecting lower sill.
  function storey(row,lo,hi,sill,head,half){
    const upper=lo>=brickTop,finish=upper?m.stone:brick;
    const face=upper?-.42:0,back=face-.29;
    const wall=(l,r,y,t)=>w.box(finish,l,r,y,t,back-.04,face);
    wall(0,L,lo,sill);
    wall(0,L,head,hi);
    let start=0;
    for(let i=0;i<count;i++){
      const mid=(i+.5)*bay,a=mid-half,b=mid+half;
      wall(start,a,sill,head);
      w.box(m.frame,a,b,sill,head,back,back+.05);
      m.room(w,a+.068,b-.068,sill+.072,head-.065,back+.058,i+row*3);
      if(row){
        const rail=head-.55;
        for(const u of [a+.49,b-.49])w.box(m.sash,u-.033,u+.033,sill,head,back+.05,face-.11);
        w.box(m.frame,a,b,rail,rail+.066,back+.05,face-.105);
      }
      w.box(m.sash,a-.024,b+.024,sill-.085,sill,back,face+.055);
      start=b;
    }
    wall(start,L,sill,head);
    w.panel(upper?m.cap:m.joint,0,L,lo-.014,lo+.026,face+.003);
  }
  storey(0,4,base,4.78,6.39,.72);
  for(let i=0;i<4;i++){
    const y=base+i*pitch;
    storey(i+1,y,y+pitch,y+.38,y+pitch-.51,1.12);
  }
  // Set the pale upper rooms back behind the brick shoulders. Return
  // the stone at both ends so a view along the walk cannot see inside.
  if(top>brickTop){
    w.box(m.cap,0,L,brickTop-.126,brickTop+.024,-.78,.1);
    for(const x of [0,L-.18])w.box(m.stone,x,x+.18,brickTop,top-.14,-.42,0);
    for(let i=0;i<Math.round((top-brickTop)/pitch);i++){
      const y=brickTop+i*pitch;
      storey(5+i,y,y+pitch,y+.18,Math.min(top-.76,y+pitch-.18),1.22);
    }
    w.box(m.stone,0,L,top-.62,top-.11,-.42,-.16);
    w.box(m.frame,0,L,top-.69,top-.62,-.43,-.20);
  }
  terrace(w,m,top);
}

// Don Chee Way, seen from the court steps. The 2017 and 2019 stop
// photos show two floors of rooms above the small square windows,
// with a single steel bay turning towards the tracks. The museum
// entrance faces Steuart. Opening widths and reveals are estimates.
function courtWing(w,m,top){
  const L=w.length,tracks=w.tz>.95,street=w.tx>.95;
  const stone=m.plinth,brick=street?m.clay:m.courtBrick;
  const recess=street ? .145 : .34;
  const bay=(a,b,lo,hi,index)=>{
    const wide=hi-lo>2,mid=(a+b)/2;
    w.box(m.frame,a,b,lo,hi,-recess-.09,-recess-.015);
    const shaded=!street && !tracks && index%5!==0 && index!==6;
    m.room(w,a+.065,b-.065,lo+.07,hi-.07,-recess,shaded && index%2 ? 6 : index,shaded);
    if(wide){
      for(const u of [mid-(b-a)*.24,mid+(b-a)*.24])
        w.panel(m.frame,u-.033,u+.033,lo,hi,.023-recess);
      w.panel(m.frame,a,b,hi-.53,hi-.47,.025-recess);
    }
    w.box(m.sash,a-.04,b+.04,lo-.075,lo,-recess-.06,.045);
  };
  const doors=street?[.125,.375,.625,.875]:tracks?[.824]:[];
  const pier=(a,b)=>{
    const back=street?-.39:-.24;
    w.box(stone,a,b,-.18,1,back,0);
    w.box(brick,a,b,1,4,back,0);
  };
  let last=0;
  for(const t of doors){
    const mid=t*L,half=tracks?1.49:1.37;
    pier(last,mid-half);
    steuartArch(w,m,mid-half,mid+half,street);
    last=mid+half;
  }
  pier(last,L);

  const bays=tracks?[.145,.824]:Array.from({length:5},(_,i)=>(i+.5)/5);
  for(const [row,lo,hi,sill,head] of [[0,4,7.52,4.78,6.39],
    [1,7.52,10.84,7.86,10.29],[2,10.84,top,11.21,13.64]]){
    w.box(brick,0,L,lo,sill,-recess-.07,0);
    w.box(brick,0,L,head,hi,-recess-.07,0);
    w.panel(m.joint,0,L,lo-.024,lo+.024,.012);
    let start=0;
    for(const [i,t] of bays.entries()){
      // The projecting case occupies both upper openings at the corner.
      if(tracks && row && !i)continue;
      const mid=t*L,half=row?1.04:.72;
      w.box(brick,start,mid-half,sill,head,-recess-.07,0);
      bay(mid-half,mid+half,sill,head,i+row);
      start=mid+half;
      if(!tracks && !street && (i===0 || i===2 || i===4)){
        const u=i*L/5+.23;
        w.box(m.frame,u-.16,u+.16,head-.95,head-.55,-.04,.018);
        for(let j=0;j<3;j++)w.panel(m.vent,u-.14,u+.14,head-.89+j*.115,head-.86+j*.115,.032);
      }
    }
    w.box(brick,start,L,sill,head,-recess-.07,0);
  }
  if(tracks){
    // Two stacked glass cases with continuous returns and a recessed waist.
    const a=.58,b=3.46,depth=1.02;
    w.box(m.frame,a,b,7.32,top-.55,0,depth);
    for(const [i,y] of [7.58,10.86].entries()){
      const hi=y+3.02;
      m.room(w,a+.085,b-.085,y,hi,depth+.016,2+i);
      for(const x of [a+.08,b-.08,a+(b-a)*.28,b-(b-a)*.28])
        w.box(m.sash,x-.034,x+.034,y,hi,depth,depth+.078);
      for(const [x,sign] of [[a,-1],[b,1]]){
        const pt=(d,h)=>w.point(x+sign*.016,h,d);
        w.batch.quad(m.lights[1],pt(.075,y),pt(depth-.08,y),pt(depth-.08,hi),pt(.075,hi));
      }
      for(const h of [y+.55,hi-.54])
        w.box(m.frame,a-.043,b+.043,h,h+.062,0,depth+.084);
    }
    for(const y of [7.27,10.66,top-.63])
      w.box(m.frame,a-.06,b+.06,y,y+.115,0,depth+.12);
  }
  w.box(m.cap,0,L,top-.11,top,-.23,.055);
  // Open terrace above the railway frontage, below the taller wing.
  w.panel(m.vent,0,L,top,top+.18,-.19);
  for(const y of [top+.53,top+.94])w.box(m.frame,0,L,y,y+.046,-.21,-.16);
  const n=Math.ceil(L/2.5);
  for(let i=0;i<=n;i++)w.box(m.frame,i*L/n-.025,i*L/n+.025,top,top+.96,-.21,-.16);
}

// The low louvered screen beside the boarding strip follows the
// four-metre service footprint in bayview.json. The stepped return
// is visible behind the shelter. Spacing estimated from the stop view.
function courtScreen(wall,m){
  const face=wall([-292.1,-146.5],[-292.5,-134.3]);
  // The pale cast enclosure and perforated sliding leaves read as
  // one stepped mass from the court. The jambs are deeper than the
  // thin blade edges, which catch the light above each dark recess.
  const L=face.length;
  const panel=m.stone.clone();
  panel.color.set('#c3c1b8');
  panel.emissive.set('#686963');
  const dark=m.frame,trim=m.cap;
  face.box(panel,0,L,-.16,.32,-.32,0);
  face.box(panel,0,L,3.46,4,-.32,0);
  const n=4;
  for(let j=0;j<n;j++){
    const a=j*L/n,b=(j+1)*L/n;
    face.box(panel,a,a+.33,.32,3.46,-.32,0);
    face.box(panel,b-.33,b,.32,3.46,-.32,0);
    face.panel(dark,a+.33,b-.33,.32,3.46,-.22);
    face.box(trim,a+.33,b-.33,.305,.35,-.24,.055);
    face.box(trim,a+.33,b-.33,3.43,3.50,-.24,.055);
    face.box(panel,(a+b)/2-.038,(a+b)/2+.038,.34,3.45,-.21,.018);
    face.panel(trim,a,a+.024,3.46,4,.009);
    for(let k=0;k<21;k++){
      const y=.33+k*.149;
      face.batch.quad(panel,face.point(a+.33,y,-.05),face.point(b-.33,y,-.05),
        face.point(b-.33,y+.108,-.20),face.point(a+.33,y+.108,-.20));
    }
  }
  const ends=[[-292.5,-134.3],[-285.9,-134.1],[-286.2,-125.9],[-277.8,-125.6]];
  for(let i=1;i<ends.length;i++){
    const w=wall(ends[i-1],ends[i]);
    w.box(panel,0,w.length,-.16,4,-.32,0);
  }
  const back=[ends.at(-1),[-279.4,-144.6],[-282.6,-146.4],[-292.1,-146.5]];
  for(let i=1;i<back.length;i++){
    const w=wall(back[i-1],back[i]);
    w.panel(m.plinth,0,w.length,-.16,4);
  }
  face.batch.floor(m.roof,[...ends,...back.slice(1)],4.002);
  const fence=wall(ends[0],[-292.5,-123.6]);
  // Recess the two outer runs and bring the paired gate leaves
  // forward. Filter the fine mesh into the sheet at court distances.
  const mesh=panel.clone();
  mesh.color.set('#afb3ae');
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=64;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#f8f8f6';ctx.fillRect(0,0,64,64);
  ctx.fillStyle='#717477';
  for(let i=0;i<4;i++)for(let j=0;j<4;j++){
    ctx.beginPath();ctx.arc(4+16*i+8*(j%2),8+16*j,4,0,2*Math.PI);ctx.fill();
  }
  const map=new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace;
  map.wrapS=map.wrapT=THREE.RepeatWrapping;
  map.repeat.setScalar(5);
  mesh.map=mesh.emissiveMap=map;
  mesh.userData={wallTiling:true,wallBasis:[fence.tx,fence.tz]};
  const cuts=[0,2.64,5.32,7.98,fence.length];
  const stile=m.cap.clone();
  stile.color.set('#71787a');
  for(let j=1;j<cuts.length;j++){
    const a=cuts[j-1],b=cuts[j],gate=j===2||j===3;
    const d=gate?-.04:-.19,h=gate?3.21:2.92;
    fence.box(dark,a,b,.014,h,d-.14,d-.06);
    fence.panel(mesh,a+.045,b-.045,.095,h-.048,d);
    for(const u of [a+.035,b-.035])fence.box(stile,u-.035,u+.035,.035,h+.09,d-.12,.015);
    for(const y of [.055,h-.045])fence.box(stile,a,b,y,y+.055,d-.1,d+.012);
  }
}

// The stop view shows a deep brick frame above the low courtyard deck.
// Follow its mapped edge between the taller wings. The three openings
// are clear through to the recessed elevation behind the terrace.
function courtLoggia(w,m){
  const L=w.length,top=14.6,brick=m.courtBrick;
  w.box(brick,0,L,base,11.56,-.52,0);
  w.box(brick,0,L,13.52,top,-.52,0);
  for(let i=0;i<=3;i++){
    const x=i*L/3;
    w.box(brick,Math.max(0,x-.51),Math.min(L,x+.51),11.56,13.52,-.52,0);
  }
  w.box(m.cap,0,L,11.49,11.59,-.56,.048);
  w.box(m.cap,0,L,top-.085,top,-.56,.048);
  w.panel(m.joint,0,L,10.82,10.87,.012);
}

// The courtyard rises behind the museum terrace in pale steps. Keep
// the existing floor heights and use the brick header as a shadow line.
function courtReturn(w,m,low,top){
  const l=w.length,count=Math.max(1,Math.round(l/3.45));
  // The lowest step wraps two pale floors around the museum terrace.
  const stoneLine=top<=brickTop+.01 ? top-2*pitch : brickTop;
  if(low<base){
    w.panel(m.courtBrick,0,l,low,base);
    w.box(m.plinth,0,l,low,1,-.04,.05);
  }
  for(let y=base;y<top-.3;y+=pitch){
    const hi=Math.min(top,y+pitch);
    if(hi<=low)continue;
    const sill=Math.max(y+.36,low),head=hi-.53;
    const mat=y>=stoneLine-.01 || low>=14 ? m.stone : m.courtBrick;
    if(sill>=head){
      w.panel(mat,0,l,low,hi);
      continue;
    }
    w.box(mat,0,l,Math.max(y,low),sill,-.23,0);
    w.box(mat,0,l,head,hi,-.23,0);
    w.panel(m.joint,0,l,hi-.055,hi,.013);
    for(let j=0;j<count;j++){
      const bay=l/count,a=j*bay,b=a+bay,left=a+.17*bay,right=b-.17*bay;
      w.box(mat,a,left,sill,head,-.23,0);
      w.box(mat,right,b,sill,head,-.23,0);
      w.panel(m.lights[(j+Math.round(y/pitch))%3],left,right,sill,head,-.19);
      w.panel(m.frame,left,right,head-.52,head-.45,-.14);
      for(const f of [.23,.77]){
        const u=left+(right-left)*f;
        w.panel(m.frame,u-.038,u+.038,sill,head,-.14);
      }
    }
  }
  w.box(m.cap,0,l,top-.055,top+.09,-.19,.08);
  if(top===base && w.tz>.95)courtLoggia(w,m);
}

// Preserve the small running bond at eye level while shading the
// lighter two-storey restaurant wall under the projecting window cases.
// Map the full height once so the falloff does not repeat up the wall.
function terraceFinish(clay){
  const mat=clay.clone(),tile=clay.map.image;
  const surface=document.createElement('canvas');
  surface.width=tile.width;
  surface.height=Math.round(tile.height*base*clay.map.repeat.y);
  const ctx=surface.getContext('2d');
  for(let y=surface.height-tile.height;y>-tile.height;y-=tile.height)
    ctx.drawImage(tile,0,y);
  const shade=ctx.createLinearGradient(0,0,0,surface.height);
  for(const [t,a] of [[0,.76],[.12,.42],[.27,.18],[.56,.03],[.88,.08],[1,.33]])
    shade.addColorStop(t,'rgba(24,24,32,'+a+')');
  ctx.fillStyle=shade;
  ctx.fillRect(0,0,surface.width,surface.height);
  const map=new THREE.CanvasTexture(surface);
  map.colorSpace=THREE.SRGBColorSpace;
  map.wrapS=THREE.RepeatWrapping;
  map.repeat.set(clay.map.repeat.x,1/base);
  map.anisotropy=8;
  mat.map=mat.emissiveMap=map;
  return mat;
}

// The stepped frontage is split across three mapped parts (2 + 1 + 1
// bays). The end stacks have wider brick shoulders. From the oblique
// Mission view the pale penthouse glazing sits back behind the parapet.
function waterfrontWing(w,m,count,top){
  const l=w.length,width=l/count;
  waterfrontBase(w,{...m,brick:m.terraceBrick},count);
  // The light penthouses step back behind the red shoulders. Close
  // the setback at each end and carry the slab out to the original
  // roof perimeter. Depths estimated from the WETA and Mission views.
  const parapet=brickTop-.12,upper=top>brickTop;
  const inset=.42,head=top-.89;
  if(upper){
    w.box(m.cap,0,l,parapet,brickTop,-inset-.29,.16);
    w.box(m.stone,0,l,head,top,-inset-.38,0);
    w.box(m.frame,0,l,head-.08,head,-inset,.025);
    for(const a of [0,l-.18])
      w.box(m.stone,a,a+.18,brickTop,head,-inset,0);
  }
  const shoulder=(a,b)=>{
    w.box(m.brick,a,b,base,parapet,-.3,.13);
    for(let y=base;y<parapet;y+=pitch)
      w.panel(m.joint,a,b,y,y+.065,.14);
    if(!upper){
      w.box(m.cap,a,b,parapet,brickTop,-.31,.16);
      return;
    }
    w.box(m.stone,a,b,brickTop,head,-inset-.38,-inset);
    const joint=(a+b)/2;
    w.panel(m.cap,joint-.018,joint+.018,brickTop,head,.009-inset);
    for(let y=brickTop+pitch;y<head;y+=pitch)
      w.panel(m.cap,a,b,y-.024,y+.024,.009-inset);
  };
  let prev=0;
  for(let j=0;j<count;j++){
    const mid=width*(j+.5),a=mid-2.78,b=mid+2.78;
    shoulder(prev,a);
    glassBay(w,m,a,b,base,parapet,1.18,j);
    if(upper){
      w.box(m.frame,a,b,brickTop,head,-inset-.31,-inset-.25);
      glassBay(w,m,a,b,brickTop,head-.12,-inset-.14,j+2);
    }
    prev=b;
  }
  shoulder(prev,l);
  terrace(w,m,top);
}

function elevation(w,m,low,top) {
  const l=w.length, brickCap=Math.min(top,brickTop);
  const bayfront=w.tx<-.95 && w.origin[1]<-144;
  const count=Math.max(1,Math.round(l/(bayfront?8.5:4.0)));
  if(bayfront && l>=3.9 && low<.01 && top>=brickTop)
    return waterfrontWing(w,m,count,top);
  if(low<brickCap)w.panel(m.brick,0,l,low,brickCap);
  if(top>brickTop)w.panel(m.stone,0,l,Math.max(low,brickTop),top);
  if(l>=3.9 && top>=brickTop && (bayfront || w.tz>.95)) terrace(w,m,top);
  else w.box(m.cap,0,l,top-.14,top,.002,.09);
  if(l<3.9)return;
  // Continuous recessed-looking header courses across the brick piers.
  for(let y=base;y<=brickCap+.01;y+=pitch){
    if(y>low)w.panel(m.joint,0,l,y-.07,y,.014);
  }
  for(let j=0;j<count;j++){
    const width=l/count, mid=width*(j+.5);
    if(low<.01){
      w.panel(m.glass[0],mid-width*.32,mid+width*.32,.22,2.90,.018);
      w.panel(m.frame,mid-.055,mid+.055,.22,2.9,.061);
      w.panel(m.sash,mid-width*.32,mid+width*.32,2.17,2.28,.062);
      for(const sign of [-1,1]){
        const u=mid+sign*width*.22;
        w.panel(m.frame,u-width*.15,u+width*.15,4.57,6.31,.019);
        w.panel(m.glass[0],u-width*.13,u+width*.13,4.66,6.22,.041);
      }
    }
    const start=Math.max(low,base);
    if(brickCap>start+.4) {
      if(bayfront)glassBay(w,m,mid-2.86,mid+2.86,start,brickCap-.2,1.18,j);
      else for(let y=start;y<brickCap-.6;y+=pitch){
        const left=mid-width*.31,right=mid+width*.31,head=Math.min(brickCap,y+pitch-.30);
        w.panel(m.glass[(j+Math.round(y/pitch))%m.glass.length],left,right,y+.32,head,.028);
        w.panel(m.sash,mid-.04,mid+.04,y+.32,head,.054);
        w.panel(m.sash,left,right,y+.99,y+1.05,.054);
      }
    }
    const upper=Math.max(brickTop,low);
    const half=bayfront ? 2.86 : width*.35;
    if(top>upper+.9)glassBay(w,m,mid-half,mid+half,upper+.05,top-.85,.08,j+2);
  }
}

// The five vertical openings are chords inside the mapped circular wall.
// Join each reveal to the actual arc, including the two-storey metal cap.
function turret(arc,[cx,cz],wall,m,roof){
  // The round room clears the rectangular parapet in the frontal
  // waterfront photo. Keep the raised crown on the existing arc and
  // close the chord at roof level. The rise is a photographic estimate.
  const top=roof+1.32,lintel=top-1.52;
  const chord=wall(arc[0],arc.at(-1));
  chord.panel(m.stone,0,chord.length,roof,top);
  chord.panel(m.frame,0,chord.length,top-.11,top,.02);
  chord.batch.floor(m.roof,arc,top);
  for(let i=0;i<arc.length-1;i++){
    const w=wall(arc[i+1],arc[i]),l=w.length;
    const pier=i%6===0 || i%6===5;
    if(pier){
      w.panel(m.clay,0,l,-.2,base);
      w.panel(m.brick,0,l,base,brickTop);
      w.panel(m.sash,0,l,brickTop,lintel);
    }else{
      for(const [a,b] of [[-.2,.13],[3.15,4.63],[6.28,base+.36],
        [base+2*pitch-.31,base+2*pitch+.31],[brickTop-.43,brickTop]])
        w.panel(a<base?m.clay:m.brick,0,l,a,b);
      // Open steel sunscreens following the curve of the crown.
      const shade=(d,j)=>{
        const [x,z]=arc[j],r=Math.hypot(x-cx,z-cz);
        return [x+d*(x-cx)/r,lintel+d*.24,z+d*(z-cz)/r];
      };
      for(let j=0;j<10;j++){
        const d=.11*j;
        w.batch.quad(m.frame,shade(d,i),shade(d,i+1),shade(d+.055,i+1),shade(d+.055,i));
      }
      const a=shade(1.045,i),b=shade(1.045,i+1);
      w.batch.quad(m.frame,a,b,[b[0],b[1]-.08,b[2]],[a[0],a[1]-.08,a[2]]);
      if(i%6===1 || i%6===4){
        const j=i%6===1?i:i+1,c=shade(0,j),e=shade(1.045,j);
        w.batch.quad(m.frame,c,e,[e[0],e[1]-.08,e[2]],[c[0],c[1]-.08,c[2]]);
      }
    }
    w.panel(m.stone,0,l,lintel,top);
    w.box(m.frame,0,l,top-.11,top,-.045,.075);
    w.panel(m.sash,0,l,lintel,lintel+.08,.02);
    for(const y of [4,base,base+2*pitch,brickTop])w.panel(m.joint,0,l,y-.06,y,.016);
  }
  for(let i=0;i<5;i++){
    const w=wall(arc[6*i+5],arc[6*i+1]),l=w.length;
    function opening(lo,hi,rows,mat){
      const p=(u,y,d)=>w.point(u,y,d);
      for(const u of [0,l])w.batch.quad(mat,p(u,lo,0),p(u,hi,0),p(u,hi,-.2),p(u,lo,-.2));
      for(const y of [lo,hi]){
        const arcPoint=j=>[arc[6*i+5-j][0],y,arc[6*i+5-j][1]];
        for(let j=0;j<4;j++)w.batch.quad(mat,arcPoint(j),arcPoint(j+1),
          p(l*(j+1)/4,y,-.2),p(l*j/4,y,-.2));
      }
      for(let j=0;j<rows;j++){
        const a=lo+(hi-lo)*j/rows,b=lo+(hi-lo)*(j+1)/rows;
        m.room(w,0,l,a,b,-.2,i*3+j+Math.round(lo));
        if(hi>base || lo<1){
          for(const u of [l*.24,l*.76])w.panel(m.frame,u-.032,u+.032,a,b,-.157);
          w.panel(m.frame,0,l,b-.63,b-.55,-.138);
          w.panel(m.sash,0,l,a,a+.14,-.128);
          if(rows===2){
            w.panel(m.frame,0,l,a+.52,a+.59,-.14);
            w.panel(m.vent,l*.76,l,b-.55,b-.07,-.18);
          }
        }
      }
    }
    opening(.13,3.15,1,m.brick);
    opening(4.63,6.28,1,m.brick);
    w.panel(m.frame,l*.5-.04,l*.5+.04,4.63,6.28,-.14);
    opening(base+.36,base+2*pitch-.31,2,m.brick);
    opening(base+2*pitch+.31,brickTop-.43,2,m.brick);
    opening(brickTop,lintel,2,m.sash);
  }
}

// Heller Manus' oblique view from Mission shows three broad arches and
// a vaulted entrance canopy. Keep the opening behind the lot line and
// the canopy clear of the footway. Depths and spring lines are estimated.
function missionFront(w,m,top){
  const l=w.length;
  waterfrontBase(w,m,3,1);
  const entry=l/2;
  const p=(angle,d,r)=>w.point(entry+r*Math.cos(angle),3.83+r*.54*Math.sin(angle),d);
  for(let j=0;j<20;j++){
    const a=j*Math.PI/20,b=(j+1)*Math.PI/20;
    w.batch.quad(m.lights[1],p(a,0,3.32),p(b,0,3.32),p(b,2.84,3.32),p(a,2.84,3.32));
    for(const d of [.08,1.43,2.86])
      w.batch.quad(m.frame,p(a,d,3.08),p(b,d,3.08),p(b,d,3.42),p(a,d,3.42));
    if(j%2===0)w.batch.quad(m.frame,p(a,0,3.24),p(a,2.85,3.24),p(a,2.85,3.4),p(a,0,3.4));
  }
  for(const side of [-1,1]){
    const u=entry+side*3.3;
    w.box(m.frame,u-.18,u+.18,3.71,3.92,0,2.87);
  }
  for(let row=0;row<6;row++){
    const upper=row>=4,mat=upper?m.stone:m.brick;
    const y=base+pitch*row,hi=y+pitch;
    const sill=y+(upper ? .07 : .49),head=hi-(row===5 ? .91 : upper ? .06 : .52);
    w.box(mat,0,l,y,sill,-.27,0);
    w.box(mat,0,l,head,hi,-.27,0);
    const n=upper?6:7;
    const width=l/n;
    for(let j=0;j<n;j++){
      const mid=(j+.5)*width,half=upper ? .92 : 1.14;
      const a=mid-half,b=mid+half;
      w.box(mat,j*width,a,sill,head,-.27,0);
      w.box(mat,b,(j+1)*width,sill,head,-.27,0);
      m.room(w,a,b,sill,head,-.23,j+row*3);
      w.panel(m.frame,a,b,head-.5,head-.43,-.15);
      for(const u of [a+.43,b-.43])w.panel(m.sash,u-.035,u+.035,sill,head,-.18);
    }
    w.panel(m.joint,0,l,y-.06,y,.015);
  }
  terrace(w,m,top);
}

export function buildOneHotel(buildings,project,batch,walls,wall,solid,reflective) {
  const modeled=new Set(), outline=buildings.find(b=>b.n==='1 Hotel San Francisco');
  if(!outline)return modeled;
  const parts=buildings.filter(b=>{
    if(!b.part)return false;
    const ring=b.p.slice(0,-1), centre=ring.reduce(([x,z],[u,v])=>[x+u/ring.length,z+v/ring.length],[0,0]);
    return contains(outline.p,centre);
  });
  const corner=parts.find(b=>b.p.length===19 && b.h===24.8);
  if(!corner || parts.length!==7)return modeled;
  const brick=masonry(solid,['#af776b','#a57064','#a87269','#a96e5f','#b5786f'],
    '#caaca0',.236,.079);
  brick.emissiveIntensity=.5;
  const m={brick,stone:solid('#d7c8a8'),cap:solid('#998d7c'),roof:solid('#827e6e'),
    frame:solid('#343a3d'),sash:solid('#39474e'),vent:solid('#526067'),curtain:solid('#82969d'),
    glass:['#25435c','#3c719d','#5387ae'].map(color=>{
      const mat=reflective.clone();mat.color.set(color);mat.reflectivity=.135;mat.emissive.set(color);mat.emissiveIntensity=.83;
      mat.polygonOffset=true;mat.polygonOffsetFactor=-1;mat.polygonOffsetUnits=-2;return mat;
    })};
  for(const overlay of [m.sash,m.curtain,m.vent]){
    overlay.polygonOffset=true;overlay.polygonOffsetFactor=-2;overlay.polygonOffsetUnits=-4;
  }
  m.stone.emissive.set('#928c81');
  m.plinth=masonry(solid,['#dfd7c6','#ddd2ba','#ded6c3','#d4c8ae'],'#b2a891',.62,.23);
  m.joint=solid('#74564e');
  m.clay=masonry(solid,['#bc9083','#b48b80','#c49a8b','#ad8478','#bf9384'],
    '#d2bcaa',.238,.081);
  m.clay.emissiveIntensity=.61;
  // Cooler, more muted running bond in the shaded courtyard.
  m.courtBrick=m.clay.clone();
  m.courtBrick.color.set('#e1d9e1');
  m.courtBrick.emissiveIntensity=.45;
  m.terraceBrick=terraceFinish(m.clay);
  m.plinth.emissive.set('#837f75');
  m.lights=['#445765','#607f93','#96b1c0'].map(color=>{
    const glass=solid(color,.29);
    glass.emissive.set(color);
    glass.emissiveIntensity=.31;
    return glass;
  });
  // In-game capture looking across Steuart at One Market.
  const street=new RoomReflectionProbe(new URL('./textures/steuart-hotel-reflection.webp',import.meta.url).href,{
    origin:[-255,-104.12],axis:[1,0],capture:[0,2.68,0],min:[-51,0,-3],max:[44,30,26],
  });
  m.shop=street.apply(solid('#1b2a30',.32),{strength:.76,normalWeight:.56,blur:.66});
  m.room=roomLights(batch);
  m.arcade=arcadeGlass(batch);
  courtScreen(wall,m);
  const towers=parts.map(b=>{
    const ring=b.p.slice(0,-1).map(project);
    const shape=b===corner?roundCorner(ring):{points:ring,arc:[]};
    // The lowest brick step already includes all four storeys.
    const museum=b.h===14.6 && ring.some(([x])=>x< -290);
    return {...shape,museum,top:b.h+(b.h>base && !museum?pitch:0)};
  });
  for(const section of towers) {
    const {points,arc,top}=section;
    if(arc.length)turret(arc,section.center,wall,m,top);
    for(const w of walls(points)){
      const arcIndex=arc.findIndex(p=>p===w.origin);
      const end=w.point(w.length,0,0);
      if(arcIndex>=0 && arc.some(([x,z])=>Math.hypot(x-end[0],z-end[2])<.01)){
        continue;
      }
      // Split long party walls wherever an adjoining wing changes height.
      const cuts=[0,w.length];
      for(const other of towers)if(other!==section)for(const [x,z] of other.points){
        const dx=x-w.origin[0],dz=z-w.origin[1],u=dx*w.tx+dz*w.tz;
        if(Math.abs(dx*w.tz-dz*w.tx)<.16 && u>.18 && u<w.length-.18)cuts.push(u);
      }
      cuts.sort((a,b)=>a-b);
      for(let i=1;i<cuts.length;i++){
        const a=cuts[i-1],b=cuts[i];
        if(b-a<.15)continue;
        const [x,,z]=w.point((a+b)/2,0,.24);
        const adjacent=towers.find(t=>t!==section && contains(t.points,[x,z]));
        const bottom=adjacent?.top??-.2;
        if(bottom>=top)continue;
        const [x0,,z0]=w.point(a,0,0), [x1,,z1]=w.point(b,0,0);
        const span=wall([x0,z0],[x1,z1]);
        if(arc.length && span.tz<-.95 && span.length>25 && bottom<0)missionFront(span,m,top);
        else if(section.museum && bottom<0 && span.length>14)courtWing(span,m,top);
        // Follow the three Steuart fronts and the diagonal return up
        // to the narrow blind pier on Mission. Leave the turret alone.
        else if(bottom<0 && z> -110 && span.tx>.4 && span.length>5)steuartWing(span,m,top);
        // Select the three exposed court returns by midpoint and
        // outward normal. Keep the Mission and bay elevations intact.
        else if(span.length>3 && x< -244 && z> -148 &&
          (span.tz>.95 || (span.tx<-.95 && z> -140) || (span.tx>.95 && z< -130))){
          courtReturn(span,m,bottom,top);
        }
        else elevation(span,m,bottom,top);
      }
    }
    // End the main slab at the chord, clear of the higher round room.
    const slab=arc.length ? points.filter(p=>!arc.includes(p) || p===arc[0] || p===arc.at(-1)) : points;
    batch.floor(m.roof,slab,top);
  }
  for(const b of [outline,...parts])modeled.add(b);
  return modeled;
}
