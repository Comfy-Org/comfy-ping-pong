// Pier 29 Annex. The Port's historic-district survey gives the original block
// as 35 by 30 feet. Roof pitch, openings and ramp rise are photographic estimates.
// OSM way 95623733 locates the roof and the separate flat-roofed rear addition.
import * as THREE from 'three';
import {RoomReflectionProbe} from './RoomReflectionProbe.js';
import {pierPoint,pierCoordinates} from './PierOne.js';
import {allowFootprint} from './WalkableFootprint.js';
import {beam,turned} from './WaterfrontFixtures.js';

const angle=Math.atan2(2.40,12.46),cs=Math.cos(angle),sn=Math.sin(angle);
const point=(s,d)=>pierPoint([-1088.01+cs*s-sn*d,2.65+sn*s+cs*d]);
function local(x,z){
  const [u,v]=pierCoordinates(x,z);
  return [(u+1088.01)*cs+(v-2.65)*sn,-(u+1088.01)*sn+(v-2.65)*cs];
}
const rect=(a,b,c,d)=>[point(a,c),point(b,c),point(b,d),point(a,d)];
const apron=[-.3,16,-5.1,.79],outerWalk=[13.58,16,-.5,12.1];
const foot=[11.59,16,9.4,12.1],ramp=[11.59,13.52,2.55,10.2],landing=[11.59,13.52,.79,2.57];
const grade=d=>.071+.62*Math.max(0,Math.min(1,(10.2-d)/7.65));
const address={id:'belt-railroad-office',name:'Belt Railroad Office · Pier 29 Annex'};
export function beltOfficeZone(x,z){
  const [s,d]=local(x,z);
  if(d> -1.8 && [apron,outerWalk,foot,ramp,landing].some(([a,b,c,e])=>s>=a&&s<=b&&d>=c&&d<=e))return address;
}
export function allowBeltOffice(extend,colliders){
  // Recess the walking boundary around the projecting meter cabinet.
  const cabinetApron=[[-.3,7.02,-5.1,.79],[6.7,9,-5.1,.19],[8.69,16,-5.1,.79]];
  for(const area of [...cabinetApron,outerWalk,foot,ramp,landing])allowFootprint(rect(...area),extend,.10,.17);
  // Bridge the touching walk polygons only at the two open ends.
  for(const area of [[11.70,13.42,2.2,2.9],[11.7,13.42,9.1,10.8]])
    allowFootprint(rect(...area),extend,.06,.17);
  const block=(a,b,c,d,name)=>{
    const ring=rect(a,b,c,d);
    colliders.push({name,minX:Math.min(...ring.map(p=>p[0])),maxX:Math.max(...ring.map(p=>p[0])),
      minZ:Math.min(...ring.map(p=>p[1])),maxZ:Math.max(...ring.map(p=>p[1]))});
  };
  for(let d=.82;d<9.94;d+=.60)block(13.48,13.54,d,d+.57,'Annex ramp handrail');
  block(11.60,12.06,6.92,9.78,'Annex south service enclosure');
  block(11.60,13.52,.79,.85,'Annex landing rail');
  block(7.05,8.66,.20,.80,'Annex service cabinet');
}
function sash(w,m,x,half,lo,hi,depth,cols=2,rows=2){
  const a=x-half,b=x+half;
  w.box(m.wood,a,b,lo,hi,depth-.06,depth);
  w.panel(m.pane,a+.066,b-.066,lo+.075,hi-.075,depth+.01);
  for(let i=1;i<cols;i++){const u=a+2*half*i/cols;w.panel(m.wood,u-.023,u+.023,lo,hi,depth+.025);}
  for(let i=1;i<rows;i++){const y=lo+(hi-lo)*i/rows;w.panel(m.wood,a,b,y-.028,y+.028,depth+.028);}
  w.box(m.sill,a-.045,b+.045,lo-.075,lo,depth-.07,depth+.071);
}
// A single opaque street probe gives the five recessed lights a continuous
// reflection as the player passes. Its street distances are approximate.
function streetWindows(front,m){
  const [x,,z]=front.point(5.34,0,0);
  const probe=new RoomReflectionProbe(new URL('./textures/pier-35-street-probe.webp',import.meta.url).href,{
    origin:[x,z],axis:[front.tx,front.tz],min:[-65,-.2,-38],max:[65,24,38],capture:[0,3,0],
  });
  const pane=probe.apply(m.pane.clone(),{strength:.49,normalWeight:.42,blur:1.2});
  pane.color.set('#303a38');
  return {...m,pane};
}

function streetSash(w,m,x){
  // The meeting rail overlaps the lower sash. Both sit behind the plaster return.
  sash(w,m,x,.38,2.09,3.93,-.145,1,1);
  const left=x-.322,right=x+.322;
  w.box(m.wood,left,right,2.16,3.04,-.141,-.104);
  w.panel(m.pane,left+.035,right-.035,2.20,2.99,-.099);
  w.box(m.wood,left-.014,right+.014,3.00,3.055,-.143,-.081);
  w.box(m.sill,x-.425,x+.425,2.034,2.087,-.139,.051);
}

function diamond(batch,w,m,x,y){
  for(const [r,depth,mat] of [[.335,.026,m.tileBorder],[.269,.033,m.sill],[.225,.039,m.tileBorder],[.188,.045,m.green],[.095,.051,m.sill]]){
    batch.quad(mat,w.point(x-r,y,depth),w.point(x,y-r*1.13,depth),w.point(x+r,y,depth),w.point(x,y+r*1.13,depth));
  }
}
function upperWindows(batch,w,m,centre,count,pitch){
  const start=centre-count*pitch/2;
  w.panel(m.wood,start-.09,start+count*pitch+.09,5.18,7.01,.012);
  for(let i=0;i<count;i++){
    const x=start+(i+.5)*pitch;
    sash(w,m,x,pitch/2-.12,5.22,6.93,.07,2,2);
    if(i%3!==0){
      const bottom=5.74+(i%2)*.51;
      w.panel(m.blind,x-pitch/2+.20,x+pitch/2-.20,bottom,6.84,.085);
      for(let y=bottom;y<6.82;y+=.085)w.panel(m.wood,x-pitch/2+.20,x+pitch/2-.20,y,y+.012,.089);
    }
  }
  for(let i=0;i<=count;i++){
    const [x,,z]=w.point(start+i*pitch,0,.14);
    turned(batch,m.wood,x,z,[[5.11,.112],[5.24,.124],[5.34,.085],[6.66,.073],[6.80,.119],[7.01,.12]],8);
  }
}
function tileRoof(batch,wall,m){
  const corners=[[0,-.15],[12.59,-.15],[12.59,10.78],[0,10.78]];
  const inset=5.465,eave=7.04,rise=2.08;
  for(let i=0;i<4;i++){
    const w=wall(point(...corners[i]),point(...corners[(i+1)%4]));
    w.box(m.soffit,0,w.length,eave-.16,eave,-1.02,0);
    for(let x=.24;x<w.length-.12;x+=.42)w.box(m.wood,x,x+.080,eave-.207,eave-.15,-.86,-.08);
    const tileCount=Math.round(w.length/.235),width=w.length/tileCount;
    // Each course is clipped against the hips. The curved cap of each pan
    // stands above its two troughs and casts its own shading across the slope.
    for(let row=0;row<13;row++){
      const t0=row/13,t1=(row+1)/13;
      for(let j=Math.floor(t0*inset/width);j<tileCount-t0*inset/width;j++){
        const material=m.tile[(j*17+row*7+Math.floor(j/3)*3)%m.tile.length];
        const vertex=(k,t)=>{
          const u=Math.max(inset*t,Math.min(w.length-inset*t,(j+k/4)*width));
          const arch=[0,.036,.069,.036,0][k];
          return w.point(u,eave+rise*t+arch+(t===t0?.020:0),-inset*t);
        };
        for(let k=0;k<4;k++)batch.quad(material,vertex(k,t0),vertex(k+1,t0),vertex(k+1,t1),vertex(k,t1));
      }
    }
    beam(batch,m.tile[2],w.point(0,eave+.056,0),w.point(inset,eave+rise+.067,-inset),.14);
  }
  const w=wall(point(0,5.315),point(1,5.315));
  // Small clay-capped gable at the end of the ridge.
  w.box(m.brick,5.44,7.16,8.92,9.24,-.31,.31);
  for(const x of [5.44,7.16])batch.triangle(m.soffit,w.point(x,9.23,-.31),w.point(x,9.23,.31),w.point(x,9.46,0));
  for(const d of [-.38,.38])batch.quad(m.tile[2],w.point(5.38,9.22,d),w.point(7.24,9.22,d),w.point(7.24,9.48,0),w.point(5.38,9.48,0));
}
export function buildBeltOffice(batch,ground,wall,solid,concrete){
  const m={cream:solid('#e9e7dc'),sill:solid('#bdbaaa'),wood:solid('#4a4436'),soffit:solid('#5d5545'),
    pane:solid('#63757a',.26),blind:solid('#686456'),brick:solid('#a56b51'),green:solid('#48695b',.34),
    metal:solid('#838682',.46),cabinet:solid('#455548'),tileBorder:solid('#746958'),tile:['#965c45','#a66750','#ad7056','#a26951','#97634e'].map(c=>solid(c))};
  m.cream.emissive.set('#e6e2d8');m.cream.emissiveIntensity=.24;
  const face=(a,b)=>wall(point(...a),point(...b));
  const ring=[[.94,.80],[11.61,.80],[11.61,9.94],[.94,9.94]];
  const faces=ring.map((p,i)=>face(p,ring[(i+1)%4]));
  // Map the stucco continuously in metres. The top of the seven-metre texture
  // includes soft ambient shade from the overhang, independent of sun direction.
  const finish=new THREE.TextureLoader().load(new URL('./textures/belt-office-stucco.webp',import.meta.url).href);
  finish.colorSpace=THREE.SRGBColorSpace;
  finish.wrapS=THREE.RepeatWrapping;
  finish.repeat.set(1/4.8,1/7.04);
  finish.anisotropy=4;
  const plaster=m.cream.clone();
  plaster.map=plaster.emissiveMap=finish;
  plaster.userData={wallTiling:true,wallBasis:[faces[0].tx-faces[0].tz,faces[0].tz+faces[0].tx]};
  for(const w of faces){
    if(w===faces[0]){
      // Actual jambs and deep sills around the five lower sash windows.
      w.box(plaster,0,w.length,.045,7,-.27,-.20);
      for(const [lo,hi] of [[.045,2.09],[3.93,7]])w.box(plaster,0,w.length,lo,hi,-.20,0);
      let edge=0;
      for(let i=0;i<5;i++){
        const x=5.34+(i-2)*1.16;
        w.box(plaster,edge,x-.40,2.09,3.93,-.20,0);
        edge=x+.40;
      }
      w.box(plaster,edge,w.length,2.09,3.93,-.20,0);
    }else w.box(plaster,0,w.length,.045,7,-.14,0);
    for(const y of [.29,1.08,1.19])w.box(m.sill,0,w.length,y,y+.044,0,.035);
  }
  const [front,south,,north]=faces;
  const street=streetWindows(front,m);
  upperWindows(batch,front,street,5.34,5,1.16);
  for(let i=0;i<5;i++){
    const x=5.34+(i-2)*1.16;
    streetSash(front,street,x);
    for(const y of [4.01,5.07])for(let j=0;j<4;j++)front.panel(m.brick,x-.385+j*.194,x-.20+j*.194,y,y+.105,.028);
    diamond(batch,front,m,x,4.60);
  }
  // Folded cabinet doors and a small worn label are visible in the street view.
  front.box(m.sill,6.11,7.72,.07,.17,.02,.60);
  front.box(m.wood,6.11,7.72,.17,1.60,.02,.585);
  front.box(m.cabinet,6.11,7.72,1.56,1.60,.02,.60);
  for(const x of [6.52,7.31]){
    front.box(m.cabinet,x-.375,x+.375,.18,1.551,.585,.60);
    for(const y of [.40,1.27])front.box(m.wood,x-.36,x-.333,y,y+.082,.60,.612);
  }
  front.box(m.wood,6.76,6.82,.81,.95,.60,.618);
  front.box(m.metal,6.779,6.807,.83,.925,.618,.633);
  front.panel(m.sill,6.24,6.43,1.29,1.43,.603);
  for(const [a,b,y] of [[6.26,6.40,1.397],[6.26,6.32,1.363],[6.34,6.39,1.363],[6.26,6.366,1.337]])
    front.panel(m.cabinet,a,b,y,y+.006,.606);
  for(const x of [8.18,9.25,9.69]){
    const [px,,pz]=front.point(x,0,.26);
    turned(batch,m.sill,px,pz,[[.07,.081],[.55,.081],[.58,.105],[.64,.105],[.68,.068]],8);
  }
  beam(batch,m.metal,front.point(9.25,.57,.26),front.point(9.69,.57,.26),.089);
  upperWindows(batch,south,m,4.14,4,1.14);
  south.box(m.sill,.62,1.91,.68,3.10,0,.07);
  south.box(m.wood,.68,1.85,.70,3.04,.07,.086);
  south.panel(m.cabinet,.716,1.814,.726,3.005,.091);
  south.box(m.metal,.71,1.82,.686,.723,.075,.142);
  south.box(m.wood,1.60,1.684,1.56,1.76,.092,.108);
  south.box(m.metal,1.56,1.66,1.655,1.68,.108,.151);
  // Shallow folded hood with a turned-down lip, above the raised landing.
  for(const u of [.735,1.792])
    beam(batch,m.wood,south.point(u,3.06,.08),south.point(u,3.198,.339),.029);
  batch.quad(m.metal,south.point(.57,3.246,.01),south.point(1.96,3.246,.01),
    south.point(1.96,3.204,.39),south.point(.57,3.204,.39));
  south.box(m.wood,.57,1.96,3.165,3.205,.365,.39);
  for(const x of [3.28,5.38]){
    sash(south,m,x,.27,2.32,3.75,.055,1,2);
    batch.triangle(m.wood,south.point(x-.29,3.75,.05),south.point(x+.29,3.75,.05),south.point(x,3.84,.05));
  }
  // Utility enclosure and the remaining short steel stair behind the ramp.
  south.box(m.sill,6.12,8.98,.07,2.32,.03,.43);
  south.box(m.cabinet,6.25,8.85,.13,2.26,.43,.45);
  south.box(m.wood,7.91,8.92,4.08,6.21,0,.052);
  south.box(m.metal,7.77,9.04,3.97,4.09,0,1.06);
  for(let i=0;i<10;i++){
    const a=5.70+.215*i,h=2.43+i*.165;
    south.box(m.metal,a,a+.25,h-.048,h,.18,1.02);
  }
  beam(batch,m.metal,south.point(5.70,2.39,1.03),south.point(7.86,4.05,1.03),.090);
  beam(batch,m.metal,south.point(5.70,3.30,1.03),south.point(7.86,4.96,1.03),.045);
  for(const i of [0,4,9]){
    const a=5.70+.215*i,h=2.43+i*.165;
    beam(batch,m.metal,south.point(a,h,1.03),south.point(a,h+.89,1.03),.043);
  }
  upperWindows(batch,north,m,5.3,3,1.08);
  north.box(m.cream,6.63,8.19,4.99,6.91,.01,.38);
  sash(north,m,7.41,.65,5.20,6.80,.40,3,2);
  north.panel(m.wood,7.24,8.28,.09,2.66,.02);
  const rear=face([12.9,9.94],[12.9,14.03]);
  rear.box(m.cream,0,4.09,.045,7.43,-12.91,0);
  rear.box(m.sill,-.05,4.14,7.37,7.50,-12.98,.07);
  sash(rear,m,2.16,.43,4.91,6.08,.04,2,2);
  const rearNorth=face([-.01,14.03],[-.01,9.94]);
  for(const x of [1.02,2.95])sash(rearNorth,m,x,.73,4.85,6.27,.035,3,2);
  // The arrival court sees the long rear wall, with low clerestories and a
  // projecting canopy over the entrance at its northern end.
  const bayside=face([12.90,14.03],[-.01,14.03]);
  for(const u of [1.00,3.19,5.38,7.57,9.76,11.95])sash(bayside,m,u,.72,4.95,6.27,.035,3,2);
  for(const u of [1.35,4.16,6.97])sash(bayside,m,u,.95,2.91,3.31,.034,2,1);
  bayside.box(m.sill,9.85,12.68,2.67,2.84,.0,1.12);
  bayside.panel(m.wood,10.54,11.72,.11,2.62,.034);
  bayside.panel(m.pane,10.65,11.61,.36,2.48,.048);
  tileRoof(batch,wall,m);

  for(const area of [apron,outerWalk,foot])ground.floor(concrete,rect(...area),.071);
  ground.floor(concrete,rect(...ramp),(x,z)=>grade(local(x,z)[1]));
  ground.floor(concrete,rect(...landing),grade(2.55));
  const rail=face([13.51,.82],[13.51,10.20]);
  const profile=d=>grade(d+.82);
  for(const [a,b] of [[0,1.73],[1.73,9.38]]){
    batch.quad(m.sill,rail.point(a,.073,0),rail.point(b,.073,0),rail.point(b,profile(b),0),rail.point(a,profile(a),0));
    for(const h of [.50,.94])beam(batch,m.metal,rail.point(a,profile(a)+h,0),rail.point(b,profile(b)+h,0),.044);
  }
  for(let i=0;i<=7;i++){const d=9.38*i/7;beam(batch,m.metal,rail.point(d,profile(d),0),rail.point(d,profile(d)+.95,0),.046);}
  const end=face([11.61,.82],[13.51,.82]);
  for(const h of [.50,.94])beam(batch,m.metal,end.point(0,.691+h,0),end.point(end.length,.691+h,0),.044);
  end.box(m.sill,0,end.length,.066,.692,-.09,0);
}
