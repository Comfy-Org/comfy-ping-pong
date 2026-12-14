// © OpenStreetMap contributors (ODbL), pier 23605173 and approach 91911713.
// ROMA's Pier 14 photographs show the curved steel guard, articulated concrete
// paving and stainless swivel seats. Vertical dimensions and chair headings are estimates.
import * as THREE from 'three';

const deckY = .10;
const outline = [
  [-138,-206.1],[-137.1,-213],[-130,-212.6],[-98.8,-398.6],[-100.3,-402],
  [-100.1,-404.4],[-98.5,-406.8],[-95.7,-407.9],[-92.5,-406.7],[-91.1,-405.1],
  [-90.5,-402.5],[-91.3,-400.1],[-93.9,-398],[-125.7,-206.1],
];
// Round the mapped head without smoothing the two square shoulders of the shaft.
const head = new THREE.SplineCurve(outline.slice(3,13).map(([x,z])=>new THREE.Vector2(x,z)));
const headPoints = head.getPoints(32).map(p=>[p.x,p.y]);
const deck = [...outline.slice(0,3),...headPoints,outline.at(-1)];
// The bulkhead jogs outward here. The footway and pier meet halfway along the apron.
export const apronEdge = [[-310,-219.5],[-251.3,-217.7],[-191.5,-214.8],[-181.7,-214.5],
  [-179.8,-214.2],[-177.6,-213.8],deck[1]];
const plaza = [[-310,-188],...apronEdge,deck[0],[-138.3,-196.2],[-138.5,-188]];
const seats = [
  // Use the mapped stations along the deck, set back from the rail as in the photos.
  ...[[-335.3,-1.7],[-348,-1.2],[-359.4,-1.68],[-370,-1.1]].map(([z,angle]) =>
    [crossSection(z)[1]-.73,z,angle]),
  [-98.8,-402.8,.9],[-97,-405.6,1.7],[-94.1,-405.7,-2.4],[-92.3,-403.2,-1.6],
];
const bin = [crossSection(-393.9)[1]-.6,-393.9];
const PIER_ZONE = {id:'pier14', name:'Pier 14'};

function crossSection(z) {
  const intersections=[];
  for(let i=0;i<deck.length;i++) {
    const [x0,z0]=deck[i], [x1,z1]=deck[(i+1)%deck.length];
    if ((z0>z)!==(z1>z)) intersections.push(x0+(z-z0)*(x1-x0)/(z1-z0));
  }
  return [Math.min(...intersections),Math.max(...intersections)];
}

export function pierZone(x,z) {
  if(z>=-206.1 || z<=-407.9 || x < -138 || x > -90.5) return null;
  const [left,right]=crossSection(z);
  return x>=left && x<=right ? PIER_ZONE : null;
}

export function allowPierWalk(extend,colliders) {
  extend(-207.8,-138.8,-212.5,-189);
  extend(-140,-127,-211.8,-207);
  // Fit strips to both ends of each slice so a diagonal railing never cuts
  // across a walkable corner. Leave clearance for the player's shoulders.
  for(let z=-407.4;z< -206.11;){
    const next=Math.min(-206.11,z+(z< -397 || z> -215 ? .5 : 3));
    const [a,b]=crossSection(z), [c,d]=crossSection(next);
    const left=Math.max(a,c)+.37, right=Math.min(b,d)-.37;
    if(left<right)extend(left,right,z,next+.001);
    z=next;
  }
  for(const [x,z] of [...seats,bin]){
    colliders.push({minX:x-.28,maxX:x+.28,minZ:z-.28,maxZ:z+.28});
  }
}

function deckFinish() {
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=256;
  const ctx=canvas.getContext('2d');
  const pixels=ctx.createImageData(256,256);
  let seed=23605173;
  for(let y=0;y<256;y++)for(let x=0;x<256;x++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const offset=(y*256+x)*4;
    const course=Math.floor(y/64),col=Math.floor((x+64*(course%2))/128);
    const light=174+((col+course)%3)*3+(seed/4294967296-.5)*26;
    const joint=y%64===0 || (x+course%2*64)%128===0 ? .83 : 1;
    pixels.data[offset]=light*joint;
    pixels.data[offset+1]=(light-6)*joint;
    pixels.data[offset+2]=(light-13)*joint;
    pixels.data[offset+3]=255;
  }
  ctx.putImageData(pixels,0,0);
  const map=new THREE.CanvasTexture(canvas);
  map.wrapS=map.wrapT=THREE.RepeatWrapping;
  map.colorSpace=THREE.SRGBColorSpace;
  map.repeat.setScalar(.33);
  map.rotation=Math.atan2(.165,1);
  const mat=new THREE.MeshStandardMaterial({map,roughness:.88,side:THREE.DoubleSide});
  mat.userData.groundTiling=true;
  return mat;
}

// Lathed parts share the pier's surface batch with the railing and furniture.
function turned(batch,mat,x,z,profile,sides=16) {
  const point=(i,[y,r])=>[x+r*Math.cos(i*2*Math.PI/sides),y,z+r*Math.sin(i*2*Math.PI/sides)];
  for(let j=1;j<profile.length;j++) for(let i=0;i<sides;i++) {
    batch.quad(mat,point(i,profile[j-1]),point(i,profile[j]),point(i+1,profile[j]),point(i+1,profile[j-1]));
  }
}

function swivelChair(batch,metal,x,z,heading) {
  turned(batch,metal,x,z,[[deckY,.20],[.14,.20],[.16,.13],[.63,.088],[.66,.19]]);
  // Rolled stainless shell, shallow saddle and a curved back on a single spindle.
  const profile=[[-.29,.87],[-.245,.72],[-.16,.62],[.04,.58],[.22,.60],[.29,.63]];
  const point=(depth,height,t)=> {
    const side=.29*t, recession=depth+.072*t*t;
    return [x+side*Math.cos(heading)+recession*Math.sin(heading),height+.07*t*t,
      z-side*Math.sin(heading)+recession*Math.cos(heading)];
  };
  for(let j=1;j<profile.length;j++)for(let i=0;i<10;i++){
    const a=i/5-1,b=(i+1)/5-1;
    batch.quad(metal,point(...profile[j-1],a),point(...profile[j],a),point(...profile[j],b),point(...profile[j-1],b));
  }
}

export function buildPier14(batch,ground,wall,materials) {
  const {frame,concrete,dark}=materials;
  const paving=deckFinish();
  const steel=new THREE.MeshStandardMaterial({color:'#b7b9b6',metalness:.28,roughness:.4,side:THREE.DoubleSide});
  ground.floor(paving,plaza,.043);
  ground.floor(paving,deck,deckY);
  // The first segment is the opening onto the apron. The rail flares at the
  // top, carried by bent supports independently of the under-deck breakwater.
  for(let i=1;i<deck.length;i++) {
    const w=wall(deck[i],deck[(i+1)%deck.length]);
    w.box(concrete,0,w.length,-.40,deckY,-.02,.10);
    if(w.length>50)w.panel(dark,0,w.length,-2.6,-.39,.34);
    const radial=y=>.18-.44*Math.pow((y-deckY)/1.09,1.6);
    for(let j=0;j<9;j++){
      const y=deckY+.15+j*.116, d=radial(y);
      const r=j===8?.030:.013;
      w.box(steel,0,w.length,y-r,y+r,d-r,d+r);
    }
    const inHead=i>=3 && i<3+headPoints.length-1;
    const count=inHead ? (i%2===1 ? 1 : 0) : Math.ceil(w.length/1.78);
    for(let j=0;j<count;j++){
      const u=j*w.length/count;
      for(let k=0;k<3;k++){
        const y=deckY+k*.36, top=y+.36;
        const d=radial(y),e=radial(top),r=.025;
        batch.quad(frame,w.point(u,y,d-r),w.point(u,top,e-r),w.point(u,top,e+r),w.point(u,y,d+r));
        batch.quad(frame,w.point(u,y,d),w.point(u+.048,y,d),w.point(u+.048,top,e),w.point(u,top,e));
      }
    }
  }
  for(const [x,z] of [[-98.5,-403.8],[-92.9,-403.0],[-96.5,-400.1]]){
    turned(batch,dark,x,z,[[-2.75,.22],[-.39,.22]]);
  }
  for(const [x,z,a] of seats)swivelChair(batch,steel,x,z,a);
  turned(batch,dark,...bin,[[deckY,.23],[.16,.28],[.93,.27],[.96,.31],[1.01,.31],[1.01,.15]]);
}
