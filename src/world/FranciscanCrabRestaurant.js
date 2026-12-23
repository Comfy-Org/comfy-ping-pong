// OSM 288472567. The rounded entrance and scalloped dining frontage follow
// the footprint. Storey heights and fin profiles are estimated from the
// restaurant's exterior photographs (franciscancrabrestaurant.com).
import {facadeLettering} from './FacadeLettering.js';

const bow=[[73.21,-347.13],[69.51,-348.08],[67.20,-349.31],[64.31,-351.77],
  [65.95,-355.39],[63.02,-356.98],[66.80,-363.89],[65.83,-364.42]];
const signFace=[72.79,-378.57];
const entrance=[[68.86,-380.83],[69.09,-382.30],[69.48,-383.73],[70.10,-384.63],
  [71.40,-385.84],[76.33,-383.16]];
const dining=[[77.40,-384.10],[77.81,-386.38],[78.63,-388.45],[79.92,-389.68],
  [80.72,-390.04],[81.38,-392.45],[82.14,-393.39],[84.60,-394.79],[84.98,-395.86],
  [87.68,-395.80],[90.30,-395.12],[93.48,-393.60],[96.02,-391.62],[97.51,-389.80]];
export const franciscanOutline=[...bow,signFace,...entrance,...dining,[89.79,-369.32],[75.74,-347.64]];
const signStart=bow.length-1, entryStart=signStart+1, entryEnd=entryStart+entrance.length;
const roofY=9.55;

function porthole(f,x,y,r,m){
  const p=(i,radius,z)=>f.point(x+radius*Math.cos(i*Math.PI/10),y+radius*Math.sin(i*Math.PI/10),z);
  for(let i=0;i<20;i++){
    f.batch.quad(m.chrome,p(i,r,.13),p(i+1,r,.13),p(i+1,r*.78,.18),p(i,r*.78,.18));
    f.batch.triangle(m.teal,p(i,r*.78,.17),p(i+1,r*.78,.17),f.point(x,y,.17));
  }
}

function buildEntry(f,m,door){
  const w=f.length;
  f.panel(m.teal,0,w,door?3.18:.09,10.45);
  f.box(m.chrome,0,.10,4.47,9.87,-.04,.075);
  f.box(m.plaster,0,w,3.18,4.42,-.08,.10);
  for(const h of [3.19,4.32,4.47,9.90,10.17,10.43]){
    f.box(m.chrome,0,w,h,h+.09,-.08,.18);
  }
  if(door){
    const a=w*.09,b=w*.70;
    f.box(m.cream,0,w,3.10,3.18,-.89,.10);
    f.box(m.plaster,0,.22,.09,3.10,-.87,.04);
    f.box(m.plaster,b+.04,w,.09,3.10,-.87,.04);
    for(let i=0;i<3;i++){
      const x=b+.10+i*.15;
      f.box(m.sill,x,x+.066,.11,3.10,-.025,.06);
    }
    porthole(f,w*.10,3.82,.28,m);
    porthole(f,w*.90,3.82,.28,m);
    f.box(m.cream,a,b,.10,3.10,-.88,-.80);
    f.panel(m.teal,a+.25,b-.25,.18,2.72,-.78);
    f.box(m.chrome,w*.5-.03,w*.5+.03,.18,2.72,-.78,-.755);
  }else{
    for(let x=.12;x<w;x+=.22)f.panel(m.flute,x,x+.038,.10,3.18,.03);
    if(w>1.1)porthole(f,w/2,3.79,Math.min(w*.23,.38),m);
  }
}

function shopWindow(f,m,i){
  const w=f.length,n=Math.max(1,Math.round(w/1.60));
  f.panel(m.glow,0,w,.09,3.12,-.53);
  f.box(m.sill,0,w,.09,.44,-.57,.06);
  for(let j=0;j<n;j++){
    const a=w*j/n,b=w*(j+1)/n;
    f.box(m.chrome,a,a+.046,.42,3.02,-.05,.07);
    for(let k=0;k<3;k++){
      const h=.69+k*.66;
      f.box(m.cream,a,b,h,h+.05,-.48,-.15);
      for(let l=0;l<3;l++){
        const mid=a+(l+.49)*(b-a)/3,span=(b-a)*.10;
        f.box(m.stock[(i+j+k+l)%m.stock.length],mid-span,mid+span,h+.052,h+.21+.09*((j+l)%3),-.32,-.22);
      }
    }
    f.panel(m.display,a+.045,b,.42,2.93,.01);
    f.box(m.dark,a,b,2.54,2.61,-.08,.035);
  }
  f.box(m.sill,0,w,2.90,3.10,-.05,.62);
}

function sailfish(f,m,x){
  const body=[[0,.06],[-.15,.24],[-.33,.66],[-.62,.82],[-.47,.40],[-.72,.47],
    [-.62,.25],[-.96,.30],[-1.20,.56],[-1.10,.22],[-1.29,.03],[-.97,.12],
    [-.54,.045],[-.24,.15],[.42,.21]];
  // The silhouette is a thin metal cut-out above the roof lip.
  const at=([u,y])=>f.point(x+u,roofY+.08+y,.08);
  const triangles=[[0,1,12],[1,2,4],[2,3,4],[1,4,6],[4,5,6],[1,6,11],[1,11,12],[6,7,11],[7,10,11],[7,9,10],[7,8,9],[0,12,13]];
  for(const t of triangles)f.batch.triangle(m.chrome,...t.map(k=>at(body[k])));
}

function buildDiningBay(f,m){
  const w=f.length,n=Math.max(1,Math.round(w/2.45));
  f.panel(m.glass,0,w,3.90,roofY-.25);
  f.panel(m.interior,0,w,3.96,roofY-.24,-1.36);
  for(let j=0;j<n;j++){
    const a=w*j/n,b=w*(j+1)/n;
    f.panel(m.shadow,a+.08,b-.08,5.17,7.42,-1.30);
    f.box(m.cream,a,b,6.51,6.60,-1.3,-1.06);
    f.box(m.banquette,a,b,6.59,6.80,-1.3,-1.11);
  }
  f.box(m.cream,0,w,8.77,8.83,-1.38,-.50);
  f.box(m.banquette,0,w,6.64,6.74,-1.30,-1.27);
  f.panel(m.sill,0,w,3.14,3.97,.035);
  for(let i=0;i<n;i++){
    const a=i*w/n,b=(i+1)*w/n,mid=(a+b)/2;
    f.panel(m.glow,a+.06,b-.06,4.17,4.99,-.29);
    f.panel(m.banquette,a+.06,b-.06,4.08,4.49,-.15);
    f.box(m.plaster,mid-w/n*.21,mid+w/n*.21,4.55,4.62,-.76,-.39);
    f.box(m.chrome,mid-.033,mid+.033,3.93,4.55,-.59,-.52);
    f.box(m.lamp,mid-.14,mid+.14,8.64,8.76,-1.02,-.76);
    f.box(m.dark,mid-.029,mid+.029,3.94,roofY-.26,-.04,.07);
    f.box(m.dark,a,b,7.74,7.82,-.04,.06);
  }
  // The narrow ends of the fins meet the black spandrel below the glass.
  f.batch.quad(m.plaster,f.point(-.055,3.87,.12),f.point(.055,3.87,.12),
    f.point(.23,roofY-.12,.31),f.point(-.23,roofY-.12,.31));
  for(const side of [-1,1])f.batch.quad(m.cream,f.point(side*.055,3.87,0),
    f.point(side*.055,3.87,.12),f.point(side*.23,roofY-.12,.31),f.point(side*.23,roofY-.12,0));
}

export function buildFranciscan(batch,parent,wall,point,solid,glass){
  const m={plaster:solid('#ecdfd1'),cream:solid('#e4d8bd'),dark:solid('#303a3c'),
    sill:solid('#233139'),teal:solid('#23535a'),flute:solid('#437276'),chrome:solid('#a9b4b0'),
    glass:glass.clone(),glow:solid('#c3ab90'),banquette:solid('#9c3a35')};
  m.interior=solid('#8c705c');m.shadow=solid('#59483f');
  m.stock=['#7b573f','#a69370','#855f52','#355051','#5d6151'].map(color=>solid(color));
  m.lamp=solid('#ffedd2');m.lamp.emissive.set('#f9ce97');
  m.display=glass.clone();m.display.color.set('#879993');m.display.transparent=true;m.display.opacity=.20;m.display.depthWrite=false;
  m.glass.color.set('#879c9c');m.glass.transparent=true;m.glass.opacity=.37;m.glass.depthWrite=false;
  m.glow.emissive.set('#785e44');m.plaster.emissive.set('#5d5650');
  // Public sidewalk edge parallels the Embarcadero centerline (OSM 443021967).
  const curb=[[12.8,-277],[43.1,-338],[57.9,-366.7],[77.3,-405.8],[86.6,-422.6]];
  const asphalt=solid('#585654'),stripe=solid('#d2bb82');
  for(let i=1;i<curb.length;i++){
    const f=wall(point(...curb[i-1]),point(...curb[i])),w=f.length;
    const street=point(curb[i][0]-4,curb[i][1]-2),n=f.point(w,0,1),end=f.point(w,0,0);
    const side=Math.sign((street[0]-end[0])*(n[0]-end[0])+(street[1]-end[2])*(n[2]-end[2]));
    const strip=(material,a,b,y)=>batch.quad(material,f.point(0,y,side*a),f.point(w,y,side*a),
      f.point(w,y,side*b),f.point(0,y,side*b));
    strip(asphalt,0,12,.005);
    strip(m.cream,12,14.5,.061);
    strip(asphalt,14.5,44,.001);
    for(let x=1.60;x<w-.28;x+=2.90){
      batch.quad(m.cream,f.point(x,.011,side*14.8),f.point(x+.07,.011,side*14.8),
        f.point(x+.07,.011,side*19.6),f.point(x,.011,side*19.6));
    }
    for(const offset of [5.86,6.10])strip(stripe,offset,offset+.085,.013);
    f.box(m.cream,0,w,.00,.09,-.065,.065);
  }
  const ring=franciscanOutline.map(q=>point(...q));
  const area=ring.reduce((sum,[x,z],i)=>{const b=ring[(i+1)%ring.length];return sum+x*b[1]-z*b[0]},0);
  const face=(a,b)=>area>0?wall(b,a):wall(a,b);
  batch.floor(m.dark,ring,roofY);
  batch.floor(m.chrome,[signFace,...entrance].map(q=>point(...q)),10.52);
  for(let i=0;i<ring.length;i++){
    const f=face(ring[i],ring[(i+1)%ring.length]),w=f.length;
    if(i>=entryStart&&i<entryEnd){
      buildEntry(f,m,i===entryEnd-1);
      if(i===entryEnd-1){
        facadeLettering(parent,f,'Franciscan',w*.50,3.89,.16,w*.65,.63,'#352f2d','cursive');
        facadeLettering(parent,f,'CRAB RESTAURANT',w*.50,3.53,.16,w*.58,.20,'#352f2d');
      }
      continue;
    }
    if(i>=entryEnd){
      shopWindow(f,m,i);
      if((i-entryEnd)%3===0)sailfish(f,m,w*.48);
    }else{
      const bays=Math.max(1,Math.round(w/1.65));
      f.panel(m.teal,0,w,.09,3.16);
      for(let k=0;k<bays;k++){
        const a=k*w/bays;
        f.box(m.chrome,a,a+.048,.1,3.10,-.035,.035);
        f.panel(m.dark,a,a+w/bays,.12,.42,.055);
      }
    }
    f.box(m.sill,0,w,3.05,3.25,-.12,.41);
    if(i===signStart){
      f.panel(m.plaster,0,w,3.24,roofY);
      facadeLettering(parent,f,'FRANCISCAN',w*.54,7.77,.06,w*.80,1.35,'#8a2825');
      facadeLettering(parent,f,'CRAB RESTAURANT',w*.54,6.73,.06,w*.66,.64,'#922e26');
      for(let j=0;j<42;j++){
        const a=w*j/42,b=w*(j+1)/42;
        const y=x=>4.13+.39*Math.sin(x*.55);
        for(const dy of [0,.16,.32])batch.quad(m.flute,f.point(a,y(a)+dy,.04),f.point(b,y(b)+dy,.04),
          f.point(b,y(b)+dy+.066,.04),f.point(a,y(a)+dy+.066,.04));
      }
    }else buildDiningBay(f,m);
    f.box(m.chrome,0,w,roofY-.25,roofY+.04,-.08,.23);
  }
}
