// OSM 25489482 (building), 43008440 (quay), 91911714 (apron walk) and
// 132238426 (north passage). Local metres, centred on the main west doorway.
// Vertical dimensions and facade details are estimated from the street and bay photos.
import { allowFootprint } from './WalkableFootprint.js';
import { facadeLettering } from './FacadeLettering.js';
import { turned } from './WaterfrontFixtures.js';

const angle=Math.atan2(11,63.9),cs=Math.cos(angle),sn=Math.sin(angle);
const xy=([u,v])=>[-618.8+u*cs+v*sn,-262.1+u*sn-v*cs];
const rect=(a,b,v,z)=>[[a,v],[b,v],[b,z],[a,z]].map(xy);
const frontWalk=[[104.03,-2.49],[92.64,-2.32],[79.34,-2.27],[58.62,-2.19],
  [48.77,-2.16],[39.75,-2.19],[34.91,-4.14],[12.53,-4.44],[8.18,-4.48],[-23.83,-4.81],[-30.8,-4.5]];
// Keep the walking line clear of the row of bayside benches at the pier head.
const apron=[[39.75,-2.19],[40.09,17.05],[29.51,17.76],[29.42,54.28],[22.59,54.42],
  [23.33,122.64],[18.49,145.45],[13.66,172.32],[13.26,178.23],[13.45,187.09],
  [12.99,227.9],[11.95,228.88],[-20.77,228.80],[-21.2,228.97],[-20.2,227.33],
  [-19.75,104.25],[-21.7,24.68],[-26.11,16.71],[-26.02,13.79],[-25.85,.42],[-23.83,-4.81]];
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
const zone={id:'pier-one',name:'Pier 1 · Bayside History Walk'};
export function pierOneZone(x,z){
  const dx=x+618.8,dz=z+262.1,u=dx*cs+dz*sn,v=dx*sn-dz*cs;
  return u>=-35 && u<104 && v>-9 && v<234 ? zone:null;
}
function benchEnds(u,v){
  return v>229 ? [[u-1.02,v],[u+1.02,v]] : [[u,v-1.02],[u,v+1.02]];
}
export function allowPierOne(extend,colliders){
  for(const path of [frontWalk,apron]){
    for(let j=1;j<path.length;j++){
      const [a,b]=path[j-1],[c,d]=path[j],len=Math.hypot(c-a,d-b);
      const x=(c-a)/len,z=(d-b)/len,r=1.32;
      allowFootprint([[-.72,-r],[len+.72,-r],[len+.72,r],[-.72,r]].map(([s,t])=>xy([a+x*s-z*t,b+z*s+x*t])),extend,.08);
    }
  }
  // Walk from the promenade to the main doors beneath the bronze canopy.
  allowFootprint(rect(-3.95,3.95,-6.2,1.44),extend,.13);
  for(const [u,v] of benches){
    const [[x,z],[a,b]]=benchEnds(u,v).map(xy);
    colliders.push({minX:Math.min(x,a)-.25,maxX:Math.max(x,a)+.25,minZ:Math.min(z,b)-.25,maxZ:Math.max(z,b)+.25,name:'pier bench'});
  }
}

function archedBay(batch,w,m,u,r,rise,spring,top,depth,trim){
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
  function pane(u,width,lo,hi){
    w.box(m.reveal,u-width/2-.08,u+width/2+.08,lo-.07,hi+.07,-.22,.012);
    w.panel(m.glass,u-width/2,u+width/2,lo,hi,.023);
    for(const x of [-.25,0,.25])w.panel(m.metal,u+x*width-.021,u+x*width+.021,lo,hi,.038);
    const rows=Math.ceil((hi-lo)/.68);
    for(let i=1;i<rows;i++){const y=lo+(hi-lo)*i/rows;w.panel(m.metal,u-width/2,u+width/2,y,y+.036,.039);}
    w.box(m.trim,u-width/2-.10,u+width/2+.10,lo-.095,lo-.018,-.05,.10);
  }
  const passage=-25.85;
  for(const [a,b] of [[west,passage-2.68],[passage+2.68,-11.65],[11.65,east]]){
    w.box(m.stucco,a,b,.045,9.16,-.42,0);
    w.box(m.stucco,a,b,.045,9.16,-13.02,-12.61);
  }
  archedBay(batch,w,m,passage,2.68,.57,3.96,9.16,12.7,.14);
  for(const u of [passage-2.68,passage+2.68])w.box(m.reveal,u-.035,u+.035,.045,3.97,-12.85,.015);
  slab(m.reveal,passage-2.68,passage+2.68,.02,12.87,4.36);
  for(const u of [west,east])w.box(m.stucco,u-.10,u+.10,.045,9.40,-12.78,.02);
  for(const [a,b] of [[west,-11.65],[11.65,east]]){
    slab(m.roof,a,b,0,12.82,9.28);
    for(const [lo,hi,depth] of [[8.25,8.43,.16],[8.93,9.15,.34],[9.16,9.42,.21]])w.box(m.trim,a,b,lo,hi,-.48,depth);
  }
  for(const [a,b] of [[west,-11.65],[11.65,east]]){
    const count=Math.round((b-a)/1.65);
    for(let i=0;i<count;i++)pane(a+(i+.5)*(b-a)/count,.85,5.72,7.38);
  }
  for(const u of [-18.48,-15.22,14.3,17.5,23.1,26.3,31.7])pane(u,1.60,.30,4.10);
  for(const u of [-20.15,20.4,28.95]){
    w.box(m.stucco,u-.53,u+.53,.22,7.76,-.10,.14);
    for(let y=.66;y<7.75;y+=.57)w.panel(m.reveal,u-.52,u+.52,y,y+.022,.145);
  }
  const r=5.3,spring=4.35,rise=5.55,shoulder=12.27;
  for(const [a,b] of [[-11.65,-r],[r,11.65]]){
    w.box(m.stucco,a,b,.04,shoulder,-1.32,.0);
    w.box(m.trim,a,b,.10,.46,-.22,.16);
    w.box(m.trim,a,b,1.69,1.86,-.22,.12);
  }
  for(const u of [-8.15,8.15])pane(u,.68,1.98,3.70);
  archedBay(batch,w,m,0,r,rise,spring,shoulder,1.55,1.06);
  for(const side of [-r,r]){
    batch.quad(m.reveal,w.point(side,.04,0),w.point(side,spring,0),
      w.point(side,spring,-1.56),w.point(side,.04,-1.56));
  }
  // Recess the glazing and fanlight behind the stone archivolt.
  w.panel(m.glass,-r,r,.04,spring,-1.57);
  for(let i=0;i<24;i++){
    const p=t=>w.point(r*Math.cos(t),spring+rise*Math.sin(t),-1.57);
    batch.triangle(m.glass,w.point(0,spring,-1.57),p(i*Math.PI/24),p((i+1)*Math.PI/24));
  }
  for(const x of [-3.56,-1.78,0,1.78,3.56]){
    const hi=spring+rise*Math.sqrt(1-(x/r)**2);
    w.box(m.metal,x-.045,x+.045,2.82,hi,-1.60,-1.49);
  }
  for(const y of [2.71,4.36,6.38]){
    const span=r*Math.sqrt(1-(Math.max(0,y-spring)/rise)**2);
    w.box(m.metal,-span,span,y,y+.08,-1.60,-1.48);
  }
  for(let i=-3;i<=3;i++)w.box(m.metal,i*1.42-.045,i*1.42+.045,.04,2.70,-1.61,-1.47);
  w.box(m.metal,-4.9,4.9,2.75,3.36,-1.51,-.21);
  facadeLettering(parent,w,'PORT OF SAN FRANCISCO',0,3.09,-.2,6.9,.38,'#c5ba9c','Arial, sans-serif');
  for(const sign of [-1,1])for(let y=1.92;y<spring;y+=.49)w.box(m.trim,sign<0?-r-1.06:r,sign<0?-r:r+1.06,y,y+.46,-.10,.053);
  const roofline=[[-11.65,12.35],[-7.65,12.35],[0,15.00],[7.65,12.35],[11.65,12.35]];
  for(let i=1;i<roofline.length;i++){
    const [a,h]=roofline[i-1],[b,k]=roofline[i];
    batch.quad(m.stucco,w.point(a,shoulder,0),w.point(b,shoulder,0),w.point(b,k,0),w.point(a,h,0));
    batch.quad(m.roof,w.point(a,h,-12.8),w.point(b,k,-12.8),w.point(b,k,0),w.point(a,h,0));
    batch.quad(m.reveal,w.point(a,h-.47,.09),w.point(b,k-.47,.09),w.point(b,k-.18,.09),w.point(a,h-.18,.09));
    const blocks=Math.ceil((b-a)/.31);
    for(let j=0;j<blocks;j++){
      const t=(j+.5)/blocks,x=a+(b-a)*t,y=h+(k-h)*t;
      w.box(m.trim,x-.064,x+.064,y-.43,y-.23,.09,.19);
    }
    batch.quad(m.trim,w.point(a,h-.22,.14),w.point(b,k-.22,.14),w.point(b,k+.13,.14),w.point(a,h+.13,.14));
  }
  for(const u of [-11.65,11.65])w.box(m.stucco,u-.08,u+.08,9.15,12.34,-12.8,0);
  w.panel(m.stucco,-11.65,11.65,0,12.33,-12.8);
  for(const [a,b] of [[-7.65,0],[0,7.65]])
    batch.triangle(m.stucco,w.point(a,12.33,-12.8),w.point(b,12.33,-12.8),w.point(0,15,-12.8));
  facadeLettering(parent,w,'· PIER · 1 ·',0,11.98,.09,4.1,.86,'#5d5345');
  const [fx,fz]=xy([0,5.4]);turned(batch,m.trim,fx,fz,[[14.7,.066],[20.65,.037]],10);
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

function transitShed(batch,wall,parent,m){
  const ring=shed.map(xy);
  batch.floor(m.roof,ring,8.13);
  for(let j=1;j<ring.length;j++){
    const w=wall(ring[j],ring[j-1]),len=w.length;
    w.panel(m.stucco,0,len,.04,8.26);
    w.box(m.trim,0,len,8.16,8.36,-.15,.12);
    if(j===4){
      const third=len/3;
      for(let k=0;k<3;k++){
        const u=(k+.5)*third;
        w.box(m.trim,k*third-.13,k*third+.14,.06,8.50,-.13,.18);
        for(const [lo,hi] of [[1.00,3.54],[5.11,6.69]]){
          w.panel(m.glass,u-2.68,u+2.68,lo,hi,.022);
          for(let n=-2;n<=2;n++)w.panel(m.metal,u+n*.89-.03,u+n*.89+.03,lo,hi,.037);
          w.panel(m.metal,u-2.68,u+2.68,hi-.57,hi-.52,.04);
        }
      }
      batch.triangle(m.stucco,w.point(third,8.27,0),w.point(2*third,8.27,0),w.point(len/2,9.81,0));
      for(const [a,h,b,k] of [[third,8.27,len/2,9.81],[len/2,9.81,2*third,8.27]]){
        batch.quad(m.trim,w.point(a,h,.1),w.point(b,k,.1),w.point(b,k+.20,.1),w.point(a,h+.20,.1));
        batch.quad(m.roof,w.point(a,h,-3),w.point(b,k,-3),w.point(b,k,0),w.point(a,h,0));
      }
      facadeLettering(parent,w,'· PIER 1 ·',len/2,8.00,.07,4.4,.78,'#55544b');
    }else if(len>10){
      const n=Math.max(2,Math.round(len/5.0)),pitch=len/n;
      for(let k=0;k<n;k++){
        const u=k*pitch;
        w.box(m.trim,u,u+.21,.08,8.28,-.18,.16);
        for(const [lo,hi] of [[1.45,4.36],[6.10,7.30]]){
          w.panel(m.glass,u+.56,u+pitch-.27,lo,hi,.025);
          for(let h=1;h<4;h++)w.panel(m.metal,u+h*pitch/4,u+h*pitch/4+.045,lo,hi,.039);
          w.panel(m.metal,u+.56,u+pitch-.27,hi-.63,hi-.57,.041);
        }
      }
    }
  }
}

export function buildPierOne(batch,ground,wall,solid,parent,reflection){
  const m={stucco:solid('#e1d9c9'),trim:solid('#efe8d8'),reveal:solid('#aca89e'),
    metal:solid('#464a46',.43),glass:reflection.clone(),roof:solid('#8e908b')};
  m.glass.color.set('#242f31');
  m.glass.reflectivity=.14;
  m.stucco.emissive.set('#c7beae');m.stucco.emissiveIntensity=.28;
  m.trim.emissive.set('#e3dbca');m.trim.emissiveIntensity=.28;
  const deck=solid('#b8b8ad'),edge=solid('#8a9087'),pile=solid('#514f45'),wood=solid('#887359');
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
  ground.floor(deck,[...shoreline,[-34.5,-9],[104,-8.5]].map(xy),.036);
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
  for(const [u,v] of benches){
    const [a,b]=benchEnds(u,v),w=wall(xy(a),xy(b));
    for(const x of [.23,1.81])w.box(m.metal,x-.052,x+.052,.04,.88,-.22,.23);
    for(let j=0;j<4;j++)w.box(wood,0,2.04,.445,.495,-.25+j*.12,-.15+j*.12);
    for(const y of [.60,.75])w.box(wood,0,2.04,y,y+.11,-.23,-.17);
  }
  bulkhead(batch,wall,parent,m);
  transitShed(batch,wall,parent,m);
  washingtonSignal(batch,wall,solid,parent,m);
}
