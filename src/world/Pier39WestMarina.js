// Public west promenade beside Building I and below Building G. Footprints,
// gate and slip centerlines are from OpenStreetMap. Roof breaks and finger
// widths are estimated from Esri World Imagery. Heights are approximate.
import {finishPierTimber, turned} from './WaterfrontFixtures.js';

const buildingI=[[86.13,-15.45],[74.02,-15.41],[74.05,-3.21],[76.35,-3.22],[76.35,-.21],[86.17,-.25]];
const columns=[19.0,24.60,30.20,35.80,41.40];
const postDepth=u=>-20.87+.010*(u-17.56);
export function addWestMarinaObstacles(block){
  for(const u of columns){
    const d=postDepth(u);
    block('West arcade column',u-.14,d-.14,u+.14,d+.14);
  }
}

export function buildWestMarina(batch,front,point,wall,solid,glass,timber,mesh,boards){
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

  // J Dock is visible from the public path. Its floating fingers meet a
  // central spine below the fixed pier. The approach ends at the gate.
  const deck=solid('#b5b5a6'),rubber=solid('#575d56'),zinc=solid('#a4aaa7');
  function pontoon(a,b,half){
    const edge=wall(point(...a),point(...b));
    edge.box(rubber,0,edge.length,-1.61,-1.22,-half,half);
    edge.box(deck,0,edge.length,-1.23,-1.13,-half+.025,half-.025);
  }
  pontoon([53.51,-24.10],[53.93,-84.65],.83);
  const fingers=[
    [53.55,-29.66,72.58,-29.35],[53.60,-37.46,72.54,-37.45],[53.64,-44.46,72.64,-44.74],
    [53.70,-52.10,72.63,-52.14],[53.75,-59.79,72.84,-60.08],[53.81,-67.09,72.66,-67.43],
    [53.54,-27.89,36.79,-28.21],[53.57,-35.23,36.17,-35.76],[53.62,-42.26,36.45,-42.31],
    [53.69,-49.72,36.22,-49.95],[53.72,-56.58,36.26,-56.67],[53.77,-63.52,36.78,-64.03]
  ];
  for(const [u,d,endU,endD] of fingers){
    pontoon([u,d],[endU,endD],.49);
    const [x,z]=point(endU,endD);
    turned(batch,rubber,x,z,[[-2.0,.14],[-.37,.14],[-.32,.10]],10);
  }
  const entry=wall(point(54.04,-20.68),point(53.51,-24.10));
  entry.box(deck,0,entry.length,-.25,.07,-.80,.80);
  for(const side of [-.80,.80]){
    entry.box(zinc,0,entry.length,1.12,1.18,side-.04,side+.04);
    entry.box(zinc,entry.length-.075,entry.length+.075,.08,1.75,side-.06,side+.06);
  }
  const gate=wall(point(52.72,-23.98),point(54.30,-24.22));
  gate.panel(mesh,0,gate.length,.15,1.69);
  gate.box(zinc,0,gate.length,1.66,1.72,-.04,.04);
}
