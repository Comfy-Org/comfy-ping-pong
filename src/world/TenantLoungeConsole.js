import * as THREE from 'three';

// IMG_0214: a narrow freestanding serving table in front of the low TV cabinet.
// Estimated from the cup stacks and cabinet door widths.
export function tenantLoungeConsole() {
  const table = new THREE.Group();
  const enamel = new THREE.MeshStandardMaterial({color:'#484542',roughness:.44,metalness:.35});
  const wood = new THREE.MeshStandardMaterial({color:'#a39583',roughness:.59});
  const paper = new THREE.MeshStandardMaterial({color:'#ede3cf',emissive:'#27251e',roughness:.84});
  const ink = new THREE.MeshStandardMaterial({color:'#a75148',roughness:.9});
  function add(geometry, material, x, y, z) {
    const m = new THREE.Mesh(geometry, material);
    m.position.set(x,y,z);
    table.add(m);
    return m;
  }
  function board(w,h,d,mat,x,y,z) {
    return add(new THREE.BoxGeometry(w,h,d),mat,x,y,z);
  }
  board(.32,.014,1.10,wood,0,.783,0);
  for (const x of [-.143,.143]) {
    for (const z of [-.524,.524]) board(.014,.775,.014,enamel,x,.3875,z);
    for (const y of [.26,.761]) board(.014,.018,1.052,enamel,x,y,0);
  }
  for (const z of [-.524,.524]) board(.292,.018,.014,enamel,0,.26,z);

  // Two inverted stacks. The broad rim is at the bottom of each nested cup.
  for (const [z,count,angle] of [[-.10,5,-.22],[.002,7,.25]]) {
    const base = .79;
    for (let i=0; i<count; i++) {
      const y=base+i*.008;
      add(new THREE.CylinderGeometry(.030,.044,.089,16),paper,-.012,y+.045,z);
      add(new THREE.CylinderGeometry(.045,.045,.003,16),paper,-.012,y+.002,z);
    }
    for (const y of [.053,.062]) {
      const mark=add(new THREE.CylinderGeometry(.036,.037,.004,16,1,true,
        -Math.PI*.62+angle,.97),ink,-.012,base+(count-1)*.008+y,z);
      mark.scale.setScalar(1.04);
    }
  }
  for (let i=0;i<4;i++) board(.114,.003,.126,paper,.016,.792+i*.003,-.25+i*.002).rotation.y=.08*i;

  // The paper bag has two pinched gussets, an open mouth, and a continuous spiral on the front.
  const sheet=document.createElement('canvas'); sheet.width=sheet.height=256;
  const pen=sheet.getContext('2d');
  pen.fillStyle='#bf9977'; pen.fillRect(0,0,256,256);
  pen.strokeStyle='#933c2e';pen.lineWidth=11;pen.beginPath();
  for (let i=0;i<=850;i++) {
    const angle=i*.045, radius=3+angle*4.8;
    const u=129+Math.cos(angle)*radius, v=133+Math.sin(angle)*radius;
    if (i) pen.lineTo(u,v); else pen.moveTo(u,v);
  }
  pen.stroke();
  const print=new THREE.CanvasTexture(sheet);print.colorSpace=THREE.SRGBColorSpace;print.anisotropy=4;
  const face=new THREE.MeshStandardMaterial({map:print,emissiveMap:print,emissive:'#383029',roughness:.96,side:THREE.DoubleSide});
  const kraft=new THREE.MeshStandardMaterial({color:'#a57f5e',roughness:.97,side:THREE.DoubleSide});
  const z=.258;
  const foot=[[-.075,.79,-.126],[-.075,.79,.126],[0,.79,.126],[.070,.79,.126],[.070,.79,-.126],[0,.79,-.126]];
  const mouth=[[-.057,1.111,-.119],[-.068,1.119,.135],[.002,1.098,.103],[.059,1.113,.126],[.046,1.103,-.118],[-.001,1.093,-.091]];
  for(let i=0;i<foot.length;i++) {
    const j=(i+1)%foot.length;
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute([...foot[i],...foot[j],...mouth[j],...mouth[i]],3));
    geo.setAttribute('uv',new THREE.Float32BufferAttribute([0,0,1,0,1,1,0,1],2));
    geo.setIndex([0,1,2,0,2,3]);geo.computeVertexNormals();
    add(geo,i===0?face:kraft,0,0,z);
  }
  return table;
}
