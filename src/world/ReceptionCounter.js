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
  panel.position.set(0,.087,0);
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
  // A single arched sheet spreads into a flared foot. Both side openings
  // can be seen below the telephone from the transaction side of the desk.
  const standProfile=[[.004,.081,.073],[.009,.077,.072],[.019,.075,.069],
    [.035,.068,.062],[.056,.048,.052],[.073,.033,.047],[.090,.031,.047]];
  const standPos=[],standUV=[];
  const rail=(row,side,thick)=>[side*row[2],row[0],row[1]+thick];
  function quad(a,b,c,d){
    standPos.push(...a,...b,...c,...a,...c,...d);
    standUV.push(0,0,1,0,1,1,0,0,1,1,0,1);
  }
  for(let i=1;i<standProfile.length;i++){
    const a=standProfile[i-1],b=standProfile[i];
    quad(rail(a,-1,0),rail(a,1,0),rail(b,1,0),rail(b,-1,0));
    quad(rail(a,1,-.005),rail(a,-1,-.005),rail(b,-1,-.005),rail(b,1,-.005));
    for(const side of [-1,1])quad(rail(a,side,-.005),rail(a,side,0),rail(b,side,0),rail(b,side,-.005));
  }
  const stand=new THREE.BufferGeometry();
  stand.setAttribute('position',new THREE.Float32BufferAttribute(standPos,3));
  stand.setAttribute('uv',new THREE.Float32BufferAttribute(standUV,2));stand.computeVertexNormals();
  part(shell,stand,0,0,0,phone);
  slab(rubber,.145,.005,.010,.002,0,.003,.078,phone);
  slab(rubber,.210,.009,.030,.003,0,.017,-.035,phone);
  slab(shell,.227,.161,.030,.009,0,0,0,panel);
  slab(trim,.215,.013,.006,.002,0,.042,.016,panel);
  for(let i=0;i<10;i++)
    slab(rubber,.009,.004,.004,.001,-.067+i*.014,.050,.016,panel);
  for(const x of [-.036,-.010,.019])
    slab(rubber,.015,.010,.003,.001,x,-.039,.016,panel);
  // The receiver sits on the staff side, with both earpieces standing proud.
  const receiver=new THREE.CatmullRomCurve3([[.076,-.066,-.027],[.078,-.052,-.046],
    [.081,-.016,-.049],[.082,.054,-.045],[.081,.079,-.043],[.080,.088,-.031]]
    .map(v=>new THREE.Vector3(...v)));
  part(rubber,new THREE.TubeGeometry(receiver,18,.014,10,false),0,0,0,panel);
  slab(rubber,.047,.043,.046,.014,.077,-.060,-.026,panel);
  slab(rubber,.055,.044,.048,.015,.081,.080,-.031,panel);
  // Recessed screw heads in the rear shell above the fine ventilation slots.
  for(const x of [-.088,.086])part(rubber,new THREE.CircleGeometry(.0032,9),x,.063,.0157,panel);
  slab(trim,.113,.043,.004,.003,.018,.019,-.017,panel);
  for(let row=0;row<3;row++)for(let col=0;col<4;col++)
    slab(rubber,.018,.011,.005,.002,-.043+col*.026,-.018-row*.017,-.017,panel);

  // IMG_0213 shows a second narrow, tilted terminal beside the amber dish.
  // Its rear is visible; scale its stand and housing to the phone at the near end.
  const terminal=new THREE.Object3D();
  terminal.position.set(.53,0,.19);terminal.rotation.y=.51;terminal.updateMatrixWorld();
  slab(rubber,.116,.009,.103,.005,0,.005,.013,terminal);
  slab(trim,.053,.085,.022,.006,0,.049,.021,terminal,.45);
  slab(shell,.112,.163,.025,.009,0,.128,-.009,terminal,.53);
  slab(rubber,.098,.146,.006,.004,0,.133,-.024,terminal,.53);
  slab(trim,.060,.007,.025,.002,0,.059,.036,terminal);
  // Low red binder and the pale page block show just behind the open log.
  const binding=new THREE.MeshStandardMaterial({color:'#713531',roughness:.76});
  slab(binding,.24,.088,.032,.003,-.70,.045,.046,null,0,-.07);
  slab(paper,.229,.008,.020,.001,-.70,.088,.046,null,0,-.07);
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
  const openPages=new THREE.PlaneGeometry(.302,.204,32,4);
  openPages.rotateX(-Math.PI/2);
  const sheetPos=openPages.attributes.position;
  for(let i=0;i<sheetPos.count;i++){
    const x=sheetPos.getX(i),z=sheetPos.getZ(i),u=Math.abs(x)/.151;
    const lift=.008*Math.max(0,Math.sin(Math.PI*u))**.70+.006*u**5*(.5-z/.204);
    sheetPos.setY(i,.023+lift);
  }
  openPages.computeVertexNormals();
  part(page,openPages,0,0,0,ledger);
  for(const side of [-1,1])for(let j=0;j<3;j++)
    slab(paper,.149,.0015,.205,.0006,side*.078,.013+j*.0024,.001+j*.0004,ledger,0,0,-side*.025);
  // The small amber vessel on the return catches a line of window light
  // around its scalloped lip. Its diameter (~8 cm) is estimated from IMG_0213.
  const amber = new THREE.MeshPhysicalMaterial({color:'#ffd087',emissive:'#bb5e08',
    emissiveIntensity:.30,roughness:.24,clearcoat:.65,clearcoatRoughness:.21,
    transparent:true,vertexColors:true,depthWrite:false,envMapIntensity:.52});
  const profile = [[0,0],[.023,.001],[.027,.004],[.032,.009],[.040,.020],[.042,.029],[.041,.036],
    [.039,.041],[.037,.043],[.035,.041],[.036,.035],[.037,.028],[.035,.020],[.027,.011],[0,.008]];
  const bowl = new THREE.LatheGeometry(profile.map(([r,y])=>new THREE.Vector2(r,y)),96);
  const points = bowl.attributes.position;
  const tint=new THREE.Float32BufferAttribute(new Float32Array(points.count*4),4);
  for (let i=0; i<points.count; i++) {
    const x=points.getX(i), y=points.getY(i), z=points.getZ(i);
    const rib=Math.cos(12*Math.atan2(x,z)) * Math.min(1,y/.018);
    const lip=THREE.MathUtils.smoothstep(y,.032,.042);
    const foot=1-THREE.MathUtils.smoothstep(y,.003,.015);
    points.setXYZ(i,x*(1+.055*rib),y+.0021*rib*lip,z*(1+.055*rib));
    tint.setXYZW(i,.98,.41+.21*lip-.13*foot,.075+.22*lip,.93-.13*lip+.06*foot);
  }
  bowl.setAttribute('color',tint);bowl.computeVertexNormals();
  part(amber,bowl,.72,.001,.31,null);
  for(const [material,geometry] of parts){
    const mesh=new THREE.Mesh(mergeGeometries(geometry),material);
    if(material===amber)mesh.name='Amber dish';
    mesh.castShadow=mesh.receiveShadow=true;
    group.add(mesh);
    geometry.forEach(g=>g.dispose());
  }
  return group;
}
