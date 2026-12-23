import * as THREE from 'three';
import {beam,finishPierTimber} from './WaterfrontFixtures.js';

// West entrance, OSM way 466623895. Julia Kim's 2016 plaza photograph
// shows the long street balcony. The Office du Tourisme des USA corner
// view and SF Tourism Tips cafe photos show the dormer and recessed entry.
// Fit both elevations to the existing 3.617 m gallery. Other heights,
// the hip pitch, recess depths and the concealed returns are estimates.
const deck=3.617, eave=6.56;

// Project in metres along both principal walls and in elevation. On
// the roof, successive courses follow the hips around all four pitches.
export function pier39Courses(solid,f,shingles,shaded=false){
  const tile=document.createElement('canvas');
  const rows=shingles?8:36;
  tile.width=shingles?512:32;tile.height=rows*32;
  const ctx=tile.getContext('2d');
  for(let row=0;row<rows;row++){
    const y=row*32;
    if(shingles){
      for(let i=-1;i<8;i++){
        const x=64*i+32*(row%2);
        const shade=Math.round(107+10*Math.sin(row*37+(i+8)%8*17));
        ctx.fillStyle='rgb('+[shade,shade+1,shade+3].join(',')+')';
        ctx.fillRect(x,y,64,32);
        ctx.fillStyle='rgba(25,27,29,.42)';
        ctx.fillRect(x,y,1.6,32);
      }
    }else{
      ctx.fillStyle='#e4e5df';ctx.fillRect(0,y,tile.width,32);
    }
    const fade=ctx.createLinearGradient(0,y,0,y+32);
    fade.addColorStop(0,'rgba(34,32,30,.53)');
    fade.addColorStop(.20,'rgba(51,48,40,.06)');
    fade.addColorStop(.94,'rgba(45,42,35,0)');
    fade.addColorStop(1,'rgba(255,255,255,.47)');
    ctx.fillStyle=fade;ctx.fillRect(0,y,tile.width,32);
  }
  // Bake the shade under the continuous balcony into the cafe siding.
  // Its UV origin is grade, so the dark band stays at the joists on
  // both elevations. The blue stair building has no such balcony.
  if(!shingles && shaded){
    const wash=ctx.createLinearGradient(0,tile.height,0,0);
    for(const [y,alpha] of [[0,.53],[.38,.11],[1,.06],[2.42,.21],[3.34,.68],[deck,.36],[4.11,.06],[5.5,.13],[eave,.53]]){
      wash.addColorStop(y/eave,'rgba(33,33,39,'+alpha+')');
    }
    ctx.fillStyle=wash;ctx.fillRect(0,0,tile.width,tile.height);
  }
  const map=new THREE.CanvasTexture(tile);
  map.wrapS=map.wrapT=THREE.RepeatWrapping;
  map.colorSpace=THREE.SRGBColorSpace;
  map.repeat.set(.34,shingles?1.55:1/eave);
  map.anisotropy=8;
  const m=solid('#ffffff');
  m.map=map;m.emissiveMap=map;m.emissive.set(shingles?'#565961':'#97989a');
  m.userData={wallTiling:true,wallBasis:[f.tx-f.tz,f.tx+f.tz]};
  return m;
}

function sash(f,m,a,b,lo,hi,n,d=0){
  f.box(m.white,a,b,lo,hi,d-.06,d+.065);
  f.panel(m.glass,a+.08,b-.08,lo+.09,hi-.08,d+.073);
  for(let i=1;i<n;i++){
    const x=a+(b-a)*i/n;
    f.box(m.white,x-.034,x+.034,lo+.08,hi-.075,d+.074,d+.11);
  }
  f.box(m.white,a-.045,b+.045,lo-.065,lo+.055,d,d+.145);
}

function hood(f,m,a,b,y,reach){
  const p=(x,h,d)=>f.point(x,h,d);
  f.batch.quad(m.canvas,p(a,y+.27,0),p(b,y+.27,0),p(b,y,reach),p(a,y,reach));
  for(const u of [a,b])f.batch.triangle(m.canvas,p(u,y,0),p(u,y+.27,0),p(u,y,reach));
  f.box(m.canvas,a,b,y-.26,y,reach-.05,reach);
  f.panel(m.white,a,b,y-.248,y-.221,reach+.009);
}

// The entrance hood, window dormer and roof cap each have a closed
// triangular end, two sloping planes and projected bargeboards.
function pediment(f,m,a,b,y,rise,front,back,fill,trim){
  const mid=(a+b)/2,p=(u,h,d)=>f.point(u,h,d);
  for(const d of [front,back]){
    f.batch.triangle(fill,p(a,y,d),p(b,y,d),p(mid,y+rise,d));
  }
  for(const u of [a,b]){
    f.batch.quad(m.shingle,p(u,y,front),p(mid,y+rise,front),p(mid,y+rise,back),p(u,y,back));
    beam(f.batch,trim,p(u,y,front+.034),p(mid,y+rise,front+.034),.112);
  }
  f.box(trim,a,b,y-.05,y+.06,front-.055,front+.09);
}

function hipRoof(f,m,width){
  const L=f.length,mid=L*.55;
  // The ridge sign box sits on a short flat, with a gable facing each walk.
  const corners=[[-.31,.32],[L+.31,.32],[L+.31,-width-.32],[-.31,-width-.32]];
  const crown=[[mid-2.1,-4.78],[mid+2.1,-4.78],[mid+2.1,-8.98],[mid-2.1,-8.98]];
  const top=8.48;
  const pos=([x,d],y)=>f.point(x,y,d);
  for(let i=0;i<4;i++){
    const j=(i+1)%4,a=pos(corners[i],eave),b=pos(corners[j],eave);
    const c=pos(crown[j],top),d=pos(crown[i],top);
    f.batch.quad(m.shingle,a,b,c,d);
    beam(f.batch,m.ridge,a,d,.064);
    beam(f.batch,m.white,a,b,.16);
  }
  f.box(m.siding,mid-2.1,mid+2.1,top,top+.32,-8.98,-4.78);
  f.box(m.dark,mid-2.19,mid+2.19,top-.05,top+.07,-9.06,-4.70);
  pediment(f,m,mid-2.16,mid+2.16,top+.32,.7,-4.71,-9.04,m.ivory,m.dark);
  // Cross the first ridge at right angles on the street side.
  const left=pos([mid-2.15,-9.04],top+.32),right=pos([mid-2.15,-4.72],top+.32);
  const peak=pos([mid-2.15,-6.88],top+1.02);
  f.batch.triangle(m.ivory,left,right,peak);
  for(const v of [left,right]){
    const shift=pt=>[pt[0]+2.15*f.tx,pt[1],pt[2]+2.15*f.tz];
    f.batch.quad(m.shingle,v,peak,shift(peak),shift(v));
    beam(f.batch,m.dark,v,peak,.115);
  }
}

function gallery(f,m,a,b,out){
  f.box(m.beam,a,b,deck-.27,deck,-.08,out);
  const count=Math.ceil((b-a)/1.58),span=(b-a)/count;
  for(let i=0;i<=count;i++){
    const u=a+span*i;
    f.box(m.wood,u-.066,u+.066,deck-.36,deck+1.02,-.01+out,out+.115);
    f.box(m.beam,u-.072,u+.072,deck-.39,deck-.245,-.025,out+.13);
    if(i<count)for(let j=1;j<10;j++){
      const v=u+span*j/10;
      f.box(m.wood,v-.029,v+.029,deck+.12,deck+.99,out,out+.053);
    }
  }
  f.box(m.beam,a,b,deck+.08,deck+.17,out-.02,out+.09);
  f.box(m.wood,a-.08,b+.08,deck+.98,deck+1.08,out-.05,out+.144);
}

function streetSide(f,m){
  const L=f.length;
  f.panel(m.siding,0,L,.024,eave);
  f.box(m.dark,0,L,eave-.19,eave,-.08,.29);
  // Service doors and the small white-framed windows below the gallery.
  f.box(m.white,.7,3.14,.045,2.74,0,.1);
  f.box(m.reveal,3.14,L,.04,.21,0,.075);
  f.panel(m.siding,.78,3.06,.06,2.64,.11);
  f.panel(m.dark,1.88,1.93,.06,2.64,.126);
  for(const u of [4.2,7.6,10.84]){
    sash(f,m,u,u+1.11,1.08,2.49,2);
    f.panel(m.white,u,u+1.11,1.95,2.015,.12);
  }
  for(let i=0;i<6;i++){
    const u=.55+i*(L-1.1)/6;
    sash(f,m,u,u+(L-1.1)/6-.1,4.12,6.02,2);
  }
  hood(f,m,.04,L-.04,6.11,1.22);
  gallery(f,m,0,L+1.08,1.07);
}

function upperCafe(f,m){
  // Recess the double doors behind the white casing, below a small
  // projecting pediment. Leave the walking surface on the gallery.
  const a=7.14,b=10.14;
  f.panel(m.siding,0,a,deck,eave);
  f.panel(m.siding,b,f.length,deck,eave);
  f.box(m.white,a,b,6.02,eave,-.47,.12);
  for(const x of [a,b])f.box(m.white,x-.1,x+.1,deck,6.08,-.49,.12);
  f.box(m.beam,a,b,deck-.22,deck,-.55,0);
  f.panel(m.glass,a,b,deck,6.03,-.46);
  f.box(m.dark,8.59,8.69,deck,6.03,-.46,-.36);
  f.box(m.dark,a,b,deck,deck+.26,-.46,-.36);
  for(const [u,v] of [[.92,3.19],[3.42,5.77],[11.62,13.93]])sash(f,m,u,v,4.48,5.96,5);
  hood(f,m,.05,6.42,6.21,.86);
  hood(f,m,10.86,f.length,6.21,.86);
  f.box(m.dark,6.42,10.86,6.01,6.45,-.07,1.14);
  f.box(m.ivory,6.48,10.8,5.98,6.01,.04,1.08);
  pediment(f,m,6.37,10.91,6.45,1.14,1.17,-2.66,m.ivory,m.dark);
  for(const u of [6.89,10.39])beam(f.batch,m.dark,f.point(u,6.6,1.2),f.point(8.64,7.44,1.2),.055);

  // Paired lights in the white gabled dormer to the left of the door.
  f.box(m.siding,.91,3.65,6.36,7.35,-3.04,-.09);
  for(const u of [1.12,2.37])sash(f,m,u,u+1.09,6.54,7.23,3,-.08);
  pediment(f,m,.8,3.76,7.35,.83,.1,-4.19,m.siding,m.white);
  f.box(m.white,11.84,f.length,6.26,6.86,-.4,.12);
  f.box(m.siding,12.34,f.length,6.82,7.17,-.8,.06);
  f.box(m.white,12.26,f.length,7.13,7.24,-.84,.15);
}

function plazaShop(f,m){
  // Two broad folding storefronts sit in the shade of the timber apron.
  // Dark glazed faces close the recesses. No change to the public walkway.
  f.box(m.siding,9.3,f.length,.02,deck,-.33,0);
  f.box(m.beam,0,9.34,2.84,3.38,-1.55,1.04);
  for(const x of [.28,4.68,9.06]){
    f.box(m.wood,x-.34,x+.34,.035,2.94,-1.54,.64);
    f.box(m.dark,x-.36,x+.36,.035,.63,-.68,.67);
    f.box(m.beam,x-.45,x+.45,2.65,2.94,-.33,.78);
    f.box(m.wood,x-.49,x+.49,2.89,3.12,-.36,.81);
  }
  for(const u of [.62,5.02]){
    const end=u+3.70;
    f.box(m.reveal,u,end,.015,.075,-1.55,.7);
    f.panel(m.shade,u,end,.068,2.87,-1.49);
    for(const v of [u+.04,end-.95]){
      f.box(m.dark,v,v+.91,.09,.51,-1.45,-.45);
      f.box(m.wood,v-.03,v+.94,.51,.58,-1.45,-.41);
      f.panel(m.glass,v,v+.91,.59,1.49,-.45);
    }
    f.box(m.white,u,end,2.62,2.84,-1.51,.41);
    for(const x of [u+.14,end-.14]){
      f.box(m.reveal,x-.14,x+.14,.08,2.68,-1.5,.45);
      f.panel(m.white,x-.14,x+.14,.08,2.68,.455);
      for(let i=0;i<3;i++)f.panel(m.glass,x-.105,x+.105,.31+i*.74,.96+i*.74,.46);
    }
    for(const x of [u+1.19,end-1.19])f.box(m.dark,x-.04,x+.04,.07,2.66,-1.49,-1.4);
  }
  f.box(m.wood,-.04,9.53,2.77,3.59,.81,1.17);
  f.box(m.ivory,-.13,9.61,2.66,3.01,.82,1.23);
  f.box(m.white,-.1,9.58,3.54,3.65,.82,1.25);
  f.box(m.dark,1.04,8.29,2.56,3.31,1.21,1.5);
  f.panel(m.ivory,2.59,6.74,2.64,3.23,1.51);
  for(const u of [1.1,6.82]){
    f.panel(m.beam,u,u+1.4,2.63,3.24,1.515);
    for(let i=0;i<5;i++)for(const sign of [-1,1]){
      const x=u+.15+i*.274;
      beam(f.batch,m.dark,f.point(x-.13,2.94-sign*.28,1.54),f.point(x+.13,2.94+sign*.28,1.54),.044);
    }
  }
  gallery(f,m,-1.08,9.61,1.07);
  // Tie to the inside edge of the existing landing, without a second
  // guard across the cafe windows or any change to the deck collision.
  f.box(m.beam,9.61,f.length,deck-.27,deck,-.08,1.06);
}

export function buildWestEntrance(wall,xy,solid,ring,glass){
  const face=i=>wall(xy(ring[i]),xy(ring[(i+1)%ring.length]));
  const street=face(2),plaza=face(3);
  const m={
    siding:pier39Courses(solid,plaza,false,true),shingle:pier39Courses(solid,plaza,true),
    reveal:solid('#68645d'),shade:glass.clone(),
    wood:solid('#a48064'),beam:solid('#604d42'),canvas:solid('#343239'),
    ivory:solid('#e3d6b9'),dark:solid('#28282e'),ridge:solid('#57585a'),white:solid('#f0f0ea'),glass,
  };
  m.shade.color.set('#141a1e');m.shade.reflectivity=.075;
  finishPierTimber(plaza,m.wood,m.beam);
  m.white.emissive.set('#767775');
  for(const i of [0,1,4]){
    const side=face(i);
    side.panel(m.siding,0,side.length,.02,eave);
    side.box(m.white,0,side.length,eave-.19,eave,-.05,.25);
    if(i===4)for(const u of [1.0,4.32,7.64])sash(side,m,u,u+2.86,4.34,5.95,4);
  }
  streetSide(street,m);
  plazaShop(plaza,m);
  upperCafe(plaza,m);
  hipRoof(plaza,m,street.length);
}

// The stair canopy in the crab plaza photograph has white exposed
// rafters over a blue gable. Keep both uprights outside the stair rails.
export function buildStairFront(batch,wall,xy,ring,solid,glass,stairs,run){
  const face=i=>wall(xy(ring[i]),xy(ring[(i+1)%ring.length]));
  const f=face(2),south=face(17);
  const white=solid('#f5f3ea'),dark=solid('#3e3540'),red=solid('#993a33');
  const blue=pier39Courses(solid,f,false),shingle=pier39Courses(solid,f,true);
  blue.color.set('#82b6d2');blue.emissive.set('#48657d');
  white.emissive.set('#939795');
  const m={white,glass,shingle};
  for(const x of [-1.48,1.48]){
    stairs.box(white,x-.094,x+.094,deck-.16,6.46,-run-.23,-run-.04);
    stairs.box(white,x-.13,x+.13,6.26,6.49,-run-2.73,-run+.42);
  }
  stairs.box(blue,-1.53,1.53,5.97,6.55,-run-.26,-run-.06);
  stairs.box(white,-1.59,1.59,5.93,6.01,-run-.30,-run-.02);
  pediment(stairs,m,-1.78,1.78,6.51,1.02,.38-run,-2.83-run,blue,white);

  // White corner posts frame the high red transoms at the stairhead.
  for(const i of [0,1,3,17]){
    const side=face(i),L=side.length;
    side.panel(blue,0,L,.09,7.76,.015);
    const n=Math.max(1,Math.round(L/2.45));
    for(let j=0;j<n;j++){
      const a=j*L/n,b=(j+1)*L/n;
      side.panel(glass,a,b,3.91,6.81,.034);
      side.box(white,a,a+.15,3.56,7.75,.04,.18);
      side.box(white,a,b,6.13,6.29,.025,.18);
      side.panel(red,a+.15,b,6.30,6.36,.05);
      side.panel(red,(a+b)/2-.035,(a+b)/2+.035,6.33,6.86,.06);
    }
    side.box(white,L-.15,L,3.56,7.71,.05,.19);
    side.box(white,0,L,6.82,7.05,.03,.27);
    side.box(white,0,L,7.64,7.83,-.01,.21);
  }
  const mid=south.length/2;
  pediment(south,m,.02,south.length-.02,7.81,1.71,.24,-6.85,blue,white);
  south.box(white,mid-.092,mid+.092,7.72,9.39,.25,.32);

  // The narrow gallery face has three linked peaks below a higher,
  // gently bowed parapet. Fit to the existing turn in the boardwalk.
  const span=f.length/3;
  f.panel(blue,0,f.length,3.61,7.76,.02);
  for(let i=0;i<3;i++){
    const a=i*span,b=a+span;
    sash(f,{white:red,glass},a+.19,b-.19,4.56,6.08,3,.04);
    f.box(white,a+.08,b-.08,4.44,4.58,.03,.25);
    f.box(white,a,b,6.09,6.35,.05,.22);
    f.box(white,a,a+.17,3.63,6.4,.02,.21);
    pediment(f,m,a,b,6.35,.95,.49,-.03,blue,white);
  }
  f.box(white,f.length-.17,f.length,3.63,6.4,.02,.21);
  const crest=(u,d)=>f.point(u,8.04+.73*Math.sin(Math.PI*u/f.length),d);
  for(let i=0;i<12;i++){
    const a=f.length*i/12,b=f.length*(i+1)/12;
    batch.quad(blue,f.point(a,7.68,.093),f.point(b,7.68,.093),crest(b,.093),crest(a,.093));
    beam(batch,white,crest(a,.095),crest(b,.095),.13);
  }
}
