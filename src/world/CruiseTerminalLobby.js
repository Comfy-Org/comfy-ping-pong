// Public registration area, Metro Events' August 2018 first-floor event plan.
// Scale follows the dimensioned Embarcadero hall. The 29 m glazed passage,
// stair rise, finishes and individual door leaves are approximate.
import * as THREE from 'three';
import {allowFootprint} from './WalkableFootprint.js';
import {beam} from './WaterfrontFixtures.js';

export const registrationDoor={start:2.8,end:5.6};
const publicFloor=[[3.05,.25],[14.98,.25],[14.98,5.72],[9.0,5.72],[9.0,23.3],[12.95,23.3],[12.95,29.05],[3.05,29.05]];
const lobby={id:'pier-27-registration',name:'Pier 27 · Registration lobby'};
export function registrationZone(x,d){
  if(x<=3.05 || x>=14.98 || d<.25 || d>=29.05)return null;
  return x<9.0 || d<=5.72 || (x<12.95 && d>=23.3) ? lobby : null;
}
export function allowRegistration(extend,point,obstacle){
  const allow=ring=>allowFootprint(ring.map(([x,d])=>point(x,d)),extend,.16,.26);
  allow(publicFloor);
  const {start,end}=registrationDoor;
  for(const d of [start+.08,end-.08]){
    for(let x=3.17;x<4.32;x+=.23)obstacle(x,d,.10,'Open registration door');
  }
  allow([[2.2,start+.19],[3.97,start+.19],[3.97,end-.19],[2.2,end-.19]]);
}

export function buildRegistration(batch,ground,frame,point,solid,deck,sidingMetal,returnX){
  const floor=solid('#ffffff'),joint=solid('#858985'),core=solid('#bac0bc'),sill=solid('#64716e'),dark=solid('#39413e');
  const size=96,pixels=new Uint8Array(size*size*4);
  let seed=2717;
  for(let i=0;i<size*size;i++){
    seed=(Math.imul(1664525,seed)+1013904223)>>>0;const fleck=(seed/4294967296-.5)*18;
    pixels.set([164+fleck,166+fleck,161+fleck,255],i*4);
  }
  const stone=new THREE.DataTexture(pixels,size,size);stone.colorSpace=THREE.SRGBColorSpace;
  stone.wrapS=stone.wrapT=THREE.RepeatWrapping;stone.generateMipmaps=true;
  stone.minFilter=THREE.LinearMipmapLinearFilter;stone.magFilter=THREE.LinearFilter;stone.needsUpdate=true;
  floor.map=stone;floor.userData.groundTiling=true;
  const path=publicFloor.map(([x,d])=>point(x,d));ground.floor(floor,path,deck+.05);
  for(let d=1.66;d<29.05;d+=1.52){
    const width=d<5.72?14.98:d<23.3?9:12.95;
    frame.box(joint,3.05,width,deck+.05,deck+.052,-d-.007,-d+.007);
  }
  for(let x=4.55;x<9;x+=1.52)frame.box(joint,x-.007,x+.007,deck+.05,deck+.052,-29.05,-.25);
  // The registration passage wraps the main stair. Its open balustrade
  // exposes the treads to the west glass at the south end of the terminal.
  // The core ends at the passenger wall. Leave the outer bay clear
  // behind the glass return, including the view along the stairs.
  // The fluted service wall and projecting gallery are visible through
  // both glazed faces. Keep the lower passage and stair reveal open.
  // The gallery height follows the existing landing. Depths are estimates.
  const liner=sidingMetal.clone();
  liner.color.set('#afbfba');
  const head=6.22;
  frame.box(liner,returnX,12.96,deck+.06,11.54,-29.22,-29.04);
  frame.box(liner,12.95,13.13,deck+.06,head,-29.05,-23.30);
  frame.box(liner,9.0,12.95,deck+.06,head,-23.30,-23.12);
  frame.box(liner,14.98,15.14,deck+.06,11.55,-23.2,-.25);
  frame.box(liner,9.0,14.98,deck+.05,1.95,-5.91,-5.73);
  frame.box(sill,9.0,9.13,deck+.05,1.95,-23.29,-5.92);
  // Align the upper liner with the pickup elevation. The landing
  // cantilevers past it, visible through the newly exposed side pane.
  frame.box(liner,returnX,returnX+.18,head,11.51,-29.04,-20.71);
  frame.box(liner,returnX+.18,14.98,head,11.51,-20.85,-20.71);
  frame.box(dark,6.82,7.04,head-.31,head,-29.04,-20.71);
  frame.box(core,6.79,returnX+.18,head-.12,head+.06,-29.04,-20.71);
  for(const d of [20.8,24.9,29])frame.box(sill,returnX-.04,returnX+.01,head+.06,11.51,-d-.03,-d+.03);
  for(let y=2.65;y<11.55;y+=1.58){
    frame.box(sill,14.968,14.98,y,y+.018,-23.18,-.27);
    frame.panel(sill,returnX,12.95,y,y+.018,-29.035);
  }
  frame.box(sill,12.92,12.95,deck+.06,deck+.16,-29.05,-23.3);
  frame.box(sill,3.05,12.95,deck+.06,deck+.16,-29.05,-29.0);
  const stair=solid('#8e9088'),nosings=solid('#c6cac2'),rail=solid('#a5aaa3');
  const bottom=deck+.07,rise=5.13,run=9.92,first=6.52,steps=30;
  for(let i=0;i<steps;i++){
    const d=first+i*run/steps,h=bottom+(i+1)*rise/steps;
    frame.box(stair,9.16,11.60,bottom,h,-d-run/steps,-d);
    frame.box(nosings,9.16,11.60,h,h+.014,-d-.055,-d);
  }
  for(const x of [9.18,11.57]){
    const point=(t,add)=>frame.point(x,bottom+rise*t+add,-first-run*t);
    for(const h of [.48,.94])beam(batch,rail,point(0,h),point(1,h),.053);
    for(let i=0;i<=10;i++)beam(batch,rail,point(i/10,.02),point(i/10,.94),.042);
  }
  // Carry the landing to the core and along the far side of the
  // stair. Slab extent and girder depths through the glazing are
  // estimates. Keep the full height of the outer atrium clear.
  const landing=bottom+rise;
  frame.box(stair,9.16,14.96,landing-.20,landing,-20.71,-first-run);
  for(const [x,end,near,far] of [[7.04,12.95,20.71,29.04],[11.74,14.96,1.28,first+run]]){
    frame.box(stair,x,end,landing-.26,landing,-far,-near);
    frame.box(sill,x+.04,x+.37,landing-.57,landing-.26,-far,-near);
    frame.box(nosings,x-.02,x+.08,landing-.32,landing,-far,-near);
  }
  frame.box(dark,11.65,14.96,deck+.06,5.98,-21.01,-16.9);
  // A leaf held back into the reveal keeps the registered opening clear.
  const {start,end}=registrationDoor;
  const clear=new THREE.MeshStandardMaterial({color:'#889d99',transparent:true,opacity:.21,
    depthWrite:false,roughness:.18,side:THREE.DoubleSide});clear.forceSinglePass=true;
  for(const d of [start+.08,end-.08]){
    const x=4.31;
    frame.box(clear,3.06,x,deck+.22,3.38,-d-.013,-d+.013);
    for(const side of [3.06,x-.045])frame.box(sill,side,side+.045,deck+.06,3.49,-d-.025,-d+.025);
    for(const [lo,hi] of [[deck+.06,deck+.22],[3.37,3.49]])frame.box(sill,3.06,x,lo,hi,-d-.028,-d+.028);
    frame.box(rail,x-.19,x-.15,deck+.78,deck+1.56,-d-.12,-d-.081);
  }
  frame.box(nosings,2.96,3.20,deck+.049,deck+.054,-end,-start);
  const soffit=solid('#929995'),seam=solid('#717a76'),fixture=new THREE.MeshBasicMaterial({color:'#eeeade'});
  // Diffuse light from the two glass returns reaches the soffit above
  // the stair. The transverse seams align with the arcade ceiling.
  soffit.emissive.set('#525650');
  frame.box(soffit,3.05,15.0,11.51,11.62,-29.22,-.25);
  for(let d=.7;d<29.1;d+=2.45)frame.box(seam,3.05,14.98,11.49,11.51,-d-.022,-d+.022);
  for(let d=3;d<29;d+=5.2){
    frame.box(dark,5.71,7.17,11.43,11.50,-d-.18,-d+.18);
    frame.box(fixture,5.77,7.11,11.42,11.44,-d-.123,-d+.123);
  }
}
