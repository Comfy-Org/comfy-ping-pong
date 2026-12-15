// Building C, OSM 128240130. The south elevation follows the restaurant's
// exterior photograph. Storey heights and window subdivisions are estimated.
import * as THREE from 'three';
import {buildDiningRoom,diningRoofHeight,door} from './CrabHouseDining.js';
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

export function buildCrabHouse(batch,parent,front,point,wall,solid,glass,timber,boards){
  const siding=solid('#efeee5'),trim=solid('#d0cec2'),kick=solid('#782e24');
  const roof=solid('#655d56'), iron=solid('#252a28'),gold=solid('#b29c64',.46);
  // White-painted boards retain some sky fill on the shaded marina side.
  siding.emissive.set('#595b58');trim.emissive.set('#555651');
  const portGlass=glass.clone();
  portGlass.color.set('#76958d');
  const clearGlass=new THREE.MeshStandardMaterial({color:'#cee2e5',transparent:true,opacity:.085,
    depthWrite:false,roughness:.26,side:THREE.DoubleSide});
  const ceiling=solid('#fff9e9');ceiling.emissive.set('#b0a99e');
  const ridge=-14.92,top=diningRoofHeight;
  const at=([u,d],y)=>front.point(u,y,d);
  // Split at the ridge so the roof over the stepped north footprint has
  // two planar pitches. Both polygons inherit the exact wall endpoints.
  for(const sign of [-1,1]){
    const half=[];
    for(let i=0;i<outline.length;i++){
      const a=outline[i],b=outline[(i+1)%outline.length];
      if(sign*(a[1]-ridge)>=0)half.push(a);
      if((a[1]-ridge)*(b[1]-ridge)<0){
        const t=(ridge-a[1])/(b[1]-a[1]);half.push([a[0]+t*(b[0]-a[0]),ridge]);
      }
    }
    const roofHeight=(x,z)=>{
      const d=-(x-front.origin[0])*front.tz+(z-front.origin[1])*front.tx;
      return top(d);
    };
    const ring=half.map(([u,d])=>point(u,d));
    batch.floor(roof,ring,(x,z)=>roofHeight(x,z)+.045);
    batch.floor(ceiling,ring,(x,z)=>roofHeight(x,z)-.034);
  }
  batch.floor(timber,outline.map(([u,d])=>point(u,d)),3.55);
  for(let i=0;i<outline.length;i++){
    const a=outline[i],b=outline[(i+1)%outline.length],face=wall(point(...a),point(...b));
    const n=face.length,hA=top(a[1]),hB=top(b[1]);
    // Exterior runs clockwise here. The material and its battens are visible
    // from the outside on the positive-depth face of the south elevation.
    const glazed=i<=3 || (i>=9 && i<12);
    if(glazed){
      // Openings pierce the shell. The jambs carry both the interior reveal
      // and exterior casing so a player sees the same bay from either side.
      const entry=i===11, sill=4.65,head=6.35;
      const jamb=u=>(u-a[0])*n/(b[0]-a[0]);
      const runs=entry?[[0,jamb(door[0])],[jamb(door[1]),n]]:[[0,n]];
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
          face.box(iron,mid-.024,mid+.024,sill,head,-.04,.05);
          face.box(iron,left+inset,right-inset,head-.07,head,-.055,.05);
          face.box(trim,left+inset,right-inset,sill-.055,sill+.026,-.09,.09);
        }
      }
      if(entry){
        const [left,right]=door.map(jamb);
        face.box(trim,left-.07,left,3.84,head,-.09,.12);
        face.box(trim,right,right+.07,3.84,head,-.09,.12);
        face.box(iron,left,right,6.08,head,-.06,.06);
        facadeLettering(parent,face,'CRAB HOUSE',(left+right)/2,6.22,.066,right-left-.10,.22,'#f4ece0');
      }
      batch.quad(siding,at(a,head),at(b,head),at(b,hB),at(a,hA));
    }else{
      batch.quad(siding,at(a,3.55),at(b,3.55),at(b,hB),at(a,hA));
      face.box(kick,0,n,3.57,3.94,-.05,.04);
      for(let y=4.08;y<Math.min(hA,hB);y+=.22)face.box(trim,0,n,y,y+.013,-.009,.008);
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
    beam(batch,trim,face.point(0,hA,.02),face.point(n,hB,.02),.11);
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
      const textCenter=n*.55;
      facadeLettering(parent,face,'Crab House',textCenter,6.61,.085,5.14,1.16,'#211f1c','"Brush Script MT", Georgia, serif',{weight:700});
      face.box(iron,textCenter-2.22,textCenter+2.22,5.96,6.17,.018,.09);
      facadeLettering(parent,face,'AT PIER 39  •  SAN FRANCISCO',textCenter,6.07,.096,4.18,.19,'#f2eee2','Georgia, serif');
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
    f.box(siding,0,f.length,.07,3.55,-.025,.025);
    if(i===2){
      for(let u=.60;u+1.25<f.length;u+=3.16){
        f.box(trim,u-.07,u+1.31,1.28,2.43,-.035,.073);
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
  buildDiningRoom(batch,parent,front,point,wall,solid,boards,ceiling,glass,gold);
  bikeHoop(batch,wall(point(-59.98,-16.59),point(-58.98,-16.59)),gold);
}
