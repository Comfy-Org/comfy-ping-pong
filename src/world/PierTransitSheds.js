// Port of San Francisco floodproofing survey, fig. 27: precast walls, steel
// shutters on 44 ft centres. Heights, plate finishes and the three widened
// south openings are fitted to the south view. OSM way 43008440 fixes the apron.
import * as THREE from 'three';
import { pierPoint as xy } from './PierOne.js';
import { uprightReflection } from './WaterfrontReflections.js';

const eave=7.55, doorPitch=44*.3048;
const section=[[0,eave],[.255,8.12],[.255,9.30],[.5,9.79],[.745,9.30],[.745,8.12],[1,eave]];

export function pier19Reflections(){
  const from=xy([-729.98,33.43]),to=xy([-722.11,264.63]);
  return [uprightReflection(from,to,-2.2,.05,'#49483e'),
    uprightReflection(from,to,.05,eave,'#a6a491')];
}

export function pier23Reflections(){
  const north=xy([-864.99,266.19]),inshore=xy([-861.39,67.78]);
  return [uprightReflection(north,inshore,.05,eave,'#92948f'),
    uprightReflection(xy([-874.77,262.74]),xy([-872.26,55.12]),-2.2,.05,'#58574f')];
}

function tile(url,x,y){
  const map=new THREE.TextureLoader().load(url);
  map.wrapS=map.wrapT=THREE.RepeatWrapping;
  map.colorSpace=THREE.SRGBColorSpace;
  map.repeat.set(x,y);
  map.anisotropy=4;
  return map;
}

function freightSide(w,m,south,enlargedBays){
  const surface=(base,map)=>{
    const mat=base.clone();
    mat.map=mat.emissiveMap=map;
    mat.userData={wallTiling:true,wallBasis:[w.tx,w.tz]};
    return mat;
  };
  const cast=surface(m.cast,m.concreteMap),door=surface(m.door,m.doorMap),plate=surface(m.plate,m.plateMap);
  // Both elevations use the same stations measured back from the bay end.
  const patch=surface(m.patch,m.concreteMap);
  const stations=[];
  for(let d=6.3;d<w.length-3.6;d+=doorPitch)stations.push(south?w.length-d:d);
  stations.sort((a,b)=>a-b);
  let edge=0;
  stations.forEach((x,i)=>{
    const enlarged=enlargedBays.includes(i);
    const half=enlarged?3.16:2.32,head=enlarged?6.45:4.78;
    const left=x-half,right=x+half;
    const next=i+1===stations.length?w.length:(x+stations[i+1])*.5;
    w.box(cast,edge,left,.048,eave,-.27,0);
    w.box(cast,right,next,.048,eave,-.27,0);
    w.box(cast,left,right,head,eave,-.27,0);
    w.panel(m.jamb,left,right,.06,head,-.215);
    w.panel(door,left+.09,right-.09,.10,head-.09,-.20);
    w.box(m.steel,left-.09,right+.09,head-.05,head+.10,-.23,.055);
    if(south && i<4){
      for(const [a,b] of [[edge,left-.14],[right+.14,next]])
        w.panel(patch,a,b,.15,2.05,.012);
    }
    // Six separate steel sashes per bay. The taller doors interrupt this ribbon.
    for(let j=0;j<6;j++){
      const center=x+(j-2.5)*doorPitch/6,a=center-.84,b=center+.84;
      if(a<.05 || b>w.length-.05 || (enlarged && a<right+.10 && b>left-.10))continue;
      w.panel(m.jamb,a-.04,b+.04,5.22,6.37,.025);
      const covered=south && i>=3 && i<=13 && (i!==13 || j<2);
      w.panel(covered?plate:m.glass,a,b,5.27,6.32,.047);
      if(!covered){
        for(let k=1;k<4;k++){
          const bar=a+k*(b-a)/4;w.panel(m.steel,bar-.018,bar+.018,5.27,6.32,.074);
        }
        w.panel(m.steel,a,b,5.77,5.81,.075);
      }
    }
    edge=next;
  });
  w.box(m.cap,0,w.length,eave-.20,eave+.04,-.12,.13);
}

// Roof fractions run from the south eaves to the north eaves. The same
// section closes the gabled bay end and both sides of the continuous monitor.
function shedRoof(batch,wall,shed,m,nearCorners){
  const near=wall(...nearCorners.map(xy));
  const far=wall(xy(shed[2]),xy(shed[3]));
  const pt=(end,t,y)=>end.point(t*end.length,y,0);
  for(let i=1;i<section.length;i++){
    const [a,lo]=section[i-1],[b,hi]=section[i];
    const start=pt(near,a,lo),finish=pt(far,a,lo);
    if(a===b){
      const w=wall([start[0],start[2]],[finish[0],finish[2]]),face=a<.5?1:-1;
      const bottom=Math.min(lo,hi),top=Math.max(lo,hi);
      w.panel(m.glass,0,w.length,bottom,top);
      const n=Math.round(w.length/1.15);
      for(let j=0;j<n;j++){
        const x=j*w.length/n;w.panel(m.steel,x,x+.045,bottom,top,.045*face);
      }
      for(const y of [bottom,top-.1])w.box(m.cap,0,w.length,y,y+.1,-.08,.08);
      continue;
    }
    batch.quad(m.roof,start,finish,pt(far,b,hi),pt(near,b,hi));
    batch.quad(m.cast,pt(far,a,eave),pt(far,b,eave),pt(far,b,hi),pt(far,a,lo));
    batch.quad(m.cast,pt(near,a,eave),pt(near,b,eave),pt(near,b,hi),pt(near,a,lo));
  }
  far.box(m.cast,0,far.length,.052,eave,-.24,0);
  const mid=far.length/2;
  far.box(m.jamb,mid-3.0,mid+3.0,.055,5.95,0,.06);
  far.panel(m.endDoor,mid-2.89,mid+2.89,.10,5.84,.065);
  // Six cast piers rise just above the gabled parapet (district survey, section 7).
  for(const [t,h] of [[.012,eave],[.135,7.85],[.255,9.30],[.745,9.30],[.865,7.85],[.988,eave]]){
    const x=t*far.length;
    far.box(m.cap,x-.23,x+.23,.08,h+.15,-.08,.16);
    batch.triangle(m.cap,far.point(x-.23,h+.15,.16),far.point(x+.23,h+.15,.16),far.point(x,h+.44,.16));
  }
}

const rim19=[[-716.58,23.50],[-719.25,29.77],[-720.78,36.36],[-721.67,43.17],[-721.56,45.93],
    [-718.65,263.68],[-718.88,264.82],[-719.63,265.79],[-720.54,266.51],[-721.60,266.98],
    [-762.06,267.47],[-763.19,267.09],[-764.13,266.21],[-764.65,265.19],[-764.89,264.06],[-768.55,73.86]];
const rim23=[[-823.74,74.90],[-825.84,265.28],[-826.22,266.55],[-827.12,267.74],[-828.28,268.47],
  [-829.65,268.88],[-870.20,268.38],[-871.18,268.23],[-872.17,267.91],[-873.05,267.35],
  [-873.80,266.57],[-874.28,265.80],[-874.65,264.92],[-874.79,263.98],[-874.77,262.74],
  [-872.26,55.12],[-873.56,52.93],[-883.38,36.25],[-889.52,25.84]];

function apron(batch,wall,shed,m,paving,rim,returnEdge){
  batch.floor(paving,[...rim,...returnEdge].map(xy),.05);
  // Recessed longitudinal beams and pile bents carry the concrete shed deck.
  // Keep the apron open below its edge beams so the slip is visible between piles.
  for(const [a,b] of [[1,2],[2,3],[3,4]]){
    const side=wall(xy(shed[a]),xy(shed[b]));
    side.box(m.beam,0,side.length,-1.12,.047,-.62,.03);
    side.panel(m.underDeck,0,side.length,-2.9,-.38,-3.2);
    const n=Math.ceil(side.length/4.15);
    for(let j=0;j<n;j++){
      const x=(j+.5)*side.length/n;
      side.box(m.pile,x-.25,x+.25,-2.95,-1.0,-.49,.02);
    }
  }
  for(let i=1;i<rim.length;i++){
    const w=wall(xy(rim[i-1]),xy(rim[i]));
    w.box(m.beam,0,w.length,-.53,.048,-.39,.02);
    const n=Math.floor(w.length/3.15);
    for(let j=0;j<n;j++){
      const x=(j+.5)*w.length/n;
      w.box(m.beam,x-.28,x+.28,-.74,-.46,-2.6,.04);
      w.box(m.pile,x-.18,x+.18,-2.7,-.65,-.36,0);
      w.box(m.pile,x-.17,x+.17,-2.7,-.66,-2.38,-2.04);
    }
  }
}

function shedMaterials(solid){
  const cast=solid('#d3cfb8'),door=solid('#898a80'),plate=solid('#e6e4cc');
  cast.emissive.set('#a09e8c');cast.emissiveIntensity=.65;
  door.emissive.set('#797a73');door.emissiveIntensity=.37;
  plate.emissive.set('#bbbbad');plate.emissiveIntensity=.54;
  const m={cast,door,plate,patch:solid('#c7c5bd'),cap:solid('#c0bfae'),jamb:solid('#41453f'),
    steel:solid('#676c63'),glass:solid('#465951',.47),endDoor:solid('#767a71'),beam:solid('#665f50'),pile:solid('#5a5347'),underDeck:solid('#292e2b'),
    concreteMap:tile(new URL('./textures/pier-29-cast-concrete.webp',import.meta.url).href,.32,.32),
    doorMap:tile(new URL('./textures/pier-35-roller-steel.webp',import.meta.url).href,.27,.22),
    plateMap:tile(new URL('./textures/pier-19-steel-plates.webp',import.meta.url).href,.14,.88)};
  m.glass.emissive.set('#556361');m.glass.emissiveIntensity=.39;
  m.patch.emissive.set('#a7a59d');m.patch.emissiveIntensity=.69;
  return m;
}

export function buildPier19Shed(batch,wall,shed,solid,roads){
  const m=shedMaterials(solid);
  m.roof=solid('#f0ece2');
  m.roof.map=tile(new URL('./textures/pier-19-roof.webp',import.meta.url).href,.095,.042);
  m.roof.userData.groundTiling=true;
  freightSide(wall(xy(shed[1]),xy(shed[2])),m,true,[4,6,10]);
  freightSide(wall(xy(shed[3]),xy(shed[4])),m,false,[]);
  shedRoof(batch,wall,shed,m,[[-730.34,23.05],[-765.80,23.24]]);
  apron(batch,wall,shed,m,roads,rim19,shed.slice(0,5).reverse());
}

// The north wall is visible from the café terrace. Section 7 of the Port
// nomination records four enlarged openings here and three on the south.
// Their stations and heights are estimated from the café and Coit Tower views.
export function buildPier23Shed(batch,wall,shed,solid){
  const m=shedMaterials(solid);
  m.door.color.set('#585952');
  m.cast.color.set('#bac1bf');
  m.cast.emissiveIntensity=.40;
  m.beam.color.set('#79776d');
  m.pile.color.set('#696a65');
  const near=[[-827.63,23.27],[-860.58,23.55]];
  m.roof=solid('#d2cec2');
  const map=tile(new URL('./textures/pier-23-roof.webp',import.meta.url).href,1,1);
  // Map the roof once from the landward south corner to the bayward end.
  const [ox,oz]=xy(near[0]),[wx,wz]=xy(near[1]),[lx,lz]=xy(shed[2]);
  const ax=wx-ox,ay=oz-wz,bx=lx-ox,by=oz-lz,det=ax*by-ay*bx;
  map.matrixAutoUpdate=false;
  map.matrix.set(by/det,-bx/det,(-bx*oz-by*ox)/det,
    -ay/det,ax/det,(ay*ox+ax*oz)/det,0,0,1);
  map.wrapS=map.wrapT=THREE.ClampToEdgeWrapping;
  m.roof.map=map;
  m.roof.userData.groundTiling=true;
  freightSide(wall(xy(shed[1]),xy(shed[2])),m,true,[3,6,10]);
  freightSide(wall(xy(shed[3]),xy(shed[4])),m,false,[4,7,10,13]);
  shedRoof(batch,wall,shed,m,near);
  apron(batch,wall,shed,m,solid('#adab9e'),rim23,shed.slice(1,9).reverse());
}
