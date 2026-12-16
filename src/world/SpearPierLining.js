import * as THREE from 'three';

// Room-side face of the masonry immediately beside the reception window in
// IMG_0213. Width follows the pier. The plate sizes and height are estimates.
export function spearPierLining(width,height,returnDepth,lining,satin) {
  const group=new THREE.Group();
  group.name='Spear reception pier lining';
  function box(w,h,d,x,y,z,material){
    const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);
    mesh.position.set(x,y,z);group.add(mesh);
  }
  const reveal=new THREE.MeshStandardMaterial({color:'#52544e',roughness:.68});
  const pale=lining.clone();
  pale.color.set('#e1dfd4');pale.roughness=.56;
  box(width,height,.026,0,height/2,0,pale);
  for(const s of [-1,1]){
    box(.006,height,returnDepth,s*(width/2+.001),height/2,-returnDepth/2,pale);
    box(.014,height,.029,s*(width/2-.007),height/2,.002,reveal);
    box(.011,height,.039,s*(width/2-.018),height/2,.008,satin);
  }
  box(width-.043,.054,.012,0,.027,.016,satin);

  const housing=new THREE.MeshStandardMaterial({color:'#343737',roughness:.45});
  const green=new THREE.MeshStandardMaterial({color:'#206a42',emissive:'#123c25',roughness:.34});
  const y=1.19,x=width*.24;
  box(.155,.155,.018,x,y,.024,housing);
  const canvas=document.createElement('canvas');canvas.width=canvas.height=128;
  const c=canvas.getContext('2d');
  // The circular face has a navy access symbol and a thin brushed rim.
  const face=c.createLinearGradient(16,0,112,128);
  face.addColorStop(0,'#d4cfc0');face.addColorStop(.41,'#aaa99e');face.addColorStop(1,'#c5c4b8');
  c.fillStyle=face;c.fillRect(0,0,128,128);
  c.strokeStyle='#696b66';c.lineWidth=3;c.beginPath();c.arc(64,64,61,0,2*Math.PI);c.stroke();
  c.fillStyle=c.strokeStyle='#30374d';c.lineJoin=c.lineCap='round';
  c.beginPath();c.arc(52,32,6,0,2*Math.PI);c.fill();
  c.lineWidth=6;c.beginPath();c.moveTo(52,44);c.lineTo(56,64);c.lineTo(73,64);
  c.lineTo(85,83);c.lineTo(92,80);c.stroke();
  c.beginPath();c.moveTo(55,53);c.lineTo(73,53);c.stroke();
  c.lineWidth=5;c.beginPath();c.arc(55,74,18,.14*Math.PI,1.40*Math.PI);c.stroke();
  const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;
  const metal=new THREE.MeshStandardMaterial({map,metalness:.31,roughness:.44,envMap:satin.envMap});
  const plate=new THREE.Mesh(new THREE.CircleGeometry(.069,40),metal);
  plate.position.set(x,y,.035);group.add(plate);
  const mark=-width*.13;
  box(.067,.113,.009,mark,y,.021,satin);
  box(.043,.074,.005,mark,y,.029,housing);
  box(.031,.038,.003,mark,y-.014,.034,green);
  return group;
}
