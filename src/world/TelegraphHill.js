// Waterfront-distance geometry. The 2017 National Register nomination documents
// 182 feet overall, 24 shaft flutes and eight belvedere arches. Opening profiles
// are estimated from the photographs. The shaft footprint is OSM way 28824850's
// circular building part (11 m in diameter). The mapped ground elevation is 89 m.
import * as THREE from 'three';
import { pierCoordinates, pierPoint } from './PierOne.js';
import canopy from './TelegraphHillCanopy.json';
import { turned } from './WaterfrontFixtures.js';

const fullTurn = 2 * Math.PI;

export function buildCoitTower(batch, project, concrete, recess, roof) {
  const base = 89 - 2; // Same quay datum as the surrounding 3DEP surface.
  const [x,z] = project([-1217.8,1237.8]);
  const point = (angle, radius, height) => [
    x + radius * Math.cos(angle), base + height, z + radius * Math.sin(angle),
  ];
  const baseRing = [[-1226,1247],[-1215.1,1249.8],[-1214.4,1247.3],[-1211.2,1248.1],
    [-1210.6,1245.5],[-1209.3,1245.9],[-1207.5,1243],[-1206.4,1234.7],[-1207.7,1234.4],
    [-1207,1231.5],[-1210.1,1230.7],[-1209.9,1229.4],[-1212.2,1227.8],[-1216.4,1226.5],
    [-1220.4,1226.7],[-1221.1,1227.9],[-1223.9,1227.2],[-1224.7,1230],[-1225.6,1229.8],
    [-1227.3,1232.2],[-1228.8,1237.9],[-1228.5,1240.9],[-1227.5,1241.1],[-1228.2,1243.8],
    [-1225.4,1244.5]].map(project);
  for (let i=0; i<baseRing.length; i++) {
    const [a,b]=baseRing[i], [c,d]=baseRing[(i+1)%baseRing.length];
    batch.quad(concrete,[a,base-5,b],[a,base+9.75,b],[c,base+9.75,d],[c,base-5,d]);
  }
  batch.floor(roof,baseRing,base+9.75);

  function flute(index,height,radius) {
    const angle = fullTurn * index / 96;
    const hollow = .14 * (1 - Math.cos(24 * angle));
    return point(angle,radius-hollow,height);
  }
  for (let i=0; i<96; i++) {
    batch.quad(concrete,flute(i,9.72,5.62),flute(i,40.9,5.53),
      flute(i+1,40.9,5.53),flute(i+1,9.72,5.62));
  }

  // Build lintels and reveals around actual openings. The lantern has open sky
  // behind it, while the stair core backs the deeper belvedere recesses.
  function arcade(radius, sill, spring, rise, top, opening) {
    for (let bay=0; bay<8; bay++) {
      const angle=fullTurn*bay/8;
      const half=opening/(2*radius);
      const left=angle-half, right=angle+half;
      const next=angle+fullTurn/8-half;
      batch.quad(concrete,point(right,radius,sill),point(right,radius,top),
        point(next,radius,top),point(next,radius,sill));
      for (const side of [left,right]) {
        batch.quad(recess,point(side,radius,sill),point(side,radius,spring),
          point(side,radius-.49,spring),point(side,radius-.49,sill));
      }
      const arch = (i,r) => {
        const t=Math.PI*i/8;
        return point(angle-half*Math.cos(t),r,spring+rise*Math.sin(t));
      };
      for (let i=0;i<8;i++) {
        const a=angle-half*Math.cos(Math.PI*i/8), b=angle-half*Math.cos(Math.PI*(i+1)/8);
        batch.quad(concrete,arch(i,radius),point(a,radius,top),point(b,radius,top),arch(i+1,radius));
        batch.quad(recess,arch(i,radius-.49),arch(i,radius),arch(i+1,radius),arch(i+1,radius-.49));
      }
    }
  }
  const profile = (material, rings) => turned(batch,material,x,z,rings.map(([h,r])=>[base+h,r]),48);
  profile(concrete,[[40.9,5.51],[41.3,5.56],[41.65,5.51]]);
  profile(recess,[[40.9,3.2],[45.45,3.2]]);
  arcade(5.50,41.65,45.05,1.34,47.12,2.9);
  profile(concrete,[[47.1,5.51],[47.48,5.53],[47.75,5.26],[48.35,5.20]]);
  profile(concrete,[[48.33,5.20],[49.83,5.19]]);
  arcade(5.19,49.81,51.88,1.18,54.78,2.30);
  profile(concrete,[[54.76,5.18],[55.15,5.10],[55.47,4.94],[55.47,4.52],[55.1,4.52]]);
}

// Sampled from SF Planning's aerial Urban Tree Canopy polygons (ni2e-vpbg).
// Each [east,north,radius] samples covered ground, including gardens below
// Pioneer Park. Individual tree heights and branching are estimates.
export function buildTelegraphCanopy(parent, project, terrainAt) {
  // Two original branch silhouettes share one alpha-tested atlas. At the
  // 700–1500 m viewing distance the gaps stay legible while the player moves.
  const texture = new THREE.TextureLoader().load(new URL('./textures/telegraph-canopy.webp',import.meta.url).href);
  texture.colorSpace = THREE.SRGBColorSpace;
  const foliage = new THREE.MeshBasicMaterial({map:texture,alphaTest:.31,side:THREE.DoubleSide,fog:false});
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute([
    -.5,0,0, .5,0,0, .5,1,0, -.5,1,0,
    0,0,-.5, 0,0,.5, 0,1,.5, 0,1,-.5,
  ],3));
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute([
    0,0, .5,0, .5,1, 0,1, .5,0, 1,0, 1,1, .5,1,
  ],2));
  geometry.setIndex([0,1,2,0,2,3,4,5,6,4,6,7]);
  const grove = new THREE.InstancedMesh(geometry,foliage,canopy.length);
  const tree = new THREE.Object3D(), tint = new THREE.Color();
  canopy.forEach(([east,north,radius],i)=>{
    const [x,z] = project([east,north]), phase = east*.31+north*.73;
    // The mature trees around the summit mask the foot of the tower in the
    // quay photograph. Scale that stand gradually into the smaller gardens.
    const summit=Math.max(0,1-Math.hypot(east+1218,north-1238)/110);
    const height = 5.6+radius*(1.47+.44*Math.sin(phase)+1.25*summit);
    tree.position.set(x,terrainAt(east,north)-.45,z);
    // The aerial samples describe crowns, not trunks. Keep the two
    // crossed planes behind the inland walk along Pier 23, where the
    // new Greenwich bank meets the hill at v = -43.
    const [u,v]=pierCoordinates(x,z);
    if(u>=-908 && u<=-780 && v>-44 && v< -27){
      const limit=-34.08-(u+780)*.032-2.2-radius*1.13;
      if(v>limit){
        const [tx,tz]=pierPoint([u,limit]);
        tree.position.set(tx,tree.position.y,tz);
      }
    }
    tree.rotation.y = phase;
    tree.scale.set(radius*(2.25+.4*summit),height,radius*(2.19+.4*summit));
    tree.updateMatrix();
    grove.setMatrixAt(i,tree.matrix);
    tint.setScalar(.88+.11*Math.cos(phase));
    grove.setColorAt(i,tint);
  });
  grove.name='Telegraph Hill tree canopy';
  parent.add(grove);
}
