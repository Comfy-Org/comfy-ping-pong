import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// The near-side tree in the view looking out through 201 Spear's doors.
// Each control point is [x, height, z, radius] in metres relative to the grate.
const rightTrunk = [[0,-0.04,0,.27],[.01,.18,0,.235],[.045,1.15,-.015,.204],
  [.075,1.93,.02,.197],[.065,2.66,.035,.178],[-.045,3.38,.055,.145],
  [-.14,4.43,.14,.128],[-.47,5.56,.22,.091],[-.75,6.55,.37,.051]];
const rightLimbs = [
  [[.07,1.87,.02,.126],[.32,2.20,-.045,.114],[.63,2.73,-.12,.092],
    [1.01,3.42,-.19,.073],[1.51,4.26,-.37,.06],[1.86,5.37,-.51,.041]],
  [[.055,2.63,.04,.153],[.24,2.99,.10,.136],[.45,3.72,.19,.116],
    [.69,4.51,.30,.092],[1.10,5.56,.41,.069],[1.25,6.43,.55,.043]],
  [[-.11,4.22,.13,.084],[-.42,4.76,.43,.071],[-.76,5.29,.82,.056],[-1.20,6.10,1.03,.039]],
  [[-.43,5.45,.21,.070],[-.87,5.83,-.01,.063],[-1.38,6.18,-.33,.046],[-1.75,6.75,-.60,.035]],
  [[.70,4.52,.30,.056],[.61,5.09,.72,.049],[.49,5.65,1.14,.041],[.36,6.25,1.42,.033]],
];

// Left and right are as seen from the sidewalk facing the doors. The left
// stem drifts toward the street before dividing higher into two tapered leaders.
const leftTrunk = [
  [0,-.04,0,.27],[-.025,.22,.015,.24],[-.08,1.25,.07,.218],
  [-.14,2.05,.13,.198],[-.24,2.78,.20,.181],[-.39,3.34,.24,.158],
  [-.66,4.24,.28,.135],[-1.00,5.20,.36,.101],[-1.19,6.28,.51,.062],
];
const leftLimbs = [
  [[-.19,2.53,.17,.133],[-.10,2.93,.15,.126],[.13,3.47,.10,.104],
    [.46,4.14,-.02,.086],[.63,4.98,-.21,.067],[.86,5.88,-.43,.044]],
  [[-.42,3.47,.25,.093],[-.32,3.96,.55,.083],[-.21,4.56,.93,.065],
    [-.33,5.29,1.15,.048],[-.51,6.07,1.54,.032]],
  [[-.74,4.50,.29,.084],[-1.10,4.97,.22,.070],[-1.48,5.41,-.03,.051],[-1.93,5.85,-.34,.032]],
  [[.49,4.30,-.05,.061],[.89,4.68,-.06,.051],[1.24,5.18,-.02,.042],[1.49,5.80,.18,.031]],
  [[-.97,5.17,.36,.061],[-1.07,5.68,.05,.052],[-1.29,6.20,-.22,.043],[-1.46,6.90,-.54,.033]],
];

// Both reference angles show the right trunk leaning back toward the building.
// Apply the same lean to its forks so each branch stays attached at its collar.
function rightProfile(path) {
  return path.map(([x,y,z,r]) => {
    const rise = THREE.MathUtils.clamp(y,0,3);
    const thickness = THREE.MathUtils.lerp(1.24,1,THREE.MathUtils.smoothstep(y,1.7,4.2));
    return [x-.055*rise,y,z-.098*rise,r*thickness];
  });
}

const profiles = {
  left: { name: 'Spear entrance left plane tree', trunk: leftTrunk, limbs: leftLimbs },
  right: { name: 'Spear entrance plane tree', trunk: rightProfile(rightTrunk), limbs: rightLimbs.map(rightProfile) },
};

function barkTexture(random) {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const ctx = c.getContext('2d');
  const pixels = ctx.createImageData(c.width, c.height);
  const noise = Float32Array.from({ length: 128*128 }, random);
  // Periodic value noise keeps the bark continuous across the tube seam.
  const field = (u,v,columns,rows,seed) => {
    const x=(u-Math.floor(u))*columns, y=(v-Math.floor(v))*rows;
    const ix=Math.floor(x), iy=Math.floor(y);
    const sample = (i,j) => noise[((i%columns + seed) & 127) + 128*((j%rows + seed) & 127)];
    const dx=THREE.MathUtils.smoothstep(x-ix,0,1), dy=THREE.MathUtils.smoothstep(y-iy,0,1);
    return THREE.MathUtils.lerp(
      THREE.MathUtils.lerp(sample(ix,iy),sample(ix+1,iy),dx),
      THREE.MathUtils.lerp(sample(ix,iy+1),sample(ix+1,iy+1),dx),dy);
  };
  for (let y=0; y<c.height; y++) for (let x=0; x<c.width; x++) {
    const u=x/c.width, v=y/c.height;
    const warp=u+.048*field(u,v,9,7,15);
    const plate=field(warp,v,14,9,11)*.65+field(warp,v,44,24,37)*.35;
    const patch=THREE.MathUtils.smoothstep(plate,.50,.60);
    const ridges=field(warp,v,120,22,41);
    // Fractured ridges run along the trunk. Smaller breaks keep them from
    // reading as painted vertical stripes when seen at arm's length.
    const waviness = .008*field(u,v,34,26,23)+.004*field(u,v,63,51,13);
    const contour = field(warp+waviness,v,100,26,75);
    const fissure = 1-THREE.MathUtils.smoothstep(Math.abs(contour-.50),.015,.13);
    const breaks = field(u,v,73,58,57);
    const grain=42*(ridges-.5)-45*fissure*(.45+breaks)+25*(random()-.5);
    const i = 4*(y*c.width+x);
    pixels.data[i] = 128+14*patch+grain;
    pixels.data[i+1] = 120+14*patch+grain;
    pixels.data[i+2] = 105+12*patch+grain;
    pixels.data[i+3] = 255;
  }
  ctx.putImageData(pixels,0,0);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = 8;
  return map;
}

export function branchGeometry(path, sides) {
  const points = path.map(([x,y,z]) => new THREE.Vector3(x,y,z));
  const curve = new THREE.CatmullRomCurve3(points);
  const segments = 3*(points.length-1);
  const g = new THREE.TubeGeometry(curve,segments,1,sides,false);
  const { position, normal, uv } = g.attributes;
  const axis = new THREE.Vector3(), radial = new THREE.Vector3();
  const length = curve.getLength();
  for (let i=0; i<=segments; i++) {
    const u = i/segments;
    curve.getPointAt(u,axis);
    const t = curve.getUtoTmapping(u)*(path.length-1);
    const k = Math.min(path.length-2,Math.floor(t));
    const radius = THREE.MathUtils.lerp(path[k][3],path[k+1][3],t-k);
    for (let j=0; j<=sides; j++) {
      const v = j/sides, index = i*(sides+1)+j;
      const flute = 1+.034*Math.sin(6*Math.PI*v+u)+.025*Math.cos(10*Math.PI*v-u);
      radial.fromBufferAttribute(normal,index).multiplyScalar(radius*flute).add(axis);
      position.setXYZ(index,radial.x,radial.y,radial.z);
      uv.setXY(index,v,u*length/1.65);
    }
  }
  return g;
}

// A folded, lobed leaf. A central ridge catches a different light on each side.
function planeLeaf() {
  const edge = [[0,-.42],[-.29,-.26],[-.36,-.36],[-.35,-.04],[-.55,.14],[-.26,.16],
    [-.32,.38],[-.12,.27],[0,.64],[.13,.28],[.32,.40],[.27,.16],[.54,.18],
    [.34,-.03],[.36,-.35],[.26,-.26]];
  const vertices = [0,.075,.02], indices = [];
  for (const [x,z] of edge) vertices.push(x,.04*z-.075*Math.abs(x),z);
  for (let j=0; j<edge.length; j++) indices.push(0,j+1,(j+1)%edge.length+1);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}

export class EntranceTrees {
  constructor(random) {
    const bark = barkTexture(random);
    this.bark = new THREE.MeshStandardMaterial({ map:bark, roughness:.97, bumpMap:bark, bumpScale:.004 });
    this.leafGeometry = planeLeaf();
    this.leafMaterial = new THREE.MeshLambertMaterial({ side:THREE.DoubleSide });
  }

  create(side, random) {
    const { name, trunk, limbs } = profiles[side];
    const tree = new THREE.Group();
    tree.name = name;
    const wood = [], leaves = [];
    const dummy = new THREE.Object3D();
    const shoot = (start, heading, span, radius, depth) => {
      const mid = start.clone().addScaledVector(heading,span*.50);
      mid.y += .08*span;
      const end = start.clone().addScaledVector(heading,span);
      wood.push(branchGeometry([[...start.toArray(),radius], [...mid.toArray(),radius*.69],
        [...end.toArray(),radius*(depth ? .45 : .12)]], depth ? 7 : 4));
      if (depth) {
        for (let j=0; j<3; j++) {
          const angle = 2*Math.PI*(j+random()*.44)/3 + Math.atan2(heading.z,heading.x);
          const direction = new THREE.Vector3(Math.cos(angle),.15+random()*.9,Math.sin(angle))
            .addScaledVector(heading,1.03).normalize();
          shoot(j===0 ? mid : end,direction,span*(.57+random()*.16),radius*.49,depth-1);
        }
      } else {
        for (let j=0; j<10; j++) {
          const along=(j+0.3)/10;
          dummy.position.lerpVectors(start,end,along);
          dummy.rotation.set(random()*.96-.48,random()*Math.PI*2,random()*1.36-.68);
          const size=.12+random()*.11;
          dummy.scale.setScalar(size);
          dummy.translateX((j%2 ? 1 : -1)*size*.28);
          dummy.updateMatrix();
          leaves.push(dummy.matrix.clone());
        }
      }
    };
    for (const path of [trunk,...limbs]) {
      wood.push(branchGeometry(path,path===trunk ? 18 : 12));
      const tip = new THREE.Vector3(...path.at(-1).slice(0,3));
      const heading = tip.clone().sub(new THREE.Vector3(...path.at(-2).slice(0,3))).normalize();
      shoot(tip,heading,1.25,path.at(-1)[3],3);
      // Smaller sprays leave the outer limbs at staggered heights, with bare wood below.
      const origin = new THREE.Vector3(...path.at(-3).slice(0,3));
      const lateral = tip.clone().sub(origin);
      lateral.y = 0;
      lateral.normalize().applyAxisAngle(new THREE.Vector3(0,1,0),1.1-random()*2.2);
      lateral.y = .55+random()*.35;
      shoot(origin,lateral.normalize(),.83,.028,2);

    }
    const stem = new THREE.Mesh(mergeGeometries(wood),this.bark);
    stem.castShadow = stem.receiveShadow = true;
    const canopy = new THREE.InstancedMesh(this.leafGeometry,this.leafMaterial,leaves.length);
    const tint = new THREE.Color();
    leaves.forEach((matrix,i) => {
      canopy.setMatrixAt(i,matrix);
      canopy.setColorAt(i,tint.setHSL(.20+random()*.048,.24+random()*.17,.29+random()*.19,THREE.SRGBColorSpace));
    });
    canopy.castShadow = canopy.receiveShadow = true;
    tree.add(stem,canopy);
    return tree;
  }
}
