// OSM headhouse 288472570, pier 1434129578 and public footways 425516683
// and 714889917. Heights and molding profiles are fitted to the landward photo.
import {DoubleSide,MeshBasicMaterial} from 'three';
import {beam,finishPierTimber,turned} from './WaterfrontFixtures.js';

const frontLeft = [37.89,-263.37], frontRight = [50.76,-247.17];
const axisLength = Math.hypot(frontRight[0]-frontLeft[0],frontRight[1]-frontLeft[1]);
const cos = (frontRight[0]-frontLeft[0])/axisLength, sin = (frontRight[1]-frontLeft[1])/axisLength;
const center = [(frontLeft[0]+frontRight[0])/2,(frontLeft[1]+frontRight[1])/2];
function archPlan(x,depth) {
  return [center[0]+cos*x-sin*depth,center[1]+sin*x+cos*depth];
}

const inland = [[-37.6,-211.5],[-19.1,-213.8],[-11.8,-228],[12.8,-277],[43.1,-338.0],[57.9,-366.7],[77.3,-405.8],[86.5,-410.3]];
const promenadeRail = [[103.1,-405.3],[103.64,-398.36],[103.87,-384.37],
  [103.72,-372.61],[91.01,-348.08],[49.69,-328.35],[22.11,-274.1],[2.51,-235.55],[5.38,-231.71]];
const dockRail = [[-2.65,-223.63],[5.29,-229.94],[5.38,-231.71],[19.18,-242.4],
  [18,-243.86],[21.39,-247.65],[23.98,-251.5],[28.92,-259.42],[32.24,-264.52],
  [39.11,-271.08],[49.58,-274.98],[52.2,-271.79],[45.96,-266.64],[57.27,-252.06],
  [58.84,-253.19],[62.01,-249.05],[43.24,-234.42],[38.13,-234.69],[7.27,-210.85],
  [6.88,-211.15],[3.69,-208.73],[-2.33,-200.72]];
// Approach the headhouse along the mapped east footway. The historical
// transfer ramp and hoist are viewed from the adjacent public deck.
export const ferryArchWalkEdge = [...inland,...promenadeRail,
  [19.18,-242.4],archPlan(-5.5,22.4),archPlan(7,22.4),[25.5,-235.0],
  [7.0,-219.2],[-5.6,-204.6],[-17.6,-203.8]];

function buildHeadhouse(batch,frame,solid) {
  const stucco=solid('#e4ddc9'), trim=solid('#f2ebd7'), recess=solid('#bcb39f');
  const soffit=solid('#bcbaa9'), roof=solid('#706e65');
  stucco.emissive.set('#827e71');
  trim.emissive.set('#938e80');
  const half=axisLength/2, depth=7.90, spring=4.14, radius=5.22;
  const crown=x=>11.78+1.85*Math.max(0,1-Math.abs(x)/7.15);
  const p=(x,y,z)=>frame.point(x,y,z);
  for(const side of [-1,1]) {
    const ends=[side*radius,side*half].sort((a,b)=>a-b);
    frame.box(stucco,...ends,.05,spring,-depth,0);
    const x=side*half;
    batch.quad(stucco,p(x,spring,0),p(x,11.78,0),p(x,11.78,-depth),p(x,spring,-depth));
    const q=side*(half-.93);
    for(let i=0;i<15;i++){
      const w=i%2===0?1.83:1.55,y=.16+i*.721;
      for(const z of [0,-depth]) frame.box(trim,q-w/2,q+w/2,y,y+.665,z-.07,z+.07);
    }
  }
  const inner=(angle,r,z)=>p(r*Math.cos(angle),spring+r*Math.sin(angle),z);
  const strips=36;
  for(let i=0;i<strips;i++) {
    const a=Math.PI*i/strips,b=Math.PI*(i+1)/strips;
    batch.quad(soffit,inner(a,radius,0),inner(b,radius,0),inner(b,radius,-depth),inner(a,radius,-depth));
    for(const [z,out] of [[0,1],[-depth,-1]]) {
      const x=radius*Math.cos(a),next=radius*Math.cos(b);
      batch.quad(stucco,inner(a,radius,z),inner(b,radius,z),p(next,crown(next),z),p(x,crown(x),z));
      for(const [r1,z1,r2,z2,mat] of [[radius,0,radius+.14,.13,recess],
        [radius+.14,.13,radius+.42,.20,trim],[radius+.42,.20,radius+.52,.04,stucco]]) {
        batch.quad(mat,inner(a,r1,z+out*z1),inner(b,r1,z+out*z1),
          inner(b,r2,z+out*z2),inner(a,r2,z+out*z2));
      }
    }
  }
  for(const side of [-1,1]) {
    const x=side*radius,outer=side*half,knee=side*7.15;
    for(const [z,out] of [[0,1],[-depth,-1]]) {
      for(const [a,b] of [[x,knee],[knee,outer]]) {
        batch.quad(stucco,p(a,spring,z),p(b,spring,z),p(b,crown(b),z),p(a,crown(a),z));
      }
      const q=side*(half-.93);
      frame.box(trim,q-.98,q+.98,10.94,11.43,z-.12,z+.12);
      // Raised medallion centered on the capital above the rusticated pier.
      for(let j=0;j<12;j++){
        const a=Math.PI*j/6,b=Math.PI*(j+1)/6;
        const rim=(angle,r,d)=>p(q+Math.cos(angle)*r,11.17+Math.sin(angle)*r,z+out*d);
        batch.quad(recess,rim(a,.13,.125),rim(b,.13,.125),rim(b,.18,.145),rim(a,.18,.145));
      }
      const strip=[x,side*(radius+.42)].sort((a,b)=>a-b);
      frame.box(trim,...strip,.10,spring,z-.12,z+.12);
    }
  }
  // Horizontal returns at both ends of the shallow gable, with shadow
  // beneath the projecting cornice and individual dentils on its underside.
  const bends=[-half,-7.15,0,7.15,half];
  for(let i=1;i<bends.length;i++) {
    const a=bends[i-1],b=bends[i],ya=crown(a),yb=crown(b);
    batch.quad(roof,p(a,ya+.42,.62),p(b,yb+.42,.62),p(b,yb+.42,-depth-.62),p(a,ya+.42,-depth-.62));
    for(const [z,out] of [[0,1],[-depth,-1]]) {
      const profile=[[-1.13,.015],[-1.08,.10],[-1.00,.10],[-.94,.035],[-.7,.04],[-.51,.19],[-.18,.20],[-.12,.48],[.19,.62],[.42,.62]];
      for(let j=1;j<profile.length;j++) {
        const [h1,d1]=profile[j-1],[h2,d2]=profile[j];
        batch.quad(j===7?recess:trim,p(a,ya+h1,z+out*d1),p(b,yb+h1,z+out*d1),
          p(b,yb+h2,z+out*d2),p(a,ya+h2,z+out*d2));
      }
      const count=Math.round((b-a)/.48);
      for(let j=0;j<count;j++){
        const x=a+(j+.5)*(b-a)/count,y=crown(x);
        frame.box(trim,x-.087,x+.087,y-.38,y-.14,z-.265,z+.265);
      }
    }
  }
  for(const x of [-half,half])frame.box(trim,x-.45,x+.45,11.62,12.19,-depth-.61,.61);
  // Low engine-house wing, offset behind the left pier.
  frame.box(stucco,-half-3.20,-half,.03,5.23,-depth+.56,-.74);
  frame.box(trim,-half-3.44,-half+.07,5.14,5.49,-depth+.32,-.48);
  frame.box(roof,-half-3.27,-half,5.49,5.55,-depth+.45,-.59);
}

function buildDeckRail(wall,point,line,post,cap,mesh,piles) {
  for(let i=1;i<line.length;i++){
    const side=wall(point(...line[i-1]),point(...line[i])),length=side.length;
    const bays=Math.max(1,Math.ceil(length/2.75));
    side.box(cap,0,length,1.08,1.20,-.076,.076);
    side.box(post,0,length,.26,.35,-.054,.054);
    for(let j=0;j<bays;j++){
      const x=length*j/bays;
      side.box(post,x-.067,x+.067,.075,1.14,-.068,.068);
      side.panel(mesh,x+.065,(j+1)*length/bays-.065,.34,1.08);
      if(piles) {
        const [wx,,wz]=side.point(x,0,.07);
        const radius=.19+.04*((j+i)%3);
        const tidalMark=-1.42+.08*Math.sin(2.7*j+i);
        turned(side.batch,piles.damp,wx,wz,[[-3.02,radius*1.03],[tidalMark,radius]],10);
        turned(side.batch,piles.timber,wx,wz,[[tidalMark,radius],[-.23,radius*.98]],10);
        side.box(piles.timber,x-.14,x+.14,-.46,-.24,-.70,.48);
        if((j+i)%3===0) {
          beam(side.batch,piles.timber,side.point(x,-1.57,-.23),
            side.point(x+length/bays,-.42,-.23),.16);
        }
      }
    }
    if(piles){
      side.box(piles.timber,0,length,-.47,-.19,-.15,.15);
      side.box(cap,0,length,-.19,.075,-.23,.23);
    }
  }
}

export function buildPier43(batch,point,wall,solid,boards,mesh) {
  const wood=solid('#6b5b48'),cap=solid('#807566'),iron=solid('#514c47');
  const frame=wall(point(...center),point(...archPlan(1,0)));
  finishPierTimber(frame,wood,cap);
  batch.floor(boards,dockRail.map(q=>point(...q)),.104);
  // The main apron borders the historical track pit. Repeated sleepers and
  // continuous steel rails leave an unobstructed view through the arch.
  frame.box(wood,-3.01,3.01,.11,.18,-depthBehindArch,21.8);
  for(let z=-depthBehindArch;z<21.8;z+=.72)frame.box(cap,-2.80,2.80,.18,.245,z,z+.18);
  for(const x of [-.7175,.7175])frame.box(iron,x-.045,x+.045,.24,.34,-depthBehindArch,21.8);
  for(const x of [-3.08,3.08]){
    buildDeckRail(wall,point,[archPlan(x,-depthBehindArch),archPlan(x,21.8)],wood,cap,mesh);
  }
  buildDeckRail(wall,point,[archPlan(-3.08,21.8),archPlan(3.08,21.8)],wood,cap,mesh);
  const piles={timber:solid('#514d43'),damp:solid('#394d3e')};
  finishPierTimber(frame,piles.timber,piles.damp);
  buildDeckRail(wall,point,dockRail.slice(1),wood,cap,mesh,piles);
  // Let the shared moving wave surface show through the fixed wharf shadow.
  const shade=new MeshBasicMaterial({color:'#18372f',transparent:true,opacity:.51,
    depthWrite:false,side:DoubleSide});
  batch.floor(shade,dockRail.map(([u,d])=>point(u-.86,d-1.25)),-2.18);
  buildDeckRail(wall,point,promenadeRail,iron,cap,mesh);
  const concrete=solid('#8c9189');
  for(let i=1;i<promenadeRail.length;i++) {
    const seawall=wall(point(...promenadeRail[i-1]),point(...promenadeRail[i]));
    seawall.box(concrete,0,seawall.length,-2.42,.09,-.18,.18);
  }
  const enamel=solid('#4e595a'),lantern=solid('#f5e5ba');
  for(const [x,z] of [[7.9,6.4],[8.1,16.3]]) {
    const [wx,wz]=point(...archPlan(x,z));
    turned(batch,enamel,wx,wz,[[.11,.14],[.28,.14],[.47,.087],[3.88,.06],[4.02,.14]],12);
    turned(batch,lantern,wx,wz,[[4.02,.14],[4.45,.21],[4.50,.19]],8);
    turned(batch,enamel,wx,wz,[[4.45,.23],[4.53,.23],[4.63,.08],[4.68,0]],8);
  }
  buildHeadhouse(batch,frame,solid);
}
const depthBehindArch=8.4;
