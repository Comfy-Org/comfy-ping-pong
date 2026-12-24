// Building C, OSM 128240130. The south elevation follows the restaurant's
// exterior photograph. Storey heights and window subdivisions are estimated.
import * as THREE from 'three';
import {buildDiningRoom,diningRoofHeight,door} from './CrabHouseDining.js';
import {GroundSunMask} from './GroundSunMask.js';
import {pier39Courses} from './Pier39WestEntrance.js';
import {facadeLettering} from './FacadeLettering.js';
import {beam, bikeHoop, turned} from './WaterfrontFixtures.js';

const outline=[[-26.77,-16.55],[-34.29,-16.47],[-35.98,-18.76],[-38.29,-22.03],
  [-55.37,-22.38],[-55.36,-20.88],[-55.41,-19.04],[-55.32,-16.09],[-56.42,-14.91],
  [-56.56,-8.87],[-46.59,-8.69],[-44.53,-10.67],[-26.93,-10.41]];
const posts=[-52.96,-48.44,-43.92,-39.40];
const westDepth=u=>-22.03+(u+38.29)*.35/17.08;
export function addCrabHouseObstacles(block){
  for(const u of posts){
    const d=westDepth(u)+.51;
    block('Crab House arcade column',u-.14,d-.14,u+.14,d+.14);
  }
  block('Crab House bicycle stand',-60.43,-16.65,-59.53,-16.53,.05);
}

function porthole(batch,face,u,y,r,glass,gold,trim,offset=0){
  const profile=[[0,.045,glass],[.77,.045,glass],[.80,.095,gold],[.92,.10,gold],[1,.037,trim]];
  for(let i=1;i<profile.length;i++){
    const [inner,z0]=profile[i-1],[outer,z1,mat]=profile[i];
    for(let j=0;j<24;j++){
      const pt=(step,k,z)=>face.point(u+k*r*Math.cos(step*Math.PI/12),y+k*r*Math.sin(step*Math.PI/12),z+offset);
      const a=pt(j,inner,z0),b=pt(j,outer,z1),c=pt(j+1,outer,z1);
      if(inner===0)batch.triangle(mat,a,b,c);
      else batch.quad(mat,a,b,c,pt(j+1,inner,z0));
    }
  }
}

// The restaurant's upper walk photos show a striped quarter-round hood
// above the serving windows and a shorter one at the door. Radii and the
// spacing of the two glazed shutters are estimates relative to the jambs.
function galleryHood(f,a,b,hem,cream,navy){
  const stripes=2*Math.round((b-a)/.31)+1;
  const arc=(u,j)=>f.point(u,hem+.59*Math.sin(j*Math.PI/14),.09+.83*Math.cos(j*Math.PI/14));
  for(let i=0;i<stripes;i++){
    const l=a+(b-a)*i/stripes,r=a+(b-a)*(i+1)/stripes;
    for(let j=0;j<7;j++){
      f.batch.quad(i%2?cream:navy,arc(l,j),arc(r,j),arc(r,j+1),arc(l,j+1));
      if(i===0 || i===stripes-1){
        const x=i===0?a:b;
        f.batch.triangle(navy,f.point(x,hem,.09),arc(x,j),arc(x,j+1));
      }
    }
    const edge=(x,y)=>f.point(x,hem-y,.92);
    f.batch.quad(navy,arc(l,0),arc(r,0),edge(r,.12),edge(l,.12));
    f.batch.quad(cream,edge(l,.12),edge(r,.12),edge(r,.15),edge(l,.15));
  }
}

function servingFront(f,siding,trim,kick,iron,glass,navy){
  const n=f.length;
  f.box(siding,0,n,3.55,4.57,-.12,.06);
  f.box(kick,0,n,3.57,4.05,-.13,.08);
  f.box(siding,0,n,6.01,6.53,-.12,.06);
  const half=n/2;
  // Recess both sash grids into the closed service core, keeping the
  // existing public entrance on the other side of the angled return.
  for(const [a,b] of [[0,.84],[half-.31,half+.31],[n-.65,n]]){
    f.box(siding,a,b,4.57,6.01,-.14,.06);
    f.box(siding,a,b,6.53,6.95,-.12,.06);
  }
  for(const [a,b] of [[.84,half-.31],[half+.31,n-.65]]){
    f.panel(iron,a,b,4.57,6.01,-.158);
    f.panel(glass,a,b,4.57,6.01,-.14);
    for(let i=0;i<=6;i++){
      const u=a+(b-a)*i/6;
      f.box(trim,u-.032,u+.032,4.57,6.01,-.145,-.06);
    }
    for(let i=0;i<=3;i++){
      const y=4.57+i*.48;
      f.box(trim,a,b,y-.044,y+.044,-.15,-.045);
    }
    f.box(trim,a-.12,b+.12,4.48,4.58,-.14,.18);
    f.panel(glass,a,b,6.53,6.95,-.075);
    for(let i=0;i<=4;i++){
      const x=a+(b-a)*i/4;
      f.box(trim,x-.036,x+.036,6.53,6.95,-.09,.04);
    }
    for(const y of [6.53,6.95])f.box(trim,a,b,y-.04,y+.04,-.09,.06);
  }
  galleryHood(f,.65,n-.48,5.94,trim,navy);
}

export function buildCrabHouse(batch,parent,front,point,wall,solid,glass,timber,boards,paving){
  const siding=pier39Courses(solid,front,false),trim=solid('#f5f4ea'),kick=solid('#792e24');
  const roof=pier39Courses(solid,front,true), iron=solid('#252a28'),gold=solid('#b29c64',.46);
  const navy=solid('#1b2232'),shade=pier39Courses(solid,front,false,true);
  trim.emissive.set('#9a9b98');
  siding.emissive.set('#b1b5b9');
  shade.emissive.set('#595e66');
  shade.color.set('#aaaeb6');
  const timberStart=batch.parts.get(timber)?.length??0;
  const portGlass=glass.clone();
  portGlass.color.set('#76958d');
  const clearGlass=new THREE.MeshStandardMaterial({color:'#9fc4d2',transparent:true,opacity:.19,
    depthWrite:false,roughness:.26,side:THREE.DoubleSide});
  const ceiling=solid('#fff9e9');ceiling.emissive.set('#b0a99e');
  // Keep the dining ceiling and its collision plane. Thicken the roof
  // towards the ridge to match the steeper rake in the marina photograph.
  const ridge=-14.92,top=d=>diningRoofHeight(d)+.55-.058*Math.abs(d-ridge);
  const at=([u,d],y)=>front.point(u,y,d);
  // Intersect adjacent offset lines so the eaves meet at the corners,
  // including the deeper overhang above the marina windows.
  const offsets=outline.map(([u,d],i)=>{
    const [x,z]=outline[(i+1)%outline.length],len=Math.hypot(x-u,z-d);
    return [(d-z)/len,(x-u)/len,i===3?.35:.19];
  });
  const eaves=outline.map(([u,d],i)=>{
    const [x,z,h]=offsets.at(i-1),[a,b,k]=offsets[i],det=x*b-z*a;
    if(Math.abs(det)<.01)return [u+a*k,d+b*k];
    return [u+(h*b-k*z)/det,d+(k*x-h*a)/det];
  });
  function roofPlane(ring,mat,level){
    for(const sign of [-1,1]){
      const half=[];
      for(let i=0;i<ring.length;i++){
        const a=ring[i],b=ring[(i+1)%ring.length];
        if(sign*(a[1]-ridge)>=0)half.push(a);
        if((a[1]-ridge)*(b[1]-ridge)<0){
          const t=(ridge-a[1])/(b[1]-a[1]);
          half.push([a[0]+t*(b[0]-a[0]),ridge]);
        }
      }
      batch.floor(mat,half.map(([u,d])=>point(u,d)),(x,z)=>
        level(-(x-front.origin[0])*front.tz+(z-front.origin[1])*front.tx));
    }
  }
  roofPlane(outline,ceiling,d=>diningRoofHeight(d)-.034);
  roofPlane(eaves,roof,d=>top(d)+.045);
  roofPlane(eaves,shade,d=>top(d)-.115);
  for(let i=0;i<eaves.length;i++){
    const a=eaves[i],b=eaves[(i+1)%eaves.length];
    const fascia=(l,r)=>batch.quad(trim,at(l,top(l[1])-.115),at(r,top(r[1])-.115),
      at(r,top(r[1])+.045),at(l,top(l[1])+.045));
    if((a[1]-ridge)*(b[1]-ridge)<0){
      const peak=[a[0]+(b[0]-a[0])*(ridge-a[1])/(b[1]-a[1]),ridge];
      fascia(a,peak);fascia(peak,b);
    }else fascia(a,b);
  }
  batch.floor(timber,outline.map(([u,d])=>point(u,d)),3.55);
  for(let i=0;i<outline.length;i++){
    const a=outline[i],b=outline[(i+1)%outline.length],face=wall(point(...a),point(...b));
    const n=face.length,hA=top(a[1]),hB=top(b[1]);
    // Exterior runs clockwise here. The material and its battens are visible
    // from the outside on the positive-depth face of the south elevation.
    const glazed=i<=3 || i===11;
    if(i===9){
      servingFront(face,siding,trim,kick,iron,glass,navy);
      batch.quad(siding,at(a,6.95),at(b,6.95),at(b,hB),at(a,hA));
    }else if(glazed){
      // Openings pierce the shell. The jambs carry both the interior reveal
      // and exterior casing so a player sees the same bay from either side.
      const entry=i===11, sill=4.65,head=6.35;
      const jamb=u=>(u-a[0])*n/(b[0]-a[0]);
      // Only the booth run opens onto the upper walk. The hall and
      // service walls beside the entry are solid behind the siding.
      const runs=entry?[[jamb(-38.15),n]]:[[0,n]];
      for(const [begin,end] of runs){
        face.box(siding,begin,end,3.55,sill,-.04,.04);
        face.box(kick,begin,end,3.57,3.94,-.05,.052);
        const count=i===3?5:Math.max(1,Math.round((end-begin)/2.85));
        for(let j=0;j<count;j++){
          const left=begin+(end-begin)*j/count,right=begin+(end-begin)*(j+1)/count;
          const inset=Math.min(.20,(right-left)*.18);
          face.box(siding,left,left+inset,sill,head,-.07,.05);
          face.box(siding,right-inset,right,sill,head,-.07,.05);
          face.panel(clearGlass,left+inset,right-inset,sill,head,0);
          const mid=(left+right)/2;
          face.box(trim,mid-.026,mid+.026,sill,head,-.04,.06);
          for(const x of [left+inset,right-inset])
            face.box(trim,x-.037,x+.037,sill,head,-.034,.095);
          face.box(iron,left+inset,right-inset,head-.07,head,-.055,.05);
          face.box(trim,left+inset,right-inset,sill-.055,sill+.026,-.09,.09);
        }
      }
      if(entry){
        const [left,right]=door.map(jamb);
        for(const [l,r] of [[0,left],[right,jamb(-38.15)]]){
          face.box(siding,l,r,3.55,head,-.04,.04);
          face.box(kick,l,r,3.57,4.05,-.05,.052);
        }
        face.box(trim,left-.07,left,3.84,head,-.09,.12);
        face.box(trim,right,right+.07,3.84,head,-.09,.12);
        face.box(iron,left,right,6.08,head,-.06,.06);
        galleryHood(face,left-.32,right+.32,6.24,trim,navy);
        galleryHood(face,jamb(-38.15)+.08,n-.12,6.25,trim,navy);
      }
      batch.quad(siding,at(a,head),at(b,head),at(b,hB),at(a,hA));
    }else{
      batch.quad(siding,at(a,3.55),at(b,3.55),at(b,hB),at(a,hA));
      face.box(kick,0,n,3.57,3.94,-.05,.04);
    }
    if((a[1]-ridge)*(b[1]-ridge)<0){
      const peak=(ridge-a[1])/(b[1]-a[1])*n;
      batch.triangle(siding,face.point(0,hA,0),face.point(n,hB,0),face.point(peak,top(ridge),0));
    }
    if(i===12){
      const inside=wall(point(...b),point(...a));
      const plaque=inside.length/2;
      inside.box(iron,plaque-.96,plaque+.96,6.42,7.16,-.01,.046);
      facadeLettering(parent,inside,'CRAB HOUSE',plaque,6.8,.051,1.75,.22,'#e4d3ae','Georgia, serif');
      for(let j=0;j<5;j++)porthole(batch,inside,(j+.55)*inside.length/5,5.34,.144,glass,gold,iron,.10);
    }
    face.box(trim,0,.105,3.94,hA-.08,-.046,.085);
    if(i===6 || i===8){
      const lamps=i===8?[.65,n-.63]:[n-.55];
      for(const u of lamps){
        const h=hA+(hB-hA)*u/n-.16;
        face.box(iron,u-.047,u+.047,h-.045,h+.05,0,.06);
        let prev=face.point(u,h,.045);
        for(let step=1;step<=6;step++){
          const t=step/6;
          const next=face.point(u,h+.16*Math.sin(t*Math.PI)-.06*t,.045+.265*t);
          beam(batch,iron,prev,next,.026);prev=next;
        }
        const [x,,z]=face.point(u,h,.31);
        turned(batch,iron,x,z,[[h-.18,.098],[h-.14,.093],[h-.055,.031]],12);
      }
    }
    if(i===8){
      for(const u of [n*.20,n*.82])porthole(batch,face,u,4.98,.245,portGlass,gold,iron);
    }
    if(i===6){
      // Broad center light and two narrower sliding lights under the shed hood.
      const left=.39,right=n-.24,span=right-left,sill=4.55,head=6.18;
      face.box(siding,left,right,3.94,sill,0,.49);
      face.box(kick,left,right,3.57,3.94,0,.49);
      face.box(trim,left,right,head,6.45,0,.49);
      face.box(iron,left,right,sill,head,.04,.42);
      face.panel(glass,left,right,sill,head,.425);
      for(const t of [0,.15,.33,.78,.91,1]){
        const u=left+t*span;
        face.box(trim,u-.022,u+.022,sill,head,.427,.49);
      }
      for(const u of [left,right])face.box(trim,u-.041,u+.041,sill,head,0,.51);
      face.box(trim,left-.055,right+.055,sill-.06,sill+.026,.41,.54);
      face.box(trim,left-.045,right+.045,head-.05,head+.044,.41,.51);
      batch.quad(roof,face.point(.20,6.39,.60),face.point(n-.10,6.39,.60),
        face.point(n-.10,6.63,-.04),face.point(.20,6.63,-.04));
    }
    if(i===7){
      porthole(batch,face,n*.5,4.98,.245,portGlass,gold,iron);
      face.box(trim,.05,n-.04,6.35,7.42,-.01,.05);
      face.panel(iron,.15,n-.14,6.44,7.37,.055);
      for(let y=6.47;y<7.37;y+=.084){
        batch.quad(trim,face.point(.15,y,.093),face.point(n-.14,y,.093),
          face.point(n-.14,y+.046,.058),face.point(.15,y+.046,.058));
      }
      face.box(trim,n*.5-.021,n*.5+.021,6.42,7.38,.055,.108);
    }
  }
  for(const [u,d,r,h] of [[-52.2,-14.16,.108,.86],[-47.91,-17.67,.13,.78]]){
    const [x,z]=point(u,d),y=top(d);
    turned(batch,iron,x,z,[[y-.09,r],[y+h,r],[y+h+.005,r*1.28],[y+h+.07,r*1.28]],12);
  }
  // The south roofline has a square exhaust hood between the two round stacks.
  const hoodU=-50.5,hoodD=-15.85,baseY=top(hoodD);
  front.box(iron,hoodU-.21,hoodU+.21,baseY-.11,baseY+.44,hoodD-.20,hoodD+.20);
  front.box(roof,hoodU-.36,hoodU+.32,baseY+.43,baseY+.78,hoodD-.27,hoodD+.28);
  const innerWall=[outline[0],outline[1],[-55.32,-16.09],outline[8],outline[9],outline[10],outline[11],outline[12],outline[0]];
  for(let i=1;i<innerWall.length;i++){
    const f=wall(point(...innerWall[i-1]),point(...innerWall[i]));
    f.box(shade,0,f.length,.07,3.55,-.025,.025);
    f.box(kick,0,f.length,.08,.31,-.03,.037);
    if(i===2){
      for(let u=.60;u+1.25<f.length;u+=3.16){
        f.box(iron,u-.07,u+1.31,1.28,2.43,-.035,.063);
        for(const x of [u,u+1.24])f.box(trim,x-.044,x+.044,1.29,2.42,.03,.116);
        f.box(trim,u-.085,u+1.325,1.25,1.36,.03,.145);
        f.box(trim,u-.07,u+1.31,2.35,2.43,.03,.12);
        f.panel(glass,u,u+1.24,1.36,2.35,.076);
        f.box(iron,u+.58,u+.64,1.36,2.35,.072,.097);
      }
    }
  }
  for(const u of posts){
    const d=westDepth(u)+.51;
    front.box(timber,u-.14,u+.14,-2.26,3.55,d-.14,d+.14);
    front.box(timber,u-.105,u+.105,3.27,3.55,d-.14,-16);
  }
  // Project just this building onto the existing concrete apron. Keep
  // the mask local to the overhang and clear of the neighbouring docks.
  const layers=[siding,roof,shade,kick].map(mat=>[batch.parts.get(mat),'#ffffff']);
  layers.push([batch.parts.get(timber).slice(timberStart),'#ffffff']);
  GroundSunMask.fromTriangles(layers,{
    origin:point(-61,-26),axisU:[front.tx,front.tz],axisV:[-front.tz,front.tx],
    size:[39,21],throwPerMetre:[.39,-.24],referenceHeight:.088,shade:[.49,.54,.63]
  },16).apply(paving,[1,0,0]);
  buildDiningRoom(batch,parent,front,point,wall,solid,boards,ceiling,glass,gold);
  bikeHoop(batch,wall(point(-59.98,-16.59),point(-58.98,-16.59)),gold);
}
