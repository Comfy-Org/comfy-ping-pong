// OSM 1217947941/49 and 1452729729 join the garden refuge to the lower court.
// Paint, tactile pads and parking entrances follow the April 2022 panorama
// uHkQ5HKbNlqOrU9vsOcW5g and the aerial. The connecting grade is estimated.
import * as THREE from 'three';
import {allowFootprint} from './WalkableFootprint.js';
import {turned} from './WaterfrontFixtures.js';
import {offsetPath} from './MissionCrossing.js';

const axis=[[-81.4,38.6],[-77.2,38.6],[-64.2,38.5],[-47.9,38.2],[-26.4,38.2]];
const nearEnd=axis[0][0],farEnd=axis.at(-1)[0],width=1.68;
const lowerLink=[[-28.05,37.05],[-24.70,37.05],[-24.35,45.2],[-27.8,45.2]];
const markedWalk=[...offsetPath(axis,width),...offsetPath(axis,-width).reverse()];
const zone={id:'pier-27-parking-walk',name:'Pier 27 · Garden crossing'};
const lamps=[[-63.21,41.16],[-63.64,60.5],[-64.02,80.4],[-64.45,99.8]];
const signPosts=[[-62.10,36.72],[-77.0,40.04]];
const lerp=(a,b,t)=>a+(b-a)*Math.max(0,Math.min(1,t));
const walkHeight=x=>lerp(1.06,.155,(x+80.48)/(farEnd+80.48));
const centre=x=>38.2+.4*Math.max(0,Math.min(1,(-x-47.9)/29.3));

// The driveway stays at garden elevation. The lot meets the lower walk.
// Each change of grade is also an edge in the rendered asphalt.
function grade(x,d){
  const walk=walkHeight(x);
  if(d<36.45)return lerp(.93,walk,(d-34.25)/2.20);
  return lerp(walk,.112,(d-40.45)/8.0);
}
// The pickup return meets this edge outside the marked walkway.
export const parkingEdge=-24.35;
export const parkingEdgeHeight=d=>grade(parkingEdge,d);

export function parkingWalkZone(x,d){
  const onStripe=x>=nearEnd-1 && x<=farEnd+1 && Math.abs(d-centre(x))<width+.18;
  return onStripe || (x>=-28.05 && x<=-24.35 && d>=37.05 && d<=45.2) ? zone : null;
}
export function allowParkingWalk(extend,point,obstacle){
  for(const ring of [markedWalk,lowerLink]){
    allowFootprint(ring.map(([x,d])=>point(x,d)),extend,.12,.30);
  }
  for(const [x,d] of signPosts)obstacle(x,d,.095,'Pickup traffic sign');
}

// The reference shows yellow paint worn through to the asphalt, with more
// pigment left in the white hatching. Both use the same world-space chip scale.
function crossingPaint(white,yellow){
  const wear=new THREE.TextureLoader().load(new URL('./textures/pier-27-paint-wear.webp',import.meta.url).href);
  wear.colorSpace=THREE.SRGBColorSpace;
  wear.wrapS=wear.wrapT=THREE.RepeatWrapping;
  wear.repeat.setScalar(1/1.48);
  wear.anisotropy=8;
  for(const paint of [white,yellow]){
    paint.map=wear;
    paint.emissiveMap=wear;
    paint.userData.groundTiling=true;
  }
  white.alphaTest=.10;
  yellow.alphaTest=.53;
}

function parkingLamp(batch,w,m,base){
  const box=(material,left,right,lo,hi,back,front)=>w.box(material,left,right,base+lo,base+hi,back,front);
  const at=(x,y,d)=>w.point(x,base+y,d);
  // Square plinth with a bevel leading to the bolted foot of the tapered pole.
  box(m.concrete,-.32,.32,-.08,.987,-.32,.32);
  const corners=[[-1,-1],[1,-1],[1,1],[-1,1]];
  for(let i=0;i<4;i++){
    const [x,d]=corners[i],[u,v]=corners[(i+1)%4];
    batch.quad(m.concrete,at(.32*x,.987,.32*d),at(.32*u,.987,.32*v),
      at(.296*u,1.02,.296*v),at(.296*x,1.02,.296*d));
  }
  batch.quad(m.concrete,...corners.map(([x,d])=>at(.296*x,1.02,.296*d)));
  box(m.dark,-.192,.192,1.02,1.064,-.192,.192);
  for(const [x,d] of corners){
    const [wx,,wz]=at(x*.146,0,d*.146);
    turned(batch,m.silver,wx,wz,[[base+1.064,.024],[base+1.086,.024],[base+1.091,.017],[base+1.091,0]],6);
  }
  const [wx,,wz]=at(0,0,0);
  turned(batch,m.silver,wx,wz,[[base+1.064,.135],[base+1.14,.12],[base+6.37,.075],[base+6.43,.073]],12);
  box(m.dark,-.44,.44,6.32,6.39,-.044,.044);
  // Each shallow housing widens below its cap. The lens is set inside a dark rim.
  for(const side of [-.47,.47]){
    box(m.silver,side-.155,side+.155,6.42,6.45,-.176,.176);
    for(let i=0;i<4;i++){
      const [x,d]=corners[i],[u,v]=corners[(i+1)%4];
      batch.quad(m.dark,at(side+.19*x,6.31,.217*d),at(side+.19*u,6.31,.217*v),
        at(side+.155*u,6.42,.176*v),at(side+.155*x,6.42,.176*d));
    }
    for(const x of [side-.19,side+.153])box(m.dark,x,x+.037,6.285,6.31,-.217,.217);
    for(const d of [-.217,.176])box(m.dark,side-.153,side+.153,6.285,6.31,d,d+.041);
    box(m.lens,side-.153,side+.153,6.301,6.316,-.176,.176);
    for(const d of [-.092,0,.092])box(m.silver,side-.153,side+.153,6.295,6.301,d-.005,d+.005);
  }
}

export function buildParkingWalk(batch,ground,frame,local,point,solid,asphalt,tactile,drive){
  const white=solid('#e4e6e1'),yellow=solid('#c9aa64');
  const silver=solid('#949f9e'),dark=solid('#606b6a'),concrete=solid('#b1b1a4');
  const lens=solid('#e4debd'),signBack=solid('#b4bcb9'),signBlue=solid('#406584');
  crossingPaint(white,yellow);
  const grain=new THREE.TextureLoader().load(new URL('./textures/aquarium-stair-aggregate.webp',import.meta.url).href);
  grain.colorSpace=THREE.SRGBColorSpace;
  grain.wrapS=grain.wrapT=THREE.RepeatWrapping;
  grain.repeat.setScalar(1/1.08);
  grain.anisotropy=4;
  concrete.map=grain;
  concrete.userData={wallTiling:true,wallBasis:[frame.tx-frame.tz,frame.tx+frame.tz]};
  concrete.color.set('#d5d4c9');
  lens.emissive.set('#b5ac8d');
  lens.emissiveIntensity=.42;

  const plates=tactile.clone();
  plates.map=tactile.map.clone();
  plates.normalMap=new THREE.TextureLoader().load(new URL('./textures/pier-27-warning-domes.png',import.meta.url).href);
  for(const map of [plates.map,plates.normalMap]){
    map.wrapS=map.wrapT=THREE.RepeatWrapping;
    map.repeat.setScalar(10);
    map.rotation=-Math.atan2(frame.tz,frame.tx);
    map.anisotropy=4;
  }
  white.emissive.set('#565c62');yellow.emissive.set('#352d19');
  const worldRing=ring=>ring.map(([x,d])=>point(x,d));
  const vertex=(x,d,offset=0)=>frame.point(x,grade(x,d)+offset,-d);
  function face(mat,ring,offset){
    const vertices=ring.map(([x,d])=>vertex(x,d,offset));
    batch.quad(mat,...vertices);
  }
  function line(mat,a,b,width,offset=.016){
    const dx=b[0]-a[0],dd=b[1]-a[1],len=Math.hypot(dx,dd);
    const nx=-dd*width/(2*len),nd=dx*width/(2*len);
    // Split at each shoulder grade break so paint follows the asphalt.
    const ts=[0,1];
    for(const seam of [34.25,36.45,40.45,48.45]){
      if((a[1]-seam)*(b[1]-seam)<0)ts.push((seam-a[1])/dd);
    }
    ts.sort((left,right)=>left-right);
    const edge=(t,side)=>[a[0]+dx*t+side*nx,a[1]+dd*t+side*nd];
    for(let i=1;i<ts.length;i++)
      face(mat,[edge(ts[i-1],1),edge(ts[i],1),edge(ts[i],-1),edge(ts[i-1],-1)],offset);
  }
  // Subdivide the sloping shoulders so the geometry remains close to the
  // surface used by the walking controller at the two vehicle entrances.
  const start=point(0,0),unitX=point(1,0),unitD=point(0,1);
  function heightAt(x,z){
    const dx=x-start[0],dz=z-start[1];
    return grade(dx*(unitX[0]-start[0])+dz*(unitX[1]-start[1]),dx*(unitD[0]-start[0])+dz*(unitD[1]-start[1]));
  }
  const xs=[-84.0,-80.48,-75,-69,-63,-57,-51,-45,-39,-33,-28.05,farEnd,parkingEdge];
  const ds=[32.20,34.25,35.35,36.45,40.45,42.45,44.45,46.45,48.45];
  for(let i=1;i<xs.length;i++)for(let j=1;j<ds.length;j++){
    const a=xs[i-1],b=xs[i],lo=ds[j-1],hi=ds[j];
    const surface=lo===36.45 || (a>=-28.05 && lo>=40.45 && lo<45.2) ? ground : batch;
    // The near shoulder overlaps the garden drive. Continue its dark
    // wearing course up to the grade break, ending at the pickup pan.
    const road=lo===ds[0] && a>=-57;
    const start=x=>road ? lerp(lo,33.50,(x+57)/12) : lo;
    surface.floor(road ? drive : asphalt,worldRing([[a,start(a)],[b,start(b)],[b,hi],[a,hi]]),heightAt);
  }
  // The long bands of diagonal paint break at the unhatched tactile islands.
  for(const [lo,hi] of [[-81.4,-75.5],[-67.4,-63.5],[-55.6,-26.4]]){
    for(const side of [-1,1])line(white,[lo,centre(lo)+side*width],[hi,centre(hi)+side*width],.14);
    for(let x=lo-2.7;x<hi;x+=1.12){
      const a=Math.max(lo,x),b=Math.min(hi,x+2.70);
      if(b-a<.11)continue;
      const edge=(u)=>centre(u)+width-2*width*(u-x)/2.7;
      line(white,[a,edge(a)],[b,edge(b)],.105);
    }
  }
  // The outline follows a continuous curb radius. Adjacent pieces share
  // both edges of the stripe, including at the four straight-to-arc joins.
  function roundedOutline(lo,hi){
    const c=centre((lo+hi)/2),r=.38,inner=[],outer=[];
    for(const [x,d,angle] of [[hi-r,c+width-r,0],[lo+r,c+width-r,90],[lo+r,c-width+r,180],[hi-r,c-width+r,270]]){
      for(let i=0;i<=4;i++){
        const theta=(angle+i*22.5)*Math.PI/180,cs=Math.cos(theta),sn=Math.sin(theta);
        inner.push([x+(r-.075)*cs,d+(r-.075)*sn]);
        outer.push([x+(r+.075)*cs,d+(r+.075)*sn]);
      }
    }
    for(let i=0;i<inner.length;i++){
      const j=(i+1)%inner.length;
      face(white,[outer[i],outer[j],inner[j],inner[i]],.016);
    }
    // Four inset tactile plates per strip. Module size and fixings are
    // estimated from the visible panel width and the pedestrian scale.
    for(const x of [lo+.18,hi-.71]){
      face(dark,[[x,c-1.25],[x+.53,c-1.25],[x+.53,c+1.25],[x,c+1.25]],.013);
      for(let tile=0;tile<4;tile++){
        const a=c-1.25+tile*.625+.004,b=a+.617;
        face(plates,[[x+.005,a],[x+.525,a],[x+.525,b],[x+.005,b]],.019);
        for(const u of [x+.029,x+.501])for(const v of [a+.029,b-.029]){
          const r=.009;
          face(dark,[[u-r,v],[u,v-r],[u+r,v],[u,v+r]],.020);
        }
      }
    }
  }
  roundedOutline(-75.5,-67.4);roundedOutline(-63.5,-55.6);
  // Double yellow sweep where the through lane turns away from parking.
  for(const bend of [-67.84,-59.89])for(const r of [4.42,4.63]){
    let last=[bend,36.75-r];
    line(yellow,[bend-7.55,last[1]],last,.09);
    for(let i=1;i<=12;i++){
      const angle=-Math.PI/2+i*Math.PI/24,next=[bend+r*Math.cos(angle),36.75+r*Math.sin(angle)];
      line(yellow,last,next,.09);last=next;
    }
  }
  // Painted chevrons at the two drive mouths lead into the diagonal stalls.
  // Row centres and the shorter rows against the pier shed follow the aerial.
  for(const [x,start,end] of [[-72.35,42.8,65.5],[-58.15,43.7,94.2],[-43.5,49.6,114.5]]){
    for(let d=start;d<end;d+=3.7){
      for(const sign of [-1,1])line(white,[x,d],[x+sign*4.45,d+3.60],.085);
    }
  }
  for(const [x,d] of [[-76.3,41.9],[-69.2,41.9],[-61.0,41.85],[-54.3,42.2]]){
    line(white,[x,d],[x+1.02,d+4.06],.11);
    line(white,[x+1.02,d+4.06],[x+6.25,d+4.06],.11);
  }
  const hatches=[
    [[-63.22,36.25],[-55.84,32.12]], [[-63.36,35.05],[-58.05,32.12]],
    [[-63.72,34.03],[-60.44,32.12]], [[-64.38,33.19],[-62.58,32.12]],
  ];
  for(const [a,b] of hatches)line(yellow,a,b,.078);
  for(const d of [32.08,32.30])line(yellow,[-73.2,d],[-55.85,d],.09);
  function arrow(x,d,dx,dd){
    const p=(length,side)=>vertex(x+dx*length-dd*side,d+dd*length+dx*side,.021);
    batch.quad(white,p(0,-.135),p(1.8,-.135),p(1.8,.135),p(0,.135));
    batch.triangle(white,p(1.7,-.45),p(2.81,0),p(1.7,.45));
  }
  arrow(-67.65,34.67,-1,0);arrow(-65.52,44.63,0,-1);arrow(-46.1,46.10,0,1);
  const shadow=solid('#818689');
  for(const [x,d] of lamps){
    line(shadow,[x,d],[x-5.6,d+.45],.12,.018);
    line(shadow,[x-1.0,d+.02],[x,d],.58,.019);
    line(shadow,[x-5.8,d+.45],[x-5.3,d+.46],.21,.019);
  }
  for(const [x,d] of signPosts){
    const y=walkHeight(x),w=local(x,d,x,d+1);
    line(shadow,[x,d],[x-1.78,d+.17],.068,.018);
    w.box(silver,-.032,.032,y,y+2.18,-.035,.035);
    w.box(signBack,-.19,.19,y+1.75,y+2.25,-.045,.052);
    w.panel(signBlue,-.15,.15,y+1.82,y+2.17,.055);
  }
  const lampMaterials={silver,dark,concrete,lens};
  for(const [x,d] of lamps)parkingLamp(batch,local(x,d,x+1,d),lampMaterials,grade(x,d));
}
