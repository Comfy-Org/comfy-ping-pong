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
  const red = new THREE.MeshStandardMaterial({vertexColors: true, roughness: .42, side: THREE.DoubleSide});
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
    // Sweep a broad, softly bevelled section around the bend. Both exposed
    // ends retain their width across the bow and finish in a flat gold face.
    const vertices=[], indices=[], steps=36, sides=16;
    const rounded=v=>Math.sign(v)*Math.abs(v)**.65;
    for(let ring=0;ring<=steps;ring++){
      const t=ring/steps, center=curve.getPointAt(t), tangent=curve.getTangentAt(t);
      const halfHeight=width*(1-.52*t**2), halfDepth=1.00-.16*t;
      for(let j=0;j<sides;j++){
        const angle=2*Math.PI*j/sides, h=rounded(Math.cos(angle))*halfHeight;
        vertices.push(center.x-h*tangent.y,center.y+h*tangent.x,rounded(Math.sin(angle))*halfDepth);
        if(ring<steps){
          const a=ring*sides+j, b=ring*sides+(j+1)%sides;
          indices.push(a,b,b+sides,a,b+sides,a+sides);
        }
      }
    }
    for(const ring of [0,steps]){
      const start=vertices.length/3;
      vertices.push(...vertices.slice(ring*sides*3,(ring+1)*sides*3));
      for(let j=1;j<sides-1;j++){
        if(ring===0)indices.push(start,start+j+1,start+j);
        else indices.push(start,start+j,start+j+1);
      }
    }
    const geometry=new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
    geometry.setIndex(indices);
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
    const verts=[], colors=[];
    const enamelColors=[0x982c24,0xd94b32,0xa93025].map(color=>new THREE.Color(color));
    function triangle(a,b,c,tone){
      for(const v of [a,b,c]){verts.push(v.x,v.y,v.z);colors.push(tone.r,tone.g,tone.b)}
    }
    function edge(i){
      const t=.535+i*.0305;
      const width=.22+1.55*Math.sin(Math.min(1,i/5)*Math.PI/2)*(1-.15*(i/14)**2);
      return point(t,width,.77*width);
    }
    for(let i=0;i<14;i++){
      const t=.535+i*.0305, a=point(t,.17,0), b=point(t+.0305,.17,0);
      const d=edge(i), c=edge(i+1), crest=a.clone().lerp(c,.72);
      crest.x+=.15*Math.sin(angle);crest.z-=.15*Math.cos(angle);
      triangle(a,b,crest,enamelColors[0]);triangle(b,c,crest,enamelColors[0]);
      triangle(c,d,crest,enamelColors[1]);triangle(d,a,crest,enamelColors[2]);
    }
    const geometry=new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));
    geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
    geometry.computeVertexNormals();
    mesh(geometry,red);
  }
  return group;
}
