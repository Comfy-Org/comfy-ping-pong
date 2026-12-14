// Pier 39 Level 1 leasing plan, D-03. Local metres along the lane-facing
// wall of mapped Building D (OSM 128240133), positive depth toward the lane.
import plan from './Pier39EntrancePlan.json';
import {facadeLettering} from './FacadeLettering.js';
import {beam,finishPierTimber,turned} from './WaterfrontFixtures.js';

const width=8.64,end=plan.buildingD[5],start=plan.buildingD[4];
const length=Math.hypot(end[0]-start[0],end[1]-start[1]);
const tx=(end[0]-start[0])/length,tz=(end[1]-start[1])/length;
const xy=(u,d)=>[end[0]+(u-width)*tx-d*tz,end[1]+(u-width)*tz+d*tx];
const ring=points=>points.map(([u,d])=>xy(u,d));
// Way 128240121 runs between buildings D and P. Its north end opens
// beside the café. Wrap around the projecting cooking window on approach.
export const cafeBoardwalk=ring([[-27.1,5.7],[-26.5,8.5],[-20.1,8.8],[-15.2,7.46],
  [.75,7.48],[1.24,5.57],[6.8,5.50],[9.9,6.15],[11.0,5.93],[11.0,.73],
  [8.59,.64],[4.78,.65],[4.34,1.11],[.82,1.11],[.16,.66],[-13.2,.61],
  [-17.2,1.21],[-19.1,1.29],[-23.7,3.51]]);
// Only the documented front ordering space is represented behind the public door.
export const cafeEntry=ring([[5.44,1.64],[7.79,1.64],[7.79,-.49],[8.36,-.52],
  [8.36,-3.14],[4.92,-3.14],[4.92,-.53],[5.44,-.53]]);

export function buildCrepeCafe(batch,parent,wall,project,solid,streetGlass,ground){
  const f=wall(project(xy(0,0)),project(xy(width,0)));
  const p=(u,y,d)=>f.point(u,y,d);
  const burgundy=solid('#8c302e'),cream=solid('#f4e1bb'),gold=solid('#d8bd80');
  const teal=solid('#308791'),blue=solid('#73bdd6'),siding=solid('#a48270');
  const dark=solid('#514039'),wood=solid('#9f8268'),iron=solid('#464c4a');
  const porcelain=solid('#ddcaaa'),steel=solid('#bdc3bb',.3),lamp=solid('#ffe4a7');
  lamp.emissive.set('#ffcb78');lamp.emissiveIntensity=.8;
  for(const [mat,bounce] of [[blue,'#6496ad'],[burgundy,'#582825'],[cream,'#8f8872'],[gold,'#75684b'],[teal,'#31606a']])mat.emissive.set(bounce);
  finishPierTimber(f,wood);
  const glass=streetGlass.clone();glass.transparent=true;glass.opacity=.19;glass.reflectivity=.55;glass.depthWrite=false;
  const text=(frame,str,u,y,d,w,h,color='#543c30',font='Georgia, serif',options)=>{
    const {material}=facadeLettering(parent,frame,str,u,y,d,w,h,color,font,options);
    material.emissiveMap=material.map;material.emissive.set('#b4a99a');
  };
  function gable(a,b,base,rise,back,front,open=false){
    const mid=(a+b)/2;
    const face=open?back:front;
    batch.triangle(open?dark:cream,p(a,base,face),p(b,base,face),p(mid,base+rise,face));
    for(const edge of [a,b]){
      batch.quad(teal,p(edge,base+.06,front+.06),p(mid,base+rise+.06,front+.06),
        p(mid,base+rise+.06,back),p(edge,base+.06,back));
      beam(batch,cream,p(edge,base,front+.07),p(mid,base+rise,front+.07),.13);
    }
  }
  // The projection and ceiling heights are estimated from the door in the
  // boardwalk photograph. The front and both angled sides are glazed.
  const bay=[[.10,.05],[.91,.73],[3.99,.73],[4.73,.05]];
  f.box(siding,0,width,3.38,6.82,-.22,0);
  const seam=solid('#796a5c');seam.emissive.set('#3e332e');siding.emissive.set('#645347');
  for(let u=.16;u<width;u+=.24)f.panel(seam,u,u+.019,3.42,6.80,.015);
  for(const u of [.92,1.63]){
    f.box(cream,u,u+.70,5.13,6.34,.02,.115);
    f.panel(streetGlass,u+.052,u+.65,5.20,6.27,.125);
    f.box(cream,u+.32,u+.355,5.19,6.27,.126,.152);
  }
  gable(-.08,width+.08,6.80,1.05,-5.0,.13);
  for(let i=1;i<bay.length;i++){
    const seg=wall(project(xy(...bay[i-1])),project(xy(...bay[i]))),n=seg.length;
    seg.box(cream,0,n,.08,.37,-.10,.055);
    seg.panel(glass,.03,n-.03,.37,2.45,.065);
    seg.box(burgundy,0,.072,.09,3.36,-.07,.10);
    seg.box(cream,.064,.116,.35,2.50,.055,.095);
    seg.box(cream,0,n,2.37,2.48,.03,.165);
    if(i===2){
      seg.box(cream,n/2-.031,n/2+.031,.36,2.40,.02,.093);
      text(seg,'SAVORY CREPES     LUNCH CREPES',n/2,1.02,.10,n-.18,.18);
    }
  }
  // One continuous canvas awning wraps the three sides of the bay.
  const awningInk=solid('#add7dc');awningInk.emissive.set('#90b1ba');
  const canopyTop=[[.02,.12],[.83,.80],[4.05,.80],[4.80,.12]];
  const hem=[[-.53,.60],[.52,1.44],[4.36,1.44],[5.32,.60]];
  for(let i=1;i<hem.length;i++){
    const [a,b]=[canopyTop[i-1],canopyTop[i]],[c,d]=[hem[i-1],hem[i]];
    const seg=wall(project(xy(...a)),project(xy(...b)));
    seg.box(cream,0,seg.length,3.40,3.98,.01,.16);
    seg.box(teal,-.02,seg.length+.02,3.97,4.06,-.03,.21);
    seg.box(gold,0,seg.length,3.42,3.47,.12,.18);
    if(i===2)text(seg,'FRENCH CRÊPES     FINE COFFEES',seg.length/2,3.69,.174,seg.length-.15,.22);
    for(let u=.12;u<seg.length;u+=.32)seg.box(burgundy,u-.042,u+.042,3.84,3.99,.16,.27);
    batch.quad(blue,p(a[0],3.42,a[1]),p(b[0],3.42,b[1]),p(d[0],2.57,d[1]),p(c[0],2.57,c[1]));
    const edge=wall(project(xy(...c)),project(xy(...d))),count=Math.ceil(edge.length/.21);
    edge.panel(awningInk,0,edge.length,2.51,2.61,.006);
    for(let j=0;j<count;j++){
      const l=j*edge.length/count,r=(j+1)*edge.length/count,m=(l+r)/2;
      edge.panel(blue,l,r,2.46,2.58);
      batch.quad(blue,edge.point(l,2.47,0),edge.point(r,2.47,0),edge.point(r-.02,2.426,0),edge.point(l+.02,2.426,0));
      batch.triangle(blue,edge.point(l+.02,2.427,0),edge.point(r-.02,2.427,0),edge.point(m,2.416,0));
    }
    if(i===2)text(edge,'BREAKFAST             LUNCH',edge.length/2,2.515,.012,edge.length-.24,.147);
  }
  // Public threshold, ordering bay and staff-side cooking counter.
  const floor=(mat,coords,y)=>batch.floor(mat,ring(coords).map(project),y);
  ground.floor(porcelain,ring([[5.44,.09],[7.79,.09],[7.79,-.49],[8.36,-.52],
    [8.36,-3.14],[4.92,-3.14],[4.92,-.53],[5.44,-.53]]).map(project),.099);
  floor(porcelain,[[.05,.04],[8.57,.04],[8.57,-4.98],[.05,-4.98]],.093);
  floor(cream,[[.02,.03],[8.61,.03],[8.61,-5],[.02,-5]],3.39);
  f.box(gold,.02,width,.09,3.40,-5.03,-4.97);
  for(const u of [0,width-.11])f.box(cream,u,u+.11,.095,3.41,-5,.04);
  f.box(dark,.20,4.70,.095,.94,-1.0,.035);
  f.box(steel,.18,4.72,.94,1.01,-1.04,.16);
  // Front gallery photo: three cooking plates behind a row of stainless pans.
  const batter=solid('#e6bd72'),toasted=solid('#bd8a4b'),china=solid('#eee7d5'),sauce=solid('#c48246');
  const brass=solid('#a69069',.38);
  steel.envMap=streetGlass.envMap;steel.metalness=.58;steel.roughness=.32;steel.envMapIntensity=1.1;
  function lathe(mat,u,d,profile,sides=24){
    const [x,,z]=p(u,1,d);turned(batch,mat,x,z,profile,sides);
  }
  for(const [i,u] of [.91,2.03,3.19].entries()){
    const [x,,z]=p(u,1,-.42);
    turned(batch,steel,x,z,[[1.012,.35],[1.12,.36],[1.13,.33]],26);
    turned(batch,iron,x,z,[[1.13,.343],[1.158,.343],[1.16,0]],26);
    if(i<2){
      turned(batch,batter,x,z,[[1.162,.302],[1.168,0]],36);
      for(let j=0;j<51;j++){
        const angle=j*2.400,pad=.281*Math.sqrt(j/51),r=.006+(j%5)*.002;
        const xx=x+pad*Math.cos(angle),zz=z+pad*Math.sin(angle);
        batch.triangle(toasted,[xx-r,1.17,zz],[xx+r,1.17,zz-.003],[xx,1.17,zz+r*.70]);
      }
    }
  }
  // Recessed ingredient rail: vessels sit below the front lip with ladles
  // in two of the pans. Each plate stack shares the same revolved profile.
  f.box(steel,.32,4.46,1.0,1.042,.08,.35);
  for(const [i,u] of [.61,1.29,2.24].entries()){
    lathe(steel,u,.197,[[1.045,.09],[1.22,.111],[1.242,.122],[1.247,.106],[1.216,.103]]);
    lathe(i===1?sauce:brass,u,.197,[[1.216,.104],[1.217,0]]);
    if(i!==1)beam(batch,steel,p(u,1.22,.19),p(u+.087,1.44,.13),.019);
  }
  for(let j=0;j<9;j++){
    const y=1.011+j*.017;
    lathe(china,3.98,-.24,[[y,.126],[y+.011,.179],[y+.015,.176],[y+.015,0]],30);
  }
  for(const [i,u] of [.45,.73,3.61].entries()){
    lathe(i===1?sauce:china,u,-.83,[[1.012,.05],[1.24,.051],[1.27,.03],[1.32,.013],[1.323,0]],12);
  }
  for(const u of [.63,2.08,3.54]){
    f.box(steel,u,u+.91,.36,.87,.035,.052);
    f.box(iron,u+.14,u+.66,.77,.795,.056,.095);
  }
  f.box(steel,.21,4.44,2.63,2.83,-1.13,-.69);
  f.box(lamp,.31,4.29,2.614,2.633,-.84,-.78);
  f.box(cream,4.59,4.83,.09,.99,-3.75,-.02);
  f.box(steel,4.54,4.87,.99,1.04,-3.78,.03);
  f.box(wood,4.60,8.52,.095,1.02,-4.17,-3.37);
  f.box(steel,4.54,8.56,1.02,1.10,-4.21,-3.30);
  f.box(dark,6.08,6.57,1.10,1.44,-3.78,-3.53);
  for(const [i,label] of ['SAVORY CREPES','SWEET CREPES','SPECIALTY CREPES'].entries()){
    const u=1.18+i*2.08;
    f.box(dark,u,u+1.99,1.93,3.02,-4.97,-4.89);
    text(f,label,u+.995,2.79,-4.87,1.75,.19,'#fff4d6','Arial, sans-serif');
    for(let j=0;j<6;j++)f.panel(cream,u+.18,u+1.59-(j%3)*.19,2.55-j*.09,2.56-j*.09,-4.879);
  }
  for(const u of [1.12,3.10,5.20,7.38])f.box(lamp,u,u+.40,3.32,3.37,-2.20,-1.98);
  // Tall burgundy pilasters frame a cream lattice above the entry pediment.
  const a=4.82,b=8.39,mid=(a+b)/2;
  f.box(dark,a,b,2.72,5.75,-.10,.03);
  const bottom=2.82,top=5.72;
  for(const sign of [-1,1]){
    for(let k=a-(top-bottom);k<b;k+=.26){
      const l=Math.max(a,k),r=Math.min(b,k+top-bottom);
      const y=u=>sign===1?bottom+u-k:top-u+k;
      if(r>l)beam(batch,gold,p(l,y(l),.09),p(r,y(r),.09),.048);
    }
  }
  for(const u of [a,b-.23]){
    f.box(burgundy,u,u+.23,.10,5.91,-.07,.28);
    f.box(cream,u+.047,u+.082,.31,5.74,.282,.306);
    f.box(burgundy,u-.14,u+.36,5.56,5.91,.08,.54);
    for(let j=0;j<6;j++){
      const flare=.16*(j/5)**2;
      f.box(burgundy,u-flare,u+.23+flare,5.25+j*.067,5.32+j*.067,.11,.34+flare);
    }
    f.box(gold,u-.04,u+.27,.32,.39,.12,.34);
  }
  f.box(cream,a+.19,5.38,.10,2.41,-.17,.08);
  f.box(cream,7.83,b-.18,.10,2.41,-.17,.08);
  f.box(burgundy,a+.12,b-.13,2.37,2.62,-.18,.28);
  gable(a+.15,b-.15,2.61,1.0,-.12,.44,true);
  gable(a-.36,b+.34,5.84,.83,-.62,.62);
  const oval=[];
  for(let i=0;i<=48;i++)oval.push([Math.cos(i*Math.PI/24),Math.sin(i*Math.PI/24)]);
  for(let i=1;i<oval.length;i++){
    const pt=(v,r,d)=>p(mid+1.33*r*v[0],4.81+.65*r*v[1],d);
    batch.triangle(gold,p(mid,4.81,.34),pt(oval[i-1],1,.34),pt(oval[i],1,.34));
    batch.triangle(teal,p(mid,4.81,.35),pt(oval[i-1],.96,.35),pt(oval[i],.96,.35));
  }
  text(f,'CRÊPE CAFÉ',mid,4.96,.363,2.27,.42,'#fbedd1','Georgia, serif',{archRise:.15});
  text(f,'SAN FRANCISCO',mid,4.53,.363,1.63,.17,'#fff1cb');
  // Cast-iron crêpe pan emblem and the paired menu frames at the entrance.
  const panInk=solid('#31565a');
  for(let i=1;i<oval.length;i++){
    const pt=v=>p(mid-.17+v[0]*.26,4.77+v[1]*.073,.365);
    batch.triangle(panInk,p(mid-.17,4.77,.365),pt(oval[i-1]),pt(oval[i]));
  }
  beam(batch,panInk,p(mid+.05,4.78,.368),p(mid+.51,4.84,.368),.035);
  for(const u of [5.05,8.04]){
    f.box(gold,u-.21,u+.20,.28,1.71,.10,.20);
    f.panel(dark,u-.18,u+.17,.32,1.67,.203);
    text(f,'CRÊPES',u,1.52,.208,.34,.10,'#f5e9b4');
    for(let j=0;j<9;j++)f.panel(cream,u-.14,u+.095+(j%3)*.02,1.35-j*.087,1.36-j*.087,.207);
  }
  // Timber gallery at the end return. Its underside and braces are visible
  // from the first-floor entrance, along the right of the boardwalk photo.
  const timber=solid('#887766');finishPierTimber(f,timber);
  f.box(timber,8.47,10.18,3.29,3.53,-5.85,1.09);
  for(const u of [8.56,10.08]){
    for(const d of [-5.67,-2.53,.93]){
      beam(batch,timber,p(u,3.49,d),p(u,4.54,d),.116);
    }
  }
  const rail=(a,b)=>{
    const seg=wall(project(xy(...a)),project(xy(...b)));
    seg.box(timber,0,seg.length,4.48,4.59,-.064,.064);
    seg.box(timber,0,seg.length,3.62,3.69,-.040,.04);
    const n=Math.ceil(seg.length/.167);
    for(let j=0;j<=n;j++)seg.box(timber,j*seg.length/n-.021,j*seg.length/n+.021,3.67,4.49,-.024,.024);
  };
  rail([8.48,1.03],[10.14,1.03]);rail([10.14,1.03],[10.14,-5.85]);
  for(const d of [-4.65,-1.90,.57])beam(batch,timber,p(8.49,2.25,d),p(10.05,3.34,d),.12);
}
