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

export function buildRegistration(batch,ground,frame,point,solid,deck,sidingMetal,returnX,roof,canopyPanels){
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
  const bottom=deck+.07,rise=5.13,run=9.92,first=6.52,steps=30;
  const landing=bottom+rise,last=first+run;
  const liner=sidingMetal.clone();
  liner.color.set('#afbfba');
  // Keep the shaded returns and the line of the gallery visible from
  // outside the dynamic shadow range. Use the same fluted siding map.
  liner.onBeforeCompile=shader=>{
    shader.uniforms.lobbyAxis={value:new THREE.Vector4(...frame.origin,frame.tx,frame.tz)};
    shader.vertexShader='uniform vec4 lobbyAxis; varying vec3 lobbyPos;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>',`
        #include <begin_vertex>
        vec2 delta=position.xz-lobbyAxis.xy;
        lobbyPos=vec3(dot(delta,lobbyAxis.zw),position.y,dot(delta,vec2(lobbyAxis.w,-lobbyAxis.z)));
      `);
    shader.fragmentShader='varying vec3 lobbyPos;\n'+shader.fragmentShader.replace(
      '#include <opaque_fragment>',`
        float y=lobbyPos.y;
        float d=lobbyPos.z;
        float level=y-${landing};
        float under=(1.-smoothstep(-.28,-.23,level))*smoothstep(-5.2,-.30,level);
        float edge=min(abs(level),min(y-${bottom},11.95-y));
        float cover=smoothstep(1.24,2.75,d);
        float light=.43+.57*smoothstep(0.,.86,edge);
        light*=1.-.63*under*cover;
        light*=1.-.21*smoothstep(13.,21.,d);
        outgoingLight*=mix(vec3(.75,.87,1.),vec3(1.),light)*light;
        #include <opaque_fragment>
      `);
  };
  const head=6.22;
  frame.box(liner,returnX,12.96,deck+.06,11.64,-29.22,-29.04);
  frame.box(liner,12.95,13.13,deck+.06,head,-29.05,-23.30);
  frame.box(liner,9.0,12.95,deck+.06,head,-23.30,-23.12);
  frame.box(liner,14.98,15.14,deck+.06,12.23,-23.2,-.25);
  frame.box(liner,9.0,14.98,deck+.05,1.95,-5.91,-5.73);
  frame.box(sill,9.0,9.13,deck+.05,1.95,-23.29,-5.92);
  // Align the upper liner with the pickup elevation. The landing
  // cantilevers past it, visible through the newly exposed side pane.
  frame.box(liner,returnX,returnX+.18,head,11.83,-29.04,-20.71);
  frame.box(liner,returnX+.18,14.98,head,11.83,-20.85,-20.71);
  frame.box(dark,6.82,7.04,head-.31,head,-29.04,-20.71);
  frame.box(core,6.79,returnX+.18,head-.12,head+.06,-29.04,-20.71);
  for(const d of [20.8,24.9,29])frame.box(sill,returnX-.04,returnX+.01,head+.06,11.51,-d-.03,-d+.03);
  for(let y=2.65;y<11.55;y+=1.58){
    frame.box(sill,14.968,14.98,y,y+.018,-23.18,-.27);
    frame.panel(sill,returnX,12.95,y,y+.018,-29.035);
  }
  frame.box(sill,12.92,12.95,deck+.06,deck+.16,-29.05,-23.3);
  frame.box(sill,3.05,12.95,deck+.06,deck+.16,-29.05,-29.0);
  // In the Public Works dusk view the stair reads through both faces
  // of the glass corner. Land the raking steel at the gallery edge and
  // leave the space beneath it open inside the existing stair enclosure.
  const stair=solid('#687777'),nosings=solid('#cbd0c9'),rail=solid('#b5bab5');
  frame.box(dark,9.12,14.98,deck,deck+.05,-23.12,-5.91);
  frame.box(core,9,9.14,1.95,2.01,-23.29,-5.73);
  frame.box(core,9.14,14.98,1.95,2.01,-5.92,-5.73);
  for(let i=0;i<steps;i++){
    const d=first+i*run/steps,h=bottom+(i+1)*rise/steps;
    frame.box(stair,9.16,11.60,h-.11,h,-d-run/steps,-d);
    frame.box(nosings,9.16,11.60,h,h+.014,-d-.055,-d);
  }
  const guard=solid('#426363',.24);
  guard.transparent=true;guard.opacity=.31;guard.depthWrite=false;guard.forceSinglePass=true;
  const slope=(x,t,h)=>frame.point(x,bottom+rise*t+h,-first-run*t);
  for(const x of [9.18,11.57]){
    const point=(t,h)=>slope(x,t,h);
    beam(batch,stair,point(0,-.17),point(1,-.17),.24);
    beam(batch,rail,point(0,.98),point(1,.98),.064);
    beam(batch,nosings,point(0,-.035),point(1,-.035),.085);
    for(let i=0;i<=10;i++){
      const t=i/10;
      beam(batch,rail,point(t,-.08),point(t,.98),.045);
      if(i<10)batch.quad(guard,point(t,.14),point(t+.1,.14),point(t+.1,.95),point(t,.95));
    }
  }
  // Fold the gallery round the stair. Its pale edge and recessed
  // supporting web set the floor line behind the green glazing.
  for(const [x,end,near,far] of [[7.04,12.95,20.71,29.04],[11.74,14.96,1.28,last],[9.16,14.96,last,20.71]]){
    frame.box(stair,x,end,landing-.26,landing,-far,-near);
    frame.box(sill,x+.04,x+.37,landing-.57,landing-.26,-far,-near);
    frame.box(nosings,x-.02,x+.08,landing-.32,landing,-far,-near);
  }
  const railEdge=(a,b,c,d)=>{
    const p=(t,h)=>frame.point(a+(c-a)*t,landing+h,-b-(d-b)*t);
    beam(batch,rail,p(0,1.08),p(1,1.08),.068);
    beam(batch,nosings,p(0,.055),p(1,.055),.11);
    batch.quad(guard,p(0,.10),p(1,.10),p(1,1.06),p(0,1.06));
    const count=Math.ceil(Math.hypot(c-a,d-b)/1.65);
    for(let i=0;i<=count;i++)beam(batch,sill,p(i/count,0),p(i/count,1.08),.047);
  };
  railEdge(11.78,1.34,11.78,last);
  railEdge(11.78,1.34,14.95,1.34);
  railEdge(9.20,last,9.20,20.78);
  railEdge(7.11,20.78,9.20,20.78);
  railEdge(7.11,20.78,7.11,28.98);
  // Recess the lower core behind the landing. Carry the slab across
  // the service passage on transverse beams and inset columns.
  frame.box(liner,9.13,14.97,deck+.06,landing-.26,-20.71,-20.55);
  frame.box(liner,9.13,9.29,deck+.06,landing-.26,-23.13,-20.71);
  for(const d of [6.18,11.12,16.09]){
    frame.box(sill,11.88,12.16,deck+.05,landing-.56,-d-.14,-d+.14);
    frame.box(core,11.87,14.97,landing-.53,landing-.26,-d-.12,-d+.12);
  }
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
  const soffit=solid('#929995'),fixture=new THREE.MeshBasicMaterial({color:'#eeeade'});
  // Diffuse light from the two glass returns reaches the soffit above
  // the stair. The transverse seams align with the arcade ceiling.
  soffit.emissive.set('#525650');
  // Follow the folded west roof through the atrium. Transverse
  // girders follow both breaks in its section over the glazed return.
  canopyPanels(3.05,15,.25,29.22,(a,b,d,e)=>{
    const p=(x,t)=>roof.point(x,11.51,-t);
    batch.quad(soffit,p(a,d),p(b,d),p(b,e),p(a,e));
  });
  for(let d=2.1;d<29;d+=4.9){
    canopyPanels(3.05,14.97,d-.08,d+.08,(a,b,near,far)=>{
      const p=(x,t,y)=>roof.point(x,y,-t);
      for(const t of [near,far])batch.quad(sill,p(a,t,11.08),p(b,t,11.08),p(b,t,11.52),p(a,t,11.52));
      batch.quad(core,p(a,near-.09,11.08),p(b,near-.09,11.08),p(b,far+.09,11.08),p(a,far+.09,11.08));
    });
  }
  for(let d=3;d<29;d+=5.2){
    roof.box(dark,5.71,7.17,11.41,11.53,-d-.18,-d+.18);
    roof.box(fixture,5.77,7.11,11.40,11.42,-d-.123,-d+.123);
  }
}
