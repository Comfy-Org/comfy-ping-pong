// Stage position from OSM node 11390824776. Dimensions of the apron,
// proscenium and benches are estimates from the Pier 39 performance photos.
import * as THREE from 'three';
import {beam, finishPierTimber, turned} from './WaterfrontFixtures.js';
import {facadeLettering} from './FacadeLettering.js';
import {printedDisplay} from './ShopFixtures.js';

const back = 103.78, lip = 109.68, middle = 23.21, halfWidth = 2.96;
const benchRows = [113.45, 115.36, 117.27];
const benchCenters = [middle-2.05, middle+2.05];
const stagePlan = [
  [back, middle-halfWidth], [lip-.38, middle-halfWidth],
  [lip, middle-halfWidth+.39], [lip, middle+halfWidth-.39],
  [lip-.38, middle+halfWidth], [back, middle+halfWidth],
];

export function addStageObstacles(block, blockPolygon) {
  blockPolygon('Bay End Stage apron', stagePlan);
  for (const side of [-1, 1]) {
    const outer = middle+side*halfWidth;
    block('Bay End Stage side steps', lip-2.1, Math.min(outer,outer+side*.48),
      lip-1.04, Math.max(outer,outer+side*.48));
  }
  for (const u of benchRows) for (const d of benchCenters)
    block('Bay End Stage bench', u-.23, d-1.22, u+.24, d+1.22);
}

function paintedWing() {
  const canvas = document.createElement('canvas');
  canvas.width=256; canvas.height=256;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#f3d884';ctx.fillRect(0,0,256,256);
  ctx.strokeStyle='#ae771e';ctx.lineWidth=3;ctx.strokeRect(9,9,238,238);
  ctx.strokeStyle='#fff0ae';ctx.strokeRect(14,14,228,228);
  for(const x of [-1,1]) for(const y of [-1,1]){
    ctx.save();ctx.translate(128,128);ctx.scale(x,y);
    ctx.beginPath();ctx.moveTo(5,8);ctx.bezierCurveTo(45,40,5,78,57,91);
    ctx.bezierCurveTo(93,98,98,64,80,64);ctx.bezierCurveTo(64,64,73,80,82,76);
    ctx.strokeStyle='#c39943';ctx.lineWidth=4;ctx.stroke();
    ctx.beginPath();ctx.moveTo(14,25);ctx.quadraticCurveTo(69,27,67,60);
    ctx.quadraticCurveTo(57,41,39,42);ctx.quadraticCurveTo(21,40,14,25);ctx.fillStyle='#c39943';ctx.fill();
    ctx.restore();
  }
  return canvas;
}

// Painted front and side fascia from the performance-court photograph.
function stageMarquee(){
  const canvas=document.createElement('canvas');
  canvas.width=1024;canvas.height=192;
  const ctx=canvas.getContext('2d');
  ctx.translate(12,3);ctx.scale(1000/1024,186/192);
  const outline=new Path2D();
  outline.moveTo(8,159);outline.lineTo(8,72);
  outline.bezierCurveTo(94,96,111,37,170,62);
  outline.bezierCurveTo(262,89,298,35,397,54);
  outline.quadraticCurveTo(512,-27,627,54);
  outline.bezierCurveTo(726,35,762,89,854,62);
  outline.bezierCurveTo(913,37,930,96,1016,72);
  outline.lineTo(1016,159);outline.closePath();
  ctx.fillStyle='#e9af3b';ctx.fill(outline);
  ctx.lineWidth=7;ctx.strokeStyle='#a52720';ctx.stroke(outline);
  ctx.strokeStyle='#f7da81';ctx.lineWidth=2;ctx.stroke(outline);
  function plaque(x,y,w,h,text,font){
    ctx.beginPath();ctx.roundRect(x,y,w,h,h/2);
    ctx.fillStyle='#f4e4bd';ctx.fill();
    ctx.strokeStyle='#913329';ctx.lineWidth=4;ctx.stroke();
    ctx.fillStyle='#26303d';ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.font=font;ctx.fillText(text,x+w/2,y+h/2+2,w-18);
  }
  plaque(202,41,620,76,'CRYSTAL GEYSER','bold 62px Georgia');
  plaque(307,116,410,45,'ALPINE SPRING WATER','bold 28px Georgia');
  for(const x of [25,999])for(const y of [90,142]){
    ctx.fillStyle='#ad3b27';ctx.beginPath();ctx.arc(x,y,7,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#fff2c6';ctx.beginPath();ctx.arc(x,y,4,0,Math.PI*2);ctx.fill();
  }
  return canvas;
}

// Each striped panel terminates at the square eave. The intermediate rings
// pull the canvas inward as it rises toward the red ball at the peak.
function pavilionRoof(batch,frame,materials,u,d,run,span,eave,rise){
  const {white,blue,red}=materials;
  const rings=[[1,0],[.70,.22],[.39,.49],[.15,.80],[.055,1]];
  const corners=[[-1,-1],[1,-1],[1,1],[-1,1]];
  for(let side=0;side<4;side++){
    const [x,z]=corners[side],[ex,ez]=corners[(side+1)%4];
    const count=side%2===0 ? 6 : 10;
    const pt=(t,r,h)=>frame.point(u+run*r*(x+t*(ex-x)),h,d+span*r*(z+t*(ez-z)));
    for(let i=0;i<count;i++){
      const a=i/count,b=(i+1)/count,cloth=i%2 ? blue : white;
      for(let j=1;j<rings.length;j++){
        const [r0,h0]=rings[j-1],[r1,h1]=rings[j];
        batch.quad(cloth,pt(a,r0,eave+rise*h0),pt(b,r0,eave+rise*h0),
          pt(b,r1,eave+rise*h1),pt(a,r1,eave+rise*h1));
      }
      for(let j=0;j<6;j++){
        const low=t=>eave-.13-.14*Math.sin(Math.PI*t/6);
        const l=a+(b-a)*j/6,r=a+(b-a)*(j+1)/6;
        batch.quad(cloth,pt(l,1,eave),pt(r,1,eave),pt(r,1,low(j+1)),pt(l,1,low(j)));
      }
    }
  }
  const [cx,top,cz]=frame.point(u,eave+rise,d);
  turned(batch,white,cx,cz,[[top-.02,.135],[top+.17,.035]],12);
  turned(batch,red,cx,cz,[[top+.14,.033],[top+.19,.095],[top+.27,.104],[top+.33,.067],[top+.35,0]],12);
}

// The two drops hang from gathered heads. Their folds spread out near the
// deck and the downstage leaf laps slightly over the other at the center.
function stageCurtain(parent, front) {
  const positions = [], colors = [], indices = [];
  const columns = 96, rows = 6;
  for (const side of [-1, 1]) {
    const base = positions.length / 3;
    for (let row = 0; row <= rows; row++) {
      const height = row / rows;
      for (let col = 0; col <= columns; col++) {
        const t = col / columns;
        const phase = t * Math.PI * 18 + .56 * Math.sin(t * 13 + side)
          + (1 - height) * .48 * Math.sin(t * 19 + side);
        const fold = Math.cos(phase);
        const fullness = (.072 + .021 * Math.sin(t * 11 + side)) * (1.21 - .31 * height);
        const u = back + .28 + fullness * fold + (side === 1 ? .075 : 0);
        const d = middle + side * (t * (halfWidth + .035) - .045);
        const hem = .592 + .018 * fold + .009 * Math.sin(phase * .53);
        positions.push(...front.point(u, hem + (3.63 - hem) * height, d));
        const depth = .78 + .19 * fold - .10 * height ** 4;
        colors.push(depth, depth, depth);
        if (row && col) {
          const i = base + row * (columns + 1) + col;
          const a = i - columns - 2, b = a + 1;
          if (side === 1) indices.push(a,b,i,a,i,i-1);
          else indices.push(a,i,b,a,i-1,i);
        }
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const drape = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({
    color: 0xa52a3b, roughness: .94, emissive: 0x310b12,
    vertexColors: true, side: THREE.DoubleSide,
  }));
  drape.name = 'Bay End Stage velvet drops';
  drape.receiveShadow = true;
  parent.add(drape);
}

// UVs on the pier are world (x,-z). Rotate about the world origin so the
// boards and their fixings remain a consistent size across irregular panels.
export function stageDeckMaterial(decking, point, along, across, tint) {
  const start = point(0,0), end = point(along,across);
  const boards = decking.map.clone();
  boards.rotation = Math.atan2(start[1]-end[1],end[0]-start[0]);
  boards.repeat.set(1/5.4,1/2.1);
  const material = decking.clone();
  material.map = boards;
  material.color.set(tint);
  material.emissiveMap = boards;
  material.emissive.set('#adaaa4');
  material.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      float course = floor(vMapUv.y * 12.0);
      float patina = fract(sin(mod(course, 997.0) * 7.173) * 2789.31);
      diffuseColor.rgb *= mix(vec3(.72,.58,.45), vec3(1.18,1.19,1.18), patina);`);
  };
  return material;
}

export function buildBayEndStage(batch,parent,front,wall,solid,point,decking){
  const paint=(color,metal=0)=>{
    const m=solid(color,metal);m.emissive.copy(m.color).multiplyScalar(.38);return m;
  };
  const gold=paint('#da9b27'),cream=paint('#f6dc83'),red=paint('#bd372e');
  const white=paint('#fff0d9'),blue=paint('#379fc1'),wood=paint('#996e4a');
  const iron=paint('#3c4847',.25);
  const box=(m,a,b,y0,y1,d0,d1)=>front.box(m,a,b,y0,y1,d0,d1);
  const p=(u,y,d)=>front.point(u,y,d);
  const faceAt=(u,d0,d1)=>wall(point(u,d1),point(u,d0));
  const stageBoards = stageDeckMaterial(decking,point,0,1,'#dfc3a3');
  batch.floor(stageBoards,stagePlan.map(([u,d])=>point(u,d)),.56);
  for(let k=0;k<stagePlan.length;k++){
    const f=wall(point(...stagePlan[k]),point(...stagePlan[(k+1)%stagePlan.length]));
    f.box(gold,0,f.length,.09,.56,-.02,.02);
    f.box(red,0,f.length,.14,.19,-.027,.027);
    f.box(red,0,f.length,.46,.50,-.027,.027);
  }
  // Short inset panels continue around the clipped corners of the apron.
  const scrollwork=printedDisplay(parent,paintedWing(),1,1,'Stage wing and apron scrollwork');
  const apron=faceAt(lip,middle-halfWidth+.39,middle+halfWidth-.39);
  const plaqueWidth=apron.length*.63, margin=(apron.length-plaqueWidth)/2;
  for(const x of [.045,margin+plaqueWidth+.035]){
    apron.box(red,x,x+margin-.08,.155,.482,-.024,.036);
    scrollwork.add(apron,x+.023,.179,.039,margin-.126,.279,0);
  }
  apron.box(red,margin,margin+plaqueWidth,.155,.482,-.026,.036);
  apron.box(cream,margin+.036,margin+plaqueWidth-.036,.184,.455,-.026,.040);
  facadeLettering(parent,apron,'CENTER STAGE',apron.length/2,.32,.044,plaqueWidth-.27,.23,'#253546','Georgia, serif');
  for(const corner of [1,3]){
    const side=wall(point(...stagePlan[corner+1]),point(...stagePlan[corner]));
    scrollwork.add(side,.027,.187,.039,side.length-.054,.263,0);
  }
  for(const side of [-1,1]){
    const d=middle+side*(halfWidth-.17);
    box(gold,back,back+2.77,.56,2.63,d-.11,d+.11);
    const outside=d+side*.115,inside=d-side*.115;
    for(const depth of [outside,inside]){
      const ends=side*Math.sign(depth-d)>0 ? [back,back+2.77] : [back+2.77,back];
      const f=wall(point(ends[0],depth),point(ends[1],depth));
      scrollwork.add(f,.11,.65,.002,2.55,1.83,0);
      // Stepped red and gilt picture frames project past the painted infill.
      for (const [inset, width, reach, finish] of [[.065,.054,.039,red],[.119,.028,.055,cream]]) {
        const left = inset, right = f.length - inset;
        const bottom = .59 + inset, top = 2.58 - inset;
        for (const y of [bottom, top-width]) f.box(finish,left,right,y,y+width,.003,reach);
        for (const x of [left,right-width]) f.box(finish,x,x+width,bottom+width,top-width,.003,reach);
      }
    }
    for(const h of [.61,2.48])box(red,back,back+2.78,h,h+.047,d-.12,d+.12);
    for(const u of [back+.10,back+2.71]){
      box(cream,u-.083,u+.083,.56,2.63,d-.14,d+.14);
      box(red,u-.11,u+.11,2.60,2.68,d-.16,d+.16);
    }
    for(const [reach,h] of [[.48,.23],[.26,.39]]){
      const edge=middle+side*halfWidth;
      box(wood,lip-2.1,lip-1.04,.088,h,Math.min(edge,edge+side*reach),Math.max(edge,edge+side*reach));
    }
    box(red,back+.12,back+.32,.56,3.59,d-.11,d+.11);
  }
  scrollwork.finish();
  stageCurtain(parent, front);
  // Relative peak heights and offsets are estimated from the audience view.
  const roofPaint={white,blue,red};
  const mainU=back+1.42,mainD=middle-.74;
  pavilionRoof(batch,front,roofPaint,back+.62,middle+2.05,1.08,1.20,3.59,1.20);
  pavilionRoof(batch,front,roofPaint,mainU,mainD,1.46,2.18,3.69,1.91);

  const fascia=printedDisplay(parent,stageMarquee(),1,1,'Painted stage marquee',.43);
  const forward=mainU+1.46;
  const faces=[faceAt(forward,mainD-2.18,mainD+2.18),
    wall(point(forward,mainD-2.18),point(mainU-1.46,mainD-2.18)),
    wall(point(mainU-1.46,mainD+2.18),point(forward,mainD+2.18))];
  for(const face of faces){
    face.box(red,0,face.length,3.63,3.73,-.025,.025);
    fascia.add(face,0,3.60,.032,face.length,.60,0);
  }
  fascia.finish();
  for(const side of [-1,1]){
    const d=middle+side*(halfWidth-.17);
    const [cx,cz]=point(back+2.71,d);
    box(gold,back+2.54,back+2.88,2.68,2.74,d-.18,d+.18);
    turned(batch,red,cx,cz,[[2.74,.058],[2.79,.102],[2.88,.097],[2.94,0]],12);
  }

  const slats = ['#815b40','#725340','#946f53'].map(color => paint(color));
  finishPierTimber(faceAt(lip,middle-1,middle+1),...slats);
  for(const u of benchRows) for(const d of benchCenters){
    for(const offset of [-.77,.77]){
      box(iron,u-.17,u-.10,.09,.53,d+offset-.032,d+offset+.032);
      beam(batch,iron,p(u+.14,.09,d+offset),p(u+.25,.96,d+offset),.055);
    }
    for(let j=0;j<4;j++)box(slats[j%slats.length],u-.23+j*.111,u-.13+j*.111,.49,.54,d-1.22,d+1.22);
    for(let j=0;j<3;j++)box(slats[j],u+.17+j*.014,u+.22+j*.014,.65+j*.102,.735+j*.102,d-1.22,d+1.22);
  }
}
