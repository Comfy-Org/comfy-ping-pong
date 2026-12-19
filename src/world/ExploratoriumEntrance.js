// Plaza-side main entrance, distinct from the historic arched bulkhead on the street.
// OSM entrance node 4386616844 and way 25478444 locate the doorway and angled café
// wall. Portal height, canopy projection and door recess are fitted to Bruce Damonte's
// frontal photograph for EHDD: https://ehdd.com/project/the-exploratorium-at-pier-15/
import * as THREE from 'three';
import { pierPoint, pierCoordinates } from './PierOne.js';
import { allowFootprint } from './WalkableFootprint.js';
import { facadeLettering } from './FacadeLettering.js';
import { StreetReflections } from './StreetReflections.js';
import { beam } from './WaterfrontFixtures.js';

const left = -573.31, front = 34.95;
const width = 16.95, height = 9.1, sill = 0.063;
const opening = [3.5, 13.95], lintel = 6.30, recess = 1.65;
const doorWidth=1.08, firstLeaf=opening[0]+.36, gap=[firstLeaf+2*doorWidth,firstLeaf+4*doorWidth];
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
  [left + opening[1],front],[left + opening[1],front + recess],
  [left + opening[0],front + recess],[left + opening[0],front],[left,front],[-575.2,36.4]];

// Clip the coarse elevation mesh only beneath the mapped apron. The lagoon
// already has its own cut east of the 21 m survey line.
export const museumPlazaTerrainCut = [
  ([x,,z])=>pierCoordinates(x,z)[0]+594, ([x,,z])=>-565.8-pierCoordinates(x,z)[0],
  ([x,,z])=>pierCoordinates(x,z)[1]-7, ([x,,z])=>21.02-pierCoordinates(x,z)[1],
];

export function allowMuseumEntrance(extend,colliders) {
  allowFootprint(apron.map(pierPoint),extend,.23,.24);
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

// Broad discoloration and exposed aggregate break up the concrete at walking distance.
function plazaPaving(face) {
  const size=256, canvas=document.createElement('canvas');
  canvas.width=canvas.height=size;
  const ctx=canvas.getContext('2d'), pixels=ctx.createImageData(size,size);
  let seed=315;
  const random=() => {seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  const noise=Float32Array.from({length:64},random);
  const lattice=(x,y)=>noise[(x%8)+8*(y%8)];
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const u=x/32,v=y/32,i=Math.floor(u),j=Math.floor(v);
    const lerp=THREE.MathUtils.lerp;
    const mottle=lerp(lerp(lattice(i,j),lattice(i+1,j),u-i),
      lerp(lattice(i,j+1),lattice(i+1,j+1),u-i),v-j);
    const seam=(x<1 || y<1)?18:0;
    const value=180+22*(mottle-.5)+23*(random()-.5)-seam,k=4*(x+size*y);
    pixels.data.set([value+4,value+2,value-4,255],k);
  }
  ctx.putImageData(pixels,0,0);
  const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;
  map.wrapS=map.wrapT=THREE.RepeatWrapping;map.repeat.setScalar(1/2.9);map.anisotropy=8;
  // Rotate the slab joints into the pier's survey axes on the horizontal ground UVs.
  map.rotation=Math.atan2(face.tz,face.tx);
  const mat=new THREE.MeshStandardMaterial({map,roughness:.91,side:THREE.DoubleSide});
  mat.userData.groundTiling=true;return mat;
}

export function buildMuseumEntrance(batch,ground,wall,parent,m,buildings,project) {
  const face = wall(pierPoint([left,front]),pierPoint([left+width,front]));
  const point = (u,y,d) => face.point(u,y,d);
  const paving=plazaPaving(face);
  ground.floor(paving,apron.map(pierPoint),sill);
  // Carry the same dressed surface across the plaza, inside the existing wharf edge.
  ground.floor(paving,[[-593,7],[-566.0,7],[-565.8,15.3],[-575.2,15.3],
    [-575.2,36.4],[-579.0,45],[-586.0,45],[-593.1,22]].map(pierPoint),sill-.001);
  const [px,pz]=pierPoint([left+width/2,front]);
  const nearby=buildings.filter(b=>!b.part && b.p?.length &&
    b.p.some(p=>{const [x,z]=project(p);return Math.hypot(x-px,z-pz)<320;}));
  const reflections=new StreetReflections({buildings:nearby},project,
    {plaza:{position:{x:px,y:3.2,z:pz},exclude:[25478444]}});
  const environment=reflections.environment('plaza');
  // The adjacent shed shades the right end of the rainscreen. One facade-sized
  // light wash keeps the shadow continuous across the individual metal sheets.
  const finishCanvas=document.createElement('canvas');
  finishCanvas.width=512;finishCanvas.height=256;
  const brush=finishCanvas.getContext('2d');
  const skyWash=brush.createLinearGradient(0,0,38,256);
  skyWash.addColorStop(0,'#d6e4fb');skyWash.addColorStop(.43,'#b4c0d1');
  skyWash.addColorStop(.71,'#a4a4a7');skyWash.addColorStop(1,'#9c9c96');
  brush.fillStyle=skyWash;brush.fillRect(0,0,512,256);
  const shade=brush.createLinearGradient(365,87,496,109);
  shade.addColorStop(0,'rgba(30,41,57,0)');shade.addColorStop(.78,'rgba(30,41,57,.20)');
  shade.addColorStop(.81,'rgba(30,41,57,.40)');shade.addColorStop(1,'rgba(30,41,57,.50)');
  brush.fillStyle=shade;brush.fillRect(0,0,512,256);
  const panelMap=new THREE.CanvasTexture(finishCanvas);panelMap.colorSpace=THREE.SRGBColorSpace;
  panelMap.repeat.set(1/width,1/height);
  panelMap.offset.x=-(face.origin[0]*face.tx+face.origin[1]*face.tz)/width;
  const aluminum = ['#8a8e96','#8b8e94','#9296a0','#878d97','#888c95'].map(color => {
    const mat=new THREE.MeshStandardMaterial({color,map:panelMap,roughness:.37,metalness:.37,
      envMap:environment,envMapIntensity:.72,side:THREE.DoubleSide});
    mat.userData.wallTiling=true;
    mat.userData.wallBasis=[face.tx,face.tz];
    return mat;
  });
  const frame = m.iron, joint = m.shadow;
  const [a,b] = opening;
  // A full-depth jamb on each side of the sheltered landing, with folded panel
  // returns and a stagger-free grid of square-edged rainscreen sheets on the face.
  const clad = (lo,hi,bottom,top,columns,rows) => {
    face.box(joint,lo,hi,bottom,top,-recess-.15,-.018);
    for (let i=0;i<columns;i++) for (let j=0;j<rows;j++) {
      const x=lo+(hi-lo)*i/columns, y=bottom+(top-bottom)*j/rows;
      const finish=aluminum[(i*3+j*2+Math.round(lo))%aluminum.length];
      face.panel(finish,x+.009,x+(hi-lo)/columns-.009,y+.009,y+(top-bottom)/rows-.009,.002);
    }
  };
  clad(0,a,sill,lintel,4,4);
  clad(b,width,sill,lintel,3,4);
  clad(0,width,lintel,height,18,2);
  // Continue the shell where it meets the old shed on the right and the bay walk on the left.
  face.box(aluminum[1],0,.12,sill,height,-4.3,-recess);
  face.box(aluminum[1],width-.10,width,sill,height,-3.2,-recess);
  face.box(aluminum[1],0,width,height-.12,height,-4.3,-recess);
  const doorPlane = -recess;
  const doorTop = 2.68;
  const glass=reflections.clearGlass('plaza',{color:'#536679',opacity:.34,reflectivity:.82});
  face.panel(glass,a,b,doorTop+.20,lintel,doorPlane);
  // The doors reveal the shaded structure of the entrance hall: exposed steel,
  // suspended lights, glazed inner leaves and a pale floor catching daylight.
  const bronze=new THREE.MeshStandardMaterial({color:'#574e45',roughness:.48,metalness:.32,side:THREE.DoubleSide});
  const interior=new THREE.MeshStandardMaterial({color:'#252b2f',emissive:'#14181a',side:THREE.DoubleSide});
  face.box(interior,a,b,sill,lintel,-11,-10.9);
  face.box(interior,b-.015,b+.15,.061,lintel,-11,doorPlane-.025);
  face.box(interior,a-.15,a+.015,.061,lintel,-11,doorPlane-.025);
  face.box(bronze,a,b,5.88,6.12,-10.9,doorPlane-.04);
  const insideFloor=new THREE.MeshStandardMaterial({color:'#838383',roughness:.69,side:THREE.DoubleSide});
  ground.floor(insideFloor,vestibule.map(pierPoint),sill);
  face.box(insideFloor,a,b,.05,.062,-10.9,-innerDepth);
  const insert=new THREE.MeshStandardMaterial({color:'#47494b',roughness:.96,side:THREE.DoubleSide});
  face.box(insert,gap[0]-.52,gap[1]+.52,sill,sill+.005,-innerDepth+.30,doorPlane-.1);
  for(let i=0;i<5;i++){
    const x=a+.33+i*2.40;
    face.box(bronze,x+.2,x+.225,5.4,5.76,-5.55,-5.53);
    face.box(frame,x-.06,x+.06,.062,5.86,-7.98,-7.80);
    face.box(bronze,x-.06,x+.06,5.78,5.90,-10.85,doorPlane);
    face.box(m.lamp,x+.31,x+.60,5.36,5.39,-5.75,-5.34);
    face.box(m.roof,x+.29,x+.62,5.39,5.48,-5.76,-5.33);
  }
  for(let j=0;j<3;j++)face.box(frame,a,b,5.61,5.81,-4.2-2.6*j,-4.07-2.6*j);
  const farGlass=reflections.glass('plaza',{color:'#26383c',reflectivity:.24});
  face.panel(farGlass,a,b,sill,3.7,-innerDepth);
  face.box(bronze,a,b,2.62,2.72,-innerDepth-.03,-innerDepth+.085);
  for(let i=1;i<8;i++){
    const x=a+i*(b-a)/8;
    face.box(frame,x-.033,x+.033,sill,3.7,-innerDepth-.02,-innerDepth+.07);
    if(i>1 && i<6){
      const pull=x+(i%2?.11:-.11);
      face.box(m.trim,pull-.019,pull+.019,.88,1.49,-innerDepth+.08,-innerDepth+.12);
    }
  }
  for(const [lo,hi] of [[a,firstLeaf],[firstLeaf+6*doorWidth,b]]){
    face.panel(glass,lo,hi,sill,doorTop,doorPlane);
    face.box(frame,lo,hi,sill,.14,doorPlane-.03,doorPlane+.045);
  }
  // Three pairs share the transom. The centre pair is held inward on its hinges.
  for(let i=0;i<6;i++){
    const lo=firstLeaf+i*doorWidth, open=i===2 || i===3, reverse=i%2===1;
    const hinge=reverse ? lo+doorWidth : lo;
    const free=hinge+(reverse?-1:1)*(open?.20:doorWidth);
    const endDepth=doorPlane-(open?Math.sqrt(doorWidth**2-.20**2):0);
    const leafEnd=(u,d)=>pierPoint([left+u,front-d]);
    const leaf=wall(leafEnd(hinge,doorPlane),leafEnd(free,endDepth));
    const span=leaf.length, side=reverse?-1:1;
    leaf.panel(glass,.035,span-.035,.13,doorTop-.04,0);
    for(const x of [.022,span-.022])leaf.box(bronze,x-.022,x+.022,sill,doorTop,-.025,.025);
    leaf.box(bronze,0,span,sill,.13,-.026,.026);
    leaf.box(bronze,0,span,doorTop-.05,doorTop,-.026,.026);
    const pull=span-.12;
    leaf.box(m.trim,pull-.014,pull+.014,.86,1.54,side*.10-.018,side*.10+.018);
    for(const y of [.89,1.51])leaf.box(frame,pull-.016,pull+.016,y,y+.025,
      Math.min(0,side*.10),Math.max(0,side*.10));
  }
  for(let i=0;i<=3;i++){
    const x=a+i*(b-a)/3;
    face.box(bronze,x-.068,x+.068,doorTop,lintel,doorPlane-.06,doorPlane+.085);
  }
  face.box(bronze,a,b,doorTop,doorTop+.20,doorPlane-.08,doorPlane+.11);
  facadeLettering(parent,face,'THE EXPLORATORIUM  A COMMUNITY MUSEUM DEDICATED TO AWARENESS',
    a+3.26,doorTop+.10,doorPlane+.115,6.42,.147,'#d9d5c8','Arial, sans-serif');
  for(const x of [a+2.1,a+5.3,a+8.65]){
    face.box(m.shadow,x-.19,x+.19,lintel-.12,lintel-.04,-.94,-.61);
    face.box(m.lamp,x-.15,x+.15,lintel-.14,lintel-.12,-.91,-.64);
  }
  // The O in the vertical wordmark is a dark circular window with a bright reveal.
  const logoX=2.25,logoY=2.50;
  const circle = new THREE.Mesh(new THREE.CircleGeometry(.78,56),
    new THREE.MeshStandardMaterial({color:'#212936',roughness:.15,metalness:.76,envMap:environment,envMapIntensity:.89}));
  circle.rotation.y=-Math.atan2(face.tz,face.tx);
  circle.position.fromArray(point(logoX,logoY,.022));parent.add(circle);
  const ring = new THREE.Mesh(new THREE.RingGeometry(.725,.806,56),new THREE.MeshBasicMaterial({color:'#e8e8dc'}));
  ring.rotation.copy(circle.rotation);ring.position.fromArray(point(logoX,logoY,.032));parent.add(ring);
  for(const [letters,y,extent] of [['expl',.91,1.48],['ratorium',4.94,2.94]]){
    const sign=facadeLettering(parent,face,letters,logoX,y,.04,extent,.67,'#f2f2ea','Arial, sans-serif');
    sign.rotateZ(Math.PI/2);
  }
  // Cantilever over the side walk. Its ties slope up to the wall behind the parapet.
  const projection=5.9,canopyHeight=6.32;
  face.box(m.trim,-projection,.04,canopyHeight,canopyHeight+.20,-16.0,-.25);
  for(let d=-.37;d> -16;d-=2.5){
    face.box(m.shadow,-projection+.08,0,canopyHeight-.065,canopyHeight,-.05+d,.05+d);
    if(d> -1 || d< -14)beam(batch,m.trim,point(-projection+.25,canopyHeight+.17,d),point(.01,8.63,d),.072);
  }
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
  const cover=new THREE.Mesh(new THREE.CircleGeometry(.93,48),
    new THREE.MeshStandardMaterial({map:coverMap,roughness:.80,metalness:.12}));
  cover.rotation.x=-Math.PI/2;cover.position.fromArray(point(12.35,sill+.004,5.9));parent.add(cover);
  const seat=wall(pierPoint(seatSite),pierPoint([seatSite[0],seatSite[1]+1]));
  for(const u of [-1.03,1.03])seat.box(m.shed,u-.17,u+.17,sill,.40,-.27,.27);
  for(let i=0;i<6;i++)seat.box(bronze,-1.39,1.39,.40,.47,-.28+i*.096,-.194+i*.096);
  // Galvanized circular bicycle stands sit just off the shaded side of the portal.
  for(const d of rackDepths){
    const radius=.48;
    for(let i=0;i<24;i++){
      const arc=k=>point(-1.28+radius*Math.cos(k*Math.PI/12),.58+radius*Math.sin(k*Math.PI/12),d);
      beam(batch,m.trim,arc(i),arc(i+1),.038);
    }
    for(const dx of [-.17,.17])face.box(m.trim,-1.30+dx,-1.26+dx,sill,.17,d-.024,d+.024);
  }
}
