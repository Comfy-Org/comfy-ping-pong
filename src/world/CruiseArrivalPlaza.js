// Pier 27's north entrance. OSM footways 1217947931, 7936, 7937 and
// 7959–61 and six garden footprints set the plan. Curb offsets, tree
// positions, bed heights and paver modules are estimated from the aerial
// and April 2022 street panorama blJRYgQmjHovEIINzcd3Uw.
import * as THREE from 'three';
import plan from './CruisePlazaPlan.json';
import {pierPoint as xy,pierCoordinates} from './PierOne.js';
import {facadeLettering} from './FacadeLettering.js';
import {parkingSurface} from './CruiseParkingWalk.js';
import {pickupAsphalt} from './CruisePassengerWalk.js';
import {GroundSunMask} from './GroundSunMask.js';
import {offsetPath} from './MissionCrossing.js';
import {allowFootprint} from './WalkableFootprint.js';
import {freightApron,freightEdge} from './PierFreightShed.js';
import {turned,beam,bikeHoop} from './WaterfrontFixtures.js';

// The sloping bicycle court shares its entire upper edge with the flat plaza.
const court=[[-1110.15,-6.20],[-1090,-2.45],[-1094.40,20.8],[-1114.30,16.6]];
const gardenEdge=[court[3],[-1114.65,21.65],[-1113.15,26.80],[-1110.78,31.30],
  [-1104.92,35.12],[-1089.51,51.37],[-1076.73,64.81],[-1059.05,83.63]];
const garden=[...gardenEdge,[-1056.0,85.4],[-1034.5,64.78],[-1051.3,41.98],
  [-1060.05,28.1],[-1075.62,22.46],[-1092.70,18.87],court[2]];
const bedBase=1.06, rim=1.63;
const courtDepth=([u,v])=>(v+6.2)-(u+1110.15)*.21;
const riseLength=23.65;
const grade=p=>.065+.995*Math.max(0,Math.min(1,courtDepth(p)/riseLength));
const approachWalk=[[-1133.6,-9.60],[-1138.70,13.68],[-1132.7,14.96]];
const crossings=[[[-1132.7,14.96],[-1114.34,18.86]],[[-1117.31,37.59],[-1111.79,31.94]]];
const island=[[-1116.61,35.76],[-1115.38,37.33],[-1118.55,40.27],[-1119.7,38.64]];
const strip=(path,half)=>[...offsetPath(path,half),...offsetPath(path,-half).reverse()];
const crossingWalks=crossings.map(([a,b])=>{
  const du=b[0]-a[0],dv=b[1]-a[1],length=Math.hypot(du,dv);
  return strip([[a[0]-du/length,a[1]-dv/length],[b[0]+1.6*du/length,b[1]+1.6*dv/length]],1.68);
});
const lights=[[-1112.26,16.68],[-1101.74,6.49],[-1088.82,20.33],[-1099.52,30.16],
  [-1086.78,44.19],[-1073.68,57.91],[-1061.38,71.25],[-1065.26,24.14],[-1076.04,34.18],[-1063.19,47.97]];
const racks=[];
for(const [u,v,count] of [[-1097.5,3.38,5],[-1103.38,2.40,5],[-1098.95,9.55,5],[-1104.65,8.49,4]])
  for(let i=0;i<count;i++)racks.push([u-.24*i,v+1.13*i]);
const zone={id:'pier-27-arrival-plaza',name:'Pier 27 · Arrival Plaza'};

function inside(p,ring){
  const [x,y]=p;
  let hit=false;
  for(let i=0,j=ring.length-1;i<ring.length;j=i++){
    const [a,b]=ring[i],[c,d]=ring[j];
    if((b>y)!==(d>y) && x<(c-a)*(y-b)/(d-b)+a)hit=!hit;
  }
  return hit;
}
export function arrivalZone(u,v){
  if(u< -1116 || u> -1034 || v< -6.3 || v>86)return null;
  return (inside([u,v],garden)||inside([u,v],court))?zone:null;
}
export function allowArrivalPlaza(extend,colliders){
  for(const ring of [court,garden,strip(approachWalk,1.85),...crossingWalks,island,strip([[-1112.70,32.8],[-1108.95,29.26]],1.40),[gardenEdge[0],[-1112.30,15.5],[-1094.80,19.15],[-1095.25,22.05],[-1112.8,18.55]]])
    allowFootprint(ring.map(xy),extend,.15,.35);
  const block=(p,r,name)=>{
    const [x,z]=xy(p);colliders.push({name,minX:x-r,maxX:x+r,minZ:z-r,maxZ:z+r});
  };
  for(const p of lights)block(p,.15,'Arrival plaza light');
  for(const [u,v] of racks)for(const dx of [-.34,0,.34])block([u+dx,v+.19*dx],.10,'Arrival bicycle stand');
  for(const ring of plan.arrivalBeds)ring.forEach((a,i)=>{
    const b=ring[(i+1)%ring.length],n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.50);
    for(let k=0;k<n;k++)block([a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n],.165,'Arrival planter');
  });
}

// Accumulate filtered crown and trunk shadows while placing the static grove.
function arrivalShadows(){
  const origin=xy([-1120,-2]),size=[90,90],slope=[-.73,.35],scale=8;
  const canvas=document.createElement('canvas');canvas.width=size[0]*scale;canvas.height=size[1]*scale;
  const ctx=canvas.getContext('2d');ctx.fillStyle='#000';ctx.fillRect(0,0,canvas.width,canvas.height);
  function projected(x,y,z){
    const [u,v]=pierCoordinates(x,z);
    return [(u+1120+(y-bedBase)*slope[0])*scale,canvas.height-(v+2+(y-bedBase)*slope[1])*scale];
  }
  const spot=(x,y,z,r,opacity)=>{
    const [px,py]=projected(x,y,z),radius=r*scale;
    const fade=ctx.createRadialGradient(px,py,0,px,py,radius);
    fade.addColorStop(0,'rgba(255,255,255,'+opacity+')');fade.addColorStop(.64,'rgba(255,255,255,'+opacity*.76+')');
    fade.addColorStop(1,'transparent');ctx.fillStyle=fade;ctx.fillRect(px-radius,py-radius,2*radius,2*radius);
  };
  function line(a,b,width){
    ctx.beginPath();ctx.moveTo(...projected(...a));ctx.lineTo(...projected(...b));ctx.strokeStyle='rgba(255,255,255,.74)';
    ctx.lineWidth=width*scale;ctx.stroke();
  }
  function apply(materials){
    const axisU=xy([-1119,-2]).map((n,i)=>n-origin[i]),axisV=xy([-1120,-1]).map((n,i)=>n-origin[i]);
    const mask=new GroundSunMask(new THREE.CanvasTexture(canvas),{origin,axisU,axisV,size,throwPerMetre:slope,
      referenceHeight:bedBase,shade:[.46,.55,.65]});
    for(const mat of materials)mask.apply(mat,new THREE.Vector3(1,0,0));
  }
  return {spot,line,apply};
}

function orchard(batch,parent,bark,shadow){
  let seed=27419;
  const rand=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
  // A small spray of narrow leaves with an irregular transparent outline.
  // Crossed sprays can rotate independently while sharing one atlas and mesh.
  const canvas=document.createElement('canvas');canvas.width=canvas.height=128;
  const ctx=canvas.getContext('2d');
  const greens=['#546243','#68744e','#64754c','#839169','#a0ad87','#70805b'];
  for(let j=0;j<480;j++){
    const a=rand()*Math.PI*2,r=Math.sqrt(rand()),x=64+56*r*Math.cos(a),y=64+50*r*Math.sin(a);
    ctx.fillStyle=greens[Math.floor(rand()*greens.length)];ctx.beginPath();
    ctx.ellipse(x,y,2.1+rand()*4.3,.9+rand()*1.6,a+rand()-.5,0,Math.PI*2);ctx.fill();
  }
  const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;
  const leaf=new THREE.MeshLambertMaterial({map,alphaTest:.33,side:THREE.DoubleSide});
  const matrices=[],dummy=new THREE.Object3D();
  for(let bed=0;bed<plan.arrivalBeds.length;bed+=2){
    const [a,b,,d]=plan.arrivalBeds[bed];
    for(const along of [.15,.44,.74]){
      const across=.40+rand()*.23;
      const treeScale=.81+rand()*.37;
      const [x,z]=xy([a[0]+(b[0]-a[0])*along+(d[0]-a[0])*across,a[1]+(b[1]-a[1])*along+(d[1]-a[1])*across]);
      for(let stem=0;stem<5;stem++){
        const angle=stem*2.4+rand(),h=(2.05+rand()*1.50)*treeScale,r=.70+rand()*.80;
        const middle=[x+.36*r*Math.cos(angle),rim+h*.43,z+.36*r*Math.sin(angle)];
        const tip=[x+r*Math.cos(angle),rim+h,z+r*Math.sin(angle)];
        beam(batch,bark,[x+.05*Math.sin(stem),rim-.06,z+.09*Math.cos(stem)],middle,.12);
        beam(batch,bark,middle,tip,.071);
        shadow.line([x,rim,z],middle,.11);shadow.line(middle,tip,.075);
        for(let k=0;k<9;k++){
          const f=k/9,arm=angle+(rand()-.5)*2.6,reach=.3+rand()*.78;
          const fork=middle.map((v,j)=>v+(tip[j]-v)*f);
          const end=[fork[0]+Math.cos(arm)*reach,fork[1]+.45+rand()*.62,fork[2]+Math.sin(arm)*reach];
          beam(batch,bark,fork,end,.031);
          dummy.position.set(...end);const size=1.02+.67*rand();shadow.spot(...end,size*.68,.30);dummy.scale.set(size,size*.88,1);
          for(let j=0;j<2;j++){dummy.rotation.set((rand()-.5)*1.82,arm+Math.PI*j/2,(rand()-.5)*1.42);dummy.updateMatrix();matrices.push(dummy.matrix.clone());}
        }
      }
    }
  }
  const mesh=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),leaf,matrices.length);
  matrices.forEach((m,i)=>mesh.setMatrixAt(i,m));mesh.name='Pier 27 arrival grove';mesh.castShadow=mesh.receiveShadow=true;parent.add(mesh);
}

function scoredConcrete(solid,axis){
  const size=512,pixels=new Uint8Array(size*size*4);
  let seed=791;
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const row=Math.floor(y/64),col=Math.floor(x/64);
    const base=163+4*Math.cos(col*1.3+row*3)+(row<4?6:-6);
    const value=base+((seed>>>24)/255-.5)*21+(x%64===0 || y%64===0?-23:0);
    pixels.set([value+3,value+2,value-4,255],(y*size+x)*4);
  }
  const map=new THREE.DataTexture(pixels,size,size);
  map.colorSpace=THREE.SRGBColorSpace;map.wrapS=map.wrapT=THREE.RepeatWrapping;
  map.generateMipmaps=true;map.minFilter=THREE.LinearMipmapLinearFilter;map.magFilter=THREE.LinearFilter;
  map.repeat.setScalar(1/16);map.rotation=-Math.atan2(axis.tz,axis.tx)-Math.PI/2;
  map.anisotropy=8;map.needsUpdate=true;
  const mat=solid('#ffffff');mat.map=map;mat.userData.groundTiling=true;return mat;
}

function freightCrossingRamp(batch,ground,concrete,edge){
  // Pier 29 starts on the 55 mm sidewalk. The bicycle court's grade
  // left a step here. Run a single plane to the inside of the turn.
  // The existing access polygon remains the limit for movement.
  const [foot,bend,end]=approachWalk, half=1.85;
  const [left,right]=[half,-half].map(d=>offsetPath([foot,bend],d));
  const [out,inset]=[half,-half].map(d=>offsetPath([bend,end],d));
  // Intersect the offset lines. Averaging the path directions pinched
  // the surface to less than its half width on the short crossing leg.
  const miter=([a,b],[c,d])=>{
    const x=b[0]-a[0], y=b[1]-a[1], u=d[0]-c[0], v=d[1]-c[1];
    const t=((c[0]-a[0])*v-(c[1]-a[1])*u)/(x*v-y*u);
    return [a[0]+x*t,a[1]+y*t];
  };
  const outer=miter(left,out), inner=miter(right,inset);
  const crest=inner.map((v,i)=>v+left[0][i]-right[0][i]);
  const top=p=>{const [x,z]=xy(p);return [x,bedBase,z];};
  const start=p=>{const [x,z]=xy(p);return [x,.055,z];};
  ground.quad(concrete,start(left[0]),start(right[0]),top(inner),top(crest));
  ground.floor(concrete,[crest,outer,out[1],inset[1],inner].map(xy),bedBase);
  // Close the exposed edges to the sloped vehicle shoulder below.
  const skirt=(a,b)=>batch.quad(edge,a,b,[b[0],.035,b[2]],[a[0],.035,a[2]]);
  skirt(start(left[0]),top(crest));
  skirt(start(right[0]),top(inner));
  skirt(top(crest),top(outer));
  skirt(top(outer),top(out[1]));
  skirt(top(inner),top(inset[1]));
}

export function buildArrivalPlaza(batch,ground,wall,solid,parent,{concrete,soil,buildPlanters}){
  const f=(a,b)=>wall(xy(a),xy(b)),iron=solid('#868c87'),cap=solid('#bcc0b7'),dark=solid('#596058');
  const edge=solid('#93958b'),bark=solid('#777166'),joint=solid('#868982');
  const floor=(mat,ring,h)=>ground.floor(mat,ring.map(xy),h);
  // End the straight curb at the tangent to the pickup drive
  // (terminal x = -19.45, d = 25.82). Keep the garden route intact.
  const curb=[...gardenEdge.slice(0,-1),[-1066.8344,75.3422]];
  const pavement=scoredConcrete(solid,f(curb[4],curb[7])),asphalt=solid('#ffffff');
  const grain=new Uint8Array(128*128*4);
  let grit=2729;
  for(let i=0;i<grain.length;i+=4){
    grit=(Math.imul(grit,1664525)+1013904223)>>>0;
    const v=140+((grit>>>24)/255-.50)*43;grain.set([v,v+1,v-3,255],i);
  }
  const aggregate=new THREE.DataTexture(grain,128,128);aggregate.colorSpace=THREE.SRGBColorSpace;
  aggregate.wrapS=aggregate.wrapT=THREE.RepeatWrapping;aggregate.repeat.setScalar(.7);aggregate.generateMipmaps=true;
  aggregate.minFilter=THREE.LinearMipmapLinearFilter;aggregate.magFilter=THREE.LinearFilter;aggregate.needsUpdate=true;
  asphalt.map=aggregate;asphalt.userData.groundTiling=true;
  const sidewalk=concrete.clone(),shadow=arrivalShadows();
  // The paved forecourt extends to the back of the office and the loading
  // drive. Keep the working vehicle apron outside the walking boundary.
  batch.floor(pavement,[[-1115,-4.9],[-1139,14],[-1144,41],[-1080,101],[-1034,65],
    [-1053,40],[-1056,16],[-1071.9,4.8]].map(xy),.048);
  floor(concrete,court,(x,z)=>grade(pierCoordinates(x,z)));
  floor(pavement,garden,bedBase);
  for(const [u,v] of racks){
    const rail=f([u,v],[u+1,v+.19]),base=grade([u,v]);
    const raised=Object.create(rail);
    raised.point=(a,h,d)=>rail.point(a,base+h,d);
    bikeHoop(batch,raised,iron);
  }
  // Narrow scored slabs run along the drop-off. The curb follows the bend
  // around the garden while the car lane stays below its top edge.
  const shoulders=offsetPath(curb,8.2), inner=offsetPath(curb,-2.35);
  // The garden drive meets the elliptical turn at right angles to
  // the terminal axis. Use the exact lane width across the seam.
  const [tx,tz]=plan.terminal[1].map((v,i)=>v-plan.terminal[0][i]);
  const tangent=width=>curb[7].map((v,i)=>v+width*[tx,tz][i]/Math.hypot(tx,tz));
  shoulders[7]=tangent(8.2);
  inner[7]=tangent(-2.35);
  const drive=pickupAsphalt(asphalt);
  const gutter=concrete.clone();
  gutter.color.set('#9cabb7');
  const roadY=bedBase-.15;
  // The three lanes meet the pickup bend at d=28.77 and 31.40.
  // Fall from a shallow crown to the channel. Run the crown out
  // before the turn to match the first section of its rising deck.
  const roadSection=[[-.10,.168],[.09,.17],[.14,.145],[.15,.007],[.49,.016],
    [.52,.006],[.52,0],[2.95,.021],[5.58,.038],[8.2,0]];
  const profiles=roadSection.map(([width,h],j)=>{
    const path=offsetPath(curb,width);
    path[7]=tangent(width);
    return path.map((pos,k)=>{
      const [x,z]=xy(pos);
      const fall=j>=7&&(k===4||k===7)?0:h;
      const rise=k===7 && (j===1||j===2) ? .162 : fall;
      return [x,roadY+rise,z];
    });
  });
  const [heel,lip,bevel,foot,valley,seam,shoulder,lane,centre,far]=profiles;
  const approach=[[-1129,-9.6],[-1138.85,16.5],[-1122.55,39.5],...shoulders.slice(4),...curb.toReversed(),[-1110.7,-6.20]];
  batch.floor(asphalt,approach.map(xy),(x,z)=>Math.max(.04,grade(pierCoordinates(x,z))-.16));
  freightCrossingRamp(batch,ground,concrete,edge);
  floor(sidewalk,island,bedBase);
  floor(sidewalk,strip([[-1112.70,32.8],[-1108.95,29.26]],1.40),bedBase);
  for(const ring of crossingWalks)floor(asphalt,ring,roadY+.003);
  // Shallow concrete transitions meet the grade of each adjoining walk.
  for(const [a,b] of crossings)for(const [start,end] of [[a,b],[b,a]]){
    const fwd=f(start,end),length=1.30;
    const point=(u,d)=>{const [x,,z]=fwd.point(u,0,d);return [x,z];};
    const ring=[point(-.20,-1.7),point(length,-1.7),point(length,1.7),point(-.20,1.7)];
    ground.floor(sidewalk,ring,(x,z)=>{
      const d=(x-fwd.origin[0])*fwd.tx+(z-fwd.origin[1])*fwd.tz;
      return bedBase-.146*Math.min(1,Math.max(0,d/length));
    });
  }
  // Two zebra crossings mark the service drive. The shorter crossing
  // connects the planting walk to the hatched pedestrian island by parking.
  const paint=solid('#e5e3d5'),yellow=solid('#dfba5d');
  for(const [a,b,span,count] of [[[-1133.0,14.94],[-1114.3,18.86],3.6,12],[[-1117.7,37.95],[-1111.77,31.91],3.35,6]]){
    const w=f(a,b),pitch=w.length/count;
    for(let i=0;i<count;i++)w.box(paint,(i+.13)*pitch,(i+.68)*pitch,roadY+.004,roadY+.012,-span/2,span/2);
  }
  freightApron(batch,f(...freightEdge),asphalt,concrete,paint,edge);
  const parkingY=.10; // The parking stalls meet the lower waiting walk.
  const parking=parkingSurface(asphalt,f(plan.terminal[0],plan.terminal[1]));
  batch.floor(parking,[[-1165.05,163.13],[-1141.97,50.37],[-1125.07,35],[-1080.20,82.49],[-1103.78,104.94],[-1125.50,125.56],[-1146.97,145.96]].map(xy),parkingY);
  const divider=f([-1114.3,34.47],offsetPath(curb,5.58)[4]);
  for(let x=3.4;x<divider.length-3;x+=6)divider.box(paint,x,x+2.2,roadY+.002,roadY+.009,-.055,.055);
  // Carry each marking on the same stations and grades as the asphalt.
  function stripe(path,a,b,phase=0){
    const left=path[a],right=path[b],length=Math.hypot(right[0]-left[0],right[2]-left[2]);
    const pt=(u,v)=>[left[0]+((right[0]-left[0])*u-(right[2]-left[2])*v)/length,
      THREE.MathUtils.lerp(left[1],right[1],u/length)+.008,
      left[2]+((right[2]-left[2])*u+(right[0]-left[0])*v)/length];
    const dash=path===centre;
    for(let u=-phase;u<length;u+=dash?6:length){
      const end=dash?Math.min(length,u+2.2):length;
      const from=Math.max(0,u);
      if(end>from)batch.quad(paint,pt(from,-.048),pt(from,.048),pt(end,.048),pt(end,-.048));
    }
    return (phase+length)%6;
  }
  const paintAxis=f([-1101.82,44.99],[-1101.1,44.31]);
  const mph=facadeLettering(parent,paintAxis,'MPH',0,roadY+.031,0,1.72,2.05,'#e5e2d1','Arial',{weight:800});
  mph.rotateX(-Math.PI/2);
  for(const [k,along] of [[4,3],[5,5]]){
    const w=f(curb[k],curb[k+1]);
    const pt=(a,d)=>{
      const y=THREE.MathUtils.lerp(centre[k][1],centre[k+1][1],a/w.length);
      return w.point(a,y+.009,-5.58+d);
    };
    batch.quad(paint,pt(along,-.16),pt(along+1.19,-.16),pt(along+1.19,.16),pt(along,.16));
    batch.triangle(paint,pt(along+1.15,-.44),pt(along+2.01,0),pt(along+1.15,.44));
  }
  const end=f([-1118.3,37.1],[-1116.8,35.4]);
  end.box(yellow,0,end.length,roadY+.009,roadY+.013,-.27,.27);
  const redCurb=solid('#955a51');
  let dashPhase=0;
  for(let i=1;i<curb.length;i++){
    const w=f(curb[i-1],curb[i]),n=Math.ceil(w.length/2.05);
    if(i<5){
      w.box(edge,0,w.length,.052,bedBase+.012,-.15,.14);
      if(i===4)w.box(redCurb,0,w.length,roadY,bedBase+.016,-.16,.055);
      batch.floor(asphalt,[curb[i-1],curb[i],shoulders[i],shoulders[i-1]].map(xy),roadY);
      batch.floor(sidewalk,[curb[i-1],curb[i],inner[i],inner[i-1]].map(xy),bedBase+.018);
      for(let j=0;j<n;j++){
        const a=w.length*j/n;
        w.panel(joint,a,a+.014,bedBase-.02,bedBase+.018,.142);
        batch.quad(joint,w.point(a,bedBase+.019,.14),w.point(a+.014,bedBase+.019,.14),
          w.point(a+.014,bedBase+.019,2.35),w.point(a,bedBase+.019,2.35));
      }
      continue;
    }
    const pour=(m,a,b)=>batch.quad(m,a[i-1],a[i],b[i],b[i-1]);
    pour(edge,heel,lip);
    pour(edge,lip,bevel);
    pour(edge,bevel,foot);
    pour(gutter,foot,valley);
    pour(joint,valley,seam);
    pour(joint,seam,shoulder);
    pour(drive,shoulder,lane);
    pour(drive,lane,centre);
    pour(drive,centre,far);
    stripe(lane,i-1,i);
    dashPhase=stripe(centre,i-1,i,dashPhase);
    // Register the raised sidewalk and ease its back into the
    // garden paving. Keep the first crossing and both ramps intact.
    const slab=(path,k,height)=>{
      const [x,z]=xy(path[k]);
      return [x,height,z];
    };
    const back=k=>slab(inner,k,bedBase+(k===7?.018:.001));
    ground.quad(sidewalk,heel[i-1],heel[i],back(i),back(i-1));
    const cut=(a,b,t)=>a.map((v,k)=>THREE.MathUtils.lerp(v,b[k],t)+(k===1?.0015:0));
    for(let j=0;j<n;j++){
      const u=j/n,v=u+.014/w.length;
      const p=t=>cut(heel[i-1],heel[i],t),q=t=>cut(back(i-1),back(i),t);
      batch.quad(joint,p(u),p(v),q(v),q(u));
    }
  }
  const section={base:bedBase,soil:rim-.036,top:rim+.012};
  for(const ring of plan.arrivalBeds)floor(soil,ring,section.soil);
  const planterStone=buildPlanters(section);
  orchard(batch,parent,bark,shadow);
  for(const p of lights){
    const [x,z]=xy(p),base=inside(p,court)?grade(p):bedBase;
    shadow.line([x,base,z],[x,base+4.92,z],.105);
    turned(batch,iron,x,z,[[base,.16],[base+.09,.16],[base+.16,.095],[base+4.92,.079]],10);
    const w=f(p,[p[0]+.68,p[1]+.73]);
    for(const s of [-1,1]){
      const a=s*.23,b=s*.76;
      w.box(iron,Math.min(0,a),Math.max(0,a),base+4.86,base+4.93,-.044,.044);
      w.box(dark,Math.min(a,b),Math.max(a,b),base+4.86,base+4.95,-.115,.115);
      w.panel(cap,Math.min(a,b),Math.max(a,b),base+4.87,base+4.90,.118);
    }
  }
  shadow.apply([pavement,sidewalk,asphalt,parking,drive,gutter,edge,planterStone]);
  return parking;
}
