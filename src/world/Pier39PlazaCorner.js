// Pier 39 east plaza. Way 288396171 supplies the three street faces.
// Estimate the setbacks from Esri World Imagery and the seven glazed bays
// and roof heights from the operator's daytime exterior (San Francisco).
import * as THREE from 'three';
import {beam} from './WaterfrontFixtures.js';
import {StreetReflections} from './StreetReflections.js';

export function buildPlazaCorner(batch,wall,xy,solid,ring,environment,shell) {
  const face=(a,b)=>wall(xy(a),xy(b));
  const at=([x,d],h)=>{const [u,v]=xy([x,d]);return [u,h,v];};
  const line=(mat,a,b,width)=>beam(batch,mat,a,b,width);
  const ivory=solid('#e5dfcf'), tin=solid('#93999a',.5), shadow=solid('#302831');
  const red=solid('#893140'), lip=solid('#b9524b'), base=solid('#b1a395');
  const cedar=solid('#694f44'), dark=solid('#443535');
  const pane=(color,reflectivity)=>StreetReflections.tintedGlass(environment,{
    color,reflectivity,side:THREE.DoubleSide,
  });
  const glazing=pane('#23343a',.30), sky=pane('#5b737a',.53), shade=pane('#142328',.21);
  const display=pane('#1d2b33',.34);
  display.transparent=true;
  display.opacity=.66;
  display.depthWrite=false;
  const brass=solid('#af8654',.38);
  const entry=face(ring[48],ring[47]), wing=face(ring[47],ring[46]);
  const inset=[[43.67,-12.66],[19,-15.04],[14.61,-17.5]];
  // Pull the old flat roof back behind the sloping street wing. At grade
  // the replacements below stay on or behind the original shop line.
  shell([...ring.slice(0,45),...inset,...ring.slice(50)],6.85,cedar);
  const wood=new THREE.TextureLoader().load(new URL('./textures/ferry-seat-hardwood.webp',import.meta.url).href);
  wood.colorSpace=THREE.SRGBColorSpace;
  wood.wrapS=wood.wrapT=THREE.RepeatWrapping;
  wood.repeat.set(.35,1.15);
  wood.anisotropy=4;
  cedar.map=wood;
  cedar.userData.wallTiling=true;
  cedar.userData.wallBasis=[wing.tx-wing.tz,wing.tz+wing.tx];

  // The rear hall carries the eight-sided metal roof, not the low portal.
  const eaves=[[20.8,-24],[27.8,-16.65],[37.8,-16.65],[44.2,-24],
    [45,-35.5],[38,-42.6],[28,-43.2],[21.5,-36.8]];
  const centre=[32.9,-29.8];
  const lantern=eaves.map(([x,d])=>[centre[0]+(x-centre[0])*.19,centre[1]+(d-centre[1])*.19]);
  const peak=at(centre,15.56);
  for(let i=0;i<8;i++){
    const j=(i+1)%8;
    const f=face(eaves[i],eaves[j]), u=f.length;
    f.panel(cedar,0,u,6.79,9.2);
    for(let k=1;k<13;k++)f.panel(dark,0,u,6.85+k*.17,6.87+k*.17,.012);
    f.box(ivory,-.06,.07,6.81,9.29,-.06,.07);
    f.box(shadow,0,u,9.0,9.22,-.04,.13);
    f.box(ivory,-.06,u+.06,9.17,9.34,-.06,.20);
    const a=at(eaves[i],9.33), b=at(eaves[j],9.33);
    const c=at(lantern[i],13.35), d=at(lantern[j],13.35);
    batch.quad(tin,a,b,d,c);
    line(ivory,a,c,.095);
    const l=face(lantern[i],lantern[j]), w=l.length;
    l.box(ivory,0,w,13.3,14.88,-.16,0);
    l.panel(glazing,.11,w-.11,13.54,14.67,.018);
    for(let k=1;k<6;k++){
      const x=.11+(w-.22)*k/6, r=k===3?.048:.017;
      l.box(ivory,x-r,x+r,13.52,14.7,0,.063);
    }
    for(const h of [13.92,14.29])l.panel(ivory,.1,w-.1,h,h+.033,.049);
    l.box(ivory,-.075,w+.075,14.8,14.96,-.1,.14);
    batch.triangle(tin,at(lantern[i],14.95),at(lantern[j],14.95),peak);
  }
  line(ivory,peak,at(centre,20.49),.105);

  // Deep glazed entry. The red structural surround rises clear of the eave.
  const W=entry.length, mid=W/2;
  // Low-lit reveals are contained within the closed storefront.
  entry.box(shadow,0,W,.05,6.08,-1.95,-1.88);
  entry.box(dark,0,W,.05,.13,-1.9,0);
  for (const x of [.12,W-.12]) entry.box(cedar,x-.05,x+.05,.10,5.92,-1.9,-.53);
  for(const y of [1.10,2.24,4.84])entry.box(cedar,0,W,y,y+.13,-1.88,-1.5);
  for(let i=0;i<5;i++){
    const a=W*i/5, b=W*(i+1)/5;
    entry.box(dark,a,a+.10,.12,5.94,-1.88,-1.45);
    entry.panel(brass,a+.25,b-.25,2.36,2.42,-1.34);
    entry.panel(display,a,b,.14,2.79,-.58);
    entry.panel(i%2?glazing:display,a,b,2.84,5.86,-.58);
    if(i)entry.box(dark,a-.026,a+.026,.1,5.92,-.6,-.51);
  }
  entry.box(shadow,0,W,2.74,2.87,-.59,-.44);
  entry.box(red,0,W,5.78,6.11,-.8,-.33);
  entry.box(ivory,-.34,W+.34,6.09,6.23,-6.15,-.33);
  for (const x of [-.34,mid+.62])entry.box(ivory,x,x+mid-.28,6.09,6.23,-.33,.40);
  for(const x of [.19,W-.19]){
    entry.box(red,x-.16,x+.16,.11,6.06,-.79,0);
    entry.box(base,x-.22,x+.22,.06,.51,-.7,.042);
  }
  for(const x of [mid-1.01,mid,mid+1.01])entry.box(dark,x-.046,x+.046,.1,2.76,-.57,-.34);
  entry.box(base,0,W,.03,.15,-.77,.02);

  // The brick apron is flush with the plaza. Clip the arc at the glass.
  const brick=solid('#c6634e');
  brick.map=new THREE.TextureLoader().load(new URL('./textures/pier-31-setts.webp',import.meta.url).href);
  brick.map.colorSpace=THREE.SRGBColorSpace;
  brick.map.wrapS=brick.map.wrapT=THREE.RepeatWrapping;
  brick.map.repeat.setScalar(.32);
  brick.map.rotation=Math.atan2(-entry.tz,entry.tx);
  brick.map.anisotropy=8;
  brick.userData.groundTiling=true;
  const start=Math.asin(-1.25/3.55);
  const arc=(a,r)=>entry.point(mid+r*Math.cos(a),.083,1.25+r*Math.sin(a));
  for(let i=0;i<48;i++){
    const a=start+(Math.PI-2*start)*i/48,b=start+(Math.PI-2*start)*(i+1)/48;
    batch.triangle(brick,arc(0,0),arc(a,3.55),arc(b,3.55));
    batch.quad(ivory,arc(a,3.55),arc(a,3.68),arc(b,3.68),arc(b,3.55));
  }
  batch.triangle(brick,arc(0,0),arc(Math.PI-start,3.55),arc(start,3.55));

  // Folded steel outline, with open space between its two feet.
  const profile=[[1.84,.30],[2.02,1.29],[1.48,2.77],[1.56,3.92],
    [1.13,4.17],[.75,3.83],[.34,3.83],[.32,4.35],[.32,7.67],[.49,8.02],[.49,9.33],
    [0,9.40],[-.49,9.33],[-.49,8.02],[-.32,7.67],[-.32,5.24],[-.34,4.70],[-1.12,4.66],
    [-1.54,4.21],[-1.49,3.03],[-2.05,1.57],[-1.84,.30]];
  const curve=new THREE.CatmullRomCurve3(profile.map(([x,h])=>new THREE.Vector3(x,h,0)));
  const outline=curve.getPoints(114);
  let previous;
  for(const [i,v] of outline.entries()){
    const t=curve.getTangent(i/114);
    const points=[[-.15,-.32],[-.15,-.035],[-.105,.01],[.105,.01],[.15,-.035],[.15,-.32]]
      .map(([r,z])=>entry.point(mid+v.x-t.y*r,v.y+t.x*r,z));
    if(previous)for(let k=0;k<5;k++)batch.quad([dark,lip,red,lip,dark][k],previous[k],points[k],points[k+1],previous[k+1]);
    previous=points;
  }
  for(const sign of [-1,1]){
    const x=mid+sign*1.84;
    entry.box(base,x-.27,x+.27,.05,.37,-.46,.08);
  }

  // Street wing: seven divided sash bays beneath a continuous projecting
  // awning. The clerestory is set back up the first slope of the roof.
  const L=wing.length, pitch=L/7, p=(u,y,d)=>wing.point(u,y,d);
  wing.box(shadow,0,L,.05,3.62,-1.62,-1.55);
  for(const y of [.84,1.71,2.62])wing.box(cedar,0,L,y,y+.16,-1.54,-1.11);
  for(let i=0;i<7;i++){
    const a=i*pitch, b=a+pitch;
    wing.box(red,a,a+.245,.05,3.55,-1.54,-.015);
    wing.box(dark,a+.34,a+.53,.25,3.33,-1.53,-.92);
    wing.panel(brass,a+.61,b-.31,2.86,2.93,-1.10);
    wing.box(base,a,b,.045,.28,-.6,0);
    for(let k=0;k<3;k++){
      const y=.32+k*.96;
      wing.panel(k===0?shade:display,a+.22,b,y,y+.92,-.33);
      wing.box(ivory,a+.21,b+.02,y-.056,y+.054,-.36,-.22);
    }
    for(const x of [a+.28,b-.052])wing.box(ivory,x-.047,x+.047,.28,3.23,-.39,-.19);
    wing.box(ivory,a+.16,b,3.13,3.24,-.38,-.07);
    batch.quad(lip,p(a,3.50,.04),p(b,3.50,.04),p(b,3.18,.89),p(a,3.18,.89));
    wing.box(red,a,b,3.07,3.19,.82,.90);
    line(dark,p(a+.12,3.14,.87),p(a+.12,3.67,.005),.055);
  }
  wing.box(red,L-.15,L,.06,3.61,-.59,0);
  wing.box(ivory,.27,L+.05,3.52,3.69,-.65,.21);
  batch.quad(tin,p(0,3.69,.15),p(L,3.69,.15),p(L,4.42,-2.08),p(0,4.42,-2.08));
  wing.box(dark,0,L,4.36,5.82,-2.35,-2.12);
  for(let i=0;i<7;i++){
    const x=i*pitch;
    wing.panel(i%3===0?glazing:sky,x,x+pitch,4.39,5.82,-2.10);
    wing.box(red,x,x+.145,4.38,5.84,-2.16,-1.99);
  }
  wing.box(ivory,0,L,5.78,5.95,-2.47,-1.89);
  batch.quad(tin,p(0,5.92,-2.1),p(L,5.92,-2.1),p(L,6.87,-7.82),p(0,6.87,-7.82));
  wing.box(red,L-.14,L,4.38,5.84,-2.16,-1.99);
  for(const x of [0,L]){
    batch.quad(cedar,p(x,.05,0),p(x,3.69,0),p(x,4.42,-2.08),p(x,.05,-2.08));
    batch.quad(cedar,p(x,.05,-2.08),p(x,5.92,-2.08),p(x,6.87,-7.82),p(x,.05,-6.48));
    if(x===L)line(ivory,p(x,3.67,.17),p(x,4.43,-2.08),.12);
  }
  // Close the short returns to the lane and the aquarium approach.
  for(const [a,b,h] of [[49,48,6.1],[46,45,3.65],[45,44,3.65]]){
    const f=face(ring[a],ring[b]);
    f.panel(cedar,0,f.length,.045,h);
    f.box(ivory,0,f.length,h-.12,h,-.04,.08);
    f.panel(glazing,.22,f.length-.22,.47,2.86,.025);
    const bays=Math.round(f.length/1.2);
    for(let j=0;j<=bays;j++){
      const x=.20+(f.length-.40)*j/bays;
      f.box(ivory,x-.042,x+.042,.5,2.93,0,.073);
    }
    f.box(ivory,.14,f.length-.14,2.84,2.96,0,.09);
    f.box(ivory,.14,f.length-.14,.39,.54,0,.11);
  }
  batch.floor(tin,[ring[46],ring[45],[43.67,-12.66],[40,-11.9]].map(xy),3.65);
}
