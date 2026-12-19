// Local metres along the mapped roof (OSM 1420095188) and toward the
// plaza. Eave scallops, support setbacks and heights fitted to the NPS
// photograph on the Alcatraz visitor information page.
import plan from './AlcatrazLandingPlan.json';
import {pierPoint} from './PierOne.js';
import {beam,turned} from './WaterfrontFixtures.js';

const [farBay,farCourt,nearCourt,,nearBay]=plan.canopy;
const middle=(a,b)=>a.map((v,i)=>(v+b[i])/2);
const far=middle(farBay,farCourt),near=middle(nearBay,nearCourt);
const length=Math.hypot(near[0]-far[0],near[1]-far[1]);
const du=(near[0]-far[0])/length,dv=(near[1]-far[1])/length;
const halfWidth=5.08,bays=5,pitch=length/bays;

export function canopyPoint(s,d){
  return [far[0]+s*du+d*dv,far[1]+s*dv-d*du];
}

const stations=Array.from({length:bays},(_,i)=>(i+.5)*pitch);
const postOffset=2.94;
export const canopyColumns=stations.flatMap(s=>[-postOffset,postOffset].map(d=>canopyPoint(s,d)));

// The membrane is tensioned to the end hoops and to two clips per structural bay.
function membrane(s,fraction){
  const sag=Math.sin(2*Math.PI*s/pitch)**2;
  const d=fraction*(halfWidth-.32*sag);
  const height=4.82+.32*fraction+.11*(1-fraction*fraction)-.16*sag*fraction*fraction;
  return [s,d,height];
}
const point=([s,d,h])=>{
  const [x,z]=pierPoint(canopyPoint(s,d));
  return [x,h,z];
};
const fabricPoint=(s,f)=>point(membrane(s,f));
const steps=bays*16;
export const canopyShadowOutline=[1,-1].flatMap(side=>Array.from({length:steps+1},(_,i)=>{
  const [s,d,h]=membrane((side===1?i:steps-i)*length/steps,side);
  return [...canopyPoint(s,d),h];
}));

export function buildAlcatrazCanopy(batch,m){
  const tie=(a,b,width)=>beam(batch,m.white,point(a),point(b),width);
  for(const s of stations){
    for(const d of [-postOffset,postOffset]){
      const [x,z]=pierPoint(canopyPoint(s,d));
      turned(batch,m.white,x,z,[[.057,.16],[.10,.16],[.12,.105],[3.02,.105],
        [3.04,.15],[3.11,.15],[3.14,.093]],12);
      const joint=[s,d,3.09];
      for(const dir of [-1,1]){
        const tip=s+dir*pitch/2;
        tie(joint,[tip,d,membrane(tip,d/halfWidth)[2]-.14],.086);
        tie(joint,[tip,0,membrane(tip,0)[2]-.12],.059);
      }
      tie(joint,[s,Math.sign(d)*halfWidth,membrane(s,Math.sign(d))[2]-.09],.074);
    }
  }
  // Rails track the underside. Each straight member meets the next at a brace.
  for(const d of [-postOffset,0,postOffset]){
    const h=membrane(0,d/halfWidth)[2]-.12;
    tie([0,d,h],[length,d,h],d===0 ? .069 : .105);
  }
  for(let i=0;i<steps;i++){
    const s0=i*length/steps,s1=(i+1)*length/steps;
    for(let j=0;j<4;j++){
      const f0=j*.5-1,f1=f0+.5;
      batch.quad(m.fabric,fabricPoint(s0,f0),fabricPoint(s1,f0),fabricPoint(s1,f1),fabricPoint(s0,f1));
    }
    for(const side of [-1,1])beam(batch,m.white,fabricPoint(s0,side),fabricPoint(s1,side),.046);
  }
  for(let i=0;i<=2*bays;i++){
    const s=i*length/(2*bays);
    for(let j=0;j<4;j++){
      const a=membrane(s,j*.5-1),b=membrane(s,j*.5-.5);
      a[2]-=.038;b[2]-=.038;
      tie(a,b,i%2===0 ? .086 : .04);
    }
  }
}
