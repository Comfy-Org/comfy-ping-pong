import * as THREE from 'three';

// OSM 32862485 supplies the building outline and 36 m height. Bay centres and
// floor divisions follow Dale Cruse's elevation (Flickr 52842250632). Roof depths
// and relief are estimated from McGinnis Chen's Embarcadero YMCA restoration views.
export function masonry(solid, colors, mortar, unit, course) {
  const canvas=document.createElement('canvas');
  canvas.width=512; canvas.height=256;
  const ctx=canvas.getContext('2d'), cols=8, rows=12;
  const width=canvas.width/cols, height=canvas.height/rows;
  ctx.fillStyle=mortar; ctx.fillRect(0,0,canvas.width,canvas.height);
  for(let r=0;r<rows;r++)for(let c=-1;c<cols;c++){
    const col=(c+cols)%cols;
    const tone=(r*31+col*17+col*r*13)%colors.length;
    ctx.fillStyle=colors[tone];
    ctx.fillRect((c+.5*(r%2))*width+.6,r*height+.7,width-1.2,height-1.4);
  }
  const map=new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace;
  map.wrapS=map.wrapT=THREE.RepeatWrapping;
  map.repeat.set(1/(cols*unit),1/(rows*course));map.anisotropy=8;
  const mat=solid('#ffffff');
  mat.map=mat.emissiveMap=map;mat.emissive.set('#a3978f');
  mat.userData={wallTiling:true,wallBasis:[1,1]};
  return mat;
}

// Barrel tiles run down each pitch, with a dark joint under the lap.
function tileRoof(solid) {
  const c=document.createElement('canvas');c.width=c.height=128;
  const ctx=c.getContext('2d');
  for(let x=0;x<128;x++){
    const light=Math.sin(2*Math.PI*(x%32)/32)*14;
    for(let j=0;j<4;j++){
      const shade=light+(j%2)*4;
      ctx.fillStyle='rgb('+[137,101,86].map(v=>Math.round(v+shade)).join(',')+')';
      ctx.fillRect(x,j*32,1,32);
    }
  }
  ctx.fillStyle='rgba(49,36,32,.50)';
  for(let j=0;j<4;j++)ctx.fillRect(0,j*32,128,2);
  const map=new THREE.CanvasTexture(c);map.colorSpace=THREE.SRGBColorSpace;
  map.wrapS=map.wrapT=THREE.RepeatWrapping;map.repeat.set(1/.85,1/1.2);map.anisotropy=8;
  const mat=solid('#ffffff');mat.map=mat.emissiveMap=map;mat.emissive.set('#887d75');
  mat.userData.groundTiling=true;
  return mat;
}

// A ring is also used for the rounded window heads and glazed medallions.
// Radii run independently so the transoms can follow a shallow arch.
function curve(w,mat,x,y,rx,ry,innerX,innerY,depth,full=false) {
  const count=full?24:16, sweep=full?Math.PI*2:Math.PI;
  const point=(i,a,b)=>w.point(x+a*Math.cos(i*sweep/count),y+b*Math.sin(i*sweep/count),depth);
  for(let i=0;i<count;i++){
    if(innerX===0)w.batch.triangle(mat,w.point(x,y,depth),point(i,rx,ry),point(i+1,rx,ry));
    else w.batch.quad(mat,point(i,rx,ry),point(i+1,rx,ry),point(i+1,innerX,innerY),point(i,innerX,innerY));
  }
}

function windowBay(w,m,x,y,width,height,tone=0,d=0) {
  const a=x-width/2,b=x+width/2,head=y+height;
  w.box(m.reveal,a-.055,b+.055,y-.055,head+.055,d,d+.045);
  w.panel(m.glass[tone%m.glass.length],a+.055,b-.055,y+.06,head-.06,d+.07);
  if(tone%5===1 || tone%5===3)
    w.panel(m.blind,a+.06,b-.06,head-height*(tone%5===1 ? .39 : .64),head-.07,d+.09);
  w.panel(m.sash,a+.04,b-.04,y+height*.52,y+height*.52+.055,d+.12);
  w.box(m.sill,a-.10,b+.10,y-.10,y-.015,d,d+.14);
}

function crest(w,m,x,y,r,d,tone) {
  curve(w,m.gold,x,y,r,r,0,0,d,true);
  curve(w,m.tile[tone%m.tile.length],x,y,r*.78,r*.78,0,0,d+.016,true);
  // Four lobes are legible in silhouette at promenade distance.
  for(let j=0;j<4;j++){
    const a=j*Math.PI/2;
    curve(w,m.gold,x+r*.38*Math.cos(a),y+r*.38*Math.sin(a),r*.16,r*.16,0,0,d+.027,true);
  }
}

function entrance(w,m,x,half,spring) {
  const a=x-half,b=x+half,back=-.91;
  w.box(m.stone,a-.16,a,.04,spring,back,.16);
  w.box(m.stone,b,b+.16,.04,spring,back,.16);
  w.box(m.reveal,a,b,spring-.18,spring,back,.14);
  w.panel(m.reveal,a,b,.05,spring,back);
  for(const sign of [-1,1]){
    const mid=x+sign*.46;
    w.box(m.gold,mid-.45,mid+.45,.48,3.33,back,back+.05);
    w.panel(m.glass[0],mid-.39,mid+.39,.54,3.26,back+.07);
    w.panel(m.gold,mid-.39,mid+.39,1.25,1.29,back+.085);
  }
  for(let step=0;step<3;step++)
    w.box(m.sill,a,b,.01,.14+step*.14,back,-step*.24);
}

function groundFloor(w,m,axes) {
  const mid=axes[4], half=1.24;
  w.panel(m.ashlar,0,mid-half,-.17,9.52);
  w.panel(m.ashlar,mid+half,w.length,-.17,9.52);
  w.panel(m.ashlar,mid-half,mid+half,4.2,9.52);
  w.box(m.stone,0,mid-half,.14,.34,0,.12);
  w.box(m.stone,mid+half,w.length,.14,.34,0,.12);
  w.box(m.stone,0,w.length,9.40,9.63,0,.20);
  axes.forEach((x,i)=>{
    const central=i>=3 && i<=5, door=i===4;
    const width=door?2.48:1.92, half=width/2;
    const sill=door ? .04 : 1.30, spring=4.20;
    if(door)entrance(w,m,x,half,spring);
    else {
      w.box(m.stone,x-half-.18,x+half+.18,sill-.15,spring+.16,0,.13);
      w.panel(m.reveal,x-half,x+half,sill,spring,.16);
      w.panel(m.glass[0],x-half+.085,x+half-.085,sill+.10,spring-.085,.19);
      w.panel(m.reveal,x-.04,x+.04,sill+.08,spring-.08,.215);
      w.panel(m.reveal,x-half,x+half,spring-.72,spring-.63,.215);
    }
    if(central){
      curve(w,m.stone,x,spring,half+.19,half+.19,0,0,.15);
      curve(w,m.tile[i%3],x,spring,half-.04,half-.04,0,0,.17);
      crest(w,m,x,spring+.36,.30,.20,i);
    }else w.box(m.stone,x-half-.24,x+half+.24,spring+.08,spring+.21,0,.22);
    if(!central)for(const sign of [-1,1]){
      const u=x+sign*.29;
      w.panel(m.glass[1],u-.21,u+.21,6.73,7.75,.075);
      curve(w,m.glass[1],u,7.75,.21,.24,0,0,.075);
      curve(w,m.stone,u,7.75,.30,.34,.21,.24,.095);
      w.panel(m.sash,u-.018,u+.018,6.74,7.85,.10);
    }
  });
  // A shallow arcade on projecting corbels crowns the three entrance bays.
  const canopyHalf=6.07;
  w.box(m.stone,mid-canopyHalf,mid+canopyHalf,8.75,9.45,0,.51);
  for(let j=0;j<11;j++){
    const x=mid+(j-5)*1.00;
    curve(w,m.reveal,x,7.87,.47,.52,0,0,.11);
    w.panel(m.tile[j%3],x-.32,x+.32,7.39,7.92,.12);
    curve(w,m.stone,x,7.87,.54,.63,.43,.51,.47);
    w.box(m.gold,x-.56,x-.39,7.32,8.75,.01,.48);
  }
  w.box(m.gold,mid-canopyHalf-.12,mid+canopyHalf+.12,9.41,9.56,-.03,.58);
}

function balcony(w,m,x,width,open) {
  const a=x-width/2,b=x+width/2;
  w.box(m.stone,a-.10,b+.10,23.65,23.91,-.03,.83);
  const count=open?Math.round(width/.34):4;
  for(let i=0;i<count;i++){
    const u=a+(i+.5)*width/count;
    if(open){
      w.box(m.stone,u-.055,u+.055,23.91,24.38,.60,.71);
      w.box(m.sill,u-.084,u+.084,24.04,24.22,.59,.73);
    } else w.box(m.stone,u-.13,u+.13,23.21,23.65,.02,.58);
  }
  if(!open){
    w.box(m.stone,a,b,23.91,24.39,.49,.72);
    crest(w,m,x,24.15,.21,.74,1);
  }
  w.box(m.stone,a-.08,b+.08,24.38,24.51,.50,.84);
}

function upperWindows(w,m,x,i) {
  const central=i>=3 && i<=5, half=central?1.18:.47, spring=central?27.32:26.02;
  const positions=central?[x]:[x-.59,x+.59];
  for(const u of positions){
    windowBay(w,m,u,24.52,2*half,spring-24.52,i+1,.09);
    curve(w,m.glass[(i+1)%3],u,spring,half,half,0,0,.18);
    curve(w,m.gold,u,spring,half+.14,half+.14,half,half,.22);
    curve(w,m.stone,u,spring,half+.37,half+.37,half+.14,half+.14,.20);
    w.panel(m.sash,u-.04,u+.04,24.52,spring+half-.05,.23);
    w.panel(m.sash,u-half,u+half,spring-.05,spring+.03,.23);
    if(central){
      w.panel(m.sill,u-half,u+half,25.64,25.82,.26);
      for(const scale of [-.68,-.34,.34,.68])
        w.panel(m.sash,u+scale*half-.023,u+scale*half+.023,25.82,spring-.06,.26);
      for(const sign of [-1,1]){
        const jamb=u+sign*(half+.13);
        w.box(m.gold,jamb-.10,jamb+.10,24.51,spring,.07,.26);
        w.box(m.stone,jamb-.16,jamb+.16,spring-.14,spring+.05,.06,.33);
      }
      for(const angle of [Math.PI/4,3*Math.PI/4]){
        const ex=u+half*Math.cos(angle),ey=spring+half*Math.sin(angle);
        w.batch.quad(m.sash,w.point(u-.026,spring,.27),w.point(u+.026,spring,.27),
          w.point(ex+.022,ey,.27),w.point(ex-.022,ey,.27));
      }
    }
  }
  if(!central)curve(w,m.stone,x,26.18,1.36,1.30,1.02,.88,.19);
}

function wingRoof(w,m,a,b,depth,eave,rise) {
  const hip=Math.min(depth*.44,(b-a)*.23);
  const p=(u,h,d)=>w.point(u,h,d), back=-depth;
  const left=p(a+hip,eave+rise,back/2), right=p(b-hip,eave+rise,back/2);
  w.batch.quad(m.roof,p(a,eave,.18),p(b,eave,.18),right,left);
  w.batch.quad(m.roof,p(b,eave,back),p(a,eave,back),left,right);
  w.batch.triangle(m.roof,p(a,eave,back),p(a,eave,.18),left);
  w.batch.triangle(m.roof,p(b,eave,.18),p(b,eave,back),right);
  w.box(m.eave,a-.14,b+.14,eave-.20,eave,back,.23);
}

function upperFacade(w,m,axes,height) {
  const mid=axes[4],wingTop=29.05;
  w.panel(m.brick,0,w.length,9.62,wingTop);
  w.box(m.sill,0,w.length,23.45,23.69,0,.22);
  axes.forEach((x,i)=>{
    for(let row=0;row<5;row++){
      const y=9.83+row*2.93;
      for(const sign of [-1,1])windowBay(w,m,x+sign*.59,y,.89,1.54,i*7+row+(sign+1)/2);
    }
    upperWindows(w,m,x,i);
  });
  for(const i of [2,6]){
    const x=axes[i], half=2.95;
    w.box(m.brick,x-half,x+half,27.7,30.17,-1.6,.08);
    // Twin low gables flank the taller central loggia.
    for(const sign of [-1,1]){
      const edge=x+sign*half;
      const corner=w.point(edge,30.17,.11), peak=w.point(x,31.12,.11);
      w.batch.triangle(m.brick,corner,peak,w.point(x,30.17,.11));
      w.batch.quad(m.stone,corner,peak,w.point(x,31.29,.14),w.point(edge,30.34,.14));
      w.batch.quad(m.roof,w.point(edge,30.34,.14),w.point(x,31.29,.14),
        w.point(x,31.29,-1.6),w.point(edge,30.34,-1.6));
    }
    for(let j=-4;j<=4;j++){
      const u=x+j*.59, y=30.02-.70*Math.abs(j/4);
      curve(w,m.stone,u,y,.34,.44,0,0,.105);
      curve(w,m.tile[(j+4)%3],u,y,.16,.25,0,0,.125);
    }
    crest(w,m,x,28.66,.48,.13,2);
    balcony(w,m,x,2.55,false);
  }
  balcony(w,m,mid,10.0,true);
  for(const [a,b] of [[0,axes[2]-2.90],[axes[6]+2.90,w.length]]){
    wingRoof(w,m,a,b,5.65,wingTop+.02,2.48);
    for(let u=a+.42;u<b-.2;u+=.66){
      curve(w,m.stone,u,28.28,.30,.40,0,0,.10);
      curve(w,m.tile[Math.floor(u*3)%3],u,28.28,.16,.25,0,0,.12);
    }
  }
  // The ResortPass Harbor Court photograph across the water shows a
  // pyramidal roof, with eaves wider than the nine-light loggia. Estimate
  // the rise from the 42 m frontage. The mapped 36 m falls within the hip.
  const a=mid-6.55,b=mid+6.55,back=-11.8,face=-.27,eave=height-1.18;
  w.box(m.brick,a,b,wingTop-.02,eave,back,face);
  const spacing=1.15;
  for(let j=-4;j<=4;j++){
    const u=mid+j*spacing;
    windowBay(w,m,u,31.24,.81,1.59,Math.abs(j),face+.015);
    curve(w,m.glass[1],u,32.83,.405,.44,0,0,face+.11);
    curve(w,m.gold,u,32.83,.525,.56,.405,.44,face+.14);
    w.panel(m.sash,u-.025,u+.025,31.26,33.25,face+.15);
  }
  w.box(m.stone,mid-5.18,mid+5.18,31.04,31.19,face,face+.24);
  for(let u=a+.14;u<b-.12;u+=.45)
    w.box(m.eave,u-.08,u+.08,eave-.37,eave-.12,face,face+.34);
  w.box(m.reveal,a-.39,b+.39,eave-.38,eave-.17,back-.31,.23);
  w.box(m.eave,a-.66,b+.66,eave-.17,eave,back-.6,.52);
  const apexDepth=-4.68, apex=w.point(mid,eave+3.94,apexDepth);
  const tip=w.point(mid,apex[1]+.11,apexDepth);
  const corners=[[a-.66,.52],[b+.66,.52],[b+.66,back-.6],[a-.66,back-.6]];
  for(const [i,[u,d]] of corners.entries()){
    const [v,e]=corners[(i+1)%4];
    const edge=w.point(u,eave,d);
    w.batch.triangle(m.roof,edge,w.point(v,eave,e),apex);
    // Raised hip tiles follow the intersection of the two slopes.
    for(const sign of [-1,1]){
      const foot=w.point(u+sign*.09,eave,d-sign*.09*Math.sign(u-mid)*Math.sign(d-apexDepth));
      w.batch.quad(m.ridge,foot,w.point(u,eave+.11,d),tip,apex);
    }
  }
  w.box(m.stone,mid-.27,mid+.27,apex[1]-.16,apex[1]+.44,apexDepth-.27,apexDepth+.27);
}

export function buildEmbarcaderoYMCA(batch,sides,ring,height,solid,glass) {
  const brick=masonry(solid,['#a47761','#a7745b','#946c5b','#b08066','#9b705d'],'#9d8979',.225,.076);
  const ashlar=masonry(solid,['#c2b5a4','#ccbba9','#bfb2a1','#c6b8ae','#b9adaa'],'#a69789',.92,.40);
  const m={brick,ashlar,stone:solid('#cbbba1'),sill:solid('#ac9980'),gold:solid('#b39a64'),
    eave:solid('#525950'),roof:tileRoof(solid),flatRoof:solid('#817f76'),reveal:solid('#494b47'),sash:solid('#8f938b'),
    blind:solid('#aeb7b6'),tile:['#6c878c','#a97f65','#81876a'].map(c=>solid(c)),
    glass:['#40545f','#687c84','#788c94'].map(color=>{
      const pane=glass.clone();pane.color.set(color);pane.reflectivity=.12;
      pane.emissive.set(color);pane.emissiveIntensity=.60;return pane;
    })};
  m.ridge=solid('#b87651');
  m.ridge.emissive.set('#6a3927');
  m.roof.emissive.set('#f49c6e');
  for(const mat of [m.stone,m.sill,m.gold,m.sash,m.blind,...m.tile]){
    mat.emissive.copy(mat.color);mat.emissiveIntensity=.48;
  }
  const front=sides.reduce((best,w)=>w.length>best.length?w:best);
  const axes=[.074,.187,.295,.414,.5,.586,.705,.813,.926].map(f=>front.length*f);
  for(const w of sides){
    if(w===front)continue;
    const length=w.length;
    w.panel(m.brick,0,length,-.18,29.05);
    w.box(m.sill,0,length,28.82,29.05,-.04,.12);
    if(length<4)continue;
    const count=Math.max(1,Math.round(length/3.5));
    for(let j=0;j<count;j++)for(let row=0;row<7;row++){
      const u=length*(j+.5)/count;
      windowBay(w,m,u,4.12+3.47*row,1.13,1.78,j+row);
    }
  }
  batch.floor(m.flatRoof,ring,29.04);
  groundFloor(front,m,axes);
  upperFacade(front,m,axes,height);
}
