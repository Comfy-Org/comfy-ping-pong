import * as THREE from 'three';

// Small curb marker in front of the bronze doorway across Spear, IMG_0212.
// Inferred from its alignment with the opening and the neighboring street tree.
// Approx. .78 m high, with an .11 × .25 m face. Only the color blocks resolve.
export function folgerCurbMarker(environment) {
  const group=new THREE.Group();
  group.name='Folger curb marker';
  const zinc=new THREE.MeshStandardMaterial({color:'#a7a8a1',metalness:.57,roughness:.39,envMap:environment});
  const mount=new THREE.MeshStandardMaterial({color:'#7e827d',roughness:.61,metalness:.29});
  const body=new THREE.Mesh(new THREE.LatheGeometry([
    [0,0],[.040,0],[.040,.015],[.031,.019],[.024,.042],[.022,.58],
    [.026,.60],[.026,.727],[.035,.732],[.036,.751],[.031,.772],[.020,.782],[0,.785]
  ].map(([r,y])=>new THREE.Vector2(r,y)),16),zinc);
  body.castShadow=true;group.add(body);

  const plate=new THREE.Shape();
  const w=.113,h=.247,r=.014;
  plate.moveTo(-w/2+r,0);plate.lineTo(w/2-r,0);plate.quadraticCurveTo(w/2,0,w/2,r);
  plate.lineTo(w/2,h-r);plate.quadraticCurveTo(w/2,h,w/2-r,h);
  plate.lineTo(-w/2+r,h);plate.quadraticCurveTo(-w/2,h,-w/2,h-r);
  plate.lineTo(-w/2,r);plate.quadraticCurveTo(-w/2,0,-w/2+r,0);
  const sign=new THREE.Mesh(new THREE.ExtrudeGeometry(plate,{depth:.005,bevelEnabled:false}),zinc);
  sign.position.set(0,.483,-.037);sign.castShadow=true;group.add(sign);
  for(const y of [.530,.682]){
    const band=new THREE.Mesh(new THREE.CylinderGeometry(.026,.026,.013,16),mount);
    band.position.y=y;group.add(band);
  }
  const c=document.createElement('canvas');c.width=80;c.height=168;
  const ctx=c.getContext('2d');
  ctx.fillStyle='#e8e1cb';ctx.fillRect(0,0,80,168);
  ctx.fillStyle='#a94136';ctx.fillRect(4,8,72,35);
  ctx.fillStyle='#e8ddc0';ctx.fillRect(7,24,14,4);ctx.fillRect(53,19,18,5);
  ctx.fillStyle='#b65d4c';ctx.fillRect(11,53,56,3);ctx.fillRect(18,60,43,2);
  ctx.fillStyle='#a64c3b';ctx.fillRect(5,93,70,66);
  ctx.fillStyle='#e1a539';ctx.fillRect(8,90,63,31);
  ctx.fillStyle='#7c5043';ctx.fillRect(19,99,26,7);
  ctx.fillStyle='#d68c62';ctx.fillRect(16,134,46,4);ctx.fillRect(21,146,35,3);
  for(const y of [6,162]){
    ctx.fillStyle='#999b8f';ctx.beginPath();ctx.arc(40,y,2.5,0,Math.PI*2);ctx.fill();
  }
  const map=new THREE.CanvasTexture(c);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;
  const face=new THREE.Mesh(new THREE.PlaneGeometry(w-.01,h-.01),
    new THREE.MeshStandardMaterial({map,roughness:.65}));
  face.rotation.y=Math.PI;face.position.set(0,.483+h/2,-.0375);group.add(face);
  return group;
}
