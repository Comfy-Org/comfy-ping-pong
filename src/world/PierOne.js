// OSM 25489482 (building), 43008440 (quay), 91911714 (apron walk) and
// 132238426 (north passage). Local metres, centred on the main west doorway.
// Vertical dimensions and facade details are estimated from the street and bay photos.
import { northApronEdge } from './EmbarcaderoApproach.js';
import { CurtainWallGlazing } from './CurtainWallGlazing.js';
import { allowFootprint } from './WalkableFootprint.js';
import { facadeLettering } from './FacadeLettering.js';
import { archDepth, archInset, archSegments, bulkheadFinish, pierOneWing, pierOneCrown, pierOnePiers, pierOneArch } from './PierOneBulkhead.js';
import { turned } from './WaterfrontFixtures.js';

const angle=Math.atan2(11,63.9),cs=Math.cos(angle),sn=Math.sin(angle);
export const pierPoint=([u,v])=>[-618.8+u*cs+v*sn,-262.1+u*sn-v*cs];
const xy=pierPoint;
const rect=(a,b,v,z)=>[[a,v],[b,v],[b,z],[a,z]].map(xy);
const frontWalk=[[104.03,-2.49],[92.64,-2.32],[79.34,-2.27],[58.62,-2.19],
  [48.77,-2.16],[39.75,-2.19],[34.91,-4.14],[12.53,-4.44],[8.18,-4.48],[-23.83,-4.81],[-30.8,-4.5]];
const southApproach=[[39.75,-2.19],[40.09,17.05]];
const northPassage=[[-21.7,24.68],[-26.11,16.71],[-26.02,13.79],[-25.85,.42],[-23.83,-4.81]];
const shoreline=[[104,13.1],[78,13.12],[57.68,13.28],[45.22,13.3],[45.22,20.26],[36.83,20.04],
  [36.58,58.05],[26.14,57.98],[26.42,123.57],[16.99,174.82],[17.05,228.71],[16.66,230.37],
  [15.95,231.56],[15.04,232.72],[13.82,233.33],[12.22,233.76],[9.28,233.76],[9.22,232.94],
  [-21.63,232.91],[-22.86,232.39],[-24.16,231.15],[-24.68,230.05],[-24.79,228.91],
  [-24.55,22.97],[-27.21,18.96],[-34.53,19.02]];
const shed=[[-21.36,13.88],[-21.4,15.29],[-15.55,24.31],[-16.25,225.82],[10.5,226.67],
  [10.52,173.5],[20.48,120.93],[20.23,54.62],[18.91,43.44],[25.48,42.95],[25.51,12.71]];
const benches=[[-13.26,230.9],[-8.54,230.59],[-4.51,230.17],[.34,230.30],[3.85,230.49],[9.66,230.38],
  [34.09,54.27],[24.95,81.41],[24.98,85.98],[24.97,109.02],[25.19,113.62],[21.76,137.08],
  [21.36,141.78],[16.72,164.01],[15.92,168.65],[14.78,191.18],[15.14,195.60],[14.62,218.65],
  [14.84,223.25],[-22.49,222.61],[-22.29,217.88],[-22.47,191.26],[-22.53,195.71],
  [-22.10,168.49],[-22.29,163.69],[-22.58,136.45],[-21.80,113.65],[-22.14,108.01]];
const bins=[[-10.81,230.81],[7.70,230.55],[36.05,10.47],[35.99,2.54],[28.26,56.31],
  [25.07,110.76],[16.43,166.30],[-22.40,166.11],[-22.14,110.95],[-22.21,43.56]];
const zone={id:'pier-one',name:'Pier 1 · Bayside History Walk'};
export function pierCoordinates(x,z){
  const dx=x+618.8,dz=z+262.1,u=dx*cs+dz*sn,v=dx*sn-dz*cs;
  return [u,v];
}
export function pierOneZone(x,z){
  const [u,v]=pierCoordinates(x,z);
  return u>=-35 && u<104 && v>-9 && v<234 ? zone:null;
}
function benchEnds(u,v){
  // OSM marks four seats facing 55° on the end and two seats on the flanks.
  if(v>229)return [[u+1.12,v],[u-1.12,v]];
  const half = u>0 ? .64 : -.64;
  return [[u,v-half],[u,v+half]];
}
export function allowPierOne(extend,colliders){
  for(const path of [frontWalk,southApproach,northPassage]){
    for(let j=1;j<path.length;j++){
      const [a,b]=path[j-1],[c,d]=path[j],len=Math.hypot(c-a,d-b);
      const x=(c-a)/len,z=(d-b)/len,r=1.32;
      allowFootprint([[-.72,-r],[len+.72,-r],[len+.72,r],[-.72,r]].map(([s,t])=>xy([a+x*s-z*t,b+z*s+x*t])),extend,.08);
    }
  }
  // The open apron follows the full shed, including the steps in the
  // southern seawall. Connect the inner boundary back along the shed faces.
  const outerWalk=[[25.51,14],[45.22,14],...shoreline.slice(4,24),...shed.slice(2,10)];
  allowFootprint(outerWalk.map(xy),extend,.48);
  // Walk from the promenade to the main doors beneath the bronze canopy.
  allowFootprint(rect(-3.95,3.95,-6.2,1.44),extend,.13);
  for(const [u,v] of bins){
    const [x,z]=xy([u,v]);
    colliders.push({minX:x-.29,maxX:x+.29,minZ:z-.29,maxZ:z+.29,name:'pier litter bin'});
  }
  for(const [u,v] of benches){
    const [[x,z],[a,b]]=benchEnds(u,v).map(xy);
    colliders.push({minX:Math.min(x,a)-.25,maxX:Math.max(x,a)+.25,minZ:Math.min(z,b)-.25,maxZ:Math.max(z,b)+.25,name:'pier bench'});
  }
}

export function archedBay(batch,w,m,u,r,rise,spring,top,depth,trim){
  const pos=(t,rad,lift,d)=>w.point(u+rad*Math.cos(t),spring+lift*Math.sin(t),d);
  for(let i=0;i<24;i++){
    const a=i*Math.PI/24,b=(i+1)*Math.PI/24,A=pos(a,r,rise,0),B=pos(b,r,rise,0);
    batch.quad(m.stucco,A,B,[B[0],top,B[2]],[A[0],top,A[2]]);
    batch.quad(m.reveal,A,B,pos(b,r,rise,-depth),pos(a,r,rise,-depth));
    if(trim){
      const joint=.011;
      batch.quad(m.trim,pos(a+joint,r,rise,.055),pos(b-joint,r,rise,.055),
        pos(b-joint,r+trim,rise+trim,.055),pos(a+joint,r+trim,rise+trim,.055));
    }
  }
}
function bulkhead(batch,wall,parent,m){
  const w=wall(xy([0,0]),xy([1,0])), west=-29.73,east=35.11;
  const slab=(mat,a,b,v,z,y)=>batch.floor(mat,rect(a,b,v,z),y);
  bulkheadFinish(w,m);
  const passage=-25.85;
  pierOneWing(w,m,[west,-20.7,-11.65],{passage:true});
  pierOneWing(w,m,[11.65,20.85,east],{corner:true});
  const end=wall(xy([east,0]),xy([east,12.8]));
  const side=m.stucco.clone();
  side.userData.wallBasis=[end.tx,end.tz];
  pierOneWing(end,{...m,stucco:side},[0,12.8]);
  // Leave the former rail passage open through both faces of the wing.
  for(const [a,b] of [[west,passage-2.68],[passage+2.68,-20.7]])w.box(m.stucco,a,b,.04,5.87,-.44,0);
  archedBay(batch,w,m,passage,2.68,.57,3.96,5.87,12.7,.14);
  for(const u of [passage-2.68,passage+2.68])w.box(m.reveal,u-.035,u+.035,.045,3.97,-12.85,.015);
  slab(m.reveal,passage-2.68,passage+2.68,.02,12.87,4.36);
  for(const [a,b] of [[west,passage-2.68],[passage+2.68,-11.65],[11.65,east]])
    w.box(m.stucco,a,b,.045,10.03,-12.87,-12.61);
  w.box(m.stucco,west-.05,west+.05,.045,10.1,-12.78,.02);
  for(const [a,b] of [[west,-11.65],[11.65,east]])slab(m.roof,a,b,0,12.82,9.72);
  const r=5.3,spring=4.35,rise=5.55,shoulder=11.59;
  for(const [a,b] of [[-11.65,-r],[r,11.65]]){
    w.box(m.stucco,a,b,.04,shoulder,-1.32,0);
    w.box(m.trim,a,b,.10,.46,-.22,.16);
    w.box(m.trim,a,b,1.62,1.78,-.22,.12);
  }
  pierOnePiers(batch,w,m,shoulder);
  archedBay(batch,w,m,0,r,rise,spring,shoulder,.04,0);
  pierOneArch(batch,w,m,r,spring,rise);
  // Share the angular samples with the lining. Equal-width strips
  // would leave wedges of sky at the steep edges of the fanlight.
  const span=r-archInset,innerRise=rise-archInset;
  const edge=i=>-span*Math.cos(i*Math.PI/archSegments);
  const top=x=>spring+innerRise*Math.sqrt(Math.max(0,1-(x/span)**2));
  for(let i=0;i<archSegments;i++){
    const a=edge(i),b=edge(i+1);
    m.glazing.addPanel(w,[a,b],[3.25,top(0)],{head:[top(a),top(b)],
      columns:[2+2*a/span,2+2*b/span],rows:[0,1],depth:-archDepth,filter:[.36,.33,.30]});
  }
  for(const x of [-span/2,0,span/2])w.box(m.metal,x-.06,x+.06,3.25,top(x),-1.59,-1.42);
  for(const y of [4.86,6.58]){
    const half=span*Math.sqrt(1-((y-spring)/innerRise)**2);
    w.box(m.metal,-half,half,y-.04,y+.04,-1.59,-1.43);
  }
  m.glazing.addPanel(w,[-span,span],[.04,2.78],{columns:[0,8],rows:[0,1],depth:-archDepth,filter:[.32,.31,.28]});
  for(let i=0;i<=8;i++){
    const x=span*(i/4-1),half=i%2 ? .035 : .078;
    w.box(m.metal,x-half,x+half,.04,2.76,-1.61,-1.47);
  }
  w.box(m.metal,-span,span,.04,.22,-1.60,-1.49);
  w.box(m.metal,-span,span,2.26,2.35,-1.58,-1.47);
  for(const x of [-span/2,0,span/2])w.box(m.sill,x-.037,x+.037,.23,2.24,-1.47,-1.45);
  w.box(m.metal,-4.9,4.9,2.75,3.36,-1.51,-.21);
  facadeLettering(parent,w,'PORT OF SAN FRANCISCO',0,3.09,-.2,6.9,.38,'#c5ba9c','Arial, sans-serif');
  pierOneCrown(batch,w,m,shoulder);
  facadeLettering(parent,w,'· PIER · 1 ·',0,12.08,.09,4.1,.76,'#5d5345','Georgia',{archRise:.20,weight:500});
  const [fx,fz]=xy([0,.65]);turned(batch,m.trim,fx,fz,[[15.2,.066],[22.45,.037]],10);
}

// The Washington approaches meet the existing road bed at an angle.
// Cycleway and crossing centres from the local OSM survey. The gutter
// width and the stripes are estimates from the oblique street photograph.
function washingtonRoad(batch,ground,wall,roads,concrete,m){
  const bike=[[-28.83,-10.54],[-23.55,-10.55],[-17.14,-10.66],
    [12.93,-10.86],[17.72,-10.95],[33.05,-11.05]];
  const edge=u=>-9+(u+34.5)*.5/138.5;
  // Follow the curb to the shared cross section at the Ferry Building
  // approach. Its cut is on the world x axis, oblique to this doorway.
  const [u,v]=bike[0];
  ground.floor(roads,[[u,edge(u)],[-34.5,-13.1],[-34.5,v-6],[u,v-6]].map(xy),-.071);
  const [s,t]=bike.at(-1),[x,z]=northApronEdge[0];
  const join=wall(xy([s,edge(s)]),[x,z]);
  join.box(concrete,0,join.length,-.105,.039,-.19,.085);
  join.box(m.sill,0,join.length,-.083,-.058,.08,.38);
  ground.floor(roads,[xy([s,edge(s)]),[x,z],[x,z+9.1],xy([s,t-6])],-.071);
  batch.strip(m.trim,[xy([s,t-1.02]),[x,z+3]],.108,-.054);
  for(let i=1;i<bike.length;i++){
    const [a,v]=bike[i-1],[b,z]=bike[i],av=edge(a),bv=edge(b);
    const curb=wall(xy([a,av]),xy([b,bv]));
    curb.box(concrete,0,curb.length,-.105,.039,-.19,.085);
    curb.box(m.sill,0,curb.length,-.083,-.058,.08,.38);
    ground.floor(roads,[[a,av],[b,bv],[b,z-6],[a,v-6]].map(xy),-.071);
    batch.strip(m.trim,[xy([a,v-1.02]),xy([b,z-1.02])],.108,-.062);
  }
  // Keep the painted crossings on the road surface, clear of the tracks.
  for(const [u,v,end] of [[-23.55,-9.13,-25.46],[12.89,-8.84,-29.29]]){
    const path=wall(xy([u,v]),xy([u+.27,end]));
    const n=Math.round(path.length/1.5);
    for(let i=0;i<n;i++){
      const x=(i+.5)*path.length/n;
      path.box(m.trim,x-.245,x+.245,-.058,-.052,-1.55,1.55);
    }
    for(const z of [-1.55,1.55])path.box(m.trim,0,path.length,-.057,-.051,z-.06,z+.06);
  }
}

// Estimated mast dimensions from the Washington Street view across the tracks.
function washingtonSignal(batch,wall,solid,parent,m){
  const w=wall(xy([0,-39]),xy([1,-39])),[x,z]=xy([20,-39]);
  turned(batch,m.metal,x,z,[[-.08,.19],[.3,.19],[.45,.135],[5.2,.115]],12);
  const armHeight=u=>6.66-.0062*(u-3.9)**2;
  for(let i=0;i<12;i++){
    const a=3.9+16.1*i/12,b=3.9+16.1*(i+1)/12;
    for(let j=0;j<8;j++){
      const point=(u,k)=>w.point(u,armHeight(u)+.075*Math.sin(k*Math.PI/4),.075*Math.cos(k*Math.PI/4));
      batch.quad(m.metal,point(a,j),point(a,j+1),point(b,j+1),point(b,j));
    }
  }
  const black=solid('#242822'),lens=solid('#1f5c4a'),green=solid('#62d7ac');
  green.emissive.set('#258463');
  for(const u of [3.9,6.35]){
    const y=armHeight(u);
    w.box(black,u-.215,u+.215,y-.54,y+.49,-.115,.13);
    for(let i=0;i<3;i++){
      const h=y-.32+i*.31;
      for(let j=0;j<12;j++){
        const edge=k=>w.point(u+.125*Math.cos(k*Math.PI/6),h+.125*Math.sin(k*Math.PI/6),.145);
        batch.triangle(i===0?green:lens,w.point(u,h,.145),edge(j),edge(j+1));
      }
    }
  }
  const label=8.64,y=armHeight(label)-.37;
  w.box(m.trim,label-.98,label+.98,y-.21,y+.21,-.03,.04);
  w.panel(lens,label-.955,label+.955,y-.185,y+.185,.05);
  facadeLettering(parent,w,'The Embarcadero',label,y,.061,1.84,.31,'#faf7e8','Arial, sans-serif');
}

// The 2019 ferry photo shows steel sash recessed behind deep concrete jambs.
// Build each reveal once so the sill and glass stay continuous through corners.
const sashDepth=.19;
function shedWindow(w,m,left,right,lo,hi,cols,rows,arch=0,groupSize=cols){
  const depth=sashDepth, mid=(left+right)/2, half=(right-left)/2;
  const head = u => hi+arch*(1-((u-mid)/half)**2);
  const quad=(mat,a,b,c,d)=>w.batch.quad(mat,...[a,b,c,d].map(([u,y,z])=>w.point(u,y,z)));
  const pitch=(right-left)/cols;
  for(let j=0;j<cols;j++){
    const a=left+j*pitch,b=left+(j+1)*pitch;
    const column=Math.round(left/pitch)+j, upper=lo>4.5, row=upper?5:0;
    m.glazing.addPanel(w,[a,b],[lo,hi],{columns:[column,column+1],rows:[row,row+rows],
      head:[head(a),head(b)],depth:-depth,filter:upper ? [.28,.43,.59] : [.23,.24,.29]});
    quad(m.soffit,[a,head(a),-depth],[b,head(b),-depth],[b,head(b),0],[a,head(a),0]);
    if(arch)quad(m.endWall,[a,head(a),0],[b,head(b),0],[b,hi+arch+.03,0],[a,hi+arch+.03,0]);
    if(j){
      // Three steel frames make up each pier-head opening. The putty bars
      // within a frame have a much narrower face than its meeting stiles.
      const stile=j%groupSize===0, halfWidth=stile ? .027 : .009;
      w.panel(m.sash,a-halfWidth,a+halfWidth,lo,head(a)-.012,-depth+(stile ? .048 : .018));
    }
  }
  for(let j=1;j<rows;j++){
    const y=lo+(hi-lo)*j/rows;
    w.panel(m.sash,left,right,y-.011,y+.011,-depth+.022);
  }
  for(const x of [left,right]){
    quad(m.soffit,[x,lo,0],[x,lo,-depth],[x,hi,-depth],[x,hi,0]);
  }
  w.box(m.sill,left-.035,right+.035,lo-.055,lo,-depth,.045);
}

function apronDoor(w,m,u,width,top,frame){
  const a=u-width/2,b=u+width/2,hi=top-.17;
  w.box(frame,a-.13,a,.045,top,-.21,.04);
  w.box(frame,b,b+.13,.045,top,-.21,.04);
  w.box(frame,a,b,hi,top,-.21,.04);
  w.panel(m.door,a,b,.06,hi,-.09);
  m.glazing.addPanel(w,[a+.095,b-.095],[.44,hi-.11],{columns:[u,u+.89],rows:[0,1],
    depth:-.075,filter:[.22,.25,.26]});
  w.box(m.sill,a+.10,a+.145,.91,1.22,-.076,-.012);
  w.box(m.sill,a,b,.05,.085,-.22,.048);
}

function shedEnd(w,m,parent){
  const pitch=w.length/3;
  for(let bay=0;bay<3;bay++){
    const a=bay*pitch,b=a+pitch,mid=(a+b)/2;
    const left=mid-2.68,right=mid+2.68;
    const arch = bay===1 ? .48 : 0;
    const door=bay!==1;
    w.panel(m.endWall,a,left,.035,8.24);
    w.panel(m.endWall,right,b,.035,8.24);
    w.panel(m.endWall,left,right,3.52,5.04);
    w.panel(m.endWall,left,right,6.72+(arch ? arch+.03 : 0),8.24);
    shedWindow(w,m,left,right,5.04,6.72,15,3,arch,5);
    shedWindow(w,m,left,right,1.00,3.52,15,4,0,5);
    if(door){
      const width=1.23,top=2.48;
      w.panel(m.endWall,left,mid-width/2-.13,.035,1);
      w.panel(m.endWall,mid+width/2+.13,right,.035,1);
      // Broad concrete surround embedded in the lower steel window.
      w.box(m.endWall,mid-1.02,mid-width/2,.035,top,-.18,.065);
      w.box(m.endWall,mid+width/2,mid+1.02,.035,top,-.18,.065);
      w.box(m.endWall,mid-1.02,mid+1.02,top,top+.33,-.18,.065);
      apronDoor(w,m,mid,width,top,m.sash);
    }else w.panel(m.endWall,left,right,.035,1);
    w.box(m.endWall,a-.21,a+.22,.045,8.42,-.15,.19);
  }
  const mid=w.length/2;
  for(const [a,h,b,k] of [[pitch,8.24,mid,9.48],[mid,9.48,pitch*2,8.24]]){

    w.batch.quad(m.endWall,w.point(a,8.22,0),w.point(b,8.22,0),w.point(b,k,0),w.point(a,h,0));
    w.batch.quad(m.sill,w.point(a,h,.09),w.point(b,k,.09),w.point(b,k+.11,.09),w.point(a,h+.11,.09));
    w.batch.quad(m.roof,w.point(a,h,-2.8),w.point(b,k,-2.8),w.point(b,k,0),w.point(a,h,0));
  }
  for(const u of [pitch,pitch*2])w.box(m.endWall,u-.32,u+.32,.05,8.59,-.21,.24);
  facadeLettering(parent,w,'· P I E R · 1 ·',mid,8.54,.10,3.4,.56,'#303b40');
  facadeLettering(parent,w,'PROLOGIS',mid+.30,4.23,.10,3.22,.69,'#203345','Arial, sans-serif');
  const cx=mid-1.61,cy=4.23;
  for(let i=0;i<16;i++){
    const pos=(j,r)=>w.point(cx+r*Math.cos(j*Math.PI/8),cy+r*Math.sin(j*Math.PI/8),.09);
    w.batch.quad(i<7?m.enamel:m.sash,pos(i,.23),pos(i,.42),pos(i+1,.42),pos(i+1,.23));
  }
}

function shedSide(w,m,segment){
  // On the exposed southern arm the last wall run has eleven clerestories.
  // Bays count landward to seaward along each wall segment.
  const count=Math.max(2,Math.round(w.length/4.85)),pitch=w.length/count;
  for(let i=0;i<count;i++){
    const a=i*pitch,b=a+pitch,left=a+.27,right=b-.27,mid=(left+right)/2;
    const door=i%5===4, high=i%7===0 && !door;
    const low = door ? .24 : high ? 3.03 : 1.18;
    w.panel(m.sideWall,a,left,.035,8.23);
    w.panel(m.sideWall,right,b,.035,8.23);
    w.panel(m.sideWall,left,right,.035,low);
    w.panel(m.sideWall,left,right,4.38,6.08);
    w.panel(m.sideWall,left,right,7.42,8.23);
    shedWindow(w,m,left,right,6.08,7.42,4,2);
    shedWindow(w,m,left,right,low,4.38,4,high?2:3);
    // These windows just inside the two corners can be seen through the
    // seaward end. Supply their actual openings to the glass material.
    if((segment===3 && i<3) || (segment===5 && i>=count-3)){
      m.glazing.addDaylightOpening(w,left,right,low,4.38,4,high?2:3,-sashDepth);
    }
    if(door)apronDoor(w,m,mid,1.04,2.43,m.sash);
    if(door){
      w.box(m.sill,a,mid-.68,.26,.31,-.03,.06);
      w.box(m.sill,mid+.68,b,.26,.31,-.03,.06);
    }else w.box(m.sill,a,b,.26,.31,-.03,.06);
    // Cast concrete pilasters have sloped shoulders beneath the eaves.
    w.box(m.sideWall,a-.10,a+.13,.04,7.05,-.035,.18);
    const top=7.93;
    for(const x of [a-.10,a+.13])
      w.batch.triangle(m.soffit,w.point(x,7.05,.18),w.point(x,top,0),w.point(x,7.05,0));
    w.batch.quad(m.sideWall,w.point(a-.10,7.05,.18),w.point(a+.13,7.05,.18),
      w.point(a+.13,top,0),w.point(a-.10,top,0));
    if(segment>=5 && segment<=7 && i%2===1){
      w.box(m.sash,mid-.045,mid+.045,5.24,5.43,.01,.27);
      w.box(m.sill,mid-.14,mid+.14,5.30,5.43,.20,.40);
    }
  }
}

function transitShed(batch,wall,parent,m){
  const ring=shed.map(xy);
  batch.floor(m.roof,ring,8.13);
  for(let j=1;j<ring.length;j++){
    const w=wall(ring[j],ring[j-1]),len=w.length;
    if(j===4){
      for(const [a,b] of [[0,len/3],[len*2/3,len]])w.box(m.sill,a,b,8.19,8.33,-.14,.12);
      shedEnd(w,m,parent);
    }else{
      w.box(m.sill,0,len,8.19,8.33,-.14,.12);
      if(len>10) shedSide(w,j===3 ? {...m,sideWall:m.northWall} : m,j);
      else w.panel(m.sideWall,0,len,.035,8.23);
    }
  }
  // The ferry view shows a long, low roof monitor ending short of the gable.
  // Its width, height and ridge position are estimated against the mapped shed.
  const monitor=[[18.5,27],[7.8,150],[-5.8,150],[4.9,27]].map(xy);
  for(let i=0;i<monitor.length;i++){
    const side=wall(monitor[i],monitor[(i+1)%monitor.length]);
    side.panel(m.monitor,0,side.length,8.12,9.36);
    side.box(m.sill,0,side.length,9.32,9.45,-.05,.09);
    const n=Math.ceil(side.length/(i%2 ? .44 : 1.1));
    for(let j=1;j<n;j++){
      const u=side.length*j/n;
      side.panel(m.sash,u-.025,u+.025,8.15,9.32,.025);
    }
  }
  batch.floor(m.roof,monitor,9.37);
  for(const [u,v,base] of [[13.1,44,9.37],[11.2,66,9.37],[8.3,88,9.37],[5.9,110,9.37],
    [4.1,130,9.37],[1.1,146,9.37],[3.7,169,8.13],[2.3,182,8.13]]){
    const [x,z]=xy([u,v]);
    turned(batch,m.sill,x,z,[[base,.42],[base+.67,.42],[base+.67,.70],[base+.79,.70],[base+1.1,.07]],12);
  }
}

export function reflectionBox(ring,height){
  const xs=ring.map(([x])=>x), zs=ring.map(([,z])=>z);
  return {min:{x:Math.min(...xs),z:Math.min(...zs)},max:{x:Math.max(...xs),z:Math.max(...zs),y:height}};
}

export function buildPierOne(batch,ground,wall,solid,parent,roads,concrete,buildings,project){
  const neighbors=new Set(['San Francisco Ferry Building','Pier 5','Pier 9']);
  const bounds=buildings.filter(b=>neighbors.has(b.n)).map(b=>reflectionBox(b.p.map(project),b.h));
  bounds.push(reflectionBox(rect(-29.73,35.11,0,12.8),12.35));
  const m={glazing:new CurtainWallGlazing(bounds,{waterLevel:-2.2,steelSash:true}),stucco:solid('#d3d3d1'),trim:solid('#e2e1dd'),reveal:solid('#81827f'),
    northWall:solid('#929ea1'),endWall:solid('#849398'),sideWall:solid('#cbc9bd'),soffit:solid('#666e6d'),
    monitor:solid('#657679',.62),sash:solid('#384650',.42),sill:solid('#8a9390',.56),door:solid('#364750'),enamel:solid('#3e89a9'),
    metal:solid('#464a46',.43),roof:solid('#8e908b')};
  m.endWall.emissive.set('#566c7c');m.endWall.emissiveIntensity=.12;
  m.sideWall.emissive.set('#b7b4a6');m.sideWall.emissiveIntensity=.24;
  m.stucco.emissive.set('#bbc0c8');m.stucco.emissiveIntensity=.28;
  m.trim.emissive.set('#c0c3c5');m.trim.emissiveIntensity=.28;
  const edge=solid('#8a9087'),pile=solid('#514f45'),iron=solid('#343d3d',.5);
  const underDeck=solid('#383a34');
  // A recessed fascia and a second line of timber piles sit in shade below the
  // outer apron. Leave the spaces between bents open to the water.
  const outerApron=shoreline.slice(6,-1);
  for(let i=1;i<outerApron.length;i++){
    const seg=wall(xy(outerApron[i-1]),xy(outerApron[i]));
    seg.box(underDeck,0,seg.length,-1.04,-.48,-.77,-.30);
    const bents=Math.ceil(seg.length/3.2);
    for(let j=0;j<bents;j++){
      const u=(j+.5)*seg.length/bents;
      seg.box(underDeck,u-.26,u+.26,-3.1,-.65,-1.84,-1.3);
    }
  }
  // Pull the high quay paving behind the full 1.62 m ramp run at the
  // crossing. Leave the sloping surface and curb cap to the approach.
  const apron=[...shoreline.map(xy),xy([-34.5,-9]),...northApronEdge,
    [-523.35,-237.46],xy([104,-7.75])];
  ground.floor(concrete,apron,.036);
  // The quayside and timber piles follow the surveyed coastline through the bends.
  for(let i=1;i<shoreline.length;i++){
    const seg=wall(xy(shoreline[i-1]),xy(shoreline[i]));
    seg.box(edge,0,seg.length,-.62,.035,-.14,.14);
    const n=Math.ceil(seg.length/2.45);
    for(let j=0;j<n;j++){
      const u=j*seg.length/n;
      seg.box(m.metal,u-.039,u+.039,.035,1.11,-.039,.039);
      if(j%2===0)seg.box(pile,u-.21,u+.21,-3.55,-.45,-.18,.18);
    }
    for(const h of [.28,.54,.80,1.10])seg.box(m.metal,0,seg.length,h-.019,h+.019,-.023,.023);
  }
  for(const [u,v] of bins){
    const [x,z]=xy([u,v]);
    turned(batch,iron,x,z,[[.04,.28],[.13,.32],[.87,.32],[.94,.35],[.99,.29],[.99,.20],[.70,.20]],16);
  }
  for(const [u,v] of benches){
    const [a,b]=benchEnds(u,v).map(xy);
    const w=wall(a,b),len=w.length;
    for(const x of [.18,len-.18]){
      for(const d of [-.22,.22]){
        const [px,,pz]=w.point(x,0,d);
        turned(batch,iron,px,pz,[[.04,.051],[.075,.051],[.075,.031],[.46,.031]],8);
      }
      w.box(iron,x-.043,x+.043,.412,.455,-.27,.25);
      w.box(iron,x-.03,x+.03,.43,.81,-.285,-.235);
    }
    for(let j=0;j<7;j++){
      const d=-.24+j*.071;
      w.box(iron,0,len,.45,.48,d,d+.056);
    }
    for(let j=0;j<5;j++){
      const y=.51+j*.072,d=-.245-j*.014;
      w.box(iron,0,len,y,y+.058,d-.034,d);
    }
  }
  bulkhead(batch,wall,parent,m);
  transitShed(batch,wall,parent,m);
  m.glazing.finish(parent,'Pier 1 shed glazing');
  washingtonRoad(batch,ground,wall,roads,concrete,m);
  washingtonSignal(batch,wall,solid,parent,m);
}
