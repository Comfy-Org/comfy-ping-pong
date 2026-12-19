// Broadway at the Embarcadero. Local metres from OSM ways 32016321 (building),
// 43008440 (shore), 196831110 / 196831122 (crossings) and 659132373 (promenade).
// Heights and trim follow Michael Rivera’s 2012 street photograph and the 2025
// SF Legacy Business application, pp. 10–13. The restaurant closed in 2025.
import * as THREE from 'three';
import { pierCoordinates, pierPoint as xy, reflectionBox } from './PierOne.js';
import { beam, parkBench, turned } from './WaterfrontFixtures.js';
import { allowFootprint } from './WalkableFootprint.js';
import { CurtainWallGlazing } from './CurtainWallGlazing.js';
import { facadeLettering } from './FacadeLettering.js';
import { makeCar } from './Cars.js';

const center=-340.295,frontV=3.32;
const footprint=[[-356.64,3.35],[-356.64,16.33],[-347.3,16.32],[-347.3,24.54],
  [-331.97,24.54],[-331.96,16.22],[-323.96,16.28],[-323.95,3.29]];
const shore=[[-262.69,14.65],[-317.84,15.5],[-317.87,19.25],[-329.19,19.54],
  [-329.03,24.54],[-331.7,25.9],[-334.19,26.79],[-336.82,27.35],[-336.76,28.18],
  [-343.7,28.4],[-343.65,27.5],[-351.69,25.91],[-351.73,20.22],[-364.49,20.66],
  [-364.62,16.69],[-373.5,16.85]];
const curb=u=>-5.52-(u+263)*.016;
const rect=(a,b,v,w)=>[[a,v],[b,v],[b,w],[a,w]];
const quayOrigin=xy([-572.18,-56]),along=xy([-571.18,-56]),out=xy([-572.18,-55]);
const quayU=([x,,z])=>(x-quayOrigin[0])*(along[0]-quayOrigin[0])+(z-quayOrigin[1])*(along[1]-quayOrigin[1]);
const quayV=([x,,z])=>(x-quayOrigin[0])*(out[0]-quayOrigin[0])+(z-quayOrigin[1])*(out[1]-quayOrigin[1]);
export const broadwayTerrainCut=[quayU,p=>311.38-quayU(p),quayV,p=>96-quayV(p)];
// Keep the front sidewalk and both public bayside pockets in one polygon.
const promenadeWalk=[[-260.8,curb(-260.8)],[-374,curb(-374)],[-374,16.82],[-364.62,16.69],
  [-364.49,20.66],[-357.25,20.42],[-357.25,3.35],[-305.5,3.29],[-305.5,15.31],
  [-262.69,14.65],[-260.8,14.65]];
const southCross=[[-330.75,-1.22],[-330.72,-7.51],[-330.83,-14.54],[-330.97,-21.97],[-330.99,-24.2],[-331.1,-28.28],[-331.2,-35.4],[-331.34,-44.56]];
const northCross=[[-357.96,-.74],[-358.08,-5.93],[-358.15,-9.09],[-358.37,-17.86],[-358.48,-23.66],[-358.72,-34.66],[-358.7,-40.64],[-358.73,-42.88]];
const westWalk=[[-373,-42.5],[-358.73,-42.88],[-346.11,-44.87],[-336.7,-45.89],[-331.34,-44.56],[-313,-44.83]];
const platforms=[
  [[-364.48,-17.69],[-364.49,-16.47],[-387.29,-16.04],[-387.41,-19.51],[-364.5,-19.93]],
  [[-326.81,-28.46],[-326.77,-27.53],[-302.41,-28.11],[-302.53,-30.97],[-326.88,-30.4]],
];
const seats=[[-290.02,13.09],[-290,12.38],[-292.77,13.12],[-292.73,12.32],
  [-280.73,12.76],[-280.83,12.13],[-283.60,12.88],[-283.56,12.07],[-274.60,11.89],
  [-274.63,12.69],[-271.87,11.95],[-271.77,12.58]];
const pots=[-354.8,-345.35,-334.58];
const zone={id:'broadway-waterfront',name:'Broadway · The Embarcadero'};
export function broadwayWaterfrontZone(x,z){
  const [u,v]=pierCoordinates(x,z);
  return u< -260.8 && u>=-389 && v>=-50 && v<=21 ? zone:null;
}

function pathFootprint(extend,path,width){
  for(let i=1;i<path.length;i++){
    const [a,b]=path[i-1],[c,d]=path[i],length=Math.hypot(c-a,d-b);
    const x=(c-a)/length,z=(d-b)/length;
    const edge=(u,v,dir,side)=>[u+x*dir-z*side,v+z*dir+x*side];
    allowFootprint([edge(a,b,-.55,width),edge(c,d,.55,width),edge(c,d,.55,-width),edge(a,b,-.55,-width)].map(xy),extend,.09);
  }
}

export function allowBroadwayWaterfront(extend,colliders){
  for(const ring of [promenadeWalk,...platforms])allowFootprint(ring.map(xy),extend,.17,.28);
  for(const path of [southCross,northCross,westWalk])pathFootprint(extend,path,1.56);
  pathFootprint(extend,[[-331.1,-28.28],[-326.50,-28.46]],.81);
  pathFootprint(extend,[[-358.37,-17.86],[-365,-17.69]],.83);
  for(const [u,v,r,t] of [...seats.map(([u,v])=>[u,v,1,.30]),...pots.map(u=>[u,2.55,.49,.49]),[-286.45,12.38,.36,.36]]){
    const [x,z]=xy([u,v]);
    colliders.push({name:'Broadway promenade fixture',minX:x-r-.05,maxX:x+r+.05,minZ:z-t-r*.17,maxZ:z+t+r*.17});
  }
}

export function broadwaySignals(mast,head){
  function arm(site,end,length,label){
    const [x,z]=xy(site),[bx,bz]=xy(end),l=Math.hypot(bx-x,bz-z);
    const dx=(bx-x)/l,dz=(bz-z)/l;
    mast(x,z,[{dx,dz,len:length,streetName:label,heads:[[length*.71,dz,-dx,'H'],[length,dz,-dx,'H']]}]);
    head(x,4.6,z,-dx,-dz,'S');
  }
  arm([-324.0,-27.88],[-334.4,-31.55],11.4,'Embarcadero');
  arm([-327.37,-7.55],[-327.55,-15.5],8.2,'Broadway');
}

function facade(batch,wall,solid,parent,buildings,project){
  const f=wall(xy([center,frontV]),xy([center+1,frontV-.002]));
  const plaster=solid('#beb7ab'),stone=solid('#d1cabe'),recess=solid('#79766e');
  const sash=solid('#302f30'),cloth=solid('#252329'),iron=solid('#48483f'),roof=solid('#aca598');
  for(const mat of [plaster,stone]){mat.emissive.set('#ac9e8b');mat.emissiveIntensity=.27;}
  const boxes=buildings.filter(b=>b.p.length&&!b.part).filter(b=>{
    const [u,v]=pierCoordinates(...project(b.p[0]));return v<0 && Math.hypot(u-center,v)<140;
  }).map(b=>reflectionBox(b.p.map(project),b.h));
  boxes.push(reflectionBox(footprint.map(xy),10.6));
  const glass=new CurtainWallGlazing(boxes,{steelSash:true,waterLevel:-2.2});
  function pane(w,a,b,lo,hi,panes,depth=.012){
    w.panel(sash,a,b,lo,hi,depth);
    glass.addPanel(w,[a+.065,b-.065],[lo+.065,hi-.065],{columns:[0,panes],rows:[0,1],
      depth:depth+.014,filter:[.46,.48,.54],interiorGlow:.035});
    for(let j=1;j<panes;j++){
      const x=a+(b-a)*j/panes;w.box(sash,x-.028,x+.028,lo,hi,depth+.025,depth+.074);
    }
  }
  f.box(plaster,-16.35,16.35,.05,10.25,-12.94,-.09);
  // Three bays of the 1915–16 timber bulkhead survive. Large block joints are
  // confined to the four pilasters, as seen from the Broadway crosswalk.
  for(const x of [-15.99,-5.44,5.44,15.99]){
    for(let i=0;i<12;i++)f.box(stone,x-.46,x+.46,i*.825+.05,(i+1)*.825+.035,-.10,.10);
  }
  for(const [lo,hi,d] of [[9.54,9.73,.18],[9.73,10.13,.38],[10.13,10.46,.50],[10.46,10.56,.33]])
    f.box(stone,-16.53,16.53,lo,hi,-.21,d);
  for(const x of [-13.26,-9.45,-2.26,1.65,8.28,12.55]){
    f.box(stone,x-1.11,x+1.11,.055,4.96,-.10,.10);
    pane(f,x-.91,x+.91,.085,4.74,2,.107);
    f.box(sash,x-.91,x+.91,.30,.35,.13,.17);
  }
  for(const [a,b] of [[-14.18,-10.46],[-10.14,-6.08],[6.01,10.07],[10.38,14.54]]){
    pane(f,a,b,6.26,8.34,3);
    f.box(recess,a-.055,b+.055,8.30,8.58,-.05,.19);
  }
  batch.quad(cloth,f.point(-4.6,5.30,1.76),f.point(4.6,5.30,1.76),f.point(4.6,8.54,.1),f.point(-4.6,8.54,.1));
  for(const x of [-4.6,4.6])batch.triangle(cloth,f.point(x,5.1,.12),f.point(x,5.30,1.76),f.point(x,8.54,.1));
  f.box(cloth,-4.6,4.6,4.95,5.31,1.65,1.76);
  facadeLettering(parent,f,'The Waterfront Restaurant',0,5.12,1.77,6.0,.34,'#ebe5d9');
  // Set the mark on the tilted fabric, following its plane.
  const mark=facadeLettering(parent,f,'𝒲',0,6.43,1.22,2.0,1.5,'#d56f99','Georgia, serif');
  mark.rotateX(-Math.atan2(1.66,3.24));
  for(const x of [-4.1,4.14]){
    f.box(iron,x-.15,x+.15,3.18,3.66,.10,.34);
    f.box(stone,x-.11,x+.11,3.26,3.55,.33,.36);
  }
  f.box(roof,-16.38,16.38,10.20,10.36,-12.99,0);
  for(const x of [-13,-3.65,10.8])f.box(recess,x-.62,x+.62,10.33,10.87,-8.8,-7.6);
  // Bay side and exposed ends in the 2025 legacy application.
  for(const [a,b] of [[[-323.95,3.29],[-323.96,16.28]],[[-323.96,16.28],[-356.64,16.33]],[[-356.64,16.33],[-356.64,3.35]]]){
    const w=wall(xy(a),xy(b)),n=w.length>25?6:1;
    w.box(plaster,0,w.length,.05,10.29,-.17,.012);
    w.box(stone,-.18,w.length+.18,9.75,10.54,-.12,.39);
    for(let i=0;i<n;i++){
      const left=(i+.11)*w.length/n,right=(i+.89)*w.length/n;
      pane(w,left,right,6.36,8.42,n===1?4:3,.016);
      pane(w,left+.1,right-.1,2.27,4.16,3,.016);
      w.box(cloth,left-.12,right+.12,8.40,8.61,0,.34);
    }
    if(n>1){
      // The dark sloping hood below the bay windows continues around the terrace.
      const a=.46,b=w.length-.46;
      batch.quad(cloth,w.point(a,5.22,1.12),w.point(b,5.22,1.12),w.point(b,6.28,.04),w.point(a,6.28,.04));
      w.box(cloth,a,b,5.04,5.22,1.04,1.12);
      for(let i=0;i<=n;i++){
        const u=a+(b-a)*i/n;
        beam(batch,iron,w.point(u,5.22,1.13),w.point(u,6.28,.06),.036);
      }
    }
    if(n===1)facadeLettering(parent,w,'The Waterfront Restaurant & Café',w.length/2,5.25,.06,w.length*.78,.59,'#3d3933');
  }
  {
    const bay=wall(xy([-331.97,24.54]),xy([-347.3,24.54]));
    bay.box(sash,0,bay.length,.08,3.25,-8.2,0);
    pane(bay,0,bay.length,.52,3.13,7,.026);
    for(const [a,b] of [[[-331.96,16.22],[-331.97,24.54]],[[-347.3,24.54],[-347.3,16.32]]]){
      const side=wall(xy(a),xy(b));
      pane(side,0,side.length,.52,3.13,4,.026);
      side.box(cloth,-.09,side.length+.09,3.05,3.29,0,.14);
    }
    bay.box(cloth,-.08,bay.length+.08,3.05,3.29,0,.14);
    const peak=xy([center,20.45]),at=(u,v)=>{const [x,z]=xy([u,v]);return [x,3.22,z]};
    const tip=[peak[0],5.35,peak[1]];
    const corners=[at(-347.55,16.15),at(-331.72,16.15),at(-331.72,24.88),at(-347.55,24.88)];
    corners.forEach((p,i)=>batch.triangle(roof,p,corners[(i+1)%4],tip));
  }
  glass.finish(parent,'Broadway restaurant glazing');
  const leaves=[solid('#51603e'),solid('#63714b')];
  for(const u of pots){
    const [x,z]=xy([u,2.55]);
    turned(batch,stone,x,z,[[.05,.44],[.18,.45],[.27,.37],[.7,.52],[.92,.52],[.96,.48]],12);
    turned(batch,iron,x,z,[[.92,.044],[1.46,.046]],8);
    for(let i=0;i<14;i++){
      const ang=i*2.4,r=.41*Math.sqrt(i/14),h=1.60+.23*Math.cos(i*1.9);
      turned(batch,leaves[i%2],x+Math.cos(ang)*r,z+Math.sin(ang)*r,
        [[h-.25,.05],[h-.17,.22],[h+.04,.32],[h+.21,.24],[h+.29,.03]],8);
    }
  }
}

function promenade(batch,ground,wall,solid,parent,concrete,instanceFixture){
  const paving=solid('#bfafa0'),metal=solid('#4a5956'),rail=solid('#84918a'),edge=solid('#88847a');
  const slats=['#a18562','#857251','#977d5b'].map(t=>solid(t));
  const groundRing=(mat,ring,y)=>ground.floor(mat,ring.map(xy),y);
  groundRing(concrete,[[-260.8,curb(-260.8)],[-374,curb(-374)],...shore.slice().reverse(),[-260.8,14.65]],.054);
  groundRing(concrete,[[-373.4,curb(-373.4)],[-389,curb(-389)],[-389,17.07],[-373.4,16.84]],.054);
  groundRing(paving,[[-263,4.4],[-317.85,5.1],[-317.84,15.5],[-263,14.65]],.057);
  for(let u=-265;u>-318;u-=3.1)batch.strip(edge,[xy([u,4.8]),xy([u,14.8])],.019,.061);
  for(let i=0;i<shore.length-1;i++){
    const a=shore[i],b=shore[i+1],w=wall(xy(a),xy(b));
    w.box(edge,0,w.length,-.68,.054,-.10,.09);
    w.box(metal,0,w.length,.90,.96,-.036,.036);
    w.box(rail,0,w.length,.945,.977,-.052,.052);
    w.box(metal,0,w.length,.125,.18,-.032,.032);
    for(let j=0;j<w.length;j+=.15)w.box(metal,j,j+.018,.16,.91,-.01,.014);
    for(let j=0;j<w.length;j+=1.85)w.box(metal,j,j+.047,.055,1.01,-.024,.025);
    for(let j=.46;j<w.length;j+=2.85){const [x,,z]=w.point(j,0,.03);turned(batch,edge,x,z,[[-2.85,.29],[-.52,.34]],10);}
  }
  const heading=Math.atan2(11,63.9);
  const placements=seats.map(([u,v],i)=>{
    const [x,z]=xy([u,v]);
    return new THREE.Matrix4().makeRotationY(-heading+(i%2?0:Math.PI)).setPosition(x,.057,z);
  });
  instanceFixture(parent,'Broadway promenade benches',placements,(b,w)=>parkBench(b,w,{iron:metal,slats}));
  const bin=wall(xy([-286.45,12.38]),xy([-285.45,12.38]));
  bin.box(metal,-.37,.37,.06,1.19,-.32,.32);bin.box(edge,-.41,.41,1.16,1.24,-.34,.34);
  // Repeated arched frames and gate on the outdoor terrace, behind the public seats.
  const patioRim=wall(xy([-305.5,4.65]),xy([-305.5,14.98]));
  patioRim.box(metal,0,patioRim.length,.16,.23,-.04,.04);
  for(let j=0;j<=8;j++)patioRim.box(metal,j*1.24,j*1.24+.038,.16,1.65,-.022,.022);
  patioRim.box(metal,0,patioRim.length,1.56,1.62,-.04,.04);
  for(let u=-307;u>=-322;u-=4.8){
    for(const offset of [0,5.2]){
      const arch=wall(xy([u,4.75+offset]),xy([u,5.75+offset]));
      const point=t=>arch.point(2.4+2.4*Math.cos(t),1.58+2.86*Math.sin(t),0);
      for(let j=0;j<16;j++)beam(batch,metal,point(Math.PI*j/16),point(Math.PI*(j+1)/16),.086);
      for(const d of [0,4.8])arch.box(metal,d-.04,d+.04,.05,1.6,-.04,.04);
    }
  }
  const car=makeCar(5,{kind:'suv',color:'#383d39',parked:true}).obj,[x,z]=xy([-321.6,-5.98]);
  car.position.set(x,.006,z);car.rotation.y=Math.PI/2-heading;parent.add(car);
}

function crossing(batch,ground,wall,solid,concrete,roads){
  const white=solid('#dbd9cb'),rail=solid('#82827a',.4),groove=solid('#433f3a'),warning=solid('#c5ab5d');
  ground.floor(roads,rect(-389,-261,-56,-3.30).map(xy),-.09);
  const westPads=[rect(-374,-357.25,-49,-40.75),rect(-337,-312,-49,-42.7)];
  for(const ring of westPads)ground.floor(concrete,ring.map(xy),.045);
  for(const path of [southCross,northCross]){
    const a=path[0],b=path.at(-1),w=wall(xy(a),xy(b));
    // Stop paint at each curb so no crosswalk floats over the sidewalk.
    for(let j=5.6;j<w.length-2;j+=1.14)w.box(white,j,j+.48,-.083,-.072,-1.4,1.4);
  }
  const crossBroadway=wall(xy([-357.25,-43.08]),xy([-337,-45.89]));
  for(let j=.5;j<crossBroadway.length-.3;j+=1.14)crossBroadway.box(white,j,j+.48,-.083,-.072,-1.36,1.36);
  for(const ring of platforms)ground.floor(concrete,ring.map(xy),.12);
  for(const [a,b] of [[[-364.48,-17.69],[-358.37,-17.86]],[[-331.1,-28.28],[-326.81,-28.46]]])
    ground.strip(concrete,[xy(a),xy(b)],1.7,.059);
  for(const [u,v] of [[-358.16,-4.7],[-330.7,-4.85],[-331.34,-43.0],[-358.7,-41.08]])
    ground.floor(warning,rect(u-1.25,u+1.25,v-.24,v+.24).map(xy),.062);
  for(const base of [-27.45,-23.83]){
    const a=xy([-261,base-1.54]),b=xy([-389,base+1.05]),w=wall(a,b);
    for(const d of [-.7175,.7175]){
      w.box(groove,0,w.length,-.093,-.067,d-.08,d+.08);
      w.box(rail,0,w.length,-.069,-.061,d-.035,d+.035);
    }
    beam(batch,groove,w.point(0,5.75,0),w.point(w.length,5.75,0),.018);
  }
  const lamp=solid('#637776'),plate=solid('#dad8cd');
  for(const [u,v] of [[-350.2,1.35],[-363.1,-18.7]]){
    const [x,z]=xy([u,v]);
    turned(batch,lamp,x,z,[[.055,.23],[.14,.27],[.26,.18],[.8,.14],[3.72,.082],[3.90,.11]],12);
    const w=wall(xy([u,v]),xy([u+1,v]));
    w.box(lamp,-.37,.37,3.7,4.05,-.054,.054);
    w.panel(plate,-.29,.29,3.78,3.96,.057);
  }
}

export function buildBroadwayWaterfront(batch,ground,wall,solid,parent,concrete,roads,buildings,project,instanceFixture){
  promenade(batch,ground,wall,solid,parent,concrete,instanceFixture);
  crossing(batch,ground,wall,solid,concrete,roads);
  facade(batch,wall,solid,parent,buildings,project);
}
