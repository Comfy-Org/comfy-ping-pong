import * as THREE from 'three';

// IMG_0214 shows parallel fine cords over the guest-facing walnut blades.
// Fine amber pin lights alternate with larger, unlit pearly drops. All lengths
// are estimates from that view. These are static decorations above the desk.
export function receptionLightStrands(x,start,end,top) {
  const count=23;
  const group=new THREE.Group();
  group.name='Reception hanging lights';
  const cords=new THREE.InstancedMesh(new THREE.CylinderGeometry(1,1,1,5),
    new THREE.MeshStandardMaterial({color:'#967b55',roughness:.64}),count);
  const lamps=[], drops=[];
  const lengths=[2.86,2.55,2.72,2.48,2.81,2.62,2.75];
  const transform=new THREE.Object3D();
  let seed=201;
  const random=()=>{
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    return seed/4294967296;
  };
  for(let i=0;i<count;i++){
    const z=start+(end-start)*(i+.5)/count;
    const length=lengths[i%lengths.length]+random()*.08;
    const bottom=top-length;
    const face=x-random()*.015;
    transform.position.set(face,top-length/2,z);
    transform.scale.set(.0023,length,.0023);
    transform.updateMatrix();
    cords.setMatrixAt(i,transform.matrix);
    for(let y=top-.07-random()*.10;y>bottom+.07;y-=.15+random()*.07){
      lamps.push([face-.005,y,z+(random()-.5)*.014,.006+random()*.006]);
    }
    for(let y=bottom;y<top-.11;y+=.34+random()*.28){
      drops.push([face,y,z,.012+random()*.010]);
    }
  }
  group.add(cords);
  addBeads(group,lamps,new THREE.MeshBasicMaterial({color:'#ffe4a1',toneMapped:false}));
  addBeads(group,drops,new THREE.MeshStandardMaterial({color:'#eadcc8',metalness:.24,roughness:.28}));
  return group;
}

function addBeads(group,points,material) {
  const transform=new THREE.Object3D();
  const mesh=new THREE.InstancedMesh(new THREE.SphereGeometry(1,8,6),material,points.length);
  for(const [i,[bx,by,bz,radius]] of points.entries()){
    transform.position.set(bx,by,bz);
    transform.scale.set(radius,radius*1.14,radius);
    transform.updateMatrix();
    mesh.setMatrixAt(i,transform.matrix);
  }
  group.add(mesh);
}

// IMG_0214 and the reverse view down the lift hall show white batting and
// gold and pearl ornaments at the square rims, with pin lights on the spiral.
export function dressLobbyTopiaries(group,planters) {
  const lamps=[], gold=[], pearl=[];
  const batting=new THREE.MeshStandardMaterial({color:'#f3efe8',roughness:1});
  for(const [x,z] of planters){
    const roll=new THREE.Mesh(new THREE.BoxGeometry(.32,.04,.32),batting);
    roll.position.set(x,.952,z);
    group.add(roll);
    for(let i=0;i<16;i++){
      const angle=i*Math.PI/8;
      const wisp=new THREE.Mesh(new THREE.IcosahedronGeometry(1,1),batting);
      wisp.scale.set(.063,.031+.008*Math.cos(i),.052);
      wisp.position.set(x+.132*Math.cos(angle),.977,z+.132*Math.sin(angle));
      group.add(wisp);
    }
    for(let i=0;i<10;i++){
      const angle=i*2.4;
      const radius=.115+.025*Math.sin(i);
      const size=.032+.014*(.5+.5*Math.cos(i*1.7));
      (i%3===0?pearl:gold).push([x+radius*Math.cos(angle),.989+size,z+radius*Math.sin(angle),size]);
    }
    for(let i=0;i<75;i++){
      const t=i/74, angle=t*Math.PI*6.5;
      const r=.15*(1-t)+.016+(.106-.057*t)*1.03;
      lamps.push([x+Math.cos(angle)*r,.97+t*1.66,z+Math.sin(angle)*r,.008+.002*Math.cos(i)]);
    }
  }
  addBeads(group,lamps,new THREE.MeshBasicMaterial({color:'#ffdb87',toneMapped:false}));
  addBeads(group,gold,new THREE.MeshStandardMaterial({color:'#ccb172',metalness:.65,roughness:.22}));
  addBeads(group,pearl,new THREE.MeshStandardMaterial({color:'#f5eddb',metalness:.17,roughness:.29}));
}

// The gold wreath sits inside the central transom in both IMG_0212 and IMG_0213.
export function entranceWreath(environment) {
  const group=new THREE.Group();
  group.name='Spear transom wreath';
  const backing=new THREE.Mesh(new THREE.TorusGeometry(.335,.089,8,48),
    new THREE.MeshStandardMaterial({color:'#4b4630',roughness:.86}));
  backing.scale.y=1.12;
  group.add(backing);
  const gold=new THREE.MeshStandardMaterial({color:'#e8bd59',metalness:.83,roughness:.21,envMap:environment});
  const champagne=new THREE.MeshStandardMaterial({color:'#e5d6ab',metalness:.62,roughness:.32,envMap:environment});
  const polished=[],satin=[],lights=[];
  // Stagger three rings around the wire form and leave the middle open.
  for(let row=0;row<3;row++){
    const count=[31,37,42][row];
    for(let i=0;i<count;i++){
      const a=2*Math.PI*(i+.43*row)/count;
      const r=.255+row*.075+.009*Math.sin(17*a+row);
      const x=r*Math.cos(a),y=1.12*r*Math.sin(a);
      const z=row===1?-.080:-.035;
      const size=.031+.025*(.5+.5*Math.sin(i*4.31+row));
      (i%7===0?satin:polished).push([x,y,z+.014*Math.sin(7*a),size]);
      polished.push([x-.035*Math.sin(a),y+.035*Math.cos(a),z-.025,.019+.007*Math.cos(i)]);
      lights.push([x+.018*Math.cos(3*a),y+.021*Math.sin(5*a),z-size*.92,.007+.004*(i%3)/2]);
    }
  }
  addBeads(group,polished,gold);
  addBeads(group,satin,champagne);
  addBeads(group,lights,new THREE.MeshBasicMaterial({color:'#fff0b2',toneMapped:false}));

  // A folded strip has two differently facing facets down its length. Loops
  // and tails share one geometry so the metallic ribbon catches the door light.
  const ribbon=[];
  function strip(curve,width,twist) {
    const rows=[];
    for(let i=0;i<=18;i++){
      const t=i/18, center=curve.getPoint(t),tangent=curve.getTangent(t);
      const angle=twist*Math.sin(t*Math.PI);
      const across=new THREE.Vector3(-tangent.y,tangent.x,0).normalize();
      across.multiplyScalar(Math.cos(angle));across.z=Math.sin(angle);
      rows.push([center.clone().addScaledVector(across,-width/2),
        center.clone().add(new THREE.Vector3(0,0,-.014)),
        center.clone().addScaledVector(across,width/2)]);
    }
    for(let i=1;i<rows.length;i++){
      for(let col=0;col<2;col++){
        const a=rows[i-1],b=rows[i];
        for(const v of [a[col],b[col],b[col+1],a[col],b[col+1],a[col+1]])ribbon.push(v.x,v.y,v.z);
      }
    }
  }
  for(const side of [-1,1]){
    const v=(x,y,z)=>new THREE.Vector3(x*side,y,z);
    strip(new THREE.CubicBezierCurve3(v(0,.35,-.11),v(.25,.69,-.12),
      v(.29,.35,-.27),v(.015,.36,-.15)),.082,side*.76);
    strip(new THREE.CubicBezierCurve3(v(0,.35,-.13),v(.11,.27,-.22),
      v(.03,.15,-.16),v(.13,.07,-.18)),.079,side*.95);
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(ribbon,3));
  geo.computeVertexNormals();
  const weave=champagne.clone();
  weave.side=THREE.DoubleSide;weave.roughness=.45;
  group.add(new THREE.Mesh(geo,weave));
  return group;
}
