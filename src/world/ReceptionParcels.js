import * as THREE from 'three';
import { contactPatches } from './CycleGeometry.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// IMG_0214. The tall carton, flat parcel and thin taped box sit beside the
// tenant glass. Estimated outside dimensions of the group are .54 × .70 m.
export function receptionParcels() {
  const group=new THREE.Group();
  const kraft=new THREE.MeshStandardMaterial({color:'#c5a67e',roughness:.89});
  const brown=new THREE.MeshStandardMaterial({color:'#b3936a',roughness:.9});
  // Uncoated kraft breaks the highlight on the flat faces. Fibres remain
  // much finer than the creased packing tape around the lid and spine.
  const board=document.createElement('canvas');board.width=board.height=192;
  const fibres=board.getContext('2d');
  fibres.fillStyle='#eeeae1';fibres.fillRect(0,0,192,192);
  let seed=2141;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  for(let i=0;i<4100;i++){
    fibres.fillStyle=random()<.55?'rgba(104,81,54,.14)':'rgba(255,253,239,.55)';
    fibres.fillRect(random()*192,random()*192,1+random()*2,.65+random()*.6);
  }
  const fibreMap=new THREE.CanvasTexture(board);
  fibreMap.colorSpace=THREE.SRGBColorSpace;fibreMap.anisotropy=4;
  brown.map=kraft.map=fibreMap;
  const tape=new THREE.MeshStandardMaterial({color:'#b79672',roughness:.41,metalness:.06});
  const edge=new THREE.MeshStandardMaterial({color:'#715a41',roughness:.84});
  const box=(w,h,d,material,x,y,z)=>{
    const part=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);
    part.position.set(x,y,z);part.castShadow=part.receiveShadow=true;
    group.add(part);
    return part;
  };
  function carton(cx,base,cz,w,h,d,mat) {
    const body=new THREE.Mesh(new RoundedBoxGeometry(w,h,d,1,.004),mat);
    body.position.set(cx,base+h/2,cz);body.castShadow=body.receiveShadow=true;group.add(body);
    const top=base+h;
    box(.003,.001,d-.005,edge,cx,top+.0005,cz);
    // Fold lines below the flaps catch the thin highlight of the lid.
    for(const side of [-1,1]){
      box(.0015,.0025,d-.009,edge,cx+side*(w/2+.0008),top-.019,cz);
    }
    box(.045,.0018,d+.002,tape,cx,top+.0015,cz);
    for(const side of [-1,1]){
      box(.045,.072,.0018,tape,cx,top-.036,cz+side*(d/2+.001));
    }
  }
  carton(.08,0,-.16,.36,.51,.30,brown);
  carton(.08,.511,-.16,.36,.082,.29,kraft);
  // The slim parcel has a compressed lip rather than a flat sealed lid.
  // Its black printed strip turns over the folds and continues to the foot.
  const upright=new THREE.Group();
  upright.position.set(-.202,0,-.012);group.add(upright);
  const slim=meshBoard(.158,.427,.180);
  slim.position.y=.215;upright.add(slim);
  function meshBoard(w,h,d){
    const panel=new THREE.Mesh(new RoundedBoxGeometry(w,h,d,2,.005),kraft);
    panel.castShadow=panel.receiveShadow=true;return panel;
  }
  for(const side of [-1,1]){
    const flap=meshBoard(.156,.008,.092);
    flap.position.set(-.001,.435,side*.045);
    flap.rotation.x=side*.060;flap.rotation.z=.018;upright.add(flap);
    const heel=meshBoard(.158,.014,.090);
    heel.position.set(0,.009,side*.045);heel.rotation.x=side*.019;upright.add(heel);
  }
  // Marks on the tape are only large enough to resolve as rings, short
  // lines and blue strokes. Use a continuous print around the bent strip.
  const print=document.createElement('canvas');print.width=96;print.height=384;
  const brush=print.getContext('2d');brush.fillStyle='#211e1c';brush.fillRect(0,0,96,384);
  for(let y=0;y<384;y+=128){
    brush.strokeStyle='#aaa48c';brush.lineWidth=5;
    brush.beginPath();brush.arc(48,y+28,11,0,2*Math.PI);brush.stroke();
    brush.fillStyle='#8b8577';brush.fillRect(18,y+54,60,3);brush.fillRect(31,y+61,33,2);
    brush.strokeStyle='#587c89';brush.lineWidth=4;brush.beginPath();
    brush.moveTo(14,y+94);brush.quadraticCurveTo(47,y+112,81,y+90);brush.stroke();
  }
  const tapeMap=new THREE.CanvasTexture(print);tapeMap.colorSpace=THREE.SRGBColorSpace;
  tapeMap.wrapT=THREE.RepeatWrapping;tapeMap.anisotropy=8;
  const printed=new THREE.MeshStandardMaterial({map:tapeMap,roughness:.43,side:THREE.DoubleSide});
  const wrap=[[-.076,.002],[-.080,.009],[-.080,.424],[-.082,.434],
    [-.076,null],[-.035,null],[.005,null],[.048,null],[.075,null],[.080,.434],[.080,.390]];
  // Sample the same flap planes as the board. This keeps both edges of
  // the tape on the sloping lid where it crosses the fold.
  function topOfFlap(x,z){
    const side=z<0?-1:1;
    return .435+.0046+(x+.001)*.018-(z-side*.045)*side*.06;
  }
  const positions=[],uv=[],indices=[];let arc=0;
  for(let k=0;k<wrap.length;k++){
    const [x,y]=wrap[k],h=y??topOfFlap(x,-.013);
    if(k){const [px,py]=wrap[k-1];arc+=Math.hypot(x-px,h-(py??topOfFlap(px,-.013)));}
    const center=-.013+.003*Math.sin(8*arc);
    const across=[center-.026,0,center+.026];
    for(let j=0;j<across.length;j++){
      const z=across[j];
      positions.push(x,y??topOfFlap(x,z),z);uv.push((z-center+.026)/.052,arc/.191);
      if(k && j){
        const n=3*k+j;indices.push(n-4,n-3,n,n-4,n,n-1);
      }
    }
  }
  const strip=new THREE.BufferGeometry();
  strip.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  strip.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  strip.setIndex(indices);strip.computeVertexNormals();
  upright.add(new THREE.Mesh(strip,printed));
  carton(-.08,0,.161,.12,.32,.14,brown);
  // Dark slotted holder at the chair end. Only muted paper edges are
  // visible through it in IMG_0214. Its hidden depth is estimated.
  const plastic=new THREE.MeshStandardMaterial({color:'#292625',roughness:.63});
  const ox=.12,oz=.306,w=.22,d=.166;
  box(w,.016,d,plastic,ox,.009,oz);
  for(const u of [-1,1])for(const v of [-1,1]){
    box(.014,.292,.014,plastic,ox+u*(w/2-.007),.154,oz+v*(d/2-.007));
  }
  for(const y of [.031,.080,.130,.181,.232,.286]){
    for(const sign of [-1,1]){
      box(.010,.026,d,plastic,ox+sign*(w/2-.005),y,oz);
      box(w-.020,.026,.010,plastic,ox,y,oz+sign*(d/2-.005));
    }
  }
  const folders=new THREE.MeshStandardMaterial({color:'#b0a99b',roughness:.92});
  for(const [offset,h,tilt] of [[-.044,.225,-.09],[.012,.258,.06],[.046,.239,-.04]]){
    const insert=box(.165,h,.012,folders,ox,h/2+.016,oz+offset);insert.rotation.x=tilt;
  }
  // Generic dispatch slip on the flat lid. Give it the dark stripes visible
  // from the lift hall without reproducing an address or tracking data.
  const paper=document.createElement('canvas');paper.width=128;paper.height=80;
  const ctx=paper.getContext('2d');ctx.fillStyle='#eae4d5';ctx.fillRect(0,0,128,80);
  ctx.fillStyle='#5c574f';
  for(let i=0;i<22;i++)ctx.fillRect(9+3*i,12,1+(i%3===0),18);
  for(const [y,w] of [[39,54],[48,66],[57,37]])ctx.fillRect(9,y,w,2);
  const map=new THREE.CanvasTexture(paper);map.colorSpace=THREE.SRGBColorSpace;
  const slip=new THREE.Mesh(new THREE.PlaneGeometry(.15,.094),new THREE.MeshStandardMaterial({map}));
  slip.rotation.x=-Math.PI/2;slip.rotation.z=.12;slip.position.set(.13,.597,-.145);group.add(slip);
  const shade=contactPatches([[.08,-.16,.26,.22],[-.202,-.012,.12,.14],[ox,oz,.16,.13]]);
  return {parcels:group,shade};
}

// The staff-side mat in IMG_0214 has a low rolled edge and staggered
// rubber dimples. Estimate their pitch at 12 mm against the caster wheel.
export function staffChairMat(width, depth) {
  const tile=document.createElement('canvas');
  tile.width=tile.height=128;
  const ctx=tile.getContext('2d');
  ctx.fillStyle='#262425';ctx.fillRect(0,0,128,128);
  for(let row=0;row<8;row++){
    for(let col=-1;col<8;col++){
      const x=col*16+8+(row%2)*8,y=row*16+8;
      const rubber=ctx.createRadialGradient(x-1.4,y-1.8,.6,x,y,5.5);
      rubber.addColorStop(0,'#615d59');rubber.addColorStop(.42,'#494748');
      rubber.addColorStop(.66,'#302e30');rubber.addColorStop(.89,'#1a191a');
      rubber.addColorStop(1,'#262425');
      ctx.fillStyle=rubber;ctx.fillRect(x-6,y-6,12,12);
    }
  }
  const map=new THREE.CanvasTexture(tile);map.colorSpace=THREE.SRGBColorSpace;
  map.wrapS=map.wrapT=THREE.RepeatWrapping;map.repeat.setScalar(1/.096);map.anisotropy=8;
  const rubber=new THREE.MeshStandardMaterial({map,bumpMap:map,bumpScale:.00055,roughness:.75});
  const x=width/2-.002,y=depth/2-.002,r=.023;
  const edge=new THREE.Shape();
  edge.moveTo(-x+r,-y);edge.lineTo(x-r,-y);edge.quadraticCurveTo(x,-y,x,-y+r);
  edge.lineTo(x,y-r);edge.quadraticCurveTo(x,y,x-r,y);
  edge.lineTo(-x+r,y);edge.quadraticCurveTo(-x,y,-x,y-r);
  edge.lineTo(-x,-y+r);edge.quadraticCurveTo(-x,-y,-x+r,-y);
  const geometry=new THREE.ExtrudeGeometry(edge,{depth:.002,bevelThickness:.0015,
    bevelSize:.0015,bevelSegments:2,curveSegments:4});
  const mat=new THREE.Mesh(geometry,rubber);
  mat.rotation.x=-Math.PI/2;mat.receiveShadow=true;
  return mat;
}
