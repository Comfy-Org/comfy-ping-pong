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
  return {points:[...points.slice(0,arcStart),...arc,...points.slice(arcEnd+1)],arc};
}

// The WETA Plaza view and the 2024 Embarcadero elevation show paired
// steel cases with glazed returns, a heavy sill and a narrow dark vent.
function glassBay(w,m,a,b,lo,hi,depth,bay){
  const mid=(a+b)/2;
  w.box(m.frame,a,b,lo,hi,.006,depth);
  const reveal=depth>.4;
  const glass=depth+.018;
  for(let y=lo,row=0;y<hi-.4;y+=pitch,row++){
    const top=Math.min(hi,y+pitch);
    for(const [i,left,right] of [[0,a+.12,mid-.23],[1,mid+.23,b-.12]]){
      const width=right-left;
      const pane=m.glass[(bay+row+i)%3];
      w.panel(pane,left,right,y+.16,top-.14,glass);
      const split=i?left+width*.27:right-width*.27;
      if((bay+row*3+i)%4===0){
        w.panel(m.curtain,i?left:split,i?split:right,y+.2,top-.21,glass+.014);
      }
      w.panel(m.sash,left,right,y+.64,y+.72,glass+.028);
      w.panel(m.sash,left,right,top-.76,top-.69,glass+.028);
      w.panel(m.frame,split-.036,split+.036,y+.16,top-.14,glass+.032);
      if(reveal){
        const at=(z,h)=>w.point(i?b+.012:a-.012,h,z);
        w.batch.quad(pane,at(.09,y+.18),at(depth-.08,y+.18),
          at(depth-.08,top-.16),at(.09,top-.16));
      }
    }
    w.panel(m.vent,mid-.13,mid+.13,y+.17,top-.19,glass);
    w.box(m.sash,a,b,y,y+.11,depth,depth+.09);
    if(reveal && !row)w.box(m.frame,a,b,y-.28,y,0,depth+.08);
  }
  w.box(m.frame,a-.09,b+.09,hi,hi+.12,0,depth+.16);
}

// Actual openings in the two-storey plinth. The shallow arch is backed
// by recessed transom glass, with two square lights in the floor above.
function waterfrontBase(w,m,count){
  const width=w.length/count;
  const pier=(a,b,lo,hi)=>w.box(m.brick,a,b,lo,hi,-.26,0);
  for(let j=0;j<count;j++){
    const start=j*width, end=start+width, mid=start+width/2;
    const half=.34*width,a=mid-half,b=mid+half;
    const spring=2.91, crown=u=>spring+.51*(1-((u-mid)/half)**2);
    pier(start,a,-.2,4);
    pier(b,end,-.2,4);
    w.panel(m.glass[0],a,b,-.2,spring,-.22);
    for(let k=0;k<12;k++){
      const l=a+(b-a)*k/12,r=a+(b-a)*(k+1)/12;
      const edge=(x,d)=>w.point(x,crown(x),d);
      w.batch.quad(m.brick,edge(l,0),edge(r,0),w.point(r,4,0),w.point(l,4,0));
      w.batch.quad(m.frame,edge(l,0),edge(r,0),edge(r,-.22),edge(l,-.22));
      w.batch.triangle(m.glass[1],w.point(mid,spring,-.22),edge(l,-.22),edge(r,-.22));
    }
    w.box(m.frame,a,b,2.28,2.4,-.22,-.09);
    for(let k=1;k<5;k++){
      const x=a+(b-a)*k/5;
      w.box(m.sash,x-.043,x+.043,.01,crown(x),-.22,-.12);
    }
    pier(start,end,4,4.77);
    pier(start,end,6.31,base);
    for(const side of [-1,1]){
      const x=mid+side*width*.205;
      const l=side<0?start:mid,r=side<0?mid:end;
      pier(l,x-.77,4.77,6.31);
      pier(x+.77,r,4.77,6.31);
      w.panel(m.frame,x-.77,x+.77,4.77,6.31,-.19);
      w.panel(m.glass[(j+side+1)%3],x-.68,x+.68,4.86,6.22,-.17);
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

// Don Chee Way, seen from the court steps. The 2017 and 2019 stop
// photos show two floors of rooms above the small square windows,
// with a single steel bay turning towards the tracks. The museum
// entrance faces Steuart. Opening widths and reveals are estimates.
function courtWing(w,m,top){
  const L=w.length,tracks=w.tz>.95,street=w.tx>.95;
  const stone=m.plinth,brick=m.clay;
  const bay=(a,b,lo,hi,index)=>{
    const wide=hi-lo>2;
    const mid=(a+b)/2;
    w.box(m.frame,a,b,lo,hi,-.23,-.16);
    w.panel(m.lights[index%3],a+.065,b-.065,lo+.07,hi-.07,-.145);
    if(wide){
      for(const u of [mid-(b-a)*.24,mid+(b-a)*.24])
        w.panel(m.frame,u-.033,u+.033,lo,hi,-.122);
      w.panel(m.frame,a,b,hi-.53,hi-.47,-.12);
      if(index%3!==1)w.panel(m.curtain,a+.08,a+.43,lo+.08,hi-.54,-.134);
    }
    w.box(m.sash,a-.04,b+.04,lo-.075,lo,-.21,.045);
  };
  // A shallow segmental arch cut through the wall above each transom.
  function shop(a,b){
    const mid=(a+b)/2,half=(b-a)/2,spring=3.03;
    const crown=x=>spring+.47*(1-((x-mid)/half)**2);
    const at=(u,y,d)=>w.point(u,y,d);
    w.panel(m.lights[0],a,b,0,spring,-.22);
    for(let i=0;i<12;i++){
      const u=a+(b-a)*i/12,v=a+(b-a)*(i+1)/12;
      const y=crown(u),h=crown(v);
      w.batch.quad(brick,at(u,y,0),at(v,h,0),at(v,4,0),at(u,4,0));
      w.batch.quad(m.frame,at(u,y,0),at(v,h,0),at(v,h,-.22),at(u,y,-.22));
      w.batch.triangle(m.lights[1],at(mid,spring,-.22),at(u,y,-.22),at(v,h,-.22));
    }
    w.box(m.frame,a,b,2.33,2.44,-.22,-.09);
    for(const u of [a+.055,mid-half*.48,mid+half*.48,b-.055])
      w.box(m.frame,u-.05,u+.05,.01,crown(u),-.22,-.11);
    w.box(m.frame,mid-.035,mid+.035,.01,2.34,-.22,-.11);
  }
  const doors=street?[.125,.375,.625,.875]:tracks?[.824]:[];
  const pier=(a,b)=>{
    w.box(stone,a,b,-.18,1,-.24,0);
    w.box(brick,a,b,1,4,-.24,0);
  };
  let last=0;
  for(const t of doors){
    const mid=t*L,half=tracks?1.49:1.37;
    pier(last,mid-half);
    shop(mid-half,mid+half);
    last=mid+half;
  }
  pier(last,L);

  const bays=tracks?[.145,.824]:Array.from({length:5},(_,i)=>(i+.5)/5);
  for(const [row,lo,hi,sill,head] of [[0,4,7.52,4.78,6.39],
    [1,7.52,10.84,7.86,10.29],[2,10.84,top,11.21,13.64]]){
    w.box(brick,0,L,lo,sill,-.23,0);
    w.box(brick,0,L,head,hi,-.23,0);
    w.panel(m.joint,0,L,lo-.024,lo+.024,.012);
    let start=0;
    for(const [i,t] of bays.entries()){
      const mid=t*L,half=row?1.04:.72;
      w.box(brick,start,mid-half,sill,head,-.23,0);
      bay(mid-half,mid+half,sill,head,i+row);
      start=mid+half;
    }
    w.box(brick,start,L,sill,head,-.23,0);
  }
  if(tracks){
    // The two-storey oriel shades the square opening below it.
    const a=.48,b=3.90;
    w.box(m.frame,a,b,7.27,top-.63,.015,.87);
    for(const y of [7.52,10.78]){
      for(let j=0;j<4;j++){
        const x=a+.09+j*(b-a-.18)/4;
        w.panel(m.lights[(j+1)%3],x,x+(b-a-.18)/4-.064,y+.08,y+2.99,.89);
      }
      for(const x of [a-.014,b+.014]){
        const side=(z,h)=>w.point(x,h,z);
        w.batch.quad(m.lights[1],side(.07,y+.08),side(.79,y+.08),
          side(.79,y+2.99),side(.07,y+2.99));
      }
      w.box(m.frame,a,b,y+.58,y+.67,.89,.94);
    }
    w.box(m.frame,a-.06,b+.06,top-.64,top-.54,0,1.03);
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
  const L=face.length;
  face.box(m.plinth,0,L,-.16,.32,-.32,0);
  face.box(m.plinth,0,L,3.46,4,-.32,0);
  const n=4;
  for(let j=0;j<n;j++){
    const a=j*L/n,b=(j+1)*L/n;
    face.box(m.plinth,a,a+.33,.32,3.46,-.32,0);
    face.box(m.plinth,b-.33,b,.32,3.46,-.32,0);
    face.panel(m.joint,a+.33,b-.33,.32,3.46,-.22);
    for(let k=0;k<21;k++){
      const y=.33+k*.149;
      face.batch.quad(m.cap,face.point(a+.33,y,-.05),face.point(b-.33,y,-.05),
        face.point(b-.33,y+.108,-.20),face.point(a+.33,y+.108,-.20));
    }
  }
  const ends=[[-292.5,-134.3],[-285.9,-134.1],[-286.2,-125.9],[-277.8,-125.6]];
  for(let i=1;i<ends.length;i++){
    const w=wall(ends[i-1],ends[i]);
    w.box(m.plinth,0,w.length,-.16,4,-.32,0);
  }
  const back=[ends.at(-1),[-279.4,-144.6],[-282.6,-146.4],[-292.1,-146.5]];
  for(let i=1;i<back.length;i++){
    const w=wall(back[i-1],back[i]);
    w.panel(m.plinth,0,w.length,-.16,4);
  }
  face.batch.floor(m.roof,[...ends,...back.slice(1)],4.002);
  const fence=wall(ends[0],[-292.5,-123.6]);
  fence.box(m.sash,0,fence.length,.012,2.8,-.18,-.04);
  for(let j=0;j<=6;j++){
    const x=j*fence.length/6;
    fence.box(m.vent,x-.043,x+.043,.012,2.89,-.21,.014);
  }
}

// The courtyard rises behind the museum terrace in pale steps. Keep
// the existing floor heights and use the brick header as a shadow line.
function courtReturn(w,m,low,top){
  const l=w.length,count=Math.max(1,Math.round(l/3.45));
  if(low<base){
    w.panel(m.clay,0,l,low,base);
    w.box(m.plinth,0,l,low,1,-.04,.05);
  }
  for(let y=base;y<top-.3;y+=pitch){
    const hi=Math.min(top,y+pitch);
    if(hi<=low)continue;
    const sill=Math.max(y+.36,low),head=hi-.53;
    const mat=y>=brickTop-.01 || low>=14 ? m.stone : m.clay;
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
}

function elevation(w,m,low,top) {
  const l=w.length, brickCap=Math.min(top,brickTop);
  const bayfront=w.tx<-.95 && w.origin[1]<-144;
  const count=Math.max(1,Math.round(l/(bayfront?8.5:4.0)));
  const shops=bayfront && l>=3.9 && low<.01;
  if(shops) waterfrontBase(w,m,count);
  if(low<brickCap)w.panel(m.brick,0,l,shops?base:low,brickCap);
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
    if(low<.01 && !shops){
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
      if(bayfront)glassBay(w,m,mid-width*.35,mid+width*.35,start,brickCap-.2,1.05,j);
      else for(let y=start;y<brickCap-.6;y+=pitch){
        const left=mid-width*.31,right=mid+width*.31,head=Math.min(brickCap,y+pitch-.30);
        w.panel(m.glass[(j+Math.round(y/pitch))%m.glass.length],left,right,y+.32,head,.028);
        w.panel(m.sash,mid-.04,mid+.04,y+.32,head,.054);
        w.panel(m.sash,left,right,y+.99,y+1.05,.054);
      }
    }
    const upper=Math.max(brickTop,low);
    if(top>upper+.9)glassBay(w,m,mid-width*.35,mid+width*.35,upper+.05,top-.56,.08,j+2);
  }
}

function turret(w,m,index,top) {
  const l=w.length,slot=index%6;
  const open=slot>=1 && slot<=4;
  const pane=m.glass[Math.floor(index/6)%3];
  // Paired floors between continuous brick bands. Set the upper two
  // levels into a dark drum below the pale cylindrical roof fascia.
  w.panel(m.brick,0,l,-.2,brickTop);
  w.panel(m.frame,0,l,brickTop,top-1.08);
  for(const y of [4,base,base+2*pitch,brickTop]) w.panel(m.joint,0,l,y-.065,y,.016);
  w.panel(m.stone,0,l,top-1.08,top);
  for(let y=base;y<top-.7;y+=pitch){
    const upper=y>=brickTop-.01, row=Math.round((y-base)/pitch);
    if(open){
      const sill=y+(row%2===0 && !upper ? .29 : .04);
      const head=Math.min(y+pitch-(row%2===1 ? .29 : .05),top-1.08);
      w.panel(pane,0,l,sill,head,.045);
      w.panel(m.sash,0,l,y+.71,y+.79,.085);
      if(slot===2)w.panel(m.frame,0,.07,sill,head,.095);
    }
  }
  if(open){
    for(const [lo,hi] of [[.14,3.04],[4.68,6.21]]){
      w.panel(m.frame,0,l,lo,hi,.026);
      w.panel(pane,slot===1?.08:0,slot===4?l-.08:l,lo+.08,hi-.08,.048);
    }
    if(slot===2)w.panel(m.frame,0,.07,.14,3.04,.08);
    w.panel(m.sash,0,l,2.32,2.41,.083);
  }
  if(slot===0)w.box(m.frame,0,.14,brickTop,top-1.04,0,.21);
  if(open){
    const h=top-1.04;
    w.batch.quad(m.vent,w.point(0,h,0),w.point(l,h,0),w.point(l,h+.19,1.07),w.point(0,h+.19,1.07));
    w.panel(m.frame,0,l,h+.1,h+.21,1.07);
  }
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
  m.stone.emissive.set('#827969');
  m.plinth=masonry(solid,['#dfd7c6','#ddd2ba','#ded6c3','#d4c8ae'],'#b2a891',.62,.23);
  m.joint=solid('#74564e');
  m.clay=masonry(solid,['#bc9083','#b48b80','#c49a8b','#ad8478','#bf9384'],
    '#d2bcaa',.238,.081);
  m.clay.emissiveIntensity=.61;
  m.plinth.emissive.set('#837f75');
  m.lights=['#445765','#607f93','#96b1c0'].map(color=>{
    const glass=solid(color,.29);
    glass.emissive.set(color);
    glass.emissiveIntensity=.31;
    return glass;
  });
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
    for(const w of walls(points)){
      const arcIndex=arc.findIndex(p=>p===w.origin);
      const end=w.point(w.length,0,0);
      if(arcIndex>=0 && arc.some(([x,z])=>Math.hypot(x-end[0],z-end[2])<.01)){
        turret(w,m,arcIndex,top);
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
        if(section.museum && bottom<0 && span.length>14)courtWing(span,m,top);
        // Select the three exposed court returns by midpoint and
        // outward normal. Keep the Mission and bay elevations intact.
        else if(span.length>3 && x< -244 && z> -148 &&
          (span.tz>.95 || (span.tx<-.95 && z> -140) || (span.tx>.95 && z< -130))){
          courtReturn(span,m,bottom,top);
        }
        else elevation(span,m,bottom,top);
      }
    }
    batch.floor(m.roof,points,top);
  }
  for(const b of [outline,...parts])modeled.add(b);
  return modeled;
}
