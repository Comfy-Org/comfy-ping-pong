import * as THREE from 'three';
import { bayProjection } from './DistantBay.js';

// Tower centroids in metres east/north of 201 Spear. © OpenStreetMap contributors,
// ways 432712476 (W2) and 432712477 (W3). The paired suspension spans follow the
// longitudinal elevation in USGS Circular 947, fig. D2. Member sizes are approximate.
const W2 = [540.75,-54.36], W3 = [995.53,483.26];
const WATER = -2.2;

// Retain the bearing of every vertex from the current eye (also for reflection
// probes). Only compress depth beyond the foreground, inside that camera's far plane.
function steelMaterial() {
  return new THREE.ShaderMaterial({
    vertexColors: false,
    vertexShader: `
      varying vec3 finish;
      ${bayProjection}
      void main() {
        vec4 eye = modelViewMatrix * instanceMatrix * vec4(position,1.);
        float d = length(eye.xyz);
        vec3 n = normalize(mat3(modelMatrix * instanceMatrix) * normal);
        vec3 sun = normalize(mat3(modelMatrix) * vec3(-.8,.64,.43));
        float light = .42 + .16 * n.y + .68 * max(0.,dot(n,sun));
        finish = mix(instanceColor * light, vec3(.52,.61,.68), 1.-exp(-d/6800.));
        gl_Position = projectBay(eye);
      }`,
    fragmentShader: `
      varying vec3 finish;
      void main(){
        gl_FragColor = vec4(finish,1.);
        #include <colorspace_fragment>
      }`,
  });
}

export function buildWestBayBridge(project) {
  const [x,z] = project(W2), [x3,z3] = project(W3);
  const main = Math.hypot(x3-x,z3-z);
  const side = main * 1160/2310;
  const stations = [-side,0,main,main+side,main+2*side,2*main+2*side,2*main+3*side];
  const group = new THREE.Group();
  group.name = 'Bay Bridge west crossing';
  group.position.set(x,0,z);
  group.rotation.y = -Math.atan2(z3-z,x3-x);
  const members = [], dummy = new THREE.Object3D(), up = new THREE.Vector3(0,1,0);
  const steel = '#cdd1d2', web = '#9aa3ab', dark = '#536173', cable = '#798794';
  const truss = '#a0aab5', recess = '#69635d';
  const concrete = '#ccbfaa', stone = '#e1d5c0', wet = '#5a5350';
  function save(color) {
    dummy.updateMatrix();
    members.push({matrix:dummy.matrix.clone(),color});
  }
  function box(s,h,w,length,height,width,color) {
    dummy.position.set(s,h,w);
    dummy.quaternion.identity();
    dummy.scale.set(length,height,width);
    save(color);
  }
  function beam(a,b,width,depth,color) {
    const direction = new THREE.Vector3().subVectors(b,a);
    dummy.position.copy(a).lerp(b,.5);
    dummy.scale.set(width,direction.length(),depth);
    dummy.quaternion.setFromUnitVectors(up,direction.normalize());
    save(color);
  }
  const pt = (s,h,w)=>new THREE.Vector3(s,h,w);
  const signs = [-1,1];
  // Keep the existing approach extents. Rise gently to mid-crossing, including
  // the landward approach, so the two deck edges share a continuous grade.
  const start = stations[0]-350;
  const grade = Math.PI/(stations[6]+side);
  const deck = s=>61+6*Math.sin((s+side)*grade);
  const depth = 8.4, edge = 10.8;
  const saddles = stations.map((s,i)=>i%3===0 ? deck(s)+5.6 : 157);

  function roadway(a,b,panels) {
    // Run both slabs and projecting fascia girders on the same chord. The
    // floor beams and truss nodes meet directly below the suspension rods.
    const point = (j,y,w)=> {
      const s=THREE.MathUtils.lerp(a,b,j/panels);
      return pt(s,deck(s)+y,w);
    };
    for(let j=0;j<panels;j++) {
      if(j%4===0) {
        const end=Math.min(j+4,panels);
        for(const y of [0,-depth]) {
          beam(point(j,y,0),point(end,y,0),1.35,20.8,dark);
          for(const side of signs) {
            const w=side*edge;
            beam(point(j,y,w),point(end,y,w),1.13,.92,truss);
          }
        }
        for(const w of [-10.2,10.2])beam(point(j,1.02,w),point(end,1.02,w),.8,1,concrete);
      }
      const s=THREE.MathUtils.lerp(a,b,j/panels);
      box(s,deck(s)-depth-.82,0,.88,.6,21.6,dark);
      for(const side of signs) {
        const w=side*edge;
        const peak=point(j+.5,0,w);
        beam(point(j,0,w),point(j,-depth,w),.48,.54,truss);
        beam(point(j,-depth,w),peak,.68,.72,truss);
        beam(peak,point(j+1,-depth,w),.68,.72,truss);
      }
    }
  }

  function tower(s,nearCity) {
    const road=deck(s), foot=nearCity?8.6:5.5;
    // Photo estimates from the Embarcadero and the west span aerial
    // (Wikimedia Commons, Bay_Bridge_2022.jpg). W2 has an open fender
    // extending inland from its taller plinth.
    box(s,(foot+WATER)/2,0,12.6,foot-WATER,34.6,recess);
    const lift=(foot-WATER-2)/3;
    for(let j=0;j<3;j++)box(s,foot-(j+.5)*lift,0,13,lift-.14,35,concrete);
    box(s,foot-.35,0,13.7,.7,35.7,stone);
    box(s,WATER+1,0,17,2.1,39,wet);
    if(nearCity) {
      for(const side of signs)box(s-21,WATER+.94,side*18,26,1.9,3,wet);
      box(s-35,WATER+.94,0,3,1.9,39,wet);
    }

    // Solid battered shafts frame two diamonds below and three above the
    // roadway. No horizontal ties between the Xs, or steel across traffic.
    const leg = y=>10.8+.022*(157-y);
    for(const side of signs) {
      const shaft=(ds,y)=>pt(s+ds,y,side*leg(y));
      box(s,foot+.85,side*leg(foot),10,1.7,6.2,stone);
      beam(shaft(0,foot+1.7),shaft(0,157),7.1,3.24,web);
      for(const face of signs)beam(shaft(face*3.25,foot+1.7),shaft(face*3.25,157),.76,3.75,steel);
      box(s,156.65,side*edge,7.9,4.4,4.15,steel);
      box(s,159,side*edge,5.6,.9,3.1,web);
    }
    function lattice(bottom,top,count) {
      for(let j=0;j<count;j++) {
        const lo=THREE.MathUtils.lerp(bottom,top,j/count);
        const hi=THREE.MathUtils.lerp(bottom,top,(j+1)/count);
        for(const side of signs)beam(pt(s,lo,side*leg(lo)),pt(s,hi,-side*leg(hi)),3.8,2.45,steel);
        box(s,(lo+hi)/2,0,4.1,5,4.45,steel);
      }
    }
    const sill=foot+4.35;
    lattice(sill,road-depth-1,2);
    lattice(road+7,151,3);
    box(s,sill,0,4.9,3,2*leg(sill),steel);
    box(s,road-depth-1,0,6,2.4,2*leg(road),web);
    box(s,151,0,5.7,2.6,22,steel);
    box(s,157,0,5,1.1,22,steel);
    for(const w of [-6,-2,2,6])box(s,154,w,4.9,4.6,1.1,steel);
    box(s,158,0,2.1,4.5,1.6,web);
  }

  function anchorage(s,central) {
    // The concrete stops beneath the lower carriageway. Separate buttresses
    // receive the cables on either side of the open deck passage.
    const road=deck(s), seat=road-depth-1, length=central?43:26;
    box(s,WATER+1.5,0,length+8,3.1,39,wet);
    box(s,WATER+3.25,0,length+6,.6,37,stone);
    // Broad raking end faces with a narrow recessed joint down the middle.
    box(s,(WATER+seat)/2,0,length-2,seat-WATER,26,recess);
    for(const end of signs) {
      const x=s+end*length/2;
      for(const w of [-6.65,6.65]) {
        beam(pt(x+end*.8,WATER+3,w),pt(x-end*1.1,seat,w),3.6,12.6,concrete);
      }
      box(x,seat-.75,0,3.8,1.5,27,recess);
      box(x,seat-1.9,0,3.8,.8,27,stone);
    }
    for(const side of signs) {
      const w=side*13.7;
      for(const end of signs) {
        const x=s+end*(length/2-2.75);
        beam(pt(x,WATER+3,side*15),pt(x,seat,w),5.5,3.4,stone);
      }
      for(let j=0;j<4;j++) {
        const x=s+(j-1.5)*(length-11)/4;
        beam(pt(x,WATER+3,side*14.8),pt(x,seat,side*13.5),(length-11)/4-.18,3.2,concrete);
      }
      box(s,seat,w,length+1,2,3.8,stone);
      box(s,road-1.9,w,length,14.8,3.3,web);
      for(let j=0;j<=4;j++)box(s+length*(j/4-.5),road-2,w,1.25,15.4,4,steel);
      box(s,road+5.65,w,length+1.25,1.2,4,steel);
      for(const end of signs)box(s+end*(length/2-2),road+5.4,side*11.6,5,2.1,3.4,steel);
    }
    box(s,road+7.9,0,4,1.4,29,steel);
    for(const side of signs)box(s,road+6,side*13.5,4.1,3,3,steel);
  }

  roadway(start,stations[0],27);
  for(const i of [1,2,4,5])tower(stations[i],i===1);
  for(const i of [0,3,6])anchorage(stations[i],i===3);
  for(let i=1;i<stations.length;i++) {
    const a=stations[i-1], b=stations[i], h0=saddles[i-1],h1=saddles[i];
    const sag=(i===2||i===5) ? (h0+h1)/2-deck((a+b)/2)-4.5 : 19;
    const height=t=>THREE.MathUtils.lerp(h0,h1,t)-4*sag*t*(1-t);
    const panels=Math.round((b-a)/13);
    roadway(a,b,panels);
    for(const w of [-edge,edge]) {
      for(let j=0;j<panels;j++){
        const t=j/panels, next=(j+1)/panels, s=THREE.MathUtils.lerp(a,b,t);
        beam(pt(s,height(t),w),pt(THREE.MathUtils.lerp(a,b,next),height(next),w),.82,.82,cable);
        if(j)beam(pt(s,deck(s),w),pt(s,height(t),w),.32,.32,steel);
      }
    }
  }
  const mesh=new THREE.InstancedMesh(new THREE.BoxGeometry(),steelMaterial(),members.length);
  const tint=new THREE.Color();
  members.forEach(({matrix,color},i)=>{
    mesh.setMatrixAt(i,matrix);
    mesh.setColorAt(i,tint.set(color));
  });
  mesh.frustumCulled=false;
  group.add(mesh);
  return group;
}
