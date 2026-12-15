import * as THREE from 'three';

// Original display art based on the light, dark and blue rectangles visible
// in the desk walkthrough. No content from an employee's screen is used.
function desktopMap(mode) {
  const canvas=document.createElement('canvas');
  canvas.width=384;canvas.height=216;
  const ctx=canvas.getContext('2d');
  const light=mode==='light';
  ctx.fillStyle=light?'#d9e0e5':'#172737';ctx.fillRect(0,0,384,216);
  const bar=light?'#657991':'#394659';
  ctx.fillStyle=bar;ctx.fillRect(0,0,384,12);
  ctx.fillStyle=light?'#bdc9ce':'#293443';ctx.fillRect(0,12,67,204);
  for(let i=0;i<10;i++){
    ctx.fillStyle=light?'#8496a6':'#5e7081';ctx.fillRect(9,23+i*13,26+(i*7)%24,2);
  }
  for(let col=0;col<2;col++){
    ctx.fillStyle=light?'#f0f0ed':'#1d2a3b';ctx.fillRect(76+col*149,22,139,179);
    for(let row=0;row<11;row++){
      const x=82+col*149+(row%3)*4;
      ctx.fillStyle=(light?['#6a929e','#8b99a7','#c2abb1']:['#708a9a','#8894b2','#9e8775'])[row%3];
      ctx.fillRect(x,33+row*14,37+(row*29+col*18)%76,2);
    }
  }
  const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=4;
  return texture;
}

export function addMonitorDetails(group,props) {
  const monitors=props.filter(({file})=>file==='monitor_black.glb'||file==='monitor_white.glb');
  if(!monitors.length)return;
  const lit={light:[],dark:[]};
  for(const {obj} of monitors){
    const {x,z}=obj.position;
    const sample=Math.abs(Math.round(x*37+z*73));
    // Only some screens are awake. The positions are stable across loads.
    if(sample%5<3)lit[sample%3?'dark':'light'].push(obj);
  }
  const pose=new THREE.Object3D();
  for(const [mode,screens] of Object.entries(lit)){
    if(!screens.length)continue;
    const surface=new THREE.InstancedMesh(new THREE.PlaneGeometry(.594,.354),
      new THREE.MeshBasicMaterial({map:desktopMap(mode),color:mode==='light'?'#d9e0e8':'#d1d6dc'}),screens.length);
    for(const [i,obj] of screens.entries()){
      pose.position.set(0,.303,.0665).applyQuaternion(obj.quaternion).add(obj.position);
      pose.quaternion.copy(obj.quaternion);pose.updateMatrix();surface.setMatrixAt(i,pose.matrix);
    }
    group.add(surface);
  }
  // One hanging lead from the rear socket, over the desk's rear edge, to
  // the cable tray. Its height follows the monitor on the raised desks.
  const curve=new THREE.CatmullRomCurve3([
    [.095,.18,.019],[.08,.031,-.026],[.16,.019,-.146],[.23,.008,-.20],
    [.247,-.094,-.222],[.207,-.228,-.198],[.13,-.24,-.146],[.016,-.132,-.109],
  ].map(p=>new THREE.Vector3(...p)));
  const leads=new THREE.InstancedMesh(new THREE.TubeGeometry(curve,22,.004,5,false),
    new THREE.MeshStandardMaterial({color:'#29292b',roughness:.82}),monitors.length);
  for(const [i,{obj}] of monitors.entries()){
    pose.position.copy(obj.position);pose.quaternion.copy(obj.quaternion);pose.updateMatrix();
    leads.setMatrixAt(i,pose.matrix);
  }
  group.add(leads);
}
