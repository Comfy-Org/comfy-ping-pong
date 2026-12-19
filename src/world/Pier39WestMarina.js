// Public west promenade beside Building I and below Building G. Footprints,
// gate and slip centerlines are from OpenStreetMap. Roof breaks and finger
// widths are estimated from Esri World Imagery. Heights are approximate.
import {beam, bikeHoop, finishPierTimber, turned} from './WaterfrontFixtures.js';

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

export function buildWestMarina(batch,parent,front,point,wall,solid,glass,timber,mesh,boards){
  const board=solid('#93816b'),fascia=solid('#ded5be'),roof=solid('#495557');
  finishPierTimber(front,board);
  // Subdeck fills the gaps behind the shop shells, below the walkable paving.
  batch.floor(boards,[[15,-15.6],[43,-15.7],[70.5,-16.05],[86.2,-15.43],
    [91.9,-15.63],[91.9,10],[15,10]].map(([u,d])=>point(u,d)),.055);
  batch.floor(roof,buildingI.map(([u,d])=>point(u,d)),6.70);
  for(let i=0;i<buildingI.length;i++){
    const face=wall(point(...buildingI[i]),point(...buildingI[(i+1)%buildingI.length]));
    face.panel(board,0,face.length,.08,6.71);
  }
  // Two offset roof masses are visible above the marina frontage.
  function roofSpan(u0,u1,d0,d1,eave,rise){
    const ridge=(d0+d1)/2;
    for(const edge of [d0,d1]){
      batch.quad(roof,front.point(u0,eave,edge),front.point(u1,eave,edge),
        front.point(u1,eave+rise,ridge),front.point(u0,eave+rise,ridge));
    }
    for(const u of [u0,u1])batch.triangle(board,front.point(u,eave,d0),front.point(u,eave,d1),front.point(u,eave+rise,ridge));
  }
  roofSpan(74.01,86.18,-15.53,-3.13,6.70,1.05);
  roofSpan(76.34,86.18,-3.24,-.16,6.70,.42);
  roofSpan(42.72,70.52,-16.12,-5.38,6.95,1.28);
  roofSpan(17.54,42.67,-20.94,-13.17,6.95,.92);
  // Marina-facing windows above the covered walk. Spacing and sill heights
  // are estimated, with the openings inset behind projecting timber frames.
  for(const [a,b,d] of [[17.60,42.64,-21.06],[42.73,70.53,-16.21]]){
    const face=wall(point(a,d),point(b,d+.11));
    const bays=Math.round(face.length/3.2);
    face.panel(board,0,face.length,3.53,6.96,-.10);
    if(a>42)face.panel(board,0,face.length,.085,3.53,-.1);
    face.box(timber,0,face.length,3.46,3.62,-.20,.04);
    face.box(fascia,0,face.length,6.79,6.97,-.21,.07);
    for(let i=0;i<bays;i++){
      const left=i*face.length/bays+.18,right=(i+1)*face.length/bays-.18;
      face.box(fascia,left,right,4.12,6.26,-.16,-.08);
      face.panel(glass,left+.11,right-.11,4.24,6.12,-.17);
      face.box(board,(left+right)/2-.04,(left+right)/2+.04,4.21,6.16,-.19,-.08);
      if(a>42)face.box(timber,left-.12,left,.10,3.55,-.19,.02);
    }
  }
  const f=wall(point(74.02,-15.41),point(86.13,-15.45));
  f.box(fascia,0,f.length,6.55,6.73,-.18,.09);
  for(let i=0;i<4;i++){
    const a=f.length*i/4+.35,b=f.length*(i+1)/4-.35;
    f.box(fascia,a,b,4.24,5.77,-.085,.02);
    f.panel(glass,a+.09,b-.09,4.34,5.67,-.093);
    f.box(fascia,(a+b)/2-.034,(a+b)/2+.034,4.32,5.70,-.105,.008);
  }
  // The covered footway occupies the seaward strip of Building G.
  front.box(board,17.45,42.76,.055,3.53,-15.78,-15.64);
  front.box(board,42.70,42.78,.055,3.53,-16.24,-15.64);
  front.box(timber,17.55,42.72,3.32,3.53,-20.95,-15.66);
  for(const u of columns){
    const d=postDepth(u);
    front.box(timber,u-.14,u+.14,.08,3.37,d-.14,d+.14);
    front.box(board,u-.10,u+.10,3.16,3.33,d,-15.70);
  }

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
  // The window bay projects over the lower boardwalk, breaking the long
  // marina elevation into a center face and angled returns.
  const bay=[[-18.8,-21.71],[-12.9,-21.73],[-11.32,-22.95],[-6.64,-22.84],[-5.32,-21.38],[-1.56,-21.38]];
  for(let i=1;i<bay.length;i++){
    const side=wall(point(...bay[i-1]),point(...bay[i]));
    const end=side.length,count=Math.max(1,Math.round(end/1.12));
    side.box(board,0,end,3.50,6.90,-.096,.04);
    side.box(fascia,0,end,4.13,4.29,-.15,-.01);
    side.box(fascia,0,end,6.45,6.58,-.15,-.01);
    for(let j=0;j<count;j++){
      const left=j*end/count,right=(j+1)*end/count;
      side.panel(glass,left+.09,right-.09,4.29,6.44,-.116);
      side.box(fascia,left+.09,right-.09,6.01,6.08,-.155,-.09);
      side.box(fascia,left,left+.09,4.13,6.57,-.15,-.08);
    }
    const ridgeA=front.point(bay[i-1][0],7.91,-17.26),ridgeB=front.point(bay[i][0],7.91,-17.26);
    batch.quad(roof,side.point(0,6.93,-.12),side.point(end,6.93,-.12),ridgeB,ridgeA);
  }
  front.box(board,-18.80,-1.54,.048,3.53,-15.27,-15.13);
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
