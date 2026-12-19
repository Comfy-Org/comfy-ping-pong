// Surveyed gangways (OSM 780291077/78) and floating landings at Pier 41.
// Float freeboard, rail heights and vessel dimensions are photo estimates.
import {buildMarineTerminal} from './Pier41MarineTerminal.js';
import {buildSkyStarWheel} from './SkyStarWheel.js';
import {beam,turned} from './WaterfrontFixtures.js';
import {facadeLettering} from './FacadeLettering.js';

export const ferryGates=[
  {number:3,ends:[[-76.79,-95.08],[-78.29,-92.98]],head:[-77.64,-93.91],toe:[-58.67,-97.25],
    float:[[-58.16,-94.31],[-40.03,-97.52],[-41.09,-103.50],[-59.21,-100.32]]},
  {number:4,ends:[[-90.79,-75.07],[-91.83,-73.56]],head:[-91.31,-74.32],toe:[-82.17,-68.03],
    float:[[-81.19,-62.43],[-62.26,-65.72],[-63.30,-71.72],[-82.22,-68.42]]}
];

function excursionFerry(batch,frame,m,length,width){
  const water=-2.20;
  const at=(u,h,d)=>frame.point(u*length,water+h,d*width);
  const quad=(mat,...pts)=>batch.quad(mat,...pts.map(p=>at(...p)));
  const bar=(a,b,r)=>beam(batch,m.white,at(...a),at(...b),r);
  const sections=[[-.50,.38,1.54],[-.46,.485,1.54],[-.30,.50,1.56],[.21,.50,1.62],
    [.34,.435,1.69],[.435,.275,1.80],[.50,.012,1.96]];
  for(let i=1;i<sections.length;i++){
    const [a,w,h]=sections[i-1],[b,v,k]=sections[i];
    for(const sign of [-1,1]){
      const band=(mat,bottom,top,lowWidth,topWidth)=>quad(mat,[a,h+bottom,sign*w*lowWidth],
        [b,k+bottom,sign*v*lowWidth],[b,k+top,sign*v*topWidth],[a,h+top,sign*w*topWidth]);
      band(m.navy,-2,-.42,.78,1);
      band(m.gold,-.42,0,1,1.015);
    }
    quad(m.deck,[a,h,-w],[a,h,w],[b,k,v],[b,k,-v]);
  }
  for(const [mat,lo,hi,wl,wh] of [[m.navy,-.46,1.12,.30,.38],[m.gold,1.12,1.54,.38,.386]]){
    quad(mat,[-.5,lo,-wl],[-.5,lo,wl],[-.5,hi,wh],[-.5,hi,-wh]);
  }
  // Each cabin narrows towards the roof. Window corners share the cabin's
  // slope, including the wraparound windshield on the forward face.
  function cabin(stern,bow,topStern,topBow,low,high,lowW,topW,windows){
    const atCabin=(s,t,side)=>{
      const base=stern+(bow-stern)*s,roof=topStern+(topBow-topStern)*s;
      return [base+(roof-base)*t,low+(high-low)*t,side*(lowW+(topW-lowW)*t)];
    };
    for(const side of [-1,1]){
      quad(m.white,atCabin(0,0,side),atCabin(1,0,side),atCabin(1,1,side),atCabin(0,1,side));
      for(let j=0;j<windows;j++){
        const a=(j+.075)/windows,b=(j+.925)/windows;
        quad(m.glass,atCabin(a,.34,side*1.004),atCabin(b,.34,side*1.004),
          atCabin(b,.89,side*1.004),atCabin(a,.89,side*1.004));
      }
    }
    for(const end of [0,1]){
      quad(m.white,atCabin(end,0,-1),atCabin(end,0,1),atCabin(end,1,1),atCabin(end,1,-1));
      const outside=end===1?1.003:-.003;
      for(const [left,right] of [[-.92,-.34],[-.29,.29],[.34,.92]]){
        quad(m.glass,atCabin(outside,.37,left),atCabin(outside,.37,right),atCabin(outside,.89,right),atCabin(outside,.89,left));
      }
    }
    frame.box(m.white,topStern*length-.13,topBow*length+.13,water+high,water+high+.12,-topW*width-.17,topW*width+.17);
  }
  cabin(-.46,.35,-.44,.30,1.53,3.38,.455,.423,11);
  cabin(-.31,.28,-.28,.22,3.50,5.29,.414,.365,9);
  cabin(.013,.218,.035,.186,5.41,7.0,.32,.272,4);
  for(const [aft,fore,h,deckWidth] of [[-.439,-.31,3.50,.422],[-.283,.012,5.41,.364]]){
    for(const side of [-deckWidth,deckWidth]){
      for(let i=0;i<=4;i++){const u=aft+(fore-aft)*i/4;bar([u,h,side],[u,h+.88,side],.047);}
      for(const lift of [.41,.86])bar([aft,h+lift,side],[fore,h+lift,side],.052);
    }
    for(const lift of [.41,.86])bar([aft,h+lift,-deckWidth],[aft,h+lift,deckWidth],.052);
  }
  for(const u of [-.245,-.18,-.115,-.05])
    frame.box(m.deck,u*length,(u+.022)*length,water+5.76,water+5.85,-.22*width,.22*width);
  bar([.084,7.08,0],[.084,8.34,0],.084);
  bar([.084,7.88,-.10],[.084,7.88,.10],.07);
}

export function buildFerryLanding(batch,parent,point,wall,solid,mesh,glass){
  const m={white:solid('#f4f1e7'),navy:solid('#1d345a'),gold:solid('#efb919'),
    glass:solid('#334e60'),deck:solid('#a7aaa4')};
  m.white.emissive.set('#555650');
  m.gold.emissive.set('#6d530a');
  buildTerminalQuay(batch,point,wall,solid);
  buildMarineTerminal(batch,parent,point,wall,solid,glass);
  buildSkyStarWheel(batch,point,wall,solid);
  const metal=solid('#a9afb0'),rubber=solid('#404847'),planks=solid('#8f8171');
  for(const gate of ferryGates){
    const ring=gate.float.map(p=>point(...p));
    batch.floor(planks,ring,-1.13);
    for(let i=0;i<ring.length;i++){
      const edge=wall(ring[i],ring[(i+1)%ring.length]);
      edge.box(rubber,0,edge.length,-1.86,-1.13,-.05,.05);
    }
    for(const corner of [0,2]){
      const [x,z]=ring[corner];
      turned(batch,rubber,x,z,[[-2.29,.22],[-.14,.22],[-.04,.18]],12);
    }
    const ramp=wall(point(...gate.head),point(...gate.toe)),n=ramp.length;
    const height=t=>.088-1.218*t;
    const at=(t,off,d)=>ramp.point(n*t,height(t)+off,d);
    batch.quad(m.deck,at(0,0,-.75),at(1,0,-.75),at(1,0,.75),at(0,0,.75));
    for(const side of [-.76,.76]){
      const bays=Math.ceil(n/2.15);
      for(const h of [-.07,.53,1.02])beam(batch,metal,at(0,h,side),at(1,h,side),h<0?.15:.065);
      for(let j=0;j<=bays;j++)beam(batch,metal,at(j/bays,0,side),at(j/bays,1.02,side),.06);
    }
    const face=wall(point(...gate.ends[0]),point(...gate.ends[1]));
    const len=face.length;
    face.panel(mesh,0,len,.12,1.62);
    for(const u of [0,len])face.box(metal,u-.06,u+.06,.08,1.73,-.06,.06);
    face.box(metal,0,len,1.60,1.67,-.045,.045);
    face.box(m.navy,.14,len-.14,1.01,1.47,-.054,.054);
    const inward=wall(point(...gate.ends[1]),point(...gate.ends[0]));
    for(const side of [face,inward])
      facadeLettering(parent,side,'GATE '+gate.number,len/2,1.24,.06,len-.43,.30,'#ffffff','Arial, sans-serif');
  }
  for(const [u,d,length,width] of [[-49.7,-91.65,25.6,6.94],[-52.5,-106.5,26.1,7.12]]){
    const frame=wall(point(u,d),point(u-.985,d+.172));
    excursionFerry(batch,frame,m,length,width);
  }
}

// Fixed wharf and pile-supported trestle around the terminal.
function buildTerminalQuay(batch,point,wall,solid){
  const stone=solid('#aca99d'),wood=solid('#675649');
  const forecourt=[[-65,-129.5],[-58.34,-131.3],[-20.3,-136.9],[4.5,-140.65],[6.05,-134],
    [0,-131.2],[.5,-125.94],[7.32,-127.0],[8.38,-120.68],[16.74,-126.18],[14.45,-137.56],
    [8.69,-136.58],[6.76,-147.47],[9.03,-150.53],[8.01,-156.35],[4.78,-158.55],[1.25,-178.86],
    [3.76,-182.78],[2.64,-187.92],[-.36,-190.08],[-2.33,-200.72],[-.4,-211],[-60,-211],[-82,-168]];
  batch.floor(stone,forecourt.map(p=>point(...p)),.060);
  const trestle=[[158.76,-162.05],[161.29,-146.24],[9.02,-121.79],[8.05,-127.89],
    [1.34,-126.82],[-.27,-136.73],[15.02,-139.19],[16.93,-127.17],[50.95,-132.63],
    [49.26,-143.15],[62.53,-145.29],[64.17,-135.01],[96.59,-140.22],[94.94,-150.53],
    [108.60,-152.72],[110.08,-143.39],[138.89,-148.02],[137.20,-158.59]];
  batch.floor(stone,trestle.map(p=>point(...p)),.085);
  for(let i=0;i<trestle.length;i++){
    const edge=wall(point(...trestle[i]),point(...trestle[(i+1)%trestle.length]));
    edge.box(wood,0,edge.length,-.59,.08,-.12,.12);
    const count=Math.ceil(edge.length/3.6);
    for(let j=0;j<count;j++){
      const u=edge.length*j/count;
      edge.box(wood,u-.16,u+.16,-2.33,.35,-.15,.15);
    }
  }
}
