import * as THREE from 'three';

// Tower centroids in metres east/north of 201 Spear. © OpenStreetMap contributors,
// ways 432712476 (W2) and 432712477 (W3). The paired suspension spans follow the
// longitudinal elevation in USGS Circular 947, fig. D2. Member sizes are approximate.
const W2 = [540.75,-54.36], W3 = [995.53,483.26];
const WATER = -2.2;
const TOPS = [56,157,157,85,157,157,66];

// Retain the bearing of every vertex from the current eye (also for reflection
// probes). Only compress depth beyond the foreground, inside that camera's far plane.
function steelMaterial() {
  return new THREE.ShaderMaterial({
    vertexColors: false,
    vertexShader: `
      varying vec3 finish;
      void main() {
        vec4 eye = modelViewMatrix * instanceMatrix * vec4(position,1.);
        float d = length(eye.xyz);
        vec3 n = normalize(mat3(modelMatrix * instanceMatrix) * normal);
        float light = .68 + .32 * max(0.,dot(n,normalize(vec3(-.55,.8,.3))));
        finish = mix(instanceColor * light, vec3(.52,.61,.68), 1.-exp(-d/6800.));
        gl_Position = projectionMatrix * eye;
        float farPlane = projectionMatrix[3][2] / (projectionMatrix[2][2]+1.);
        float start = farPlane*.86;
        float z = -eye.z;
        if (z > start) {
          float range = farPlane*.13;
          float depth = start + range*(1.-exp(-(z-start)/range));
          gl_Position.z = gl_Position.w * (-projectionMatrix[2][2] + projectionMatrix[3][2]/depth);
        }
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
  const steel = '#9ba5a7', dark = '#68757b', concrete = '#a29d90', cable = '#879699';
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
  const deck = s=>61+6*Math.sin(Math.PI*THREE.MathUtils.clamp((s+side)/(stations[6]+side),0,1));

  // Upper and lower deck plates, with open Warren trusses visible between them.
  for(let i=0;i<stations.length;i++) {
    const a=i===0 ? stations[0]-350 : stations[i-1], b=stations[i];
    const panels=Math.ceil((b-a)/16);
    for(let j=0;j<panels;j++) {
      const lo=THREE.MathUtils.lerp(a,b,j/panels), hi=THREE.MathUtils.lerp(a,b,(j+1)/panels);
      const mid=(lo+hi)/2, h=deck(mid);
      for(const offset of [0,-8.4])box(mid,h+offset,0,hi-lo+.04,1.25,20,dark);
      for(const w of [-10,10]) {
        beam(pt(lo,deck(lo)-8.2,w),pt(mid,h,w),.67,.7,steel);
        beam(pt(mid,h,w),pt(hi,deck(hi)-8.2,w),.67,.7,steel);
      }
    }
  }
  for(const i of [1,2,4,5]) {
    const s=stations[i];
    box(s,WATER+3.3,0,22,6.6,38,concrete);
    for(const w of [-12,12]) {
      for(const face of [-3.1,3.1])box(s+face,81,w,1.7,152,3.1,steel);
      for(let j=0;j<13;j++) {
        const lo=6+j*11.5, hi=lo+11.5;
        beam(pt(s-3.1,lo,w),pt(s+3.1,hi,w),.85,1.25,steel);
        beam(pt(s+3.1,lo,w),pt(s-3.1,hi,w),.85,1.25,steel);
      }
    }
    const levels=[6,33,57,78,103,129,155];
    for(let j=1;j<levels.length;j++) {
      const lo=levels[j-1],hi=levels[j];
      box(s,hi,0,6.85,2.25,26,steel);
      for(const side of [-1,1])beam(pt(s,lo,side*12),pt(s,hi,-side*12),2.1,2.4,steel);
    }
    box(s,156.8,0,7.1,1.9,29,steel);
  }
  for(const i of [0,3,6]) {
    const h=TOPS[i],s=stations[i];
    box(s,(h+WATER)/2,0,i===3?54:36,h-WATER,33,concrete);
  }
  for(let i=1;i<stations.length;i++) {
    const a=stations[i-1], b=stations[i], h0=TOPS[i-1],h1=TOPS[i];
    const sag=(i===2||i===5) ? (h0+h1)/2-deck((a+b)/2)-4.5 : 19;
    const height=t=>THREE.MathUtils.lerp(h0,h1,t)-4*sag*t*(1-t);
    const panels=Math.round((b-a)/13);
    for(const w of [-10.8,10.8]) {
      for(let j=0;j<panels;j++){
        const t=j/panels, next=(j+1)/panels, s=THREE.MathUtils.lerp(a,b,t);
        beam(pt(s,height(t),w),pt(THREE.MathUtils.lerp(a,b,next),height(next),w),.82,.82,cable);
        if(j && height(t)>deck(s))beam(pt(s,deck(s),w),pt(s,height(t),w),.32,.32,steel);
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
