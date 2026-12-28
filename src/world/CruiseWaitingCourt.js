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

export function buildWaitingCourt(batch,ground,frame,local,point,solid,parent,instanceFixture,banner,deck,tactile,grain){
  const slab=solid('#adb1ad'),edge=solid('#989c95'),white=solid('#ece9db'),red=solid('#a44e49');
  const steel=solid('#687472'),aluminum=solid('#abb6b3'),top=solid('#a5aaa4'),underside=solid('#545e5d');
  const soil=solid('#6d6150'),lamp=solid('#dee1d6');
  white.emissive.set('#666c71');slab.emissive.set('#32383b');aluminum.emissive.set('#353e40');top.emissive.set('#36423d');
  const box=(m,x1,x2,d1,d2,y1,y2)=>frame.box(m,x1,x2,y1,y2,-d2,-d1);
  const ringWorld=ring=>ring.map(([x,d])=>point(x,d));
  const floor=(m,ring,h)=>ground.floor(m,ringWorld(ring),h);
  const member=(m,a,b,width)=>beam(batch,m,frame.point(a[0],a[2],-a[1]),frame.point(b[0],b[2],-b[1]),width);
  // Continue the aggregate of the opposite curb through both walks.
  for(const finish of [slab,edge]){
    finish.map=grain;
    finish.userData.groundTiling=true;
  }
  const ramp=curbCut(ground,frame,point,slab,tactile,-13.40,-1,deck);
  floor(slab,lower,lowerY);
  const shade=solid('#87918e'),seam=solid('#8d9694');
  shade.map=grain;
  shade.userData.groundTiling=true;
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
  // Ease the two corners of the curb as the apron runs out from
  // the ramp. Keep both tangency points on the surveyed sidewalk.
  const [x,d]=ramp.at(-1),[u,v]=upper[4];
  const radius=.55;
  const slope=(u-x)/(v-d-radius);
  const steps=16,path=[[x,d,0,0]];
  for(let i=1;i<=steps;i++){
    const station=d+(v-d)*i/steps;
    const from=station-d,to=v-station;
    // Integrate the changing slope at each end of the splay.
    const t=Math.min(1,from/radius,to/radius);
    const shift=from<radius ? from*t/2 :
      to<radius ? v-d-radius-to*t/2 : from-radius/2;
    path.push([x+slope*shift,station,slope*t,Math.min(1,from/radius)]);
  }
  floor(slab,[...upper.slice(0,3),...ramp,...path.slice(1).map(([x,d])=>[x,d]),...upper.slice(5)],topY);
  const pours=16;
  for(let i=1;i<=pours;i++){
    const station=v+(upper[5][1]-v)*i/pours;
    path.push([u,station-.032,0,1],[u,station,0,1]);
  }
  // Close the two flare ends without spanning the lowered crossing.
  for(const [a,b] of [[0,1],[3,2]]){
    const [sx,sd]=ramp[a],rd=ramp[b][1];
    const top=frame.point(sx,topY,-sd),low=frame.point(sx,deck+.004,-sd);
    const toe=frame.point(sx,deck+.004,-rd);
    batch.triangle(underside,top,a===0?low:toe,a===0?toe:low);
  }
  let previous;
  for(const [i,[x,d,k,t]] of path.entries()){
    const scale=t/Math.hypot(1,k);
    const next=row([x,d],scale,-k*scale,t);
    if(previous){
      const cap=d<=v ? red : edge;
      const pan=i>steps && i%2===0 ? underside : channel;
      [cap,cap,underside,pan,seam,seam].forEach((m,j)=>{
        const surface=j===2 || j===5 ? batch : ground;
        surface.quad(m,next[j],previous[j],previous[j+1],next[j+1]);
      });
    }
    previous=next;
  }
  const back=local(...upper[5],...upper[6]);
  back.box(underside,0,back.length,deck-.10,topY-.017,-.10,.10);
  back.box(edge,0,back.length,topY-.017,topY+.008,-.086,.086);
  // Panel joints stop at the stair openings. Step the retaining face
  // back from its old footprint under a sloping precast coping.
  const stone=solid('#bac2bf');
  stone.map=grain;
  stone.userData={wallTiling:true,wallBasis:[frame.tz,-frame.tx]};
  for(const [a,b] of [[39,stairs[0]-1.48],[stairs[0]+1.48,stairs[1]-1.48],
    [stairs[1]+1.48,stairs[2]-1.48],[stairs[2]+1.48,106.4]]){
    box(underside,-22.34,-19.43,a,b,lowerY-.08,topY-.14);
    const n=Math.ceil((b-a)/2.6);
    for(let i=0;i<n;i++){
      const start=a+(b-a)*i/n,stop=a+(b-a)*(i+1)/n;
      box(stone,-22.45,-22.34,start+.012,stop-.012,lowerY+.078,topY-.18);
      box(underside,-22.405,-22.34,start,stop,lowerY-.08,lowerY+.078);
      box(steel,-22.405,-22.34,start,stop,topY-.18,topY-.14);
      box(edge,-22.50,-19.43,start,stop,topY-.14,topY-.028);
      batch.quad(slab,frame.point(-22.50,topY-.028,-start),frame.point(-22.16,topY,-start),
        frame.point(-22.16,topY,-stop),frame.point(-22.50,topY-.028,-stop));
      box(slab,-22.16,-19.43,start,stop,topY-.028,topY);
    }
    for(const d of [a,b]){
      batch.triangle(edge,frame.point(-22.50,topY-.028,-d),frame.point(-22.16,topY,-d),
        frame.point(-22.16,topY-.028,-d));
    }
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

  // Two continuous banks of pale panels in the pickup aerial. The
  // curb panorama shows a level leading edge between the mast heads.
  // Estimate the crossfall to a recessed gutter over the lower path.
  const near=49.15,bay=4.96,far=near+10*bay;
  const eave=lowerY+4.28;
  const canopy=(x,d,h)=>frame.point(x,eave+h,-d);
  const liner=solid('#899697'),reveal=solid('#303c43');
  liner.emissive.set('#39454e');
  top.color.set('#cdd8d7');
  top.map=grain;
  top.userData.groundTiling=true;
  const profile=[
    [-27.70,-.06],[-27.70,.15],[-27.58,.15],[-27.58,.11],
    [-25.47,-.065],[-25.47,-.17],[-25.17,-.17],[-25.17,-.065],
    [-23.06,.11],[-23.06,.15],[-22.94,.15],[-22.94,-.06],
    [-23.10,-.06],[-23.10,-.015],[-25.12,-.19],[-25.12,-.25],
    [-25.52,-.25],[-25.52,-.19],[-27.54,-.015],[-27.54,-.06]
  ];
  const skin=[aluminum,top,steel,top,steel,reveal,steel,top,steel,top,
    aluminum,steel,reveal,liner,steel,underside,steel,liner,reveal,steel];
  function section(d){return profile.map(([x,h])=>canopy(x,d,h))}
  const first=section(near),last=section(far);
  skin.forEach((mat,i)=>{
    const j=(i+1)%skin.length;
    batch.quad(mat,first[i],first[j],last[j],last[i]);
  });
  // Close the rake at each end and carry the channels across every
  // bay. Stay within the original roof width and surveyed mast line.
  for(const end of [first,last]){
    for(const [a,b,c,d] of [[0,1,2,3],[0,3,18,19],[18,3,4,17],
      [4,5,16,17],[5,6,15,16],[6,7,14,15],[7,8,13,14],[8,10,11,13],
      [8,9,10],[13,11,12]]){
      if(d===undefined)batch.triangle(aluminum,end[a],end[b],end[c]);
      else batch.quad(aluminum,end[a],end[b],end[c],end[d]);
    }
  }
  for(let i=0;i<=10;i++){
    const d=near+i*bay;
    for(const [x,u] of [[-27.58,-25.47],[-23.06,-25.17]]){
      member(aluminum,[x,d,eave+.12],[u,d,eave-.055],.055);
      member(steel,[x,d,eave-.044],[u,d,eave-.218],.069);
    }
    if(i===10)break;
    const c=d+bay/2;
    box(steel,-27.63,-27.43,c-.082,c+.082,lowerY,eave+2.09);
    // Taper the cantilever from the mast saddle to the road edge.
    const web=[[-27.63,-.59],[-25.32,-.44],[-23.02,-.21],[-23.02,.04],
      [-25.32,-.17],[-27.63,.04]];
    for(const side of [-1,1]){
      const q=web.map(([x,h])=>canopy(x,c+side*.055,h));
      batch.quad(steel,q[0],q[1],q[4],q[5]);
      batch.quad(steel,q[1],q[2],q[3],q[4]);
    }
    for(const j of [0,2]){
      const [x,h]=web[j],[u,k]=web[5-j];
      batch.quad(steel,canopy(x,c-.055,h),canopy(x,c+.055,h),
        canopy(u,c+.055,k),canopy(u,c-.055,k));
    }
    for(let j=1;j<=2;j++){
      const [x,h]=web[j-1],[u,k]=web[j];
      batch.quad(underside,canopy(x,c-.13,h),canopy(x,c+.13,h),
        canopy(u,c+.13,k),canopy(u,c-.13,k));
    }
    for(const off of [-bay/2,bay/2]){
      member(steel,[-27.53,c,eave+1.94],[-27.54,c+off,eave+.12],.048);
      member(steel,[-27.53,c,eave+1.94],[-23.06,c+off,eave+.12],.042);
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
