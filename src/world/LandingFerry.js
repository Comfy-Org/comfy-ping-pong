// The boarding-line and operator photos show a white, bow-in ferry
// alongside the access float. Length from DeJong & Lebet (Alcatraz
// Flyer, 128 ft), beam from USACE (34.6 ft). Stations, sheer, deck
// heights and berth offsets are estimates. No navigable surface here.
import * as THREE from 'three';
import {uprightReflection} from './WaterfrontReflections.js';
import {beam,turned} from './WaterfrontFixtures.js';

export const floatHead=[-1374.01,11.35],floatTip=[-1382.775,34.23];
const bow=-7,axis=-9.25,water=-2.2;

// The water shader needs just the two dark hull sides, their raking
// shoulders and the brighter cabin above, all in the float's frame.
export function ferryReflections(xy){
  const [x,z]=xy(floatHead),[u,v]=xy(floatTip);
  const length=Math.hypot(u-x,v-z),tx=(u-x)/length,tz=(v-z)/length;
  const at=(s,d)=>[x+tx*(bow+s)-tz*(axis+d),z+tz*(bow+s)+tx*(axis+d)];
  return [-1,1].flatMap(sign=>{
    const stem=at(0,0),bilge=at(8,sign*5),aft=at(38,sign*5),nose=at(4.3,sign*3);
    return [uprightReflection(stem,bilge,water,-.25,'#182127'),
      uprightReflection(bilge,aft,water,-.63,'#182127'),
      uprightReflection(nose,bilge,-.25,3.14,'#d2d2c9'),
      uprightReflection(bilge,at(33,sign*5),-.63,4.5,'#b1bbc0')];
  });
}

export function landingFerry(batch,dock,solid,m){
  const paint=solid('#f5f4ed',.44),rubber=solid('#1c2228'),glass=solid('#ffffff',.22);
  const alloy=m.rail,shadow=m.steel;
  paint.emissive.set('#656566');
  // Filter one strip of horizon, sky and reflected roof over the
  // deep-blue glazing. Only the glazing uses these local coordinates.
  const strip=document.createElement('canvas');
  strip.width=4;strip.height=64;
  const ctx=strip.getContext('2d'),tint=ctx.createLinearGradient(0,0,0,64);
  for(const [t,c] of [[0,'#111824'],[.28,'#354758'],[.64,'#415764'],[.68,'#20313c'],[1,'#131e28']])
    tint.addColorStop(t,c);
  ctx.fillStyle=tint;ctx.fillRect(0,0,4,64);
  glass.map=glass.emissiveMap=new THREE.CanvasTexture(strip);
  glass.map.colorSpace=THREE.SRGBColorSpace;
  glass.emissive.set('#939da9');
  const uv=[];
  batch.surfaceUVs??=new Map();
  batch.surfaceUVs.set(glass,uv);
  function pane(a,b,c,d){
    batch.quad(glass,a,b,c,d);
    uv.push(0,0,1,0,1,1,0,0,1,1,0,1);
  }
  const point=(x,y,d)=>dock.point(x+bow,y+water,d+axis);
  const tube=(a,b,r)=>beam(batch,alloy,a,b,r);
  // Transverse stations [distance aft, half breadth, optional sheer].
  // Separate the outer skins from the plates visible from below.
  function skin(mat,stations,lo,hi,inset=0,ends=true){
    const at=(i,s,top)=>{
      const [x,w,rise=0]=stations[i];
      return point(x,(top?hi:lo)+rise,s*(w-inset));
    };
    for(let i=1;i<stations.length;i++){
      for(const s of [-1,1])batch.quad(mat,at(i-1,s,false),at(i,s,false),at(i,s,true),at(i-1,s,true));
    }
    if(ends)for(const i of [0,stations.length-1])
      batch.quad(mat,at(i,-1,false),at(i,1,false),at(i,1,true),at(i,-1,true));
  }
  function plate(mat,stations,y){
    for(let i=1;i<stations.length;i++){
      const [x,a,h=0]=stations[i-1],[u,b,k=0]=stations[i];
      batch.quad(mat,point(x,y+h,-a),point(u,y+k,-b),point(u,y+k,b),point(x,y+h,a));
    }
  }
  const hull=[[0,.12,.92],[1.8,1.96,.64],[4,3.52,.42],[7,4.66,.2],[11,5.2,.06],
    [14,5.27],[34.6,5.27],[38.1,4.91],[39,4.44]];
  // The stem rakes back below the rub strip. Use a submerged ring
  // instead of carrying the flare down to the water as a vertical box.
  const chine=hull.map(([x,w])=>[Math.max(x,.8+x*.62),w*.87]);
  for(let i=1;i<hull.length;i++)for(const s of [-1,1]){
    const lower=j=>point(chine[j][0],-.32,s*chine[j][1]);
    const upper=j=>point(hull[j][0],1.31+(hull[j][2]??0),s*hull[j][1]);
    batch.quad(rubber,lower(i-1),lower(i),upper(i),upper(i-1));
  }
  for(const i of [0,hull.length-1]){
    const [x,w,y=0]=hull[i],[a,b]=chine[i];
    batch.quad(rubber,point(a,-.32,-b),point(a,-.32,b),point(x,1.31+y,w),point(x,1.31+y,-w));
  }
  skin(rubber,hull,1.31,1.52);
  skin(paint,hull,1.52,2.31);
  plate(shadow,hull,2.31);
  const main=[[4.3,2.95],[5,3.65],[8.7,4.67],[12,4.96],[32.4,4.96],[34,4.18]];
  const saloon=[[9,3.8],[10.4,4.55],[13,4.84],[30.5,4.84],[31.5,4.17]];
  const bridge=[[7.2,2.66],[8.05,3.45],[12.4,3.45],[13,3.08]];
  function windows(stations,lo,hi,spacing,front=true){
    skin(rubber,stations,hi-.11,hi,-.015,false);
    skin(shadow,stations,lo,lo+.065,-.015,false);
    for(let i=1;i<stations.length;i++){
      const [x,w]=stations[i-1],[u,b]=stations[i];
      const n=Math.max(1,Math.round((u-x)/spacing));
      for(const s of [-1,1]){
        const edge=(x,y,w)=>point(x,y,s*w);
        pane(edge(x,lo,w),edge(u,lo,b),edge(u,hi,b),edge(x,hi,w));
      }
      for(const s of [-1,1])for(let j=0;j<n;j++){
        const a=x+(u-x)*j/n,d=s*(w+(b-w)*j/n+.012);
        tube(point(a,lo,d),point(a,hi,d),.079);
      }
    }
    for(const i of [0,stations.length-1]){
      if(!front && i===0)continue;
      const [x,w]=stations[i];
      const rim=(d,h)=>point(x,h,d);
      pane(rim(-w,lo),rim(w,lo),rim(w,hi),rim(-w,hi));
      for(let j=-2;j<=2;j++)tube(rim(j*w/3,lo),rim(j*w/3,hi),.086);
      tube(rim(-w,hi-.06),rim(w,hi-.06),.12);
    }
  }
  const cabin=main.slice(2);
  skin(paint,cabin,2.26,2.58);
  windows(cabin,2.58,3.65,2.16,false);
  skin(paint,cabin,3.65,5.34);
  plate(shadow,cabin,5.34);
  // Solid forward cheeks and a centred companionway under the bridge.
  const cheeks=main.slice(0,3);
  skin(paint,cheeks,2.30,5.36,0,false);
  plate(paint,cheeks,5.36);
  const face=(d,h)=>point(4.3,h,d);
  for(const s of [-1,1]){
    batch.quad(paint,face(s*.55,2.30),face(s*2.95,2.30),face(s*2.95,5.36),face(s*.55,5.36));
    tube(face(.55*s,2.3),face(.55*s,3.9),.09);
    // Tapered shoulders at the sun deck support the overhanging bridge.
    const knee=(x,h)=>point(x,h,s*4.13);
    batch.quad(paint,knee(7.35,5.32),knee(7.73,5.32),knee(7.94,6.66),knee(7.13,6.66));
  }
  batch.quad(rubber,face(-.55,2.30),face(.55,2.30),face(.55,3.9),face(-.55,3.9));
  const arch=i=>face(.55*Math.cos(i*Math.PI/10),3.9+.32*Math.sin(i*Math.PI/10));
  for(let i=0;i<10;i++){
    const top=j=>face(.55*Math.cos(j*Math.PI/10),5.36);
    batch.triangle(rubber,face(0,3.9),arch(i+1),arch(i));
    batch.quad(paint,arch(i),arch(i+1),top(i+1),top(i));
    tube(arch(i),arch(i+1),.09);
  }
  skin(shadow,main,5.30,5.34,-.02,false);
  skin(shadow,main,3.78,3.83,-.018,false);
  skin(paint,saloon,5.28,5.42);
  windows(saloon,5.42,6.54,1.78);
  const promenade=[[5.9,3.41],[6.7,4.12],[11.5,5.03],[32.8,5.03],[33.4,4.68]];
  plate(shadow,promenade,6.54);
  skin(paint,promenade,6.54,6.91);
  plate(shadow,promenade,6.91);
  skin(paint,promenade.slice(0,3),6.91,7.66);
  skin(rubber,promenade.slice(0,3),7.66,7.74,-.035);
  plate(shadow,promenade.slice(0,3),7.74);
  skin(paint,bridge,6.91,7.89);
  windows(bridge,7.89,9.04,1.17);
  skin(paint,bridge,9.04,9.21);
  plate(paint,bridge,9.21);

  // Open aft decks and the broad, slightly crowned solar canopy.
  for(const s of [-1,1]){
    const rail=(x,y)=>point(x,y,s*4.94);
    for(let j=0;j<=14;j++){
      const x=11.5+1.5*j;
      tube(rail(x,6.91),rail(x,7.94),.057);
      if(j%2===0)tube(point(x,6.91,s*3.85),point(x,9.23,s*3.85),.12);
    }
    for(const y of [7.25,7.59,7.94])tube(rail(11.5,y),rail(32.5,y),.062);
    for(const y of [9.14,9.29])batch.quad(y===9.14?shadow:rubber,
      point(6.6,y+.32,0),point(33,y+.32,0),point(33,y,s*5.1),point(6.6,y,s*5.1));
    for(const x of [6.6,33])batch.quad(shadow,point(x,9.46,0),point(x,9.61,0),
      point(x,9.29,s*5.1),point(x,9.14,s*5.1));
    batch.quad(rubber,point(6.6,9.14,s*5.1),point(33,9.14,s*5.1),
      point(33,9.29,s*5.1),point(6.6,9.29,s*5.1));
    for(let j=0;j<=7;j++){
      const x=31.5+j*.87;
      tube(point(x,2.31,s*4.78),point(x,3.32,s*4.78),.065);
    }
    for(const y of [2.79,3.32])tube(point(31.5,y,s*4.78),point(37.59,y,s*4.78),.074);
    for(let i=1;i<5;i++){
      const rim=j=>point(hull[j][0],2.32+hull[j][2],s*hull[j][1]);
      tube(rim(i-1),rim(i),.072);
    }
  }
  for(const y of [7.25,7.59,7.94])tube(point(32.5,y,-4.94),point(32.5,y,4.94),.062);
  for(const y of [2.79,3.32])tube(point(37.59,y,-4.78),point(37.59,y,4.78),.074);
  const [x,,z]=point(9.2,0,0);
  turned(batch,paint,x,z,[[7.39,.155],[10.8,.06],[10.8,0]],10);
  const [rx,,rz]=point(10.7,0,0);
  turned(batch,paint,rx,rz,[[7.38,.12],[8,.12],[8.05,.38],[8.4,.38],[8.62,.2],[8.68,0]],12);
  for(const [y,w] of [[10.4,1.64],[11.63,.99],[12.22,.55]])
    tube(point(9.2,y,-w),point(9.2,y,w),.105);
}
