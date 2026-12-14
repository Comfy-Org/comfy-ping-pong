// © OpenStreetMap contributors. Building 288396169, park path 196831101,
// sidewalk 364406250, approaches 128240112 and staircase 1332073248–51.
// The 2018 Aquarium of the Bay exterior photo supplies the balcony and finishes.
import * as THREE from 'three';
import plan from './AquariumPlazaPlan.json';
import {pierPoint} from './PierOne.js';
import {offsetPath} from './MissionCrossing.js';
import {allowFootprint} from './WalkableFootprint.js';
import {facadeLettering} from './FacadeLettering.js';
import {beam,turned} from './WaterfrontFixtures.js';

const foot=[-1801.19,-249.42],run=Math.hypot(1.17,5.27),s=1.17/run,c=5.27/run;
const site=([x,d])=>[foot[0]+c*x-s*d,foot[1]-s*x-c*d];
const point=p=>pierPoint(site(p));
const rect=(x0,x1,d0,d1)=>[[x0,d0],[x1,d0],[x1,d1],[x0,d1]];
const strip=(line,half)=>offsetPath(line,half).concat(offsetPath(line,-half).reverse());
const grade=.065,entry=.745,landing=3.295,balcony=5.635;
const apron=[[27.9,-39.7],[26.5,-28.3],[27.6,-23.0],[19.6,-9.1],[16.4,-6.4],
  [12.7,-7.1],[2.25,-7.1],[2.25,2.47],[-3.22,2.47],[-3.22,-4.7],[-14.4,-4.7],
  [-18,-6.9],[-22,1.6],[-7.9,16.7],[-.20,36.2],[17.0,18.4],[33.5,-9.5],[46,-19.8],[34.5,-32.2]];
const approaches=[strip(plan.park,2.05),strip(plan.sidewalk.slice(0,3),2.22),strip([[44.43,-21.25],[53.85,-25.11],[60.28,-31.46]],1.55),apron];
const flights=[
  {start:[0,2.37],end:[0,1.01],width:5.7,count:4,base:grade,top:entry},
  {start:[0,0],end:[0,-5.40],width:3.75,count:15,base:entry,top:landing},
  {start:[-1.38,-7.18],end:[-6.23,-7.18],width:3.2,count:13,base:landing,top:balcony},
];
const landings=[
  {ring:rect(-2.85,2.85,-.08,1.02),height:entry},
  {ring:rect(-1.45,1.90,-8.80,-5.34),height:landing},
  {ring:rect(-14,-6.16,-11.71,-5.58),height:balcony},
];
function flightOutline(flight){
  const {start,end,width}=flight;
  return strip([start,end],width/2);
}
const zone={id:'aquarium-plaza',name:'Pier 39 · Aquarium of the Bay'};
function within([x,d],ring){
  let hit=false;
  for(let i=0,j=ring.length-1;i<ring.length;j=i++){
    const [a,b]=ring[i],[u,v]=ring[j];
    if((b>d)!==(v>d) && x<a+(u-a)*(d-b)/(v-b))hit=!hit;
  }
  return hit;
}
// Extend past the seams on the walking rectangles only. Visible stair dimensions
// stay tied to the surveyed runs and the inset never leaves a gap at a landing.
function connectedFlight(f){
  const [x,d]=f.start,dx=f.end[0]-x,dd=f.end[1]-d;
  const t=.47/Math.hypot(dx,dd);
  return flightOutline({...f,start:[x-dx*t,d-dd*t],end:[f.end[0]+dx*t,f.end[1]+dd*t]});
}
const walk=[...approaches,...landings.map(p=>p.ring),...flights.map(connectedFlight)];
const corners=walk.flat().map(site);
const bounds=new THREE.Box2().setFromPoints(corners.map(([u,v])=>new THREE.Vector2(u,v)));
export function aquariumZone(u,v){
  if(u<bounds.min.x || u>bounds.max.x || v<bounds.min.y || v>bounds.max.y)return null;
  const a=u-foot[0],b=v-foot[1],local=[a*c-b*s,-a*s-b*c];
  return walk.some(ring=>within(local,ring))?zone:null;
}
export function allowAquarium(extend,colliders){
  const [x,z]=point([4.38,-4.3]);
  colliders.push({name:"Aquarium plaza lamp",minX:x-.10,maxX:x+.10,minZ:z-.10,maxZ:z+.10});
  for(const ring of walk)allowFootprint(ring.map(point),extend,.095,.34);
}

function graphic(parent,frame,url,x0,x1,lo,hi,d,transparent=false){
  const tex=new THREE.TextureLoader().load(url);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=8;
  const mesh=new THREE.Mesh(new THREE.PlaneGeometry(x1-x0,hi-lo),new THREE.MeshStandardMaterial({
    map:tex,transparent,depthWrite:!transparent,roughness:.73,emissive:'#243038',emissiveIntensity:.4,
  }));
  mesh.position.fromArray(frame.point((x0+x1)/2,(lo+hi)/2,d));
  mesh.rotation.y=-Math.atan2(frame.tz,frame.tx);
  parent.add(mesh);
}

export function buildAquarium(batch,ground,wall,solid,parent,{roads,concrete}){
  const w=wall(point([0,0]),point([1,0]));
  const p=(x,y,d)=>w.point(x,y,d);
  const floor=(ring,y,m)=>ground.floor(m,ring.map(point),y);
  const white=solid('#e9e7e6'),blue=solid('#16577b'),trim=solid('#174462'),silver=solid('#cdd2cf',.40);
  white.emissive.set('#696f72');
  const ceiling=solid('#c9c6be'),glass=solid('#416072',.29),joint=solid('#b6b2ac');
  const handrail=solid('#ac653e'),woodchips=solid('#ad8d68'),lawn=solid('#829160');
  const plinth=solid('#a19e95'),tread=solid('#bebbb3'),nosing=solid('#d9d7d0');
  const grain=new THREE.TextureLoader().load(new URL('./textures/pier-29-cast-concrete.webp',import.meta.url).href);
  grain.colorSpace=THREE.SRGBColorSpace;grain.wrapS=grain.wrapT=THREE.RepeatWrapping;
  grain.repeat.set(.31,.48);grain.anisotropy=8;
  for(const material of [ceiling,plinth]){
    material.map=grain;material.userData.wallTiling=true;material.userData.wallBasis=[w.tx,w.tz];
    material.emissive.set('#484947');
  }
  const line=(m,a,b,width)=>beam(batch,m,p(...a),p(...b),width);
  const paint=(text,x,y,d,width,height,color,serif=false)=>
    facadeLettering(parent,w,text,x,y,d,width,height,color,serif?'Georgia, serif':'Arial, sans-serif');

  // Fill the junction between the two branches traced in the previous park pass.
  floor([[29,-46.5],[62,-76.8],[66,-72],[60,-31],[44.65,-20.3],[26.15,-39.9]],grade-.009,lawn);
  floor(plan.play,grade-.005,woodchips);
  const field=[[14.5,-40],[28,-41.4],[45.5,-21.1],[32.2,-9.3],[13,20.9],
    [-.2,36.6],[-8.3,17.4],[-22.8,2.1],[-16,-15],[-25,-18],[-19,-29]];
  floor(field,grade-.01,concrete);
  // The return view looks inland across the Embarcadero and Beach Street.
  // Opposite blocks follow mapped outlines. Window spacing and garage decks are estimated.
  const streetEdge=offsetPath(plan.sidewalk,-3.1);
  batch.floor(roads,[...streetEdge,[-48,134],[21,260],[137,160],[137,-18],[65,-22]].map(point),-.09);
  batch.floor(concrete,[...offsetPath(plan.sidewalk,3.1),...streetEdge.toReversed()].map(point),grade-.025);
  const trackMetal=solid('#6d7373',.36);
  for(const alignment of plan.trackLines){
    batch.strip(plinth,alignment.map(point),2.65,-.078);
    for(const offset of [-.7175,.7175])batch.strip(trackMetal,offsetPath(alignment,offset).map(point),.064,-.065);
  }
  const blockWall=solid('#c7beb0'),shadeGlass=solid('#586775',.42),deckShadow=solid('#5e5d59');
  for(const [index,block] of plan.viewBlocks.entries()){
    batch.floor(blockWall,block.ring.map(point),block.height);
    for(let i=0;i<block.ring.length;i++){
      const a=block.ring[(i+1)%block.ring.length],b=block.ring[i],f=wall(point(a),point(b));
      f.panel(blockWall,0,f.length,-.09,block.height);
      const bays=Math.floor(f.length/(index===2?7.4:4.15));
      for(let bay=0;bay<bays;bay++)for(let level=0;level<block.levels;level++){
        const u=bay*f.length/bays+.24,h=level*block.height/block.levels;
        // Draw on both sides of the polygon face, honoring either survey winding.
        for(const depth of [-.022,.022])f.panel(index===2?deckShadow:shadeGlass,u,(bay+1)*f.length/bays-.24,h+.78,h+block.height/block.levels-.42,depth);
      }
    }
  }
  for(const [index,ring] of approaches.entries())floor(ring,grade+index*.001,concrete);

  // Ground-floor volumes and the set-back shed above the cantilevered deck.
  const ring=plan.footprint;
  for(let i=0;i<ring.length;i++){
    const frame=wall(point(ring[i]),point(ring[(i+1)%ring.length]));
    // On the front deck the open colonnade projects ahead of the ground-floor
    // wall. The surveyed perimeter follows the upper slab in these three bays.
    if(i!==31 && i!==32 && i!==33 && i!==34)frame.panel(white,0,frame.length,grade,balcony-.24);
    frame.box(ceiling,0,frame.length,balcony-.24,balcony,-.05,.055);
  }
  batch.floor(ceiling,ring.map(point),balcony);
  const roofHeight=x=>12.73-.13*(x+3.3);
  function roof(ring,height){
    batch.floor(white,ring.map(point),(x,z)=>height((x-w.origin[0])*w.tx+(z-w.origin[1])*w.tz));
    for(let i=0;i<ring.length;i++){
      const a=ring[i],b=ring[(i+1)%ring.length],f=wall(point(a),point(b));
      const left=height(a[0]),right=height(b[0]);
      batch.quad(white,f.point(0,balcony,0),f.point(f.length,balcony,0),
        f.point(f.length,right,0),f.point(0,left,0));
      f.box(blue,-.025,.025,left-.14,left+.14,-.09,.09);
      for(const offset of [-.10,.10])batch.quad(blue,f.point(0,left-.13,offset),f.point(f.length,right-.13,offset),
        f.point(f.length,right+.12,offset),f.point(0,left+.12,offset));
      batch.quad(blue,f.point(0,left+.12,-.10),f.point(f.length,right+.12,-.10),
        f.point(f.length,right+.12,.10),f.point(0,left+.12,.10));
    }
  }
  roof([[-3.30,-11.85],[-3.30,-40.70],[9,-38],[22,-26],[14.4,-12]],roofHeight);
  roof([[-43,-31],[-42,-43],[-3.34,-40.69],[-3.34,-15.4],[-14.2,-15.4],[-29.4,-24]],
    x=>9.52-.028*Math.abs(x+10));
  // The blue-capped roof exhaust is visible behind the sign in the public plaza photos.
  const [ventX,,ventZ]=p(1.6,0,-14.2),roofY=roofHeight(1.6);
  turned(batch,trim,ventX,ventZ,[[roofY-.05,.29],[roofY+.41,.29],[roofY+.43,.39],[roofY+.50,.39],[roofY+.56,.10]],16);
  // Narrow expansion joints and louvres in the high white facade.
  for(let a=-2.5;a<14.4;a+=3.55)w.box(joint,a,a+.018,balcony,roofHeight(a)-.13,-11.99,-11.84);
  for(const [x,y] of [[-2.1,10.46],[-.65,8.34],[13.0,9.88]]){
    w.box(ceiling,x-.43,x+.43,y-.30,y+.30,-11.82,-11.75);
    for(let k=0;k<5;k++)w.box(trim,x-.35,x+.35,y-.20+k*.092,y-.17+k*.092,-11.74,-11.71);
  }
  graphic(parent,w,new URL('./textures/aquarium-facade-sign.webp',import.meta.url).href,
    .58,6.16,8.55,11.65,-11.68,true);
  for(const [a,b] of [[3.3,4.7],[6.8,8.25],[12.8,14.2],[-10.2,-8.5]]){
    const depth=a<0?-11.76:-11.71;
    w.box(trim,a,b,balcony,balcony+2.05,depth-.055,depth);
    w.panel(glass,a+.08,b-.08,balcony+.13,balcony+1.95,depth+.012);
    w.box(silver,(a+b)/2-.018,(a+b)/2+.018,balcony+.1,balcony+1.98,depth+.014,depth+.035);
  }
  const tile=solid('#214865'),darkGlass=solid('#294451',.30);
  const shade=solid('#a5a6a3'),recess=solid('#868c8a');
  w.box(shade,-14.25,-6.20,grade,balcony,-12.28,-11.82);
  w.box(white,-14.25,-6.20,balcony,balcony+2.40,-12.28,-11.82);
  const returnWall=wall(point([-23.55,-11.64]),point([-14.24,-11.85]));
  returnWall.panel(recess,0,returnWall.length,grade,balcony);
  w.box(ceiling,-13.8,-6.3,balcony-.60,balcony-.31,-6.9,-6.68);
  w.box(tile,-14.1,-6.26,grade,1.71,-11.82,-11.76);
  for(const x of [-12.70,-8.40]){
    w.box(trim,x-.51,x+.51,grade,2.24,-11.74,-11.67);
    w.panel(darkGlass,x-.43,x+.43,.18,2.14,-11.65);
    w.box(silver,x+.29,x+.32,.91,1.22,-11.64,-11.57);
  }
  for(const x of [-12.4,-10.85,-9.25,-7.62]){
    w.box(trim,x-.38,x+.38,3.73,4.78,-11.80,-11.73);
    w.panel(glass,x-.33,x+.33,3.80,4.72,-11.72);
  }
  for(let x=-13.96;x<-6.25;x+=.30)w.panel(joint,x,x+.009,.12,1.7,-11.74);
  graphic(parent,w,new URL('./textures/aquarium-facade-sign.webp',import.meta.url).href,
    -11.55,-9.5,2.20,3.34,-11.70,true);
  // The doorway sits under a projecting blue fabric awning on the upper deck.
  batch.quad(blue,p(-13.8,8.02,-11.79),p(-5.7,8.02,-11.79),p(-5.7,7.67,-10.33),p(-13.8,7.67,-10.33));
  w.box(blue,-13.8,-5.7,7.47,7.67,-10.39,-10.31);
  for(const a of [-13.55,-10.0,-5.98])line(trim,[a,7.21,-11.78],[a,7.64,-10.36],.045);
  const mural=new URL('./textures/aquarium-turtle-panel.webp',import.meta.url).href;
  const jelly=new URL('./textures/aquarium-jelly-windows.webp',import.meta.url).href;
  graphic(parent,w,mural,-5.40,2.04,2.60,6.63,-8.70);
  w.box(white,2.04,13.8,4.7,6.34,-11.82,-8.82);
  graphic(parent,w,jelly,2.16,12.50,.22,3.04,-8.75);
  for(let a=2.16;a<=12.51;a+=1.715)w.box(trim,a-.041,a+.041,.16,3.1,-8.78,-8.68);
  for(const h of [.18,2.38,3.06])w.box(trim,2.12,12.54,h,h+.067,-8.77,-8.64);
  w.box(ceiling,-14,-6.16,balcony-.32,balcony,-11.82,-5.56);
  w.box(trim,-14,-6.16,balcony-.055,balcony+.018,-5.58,-5.51);

  function rail(a,b,height=1.04){
    const n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[2]-a[2])/.145));
    for(let i=0;i<=n;i++){
      const t=i/n,x=a[0]+(b[0]-a[0])*t,y=a[1]+(b[1]-a[1])*t,d=a[2]+(b[2]-a[2])*t;
      line(blue,[x,y,d],[x,y+height,d],i%7===0?.049:.022);
    }
    line(blue,[a[0],a[1]+.12,a[2]],[b[0],b[1]+.12,b[2]],.043);
    line(handrail,[a[0],a[1]+height,a[2]],[b[0],b[1]+height,b[2]],.072);
  }
  for(const [a,b] of [[-14,-6.23],[1.92,13.7]]){
    const deckHeight=a>0?6.48:balcony;
    if(a>0)w.box(ceiling,a,b,6.18,deckHeight,-11.82,-5.56);
    rail([a,deckHeight,-5.54],[b,deckHeight,-5.54]);
  }
  for(const {start,end,count,width,base,top} of flights){
    const [x,d]=start,dx=end[0]-x,dd=end[1]-d,len=Math.hypot(dx,dd);
    const nx=-dd/len,nz=dx/len;
    const edge=(t,side)=>[x+dx*t+side*nx*width/2,d+dd*t+side*nz*width/2];
    for(let i=0;i<count;i++){
      const lo=base+(top-base)*i/count,hi=base+(top-base)*(i+1)/count;
      const near=i/count,far=(i+1)/count,A=edge(near,-1),B=edge(near,1);
      floor([A,B,edge(far,1),edge(far,-1)],hi,tread);
      const v=(q,y)=>p(q[0],y,q[1]);
      batch.quad(plinth,v(A,lo),v(B,lo),v(B,hi),v(A,hi));
      line(nosing,[A[0],hi+.006,A[1]],[B[0],hi+.006,B[1]],.022);
      for(const side of [-1,1]){
        const nearPt=edge(near,side),farPt=edge(far,side);
        batch.quad(ceiling,v(nearPt,base-.10),v(farPt,base-.10),v(farPt,hi),v(nearPt,hi));
      }
    }
    for(const side of [-1,1]){
      const a=edge(0,side),b=edge(1,side);
      if(count===13)rail([a[0],base,a[1]],[b[0],top,b[1]]);
      else{
        const cap=count===4?silver:handrail;
        line(cap,[a[0],base+.90,a[1]],[b[0],top+.90,b[1]],.075);
        for(const t of [.025,.34,.66,.975]){
          const xx=a[0]+t*(b[0]-a[0]),dd=a[1]+t*(b[1]-a[1]),yy=base+t*(top-base);
          line(silver,[xx,yy,dd],[xx,yy+.90,dd],.042);
        }
      }
    }
    if(count===15){
      line(silver,[x,base+.88,d],[end[0],top+.88,end[1]],.045);
      for(const t of [.03,.52,.97]){
        const a=[x+dx*t,base+(top-base)*t,d+dd*t];
        line(silver,a,[a[0],a[1]+.88,a[2]],.038);
      }
    }
  }
  for(const {ring,height} of landings)floor(ring,height,tread);

  for(const [x,d] of [[-12.5,-6.33],[-7.6,-6.4],[12.7,-6.2]]){
    const [a,,b]=p(x,grade,d);turned(batch,ceiling,a,b,[[grade,.22],[balcony-.26,.22]],14);
  }
  // The long street-facing return has a second run of blue-framed shop windows.
  const side=wall(point(ring[28]),point(ring[25])),span=side.length;
  side.box(ceiling,0,span,6.16,6.48,-.12,1.10);
  side.box(blue,0,span,6.49,6.54,1.03,1.09);
  side.box(handrail,0,span,7.44,7.51,1.03,1.09);
  for(let i=.08;i<span;i+=.19)side.box(blue,i-.011,i+.011,6.53,7.44,1.04,1.07);
  side.box(white,.25,span-.25,.08,6.16,.08,.20);
  const bays=6,step=(span-.92)/bays;
  for(let i=0;i<bays;i++){
    const a=.46+i*step,b=a+step;
    side.box(trim,a,b,.16,2.72,.21,.27);
    side.panel(glass,a+.07,b-.07,.28,2.62,.28);
    side.box(blue,(a+b)/2-.026,(a+b)/2+.026,.24,2.67,.285,.306);
    side.box(trim,a,b,4.45,5.39,.21,.26);
    side.panel(glass,a+.09,b-.09,4.54,5.30,.27);
  }
  facadeLettering(parent,side,'AQUARIUM OF THE BAY',span*.49,3.64,.291,9.4,.74,'#1c6693','Georgia, serif');
  const lamp=solid('#305b70'),opal=solid('#e3ddbd',.55);
  const [lx,,lz]=p(4.38,grade,-4.3);
  turned(batch,lamp,lx,lz,[[grade,.135],[.33,.116],[.43,.082],[5.93,.059],[6.04,.13]],16);
  turned(batch,opal,lx,lz,[[5.99,.099],[6.11,.17],[6.34,.21],[6.52,.14],[6.57,.075]],18);
  turned(batch,lamp,lx,lz,[[6.56,.080],[6.62,.041],[6.72,.012]],12);
  const banner=solid('#14739b');
  w.box(banner,2.53,3.75,2.64,5.46,-5.53,-5.45);
  paint('Main',3.14,3.36,-5.43,.93,.28,'#f3f3e9');
  paint('Entrance',3.14,3.04,-5.43,1.06,.22,'#f3f3e9');
  paint('↖',3.14,4.14,-5.43,.93,.74,'#ffffff');
  const sign=-2.49;
  w.box(trim,sign-.45,sign+.45,entry,entry+1.82,.65,.72);
  paint('AQUARIUM',sign,entry+1.21,.731,.77,.20,'#b5def0');
  paint('ENTRANCE',sign,entry+.84,.731,.78,.18,'#ffffff');
  // Painted steel flagpoles and fabric in shallow folds along the balcony.
  const flagX=-2.74;
  line(silver,[flagX,balcony,-10.82],[flagX,17.85,-10.82],.069);
  const red=solid('#ac4047'),navy=solid('#213e65');
  for(let stripe=0;stripe<13;stripe++)for(let i=0;i<8;i++){
    const fp=(j,k)=>p(flagX+j*.19,17.74-k*.071-j*.043,-10.82+Math.sin(j*.99)*.11);
    batch.quad(stripe<7 && i<3?navy:stripe%2?white:red,fp(i,stripe),fp(i+1,stripe),fp(i+1,stripe+1),fp(i,stripe+1));
  }
  const flags=['#f6f6ed','#e9f3f3','#1473a0','#f5f5ec'];
  flags.forEach((color,i)=>{
    const x=[-11.96,-6.18,6.83,13.0][i],d=-5.65,h=balcony+5.2+(i===1?.65:0);
    line(silver,[x,balcony-.15,d],[x,h,d],.068);
    const cloth=solid(color);
    for(let j=0;j<5;j++){
      const flagPoint=(k,lower)=>p(x+k*.19,h-.13-lower*(1.13+.09*k)-.08*k,d+.14*Math.sin(k*1.4));
      batch.quad(cloth,flagPoint(j,0),flagPoint(j+1,0),flagPoint(j+1,1),flagPoint(j,1));
    }
  });
}
