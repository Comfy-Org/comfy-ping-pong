import * as THREE from 'three';
import { CurtainWallGlazing } from './CurtainWallGlazing.js';
import { RoomReflectionProbe } from './RoomReflectionProbe.js';
import { masonry } from './EmbarcaderoYMCA.js';

// Mapped through lots, from Mission toward Howard. Use the same ids for
// shell replacement and construction. +u runs south on the Steuart fronts.
const club=256969674, offices=193054135, place=193054132, loft=193054137, gym=193054131;
export const steuartParcels=new Set([club,offices,place,loft,gym]);

// Glazing sits inside the masonry opening. Recesses, sill heights and
// mullion spacings are estimates from the street photos, in metres.
function glazing(w,m,a,b,y,top,cols,depth,frame,rail,glass=m.glass){
  w.panel(glass,a,b,y,top,depth);
  sash(w,a,b,y,top,cols,depth,frame,rail);
}

function bayLights(w,m,a,b,y,top,cols,depth,frame,rail,filter){
  const col=Math.round(a*1.5), row=Math.round(y/3.5);
  m.panes.addPanel(w,[a,b],[y,top],{columns:[col,col+cols],rows:[row,row+1],depth,filter});
  sash(w,a,b,y,top,cols,depth,frame,rail);
}

function sash(w,a,b,y,top,cols,depth,frame,rail){
  for(let i=0;i<=cols;i++){
    const u=a+(b-a)*i/cols;
    w.box(frame,Math.max(a,u-.038),Math.min(b,u+.038),y,top,depth+.005,depth+.065);
  }
  for(const h of [y,top-.075,...(rail ? [rail] : [])]){
    w.panel(frame,a,b,h,h+.075,depth+.069);
  }
}

function entry(w,m,a,b,top,frame){
  w.box(m.paving,a,b,-.12,.012,-1.32,.015);
  w.box(m.lining,a,b,top-.18,top,-1.34,0);
  for(const u of [a,b])w.box(m.lining,u-.06,u+.06,0,top,-1.34,0);
  glazing(w,m,a,b,.012,top-.18,4,-1.28,frame,2.45,m.darkGlass);
  const mid=(a+b)/2;
  w.box(frame,mid-.055,mid+.055,.012,2.45,-1.22,-1.15);
  w.box(frame,a,b,.012,.17,-1.22,-1.14);
  // The central pair reads as doors even in the shade of the canopy.
  for(const x of [mid-.16,mid+.16])w.box(m.pale,x-.024,x+.024,.75,1.56,-1.22,-1.085);
  w.box(m.sill,a,b,.012,.026,-1.17,-1.02);
}

// SF Planning 2011.1388E, figs. 5 and 6. Keep the two-storey street
// wall and step the glass addition back 11'6" to 6'8" across the lot.
function clubFront(w,m){
  const L=w.length,mid=L/2;
  w.box(m.plaster,0,L,4.48,5.57,-.38,0);
  w.box(m.trim,0,L,4.6,4.83,-.1,.18);
  const edges=[0,.53,L*.25,L*.25+.38,mid-1.12,mid+1.12,L*.75-.38,L*.75,L-.53,L];
  for(let i=0;i<edges.length-1;i++){
    const a=edges[i],b=edges[i+1];
    if(i%2===0)w.box(m.plaster,a,b,5.57,9.27,-.4,0);
    else{
      glazing(w,m,a,b,5.57,9.27,3,-.32,m.pale,8.31);
      w.box(m.trim,a-.1,b+.1,5.43,5.5,-.28,.19);
      w.panel(m.sill,a,b,8.98,9.1,-.235);
      w.box(m.trim,a-.09,b+.09,5.47,5.63,-.34,.14);
      w.box(m.trim,a-.09,b+.09,9.1,9.37,-.32,.13);
    }
  }
  for(const [a,b] of [[0,.52],[L*.59,L*.63],[L-.52,L]])w.box(m.plaster,a,b,-.12,4.48,-.48,0);
  w.box(m.plaster,.52,L*.59,-.12,.5,-.42,0);
  glazing(w,m,.52,L*.59,.5,4.48,5,-.29,m.pale,3.29);
  entry(w,m,L*.63,L-.52,4.48,m.pale);
  w.box(m.metal,L*.62,L-.37,3.49,3.69,-.28,1.64);
  w.box(m.trim,0,L,9.38,9.54,-.1,.13);
  w.box(m.sill,0,L,9.27,9.35,-.1,.07);
  w.box(m.plaster,0,L,9.27,10.63,-.43,0);
  const profile=[[0,10.63],[.14,10.63],[.14,10.89],[.39,11.39],[.61,11.39],[.86,10.89],[.86,10.63],[1,10.63]];
  for(let i=1;i<profile.length;i++){
    const [a,h]=profile[i-1],[b,k]=profile[i];
    const p=(x,y,d)=>w.point(x*L,y,d);
    if(a!==b && (h>10.63 || k>10.63)){
      for(const d of [0,-.42])w.batch.quad(m.plaster,p(a,10.63,d),p(b,10.63,d),p(b,k,d),p(a,h,d));
    }
    // Close the vertical steps and return the coping over both slopes.
    if(a===b)w.batch.quad(m.plaster,p(a,h,0),p(b,k,0),p(b,k,-.42),p(a,h,-.42));
    else w.batch.quad(m.metal,p(a,h,.08),p(b,k,.08),p(b,k+.14,.08),p(a,h+.14,.08));
    w.batch.quad(m.metal,p(a,h+.14,.08),p(b,k+.14,.08),p(b,k+.14,-.47),p(a,h+.14,-.47));
  }
}

function clubRoof(batch,front,rear,wall,m,street){
  const at=(u,d)=>{const [x,,z]=front.point(u,0,d);return [x,z]};
  const a=at(0,-3.51),b=at(front.length,-2.03);
  const face=wall(a,b),top=15.56;
  // The SFMTA view from Mission shows the glazed level turning above
  // the mansard next door. Estimate the fin spacing and return depth.
  function lantern(w,start,end){
    const pitch=(end-start)/10;
    for(let i=0;i<10;i++){
      const u=start+i*pitch;
      const glass=i%4===1 ? street.sky : street.tint;
      w.panel(glass,u,u+pitch,10.42,top-.18,-.08);
      w.box(m.metal,u,u+.055,10.42,top-.14,-.1,.02);
      if(i%2===0)w.box(m.trim,u,u+.085,10.42,top,-.02,.29);
    }
    w.box(m.metal,start,end,14.48,14.56,-.09,.025);
    w.box(m.metal,start,end,top-.18,top,-.32,.16);
    w.box(m.pale,start,end,top,top+.065,-.32,.22);
  }
  lantern(face,0,face.length);
  const ring=[a,b,rear.origin,[rear.origin[0]+rear.tx*rear.length,rear.origin[1]+rear.tz*rear.length]];
  for(const i of [1,3]){
    const side=wall(ring[i],ring[(i+1)%4]);
    const end=i===3 ? side.length-13 : side.length;
    side.panel(m.lining,0,end,10.38,top);
    if(i===3)lantern(side,end,side.length);
  }
  batch.floor(m.roof,ring,top);
  // Climate One's Embarcadero elevation has five glazed bays above
  // the entry, two pale returns and a canopy at the north end.
  const L=rear.length,bay=(L-1.32)/5;
  for(const x of [0,L-.66])rear.box(m.plaster,x,x+.66,-.08,top,-.54,0);
  rear.box(m.pale,.66,.66+bay,-.08,3.72,-.38,-.08);
  bayLights(rear,m,.66+bay,.66+3*bay,0,3.72,6,-.34,m.metal,2.92,[.38,.72,.81]);
  entry(rear,m,.66+3*bay,L-.66,3.72,m.pale);
  rear.box(m.trim,.66+3*bay-.12,L-.55,3.54,3.82,-.38,1.02);
  for(let i=0;i<5;i++){
    const a=.66+i*bay,b=a+bay;
    for(const [lo,hi] of [[3.72,10.88],[10.88,top]])
      bayLights(rear,m,a,b,lo,hi,3,-.24,m.metal,hi-1.15,[.29,.73,.94]);
    for(const y of [4.91,5.6,9.03,10.16,11.22,12.16,13.41])
      rear.panel(m.metal,a,b,y,y+.074,-.16);
    if(i)rear.box(m.trim,a-.065,a+.065,3.72,top,-.32,.06);
  }
  for(const y of [3.72,10.88,top-.14])rear.box(m.trim,.61,L-.61,y,y+.14,-.44,.18);
}

// Climate One's waterfront elevation shows a deep storefront under a
// projecting brick head and seven separate sash openings per floor.
function bayOffice(w,m,H){
  const L=w.length, pitch=(L-.84)/7, floor=(H-6.15)/5;
  const brick=m.loft, shade=m.recess;
  for(const x of [0,L-.86])w.box(brick,x,x+.86,-.12,4.66,-.87,.02);
  bayLights(w,m,.86,L-.86,0,3.28,7,-.76,m.metal,2.89,[.39,.51,.48]);
  w.box(shade,.86,L-.86,3.48,4.3,-.87,-.41);
  w.box(brick,.86,L-.86,3.28,3.48,-.75,-.23);
  w.box(shade,.86,L-.86,4.3,4.66,-.71,-.14);
  w.box(brick,0,L,4.66,4.98,-.51,.24);
  w.box(brick,0,L,4.98,5.32,-.51,0);
  for(let i=0;i<5;i++){
    const y=5.32+i*floor, top=y+floor*.51;
    let edge=0;
    for(let j=0;j<7;j++){
      const mid=.42+pitch*(j+.5),a=mid-.39*pitch,b=mid+.39*pitch;
      w.box(brick,edge,a,y,top,-.32,0);
      m.panes.addPanel(w,[a,b],[y,top],{columns:[j,j+1],rows:[i,i+1],
        depth:-.27,filter:[.33,.32,.25]});
      w.panel(m.pale,a,b,y+.38,y+.43,-.24);
      w.box(m.sill,a-.03,b+.03,y-.08,y,-.3,.065);
      edge=b;
    }
    w.box(brick,edge,L,y,top,-.32,0);
    const end=y+floor;
    w.box(brick,0,L,top,end,-.32,0);
    // Bake the shadow beneath the header into the last course.
    if(i===4)w.panel(shade,0,L,end-.22,end,.006);
  }
  // Recessed frieze under a stone coping, inside the mapped roof height.
  w.box(shade,0,L,H-.83,H-.56,-.35,.13);
  w.box(m.sill,0,L,H-.56,H-.39,-.35,.27);
  w.box(m.lining,0,L,H-.39,H-.14,-.35,.34);
  w.box(m.metal,0,L,H-.14,H,-.45,.42);
}

// Pier 14 return view (Business Times). Five floors of narrow punched
// outer lights flank a wide recessed centre. The crown opens out over
// the side piers. Depths and the ridge profile are photo estimates.
const gableRise=1.64, flashing=.13;
function bayGable(w,m,H){
  const L=w.length, mid=L/2, pitch=(H-4.58)/6;
  const outer=L*.23, inner=L*.30, jamb=L*.116;
  const stone=m.ashlar, cap=H-pitch;
  const spans=[[jamb,outer,1],[inner,L-inner,4],[L-outer,L-jamb,1]];
  const piers=[[outer,inner],[L-inner,L-outer]];
  for(const [a,b] of [[0,jamb],...piers,[L-jamb,L]])
    w.box(stone,a,b,3.57,cap,-.69,.015);
  // The ground floor has narrower end walls around the shopfronts.
  for(const [start,end] of [[0,.61],...piers,[L-.61,L]]){
    w.box(stone,start,end,-.12,3.57,-.61,0);
    w.box(m.sill,start,end,-.1,.44,-.22,.06);
  }
  entry(w,m,inner,L-inner,3.57,m.green);
  for(const [a,b] of [[.61,outer],[L-outer,L-.61]])
    bayLights(w,m,a,b,0,3.57,3,-.4,m.green,2.68,[.25,.34,.29]);
  for(const [a,b,n] of spans){
    w.box(stone,a,b,3.57,4.58,-.65,-.08);
    for(let i=0;i<5;i++){
      const y=4.58+i*pitch,head=y+.69*pitch;
      bayLights(w,m,a,b,y,head,n,-.58,m.green,head-.4,[.27,.32,.28]);
      // Recess the spandrels between the continuous pale piers.
      w.box(i===4?stone:m.inset,a,b,head,y+pitch,-.65,i===4?-.08:-.23);
      w.box(m.green,a,b,y-.095,y+.035,-.62,-.04);
    }
  }
  for(const y of [3.62,4.28,H-2*pitch-.31]){
    w.box(m.green,0,L,y,y+.21,-.33,.27);
    w.box(m.patina,0,L,y+.21,y+.29,-.33,.38);
  }
  // Return the end walls above a continuous belt, with a deeper reveal
  // below the pitched centre and a lower flat coping on each shoulder.
  w.box(stone,0,L,cap,cap+.29,-.87,.19);
  w.box(m.sill,0,L,cap+.29,cap+.39,-.87,.24);
  for(const [a,b] of [[0,.4],...piers,[L-.4,L]])
    w.box(stone,a,b,cap+.39,H,-.88,.08);
  for(const [a,b,n] of [[.4,outer,2],[inner,L-inner,4],[L-outer,L-.4,2]]){
    bayLights(w,m,a,b,cap+.39,H-.34,n,-.76,m.green,H-.86,[.31,.37,.32]);
    w.box(stone,a,b,H-.34,H,-.85,.055);
  }
  for(const [a,b] of [[0,outer],[L-outer,L]]){
    w.box(m.green,a,b,H-.14,H+.05,-.4,.27);
    w.box(m.patina,a,b,H+.05,H+.12,-.42,.31);
  }
  const run=16;
  for(const d of [.085,-run])
    w.batch.triangle(stone,w.point(outer,H,d),w.point(mid,H+gableRise,d),w.point(L-outer,H,d));
  for(const x of [outer,L-outer]){
    const foot=(d,y=0)=>w.point(x,H+y,d), peak=(d,y=0)=>w.point(mid,H+gableRise+y,d);
    w.batch.quad(m.roof,foot(.54,flashing),peak(.54,flashing),peak(-run,flashing),foot(-run,flashing));
    w.batch.quad(m.green,foot(.54),peak(.54),peak(.54,flashing),foot(.54,flashing));
    w.batch.quad(m.sill,foot(.54),peak(.54),peak(.08),foot(.08));
    w.batch.quad(m.green,foot(.54),foot(-run),foot(-run,flashing),foot(.54,flashing));
  }
}

// The lower lot steps up on the water side behind a white storefront.
// Return the dark glazed upper floor over the existing flat roof.
function bayLoft(w,m,h){
  const L=w.length,top=h+3.62;
  for(const x of [0,L/3,2*L/3]){
    const a=x+.28,b=x+L/3-.28;
    w.box(m.plaster,x,a,-.12,4.27,-.56,0);
    w.box(m.plaster,b,x+L/3,-.12,4.27,-.56,0);
    glazing(w,m,a,b,0,3.2,4,-.43,m.metal,2.4,m.darkGlass);
    w.box(m.plaster,a,b,3.2,4.27,-.56,0);
  }
  for(const [y,end] of [[4.27,7.52],[7.52,h],[h,top]]){
    bayLights(w,m,0,L,y,end,12,-.25,m.metal,end-.62,[.28,.44,.42]);
    w.box(m.green,0,L,end-.47,end,-.32,.04);
  }
  for(const x of [0,L/3,2*L/3,L-.16])w.box(m.green,x,x+.16,4.27,top,-.36,.07);
  for(const x of [0,L-.18])w.box(m.lining,x,x+.18,h,top,-11,-.36);
  w.panel(m.lining,0,L,h,top,-11);
  w.box(m.roof,0,L,top-.09,top,-11,0);
  w.box(m.patina,0,L,top,top+.16,-.36,.22);
}

// Transwestern's Steuart Place photograph includes the ochre neighbour.
// Both have five upper rows. Keep the brick continuous between openings,
// turning it into the jambs so the glass disappears at a grazing angle.
function punchedRows(w,m,brick,bays,base,crown,ochre=false){
  const pitch=(crown-base)/5,depth=ochre ? .43 : .26;
  for(let i=0;i<5;i++){
    const lo=base+i*pitch,hi=lo+pitch*(ochre ? .60 : .66);
    let last=0;
    for(const [j,[a,b]] of bays.entries()){
      w.box(brick,last,a,lo,hi,-depth-.06,0);
      const pane=ochre ? m.glass : i<2 ? m.smoke : m.blue;
      w.panel(pane,a,b,lo,hi,-depth);
      for(const x of [a,b-.052])w.box(m.metal,x,x+.052,lo,hi,-depth,-depth+.064);
      w.box(m.metal,a,b,hi-.12,hi,-depth,-.075);
      w.box(ochre?m.sill:m.loft,a-.02,b+.02,lo-.075,lo+.025,-depth,.038);
      if(ochre){
        w.panel(m.metal,a,b,lo+.59,lo+.647,-depth+.032);
      }else{
        // Painted heads and blinds sit behind the outer brick plane.
        w.panel(brick,a,b,hi-.132,hi-.052,-.07);
        if((3*i+j)%7===0)w.panel(m.lining,a+.052,b-.052,hi-.65,hi-.12,-depth+.018);
      }
      last=b;
    }
    w.box(brick,last,w.length,lo,hi,-depth-.06,0);
    w.box(brick,0,w.length,hi,lo+pitch,-depth-.06,0);
  }
  return pitch;
}

function ochreOffice(w,m,H){
  const L=w.length,mid=L/2,brick=m.brick;
  // The pale entry sits between two small recessed display windows,
  // under a deep brick lintel that steps back into the party wall.
  const a=mid-1.93,b=mid+1.93;
  entry(w,m,a,b,3.22,m.pale);
  for(const [left,right] of [[0,a],[b,L]]){
    const start=left+1.01,end=right-1.01;
    w.box(brick,left,start,-.15,3.22,-.62,0);
    w.box(brick,end,right,-.15,3.22,-.62,0);
    w.box(brick,start,end,-.15,.49,-.61,0);
    glazing(w,m,start,end,.49,3.22,2,-.46,m.metal,0,m.tint);
    w.box(m.sill,start,end,.43,.53,-.5,.04);
  }
  w.box(brick,0,L,3.22,6.03,-.64,0);
  w.box(m.loft,.54,L-.54,4.22,4.41,0,.16);
  w.box(brick,.46,L-.46,4.41,4.92,0,.25);
  w.box(brick,.36,L-.36,4.92,5.08,0,.34);
  const bay=(L-1.16)/8;
  const bays=Array.from({length:8},(_,i)=>[.71+i*bay,.45+(i+1)*bay]);
  punchedRows(w,m,brick,bays,6.03,H-1.25,true);
  const crown=H-1.25;
  // Step the stone crown out over the window heads and return it
  // onto the exposed north wall above the lower club roof.
  for(const [mat,y,z,d] of [[m.sandstone,0,.14,.19],[m.sill,.14,.27,.12],
    [m.sandstone,.27,.88,.22],[m.trim,.88,1.08,.40],[m.sandstone,1.08,1.25,.55]]){
    w.box(mat,-d,L,crown+y,crown+z,-.52,d);
    w.box(mat,-d,.04,crown+y,crown+z,-4.2,-.52);
  }
}

// Street elevation in the same photograph. The narrow centre light
// lines up with the deep shop entrance, and a single row sits above
// the high green belt. The bay-side gable rises behind this cornice.
function brickOffice(w,m,eave){
  const L=w.length,mid=L/2,brick=m.place;
  const a=mid-2.08,b=mid+2.08,head=3.82;
  for(const [left,right] of [[0,1.36],[L-1.36,L]]){
    w.box(brick,left,right,-.12,head,-.56,0);
    w.box(m.sill,left,right,-.06,.26,0,.035);
  }
  for(const [left,right] of [[1.36,a],[b,L-1.36]]){
    w.box(m.green,left,right,-.12,.31,-.46,-.065);
    glazing(w,m,left,right,.31,3.13,3,-.31,m.green,2.48,m.tint);
    w.box(m.metal,left,right,3.13,head,-.44,-.16);
    for(let j=0;j<6;j++)w.box(m.green,left,right,3.16+j*.112,3.21+j*.112,-.18,-.064);
  }
  // Glazed returns and a pale soffit frame the recessed doors.
  // Keep the threshold entirely behind the pedestrian boundary.
  const depth=2.18;
  w.box(m.paving,a,b,-.11,.012,-depth,.01);
  w.box(m.plaster,a,b,head-.13,head,-depth,0);
  w.box(m.green,a,b,head-.18,head-.13,-.37,.035);
  glazing(w,m,a,b,.012,head-.13,4,-depth,m.green,2.48,m.darkGlass);
  for(const x of [mid-.18,mid+.18])
    w.box(m.patina,x-.026,x+.026,.83,1.58,-depth,-depth+.15);
  for(const x of [a+.11,b-.11]){
    w.box(m.green,x-.02,x+.02,.012,.33,-depth,-.24);
    w.box(m.lining,x-.02,x+.02,2.93,head-.13,-depth,-.24);
    w.batch.quad(m.darkGlass,w.point(x,.33,-depth),w.point(x,.33,-.24),
      w.point(x,2.93,-.24),w.point(x,2.93,-depth));
  }
  for(const x of [a,b]){
    w.box(m.green,x-.13,x+.13,-.08,head,-.45,.047);
    w.box(m.patina,x-.20,x+.20,head-.23,head,-.38,.122);
  }
  w.box(brick,0,L,head,5.28,-.56,0);
  const bays=[[.123,.218],[.301,.403],[.468,.532],[.597,.699],[.782,.877]]
    .map(([x,y])=>[x*L,y*L]);
  const crown=eave-1.05;
  const pitch=punchedRows(w,m,brick,bays,5.28,crown);
  const lower=4.74,upper=5.28+4*pitch-.53;
  // The three projecting belts shade the brick even when the
  // street camera is outside the dynamic shadow map.
  brick.onBeforeCompile=shader=>{
    shader.uniforms.beltHeights={value:new THREE.Vector3(lower,upper,crown)};
    shader.vertexShader='varying float brickY;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\nbrickY=position.y;');
    shader.fragmentShader='varying float brickY; uniform vec3 beltHeights;\n'+shader.fragmentShader.replace(
      '#include <opaque_fragment>',`
        vec3 gap=beltHeights-brickY;
        vec3 shade=step(vec3(0.),gap)*exp(-abs(gap)*vec3(5.2,5.2,2.7));
        outgoingLight*=(1.-dot(shade,vec3(.48,.48,.6)))*(.58+.42*smoothstep(.02,.54,brickY));
        #include <opaque_fragment>`);
  };
  // Form the sloping fascia and underside from one folded section.
  // The end caps meet the short returns on the exposed south wall.
  function band(y,scale){
    const profile=[[0,0],[.12,.13],[.38,.16],[.54,.36],[.62,.36],[.62,0]];
    const point=(x,[h,d])=>w.point(x,y+h*scale,d*scale);
    for(let i=1;i<profile.length;i++){
      const prev=profile[i-1],next=profile[i];
      w.batch.quad(i===4?m.patina:m.green,point(0,prev),point(L,prev),point(L,next),point(0,next));
      for(const x of [0,L]){
        if(i===1)w.batch.triangle(m.green,point(x,prev),point(x,next),point(x,[next[0],0]));
        else if(i<profile.length-1)w.batch.quad(m.green,point(x,[prev[0],0]),point(x,prev),
          point(x,next),point(x,[next[0],0]));
      }
    }
  }
  band(lower,.86);
  band(upper,.84);
  w.box(brick,0,L,crown,eave,-.77,0);
  band(crown,1.68);
  w.box(m.green,0,L,eave-.02,eave+.09,-.78,.68);
  w.box(m.patina,0,L,eave+.09,eave+.16,-.78,.73);
  w.box(m.green,L-.31,L,eave-.62,eave+.09,-1.48,-.78);
}

// SFMTA Steuart two-way study, middle street view toward Howard. The
// storefront next to the hotel has paired piers, pale belt courses and
// three deep upper bays with rolled metal spandrels. Section depths and
// the strip of glazing above the cornice are estimates within the mapped height.
function loftFront(w,m,h){
  const L=w.length,bay=L/3;
  const stone=m.sandstone,metal=m.green,brick=m.loft;
  const course=(y,height,d,mat)=>w.box(mat,0,L,y,y+height,-.38,d);
  for(let i=0;i<3;i++){
    const a=i*bay+.48,b=(i+1)*bay-.48,mid=(a+b)/2;
    for(const x of [a-.48,b]){
      w.box(brick,x,x+.48,-.12,4.63,-.64,0);
      w.box(brick,x+.038,x+.442,.26,3.55,0,.103);
      w.box(m.sill,x,x+.48,-.06,.27,-.03,.105);
      w.box(stone,x,x+.48,3.49,3.62,-.06,.13);
      w.box(brick,x,x+.48,4.63,8.17,-.65,.026);
      w.box(brick,x+.045,x+.435,4.65,7.92,.018,.115);
      w.box(stone,x,x+.48,7.84,8.12,-.05,.16);
    }
    if(i===0){
      entry(w,m,a,b,3.18,m.metal);
    }else{
      // The central bay returns to a shaded entrance on its north side.
      const glassStart=i===1?a+1.22:a;
      if(i===1){
        w.box(m.paving,a,glassStart,-.11,.015,-1.14,0);
        w.box(m.lining,a,a+.045,.015,3.18,-1.14,0);
        w.box(m.metal,glassStart-.065,glassStart,.015,3.18,-1.14,-.21);
        glazing(w,m,a,glassStart,.015,3.18,1,-1.12,m.metal,2.37,m.darkGlass);
      }
      w.box(m.metal,glassStart,b,-.08,.26,-.52,-.08);
      glazing(w,m,glassStart,b,.26,3.18,i===1?1:2,-.28,m.metal,0,m.darkGlass);
    }
    w.box(m.metal,a,b,3.18,3.57,-1.14,-.048);
    w.box(stone,a,b,3.57,3.98,-.61,.012);
    w.box(brick,a,b,3.98,4.48,-.61,0);
    // Deep brick returns around a two-light sash. Bend the broad metal
    // apron outward below the transom, keeping its edges inside the jambs.
    glazing(w,m,a,b,4.72,7.49,2,-.57,metal,6.48,m.darkGlass);
    const fold=[[6.02,-.55],[6.16,-.52],[6.32,-.41],[6.39,-.27],[6.5,-.27]];
    for(let k=1;k<fold.length;k++){
      const [y,d]=fold[k-1],[z,e]=fold[k];
      w.batch.quad(k===3?m.patina:metal,w.point(a,y,d),w.point(b,y,d),w.point(b,z,e),w.point(a,z,e));
    }
    w.box(metal,mid-.036,mid+.036,6.02,6.51,-.58,-.261);
    w.box(metal,a,b,7.37,7.49,-.58,-.17);
    w.box(stone,a,b,4.65,4.73,-.59,.08);
    w.box(brick,a,b,7.49,8.17,-.63,0);
    w.box(stone,mid-.145,mid+.145,7.49,7.94,-.12,.082);
  }
  course(3.98,.09,.10,stone);
  course(4.43,.19,.14,stone);
  course(4.62,.11,.24,stone);
  course(7.97,.14,.13,stone);
  course(8.11,.18,.27,metal);
  course(8.29,.095,.43,m.patina);
  // The upper strip spans all three brick bays in the Steuart
  // Place view. Set it back behind the parapet and fold a pale
  // head over the glass within the existing roof height.
  course(8.385,.45,0,brick);
  course(8.835,.085,.044,m.sill);
  glazing(w,m,.12,L-.12,8.92,h-.24,10,-.35,metal,9.41,m.blue);
  for(const x of [0,L-.12])w.box(metal,x,x+.12,8.92,h-.24,-.41,0);
  course(h-.24,.09,.035,m.lining);
  course(h-.15,.15,.21,m.plaster);
}

function lowFront(w,m,h){
  const L=w.length,bay=L/3;
  for(let i=0;i<3;i++){
    const a=i*bay,b=a+bay;
    w.box(m.red,a,a+.34,-.12,h,-.46,0);
    w.box(m.red,b-.34,b,-.12,h,-.46,0);
    if(i===2)entry(w,m,a+.34,b-.34,4.17,m.metal);
    else{
      glazing(w,m,a+.34,b-.34,.65,4.17,4,-.24,m.metal,3.17,m.darkGlass);
      w.box(m.red,a+.34,b-.34,-.16,.65,-.4,0);
    }
    w.box(m.red,a+.34,b-.34,4.17,5.28,-.38,0);
    glazing(w,m,a+.34,b-.34,5.28,h-1.1,4,-.3,m.metal,8.22);
    w.box(m.red,a+.34,b-.34,h-1.1,h,-.38,0);
  }
  for(const y of [4.22,h-.52])w.box(m.green,0,L,y,y+.38,-.44,.32);
}

// SF Planning 2021-001636PTA, p.32. Fit the western elevation to the
// 13.9 m mapped frontage. The converging parapet and belt lines suggest
// about 16–17 m to the coping, including the tall blind brick attic.
// Heights, window splays and canopy projection are photo estimates.
const gymHeight=16.7;
function gymFront(w,m){
  const L=w.length;
  // Infill a course around real openings, retaining a solid return on
  // each side of the reveal. All depths are relative to the brick face.
  function course(mat,y,top,openings,back){
    let start=0;
    for(const [a,b] of openings){
      w.panel(mat,start,a,y,top);
      start=b;
      if(!back)continue;
      for(const u of [a,b]){
        w.batch.quad(mat,w.point(u,y,0),w.point(u,y,back),w.point(u,top,back),w.point(u,top,0));
      }
      for(const h of [y,top]){
        w.batch.quad(mat,w.point(a,h,0),w.point(b,h,0),w.point(b,h,back),w.point(a,h,back));
      }
    }
    w.panel(mat,start,L,y,top);
  }

  // The public doors are in the first bay. The much smaller service
  // recess occupies the last pier against the curved office building.
  const base=[[.76,3.18],[4.89,6.95],[8.88,10.96],[L-1.48,L-.19]];
  course(m.granite,-.13,3.12,base,-.52);
  entry(w,m,...base[0],3.12,m.metal);
  w.box(m.metal,.52,3.42,2.67,3.25,-.016,1.63);
  w.panel(m.smoke,.52,3.42,2.67,3.25,1.64);
  for(const [a,b] of base.slice(1,3)){
    w.box(m.granite,a,b,-.13,1.02,-.54,0);
    glazing(w,m,a,b,1.02,3.12,3,-.52,m.metal,2.77,m.tint);
    w.box(m.sill,a,b,.96,1.04,-.52,.064);
  }
  const [a,b]=base[3];
  w.box(m.granite,a,b,2.13,3.12,-.54,0);
  w.panel(m.metal,a,b,-.12,2.13,-.52);
  w.panel(m.door,a+.055,b-.055,.02,2.07,-.50);
  w.box(m.sill,a,b,-.1,.025,-.54,0);

  // Cut stone courses roll forward under the pale transfer band.
  w.panel(m.granite,0,L,3.12,3.77);
  for(let i=0;i<3;i++){
    const h=3.17+i*.19;
    w.box(m.granite,0,L,h,h+.15,-.04,.05+.047*i);
  }
  w.box(m.trim,0,L,3.77,4.10,-.05,.18);
  const bays=[2.04,5.94,9.94].map(x=>[x-1.29,x+1.29]);
  w.panel(m.rose,0,L,4.10,4.56);
  course(m.rose,4.56,7.52,bays,0);
  w.panel(m.rose,0,L,7.52,7.81);
  course(m.rose,7.81,10.22,bays,0);
  w.panel(m.rose,0,L,10.22,15.22);

  for(const [a,b] of bays){
    // Dark brick surrounds bevel inward to the metal sash.
    const l=a+.17,r=b-.17;
    for(const [y,top] of [[4.56,7.52],[7.81,10.22]]){
      const surround=[[a,y],[b,y],[b,top],[a,top]];
      const clear=[[l,y+.17],[r,y+.17],[r,top-.17],[l,top-.17]];
      for(let j=0;j<4;j++){
        const k=(j+1)%4;
        w.batch.quad(m.recess,w.point(...surround[j],0),w.point(...surround[k],0),
          w.point(...clear[k],-.20),w.point(...clear[j],-.20));
      }
    }
    w.panel(m.sky,l,r,7.98,10.05,-.20);
    for(const u of [l,l+.51,r-.55,r-.04])w.panel(m.pale,u,u+.04,7.98,10.05,-.165);
    for(let i=0;i<=4;i++){
      const y=7.98+i*.505;
      w.panel(m.pale,l,r,y,y+.05,-.16);
    }
    // Three facets, with a projecting metal apron and head. The back
    // corners meet the throat of the splayed opening.
    const edges=[[l,-.20],[l+.53,.47],[r-.53,.47],[r,-.20]];
    for(let j=1;j<edges.length;j++){
      const [u,d]=edges[j-1],[v,e]=edges[j];
      const pane=(mat,lo,hi,offset=0)=>w.batch.quad(mat,w.point(u,lo,d+offset),w.point(v,lo,e+offset),
        w.point(v,hi,e+offset),w.point(u,hi,d+offset));
      pane(m.pale,4.73,5.06);
      pane(m.glass,5.06,7.09);
      pane(m.pale,7.09,7.35);
      for(let i=0;i<=4;i++){
        const y=5.06+i*.495;
        pane(m.metal,y,y+.05,.014);
      }
    }
    for(const [u,d] of edges)w.box(m.pale,u-.033,u+.033,4.74,7.34,d-.022,d+.038);
    for(const y of [4.73,7.35])w.batch.quad(m.sill,...edges.map(([u,d])=>w.point(u,y,d)));
  }
  for(const y of [12.74,13.13,13.52])w.panel(m.loft,0,L,y,y+.09,.007);
  w.box(m.trim,0,L,15.22,gymHeight-.13,-.55,.085);
  for(const y of [15.26,15.48,gymHeight-.28])w.box(m.pale,0,L,y,y+.09,.07,.15);
  w.box(m.trim,0,L,gymHeight-.13,gymHeight,-.56,.24);
}

export function buildSteuartRow(batch,parent,byId,footprint,sides,wall,solid,materials){
  const brick=masonry(solid,['#b57354','#b66d53','#ac6348','#ba795d','#b67254'],'#ae9385',.22,.076);
  brick.color.set('#e6e0df');brick.emissiveIntensity=.60;
  const red=brick.clone(),rose=brick.clone();
  red.color.set('#d1b2b4');red.emissiveIntensity=.52;
  rose.color.set('#c2c7d8');
  rose.emissive.set('#95868e');
  rose.emissiveIntensity=.53;
  const m={brick,red,rose,metal:solid('#354042'),pale:solid('#aaa99f'),plaster:solid('#dcd9cd'),
    green:solid('#2b514a'),patina:solid('#597970'),sill:solid('#85786b'),trim:materials.trim,
    lining:solid('#8c8075'),roof:solid('#827d74'),paving:solid('#686660'),
    glass:materials.clearGlass,darkGlass:materials.glass,sky:materials.blueGlass};
  // Street-only material set. The bay elevations retain their waterfront views.
  // The capture looks from the shopfronts toward the opposite row of trees.
  const probe=new RoomReflectionProbe(new URL('./textures/steuart-row-probe.webp',import.meta.url).href,{
    origin:[-152,-101.81],axis:[1,0],min:[-72,-.08,-2.5],max:[72,44,24],capture:[0,3.3,-2.35],
  });
  const pane=(color,strength,normalWeight)=>probe.apply(solid(color,.34),{strength,normalWeight,blur:.55});
  const loftBrick=masonry(solid,['#975945','#92513d','#965448','#a4634c','#a66559'],'#af9284',.22,.076);
  loftBrick.emissiveIntensity=.49;
  const render=masonry(solid,['#c3b59e','#cabda7','#c5b8a4'],'#bdb29f',.91,.42);
  render.emissiveIntensity=.68;
  const ochre=brick.clone();
  ochre.color.set('#e2e6c7');
  ochre.emissive.set('#b5b4a8');
  const placeBrick=masonry(solid,['#a65341','#98483c','#944536','#aa5749','#94473b'],'#aa8271',.21,.071);
  placeBrick.emissiveIntensity=.36;
  const street={...m,brick:ochre,place:placeBrick,blue:pane('#174492',.42,.65),
    tint:pane('#305457',.74,.52),loft:loftBrick,
    smoke:pane('#202b30',.55,.42),sandstone:solid('#d8c39f'),glass:pane('#293538',.68,.57),
    darkGlass:pane('#191d20',.53,.46),sky:pane('#36484c',.75,.66)};
  // One glass batch for the four faces opposite the pier. Approximate
  // the Agriculture Building across the tracks as a reflection volume.
  const panes=new CurtainWallGlazing([{min:{x:-251,z:-250},max:{x:-192,z:-201,y:13}}],{waterLevel:-2.2});
  const ashlar=render.clone(), recess=loftBrick.clone();
  ashlar.emissive.set('#b7b4a8');
  ashlar.emissiveIntensity=.92;
  recess.color.set('#ac9991');
  recess.emissiveIntensity=.27;
  const bay={...m,panes,loft:loftBrick,recess,ashlar,inset:render,plaster:solid('#dfdcd4'),trim:solid('#efeee4')};
  // Continue the stone module of the adjoining hotel in a deeper rose.
  const granite=solid('#c89283',.56);
  granite.map=new THREE.TextureLoader().load(new URL('./textures/ferry-west-stone.webp',import.meta.url).href);
  granite.map.colorSpace=THREE.SRGBColorSpace;
  granite.map.wrapS=granite.map.wrapT=THREE.RepeatWrapping;
  granite.map.repeat.set(1/5.85,1/3.24);
  granite.map.anisotropy=4;
  granite.userData=render.userData;
  granite.emissive.set('#4e3838');
  const sideStone=render.clone();
  sideStone.emissive.set('#716556');
  bay.trim.emissive.set('#a6a9a8');
  bay.plaster.emissive.set('#96958b');
  for(const id of steuartParcels){
    const parcel=byId.get(id);
    if(!parcel)continue;
    const ring=footprint(parcel),walls=sides(batch,ring);
    const front=walls.find(w=>w.tx>.94&&w.length>12);
    const rear=walls.find(w=>w.tx<-.94&&w.length>12);
    const height=id===club?10.42:id===gym?gymHeight:parcel.h;
    const mat=id===club?m.plaster:id===gym?rose:id===offices?brick:red;
    // The mapped height includes the ridge cap. Keep the original
    // Steuart parapet and set the roof deck below it on this through lot.
    const eave=id===place?height-gableRise-flashing:height;
    batch.floor(m.roof,ring,eave);
    for(const w of walls){
      if(w===front)continue;
      if(w===rear){
        if(id===club)clubRoof(batch,front,rear,wall,bay,street);
        else if(id===offices)bayOffice(w,bay,height);
        else if(id===place)bayGable(w,bay,eave);
        else if(id===loft)bayLoft(w,bay,height);
        else lowFront(w,m,height);
      }else{
        // Don't populate the short returns in the mapped bay-side jog.
        // Only the long north wall clears the neighbouring roof.
        if(id===place && w.tz<-.9){
          // Exposed party wall above the loft. Return the upper
          // metal bands to the back of the pitched roof.
          w.panel(mat,0,w.length,-.18,10.8,-.045);
          w.panel(sideStone,0,w.length-.8,10.8,eave,-.045);
          w.panel(placeBrick,w.length-.8,w.length,10.8,eave,-.045);
          const pitch=(eave-1.05-5.28)/5;
          for(const u of [4.4,10.2,16,21.8,27.6,33.4,39.2])
            w.box(bay.ashlar,w.length-u,w.length-u+.54,10.8,eave,-.08,.06);
          for(const y of [5.28+4*pitch-.45,eave-.32]){
            w.box(m.green,0,w.length,y,y+.21,-.12,.13);
            w.box(m.patina,0,w.length,y+.21,y+.29,-.12,.18);
          }
        }else if(id===offices && w.tz>.9 && w.length>35){
          // Keep the exposed party wall unlettered. The brick turns
          // back from the street before meeting the rendered wall.
          w.panel(render,0,w.length-1.12,-.18,eave,-.045);
          w.panel(ochre,w.length-1.12,w.length,-.18,eave,-.045);
          w.box(m.sill,0,w.length-4.2,eave-.27,eave,-.18,.08);
          for(let i=0;i<4;i++){
            const a=4.3+i*7.7;
            glazing(w,m,a,a+2.6,19.93,21.68,2,.026,m.pale,0);
          }
        }else if(id===offices && w.tz<-.9 && w.length>35){
          // The party wall rises above the flat shoulder of the gable.
          w.panel(sideStone,0,w.length,-.18,eave,-.045);
          w.box(m.metal,0,w.length,eave-.14,eave,-.28,.055);
        }else w.panel(id===offices?m.plaster:mat,0,w.length,-.18,eave,-.045);
      }
    }
    if(id===club)clubFront(front,street);
    if(id===offices)ochreOffice(front,street,height);
    if(id===place)brickOffice(front,street,eave);
    if(id===loft)loftFront(front,street,height);
    if(id===gym)gymFront(front,{...street,granite,recess,door:solid('#804331',.57)});
  }
  panes.finish(parent,'Pier 14 facing glass');
  batch.finish(parent,'Steuart waterfront row');
}
