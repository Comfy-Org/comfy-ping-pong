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

function glassBay(w, m, a, b, lo, hi, depth, bay) {
  // Deep box windows on the wharf face, flush rooms on the terraces.
  const mid=(a+b)/2;
  w.box(m.frame,a,b,lo,hi,.006,depth);
  const tones=m.glass;
  let row=0;
  for(let y=lo;y<hi-.4;y+=pitch,row++){
    const top=Math.min(hi,y+pitch);
    for(const [i,left,right] of [[0,a+.10,mid-.21],[1,mid+.21,b-.10]]){
      w.panel(tones[(bay+row*2+i)%tones.length],left,right,y+.14,top-.13,depth+.016);
      const width=right-left;
      if((bay+row*3+i)%4===0) {
        w.panel(m.curtain,left,left+width*.26,y+.22,top-.19,depth+.019);
      }
      w.panel(m.sash,left,right,y+.68,y+.74,depth+.03);
      w.panel(m.sash,left+width*.68,left+width*.68+.047,y+.14,top-.13,depth+.03);
    }
    w.panel(m.vent,mid-.16,mid+.16,y+.19,top-.22,depth+.025);
  }
}

function arch(w,m,a,b) {
  const mid=(a+b)/2, half=(b-a)/2, spring=2.55;
  w.panel(m.glass[0],a,b,.14,spring,.018);
  for(let i=0;i<12;i++){
    const curve=j=>w.point(mid+half*Math.cos(Math.PI*j/12),spring+.68*Math.sin(Math.PI*j/12),.018);
    w.batch.triangle(m.glass[0],w.point(mid,spring,.018),curve(i),curve(i+1));
  }
  for(const u of [a+half*.64,b-half*.64])w.panel(m.sash,u-.045,u+.045,.14,spring+.54,.035);
  w.panel(m.sash,a,b,2.24,2.31,.036);
}

function elevation(w,m,low,top) {
  const l=w.length, brickCap=Math.min(top,brickTop);
  if(low<brickCap)w.panel(m.brick,0,l,low,brickCap);
  if(top>brickTop)w.panel(m.stone,0,l,Math.max(low,brickTop),top);
  w.box(m.cap,0,l,top-.14,top,.002,.09);
  if(l<3.9)return;
  const bayfront=w.tx<-.95 && w.origin[1]<-144;
  const count=Math.max(1,Math.round(l/(bayfront?8.5:4.0)));
  for(let j=0;j<count;j++){
    const width=l/count, mid=width*(j+.5);
    if(low<.01){
      if(bayfront)arch(w,m,mid-width*.32,mid+width*.32);
      else w.panel(m.glass[0],mid-width*.32,mid+width*.32,.22,2.90,.018);
      for(const sign of [-1,1]){
        const u=mid+sign*width*.22;
        w.panel(m.glass[0],u-width*.105,u+width*.105,4.5,6.28,.019);
      }
    }
    const start=Math.max(low,base);
    if(brickCap>start+.4) {
      if(bayfront)glassBay(w,m,mid-width*.34,mid+width*.34,start,brickCap-.2,1.0,j);
      else for(let y=start;y<brickCap-.6;y+=pitch){
        const left=mid-width*.31,right=mid+width*.31,head=Math.min(brickCap,y+pitch-.30);
        w.panel(m.glass[(j+Math.round(y/pitch))%m.glass.length],left,right,y+.32,head,.028);
        w.panel(m.sash,mid-.04,mid+.04,y+.32,head,.054);
        w.panel(m.sash,left,right,y+.99,y+1.05,.054);
      }
    }
    const upper=Math.max(brickTop,low);
    if(top>upper+.9)glassBay(w,m,mid-width*.33,mid+width*.33,upper+.05,top-.56,.08,j+2);
  }
}

function turret(w,m,index,top) {
  const l=w.length,slot=index%6;
  w.panel(m.brick,0,l,-.2,brickTop);
  w.panel(m.stone,0,l,brickTop,top);
  for(let y=base;y<top-.7;y+=pitch){
    const upper=y>=brickTop-.01, row=Math.round((y-base)/pitch);
    if(upper || (slot>=1 && slot<=4)){
      const sill=y+(row%2===0 && !upper ? .22 : 0), head=Math.min(y+pitch-(row%2===1 ? .20 : 0),top-.9);
      w.panel(m.glass[(Math.floor(index/6)+row)%3],0,l,sill,head,.045);
      w.panel(m.sash,0,l,y+.71,y+.79,.08);
      if(slot===2 || (upper && slot===0))w.panel(m.sash,0,.065,sill,head,.08);
    }
  }
  if(slot>=1 && slot<=4) {
    w.panel(m.glass[0],0,l,.32,2.9,.03);
    w.panel(m.glass[1],0,l,4.55,6.16,.03);
  }
  if(slot!==5)w.box(m.frame,0,l,top-1.11,top-.99,-.02,.65);
}

export function buildOneHotel(buildings,project,batch,walls,wall,solid,reflective,brickMap) {
  const modeled=new Set(), outline=buildings.find(b=>b.n==='1 Hotel San Francisco');
  if(!outline)return modeled;
  const parts=buildings.filter(b=>{
    if(!b.part)return false;
    const ring=b.p.slice(0,-1), centre=ring.reduce(([x,z],[u,v])=>[x+u/ring.length,z+v/ring.length],[0,0]);
    return contains(outline.p,centre);
  });
  const corner=parts.find(b=>b.p.length===19 && b.h===24.8);
  if(!corner || parts.length!==7)return modeled;
  const brick=solid('#fae0de');
  brick.map=brickMap.clone();
  brick.map.repeat.set(.48,.48);
  brick.userData.wallTiling=true;
  brick.userData.wallBasis=[1,1];
  brick.emissiveMap=brick.map;
  brick.emissive.set('#b1a5a3');
  const m={brick,stone:solid('#d7c8a8'),cap:solid('#998d7c'),roof:solid('#827e6e'),
    frame:solid('#343a3d'),sash:solid('#39474e'),vent:solid('#526067'),curtain:solid('#82969d'),
    glass:['#344c5c','#435f71','#536d79'].map(color=>{
      const mat=reflective.clone();mat.color.set(color);mat.reflectivity=.085;mat.emissive.set(color);mat.emissiveIntensity=.7;
      mat.polygonOffset=true;mat.polygonOffsetFactor=-1;mat.polygonOffsetUnits=-2;return mat;
    })};
  for(const overlay of [m.sash,m.curtain,m.vent]){
    overlay.polygonOffset=true;overlay.polygonOffsetFactor=-2;overlay.polygonOffsetUnits=-4;
  }
  m.stone.emissive.set('#827969');
  const towers=parts.map(b=>{
    const ring=b.p.slice(0,-1).map(project);
    const shape=b===corner?roundCorner(ring):{points:ring,arc:[]};
    return {...shape,top:b.h+(b.h>base?pitch:0)};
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
        elevation(wall([x0,z0],[x1,z1]),m,bottom,top);
      }
    }
    batch.floor(m.roof,points,top);
  }
  for(const b of [outline,...parts])modeled.add(b);
  return modeled;
}
