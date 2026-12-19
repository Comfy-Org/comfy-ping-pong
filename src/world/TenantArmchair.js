import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { upholstery } from './ReceptionChair.js';

// The lounge chairs in IMG_0214 have a high square back, level arm tops
// and one continuous outside shell. Dimensions are estimated from the seat.
export function tenantArmchair(random) {
  const chair=new THREE.Group();
  chair.name='Tenant lounge woven armchair';
  const cloth=upholstery(random);
  const frame=new THREE.MeshStandardMaterial({color:'#2d2b2c',roughness:.52,metalness:.54});
  const xz=(x,z)=>new THREE.Vector2(x,z);
  const path=new THREE.CurvePath();
  const line=(a,b)=>path.add(new THREE.LineCurve(a,b));
  const bend=(a,c,b)=>path.add(new THREE.QuadraticBezierCurve(a,c,b));
  line(xz(-.368,.327),xz(-.368,-.215));
  bend(xz(-.368,-.215),xz(-.368,-.333),xz(-.248,-.333));
  line(xz(-.248,-.333),xz(.248,-.333));
  bend(xz(.248,-.333),xz(.368,-.333),xz(.368,-.215));
  line(xz(.368,-.215),xz(.368,.327));
  const position=[],uv=[],indices=[],sections=52,sides=16;
  for(let i=0;i<=sections;i++){
    const t=i/sections, p=path.getPoint(t), tangent=path.getTangent(t);
    const shoulder=1-THREE.MathUtils.smoothstep(p.y,-.271,-.022);
    const top=.626+.293*shoulder, base=.231+.026*Math.max(0,p.y/.327);
    for(let j=0;j<sides;j++){
      const a=2*Math.PI*j/sides, sn=Math.sin(a), cs=Math.cos(a);
      const level=.5+.5*Math.sign(sn)*Math.pow(Math.abs(sn),.40);
      const offset=.054*Math.sign(cs)*Math.pow(Math.abs(cs),.44);
      const x=p.x*(.94+.06*level)-tangent.y*offset;
      const z=p.y+(.5-level)*shoulder*.065+tangent.x*offset;
      const y=base+(top-base)*level;
      position.push(x,y,z);uv.push(t*4.35,y*2.1);
      if(i>0){
        const k=(i-1)*sides+j, n=(i-1)*sides+(j+1)%sides;
        indices.push(k,k+sides,n,n,k+sides,n+sides);
      }
    }
  }
  for(const end of [0,sections*sides]){
    for(let j=1;j<sides-1;j++)indices.push(end,end+j,end+j+1);
  }
  const shell=new THREE.BufferGeometry();
  shell.setAttribute('position',new THREE.Float32BufferAttribute(position,3));
  shell.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  shell.setIndex(indices);shell.computeVertexNormals();
  chair.add(new THREE.Mesh(shell,cloth));

  function cushion(w,h,d,y,z,tilt,r) {
    const part=new THREE.Mesh(new RoundedBoxGeometry(w,h,d,4,r),cloth);
    part.position.set(0,y,z);part.rotation.x=tilt;chair.add(part);
  }
  cushion(.665,.128,.64,.391,.018,-.023,.058);
  cushion(.633,.455,.139,.674,-.235,-.148,.058);
  // A sewn welt follows the front lip. Axial subdivisions also describe
  // the front cushion between the corners for the sitting system.
  const welt=new THREE.Mesh(new THREE.CylinderGeometry(.004,.004,.59,8,10),cloth);
  welt.rotation.z=Math.PI/2;welt.position.set(0,.390,.340);
  chair.add(welt);
  const rod=(a,b,r)=>{
    const axis=b.clone().sub(a);
    const mesh=new THREE.Mesh(new THREE.CylinderGeometry(r,r,axis.length(),8),frame);
    mesh.position.copy(a).lerp(b,.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),axis.normalize());
    chair.add(mesh);
  };
  for(const s of [-1,1]){
    for(const f of [-1,1]){
      rod(new THREE.Vector3(s*.352,.012,f*.309),new THREE.Vector3(s*.302,.282,f*.249),.0095);
    }
    rod(new THREE.Vector3(s*.331,.115,-.285),new THREE.Vector3(s*.331,.115,.285),.008);
  }
  for(const z of [-.249,.249])
    rod(new THREE.Vector3(-.302,.251,z),new THREE.Vector3(.302,.251,z),.012);
  chair.traverse(part=>{if(part.isMesh)part.castShadow=part.receiveShadow=true;});
  return chair;
}
