import * as THREE from 'three';

function signLayer(halo) {
  const sheet=document.createElement('canvas');
  sheet.width=768;sheet.height=256;
  const ctx=sheet.getContext('2d');
  ctx.strokeStyle=halo?'#fff7cf':'#cc412d';
  ctx.lineJoin='round';ctx.lineCap='round';ctx.lineWidth=14;
  if(halo){ctx.shadowColor='#fff3bf';ctx.shadowBlur=32;}
  // The rounded rectangular bowls, low S and enlarged O in Tim D Coy's front view.
  for(const path of [
    'M151 94 Q149 82 132 82 H86 Q67 82 67 98 V108 Q67 122 86 122 H130 Q150 122 150 139 V149 Q150 165 132 165 H85 Q68 165 66 150',
    'M207 165 V82 H259 Q278 82 278 100 V112 Q278 130 259 130 H209',
    'M333 165 V82 H384 Q404 82 404 100 V111 Q404 129 383 129 H335 M373 129 L407 165',
  ])ctx.stroke(new Path2D(path));
  ctx.lineWidth=18;ctx.beginPath();ctx.arc(550,117,73,0,Math.PI*2);ctx.stroke();
  ctx.lineWidth=13;ctx.lineCap='butt';ctx.beginPath();ctx.arc(550,117,92,-.91,-.62);ctx.stroke();
  const map=new THREE.CanvasTexture(sheet);
  map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;
  return halo ? new THREE.MeshBasicMaterial({map,transparent:true,opacity:.67,depthWrite:false})
    : new THREE.MeshStandardMaterial({map,alphaTest:.4,emissiveMap:map,emissive:'#9a8274',roughness:.53});
}

// Bake the broad pool of reflected ceiling light once across the whole wall.
// All four plaster panels share wall-space UVs so the wash crosses their joins.
function pickupPlaster(cafe, front, left, right, sill, head) {
  const {minX,maxX,h}=cafe.bounds;
  const sheet=document.createElement('canvas');
  sheet.width=256;sheet.height=192;
  const ctx=sheet.getContext('2d');
  ctx.fillStyle='#514e49';
  ctx.fillRect(0,0,sheet.width,sheet.height);
  ctx.scale(sheet.width,sheet.height);
  const center=(-10.05-minX)/(maxX-minX);
  const glow=ctx.createRadialGradient(center,1-2.4/h,.04,center,1-2.4/h,.60);
  glow.addColorStop(0,'#dcd1ba');
  glow.addColorStop(.45,'#b8b2a4');
  glow.addColorStop(1,'#514e49');
  ctx.fillStyle=glow;
  ctx.fillRect(0,0,1,1);
  const wash=new THREE.CanvasTexture(sheet);
  wash.colorSpace=THREE.SRGBColorSpace;
  const plaster=cafe.white.clone();
  plaster.emissive.set('#ffffff');
  plaster.emissiveIntensity=.75;
  plaster.emissiveMap=wash;
  const pos=[],uv=[];
  const panel=(x0,x1,y0,y1)=>{
    for (const [x,y] of [[x0,y0],[x1,y0],[x1,y1],[x0,y0],[x1,y1],[x0,y1]]) {
      pos.push(x,y,front);
      uv.push((x-minX)/(maxX-minX),y/h);
    }
  };
  panel(minX,left,0,h);
  panel(right,maxX,0,h);
  panel(left,right,0,sill);
  panel(left,right,head,h);
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geometry.computeVertexNormals();
  cafe.mesh(geometry,plaster);
}

// Public side of the opening in the architect's pass-through photograph.
// Sill, trim and reveal sizes are estimates from the ledge and door heights.
export function buildSproPickup(cafe) {
  const {minX,maxX,minZ,h}=cafe.bounds;
  const front=minZ+.31,back=minZ+.064,left=-11.52,right=-10.47,sill=1.03,head=1.63;
  pickupPlaster(cafe, front, left, right, sill, head);
  cafe.block(minX,maxX,minZ,front,h,'SPRO pickup wall');
  const lining=new THREE.MeshStandardMaterial({color:'#969994',roughness:.69});
  cafe.box(right-left,head-sill,.019,lining,(right+left)/2,sill,back,false);
  for(const x of [left,right])cafe.box(.014,head-sill,front-back,cafe.pale,x,sill,(front+back)/2,false);
  cafe.box(right-left,.015,front-back,cafe.pale,(right+left)/2,head-.015,(front+back)/2,false);
  const ledgeRight=-8.60;
  cafe.box(ledgeRight-left+.09,.046,.34,cafe.cork,(ledgeRight+left)/2,sill-.046,front+.065,false);
  cafe.block(left-.045,ledgeRight+.045,front,front+.235,sill,'SPRO pickup ledge');
  for(const glow of [true,false]){
    const sign=cafe.panel(2.68,.89,signLayer(glow),-10.05,2.27,front+(glow ? .003 : .025));
    sign.name=glow?'SPRO sign halo':'SPRO pickup sign';
  }
  // A low steel tray and perforated side of the rack show inside the reveal.
  cafe.box(.275,.020,front-back,cafe.steel,left+.145,sill+.055,(front+back)/2,false);
  const rack=new THREE.MeshStandardMaterial({color:'#595e5b',roughness:.45,metalness:.35});
  cafe.box(.183,.355,.016,rack,left+.135,sill+.063,back+.04,false);
  for(let row=0;row<4;row++)for(let col=0;col<5;col++){
    cafe.box(.015,.015,.004,cafe.black,left+.073+col*.030,sill+.292+row*.032,back+.050,false);
  }
  cafe.cylinder(.094,.077,.013,cafe.white,left+.46,sill,front+.063);
  const roll=cafe.mesh(new THREE.SphereGeometry(1,12,7),
    new THREE.MeshStandardMaterial({color:'#c08d5c',roughness:.89}),left+.46,sill+.030,front+.060);
  roll.scale.set(.079,.030,.044);
}
