import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Static desk accessories from IMG_0214. Local +Z faces the visitor.
// The printed log is blank. All equipment sits on the existing transaction ledge.
export function receptionCounterAccessories() {
  const group=new THREE.Group();
  group.name='Reception phone and visitor log';
  const rubber=new THREE.MeshStandardMaterial({color:'#272728',roughness:.76});
  const shell=new THREE.MeshStandardMaterial({color:'#38383a',roughness:.48});
  const trim=new THREE.MeshStandardMaterial({color:'#595958',roughness:.39});
  const paper=new THREE.MeshStandardMaterial({color:'#e9e3cf',roughness:.88});
  const parts=new Map();
  const phone=new THREE.Object3D();
  phone.position.set(-1.37,0,.35);
  phone.rotation.y=-.40;
  phone.updateMatrixWorld();
  const panel=new THREE.Object3D();
  phone.add(panel);
  panel.position.set(0,.107,0);
  panel.rotation.x=.53;
  panel.updateMatrixWorld();

  function part(material,geometry,x,y,z,frame,rx=0,ry=0,rz=0) {
    const pose=new THREE.Object3D();
    pose.position.set(x,y,z);
    pose.rotation.set(rx,ry,rz);
    pose.updateMatrix();
    geometry.applyMatrix4(pose.matrix);
    if(frame)geometry.applyMatrix4(frame.matrixWorld);
    const triangles=geometry.index?geometry.toNonIndexed():geometry;
    if(triangles!==geometry)geometry.dispose();
    if(!parts.has(material))parts.set(material,[]);
    parts.get(material).push(triangles);
  }
  const slab=(mat,w,h,d,r,x,y,z,frame,rx=0,ry=0,rz=0)=>
    part(mat,new RoundedBoxGeometry(w,h,d,2,r),x,y,z,frame,rx,ry,rz);

  // The flared kickstand and lower lip leave daylight under the tilted telephone.
  slab(rubber,.174,.009,.150,.004,0,.005,.003,phone);
  slab(shell,.104,.082,.011,.004,0,.042,.040,phone,.43);
  slab(shell,.227,.161,.030,.009,0,0,0,panel);
  slab(trim,.215,.013,.006,.002,0,.042,.016,panel);
  for(let i=0;i<10;i++)
    slab(rubber,.009,.004,.004,.001,-.067+i*.014,.050,.016,panel);
  for(const x of [-.036,-.010,.019])
    slab(rubber,.015,.010,.003,.001,x,-.039,.016,panel);
  // The receiver sits on the staff side, with both earpieces standing proud.
  slab(rubber,.186,.022,.032,.010,0,.067,-.026,panel);
  for(const x of [-.083,.083])
    slab(rubber,.047,.040,.043,.012,x,.064,-.030,panel);
  slab(trim,.113,.043,.004,.003,.018,.019,-.017,panel);
  for(let row=0;row<3;row++)for(let col=0;col<4;col++)
    slab(rubber,.018,.011,.005,.002,-.043+col*.026,-.018-row*.017,-.017,panel);

  // Low mouse and an open landscape logbook, beside the phone in the photo.
  const mouse=new THREE.SphereGeometry(1,14,8,0,Math.PI*2,0,Math.PI/2);
  mouse.scale(.033,.032,.053);
  part(shell,mouse,-1.48,.002,.075,null,0,.16);
  slab(rubber,.009,.006,.021,.002,-1.48,.031,.065,null,0,.16);
  const ledger=new THREE.Object3D();
  ledger.position.set(-1.02,0,.34);
  ledger.rotation.y=-.08;
  ledger.updateMatrixWorld();
  slab(rubber,.324,.012,.224,.005,0,.007,0,ledger);
  for(const side of [-1,1]){
    slab(paper,.152,.011,.210,.003,side*.078,.017,0,ledger,0,0,-side*.025);
  }
  const c=document.createElement('canvas');
  c.width=512;c.height=352;
  const ctx=c.getContext('2d');
  ctx.fillStyle='#eee8d5';ctx.fillRect(0,0,c.width,c.height);
  ctx.strokeStyle='#a7a395';ctx.lineWidth=1.6;
  for(const left of [12,274]){
    for(let row=0;row<13;row++){
      const y=30+row*23;
      ctx.beginPath();ctx.moveTo(left,y);ctx.lineTo(left+225,y);ctx.stroke();
    }
    for(const col of [0,46,155,225]){
      ctx.beginPath();ctx.moveTo(left+col,30);ctx.lineTo(left+col,306);ctx.stroke();
    }
  }
  ctx.fillStyle='#aaa28d';ctx.fillRect(253,0,5,352);
  const map=new THREE.CanvasTexture(c);
  map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;
  const page=new THREE.MeshStandardMaterial({map,roughness:.92});
  part(page,new THREE.PlaneGeometry(.302,.204),0,.026,0,ledger,-Math.PI/2);
  // The small amber vessel on the return catches a line of window light
  // around its scalloped lip. Its diameter (~8 cm) is estimated from IMG_0213.
  const amber = new THREE.MeshPhysicalMaterial({color:'#c87b20',emissive:'#804006',
    emissiveIntensity:.33,roughness:.22,clearcoat:.86,clearcoatRoughness:.13});
  const profile = [[.002,0],[.023,.001],[.032,.008],[.041,.023],[.041,.036],
    [.038,.042],[.035,.040],[.036,.034],[.036,.024],[.028,.012],[.002,.008]];
  const bowl = new THREE.LatheGeometry(profile.map(([r,y])=>new THREE.Vector2(r,y)),96);
  const points = bowl.attributes.position;
  for (let i=0; i<points.count; i++) {
    const x=points.getX(i), y=points.getY(i), z=points.getZ(i);
    const rib=Math.cos(16*Math.atan2(x,z)) * Math.min(1,y/.026);
    points.setXYZ(i,x*(1+.019*rib),y+.001*rib,z*(1+.019*rib));
  }
  bowl.computeVertexNormals();
  part(amber,bowl,.72,.001,.31,null);
  for(const [material,geometry] of parts){
    const mesh=new THREE.Mesh(mergeGeometries(geometry),material);
    mesh.castShadow=mesh.receiveShadow=true;
    group.add(mesh);
    geometry.forEach(g=>g.dispose());
  }
  return group;
}
