import * as THREE from 'three';
import { piazzaCoordinates, piazzaPoint, restaurantBatch } from './RinconPiazza.js';

const ZONE = {id:'waterbar',name:'Waterbar'};
// The connected entrance, patio and oyster counter are reconstructed from Waterbar's
// patio and bar photographs, with the outer wall on OSM building 188401115.
export function waterbarZone(x,z) {
  const [u,v]=piazzaCoordinates(x,z);
  return u>43 && u<84 && v>12.5 && v<25.25 ? ZONE : null;
}

const ENTRANCE = [[42,15.2],[46,15.2],[52.2,15.2],[56,15.2],[65.5,15.2]];
export const WATERBAR_PATHS = [
  [[239.9,-141.7],...ENTRANCE.map(([u,v])=>piazzaPoint(u,v))],
  [[56,16.8],[65.5,16.8]].map(([u,v])=>piazzaPoint(u,v)),
  [[55,15.2],[55,22.9]].map(([u,v])=>piazzaPoint(u,v)),
];
export const PATIO_AISLE = [piazzaPoint(48.15,15.2),piazzaPoint(48.15,23.8)];
export function waterbarPaving(ground,mat) {
  const court=[[39.5,12.6],[52.4,12.6],[52.4,25.4],[40,26.4]].map(([u,v])=>piazzaPoint(u,v));
  ground.floor(mat,court,.056);
  ground.floor(mat,[[52.15,12.5],[83.5,12.5],[83.5,25.1],[52.15,25.1]].map(([u,v])=>piazzaPoint(u,v)),.064);
}

// Bricks keep their physical size on both the long wall and the narrow pilasters.
function masonry(solid) {
  const canvas=document.createElement('canvas');
  canvas.width=512; canvas.height=256;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#998375'; ctx.fillRect(0,0,512,256);
  let seed=188401115;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  for(let row=0;row<16;row++){
    for(let col=-1;col<8;col++){
      const x=64*col+(row%2)*32, y=16*row;
      const shade=Math.floor(random()*31);
      ctx.fillStyle='rgb('+[128+shade,68+shade,48+shade].join(',')+')';
      ctx.fillRect(x+1,y+1,62,14);
      for(let j=0;j<37;j++){
        ctx.fillStyle=random()>.5?'rgba(60,36,30,.15)':'rgba(240,212,181,.21)';
        ctx.fillRect(x+2+random()*58,y+2+random()*11,2,1);
      }
    }
  }
  const map=new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace; map.wrapS=map.wrapT=THREE.RepeatWrapping;
  const mat=solid('#ffffff'); mat.map=map;
  return mat;
}

export function buildWaterbar(parent,materials,solid) {
  const {box,cylinder,place,finish}=restaurantBatch('Waterbar');
  const brick=masonry(solid), charcoal=solid('#393940'), coping=solid('#a89275');
  const floor=solid('#805a3f'), plank=solid('#906744'), linen=solid('#f0e9dc');
  const walnut=solid('#5f3927'), iron=solid('#473c32'), brass=solid('#ac8961',.42);
  const blue=solid('#21616c'), silver=solid('#9b9c96',.32), terracotta=solid('#935a52');
  const glass=materials.storefrontGlass;
  const ice=solid('#d0d8d0'), shell=solid('#a69e87'), greenery=solid('#536442');
  function brickBox(u,v,y,width,depth,height) {
    const g=new THREE.BoxGeometry(width,height,depth);
    const {position,normal,uv}=g.attributes;
    for(let i=0;i<position.count;i++) {
      const x=position.getX(i)+u, h=position.getY(i)+y+height/2, z=position.getZ(i)-v;
      const vertical=Math.abs(normal.getY(i))<.5;
      uv.setXY(i,(Math.abs(normal.getX(i))>.5?z:x)/1.84,(vertical?h:z)/1.12);
    }
    place(brick,g,u,y+height/2,v);
  }
  // The broad bay wall and three north-facing bays share the same deep brick piers.
  for(const front of [true,false]){
    const count=front?8:3, start=front?52.2:12.65, pitch=front?3.92:4.15;
    const panel=(mat,s,y,w,h,d,thick)=>front
      ?box(mat,s,25.05+d,y,w,thick,h):box(mat,52.2-d,s,y,thick,w,h);
    for(let i=0;i<=count;i++) {
      const s=start+i*pitch;
      if(front)brickBox(s,25.08,.02,.66,.59,5.72);
      else brickBox(52.17,s,.02,.59,.66,5.72);
      if(i===count)continue;
      const mid=s+pitch/2,door=!front&&i===0;
      const sill=door?2.65:.30;
      panel(glass,mid,sill,pitch-.64,5.7-sill,0,.04);
      panel(charcoal,mid,sill,pitch-.62,.085,.024,.075);
      panel(charcoal,mid,sill,.072,5.7-sill,.028,.065);
      for(const y of [3.93,4.82])panel(charcoal,mid,y,pitch-.64,.085,.025,.085);
      if(!door)panel(coping,mid,.025,pitch-.60,.27,0,.30);
    }
    panel(coping,start+pitch*count/2,5.68,pitch*count+.66,.43,.01,.65);
    panel(charcoal,start+pitch*count/2,6.10,pitch*count+.74,.10,.01,.70);
  }

  brickBox(83.52,19.9,0,.45,10.6,5.78);
  brickBox(68,12.57,0,31.4,.32,5.78);
  // The adjoining street wing steps inward on the survey footprint.
  brickBox(57.6,9.99,0,22.5,5.4,5.62);
  brickBox(51.25,6.06,0,10.1,3.24,5.62);
  box(charcoal,67.85,18.9,5.98,31.87,12.74,.19);
  box(charcoal,57.6,9.99,5.62,22.68,5.6,.15);
  for(let l=0;l<5;l++)box(charcoal,57.1,14.1,6.20+l*.15,9.7,2.6,.073);
  box(floor,67.84,18.83,.064,31.26,12.32,.035);
  const boards=['#936f51','#896649','#886044','#957250'].map(tint=>solid(tint,.56));
  for(let row=0;row<45;row++){
    const start=52.23, end=83.45, length=2.81;
    for(let j=-1;j<12;j++){
      const left=start+j*length+((row*17)%13)*.2;
      const a=Math.max(start,left),b=Math.min(end,left+length);
      if(b-a>.02)box(boards[(row*17+(j+1)*7)%4],(a+b)/2,12.83+row*.272,.099,b-a-.008,.266,.008);
    }
  }

  // Shallow brick vaults span each window bay. The steel ribs run toward the water.
  for(let i=0;i<8;i++) {
    const u=52.2+i*3.92;
    box(iron,u,18.84,5.36,.16,12.3,.27);
    for(let j=0;j<8;j++) {
      const a=j/8,b=(j+1)/8;
      const height=t=>5.44+.39*Math.sin(Math.PI*t);
      const x0=u+a*3.92,x1=u+b*3.92,y0=height(a),y1=height(b);
      const g=new THREE.PlaneGeometry(Math.hypot(x1-x0,y1-y0),12.32);
      g.rotateX(Math.PI/2); g.rotateZ(Math.atan2(y1-y0,x1-x0));
      const uv=g.attributes.uv;
      for(let k=0;k<uv.count;k++)uv.setXY(k,(x0+uv.getX(k)*(x1-x0))/1.84,uv.getY(k)*11);
      place(brick,g,(x0+x1)/2,(y0+y1)/2,18.85);
    }
  }
  const ellipse=(mat,u,v,y,rx,rz,h)=>{
    const g=new THREE.CylinderGeometry(1,1,h,48);g.scale(rx,1,rz);place(mat,g,u,y+h/2,v);
  };
  // Oyster bar stands in front of the water-facing glazing. The oval service well
  // and hanging globe cluster are visible from the patio doorway.
  const u=62,v=21.04;
  ellipse(walnut,u,v,.10,2.78,1.52,.98);
  ellipse(brass,u,v,1.06,3.12,1.83,.07);
  ellipse(walnut,u,v,1.13,3.12,1.84,.09);
  ellipse(silver,u,v,1.22,1.95,.83,.21);
  ellipse(ice,u,v,1.43,1.88,.76,.04);
  for(let i=0;i<24;i++){
    const a=i*Math.PI/12;
    cylinder(silver,u+2.45*Math.cos(a),v+1.32*Math.sin(a),1.224,.117,.087,.018,14);
  }
  for(let i=0;i<36;i++){
    const a=i*2.4,rad=Math.sqrt((i+.5)/36);
    const g=new THREE.SphereGeometry(1,7,5);g.scale(.095,.042,.06);g.rotateY(a);
    place(shell,g,u+1.71*rad*Math.cos(a),1.49,v+.66*rad*Math.sin(a));
  }
  for(let i=0;i<11;i++){
    const a=.18+i*Math.PI/10.15, x=u+3.43*Math.cos(a), z=v-2.13*Math.sin(a);
    cylinder(blue,x,z,.72,.29,.26,.16,16);
    const back=new THREE.CylinderGeometry(.30,.27,.40,16,1,true,a+Math.PI*.17,Math.PI);
    place(blue,back,x,.98,z);
    for(const dx of [-.15,.15])for(const dz of [-.14,.14])box(brass,x+dx,z+dz,.10,.034,.034,.65);
  }
  box(walnut,u,24.28,.1,7.25,.68,.98);
  for(const y of [1.16,1.82])box(brass,u,24.23,y,7.0,.55,.04);
  const bottles=['#6c7d55','#a58256','#d4c3a6'].map(x=>solid(x,.38));
  for(let i=0;i<25;i++) {
    const x=u-3.2+i*.265, h=.23+.08*Math.sin(i*3.6);
    cylinder(bottles[i%3],x,24.24,1.86,.052,.054,h,8);
    cylinder(bottles[i%3],x,24.24,1.86+h,.021,.028,.09,8);
  }
  const amber=['#bb7935','#ce9854','#a66a4b','#dfbf87'].map(color=>{
    const m=solid(color,.28);m.emissive.set(color);m.emissiveIntensity=.36;return m;
  });
  cylinder(charcoal,u,v,5.16,.92,.92,.45,36);
  for(let i=0;i<22;i++){
    const a=i*2.4,r=.72*Math.sqrt(i/22),x=u+r*Math.cos(a),z=v+r*Math.sin(a);
    const y=2.84+.74*(.5+.5*Math.sin(i*1.83))+r*.72;
    cylinder(iron,x,z,y,.009,.009,5.17-y,5);
    place(amber[i%4],new THREE.SphereGeometry(.10+.045*(i%3),12,8),x,y,z);
  }

  // The restaurant's current terrace photo shows a louvered canopy, infrared
  // heaters, woven chairs and white tablecloths overlooking the bridge.
  for(let i=0;i<27;i++)box(plank,47.9,13.9+i*.39,.063,8.2,.38,.025);
  for(const x of [43.65,51.76]) {
    box(charcoal,x,18.9,3.12,.12,10.55,.20);
    for(const z of [13.7,18.85,24.1])box(charcoal,x,z,.07,.12,.12,3.08);
  }
  for(let i=0;i<45;i++)box(silver,47.7,13.8+.23*i,3.33,8.3,.16,.10);
  for(const x of [45.8,49.8]){
    for(const z of [17,21.4]){
      box(charcoal,x,z,2.92,.28,1.2,.15);
      box(amber[0],x,z,2.89,.12,.96,.031);
    }
  }
  for(const x of [46.5,49.8]){
    for(const z of [17.8,20.56,23.32]){
      box(linen,x,z,.73,1.35,1.12,.12);
      box(iron,x,z,.08,.13,.14,.65);
      for(const side of [-1,1]){
        box(linen,x+.66*side,z,.59,.035,1.12,.17);
        box(linen,x,z+.55*side,.59,1.35,.035,.17);
      }
      for(const side of [-1,1]){
        const seatZ=z+.86*side;
        box(walnut,x,seatZ,.47,.49,.44,.08);
        cylinder(silver,x,z+.29*side,.85,.135,.10,.024,16);
        cylinder(glass,x+.21,z+.27*side,.85,.042,.036,.14,10);
        box(plank,x,seatZ+.20*side,.51,.50,.065,.38);
        for(const edge of [-1,1])box(plank,x+edge*.216,seatZ,.63,.04,.38,.065);
        for(const dx of [-.16,.16]) for(const dz of [-.18,.18])box(iron,x+dx,seatZ+dz,.09,.035,.035,.38);
      }
    }
  }
  for(const z of [18.5,21.5,24.6]){
    box(terracotta,42.9,z,.055,.8,2.7,.64);
    for(let j=0;j<10;j++){
      const leaf=new THREE.IcosahedronGeometry(.31,1);leaf.scale(1,.8,1.3);
      place(greenery,leaf,42.9+Math.sin(j*2.1)*.12,.73,z-1.15+j*.25);
    }
  }
  finish(parent);
}
