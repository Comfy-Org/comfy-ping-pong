import * as THREE from 'three';

// Silhouette and finishes from the artists' fabricator, Kreysler & Associates.
// The buried grip, exposed limbs and vane profiles are estimated from photographs.
export function buildCupidsSpan() {
  const group = new THREE.Group();
  group.name = "Cupid's Span";
  // The long axis follows artwork footprint OSM 175010375.
  group.rotation.y = -Math.atan2(9.2, 15.7);
  const enamel = new THREE.MeshStandardMaterial({color: '#d89335', roughness: .36});
  const steel = new THREE.MeshStandardMaterial({color: '#b9c0bc', roughness: .31, metalness: .46});
  const cable = new THREE.MeshStandardMaterial({color: '#585654', roughness: .65});
  const red = new THREE.MeshStandardMaterial({color: '#be3024', roughness: .42, side: THREE.DoubleSide});
  const vec = (x,y,z=0) => new THREE.Vector3(x,y,z);
  function mesh(geometry, material) {
    const obj = new THREE.Mesh(geometry, material);
    group.add(obj);
    return obj;
  }
  function rod(a, b, radius, material) {
    const delta = b.clone().sub(a);
    const obj = mesh(new THREE.CylinderGeometry(radius,radius,delta.length(),12), material);
    obj.position.copy(a).lerp(b,.5);
    obj.quaternion.setFromUnitVectors(vec(0,1),delta.normalize());
  }
  function limb(points, width) {
    const curve = new THREE.CatmullRomCurve3(points.map(([x,y])=>vec(x,y)));
    const geometry = new THREE.TubeGeometry(curve,32,1,12,false);
    const pos = geometry.attributes.position;
    for (let ring=0; ring<=32; ring++) {
      const t=ring/32, c=curve.getPointAt(t);
      const taper=Math.sqrt(1-.998*t**3);
      for (let j=0; j<=12; j++) {
        const i=ring*13+j;
        pos.setXYZ(i,c.x+(pos.getX(i)-c.x)*width*taper,
          c.y+(pos.getY(i)-c.y)*width*taper,c.z+(pos.getZ(i)-c.z)*.86*taper);
      }
    }
    geometry.computeVertexNormals();
    mesh(geometry,enamel);
  }
  limb([[-3,-2],[-5,1],[-7,5.3],[-9.3,9],[-11.6,9.8],[-13.8,9.6]],1.05);
  limb([[3,-2],[5.9,.75],[9.4,3.5],[12.8,4.4],[15.1,4.1],[17,3.35]],1.18);
  const base=vec(.35,-1), top=vec(-1.25,17.8,-2.2);
  rod(base,top,.25,steel);
  const nock=base.clone().lerp(top,.952);
  rod(vec(-13.25,9.65),nock,.061,cable);
  rod(vec(16.55,3.5),nock,.061,cable);
  // Each vane has overlapping diagonal ridges and a scalloped, swept edge.
  for (let vane=0; vane<3; vane++) {
    const angle=vane*Math.PI*2/3;
    const point=(t,r,lift)=>base.clone().lerp(top,t).add(vec(Math.cos(angle)*r,lift,Math.sin(angle)*r));
    const verts=[];
    for (let i=0;i<13;i++) {
      const t=.54+i*.033, w=1.48*Math.min(1,(i+1)/3.5);
      const a=point(t,.18,0), b=point(t+.035,.18,0);
      const c=point(t+.035,w+.26,1.04), d=point(t,w,.68), ridge=point(t+.01,w*.7,.43);
      ridge.x+=.11*Math.sin(angle); ridge.z-=.11*Math.cos(angle);
      for(const v of [a,b,ridge,b,c,ridge,c,d,ridge,d,a,ridge]) verts.push(v.x,v.y,v.z);
    }
    const geometry=new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));
    geometry.computeVertexNormals();
    mesh(geometry,red);
  }
  return group;
}
