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

// Aerial registration in the terminal frame. The stall rows are parallel
// to the shelter, while the loading lane cuts diagonally across their ends.
const rowPitch=14.55, firstRow=-43.45;
export function parkingSurface(road,axis){
  const lot=road.clone();
  lot.customProgramCacheKey=()=>'pier27-parking';
  lot.onBeforeCompile=shader=>{
    shader.uniforms.parkingAxis={value:new THREE.Vector4(...axis.origin,axis.tx,axis.tz)};
    shader.vertexShader='uniform vec4 parkingAxis; varying vec2 courtXZ;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>',`
        #include <begin_vertex>
        vec2 delta=position.xz-parkingAxis.xy;
        courtXZ=vec2(dot(delta,vec2(-parkingAxis.w,parkingAxis.z)),dot(delta,parkingAxis.zw));
      `);
    shader.fragmentShader='varying vec2 courtXZ;\n'+shader.fragmentShader.replace(
      '#include <opaque_fragment>',`
        // Use the same aggregate at three scales. Long paving runs and
        // paired tire paths recede before the turn into the freight lane.
        vec2 q=courtXZ;
        float grain=texture2D(map,q*.031).r+texture2D(map,q*.008).r-.525;
        float lane=abs(mod(q.x-(${firstRow}),${rowPitch})-${rowPitch/2.});
        float track=1.-smoothstep(.08,.64,abs(lane-.87+.38*grain));
        float aisle=1.-smoothstep(2.45,3.26,lane);
        float across=q.y-1.38*q.x;
        float straight=smoothstep(40.,48.,q.y)*(1.-smoothstep(170.,181.,across));
        float wear=straight*(.12*track+.085*aisle);
        float lot=smoothstep(-84.,-78.,q.x)*(1.-smoothstep(176.,186.,across));
        outgoingLight*=mix(vec3(1.),vec3(.93,.966,1.)*(.98+.87*grain-wear),lot);
        #include <opaque_fragment>
      `);
  };
  return lot;
}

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
  // Stagger the two banks by half a bay. Each painted line continues
  // beyond the next one to form the zigzag at the shared nose. The
  // 3.8 m pitch (2.69 m clear centres at 45 degrees) is estimated.
  const pitch=3.8,half=pitch/2;
  for(const [row,start,count] of [[0,46.6,17],[1,42.6,12],[2,42.6,6]]){
    const x=firstRow-row*rowPitch;
    for(let i=0;i<count;i++){
      const d=start+i*pitch;
      line(white,[x-half/2,d],[x+4.52,d+4.52+half/2],.126);
      line(white,[x+half/2,d+half],[x-4.52,d+4.52+1.5*half],.126);
    }
    line(white,[x-half/2,start],[x-4.52,start+4.52-half/2],.126);
  }
  // The short outer bank ends before the freight lane curves back.
  for(let i=0;i<4;i++){
    const d=43.2+i*pitch;
    line(white,[-86.25,d],[-82.1,d+4.15],.126);
    if(i)line(white,[-86.25,d],[-86.25+half,d-half],.126);
  }
  // The shelter row is single-sided. Saw back to the gutter at the
  // head of each stall, then step into the open end beyond the canopy.
  const corner=-37.45,walkEdge=-27.75;
  const end=40.45+walkEdge-corner;
  const stripeEdge=walkEdge-.59,firstBay=end+.25;
  line(white,[corner-.84,40.45],[stripeEdge,firstBay],.145);
  for(let i=0;i<19;i++){
    const d=firstBay+i*pitch;
    // At the far end the kerb gives way to open asphalt. Extend the
    // bay backs into that space, keeping the aisle edge straight.
    const step=d>104?1.16:0;
    line(white,[stripeEdge+step,d-step],[stripeEdge-4.16,d+4.16],.126);
    if(i)line(white,[stripeEdge+step,d-step],[stripeEdge-half+step,d-half-step],.126);
  }
  shelterLanding(batch,frame,concrete,asphalt,dark,corner,walkEdge,end);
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
  arrow(-67.65,34.67,-1,0);arrow(-65.52,44.63,0,-1);
  arrow(-50.7,42.1,0,1);
  for(const [x,d,dir] of [[-79.8,42,1],[-79.8,54,1],[-65.3,76,-1],[-50.7,90,1],[-36.2,110,-1],[-36.2,51,-1]]){
    arrow(x,d,0,dir);
  }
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

function shelterLanding(batch,frame,concrete,asphalt,dark,corner,walkEdge,end){
  // Facing the steps the walk flares out to a diagonal concrete
  // landing. Match the slope at the crossing and ease to the lower
  // sidewalk level. Only the apron outside the walk is modelled here.
  const landing=concrete.clone();
  landing.userData={groundTiling:true};
  const pan=asphalt.clone();
  pan.color.set('#bac3c7');
  const top=(x,d)=>frame.point(x,Math.max(.155,grade(x,d)+.009),-d);
  const profile=(x,d,slope)=>{
    const at=(r,h)=>frame.point(x-r,h,-d+r*slope);
    const y=top(x,d)[1],base=d>48.45 ? .10 : grade(x,d);
    return [top(x,d),at(.10,y),at(.14,Math.max(base+.003,y-.012)),at(.14,base+.002),at(.46,base+.009),at(.49,base+.002)];
  };
  const curbMaterials=[concrete,concrete,dark,concrete,pan];
  let last;
  for(const d of [40.45,42.45,44.45,46.45,48.45,end,104.65]){
    const x=Math.min(walkEdge,corner+d-40.45);
    const cur=profile(x,d,d===end ? Math.SQRT2-1 : d<end ? 1 : 0);
    if(last){
      if(d<=end){
        const back=top(walkEdge,last.d);
        if(d===end)batch.triangle(landing,last.row[0],back,cur[0]);
        else batch.quad(landing,last.row[0],back,top(walkEdge,d),cur[0]);
      }
      curbMaterials.forEach((mat,i)=>batch.quad(mat,last.row[i],last.row[i+1],cur[i+1],cur[i]));
    }
    last={d,row:cur};
  }
}
