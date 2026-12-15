import * as THREE from 'three';
import { contactPatches } from './CycleGeometry.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// Matt's IMG_0214, glass-door end of the desk. Local +Z is the front.
// Seat, arm and back heights are estimated at 0.47, 0.67 and 1.10 m.
export function receptionChair(steel) {
  const chair = new THREE.Group();
  const hide = new THREE.MeshStandardMaterial({color:'#31302e', roughness:.56});
  const welt = new THREE.MeshStandardMaterial({color:'#252423', roughness:.65});
  const frame = new THREE.MeshStandardMaterial({color:'#292b2b', roughness:.52});
  const tire = new THREE.MeshStandardMaterial({color:'#272725', roughness:.91});
  function mesh(geometry, material, x, y, z) {
    const part = new THREE.Mesh(geometry, material);
    part.position.set(x,y,z);
    part.castShadow = part.receiveShadow = true;
    chair.add(part);
    return part;
  }
  function rod(a,b,r,material) {
    const start=new THREE.Vector3(...a), end=new THREE.Vector3(...b);
    const axis=end.clone().sub(start), mid=start.add(end).multiplyScalar(.5);
    const part=mesh(new THREE.CylinderGeometry(r,r,axis.length(),10),material,mid.x,mid.y,mid.z);
    part.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),axis.normalize());
  }
  mesh(new THREE.CylinderGeometry(.036,.041,.18,16),frame,0,.28,0);
  mesh(new THREE.CylinderGeometry(.023,.025,.16,16),steel,0,.18,0);
  mesh(new THREE.CylinderGeometry(.052,.044,.056,16),steel,0,.118,0);
  const contacts=[[0,0,.25,.20]];
  for(let i=0;i<5;i++){
    const a=i*2*Math.PI/5+.28, dx=Math.sin(a), dz=Math.cos(a);
    contacts.push([dx*.281,dz*.281+.011,.043,.031]);
    // Flat die-cast spokes arch down towards a small swivelling twin wheel.
    const spoke=mesh(new THREE.BoxGeometry(.035,.036,.269),steel,dx*.158,.102,dz*.158);
    spoke.rotation.order='YXZ';spoke.rotation.y=a;spoke.rotation.x=.17;
    rod([dx*.281,.096,dz*.281],[dx*.281,.048,dz*.281],.012,frame);
    for(const side of [-1,1]){
      const wheel=mesh(new THREE.CylinderGeometry(.032,.032,.016,14),tire,
        dx*.281+dz*side*.011,.034,dz*.281-dx*side*.011+.011);
      wheel.rotation.order='YXZ';wheel.rotation.y=a;wheel.rotation.z=Math.PI/2;
    }
  }
  const shade=contactPatches(contacts);
  shade.position.y=.005;
  mesh(new RoundedBoxGeometry(.35,.075,.32,2,.024),frame,0,.366,-.018);
  const cushion=mesh(new RoundedBoxGeometry(.50,.089,.444,4,.04),hide,0,.441,.012);
  cushion.rotation.x=.033;
  for(const side of [-1,1]){
    rod([side*.18,.38,-.11],[side*.244,.637,-.096],.019,frame);
    const pad=mesh(new RoundedBoxGeometry(.063,.042,.243,3,.020),frame,side*.243,.658,-.017);
    pad.rotation.x=.045;
  }
  // Continuous upholstered surface. The front bows around the sitter and
  // gathers at the lumbar curve, with a narrow piped seam around the edge.
  const nx=24,ny=26,pos=[],idx=[];
  function point(u,v,back=false){
    const corner=Math.max(0,(v-.84)/.16);
    const half=.223+.022*Math.sin(v*Math.PI)-.025*corner*corner;
    const x=u*half;
    const y=.475+.636*v-.025*Math.abs(u)**4*corner*corner;
    const sweep=-.145-.115*v+.072*u*u;
    const padding=.039+.029*Math.sin(v*Math.PI);
    const fold=.006*Math.sin(u*19+2*Math.sin(v*4))*(.35+v*.65)*(1-u*u);
    return [x,y,back?sweep-.028:sweep+padding+fold];
  }
  for(const back of [false,true]){
    const start=pos.length/3;
    for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
      pos.push(...point(2*i/nx-1,j/ny,back));
      if(i && j){
        const d=start+j*(nx+1)+i,c=d-1,b=d-nx-1,a=b-1;
        if(back)idx.push(a,d,b,a,c,d);else idx.push(a,b,d,a,d,c);
      }
    }
  }
  const layer=(nx+1)*(ny+1),outline=[];
  for(let i=0;i<=nx;i++)outline.push(i);
  for(let j=1;j<=ny;j++)outline.push(j*(nx+1)+nx);
  for(let i=nx-1;i>=0;i--)outline.push(ny*(nx+1)+i);
  for(let j=ny-1;j>0;j--)outline.push(j*(nx+1));
  for(let k=0;k<outline.length;k++){
    const a=outline[k],b=outline[(k+1)%outline.length];
    idx.push(a,a+layer,b+layer,a,b+layer,b);
  }
  const back=new THREE.BufferGeometry();
  back.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  back.setIndex(idx);back.computeVertexNormals();mesh(back,hide,0,0,0);
  const seam=outline.map(i=>new THREE.Vector3(...pos.slice(i*3,i*3+3)));
  mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(seam,true),88,.0035,5,true),welt,0,0,0);
  return {chair,shade};
}
