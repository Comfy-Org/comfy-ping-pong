// Plaza-side main entrance, distinct from the historic arched bulkhead on the street.
// OSM entrance node 4386616844 and way 25478444 locate the doorway and angled café
// wall. Portal height, canopy projection and door recess are fitted to Bruce Damonte's
// frontal photograph for EHDD: https://ehdd.com/project/the-exploratorium-at-pier-15/
import { promenadePaving } from './PromenadePaving.js';
import { contactPatches } from './CycleGeometry.js';
import { GroundSunMask } from './GroundSunMask.js';
import * as THREE from 'three';
import { pierPoint, pierCoordinates } from './PierOne.js';
import { allowFootprint } from './WalkableFootprint.js';
import { RoomReflectionProbe } from './RoomReflectionProbe.js';
import { StreetReflections } from './StreetReflections.js';
import { beam, turned } from './WaterfrontFixtures.js';

const left = -573.31, front = 34.95;
const width = 16.95, height = 9.1, sill = 0.063;
const opening = [3.5, 13.95], lintel = 6.30, recess = 1.65;
const doorWidth=1.08, firstLeaf=opening[0]+.36, gap=[firstLeaf+2*doorWidth,firstLeaf+4*doorWidth];
// Estimated from the bronze entry photos at ellisonbronze.com/projects/exploratorium.
// Only the doors are set back the full depth. The sidelight turns out to the jamb.
const turn=firstLeaf+6*doorWidth+.10, jambDepth=.16;
const corner=[left+turn,front+recess],jamb=[left+opening[1],front+jambDepth];
const innerDepth=6.15;
const footprint=(x0,x1,d0,d1)=>[[x0,d0],[x1,d0],[x1,d1],[x0,d1]]
  .map(([x,d])=>[left+x,front+d]);
const vestibule=footprint(opening[0]+.02,opening[1]-.02,recess+.02,innerDepth);
const vestibuleZone={id:'exploratorium-entrance',name:'Exploratorium · Entrance vestibule'};
export function museumEntranceZone(u,v){
  return u>left+opening[0] && u<left+opening[1] && v>front+recess && v<front+innerDepth ? vestibuleZone : null;
}

const seatSite=[-583.49,39.74]; // OSM 3190904971
const rackDepths=[-.3,-1.5,-2.7,-3.9];
const apron = [[-575.2,15.3],[-565.8,15.3],[-564.77,15.65],[-556.78,front],
  [left + opening[1],front],jamb,corner,
  [left + opening[0],front + recess],[left + opening[0],front],[left,front],[-575.2,36.4]];

// Clip the coarse elevation mesh only beneath the mapped apron. The lagoon
// already has its own cut east of the 21 m survey line.
export const museumPlazaTerrainCut = [
  ([x,,z])=>pierCoordinates(x,z)[0]+594, ([x,,z])=>-565.8-pierCoordinates(x,z)[0],
  ([x,,z])=>pierCoordinates(x,z)[1]-7, ([x,,z])=>21.02-pierCoordinates(x,z)[1],
];

export function allowMuseumEntrance(extend,colliders) {
  allowFootprint(apron.map(pierPoint),extend,.28,.24);
  allowFootprint(vestibule.map(pierPoint),extend,.33,.16);
  // Overlap the two inset floor polygons only through the clear space between the open leaves.
  allowFootprint(footprint(gap[0]+.12,gap[1]-.12,recess-.75,recess+.85).map(pierPoint),extend,.30,.12);
  for(const [hinge,side] of [[gap[0],1],[gap[1],-1]])for(const t of [.18,.50,.83]){
    const [x,z]=pierPoint([left+hinge+side*.20*t,front+recess+doorWidth*t]);
    colliders.push({name:'Exploratorium entrance leaf',minX:x-.08,maxX:x+.08,minZ:z-.16,maxZ:z+.16});
  }
  for(const delta of [-1.1,-.55,0,.55,1.1]){
    const [x,z]=pierPoint([seatSite[0],seatSite[1]+delta]);
    colliders.push({name:'Plaza bench',minX:x-.26,maxX:x+.26,minZ:z-.28,maxZ:z+.28});
  }
  for(const d of rackDepths){
    const [x,z]=pierPoint([left-1.28,front-d]);
    colliders.push({name:'Exploratorium bicycle stand',minX:x-.47,maxX:x+.47,minZ:z-.11,maxZ:z+.11});
  }
}

// The EHDD entrance views show broad scored pours across the plaza,
// smaller divisions under the doors and two round lids towards the racks.
// Keep the walking polygons whole. Cut the visible concrete around each
// casting so the covers and diagonal band can sit at the same grade.
function entrancePaving(batch,ground,face,m){
  const {tx,tz,origin:[x,z]}=face;
  const [a,b]=opening;
  const {walk:paving}=promenadePaving(m.shed,face);
  paving.emissive.set(0);
  // SurfaceBatch uses (world X, -world Z). Anchor the four-panel repeat
  // to the left jamb and the outer edge of the diagonal pour.
  const depth=4.23;
  function score(map,pitch,run,start){
    const u=1/(4*pitch),v=1/(4*run);
    map.matrix.set(tx*u,-tz*u,-(tx*x+tz*z+start)*u,
      tz*v,tx*v,(tx*z-tz*x+depth)*v,0,0,1);
  }
  score(paving.map,2.75,2.82,0);
  paving.color.set('#f6f6f8');
  const landing=paving.clone(),aggregate=paving.clone();
  landing.map=paving.map.clone();
  score(landing.map,doorWidth,depth/4,firstLeaf);
  landing.emissive.set('#767572');
  landing.emissiveMap=landing.map;
  aggregate.color.set('#b7b8b6');
  const local=([u,v])=>[u-left,front-v];
  const point=([u,d])=>face.point(u,sill,d);
  const pour=(mat,ring)=>batch.floor(mat,ring.map(([u,d])=>pierPoint([left+u,front-d])),sill);
  const lids=[];
  const gasket=.873;
  function lid(u,d,r,n){
    const ring=radius=>Array.from({length:n},(_,i)=>{
      const t=i*2*Math.PI/n;
      return [u+radius*Math.cos(t),d+radius*Math.sin(t)];
    });
    let outer=ring(r);
    lids.push(outer);
    // Dark bedding joint, pale cast rim and inner gasket. The main
    // lid takes the embossed bronze insert below.
    for(const [finish,scale] of [[m.shadow,.966],[m.trim,.907],[m.iron,gasket]]){
      const inner=ring(r*scale);
      for(let i=0;i<n;i++){
        const j=(i+1)%n;
        batch.quad(finish,point(outer[i]),point(inner[i]),point(inner[j]),point(outer[j]));
      }
      outer=inner;
    }
    return outer;
  }
  function field(outline){
    const verts=[...outline,...lids.flat()].map(point);
    const path=ring=>ring.map(([u,d])=>new THREE.Vector2(u,d));
    for(const [a,b,c] of THREE.ShapeUtils.triangulateShape(path(outline),lids.map(path)))
      batch.triangle(paving,verts[c],verts[b],verts[a]);
    lids.length=0;
  }
  const center=[12.35,5.9],radius=.93;
  const disc=lid(...center,radius,48);
  ground.register(apron.map(pierPoint),sill);
  const tip=[b,1.24],heel=[7.2,depth];
  field([...apron.slice(0,4).map(local),[b,0],tip,heel,[0,depth],[0,0],local(apron.at(-1))]);
  // A narrow isolation joint follows the diagonal to the angled glass.
  const edge=[b,tip[1]-.024];
  pour(landing,[[0,0],[b,0],edge,[0,depth-.024]]);
  // Emit the 24 mm strip directly. The floor simplifier merges points within 40 mm.
  batch.quad(m.joint,point([0,depth]),point(tip),point(edge),point([0,depth-.024]));
  pour(aggregate,[[0,depth],tip,heel]);
  pour(landing,[[a,0],[b,0],local(jamb),local(corner),[a,-recess]]);
  ground.floor(paving,[apron[2],[-564.21,15.49],[-556.42,front],apron[3]].map(pierPoint),sill);
  ground.floor(paving,[[-573.45,front],[-572.44,front],[-572.44,46.1],[-573.20,46.1]].map(pierPoint),.053);

  const plaza=[[-593,7],[-566.0,7],[-565.8,15.3],[-575.2,15.3],
    [-575.2,36.4],[-579.0,45],[-586.0,45],[-593.1,22]];
  ground.register(plaza.map(pierPoint),sill);
  for(const u of [-4.125,-6.875])pour(m.reveal,lid(u,5.64,.185,24));
  field(plaza.map(local));
  return {paving,landing,aggregate,center,disc,insertRadius:radius*gasket};
}

// The bronze-door view shows the round opening continuing through
// the left wall. Cut the cladding at the reveal and return the sleeve
// into the recess. Its depth and the unseen backing are estimates.
function circularLight(batch,face,skin,lining,rim,glass){
  const x=2.25,y=2.5,r=.78,steps=48;
  const outline=[[.018,sill],[opening[0],sill],[opening[0],lintel],[.018,lintel]]
    .map(([u,h])=>new THREE.Vector2(u,h));
  const circle=Array.from({length:steps},(_,i)=>{
    const angle=i*2*Math.PI/steps;
    return new THREE.Vector2(x+r*Math.cos(angle),y+r*Math.sin(angle));
  });
  const points=[...outline,...circle].map(v=>face.point(v.x,v.y,.002));
  for(const tri of THREE.ShapeUtils.triangulateShape(outline,[circle]))
    batch.triangle(skin,...tri.map(i=>points[i]));
  const section=[[r,.002],[r,.08],[r-.067,.08],[r-.067,-.09],[r-.094,-.16],[r-.094,-.63]];
  const ring=v=>section.map(([radius,d])=>face.point(x+(v.x-x)*radius/r,y+(v.y-y)*radius/r,d));
  let last=ring(circle.at(-1));
  for(const v of circle){
    const next=ring(v);
    for(let i=1;i<next.length;i++)
      batch.quad(i<=2?rim:lining,last[i-1],next[i-1],next[i],last[i]);
    batch.triangle(glass,face.point(x,y,-.63),last.at(-1),next.at(-1));
    last=next;
  }
  face.box(lining,.045,opening[0],sill,lintel,-recess-.15,-.69);
}

export function buildMuseumEntrance(batch,ground,wall,parent,m,buildings,project) {
  const face = wall(pierPoint([left,front]),pierPoint([left+width,front]));
  const point = (u,y,d) => face.point(u,y,d);
  const [a,b] = opening;
  const {paving,landing,aggregate,center,disc,insertRadius}=entrancePaving(batch,ground,face,m);
  const [px,pz]=pierPoint([left+width/2,front]);
  const nearby=buildings.filter(b=>!b.part && b.p?.length &&
    b.p.some(p=>{const [x,z]=project(p);return Math.hypot(x-px,z-pz)<320;}));
  const reflections=new StreetReflections({buildings:nearby},project,
    {plaza:{position:{x:px,y:3.2,z:pz},exclude:[25478444]}});
  const environment=reflections.environment('plaza');
  // The adjacent shed shades the right end of the rainscreen. One facade-sized
  // light wash keeps the shadow continuous across the individual metal sheets.
  const finishCanvas=document.createElement('canvas');
  finishCanvas.width=1024;finishCanvas.height=512;
  const brush=finishCanvas.getContext('2d');
  brush.scale(2,2);
  const skyWash=brush.createLinearGradient(0,0,38,256);
  skyWash.addColorStop(0,'#d6e4fb');skyWash.addColorStop(.43,'#b4c0d1');
  skyWash.addColorStop(.71,'#a4a4a7');skyWash.addColorStop(1,'#9c9c96');
  brush.fillStyle=skyWash;brush.fillRect(0,0,512,256);
  const falloff=brush.createLinearGradient(0,42,512,65);
  falloff.addColorStop(0,'rgba(255,250,244,.31)');
  falloff.addColorStop(.36,'rgba(255,250,244,.04)');
  falloff.addColorStop(1,'rgba(30,34,41,.27)');
  brush.fillStyle=falloff;brush.fillRect(0,0,512,256);
  const shade=brush.createLinearGradient(365,87,496,109);
  shade.addColorStop(0,'rgba(30,41,57,0)');shade.addColorStop(.78,'rgba(30,41,57,.20)');
  shade.addColorStop(.81,'rgba(30,41,57,.40)');shade.addColorStop(1,'rgba(30,41,57,.50)');
  brush.fillStyle=shade;brush.fillRect(0,0,512,256);
  // Vertical sheets pick up different bands of sky. Carry the same
  // panel pitch over the round opening and into the lintel.
  for(const [lo,hi,n] of [[0,a,3],[a,b,9],[b,width,3]]){
    const dx=(hi-lo)*512/(n*width);
    for(let i=0;i<n;i++){
      const x=lo*512/width+i*dx;
      const sheen=brush.createLinearGradient(x,0,x+dx,0);
      sheen.addColorStop(0,'rgba(255,250,236,.14)');
      sheen.addColorStop(.5,'rgba(248,248,250,.03)');
      sheen.addColorStop(1,'rgba(20,24,30,.09)');
      brush.fillStyle=sheen;brush.fillRect(x,0,dx,256);
      brush.fillStyle='#38393d';brush.fillRect(x,0,.54,256);
    }
  }
  const line=h=>256*(1-h/height);
  for(const h of [lintel,(height+lintel)/2])brush.fillRect(0,line(h),512,.46);
  for(let i=1;i<4;i++)brush.fillRect(0,line(sill+(lintel-sill)*i/4),512,.46);
  const glint=brush.createRadialGradient(112,4,2,112,4,167);
  glint.addColorStop(0,'rgba(255,250,239,.56)');
  glint.addColorStop(1,'rgba(255,250,239,0)');
  brush.fillStyle=glint;brush.fillRect(0,0,512,256);
  const panelMap=new THREE.CanvasTexture(finishCanvas);panelMap.colorSpace=THREE.SRGBColorSpace;
  panelMap.repeat.set(1/width,1/height);
  panelMap.offset.x=-(face.origin[0]*face.tx+face.origin[1]*face.tz)/width;
  const aluminum = ['#a6a6a7','#a9a8a9','#acacad','#a3a3a5','#a5a5a7'].map(color => {
    const mat=new THREE.MeshStandardMaterial({color,map:panelMap,roughness:.37,metalness:.37,
      emissiveMap:panelMap,emissive:'#626161',envMap:environment,envMapIntensity:.72,side:THREE.DoubleSide});
    mat.userData.wallTiling=true;
    mat.userData.wallBasis=[face.tx,face.tz];
    return mat;
  });
  const frame=m.iron.clone(),joint=m.shadow.clone();
  frame.color.set('#3d3833');
  joint.color.set('#373535');
  // A full-depth jamb on each side of the sheltered landing, with folded panel
  // returns and a stagger-free grid of square-edged rainscreen sheets on the face.
  const clad = (lo,hi,bottom,top,columns,rows) => {
    // Inset the backing so it cannot flicker through the lagoon return.
    // Return the upper row into the parapet without filling the
    // recessed membrane with a full-depth strip of backing.
    const back=top===height?-.08:-recess-.15;
    face.box(joint,lo===0 ? .045 : lo,hi,bottom,top,back,-.018);
    for (let i=0;i<columns;i++) for (let j=0;j<rows;j++) {
      const x=lo+(hi-lo)*i/columns, y=bottom+(top-bottom)*j/rows;
      const finish=aluminum[(i*3+j*2+Math.round(lo))%aluminum.length];
      face.panel(finish,x+.009,x+(hi-lo)/columns-.009,y+.009,y+(top-bottom)/rows-.009,.002);
    }
  };
  const rim=new THREE.MeshStandardMaterial({color:'#f6f5f0',emissive:'#aba9a3',side:THREE.DoubleSide});
  const port=reflections.glass('plaza',{color:'#152226',reflectivity:.35,side:THREE.DoubleSide});
  circularLight(batch,face,aluminum[1],joint,rim,port);
  clad(b,width,sill,lintel,3,4);
  for(const [lo,hi,count] of [[0,a,3],[a,b,9],[b,width,3]])clad(lo,hi,lintel,height,count,2);
  // Short return against the angled wall of the shed.
  face.box(aluminum[1],width-.10,width,sill,height,-3.2,-recess);

  // Fold the reveals back to the two different glass planes. The
  // right cheek ends at the angled sidelight, well forward of the doors.
  const reveal=m.iron.clone();
  reveal.color.set('#393839');
  for(const [x,d,sign] of [[a,recess,1],[b,jambDepth,-1]]){
    for(let i=0;i<4;i++){
      const y=sill+i*(lintel-sill)/4;
      face.box(reveal,x-.012,x+.012,y+.008,y+(lintel-sill)/4-.008,-d,0);
    }
    face.box(frame,x-.022,x+.022,sill,lintel,-d-.015,-d+.07);
    face.box(aluminum[2],Math.min(x,x+sign*.035),Math.max(x,x+sign*.035),sill,lintel,-.075,.009);
  }
  const doorPlane = -recess;
  const doorTop = 2.68;
  // Project a capture of the in-game plaza in the plane of the entrance.
  const probe=new RoomReflectionProbe(new URL('./textures/pier-15-entrance-probe.webp',import.meta.url).href,{
    origin:face.origin,axis:[face.tx,face.tz],min:[-32,0,-4],max:[28,17,31],capture:[8.4,3,.4],
  });
  const glass=probe.apply(new THREE.MeshStandardMaterial({
    color:'#182226',roughness:.18,transparent:true,opacity:.41,side:THREE.DoubleSide,depthWrite:false,
  }),{strength:.82,blur:.41,normalWeight:.55,backOpacity:.25});
  glass.forceSinglePass=true;
  // The glass under the roof reflects the dark underside, while
  // the lower panes and the outward turn catch the brighter apron.
  const highGlass=probe.apply(glass.clone(),{strength:.40,blur:.52,normalWeight:.20,backOpacity:.23});
  highGlass.opacity=.53;
  highGlass.forceSinglePass=true;
  const railY=doorTop+.33;
  face.panel(highGlass,a,turn,railY,lintel,doorPlane);
  // The doors reveal the shaded structure of the entrance hall: exposed steel,
  // suspended lights, glazed inner leaves and a pale floor catching daylight.
  const bronze=new THREE.MeshStandardMaterial({color:'#675347',emissive:'#201812',roughness:.41,metalness:.32,side:THREE.DoubleSide});
  const interior=new THREE.MeshStandardMaterial({color:'#252b2f',emissive:'#14181a',side:THREE.DoubleSide});
  face.box(interior,a,b,sill,lintel,-11,-10.9);
  face.box(interior,b-.015,b+.15,.061,lintel,-11,doorPlane-.025);
  face.box(interior,a-.15,a+.015,.061,lintel,-11,doorPlane-.025);
  // Dark exposed deck and shallow steel trusses are visible through
  // the tall transom. Keep the lower chord above the exit sightline.
  face.box(interior,a,b,6.09,lintel,-10.9,doorPlane);
  for(let i=0;i<22;i++){
    const d=doorPlane-.16-i*.42;
    face.box(frame,a,b,6.005,6.09,d-.10,d);
  }
  for(const x of [gap[0],gap[1],turn]){
    face.box(frame,x-.058,x+.058,5.13,5.26,-10.86,doorPlane);
    for(let j=0;j<8;j++){
      const d=doorPlane-1.15*j;
      beam(batch,frame,point(x,j%2?5.2:6,d),point(x,j%2?6:5.2,d-1.15),.074);
    }
  }
  const insideFloor=new THREE.MeshStandardMaterial({color:'#838383',roughness:.69,side:THREE.DoubleSide});
  ground.floor(insideFloor,vestibule.map(pierPoint),sill);
  face.box(insideFloor,a,b,.05,.062,-10.9,-innerDepth);
  const insert=new THREE.MeshStandardMaterial({color:'#47494b',roughness:.96,side:THREE.DoubleSide});
  face.box(insert,gap[0]-.52,gap[1]+.52,sill,sill+.005,-innerDepth+.30,doorPlane-.1);
  for(let i=0;i<5;i++){
    const x=a+.33+i*2.40;
    face.box(frame,x-.06,x+.06,.062,5.86,-7.98,-7.80);
    face.box(bronze,x-.06,x+.06,5.78,5.90,-10.85,doorPlane);
  }
  const diffuser=new THREE.MeshStandardMaterial({color:'#ffeac8',emissive:'#ffcc80',emissiveIntensity:1.45,side:THREE.DoubleSide});
  const pendant=(u,d,y,ceiling,lit)=>{
    const [x,,z]=point(u,y,d);
    turned(batch,frame,x,z,[[y+.23,.018],[ceiling,.018]],10);
    turned(batch,m.roof,x,z,[[y,.24],[y+.036,.24],[y+.19,.125],[y+.21,.071],[y+.30,.071],[y+.30,.012]]);
    turned(batch,lit?diffuser:m.lamp,x,z,[[y-.04,0],[y,.23]]);
  };
  for(const x of [a+1.48,a+4.7,a+8.12])pendant(x,-5.53,4.32,6.09,true);
  for(let j=0;j<3;j++)face.box(frame,a,b,5.61,5.81,-4.2-2.6*j,-4.07-2.6*j);
  const farGlass=reflections.glass('plaza',{color:'#26383c',reflectivity:.24});
  const innerGlass=reflections.glass('plaza',{color:'#536059',emissive:'#5a6255',reflectivity:.35});
  face.panel(innerGlass,a,b,sill,3.7,-innerDepth);
  face.box(frame,a,b,3.68,3.78,-innerDepth-.06,-innerDepth+.08);
  face.box(bronze,a,b,2.62,2.72,-innerDepth-.03,-innerDepth+.085);
  for(let i=1;i<8;i++){
    const x=a+i*(b-a)/8;
    face.box(frame,x-.033,x+.033,sill,3.7,-innerDepth-.02,-innerDepth+.07);
    if(i>1 && i<6){
      const pull=x+(i%2?.11:-.11);
      face.box(m.trim,pull-.019,pull+.019,.88,1.49,-innerDepth+.08,-innerDepth+.12);
    }
  }
  face.panel(glass,a,firstLeaf,sill,doorTop,doorPlane);
  face.box(bronze,a,firstLeaf,sill,.18,doorPlane-.03,doorPlane+.045);
  ground.floor(insideFloor,[corner,jamb,[left+b,front+recess]].map(pierPoint),sill);
  const bay=wall(pierPoint(corner),pierPoint(jamb));
  bay.panel(glass,0,bay.length,.18,railY,0);
  bay.panel(highGlass,0,bay.length,railY,lintel,0);
  for(const x of [0,bay.length/2,bay.length])bay.box(frame,x-.04,x+.04,sill,lintel,-.10,.025);
  bay.box(bronze,0,bay.length,sill,.19,-.12,.02);
  bay.box(frame,0,bay.length,railY-.045,railY+.045,-.08,.03);
  bay.box(frame,0,bay.length,lintel-.18,lintel,-.14,.03);
  // Three pairs share the transom. The centre pair is held inward on its hinges.
  for(let i=0;i<6;i++){
    const lo=firstLeaf+i*doorWidth, open=i===2 || i===3, reverse=i%2===1;
    const hinge=reverse ? lo+doorWidth : lo;
    const free=hinge+(reverse?-1:1)*(open?.20:doorWidth);
    const endDepth=doorPlane-(open?Math.sqrt(doorWidth**2-.20**2):0);
    const leafEnd=(u,d)=>pierPoint([left+u,front-d]);
    const leaf=wall(leafEnd(hinge,doorPlane),leafEnd(free,endDepth));
    const span=leaf.length, side=reverse?-1:1;
    // Keep the more reflective side facing out on both halves of each pair.
    const pane=reverse ? wall(leafEnd(free,endDepth),leafEnd(hinge,doorPlane)) : leaf;
    pane.panel(glass,.05,span-.05,.20,doorTop-.08,0);
    for(const x of [.03,span-.03])leaf.box(bronze,x-.03,x+.03,sill,doorTop,-.025,.025);
    leaf.box(bronze,0,span,sill,.21,-.026,.026);
    leaf.box(bronze,0,span,doorTop-.09,doorTop,-.026,.026);
    const pull=span-.12;
    leaf.box(m.trim,pull-.014,pull+.014,.86,1.54,side*.10-.018,side*.10+.018);
    for(const y of [.89,1.51])leaf.box(frame,pull-.016,pull+.016,y,y+.025,
      Math.min(0,side*.10),Math.max(0,side*.10));
  }
  // Full-height structural return at the fold, with the transom carried by
  // the paired door jambs. Keep the centre pair completely clear below it.
  for(const x of [firstLeaf,gap[0],gap[1],turn]){
    const radius=x===turn?.11:.057;
    face.box(bronze,x-radius,x+radius,sill,lintel,doorPlane-.12,doorPlane+.064);
    beam(batch,frame,point(x,4.68,doorPlane-.12),point(x,5.84,-3.2),.12);
  }
  face.box(bronze,a,turn,doorTop,railY,doorPlane-.20,doorPlane+.16);
  face.box(frame,a,turn,railY,railY+.065,doorPlane-.22,doorPlane+.19);
  face.box(frame,a,turn,lintel-.14,lintel,doorPlane-.15,doorPlane+.08);
  // Carry the door header into the roof on the deep central bracket
  // seen in the oblique entrance view. Keep the landing open below.
  const post=gap[1];
  face.box(bronze,post-.105,post+.105,4.87,lintel,-.80,-.59);
  face.box(bronze,post-.09,post+.09,4.87,5.01,doorPlane,-.79);
  beam(batch,bronze,point(post,5.28,-.6),point(post,6.19,-.08),.12);
  face.box(bronze,gap[0],post,4.88,4.98,-.71,-.59);
  beam(batch,bronze,point(gap[0],4.93,-.65),point(gap[0],5.82,doorPlane),.09);
  for(const x of [a+2.78,a+7.55])pendant(x,-.77,5.80,lintel,false);
  const canopyMask=entranceRoof(batch,face,m,aluminum,farGlass);
  for(const mat of [paving,landing,aggregate])canopyMask.apply(mat,[1,0,0]);
  // Flush bronze cover to the right of the doors. Emboss the concentric ribs in
  // the albedo because their few millimetres of relief disappear at plaza scale.
  const coverCanvas=document.createElement('canvas');coverCanvas.width=coverCanvas.height=256;
  const die=coverCanvas.getContext('2d');die.fillStyle='#9e8264';die.fillRect(0,0,256,256);
  for(let ring=0;ring<9;ring++){
    die.beginPath();die.arc(128,128,16+12.8*ring,0,2*Math.PI);
    die.strokeStyle=ring%2?'#76644e':'#b29b79';die.lineWidth=2;die.stroke();
  }
  for(let i=0;i<24;i++){
    const angle=i*Math.PI/12;
    die.beginPath();die.moveTo(128+33*Math.cos(angle),128+33*Math.sin(angle));
    die.lineTo(128+114*Math.cos(angle+.06),128+114*Math.sin(angle+.06));
    die.lineWidth=2;die.strokeStyle='#78684e';die.stroke();
  }
  const coverMap=new THREE.CanvasTexture(coverCanvas);coverMap.colorSpace=THREE.SRGBColorSpace;
  // Fill the gasket with the exact same boundary vertices as the concrete cutout.
  const cover=new THREE.MeshStandardMaterial({map:coverMap,roughness:.80,metalness:.12});
  const [cx,,cz]=point(center[0],sill,center[1]),k=.5/insertRadius;
  cover.userData.groundTiling=true;
  coverMap.matrixAutoUpdate=false;
  coverMap.matrix.set(k,0,.5-k*cx,0,k,.5+k*cz,0,0,1);
  canopyMask.apply(cover,[1,0,0]);
  batch.floor(cover,disc.map(([u,d])=>pierPoint([left+u,front-d])),sill);
  const seat=wall(pierPoint(seatSite),pierPoint([seatSite[0],seatSite[1]+1]));
  const patches=new Map();
  const contact=(w,u,d,rx,rz,alpha,grade=sill)=>{
    const [x,,z]=w.point(u,0,d);
    if(!patches.has(grade))patches.set(grade,[]);
    patches.get(grade).push([x,z,rx,rz,alpha,-Math.atan2(w.tz,w.tx)]);
  };
  contact(seat,0,0,1.87,.60,.27);
  for(const u of [-1.03,1.03]){
    seat.box(m.shed,u-.17,u+.17,sill,.40,-.27,.27);
    contact(seat,u,0,.44,.53,.64);
  }
  for(let i=0;i<6;i++)seat.box(bronze,-1.39,1.39,.40,.47,-.28+i*.096,-.194+i*.096);
  // Galvanized circular bicycle stands sit just off the shaded side of the portal.
  for(const d of rackDepths){
    const radius=.48;
    for(let i=0;i<24;i++){
      const arc=k=>point(-1.28+radius*Math.cos(k*Math.PI/12),.58+radius*Math.sin(k*Math.PI/12),d);
      beam(batch,m.trim,arc(i),arc(i+1),.038);
    }
    // Only the first stand is on the apron. The others sit on the Fog Bridge walk.
    const base=d===rackDepths[0]?sill:.055;
    contact(face,-1.28,d,.65,.23,.24,base);
    for(const dx of [-.17,.17]){
      const x=-1.28+dx;
      face.box(m.iron,x-.06,x+.06,base,base+.012,d-.058,d+.058);
      face.box(m.trim,x-.02,x+.02,base+.012,.17,d-.024,d+.024);
      contact(face,x,d,.15,.13,.70,base);
    }
  }
  for(const [grade,points] of patches){
    const contacts=contactPatches(points);
    contacts.position.y=grade;
    parent.add(contacts);
  }
  return canopyMask;
}

// The portal turns the corner above the lagoon walk. The entrance photo
// gives the front projection and fascia. The return to the first gallery
// bay is estimated from the Pier 17 aerial and the existing shed outline.
function entranceRoof(batch, face, m, aluminum, glazing) {
  const step=4.30, end=46-front, shed=-564.17-left;
  const cap=7.93, inset=.38;
  const point=(x,d,y)=>face.point(x,y,-d);
  const metal=m.trim.clone();
  metal.color.set('#c4bba9');
  metal.emissive.set('#6e6455');
  metal.emissiveIntensity=.32;
  const lining=m.sash.clone();
  lining.color.set('#514f49');
  const roof=m.roof.clone();
  roof.map=new THREE.TextureLoader().load(new URL('./textures/observatory-roof-membrane.webp',import.meta.url).href);
  roof.map.wrapS=roof.map.wrapT=THREE.RepeatWrapping;
  roof.map.colorSpace=THREE.SRGBColorSpace;
  roof.map.rotation=-Math.atan2(face.tz,face.tx);
  roof.map.repeat.set(.24,.24);
  roof.userData.groundTiling=true;

  // A folded metal parapet around the recessed roof, with a lower deck
  // over the vestibule. Keep the cap below the adjacent solar array.
  face.box(roof,.075,width-.075,height-.28,height-.15,-step+.08,-.08);
  face.box(m.iron,0,width,height-.045,height,-step,-step+.10);
  face.box(m.iron,0,width,height-.045,height+.018,-.10,.016);
  for(const x of [0,width-.09])face.box(m.iron,x,x+.09,height-.16,height,-step,-.10);
  face.box(m.sash,.02,width-.02,cap-.29,height-.05,-step,-step+.10);
  face.box(roof,inset,shed+.11,cap-.22,cap-.08,-end,-step+.04);
  face.box(m.iron,inset,shed+.09,cap-.10,cap,-end,-end+.09);
  face.box(m.iron,inset,inset+.10,cap-.10,cap,-end,-step);
  face.box(m.iron,shed-.03,shed+.09,cap-.10,cap,-end,-step);
  // Close the space above the inner ceiling where the old shed begins.
  face.box(m.shadow,shed,width,6.26,7.46,-end,-step+.02);

  // Return the aluminium skin around the lobby instead of exposing the
  // back of the interior partitions to the lagoon. Remap the vertical
  // wash along the return, keeping the existing front's material palette.
  const original=aluminum[0].map;
  // Ambient shade under the projecting roof. Keep the reflection from
  // the plaza and the brighter metal above the tie anchors.
  const canvas=document.createElement('canvas');
  canvas.width=original.image.width;canvas.height=original.image.height;
  const ctx=canvas.getContext('2d');
  // The corner has its own panel spacing. Do not project the front
  // elevation's joints across these shorter sheets.
  const zinc=ctx.createLinearGradient(0,0,0,canvas.height);
  zinc.addColorStop(0,'#b6c2d1');
  zinc.addColorStop(.26,'#90959a');
  zinc.addColorStop(1,'#68696a');
  ctx.fillStyle=zinc;
  ctx.fillRect(0,0,canvas.width,canvas.height);
  const falloff=ctx.createLinearGradient(0,0,0,canvas.height);
  falloff.addColorStop(0,'#20273500');
  falloff.addColorStop(.28,'#20273500');
  falloff.addColorStop(.37,'#1d202ca8');
  falloff.addColorStop(.77,'#29273024');
  falloff.addColorStop(1,'#17192699');
  ctx.fillStyle=falloff;ctx.fillRect(0,0,canvas.width,canvas.height);
  const wash=new THREE.CanvasTexture(canvas);
  wash.colorSpace=THREE.SRGBColorSpace;
  wash.repeat.copy(original.repeat);
  wash.offset.x=(-face.tz*face.origin[0]+face.tx*face.origin[1])/width;
  const side=aluminum.slice(0,3).map(mat=>{
    const panel=mat.clone();
    panel.map=panel.emissiveMap=wash;
    panel.envMapIntensity=.36;
    panel.roughness=.46;
    panel.userData.wallBasis=[face.tz,-face.tx];
    return panel;
  });
  function skin(x,a,b,lo,hi,cols,rows) {
    face.box(m.sash,x+.018,x+.14,lo,hi,-b,-a);
    const dx=(b-a)/cols,dy=(hi-lo)/rows;
    for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
      const y=lo+dy*j, d=a+dx*i;
      batch.quad(side[(i+j*2)%3],point(x,d+.012,y+.012),point(x,d+.012,y+dy-.012),
        point(x,d+dx-.012,y+dy-.012),point(x,d+dx-.012,y+.012));
    }
  }
  // Recess the shaded wall between the structural bays beside the
  // racks. All supports remain behind the existing wall plane.
  skin(.10,0,step,sill,lintel,4,4);
  for(const d of [0,step/2,step-.12])face.box(m.iron,0,.14,sill,lintel,-d-.12,-d);
  face.box(lining,0,.12,sill,.27,-step,0);
  skin(0,0,step,lintel,height-.045,4,2);
  face.box(m.iron,.14,inset+.15,sill,cap-.05,-step,-step+.10);
  face.box(m.iron,-.012,.14,sill,height-.045,-step-.018,-step+.032);
  face.box(m.iron,-.012,.055,sill,height-.045,-.052,.012);
  skin(inset+.10,step,end,sill,5.56,6,4);
  for(const d of [step,step+(end-step)/3,step+2*(end-step)/3,end-.14])
    face.box(m.iron,inset,inset+.15,sill,5.56,-d-.14,-d);
  skin(inset,step,end,6.99,cap-.10,6,1);
  face.box(m.sash,inset+.18,inset+.23,5.55,7,-end,-step);
  batch.quad(glazing,point(inset+.15,step,5.56),point(inset+.15,step,6.99),
    point(inset+.15,end,6.99),point(inset+.15,end,5.56));
  for(let i=0;i<=6;i++){
    const d=step+i*(end-step)/6;
    face.box(m.iron,inset,inset+.19,5.56,6.99,-d-.032,-d+.032);
  }
  for(const y of [5.56,6.93])face.box(m.iron,inset-.03,inset+.19,y,y+.06,-end,-step);
  face.box(m.sash,inset+.07,shed,sill,cap-.09,-end+.02,-end+.13);
  face.box(m.iron,inset-.04,inset+.10,sill,cap-.09,-end-.045,-end+.09);
  face.box(m.iron,inset-.02,shed,sill,.24,-end-.038,-end+.05);
  face.box(m.iron,inset-.02,inset+.07,sill,.24,-end,-step);
  for(let i=0;i<8;i++){
    const x=inset+i*(shed-inset)/8;
    for(let j=0;j<5;j++)face.panel(aluminum[(i+j)%aluminum.length],x+.012,x+(shed-inset)/8-.012,
      sill+j*1.56+.01,sill+(j+1)*1.56-.014,-end);
  }

  // A broad suspended apron pitches down to the gallery roof. The last
  // section turns in plan to meet its outer stringer at the first frame.
  const start=.25, projection=5.9;
  const top=d=>6.67-(d-start)*1.065/(end+1.35-start);
  const p=(x,d,h)=>point(x,d,top(d)+h);
  const edge=shed-5.20;
  const outline=[[-projection,start],[0,start],[0,step],[inset,step],
    [inset,end],[edge,end],[edge,end+1.35],[-projection,end-1.35]];
  const ring=outline.map(([x,d])=>pierPoint([left+x,front+d]));
  for(const [material,h] of [[roof,0],[metal,-.21]])
    batch.floor(material,ring,(x,z)=>top(pierCoordinates(x,z)[1]-front)+h);
  // The Architect plaza views show a pale box fascia with a dark
  // recessed web. Sweep it around the free edge, returning along
  // the diagonal to the first loading bay at the gallery's elevation.
  const lip=.19;
  const rim=[[0,start],[-projection,start],[-projection,end-1.35],[edge,end+1.35]];
  const inner=[[0,start+lip],[-projection+lip,start+lip],
    [-projection+lip,end-1.35-lip],[edge,end+1.35-lip]];
  const profile=[[1,0],[1,.10,metal],[0,.10,metal],[0,-.09,metal],
    [.39,-.09,lining],[.39,-.33,m.iron],[0,-.33,lining],[0,-.43,metal],
    [1,-.43,metal],[1,-.21,lining]];
  const section=(i,[t,h])=>{
    const [x,d]=rim[i].map((v,j)=>THREE.MathUtils.lerp(v,inner[i][j],t));
    return p(x,d,h);
  };
  for(let i=1;i<rim.length;i++){
    for(let j=1;j<profile.length;j++){
      const a=profile[j-1],b=profile[j];
      batch.quad(b[2],section(i-1,a),section(i,a),section(i,b),section(i-1,b));
    }
  }
  // Deep web frames carry the soffit back to a continuous wall girder.
  // Stop the last frame at the fold so nothing hangs across the turn.
  const outer=-projection+lip;
  for(const [a,b,x] of [[start,step,0],[step,end,inset]]){
    for(const [h,k,mat] of [[-.21,-.54,lining],[-.54,-.59,metal]]){
      const u=x-(k===-.59?.24:.18);
      batch.quad(mat,p(u,a,h),p(u,b,h),p(u,b,k),p(u,a,k));
    }
    batch.quad(metal,p(x-.24,a,-.59),p(x-.24,b,-.59),p(x,b,-.59),p(x,a,-.59));
  }
  for(let i=0;i<=8;i++){
    const d=start+lip+.09+i*(end-1.70-start-lip)/8;
    const root=d<step?0:inset;
    const y=top(d);
    face.box(lining,outer,root,y-.375,y-.21,-d-.03,-d+.03);
    face.box(metal,outer,root,y-.415,y-.375,-d-.072,-d+.072);
    if(i%4===0){
      const anchor=d<step?8.46:7.59;
      face.box(m.iron,root-.09,root+.07,anchor-.13,anchor+.13,-d-.10,-d+.10);
      const foot=outer+1.19;
      face.box(metal,foot-.26,foot+.26,y-.035,y+.11,-d-.08,-d+.08);
      beam(batch,metal,p(foot,d,.08),point(root-.04,d,anchor),.096);
    }
  }
  for(const x of [-4.52,-3.05,-1.58]){
    const stop=end-1.35+2.7*(x+projection)/(edge+projection)-lip;
    beam(batch,metal,p(x,start+lip,-.32),p(x,stop,-.32),.066);
  }
  // Cast the canopy and return wall onto both plaza pours and the
  // lagoon path. Use the same daylight direction as the west bulkhead.
  return GroundSunMask.fromTriangles([[batch.parts.get(roof),'#fff'],
    [batch.parts.get(metal),'#fff'],...side.map(mat=>[batch.parts.get(mat),'#fff'])],{
    origin:pierPoint([left-12,front-6]),axisU:[face.tx,face.tz],axisV:[face.tz,-face.tx],
    size:[30,20],referenceHeight:sill,throwPerMetre:[-.60,-.44],shade:[.45,.51,.61]
  },24);
}
