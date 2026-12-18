import * as THREE from 'three';
import { facadeLettering } from './FacadeLettering.js';

export function waterfrontSeatTimber(solid) {
  const map=new THREE.TextureLoader().load(new URL('./textures/ferry-seat-hardwood.webp',import.meta.url).href);
  map.colorSpace=THREE.SRGBColorSpace;
  map.wrapS=map.wrapT=THREE.RepeatWrapping;
  map.anisotropy=4;
  return ['#fbf8f1','#f2e7dc','#f1eddf'].map(tint=>{
    const mat=solid(tint,.49);
    mat.map=map;
    mat.userData.groundTiling=true;
    mat.onBeforeCompile=shader=>{
      shader.vertexShader=shader.vertexShader.replace('#include <uv_vertex>',`
        #include <uv_vertex>
        vMapUv=vec2(position.x*.46,position.z*1.78+position.y*1.61);
        #ifdef USE_INSTANCING
          vMapUv+=fract(instanceMatrix[3].xz*.183);
        #endif
`);
    };
    return mat;
  });
}

let pierTimberGrain;
export function finishPierTimber(frame, ...materials) {
  if (!pierTimberGrain) {
    pierTimberGrain = new THREE.TextureLoader().load(new URL('./textures/marina-cut-timbers.webp', import.meta.url).href);
    pierTimberGrain.colorSpace = THREE.SRGBColorSpace;
    pierTimberGrain.wrapS = pierTimberGrain.wrapT = THREE.RepeatWrapping;
    pierTimberGrain.repeat.set(.9, 1.9);
    pierTimberGrain.anisotropy = 4;
  }
  for (const material of materials) {
    material.map = pierTimberGrain;
    material.userData.wallTiling = true;
    material.userData.wallBasis = [frame.tx - frame.tz, frame.tz + frame.tx];
    material.color.multiplyScalar(1.65);
  }
}

// Blend an older finish into the same continuous plank texture along a walk.
export function weatheredDecking(decking,start,end,openCourt=false){
  const material=decking.clone();
  const direction=new THREE.Vector2(end[0]-start[0],end[1]-start[1]);
  direction.divideScalar(direction.lengthSq());
  material.onBeforeCompile=shader=>{
    shader.uniforms.openCourt={value:openCourt?1:0};
    shader.uniforms.deckStart={value:new THREE.Vector2(...start)};
    shader.uniforms.deckDirection={value:direction};
    shader.vertexShader=shader.vertexShader
      .replace('#include <common>','#include <common>\nuniform vec2 deckStart, deckDirection; varying float deckWear;')
      .replace('#include <begin_vertex>','#include <begin_vertex>\ndeckWear = clamp(dot(position.xz-deckStart,deckDirection),0.0,1.0);');
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <common>','#include <common>\nuniform float openCourt; varying float deckWear;')
      .replace('#include <color_fragment>',`#include <color_fragment>
        float grey = dot(diffuseColor.rgb, vec3(.2126,.7152,.0722));
        vec3 shaded = grey * vec3(.132,.140,.151);
        vec3 silver = grey * vec3(.75,.78,.80);
        diffuseColor.rgb = mix(mix(diffuseColor.rgb,shaded,openCourt),
          mix(shaded,silver,openCourt),smoothstep(0.,1.,deckWear));`);
  };
  return material;
}

// Revolve a [height, radius] profile directly into a static waterfront surface batch.
export function turned(batch,mat,x,z,profile,sides=16) {
  const point=(i,[y,r])=>[x+r*Math.cos(i*2*Math.PI/sides),y,z+r*Math.sin(i*2*Math.PI/sides)];
  for(let j=1;j<profile.length;j++) for(let i=0;i<sides;i++) {
    batch.quad(mat,point(i,profile[j-1]),point(i,profile[j]),point(i+1,profile[j]),point(i+1,profile[j-1]));
  }
}

export function beam(batch,mat,a,b,width) {
  const axis=new THREE.Vector3(...b).sub(new THREE.Vector3(...a)).normalize();
  const v=new THREE.Vector3(-axis.z,0,axis.x);
  if(v.lengthSq()<.001)v.set(1,0,0);
  v.normalize().multiplyScalar(width/2);
  const w=v.clone().cross(axis).normalize().multiplyScalar(width/2);
  const points=p=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([s,t])=>new THREE.Vector3(...p).addScaledVector(v,s).addScaledVector(w,t).toArray());
  const lo=points(a),hi=points(b);
  for(let i=0;i<4;i++)batch.quad(mat,lo[i],hi[i],hi[(i+1)%4],lo[(i+1)%4]);
}

// U-shaped galvanised bicycle stand in the supplied wall frame.
export function bikeHoop(batch, frame, metal) {
  const top = angle => frame.point(.42*Math.cos(angle), .67+.31*Math.sin(angle), 0);
  for (let i = 0; i < 9; i++) beam(batch, metal, top(i*Math.PI/9), top((i+1)*Math.PI/9), .056);
  for (const offset of [-.42,.42]) beam(batch, metal, frame.point(offset,.06,0), frame.point(offset,.67,0), .056);
}

// The Pier 7 casting forms a loop below the dished seat and an open arch
// above the feet. The centred bolt and rolled ends are visible down the row.
function fishingPierBench(batch, m) {
  const board = (mat, y, z, angle, breadth, thick) => {
    const c = Math.cos(angle), s = Math.sin(angle), r = .005;
    const profile = [[-breadth/2,0],[breadth/2,0],[breadth/2,thick-r],
      [breadth/2-r,thick],[-breadth/2+r,thick],[-breadth/2,thick-r]];
    const point = (x,[d,h]) => {
      // The cut at each end is weather-rounded and retreats most at the corners.
      const end=Math.max(0,(Math.abs(x)-1.002)/.008);
      const lip=Math.abs(2*d/breadth);
      const run=x-Math.sign(x)*end*(.002+.004*lip*lip);
      const height=h-end*.003*(h/thick);
      return [run,y+height*c+d*s,z+d*c-height*s];
    };
    const stations=[-1.01,-1.002,1.002,1.01];
    for(let j=1;j<stations.length;j++)for(let i=0;i<profile.length;i++){
      const a=profile[i], b=profile[(i+1)%profile.length];
      const from=stations[j-1],to=stations[j];
      batch.quad(mat,point(from,a),point(to,a),point(to,b),point(from,b));
    }
    for(const x of [-.93,.93]){
      const center=point(x,[0,thick+.0009]);
      for(let j=0;j<8;j++){
        const ring=(r,k,h)=>point(x+r*Math.cos(k*Math.PI/4),[r*Math.sin(k*Math.PI/4),thick+h]);
        batch.quad(m.rubbed,ring(.0062,j,.0005),ring(.0038,j,.0011),
          ring(.0038,j+1,.0011),ring(.0062,j+1,.0005));
        batch.triangle(m.iron,center,ring(.0038,j+1,.0011),ring(.0038,j,.0011));
      }
    }
    for (const x of [-1.01,1.01]) {
      for (let i=1;i<profile.length-1;i++) {
        const a=point(x,profile[i]), b=point(x,profile[i+1]);
        batch.triangle(mat,point(x,profile[0]),x<0?a:b,x<0?b:a);
      }
    }
  };
  for (let i=0;i<6;i++) {
    const t=(i-2.25)/3;
    board(m.slats[i%3],.413+.046*t*t,-.205+i*.087,t*.27,.080,.037);
  }
  for (let i=0;i<3;i++) {
    board(m.slats[(i+1)%3],.54+i*.147,-.21-i*.036,-1.34,.082,.037);
  }
  for (const x of [-.93,.93]) {
    const outside=Math.sign(x);
    // Looking along the row, the four curved arms blend into a broad cast
    // web. Its waist, bolt and flared shoes follow the Pier 7 end-on photo.
    const web=[[-.112,.327],[-.074,.312],[-.045,.309],[.045,.309],[.074,.312],
      [.112,.327],[.102,.298],[.103,.275],[.111,.249],[.065,.266],
      [-.064,.266],[-.110,.249],[-.101,.275],[-.101,.299]];
    const faceX=x+outside*.023,backX=x-outside*.018;

    for(let j=0;j<web.length;j++){
      const [d,h]=web[j],[dn,hn]=web[(j+1)%web.length];
      const a=[faceX,h,d],b=[faceX,hn,dn],c=[backX,h,d],e=[backX,hn,dn];
      const midFront=[faceX,.287,0],midBack=[backX,.287,0];
      if(outside>0){
        batch.triangle(m.iron,midFront,a,b);batch.triangle(m.iron,midBack,e,c);
        batch.quad(m.iron,a,c,e,b);
      }else{
        batch.triangle(m.iron,midFront,b,a);batch.triangle(m.iron,midBack,c,e);
        batch.quad(m.iron,b,e,c,a);
      }
    }
    const arc=(a,b,c,width)=>{
      let last;
      for(let j=0;j<=9;j++){
        const t=j/9,v=1-t;
        const z=v*v*a[0]+2*t*v*b[0]+t*t*c[0], y=v*v*a[1]+2*t*v*b[1]+t*t*c[1];
        const dz=v*(b[0]-a[0])+t*(c[0]-b[0]), dy=v*(b[1]-a[1])+t*(c[1]-b[1]);
        const cross=width*.5/Math.hypot(dy,dz);
        const ring=[];
        for(let i=0;i<6;i++){
          const angle=i*Math.PI/3, bend=Math.sin(angle)*cross;
          ring.push([x+Math.cos(angle)*width*.5,y+dz*bend,z-dy*bend]);
        }
        if(last)for(let i=0;i<6;i++){
          const k=(i+1)%6;
          const finish=ring[k][1]+ring[i][1]>2*y+width*.70 ? m.rubbed : m.iron;
          batch.quad(finish,last[k],ring[k],ring[i],last[i]);
        }
        last=ring;
      }
    };
    arc([-.254,.030],[-.244,.214],[-.057,.289],.034);
    arc([.240,.030],[.233,.221],[.053,.289],.034);
    // The seat rests on a shallow iron saddle, with a short upright over
    // the waist bolt. Both show through the gap in the end-on photograph.
    arc([-.245,.443],[-.018,.370],[.245,.449],.033);
    beam(batch,m.iron,[x,.296,0],[x,.402,0],.024);
    arc([-.235,.443],[0,.129],[.242,.445],.031);
    arc([-.232,.438],[-.245,.729],[-.010,.739],.031);
    arc([-.010,.739],[.190,.745],[.245,.446],.031);
    for(const side of [-1,1]){
      const a=[faceX+outside*.001,.307,side*.080],b=[faceX+outside*.003,.284,side*.068];
      beam(batch,m.rubbed,a,b,.005);
      beam(batch,m.iron,b,[a[0],.268,side*.079],.005);
    }
    // A continuous bent upright meets the back boards behind their ends.
    // Short returns at the middle and lower boards brace the arm loop.
    arc([-.254,.035],[-.228,.250],[-.236,.440],.029);
    arc([-.236,.440],[-.254,.642],[-.328,.879],.030);
    arc([-.218,.549],[-.182,.548],[-.153,.577],.021);
    arc([-.278,.687],[-.233,.686],[-.201,.675],.020);
    for(const [d,h] of [[-.247,.549],[-.277,.687],[-.317,.844]]){
      arc([d-.009,h-.004],[d+.016,h],[d+.040,h+.003],.025);
    }
    for(const d of [-.254,.240]){
      const shoe=[[.009,.042,.060],[.018,.043,.060],[.025,.036,.044],
        [.031,.025,.032],[.043,.017,.022],[.067,.016,.017]];
      const point=([h,rx,rz],j)=>{
        const rim=Math.sin(j*Math.PI/8);
        const toe=Math.sign(d)*.015*Math.max(0,1-h/.043);
        return [x+rx*Math.cos(j*Math.PI/8),h,d+rz*rim+toe];
      };
      for(let k=1;k<shoe.length;k++)for(let j=0;j<16;j++)
        batch.quad(m.iron,point(shoe[k-1],j),point(shoe[k],j),point(shoe[k],j+1),point(shoe[k-1],j+1));
      for(const side of [-1,1])
        turned(batch,m.rubbed,x,d+side*.044,[[.018,.007],[.023,.006],[.024,0]],6);
    }
    const nutRadius=.013,nutBase=faceX+outside*.013;
    const nut=(j,depth)=>{
      const a=j*Math.PI/3+.18;
      return [nutBase+outside*depth,.287+nutRadius*Math.cos(a),nutRadius*Math.sin(a)];
    };
    for(let j=0;j<6;j++){
      batch.quad(m.iron,nut(j,0),nut(j,.008),nut(j+1,.008),nut(j+1,0));
      batch.triangle(m.rubbed,[nutBase+outside*.008,.287,0],nut(j,.008),nut(j+1,.008));
    }
    // Round boss through the stretcher and the cap on the top back slat.
    for(const [z,y,r] of [[0,.287,.021],[-.327,.879,.029],[.263,.442,.016]]){
      const ring=(u,a)=>[u,y+r*Math.cos(a),z+r*Math.sin(a)];
      const end=x+outside*(z===0?.035:z<0?.067:.029);
      for(let j=0;j<8;j++){
        const a=j*Math.PI/4,b=(j+1)*Math.PI/4;
        batch.quad(m.iron,ring(x,a),ring(end,a),ring(end,b),ring(x,b));
        batch.triangle(m.iron,[end,y,z],ring(end,a),ring(end,b));
      }
    }
  }
}

export function parkBench(batch,w,m,archedEnds=false){
  if(archedEnds)return fishingPierBench(batch,m);
  for(let i=0;i<6;i++){
    const d=-.21+i*.089,y=.422+.044*((i-2.1)/3)**2;
    w.box(m.slats[i%3],-1.01,1.01,y,y+.049,d,d+.078);
  }
  for(let i=0;i<5;i++){
    const y=.51+i*.088,d=-.21-i*.021;
    w.box(m.slats[(i+1)%3],-1.01,1.01,y,y+.076,d-.034,d);
  }
  for(const x of [-.85,.85]){
    const path=[[.21,.035],[.165,.26],[.155,.43],[.227,.52],[.22,.64],[.17,.67],
      [-.12,.67],[-.225,.61],[-.31,.936],[-.27,.94],[-.156,.44],[-.21,.26],[-.245,.035]];
    path.slice(1).forEach(([d,h],i)=>beam(batch,m.iron,[x,path[i][1],path[i][0]],[x,h,d],.042));
    w.box(m.iron,x-.041,x+.041,.385,.435,-.22,.25);
    for(const d of [-.25,.21])w.box(m.iron,x-.068,x+.068,.008,.04,d-.055,d+.055);
  }
}

// Galvanized rail along the Exploratorium's pile-supported aprons.
export function pierGuardrail(w,metal,verticalPickets=false){
  w.box(metal,0,w.length,1.0,1.064,-.041,.041);
  for(let x=.12;x<w.length;x+=1.57)w.box(metal,x-.031,x+.031,.05,1.03,-.04,.04);
  if(verticalPickets){
    w.box(metal,0,w.length,.13,.164,-.025,.025);
    const count=Math.ceil(w.length/.135);
    for(let i=0;i<count;i++){
      const x=(i+.5)*w.length/count;
      w.box(metal,x-.010,x+.010,.16,1.0,-.010,.010);
    }
    return;
  }
  for(const y of [.24,.46,.67,.85])w.box(metal,0,w.length,y,y+.019,-.023,.023);
}

// Back screen, bench and route fascia used at Embarcadero island stops.
// The Greenwich and Chestnut roofs use curved ribs.
export function muniShelter(batch,w,parent,{iron,rail,screen,roof},name,vaulted=false) {
  for(const t of [-1.95,1.95])w.box(iron,t-.043,t+.043,.13,2.56,-.35,-.26);
  w.box(iron,-2.07,2.07,.47,.55,-.30,.30);
  for(const x of [-1.95,-.65,.65,1.95])w.box(rail,x-.029,x+.029,.19,2.47,-.34,-.28);
  w.panel(screen,-1.93,1.93,.30,2.4,-.315);
  w.box(rail,-1.98,1.98,1.04,1.09,-.36,-.27);
  w.box(rail,-1.99,1.99,2.35,2.53,-.36,-.26);
  facadeLettering(parent,w,'F   '+name,0,2.438,-.25,2.5,.115,'#faf5e4');
  if(!vaulted){
    for(const side of [-1,1])batch.quad(roof,w.point(-2.38,2.47,side*1.02),w.point(2.38,2.47,side*1.02),
      w.point(2.38,2.85,0),w.point(-2.38,2.85,0));
    return;
  }
  const rib=(x,i)=>{const a=Math.PI*i/14;return w.point(x,2.51+.57*Math.sin(a),1.05*Math.cos(a));};
  for(let i=0;i<14;i++) {
    batch.quad(roof,rib(-2.58,i),rib(2.58,i),rib(2.58,i+1),rib(-2.58,i+1));
    for(const x of [-2.58,-.86,.86,2.58])beam(batch,iron,rib(x,i),rib(x,i+1),.048);
  }
  for(const t of [-1.95,1.95]){
    beam(batch,iron,w.point(t,2.41,-.31),w.point(t,2.64,.77),.064);
    w.box(iron,t-.048,t+.048,.13,.48,-.12,.16);
  }
}

// Upper timber walkway and underside joists seen from the lower boardwalk.
export function pierGallerySpan(span,halfWidth,rails,timber,fascia){
  const deckHeight=3.53;
  const length=span.length;
  span.box(timber,0,length,deckHeight-.18,deckHeight,-halfWidth,halfWidth);
  const bays=Math.ceil(length/2.4);
  for(const side of rails){
    const edge=side*halfWidth;
    span.box(fascia,0,length,3.17,3.52,edge-.078,edge+.078);
    span.box(timber,0,length,4.55,4.65,edge-.080,edge+.080);
    span.box(timber,0,length,3.63,3.71,edge-.05,edge+.05);
    for(let j=0;j<=bays;j++){
      const u=length*j/bays;
      span.box(fascia,u-.063,u+.063,3.18,4.64,edge-.069,edge+.069);
    }
    const slats=Math.ceil(length/.149);
    for(let j=0;j<slats;j++){
      const u=(j+.5)*length/slats;
      span.box(timber,u-.023,u+.023,3.70,4.55,edge-.028,edge+.028);
    }
  }
  for(let u=.15;u<length;u+=.54)span.box(fascia,u-.045,u+.045,3.22,3.35,-halfWidth,halfWidth);
}
