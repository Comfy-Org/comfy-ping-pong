// Pier 39 Level 1 leasing plan, D-03. Local metres along the lane-facing
// wall of mapped Building D (OSM 128240133), positive depth toward the lane.
import * as THREE from 'three';
import { buildCrepeMenu } from './Pier39CrepeMenu.js';
import plan from './Pier39EntrancePlan.json';
import {facadeLettering} from './FacadeLettering.js';
import {beam,finishPierTimber,pierGallerySpan,turned} from './WaterfrontFixtures.js';

const width=8.64,start=plan.buildingD[5],end=plan.buildingD[0];
const length=Math.hypot(end[0]-start[0],end[1]-start[1]);
const tx=(end[0]-start[0])/length,tz=(end[1]-start[1])/length;
const xy=(u,d)=>[start[0]+u*tx-d*tz,start[1]+u*tz+d*tx];
const ring=points=>points.map(([u,d])=>xy(u,d));
// Ground-level way 128240121 passes the left of D-03 before the crosswalk
// under high-level bridge 1232081322. The west edge follows Building P.
export const cafeBoardwalk=ring([[-5.7,-35.7],[-8.5,-35.1],[-8.8,-28.7],[-7.46,-23.8],
  [-7.45,-7.64],[-5.55,-7.19],[-5.48,2.82],[-7.85,2.83],[-7.86,14.87],
  [-9.25,15.72],[-9.22,18.21],[7.79,18.19],[7.77,17.14],[10.24,17.12],
  [10.21,3.45],[12.09,3.44],[12.10,.45],[5.38,.44],[4.80,.54],[4.18,1.11],
  [.82,1.11],[-.29,.36],[-.32,-21.88],[-1.21,-25.8],[-1.29,-27.7],[-3.51,-32.3]]);
// Only the documented front ordering space is represented behind the public door.
export const cafeEntry=ring([[5.44,1.64],[7.79,1.64],[7.79,-.49],[8.36,-.52],
  [8.36,-3.14],[4.92,-3.14],[4.92,-.53],[5.44,-.53]]);

// The fruit between the ingredient tin and the plates in the café gallery.
// All facets and leaves go into the existing static counter batches.
function windowPineapple(batch,point,solid,u,d,base) {
  const skin=[solid('#a18140'),solid('#937734'),solid('#b99243')];
  const leaf=solid('#627334'),fold=solid('#839047');
  const steps=12, rows=7, height=.173;
  const polar=(angle,y,r)=>point(u+r*Math.cos(angle),base+y,d+r*Math.sin(angle));
  const body=(row,angle,bump=0)=>{
    const h=row/rows;
    const radius=.048+.019*Math.sin(h*Math.PI)-.013*h+bump;
    return polar(angle,h*height,radius);
  };
  for(let row=0;row<rows;row++)for(let j=0;j<steps;j++){
    const a=j*Math.PI*2/steps+row*.16,b=a+Math.PI*2/steps;
    const corners=[body(row,a),body(row,b),body(row+1,b+.16),body(row+1,a+.16)];
    const eye=body(row+.48,(a+b)/2+.08,.004);
    for(let k=0;k<4;k++)batch.triangle(skin[(row+j+k)%3],corners[k],eye,corners[(k+1)%4]);
  }
  for(let i=0;i<15;i++){
    const a=i*2.4,outer=i<9,reach=outer ? .097 : .053;
    const root=polar(a,height-.009,.014),tip=polar(a,height+(outer ? .062 : .113),reach);
    const l=polar(a-.35,height+.039,.048),r=polar(a+.35,height+.039,.048);
    const mid=polar(a,height+.055,.052);
    batch.triangle(leaf,root,l,mid);
    batch.triangle(leaf,l,tip,mid);
    batch.triangle(fold,root,mid,r);
    batch.triangle(fold,r,mid,tip);
  }
}

export function buildCrepeCafe(batch,parent,wall,project,solid,streetGlass,ground,boardMaterial){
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
      // Slim joint between the front panes. The much heavier painted
      // posts belong at the bay corners (café gallery, cooking window).
      seg.box(steel,n/2-.0035,n/2+.0035,.37,2.37,.058,.071);
      text(seg,'SAVORY CREPES     LUNCH CREPES',n/2,1.22,.10,n-.18,.18);
    }
  }
  // One continuous canvas awning wraps the three sides of the bay.
  const binding=solid('#72a4ba');binding.emissive.set('#405762');
  const canopyTop=[[.02,.12],[.83,.80],[4.05,.80],[4.80,.12]];
  const hem=[[-.53,.60],[.52,1.44],[4.36,1.44],[5.32,.60]];
  for(let i=1;i<hem.length;i++){
    const [a,b]=[canopyTop[i-1],canopyTop[i]],[c,d]=[hem[i-1],hem[i]];
    const seg=wall(project(xy(...a)),project(xy(...b)));
    const span=seg.length;
    seg.box(cream,0,span,3.40,3.98,.01,.16);
    seg.box(teal,-.024,span+.024,4.085,4.13,-.04,.317);
    seg.box(cream,-.018,span+.018,3.98,4.086,-.02,.294);
    seg.box(teal,-.012,span+.012,3.957,3.984,.015,.274);
    seg.box(gold,0,span,3.42,3.46,.12,.185);
    // Blue-edged inset sign panels under red dentils with pale painted tips.
    seg.panel(binding,.057,span-.057,3.48,3.84,.168);
    seg.panel(cream,.074,span-.074,3.498,3.822,.173);
    text(seg,['FRENCH CRÊPES','FINE COFFEES','CRÊPES'][i-1],span/2,3.66,.181,
      (span-.15)*.79,.170,'#663c37');
    const blocks=Math.max(2,Math.round(span/.265));
    for(let j=0;j<blocks;j++){
      const u=(j+.5)*span/blocks;
      seg.box(burgundy,u-.059,u+.059,3.828,3.965,.16,.292);
      seg.panel(cream,u-.036,u+.036,3.848,3.947,.293);
      seg.panel(burgundy,u-.024,u+.024,3.862,3.940,.295);
    }
    const edge=wall(project(xy(...c)),project(xy(...d)));
    const lobes=Math.round(edge.length/.245), divisions=lobes*8;
    const cloth=(t,v)=>{
      const xTop=a[0]+(b[0]-a[0])*t, xHem=c[0]+(d[0]-c[0])*t;
      const dTop=a[1]+(b[1]-a[1])*t, dHem=c[1]+(d[1]-c[1])*t;
      const belly=Math.sin(Math.PI*v)*(.042+.012*Math.sin(Math.PI*t*lobes)**2);
      return p(xTop+(xHem-xTop)*v,3.43-.835*v-belly,dTop+(dHem-dTop)*v);
    };
    // A narrow stitched binding turns down from the sloped roof; a separate
    // valance hangs behind it, with one soft scallop per repeat in the photo.
    for(let j=0;j<divisions;j++){
      const t=j/divisions,next=(j+1)/divisions;
      for(let k=0;k<3;k++){
        const v=k/3,bottom=(k+1)/3;
        batch.quad(blue,cloth(t,v),cloth(next,v),cloth(next,bottom),cloth(t,bottom));
      }
      const hemHeight=u=>{
        const offset=2*((u*lobes)%1)-1;
        return 2.412-.077*Math.sqrt(Math.max(0,1-offset*offset));
      };
      const pt=(u,offset,depth)=>edge.point(u*edge.length,hemHeight(u)+offset,depth);
      batch.quad(blue,edge.point(t*edge.length,2.595,.003),edge.point(next*edge.length,2.595,.003),
        pt(next,.016,.011),pt(t,.016,.011));
      batch.quad(binding,pt(t,.016,.011),pt(next,.016,.011),pt(next,0,.012),pt(t,0,.012));
    }
    edge.box(binding,0,edge.length,2.584,2.600,-.003,.011);
    text(edge,['BREAKFAST','LUNCH','DINNER'][i-1],edge.length/2,2.478,.020,
      Math.min(1.34,edge.length-.15),.15);
  }
  // Public threshold, ordering bay and staff-side cooking counter.
  const floor=(mat,coords,y)=>batch.floor(mat,ring(coords).map(project),y);
  // The pier deck continues below the shop thresholds and upper gallery.
  floor(boardMaterial,[[-8,-9],[14,-9],[14,18.4],[-8,18.4]],.057);
  ground.floor(porcelain,ring([[5.44,.09],[7.79,.09],[7.79,-.49],[8.36,-.52],
    [8.36,-3.14],[4.92,-3.14],[4.92,-.53],[5.44,-.53]]).map(project),.099);
  floor(porcelain,[[.05,.04],[8.57,.04],[8.57,-4.98],[.05,-4.98]],.093);
  floor(cream,[[.02,.03],[8.61,.03],[8.61,-5],[.02,-5]],3.39);
  f.box(gold,.02,width,.09,3.40,-5.03,-4.97);
  for(const u of [0,width-.11])f.box(cream,u,u+.11,.095,3.41,-5,.04);
  f.box(dark,.20,4.70,.095,.94,-1.0,.035);
  f.box(steel,.18,4.72,.94,1.01,-1.04,.16);
  // Front gallery photo: three cooking plates behind a row of stainless pans.
  const china=solid('#eee7d5'),sauce=solid('#c48246');
  const brass=solid('#a69069',.38);
  // The cookware reflects the warm hood and the boardwalk visible through
  // the window. The six source views were captured at this counter in-game.
  const counterEnv=new THREE.TextureLoader().load(new URL('./textures/pier-39-crepe-counter.webp',import.meta.url).href);
  counterEnv.colorSpace=THREE.SRGBColorSpace;
  counterEnv.mapping=THREE.EquirectangularReflectionMapping;
  steel.envMap=counterEnv;steel.metalness=.82;steel.roughness=.24;steel.envMapIntensity=1.30;
  function lathe(mat,u,d,profile,sides=24){
    const [x,,z]=p(u,1,d);turned(batch,mat,x,z,profile,sides);
  }
  const crepeMap=new THREE.TextureLoader().load(new URL('./textures/pier-39-crepe.webp',import.meta.url).href);
  crepeMap.colorSpace=THREE.SRGBColorSpace;crepeMap.anisotropy=4;
  const cooked=new THREE.MeshStandardMaterial({map:crepeMap,roughness:.91});
  const crepe=new THREE.RingGeometry(0,.305,56,3);
  const vertices=crepe.attributes.position;
  for(let n=0;n<vertices.count;n++){
    const x=vertices.getX(n),y=vertices.getY(n);
    const angle=Math.atan2(y,x),rim=(Math.hypot(x,y)/.305)**2;
    const scale=1+rim*(.019*Math.sin(5*angle)+.012*Math.cos(9*angle));
    vertices.setXYZ(n,x*scale,y*scale,rim*(.003+.002*Math.sin(4*angle)));
  }
  crepe.computeVertexNormals();
  const bakelite=solid('#272626',.42);
  // The window photograph shows the black plates standing above a common
  // stainless chassis, with round heat controls on its front.
  f.box(steel,.39,3.71,1.014,1.121,-.846,-.045);
  f.box(iron,.40,3.70,1.019,1.034,-.050,-.039);
  for(const [i,u] of [.91,2.03,3.19].entries()){
    const [x,,z]=p(u,1,-.42);
    turned(batch,steel,x,z,[[1.12,.319],[1.128,.345],[1.138,.34]],32);
    const stem=wall(project(xy(u-.055,-.039)),project(xy(u+.055,-.039)));
    const knob=(r,depth,t)=>stem.point(.055+r*Math.cos(t),1.077+r*Math.sin(t),depth);
    for(let k=0;k<16;k++){
      const a=k*Math.PI/8,b=(k+1)*Math.PI/8;
      batch.quad(iron,knob(.047,0,a),knob(.047,0,b),knob(.041,.028,b),knob(.041,.028,a));
      batch.triangle(bakelite,knob(0,.028,0),knob(.041,.028,a),knob(.041,.028,b));
    }
    stem.panel(cream,.052,.058,1.095,1.11,.029);
    turned(batch,iron,x,z,[[1.13,.343],[1.158,.343],[1.16,0]],26);
    if(i>0){
      const pancake=new THREE.Mesh(crepe,cooked);
      pancake.rotation.set(-Math.PI/2,0,1.72*i);
      pancake.position.set(x,1.162,z);
      parent.add(pancake);
    }
  }
  // Banana coins gather at one edge of the right-hand crêpe in the window photo.
  const fruit=solid('#f3df9c'),seeds=solid('#c0a267');
  const slices=[[-.11,-.17,.033],[-.045,-.20,.036],[.035,-.16,.033],[.099,-.178,.031],
    [.158,-.126,.034],[.196,-.074,.032],[.132,-.055,.034],[.191,.006,.030],[.225,.045,.033]];
  for(const [du,dd,radius] of slices){
    const u=3.19+du,d=-.42+dd;
    lathe(fruit,u,d,[[1.166,radius*.90],[1.173,radius],[1.184,radius*.96],[1.186,0]],13);
    for(let j=0;j<3;j++){
      const a=j*2*Math.PI/3+du*11, x=.006*Math.cos(a), z=.006*Math.sin(a);
      batch.triangle(seeds,p(u+x,1.1865,d+z),p(u+x+.0025,1.1865,d+z-.001),p(u+x,1.1865,d+z+.002));
    }
  }
  // Recessed ingredient rail: vessels sit below the front lip with ladles
  // in two of the pans. Each plate stack shares the same revolved profile.
  f.box(steel,.32,4.46,1.0,1.042,.08,.35);
  // From the boardwalk the lidded tin is to the left, the open tin and
  // fruit are in front of the griddles, and the stacked plates are to the right.
  for(const [i,u] of [1.02,2.21].entries()){
    const d=i===0 ? .08 : .19;
    lathe(steel,u,d,[[1.044,.096],[1.052,.109],[1.22,.116],[1.233,.125],
      [1.252,.125],[1.256,.118],[1.253,.109],[1.231,.107]]);
    if(i===0){
      lathe(steel,u,d,[[1.255,.128],[1.262,.128],[1.268,.10],[1.270,0]]);
      const handle=[[u-.045,1.27,d],[u-.038,1.301,d],[u+.039,1.301,d],[u+.046,1.27,d]];
      for(let k=1;k<handle.length;k++)beam(batch,steel,p(...handle[k-1]),p(...handle[k]),.009);
    }else{
      lathe(brass,u,d,[[1.213,.108],[1.213,0]]);
      beam(batch,wood,p(u+.017,1.212,d),p(u-.060,1.345,d-.021),.021);
      beam(batch,steel,p(u+.034,1.218,d),p(u+.119,1.266,d-.038),.012);
    }
  }
  windowPineapple(batch,p,solid,2.65,.21,1.043);
  // Closely nested rims have a narrow shaded lip. Only the top plate
  // needs its full dish; the stack underneath is a single outer profile.
  const plates=[[1.011,.119]];
  for(let i=0;i<34;i++){
    const y=1.022+i*.0067;
    plates.push([y,.158],[y+.0039,.179],[y+.0056,.180],[y+.0066,.173]);
  }
  plates.push([1.25,.165],[1.246,.141],[1.244,0]);
  lathe(china,3.73,.04,plates,36);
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
  buildCrepeMenu(parent,f,{iron,wood,cream,steel},counterEnv);
  for(const u of [1.12,3.10,5.20,7.38])f.box(lamp,u,u+.40,3.32,3.37,-2.20,-1.98);
  // Tall burgundy pilasters frame a cream lattice above the entry pediment.
  const a=4.82,b=8.39,mid=(a+b)/2;
  // The boardwalk photo shows two planes of narrow painted lath rising
  // into the arched hood. Strip width and spacing are scaled from the door.
  const bottom=2.82,soffit=5.84,archHalf=.84;
  const crown=u=>soffit+.30*Math.sqrt(Math.max(0,1-((u-mid)/archHalf)**2));
  f.box(dark,a,b,2.72,soffit,-.10,.03);
  for(let i=0;i<24;i++){
    const u=mid-archHalf+2*archHalf*i/24,v=u+2*archHalf/24;
    batch.quad(dark,p(u,soffit,.03),p(v,soffit,.03),p(v,crown(v),.03),p(u,crown(u),.03));
  }
  const rearLath=solid('#bf9e64');rearLath.emissive.set('#6c5b43');
  for(const slope of [-1,1]){
    for(let k=a-3.35;k<b+3.35;k+=.183){
      const at=y=>k+slope*(y-bottom);
      const left=bottom+slope*(a-k),right=bottom+slope*(b-k);
      const lo=Math.max(bottom,Math.min(left,right)),hi=Math.min(soffit+.30,Math.max(left,right));
      if(hi<=lo || lo>=crown(at(lo)))continue;
      let end=hi;
      if(hi>crown(at(hi))){
        let lower=lo,upper=hi;
        for(let j=0;j<12;j++){
          const y=(lower+upper)/2;
          if(y<=crown(at(y)))lower=y;else upper=y;
        }
        end=lower;
      }
      const depth=slope===1?.099:.069;
      beam(batch,slope===1?gold:rearLath,p(at(lo),lo,depth),p(at(end),end,depth),.032);
    }
  }
  // The flared capitals have rounded projecting cheeks above each pilaster.
  const bead=solid('#ac4941');bead.emissive.set('#71322e');
  const recess=solid('#752e2c');recess.emissive.set('#4d211e');
  for(const u of [a,b-.23]){
    const center=u+.115;
    f.box(burgundy,u,u+.23,.10,5.48,-.07,.28);
    for(const dx of [-.068,.068])f.box(cream,center+dx-.008,center+dx+.008,.34,5.38,.282,.293);
    f.box(gold,u-.04,u+.27,.32,.39,.12,.34);
    const profile=[
      [5.28,.123,.306],[5.32,.146,.336],[5.35,.146,.337],[5.375,.127,.318],
      [5.45,.132,.325],[5.51,.150,.348],[5.58,.185,.391],[5.65,.237,.457],
      [5.71,.284,.513],[5.76,.300,.527],[5.79,.310,.539],[5.83,.314,.539],
    ];
    const ring=([y,r,d])=>[[center-r,y,.12],[center+r,y,.12],[center+r,y,d-.034],
      [center+r-.026,y,d],[center-r+.026,y,d],[center-r,y,d-.034]];
    for(let j=1;j<profile.length;j++){
      const prev=ring(profile[j-1]),next=ring(profile[j]);
      for(let i=0;i<prev.length;i++){
        const n=(i+1)%prev.length;
        batch.quad(burgundy,p(...prev[i]),p(...prev[n]),p(...next[n]),p(...next[i]));
      }
      for(const side of [-1,1]){
        const flute=([y,r,d],offset)=>p(center+side*(r-offset),y,d+.004);
        beam(batch,bead,flute(profile[j-1],.034),flute(profile[j],.034),.024);
        beam(batch,recess,flute(profile[j-1],.063),flute(profile[j],.063),.013);
      }
    }
    f.box(burgundy,center-.321,center+.321,5.83,5.88,.10,.55);
  }
  f.box(cream,a+.19,5.38,.10,2.41,-.17,.08);
  f.box(cream,7.83,b-.18,.10,2.41,-.17,.08);
  f.box(burgundy,a+.12,b-.13,2.37,2.62,-.18,.28);
  gable(a+.15,b-.15,2.61,1.0,-.12,.44,true);
  // Behind the lower pediment the photograph shows a shaded timber tympanum.
  // Its front sits ahead of the lattice and back from the projecting trim.
  const fanLeft=a+.15,fanRight=b-.15,fanBase=2.61;
  batch.triangle(dark,p(fanLeft,fanBase,.148),p(fanRight,fanBase,.148),p(mid,fanBase+1,.148));
  const fanShade=solid('#4e4540');fanShade.emissive.set('#322b27');
  for(let x=fanLeft+.14;x<fanRight;x+=.14){
    const h=1-Math.abs((x-mid)/(mid-fanLeft));
    f.panel(fanShade,x-.007,x+.007,fanBase,fanBase+h,.151);
  }

  // The entry fan sits between two red corbels with painted scrolls.
  // Stack the narrow curved fascia pieces so their stepped edges catch light.
  const trimBlue=solid('#49899e'),trimWhite=solid('#f5edda');
  trimBlue.emissive.set('#497789');
  for(let i=0;i<24;i++){
    const edge=(j,dy,depth)=>{
      const t=j/24,arch=.21*Math.sin(Math.PI*t);
      return p(a+.33+t*(b-a-.66),2.40+arch+dy,depth);
    };
    for(const [mat,lo,hi,d] of [[trimBlue,0,.052,.405],[cream,.052,.16,.385],[trimWhite,.16,.207,.397]]){
      batch.quad(mat,edge(i,lo,d),edge(i+1,lo,d),edge(i+1,hi,d),edge(i,hi,d));
    }
  }
  for(const u of [a+.25,b-.25]){
    f.box(burgundy,u-.17,u+.17,2.50,2.98,.21,.46);
    const direction=u<mid?-1:1;
    const scroll=t=>{
      const angle=t*1.60*Math.PI,r=.16*(1-t)+.022;
      return p(u+direction*r*Math.cos(angle),2.73+r*Math.sin(angle),.47);
    };
    for(let k=0;k<21;k++)beam(batch,cream,scroll(k/21),scroll((k+1)/21),.028);
  }
  // The hood projects on the two corbels. Its center soffit arches up
  // over the oval, leaving the lattice visible behind it.
  const left=a-.36,right=b+.36;
  gable(left,right,soffit,.83,-.62,.62,true);
  const cuts=[left];
  for(let j=0;j<=20;j++)cuts.push(mid+archHalf*Math.cos(Math.PI*(1-j/20)));
  cuts.push(right);
  const lower=crown;
  const upper=u=>soffit+.83*(1-Math.abs((u-mid)/(right-mid)));
  for(let j=1;j<cuts.length;j++){
    const x=cuts[j-1],y=cuts[j];
    batch.quad(cream,p(x,lower(x),.622),p(y,lower(y),.622),
      p(y,upper(y),.622),p(x,upper(x),.622));
    batch.quad(gold,p(x,lower(x),.02),p(y,lower(y),.02),
      p(y,lower(y),.622),p(x,lower(x),.622));
  }
  for(const [lo,hi] of [[left,mid-archHalf],[mid+archHalf,right]]){
    f.box(trimBlue,lo-.025,hi+.025,soffit-.073,soffit-.015,.04,.69);
    f.box(trimWhite,lo-.032,hi+.032,soffit-.015,soffit+.054,.04,.70);
  }
  const oval=[];
  for(let i=0;i<=48;i++)oval.push([Math.cos(i*Math.PI/24),Math.sin(i*Math.PI/24)]);
  const enamel=solid('#4296a9');enamel.emissive.set('#356674');
  for(let i=1;i<oval.length;i++){
    const pt=(v,r,d)=>p(mid+1.33*r*v[0],4.81+.65*r*v[1],d);
    const prev=oval[i-1],next=oval[i];
    batch.quad(burgundy,pt(prev,1,.205),pt(next,1,.205),pt(next,1,.326),pt(prev,1,.326));
    batch.quad(gold,pt(prev,1,.326),pt(next,1,.326),pt(next,.982,.351),pt(prev,.982,.351));
    batch.triangle(enamel,p(mid,4.81,.351),pt(prev,.982,.351),pt(next,.982,.351));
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
    for(let i=1;i<oval.length;i++){
      const pt=(v,r,d)=>p(u+v[0]*.245*r,1.91+v[1]*.135*r,d);
      batch.triangle(gold,p(u,1.91,.218),pt(oval[i-1],1,.218),pt(oval[i],1,.218));
      batch.triangle(teal,p(u,1.91,.22),pt(oval[i-1],.90,.22),pt(oval[i],.90,.22));
    }
    f.box(gold,u-.21,u+.20,.28,1.71,.10,.20);
    f.panel(dark,u-.18,u+.17,.32,1.67,.203);
    text(f,'CRÊPES',u,1.52,.208,.34,.10,'#f5e9b4');
    for(let j=0;j<9;j++)f.panel(cream,u-.14,u+.095+(j%3)*.02,1.35-j*.087,1.36-j*.087,.207);
  }
  // OSM upper way 555717466 turns at the right pilaster, then runs along
  // Building E. Bridge 1232081322 crosses the lane beyond its far corner.
  const timber=solid('#927d65'),fascia=solid('#685b4e');
  finishPierTimber(f,timber,fascia);
  const gallerySpan=(start,end,halfWidth,rails)=>pierGallerySpan(
    wall(project(xy(...start)),project(xy(...end))),halfWidth,rails,timber,fascia);
  // Pier39UpperWalk owns the full span beside C, including its open
  // doorway. Start the return at the outside of that 2.06 m walkway
  // so neither a second guard nor its posts cut through the approach.
  gallerySpan([12.71,1.68],[9.28,1.61],.86,[-1,1]);
  gallerySpan([9.28,1.61],[8.75,15.41],.93,[-1,1]);
  gallerySpan([8.75,15.41],[6.51,16.73],.92,[-1,1]);
  gallerySpan([6.51,16.73],[-7.0,17.01],.92,[-1,1]);
  // The photographed knee brace rises above head height. The supports along
  // E sit against its wall, outside the public lower walkway.
  timber.emissive.set('#302a22');fascia.emissive.set('#211d19');
  for(const d of [4.38,9.04,11.48,14.03]){
    f.box(fascia,10.68,10.88,.065,3.32,d-.10,d+.10);
    beam(batch,timber,p(10.73,2.11,d),p(8.46,3.26,d),.145);
  }
  beam(batch,timber,p(8.45,2.03,.11),p(8.46,3.25,1.62),.14);
  // Blue-banded transom and glazed leaves under the gallery in the
  // boardwalk photograph, set against the remaining end wall of Building D.
  f.box(cream,width,12.62,.09,3.41,-.17,0);
  f.box(teal,width,12.62,2.52,2.64,.015,.105);
  for(const u of [8.92,9.91,10.90,11.85]){
    f.panel(streetGlass,u,u+.68,.23,2.45,.025);
    f.box(cream,u-.06,u,.10,2.49,.04,.12);
    f.box(cream,u+.68,u+.74,.10,2.49,.04,.12);
  }
}
