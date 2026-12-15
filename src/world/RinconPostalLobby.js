// Mission Street arm of the L-shaped public lobby. SF Landmark 107 records
// 208 ft long × 25 ft high. Width and fixture sizes are estimates from the plan
// and The wub's July 2023 northeast-facing photograph on Wikimedia Commons.
import * as THREE from 'three';
import { RoomReflectionProbe } from './RoomReflectionProbe.js';
import { allowFootprint } from './WalkableFootprint.js';

export const missionEnds = [[-201.2,-78.3],[-203.4,4.5]];
const length = Math.hypot(-2.2,82.8), tx = -2.2/length, tz = 82.8/length;
const start = 17.25, end = start+63.3984, front = -.68, back = -7.43;
const floorY = .272, ceiling = floorY+7.62;
const doors = [25.22,63.18];
const benches = [37.3,65.7];
const cases = [22.1,32.2,42.9,52.5,69.4];
const zone = {id:'rincon-annex-lobby',name:'Rincon Annex · Historic postal lobby'};

function ring(a,b,near,far) {
  return [[a,near],[b,near],[b,far],[a,far]].map(([u,d])=>
    [missionEnds[0][0]+tx*u-tz*d,missionEnds[0][1]+tz*u+tx*d]);
}
export function postalLobbyZone(x,z) {
  if(x < -204 || x > -193 || z < -62 || z > 3)return null;
  const dx=x-missionEnds[0][0], dz=z-missionEnds[0][1];
  const u=dx*tx+dz*tz,d=-dx*tz+dz*tx;
  return u>=start && u<=end && d>=back && d<=.42 ? zone : null;
}
export function postalFloor(ground,stone) {
  ground.floor(stone,ring(start,end,front,back),floorY);
  for(const u of doors)ground.floor(stone,ring(u-1.1,u+1.1,.56,front-.08),floorY);
}
export function allowPostalLobby(extend,colliders) {
  allowFootprint(ring(start,end,front,back),extend,.28,2);
  for(const u of doors)allowFootprint(ring(u-1.07,u+1.07,1.55,front-.85),extend,.26);
  const fixtures=[...benches.map(u=>[ring(u-.57,u+.57,-3.75,-4.61),'postal lobby bench']),
    ...cases.map(u=>[ring(u-1.17,u+1.17,front,front-.65),'postal exhibit case'])];
  for(const [corners,name] of fixtures){
    const xs=corners.map(p=>p[0]),zs=corners.map(p=>p[1]);
    colliders.push({minX:Math.min(...xs),maxX:Math.max(...xs),minZ:Math.min(...zs),maxZ:Math.max(...zs),name});
  }
}

// Original artwork by Anton Refregier. Atlas cropped/resized from Carol M.
// Highsmith's Jon B. Lovelace Collection, Library of Congress. Tile order is
// See public/rincon-mural-credits.txt for image IDs, creators and licenses.
// https://www.loc.gov/pictures/collection/highsm/item/2013630284/
function murals(w,parent) {
  const positions=[],uv=[];
  function panel(i,corners){
    const x=i%4/4,y=1-Math.floor(i/4)/6;
    const coords=[[x+.001,y-1/6+.001],[x+.249,y-1/6+.001],[x+.249,y-.001],[x+.001,y-.001]];
    for(const k of [0,1,2,0,2,3]){positions.push(...corners[k]);uv.push(...coords[k])}
  }
  function side(i,u,width,d,reverse=false){
    const half=width*(reverse?0.5:-0.5), a=u-half,b=u+half;
    panel(i,[w.point(a,4.25,d),w.point(b,4.25,d),w.point(b,6.48,d),w.point(a,6.48,d)]);
  }
  // Centers follow the numbered Rincon Annex Lobbies plan, measured from its
  // northeast end. Paintings face the aisle on opposite sides of the hall.
  for(const [i,u,width] of [[16,18.7,2.1],[17,22.2,4.98],[18,27.7,2.1],[0,32,4.98],[1,36.5,2.1],[2,41,4.98],[3,45.7,2.1],
    [4,50.1,4.98],[5,54.8,2.1],[6,59.2,4.98],[9,63.7,2.1],[7,68.3,4.98],[8,72.9,2.1]])side(i,u,width,back+.05,true);
  for(const [i,u,width] of [[10,77,4.4],[11,67.9,2.29],[12,58.4,5.64],
    [19,48.95,5.0],[20,20.48,4.9],[13,39.45,4.9],[14,29.97,4.9]])side(i,u,width,front-.05);
  panel(15,[w.point(start+.15,4.25,front-.2),w.point(start+.15,4.25,back+.2),
    w.point(start+.15,6.48,back+.2),w.point(start+.15,6.48,front-.2)]);
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  const map=new THREE.TextureLoader().load(new URL('./textures/rincon-murals.webp',import.meta.url).href);
  map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=8;
  const mesh=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({map,side:THREE.DoubleSide}));
  mesh.name='Refregier mural gallery';parent.add(mesh);
}

export function buildPostalLobby(w,parent,solid) {
  const plaster=solid('#e8e3d5'),green=solid('#839696',.36),dark=solid('#405653',.38);
  const brass=solid('#aa9871',.42), nickel=solid('#969b98',.31), terrazzo=solid('#96a08a',.26);
  const satin=solid('#8baba2',.35), joint=solid('#78877f',.42), foot=solid('#546461',.4);
  // Diffuse bounce and wall wash under the opaque roof.
  for(const [material,color,strength] of [[plaster,'#f5f1e9',.68],[green,'#bed2c9',.31],
    [nickel,'#d7ded9',.36],[brass,'#ccb68b',.34],[terrazzo,'#b7c4b6',.29],[dark,'#8d9d91',.19],
    [satin,'#bfd3c8',.32],[joint,'#9daea2',.26],[foot,'#929e94',.19]]){
    material.emissive.set(color);material.emissiveIntensity=strength;
  }
  const probe=new RoomReflectionProbe(new URL('./textures/rincon-postal-probe.webp',import.meta.url).href,{
    origin:missionEnds[0],axis:[tx,tz],min:[start,floorY,back],max:[end,ceiling,front],capture:[50,2,-4.1],
  });
  probe.apply(terrazzo,{strength:.62,blur:1.8,normalWeight:.25});
  probe.apply(green,{strength:.21,blur:2.5,normalWeight:.19});
  probe.apply(satin,{strength:.40,blur:2.2,normalWeight:.24});
  const milk=new THREE.MeshBasicMaterial({color:0xfff1cb}),day=new THREE.MeshBasicMaterial({color:0xd9e8ed});
  const box=(m,a,b,lo,hi,d1,d2)=>w.box(m,a,b,lo,hi,d1,d2);
  const flat=(m,a,b,d1,d2,y)=>w.batch.floor(m,ring(a,b,d1,d2),y);
  // Subtract both walk-through openings from the exterior shell and its glazing.
  for(const u of doors){
    const along=p=>(p[0]-w.origin[0])*tx+(p[2]-w.origin[1])*tz;
    const depth=p=>-(p[0]-w.origin[0])*tz+(p[2]-w.origin[1])*tx;
    w.batch.cutPlanes([p=>along(p)-u+1.08,p=>u+1.08-along(p),p=>p[1]-.269,p=>2.5-p[1],
      p=>depth(p)+1.3,p=>.5-depth(p)]);
    for(const side of [-1,1]){
      const jamb=u+side*1.08;
      box(nickel,jamb-.035,jamb+.035,.27,2.51,-.69,.38);
      // Park the glass leaves against the jambs, inside the opening.
      const leaf=jamb-side*.06;
      box(nickel,leaf-.019,leaf+.019,.29,.61,-.64,.34);
      box(nickel,leaf-.019,leaf+.019,2.41,2.47,-.64,.34);
      for(const d of [-.64,.31])box(nickel,leaf-.019,leaf+.019,.61,2.42,d,d+.031);
      box(nickel,leaf-.035,leaf+.035,1.18,1.22,-.60,.27);
    }
    box(nickel,u-1.12,u+1.12,2.50,2.58,-.69,.38);
  }
  flat(terrazzo,start,end,front,back,floorY+.004);
  flat(plaster,start,end,front,back,ceiling);
  for(const d of [back+.32,front-.32])flat(dark,start,end,d-.12,d+.12,floorY+.009);
  for(let u=start+1.55;u<end;u+=1.55)flat(joint,u,u+.012,front,back,floorY+.006);
  for(let d=back+1.35;d<front;d+=1.35)flat(joint,start,end,d,d+.012,floorY+.006);
  for(const u of doors)flat(foot,u-.21,u+.21,front,back,floorY+.008);
  for(const u of [start,end-.13])box(plaster,u,u+.13,floorY,ceiling,back,front);
  for(const d of [front,back]){
    const sign=d===front?-1:1;
    const surface=(m,a,b,lo,hi,offset)=>w.panel(m,a,b,lo,hi,d+sign*offset);
    surface(plaster,start,end,2.51,ceiling,0);
    const spans=d===back?[[start,end]]:[[start,doors[0]-1.08],[doors[0]+1.08,doors[1]-1.08],[doors[1]+1.08,end]];
    for(const [a,b] of spans){
      surface(green,a,b,floorY,4.18,.014);
      surface(dark,a,b,floorY,.52,.02);
      for(let y=.92;y<4.17;y+=.52)surface(joint,a,b,y,y+.012,.023);
      for(let u=a+1.55;u<b;u+=1.55)surface(joint,u,u+.012,.52,4.18,.024);
    }
    surface(nickel,start,end,4.12,4.18,.031);
    surface(brass,start,end,6.54,6.59,.026);
  }
  for(let i=0;i<6;i++){
    const u=25.22+9.49*i;
    if(u>end-2)break;
    const door=doors.some(v=>Math.abs(v-u)<.1);
    const lo=door?2.58:1.23;
    w.panel(day,u-1.49,u+1.49,lo,6.49,front-.064);
    for(let j=-1;j<=1;j++)w.panel(nickel,u+j*.75-.029,u+j*.75+.029,lo,6.49,front-.07);
    for(let y=lo+.80;y<6.48;y+=.82)w.panel(nickel,u-1.49,u+1.49,y,y+.03,front-.073);
    const counter=u+1.15;
    w.panel(satin,counter-1.5,counter+1.5,.56,3.57,back+.057);
    for(const v of [-1.5,-.5,.5,1.5])w.panel(nickel,counter+v-.036,counter+v+.036,.56,3.57,back+.07);
    for(const y of [.6,1.05,3.48])w.panel(nickel,counter-1.53,counter+1.53,y,y+.053,back+.074);
  }
  for(let a=start+.2;a<end-.7;a+=6.3){
    const b=Math.min(end-.16,a+6.15),u=(a+b)/2,d=(front+back)/2;
    for(const edge of [front-.23,back+.23])flat(brass,a,b,edge-.048,edge+.048,ceiling-.018);
    for(const edge of [a,b])flat(brass,edge,edge+.067,back+.23,front-.23,ceiling-.018);
    for(const v of [u-.44,u+.44])box(brass,v-.025,v+.025,ceiling-.48,ceiling,d-.03,d+.03);
    const outline=[[-.68,-.6],[.68,-.6],[.88,-.4],[.88,.4],[.68,.6],[-.68,.6],[-.88,.4],[-.88,-.4]];
    const at=(i,h,scale)=>w.point(u+outline[i][0]*scale,ceiling+h,d+outline[i][1]*scale);
    const profile=[[-.46,.90],[-.50,1],[-.56,1],[-.58,.94],[-.63,.94],[-.65,.89],[-.72,.86]];
    for(let i=0;i<8;i++){
      const j=(i+1)%8;
      for(let k=1;k<profile.length;k++){
        const a=profile[k-1],b=profile[k];
        w.batch.quad(k===6?milk:nickel,at(i,...a),at(j,...a),at(j,...b),at(i,...b));
      }
      w.batch.triangle(milk,at(i,-.72,.86),at(j,-.72,.86),w.point(u,ceiling-.72,d));
    }
  }
  for(const u of benches){
    for(const v of [u-.50,u+.50])box(nickel,v-.03,v+.03,.275,.56,-4.59,-3.78);
    box(dark,u-.58,u+.58,.50,.68,-4.62,-3.74);
  }
  for(const u of doors)flat(dark,u-1.38,u+1.38,front,-3.32,floorY+.012);
  const paper=solid('#eee9d9'), photo=solid('#666e6d');
  for(const u of cases){
    const near=front-.65;
    box(foot,u-1.07,u+1.07,.28,.65,near+.13,front);
    box(nickel,u-1.17,u+1.17,.65,.81,near,front);
    // The slanted display surface rises toward the window.
    const lid=(v,d,lift=0)=>w.point(v,.85+(d-near)*.48+lift,d);
    const sheet=(mat,a,b,d1,d2,h)=>w.batch.quad(mat,lid(a,d1,h),lid(b,d1,h),lid(b,d2,h),lid(a,d2,h));
    sheet(satin,u-1.17,u+1.17,near,front,0);
    for(const offset of [-.83,-.42,0,.49,.84]){
      sheet(paper,u+offset-.14,u+offset+.14,near+.06,front-.09,.007);
      sheet(photo,u+offset-.11,u+offset+.07,near+.17,front-.15,.012);
    }
    sheet(nickel,u-1.17,u+1.17,near,near+.033,.018);
  }
  const farDoor=(mat,a,b,lo,hi,offset)=>w.batch.quad(mat,w.point(start+offset,lo,a),
    w.point(start+offset,lo,b),w.point(start+offset,hi,b),w.point(start+offset,hi,a));
  farDoor(dark,-6.6,-1.5,.28,3.31,.15);
  for(let d=-6.6;d< -1.4;d+=1.27)farDoor(nickel,d,d+.045,.28,3.31,.17);
  farDoor(nickel,-6.6,-1.5,1.18,1.25,.17);
  murals(w,parent);
}
