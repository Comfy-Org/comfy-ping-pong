// Local metres parallel to the Pier 35 facade, with depth increasing towards Bay Street.
// OSM crossing 196831125, platforms 556413477/472, boarding pads 675498905/904.
// The March 2026 street-level photograph fixes the seaward shelter elevation.
import * as THREE from 'three';
import {allowFootprint} from './WalkableFootprint.js';
import {beam,turned} from './WaterfrontFixtures.js';
import {facadeLettering} from './FacadeLettering.js';

const stops=[
  {end:34.15,north:11.67,pad:.70,depth:25.15,sign:1,centre:18.1,junction:41.14},
  {end:32.97,north:-.30,pad:-10.86,depth:35.74,sign:-1,centre:24.0,junction:39.72},
];
const crossAt=d=>44.19-(d-3.63)*.1467;
const crossing=[[crossAt(3.6)-1.9,3.6],[crossAt(3.6)+1.9,3.6],
  [crossAt(46.71)+1.9,46.71],[crossAt(46.71)-1.9,46.71]];
const floor=.129,road=-.080,raised=road+.864;
const zone={id:'bay-street-stop',name:'The Embarcadero & Bay · F Market & Wharves'};

export function bayStopZone(s,d){
  if(Math.abs(s-crossAt(d))<2.1 && d>=7 && d<=43)return zone;
  return stops.some(t=>s>=t.pad-2.8 && s<t.junction && Math.abs(d-depthAt(t,s))<1.96)?zone:null;
}

function depthAt(t,s){return t.depth-(s-t.north)*.015;}
function strip(t,a,b,half){
  return [[a,depthAt(t,a)-half],[b,depthAt(t,b)-half],[b,depthAt(t,b)+half],[a,depthAt(t,a)+half]];
}
function outlines(t){
  return {
    approach:strip(t,t.end-.4,t.junction+1,.84),
    platform:strip(t,t.north-.2,t.end,1.73),
    ramp:strip(t,t.pad-.22,t.north+.42,1.10),
    pad:strip(t,t.pad-2.64,t.pad+.14,1.27),
  };
}
function fixtureLines(t){
  const d=depthAt(t,t.centre)+.14*t.sign,lines=[];
  // Each shelter has an open centre, end screens and a double seat on one side.
  for(const x of [-1.93,1.93])lines.push([[t.centre+x,d-.80],[t.centre+x,d+.80],'Shelter end']);
  lines.push([[t.centre+.38*t.sign,d-.32*t.sign],[t.centre+1.5*t.sign,d+.14*t.sign],'Shelter seats']);
  for(const [a,b,offset,name] of [[t.north+.18,t.end-.35,-1.50,'Island rail'],
    [t.pad-2.48,t.north-.15,-1.03,'Boarding ramp rail']]){
    lines.push([[a,depthAt(t,a)+offset*t.sign],[b,depthAt(t,b)+offset*t.sign],name]);
  }
  return lines;
}
export function allowBayStop(point,extend,colliders){
  const allow=ring=>allowFootprint(ring.map(([s,d])=>point(s,d)),extend,.10,.19);
  allow(crossing);
  for(const stop of stops){
    Object.values(outlines(stop)).forEach(allow);
    for(const [a,b,name] of fixtureLines(stop)){
      const A=point(...a),B=point(...b),n=Math.ceil(Math.hypot(B[0]-A[0],B[1]-A[1])/.62);
      const at=t=>A.map((v,i)=>v+(B[i]-v)*t);
      for(let j=0;j<n;j++){
        const [x,z]=at(j/n),[u,v]=at((j+1)/n),pad=name==='Shelter seats'?.21:.055;
        colliders.push({name,minX:Math.min(x,u)-pad,maxX:Math.max(x,u)+pad,minZ:Math.min(z,v)-pad,maxZ:Math.max(z,v)+pad});
      }
    }
  }
}

function islandShelter(batch,w,parent,{metal,roof,seat,glass}){
  const point=(u,y,d)=>w.point(u,floor+y,d);
  const top=u=>3.04-.063*u*u;
  for(let i=0;i<8;i++){
    const a=-2.88+i*.72,b=a+.72;
    batch.quad(roof,point(a,top(a),-.99),point(b,top(b),-.99),point(b,top(b),.99),point(a,top(a),.99));
    for(const d of [-1.01,1.01])beam(batch,metal,point(a,top(a),d),point(b,top(b),d),.068);
    beam(batch,metal,point(a,top(a),-1.02),point(a,top(a),1.02),.054);
  }
  beam(batch,metal,point(2.88,top(2.88),-1.02),point(2.88,top(2.88),1.02),.054);
  for(const u of [-1.93,1.93]){
    for(const d of [-.8,.8]){
      const [x,,z]=point(u,0,d);
      turned(batch,metal,x,z,[[floor,.079],[floor+.06,.077],[floor+.12,.068],[floor+top(u)-.022,.068]],10);
    }
    batch.quad(glass,point(u,.16,-.76),point(u,.16,.76),point(u,2.1,.76),point(u,2.1,-.76));
    batch.quad(metal,point(u,.17,-.75),point(u,.17,.75),point(u,.76,.75),point(u,.76,-.75));
    for(const h of [.16,.76,2.12])beam(batch,metal,point(u,h,-.8),point(u,h,.8),.058);
    beam(batch,metal,point(u,2.15,-.72),point(u*.53,top(u*.53),-.72),.040);
  }
  w.box(metal,-1.88,1.88,2.05+floor,2.21+floor,-.79,-.71);
  facadeLettering(parent,w,'BAY & THE EMBARCADERO',0,2.127+floor,-.70,2.46,.105,'#505754','Arial');
  w.box(metal,.42,1.47,floor+.29,floor+.35,-.20,.06);
  for(const u of [.66,1.23]){
    w.box(metal,u-.038,u+.038,floor,floor+.45,-.14,-.045);
    for(let i=0;i<5;i++){
      const d=-.34+i*.087;
      w.box(seat,u-.25,u+.25,floor+.44,floor+.48,d,d+.079);
      w.box(seat,u-.25,u+.25,floor+.49+i*.074,floor+.553+i*.074,-.32-i*.016,-.28-i*.016);
    }
  }
}

export function buildBayStop(batch,ground,wall,point,coordinates,parent,solid,materials){
  const {concrete,roads,trim}=materials;
  const metal=solid('#a4a5a0'),roof=solid('#abbcb4'),seat=solid('#b9b8a7'),yellow=solid('#d7b65e'),rail=solid('#557779');
  roof.emissive.set('#899b8e');roof.emissiveIntensity=.54;
  const glass=new THREE.MeshBasicMaterial({color:'#bcc5bb',transparent:true,opacity:.31,depthWrite:false,side:THREE.DoubleSide});
  const draw=(polygon,h,mat)=>ground.floor(mat,polygon.map(p=>point(...p)),h);
  draw(crossing,road,roads);
  // The aprons meet the raised sidewalk at its lip and fall to road level
  // over the first metre of each marked crossing, leaving the gutter continuous.
  for(const [lip,run] of [[7.10,1.18],[42.05,-1.18]]){
    const toe=lip+run;
    const polygon=[[crossAt(lip)-1.88,lip],[crossAt(lip)+1.88,lip],[crossAt(toe)+1.88,toe],[crossAt(toe)-1.88,toe]];
    draw(polygon,(x,z)=>{
      const d=coordinates(x,z)[1];
      return THREE.MathUtils.lerp(.061,road+.003,THREE.MathUtils.clamp((d-lip)/run,0,1));
    },concrete);
  }
  // Keep markings off the two track beds, letting the rails run across the crossing.
  for(const [near,far] of [[7.6,24],[35.3,43.3]]){
    for(let d=near;d<far;d+=1.23){
      const a=crossAt(d),b=crossAt(d+.44);
      draw([[a-1.79,d],[a+1.79,d],[b+1.79,d+.44],[b-1.79,d+.44]],road+.012,trim);
    }
  }
  for(const t of stops){
    const {platform,approach,ramp,pad}=outlines(t);
    const climb=s=>THREE.MathUtils.lerp(floor,raised,THREE.MathUtils.clamp((t.north-s)/(t.north-t.pad),0,1));
    for(const [poly,height] of [[platform,()=>floor],[ramp,climb],[pad,()=>raised],
      [approach,s=>THREE.MathUtils.lerp(floor,road,(THREE.MathUtils.clamp(s,t.end,t.junction)-t.end)/(t.junction-t.end))]]){
      draw(poly,(x,z)=>height(coordinates(x,z)[0]),concrete);
      for(let j=0;j<4;j++){
        const a=poly[j],b=poly[(j+1)%4],A=point(...a),B=point(...b);
        batch.quad(concrete,[A[0],road,A[1]],[B[0],road,B[1]],[B[0],height(b[0]),B[1]],[A[0],height(a[0]),A[1]]);
      }
    }
    const edge=(a,b,offset,h)=>{
      const stripe=strip(t,a,b,.055).map(([s,d])=>[s,d+offset*t.sign]);draw(stripe,h+.004,yellow);
    };
    edge(t.north+.08,t.end-.08,1.45,floor);edge(t.pad-2.58,t.pad,1.13,raised);
    const frame=wall(point(t.centre,depthAt(t,t.centre)+.14*t.sign),point(t.centre+t.sign,depthAt(t,t.centre+t.sign)+.14*t.sign));
    islandShelter(batch,frame,parent,{metal,roof,seat,glass});
    for(const [x,text] of [[-.90,'STAY BEHIND YELLOW LINE'],[1.05,'S.F. MUNICIPAL RAILWAY']]){
      const stopMark=facadeLettering(parent,frame,text,x,floor+.009,1.31,1.74,.101,'#37362c','Arial');
      stopMark.rotateX(-Math.PI/2);
    }
    for(const [a,b,name] of fixtureLines(t).filter(line=>line[2].endsWith('rail'))){
      const n=Math.ceil((b[0]-a[0])/2.6);
      const peg=(f,h)=>{
        const s=a[0]+(b[0]-a[0])*f,d=a[1]+(b[1]-a[1])*f,[x,z]=point(s,d);
        return [x,(name==='Island rail'?floor:climb(s))+h,z];
      };
      for(let j=0;j<=n;j++){
        beam(batch,rail,peg(j/n,0),peg(j/n,1.01),.054);
        if(j<n)for(const h of [.54,1.01])beam(batch,rail,peg(j/n,h),peg((j+1)/n,h),.048);
      }
    }
  }
}
