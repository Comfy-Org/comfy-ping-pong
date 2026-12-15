// Stage position from OSM node 11390824776. Dimensions of the apron,
// proscenium and benches are estimates from the Pier 39 performance photos.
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
  const iron=paint('#3c4847',.25),curtain=paint('#922430'),shadow=paint('#611927');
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
  const label=(frame,text,x,y,d,w,h)=>facadeLettering(parent,frame,text,x,y,d,w,h,'#253546','Georgia, serif');
  const apron=faceAt(lip,middle-halfWidth+.39,middle+halfWidth-.39);
  apron.box(cream,.1,apron.length-.1,.20,.45,-.029,.03);
  label(apron,'CENTER STAGE',apron.length/2,.325,.034,3.28,.22);
  const wings=printedDisplay(parent,paintedWing(),1,1,'Bay End Stage painted wing panels');
  for(const side of [-1,1]){
    const d=middle+side*(halfWidth-.17);
    box(gold,back,back+2.77,.56,2.63,d-.11,d+.11);
    const outside=d+side*.115,inside=d-side*.115;
    for(const depth of [outside,inside]){
      const ends=side*Math.sign(depth-d)>0 ? [back,back+2.77] : [back+2.77,back];
      const f=wall(point(ends[0],depth),point(ends[1],depth));
      wings.add(f,.11,.65,.002,2.55,1.83,0);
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
  wings.finish();
  // Serrated folds cast vertical highlights across the curtain.
  for(let i=0;i<48;i++){
    const d0=middle-halfWidth+i*2*halfWidth/48,d1=d0+2*halfWidth/48;
    const u0=back+.22+.085*(i%2),u1=back+.22+.085*((i+1)%2);
    batch.quad(i%2?curtain:shadow,p(u0,.57,d0),p(u1,.57,d1),p(u1,3.58,d1),p(u0,3.58,d0));
  }
  const canopyU=back+1.30;
  // The lobed fascia sits under a striped pavilion with a red ball finial.
  const edge=(t,r,h)=>p(canopyU+r*1.51*Math.cos(t),h,middle+r*3.14*Math.sin(t));
  for(let i=0;i<20;i++){
    const a=i*Math.PI/10,b=(i+1)*Math.PI/10,cloth=i%2?white:blue;
    for(const [r0,h0,r1,h1] of [[1,3.50,.64,3.83],[.64,3.83,.32,4.29],[.32,4.29,.025,4.98]])
      batch.quad(cloth,edge(a,r0,h0),edge(b,r0,h0),edge(b,r1,h1),edge(a,r1,h1));
    batch.quad(red,edge(a,1,3.35),edge(b,1,3.35),edge(b,1,3.51),edge(a,1,3.51));
    for(let j=0;j<6;j++){
      const t=a+(b-a)*j/6,v=a+(b-a)*(j+1)/6;
      batch.quad(cloth,edge(t,1,3.35),edge(v,1,3.35),edge(v,1,3.24-.14*Math.sin(Math.PI*(j+1)/6)),edge(t,1,3.24-.14*Math.sin(Math.PI*j/6)));
    }
  }
  const [cx,cz]=point(canopyU,middle);
  turned(batch,red,cx,cz,[[4.96,.05],[5.01,.087],[5.09,.085],[5.15,0]],12);
  const board=faceAt(canopyU+1.50,middle-1.66,middle+1.66);
  board.box(gold,0,board.length,3.41,3.85,-.06,.04);
  board.panel(cream,.06,board.length-.06,3.45,3.81,.042);
  label(board,'BAY END STAGE',board.length*.5,3.62,.045,2.85,.29);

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
