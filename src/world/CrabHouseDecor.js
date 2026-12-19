// The dining-room photographs show a high frieze of painted crab shells and
// suspended red crabs. All the casts share a mesh, with per-instance colour.
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {beam,turned} from './WaterfrontFixtures.js';

function crabCasting(){
  const pieces=[];
  function oval(x,y,z,w,h,d,tilt=0){
    pieces.push(new THREE.SphereGeometry(1,10,6).scale(w,h,d).rotateZ(tilt).translate(x,y,z));
  }
  function leg(ax,ay,bx,by,r){
    const dx=bx-ax,dy=by-ay;
    pieces.push(new THREE.CylinderGeometry(r*.60,r,Math.hypot(dx,dy),5)
      .rotateZ(-Math.atan2(dx,dy)).translate((ax+bx)/2,(ay+by)/2,.012));
  }
  oval(0,0,0,.155,.104,.063);
  for(const sign of [-1,1]){
    for(let i=0;i<4;i++){
      const a=.069-.045*i,b=a-.012*i;
      leg(sign*.11,a,sign*(.219+.008*i),b,.014);
      leg(sign*(.219+.008*i),b,sign*(.264+.008*i),b-.073,.011);
    }
    leg(sign*.117,.055,sign*.187,.128,.022);
    oval(sign*.191,.133,.014,.05,.025,.027,sign*1.12);
    leg(sign*.182,.152,sign*.164,.190,.012);
    leg(sign*.202,.152,sign*.198,.194,.012);
  }
  const geo=mergeGeometries(pieces);pieces.forEach(g=>g.dispose());
  return geo;
}
export function decorateCrabHouse(batch,parent,front,point,solid){
  const shells=[],wire=solid('#67615a'),brass=solid('#a78953',.40),milk=solid('#fff5d9',.27);
  milk.emissive.set('#ceb98f');
  const oak=solid('#895638'),glass=solid('#78908a',.22),amber=solid('#866136',.26);
  const box=(mat,a,b,lo,hi,c,d)=>front.box(mat,a,b,lo,hi,c,d);
  // The main room looks west, the Golden Gate Room has shells over both rows.
  const colors=['#b64b35','#718995','#c69e52','#718b73','#c08774','#586b7e','#9f8444'];
  for(let i=0;i<20;i++){
    const u=-54.76+i*.83,d=-22.38+(u+55.37)*.35/17.08;
    shells.push([u,6.55,d+.15,(i%3-1)*.16,colors[(i*3)%colors.length]]);
  }
  for(let i=0;i<10;i++){
    const u=-34.0+i*.72;
    const d=-16.47-(u+34.29)*.011;
    shells.push([u,6.60,d+.14,(i%3-1)*.15,colors[(i*5)%colors.length]]);
  }
  for(const u of [-52.6,-48.05,-43.52]){
    beam(batch,wire,front.point(u,7.82,-17.30),front.point(u,6.65,-17.30),.016);
    shells.push([u,6.56,-17.30,.44,'#bf3228']);
  }
  const material=solid('#ffffff',.44);material.emissive.set('#2e251b');
  const casts=new THREE.InstancedMesh(crabCasting(),material,shells.length);
  const pose=new THREE.Object3D(),color=new THREE.Color();
  const yaw=-Math.atan2(front.tz,front.tx);
  shells.forEach(([u,y,d,tilt,tint],i)=>{
    pose.position.fromArray(front.point(u,y,d));pose.rotation.set(0,yaw,0,'YXZ');pose.rotateZ(tilt);
    pose.updateMatrix();casts.setMatrixAt(i,pose.matrix);casts.setColorAt(i,color.set(tint));
  });
  casts.name='Painted crab display';parent.add(casts);
  // Opal-glass ceiling lights and the wire basket in the Golden Gate Room.
  for(const u of [-36.5,-33.6,-30.7,-27.8]){
    const [x,z]=point(u,-15.5);
    turned(batch,brass,x,z,[[6.62,.035],[6.83,.035],[6.86,.085]],12);
    turned(batch,milk,x,z,[[6.42,0],[6.46,.127],[6.52,.161],[6.57,.155],[6.62,.063]],16);
  }
  const at=(angle,y,r)=>front.point(-31.77+Math.cos(angle)*r,y,-13.73+Math.sin(angle)*r);
  for(let i=0;i<20;i++){
    const a=Math.PI*i/10,b=a+Math.PI/10;
    for(const [height,radius] of [[6.28,.29],[6.64,.43],[7.12,.60]])
      beam(batch,brass,at(a,height,radius),at(b,height,radius),.019);
    beam(batch,brass,at(a,7.12,.60),at(b,6.28,.29),.015);
    if(i%5===0)beam(batch,wire,at(a,7.12,.60),at(0,8.02,0),.014);
  }
  // Back bar shelves sit inside the counter line and face the fire pit.
  for(const y of [5.18,5.69]){
    box(oak,-39.92,-39.70,y,y+.046,-21.46,-17.83);
    for(let i=0;i<12;i++){
      const [x,z]=point(-39.80,-21.27+i*.286);
      const h=y+.047,r=.036+(i%3)*.005;
      turned(batch,i%3===1?amber:glass,x,z,[[h,r],[h+.16,r],[h+.19,.018],[h+.28+(i%2)*.035,.017]],8);
    }
  }
}
