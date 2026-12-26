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
  // Soft sky shade below the upper house and cooler reflected light
  // off the water. Project the finish vertically on the white cabin.
  const house=paint.clone(),panel=document.createElement('canvas');
  panel.width=2;panel.height=256;
  const brush=panel.getContext('2d'),wash=brush.createLinearGradient(0,256,0,0);
  for(const [h,c] of [[0,'#999ea5'],[.16,'#d1d4d6'],[.48,'#f8f8f6'],
    [.86,'#eeeff0'],[.98,'#a0a3ac'],[1,'#777e85']])wash.addColorStop(h,c);
  brush.fillStyle=wash;brush.fillRect(0,0,2,256);
  house.map=house.emissiveMap=new THREE.CanvasTexture(panel);
  house.map.colorSpace=THREE.SRGBColorSpace;
  house.map.repeat.y=1/(5.34-2.3);
  house.map.offset.y=-(water+2.3)*house.map.repeat.y;
  house.userData.wallTiling=true;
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
  const main=[[4.3,2.95],[4.62,3.43],[5.55,3.99],[8.7,4.67],[12,4.96],[32.4,4.96],[34,4.18]];
  const saloon=[[9,3.8],[10.4,4.55],[13,4.84],[30.5,4.84],[31.5,4.17]];
  const bridge=[[7.2,2.36],[7.56,2.91],[8.41,3.29],[12.4,3.29],[13,3.08]];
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
  const cabin=main.slice(3);
  skin(house,cabin,2.26,2.58);
  windows(cabin,2.58,3.65,2.16,false);
  skin(house,cabin,3.65,5.34);
  plate(shadow,cabin,5.34);
  // In the operator's bow view the lower house steps back behind
  // a broad, open gallery. The companionway is in shadow beyond the
  // raised foredeck. Return its lining into the house on all sides.
  const cheeks=main.slice(0,4);
  skin(house,cheeks,2.30,5.34,0,false);
  plate(shadow,cheeks,5.34);
  const face=(d,h,recess=0)=>point(4.3+recess,h,d);
  const rim=[[-.61,2.3]];
  for(let j=0;j<=12;j++){
    const t=Math.PI*j/12;
    rim.push([-.61*Math.cos(t),4.02+.26*Math.sin(t)]);
  }
  rim.push([.61,2.3]);
  for(const sign of [-1,1]){
    batch.quad(house,face(sign*.61,2.30),face(sign*2.95,2.30),
      face(sign*2.95,5.34),face(sign*.61,5.34));
  }
  for(let j=1;j<rim.length;j++){
    const [d,h]=rim[j-1],[e,k]=rim[j];
    const a=face(d,h),b=face(e,k),c=face(e,k,.68),f=face(d,h,.68);
    batch.quad(shadow,a,b,c,f);
    batch.triangle(rubber,face(0,3.42,.68),f,c);
    if(e!==d)batch.quad(house,a,b,face(e,5.34),face(d,5.34));
  }
  batch.triangle(rubber,face(0,3.42,.68),face(.61,2.3,.68),face(-.61,2.3,.68));
  skin(alloy,main,5.28,5.35,-.024,false);
  tube(face(-2.95,5.32),face(2.95,5.32),.07);
  skin(shadow,cabin,3.72,3.78,-.018,false);
  skin(paint,saloon,5.28,5.42);
  windows(saloon,5.42,6.54,1.78);
  // The projecting bridge wing curves across the bow. Its solid
  // apron leans in at the top, above a deep slot on the passenger deck.
  const promenade=[[5.56,1.6],[5.68,2.72],[5.94,3.58],[6.52,4.18],
    [7.35,4.54],[10.9,5.03],[32.8,5.03],[33.4,4.68]];
  const wing=promenade.slice(0,6);
  const crown=wing.map(([x,w])=>[x+.23,w-.12]);
  plate(shadow,promenade,6.54);
  skin(paint,promenade,6.54,6.91);
  plate(shadow,promenade,6.91);
  const outline=stations=>stations.toReversed().map(([x,w])=>[x,-w]).concat(stations);
  const bottom=outline(wing),top=outline(crown);
  const at=(row,j,y)=>point(row[j][0],y,row[j][1]);
  for(let i=1;i<top.length;i++){
    batch.quad(paint,at(bottom,i-1,6.91),at(bottom,i,6.91),at(top,i,7.69),at(top,i-1,7.69));
    beam(batch,rubber,at(top,i-1,7.69),at(top,i,7.69),.082);
  }
  for(const sign of [-1,1]){
    const knee=(x,h)=>point(x,h,sign*4.1);
    batch.quad(paint,knee(7.36,5.34),knee(7.68,5.34),knee(7.97,6.54),knee(7.07,6.54));
    for(const [x,w] of [[6.5,3.97],[9.6,4.68],[11.1,4.8]])
      tube(point(x,5.34,sign*w),point(x,6.54,sign*w),.098);
  }
  // Recess the pilothouse under a separate visor. The windscreen
  // rakes forward, with a continuous dark seal around the glass.
  const sill=7.85,head=9.05;
  skin(paint,bridge,6.91,sill);
  const frame=outline(bridge);
  frame.push(frame[0]);
  const windshield=([x,d],y)=>point(x-.24*(y-sill)*(x<8.5?1:0),y,d);
  for(let i=1;i<frame.length;i++){
    const a=frame[i-1],b=frame[i];
    const n=Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/1.27);
    const edge=(j,y)=>windshield(a.map((v,k)=>v+(b[k]-v)*j/n),y);
    for(let j=0;j<n;j++){
      pane(edge(j,sill),edge(j+1,sill),edge(j+1,head),edge(j,head));
      beam(batch,rubber,edge(j,sill),edge(j,head),.1);
    }
    beam(batch,rubber,edge(0,sill),edge(n,sill),.12);
  }
  const visor=bridge.map(([x,w])=>[x<8.5?x-.46:x+.1,w+.13]);
  skin(paint,visor,9.02,9.17);
  plate(paint,visor,9.17);

  // A clipped leading edge and shallow crown replace the flat-ended
  // solar roof. Close its underside and tie the rafters into the posts.
  const roof=[[6.24,3.32],[6.55,4.45],[7.17,5.08],[32.4,5.08],[33,4.62]];
  const soffit=solid('#3f4951',.79);
  soffit.emissive.set('#292e34');
  const roofAt=(i,t,h)=>point(roof[i][0],9.21+.24*(1-t*t)+h,roof[i][1]*t);
  for(let j=-4;j<4;j++){
    const a=j/4,b=a+.25;
    for(const i of [0,roof.length-1])
      batch.quad(shadow,roofAt(i,a,0),roofAt(i,b,0),roofAt(i,b,.15),roofAt(i,a,.15));
    for(let i=1;i<roof.length;i++)for(const h of [0,.15]){
      batch.quad(h?rubber:soffit,roofAt(i-1,a,h),roofAt(i,a,h),roofAt(i,b,h),roofAt(i-1,b,h));
    }
  }
  for(const sign of [-1,1])for(let i=1;i<roof.length;i++)
    batch.quad(rubber,roofAt(i-1,sign,0),roofAt(i,sign,0),roofAt(i,sign,.15),roofAt(i-1,sign,.15));

  // The forward rafters bear on the pilothouse. Tie both sides of
  // the visor into the underside of the overhang.
  for(const x of [7.52,10.32])for(const sign of [-1,1]){
    beam(batch,shadow,point(x,9.14,sign*2.63),point(x,9.36,sign*2.63),.15);
    beam(batch,shadow,point(x,9.37,0),point(x,9.16,sign*5.05),.13);
  }

  // Open aft decks.
  for(const s of [-1,1]){
    const rail=(x,y)=>point(x,y,s*4.94);
    for(let j=0;j<=14;j++){
      const x=11.13+(32.5-11.13)*j/14;
      tube(rail(x,6.91),rail(x,7.94),.057);
      if(j%2===0){
        tube(point(x,6.91,s*3.85),point(x,9.31,s*3.85),.12);
        beam(batch,shadow,point(x,9.37,0),point(x,9.16,s*5.05),.13);
      }
    }
    for(const y of [7.25,7.59,7.94])tube(rail(11.13,y),rail(32.5,y),.062);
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
  // Turned profiles take world elevations. Seat both mounts through
  // the crowned roof and keep the yardarms in the same vessel frame.
  function mount(station,profile,sides){
    const [x,,z]=point(station,0,0);
    turned(batch,paint,x,z,profile.map(([h,r])=>[water+h,r]),sides);
  }
  mount(9.2,[[9.17,.16],[10.23,.14],[10.34,.075],[12.73,.045],[12.73,0]],10);
  mount(10.7,[[9.17,.12],[9.74,.12],[9.79,.38],[10.15,.38],[10.37,.2],[10.43,0]],12);
  for(const [y,w] of [[10.4,1.64],[11.63,.99],[12.22,.55]])
    tube(point(9.2,y,-w),point(9.2,y,w),.105);
}
