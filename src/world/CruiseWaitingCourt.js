// Pier 27 pickup court. OSM footways 1217947942–54 locate the marked
// crossing, stairs and parallel walks. The shelter runs from 49 to 99 m
// on the terminal axis in the aerial. Elevations and framing are estimated
// from the April 2022 panoramas joR_Yvbv9fABakBXpQiwZw and Hnvq0Q6zfkEIDEKLvGcMsA.
import {curbCut} from './CruisePassengerWalk.js';
import * as THREE from 'three';
import {allowFootprint} from './WalkableFootprint.js';
import {beam,parkBench,turned} from './WaterfrontFixtures.js';
import {buildOrnamentalBeds} from './OrnamentalBeds.js';

const rect=(left,right,near,far)=>[[left,near],[right,near],[right,far],[left,far]];
const stairs=[44.55,73.05,103.0];
const lower=rect(-27.75,-24.25,42.9,104.65);
const upper=[[-19.45,39],[-14.6,39],[-13.40,42.5],[-13.40,46.5],[-15.45,50.1],
  [-15.45,106.4],[-19.45,106.4]];
const crossing=rect(-15.9,-.7,42.95,46.35);
const beds=[[50.4,57.1],[58.4,70.7],[86.9,100.7]];
const seats=[76.2,79.1,82.0,84.9];
const lights=[42.3,56.9,70.9,85.4,99.9];
const lowerY=.155,topY=1.11;
const court={id:'pier-27-waiting-court',name:'Pier 27 · Passenger waiting court'};
const stairRing=d=>rect(-25.35,-18.4,d-1.48,d+1.48);
export function waitingCourtZone(x,d){
  if(d>=39 && d<=106.4 && x>=-27.75 && x<=-13.4)return court;
  return d>42.95 && d<46.35 && x>=-13.4 && x<-.7 ? court : null;
}
export function allowWaitingCourt(extend,point,obstacle){
  for(const ring of [upper,lower,crossing,...stairs.map(stairRing)]){
    allowFootprint(ring.map(([x,d])=>point(x,d)),extend,.12,.30);
  }
  for(const d of stairs)for(const side of [-1.44,1.44]){
    for(let i=0;i<8;i++)obstacle(-22.76+i*.375,d+side,.055,'Waiting court stair rail');
  }
  for(const d of seats)for(const offset of [-.88,-.44,0,.44,.88])
    obstacle(-18.98,d+offset,.25,'Pickup court bench');
  for(const d of lights)obstacle(-18.91,d,.13,'Pickup court light');
  obstacle(-18.89,74.43,.29,'Pickup court bin');
  for(let i=0;i<10;i++)obstacle(-27.53,51.63+i*4.96,.11,'Waiting shelter mast');
}

export function buildWaitingCourt(batch,ground,frame,local,point,solid,parent,instanceFixture,banner,deck,tactile){
  const slab=solid('#adb1ad'),edge=solid('#989c95'),white=solid('#ece9db'),red=solid('#a44e49');
  const steel=solid('#687472'),aluminum=solid('#abb6b3'),top=solid('#a5aaa4'),underside=solid('#545e5d');
  const soil=solid('#6d6150'),lamp=solid('#dee1d6');
  white.emissive.set('#666c71');slab.emissive.set('#32383b');aluminum.emissive.set('#353e40');top.emissive.set('#36423d');
  const box=(m,x1,x2,d1,d2,y1,y2)=>frame.box(m,x1,x2,y1,y2,-d2,-d1);
  const ringWorld=ring=>ring.map(([x,d])=>point(x,d));
  const floor=(m,ring,h)=>ground.floor(m,ringWorld(ring),h);
  const member=(m,a,b,width)=>beam(batch,m,frame.point(a[0],a[2],-a[1]),frame.point(b[0],b[2],-b[1]),width);
  const ramp=curbCut(ground,frame,point,slab,tactile,-13.40,-1,deck);
  floor(slab,[...upper.slice(0,3),...ramp,...upper.slice(4)],topY);
  floor(slab,lower,lowerY);
  const shade=solid('#969994'),seam=solid('#8d9694');
  for(let d=40.5;d<106.4;d+=2.62)box(seam,-19.40,-15.46,d,d+.014,topY,topY+.004);
  for(let d=49.20;d<98.75;d+=4.96){
    const cast=[[-27.72,d+.03],[-23.30,d+.48],[-23.30,d+5.37],[-27.72,d+4.93]];
    batch.floor(shade,ringWorld(cast),lowerY+.004);
  }
  // The marked aisle is flush with the shallow transitions at either curb.
  for(let x=-13.25;x<-2.40;x+=1.49)box(white,x,x+.62,43.08,46.24,deck+.010,deck+.016);
  // Carry the red return and sloped pan through one mitred corner.
  // Match the high lip and low channel at the end of the ramp flare.
  // Widths are estimated from the Street View crossing.
  const channel=slab.clone();
  channel.color.set('#858e96');
  const row=([x,d],dx,dd,t=1)=>{
    const lip=topY+.004*t;
    const pt=(offset,h)=>frame.point(x+offset*dx,h,-d-offset*dd);
    const pan=(offset,h)=>pt(offset,deck+.004+t*h);
    return [pt(-.09,lip),pt(.084,lip),pt(.12,lip-.025*t),
      pan(.12,.007),pan(.49,.016),pan(.52,.006),pan(.52,0)];
  };
  const [x,d]=ramp.at(-1),[u,v]=upper[4],length=Math.hypot(u-x,v-d);
  const nx=(v-d)/length,nd=(x-u)/length;
  const start=row([x,d],0,0,0);
  // Each triangular flare rises from the road to the sidewalk.
  // Close the exposed edge between those levels without covering the ramp.
  for(const [a,b] of [[0,1],[3,2]]){
    const [sx,sd]=ramp[a],rd=ramp[b][1];
    const top=frame.point(sx,topY,-sd),low=frame.point(sx,deck+.004,-sd);
    const toe=frame.point(sx,deck+.004,-rd);
    batch.triangle(underside,top,a===0?low:toe,a===0?toe:low);
  }
  const shoulder=row([x+.15*(u-x),d+.15*(v-d)],nx,nd);
  const corner=row(upper[4],1,nd/(1+nx));
  const end=row(upper[5],1,0);
  for(const [a,b,cap] of [[start,shoulder,red],[shoulder,corner,red],[corner,end,edge]]){
    [cap,cap,underside,channel,seam,seam].forEach((m,i)=>
      batch.quad(m,b[i],a[i],a[i+1],b[i+1]));
  }
  const back=local(...upper[5],...upper[6]);
  back.box(underside,0,back.length,deck-.10,topY-.017,-.10,.10);
  back.box(edge,0,back.length,topY-.017,topY+.008,-.086,.086);
  for(const [a,b] of [[39,stairs[0]-1.48],[stairs[0]+1.48,stairs[1]-1.48],
    [stairs[1]+1.48,stairs[2]-1.48],[stairs[2]+1.48,106.4]]){
    box(edge,-22.5,-19.43,a,b,lowerY-.08,topY);
  }
  // Six treads join the two surveyed paths at each stair. Intermediate
  // landings let the upper and lower sidewalks stay level along their length.
  for(const d of stairs){
    floor(slab,rect(-25.35,-22.50,d-1.48,d+1.48),lowerY);
    floor(slab,rect(-20.31,-18.4,d-1.48,d+1.48),topY);
    for(let step=0;step<6;step++){
      const x=-22.50+step*.365,h=lowerY+(topY-lowerY)*(step+1)/7;
      floor(slab,rect(x,x+.365,d-1.48,d+1.48),h);
      box(edge,x,x+.025,d-1.48,d+1.48,h-.15,h);
    }
    for(const side of [-1.44,1.44]){
      member(steel,[-22.76,d+side,lowerY+.94],[-20.13,d+side,topY+.94],.048);
      for(const [x,h] of [[-22.5,lowerY],[-20.31,topY]])
        box(steel,x-.024,x+.024,d+side-.024,d+side+.024,h,h+1.01);
    }
  }
  const planting=beds.map(([near,far])=>({ring:rect(-21.63,-19.65,near,far),kind:'bronze',accent:'green',spacing:.64,scale:1.52}));
  for(const {ring} of planting){
    const [[left,near],,[right,far]]=ring;
    box(edge,left-.07,right+.07,near-.07,far+.07,topY,topY+.18);
    box(soil,left,right,near,far,topY+.18,topY+.19);
  }
  buildOrnamentalBeds(parent,planting,([x,d])=>point(x,d),topY+.19);
  const benchFrame=local(-19,74,-19,75);
  const poses=seats.map(d=>{
    const [x,z]=point(-18.98,d);
    return new THREE.Matrix4().makeRotationY(-Math.atan2(benchFrame.tz,benchFrame.tx))
      .scale(new THREE.Vector3(1.28,1,1)).setPosition(x,topY,z);
  });
  instanceFixture(parent,'Pickup court benches',poses,(batch,wall)=>parkBench(batch,wall,{
    iron:steel,slats:['#ad9d85','#a79781','#beb09b'].map(c=>solid(c))}));
  const [bx,bz]=point(-18.89,74.43);
  turned(batch,aluminum,bx,bz,[[topY,.24],[topY+.08,.31],[topY+.84,.31],[topY+.88,.24],
    [topY+.96,.18],[topY+.99,.35],[topY+1.04,.35],[topY+1.10,.02]],20);

  // The two runs of roof panels straddle the lower path. The masts stand
  // along the parking edge, with tension rods reaching back over each span.
  for(let i=0;i<10;i++){
    const d=49.15+i*4.96,c=d+2.48,roof=lowerY+4.28+(i%3===1?.15:0);
    box(top,-27.70,-22.94,d+.025,d+4.935,roof,roof+.10);
    box(underside,-27.7,-22.94,d+.03,d+.105,roof-.095,roof);
    box(steel,-27.63,-27.43,c-.082,c+.082,lowerY,roof+1.90);
    box(steel,-27.60,-23.04,c-.073,c+.073,roof-.17,roof);
    for(const off of [-2.31,2.31]){
      member(steel,[-27.54,c,roof+1.78],[-27.54,c+off,roof+.12],.048);
      member(steel,[-27.54,c,roof+1.78],[-23.12,c+off,roof+.12],.042);
    }
  }
  const flags=new THREE.InstancedMesh(new THREE.PlaneGeometry(.66,1.98),banner,lights.length);
  for(const [i,d] of lights.entries()){
    const [x,z]=point(-18.91,d);
    turned(batch,aluminum,x,z,[[topY,.17],[topY+.12,.17],[topY+.24,.098],[topY+6.58,.084]],12);
    box(steel,-19.60,-18.22,d-.045,d+.045,topY+6.47,topY+6.55);
    for(const dx of [-.68,.68]){
      box(aluminum,-19.13+dx,-18.69+dx,d-.12,d+.12,topY+6.46,topY+6.58);
      box(lamp,-19.10+dx,-18.72+dx,d-.10,d+.10,topY+6.43,topY+6.46);
    }
    const sign=local(-18.91,d,-17.91,d);
    flags.setMatrixAt(i,new THREE.Matrix4().makeRotationY(-Math.atan2(sign.tz,sign.tx))
      .setPosition(...sign.point(-.43,topY+4.98,.02)));
    for(const h of [4,6])sign.box(steel,-.80,0,topY+h,topY+h+.028,0,.038);
  }
  parent.add(flags);
  for(let d=48.8;d<107;d+=3.8){
    const stripe=local(-28.4,d,-32.6,d+3.85);
    stripe.box(white,0,stripe.length,.102,.108,-.045,.045);
  }
}
