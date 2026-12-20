// Local metres along the mapped roof (OSM 1420095188) and toward the
// plaza. Eave scallops, support setbacks and heights fitted to the NPS
// photograph on the Alcatraz visitor information page.
import * as THREE from 'three';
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

// The NPS visitor-court view shows a straight tubular frame inside the
// scalloped canvas. Each half bay has a tight corner at both ribs, with
// the long edges pulled in between. Rise, cutback and sections estimated.
const span=pitch/2,railOffset=4.34;
const roofHeight=f=>4.84+.38*f+.075*(1-f*f);
function membrane(s,f){
  const t=s/span-Math.floor(s/span);
  const pull=4*t*(1-t)*f*f;
  return [s,f*(halfWidth-.34*pull),roofHeight(f)-.079*pull];
}
const point=([s,d,h])=>{
  const [x,z]=pierPoint(canopyPoint(s,d));
  return [x,h,z];
};
const steps=bays*20;
export const canopyShadowOutline=[1,-1].flatMap(side=>Array.from({length:steps+1},(_,i)=>{
  const [s,d,h]=membrane((side===1?i:steps-i)*length/steps,side);
  return [...canopyPoint(s,d),h];
}));

// One repeat between ribs. Tint the transmitted light as well as the
// surface so the welded seams and shaded bands read from underneath.
function canopyCloth(base){
  const canvas=document.createElement('canvas');
  canvas.width=256;canvas.height=512;
  const ctx=canvas.getContext('2d');
  const fold=ctx.createLinearGradient(0,0,256,0);
  for(const [t,c] of [[0,'#a69f94'],[.012,'#cdc8be'],[.07,'#f0efea'],[.4,'#ffffff'],
    [.92,'#efede8'],[.986,'#cecac3'],[1,'#a69f94']])fold.addColorStop(t,c);
  ctx.fillStyle=fold;ctx.fillRect(0,0,256,512);
  ctx.fillStyle='rgba(70,64,53,.25)';ctx.fillRect(127,0,2,512);
  for(const side of [-1,1]){
    const y=256*(1+side*railOffset/halfWidth);
    const shade=ctx.createLinearGradient(0,y-21,0,y+21);
    shade.addColorStop(0,'transparent');shade.addColorStop(.5,'rgba(53,54,56,.19)');
    shade.addColorStop(1,'transparent');
    ctx.fillStyle=shade;ctx.fillRect(0,y-21,256,42);
  }
  const cloth=base.clone(),map=new THREE.CanvasTexture(canvas);
  map.wrapS=THREE.RepeatWrapping;map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;
  // SurfaceBatch ground UVs are (x,-z). Project them back to roof metres.
  const [x,z]=pierPoint(far);
  function axis(s,d,size){
    const [u,v]=pierPoint(canopyPoint(s,d));
    const a=(u-x)/size,b=(z-v)/size;
    return [a,b,b*z-a*x];
  }
  const [u,v,w]=axis(0,1,2*halfWidth);
  map.matrixAutoUpdate=false;
  map.matrix.set(...axis(1,0,span),u,v,w+.5,0,0,1);
  cloth.userData.groundTiling=true;
  cloth.map=cloth.emissiveMap=map;
  cloth.emissiveIntensity=.42;
  return cloth;
}

// Round sections catch a highlight all the way around the rolled eave
// and along the two rails. Only the exposed ends need closure discs.
function tube(batch,mat,a,b,r,caps=false){
  const start=new THREE.Vector3(...point(a)),end=new THREE.Vector3(...point(b));
  const axis=end.clone().sub(start).normalize();
  const u=new THREE.Vector3(-axis.z,0,axis.x);
  if(u.lengthSq()<.0001)u.set(1,0,0);
  u.normalize();
  const v=axis.clone().cross(u);
  const n=r>.06?10:6;
  const rim=origin=>Array.from({length:n},(_,i)=>{
    const t=i*2*Math.PI/n;
    return origin.clone().addScaledVector(u,r*Math.cos(t)).addScaledVector(v,r*Math.sin(t)).toArray();
  });
  const lo=rim(start),hi=rim(end);
  for(let i=0;i<n;i++){
    const j=(i+1)%n;
    batch.quad(mat,lo[i],lo[j],hi[j],hi[i]);
    if(caps){
      batch.triangle(mat,lo[j],lo[i],start.toArray());
      batch.triangle(mat,hi[i],hi[j],end.toArray());
    }
  }
}

export function buildAlcatrazCanopy(batch,m){
  const cloth=canopyCloth(m.fabric);
  const enamel=m.white.clone();
  enamel.roughness=.47;
  enamel.emissive.set('#95989b');
  const pipe=(a,b,r,caps=false)=>tube(batch,enamel,a,b,r,caps);
  const rail=(s,side)=>[s,side*railOffset,roofHeight(side*railOffset/halfWidth)-.26];
  // The ridge tie catches the inboard forks beneath the transverse ribs.
  const ridge=roofHeight(0)-.143;
  pipe([.06,0,ridge],[length-.06,0,ridge],.044,true);
  for(const side of [-1,1]){
    pipe(rail(.04,side),rail(length-.04,side),.097,true);
    for(const s of stations){
      const d=side*postOffset;
      const [x,z]=pierPoint(canopyPoint(s,d));
      turned(batch,enamel,x,z,[[.057,.16],[.10,.16],[.13,.102],[3.00,.102],
        [3.025,.16],[3.09,.16],[3.11,.116],[3.30,.116],[3.33,.074],[3.36,.002]],12);
      turned(batch,m.steel,x,z,[[3.09,.136],[3.115,.136]],12);
      const joint=[s,d,3.19];
      for(const dir of [-1,1]){
        const tip=s+dir*span;
        pipe(joint,rail(s+dir*(span-.12),side),.054);
        pipe(joint,[tip-dir*.075,0,ridge],.043);
      }
      pipe(joint,rail(s,side),.053);
      pipe(joint,[s,d,roofHeight(d/halfWidth)-.065],.041);
    }
  }
  for(let i=0;i<=2*bays;i++){
    const s=i*span,end=i===0||i===2*bays;
    const r=end ? .093 : .059;
    const rib=f=>[s,f*halfWidth,roofHeight(f)-r];
    for(let j=-2;j<2;j++)pipe(rib(j/2),rib((j+1)/2),r,j===-2||j===1);
    for(const side of [-1,1]){
      const at=Math.max(.12,Math.min(length-.12,s));
      const seat=rail(at,side);
      pipe(seat,rib(side*railOffset/halfWidth),.063);
      tube(batch,m.rail,rail(at-.063,side),rail(at+.063,side),.116,true);
      // Two darker clamp rings bracket the saddle on the daylight edge.
      for(const offset of [-.052,.052]){
        const along=at+offset;
        tube(batch,m.steel,rail(along-.012,side),rail(along+.012,side),.12);
      }
    }
  }
  for(let i=0;i<steps;i++){
    const s0=i*length/steps,s1=(i+1)*length/steps;
    for(let j=-4;j<4;j++){
      const f=j/4,g=(j+1)/4;
      batch.quad(cloth,point(membrane(s0,f)),point(membrane(s1,f)),
        point(membrane(s1,g)),point(membrane(s0,g)));
    }
    for(const side of [-1,1]){
      const a=membrane(s0,side),b=membrane(s1,side);
      a[2]-=.024;b[2]-=.024;
      beam(batch,enamel,point(a),point(b),.052);
    }
  }
}
