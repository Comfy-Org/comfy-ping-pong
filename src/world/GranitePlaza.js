// WETA Plaza. © OpenStreetMap contributors, ODbL: public surface 979811996,
// stair flights 979811988–991, Herb Caen Way 162324916. Riser heights and
// furniture dimensions are estimated from the Port and ROMA completion photos.
import * as THREE from 'three';
import { postalQuayEdge } from './AgricultureBuilding.js';
import { addGraniteBenchCollisions, buildGraniteBenches, shadeGraniteBenches } from './GranitePlazaBenches.js';
import { turned } from './WaterfrontFixtures.js';
import { allowFootprint } from './WalkableFootprint.js';

const survey=[[-251,-259.7],[-273,-263.4],[-277.4,-264.2],[-278,-261.2],[-279.1,-260.7],
  [-279.9,-259.8],[-281.4,-260.9],[-283.3,-261],[-285,-259.7],[-285.3,-258.2],
  [-284.9,-256.7],[-285.4,-255.4],[-285.5,-227.5],[-261.6,-226.1],[-261.3,-228.6],
  [-257.4,-228.2],[-253.1,-252.3],[-252.4,-252.2]];
// Round the shallow scallops of the planted edge between its surveyed tangent points.
const arc=survey.slice(2,12).flatMap(([x,z],i,pts)=>{
  if(i===0 || i===pts.length-1)return [[x,z]];
  const [a,b]=pts[i-1], [c,d]=pts[i+1];
  return [.0,.25,.5,.75].map(t=>[
    x+.5*((a-x)*(1-t)**2+(c-x)*t*t),
    z+.5*((b-z)*(1-t)**2+(d-z)*t*t)
  ]);
});
const upper=[...survey.slice(0,2),...arc,...survey.slice(12)];
const aprons=[
  [[-294.8,-218],[-254,-215.8],[-254,-224.5],[-285.8,-226.6],[-285.3,-256],[-294.8,-257.5]],
  [[-295.1,-208.5],[-254.2,-201.4],[-254,-219],[-295,-221.2]],
];
const sidewalk=[[-203,-194.8],[-214.7,-196.4],[-227.7,-198.4],[-258.5,-203.3],[-267.3,-204.4],[-281.9,-206.2],[-294.6,-207.7]];
const fronts=[
  {a:[-285.5,-227.5],b:[-261.6,-226.1],flights:[3.95,19.55]},
  {a:[-285.4,-255.4],b:[-285.5,-227.5],flights:[8.5,24.0]},
];
const stairDepth=6, streetHeight=.055;
export const PLAZA_HEIGHT=1.42;

function stairPoint(front,u,d){
  const dx=front.b[0]-front.a[0],dz=front.b[1]-front.a[1],len=Math.hypot(dx,dz);
  return [front.a[0]+(dx*u-dz*d)/len,front.a[1]+(dz*u+dx*d)/len];
}

export function allowPlazaWalk(extend,colliders){
  for(const p of [upper,...aprons])allowFootprint(p,extend);
  for(let i=1;i<sidewalk.length;i++){
    const [x,z]=sidewalk[i-1],[u,v]=sidewalk[i],n=Math.ceil(Math.hypot(u-x,v-z)/2.2);
    for(let j=0;j<=n;j++)extend(x+(u-x)*j/n-1.5,x+(u-x)*j/n+1.5,z+(v-z)*j/n-1.5,z+(v-z)*j/n+1.5);
  }
  for(const f of fronts)for(const pos of f.flights){
    allowFootprint([[-1,-1.2],[1,-1.2],[1,7],[-1,7]].map(([u,d])=>stairPoint(f,pos+u,d)),extend,.05);
  }
  // The plaza paving runs continuously into the promenade along this edge.
  const seamStart=survey[0], seamEnd=survey[2];
  const seam=stairPoint.bind(null,{a:seamStart,b:seamEnd});
  const length=Math.hypot(seamEnd[0]-seamStart[0],seamEnd[1]-seamStart[1]);
  allowFootprint([seam(.45,-1),seam(length-.45,-1),seam(length-.45,1),seam(.45,1)],extend,0);
  addGraniteBenchCollisions(colliders);
}

function plazaStone(solid){
  const c=document.createElement('canvas');c.width=c.height=1024;
  const g=c.getContext('2d'),pixels=g.createImageData(1024,1024);
  // An original schematic of the estuary interrupts the light and dark granite courses.
  g.beginPath();
  const water=[[.18,.87],[.22,.78],[.28,.73],[.34,.60],[.35,.54],[.32,.50],[.36,.49],[.38,.42],[.43,.39],[.42,.32],[.38,.29],[.39,.23],[.45,.20],[.52,.21],[.55,.25],[.63,.25],[.68,.22],[.75,.22],[.82,.17],[.79,.22],[.75,.25],[.68,.26],[.64,.30],[.57,.28],[.54,.30],[.51,.33],[.49,.40],[.46,.46],[.47,.53],[.48,.59],[.45,.65],[.40,.68],[.36,.75],[.30,.79],[.25,.86]];
  water.forEach(([x,y],i)=>i?g.lineTo(x*1024,y*1024):g.moveTo(x*1024,y*1024));g.closePath();g.fill();
  const mask=g.getImageData(0,0,1024,1024).data;
  let seed=979811996;
  for(let y=0;y<1024;y++)for(let x=0;x<1024;x++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const p=(y*1024+x)*4, across=y+x*.165;
    const band=Math.floor(across/19), tile=Math.floor((x+(band%2)*25)/50);
    const light=(band%2?188:211)-(mask[p+3]?31:0)+((tile*13+band*7)%5)-2;
    const color=light+(seed/4294967296-.5)*21-(across%19<.65 || (x+(band%2)*25)%50===0?22:0);
    pixels.data[p]=color;pixels.data[p+1]=color;pixels.data[p+2]=color-1;pixels.data[p+3]=255;
  }
  g.putImageData(pixels,0,0);
  shadeGraniteBenches(g);
  const map=new THREE.CanvasTexture(c);map.colorSpace=THREE.SRGBColorSpace;
  // SurfaceBatch lays ground UVs out as (world x, -world z).
  map.repeat.set(1/41,1/42);map.offset.set(290/41,-225/42);map.anisotropy=4;
  const mat=solid('#ffffff');mat.map=map;mat.userData.groundTiling=true;return mat;
}

export function buildGranitePlaza(batch,ground,wall,solid,paving,parent){
  const stripe=plazaStone(solid),granite=solid('#999a99'),vertical=solid('#63686a');
  const metal=solid('#979c99',.38),soil=solid('#76756a');
  const greens=['#658144','#788e47','#57795c','#829a62'].map(c=>solid(c));
  // Meet the Pier 14 apron at the actual corner of the postal building quay.
  ground.floor(paving,[[-291.2,-266.6],[-294.8,-256],[-294.8,-217.7],[-254,-215.8],...postalQuayEdge,[-246.3,-258.2]],.039);
  for(const [i,apron] of aprons.entries())ground.floor(paving,apron,streetHeight-.004*i);
  ground.strip(paving,sidewalk,4.7,streetHeight+.004);
  // NoeHill's view north shows twin pale courses around a darker inset.
  // Keep the inlay on the mapped Herb Caen Way centreline. Widths estimated.
  const edgeStone=paving.clone();
  edgeStone.color.setRGB(1.53,1.51,1.37);
  batch.strip(edgeStone,sidewalk,.96,streetHeight+.009);
  batch.strip(granite,sidewalk,.18,streetHeight+.013);
  ground.floor(stripe,upper,PLAZA_HEIGHT);
  for(let i=13;i<survey.length;i++){
    const w=wall(survey[i],survey[(i+1)%survey.length]);
    w.panel(granite,0,w.length,streetHeight-.03,PLAZA_HEIGHT);
  }
  for(const f of fronts){
    const w=wall(f.a,f.b),breaks=[0,...f.flights.flatMap(u=>[u-1.28,u+1.28]),w.length];
    for(let i=1;i<breaks.length;i++){
      const a=breaks[i-1],b=breaks[i],flight=i%2===0,count=flight?9:3;
      for(let j=0;j<count;j++){
        const near=j*stairDepth/count,far=(j+1)*stairDepth/count;
        const y=streetHeight+(PLAZA_HEIGHT-streetHeight)*(1-j/count);
        ground.floor(granite,[[a,near],[b,near],[b,far],[a,far]].map(([u,d])=>stairPoint(f,u,d)),y);
        const face=wall(stairPoint(f,a,far),stairPoint(f,b,far));
        face.panel(vertical,0,face.length,y-(PLAZA_HEIGHT-streetHeight)/count,y);
      }
      if(flight)for(const u of [a+.08,b-.08]){
        for(const d of [.2,2.95,5.75]){
          const h=PLAZA_HEIGHT-(PLAZA_HEIGHT-streetHeight)*d/stairDepth;
          w.box(metal,u-.024,u+.024,h,h+.95,d-.028,d+.028);
        }
        const h=PLAZA_HEIGHT+.95,k=streetHeight+.95;
        batch.quad(metal,w.point(u-.027,h,0),w.point(u+.027,h,0),w.point(u+.027,k,6),w.point(u-.027,k,6));
        batch.quad(metal,w.point(u,h,0),w.point(u,h-.05,0),w.point(u,k-.05,6),w.point(u,k,6));
      }
    }
  }
  // Wrap the tiered corner between the two banks of seating.
  const corner=fronts[0].a;
  for(let j=0;j<3;j++){
    const d=j*2,e=d+2,h=PLAZA_HEIGHT-j*(PLAZA_HEIGHT-streetHeight)/3;
    const pts=[stairPoint(fronts[0],0,d),[corner[0]-d,corner[1]+d],stairPoint(fronts[1],27.9,d),
      stairPoint(fronts[1],27.9,e),[corner[0]-e,corner[1]+e],stairPoint(fronts[0],0,e)];
    batch.floor(granite,pts,h);
  }
  buildGraniteBenches(batch,parent,solid,PLAZA_HEIGHT);
  const inlet=arc;
  const bed=[...inlet,[-291.2,-255.4],[-291.2,-266.6],[-277.4,-264.3]];
  batch.floor(soil,bed,PLAZA_HEIGHT-.15);
  for(let i=1;i<inlet.length;i++){
    const w=wall(inlet[i-1],inlet[i]);w.panel(vertical,0,w.length,PLAZA_HEIGHT-.3,PLAZA_HEIGHT);
  }
  // Rounded ballast, low grasses and agave rosettes share the same clipped bed.
  let seed=13577;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const boundary=bed.map(([x,z])=>new THREE.Vector2(x,z));
  const rock=['#a6aaa3','#8a918b','#b8b8ad'].map(c=>solid(c));
  for(let i=0;i<440;i++){
    const x=-291.1+random()*13.5,z=-266.4+random()*10.7;
    let inside=false;
    for(let j=0,k=boundary.length-1;j<boundary.length;k=j++){
      const a=boundary[j],b=boundary[k];
      if((a.y>z)!==(b.y>z) && x<a.x+(z-a.y)*(b.x-a.x)/(b.y-a.y))inside=!inside;
    }
    if(!inside)continue;
    const y=PLAZA_HEIGHT-.15,r=.06+.11*random();
    if(i%4){
      turned(batch,rock[i%rock.length],x,z,[[y,r*.9],[y+r*.38,r],[y+r*.68,.006]],6);
    }else{
      for(let j=0;j<10;j++){
        const a=random()*Math.PI*2, dx=Math.cos(a),dz=Math.sin(a),h=.2+random()*.23;
        batch.triangle(greens[j%greens.length],[x+dz*.025,y,z-dx*.025],[x-dz*.025,y,z+dx*.025],
          [x+dx*.18,y+h,z+dz*.18]);
      }
    }
  }
  for(let row=0;row<4;row++)for(let col=0;col<8;col++){
    const x=-290+col*1.37+(row%2)*.39+.18*Math.sin(row*5+col*11),z=-264.4+row*1.15+.22*Math.cos(col*7);
    if(z< -266.6+(x+291.2)*.174 || (z> -262 && x> -284))continue;
    for(let leaf=0;leaf<12;leaf++){
      const a=leaf*2.4+row+col,r=.38+.15*Math.sin(a),dx=Math.cos(a),dz=Math.sin(a);
      const y=PLAZA_HEIGHT-.14;
      const base=[x,y,z],tip=[x+r*dx,y+.18+.29*((leaf%3)/2)+r*.16,z+r*dz];
      batch.quad(greens[(leaf+col)%4],base,[x+.17*dx+.090*dz,y+.11,z+.17*dz-.090*dx],tip,
        [x+.17*dx-.090*dz,y+.11,z+.17*dz+.090*dx]);
    }
  }
}
