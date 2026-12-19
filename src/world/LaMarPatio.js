// La Mar venue guide (2025), p. 4. The wider landward pockets follow the plan
// and mapped public promenade. All local dimensions are estimates in metres.
import * as THREE from 'three';
import { RoomReflectionProbe } from './RoomReflectionProbe.js';
import { allowFootprint } from './WalkableFootprint.js';
import { beam, turned } from './WaterfrontFixtures.js';

const front=39.61, end=50.29;
const edges=[
  [-13.58,front],[6.81,front],[6.81,44.65],[4.17,44.65],
  [4.17,end],[-11.54,end],[-11.54,43.78],[-13.58,43.78],
];
const columns=[-10.95,-4.65,3.86].flatMap(x=>[43.92,49.95].map(b=>[x,b]));
const planters=[[-7.85,43.91],[-.12,43.91],[-8.35,49.76],[2.45,49.76]];
const tables=[[-12.17,42.36],[-9.64,42.42],[-6.25,42.65],[-1.34,42.65],[2.94,42.42],[5.64,42.36],
  [-9.58,46.02],[-6.22,46.02],[-1.11,45.88],[2.35,45.85],
  [-9.57,48.66],[-6.20,48.72],[-1.12,48.68],[2.30,48.48]];
const zone={id:'la-mar-patio',name:'La Mar · Waterfront patio'};

export function patioArea(x,b){
  if(b<front || b>end)return null;
  const left=b<=43.78 ? edges[0][0] : edges[5][0];
  const right=b<=44.65 ? edges[1][0] : edges[4][0];
  return x>=left && x<=right ? zone:null;
}

export function allowPatio(plan,extend,block){
  allowFootprint(edges.map(([x,b])=>plan(x,b)),extend,.18);
  for(const [x,b] of tables)block(x,b,.74,.99,'patio table and mesh chairs');
  for(const [x,b] of columns)block(x,b,.064,.064,'patio canopy column');
  for(const [x,b] of planters)block(x,b,.45,.27,'patio planter');
}

function teakTiles(solid,frame){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=512;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#3c302a';ctx.fillRect(0,0,512,512);
  let seed=97;
  const random=()=>{seed=(seed*16807)%2147483647;return seed/2147483647;};
  for(let y=0;y<4;y++)for(let x=0;x<4;x++){
    ctx.save();ctx.translate(x*128+64,y*128+64);
    if((x+y)%2)ctx.rotate(Math.PI/2);
    for(let i=0;i<8;i++){
      const top=-64+i*16,tone=Math.round(81+29*random());
      ctx.fillStyle='rgb('+[tone+27,tone,tone-12].join(',')+')';ctx.fillRect(-63,top+1,126,14);
      for(let j=0;j<18;j++){
        ctx.fillStyle=j%2?'rgba(42,25,16,.15)':'rgba(238,188,134,.12)';
        ctx.fillRect(-62+random()*70,top+1+12*random(),10+44*random(),.58);
      }
    }
    ctx.restore();
  }
  const map=new THREE.CanvasTexture(canvas);map.wrapS=map.wrapT=THREE.RepeatWrapping;
  map.colorSpace=THREE.SRGBColorSpace;map.repeat.set(.42,.42);
  map.rotation=Math.atan2(-frame.tz,frame.tx);
  const mat=solid('#cbb7a8',.38);mat.map=map;mat.userData.groundTiling=true;
  return mat;
}

export function buildPatio(batch,ground,wall,solid,plan,m){
  const frame=wall(plan(0,0),plan(1,0));
  const box=(mat,a,b,lo,hi,c,d)=>frame.box(mat,a,b,lo,hi,-d,-c);
  const point=(x,b,h)=>{const [wx,wz]=plan(x,b);return [wx,h,wz];};
  const rod=(mat,x1,b1,h1,x2,b2,h2,width)=>beam(batch,mat,point(x1,b1,h1),point(x2,b2,h2),width);
  const metal=solid('#554e48',.4),linen=solid('#dbcbb9'),chair=solid('#44484b',.72),
    frameMetal=solid('#727574',.35),top=solid('#beafa0',.38),china=solid('#e0dacb',.32),
    glass=solid('#abb8bb',.27),napkin=solid('#c5bdae'),charcoal=solid('#3b4040'),
    gold=solid('#a88958',.36),bulb=solid('#ffda99');
  glass.transparent=true;glass.opacity=.46;glass.depthWrite=false;
  bulb.emissive.set('#ffb75d');bulb.emissiveIntensity=.85;
  linen.emissive.set('#9e8c7a');linen.emissiveIntensity=.27;
  // A static, game-rendered daylight panorama gives the timber a broad grazing
  // reflection and the metal-topped tables a tighter one without extra scene renders.
  const probe=new RoomReflectionProbe(new URL('./textures/la-mar-patio-probe.webp',import.meta.url).href,{
    origin:plan(0,0),axis:[frame.tx,frame.tz],min:[-13.58,.077,-end],max:[6.81,3.80,-front],
    capture:[-3.35,1.55,-45.15],
  });
  const deck=probe.apply(teakTiles(solid,frame),{strength:.46,blur:3.35});
  probe.apply(top,{strength:.28,blur:3.8});
  ground.floor(deck,edges.map(([x,b])=>plan(x,b)),.083);
  // Rectangular retractable fabric bays, with short side returns against the pavilion.
  function roofBay(a,b,c,d){
    const ridge=(c+d)/2,eave=3.52,peak=3.80;
    for(const [near,nearY,far,farY] of [[c,eave,ridge,peak],[ridge,peak,d,eave]]){
      batch.quad(linen,point(a,near,nearY),point(b,near,nearY),point(b,far,farY),point(a,far,farY));
      for(let x=a+.2;x<b;x+=1.20)rod(metal,x,near,nearY-.045,x,far,farY-.045,.035);
    }
    box(metal,a,b,3.13,3.24,c,c+.09);
    for(let x=a;x<b-.01;x+=1.16){
      const next=Math.min(x+1.16,b);
      rod(metal,x,c,3.22,(x+next)/2,c,3.51,.035);rod(metal,(x+next)/2,c,3.51,next,c,3.22,.035);
    }
    for(const x of [a,b])box(metal,x-.043,x+.043,3.40,3.54,c,d);
  }
  for(const [a,b] of [[-11.54,-4.65],[-4.65,4.17]]){
    roofBay(a,b,front,43.92);roofBay(a,b,43.92,47.04);roofBay(a,b,47.04,end);
  }
  roofBay(-13.58,-11.54,front,43.78);roofBay(4.17,6.81,front,44.65);
  for(const [x,b] of columns){
    box(m.alloy,x-.065,x+.065,.083,3.55,b-.065,b+.065);
    box(metal,x-.11,x+.11,.083,.12,b-.11,b+.11);
  }
  for(const b of [41.48,45.46,48.52])for(const x of [-9.05,-4.10,1.05]){
    for(const dx of [-.63,.63])box(metal,x+dx-.018,x+dx+.018,3.05,3.68,b-.02,b+.02);
    // Canted reflector cheeks expose the long heating elements from the aisle.
    for(const side of [-1,1]){
      const edge=b+side*.205,inner=b+side*.133;
      batch.quad(charcoal,point(x-.89,edge,3.15),point(x+.89,edge,3.15),point(x+.89,inner,2.93),point(x-.89,inner,2.93));
    }
    box(metal,x-.89,x+.89,2.95,3.14,b-.14,b+.14);
    for(const db of [-.087,.087])box(gold,x-.70,x+.70,2.934,2.946,b+db-.024,b+db+.024);
  }
  // Perimeter rails follow the stepped deck edge. The opposite side is the dining room.
  for(let i=1;i<edges.length;i++){
    const start=edges[i],finish=edges[(i+1)%edges.length],w=wall(plan(...start),plan(...finish));
    const count=Math.ceil(w.length/2.5);
    for(let j=0;j<count;j++)w.box(frameMetal,j*w.length/count,j*w.length/count+.038,.08,.98,-.018,.018);
    for(const h of [.45,.93])w.box(frameMetal,0,w.length,h,h+.035,-.024,.024);
  }
  // Fine warp and weft in the charcoal sling backs. Both sides share one map.
  const sling=document.createElement('canvas');sling.width=sling.height=32;
  const weave=sling.getContext('2d');weave.fillStyle='#b7bdc1';weave.fillRect(0,0,32,32);
  weave.fillStyle='#757d80';
  for(let i=0;i<32;i+=4){weave.fillRect(i,0,.9,32);weave.fillRect(0,i,32,.9);}
  chair.map=new THREE.CanvasTexture(sling);
  chair.map.wrapS=chair.map.wrapT=THREE.RepeatWrapping;chair.map.colorSpace=THREE.SRGBColorSpace;
  chair.map.repeat.set(11,11);chair.userData.wallTiling=true;chair.userData.wallBasis=[frame.tx,frame.tz];
  function meshChair(x,b,sign){
    const seat=b+sign*.53,back=b+sign*.79;
    for(const dx of [-.204,.204]){
      rod(frameMetal,x+dx,seat-sign*.16,.09,x+dx,seat-sign*.13,.51,.028);
      rod(frameMetal,x+dx,back+sign*.035,.09,x+dx,back+sign*.07,.89,.03);
      rod(frameMetal,x+dx,back+sign*.02,.52,x+dx,seat-sign*.15,.50,.028);
    }
    box(chair,x-.21,x+.21,.483,.508,seat-.19,seat+.19);
    batch.quad(chair,point(x-.215,back,.50),point(x+.215,back,.50),point(x+.215,back+sign*.068,.86),point(x-.215,back+sign*.068,.86));
    rod(frameMetal,x-.218,back+sign*.068,.87,x+.218,back+sign*.068,.87,.025);
  }
  function lathe(mat,x,b,profile,sides=12){
    const [wx,wz]=plan(x,b);turned(batch,mat,wx,wz,profile,sides);
  }
  for(const [x,b] of tables){
    box(top,x-.74,x+.74,.775,.815,b-.405,b+.405);
    for(const dx of [-.65,.65])for(const db of [-.32,.32])box(frameMetal,x+dx-.022,x+dx+.022,.084,.778,b+db-.022,b+db+.022);
    for(const dx of [-.37,.37])for(const side of [-1,1]){
      const cx=x+dx,cb=b+side*.235;
      meshChair(cx,b,side);
      lathe(china,cx,cb,[[.816,.10],[.834,.124],[.839,.119],[.832,.001]]);
      box(napkin,cx-.075,cx+.075,.840,.856,cb-.053,cb+.053);
      lathe(glass,cx+.145,b+side*.095,[[.816,.036],[.905,.045],[.909,.041],[.827,.031]],10);
    }
    lathe(gold,x,b,[[.816,.072],[.830,.072],[.844,.011],[1.025,.009],[1.035,.008]]);
    lathe(bulb,x,b,[[1.027,.057],[1.031,.062],[1.065,.036],[1.066,.002]]);
  }
  const leaves=['#4b603c','#748046','#566a40','#89904d'].map(c=>solid(c));
  for(const [x,b] of planters){
    box(charcoal,x-.45,x+.45,.09,.65,b-.27,b+.27);
    box(metal,x-.44,x+.44,.647,.66,b-.26,b+.26);
    for(let j=0;j<78;j++){
      const a=j*2.4,sx=x+.32*Math.sin(j*4.5),sb=b+.18*Math.cos(j*2.7);
      const upright=j%4===0,spread=upright?.16:.37+.13*Math.sin(j*3.1);
      const rise=upright?.75+.23*Math.cos(a):.41+.13*Math.sin(j*1.56);
      const sag=upright?.12:.39+.14*Math.cos(a);
      function blade(t,side){
        const width=(upright?.052:.021)*Math.sin(Math.PI*t)**.7;
        const reach=spread*t*t;
        return point(sx+reach*Math.cos(a)-side*width*Math.sin(a),
          sb+reach*Math.sin(a)+side*width*Math.cos(a),.657+rise*t+sag*t*(1-1.78*t));
      }
      for(let k=0;k<5;k++){
        const a=k/5,b=(k+1)/5;
        batch.quad(leaves[j%4],blade(a,-1),blade(a,1),blade(b,1),blade(b,-1));
      }
    }
  }
}
