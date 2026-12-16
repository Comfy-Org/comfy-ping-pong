import * as THREE from 'three';

// Original display art based on the light, dark and blue rectangles visible
// in the desk walkthrough. No content from an employee's screen is used.
function darkDesktop(ctx,variant) {
  const split=198+variant*9;
  ctx.fillStyle='#121923';ctx.fillRect(0,0,384,216);
  ctx.fillStyle='#101623';ctx.fillRect(split,0,384-split,216);
  ctx.fillStyle='#252c36';ctx.fillRect(0,0,384,8);
  ctx.fillStyle='#3d4249';ctx.fillRect(split-1,8,1,196);
  const ink=['#798691','#9996ac','#6e8c9c','#acaa9a','#8393ab'];
  // Small clusters break at spaces and indents. The layout carries no actual text.
  for(let pane=0;pane<2;pane++){
    const left=pane ? split+6 : 8, right=pane ? 379 : split-5;
    for(let row=0;row<(pane ? 28 : 33);row++){
      const line=row+variant*7+pane*3;
      if(line%9===4)continue;
      const y=13+row*5.3;
      let x=left+((line%7)%4)*3;
      for(let word=0;word<2+(line*11%7);word++){
        const width=4+(word*7+line*13)%19;
        if(x+width>=right)break;
        ctx.fillStyle=ink[(word+line)%ink.length];
        ctx.fillRect(x,y,width,1.1);
        x+=width+2+(line+word)%4;
      }
    }
  }
  ctx.fillStyle='#293452';ctx.fillRect(split+3,168,378-split,29);
  for(let row=0;row<4;row++){
    ctx.fillStyle=row===0?'#8b99b6':'#60759a';
    ctx.fillRect(split+8,173+row*5,68+(row*17+variant*7)%57,1.2);
  }
  ctx.fillStyle='#253557';ctx.fillRect(0,204,384,7);
  ctx.fillStyle='#6d7a95';ctx.fillRect(9,207,44,1);ctx.fillRect(315,207,53,1);
}

function desktopMap(mode) {
  const canvas=document.createElement('canvas');
  canvas.width=mode==='dark' ? 1152 : 384;canvas.height=216;
  const ctx=canvas.getContext('2d');
  if(mode==='dark'){
    for(let variant=0;variant<3;variant++){
      ctx.save();ctx.translate(variant*384,0);darkDesktop(ctx,variant);ctx.restore();
    }
  }else{
    ctx.fillStyle='#d9e0e5';ctx.fillRect(0,0,384,216);
    ctx.fillStyle='#657991';ctx.fillRect(0,0,384,12);
    ctx.fillStyle='#bdc9ce';ctx.fillRect(0,12,67,204);
    for(let i=0;i<10;i++){
      ctx.fillStyle='#8496a6';ctx.fillRect(9,23+i*13,26+(i*7)%24,2);
    }
    for(let col=0;col<2;col++){
      ctx.fillStyle='#f0f0ed';ctx.fillRect(76+col*149,22,139,179);
      for(let row=0;row<11;row++){
        const x=82+col*149+(row%3)*4;
        ctx.fillStyle=['#6a929e','#8b99a7','#c2abb1'][row%3];
        ctx.fillRect(x,33+row*14,37+(row*29+col*18)%76,2);
      }
    }
  }
  const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=4;
  return texture;
}

// The matte dark panels lift slightly at a grazing angle in the walkthrough.
function darkScreenFinish(material) {
  material.onBeforeCompile=shader=>{
    shader.vertexShader='varying float faceSheen;\n'+shader.vertexShader.replace('#include <uv_vertex>',
      `#include <uv_vertex>
       mat4 screenWorld=modelMatrix*instanceMatrix;
       vec3 toEye=normalize(cameraPosition-(screenWorld*vec4(position,1.)).xyz);
       float grazing=1.-abs(dot(normalize(screenWorld[2].xyz),toEye));
       faceSheen=(.015+.15*grazing*grazing)*(.55+.45*uv.y);
       vMapUv.x=(vMapUv.x+mod(float(gl_InstanceID),3.))/3.;`);
    shader.fragmentShader='varying float faceSheen;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',
      `outgoingLight+=faceSheen*vec3(.39,.49,.58);
       #include <opaque_fragment>`);
  };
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
    surface.name='Office '+mode+' displays';
    if(mode==='dark')darkScreenFinish(surface.material);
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
