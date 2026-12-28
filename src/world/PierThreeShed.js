// Retained portion of the Pier 3 transit shed, OSM 25489470. The Port
// nomination (section 7, p. 142) identifies the wood-framed roof monitor.
// Heights and setbacks estimated from the view across La Mar's terrace
// (media.eventective.com/4410879_lg.jpg) and the shadow in the aerial.
import * as THREE from 'three';
import { GroundSunMask } from './GroundSunMask.js';
import { turned } from './WaterfrontFixtures.js';
import { pierPoint as xy, reflectionBox } from './PierOne.js';
import { CurtainWallGlazing } from './CurtainWallGlazing.js';

const north=[-118.57,47.47],south=[-81.65,47.54];
const left=[-105.5,47.47],right=[-96.52,47.46];
const parapet=11.4, deck=10.94, spring=12.24, ridge=13.98;
// Tall upper sash and a substantially shorter band above the lower lights.
const panes=[[.40,3.51,5],[4.01,5.46,2],[6.20,9.30,5]];

function finish(mat,url,scale){
  const map=new THREE.TextureLoader().load(url);
  map.wrapS=map.wrapT=THREE.RepeatWrapping;
  map.colorSpace=THREE.SRGBColorSpace;
  map.anisotropy=4;
  map.repeat.setScalar(scale);
  mat.map=map;
  return mat;
}

function shedMaterials(solid,front,m){
  const skin=finish(solid('#c5c3bc'),new URL('./textures/pier-35-wing-plaster.webp',import.meta.url).href,.18);
  skin.map.repeat.set(1/11.5,1/parapet);
  skin.userData={wallTiling:true,wallBasis:[front.tx,front.tz]};
  const cap=finish(solid('#dce2e3'),new URL('./textures/observatory-roof-membrane.webp',import.meta.url).href,.14);
  cap.userData.groundTiling=true;
  const zinc=finish(solid('#79838d',.56),new URL('./textures/bay-stop-aluminium.webp',import.meta.url).href,.67);
  zinc.userData.groundTiling=true;
  // The slip sees the neighboring bulkheads, the terrace canopy and
  // the long Pier 1 shed. Use the same water response as their steel sash.
  const bounds=[
    [-227,-161,3,14,12],[-73,-30,1,14,11.8],[-55,-34,14,40,3.9],
    [-29,35,0,13,12.35],[-21,16,13,228,11],
  ].map(([a,b,c,d,h])=>reflectionBox([[a,c],[b,c],[b,d],[a,d]].map(xy),h));
  const glazing=new CurtainWallGlazing(bounds,{steelSash:true,waterLevel:-2.2});
  const pierFace=skin.clone();
  pierFace.color.set('#eeeae1');
  pierFace.emissive.set('#555457');
  skin.emissive.set('#404043');
  const flank=skin.clone();
  flank.userData.wallBasis=[-front.tz,front.tx];
  return {...m,skin,flank,pierFace,cap,zinc,glazing,frame:solid('#32393a'),shade:solid('#767978'),
    soffit:solid('#534c45'),flashing:solid('#62696d',.56),panel:solid('#444f58',.42)};
}

// Recess the industrial sash into the wall. Even the projecting jambs
// are inside the surveyed face to protect the narrow water-side walks.
function windowGrid(w,m,a,b,lo,hi,cols,rows){
  const column=Math.round(a*cols/(b-a)),row=Math.round(lo*1.6);
  m.glazing.addPanel(w,[a,b],[lo,hi],{
    columns:[column,column+cols],rows:[row,row+rows],depth:-.405,
    filter:lo>6 ? [.71,.79,.85] : [.35,.39,.44],
  });
  for(let i=0;i<=cols;i++){
    const x=a+(b-a)*i/cols,r=(i===0||i===cols) ? .056 : .019;
    w.panel(m.frame,x-r,x+r,lo,hi,-.378);
  }
  for(let j=0;j<=rows;j++){
    const h=lo+(hi-lo)*j/rows,r=(j===0||j===rows) ? .055 : .018;
    w.panel(m.frame,a,b,h-r,h+r,-.373);
  }
}

function elevation(w,m,count,side){
  const pitch=w.length/count,span=pitch*.316;
  const plaster=side?m.flank:m.skin;
  // Carry the wall back from the pilasters to show the depth of the
  // concrete frame, particularly when looking along the narrow slips.
  for(let j=0;j<count;j++){
    const x=(j+.5)*pitch,a=x-span,b=x+span;
    w.box(plaster,j*pitch,a,.05,parapet,-.53,-.19);
    w.box(plaster,b,(j+1)*pitch,.05,parapet,-.53,-.19);
    let y=.05;
    for(const [lo,hi,rows] of panes){
      w.box(plaster,a,b,y,lo,-.53,-.19);
      windowGrid(w,m,a,b,lo,hi,5,rows);
      w.box(m.reveal,a-.055,b+.055,lo-.085,lo,-.41,-.11);
      w.box(m.shade,a,b,hi-.055,hi,-.415,-.187);
      y=hi;
    }
    w.box(plaster,a,b,y,parapet,-.53,-.19);
  }
  // Each pier breaks through the horizontal belt. Its shoulder steps
  // back into the solid parapet above the upper row of windows.
  for(let j=0;j<=count;j++){
    const x=j*pitch;
    const shaft=(mat,r,lo,hi,d)=>w.box(mat,Math.max(0,x-r),Math.min(w.length,x+r),lo,hi,-.24,d);
    shaft(plaster,.48,.05,9.96,-.10);
    shaft(m.pierFace,.37,.05,9.96,0);
    shaft(m.trim,.435,9.96,10.10,.055);
    shaft(m.pierFace,.37,10.10,10.88,-.045);
    shaft(m.trim,.385,10.88,10.98,-.018);
  }
  w.box(m.reveal,0,w.length,.05,.31,-.21,.008);
  w.box(m.shade,0,w.length,9.86,9.96,-.20,-.153);
  w.box(m.trim,0,w.length,9.96,10.09,-.20,-.065);
  w.box(m.reveal,0,w.length,parapet-.17,parapet-.08,-.54,-.094);
  w.box(m.flashing,0,w.length,parapet-.08,parapet+.04,-.55,.018);
}

// The transom and the two main floors read separately from across the
// slip. Set a broad plaster spandrel over the clear vehicle throat.
function gable(batch,w,m,glazed){
  const width=w.length,mid=width/2;
  if(glazed){
    w.box(m.skin,0,width,6.05,7.42,-.50,.015);
    w.box(m.reveal,0,width,6.05,6.22,-.52,.10);
    w.box(m.flashing,0,width,7.36,7.47,-.51,.10);
    windowGrid(w,m,0,width,7.47,9.72,10,3);
    windowGrid(w,m,0,width,9.90,spring,10,3);
    for(const x of [0,width])w.box(m.frame,x-.15,x+.15,7.47,spring,-.46,.06);
    for(const h of [9.64,spring-.26])w.box(m.frame,0,width,h,h+.26,-.46,-.035);
    // Two halves continue the upper sash into the peak without
    // stretching a rectangular pane past either rake.
    for(let side=0;side<2;side++){
      m.glazing.addPanel(w,[side*mid,(side+1)*mid],[spring,ridge],{
        columns:[side*5,(side+1)*5],rows:[20,22],depth:-.405,
        head:side ? [ridge,spring] : [spring,ridge],filter:[.56,.64,.70],
      });
    }
    for(let j=1;j<10;j++){
      const x=width*j/10;
      w.panel(m.frame,x-.032,x+.032,spring,spring+(ridge-spring)*(1-Math.abs(j-5)/5),-.378);
    }
  }else{
    w.box(m.skin,0,width,deck-.12,spring,-.27,.03);
    batch.triangle(m.skin,w.point(0,spring,-.235),w.point(mid,ridge,-.235),w.point(width,spring,-.235));
  }
}

// The dark gridded roof fields follow the aerial. Their mounting
// height and panel divisions are estimates.
function roofField(batch,m,point,cols,rows){
  const patch=(x,y,w,h,lift,mat)=>{
    batch.quad(mat,point(x,y,lift),point(w,y,lift),point(w,h,lift),point(x,h,lift));
  };
  patch(0,0,1,1,.065,m.metal);
  for(let i=0;i<cols;i++)for(let j=0;j<rows;j++)
    patch((i+.023)/cols,(j+.018)/rows,(i+.977)/cols,(j+.982)/rows,.078,m.panel);
}

function monitor(batch,wall,m,northFoot,southFoot){
  const bay=wall(xy(right),xy(left)),inland=wall(xy(northFoot),xy(southFoot));
  gable(batch,bay,m,true);
  gable(batch,inland,m,false);
  for(const [a,b] of [[left,northFoot],[southFoot,right]]){
    const w=wall(xy(a),xy(b));
    windowGrid(w,m,0,w.length,deck,spring-.28,36,2);
    w.box(m.frame,0,w.length,deck-.12,deck+.10,-.44,.02);
    for(let j=0;j<=9;j++){
      const x=w.length*j/9;
      w.box(m.frame,x-.073,x+.073,deck,spring-.28,-.44,0);
    }
    w.box(m.frame,0,w.length,spring-.51,spring-.20,-.44,.12);
  }
  // The terrace view shows a projecting gable with a dark underside
  // and a lighter bargeboard. Sweep one closed section between the two
  // surveyed end walls so the roof and its returns follow the same skew.
  const overhang=.89,projection=1.24;
  const edge=1+overhang/(bay.length/2);
  for(const sign of [-1,1]){
    // t is lateral distance in half-spans. Extend the pitch past the
    // clerestory, keeping the solar fields inside the original roof.
    const point=(t,s,h)=>{
      const y=ridge+.09+(spring-ridge)*t+h;
      const a=inland.point(inland.length*(1+sign*t)/2,y,.32);
      const b=bay.point(bay.length*(1-sign*t)/2,y,projection);
      return [a[0]+(b[0]-a[0])*s,y,a[2]+(b[2]-a[2])*s];
    };
    // Wrap each slope around its four edges. The broad timber hood
    // projects beyond the steel sash and the raised panel bed stops
    // short of the fascia, leaving a second silhouette above the rake.
    const layer=(t0,t1,s0,s1,lo,hi,top,side,bottom)=>{
      const face=(mat,...pts)=>batch.quad(mat,...pts.map(p=>point(...p)));
      face(top,[t0,s0,hi],[t1,s0,hi],[t1,s1,hi],[t0,s1,hi]);
      face(bottom,[t0,s0,lo],[t0,s1,lo],[t1,s1,lo],[t1,s0,lo]);
      for(const s of [s0,s1])face(side,[t0,s,lo],[t1,s,lo],[t1,s,hi],[t0,s,hi]);
      for(const t of [t0,t1])if(t!==0)face(side,[t,s0,lo],[t,s1,lo],[t,s1,hi],[t,s0,hi]);
    };
    layer(0,edge-.055,0,.994,-.52,-.22,m.frame,m.frame,m.soffit);
    layer(0,edge,0,1,-.22,.065,m.flashing,m.skin,m.soffit);
    layer(0,edge+.012,0,1,.065,.14,m.cap,m.flashing,m.frame);
    layer(.027,.88,.05,.94,.14,.39,m.metal,m.frame,m.frame);
    roofField(batch,m,(u,v,h)=>point(.027+.853*u,.05+.89*v,.33+h),4,15);
  }
}

// The silhouette in the terrace photograph steps up to a low hipped
// housing at the bend, then down again before the monitor. Plan positions
// follow the dark runs in the aerial. Section sizes and heights are estimates.
function plantRoof(batch,wall,m){
  const at=(u,v,h)=>{
    const [x,z]=xy([u,v]);
    return [x,deck+h,z];
  };
  // Connect the lower and upper rectangles with four folded metal slopes.
  // The narrow neck carries the mast. The housings stand on a recessed curb.
  function hood(u,v,width,length,base,rise,topWidth,topLength){
    const ring=(a,b,y)=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>at(u+i*a/2,v+j*b/2,y));
    let lower=ring(width-.42,length-.42,0);
    function course(w,d,y,mat){
      const upper=ring(w,d,y);
      for(let j=0;j<4;j++){
        const k=(j+1)%4;
        batch.quad(mat,lower[j],lower[k],upper[k],upper[j]);
      }
      lower=upper;
    }
    course(width-.42,length-.42,base-.18,m.frame);
    course(width,length,base-.12,m.flashing);
    course(width,length,base,m.metal);
    course(topWidth,topLength,base+rise,m.zinc);
    course(topWidth,topLength,base+rise+.13,m.flashing);
    batch.quad(m.cap,...lower);
  }
  const mast=[-84.65,22.38];
  hood(...mast,4.84,6.18,.96,1.02,1.78,2.54);
  const [x,z]=xy(mast);
  turned(batch,m.flashing,x,z,[[deck+2.11,.28],[deck+2.43,.20],[deck+2.52,.067],[deck+6.22,.037],[deck+6.22,0]],10);

  // The metal runs turn back into the deck at the ends. From the quay
  // they peek above the concrete parapet on either side of the hip.
  function run(a,b,h,width,floor=deck){
    const w=wall(xy(a),xy(b)),end=w.length,r=width/2;
    w.box(m.frame,.06,end-.06,floor,deck+h-.52,-r+.08,r-.08);
    w.box(m.zinc,0,end,deck+h-.52,deck+h-.09,-r,r);
    w.box(m.flashing,0,end,deck+h-.09,deck+h,-r-.035,r+.035);
  }
  run([-83.41,25.36],[-83.41,33.74],1.34,1.16);
  run([-82.86,33.74],[-91.45,34.17],1.31,1.08);
  run([-84.58,19.33],[-84.58,16.67],1.39,1.12);
  run([-84.02,16.67],[-94.32,16.67],1.42,1.1);
  for(const v of [24.6,30.1])hood(-89.61,v,4.76,2.63,.74,.29,4.12,1.83);

  // Two staggered returns on the north haunch. Stop short of the
  // clerestory and the panel strip along the north slope of the slip.
  run([-120.75,15.36],[-108.95,15.36],1.15,1.28);
  run([-109.55,15.78],[-109.55,21.55],1.13,1.22);
  run([-109.55,21.55],[-119.05,21.55],1.12,1.15);
  hood(-114.9,18.50,8.20,3.63,.92,.65,6.72,1.49);
  hood(-113.51,24.65,6.81,3.09,.61,.49,5.80,1.42);

  // North of the gateway the gray roof shows just above the coping
  // in Barreira's street view. Fit a shallow folded enclosure and its
  // lower returns between the two solar banks and the raised pavilion.
  // The west wing membrane is 12 cm above the main shed deck.
  hood(-121.06,5.64,7.52,3.94,1.58,.52,6.76,2.42);
  run([-124.26,7.54],[-124.26,9.48],1.36,1.14,11.06);
  run([-124.83,9.46],[-116.26,9.46],1.38,1.13,11.06);
  run([-116.79,9.01],[-116.79,4.67],1.32,1.14,11.06);
  // The second run turns toward the quay on the far side of the
  // panel field, leaving the passage roof and panel margins clear.
  run([-149.84,9.34],[-140.32,9.34],1.08,1.04,11.06);
  run([-140.82,8.88],[-140.82,5.71],1.04,1.03,11.06);
  run([-141.28,6.19],[-146.13,6.19],1.01,.98,11.06);

  // Embarcadero elevation (A Space Development, Piers Project). The
  // rounded shoulders break the straight coping. Extend them back to
  // the low service runs on the shallower street wing in the aerial.
  const street=wall(xy([0,0]),xy([1,0])),floor=10.76;
  for(const [x,r,end] of [[-66.4,1.46,6.62],[-51.1,1.76,7.32]]){
    const start=1.94,spring=12.08;
    street.box(m.frame,x-r+.18,x+r-.18,floor,11.67,-end+.12,-start-.12);
    street.box(m.flashing,x-r,x+r,11.67,spring,-end,-start);
    const curve=(j,v)=>street.point(x+r*Math.cos(j*Math.PI/12),spring+.87*Math.sin(j*Math.PI/12),-v);
    for(let j=0;j<12;j++){
      batch.quad(m.zinc,curve(j,end),curve(j+1,end),curve(j+1,start),curve(j,start));
      for(const v of [start,end])batch.triangle(m.flashing,curve(j,v),curve(j+1,v),street.point(x,spring,-v));
    }
    run([x,end],[x,10.3],1.03,1.62,floor);
  }
  run([-67.2,10.30],[-48.36,10.30],1.07,1.28,floor);
  run([-40.52,10.30],[-32.05,10.30],1.03,1.41,floor);
  run([-32.74,10.30],[-32.74,3.16],1.06,1.38,floor);
}

// The white roof falls away from the monitor towards the two slips.
// Keep the outer parapets and the surveyed skew of the opening fixed.
// The falls, equipment heights and the low cross-roof are inferred
// from the drainage breaks and runs in the Esri overhead view.
function shedDeck(batch,wall,m,northFoot,southFoot,northBend,southBend){
  const at=([u,v],h)=>{
    const [x,z]=xy([u,v]);
    return [x,h,z];
  };
  const shoulder=deck+.32;
  for(const [foot,peak,edge,bend] of [
    [northFoot,left,north,northBend],
    [southFoot,right,south,southBend],
  ]){
    const toe=[bend[0],foot[1]];
    batch.quad(m.roof,at(foot,shoulder),at(peak,shoulder),at(edge,deck),at(toe,deck));
    batch.triangle(m.flashing,at(foot,deck),at(foot,shoulder),at(toe,deck));
    batch.triangle(m.flashing,at(peak,deck),at(peak,shoulder),at(edge,deck));
    const curb=wall(xy(foot),xy(peak));
    curb.box(m.flashing,0,curb.length,deck,shoulder+.09,-.11,.11);
  }
  // The central curb and two offset returns bridge the low span between
  // the pavilion and the shed. Leave the clerestory glazing unobstructed.
  const w=wall(xy([-102.19,0]),xy([-101.19,0]));
  const step=(mat,a,b,lo,hi,start,end)=>w.box(mat,a,b,lo,hi,-end,-start);
  step(m.frame,-3.55,4.04,deck,11.47,12.29,15.69);
  step(m.flashing,-3.83,4.32,11.47,11.71,12.04,15.94);
  step(m.skin,-3.65,4.14,11.71,12.29,12.18,15.8);
  const ridge=at([-104.45,14],12.94);
  const crest=at([-99.43,14],12.94);
  const a=at([-106.07,11.95],12.29),b=at([-97.83,11.95],12.29);
  const c=at([-97.83,16.04],12.29),d=at([-106.07,16.04],12.29);
  batch.quad(m.cap,a,b,crest,ridge);
  batch.quad(m.cap,c,d,ridge,crest);
  batch.triangle(m.zinc,a,d,ridge);
  batch.triangle(m.zinc,b,c,crest);
  for(const [x,end] of [[-4.32,20.4],[4.81,19.44]]){
    step(m.frame,x-.39,x+.39,deck,11.66,12.79,end);
    step(m.zinc,x-.49,x+.49,11.66,12.06,12.65,end);
    step(m.flashing,x-.52,x+.52,12.06,12.15,12.62,end);
  }
  step(m.zinc,-6.79,-4.77,deck,11.97,19.39,20.39);
  step(m.zinc,5.26,10.45,deck,11.97,18.44,19.44);
}

export function buildPierThreeShed(batch,wall,solid,front,materials,parent){
  const m=shedMaterials(solid,front,materials);
  const northBend=[-118.58,28.09],southBend=[-81.64,21.56];
  const northJoin=[-124.62,13.05],southJoin=[-76.15,14.39];
  const start=[-125.64,10.74],corner=[-73,14.30],end=[-73,9.9];
  // Keep the roof out of the glass, returning around the raised centre.
  const southFoot=[-96.88,21.56],northFoot=[-105.86,21.56];
  const corners=[start,northJoin,northBend,[northBend[0],northFoot[1]],southBend,southJoin,corner,end];
  shedDeck(batch,wall,m,northFoot,southFoot,northBend,southBend);
  batch.floor(m.roof,corners.map(xy),deck);
  for(const [a,b,n] of [[left,north,3],[south,right,3],
    [north,northBend,5],[northBend,northJoin,4],[southBend,south,6],[southJoin,southBend,2]]){
    elevation(wall(xy(a),xy(b)),m,n,Math.abs(a[1]-b[1])>Math.abs(a[0]-b[0]));
  }
  for(const [a,b] of [[northJoin,start],[end,corner],[corner,southJoin]]){
    const w=wall(xy(a),xy(b));
    w.box(m.skin,0,w.length,.05,parapet,-.32,0);
    w.box(m.metal,0,w.length,parapet-.10,parapet+.025,-.38,.02);
  }
  monitor(batch,wall,m,northFoot,southFoot);
  plantRoof(batch,wall,m);
  m.glazing.finish(parent,'Pier 3 transit shed glazing');
  // Two more dark banks sit across the north passage in the overhead
  // view. Use the wing slab elevation here, above the raised crossing.
  for(const [u,v,width,length,cols,rows,y] of [
    [-117.69,29,3.16,17.3,3,12,deck+.16],[-91.8,36,9.03,10.38,8,7,deck+.29],
    [-132.4,1.94,6.4,3.84,6,3,11.10],[-132.4,6.32,6.4,3.84,6,3,11.10],
  ]){
    // Support each panel bank clear of the falling membrane.
    const rack=wall(xy([u,v]),xy([u+width,v]));
    rack.box(m.frame,.09,width-.09,y-.32,y+.064,-length+.09,-.09);
    roofField(batch,m,(s,t,h)=>{
      const [x,z]=xy([u+s*width,v+t*length]);
      return [x,y+h,z];
    },cols,rows);
  }
  // The wings and shed share one membrane material. Project the metal
  // surfaces onto both deck heights without shading the monitor itself.
  const casters=[];
  for(const mat of [m.flashing,m.zinc,m.panel,m.cap]){
    const vertices=batch.parts.get(mat);
    for(let i=0;i<vertices.length;i+=9){
      if(Math.min(vertices[i+1],vertices[i+4],vertices[i+7])<deck)continue;
      casters.push(...vertices.slice(i,i+9));
    }
  }
  const sun=GroundSunMask.fromTriangles([[casters,'#fff']],{
    origin:xy([-152,0]),axisU:[front.tx,front.tz],axisV:[front.tz,-front.tx],
    size:[124,49],referenceHeight:deck,throwPerMetre:[-.71,-.52],shade:[.43,.50,.60],
  },12);
  sun.apply(m.roof,new THREE.Vector3(1,0,0));
}
