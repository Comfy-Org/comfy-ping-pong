// Public west promenade beside Building I and below Building G. Footprints,
// gate and slip centerlines are from OpenStreetMap. Roof breaks and finger
// widths are estimated from Esri World Imagery. Heights are approximate.
import {beam, bikeHoop, finishPierTimber, turned} from './WaterfrontFixtures.js';

import {pier39Courses} from './Pier39WestEntrance.js';
import {buildBayVoyager} from './BayVoyager.js';
import {facadeLettering} from './FacadeLettering.js';

// From the shore-side corners around each gate to its pier-side corner.
// These four points drive the movement edge, gate frame and rendered deck.
export const marinaGates={
  I:[[-4.15,-21.32],[-4.62,-24.11],[-3.02,-24.37],[-2.51,-21.31]],
  J:[[53.19,-20.70],[52.68,-24.06],[54.32,-24.31],[54.86,-20.67]]
};

const buildingI=[[86.13,-15.45],[74.02,-15.41],[74.05,-3.21],[76.35,-3.22],[76.35,-.21],[86.17,-.25]];
const columns=[19.0,24.60,30.20,35.80,41.40];
const postDepth=u=>-20.87+.010*(u-17.56);
export function addWestMarinaObstacles(block){
  block('I Dock bicycle stand',-3.67,-15.97,-2.79,-15.87,.05);
  for(const u of [-17.95,-12.35,-6.75,-2.20])block('Building E gallery post',u-.13,-20.97,u+.13,-20.71);
  for(const u of columns){
    const d=postDepth(u);
    block('West arcade column',u-.14,d-.14,u+.14,d+.14);
  }
}

// G bridges the west walk before stepping back at J Dock. The aerial
// gives the roof breaks, but heights and service openings are estimates.
function marinaFrontage(batch,front,point,wall,solid,glass,timber,trim){
  const shingles=pier39Courses(solid,front,true);
  const siding=pier39Courses(solid,front,false,true);
  siding.color.set('#c9ad8b');siding.emissive.set('#96785d');
  const slate=solid('#435456'),reveal=solid('#403935'),beamWood=solid('#785742');
  const edge=(a,b)=>wall(point(...a),point(...b));
  const p=(u,y,d)=>front.point(u,y,d);

  // The two pitches meet on a short ridge where the gallery turns
  // towards the shore. Carry the hip and the rakes down to the fascia.
  function roof(a,b,out,back,h,rise,hip=0){
    const mid=(out+back)/2,top=h+rise;
    const left=p(a+hip,top,mid),right=p(b,top,mid);
    for(const d of [out,back]){
      batch.quad(shingles,p(a,h,d),p(b,h,d),right,left);
      front.box(trim,a,b,h-.19,h,d-.07,d+.07);
    }
    // Close the soffit beneath the straight eave where the wall tapers.
    front.box(reveal,a,b,h-.185,h-.115,out,back);
    front.box(slate,a+hip,b,top-.045,top+.045,mid-.11,mid+.11);
    for(const u of [a,b]){
      if(hip && u===a){
        batch.triangle(shingles,p(a,h,out),left,p(a,h,back));
        front.box(trim,a-.06,a+.06,h-.19,h,out,back);
      }else{
        batch.triangle(siding,p(u,h,out),p(u,top,mid),p(u,h,back));
        front.box(trim,u-.032,u+.032,h-.19,h,out,back);
        for(const d of [out,back]){
          const x=u+(u===a?-.035:.035);
          batch.quad(trim,p(x,h,d),p(x,top,mid),p(x,top-.17,mid),p(x,h-.17,d));
        }
      }
    }
  }
  roof(17.43,42.70,-21.16,-13.16,7.08,1.72,3.65);
  roof(42.70,70.55,-16.16,-5.37,7.08,1.93);
  roof(74.02,86.17,-15.46,-3.21,6.83,1.93);
  roof(76.35,86.17,-3.21,-.21,6.83,.68);

  // Leave openings in the lap siding. The glass and paired service
  // doors sit behind the jambs, even at the narrow end of the walk.
  // A service run uses W for high windows, D for doors and - for siding.
  function row(w,count,low,high,sill,head,pattern='W',lights=3){
    const depth=low>3?0:.055;
    const span=w.length/count;
    for(let i=0;i<count;i++){
      const type=pattern[i%pattern.length],a=i*span,b=a+span;
      const door=type==='D',pad=door?(span-1.98)/2:span*.095;
      const l=a+pad,r=b-pad,bottom=door ? .09 : sill,top=door?2.64:head;
      if(type==='-'){
        w.panel(siding,a,b,low,high,depth);
        continue;
      }
      w.panel(siding,a,l,low,high,depth);
      w.panel(siding,r,b,low,high,depth);
      w.panel(siding,l,r,top,high,depth);
      if(bottom>low)w.panel(siding,l,r,low,bottom,depth);
      const frame=low>3?trim:beamWood;
      const start=low>3 ? -.07 : .006;
      w.box(frame,l,r,bottom,bottom+.10,start,.21);
      w.box(frame,l,r,top-.12,top,start,.21);
      for(const x of [l,r-.095])w.box(frame,x,x+.095,bottom+.10,top-.12,start,.21);
      const lightBase=door?1.28:bottom+.10;
      if(door){
        w.panel(slate,l+.095,r-.095,bottom+.10,top-.12,.21);
        w.box(beamWood,l+.095,r-.095,1.13,lightBase,.10,.20);
      }
      w.panel(glass,l+.095,r-.095,lightBase,top-.12,.18);
      const panes=door?2:lights;
      for(let j=1;j<panes;j++){
        const x=l+(r-l)*j/panes;
        w.box(frame,x-.034,x+.034,bottom+.10,top-.12,.075,.18);
      }
      if(high>6)w.box(frame,l+.095,r-.095,top-.59,top-.52,.06,.16);
    }
  }
  function dining(w,n,h=6.95,sill=4.04){
    row(w,n,3.53,h,sill,h-.46);
    w.box(beamWood,0,w.length,3.36,3.67,-.10,.05);
    w.box(trim,0,w.length,3.67,3.76,-.13,.02);
    w.box(reveal,0,w.length,h-.30,h-.04,-.14,.05);
    w.box(trim,0,w.length,h-.11,h+.06,-.24,.12);
  }
  function services(w,pattern){
    row(w,pattern.length,.08,3.53,1.59,2.72,pattern,4);
    const span=w.length/pattern.length;
    for(let i=0;i<pattern.length;i++){
      if(pattern[i]!=='D')w.box(slate,i*span,(i+1)*span,.065,.35,.005,.08);
      w.box(beamWood,i*span,i*span+.13,.09,3.40,.012,.14);
    }
    w.box(beamWood,0,w.length,3.06,3.31,.009,.12);
  }

  const gallery=edge([17.56,-21.16],[42.66,-20.91]);
  dining(gallery,8);
  dining(edge([17.43,-13.18],[17.56,-21.16]),3);
  dining(edge([42.66,-20.91],[42.70,-16.16]),2);
  edge([17.43,-13.18],[17.45,-15.78]).panel(siding,0,2.60,.06,3.53);
  services(edge([17.45,-15.78],[42.70,-15.77]),'W-DWW-DW');
  front.box(beamWood,42.70,42.83,.06,3.53,-16.16,-15.76);
  // Soffit follows the angled edge above the existing five posts.
  batch.floor(reveal,[[17.45,-15.78],[17.56,-21.16],[42.66,-20.91],[42.70,-15.77]]
    .map(([u,d])=>point(u,d)),3.49);
  gallery.box(timber,0,gallery.length,3.14,3.38,.06,.46);
  for(const u of columns){
    const d=postDepth(u);
    front.box(timber,u-.14,u+.14,.08,3.37,d-.14,d+.14);
    front.box(beamWood,u-.13,u+.13,3.01,3.49,d,-15.76);
    for(const x of [u-1.35,u+1.25])front.box(beamWood,x-.06,x+.06,3.32,3.49,d,-15.76);
  }

  const north=edge([42.70,-16.16],[70.55,-16.07]);
  dining(north,9);
  services(north,'W-DWW-WD-');
  const end=edge([70.55,-16.07],[70.52,-5.38]);
  end.panel(siding,0,end.length,.055,6.95);
  end.box(beamWood,0,end.length,3.36,3.67,-.02,.07);
  // Screen the service recess between G and I behind the walk line.
  const recess=edge([70.55,-16.07],[74.02,-15.41]);
  recess.box(reveal,0,recess.length,.055,3.18,.66,.74);
  for(const x of [0,recess.length-.14])recess.box(beamWood,x,x+.14,.055,3.12,.02,.70);
  for(let j=0;j<16;j++)recess.box(slate,.05,recess.length-.05,.17+j*.18,.30+j*.18,.52,.67);
  recess.box(beamWood,0,recess.length,3.12,3.35,.04,.76);
  recess.box(slate,0,recess.length,.05,.088,0,.67);

  const west=edge(buildingI[1],buildingI[0]);
  dining(west,4,6.70,4.21);
  services(west,'-DWW');
  for(let i=1;i<buildingI.length;i++){
    const side=edge(buildingI[i],buildingI[(i+1)%buildingI.length]);
    side.panel(siding,0,side.length,.055,6.71);
    side.box(beamWood,0,side.length,3.36,3.67,-.02,.07);
  }
}

export function buildWestMarina(batch,parent,front,point,wall,solid,glass,timber,mesh,boards){
  const board=solid('#93816b'),fascia=solid('#ded5be');
  finishPierTimber(front,board);
  // Subdeck fills the gaps behind the shop shells, below the walkable paving.
  batch.floor(boards,[[15,-15.6],[43,-15.7],[70.5,-16.05],[86.2,-15.43],
    [91.9,-15.63],[91.9,10],[15,10]].map(([u,d])=>point(u,d)),.055);
  marinaFrontage(batch,front,point,wall,solid,glass,timber,fascia);

  // Concrete floating docks have timber rub rails and joints between sections.
  const deck=solid('#b5b5a6'),rubber=solid('#575d56'),zinc=solid('#a4aaa7');
  function pontoon(a,b,half){
    const edge=wall(point(...a),point(...b));
    edge.box(rubber,0,edge.length,-1.61,-1.22,-half,half);
    edge.box(deck,0,edge.length,-1.23,-1.13,-half+.025,half-.025);
    for(const side of [-half,half])edge.box(board,0,edge.length,-1.43,-1.34,side-.055,side+.055);
    const sections=Math.ceil(edge.length/3.25);
    for(let i=1;i<sections;i++){
      const u=i*edge.length/sections;
      edge.box(rubber,u-.013,u+.013,-1.133,-1.125,-half+.04,half-.04);
    }
  }
  const iFingers=[
    [-3.88,-29.66,-20.73,-29.49],[-3.94,-35.53,-17.57,-35.49],[-4.02,-41.71,-17.57,-41.78],
    [-4.09,-48.18,-17.86,-48.09],[-4.16,-54.37,-17.59,-54.60],[-4.21,-60.65,-18.01,-60.88],
    [-4.29,-67.05,-17.82,-67.06],[-3.91,-31.96,12.53,-31.92],[-3.99,-38.83,12.44,-38.49],
    [-4.06,-45.8,12.30,-45.82],[-4.15,-52.74,12.37,-52.51],[-4.22,-59.78,12.12,-59.56],
    [-4.29,-67.05,12.02,-67.04]
  ];
  pontoon([-3.82,-24.24],[-4.29,-67.05],.84);
  pontoon([53.51,-24.10],[53.93,-84.65],.83);
  const fingers=[
    [53.55,-29.66,72.58,-29.35],[53.60,-37.46,72.54,-37.45],[53.64,-44.46,72.64,-44.74],
    [53.70,-52.10,72.63,-52.14],[53.75,-59.79,72.84,-60.08],[53.81,-67.09,72.66,-67.43],
    [53.54,-27.89,36.79,-28.21],[53.57,-35.23,36.17,-35.76],[53.62,-42.26,36.45,-42.31],
    [53.69,-49.72,36.22,-49.95],[53.72,-56.58,36.26,-56.67],[53.77,-63.52,36.78,-64.03]
  ];
  for(const [u,d,endU,endD] of [...fingers,...iFingers]){
    pontoon([u,d],[endU,endD],.49);
    const [x,z]=point(endU,endD);
    turned(batch,rubber,x,z,[[-2.0,.14],[-.37,.14],[-.32,.10]],10);
  }
  for(const [letter,corners] of Object.entries(marinaGates)){
    const [nearL,farL,farR,nearR]=corners;
    const midpoint=(a,b)=>point((a[0]+b[0])/2,(a[1]+b[1])/2);
    const entry=wall(midpoint(nearL,nearR),midpoint(farL,farR));
    entry.box(deck,0,entry.length,-.25,.07,-.80,.80);
    for(const side of [-.80,.80]){
      entry.box(zinc,0,entry.length,1.12,1.18,side-.04,side+.04);
      entry.box(zinc,entry.length-.075,entry.length+.075,.08,1.75,side-.06,side+.06);
    }
    const gate=wall(point(...farL),point(...farR));
    gate.panel(mesh,0,gate.length,.15,1.69);
    gate.box(zinc,0,gate.length,1.66,1.72,-.04,.04);
    gate.box(rubber,.32,gate.length-.32,1.15,1.45,-.04,.05);
    facadeLettering(parent,gate,'GATE '+letter,gate.length/2,1.30,.056,.84,.20,'#faf4dd','Arial, sans-serif');
  }

  // Building E spans the promenade. Its ground-floor west wall sits back
  // under the upper floor, leaving a continuous aisle to the gate.
  batch.floor(boards,[[-26.23,-15.10],[-18.80,-15.28],[-1.54,-15.28],[.03,-15.68],[15,-15.64],[15,0],[-26.23,0]].map(([u,d])=>point(u,d)),.052);
  // The upper bay and its soffit use Building E's footprint. This
  // recessed lower wall follows the ground-level promenade boundary.
  const lining=pier39Courses(solid,front,false);
  lining.color.set('#98816f');lining.emissive.set('#56483d');
  front.box(lining,-18.80,-1.54,.048,3.53,-15.22,-15.13);
  front.box(timber,-18.80,-1.54,.06,.33,-15.27,-15.19);
  front.box(fascia,-18.80,-1.54,2.92,3.13,-15.27,-15.19);
  for(let i=0;i<=8;i++){
    const u=-18.74+17.14*i/8;
    front.box(timber,u-.06,u+.06,.32,3.32,-15.27,-15.2);
  }
  front.box(timber,-18.8,-1.54,3.32,3.53,-21.40,-15.13);
  for(const u of [-17.95,-12.35,-6.75,-2.20]){
    front.box(timber,u-.13,u+.13,.083,3.37,-20.97,-20.71);
    front.box(fascia,u-.10,u+.10,3.15,3.34,-20.84,-15.16);
  }
  bikeHoop(batch,wall(point(-3.23,-15.92),point(-2.23,-15.92)),zinc);
  // West face of Building F and its timber gallery, as seen from the basin.
  const face=wall(point(.03,-15.70),point(14.52,-15.66));
  face.box(fascia,0,face.length,3.65,6.91,-.12,.04);
  for(let i=0;i<9;i++){
    const a=i*face.length/9,b=(i+1)*face.length/9;
    face.panel(glass,a+.16,b-.12,4.20,6.51,-.13);
    face.box(board,a+.16,b-.12,6.12,6.18,-.16,.0);
    face.box(timber,a+.06,a+.18,.08,3.36,-.17,.03);
    face.panel(glass,a+.21,b-.15,.65,2.85,-.09);
  }
  face.box(timber,0,face.length,3.32,3.56,-.76,.06);
  for(let u=-25.2;u<18;u+=3.1){
    const [x,z]=point(u,-21.25+.005*(u+3.33));
    turned(batch,timber,x,z,[[-2.40,.14],[-.86,.16],[-.27,.17]],12);
  }
  const boatCenter=[-12.65,-31.76];
  const boatFrame=wall(point(...boatCenter),point(boatCenter[0]+1,boatCenter[1]));
  const reverseFrame=wall(point(...boatCenter),point(boatCenter[0]-1,boatCenter[1]));
  buildBayVoyager(batch,parent,boatFrame,reverseFrame,solid,glass);
  for(const u of [-3.65,3.55]){
    const dockEnd=u+Math.sign(u)*.42;
    beam(batch,rubber,boatFrame.point(u,-1.62,1.03),boatFrame.point(dockEnd,-1.12,2.16),.043);
  }
}
