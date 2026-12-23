// Restaurant layout from EHDD's ground plan and Lundberg Design's Seaglass
// photographs. Local x runs toward the old shed, d toward the bay. Table
// spacing, serving-line dimensions and door swings are fitted to the images.
// https://www.brucedamonte.com/wp-content/uploads/2015/03/Exploratorium.pdf (ground plan)
// https://lundbergdesign.com/project/seaglass-restaurant/ (interiors)
import * as THREE from 'three';
import { pierPoint } from './PierOne.js';
import { allowFootprint } from './WalkableFootprint.js';
import { beam, turned } from './WaterfrontFixtures.js';

const origin=[-582.56,231.44], skew=.0145;
export const pavilionDepth=24.78, pavilionWidth=21.53;
export const pavilionSite=(x,d)=>[origin[0]+x+skew*d,origin[1]+d-skew*x];
const xy=(x,d)=>pierPoint(pavilionSite(x,d));
const zone={id:'seaglass',name:'Seaglass Restaurant'};
export const bayDoor=[10.6,12.8], patioDoor=[18.4,20.6];
const rectangle=(a,b,c,d)=>[[a,c],[b,c],[b,d],[a,d]];
const corners=ring=>ring.map(([x,d])=>xy(x,d));
const room=[[.15,.15],[25.6,.15],[25.6,4.8],[26.85,4.8],[26.85,19.7],
  [21.4,19.7],[21.4,24.63],[.15,24.63]];
const tables=[];
for(const d of [3.2,7.15,15.65,18.8,21.95]){
  const row=d>18?[2.4,5.65,8.7,14.65,18.0]:[2.4,5.65,8.7,14.65];
  for(const x of row)tables.push({x,d,high:d===7.15 || d===15.65 || d===18.8});
}
const bar=[17.2,19.5,6,17.8];
const counters=[[25.5,26.85,4.8,19.7],[20.9,25.5,18.45,19.7]];
const bench=[3.3,11.25,11.25,12.05];
const windowCounters=[[.48,10.07,24.05,24.54],[13.22,14.91,24.05,24.54]];
const drinkStation=[15.0,20.75,23.1,24.52];

export function seaglassZone(u,v){
  const du=u-origin[0],dv=v-origin[1],den=1+skew*skew;
  const x=(du-skew*dv)/den,d=(dv+skew*du)/den;
  if(x>0 && x<30.5 && d>0 && d<pavilionDepth)return zone;
  return null;
}

export function allowSeaglass(extend,colliders){
  allowFootprint(corners(room),extend,.18,.24);
  for(const [door,d] of [[bayDoor,pavilionDepth],[patioDoor,0]]){
    allowFootprint(corners(rectangle(...door,d-.85,d+.85)),extend,.17,.20);
  }
  // Approximate the oriented furniture with short boxes so that the aisle
  // clearance at the ends of long counters is preserved.
  function block(name,[x0,x1,d0,d1]){
    const nx=Math.ceil((x1-x0)/2),nd=Math.ceil((d1-d0)/2);
    for(let i=0;i<nx;i++)for(let j=0;j<nd;j++){
      const pts=corners(rectangle(x0+(x1-x0)*i/nx,x0+(x1-x0)*(i+1)/nx,
        d0+(d1-d0)*j/nd,d0+(d1-d0)*(j+1)/nd));
      const xs=pts.map(p=>p[0]),zs=pts.map(p=>p[1]);
      colliders.push({name,minX:Math.min(...xs),maxX:Math.max(...xs),minZ:Math.min(...zs),maxZ:Math.max(...zs)});
    }
  }
  for(const {x,d} of tables)block('Seaglass dining table',[x-1.22,x+1.22,d-.91,d+.91]);
  for(const b of [...counters,drinkStation,...windowCounters])block('Seaglass counter',b);
  block('Sea Bar',[bar[0]-.63,bar[1],bar[2],bar[3]]);
  block('Seaglass banquette',[bench[0],bench[1],bench[2]-1.05,bench[3]+.2]);
  for(const x of [1.15,6.30,11.45,16.60])for(const d of [.75,pavilionDepth-.75]){
    // The entry bay has its structure at the jambs.
    if(d>20 && x>bayDoor[0] && x<bayDoor[1])continue;
    block('Pavilion column',[x-.11,x+.11,d-.11,d+.11]);
  }
}

// Project the reflected view onto the window wall and glass bar in room
// coordinates. A broad falloff gives the concrete a polished, diffuse sheen.
function diningFloor(solid){
  const mat=solid('#aca9a1',.36);
  const [cx,cz]=xy(0,0),[sx,sz]=xy(1,0),[ex,ez]=xy(0,1);
  // Bake the diffuse contact shadows once in floor coordinates. The same
  // table positions drive furniture, collision and shading.
  const canvas=document.createElement('canvas');
  canvas.width=512;canvas.height=416;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#fff';ctx.fillRect(0,0,512,416);
  ctx.scale(512/30.5,416/pavilionDepth);
  ctx.fillStyle='rgba(30,28,24,.33)';ctx.filter='blur(7px)';
  for(const {x,d} of tables)ctx.fillRect(x-1.3,d-.81,2.6,1.62);
  for(const [x,x1,d,d1] of [bar,bench,...counters,drinkStation,...windowCounters])
    ctx.fillRect(x-.12,d-.12,x1-x+.24,d1-d+.24);
  const contact=new THREE.CanvasTexture(canvas);
  contact.flipY=false;
  mat.onBeforeCompile=shader=>{
    shader.uniforms.cafeContact={value:contact};
    shader.uniforms.cafeOrigin={value:new THREE.Vector2(cx,cz)};
    shader.uniforms.cafeAxes={value:new THREE.Vector4(sx-cx,sz-cz,ex-cx,ez-cz)};
    shader.vertexShader='varying vec3 cafePoint;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\ncafePoint=(modelMatrix*vec4(position,1.)).xyz;');
    shader.fragmentShader='varying vec3 cafePoint; uniform sampler2D cafeContact; uniform vec2 cafeOrigin; uniform vec4 cafeAxes;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec2 off=cafePoint.xz-cafeOrigin;
      vec2 loc=vec2(dot(off,cafeAxes.xy),dot(off,cafeAxes.zw));
      vec3 eye=normalize(cafePoint-cameraPosition);
      vec2 ray=vec2(dot(eye.xz,cafeAxes.xy),dot(eye.xz,cafeAxes.zw));
      float glazeEnd=ray.y>0.?24.78:0.;
      float dist=(glazeEnd-loc.y)/(abs(ray.y)<.001?.001:ray.y);
      vec2 windowHit=vec2(loc.x+ray.x*dist,abs(eye.y)*dist);
      float sky=(1.-smoothstep(2.9,5.0,windowHit.y))*smoothstep(-1.,.8,windowHit.x)*(1.-smoothstep(20.,22.,windowHit.x));
      float service=smoothstep(16.9,20.3,loc.x);
      float grain=fract(sin(dot(floor(cafePoint.xz*240.),vec2(1.73,5.39)))*9784.);
      outgoingLight*=mix(vec3(.98,.99,1.),vec3(.49,.49,.51),service)*(.975+.045*grain);
      outgoingLight+=vec3(.24,.29,.32)*sky*(.78+.22*cos(windowHit.x*4.7));
      float barGlow=exp(-1.5*abs(loc.x-19.51))*smoothstep(5.6,6.6,loc.y)*(1.-smoothstep(17.,18.5,loc.y));
      outgoingLight+=vec3(.005,.17,.13)*barGlow;
      outgoingLight*=texture2D(cafeContact,loc/vec2(30.5,24.78)).r;
      #include <opaque_fragment>`);
  };
  return mat;
}

export function buildSeaglass(batch,ground,wall,solid,glass){
  const steel=solid('#30383a'),oak=solid('#ad7645'),yellow=solid('#edcb26');
  oak.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 woodPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nwoodPoint=(modelMatrix*vec4(position,1.)).xyz;');
    shader.fragmentShader='varying vec3 woodPoint;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      float t=dot(woodPoint.xz,vec2(.156,-.988));
      float along=dot(woodPoint.xz,vec2(.988,.156));
      float fiber=t*335.+2.8*sin(along*1.42+t*7.)+.9*sin(t*61.);
      float pores=sin(fiber)*sin(fiber*.517+.4);
      diffuseColor.rgb*=.93+.15*pores+.065*sin(t*28.+.42*sin(along*3.));
    `);
  };
  const stone=solid('#c1beb8'),edge=solid('#c5c6bc'),inset=solid('#3e474a'),porcelain=solid('#e7e4d9');
  const ceiling=solid('#eeebe0'),light=solid('#fff1c9'),concrete=diningFloor(solid);
  yellow.emissive.set('#d0af24');yellow.emissiveIntensity=.20;
  light.emissive.set('#fff0c3');light.emissiveIntensity=1.55;
  ceiling.emissive.set('#ded7c6');ceiling.emissiveIntensity=.42;
  const face=(x,d,x1,d1)=>wall(xy(x,d),xy(x1,d1));
  const base=face(0,0,1,0);
  const box=(mat,x0,x1,d0,d1,y0,y1)=>base.box(mat,x0,x1,y0,y1,-d1,-d0);
  const point=(x,y,d)=>{const [a,b]=xy(x,d);return [a,y,b];};
  ground.floor(concrete,corners(rectangle(0,30.5,0,pavilionDepth)),.075);
  for(const d of [0,pavilionDepth])ground.floor(concrete,corners(rectangle(...(d?bayDoor:patioDoor),d-.18,d+.18)),.077);
  const bentSeat=(x,d,side)=>{
    const p=(u,h,v)=>point(x+u,h,d+side*v);
    // A single bent shell forms the curved seat and back of the yellow chairs.
    const profile=[[-.22,.524,.18],[-.12,.502,.204],[.10,.499,.204],[.18,.54,.194],[.21,.62,.186],[.235,.79,.174],[.232,.832,.137]];
    for(let i=1;i<profile.length;i++){
      const [a,h,r]=profile[i-1],[b,k,s]=profile[i];
      batch.quad(yellow,p(-r,h,a),p(r,h,a),p(s,k,b),p(-s,k,b));
    }
    for(const u of [-.15,.15])for(const v of [-.14,.14])beam(batch,yellow,p(1.23*u,.077,1.27*v),p(u,.51,v),.032);
  };
  function stool(x,d){
    const corner=(a,h,b)=>point(x+a,h,d+b);
    for(const a of [-.15,.15])for(const b of [-.13,.13]){
      beam(batch,steel,corner(1.52*a,.076,1.58*b),corner(a,.77,b),.026);
    }
    for(const a of [-.19,.19])beam(batch,steel,corner(a,.33,-.173),corner(a,.33,.173),.019);
    for(const b of [-.173,.173])beam(batch,steel,corner(-.19,.33,b),corner(.19,.33,b),.019);
    // Saddle top with a shallow dip across the centre.
    for(let i=0;i<8;i++){
      const at=j=>{const u=(j/8-.5)*.42;return [u,.787+.031*(u/.21)**2,.162+.027*Math.sin(Math.PI*j/8)];};
      const [a,h,r]=at(i),[b,k,s]=at(i+1);
      batch.quad(oak,corner(a,h,-r),corner(b,k,-s),corner(b,k,s),corner(a,h,r));
      for(const side of [-1,1])batch.quad(oak,corner(a,h-.027,side*r),corner(b,k-.027,side*s),corner(b,k,side*s),corner(a,h,side*r));
    }
  }
  function table(x,d,high){
    const height=high?1.11:.82,half=1.21;
    box(oak,x-half,x+half,d-.42,d+.42,height-.045,height);
    box(steel,x-half,x+half,d-.42,d+.42,height-.077,height-.046);
    for(const dx of [-1.15,1.15])for(const dd of [-.365,.365]){
      box(steel,x+dx-.023,x+dx+.023,d+dd-.023,d+dd+.023,.075,height-.065);
    }
    for(const dx of [-.59,.59])for(const side of [-1,1]){
      if(high)stool(x+dx,d+side*.72);else bentSeat(x+dx,d+side*.70,side);
    }
  }
  for(const {x,d,high} of tables)table(x,d,high);
  for(const [a,b,d,e] of windowCounters){
    box(oak,a,b,d,e,.995,1.04);
    for(let x=a+.43;x<b-.28;x+=1.23){
      box(steel,x-.022,x+.022,d+.1,d+.15,.075,.995);
      bentSeat(x,d-.39,-1);
    }
  }
  box(oak,...bench,.08,.55);
  box(inset,bench[0],bench[1],11.75,12.02,.55,1.12);
  for(const x of [4.35,6.65,8.95]){
    box(oak,x-.85,x+.85,10.26,10.98,.77,.816);
    box(steel,x-.05,x+.05,10.54,10.69,.08,.77);
  }
  const colors=['#257f93','#7fbaa9','#b0cccb','#c9d2bd','#5ca7b8','#2e7897','#a1b47f','#587984','#d2c5a0'].map(c=>solid(c,.30));
  const tiled=(w,length,height)=>{
    w.box(edge,0,length,1.0,1.0+height,-.09,.01);
    for(let j=0;j<Math.floor(height/.18);j++)for(let i=0;i<Math.floor(length/.34);i++){
      const shade=Math.floor(Math.abs(Math.sin(173*i+73*j+2)*981))%colors.length;
      w.panel(colors[shade],i*.34+.005,(i+1)*.34-.005,1+j*.18+.006,1+(j+1)*.18-.006,.023);
    }
  };
  box(inset,...drinkStation,.075,1);
  box(stone,...drinkStation,1,1.055);
  tiled(face(15,24.48,20.75,24.48),5.75,1.46);
  for(let i=0;i<6;i++){
    const [x,z]=xy(16+i*.47,23.7);
    turned(batch,edge,x,z,[[1.055,.115],[1.49,.115],[1.515,.083],[1.52,.001]],12);
  }

  // Alternating exposed plate edges catch light in horizontal strata beneath
  // the continuous stainless rim and the glazed food display.
  const layers=['#0ba5a1','#008988','#78e4d9','#228784'].map(c=>{
    const mat=solid(c,.24);mat.emissive.set(c);mat.emissiveIntensity=.7;return mat;
  });
  box(steel,...bar,.075,.16);
  for(let i=0;i<60;i++){
    const y=.16+i*.015,lip=i%3===0?.014:0;
    box(layers[i%4],bar[0]-lip,bar[1]+lip,bar[2]-lip,bar[3]+lip,y,y+.0149);
  }
  box(edge,bar[0]-.16,bar[1]+.08,bar[2]-.08,bar[3]+.08,1.055,1.115);
  for(let d=7.1;d<17.4;d+=1.22)stool(bar[0]-.44,d);
  function foodGuard(x,from,to){
    const w=face(x,from,x,to);
    w.panel(glass,0,w.length,1.12,1.59,0);
    for(let s=.08;s<w.length;s+=1.58)w.box(edge,s-.018,s+.018,1.10,1.62,-.025,.025);
    w.box(edge,0,w.length,1.59,1.62,-.06,.06);
  }
  foodGuard(19.34,6.3,17.48);foodGuard(25.65,5.05,18.25);
  for(const b of counters){
    box(steel,...b,.075,.17);box(stone,...b,.17,1.04);
    box(porcelain,b[0]-.055,b[1]+.055,b[2]-.055,b[3]+.055,1.04,1.11);
  }
  const rock=[solid('#aaa9a6'),solid('#bab9b6'),solid('#d3d0c9')];
  const stoneFront=face(25.5,18.43,25.5,4.8);
  for(let i=0;i<48;i++){
    const a=i*stoneFront.length/48,b=(i+1)*stoneFront.length/48,tip=(a+b)*.5+.06*Math.sin(i);
    batch.triangle(rock[i%3],stoneFront.point(a,.18,.01),stoneFront.point(b,.18,.01),stoneFront.point(tip,1.04,.047));
  }
  // Plate stacks, shallow hotel pans and potted herbs occupy the photographed
  // counter. Each item uses the same static batch as the cabinet below it.
  const greens=[solid('#687b3f'),solid('#8b994c')],tomato=solid('#bc5d3d');
  function plateStack(x,d,count){
    const [a,b]=xy(x,d),profile=[[1.116,.16]];
    for(let j=0;j<count;j++){
      const h=1.12+j*.018;
      profile.push([h,.168],[h+.012,.204],[h+.016,.197]);
    }
    profile.push([profile.at(-1)[0]+.001,.001]);turned(batch,porcelain,a,b,profile,22);
  }
  for(const [x,d,n] of [[18.92,6.54,13],[18.34,6.61,10],[18.93,10.05,8],[25.99,5.24,15],[25.99,5.73,9]])plateStack(x,d,n);
  for(const d of [7.40,10.92,14.52]){
    const x=18.32,[a,b]=xy(x,d);
    turned(batch,porcelain,a,b,[[1.12,.13],[1.41,.20],[1.425,.19]],14);
    for(let j=0;j<15;j++){
      const t=j*2.399,r=.12+(j%3)*.06,h=1.60+(j%5)*.095;
      const tip=point(x+r*Math.cos(t),h,d+r*Math.sin(t));
      beam(batch,greens[0],point(x,1.40,d),tip,.009);
      batch.quad(greens[j%2],tip,point(x+.8*r*Math.cos(t)-.066,h-.06,d+.8*r*Math.sin(t)),
        point(x+.51*r*Math.cos(t),h-.106,d+.51*r*Math.sin(t)),point(x+.8*r*Math.cos(t)+.066,h-.06,d+.8*r*Math.sin(t)));
    }
  }
  for(let k=0;k<6;k++){
    const d=7.9+1.64*k;
    box(edge,18.54,19.22,d,d+.84,1.116,1.158);
    for(let j=0;j<5;j++){
      const [x,z]=xy(18.70+j%2*.25,d+.11+j*.14);
      turned(batch,k%2?greens[j%2]:tomato,x,z,[[1.15,.05],[1.20,.090],[1.25,.056],[1.26,.001]],7);
    }
  }
  const kitchenWall=face(29.8,21,29.8,3);
  tiled(kitchenWall,18,1.8);
  box(steel,27.95,29.7,5,18.0,.09,1.04);
  box(edge,27.75,29.7,6,16.5,2.50,2.80);
  for(let d=6;d<18;d+=1.23){
    box(edge,25.68,26.51,d,d+.71,1.11,1.16);
    box(inset,25.74,26.45,d+.05,d+.66,1.15,1.17);
  }
  // Stainless equipment and open shelves behind the serving queue.
  for(let d=5.7;d<18;d+=2.35){
    box(edge,28.3,29.2,d,d+1.1,1.04,1.81);
    box(inset,28.26,28.30,d+.10,d+.98,1.25,1.71);
  }
  box(edge,21.0,25.5,19.85,20.7,.085,1.05);
  tiled(face(20.95,20.79,25.55,20.79),4.6,1.62);
  // Individually suspended acoustic rafts leave dark slots between panels.
  const dark=solid('#363a39');
  box(dark,0,30.5,.02,pavilionDepth-.02,4.08,4.14);
  for(let x=.4;x<21.2;x+=3.04)for(let d=.46;d<24;d+=3.46){
    box(ceiling,x,x+2.78,d,Math.min(d+2.76,24.5),3.77,3.89);
    box(edge,x+.09,x+2.63,d-.13,d-.033,3.70,3.81);
    box(light,x+.13,x+2.59,d-.116,d-.043,3.679,3.704);
  }
  const kitchenCeiling=solid('#e5e2d8');kitchenCeiling.emissive.set('#d5d1c6');kitchenCeiling.emissiveIntensity=.35;
  box(kitchenCeiling,17.48,30.5,0,pavilionDepth,3.54,3.80);
  for(const x of [18.65,22.6,26.1,28.7])for(let d=1;d<24;d+=2.7){
    const [a,b]=xy(x,d);
    turned(batch,light,a,b,[[3.526,.001],[3.527,.113],[3.55,.113]],12);
  }
}
