// OSM footways 667349549, 669627681, 680460546 and 680460548–550.
// SFMTA's Steuart Street two-way project, photograph 1 (2024 packet),
// shows the four marked legs, compact corner signals and track curving east.
import * as THREE from 'three';
import { ornamentalGeometry } from './OrnamentalBeds.js';
import { facadeLettering } from './FacadeLettering.js';

const northwest = [-229,-80.5], northeast = [-228.6,-102.2];
const southwest = [-205.6,-80.1], southeast = [-205.2,-101.8];
const waterfront = [-228.7,-157];
export const missionHotelWalk = [northeast,[-227.3,-152.2],waterfront];
// OSM 774719166–167 and 772237895/898. Both Mission sidewalks reach Spear.
const spearWest=[-231.3,7.2], spearEast=[-207.5,7.6];
export const annexWalks=[[southwest,[-206,-53.1],[-206.9,-15.3],spearEast],[northwest,spearWest],
  // Spear footway 774719149 to the Annex entrance link 1589887164.
  [spearEast,[-183.6,8.24]]];
export const missionCrosswalks = [
  [northwest,northeast], [northeast,southeast], [southeast,southwest],
  [southwest,northwest], [waterfront,[-204,-152.9]], [spearEast,spearWest], [spearWest,[-231.6,29.5]],
];
const poles = [
  [-230.6,-100.4,1,1],[-227.3,-81.9,1,-1],
  [-207.1,-79.5,-1,-1],[-204.8,-99.9,-1,1],
];
const cabinet = [-232.1,-100.8];
const planter = [-232.95,-82.15];

export function missionSteuartSignals(mast,head) {
  for (const [x,z,dx,dz] of poles) {
    mast(x,z,[],4.88);
    head(x+.22*dx,4.53,z,dx,0,'S');
    head(x,4.53,z+.22*dz,0,dz,'H');
  }
}

export function missionSteuartPedestrians(ped) {
  for (const [x,z,dx,dz] of poles) {
    ped(x+.17*dx,z,dx,0,'S');
    ped(x,z+.17*dz,0,dz,'H');
  }
}

export function allowMissionFixtures(colliders) {
  const [x,z]=cabinet;
  colliders.push({name:'Mission signal cabinet',minX:x-.56,maxX:x+.56,minZ:z-.28,maxZ:z+.28});
  const [px,pz]=planter;
  colliders.push({name:'Mission corner planter',minX:px-.92,maxX:px+.92,minZ:pz-.47,maxZ:pz+.47});
}

function markedCrossing(batch,ground,wall,start,end,materials,ladder) {
  const w=wall(start,end), {asphalt,concrete,white,yellow}=materials;
  const width=3.7, street=-.066, pavement=.014, ramp=1.45;
  const ring=(a,b,half)=>[[a,-half],[b,-half],[b,half],[a,half]].map(([u,d])=>{
    const [x,,z]=w.point(u,0,d);
    return [x,z];
  });
  ground.floor(asphalt,ring(ramp,w.length-ramp,width/2),street);
  for (const side of [0,1]) {
    const distance=(x,z)=>Math.abs(side*w.length-((x-start[0])*w.tx+(z-start[1])*w.tz));
    const height=(x,z)=>pavement+(street-pavement)*Math.min(distance(x,z)/ramp,1);
    const u=side*w.length, sign=1-2*side;
    ground.floor(concrete,ring(u,u+sign*ramp,width/2),height);
    // Warning tiles sit on the level landing just before the curb slopes away.
    batch.floor(yellow,ring(u-sign*.57,u-sign*.04,width*.36),pavement+.008);
  }
  const begin=ramp+.22, finish=w.length-ramp-.22;
  // Set paint under the embedded rail heads and flangeways.
  const count=Math.round((finish-begin)/1.20);
  for(let i=0;i<count;i++){
    const mid=begin+(i+.5)*(finish-begin)/count;
    batch.floor(white,ring(mid-.25,mid+.25,width/2),street+.009);
  }
  if(ladder)for(const d of [-width/2,width/2]) {
    const a=w.point(begin,0,d), b=w.point(finish,0,d);
    batch.strip(white,[[a[0],a[2]],[b[0],b[2]]],.095,street+.009);
  }
}

export function buildMissionSteuart(batch,ground,wall,solid,parent,materials) {
  const {asphalt,concrete} = materials;
  // Carry Mission's full roadbed beside the hotel and join Steuart at both ends.
  ground.strip(asphalt,[[-217.4,-155.4],[-217.8,-104.7],[-218.1,-91.4],[-218.6,-80.3],[-219.4,-50.9],[-220.5,-15.2],[-221.1,7.3],[-221.4,29.7]],19.9,-.108);
  // Replace the cut in the older sidewalk slab with pavement on either side
  // of the angled Mission curb lines and tie it into the Spear carriageway.
  for(const [edge,side] of [[-235,-1],[-201,1]]) {
    const curb=z=>-218.3-(z+80.2)*.033+side*9.95;
    ground.floor(concrete,[[edge,-78],[curb(-78),-78],[curb(8.8),8.8],[edge,8.8]],0);
  }
  ground.strip(asphalt,[[-235,17.45],[-221.3,17.7],[-201,18.3]],19.2,-.105);
  ground.strip(asphalt,[[-244,-91.8],[-218.1,-91.4],[-198,-90.9]],16.5,-.106);
  for (const [i,[a,b]] of missionCrosswalks.entries()) {
    markedCrossing(batch,ground,wall,a,b,materials,i===0||i===4);
  }
  // Panel joints in the concrete footway run perpendicular to the hotel wall.
  const joint=solid('#a3a096');
  for(let i=1;i<missionHotelWalk.length;i++){
    const w=wall(missionHotelWalk[i-1],missionHotelWalk[i]);
    for(let u=2;u<w.length-.3;u+=2.15) {
      const a=w.point(u,0,-2.11),b=w.point(u,0,2.11);
      batch.strip(joint,[[a[0],a[2]],[b[0],b[2]]],.016,.017);
    }
  }
  // The green street cabinet sits back from the yellow landing in photo 1.
  const [x,z]=cabinet, w=wall([x,z],[x+1,z]);
  const metal=solid('#4d594e'), seam=solid('#344139');
  w.box(concrete,-.60,.60,0,.085,-.32,.32);
  w.box(metal,-.56,.56,.085,1.33,-.28,.28);
  w.box(metal,-.58,.58,1.33,1.38,-.30,.30);
  w.panel(seam,-.014,.002,.14,1.29,.284);
  for(let j=0;j<5;j++)w.panel(seam,.18,.45,1.05+j*.037,1.06+j*.037,.285);
  // Low metal trough and tufts of arching foliage at the One Market corner.
  const [px,pz]=planter, trough=wall([px,pz],[px+1,pz]);
  const shell=solid('#a8a9a2'),soil=solid('#514738');
  trough.box(shell,-.92,.92,.01,.60,-.47,.47);
  trough.box(soil,-.87,.87,.601,.605,-.42,.42);
  const clumps=new THREE.InstancedMesh(ornamentalGeometry('green',38),
    new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide}),5);
  const plant=new THREE.Object3D();
  for(let i=0;i<clumps.count;i++){
    plant.position.set(px+(i-2)*.31,.605,pz+Math.sin(i*2.1)*.16);
    plant.rotation.y=i*2.4;
    plant.scale.set(.91,1.12+(i%2)*.31,.9);
    plant.updateMatrix();
    clumps.setMatrixAt(i,plant.matrix);
  }
  clumps.computeBoundingSphere();
  parent.add(clumps);
  const sign=wall([poles[0][0],poles[0][1]],[poles[0][0],poles[0][1]+1]);
  sign.box(metal,-.48,.48,3.24,3.49,.16,.21);
  facadeLettering(parent,sign,'MISSION',0,3.36,.214,.84,.19,'#f3f0dc','Arial, sans-serif');
}
