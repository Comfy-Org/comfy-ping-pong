// Crab House group-reservations plan, scaled to Building C. Metres in the
// Pier Market frame. Seating positions and ceiling height are photo estimates.
import * as THREE from 'three';
import {RoomReflectionProbe} from './RoomReflectionProbe.js';
import {decorateCrabHouse} from './CrabHouseDecor.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {beam,turned} from './WaterfrontFixtures.js';
import {allowFootprint} from './WalkableFootprint.js';

export const door=[-42.66,-40.98];
const y=3.84, fire=[-43.82,-19.70];
const rect=(a,b,c,d)=>[[a,c],[b,c],[b,d],[a,d]];
const rooms=[
  [door[0],-10.62],[door[1],-10.62],[door[1],-12.58],[-38.15,-12.58],
  [-38.15,-10.64],[-27.04,-10.48],[-26.91,-16.41],[-34.30,-16.33],
  [-38.15,-21.68],[-38.15,-14.24],[-39.65,-14.24],[-39.65,-21.89],
  [-55.19,-22.19],[-55.19,-14.95],[-43.52,-14.95],[-43.52,-13.89],[door[0],-13.89]
];
const pitch=.235;
export const diningRoofHeight=d=>8.42-pitch*Math.abs(d+14.92);
const threshold=rect(...door,-11.08,-9.62);
const tables=[
  ...[-53.65,-51.42,-49.19,-46.96].map(u=>[u,-21.13]),
  ...[-53.61,-51.15,-48.69,-46.23].map(u=>[u,-17.60]),
  ...[-36.58,-34.35,-32.12,-29.89,-28.03].map(u=>[u,-15.31])
];
const booths=[-36.63,-34.19,-31.75,-29.31];
const bar=rect(-40.75,-39.65,-21.78,-17.52);
export function diningAccess(project){
  const map=ring=>ring.map(([u,d])=>project(u,d));
  return {floor:map(rooms),depthAxis:[project(0,0),project(0,1)],threshold:map(threshold),gate:door.map(u=>project(u,-10.41)),
    obstacles:[...tables.map(([u,d])=>rect(u-.76,u+.76,d-.75,d+.75)),
      ...booths.map(u=>rect(u-1.01,u+1.01,-12.24,-10.76)),bar,rect(-41.37,-40.75,-21.17,-18.60),rect(fire[0]-1.38,fire[0]+1.38,fire[1]-1.38,fire[1]+1.38)].map(map)};
}
export function addDiningCollisions(walk,areas,xy){
  const [origin,end]=areas.depthAxis.map(xy);
  const dx=end[0]-origin[0],dz=end[1]-origin[1];
  walk.encloseRoom(areas.floor.map(xy),0,6.08,(x,z)=>diningRoofHeight((x-origin[0])*dx+(z-origin[1])*dz)-.04);
  for(const ring of areas.obstacles){
    allowFootprint(ring.map(xy),(minX,maxX,minZ,maxZ)=>walk.colliders.push({name:'Crab House seating',minX,maxX,minZ,maxZ}),0,.25);
  }
}

// One pair of instanced meshes supplies the bentwood chairs in both rooms.
function bentwoodChairs(parent,sites,front,wood,leather){
  const pieces=[];
  const curve=(points,r,segments)=>{
    const path=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));
    pieces.push(new THREE.TubeGeometry(path,segments,r,6,false));
  };
  for(const sign of [-1,1]){
    curve([[sign*.185,.015,.18],[sign*.152,.26,.13],[sign*.142,.455,.14]],.023,4);
    curve([[sign*.19,.015,-.22],[sign*.147,.31,-.14],[sign*.148,.46,-.145]],.023,4);
  }
  for(const [radius,peak] of [[.183,.91],[.118,.84]]){
    curve([[-radius*.78,.44,-.14],[-radius,.67,-.185],[-radius*.88,peak-.059,-.215],
      [0,peak,-.228],[radius*.88,peak-.059,-.215],[radius,.67,-.185],[radius*.78,.44,-.14]],.019,18);
  }
  pieces.push(new THREE.CylinderGeometry(.202,.191,.048,18).translate(0,.43,0));
  const frame=mergeGeometries(pieces);pieces.forEach(g=>g.dispose());
  const pad=new THREE.SphereGeometry(1,18,8).scale(.204,.042,.204).translate(0,.462,0);
  const pose=new THREE.Object3D();
  const stamp=document.createElement('canvas');stamp.width=stamp.height=48;
  const ctx=stamp.getContext('2d'),fade=ctx.createRadialGradient(24,24,1,24,24,24);
  fade.addColorStop(0,'rgba(27,17,10,.32)');fade.addColorStop(.55,'rgba(27,17,10,.16)');fade.addColorStop(1,'rgba(27,17,10,0)');
  ctx.fillStyle=fade;ctx.fillRect(0,0,48,48);
  const shade=new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(stamp),transparent:true,depthWrite:false});
  const contact=new THREE.PlaneGeometry(.65,.58).rotateX(-Math.PI/2).translate(0,.015,0);
  for(const [geo,material] of [[frame,wood],[pad,leather],[contact,shade]]){
    const chairs=new THREE.InstancedMesh(geo,material,sites.length);
    sites.forEach(([u,d,angle],i)=>{
      pose.position.fromArray(front.point(u,y,d));pose.rotation.y=-Math.atan2(front.tz,front.tx)+angle;
      pose.updateMatrix();chairs.setMatrixAt(i,pose.matrix);
    });
    chairs.name='Crab House bentwood chairs';parent.add(chairs);
  }
}

function wallTile(solid,front){
  const tile=solid('#f8f4ea',.31);
  const canvas=document.createElement('canvas');canvas.width=256;canvas.height=128;
  const ctx=canvas.getContext('2d');ctx.fillStyle='#c6c1b8';ctx.fillRect(0,0,256,128);
  for(let j=0;j<4;j++)for(let i=-1;i<4;i++){
    ctx.fillStyle=['#faf8f3','#f2f0e9','#f6f4ef'][(i+j+3)%3];
    ctx.fillRect(i*64+(j%2)*32+1,j*32+1,62.8,30.8);
  }
  const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;
  map.wrapS=map.wrapT=THREE.RepeatWrapping;map.repeat.set(1.1,2.2);
  tile.map=map;tile.userData.wallTiling=true;
  tile.userData.wallBasis=[front.tx-front.tz,front.tx+front.tz];tile.emissive.set('#77746e');
  return tile;
}

export function buildDiningRoom(batch,parent,front,point,wall,solid,boards,white,windowGlass,gold){
  const tile=wallTile(solid,front),wood=solid('#814626',.38),leather=solid('#302723',.42),wine=solid('#843538',.37);
  const stone=solid('#f1e9db',.28),plate=solid('#f8f6f0',.23),steel=solid('#a6a4a0',.32);
  const dark=solid('#49423d'),floor=boards.clone(),chairSites=[];
  floor.color.set('#6a5650');floor.emissive.set('#211c19');
  steel.emissive.set('#454442');plate.emissive.set('#aba59a');leather.emissive.set('#302b29');
  wine.emissive.set('#603b35');
  stone.emissive.set('#655f59');wood.emissive.set('#352319');
  const box=(mat,a,b,lo,hi,c,d)=>front.box(mat,a,b,y+lo,y+hi,c,d);
  const disk=(mat,u,d,profile,n=20)=>{
    const [x,z]=point(u,d);turned(batch,mat,x,z,profile.map(([h,r])=>[h+y,r]),n);
  };
  const mainProbe=new RoomReflectionProbe(new URL('./textures/crab-house-main-probe.webp',import.meta.url).href,{
    origin:point(0,0),axis:[front.tx,front.tz],min:[-55.32,y,-22.14],max:[-39.65,7.88,-14.95],capture:[-49.60,5.28,-19.25]
  });
  const goldenProbe=new RoomReflectionProbe(new URL('./textures/crab-house-golden-probe.webp',import.meta.url).href,{
    origin:point(0,0),axis:[front.tx,front.tz],min:[-38.15,y,-16.48],max:[-26.94,8.16,-10.54],capture:[-32.46,5.28,-13.44]
  });
  const goldenFloor=floor.clone(),finish={strength:.31,blur:4.0,normalWeight:.11};
  mainProbe.apply(floor,finish);goldenProbe.apply(goldenFloor,finish);
  goldenProbe.apply(wine,{strength:.25,blur:3.0,normalWeight:.13});
  const floorRing=(material,ring,height)=>batch.floor(material,ring.map(([u,d])=>point(u,d)),height);
  floorRing(floor,[...rooms.slice(0,4),...rooms.slice(9)],y+.009);
  floorRing(goldenFloor,rooms.slice(3,10),y+.009);
  floorRing(floor,rect(...door,-10.625,-10.30),y+.014);
  // The service core stays behind the tiled hallway walls. Door and cross
  // corridor share one continuous perimeter with the two public rooms.
  for(const i of [1,2,3,8,9,10,13,14,15,16]){
    const a=rooms[i],b=rooms[(i+1)%rooms.length],f=wall(point(...a),point(...b));
    // Trim the tall partitions to the pitched ceiling. The two returns
    // beside the bay windows used to project above the shingles.
    const hA=Math.min(7.68,diningRoofHeight(a[1])),hB=Math.min(7.68,diningRoofHeight(b[1]));
    const low=Math.min(hA,hB);
    f.box(tile,0,f.length,y,low,-.035,.035);
    if(hA!==hB){
      const high=Math.max(hA,hB);
      const slope=pitch*Math.abs(b[1]-a[1]);
      const run=f.length*(high-low)/slope;
      const l=hA<hB?run:0,r=hA<hB?f.length:f.length-run;
      for(const z of [-.035,.035]){
        batch.quad(tile,f.point(0,low,z),f.point(f.length,low,z),f.point(r,high,z),f.point(l,high,z));
      }
    }
    f.box(leather,0,f.length,y,y+.115,-.05,.05);
  }
  for(const [u,d] of tables){
    box(stone,u-.48,u+.48,.72,.765,d-.413,d+.413);
    disk(dark,u,d,[[.012,0],[.015,.27],[.06,.245],[.09,.065],[.73,.055]],16);
    for(const sign of [-1,1]){
      chairSites.push([u+sign*.66,d,-sign*Math.PI/2]);
      chairSites.push([u,d+sign*.59,sign>0?Math.PI:0]);
      disk(plate,u,d+sign*.275,[[.767,0],[.767,.079],[.780,.104],[.784,.099],[.775,.071],[.775,0]],16);
      disk(plate,u+sign*.30,d,[[.767,0],[.767,.088],[.783,.115],[.787,.112],[.775,.081],[.775,0]],16);
    }
    // Two-tier stainless shellfish stand, visible even on an empty table.
    for(const h of [.784,1.012]){
      const pts=Array.from({length:13},(_,i)=>front.point(u+.124*Math.cos(i*Math.PI/6),y+h,d+.124*Math.sin(i*Math.PI/6)));
      for(let j=1;j<pts.length;j++)beam(batch,steel,pts[j-1],pts[j],.009);
    }
    for(const a of [0,2.094,4.189])beam(batch,steel,front.point(u+.124*Math.cos(a),y+.784,d+.124*Math.sin(a)),front.point(u+.103*Math.cos(a),y+1.023,d+.103*Math.sin(a)),.009);
  }
  for(const u of booths){
    for(const side of [-1,1]){
      const a=u+side*.82;box(dark,a-.24,a+.24,.025,.23,-12.25,-10.82);
      // Extrude the rolled seat and pitched back across the booth width.
      const profile=[[-.27,.22],[-.27,.406],[-.24,.46],[-.15,.485],[.05,.47],
        [.086,.51],[.105,.84],[.14,.948],[.175,.978],[.21,.966],[.242,.913],[.243,.22]];
      const vertex=(i,d)=>front.point(a+side*profile[i][0],y+profile[i][1],d);
      for(let i=0;i<profile.length;i++){
        const j=(i+1)%profile.length;
        batch.quad(wine,vertex(i,-12.25),vertex(j,-12.25),vertex(j,-10.82),vertex(i,-10.82));
      }
      const section=profile.map(([x,h])=>new THREE.Vector2(x,h));
      for(const [i,j,k] of THREE.ShapeUtils.triangulateShape(section,[])){
        for(const d of [-12.25,-10.82])batch.triangle(wine,vertex(i,d),vertex(j,d),vertex(k,d));
      }
    }
    box(stone,u-.49,u+.49,.72,.765,-12.15,-10.97);
    box(dark,u-.06,u+.06,.04,.72,-11.64,-11.52);
  }
  const [fu,fd]=fire,embers=solid('#ed8528');embers.emissive.set('#dc611b');
  disk(wood,fu,fd,[[.015,.68],[.68,.83],[.695,1.1],[.765,1.1],[.765,.49]],36);
  disk(dark,fu,fd,[[.765,.50],[.70,.39],[.705,0]],32);
  for(let j=0;j<12;j++){
    const a=j*2.40,r=.30*Math.sqrt((j+.5)/12);
    disk(embers,fu+r*Math.cos(a),fd+r*Math.sin(a),[[.71,.057],[.74,.062],[.775+.10*(j%4)/3,0]],6);
  }
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4;chairSites.push([fu+1.31*Math.sin(a),fd+1.31*Math.cos(a),a+Math.PI]);
  }
  box(wood,-40.72,-39.71,.02,1.04,-21.78,-17.52);
  box(stone,-40.84,-39.66,1.03,1.10,-21.78,-17.48);
  for(let j=0;j<3;j++){
    const d=-20.94+j*1.05;
    disk(steel,-41.19,d,[[.01,.18],[.04,.15],[.045,.039],[.67,.039]],12);
    disk(leather,-41.19,d,[[.66,.16],[.70,.181],[.72,.16],[.72,0]],14);
  }
  decorateCrabHouse(batch,parent,front,point,solid);
  bentwoodChairs(parent,chairSites,front,wood,leather);
  // White rafters follow the real gable slope and land on the window heads.
  const ridge=-14.92,h=diningRoofHeight;
  for(let u=-54.6;u<-27.05;u+=1.52){
    const west=u< -38.3 ? -22.08 : u< -34.3 ? -16.46+(u+34.3)*1.40 : -16.46;
    const east=u< -46.6 ? -8.9:-10.65;
    for(const edge of [west,east])beam(batch,white,front.point(u,h(edge)-.14,edge),front.point(u,h(ridge)-.14,ridge),.17);
  }
  // The Golden Gate photograph shows a dropped soffit over the booths and
  // the bay windows. The pitched ceiling remains visible over the aisle.
  const soffit=solid('#eee5d5');soffit.emissive.set('#aca497');
  box(soffit,-38.14,-27.01,2.97,3.10,-11.91,-10.61);
  box(soffit,-34.29,-27.01,2.97,3.10,-16.44,-15.24);
  const northWall=wall(point(-26.77,-16.55),point(-26.93,-10.41));
  northWall.box(tile,0,northWall.length,y,y+2.69,.03,.10);
  northWall.box(leather,0,northWall.length,y+.025,y+.13,.09,.13);
  // Tile returns between the wide openings, with brass nautical mirrors.
  const west=wall(point(-38.29,-22.03),point(-55.37,-22.38));
  const bay=west.length/5;
  for(let i=0;i<=5;i++){
    const a=Math.max(0,i*bay-.22),b=Math.min(west.length,i*bay+.22);
    west.box(tile,a,b,y,6.69,-.103,-.03);
    if(i>0&&i<5){
      const middle=i*bay;
      for(let j=0;j<20;j++){
        const tip=(k,r,z)=>west.point(middle+r*Math.cos(k*Math.PI/10),5.45+r*Math.sin(k*Math.PI/10),z);
        batch.triangle(windowGlass,tip(0,0,-.12),tip(j,.145,-.12),tip(j+1,.145,-.12));
        batch.quad(gold,tip(j,.145,-.12),tip(j,.177,-.14),tip(j+1,.177,-.14),tip(j+1,.145,-.12));
      }
    }
  }
  west.box(tile,0,west.length,y,4.65,-.083,-.029);
  west.box(tile,0,west.length,6.35,6.61,-.083,-.029);
}
